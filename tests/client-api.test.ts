import { beforeEach, describe, expect, it, vi } from "vitest";
import { authHeaders } from "@/lib/client/api";
import { getFirebaseClient } from "@/lib/firebase/client";
import { getToken } from "firebase/app-check";
import type { SessionUser } from "@/components/providers";

vi.mock("@/lib/firebase/client", () => ({ getFirebaseClient: vi.fn() }));
vi.mock("firebase/app-check", () => ({ getToken: vi.fn() }));

const firebaseClient = vi.mocked(getFirebaseClient);
const appCheckToken = vi.mocked(getToken);
const appCheck = {} as NonNullable<ReturnType<typeof getFirebaseClient>>["appCheck"];

const demoUser: SessionUser = { uid: "demo-customer", email: "demo@zebrer.invalid", verified: true, isAdmin: false, demo: true };
const firebaseUser: SessionUser = { uid: "firebase-uid", email: "customer@example.com", verified: true, isAdmin: false, demo: false };

beforeEach(() => {
  firebaseClient.mockReturnValue(null);
  appCheckToken.mockReset();
});

describe("authHeaders", () => {
  it("sends the Firebase id token and no demo headers when a session token exists", async () => {
    await expect(authHeaders(firebaseUser, async () => "id-token")).resolves.toEqual({ Authorization: "Bearer id-token" });
  });

  it("falls back to demo headers only when no token is available", async () => {
    await expect(authHeaders(demoUser, async () => null)).resolves.toEqual({ "x-zebrer-demo-user": demoUser.uid, "x-zebrer-demo-email": demoUser.email });
    await expect(authHeaders({ ...demoUser, isAdmin: true }, async () => null)).resolves.toMatchObject({ "x-zebrer-demo-admin": "1" });
    await expect(authHeaders(demoUser, async () => "id-token")).resolves.toEqual({ Authorization: "Bearer id-token" });
  });

  it("sends no credentials for a non-demo user without a token", async () => {
    await expect(authHeaders(firebaseUser, async () => null)).resolves.toEqual({});
  });

  it("attaches an App Check token whenever App Check is initialized", async () => {
    firebaseClient.mockReturnValue({ appCheck } as ReturnType<typeof getFirebaseClient>);
    appCheckToken.mockResolvedValue({ token: "app-check-token" });
    await expect(authHeaders(demoUser, async () => null)).resolves.toMatchObject({ "X-Firebase-AppCheck": "app-check-token" });
    await expect(authHeaders(firebaseUser, async () => "id-token")).resolves.toEqual({ Authorization: "Bearer id-token", "X-Firebase-AppCheck": "app-check-token" });
    expect(appCheckToken).toHaveBeenCalledWith(appCheck);
  });

  it("skips the App Check header when App Check is not initialized", async () => {
    firebaseClient.mockReturnValue({ appCheck: null } as ReturnType<typeof getFirebaseClient>);
    await expect(authHeaders(firebaseUser, async () => "id-token")).resolves.toEqual({ Authorization: "Bearer id-token" });
    expect(appCheckToken).not.toHaveBeenCalled();
  });
});
