// POST /api/pay  (rewritten to /api/account?pay=1, because Vercel's plan allows 12 functions)  Paid lists: creators sell a list, buyers pay with Stripe. See supabase/paid-lists.sql.
//   { action: 'creator' }            → { setup, ready, fee, plus, sales, earned } the signed-in creator's status (refreshes from Stripe)
//   { action: 'onboard' }            → { url } Stripe's hosted page to set up payouts (makes the Stripe account the first time)
//   { action: 'dashboard' }          → { url } the creator's Stripe Express dashboard (payouts, refunds)
//   { action: 'checkout', slug }     → { url } Stripe Checkout for one list. Sign-in optional; the receipt email can claim it later.
//   { action: 'claim', slug, session } → { ok } after Checkout returns: records the purchase if the webhook hasn't yet
//   ?do=webhook                      Stripe's Connect webhook (checkout.session.completed, charge.refunded, account.updated)
//
// Payments are direct charges on the creator's Stripe account with Spotted In's fee as application_fee_amount,
// so the creator is the seller and Stripe bills them its own processing fee ("Stripe handles pricing" in Connect).
// Spotted In's fee: 5% (nyc_creators.fee_bps), or 2% while the creator has Spotted In Plus.
//
// Vercel environment variables:
//   STRIPE_SECRET_KEY          sk_live_… (or sk_test_… on previews) from Stripe → Developers → API keys
//   STRIPE_WEBHOOK_SECRET      whsec_… from Stripe → Developers → Webhooks → an endpoint for /api/pay?do=webhook,
//                              "Events on connected accounts", events: checkout.session.completed, charge.refunded, account.updated
//   SUPABASE_SERVICE_ROLE_KEY  to write purchases and creators (never sent to the app)
// Without them every action answers 503 { error, setup: true } and nothing else changes.
const crypto = require('crypto');
const { cors, send, requireUser, readJson } = require('./_shared');
const { plusOf } = require('./_plus');
const SUPABASE_URL = process.env.SUPABASE_URL || 'https://octgaltlmqwcqewbxocb.supabase.co';
const ANON = process.env.SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_aP3g7MgD21wvpdskSfHU4A_WCFAC1Tg';
const SITE = 'https://www.spottedinapp.com';

const sk = () => process.env.STRIPE_SECRET_KEY || '';
const admin = () => process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const ready = () => !!(sk() && admin());

// Stripe's REST API takes form fields; nested objects become a[b][c]=v.
function form(obj, pre, out) {
  out = out || [];
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null) continue;
    const key = pre ? pre + '[' + k + ']' : k;
    if (typeof v === 'object') form(v, key, out);
    else out.push(encodeURIComponent(key) + '=' + encodeURIComponent(String(v)));
  }
  return out.join('&');
}
async function stripe(method, path, body, acct) {
  const headers = { authorization: 'Bearer ' + sk() };
  if (body) headers['content-type'] = 'application/x-www-form-urlencoded';
  if (acct) headers['stripe-account'] = acct;
  const r = await fetch('https://api.stripe.com/v1/' + path, { method, headers, body: body ? form(body) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error((j.error && j.error.message) || 'Stripe error'); e.stripe = j.error; throw e; }
  return j;
}

// Supabase with the service role (bypasses row-level security): server-only writes.
async function db(method, path, body, prefer) {
  const headers = { apikey: admin(), authorization: 'Bearer ' + admin(), 'content-type': 'application/json' };
  if (prefer) headers.prefer = prefer;
  const r = await fetch(SUPABASE_URL + '/rest/v1/' + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  if (!r.ok) throw new Error('db ' + r.status + ' ' + (await r.text()).slice(0, 200));
  return r.status === 204 ? null : r.json().catch(() => null);
}
const one = async (path) => { const rows = await db('GET', path); return Array.isArray(rows) ? rows[0] || null : null; };

// Spotted In's fee on a sale, in basis points: the creator's rate (5% unless Kotis set another), capped at 2% with Plus.
const PLUS_BPS = 200;
async function creatorPlus(userId) {
  // People Kotis gave Plus (nyc_plus_comps, by sign-in email) count too, the same as in _plus.js.
  let info = null;
  try {
    const u = await fetch(SUPABASE_URL + '/auth/v1/admin/users/' + userId, { headers: { apikey: admin(), authorization: 'Bearer ' + admin() } });
    const email = u.ok ? String(((await u.json()) || {}).email || '').toLowerCase() : '';
    const today = new Date().toISOString().slice(0, 10);
    const comp = email && await one('nyc_plus_comps?email=eq.' + encodeURIComponent(email) + '&or=(until.is.null,until.gte.' + today + ')&select=email').catch(() => null);
    if (comp) info = { comp: true };
  } catch (e) {}
  return !!(await plusOf(userId, info)).plus;
}
const bpsFor = (c, plus) => { const base = c && c.fee_bps != null ? c.fee_bps : 500; return plus ? Math.min(base, PLUS_BPS) : base; };

async function creatorStatus(user) {
  let c = await one('nyc_creators?user_id=eq.' + user.id + '&select=*');
  if (c && c.stripe_acct) {
    const a = await stripe('GET', 'accounts/' + c.stripe_acct).catch(() => null);
    const ok = !!(a && a.charges_enabled && a.payouts_enabled);
    if (a && ok !== c.ready) { await db('PATCH', 'nyc_creators?user_id=eq.' + user.id, { ready: ok, updated_at: new Date().toISOString() }); c.ready = ok; }
  }
  const lists = await db('GET', 'nyc_paid_lists?owner=eq.' + user.id + '&select=id,sales') || [];
  const ids = lists.map(l => l.id);
  const buys = ids.length ? await db('GET', 'nyc_list_purchases?status=eq.paid&list_id=in.(' + ids.join(',') + ')&select=amount,fee,currency') || [] : [];
  const earned = buys.reduce((s, b) => s + b.amount - b.fee, 0);
  const plus = await creatorPlus(user.id);
  return { setup: !!(c && c.stripe_acct), ready: !!(c && c.ready), fee: bpsFor(c, plus), plus, sales: buys.length, earned };
}

async function onboard(user) {
  let c = await one('nyc_creators?user_id=eq.' + user.id + '&select=*');
  if (!c || !c.stripe_acct) {
    // Stripe-owned pricing: Stripe bills the creator its fees and covers losses; the creator gets the Express dashboard.
    const a = await stripe('POST', 'accounts', {
      email: user.email || undefined,
      controller: { fees: { payer: 'account' }, losses: { payments: 'stripe' }, stripe_dashboard: { type: 'express' } },
      capabilities: { card_payments: { requested: true }, transfers: { requested: true } },
      business_profile: { product_description: 'Curated lists of places, sold on Spotted In', mcc: '5815' },
      metadata: { user: user.id },
    });
    await db('POST', 'nyc_creators', { user_id: user.id, stripe_acct: a.id }, 'resolution=merge-duplicates');
    c = { stripe_acct: a.id };
  }
  const link = await stripe('POST', 'account_links', {
    account: c.stripe_acct, type: 'account_onboarding',
    refresh_url: SITE + '/app?creator=retry', return_url: SITE + '/app?creator=done',
  });
  return { url: link.url };
}

async function dashboard(user) {
  const c = await one('nyc_creators?user_id=eq.' + user.id + '&select=stripe_acct');
  if (!c || !c.stripe_acct) return { error: 'Set up payouts first.' };
  const l = await stripe('POST', 'accounts/' + c.stripe_acct + '/login_links', {});
  return { url: l.url };
}

const slugOk = s => /^[a-z0-9][a-z0-9-]{2,59}$/.test(String(s || ''));

async function checkout(user, body) {
  const slug = String(body.slug || '').toLowerCase();
  if (!slugOk(slug)) return { error: 'That list wasn’t found.' };
  const l = await one('nyc_paid_lists?slug=eq.' + slug + '&live=eq.true&select=id,owner,title,pitch,cover,price_cents,currency');
  if (!l) return { error: 'That list isn’t for sale right now.' };
  if (user && user.id === l.owner) return { error: 'This is your own list.' };
  const c = await one('nyc_creators?user_id=eq.' + l.owner + '&select=*');
  if (!c || !c.stripe_acct || !c.ready) return { error: 'This creator hasn’t finished setting up payouts yet.' };
  const fee = Math.round(l.price_cents * bpsFor(c, await creatorPlus(l.owner)) / 10000);
  const back = SITE + '/l/' + slug;
  const s = await stripe('POST', 'checkout/sessions', {
    mode: 'payment',
    line_items: { 0: { quantity: 1, price_data: { currency: l.currency, unit_amount: l.price_cents,
      product_data: { name: l.title.slice(0, 120) || 'A Spotted In list', description: (l.pitch || 'A list of places on Spotted In').slice(0, 300),
        images: /^https:\/\//.test(l.cover) ? { 0: l.cover } : undefined } } } },
    payment_intent_data: { application_fee_amount: fee || undefined, metadata: { list: l.id } },
    customer_email: user && user.email ? user.email : undefined,
    client_reference_id: user ? user.id : undefined,
    metadata: { list: l.id, slug, buyer: user ? user.id : '', fee: String(fee) },
    success_url: back + '?paid={CHECKOUT_SESSION_ID}',
    cancel_url: back,
  }, c.stripe_acct);
  return { url: s.url };
}

// Records a paid Checkout session once (the session id is unique).
async function record(s, acct) {
  if (!s || s.payment_status !== 'paid' || !s.metadata || !s.metadata.list) return false;
  const l = await one('nyc_paid_lists?id=eq.' + s.metadata.list + '&select=id,owner,sales');
  if (!l) return false;
  const c = await one('nyc_creators?user_id=eq.' + l.owner + '&select=*');
  if (!c || c.stripe_acct !== acct) return false;   // the money went to someone else's account: ignore
  if (await one('nyc_list_purchases?session=eq.' + s.id + '&select=id')) return true;
  const fee = Number(s.metadata.fee) || 0;
  const email = (s.customer_details && s.customer_details.email) || s.customer_email || '';
  const buyer = /^[0-9a-f-]{36}$/i.test(s.metadata.buyer || '') ? s.metadata.buyer : null;
  try {
    await db('POST', 'nyc_list_purchases', { list_id: l.id, buyer, email, amount: s.amount_total, fee, currency: s.currency, session: s.id });
  } catch (e) { if (/23505|duplicate/.test(e.message)) return true; throw e; }
  await db('PATCH', 'nyc_paid_lists?id=eq.' + l.id, { sales: (l.sales || 0) + 1 });
  return true;
}

async function claim(body) {
  const slug = String(body.slug || '').toLowerCase(), id = String(body.session || '');
  if (!slugOk(slug) || !/^cs_[A-Za-z0-9_]+$/.test(id)) return { error: 'Missing the purchase.' };
  const l = await one('nyc_paid_lists?slug=eq.' + slug + '&select=owner');
  const c = l && await one('nyc_creators?user_id=eq.' + l.owner + '&select=stripe_acct');
  if (!c || !c.stripe_acct) return { error: 'That list wasn’t found.' };
  const s = await stripe('GET', 'checkout/sessions/' + id, null, c.stripe_acct);
  const ok = await record(s, c.stripe_acct);
  return { ok, email: ok ? ((s.customer_details && s.customer_details.email) || '') : '' };
}

// Stripe signs each webhook: t=<time>,v1=<HMAC-SHA256 of "t.body">.
function verified(raw, header, secret) {
  const parts = Object.fromEntries(String(header || '').split(',').map(p => p.split('=')).filter(p => p.length === 2));
  if (!parts.t || !parts.v1 || Math.abs(Date.now() / 1000 - Number(parts.t)) > 600) return false;
  const want = crypto.createHmac('sha256', secret).update(parts.t + '.' + raw).digest('hex');
  const got = String(header).split(',').filter(p => p.startsWith('v1=')).map(p => p.slice(3));
  return got.some(g => g.length === want.length && crypto.timingSafeEqual(Buffer.from(g), Buffer.from(want)));
}
async function rawBody(req) {
  const chunks = []; for await (const c of req) chunks.push(c);
  return Buffer.concat(chunks).toString('utf8');
}

async function webhook(req, res) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret || !ready()) return send(res, 503, { error: 'Not set up.' });
  const raw = await rawBody(req);
  if (!verified(raw, req.headers['stripe-signature'], secret)) return send(res, 400, { error: 'Bad signature.' });
  const ev = JSON.parse(raw), o = ev.data && ev.data.object;
  if (ev.type === 'checkout.session.completed' || ev.type === 'checkout.session.async_payment_succeeded') await record(o, ev.account);
  else if (ev.type === 'charge.refunded' && o && o.refunded && o.payment_intent) {
    const s = await stripe('GET', 'checkout/sessions?payment_intent=' + o.payment_intent, null, ev.account).catch(() => null);
    const id = s && s.data && s.data[0] && s.data[0].id;
    if (id) await db('PATCH', 'nyc_list_purchases?session=eq.' + id, { status: 'refunded' });
  } else if (ev.type === 'account.updated' && o && o.id) {
    await db('PATCH', 'nyc_creators?stripe_acct=eq.' + o.id, { ready: !!(o.charges_enabled && o.payouts_enabled), updated_at: new Date().toISOString() });
  }
  send(res, 200, { received: true });
}

// The signed-in person, if any (checkout and claim don't need an account).
async function maybeUser(req) {
  const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!token) return null;
  const u = await fetch(SUPABASE_URL + '/auth/v1/user', { headers: { apikey: ANON, authorization: 'Bearer ' + token } }).catch(() => null);
  return u && u.ok ? u.json() : null;
}

module.exports = async (req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.searchParams.get('do') === 'webhook') {
    if (req.method !== 'POST') return send(res, 405, { error: 'Use POST.' });
    try { return await webhook(req, res); } catch (e) { return send(res, 500, { error: 'Webhook failed.' }); }
  }
  if (cors(req, res)) return;
  if (req.method !== 'POST') return send(res, 405, { error: 'Use POST.' });
  let body; try { body = await readJson(req); } catch (e) { return send(res, 400, { error: 'Bad request.' }); }
  if (!ready()) return send(res, 503, { error: 'Paid lists are almost here.', setup: true });
  const action = body && body.action;
  try {
    if (action === 'checkout') return send(res, 200, await checkout(await maybeUser(req), body));
    if (action === 'claim') return send(res, 200, await claim(body));
    const user = await requireUser(req, res);
    if (!user) return;
    if (action === 'creator') return send(res, 200, await creatorStatus(user));
    if (action === 'onboard') return send(res, 200, await onboard(user));
    if (action === 'dashboard') return send(res, 200, await dashboard(user));
    send(res, 400, { error: 'Unknown action.' });
  } catch (e) {
    send(res, 502, { error: 'Payments hit a snag. Try again?', detail: e.stripe ? e.stripe.message : undefined });
  }
};
