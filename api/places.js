// POST /api/places  — Google's place search for the Place Name suggestions.
//   { action: 'auto', q, near?: [lat, lng], session }  → { suggestions: [{ id, name, sub, types }] }
//   { action: 'detail', id, session }                  → { place: { name, address, lat, lng, types, price } }
//   { action: 'pin', ids: [up to 20 place ids] }        → { places: { id: { gid, lat, lng, address, full, hood, town, types } }, later: [ids to ask again] }
//                                                         (Import from Google Maps; only fields in Google's cheapest location tier, so no name or price)
//   { action: 'find', q, city, near?, name? }          → { place: {…as above…, gid, same (is it called `name`?)} | null }  (best match for "name, address"; pins AI-filled spots, and gives reviews their place id)
//   { action: 'branches', name, city, ll, gid? }        → { locs: [{ gid, lat, lng, address, full }] }  (the place's other locations on that map)
//                                                         (one cheap autocomplete call; only when it shows the name twice, a text search of up to 3 pages)
// Uses Places API (New). The key stays on the server; only signed-in users of this app can call it.
// Pass the same `session` (a random id) to every 'auto' call and the final 'detail' call for one place:
// Google then bills the typing as one session.
//
// Vercel environment variable:
//   GOOGLE_MAPS_API_KEY  (optional) — without it this returns 503 and the app falls back to OpenStreetMap search.

const { cors, send, requireUser, readJson, cityFor } = require('./_shared');
const { likelyName, sameName, branchesOf } = require('./_match');

// The five boroughs (a little generous).
const NYC = { low: { latitude: 40.49, longitude: -74.27 }, high: { latitude: 40.93, longitude: -73.68 } };
const PRICE = { PRICE_LEVEL_INEXPENSIVE: 1, PRICE_LEVEL_MODERATE: 2, PRICE_LEVEL_EXPENSIVE: 3, PRICE_LEVEL_VERY_EXPENSIVE: 4 };

// Checking the sign-in on every keystroke would be slow, so remember good tokens for a few minutes.
const okTokens = new Map();
async function signedIn(req, res) {
  const t = String(req.headers.authorization || '');
  const hit = okTokens.get(t); if (t && hit && hit > Date.now()) return true;
  const u = await requireUser(req, res); if (!u) return false;
  if (okTokens.size > 200) okTokens.clear();
  okTokens.set(t, Date.now() + 5 * 60 * 1000); return true;
}

async function google(path, opts) {
  const ac = new AbortController(); const t = setTimeout(() => ac.abort(), 8000);
  try {
    const r = await fetch('https://places.googleapis.com/v1/' + path, { ...opts, signal: ac.signal,
      headers: { 'content-type': 'application/json', 'X-Goog-Api-Key': process.env.GOOGLE_MAPS_API_KEY, ...(opts.headers || {}) } });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error((j.error && j.error.message) || ('Google error ' + r.status)); e.status = r.status; throw e; }
    return j;
  } finally { clearTimeout(t); }
}

const tidy = s => String(s || '').replace(/,?\s*(New York|NY)(,\s*NY)?(\s*\d{5})?,\s*(USA|United States)$/i, '').replace(/,\s*(USA|United States|Singapore|Hong Kong|Canada)$/i, '').replace(/,?\s*Singapore\s*\d{6}$/i, '').replace(/,?\s*Toronto,?\s*ON\s*[A-Z]\d[A-Z]\s*\d[A-Z]\d$/i, '').replace(/,?\s*MA\s*\d{5}$/i, '').replace(/,?\s*(DC|VA|MD)\s*\d{5}$/i, '').trim();

module.exports = async (req, res) => {
  // GET /api/geocode is rewritten here (vercel.json) to stay within the plan's 12 functions.
  if (req.method === 'GET') return require('./_geocode')(req, res);
  if (cors(req, res)) return;
  if (req.method !== 'POST') return send(res, 405, { error: 'Use POST.' });
  if (!process.env.GOOGLE_MAPS_API_KEY) return send(res, 503, { error: 'Google place search isn’t set up (add GOOGLE_MAPS_API_KEY in Vercel).' });
  if (!(await signedIn(req, res))) return;
  let body; try { body = await readJson(req); } catch (e) { return send(res, 400, { error: 'Bad request.' }); }
  const session = String(body.session || '').replace(/[^\w-]/g, '').slice(0, 64) || undefined;

  try {
    if (body.action === 'pin') {
      const ids = [...new Set((Array.isArray(body.ids) ? body.ids : []).map(x => String(x)).filter(x => /^[\w-]{10,200}$/.test(x)))].slice(0, 20);
      const places = {}, later = []; let fail = null;
      await Promise.all(ids.map(async id => {
        try {
          const p = await google('places/' + id + '?languageCode=en', { method: 'GET', headers: { 'X-Goog-FieldMask': 'id,formattedAddress,shortFormattedAddress,location,types,addressComponents' } });
          if (!p.location) return;
          const comp = type => ((p.addressComponents || []).find(c => (c.types || []).includes(type)) || {}).shortText || '';
          places[id] = { gid: p.id || id, lat: p.location.latitude, lng: p.location.longitude,
            address: [comp('street_number'), comp('route')].filter(Boolean).join(' ') || tidy(p.shortFormattedAddress || p.formattedAddress).split(',')[0] || '', full: p.formattedAddress || '',
            hood: comp('neighborhood') || comp('sublocality_level_1') || '', town: comp('locality') || comp('postal_town') || '', types: p.types || [] };
        } catch (e) {
          // 400 and 404: Google no longer has that place. Anything else (busy, billing, timeout) is worth another try.
          if ((e.status !== 404 && e.status !== 400) || /api key/i.test(e.message)) { later.push(id); fail = e; }
        }
      }));
      if (fail) console.error('[places] pin', fail.status || '', fail.message);
      return send(res, 200, { places, later });
    }

    if (body.action === 'detail') {
      const id = String(body.id || '').replace(/[^\w-]/g, '');
      if (!id) return send(res, 400, { error: 'Missing place.' });
      const p = await google('places/' + id + (session ? '?sessionToken=' + session : ''), {
        method: 'GET', headers: { 'X-Goog-FieldMask': 'id,displayName,formattedAddress,shortFormattedAddress,location,types,primaryType,priceLevel,addressComponents' }
      });
      const comp = type => ((p.addressComponents || []).find(c => (c.types || []).includes(type)) || {}).shortText || '';
      const street = [comp('street_number'), comp('route')].filter(Boolean).join(' ');
      return send(res, 200, { place: {
        gid: p.id || id,
        name: (p.displayName && p.displayName.text) || '',
        address: street || tidy(p.shortFormattedAddress || p.formattedAddress).split(',')[0] || '',
        hood: comp('neighborhood') || comp('sublocality_level_1') || '',
        lat: p.location && p.location.latitude, lng: p.location && p.location.longitude,
        types: [p.primaryType, ...(p.types || [])].filter(Boolean),
        price: PRICE[p.priceLevel] || 0
      } });
    }

    // Somewhere Else has no area, so its searches aren't limited to one.
    const anywhere = !!cityFor(body.city).any;
    const box = body.city && body.city !== 'nyc' ? (b => ({ low: { latitude: b[0], longitude: b[1] }, high: { latitude: b[2], longitude: b[3] } }))(cityFor(body.city).box) : NYC;
    if (body.action === 'branches') {
      const name = String(body.name || '').trim().slice(0, 120), ll = Array.isArray(body.ll) && body.ll.length === 2 && body.ll.every(Number.isFinite) ? body.ll : null;
      if (name.length < 2 || !ll || anywhere) return send(res, 200, { locs: [] });
      const a = await google('places:autocomplete', { method: 'POST', body: JSON.stringify({ input: name, languageCode: 'en', locationRestriction: { rectangle: box } }) });
      const same = (a.suggestions || []).map(s => s.placePrediction).filter(p => p && sameName(name, p.structuredFormat && p.structuredFormat.mainText && p.structuredFormat.mainText.text));
      if (same.length < 2) return send(res, 200, { locs: [] });
      const all = []; let pageToken;
      for (let page = 0; page < 3; page++) {
        const j = await google('places:searchText', { method: 'POST',
          headers: { 'X-Goog-FieldMask': 'nextPageToken,places.id,places.displayName,places.formattedAddress,places.location,places.businessStatus,places.websiteUri' },
          body: JSON.stringify({ textQuery: name, pageSize: 20, languageCode: 'en', locationRestriction: { rectangle: box }, ...(pageToken ? { pageToken } : {}) }) });
        const got = j.places || []; all.push(...got); pageToken = j.nextPageToken;
        // Past the last branch Google fills the page with other places, so another page is only worth it when this one is mostly the chain.
        if (!pageToken || got.filter(p => sameName(name, p.displayName && p.displayName.text)).length < 10) break;
      }
      return send(res, 200, { locs: branchesOf(all, name, ll, String(body.gid || '')).map(p => ({ gid: p.id, lat: p.location.latitude, lng: p.location.longitude,
        address: tidy(p.formattedAddress).split(',')[0], full: p.formattedAddress || '' })) });
    }
    if (body.action === 'find') {
      const q = String(body.q || '').trim().slice(0, 200);
      if (q.length < 2) return send(res, 200, { place: null });
      const j = await google('places:searchText', { method: 'POST', headers: { 'X-Goog-FieldMask': 'places.id,places.displayName,places.formattedAddress,places.shortFormattedAddress,places.location,places.types,places.primaryType,places.priceLevel,places.addressComponents' },
        body: JSON.stringify({ textQuery: q, pageSize: 1, languageCode: 'en', ...(Array.isArray(body.near) && body.near.length === 2 && body.near.every(Number.isFinite)
          ? { locationBias: { circle: { center: { latitude: body.near[0], longitude: body.near[1] }, radius: 400 } } } : anywhere ? {} : { locationRestriction: { rectangle: box } }) }) });
      const p = (j.places || [])[0];
      if (!p || !p.location) return send(res, 200, { place: null });
      const comp = type => ((p.addressComponents || []).find(c => (c.types || []).includes(type)) || {}).shortText || '';
      const street = [comp('street_number'), comp('route')].filter(Boolean).join(' ');
      return send(res, 200, { place: {
        name: (p.displayName && p.displayName.text) || '',
        address: street || tidy(p.shortFormattedAddress || p.formattedAddress).split(',')[0] || '',
        hood: comp('neighborhood') || comp('sublocality_level_1') || '',
        lat: p.location.latitude, lng: p.location.longitude,
        types: [p.primaryType, ...(p.types || [])].filter(Boolean), price: PRICE[p.priceLevel] || 0, gid: p.id || '',
        ...(body.name ? { same: likelyName(String(body.name).slice(0, 200), p.displayName && p.displayName.text) } : {})
      } });
    }
    const q = String(body.q || '').trim().slice(0, 120);
    if (q.length < 2) return send(res, 200, { suggestions: [] });
    const near = Array.isArray(body.near) && body.near.length === 2 && body.near.every(Number.isFinite) ? body.near : null;
    const j = await google('places:autocomplete', { method: 'POST', body: JSON.stringify({
      input: q, sessionToken: session, languageCode: 'en', regionCode: 'us',
      ...(anywhere ? {} : { locationRestriction: { rectangle: box } }),
      ...(near ? { origin: { latitude: near[0], longitude: near[1] } } : {})
    }) });
    const suggestions = (j.suggestions || []).map(s => s.placePrediction).filter(Boolean).map(p => ({
      id: p.placeId,
      name: (p.structuredFormat && p.structuredFormat.mainText && p.structuredFormat.mainText.text) || (p.text && p.text.text) || '',
      sub: tidy(p.structuredFormat && p.structuredFormat.secondaryText && p.structuredFormat.secondaryText.text),
      types: p.types || []
    })).filter(s => s.id && s.name).slice(0, 5);
    return send(res, 200, { suggestions });
  } catch (e) {
    return send(res, e.status === 403 || e.status === 400 ? 502 : 502, { error: 'Google Search: ' + (e.message || 'didn’t work') });
  }
};
