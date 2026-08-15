import "server-only";
import { FieldValue, type DocumentReference } from "firebase-admin/firestore";
import { AppError, codedError } from "@/lib/errors";
import { calculateCheckout } from "@/lib/commerce/checkout";
import { validateCoupon } from "@/lib/commerce/coupon";
import { assertOrderTransition } from "@/lib/commerce/order-status";
import { isCampaignActive } from "@/lib/commerce/promotion";
import { createDemoOrder, getDemoOrder, listDemoOrders, transitionDemoOrder } from "@/lib/server/demo-store";
import { adminServices, firebaseServerAvailable } from "@/lib/server/firebase-admin";
import type { TrustedUser } from "@/lib/server/auth";
import type { CartLine, CustomerAddress, Order, OrderStatus, Product } from "@/lib/types";
import type { AdminCampaign, AdminCoupon, AdminShippingZone } from "@/lib/admin-types";

function humanOrderNumber() {
  return `ZBR-${new Date().toISOString().slice(0, 7).replace("-", "")}-${crypto.randomUUID().replace(/-/g, "").slice(0, 6).toUpperCase()}`;
}

export async function createOrder(user: TrustedUser, input: { idempotencyKey: string; lines: CartLine[]; customer: CustomerAddress; couponCode?: string }) {
  if (input.customer.email.toLowerCase() !== user.email.toLowerCase()) throw new AppError("Checkout email must match the verified account email");
  if (user.demo || !firebaseServerAvailable()) return createDemoOrder({ ...input, userId: user.uid });

  const { db } = adminServices();
  const idempotencyRef = db.collection("idempotency").doc(`${user.uid}__${input.idempotencyKey}`);
  return db.runTransaction(async (transaction) => {
    const existing = await transaction.get(idempotencyRef);
    if (existing.exists) {
      const orderSnapshot = await transaction.get(db.collection("orders").doc(existing.get("orderId")));
      if (!orderSnapshot.exists) throw new Error("Idempotency record is inconsistent");
      return { order: orderSnapshot.data() as Order, duplicate: true };
    }

    const productIds = [...new Set(input.lines.map((line) => line.productId))];
    const productSnapshots = await Promise.all(productIds.map((id) => transaction.get(db.collection("products").doc(id))));
    if (productSnapshots.some((snapshot) => !snapshot.exists)) throw new AppError("A product is no longer available", { status: 409 });
    let catalog = productSnapshots.map((snapshot) => ({ id: snapshot.id, ...snapshot.data() }) as Product);
    const variantIds = [...new Set(input.lines.map((line) => line.variantId))];
    const inventoryRefs = variantIds.map((id) => db.collection("inventory").doc(id));
    const inventorySnapshots = await Promise.all(inventoryRefs.map((ref) => transaction.get(ref)));
    const inventory = Object.fromEntries(inventorySnapshots.map((snapshot, index) => [variantIds[index], Number(snapshot.get("stock") || 0)]));
    const nowDate = new Date();
    const [campaignSnapshot, shippingSnapshot] = await Promise.all([
      transaction.get(db.collection("campaigns").where("published", "==", true).limit(50)),
      transaction.get(db.collection("shippingZones").where("active", "==", true).limit(100)),
    ]);
    const campaigns = campaignSnapshot.docs.map((document) => ({ id: document.id, ...document.data() }) as AdminCampaign).filter((campaign) => isCampaignActive(campaign, nowDate));
    catalog = catalog.map((product) => {
      const campaign = campaigns.find((entry) => entry.eligibleProductIds.includes(product.id));
      return campaign ? { ...product, compareAtPrice: campaign.compareAtPrice, price: campaign.salePrice } : product;
    });
    const shippingZones = shippingSnapshot.docs.map((document) => ({ id: document.id, ...document.data() }) as AdminShippingZone);
    if (!shippingZones.length) throw new AppError("Shipping is temporarily unavailable", { status: 503, code: "SHIPPING_UNCONFIGURED" });

    const base = calculateCheckout(input.lines, input.customer, catalog, inventory, { shippingZones });
    let couponDiscount = 0;
    let couponCode: string | undefined;
    let couponReference: DocumentReference | undefined;
    let redemptionReference: DocumentReference | undefined;
    let userUsed = 0;
    if (input.couponCode) {
      couponCode = input.couponCode.trim().toUpperCase();
      const couponSnapshot = await transaction.get(db.collection("coupons").where("code", "==", couponCode).limit(1));
      if (couponSnapshot.empty) throw new AppError("Coupon is not valid");
      const couponDocument = couponSnapshot.docs[0];
      couponReference = couponDocument.ref;
      redemptionReference = db.collection("couponRedemptions").doc(`${couponDocument.id}__${user.uid}`);
      const redemption = await transaction.get(redemptionReference);
      userUsed = Number(redemption.get("count") || 0);
      const coupon = { id: couponDocument.id, ...couponDocument.data() } as AdminCoupon;
      couponDiscount = validateCoupon({ ...coupon, userUsed, eligibleProductIds: coupon.eligibleProductIds.length ? coupon.eligibleProductIds : undefined }, input.lines, catalog, base.totals.subtotal, nowDate);
    }
    const calculated = calculateCheckout(input.lines, input.customer, catalog, inventory, { shippingZones, couponDiscount });

    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    const order: Order = {
      id,
      orderNumber: humanOrderNumber(),
      userId: user.uid,
      customer: calculated.customer,
      items: calculated.items,
      totals: calculated.totals,
      shippingZoneId: calculated.shipping.zoneId,
      ...(couponCode ? { couponCode } : {}),
      status: "Pending",
      history: [{ from: null, to: "Pending", at: now, actorUid: user.uid }],
      createdAt: now,
      updatedAt: now,
      idempotencyKey: input.idempotencyKey,
    };
    for (const item of calculated.items) {
      transaction.update(db.collection("inventory").doc(item.variantId), { stock: FieldValue.increment(-item.quantity), updatedAt: now });
    }
    transaction.create(db.collection("orders").doc(id), order);
    transaction.create(idempotencyRef, { orderId: id, userId: user.uid, createdAt: now });
    if (couponReference && redemptionReference && couponCode) {
      transaction.update(couponReference, { used: FieldValue.increment(1), updatedAt: now });
      transaction.set(redemptionReference, { couponCode, userId: user.uid, count: userUsed + 1, updatedAt: now }, { merge: true });
    }
    transaction.set(db.collection("carts").doc(user.uid), { userId: user.uid, items: [], updatedAt: now, version: 1 }, { merge: true });
    return { order, duplicate: false };
  });
}

export async function getOrder(user: TrustedUser, id: string) {
  if (user.demo || !firebaseServerAvailable()) return getDemoOrder(id, user.uid, user.admin);
  const snapshot = await adminServices().db.collection("orders").doc(id).get();
  if (!snapshot.exists) return null;
  const order = snapshot.data() as Order;
  if (!user.admin && order.userId !== user.uid) return null;
  return order;
}

export async function listOrders(user: TrustedUser) {
  if (user.demo || !firebaseServerAvailable()) return listDemoOrders(user.uid, user.admin);
  const base = adminServices().db.collection("orders");
  const query = user.admin ? base.orderBy("createdAt", "desc").limit(250) : base.where("userId", "==", user.uid).orderBy("createdAt", "desc").limit(50);
  const snapshot = await query.get();
  return snapshot.docs.map((document) => document.data() as Order);
}

export async function transitionOrder(user: TrustedUser, id: string, next: OrderStatus, reason?: string, trackingNumber?: string, trackingUrl?: string, internalNotes?: string) {
  if (!user.admin) throw codedError("ADMIN_REQUIRED", 403);
  if (user.demo || !firebaseServerAvailable()) return transitionDemoOrder(id, next, user.uid, reason, trackingNumber, trackingUrl, internalNotes);
  const { db } = adminServices();
  return db.runTransaction(async (transaction) => {
    const reference = db.collection("orders").doc(id);
    const snapshot = await transaction.get(reference);
    if (!snapshot.exists) throw new AppError("Order not found", { status: 404 });
    const order = snapshot.data() as Order;
    assertOrderTransition(order.status, next);
    const now = new Date().toISOString();
    const event = { from: order.status, to: next, at: now, actorUid: user.uid, ...(reason ? { reason } : {}) };
    const updates: Record<string, unknown> = { status: next, updatedAt: now, history: FieldValue.arrayUnion(event) };
    if (trackingNumber) updates.trackingNumber = trackingNumber;
    if (trackingUrl) updates.trackingUrl = trackingUrl;
    if (internalNotes !== undefined) updates.internalNotes = internalNotes;
    if (next === "Cancelled" && !order.restocked) {
      for (const item of order.items) transaction.update(db.collection("inventory").doc(item.variantId), { stock: FieldValue.increment(item.quantity), updatedAt: now });
      updates.restocked = true;
    }
    transaction.update(reference, updates);
    transaction.create(db.collection("auditLogs").doc(), { type: "order.status", orderId: id, actorUid: user.uid, from: order.status, to: next, at: now });
    return { ...order, ...updates, status: next, updatedAt: now, history: [...order.history, event] } as Order;
  });
}
