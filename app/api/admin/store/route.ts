import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { ZodError } from "zod";
import { requireAdmin, requireAppCheck } from "@/lib/server/auth";
import { deleteAdminResource, getAdminStore, saveAdminResource } from "@/lib/server/admin-store";
import { assertRateLimit } from "@/lib/server/rate-limit";
import { adminMutationSchema, parseAdminResource } from "@/lib/validation-admin";
import type { AdminWritableResource } from "@/lib/admin-types";

export const runtime = "nodejs";

const resources = new Set<AdminWritableResource>(["products", "categories", "collections", "sizeGuides", "campaigns", "coupons", "shippingZones", "content"]);

function errorResponse(error: unknown) {
  if (error instanceof ZodError) return NextResponse.json({ error: error.issues[0]?.message || "Invalid admin data", issues: error.issues }, { status: 400 });
  const message = error instanceof Error ? error.message : "Unable to update store data";
  return NextResponse.json({ error: message === "ADMIN_REQUIRED" ? "Administrator access required" : message }, { status: message === "ADMIN_REQUIRED" || message === "AUTH_REQUIRED" ? 403 : 400 });
}

export async function GET(request: Request) {
  try {
    await requireAppCheck(request);
    const user = await requireAdmin(request);
    assertRateLimit("admin-store-read", user.uid, 180, 10 * 60 * 1000);
    return NextResponse.json({ store: await getAdminStore(user) });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    await requireAppCheck(request);
    const user = await requireAdmin(request);
    assertRateLimit("admin-store-write", user.uid, 120, 10 * 60 * 1000);
    const mutation = adminMutationSchema.parse(await request.json());
    const value = parseAdminResource(mutation.resource, mutation.value);
    const saved = await saveAdminResource(user, mutation.resource, value);
    revalidatePath("/", "layout");
    return NextResponse.json({ value: saved });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request: Request) {
  try {
    await requireAppCheck(request);
    const user = await requireAdmin(request);
    assertRateLimit("admin-store-write", user.uid, 120, 10 * 60 * 1000);
    const url = new URL(request.url);
    const resource = url.searchParams.get("resource") as AdminWritableResource | null;
    const id = url.searchParams.get("id") || "";
    if (!resource || !resources.has(resource)) throw new Error("Invalid admin resource");
    const deleted = await deleteAdminResource(user, resource, id);
    revalidatePath("/", "layout");
    return NextResponse.json({ deleted });
  } catch (error) {
    return errorResponse(error);
  }
}
