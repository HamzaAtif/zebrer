export type Size = "M" | "L" | "XL";

export type ProductCategory = string;

export interface ProductVariant {
  id: string;
  sku: string;
  size: Size;
  color: string;
  stock: number;
  measurements: {
    chestIn: number;
    lengthIn: number;
    shoulderIn: number;
    waistIn?: number;
    inseamIn?: number;
  };
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  category: ProductCategory;
  categoryLabel: string;
  description: string;
  price: number;
  compareAtPrice?: number;
  images: string[];
  imageAlt: string;
  colors: string[];
  variants: ProductVariant[];
  fabric: string;
  care: string;
  origin: string;
  fit: string;
  model: string;
  tags: Array<"new" | "best-seller" | "sale" | "limited">;
  published: boolean;
  developmentOnly: boolean;
  updatedAt?: string;
}

export interface CartLine {
  productId: string;
  variantId: string;
  quantity: number;
}

export interface CustomerAddress {
  fullName: string;
  email: string;
  mobile: string;
  whatsapp: string;
  province: string;
  city: string;
  address: string;
  landmark?: string;
  postalCode?: string;
  notes?: string;
}

export type OrderStatus =
  | "Pending"
  | "WhatsApp Confirmed"
  | "Packed"
  | "Shipped"
  | "Delivered"
  | "Cancelled"
  | "Returned";

export interface OrderItemSnapshot {
  productId: string;
  variantId: string;
  name: string;
  sku: string;
  size: Size;
  color: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  image: string;
}

export interface OrderTotals {
  subtotal: number;
  productDiscount: number;
  couponDiscount: number;
  shipping: number;
  total: number;
}

export interface OrderHistoryEvent {
  from: OrderStatus | null;
  to: OrderStatus;
  at: string;
  actorUid: string;
  reason?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  customer: CustomerAddress;
  items: OrderItemSnapshot[];
  totals: OrderTotals;
  shippingZoneId: string;
  couponCode?: string;
  status: OrderStatus;
  history: OrderHistoryEvent[];
  createdAt: string;
  updatedAt: string;
  idempotencyKey: string;
  trackingNumber?: string;
  trackingUrl?: string;
  internalNotes?: string;
  restocked?: boolean;
}
