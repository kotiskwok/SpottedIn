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

// Which business a website belongs to, to tell a chain's branches from strangers with the same name ("Joe's Pizza"):
// the domain, plus the account name on sites many businesses share (instagram.com/lindustrie).
const SHARED = /(^|\.)(instagram|facebook|linktr|toasttab|yelp|tiktok|resy|opentable|google|linkedin|ubereats|doordash|grubhub|sevenrooms|exploretock|openrice)\.[a-z.]+$/;
const HOSTED = /\.(square\.site|myshopify\.com|wixsite\.com|blogspot\.com|wordpress\.com|weebly\.com|business\.site|squarespace\.com|netlify\.app|github\.io)$/;
function siteKey(url) {
  let u; try { u = new URL(url); } catch (e) { return ''; }
  const host = u.hostname.toLowerCase().replace(/^www\./, ''), seg = u.pathname.split('/').filter(Boolean)[0] || '';
  if (SHARED.test(host)) return seg ? host + '/' + seg.toLowerCase() : '';
  if (HOSTED.test(host)) return host;
  const p = host.split('.'), two = p.length > 2 && p[p.length - 1].length === 2 && /^(co|com|org|net|gov|edu|ac)$/.test(p[p.length - 2]);
  return p.slice(two ? -3 : -2).join('.');
}

// The other branches of a saved place, from Google results: open for business, called the same and on the same website as the
// place at the pin. Without a website to compare, nothing is returned: a missing pin is better than a wrong one.
function branchesOf(places, name, ll, gid) {
  const near = (places || []).filter(p => p.location && (gid && p.id === gid || sameName(name, p.displayName && p.displayName.text) && metres(p.location, ll) <= 300))
    .sort((a, b) => (b.id === gid) - (a.id === gid) || metres(a.location, ll) - metres(b.location, ll))[0];
  const site = near && siteKey(near.websiteUri); if (!site) return [];
  const out = [];
  places.forEach(p => {
    if (!p.location || p.id === near.id || (p.businessStatus && p.businessStatus !== 'OPERATIONAL') || siteKey(p.websiteUri) !== site || !sameName(name, p.displayName && p.displayName.text)) return;
    // The bakery counter inside the same shop isn't another location.
    if ([ll, [near.location.latitude, near.location.longitude], ...out.map(o => [o.location.latitude, o.location.longitude])].every(x => metres(p.location, x) > 60)) out.push(p);
  });
  return out;
}

module.exports = { siteKey, branchesOf, sameName, likelyName, metres, pickPlace };
