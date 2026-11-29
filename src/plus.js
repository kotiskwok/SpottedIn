// Spotted In Plus: the paid tier. Free accounts get PLUS_FREE_AI AI reads a month (10) and can own 3 lists;
// Plus removes both limits. The server decides (api/_plus.js): /api/account { action: 'plus' } says who has Plus, this
// month's AI reads and whether the limits are on (PLUS_ENFORCE). AI endpoints answer 402 { plus: 'ai' } when the month's
// reads are used up, and the app opens the paywall.
//
// Buying: the iPhone app uses Apple in-app purchases and the Android app Google Play Billing, both through RevenueCat
// (@revenuecat/purchases-capacitor, public keys NYC_CONFIG.revenueCatIos and NYC_CONFIG.revenueCatAndroid). The website opens RevenueCat's Web Purchase Link (PLUS_WEB_LINK in Vercel). Both use the
// Supabase user id as the RevenueCat app user id and the entitlement "plus", so one purchase counts everywhere.
// Loaded after lists.js and before view.js: mixes its methods into Component and wraps a few Lists-tab ones.
"use strict";
const PLUS_COPY = {
  // Shown on the website, where the checkout page has the real prices; the apps show the App Store's or Google Play's.
  yearly: '$29.99', monthly: '$3.99', yearlyPerMonth: '$2.50', trialDays: 7,
  why: { ai: 'You’ve used your free AI reads for this month.', lists: 'Free accounts can make 3 lists.', fair: 'That’s our fair-use limit for this month.\nIt resets on the 1st.' }
};
const NYCPlus = (() => {
  let P = null;
  if (NATIVE && window.Capacitor) { try { P = (Capacitor.Plugins && Capacitor.Plugins.Purchases) || null; } catch (e) {} }
  let configured = null;
  const android = !!(NATIVE && window.Capacitor && Capacitor.getPlatform && Capacitor.getPlatform() === 'android');
  const key = () => (window.NYC_CONFIG && (android ? NYC_CONFIG.revenueCatAndroid : NYC_CONFIG.revenueCatIos)) || '';
  async function ready(uid) {
    if (!P || !key() || !uid) return false;
    try {
      if (!configured) { await P.configure({ apiKey: key(), appUserID: uid }); configured = uid; }
      else if (configured !== uid) { await P.logIn({ appUserID: uid }); configured = uid; }
      return true;
    } catch (e) { return false; }
  }
  const active = info => !!(info && info.entitlements && info.entitlements.active && info.entitlements.active.plus);
  return {
    native: !!P,
    android,
    // Which store's words to use: "App Store" / "Apple ID" on iPhone, "Google Play" / "Google account" on Android.
    store: android ? { name: 'Google Play', account: 'Google account', cancel: 'Google Play → Profile → Payments & subscriptions → Subscriptions' }
      : { name: 'the App Store', account: 'Apple ID', cancel: 'Settings → Apple ID → Subscriptions' },
    ready,
    // The store's packages (App Store or Google Play): { yearly, monthly } with localized prices, or null when nothing is set up yet.
    async offer(uid) {
      if (!(await ready(uid))) return null;
      try {
        const o = await P.getOfferings(), cur = o && o.current; if (!cur) return null;
        const pk = cur.availablePackages || [];
        const pick = t => pk.find(x => x.packageType === t) || null;
        const y = cur.annual || pick('ANNUAL'), m = cur.monthly || pick('MONTHLY');
        if (!y && !m) return null;
        return { yearly: y, monthly: m };
      } catch (e) { return null; }
    },
    async buy(uid, pkg) {
      if (!(await ready(uid))) throw new Error('setup');
      const r = await P.purchasePackage({ aPackage: pkg });
      return active(r && r.customerInfo);
    },
    async restore(uid) {
      if (!(await ready(uid))) throw new Error('setup');
      const r = await P.restorePurchases();
      return active(r && r.customerInfo);
    },
    async signOut() { if (P && configured) { try { await P.logOut(); } catch (e) {} configured = null; } }
  };
})();
window.NYCPlus = NYCPlus;
// spottedinapp.com/?ref=CODE (a friend's invite link): kept until the person is signed in, then used once.
try { const r = new URLSearchParams(location.search).get('ref'); if (r && /^[A-Za-z0-9]{4,20}$/.test(r)) localStorage.setItem('nycList.ref', r.toUpperCase()); } catch (e) {}

Object.assign(Component.prototype, {
  // Plus status from the server. fresh skips the server's 5-minute memory (right after buying).
  async plusLoad(fresh) {
    const token = window.NYCSync && NYCSync.getToken ? await NYCSync.getToken() : null; if (!token) return;
    try {
      const r = await fetch(API('/api/account'), { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + token },
        body: JSON.stringify({ action: 'plus', fresh: !!fresh }) });
      if (r.ok) this.setState({ plus: await r.json() });
    } catch (e) {}
  },
  plusOn() { const p = this.state.plus; return !!(p && p.plus); },
  // Over the free list limit? Only once the limits are switched on (PLUS_ENFORCE) and only for lists you own.
  plusListBlocked() {
    const p = this.state.plus; if (!p || p.plus || !p.enforce || !p.lists) return false;
    const me = window.NYCLists && NYCLists.uid && NYCLists.uid(); if (!me) return false;
    return (this.state.trips || []).filter(t => t.owner === me).length >= p.lists;
  },
  // A server answer with { plus: 'ai' } means the month's AI reads are used up.
  plusHit(j) { if (j && j.plus) { this.plusLoad(); this.plusOpenFor(this.plusOn() ? 'fair' : j.plus); } },
  async plusOpenFor(why) {
    this.setState({ plusOpen: true, plusWhy: why || '', plusMsg: '', plusBusy: '', acctOpen: false, newTripOpen: false });
    if (!this.state.plus) this.plusLoad();
    if (NYCPlus.native && !this.state.plusOffer) { const o = await NYCPlus.offer(NYCLists.uid()); this.setState({ plusOffer: o || false }); }
  },
  async plusBuy(which) {
    const s = this.state; if (s.plusBusy) return;
    const uid = window.NYCLists && NYCLists.uid && NYCLists.uid();
    if (!uid) { this.setState({ plusMsg: 'Sign in first, then get Plus.' }); return; }
    if (NYCPlus.native) {
      const pkg = s.plusOffer && s.plusOffer[which]; if (!pkg) { this.setState({ plusMsg: 'Plus isn’t ready in ' + NYCPlus.store.name + ' yet.\nCheck back soon.' }); return; }
      this.setState({ plusBusy: which, plusMsg: '' });
      try {
        const ok = await NYCPlus.buy(uid, pkg);
        await this.plusLoad(true);
        this.setState({ plusBusy: '' });
        if (ok) { this.setState({ plusOpen: false }); this.toast('Welcome To Plus!!'); }
      } catch (e) {
        const cancelled = e && (e.userCancelled || /cancel/i.test(String(e.message || e.code || '')));
        this.setState({ plusBusy: '', plusMsg: cancelled ? '' : 'That didn’t go through.\nYou weren’t charged. Try again?' });
      }
      return;
    }
    const web = s.plus && s.plus.web;
    if (!web) { this.setState({ plusMsg: 'Plus is almost here.\nCheck back soon.' }); return; }
    window.open(web.replace(/\/+$/, '') + '/' + encodeURIComponent(uid), '_blank', 'noopener');
    this.setState({ plusPaying: true });
  },
  async plusRestore() {
    if (this.state.plusBusy) return;
    const uid = NYCLists.uid(); this.setState({ plusBusy: 'restore', plusMsg: '' });
    let ok = false; try { ok = await NYCPlus.restore(uid); } catch (e) {}
    await this.plusLoad(true);
    this.setState({ plusBusy: '', plusMsg: ok || this.plusOn() ? '' : 'No Plus purchase found on this ' + NYCPlus.store.account + '.' });
    if (ok || this.plusOn()) { this.setState({ plusOpen: false }); this.toast('Plus Restored. Welcome back!'); }
  },
  async plusCheckPaid() {
    this.setState({ plusBusy: 'check', plusMsg: '' });
    await this.plusLoad(true);
    const on = this.plusOn(); this.setState({ plusBusy: '', plusPaying: !on, plusMsg: on ? '' : 'Don’t see it yet.\nGive it a minute and check again.' });
    if (on) { this.setState({ plusOpen: false }); this.toast('Welcome To Plus!!'); }
  },
  // Your invite code (supabase/referrals.sql), made the first time it's asked for.
  async plusRefCode() {
    if (this._refAsk) return; this._refAsk = true;
    const c = window.NYCSync && NYCSync.client && NYCSync.client(); if (!c) { this._refAsk = false; return; }
    try { const { data, error } = await c.rpc('nyc_ref_code'); if (!error && data) this.setState({ refCode: data }); else this._refAsk = false; } catch (e) { this._refAsk = false; }
  },
  plusInvite() {
    const code = this.state.refCode; if (!code) return;
    const url = SITE() + '/?ref=' + code, text = 'Come save spots with me on Spotted In!\nUse my code ' + code + ' and we both get 3 extra AI reads.';
    if (navigator.share) navigator.share({ title: 'Spotted In', text, url }).catch(() => {});
    else { try { navigator.clipboard.writeText(text + '\n' + url); this.toast('Invite link copied. Go send it!'); } catch (e) {} }
  },
  // One box for a Plus code (from Kotis) or a friend's invite code. auto = from an invite link, after signing in.
  async plusRedeem(raw, auto) {
    const code = String(raw || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
    if (code.length < 4) { if (!auto) this.setState({ codeMsg: 'That code looks too short.' }); return; }
    const c = window.NYCSync && NYCSync.client && NYCSync.client(); if (!c) return;
    if (!auto) this.setState({ codeBusy: true, codeMsg: '' });
    let j = null; try { const { data, error } = await c.rpc('nyc_code_redeem', { c: code }); if (!error) j = data; } catch (e) {}
    if (auto) { try { localStorage.removeItem('nycList.ref'); } catch (e) {} }
    this.setState({ codeBusy: false });
    if (!j) { if (!auto) this.setState({ codeMsg: 'Couldn’t check that code. Check your connection?' }); return; }
    if (j.ok) {
      this.setState({ codeDraft: '', codeMsg: '' }); await this.plusLoad(true);
      if (j.kind === 'plus') { this.toast('Plus Is On Us!! Enjoy.'); }
      else this.toast('You and ' + (j.name || 'your friend') + ' both got 3 extra AI reads!');
      return;
    }
    if (auto) return;
    const why = { code: 'Hmm, that code doesn’t exist.\nCheck the spelling?', gone: 'That code has been used up.', used: 'You’ve already used a code.', old: 'Invite codes are for new accounts.', self: 'Nice try!\nThat’s your own code.' };
    this.setState({ codeMsg: why[j.why] || why.code });
  },
  plusVals() {
    const s = this.state, p = s.plus || null, signedIn = s.auth === 'signedIn';
    // Load (or reload) Plus status when someone signs in, and forget it when they sign out.
    const uid = signedIn && window.NYCLists && NYCLists.uid ? NYCLists.uid() : null;
    if (uid !== this._plusUid) {
      this._plusUid = uid;
      if (uid) setTimeout(() => { this.plusLoad(); NYCPlus.ready(uid);
        let r = null; try { r = localStorage.getItem('nycList.ref'); } catch (e) {} if (r) this.plusRedeem(r, true); }, 1200);
      else { NYCPlus.signOut(); this._refAsk = false; if (p || s.refCode) setTimeout(() => this.setState({ plus: null, plusOffer: null, plusOpen: false, refCode: null }), 0); }
    }
    const on = !!(p && p.plus);
    const meter = p && !on ? Math.min(p.used || 0, p.limit || 0) + ' of ' + (p.limit || 0) + ' free AI reads used this month' + (p.bonus ? ' (' + p.bonus + ' from invites)' : '') : '';
    if (s.plusOpen && signedIn && !s.refCode) this.plusRefCode();
    const offer = s.plusOffer || null;
    const price = (pkg, fb) => (pkg && pkg.product && pkg.product.priceString) || fb;
    const trial = pkg => { const ip = pkg && pkg.product && pkg.product.introPrice; return ip && Number(ip.price) === 0 ? (ip.periodNumberOfUnits || 1) * (ip.periodUnit === 'WEEK' ? 7 : ip.periodUnit === 'MONTH' ? 30 : 1) : 0; };
    const tDays = NYCPlus.native ? trial(offer && offer.yearly) : PLUS_COPY.trialDays;
    const plans = [
      { key: 'yearly', title: 'Yearly', price: price(offer && offer.yearly, PLUS_COPY.yearly) + ' / Year', note: tDays ? tDays + ' Days Free, Then ' + price(offer && offer.yearly, PLUS_COPY.yearly) + ' A Year' : 'Best Value', badge: 'Save 37%' },
      { key: 'monthly', title: 'Monthly', price: price(offer && offer.monthly, PLUS_COPY.monthly) + ' / Month', note: 'Cancel Anytime', badge: '' }
    ].filter(x => !NYCPlus.native || (offer && offer[x.key]));
    const sel = plans.some(x => x.key === s.plusPick) ? s.plusPick : (plans[0] && plans[0].key);
    return {
      plusAcct: signedIn ? { on, sub: on ? (p.trial ? 'Free trial · Unlimited AI reads and lists' : 'Unlimited AI reads and lists') : (meter || 'Unlimited AI reads and lists'),
        open: () => this.plusOpenFor('') } : null,
      plusSheet: s.plusOpen && signedIn ? {
        on, why: on ? (s.plusWhy === 'fair' ? PLUS_COPY.why.fair : '') : (PLUS_COPY.why[s.plusWhy] || ''), meter,
        gift: on && !!p.comp,
        invite: { code: s.refCode || '', share: () => this.plusInvite(), invited: (p && p.invited) || 0 },
        redeem: { draft: s.codeDraft || '', onInput: e => this.setState({ codeDraft: e.target.value.toUpperCase(), codeMsg: '' }), go: e => { e && e.preventDefault && e.preventDefault(); this.plusRedeem(s.codeDraft); }, busy: !!s.codeBusy, msg: s.codeMsg || '' },
        until: on && p.until ? new Date(p.until).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : '', renews: on ? p.renews !== false : false,
        manage: on ? (p.store === 'app_store' || p.store === 'mac_app_store' ? 'https://apps.apple.com/account/subscriptions'
          : p.store === 'play_store' ? 'https://play.google.com/store/account/subscriptions?package=com.kotiskwok.nyclist' : p.manage || '') : '',
        native: NYCPlus.native, loadingOffer: NYCPlus.native && s.plusOffer === undefined,
        soon: NYCPlus.native ? s.plusOffer === false : !(p && p.web),
        plans: plans.map(x => ({ ...x, on: x.key === sel, pick: () => this.setState({ plusPick: x.key }) })),
        btn: s.plusBusy === 'yearly' || s.plusBusy === 'monthly' ? 'One Sec…' : !NYCPlus.native ? 'Continue To Checkout' : sel === 'yearly' && tDays ? 'Start My Free ' + (tDays === 7 ? 'Week' : tDays + ' Days') : 'Get Plus',
        buy: () => this.plusBuy(sel), restore: NYCPlus.native ? () => this.plusRestore() : null, restoring: s.plusBusy === 'restore',
        paying: !!s.plusPaying && !NYCPlus.native, checkPaid: () => this.plusCheckPaid(), checking: s.plusBusy === 'check',
        msg: s.plusMsg || '',
        fine: NYCPlus.native ? 'Plus renews automatically until you cancel.\nCancel anytime in ' + NYCPlus.store.cancel + (NYCPlus.android ? '.' : ', at least 24 hours before it renews.')
          : 'Plus renews automatically until you cancel.\nCancel anytime from the link in your receipt email.',
        terms: SITE() + '/terms.html', privacy: SITE() + '/privacy.html',
        close: () => this.setState({ plusOpen: false, plusMsg: '', plusPaying: false }) } : null
    };
  }
});

// Lists you own count toward the free limit: "+ New" opens the paywall instead of the new-list sheet once you have 3.
(() => {
  const P = Component.prototype, lv = P.listVals, ct = P.createTrip;
  P.listVals = function () {
    const o = lv.apply(this, arguments);
    if (o && o.openNewTrip) { const f = o.openNewTrip; o.openNewTrip = () => this.plusListBlocked() ? this.plusOpenFor('lists') : f(); }
    return o;
  };
  P.createTrip = function () { if (this.plusListBlocked()) { this.plusOpenFor('lists'); return; } return ct.apply(this, arguments); };
})();

// The paywall sheet (design: the app's glass sheet, campaign blue and orange).
function PlusSheet(v) {
  const x = v.plusSheet; if (!x) return null;
  const perk = (icon, col, title, sub) => html`
    <div style=${S('display:flex;align-items:center;gap:12px')}>
      <span style=${S(`width:38px;height:38px;flex:none;border-radius:50%;background:${tintOf(col)};color:${inkOf(col)};display:flex;align-items:center;justify-content:center`)}>${Ico(icon, 19, 'currentColor', 2.2)}</span>
      <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:2px')}>
        <span style=${S('font-size:15px;font-weight:800')}>${title}</span>
        <span style=${S('font-size:12px;font-weight:600;color:#6A7090')}>${sub}</span>
      </span>
    </div>`;
  const small = 'font-size:11.5px;line-height:1.45;font-weight:600;color:#6A7090;text-align:center';
  return html`
  <div role="dialog" aria-modal="true" aria-label="Spotted In Plus" onClick=${x.close} style=${S('position:absolute;inset:0;z-index:1080;background:rgba(16,24,63,.3);display:flex;flex-direction:column;justify-content:flex-end')}>
    <div class="lg" onClick=${e => e.stopPropagation()} style=${S(`max-height:92%;${GL2};border-bottom:0;border-radius:34px 34px 0 0;display:flex;flex-direction:column;padding-top:10px`)}>
      ${Grab()}
      <div class="noscroll" style=${S(`flex:1;min-height:0;overflow-y:auto;padding:12px 18px ${B(28)};display:flex;flex-direction:column;gap:14px`)}>
        <div style=${S('display:flex;align-items:flex-start;justify-content:space-between;gap:10px')}>
          <div style=${S('display:flex;flex-direction:column;gap:6px')}>
            <span style=${S('align-self:flex-start;height:24px;padding:0 10px;border-radius:999px;background:#FFC425;color:#10183F;font-size:11px;font-weight:900;letter-spacing:.06em;display:flex;align-items:center')}>PLUS</span>
            <div style=${S('font-weight:900;font-stretch:100%;font-style:italic;font-size:28px;line-height:1.02;color:#1B3DB8')}>${x.on ? 'You’re On Plus' : 'Spotted In '}<span style=${S('font-weight:300')}>${x.on ? '' : 'Plus'}</span></div>
          </div>
          <button onClick=${x.close} style=${S('flex:none;height:38px;padding:0 16px;border-radius:999px;border:0;background:#10183F;color:#fff;font-weight:800;font-size:14px;cursor:pointer')}>${x.on ? 'Done' : 'Not Now'}</button>
        </div>
        ${x.why && html`<div style=${S('font-size:14px;line-height:1.4;font-weight:700;color:#10183F')}>${Lines(x.why)}</div>`}
        <div style=${S(`${ROW};border-radius:22px;padding:16px;display:flex;flex-direction:column;gap:14px`)}>
          ${perk('M12 3l1.9 4.6L18.5 9.5l-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9z M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z', '#7A4FD6', 'Unlimited AI Reads', 'Every TikTok, reel and video, read for you.')}
          ${perk('M4 4h7v7H4z M13 4h7v7h-7z M4 13h7v7H4z M13 13h7v7h-7z', '#1B3DB8', 'Unlimited Lists', 'A list for every trip, friend and craving.')}
          ${perk('M12 21s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.6-7 10-7 10z', '#FF6B1A', 'Keeps Spotted In Going', 'Helps pay for the maps, photos and AI.')}
        </div>
        ${x.meter && html`<div style=${S('font-size:12.5px;font-weight:700;color:#4A5275;text-align:center')}>${x.meter}</div>`}
        ${x.on ? html`
          <div style=${S('background:#fff;border-radius:18px;padding:14px;display:flex;flex-direction:column;gap:4px')}>
            <span style=${S('font-size:12px;font-weight:700;color:#4A5275')}>${x.gift ? 'Plus Is On Us' : x.renews ? 'Renews' : 'Ends'}</span>
            <span style=${S('font-weight:800;font-size:15px')}>${x.gift ? (x.until ? 'Until ' + x.until : 'No end date. Enjoy!') : (x.until || 'Active')}</span>
          </div>
          ${x.manage && html`<a href=${x.manage} target="_blank" rel="noopener" style=${S('height:46px;border-radius:999px;background:rgba(16,24,63,.07);color:#10183F;font-weight:800;font-size:14px;display:flex;align-items:center;justify-content:center;text-decoration:none')}>Manage Subscription</a>`}`
        : x.loadingOffer ? html`<div class="ai-busy" style=${S('height:56px;border-radius:18px;background:rgba(16,24,63,.06);display:flex;align-items:center;justify-content:center;font-weight:800;color:#4A5275')}>Getting Prices…</div>`
        : x.soon ? html`<div style=${S('background:#fff;border-radius:18px;padding:16px;text-align:center;font-size:14px;font-weight:700;color:#4A5275')}>${Lines('Plus is almost here.\nCheck back soon.')}</div>`
        : html`
          ${x.native && html`<div role="radiogroup" aria-label="Plan" style=${S('display:flex;flex-direction:column;gap:8px')}>
            ${x.plans.map(pl => html`<button key=${pl.key} role="radio" aria-checked=${pl.on} onClick=${pl.pick} style=${S(`position:relative;min-height:62px;border-radius:18px;padding:10px 16px;display:flex;align-items:center;gap:12px;font-family:inherit;text-align:left;cursor:pointer;color:#10183F;background:#FFFFFF;border:${pl.on ? '2.5px solid #FF6B1A' : '1.5px solid rgba(16,24,63,.12)'}`)}>
              <span style=${S(`width:22px;height:22px;flex:none;border-radius:50%;border:2px solid ${pl.on ? '#FF6B1A' : 'rgba(16,24,63,.25)'};display:flex;align-items:center;justify-content:center`)}>${pl.on && html`<span style=${S('width:11px;height:11px;border-radius:50%;background:#FF6B1A')}></span>`}</span>
              <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:2px')}>
                <span style=${S('font-size:15px;font-weight:900')}>${pl.price}</span>
                <span style=${S('font-size:12px;font-weight:700;color:#6A7090')}>${pl.note}</span>
              </span>
              ${pl.badge && html`<span style=${S('flex:none;height:24px;padding:0 9px;border-radius:999px;background:#1B3DB8;color:#FFFFFF;font-size:11px;font-weight:900;display:flex;align-items:center')}>${pl.badge}</span>`}
            </button>`)}
          </div>`}
          ${!x.native && html`<div style=${S('font-size:13px;font-weight:700;color:#4A5275;text-align:center')}>${PLUS_COPY.yearly} a year (just ${PLUS_COPY.yearlyPerMonth} a month) or ${PLUS_COPY.monthly} a month.</div>`}
          <button onClick=${x.buy} class=${x.btn === 'One Sec…' ? 'ai-busy' : ''} style=${S('height:56px;border-radius:999px;border:0;background:#FF6B1A;color:#FFFFFF;font-family:inherit;font-size:17px;font-weight:900;cursor:pointer;box-shadow:0 10px 22px rgba(255,107,26,.3)')}>${x.btn}</button>
          ${x.paying && html`<button onClick=${x.checkPaid} style=${S('height:46px;border-radius:999px;border:0;background:#10183F;color:#FFFFFF;font-family:inherit;font-size:14px;font-weight:800;cursor:pointer')}>${x.checking ? 'Checking…' : 'I Paid. Turn On Plus'}</button>`}`}
        ${x.invite.code && html`
        <div style=${S('background:#fff;border-radius:22px;padding:16px;display:flex;flex-direction:column;gap:10px')}>
          <div style=${S('display:flex;align-items:baseline;justify-content:space-between;gap:10px')}>
            <span style=${S('font-weight:900;font-stretch:100%;font-style:italic;font-size:19px;color:#1B3DB8')}>Give 3, Get 3</span>
            ${x.invite.invited > 0 && html`<span style=${S('font-size:11.5px;font-weight:800;color:#1F9D6B')}>${x.invite.invited} Joined</span>`}
          </div>
          <span style=${S('font-size:12.5px;line-height:1.4;font-weight:600;color:#4A5275')}>${Lines('Friends who join with your code get 3 extra AI reads.\nSo do you, every time.')}</span>
          <div style=${S('display:flex;gap:8px;align-items:center')}>
            <span style=${S(`flex:1;height:46px;border-radius:14px;border:1.5px dashed rgba(27,61,184,.35);background:rgba(27,61,184,.06);color:#1B3DB8;${MONO};font-size:20px;font-weight:800;letter-spacing:.18em;display:flex;align-items:center;justify-content:center`)}>${x.invite.code}</span>
            <button onClick=${x.invite.share} style=${S('flex:none;height:46px;padding:0 18px;border-radius:999px;border:0;background:#10183F;color:#FFFFFF;font-family:inherit;font-size:14px;font-weight:800;cursor:pointer')}>Invite</button>
          </div>
        </div>`}
        ${!x.on && html`
        <form onSubmit=${x.redeem.go} style=${S('display:flex;flex-direction:column;gap:6px')}>
          <span style=${S('font-size:12px;font-weight:700;color:#4A5275')}>Have A Code?</span>
          <div style=${S('display:flex;gap:8px')}>
            <input value=${x.redeem.draft} onInput=${x.redeem.onInput} placeholder="ENTER CODE" autocapitalize="characters" autocomplete="off" spellcheck="false" maxlength="24" aria-label="Plus or invite code"
              style=${S(`flex:1;min-width:0;height:44px;border-radius:14px;border:1.5px solid rgba(16,24,63,.14);background:#FFFFFF;color:#10183F;padding:0 14px;${MONO};font-size:15px;font-weight:700;letter-spacing:.08em`)}/>
            <button type="submit" disabled=${x.redeem.busy} style=${S('flex:none;height:44px;padding:0 16px;border-radius:999px;border:0;background:#1B3DB8;color:#FFFFFF;font-family:inherit;font-size:14px;font-weight:800;cursor:pointer')}>${x.redeem.busy ? 'Checking…' : 'Use It'}</button>
          </div>
          ${x.redeem.msg && html`<span role="status" style=${S('font-size:12.5px;font-weight:700;color:#E8242C')}>${Lines(x.redeem.msg)}</span>`}
        </form>`}
        ${x.msg && html`<div role="status" style=${S('font-size:13px;font-weight:700;color:#E8242C;text-align:center')}>${Lines(x.msg)}</div>`}
        ${!x.on && html`<div style=${S(small)}>${Lines(x.fine)}</div>`}
        <div style=${S(small + ';display:flex;justify-content:center;gap:14px;flex-wrap:wrap')}>
          ${x.restore && !x.on && html`<button onClick=${x.restore} style=${S('border:0;background:none;padding:0;font-family:inherit;font-size:11.5px;font-weight:800;color:#1B3DB8;cursor:pointer')}>${x.restoring ? 'Restoring…' : 'Restore Purchases'}</button>`}
          <a href=${x.terms} target="_blank" rel="noopener" style=${S('color:#1B3DB8;font-weight:800')}>Terms of Use</a>
          <a href=${x.privacy} target="_blank" rel="noopener" style=${S('color:#1B3DB8;font-weight:800')}>Privacy Policy</a>
        </div>
      </div>
    </div>
  </div>`;
}

// The Your Account row that opens it: "Spotted In Plus · 4 of 10 free AI reads used this month".
function PlusRow(v) {
  const a = v.plusAcct; if (!a) return null;
  return html`<button onClick=${a.open} style=${S(`${ROW};min-height:56px;border-radius:18px;padding:8px 10px 8px 14px;display:flex;align-items:center;gap:12px;color:#10183F;font-family:inherit;cursor:pointer;text-align:left`)}>
    <span style=${S('width:34px;height:34px;flex:none;border-radius:50%;background:#FFC425;color:#10183F;display:flex;align-items:center;justify-content:center')}>${Ico('M12 3l2.6 5.6 6 .7-4.4 4.1 1.2 6L12 16.4 6.6 19.4l1.2-6L3.4 9.3l6-.7z', 18, 'currentColor', 2.2)}</span>
    <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:2px')}>
      <span style=${S('font-size:15px;font-weight:800')}>${a.on ? 'Spotted In Plus' : 'Get Spotted In Plus'}</span>
      <span style=${S('font-size:11.5px;font-weight:600;color:#6A7090')}>${a.sub}</span>
    </span>
    ${Ico('M9 6l6 6-6 6', 16, '#4A5275', 2.4)}
  </button>`;
}
