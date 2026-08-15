import "server-only";
import { NextResponse } from "next/server";

export function accessErrorResponse(error: unknown, forbiddenMessage = "Authentication required") {
  const message = error instanceof Error ? error.message : "";
  if (message === "RATE_LIMITED") return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  if (message.startsWith("APP_CHECK")) return NextResponse.json({ error: "Request verification failed" }, { status: 403 });
  if (message === "ADMIN_REQUIRED") return NextResponse.json({ error: forbiddenMessage }, { status: 403 });
  return NextResponse.json({ error: forbiddenMessage }, { status: forbiddenMessage === "Authentication required" ? 401 : 403 });
}
