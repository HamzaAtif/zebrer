# Zebrer storefront

Production-oriented, mobile-first e-commerce application for **ZEBRER — Wear Your Story**. The launch workflow is Pakistan-only, PKR, customer-account gated, and Cash on Delivery. Orders are stored on trusted server code before an explicit WhatsApp confirmation action is offered.

The repository is safe to run without production credentials. When Firebase Admin is unavailable outside production, the app enters a visibly labeled local demo: authentication/cart state stays in the browser, trusted checkout records orders in ignored `.data/` storage, and protected admin edits persist in an ignored development store. Production refuses that fallback and uses Firebase Authentication plus Firestore.

## Requirements

- Node.js 22.13 or newer
- npm
- Java 21+ only when running Firebase emulators/rules tests

## Local start

```powershell
npm install
Copy-Item .env.example .env.local
npm run dev
```

Open `http://localhost:3000`. With blank Firebase values, create/sign in to any valid-looking local demo email using at least eight password characters. The password is not stored or sent. `/admin` provides an explicit isolated demo-admin entry button; production never exposes it. The demo admin can exercise orders, products/variants/inventory/media, categories, collections, fit guides, campaigns, coupons, shipping zones, safe homepage fields, and customer lookup without live credentials.

## Firebase emulator mode

Create `.env.local` from `.env.example`, fill the public Firebase web config for a local Firebase project, set `NEXT_PUBLIC_USE_FIREBASE_EMULATORS=true`, and use a non-production project ID. In one terminal:

```powershell
npx firebase emulators:start --project zebrer-local
```

In another:

```powershell
$env:FIRESTORE_EMULATOR_HOST='127.0.0.1:8080'
$env:FIREBASE_AUTH_EMULATOR_HOST='127.0.0.1:9099'
$env:FIREBASE_PROJECT_ID='zebrer-local'
npm run dev
```

Optional development seed:

```powershell
$env:ALLOW_DEVELOPMENT_SEED='true'
$env:FIRESTORE_EMULATOR_HOST='127.0.0.1:8080'
$env:FIREBASE_PROJECT_ID='zebrer-local'
npm run seed
```

Never seed production.

## Quality commands

```powershell
npm run lint
npm run typecheck
npm test
npm run test:rules
npm run build
npm run test:e2e
```

`npm run verify` runs lint, type check, unit/component/integration tests, and the production build. Rules tests launch the Firestore emulator. Playwright uses an isolated local development server so the explicitly labeled credential-free demo flow remains available; it never enables that fallback under the production server. Playwright installs browsers separately with `npx playwright install chromium` when a machine does not already have them.

## Project map

- `app/` — routes, metadata, trusted API endpoints
- `components/` — accessible storefront/account/admin UI
- `lib/commerce/` — tested money, campaign, cart, shipping, checkout, coupon, phone, WhatsApp, and status rules
- `lib/server/` — authentication, Firebase Admin, public/admin repositories, trusted order transaction, redacted email adapter, local demo stores
- `firestore.rules`, `storage.rules`, `firestore.indexes.json` — default-deny Firebase boundaries
- `scripts/` — guarded seed and one-time admin bootstrap
- `tests/`, `e2e/` — unit, component, integration, Rules, and browser flows
- `docs/` — architecture, setup, security, operations, deployment, image production, and owner launch gates

## Production status

The application is deployment-prepared but must not be treated as live commerce until every launch blocker in [`docs/OWNER_INPUTS_REQUIRED.md`](docs/OWNER_INPUTS_REQUIRED.md) is resolved and the owner authorizes deployment. The catalog, product facts, imagery, stock, shipping, and legal copy are explicitly development data.
