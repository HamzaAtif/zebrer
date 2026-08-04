import { NextResponse } from "next/server";
import { requireAdmin, requireAppCheck } from "@/lib/server/auth";
import { listOrders } from "@/lib/server/orders";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    await requireAppCheck(request);
    const user = await requireAdmin(request);
    return NextResponse.json({ orders: await listOrders(user) });
  } catch {
    return NextResponse.json({ error: "Administrator access required" }, { status: 403 });
  }
}
