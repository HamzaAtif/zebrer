import { NextResponse } from "next/server";
import { requireUser } from "@/lib/server/auth";
import { errorResponse } from "@/lib/server/error-response";
import { listOrders } from "@/lib/server/orders";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const user = await requireUser(request);
    return NextResponse.json({ orders: await listOrders(user) });
  } catch (error) {
    return errorResponse("orders.list", error, {
      fallbackMessage: "Orders are temporarily unavailable",
      publicMessages: { AUTH_REQUIRED: "Authentication required" },
    });
  }
}
