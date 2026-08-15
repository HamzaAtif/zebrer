import { NextResponse } from "next/server";
import { apiErrorResponse } from "@/lib/server/api-response";
import { requireAdmin, requireAppCheck } from "@/lib/server/auth";
import { transitionOrder } from "@/lib/server/orders";
import { orderTransitionSchema } from "@/lib/validation";
import { assertRateLimit } from "@/lib/server/rate-limit";

export const runtime = "nodejs";

export async function POST(request: Request, { params }: { params: Promise<{ orderId: string }> }) {
  try {
    await requireAppCheck(request);
    const user = await requireAdmin(request);
    assertRateLimit("admin-order-status", user.uid, 120, 10 * 60 * 1000);
    const input = orderTransitionSchema.parse(await request.json());
    const order = await transitionOrder(user, (await params).orderId, input.status, input.reason, input.trackingNumber, input.trackingUrl || undefined, input.internalNotes);
    return NextResponse.json({ order });
  } catch (error) {
    return apiErrorResponse(error, { fallback: "Unable to update order", scope: "admin" });
  }
}
