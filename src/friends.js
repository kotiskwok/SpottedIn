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
const FR_COLS = ['#F45FA0', '#1B3DB8', '#1F9D6B', '#7A4FD6', '#FF6B1A', '#0E9AA7', '#E5402B'];
const frCol = id => { let h = 0; String(id || '').split('').forEach(ch => { h = (h * 31 + ch.charCodeAt(0)) | 0; }); return FR_COLS[Math.abs(h) % FR_COLS.length]; };
const frFirst = n => (String(n || '').trim().split(/\s+/)[0]) || 'A Friend';
const addedAt = p => p.at || ((/^p(\d{13})/.exec(p.id || '') || [])[1] ? +(/^p(\d{13})/.exec(p.id)[1]) : 0);
const VERDICTS = { loved: 'Loved It', fine: 'It Was Fine', skip: 'Skip It' };
const CIRC_COLS = ['#EE352E', '#00933C', '#B933AD', '#0039A6', '#FF6319', '#6CBE45', '#996633', '#FCCC0A'];
const ago = t => { const m = Math.max(1, Math.round((Date.now() - t) / 6e4)); if (m < 60) return m + 'm'; const h = Math.round(m / 60); if (h < 24) return h + 'h';
  const d = Math.round(h / 24); return d < 7 ? new Date(t).toLocaleDateString('en-US', { weekday: 'short' }) : new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); };

// Every badge, with the rule that earns it, worked out from someone's spots (sp), the ones they've been to (been),
// how many lists they share, how many neighborhoods they've been to, and their categories (id -> { name }).
// Used for a friend's profile and for Your Profile. Each entry is [earned, badge]; need/have drive the progress bar.
function frBadgeRules(sp, been, nLists, areas, cats) {
  const nm = p => (cats[p.cat] || {}).name || '', has = (p, re) => re.test(nm(p)), n = f => sp.filter(f).length;
  const coffee = n(p => has(p, /coffee|caf/i)), matcha = n(p => /matcha/i.test(p.name + ' ' + nm(p) + ' ' + (p.order || []).join(' ')));
  const fancy = n(p => p.price >= 3), cheap = n(p => p.price === 1), food = n(p => has(p, /food|restaurant|eat|brunch|bakery|dessert|pizza/i));
  const pl = (k, one, many) => k + ' ' + (k === 1 ? one : many), lists = { length: nLists };
  const all = [
    [been.length >= 1, { key: 'first', n: been.length, label: 'Touched Grass', top: 'TOUCHED', bot: 'GRASS', sub: pl(been.length, 'Place', 'Places') + ' Been', rule: 'Been Somewhere' }],
    [been.length >= 5, { key: 'locked', label: 'Built Different', top: 'BUILT', bot: 'DIFFERENT', sub: been.length + ' Places Been', rule: '5+ Places Been' }],
    [areas >= 3, { key: 'hood', label: 'Side Quests', top: 'SIDE', bot: 'QUESTS', sub: areas + ' Neighborhoods', rule: '3+ Neighborhoods' }],
    [lists.length >= 2, { key: 'plan', label: 'Group Chat Planner', top: 'GROUP CHAT', bot: 'PLANNER', sub: lists.length + ' Shared Lists', rule: '2+ Shared Lists' }],
    [sp.length >= 25, { key: 'main', label: 'That Girl', top: 'this Barbie is', bot: 'That Girl', sub: sp.length + ' Spots Saved', rule: '25+ Spots Saved', fresh: 1 }],
    [food >= 10, { key: 'hungry', label: 'Hungry Girls', top: 'HUNGRY GIRLS', bot: 'ARE THE PRETTIEST', sub: food + ' Food Spots', rule: '10+ Food Spots', fresh: 1 }],
    [fancy >= 3, { key: 'bougie', label: 'Lowkey Bougie', top: 'LOWKEY', bot: 'BOUGIE', sub: fancy + ' Fancy Spots', rule: '3+ $$$ Spots', fresh: 1 }],
    [coffee >= 3, { key: 'bean', label: 'Caffeineholic', top: 'CAFFEINEHOLIC', bot: '', sub: coffee + ' Coffee Spots', rule: '3+ Coffee Spots', fresh: 1 }],
    [matcha >= 2, { key: 'matcha', label: 'Addicted to Matcha', top: 'ADDICTED TO', bot: 'MATCHA', sub: matcha + ' Matcha Spots', rule: '2+ Matcha Spots', fresh: 1 }],
    [cheap >= 5, { key: 'budget', label: 'Budget Baddie', top: 'BUDGET', bot: 'BADDIE', sub: cheap + ' Cheap Eats', rule: '5+ $ Spots', fresh: 1 }]];
  const need = { first: [been.length, 1, 'Place Been', 'Places Been'], locked: [been.length, 5, 'Place Been', 'Places Been'], hood: [areas, 3, 'Neighborhood', 'Neighborhoods'],
    plan: [nLists, 2, 'Shared List', 'Shared Lists'], main: [sp.length, 25, 'Spot Saved', 'Spots Saved'], hungry: [food, 10, 'Food Spot', 'Food Spots'],
    bougie: [fancy, 3, '$$$ Spot', '$$$ Spots'], bean: [coffee, 3, 'Coffee Spot', 'Coffee Spots'], matcha: [matcha, 2, 'Matcha Spot', 'Matcha Spots'], budget: [cheap, 5, '$ Spot', '$ Spots'] };
  all.forEach(([, b]) => { const q = need[b.key]; if (q) { b.have = q[0]; b.need = q[1]; b.left = Math.max(0, q[1] - q[0]) + ' More ' + (q[1] - q[0] === 1 ? q[2] : q[3]); } });
  return all;
}

Object.assign(Component.prototype, {
  frClient() { const c = window.NYCSync && NYCSync.client && NYCSync.client(), u = window.NYCSync && NYCSync.currentUser && NYCSync.currentUser(); return c && u ? { c, u } : null; },
  frLink() { const m = this.state.frMe; return m && m.code ? SITE() + '/?friend=' + m.code : ''; },
  // Signed in: get your link code, load friends, then use a friend link you opened before signing in.
  async frInit() { const k = this.frClient(); if (!k) return;
    try { const { data, error } = await k.c.rpc('nyc_friend_me', { p_name: frFirst(window.NYCLists ? NYCLists.myName() : '') });
      if (error) { if (this.pubMissing(error)) this.setState({ frSetup: 'missing' }); return; }
      this.setState({ frMe: data, frSetup: '', ...(!this.state.passId && data && data.data && typeof data.data.pass === 'string' ? { passId: data.data.pass } : {}) }); } catch (e) { return; }
    await this.frRefresh();
    const code = frPending(); if (code) this.frAddCode(code);
    this._frPubSig = null; this.frPublish(); },
  async frRefresh() { const k = this.frClient(); if (!k) return;
    try { const { data, error } = await k.c.rpc('nyc_friends_state'); if (error || !data) return;
      this.setState({ frState: data });
      const ids = (data.friends || []).map(f => f.id); if (!ids.length) { this.setState({ frData: {} }); this.storiesLoad(); this.likesLoad(); return; }
      const r = await k.c.from('nyc_friend_profiles').select('owner,name,mode,data,updated_at').in('owner', ids.slice(0, 300));
      if (r.error || !r.data) return; const m = {}; r.data.forEach(x => { m[x.owner] = x; }); this.setState({ frData: m, frAt: Date.now() }); } catch (e) {}
    this.circLoad(); this.storiesLoad(); this.likesLoad(); },
  // Circles (supabase/circles.sql): small groups of friends with a letter and colour, like a subway line.
  async circLoad() { const k = this.frClient(); if (!k) return;
    try { const { data, error } = await k.c.from('nyc_circles').select('*').order('created_at');
      if (error) { if (this.pubMissing(error) || /nyc_circles/.test(error.message || '')) this.setState({ circSetup: true }); return; }
      this.setState({ circles: data || [], circSetup: false }); } catch (e) {} },
  async circSave() { const k = this.frClient(), d = this.state.circDraft; if (!k || !d || this.state.circBusy) return;
    const name = String(d.name || '').trim().slice(0, 40); if (!name) { this.toast('Give Your Circle a Name.'); return; }
    if (!d.members.length) { this.toast('Pick at Least One Friend.'); return; }
    const fr = (this.state.frState && this.state.frState.friends) || [], names = {}; d.members.forEach(id => { const f = fr.find(x => x.id === id); names[id] = frFirst(f && (f.name || f.username)); });
    names[k.u.id] = frFirst(window.NYCLists ? NYCLists.myName() : 'You');
    const row = { name, letter: (String(d.letter || name).trim()[0] || 'C').toUpperCase(), color: d.color, members: d.members, member_names: names, updated_at: new Date().toISOString() };
    this.setState({ circBusy: true });
    const q = d.id ? k.c.from('nyc_circles').update(row).eq('id', d.id) : k.c.from('nyc_circles').insert(row);
    const { error } = await q; this.setState({ circBusy: false });
    if (error) { this.toast(this.pubMissing(error) ? 'Circles Need One Setup Step First.' : 'Couldn’t Save the Circle. Check Your Connection?'); return; }
    this.setState({ circDraft: null }); this.toast(d.id ? 'Circle Saved.' : name + ' Is a Circle Now.'); this.circLoad(); },
  async circDelete(id) { const k = this.frClient(); if (!k) return; const { error } = await k.c.from('nyc_circles').delete().eq('id', id);
    if (error) { this.toast('Couldn’t Delete It. Try Again?'); return; } this.setState({ circOpen: null, circConfirm: false }); this.circLoad(); },
  async circLeave(id) { const k = this.frClient(); if (!k) return; const { error } = await k.c.rpc('nyc_circle_leave', { c: id });
    if (error) { this.toast('Couldn’t Leave It. Try Again?'); return; } this.setState({ circOpen: null, circConfirm: false }); this.toast('You Left the Circle.'); this.circLoad(); },
  // Friends who have this spot too (same Google place, or same name within 250 m), with what they thought.
  frOnSpot(p) { const s = this.state, out = []; if (!p || !s.frState) return out; const nm = String(p.name || '').trim().toLowerCase();
    (s.frState.friends || []).forEach(f => { const q = this.frSpots(f.id).find(x => (p.gid && x.gid === p.gid) || (String(x.name || '').trim().toLowerCase() === nm && isFinite(x.lat) && km([x.lat, x.lng], [p.lat, p.lng]) < 0.25));
      if (q) out.push({ f, p: q }); });
    return out.sort((a, b) => (b.p.v ? 2 : b.p.been ? 1 : 0) - (a.p.v ? 2 : a.p.been ? 1 : 0)); },
  async frAddCode(code) { const k = this.frClient(); if (!k) return; frClear();
    try { const { data, error } = await k.c.rpc('nyc_friend_add', { code }); await this.frAddResult(data, error); } catch (e) {} },
  async frAddUser(u) { const k = this.frClient(); if (!k) return;
    try { const { data, error } = await k.c.rpc('nyc_friend_add_user', { p_username: u }); await this.frAddResult(data, error); } catch (e) {}
    if (this.state.frQ) this.frSearch(this.state.frQ, true); },
  async frAddResult(data, error) { try {
      if (error) { this.toast(/too many/i.test(error.message || '') ? 'That’s a Lot of Friend Requests. Try Again Later.' : 'Couldn’t Send That Friend Request. Check Your Connection?'); return; }
      const st = data && data.status, n = frFirst(data && data.name);
      if (st === 'self') this.toast('That’s Your Own Friend Link. Send It to a Friend!');
      else if (st === 'bad') this.toast('Couldn’t Find Them. Ask for Their Link or Username.');
      else if (st === 'friends') { this.toast('You and ' + n + ' Are Friends!!'); await this.frRefresh(); this.setState({ frOpen: true, frAddOpen: false, frProfile: data.id, frProfTab: 'lists', acctOpen: false }); return; }
      else this.toast('Friend Request Sent to ' + n + '.\nYou’ll See Their Spots Once They Say Yes.');
      this.frRefresh(); } catch (e) {} },
  // Find people by username (as you type, after 2 characters).
  frSearch(q, now) { this.setState({ frQ: q }); clearTimeout(this._frQT); const u = String(q || '').trim().replace(/^@/, '').toLowerCase();
    if (u.length < 2) { this.setState({ frRes: null, frSearching: false }); return; }
    this.setState({ frSearching: true });
    this._frQT = setTimeout(async () => { const k = this.frClient(); if (!k) return;
      try { const { data, error } = await k.c.rpc('nyc_friend_find', { q: u }); if (this.state.frQ !== q) return;
        this.setState({ frRes: error ? [] : (data || []), frSearching: false }); } catch (e) { this.setState({ frSearching: false }); } }, now ? 0 : 300); },
  async frSetUsername() { const k = this.frClient(), raw = String(this.state.frUDraft || '').trim().replace(/^@/, '').toLowerCase(); if (!k || this.state.frUBusy) return;
    if (raw && !/^[a-z0-9_.]{3,20}$/.test(raw)) { this.setState({ frUMsg: 'Use 3–20 Letters, Numbers, _ or .' }); return; }
    this.setState({ frUBusy: true, frUMsg: '' });
    try { const { data, error } = await k.c.rpc('nyc_friend_set_username', { p_username: raw });
      if (error) { this.setState({ frUBusy: false, frUMsg: this.pubMissing(error) ? 'Usernames Need One Setup Step First.' : 'Couldn’t Save That. Check Your Connection?' }); return; }
      if (data === 'taken') { this.setState({ frUBusy: false, frUMsg: '@' + raw + ' Is Taken. Try Another?' }); return; }
      if (data === 'bad') { this.setState({ frUBusy: false, frUMsg: 'Use 3–20 Letters, Numbers, _ or .' }); return; }
      this.setState({ frUBusy: false, frUEdit: false, frMe: { ...(this.state.frMe || {}), username: raw || null } });
      this.toast(raw ? 'You’re @' + raw + ' Now.\nFriends Can Find You by It.' : 'Username Removed.'); }
    catch (e) { this.setState({ frUBusy: false, frUMsg: 'Couldn’t Save That. Check Your Connection?' }); } },
  frUserVals() { const s = this.state, m = s.frMe || {};
    return { name: m.username || '', has: !!m.username, editing: !!s.frUEdit || !m.username, draft: s.frUDraft == null ? (m.username || '') : s.frUDraft, msg: s.frUMsg || '', busy: !!s.frUBusy, ready: !!s.frMe,
      onInput: e => this.setState({ frUDraft: e.target.value.replace(/\s/g, '').toLowerCase().slice(0, 21), frUMsg: '' }),
      save: e => { e && e.preventDefault && e.preventDefault(); this.frSetUsername(); },
      edit: () => this.setState({ frUEdit: true, frUDraft: m.username || '', frUMsg: '' }), cancel: () => this.setState({ frUEdit: false, frUDraft: null, frUMsg: '' }) }; },
  async frAccept(id) { const k = this.frClient(); if (!k) return; const r = (this.state.frState.incoming || []).find(x => x.id === id);
    const { data, error } = await k.c.rpc('nyc_friend_accept', { other: id });
    if (error || !data) { this.toast('Couldn’t Accept That. Try Again?'); return; }
    this.toast('You and ' + frFirst(r && r.name) + ' Are Friends!!'); this.frRefresh(); },
  async frDecline(id, mine) { const k = this.frClient(); if (!k) return;
    const q = k.c.from('nyc_friend_requests').delete(); await (mine ? q.eq('from_id', k.u.id).eq('to_id', id) : q.eq('from_id', id).eq('to_id', k.u.id)); this.frRefresh(); },
  async frRemove(id) { const k = this.frClient(); if (!k) return; const f = (this.state.frState.friends || []).find(x => x.id === id);
    const { error } = await k.c.rpc('nyc_friend_remove', { other: id }); if (error) { this.toast('Couldn’t Remove Them. Try Again?'); return; }
    this.setState({ frProfile: null, frConfirm: null }); this.toast(frFirst(f && f.name) + ' Is Off Your Friends List.'); this.frRefresh(); },
  async frShare() { const url = this.frLink(); if (!url) { this.toast('Friends Need One Setup Step First.'); return; }
    const un = this.state.frMe && this.state.frMe.username, text = 'Be My Friend on Spotted In 🗽 ' + (un ? 'I’m @' + un + '. ' : '') + 'You’ll See My Spots and I’ll See Yours.';
    if (navigator.share) { try { await navigator.share({ title: 'Spotted In', text, url }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(() => this.toast('Link Copied. Go Send It!')).catch(() => this.toast('Press and Hold the Link to Copy It.')); },
  frCopy() { const url = this.frLink(); if (!url) return; (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(() => this.toast('Link Copied.')).catch(() => this.toast('Press and Hold the Link to Copy It.')); },
  // Who sees what. mode: 'all' | 'been' | 'none'; lists: ids of lists friends can open.
  async frSetSee(ch) { const k = this.frClient(), m = this.state.frMe; if (!k || !m) return;
    const next = { ...m, ...ch }; this.setState({ frMe: next });
    const { error } = await k.c.from('nyc_friend_profiles').update({ mode: next.mode, lists: next.lists || [], data: this.frSnapshot(next), updated_at: new Date().toISOString() }).eq('owner', k.u.id);
    if (error) { this.setState({ frMe: m }); this.toast('Couldn’t Save That. Check Your Connection?'); return; }
    this._frPubSig = null; },
  frSnapshot(m) { const s = this.state; m = m || s.frMe || {}; const spotsOn = m.mode === 'all' || m.mode === 'been'; if (!spotsOn && !(m.lists || []).length) return {};
    const all = [...s.places.map(p => p.city ? p : { ...p, city: CUR.id }), ...(s.otherPlaces || [])].filter(p => !GONE_MAPS.has(p.city) && !p.draft && !p.fpriv && isFinite(p.lat) && !evOver(p));
    const pick = !spotsOn ? [] : all.filter(p => m.mode === 'been' ? p.visited : true).slice(0, 1500), used = new Set(pick.map(p => p.cat));
    const spots = pick.map(p => ({ id: p.id, name: p.name, cat: p.cat, area: p.area || '', lat: +p.lat, lng: +p.lng, city: p.city || 'nyc', been: !!p.visited,
      ...(addedAt(p) ? { at: addedAt(p) } : {}), ...(p.vat ? { vat: p.vat } : {}), ...(/^https:\/\//.test(p.photo || '') ? { photo: p.photo } : {}),
      ...(p.gid ? { gid: p.gid } : {}), ...((p.order || []).length ? { order: p.order.slice(0, 3) } : {}), ...(p.price ? { price: p.price } : {}),
      // So friends can see what the place is: its address, the post or website it came from, and its hours if known.
      ...(p.address ? { address: String(p.address).slice(0, 140) } : {}), ...(/^https:\/\//.test(p.url || '') && SRC[p.source] && p.source !== 'manual' ? { url: String(p.url).slice(0, 400), source: p.source } : {}),
      ...(p.hours && !p.hours.none && ((p.hours.p || []).length || p.hours.s) ? { hours: { p: (p.hours.p || []).slice(0, 21), s: p.hours.s || 'OPERATIONAL', ...(p.hours.ph ? { ph: p.hours.ph, tel: p.hours.tel || '' } : {}) } } : {}),
      ...(p.visited && VERDICTS[p.verdict] ? { v: p.verdict } : {}), ...(p.visited && (p.with || []).length ? { with: p.with.slice(0, 8).map(w => ({ id: w.id, n: String(w.n || '').slice(0, 40) })) } : {}) }));
    const want = new Set(m.lists || []), me = window.NYCLists && NYCLists.uid();
    const lists = (s.trips || []).filter(t => want.has(t.id) && t.owner === me).slice(0, 20).map(t => {
      const st = (t.data.stops || []).map(x => this.stopPlace(x)).filter(p => p && isFinite(p.lat)).slice(0, 80);
      st.forEach(p => used.add(p.cat)); return { id: t.id, name: t.name, stops: st.map(p => ({ name: p.name, cat: p.cat, area: p.area || '', lat: +p.lat, lng: +p.lng, city: p.city || CUR.id, ...(/^https:\/\//.test(p.photo || '') ? { photo: p.photo } : {}) })) }; });
    const cats = s.cats.filter(c => used.has(c.id)).map(c => ({ id: c.id, name: c.name, color: c.color, emoji: emo(c) }));
    const badges = spotsOn ? this.badgeLog() : [];
    const pass = this.state.passId;
    return { spots, cats, lists, ...(badges.length ? { badges } : {}), ...(pass && pass !== 'blue' ? { pass } : {}) }; },
  // Keep what friends see current, a few seconds after your spots or lists change.
  async frPublish() { const k = this.frClient(), m = this.state.frMe; if (!k || !m) return; await this.badgeCheck();
    const data = this.frSnapshot(m), sig = JSON.stringify(data); if (sig === this._frPubSig) return; this._frPubSig = sig;
    await k.c.from('nyc_friend_profiles').update({ data, updated_at: new Date().toISOString() }).eq('owner', k.u.id); },
  frSpots(id) { const d = (this.state.frData || {})[id]; return (d && d.data && d.data.spots) || []; },
  frCats(id) { const d = (this.state.frData || {})[id], m = {}; ((d && d.data && d.data.cats) || []).forEach(c => { m[c.id] = c; }); return m; },
  // What friends did lately: spots they added (when they share everything) and places they went.
  frFeed() { const s = this.state, out = [], since = Date.now() - 45 * 864e5;
    (s.frState.friends || []).forEach(f => { const d = (s.frData || {})[f.id]; if (!d || !d.data) return;
      (d.data.spots || []).forEach(p => {
        if (d.mode === 'all' && p.at > since) out.push({ f, p, t: p.at, verb: 'added' });
        if (p.vat > since) out.push({ f, p, t: p.vat, verb: 'went to' }); });
      (d.data.badges || []).forEach(x => { if (x && x.t > since && BADGE_INFO[x.k]) out.push({ f, b: x.k, t: x.t, verb: 'earned' }); }); });
    return out.sort((a, b) => b.t - a.t).slice(0, 60); },
  circVals(friends, person, fmtSpot) { const s = this.state, me = window.NYCLists && NYCLists.uid(), byId = {}; friends.forEach(f => { byId[f.id] = f; });
    const meP = { id: me, name: 'You', initial: ((window.NYCSync && NYCSync.displayName && NYCSync.displayName()) || 'Y').trim()[0].toUpperCase(), bg: '#1B3DB8', src: window.NYCSync && NYCSync.avatarUrl ? NYCSync.avatarUrl(me, 0) : null };
    const circles = (s.circles || []).map(c => { const ids = [c.owner, ...(c.members || [])].filter((x, i, a) => a.indexOf(x) === i);
      const people = ids.map(id => id === me ? meP : byId[id] || { id, name: frFirst((c.member_names || {})[id] || 'Friend'), initial: String((c.member_names || {})[id] || '?')[0].toUpperCase(), bg: frCol(id), src: null });
      return { id: c.id, name: c.name, letter: c.letter, color: c.color, fg: c.color === '#FCCC0A' ? '#10183F' : '#FFFFFF', mine: c.owner === me, people, ids, raw: c,
        open: () => this.setState({ circOpen: c.id, circConfirm: false }) }; });
    let circle = null; const oc = s.circOpen && circles.find(c => c.id === s.circOpen);
    if (oc) { // Pick A Spot For Us: spots the most people in the circle saved, lifted by Loved It and pushed down by Skip It.
      const pool = {}, add = (fid, p, who, mine) => { const k = String(p.name || '').trim().toLowerCase(); if (!k) return;
        const e = pool[k] = pool[k] || { fid, p, who: [], loved: [], skip: [], mine: false }; if (!e.who.some(w => w.id === who.id)) e.who.push(who);
        if (p.v === 'loved') e.loved.push(who); if (p.v === 'skip') e.skip.push(who); if (mine) e.mine = true; };
      oc.ids.forEach(id => { if (id === me) { [...s.places].filter(p => !p.draft && isFinite(p.lat)).forEach(p => add(null, { ...p, v: p.verdict, been: p.visited }, meP, true)); return; }
        if (byId[id]) this.frSpots(id).forEach(p => add(id, p, byId[id], false)); });
      const picks = Object.values(pool).map(e => ({ ...e, score: e.who.length * 2 + e.loved.length * 2 - e.skip.length * 3 })).filter(e => e.score > 2 || e.loved.length)
        .sort((a, b) => b.score - a.score).slice(0, 5).map((e, i) => { const f = e.fid ? fmtSpot(e.fid, e.p) : { key: 'm' + e.p.id, name: e.p.name, sub: e.p.area || '', img: placeImg(e.p), col: '#1B3DB8', emoji: '', mine: true, save: () => {} };
          const why = e.loved.length ? e.loved.map(w => w.name).slice(0, 2).join(' & ') + ' Loved It' : e.who.length + ' of You Saved It';
          return { ...f, key: 'pk' + i + f.key, who: e.who.slice(0, 4), why, mine: e.mine || f.mine, top: i === 0, openSpot: e.fid ? () => this.frOpenSpot(e.fid, e.p, !!e.p.been) : null,
            open: e.mine ? () => { const mp = s.places.find(x => x.name.trim().toLowerCase() === String(e.p.name).trim().toLowerCase()); if (mp) this.setState({ frOpen: false, circOpen: null, tab: 'map', selId: mp.id }); } : null }; });
      const feed = this.frFeed().filter(x => oc.ids.includes(x.f.id) && x.p).slice(0, 6).map(x => ({ ...fmtSpot(x.f.id, x.p), key: 'cf' + x.f.id + x.t, who: person(x.f), verb: x.verb, when: ago(x.t), openSpot: () => this.frOpenSpot(x.f.id, x.p, x.verb === 'went to') }));
      circle = { ...oc, picks, feed, confirm: !!s.circConfirm, close: () => this.setState({ circOpen: null, circConfirm: false }),
        edit: oc.mine ? () => this.setState({ circDraft: { id: oc.id, name: oc.name, letter: oc.letter, color: oc.color, members: (oc.raw.members || []).filter(id => byId[id]) } }) : null,
        askRemove: () => this.setState({ circConfirm: true }), cancelRemove: () => this.setState({ circConfirm: false }),
        remove: () => oc.mine ? this.circDelete(oc.id) : this.circLeave(oc.id) }; }
    const d = s.circDraft;
    const draft = d ? { ...d, isNew: !d.id, busy: !!s.circBusy, cols: CIRC_COLS.map(c => ({ c, on: d.color === c, pick: () => this.setState({ circDraft: { ...d, color: c } }) })),
      letterShown: (String(d.letter || d.name || 'C').trim()[0] || 'C').toUpperCase(), fg: d.color === '#FCCC0A' ? '#10183F' : '#FFFFFF',
      onName: e => this.setState({ circDraft: { ...d, name: e.target.value.slice(0, 40) } }), onLetter: e => this.setState({ circDraft: { ...d, letter: e.target.value.replace(/\s/g, '').slice(0, 1).toUpperCase() } }),
      people: friends.map(f => ({ ...f, on: d.members.includes(f.id), toggle: () => this.setState({ circDraft: { ...d, members: d.members.includes(f.id) ? d.members.filter(x => x !== f.id) : [...d.members, f.id] } }) })),
      save: e => { e && e.preventDefault && e.preventDefault(); this.circSave(); }, close: () => this.setState({ circDraft: null }) } : null;
    return { frCircles: circles, frCircSetup: !!s.circSetup, frCircle: circle, frCircDraft: draft,
      frNewCircle: () => this.setState({ circDraft: { name: '', letter: '', color: CIRC_COLS[(s.circles || []).length % CIRC_COLS.length], members: [] } }) }; },
  // Open the spot a friend saved: their profile, with the spot's sheet on top. Closing the sheet goes back to
  // where you tapped it (the feed, a circle or your own spot), not to their profile.
  frOpenSpot(fid, p, been) { if (!fid || !p) return;
    this.setState({ frOpen: true, frProfile: fid, frProfTab: been ? 'been' : 'saved', frProfCat: '', frListOpen: null, frProfSpot: fid + (p.id || p.name), frSpotBack: true, circOpen: null, circConfirm: false }); },
  // Hours for a friend's spot that didn't come with them: one lookup when its sheet opens, kept for this session.
  async frSpotHours(key, r) { if (this._hOff || !r || !r.name || !isFinite(r.lat)) return; this._frH = this._frH || {}; if (this._frH[key]) return; this._frH[key] = 1;
    const token = window.NYCSync && NYCSync.getToken ? await NYCSync.getToken() : null; if (!token) return;
    try { const r2 = await fetch(API('/api/hours'), { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + token },
        body: JSON.stringify({ spots: [{ id: 'f', q: placeQ(r), n: r.name, ll: [+r.lat, +r.lng] }] }) });
      if (r2.status === 503) { this._hOff = true; return; } if (!r2.ok) { this._frH[key] = 0; return; }
      const h = ((await r2.json()).hours || {}).f; this.setState(st => ({ frHours: { ...(st.frHours || {}), [key]: h || { none: 1 } } })); } catch (e) { this._frH[key] = 0; } },
  // Undo a save from a friend: take that spot back off your map (the copy saved from them if there are two).
  frUnsave(p) { const s = this.state, nm = String(p.name || '').trim().toLowerCase(), same = x => !x.draft && String(x.name || '').trim().toLowerCase() === nm && km([x.lat, x.lng], [p.lat, p.lng]) < 0.4;
    const all = [...s.places, ...(s.otherPlaces || [])].filter(same); if (!all.length) return;
    const hit = all.find(x => x.source === 'friend') || all[0];
    this.setState(st => ({ places: st.places.filter(x => x.id !== hit.id), otherPlaces: (st.otherPlaces || []).filter(x => x.id !== hit.id), plan: st.plan ? { ...st.plan, ids: (st.plan.ids || []).filter(x => x !== hit.id) } : st.plan,
      selId: st.selId === hit.id ? null : st.selId }));
    this.toast('Removed from Your Map.'); },
  frSave(fid, p) { if (this.onMyMap(p)) { this.toast('Already on Your Map.'); return; }
    this.saveToMyMap({ ...p, source: 'friend' }, this.frCats(fid)); },
  myBadges() { const s = this.state, sp = [...(s.places || []), ...(s.otherPlaces || [])].filter(p => !p.home), been = sp.filter(p => p.visited);
    const cats = Object.fromEntries((s.cats || []).map(c => [c.id, c])), lists = s.trips || [];
    const areas = new Set(been.map(p => p.area).filter(Boolean)).size;
    return { sp, been, lists, all: frBadgeRules(sp, been, lists.length, areas, cats).map(([ok, b]) => ({ ...b, ok: !!ok, sub: ok ? b.sub : b.left })) }; },
  myProfVals() { const s = this.state, st = s.frState || {}, Y = window.NYCSync || {};
    const { sp, been, lists, all } = this.myBadges();
    const earned = all.filter(b => b.ok), next = all.filter(b => !b.ok).sort((a, b) => (b.have / b.need) - (a.have / a.need))[0] || null;
    const name = (Y.displayName && Y.displayName()) || 'You', user = (s.frMe || {}).username;
    return { name, handle: user ? '@' + user : '', initial: (name.trim()[0] || 'Y').toUpperCase(),
      stats: [[sp.length, 'Spots'], [been.length, 'Been'], [lists.length, 'Lists'], [(st.friends || []).length, 'Friends']],
      badges: [...earned, ...all.filter(b => !b.ok)].map(b => ({ ...b, share: b.ok ? () => this.setState({ badgeNew: { key: b.key, mine: 1 } }) : null })), nEarned: earned.length, nAll: all.length,
      next: next && { label: next.label, pct: Math.round(100 * Math.min(1, next.have / next.need)), left: next.left + ' to Go.' },
      close: () => this.setState({ meOpen: false }),
      openAcct: () => this.setState({ meOpen: false, acctOpen: true }),
      openFriends: () => { this.setState({ meOpen: false, frOpen: true, frProfile: null }); if (Date.now() - (s.frAt || 0) > 30000) this.frRefresh(); },
      openSee: () => this.setState({ meOpen: false, frOpen: true, frSeeOpen: true }),
      openGuides: () => { this.setState({ meOpen: false, frOpen: false, tab: 'guides', selId: null }); this.guidesLoad && this.guidesLoad(); } }; },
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
    // Your Profile (tap your photo on the map): your counts, every badge (earned in color, the rest show what's left)
    // and the closest one still to earn.
    base.openMe = () => this.setState({ meOpen: true, acctOpen: false });
    base.myProf = s.meOpen ? this.myProfVals() : null;
    base.passId = s.passId || 'blue';
    base.pickPass = s.auth === 'signedIn' ? id => { try { localStorage.setItem('nycList.pass', id); } catch (e) {} this.setState({ passId: id }, () => this.frPublish()); } : null;
    if (!base.frOpen && !base.frDock) return base;
    const fmtSpot = (fid, p) => { const c = this.frCats(fid)[p.cat] || { name: 'Spot', color: '#888' };
      return { key: fid + (p.id || p.name), name: p.name, sub: [p.area, c.name].filter(Boolean).join(' · '), img: placeImg(p), col: c.color, emoji: emo(c), dish: (p.order || [])[0] || '', cat: p.cat || '', catName: c.name, area: p.area || '', been: !!p.been, v: VERDICTS[p.v] ? p.v : '', added: p.at ? ago(p.at) : '', raw: p,
        mine: this.onMyMap(p), save: e => { e && e.stopPropagation(); this.frSave(fid, p); }, unsave: e => { e && e.stopPropagation(); this.frUnsave(p); } }; };
    const feed = this.frFeed(), dayMs = 864e5, today = new Date(); today.setHours(0, 0, 0, 0);
    const groups = []; feed.forEach(x => { const g = x.t >= +today ? 'TODAY' : x.t >= +today - 6 * dayMs ? 'THIS WEEK' : 'EARLIER';
      let G = groups.find(y => y.label === g); if (!G) groups.push(G = { label: g, items: [] });
      if (x.b) { const item = 'badge:' + x.b, lk = (s.likes || []).filter(l => l.owner === x.f.id && l.item === item), bi = BADGE_INFO[x.b];
        G.items.push({ key: x.f.id + 'badge' + x.b, who: person(x.f), verb: 'earned', when: ago(x.t), badge: bi, name: bi.label, sub: bi.rule, withN: [],
          liked: lk.some(l => l.user_id === me), likes: lk.length, like: () => this.likeToggle(x.f.id, item), open: () => this.setState({ frProfile: x.f.id, frProfTab: 'saved' }) }); return; }
      const item = (x.p.id || x.p.name) + '|' + x.verb, lk = (s.likes || []).filter(l => l.owner === x.f.id && l.item === item);
      const withN = x.verb === 'went to' ? (x.p.with || []).filter(w => w.id !== x.f.id).map(w => w.id === me ? 'you' : frFirst(((st.friends || []).find(f => f.id === w.id) || {}).name || w.n)) : [];
      G.items.push({ ...fmtSpot(x.f.id, x.p), key: x.f.id + x.verb + (x.p.id || x.p.name), who: person(x.f), verb: x.verb, when: ago(x.t),
        withN, liked: lk.some(l => l.user_id === me), likes: lk.length, like: () => this.likeToggle(x.f.id, item), open: () => this.setState({ frProfile: x.f.id, frProfTab: 'saved' }),
        openSpot: () => this.frOpenSpot(x.f.id, x.p, x.verb === 'went to') }); });
    const friends = (st.friends || []).map(f => { const d = (s.frData || {})[f.id], sp = this.frSpots(f.id);
      return { ...person(f), sub: !d || d.mode === 'none' || !d.data || !d.data.spots ? 'Not Sharing Spots Yet' : sp.length + (sp.length === 1 ? ' Spot' : ' Spots') + ' · ' + sp.filter(p => p.been).length + ' Been',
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
      .map(t => ({ ...fmtSpot(t.f, t.p), who: t.who, open: () => this.frOpenSpot(t.f, t.p, !!t.p.been) }));
    const myAll = [...s.places, ...(s.otherPlaces || [])].filter(p => !p.draft);
    const meCard = { name: (window.NYCSync && NYCSync.displayName && NYCSync.displayName()) || 'You', handle: (s.frMe || {}).username ? '@' + s.frMe.username : '',
      counts: [[myAll.length, 'Spots'], [myAll.filter(p => p.visited).length, 'Been'], [(s.trips || []).filter(t => t.owner === me).length, 'Lists']], invite: () => this.frShare() };
    let prof = null; const pf = s.frProfile && (st.friends || []).find(f => f.id === s.frProfile);
    if (pf) { const d = (s.frData || {})[pf.id] || {}, sp = this.frSpots(pf.id), lists = (d.data && d.data.lists) || [], cats = this.frCats(pf.id);
      const tab = s.frProfTab || 'lists', been = sp.filter(p => p.been);
      prof = { ...person(pf), pass: d.data && typeof d.data.pass === 'string' ? d.data.pass : '', since: (d => isNaN(d) ? '' : d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }))(new Date(pf.since)), counts: [[sp.length, 'SPOTS'], [been.length, 'BEEN THERE'], [lists.length, 'LISTS']],
        sharing: d.mode && d.mode !== 'none', onlyBeen: d.mode === 'been',
        tabs: [['lists', 'Lists'], ['saved', 'Saved'], ['been', 'Been There']].map(([key, label]) => ({ key, label, on: tab === key, pick: () => this.setState({ frProfTab: key, frProfCat: '', frProfSpot: null }) })),
        tab, lists: lists.map((l, i) => { const w = WALLET[i % WALLET.length], open = s.frListOpen === l.id;
          return { key: l.id, name: l.name, code: listCode(l.name), n: l.stops.length, bg: w[1], fg: w[3], line: w[2], open, toggle: () => this.setState({ frListOpen: open ? null : l.id }),
            stops: open ? l.stops.map((p, j) => ({ ...fmtSpot(pf.id, p), key: l.id + j })) : [] }; }),
        spots: [], cat: s.frProfCat || '', openSpot: s.frProfSpot || null,
        pickCat: k => this.setState({ frProfCat: k, frProfSpot: null, frSpotBack: false }), toggleSpot: k => this.setState({ frProfSpot: s.frProfSpot === k ? null : k, frSpotBack: false }),
        back: () => this.setState({ frProfile: null, frConfirm: null, frProfCat: '', frProfSpot: null, frSpotBack: false }), confirm: s.frConfirm === pf.id,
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
        // What the place is: open now or not (hours they had, else one lookup), its address and phone.
        const hrs = r.hours || (s.frHours || {})[os.key], oi = hrs && !hrs.none ? openInfo({ ...r, hours: hrs }) : null;
        if (!hrs) setTimeout(() => this.frSpotHours(os.key, r), 0);
        // The navy bar: the fastest way there from Home, and the price.
        const trip = {}; try { if (s.home && isFinite(r.lat) && reach([s.home.lat, s.home.lng], [r.lat, r.lng])) { const bo = bestOf(estimate([s.home.lat, s.home.lng], [r.lat, r.lng]));
          trip.homeMin = Math.max(1, Math.round(bo.min)); trip.homeMode = bo.mode === 'subway' ? 'transit' : bo.mode;
          trip.homeModeLabel = bo.mode === 'walk' ? 'Walk' : bo.mode === 'drive' ? 'Drive' : bo.mode === 'rail' ? 'Train' : CUR.id === 'nyc' ? 'Subway' : 'Transit'; } } catch (e) {}
        const goMine = mine ? () => this.setState({ frOpen: false, frProfile: null, frProfSpot: null, frSpotBack: false, tab: 'map', selId: mine.id }) : null;
        // Reviews from everyone who's been (shared by Google place, like your own spots). Mine if it's on my map.
        const rv = {}; { const me = NYCSync.currentUser && NYCSync.currentUser(), rp = mine ? (mine.gid || !r.gid ? mine : { ...mine, gid: r.gid }) : { id: 'f:' + os.key, name: r.name, address: r.address || '', area: r.area || '', lat: r.lat, lng: r.lng, city: r.city, ...(r.gid ? { gid: r.gid } : {}) };
          (this._revSpots = this._revSpots || {})[rp.id] = rp;
          const rk = (s.reviews[rp.id] || {}).key, rl = rk && s.reviews[rk] ? s.reviews[rk].list : null;
          const on = s.auth === 'signedIn' && !this._revOff && !(s.reviews[rp.id] || {}).none;
          if (on && !rk && !(this._revQ && this._revQ[rp.id])) { (this._revQ = this._revQ || {})[rp.id] = 1; setTimeout(() => this.loadReviews(rp), 0); }
          if (on && rl && (rl.length || mine)) { const n = rl.length, avg = n ? rl.reduce((a, x) => a + x.stars, 0) / n : 0, my = rl.find(x => me && x.user_id === me.id);
            Object.assign(rv, { revShow: true, revN: n, revAvg: n ? (Math.round(avg * 10) / 10).toFixed(1) : '', revStars: Math.round(avg), revMine: !!my, revLabel: my ? 'Edit Your Review' : 'Write a Review',
              revList: rl.map(x => ({ key: x.id, name: me && x.user_id === me.id ? 'You' : (x.name || 'Someone'), initial: (x.name || '?')[0].toUpperCase(), stars: x.stars, body: x.body, photo: x.photo, isMine: !!(me && x.user_id === me.id),
                ago: new Date(x.updated_at || x.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: new Date(x.updated_at || x.created_at).getFullYear() === new Date().getFullYear() ? undefined : 'numeric' }),
                menuOpen: s.reviewMenu === x.id, onMenu: () => this.setState({ reviewMenu: s.reviewMenu === x.id ? null : x.id }), onReport: () => this.reportReview(x, rp), onBlock: () => this.blockReviewer(x, rp) })),
              onWriteReview: mine ? () => this.openReview(rp) : null }); } }
        prof.sheet = { ...os, ...trip, ...rv, note: r.note || '', order: r.order || [], price: r.price ? PRICES[(r.price || 1) - 1] : '', station: st,
          hasPrice: !!r.price, priceHint: r.price ? PRICE_HINT[r.price - 1].replace(' A Person', '/Person') : '', catFg: fgFor(os.col),
          srcBadge: r.url && src && r.source !== 'manual' ? 'Saved from ' + src.label : '',
          hours: oi ? oi.label : '', hoursCol: oi ? (oi.open ? (oi.soon ? '#FF6B1A' : C.green) : '#E8242C') : '', address: r.address || '',
          phone: hrs && hrs.ph || '', tel: hrs && hrs.tel ? 'tel:' + hrs.tel : '',
          getThere: mine ? () => { goMine(); setTimeout(() => this.openRouteFor(mine.id), 60); } : () => window.open('https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(placeQ(r)), '_blank'),
          source: r.url && src ? { label: src.label, open: () => window.open(r.url, '_blank') } : null, dirs: () => window.open('https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(placeQ(r)), '_blank'),
          viewMine: goMine,
          close: () => this.setState(s.frSpotBack ? { frProfSpot: null, frProfile: null, frSpotBack: false } : { frProfSpot: null }) }; }
      // Community bits for the profile options: their recent activity, spots you both have, their taste by
      // category, places been, simple badges, and what you share back.
      prof.activity = sp.flatMap(p => [p.vat && { t: p.vat, verb: 'Went to', p }, p.at && d.mode === 'all' && { t: p.at, verb: 'Saved', p }].filter(Boolean))
        .sort((a, b) => b.t - a.t).slice(0, 12).map((a, i) => { const f = fmtSpot(pf.id, a.p); return { ...f, openKey: f.key, key: 'act' + i + f.key, verb: a.verb, when: ago(a.t) }; });
      prof.common = sp.filter(p => this.onMyMap(p)).map(p => fmtSpot(pf.id, p));
      { const m = {}; sp.forEach(p => { const c = cats[p.cat] || { name: 'Spot', color: '#8A8FA8' }; const k = p.cat || '_'; (m[k] = m[k] || { key: k, name: c.name, col: c.color, emoji: emo(c), n: 0 }).n++; });
        prof.mix = Object.values(m).sort((a, b) => b.n - a.n); }
      prof.areas = new Set(been.map(p => p.area).filter(Boolean)).size;
      // Badges, named the way people talk. top/bot are the short words printed on the sticker.
      // Badges, named the way people talk. top/bot are the short words printed on the sticker.
      { const all = frBadgeRules(sp, been, lists.length, prof.areas, cats);
        // Preview only: ?badges=all shows every badge with its rule; ?badges=hood,plan,main shows just those, in that order.
        const pick = window.__fball || (location.search.match(/[?&]badges=([a-z,]+)/) || [])[1], showAll = pick === 'all' || pick === 1;
        prof.badges = pick && !showAll ? String(pick).split(',').map(k => (all.find(([, b]) => b.key === k) || [])[1]).filter(Boolean)
          : all.filter(([ok]) => ok || showAll).map(([ok, b]) => showAll ? { ...b, sub: b.rule } : b); }
      prof.myMode = (s.frMe || {}).mode || 'none';
      prof.empty = tab === 'lists' ? (!lists.length ? frFirst(pf.name) + ' Hasn’t Shared Any Lists Yet.' : '') : !prof.spots.length ? (!prof.sharing ? frFirst(pf.name) + ' Isn’t Sharing Spots Yet.' : tab === 'been' ? 'No Been There Spots Yet.' : 'Nothing Saved to Show Yet.') : ''; }
    const m = s.frMe || {}, mine = (s.trips || []).filter(t => t.owner === me);
    return { ...base,
      frClose: () => this.setState({ frOpen: false, frProfile: null, frAddOpen: false, frSeeOpen: false, frConfirm: null }),
      frSetup: s.frSetup === 'missing', frTab: s.frTab || 'feed', frSetTab: t => this.setState({ frTab: t }),
      frMeName: (window.NYCSync && NYCSync.displayName && NYCSync.displayName()) || 'You', frOpenAcct: () => this.setState({ frOpen: false, acctOpen: true }),
      frPeople: friends, frCount: friends.length, frGroups: groups, frTrending: trending, frMeCard: meCard, frIncoming: incoming,
      frFeedEmpty: !groups.length ? (friends.length ? 'Nothing New from Your Friends Yet.\nWhen They Add Spots or Go Somewhere, It Shows Up Here.' : 'Add Your Friends to See Where They’re Going and What They’re Saving.') : '',
      frProf: prof,
      frAdd: s.frAddOpen ? { q: s.frQ || '', onQ: e => this.frSearch(e.target.value), clearQ: () => this.frSearch(''), searching: !!s.frSearching,
        results: (s.frRes || []).map(r => ({ ...person(r), status: r.status, add: () => this.frAddUser(r.username), accept: () => this.frAccept(r.id).then(() => this.frSearch(s.frQ, true)),
          open: r.status === 'friends' ? () => this.setState({ frAddOpen: false, frProfile: r.id, frProfTab: 'lists' }) : null })),
        none: s.frRes && !s.frRes.length && !s.frSearching ? 'No One with That Username Yet.' : '',
        link: this.frLink().replace(/^https?:\/\//, ''), share: () => this.frShare(), copy: () => this.frCopy(), close: () => this.setState({ frAddOpen: false }),
        incoming: (st.incoming || []).map(r => ({ ...person(r), when: ago(new Date(r.at).getTime()), accept: () => this.frAccept(r.id), decline: () => this.frDecline(r.id) })),
        outgoing: (st.outgoing || []).map(r => ({ ...person(r), name: r.name ? frFirst(r.name) : 'Someone', when: ago(new Date(r.at).getTime()), cancel: () => this.frDecline(r.id, true) })),
        friends: friends.map(f => ({ ...f, remove: () => this.setState({ frConfirm: f.id }), confirm: s.frConfirm === f.id, sure: () => this.frRemove(f.id), notSure: () => this.setState({ frConfirm: null }) })) } : null,
      frOpenAdd: () => this.setState({ frAddOpen: true, frConfirm: null, frQ: '', frRes: null }),
      frSee: s.frSeeOpen ? { modes: [['all', 'Everything', 'Spots You Add and Places You’ve Been'], ['been', 'Only Places I’ve Been', 'Not Your To-Try List'], ['none', 'Nobody', 'Friends See Nothing New from You']]
          .map(([key, label, sub]) => ({ key, label, sub, on: (m.mode || 'none') === key, pick: () => this.frSetSee({ mode: key }) })),
        lists: mine.map((t, i) => { const on = (m.lists || []).includes(t.id); return { key: t.id, name: t.name, col: WALLET[i % WALLET.length][1], on,
          toggle: () => this.frSetSee({ lists: on ? (m.lists || []).filter(x => x !== t.id) : [...(m.lists || []), t.id] }) }; }),
        noLists: !mine.length, kept: [...s.places, ...(s.otherPlaces || [])].filter(p => p.fpriv).length, close: () => this.setState({ frSeeOpen: false }) } : null,
      frOpenSee: () => this.setState({ frSeeOpen: true }),
      ...this.circVals(friends, person, fmtSpot),
      frSeeLabel: { all: 'Friends See Everything', been: 'Friends See Places You’ve Been', none: 'Friends See Nothing Yet' }[m.mode || 'none'] };
  }
});
