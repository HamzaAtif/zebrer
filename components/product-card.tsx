import Image from "next/image";
import Link from "next/link";
import { discountPercent, formatPkr } from "@/lib/commerce/money";
import type { Product } from "@/lib/types";

export function ProductCard({ product, priority = false }: { product: Product; priority?: boolean }) {
  return (
    <article className="product-card">
      <Link href={`/products/${product.slug}`} className="product-card-image">
        <Image src={product.images[0]} alt={product.imageAlt} fill sizes="(max-width: 640px) 50vw, (max-width: 1100px) 33vw, 25vw" loading={priority ? "eager" : "lazy"} />
        <span className="product-card-badges">
          {product.developmentOnly && <span className="badge badge-muted">Development image</span>}
          {product.compareAtPrice && <span className="badge">{discountPercent(product.compareAtPrice, product.price)}% off</span>}
        </span>
      </Link>
      <div className="product-card-copy">
        <p className="eyebrow">{product.categoryLabel}</p>
        <h3><Link href={`/products/${product.slug}`}>{product.name}</Link></h3>
        <p className="price-row"><strong>{formatPkr(product.price)}</strong>{product.compareAtPrice && <del>{formatPkr(product.compareAtPrice)}</del>}</p>
      </div>
    </article>
  );
}
