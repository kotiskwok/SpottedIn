// Offline checks for api/_bookfind.js (fetch is mocked with pages copied from real restaurant sites). Run: node scripts/test-bookfind.js
const B = require('../api/_bookfind.js');
const assert = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const V = B.venueLink;
assert(V('https://resy.com/cities/ny/venues/dhamaka'), 'resy venue');
assert(!V('https://resy.com/'), 'resy home rejected');
assert(V('https://www.opentable.com/r/le-bernardin-new-york'), 'opentable /r/');
assert(V('https://www.opentable.com/restref/client?rid=1234'), 'opentable restref');
assert(!V('https://www.opentable.com/'), 'opentable home rejected');
assert(V('https://www.sevenrooms.com/reservations/carbone'), 'sevenrooms');
assert(V('https://www.exploretock.com/atomix'), 'tock');
assert(V('https://book.chope.co/booking?rid=burntends1907sg'), 'chope');
assert(V('https://www.tablecheck.com/en/shops/ho-lee-fook/reserve'), 'tablecheck');
assert(!V('https://www.yelp.com/biz/foo'), 'yelp biz page rejected');
assert(V('https://www.yelp.com/reservations/foo-new-york'), 'yelp reservations');
assert(!V('https://linktr.ee/foo'), 'linktree not a booking link');

// Mocked web
const pages = {
  'https://www.foorestaurant.com/': `<html><a href="/reservations">Reservations</a><a href="https://www.instagram.com/foo.nyc/">ig</a></html>`,
  'https://www.foorestaurant.com/reservations': `<html><script src="//www.opentable.com/widget/reservation/loader?rid=98765&type=standard"></script></html>`,
  'https://www.instagram.com/barbaz/': `<html><script>{"biography":"hi","external_url":"https:\\/\\/linktr.ee\\/barbaz","bio_links":[]}</script></html>`,
  'https://linktr.ee/barbaz': `<html><a href="https://resy.com/cities/ny/venues/bar-baz"><p>Book a table</p></a><a href="https://www.ubereats.com/x">Order</a></html>`,
  'https://www.groupsite.com/': `<html><a href="https://resy.com/cities/ny/venues/alpha">Alpha</a><a href="https://resy.com/cities/ny/venues/beta-bistro">Beta Bistro</a></html>`,
  'https://www.qux.com/': `<html><script>SevenroomsWidget.init({ venueId: 'quxnyc', triggerId: 'x' })</script></html>`,
  'https://www.instagram.com/p/ABC123/embed/captioned/': `<div class="Caption"><a class="CaptionUsername">blogger</a> amazing dinner at @zing.dumplings 🥟 </div>`,
  'https://www.instagram.com/zing.dumplings/': `<a href="https://l.instagram.com/?u=https%3A%2F%2Fwww.exploretock.com%2Fzing&e=AT">link</a>`,
};
global.fetch = async (url) => { const t = pages[url]; if (t == null) return { ok: false, headers: new Map(), text: async () => '' };
  return { ok: true, url, headers: { get: () => 'text/html' }, text: async () => t }; };
(async () => {
  let r = await B.crawlBooking({ name: 'Foo', site: 'https://www.foorestaurant.com/', deadline: 14000 });
  assert(r.url === 'https://www.opentable.com/restref/client?rid=98765', 'website → reservations page → OpenTable widget: ' + JSON.stringify(r));
  r = await B.crawlBooking({ name: 'Bar Baz', site: 'https://www.instagram.com/barbaz/', deadline: 14000 });
  assert(r.url === 'https://resy.com/cities/ny/venues/bar-baz' && r.via === 'link in bio', 'Instagram website → Linktree → Resy: ' + JSON.stringify(r));
  r = await B.crawlBooking({ name: 'Beta Bistro', site: 'https://www.groupsite.com/', deadline: 14000 });
  assert(/beta-bistro/.test(r.url || ''), 'group site picks the matching venue: ' + JSON.stringify(r));
  r = await B.crawlBooking({ name: 'Gamma', site: 'https://www.groupsite.com/', deadline: 14000 });
  assert(!r.url && r.candidates.length === 2, 'group site with no name match hands candidates to Claude: ' + JSON.stringify(r));
  r = await B.crawlBooking({ name: 'Qux', site: 'https://www.qux.com/', deadline: 14000 });
  assert(r.url === 'https://www.sevenrooms.com/reservations/quxnyc', 'SevenRooms widget: ' + JSON.stringify(r));
  r = await B.crawlBooking({ name: 'Zing Dumplings', site: '', srcUrl: 'https://www.instagram.com/p/ABC123/', deadline: 14000 });
  assert(r.url === 'https://www.exploretock.com/zing', 'post @mention → IG bio (l.instagram.com) → Tock: ' + JSON.stringify(r));
  r = await B.crawlBooking({ name: 'Nothing Here', site: 'https://nope.example/', deadline: 14000 });
  assert(!r.url && !r.candidates.length, 'nothing found → falls through: ' + JSON.stringify(r));
})();
setTimeout(async () => {
  const pages2 = { 'https://linktr.ee/restaurant_pearlmorissette': ['https://schema.org/','https://www.exploretock.com/pearlmorissette/','https://app.tableup.com/r/2860/home','https://mailchi.mp/cf517feb27cc/private-dining-events','https://www.exploretock.com/pearlmorissetteevents','https://www.exploretock.com/pearlmorissette/faq','https://restaurantpearlmorissette.com/approach'].map(u => `"url":"${u.replace(/\//g,'\\/')}"`).join(',') };
  global.fetch = async (url) => { const t = pages2[url]; if (t == null) return { ok: false, headers: { get: () => '' }, text: async () => '' }; return { ok: true, url, headers: { get: () => 'text/html' }, text: async () => t }; };
  const r = await B.crawlBooking({ name: 'Restaurant Pearl Morissette', site: 'https://linktr.ee/restaurant_pearlmorissette', deadline: 14000 });
  assert(r.url === 'https://www.exploretock.com/pearlmorissette/', 'real Linktree (Pearl Morissette) → Tock: ' + JSON.stringify(r));
}, 500);
setTimeout(async () => {
  const pages3 = { 'https://www.sqsite.com/': '<a href="/reservations">Reservations</a>', 'https://www.sqsite.com/reservations': '<script src="https://widgets.resy.com/embed.js"></script><script>resyWidget.addButton(document.getElementById("resyButton-x"), {"venueId": 1234, "apiKey": "k"})</script>' };
  global.fetch = async (url) => { const t = pages3[url]; if (t == null) return { ok: false, headers: { get: () => '' }, text: async () => '' }; return { ok: true, url, headers: { get: () => 'text/html' }, text: async () => t }; };
  const r = await B.crawlBooking({ name: 'Sq', site: 'https://www.sqsite.com/', deadline: 14000 });
  assert(r.url === 'https://www.sqsite.com/reservations' && r.platform === 'Website', 'Resy widget on own Reservations page → that page: ' + JSON.stringify(r));
}, 1000);
setTimeout(async () => {
  const pages4 = { 'https://burntends.com.sg/': '<a href="https://burntends.com.sg/burnt-ends-restaurant/">Burnt Ends Restaurant</a><a href="https://burntends.com.sg/product/burnt-ends-book/" class="elementor-item">Burnt Ends Book</a><a href="https://burntends.com.sg/reservations/" class="elementor-item">Reservations</a><a href="https://www.instagram.com/burntends.sg/?hl=en">ig</a>',
    'https://burntends.com.sg/reservations/': '<iframe loading="lazy" src="https://www.restaurants.sg/modules/booking/book_form_section.php?bkrestaurant=SG_SG_R_BurntEnds&amp;bktracking=WEBSITE&amp;title=Burnt%20Ends" name="test"></iframe>' };
  global.fetch = async (url) => { const t = pages4[url]; if (t == null) return { ok: false, headers: { get: () => '' }, text: async () => '' }; return { ok: true, url, headers: { get: () => 'text/html' }, text: async () => t }; };
  const r = await B.crawlBooking({ name: 'Burnt Ends', site: 'https://burntends.com.sg/', deadline: 14000 });
  assert(r.url === 'https://burntends.com.sg/reservations/', 'real site (Burnt Ends SG) → its Reservations page with booking form: ' + JSON.stringify(r));
}, 1500);
