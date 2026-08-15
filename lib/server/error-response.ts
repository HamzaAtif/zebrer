import "server-only";
import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AppError } from "@/lib/errors";
import { logServerError } from "@/lib/server/log";

export interface ErrorResponseOptions {
  /** Message returned for unexpected failures, which never expose internals. */
  fallbackMessage?: string;
  /** Replacement messages for coded application errors, keyed by error code. */
  publicMessages?: Record<string, string>;
}

export function errorResponse(context: string, error: unknown, options: ErrorResponseOptions = {}) {
  if (error instanceof ZodError) {
    return NextResponse.json({ error: error.issues[0]?.message || "Invalid request data", issues: error.issues }, { status: 400 });
  }
  if (error instanceof AppError) {
    if (error.status >= 500) logServerError(context, error);
    const message = (error.code && options.publicMessages?.[error.code]) || error.message;
    return NextResponse.json({ error: message }, { status: error.status });
  }
  logServerError(context, error);
  return NextResponse.json({ error: options.fallbackMessage || "Unexpected server error" }, { status: 500 });
}
