import { AppError } from "@/lib/errors";
import { formatPkr } from "@/lib/commerce/money";
import type { Order } from "@/lib/types";

export function buildWhatsAppMessage(order: Order, options: { requestOnly?: boolean } = {}) {
  const requestOnly = options.requestOnly === true;
  const lines = [
    `Hi Zebrer team! 🖤✨`,
    requestOnly
      ? `I would like to place this Cash on Delivery order and I am excited to wear my story.`
      : `I just placed a Cash on Delivery order and I am excited to wear my story.`,
    ``,
    `${requestOnly ? "Request reference" : "Order"}: ${order.orderNumber}`,
    `Name: ${order.customer.fullName}`,
    `Email: ${order.customer.email}`,
    `Mobile: ${order.customer.mobile}`,
    `WhatsApp: ${order.customer.whatsapp}`,
    ``,
    `My pieces:`,
    ...order.items.map((item) => `• ${item.name} — ${item.size}/${item.color} × ${item.quantity} — ${formatPkr(item.lineTotal)}`),
    ``,
    `Subtotal: ${formatPkr(order.totals.subtotal)}`,
    `Discount: ${formatPkr(order.totals.productDiscount + order.totals.couponDiscount)}`,
    `Shipping: ${order.totals.shipping === 0 ? "Free" : formatPkr(order.totals.shipping)}`,
    `COD total: ${formatPkr(order.totals.total)}`,
    ``,
    `Deliver to: ${order.customer.address}, ${order.customer.city}, ${order.customer.province}`,
    order.customer.landmark ? `Landmark: ${order.customer.landmark}` : "",
    order.customer.postalCode ? `Postal code: ${order.customer.postalCode}` : "",
    order.customer.notes ? `Delivery notes: ${order.customer.notes}` : "",
    ``,
    requestOnly
      ? `Please confirm and record my order when you can. Thank you! 🌙`
      : `Please confirm my order when you can. Thank you! 🌙`,
  ];
  return lines.filter(Boolean).join("\n");
}

export function buildWhatsAppUrl(order: Order, configuredNumber: string, options: { requestOnly?: boolean } = {}) {
  const digits = configuredNumber.replace(/\D/g, "");
  if (!/^923\d{9}$/.test(digits)) throw new AppError("WhatsApp support number is invalid");
  return `https://wa.me/${digits}?text=${encodeURIComponent(buildWhatsAppMessage(order, options))}`;
}
