import "server-only";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { FieldValue } from "firebase-admin/firestore";
import type { AdminContent, AdminCoupon, AdminCampaign, AdminCategory, AdminCollection, AdminShippingZone, AdminSizeGuide, AdminStoreSnapshot, AdminWritableResource, AdminWritableValue } from "@/lib/admin-types";
import { AppError, codedError } from "@/lib/errors";
import { products as developmentProducts, categoryLabels } from "@/lib/catalog";
import { siteConfig } from "@/lib/config";
import { developmentFreeShippingThreshold, developmentShippingZones } from "@/lib/commerce/shipping";
import { logServerError } from "@/lib/server/log";
import { adminServices, firebaseServerAvailable } from "@/lib/server/firebase-admin";
import type { TrustedUser } from "@/lib/server/auth";
import type { Product } from "@/lib/types";

const dataDirectory = path.join(process.cwd(), ".data");
const demoPath = path.join(dataDirectory, "zebrer-admin-demo.json");
let demoQueue = Promise.resolve();

function defaultSnapshot(): AdminStoreSnapshot {
  const categories: AdminCategory[] = Object.entries(categoryLabels).map(([slug, label]) => ({ id: slug, slug, label, description: `Development ${label.toLowerCase()} category.`, published: true }));
  const collections: AdminCollection[] = [{ id: "new-drop", slug: "new-drop", title: "New Drop", description: "Current development launch edit.", productIds: developmentProducts.filter((product) => product.tags.includes("new")).map((product) => product.id), published: true }];
  const sizeGuides: AdminSizeGuide[] = [{ id: "default-tops", label: "Default tops", published: true, rows: (["M", "L", "XL"] as const).map((size, index) => ({ size, chestIn: 44 + index * 3, lengthIn: 28 + index, shoulderIn: 21 + index })) }];
  const campaigns: AdminCampaign[] = [{ id: siteConfig.campaign.id, name: siteConfig.campaign.name, compareAtPrice: 5000, salePrice: 3000, eligibleProductIds: ["midnight-drop"], startsAt: siteConfig.campaign.startsAt, endsAt: siteConfig.campaign.endsAt, countdownVisible: true, banner: "Development promotion — owner approval required", stockMessage: "Development stock only", published: false }];
  const coupons: AdminCoupon[] = [];
  const shippingZones: AdminShippingZone[] = developmentShippingZones.map((zone) => ({ ...zone, active: true, remote: zone.remote === true, freeShippingThreshold: developmentFreeShippingThreshold, deliveryWindow: "Draft only — confirm with courier" }));
  const content: AdminContent[] = [{ id: "home", announcement: "Development storefront · draft catalog and shipping require owner approval", heroEyebrow: "Zebrer · Pakistan · Development campaign", heroTitle: "Wear Your Story", heroBody: "Quiet confidence. Generous volume. Clothes made to hold their ground.", primaryCtaLabel: "Shop new drop", primaryCtaHref: "/new-drops", published: true }];
  return { products: structuredClone(developmentProducts), categories, collections, sizeGuides, campaigns, coupons, shippingZones, content, customers: [] };
}

async function loadDemo(): Promise<AdminStoreSnapshot> {
  let raw: string;
  try {
    raw = await readFile(demoPath, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return defaultSnapshot();
    throw error;
  }
  try {
    const parsed = JSON.parse(raw) as AdminStoreSnapshot;
    return { ...defaultSnapshot(), ...parsed, customers: [] };
  } catch (error) {
    throw new Error(`Demo admin store at ${demoPath} is not valid JSON; move or delete the file to rebuild it`, { cause: error });
  }
}

async function saveDemo(data: AdminStoreSnapshot) {
  await mkdir(dataDirectory, { recursive: true });
  const temporary = `${demoPath}.${process.pid}.tmp`;
  await writeFile(temporary, JSON.stringify({ ...data, customers: [] }, null, 2), "utf8");
  await rename(temporary, demoPath);
}

function serialDemo<T>(operation: () => Promise<T>) {
  const result = demoQueue.then(operation, operation);
  demoQueue = result.then(() => undefined, () => undefined);
  return result;
}

function assertAdmin(user: TrustedUser) {
  if (!user.admin) throw codedError("ADMIN_REQUIRED", 403);
}

function documentId(value: AdminWritableValue) {
  return value.id;
}

export async function getAdminStore(user: TrustedUser): Promise<AdminStoreSnapshot> {
  assertAdmin(user);
  if (user.demo || !firebaseServerAvailable()) return loadDemo();
  const { db } = adminServices();
  const resourceNames: AdminWritableResource[] = ["products", "categories", "collections", "sizeGuides", "campaigns", "coupons", "shippingZones", "content"];
  const [resources, customersSnapshot, inventorySnapshot] = await Promise.all([
    Promise.all(resourceNames.map((resource) => db.collection(resource).limit(500).get())),
    db.collection("users").orderBy("updatedAt", "desc").limit(100).get().catch((error: unknown) => {
      // A missing composite index is the only failure the unordered read can recover from.
      if ((error as { code?: number | string }).code !== 9 && (error as { code?: number | string }).code !== "failed-precondition") throw error;
      logServerError("admin-store.customers-order-by", error);
      return db.collection("users").limit(100).get();
    }),
    db.collection("inventory").limit(2_000).get(),
  ]);
  const inventory = Object.fromEntries(inventorySnapshot.docs.map((document) => [document.id, Number(document.get("stock") || 0)]));
  const snapshot = defaultSnapshot();
  for (const [index, resource] of resourceNames.entries()) {
    const values = resources[index].docs.map((document) => ({ id: document.id, ...document.data() }));
    (snapshot[resource] as AdminWritableValue[]) = values as AdminWritableValue[];
  }
  snapshot.products = snapshot.products.map((product) => ({ ...product, variants: product.variants.map((variant) => ({ ...variant, stock: inventory[variant.id] ?? variant.stock })) }));
  snapshot.customers = customersSnapshot.docs.map((document) => ({ uid: document.id, displayName: String(document.get("displayName") || ""), email: String(document.get("email") || ""), phone: String(document.get("phone") || ""), createdAt: String(document.get("createdAt") || ""), updatedAt: String(document.get("updatedAt") || "") }));
  return snapshot;
}

export async function saveAdminResource(user: TrustedUser, resource: AdminWritableResource, value: AdminWritableValue) {
  assertAdmin(user);
  const now = new Date().toISOString();
  const persisted = { ...value, updatedAt: now } as AdminWritableValue;
  if (user.demo || !firebaseServerAvailable()) {
    return serialDemo(async () => {
      const data = await loadDemo();
      const values = data[resource] as AdminWritableValue[];
      const index = values.findIndex((entry) => entry.id === value.id);
      if (index >= 0) values[index] = persisted; else values.unshift(persisted);
      await saveDemo(data);
      return persisted;
    });
  }
  const { db } = adminServices();
  const batch = db.batch();
  batch.set(db.collection(resource).doc(documentId(value)), persisted, { merge: false });
  if (resource === "products") {
    const product = persisted as Product;
    for (const variant of product.variants) batch.set(db.collection("inventory").doc(variant.id), { productId: product.id, variantId: variant.id, sku: variant.sku, stock: variant.stock, updatedAt: now }, { merge: true });
  }
  batch.create(db.collection("auditLogs").doc(), { type: `admin.${resource}.save`, resourceId: documentId(value), actorUid: user.uid, at: now });
  await batch.commit();
  return persisted;
}

export async function deleteAdminResource(user: TrustedUser, resource: AdminWritableResource, id: string) {
  assertAdmin(user);
  if (!/^[a-z0-9][a-z0-9-]{0,79}$/.test(id)) throw new AppError("Invalid resource ID");
  if (user.demo || !firebaseServerAvailable()) {
    return serialDemo(async () => {
      const data = await loadDemo();
      const values = data[resource] as AdminWritableValue[];
      const existing = values.find((entry) => entry.id === id);
      if (!existing) throw new AppError("Resource not found", { status: 404 });
      (data[resource] as AdminWritableValue[]) = values.filter((entry) => entry.id !== id);
      await saveDemo(data);
      return existing;
    });
  }
  const { db } = adminServices();
  const batch = db.batch();
  const reference = db.collection(resource).doc(id);
  if (resource === "products") {
    const snapshot = await reference.get();
    const product = snapshot.data() as Product | undefined;
    for (const variant of product?.variants || []) batch.delete(db.collection("inventory").doc(variant.id));
  }
  batch.delete(reference);
  batch.create(db.collection("auditLogs").doc(), { type: `admin.${resource}.delete`, resourceId: id, actorUid: user.uid, at: FieldValue.serverTimestamp() });
  await batch.commit();
  return { id };
}

export async function getDemoCommerceState() {
  return loadDemo();
}

export function recordDemoCouponUse(code: string) {
  return serialDemo(async () => {
    const data = await loadDemo();
    const coupon = data.coupons.find((entry) => entry.code === code);
    if (!coupon) throw new AppError("Coupon is no longer available");
    if (coupon.used >= coupon.totalLimit) throw new AppError("Coupon usage limit reached");
    coupon.used += 1;
    coupon.updatedAt = new Date().toISOString();
    await saveDemo(data);
  });
}
