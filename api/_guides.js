// /api/guides  Paid Creator Guides on the server (supabase/guides.sql). One function, several actions (Vercel's plan allows 12).
//
// Signed in, POST { action }:
//   'me'           → { paid, admin, stripe: { ready, started }, earnings } for Plans → Guides.
//   'claim'        { guide, tx? } after an in-app purchase: RevenueCat must show a purchase of that guide's product
//                  ("guide_499") that no one has claimed yet. Records the sale and unlocks the guide.
//   'payouts'      a creator's Stripe Express sign-up link (makes their Stripe account the first time).
//   'payouts-check' asks Stripe whether the creator can be paid yet and remembers it.
//   'payouts-dash' a link to the creator's own Stripe Express page (bank, payouts, tax forms).
//   'admin'        (Kotis only) this month's payout draft and Stripe's available balance.
//   'admin-draft'  (Kotis only) builds the draft now instead of waiting for the 15th.
//   'admin-send'   { id } (Kotis only) sends the draft's transfers.
//   'admin-creators' (Kotis only) everyone who asked to be a creator, for the approvals page (/approvals, approvals.html).
//   'admin-approve'  { user, approved } (Kotis only) approves a creator, or takes the approval back.
//   'admin-signups'  (Kotis only) everyone with an account, newest first, for the sign-ups page (/signups, signups.html).
// GET ?do=draft    Vercel cron on the 15th: builds that month's payout draft (nothing is sent).
// POST ?do=rc      RevenueCat webhook: a refunded guide purchase locks the guide again and takes the creator's share
//                  back out of their next payout.
//
// Vercel environment variables:
//   SUPABASE_SERVICE_ROLE_KEY  Supabase → Project Settings → API Keys → a secret key (sb_secret_…).
//   REVENUECAT_SECRET_KEY      already set for Plus.
//   REVENUECAT_WEBHOOK_AUTH    any long random text; paste the same text in RevenueCat → Integrations → Webhooks →
//                              Authorization header, with the URL https://www.spottedinapp.com/api/guides?do=rc
//   STRIPE_SECRET_KEY          Stripe → Developers → API keys → Secret key (sk_live_…).
//   GUIDES_PAID                '1' lets creators set a price. Until then guides stay free.
//   GUIDES_ADMIN               Kotis's Supabase user id (more than one: separate with commas).
//   CRON_SECRET                any long random text (Vercel sends it with the monthly cron).
//   GUIDE_STORE_FEE            the store's cut, default 0.15 (Apple's Small Business Program, Google Play's first $1M).
//   GUIDE_CREATOR_SHARE        default 0.75 of what Spotted In receives.
const { cors, send, requireUser, readJson, sbKey, sbHeaders } = require('./_shared');
const SUPABASE_URL = process.env.SUPABASE_URL || 'https://octgaltlmqwcqewbxocb.supabase.co';
const SITE = process.env.SITE_URL || 'https://www.spottedinapp.com';
const MIN_PAYOUT = 1000;
const fee = () => { const f = Number(process.env.GUIDE_STORE_FEE); return f >= 0 && f < 1 ? f : 0.15; };
const share = () => { const s = Number(process.env.GUIDE_CREATOR_SHARE); return s > 0 && s <= 1 ? s : 0.75; };
const admins = () => String(process.env.GUIDES_ADMIN || '').split(',').map(s => s.trim()).filter(Boolean);

// Supabase with the service role (bypasses row security, so every query below checks ownership itself).
async function sb(path, { method = 'GET', body, prefer } = {}) {
  if (!sbKey()) throw new Error('setup:supabase');
  const r = await fetch(SUPABASE_URL + '/rest/v1/' + path, { method, body: body ? JSON.stringify(body) : undefined,
    headers: sbHeaders({ 'content-type': 'application/json', ...(prefer ? { prefer } : {}) }) });
  const text = await r.text(); let data = null; try { data = text ? JSON.parse(text) : null; } catch (e) {}
  if (!r.ok) { const err = new Error((data && (data.message || data.error)) || ('supabase ' + r.status)); err.status = r.status; err.code = data && data.code; throw err; }
  return data;
}
const one = async path => { const d = await sb(path); return Array.isArray(d) ? d[0] || null : d; };

// Stripe's REST API with form bodies (no SDK needed).
function form(o, pre, out = []) {
  Object.entries(o).forEach(([k, v]) => { if (v === undefined || v === null) return; const key = pre ? pre + '[' + k + ']' : k;
    if (typeof v === 'object') form(v, key, out); else out.push(encodeURIComponent(key) + '=' + encodeURIComponent(String(v))); });
  return out.join('&');
}
async function stripe(path, { method = 'GET', body, idem } = {}) {
  const key = process.env.STRIPE_SECRET_KEY; if (!key) throw new Error('setup:stripe');
  const r = await fetch('https://api.stripe.com/v1/' + path, { method, body: body ? form(body) : undefined,
    headers: { authorization: 'Bearer ' + key, 'content-type': 'application/x-www-form-urlencoded', ...(idem ? { 'idempotency-key': idem } : {}) } });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) {
    const msg = (d.error && d.error.message) || ('stripe ' + r.status);
    console.error('[guides] stripe ' + method + ' ' + path + ' ' + r.status + ': ' + msg.slice(0, 300));
    // Stripe hasn't approved Spotted In's own Connect setup yet (Stripe → Settings → Connect): nothing the creator can fix.
    if (/connect platform setup|signed up for connect/i.test(msg)) throw new Error('setup:connect');
    throw new Error(msg);
  }
  return d;
}

// RevenueCat's record of a person's one-time purchases: { product_id: [{ id, store_transaction_id, store, is_sandbox, purchase_date }] }.
async function rcPurchases(userId) {
  const key = process.env.REVENUECAT_SECRET_KEY; if (!key) throw new Error('setup:revenuecat');
  const r = await fetch('https://api.revenuecat.com/v1/subscribers/' + encodeURIComponent(userId), { headers: { authorization: 'Bearer ' + key } });
  if (!r.ok) throw new Error('revenuecat ' + r.status);
  return (((await r.json()) || {}).subscriber || {}).non_subscriptions || {};
}

// Store products are named by the whole dollar just above the price: $4.99 is guide_500 (the first set, guide_499 and so on,
// was deleted in App Store Connect and Apple never lets a product id be used again).
const productOf = cents => 'guide_' + (cents + 1);
const isUuid = s => /^[0-9a-f-]{36}$/i.test(String(s || ''));
// The 15th of the month after next: when a sale from this month is paid.
const payDate = t => { const d = new Date(t); return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 2, 15)).toISOString().slice(0, 10); };

async function creatorRow(uid) { return one('nyc_creators?select=user_id,handle,name,approved,stripe_account,payouts_ready&user_id=eq.' + uid); }

async function me(user) {
  const c = await creatorRow(user.id).catch(() => null);
  let earnings = null;
  if (c) {
    const rows = await sb('nyc_guide_sales?select=guide_id,creator_cents,refunded_at,payout_id,clawback_id,purchased_at&sandbox=eq.false&creator=eq.' + user.id).catch(() => []);
    let owed = 0, paid = 0, oldest = null, sales = 0;
    // The chart on Plans → Guides: what you earned in each of the last 6 months, and this month's sales per guide.
    const now = new Date(), mk = d => d.getUTCFullYear() + '-' + d.getUTCMonth(), months = [];
    for (let i = 5; i >= 0; i--) { const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1)); months.push({ key: mk(d), m: d.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' }), month: d.toLocaleDateString('en-US', { month: 'long', timeZone: 'UTC' }), cents: 0, sold: 0 }); }
    const byGuide = {}, thisKey = months[5].key;
    (rows || []).forEach(s => { if (s.refunded_at) return; const k = mk(new Date(s.purchased_at)), b = months.find(x => x.key === k);
      if (b) { b.cents += s.creator_cents; b.sold++; }
      if (k === thisKey && s.guide_id) { const g = byGuide[s.guide_id] || (byGuide[s.guide_id] = { sold: 0, cents: 0 }); g.sold++; g.cents += s.creator_cents; } });
    (rows || []).forEach(s => {
      if (!s.refunded_at) sales++;
      if (!s.refunded_at && !s.payout_id) { owed += s.creator_cents; if (!oldest || s.purchased_at < oldest) oldest = s.purchased_at; }
      if (s.refunded_at && s.payout_id && !s.clawback_id) owed -= s.creator_cents;
      if (s.payout_id) paid += s.creator_cents; if (s.clawback_id) paid -= s.creator_cents;
    });
    earnings = { sales, owed_cents: owed, paid_cents: paid, next: oldest ? payDate(oldest) : null, min_cents: MIN_PAYOUT, months: months.map(({ key, ...m }) => m), by_guide: byGuide };
  }
  return { paid: process.env.GUIDES_PAID === '1', admin: admins().includes(user.id), share: share(), fee: fee(),
    stripe: { ready: !!(c && c.payouts_ready), started: !!(c && c.stripe_account) }, earnings };
}

// After the store says the purchase went through: check it with RevenueCat, record the sale, unlock the guide.
async function claim(user, body) {
  if (!isUuid(body.guide)) return [400, { error: 'Missing the guide.' }];
  const g = await one('nyc_guides?select=id,owner,title,price_cents,status&id=eq.' + body.guide);
  if (!g || g.status !== 'published' || !g.price_cents) return [404, { error: 'That guide isn’t for sale.' }];
  if (g.owner === user.id) return [200, { ok: true, own: true }];
  const product = productOf(g.price_cents);
  const list = (await rcPurchases(user.id))[product] || [];
  const want = String(body.tx || '');
  // The purchase with this transaction id, or (a retry without one) the newest purchase of this price no one has claimed.
  const ids = list.map(p => p.store_transaction_id || p.id).filter(Boolean);
  const used = ids.length ? await sb('nyc_guide_sales?select=store_tx&store_tx=in.(' + ids.map(i => '"' + String(i).replace(/"/g, '') + '"').join(',') + ')') : [];
  const taken = new Set((used || []).map(x => x.store_tx));
  const p = want ? list.find(x => x.store_transaction_id === want || x.id === want) : list.slice().reverse().find(x => !taken.has(x.store_transaction_id || x.id));
  if (!p) return [409, { error: 'The store hasn’t confirmed the purchase yet. Try again in a minute.', retry: true }];
  const tx = p.store_transaction_id || p.id;
  if (taken.has(tx)) {
    const s = await one('nyc_guide_sales?select=guide_id,buyer&store_tx=eq.' + encodeURIComponent(tx));
    if (!s || s.buyer !== user.id || s.guide_id !== g.id) return [409, { error: 'That purchase was already used.' }];
  } else {
    const net = Math.round(g.price_cents * (1 - fee()));
    await sb('nyc_guide_sales', { method: 'POST', prefer: 'resolution=ignore-duplicates', body: { guide_id: g.id, buyer: user.id, creator: g.owner,
      store: p.store || '', product_id: product, store_tx: tx, price_cents: g.price_cents, net_cents: net,
      creator_cents: Math.round(net * share()), sandbox: !!p.is_sandbox, purchased_at: p.purchase_date || new Date().toISOString() } });
  }
  await sb('nyc_guide_saves', { method: 'POST', prefer: 'resolution=ignore-duplicates', body: { guide_id: g.id, user_id: user.id } });
  return [200, { ok: true }];
}

// A creator's Stripe Express account: made once, then a fresh sign-up link each time.
async function payouts(user) {
  const c = await creatorRow(user.id);
  if (!c || !c.approved) return [403, { error: 'Only approved creators can set up payouts.' }];
  let acct = c.stripe_account;
  if (!acct) {
    // The key stops a double tap from making two accounts. It changes every minute because Stripe replays a failure for a day
    // to anyone who sends the same key, even after the cause is fixed.
    const a = await stripe('accounts', { method: 'POST', idem: 'acct-' + user.id + '-' + Math.floor(Date.now() / 60000), body: { type: 'express', country: 'US', email: user.email || undefined,
      capabilities: { transfers: { requested: true } }, business_type: 'individual',
      business_profile: { product_description: 'Creator Guides sold on Spotted In', url: SITE + '/?creator=' + c.handle },
      settings: { payouts: { schedule: { interval: 'daily' } } }, metadata: { user_id: user.id, handle: c.handle } } });
    acct = a.id;
    await sb('nyc_creators?user_id=eq.' + user.id, { method: 'PATCH', body: { stripe_account: acct } });
  }
  const link = await stripe('account_links', { method: 'POST', body: { account: acct, type: 'account_onboarding',
    refresh_url: SITE + '/?payouts=again', return_url: SITE + '/?payouts=done' } });
  return [200, { url: link.url }];
}
async function payoutsCheck(user) {
  const c = await creatorRow(user.id); if (!c || !c.stripe_account) return [200, { ready: false, started: false }];
  const a = await stripe('accounts/' + c.stripe_account);
  const ready = !!(a.payouts_enabled && a.details_submitted && a.capabilities && a.capabilities.transfers === 'active');
  if (ready !== c.payouts_ready) await sb('nyc_creators?user_id=eq.' + user.id, { method: 'PATCH', body: { payouts_ready: ready } });
  return [200, { ready, started: true, due: (a.requirements && a.requirements.currently_due || []).length }];
}
async function payoutsDash(user) {
  const c = await creatorRow(user.id); if (!c || !c.stripe_account) return [400, { error: 'Set up payouts first.' }];
  const l = await stripe('accounts/' + c.stripe_account + '/login_links', { method: 'POST' });
  return [200, { url: l.url }];
}

// The monthly draft: every creator's share of sales from before the 1st of last month (so the stores have paid
// Spotted In for them), minus refunds of sales already paid. Creators owed under $10, or without payouts set up, wait.
async function buildDraft(now = new Date()) {
  const cutoff = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1)).toISOString();
  const pay = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 15)).toISOString().slice(0, 10);
  const old = await sb('nyc_payouts?select=id&status=eq.draft');
  for (const d of old || []) await sb('nyc_payouts?id=eq.' + d.id, { method: 'DELETE' });
  const due = await sb('nyc_guide_sales?select=id,creator,creator_cents&sandbox=eq.false&refunded_at=is.null&payout_id=is.null&purchased_at=lt.' + encodeURIComponent(cutoff));
  const back = await sb('nyc_guide_sales?select=id,creator,creator_cents&sandbox=eq.false&refunded_at=not.is.null&payout_id=not.is.null&clawback_id=is.null');
  const by = {};
  (due || []).forEach(s => { const b = by[s.creator] = by[s.creator] || { amount: 0, sales: [], back: [] }; b.amount += s.creator_cents; b.sales.push(s.id); });
  (back || []).forEach(s => { const b = by[s.creator] = by[s.creator] || { amount: 0, sales: [], back: [] }; b.amount -= s.creator_cents; b.back.push(s.id); });
  const ids = Object.keys(by);
  const cr = ids.length ? await sb('nyc_creators?select=user_id,payouts_ready,stripe_account&user_id=in.(' + ids.join(',') + ')') : [];
  const ready = new Set((cr || []).filter(c => c.payouts_ready && c.stripe_account).map(c => c.user_id));
  const items = ids.filter(u => by[u].amount >= MIN_PAYOUT && ready.has(u));
  const total = items.reduce((a, u) => a + by[u].amount, 0);
  const [p] = await sb('nyc_payouts', { method: 'POST', prefer: 'return=representation', body: { cutoff, pay_date: pay, total_cents: total } });
  if (items.length) await sb('nyc_payout_items', { method: 'POST', body: items.map(u => ({ payout_id: p.id, creator: u, amount_cents: by[u].amount, sale_ids: by[u].sales, clawback_ids: by[u].back })) });
  return { id: p.id, total_cents: total, creators: items.length, waiting: ids.length - items.length };
}

async function adminView() {
  const d = await one('nyc_payouts?select=*&status=eq.draft&order=created_at.desc&limit=1');
  const last = await one('nyc_payouts?select=pay_date,total_cents,sent_at&status=eq.sent&order=sent_at.desc&limit=1');
  let items = [];
  if (d) {
    items = await sb('nyc_payout_items?select=creator,amount_cents,status,error&payout_id=eq.' + d.id) || [];
    const cr = items.length ? await sb('nyc_creators?select=user_id,handle&user_id=in.(' + items.map(i => i.creator).join(',') + ')') : [];
    items = items.map(i => ({ ...i, handle: ((cr || []).find(c => c.user_id === i.creator) || {}).handle || '' }));
  }
  let balance = null;
  try { const b = await stripe('balance'); balance = ((b.available || []).find(x => x.currency === 'usd') || {}).amount || 0; } catch (e) {}
  return { draft: d ? { id: d.id, pay_date: d.pay_date, total_cents: d.total_cents, items } : null, last, balance };
}

// Sends a draft: one Stripe transfer per creator (safe to press again: Stripe ignores a repeat of the same transfer).
async function sendDraft(id) {
  if (!isUuid(id)) return [400, { error: 'Missing the payout.' }];
  const d = await one('nyc_payouts?select=*&id=eq.' + id); if (!d || d.status !== 'draft') return [404, { error: 'That payout was already sent.' }];
  const items = await sb('nyc_payout_items?select=*&payout_id=eq.' + id + '&status=neq.sent') || [];
  const cr = items.length ? await sb('nyc_creators?select=user_id,stripe_account&user_id=in.(' + items.map(i => i.creator).join(',') + ')') : [];
  let sent = 0, failed = 0;
  for (const it of items) {
    const acct = ((cr || []).find(c => c.user_id === it.creator) || {}).stripe_account;
    try {
      const t = await stripe('transfers', { method: 'POST', idem: 'payout-' + id + '-' + it.creator,
        body: { amount: it.amount_cents, currency: 'usd', destination: acct, transfer_group: 'payout-' + id, description: 'Spotted In guide sales' } });
      await sb('nyc_payout_items?payout_id=eq.' + id + '&creator=eq.' + it.creator, { method: 'PATCH', body: { status: 'sent', transfer_id: t.id, error: '' } });
      if (it.sale_ids.length) await sb('nyc_guide_sales?id=in.(' + it.sale_ids.join(',') + ')', { method: 'PATCH', body: { payout_id: id } });
      if (it.clawback_ids.length) await sb('nyc_guide_sales?id=in.(' + it.clawback_ids.join(',') + ')', { method: 'PATCH', body: { clawback_id: id } });
      sent++;
    } catch (e) {
      failed++; await sb('nyc_payout_items?payout_id=eq.' + id + '&creator=eq.' + it.creator, { method: 'PATCH', body: { status: 'failed', error: String(e.message || e).slice(0, 300) } });
    }
  }
  if (!failed) await sb('nyc_payouts?id=eq.' + id, { method: 'PATCH', body: { status: 'sent', sent_at: new Date().toISOString() } });
  return [200, { sent, failed }];
}

// The approvals page: people waiting (newest first), then approved creators, each with their guides and sign-in email.
const EMAILS = 100;
async function adminCreators() {
  const rows = await sb('nyc_creators?select=user_id,handle,name,bio,avatar,approved,payouts_ready,created_at&order=approved.asc,created_at.desc&limit=500') || [];
  const guides = {};
  // Supabase answers at most 1,000 rows at a time.
  for (let from = 0; ; from += 1000) {
    const page = await sb('nyc_guides?select=owner&status=eq.published&order=id.asc&limit=1000&offset=' + from) || [];
    page.forEach(g => { guides[g.owner] = (guides[g.owner] || 0) + 1; });
    if (page.length < 1000) break;
  }
  // Emails live in Supabase Auth, one request each; a missing one just doesn't show.
  const emails = {};
  await Promise.all(rows.slice(0, EMAILS).map(async c => {
    try { const r = await fetch(SUPABASE_URL + '/auth/v1/admin/users/' + c.user_id, { headers: sbHeaders() }); if (r.ok) emails[c.user_id] = (await r.json()).email || ''; } catch (e) {}
  }));
  return { creators: rows.map(c => ({ id: c.user_id, handle: c.handle, name: c.name, bio: c.bio, approved: c.approved, payouts_ready: c.payouts_ready, asked: c.created_at,
    avatar: /^https:\/\//.test(c.avatar) ? c.avatar : SUPABASE_URL + '/storage/v1/object/public/avatars/' + c.user_id + '/avatar.jpg',
    email: emails[c.user_id] || '', guides: guides[c.user_id] || 0 })) };
}
async function adminApprove(body) {
  if (!isUuid(body.user) || typeof body.approved !== 'boolean') return [400, { error: 'Missing the creator.' }];
  const rows = await sb('nyc_creators?user_id=eq.' + body.user + '&select=user_id,approved', { method: 'PATCH', prefer: 'return=representation', body: { approved: body.approved } });
  if (!rows || !rows.length) return [404, { error: 'That creator isn’t there anymore.' }];
  if (rows[0].approved !== body.approved) return [500, { error: 'The approval didn’t save.' }];
  return [200, { ok: true, approved: rows[0].approved }];
}

// The sign-ups page: every account in Supabase Auth, newest first, with the username and creator handle it goes by.
async function everyRow(path) {
  const all = [];
  for (let from = 0; ; from += 1000) {
    const page = await sb(path + '&limit=1000&offset=' + from) || [];
    all.push(...page); if (page.length < 1000) return all;
  }
}
async function adminSignups() {
  if (!sbKey()) throw new Error('setup:supabase');
  const users = new Map(), PER = 500;
  for (let page = 1; ; page++) {
    const r = await fetch(SUPABASE_URL + '/auth/v1/admin/users?page=' + page + '&per_page=' + PER, { headers: sbHeaders() });
    if (!r.ok) throw new Error('supabase auth ' + r.status);
    const list = (await r.json()).users || [];
    // Kept by id, so someone signing up between two pages doesn't show twice.
    list.forEach(u => users.set(u.id, u));
    if (list.length < PER) break;
  }
  // Names and handles are extras: the list still loads if one of these doesn't.
  const extra = path => everyRow(path).catch(e => { console.error('[guides] signups: ' + String(e.message || e).slice(0, 200)); return []; });
  const [friends, creators] = await Promise.all([extra('nyc_friend_profiles?select=owner,name,username&order=owner.asc'), extra('nyc_creators?select=user_id,handle,name,approved&order=user_id.asc')]);
  const friend = new Map(friends.map(f => [f.owner, f])), creator = new Map(creators.map(c => [c.user_id, c])), owners = admins();
  return { signups: [...users.values()].filter(u => !u.deleted_at).map(u => {
    const meta = u.user_metadata || {}, f = friend.get(u.id) || {}, c = creator.get(u.id);
    return { id: u.id, name: String(meta.name || f.name || (c && c.name) || '').trim().slice(0, 80), email: u.email || '', username: f.username || '',
      creator: c ? { handle: c.handle, approved: c.approved } : null, joined: u.created_at, seen: u.last_sign_in_at || null,
      confirmed: !!(u.email_confirmed_at || u.confirmed_at), you: owners.includes(u.id),
      avatar: meta.avatar_v ? SUPABASE_URL + '/storage/v1/object/public/avatars/' + u.id + '/avatar.jpg' : '' };
  }).sort((a, b) => Date.parse(b.joined) - Date.parse(a.joined)) };
}

// RevenueCat webhook: a refund of a guide purchase.
async function refund(req, res) {
  const auth = process.env.REVENUECAT_WEBHOOK_AUTH;
  if (!auth || String(req.headers.authorization || '') !== auth) return send(res, 401, { error: 'no' });
  const ev = ((await readJson(req)) || {}).event || {};
  const refundish = ev.type === 'CANCELLATION' || ev.type === 'REFUND' || ev.type === 'NON_RENEWING_PURCHASE_REFUND';
  if (!refundish || !/^guide_\d+$/.test(String(ev.product_id || ''))) return send(res, 200, { ok: true, skipped: true });
  const txs = [ev.transaction_id, ev.original_transaction_id, ev.store_transaction_id].filter(Boolean).map(String);
  for (const tx of txs) {
    const s = await one('nyc_guide_sales?select=id,guide_id,buyer,refunded_at&store_tx=eq.' + encodeURIComponent(tx));
    if (!s) continue;
    if (!s.refunded_at) await sb('nyc_guide_sales?id=eq.' + s.id, { method: 'PATCH', body: { refunded_at: new Date().toISOString() } });
    if (s.guide_id && s.buyer) await sb('nyc_guide_saves?guide_id=eq.' + s.guide_id + '&user_id=eq.' + s.buyer, { method: 'DELETE' });
    return send(res, 200, { ok: true, refunded: s.id });
  }
  send(res, 200, { ok: true, found: false });
}

const setupError = e => /^setup:/.test(String(e && e.message)) ? { error: 'Paid guides aren’t set up yet.', setup: String(e.message).slice(6) } : null;

module.exports = async (req, res) => {
  if (cors(req, res)) return;
  const q = (req.query && req.query.do) || new URL(req.url, 'http://x').searchParams.get('do');
  try {
    if (q === 'rc') return await refund(req, res);
    if (q === 'draft') {
      if (!process.env.CRON_SECRET || String(req.headers.authorization || '') !== 'Bearer ' + process.env.CRON_SECRET) return send(res, 401, { error: 'no' });
      return send(res, 200, await buildDraft());
    }
    if (req.method !== 'POST') return send(res, 405, { error: 'POST only' });
    const user = await requireUser(req, res); if (!user) return;
    const body = await readJson(req).catch(() => ({})) || {};
    const isAdmin = admins().includes(user.id);
    let out;
    switch (body.action) {
      case 'me': out = [200, await me(user)]; break;
      case 'claim': out = await claim(user, body); break;
      case 'payouts': out = await payouts(user); break;
      case 'payouts-check': out = await payoutsCheck(user); break;
      case 'payouts-dash': out = await payoutsDash(user); break;
      case 'admin': out = isAdmin ? [200, await adminView()] : [403, { error: 'no' }]; break;
      case 'admin-draft': out = isAdmin ? [200, await buildDraft()] : [403, { error: 'no' }]; break;
      case 'admin-send': out = isAdmin ? await sendDraft(body.id) : [403, { error: 'no' }]; break;
      case 'admin-creators': out = isAdmin ? [200, await adminCreators()] : [403, { error: 'no' }]; break;
      case 'admin-signups': out = isAdmin ? [200, await adminSignups()] : [403, { error: 'no' }]; break;
      case 'admin-approve': out = isAdmin ? await adminApprove(body) : [403, { error: 'no' }]; break;
      default: out = [400, { error: 'Unknown action.' }];
    }
    send(res, out[0], out[1]);
  } catch (e) {
    const s = setupError(e);
    console.error('[guides] ' + String(e && e.message || e).slice(0, 300));
    send(res, s ? 503 : 500, s || { error: 'Something went wrong. Try again?', detail: String(e && e.message || e).slice(0, 200) });
  }
};
module.exports.buildDraft = buildDraft;
