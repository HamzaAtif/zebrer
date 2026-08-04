import { NextResponse } from "next/server";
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
    const message = error instanceof Error ? error.message : "Unable to update order";
    return NextResponse.json({ error: message === "ADMIN_REQUIRED" ? "Administrator access required" : message }, { status: message === "ADMIN_REQUIRED" ? 403 : 400 });
  }
}
