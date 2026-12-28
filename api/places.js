// POST /api/places  — Google's place search for the Place Name suggestions.
//   { action: 'auto', q, near?: [lat, lng], session }  → { suggestions: [{ id, name, sub, types }] }
//   { action: 'detail', id, session }                  → { place: { name, address, lat, lng, types, price } }
//   { action: 'pin', ids: [up to 20 place ids] }        → { places: { id: { gid, lat, lng, address, full, hood, town, types } }, later: [ids to ask again] }
//                                                         (Import from Google Maps; only fields in Google's cheapest location tier, so no name or price)
//   { action: 'find', q, city, near? }                 → { place: {…same…, gid} | null }  (best match for "name, address"; pins AI-filled spots.
//                                                         With `near` it only gives a saved spot its place id for reviews: { gid, lat, lng }, a free search plus the cheapest lookup)
// Uses Places API (New). The key stays on the server; only signed-in users of this app can call it.
// Pass the same `session` (a random id) to every 'auto' call and the final 'detail' call for one place:
// Google then bills the typing as one session.
//
// Vercel environment variable:
//   GOOGLE_MAPS_API_KEY  (optional) — without it this returns 503 and the app falls back to OpenStreetMap search.

const { cors, send, requireUser, readJson, cityFor } = require('./_shared');
const { placesKey, findIds, details } = require('./_places');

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
      headers: { 'content-type': 'application/json', 'X-Goog-Api-Key': placesKey(), ...(opts.headers || {}) } });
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
  if (!placesKey()) return send(res, 503, { error: 'Google place search isn’t set up (add GOOGLE_MAPS_API_KEY in Vercel).' });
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
    if (body.action === 'find') {
      const q = String(body.q || '').trim().slice(0, 200);
      if (q.length < 2) return send(res, 200, { place: null });
      const at = Array.isArray(body.near) && body.near.length === 2 && body.near.every(Number.isFinite) ? body.near : null;
      if (at) {
        const [id] = await findIds(q, { locationBias: { circle: { center: { latitude: at[0], longitude: at[1] }, radius: 400 } } }, 1, placesKey());
        const p = id ? await details(id, 'id,location', placesKey()) : null;
        return send(res, 200, { place: p && p.location ? { gid: p.id || id, lat: p.location.latitude, lng: p.location.longitude } : null });
      }
      const j = await google('places:searchText', { method: 'POST', headers: { 'X-Goog-FieldMask': 'places.id,places.displayName,places.formattedAddress,places.shortFormattedAddress,places.location,places.types,places.primaryType,places.priceLevel,places.addressComponents' },
        body: JSON.stringify({ textQuery: q, pageSize: 1, languageCode: 'en', ...(anywhere ? {} : { locationRestriction: { rectangle: box } }) }) });
      const p = (j.places || [])[0];
      if (!p || !p.location) return send(res, 200, { place: null });
      const comp = type => ((p.addressComponents || []).find(c => (c.types || []).includes(type)) || {}).shortText || '';
      const street = [comp('street_number'), comp('route')].filter(Boolean).join(' ');
      return send(res, 200, { place: {
        name: (p.displayName && p.displayName.text) || '',
        address: street || tidy(p.shortFormattedAddress || p.formattedAddress).split(',')[0] || '',
        hood: comp('neighborhood') || comp('sublocality_level_1') || '',
        lat: p.location.latitude, lng: p.location.longitude,
        types: [p.primaryType, ...(p.types || [])].filter(Boolean), price: PRICE[p.priceLevel] || 0, gid: p.id || ''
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
