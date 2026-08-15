import { NextResponse } from "next/server";
import { requireAppCheck, requireUser } from "@/lib/server/auth";
import { getOrder } from "@/lib/server/orders";
import { assertRateLimit } from "@/lib/server/rate-limit";
import { accessErrorResponse } from "@/lib/server/api-errors";

export const runtime = "nodejs";

export async function GET(request: Request, { params }: { params: Promise<{ orderId: string }> }) {
  try {
    await requireAppCheck(request);
    const user = await requireUser(request);
    assertRateLimit("order-read", user.uid, 120, 10 * 60 * 1000);
    const order = await getOrder(user, (await params).orderId);
    if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });
    return NextResponse.json({ order });
  } catch (error) {
    return accessErrorResponse(error);
  }
}

