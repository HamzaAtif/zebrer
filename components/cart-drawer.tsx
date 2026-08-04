"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { CartQuantity, ShippingProgress } from "@/components/cart-ui";
import { useCart } from "@/components/providers";
import { formatPkr } from "@/lib/commerce/money";

export function CartDrawer() {
  const { lines, catalog, count, update, remove } = useCart();
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const items = lines.flatMap((line) => {
    const product = catalog.find((entry) => entry.id === line.productId);
    const variant = product?.variants.find((entry) => entry.id === line.variantId);
    return product && variant ? [{ line, product, variant }] : [];
  });
  const subtotal = items.reduce((sum, { line, product }) => sum + product.price * line.quantity, 0);

  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    if (open && !node.open) node.showModal();
    if (!open && node.open) node.close();
  }, [open]);

  return <>
    <button className="header-action cart-trigger" type="button" onClick={() => setOpen(true)} aria-label={`Open cart with ${count} ${count === 1 ? "item" : "items"}`}>Bag <span className="cart-count">{count}</span></button>
    <dialog className="drawer" ref={dialog} onClose={() => setOpen(false)} onClick={(event) => { if (event.target === dialog.current) setOpen(false); }}>
      <div className="drawer-panel">
        <header><div><p className="eyebrow">Your selection</p><h2>Bag <span>({count} {count === 1 ? "item" : "items"})</span></h2></div><button className="icon-button" type="button" onClick={() => setOpen(false)} aria-label="Close cart">×</button></header>
        <div className="drawer-lines">
          {!items.length && <div className="empty-state compact"><p className="eyebrow">Your bag is empty</p><h3>Find your next uniform.</h3><Link className="button button-primary" href="/shop" onClick={() => setOpen(false)}>Shop the collection</Link></div>}
          {items.map(({ line, product, variant }) => <article className="mini-line" key={line.variantId}>
            <Link className="mini-line-image" href={`/products/${product.slug}`} onClick={() => setOpen(false)} aria-label={`View ${product.name}`}><Image src={product.images[0]} alt="" fill sizes="84px" /></Link>
            <div className="mini-line-copy">
              <Link className="mini-line-name" href={`/products/${product.slug}`} onClick={() => setOpen(false)}>{product.name}</Link>
              <small>{variant.size} · {variant.color}</small>
              <div className="mini-line-actions"><CartQuantity label={product.name} value={line.quantity} max={Math.max(1, Math.min(variant.stock, 10))} onChange={(quantity) => update(line.productId, line.variantId, quantity)} /><button className="text-button" type="button" onClick={() => remove(line.productId, line.variantId)}>Remove</button></div>
            </div>
            <strong className="mini-line-price">{formatPkr(product.price * line.quantity)}</strong>
          </article>)}
        </div>
        {!!items.length && <footer className="drawer-summary">
          <ShippingProgress subtotal={subtotal} />
          <div className="drawer-subtotal"><span>Subtotal</span><strong>{formatPkr(subtotal)}</strong></div>
          <small>Shipping is calculated after you enter your city.</small>
          <Link className="button button-primary full" href="/checkout" onClick={() => setOpen(false)}>Checkout · {formatPkr(subtotal)}</Link>
          <Link className="drawer-view-bag" href="/cart" onClick={() => setOpen(false)}>View and edit bag</Link>
        </footer>}
      </div>
    </dialog>
  </>;
}
