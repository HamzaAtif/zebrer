import "server-only";
import type { AdminCampaign, AdminCategory, AdminCollection, AdminContent, AdminSizeGuide } from "@/lib/admin-types";
import { applyCampaignPricing } from "@/lib/commerce/promotion";
import { getDemoCommerceState } from "@/lib/server/admin-store";
import { adminServices, firebaseServerAvailable } from "@/lib/server/firebase-admin";
import { docsWithId, stockByVariantId } from "@/lib/server/firestore";
import type { Product } from "@/lib/types";

export interface PublicStoreData {
  products: Product[];
  categories: AdminCategory[];
  collections: AdminCollection[];
  sizeGuides: AdminSizeGuide[];
  campaigns: AdminCampaign[];
  content: AdminContent[];
  serverNow: string;
}

export async function getPublicStore(): Promise<PublicStoreData> {
  const now = new Date();
  if (!firebaseServerAvailable()) {
    const data = await getDemoCommerceState();
    const campaigns = data.campaigns.filter((entry) => entry.published);
    return { products: applyCampaignPricing(data.products.filter((entry) => entry.published), campaigns, now), categories: data.categories.filter((entry) => entry.published), collections: data.collections.filter((entry) => entry.published), sizeGuides: data.sizeGuides.filter((entry) => entry.published), campaigns, content: data.content.filter((entry) => entry.published), serverNow: now.toISOString() };
  }
  const { db } = adminServices();
  const [productSnapshot, categorySnapshot, collectionSnapshot, sizeGuideSnapshot, campaignSnapshot, contentSnapshot, inventorySnapshot] = await Promise.all([
    db.collection("products").where("published", "==", true).limit(500).get(),
    db.collection("categories").where("published", "==", true).limit(100).get(),
    db.collection("collections").where("published", "==", true).limit(100).get(),
    db.collection("sizeGuides").where("published", "==", true).limit(100).get(),
    db.collection("campaigns").where("published", "==", true).limit(50).get(),
    db.collection("content").where("published", "==", true).limit(20).get(),
    db.collection("inventory").limit(2_000).get(),
  ]);
  const inventory = stockByVariantId(inventorySnapshot);
  const campaigns = docsWithId<AdminCampaign>(campaignSnapshot);
  const products = docsWithId<Product>(productSnapshot).map((product) => ({ ...product, variants: product.variants.map((variant) => ({ ...variant, stock: inventory[variant.id] ?? 0 })) }));
  return {
    products: applyCampaignPricing(products, campaigns, now),
    categories: docsWithId<AdminCategory>(categorySnapshot),
    collections: docsWithId<AdminCollection>(collectionSnapshot),
    sizeGuides: docsWithId<AdminSizeGuide>(sizeGuideSnapshot),
    campaigns,
    content: docsWithId<AdminContent>(contentSnapshot),
    serverNow: now.toISOString(),
  };
}

export async function getPublicProduct(slug: string) {
  return (await getPublicStore()).products.find((product) => product.slug === slug || product.id === slug);
}
