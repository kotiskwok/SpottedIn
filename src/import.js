// Import from Google Maps: reads the file Google Takeout makes of someone's saved places (Your Account or Add a Spot →
// Import from Google Maps). No AI. Everything is read on the device; only Google place ids go to /api/places ("pin"),
// which answers with where each one is and what kind of place it is.
//  - Saved lists are CSVs, one per list: Title, Note, URL, (Tags,) Comment. The links have no coordinates, but they hold
//    the place's two-part feature id (!1s0x…:0x…), which is its Google place id written another way (placeIdOf).
//  - Starred places can be GeoJSON with coordinates and a google_maps_url.
// Column names and file names come in the person's own language, so nothing here depends on them.
// Mixed into Component like lists.js; values come from impVals(), the sheet is ImportSheet in view.js.
"use strict";

const NYCImport = (() => {
  const MAX_ENTRY = 25e6;
  // "0x89c259a9b3117469:0xd134e199a405a163" → "ChIJaXQRs6lZwokRY6EFpJnhNNE": the two numbers, little-endian, in a small protobuf.
  function placeIdOf(url) {
    const m = String(url || '').match(/(0x[0-9a-f]{1,16})(?::|%3A)(0x[0-9a-f]{1,16})/i); if (!m) return '';
    const b = new Uint8Array(20), v = new DataView(b.buffer);
    b[0] = 0x0a; b[1] = 0x12; b[2] = 0x09; b[11] = 0x11;
    v.setBigUint64(3, BigInt(m[1]), true); v.setBigUint64(12, BigInt(m[2]), true);
    return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  const okLL = (lat, lng) => isFinite(lat) && isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && !(lat === 0 && lng === 0);
  // Dropped pins: /maps/search/40.71,-73.99 or ?q=40.71,-73.99
  function pinOf(url) {
    let u = String(url || ''); try { u = decodeURIComponent(u); } catch (e) {}
    const m = u.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/) || u.match(/(?:\/search\/|[?&](?:q|query)=)\s*(-?\d+(?:\.\d+)?),\s*\+?(-?\d+(?:\.\d+)?)/);
    return m && okLL(+m[1], +m[2]) ? [+m[1], +m[2]] : null;
  }
  const isMaps = u => /^https?:\/\/((www\.)?google\.[a-z.]+\/maps|maps\.google\.[a-z.]+|maps\.app\.goo\.gl|goo\.gl\/maps)/i.test(String(u || '').trim());
  function nameOf(url) {
    const m = String(url || '').match(/\/maps\/place\/([^/@?#]+)/i); if (!m) return '';
    const s = m[1].replace(/\+/g, ' '); try { return decodeURIComponent(s).trim(); } catch (e) { return s.trim(); }
  }
  function csvRows(text) {
    const rows = []; let row = [], cell = '', q = false; const s = text.replace(/^\uFEFF/, '');
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (q) { if (c !== '"') cell += c; else if (s[i + 1] === '"') { cell += '"'; i++; } else q = false; }
      else if (c === '"') q = true;
      else if (c === ',') { row.push(cell); cell = ''; }
      else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
      else if (c !== '\r') cell += c;
    }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    return rows;
  }
  const item = (name, note, url, ll, address) => ({ name: String(name || '').replace(/\s+/g, ' ').trim(), note: String(note || '').trim(), url: String(url || '').trim(), gid: placeIdOf(url), ll: ll || pinOf(url), address: String(address || '').trim() });
  function fromCsv(text) {
    return csvRows(text).map(r => {
      const u = r.findIndex(isMaps); if (u < 1) return null; // the header, a list description, or a saved link that isn't a place
      const after = r.slice(u + 1), comment = after[after.length - 1] || ''; // Tags come before Comment
      return item(r[0].trim() || nameOf(r[u]), [u > 1 ? r[1] : '', comment].map(x => x.trim()).filter((x, i, a) => x && a.indexOf(x) === i).join('\n'), r[u]);
    }).filter(Boolean);
  }
  function fromJson(text) {
    let j = null; try { j = JSON.parse(text); } catch (e) { return []; }
    return ((j && Array.isArray(j.features) && j.features) || []).map(f => {
      const p = (f && f.properties) || {}, url = p.google_maps_url || p['Google Maps URL'] || '';
      // Home, work and other labelled addresses have no Maps link, and reviews carry a rating: neither is a saved place.
      if (!isMaps(url) || Object.keys(p).some(k => /rating/i.test(k))) return null;
      const l = (Array.isArray(p.location) ? p.location[0] : p.location) || p.Location || {}, c = (f.geometry && f.geometry.coordinates) || [];
      const name = l.name || l['Business Name'] || p.Title || p.name || nameOf(url);
      return item(name, p.Comment || '', url, okLL(+c[1], +c[0]) && c.length > 1 ? [+c[1], +c[0]] : null, l.address || l.Address || '');
    }).filter(Boolean);
  }
  // Only the parts of the zip that matter are read, so a full Takeout of any size works.
  async function zipEntries(file) {
    const at = async (a, n) => new DataView(await file.slice(a, a + n).arrayBuffer());
    const from = Math.max(0, file.size - 65558), tail = await at(from, 65558);
    let e = tail.byteLength - 22; while (e >= 0 && tail.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw new Error('zip');
    const size = tail.getUint32(e + 12, true), start = tail.getUint32(e + 16, true);
    if (start === 0xffffffff) throw new Error('zip');
    const dir = await at(start, size), out = [];
    for (let o = 0; o + 46 <= dir.byteLength && dir.getUint32(o, true) === 0x02014b50;) {
      const n = dir.getUint16(o + 28, true), name = new TextDecoder().decode(new Uint8Array(dir.buffer, o + 46, n));
      out.push({ name, method: dir.getUint16(o + 10, true), packed: dir.getUint32(o + 20, true), size: dir.getUint32(o + 24, true), at: dir.getUint32(o + 42, true) });
      o += 46 + n + dir.getUint16(o + 30, true) + dir.getUint16(o + 32, true);
    }
    const read = async x => {
      const h = await at(x.at, 30), begin = x.at + 30 + h.getUint16(26, true) + h.getUint16(28, true), body = file.slice(begin, begin + x.packed);
      if (x.method === 0) return body.text();
      if (x.method !== 8) throw new Error('zip');
      if (typeof DecompressionStream === 'undefined') throw new Error('unzip');
      return new Response(body.stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
    };
    return out.filter(x => /\.(csv|json)$/i.test(x.name) && x.size < MAX_ENTRY).map(x => ({ name: x.name, text: () => read(x) }));
  }
  // Files (a Takeout zip, or the CSV / JSON files in it) → [{ name, items }], one per list that has places in it.
  async function read(files) {
    const parts = [];
    for (const f of files) {
      const zip = /\.zip$/i.test(f.name) || /zip/.test(f.type || '');
      if (zip) parts.push(...await zipEntries(f)); else if (f.size < MAX_ENTRY) parts.push({ name: f.name, text: () => f.text() });
    }
    const lists = [];
    for (const p of parts) {
      const t = await p.text(), items = /^\s*[{[]/.test(t.slice(0, 50)) ? fromJson(t) : fromCsv(t);
      if (items.length) lists.push({ name: p.name.split('/').pop().replace(/\.(csv|json)$/i, '').trim() || 'Saved Places', items });
    }
    return lists;
  }
  return { read, placeIdOf, fromCsv, fromJson };
})();
window.NYCImport = NYCImport;

// List names show in the app's Title Case ("Want to go" → "Want to Go"): small words stay lowercase unless first or last.
const IMP_SMALL = /^(a|an|the|and|but|or|nor|for|to|of|in|on|at|by|as|if|from|with|into)$/i;
const impTitle = s => String(s || '').split(' ').map((w, i, a) => i && i < a.length - 1 && IMP_SMALL.test(w) ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1)).join(' ');

const IMP_MAX = 1000, IMP_BATCH = 20, IMP_SHOW = 60;
// Places people save on Google Maps that aren't food, shops or attractions, even when they have a café inside.
const IMP_OTHER = /^(lodging|hotel|resort_hotel|hostel|motel|airport|train_station|subway_station|transit_station|gym|spa|hospital|school|university|church|place_of_worship|gas_station|car_repair|bank)$/;

Object.assign(Component.prototype, {
  impOpen() {
    if (this.state.auth !== 'signedIn') { this.toast('Sign in to import your saved places.'); return; }
    this.setState({ imp: { step: 'start', msg: '', busy: false }, addOpen: false, acctOpen: false });
  },
  impSet(patch) { this.setState(st => st.imp ? { imp: { ...st.imp, ...patch } } : null); },
  impClose() { this._impRun = (this._impRun || 0) + 1; this.setState({ imp: null }); },
  async impFiles(files) {
    const list = [...(files || [])]; if (!list.length || !this.state.imp || this.state.imp.busy) return;
    const run = this._impRun = (this._impRun || 0) + 1;
    this.impSet({ busy: true, msg: '' });
    let lists = null, why = '';
    try { lists = await NYCImport.read(list); } catch (e) { why = e && e.message; }
    if (this._impRun !== run) return;
    if (!lists) { this.impSet({ busy: false, msg: why === 'unzip' ? 'This phone can’t open zip files here.\nTap the zip in Files first, then choose the files in its Saved folder.' : 'Couldn’t open that file.\nChoose the zip Google sent you.' }); return; }
    if (!lists.length) { this.impSet({ busy: false, msg: 'No saved places in that file.\nMake sure Saved is ticked in Google Takeout.' }); return; }
    this.impSet({ busy: false, msg: '', step: 'lists', lists: lists.sort((a, b) => b.items.length - a.items.length).map((l, i) => ({ ...l, key: i, on: true })) });
  },
  // The ticked lists' places, each once, without the ones already on a map.
  impWanted(lists) {
    const s = this.state, mine = [...s.places, ...(s.otherPlaces || [])], gids = new Set(mine.map(p => p.gid).filter(Boolean)), urls = new Set(mine.map(p => p.url).filter(Boolean));
    const seen = new Set(), out = []; let had = 0;
    (lists || []).filter(l => l.on).forEach(l => l.items.forEach(x => {
      const k = x.gid || x.url || x.name; if (seen.has(k)) return; seen.add(k);
      if ((x.gid && gids.has(x.gid)) || urls.has(x.url)) { had++; return; }
      out.push(x);
    }));
    return { items: out.slice(0, IMP_MAX), more: Math.max(0, out.length - IMP_MAX), had };
  },
  impCat(types) {
    const t = types || [], soft = /^(store|food_store|food|market)$/, last = x => SIGHT_SOFT.test(x);
    const hit = l => { for (const x of l) { const c = this.gCat([x]); if (c) return c; } return null; };
    if (t.some(x => IMP_OTHER.test(x)) && !this.gCat(t.slice(0, 1))) return null;
    if (t.some(x => SIGHT_TYPE.test(x))) return this.gCat(t);
    return hit(t.filter(x => !soft.test(x) && !last(x))) || hit(t.filter(x => soft.test(x))) || hit(t.filter(last));
  },
  // A starred place from the older JSON file comes with coordinates but no type: go by its name.
  impCatName(n) {
    const has = id => this.state.cats.some(c => c.id === id) ? id : null, t = String(n || '');
    return /\b(coffee|caf[eé]|espresso|roasters?|tea|matcha)(?![a-z])/i.test(t) ? has('coffee') : /\b(bakery|p[aâ]tisserie|boulangerie|bagels?|donuts?|doughnuts?)\b/i.test(t) ? has('bakery')
      : /\b(restaurant|pizza|pizzeria|ramen|sushi|noodles?|grill|bar|pub|bistro|trattoria|osteria|izakaya|diner|taqueria|bbq|kitchen|dumplings?|tavern|brasserie)\b/i.test(t) ? has('food')
      : /\b(museum|zoo|aquarium|botanic(al)? gardens?|observatory)\b/i.test(t) ? (this.state.cats.find(isSight) || {}).id || null : null;
  },
  async impPins(ids, token) {
    const ac = new AbortController(), t = setTimeout(() => ac.abort(), 25000);
    try {
      const r = await fetch(API('/api/places'), { method: 'POST', signal: ac.signal, headers: { 'content-type': 'application/json', authorization: 'Bearer ' + token }, body: JSON.stringify({ action: 'pin', ids }) });
      const j = await r.json().catch(() => null); return r.ok && j && j.places ? j : null;
    } catch (e) { return null; } finally { clearTimeout(t); }
  },
  async impFind() {
    const im = this.state.imp; if (!im || im.busy) return;
    const { items, more, had } = this.impWanted(im.lists);
    if (!items.length) { this.impSet({ msg: had ? 'These are all on your map already.' : 'Tick a list first.' }); return; }
    const run = this._impRun = (this._impRun || 0) + 1, stop = () => this._impRun !== run;
    this.impSet({ step: 'find', done: 0, total: items.length, msg: '' });
    const token = window.NYCSync && NYCSync.getToken ? await NYCSync.getToken() : null; if (stop()) return;
    const found = {}; let queue = [...new Set(items.filter(x => x.gid).map(x => x.gid))], waits = 0, bad = 0;
    const plain = items.filter(x => !x.gid).length, asked = queue.length; let answered = 0;
    while (queue.length) {
      const jobs = [queue.slice(0, IMP_BATCH), queue.slice(IMP_BATCH, IMP_BATCH * 2)].filter(b => b.length), res = await Promise.all(jobs.map(b => this.impPins(b, token)));
      if (stop()) return;
      const again = [];
      res.forEach((r, i) => { if (!r) { again.push(...jobs[i]); return; } Object.assign(found, r.places); again.push(...(r.later || [])); });
      queue = [...again, ...queue.slice(jobs.flat().length)]; answered = asked - queue.length;
      this.impSet({ done: plain + answered });
      // Google busy, or no connection: wait a little and carry on; give up after a few tries that got nowhere.
      if (again.length) {
        bad = again.length === jobs.flat().length ? bad + 1 : 0;
        if (bad >= 3 || ++waits > 20) { this.impSet({ step: 'lists', msg: 'Couldn’t look up your places right now.\nTry again in a bit.' }); return; }
        await new Promise(ok => setTimeout(ok, bad ? 2500 * bad : 4000)); if (stop()) return;
      }
    }
    const mine = [...this.state.places, ...(this.state.otherPlaces || [])], rows = [], lost = []; let dup = had;
    items.forEach((x, i) => {
      const g = x.gid ? found[x.gid] : null, ll = g ? [r5(g.lat), r5(g.lng)] : x.ll ? [r5(x.ll[0]), r5(x.ll[1])] : null, name = x.name || (g && g.address) || 'Dropped Pin';
      if (!ll) { lost.push(name); return; }
      const city = cityAt(ll) || CUR.id, full = (g && g.full) || x.address, town = (g && g.town) || townOf(full).split(',')[0];
      const area = city === CUR.id ? hoodAt(ll) || (g && g.hood) || town || CUR.short : hoodFor(city, ll, full) || (g && g.hood) || town || CITIES[city].q || '';
      const p = { name, city, area, lat: ll[0], lng: ll[1], url: x.url, source: 'gmaps', address: (g && g.address) || x.address.split(',')[0] || '', note: x.note, noteBy: noteTag('me', x.note), ...(x.gid && g ? { gid: g.gid || x.gid } : {}) };
      if (mine.some(q => sameSpot(q, p)) || rows.some(r => sameSpot(r.p, p))) { dup++; return; }
      const cat = g ? this.impCat(g.types) : this.impCatName(name);
      rows.push({ key: i, p, full, cat, sure: !!cat, on: !!cat });
    });
    this.impSet({ step: 'review', rows, lost, had: dup, more, showA: IMP_SHOW, showB: IMP_SHOW, msg: '' });
  },
  impRow(key, ch) { this.impSet({ rows: this.state.imp.rows.map(r => r.key === key ? { ...r, ...ch(r) } : r) }); },
  impAnyCat() { const c = this.state.cats; return (c.find(x => x.id === 'food') || c[0] || {}).id; },
  impAdd() {
    const im = this.state.imp, pick = im && im.rows ? im.rows.filter(r => r.on) : []; if (!pick.length) return;
    const t = Date.now(), made = pick.map((r, i) => ({ id: 'p' + t + 'g' + i, ...r.p, cat: r.cat || this.impAnyCat(), order: [], reserve: '', price: 0, visited: false, via: 'import' }));
    // One note per Coming Soon city, not one per spot.
    const seen = new Set(); pick.forEach(r => { const k = this.cityKey(r.p.city, { address: r.full }); if (!seen.has(k)) { seen.add(k); this.cityDemand(r.p.city, { address: r.full }, 'save'); } });
    const here = made.filter(p => p.city === CUR.id), there = made.filter(p => p.city !== CUR.id), cities = new Set(there.map(p => p.city));
    this.setState(st => ({ imp: null, tab: 'map', mapCats: [], selId: null, places: [...here, ...st.places], otherPlaces: [...there, ...(st.otherPlaces || [])] }),
      () => setTimeout(() => { if (this.maps && here.length) { this.maps.main.map.invalidateSize(); this.fit(this.maps.main, here, { padding: [70, 70], maxZoom: 15 }); } }, 120));
    const n = made.length, one = [...cities][0];
    this.toast('Added ' + n + (n === 1 ? ' spot' : ' spots') + ' from Google Maps!!' + (!there.length ? '' : '\n' + there.length + (cities.size === 1 ? (there.length === 1 ? ' is' : ' are') + ' on your ' + CITIES[one].name + ' map.' : (there.length === 1 ? ' is' : ' are') + ' on your other city maps.')));
  },
  impVals() {
    const s = this.state, im = s.imp, open = { openImport: () => this.impOpen(), canImport: s.auth === 'signedIn' && !s.addTarget };
    if (!im) return { ...open, imp: null };
    const v = { step: im.step, msg: im.msg || '', busy: !!im.busy, close: () => this.impClose(), takeout: () => window.open('https://takeout.google.com/', '_blank'),
      onFiles: e => { const f = [...(e.target.files || [])]; e.target.value = ''; this.impFiles(f); } };
    if (im.step === 'lists') {
      const w = this.impWanted(im.lists);
      Object.assign(v, { had: w.had, more: w.more, n: w.items.length, find: () => this.impFind(), back: () => this.impSet({ step: 'start', msg: '' }),
        lists: im.lists.map(l => ({ key: l.key, name: impTitle(l.name), n: l.items.length, on: l.on, toggle: () => this.impSet({ msg: '', lists: this.state.imp.lists.map(x => x.key === l.key ? { ...x, on: !x.on } : x) }) })) });
    }
    if (im.step === 'find') Object.assign(v, { done: im.done, total: im.total });
    if (im.step === 'review') {
      const row = r => { const c = s.cats.find(x => x.id === r.cat), ci = CITIES[r.p.city]; return { key: r.key, name: r.p.name, on: r.on, cat: r.cat || '', emoji: c ? emo(c) : '📍', bg: c ? c.color : '#A9ADC2',
        sub: [r.p.area, r.p.city !== CUR.id && ci && ci.name !== r.p.area ? ci.name : ''].filter(Boolean).join(' · '),
        toggle: () => this.impRow(r.key, x => ({ on: !x.on, cat: x.cat || (!x.on ? this.impAnyCat() : null) })), onCat: e => { const id = e.target.value; this.impRow(r.key, () => ({ cat: id || null, on: !!id })); } }; };
      const part = (sure, k) => { const all = im.rows.filter(r => r.sure === sure), on = all.filter(r => r.on).length;
        return { n: all.length, rows: all.slice(0, im[k]).map(row), left: Math.max(0, all.length - im[k]), more: () => this.impSet({ [k]: im[k] + 200 }), allOn: all.length > 0 && on === all.length,
          all: () => { const to = on !== all.length; this.impSet({ rows: this.state.imp.rows.map(r => r.sure === sure ? { ...r, on: to, cat: r.cat || (to ? this.impAnyCat() : null) } : r) }); } }; };
      Object.assign(v, { found: im.rows.length, picked: im.rows.filter(r => r.on).length, had: im.had, more: im.more, lost: im.lost, spots: part(true, 'showA'), other: part(false, 'showB'), cats: s.cats.map(c => ({ id: c.id, name: c.name })), add: () => this.impAdd() });
    }
    return { ...open, imp: v };
  }
});
