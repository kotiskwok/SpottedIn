// A spot's own website share image (og:image / twitter:image): the picture the business chose to show when someone
// shares its site, so it's meant to be shown elsewhere. Used by /api/photo before Google's photos (which cost money
// per download). Returns { type, buf } or null. Logos, small images, banners, text graphics and menus are skipped:
// size and shape are checked here, and (with ANTHROPIC_API_KEY) Claude says whether it's a real photo of the place.
// Files starting with "_" in /api are helpers, not Vercel endpoints.

const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15';
const MODEL = process.env.ANTHROPIC_MODEL || 'claude-haiku-5-5';

async function get(url, ms, max, ref, why) {
  const ac = new AbortController(), t = setTimeout(() => ac.abort(), ms);
  try {
    const r = await fetch(url, { signal: ac.signal, redirect: 'follow', headers: { 'user-agent': UA, accept: ref ? 'image/avif,image/webp,image/png,image/jpeg,*/*' : 'text/html,*/*', ...(ref ? { referer: ref } : {}) } });
    if (!r.ok || !r.body) { if (why) why.push('http ' + r.status); return null; }
    const chunks = []; let n = 0;
    for await (const c of r.body) { chunks.push(c); n += c.length; if (n > max) { if (max > 2e6) return null; break; } }
    return { url: r.url || url, type: (r.headers.get('content-type') || '').split(';')[0].trim().toLowerCase(), buf: Buffer.concat(chunks) };
  } catch (e) { if (why) why.push('fetch ' + (e.name || '') + ' ' + ((e.cause && e.cause.code) || e.message || '')); return null; } finally { clearTimeout(t); }
}

// Only ordinary public web addresses (no IP literals, localhost or odd ports).
function safeUrl(u) {
  try {
    const x = new URL(u);
    if (!/^https?:$/.test(x.protocol) || (x.port && x.port !== '443' && x.port !== '80')) return null;
    const h = x.hostname.toLowerCase();
    if (h === 'localhost' || h.endsWith('.local') || h.endsWith('.internal') || /^[\d.]+$/.test(h) || h.includes(':') || !h.includes('.')) return null;
    return x.href;
  } catch (e) { return null; }
}

const attr = (tag, name) => { const m = tag.match(new RegExp('\\b' + name + '\\s*=\\s*("([^"]*)"|\'([^\']*)\'|([^\\s>]+))', 'i')); return m ? (m[2] ?? m[3] ?? m[4] ?? '') : ''; };
const unent = s => s.replace(/&amp;/g, '&').replace(/&#0?38;/g, '&').replace(/&quot;/g, '"').replace(/&#x2F;/gi, '/').replace(/&#47;/g, '/');
// The share image's address from a page's <meta> tags, made absolute.
function shareImage(html, base) {
  const tags = String(html).match(/<meta\b[^>]*>/gi) || [];
  for (const want of ['og:image:secure_url', 'og:image', 'og:image:url', 'twitter:image', 'twitter:image:src']) {
    for (const t of tags) {
      const k = (attr(t, 'property') || attr(t, 'name') || '').toLowerCase();
      const v = unent(attr(t, 'content').trim());
      if (k === want && v) { try { return new URL(v, base).href; } catch (e) {} }
    }
  }
  return null;
}

// Width and height of a JPEG, PNG, WebP or GIF, or null.
function size(b) {
  if (b.length > 24 && b[0] === 0x89 && b[1] === 0x50) return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
  if (b.length > 10 && b.toString('ascii', 0, 3) === 'GIF') return { w: b.readUInt16LE(6), h: b.readUInt16LE(8) };
  if (b.length > 30 && b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') {
    const f = b.toString('ascii', 12, 16);
    if (f === 'VP8 ') return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
    if (f === 'VP8L') { const v = b.readUInt32LE(21); return { w: (v & 0x3fff) + 1, h: ((v >> 14) & 0x3fff) + 1 }; }
    if (f === 'VP8X') return { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3) };
  }
  if (b.length > 4 && b[0] === 0xff && b[1] === 0xd8) {
    let i = 2;
    while (i + 9 < b.length) {
      if (b[i] !== 0xff) { i++; continue; }
      const m = b[i + 1];
      if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { h: b.readUInt16BE(i + 5), w: b.readUInt16BE(i + 7) };
      if (m === 0xd8 || (m >= 0xd0 && m <= 0xd7) || m === 0x01) { i += 2; continue; }
      i += 2 + b.readUInt16BE(i + 2);
    }
  }
  return null;
}
const TYPES = { 'image/jpeg': 1, 'image/png': 1, 'image/webp': 1 };
const sniff = b => b[0] === 0xff && b[1] === 0xd8 ? 'image/jpeg' : b[0] === 0x89 && b[1] === 0x50 ? 'image/png' : b.toString('ascii', 8, 12) === 'WEBP' ? 'image/webp' : '';

// Does Claude see a real, appealing photo of the place (not a logo, text graphic, menu or flyer)?
async function looksLikePhoto(img, name, why) {
  if (!process.env.ANTHROPIC_API_KEY) return true;
  if (img.buf.length > 3.7e6) { if (why) why.push('too big for AI ' + img.buf.length); return false; }
  const ac = new AbortController(), t = setTimeout(() => ac.abort(), 10000);
  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST', signal: ac.signal,
      headers: { 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({ model: MODEL, max_tokens: 64, thinking: { type: 'disabled' }, messages: [{ role: 'user', content: [
        { type: 'image', source: { type: 'base64', media_type: img.type, data: img.buf.toString('base64') } },
        { type: 'text', text: `This is the share image from the website of "${name}". Would it work as this place's cover photo in a map app: a real photo of its food, drinks, products, the inside, or an attractive shot of the place?
Answer no for logos, wordmarks, text or graphic designs, menus, flyers, posters, maps, illustrations, mostly people, blank or very dark images.
Reply yes or no only.` }
      ] }] })
    });
    if (!r.ok) { if (why) why.push('AI http ' + r.status + ' ' + (await r.text().catch(() => '')).slice(0, 160)); return true; } // the AI being down shouldn't send every spot to Google's paid photos
    const j = await r.json(), txt = ((j.content || []).find(b => b.type === 'text') || {}).text || '';
    if (why) why.push('AI: ' + txt.slice(0, 40) + ' ' + j.stop_reason + ' ' + JSON.stringify((j.content || []).map(b => b.type)));
    return /\byes\b/i.test(txt) && !/\bno\b/i.test(txt);
  } catch (e) { return true; } finally { clearTimeout(t); }
}

async function siteImage(site, name, why) {
  const no = r => { if (why) why.push(r); return null; };
  const page = safeUrl(site); if (!page) return no('bad site');
  const html = await get(page, 5000, 600000);
  if (!html || !/html|xml/.test(html.type || 'text/html')) return no('page ' + (html ? html.type : 'failed'));
  const src = safeUrl(shareImage(html.buf.toString('utf8'), html.url) || '');
  if (!src) { const h = html.buf.toString('utf8'); return no('no share image: ' + html.url + ' ' + html.type + ' ' + h.length + 'B ' + ((h.match(/<title[^>]*>([^<]{0,80})/i) || [])[1] || '') + ' metas=' + (h.match(/<meta\b/gi) || []).length + ' ' + ((h.match(/.{0,60}(og:image|twitter:image).{0,160}/i) || [])[0] || 'none')); }
  if (/logo|favicon|icon|placeholder|default|blank|\.svg(\?|$)/i.test(src)) return no('logo-like ' + src);
  const img = await get(src, 6000, 8e6, html.url, why);
  if (!img || !img.buf.length) return no('image failed ' + src);
  const type = TYPES[img.type] ? img.type : sniff(img.buf);
  if (!TYPES[type]) return no('type ' + img.type);
  const d = size(img.buf);
  if (!d || d.w < 600 || d.h < 300 || d.w / d.h > 2.4 || d.h / d.w > 2) return no('size ' + JSON.stringify(d));
  const out = { type, buf: img.buf };
  return (await looksLikePhoto(out, name, why)) ? out : no('AI said no ' + src);
}

module.exports = { siteImage, shareImage, size, safeUrl };
