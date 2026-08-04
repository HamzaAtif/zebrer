import type { Metadata } from "next";
import { OrdersPage } from "@/components/orders-page";
export const metadata: Metadata = { title: "Order history", robots: { index: false, follow: false } };
export default function Page() { return <OrdersPage />; }

