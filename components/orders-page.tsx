"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/providers";
import { authHeaders } from "@/lib/client/api";
import { formatPkr } from "@/lib/commerce/money";
import { errorMessage } from "@/lib/errors";
import type { Order } from "@/lib/types";

export function OrdersPage() {
  const { user, ready, getIdToken } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [status, setStatus] = useState("Loading orders…");
  useEffect(() => { if (!user) return; authHeaders(user, getIdToken).then((headers) => fetch("/api/orders", { headers })).then(async (response) => { const data = await response.json(); if (!response.ok) throw new Error(data.error || "Orders could not be loaded."); setOrders(data.orders); setStatus(""); }).catch((error: unknown) => { console.error("[zebrer] Order history request failed.", error); setStatus(errorMessage(error, "Orders could not be loaded.")); }); }, [getIdToken, user]);
  if (!ready) return <main className="page-shell"><div className="skeleton-block" /></main>;
  if (!user) return <main className="page-shell gate-page"><h1>Sign in to view your orders.</h1><Link className="button button-primary" href="/login">Sign in</Link></main>;
  return <main className="page-shell orders-page"><header className="page-heading"><p className="eyebrow">Account</p><h1>Order history</h1><p>Every order shown here was recorded before any WhatsApp confirmation was offered.</p></header>{status && <p className="notice" role="status">{status}</p>}{!status && !orders.length && <section className="empty-state"><h2>No orders yet.</h2><Link className="button button-primary" href="/shop">Start shopping</Link></section>}<section className="order-list">{orders.map((order) => <Link href={`/order/${order.id}`} key={order.id}><div><p className="eyebrow">{new Date(order.createdAt).toLocaleDateString("en-PK")}</p><h2>{order.orderNumber}</h2><p>{order.items.length} {order.items.length === 1 ? "piece" : "pieces"}</p></div><div><span className="status-pill">{order.status}</span><strong>{formatPkr(order.totals.total)}</strong></div></Link>)}</section></main>;
}

