import { NextResponse } from "next/server";
import { requireUser } from "@/lib/server/auth";
import { listOrders } from "@/lib/server/orders";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const user = await requireUser(request);
    return NextResponse.json({ orders: await listOrders(user) });
  } catch {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
}

