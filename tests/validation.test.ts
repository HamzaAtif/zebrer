import { describe, expect, it } from "vitest";
import { assertOrderTransition, canTransitionOrder, orderTransitions } from "@/lib/commerce/order-status";
import { cartLineSchema, checkoutSchema, orderTransitionSchema } from "@/lib/validation";

const customer = {
  fullName: "Ahsan Khan",
  email: "ahsan@example.com",
  mobile: "03261154801",
  whatsapp: "+923261154801",
  province: "Sindh",
  city: "Karachi",
  address: "House 12, Street 4, Karachi",
};

const checkoutInput = {
  idempotencyKey: "12345678-1234-1234-1234-123456789012",
  lines: [{ productId: "midnight-drop", variantId: "midnight-drop-m", quantity: 2 }],
  customer,
};

describe("cart line schema", () => {
  it("trims identifiers and keeps whole quantities inside the per-line cap", () => {
    expect(cartLineSchema.parse({ productId: " midnight-drop ", variantId: " midnight-drop-m ", quantity: 10 })).toEqual({ productId: "midnight-drop", variantId: "midnight-drop-m", quantity: 10 });
  });

  it("rejects empty identifiers, fractional quantities and quantities outside 1-10", () => {
    expect(() => cartLineSchema.parse({ ...checkoutInput.lines[0], productId: "  " })).toThrow();
    expect(() => cartLineSchema.parse({ ...checkoutInput.lines[0], quantity: 1.5 })).toThrow();
    expect(() => cartLineSchema.parse({ ...checkoutInput.lines[0], quantity: 0 })).toThrow();
    expect(() => cartLineSchema.parse({ ...checkoutInput.lines[0], quantity: 11 })).toThrow();
  });

  it("rejects unknown keys so browser-supplied pricing cannot enter the trust boundary", () => {
    expect(() => cartLineSchema.parse({ ...checkoutInput.lines[0], unitPrice: 1 })).toThrow();
  });
});

describe("checkout schema", () => {
  it("accepts a minimal order and drops nothing from the optional customer fields", () => {
    expect(checkoutSchema.parse({ ...checkoutInput, couponCode: " STORY-10 ", customer: { ...customer, landmark: "Near park", postalCode: "75500", notes: "Call before delivery" } })).toMatchObject({ couponCode: "STORY-10", customer: { landmark: "Near park", postalCode: "75500" } });
  });

  it("requires an idempotency key of 16-80 URL-safe characters", () => {
    expect(() => checkoutSchema.parse({ ...checkoutInput, idempotencyKey: "short" })).toThrow();
    expect(() => checkoutSchema.parse({ ...checkoutInput, idempotencyKey: `key_${"a".repeat(20)}` })).toThrow();
    expect(checkoutSchema.parse({ ...checkoutInput, idempotencyKey: "a".repeat(80) }).idempotencyKey).toHaveLength(80);
  });

  it("requires between one and twenty-five lines", () => {
    expect(() => checkoutSchema.parse({ ...checkoutInput, lines: [] })).toThrow();
    expect(() => checkoutSchema.parse({ ...checkoutInput, lines: Array.from({ length: 26 }, () => checkoutInput.lines[0]) })).toThrow();
  });

  it("rejects malformed customer contact details and over-long free text", () => {
    expect(() => checkoutSchema.parse({ ...checkoutInput, customer: { ...customer, email: "not-an-email" } })).toThrow();
    expect(() => checkoutSchema.parse({ ...checkoutInput, customer: { ...customer, mobile: "0326" } })).toThrow();
    expect(() => checkoutSchema.parse({ ...checkoutInput, customer: { ...customer, address: "Short" } })).toThrow();
    expect(() => checkoutSchema.parse({ ...checkoutInput, customer: { ...customer, notes: "x".repeat(401) } })).toThrow();
  });

  it("rejects unknown keys on the request and on the customer object", () => {
    expect(() => checkoutSchema.parse({ ...checkoutInput, total: 5000 })).toThrow();
    expect(() => checkoutSchema.parse({ ...checkoutInput, customer: { ...customer, country: "PK" } })).toThrow();
  });
});

describe("order transition schema", () => {
  it("accepts a tracked shipment and an explicitly cleared tracking url", () => {
    expect(orderTransitionSchema.parse({ status: "Shipped", trackingNumber: "TRK-1", trackingUrl: "https://courier.example/TRK-1" })).toMatchObject({ status: "Shipped" });
    expect(orderTransitionSchema.parse({ status: "Shipped", trackingUrl: "" }).trackingUrl).toBe("");
  });

  it("rejects unknown statuses, malformed tracking urls and unknown keys", () => {
    expect(() => orderTransitionSchema.parse({ status: "Refunded" })).toThrow();
    expect(() => orderTransitionSchema.parse({ status: "Shipped", trackingUrl: "courier.example" })).toThrow();
    expect(() => orderTransitionSchema.parse({ status: "Shipped", restocked: true })).toThrow();
  });
});

describe("order status machine", () => {
  it("only allows the documented forward moves", () => {
    expect(canTransitionOrder("Pending", "WhatsApp Confirmed")).toBe(true);
    expect(canTransitionOrder("Pending", "Shipped")).toBe(false);
    expect(canTransitionOrder("Shipped", "Delivered")).toBe(true);
    expect(canTransitionOrder("Delivered", "Returned")).toBe(true);
  });

  it("treats cancelled and returned as terminal", () => {
    expect(orderTransitions.Cancelled).toEqual([]);
    expect(orderTransitions.Returned).toEqual([]);
    expect(canTransitionOrder("Cancelled", "Pending")).toBe(false);
  });

  it("names both statuses when asserting an illegal move", () => {
    expect(() => assertOrderTransition("Delivered", "Packed")).toThrow("Cannot move order from Delivered to Packed");
    expect(() => assertOrderTransition("Packed", "Shipped")).not.toThrow();
  });
});
