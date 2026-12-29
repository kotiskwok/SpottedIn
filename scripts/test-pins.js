// node scripts/test-pins.js  → checks how AI-read spots are pinned (pinPlace in api/extract.js) against a pretend Google:
// a result with another name is marked so the app asks first. No network, no key.
const assert = require('assert');
process.env.GOOGLE_MAPS_API_KEY = 'test';
const { likelyName } = require('../api/_match'), { pinPlace } = require('../api/extract'), { CITIES } = require('../api/_shared');

const yes = [['Kettle', 'Kettl'], ['Devoción', 'Devoción Williamsburg'], ['Fishs Eddy', 'Fishs Eddy'], ['天鴻燒鵝飯店', 'Tin Hung'], ['Zao Bawang (早霸王粥麵檔)', 'Zao Ba Wang']];
const no = [['Festina', 'Watches of Switzerland'], ['Festina', 'Feste'], ['King', 'Kings Kitchen'], ['Thea', 'BAM Harvey Theater']];
yes.forEach(([a, b]) => assert(likelyName(a, b), a + ' ~ ' + b)); no.forEach(([a, b]) => assert(!likelyName(a, b), a + ' ≠ ' + b));

const place = (name, address, latitude, longitude) => ({ displayName: { text: name }, formattedAddress: address, location: { latitude, longitude } });
let answers = [], asked = 0;
global.fetch = async () => { asked++; return new Response(JSON.stringify({ places: answers.shift() || [] }), { headers: { 'content-type': 'application/json' } }); };
const pin = async (p, ...a) => { answers = a; asked = 0; await pinPlace(p, CITIES.nyc); return p; };
const watches = place('Watches of Switzerland', '60 Greene St, New York, NY 10012, USA', 40.72288, -74.00091), feste = place('Feste', '39 1/2 Crosby St, New York, NY 10013, USA', 40.72116, -73.99911);

(async () => {
  let p = await pin({ name: 'Festina', neighborhood: 'SoHo' }, [watches]);
  assert.deepEqual(p.match, { name: 'Watches of Switzerland', address: '60 Greene St', same: false }); assert.equal(p.lat, 40.72288);
  // The right shop further down the same answer wins, with no second search.
  p = await pin({ name: 'Feste', neighborhood: 'SoHo' }, [watches, feste]); assert.equal(p.lat, 40.72116); assert.equal(p.match.same, true); assert.equal(asked, 1);
  // A street address from the post is trusted, whatever Google calls the place there.
  p = await pin({ name: 'Festina', address: '60 Greene St' }, [watches]); assert.equal(p.match.same, true); assert.equal(asked, 1);
  // Another branch: the address itself is pinned.
  p = await pin({ name: 'Feste', address: '551 Driggs Ave' }, [feste], [place('551 Driggs Ave', '551 Driggs Ave, Brooklyn, NY 11211, USA', 40.71708, -73.95622)]); assert.equal(p.lat, 40.71708); assert(!p.match); assert.equal(asked, 2);
  p = await pin({ name: 'Nowhere' }, []); assert(p.lat == null && !p.match);
  console.log('ok');
})().catch(e => { console.error(e); process.exit(1); });
