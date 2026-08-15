import { beforeEach, describe, expect, it, vi } from "vitest";
import { products } from "@/lib/catalog";
import { createOrder, getOrder, listOrders, transitionOrder } from "@/lib/server/orders";
import { resetDemoStoreForTests } from "@/lib/server/demo-store";
import type { TrustedUser } from "@/lib/server/auth";

vi.mock("@/lib/server/firebase-admin", () => ({ firebaseServerAvailable: () => false, adminServices: () => { throw new Error("Firebase Admin must not be used in the local demo"); } }));

const product = products[0];
const line = { productId: product.id, variantId: product.variants[0].id, quantity: 1 };
const customer = { fullName: "Ahsan Khan", email: "ahsan@example.com", mobile: "03261154801", whatsapp: "+923261154801", province: "Sindh", city: "Karachi", address: "House 12, Street 4, Karachi" };
const shopper: TrustedUser = { uid: "demo-customer", email: "ahsan@example.com", emailVerified: true, admin: false, demo: true };
const otherShopper: TrustedUser = { ...shopper, uid: "demo-other", email: "other@example.com" };
const admin: TrustedUser = { uid: "demo-admin", email: "admin@zebrer.invalid", emailVerified: true, admin: true, demo: true };

function place(user: TrustedUser = shopper, overrides: Partial<{ idempotencyKey: string; customer: typeof customer }> = {}) {
  return createOrder(user, { idempotencyKey: crypto.randomUUID(), lines: [line], customer: { ...customer, email: user.email }, ...overrides });
}

beforeEach(() => resetDemoStoreForTests());

describe("createOrder", () => {
  it("records a pending order priced from the trusted catalog", async () => {
    const { order, duplicate } = await place();
    expect(duplicate).toBe(false);
    expect(order).toMatchObject({ userId: shopper.uid, status: "Pending" });
    expect(order.orderNumber).toMatch(/^ZBR-\d{6}-[A-Z0-9]{6}$/);
    expect(order.totals.subtotal).toBe(product.price);
    expect(order.history).toEqual([expect.objectContaining({ from: null, to: "Pending", actorUid: shopper.uid })]);
  });

  it("refuses a checkout email that does not match the verified account, ignoring case", async () => {
    await expect(createOrder(shopper, { idempotencyKey: crypto.randomUUID(), lines: [line], customer: { ...customer, email: "someone-else@example.com" } })).rejects.toThrow(/must match the verified account email/);
    await expect(createOrder(shopper, { idempotencyKey: crypto.randomUUID(), lines: [line], customer: { ...customer, email: "AHSAN@EXAMPLE.COM" } })).resolves.toMatchObject({ duplicate: false });
  });

  it("returns the stored order for a replayed idempotency key", async () => {
    const idempotencyKey = crypto.randomUUID();
    const first = await place(shopper, { idempotencyKey });
    const replay = await place(shopper, { idempotencyKey });
    expect(replay).toMatchObject({ duplicate: true });
    expect(replay.order.id).toBe(first.order.id);
  });

  it("scopes idempotency keys per customer", async () => {
    const idempotencyKey = crypto.randomUUID();
    const first = await place(shopper, { idempotencyKey });
    const second = await place(otherShopper, { idempotencyKey });
    expect(second.duplicate).toBe(false);
    expect(second.order.id).not.toBe(first.order.id);
  });
});

describe("getOrder and listOrders", () => {
  it("hides another customer's order but exposes it to an admin", async () => {
    const { order } = await place();
    expect(await getOrder(shopper, order.id)).toMatchObject({ id: order.id });
    expect(await getOrder(otherShopper, order.id)).toBeNull();
    expect(await getOrder(admin, order.id)).toMatchObject({ id: order.id });
    expect(await getOrder(shopper, "missing")).toBeNull();
  });

  it("lists only the caller's orders unless the caller is an admin", async () => {
    const mine = await place();
    const theirs = await place(otherShopper);
    expect((await listOrders(shopper)).map((order) => order.id)).toEqual([mine.order.id]);
    expect((await listOrders(admin)).map((order) => order.id).sort()).toEqual([mine.order.id, theirs.order.id].sort());
  });
});

describe("transitionOrder", () => {
  it("requires the admin claim", async () => {
    const { order } = await place();
    await expect(transitionOrder(shopper, order.id, "WhatsApp Confirmed")).rejects.toThrow("ADMIN_REQUIRED");
  });

  it("advances a valid status and records the actor, reason and tracking", async () => {
    const { order } = await place();
    const confirmed = await transitionOrder(admin, order.id, "WhatsApp Confirmed", "Customer confirmed on WhatsApp");
    expect(confirmed.status).toBe("WhatsApp Confirmed");
    const packed = await transitionOrder(admin, order.id, "Packed");
    const shipped = await transitionOrder(admin, packed.id, "Shipped", undefined, "TRK-1", "https://courier.example/TRK-1", "Handed to courier");
    expect(shipped).toMatchObject({ status: "Shipped", trackingNumber: "TRK-1", trackingUrl: "https://courier.example/TRK-1", internalNotes: "Handed to courier" });
    expect(shipped.history.map((event) => event.to)).toEqual(["Pending", "WhatsApp Confirmed", "Packed", "Shipped"]);
    expect(shipped.history[1]).toMatchObject({ actorUid: admin.uid, reason: "Customer confirmed on WhatsApp" });
  });

  it("rejects an illegal status jump and an unknown order", async () => {
    const { order } = await place();
    await expect(transitionOrder(admin, order.id, "Delivered")).rejects.toThrow(/Cannot move order/);
    await expect(transitionOrder(admin, "missing", "Packed")).rejects.toThrow();
  });
});
