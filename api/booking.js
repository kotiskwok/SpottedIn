// POST /api/booking  { name, address?, area?, city, ll?: [lat, lng], src? }
//   → { url, platform } | { url: null, reason }
// Finds the ONE real reservation page for a restaurant (its Resy, OpenTable, Tock, SevenRooms, Chope… page, or the
// booking page on its own website), so the place card never offers a guess. Steps:
//   1. Google Places (if GOOGLE_MAPS_API_KEY is set): its website, and whether Google says it takes reservations.
//   2. Its own pages (api/_bookfind.js): the website and its Reservations page, its Instagram bio link and
//      link-in-bio pages (Linktree, Beacons…). `src` is the post the spot was saved from: its author and @mentions
//      that match the name are tried as the restaurant's Instagram. A booking link found there is used as is.
//   3. Otherwise Claude with web search and web fetch looks for it and must show where it came from: the link is kept
//      only if it appeared in a search result, in a page it opened, or among the links found in step 2, and is on a
//      booking site or the restaurant's own website.
// { kind: 'order', … } instead asks what to order at a spot (see _order.js).
// Only signed-in users of this app can call it. Costs a few cents, so the app calls it on a tap and saves the answer.

const { placesKey } = require('./_places');
const { cors, send, requireUser, readJson, cityFor } = require('./_shared');
const { aiGate } = require('./_plus');
const { crawlBooking, venueLink, PLATFORM, host, root } = require('./_bookfind');
const MODEL = process.env.ANTHROPIC_MODEL || 'claude-haiku-5-5';

const norm = u => String(u || '').replace(/[?#].*$/, '').replace(/\/+$/, '').replace(/^https?:\/\/(www\.)?/i, '').toLowerCase();

const TOOL = {
  name: 'booking_link',
  description: 'Record the restaurant’s own online reservation page, or null if it has none.',
  input_schema: {
    type: 'object',
    properties: {
      url: { type: ['string', 'null'], description: 'The exact reservation page URL for THIS restaurant (this location), copied from a search result or a page you opened. Null if it doesn’t take online reservations or you couldn’t find its page.' },
      takes_reservations: { type: 'string', enum: ['yes', 'no', 'unknown'], description: 'Whether the restaurant takes reservations at all (no = walk-in only).' }
    },
    required: ['url', 'takes_reservations']
  }
};

async function googleInfo(body, city) {
  const key = placesKey(); if (!key) return null;
  const q = [body.name, body.address || body.area, city.name].filter(Boolean).join(', ');
  const req = { textQuery: q, pageSize: 1, languageCode: 'en' };
  if (body.ll) req.locationBias = { circle: { center: { latitude: body.ll[0], longitude: body.ll[1] }, radius: 500 } };
  const ac = new AbortController(); const t = setTimeout(() => ac.abort(), 7000);
  try {
    const r = await fetch('https://places.googleapis.com/v1/places:searchText', { method: 'POST', signal: ac.signal,
      headers: { 'content-type': 'application/json', 'X-Goog-Api-Key': key, 'X-Goog-FieldMask': 'places.websiteUri,places.reservable,places.businessStatus' }, body: JSON.stringify(req) });
    if (!r.ok) return null; const p = ((await r.json()).places || [])[0]; return p || null;
  } catch (e) { return null; } finally { clearTimeout(t); }
}

module.exports = async (req, res) => {
  if (cors(req, res)) return;
  if (req.method !== 'POST') return send(res, 405, { error: 'Use POST.' });
  if (!process.env.ANTHROPIC_API_KEY) return send(res, 503, { error: 'AI isn’t set up yet. Add ANTHROPIC_API_KEY in Vercel.' });
  const started = Date.now();
  if (!(await requireUser(req, res))) return;
  if (!(await aiGate(req, res))) return; // Spotted In Plus: free AI reads a month (api/_plus.js)
  let body; try { body = await readJson(req); } catch (e) { return send(res, 400, { error: 'Bad request.' }); }
  if (body && body.kind === 'order') return require('./_order')(res, body);
  const clip = (s, n) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n);
  body = { name: clip(body.name, 100), address: clip(body.address, 120), area: clip(body.area, 60), city: body.city,
    ll: Array.isArray(body.ll) && body.ll.length === 2 && body.ll.every(Number.isFinite) ? body.ll : null,
    src: /^https:\/\/(www\.)?instagram\.com\//i.test(String(body.src || '')) ? String(body.src).slice(0, 300) : '' };
  if (body.name.length < 2) return send(res, 400, { error: 'Missing the restaurant’s name.' });
  const city = cityFor(body.city);

  const g = await googleInfo(body, city);
  if (g && g.reservable === false) return send(res, 200, { url: null, reason: 'walkin' });
  const site = g && g.websiteUri ? g.websiteUri : '', siteRoot = site ? root(host(site)) : '';

  // A website that is itself a booking page (some restaurants list their Resy or SevenRooms page as their website).
  if (site && venueLink(site)) return send(res, 200, { url: site, platform: PLATFORM(host(site)), via: 'google' });

  // Their own pages first: website, Instagram bio link, link-in-bio pages.
  let crawl = null;
  try { crawl = await crawlBooking({ name: body.name, site, srcUrl: body.src, deadline: 14000 }); } catch (e) { crawl = null; }
  if (crawl && crawl.url) return send(res, 200, { url: crawl.url, platform: crawl.platform, via: crawl.via });
  const cands = (crawl && crawl.candidates) || [], handles = (crawl && crawl.igHandles) || [];

  const prompt = `Find the online reservation page for this restaurant:
${body.name}${body.address ? ', ' + body.address : ''}${body.area ? ' (' + body.area + ')' : ''}, ${city.name}
${site ? 'Its website: ' + site : ''}${handles.length ? '\nIts Instagram: ' + handles.map(h => 'https://www.instagram.com/' + h + '/').join(' ') : ''}
${cands.length ? 'Booking links found on its own pages (one of these may be it, or they may be for sister restaurants):\n' + cands.join('\n') + '\n' : ''}
Look for the page where people book a table at THIS restaurant, at this location: usually its Resy, OpenTable, Tock, SevenRooms${/^(sg|hk)$/.test(body.city || '') ? ', Chope, TableCheck' : body.city === 'tyo' ? ', TableCheck, Omakase, Tabelog' : body.city === 'tpe' ? ', inline, EZTABLE' : ''} page, or the reservations page on its own website (the booking button there often links to one of those).
Where to look: search the web; open its website and its Reservations page; many restaurants only put the booking link in their Instagram bio, often through a Linktree or similar link-in-bio page, so search for its Instagram or Linktree and open those too.
Rules:
- Only a link you actually saw in a search result or on a page you opened. Never build or guess a URL.
- It must be for this exact restaurant and location, not a sister restaurant, another branch or a list article.
- If it is walk-in only, or you can't find its booking page, return null.
Call booking_link with the result.`;

  try {
    const W = u => String(u || '').trim().toLowerCase().replace(/^https?:\/\/(www\.)?/, '').replace(/\/+$/, '');
    const messages = [{ role: 'user', content: prompt }], seen = new Set(cands.map(norm)), seenWhole = new Set(cands.map(W));
    let pages = cands.join(' ');
    let out = null;
    for (let turn = 0; turn < 3 && !out; turn++) {
      const ms = 53000 - (Date.now() - started); if (ms < 8000) break;
      const ac = new AbortController(), tm = setTimeout(() => ac.abort(), ms);
      const r = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST', signal: ac.signal,
        headers: { 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
        body: JSON.stringify({ model: MODEL, max_tokens: 1200, tools: [{ type: 'web_search_20250305', name: 'web_search', max_uses: 3 }, { type: 'web_fetch_20250910', name: 'web_fetch', max_uses: 3, max_content_tokens: 12000 }, TOOL], messages })
      });
      const j = await r.json().catch(() => ({})); clearTimeout(tm);
      if (!r.ok) return send(res, 502, { error: 'Couldn’t look it up right now. Try again?' });
      (j.content || []).forEach(b => {
        if (b.type === 'web_search_tool_result' && Array.isArray(b.content)) b.content.forEach(x => { if (x && x.url) { seen.add(norm(x.url)); seenWhole.add(W(x.url)); } });
        // Pages it opened: the link must appear in the page's text (a Linktree or the restaurant's site).
        if (b.type === 'web_fetch_tool_result' && b.content && b.content.type === 'web_fetch_result') {
          const d = b.content.content, src = d && d.source;
          pages += ' ' + (src && typeof src.data === 'string' ? src.data : typeof (d && d.text) === 'string' ? d.text : JSON.stringify(d || '')).slice(0, 400000);
        }
      });
      const use = (j.content || []).find(b => b.type === 'tool_use' && b.name === 'booking_link');
      if (use) { out = use.input; break; }
      if (j.stop_reason === 'pause_turn') { messages.push({ role: 'assistant', content: j.content }); continue; }
      messages.push({ role: 'assistant', content: j.content }, { role: 'user', content: 'Now call booking_link (url null if you found no booking page).' });
    }
    const url = out && typeof out.url === 'string' && /^https:\/\//i.test(out.url.trim()) ? out.url.trim() : '';
    const h = host(url);
    // Keep it only if it's a booking site or the restaurant's own site, and it really came from the search (or its own site).
    const okHost = h && (venueLink(url) || (siteRoot && root(h) === siteRoot));
    // In a page it opened: the whole link (with its ?rid= or #venue part, if any) must be in that page's text.
    const flat = pages.toLowerCase().replace(/\\\//g, '/').replace(/&amp;/g, '&'), whole = url.toLowerCase().replace(/^https?:\/\/(www\.)?/, '').replace(/\/+$/, '');
    const inSearch = /[?#].*\d/.test(url) ? seenWhole.has(whole) // an id in the link (?rid=123, #venue=…) must match exactly
      : [...seen].some(s => s === norm(url) || norm(url).startsWith(s + '/') || s.startsWith(norm(url) + '/'));
    const found = url && (inSearch || flat.includes(whole) || (siteRoot && root(h) === siteRoot));
    if (okHost && found) return send(res, 200, { url, platform: PLATFORM(h) });
    return send(res, 200, { url: null, reason: out && out.takes_reservations === 'no' ? 'walkin' : 'notfound' });
  } catch (e) {
    if (e && e.name === 'AbortError') return send(res, 200, { url: null, reason: 'notfound' });
    return send(res, 502, { error: 'Couldn’t look it up right now. Try again?' });
  }
};
