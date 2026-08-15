import { NextResponse } from "next/server";
import { apiErrorResponse } from "@/lib/server/api-response";
import { requireAdmin, requireAppCheck } from "@/lib/server/auth";
import { adminServices, firebaseServerAvailable } from "@/lib/server/firebase-admin";
import { assertRateLimit } from "@/lib/server/rate-limit";
import { isResourceId } from "@/lib/validation";

export const runtime = "nodejs";

const contentTypes: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif" };

export async function POST(request: Request) {
  try {
    await requireAppCheck(request);
    const user = await requireAdmin(request);
    assertRateLimit("admin-media", user.uid, 40, 10 * 60 * 1000);
    if (user.demo || !firebaseServerAvailable()) throw new Error("Local demo media stays in public/images/development; Firebase Storage is required for uploads");
    const form = await request.formData();
    const file = form.get("file");
    const productId = String(form.get("productId") || "");
    if (!(file instanceof File)) throw new Error("Choose an image file");
    if (!isResourceId(productId)) throw new Error("Save a valid product ID before uploading media");
    const extension = contentTypes[file.type];
    if (!extension) throw new Error("Use JPEG, PNG, WebP, or AVIF media");
    if (file.size < 1 || file.size > 15 * 1024 * 1024) throw new Error("Media must be smaller than 15 MB");
    const bucket = adminServices().storage.bucket();
    const objectName = `products/${productId}/${crypto.randomUUID()}.${extension}`;
    const token = crypto.randomUUID();
    await bucket.file(objectName).save(Buffer.from(await file.arrayBuffer()), { resumable: false, metadata: { contentType: file.type, cacheControl: "public,max-age=31536000,immutable", metadata: { published: "true", firebaseStorageDownloadTokens: token, uploadedBy: user.uid } } });
    const url = `https://firebasestorage.googleapis.com/v0/b/${bucket.name}/o/${encodeURIComponent(objectName)}?alt=media&token=${token}`;
    return NextResponse.json({ url, objectName });
  } catch (error) {
    return apiErrorResponse(error, { fallback: "Unable to upload media", scope: "admin" });
  }
}
