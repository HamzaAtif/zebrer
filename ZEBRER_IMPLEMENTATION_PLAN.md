# Zebrer Implementation Plan

Status: approved for autonomous implementation by the owner’s execution request. This plan records launch assumptions; unresolved production inputs are isolated behind configuration and do not block local development.

## 1. Executive summary and launch recommendation

Build Zebrer as a mobile-first Next.js App Router storefront with strict TypeScript, a small CSS-token component system, Firebase Authentication/Firestore/Storage/App Check, trusted server endpoints using Firebase Admin, and Vercel as the recommended Next.js host. Cash on Delivery is the only launch payment method. Customers may browse and build a local cart anonymously, but must authenticate and verify email before checkout. Orders are committed server-side before an explicit customer action opens WhatsApp.

The repository will run without production credentials through a clearly marked demo/emulator mode. Production launch remains gated by owner-approved catalog, policies, shipping, contact details, Firebase projects, email sender, and deployment authorization.

Recommended canonical origin: a future branded domain pointing to Vercel. Until then, use `https://zebrer.vercel.app` for the Next.js application and configure `zebrer.web.app` as a verified redirect only; do not run divergent storefronts.

## 2. Confirmed decisions, assumptions, and contradictions resolved

- Brand is **ZEBRER** with tagline **Wear Your Story**; launch market is Pakistan and currency is PKR.
- Categories are imported shirts, minimal logo shirts, drop shoulders, baggy trousers/pants, and baggy clothing; launch sizes are M, L, XL.
- COD is the sole live payment method; cards are not simulated.
- `+923261154801` is the provisional configured WhatsApp number. The reference card’s different number is not used and must be reconciled before launch.
- The supplied files are identity references, not verified production product photography or final vector assets.
- Development seed products, rates, measurements, policies, and imagery are visibly labeled or documented as provisional.
- Sales and coupons do not stack by default. Price-derived promotions win unless an owner-approved coupon is explicitly configured to stack.
- Inventory is reserved/decremented atomically at order creation. Cancellation before shipping restores stock once; returns require an admin restock decision after inspection.
- Direct client writes are limited to permitted profile/cart data. Orders, prices, inventory, promotions, coupons, shipping, roles, and status transitions are server-owned.

## 3. Reference-asset assessment and brand/design system

The logo reference uses a geometric Z monogram and wide custom-looking ZEBRER wordmark in warm metallic gold over black, with a restrained uppercase tagline. The brand board reinforces black, cream, sand, gray, olive, and navy with minimal garment branding. The business-card reference confirms the premium black/gold direction but contains unverified contact, domain, and social data and is not a factual source.

Use web-ready copies only; originals remain untouched. Extract or recreate a crisp temporary text/monogram treatment for navigation, with wordmark, stacked lockup, monogram/favicon, and light/dark monochrome variants. Never use the vertically blurred logo image as the header logo. A final designer-owned SVG master remains a launch input.

Tokens: ink `#0B0B0A`, charcoal `#151513`, concrete `#8C8A83`, bone `#F2EEE5`, bronze `#B18A55`, gold `#D0A96A`, muted olive `#62634D`, danger `#C9685B`, success `#73936E`. Gold is reserved for accents and large/type or controls with validated contrast. Display typography is heavy/wide; body/UI typography is clean and highly legible; monospace is limited to SKU/measurements. Corners are sharp to subtly rounded, borders quiet, shadows rare, motion 120–240 ms, and reduced-motion preferences remove nonessential movement.

## 4. Sitemap and user journeys

Public routes: `/`, `/shop`, `/collections/[slug]`, `/products/[slug]`, `/new-drops`, `/sale`, `/lookbook`, `/fit-guide`, `/about`, `/contact`, `/shipping-returns`, `/privacy`, `/terms`.

Commerce/account routes: `/cart`, `/checkout`, `/order/[orderId]`, `/account`, `/account/orders`, `/login`, `/signup`, `/forgot-password`.

Protected operations: `/admin` with orders, catalog, campaigns, shipping, and content sections.

Primary journeys:

1. Browse/search/filter → product → choose in-stock variant → local cart.
2. Sign up/login → verify email → deterministic local/remote cart merge → checkout.
3. COD form → trusted revalidation/calculation/transaction → receipt → explicit WhatsApp confirmation.
4. Returning customer → account/order history → owned order detail.
5. Admin login with custom claim → process order using valid transitions and audit trail.

## 5. Detailed page and component specifications

- Homepage: announcement bar, editorial hero, three primary shopping actions, category grid, honest active-campaign countdown, new/best/limited rails, asymmetric lookbook links, fit-guide callout, provisional trust strip, and configured footer/social links.
- Shop/collection/new/sale: URL-persisted query, category, size, color, availability, and price filters; sort; stable pagination; mobile filter drawer; accessible empty/error states.
- Product: gallery thumbnails and zoom, selected variant, price/savings derived from integer values, stock state, fabric/care/origin/fit, inches/cm measurements, sticky mobile add-to-cart, related and recently viewed.
- Cart: editable quantities bounded by stock, rollback on persistence failure, price-change notice, shipping-estimate link, and checkout gate.
- Authentication: email/password signup/login, verification notice/resend, reset, generic errors, optional configured Google provider.
- Checkout: verified identity, accessible error summary, Pakistani contact/address fields, server quote, idempotency key, COD disclosure, and submit state.
- Receipt: immutable item snapshot, totals, address summary, order status, email delivery state, and explicit WhatsApp button.
- Admin: compact operational navigation; truthful KPIs; searchable/filterable orders; detail/status history; printable packing slip; CSV; catalog/variant/inventory/media; campaigns/coupons; shipping; safe homepage modules.
- Shared: header, keyboard mobile navigation, footer, buttons, inputs, select, checkbox, dialog/drawer, toast/live region, skeleton, empty/error/loading components.

## 6. Functional requirements and acceptance criteria

- All requested routes render useful content with responsive layouts from 320 px through wide desktop.
- Filters/sort survive refresh through URL state; invalid values fail safely.
- Variant and quantity rules prevent adding sold-out or invalid combinations.
- Displayed totals and inventory are revalidated by trusted code at checkout.
- Authentication and verified email are required for final order creation.
- Cart survives refresh locally before login and persists by Firebase UID after login.
- Duplicate checkout attempts with the same customer/idempotency key return the original order.
- WhatsApp is available only after a stored order and only through explicit activation.
- Admin pages require authenticated `admin` custom claim in UI, API handlers, and Rules.
- Keyboard, focus visibility, error association, reduced motion, and AA color contrast are verified.

## 7. Pricing, campaigns, countdown, coupons, and money-calculation rules

Store PKR as positive integers. A sale requires `compareAtPrice > salePrice > 0`. Savings are `compareAtPrice - salePrice`; percent is `round(savings / compareAtPrice * 100)`. Required fixtures: 4400→2200 = 50%, 5000→3000 = 40%, 4300→2800 = 35%. Invalid/inverted prices are rejected.

Campaign timestamps are stored as UTC instants and shown to admins in Asia/Karachi. Active means `startsAt <= trustedNow < endsAt`; expiry is server-enforced and never visitor-reset. The client receives a server-time anchor and fixed-width countdown cells to avoid hydration drift/layout shift.

Coupons are validated server-side for normalized code, start/end, enabled state, eligible products/categories, minimum order, global/per-user usage, stacking, and transactionally recorded redemption. Default: one coupon, no stacking with product-sale campaigns.

## 8. Authentication, cart, checkout, WhatsApp, email, and order workflows

Firebase client auth handles email/password, verification, reset, and optionally Google. App Check is initialized only when configured; emulators disable enforcement locally. Sensitive endpoints use authenticated ID tokens, App Check readiness, origin checks, per-identity/IP rate-limit adapter hooks, Zod validation, and generic auth errors.

Anonymous cart is a versioned local draft. On login, items merge by variant ID: quantities add then clamp to current stock and per-order limit; invalid/deleted/sold-out variants are removed with a notice; server catalog/prices replace local values. Firestore becomes the authenticated source, while local data is cleared only after a successful merge.

Trusted checkout validates identity/verification, customer fields, cart variants, inventory, active prices/campaigns, coupon, and shipping zone. A Firestore transaction claims the idempotency record, decrements inventory, creates an opaque order ID plus human-readable `ZBR-YYYYMM-XXXXXX`, writes immutable item/totals/address snapshots and initial history, and clears the cart. Browser totals are ignored.

Pakistani numbers accept common `03…`, `3…`, and `+92…` forms and normalize to E.164. The WhatsApp builder uses the configured provisional number and URL-encodes a readable summary only after success. Documentation warns that prefilled details may appear in browser/device history.

Email uses a provider interface (`console` redacted capture locally, Resend-ready production adapter). It never uses Gmail credentials and never sends real mail without configured provider credentials and approval.

## 9. Admin experience and status-transition matrix

Statuses: Pending, WhatsApp Confirmed, Packed, Shipped, Delivered, Cancelled, Returned.

| From | Allowed next states |
| --- | --- |
| Pending | WhatsApp Confirmed, Cancelled |
| WhatsApp Confirmed | Packed, Cancelled |
| Packed | Shipped, Cancelled |
| Shipped | Delivered, Returned |
| Delivered | Returned |
| Cancelled | none |
| Returned | none |

Every change is server-validated and appends actor UID, previous/new status, timestamp, and redacted reason to history/audit. Cancelling a non-shipped order restores stock idempotently. Returned stock is not automatically sellable. Internal notes and customer PII are admin-only. CSV and packing slips escape spreadsheet/formula injection and expose only necessary fields.

## 10. Technical architecture

```mermaid
flowchart LR
  B[Next.js browser UI] --> A[Firebase Authentication]
  B --> S[Next.js trusted route handlers]
  B --> F[(Firestore: allowed profile/cart reads/writes)]
  S --> AD[Firebase Admin SDK]
  AD --> F
  AD --> ST[Firebase Storage]
  S --> E[Transactional email adapter]
  S --> W[WhatsApp URL returned after commit]
  AC[App Check + rate limit hooks] --> S
```

Next.js App Router and React Server Components deliver public pages; client components own interactions. Zod schemas are shared at trust boundaries. Firebase Admin is imported only by server-only modules. Emulator-ready adapters keep local development functional without live credentials.

## 11. Firestore/data model, indexes, security boundaries, and example shapes

Collections:

- `users/{uid}`: display profile, consent/version timestamps; owner-readable/writable allowlist only, never roles.
- `products/{id}`: slug, title, category/collection IDs, descriptions, published, media, base pricing presentation; public published reads, admin writes.
- `products/{id}/variants/{id}` or embedded bounded variants: SKU, size, color, inventory, measurements; public-safe availability reads, trusted inventory writes.
- `categories`, `collections`, `sizeGuides`: published public reads, admin writes.
- `carts/{uid}`: item variant IDs/quantities/version; owner access with strict schema, server revalidation.
- `orders/{opaqueId}`: owner UID, order number, immutable items/totals/address/contact snapshots, status, timestamps, idempotency hash; owner limited read, admin full read, server-only writes.
- `orders/{id}/history`: immutable server/admin audit events.
- `campaigns`: eligibility, prices/discount behavior, UTC bounds, published; public active-safe read, admin write.
- `coupons` and `couponRedemptions`: server/admin only.
- `shippingZones`: normalized province/city matchers, fees, threshold, active; public safe delivery presentation optional, trusted quote/admin write.
- `content/home`: predefined section config and approved social/contact values.
- `auditLogs`: server/admin only, append-only.

Required composite indexes cover published products by category/collection/createdAt/price, owner orders by createdAt, order status by createdAt, active campaigns by dates, coupon redemptions by coupon+uid, and admin order search helpers. Exact index declarations live in `firestore.indexes.json`.

## 12. Security, privacy, abuse prevention, and secrets management

Rules default deny. Public reads require published documents. Customers access only their UID-scoped profile/cart/order reads and cannot set protected fields. All order, role, inventory, pricing, coupon, shipping, and status writes use Admin SDK. Storage accepts admin media writes and published reads with type/size constraints. No secret uses a public prefix.

Logs redact tokens, message bodies, phones, emails, and addresses. Rate-limit adapters protect auth-adjacent and order/admin actions. Security headers, CSP readiness, safe external links, input size limits, formula-injection protection, and dependency checks are included.

Recommended retention: carts 90 days inactive; failed idempotency/rate records 7–30 days; customer/order records according to owner-approved legal/accounting policy; audit records 12 months minimum subject to approval. Account export/deletion is a documented admin workflow with order/legal retention exceptions. Backups are encrypted and access-controlled. Incident response covers credential rotation, App Check/rules lockdown, evidence preservation, owner notification, and restore validation.

## 13. Shipping model and editable draft rates requiring owner approval

Development-only draft zones:

| Zone | Draft fee | Example matching |
| --- | ---: | --- |
| Karachi local | Rs 200 | Karachi, Sindh |
| Major cities | Rs 280 | Lahore, Islamabad, Rawalpindi, Faisalabad, Multan, Peshawar, Quetta, Hyderabad |
| Other serviceable | Rs 350 | approved normalized city list |
| Remote/extended | Rs 500 | explicit courier-approved list |

Draft free-shipping threshold: Rs 7,500. Rates, city lists, delivery estimates, RTO costs, COD coverage, and return/exchange terms require courier/owner approval. City/province input is normalized but matched against explicit structured rules. Unknown/unsupported locations are flagged for correction or support rather than assigned a guessed fee. Server code alone returns the binding quote.

## 14. Image-production plan and reusable AI image prompts

Create a cohesive development set with dark editorial studio light, concrete/black environments, warm bronze highlights, Pakistani/South Asian male models of varied builds, realistic oversized drape, no third-party marks, no generated text/logo, and space for the verified UI wordmark. Deliver 4:5 product cards, 3:4 detail angles, 1:1 fabric close-ups, and 16:9/21:9 hero/OG crops. All generated images are metadata-labeled development assets pending approval.

Reusable prompt core: “Premium dark editorial menswear photograph for a Pakistani streetwear storefront; [garment and exact color/construction]; South Asian adult male model, [build], natural confident pose; realistic cotton texture and oversized drape; charcoal concrete studio with a single warm bronze rim light; restrained palette; no text, no logos, no watermark; accurate hands and garment seams; commercial catalog clarity.”

Shot list: hero group/street portrait; black drop-shoulder front/back/detail; sand minimal shirt front/back/detail; charcoal baggy trouser front/side/waist-fabric detail; inclusive larger-model fit image; two lookbook scenes. Replacement mapping and dimensions live in `docs/IMAGE_PRODUCTION.md`.

## 15. SEO, accessibility, performance, analytics, and observability

Provide per-route metadata, configurable canonical URL, sitemap, robots, OG/X card, Organization/Breadcrumb/Product JSON-LD with truthful integer PKR and stock. Hide unfinished admin/account utility routes from indexing.

Target WCAG 2.2 AA, complete keyboard operation, labeled controls, focus management, semantic landmarks, live validation, useful alt text, and reduced-motion support. Images have explicit sizes, responsive sources, modern formats, priority only above fold, and lazy loading below. Performance budget: mobile Lighthouse ≥90 performance/accessibility/SEO on representative local production build where tooling permits; LCP ≤2.5 s, CLS ≤0.1, INP ≤200 ms target; initial route JS and image budgets documented and measured.

Analytics and error monitoring are no-ops until consent/configuration, never receive PII, and use redacted structured events (`view_item`, `add_to_cart`, `begin_checkout`, `purchase_recorded`, `whatsapp_opened`).

## 16. Testing strategy and test matrix

- Unit: money validation/format/rounding, campaigns/timezone/countdown, shipping, phone normalization, coupons, cart merge, WhatsApp encoding, transitions.
- Component: navigation/drawer, product variant selection, forms/error summary, cart, sticky add-to-cart.
- Integration: trusted checkout totals, idempotency, transaction/inventory conflicts, campaign expiry, coupon concurrency, cancellation/restock, authorization.
- Rules emulator: anonymous/public, owner, other customer, admin, and malicious protected-field writes.
- Playwright: browse/add/signup/login merge; verified checkout/receipt/WhatsApp; order history; denied admin; admin status workflow; campaign edit preview.
- Manual/audited: responsive sizes, keyboard-only, reduced-motion, common browsers, slow-network behavior, Lighthouse baseline.

CI gates lint, type check, unit/component/integration tests, build, Rules tests where Java/emulators are available, and Playwright smoke tests.

## 17. Deployment plan, canonical-domain decision, rollback, and backups

Use separate Firebase development, staging, and production projects. Local defaults to emulators/demo adapters. Preview/staging validates Auth domains, Rules, indexes, App Check monitoring, email capture, and seed data. Vercel is recommended for Next.js; deploy only after explicit owner authorization. `zebrer.web.app` should redirect to the canonical Vercel/branded origin once verified; Firebase Auth authorized domains and cookies must match.

Before production: export Firestore, deploy Rules/indexes before code needing them, run migrations/seed intentionally, smoke test, then promote. Roll back application to the previous immutable deployment; roll back Rules from version control; restore data only from verified exports after impact review. Schedule Firestore exports and test restoration.

## 18. Phased implementation roadmap

| Phase | Deliverables | Dependencies | Tests/security | Definition of done |
| --- | --- | --- | --- | --- |
| 0 | Asset assessment, working plan, provisional config | supplied files | secret scan | references preserved; assumptions recorded |
| 1 | Next.js foundation, tokens, shared UI | Node tooling | lint/type/build/a11y primitives | shell and navigation responsive |
| 2 | Catalog, routes, seed, imagery, pricing | Phase 1 | money/components/SEO | browsing-to-cart works |
| 3 | Firebase-ready auth, cart merge/account | Firebase adapters/emulators | auth/cart/rules | verified gate and persistence work locally |
| 4 | COD checkout, shipping, order transaction, receipt, WhatsApp/email | 2–3 | checkout/idempotency/concurrency | stored order precedes confirmation |
| 5 | Admin, status, catalog/campaign/shipping tooling | 4 | claim/transition/audit tests | protected operations work |
| 6 | content, SEO, accessibility, performance | feature-complete UI | keyboard/responsive/Lighthouse | budgets and metadata verified |
| 7 | emulator security, E2E, UAT, launch docs | owner credentials/approvals for live verification | full CI/launch checklist | locally production-ready; live launch explicitly approved |
| Post-launch | reviews, wishlist, search suggestions, courier API, card payments | owner prioritization/providers | feature-specific | separately scoped |

Critical path is foundation → catalog/pricing → auth/cart → trusted order transaction → admin/security → E2E/UAT. Final catalog, policies, shipping approval, production credentials, and deployment authorization are launch blockers; Google login, TikTok, reviews, wishlist, suggestions, courier tracking, and card payment are optional.

## 19. Environment variables and third-party services checklist

Public names: `NEXT_PUBLIC_SITE_URL`, Firebase web config fields, `NEXT_PUBLIC_FIREBASE_PROJECT_ID`, `NEXT_PUBLIC_FIREBASE_APP_CHECK_SITE_KEY`, `NEXT_PUBLIC_ENABLE_GOOGLE_AUTH`, `NEXT_PUBLIC_WHATSAPP_NUMBER`, emulator flags, optional consent-aware analytics ID.

Server-only names: `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` or workload identity, `EMAIL_PROVIDER`, `RESEND_API_KEY`, `OWNER_NOTIFICATION_EMAIL`, `ORDER_FROM_EMAIL`, rate-limit provider values, monitoring DSN/token if selected. `.env.example` contains placeholders/comments, never secrets. Production secrets are entered only through authorized hosted secret interfaces.

External setup: three Firebase projects, Auth providers/authorized domains, Firestore/Storage/Rules/indexes, App Check/reCAPTCHA Enterprise, Vercel project/team, verified transactional sender domain, optional monitoring/analytics, courier-approved zone data.

## 20. Pre-launch and post-launch checklists

Pre-launch: approve logo/vector and all photography rights; replace development seed content; confirm product/SKU/inventory/measurements/material/care/import claims; approve support number/email/hours and policies; approve courier zones/rates/times/COD/RTO/returns; configure and verify Firebase, App Check, email, canonical origin, redirects, backups; rotate compromised admin credential and bootstrap claim; pass CI, Rules, E2E, accessibility, performance, security, mobile/cross-browser, and UAT; authorize deployment.

Post-launch: monitor errors, checkout drop-off and inventory mismatches without PII; verify backup/export jobs; reconcile COD statuses and returns; review App Check/rate-limit enforcement; update courier rates; perform dependency/security updates; obtain branded domain; schedule accessibility/performance regression checks.

## 21. Risks, mitigations, and deferred enhancements

- Unapproved catalog/imagery could mislead: clearly mark development data and block production seed use.
- Conflicting phone/domain references: central configuration plus launch checklist.
- COD fraud/RTO: verified email, validation, rate-limit hooks, confirmation status, later risk rules.
- Inventory concurrency: transactions and idempotent restore.
- Firebase misconfiguration: emulator tests, default-deny Rules, separate projects, staged enforcement.
- PII leakage in logs/WhatsApp history: redaction and explicit customer action/warning.
- Duplicate SEO origins: one canonical/redirect strategy.
- Deferred: cards, reviews, wishlist, search suggestions, live courier integration/tracking, TikTok, 3D, automated WhatsApp Business messaging.

## 22. Owner Inputs Required Before Implementation

Implementation may proceed with safe fallbacks; these inputs are required before production launch:

1. Canonical production URL and eventual branded domain; authorization for redirect/deployment.
2. Final public support email and confirmed WhatsApp/call number resolving the reference conflict.
3. Courier, approved cities/zones/rates/free threshold/delivery windows/COD/RTO and return/exchange policy.
4. Final catalog: SKUs, colors, stock, measurements, fabrics, care, import substantiation, images, and usage permissions.
5. Firebase dev/staging/prod project IDs/config, App Check/reCAPTCHA configuration, and Vercel team/project authorization.
6. Transactional provider, verified sender domain, owner notification address, and permission to send production email.
7. Confirmed admin email and secure one-time custom-claim bootstrap; the previously shared password must be changed and must never be provided in committed files or chat.
8. Business/legal identity, approved privacy/terms text, support hours, and return address.
9. TikTok URL if desired; launch/defer decisions for Google sign-in, coupons, reviews, wishlist, search suggestions, and courier tracking.

