import type { Metadata } from "next";
import { CatalogView } from "@/components/catalog-view";
import { getPublicStore } from "@/lib/server/public-store";
export const metadata: Metadata = { title: "New Drop" };
export const revalidate = 60;
export default async function NewDropsPage() { return <CatalogView title="New drop" intro="Development concepts for Zebrer’s first oversized collection." catalog={(await getPublicStore()).products.filter((product) => product.tags.includes("new"))} />; }
