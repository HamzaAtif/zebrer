import "server-only";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { AppError } from "@/lib/errors";
import { products } from "@/lib/catalog";
import { calculateCheckout } from "@/lib/commerce/checkout";
import { validateCoupon } from "@/lib/commerce/coupon";
import { assertOrderTransition } from "@/lib/commerce/order-status";
import { isCampaignActive } from "@/lib/commerce/promotion";
import { getDemoCommerceState, recordDemoCouponUse } from "@/lib/server/admin-store";
import type { CartLine, CustomerAddress, Order, OrderStatus } from "@/lib/types";

interface DemoData {
  orders: Order[];
  inventory: Record<string, number>;
}

const directory = path.join(process.cwd(), ".data");
const storePath = path.join(directory, "zebrer-demo-store.json");
let queue = Promise.resolve();

function emptyStore(): DemoData {
  return {
    orders: [],
    inventory: Object.fromEntries(products.flatMap((product) => product.variants.map((variant) => [variant.id, variant.stock]))),
  };
}

async function load(): Promise<DemoData> {
  let raw: string;
  try {
    raw = await readFile(storePath, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return emptyStore();
    throw error;
  }
  try {
    return JSON.parse(raw) as DemoData;
  } catch (error) {
    throw new Error(`Demo order store at ${storePath} is not valid JSON; move or delete the file to rebuild it`, { cause: error });
  }
}

async function save(data: DemoData) {
  await mkdir(directory, { recursive: true });
  const temporary = `${storePath}.tmp`;
  await writeFile(temporary, JSON.stringify(data, null, 2), "utf8");
  await rename(temporary, storePath);
}

export async function resetDemoStoreForTests() {
  if (process.env.NODE_ENV !== "test") throw new Error("Test reset is available only under NODE_ENV=test");
  await save(emptyStore());
}

function serial<T>(operation: () => Promise<T>) {
  const result = queue.then(operation, operation);
  queue = result.then(() => undefined, () => undefined);
  return result;
}

function orderNumber() {
  const month = new Date().toISOString().slice(0, 7).replace("-", "");
  const suffix = crypto.randomUUID().replace(/-/g, "").slice(0, 6).toUpperCase();
  return `ZBR-${month}-${suffix}`;
}

export function createDemoOrder(input: { userId: string; idempotencyKey: string; lines: CartLine[]; customer: CustomerAddress; couponCode?: string }) {
  return serial(async () => {
    const data = await load();
    const existing = data.orders.find((order) => order.userId === input.userId && order.idempotencyKey === input.idempotencyKey);
    if (existing) return { order: existing, duplicate: true };
    const commerce = await getDemoCommerceState();
    const activeCampaigns = commerce.campaigns.filter((campaign) => campaign.published && isCampaignActive(campaign));
    const catalog = commerce.products.map((product) => {
      const campaign = activeCampaigns.find((entry) => entry.eligibleProductIds.includes(product.id));
      return campaign ? { ...product, compareAtPrice: campaign.compareAtPrice, price: campaign.salePrice } : product;
    });
    const base = calculateCheckout(input.lines, input.customer, catalog, data.inventory, { shippingZones: commerce.shippingZones.filter((zone) => zone.active) });
    let couponDiscount = 0;
    let couponCode: string | undefined;
    if (input.couponCode) {
      couponCode = input.couponCode.trim().toUpperCase();
      const configured = commerce.coupons.find((entry) => entry.code === couponCode);
      if (!configured) throw new AppError("Coupon is not valid");
      const userUsed = data.orders.filter((order) => order.userId === input.userId && order.couponCode === couponCode).length;
      couponDiscount = validateCoupon({ ...configured, userUsed, eligibleProductIds: configured.eligibleProductIds.length ? configured.eligibleProductIds : undefined }, input.lines, catalog, base.totals.subtotal);
    }
    const calculated = calculateCheckout(input.lines, input.customer, catalog, data.inventory, { shippingZones: commerce.shippingZones.filter((zone) => zone.active), couponDiscount });
    for (const item of calculated.items) data.inventory[item.variantId] = (data.inventory[item.variantId] ?? catalog.flatMap((product) => product.variants).find((variant) => variant.id === item.variantId)?.stock ?? 0) - item.quantity;
    const now = new Date().toISOString();
    const order: Order = {
      id: crypto.randomUUID(),
      orderNumber: orderNumber(),
      userId: input.userId,
      customer: calculated.customer,
      items: calculated.items,
      totals: calculated.totals,
      shippingZoneId: calculated.shipping.zoneId,
      ...(couponCode ? { couponCode } : {}),
      status: "Pending",
      history: [{ from: null, to: "Pending", at: now, actorUid: input.userId }],
      createdAt: now,
      updatedAt: now,
      idempotencyKey: input.idempotencyKey,
    };
    data.orders.unshift(order);
    await save(data);
    if (couponCode) await recordDemoCouponUse(couponCode);
    return { order, duplicate: false };
  });
}

export async function getDemoOrder(orderId: string, userId: string, admin = false) {
  const order = (await load()).orders.find((entry) => entry.id === orderId || entry.orderNumber === orderId);
  if (!order || (!admin && order.userId !== userId)) return null;
  return order;
}

export async function listDemoOrders(userId: string, admin = false) {
  const orders = (await load()).orders;
  return admin ? orders : orders.filter((order) => order.userId === userId);
}

export function transitionDemoOrder(orderId: string, status: OrderStatus, actorUid: string, reason?: string, trackingNumber?: string, trackingUrl?: string, internalNotes?: string) {
  return serial(async () => {
    const data = await load();
    const order = data.orders.find((entry) => entry.id === orderId);
    if (!order) throw new AppError("Order not found", { status: 404 });
    assertOrderTransition(order.status, status);
    const previous = order.status;
    order.status = status;
    order.updatedAt = new Date().toISOString();
    order.history.push({ from: previous, to: status, at: order.updatedAt, actorUid, reason });
    if (trackingNumber) order.trackingNumber = trackingNumber;
    if (trackingUrl) order.trackingUrl = trackingUrl;
    if (internalNotes !== undefined) order.internalNotes = internalNotes;
    if (status === "Cancelled" && !order.restocked) {
      for (const item of order.items) data.inventory[item.variantId] = (data.inventory[item.variantId] || 0) + item.quantity;
      order.restocked = true;
    }
    await save(data);
    return order;
  });
}
