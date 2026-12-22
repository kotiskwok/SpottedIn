// iPhone and Android apps only (Capacitor). Swaps a few browser features for native ones and picks up links
// saved from the share sheet. Does nothing on the website.
"use strict";
const NYCNative = (() => {
  if (!NATIVE) return { tap() {}, setCity() {}, setLang() {} };
  const C = window.Capacitor;
  const ANDROID = !!(C.getPlatform && C.getPlatform() === 'android');
  const plug = name => (C.Plugins && C.Plugins[name]) || (C.registerPlugin && C.registerPlugin(name));
  const Geo = plug('Geolocation'), Share = plug('Share'), App = plug('App'), Haptics = plug('Haptics'), StatusBar = plug('StatusBar'), Inbox = plug('AppGroup'), Push = plug('PushNotifications');

  // Location through iOS's own permission prompt ("Allow Spotted In to use your location?").
  if (Geo) {
    const ids = new Map(); let n = 0;
    const err = e => { const m = String((e && e.message) || ''); return { code: /denied|permission|not authorized|disabled/i.test(m) ? 1 : /timeout/i.test(m) ? 3 : 2, message: m }; };
    const geo = {
      watchPosition(ok, bad, opts) {
        const id = ++n;
        Promise.resolve(Geo.watchPosition({ enableHighAccuracy: !!(opts && opts.enableHighAccuracy), timeout: (opts && opts.timeout) || 12000, maximumAge: (opts && opts.maximumAge) || 0 }, (pos, e) => {
          if (e || !pos) { bad && bad(err(e)); return; }
          ok && ok({ coords: pos.coords, timestamp: pos.timestamp });
        })).then(cid => { if (ids.has(id)) ids.set(id, cid); else Geo.clearWatch({ id: cid }); }).catch(e => bad && bad(err(e)));
        ids.set(id, null); return id;
      },
      clearWatch(id) { const cid = ids.get(id); ids.delete(id); if (cid) Geo.clearWatch({ id: cid }); },
      getCurrentPosition(ok, bad, opts) { Geo.getCurrentPosition({ enableHighAccuracy: !!(opts && opts.enableHighAccuracy), timeout: (opts && opts.timeout) || 12000 })
        .then(p => ok && ok({ coords: p.coords, timestamp: p.timestamp })).catch(e => bad && bad(err(e))); }
    };
    try { Object.defineProperty(navigator, 'geolocation', { value: geo, configurable: true }); } catch (e) {}
  }

  // The iOS share sheet for invite links.
  if (Share) {
    try { if (navigator.share) navigator.__webShare = navigator.share.bind(navigator); } catch (e) {}
    try { Object.defineProperty(navigator, 'share', { configurable: true, value: d => Share.share({ title: d.title, text: d.text, url: d.url, dialogTitle: d.title })
      .catch(e => { if (/cancel/i.test(String(e && e.message))) { const a = new Error('Share canceled'); a.name = 'AbortError'; throw a; } throw e; }) }); } catch (e) {}
  }

  // Dark status-bar text on the cream background.
  try { StatusBar && StatusBar.setStyle({ style: 'LIGHT' }); } catch (e) {}

  // Links saved from the share sheet ("Share → Spotted In") wait in a shared app-group inbox.
  async function takeInbox() {
    if (!Inbox) return;
    try { const r = await Inbox.takeLinks(); const links = (r && r.links) || []; if (links.length) { window.dispatchEvent(new CustomEvent('nyc-shared', { detail: links })); setTimeout(() => NYCNativeAsk(), 4000); } } catch (e) {}
  }
  function fromUrl(u) {
    // nyclist://add?url=<link>  or an invite: nyclist://join?code=<code> / https://…/?join=<code>
    try {
      const q = new URL(u).searchParams, join = q.get('join') || q.get('code');
      if (join && /join/.test(u)) { localStorage.setItem('nycList.join', join); location.reload(); return; }
      const fr = q.get('friend'); if (fr) { localStorage.setItem('nycList.friend', fr.toLowerCase()); location.reload(); return; }
      const add = q.get('add') || q.get('url'); if (add) window.dispatchEvent(new CustomEvent('nyc-shared', { detail: [add] }));
    } catch (e) {}
    takeInbox();
  }
  if (App) {
    App.addListener('resume', takeInbox);
    App.addListener('appUrlOpen', e => fromUrl(e && e.url));
  }
  window.addEventListener('load', () => setTimeout(takeInbox, 600));

  // List notifications: once notifications are allowed, register with Apple and hand the token to the app, which
  // saves it to Supabase (nyc_push_tokens). Tapping "Sonia added Lucali…" opens that list.
  // Android needs Firebase (google-services.json in the build) for a push token; without it register() would crash the app.
  const pushOk = !ANDROID ? Promise.resolve(true) : (Inbox && Inbox.pushReady ? Inbox.pushReady().then(r => !!(r && r.ready)).catch(() => false) : Promise.resolve(false));
  const pushRegister = () => { pushOk.then(ok => { if (ok) try { Push && Push.register().catch(() => {}); } catch (e) {} }); };
  if (Push) {
    try {
      Push.addListener('registration', t => { if (t && t.value) { window.__pushToken = t.value; window.dispatchEvent(new CustomEvent('nyc-push-token', { detail: t.value })); } });
      Push.addListener('pushNotificationActionPerformed', a => { const d = (a && a.notification && a.notification.data) || {}; if (d.trip) window.dispatchEvent(new CustomEvent('nyc-open-trip', { detail: d.trip }));
        if (d.job) window.dispatchEvent(new CustomEvent('nyc-share-action', { detail: { job: d.job, action: (a && a.actionId) || 'tap' } })); });
      Push.checkPermissions().then(p => { if (p && p.receive === 'granted') pushRegister(); }).catch(() => {});
    } catch (e) {}
  }
  // Android's back button: close whatever is open, then go back to the map, then leave the app.
  if (ANDROID && App) {
    App.addListener('backButton', () => { const a = window.__nycApp; if (!(a && a.backPressed && a.backPressed())) App.minimizeApp().catch(() => App.exitApp()); });
  }
  // Links copied in other apps (the "Copied A Link?" offer). clipCheck asks only whether the clipboard holds a web link,
  // which shows no "Allow Paste" prompt; clipRead reads it after a tap on Save It. Builds without these methods just skip it.
  const clipCheck = () => { try { return Inbox && Inbox.clipCheck ? Inbox.clipCheck().catch(() => null) : Promise.resolve(null); } catch (e) { return Promise.resolve(null); } };
  const clipRead = () => { try { return Inbox && Inbox.clipRead ? Inbox.clipRead().catch(() => null) : Promise.resolve(null); } catch (e) { return Promise.resolve(null); } };
  // The app's own copies (invite and spot links) aren't offered back: mark them as seen right after copying.
  try {
    const cb = navigator.clipboard, w = cb && cb.writeText && cb.writeText.bind(cb);
    if (w) cb.writeText = t => w(t).then(r => { setTimeout(() => clipCheck().then(c => { if (c && c.id) try { localStorage.setItem('nycList.clipSeen', String(c.id)); } catch (e) {} }), 300); return r; });
  } catch (e) {}
  const NYCNativeAsk = () => { try { window.NYCNative && NYCNative.askNotify && NYCNative.askNotify(); } catch (e) {} };
  // Has location already been allowed? (Nearby Nudges never trigger the permission prompt themselves.)
  const locAllowed = () => Geo && Geo.checkPermissions ? Geo.checkPermissions().then(r => r && (r.location === 'granted' || r.coarseLocation === 'granted')).catch(() => false) : Promise.resolve(false);
  return {
    platform: ANDROID ? 'android' : 'ios',
    locAllowed, clipCheck, clipRead,
    // Saves a picture (a Blob) to the iPhone's Photos: 'ok', 'denied' (Photos not allowed) or 'no'.
    async savePicture(blob) { try { const data = await new Promise((ok, bad) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = bad; r.readAsDataURL(blob); });
      const r = await Inbox.savePicture({ data }); return r && r.ok ? 'ok' : r && r.denied ? 'denied' : 'no'; } catch (e) { return 'no'; } },
    tap(style) { try { Haptics && Haptics.impact({ style: style || 'LIGHT' }); } catch (e) {} },
    // Status-bar text: dark on the light theme, light on the dark one.
    statusBar(dark) { try { StatusBar && StatusBar.setStyle({ style: dark ? 'DARK' : 'LIGHT' }); } catch (e) {} },
    // Tells the share card which city's map new spots go to.
    // Ask once (iOS's own prompt) so saves from the share sheet can show a real banner. Never asks twice.
    askNotify() { try { if (localStorage.getItem('nycList.notifyAsked')) return; localStorage.setItem('nycList.notifyAsked', '1'); (Push ? Push.requestPermissions().then(p => { if (p && p.receive === 'granted') pushRegister(); }) : Inbox && Inbox.notifications && Inbox.notifications({ ask: true })).catch(() => {}); } catch (e) {} },
    // Share → Spotted In read straight away: this phone's share key (empty when signed out) and the links it sent.
    setShareKey(key) { try { return Inbox && Inbox.setShareKey ? Inbox.setShareKey({ key: key || '', site: API_SITE() }) : Promise.resolve(null); } catch (e) { return Promise.resolve(null); } },
    takeSent() { try { return Inbox && Inbox.takeSent ? Inbox.takeSent().then(r => (r && r.sent) || {}).catch(() => ({})) : Promise.resolve({}); } catch (e) { return Promise.resolve({}); } },
    setCity(short) { try { Inbox && Inbox.setCity && Inbox.setCity({ city: short }); } catch (e) {} },
    // Tells the share card which language to use (older builds don't have setLang; then it follows the phone).
    setLang(code) { try { Inbox && Inbox.setLang && Inbox.setLang({ lang: code }).catch(() => {}); } catch (e) {} }
  };
})();
try { window.I18N && NYCNative.setLang(I18N.lang); } catch (e) {}
window.NYCNative = NYCNative;
