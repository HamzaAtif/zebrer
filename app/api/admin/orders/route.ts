import { NextResponse } from "next/server";
import { requireAdmin, requireAppCheck } from "@/lib/server/auth";
import { errorResponse } from "@/lib/server/error-response";
import { listOrders } from "@/lib/server/orders";

export const runtime = "nodejs";

const adminMessages = { ADMIN_REQUIRED: "Administrator access required", AUTH_REQUIRED: "Administrator access required" };

export async function GET(request: Request) {
  try {
    await requireAppCheck(request);
    const user = await requireAdmin(request);
    return NextResponse.json({ orders: await listOrders(user) });
  } catch (error) {
    return errorResponse("admin.orders.list", error, { fallbackMessage: "Orders are temporarily unavailable", publicMessages: adminMessages });
  }
}
