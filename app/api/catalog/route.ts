import { NextResponse } from "next/server";
import { getPublicStore } from "@/lib/server/public-store";

export const runtime = "nodejs";

export async function GET() {
  try {
    const store = await getPublicStore();
    return NextResponse.json({ products: store.products, content: store.content }, { headers: { "Cache-Control": "public, max-age=30, stale-while-revalidate=120" } });
  } catch {
    return NextResponse.json({ error: "Catalog is temporarily unavailable" }, { status: 503 });
  }
}
