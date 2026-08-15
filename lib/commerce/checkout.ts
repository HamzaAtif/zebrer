import { AppError } from "@/lib/errors";
import { calculateShipping, type ShippingZone } from "@/lib/commerce/shipping";
import { normalizePakistanPhone } from "@/lib/commerce/phone";
import type { CartLine, CustomerAddress, OrderItemSnapshot, OrderTotals, Product } from "@/lib/types";

export function calculateCheckout(
  lines: CartLine[],
  customer: CustomerAddress,
  catalog: Product[],
  inventoryOverride?: Record<string, number>,
  options?: { shippingZones?: ShippingZone[]; freeShippingThreshold?: number | null; couponDiscount?: number },
) {
  if (!lines.length) throw new AppError("Cart is empty");
  const normalizedCustomer = {
    ...customer,
    fullName: customer.fullName.trim(),
    email: customer.email.trim().toLowerCase(),
    city: customer.city.trim(),
    province: customer.province.trim(),
    address: customer.address.trim(),
    mobile: normalizePakistanPhone(customer.mobile),
    whatsapp: normalizePakistanPhone(customer.whatsapp),
  };
  if (normalizedCustomer.fullName.length < 2 || normalizedCustomer.address.length < 8) throw new AppError("Complete customer name and address are required");

  let compareAtTotal = 0;
  const items: OrderItemSnapshot[] = lines.map((line) => {
    if (!Number.isSafeInteger(line.quantity) || line.quantity < 1 || line.quantity > 10) throw new AppError("Invalid quantity");
    const product = catalog.find((entry) => entry.id === line.productId && entry.published);
    const variant = product?.variants.find((entry) => entry.id === line.variantId);
    if (!product || !variant) throw new AppError("A cart item is no longer available");
    const available = inventoryOverride?.[variant.id] ?? variant.stock;
    if (available < line.quantity) throw new AppError(`${product.name} does not have enough stock`);
    const lineTotal = product.price * line.quantity;
    compareAtTotal += (product.compareAtPrice || product.price) * line.quantity;
    return {
      productId: product.id,
      variantId: variant.id,
      name: product.name,
      sku: variant.sku,
      size: variant.size,
      color: variant.color,
      quantity: line.quantity,
      unitPrice: product.price,
      lineTotal,
      image: product.images[0],
    };
  });
  const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);
  const couponDiscount = options?.couponDiscount || 0;
  if (!Number.isSafeInteger(couponDiscount) || couponDiscount < 0 || couponDiscount > subtotal) throw new AppError("Invalid coupon discount");
  const shipping = calculateShipping(normalizedCustomer.province, normalizedCustomer.city, subtotal - couponDiscount, options?.shippingZones, options?.freeShippingThreshold);
  const totals: OrderTotals = {
    subtotal,
    productDiscount: Math.max(0, compareAtTotal - subtotal),
    couponDiscount,
    shipping: shipping.fee,
    total: subtotal - couponDiscount + shipping.fee,
  };
  return { customer: normalizedCustomer, items, totals, shipping };
}
