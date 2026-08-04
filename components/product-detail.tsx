"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useCart } from "@/components/providers";
import { discountPercent, formatPkr, savings } from "@/lib/commerce/money";
import type { Product, Size } from "@/lib/types";

export function ProductDetail({ product }: { product: Product }) {
  const { add } = useCart();
  const [image, setImage] = useState(product.images[0]);
  const [size, setSize] = useState<Size | null>(null);
  const [color, setColor] = useState(product.colors[0]);
  const [unit, setUnit] = useState<"in" | "cm">("in");
  const [notice, setNotice] = useState("");
  const variant = useMemo(() => product.variants.find((entry) => entry.size === size && entry.color === color), [product, size, color]);

  useEffect(() => {
    const key = "zebrer_recent_v1";
    try {
      const existing = JSON.parse(localStorage.getItem(key) || "[]") as string[];
      localStorage.setItem(key, JSON.stringify([product.id, ...existing.filter((id) => id !== product.id)].slice(0, 6)));
    } catch { /* Optional device-local history. */ }
  }, [product.id]);

  const addSelected = () => {
    if (!variant) { setNotice("Choose an available size and color."); return; }
    if (variant.stock < 1) { setNotice("That development variant is sold out."); return; }
    add(product.id, variant.id);
    setNotice(`${product.name}, ${variant.size} in ${variant.color}, added to your bag.`);
  };

  const sizes: Size[] = ["M", "L", "XL"];
  return (
    <main className="product-page page-shell">
      <nav className="breadcrumbs" aria-label="Breadcrumb"><Link href="/shop">Shop</Link><span>/</span><span>{product.categoryLabel}</span><span>/</span><span aria-current="page">{product.name}</span></nav>
      <div className="product-layout">
        <section className="gallery" aria-label={`${product.name} image gallery`}>
          <div className="gallery-main"><Image src={image} alt={product.imageAlt} fill sizes="(max-width: 900px) 100vw, 58vw" loading="eager" /></div>
          <div className="gallery-thumbs">{product.images.map((source, index) => <button key={`${source}-${index}`} onClick={() => setImage(source)} aria-pressed={image === source}><Image src={source} alt={`${product.name} view ${index + 1}`} fill sizes="88px" /></button>)}</div>
        </section>
        <section className="product-info">
          <p className="eyebrow">{product.categoryLabel} · Development catalog</p>
          <h1>{product.name}</h1>
          <p className="price-row large"><strong>{formatPkr(product.price)}</strong>{product.compareAtPrice && <><del>{formatPkr(product.compareAtPrice)}</del><span className="badge">{discountPercent(product.compareAtPrice, product.price)}% off · save {formatPkr(savings(product.compareAtPrice, product.price))}</span></>}</p>
          <p className="product-description">{product.description}</p>
          <fieldset className="choice-group"><legend>Color <span>{color}</span></legend><div>{product.colors.map((value) => <button type="button" key={value} aria-pressed={color === value} onClick={() => { setColor(value); setNotice(""); }}>{value}</button>)}</div></fieldset>
          <fieldset className="choice-group"><legend>Size <Link href="/fit-guide">Fit guide</Link></legend><div>{sizes.map((value) => { const option = product.variants.find((entry) => entry.size === value && entry.color === color); return <button type="button" key={value} aria-pressed={size === value} disabled={!option?.stock} onClick={() => { setSize(value); setNotice(""); }}>{value}{!option?.stock && <small>Sold out</small>}</button>; })}</div></fieldset>
          <button className="button button-primary full desktop-add" onClick={addSelected}>Add to bag · {formatPkr(product.price)}</button>
          <p className="form-status" aria-live="polite">{notice}</p>
          <div className="product-facts"><details open><summary>Fit & model</summary><p>{product.fit}</p><p>{product.model}</p></details><details><summary>Fabric, care & origin</summary><p>{product.fabric}</p><p>{product.care}</p><p>{product.origin}</p></details><details><summary>Delivery & COD</summary><p>Cash on Delivery only. Delivery availability, fee, and timing are calculated from the selected serviceable area at checkout. Launch courier terms are pending approval.</p></details></div>
          <section className="measurements"><div className="measurement-heading"><div><p className="eyebrow">Garment measurements</p><h2>Find your volume</h2></div><button onClick={() => setUnit((current) => current === "in" ? "cm" : "in")}>Show {unit === "in" ? "centimeters" : "inches"}</button></div><div className="table-wrap"><table><thead><tr><th>Size</th><th>Chest</th><th>Length</th><th>Shoulder</th></tr></thead><tbody>{sizes.map((value) => { const measurement = product.variants.find((entry) => entry.size === value)?.measurements; const convert = (number = 0) => unit === "in" ? `${number}\″` : `${Math.round(number * 2.54)} cm`; return <tr key={value}><th>{value}</th><td>{convert(measurement?.chestIn)}</td><td>{convert(measurement?.lengthIn)}</td><td>{convert(measurement?.shoulderIn)}</td></tr>; })}</tbody></table></div><small>Development measurements only; verify each production SKU before launch.</small></section>
        </section>
      </div>
      <div className="sticky-add"><div><strong>{product.name}</strong><span>{size || "Select size"} · {formatPkr(product.price)}</span></div><button className="button button-primary" onClick={addSelected}>Add to bag</button></div>
    </main>
  );
}
