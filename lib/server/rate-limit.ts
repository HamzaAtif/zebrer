import "server-only";
import { createHash } from "node:crypto";
import { codedError } from "@/lib/errors";

interface Counter { count: number; resetAt: number }
const counters = new Map<string, Counter>();

export function assertRateLimit(bucket: string, identifier: string, limit: number, windowMs: number) {
  const now = Date.now();
  const opaque = createHash("sha256").update(`${bucket}:${identifier}`).digest("hex").slice(0, 24);
  const current = counters.get(opaque);
  if (!current || current.resetAt <= now) {
    counters.set(opaque, { count: 1, resetAt: now + windowMs });
    return;
  }
  if (current.count >= limit) throw codedError("RATE_LIMITED", 429);
  current.count += 1;
}
