# Firebase setup

Use separate Firebase projects for development, staging, and production. Never reuse production data for local testing.

## Console configuration

1. Create/confirm the three projects and billing/retention ownership.
2. Enable Email/Password Authentication and email verification. Enable Google only after owner approval; add every real canonical/preview domain to authorized domains.
3. Create Firestore in the selected Pakistan-appropriate/owner-approved region. Region cannot be casually changed later.
4. Enable Storage for approved product media.
5. Create a web app and place only public web values in the `NEXT_PUBLIC_FIREBASE_*` environment names.
6. Configure App Check with reCAPTCHA Enterprise. Start in monitoring, validate legitimate traffic, then enforce for Firestore/Storage and protected services. Emulator mode does not enforce App Check.
7. Deploy and review `firestore.rules`, `storage.rules`, and `firestore.indexes.json` in staging before production.

## Server credentials

Prefer hosting workload identity. For local/emergency service-account use, place `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, and multiline `FIREBASE_PRIVATE_KEY` only in a local ignored file or the host’s encrypted secret interface. Never prefix them with `NEXT_PUBLIC_`, paste them into chat, or commit them.

## Deployment commands (owner-authorized environments only)

```powershell
npx firebase deploy --only firestore:rules,firestore:indexes,storage --project <approved-project-id>
```

Review the selected project printed by the CLI before confirming. Rules deployment is separate from Vercel application deployment.

## Emulator verification

`npm run test:rules` starts a disposable Firestore emulator and verifies published/draft reads, owner/other-owner order isolation, customer protected-write denial, role denial, and admin catalog access. The application emulator steps are in the main README.

## Backups and retention

Configure scheduled Firestore exports to a restricted, versioned bucket in the same governance boundary. Test restoration in staging at least quarterly. Document retention and deletion exceptions for orders, audit logs, and customer requests before production.

