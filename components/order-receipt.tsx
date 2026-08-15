"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/providers";
import { authHeaders } from "@/lib/client/api";
import { formatPkr } from "@/lib/commerce/money";
import { buildWhatsAppUrl } from "@/lib/commerce/whatsapp";
import { siteConfig } from "@/lib/config";
import type { Order } from "@/lib/types";

export function OrderReceipt({ orderId }: { orderId: string }) {
  const { user, ready, getIdToken } = useAuth();
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!user) return;
    authHeaders(user, getIdToken).then((headers) => fetch(`/api/orders/${encodeURIComponent(orderId)}`, { headers })).then(async (response) => { const data = await response.json(); if (!response.ok) throw new Error(data.error); setOrder(data.order); }).catch((error: unknown) => { console.error("[zebrer] Order receipt request failed.", error); setError("This order could not be loaded for the current account."); });
  }, [getIdToken, orderId, user]);
  if (!ready) return <main className="page-shell"><div className="skeleton-block" /></main>;
  if (!user) return <main className="page-shell gate-page"><h1>Sign in to view this receipt.</h1><Link className="button button-primary" href="/login">Sign in</Link></main>;
  if (error) return <main className="page-shell gate-page"><h1>Receipt unavailable</h1><p>{error}</p><Link href="/account/orders">View your orders</Link></main>;
  if (!order) return <main className="page-shell"><div className="skeleton-block" /></main>;
  const whatsappUrl = buildWhatsAppUrl(order, siteConfig.whatsappNumber);
  return (
    <main className="page-shell receipt-page"><div className="receipt-success"><span aria-hidden="true">✓</span><p className="eyebrow">Order recorded</p><h1>Thank you. Your story starts here.</h1><p>Your Cash on Delivery order is safely stored. Use the WhatsApp button below whenever you need to resend its confirmation.</p></div><section className="receipt-card"><header><div><p className="eyebrow">Order</p><h2>{order.orderNumber}</h2></div><span className="status-pill">{order.status}</span></header><div className="receipt-lines">{order.items.map((item) => <div key={item.variantId}><span>{item.name}<small>{item.size} · {item.color} · Qty {item.quantity}</small></span><strong>{formatPkr(item.lineTotal)}</strong></div>)}</div><dl><div><dt>Subtotal</dt><dd>{formatPkr(order.totals.subtotal)}</dd></div><div><dt>Product savings</dt><dd>−{formatPkr(order.totals.productDiscount)}</dd></div><div><dt>Shipping</dt><dd>{order.totals.shipping ? formatPkr(order.totals.shipping) : "Free"}</dd></div><div className="summary-total"><dt>Cash on Delivery total</dt><dd>{formatPkr(order.totals.total)}</dd></div></dl><div className="receipt-address"><p className="eyebrow">Deliver to</p><strong>{order.customer.fullName}</strong><p>{order.customer.address}{order.customer.landmark ? `, near ${order.customer.landmark}` : ""}<br />{order.customer.city}, {order.customer.province}</p></div></section><div className="receipt-actions"><a className="button button-primary" href={whatsappUrl} target="_blank" rel="noreferrer">Open WhatsApp</a><Link className="button button-secondary" href="/account/orders">View order history</Link></div><p className="privacy-note">The prefilled message includes your order and delivery details.</p></main>
  );
}
