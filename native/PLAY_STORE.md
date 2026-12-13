# Google Play listing: Spotted In

Everything to paste into Play Console (play.google.com/console → Create app). Build and signing steps are in `ANDROID.md`.

## Create app
- **App name:** Spotted In: Places To Go
- **Default language:** English (United States)
- **App or game:** App · **Free or paid:** Free (Plus is an in-app subscription)

## Main store listing
- **App name** (30 max): `Spotted In: Places To Go`
- **Short description** (80 max): `Save spots from TikTok & Instagram to your map. Plan days and lists with friends.`
- **Full description:** the App Store description in `APP_STORE.md`, with two changes:
  - "Tap Share → Spotted In on any post" stays as is (it works the same on Android).
  - Add at the end: `Spotted In Plus: unlimited AI reads and lists. Free accounts get 15 AI reads a month and 3 lists.`
- **App icon:** `android/play-store/icon-512.png`
- **Feature graphic:** `android/play-store/feature-graphic-1024x500.png` (Cantonese: `android/play-store/zh-hk/feature-graphic-1024x500.png`)
- **Phone screenshots:** `android/play-store/phone/1-map.jpg` … `7-circles.jpg` (1080 × 1920), Cantonese in `phone/zh-hk/`.
- **Category:** Food & Drink · **Tags:** Travel & Local, Maps & Navigation
- **Contact email:** kwokshulum@gmail.com · **Website:** https://nyc-lovat.vercel.app
- **Privacy policy:** https://nyc-lovat.vercel.app/privacy.html

## App content (Policy → App content)
- **App access:** All or some functionality is restricted → give the same demo account as App Review (email and password) with the note: "Sign in on the first screen. Map tab: tap a pin. + button: paste a TikTok or Google Maps link."
- **Ads:** No ads.
- **Content rating** (IARC questionnaire): category *All other app types*. Users can interact and share content (reviews, shared lists, public maps): **Yes**. Everything else (violence, sexuality, gambling, drugs, etc.): **No**. Usually comes out Teen / PEGI 12.
- **Target audience:** 18 and over (and 13–17 if you like). Not for children under 13. Answer No to "could the app unintentionally appeal to children".
- **News app:** No. **COVID-19 tracing:** No. **Government app:** No. **Financial features:** None.
- **Health:** No.
- **Account deletion:** in-app (Your Account → Delete My Account) and on the web at https://nyc-lovat.vercel.app/support.html#delete

## Data safety
Data is encrypted in transit: **Yes**. People can ask for their data to be deleted: **Yes**. Shared with third parties: **No** (Supabase, Vercel, Anthropic, OpenAI and Google process it on our behalf, which counts as service providers, not sharing).

Collected, all **required**, all for **App functionality** and **Account management** only, never for ads or analytics:
| Category | Type | Why |
|---|---|---|
| Personal info | Name | Shown on shared lists and reviews |
| Personal info | Email address | Sign-in |
| Personal info | User IDs | The account behind your data |
| Location | Approximate and precise location | Home spot (optional), distances and Nearby Nudges, only while the app is open |
| Photos and videos | Photos | Spot, list and review photos; frames read when adding from a video |
| Audio | Voice or sound recordings | Speech-to-text when adding from a video (the video's sound, not your microphone) |
| App activity | Other user-generated content | Saved places, notes, lists, reviews, public map |
| Financial info | Purchase history | Whether you have Plus (through Google Play and RevenueCat) |
| Device or other IDs | Device or other IDs | The notification token for list notifications |

## Before production: the closed test
New personal Play developer accounts must run a **closed test with at least 12 testers for 14 days in a row** before they can apply for production. Create a Google Group or an email list of friends, add it under **Testing → Closed testing**, upload the build there and ask everyone to opt in from the link and keep the app installed. After 14 days, apply for production access from the Dashboard.
