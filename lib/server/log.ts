import "server-only";

/** Records unexpected server failures that are never surfaced verbatim to clients. */
export function logServerError(context: string, error: unknown) {
  if (process.env.NODE_ENV === "test") return;
  console.error(`[zebrer:${context}]`, error);
}
