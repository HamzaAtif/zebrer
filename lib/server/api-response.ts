import "server-only";
import { NextResponse } from "next/server";
import { ZodError } from "zod";

const administratorDenied = "Administrator access required";

export type ApiScope = "customer" | "admin";

function statusFor(message: string, scope: ApiScope) {
  if (scope === "admin" && (message === "AUTH_REQUIRED" || message === "ADMIN_REQUIRED")) return 403;
  if (message === "AUTH_REQUIRED") return 401;
  if (message === "ADMIN_REQUIRED" || message === "EMAIL_VERIFICATION_REQUIRED" || message.startsWith("APP_CHECK")) return 403;
  if (message === "RATE_LIMITED") return 429;
  return 400;
}

export function apiErrorResponse(error: unknown, options: { fallback: string; scope?: ApiScope }) {
  const scope = options.scope || "customer";
  if (error instanceof ZodError) {
    return NextResponse.json({ error: error.issues[0]?.message || options.fallback, issues: error.issues }, { status: 400 });
  }
  const message = error instanceof Error ? error.message : options.fallback;
  const status = statusFor(message, scope);
  const body = scope === "admin" && (message === "AUTH_REQUIRED" || message === "ADMIN_REQUIRED") ? administratorDenied : message;
  return NextResponse.json({ error: body }, { status });
}
