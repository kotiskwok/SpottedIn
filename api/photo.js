// GET /api/photo?q=<name, address>&ll=<lat,lng>[&n=<name>][&c=<category>][&id=<Google place id>]  → the spot's photo (JPEG/PNG/WebP), or 404 if it has none.
// GET /api/photo?probe=1                          → 204 when photos are switched on, 503 when not.
//
// Used as the <img> source for saved spots that have no photo of their own (a photo you add always comes first,
// in the app). On a lookup it finds the place on Google (Place Details by id when the spot has its gid, else Text
// Search near the pin, and only a result with the same name close to the pin, _match.js), then uses, in order:
//   1. the share image of the place's own website (og:image, _siteimg.js), when it's a real photo of the place
//      (big enough, the right shape, and Claude says it's not a logo, menu or graphic): free;
//   2. Google's first photo for the place, up to 1200 px: one paid photo download (Place Details Photos SKU).
// It used to download six Google photos per spot for an AI pick; that was most of December 2026's $553 Places bill.
//
// Each answer is saved in a private Supabase Storage bucket (`gphotos`, made on first use, via
// SUPABASE_SERVICE_ROLE_KEY): a photo for 30 days, "no matching place or photo" (like Thea in Fort Greene) for 14.
// A saved answer comes back in a fraction of a second with no Google call. Older copies are looked up again and
// replaced, and a few expired ones are deleted on each new lookup (Google limits how long its content may be kept).
// Google failing (quota, key, billing) is never saved. Answers carry x-photo: saved | site | google | none.
// Browsers keep a photo for a week and Vercel's CDN for a month on top of that.
// Needs GOOGLE_MAPS_API_KEY in Vercel with "Places API (New)" enabled (the same key as /api/places).
// Images can't send a sign-in token, so requests are only answered for the app's own pages (by Referer/Origin).

const { cors, send, sbKey, sbHeaders: sbH } = require('./_shared');
const { pickPlace } = require('./_match');
const { siteImage } = require('./_siteimg');

const BIG = 1200;
const crypto = require('crypto');
const SB = process.env.SUPABASE_URL || 'https://octgaltlmqwcqewbxocb.supabase.co', BUCKET = 'gphotos';
const DAY = 864e5, KEEP = 30 * DAY, KEEP_NONE = 14 * DAY;
async function sb(path, opts, ms) {
  const ac = new AbortController(), t = setTimeout(() => ac.abort(), ms || 4000);
  try { return await fetch(SB + '/storage/v1/' + path, { ...opts, signal: ac.signal }); } finally { clearTimeout(t); }
}
// One saved answer per spot: by Google place id when the app sends one, else by name and pin (to about 10 m), so
// the web, iPhone and Android links for the same spot share it.
const storeKey = (id, name, lat, lng) => crypto.createHash('sha1').update(id ? 'id:' + id :
  'q:' + String(name || '').trim().toLowerCase() + '|' + (isFinite(lat) ? lat.toFixed(4) : '') + ',' + (isFinite(lng) ? lng.toFixed(4) : '')).digest('hex');
// The saved answer if it's still fresh: { type, buf } for a photo, { none: true } for "no photo", else null.
async function loadSaved(k) {
  if (!sbKey()) return null;
  try {
    const r = await sb('object/' + BUCKET + '/' + k, { headers: sbH() }, 2500);
    if (!r.ok) return null;
    const type = (r.headers.get('content-type') || '').split(';')[0], buf = Buffer.from(await r.arrayBuffer());
    let at = Date.parse(r.headers.get('last-modified') || '');
    if (type === 'application/json') { try { at = JSON.parse(buf.toString()).at || at; } catch (e) {} return Date.now() - at < KEEP_NONE ? { none: true } : null; }
    if (!/^image\//.test(type) || !buf.length || !(Date.now() - at < KEEP)) return null;
    return { type, buf };
  } catch (e) { return null; }
}
async function save(k, type, body) {
  if (!sbKey()) return;
  const put = () => sb('object/' + BUCKET + '/' + k, { method: 'POST', headers: sbH({ 'content-type': type, 'x-upsert': 'true', 'cache-control': 'max-age=60' }), body }, 5000);
  try {
    let r = await put(), msg = r.ok ? '' : await r.text().catch(() => '');
    if (!r.ok && /bucket not found|not.?found/i.test(msg)) {
      const b = await sb('bucket', { method: 'POST', headers: sbH({ 'content-type': 'application/json' }), body: JSON.stringify({ id: BUCKET, name: BUCKET, public: false }) });
      if (!b.ok) console.error('photo bucket', b.status, (await b.text().catch(() => '')).slice(0, 200));
      r = await put(); msg = r.ok ? '' : await r.text().catch(() => '');
    }
    if (!r.ok) console.error('photo save', r.status, msg.slice(0, 200));
    if (Math.random() < 0.1) await prune();
  } catch (e) { console.error('photo save', e.message); }
}
// Delete up to 100 copies older than 30 days, oldest first.
async function prune() {
  const r = await sb('object/list/' + BUCKET, { method: 'POST', headers: sbH({ 'content-type': 'application/json' }), body: JSON.stringify({ prefix: '', limit: 100, sortBy: { column: 'updated_at', order: 'asc' } }) });
  if (!r.ok) return;
  const old = ((await r.json().catch(() => [])) || []).filter(o => o && o.name && Date.now() - Date.parse(o.updated_at || o.created_at || '') > KEEP).map(o => o.name);
  if (old.length) await sb('object/' + BUCKET, { method: 'DELETE', headers: sbH({ 'content-type': 'application/json' }), body: JSON.stringify({ prefixes: old }) });
}
const LONG = 'public, max-age=604800, s-maxage=2592000, stale-while-revalidate=604800';
const NONE_CC = 'public, max-age=86400, s-maxage=604800';
function sendImg(res, img, how) { res.statusCode = 200; res.setHeader('content-type', img.type); res.setHeader('cache-control', LONG); res.setHeader('x-photo', how); res.end(img.buf); }
function sendNone(res, how) { res.statusCode = 404; res.setHeader('content-type', 'application/json'); res.setHeader('cache-control', NONE_CC); res.setHeader('x-photo', how); res.end('{"error":"No Photo."}'); }

async function media(name, w, key) {
  const r = await g(name + '/media?maxWidthPx=' + w + '&maxHeightPx=' + w, { method: 'GET' }, key);
  if (!r.ok) return null;
  return { type: (r.headers.get('content-type') || 'image/jpeg').split(';')[0], buf: Buffer.from(await r.arrayBuffer()) };
}

const okHost = h => h === 'nyc-lovat.vercel.app' || h === 'spottedinapp.com' || h === 'www.spottedinapp.com' || h === 'preview.spottedinapp.com' || /^nyc-[a-z0-9-]+-kotis1\.vercel\.app$/.test(h) || h === 'localhost' || h === '127.0.0.1';
// The iPhone app's pages live at capacitor://localhost, and WebKit sends no Referer or Origin from there for <img>,
// so it's recognized by the app's own image links (&app=ios, from build 5) or, for older builds, by the in-app
// web view's user agent (iPhone WebKit without "Safari", which Safari itself always includes).
const inAppView = ua => /\b(iPhone|iPad|iPod)\b/.test(ua) && /AppleWebKit/.test(ua) && !/Safari\//.test(ua);
const fromApp = req => {
  const o = String(req.headers.origin || ''), ref = String(req.headers.referer || ''), ua = String(req.headers['user-agent'] || '');
  if (/^(capacitor|ionic):\/\/localhost/.test(o) || /^(capacitor|ionic):\/\/localhost/.test(ref)) return true;
  if (!o && !ref && (/[?&]app=ios(&|$)/.test(req.url || '') || inAppView(ua))) return true;
  try { return okHost(new URL(o && o !== 'null' ? o : ref).hostname); } catch (e) { return false; }
};

async function g(path, opts, key) {
  const ac = new AbortController(), t = setTimeout(() => ac.abort(), 9000);
  try {
    return await fetch('https://places.googleapis.com/v1/' + path, { ...opts, signal: ac.signal, headers: { 'X-Goog-Api-Key': key, ...(opts.headers || {}) } });
  } finally { clearTimeout(t); }
}

module.exports = async (req, res) => {
  if (cors(req, res)) return;
  const key = process.env.GOOGLE_MAPS_API_KEY;
  const url = new URL(req.url, 'http://x'), q = (url.searchParams.get('q') || '').trim().slice(0, 200);
  // TEMPORARY, preview only: which kind of key is saved and which headers Supabase takes. Never returns any of the key.
  if (url.searchParams.get('probe') === 'keytest' && process.env.VERCEL_ENV === 'preview') {
    const raw = process.env.SUPABASE_SERVICE_ROLE_KEY || '', k = sbKey(), pub = 'sb_publishable_aP3g7MgD21wvpdskSfHU4A_WCFAC1Tg', out = {
      secret: /sb_secret_/.test(raw), jwt: /eyJ/.test(raw), kind: k.startsWith('sb_secret_') ? 'secret' : /^eyJ[^.]+\.[^.]+\.[^.]+$/.test(k) ? 'jwt' : 'unreadable', rawLen: raw.length, keyLen: k.length, nonAscii: /[^\x20-\x7e]/.test(raw), spaces: /\s/.test(raw) };
    const t = async (path, headers) => { try { const r = await fetch(SB + path, { headers }); return r.status + (r.ok ? '' : ' ' + (await r.text()).slice(0, 160)); } catch (e) { return 'failed'; } };
    for (const [n, key] of [['saved', k], ['public', pub]]) for (const [m, h] of [['apikey', { apikey: key }], ['both', { apikey: key, authorization: 'Bearer ' + key }]])
      out[n + '.' + m] = { storage: await t('/storage/v1/bucket', h), rest: await t('/rest/v1/nyc_guide_sales?select=id&limit=1', h) };
    return send(res, 200, out);
  }
  if (url.searchParams.get('probe') === 'store') {
    // Checks the saved-photo store: writes and reads back a tiny "no photo" answer under a fixed name.
    if (!sbKey()) { res.setHeader('x-store', 'off'); return send(res, 503, { store: 'off' }); }
    const t0 = Date.now(); await save('selftest', 'application/json', JSON.stringify({ none: 1, at: Date.now() }));
    const t1 = Date.now(), back = await loadSaved('selftest'), t2 = Date.now();
    // The same key records guide sales (_guides.js), so check that it can read that table too. Nothing from it is returned.
    const db = await fetch(SB + '/rest/v1/nyc_guide_sales?select=id&limit=1', { headers: sbH(), signal: AbortSignal.timeout(4000) }).then(r => r.ok, () => false);
    const ok = !!(back && back.none);
    return send(res, ok && db ? 200 : 502, { store: ok ? 'ok' : 'fail', guides: db ? 'ok' : 'fail', saveMs: t1 - t0, loadMs: t2 - t1 });
  }
  if (url.searchParams.get('probe')) { res.statusCode = key ? 204 : 503; res.setHeader('cache-control', 'no-store'); return res.end(); }
  if (!key) return send(res, 503, { error: 'Google photos aren’t set up (add GOOGLE_MAPS_API_KEY in Vercel).' });
  if (!fromApp(req)) return send(res, 403, { error: 'Not Allowed.' });
  if (!q) return send(res, 400, { error: 'Missing q.' });
  const [lat, lng] = (url.searchParams.get('ll') || '').split(',').map(Number);
  const id = (url.searchParams.get('id') || '').trim(), idOk = /^[A-Za-z0-9_-]{10,300}$/.test(id);
  const k = storeKey(idOk ? id : '', (url.searchParams.get('n') || '').trim().slice(0, 120) || q.split(',')[0], lat, lng);
  const saved = url.searchParams.get('fresh') ? null : await loadSaved(k);
  if (saved) return saved.none ? sendNone(res, 'saved') : sendImg(res, saved, 'saved');
  try {
    const name = (url.searchParams.get('n') || '').trim().slice(0, 120) || q.split(',')[0];
    let place = null;
    if (idOk) {
      const r = await g('places/' + id, { method: 'GET', headers: { 'X-Goog-FieldMask': 'photos,displayName,websiteUri' } }, key);
      if (r.ok) place = await r.json().catch(() => null);
      else { const e = await r.json().catch(() => ({})); console.error('photo details', r.status, (e.error && e.error.message) || ''); }
    }
    if (!place) {
      // A few results, then only one whose name matches the spot and that sits near its pin (_match.js): a wrong
      // place's photo is worse than none (the card then shows the category icon and Use My Photo).
      const body = { textQuery: q, maxResultCount: 5 };
      if (isFinite(lat) && isFinite(lng) && lat && lng) body.locationBias = { circle: { center: { latitude: lat, longitude: lng }, radius: 400 } };
      const r = await g('places:searchText', { method: 'POST', headers: { 'content-type': 'application/json', 'X-Goog-FieldMask': 'places.photos,places.displayName,places.location,places.websiteUri' }, body: JSON.stringify(body) }, key);
      // Google failing (daily quota used up, key or billing problem) is not "this spot has no photo":
      // answer 502 without saving, so photos come back as soon as Google works again.
      if (!r.ok) { const e = await r.json().catch(() => ({})); console.error('photo search', r.status, (e.error && e.error.message) || ''); return send(res, 502, { error: 'Photo unavailable.' }); }
      const d = await r.json();
      place = pickPlace(d && d.places, name, isFinite(lat) && isFinite(lng) && lat && lng ? [lat, lng] : null, 600);
    }
    if (place && place.websiteUri) {
      const site = await siteImage(place.websiteUri, (place.displayName && place.displayName.text) || name).catch(() => null);
      if (site) { await save(k, site.type, site.buf); return sendImg(res, site, 'site'); }
    }
    const photo = ((place && place.photos) || [])[0];
    // No photo: save the 404 too, so a spot without photos isn't looked up again on every view.
    if (!photo) { await save(k, 'application/json', JSON.stringify({ none: 1, at: Date.now() })); return sendNone(res, 'none'); }
    const img = await media(photo.name, BIG, key);
    if (!img) return send(res, 502, { error: 'Photo unavailable.' });
    await save(k, img.type, img.buf);
    sendImg(res, img, 'google');
  } catch (e) {
    send(res, 502, { error: 'Photo unavailable.' });
  }
};
