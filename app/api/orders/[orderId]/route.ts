import { NextResponse } from "next/server";
import { requireUser } from "@/lib/server/auth";
import { errorResponse } from "@/lib/server/error-response";
import { getOrder } from "@/lib/server/orders";

export const runtime = "nodejs";

export async function GET(request: Request, { params }: { params: Promise<{ orderId: string }> }) {
  try {
    const user = await requireUser(request);
    const order = await getOrder(user, (await params).orderId);
    if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });
    return NextResponse.json({ order });
  } catch (error) {
    return errorResponse("orders.get", error, {
      fallbackMessage: "This order is temporarily unavailable",
      publicMessages: { AUTH_REQUIRED: "Authentication required" },
    });
  }
}
