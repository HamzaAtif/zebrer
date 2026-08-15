import { AppError } from "@/lib/errors";

export function assertIntegerPkr(value: number, field = "price") {
  if (!Number.isSafeInteger(value) || value <= 0) {
    throw new AppError(`${field} must be a positive integer PKR amount`);
  }
  return value;
}

export function validateSalePrice(salePrice: number, compareAtPrice?: number) {
  assertIntegerPkr(salePrice, "salePrice");
  if (compareAtPrice === undefined) return;
  assertIntegerPkr(compareAtPrice, "compareAtPrice");
  if (compareAtPrice <= salePrice) {
    throw new AppError("compareAtPrice must be greater than salePrice");
  }
}

export function savings(compareAtPrice: number, salePrice: number) {
  validateSalePrice(salePrice, compareAtPrice);
  return compareAtPrice - salePrice;
}

export function discountPercent(compareAtPrice: number, salePrice: number) {
  return Math.round((savings(compareAtPrice, salePrice) / compareAtPrice) * 100);
}

export function formatPkr(value: number) {
  if (!Number.isSafeInteger(value) || value < 0) throw new AppError("amount must be a non-negative integer");
  return `Rs ${new Intl.NumberFormat("en-PK", { maximumFractionDigits: 0 }).format(value)}`;
}

