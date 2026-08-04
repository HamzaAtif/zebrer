import { describe, expect, it } from "vitest";
import { products } from "@/lib/catalog";
import { calculateCheckout } from "@/lib/commerce/checkout";
import { parseAdminResource } from "@/lib/validation-admin";

describe("admin trust-boundary validation", () => {
  it("accepts a complete product and rejects dishonest pricing", () => {
    expect(parseAdminResource("products", products[0])).toMatchObject({ id: products[0].id });
    expect(() => parseAdminResource("products", { ...products[0], compareAtPrice: products[0].price })).toThrow(/Compare-at price/);
  });

  it("rejects duplicate SKUs and malformed campaign windows", () => {
    const product = { ...products[0], variants: [products[0].variants[0], { ...products[0].variants[1], sku: products[0].variants[0].sku }] };
    expect(() => parseAdminResource("products", product)).toThrow(/SKUs must be unique/);
    expect(() => parseAdminResource("campaigns", { id: "bad-window", name: "Bad window", compareAtPrice: 5000, salePrice: 3000, eligibleProductIds: [products[0].id], startsAt: "2026-09-01T00:00:00.000Z", endsAt: "2026-08-01T00:00:00.000Z", countdownVisible: true, banner: "", stockMessage: "", published: true })).toThrow(/end after/);
  });

  it("requires one coupon discount mode and normalizes shipping matchers", () => {
    const base = { id: "story-10", code: "STORY-10", active: true, startsAt: "2026-08-01T00:00:00.000Z", endsAt: "2026-09-01T00:00:00.000Z", minimumSubtotal: 0, totalLimit: 100, used: 0, perUserLimit: 1, eligibleProductIds: [], stacksWithSales: false };
    expect(() => parseAdminResource("coupons", base)).toThrow(/exactly one/);
    expect(parseAdminResource("shippingZones", { id: "karachi-test", label: "Karachi test", fee: 200, provinces: [" Sindh "], cities: [" Karachi "], active: true, remote: false, freeShippingThreshold: 7500, deliveryWindow: "Draft" })).toMatchObject({ provinces: ["sindh"], cities: ["karachi"] });
  });
});

describe("trusted checkout adjustments", () => {
  it("applies a validated coupon before zone-specific free shipping", () => {
    const product = products[3];
    const result = calculateCheckout([{ productId: product.id, variantId: product.variants[0].id, quantity: 1 }], { fullName: "Ahsan Khan", email: "customer@example.com", mobile: "03261154801", whatsapp: "03261154801", province: "Sindh", city: "Karachi", address: "House 12, Street 4" }, products, undefined, { couponDiscount: 200, shippingZones: [{ id: "karachi", label: "Karachi", fee: 250, provinces: ["sindh"], cities: ["karachi"], freeShippingThreshold: 2000 }] });
    expect(result.totals).toMatchObject({ subtotal: 2600, couponDiscount: 200, shipping: 0, total: 2400 });
  });
});
