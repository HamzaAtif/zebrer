import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { rm } from "node:fs/promises";
import path from "node:path";
import { deleteAdminResource, getAdminStore, getDemoCommerceState, recordDemoCouponUse, saveAdminResource } from "@/lib/server/admin-store";
import type { AdminCategory, AdminCoupon } from "@/lib/admin-types";
import type { TrustedUser } from "@/lib/server/auth";

vi.mock("@/lib/server/firebase-admin", () => ({ firebaseServerAvailable: () => false, adminServices: () => { throw new Error("Firebase Admin must not be used in the local demo"); } }));

const demoPath = path.join(process.cwd(), ".data", "zebrer-admin-demo.json");
const admin: TrustedUser = { uid: "demo-admin", email: "admin@zebrer.invalid", emailVerified: true, admin: true, demo: true };
const shopper: TrustedUser = { ...admin, uid: "demo-customer", admin: false };
const category: AdminCategory = { id: "test-tops", slug: "test-tops", label: "Test tops", description: "Test category", published: true };

function coupon(overrides: Partial<AdminCoupon> = {}): AdminCoupon {
  return { id: "test-story-10", code: "TEST-STORY-10", active: true, startsAt: "2020-01-01T00:00:00.000Z", endsAt: "2999-01-01T00:00:00.000Z", percentOff: 10, minimumSubtotal: 0, totalLimit: 2, used: 0, perUserLimit: 1, eligibleProductIds: [], stacksWithSales: false, ...overrides };
}

async function clearDemoStore() {
  await rm(demoPath, { force: true });
}

beforeEach(clearDemoStore);
afterEach(clearDemoStore);

describe("admin store authorization", () => {
  it("refuses every operation without the admin claim", async () => {
    await expect(getAdminStore(shopper)).rejects.toThrow("ADMIN_REQUIRED");
    await expect(saveAdminResource(shopper, "categories", category)).rejects.toThrow("ADMIN_REQUIRED");
    await expect(deleteAdminResource(shopper, "categories", category.id)).rejects.toThrow("ADMIN_REQUIRED");
  });
});

describe("getAdminStore", () => {
  it("returns the development snapshot with draft campaigns and no customer records", async () => {
    const store = await getAdminStore(admin);
    expect(store.products.length).toBeGreaterThan(0);
    expect(store.shippingZones.every((zone) => zone.active)).toBe(true);
    expect(store.campaigns.every((entry) => entry.published)).toBe(false);
    expect(store.customers).toEqual([]);
  });
});

describe("saveAdminResource", () => {
  it("inserts a new resource at the top and stamps updatedAt", async () => {
    const saved = await saveAdminResource(admin, "categories", category);
    expect(saved).toMatchObject({ id: category.id });
    expect(Date.parse((saved as AdminCategory).updatedAt!)).toBeGreaterThan(0);
    expect((await getAdminStore(admin)).categories[0]).toMatchObject({ id: category.id });
  });

  it("replaces an existing resource in place instead of duplicating it", async () => {
    await saveAdminResource(admin, "categories", category);
    await saveAdminResource(admin, "categories", { ...category, label: "Renamed" });
    const stored = (await getAdminStore(admin)).categories.filter((entry) => entry.id === category.id);
    expect(stored).toHaveLength(1);
    expect(stored[0].label).toBe("Renamed");
  });

  it("persists edits across reads of the demo store", async () => {
    await saveAdminResource(admin, "coupons", coupon());
    expect((await getDemoCommerceState()).coupons.map((entry) => entry.code)).toContain("TEST-STORY-10");
  });
});

describe("deleteAdminResource", () => {
  it("removes a stored resource and returns it", async () => {
    await saveAdminResource(admin, "categories", category);
    expect(await deleteAdminResource(admin, "categories", category.id)).toMatchObject({ id: category.id });
    expect((await getAdminStore(admin)).categories.some((entry) => entry.id === category.id)).toBe(false);
  });

  it("rejects malformed identifiers before touching the store", async () => {
    await expect(deleteAdminResource(admin, "categories", "../escape")).rejects.toThrow("Invalid resource ID");
    await expect(deleteAdminResource(admin, "categories", "Uppercase")).rejects.toThrow("Invalid resource ID");
    await expect(deleteAdminResource(admin, "categories", "-leading-dash")).rejects.toThrow("Invalid resource ID");
    await expect(deleteAdminResource(admin, "categories", "a".repeat(81))).rejects.toThrow("Invalid resource ID");
  });

  it("reports a missing resource", async () => {
    await expect(deleteAdminResource(admin, "categories", "absent-category")).rejects.toThrow("Resource not found");
  });
});

describe("recordDemoCouponUse", () => {
  it("increments redemptions until the total limit is reached", async () => {
    await saveAdminResource(admin, "coupons", coupon());
    await recordDemoCouponUse("TEST-STORY-10");
    await recordDemoCouponUse("TEST-STORY-10");
    expect((await getDemoCommerceState()).coupons.find((entry) => entry.code === "TEST-STORY-10")?.used).toBe(2);
    await expect(recordDemoCouponUse("TEST-STORY-10")).rejects.toThrow("Coupon usage limit reached");
  });

  it("rejects an unknown coupon code", async () => {
    await expect(recordDemoCouponUse("NOPE")).rejects.toThrow("Coupon is no longer available");
  });
});
