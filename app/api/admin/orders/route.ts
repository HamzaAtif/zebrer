import { NextResponse } from "next/server";
import { requireAdmin, requireAppCheck } from "@/lib/server/auth";
import { listOrders } from "@/lib/server/orders";
import { assertRateLimit } from "@/lib/server/rate-limit";
import { accessErrorResponse } from "@/lib/server/api-errors";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    await requireAppCheck(request);
    const user = await requireAdmin(request);
    assertRateLimit("admin-orders-list", user.uid, 180, 10 * 60 * 1000);
    return NextResponse.json({ orders: await listOrders(user) });
  } catch (error) {
    return accessErrorResponse(error, "Administrator access required");
  }
}
