# Spotted In for Android

The Android app is the same website wrapped with Capacitor 8, exactly like the iPhone app. `npm run sync:android` copies the website into `www/` and then into the Android Studio project in `android/`. The `/api` functions stay on Vercel.

- **Package name:** `com.kotiskwok.nyclist` (same as the iPhone bundle ID; it can never change once the app is on Google Play)
- **Share → Spotted In:** Android's share sheet sends the link to the app (`MainActivity` → `AppGroupPlugin.java` → `takeLinks`), and the app opens Add A Spot with it. Unlike the iPhone there is no separate share extension, so the app opens when you share.
- **Links:** `nyclist://add?url=<link>` and `nyclist://join?code=<code>` open the app, like on iPhone.
- **Back button:** closes the open sheet, then returns to the map, then leaves the app (`backPressed()` in `src/logic.js`).
- **Spotted In Plus:** Google Play Billing through RevenueCat. Public key `revenueCatAndroid` in `config.js`.
- **List notifications:** Firebase Cloud Messaging. Needs `android/app/google-services.json` in the build and `FCM_SERVICE_ACCOUNT` in Vercel. Without them the app works and simply sends no Android notifications.
- Portrait only, Android 7.0 (API 24) and newer, targets API 36.

## Build it on the Mac

You need [Android Studio](https://developer.android.com/studio) (it brings the Android SDK and Java) and Node 22 or newer.

```bash
cd SpottedIn/native
git pull
npm install
npm run sync:android   # copy the website in and update the Android project
npm run open:android   # opens Android Studio
```

In Android Studio, wait for the Gradle sync to finish (bottom status bar), plug in an Android phone with USB debugging on (or pick an emulator from Device Manager) and press ▶ Run.

**After every web change:** `npm run sync:android`, and bump `versionCode` in `android/app/build.gradle` before the next upload.

## Make the upload key (once)

Google Play signs the app for people; you sign each upload with your own upload key. Make it once and keep it safe (a password manager plus a backup). If you lose it, Google can reset it, but it takes a few days.

```bash
cd SpottedIn/native/android
keytool -genkeypair -v -keystore spottedin-upload.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000
cp keystore.properties.example keystore.properties   # then fill in the two passwords
```

`keytool` comes with Android Studio's Java. If the Terminal can't find it, use `"/Applications/Android Studio.app/Contents/jbr/Contents/Home/bin/keytool"`. The `.jks` file and `keystore.properties` are in `.gitignore` and never go to GitHub.

## Build the upload file

```bash
cd SpottedIn/native
npm run bundle:android
```

The file to upload is `android/app/build/outputs/bundle/release/app-release.aab`. (Or in Android Studio: **Build → Generate Signed App Bundle or APK → Android App Bundle**.)

## Or build it on GitHub (no Android Studio)

GitHub → **Actions → Build Android app → Run workflow** builds the signed `.aab` and attaches it to the run (scroll to **Artifacts**). Pull requests that touch the app get a test build automatically, which checks that it still compiles. The signed build needs these repository secrets (GitHub → Settings → Secrets and variables → Actions):

- `ANDROID_KEYSTORE_BASE64`: run `base64 -i spottedin-upload.jks | pbcopy` and paste.
- `ANDROID_KEYSTORE_PASSWORD` and `ANDROID_KEY_PASSWORD`: the passwords you picked for the upload key.
- `GOOGLE_SERVICES_JSON` (optional): the contents of `google-services.json`, if you didn't commit it.

The run sets `versionCode` to the run number, so every upload is higher than the last.

## Notifications (Firebase)

1. [console.firebase.google.com](https://console.firebase.google.com) → **Add project** (call it Spotted In; Analytics can be off).
2. **Add app → Android**, package name `com.kotiskwok.nyclist`. Download `google-services.json` and put it in `native/android/app/`. It isn't secret, so it's fine to commit.
3. Firebase → ⚙ **Project settings → Service accounts → Generate new private key**. Paste the whole JSON file into Vercel as `FCM_SERVICE_ACCOUNT` (Production and Preview), then redeploy. That one is secret.

## Spotted In Plus on Google Play

1. Play Console → the app → **Monetize → Products → Subscriptions → Create subscription**. Make two, with the same IDs as the App Store ones (for example `plus_monthly` and `plus_yearly`):
   - **Monthly:** a base plan that auto-renews every month, $3.99.
   - **Yearly:** a base plan that auto-renews every year, $29.99, with an offer for a **7-day free trial** (eligibility: new customers).
   Google only lets you create subscriptions after you've uploaded a build with Billing in it (any track, even Internal testing), so upload one first.
2. RevenueCat → the project → **Apps → + New → Google Play Store**, package `com.kotiskwok.nyclist`. It walks you through a Google Cloud service account so RevenueCat can check purchases (it can take up to a day before Google accepts it).
3. RevenueCat → **Products**: import the two Play subscriptions and attach both to the **plus** entitlement. Add them to the same **current** offering as the Apple ones (monthly package and annual package).
4. RevenueCat → **API keys** → the Google Play public key (`goog_…`) → paste into `revenueCatAndroid` in `config.js` and push.
5. Test with a license tester: Play Console → **Settings → License testing**, add your Gmail. Test purchases on that account are free and renew every few minutes.

## Listing, data safety and review

Everything to paste into Play Console is in `PLAY_STORE.md`. Listing art: `android/play-store/`.
