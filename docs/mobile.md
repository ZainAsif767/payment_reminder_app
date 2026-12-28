# Duewise mobile beta

Use Node 24 and JDK 21. Install the Android SDK for API 37 and Xcode with a compatible iOS simulator. Use npm ci, then npm run mobile:demo for an offline sample session. It starts in Demo, with no Firebase credentials or live writes. Exit demo to preview the sign-in screen.

For staging, set the existing Firebase web environment variables in .env.mobile.local, set VITE_PUBLIC_URL to the HTTPS web client for that same Firebase project, and run npm run mobile:sync. Use only a project with the matching rules. This bundles local assets, including the JavaScript Firebase client.

- Android builds with cd android && ./gradlew :app:assembleDebug
- Open ios/App/App.xcodeproj and select the App scheme and an iPhone simulator.
- Use a team-owned signing identity and check the bundle identifiers before distributing. Keep provisioning files, keystores and passwords out of git.

The web client remains independently deployable. Use npm run build after mobile builds to restore the web output in dist.

## iOS workspace navigation

Build with the iOS 26 SDK or newer. On iOS 26 and later, check that Today, Plan, People and Calendar appear in a single native Liquid Glass tab bar. Open the payday plan from Today and verify that Plan becomes selected. Scroll to the last action, open a dialog, dismiss it and leave the demo. The bar should hide for dialogs, the software keyboard and signed-out screens. Reenter the demo and check all four tabs again.

Older iOS versions, Android and browsers use the existing HTML navigation. Test those layouts with the same four destinations.

## Private review widget

For a signed iOS build provision App and DuewiseWidget with the same App Group, group.com.zainasif.duewise. Test both warm and cold launches via the widget. A tap resolves the first open deadline inside the current session. Android and iOS persist a count, generic action and update time. The next refresh hides counts older than 24 hours. There are no bill IDs, amounts or names in widget storage.

## Provider setup for a signed staging build

Register com.zainasif.duewise with the same Firebase project as the web client on both platforms. Add the Android signing certificate fingerprints in Firebase and enable the desired Auth providers.

- Android uses Credential Manager. Set VITE_GOOGLE_WEB_CLIENT_ID to the server OAuth client ID in .env.mobile.local.
  For the private beta, register `com.zainasif.duewise.beta` with the beta key's SHA-1 and SHA-256 fingerprints. Check that the Android OAuth client matches that package and SHA-1, and the web OAuth client matches the Google provider in Firebase. Use only the public web client ID in the app.
  Run `npm run mobile:android-beta`, then `cd android && ./gradlew -PduewiseBetaBuild=2 :app:assembleRelease`. Increment the build number for each update. Sign the release APK with the same private beta key and verify with apksigner. Install over the previous beta, check the Google account chooser and cancellation, and complete sign-in with a test account.
- For iOS set VITE_GOOGLE_IOS_CLIENT_ID to the iOS OAuth client ID as well. Set DUEWISE_GOOGLE_SCHEME in Xcode to that client ID with the dot-separated components reversed. Enable Sign in with Apple on the App ID and in Firebase Auth and set VITE_APPLE_SIGN_IN=true. The iOS Google button requires Apple sign-in enabled as well.
- Run npm run mobile:sync, then build. Use test accounts to verify the Firebase UID matches the web session. Test provider cancellation, Apple private relay addresses and revocation before submission. Never put a client secret or private signing key in a VITE variable.

## Local verification and rollout

Run npm test, npm run lint, npm run build and npm run test:firebase. The Firebase CLI and a current JDK must be on PATH. Run npx playwright install chromium once and then npm run test:pilot. To use an existing Chrome installation, set PLAYWRIGHT_CHANNEL=chrome. The pilot starts a dedicated local server, seeds synthetic data in demo-duewise and deletes only the temporary user. Keep ports 5241, 8080 and 9099 free.

Merge the feature branches in ascending PR order using merge commits to preserve ancestry. Keep releases on staging until the final combined client and rules are ready. The legacy client cannot display incoming payments and does not understand new optional fields. Avoid a mixed-client release. No re-import is needed for existing one-off payments.

Before distribution:

- Verify native credentials on a physical iPhone and Android phone with two different test accounts. Confirm provider cancellation, recovery, sign-out, revocation and cross-device edits.
- Exercise notifications with denied permissions, DST and timezone changes. Check removal after settling a bill, switching accounts and signing out. Confirm widgets show generic text only.
- Verify privacy disclosures and deletion of active data on staging, set the support contact and review the separate legacy archive. Deletion is paged and retriable. Close other writing clients first. Deleting an account does not remove an invitation created independently by someone else.
- Check VoiceOver, TalkBack, keyboard navigation, large type and device orientation on each store build.
- Sign and distribute internally before submitting to the stores. The offline demo build is for evaluation only.

## Sharing a screenshot from Photos

Register the iOS BillShare extension as com.zainasif.duewise.share and provision it with the same App Group as Duewise. Share one image to Duewise, then open the app within five minutes. Vision reads text locally in the extension. The handoff uses a protected cache file with text only. Duewise deletes it when read, discarded or next checked after expiry.

On Android share a PNG, JPEG or WebP with read permission. The app keeps a temporary content URI in memory. It reads that image only after Review is selected. The image picker is also available in Add payment on all platforms. Verify sharing, decline, expiry, and duplicate review on a physical device before distribution.

After archiving the simulator App.app as a ZIP and building the Android APK, run the following on a machine with unzip installed.

```sh
node tests/mobile-packages.mjs dist-mobile/Duewise-Android-demo.apk dist-mobile/Duewise-iOS-Simulator.zip
```

This checks both app extensions and the identical bundled web entry point. It also checks that the Android packager expanded the language model and iOS kept the gzip file. The scanner selects the path appropriate for each build.
