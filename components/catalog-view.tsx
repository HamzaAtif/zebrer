"use client";

import { useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ProductCard } from "@/components/product-card";
import type { Product, Size } from "@/lib/types";

export function CatalogView({ catalog, title = "Shop all", intro }: { catalog: Product[]; title?: string; intro?: string }) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const query = params.get("q") || "";
  const category = params.get("category") || "";
  const size = params.get("size") || "";
  const sort = params.get("sort") || "featured";
  const categories = useMemo(() => [...new Map(catalog.map((product) => [product.category, product.categoryLabel])).entries()], [catalog]);

  const update = (name: string, value: string) => {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(name, value); else next.delete(name);
    router.replace(`${pathname}${next.size ? `?${next}` : ""}`, { scroll: false });
  };

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const result = catalog.filter((product) =>
      (!needle || `${product.name} ${product.categoryLabel} ${product.description}`.toLowerCase().includes(needle)) &&
      (!category || product.category === category) &&
      (!size || product.variants.some((variant) => variant.size === size && variant.stock > 0)),
    );
    return result.sort((a, b) => sort === "price-asc" ? a.price - b.price : sort === "price-desc" ? b.price - a.price : sort === "new" ? Number(b.tags.includes("new")) - Number(a.tags.includes("new")) : 0);
  }, [catalog, category, query, size, sort]);

  return (
    <main className="page-shell catalog-page">
      <header className="page-heading"><p className="eyebrow">Development catalog · replace before launch</p><h1>{title}</h1>{intro && <p>{intro}</p>}</header>
      <section className="catalog-tools" aria-label="Product filters">
        <label className="field"><span>Search</span><input type="search" value={query} onChange={(event) => update("q", event.target.value)} placeholder="Search shirts, trousers…" /></label>
        <label className="field"><span>Category</span><select value={category} onChange={(event) => update("category", event.target.value)}><option value="">All categories</option>{categories.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        <label className="field"><span>Size</span><select value={size} onChange={(event) => update("size", event.target.value)}><option value="">All sizes</option>{(["M", "L", "XL"] as Size[]).map((value) => <option key={value}>{value}</option>)}</select></label>
        <label className="field"><span>Sort</span><select value={sort} onChange={(event) => update("sort", event.target.value)}><option value="featured">Featured</option><option value="new">Newest</option><option value="price-asc">Price: low to high</option><option value="price-desc">Price: high to low</option></select></label>
      </section>
      <p className="result-count" aria-live="polite">{filtered.length} {filtered.length === 1 ? "piece" : "pieces"}</p>
      {filtered.length ? <section className="product-grid">{filtered.map((product, index) => <ProductCard key={product.id} product={product} priority={index < 4} />)}</section> : <section className="empty-state"><p className="eyebrow">No match</p><h2>Try a broader search.</h2><button className="button button-secondary" onClick={() => router.replace(pathname)}>Clear filters</button></section>}
    </main>
  );
}
