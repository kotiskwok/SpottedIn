// Spotted In Plus on the server: who has Plus (RevenueCat) and the free AI meter (supabase/plus.sql).
//
// Vercel environment variables (Production and Preview):
//   REVENUECAT_SECRET_KEY  RevenueCat → Project → API keys → Secret API key (sk_…). Without it nobody has Plus.
//   PLUS_ENFORCE           '1' turns the limits on. Until then everything is counted but nothing is blocked,
//                          so the app keeps working while the App Store and RevenueCat are being set up.
//   PLUS_FREE_AI           AI reads a month on the free plan (default 10).
//   PLUS_FAIR_AI           fair-use ceiling a month on Plus (default 500).
//   PLUS_WEB_LINK          RevenueCat Web Purchase Link for the website (https://pay.rev.cat/…). The app adds the
//                          person's id to the end. Leave it unset to hide buying on the website.
//
// The RevenueCat entitlement is called "plus", and the RevenueCat app user id is the Supabase user id.
const SUPABASE_URL = process.env.SUPABASE_URL || 'https://octgaltlmqwcqewbxocb.supabase.co';
const ANON = process.env.SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_aP3g7MgD21wvpdskSfHU4A_WCFAC1Tg';
const ENTITLEMENT = 'plus';
const FREE_AI = () => Math.max(0, Number(process.env.PLUS_FREE_AI) || 10);
const FAIR_AI = () => Math.max(1, Number(process.env.PLUS_FAIR_AI) || 500);
const FREE_LISTS = 3;
const enforce = () => process.env.PLUS_ENFORCE === '1';

const rpc = (name, args, token) => fetch(SUPABASE_URL + '/rest/v1/rpc/' + name, { method: 'POST',
  headers: { apikey: ANON, authorization: 'Bearer ' + (token || ANON), 'content-type': 'application/json' }, body: JSON.stringify(args || {}) });

// RevenueCat says whether this person's "plus" entitlement is active. A yes is remembered for 5 minutes per warm function.
const seen = new Map();
// info = nyc_ai_used's answer: people Kotis gave Plus (beta testers, Plus codes; supabase/referrals.sql) have it
// without RevenueCat.
async function plusOf(userId, info) {
  if (info && info.comp) return { plus: true, comp: true, until: info.comp_until || null, store: 'gift', renews: false, trial: false, manage: null };
  const key = process.env.REVENUECAT_SECRET_KEY;
  if (!key || !userId) return { plus: false };
  const hit = seen.get(userId); if (hit && Date.now() - hit.t < 5 * 60e3) return hit.v;
  let v = { plus: false };
  try {
    const ac = new AbortController(), t = setTimeout(() => ac.abort(), 6000);
    const r = await fetch('https://api.revenuecat.com/v1/subscribers/' + encodeURIComponent(userId), { signal: ac.signal,
      headers: { authorization: 'Bearer ' + key, 'content-type': 'application/json' } });
    clearTimeout(t);
    if (!r.ok) return v; // not cached, so a RevenueCat hiccup is retried next time
    const sub = ((await r.json()) || {}).subscriber || {};
    const e = (sub.entitlements || {})[ENTITLEMENT];
    const until = e && e.expires_date ? Date.parse(e.expires_date) : null;
    const active = !!e && (until === null || until > Date.now());
    const s = active && e.product_identifier && (sub.subscriptions || {})[e.product_identifier];
    v = { plus: active, until: active ? (e.expires_date || null) : null, store: s ? s.store : null,
      renews: s ? !s.unsubscribe_detected_at : null, trial: s ? s.period_type === 'trial' : false, manage: sub.management_url || null };
  } catch (e) { return v; }
  if (v.plus) seen.set(userId, { t: Date.now(), v }); // only Plus is remembered, so a fresh purchase counts at once
  return v;
}

const tokenOf = req => String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');

// Checks the meter before an AI feature runs: { blocked, used, limit, plus, message, use() }. use() adds one read;
// call it only once the read worked. Pass the signed-in token, or (share sheet) the phone's share key.
async function aiCheck({ token, shareKey }) {
  const args = shareKey ? { k: shareKey } : {};
  let info = null;
  try { const r = await rpc('nyc_ai_used', args, shareKey ? null : token); if (r.ok) info = await r.json(); } catch (e) {}
  if (!info || !info.user) return { blocked: false, use: async () => {} }; // plus.sql not run yet: never block
  const p = await plusOf(info.user, info);
  const limit = p.plus ? FAIR_AI() : FREE_AI() + (info.bonus || 0);
  const blocked = enforce() && info.used >= limit;
  const message = p.plus ? 'That’s ' + limit + ' AI reads this month, our fair-use limit.\nIt resets on the 1st.'
    : 'You’ve used your ' + limit + ' free AI reads this month.\nGet Spotted In Plus for unlimited reads, or invite a friend for 3 more.';
  return { blocked, used: info.used, limit, plus: p.plus, message,
    use: async () => { try { await rpc('nyc_ai_add', args, shareKey ? null : token); } catch (e) {} } };
}

// For the signed-in AI endpoints, right after requireUser. Answers 402 { plus: 'ai' } when the month's reads are used
// up (only with PLUS_ENFORCE=1) and returns false. Otherwise returns true, and one read is counted when the endpoint
// answers 200, so failed reads never count.
async function aiGate(req, res) {
  const g = await aiCheck({ token: tokenOf(req) });
  if (g.blocked) {
    res.statusCode = 402;
    res.setHeader('content-type', 'application/json'); res.setHeader('cache-control', 'no-store');
    res.end(JSON.stringify({ plus: 'ai', used: g.used, limit: g.limit, error: g.message }));
    return false;
  }
  const end = res.end.bind(res);
  res.end = (...a) => { if (res.statusCode === 200) { g.use().finally(() => end(...a)); return res; } return end(...a); };
  return true;
}

// POST /api/account { action: 'plus' } → what the app shows: Plus or not, this month's AI reads, the limits.
async function status(req, user, fresh) {
  if (fresh) seen.delete(user.id);
  let info = null;
  try { const r = await rpc('nyc_ai_used', {}, tokenOf(req)); if (r.ok) info = await r.json(); } catch (e) {}
  const p = await plusOf(user.id, info);
  const used = (info && info.used) || 0, bonus = (info && info.bonus) || 0;
  return { ...p, used, bonus, invited: (info && info.invited) || 0, limit: p.plus ? FAIR_AI() : FREE_AI() + bonus, lists: p.plus ? null : FREE_LISTS, enforce: enforce(),
    web: process.env.PLUS_WEB_LINK || null, ready: !!process.env.REVENUECAT_SECRET_KEY };
}

module.exports = { plusOf, aiCheck, aiGate, status, FREE_LISTS };
