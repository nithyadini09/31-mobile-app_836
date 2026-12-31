# Android Build & Expo Go Guide – HomeSafe Checklist

## 1. Expo Go Preview (Development)
1. Start the Expo development server:
   ```bash
   npx expo start
   ```
2. Install **Expo Go** on your Android phone from the Google Play Store.
3. Ensure your phone and PC are on the same Wi-Fi network (or use `npx expo start --tunnel`).
4. Scan the QR code shown in the terminal using Expo Go.

### Expo Go Limitations
- Background/scheduled local notifications and certain native Android permissions behave best in an **EAS Development Build** or **Preview APK** rather than Expo Go.

## 2. EAS Cloud Android APK Build
`eas.json` is configured with `development`, `preview` (APK), and `production` (AAB) profiles.

1. Log in to your Expo account:
   ```bash
   npx eas-cli login
   ```
2. Build the standalone Android APK:
   ```bash
   npx eas-cli build -p android --profile preview
   ```
3. Once the cloud build completes, EAS will provide a direct `.apk` download link and QR code for Android installation.
