import type { Metadata } from "next";
import { OrderReceipt } from "@/components/order-receipt";
export const metadata: Metadata = { title: "Order receipt", robots: { index: false, follow: false } };
export default async function Page({ params }: { params: Promise<{ orderId: string }> }) { return <OrderReceipt orderId={(await params).orderId} />; }

