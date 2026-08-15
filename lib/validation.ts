import { z } from "zod";

const text = (min: number, max: number) => z.string().trim().min(min).max(max);

export const resourceIdPattern = /^[a-z0-9][a-z0-9-]{0,79}$/;

export function isResourceId(value: string) {
  return resourceIdPattern.test(value);
}

export const cartLineSchema = z.object({
  productId: text(1, 80),
  variantId: text(1, 120),
  quantity: z.number().int().min(1).max(10),
}).strict();

export const checkoutSchema = z.object({
  idempotencyKey: z.string().regex(/^[a-zA-Z0-9-]{16,80}$/),
  lines: z.array(cartLineSchema).min(1).max(25),
  couponCode: z.string().trim().max(30).optional(),
  customer: z.object({
    fullName: text(2, 100),
    email: z.email().max(160),
    mobile: text(7, 30),
    whatsapp: text(7, 30),
    province: text(2, 80),
    city: text(2, 80),
    address: text(8, 300),
    landmark: z.string().trim().max(120).optional(),
    postalCode: z.string().trim().max(20).optional(),
    notes: z.string().trim().max(400).optional(),
  }).strict(),
}).strict();

export const orderTransitionSchema = z.object({
  status: z.enum(["Pending", "WhatsApp Confirmed", "Packed", "Shipped", "Delivered", "Cancelled", "Returned"]),
  reason: z.string().trim().max(240).optional(),
  trackingNumber: z.string().trim().max(100).optional(),
  trackingUrl: z.url().max(300).optional().or(z.literal("")),
  internalNotes: z.string().trim().max(1000).optional(),
}).strict();
