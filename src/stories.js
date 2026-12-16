// Stories (supabase/stories.sql): a photo of a spot you're at, with an optional line of text, that your friends
// see for 24 hours. They show as rings on your friends' photos at the top of the Friends page; tap one to watch.
// Each story is tagged to a spot so friends can save it to their map. Report and Block are on every friend's story
// (Apple asks for both on posts from other people). The photo goes in your own folder of the "avatars" bucket
// (story-<id>.jpg) and is removed when you delete the story or the next time you open Friends after it ends.
// Likes (the heart on a friend's activity card) live in the same SQL file: nyc_likes, item "<spot id>|<verb>".
"use strict";
const STORY_SEEN = 'nycList.storySeen';
const STORY_MS = 5000;   // how long each story shows before the next one
const storySeenGet = () => { try { return JSON.parse(localStorage.getItem(STORY_SEEN) || '{}') || {}; } catch (e) { return {}; } };
const storySeenPut = m => { try { localStorage.setItem(STORY_SEEN, JSON.stringify(m)); } catch (e) {} };
const storyId = () => (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => (Math.random() * 16 | 0).toString(16));

Object.assign(Component.prototype, {
  async storiesLoad() { const k = this.frClient(); if (!k) return;
    try { const { data, error } = await k.c.from('nyc_stories').select('id,user_id,name,photo,caption,spot,created_at,expires_at')
        .gt('expires_at', new Date().toISOString()).order('created_at', { ascending: true }).limit(400);
      if (error) { if (this.pubMissing(error) || /nyc_stories/.test(error.message || '')) this.setState({ storySetup: 'missing' }); return; }
      this.setState({ stories: data || [], storySetup: '' }); } catch (e) { return; }
    // Clear away your own stories that have ended (the row and its photo).
    if (Date.now() - (this._storyClean || 0) < 6e5) return; this._storyClean = Date.now();
    try { const old = await k.c.from('nyc_stories').select('id').eq('user_id', k.u.id).lte('expires_at', new Date().toISOString()).limit(50);
      for (const x of old.data || []) { NYCSync.removeImage('story-' + x.id); await k.c.from('nyc_stories').delete().eq('id', x.id); } } catch (e) {} },
  async likesLoad() { const k = this.frClient(); if (!k) return;
    try { const { data, error } = await k.c.from('nyc_likes').select('user_id,owner,item').gt('created_at', new Date(Date.now() - 46 * 864e5).toISOString()).limit(3000);
      if (error) return; this.setState({ likes: data || [] }); } catch (e) {} },
  async likeToggle(owner, item) { const k = this.frClient(); if (!k) return;
    const s = this.state, mine = (s.likes || []).some(x => x.user_id === k.u.id && x.owner === owner && x.item === item);
    this.setState(st => ({ likes: mine ? (st.likes || []).filter(x => !(x.user_id === k.u.id && x.owner === owner && x.item === item)) : [...(st.likes || []), { user_id: k.u.id, owner, item }] }));
    try { const r = mine ? await k.c.from('nyc_likes').delete().match({ user_id: k.u.id, owner, item }) : await k.c.from('nyc_likes').insert({ owner, item });
      if (r.error) { if (this.pubMissing(r.error)) this.toast('Likes need one setup step: run supabase/stories.sql.'); this.likesLoad(); } } catch (e) {} },

  // Posting: pick a photo, tag a spot (nearest of yours first), add a line, share.
  storyStart(file) { if (!file) return; const url = URL.createObjectURL(file), s = this.state;
    const mine = [...s.places, ...(s.otherPlaces || [])].filter(p => !p.draft && isFinite(p.lat));
    const near = s.here ? mine.slice().sort((a, b) => km(s.here, [a.lat, a.lng]) - km(s.here, [b.lat, b.lng]))[0] : null;
    this.setState({ storyNew: { file, url, spotId: near && km(s.here, [near.lat, near.lng]) < 0.4 ? near.id : '', q: '', caption: '', busy: false, pick: false } }); },
  storyClose() { const n = this.state.storyNew; if (n && n.url) try { URL.revokeObjectURL(n.url); } catch (e) {} this.setState({ storyNew: null }); },
  async storyPost() { const k = this.frClient(), s = this.state, n = s.storyNew; if (!k || !n || n.busy) return;
    const p = [...s.places, ...(s.otherPlaces || [])].find(x => x.id === n.spotId);
    if (!p) { this.setState({ storyNew: { ...n, pick: true } }); this.toast('Tag the spot first.'); return; }
    this.setState({ storyNew: { ...n, busy: true } });
    try { const id = storyId(), b = await shrinkImage(n.file, 1080, 1440), up = await NYCSync.uploadImage('story-' + id, b);
      if (up.error) throw new Error(photoErr(up.error));
      const c = s.cats.find(x => x.id === p.cat) || { name: 'Spot', color: '#8A8FA8' };
      const spot = { id: p.id, name: p.name, area: p.area || '', lat: +p.lat, lng: +p.lng, cat: c.name, col: c.color, emoji: emo(c), city: p.city || CUR.id,
        ...(p.address ? { address: p.address } : {}), ...(p.gid ? { gid: p.gid } : {}), ...(p.price ? { price: p.price } : {}), ...((p.order || []).length ? { order: p.order.slice(0, 3) } : {}) };
      const name = (NYCSync.displayName && NYCSync.displayName()) || '';
      const r = await k.c.from('nyc_stories').insert({ id, name: name.slice(0, 80), photo: up.url, caption: (n.caption || '').trim().slice(0, 200), spot });
      if (r.error) { NYCSync.removeImage('story-' + id); throw new Error(this.pubMissing(r.error) ? 'Stories need one setup step: run supabase/stories.sql.' : 'Couldn’t share it. Check your connection?'); }
      this.storyClose(); this.toast('Your story is up for 24 hours.'); this.storiesLoad();
    } catch (e) { this.setState(st => ({ storyNew: st.storyNew && { ...st.storyNew, busy: false } })); this.toast((e && e.message) || 'Couldn’t share it.'); } },

  // Watching: the people with stories, in ring order; tap the right side for next, left for back.
  storyOpen(uid) { const order = this.storyOrder(), u = Math.max(0, order.indexOf(uid)), list = this.storyList(order[u]), seen = storySeenGet();
    const i = Math.max(0, list.findIndex(x => !seen[x.id])); this.setState({ storyView: { u, i, at: Date.now() }, storyMenu: '' }); this.storyTick(); },
  storyOrder() { const s = this.state, me = NYCLists.uid(), seen = storySeenGet(), by = {};
    (s.stories || []).forEach(x => { (by[x.user_id] = by[x.user_id] || []).push(x); });
    const ids = Object.keys(by).filter(id => id !== me);
    ids.sort((a, b) => { const ua = by[a].some(x => !seen[x.id]) ? 0 : 1, ub = by[b].some(x => !seen[x.id]) ? 0 : 1;
      return ua - ub || Date.parse(by[b][by[b].length - 1].created_at) - Date.parse(by[a][by[a].length - 1].created_at); });
    return by[me] ? [me, ...ids] : ids; },
  storyList(uid) { return (this.state.stories || []).filter(x => x.user_id === uid); },
  storyStep(d) { const v = this.state.storyView; if (!v) return; const order = this.storyOrder(); let { u, i } = v;
    const list = this.storyList(order[u]); i += d;
    if (i >= list.length) { u++; i = 0; if (u >= order.length) return this.storyEnd(); const seen = storySeenGet(), nl = this.storyList(order[u]); i = Math.max(0, nl.findIndex(x => !seen[x.id])); }
    if (i < 0) { if (u === 0) i = 0; else { u--; i = this.storyList(order[u]).length - 1; } }
    this.setState({ storyView: { u, i, at: Date.now() }, storyMenu: '' }); },
  storyEnd() { clearTimeout(this._storyT); this.setState({ storyView: null, storyMenu: '' }); },
  storyTick() { clearTimeout(this._storyT); this._storyT = setTimeout(() => { const v = this.state.storyView; if (!v) return;
    if (this.state.storyMenu) { this.setState({ storyView: { ...v, at: Date.now() } }); return this.storyTick(); }
    if (Date.now() - v.at >= STORY_MS - 30) this.storyStep(1); this.storyTick(); }, 250); },
  storyMarkSeen(id) { const m = storySeenGet(); if (m[id]) return; m[id] = Date.now();
    const cut = Date.now() - 2 * 864e5; Object.keys(m).forEach(k => { if (m[k] < cut) delete m[k]; }); storySeenPut(m); },
  async storyDelete(x) { const k = this.frClient(); if (!k) return; this.storyEnd();
    this.setState(st => ({ stories: (st.stories || []).filter(y => y.id !== x.id) }));
    try { await k.c.from('nyc_stories').delete().eq('id', x.id); NYCSync.removeImage('story-' + x.id); this.toast('Story deleted.'); } catch (e) {} },
  async storyReport(x) { const k = this.frClient(); if (!k) return; this.storyEnd();
    this.setState(st => ({ stories: (st.stories || []).filter(y => y.id !== x.id) }));
    try { await k.c.from('nyc_story_reports').insert({ story_id: x.id, reason: 'reported in app' }); } catch (e) {}
    this.toast('Thanks for telling us. We’ll look at it within 24 hours.'); },
  async storyBlock(x) { const k = this.frClient(); if (!k) return; this.storyEnd();
    this.setState(st => ({ stories: (st.stories || []).filter(y => y.user_id !== x.user_id) }));
    try { await k.c.from('nyc_blocks').insert({ blocked: x.user_id }); } catch (e) {}
    this.toast('Blocked. You won’t see their stories or reviews.'); },

  storyVals() { if (this.state.auth !== 'signedIn') return { storyPeople: [], storyRing: () => '' };
    const s = this.state, me = window.NYCLists && NYCLists.uid(), seen = storySeenGet(), friends = (s.frState || {}).friends || [];
    const byId = {}; friends.forEach(f => { byId[f.id] = f; });
    const photo = id => window.NYCSync && NYCSync.avatarUrl ? NYCSync.avatarUrl(id, 0) : null;
    const who = (uid, fallback) => { const f = byId[uid], n = uid === me ? 'You' : f ? frFirst(f.name || f.username) : frFirst(fallback || 'Friend');
      return { id: uid, name: n, initial: ((uid === me ? (NYCSync.displayName && NYCSync.displayName()) : (f && (f.name || f.username)) || fallback) || '?').trim().charAt(0).toUpperCase() || '?', bg: uid === me ? '#1B3DB8' : frCol(uid), src: photo(uid) }; };
    const by = {}; (s.stories || []).forEach(x => { (by[x.user_id] = by[x.user_id] || []).push(x); });
    const ring = uid => !by[uid] ? '' : by[uid].some(x => !seen[x.id]) ? 'new' : 'seen';
    const out = { storySetup: s.storySetup === 'missing', storyRing: ring, storyMine: !!by[me],
      storyOpen: uid => this.storyOpen(uid), storyPick: e => { const f = e.target.files && e.target.files[0]; e.target.value = ''; this.storyStart(f); } };
    // The ring row: Add, then you (if your story is up), then friends with new stories, seen stories, then the rest.
    const order = this.storyOrder(), rest = friends.map(f => f.id).filter(id => !by[id]);
    out.storyPeople = [...order, ...rest].map(id => ({ ...who(id, (by[id] || [])[0] && by[id][0].name), ring: ring(id) }));
    const n = s.storyNew;
    if (n) { const mine = [...s.places, ...(s.otherPlaces || [])].filter(p => !p.draft && isFinite(p.lat)), cat = id => s.cats.find(c => c.id === id) || { name: 'Spot', color: '#8A8FA8' };
      const q = (n.q || '').trim().toLowerCase(), sel = mine.find(p => p.id === n.spotId);
      const list = (q ? mine.filter(p => (p.name + ' ' + (p.area || '')).toLowerCase().includes(q)) : s.here ? mine.slice().sort((a, b) => km(s.here, [a.lat, a.lng]) - km(s.here, [b.lat, b.lng])) : mine.slice().reverse()).slice(0, 30);
      const fmt = p => { const c = cat(p.cat); return { key: p.id, name: p.name, sub: [p.area, c.name].filter(Boolean).join(' · '), col: c.color, emoji: emo(c), on: p.id === n.spotId, pick: () => this.setState({ storyNew: { ...this.state.storyNew, spotId: p.id, pick: false, q: '' } }) }; };
      out.storyNew = { url: n.url, busy: n.busy, caption: n.caption, q: n.q, picking: n.pick || !sel, spot: sel ? fmt(sel) : null, spots: list.map(fmt), empty: !mine.length,
        onCaption: e => this.setState({ storyNew: { ...this.state.storyNew, caption: e.target.value.slice(0, 200) } }),
        onQ: e => this.setState({ storyNew: { ...this.state.storyNew, q: e.target.value } }),
        changeSpot: () => this.setState({ storyNew: { ...this.state.storyNew, pick: true } }),
        post: () => this.storyPost(), close: () => this.storyClose() }; }
    const v = s.storyView;
    if (v) { const uid = order[v.u], list = this.storyList(uid), x = list[v.i];
      if (!x) { setTimeout(() => this.storyEnd(), 0); return out; }
      this.storyMarkSeen(x.id);
      const sp = x.spot || {}, w = who(uid, x.name), own = uid === me, saved = !own && sp.name && this.onMyMap({ name: sp.name, lat: sp.lat, lng: sp.lng });
      const cats = { st: { id: 'st', name: sp.cat || 'Spot', color: sp.col || '#8A8FA8', emoji: sp.emoji } };
      out.storyView = { key: x.id, who: w, own, when: ago(Date.parse(x.created_at)), photo: x.photo, caption: x.caption, n: list.length, i: v.i, at: v.at, dur: STORY_MS,
        spot: sp.name ? { name: sp.name, sub: [sp.area, sp.cat].filter(Boolean).join(' · '), col: sp.col || '#8A8FA8', emoji: sp.emoji || '📍' } : null,
        saved, save: () => { if (saved) return; this.saveToMyMap({ ...sp, cat: 'st', source: 'friend' }, cats); },
        next: () => this.storyStep(1), prev: () => this.storyStep(-1), close: () => this.storyEnd(),
        menu: s.storyMenu, openMenu: () => this.setState({ storyMenu: 'menu' }), closeMenu: () => this.setState({ storyMenu: '' }),
        askBlock: () => this.setState({ storyMenu: 'block' }),
        report: () => this.storyReport(x), block: () => this.storyBlock(x), del: () => this.storyDelete(x) }; }
    return out; },
});
