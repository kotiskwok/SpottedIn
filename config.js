// Supabase connection for cloud sync.
// Paste your project's values from Supabase → Project Settings → API (or "Connect").
// The anon / publishable key is meant to be public: row-level security in supabase/schema.sql
// makes sure each signed-in person can only read and write their own list.
// Leave both empty to run without sign-in (data stays on the device).
window.NYC_CONFIG = {
  supabaseUrl: 'https://octgaltlmqwcqewbxocb.supabase.co',
  supabaseAnonKey: 'sb_publishable_aP3g7MgD21wvpdskSfHU4A_WCFAC1Tg',
  // The live website. The iPhone and Android apps call its /api functions and uses it for invite and email links.
  siteUrl: 'https://nyc-lovat.vercel.app',
  // The address used in shared links and QR codes (from the apps and the vercel.app addresses).
  linkUrl: 'https://www.spottedinapp.com',
  // Spotted In Plus on the iPhone: RevenueCat → Project → API keys → the Apple App Store public key (appl_…).
  // Public by design. Empty = the paywall says "Plus is almost here" in the app.
  revenueCatIos: 'appl_VCQAKjGdLGEypywfYgWugywPIsR',
  // Spotted In Plus on Android: RevenueCat → Project → API keys → the Google Play public key (goog_…). Public by design.
  revenueCatAndroid: ''
};
