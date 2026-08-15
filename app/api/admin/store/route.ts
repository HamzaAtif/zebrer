import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { AppError } from "@/lib/errors";
import { requireAdmin, requireAppCheck } from "@/lib/server/auth";
import { errorResponse } from "@/lib/server/error-response";
import { deleteAdminResource, getAdminStore, saveAdminResource } from "@/lib/server/admin-store";
import { assertRateLimit } from "@/lib/server/rate-limit";
import { adminMutationSchema, parseAdminResource } from "@/lib/validation-admin";
import type { AdminWritableResource } from "@/lib/admin-types";

export const runtime = "nodejs";

const resources = new Set<AdminWritableResource>(["products", "categories", "collections", "sizeGuides", "campaigns", "coupons", "shippingZones", "content"]);

const storeErrorOptions = {
  fallbackMessage: "Unable to update store data",
  publicMessages: { ADMIN_REQUIRED: "Administrator access required", AUTH_REQUIRED: "Administrator access required" },
};

export async function GET(request: Request) {
  try {
    await requireAppCheck(request);
    const user = await requireAdmin(request);
    assertRateLimit("admin-store-read", user.uid, 180, 10 * 60 * 1000);
    return NextResponse.json({ store: await getAdminStore(user) });
  } catch (error) {
    return errorResponse("admin.store.read", error, storeErrorOptions);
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
    return errorResponse("admin.store.save", error, storeErrorOptions);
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
    if (!resource || !resources.has(resource)) throw new AppError("Invalid admin resource");
    const deleted = await deleteAdminResource(user, resource, id);
    revalidatePath("/", "layout");
    return NextResponse.json({ deleted });
  } catch (error) {
    return errorResponse("admin.store.delete", error, storeErrorOptions);
  }
}
