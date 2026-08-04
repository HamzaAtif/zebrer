"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useAuth } from "@/components/providers";
import { CampaignAdmin, CatalogAdmin, ContentAdmin, CustomerAdmin, ShippingAdmin, type DeleteAdminResource, type SaveAdminResource, type UploadAdminMedia } from "@/components/admin-store-sections";
import { authHeaders } from "@/lib/client/api";
import { formatPkr } from "@/lib/commerce/money";
import { orderTransitions } from "@/lib/commerce/order-status";
import type { AdminStoreSnapshot, AdminWritableResource, AdminWritableValue } from "@/lib/admin-types";
import type { Order, OrderStatus } from "@/lib/types";

type Tab = "overview" | "orders" | "catalog" | "campaigns" | "shipping" | "content" | "customers";
const tabs: Tab[] = ["overview", "orders", "catalog", "campaigns", "shipping", "content", "customers"];

function csvCell(value: unknown) {
  const raw = String(value ?? "");
  const safe = /^[=+\-@]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

function replaceResource(store: AdminStoreSnapshot, resource: AdminWritableResource, value: AdminWritableValue) {
  const values = store[resource] as AdminWritableValue[];
  return { ...store, [resource]: [value, ...values.filter((entry) => entry.id !== value.id)] } as AdminStoreSnapshot;
}

function removeResource(store: AdminStoreSnapshot, resource: AdminWritableResource, id: string) {
  return { ...store, [resource]: (store[resource] as AdminWritableValue[]).filter((entry) => entry.id !== id) } as AdminStoreSnapshot;
}

export function AdminPage() {
  const { user, ready, firebaseEnabled, enterDemoAdmin, getIdToken } = useAuth();
  const [tab, setTab] = useState<Tab>("overview");
  const [orders, setOrders] = useState<Order[]>([]);
  const [store, setStore] = useState<AdminStoreSnapshot | null>(null);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!user?.isAdmin) return;
    setBusy(true);
    try {
      const headers = await authHeaders(user, getIdToken);
      const [ordersResponse, storeResponse] = await Promise.all([fetch("/api/admin/orders", { headers }), fetch("/api/admin/store", { headers })]);
      const [ordersData, storeData] = await Promise.all([ordersResponse.json(), storeResponse.json()]);
      if (!ordersResponse.ok) throw new Error(ordersData.error);
      if (!storeResponse.ok) throw new Error(storeData.error);
      setOrders(ordersData.orders);
      setStore(storeData.store);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to load administration data");
    } finally {
      setBusy(false);
    }
  }, [getIdToken, user]);

  useEffect(() => { queueMicrotask(() => { void load(); }); }, [load]);

  if (!ready) return <main className="admin-gate"><div className="skeleton-block" /></main>;
  if (!user?.isAdmin) return <main className="admin-gate"><p className="eyebrow">Protected operations</p><h1>Administrator access required.</h1><p>Production authorization requires a verified Firebase ID token with the server-issued <code>admin</code> custom claim. Hiding this page is never treated as authorization.</p>{!firebaseEnabled && <button className="button button-primary" onClick={enterDemoAdmin}>Enter isolated local admin demo</button>}<Link href="/login">Return to sign in</Link></main>;

  const save: SaveAdminResource = async (resource, value) => {
    setBusy(true); setMessage("");
    try {
      const headers = await authHeaders(user, getIdToken);
      const response = await fetch("/api/admin/store", { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify({ resource, value }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to save");
      setStore((current) => current ? replaceResource(current, resource, data.value) : current);
      setMessage(`${resource} saved.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to save");
      throw error;
    } finally { setBusy(false); }
  };

  const remove: DeleteAdminResource = async (resource, id) => {
    if (!window.confirm(`Delete ${resource}/${id}? This cannot be undone.`)) return;
    setBusy(true); setMessage("");
    try {
      const headers = await authHeaders(user, getIdToken);
      const response = await fetch(`/api/admin/store?resource=${encodeURIComponent(resource)}&id=${encodeURIComponent(id)}`, { method: "DELETE", headers });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to delete");
      setStore((current) => current ? removeResource(current, resource, id) : current);
      setMessage(`${resource}/${id} deleted.`);
    } catch (error) { setMessage(error instanceof Error ? error.message : "Unable to delete"); } finally { setBusy(false); }
  };

  const upload: UploadAdminMedia = async (productId, file) => {
    setBusy(true); setMessage("");
    try {
      const headers = await authHeaders(user, getIdToken);
      const form = new FormData(); form.set("productId", productId); form.set("file", file);
      const response = await fetch("/api/admin/media", { method: "POST", headers, body: form });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to upload media");
      setMessage("Media uploaded. Save the product to publish the new URL.");
      return data.url as string;
    } catch (error) { setMessage(error instanceof Error ? error.message : "Unable to upload media"); throw error; } finally { setBusy(false); }
  };

  const updateStatus = async (order: Order, status: OrderStatus, detail: { reason?: string; trackingNumber?: string; trackingUrl?: string; internalNotes?: string } = {}) => {
    setBusy(true); setMessage("");
    try {
      const headers = await authHeaders(user, getIdToken);
      const response = await fetch(`/api/admin/orders/${order.id}/status`, { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify({ status, ...detail }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setOrders((current) => current.map((entry) => entry.id === order.id ? data.order : entry));
      setMessage(`${order.orderNumber} moved to ${status}.`);
    } catch (error) { setMessage(error instanceof Error ? error.message : "Unable to update order"); } finally { setBusy(false); }
  };

  const filtered = orders.filter((order) => `${order.orderNumber} ${order.customer.fullName} ${order.customer.email} ${order.customer.mobile} ${order.status}`.toLowerCase().includes(query.toLowerCase()) && (!statusFilter || order.status === statusFilter));
  const revenue = orders.filter((order) => order.status !== "Cancelled" && order.status !== "Returned").reduce((sum, order) => sum + order.totals.total, 0);
  const exportCsv = () => {
    const rows = [["Order", "Created", "Status", "Customer", "City", "Total"], ...filtered.map((order) => [order.orderNumber, order.createdAt, order.status, order.customer.fullName, order.customer.city, order.totals.total])];
    const blob = new Blob([rows.map((row) => row.map(csvCell).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob); const anchor = document.createElement("a"); anchor.href = url; anchor.download = `zebrer-orders-${new Date().toISOString().slice(0, 10)}.csv`; anchor.click(); URL.revokeObjectURL(url);
  };

  return <main className="admin-shell"><aside className="admin-nav"><Link className="wordmark" href="/">ZEBRER</Link><p>Operations</p>{tabs.map((item) => <button key={item} aria-pressed={tab === item} onClick={() => setTab(item)}>{item}</button>)}<Link href="/account">Account</Link></aside><section className="admin-main"><header className="admin-header"><div><p className="eyebrow">Protected admin · {user.demo ? "local demo" : "Firebase claim"}</p><h1>{tab[0].toUpperCase() + tab.slice(1)}</h1></div><div>{user.email}</div></header>{message && <p className="notice" role="status">{message}</p>}{busy && <p className="eyebrow" role="status">Working…</p>}
    {tab === "overview" && <><section className="kpi-grid"><article><span>Stored orders</span><strong>{orders.length}</strong><small>Trusted records only</small></article><article><span>Open queue</span><strong>{orders.filter((order) => !["Delivered", "Cancelled", "Returned"].includes(order.status)).length}</strong><small>Requires action</small></article><article><span>Recorded COD value</span><strong>{formatPkr(revenue)}</strong><small>Excludes cancelled/returned</small></article><article><span>Managed SKUs</span><strong>{store?.products.reduce((sum, product) => sum + product.variants.length, 0) || 0}</strong><small>Variant-level stock</small></article></section><section className="admin-card"><h2>Launch integrity</h2><ul><li>Every admin API checks the server-issued admin claim and validates its payload.</li><li>Price badges are derived; checkout revalidates campaigns, coupons, inventory, and shipping inside trusted code.</li><li>Production still requires approved catalog facts, courier terms, Firebase/App Check, sender identity, and deployment authorization.</li></ul></section></>}
    {tab === "orders" && <section className="admin-card"><div className="admin-toolbar"><label className="field"><span>Search orders</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Order, customer, email, phone" /></label><label className="field"><span>Status</span><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="">All statuses</option>{["Pending", "WhatsApp Confirmed", "Packed", "Shipped", "Delivered", "Cancelled", "Returned"].map((status) => <option key={status}>{status}</option>)}</select></label><button className="button button-secondary" onClick={exportCsv}>Export CSV</button><button className="button button-secondary" onClick={() => window.print()}>Print packing view</button></div><div className="admin-order-list">{filtered.map((order) => <article key={order.id}><div className="order-admin-summary"><p className="eyebrow">{order.orderNumber}</p><h3>{order.customer.fullName}</h3><p>{order.customer.city} · {order.items.length} items · {formatPkr(order.totals.total)}</p><span className="status-pill">{order.status}</span><details><summary>Order detail, customer, history & processing</summary><div className="order-admin-detail"><div><h4>Delivery</h4><p>{order.customer.email}<br />{order.customer.mobile}<br />{order.customer.address}, {order.customer.city}, {order.customer.province}</p><h4>Items</h4><ul>{order.items.map((item) => <li key={item.variantId}>{item.name} · {item.size}/{item.color} · {item.sku} × {item.quantity}</li>)}</ul><h4>History</h4><ol>{order.history.map((event, index) => <li key={`${event.at}-${index}`}>{event.at}: {event.from || "Created"} → {event.to} by {event.actorUid}{event.reason ? ` · ${event.reason}` : ""}</li>)}</ol></div><form className="form-stack" onSubmit={(event: FormEvent<HTMLFormElement>) => { event.preventDefault(); const form = new FormData(event.currentTarget); void updateStatus(order, String(form.get("status")) as OrderStatus, { reason: String(form.get("reason") || ""), trackingNumber: String(form.get("trackingNumber") || ""), trackingUrl: String(form.get("trackingUrl") || ""), internalNotes: String(form.get("internalNotes") || "") }); }}><label className="field"><span>Next valid status</span><select name="status" required defaultValue=""><option value="" disabled>Choose…</option>{orderTransitions[order.status].map((status) => <option key={status}>{status}</option>)}</select></label><label className="field"><span>Reason / customer-visible audit note</span><input name="reason" maxLength={240} /></label><label className="field"><span>Tracking number</span><input name="trackingNumber" defaultValue={order.trackingNumber} maxLength={100} /></label><label className="field"><span>Tracking URL</span><input name="trackingUrl" type="url" defaultValue={order.trackingUrl} maxLength={300} /></label><label className="field"><span>Private internal notes</span><textarea name="internalNotes" defaultValue={order.internalNotes} maxLength={1000} /></label><button className="button button-primary" disabled={!orderTransitions[order.status].length}>Save and move status</button></form></div></details></div></article>)}{!filtered.length && <p>No stored orders match this view.</p>}</div></section>}
    {store && tab === "catalog" && <CatalogAdmin store={store} save={save} remove={remove} upload={upload} />}
    {store && tab === "campaigns" && <CampaignAdmin store={store} save={save} remove={remove} />}
    {store && tab === "shipping" && <ShippingAdmin store={store} save={save} remove={remove} />}
    {store && tab === "content" && <ContentAdmin store={store} save={save} />}
    {store && tab === "customers" && <CustomerAdmin store={store} />}
  </section></main>;
}
