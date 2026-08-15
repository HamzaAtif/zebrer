import { NextResponse } from "next/server";
import { AppError } from "@/lib/errors";
import { requireAdmin, requireAppCheck } from "@/lib/server/auth";
import { errorResponse } from "@/lib/server/error-response";
import { adminServices, firebaseServerAvailable } from "@/lib/server/firebase-admin";
import { assertRateLimit } from "@/lib/server/rate-limit";

export const runtime = "nodejs";

const contentTypes: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif" };

export async function POST(request: Request) {
  try {
    await requireAppCheck(request);
    const user = await requireAdmin(request);
    assertRateLimit("admin-media", user.uid, 40, 10 * 60 * 1000);
    if (user.demo || !firebaseServerAvailable()) throw new AppError("Local demo media stays in public/images/development; Firebase Storage is required for uploads");
    const form = await request.formData();
    const file = form.get("file");
    const productId = String(form.get("productId") || "");
    if (!(file instanceof File)) throw new AppError("Choose an image file");
    if (!/^[a-z0-9][a-z0-9-]{0,79}$/.test(productId)) throw new AppError("Save a valid product ID before uploading media");
    const extension = contentTypes[file.type];
    if (!extension) throw new AppError("Use JPEG, PNG, WebP, or AVIF media");
    if (file.size < 1 || file.size > 15 * 1024 * 1024) throw new AppError("Media must be smaller than 15 MB");
    const bucket = adminServices().storage.bucket();
    const objectName = `products/${productId}/${crypto.randomUUID()}.${extension}`;
    const token = crypto.randomUUID();
    await bucket.file(objectName).save(Buffer.from(await file.arrayBuffer()), { resumable: false, metadata: { contentType: file.type, cacheControl: "public,max-age=31536000,immutable", metadata: { published: "true", firebaseStorageDownloadTokens: token, uploadedBy: user.uid } } });
    const url = `https://firebasestorage.googleapis.com/v0/b/${bucket.name}/o/${encodeURIComponent(objectName)}?alt=media&token=${token}`;
    return NextResponse.json({ url, objectName });
  } catch (error) {
    return errorResponse("admin.media.upload", error, {
      fallbackMessage: "Unable to upload media",
      publicMessages: { ADMIN_REQUIRED: "Administrator access required", AUTH_REQUIRED: "Administrator access required" },
    });
  }
}
