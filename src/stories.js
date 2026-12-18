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
// full-screen photo (the phone's shape, storyAR). Positions are fractions of the frame (0 to 1) so the preview and the picture match.
const STORY_FILTERS = [['none', 'Original', ''], ['bright', 'Bright', 'brightness(1.12) contrast(1.05) saturate(1.1)'], ['warm', 'Warm', 'sepia(.28) saturate(1.3) brightness(1.03)'],
  ['cool', 'Cool', 'saturate(1.1) hue-rotate(-14deg) brightness(1.04)'], ['vivid', 'Vivid', 'saturate(1.6) contrast(1.12)'], ['film', 'Film', 'contrast(.9) saturate(.8) sepia(.2) brightness(1.05)'], ['bw', 'B&W', 'grayscale(1) contrast(1.1)']];
const STORY_COLS = ['#FFFFFF', '#10183F', '#FFC425', '#1B3DB8', '#E5402B', '#F45FA0', '#1F9D6B'];
const STORY_K = .08;
// A map pin (24×24 box; the hole is cut with evenodd), used on the shared badge picture.
const STK_PIN = 'M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z';
// Spot sticker looks (the "Spotted In" name tag, centered); tap the sticker to go to the next one.
const STICKER_LOOKS = [
  { key: 'glass', glass: true, bg: 'rgba(255,255,255,.2)', kick: '#FFC425', name: '#FFFFFF', sub: 'rgba(255,255,255,.88)', shade: true },
  { key: 'white', bg: '#FFFFFF', kick: '#1B3DB8', name: '#10183F', sub: '#5A6285' },
  { key: 'yellow', bg: '#FFC425', kick: '#10183F', name: '#10183F', sub: 'rgba(16,24,63,.72)' },
  { key: 'navy', bg: 'rgba(16,24,63,.84)', kick: '#FFC425', name: '#FFFFFF', sub: '#C9CEE8' },
  { key: 'clear', bg: '', kick: '#FFC425', name: '#FFFFFF', sub: 'rgba(255,255,255,.92)', shade: true },
];
// The glass look blurs what's behind it by this much (hundredths of the picture's width).
const STK_BLUR = 2;
// Sticker sizes in hundredths of the picture's width (before pinching): padding, corner, the "— SPOTTED IN —" line
// (letters, spacing, dash length, dash gap), the name, the area line (capitals, spaced), the gaps and widest it gets.
const STK = { px: 5.6, py: 2.6, r: 4.6, kick: 2.3, kickSp: .32, dash: 3.6, dashGap: 1.8, name: 5.9, sub: 2.8, subSp: .14, gap: .5, max: 82 };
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
// The sticker's second line: neighborhood and category.
const storySub = (p, cats) => { const c = p.cat && (cats || []).find(x => x.id === p.cat); return [p.area, c && c.name].filter(Boolean).join(' · '); };
// The story's shape: the phone's own screen shape, so the photo fills it edge to edge (between 9:16 and 9:21.6;
// a computer window gets 9:16). The picture is 1080 wide and this many times as tall.
const storyAR = () => { const w = window.innerWidth || 390, h = window.innerHeight || 844, r = h / w; return r < 1.2 ? 16 / 9 : Math.max(16 / 9, Math.min(2.4, r)); };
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
      if (r.error) { if (this.pubMissing(r.error)) this.toast('Likes Need One Setup Step: Run supabase/stories.sql.'); this.likesLoad(); } } catch (e) {} },

  // Posting: pick a photo, tag a spot (nearest of yours first), add a line, share.
  storyStart(file) { if (!file) return; const url = URL.createObjectURL(file), s = this.state;
    const mine = [...s.places, ...(s.otherPlaces || [])].filter(p => !p.draft && isFinite(p.lat));
    const near = s.here ? mine.slice().sort((a, b) => km(s.here, [a.lat, a.lng]) - km(s.here, [b.lat, b.lng]))[0] : null;
    this.setState({ storyNew: { file, url, spotId: near && km(s.here, [near.lat, near.lng]) < 0.4 ? near.id : '', q: '', caption: '', busy: false, pick: false,
      filter: 'none', texts: [], strokes: [], mode: '', col: '#FFFFFF', tdraft: '', tbg: false, editId: null, sticker: { x: .5, y: .78, k: 1, r: 0, look: 0 }, stickerOn: true } }); },
  storyEd(patch) { this.setState(st => ({ storyNew: st.storyNew && { ...st.storyNew, ...(typeof patch === 'function' ? patch(st.storyNew) : patch) } })); },
  // The finished picture: the photo (cover-cropped to 9:16) with its filter, the drawing, the words and the spot sticker.
  storyRender() { const n = this.state.storyNew, s = this.state, W = 1440, H = Math.round(1440 * storyAR());
    const p = [...s.places, ...(s.otherPlaces || [])].find(x => x.id === n.spotId);
    return new Promise((res, rej) => { const im = new Image(); im.onload = () => { try {
      const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), css = (STORY_FILTERS.find(f => f[0] === n.filter) || [])[2] || '';
      const k = Math.max(W / im.naturalWidth, H / im.naturalHeight), iw = im.naturalWidth * k, ih = im.naturalHeight * k;
      g.fillStyle = '#000'; g.fillRect(0, 0, W, H); let canFilter = false;
      if (css) { try { g.filter = css; canFilter = g.filter === css; } catch (e) {} }
      g.imageSmoothingQuality = 'high'; g.drawImage(im, (W - iw) / 2, (H - ih) / 2, iw, ih); g.filter = 'none';
      if (css && !canFilter) storyPixels(g, W, H, css);
      n.strokes.forEach(st => { if (st.pts.length < 2 && !st.pts.length) return; g.strokeStyle = st.col; g.lineWidth = st.w * W; g.lineCap = 'round'; g.lineJoin = 'round';
        g.beginPath(); st.pts.forEach(([x, y], i) => i ? g.lineTo(x * W, y * H) : g.moveTo(x * W, y * H)); if (st.pts.length === 1) g.lineTo(st.pts[0][0] * W + .1, st.pts[0][1] * H); g.stroke(); });
      n.texts.forEach(t => { const px = Math.round((t.k || STORY_K) * W); g.save(); g.translate(t.x * W, t.y * H); g.rotate((t.r || 0) * Math.PI / 180);
        g.font = `800 ${px}px Inter, system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
        const lines = String(t.t).split('\n'), lh = px * 1.22, tw = Math.max(...lines.map(l => g.measureText(l).width)), th = lh * lines.length;
        if (t.bg) { g.fillStyle = t.col === '#FFFFFF' ? '#10183F' : '#FFFFFF'; rrect(g, -tw / 2 - px * .4, -th / 2 - px * .22, tw + px * .8, th + px * .44, px * .35); g.fill(); }
        g.fillStyle = t.col; if (!t.bg) { g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = px * .25; }
        lines.forEach((l, i) => g.fillText(l, 0, -th / 2 + lh * (i + .5))); g.restore(); });
      if (p && n.stickerOn) { const L = STICKER_LOOKS[(n.sticker.look || 0) % STICKER_LOOKS.length], u = W / 100 * (n.sticker.k || 1), sub = storySub(p, s.cats).toUpperCase();
        g.save(); g.translate(n.sticker.x * W, n.sticker.y * H); g.rotate((n.sticker.r || 0) * Math.PI / 180);
        const font = (px, w) => { g.font = `${w} ${px}px Inter, system-ui, sans-serif`; };
        const spaced = (t, px, w, sp) => { font(px, w); return [...t].reduce((a, ch) => a + g.measureText(ch).width, 0) + sp * px * Math.max(0, [...t].length - 1); };
        const drawSpaced = (t, px, w, sp, cx, y) => { const tw = spaced(t, px, w, sp); let x = cx - tw / 2; g.textAlign = 'left'; [...t].forEach(ch => { g.fillText(ch, x, y); x += g.measureText(ch).width + sp * px; }); };
        const maxT = (STK.max - 2 * STK.px) * u, fit = (t, px, w, sp) => { if (spaced(t, px, w, sp) <= maxT) return t; while (t.length > 1 && spaced(t + '…', px, w, sp) > maxT) t = t.slice(0, -1); return t.trimEnd() + '…'; };
        const nm = fit(p.name, STK.name * u, 800, -.025), sb = sub ? fit(sub, STK.sub * u, 700, STK.subSp) : '';
        const kw = spaced('SPOTTED IN', STK.kick * u, 800, STK.kickSp) + 2 * (STK.dash + STK.dashGap) * u;
        const tw = Math.max(kw, spaced(nm, STK.name * u, 800, -.025), sb ? spaced(sb, STK.sub * u, 700, STK.subSp) : 0);
        const hK = STK.kick * u * 1.2, hN = STK.name * u * 1.15, hS = sb ? STK.sub * u * 1.24 : 0, gap = STK.gap * u;
        const bw = tw + 2 * STK.px * u, bh = 2 * STK.py * u + hK + gap + hN + (sb ? gap + hS : 0), x0 = -bw / 2, y0 = -bh / 2;
        if (L.glass) { // liquid glass: the picture behind it, blurred, then a light tint, a top sheen and a bright rim
          const bl = document.createElement('canvas'); bl.width = W; bl.height = H; const bg = bl.getContext('2d'), r = STK_BLUR * W / 100; let ok = false;
          try { bg.filter = `blur(${r}px) saturate(1.5)`; ok = bg.filter !== 'none' && bg.filter !== ''; } catch (e) {}
          if (ok) { bg.drawImage(c, 0, 0); } else { // no canvas filters (older iPhones): shrink and grow back, which blurs
            let src = c; [4, 12, 28, 12, 4].forEach(f => { const t = document.createElement('canvas'); t.width = Math.ceil(W / f); t.height = Math.ceil(H / f); const tg = t.getContext('2d'); tg.imageSmoothingQuality = 'high'; tg.drawImage(src, 0, 0, t.width, t.height); src = t; });
            bg.imageSmoothingQuality = 'high'; bg.drawImage(src, 0, 0, W, H); }
          g.save(); g.shadowColor = 'rgba(0,0,0,.2)'; g.shadowBlur = 3 * u; g.shadowOffsetY = .8 * u; g.fillStyle = 'rgba(0,0,0,.01)'; rrect(g, x0, y0, bw, bh, STK.r * u); g.fill(); g.restore();
          g.save(); rrect(g, x0, y0, bw, bh, STK.r * u); g.clip(); const m = g.getTransform(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(bl, 0, 0); g.setTransform(m);
          g.fillStyle = L.bg; g.fillRect(x0, y0, bw, bh);
          const sh = g.createLinearGradient(0, y0, 0, -y0); sh.addColorStop(0, 'rgba(255,255,255,.32)'); sh.addColorStop(.5, 'rgba(255,255,255,.06)'); sh.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = sh; g.fillRect(x0, y0, bw, bh); g.restore();
          g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = .28 * u; rrect(g, x0 + .14 * u, y0 + .14 * u, bw - .28 * u, bh - .28 * u, STK.r * u - .14 * u); g.stroke(); }
        else if (L.bg) { g.save(); g.shadowColor = 'rgba(0,0,0,.28)'; g.shadowBlur = 3 * u; g.shadowOffsetY = .8 * u; g.fillStyle = L.bg; rrect(g, x0, y0, bw, bh, STK.r * u); g.fill(); g.restore(); }
        g.textBaseline = 'middle'; if (L.shade) { g.shadowColor = L.glass ? 'rgba(0,0,0,.28)' : 'rgba(0,0,0,.45)'; g.shadowBlur = (L.glass ? 1.2 : 2) * u; g.shadowOffsetY = (L.glass ? .15 : .3) * u; }
        let y = y0 + STK.py * u + hK / 2; g.fillStyle = L.kick; drawSpaced('SPOTTED IN', STK.kick * u, 800, STK.kickSp, 0, y);
        const kt = spaced('SPOTTED IN', STK.kick * u, 800, STK.kickSp); [-1, 1].forEach(sd => { const xa = sd * (kt / 2 + STK.dashGap * u); rrect(g, sd < 0 ? xa - STK.dash * u : xa, y - .25 * u, STK.dash * u, .5 * u, .25 * u); g.fill(); });
        y += hK / 2 + gap + hN / 2; g.fillStyle = L.name; drawSpaced(nm, STK.name * u, 800, -.025, 0, y);
        if (sb) { y += hN / 2 + gap + hS / 2; g.fillStyle = L.sub; drawSpaced(sb, STK.sub * u, 700, STK.subSp, 0, y); }
        g.restore(); }
      const enc = q => c.toBlob(b => { if (!b) return rej(new Error('Couldn’t make the picture.')); if (b.size > 1000000 && q > .6) return enc(Math.round((q - .08) * 100) / 100); res(b); }, 'image/jpeg', q);   // stories are stored under 1 MB
      enc(.92); } catch (e) { rej(e); } };
      im.onerror = () => rej(new Error('Couldn’t read that photo.')); im.src = n.url; }); },
  storyItem(tg) { const n = this.state.storyNew; return !n || !tg ? null : tg.kind === 'sticker' ? n.sticker : n.texts.find(t => t.id === tg.id); },
  storyBase() { const g = this._sg, it = this.storyItem(g && g.target); if (!it) return; const ps = Object.values(g.pts);
    const mid = ps.reduce((a, p) => [a[0] + p[0] / ps.length, a[1] + p[1] / ps.length], [0, 0]);
    g.base = { mid, x: it.x, y: it.y, k: it.k || (g.target.kind === 'sticker' ? 1 : STORY_K), r: it.r || 0,
      d: ps.length > 1 ? Math.hypot(ps[1][0] - ps[0][0], ps[1][1] - ps[0][1]) : 0, a: ps.length > 1 ? Math.atan2(ps[1][1] - ps[0][1], ps[1][0] - ps[0][0]) : 0 }; },
  storyTouch(e, target) { const f = document.querySelector('[data-story-frame]'); if (!f) return;
    if (target) this._sg = { target, pts: {}, moved: false, rect: f.getBoundingClientRect() };
    const g = this._sg; if (!g || Object.keys(g.pts).length >= 2) return;
    try { f.setPointerCapture(e.pointerId); } catch (er) {}
    g.pts[e.pointerId] = [e.clientX, e.clientY]; this.storyBase(); },
  storyMove(e) { const g = this._sg; if (!g || !g.pts[e.pointerId] || !g.base) return; g.pts[e.pointerId] = [e.clientX, e.clientY];
    const ps = Object.values(g.pts), b = g.base, R = g.rect, mid = ps.reduce((a, p) => [a[0] + p[0] / ps.length, a[1] + p[1] / ps.length], [0, 0]);
    const dx = (mid[0] - b.mid[0]) / R.width, dy = (mid[1] - b.mid[1]) / R.height; let k = b.k, r = b.r;
    if (ps.length > 1 && b.d) { const d = Math.hypot(ps[1][0] - ps[0][0], ps[1][1] - ps[0][1]), a = Math.atan2(ps[1][1] - ps[0][1], ps[1][0] - ps[0][0]);
      k = b.k * d / b.d; r = b.r + (a - b.a) * 180 / Math.PI; if (Math.abs(r) < 4) r = 0; g.moved = true; }
    if (Math.abs(dx) + Math.abs(dy) > .01) g.moved = true; if (!g.moved) return;
    const x = Math.max(.03, Math.min(.97, b.x + dx)), y = Math.max(.03, Math.min(.97, b.y + dy));
    this.storyEd(st => g.target.kind === 'sticker' ? { sticker: { ...st.sticker, x, y, k: Math.max(.5, Math.min(3, k)), r } }
      : { texts: st.texts.map(t => t.id === g.target.id ? { ...t, x, y, k: Math.max(.03, Math.min(.3, k)), r } : t) }); },
  storyUp(e) { const g = this._sg; if (!g || !g.pts[e.pointerId]) return; delete g.pts[e.pointerId];
    if (Object.keys(g.pts).length) { this.storyBase(); return; }
    this._sg = null; if (g.moved) return;
    if (g.target.kind === 'sticker') this.storyEd(st => ({ sticker: { ...st.sticker, look: ((st.sticker.look || 0) + 1) % STICKER_LOOKS.length } }));
    else { const t = this.state.storyNew.texts.find(x => x.id === g.target.id); if (t) this.storyEd({ mode: 'text', editId: t.id, tdraft: t.t, col: t.col, tbg: !!t.bg }); } },
  // The story camera (like Snapchat/Instagram): Add opens the camera full screen right away; the shutter takes the
  // picture (cropped to the screen's shape, so you get what you see), the bottom-left button opens your camera roll,
  // and the top-right button flips to the selfie camera. Where the live camera can't start (no permission, or an
  // older phone), it says so and offers the phone's own camera instead.
  async storyCamOpen(facing) { const f = facing || (this.state.storyCam && this.state.storyCam.facing) || 'environment';
    this.storyCamStop(); this.setState({ storyCam: { facing: f, ready: false, err: '' } });
    try { if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('none');
      const st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: f, width: { ideal: 4096 }, height: { ideal: 4096 } }, audio: false });
      if (!this.state.storyCam) { st.getTracks().forEach(t => t.stop()); return; }
      this._camStream = st; try { const tk = st.getVideoTracks()[0], cp = tk.getCapabilities ? tk.getCapabilities() : {}; if ((cp.focusMode || []).includes('continuous')) tk.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }).catch(() => {}); } catch (e) {}
      this.setState({ storyCam: { ...this.state.storyCam, ready: true } }); this.storyCamBind(this._camVideo);
    } catch (e) { if (this.state.storyCam) this.setState({ storyCam: { ...this.state.storyCam, err: e && e.name === 'NotAllowedError' ? 'denied' : 'none' } }); } },
  storyCamBind(el) { this._camVideo = el; if (el && this._camStream && el.srcObject !== this._camStream) { el.srcObject = this._camStream; const p = el.play(); if (p && p.catch) p.catch(() => {}); } },
  storyCamStop() { if (this._camStream) { this._camStream.getTracks().forEach(t => t.stop()); this._camStream = null; } },
  storyCamClose() { this.storyCamStop(); this.setState({ storyCam: null }); },
  storyCamShoot() { const v = this._camVideo, cam = this.state.storyCam; if (!v || !v.videoWidth || !cam) return;
    const ar = storyAR(), vw = v.videoWidth, vh = v.videoHeight, el = v.getBoundingClientRect(), sa = el.height / el.width || ar;
    let sw = vw, sh = vw * sa; if (sh > vh) { sh = vh; sw = vh / sa; }   // the part of the camera picture that's on screen
    const W = Math.min(2160, Math.round(sw)), H = Math.round(W * sa), c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
    if (cam.facing === 'user') { g.translate(W, 0); g.scale(-1, 1); }   // the selfie camera is shown mirrored; keep it that way
    g.drawImage(v, (vw - sw) / 2, (vh - sh) / 2, sw, sh, 0, 0, W, H);
    this.setState({ storyCam: { ...cam, flash: true } });
    c.toBlob(b => { if (!b) return; this.storyCamClose(); this.storyStart(new File([b], 'story.jpg', { type: 'image/jpeg' })); }, 'image/jpeg', .95); },
  storyCamVals() { const c = this.state.storyCam; if (!c) return null;
    return { ...c, bind: el => this.storyCamBind(el), shoot: () => this.storyCamShoot(), close: () => this.storyCamClose(),
      flip: () => this.storyCamOpen(c.facing === 'user' ? 'environment' : 'user'), mirror: c.facing === 'user',
      pick: e => { const f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return; this.storyCamClose(); this.storyStart(f); } }; },
  storyClose() { const n = this.state.storyNew; if (n && n.url) try { URL.revokeObjectURL(n.url); } catch (e) {} this.setState({ storyNew: null }); },
  async storyPost() { const k = this.frClient(), s = this.state, n = s.storyNew; if (!k || !n || n.busy) return;
    const p = [...s.places, ...(s.otherPlaces || [])].find(x => x.id === n.spotId);
    if (!p) { this.setState({ storyNew: { ...n, pick: true } }); this.toast('Tag The Spot First.'); return; }
    this.setState({ storyNew: { ...n, busy: true } });
    try { const id = storyId(), b = await this.storyRender(), up = await NYCSync.uploadImage('story-' + id, b);
      if (up.error) throw new Error(photoErr(up.error));
      const c = s.cats.find(x => x.id === p.cat) || { name: 'Spot', color: '#8A8FA8' };
      const spot = { id: p.id, name: p.name, area: p.area || '', lat: +p.lat, lng: +p.lng, cat: c.name, col: c.color, emoji: emo(c), city: p.city || CUR.id,
        ...(p.address ? { address: p.address } : {}), ...(p.gid ? { gid: p.gid } : {}), ...(p.price ? { price: p.price } : {}), ...((p.order || []).length ? { order: p.order.slice(0, 3) } : {}) };
      const name = (NYCSync.displayName && NYCSync.displayName()) || '';
      const r = await k.c.from('nyc_stories').insert({ id, name: name.slice(0, 80), photo: up.url, caption: (n.caption || '').trim().slice(0, 200), spot });
      if (r.error) { NYCSync.removeImage('story-' + id); throw new Error(this.pubMissing(r.error) ? 'Stories need one setup step: run supabase/stories.sql.' : 'Couldn’t share it. Check your connection?'); }
      this.storyClose(); this.toast('Your Story Is Up For 24 Hours.'); this.storiesLoad();
    } catch (e) { this.setState(st => ({ storyNew: st.storyNew && { ...st.storyNew, busy: false } })); this.toast((e && e.message) || 'Couldn’t Share It.'); } },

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
    try { await k.c.from('nyc_stories').delete().eq('id', x.id); NYCSync.removeImage('story-' + x.id); this.toast('Story Deleted.'); } catch (e) {} },
  async storyReport(x) { const k = this.frClient(); if (!k) return; this.storyEnd();
    this.setState(st => ({ stories: (st.stories || []).filter(y => y.id !== x.id) }));
    try { await k.c.from('nyc_story_reports').insert({ story_id: x.id, reason: 'reported in app' }); } catch (e) {}
    this.toast('Thanks For Telling Us. We’ll Look At It Within 24 Hours.'); },
  async storyBlock(x) { const k = this.frClient(); if (!k) return; this.storyEnd();
    this.setState(st => ({ stories: (st.stories || []).filter(y => y.user_id !== x.user_id) }));
    try { await k.c.from('nyc_blocks').insert({ blocked: x.user_id }); } catch (e) {}
    this.toast('Blocked. You Won’t See Their Stories Or Reviews.'); },

  storyVals() { if (this.state.auth !== 'signedIn') return { storyPeople: [], storyRing: () => '' };
    const s = this.state, me = window.NYCLists && NYCLists.uid(), seen = storySeenGet(), friends = (s.frState || {}).friends || [];
    const byId = {}; friends.forEach(f => { byId[f.id] = f; });
    const photo = id => window.NYCSync && NYCSync.avatarUrl ? NYCSync.avatarUrl(id, 0) : null;
    const who = (uid, fallback) => { const f = byId[uid], n = uid === me ? 'You' : f ? frFirst(f.name || f.username) : frFirst(fallback || 'Friend');
      return { id: uid, name: n, initial: ((uid === me ? (NYCSync.displayName && NYCSync.displayName()) : (f && (f.name || f.username)) || fallback) || '?').trim().charAt(0).toUpperCase() || '?', bg: uid === me ? '#1B3DB8' : frCol(uid), src: photo(uid) }; };
    const by = {}; (s.stories || []).forEach(x => { (by[x.user_id] = by[x.user_id] || []).push(x); });
    const ring = uid => !by[uid] ? '' : by[uid].some(x => !seen[x.id]) ? 'new' : 'seen';
    const out = { storySetup: s.storySetup === 'missing', storyRing: ring, storyMine: !!by[me],
      storyOpen: uid => this.storyOpen(uid), storyPick: e => { const f = e.target.files && e.target.files[0]; e.target.value = ''; this.storyStart(f); },
      storyCam: this.storyCamVals(), storyAddOpen: () => this.storyCamOpen() };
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
        css, ar: storyAR(), H: Math.round(1080 * storyAR()), mode: n.mode, col: n.col, cols: STORY_COLS, editId: n.editId, tdraft: n.tdraft, tbg: n.tbg, editing: !!n.editId, k0: STORY_K,
        filters: STORY_FILTERS.map(([k, label, c]) => ({ key: k, label, css: c, on: n.filter === k, pick: () => ed({ filter: k }) })),
        texts: n.texts, strokes: n.strokes, sticker: sel && n.stickerOn ? { ...n.sticker, name: sel.name, sub: storySub(sel, s.cats), L: STICKER_LOOKS[(n.sticker.look || 0) % STICKER_LOOKS.length], S: STK, blur: STK_BLUR } : null,
        onQ: e => ed({ q: e.target.value }), changeSpot: () => ed({ pick: true, mode: '' }), closePick: () => ed({ pick: false }),
        setMode: m => ed(st => ({ mode: st.mode === m ? '' : m })), setCol: c => ed({ col: c }),
        openText: () => ed({ mode: 'text', tdraft: '', editId: null, tbg: false }),
        onTDraft: e => ed({ tdraft: e.target.value.slice(0, 120) }), toggleBg: () => ed(st => ({ tbg: !st.tbg })),
        textDone: () => ed(st => { const t = (st.tdraft || '').trim(); let texts = st.texts;
          if (st.editId) texts = t ? texts.map(x => x.id === st.editId ? { ...x, t, col: st.col, bg: st.tbg } : x) : texts.filter(x => x.id !== st.editId);
          else if (t) texts = [...texts, { id: 't' + Date.now(), t, x: .5, y: .4, col: st.col, bg: st.tbg, k: STORY_K, r: 0 }];
          return { texts, mode: '', editId: null, tdraft: '' }; }),
        textDel: () => ed(st => ({ texts: st.texts.filter(x => x.id !== st.editId), mode: '', editId: null, tdraft: '' })),
        // Touch a word or the sticker to move it; put a second finger down (anywhere on the photo) to pinch it bigger or
        // smaller and twist it. On a computer, scroll over it to resize. A tap without moving opens it for editing.
        grab: (e, kind, id) => { if (this.state.storyNew.mode) return; e.stopPropagation(); this.storyTouch(e, { kind, id }); },
        frameDown: e => { if (this._sg && this._sg.target) this.storyTouch(e); },
        ptrMove: e => this.storyMove(e), ptrUp: e => this.storyUp(e),
        wheel: (e, kind, id) => { e.preventDefault(); const f = Math.exp(-e.deltaY * .0015); ed(st => kind === 'sticker' ? { sticker: { ...st.sticker, k: Math.max(.5, Math.min(3, (st.sticker.k || 1) * f)) } }
          : { texts: st.texts.map(t => t.id === id ? { ...t, k: Math.max(.03, Math.min(.3, (t.k || STORY_K) * f)) } : t) }); },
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
const BADGE_LOOK = 'paper';
const BADGE_LOOKS = {
  rays: { tagBg: '#FFC425', tagInk: '#10183F', ink: '#FFFFFF', sub: '#C9CDE3', pill: 'rgba(255,255,255,.14)', pillInk: '#FFFFFF', shadow: 'rgba(0,0,0,.4)' },
  // The app's look: light grey squared paper, navy type, a yellow marker swipe under the name.
  paper: { tagBg: '#10183F', tagInk: '#FFC425', ink: '#10183F', sub: '#4A5275', pill: '#10183F', pillInk: '#FFFFFF', shadow: 'rgba(16,24,63,.22)',
    bg: (g, W, H) => { g.fillStyle = '#F7F7F8'; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(16,24,63,.07)';
      for (let x = 0; x <= W; x += 54) g.fillRect(x, 0, 2, H); for (let y = 0; y <= H; y += 54) g.fillRect(0, y, W, 2);
      const v = g.createRadialGradient(W / 2, 800, 60, W / 2, 800, 600); v.addColorStop(0, 'rgba(255,196,37,.28)'); v.addColorStop(1, 'rgba(255,196,37,0)'); g.fillStyle = v; g.fillRect(0, 0, W, H); },
    under: (g, W) => { g.save(); g.fillStyle = 'rgba(255,196,37,.75)'; g.translate(W / 2, 1366); g.rotate(-0.015); rrect(g, -320, -16, 640, 40, 20); g.fill(); g.restore(); } },
  // Liquid glass at night: dark, soft yellow, blue and pink glow, and a frosted card behind the name.
  glass: { tagBg: 'rgba(255,255,255,.14)', tagInk: '#FFC425', ink: '#FFFFFF', sub: '#C9CDE3', pill: 'rgba(255,255,255,.14)', pillInk: '#FFFFFF', shadow: 'rgba(0,0,0,.55)',
    bg: (g, W, H) => { g.fillStyle = '#0B0E1A'; g.fillRect(0, 0, W, H);
      [[200, 420, 620, 'rgba(255,196,37,.42)'], [960, 1000, 640, 'rgba(91,124,255,.45)'], [180, 1620, 600, 'rgba(255,120,170,.32)']].forEach(([x, y, r, col]) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, col); q.addColorStop(1, 'rgba(11,14,26,0)'); g.fillStyle = q; g.fillRect(0, 0, W, H); });
      g.fillStyle = 'rgba(255,255,255,.09)'; rrect(g, 128, 1196, W - 256, 300, 56); g.fill(); g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 3; g.stroke(); } },
  // A loud poster: Spotted In yellow, huge navy NEW BADGE behind the sticker.
  poster: { tagBg: '#10183F', tagInk: '#FFFFFF', ink: '#10183F', sub: 'rgba(16,24,63,.72)', pill: '#10183F', pillInk: '#FFFFFF', shadow: 'rgba(16,24,63,.35)',
    bg: (g, W, H, cy) => { g.fillStyle = '#FFC425'; g.fillRect(0, 0, W, H);
      g.save(); g.translate(W / 2, cy); g.fillStyle = '#10183F'; g.beginPath(); for (let i = 0; i < 48; i++) { const r = i % 2 ? 380 : 430, t = i * Math.PI / 24; g.lineTo(Math.cos(t) * r, Math.sin(t) * r); } g.closePath(); g.fill();
      g.strokeStyle = 'rgba(255,196,37,.5)'; g.lineWidth = 4; g.setLineDash([14, 14]); g.beginPath(); g.arc(0, 0, 345, 0, Math.PI * 2); g.stroke(); g.restore(); } }
};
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
  // A 1080×1920 story-size picture (fits Instagram, TikTok and Snapchat stories): a big tilted sticker on Spotted In blue
  // with rays and sparkles, "Kotis just earned", the badge name and the app's name. Everything sits inside the
  // area that story apps don't cover (about 236px top, 300px bottom, 128px sides).
  // look: 'rays' (Spotted In blue with rays), 'paper' (the app's squared paper), 'glass' (dark with colored glow and a
  // glass card) or 'poster' (bold yellow). BADGE_LOOK picks the one people share.
  badgeImage(key, look) { look = look || BADGE_LOOK; const b = BADGE_INFO[key], W = 1080, H = 1920, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    const Y = window.NYCSync || {}, who = ((Y.displayName && Y.displayName()) || '').trim().split(/\s+/)[0];
    const L = BADGE_LOOKS[look] || BADGE_LOOKS.rays, cy = 800;
    if (look !== 'rays') { L.bg(g, W, H, cy); } else {
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#2449D6'); bg.addColorStop(.55, '#1B3DB8'); bg.addColorStop(1, '#0E1640'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.save(); g.translate(W / 2, cy); g.fillStyle = 'rgba(255,255,255,.07)';   // light rays behind the sticker
    for (let i = 0; i < 16; i++) { g.rotate(Math.PI / 8); g.beginPath(); g.moveTo(0, 0); g.lineTo(-90, -1400); g.lineTo(90, -1400); g.closePath(); g.fill(); } g.restore();
    const glow = g.createRadialGradient(W / 2, cy, 40, W / 2, cy, 620); glow.addColorStop(0, 'rgba(255,196,37,.45)'); glow.addColorStop(1, 'rgba(255,196,37,0)'); g.fillStyle = glow; g.fillRect(0, 0, W, H);
    const spark = (x, y, r, col) => { g.save(); g.translate(x, y); g.fillStyle = col; g.beginPath(); for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); g.quadraticCurveTo(r * .18, -r * .18, 0, -r); g.quadraticCurveTo(-r * .18, -r * .18, 0, 0); } g.fill(); g.restore(); };
    [[170, 470, 54, '#FFC425'], [905, 420, 38, '#FFFFFF'], [960, 1190, 58, '#FFC425'], [120, 1230, 34, '#FFFFFF'], [820, 1300, 26, '#FFFFFF'], [250, 1340, 22, '#FFC425']].forEach(a => spark(...a)); }
    const text = (t, y, px, w, col, sp) => { g.font = `${w} ${px}px Inter, system-ui, sans-serif`; g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; if ('letterSpacing' in g) g.letterSpacing = (sp || 0) + 'px'; g.fillText(t, W / 2 + (sp > 0 ? sp / 2 : 0), y, W - 256); if ('letterSpacing' in g) g.letterSpacing = '0px'; };
    const finish = () => {
      g.font = '800 40px Inter, system-ui, sans-serif'; if ('letterSpacing' in g) g.letterSpacing = '6px'; const tag = 'NEW BADGE UNLOCKED', tw = g.measureText(tag).width + 80;   // yellow tag
      g.fillStyle = L.tagBg; rrect(g, W / 2 - tw / 2, 300, tw, 84, 42); g.fill(); text(tag, 357, 40, 800, L.tagInk, 6);
      if (L.under) L.under(g, W);
      if (who) text(who + ' Just Earned', 1290, 38, 700, L.sub);
      text(b.label, 1380, b.label.length > 14 ? 72 : 86, 800, L.ink, -1); text(b.rule, 1446, 36, 600, L.sub);
      // App pill: the Spotted In app icon and name, centered.
      g.font = '800 44px Inter, system-ui, sans-serif'; const nw = g.measureText('Spotted In').width, pw = 64 + 20 + nw + 64, px = W / 2 - pw / 2;
      g.fillStyle = L.pill; rrect(g, px, 1524, pw, 96, 48); g.fill();
      const done = () => { g.font = '800 44px Inter, system-ui, sans-serif'; g.textAlign = 'left'; g.fillStyle = L.pillInk; g.fillText('Spotted In', px + 48 + 64 + 18, 1588);
        return new Promise(res => c.toBlob(res, 'image/png')); };
      return new Promise(res => { const ic = new Image(); ic.onload = () => { g.save(); rrect(g, px + 30, 1540, 64, 64, 16); g.clip(); g.drawImage(ic, px + 30, 1540, 64, 64); g.restore(); res(done()); };
        ic.onerror = () => { g.fillStyle = '#FFC425'; g.beginPath(); g.arc(px + 62, 1572, 30, 0, Math.PI * 2); g.fill(); res(done()); }; ic.src = '/icons/icon-192.png'; }); };
    const art = BADGE_ART[key], svgEl = !art && document.querySelector('svg[role="img"][aria-label="' + (b.label || '').replace(/"/g, '') + '"]');
    if (!art && svgEl) return new Promise(res => { const cl = svgEl.cloneNode(true); cl.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); cl.setAttribute('width', '780'); cl.setAttribute('height', '585'); cl.removeAttribute('style');
        const im = new Image(), url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(cl)], { type: 'image/svg+xml' }));
        im.onload = () => { g.save(); g.translate(W / 2, cy); g.rotate(-0.06); g.shadowColor = L.shadow; g.shadowBlur = 50; g.shadowOffsetY = 24; g.drawImage(im, -390, -292, 780, 585); g.restore(); URL.revokeObjectURL(url); res(finish()); };
        im.onerror = () => { URL.revokeObjectURL(url); res(finish()); }; im.src = url; });
    if (!art) { g.save(); g.translate(W / 2, cy); g.rotate(-0.07); g.scale(.86, .86); g.shadowColor = L.shadow; g.shadowBlur = 50; g.shadowOffsetY = 24; g.fillStyle = '#FFFFFF'; g.fillRect(-440, -220, 880, 440); g.shadowBlur = 0; g.shadowOffsetY = 0;
      g.fillStyle = '#EDECE8'; g.fillRect(-420, -200, 840, 400); g.fillStyle = '#1A1A1A'; g.textAlign = 'center'; g.font = '800 84px Inter, sans-serif'; g.fillText(b.top || '', 0, -40, 780); g.font = '900 124px Inter, sans-serif'; g.fillText(b.bot || '', 0, 100, 780); g.restore(); return finish(); }
    return new Promise(res => { const im = new Image(); im.onload = () => { let w = 780, h = w * im.naturalHeight / im.naturalWidth; if (h > 680) { w *= 680 / h; h = 680; }
        g.save(); g.translate(W / 2, cy); g.rotate(-0.06); g.shadowColor = L.shadow; g.shadowBlur = 50; g.shadowOffsetY = 24; g.drawImage(im, -w / 2, -h / 2, w, h); g.restore(); res(finish()); };
      im.onerror = () => res(finish()); im.src = '/img/badges/' + art + '.webp'; }); },
  async badgeShare(key) { const b = BADGE_INFO[key]; if (!b) return; this.setState({ badgeBusy: true });
    const text = 'I Just Earned The ' + b.label + ' Badge On Spotted In! ' + SITE();
    try { const blob = await this.badgeImage(key), file = blob && new File([blob], 'spotted-in-' + key + '.png', { type: 'image/png' });
      const ws = navigator.__webShare || (!NATIVE && navigator.share && navigator.share.bind(navigator));
      if (file && ws && navigator.canShare && navigator.canShare({ files: [file] })) { try { await ws({ files: [file], text }); this.setState({ badgeBusy: false, badgeNew: null }); return; } catch (e) { if (e && e.name === 'AbortError') { this.setState({ badgeBusy: false }); return; } } }
      if (file && !NATIVE) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; document.body.appendChild(a); a.click(); a.remove(); }
      try { await navigator.share({ title: 'Spotted In', text, url: SITE() }); } catch (e) {}
    } catch (e) {} this.setState({ badgeBusy: false }); },
  badgeVals() { const n = this.state.badgeNew; if (!n || !BADGE_INFO[n.key]) return { badgeNew: null };
    const mine = this.myBadges().all.find(b => b.key === n.key) || {}, sharing = ((this.state.frMe || {}).mode || 'none') !== 'none';
    return { badgeNew: { ...BADGE_INFO[n.key], sub: mine.sub || BADGE_INFO[n.key].rule, fromProfile: !!n.mine, busy: !!this.state.badgeBusy,
      note: n.mine ? '' : sharing ? 'Your Friends Will See It In Their Feed.' : '',
      share: () => this.badgeShare(n.key), close: () => this.setState({ badgeNew: null, badgeBusy: false }) } }; },
});
