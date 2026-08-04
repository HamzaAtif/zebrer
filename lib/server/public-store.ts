import "server-only";
import type { AdminCampaign, AdminCategory, AdminCollection, AdminContent, AdminSizeGuide } from "@/lib/admin-types";
import { isCampaignActive } from "@/lib/commerce/promotion";
import { getDemoCommerceState } from "@/lib/server/admin-store";
import { adminServices, firebaseServerAvailable } from "@/lib/server/firebase-admin";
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

function applyCampaigns(products: Product[], campaigns: AdminCampaign[], now: Date) {
  const active = campaigns.filter((campaign) => campaign.published && isCampaignActive(campaign, now));
  return products.map((product) => {
    const campaign = active.find((entry) => entry.eligibleProductIds.includes(product.id));
    return campaign ? { ...product, compareAtPrice: campaign.compareAtPrice, price: campaign.salePrice } : product;
  });
}

export async function getPublicStore(): Promise<PublicStoreData> {
  const now = new Date();
  if (!firebaseServerAvailable()) {
    const data = await getDemoCommerceState();
    const campaigns = data.campaigns.filter((entry) => entry.published);
    return { products: applyCampaigns(data.products.filter((entry) => entry.published), campaigns, now), categories: data.categories.filter((entry) => entry.published), collections: data.collections.filter((entry) => entry.published), sizeGuides: data.sizeGuides.filter((entry) => entry.published), campaigns, content: data.content.filter((entry) => entry.published), serverNow: now.toISOString() };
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
  const inventory = Object.fromEntries(inventorySnapshot.docs.map((document) => [document.id, Number(document.get("stock") || 0)]));
  const campaigns = campaignSnapshot.docs.map((document) => ({ id: document.id, ...document.data() }) as AdminCampaign);
  const products = productSnapshot.docs.map((document) => ({ id: document.id, ...document.data() }) as Product).map((product) => ({ ...product, variants: product.variants.map((variant) => ({ ...variant, stock: inventory[variant.id] ?? 0 })) }));
  return {
    products: applyCampaigns(products, campaigns, now),
    categories: categorySnapshot.docs.map((document) => ({ id: document.id, ...document.data() }) as AdminCategory),
    collections: collectionSnapshot.docs.map((document) => ({ id: document.id, ...document.data() }) as AdminCollection),
    sizeGuides: sizeGuideSnapshot.docs.map((document) => ({ id: document.id, ...document.data() }) as AdminSizeGuide),
    campaigns,
    content: contentSnapshot.docs.map((document) => ({ id: document.id, ...document.data() }) as AdminContent),
    serverNow: now.toISOString(),
  };
}

export async function getPublicProduct(slug: string) {
  return (await getPublicStore()).products.find((product) => product.slug === slug || product.id === slug);
}
