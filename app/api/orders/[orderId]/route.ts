import { NextResponse } from "next/server";
import { requireUser } from "@/lib/server/auth";
import { getOrder } from "@/lib/server/orders";

export const runtime = "nodejs";

export async function GET(request: Request, { params }: { params: Promise<{ orderId: string }> }) {
  try {
    const user = await requireUser(request);
    const order = await getOrder(user, (await params).orderId);
    if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });
    return NextResponse.json({ order });
  } catch {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
}

