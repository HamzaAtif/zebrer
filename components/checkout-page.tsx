"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, type FormEvent } from "react";
import { useAuth, useCart } from "@/components/providers";
import { authHeaders } from "@/lib/client/api";
import { formatPkr } from "@/lib/commerce/money";
import { buildWhatsAppUrl } from "@/lib/commerce/whatsapp";
import { siteConfig } from "@/lib/config";
import type { Order } from "@/lib/types";

const provinces = ["Sindh", "Punjab", "Islamabad Capital Territory", "Khyber Pakhtunkhwa", "Balochistan", "Gilgit-Baltistan", "Azad Kashmir"];

export function CheckoutPage() {
  const { user, ready, getIdToken } = useAuth();
  const { lines, catalog, clear } = useCart();
  const router = useRouter();
  const [same, setSame] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [key, setKey] = useState(() => crypto.randomUUID());
  const productMap = useMemo(() => new Map(catalog.map((product) => [product.id, product])), [catalog]);
  const getProduct = (id: string) => productMap.get(id);
  const subtotal = useMemo(() => lines.reduce((sum, line) => sum + (productMap.get(line.productId)?.price || 0) * line.quantity, 0), [lines, productMap]);

  if (!ready) return <main className="page-shell"><div className="skeleton-block" /></main>;
  if (!user) return <main className="page-shell gate-page"><p className="eyebrow">Secure checkout</p><h1>Sign in before placing an order.</h1><p>Your bag will stay on this device and merge with your account after sign-in.</p><Link className="button button-primary" href="/login?returnTo=/checkout">Sign in to continue</Link></main>;
  if (!user.verified) return <main className="page-shell gate-page"><p className="eyebrow">Verify your email</p><h1>One trust step remains.</h1><p>Open the verification message sent by Firebase, then return here. Verified email is required before the first order.</p><Link className="button button-secondary" href="/account">Go to account</Link></main>;
  if (!lines.length) return <main className="page-shell gate-page"><p className="eyebrow">Empty bag</p><h1>Add a piece before checkout.</h1><Link className="button button-primary" href="/shop">Shop the collection</Link></main>;

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setBusy(true); setError("");
    const whatsappTab = window.open("about:blank", "_blank");
    if (whatsappTab) whatsappTab.opener = null;
    const form = new FormData(event.currentTarget);
    const mobile = String(form.get("mobile"));
    const customer = { fullName: String(form.get("fullName")), email: user.email, mobile, whatsapp: same ? mobile : String(form.get("whatsapp")), province: String(form.get("province")), city: String(form.get("city")), address: String(form.get("address")), landmark: String(form.get("landmark") || ""), postalCode: String(form.get("postalCode") || ""), notes: String(form.get("notes") || "") };
    try {
      const headers = await authHeaders(user, getIdToken);
      const couponCode = String(form.get("couponCode") || "").trim().toUpperCase();
      const response = await fetch("/api/checkout", { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify({ idempotencyKey: key, lines, customer, ...(couponCode ? { couponCode } : {}) }) });
      const payload = await response.json() as { order?: Order; error?: string };
      if (!response.ok) throw new Error(payload.error || "Unable to place order");
      if (!payload.order) throw new Error("The recorded order could not be loaded");
      const whatsappUrl = buildWhatsAppUrl(payload.order, siteConfig.whatsappNumber);
      clear(); setKey(crypto.randomUUID()); router.push(`/order/${payload.order.id}`);
      if (whatsappTab && !whatsappTab.closed) whatsappTab.location.replace(whatsappUrl);
      else window.location.assign(whatsappUrl);
    } catch (failure) { whatsappTab?.close(); setError(failure instanceof Error ? failure.message : "Unable to place order"); setBusy(false); }
  };

  return (
    <main className="page-shell checkout-page"><header className="page-heading"><p className="eyebrow">Verified account · Cash on Delivery</p><h1>Delivery details</h1><p>The trusted server recalculates every line, discount, stock level, and shipping fee before recording the order.</p></header>{error && <div className="error-summary" role="alert"><strong>Check your order details</strong><p>{error}</p></div>}<div className="checkout-layout"><form className="checkout-form" onSubmit={submit}><fieldset><legend>Contact</legend><div className="form-grid"><label className="field"><span>Full name</span><input name="fullName" autoComplete="name" minLength={2} maxLength={100} required /></label><label className="field"><span>Verified email</span><input value={user.email} disabled /></label><label className="field"><span>Mobile number</span><input name="mobile" autoComplete="tel" placeholder="03XX XXXXXXX" required /></label><label className="field"><span>WhatsApp number</span><input name="whatsapp" autoComplete="tel" placeholder="03XX XXXXXXX" disabled={same} required={!same} /></label></div><label className="check-field"><input type="checkbox" checked={same} onChange={(event) => setSame(event.target.checked)} />Same WhatsApp and mobile number</label></fieldset><fieldset><legend>Delivery address</legend><div className="form-grid"><label className="field"><span>Province / region</span><select name="province" required defaultValue=""><option value="" disabled>Select province</option>{provinces.map((province) => <option key={province}>{province}</option>)}</select></label><label className="field"><span>City</span><input name="city" autoComplete="address-level2" required /></label><label className="field field-wide"><span>Complete delivery address</span><textarea name="address" autoComplete="street-address" minLength={8} maxLength={300} required /></label><label className="field"><span>Nearby landmark <small>Optional</small></span><input name="landmark" maxLength={120} /></label><label className="field"><span>Postal code <small>Optional</small></span><input name="postalCode" autoComplete="postal-code" maxLength={20} /></label><label className="field field-wide"><span>Delivery notes <small>Optional</small></span><textarea name="notes" maxLength={400} /></label></div></fieldset><fieldset><legend>Payment</legend><label className="payment-choice"><input type="radio" checked readOnly /><span><strong>Cash on Delivery</strong><small>Pay the courier when the approved order arrives.</small></span></label></fieldset><label className="field"><span>Coupon code <small>Optional</small></span><input name="couponCode" autoComplete="off" maxLength={30} /></label><button className="button button-primary full" disabled={busy}>{busy ? "Recording your order…" : "Place order & open WhatsApp"}</button><p className="privacy-note">By placing the order you agree to the <Link href="/terms">terms</Link> and acknowledge the <Link href="/privacy">privacy notice</Link>. After the order is recorded, WhatsApp opens with your order details ready to send.</p></form><aside className="order-summary"><p className="eyebrow">Your order</p>{lines.map((line) => { const product = getProduct(line.productId); const variant = product?.variants.find((entry) => entry.id === line.variantId); return product && variant ? <div className="summary-line" key={line.variantId}><span>{product.name}<small>{variant.size} · {variant.color} × {line.quantity}</small></span><strong>{formatPkr(product.price * line.quantity)}</strong></div> : null; })}<dl><div><dt>Subtotal</dt><dd>{formatPkr(subtotal)}</dd></div><div><dt>Shipping</dt><dd>Server-calculated</dd></div></dl><small>Development rates: Karachi Rs 200, major cities Rs 280, other approved cities Rs 350; free above Rs 7,500. Owner/courier approval required.</small></aside></div></main>
  );
}
