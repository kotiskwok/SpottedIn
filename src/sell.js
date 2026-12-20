// Paid lists: sell one of your lists, and see the lists you bought.
// Mixed into Component like lists.js; values come from sellVals(); views SellSheet, SellCard and BoughtSection/BoughtSheet are here too.
//
// Selling: the owner publishes a copy of the list's spots (never days, votes or notes) to nyc_paid_lists
// (supabase/paid-lists.sql) with a price. Buyers pay on the web page /l/<slug> (list.html) through /api/pay (Stripe).
// The app never sells inside itself (App Store rules outside the US), so there is no Buy button here.
// "Update Buyers" republishes the copy, so half-finished edits don't leak to buyers.
// Fee: 5% to Spotted In, 2% with Plus, plus Stripe's card fee (about 2.9% + 30¢), both taken from the sale.
"use strict";

const SELL_CUR = { usd: '$', cad: 'CA$', gbp: '£', sgd: 'S$', hkd: 'HK$', eur: '€' };
const sellMoney = (cents, cur) => (SELL_CUR[cur] || '$') + (cents / 100).toFixed(cents % 100 ? 2 : 0);
const sellSlug = t => (String(t || 'list').toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').replace(/[\s_]+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '').slice(0, 44) || 'list')
  + '-' + Math.random().toString(36).slice(2, 6);
// Card fee as Stripe charges it in the US; shown as an estimate.
const sellKeep = (cents, bps) => Math.max(0, cents - Math.round(cents * 0.029 + 30) - Math.round(cents * bps / 10000));

Object.assign(Component.prototype, {
  async sellApi(action, extra) {
    const token = window.NYCSync && NYCSync.getToken ? await NYCSync.getToken() : null;
    if (!token) return { error: 'Sign In First.' };
    try {
      const r = await fetch(API('/api/pay'), { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + token }, body: JSON.stringify({ action, ...(extra || {}) }) });
      return await r.json();
    } catch (e) { return { error: 'Check Your Connection and Try Again.' }; }
  },
  async sellOpen(tripId) {
    const t = this.state.trips.find(x => x.id === tripId); if (!t) return;
    this.setState({ sellFor: tripId, sellRow: null, sellBusy: false, sellMsg: '', tripShareOpen: false,
      sellDraft: { title: t.name, pitch: '', price: '4.99', preview: 3 } });
    const c = NYCSync.client && NYCSync.client();
    if (c) { const { data } = await c.from('nyc_paid_lists').select('*').eq('trip_id', tripId).limit(1).then(x => x, () => ({}));
      const row = data && data[0];
      if (row && this.state.sellFor === tripId) this.setState({ sellRow: row, sellDraft: { title: row.title, pitch: row.pitch, price: (row.price_cents / 100).toFixed(2), preview: row.preview_n } }); }
    const st = await this.sellApi('creator');
    if (this.state.sellFor === tripId) this.setState({ sellCreator: st && !st.error ? st : { setup: false, ready: false, fee: 500, off: !!(st && st.setup) } });
  },
  // Apps: turn a list into a draft Creator Guide (title, cover, days, each stop with its day and the note as a tip).
  sellAsGuide(tripId) {
    const t = this.state.trips.find(x => x.id === tripId); if (!t) return;
    const cats = this.tripCatMap(t), n = t.data.days || 0;
    const spots = t.data.stops.map(st => { const p = this.stopPlace(st) || {}; if (!p.name || !isFinite(+p.lat) || !isFinite(+p.lng)) return null;
      const c = cats[p.cat] || this.state.cats.find(x => x.id === p.cat) || { name: 'Spot', color: '#8A8FA8' };
      return { id: p.id || st.id, name: p.name, lat: +p.lat, lng: +p.lng, area: p.area || '', address: p.address || '', cat: p.cat || '', catName: c.name, catColor: c.color, emoji: emo(c),
        tip: (p.note || '').slice(0, 280), day: n && st.day >= 1 && st.day <= n ? st.day : 1, ...(p.gid ? { gid: p.gid } : {}), ...(/^https:\/\//.test(p.photo || '') ? { photo: p.photo } : {}) }; }).filter(Boolean);
    this.setState({ tripShareOpen: false, guideEd: { id: null, title: t.name || '', intro: '', cover: /^https:\/\//.test(t.data.photo || '') ? t.data.photo : '', days: Math.max(1, n), price: 0, spots,
      pick: false, q: '', busy: false, coverBusy: false, tipFor: null } });
  },
  // The copy buyers get: each stop's spot as it is now, and the categories they use.
  sellCopy(t) {
    const cats = this.tripCatMap(t), used = {};
    const spots = t.data.stops.map(st => { const p = this.stopPlace(st) || {}; if (!isFinite(+p.lat) || !isFinite(+p.lng)) return null; used[p.cat] = 1;
      return { id: st.id, name: p.name, cat: p.cat, area: p.area || '', lat: +p.lat, lng: +p.lng, city: cityAt([+p.lat, +p.lng]) || 'else', price: p.price || 0,
        address: p.address || '', url: p.url || '', note: p.note || '', ...(p.gid ? { gid: p.gid } : {}), ...((p.order || []).length ? { order: p.order.slice(0, 6) } : {}),
        ...(/^https:\/\//.test(p.photo || '') ? { photo: p.photo } : {}) }; }).filter(Boolean);
    return { spots, cats: Object.keys(used).map(id => cats[id]).filter(Boolean).map(c => ({ id: c.id, name: c.name, color: c.color, emoji: emo(c) })) };
  },
  async sellSave(live) {
    const s = this.state, t = s.trips.find(x => x.id === s.sellFor), d = s.sellDraft || {}, c = NYCSync.client && NYCSync.client(); if (!t || !c) return;
    const cents = Math.round(parseFloat(String(d.price).replace(/[^\d.]/g, '')) * 100);
    const title = String(d.title || '').trim().slice(0, 80);
    if (!title) return this.setState({ sellMsg: 'Give the List a Title Buyers Will See.' });
    if (!(cents >= 199 && cents <= 9900)) return this.setState({ sellMsg: 'Pick a Price Between $1.99 and $99.' });
    const copy = this.sellCopy(t);
    if (live && copy.spots.length < 3) return this.setState({ sellMsg: 'Add at Least 3 Spots Before You Sell the List.' });
    if (live && !(s.sellCreator && s.sellCreator.ready)) return this.setState({ sellMsg: 'Set Up Payouts First, So the Money Has Somewhere to Go.' });
    const row = { trip_id: t.id, title, pitch: String(d.pitch || '').trim().slice(0, 400), price_cents: cents, preview_n: Math.max(0, Math.min(10, d.preview | 0)),
      owner_name: (NYCLists.myName() || '').slice(0, 60), cover: /^https:\/\//.test(t.data.photo || '') ? t.data.photo : '', data: copy, live: !!live };
    this.setState({ sellBusy: true, sellMsg: '' });
    let res;
    if (s.sellRow) res = await c.from('nyc_paid_lists').update(row).eq('id', s.sellRow.id).select().single().then(x => x, e => ({ error: e }));
    else { res = { error: 1 }; for (let i = 0; i < 3 && res.error; i++) res = await c.from('nyc_paid_lists').insert({ ...row, slug: sellSlug(title) }).select().single().then(x => x, e => ({ error: e })); }
    if (res.error || !res.data) return this.setState({ sellBusy: false, sellMsg: /does not exist|42P01/.test(String(res.error && res.error.message)) ? 'Paid Lists Need Their One-Time Database Setup (supabase/paid-lists.sql).' : 'Couldn’t Save That. Try Again?' });
    this.setState({ sellBusy: false, sellRow: res.data });
    this.toast(live ? (s.sellRow && s.sellRow.live ? 'Buyers Have the Latest Version.' : 'Your List Is for Sale!') : 'Saved. It’s Not for Sale Right Now.');
  },
  async sellPayouts() {
    this.setState({ sellBusy: true, sellMsg: '' });
    const j = await this.sellApi(this.state.sellCreator && this.state.sellCreator.ready ? 'dashboard' : 'onboard');
    this.setState({ sellBusy: false, sellMsg: j.url ? '' : (j.error || 'Payouts Didn’t Open. Try Again?') });
    if (j.url) window.open(j.url, '_blank');
  },
  sellLink(row) { return SITE() + '/l/' + row.slug; },
  async sellShare(row) { const url = this.sellLink(row), text = '“' + row.title + '”, My List on Spotted In';
    if (navigator.share) { try { await navigator.share({ title: row.title, text, url }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(url); this.toast('Link Copied.'); } catch (e) {} },

  async boughtLoad() {
    const c = NYCSync.client && NYCSync.client(); if (!c || this.state.auth !== 'signedIn') return;
    const { data, error } = await c.rpc('nyc_bought_lists').then(x => x, e => ({ error: e }));
    if (!error && Array.isArray(data)) this.setState({ bought: data });
  },

  sellVals() {
    const s = this.state, signedIn = s.auth === 'signedIn';
    // Bought lists load with the Lists tab.
    if (signedIn && s.tab === 'lists' && !this._boughtAt) { this._boughtAt = 1; setTimeout(() => this.boughtLoad(), 400); }
    // In the apps, Sell This List shows only for approved creators, so know whether you are one when Lists opens.
    if (NATIVE && signedIn && s.tab === 'lists' && !s.guideMe && !this._gmAt && this.guidesLoad) { this._gmAt = 1; setTimeout(() => this.guidesLoad(), 600); }
    if (!signedIn && this._boughtAt) { this._boughtAt = 0; if ((s.bought || []).length) setTimeout(() => this.setState({ bought: [], boughtOpen: null }), 0); }
    // Coming back from Stripe's payouts page: /app?creator=done
    if (!this._sellRet) { this._sellRet = 1; try { const q = new URLSearchParams(location.search); if (q.get('creator')) { q.delete('creator'); history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '')); setTimeout(() => this.toast('Payouts Are Being Set Up. Open Sell This List to Check.'), 1500); } } catch (e) {} }

    let sell = null; const t = s.sellFor ? s.trips.find(x => x.id === s.sellFor) : null;
    if (t) { const d = s.sellDraft || {}, row = s.sellRow, cr = s.sellCreator, cents = Math.round(parseFloat(String(d.price).replace(/[^\d.]/g, '')) * 100) || 0;
      const bps = cr ? cr.fee : 500, live = !!(row && row.live), n = t.data.stops.length;
      sell = { name: t.name, title: d.title || '', pitch: d.pitch || '', price: d.price || '', preview: d.preview | 0, spots: n, busy: !!s.sellBusy, msg: s.sellMsg || '',
        onTitle: e => this.setState({ sellDraft: { ...d, title: e.target.value } }), onPitch: e => this.setState({ sellDraft: { ...d, pitch: e.target.value } }),
        onPrice: e => this.setState({ sellDraft: { ...d, price: e.target.value } }),
        less: () => this.setState({ sellDraft: { ...d, preview: Math.max(0, (d.preview | 0) - 1) } }), more: () => this.setState({ sellDraft: { ...d, preview: Math.min(10, Math.min(n, (d.preview | 0) + 1)) } }),
        feeLine: cents >= 199 ? 'You Get About ' + sellMoney(sellKeep(cents, bps), 'usd') + ' A Sale' : 'Prices Run from $1.99 to $99',
        feeSub: 'Spotted In Keeps ' + (bps / 100) + '%' + (cr && cr.plus ? ' (Your Plus Rate)' : ', or 2% with Plus') + '. Stripe’s Card Fee Is About 2.9% + 30¢.',
        loading: !cr, ready: !!(cr && cr.ready), setup: !!(cr && cr.setup), off: !!(cr && cr.off),
        payoutLabel: cr && cr.ready ? 'Payouts On · Open Stripe' : cr && cr.setup ? 'Finish Setting Up Payouts' : 'Set Up Payouts',
        payoutSub: cr && cr.ready ? (cr.sales ? cr.sales + (cr.sales === 1 ? ' Sale · ' : ' Sales · ') + sellMoney(cr.earned || 0, 'usd') + ' Earned' : 'Stripe Pays You Every Week.') : 'Stripe Checks Who You Are and Where to Send the Money. About 5 Minutes.',
        payouts: () => this.sellPayouts(),
        live, published: !!row, sales: row ? row.sales : 0, link: row ? this.sellLink(row) : '', share: () => row && this.sellShare(row),
        publishLabel: s.sellBusy ? 'Saving…' : live ? 'Update Buyers' : 'Put It Up for Sale', publish: () => this.sellSave(true),
        pause: () => this.sellSave(false), canPause: live,
        close: () => this.setState({ sellFor: null, sellMsg: '' }) };
    }

    const bought = (s.bought || []).map(b => ({ key: b.id, title: b.title, by: b.owner_name || 'A creator', n: (b.spots || []).length, img: b.cover || null, onClick: () => this.setState({ boughtOpen: b.id }) }));
    let boughtSheet = null; const b = s.boughtOpen ? (s.bought || []).find(x => x.id === s.boughtOpen) : null;
    if (b) { const cats = {}; (b.cats || []).forEach(c => cats[c.id] = c);
      const rows = (b.spots || []).map(p => { const c = cats[p.cat] || { name: 'Spot', color: '#888', emoji: '📍' }, have = this.onMyMap(p);
        return { key: p.id || p.name, name: p.name, sub: [c.name, p.area].filter(Boolean).join(' · '), dish: (p.order || [])[0] || p.note || '', catBg: c.color, emoji: emo(c), have,
          add: () => { if (!have) this.saveToMyMap(p, cats); }, dirs: () => this.openMaps({ title: 'Open ' + p.name + ' In', ...mapsPlace(p) }) }; });
      const left = (b.spots || []).filter(p => !this.onMyMap(p));
      boughtSheet = { title: b.title, by: b.owner_name || 'A creator', pitch: b.pitch || '', rows, leftN: left.length,
        addAll: () => { left.forEach(p => this.saveToMyMap(p, cats)); }, page: () => window.open(SITE() + '/l/' + b.slug, '_blank'),
        close: () => this.setState({ boughtOpen: null }) };
    }
    // In the iPhone and Android apps, paid content goes through in-app purchase, so approved creators sell a list as a
    // Creator Guide: Sell This List opens Make A Guide filled in from the list. Others don't see the card in the apps.
    // On the web it's the Stripe sale above. Lists bought on the web still show in the app.
    const me = s.guideMe, appSell = !!(me && me.approved);
    return { sell, sellFrom: NATIVE ? (appSell ? id => () => this.sellAsGuide(id) : null) : id => () => this.sellOpen(id), boughtCards: bought, boughtSheet };
  }
});

// "Sell This List" card at the end of the owner's Share sheet.
function SellCard(v, open) {
  return html`
    <button onClick=${open} style=${S('display:flex;align-items:center;gap:12px;text-align:left;padding:14px;border-radius:20px;border:0;background:linear-gradient(135deg,#1B3DB8,#4A2FB0);color:#fff;cursor:pointer;box-shadow:0 8px 20px rgba(27,61,184,.25)')}>
      <span style=${S('width:40px;height:40px;flex:none;border-radius:14px;background:#FFC425;color:#10183F;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:20px')}>$</span>
      <span style=${S('flex:1;display:flex;flex-direction:column;gap:2px')}><span style=${S('font-weight:900;font-style:italic;font-size:17px')}>Sell This List</span><span style=${S('font-size:12px;font-weight:600;color:#DDE3FF')}>${NATIVE ? 'Make It a Guide People Can Buy in the App.' : 'Set Your Price. Anyone Can Buy It from Its Own Page.'}</span></span>
    </button>`;
}

function SellSheet(v) {
  const x = v.sell;
  const inp = S('height:50px;border-radius:16px;border:1.5px solid rgba(16,24,63,.14);background:#fff;padding:0 14px;font-family:inherit;font-size:16px;font-weight:600;color:#10183F;outline:none');
  const step = S('width:42px;height:42px;border-radius:14px;border:1.5px solid rgba(16,24,63,.14);background:#fff;color:#10183F;font-weight:900;font-size:20px;cursor:pointer');
  const lab = t => html`<span style=${S('font-weight:800;font-size:15px')}>${t}</span>`;
  return Sheet('Sell “' + x.name + '”', x.close, html`
    ${x.published && html`
    <div style=${S('background:#fff;border-radius:20px;padding:14px;display:flex;flex-direction:column;gap:8px')}>
      <div style=${S('display:flex;align-items:center;justify-content:space-between;gap:8px')}>
        <span style=${S(`height:26px;padding:0 10px;border-radius:999px;font-size:12px;font-weight:800;display:flex;align-items:center;background:${x.live ? 'rgba(31,157,107,.14)' : 'rgba(16,24,63,.07)'};color:${x.live ? '#167A53' : '#4A5275'}`)}>${x.live ? '● for Sale' : 'Not for Sale'}</span>
        <span style=${S(`${MONO};font-size:10.5px;font-weight:700;letter-spacing:1px;color:#4A5275`)}>${x.sales} ${x.sales === 1 ? 'SALE' : 'SALES'}</span>
      </div>
      ${x.live && html`<div style=${S('font-size:13px;font-weight:700;color:#1B3DB8;word-break:break-all;user-select:all;-webkit-user-select:all')}>${x.link}</div>
      <button onClick=${x.share} style=${S(`${PEN};border:0;background:#FF6B1A;color:#fff;font-size:14px`)}>Share the List’s Page</button>`}
    </div>`}
    <div style=${S('display:flex;flex-direction:column;gap:8px')}>${lab('Title')}<input value=${x.title} onInput=${x.onTitle} maxlength="80" placeholder="E.g. 20 Bakeries Worth the Trip" style=${inp}/></div>
    <div style=${S('display:flex;flex-direction:column;gap:8px')}>${lab('Why It’s Worth It')}
      <textarea value=${x.pitch} onInput=${x.onPitch} maxlength="400" rows="3" placeholder="What Makes This List Yours? Who Is It For?" style=${S('border-radius:16px;border:1.5px solid rgba(16,24,63,.14);background:#fff;padding:12px 14px;font-family:inherit;font-size:15px;font-weight:600;color:#10183F;outline:none;resize:none')}></textarea></div>
    <div style=${S('display:flex;flex-direction:column;gap:8px')}>${lab('Price (USD)')}
      <input value=${x.price} onInput=${x.onPrice} inputmode="decimal" placeholder="4.99" style=${inp}/>
      <div style=${S('font-weight:900;font-style:italic;font-size:17px;color:#1B3DB8')}>${x.feeLine}</div>
      <div style=${S('font-size:12px;font-weight:600;color:#4A5275;line-height:1.4')}>${x.feeSub}</div></div>
    <div style=${S('display:flex;flex-direction:column;gap:8px')}>${lab('Free Preview')}
      <div style=${S('display:flex;align-items:center;gap:12px')}>
        <button onClick=${x.less} aria-label="Fewer Preview Spots" style=${step}>−</button>
        <span style=${S('min-width:110px;text-align:center;font-weight:900;font-style:italic;font-size:19px;color:#1B3DB8')}>${x.preview ? x.preview + (x.preview === 1 ? ' Spot' : ' Spots') : 'None'}</span>
        <button onClick=${x.more} aria-label="More Preview Spots" style=${step}>+</button>
      </div>
      <div style=${S('font-size:12px;font-weight:600;color:#4A5275')}>Anyone Can See These Before Buying. The Other ${Math.max(0, x.spots - x.preview)} Show as Blurred Pins.</div></div>
    <div style=${S('background:#fff;border-radius:20px;padding:14px;display:flex;flex-direction:column;gap:8px')}>
      ${lab('Payouts')}
      <div style=${S('font-size:12.5px;font-weight:600;color:#4A5275;line-height:1.4')}>${x.loading ? 'Checking…' : x.off ? 'Paid Lists Are Almost Here.' : x.payoutSub}</div>
      ${!x.loading && !x.off && html`<button onClick=${x.payouts} disabled=${x.busy} style=${S(`${PEN};border:${x.ready ? '1.5px solid rgba(16,24,63,.14)' : '0'};background:${x.ready ? '#fff' : '#10183F'};color:${x.ready ? '#10183F' : '#fff'};font-size:14px`)}>${x.payoutLabel}</button>`}
    </div>
    ${x.msg && html`<div role="alert" style=${S('font-size:13px;font-weight:800;color:#E8242C')}>${x.msg}</div>`}
    <button onClick=${x.publish} disabled=${x.busy} style=${S('flex:none;height:52px;border-radius:999px;border:0;background:#FF6B1A;color:#fff;font-weight:900;font-style:italic;font-size:19px;cursor:pointer;box-shadow:0 8px 22px rgba(255,107,26,.3)')}>${x.publishLabel}</button>
    ${x.canPause && html`<button onClick=${x.pause} disabled=${x.busy} style=${S('align-self:center;border:0;background:none;color:#E8242C;font-weight:800;font-size:13px;cursor:pointer;padding:4px')}>Stop Selling It</button>`}
    <div style=${S('font-size:11.5px;font-weight:600;color:#4A5275;line-height:1.4;text-align:center')}>Buyers Get the Spots, What to Order and Your Notes. Never Your Days, Votes or Friends’ Notes. Changes Reach Buyers When You Tap Update Buyers.</div>`, 'Close', 1080);
}

// "Lists You Bought" on the Lists tab.
function BoughtSection(v) {
  if (!v.boughtCards || !v.boughtCards.length) return null;
  return html`
    <div style=${S('display:flex;flex-direction:column;gap:8px;margin-top:10px')}>
      <div style=${S(`${MONO};font-size:10.5px;font-weight:700;letter-spacing:1.2px;color:#4A5275;padding:0 4px`)}>LISTS YOU BOUGHT</div>
      ${v.boughtCards.map(b => html`
      <button key=${b.key} onClick=${b.onClick} class="press" style=${S('display:flex;align-items:center;gap:12px;text-align:left;padding:10px;border-radius:20px;border:0;background:#fff;color:#10183F;cursor:pointer;box-shadow:0 8px 20px rgba(16,24,63,.1)')}>
        <span style=${S('position:relative;overflow:hidden;width:56px;height:56px;flex:none;border-radius:16px;background:linear-gradient(135deg,#1B3DB8,#4A2FB0);color:#FFC425;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:22px')}>★${b.img && Photo(b.img)}</span>
        <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:2px')}>
          <span style=${S('font-weight:900;font-style:italic;font-size:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${b.title}</span>
          <span style=${S('font-size:12px;font-weight:600;color:#4A5275')}>By ${b.by} · ${b.n} ${b.n === 1 ? 'Spot' : 'Spots'}</span>
        </span>
        <span style=${S('height:24px;padding:0 9px;border-radius:999px;background:#FFC425;font-size:11px;font-weight:800;display:flex;align-items:center')}>Bought</span>
      </button>`)}
    </div>`;
}

function BoughtSheet(v) {
  const b = v.boughtSheet;
  return Sheet(b.title, b.close, html`
    <div style=${S('font-size:13px;font-weight:700;color:#4A5275')}>A List by ${b.by}</div>
    ${b.pitch && html`<div style=${S('font-size:14.5px;font-weight:600;line-height:1.45')}>${b.pitch}</div>`}
    ${b.leftN > 0 && html`<button onClick=${b.addAll} style=${S(`${PEN};border:0;background:#FF6B1A;color:#fff;font-size:14px`)}>${b.leftN === 1 ? (b.rows.length === 1 ? 'Add It' : 'Add the Last One') : b.leftN === b.rows.length ? 'Add All ' + b.leftN : 'Add the Other ' + b.leftN} to My Map</button>`}
    <div style=${S('display:flex;flex-direction:column;gap:8px')}>
      ${b.rows.map(r => html`
      <div key=${r.key} style=${S('display:flex;align-items:center;gap:12px;background:#fff;border-radius:18px;padding:10px 12px')}>
        <span style=${S(`width:36px;height:36px;border-radius:12px;background:${r.catBg};flex:none;display:flex;align-items:center;justify-content:center`)}>${CatIcon(r.emoji, 17, r.catBg === '#FFC425' ? '#10183F' : '#fff')}</span>
        <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:2px')}>
          <span style=${S('font-weight:800;font-size:15px')}>${r.name}</span>
          <span style=${S('font-size:12px;font-weight:600;color:#4A5275')}>${r.sub}</span>
          ${r.dish && html`<span style=${S('font-size:12px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>⭐ ${r.dish}</span>`}
        </span>
        <button onClick=${r.add} disabled=${r.have} style=${S(`height:32px;padding:0 12px;border-radius:999px;border:0;font-weight:800;font-size:12px;cursor:pointer;background:${r.have ? 'rgba(31,157,107,.14)' : '#10183F'};color:${r.have ? '#167A53' : '#fff'}`)}>${r.have ? '✓ on Map' : 'Add'}</button>
      </div>`)}
    </div>
    <button onClick=${b.page} style=${S(`${PEN};border:1.5px solid rgba(16,24,63,.14);background:#fff;color:#10183F;font-size:14px`)}>See the List’s Page</button>`, 'Done', 1080);
}
