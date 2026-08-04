# Master Prompt: Create the Zebrer E-commerce Implementation Plan

You are Codex 5.6 SOL acting as a senior product designer, e-commerce architect, security engineer, and full-stack technical lead. Your task is to inspect the current workspace and create a detailed, implementation-ready Markdown plan for a production-quality Pakistani menswear storefront called **Zebrer**.

Do **not** implement the website yet. Do not install dependencies, create an application scaffold, modify infrastructure, or deploy anything during this task. Your only deliverable is:

`ZEBRER_IMPLEMENTATION_PLAN.md`

The plan must be specific enough that a coding agent can implement it phase by phase without guessing. Prefer firm recommendations over lists of vague alternatives. Clearly label any information or credentials that must be supplied by the owner before implementation.

## 1. Product and brand brief

- Brand: **ZEBRER**
- Tagline: **Wear Your Story**
- Market: men's clothing, shipping within Pakistan only for the initial release
- Product focus:
  - Imported shirts
  - Minimal logo shirts
  - Imported baggy clothing
  - Drop-shoulder shirts/hoodies, including comfortable fits for larger/heavier men
  - Baggy trousers and pants
- Launch sizes: **M, L, XL**
- Desired positioning: premium but accessible, confident, youthful, urban, memorable, and trustworthy
- Desired aesthetic: dark, minimalist, editorial streetwear; modern and polished like a strong contemporary Pakistani fashion storefront, but do not copy another brand's layout, assets, wording, or identity
- Explicitly avoid a generic “AI website” appearance: no excessive gradients, glassmorphism, neon glows, random floating cards, fake 3D objects, or visual clutter
- Do not plan a 3D website for launch. Use high-quality 2D editorial photography, restrained motion, strong spacing, and fast interactions.

### Supplied brand references

Inspect these local image files and summarize how their visual language should influence the site. Do not overwrite them:

- `C:\Users\Dell\Downloads\zebrer logo.png`
- `C:\Users\Dell\Downloads\IMG-20260802-WA0005 (1).jpg`
- `C:\Users\Dell\Downloads\IMG-20260802-WA0004 (1).jpg`

Treat the current gold-on-black Z monogram, ZEBRER wordmark, and “Wear Your Story” tagline as the initial identity. The source images are references, not necessarily web-ready production assets. The plan must include:

- Preparing transparent SVG/PNG logo variants
- A horizontal wordmark, stacked lockup, monogram, favicon, and monochrome light/dark versions
- Clear-space and minimum-size rules
- A warning not to use the vertically blurred logo image directly as a site header asset
- A professional brand palette derived from black, warm gold/bronze, off-white, concrete gray, and optional muted olive
- Accessible foreground/background combinations with WCAG contrast validation
- Heavy, wide display typography paired with a clean UI/body face and restrained monospace use for measurements or product specifications

Use licensed/self-owned assets only. Do not scrape or copy Google Images. If production product photography is unavailable, include a section with a cohesive Google Flow or image-generation shot list and prompts. Generated imagery must accurately depict the garment, avoid fake logos/text, and be replaced or approved before customers rely on it for product details.

## 2. Customer experience and information architecture

Design the plan around a mobile-first, high-converting storefront with these routes or equivalent route groups:

- `/` — homepage
- `/shop`
- `/collections/[slug]`
- `/products/[slug]`
- `/new-drops`
- `/sale`
- `/lookbook`
- `/fit-guide`
- `/cart`
- `/checkout`
- `/order/[orderId]`
- `/account`
- `/account/orders`
- `/login`
- `/signup`
- `/forgot-password`
- `/about`
- `/contact`
- `/shipping-returns`
- `/privacy`
- `/terms`
- `/admin` and protected admin subroutes

The homepage plan should include:

- Full-bleed editorial hero image or optimized muted loop video with poster/fallback image
- Strong ZEBRER wordmark and “Wear Your Story” message
- Clear Shop New Drop / Shop Shirts / Shop Trousers actions
- Category blocks for Drop Shoulders, Baggy Trousers, Imported Shirts, and New Drops
- Honest limited-offer module with a countdown
- Product rails for new drops, best sellers, and limited stock
- Asymmetric but readable lookbook grid with accessible “Shop This Look” hotspots
- Fit-guide callout
- Trust strip for COD, Pakistan-wide delivery, customer support, and exchanges/returns
- Newsletter/email capture only if consent and email infrastructure are configured
- Modern footer with store links, policies, contact details, and configured social profiles

Product pages must plan for:

- Multiple model angles, motion/drape imagery, fabric close-ups, and image zoom
- Variant selection for size and color, stock availability, low-stock messaging, and sold-out behavior
- Exact garment measurements in inches and centimeters
- Fit notes such as “true to size for an oversized look” and “size down for a closer fit,” but only when accurate for that SKU
- Model height, build, and worn size when available
- Fabric composition, weight/GSM when known, care instructions, origin/import wording that can be substantiated, and delivery estimate
- Sticky mobile Add to Cart control
- Related products and recently viewed products
- Accessible accordions, keyboard controls, and helpful validation

## 3. Pricing and promotion integrity

All prices are in **PKR** and should display as `Rs 2,200` or via a consistent locale-aware formatter.

The final sale prices below are fixed launch examples:

| Product type | Compare-at price | Sale price | Calculated discount |
| --- | ---: | ---: | ---: |
| Shirt | Rs 4,400 | Rs 2,200 | exactly 50% |
| Drop shoulder | Rs 5,000 | Rs 3,000 | exactly 40% |
| Trousers | Rs 4,300 | Rs 2,800 | 34.88%, displayed as 35% if badges use whole-number rounding |

Do not display `Rs 3,500 → Rs 2,200` as 50% off: it is only 37.14% off. If Rs 3,500 is ever the real compare-at price, the UI must calculate and show 37% off (or “Save Rs 1,300”), never 50%.

The plan must require that:

- `compareAtPrice` and `salePrice` are stored as integer PKR values
- Discount percentage and savings are derived by code, never typed independently
- Validation rejects zero/negative prices and a compare-at price less than or equal to the sale price
- The admin preview shows the exact computed percentage before publishing
- Discounts above 40% for baggy items are configured intentionally per campaign, not randomly regenerated for visitors
- No fake scarcity, fake original pricing, or automatically resetting countdowns are used
- Expired promotions are removed or reverted server-side according to an explicit campaign rule

For the requested month-long promotion, use an admin-managed `startsAt` and `endsAt` timestamp. The countdown must be calculated from a trusted server time, shown in days/hours/minutes/seconds, use the **Asia/Karachi** timezone for admin entry/display, remain correct after refresh, and never restart per browser or visitor.

## 4. Authentication, accounts, carts, and security

Customers must create an account before placing an order. Browsing and adding items to a local cart may remain available before login, but checkout requires authentication.

Recommend a secure Firebase-based approach and explain the final choice in the plan:

- Email/password signup and login
- Email verification before the first completed order
- Password reset flow
- Optional Google sign-in if the owner enables it
- Bot protection using Firebase App Check with reCAPTCHA Enterprise where appropriate; distinguish this from user authentication
- Rate limiting and abuse protection on sensitive server endpoints
- Do not propose WhatsApp OTP authentication for launch unless there is a compelling requirement and the Meta cost/complexity is accepted
- Clear consent and privacy text

Cart behavior must be robust:

- Maintain a local pre-login cart
- Merge it deterministically with the authenticated Firestore cart after login
- Persist the cart by Firebase user ID across devices
- Revalidate product price, active promotion, inventory, and shipping on the server at checkout
- Prevent the client from setting totals or order status
- Handle duplicate clicks and retries idempotently
- Reserve or decrement stock using a transaction with a documented cancellation/return restock policy

Never place credentials in source code, public environment variables, the plan, or Git. The owner previously shared an admin password in conversation; treat it as compromised and require it to be changed before launch. Do not repeat it in the plan.

Admin access should use Firebase Authentication plus server-enforced role authorization, ideally Firebase custom claims. The intended admin email can be allowlisted as an initial bootstrap value only after the owner confirms it. Hiding UI elements is not authorization. Every admin read/write operation must be protected by security rules and/or trusted server code.

## 5. Checkout, COD, WhatsApp, and email

Launch payment method: **Cash on Delivery only**.

- Do not present card payment as functional.
- If a card/debit-card interest link is shown, label it honestly as “Card payments coming soon” or “Ask us on WhatsApp”; it may open support chat but must not imitate a completed card checkout.
- The COD checkout must collect and validate:
  - Full name
  - Verified account email
  - Mobile number
  - WhatsApp number, with a “same as mobile” option
  - Province/region
  - City
  - Complete delivery address
  - Nearby landmark (optional)
  - Postal code (optional where unavailable)
  - Delivery notes (optional)
- Normalize Pakistani phone numbers and use E.164 format internally.

After a valid COD order is committed to the database:

1. Generate a human-readable order number.
2. Show a success page with items, variants, quantities, subtotal, shipping, discount, total, address summary, and status.
3. Offer an **Open WhatsApp to Confirm Order** button with a URL-encoded prefilled message containing the order number, customer details, items, sizes/colors, totals, shipping, and address.
4. Open WhatsApp only from an explicit customer action so browser popup restrictions are avoided.
5. Do not use the WhatsApp message as the system of record; the database order must exist first.
6. Send customer and owner email notifications from trusted server code if email infrastructure is configured.

Use the currently supplied support number `03261154801`, normalized as `+923261154801`, as a provisional value. One supplied reference image displays a different number, so the plan must place final phone confirmation in the pre-launch checklist. Do not silently choose the number shown in the image.

For email, recommend a transactional provider such as Resend or Brevo rather than attempting to send directly from a Gmail password. Include placeholders such as `OWNER_NOTIFICATION_EMAIL`, `ORDER_FROM_EMAIL`, provider API credentials, DNS verification, and template requirements. The owner must provide/confirm the public support Gmail address before launch.

## 6. Pakistan shipping model

Shipping fees must be configurable by the admin and calculated from structured shipping zones, not free-form client code. Propose sensible **draft** launch values for owner approval, for example:

- Karachi/local zone
- Major cities
- Other serviceable cities
- Remote/extended-area zone
- Optional free shipping threshold

The plan must clearly state that courier rates vary and the final fees, serviceable areas, delivery windows, return-to-origin costs, and COD availability require confirmation with the selected courier. Include city/province normalization, unsupported-area handling, server-side fee calculation, and an admin-manageable zone/rate model. Do not promise universal delivery without validation.

## 7. Order and admin management

Plan a responsive, protected admin application under `/admin` containing:

- Dashboard KPIs without exaggerated analytics
- Orders list, search, filters, detail view, internal notes, printable packing slip, and CSV export
- The complete status workflow:
  - Pending
  - WhatsApp Confirmed
  - Packed
  - Shipped
  - Delivered
  - Cancelled
  - Returned
- A timestamped status history and actor/audit log
- Valid transition rules, cancellation/restock behavior, and optional courier tracking number/URL
- Product, category, collection, media, variants, size charts, stock, and SKU management
- Campaign management for original price, sale price, computed savings, start/end time, countdown visibility, coupons, banners, eligible products, and stock messaging
- Shipping-zone/rate settings
- Homepage section ordering and content management within safe predefined components
- Customer lookup and order history, with minimal exposure of personal data
- Role-ready authorization even if only one administrator exists at launch

Coupons must have server-side validation for active dates, usage limits, per-customer limits, minimum order, eligible products/categories, and stacking rules. Define whether product sales and coupons can stack; recommend a safe default.

## 8. Data model and backend requirements

The implementation plan must specify collections/tables, essential fields, indexes, relationships, and server ownership for at least:

- users and user profiles
- admin roles/custom claims bootstrap process
- products
- product variants and inventory
- categories and collections
- size guides
- carts and cart items
- orders and immutable order-item snapshots
- order status history
- campaigns/promotions
- coupons and coupon redemptions
- shipping zones/rates
- homepage/content configuration
- audit logs

Specify which data may be read publicly, which belongs to the signed-in customer, and which is admin/server-only. Include example Firebase Security Rules strategy and identify operations that must run through Cloud Functions or another trusted backend. Totals, discounts, shipping, inventory changes, coupon redemption, role changes, and order status transitions must never trust browser-submitted calculations.

Address privacy and retention of Pakistani customer names, phone numbers, emails, and addresses. Include deletion/export handling, log redaction, least-privilege access, backups, and an incident-response note.

## 9. Recommended technical architecture

Evaluate the existing repository before finalizing the stack. Unless the repository already establishes a suitable architecture, plan around:

- TypeScript
- Next.js with the App Router
- A maintainable component system and design tokens
- Firebase Authentication
- Cloud Firestore
- Firebase Storage
- Firebase App Check
- Firebase Admin SDK only in trusted server environments
- Firebase Cloud Functions or secure Next.js server endpoints for privileged operations
- Vercel for the main Next.js deployment

The owner has confirmed these project URLs:

- `https://zebrer.web.app`
- `https://zebrer.vercel.app`

The plan must recommend **one canonical production origin** to prevent duplicate SEO, cookie/auth confusion, and divergent deployments. Explain the redirect/canonical strategy for the other URL and preserve the marketing copy “Visit our website zebrer.web.app to order our men's clothing” only if `zebrer.web.app` is selected as the canonical customer URL. If the preferred architecture makes the Vercel origin canonical, flag the marketing copy as requiring an update or propose a verified redirect/custom-domain setup. Recommend acquiring a branded custom domain when practical.

Include separate development, staging, and production Firebase environments; emulator-based local development; environment-variable inventory; CI checks; backup/export strategy; deployment and rollback procedures; and production monitoring.

## 10. Social and contact configuration

Use these confirmed public links:

- Instagram label: **ZebrerOfficial**
- Instagram: `https://www.instagram.com/zebrerofficial/`
- Facebook: `https://www.facebook.com/profile.php?id=61593016344281`
- YouTube: `https://www.youtube.com/channel/UC7Nbjri2UuU5nx3iUKbjj0g`
- LinkedIn: `https://www.linkedin.com/in/billionaire-s-contents-311a32315/`

TikTok has no confirmed URL. Keep its field configurable in admin/settings and hide the icon when the URL is empty. Do not use `#`, an empty link, or an invented profile. External links should have accessible labels and safe new-tab behavior.

## 11. Performance, accessibility, SEO, analytics, and quality

The plan must set measurable acceptance criteria, including:

- Mobile-first responsive behavior at small through wide screens
- WCAG 2.2 AA target
- Keyboard navigation, visible focus, semantic controls, accessible dialogs, alt text, error summaries, and reduced-motion support
- Optimized responsive images, modern formats, lazy loading below the fold, hero priority rules, and video fallbacks
- Core Web Vitals targets and a Lighthouse performance budget
- No layout shift from countdowns, images, fonts, banners, or sticky cart controls
- Metadata, canonical URLs, sitemap, robots rules, Open Graph cards, and Product/Breadcrumb/Organization structured data
- Honest availability and price data in structured markup
- Search and filtering that work on mobile
- Consent-aware analytics and conversion events without exposing PII
- Error monitoring and structured, redacted server logs
- Unit tests for money/discount/shipping/countdown logic
- Firebase emulator/security-rule tests
- Integration tests for checkout, inventory, coupons, admin authorization, and status transitions
- End-to-end tests covering signup, verified login, cart persistence/merge, COD checkout, WhatsApp message generation, order emails, admin processing, cancellation, and returns
- Cross-browser and low-bandwidth QA

## 12. Required output structure

Write `ZEBRER_IMPLEMENTATION_PLAN.md` using this structure:

1. Executive summary and launch recommendation
2. Confirmed decisions, assumptions, and contradictions resolved
3. Reference-asset assessment and brand/design system
4. Sitemap and user journeys
5. Detailed page and component specifications
6. Functional requirements and acceptance criteria
7. Pricing, campaigns, countdown, coupons, and money-calculation rules
8. Authentication, cart, checkout, WhatsApp, email, and order workflows
9. Admin experience and status-transition matrix
10. Technical architecture with a concise Mermaid diagram
11. Firestore/data model, indexes, security boundaries, and example document shapes
12. Security, privacy, abuse prevention, and secrets management
13. Shipping model and editable draft rates requiring owner approval
14. Image-production plan and reusable AI image prompts
15. SEO, accessibility, performance, analytics, and observability
16. Testing strategy and test matrix
17. Deployment plan for Firebase/Vercel, canonical-domain decision, rollback, and backups
18. Phased implementation roadmap with dependencies and completion criteria
19. Environment variables and third-party services checklist, with no secret values
20. Pre-launch and post-launch checklists
21. Risks, mitigations, and deferred enhancements
22. **Owner Inputs Required Before Implementation**

The roadmap should separate at least:

- Phase 0: owner confirmations and asset preparation
- Phase 1: foundations/design system
- Phase 2: catalog/storefront
- Phase 3: authentication/cart
- Phase 4: COD checkout/order pipeline
- Phase 5: admin operations/campaigns/shipping
- Phase 6: content, SEO, accessibility, and performance
- Phase 7: security testing, UAT, deployment, and launch
- Post-launch enhancements

For every phase, include deliverables, dependencies, tests, security checks, and a concrete definition of done. Identify the critical path and distinguish launch blockers from optional enhancements.

## 13. Items Codex must ask the owner to confirm

End the plan with a concise, prioritized checklist for information still missing. At minimum include:

- Canonical production URL and eventual custom domain
- Final public support Gmail/email
- Confirmation of the WhatsApp/call number because the supplied references conflict
- Final shipping zones, fees, free-shipping threshold, courier, delivery times, COD coverage, and returns/exchange policy
- Product catalog, SKUs, colors, stock, garment measurements, fabrics, care instructions, and substantiated import claims
- Final product/model photography and permission to use each asset
- TikTok URL
- Firebase project IDs for development/staging/production
- Vercel project/team access
- Transactional email provider and verified sender domain
- Firebase/reCAPTCHA/App Check configuration
- New secure admin credentials and bootstrap process; never request the password inside a committed file
- Business/legal identity, privacy/terms text, customer-support hours, and return address
- Whether Google sign-in, coupons, reviews, wishlist, search suggestions, and courier tracking are launch features or deferred

When an API key, service credential, DNS record, account permission, or paid provider is required, explain exactly why and when it is needed, then ask the owner at that phase. Never invent a key or include a real secret in the Markdown plan.

## 14. Planning quality bar

- Be decisive, concrete, and implementation-oriented.
- Resolve contradictions explicitly rather than reproducing them.
- Keep monetary calculations mathematically correct and testable.
- Use Pakistani context and PKR formatting without inventing legal or courier guarantees.
- Design for mobile conversion without manipulative dark patterns.
- Prioritize security, accessibility, performance, maintainability, and honest commerce.
- Do not claim a feature is possible solely on the client when it requires trusted backend execution.
- Do not expose customer information in WhatsApp URLs until the customer explicitly presses the confirmation button; warn that URL content may appear in browser/device history.
- Prefer a small, reliable launch scope and place advanced features in a clearly labeled later phase.
- Do not begin implementation after writing the plan. Stop and wait for the owner to approve the plan and provide launch-blocking inputs.
