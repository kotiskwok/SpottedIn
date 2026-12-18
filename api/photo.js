// GET /api/photo?q=<name, address>&ll=<lat,lng>[&n=<name>][&c=<category>][&id=<Google place id>]  → the spot's best Google Maps photo (JPEG), or 404 if it has none.
// With id (the spot's gid) it reads the place directly (Place Details), which skips Text Search and its daily quota;
// without it, or if that fails, it searches by name near the pin.
// GET /api/photo?probe=1                          → 204 when Google photos are switched on, 503 when not.
//
// Used as the <img> source for saved spots that have no photo of their own. It finds the place with
// Google Places API (New) Text Search (biased to the saved pin), looks at small copies of its first few photos,
// and asks Claude which one best shows the food, drinks, goods or the inside (not the storefront, a menu or a selfie).
// That photo comes back sharp, up to 1600 px. Without ANTHROPIC_API_KEY (or if the AI fails) it uses the first photo.
// Needs GOOGLE_MAPS_API_KEY in Vercel with "Places API (New)" enabled (the same key as /api/places).
// Images can't send a sign-in token, so requests are only answered for the app's own pages (by Referer/Origin).
// Browsers keep a photo for a week and Vercel's CDN for a month, so each spot costs a lookup only now and then.
// The CDN forgets photos that aren't viewed often and keeps a copy per region and per exact link, so each answer is
// also saved in a private Supabase Storage bucket (`gphotos`, made on first use, via SUPABASE_SERVICE_ROLE_KEY):
// a found photo for 30 days, "this spot has no matching place or photo" (like Thea in Fort Greene) for 14. A saved
// answer comes back in a fraction of a second instead of a new search, six thumbnails and an AI pick. Older copies
// are looked up again and replaced, and a few expired ones are deleted on each new lookup (Google limits how long
// its content may be kept). Google failing (quota, key) is never saved. Answers carry x-photo: saved | new | none.

const { cors, send } = require('./_shared');
const { pickPlace } = require('./_match');

const MODEL = process.env.ANTHROPIC_MODEL || 'claude-haiku-5-5';
const CANDIDATES = 6, BIG = 1600;
const crypto = require('crypto');
const SB = process.env.SUPABASE_URL || 'https://octgaltlmqwcqewbxocb.supabase.co', BUCKET = 'gphotos';
const DAY = 864e5, KEEP = 30 * DAY, KEEP_NONE = 14 * DAY;
const sbKey = () => process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const sbH = (h) => ({ apikey: sbKey(), authorization: 'Bearer ' + sbKey(), ...(h || {}) });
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
    let r = await put();
    if (!r.ok && /bucket not found|not.?found/i.test(await r.text().catch(() => ''))) {
      await sb('bucket', { method: 'POST', headers: sbH({ 'content-type': 'application/json' }), body: JSON.stringify({ id: BUCKET, name: BUCKET, public: false }) });
      r = await put();
    }
    if (!r.ok) console.error('photo save', r.status, (await r.text().catch(() => '')).slice(0, 200));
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

// Which photo shows the spot best? Returns an index into thumbs, or 0 when unsure.
async function pickBest(thumbs, name, kind) {
  if (thumbs.length < 2 || !process.env.ANTHROPIC_API_KEY) return 0;
  const content = [];
  thumbs.forEach((t, i) => { content.push({ type: 'text', text: 'Photo ' + (i + 1) + ':' }); content.push({ type: 'image', source: { type: 'base64', media_type: t.type, data: t.data } }); });
  content.push({ type: 'text', text: `These are Google Maps photos of "${name}"${kind ? ' (' + kind + ')' : ''}. Pick the one photo that would make someone want to go: its best-looking food, drinks or signature dish, the products it sells, or a nice shot of the inside.
Avoid outside or storefront shots, street views, menus, signs, receipts, logos, selfies or photos mostly of people, and dark, blurry or cluttered photos.
Reply with the photo number only.` });
  const ac = new AbortController(), t = setTimeout(() => ac.abort(), 12000);
  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST', signal: ac.signal,
      headers: { 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({ model: MODEL, max_tokens: 10, messages: [{ role: 'user', content }] })
    });
    if (!r.ok) return 0;
    const j = await r.json(), txt = ((j.content || []).find(b => b.type === 'text') || {}).text || '', n = parseInt((txt.match(/\d+/) || [])[0], 10);
    return n >= 1 && n <= thumbs.length ? n - 1 : 0;
  } catch (e) { return 0; } finally { clearTimeout(t); }
}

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
    let place = null;
    if (idOk) {
      const r = await g('places/' + id, { method: 'GET', headers: { 'X-Goog-FieldMask': 'photos,displayName,primaryTypeDisplayName' } }, key);
      if (r.ok) place = await r.json().catch(() => null);
      else { const e = await r.json().catch(() => ({})); console.error('photo details', r.status, (e.error && e.error.message) || ''); }
    }
    if (!place) {
      // A few results, then only one whose name matches the spot and that sits near its pin (_match.js): a wrong
      // place's photo is worse than none (the card then shows the category icon and Use My Photo).
      const body = { textQuery: q, maxResultCount: 5 };
      if (isFinite(lat) && isFinite(lng) && lat && lng) body.locationBias = { circle: { center: { latitude: lat, longitude: lng }, radius: 400 } };
      const r = await g('places:searchText', { method: 'POST', headers: { 'content-type': 'application/json', 'X-Goog-FieldMask': 'places.photos,places.displayName,places.primaryTypeDisplayName,places.location' }, body: JSON.stringify(body) }, key);
      // Google failing (daily quota used up, key or billing problem) is not "this spot has no photo":
      // answer 502 without caching, so photos come back as soon as Google works again.
      if (!r.ok) { const e = await r.json().catch(() => ({})); console.error('photo search', r.status, (e.error && e.error.message) || ''); return send(res, 502, { error: 'Photo unavailable.' }); }
      const d = await r.json(), name = (url.searchParams.get('n') || '').trim().slice(0, 120) || q.split(',')[0];
      place = pickPlace(d && d.places, name, isFinite(lat) && isFinite(lng) && lat && lng ? [lat, lng] : null, 600);
    }
    const photos = ((place && place.photos) || []).slice(0, CANDIDATES);
    // No photo: cache the 404 too, so a spot without photos isn't looked up again on every view.
    if (!photos.length) { await save(k, 'application/json', JSON.stringify({ none: 1, at: Date.now() })); return sendNone(res, 'none'); }
    let pick = 0;
    if (photos.length > 1 && process.env.ANTHROPIC_API_KEY) {
      const thumbs = await Promise.all(photos.map(p => media(p.name, 400, key).catch(() => null)));
      const ok = thumbs.map((t, i) => t && /^image\/(jpeg|png|webp|gif)$/.test(t.type) ? { i, type: t.type, data: t.buf.toString('base64') } : null).filter(Boolean);
      const name = (place.displayName && place.displayName.text) || q.split(',')[0];
      const kind = url.searchParams.get('c') || (place.primaryTypeDisplayName && place.primaryTypeDisplayName.text) || '';
      const k = await pickBest(ok, name, kind.slice(0, 60));
      pick = ok[k] ? ok[k].i : 0;
    }
    const img = (await media(photos[pick].name, BIG, key)) || (pick ? await media(photos[0].name, BIG, key) : null);
    if (!img) return send(res, 502, { error: 'Photo unavailable.' });
    await save(k, img.type, img.buf);
    sendImg(res, img, 'new');
  } catch (e) {
    send(res, 502, { error: 'Photo unavailable.' });
  }
};
