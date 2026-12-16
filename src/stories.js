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

// The story editor (like Instagram or Snapchat): filters, words you can drag, drawing, and a spot sticker, all on a
// 9:16 photo. Positions are fractions of the frame (0 to 1) so the preview and the 1080×1920 picture match.
const STORY_FILTERS = [['none', 'Original', ''], ['bright', 'Bright', 'brightness(1.12) contrast(1.05) saturate(1.1)'], ['warm', 'Warm', 'sepia(.28) saturate(1.3) brightness(1.03)'],
  ['cool', 'Cool', 'saturate(1.1) hue-rotate(-14deg) brightness(1.04)'], ['vivid', 'Vivid', 'saturate(1.6) contrast(1.12)'], ['film', 'Film', 'contrast(.9) saturate(.8) sepia(.2) brightness(1.05)'], ['bw', 'B&W', 'grayscale(1) contrast(1.1)']];
const STORY_COLS = ['#FFFFFF', '#10183F', '#FFC425', '#1B3DB8', '#E5402B', '#F45FA0', '#1F9D6B'];
const STORY_SIZES = { s: .055, m: .08, l: .115 };   // text size as a share of the picture's width
// Filters drawn by hand where the canvas can't (older Safari): the same CSS steps, done on the pixels.
function storyPixels(g, w, h, css) {
  const ops = [...String(css || '').matchAll(/([a-z-]+)\(([-\d.]+)(deg)?\)/g)].map(m => [m[1], +m[2]]); if (!ops.length) return;
  const mat = (a, k, M) => { const r = a[0], gg = a[1], b = a[2]; a[0] = r + (M[0] * r + M[1] * gg + M[2] * b - r) * k; a[1] = gg + (M[3] * r + M[4] * gg + M[5] * b - gg) * k; a[2] = b + (M[6] * r + M[7] * gg + M[8] * b - b) * k; };
  const sat = k => [.213 + .787 * k, .715 - .715 * k, .072 - .072 * k, .213 - .213 * k, .715 + .285 * k, .072 - .072 * k, .213 - .213 * k, .715 - .715 * k, .072 + .928 * k];
  const hue = d => { const a = d * Math.PI / 180, c = Math.cos(a), sn = Math.sin(a);
    return [.213 + c * .787 - sn * .213, .715 - c * .715 - sn * .715, .072 - c * .072 + sn * .928, .213 - c * .213 + sn * .143, .715 + c * .285 + sn * .14, .072 - c * .072 - sn * .283, .213 - c * .213 - sn * .787, .715 - c * .715 + sn * .715, .072 + c * .928 + sn * .072]; };
  const SEP = [.393, .769, .189, .349, .686, .168, .272, .534, .131], GRAY = sat(0);
  const im = g.getImageData(0, 0, w, h), d = im.data, px = [0, 0, 0];
  for (let i = 0; i < d.length; i += 4) { px[0] = d[i]; px[1] = d[i + 1]; px[2] = d[i + 2];
    for (const [op, k] of ops) {
      if (op === 'brightness') { px[0] *= k; px[1] *= k; px[2] *= k; }
      else if (op === 'contrast') { px[0] = (px[0] - 128) * k + 128; px[1] = (px[1] - 128) * k + 128; px[2] = (px[2] - 128) * k + 128; }
      else if (op === 'saturate') mat(px, 1, sat(k)); else if (op === 'hue-rotate') mat(px, 1, hue(k));
      else if (op === 'sepia') mat(px, k, SEP); else if (op === 'grayscale') mat(px, k, GRAY); }
    d[i] = px[0]; d[i + 1] = px[1]; d[i + 2] = px[2]; }
  g.putImageData(im, 0, 0); }
// Rounded rectangle path (for the text backgrounds and the spot sticker).
const rrect = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };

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
    this.setState({ storyNew: { file, url, spotId: near && km(s.here, [near.lat, near.lng]) < 0.4 ? near.id : '', q: '', caption: '', busy: false, pick: false,
      filter: 'none', texts: [], strokes: [], mode: '', col: '#FFFFFF', tdraft: '', tbg: false, tsize: 'm', editId: null, sticker: { x: .5, y: .8 }, stickerOn: true } }); },
  storyEd(patch) { this.setState(st => ({ storyNew: st.storyNew && { ...st.storyNew, ...(typeof patch === 'function' ? patch(st.storyNew) : patch) } })); },
  // The finished picture: the photo (cover-cropped to 9:16) with its filter, the drawing, the words and the spot sticker.
  storyRender() { const n = this.state.storyNew, s = this.state, W = 1080, H = 1920;
    const p = [...s.places, ...(s.otherPlaces || [])].find(x => x.id === n.spotId);
    return new Promise((res, rej) => { const im = new Image(); im.onload = () => { try {
      const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), css = (STORY_FILTERS.find(f => f[0] === n.filter) || [])[2] || '';
      const k = Math.max(W / im.naturalWidth, H / im.naturalHeight), iw = im.naturalWidth * k, ih = im.naturalHeight * k;
      g.fillStyle = '#000'; g.fillRect(0, 0, W, H); let canFilter = false;
      if (css) { try { g.filter = css; canFilter = g.filter === css; } catch (e) {} }
      g.drawImage(im, (W - iw) / 2, (H - ih) / 2, iw, ih); g.filter = 'none';
      if (css && !canFilter) storyPixels(g, W, H, css);
      n.strokes.forEach(st => { if (st.pts.length < 2 && !st.pts.length) return; g.strokeStyle = st.col; g.lineWidth = st.w * W; g.lineCap = 'round'; g.lineJoin = 'round';
        g.beginPath(); st.pts.forEach(([x, y], i) => i ? g.lineTo(x * W, y * H) : g.moveTo(x * W, y * H)); if (st.pts.length === 1) g.lineTo(st.pts[0][0] * W + .1, st.pts[0][1] * H); g.stroke(); });
      n.texts.forEach(t => { const px = Math.round(STORY_SIZES[t.size || 'm'] * W); g.font = `800 ${px}px Inter, system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
        const lines = String(t.t).split('\n'), lh = px * 1.22, tw = Math.max(...lines.map(l => g.measureText(l).width)), th = lh * lines.length, cx = t.x * W, cy = t.y * H;
        if (t.bg) { g.fillStyle = t.col === '#FFFFFF' ? '#10183F' : '#FFFFFF'; rrect(g, cx - tw / 2 - px * .4, cy - th / 2 - px * .22, tw + px * .8, th + px * .44, px * .35); g.fill(); }
        g.fillStyle = t.col; if (!t.bg) { g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = px * .25; }
        lines.forEach((l, i) => g.fillText(l, cx, cy - th / 2 + lh * (i + .5))); g.shadowBlur = 0; });
      if (p && n.stickerOn) { const px = 44, label = '📍 ' + p.name; g.font = `800 ${px}px Inter, system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
        const tw = Math.min(W * .8, g.measureText(label).width), cx = n.sticker.x * W, cy = n.sticker.y * H, bw = tw + 64, bh = 96;
        g.shadowColor = 'rgba(0,0,0,.25)'; g.shadowBlur = 24; g.fillStyle = '#FFFFFF'; rrect(g, cx - bw / 2, cy - bh / 2, bw, bh, 48); g.fill(); g.shadowBlur = 0;
        g.fillStyle = '#1B3DB8'; g.fillText(label, cx, cy + 2, W * .8); }
      c.toBlob(b => b ? res(b) : rej(new Error('Couldn’t make the picture.')), 'image/jpeg', .84); } catch (e) { rej(e); } };
      im.onerror = () => rej(new Error('Couldn’t read that photo.')); im.src = n.url; }); },
  storyClose() { const n = this.state.storyNew; if (n && n.url) try { URL.revokeObjectURL(n.url); } catch (e) {} this.setState({ storyNew: null }); },
  async storyPost() { const k = this.frClient(), s = this.state, n = s.storyNew; if (!k || !n || n.busy) return;
    const p = [...s.places, ...(s.otherPlaces || [])].find(x => x.id === n.spotId);
    if (!p) { this.setState({ storyNew: { ...n, pick: true } }); this.toast('Tag the spot first.'); return; }
    this.setState({ storyNew: { ...n, busy: true } });
    try { const id = storyId(), b = await this.storyRender(), up = await NYCSync.uploadImage('story-' + id, b);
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
      const ed = p => this.storyEd(p), pos = e => { const f = document.querySelector('[data-story-frame]'); if (!f) return [.5, .5]; const r = f.getBoundingClientRect();
        return [Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), Math.max(0, Math.min(1, (e.clientY - r.top) / r.height))]; };
      const css = (STORY_FILTERS.find(f => f[0] === n.filter) || [])[2] || '';
      out.storyNew = { url: n.url, busy: n.busy, q: n.q, picking: n.pick, spot: sel ? fmt(sel) : null, spots: list.map(fmt), empty: !mine.length,
        css, mode: n.mode, col: n.col, cols: STORY_COLS, editId: n.editId, tdraft: n.tdraft, tbg: n.tbg, tsize: n.tsize, editing: !!n.editId, sizes: STORY_SIZES,
        filters: STORY_FILTERS.map(([k, label, c]) => ({ key: k, label, css: c, on: n.filter === k, pick: () => ed({ filter: k }) })),
        texts: n.texts, strokes: n.strokes, sticker: sel && n.stickerOn ? { ...n.sticker, name: sel.name } : null,
        onQ: e => ed({ q: e.target.value }), changeSpot: () => ed({ pick: true, mode: '' }), closePick: () => ed({ pick: false }),
        setMode: m => ed(st => ({ mode: st.mode === m ? '' : m })), setCol: c => ed({ col: c }),
        openText: () => ed({ mode: 'text', tdraft: '', editId: null, tbg: false, tsize: 'm' }),
        onTDraft: e => ed({ tdraft: e.target.value.slice(0, 120) }), toggleBg: () => ed(st => ({ tbg: !st.tbg })), setSize: z => ed({ tsize: z }),
        textDone: () => ed(st => { const t = (st.tdraft || '').trim(); let texts = st.texts;
          if (st.editId) texts = t ? texts.map(x => x.id === st.editId ? { ...x, t, col: st.col, bg: st.tbg, size: st.tsize } : x) : texts.filter(x => x.id !== st.editId);
          else if (t) texts = [...texts, { id: 't' + Date.now(), t, x: .5, y: .4, col: st.col, bg: st.tbg, size: st.tsize }];
          return { texts, mode: '', editId: null, tdraft: '' }; }),
        textDel: () => ed(st => ({ texts: st.texts.filter(x => x.id !== st.editId), mode: '', editId: null, tdraft: '' })),
        dragStart: (e, kind, id) => { if (this.state.storyNew.mode) return; e.stopPropagation(); try { e.currentTarget.setPointerCapture(e.pointerId); } catch (er) {}
          const it = kind === 'sticker' ? this.state.storyNew.sticker : this.state.storyNew.texts.find(x => x.id === id); if (!it) return;
          const [x, y] = pos(e); this._sdrag = { kind, id, x0: x, y0: y, ox: it.x, oy: it.y, moved: false }; },
        dragMove: e => { const d = this._sdrag; if (!d) return; const [x, y] = pos(e), nx = Math.max(.05, Math.min(.95, d.ox + x - d.x0)), ny = Math.max(.04, Math.min(.96, d.oy + y - d.y0));
          if (Math.abs(x - d.x0) + Math.abs(y - d.y0) > .01) d.moved = true; if (!d.moved) return;
          ed(st => d.kind === 'sticker' ? { sticker: { x: nx, y: ny } } : { texts: st.texts.map(t => t.id === d.id ? { ...t, x: nx, y: ny } : t) }); },
        dragEnd: () => { const d = this._sdrag; this._sdrag = null; if (!d || d.moved) return;
          if (d.kind === 'sticker') ed({ pick: true }); else { const t = this.state.storyNew.texts.find(x => x.id === d.id); if (t) ed({ mode: 'text', editId: t.id, tdraft: t.t, col: t.col, tbg: !!t.bg, tsize: t.size || 'm' }); } },
        drawStart: e => { const [x, y] = pos(e); try { e.currentTarget.setPointerCapture(e.pointerId); } catch (er) {} this._sdraw = true; ed(st => ({ strokes: [...st.strokes, { col: st.col, w: .012, pts: [[x, y]] }] })); },
        drawMove: e => { if (!this._sdraw) return; const [x, y] = pos(e); ed(st => { const all = st.strokes.slice(), l = all[all.length - 1]; if (!l) return {};
          const q = l.pts[l.pts.length - 1]; if (Math.abs(q[0] - x) + Math.abs(q[1] - y) < .004) return {}; all[all.length - 1] = { ...l, pts: [...l.pts, [x, y]] }; return { strokes: all }; }); },
        drawEnd: () => { this._sdraw = false; }, undo: () => ed(st => ({ strokes: st.strokes.slice(0, -1) })),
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

// Badges in the feed: the first time you earn a badge, a "New Badge!" card pops up with Share (a picture of the
// sticker for Instagram, TikTok, Messages...), and your friends see "Kotis earned Caffeineholic" in their feed.
// When each badge was earned is kept on this device per account (nycList.badgeAt.<user id>) and shared in your
// friend snapshot as badges: [{ k, t }]. Badges you already had before this existed start at 0 (never posted).
const BADGE_AT = 'nycList.badgeAt.';
const BADGE_ART = { first: 'touched-grass', hood: 'side-quests', plan: 'group-chat-planner', main: 'that-girl', hungry: 'hungry-girls', bougie: 'lowkey-bougie', bean: 'caffeineholic', matcha: 'addicted-to-matcha', budget: 'budget-baddie' };
const BADGE_INFO = (() => { const m = {}; frBadgeRules([], [], 0, 0, {}).forEach(([, b]) => { m[b.key] = { key: b.key, label: b.label, rule: b.rule, top: b.top, bot: b.bot }; }); return m; })();
Object.assign(Component.prototype, {
  badgeAtGet() { const me = window.NYCLists && NYCLists.uid(); if (!me) return null; try { const v = localStorage.getItem(BADGE_AT + me); return v ? JSON.parse(v) : null; } catch (e) { return null; } },
  badgeAtPut(m) { const me = window.NYCLists && NYCLists.uid(); if (!me) return; try { localStorage.setItem(BADGE_AT + me, JSON.stringify(m)); } catch (e) {} },
  // Run a few seconds after your spots change (from frPublish). Pops the card for a badge you just earned.
  async badgeCheck() { const s = this.state; if (s.auth !== 'signedIn' || !s.places || s.obOpen) return;
    const earned = this.myBadges().all.filter(b => b.ok).map(b => b.key); let m = this.badgeAtGet();
    if (!m) { m = {}; // first time on this phone: take what your snapshot already says, the rest count as old
      try { const k = this.frClient(), r = k && await k.c.from('nyc_friend_profiles').select('data').eq('owner', k.u.id).maybeSingle();
        ((r && r.data && r.data.data && r.data.data.badges) || []).forEach(x => { if (x && x.k) m[x.k] = +x.t || 0; }); } catch (e) {}
      earned.forEach(k => { if (!(k in m)) m[k] = 0; }); this.badgeAtPut(m); return; }
    const fresh = earned.filter(k => !(k in m)); if (!fresh.length) return;
    fresh.forEach(k => { m[k] = Date.now(); }); this.badgeAtPut(m);
    if (!this.state.badgeNew) this.setState({ badgeNew: { key: fresh[fresh.length - 1] } }); },
  badgeLog() { const m = this.badgeAtGet() || {}, since = Date.now() - 45 * 864e5;
    return Object.keys(m).filter(k => m[k] > since && BADGE_INFO[k]).map(k => ({ k, t: m[k] })); },
  // A 1080×1350 picture: the sticker on Spotted In blue, its name, and the app's name.
  badgeImage(key) { const b = BADGE_INFO[key], c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const g = c.getContext('2d');
    const bg = g.createLinearGradient(0, 0, 1080, 1350); bg.addColorStop(0, '#1B3DB8'); bg.addColorStop(1, '#10183F'); g.fillStyle = bg; g.fillRect(0, 0, 1080, 1350);
    g.strokeStyle = 'rgba(255,255,255,.06)'; g.lineWidth = 2; for (let x = 0; x <= 1080; x += 60) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 1350); g.stroke(); } for (let y = 0; y <= 1350; y += 60) { g.beginPath(); g.moveTo(0, y); g.lineTo(1080, y); g.stroke(); }
    const text = (t, y, px, w, col, sp) => { g.font = `${w} ${px}px Inter, system-ui, sans-serif`; g.fillStyle = col; g.textAlign = 'center'; if ('letterSpacing' in g) g.letterSpacing = (sp || 0) + 'px'; g.fillText(t, 540, y); };
    const finish = () => { text('NEW BADGE', 190, 40, 800, '#FFC425', 8); text(b.label, 1010, 92, 800, '#FFFFFF', -1); text(b.rule, 1080, 40, 600, '#C9CDE3');
      text('Spotted In', 1250, 52, 800, '#FFFFFF'); text('spottedinapp.com', 1300, 32, 600, '#C9CDE3');
      return new Promise(res => c.toBlob(res, 'image/png')); };
    const art = BADGE_ART[key];
    if (!art) { g.save(); g.translate(540, 600); g.rotate(-0.06); g.fillStyle = '#FFFFFF'; g.fillRect(-350, -170, 700, 340); g.fillStyle = '#EDECE8'; g.fillRect(-336, -156, 672, 312);
      g.fillStyle = '#1A1A1A'; g.textAlign = 'center'; g.font = '800 64px Inter, sans-serif'; g.fillText(b.top || '', 0, -30); g.font = '900 96px Inter, sans-serif'; g.fillText(b.bot || '', 0, 70); g.restore(); return finish(); }
    return new Promise(res => { const im = new Image(); im.onload = () => { const w = 820, h = w * im.naturalHeight / im.naturalWidth, y = 600 - h / 2;
        g.save(); g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 40; g.shadowOffsetY = 18; g.drawImage(im, 540 - w / 2, Math.max(250, y), w, Math.min(h, 700)); g.restore(); res(finish()); };
      im.onerror = () => res(finish()); im.src = '/img/badges/' + art + '.webp'; }); },
  async badgeShare(key) { const b = BADGE_INFO[key]; if (!b) return; this.setState({ badgeBusy: true });
    const text = 'I just earned the ' + b.label + ' badge on Spotted In! ' + SITE();
    try { const blob = await this.badgeImage(key), file = blob && new File([blob], 'spotted-in-' + key + '.png', { type: 'image/png' });
      const ws = navigator.__webShare || (!NATIVE && navigator.share && navigator.share.bind(navigator));
      if (file && ws && navigator.canShare && navigator.canShare({ files: [file] })) { try { await ws({ files: [file], text }); this.setState({ badgeBusy: false, badgeNew: null }); return; } catch (e) { if (e && e.name === 'AbortError') { this.setState({ badgeBusy: false }); return; } } }
      if (file && !NATIVE) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; document.body.appendChild(a); a.click(); a.remove(); }
      try { await navigator.share({ title: 'Spotted In', text, url: SITE() }); } catch (e) {}
    } catch (e) {} this.setState({ badgeBusy: false }); },
  badgeVals() { const n = this.state.badgeNew; if (!n || !BADGE_INFO[n.key]) return { badgeNew: null };
    const mine = this.myBadges().all.find(b => b.key === n.key) || {}, sharing = ((this.state.frMe || {}).mode || 'none') !== 'none';
    return { badgeNew: { ...BADGE_INFO[n.key], sub: mine.sub || BADGE_INFO[n.key].rule, fromProfile: !!n.mine, busy: !!this.state.badgeBusy,
      note: n.mine ? '' : sharing ? 'Your friends will see it in their feed.' : '',
      share: () => this.badgeShare(n.key), close: () => this.setState({ badgeNew: null, badgeBusy: false }) } }; },
});
