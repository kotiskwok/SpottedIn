// POST /api/hours  { spots: [{ id, q: "name, address", n: "name", ll: [lat, lng], gid?: Google place id }] }  (up to 25 per call)
//   → { hours: { <id>: { p: [[openDay, openMin, closeDay, closeMin], …], s: 'OPERATIONAL' | 'CLOSED_TEMPORARILY' | 'CLOSED_PERMANENTLY', ph?: '(718) 555-0100', tel?: '+17185550100', gid?: place id, v: 2 } | null } }
// ph/tel: the phone number Google lists for the place (shown on the place card, tap to call). v: 2 marks answers
// that can carry a phone number, so the app asks again once for spots checked before phone numbers were added.
// gid: the place's Google id, kept on the spot so the next lookup, its photo and its reviews need no search.
// Opening hours from Google Place Details, one paid call per spot (_places.js). Days are 0 = Sunday, minutes are
// minutes after midnight in the place's local time. A spot open around the clock comes back as [[0, 0, null, null]].
// null means Google has no hours for it. The app stores the result on the spot and refreshes it about once a month.
//
// Vercel environment variable: GOOGLE_MAPS_API_KEY (without it this returns 503 and the Open Now filter stays off).

const { cors, send, requireUser, readJson } = require('./_shared');
const { placesKey, findSpot, hoursOf, HOURS } = require('./_places');

// undefined when Google fails (not saved, so it's asked again); null when the place or its hours aren't there.
async function lookup(spot, key) {
  try {
    const p = await findSpot({ id: spot.gid, q: spot.q, name: spot.n || spot.q.split(',')[0], ll: spot.ll, max: 1500 }, HOURS, key);
    const h = hoursOf(p);
    return h && p.id ? { ...h, gid: p.id } : h;
  } catch (e) { console.error('hours', e.status || '', e.message); return undefined; }
}

module.exports = async (req, res) => {
  if (cors(req, res)) return;
  if (req.method !== 'POST') return send(res, 405, { error: 'Use POST.' });
  const key = placesKey();
  if (!key) return send(res, 503, { error: 'Opening hours aren’t set up (add GOOGLE_MAPS_API_KEY in Vercel).' });
  if (!(await requireUser(req, res))) return;
  let body; try { body = await readJson(req); } catch (e) { return send(res, 400, { error: 'Bad request.' }); }
  const spots = (Array.isArray(body.spots) ? body.spots : []).slice(0, 25).map(s => ({
    id: String(s.id || '').slice(0, 64), q: String(s.q || '').trim().slice(0, 200), n: String(s.n || '').trim().slice(0, 120), gid: String(s.gid || ''),
    ll: Array.isArray(s.ll) && s.ll.length === 2 && s.ll.every(Number.isFinite) ? s.ll : null
  })).filter(s => s.id && s.q.length > 1);
  const hours = {};
  // A few at a time keeps it quick without tripping Google's per-second limits.
  for (let i = 0; i < spots.length; i += 5) {
    const got = await Promise.all(spots.slice(i, i + 5).map(s => lookup(s, key)));
    got.forEach((h, j) => { if (h !== undefined) hours[spots[i + j].id] = h; });
  }
  return send(res, 200, { hours });
};
