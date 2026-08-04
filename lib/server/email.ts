import "server-only";
import type { Order } from "@/lib/types";

function redact(value: string) {
  const [local, domain] = value.split("@");
  return domain ? `${local.slice(0, 2)}***@${domain}` : "redacted";
}

export async function queueOrderEmails(order: Order) {
  const provider = process.env.EMAIL_PROVIDER || "console";
  if (provider === "console") {
    if (process.env.NODE_ENV !== "test") console.info("[email:capture]", { orderNumber: order.orderNumber, recipient: redact(order.customer.email), templates: ["customer-receipt", "owner-new-order"] });
    return { provider: "capture", queued: true };
  }
  if (provider !== "resend" || !process.env.RESEND_API_KEY || !process.env.ORDER_FROM_EMAIL || !process.env.OWNER_NOTIFICATION_EMAIL) {
    throw new Error("Transactional email provider is not fully configured");
  }
  const payloads = [
    { from: process.env.ORDER_FROM_EMAIL, to: order.customer.email, subject: `Zebrer order ${order.orderNumber}`, text: `Your Cash on Delivery order ${order.orderNumber} has been recorded. Total: Rs ${order.totals.total.toLocaleString("en-PK")}.` },
    { from: process.env.ORDER_FROM_EMAIL, to: process.env.OWNER_NOTIFICATION_EMAIL, subject: `New Zebrer order ${order.orderNumber}`, text: `A new Cash on Delivery order has been stored. Review it in the protected admin panel.` },
  ];
  for (const payload of payloads) {
    const response = await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    if (!response.ok) throw new Error("Transactional email delivery failed");
  }
  return { provider: "resend", queued: true };
}
