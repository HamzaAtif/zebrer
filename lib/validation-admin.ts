import { z } from "zod";
import type { AdminWritableResource, AdminWritableValue } from "@/lib/admin-types";

const id = z.string().trim().min(1).max(80).regex(/^[a-z0-9][a-z0-9-]*$/);
const shortText = z.string().trim().min(1).max(160);
const optionalText = z.string().trim().max(500);
const money = z.number().int().min(0).max(10_000_000);
const isoDate = z.iso.datetime({ offset: true });
const size = z.enum(["M", "L", "XL"]);
const productCategory = id;
const tag = z.enum(["new", "best-seller", "sale", "limited"]);
const image = z.string().trim().min(1).max(500).refine((value) => value.startsWith("/") || /^https:\/\//i.test(value), "Media must be a site path or HTTPS URL");

const measurements = z.object({
  chestIn: z.number().positive().max(100),
  lengthIn: z.number().positive().max(100),
  shoulderIn: z.number().positive().max(100),
  waistIn: z.number().positive().max(100).optional(),
  inseamIn: z.number().positive().max(100).optional(),
}).strict();

const variant = z.object({
  id,
  sku: z.string().trim().min(2).max(80).regex(/^[A-Za-z0-9_-]+$/),
  size,
  color: shortText,
  stock: z.number().int().min(0).max(1_000_000),
  measurements,
}).strict();

export const adminProductSchema = z.object({
  id,
  slug: id,
  name: shortText,
  category: productCategory,
  categoryLabel: shortText,
  description: z.string().trim().min(10).max(2_000),
  price: money.positive(),
  compareAtPrice: money.positive().optional(),
  images: z.array(image).min(1).max(12),
  imageAlt: z.string().trim().min(5).max(300),
  colors: z.array(shortText).min(1).max(20),
  variants: z.array(variant).min(1).max(100),
  fabric: optionalText,
  care: optionalText,
  origin: optionalText,
  fit: optionalText,
  model: optionalText,
  tags: z.array(tag).max(4),
  published: z.boolean(),
  developmentOnly: z.boolean(),
  updatedAt: isoDate.optional(),
}).strict().superRefine((value, context) => {
  if (value.compareAtPrice !== undefined && value.compareAtPrice <= value.price) context.addIssue({ code: "custom", path: ["compareAtPrice"], message: "Compare-at price must be greater than sale price" });
  if (new Set(value.variants.map((entry) => entry.id)).size !== value.variants.length) context.addIssue({ code: "custom", path: ["variants"], message: "Variant IDs must be unique" });
  if (new Set(value.variants.map((entry) => entry.sku.toUpperCase())).size !== value.variants.length) context.addIssue({ code: "custom", path: ["variants"], message: "SKUs must be unique within the product" });
});

const category = z.object({ id, slug: id, label: shortText, description: optionalText, published: z.boolean(), updatedAt: isoDate.optional() }).strict();
const collection = z.object({ id, slug: id, title: shortText, description: optionalText, productIds: z.array(id).max(250), published: z.boolean(), updatedAt: isoDate.optional() }).strict();
const sizeGuide = z.object({ id, label: shortText, published: z.boolean(), rows: z.array(z.object({ size, chestIn: z.number().positive(), lengthIn: z.number().positive(), shoulderIn: z.number().positive(), waistIn: z.number().positive().optional(), inseamIn: z.number().positive().optional() }).strict()).min(1).max(12), updatedAt: isoDate.optional() }).strict();
const campaign = z.object({ id, name: shortText, compareAtPrice: money.positive(), salePrice: money.positive(), eligibleProductIds: z.array(id).min(1).max(250), startsAt: isoDate, endsAt: isoDate, countdownVisible: z.boolean(), banner: optionalText, stockMessage: optionalText, published: z.boolean(), updatedAt: isoDate.optional() }).strict().superRefine((value, context) => {
  if (value.salePrice >= value.compareAtPrice) context.addIssue({ code: "custom", path: ["salePrice"], message: "Sale price must be lower than compare-at price" });
  if (Date.parse(value.endsAt) <= Date.parse(value.startsAt)) context.addIssue({ code: "custom", path: ["endsAt"], message: "Campaign must end after it starts" });
});
const coupon = z.object({ id, code: z.string().trim().toUpperCase().min(3).max(30).regex(/^[A-Z0-9-]+$/), active: z.boolean(), startsAt: isoDate, endsAt: isoDate, percentOff: z.number().int().min(1).max(90).optional(), amountOff: money.positive().optional(), minimumSubtotal: money, totalLimit: z.number().int().positive().max(1_000_000), used: z.number().int().min(0).max(1_000_000), perUserLimit: z.number().int().positive().max(100), eligibleProductIds: z.array(id).max(250), stacksWithSales: z.boolean(), updatedAt: isoDate.optional() }).strict().superRefine((value, context) => {
  if ((value.percentOff ? 1 : 0) + (value.amountOff ? 1 : 0) !== 1) context.addIssue({ code: "custom", path: ["percentOff"], message: "Choose exactly one discount type" });
  if (Date.parse(value.endsAt) <= Date.parse(value.startsAt)) context.addIssue({ code: "custom", path: ["endsAt"], message: "Coupon must end after it starts" });
  if (value.used > value.totalLimit) context.addIssue({ code: "custom", path: ["used"], message: "Used count cannot exceed the total limit" });
});
const shippingZone = z.object({ id, label: shortText, fee: money, provinces: z.array(shortText.transform((value) => value.toLocaleLowerCase("en-PK"))).min(1).max(30), cities: z.array(shortText.transform((value) => value.toLocaleLowerCase("en-PK"))).max(200), active: z.boolean(), remote: z.boolean(), freeShippingThreshold: money.positive().nullable(), deliveryWindow: optionalText, updatedAt: isoDate.optional() }).strict();
const content = z.object({ id: z.literal("home"), announcement: optionalText, heroEyebrow: optionalText, heroTitle: shortText, heroBody: optionalText, primaryCtaLabel: shortText, primaryCtaHref: z.string().trim().regex(/^\/[a-z0-9/?=&_-]*$/), published: z.boolean(), updatedAt: isoDate.optional() }).strict();

const schemas = { products: adminProductSchema, categories: category, collections: collection, sizeGuides: sizeGuide, campaigns: campaign, coupons: coupon, shippingZones: shippingZone, content } as const;

export function parseAdminResource(resource: AdminWritableResource, value: unknown): AdminWritableValue {
  return schemas[resource].parse(value) as AdminWritableValue;
}

export const adminMutationSchema = z.object({ resource: z.enum(["products", "categories", "collections", "sizeGuides", "campaigns", "coupons", "shippingZones", "content"]), value: z.unknown() }).strict();
