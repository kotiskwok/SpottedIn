// Is a Google Places result really the saved spot? Text Search returns its best guess even when the place isn't on
// Google under that name (a search for "Thea" near Fort Greene came back as a theater), so photos, hours and phone
// numbers are only taken from a result whose name matches and that sits near the saved pin.
// Files starting with "_" in /api are helpers, not Vercel endpoints.

const SOFT = new Set(['the', 'a', 'an', 'and', '&', 'of', 'at', 'on', 'in', 'by', 'nyc', 'ny', 'new', 'york', 'brooklyn', 'manhattan', 'queens',
  'cafe', 'café', 'coffee', 'bakery', 'restaurant', 'bar', 'shop', 'store', 'kitchen', 'house', 'co', 'company', 'inc', 'llc']);
const words = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/['’`]/g, '').split(/[^a-z0-9]+/).filter(Boolean);
const core = s => { const w = words(s), c = w.filter(x => !SOFT.has(x)); return c.length ? c : w; };

// True when every key word of one name appears as a whole word in the other ("Frame Cafe Broadway" ~ "Frame Café",
// "Devoción" ~ "Devoción Williamsburg"), never on part of a word ("Thea" is not "BAM Harvey Theater").
function sameName(a, b) {
  const A = core(a), B = core(b); if (!A.length || !B.length) return false;
  const wa = new Set(words(a)), wb = new Set(words(b));
  return A.every(x => wb.has(x)) || B.every(x => wa.has(x));
}

// Distance in metres between two { latitude, longitude } / [lat, lng] points.
function metres(p, ll) {
  if (!p || !ll) return 0;
  const dLat = (p.latitude - ll[0]) * 111320, dLng = (p.longitude - ll[1]) * 111320 * Math.cos(ll[0] * Math.PI / 180);
  return Math.hypot(dLat, dLng);
}

// The first result that is the spot: the same name, within `max` metres of the pin (when we know the pin).
function pickPlace(places, name, ll, max) {
  return (places || []).find(p => sameName(name, p.displayName && p.displayName.text) && (!ll || !p.location || metres(p.location, ll) <= (max || 600))) || null;
}

// Is this result the place the post named? Used when a new spot is pinned (extract.js, places.js), where a wrong guess puts
// it on the wrong street ("Festina" came back as Watches of Switzerland). Also forgives spacing and a letter or two
// ("Kettle" ~ "Kettl"). Names with nothing to compare (all in Chinese or Japanese on one side) pass.
function likelyName(a, b) {
  const x = words(a).join(''), y = words(b).join('');
  if (!x || !y || sameName(a, b)) return true;
  const [s, l] = x.length <= y.length ? [x, y] : [y, x];
  return s.length >= 5 && s.length / l.length >= .7 && l.includes(s);
}

module.exports = { sameName, likelyName, metres, pickPlace };
