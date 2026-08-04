"use client";

import Image from "next/image";
import Link from "next/link";
import { CartQuantity, ShippingProgress } from "@/components/cart-ui";
import { useCart } from "@/components/providers";
import { formatPkr } from "@/lib/commerce/money";

export function CartPage() {
  const { lines, catalog, notices, update, remove } = useCart();
  const findProduct = (id: string) => catalog.find((product) => product.id === id);
  const subtotal = lines.reduce((sum, line) => sum + (findProduct(line.productId)?.price || 0) * line.quantity, 0);
  const count = lines.reduce((sum, line) => sum + line.quantity, 0);

  return <main className="page-shell cart-page">
    <header className="page-heading cart-heading"><div><p className="eyebrow">Your selection</p><h1>Bag</h1></div><p>{count ? `${count} ${count === 1 ? "item" : "items"} ready for checkout.` : "Your next favorite piece can start here."}</p></header>
    {notices.map((notice) => <p className="notice" role="status" key={notice}>{notice}</p>)}
    {!lines.length ? <section className="empty-state"><p className="eyebrow">Nothing here yet</p><h2>Build a story worth wearing.</h2><Link className="button button-primary" href="/shop">Explore the collection</Link></section> : <div className="cart-layout">
      <section className="cart-lines" aria-label="Shopping bag items">{lines.map((line) => {
        const product = findProduct(line.productId);
        const variant = product?.variants.find((entry) => entry.id === line.variantId);
        if (!product || !variant) return null;
        return <article className="cart-line" key={line.variantId}>
          <Link className="cart-line-image" href={`/products/${product.slug}`} aria-label={`View ${product.name}`}><Image src={product.images[0]} alt="" fill sizes="(max-width: 560px) 92px, 140px" /></Link>
          <div className="cart-line-copy"><p className="eyebrow">{product.categoryLabel}</p><h2><Link href={`/products/${product.slug}`}>{product.name}</Link></h2><p>{variant.size} · {variant.color}</p><small>SKU {variant.sku}</small><div className="cart-line-actions"><CartQuantity label={product.name} value={line.quantity} max={Math.max(1, Math.min(variant.stock, 10))} onChange={(quantity) => update(line.productId, line.variantId, quantity)} /><button className="text-button" type="button" onClick={() => remove(line.productId, line.variantId)}>Remove</button></div>{variant.stock <= 3 && <small className="stock-note">Only {variant.stock} left in this size</small>}</div>
          <strong className="cart-line-price">{formatPkr(product.price * line.quantity)}</strong>
        </article>;
      })}<Link className="continue-shopping" href="/shop">← Continue shopping</Link></section>
      <aside className="order-summary"><p className="eyebrow">Your order</p><h2>Order summary</h2><ShippingProgress subtotal={subtotal} /><dl><div><dt>Items</dt><dd>{count}</dd></div><div><dt>Subtotal</dt><dd>{formatPkr(subtotal)}</dd></div><div><dt>Shipping</dt><dd>Calculated at checkout</dd></div><div className="summary-total"><dt>Pay by</dt><dd>Cash on Delivery</dd></div></dl><Link className="button button-primary full" href="/checkout">Continue to checkout</Link><ul className="checkout-reassurance"><li>Prices and stock rechecked securely</li><li>No online payment required</li><li>WhatsApp confirmation stays optional</li></ul><small>Draft shipping fees require final courier approval.</small></aside>
    </div>}
  </main>;
}
