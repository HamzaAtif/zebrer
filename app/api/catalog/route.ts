import { NextResponse } from "next/server";
import { logServerError } from "@/lib/server/log";
import { getPublicStore } from "@/lib/server/public-store";

export const runtime = "nodejs";

export async function GET() {
  try {
    const store = await getPublicStore();
    return NextResponse.json({ products: store.products, content: store.content }, { headers: { "Cache-Control": "public, max-age=30, stale-while-revalidate=120" } });
  } catch (error) {
    logServerError("catalog.get", error);
    return NextResponse.json({ error: "Catalog is temporarily unavailable" }, { status: 503 });
  }
}
