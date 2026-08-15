import { describe, expect, it } from "vitest";
import { products } from "@/lib/catalog";
import { cartSubtotal, maxCartQuantity, resolveCartLines, selectableQuantity } from "@/lib/commerce/cart";
import { createOrderNumber } from "@/lib/commerce/order-number";
import { applyCampaignPricing } from "@/lib/commerce/promotion";

const window = { startsAt: "2026-08-01T00:00:00.000Z", endsAt: "2026-08-31T18:59:59.000Z" };
const during = new Date("2026-08-10T00:00:00.000Z");

describe("campaign pricing overlay", () => {
  const catalog = [{ id: "a", price: 5000 }, { id: "b", price: 4000 }];
  const campaign = { ...window, compareAtPrice: 5000, salePrice: 3000, eligibleProductIds: ["a"] };
  it("overrides eligible products only", () => expect(applyCampaignPricing(catalog, [campaign], during)).toEqual([{ id: "a", price: 3000, compareAtPrice: 5000 }, { id: "b", price: 4000 }]));
  it("ignores unpublished and expired campaigns", () => {
    expect(applyCampaignPricing(catalog, [{ ...campaign, published: false }], during)).toEqual(catalog);
    expect(applyCampaignPricing(catalog, [campaign], new Date("2026-09-05T00:00:00.000Z"))).toEqual(catalog);
  });
});

describe("cart resolution", () => {
  const product = products[0];
  const variant = product.variants[0];
  it("drops lines whose product or variant is gone", () => expect(resolveCartLines([{ productId: "bad", variantId: variant.id, quantity: 1 }, { productId: product.id, variantId: "bad", quantity: 1 }], products)).toEqual([]));
  it("sums resolved lines only", () => expect(cartSubtotal(resolveCartLines([{ productId: product.id, variantId: variant.id, quantity: 2 }, { productId: "bad", variantId: "bad", quantity: 5 }], products))).toBe(product.price * 2));
  it("clamps the selectable quantity between one and the cart maximum", () => { expect(selectableQuantity(0)).toBe(1); expect(selectableQuantity(50)).toBe(maxCartQuantity); expect(selectableQuantity(3)).toBe(3); });
});

describe("order numbers", () => {
  it("carries the prefix and campaign month", () => expect(createOrderNumber("ZBR", during)).toMatch(/^ZBR-202608-[0-9A-F]{6}$/));
  it("stays unique across calls", () => expect(createOrderNumber()).not.toBe(createOrderNumber()));
});
