import type { CartLine, Product } from "@/lib/types";

export interface CartMergeResult {
  lines: CartLine[];
  notices: string[];
}

export function mergeCarts(local: CartLine[], remote: CartLine[], catalog: Product[]): CartMergeResult {
  const quantities = new Map<string, CartLine>();
  const notices: string[] = [];
  for (const line of [...remote, ...local]) {
    if (!Number.isSafeInteger(line.quantity) || line.quantity <= 0) continue;
    const key = `${line.productId}:${line.variantId}`;
    const current = quantities.get(key);
    quantities.set(key, { ...line, quantity: (current?.quantity || 0) + line.quantity });
  }

  const lines = Array.from(quantities.values()).flatMap((line) => {
    const product = catalog.find((entry) => entry.id === line.productId && entry.published);
    const variant = product?.variants.find((entry) => entry.id === line.variantId);
    if (!product || !variant || variant.stock <= 0) {
      notices.push("An unavailable item was removed during cart merge.");
      return [];
    }
    const quantity = Math.min(line.quantity, variant.stock, 10);
    if (quantity !== line.quantity) notices.push(`${product.name} was adjusted to available stock.`);
    return [{ ...line, quantity }];
  });
  return { lines, notices };
}

