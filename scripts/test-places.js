// node scripts/test-places.js  → checks the one-lookup-per-spot rules (api/_places.js) against a pretend Google:
// how many paid calls each feature makes, and at which price. No network, no key.
const assert = require('assert'), { Readable } = require('stream');
process.env.GOOGLE_MAPS_API_KEY = 'test'; process.env.SUPABASE_SERVICE_ROLE_KEY = 'test';

const PLACES = {
  lucali_place_id: { id: 'lucali_place_id', displayName: { text: 'Lucali' }, location: { latitude: 40.6818, longitude: -74.0003 }, formattedAddress: '575 Henry St, Brooklyn, NY 11231', photos: [{ name: 'places/lucali_place_id/photos/a' }],
    businessStatus: 'OPERATIONAL', nationalPhoneNumber: '(718) 858-4086', internationalPhoneNumber: '+1 718-858-4086', regularOpeningHours: { periods: [{ open: { day: 1, hour: 17, minute: 0 }, close: { day: 1, hour: 22, minute: 0 } }] } },
  theater_place_id: { id: 'theater_place_id', displayName: { text: 'BAM Harvey Theater' }, location: { latitude: 40.6886, longitude: -73.9790 }, formattedAddress: '651 Fulton St, Brooklyn, NY', photos: [] },
};
const TIER = { id: 0, photos: 0, location: 5, formattedAddress: 5, displayName: 17, businessStatus: 17, websiteUri: 20, regularOpeningHours: 20, nationalPhoneNumber: 20, internationalPhoneNumber: 20 };
let cost = 0, found = ['lucali_place_id'], down = false; const store = new Map();
const json = (x, status = 200) => new Response(JSON.stringify(x), { status, headers: { 'content-type': 'application/json' } });
global.fetch = async (u, o = {}) => {
  u = String(u); const h = new Headers(o.headers || {});
  if (u.includes('/auth/v1/user')) return json({ id: 'u1' });
  if (u.includes('/storage/v1/object/gphotos/')) {
    if (o.method === 'POST') { store.set(u, { type: h.get('content-type'), body: Buffer.from(o.body) }); return json({}); }
    const s = store.get(u); return s ? new Response(s.body, { headers: { 'content-type': s.type, 'last-modified': new Date().toUTCString() } }) : json({}, 404);
  }
  if (!u.startsWith('https://places.googleapis.com/v1/')) return json({});
  if (down) return json({ error: { message: 'Quota exceeded' } }, 429);
  if (u.includes('/media?')) { cost += 7; return new Response(Buffer.from('jpeg'), { headers: { 'content-type': 'image/jpeg' } }); }
  const mask = h.get('X-Goog-FieldMask').split(',');
  if (u.includes(':searchText')) { assert.deepEqual(mask, ['places.id'], 'a search must stay on the free tier'); return json({ places: found.map(id => ({ id })) }); }
  const p = PLACES[u.match(/places\/([^?]+)/)[1]];
  mask.forEach(f => assert(f in TIER, 'no known price for ' + f)); if (p) cost += Math.max(...mask.map(f => TIER[f]));
  return p ? json(Object.fromEntries(mask.filter(f => f in p).map(f => [f, p[f]]))) : json({ error: { message: 'Not found' } }, 404);
};
const call = (mod, { method = 'GET', url = '/', body } = {}) => new Promise((ok, no) => {
  const req = Readable.from(body ? [JSON.stringify(body)] : []); Object.assign(req, { method, url, headers: { authorization: 'Bearer x', referer: 'https://www.spottedinapp.com/' }, ...(body ? { body } : {}) });
  const res = { statusCode: 200, h: {}, setHeader(k, v) { this.h[k.toLowerCase()] = v; }, getHeader(k) { return this.h[k.toLowerCase()]; }, writeHead(c) { this.statusCode = c; return this; }, status(c) { this.statusCode = c; return this; }, json(x) { this.end(JSON.stringify(x)); }, end(b) { ok({ status: this.statusCode, how: this.h['x-photo'], json: (() => { try { return JSON.parse(String(b)); } catch (e) { return null; } })() }); } };
  Promise.resolve(require('../api/' + mod)(req, res)).catch(no);
});
const spent = async (want, f) => { cost = 0; const r = await f(); assert.equal(cost, want, 'cost $' + cost + ' per 1,000, expected $' + want); return r; };
const LL = [40.6818, -74.0003], pic = (n, id, more = '') => '/api/photo?q=' + n + ',%20Brooklyn&n=' + n + '&ll=' + LL + (id ? '&id=' + id : '') + more;

(async () => {
  const { CITIES } = require('../api/_shared'), { pinPlace } = require('../api/extract');
  // An AI-read spot: pin, hours, phone and place id in one lookup.
  const p = { name: 'Lucali', address: '575 Henry St' }; await spent(20, () => pinPlace(p, CITIES.nyc));
  assert.equal(p.gid, 'lucali_place_id'); assert.equal(p.lat, 40.6818); assert.deepEqual(p.hours.p, [[1, 1020, 1, 1320]]); assert.equal(p.hours.tel, '+17188584086');
  // The wrong branch: pin the address, keep no id or hours. The wrong name: keep the pin only.
  const q = { name: 'Lucali', address: '12 Main St' }; await spent(25, () => pinPlace(q, CITIES.nyc)); assert(q.lat && !q.gid && !q.hours);
  const w = { name: 'Thea' }; await spent(20, () => pinPlace(w, CITIES.nyc)); assert(w.lat && !w.gid && !w.hours);

  // Its photo: one download, then saved. `fresh` no longer skips the saved copy.
  assert.equal((await spent(7, () => call('photo', { url: pic('Lucali', p.gid) }))).how, 'google');
  assert.equal((await spent(0, () => call('photo', { url: pic('Lucali', p.gid, '&fresh=1') }))).how, 'saved');
  // Saved by name first; the id comes later and reuses that photo.
  store.clear(); assert.equal((await spent(24, () => call('photo', { url: pic('Lucali') }))).how, 'google');
  assert.equal((await spent(0, () => call('photo', { url: pic('Lucali', p.gid) }))).how, 'saved');
  // Never another place's photo; Google being down isn't saved as "no photo".
  found = ['theater_place_id']; assert.equal((await call('photo', { url: pic('Thea') })).status, 404);
  store.clear(); down = true; assert.equal((await call('photo', { url: pic('Lucali') })).status, 502); assert.equal(store.size, 0);

  // Hours: old apps send no id, new ones do. Both get the id back. Google down leaves the spot out, to be asked again.
  const hours = gid => call('hours', { method: 'POST', body: { spots: [{ id: 'a', q: 'Lucali, Brooklyn', n: 'Lucali', ll: LL, ...(gid ? { gid } : {}) }] } });
  assert.deepEqual((await hours()).json, { hours: {} }); down = false;
  found = ['theater_place_id', 'lucali_place_id']; assert.equal((await spent(40, () => hours())).json.hours.a.gid, 'lucali_place_id');
  assert.equal((await spent(20, () => hours('lucali_place_id'))).json.hours.a.ph, '(718) 858-4086');
  found = ['lucali_place_id']; assert.equal((await spent(20, () => hours('gone_place_id'))).json.hours.a.gid, 'lucali_place_id');
  // Reviews: the id of a saved spot.
  assert.equal((await spent(5, () => call('places', { method: 'POST', body: { action: 'find', q: 'Lucali', city: 'nyc', near: LL } }))).json.place.gid, 'lucali_place_id');

  // Test versions: saved photos only, nothing paid.
  store.clear(); await call('photo', { url: pic('Lucali') }); process.env.VERCEL_ENV = 'preview';
  assert.equal((await spent(0, () => call('photo', { url: pic('Lucali') }))).how, 'saved');
  assert.equal((await spent(0, () => call('photo', { url: pic('Other') }))).status, 503); assert.equal((await spent(0, () => hours())).status, 503);
  assert.equal((await call('photo', { url: '/api/photo?probe=1' })).status, 204);
  console.log('ok');
})().catch(e => { console.error(e); process.exit(1); });
