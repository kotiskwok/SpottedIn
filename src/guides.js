// Creator Guides (supabase/guides.sql): a creator's set of spots for a city, sorted into days, with a tip on each.
// Paid guides (in-app purchase, then /api/guides checks it and unlocks the guide) turn on with GUIDES_PAID=1 in Vercel. Screens follow the canvas: Guide A (the guide page), Guide B (Make A
// Guide), Guide C (a creator's page) and Guide D (Plans → Guides). Anyone can open a published guide, signed in or
// not (a link is /?guide=<id>); only creators Spotted In approved can publish:
//   update public.nyc_creators set approved = true where handle = '<handle>';
const GUIDE_LINK = 'nycList.guideLink';
(() => { try { const q = new URLSearchParams(location.search), g = (q.get('guide') || '').trim();
  if (!/^[0-9a-f-]{36}$/i.test(g)) return; localStorage.setItem(GUIDE_LINK, g); q.delete('guide'); const rest = q.toString();
  history.replaceState(null, '', location.pathname + (rest ? '?' + rest : '') + location.hash); } catch (e) {} })();
// Spots aren't read with the guide: nyc_guide_spots() hands them back, cut to a preview for a paid guide you haven't got.
const GUIDE_COLS = 'id,owner,title,intro,city,cover,days,price_cents,status,created_at,updated_at,spot_count';
// The store prices a creator can pick (each is a store product "guide_<cents>"; keep in step with guides.sql).
const GUIDE_PRICES = Array.from({ length: 50 }, (_, i) => i * 100 + 99); // $0.99 … $49.99, one store product each (guide_100 … guide_5000)
const GUIDE_PICK_N = 60; // spots drawn at a time in Add Spots
const GUIDE_CLAIMS = 'nycList.guideClaims';
const GUIDE_NOPE = 'nycList.guideNope', GUIDE_SEEN = 'nycList.guideSeen';
const guideNope = () => { try { return JSON.parse(localStorage.getItem(GUIDE_NOPE) || '{}') || {}; } catch (e) { return {}; } };
const gMoney = c => '$' + ((c || 0) / 100).toFixed(2);
const gNum = g => g && g.spot_count != null ? g.spot_count : guideSpots(g).length;
const guidePrice = g => !g || !g.price_cents ? 'Free' : '$' + (g.price_cents / 100).toFixed(2);
const guideSpots = g => (g && Array.isArray(g.spots) ? g.spots : []);
const guideMonth = t => { try { return new Date(t).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }); } catch (e) { return ''; } };
const guideCount = n => n >= 1000 ? (n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(/\.0$/, '') + 'K' : String(n || 0);

Object.assign(Component.prototype, {
  gClient() { const c = window.NYCSync && NYCSync.client && NYCSync.client(), u = window.NYCSync && NYCSync.currentUser && NYCSync.currentUser(); return c ? { c, u } : null; },
  async gFill(k, rows) { const ids = (rows || []).map(g => g.id); if (!ids.length) return rows || [];
    const r = await k.c.rpc('nyc_guide_spots', { ids }); const by = {}; ((r && r.data) || []).forEach(x => { by[x.id] = x; });
    return rows.map(g => by[g.id] ? { ...g, spots: by[g.id].spots || [], locked: by[g.id].locked || 0 } : g); },
  async gApi(body) { const token = window.NYCSync && NYCSync.getToken ? await NYCSync.getToken() : null; if (!token) return { error: 'Sign In First.' };
    try { const r = await fetch(API('/api/guides'), { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + token }, body: JSON.stringify(body) });
      const d = await r.json().catch(() => ({})); return r.ok ? d : { error: d.error || 'Couldn’t Reach Spotted In. Check Your Connection?', status: r.status, ...d };
    } catch (e) { return { error: 'Couldn’t Reach Spotted In. Check Your Connection?' }; } },
  gMissing(e) { return !!e && (/nyc_guides|nyc_creators|nyc_guide_|nyc_creator_/.test(e.message || '') || e.code === '42P01' || e.code === 'PGRST205'); },
  // Plans → Guides: new guides from everyone, the ones you got, the ones you made, and your creator status.
  async guidesLoad() { const k = this.gClient(); if (!k) return;
    try { const r = await k.c.from('nyc_guides').select(GUIDE_COLS).eq('status', 'published').order('updated_at', { ascending: false }).limit(60);
      if (r.error) { if (this.gMissing(r.error)) this.setState({ guideSetup: 'missing' }); return; }
      let all = r.data || [], mine = [], got = [], me = null, follows = {}, ids = [];
      all = await this.gFill(k, all).catch(() => all);
      if (k.u) { const [m, sv, cr, fl] = await Promise.all([
          k.c.from('nyc_guides').select(GUIDE_COLS).eq('owner', k.u.id).order('updated_at', { ascending: false }),
          k.c.from('nyc_guide_saves').select('guide_id,created_at').eq('user_id', k.u.id).order('created_at', { ascending: false }),
          k.c.from('nyc_creators').select('*').eq('user_id', k.u.id).maybeSingle(),
          k.c.from('nyc_creator_follows').select('creator').eq('user_id', k.u.id)]);
        mine = await this.gFill(k, m.data || []); me = cr.data || null; ((fl && fl.data) || []).forEach(x => { follows[x.creator] = 1; });
        ids = (sv.data || []).map(x => x.guide_id);
        if (ids.length) { const g = await k.c.from('nyc_guides').select(GUIDE_COLS).in('id', ids); const full = await this.gFill(k, g.data || []); got = ids.map(id => full.find(x => x.id === id)).filter(Boolean); } }
      const owners = [...new Set([...all, ...got].map(g => g.owner))].filter(Boolean);
      const cr = owners.length ? await k.c.from('nyc_creators').select('user_id,handle,name,avatar').in('user_id', owners) : { data: [] };
      const who = {}; (cr.data || []).forEach(c => { who[c.user_id] = c; }); if (me) who[me.user_id] = me;
      this.setState({ guideSetup: '', guideAll: all, guideMine: mine, guideGot: got, guideMe: me, guideWho: who, guideGotIds: ids2set(got), guideFollows: follows });
      this.guideSaveCounts(k, all);
      if (k.u) { this.guidesMe(me); this.guideClaimRetry(); }
      if (k.u && me && me.approved) { // Saves per guide and your followers, for the card on top.
        const pub = mine.filter(g => g.status === 'published'), [fc, ...ns] = await Promise.all([k.c.rpc('nyc_creator_follower_count', { c: k.u.id }), ...pub.map(g => k.c.rpc('nyc_guide_save_count', { g: g.id }))]);
        const saves = {}; pub.forEach((g, i) => { saves[g.id] = +(ns[i] && ns[i].data) || 0; }); this.setState({ guideMeStats: { followers: +fc.data || 0, saves } }); }
    } catch (e) {} },
  // How many people got each guide, for "Popular" in the recommendations: one call (nyc_guide_save_counts in
  // guides.sql), or one count per guide for the newest 20 when that function hasn't been added yet.
  async guideSaveCounts(k, all) { if (!all.length) return; const n = {};
    try { const r = await k.c.rpc('nyc_guide_save_counts', { ids: all.map(g => g.id) });
      if (!r.error) (r.data || []).forEach(x => { n[x.id] = +x.n || 0; });
      else { const few = all.slice(0, 20), ns = await Promise.all(few.map(g => k.c.rpc('nyc_guide_save_count', { g: g.id }).then(x => +x.data || 0, () => 0))); few.forEach((g, i) => { n[g.id] = ns[i]; }); }
      this.setState({ guideSaveN: n }); } catch (e) {} },
  // Guides picked for you: the city you're looking at, spots you already saved, creators you follow, what's popular and
  // what's new. Leaves out your own guides, ones you got, and ones you said Not Interested to. Each comes with why.
  guideRecs() { const s = this.state, key = [s.guideAll, s.places, s.otherPlaces, s.guideGotIds, s.guideSaveN, s.guideFollows, s.guideWho, s.guideNopeN, CUR.id];
    if (this._recKey && key.every((x, i) => x === this._recKey[i])) return this._recs; this._recKey = key; return (this._recs = this.guideRecsNow()); },
  guideRecsNow() { const s = this.state, k = this.gClient(), me = k && k.u ? k.u.id : null, got = s.guideGotIds || {}, no = guideNope(), sn = s.guideSaveN || {}, fol = s.guideFollows || {}, who = s.guideWho || {};
    const mine = [...(s.places || []), ...(s.otherPlaces || [])].filter(p => isFinite(p.lat)), cities = {};
    mine.forEach(p => { const c = cityAt([p.lat, p.lng]); if (c) cities[c] = (cities[c] || 0) + 1; });
    const has = p => mine.some(h => (p.gid && h.gid === p.gid) || (h.name === p.name && Math.abs(h.lat - p.lat) < .002 && Math.abs(h.lng - p.lng) < .002));
    return (s.guideAll || []).filter(g => g.owner !== me && !got[g.id] && !no[g.id]).map(g => {
      const sp = guideSpots(g), overlap = sp.filter(has).length, saves = sn[g.id] || 0, w = who[g.owner] || {}, city = (CITIES[g.city] || {}).name || '';
      const age = (Date.now() - new Date(g.created_at || g.updated_at).getTime()) / 864e5;
      const why = [[g.city === CUR.id ? 30 : 0, 'In ' + city], [cities[g.city] ? Math.min(12, 4 + cities[g.city]) : 0, 'For Your ' + city + ' Spots'],
        [fol[g.owner] ? 26 : 0, 'From ' + (w.handle ? '@' + w.handle : 'a Creator') + ' You Follow'], [Math.min(5, overlap) * 6, overlap + ' of Your Spots Are in It'],
        [saves ? Math.min(18, Math.log2(1 + saves) * 4) : 0, 'Popular · ' + guideCount(saves) + ' Got It'], [age < 14 ? 6 : 0, 'New']];
      const score = why.reduce((a, x) => a + x[0], 0) + (g.cover ? 2 : 0) + Math.min(4, gNum(g) / 3), top = [why[2], overlap >= 2 && why[3], saves >= 10 && why[4], why[0], why[1], why[5], why[3], why[4]].find(x => x && x[0] > 0);
      return { g, score, why: top ? top[1] : city ? 'In ' + city : 'New Guide', saves }; }).sort((a, b) => b.score - a.score); },
  guideNotFor(g) { const no = guideNope(); no[g.id] = Date.now(); try { localStorage.setItem(GUIDE_NOPE, JSON.stringify(no)); } catch (e) {}
    this.setState(st => ({ guideNopeN: (st.guideNopeN || 0) + 1, guideOpen: st.guideOpen && st.guideOpen.id === g.id ? null : st.guideOpen, guideMenu: '' })); this.toast('Got It. We’ll Show You Other Guides.'); },
  // Paid guides: whether they're on, your earnings and payouts (creators), and the payout run (Kotis).
  async guidesMe(me) { const d = await this.gApi({ action: 'me' }); if (d.error) return;
    if (me && me.approved && d.stripe && d.stripe.started && !d.stripe.ready) { const c = await this.gApi({ action: 'payouts-check' }); if (!c.error) d.stripe = { ...d.stripe, ready: !!c.ready }; }
    this.setState({ guidePay: d }); if (d.admin) this.guideAdminLoad(); },
  async guidePayoutsStart() { this.setState({ guidePayBusy: true }); const d = await this.gApi({ action: 'payouts' }); this.setState({ guidePayBusy: false });
    if (d.error) { this.toast(d.setup ? 'Payouts Aren’t Switched On Yet. Try Again Soon.' : d.error); return; } window.open(d.url, '_blank'); },
  async guidePayoutsDash() { const d = await this.gApi({ action: 'payouts-dash' }); if (d.error) { this.toast(d.error); return; } window.open(d.url, '_blank'); },
  async guideAdminLoad() { const d = await this.gApi({ action: 'admin' }); if (!d.error) this.setState({ guideAdmin: d }); },
  async guideAdminDraft() { this.setState({ guideAdminBusy: true }); const d = await this.gApi({ action: 'admin-draft' }); this.setState({ guideAdminBusy: false });
    if (d.error) { this.toast(d.error); return; } this.guideAdminLoad(); },
  async guideAdminSend(id) { this.setState({ guideAdminBusy: true }); const d = await this.gApi({ action: 'admin-send', id }); this.setState({ guideAdminBusy: false, guideAdminAsk: false });
    if (d.error) { this.toast(d.error); return; } this.toast(d.failed ? 'Sent ' + d.sent + ', ' + d.failed + ' Failed. Check Stripe’s Balance and Try Again.' : 'Payouts Sent.'); this.guideAdminLoad(); },
  // Buying a paid guide: the store's purchase sheet, then the server checks it with RevenueCat and unlocks the guide.
  // A claim that didn't reach the server is kept and tried again the next time Guides loads.
  async guideBuy(g) { const k = this.gClient(); if (!k || !k.u) { this.toast('Sign In to Get Guides.'); return; }
    if (!window.NYCPlus || !NYCPlus.native) { this.setState({ guideMenu: 'app' }); return; }
    if (this.state.guideBuying) return;
    this.setState({ guideBuying: g.id });
    try {
      const prod = await NYCPlus.guideProduct(k.u.id, 'guide_' + (g.price_cents + 1));
      if (!prod) { this.toast('This Guide Can’t Be Bought Yet. Try Again Soon.'); return; }
      let tx = '';
      try { tx = await NYCPlus.buyGuide(k.u.id, prod); } catch (e) { if (!(e && (e.userCancelled || /cancel/i.test(e.message || e.code || '')))) this.toast('The Purchase Didn’t Go Through.'); return; }
      this.guideClaimKeep({ guide: g.id, tx }, true);
      await this.guideClaim({ guide: g.id, tx }, true);
    } finally { this.setState({ guideBuying: '' }); } },
  guideClaimKeep(c, add) { let l = []; try { l = JSON.parse(localStorage.getItem(GUIDE_CLAIMS) || '[]'); } catch (e) {}
    l = l.filter(x => !(x.guide === c.guide && x.tx === c.tx)); if (add) l.push({ ...c, t: Date.now() });
    try { localStorage.setItem(GUIDE_CLAIMS, JSON.stringify(l.slice(-20))); } catch (e) {} return l; },
  async guideClaim(c, loud) { const d = await this.gApi({ action: 'claim', guide: c.guide, tx: c.tx });
    if (d.ok) { this.guideClaimKeep(c, false); if (loud) this.toast('It’s Yours. Every Spot Is Unlocked.');
      this.setState(st => ({ guideGotIds: { ...(st.guideGotIds || {}), [c.guide]: 1 } })); this.guidesLoad();
      if (this.state.guideOpen && this.state.guideOpen.id === c.guide) this.guideShow(c.guide); return true; }
    if (d.retry || !d.status || d.status >= 500) { if (loud) this.toast('Paid. Unlocking Can Take a Minute; It’ll Appear in Plans → Guides.'); return false; }
    this.guideClaimKeep(c, false); if (loud) this.toast(d.error || 'Couldn’t Unlock the Guide.'); return false; },
  async guideClaimRetry() { let l = []; try { l = JSON.parse(localStorage.getItem(GUIDE_CLAIMS) || '[]'); } catch (e) {}
    for (const c of l) { if (Date.now() - (c.t || 0) > 30 * 864e5) { this.guideClaimKeep(c, false); continue; } await this.guideClaim(c, false); } },
  async guideOpenLink() { let id = ''; try { id = localStorage.getItem(GUIDE_LINK) || ''; localStorage.removeItem(GUIDE_LINK); } catch (e) {} if (id) this.guideShow(id); },
  async guideShow(id) { const k = this.gClient(); if (!k) return; this.setState({ guideOpen: { id, loading: true }, guideMenu: '' });
    try { const r0 = await k.c.from('nyc_guides').select(GUIDE_COLS).eq('id', id).maybeSingle(), r = r0.data ? { ...r0, data: (await this.gFill(k, [r0.data]))[0] } : r0;
      if (r.error && this.gMissing(r.error)) { this.setState({ guideOpen: null }); this.toast('Guides Need One Setup Step First.'); return; }
      if (!r.data) { this.setState({ guideOpen: null }); this.toast('That Guide Isn’t Available.'); return; }
      const [cr, n] = await Promise.all([k.c.from('nyc_creators').select('user_id,handle,name,avatar,bio').eq('user_id', r.data.owner).maybeSingle(), k.c.rpc('nyc_guide_save_count', { g: id })]);
      this.setState({ guideOpen: { id, g: r.data, who: cr.data || null, saves: +n.data || 0, open: {} } });
    } catch (e) { this.setState({ guideOpen: null }); this.toast('Couldn’t Open the Guide. Check Your Connection?'); } },
  async guideGet(g) { if (g.price_cents) return this.guideBuy(g); const k = this.gClient(); if (!k || !k.u) { this.toast('Sign In to Get Guides.'); return; }
    const r = await k.c.from('nyc_guide_saves').insert({ guide_id: g.id });
    if (r.error && !/duplicate/i.test(r.error.message || '')) { this.toast('Couldn’t Get the Guide. Check Your Connection?'); return; }
    this.setState(st => ({ guideGot: [g, ...(st.guideGot || []).filter(x => x.id !== g.id)], guideGotIds: { ...(st.guideGotIds || {}), [g.id]: 1 },
      guideOpen: st.guideOpen && st.guideOpen.id === g.id ? { ...st.guideOpen, saves: (st.guideOpen.saves || 0) + 1 } : st.guideOpen }));
    this.toast('Got It. It’s in Plans → Guides.'); },
  async guideDrop(g) { const k = this.gClient(); if (!k || !k.u) return; await k.c.from('nyc_guide_saves').delete().eq('guide_id', g.id).eq('user_id', k.u.id);
    this.setState(st => { const ids = { ...(st.guideGotIds || {}) }; delete ids[g.id]; return { guideGot: (st.guideGot || []).filter(x => x.id !== g.id), guideGotIds: ids }; }); },
  // Copies the guide's spots onto your map (skipping ones you already have), with the creator's tip as the note.
  guideAddAll(g) { const s = this.state, have = [...s.places, ...(s.otherPlaces || [])], cats = {}; let n = 0;
    guideSpots(g).forEach(p => { if (have.some(h => h.name === p.name && Math.abs(h.lat - p.lat) < .002 && Math.abs(h.lng - p.lng) < .002)) return;
      const c = s.cats.find(x => x.name === p.catName) || null; if (!c && p.cat) cats[p.cat] = { id: p.cat, name: p.catName || 'Spot', color: p.catColor || '#8A8FA8', emoji: p.emoji || '📍' };
      this.saveToMyMap({ ...p, cat: c ? c.id : p.cat, note: p.tip || '', source: 'guide' }, cats); n++; });
    this.toast(n ? 'Added ' + n + ' Spot' + (n > 1 ? 's' : '') + ' to Your Map.' : 'You Already Have Every Spot in This Guide.'); },
  // Share a guide: a story-size picture (the cover, title, creator, the first spots and the price) plus the link,
  // so it posts well to Instagram or TikTok stories; the plain link when a picture can't be shared.
  async guideShare(g) { const url = SITE() + '/?guide=' + g.id, text = g.title + ' · A Spotted In Guide ' + url;
    try { const blob = await this.guideImage(g), file = blob && new File([blob], 'spotted-in-guide.png', { type: 'image/png' });
      const ws = navigator.__webShare || (!NATIVE && navigator.share && navigator.share.bind(navigator));
      if (file && ws && navigator.canShare && navigator.canShare({ files: [file] })) { try { await ws({ files: [file], text }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    } catch (e) {}
    if (navigator.share) navigator.share({ title: g.title, text: g.title + ' · a Spotted In guide', url }).catch(() => {});
    else { try { navigator.clipboard.writeText(url); this.toast('Link Copied.'); } catch (e) {} } },
  guideImage(g) { const W = 1080, H = 1920, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    const s = this.state, who = g.owner && (s.guideWho || {})[g.owner] || (s.guideOpen && s.guideOpen.g && s.guideOpen.g.id === g.id && s.guideOpen.who) || s.guideMe || {};
    const sp = Array.isArray(g.spots) ? g.spots : [], n = g.spot_count || sp.length, F = (w, px) => `${w} ${px}px Inter, system-ui, sans-serif`;
    const rr = (X, Y, w, h, r) => { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); };
    const load = src => new Promise(res => { if (!src) return res(null); const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
    const wrap = (t, max, px, w) => { x.font = F(w, px); const out = []; let line = ''; String(t).split(/\s+/).forEach(word => { const tryL = line ? line + ' ' + word : word; if (x.measureText(tryL).width > max && line) { out.push(line); line = word; } else line = tryL; }); if (line) out.push(line); return out; };
    return Promise.all([load(g.cover || (sp[0] && sp[0].photo)), load('/icons/icon-192.png'), load(who.avatar)]).then(([cov, ic, av]) => {
      x.fillStyle = '#10183F'; x.fillRect(0, 0, W, H);
      if (cov) { const ch = 1180, k = Math.max(W / cov.naturalWidth, ch / cov.naturalHeight), w = cov.naturalWidth * k, h = cov.naturalHeight * k; x.drawImage(cov, (W - w) / 2, (ch - h) / 2, w, h); }
      // Margins keep everything inside the safe area of Instagram, Threads and other story viewers
      // (their name bar on top, the reply bar on the bottom, and a little room at the sides).
      const M = 128, CW = W - M * 2, TOP = 236, BOT = H - 300;
      const fade = x.createLinearGradient(0, 360, 0, 1100); fade.addColorStop(0, 'rgba(16,24,63,0)'); fade.addColorStop(.7, 'rgba(16,24,63,.88)'); fade.addColorStop(1, 'rgba(16,24,63,1)'); x.fillStyle = fade; x.fillRect(0, 0, W, 1182);
      const top = x.createLinearGradient(0, 0, 0, 420); top.addColorStop(0, 'rgba(16,24,63,.8)'); top.addColorStop(1, 'rgba(16,24,63,0)'); x.fillStyle = top; x.fillRect(0, 0, W, 420);
      // App mark, top left.
      if (ic) { x.save(); rr(M, TOP, 64, 64, 16); x.clip(); x.drawImage(ic, M, TOP, 64, 64); x.restore(); }
      x.font = F(800, 36); x.fillStyle = '#FFFFFF'; x.textAlign = 'left'; x.fillText('Spotted In', M + 82, TOP + 45);
      // Tag, title, creator.
      let y = 620; const tag = 'GUIDE · ' + n + ' SPOT' + (n === 1 ? '' : 'S') + (g.days > 1 ? ' · ' + g.days + ' DAYS' : '');
      x.font = F(800, 26); if ('letterSpacing' in x) x.letterSpacing = '3px'; const tw = x.measureText(tag).width + 46;
      x.fillStyle = '#FFC425'; rr(M, y, tw, 52, 26); x.fill(); x.fillStyle = '#10183F'; x.fillText(tag, M + 23, y + 36); if ('letterSpacing' in x) x.letterSpacing = '0px';
      y += 168; const tl = wrap(g.title || 'A Spotted In Guide', CW, 70, 800).slice(0, 3); x.fillStyle = '#FFFFFF'; tl.forEach(l => { x.fillText(l, M, y); y += 82; });
      if (who.handle) { y += 14; const ac = y - 10, R = 30;   // round creator photo, or their initial on yellow
        x.save(); x.beginPath(); x.arc(M + R, ac, R, 0, Math.PI * 2); x.closePath(); x.clip();
        if (av) { const k = Math.max(2 * R / av.naturalWidth, 2 * R / av.naturalHeight), w = av.naturalWidth * k, h = av.naturalHeight * k; x.drawImage(av, M + R - w / 2, ac - h / 2, w, h); }
        else { x.fillStyle = '#FFC425'; x.fillRect(M, ac - R, 2 * R, 2 * R); x.fillStyle = '#10183F'; x.font = F(800, 30); x.textAlign = 'center'; x.fillText(((who.name || who.handle || 'S').trim()[0] || 'S').toUpperCase(), M + R, ac + 11); x.textAlign = 'left'; }
        x.restore(); x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 3; x.beginPath(); x.arc(M + R, ac, R, 0, Math.PI * 2); x.stroke();
        x.font = F(600, 30); x.fillStyle = '#C9CDE3'; x.fillText('By @' + who.handle, M + 2 * R + 18, y); y += 42; }
      // The first three spots, as a numbered list of glass rows.
      y += 50; sp.slice(0, 3).forEach((p, i) => { const bh = 104; x.save(); rr(M, y, CW, bh, 30); x.clip(); if ('filter' in x) { x.filter = 'blur(18px)'; x.drawImage(c, 0, 0); x.filter = 'none'; } let gr = x.createLinearGradient(0, y, 0, y + bh); gr.addColorStop(0, 'rgba(255,255,255,.22)'); gr.addColorStop(1, 'rgba(255,255,255,.07)'); x.fillStyle = gr; x.fillRect(M, y, CW, bh); gr = x.createRadialGradient(M + CW * .2, y, 0, M + CW * .2, y, CW * .6); gr.addColorStop(0, 'rgba(255,255,255,.16)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(M, y, CW, bh); x.restore(); gr = x.createLinearGradient(0, y, 0, y + bh); gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(.5, 'rgba(255,255,255,.12)'); gr.addColorStop(1, 'rgba(255,255,255,.28)'); x.strokeStyle = gr; x.lineWidth = 2.5; rr(M + 1, y + 1, CW - 2, bh - 2, 29); x.stroke();
        x.fillStyle = '#FFC425'; x.beginPath(); x.arc(M + 56, y + 52, 27, 0, Math.PI * 2); x.fill(); x.fillStyle = '#10183F'; x.font = F(800, 30); x.textAlign = 'center'; x.fillText(String(i + 1), M + 56, y + 63); x.textAlign = 'left';
        x.fillStyle = '#FFFFFF'; x.font = F(700, 36); x.fillText(p.name || '', M + 106, y + 49, CW - 130); x.fillStyle = '#A3A9C6'; x.font = F(600, 27); x.fillText(p.area || '', M + 106, y + 84, CW - 130); y += 118; });
      if (n > 3) { x.fillStyle = '#C9CDE3'; x.font = F(600, 30); x.fillText('+ ' + (n - 3) + ' More on Spotted In', M, y + 32); }
      // Price and where to get it, above the reply bar.
      const pr = guidePrice(g); x.font = F(800, 40); const pw = x.measureText(pr).width + 64, py = BOT - 88;
      x.fillStyle = g.price_cents ? '#FFC425' : '#1E9E5A'; rr(M, py, pw, 88, 44); x.fill(); x.fillStyle = g.price_cents ? '#10183F' : '#FFFFFF'; x.fillText(pr, M + 32, py + 58);
      x.fillStyle = '#FFFFFF'; x.font = F(700, 34); x.textAlign = 'right'; x.fillText('Get It on Spotted In', W - M, py + 40); x.fillStyle = '#A3A9C6'; x.font = F(600, 27); x.fillText(SITE().replace(/^https?:\/\//, ''), W - M, py + 76); x.textAlign = 'left';
      return new Promise(res => { try { c.toBlob(res, 'image/png'); } catch (e) { res(null); } }); }); },
  async guideReport(g, reason) { const k = this.gClient(); if (!k || !k.u) { this.toast('Sign In to Report a Guide.'); return; }
    await k.c.from('nyc_guide_reports').insert({ guide_id: g.id, reason: reason || '' });
    this.setState(st => ({ guideOpen: null, guideMenu: '', guideAll: (st.guideAll || []).filter(x => x.id !== g.id) }));
    this.toast('Thanks for Telling Us. We’ll Look at It Within 24 Hours, and You Won’t See It Again.'); },
  async guideBlock(owner) { const k = this.gClient(); if (!k || !k.u) return;
    await k.c.from('nyc_blocks').insert({ blocked: owner });
    this.setState(st => ({ guideOpen: null, creatorOpen: null, guideMenu: '', guideAll: (st.guideAll || []).filter(x => x.owner !== owner) }));
    this.toast('Blocked. You Won’t See Their Guides or Stories.'); },
  async guideDelete(g) { const k = this.gClient(); if (!k || !k.u) return;
    const r = await k.c.from('nyc_guides').delete().eq('id', g.id); if (r.error) { this.toast('Couldn’t Delete It. Check Your Connection?'); return; }
    this.setState(st => ({ guideOpen: null, guideMenu: '', guideMine: (st.guideMine || []).filter(x => x.id !== g.id), guideAll: (st.guideAll || []).filter(x => x.id !== g.id) }));
    this.toast('Guide Deleted.'); },
  // A creator's page (Guide C).
  async creatorShow(uid) { const k = this.gClient(); if (!k) return; this.setState({ creatorOpen: { uid, loading: true }, creatorTab: 'all' });
    try { const [cr, gs, fc, mf] = await Promise.all([
        k.c.from('nyc_creators').select('user_id,handle,name,avatar,bio').eq('user_id', uid).maybeSingle(),
        k.c.from('nyc_guides').select(GUIDE_COLS).eq('owner', uid).eq('status', 'published').order('updated_at', { ascending: false }),
        k.c.rpc('nyc_creator_follower_count', { c: uid }),
        k.u ? k.c.from('nyc_creator_follows').select('creator').eq('creator', uid).eq('user_id', k.u.id).maybeSingle() : Promise.resolve({ data: null })]);
      if (!cr.data) { this.setState({ creatorOpen: null }); this.toast('That Creator Isn’t Available.'); return; }
      const list = gs.data || [], ns = await Promise.all(list.map(g => k.c.rpc('nyc_guide_save_count', { g: g.id }).then(r => +r.data || 0, () => 0)));
      const got = {}; list.forEach((g, i) => { got[g.id] = ns[i]; });
      this.setState({ creatorOpen: { uid, c: cr.data, guides: list, got, followers: +fc.data || 0, following: !!mf.data } });
    } catch (e) { this.setState({ creatorOpen: null }); } },
  async creatorFollow() { const k = this.gClient(), o = this.state.creatorOpen; if (!o || !o.c) return; if (!k || !k.u) { this.toast('Sign In to Follow Creators.'); return; }
    if (o.uid === k.u.id) return;
    const r = o.following ? await k.c.from('nyc_creator_follows').delete().eq('creator', o.uid).eq('user_id', k.u.id) : await k.c.from('nyc_creator_follows').insert({ creator: o.uid });
    if (r.error) { this.toast('Couldn’t Update That. Check Your Connection?'); return; }
    this.setState({ creatorOpen: { ...o, following: !o.following, followers: o.followers + (o.following ? -1 : 1) } }); },
  // Asking to become a creator.
  guideApplyStart() { const m = this.state.guideMe, name = (NYCSync.displayName && NYCSync.displayName()) || '';
    this.setState({ guideApply: { handle: (m && m.handle) || (name.toLowerCase().replace(/[^a-z0-9._]/g, '').slice(0, 30)), name: (m && m.name) || name, bio: (m && m.bio) || '', busy: false, err: '' } }); },
  async guideApplySend() { const k = this.gClient(), a = this.state.guideApply; if (!k || !k.u || !a || a.busy) return;
    const handle = a.handle.trim().toLowerCase().replace(/^@/, '');
    if (!/^[a-z0-9._]{2,30}$/.test(handle)) { this.setState({ guideApply: { ...a, err: 'Use 2 to 30 Letters, Numbers, Dots or Underscores.' } }); return; }
    this.setState({ guideApply: { ...a, busy: true, err: '' } });
    const row = { user_id: k.u.id, handle, name: a.name.trim().slice(0, 80), bio: a.bio.trim().slice(0, 160) };
    const r = await k.c.from('nyc_creators').upsert(row, { onConflict: 'user_id' }).select('*').maybeSingle();
    if (r.error) { this.setState({ guideApply: { ...a, busy: false, err: /duplicate|unique/i.test(r.error.message || '') ? 'That Name Is Taken. Try Another.' : this.gMissing(r.error) ? 'Guides Need One Setup Step First.' : 'Couldn’t Send It. Check Your Connection?' } }); return; }
    this.setState({ guideApply: null, guideMe: r.data }); this.toast(r.data && r.data.approved ? 'Saved.' : 'Thanks! We’ll Let You Know Once You’re Approved.'); },
  // Make A Guide (Guide B).
  guideNew() { const me = this.state.guideMe; if (!me || !me.approved) { this.guideApplyStart(); return; }
    this.setState({ guideEd: { id: null, title: '', intro: '', cover: '', days: 1, price: 0, spots: [], pick: false, q: '', busy: false, coverBusy: false, tipFor: null } }); },
  guideEdit(g) { this.setState({ guideOpen: null, guideMenu: '', guideEd: { id: g.id, title: g.title, intro: g.intro || '', cover: g.cover || '', days: g.days || 1, price: g.price_cents || 0, spots: guideSpots(g).map(x => ({ ...x })), pick: false, q: '', busy: false, coverBusy: false, tipFor: null } }); },
  gEd(p) { this.setState(st => st.guideEd ? { guideEd: { ...st.guideEd, ...(typeof p === 'function' ? p(st.guideEd) : p) } } : null); },
  guideSpotFrom(p) { const c = this.state.cats.find(x => x.id === p.cat) || { name: 'Spot', color: '#8A8FA8' };
    return { id: p.id, name: p.name, lat: +p.lat, lng: +p.lng, area: p.area || '', address: p.address || '', cat: p.cat || '', catName: c.name, catColor: c.color, emoji: emo(c),
      tip: (p.note || '').slice(0, 280), day: 1, ...(p.gid ? { gid: p.gid } : {}), ...(/^https:\/\//.test(p.photo || '') ? { photo: p.photo } : {}) }; },
  // Add Spots (from Make A Guide): search by name, filter your own spots, or tap pins on a map. Typing 3 letters or more
  // also looks up places you haven't saved; those go in the guide only, not on your map.
  gPickOpen() { clearTimeout(this._gpt); this.gEd({ pick: true, q: '', pView: 'list', pFilt: false, pCats: [], pAreas: [], pCity: '', pBeen: false, pSel: null, pNew: [], pNewFor: '', pBusy: false, pMax: GUIDE_PICK_N }); },
  gPickClose() { clearTimeout(this._gpt); this.gEd({ pick: false, pFilt: false, pSel: null, pNew: [], pBusy: false }); },
  gPickMine() { return [...this.state.places, ...(this.state.otherPlaces || [])].filter(p => !p.draft && isFinite(p.lat) && isFinite(p.lng)); },
  // Your spots that match the search and filters.
  gPickList(e) { const words = (e.q || '').trim().toLowerCase().split(/\s+/).filter(Boolean);
    return this.gPickMine().filter(p => (!e.pCity || cityOf(p) === e.pCity) && (!(e.pCats || []).length || e.pCats.includes(p.cat)) && (!(e.pAreas || []).length || e.pAreas.includes(p.area)) && (!e.pBeen || p.visited)
      && (!words.length || (t => words.every(w => t.includes(w)))((p.name + ' ' + (p.area || '') + ' ' + (p.address || '')).toLowerCase()))); },
  // Whether a place is already in the guide (where it is in the list, or -1).
  gPickAt(e, p) { return e.spots.findIndex(x => x.id === p.id || (p.gid && x.gid === p.gid) || (x.name === p.name && Math.abs(x.lat - p.lat) < .002 && Math.abs(x.lng - p.lng) < .002)); },
  // Adds a spot, or takes it back out. A spot taken out keeps its tip and day in case you add it again.
  gPickToggle(p, spot) { this.gEd(e => { const i = this.gPickAt(e, p), gone = { ...(e.pGone || {}) }; let spots;
      if (i >= 0) { gone[e.spots[i].id] = e.spots[i]; spots = e.spots.filter((_, j) => j !== i); }
      else { const n = spot || this.guideSpotFrom(p); spots = [...e.spots, gone[n.id] ? { ...gone[n.id], day: Math.min(e.days, gone[n.id].day || 1) } : n]; }
      return { spots, pGone: gone, tipFor: null }; }); try { window.NYCNative && NYCNative.tap && NYCNative.tap(); } catch (er) {} },
  // The city new places are looked up in: the one you filtered to, the guide's, or the open map.
  gPickCity(e) { const f = e.spots[0]; return e.pCity || (f && cityAt([+f.lat, +f.lng])) || CUR.id; },
  gPickQ(q) { this.gEd({ q, pMax: GUIDE_PICK_N, pSel: null }); this.gPickFind(); },
  gPickFind() { clearTimeout(this._gpt); const e = this.state.guideEd; if (!e) return; const q = (e.q || '').trim();
    if (q.length < 3) { this.gEd({ pNew: [], pNewFor: '', pBusy: false }); return; }
    const city = this.gPickCity(e), key = city + '|' + q.toLowerCase(), memo = this._gpMemo || (this._gpMemo = new Map());
    if (memo.has(key)) { this.gEd({ pNew: memo.get(key), pNewFor: q, pBusy: false }); return; }
    this.gEd({ pBusy: true, pNew: [] });
    this._gpt = setTimeout(async () => { const c = CITIES[city] || CUR, near = city === CUR.id && this.state.here && inBox(this.state.here) ? this.state.here : c.center;
      const g = await this.googleCall({ action: 'auto', q, near, city }); let out = null;
      if (g && Array.isArray(g.suggestions)) out = g.suggestions.map(x => ({ id: 'g' + x.id, gid: x.id, name: x.name, sub: x.sub || '', cat: this.gCat(x.types) || '' }));
      else { const o = await this.photonFind(q, near, c); if (o) out = o.map(x => ({ id: 'o' + x.ll.join(), name: x.name, sub: [x.street, x.hood].filter(Boolean).join(' · '), cat: x.cat || '', lat: x.ll[0], lng: x.ll[1], address: x.street, area: x.hood })); }
      if (out) { if (memo.size > 200) memo.clear(); memo.set(key, out); }
      this.gEd(st => st.pick && (st.q || '').trim() === q ? { pNew: out || [], pNewFor: q, pBusy: false } : {}); }, 450); },
  // A place you haven't saved: get where it is (the cheapest Google lookup, asked once per place), then add it, or on the map show it first.
  async gPickNew(x, show) { if (this._gpBusy) return; let p = x;
    if (x.lat == null) { const got = this._gpPins || (this._gpPins = {}); this._gpBusy = true; this.gEd({ pWait: x.id });
      try { if (!got[x.gid]) { const d = await this.googleCall({ action: 'pin', ids: [x.gid] }), r = d && d.places && d.places[x.gid]; if (r && r.lat != null) got[x.gid] = r; } }
      finally { this._gpBusy = false; this.gEd({ pWait: '' }); }
      const r = got[x.gid]; if (!r) { this.toast('Couldn’t Get Its Location. Try Again?'); return; }
      const ll = [r5(r.lat), r5(r.lng)], city = cityAt(ll); p = { ...x, lat: ll[0], lng: ll[1], address: r.address || '', cat: this.gCat(r.types) || x.cat, area: (city === CUR.id ? hoodAt(ll) : hoodFor(city, ll, r.full)) || r.hood || r.town || '' }; }
    if (!this.state.guideEd || !this.state.guideEd.pick) return;
    // It turned out to be one you've saved: use yours, with its photo and note.
    const mine = this.gPickMine().find(m => this.gPickAt({ spots: [m] }, p) >= 0); if (mine) p = mine;
    if (show) { this.gEd({ pSel: p }); return; }
    if (this.gPickAt(this.state.guideEd, p) >= 0) { this.toast('It’s Already in This Guide.'); return; }
    this.gPickToggle(p); },
  // The map in Add Spots: made when the page's map is first shown, taken down with it.
  gPickMapRef() { return this._gpRef || (this._gpRef = el => { if (el) { this._gpEl = el; return; } this._gpEl = null; const m = this.maps && this.maps.gpick; if (!m) return; this.maps.gpick = null;
      try { m.apple && m.apple.destroy && m.apple.destroy(); } catch (e) {} try { m.map.remove(); } catch (e) {} }); },
  gPickSync() { const e = this.state.guideEd; if (!this.maps || !this._gpEl || !e || !e.pick || e.pView !== 'map') return; const L = window.L;
    let m = this.maps.gpick; if (!m) { m = this.maps.gpick = this.makeMap(this._gpEl, 'gpick'); m.gl = L.layerGroup().addTo(m.map); m.map.on('click', () => this.gEd({ pSel: null })); }
    const cats = Object.fromEntries(this.state.cats.map(c => [c.id, c])), sel = e.pSel, list = this.gPickList(e), ids = new Set(list.map(p => p.id));
    const extra = e.spots.filter(x => !(e.q || '').trim() && !(e.pCats || []).length && !(e.pAreas || []).length && !e.pBeen && (!e.pCity || cityAt([+x.lat, +x.lng]) === e.pCity) && !list.some(p => this.gPickAt({ spots: [x] }, p) >= 0));
    const pins = [...list, ...extra, ...(sel && !ids.has(sel.id) && !extra.some(x => x.id === sel.id) ? [sel] : [])];
    const sig = JSON.stringify([pins.map(p => [p.id, p.lat, p.lng, p.cat]), e.spots.map(x => x.id), sel && sel.id]);
    if (sig !== m.gsig) { m.gsig = sig; m.gl.clearLayers();
      pins.forEach(p => { const c = cats[p.cat], at = this.gPickAt(e, p), on = !!sel && sel.id === p.id, z = on ? 52 : 34;
        L.marker([p.lat, p.lng], { zIndexOffset: on ? 1000 : at >= 0 ? 500 : 0, icon: L.divIcon({ className: '', html: this.pinHtml((c || {}).color || p.catColor || C.orange, z, on, false, null, c ? emo(c) : p.emoji || '📍', at >= 0 ? String(at + 1) : ''), iconSize: [z, z], iconAnchor: [z / 2, z / 2] }) })
          .on('click', ev => { L.DomEvent.stopPropagation(ev); this.gEd({ pSel: p }); }).addTo(m.gl); }); }
    if (sel) { if (m.gsel !== sel.id) { m.gsel = sel.id; if (!ids.has(sel.id)) m.map.setView([sel.lat, sel.lng], Math.max(15, m.map.getZoom()), { animate: false }); } } else m.gsel = '';
    // Show every match when the search or filters change; pins in other cities don't zoom the map out to the whole world.
    const fk = [...list, ...extra].map(p => p.id).filter(id => !e.spots.some(x => x.id === id && !ids.has(id))).join() + '|' + (e.pCity || '');
    if (!sel && fk !== m.gfit) { m.gfit = fk; const home = this.gPickCity(e), near = list.filter(p => cityOf(p) === home), fit = near.length ? near : list;
      setTimeout(() => { if (this.maps.gpick !== m) return; m.map.invalidateSize({ pan: false }); if (fit.length) this.fit(m, fit, { paddingTopLeft: [40, 250], paddingBottomRight: [40, 130], maxZoom: 15 }); else if (home !== CUR.id) m.map.setView(CITIES[home].center, 12); }, 40); } },
  guideCover(file) { const e = this.state.guideEd; if (!file || !e) return; const slot = 'guide-' + Date.now().toString(36);
    this.gEd({ coverBusy: true });
    shrinkImage(file, 1400, 1000).then(b => NYCSync.uploadImage(slot, b)).then(r => { if (r.error) { this.gEd({ coverBusy: false }); this.toast(photoErr(r.error)); return; } this.gEd({ coverBusy: false, cover: r.url }); })
      .catch(() => { this.gEd({ coverBusy: false }); this.toast('Couldn’t Upload It.'); }); },
  async guidePublish() { const k = this.gClient(), e = this.state.guideEd; if (!k || !k.u || !e || e.busy) return;
    const title = toTitle(e.title.trim()), spots = e.spots.map(x => ({ ...x, day: Math.min(e.days, Math.max(1, x.day || 1)), tip: (x.tip || '').trim().slice(0, 280) }));
    if (title.length < 3) { this.toast('Give Your Guide a Title.'); return; }
    if (spots.length < 3) { this.toast('Add at Least 3 Spots.'); return; }
    if (e.price && spots.length < 5) { this.toast('A Paid Guide Needs at Least 5 Spots, Since the First 3 Are a Free Preview.'); return; }
    const first = spots[0], city = cityAt([first.lat, first.lng]) || CUR.id;
    const row = { title, intro: e.intro.trim().slice(0, 400), city, cover: e.cover || first.photo || '', days: e.days, spots, price_cents: e.price || 0, status: 'published' };
    this.gEd({ busy: true });
    const r = e.id ? await k.c.from('nyc_guides').update(row).eq('id', e.id).select(GUIDE_COLS).maybeSingle() : await k.c.from('nyc_guides').insert(row).select(GUIDE_COLS).maybeSingle();
    if (r.error || !r.data) { this.gEd({ busy: false }); this.toast(r.error && /payouts/i.test(r.error.message || '') ? 'Set Up Payouts Before Selling a Guide.' : r.error && /row-level|policy/i.test(r.error.message || '') ? 'Only Approved Creators Can Publish Guides.' : 'Couldn’t Publish It. Check Your Connection?'); return; }
    this.setState(st => ({ guideEd: null, guideMine: [r.data, ...(st.guideMine || []).filter(x => x.id !== r.data.id)], guideAll: [r.data, ...(st.guideAll || []).filter(x => x.id !== r.data.id)] }));
    if (e.id) { this.toast('Guide Updated.'); this.guideShow(r.data.id); return; }
    this.setState({ guideDone: { id: r.data.id, title: r.data.title, cover: r.data.cover || '' } }); },

  // What Add Spots shows.
  gPickVals(e) { const s = this.state, all = this.gPickMine(), list = this.gPickList(e), q = (e.q || '').trim(), cats = Object.fromEntries(s.cats.map(c => [c.id, c])), has = (k, x) => (e[k] || []).includes(x);
    const flip = (k, x) => () => this.gEd(st => ({ [k]: (st[k] || []).includes(x) ? st[k].filter(y => y !== x) : [...(st[k] || []), x], pMax: GUIDE_PICK_N, pSel: null }));
    const row = (p, extra) => { const c = cats[p.cat] || {}, at = this.gPickAt(e, p); return { key: p.id, name: p.name, area: p.area || '', catName: c.name || '', col: c.color || C.orange, fg: fgFor(c.color || C.orange), emoji: emo(c), n: at + 1, on: at >= 0,
      sub: p.sub != null ? p.sub : [c.name, p.area].filter(Boolean).join(' · '), photo: p.lat == null ? '' : placeImg(p), been: !!p.visited, wait: e.pWait === p.id, toggle: () => this.gPickToggle(p), ...extra }; };
    const inCity = e.pCity ? all.filter(p => cityOf(p) === e.pCity) : all, count = (l, k) => l.reduce((o, p) => { if (p[k]) o[p[k]] = (o[p[k]] || 0) + 1; return o; }, {});
    const cn = count(inCity, 'cat'), an = count(inCity.filter(p => !(e.pCats || []).length || e.pCats.includes(p.cat)), 'area'), cities = [...new Set(all.map(cityOf))].filter(id => CITIES[id]);
    // Places you already have, or that are in the guide, don't show twice.
    const low = t => String(t || '').trim().toLowerCase();
    const fresh = (e.pNew || []).filter(x => !all.some(p => (x.gid && p.gid === x.gid) || (low(p.name) === low(x.name) && (x.lat != null ? Math.abs(p.lat - x.lat) < .002 && Math.abs(p.lng - x.lng) < .002 : !!p.address && low(x.sub).startsWith(low(p.address).split(',')[0])))));
    const sel = e.pSel, map = e.pView === 'map';
    return { q: e.q || '', onQ: ev => this.gPickQ(ev.target.value), clearQ: () => this.gPickQ(''), n: e.spots.length, total: list.length, any: all.length > 0, map,
      setMap: on => this.gEd({ pView: on ? 'map' : 'list', pSel: null }), mapRef: this.gPickMapRef(), rows: list.slice(0, e.pMax || GUIDE_PICK_N).map(p => row(p)), more: list.length > (e.pMax || GUIDE_PICK_N) ? () => this.gEd(st => ({ pMax: (st.pMax || GUIDE_PICK_N) + GUIDE_PICK_N })) : null,
      news: fresh.map(x => { const r = row(x); return { ...r, toggle: r.on ? () => this.gPickToggle(x) : () => this.gPickNew(x, false), show: () => this.gPickNew(x, true) }; }), finding: !!e.pBusy, looked: !!q && e.pNewFor === q, where: (CITIES[this.gPickCity(e)] || CUR).name,
      cats: s.cats.filter(c => cn[c.id]).map(c => ({ key: c.id, label: c.name, col: c.color, n: cn[c.id], on: has('pCats', c.id), go: flip('pCats', c.id) })), allCats: !(e.pCats || []).length, clearCats: () => this.gEd({ pCats: [], pMax: GUIDE_PICK_N, pSel: null }), allN: inCity.length,
      cities: cities.length < 2 ? [] : [{ key: '', label: 'Every City', on: !e.pCity }, ...cities.map(id => ({ key: id, label: CITIES[id].name, on: e.pCity === id }))].map(c => ({ ...c, go: () => { this.gEd({ pCity: c.key, pAreas: [], pMax: GUIDE_PICK_N, pSel: null }); setTimeout(() => this.gPickFind(), 0); } })),
      areas: Object.keys(an).sort((x, y) => an[y] - an[x] || x.localeCompare(y)).map(a => ({ key: a, label: a, n: an[a], on: has('pAreas', a), go: flip('pAreas', a) })),
      been: !!e.pBeen, setBeen: () => this.gEd({ pBeen: !e.pBeen, pMax: GUIDE_PICK_N, pSel: null }), filt: !!e.pFilt, openFilt: () => this.gEd({ pFilt: true }), closeFilt: () => this.gEd({ pFilt: false }),
      filtN: (e.pCats || []).length + (e.pAreas || []).length + (e.pCity ? 1 : 0) + (e.pBeen ? 1 : 0), clearAll: () => this.gEd({ pCats: [], pAreas: [], pCity: '', pBeen: false, pMax: GUIDE_PICK_N }),
      sel: sel && map ? row(sel, { sub: [(cats[sel.cat] || {}).name || sel.catName, sel.area].filter(Boolean).join(' · ') }) : null, back: () => this.gPickClose() }; },
  guideVals() { const s = this.state, k = this.gClient(), me = k && k.u ? k.u.id : null, who = s.guideWho || {};
    const card = g => { const w = who[g.owner] || {}; return { key: g.id, id: g.id, title: g.title, cover: g.cover || (guideSpots(g)[0] || {}).photo || '', price: guidePrice(g), free: !g.price_cents,
      n: gNum(g), by: w.handle ? '@' + w.handle : '', status: g.status === 'published' ? 'Published' : g.status === 'draft' ? 'Draft' : 'Hidden',
      open: () => this.guideShow(g.id) }; };
    let seen = 0; try { seen = +(localStorage.getItem(GUIDE_SEEN) || 0); } catch (e) {}
    const recs = this.guideRecs(), newest = Math.max(0, ...(s.guideAll || []).filter(g => g.owner !== me).map(g => new Date(g.created_at).getTime() || 0));
    const goGuides = () => { try { localStorage.setItem(GUIDE_SEEN, String(Date.now())); } catch (e) {} this.setState({ tab: 'guides', selId: null, placing: false, routeFor: null, tripSel: null }); this.guidesLoad(); };
    const out = { guidesDisplay: s.tab === 'guides' ? 'block' : 'none', goGuides,
      // A dot on the Guides tab when a creator published something since you last looked (not the first time: then every guide is new).
      guideDot: s.tab !== 'guides' && seen > 0 && newest > seen,
      guideRecs: recs.slice(0, 8).map(r => ({ ...card(r.g), why: r.why, city: (CITIES[r.g.city] || {}).name || '', notFor: () => this.guideNotFor(r.g) })),
      guideMore: recs.slice(8).map(card), guideRecN: recs.length,
      tabGuideFg: s.tab === 'guides' ? C.blue : '#3A4470', guideSetup: s.guideSetup, guideSignedIn: !!me,
      guideAll: recs.map(r => card(r.g)), guideMine: (s.guideMine || []).map(card), guideGot: (s.guideGot || []).map(card),
      guideCreator: s.guideMe ? { ...s.guideMe, pending: !s.guideMe.approved } : null, guideNew: () => this.guideNew(), guideApplyStart: () => this.guideApplyStart(),
      guideStats: { guides: (s.guideMine || []).filter(g => g.status === 'published').length, spots: (s.guideMine || []).reduce((a, g) => a + gNum(g), 0) },
      guideSeg: s.guideSeg === 'got' ? 'got' : 'mine', setGuideSeg: x => this.setState({ guideSeg: x }),
      guideAddAllGot: () => (s.guideGot || []).forEach(g => this.guideAddAll(g)), guideGotSpots: (s.guideGot || []).reduce((a, g) => a + gNum(g), 0) };
    // The spot sheet: "In a Guide" when a creator's guide has the spot you're looking at.
    const sp = s.selId && [...(s.places || []), ...(s.otherPlaces || [])].find(p => p.id === s.selId);
    const inG = sp && (s.guideAll || []).filter(g => g.owner !== me && guideSpots(g).some(p => (sp.gid && p.gid === sp.gid) || (p.name === sp.name && Math.abs(p.lat - sp.lat) < .002 && Math.abs(p.lng - sp.lng) < .002)));
    out.guideForSel = !inG || !inG.length ? null : (() => { const g = inG.sort((a, b) => ((s.guideSaveN || {})[b.id] || 0) - ((s.guideSaveN || {})[a.id] || 0))[0], c = card(g);
      return { ...c, line: (c.by ? 'By ' + c.by + ' · ' : '') + c.n + ' Spots · ' + c.price, more: inG.length - 1, got: !!(s.guideGotIds || {})[g.id] }; })();
    // Paid guides: earnings and payouts for creators, the monthly payout run for Kotis.
    const pay = s.guidePay || null, earn = pay && pay.earnings;
    out.guidePay = !pay ? null : { on: !!pay.paid, ready: !!(pay.stripe && pay.stripe.ready), started: !!(pay.stripe && pay.stripe.started), busy: !!s.guidePayBusy,
      owed: earn ? gMoney(Math.max(0, earn.owed_cents)) : '$0.00', paidOut: earn ? gMoney(earn.paid_cents) : '$0.00', sales: earn ? earn.sales : 0,
      next: earn && earn.next ? new Date(earn.next + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '',
      start: () => this.guidePayoutsStart(), dash: () => this.guidePayoutsDash() };
    { // The earnings card (Your Guides G3) and each guide's line under it.
      const ms = (earn && earn.months) || [], cur = ms[ms.length - 1], prev = ms[ms.length - 2], top = Math.max(1, ...ms.map(m => m.cents)), bg = (earn && earn.by_guide) || {}, st = s.guideMeStats || { followers: 0, saves: {} };
      out.guideEarn = { month: cur ? cur.month : new Date().toLocaleDateString('en-US', { month: 'long' }), total: gMoney(cur ? cur.cents : 0),
        change: cur && prev && prev.cents > 0 ? Math.round((cur.cents - prev.cents) / prev.cents * 100) : null,
        bars: ms.map((m, i) => ({ m: m.m, h: Math.max(8, Math.round(m.cents / top * 62)), now: i === ms.length - 1 })),
        sold: cur ? cur.sold : 0, saves: guideCount(Object.values(st.saves).reduce((a, n) => a + n, 0)), followers: guideCount(st.followers) };
      out.guideMine = out.guideMine.map(g => { const b = bg[g.id], n = st.saves[g.id] || 0;
        return { ...g, line: g.free ? 'Free · ' + guideCount(n) + ' Save' + (n === 1 ? '' : 's') : g.status !== 'Published' ? g.price + ' · ' + g.status : (b ? b.sold : 0) + ' Sold This Month', amount: !g.free && b ? gMoney(b.cents) : '' }; });
    }
    const ad = s.guideAdmin;
    out.guideAdmin = !(pay && pay.admin && ad) ? null : { busy: !!s.guideAdminBusy, ask: !!s.guideAdminAsk, balance: ad.balance == null ? '—' : gMoney(ad.balance),
      short: !!(ad.draft && ad.balance != null && ad.balance < ad.draft.total_cents),
      draft: ad.draft ? { total: gMoney(ad.draft.total_cents), date: new Date(ad.draft.pay_date + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'long', day: 'numeric' }),
        items: ad.draft.items.map(i => ({ key: i.creator, who: '@' + (i.handle || 'creator'), amount: gMoney(i.amount_cents), status: i.status, error: i.error })), empty: !ad.draft.items.length } : null,
      last: ad.last ? gMoney(ad.last.total_cents) + ' on ' + new Date(ad.last.pay_date + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '',
      build: () => this.guideAdminDraft(), askSend: () => this.setState({ guideAdminAsk: true }), cancel: () => this.setState({ guideAdminAsk: false }),
      send: () => ad.draft && this.guideAdminSend(ad.draft.id) };
    // The guide page.
    const o = s.guideOpen;
    out.guideOpen = !o ? null : o.loading ? { loading: true, close: () => this.setState({ guideOpen: null }) } : (() => { const g = o.g, w = o.who || {}, sp = guideSpots(g), mine = g.owner === me, got = !!(s.guideGotIds || {})[g.id];
      const free = !g.price_cents, locked = g.locked || 0;
      return { id: g.id, title: g.title, intro: g.intro, cover: g.cover || (sp[0] || {}).photo || '', price: guidePrice(g), free, mine, got,
        tag: 'Guide · ' + gNum(g) + ' Spot' + (gNum(g) === 1 ? '' : 's') + (g.days > 1 ? ' · ' + g.days + ' Days' : ''),
        by: w.handle ? '@' + w.handle : 'a creator', initial: ((w.name || w.handle || 'S').trim()[0] || 'S').toUpperCase(), avatar: w.avatar || '', updated: guideMonth(g.updated_at), saves: o.saves,
        days: g.days, menu: s.guideMenu, locked, buying: s.guideBuying === g.id, native: !!(window.NYCPlus && NYCPlus.native),
        spots: sp.map((p, i) => ({ key: (p.id || '') + i, n: i + 1, name: p.name, sub: [p.area, p.catName].filter(Boolean).join(' · '), tip: p.tip, photo: p.photo || placeImg(p), day: p.day || 1, emoji: p.emoji || '📍', col: p.catColor || '#8A8FA8',
          locked: !!p.locked, open: !!(o.open || {})[i], toggle: () => this.setState(st => st.guideOpen ? { guideOpen: { ...st.guideOpen, open: { ...(st.guideOpen.open || {}), [i]: !(st.guideOpen.open || {})[i] } } } : null) })),
        close: () => this.setState({ guideOpen: null, guideMenu: '' }), get: () => this.guideGet(g), drop: () => this.guideDrop(g), addAll: () => this.guideAddAll(g), share: () => this.guideShare(g),
        openCreator: () => this.creatorShow(g.owner), setMenu: m => this.setState({ guideMenu: m }),
        report: r => this.guideReport(g, r), block: () => this.guideBlock(g.owner), notFor: () => this.guideNotFor(g), edit: () => this.guideEdit(g), del: () => this.guideDelete(g), signedIn: !!me }; })();
    // A creator's page.
    const c = s.creatorOpen;
    out.creatorOpen = !c ? null : c.loading ? { loading: true, close: () => this.setState({ creatorOpen: null }) } : (() => { const t = s.creatorTab || 'all';
      const list = c.guides.filter(g => t === 'all' || (t === 'free' ? !g.price_cents : !!g.price_cents)).map(g => ({ ...card(g), by: '' }));
      const got = c.got || {}, ranked = c.guides.slice().sort((a, b) => (got[b.id] || 0) - (got[a.id] || 0));
      const row = g => ({ ...card(g), by: '', got: got[g.id] || 0, area: (CITIES[g.city] || {}).name || '' });
      const top = ranked[0] ? row(ranked[0]) : null;
      return { name: c.c.name || '@' + c.c.handle, handle: '@' + c.c.handle, bio: c.c.bio, initial: ((c.c.name || c.c.handle || 'S').trim()[0] || 'S').toUpperCase(), avatar: c.c.avatar || '',
        stats: [[c.guides.length, 'Guides'], [guideCount(c.followers), 'Followers'], [c.guides.reduce((a, g) => a + gNum(g), 0), 'Spots']],
        following: c.following, self: c.uid === me, follow: () => this.creatorFollow(), share: () => c.guides[0] && this.guideShare(c.guides[0]),
        tab: t, setTab: x => this.setState({ creatorTab: x }), guides: list, top, rest: ranked.slice(1).map(row), cover: top ? top.cover : '',
        menu: s.creatorMenu || '', setMenu: x => this.setState({ creatorMenu: x }), empty: t === 'paid' ? (pay && pay.paid ? 'No Paid Guides Yet.' : 'Paid Guides Arrive Jan 1.') : 'No Guides Yet.',
        block: () => this.guideBlock(c.uid), close: () => this.setState({ creatorOpen: null }) }; })();
    // Make A Guide.
    const e = s.guideEd;
    if (e) {
      const payOn = !!(pay && pay.paid), ready = !!(pay && pay.stripe && pay.stripe.ready), cut = (pay && pay.share || .75) * (1 - (pay && pay.fee != null ? pay.fee : .15));
      out.guideEd = { ...e, editing: !!e.id, n: e.spots.length,
        payOn, payReady: ready, paid: e.price > 0, priceLabel: gMoney(e.price), youGet: e.price ? 'You Get About ' + gMoney(Math.round(e.price * cut)) + ' A Sale' : '',
        priceList: GUIDE_PRICES.map(c => guidePrice({ price_cents: c })), priceIdx: Math.max(0, GUIDE_PRICES.indexOf(e.price)),
        setPriceIdx: i => { const c = GUIDE_PRICES[Math.max(0, Math.min(GUIDE_PRICES.length - 1, i))]; if (c !== e.price) this.gEd({ price: c }); },
        setFree: () => this.gEd({ price: 0 }), setPaid: () => { if (!payOn) return; if (!ready) { this.toast('Set Up Payouts First, from Plans → Guides.'); return; } this.gEd(st => ({ price: st.price || 499 })); },
        spots: e.spots.map((p, i) => ({ ...p, key: p.id + i, n: i + 1, photo: p.photo || placeImg(p), tipOpen: e.tipFor === i,
          up: i > 0 ? () => this.gEd(st => { const a = st.spots.slice(); [a[i - 1], a[i]] = [a[i], a[i - 1]]; return { spots: a }; }) : null,
          down: i < e.spots.length - 1 ? () => this.gEd(st => { const a = st.spots.slice(); [a[i + 1], a[i]] = [a[i], a[i + 1]]; return { spots: a }; }) : null,
          remove: () => this.gEd(st => ({ spots: st.spots.filter((_, j) => j !== i), tipFor: null })),
          editTip: () => this.gEd(st => ({ tipFor: st.tipFor === i ? null : i })),
          onTip: ev => { const v = ev.target.value.slice(0, 280); this.gEd(st => ({ spots: st.spots.map((x, j) => j === i ? { ...x, tip: v } : x) })); },
          setDay: d => this.gEd(st => ({ spots: st.spots.map((x, j) => j === i ? { ...x, day: d } : x) })) })),
        pk: e.pick ? this.gPickVals(e) : null,
        onTitle: ev => this.gEd({ title: ev.target.value.slice(0, 80) }), onIntro: ev => this.gEd({ intro: ev.target.value.slice(0, 400) }),
        setDays: d => this.gEd(st => ({ days: d, spots: st.spots.map(x => ({ ...x, day: Math.min(d, x.day || 1) })) })),
        openPick: () => this.gPickOpen(),
        // Back goes one step: the filters, then the picked pin, then the page itself.
        closePick: () => e.pFilt ? this.gEd({ pFilt: false }) : e.pSel ? this.gEd({ pSel: null }) : this.gPickClose(), onCover: ev => { const f = ev.target.files && ev.target.files[0]; ev.target.value = ''; this.guideCover(f); },
        publish: () => this.guidePublish(), close: () => this.setState({ guideEd: null }),
        // Make A Guide G2: Cover → Spots → Price. Each step checks what it needs before moving on.
        step: e.step || 0, me: s.guideMe ? '@' + s.guideMe.handle : '', coverShown: e.cover || (e.spots[0] && (e.spots[0].photo || placeImg(e.spots[0]))) || '',
        back: () => this.gEd(st => ({ step: Math.max(0, (st.step || 0) - 1), tipFor: null })),
        next: () => { const st = e.step || 0;
          if (st === 0 && toTitle(e.title.trim()).length < 3) { this.toast('Give Your Guide a Title.'); return; }
          if (st === 1 && e.spots.length < 3) { this.toast('Add at Least 3 Spots.'); return; }
          this.gEd({ step: Math.min(2, st + 1), tipFor: null, pick: false }); } }; }
    else out.guideEd = null;
    const dn = s.guideDone;
    out.guideDone = !dn ? null : { ...dn, link: SITE().replace(/^https?:\/\//, '') + '/?guide=' + dn.id,
      copy: () => { try { navigator.clipboard.writeText(SITE() + '/?guide=' + dn.id); this.toast('Link Copied.'); } catch (e) {} },
      share: () => this.guideShare(dn), see: () => { this.setState({ guideDone: null }); this.guideShow(dn.id); }, close: () => this.setState({ guideDone: null }) };
    const a = s.guideApply;
    out.guideApply = !a ? null : { ...a, onHandle: ev => this.setState({ guideApply: { ...a, handle: ev.target.value.slice(0, 31), err: '' } }), onName: ev => this.setState({ guideApply: { ...a, name: ev.target.value.slice(0, 80) } }),
      onBio: ev => this.setState({ guideApply: { ...a, bio: ev.target.value.slice(0, 160) } }), send: () => this.guideApplySend(), close: () => this.setState({ guideApply: null }), pending: !!(s.guideMe && !s.guideMe.approved) };
    return out; },
});
function ids2set(list) { const o = {}; (list || []).forEach(g => { o[g.id] = 1; }); return o; }
