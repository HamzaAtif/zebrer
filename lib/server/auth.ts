import "server-only";
import type { DecodedIdToken } from "firebase-admin/auth";
import { adminServices, firebaseServerAvailable } from "@/lib/server/firebase-admin";

export interface TrustedUser {
  uid: string;
  email: string;
  emailVerified: boolean;
  admin: boolean;
  demo: boolean;
}

export async function requireAppCheck(request: Request) {
  if (process.env.REQUIRE_APP_CHECK !== "true" || process.env.FIRESTORE_EMULATOR_HOST) return;
  if (!firebaseServerAvailable()) throw new Error("APP_CHECK_UNAVAILABLE");
  const token = request.headers.get("x-firebase-appcheck");
  if (!token) throw new Error("APP_CHECK_REQUIRED");
  await adminServices().appCheck.verifyToken(token);
}

function demoAllowed() {
  return process.env.NODE_ENV !== "production" && !firebaseServerAvailable();
}

export async function requireUser(request: Request): Promise<TrustedUser> {
  const authorization = request.headers.get("authorization");
  if (authorization?.startsWith("Bearer ") && firebaseServerAvailable()) {
    const decoded: DecodedIdToken = await adminServices().auth.verifyIdToken(authorization.slice(7), true);
    return {
      uid: decoded.uid,
      email: decoded.email || "",
      emailVerified: decoded.email_verified === true,
      admin: decoded.admin === true,
      demo: false,
    };
  }
  if (demoAllowed()) {
    const uid = request.headers.get("x-zebrer-demo-user");
    if (uid?.startsWith("demo-")) {
      return {
        uid: uid.slice(0, 100),
        email: request.headers.get("x-zebrer-demo-email") || "customer@zebrer.invalid",
        emailVerified: true,
        admin: request.headers.get("x-zebrer-demo-admin") === "1",
        demo: true,
      };
    }
  }
  throw new Error("AUTH_REQUIRED");
}

export async function requireVerifiedUser(request: Request) {
  const user = await requireUser(request);
  if (!user.emailVerified) throw new Error("EMAIL_VERIFICATION_REQUIRED");
  return user;
}

export async function requireAdmin(request: Request) {
  const user = await requireUser(request);
  if (!user.admin) throw new Error("ADMIN_REQUIRED");
  return user;
}
