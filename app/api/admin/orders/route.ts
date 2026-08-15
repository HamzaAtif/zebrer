import { NextResponse } from "next/server";
import { apiErrorResponse } from "@/lib/server/api-response";
import { requireAdmin, requireAppCheck } from "@/lib/server/auth";
import { listOrders } from "@/lib/server/orders";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    await requireAppCheck(request);
    const user = await requireAdmin(request);
    return NextResponse.json({ orders: await listOrders(user) });
  } catch (error) {
    return apiErrorResponse(error, { fallback: "Unable to load orders", scope: "admin" });
  }
}
