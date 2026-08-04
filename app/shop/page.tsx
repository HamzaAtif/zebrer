import type { Metadata } from "next";
import { CatalogView } from "@/components/catalog-view";
import { getPublicStore } from "@/lib/server/public-store";

export const metadata: Metadata = { title: "Shop", description: "Explore Zebrer development shirts, drop shoulders, and baggy trousers." };
export const revalidate = 60;
export default async function ShopPage() { return <CatalogView catalog={(await getPublicStore()).products} />; }
