import { afterEach, describe, expect, it, vi } from "vitest";
import { requireAdmin, requireUser } from "@/lib/server/auth";

function demoRequest(headers: Record<string, string>) {
  return new Request("https://zebrer.test/api/orders", { headers });
}

const customerHeaders = { "x-zebrer-demo-user": "demo-customer@zebrer.invalid", "x-zebrer-demo-email": "customer@zebrer.invalid" };

afterEach(() => vi.unstubAllEnvs());

describe("demo authentication boundary", () => {
  it("accepts local demo headers only under development and test", async () => {
    const user = await requireUser(demoRequest(customerHeaders));
    expect(user).toMatchObject({ uid: "demo-customer@zebrer.invalid", demo: true, admin: false });
  });

  it("rejects demo headers when the runtime is not an explicit development or test build", async () => {
    for (const environment of ["production", "staging", undefined]) {
      vi.stubEnv("NODE_ENV", environment as "production" | undefined);
      await expect(requireUser(demoRequest(customerHeaders))).rejects.toThrow("AUTH_REQUIRED");
      await expect(requireAdmin(demoRequest({ ...customerHeaders, "x-zebrer-demo-admin": "1" }))).rejects.toThrow("AUTH_REQUIRED");
    }
  });

  it("rejects demo identifiers that do not match the isolated demo namespace", async () => {
    await expect(requireUser(demoRequest({ "x-zebrer-demo-user": "admin" }))).rejects.toThrow("AUTH_REQUIRED");
    await expect(requireUser(demoRequest({ "x-zebrer-demo-user": `demo-${"x".repeat(200)}` }))).rejects.toThrow("AUTH_REQUIRED");
  });

  it("falls back to the placeholder demo email when the header is not an email", async () => {
    const user = await requireUser(demoRequest({ ...customerHeaders, "x-zebrer-demo-email": "not-an-email" }));
    expect(user.email).toBe("customer@zebrer.invalid");
  });
});
