// Share a guide: a picture for a story (1080×1920) and one for a post (1080×1350), drawn here on a canvas.
// Designs from the "Guide share posts and stories" canvas: stories are the full cover photo with the first three stops as a
// train line; posts are the cover on top with every stop on the line. Both pictures are drawn when the sheet opens, so
// Share opens the phone's share sheet straight from the tap (iOS refuses it after a wait).
// A paid guide's pictures never name a spot after the free preview (the first three), even when its creator shares it.
"use strict";
const GS_FREE = 3, GS_NAVY = '#10183F', GS_YEL = '#FFC425', GS_LINE = '#4F73F2';
const gsFont = (w, px) => `${w} ${px}px Inter, system-ui, sans-serif`;
const gsLoad = src => new Promise(res => { if (!src) return res(null);
  const get = (u, again) => { const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => res(im); im.onerror = () => again && /^https:/.test(u) ? get(u + (u.includes('?') ? '&' : '?') + 'share=1', false) : res(null); im.src = u; };
  get(src, true); });

// The stops a picture may show: { n, name, area, lock, more }. `max` rows, the last one counting whatever doesn't fit.
function gsStops(g, max) {
  const all = guideSpots(g), paid = !!g.price_cents, total = Math.max(gNum(g), all.length);
  const rows = all.map((p, i) => ({ n: i + 1, name: p.name || '', area: p.area || '', lock: (paid && i >= GS_FREE) || !!p.locked || !p.name })).map(r => r.lock ? { ...r, name: '' } : r);
  if (total <= max) return rows;
  return [...rows.slice(0, max - 1), { more: total - (max - 1) }];
}

function gsPicture(kind, g, who, cov, ic) {
  const story = kind === 'story', W = 1080, H = story ? 1920 : 1350, M = story ? 96 : 72, CW = W - M * 2, t = s => I18N.t(s);
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  const spacing = v => { if ('letterSpacing' in x) x.letterSpacing = v + 'px'; };
  const rr = (X, Y, w, h, r) => { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); };
  const text = (s, X, Y, font, col, align) => { x.font = font; x.fillStyle = col; x.textAlign = align || 'left'; x.textBaseline = 'middle'; x.fillText(s, X, Y); };
  const fit = (s, max) => { s = String(s); if (x.measureText(s).width <= max) return s; const a = Array.from(s); while (a.length > 1 && x.measureText(a.join('').trimEnd() + '…').width > max) a.pop(); return a.join('').trimEnd() + '…'; };
  const photo = (X, Y, w, h) => { if (!cov) return; const k = Math.max(w / cov.naturalWidth, h / cov.naturalHeight), iw = cov.naturalWidth * k, ih = cov.naturalHeight * k;
    x.save(); x.beginPath(); x.rect(X, Y, w, h); x.clip(); x.drawImage(cov, X + (w - iw) / 2, Y + (h - ih) / 2, iw, ih); x.restore(); };
  // Words on lines no wider than the picture. Chinese has no spaces, so those titles break between characters.
  const wrap = s => { const out = []; let line = '';
    (s.match(/[\u3040-\u30ff\u3400-\u9fff\uf900-\ufaff\uff00-\uffef]|[^\s\u3040-\u30ff\u3400-\u9fff\uf900-\ufaff\uff00-\uffef]+|\s+/g) || []).forEach(w => { const tr = line + w;
      if (line.trim() && x.measureText(tr.trimEnd()).width > CW) { out.push(line.trim()); line = w.trimStart(); } else line = tr; });
    if (line.trim()) out.push(line.trim()); return out; };
  // The first [size, lines] that the whole title fits; if none does, the last one, cut with an ellipsis.
  const cjk = /[\u3040-\u30ff\u3400-\u9fff]/.test(g.title || '');
  const title = (tries, track, lh) => { const s = String(g.title || '').trim() || 'A Spotted In Guide'; if (cjk) { track = 0; lh = 1.16; } let px, max, lines, ok = false;
    for ([px, max] of tries) { x.font = gsFont(800, px); spacing(-px * track); lines = wrap(s); if ((ok = lines.length <= max && lines.every(l => x.measureText(l).width <= CW))) break; }
    if (!ok) lines = (lines.length > max ? [...lines.slice(0, max - 1), lines.slice(max - 1).join(cjk ? '' : ' ')] : lines).map(l => fit(l, CW));
    spacing(0); return { px, track, lh, lines, h: lines.length * px * lh }; };
  const drawTitle = (tl, Y) => { spacing(-tl.px * tl.track); tl.lines.forEach((l, i) => text(l, M - tl.px * .03, Y + (i + .5) * tl.px * tl.lh, gsFont(800, tl.px), '#FFFFFF')); spacing(0); };
  const brand = (X, Y, s) => { if (ic) { x.save(); rr(X, Y, s, s, s * .24); x.clip(); x.drawImage(ic, X, Y, s, s); x.restore(); }
    const px = Math.round(s * .58); spacing(-px * .02); text('Spotted In', X + s + 18, Y + s / 2, gsFont(800, px), '#FFFFFF'); const w = x.measureText('Spotted In').width; spacing(0); return s + 18 + w; };
  const n = Math.max(gNum(g), guideSpots(g).length), days = g.days || 1, by = who && who.handle ? '@' + who.handle : '';
  // The price, then how many stops and days.
  const meta = (Y, px) => { const pr = t(guidePrice(g)), h = Math.round(px * 1.9), pad = Math.round(px * .8); x.font = gsFont(800, px); const w = x.measureText(pr).width + pad * 2;
    x.fillStyle = GS_YEL; rr(M, Y, w, h, h / 2); x.fill(); text(pr, M + pad, Y + h / 2 + 1, gsFont(800, px), GS_NAVY);
    text(t(n + (n === 1 ? ' Stop' : ' Stops') + (days > 1 ? ' in ' + days + ' Days' : ' in One Day')), M + w + 20, Y + h / 2 + 1, gsFont(600, px), '#DDE1F2'); return h; };
  const lock = (X, Y) => { x.strokeStyle = GS_YEL; x.lineWidth = 2.6; x.lineCap = x.lineJoin = 'round'; x.save(); x.translate(X - 12, Y - 12.5); rr(5, 11, 14, 9, 2.5); x.stroke(); x.beginPath(); x.moveTo(8, 11); x.lineTo(8, 8); x.arc(12, 8, 4, Math.PI, 0); x.lineTo(16, 11); x.stroke(); x.restore(); };
  const line = (rows, Y, R) => { const cx = M + 28;
    if (rows.length > 1) { x.fillStyle = GS_LINE; x.fillRect(cx - 6, Y + 28, 12, (rows.length - 1) * R); }
    rows.forEach((r, i) => { const cy = Y + 28 + i * R, open = !r.lock && !r.more;
      x.beginPath(); x.arc(cx, cy, 25, 0, Math.PI * 2); x.fillStyle = open ? '#FFFFFF' : GS_NAVY; x.fill(); x.strokeStyle = open ? GS_LINE : GS_YEL; x.lineWidth = 6; x.stroke();
      if (r.more) text('+', cx, cy + 1, gsFont(800, 32), GS_YEL, 'center'); else if (r.lock) lock(cx, cy); else text(String(r.n), cx, cy + 1, gsFont(800, r.n > 9 ? 24 : 28), GS_NAVY, 'center');
      const L = M + 84, name = r.more ? t(r.more + ' More in the Guide') : r.lock ? t('In the Guide') : r.name;
      x.font = gsFont(500, 30); const area = r.area ? fit(r.area, CW * .42) : '', aw = area ? x.measureText(area).width : 0; if (area) text(area, W - M, cy + 1, gsFont(500, 30), story ? '#DDE1F2' : '#B4BBD8', 'right');
      x.font = gsFont(700, 38); text(fit(name, W - M - L - (aw ? aw + 28 : 0)), L, cy + 1, gsFont(700, 38), open ? '#FFFFFF' : GS_YEL); }); };
  const grid = (a) => { x.fillStyle = `rgba(255,255,255,${a})`; for (let i = 0; i < W; i += 40) x.fillRect(i, 0, 2, H); for (let i = 0; i < H; i += 40) x.fillRect(0, i, W, 2); };

  x.fillStyle = GS_NAVY; x.fillRect(0, 0, W, H);
  if (story) {
    // Everything sits between y 250 and 1540, clear of Instagram's name bar on top and reply bar below. The room under the
    // stops is where the Link sticker goes.
    if (cov) photo(0, 0, W, H); else grid(.045);
    const rows = gsStops(g, 99).filter(r => !r.lock).slice(0, 3), R = 92, listH = rows.length ? (rows.length - 1) * R + 56 : 0, tl = title([[138, 2], [122, 3], [108, 3], [94, 3], [82, 3], [70, 3], [60, 3], [54, 4]], .045, .94);
    const listY = 1540 - listH, metaY = listY - (rows.length ? 44 : 0) - 76, titleY = metaY - 36 - tl.h;
    if (cov) { const top = x.createLinearGradient(0, 0, 0, 560); top.addColorStop(0, 'rgba(16,24,63,.72)'); top.addColorStop(1, 'rgba(16,24,63,0)'); x.fillStyle = top; x.fillRect(0, 0, W, 560);
      const y0 = titleY - 300, f = x.createLinearGradient(0, y0, 0, H); f.addColorStop(0, 'rgba(16,24,63,0)'); f.addColorStop((metaY - y0) / (H - y0), 'rgba(16,24,63,.84)'); f.addColorStop((1540 - y0) / (H - y0), 'rgba(16,24,63,.95)'); f.addColorStop(1, GS_NAVY); x.fillStyle = f; x.fillRect(0, y0, W, H - y0); }
    const bw = brand(M, 250, 64); if (by) { x.font = gsFont(700, 34); text(fit(by, CW - bw - 40), W - M, 283, gsFont(700, 34), '#FFFFFF', 'right'); }
    drawTitle(tl, titleY); meta(metaY, 40); line(rows, listY, R);
  } else {
    grid(.045);
    const rows = gsStops(g, 5), R = 80, listH = (rows.length - 1) * R + 56, tl = title([[96, 1], [88, 1], [80, 1], [88, 2], [80, 2], [72, 2], [64, 2], [56, 2], [52, 3]], .035, 1.02);
    const listY = 1255 - 24 - listH, metaY = listY - 40 - 65, titleY = metaY - 30 - tl.h, covH = Math.round(titleY - 52);
    if (cov) photo(0, 0, W, covH);
    if (cov) { x.font = gsFont(800, 34); const w = 60 + 18 + x.measureText('Spotted In').width + 44; x.fillStyle = GS_NAVY; rr(M, 64, w, 88, 28); x.fill(); } brand(M + (cov ? 14 : 0), 78, 60);
    drawTitle(tl, titleY); meta(metaY, 34);
    if (by) { x.font = gsFont(700, 34); text(fit(by, CW * .4), W - M, metaY + 33, gsFont(700, 34), '#FFFFFF', 'right'); }
    line(rows, listY, R);
  }
  return new Promise(res => { try { c.toBlob(b => res(b), 'image/png'); } catch (e) { res(null); } });
}

Object.assign(Component.prototype, {
  gsUrl(id) { return SITE() + '/?guide=' + id; },
  // Opens Share Your Guide. The guide may come without its spots, price or creator (right after publishing, or from a
  // creator's page), so anything missing is read first.
  async guideShare(g0) { const k = this.gClient(), s = this.state, run = this._gsRun = (this._gsRun || 0) + 1, me = k && k.u ? k.u.id : null, live = () => this._gsRun === run && !!this.state.guideShr;
    this.setState({ guideShr: { id: g0.id, title: g0.title || '', kind: 'story', mine: !!me && (g0.owner === me || !g0.owner), busy: true, pics: {} }, guideMenu: '' });
    let g = g0, who = null;
    try {
      if (k && (g.spot_count == null || !g.owner)) { const r = await k.c.from('nyc_guides').select(GUIDE_COLS).eq('id', g.id).maybeSingle(); if (r.data) g = { ...g, ...r.data }; }
      if (k && !guideSpots(g).length) g = (await this.gFill(k, [g]))[0];
      const o = s.guideOpen; who = (o && o.id === g.id && o.who) || (s.guideWho || {})[g.owner] || (s.guideMe && s.guideMe.user_id === g.owner && s.guideMe) || null;
      if (k && !who && g.owner) { const r = await k.c.from('nyc_creators').select('user_id,handle,name,avatar').eq('user_id', g.owner).maybeSingle(); who = r.data || null; }
      if (!guideSpots(g).length) throw new Error('no spots');
      const need = (g.title || '') + '0123456789$…' + guideSpots(g).map(p => (p.name || '') + (p.area || '')).join('');
      const [cov, ic] = await Promise.all([gsLoad(g.cover || (guideSpots(g)[0] || {}).photo), gsLoad('/icons/icon-512.png'), ...[500, 600, 700, 800].map(w => document.fonts && document.fonts.load(gsFont(w, 40), need).catch(() => {}))]);
      for (const kind of ['story', 'post']) { if (!live()) return; const blob = await gsPicture(kind, g, who, cov, ic); if (!blob) throw new Error('no picture');
        if (!live()) return; const pic = { blob, url: URL.createObjectURL(blob) }; this.setState(st => st.guideShr ? { guideShr: { ...st.guideShr, title: g.title, mine: g.owner === me, pics: { ...st.guideShr.pics, [kind]: pic } } } : null); }
      this.setState(st => st.guideShr ? { guideShr: { ...st.guideShr, busy: false } } : null);
    } catch (e) { if (live()) this.setState(st => ({ guideShr: { ...st.guideShr, busy: false, fail: true } })); } },
  gsClose() { const o = this.state.guideShr; this._gsRun = (this._gsRun || 0) + 1; this.setState({ guideShr: null }); if (o) Object.values(o.pics).forEach(p => setTimeout(() => URL.revokeObjectURL(p.url), 1000)); },
  gsFile(o) { const p = o.pics[o.kind]; try { return p && new File([p.blob], 'spotted-in-' + o.kind + '.png', { type: 'image/png' }); } catch (e) { return null; } },
  gsWebShare() { return navigator.__webShare || (!NATIVE && navigator.share && navigator.share.bind(navigator)) || null; },
  // Whether this browser can share pictures; asked with a tiny file, so the buttons don't change once the picture is ready.
  gsCan() { if (this._gsCan == null) { try { this._gsCan = !!(this.gsWebShare() && navigator.canShare && navigator.canShare({ files: [new File(['x'], 'x.png', { type: 'image/png' })] })); } catch (e) { this._gsCan = false; } } return this._gsCan; },
  // The link is copied first, so it's ready to paste into a Link sticker or a bio. Only the picture is shared: with text
  // along, some apps drop the picture.
  gsShare() { const o = this.state.guideShr, file = o && this.gsFile(o); if (!o) return;
    if (!this.gsCan()) { if (navigator.share) navigator.share({ title: o.title, text: o.title + ' · A Spotted In Guide', url: this.gsUrl(o.id) }).catch(() => {}); return; }
    try { navigator.clipboard.writeText(this.gsUrl(o.id)).catch(() => {}); } catch (e) {}
    if (!file) return;
    this.gsWebShare()({ files: [file] }).catch(e => { if (!(e && e.name === 'AbortError')) this.toast('Couldn’t Open the Share Sheet. Try Again?'); }); },
  // Save Picture: into Photos in the iPhone app, a download on the web.
  gsSave() { const o = this.state.guideShr, p = o && o.pics[o.kind]; if (!p) return;
    if (!NATIVE) { const a = document.createElement('a'); a.href = p.url; a.download = 'spotted-in-guide-' + o.kind + '.png'; document.body.appendChild(a); a.click(); a.remove(); return; }
    NYCNative.savePicture(p.blob).then(r => this.toast(r === 'ok' ? 'Saved to Your Photos.' : r === 'denied' ? 'Allow Photos for Spotted In in Your Phone’s Settings.' : 'Couldn’t Save the Picture. Try Share Instead.')); },
  gsCopy() { const o = this.state.guideShr; if (!o) return; (navigator.clipboard ? navigator.clipboard.writeText(this.gsUrl(o.id)) : Promise.reject()).then(() => this.toast('Link Copied.')).catch(() => this.toast('Couldn’t Copy the Link.')); },
  guideShareVals() { const o = this.state.guideShr; if (!o) return { guideShr: null };
    const pic = o.pics[o.kind], can = this.gsCan(), save = !NATIVE || NYCNative.platform === 'ios';
    return { guideShr: { ...o, src: pic ? pic.url : '', can, linkOnly: !can && !save, canSave: save, setKind: x => this.setState(st => st.guideShr ? { guideShr: { ...st.guideShr, kind: x } } : null),
      share: () => this.gsShare(), save: () => this.gsSave(), copy: () => this.gsCopy(), close: () => this.gsClose(), retry: () => this.guideShare({ id: o.id, title: o.title }) } }; }
});
