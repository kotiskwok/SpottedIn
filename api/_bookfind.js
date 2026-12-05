// Looks for a restaurant's booking link on pages it runs itself, before any AI search:
// its website (and that site's Reservations page), its Instagram bio link, and link-in-bio pages
// (Linktree, Beacons, linkin.bio…). A link found this way is the restaurant's own, so it needs no citation.
// Used by api/booking.js. Every fetch is short and capped, so the whole crawl stays under ~15 s.

const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';

// Booking platforms. A link counts only if it points at one venue (see venuePath), not the platform's home page.
const BOOK_HOSTS = /(^|\.)(resy\.com|opentable\.[a-z.]{2,6}|exploretock\.com|tock\.com|sevenrooms\.com|chope\.co|tablecheck\.com|resdiary\.com|thefork\.[a-z.]{2,6}|quandoo\.[a-z.]{2,6}|yelp\.com|inline\.app|eatigo\.com|bookatable\.[a-z.]{2,6}|toasttab\.com|bentobox\.com|getbento\.com|eatapp\.co|designmynight\.com|tablein\.com|zenchef\.com|formitable\.com|guestplan\.com|resengo\.com|hungryhub\.com|tableagent\.com|dinerbookingpro\.com|bookenda\.com|hostmeapp\.com|wisely\.io|getwisely\.com|tableup\.com|seatme\.yelp\.com|resos\.com|libro\.ca|opentable\.ca)$/i;
const PLATFORM = h => /resy\.com$/.test(h) ? 'Resy' : /opentable\./.test(h) ? 'OpenTable' : /tock\.com$/.test(h) ? 'Tock' : /sevenrooms\.com$/.test(h) ? 'SevenRooms'
  : /chope\.co$/.test(h) ? 'Chope' : /tablecheck\.com$/.test(h) ? 'TableCheck' : /yelp\./.test(h) ? 'Yelp' : /thefork\./.test(h) ? 'TheFork' : /resdiary\.com$/.test(h) ? 'ResDiary'
  : /designmynight\.com$/.test(h) ? 'DesignMyNight' : /eatapp\.co$/.test(h) ? 'Eat App' : /libro\.ca$/.test(h) ? 'Libro' : /toasttab\.com$/.test(h) ? 'Toast' : 'Website';
// Pages that only list links ("link in bio").
const BIO_HOSTS = /(^|\.)(linktr\.ee|beacons\.ai|lnk\.bio|linkin\.bio|later\.com|taplink\.cc|taplink\.at|bio\.site|solo\.to|campsite\.bio|hoo\.be|msha\.ke|komi\.io|tap\.bio|allmylinks\.com|linkbio\.co|carrd\.co|flow\.page|linkpop\.com|snipfeed\.co|bio\.link|withkoji\.com|shor\.by|heylink\.me|linkr\.bio|lit\.link)$/i;
const SOCIAL = /(^|\.)(instagram\.com|facebook\.com|tiktok\.com|twitter\.com|x\.com|threads\.net|youtube\.com|google\.[a-z.]+|goo\.gl|apple\.com|ubereats\.com|doordash\.com|grubhub\.com|seamless\.com|deliveroo\.[a-z.]+|foodpanda\.[a-z.]+|caviar\.com|postmates\.com|wa\.me|whatsapp\.com|pinterest\.com|linkedin\.com|spotify\.com)$/i;

const host = u => { try { return new URL(u).hostname.replace(/^www\./, '').toLowerCase(); } catch (e) { return ''; } };
const root = h => { const p = h.split('.'); return p.slice(/\.(co|com|org|net)\.[a-z]{2}$/.test(h) ? -3 : -2).join('.'); };
const decode = s => String(s || '').replace(/\\u002[fF]/g, '/').replace(/\\u0026/g, '&').replace(/\\\//g, '/')
  .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
  .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const words = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/['’]/g, '').split(/[^a-z0-9]+/)
  .filter(w => w.length > 1 && !/^(the|and|restaurant|bar|cafe|kitchen|nyc|ny|by|of|at|la|le|el|de|hk|sg)$/.test(w));

async function get(url, ms = 6000) {
  const ac = new AbortController(); const t = setTimeout(() => ac.abort(), ms);
  try {
    const r = await fetch(url, { redirect: 'follow', signal: ac.signal, headers: { 'user-agent': UA, 'accept-language': 'en-US,en;q=0.9', accept: 'text/html,*/*;q=0.8' } });
    if (!r.ok || !/html|json|text/i.test(r.headers.get('content-type') || 'text/html')) return null;
    const text = (await r.text()).slice(0, 1500000);
    return { url: r.url || url, text };
  } catch (e) { return null; } finally { clearTimeout(t); }
}

// Is this a booking platform link for one venue (not the platform's home or search page)?
function venueLink(u) {
  let x; try { x = new URL(u); } catch (e) { return false; }
  const h = x.hostname.replace(/^www\./, '').toLowerCase(), p = x.pathname.replace(/\/+$/, '');
  if (!BOOK_HOSTS.test(h)) return false;
  if (/^(blog|help|support|about|careers|press|business|for-restaurants|restaurants?-?login|login|signup|privacy|terms)/i.test(p.split('/')[1] || '') && !/restref/.test(p)) return false;
  if (/yelp\.com$/.test(h)) return /^\/reservations\//.test(p);
  if (/resy\.com$/.test(h)) return /\/venues?\//.test(p) || /venue/.test(x.hash) || x.searchParams.has('venue_id');
  if (/opentable\./.test(h)) return /^\/(r|restaurant)\//.test(p) || /restref/.test(p) || x.searchParams.has('rid') || x.searchParams.has('restref') || (/^\/[a-z0-9-]{4,}$/.test(p) && !/^\/(start|s|landmark|metro|region|neighborhood|cuisine|lists?)$/.test(p));
  if (/sevenrooms\.com$/.test(h)) return /\/(reservations|explore|landing)\//.test(p);
  if (/toasttab\.com$/.test(h)) return /^tables\./.test(x.hostname) || /\/tables?\b|reserv/.test(p);
  if (/bentobox\.com$|getbento\.com$/.test(h)) return false; // website builder, not a booking page itself
  return p.length > 1;
}

// Booking widgets that are embedded with a script rather than linked: turn their venue id into the platform's own page.
function widgetLinks(html) {
  const out = [];
  for (const m of html.matchAll(/opentable\.[a-z.]+\/[^"'\s]*?[?&](?:rid|restref)=(\d{2,9})/gi)) out.push('https://www.opentable.com/restref/client?rid=' + m[1]);
  for (const m of html.matchAll(/data-ot-rid=["'](\d{2,9})/gi)) out.push('https://www.opentable.com/restref/client?rid=' + m[1]);
  for (const m of html.matchAll(/SevenroomsWidget\.init\(\s*\{[^}]*?venueId\s*:\s*["']([a-z0-9_-]{2,80})["']/gi)) out.push('https://www.sevenrooms.com/reservations/' + m[1]);
  for (const m of html.matchAll(/sevenrooms\.com\/(?:reservations|explore)\/([a-z0-9_-]{2,80})/gi)) out.push('https://www.sevenrooms.com/reservations/' + m[1]);
  return out;
}

// Every link on a page, with the text around it (for matching a venue's name on a group's site).
function links(page) {
  const out = [], html = page.text, base = page.url;
  const add = (raw, label) => {
    let u = decode(raw).trim(); if (!u || /^(#|mailto:|tel:|javascript:|data:)/i.test(u)) return;
    const lm = u.match(/^https?:\/\/l\.instagram\.com\/\?u=([^&]+)/i) || u.match(/^https?:\/\/(?:l|lm)\.facebook\.com\/l\.php\?u=([^&]+)/i);
    if (lm) { try { u = decodeURIComponent(lm[1]); } catch (e) {} }
    try { u = new URL(u, base).toString(); } catch (e) { return; }
    if (/^https?:/i.test(u)) out.push({ url: u.replace(/^http:/i, 'https:'), label: decode(label || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120) });
  };
  for (const m of html.matchAll(/<a\b[^>]*?href\s*=\s*["']([^"']+)["'][^>]*>([\s\S]{0,400}?)<\/a>/gi)) add(m[1], m[2]);
  for (const m of html.matchAll(/<iframe\b[^>]*?src\s*=\s*["']([^"']+)["']/gi)) add(m[1], 'iframe');
  // Links inside page data (Linktree, Beacons and Instagram keep them in JSON, often with escaped slashes).
  for (const m of html.matchAll(/https?:(?:\\?\/){2}[^\s"'<>\\]+(?:\\\/[^\s"'<>\\]*)*/gi)) add(m[0], '');
  for (const u of widgetLinks(html)) out.push({ url: u, label: 'widget' });
  return out;
}

// Instagram: the bio link. Public profile pages carry it in their data (external_url / bio_links) when Instagram serves them.
async function instagramBio(handle) {
  const page = await get('https://www.instagram.com/' + encodeURIComponent(handle) + '/', 6000);
  if (!page) return [];
  const t = page.text, out = [];
  for (const m of t.matchAll(/"(?:external_url|url|lynx_url)"\s*:\s*"(https?:[^"]+)"/g)) out.push(decode(m[1]));
  for (const m of t.matchAll(/l\.instagram\.com\/\?u=([^&"\\]+)/g)) { try { out.push(decodeURIComponent(decode(m[1]))); } catch (e) {} }
  return [...new Set(out)].filter(u => !/(^|\.)(instagram\.com|cdninstagram\.com|fbcdn\.net|facebook\.com)$/i.test(host(u)));
}

// The post a spot was saved from: its author and @mentions are often the restaurant itself.
async function instagramHandlesFromPost(url) {
  const m = String(url || '').match(/instagram\.com\/(?:[^/]+\/)?(p|reel|reels|tv)\/([A-Za-z0-9_-]+)/i); if (!m) return [];
  const e = await get(`https://www.instagram.com/${m[1] === 'reels' ? 'reel' : m[1]}/${m[2]}/embed/captioned/`, 6000); if (!e) return [];
  const t = decode(e.text), hs = [];
  const owner = (t.match(/"owner"\s*:\s*\{[^}]*?"username"\s*:\s*"([A-Za-z0-9._]{2,30})"/) || t.match(/class="UsernameText"[^>]*>([A-Za-z0-9._]{2,30})</) || [])[1];
  if (owner) hs.push(owner);
  const cap = (t.match(/class="Caption"[\s\S]{0,6000}?<\/div>/) || [''])[0] + ' ' + ((t.match(/"edge_media_to_caption"[\s\S]{0,4000}?"text"\s*:\s*"([^"]*)"/) || [])[1] || '');
  for (const x of cap.matchAll(/@([A-Za-z0-9._]{2,30})/g)) hs.push(x[1].replace(/\.$/, ''));
  return [...new Set(hs)];
}

// One key per venue on a platform, so a venue's page, FAQ and event links count once.
function venueKey(u) {
  try { const x = new URL(u), h = root(x.hostname.replace(/^www\./, '').toLowerCase()), seg = x.pathname.split('/').filter(Boolean);
    const id = x.searchParams.get('rid') || x.searchParams.get('restref') || x.searchParams.get('venue_id') || (x.hash.match(/venues?\/([^/?&]+)/) || [])[1]
      || (/resy\.com|sevenrooms\.com|yelp\.com|tablecheck\.com/.test(h) ? seg[seg.findIndex(v => /^(venues?|reservations|explore|landing|shops)$/.test(v)) + 1] : '')
      || (/opentable\./.test(h) ? (seg[0] === 'r' || seg[0] === 'restaurant' ? seg[1] : seg[0]) : '') || seg[0] || '';
    return h + ':' + String(id).toLowerCase(); } catch (e) { return u; }
}
const slugOf = u => { try { return venueKey(u).split(':')[1] || ''; } catch (e) { return ''; } };
const exactSlug = (name, u) => { const s = slugOf(u).replace(/[^a-z0-9]/g, ''), n = words(name).join(''); return !!s && !!n && (s === n); };

// How well a handle, URL or link label matches the restaurant's name (0 = not at all, 1 = every word).
function nameScore(name, s) {
  const w = words(name); if (!w.length) return 0;
  const flat = String(s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
  const hit = w.filter(x => flat.includes(x)).length;
  return hit / w.length;
}

// Main: returns { url, platform, via } or { candidates: [...] } (several booking links; Claude picks) or null.
async function crawlBooking({ name, site, srcUrl, deadline }) {
  const t0 = Date.now(), left = () => deadline - (Date.now() - t0);
  const found = new Map(); // url -> {url, label, via, score}
  const visited = new Set();
  const note = (l, via) => { if (!venueLink(l.url)) return; const k = venueKey(l.url), cur = found.get(k);
    // Several links to one venue (its page, its FAQ, a date-picker link): keep the shortest.
    if (!cur || l.url.length < cur.url.length) found.set(k, { url: l.url, via, score: Math.max(nameScore(name, slugOf(l.url)) + (exactSlug(name, l.url) ? 0.5 : 0), nameScore(name, l.label)) }); };
  const bioPages = [], igHandles = [];
  let ownPage = ''; // the restaurant's own Reservations page, when it books through a widget we can't turn into a link
  const scan = async (url, via, depth) => {
    if (!url || visited.has(url) || visited.size >= 8 || left() < 2500) return;
    visited.add(url);
    const h = host(url);
    if (/(^|\.)instagram\.com$/.test(h)) {
      const hm = new URL(url).pathname.match(/^\/([A-Za-z0-9._]{2,30})\/?$/); if (hm && !/^(p|reel|explore|accounts|stories)$/.test(hm[1])) igHandles.push(hm[1]); return;
    }
    if (venueLink(url)) { note({ url, label: '' }, via); return; }
    const page = await get(url, Math.min(6000, left() - 1500)); if (!page) return;
    const ls = links(page);
    ls.forEach(l => note(l, via));
    if (depth === 0 && via === 'website' && !ownPage && /reserv|book/i.test(page.url) && /resyWidget|widgets\.resy\.com|tock-widget|exploretock\.com\/[^"']*widget|opentable\.[a-z.]+\/widget|sevenrooms|tablecheck\.com|chope\.co|resdiary|designmynight|libro\.ca|<iframe[^>]+src=["'][^"']*(?:book|reserv)/i.test(page.text)) ownPage = page.url;
    if (depth > 0) {
      // On the restaurant's own site, open its Reservations / Book page; anywhere, follow its Instagram and link-in-bio pages.
      const myRoot = root(host(page.url));
      const sub = ls.filter(l => root(host(l.url)) === myRoot && /reserv|booking|book-?a-?table|\bbook\b|tables?\b|予約|訂座|預約/i.test(l.url + ' ' + l.label) && !/\.(pdf|jpe?g|png)$/i.test(l.url)).sort((a, b) => /reserv/i.test(b.url + b.label) - /reserv/i.test(a.url + a.label)).slice(0, 2);
      for (const l of sub) await scan(l.url.replace(/#.*$/, ''), via, 0);
      ls.filter(l => BIO_HOSTS.test(host(l.url))).slice(0, 2).forEach(l => bioPages.push(l.url));
      ls.filter(l => /(^|\.)instagram\.com$/.test(host(l.url))).forEach(l => { const hm = l.url.match(/instagram\.com\/([A-Za-z0-9._]{2,30})\/?(?:[?#]|$)/); if (hm && !/^(p|reel|explore|accounts)$/.test(hm[1])) igHandles.push(hm[1]); });
    }
  };

  if (site) {
    const h = host(site);
    if (BIO_HOSTS.test(h)) bioPages.push(site); else await scan(site, BOOK_HOSTS.test(h) ? 'google' : 'website', 1);
  }
  // Handles from the post the spot was saved from: keep the ones that look like this restaurant.
  if (srcUrl && left() > 6000) (await instagramHandlesFromPost(srcUrl)).filter(hd => nameScore(name, hd) >= 0.5).forEach(hd => igHandles.push(hd));
  for (const hd of [...new Set(igHandles)].slice(0, 2)) {
    if (left() < 4000) break;
    for (const u of await instagramBio(hd)) { if (venueLink(u)) note({ url: u, label: hd }, 'instagram'); else if (BIO_HOSTS.test(host(u))) bioPages.push(u); else if (!SOCIAL.test(host(u))) await scan(u, 'instagram', 1); }
  }
  for (const u of [...new Set(bioPages)].slice(0, 2)) await scan(u, 'link in bio', 0);

  const list = [...found.values()];
  if (!list.length && ownPage) return { url: ownPage, platform: 'Website', via: 'website' };
  if (!list.length) return { candidates: [], igHandles: [...new Set(igHandles)], visited: [...visited] };
  list.sort((a, b) => b.score - a.score);
  // One booking link, or one that clearly names this restaurant: it's theirs.
  if (list.length === 1 || (list[0].score >= 0.5 && list[0].score > (list[1] ? list[1].score : 0))) {
    const best = list[0];
    return { url: best.url, platform: PLATFORM(host(best.url)), via: best.via };
  }
  return { candidates: list.slice(0, 8).map(l => l.url), igHandles: [...new Set(igHandles)], visited: [...visited] };
}

module.exports = { crawlBooking, venueLink, links, nameScore, widgetLinks, BOOK_HOSTS, BIO_HOSTS, PLATFORM, host, root };
