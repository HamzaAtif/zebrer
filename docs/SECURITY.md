# Security operations

## Trust boundaries

- Firebase ID tokens are verified on trusted server code. Administrator routes additionally require the server-issued `admin` custom claim.
- Firestore and Storage Rules deny all privileged browser writes, including direct admin writes. Products, inventory, campaigns, coupons, shipping, content, order status, and media mutate only through claim-checked Firebase Admin routes.
- Checkout ignores browser prices/totals and transactionally revalidates product publication, variants, inventory, active campaign pricing, coupon limits, structured shipping, idempotency, and redemption counters.
- Production credential-free fallbacks are disabled. Secrets belong only in encrypted host configuration or workload identity.

## Dependency review

On 2026-08-04 the Next.js runtime was upgraded to 16.3.0 to clear the high-severity advisories reported against 16.2.6. `npm audit --omit=dev` reports no high-severity production finding. It still reports a moderate `uuid <11.1.1` advisory through Firebase Admin’s optional Google Cloud Storage chain. The affected buffer-writing v3/v5/v6 API is not called by this application; forcing npm’s suggested Firebase Admin downgrade would be a breaking and less secure change. Track the upstream Firebase/Google Storage update and upgrade when their supported dependency range resolves it.

Run before every release:

```powershell
npm audit --omit=dev
npm run verify
npm run test:rules
npm run test:e2e
```

## Incident response

If a credential, admin session, or customer-data boundary may be compromised: pause affected writes; revoke service/API keys and Firebase refresh tokens; restrict Rules/App Check; preserve only redacted evidence; notify the owner; assess orders/inventory/coupon counters; restore only from a verified encrypted export tested in staging; and document the corrective release. Never place tokens, phone/address payloads, or WhatsApp message bodies in issue trackers or logs.
