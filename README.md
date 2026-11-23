# Harvis HIS

Staff foundation for the Harvis hospital information system. One Ionic Angular app runs on the web, iOS, and Android through Capacitor.

Intended project folder on the development machine: `/Users/michaels/Documents/Harvis HIS Module`.

## Sign in

Development uses a mock hospital API, so the app runs without a backend.

1. Start the app with `npm start`.
2. Enter the hospital user id and password. **Fill user id** enters `ssh.omnath`.
3. Choose **Sign in**.

Sign-in posts the raw AES ciphertext as `text/plain` to `http://192.168.10.7:8080/GritRestfulStaging/usercontroller/provlogn`, with `user_type` `userid`, `type` `doctor`, and `flag` `web`. The mock API does not handle that call. The app keeps the doctor name, role, speciality, hospital, MR prefix, pharmacy, diagnosis centre, and the assessment, prescription, and admission permissions. It does not store the encrypted mobile number or the print styles.

After sign-in the doctor opens the patient list. Register patient creates a profile and issues an MR number (`SSH` plus six digits), then opens Assessment. An out-patient visit can continue to Write Rx, the prescription list, and a printable View Rx. Choosing in-patient requires a free bed and opens the in-patient record, where daily care, reports, and discharge are recorded. Discharge releases the bed.

The older ward-board route `/tabs/dashboard` is still available. Native builds also accept `harvis://tabs/dashboard/patients/p-1001`.

## Stack

Verified compatible versions for this foundation:

| Tool | Version |
| --- | --- |
| Node.js | 22.23.4 |
| npm | 10.9.9 |
| Ionic CLI | 7.2.1 |
| Ionic Angular | 9.0.13 |
| Angular | 22.2.6 |
| Angular CLI / build | 22.2.7 |
| TypeScript | 6.0.3 |
| RxJS | 7.8.2 |
| Capacitor | 8.6.2 |
| Zone.js | not used (zoneless) |

Ionic 9 supports Angular 18 through 22 and Capacitor 7 or newer. Angular 22 needs Node `^22.22.3`, `^24.15.0`, or `^26.0.0`, and TypeScript 6. This project stays inside that range. Angular 22 runs zoneless, so screen state is held in signals.

## Scripts

```bash
npm install
npm start
npm run build
npm run test:unit
npm run lint
```

`npm start` serves the web app on port 4210.

iOS and Android projects are created on a machine with the native toolchains:

```bash
npm run build
npx cap add ios
npx cap add android
npx cap sync
npx cap open ios
npx cap open android
```

Register the custom URL scheme `harvis` in the iOS URL types and the Android intent filter when those projects exist. Web routes already deep-link through the Angular router.

## Why this is one app

Capacitor already ships the same UI to the web, iOS, and Android. A second web app, or an Nx split into `apps/web` and `apps/mobile`, would duplicate screens and navigation. Shared code is separated by folder instead:

| Requested library | Where it lives |
| --- | --- |
| core | `src/app/core` |
| api | `src/app/core/services/api-client.service.ts` and `src/app/core/interceptors` |
| auth | `src/app/core/services/auth.service.ts`, guards, and `src/app/features/authentication` |
| models | `src/app/core/models` |
| business logic | feature `services` folders |
| shared UI | `src/app/shared` |

## How the folders work

`src/main.ts` boots the standalone app with `src/app/app.config.ts`.

`src/app/app.routes.ts` lazy-loads sign-in and the tab shell. `authGuard` protects the ward, profile, and settings. `guestGuard` keeps a signed-in person off the sign-in screen. Tab buttons live in `src/app/layouts/tabs`.

`src/environments/environment.ts` holds the development API URL, timeout, and mock switch. `environment.prod.ts` replaces it for production. `environment.model.ts` is the shared shape. Change `apiUrl` per deployment. Do not put secrets in these files.

`src/app/core/services/api-client.service.ts` is the only HTTP wrapper. Screens call feature services, and those services call `ApiClient`. Responses use `{ data: T }`.

Interceptors, in order:

- `loading.interceptor.ts` tracks in-flight API calls.
- `auth.interceptor.ts` adds the bearer token.
- `error.interceptor.ts` turns failures into `ApiException` and signs out on a 401.
- `retry.interceptor.ts` retries GET requests that failed from the network or a 502, 503, or 504.
- `timeout.interceptor.ts` applies `apiTimeoutMs`.
- `mock-api.interceptor.ts` answers the development API when `useMockApi` is true.

`token-storage.service.ts` stores the session in the iOS Keychain or Android Keystore through `@aparajita/capacitor-secure-storage`. On the web it uses `sessionStorage`. A production web deployment should move that session to an httpOnly cookie from the API.

`theme.service.ts` persists system, light, or dark in Capacitor Preferences. `network.service.ts` listens to `@capacitor/network`. `platform.service.ts` sets the native status bar and keyboard. `camera.service.ts` uses the Capacitor camera APIs (`takePhoto` and `chooseFromGallery`). `push-notification.service.ts` requests notification permission on device builds. `bluetooth.service.ts` reports that Bluetooth is not installed yet. `deep-link.service.ts` opens `harvis://` and `https://` links that point at `/tabs`.

`src/app/shared` holds the empty state, error state, offline banner, initials pipe, and autofocus directive.

`src/theme/variables.scss` is the design system: color, type, spacing, radius, shadow, breakpoints, and motion durations. `src/styles/motion.scss` holds the shared CSS animations. `src/app/motion` is the animation engine used by every screen: view transitions, GSAP, ScrollTrigger, the Web Animations API, and Lottie. `RiveDirective` is ready for a hospital `.riv` file; the keyboard-focus sample that ships with Rive's examples is not used on the sign-in screen. `capacitor.config.ts` names the native app `health.harvis.his`.

## Native plugins

Installed: App, Camera, Haptics, Keyboard, Network, Preferences, Push Notifications, Status Bar, and secure storage.

Not installed: Bluetooth. Add a Capacitor plugin inside `BluetoothService` when a device workflow needs it.

## Before a hospital deployment

- Point `environment.prod.ts` `apiUrl` at the real API.
- Keep `useMockApi` false.
- Replace the mock session with the hospital identity provider.
- Add the iOS and Android projects with the commands above.
- Add push credentials (APNs and Firebase) before enabling ward alerts on devices.
