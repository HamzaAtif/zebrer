import { beforeEach, describe, expect, it } from "vitest";
import { products } from "@/lib/catalog";
import { calculateCheckout } from "@/lib/commerce/checkout";
import { buildWhatsAppMessage, buildWhatsAppUrl } from "@/lib/commerce/whatsapp";
import { createDemoOrder, resetDemoStoreForTests, transitionDemoOrder } from "@/lib/server/demo-store";

const product = products[0];
const line = { productId: product.id, variantId: product.variants[0].id, quantity: 1 };
const customer = { fullName: "Ahsan Khan", email: "ahsan@example.com", mobile: "03261154801", whatsapp: "+923261154801", province: "Sindh", city: "Karachi", address: "House 12, Street 4, Karachi" };

describe("trusted checkout calculation", () => {
  it("ignores browser totals by accepting only item identifiers", () => { const result = calculateCheckout([line], customer, products); expect(result.totals.subtotal).toBe(product.price); expect(result.totals.shipping).toBe(200); expect(result.totals.total).toBe(product.price + 200); });
  it("rejects stock conflicts", () => expect(() => calculateCheckout([{ ...line, quantity: 10 }], customer, products, { [line.variantId]: 1 })).toThrow(/stock/));
});

describe("order idempotency, inventory and confirmation", () => {
  beforeEach(() => resetDemoStoreForTests());
  it("returns the same stored order for a duplicate idempotency key", async () => { const input = { userId: "demo-customer", idempotencyKey: "12345678-1234-1234-1234-123456789012", lines: [line], customer }; const first = await createDemoOrder(input); const second = await createDemoOrder(input); expect(second.duplicate).toBe(true); expect(second.order.id).toBe(first.order.id); });
  it("encodes a friendly WhatsApp confirmation with the full stored order snapshot", async () => { const result = await createDemoOrder({ userId: "demo-customer", idempotencyKey: crypto.randomUUID(), lines: [line], customer }); const message = buildWhatsAppMessage(result.order); const url = buildWhatsAppUrl(result.order, "+923261154801"); expect(message).toContain("Hi Zebrer team! 🖤✨"); expect(message).toContain(result.order.orderNumber); expect(message).toContain(`Email: ${result.order.customer.email}`); expect(message).toContain(`WhatsApp: ${result.order.customer.whatsapp}`); expect(message).toContain(result.order.items[0].name); expect(message).toContain(result.order.customer.address); expect(message).toContain("Please confirm my order"); expect(url).toContain(encodeURIComponent(result.order.orderNumber)); expect(url).not.toContain(" "); });
  it("labels an unrecorded WhatsApp fallback as an order request", async () => { const result = await createDemoOrder({ userId: "demo-customer", idempotencyKey: crypto.randomUUID(), lines: [line], customer }); const message = buildWhatsAppMessage(result.order, { requestOnly: true }); expect(message).toContain("I would like to place"); expect(message).toContain("Request reference"); expect(message).toContain("confirm and record my order"); });
  it("restocks once when cancellation is valid", async () => { const result = await createDemoOrder({ userId: "demo-customer", idempotencyKey: crypto.randomUUID(), lines: [line], customer }); const cancelled = await transitionDemoOrder(result.order.id, "Cancelled", "demo-admin"); expect(cancelled.restocked).toBe(true); await expect(transitionDemoOrder(result.order.id, "Cancelled", "demo-admin")).rejects.toThrow(); });
});
