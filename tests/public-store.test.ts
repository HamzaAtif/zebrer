import { beforeEach, describe, expect, it, vi } from "vitest";
import { products } from "@/lib/catalog";
import { getPublicProduct, getPublicStore } from "@/lib/server/public-store";
import { getDemoCommerceState } from "@/lib/server/admin-store";
import type { AdminCampaign, AdminContent, AdminStoreSnapshot } from "@/lib/admin-types";

vi.mock("@/lib/server/firebase-admin", () => ({ firebaseServerAvailable: () => false, adminServices: () => { throw new Error("Firebase Admin must not be used in the local demo"); } }));
vi.mock("@/lib/server/admin-store", () => ({ getDemoCommerceState: vi.fn() }));

const published = products[0];
const draft = { ...products[1], id: "draft-product", slug: "draft-product", published: false };

function campaign(overrides: Partial<AdminCampaign>): AdminCampaign {
  return { id: "launch", name: "Launch", compareAtPrice: 5000, salePrice: 3000, eligibleProductIds: [published.id], startsAt: "2020-01-01T00:00:00.000Z", endsAt: "2999-01-01T00:00:00.000Z", countdownVisible: true, banner: "", stockMessage: "", published: true, ...overrides };
}

function content(announcement: string, isPublished: boolean): AdminContent {
  return { id: "home", announcement, heroEyebrow: "", heroTitle: "Wear Your Story", heroBody: "", primaryCtaLabel: "Shop", primaryCtaHref: "/new-drops", published: isPublished };
}

function snapshot(overrides: Partial<AdminStoreSnapshot> = {}): AdminStoreSnapshot {
  return {
    products: [published, draft],
    categories: [{ id: "tops", slug: "tops", label: "Tops", description: "", published: true }, { id: "hidden", slug: "hidden", label: "Hidden", description: "", published: false }],
    collections: [{ id: "new-drop", slug: "new-drop", title: "New Drop", description: "", productIds: [published.id], published: true }, { id: "draft-edit", slug: "draft-edit", title: "Draft edit", description: "", productIds: [], published: false }],
    sizeGuides: [{ id: "tops", label: "Tops", published: true, rows: [] }, { id: "draft", label: "Draft", published: false, rows: [] }],
    campaigns: [],
    coupons: [],
    shippingZones: [],
    content: [content("Live", true), content("Draft", false)],
    customers: [],
    ...overrides,
  };
}

const demoState = vi.mocked(getDemoCommerceState);

beforeEach(() => demoState.mockResolvedValue(snapshot()));

describe("getPublicStore", () => {
  it("exposes only published catalog entities", async () => {
    const store = await getPublicStore();
    expect(store.products.map((product) => product.id)).toEqual([published.id]);
    expect(store.categories.map((category) => category.id)).toEqual(["tops"]);
    expect(store.collections.map((collection) => collection.id)).toEqual(["new-drop"]);
    expect(store.sizeGuides.map((guide) => guide.id)).toEqual(["tops"]);
    expect(store.content.map((entry) => entry.announcement)).toEqual(["Live"]);
  });

  it("stamps a server-authoritative timestamp so countdowns cannot be shifted by the browser", async () => {
    const store = await getPublicStore();
    expect(Date.parse(store.serverNow)).toBeGreaterThan(0);
    expect(store.serverNow).toBe(new Date(store.serverNow).toISOString());
  });

  it("overlays an active published campaign price on its eligible products only", async () => {
    demoState.mockResolvedValue(snapshot({ products: [published, { ...products[2], published: true }], campaigns: [campaign({})] }));
    const store = await getPublicStore();
    expect(store.products[0]).toMatchObject({ id: published.id, price: 3000, compareAtPrice: 5000 });
    expect(store.products[1]).toMatchObject({ id: products[2].id, price: products[2].price });
  });

  it("ignores unpublished and expired campaigns when pricing products", async () => {
    demoState.mockResolvedValue(snapshot({ campaigns: [campaign({ id: "draft", published: false })] }));
    expect((await getPublicStore()).products[0].price).toBe(published.price);
    expect((await getPublicStore()).campaigns).toEqual([]);
    demoState.mockResolvedValue(snapshot({ campaigns: [campaign({ id: "expired", endsAt: "2020-02-01T00:00:00.000Z" })] }));
    const store = await getPublicStore();
    expect(store.products[0].price).toBe(published.price);
    expect(store.campaigns.map((entry) => entry.id)).toEqual(["expired"]);
  });
});

describe("getPublicProduct", () => {
  it("resolves a published product by slug or id and hides drafts", async () => {
    expect(await getPublicProduct(published.slug)).toMatchObject({ id: published.id });
    expect(await getPublicProduct(published.id)).toMatchObject({ id: published.id });
    expect(await getPublicProduct(draft.slug)).toBeUndefined();
    expect(await getPublicProduct("missing")).toBeUndefined();
  });
});
