// Android push notifications through Firebase Cloud Messaging (FCM HTTP v1), used by account.js next to _apns.js.
// Vercel: FCM_SERVICE_ACCOUNT = the whole JSON file from Firebase → Project settings → Service accounts → Generate new
// private key. Without it Android phones simply get no notifications.
const crypto = require('crypto');

const b64 = x => Buffer.from(typeof x === 'string' ? x : JSON.stringify(x)).toString('base64url');
function account() {
  try {
    const j = JSON.parse(process.env.FCM_SERVICE_ACCOUNT || '');
    if (!j.client_email || !j.private_key || !j.project_id) return null;
    return { ...j, private_key: String(j.private_key).replace(/\\n/g, '\n') };
  } catch (e) { return null; }
}

// Google's access token lasts an hour; keep one while the function stays warm.
let tokenCache = null;
async function accessToken(sa) {
  const now = Math.floor(Date.now() / 1000);
  if (tokenCache && tokenCache.exp - now > 300) return tokenCache.token;
  const data = b64({ alg: 'RS256', typ: 'JWT' }) + '.' + b64({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/firebase.messaging',
    aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 });
  const jwt = data + '.' + crypto.sign('sha256', Buffer.from(data), sa.private_key).toString('base64url');
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=' + encodeURIComponent('urn:ietf:params:oauth:grant-type:jwt-bearer') + '&assertion=' + jwt });
  const j = r.ok ? await r.json() : null;
  if (!j || !j.access_token) return null;
  tokenCache = { token: j.access_token, exp: now + (j.expires_in || 3600) };
  return tokenCache.token;
}

const fcmReady = () => !!account();

// Sends the same notification the iPhone gets: payload is the APNs-shaped { aps: { alert: { title, body } }, ...data }.
// The extra keys (trip, job) go along as data, so tapping it opens the list just like on iPhone.
// Resolves [{ token, status, gone }]; gone = Google says the token is dead (app deleted), so forget it.
async function fcmSendAll(tokens, payload, collapse) {
  const sa = account(); if (!sa || !tokens.length) return [];
  const bearer = await accessToken(sa).catch(() => null); if (!bearer) return [];
  const alert = (payload.aps && payload.aps.alert) || {};
  const data = {};
  Object.keys(payload).forEach(k => { if (k !== 'aps' && payload[k] != null) data[k] = String(payload[k]); });
  const url = 'https://fcm.googleapis.com/v1/projects/' + encodeURIComponent(sa.project_id) + '/messages:send';
  return Promise.all(tokens.map(async token => {
    try {
      const r = await fetch(url, { method: 'POST', headers: { authorization: 'Bearer ' + bearer, 'content-type': 'application/json' },
        body: JSON.stringify({ message: { token, notification: { title: alert.title || 'Spotted In', body: alert.body || '' }, data,
          android: { priority: 'high', collapse_key: collapse, notification: { tag: collapse, sound: 'default' } } } }) });
      let code = '';
      if (!r.ok) { try { const j = await r.json(); code = ((j.error && j.error.details) || []).map(d => d.errorCode).filter(Boolean)[0] || (j.error && j.error.status) || ''; } catch (e) {} }
      return { token, status: r.status, gone: r.status === 404 || code === 'UNREGISTERED' };
    } catch (e) { return { token, status: 0, gone: false }; }
  }));
}

module.exports = { fcmReady, fcmSendAll };
