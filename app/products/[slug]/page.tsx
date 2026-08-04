import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductDetail } from "@/components/product-detail";
import { products } from "@/lib/catalog";
import { formatPkr } from "@/lib/commerce/money";
import { siteConfig } from "@/lib/config";
import { getPublicProduct } from "@/lib/server/public-store";

export function generateStaticParams() { return products.map((product) => ({ slug: product.slug })); }
export const revalidate = 60;
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> { const product = await getPublicProduct((await params).slug); return product ? { title: product.name, description: product.description, alternates: { canonical: `/products/${product.slug}` } } : {}; }
export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) { const product = await getPublicProduct((await params).slug); if (!product) notFound(); const structured = { "@context": "https://schema.org", "@type": "Product", name: product.name, description: product.description, image: product.images.map((image) => new URL(image, siteConfig.siteUrl).toString()), sku: product.variants[0].sku, offers: { "@type": "Offer", priceCurrency: "PKR", price: product.price, availability: product.variants.some((variant) => variant.stock > 0) ? "https://schema.org/InStock" : "https://schema.org/OutOfStock", url: new URL(`/products/${product.slug}`, siteConfig.siteUrl).toString() } }; return <><ProductDetail product={product} /><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structured).replace(/</g, "\\u003c") }} /><span className="sr-only">Current price {formatPkr(product.price)}</span></>; }
