# Deployment, rollback, and launch readiness

No live deployment, DNS, Firebase project, or email send is authorized by the repository itself.

## Canonical origin

Recommended interim canonical origin is `https://zebrer.vercel.app` because the application uses Next.js route handlers. A future branded domain should become canonical. `https://zebrer.web.app` must be a verified redirect to the canonical origin—not an independent storefront—unless the architecture is deliberately changed and revalidated. Update Firebase Auth authorized domains, App Check, canonical metadata, cookies, analytics, and CSP together.

Do not use the sentence “Visit our website zebrer.web.app…” unless the owner selects/confirms that URL as canonical or verifies its redirect behavior.

## Staged release

1. Resolve every launch blocker in `OWNER_INPUTS_REQUIRED.md` and replace development seed/data/images/policies.
2. Configure development, staging, and production Firebase projects plus Vercel environments. Enter secrets only in encrypted host interfaces.
3. Run lint, type check, unit/component/integration tests, Rules tests, production build, Playwright critical flows, keyboard/responsive checks, and Lighthouse in staging.
4. Deploy Rules/indexes/storage policies to staging, seed staging intentionally, and run UAT.
5. Export production Firestore before any rules/index/application change.
6. Deploy Rules/indexes required by the code, then deploy the Vercel immutable build. Smoke test account, checkout, coupon limits, receipt, WhatsApp link, order history, admin denial/claim, catalog/campaign/shipping writes, ISR refresh, and status transitions.
7. Enforce App Check only after monitoring proves legitimate clients pass.
8. Switch canonical/redirect/DNS only with owner authorization and a rollback window.

## Rollback

- Application: promote the prior known-good Vercel deployment.
- Rules/indexes: redeploy the reviewed previous version from source control; indexes may need additive rollback planning.
- Data: do not “undo” by ad-hoc edits. Assess impact, stop affected writes, export current evidence, then restore/test from the approved backup in staging before production.
- Secrets/incident: revoke tokens/service keys, revoke affected user sessions, tighten Rules/App Check, preserve redacted evidence, notify the owner, and document recovery.

## Email

Local `EMAIL_PROVIDER=console` records only order number, redacted recipient, and template names. Production Resend requires `RESEND_API_KEY`, verified `ORDER_FROM_EMAIL`, and `OWNER_NOTIFICATION_EMAIL`. Never use a Gmail password. Sending real messages requires owner authorization.

Review `SECURITY.md` and `npm audit --omit=dev` before release. Do not use `npm audit fix --force`; investigate supported upgrades and re-run the complete gate.

## Performance baseline

Record Lighthouse mobile results for `/`, `/shop`, one product, `/cart`, and `/checkout` using the production build and final media. Budgets/targets are in `ARCHITECTURE.md`; production imagery should be resized/compressed before final measurement.
