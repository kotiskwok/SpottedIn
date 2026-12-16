// Creator Guides (supabase/guides.sql): a creator's set of spots for a city, sorted into days, with a tip on each.
// Free for now; paid guides arrive Jan 1, 2027. Screens follow the canvas: Guide A (the guide page), Guide B (Make A
// Guide), Guide C (a creator's page) and Guide D (Plans → Guides). Anyone can open a published guide, signed in or
// not (a link is /?guide=<id>); only creators Spotted In approved can publish:
//   update public.nyc_creators set approved = true where handle = '<handle>';
const GUIDE_LINK = 'nycList.guideLink';
(() => { try { const q = new URLSearchParams(location.search), g = (q.get('guide') || '').trim();
  if (!/^[0-9a-f-]{36}$/i.test(g)) return; localStorage.setItem(GUIDE_LINK, g); q.delete('guide'); const rest = q.toString();
  history.replaceState(null, '', location.pathname + (rest ? '?' + rest : '') + location.hash); } catch (e) {} })();
const GUIDE_COLS = 'id,owner,title,intro,city,cover,days,spots,price_cents,status,created_at,updated_at';
const guidePrice = g => !g || !g.price_cents ? 'Free' : '$' + (g.price_cents / 100).toFixed(2);
const guideSpots = g => (g && Array.isArray(g.spots) ? g.spots : []);
const guideMonth = t => { try { return new Date(t).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }); } catch (e) { return ''; } };
const guideCount = n => n >= 1000 ? (n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(/\.0$/, '') + 'K' : String(n || 0);

Object.assign(Component.prototype, {
  gClient() { const c = window.NYCSync && NYCSync.client && NYCSync.client(), u = window.NYCSync && NYCSync.currentUser && NYCSync.currentUser(); return c ? { c, u } : null; },
  gMissing(e) { return !!e && (/nyc_guides|nyc_creators|nyc_guide_|nyc_creator_/.test(e.message || '') || e.code === '42P01' || e.code === 'PGRST205'); },
  // Plans → Guides: new guides from everyone, the ones you got, the ones you made, and your creator status.
  async guidesLoad() { const k = this.gClient(); if (!k) return;
    try { const r = await k.c.from('nyc_guides').select(GUIDE_COLS).eq('status', 'published').order('updated_at', { ascending: false }).limit(40);
      if (r.error) { if (this.gMissing(r.error)) this.setState({ guideSetup: 'missing' }); return; }
      let all = r.data || [], mine = [], got = [], me = null;
      if (k.u) { const [m, sv, cr] = await Promise.all([
          k.c.from('nyc_guides').select(GUIDE_COLS).eq('owner', k.u.id).order('updated_at', { ascending: false }),
          k.c.from('nyc_guide_saves').select('guide_id,created_at').eq('user_id', k.u.id).order('created_at', { ascending: false }),
          k.c.from('nyc_creators').select('*').eq('user_id', k.u.id).maybeSingle()]);
        mine = m.data || []; me = cr.data || null;
        const ids = (sv.data || []).map(x => x.guide_id);
        if (ids.length) { const g = await k.c.from('nyc_guides').select(GUIDE_COLS).in('id', ids); got = ids.map(id => (g.data || []).find(x => x.id === id)).filter(Boolean); } }
      const owners = [...new Set([...all, ...got].map(g => g.owner))].filter(Boolean);
      const cr = owners.length ? await k.c.from('nyc_creators').select('user_id,handle,name,avatar').in('user_id', owners) : { data: [] };
      const who = {}; (cr.data || []).forEach(c => { who[c.user_id] = c; }); if (me) who[me.user_id] = me;
      this.setState({ guideSetup: '', guideAll: all, guideMine: mine, guideGot: got, guideMe: me, guideWho: who, guideGotIds: ids2set(got) });
    } catch (e) {} },
  async guideOpenLink() { let id = ''; try { id = localStorage.getItem(GUIDE_LINK) || ''; localStorage.removeItem(GUIDE_LINK); } catch (e) {} if (id) this.guideShow(id); },
  async guideShow(id) { const k = this.gClient(); if (!k) return; this.setState({ guideOpen: { id, loading: true }, guideMenu: '' });
    try { const r = await k.c.from('nyc_guides').select(GUIDE_COLS).eq('id', id).maybeSingle();
      if (r.error && this.gMissing(r.error)) { this.setState({ guideOpen: null }); this.toast('Guides need one setup step first.'); return; }
      if (!r.data) { this.setState({ guideOpen: null }); this.toast('That guide isn’t available.'); return; }
      const [cr, n] = await Promise.all([k.c.from('nyc_creators').select('user_id,handle,name,avatar,bio').eq('user_id', r.data.owner).maybeSingle(), k.c.rpc('nyc_guide_save_count', { g: id })]);
      this.setState({ guideOpen: { id, g: r.data, who: cr.data || null, saves: +n.data || 0, open: {} } });
    } catch (e) { this.setState({ guideOpen: null }); this.toast('Couldn’t open the guide. Check your connection?'); } },
  async guideGet(g) { const k = this.gClient(); if (!k || !k.u) { this.toast('Sign in to get guides.'); return; }
    const r = await k.c.from('nyc_guide_saves').insert({ guide_id: g.id });
    if (r.error && !/duplicate/i.test(r.error.message || '')) { this.toast('Couldn’t get the guide. Check your connection?'); return; }
    this.setState(st => ({ guideGot: [g, ...(st.guideGot || []).filter(x => x.id !== g.id)], guideGotIds: { ...(st.guideGotIds || {}), [g.id]: 1 },
      guideOpen: st.guideOpen && st.guideOpen.id === g.id ? { ...st.guideOpen, saves: (st.guideOpen.saves || 0) + 1 } : st.guideOpen }));
    this.toast('Got it. It’s in Plans → Guides.'); },
  async guideDrop(g) { const k = this.gClient(); if (!k || !k.u) return; await k.c.from('nyc_guide_saves').delete().eq('guide_id', g.id).eq('user_id', k.u.id);
    this.setState(st => { const ids = { ...(st.guideGotIds || {}) }; delete ids[g.id]; return { guideGot: (st.guideGot || []).filter(x => x.id !== g.id), guideGotIds: ids }; }); },
  // Copies the guide's spots onto your map (skipping ones you already have), with the creator's tip as the note.
  guideAddAll(g) { const s = this.state, have = [...s.places, ...(s.otherPlaces || [])], cats = {}; let n = 0;
    guideSpots(g).forEach(p => { if (have.some(h => h.name === p.name && Math.abs(h.lat - p.lat) < .002 && Math.abs(h.lng - p.lng) < .002)) return;
      const c = s.cats.find(x => x.name === p.catName) || null; if (!c && p.cat) cats[p.cat] = { id: p.cat, name: p.catName || 'Spot', color: p.catColor || '#8A8FA8', emoji: p.emoji || '📍' };
      this.saveToMyMap({ ...p, cat: c ? c.id : p.cat, note: p.tip || '', source: 'guide' }, cats); n++; });
    this.toast(n ? 'Added ' + n + ' spot' + (n > 1 ? 's' : '') + ' to your map.' : 'You already have every spot in this guide.'); },
  guideShare(g) { const url = SITE() + '/?guide=' + g.id, text = g.title + ' · a Spotted In guide';
    if (navigator.share) navigator.share({ title: g.title, text, url }).catch(() => {});
    else { try { navigator.clipboard.writeText(url); this.toast('Link copied.'); } catch (e) {} } },
  async guideReport(g, reason) { const k = this.gClient(); if (!k || !k.u) { this.toast('Sign in to report a guide.'); return; }
    await k.c.from('nyc_guide_reports').insert({ guide_id: g.id, reason: reason || '' });
    this.setState(st => ({ guideOpen: null, guideMenu: '', guideAll: (st.guideAll || []).filter(x => x.id !== g.id) }));
    this.toast('Thanks for telling us. We’ll look at it within 24 hours, and you won’t see it again.'); },
  async guideBlock(owner) { const k = this.gClient(); if (!k || !k.u) return;
    await k.c.from('nyc_blocks').insert({ blocked: owner });
    this.setState(st => ({ guideOpen: null, creatorOpen: null, guideMenu: '', guideAll: (st.guideAll || []).filter(x => x.owner !== owner) }));
    this.toast('Blocked. You won’t see their guides or stories.'); },
  async guideDelete(g) { const k = this.gClient(); if (!k || !k.u) return;
    const r = await k.c.from('nyc_guides').delete().eq('id', g.id); if (r.error) { this.toast('Couldn’t delete it. Check your connection?'); return; }
    this.setState(st => ({ guideOpen: null, guideMenu: '', guideMine: (st.guideMine || []).filter(x => x.id !== g.id), guideAll: (st.guideAll || []).filter(x => x.id !== g.id) }));
    this.toast('Guide deleted.'); },
  // A creator's page (Guide C).
  async creatorShow(uid) { const k = this.gClient(); if (!k) return; this.setState({ creatorOpen: { uid, loading: true }, creatorTab: 'all' });
    try { const [cr, gs, fc, mf] = await Promise.all([
        k.c.from('nyc_creators').select('user_id,handle,name,avatar,bio').eq('user_id', uid).maybeSingle(),
        k.c.from('nyc_guides').select(GUIDE_COLS).eq('owner', uid).eq('status', 'published').order('updated_at', { ascending: false }),
        k.c.rpc('nyc_creator_follower_count', { c: uid }),
        k.u ? k.c.from('nyc_creator_follows').select('creator').eq('creator', uid).eq('user_id', k.u.id).maybeSingle() : Promise.resolve({ data: null })]);
      if (!cr.data) { this.setState({ creatorOpen: null }); this.toast('That creator isn’t available.'); return; }
      this.setState({ creatorOpen: { uid, c: cr.data, guides: gs.data || [], followers: +fc.data || 0, following: !!mf.data } });
    } catch (e) { this.setState({ creatorOpen: null }); } },
  async creatorFollow() { const k = this.gClient(), o = this.state.creatorOpen; if (!o || !o.c) return; if (!k || !k.u) { this.toast('Sign in to follow creators.'); return; }
    if (o.uid === k.u.id) return;
    const r = o.following ? await k.c.from('nyc_creator_follows').delete().eq('creator', o.uid).eq('user_id', k.u.id) : await k.c.from('nyc_creator_follows').insert({ creator: o.uid });
    if (r.error) { this.toast('Couldn’t update that. Check your connection?'); return; }
    this.setState({ creatorOpen: { ...o, following: !o.following, followers: o.followers + (o.following ? -1 : 1) } }); },
  // Asking to become a creator.
  guideApplyStart() { const m = this.state.guideMe, name = (NYCSync.displayName && NYCSync.displayName()) || '';
    this.setState({ guideApply: { handle: (m && m.handle) || (name.toLowerCase().replace(/[^a-z0-9._]/g, '').slice(0, 30)), name: (m && m.name) || name, bio: (m && m.bio) || '', busy: false, err: '' } }); },
  async guideApplySend() { const k = this.gClient(), a = this.state.guideApply; if (!k || !k.u || !a || a.busy) return;
    const handle = a.handle.trim().toLowerCase().replace(/^@/, '');
    if (!/^[a-z0-9._]{2,30}$/.test(handle)) { this.setState({ guideApply: { ...a, err: 'Use 2 to 30 letters, numbers, dots or underscores.' } }); return; }
    this.setState({ guideApply: { ...a, busy: true, err: '' } });
    const row = { user_id: k.u.id, handle, name: a.name.trim().slice(0, 80), bio: a.bio.trim().slice(0, 160) };
    const r = await k.c.from('nyc_creators').upsert(row, { onConflict: 'user_id' }).select('*').maybeSingle();
    if (r.error) { this.setState({ guideApply: { ...a, busy: false, err: /duplicate|unique/i.test(r.error.message || '') ? 'That name is taken. Try another.' : this.gMissing(r.error) ? 'Guides need one setup step first.' : 'Couldn’t send it. Check your connection?' } }); return; }
    this.setState({ guideApply: null, guideMe: r.data }); this.toast(r.data && r.data.approved ? 'Saved.' : 'Thanks! We’ll let you know once you’re approved.'); },
  // Make A Guide (Guide B).
  guideNew() { const me = this.state.guideMe; if (!me || !me.approved) { this.guideApplyStart(); return; }
    this.setState({ guideEd: { id: null, title: '', intro: '', cover: '', days: 1, spots: [], pick: false, q: '', busy: false, coverBusy: false, tipFor: null } }); },
  guideEdit(g) { this.setState({ guideOpen: null, guideMenu: '', guideEd: { id: g.id, title: g.title, intro: g.intro || '', cover: g.cover || '', days: g.days || 1, spots: guideSpots(g).map(x => ({ ...x })), pick: false, q: '', busy: false, coverBusy: false, tipFor: null } }); },
  gEd(p) { this.setState(st => st.guideEd ? { guideEd: { ...st.guideEd, ...(typeof p === 'function' ? p(st.guideEd) : p) } } : null); },
  guideSpotFrom(p) { const c = this.state.cats.find(x => x.id === p.cat) || { name: 'Spot', color: '#8A8FA8' };
    return { id: p.id, name: p.name, lat: +p.lat, lng: +p.lng, area: p.area || '', address: p.address || '', cat: p.cat || '', catName: c.name, catColor: c.color, emoji: emo(c),
      tip: (p.note || '').slice(0, 280), day: 1, ...(p.gid ? { gid: p.gid } : {}), ...(/^https:\/\//.test(p.photo || '') ? { photo: p.photo } : {}) }; },
  guideCover(file) { const e = this.state.guideEd; if (!file || !e) return; const slot = 'guide-' + Date.now().toString(36);
    this.gEd({ coverBusy: true });
    shrinkImage(file, 1400, 1000).then(b => NYCSync.uploadImage(slot, b)).then(r => { if (r.error) { this.gEd({ coverBusy: false }); this.toast(photoErr(r.error)); return; } this.gEd({ coverBusy: false, cover: r.url }); })
      .catch(() => { this.gEd({ coverBusy: false }); this.toast('Couldn’t upload it.'); }); },
  async guidePublish() { const k = this.gClient(), e = this.state.guideEd; if (!k || !k.u || !e || e.busy) return;
    const title = toTitle(e.title.trim()), spots = e.spots.map(x => ({ ...x, day: Math.min(e.days, Math.max(1, x.day || 1)), tip: (x.tip || '').trim().slice(0, 280) }));
    if (title.length < 3) { this.toast('Give your guide a title.'); return; }
    if (spots.length < 3) { this.toast('Add at least 3 spots.'); return; }
    if (spots.some(x => !x.tip)) { this.toast('Add a tip to every spot. It’s what makes it your guide.'); return; }
    const first = spots[0], city = cityAt([first.lat, first.lng]) || CUR.id;
    const row = { title, intro: e.intro.trim().slice(0, 400), city, cover: e.cover || first.photo || '', days: e.days, spots, status: 'published' };
    this.gEd({ busy: true });
    const r = e.id ? await k.c.from('nyc_guides').update(row).eq('id', e.id).select(GUIDE_COLS).maybeSingle() : await k.c.from('nyc_guides').insert(row).select(GUIDE_COLS).maybeSingle();
    if (r.error || !r.data) { this.gEd({ busy: false }); this.toast(r.error && /row-level|policy/i.test(r.error.message || '') ? 'Only approved creators can publish guides.' : 'Couldn’t publish it. Check your connection?'); return; }
    this.setState(st => ({ guideEd: null, guideMine: [r.data, ...(st.guideMine || []).filter(x => x.id !== r.data.id)], guideAll: [r.data, ...(st.guideAll || []).filter(x => x.id !== r.data.id)] }));
    this.toast(e.id ? 'Guide updated.' : 'Published! Share the link anywhere.'); this.guideShow(r.data.id); },

  guideVals() { const s = this.state, k = this.gClient(), me = k && k.u ? k.u.id : null, who = s.guideWho || {};
    const card = g => { const w = who[g.owner] || {}; return { key: g.id, id: g.id, title: g.title, cover: g.cover || (guideSpots(g)[0] || {}).photo || '', price: guidePrice(g), free: !g.price_cents,
      n: guideSpots(g).length, by: w.handle ? '@' + w.handle : '', status: g.status === 'published' ? 'Published' : g.status === 'draft' ? 'Draft' : 'Hidden',
      open: () => this.guideShow(g.id) }; };
    const out = { guidesDisplay: s.tab === 'guides' ? 'block' : 'none', goGuides: () => { this.setState({ tab: 'guides', selId: null, placing: false, routeFor: null, tripSel: null }); this.guidesLoad(); },
      tabGuideFg: s.tab === 'guides' ? C.blue : '#3A4470', guideSetup: s.guideSetup, guideSignedIn: !!me,
      guideAll: (s.guideAll || []).filter(g => g.owner !== me).map(card), guideMine: (s.guideMine || []).map(card), guideGot: (s.guideGot || []).map(card),
      guideCreator: s.guideMe ? { ...s.guideMe, pending: !s.guideMe.approved } : null, guideNew: () => this.guideNew(), guideApplyStart: () => this.guideApplyStart(),
      guideStats: { guides: (s.guideMine || []).filter(g => g.status === 'published').length, spots: (s.guideMine || []).reduce((a, g) => a + guideSpots(g).length, 0) },
      guideAddAllGot: () => (s.guideGot || []).forEach(g => this.guideAddAll(g)), guideGotSpots: (s.guideGot || []).reduce((a, g) => a + guideSpots(g).length, 0) };
    // The guide page.
    const o = s.guideOpen;
    out.guideOpen = !o ? null : o.loading ? { loading: true, close: () => this.setState({ guideOpen: null }) } : (() => { const g = o.g, w = o.who || {}, sp = guideSpots(g), mine = g.owner === me, got = !!(s.guideGotIds || {})[g.id];
      const free = !g.price_cents, preview = free || mine || got ? sp.length : 3;
      return { id: g.id, title: g.title, intro: g.intro, cover: g.cover || (sp[0] || {}).photo || '', price: guidePrice(g), free, mine, got,
        tag: 'Guide · ' + sp.length + ' Spot' + (sp.length === 1 ? '' : 's') + ' · ' + g.days + ' Day' + (g.days > 1 ? 's' : ''),
        by: w.handle ? '@' + w.handle : 'a creator', initial: ((w.name || w.handle || 'S').trim()[0] || 'S').toUpperCase(), avatar: w.avatar || '', updated: guideMonth(g.updated_at), saves: o.saves,
        days: g.days, menu: s.guideMenu, locked: sp.length - preview,
        spots: sp.map((p, i) => ({ key: (p.id || '') + i, n: i + 1, name: p.name, sub: [p.area, p.catName].filter(Boolean).join(' · '), tip: p.tip, photo: p.photo || placeImg(p), day: p.day || 1, emoji: p.emoji || '📍', col: p.catColor || '#8A8FA8',
          locked: i >= preview, open: !!(o.open || {})[i], toggle: () => this.setState(st => st.guideOpen ? { guideOpen: { ...st.guideOpen, open: { ...(st.guideOpen.open || {}), [i]: !(st.guideOpen.open || {})[i] } } } : null) })),
        close: () => this.setState({ guideOpen: null, guideMenu: '' }), get: () => this.guideGet(g), drop: () => this.guideDrop(g), addAll: () => this.guideAddAll(g), share: () => this.guideShare(g),
        openCreator: () => this.creatorShow(g.owner), setMenu: m => this.setState({ guideMenu: m }),
        report: r => this.guideReport(g, r), block: () => this.guideBlock(g.owner), edit: () => this.guideEdit(g), del: () => this.guideDelete(g), signedIn: !!me }; })();
    // A creator's page.
    const c = s.creatorOpen;
    out.creatorOpen = !c ? null : c.loading ? { loading: true, close: () => this.setState({ creatorOpen: null }) } : (() => { const t = s.creatorTab || 'all';
      const list = c.guides.filter(g => t === 'all' || (t === 'free' ? !g.price_cents : !!g.price_cents)).map(g => ({ ...card(g), by: '' }));
      return { name: c.c.name || '@' + c.c.handle, handle: '@' + c.c.handle, bio: c.c.bio, initial: ((c.c.name || c.c.handle || 'S').trim()[0] || 'S').toUpperCase(), avatar: c.c.avatar || '',
        stats: [[c.guides.length, 'Guides'], [guideCount(c.followers), 'Followers'], [c.guides.reduce((a, g) => a + guideSpots(g).length, 0), 'Spots']],
        following: c.following, self: c.uid === me, follow: () => this.creatorFollow(), share: () => c.guides[0] && this.guideShare(c.guides[0]),
        tab: t, setTab: x => this.setState({ creatorTab: x }), guides: list, empty: t === 'paid' ? 'Paid guides arrive Jan 1.' : 'No guides yet.',
        block: () => this.guideBlock(c.uid), close: () => this.setState({ creatorOpen: null }) }; })();
    // Make A Guide.
    const e = s.guideEd;
    if (e) { const mine = [...s.places, ...(s.otherPlaces || [])].filter(p => !p.draft && isFinite(p.lat)), q = (e.q || '').trim().toLowerCase(), inIds = new Set(e.spots.map(x => x.id));
      const pickList = mine.filter(p => !inIds.has(p.id) && (!q || (p.name + ' ' + (p.area || '')).toLowerCase().includes(q))).slice(0, 60);
      out.guideEd = { ...e, editing: !!e.id, n: e.spots.length,
        spots: e.spots.map((p, i) => ({ ...p, key: p.id + i, n: i + 1, photo: p.photo || placeImg(p), tipOpen: e.tipFor === i,
          up: i > 0 ? () => this.gEd(st => { const a = st.spots.slice(); [a[i - 1], a[i]] = [a[i], a[i - 1]]; return { spots: a }; }) : null,
          down: i < e.spots.length - 1 ? () => this.gEd(st => { const a = st.spots.slice(); [a[i + 1], a[i]] = [a[i], a[i + 1]]; return { spots: a }; }) : null,
          remove: () => this.gEd(st => ({ spots: st.spots.filter((_, j) => j !== i), tipFor: null })),
          editTip: () => this.gEd(st => ({ tipFor: st.tipFor === i ? null : i })),
          onTip: ev => { const v = ev.target.value.slice(0, 280); this.gEd(st => ({ spots: st.spots.map((x, j) => j === i ? { ...x, tip: v } : x) })); },
          setDay: d => this.gEd(st => ({ spots: st.spots.map((x, j) => j === i ? { ...x, day: d } : x) })) })),
        picks: pickList.map(p => { const cc = s.cats.find(x => x.id === p.cat) || {}; return { key: p.id, name: p.name, sub: [p.area, cc.name].filter(Boolean).join(' · '), photo: placeImg(p),
          add: () => this.gEd(st => ({ spots: [...st.spots, this.guideSpotFrom(p)] })) }; }),
        onTitle: ev => this.gEd({ title: ev.target.value.slice(0, 80) }), onIntro: ev => this.gEd({ intro: ev.target.value.slice(0, 400) }), onQ: ev => this.gEd({ q: ev.target.value }),
        setDays: d => this.gEd(st => ({ days: d, spots: st.spots.map(x => ({ ...x, day: Math.min(d, x.day || 1) })) })),
        openPick: () => this.gEd({ pick: true, q: '' }), closePick: () => this.gEd({ pick: false }), onCover: ev => { const f = ev.target.files && ev.target.files[0]; ev.target.value = ''; this.guideCover(f); },
        publish: () => this.guidePublish(), close: () => this.setState({ guideEd: null }) }; }
    else out.guideEd = null;
    const a = s.guideApply;
    out.guideApply = !a ? null : { ...a, onHandle: ev => this.setState({ guideApply: { ...a, handle: ev.target.value.slice(0, 31), err: '' } }), onName: ev => this.setState({ guideApply: { ...a, name: ev.target.value.slice(0, 80) } }),
      onBio: ev => this.setState({ guideApply: { ...a, bio: ev.target.value.slice(0, 160) } }), send: () => this.guideApplySend(), close: () => this.setState({ guideApply: null }), pending: !!(s.guideMe && !s.guideMe.approved) };
    return out; },
});
function ids2set(list) { const o = {}; (list || []).forEach(g => { o[g.id] = 1; }); return o; }
