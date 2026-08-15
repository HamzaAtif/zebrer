import type { Product } from "@/lib/types";

export interface AdminCategory {
  id: string;
  slug: string;
  label: string;
  description: string;
  published: boolean;
  updatedAt?: string;
}

export interface AdminCollection {
  id: string;
  slug: string;
  title: string;
  description: string;
  productIds: string[];
  published: boolean;
  updatedAt?: string;
}

export interface AdminSizeGuide {
  id: string;
  label: string;
  published: boolean;
  rows: Array<{ size: "M" | "L" | "XL"; chestIn: number; lengthIn: number; shoulderIn: number; waistIn?: number; inseamIn?: number }>;
  updatedAt?: string;
}

export interface AdminCampaign {
  id: string;
  name: string;
  compareAtPrice: number;
  salePrice: number;
  eligibleProductIds: string[];
  startsAt: string;
  endsAt: string;
  countdownVisible: boolean;
  banner: string;
  stockMessage: string;
  published: boolean;
  updatedAt?: string;
}

export interface AdminCoupon {
  id: string;
  code: string;
  active: boolean;
  startsAt: string;
  endsAt: string;
  percentOff?: number;
  amountOff?: number;
  minimumSubtotal: number;
  totalLimit: number;
  used: number;
  perUserLimit: number;
  eligibleProductIds: string[];
  stacksWithSales: boolean;
  updatedAt?: string;
}

export interface AdminShippingZone {
  id: string;
  label: string;
  fee: number;
  provinces: string[];
  cities: string[];
  active: boolean;
  remote: boolean;
  freeShippingThreshold: number | null;
  deliveryWindow: string;
  updatedAt?: string;
}

export interface AdminContent {
  id: "home";
  announcement: string;
  heroEyebrow: string;
  heroTitle: string;
  heroBody: string;
  primaryCtaLabel: string;
  primaryCtaHref: string;
  published: boolean;
  updatedAt?: string;
}

export interface AdminCustomerSummary {
  uid: string;
  displayName: string;
  email: string;
  phone: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface AdminStoreSnapshot {
  products: Product[];
  categories: AdminCategory[];
  collections: AdminCollection[];
  sizeGuides: AdminSizeGuide[];
  campaigns: AdminCampaign[];
  coupons: AdminCoupon[];
  shippingZones: AdminShippingZone[];
  content: AdminContent[];
  customers: AdminCustomerSummary[];
}

export const adminWritableResources = ["products", "categories", "collections", "sizeGuides", "campaigns", "coupons", "shippingZones", "content"] as const;

export type AdminWritableResource = Exclude<keyof AdminStoreSnapshot, "customers">;
export type AdminWritableValue = Product | AdminCategory | AdminCollection | AdminSizeGuide | AdminCampaign | AdminCoupon | AdminShippingZone | AdminContent;
