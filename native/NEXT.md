# Spotted In Next (Island Line preview)

This branch (`claude/island-line`) carries the round 3 redesign, Island Line. It is set up as a **separate
iPhone app**, so you can install it next to the App Store version and use both:

| | App Store app | This branch |
|---|---|---|
| Name on the home screen | Spotted In | Spotted In Next |
| Bundle ID | `com.kotiskwok.nyclist` | `com.kotiskwok.nyclist.next` |
| Share extension | `…nyclist.share` | `…nyclist.next.share` |
| Notification extension | `…nyclist.notify` | `…nyclist.next.notify` |
| App group | `group.com.kotiskwok.nyclist` | `group.com.kotiskwok.nyclist.next` |
| URL scheme | `nyclist://` | `nyclistnext://` |
| Version | 1.1.1 (41) | 1.2.0 (1) |

Both apps talk to the same server and database, so you sign in with the same account and see the same
spots, lists and friends.

## Put it on your iPhone with TestFlight

1. In App Store Connect: **Apps → + → New App**. Platform iOS, name **Spotted In Next**, bundle ID
   `com.kotiskwok.nyclist.next` (register it first under Certificates, Identifiers & Profiles if it isn't
   listed; Xcode can also do this in step 3). SKU: anything, e.g. `spottedin-next`.
2. On the Mac:
   ```bash
   git fetch origin && git checkout claude/island-line
   cd native && npm install && npm run sync && npm run open
   ```
3. In Xcode → **App** → **Signing & Capabilities**, for the **App**, **ShareExtension** and
   **NotificationService** targets: tick **Automatically manage signing** and pick your Team. Xcode registers
   the three `.next` IDs and the `group.com.kotiskwok.nyclist.next` app group.
4. **Any iOS Device (arm64)** → **Product → Archive** → **Distribute App → App Store Connect → Upload**.
5. In App Store Connect → Spotted In Next → **TestFlight**, add yourself as an internal tester and install it
   from the TestFlight app.

## Things that behave differently in the Next app
- **Push notifications** go to the App Store app only: the server sends them with the topic in `APNS_TOPIC`
  (`com.kotiskwok.nyclist`). Everything else works.
- **Links** like `spottedinapp.com/?join=…` still open the App Store app if both are installed.

## Before merging into main
Undo the "Next" identity so the real app keeps its IDs: `native/capacitor.config.json`, `project.pbxproj`
(bundle IDs; set the build above 41 and the version above 1.1.1), the three `Info.plist` names, the
entitlements, `AppGroupPlugin.swift` / `ShareViewController.swift` group names, `manifest.webmanifest` and the
`apple-mobile-web-app-title` in `index.html`.
