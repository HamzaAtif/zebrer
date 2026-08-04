import { developmentFreeShippingThreshold } from "@/lib/commerce/shipping";
import { formatPkr } from "@/lib/commerce/money";

export function CartQuantity({ label, value, max, onChange }: { label: string; value: number; max: number; onChange: (quantity: number) => void }) {
  return <div className="quantity-control" aria-label={`Quantity for ${label}`}>
    <button type="button" onClick={() => onChange(value - 1)} disabled={value <= 1} aria-label={`Decrease quantity for ${label}`}>−</button>
    <output aria-live="polite" aria-label={`${value} items`}>{value}</output>
    <button type="button" onClick={() => onChange(value + 1)} disabled={value >= max} aria-label={`Increase quantity for ${label}`}>+</button>
  </div>;
}

export function ShippingProgress({ subtotal }: { subtotal: number }) {
  const remaining = Math.max(0, developmentFreeShippingThreshold - subtotal);
  const progress = Math.min(100, (subtotal / developmentFreeShippingThreshold) * 100);
  return <div className="shipping-progress">
    <p>{remaining > 0 ? <>Add <strong>{formatPkr(remaining)}</strong> more to reach the draft free-shipping threshold.</> : <><strong>Draft free-shipping threshold reached.</strong> Final rate is confirmed at checkout.</>}</p>
    <div className="shipping-progress-track" aria-hidden="true"><span style={{ width: `${progress}%` }} /></div>
  </div>;
}
