# Duewise

A React and Firebase payment reminder app. Track unpaid and completed bills, search by name or notes, filter by calendar date, and optionally receive a daily browser reminder. Amounts are optional and stored in minor currency units.

## Local development

Use Node 24.12 or newer for the web tooling. The deployed Cloud Function targets Node 22. Install dependencies with `npm ci` and `npm ci --prefix functions`. Run `npm run dev` and choose **Try demo** to explore sample payments. Demo changes stay in memory and reset when you leave or reload. The demo never writes to Firestore.

For local accounts, use Firebase CLI 16 and Java 21 or later. Start both emulators in one terminal.

```sh
firebase emulators:start --project demo-duewise --only auth,firestore
```

Run the following in another terminal. Use test credentials only.

```sh
VITE_FIREBASE_PROJECT_ID=demo-duewise \
VITE_FIREBASE_APIKEY=local-test-key \
VITE_FIREBASE_AUTH_DOMAIN=demo-duewise.firebaseapp.com \
VITE_FIREBASE_APP_ID=local npm run dev
```

The emulator connection requires both a development build and the exact demo project ID. Stop the emulators before running the test suite, which starts fresh instances and clears test data.

```sh
npm run lint
npm run build
npm test
npm run test:firebase
npm audit
npm audit --prefix functions
```

## Production rollout

The previous rules granted public read and write access across Firestore. Check the active rules in the intended project immediately. If those rules were deployed, review available access logs and backups for unauthorized activity. Treat old profile fields, ownership references, payments and notification tokens as untrusted.

1. Confirm the project ID independently. Deploy the restrictive rules and composite index with `firebase deploy --project PROJECT_ID --only firestore:rules,firestore:indexes`. This blocks all client access to the old collections. Plan for older clients to stop working. Check for any other apps using this database before rollout.
2. Review any existing data under `accounts` and `reminders` before enabling clients or the scheduler. Restore only independently verified payment mappings as described below. Keep an access-controlled backup. Old push subscriptions should be re-established through the new opt-in screen.
3. Enable Email/Password and Google authentication, email enumeration protection, the password policy and the appropriate authorized domains in Firebase Authentication. Copy the names in `.env-example` to the build environment or an ignored `.env.local`. Supply the Web app configuration and, for push, the sender ID and public Web Push VAPID key. Never put service account files or private keys in the web build or repository.
4. Wait for the payments index to become ready. Deploy the function with `firebase deploy --project PROJECT_ID --only functions:sendPaymentReminder`. Deploy the Vite `dist` build over HTTPS with the rewrites and response headers in `vercel.json`. Add your exact auth origin to the policy if using a custom Firebase auth domain. Test Google sign-in, password reset delivery and background push on the target origin.

The app scopes payments to `accounts/{uid}/payments/{paymentId}` and allows a single opted-in browser per account at `reminders/{uid}`. The scheduler checks the local calendar date in the browser timezone saved at opt-in. A date is represented by UTC midnight and displayed as a calendar date. Reminders contain no payment details. Sign-out attempts to revoke that browser’s token. Use **Daily reminders → Turn off** to remove an account’s subscription explicitly.

## Legacy import

The previous client used random profile IDs and a string such as `/users/PROFILE_ID` on each document in `payment`. The new client cannot infer ownership safely from these previously public fields. Original documents remain untouched. Use a trusted administrative environment with Application Default Credentials, and independently verify each mapping using a trusted source before importing. Keep the JSON manifest outside the repository.

```json
[
  { "uid": "VERIFIED_AUTH_UID", "profileId": "OLD_USERS_DOCUMENT_ID", "paymentId": "OLD_PAYMENT_DOCUMENT_ID" }
]
```

Run the dry run first. The second command writes only after validation and requires the explicit apply flag.

```sh
node functions/migrate.js PROJECT_ID /secure/path/mappings.json
node functions/migrate.js PROJECT_ID /secure/path/mappings.json --apply
```

Use batches of at most 400 new records. The importer checks the Auth account, legacy references and payment shape. Malformed, deleted, duplicated or mismatched entries stop the batch. Existing destinations are skipped. No email addresses, device tokens or arbitrary fields are copied.

## Duewise mobile beta

Read the [build and validation guide](docs/mobile.md) for the Android and iOS projects. The [standalone concept](docs/Duewise-mobile-plan.html) includes the original interactive payday example.

To try the same example in the app, open Demo → Plan → Try a scenario. Delay Sara’s rent share by seven days. The internet bill leaves PKR 5,000 available against a PKR 8,000 reserve, even though cash recovers to PKR 45,000 by payday. Choose Reset to return to the conservative forecast.
