import type { CartLine, Product, ProductVariant } from "@/lib/types";

export const maxCartQuantity = 10;

export interface ResolvedCartLine {
  line: CartLine;
  product: Product;
  variant: ProductVariant;
}

/** Pairs cart lines with their catalog product and variant, dropping lines the catalog no longer has. */
export function resolveCartLines(lines: CartLine[], catalog: Product[]): ResolvedCartLine[] {
  return lines.flatMap((line) => {
    const product = catalog.find((entry) => entry.id === line.productId);
    const variant = product?.variants.find((entry) => entry.id === line.variantId);
    return product && variant ? [{ line, product, variant }] : [];
  });
}

export function cartSubtotal(items: ResolvedCartLine[]) {
  return items.reduce((sum, { line, product }) => sum + product.price * line.quantity, 0);
}

export function selectableQuantity(stock: number) {
  return Math.max(1, Math.min(stock, maxCartQuantity));
}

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
    const quantity = Math.min(line.quantity, variant.stock, maxCartQuantity);
    if (quantity !== line.quantity) notices.push(`${product.name} was adjusted to available stock.`);
    return [{ ...line, quantity }];
  });
  return { lines, notices };
}

