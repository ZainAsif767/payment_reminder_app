# Duewise mobile beta

Use Node 24 and JDK 21. Install the Android SDK for API 37 and Xcode with a compatible iOS simulator. Use npm ci, then npm run mobile:demo for an offline sample session. It starts in Demo, with no Firebase credentials or live writes. Exit demo to preview the sign-in screen.

For staging, set the existing Firebase web environment variables in .env.mobile.local, set VITE_PUBLIC_URL to the HTTPS web client for that same Firebase project, and run npm run mobile:sync. Use only a project with the matching rules. This bundles local assets, including the JavaScript Firebase client.

- Android builds with cd android && ./gradlew :app:assembleDebug
- Open ios/App/App.xcodeproj and select the App scheme and an iPhone simulator.
- Use a team-owned signing identity and check the bundle identifiers before distributing. Keep provisioning files, keystores and passwords out of git.

The web client remains independently deployable. Use npm run build after mobile builds to restore the web output in dist.
