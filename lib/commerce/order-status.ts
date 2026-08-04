import type { OrderStatus } from "@/lib/types";

export const orderTransitions: Record<OrderStatus, OrderStatus[]> = {
  Pending: ["WhatsApp Confirmed", "Cancelled"],
  "WhatsApp Confirmed": ["Packed", "Cancelled"],
  Packed: ["Shipped", "Cancelled"],
  Shipped: ["Delivered", "Returned"],
  Delivered: ["Returned"],
  Cancelled: [],
  Returned: [],
};

export function canTransitionOrder(from: OrderStatus, to: OrderStatus) {
  return orderTransitions[from].includes(to);
}

export function assertOrderTransition(from: OrderStatus, to: OrderStatus) {
  if (!canTransitionOrder(from, to)) throw new Error(`Cannot move order from ${from} to ${to}`);
}

