import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CatalogView } from "@/components/catalog-view";
import { categoryLabels } from "@/lib/catalog";
import { getPublicStore } from "@/lib/server/public-store";
import type { ProductCategory } from "@/lib/types";

export async function generateStaticParams() { const store = await getPublicStore(); return [...new Set([...Object.keys(categoryLabels), ...store.categories.map((category) => category.slug), ...store.collections.map((collection) => collection.slug)])].map((slug) => ({ slug })); }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> { const { slug } = await params; const store = await getPublicStore(); const label = store.collections.find((collection) => collection.slug === slug)?.title || store.categories.find((category) => category.slug === slug)?.label || categoryLabels[slug as ProductCategory]; return label ? { title: label } : {}; }
export const revalidate = 60;
export default async function CollectionPage({ params }: { params: Promise<{ slug: string }> }) { const { slug } = await params; const store = await getPublicStore(); const collection = store.collections.find((entry) => entry.slug === slug); const label = collection?.title || store.categories.find((category) => category.slug === slug)?.label || categoryLabels[slug as ProductCategory]; if (!label) notFound(); const catalog = collection ? store.products.filter((product) => collection.productIds.includes(product.id)) : store.products.filter((product) => product.category === slug); return <CatalogView title={label} intro={collection?.description || `Explore the provisional ${label.toLowerCase()} edit.`} catalog={catalog} />; }
