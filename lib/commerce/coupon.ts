import { AppError } from "@/lib/errors";
import type { CartLine, Product } from "@/lib/types";

export interface Coupon {
  code: string;
  active: boolean;
  startsAt: string;
  endsAt: string;
  percentOff?: number;
  amountOff?: number;
  minimumSubtotal: number;
  totalLimit: number;
  used: number;
  perUserLimit: number;
  userUsed: number;
  eligibleProductIds?: string[];
  stacksWithSales: boolean;
}

export function validateCoupon(coupon: Coupon, lines: CartLine[], catalog: Product[], subtotal: number, now = new Date()) {
  if (!coupon.active || now < new Date(coupon.startsAt) || now >= new Date(coupon.endsAt)) throw new AppError("Coupon is not active");
  if (subtotal < coupon.minimumSubtotal) throw new AppError("Order does not meet the coupon minimum");
  if (coupon.used >= coupon.totalLimit || coupon.userUsed >= coupon.perUserLimit) throw new AppError("Coupon usage limit reached");
  const eligible = lines.filter((line) => !coupon.eligibleProductIds?.length || coupon.eligibleProductIds.includes(line.productId));
  if (!eligible.length) throw new AppError("Coupon does not apply to these items");
  if (!coupon.stacksWithSales) {
    const hasSale = eligible.some((line) => catalog.find((product) => product.id === line.productId)?.compareAtPrice);
    if (hasSale) throw new AppError("Coupon cannot be combined with sale pricing");
  }
  const eligibleSubtotal = eligible.reduce((sum, line) => sum + (catalog.find((product) => product.id === line.productId)?.price || 0) * line.quantity, 0);
  const raw = coupon.percentOff ? Math.round((eligibleSubtotal * coupon.percentOff) / 100) : coupon.amountOff || 0;
  return Math.max(0, Math.min(raw, subtotal));
}
