import { formatPkr } from "@/lib/commerce/money";
import type { Order } from "@/lib/types";

export function buildWhatsAppMessage(order: Order) {
  const lines = [
    `ZEBRER COD order confirmation`,
    `Order: ${order.orderNumber}`,
    `Customer: ${order.customer.fullName}`,
    `Mobile: ${order.customer.mobile}`,
    `Items:`,
    ...order.items.map((item) => `- ${item.name} — ${item.size}/${item.color} × ${item.quantity} — ${formatPkr(item.lineTotal)}`),
    `Subtotal: ${formatPkr(order.totals.subtotal)}`,
    `Discount: ${formatPkr(order.totals.productDiscount + order.totals.couponDiscount)}`,
    `Shipping: ${order.totals.shipping === 0 ? "Free" : formatPkr(order.totals.shipping)}`,
    `COD total: ${formatPkr(order.totals.total)}`,
    `Deliver to: ${order.customer.address}, ${order.customer.city}, ${order.customer.province}`,
    order.customer.landmark ? `Landmark: ${order.customer.landmark}` : "",
    `Please confirm this order for Cash on Delivery.`,
  ];
  return lines.filter(Boolean).join("\n");
}

export function buildWhatsAppUrl(order: Order, configuredNumber: string) {
  const digits = configuredNumber.replace(/\D/g, "");
  if (!/^923\d{9}$/.test(digits)) throw new Error("WhatsApp support number is invalid");
  return `https://wa.me/${digits}?text=${encodeURIComponent(buildWhatsAppMessage(order))}`;
}

