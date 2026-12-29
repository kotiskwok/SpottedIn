// node scripts/test-branches.js  → checks how a place's other locations are found (branchesOf in api/_match.js, 'branches' in
// api/places.js) against a pretend Google. No network, no key.
const assert = require('assert');
process.env.GOOGLE_MAPS_API_KEY = 'test';
const { siteKey, branchesOf } = require('../api/_match');
assert.equal(siteKey('https://www.lindustriebk.com/menu'), 'lindustriebk.com');
assert.equal(siteKey('https://locations.chipotle.com/ny'), siteKey('http://chipotle.com'));
assert.equal(siteKey('https://www.dishoom.co.uk/soho'), 'dishoom.co.uk'); assert.notEqual(siteKey('https://a.co.uk'), siteKey('https://b.co.uk'));
assert.notEqual(siteKey('https://instagram.com/joes'), siteKey('https://instagram.com/other')); assert.equal(siteKey('https://instagram.com'), '');
assert.notEqual(siteKey('https://a.square.site'), siteKey('https://b.square.site')); assert.equal(siteKey(undefined), '');

const place = (id, name, latitude, longitude, websiteUri, businessStatus = 'OPERATIONAL') => ({ id, displayName: { text: name }, formattedAddress: id + ' St, New York, NY 10001, USA', location: { latitude, longitude }, websiteUri, businessStatus });
const W = 'https://www.joespizzanyc.com', home = [40.73055, -74.00215];
const list = [place('main', "Joe's Pizza", 40.7306, -74.0021, W), place('bway', "Joe's Pizza Broadway", 40.7547, -73.987, W + '/broadway'), place('wburg', "Joe's Pizza", 40.7168, -73.9587, 'http://joespizzanyc.com/'),
  place('stranger', "Joe's Pizza", 40.65, -73.95, 'https://joesbrooklyn.com'), place('nosite', "Joe's Pizza", 40.66, -73.9), place('shut', "Joe's Pizza", 40.70, -73.99, W, 'CLOSED_PERMANENTLY'),
  place('counter', "Joe's Pizza Window", 40.7307, -74.0022, W), place('other', 'Prince Street Pizza', 40.723, -73.9945, W)];
assert.deepEqual(branchesOf(list, "Joe's Pizza", home).map(p => p.id), ['bway', 'wburg']);
assert.deepEqual(branchesOf(list, "Joe's Pizza", [40.5, -74.2]), []);                       // nothing at the pin to compare with
assert.deepEqual(branchesOf([place('a', 'Feste', 40.72, -74), place('b', 'Feste', 40.75, -74)], 'Feste', [40.72, -74]), []); // no website

const shared = require('../api/_shared'); shared.requireUser = async () => ({ id: 'u' });
const handler = require('../api/places');
const call = async (body, answers) => { const asked = []; global.fetch = async (u, o) => { asked.push([String(u).split('/v1/')[1], JSON.parse(o.body)]); return new Response(JSON.stringify(answers.shift()), { headers: { 'content-type': 'application/json' } }); };
  const res = { setHeader() {}, end(x) { this.out = JSON.parse(x); } }; await handler({ method: 'POST', url: '/api/places', headers: { authorization: 'Bearer t' }, body }, res); return { out: res.out, asked }; };
const auto = (...n) => ({ suggestions: n.map(t => ({ placePrediction: { placeId: t, structuredFormat: { mainText: { text: t } } } })) });
(async () => {
  let r = await call({ action: 'branches', name: 'Thai Diner', city: 'nyc', ll: home }, [auto('Thai Diner', 'Thai Villa')]);
  assert.deepEqual(r.out, { locs: [] }); assert.equal(r.asked.length, 1);                     // one location: only the cheap call
  r = await call({ action: 'branches', name: "Joe's Pizza", city: 'nyc', ll: home }, [auto("Joe's Pizza", "Joe's Pizza"), { places: list }]);
  assert.deepEqual(r.out.locs.map(x => x.address), ['bway St', 'wburg St']); assert.equal(r.asked.length, 2);
  const many = Array.from({ length: 20 }, (_, i) => place('n' + i, "Joe's Pizza", 40.6 + i * .01, -73.9, W));
  r = await call({ action: 'branches', name: "Joe's Pizza", city: 'nyc', ll: home }, [auto("Joe's Pizza", "Joe's Pizza"), { places: many, nextPageToken: 'x' }, { places: list }]);
  assert.equal(r.asked.length, 3); assert.equal(r.asked[2][1].pageToken, 'x'); assert.equal(r.out.locs.length, 22);
  console.log('ok');
})().catch(e => { console.error(e); process.exit(1); });
