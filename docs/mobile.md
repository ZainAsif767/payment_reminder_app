# Duewise mobile beta

Use Node 24 and JDK 21. Install the Android SDK for API 37 and Xcode with a compatible iOS simulator. Use npm ci, then npm run mobile:demo for an offline sample session. It starts in Demo, with no Firebase credentials or live writes. Exit demo to preview the sign-in screen.

For staging, set the existing Firebase web environment variables in .env.mobile.local, set VITE_PUBLIC_URL to the HTTPS web client for that same Firebase project, and run npm run mobile:sync. Use only a project with the matching rules. This bundles local assets, including the JavaScript Firebase client.

- Android builds with cd android && ./gradlew :app:assembleDebug
- Open ios/App/App.xcodeproj and select the App scheme and an iPhone simulator.
- Use a team-owned signing identity and check the bundle identifiers before distributing. Keep provisioning files, keystores and passwords out of git.

The web client remains independently deployable. Use npm run build after mobile builds to restore the web output in dist.

## Private review widget

For a signed iOS build provision App and DuewiseWidget with the same App Group, group.com.zainasif.duewise. Test both warm and cold launches via the widget. A tap resolves the first open deadline inside the current session. Android and iOS persist a count, generic action and update time. The next refresh hides counts older than 24 hours. There are no bill IDs, amounts or names in widget storage.

## Provider setup for a signed staging build

Register com.zainasif.duewise with the same Firebase project as the web client on both platforms. Add the Android signing certificate fingerprints in Firebase and enable the desired Auth providers.

- Android uses Credential Manager. Set VITE_GOOGLE_WEB_CLIENT_ID to the server OAuth client ID in .env.mobile.local.
- For iOS set VITE_GOOGLE_IOS_CLIENT_ID to the iOS OAuth client ID as well. Set DUEWISE_GOOGLE_SCHEME in Xcode to that client ID with the dot-separated components reversed. Enable Sign in with Apple on the App ID and in Firebase Auth and set VITE_APPLE_SIGN_IN=true. The iOS Google button requires Apple sign-in enabled as well.
- Run npm run mobile:sync, then build. Use test accounts to verify the Firebase UID matches the web session. Test provider cancellation, Apple private relay addresses and revocation before submission. Never put a client secret or private signing key in a VITE variable.
