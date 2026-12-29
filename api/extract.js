// POST /api/extract  { url?, notes?, transcript?, frames?:[base64 jpeg], categories:[{id,name}], neighborhoods?:[string] }
// Reads a TikTok / Instagram / Threads / Google Maps / website link (caption, cover image, and for TikTok the
// auto-generated captions of what's said in the video), plus anything the app sends from an
// uploaded video (spoken-word transcript and a few still frames),
// asks Claude which NYC places it mentions, and returns them as structured form data.
//
// Only signed-in users of this app can call it: the request must carry the Supabase
// access token, which is checked against Supabase before any AI call is made.
//
// Vercel environment variables:
//   ANTHROPIC_API_KEY   (required)  from console.anthropic.com
//   ANTHROPIC_MODEL     (optional)  defaults to claude-haiku-5-5
//   SUPABASE_URL / SUPABASE_PUBLISHABLE_KEY (optional) default to the values in config.js

const { cors, send, requireUser, readJson, CITIES, cityFor, inCityBox, cityAt, localize, localizeObj } = require('./_shared');
const { aiGate } = require('./_plus');
const G = require('./_gmaps');
const { likelyName } = require('./_match');
const MODEL = process.env.ANTHROPIC_MODEL || 'claude-haiku-5-5';
const UA_BOT = 'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)';
const UA_DESKTOP = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36';
const UA_BROWSER = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';

async function fetchText(url, ua, ms = 8000, extra) {
  const ac = new AbortController(); const t = setTimeout(() => ac.abort(), ms);
  try {
    const r = await fetch(url, { headers: { 'user-agent': ua, 'accept-language': 'en-US,en;q=0.9', accept: 'text/html,application/json;q=0.9,*/*;q=0.8', ...(extra || {}) }, redirect: 'follow', signal: ac.signal });
    return { ok: r.ok, status: r.status, url: r.url, text: r.ok ? await r.text() : '' };
  } catch (e) { return { ok: false, status: 0, url, text: '' }; }
  finally { clearTimeout(t); }
}

// Follow one redirect step without downloading the page: returns the Location it points to, or ''.
async function nextHop(url) {
  const ac = new AbortController(); const t = setTimeout(() => ac.abort(), 6000);
  try {
    // Note: a desktop-Chrome user agent gets a "open in app" holding page instead of a redirect, so ask as a phone.
    const r = await fetch(url, { method: 'GET', redirect: 'manual', signal: ac.signal, headers: { 'user-agent': UA_BROWSER, 'accept-language': 'en-US,en;q=0.9' } });
    const loc = r.headers.get('location');
    try { r.body && r.body.cancel && r.body.cancel(); } catch (e) {}
    return loc ? new URL(loc, url).toString() : '';
  } catch (e) { return ''; }
  finally { clearTimeout(t); }
}

const decode = s => String(s || '')
  .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
  .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');

function meta(html, key) {
  const re = new RegExp(`<meta[^>]+(?:property|name)=["']${key}["'][^>]*>`, 'i');
  const tag = (html.match(re) || [])[0]; if (!tag) return '';
  const m = tag.match(/content=["']([^"']*)["']/i) || tag.match(/content="([^"]*)"/i);
  return m ? decode(m[1]).trim() : '';
}

// TikTok makes automatic captions (speech-to-text) for many videos. They're listed in the
// video page's embedded data; fetch the best English track and flatten it to plain text.
function findSubtitles(html) {
  const grab = id => { const m = html.match(new RegExp('<script[^>]+id="' + id + '"[^>]*>([\\s\\S]*?)</script>')); try { return m ? JSON.parse(m[1]) : null; } catch (e) { return null; } };
  let item = null;
  const u = grab('__UNIVERSAL_DATA_FOR_REHYDRATION__');
  if (u) { const d = (u.__DEFAULT_SCOPE__ || {})['webapp.video-detail']; item = d && d.itemInfo && d.itemInfo.itemStruct; }
  if (!item) { const g = grab('SIGI_STATE'); if (g && g.ItemModule) item = Object.values(g.ItemModule)[0]; }
  if (!item) return { subs: [], desc: '' };
  const v = item.video || {};
  const subs = [...(v.subtitleInfos || []), ...((v.claInfo || {}).captionInfos || []).map(c => ({ LanguageCodeName: c.language, Url: c.url, Source: 'CLA' }))]
    .filter(x => x && (x.Url || x.url));
  return { subs, desc: item.desc || '' };
}
function vttToText(vtt) {
  const seen = new Set();
  return String(vtt || '').split(/\r?\n/)
    .filter(l => l && !/^WEBVTT|^NOTE|^\d+$|-->/.test(l.trim()))
    .map(l => l.replace(/<[^>]+>/g, '').trim()).filter(l => l && !seen.has(l) && seen.add(l)).join(' ');
}
// TikTok's full post data (caption, captions, video file, photo-mode images) is only in the desktop page; the
// video file needs that page's cookies. (The phone page and oEmbed no longer carry the caption.)
async function tiktokPage(videoUrl) {
  const ac = new AbortController(), t = setTimeout(() => ac.abort(), 9000);
  try {
    const r = await fetch(videoUrl, { signal: ac.signal, redirect: 'follow', headers: { 'user-agent': UA_DESKTOP, 'accept-language': 'en-US,en;q=0.9' } });
    const html = r.ok ? await r.text() : '';
    const cookie = (r.headers.getSetCookie ? r.headers.getSetCookie() : []).map(c => c.split(';')[0]).join('; ');
    const m = html.match(/<script[^>]+id="__UNIVERSAL_DATA_FOR_REHYDRATION__"[^>]*>([\s\S]*?)<\/script>/);
    let it = null; try { it = m && JSON.parse(m[1]).__DEFAULT_SCOPE__['webapp.video-detail'].itemInfo.itemStruct; } catch (e) {}
    if (!it) return { html, url: r.url };
    const v = it.video || {};
    return { html, url: r.url, desc: it.desc || '', author: (it.author && (it.author.nickname || it.author.uniqueId)) || '', cookie,
      video: v.downloadAddr || v.playAddr || '', sec: +v.duration || 0, cover: v.cover || v.originCover || '',
      images: ((it.imagePost && it.imagePost.images) || []).map(x => ((x.imageURL || {}).urlList || [])[0]).filter(Boolean).slice(0, 12),
      poi: (it.poi && [it.poi.name, it.poi.address].filter(Boolean).join(', ')) || '' };
  } catch (e) { return {}; } finally { clearTimeout(t); }
}
async function tiktokSpoken(videoUrl, html) {
  const p = html ? { ok: true, text: html } : await fetchText(videoUrl, UA_DESKTOP, 9000);
  if (!p.ok || !p.text) return { text: '', desc: '' };
  const { subs, desc } = findSubtitles(p.text);
  const rank = s => { const l = String(s.LanguageCodeName || s.language || '').toLowerCase(); return (l.startsWith('en') ? 0 : 2) + (s.Source === 'ASR' || s.Source === 'CLA' ? 0 : 1); };
  for (const sub of subs.sort((a, b) => rank(a) - rank(b)).slice(0, 2)) {
    const r = await fetchText(sub.Url || sub.url, UA_BROWSER, 7000, { referer: 'https://www.tiktok.com/' });
    const text = r.ok ? vttToText(r.text) : '';
    if (text) return { text: text.slice(0, 8000), desc };
  }
  return { text: '', desc };
}

// Pull whatever text and cover image we can from the post.
async function readPost(url) {
  const out = { source: 'link', text: [], image: '', images: [], author: '', finalUrl: url, spoken: '', pin: null };
  const host = (() => { try { return new URL(url).hostname; } catch (e) { return ''; } })();

  if (G.isGmaps(url)) {
    // Google Maps: one specific place. Follow the share link, then read the name, address and exact pin.
    out.source = 'gmaps';
    // Share links (maps.app.goo.gl/…) redirect to the full place link, which already has the name and exact pin.
    // Read the redirect itself rather than loading Google's (very heavy) map page.
    let final = url;
    for (let i = 0; i < 4 && !/\/maps\/(place|search)|[?&](q|query)=/i.test(final); i++) { const next = await nextHop(final); if (!next) break; final = next; }
    let g = G.parseUrl(final), qAddr = '';
    // Share links usually land on ?q=Name,+Street,+New+York,+NY+zip — the name and full address in one.
    if (!g.name && g.query && g.query.includes(',')) { const parts = g.query.split(','); g.name = parts[0].trim(); qAddr = parts.slice(1).join(',').trim(); }
    const enough = g.name && ((g.ll && g.exact) || qAddr);
    const r = enough ? { text: '', url: final } : await fetchText(final, UA_DESKTOP, 8000);
    if (r.url && r.url !== final && !g.name) { final = r.url; g = G.parseUrl(final); }
    if (!g.name && !g.query) {
      const m = r.text.match(/https:\/\/www\.google\.[a-z.]+\/maps\/place\/[^"'\s<\\]+/i);
      if (m) { final = decode(m[0]); const g2 = G.parseUrl(final); g = { ...g2, ll: g2.ll || g.ll, exact: g2.ll ? g2.exact : g.exact }; }
    }
    out.finalUrl = final;
    const title = G.splitTitle(meta(r.text, 'og:title') || decode((r.text.match(/<title[^>]*>([^<]*)<\/title>/i) || [])[1] || ''));
    const desc = meta(r.text, 'og:description');
    if (!g.ll && (g.name || title.name)) { const c = G.coordsFromHtml(r.text, meta(r.text, 'og:image')); if (c) { g.ll = c; g.exact = true; } }
    const name = title.name || g.name;
    if (name) out.text.push('Place name on Google Maps: ' + name);
    if (title.address || qAddr) out.text.push('Address on Google Maps: ' + (title.address || qAddr));
    if (g.query && !qAddr && g.query !== name) out.text.push('Google Maps search: ' + g.query);
    if (desc && !/^find local businesses/i.test(desc)) out.text.push('Google Maps listing: ' + desc);
    if (g.ll && Object.values(CITIES).some(c => inCityBox(g.ll.lat, g.ll.lng, c))) { out.pin = { ...g.ll, exact: g.exact }; out.text.push(`Pinned at: ${g.ll.lat.toFixed(5)}, ${g.ll.lng.toFixed(5)}`); }
    out.image = '';
  } else if (/tiktok\.com$/i.test(host) || /\.tiktok\.com$/i.test(host)) {
    out.source = 'tiktok';
    let u = url;
    if (/^(vm|vt)\./i.test(host) || /\/t\//.test(url)) { const r = await fetchText(url, UA_BROWSER); if (r.url) u = r.url; }
    out.finalUrl = u;
    // Photo posts (/photo/ID) come back empty from both oembed and the page; the same post read as /video/ID has
    // the caption and every photo. Keep the link as shared, read it as a video link.
    const read = u.replace(/\/photo\/(\d+)/, '/video/$1');
    const o = await fetchText('https://www.tiktok.com/oembed?url=' + encodeURIComponent(read.replace(/[?#].*$/, '')), UA_BROWSER);
    if (o.ok) { try { const j = JSON.parse(o.text); if (j.title) out.text.push(j.title); out.author = j.author_name || j.author_unique_id || ''; out.image = j.thumbnail_url || ''; } catch (e) {} }
    const tp = await tiktokPage(read);
    if (tp.url && /\/(video|photo)\//.test(tp.url) && read === u) out.finalUrl = tp.url;
    if (tp.desc && !out.text.includes(tp.desc)) out.text.unshift(tp.desc);
    if (tp.poi) out.text.push('Location tag: ' + tp.poi);
    if (tp.author && !out.author) out.author = tp.author;
    if (tp.images && tp.images.length) { out.images = tp.images; out.image = out.image || tp.images[0]; }
    else if (tp.video) { out.video = tp.video; out.videoSec = tp.sec; out.videoHeaders = { referer: 'https://www.tiktok.com/', cookie: tp.cookie, 'user-agent': UA_DESKTOP }; }
    if (!out.image && tp.cover) out.image = tp.cover;
    try { const sp = await tiktokSpoken(read, tp.html); out.spoken = sp.text; if (!out.text.length && sp.desc) out.text.push(sp.desc); } catch (e) {}
    if (!out.text.length) { const p = await fetchText(u, UA_BOT); const d = meta(p.text, 'og:description') || meta(p.text, 'description'); if (d) out.text.push(d); out.image = out.image || meta(p.text, 'og:image'); }
  } else if (/instagram\.com$|instagr\.am$/i.test(host)) {
    out.source = 'instagram';
    const m = url.match(/instagram\.com\/(?:[^/]+\/)?(p|reel|reels|tv)\/([A-Za-z0-9_-]+)/i);
    if (m) {
      const e = await fetchText(`https://www.instagram.com/${m[1] === 'reels' ? 'reel' : m[1]}/${m[2]}/embed/captioned/`, UA_BROWSER);
      const cap = (e.text.match(/<div class="Caption"[^>]*>([\s\S]*?)<div class="CaptionComments"/i) || e.text.match(/<div class="Caption"[^>]*>([\s\S]*?)<\/div>/i) || [])[1];
      if (cap) out.text.push(decode(cap.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, ' ')).replace(/[ \t]+/g, ' ').trim());
      const img = (e.text.match(/<img[^>]+class="EmbeddedMediaImage"[^>]+src="([^"]+)"/i) || [])[1]; if (img) out.image = decode(img);
      // Carousel posts: every photo's URL sits in the embed's data (escaped JSON), under edge_sidecar_to_children.
      // Places are often only named on the photos themselves, so all of them get read, not just the cover.
      const k = e.text.indexOf('edge_sidecar_to_children');
      if (k >= 0) {
        const un = x => x.replace(/\\+\//g, '/').replace(/\\+u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16))).replace(/&amp;/g, '&');
        // Each photo comes in several sizes: take the one closest to 1080 wide (the AI shrinks anything bigger anyway),
        // so a long carousel downloads and reads quickly. All photos up to 20 (the most the AI takes at full size).
        const pick = n => {
          const i = n.indexOf('display_resources'), list = i < 0 ? '' : n.slice(i, n.indexOf(']', i));
          const sizes = [...list.matchAll(/\\*"src\\*"\s*:\s*\\*"(https:.*?)\\*"\s*,\s*\\*"config_width\\*"\s*:\s*(\d+)/g)].map(m => ({ u: m[1], w: +m[2] }));
          const best = sizes.filter(r => r.w <= 1080).sort((a, b) => b.w - a.w)[0];
          return best && best.w >= 640 ? best.u : (n.match(/display_url\\*"\s*:\s*\\*"(https:.*?)\\*"/) || [])[1];
        };
        const nodes = e.text.slice(k).split(/\\*"node\\*"\s*:/).slice(1).filter(n => /display_url/.test(n));
        out.images = [...new Set(nodes.map(pick).filter(Boolean).map(un))].filter(u => /^https:\/\/[^/]*(cdninstagram\.com|fbcdn\.net)\//.test(u)).slice(0, 20);
        if (out.images.length && !out.image) out.image = out.images[0];
      } else if (/is_video\\*"\s*:\s*true/.test(e.text)) {
        // Reels: the places are often only said in the video or shown as text on screen, not in the caption.
        const un = x => x.replace(/\\+\//g, '/').replace(/\\+u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16))).replace(/&amp;/g, '&');
        const v = (e.text.match(/video_url\\*"\s*:\s*\\*"(https:.*?)\\*"/) || [])[1], dur = +((e.text.match(/video_duration\\*"\s*:\s*([\d.]+)/) || [])[1] || 0);
        if (v && /^https:\/\/[^/]*(cdninstagram\.com|fbcdn\.net)\//.test(un(v))) { out.video = un(v); out.videoSec = dur; }
      }
    }
    if (!out.text.length) { const p = await fetchText(url, UA_BOT); const d = meta(p.text, 'og:description') || meta(p.text, 'og:title'); if (d) out.text.push(d); out.image = out.image || meta(p.text, 'og:image'); }
  } else if (/threads\.(net|com)$/i.test(host)) {
    out.source = 'threads';
    const p = await fetchText(url, UA_BOT);
    if (p.url) out.finalUrl = p.url.replace(/[?#].*$/, '');
    const t = meta(p.text, 'og:title'); if (t) out.author = t;
    out.image = meta(p.text, 'og:image');
    // The post page no longer carries the post's text (no og:description). Its public embed does: the text and every
    // photo and video of the post. Share links (threads.com/share/…) redirect to the post first.
    const pm = (p.url || url).match(/threads\.(?:net|com)\/(@[\w.]+)\/post\/([A-Za-z0-9_-]+)/i) || (meta(p.text, 'og:url') || '').match(/threads\.(?:net|com)\/(@[\w.]+)\/post\/([A-Za-z0-9_-]+)/i);
    if (pm) {
      out.finalUrl = `https://www.threads.com/${pm[1]}/post/${pm[2]}`;
      const e = await fetchText(out.finalUrl + '/embed', UA_BROWSER);
      const bi = e.text.indexOf('<span class="BodyTextContainer">'), body = bi < 0 ? '' : e.text.slice(bi, e.text.indexOf('<div', bi));
      if (body) out.text.push(decode(body.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, ' ')).replace(/[ \t]+/g, ' ').trim());
      const media = e.text.slice(Math.max(0, e.text.indexOf('MediaContainer')));
      const ok = u => /^https:\/\/[^/]*(cdninstagram\.com|fbcdn\.net)\//.test(u);
      if (e.text.indexOf('MediaContainer') >= 0) {
        out.images = [...new Set([...media.matchAll(/<img class="img" src="([^"]+)"[^>]*height="300"/g)].map(m => decode(m[1])))].filter(ok).slice(0, 12);
        if (out.images.length) out.image = out.images[0];
        // A post that is only video: watch the first one (frames for on-screen text, speech-to-text).
        const v = (media.match(/<source src="([^"]+)"/) || [])[1];
        if (v && !out.images.length && ok(decode(v))) { out.video = decode(v); out.videoSec = 0; }
      }
    }
    if (!out.text.length) { const d = meta(p.text, 'og:description') || meta(p.text, 'description'); if (d) out.text.push(d); }
  } else {
    const p = await fetchText(url, UA_BROWSER);
    const t = meta(p.text, 'og:title') || decode((p.text.match(/<title[^>]*>([^<]*)<\/title>/i) || [])[1] || '');
    const d = meta(p.text, 'og:description') || meta(p.text, 'description');
    [t, d].filter(Boolean).forEach(x => out.text.push(x));
    out.image = meta(p.text, 'og:image');
  }
  out.text = out.text.map(s => s.slice(0, 4000));
  if (out.image && !/^https:\/\//i.test(out.image)) out.image = '';
  return out;
}

// Pin a found place with Google's place search (when GOOGLE_MAPS_API_KEY is set), so the app doesn't have to
// geocode it: Google knows businesses by name (stalls in food halls too), where an address search often doesn't.
// Google always answers with its best guess, so p.match says what it found ({ name, address, same }). When `same` is
// false, the app asks before it uses the pin (pinCheck in src/logic.js, which also checks the neighborhood).
async function pinPlace(p, city) {
  const key = process.env.GOOGLE_MAPS_API_KEY; if (!key || !p || !p.name) return;
  const c = city.box ? city : CITIES.nyc, b = c.box;
  const search = async q => {
    try {
      const ac = new AbortController(), t = setTimeout(() => ac.abort(), 6000);
      const r = await fetch('https://places.googleapis.com/v1/places:searchText', { method: 'POST', signal: ac.signal,
        headers: { 'content-type': 'application/json', 'X-Goog-Api-Key': key, 'X-Goog-FieldMask': 'places.displayName,places.location,places.formattedAddress' },
        body: JSON.stringify({ textQuery: q, pageSize: 3, languageCode: 'en', ...(c.any ? {} : { locationRestriction: { rectangle: { low: { latitude: b[0], longitude: b[1] }, high: { latitude: b[2], longitude: b[3] } } } }) }) });
      clearTimeout(t);
      return (r.ok ? (await r.json()).places || [] : []).filter(g => g.location && inCityBox(g.location.latitude, g.location.longitude, c));
    } catch (e) { return []; }
  };
  // Chains have several branches: when the post gives a street address, the match must be at that street number,
  // otherwise pin the address itself.
  const num = (String(p.address || '').match(/^\s*(\d+[A-Za-z]?)\b/) || [])[1];
  const atNum = g => !!num && new RegExp('(^|[\\s,])' + num + '\\b').test(g.formattedAddress || '');
  const named = g => likelyName(p.name, g.displayName && g.displayName.text);
  const got = await search([p.name, p.address, p.neighborhood, c.pin || c.name].filter(Boolean).join(', '));
  // The same request brings a few results for the same price: take one with the post's name (and street number) if there is one.
  let g = got.find(x => named(x) && (!num || atNum(x))) || got.find(atNum) || got.find(named) || got[0], byAddress = false;
  if (g && num && !atNum(g)) { g = (await search([p.address, p.neighborhood, c.pin || c.name].filter(Boolean).join(', ')))[0]; byAddress = true; }
  if (!g) return;
  p.lat = +g.location.latitude.toFixed(6); p.lng = +g.location.longitude.toFixed(6);
  // A pin on the post's own street address is right whatever Google calls the place.
  if (!byAddress) p.match = { name: (g.displayName && g.displayName.text) || '', address: String(g.formattedAddress || '').split(',')[0], same: named(g) || atNum(g) };
}

const TOOL = {
  name: 'save_places',
  description: 'Record every specific, visitable place in New York City that the post mentions or shows.',
  input_schema: {
    type: 'object',
    properties: {
      places: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            name: { type: 'string', description: 'The place’s proper business name, as it is known (e.g. "Devoción", "Thai Diner"). No emojis.' },
            category_id: { type: ['string', 'null'], description: 'Best-matching id from the provided category list, or null if none fits.' },
            neighborhood: { type: ['string', 'null'], description: 'NYC neighborhood (e.g. "Williamsburg", "Nolita"), if stated or well known.' },
            address: { type: ['string', 'null'], description: 'Street address or cross streets if stated or well known; otherwise null.' },
            price: { type: ['integer', 'null'], description: 'For restaurants/bars only: 1=$ (under $20), 2=$$ ($20-40), 3=$$$ ($40-80), 4=$$$$ ($80+) per person. Null if unknown.' },
            note: { type: 'string', description: 'One short line on why to go, taken from the post (the dishes go in must_order). Title Case Each Word, like the app’s style. Empty string if nothing useful.' },
            note_zh: { type: 'string', description: 'The same note written in Hong Kong Cantonese (colloquial written Cantonese, Traditional Chinese characters, e.g. 「必食流心芝士撻」). Keep business and dish names that are normally said in English in English. Empty string if note is empty.' },
            must_order: { type: 'array', items: { type: 'string' }, description: 'The specific dishes, drinks or products the post says to get at THIS place, as named in the post (shown, said or written), most hyped first. Short names in Title Case, e.g. "Vodka Pizza", "Pistachio Croissant". Max 5. Empty if the post doesn’t single any out.' },
            must_order_zh: { type: 'array', items: { type: 'string' }, description: 'The same items as must_order, same order, written the way a Hong Kong menu or Cantonese speaker would name them in Traditional Chinese (e.g. "菠蘿包", "凍檸茶"). Keep a name in English when that is how it is known.' },
            event: { type: ['object', 'null'], description: 'Only when the post is about a dated, one-off or limited-time happening at this place (a pop-up, market, supper club, festival, sample sale, opening party, holiday market, limited menu). Null for an ordinary place.',
              properties: {
                name: { type: 'string', description: 'Short event name in Title Case, e.g. "Holiday Market", "Croissant Pop-Up". Not the place name.' },
                start_date: { type: ['string', 'null'], description: 'First day, YYYY-MM-DD. Work out relative dates ("this Saturday") from today\'s date given above. Null if unknown.' },
                end_date: { type: ['string', 'null'], description: 'Last day, YYYY-MM-DD, if it runs several days; otherwise null.' },
                time: { type: ['string', 'null'], description: 'Start time or hours as said, e.g. "7 PM" or "11 AM–5 PM". Null if not said.' }
              },
              required: ['name', 'start_date', 'end_date', 'time'] },
            confidence: { type: 'string', enum: ['high', 'medium', 'low'] },
            booking_url: { type: ['string', 'null'], description: 'This place’s reservation link (Resy, OpenTable, Tock, SevenRooms, Chope), copied exactly from the "Booking links in the post" list. Null if none there is for this place. Never make one up.' }
          },
          required: ['name', 'category_id', 'neighborhood', 'address', 'price', 'note', 'note_zh', 'must_order', 'must_order_zh', 'event', 'confidence', 'booking_url']
        }
      },
      summary: { type: 'string', description: 'A few words on what the post is about.' }
    },
    required: ['places', 'summary']
  }
};

// Fetch a post's photos here and send them inline: Instagram's image servers don't always answer other fetchers.
async function photosB64(urls) {
  const got = await Promise.all(urls.map(async u => {
    const ac = new AbortController(), t = setTimeout(() => ac.abort(), 7000);
    try {
      const r = await fetch(u, { signal: ac.signal, headers: { 'user-agent': UA_BROWSER, accept: 'image/avif,image/webp,image/jpeg,*/*' } });
      const type = (r.headers.get('content-type') || '').split(';')[0];
      if (!r.ok || !/^image\/(jpeg|png|webp|gif)$/.test(type)) return null;
      const buf = Buffer.from(await r.arrayBuffer()); if (buf.length > 3.5e6) return null;
      return { type: 'image', source: { type: 'base64', media_type: type, data: buf.toString('base64') } };
    } catch (e) { return null; } finally { clearTimeout(t); }
  }));
  return got.filter(Boolean);
}

// Watch an Instagram reel from its link: download the video, take a few evenly spaced frames (for on-screen text)
// and transcribe what's said. Frames need ffmpeg (the ffmpeg-static package); without it, only the speech is used.
async function watchVideo(url, sec, headers) {
  const fs = require('fs'), os = require('os'), path = require('path'), { execFile } = require('child_process');
  const ac = new AbortController(), t = setTimeout(() => ac.abort(), 15000);
  let buf;
  try { const r = await fetch(url, { signal: ac.signal, headers: headers || { 'user-agent': UA_BROWSER } }); if (!r.ok) return null; buf = Buffer.from(await r.arrayBuffer()); }
  catch (e) { return null; } finally { clearTimeout(t); }
  if (!buf || buf.length < 10000 || buf.length > 60e6) return null;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'reel-')), mp4 = path.join(dir, 'v.mp4'); fs.writeFileSync(mp4, buf);
  let ff = null; try { ff = require('ffmpeg-static'); if (ff && !fs.existsSync(ff)) ff = null; } catch (e) {}
  const run = args => new Promise(res => execFile(ff, args, { timeout: 20000 }, err => res(!err)));
  const frames = [];
  let audio = buf.length <= 24e6 ? { data: buf, type: 'video/mp4', name: 'clip.mp4' } : null;
  if (ff) {
    const d = sec > 1 ? sec : 30, n = Math.max(6, Math.min(12, Math.round(d / 5)));   // about one frame every 5 seconds
    await Promise.all([
      run(['-y', '-i', mp4, '-vf', `fps=${(n / d).toFixed(4)},scale=512:-2`, '-frames:v', String(n), '-q:v', '5', path.join(dir, 'f%02d.jpg')]),
      run(['-y', '-i', mp4, '-vn', '-ac', '1', '-ar', '16000', '-b:a', '48k', path.join(dir, 'a.mp3')])
    ]);
    fs.readdirSync(dir).filter(f => /^f\d+\.jpg$/.test(f)).sort().forEach(f => frames.push(fs.readFileSync(path.join(dir, f)).toString('base64')));
    const a = path.join(dir, 'a.mp3'); if (fs.existsSync(a) && fs.statSync(a).size > 2000) audio = { data: fs.readFileSync(a), type: 'audio/mpeg', name: 'clip.mp3' };
  }
  let spoken = '';
  if (audio && process.env.OPENAI_API_KEY) {
    for (const model of [process.env.OPENAI_TRANSCRIBE_MODEL || 'gpt-4o-mini-transcribe', 'whisper-1']) {
      try {
        const form = new FormData();
        form.append('file', new Blob([audio.data], { type: audio.type }), audio.name); form.append('model', model); form.append('response_format', 'json');
        form.append('prompt', 'A short food, shopping and wellness video. Expect names of restaurants, cafes, bakeries, bars, shops, spas, streets and neighborhoods.');
        const r = await fetch('https://api.openai.com/v1/audio/transcriptions', { method: 'POST', headers: { authorization: 'Bearer ' + process.env.OPENAI_API_KEY }, body: form });
        const j = await r.json().catch(() => ({})); if (r.ok) { spoken = String(j.text || '').trim(); break; }
      } catch (e) {}
    }
  }
  try { fs.rmSync(dir, { recursive: true, force: true }); } catch (e) {}
  return { frames, spoken };
}

// The person's map may be set to another city than the post's (someone in NYC saving a Hong Kong trip, or the
// picker left on Toronto). Then still list the places and say which city, so the app can offer to switch.
const OTHER_CITY = c => `\n\nThe person's map is currently set to ${(c && c.name) || 'New York City'}. The app also supports New York City, Singapore, Hong Kong, Toronto, Hamilton (Ontario), Burlington (Ontario), London (UK), Tokyo (tyo, with Yokohama and Kawasaki), Taipei (tpe, with New Taipei), Boston, the San Francisco Bay Area (sf) and Washington DC (with Arlington, Alexandria and the close Maryland suburbs), and New Jersey (the whole state: Jersey City, Hoboken, Newark, Montclair, Princeton, the Jersey Shore), and keeps spots for these Coming Soon cities: Philadelphia (phl), Chicago (chi), Los Angeles (la), Miami (mia), Austin (atx) and Seattle (sea). New Jersey is never New York City. If the places in this post are clearly in one of those other cities, list them anyway (overriding any rule above that limits places to ${(c && c.name) || 'New York City'}) and set post_city to that city. Always set post_city.`;

// Added after localizing, so the city names in it stay as written.
const withPostCity = t => { t.input_schema.properties.post_city = { type: 'string', enum: ['nyc', 'sg', 'hk', 'to', 'ham', 'bur', 'ldn', 'tyo', 'tpe', 'bos', 'dc', 'nj', 'phl', 'chi', 'la', 'sf', 'mia', 'atx', 'sea', 'other', 'unknown'], description: 'Which city the places are in: nyc (New York City, the five boroughs only), sg (Singapore), hk (Hong Kong), to (Toronto), ham (Hamilton, Ontario, including Dundas, Ancaster and Stoney Creek), bur (Burlington, Ontario), ldn (London, England: anywhere in Greater London), tyo (Tokyo, Japan, including Yokohama and Kawasaki), tpe (Taipei, Taiwan, including New Taipei), dc (Washington, DC, including Arlington, Alexandria and the close Maryland suburbs), bos (Boston, including Cambridge, Somerville and Brookline), nj (anywhere in New Jersey, including Jersey City, Hoboken, Newark and Princeton), phl (Philadelphia), chi (Chicago), la (Los Angeles), sf (San Francisco, Oakland, Berkeley), mia (Miami), atx (Austin), sea (Seattle), other, or unknown.' }; t.input_schema.required = [...t.input_schema.required, 'post_city']; return t; };

// Reservation links (Resy, OpenTable, Tock, SevenRooms, Chope) that appear in the post or the notes. Only these
// can be saved as a spot's booking link, so the AI can't invent one.
const BOOK_RE = /\bhttps?:\/\/(?:[\w-]+\.)*(?:resy\.com|opentable\.[a-z.]{2,6}|exploretock\.com|tock\.com|sevenrooms\.com|chope\.co)\/[^\s"'<>)\]]*/gi;
const bookingLinks = (post, notes) => { const all = [post.finalUrl || '', ...(post.text || []), notes || ''].join(' ').match(BOOK_RE) || [];
  return [...new Set(all.map(u => u.replace(/[.,!?]+$/, '')))].slice(0, 12); };

// Second pass when the post, its photos and what's said name no place: search the web with the post's clues.
// (Comments can't be read: Instagram, TikTok and Threads show logged-out visitors only the comment count.)
const SEARCH_NOTE = `

A first read of this post found no named place. Now use web_search to work out which specific place it is, from every clue in the post: the area or street, the kind of food or shop, anything said or shown (signs, menus, cups, bags, receipts), "new", "famous in Korea", the creator's handle, hashtags. Search in the post's own language too (e.g. Cantonese for Hong Kong posts). Only save a place when the search clearly confirms it matches the clues; set confidence to medium or low, never high. If you can't confirm one, save an empty places list.`;

async function askClaude({ post, notes, transcript, frames, categories, neighborhoods, withImage, city, search }) {
  const cats = (categories || []).map(c => `- ${c.id}: ${c.name}`).join('\n');
  const hoods = (neighborhoods || []).slice(0, 400).join(', ');
  const isMap = post.source === 'gmaps';
  const lines = [
    `Platform: ${post.source}`, post.author ? `Posted by: ${post.author}` : '', `Link: ${post.finalUrl}`,
    post.images && post.images.length > 1 ? `The post has ${post.images.length} photos (attached in order).` : '',
    post.text.length ? `Post text:\n${post.text.join('\n---\n')}` : (post.source === 'video' ? '' : 'Post text: (could not be read)'),
    post.spoken ? `What is said in the video (TikTok auto-captions, may have spelling mistakes):\n${post.spoken}` : '',
    transcript ? `What is said in the video (speech-to-text; place names may be misspelled, so correct them to the real business name when you recognize it):\n${transcript}` : '',
    notes ? `Extra notes the user typed:\n${notes}` : '',
    bookingLinks(post, notes).length ? `Booking links in the post (match each to its place for booking_url):\n${bookingLinks(post, notes).join('\n')}` : ''
  ].filter(Boolean).join('\n\n');
  const content = [];
  // Photos are downloaded once per read and reused by the web-search pass.
  const many = withImage && post.images && post.images.length > 1 ? (post._photos || (post._photos = await photosB64(post.images))) : [];
  post.photosSent = many.length;
  if (many.length) many.forEach(b => content.push(b));
  else if (withImage && post.image) content.push({ type: 'image', source: { type: 'url', url: post.image } });
  (frames || []).forEach(b64 => content.push({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: b64 } }));
  content.push({ type: 'text', text: localize(isMap ?
`This is a Google Maps link to one specific NYC place. Identify it so it can be saved to a personal "places to visit" map.

${lines}

Category list (use these ids for category_id):
${cats}

Neighborhood names the app knows (prefer one of these spellings): ${hoods}

Rules:
- Return exactly one place: the one this link points to, with its proper business name.
- Use the Google Maps address as the address (street part only, e.g. "69 Grand St"), if given.
- Work out the neighborhood from the address or the pinned coordinates.
- Pick the category, price and a short note (what it's known for or what to order) from your own knowledge of the place; leave price null and note empty if you don't know it.
Call save_places with the result.` :
`Find the NYC places (restaurants, cafes, bakeries, bars, shops, markets and similar) mentioned in this social media post, so they can be saved to a personal "places to visit" map.

${lines}

Category list (use these ids for category_id):
${cats}

Neighborhood names the app knows (prefer one of these spellings): ${hoods}

Rules:
- Only include real, specific places a person could walk into. Skip general areas, dishes, brands without a storefront, and the creator's own name.
- Use text visible in the images too (every photo of the post, the cover image and video frames): creators often put the place name on screen. When the post has several photos, look at each one: list posts usually show one place per photo, named in the photo's text, a sign or a location tag.
- Spoken words are often the main source; listen for "this is", "go to", "called", and street names.
- Events count too: a pop-up, market, supper club or festival is saved at the place where it happens, with event filled in. Today is ${new Date().toISOString().slice(0, 10)}.
- If the post names a place but not where it is, fill neighborhood and address from your own knowledge only when you are confident; otherwise null.
- If nothing identifiable is mentioned, return an empty places list.
Call save_places with the result.`, city) + OTHER_CITY(city) + (search ? SEARCH_NOTE : '') });

  const tool = withPostCity(localizeObj(TOOL, city));
  const call = async (messages, tools, tool_choice) => {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({ model: MODEL, max_tokens: 3000, tools, ...(tool_choice ? { tool_choice } : {}), messages })
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const err = new Error((j.error && j.error.message) || ('AI request failed (' + r.status + ')')); err.status = r.status; throw err; }
    return j;
  };
  if (!search) {
    const j = await call([{ role: 'user', content }], [tool], { type: 'tool', name: 'save_places' });
    const use = (j.content || []).find(b => b.type === 'tool_use');
    return use ? use.input : { places: [], summary: '' };
  }
  // Web-search pass (same as Find What To Order in _order.js): the AI may search, then must call save_places.
  const messages = [{ role: 'user', content }];
  for (let turn = 0; turn < 3; turn++) {
    const j = await call(messages, [{ type: 'web_search_20250305', name: 'web_search', max_uses: 3 }, tool]);
    const use = (j.content || []).find(b => b.type === 'tool_use' && b.name === 'save_places');
    if (use) return use.input;
    messages.push({ role: 'assistant', content: j.content });
    if (j.stop_reason !== 'pause_turn') messages.push({ role: 'user', content: 'Now call save_places (an empty places list if the search didn’t confirm a specific place).' });
  }
  return { places: [], summary: '' };
}

module.exports = async (req, res) => {
  if (cors(req, res)) return;
  // GET ?probe=1: is video watching available (ffmpeg bundled, speech-to-text set up)? No sign-in needed; reveals nothing secret.
  if (req.method === 'GET' && /[?&]probe=1/.test(req.url || '')) { let ff = false; try { ff = require('fs').existsSync(require('ffmpeg-static')); } catch (e) {} return send(res, 200, { ffmpeg: ff, speech: !!process.env.OPENAI_API_KEY }); }
  if (req.method !== 'POST') return send(res, 405, { error: 'Use POST.' });
  if (!process.env.ANTHROPIC_API_KEY) return send(res, 503, { error: 'AI isn’t set up yet. Add ANTHROPIC_API_KEY in Vercel.' });

  let body; try { body = await readJson(req); } catch (e) { return send(res, 400, { error: 'Bad request.' }); }
  // From the iPhone's share sheet: no sign-in, only this phone's share key (see share.js).
  if (body && body.share_key) return require('./_share')(req, res, body, extractCore);
  if (!(await requireUser(req, res))) return;
  if (!(await aiGate(req, res))) return; // Spotted In Plus: free AI reads a month (api/_plus.js)
  const [status, json] = await extractCore(body);
  send(res, status, json);
};

// Reads a link (or notes, a transcript or video frames) and returns [status, { places, city, … }].
async function extractCore(body) {
  const url = String(body.url || '').trim(), notes = String(body.notes || '').slice(0, 3000);
  const transcript = String(body.transcript || '').slice(0, 20000);
  const frames = (Array.isArray(body.frames) ? body.frames : []).filter(f => typeof f === 'string' && /^[A-Za-z0-9+/=]+$/.test(f) && f.length < 900000).slice(0, 4);
  const hasLink = /^https?:\/\//i.test(url);
  if (!hasLink && !notes && !transcript && !frames.length) return [400, { error: 'Paste a link or pick a video first.' }];

  const t0 = Date.now();
  // One line per read in Vercel's runtime logs (no caption text or user info), so a post that fails can be traced.
  const log = (what, extra) => { try { console.log('[extract] ' + JSON.stringify({ what, source: post.source, link: (post.finalUrl || '').replace(/[?#].*$/, '').slice(0, 120),
    text: post.text.length, images: (post.images || []).length, photos: post.photosSent || 0, video: !!post.video, ms: Date.now() - t0, ...extra })); } catch (e) {} };
  const post = hasLink ? await readPost(url) : { source: transcript || frames.length ? 'video' : 'notes', text: [], image: '', author: '', finalUrl: '', spoken: '' };
  let vFrames = [], vSpoken = '';
  if (post.video && !transcript && !frames.length) { const w = await watchVideo(post.video, post.videoSec, post.videoHeaders).catch(() => null); if (w) { vFrames = w.frames; vSpoken = w.spoken; } }
  if (!post.text.length && !post.spoken && !post.image && !notes && !transcript && !frames.length) {
    log('unreadable');
    return [200, { places: [], readable: false, source: post.source, message: 'Couldn’t read this post. Paste the caption into Notes and tap Fill again.' }];
  }
  try {
    let out;
    const args = { post, notes, transcript: transcript || vSpoken, frames: frames.length ? frames : vFrames, categories: body.categories, neighborhoods: body.neighborhoods, city: cityFor(body.city) };
    try { out = await askClaude({ ...args, withImage: true }); }
    catch (e) { if (post.image && e.status === 400) out = await askClaude({ ...args, withImage: false }); else throw e; }
    let places = (out.places || []).filter(p => p && p.name).slice(0, 12);
    // Nothing named: search the web with the post's clues (not for Google Maps links, notes-only or empty reads).
    if (!places.length && post.source !== 'gmaps' && (post.text.length || post.spoken || transcript || vSpoken || post.image) && Date.now() - t0 < 25000) {
      try { const s2 = await askClaude({ ...args, withImage: true, search: true }); const found = (s2.places || []).filter(p => p && p.name).slice(0, 12);
        if (found.length) { out = s2; places = found; out.searched = true; } } catch (e) { log('search-error', { error: String(e.message || e).slice(0, 200) }); }
    }
    // Keep a booking link only if it really was in the post; a link pasted straight from a booking site goes on its one place.
    const links = bookingLinks(post, notes);
    places.forEach(p => { if (!p.booking_url || !links.includes(String(p.booking_url).replace(/[.,!?]+$/, ''))) p.booking_url = null; });
    if (places.length === 1 && !places[0].booking_url && BOOK_RE.test(post.finalUrl || '')) places[0].booking_url = links[0] || null;
    BOOK_RE.lastIndex = 0;
    if (post.source === 'gmaps') {
      places = places.slice(0, 1);
      if (places[0] && post.pin) Object.assign(places[0], { lat: post.pin.lat, lng: post.pin.lng });
    }
    // Which city the spots are in: the Google Maps pin's city, else what the AI said.
    const hereCity = CITIES[body.city] ? body.city : 'nyc';
    // A Google Maps pin decides by its coordinates (New Jersey is never NYC); otherwise the AI's answer.
    let postCity = post.pin ? cityAt(post.pin.lat, post.pin.lng) : CITIES[out.post_city] ? out.post_city : null;
    await Promise.all(places.filter(p => p.lat == null).map(p => pinPlace(p, CITIES[postCity || hereCity])));
    log('done', { searched: !!out.searched, places: places.length, pinned: places.filter(p => p.lat != null).length, city: postCity || hereCity });
    return [200, { places, city: postCity || hereCity, summary: out.summary || '', readable: post.text.length > 0, heard: !!(post.spoken || transcript || vSpoken), source: post.source,
      message: places.length ? '' : 'No specific places in this post. Add it by name instead.' }];
  } catch (e) {
    log('ai-error', { status: e.status || 0, error: String(e.message || e).slice(0, 300) });
    return [502, { error: 'AI couldn’t read it right now. ' + (e.message || 'Try Again') }];
  }
}
module.exports.extractCore = extractCore; module.exports.pinPlace = pinPlace;
module.exports.readPost = readPost; module.exports.watchVideo = watchVideo;
