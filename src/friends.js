// Friends (supabase/friends.sql): add people by link, see what they add and where they go, open their profile.
//
// Each person keeps one row in nyc_friend_profiles: their link code, first name, what friends see
// (mode 'all' | 'been' | 'none', plus which lists) and a snapshot of the spots and lists they share.
// The snapshot is rebuilt here a few seconds after your spots or lists change. Spots marked
// "Keep This One From Friends" (place.fpriv) never go in it, and neither do home, notes or plans.
// The activity feed is worked out from friends' snapshots: a spot's added time comes from its id
// (p<timestamp>) and its visit time from place.vat, set when you mark it Been There.
"use strict";
const FR_LINK = 'nycList.friend';
// A friend link: /?friend=<code>. Kept in storage so it survives making an account.
(() => { try {
  const q = new URLSearchParams(location.search), c = (q.get('friend') || '').trim().toLowerCase(); if (!c) return;
  localStorage.setItem(FR_LINK, c); q.delete('friend'); const rest = q.toString();
  history.replaceState(null, '', location.pathname + (rest ? '?' + rest : '') + location.hash);
} catch (e) {} })();
const frPending = () => { try { return localStorage.getItem(FR_LINK) || ''; } catch (e) { return ''; } };
const frClear = () => { try { localStorage.removeItem(FR_LINK); } catch (e) {} };
const FR_COLS = ['#F45FA0', '#2348D8', '#1F9D6B', '#7A4FD6', '#FF6B1A', '#0E9AA7', '#E5402B'];
const frCol = id => { let h = 0; String(id || '').split('').forEach(ch => { h = (h * 31 + ch.charCodeAt(0)) | 0; }); return FR_COLS[Math.abs(h) % FR_COLS.length]; };
const frFirst = n => (String(n || '').trim().split(/\s+/)[0]) || 'A Friend';
const addedAt = p => p.at || ((/^p(\d{13})/.exec(p.id || '') || [])[1] ? +(/^p(\d{13})/.exec(p.id)[1]) : 0);
const ago = t => { const m = Math.max(1, Math.round((Date.now() - t) / 6e4)); if (m < 60) return m + 'm'; const h = Math.round(m / 60); if (h < 24) return h + 'h';
  const d = Math.round(h / 24); return d < 7 ? new Date(t).toLocaleDateString('en-US', { weekday: 'short' }) : new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); };

Object.assign(Component.prototype, {
  frClient() { const c = window.NYCSync && NYCSync.client && NYCSync.client(), u = window.NYCSync && NYCSync.currentUser && NYCSync.currentUser(); return c && u ? { c, u } : null; },
  frLink() { const m = this.state.frMe; return m && m.code ? SITE() + '/?friend=' + m.code : ''; },
  // Signed in: get your link code, load friends, then use a friend link you opened before signing in.
  async frInit() { const k = this.frClient(); if (!k) return;
    try { const { data, error } = await k.c.rpc('nyc_friend_me', { p_name: frFirst(window.NYCLists ? NYCLists.myName() : '') });
      if (error) { if (this.pubMissing(error)) this.setState({ frSetup: 'missing' }); return; }
      this.setState({ frMe: data, frSetup: '' }); } catch (e) { return; }
    await this.frRefresh();
    const code = frPending(); if (code) this.frAddCode(code);
    this._frPubSig = null; this.frPublish(); },
  async frRefresh() { const k = this.frClient(); if (!k) return;
    try { const { data, error } = await k.c.rpc('nyc_friends_state'); if (error || !data) return;
      this.setState({ frState: data });
      const ids = (data.friends || []).map(f => f.id); if (!ids.length) { this.setState({ frData: {} }); return; }
      const r = await k.c.from('nyc_friend_profiles').select('owner,name,mode,data,updated_at').in('owner', ids.slice(0, 300));
      if (r.error || !r.data) return; const m = {}; r.data.forEach(x => { m[x.owner] = x; }); this.setState({ frData: m, frAt: Date.now() }); } catch (e) {} },
  async frAddCode(code) { const k = this.frClient(); if (!k) return; frClear();
    try { const { data, error } = await k.c.rpc('nyc_friend_add', { code }); await this.frAddResult(data, error); } catch (e) {} },
  async frAddUser(u) { const k = this.frClient(); if (!k) return;
    try { const { data, error } = await k.c.rpc('nyc_friend_add_user', { p_username: u }); await this.frAddResult(data, error); } catch (e) {}
    if (this.state.frQ) this.frSearch(this.state.frQ, true); },
  async frAddResult(data, error) { try {
      if (error) { this.toast(/too many/i.test(error.message || '') ? 'That’s a lot of friend requests. Try again later.' : 'Couldn’t send that friend request. Check your connection?'); return; }
      const st = data && data.status, n = frFirst(data && data.name);
      if (st === 'self') this.toast('That’s your own friend link. Send it to a friend!');
      else if (st === 'bad') this.toast('Couldn’t find them. Ask for their link or username.');
      else if (st === 'friends') { this.toast('You and ' + n + ' are friends!!'); await this.frRefresh(); this.setState({ frOpen: true, frAddOpen: false, frProfile: data.id, frProfTab: 'lists', acctOpen: false }); return; }
      else this.toast('Friend request sent to ' + n + '.\nYou’ll see their spots once they say yes.');
      this.frRefresh(); } catch (e) {} },
  // Find people by username (as you type, after 2 characters).
  frSearch(q, now) { this.setState({ frQ: q }); clearTimeout(this._frQT); const u = String(q || '').trim().replace(/^@/, '').toLowerCase();
    if (u.length < 2) { this.setState({ frRes: null, frSearching: false }); return; }
    this.setState({ frSearching: true });
    this._frQT = setTimeout(async () => { const k = this.frClient(); if (!k) return;
      try { const { data, error } = await k.c.rpc('nyc_friend_find', { q: u }); if (this.state.frQ !== q) return;
        this.setState({ frRes: error ? [] : (data || []), frSearching: false }); } catch (e) { this.setState({ frSearching: false }); } }, now ? 0 : 300); },
  async frSetUsername() { const k = this.frClient(), raw = String(this.state.frUDraft || '').trim().replace(/^@/, '').toLowerCase(); if (!k || this.state.frUBusy) return;
    if (raw && !/^[a-z0-9_.]{3,20}$/.test(raw)) { this.setState({ frUMsg: 'Use 3–20 letters, numbers, _ or .' }); return; }
    this.setState({ frUBusy: true, frUMsg: '' });
    try { const { data, error } = await k.c.rpc('nyc_friend_set_username', { p_username: raw });
      if (error) { this.setState({ frUBusy: false, frUMsg: this.pubMissing(error) ? 'Usernames need one setup step first.' : 'Couldn’t save that. Check your connection?' }); return; }
      if (data === 'taken') { this.setState({ frUBusy: false, frUMsg: '@' + raw + ' is taken. Try another?' }); return; }
      if (data === 'bad') { this.setState({ frUBusy: false, frUMsg: 'Use 3–20 letters, numbers, _ or .' }); return; }
      this.setState({ frUBusy: false, frUEdit: false, frMe: { ...(this.state.frMe || {}), username: raw || null } });
      this.toast(raw ? 'You’re @' + raw + ' now.\nFriends can find you by it.' : 'Username removed.'); }
    catch (e) { this.setState({ frUBusy: false, frUMsg: 'Couldn’t save that. Check your connection?' }); } },
  frUserVals() { const s = this.state, m = s.frMe || {};
    return { name: m.username || '', has: !!m.username, editing: !!s.frUEdit || !m.username, draft: s.frUDraft == null ? (m.username || '') : s.frUDraft, msg: s.frUMsg || '', busy: !!s.frUBusy, ready: !!s.frMe,
      onInput: e => this.setState({ frUDraft: e.target.value.replace(/\s/g, '').toLowerCase().slice(0, 21), frUMsg: '' }),
      save: e => { e && e.preventDefault && e.preventDefault(); this.frSetUsername(); },
      edit: () => this.setState({ frUEdit: true, frUDraft: m.username || '', frUMsg: '' }), cancel: () => this.setState({ frUEdit: false, frUDraft: null, frUMsg: '' }) }; },
  async frAccept(id) { const k = this.frClient(); if (!k) return; const r = (this.state.frState.incoming || []).find(x => x.id === id);
    const { data, error } = await k.c.rpc('nyc_friend_accept', { other: id });
    if (error || !data) { this.toast('Couldn’t accept that. Try again?'); return; }
    this.toast('You and ' + frFirst(r && r.name) + ' are friends!!'); this.frRefresh(); },
  async frDecline(id, mine) { const k = this.frClient(); if (!k) return;
    const q = k.c.from('nyc_friend_requests').delete(); await (mine ? q.eq('from_id', k.u.id).eq('to_id', id) : q.eq('from_id', id).eq('to_id', k.u.id)); this.frRefresh(); },
  async frRemove(id) { const k = this.frClient(); if (!k) return; const f = (this.state.frState.friends || []).find(x => x.id === id);
    const { error } = await k.c.rpc('nyc_friend_remove', { other: id }); if (error) { this.toast('Couldn’t remove them. Try again?'); return; }
    this.setState({ frProfile: null, frConfirm: null }); this.toast(frFirst(f && f.name) + ' is off your friends list.'); this.frRefresh(); },
  async frShare() { const url = this.frLink(); if (!url) { this.toast('Friends need one setup step first.'); return; }
    const un = this.state.frMe && this.state.frMe.username, text = 'Be my friend on Spotted In 🗽 ' + (un ? 'I’m @' + un + '. ' : '') + 'You’ll see my spots and I’ll see yours.';
    if (navigator.share) { try { await navigator.share({ title: 'Spotted In', text, url }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(() => this.toast('Link copied. Go send it!')).catch(() => this.toast('Press and hold the link to copy it.')); },
  frCopy() { const url = this.frLink(); if (!url) return; (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(() => this.toast('Link copied.')).catch(() => this.toast('Press and hold the link to copy it.')); },
  // Who sees what. mode: 'all' | 'been' | 'none'; lists: ids of lists friends can open.
  async frSetSee(ch) { const k = this.frClient(), m = this.state.frMe; if (!k || !m) return;
    const next = { ...m, ...ch }; this.setState({ frMe: next });
    const { error } = await k.c.from('nyc_friend_profiles').update({ mode: next.mode, lists: next.lists || [], data: this.frSnapshot(next), updated_at: new Date().toISOString() }).eq('owner', k.u.id);
    if (error) { this.setState({ frMe: m }); this.toast('Couldn’t save that. Check your connection?'); return; }
    this._frPubSig = null; },
  frSnapshot(m) { const s = this.state; m = m || s.frMe || {}; const spotsOn = m.mode === 'all' || m.mode === 'been'; if (!spotsOn && !(m.lists || []).length) return {};
    const all = [...s.places.map(p => p.city ? p : { ...p, city: CUR.id }), ...(s.otherPlaces || [])].filter(p => !GONE_MAPS.has(p.city) && !p.draft && !p.fpriv && isFinite(p.lat) && !evOver(p));
    const pick = !spotsOn ? [] : all.filter(p => m.mode === 'been' ? p.visited : true).slice(0, 1500), used = new Set(pick.map(p => p.cat));
    const spots = pick.map(p => ({ id: p.id, name: p.name, cat: p.cat, area: p.area || '', lat: +p.lat, lng: +p.lng, city: p.city || 'nyc', been: !!p.visited,
      ...(addedAt(p) ? { at: addedAt(p) } : {}), ...(p.vat ? { vat: p.vat } : {}), ...(/^https:\/\//.test(p.photo || '') ? { photo: p.photo } : {}),
      ...(p.gid ? { gid: p.gid } : {}), ...((p.order || []).length ? { order: p.order.slice(0, 3) } : {}), ...(p.price ? { price: p.price } : {}) }));
    const want = new Set(m.lists || []), me = window.NYCLists && NYCLists.uid();
    const lists = (s.trips || []).filter(t => want.has(t.id) && t.owner === me).slice(0, 20).map(t => {
      const st = (t.data.stops || []).map(x => this.stopPlace(x)).filter(p => p && isFinite(p.lat)).slice(0, 80);
      st.forEach(p => used.add(p.cat)); return { id: t.id, name: t.name, stops: st.map(p => ({ name: p.name, cat: p.cat, area: p.area || '', lat: +p.lat, lng: +p.lng, city: p.city || CUR.id, ...(/^https:\/\//.test(p.photo || '') ? { photo: p.photo } : {}) })) }; });
    const cats = s.cats.filter(c => used.has(c.id)).map(c => ({ id: c.id, name: c.name, color: c.color, emoji: emo(c) }));
    return { spots, cats, lists }; },
  // Keep what friends see current, a few seconds after your spots or lists change.
  async frPublish() { const k = this.frClient(), m = this.state.frMe; if (!k || !m) return;
    const data = this.frSnapshot(m), sig = JSON.stringify(data); if (sig === this._frPubSig) return; this._frPubSig = sig;
    await k.c.from('nyc_friend_profiles').update({ data, updated_at: new Date().toISOString() }).eq('owner', k.u.id); },
  frSpots(id) { const d = (this.state.frData || {})[id]; return (d && d.data && d.data.spots) || []; },
  frCats(id) { const d = (this.state.frData || {})[id], m = {}; ((d && d.data && d.data.cats) || []).forEach(c => { m[c.id] = c; }); return m; },
  // What friends did lately: spots they added (when they share everything) and places they went.
  frFeed() { const s = this.state, out = [], since = Date.now() - 45 * 864e5;
    (s.frState.friends || []).forEach(f => { const d = (s.frData || {})[f.id]; if (!d || !d.data) return;
      (d.data.spots || []).forEach(p => {
        if (d.mode === 'all' && p.at > since) out.push({ f, p, t: p.at, verb: 'added' });
        if (p.vat > since) out.push({ f, p, t: p.vat, verb: 'went to' }); }); });
    return out.sort((a, b) => b.t - a.t).slice(0, 60); },
  frSave(fid, p) { if (this.onMyMap(p)) { this.toast('Already on your map.'); return; }
    this.saveToMyMap({ ...p, source: 'friend' }, this.frCats(fid)); },
  friendVals() { const s = this.state, k = s.auth === 'signedIn', st = s.frState || {}, me = window.NYCLists && NYCLists.uid();
    const photo = id => window.NYCSync && NYCSync.avatarUrl ? NYCSync.avatarUrl(id, 0) : null;
    const person = f => ({ id: f.id, name: f.name ? frFirst(f.name) : f.username ? '@' + f.username : 'Someone', handle: f.username ? '@' + f.username : '', initial: ((f.name || f.username || '?').trim()[0] || '?').toUpperCase(), bg: frCol(f.id), src: photo(f.id) });
    const incoming = (st.incoming || []).length;
    const base = { frUser: k ? this.frUserVals() : null, frAvail: k,
      // Everyone picks a username once: after the welcome steps, or the next time an older account opens the app.
      frNeedUser: k && !!s.frMe && !s.frMe.username && s.frSetup !== 'missing' && !s.obNeed && !s.tourOpen, frBadge: k && incoming ? incoming : 0, frOpen: k && s.frOpen,
      openFriends: () => { if (!k) return; this.setState({ frOpen: true, acctOpen: false, frProfile: null }); if (Date.now() - (s.frAt || 0) > 30000) this.frRefresh(); } };
    // On a wide computer screen the panel is docked on the left and always open.
    base.frDock = k && !!s.desk && !!s.deskWide && s.frSetup !== 'missing';
    if (!base.frOpen && !base.frDock) return base;
    const fmtSpot = (fid, p) => { const c = this.frCats(fid)[p.cat] || { name: 'Spot', color: '#888' };
      return { key: fid + (p.id || p.name), name: p.name, sub: [p.area, c.name].filter(Boolean).join(' · '), img: placeImg(p), col: c.color, emoji: emo(c), dish: (p.order || [])[0] || '', cat: p.cat || '', catName: c.name, area: p.area || '', been: !!p.been, added: p.at ? ago(p.at) : '', raw: p,
        mine: this.onMyMap(p), save: e => { e && e.stopPropagation(); this.frSave(fid, p); } }; };
    const feed = this.frFeed(), dayMs = 864e5, today = new Date(); today.setHours(0, 0, 0, 0);
    const groups = []; feed.forEach(x => { const g = x.t >= +today ? 'TODAY' : x.t >= +today - 6 * dayMs ? 'THIS WEEK' : 'EARLIER';
      let G = groups.find(y => y.label === g); if (!G) groups.push(G = { label: g, items: [] });
      G.items.push({ ...fmtSpot(x.f.id, x.p), key: x.f.id + x.verb + (x.p.id || x.p.name), who: person(x.f), verb: x.verb, when: ago(x.t), open: () => this.setState({ frProfile: x.f.id, frProfTab: 'saved' }) }); });
    const friends = (st.friends || []).map(f => { const d = (s.frData || {})[f.id], sp = this.frSpots(f.id);
      return { ...person(f), sub: !d || d.mode === 'none' || !d.data || !d.data.spots ? 'Not sharing spots yet' : sp.length + (sp.length === 1 ? ' spot' : ' spots') + ' · ' + sp.filter(p => p.been).length + ' been',
        open: () => this.setState({ frProfile: f.id, frProfTab: 'lists', frListOpen: null }),
        // For the livelier panel: their taste colors, when they last did something, and how many spots you share.
        ...(() => { const c = this.frCats(f.id), m = {}; sp.forEach(p => { const k = p.cat || '_'; m[k] = (m[k] || 0) + 1; });
          const cols = Object.keys(m).sort((a, b) => m[b] - m[a]).slice(0, 3).map(k => (c[k] || {}).color || '#8A8FA8');
          const last = Math.max(0, ...sp.map(p => Math.max(p.vat || 0, d && d.mode === 'all' ? p.at || 0 : 0)));
          return { cols, fresh: last > Date.now() - 3 * dayMs, last: last ? ago(last) : '', common: sp.filter(p => this.onMyMap(p)).length, n: sp.length }; })() }; });
    // Spots more than one friend has saved, most shared first.
    const trend = {}; (st.friends || []).forEach(f => this.frSpots(f.id).forEach(p => { const k = (p.name || '').toLowerCase().trim(); if (!k) return;
      const t = trend[k] = trend[k] || { f: f.id, p, who: [] }; if (!t.who.some(w => w.id === f.id)) t.who.push(person(f)); }));
    const trending = Object.values(trend).filter(t => t.who.length > 1).sort((a, b) => b.who.length - a.who.length).slice(0, 8)
      .map(t => ({ ...fmtSpot(t.f, t.p), who: t.who, open: () => this.setState({ frProfile: t.f, frProfTab: 'saved' }) }));
    const myAll = [...s.places, ...(s.otherPlaces || [])].filter(p => !p.draft);
    const meCard = { name: (window.NYCSync && NYCSync.displayName && NYCSync.displayName()) || 'You', handle: (s.frMe || {}).username ? '@' + s.frMe.username : '',
      counts: [[myAll.length, 'Spots'], [myAll.filter(p => p.visited).length, 'Been'], [(s.trips || []).filter(t => t.owner === me).length, 'Lists']], invite: () => this.frShare() };
    let prof = null; const pf = s.frProfile && (st.friends || []).find(f => f.id === s.frProfile);
    if (pf) { const d = (s.frData || {})[pf.id] || {}, sp = this.frSpots(pf.id), lists = (d.data && d.data.lists) || [], cats = this.frCats(pf.id);
      const tab = s.frProfTab || 'lists', been = sp.filter(p => p.been);
      prof = { ...person(pf), since: (d => isNaN(d) ? '' : d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }))(new Date(pf.since)), counts: [[sp.length, 'SPOTS'], [been.length, 'BEEN THERE'], [lists.length, 'LISTS']],
        sharing: d.mode && d.mode !== 'none', onlyBeen: d.mode === 'been',
        tabs: [['lists', 'Lists'], ['saved', 'Saved'], ['been', 'Been There']].map(([key, label]) => ({ key, label, on: tab === key, pick: () => this.setState({ frProfTab: key, frProfCat: '', frProfSpot: null }) })),
        tab, lists: lists.map((l, i) => { const w = WALLET[i % WALLET.length], open = s.frListOpen === l.id;
          return { key: l.id, name: l.name, code: listCode(l.name), n: l.stops.length, bg: w[1], fg: w[3], line: w[2], open, toggle: () => this.setState({ frListOpen: open ? null : l.id }),
            stops: open ? l.stops.map((p, j) => ({ ...fmtSpot(pf.id, p), key: l.id + j })) : [] }; }),
        spots: [], cat: s.frProfCat || '', openSpot: s.frProfSpot || null,
        pickCat: k => this.setState({ frProfCat: k, frProfSpot: null }), toggleSpot: k => this.setState({ frProfSpot: s.frProfSpot === k ? null : k }),
        back: () => this.setState({ frProfile: null, frConfirm: null, frProfCat: '', frProfSpot: null }), confirm: s.frConfirm === pf.id,
        askRemove: () => this.setState({ frConfirm: pf.id }), cancelRemove: () => this.setState({ frConfirm: null }), remove: () => this.frRemove(pf.id) };
      const pool = (tab === 'been' ? been : sp.filter(p => !p.been || d.mode === 'all')).slice().sort((a, b) => (b.vat || b.at || 0) - (a.vat || a.at || 0)).slice(0, 300).map(p => fmtSpot(pf.id, p));
      const cm = {}; pool.forEach(x => { const c = cm[x.cat] || (cm[x.cat] = { key: x.cat, name: x.catName, col: x.col, n: 0 }); c.n++; });
      prof.cats = Object.values(cm).sort((a, b) => b.n - a.n); prof.total = pool.length;
      if (prof.cat && !cm[prof.cat]) prof.cat = '';
      prof.spots = prof.cat ? pool.filter(x => x.cat === prof.cat) : pool;
      // The spot sheet: tapping a spot opens its photo, details, nearest station and what to order, like a card in Explore.
      const allSpots = [...prof.spots, ...lists.flatMap(l => l.stops.map((p, j) => ({ ...fmtSpot(pf.id, p), key: l.id + j })))];
      const os = s.frProfSpot && (allSpots.find(x => x.key === s.frProfSpot) || [...sp.map(p => fmtSpot(pf.id, p))].find(x => x.key === s.frProfSpot));
      if (os) { const r = os.raw, src = SRC[r.source] || null; let st = null;
        try { if (isFinite(r.lat) && isFinite(r.lng)) { const ns = nearSt([r.lat, r.lng], 1, 2, true)[0]; if (ns) st = { name: ns.s.n, routes: (ns.rb || ns.s.r.slice(0, 4).map(bullet)), walk: fmtMin(ns.min != null ? ns.min : walkMin([r.lat, r.lng], ns.s.c)) }; } } catch (e) {}
        const mine = os.mine && this.state.places.find(x => x.name.trim().toLowerCase() === (r.name || '').trim().toLowerCase() && km([x.lat, x.lng], [r.lat, r.lng]) < 0.4);
        prof.sheet = { ...os, note: r.note || '', order: r.order || [], price: r.price ? PRICES[(r.price || 1) - 1] : '', station: st,
          source: r.url && src ? { label: src.label, open: () => window.open(r.url, '_blank') } : null, dirs: () => window.open(gSearch(r), '_blank'),
          viewMine: mine ? () => this.setState({ frOpen: false, frProfile: null, frProfSpot: null, tab: 'map', selId: mine.id }) : null,
          close: () => this.setState({ frProfSpot: null }) }; }
      // Community bits for the profile options: their recent activity, spots you both have, their taste by
      // category, places been, simple badges, and what you share back.
      prof.activity = sp.flatMap(p => [p.vat && { t: p.vat, verb: 'Went To', p }, p.at && d.mode === 'all' && { t: p.at, verb: 'Saved', p }].filter(Boolean))
        .sort((a, b) => b.t - a.t).slice(0, 12).map((a, i) => { const f = fmtSpot(pf.id, a.p); return { ...f, openKey: f.key, key: 'act' + i + f.key, verb: a.verb, when: ago(a.t) }; });
      prof.common = sp.filter(p => this.onMyMap(p)).map(p => fmtSpot(pf.id, p));
      { const m = {}; sp.forEach(p => { const c = cats[p.cat] || { name: 'Spot', color: '#8A8FA8' }; const k = p.cat || '_'; (m[k] = m[k] || { key: k, name: c.name, col: c.color, emoji: emo(c), n: 0 }).n++; });
        prof.mix = Object.values(m).sort((a, b) => b.n - a.n); }
      prof.areas = new Set(been.map(p => p.area).filter(Boolean)).size;
      // Badges, named the way people talk. top/bot are the short words printed on the sticker.
      { const cat = prof.mix[0], cn = cat ? cat.name : '';
      { const nm = p => (cats[p.cat] || {}).name || '', has = (p, re) => re.test(nm(p)), n = f => sp.filter(f).length;
        const coffee = n(p => has(p, /coffee|caf/i)), matcha = n(p => /matcha/i.test(p.name + ' ' + nm(p) + ' ' + (p.order || []).join(' ')));
        const fancy = n(p => p.price >= 3), cheap = n(p => p.price === 1), food = n(p => has(p, /food|restaurant|eat|brunch|bakery|dessert|pizza/i));
        const pl = (k, one, many) => k + ' ' + (k === 1 ? one : many);
        // Every badge, with the rule that earns it. ?badges=all on the preview shows them all with their rules.
        const all = [
          [been.length >= 1, { key: 'first', n: been.length, label: 'Touched Grass', top: 'TOUCHED', bot: 'GRASS', sub: pl(been.length, 'Place', 'Places') + ' Been', rule: 'Been Somewhere' }],
          [been.length >= 5, { key: 'locked', label: 'Built Different', top: 'BUILT', bot: 'DIFFERENT', sub: been.length + ' Places Been', rule: '5+ Places Been' }],
          [prof.areas >= 3, { key: 'hood', label: 'Side Quests', top: 'SIDE', bot: 'QUESTS', sub: prof.areas + ' Neighborhoods', rule: '3+ Neighborhoods' }],
          [lists.length >= 2, { key: 'plan', label: 'Group Chat Planner', top: 'GROUP CHAT', bot: 'PLANNER', sub: lists.length + ' Shared Lists', rule: '2+ Shared Lists' }],
          [sp.length >= 25, { key: 'main', label: 'That Girl', top: 'this Barbie is', bot: 'That Girl', sub: sp.length + ' Spots Saved', rule: '25+ Spots Saved', fresh: 1 }],
          [food >= 10, { key: 'hungry', label: 'Hungry Girls', top: 'HUNGRY GIRLS', bot: 'ARE THE PRETTIEST', sub: food + ' Food Spots', rule: '10+ Food Spots', fresh: 1 }],
          [fancy >= 3, { key: 'bougie', label: 'Lowkey Bougie', top: 'LOWKEY', bot: 'BOUGIE', sub: fancy + ' Fancy Spots', rule: '3+ $$$ Spots', fresh: 1 }],
          [coffee >= 3, { key: 'bean', label: 'Caffeineholic', top: 'CAFFEINEHOLIC', bot: '', sub: coffee + ' Coffee Spots', rule: '3+ Coffee Spots', fresh: 1 }],
          [matcha >= 2, { key: 'matcha', label: 'Addicted To Matcha', top: 'ADDICTED TO', bot: 'MATCHA', sub: matcha + ' Matcha Spots', rule: '2+ Matcha Spots', fresh: 1 }],
          [cheap >= 5, { key: 'budget', label: 'Budget Baddie', top: 'BUDGET', bot: 'BADDIE', sub: cheap + ' Cheap Eats', rule: '5+ $ Spots', fresh: 1 }]];
        // Preview only: ?badges=all shows every badge with its rule; ?badges=hood,plan,main shows just those, in that order.
        const pick = window.__fball || (location.search.match(/[?&]badges=([a-z,]+)/) || [])[1], showAll = pick === 'all' || pick === 1;
        prof.badges = pick && !showAll ? String(pick).split(',').map(k => (all.find(([, b]) => b.key === k) || [])[1]).filter(Boolean)
          : all.filter(([ok]) => ok || showAll).map(([ok, b]) => showAll ? { ...b, sub: b.rule } : b); } }
      prof.myMode = (s.frMe || {}).mode || 'none';
      prof.empty = tab === 'lists' ? (!lists.length ? frFirst(pf.name) + ' hasn’t shared any lists yet.' : '') : !prof.spots.length ? (!prof.sharing ? frFirst(pf.name) + ' isn’t sharing spots yet.' : tab === 'been' ? 'No Been There spots yet.' : 'Nothing saved to show yet.') : ''; }
    const m = s.frMe || {}, mine = (s.trips || []).filter(t => t.owner === me);
    return { ...base,
      frClose: () => this.setState({ frOpen: false, frProfile: null, frAddOpen: false, frSeeOpen: false, frConfirm: null }),
      frSetup: s.frSetup === 'missing', frTab: s.frTab || 'feed', frSetTab: t => this.setState({ frTab: t }),
      frMeName: (window.NYCSync && NYCSync.displayName && NYCSync.displayName()) || 'You', frOpenAcct: () => this.setState({ frOpen: false, acctOpen: true }),
      frPeople: friends, frCount: friends.length, frGroups: groups, frTrending: trending, frMeCard: meCard, frIncoming: incoming,
      frFeedEmpty: !groups.length ? (friends.length ? 'Nothing new from your friends yet.\nWhen they add spots or go somewhere, it shows up here.' : 'Add your friends to see where they’re going and what they’re saving.') : '',
      frProf: prof,
      frAdd: s.frAddOpen ? { q: s.frQ || '', onQ: e => this.frSearch(e.target.value), clearQ: () => this.frSearch(''), searching: !!s.frSearching,
        results: (s.frRes || []).map(r => ({ ...person(r), status: r.status, add: () => this.frAddUser(r.username), accept: () => this.frAccept(r.id).then(() => this.frSearch(s.frQ, true)),
          open: r.status === 'friends' ? () => this.setState({ frAddOpen: false, frProfile: r.id, frProfTab: 'lists' }) : null })),
        none: s.frRes && !s.frRes.length && !s.frSearching ? 'No one with that username yet.' : '',
        link: this.frLink().replace(/^https?:\/\//, ''), share: () => this.frShare(), copy: () => this.frCopy(), close: () => this.setState({ frAddOpen: false }),
        incoming: (st.incoming || []).map(r => ({ ...person(r), when: ago(new Date(r.at).getTime()), accept: () => this.frAccept(r.id), decline: () => this.frDecline(r.id) })),
        outgoing: (st.outgoing || []).map(r => ({ ...person(r), name: r.name ? frFirst(r.name) : 'Someone', when: ago(new Date(r.at).getTime()), cancel: () => this.frDecline(r.id, true) })),
        friends: friends.map(f => ({ ...f, remove: () => this.setState({ frConfirm: f.id }), confirm: s.frConfirm === f.id, sure: () => this.frRemove(f.id), notSure: () => this.setState({ frConfirm: null }) })) } : null,
      frOpenAdd: () => this.setState({ frAddOpen: true, frConfirm: null, frQ: '', frRes: null }),
      frSee: s.frSeeOpen ? { modes: [['all', 'Everything', 'Spots you add and places you’ve been'], ['been', 'Only Places I’ve Been', 'Not your to-try list'], ['none', 'Nobody', 'Friends see nothing new from you']]
          .map(([key, label, sub]) => ({ key, label, sub, on: (m.mode || 'none') === key, pick: () => this.frSetSee({ mode: key }) })),
        lists: mine.map((t, i) => { const on = (m.lists || []).includes(t.id); return { key: t.id, name: t.name, col: WALLET[i % WALLET.length][1], on,
          toggle: () => this.frSetSee({ lists: on ? (m.lists || []).filter(x => x !== t.id) : [...(m.lists || []), t.id] }) }; }),
        noLists: !mine.length, kept: [...s.places, ...(s.otherPlaces || [])].filter(p => p.fpriv).length, close: () => this.setState({ frSeeOpen: false }) } : null,
      frOpenSee: () => this.setState({ frSeeOpen: true }),
      frSeeLabel: { all: 'Friends see everything', been: 'Friends see places you’ve been', none: 'Friends see nothing yet' }[m.mode || 'none'] };
  }
});
