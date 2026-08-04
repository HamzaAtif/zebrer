import { describe, expect, it } from "vitest";
import { discountPercent, formatPkr, savings, validateSalePrice } from "@/lib/commerce/money";

describe("integer PKR pricing", () => {
  it("formats launch amounts consistently", () => expect(formatPkr(2200)).toBe("Rs 2,200"));
  it.each([[4400, 2200, 50], [5000, 3000, 40], [4300, 2800, 35], [3500, 2200, 37]])("derives %s to %s as %s%%", (compareAt, sale, expected) => expect(discountPercent(compareAt, sale)).toBe(expected));
  it("derives savings", () => expect(savings(4400, 2200)).toBe(2200));
  it.each([[0, 100], [-1, 100], [100, 100], [100.5, 50]])("rejects invalid compare-at/sale combinations", (compareAt, sale) => expect(() => validateSalePrice(sale, compareAt)).toThrow());
});

