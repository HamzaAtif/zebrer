import type { Metadata } from "next";
import { CatalogView } from "@/components/catalog-view";
import { getPublicStore } from "@/lib/server/public-store";
export const metadata: Metadata = { title: "Sale" };
export const revalidate = 60;
export default async function SalePage() { return <CatalogView title="Sale" intro="Every discount below is calculated from integer PKR prices—never typed as an unrelated marketing claim." catalog={(await getPublicStore()).products.filter((product) => product.compareAtPrice)} />; }
