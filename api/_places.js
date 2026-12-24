// One Google lookup per spot. Google bills a Text Search that returns names, hours or websites at $32-35 per 1,000,
// but one that returns only place ids is free, and Place Details for a known id costs $20 per 1,000 for everything
// the app shows (pin, hours, phone) and nothing for the list of photos (each photo download is $7 per 1,000).
// So: find the id for free, ask for the details once, and keep the id on the spot (p.gid) so later lookups skip the search.
// A request is billed at its dearest field, so check the price of a field before adding it to a mask.
// Files starting with "_" in /api are helpers, not Vercel endpoints.

const { sameName, metres } = require('./_match');

const idOk = id => /^[A-Za-z0-9_-]{10,300}$/.test(String(id || ''));

// The Google key, or '' where paid lookups are off. Test versions (Vercel previews) don't use Google unless
// GOOGLE_IN_PREVIEW=1 is set there: they made over a third of December 2026's Google calls.
const placesKey = () => process.env.VERCEL_ENV === 'preview' && process.env.GOOGLE_IN_PREVIEW !== '1' ? '' : process.env.GOOGLE_MAPS_API_KEY || '';

async function google(path, opts, key, ms) {
  const ac = new AbortController(), t = setTimeout(() => ac.abort(), ms || 7000);
  try {
    const r = await fetch('https://places.googleapis.com/v1/' + path, { ...opts, signal: ac.signal, headers: { 'content-type': 'application/json', 'X-Goog-Api-Key': key, ...opts.headers } });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error((j.error && j.error.message) || 'Google error ' + r.status); e.status = r.status; throw e; }
    return j;
  } finally { clearTimeout(t); }
}

// Free: the ids of the places Google thinks a search means, best first. `where` is a locationBias or locationRestriction.
async function findIds(q, where, n, key) {
  const j = await google('places:searchText', { method: 'POST', headers: { 'X-Goog-FieldMask': 'places.id' }, body: JSON.stringify({ textQuery: q, pageSize: n, languageCode: 'en', ...where }) }, key);
  return (j.places || []).map(p => p.id).filter(Boolean);
}

// One place by id, or null when Google no longer has it. Throws when Google itself fails (quota, key, timeout).
async function details(id, mask, key) {
  try { return await google('places/' + id + '?languageCode=en', { method: 'GET', headers: { 'X-Goog-FieldMask': mask } }, key); }
  catch (e) { if (e.status === 404 || (e.status === 400 && !/api key/i.test(e.message))) return null; throw e; }
}

const near = ll => ll ? { locationBias: { circle: { center: { latitude: ll[0], longitude: ll[1] }, radius: 400 } } } : {};

// The saved spot on Google: by its id when it has one, else the first of the top two results with the same name within
// `max` metres of the pin. Two at most, because each one looked at is a paid Details call. `mask` needs id, displayName and location.
async function findSpot({ id, q, name, ll, max }, mask, key) {
  if (idOk(id)) { const p = await details(id, mask, key); if (p) return p; }
  for (const x of await findIds(q, near(ll), 2, key)) {
    const p = await details(x, mask, key);
    if (p && sameName(name, p.displayName && p.displayName.text) && (!ll || !p.location || metres(p.location, ll) <= max)) return p;
  }
  return null;
}

// Everything the app keeps about a place, in one Details call (Enterprise tier).
const HOURS = 'id,displayName,location,formattedAddress,regularOpeningHours,businessStatus,nationalPhoneNumber,internationalPhoneNumber';

// Opening hours the way the app stores them (see hours.js), or null when Google lists neither hours nor a phone number.
function hoursOf(p) {
  if (!p) return null;
  const ph = p.nationalPhoneNumber || p.internationalPhoneNumber || '', tel = String(p.internationalPhoneNumber || p.nationalPhoneNumber || '').replace(/[^\d+]/g, '');
  const extra = ph ? { ph, tel, v: 2 } : { v: 2 };
  const periods = (p.regularOpeningHours && p.regularOpeningHours.periods) || [];
  if (!periods.length) return (p.businessStatus && p.businessStatus !== 'OPERATIONAL') || ph ? { p: [], s: p.businessStatus || 'OPERATIONAL', ...extra } : null;
  const m = x => (x.hour || 0) * 60 + (x.minute || 0);
  return { p: periods.filter(x => x.open).map(x => [x.open.day, m(x.open), x.close ? x.close.day : null, x.close ? m(x.close) : null]), s: p.businessStatus || 'OPERATIONAL', ...extra };
}

module.exports = { idOk, placesKey, findIds, details, findSpot, hoursOf, HOURS };
