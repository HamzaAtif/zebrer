import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { requireAdmin, requireAppCheck, requireUser, requireVerifiedUser } from "@/lib/server/auth";
import { queueOrderEmails } from "@/lib/server/email";
import { assertRateLimit } from "@/lib/server/rate-limit";
import { firebaseServerAvailable } from "@/lib/server/firebase-admin";
import type { Order } from "@/lib/types";

const { verifyIdToken, verifyAppCheckToken } = vi.hoisted(() => ({ verifyIdToken: vi.fn(), verifyAppCheckToken: vi.fn() }));

vi.mock("@/lib/server/firebase-admin", () => ({
  firebaseServerAvailable: vi.fn(() => false),
  adminServices: vi.fn(() => ({ auth: { verifyIdToken }, appCheck: { verifyToken: verifyAppCheckToken }, db: {}, storage: {} })),
}));

const serverAvailable = vi.mocked(firebaseServerAvailable);

function request(headers: Record<string, string> = {}) {
  return new Request("https://zebrer.test/api/orders", { headers });
}

beforeEach(() => {
  serverAvailable.mockReturnValue(false);
  verifyIdToken.mockReset();
  verifyAppCheckToken.mockReset();
});

afterEach(() => vi.unstubAllEnvs());

describe("requireUser", () => {
  it("trusts a verified Firebase id token and never the client claim shape", async () => {
    serverAvailable.mockReturnValue(true);
    verifyIdToken.mockResolvedValue({ uid: "firebase-uid", email: "customer@example.com", email_verified: true, admin: true });
    await expect(requireUser(request({ authorization: "Bearer id-token" }))).resolves.toEqual({ uid: "firebase-uid", email: "customer@example.com", emailVerified: true, admin: true, demo: false });
    expect(verifyIdToken).toHaveBeenCalledWith("id-token", true);
  });

  it("defaults missing token claims instead of trusting them", async () => {
    serverAvailable.mockReturnValue(true);
    verifyIdToken.mockResolvedValue({ uid: "firebase-uid" });
    await expect(requireUser(request({ authorization: "Bearer id-token" }))).resolves.toMatchObject({ email: "", emailVerified: false, admin: false });
  });

  it("accepts the demo headers only when Firebase Admin is unavailable outside production", async () => {
    await expect(requireUser(request({ "x-zebrer-demo-user": "demo-customer", "x-zebrer-demo-email": "demo@zebrer.invalid", "x-zebrer-demo-admin": "1" }))).resolves.toEqual({ uid: "demo-customer", email: "demo@zebrer.invalid", emailVerified: true, admin: true, demo: true });
    vi.stubEnv("NODE_ENV", "production");
    await expect(requireUser(request({ "x-zebrer-demo-user": "demo-customer" }))).rejects.toThrow("AUTH_REQUIRED");
  });

  it("rejects demo identifiers that are not namespaced and requests without credentials", async () => {
    await expect(requireUser(request({ "x-zebrer-demo-user": "admin" }))).rejects.toThrow("AUTH_REQUIRED");
    await expect(requireUser(request())).rejects.toThrow("AUTH_REQUIRED");
    await expect(requireUser(request({ authorization: "Basic abc" }))).rejects.toThrow("AUTH_REQUIRED");
  });

  it("falls back to the demo customer email and truncates long demo identifiers", async () => {
    const user = await requireUser(request({ "x-zebrer-demo-user": `demo-${"x".repeat(200)}` }));
    expect(user.email).toBe("customer@zebrer.invalid");
    expect(user.uid).toHaveLength(100);
    expect(user.admin).toBe(false);
  });
});

describe("requireVerifiedUser and requireAdmin", () => {
  it("requires a verified email before trusted checkout", async () => {
    serverAvailable.mockReturnValue(true);
    verifyIdToken.mockResolvedValue({ uid: "firebase-uid", email: "customer@example.com", email_verified: false });
    await expect(requireVerifiedUser(request({ authorization: "Bearer id-token" }))).rejects.toThrow("EMAIL_VERIFICATION_REQUIRED");
    verifyIdToken.mockResolvedValue({ uid: "firebase-uid", email: "customer@example.com", email_verified: true });
    await expect(requireVerifiedUser(request({ authorization: "Bearer id-token" }))).resolves.toMatchObject({ emailVerified: true });
  });

  it("requires the admin claim for protected edits", async () => {
    await expect(requireAdmin(request({ "x-zebrer-demo-user": "demo-customer" }))).rejects.toThrow("ADMIN_REQUIRED");
    await expect(requireAdmin(request({ "x-zebrer-demo-user": "demo-admin", "x-zebrer-demo-admin": "1" }))).resolves.toMatchObject({ admin: true });
  });
});

describe("requireAppCheck", () => {
  it("is a no-op unless App Check is required outside the emulator", async () => {
    await expect(requireAppCheck(request())).resolves.toBeUndefined();
    vi.stubEnv("REQUIRE_APP_CHECK", "true");
    vi.stubEnv("FIRESTORE_EMULATOR_HOST", "127.0.0.1:8080");
    await expect(requireAppCheck(request())).resolves.toBeUndefined();
    expect(verifyAppCheckToken).not.toHaveBeenCalled();
  });

  it("verifies the App Check header when enforcement is on", async () => {
    vi.stubEnv("REQUIRE_APP_CHECK", "true");
    serverAvailable.mockReturnValue(true);
    await expect(requireAppCheck(request())).rejects.toThrow("APP_CHECK_REQUIRED");
    await requireAppCheck(request({ "x-firebase-appcheck": "app-check-token" }));
    expect(verifyAppCheckToken).toHaveBeenCalledWith("app-check-token");
  });

  it("refuses enforcement when Firebase Admin cannot verify tokens", async () => {
    vi.stubEnv("REQUIRE_APP_CHECK", "true");
    await expect(requireAppCheck(request({ "x-firebase-appcheck": "app-check-token" }))).rejects.toThrow("APP_CHECK_UNAVAILABLE");
  });
});

describe("assertRateLimit", () => {
  it("allows a burst up to the limit and then rejects inside the window", () => {
    const identifier = `burst-${crypto.randomUUID()}`;
    assertRateLimit("checkout", identifier, 2, 60_000);
    assertRateLimit("checkout", identifier, 2, 60_000);
    expect(() => assertRateLimit("checkout", identifier, 2, 60_000)).toThrow("RATE_LIMITED");
  });

  it("keeps buckets and identifiers independent", () => {
    const identifier = `isolated-${crypto.randomUUID()}`;
    assertRateLimit("checkout", identifier, 1, 60_000);
    expect(() => assertRateLimit("admin", identifier, 1, 60_000)).not.toThrow();
    expect(() => assertRateLimit("checkout", `${identifier}-other`, 1, 60_000)).not.toThrow();
    expect(() => assertRateLimit("checkout", identifier, 1, 60_000)).toThrow("RATE_LIMITED");
  });

  it("starts a fresh window once the previous one has elapsed", () => {
    const identifier = `window-${crypto.randomUUID()}`;
    vi.useFakeTimers();
    try {
      assertRateLimit("checkout", identifier, 1, 1_000);
      expect(() => assertRateLimit("checkout", identifier, 1, 1_000)).toThrow("RATE_LIMITED");
      vi.advanceTimersByTime(1_001);
      expect(() => assertRateLimit("checkout", identifier, 1, 1_000)).not.toThrow();
    } finally {
      vi.useRealTimers();
    }
  });
});

const order = {
  orderNumber: "ZBR-202608-ABC123",
  customer: { email: "customer@example.com" },
  totals: { total: 4200 },
} as Order;

describe("queueOrderEmails", () => {
  it("captures to the console provider by default without calling a network provider", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("NODE_ENV", "development");
    const info = vi.spyOn(console, "info").mockImplementation(() => undefined);
    await expect(queueOrderEmails(order)).resolves.toEqual({ provider: "capture", queued: true });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(info.mock.calls[0]?.[1]).toMatchObject({ orderNumber: order.orderNumber, recipient: "cu***@example.com" });
    info.mockRestore();
    vi.unstubAllGlobals();
  });

  it("redacts a malformed recipient instead of logging it", async () => {
    vi.stubEnv("NODE_ENV", "development");
    const info = vi.spyOn(console, "info").mockImplementation(() => undefined);
    await queueOrderEmails({ ...order, customer: { ...order.customer, email: "no-domain" } } as Order);
    expect(info.mock.calls[0]?.[1]).toMatchObject({ recipient: "redacted" });
    info.mockRestore();
  });

  it("refuses to send when the configured provider is incomplete", async () => {
    vi.stubEnv("EMAIL_PROVIDER", "resend");
    vi.stubEnv("RESEND_API_KEY", "");
    await expect(queueOrderEmails(order)).rejects.toThrow(/not fully configured/);
    vi.stubEnv("EMAIL_PROVIDER", "sendgrid");
    await expect(queueOrderEmails(order)).rejects.toThrow(/not fully configured/);
  });

  it("sends a customer receipt and an owner notification through the configured provider", async () => {
    vi.stubEnv("EMAIL_PROVIDER", "resend");
    vi.stubEnv("RESEND_API_KEY", "resend-key");
    vi.stubEnv("ORDER_FROM_EMAIL", "orders@zebrer.test");
    vi.stubEnv("OWNER_NOTIFICATION_EMAIL", "owner@zebrer.test");
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal("fetch", fetchMock);
    await expect(queueOrderEmails(order)).resolves.toEqual({ provider: "resend", queued: true });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const recipients = fetchMock.mock.calls.map(([, init]) => JSON.parse(String(init.body)).to);
    expect(recipients).toEqual(["customer@example.com", "owner@zebrer.test"]);
    expect(JSON.parse(String(fetchMock.mock.calls[0][1].body)).text).toContain("4,200");
    vi.unstubAllGlobals();
  });

  it("fails loudly when the provider rejects a message", async () => {
    vi.stubEnv("EMAIL_PROVIDER", "resend");
    vi.stubEnv("RESEND_API_KEY", "resend-key");
    vi.stubEnv("ORDER_FROM_EMAIL", "orders@zebrer.test");
    vi.stubEnv("OWNER_NOTIFICATION_EMAIL", "owner@zebrer.test");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false }));
    await expect(queueOrderEmails(order)).rejects.toThrow(/delivery failed/);
    vi.unstubAllGlobals();
  });
});
