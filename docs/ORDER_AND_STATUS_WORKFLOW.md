# Order and status workflow

## Customer order creation

1. Customer signs in and verifies email.
2. Checkout collects Pakistani contact/address fields and generates an idempotency key.
3. The trusted endpoint verifies the token and strict schema. Account email must match the verified token.
4. Trusted code reloads published products/variants, current integer prices, inventory, campaign/coupon rules, and structured shipping zone.
5. A transaction claims the idempotency record, decrements inventory, creates an opaque order document with immutable item/totals/address snapshots and initial history, and clears the remote cart.
6. The receipt loads from the stored order. Only then can a customer explicitly open the URL-encoded WhatsApp confirmation.
7. Customer/owner email uses a redacted local capture or configured trusted provider. Email failure does not erase a committed order.

## Status transitions

| From | Allowed next states |
| --- | --- |
| Pending | WhatsApp Confirmed, Cancelled |
| WhatsApp Confirmed | Packed, Cancelled |
| Packed | Shipped, Cancelled |
| Shipped | Delivered, Returned |
| Delivered | Returned |
| Cancelled | none |
| Returned | none |

Each transition records previous/new state, UTC timestamp, actor UID, and optional redacted reason. Tracking number/URL and internal notes are admin-only. Cancelling before shipment restores stock exactly once. A return does not restore sellable stock automatically; inspection is required.

Coupons are normalized and loaded by trusted code inside the same Firestore transaction. Dates, eligible products, minimum subtotal, total/per-customer limits, and stacking are revalidated before a redemption counter is incremented. The default is no stacking with sale pricing.

## Packing slip and CSV

The protected admin page provides a print view and CSV export. CSV cells beginning with spreadsheet formula characters are prefixed to prevent formula injection. Exports and printouts contain personal data and must be stored/transmitted only through approved operational channels, then deleted according to retention policy.

## WhatsApp warning

The message includes the stored order number, customer, items/variants/quantities, totals, shipping, and delivery address. It opens from a customer click and is not the system of record. Prefilled details may appear in browser/device history.
