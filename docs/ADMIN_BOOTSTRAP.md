# First administrator bootstrap

There is no admin password in this repository. Any password previously shared outside the application must be treated as compromised and changed before launch.

1. The owner confirms the administrator email through a private operational channel.
2. Create that user normally in Firebase Authentication and require email verification plus a new unique password. Enable MFA when the selected Firebase plan/workflow supports it.
3. On a trusted workstation, authenticate Firebase Admin through workload identity or a short-lived/local service credential.
4. Set environment variables locally—never in a committed file:

```powershell
$env:ADMIN_EMAIL='confirmed-admin@example.com'
$env:FIREBASE_PROJECT_ID='<approved-project-id>'
npm run bootstrap:admin
```

5. The script looks up the existing user and assigns `{ admin: true, role: "admin" }`; it never creates or reads a password.
6. The administrator signs out and back in to refresh the ID token. Verify `/admin` in staging and verify a normal customer is denied.
7. Remove local credentials/variables and record the claim assignment in the private incident/audit register.

To revoke access, use a separately reviewed Admin operation to remove the custom claim, revoke refresh tokens, and verify denial. Do not rely on hiding navigation.

