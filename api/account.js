// POST /api/account  Account things that need the server, in one function (Vercel's plan allows 12).
//   /api/pay → ?pay=1 (vercel.json rewrite): paid lists and their Stripe webhook, see _pay.js.
//   ?do=delete (also reached at /api/delete-account by a vercel.json rewrite) → Delete My Account, see _delete.js.
//   { action: 'plus' } → Spotted In Plus status: { plus, used, limit, lists, enforce, web, … } (see _plus.js).
//   { action: 'notify', trip, names: ['Lucali', …], day? } → tells everyone else on a shared list, with an iPhone
//      notification, that you added spots: "Sonia added Lucali to Day 1". Uses only the caller's own sign-in:
//      nyc_push_targets() (supabase/push.sql) hands back the other members' phones, and only for a list the caller is on.
//   { action: 'notify', trip, added: [userId, …] } → tells friends the owner just added to a list: "Kotis added you to
//      Sonia's Visit". nyc_push_targets_added() hands back only those people's phones, and only to the owner or someone who can plan on the list.
//
// Vercel environment variables for notifications (from developer.apple.com → Keys → + → Apple Push Notifications service):
//   APNS_KEY_ID        the key's 10-character Key ID
//   APNS_PRIVATE_KEY   the whole text of the downloaded AuthKey_XXXXXXXXXX.p8 file
//   APNS_TEAM_ID       optional; defaults to MAPKIT_TEAM_ID (the same Apple team)
//   FCM_SERVICE_ACCOUNT  for Android phones: the Firebase service-account JSON (see _fcm.js)
// Without them, notify answers { sent: 0, reason: 'setup' } and nothing else changes.
const { cors, send, requireUser, readJson } = require('./_shared');
const SUPABASE_URL = process.env.SUPABASE_URL || 'https://octgaltlmqwcqewbxocb.supabase.co';
const ANON = process.env.SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_aP3g7MgD21wvpdskSfHU4A_WCFAC1Tg';

const { apnsJwt, apnsSend } = require('./_apns');
const { fcmReady, fcmSendAll } = require('./_fcm');

const rpc = (name, args, token) => fetch(SUPABASE_URL + '/rest/v1/rpc/' + name, { method: 'POST',
  headers: { apikey: ANON, authorization: 'Bearer ' + token, 'content-type': 'application/json' }, body: JSON.stringify(args) });

async function notify(req, res, user, body) {
  const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  const trip = String(body.trip || '');
  if (!/^[0-9a-f-]{36}$/i.test(trip)) return send(res, 400, { error: 'Missing the list.' });
  const added = (Array.isArray(body.added) ? body.added : []).map(String).filter(x => /^[0-9a-f-]{36}$/i.test(x)).slice(0, 50);
  const names = (Array.isArray(body.names) ? body.names : []).map(n => String(n || '').replace(/\s+/g, ' ').trim().slice(0, 60)).filter(Boolean).slice(0, 20);
  if (!names.length && !added.length) return send(res, 200, { sent: 0 });
  const jwt = apnsJwt(), fcm = fcmReady();
  if (!jwt && !fcm) return send(res, 200, { sent: 0, reason: 'setup' });

  const t = added.length ? await rpc('nyc_push_targets_added', { trip, users: added }, token) : await rpc('nyc_push_targets', { trip }, token);
  const rows = t.ok ? await t.json() : [];
  const all = (Array.isArray(rows) ? rows : []).filter(r => r && r.token);
  const phones = jwt ? all.filter(r => (r.platform || 'ios') === 'ios') : [];
  const droids = fcm ? all.filter(r => r.platform === 'android') : [];
  if (!phones.length && !droids.length) return send(res, 200, { sent: 0 });

  const who = String((user.user_metadata && user.user_metadata.name) || 'A friend').trim().split(/\s+/)[0] || 'A friend';
  const list = String((phones[0] || droids[0]).trip_name || 'your list');
  const day = Number(body.day) > 0 ? 'Day ' + Math.floor(Number(body.day)) : '';
  const what = names.length === 1 ? names[0] : names.length === 2 ? names[0] + ' and ' + names[1] : names[0] + ', ' + names[1] + ' and ' + (names.length - 2) + ' more';
  const line = added.length ? who + ' added you to ' + list + '.' : who + ' added ' + what + (day ? ' to ' + day : '') + '.';
  const payload = { aps: { alert: { title: list, body: line }, sound: 'default', 'thread-id': 'list-' + trip }, trip };

  const tokens = [...new Set(phones.map(p => p.token))];
  // Android phones (Firebase), alongside the iPhones.
  const fcmOut = droids.length ? await fcmSendAll([...new Set(droids.map(p => p.token))], payload, ('list-' + trip).slice(0, 64)).catch(() => []) : [];
  let results = !tokens.length ? [] : await apnsSend('api.push.apple.com', jwt, tokens, payload, ('list-' + trip).slice(0, 64));
  // Phones running a build from Xcode use Apple's sandbox; try those there.
  const sandbox = results.filter(r => r.reason === 'BadDeviceToken').map(r => r.token);
  if (sandbox.length) {
    const again = await apnsSend('api.sandbox.push.apple.com', jwt, sandbox, payload, ('list-' + trip).slice(0, 64));
    results = results.filter(r => r.reason !== 'BadDeviceToken').concat(again);
  }
  // Forget phones Apple says are gone (app deleted or notifications reset).
  await Promise.all(results.filter(r => r.status === 410 || r.reason === 'BadDeviceToken' || r.reason === 'Unregistered')
    .concat(fcmOut.filter(r => r.gone))
    .map(r => rpc('nyc_drop_push_token', { t: r.token, trip }, token).catch(() => {})));
  send(res, 200, { sent: results.filter(r => r.status === 200).length + fcmOut.filter(r => r.status === 200).length });
}

module.exports = async (req, res) => {
  // Paid lists (/api/pay, rewritten here by vercel.json): see _pay.js. Checked first: its Stripe webhook needs the raw body.
  if (new URL(req.url, 'http://x').searchParams.get('pay') === '1') return require('./_pay')(req, res);
  if (cors(req, res)) return;
  // /api/guides (Creator Guides: purchases, payouts, refunds webhook, monthly cron) is rewritten here by vercel.json.
  if (new URL(req.url, 'http://x').searchParams.get('g') === '1') return require('./_guides')(req, res);
  if (req.method !== 'POST') return send(res, 405, { error: 'Use POST.' });
  const user = await requireUser(req, res);
  if (!user) return;
  const url = new URL(req.url, 'http://x');
  if (url.searchParams.get('do') === 'delete') return require('./_delete')(req, res, user);
  let body; try { body = await readJson(req); } catch (e) { return send(res, 400, { error: 'Bad request.' }); }
  if (body && body.action === 'delete') return require('./_delete')(req, res, user);
  if (body && body.action === 'plus') return send(res, 200, await require('./_plus').status(req, user, !!body.fresh));
  if (body && body.action === 'notify') {
    try { return await notify(req, res, user, body); } catch (e) { return send(res, 200, { sent: 0, reason: 'error' }); }
  }
  send(res, 400, { error: 'Unknown action.' });
};
