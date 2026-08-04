import { describe, expect, it } from "vitest";
import { products } from "@/lib/catalog";
import { mergeCarts } from "@/lib/commerce/cart";
import { countdownParts, isCampaignActive, karachiDateTime } from "@/lib/commerce/promotion";
import { calculateShipping } from "@/lib/commerce/shipping";
import { normalizePakistanPhone } from "@/lib/commerce/phone";
import { assertOrderTransition, canTransitionOrder } from "@/lib/commerce/order-status";
import { validateCoupon } from "@/lib/commerce/coupon";

describe("campaign time", () => {
  const campaign = { startsAt: "2026-08-01T00:00:00.000Z", endsAt: "2026-08-31T18:59:59.000Z" };
  it("uses inclusive start and exclusive end", () => { expect(isCampaignActive(campaign, new Date(campaign.startsAt))).toBe(true); expect(isCampaignActive(campaign, new Date(campaign.endsAt))).toBe(false); });
  it("stops at zero without negative fields", () => expect(countdownParts(campaign.endsAt, new Date("2026-09-01T00:00:00Z"))).toEqual({ expired: true, days: 0, hours: 0, minutes: 0, seconds: 0 }));
  it("formats admin time in Karachi", () => expect(karachiDateTime("2026-08-01T00:00:00Z")).toMatch(/5:00|05:00/));
});

describe("Pakistani checkout primitives", () => {
  it.each([["0326 1154801", "+923261154801"], ["3261154801", "+923261154801"], ["+92-326-1154801", "+923261154801"]])("normalizes %s", (input, expected) => expect(normalizePakistanPhone(input)).toBe(expected));
  it("rejects invalid numbers", () => expect(() => normalizePakistanPhone("12345")).toThrow());
  it("matches explicit cities and free threshold", () => { expect(calculateShipping("Sindh", "Karachi", 3000).fee).toBe(200); expect(calculateShipping("Punjab", "Lahore", 8000).fee).toBe(0); });
  it("rejects unsupported provinces", () => expect(() => calculateShipping("Unknown", "Unknown", 3000)).toThrow());
});

describe("cart merge and order transitions", () => {
  const product = products[0]; const variant = product.variants[0];
  it("adds quantities and clamps to stock", () => expect(mergeCarts([{ productId: product.id, variantId: variant.id, quantity: 8 }], [{ productId: product.id, variantId: variant.id, quantity: 8 }], products).lines[0].quantity).toBe(variant.stock));
  it("removes invalid variants", () => expect(mergeCarts([{ productId: "bad", variantId: "bad", quantity: 1 }], [], products).lines).toEqual([]));
  it("enforces the transition matrix", () => { expect(canTransitionOrder("Pending", "WhatsApp Confirmed")).toBe(true); expect(() => assertOrderTransition("Pending", "Delivered")).toThrow(); });
});

describe("coupon boundaries", () => {
  const product = products.find((entry) => !entry.compareAtPrice)!; const line = { productId: product.id, variantId: product.variants[0].id, quantity: 1 };
  const base = { code: "STORY10", active: true, startsAt: "2026-08-01T00:00:00Z", endsAt: "2026-09-01T00:00:00Z", percentOff: 10, minimumSubtotal: 1000, totalLimit: 100, used: 0, perUserLimit: 1, userUsed: 0, stacksWithSales: false };
  it("computes an eligible percentage", () => expect(validateCoupon(base, [line], products, product.price, new Date("2026-08-10"))).toBe(Math.round(product.price * .1)));
  it("rejects expiry and usage limits", () => { expect(() => validateCoupon(base, [line], products, product.price, new Date("2026-10-10"))).toThrow(); expect(() => validateCoupon({ ...base, used: 100 }, [line], products, product.price, new Date("2026-08-10"))).toThrow(); });
});

