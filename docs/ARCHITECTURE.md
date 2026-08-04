# Architecture

## Runtime shape

Next.js App Router renders public catalog/content routes and client interaction surfaces. Firebase client SDK owns sign-in and the permitted user cart. Every privileged commerce action crosses a trusted route handler that verifies a Firebase ID token (and admin custom claim where required) before Firebase Admin accesses Firestore.

```mermaid
flowchart LR
  UI[Next.js storefront] --> FA[Firebase Auth]
  UI --> API[Trusted route handlers]
  UI --> FS[(Firestore allowed profile/cart access)]
  API --> ADMIN[Firebase Admin SDK]
  ADMIN --> FS
  ADMIN --> STORAGE[Firebase Storage]
  API --> EMAIL[Redacted capture / Resend adapter]
  API --> WA[WhatsApp URL after stored order]
```

## Trust boundaries

- The browser submits only identifiers, quantities, and customer-entered delivery data. It never submits authoritative prices, totals, shipping, status, inventory, or roles.
- `POST /api/checkout` requires a verified account, validates a strict schema, reloads products/inventory/campaigns/coupons/shipping, computes totals, and commits inventory/order/idempotency/coupon-redemption/cart writes transactionally.
- `GET/POST/DELETE /api/admin/store` verifies the admin claim on trusted server code, validates resource-specific schemas, mirrors variant stock to inventory records, appends audit events, and invalidates the ISR storefront after successful writes. Time-based 60-second ISR remains the recovery path; the client catalog endpoint refreshes cart-facing data.
- Order reads verify owner UID; admin reads/transitions require `admin: true` in the verified ID token.
- Status transitions are allowlisted. Cancellation restocks once; returned goods require inspection and are not automatically sellable.
- Firestore/Storage rules default deny protected writes, including direct administrator writes. Privileged mutation and media upload require a claim-checked route using Firebase Admin; administrators retain read access needed for operations.
- Local demo headers are accepted only when `NODE_ENV !== production` and no server Firebase configuration is present.

## Data model

| Collection | Ownership / access | Essential fields |
| --- | --- | --- |
| `users/{uid}` | customer allowlist fields; admin read | uid, verified email, display/profile consent timestamps |
| `products/{id}` | published public read; admin write | slug, copy, integer prices, media, variants, published |
| `inventory/{variantId}` | server/admin only | productId, SKU, stock, updatedAt |
| `categories`, `collections`, `sizeGuides` | published public read; admin write | slug/title/order/published and bounded content |
| `carts/{uid}` | owner strict schema; admin/server | item identifiers/quantities/version |
| `orders/{opaqueId}` | owner limited read; admin read; server write | order number, userId, immutable snapshots/totals/address, status/history/idempotency |
| `campaigns` | published public read; admin write | eligibility, integer pricing rule, UTC start/end, visibility |
| `coupons`, `couponRedemptions` | server/admin only | normalized code, bounds, eligibility/limits, concurrency record |
| `shippingZones` | server/admin only | matchers, fee, threshold, active/draft |
| `content` | published public read; admin write | safe predefined section configuration |
| `auditLogs`, `idempotency`, `rateLimits` | server/admin only | actor/action/timestamp or hashed key counters |

Composite indexes are declared in `firestore.indexes.json`. Order items are immutable snapshots so later product edits do not rewrite history.

## Local fallback

The ignored `.data/zebrer-demo-store.json` is a development-only order/inventory record with serialized writes, idempotency, stock decrement, and cancellation restock. `.data/zebrer-admin-demo.json` persists local admin catalog/campaign/coupon/shipping/content edits. Together they provide a credential-free end-to-end path but are deliberately blocked as a production persistence strategy.

## Privacy and logging

Server logs use event metadata only; email captures redact the recipient. Phone, address, tokens, prefilled WhatsApp content, and credentials must never enter analytics/error logs. Customer export/deletion is an authenticated admin procedure with documented accounting/order-retention exceptions.

## Accessibility and performance budgets

- WCAG 2.2 AA target: keyboard operation, visible focus, meaningful labels, error summaries, semantic regions, focus-contained native dialogs, and reduced motion.
- Target Core Web Vitals: LCP ≤2.5 s, CLS ≤0.1, INP ≤200 ms at the 75th percentile on representative Pakistani mobile conditions.
- Target mobile Lighthouse ≥90 performance/accessibility/SEO after production imagery and hosting are configured.
- Images have dimensions/responsive sizing, hero-only priority, below-fold lazy loading, and modern Next.js formats. Countdown cells use tabular/fixed layout.
