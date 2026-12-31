// View: a faithful translation of the prototype's template into React (via htm).
// In Cantonese, I18N.h swaps each English string for its zh-HK copy as the view draws (src/i18n.js).
// Island Line copy rule: labels are Title Case, never ALL CAPS. Data-built labels ("14 SPOTS · SUBWAY") are recased here
// as they draw, keeping transit and place acronyms; short single words (line badges, stamps) are left alone.
const KEEP_CAPS = new Set(['NYC', 'BART', 'MUNI', 'MTA', 'TTC', 'MRT', 'LRT', 'MTR', 'DC', 'SF', 'GO', 'PATH', 'NJ', 'AM', 'PM', 'UK', 'TFL', 'DLR', 'AI', 'IG', 'TV', 'BBQ', 'US', 'HK', 'WMATA', 'MBTA', 'SEPTA', 'LIRR', 'NJT', 'HSR', 'SIR', 'LA', 'UP', 'TTS', 'QR', 'ID', 'OK']);
const _recase = s => typeof s !== 'string' || /[a-z]/.test(s) || !/[A-Z]{2}/.test(s) || !(/[\s·]/.test(s) || s.replace(/[^A-Z]/g, '').length > 4) ? s
  : s.replace(/[A-Z][A-Z'’]*/g, w => KEEP_CAPS.has(w) ? w : w[0] + w.slice(1).toLowerCase());
const _kids = c => typeof c === 'string' ? _recase(c) : Array.isArray(c) ? c.map(_kids) : c;
const _make = window.I18N && I18N.lang !== 'en' ? I18N.h : React.createElement;
const html = htm.bind((type, props, ...kids) => type === 'text' || type === 'tspan' ? _make(type, props, ...kids) : _make(type, props, ...kids.map(_kids)));

const _css = new Map(); // S() cache (cleared when the theme changes)
// Light / dark appearance. THEME.pref is 'system', 'light' or 'dark' (saved on this device); THEME.dark is what's showing.
// The views are drawn in light colors; in dark mode S() below swaps the navy text, white glass, cream and navy fills for
// their dark versions, so every screen follows without its own dark styles.
const THEME = { pref: (() => { try { return localStorage.getItem('nycList.theme') || 'system'; } catch (e) { return 'system'; } })(), dark: false };
const _mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
const applyTheme = () => { THEME.dark = THEME.pref === 'dark' || (THEME.pref === 'system' && !!(_mq && _mq.matches));
  document.documentElement.setAttribute('data-theme', THEME.dark ? 'dark' : 'light');
  const mt = document.querySelector('meta[name="theme-color"]'); if (mt) mt.setAttribute('content', THEME.dark ? '#0B0E1A' : '#F7F7F8');
  try { window.NYCNative && NYCNative.statusBar && NYCNative.statusBar(THEME.dark); } catch (e) {} _css.clear(); };
applyTheme();
const _themeSubs = new Set();
window.THEME_DARK = () => THEME.dark; window.THEME_PREF = () => THEME.pref;
window.onThemeChange = fn => { _themeSubs.add(fn); return () => _themeSubs.delete(fn); };
window.setThemePref = pref => { THEME.pref = pref; try { localStorage.setItem('nycList.theme', pref); } catch (e) {} applyTheme(); _themeSubs.forEach(f => f()); };
if (_mq) { const onSys = () => { if (THEME.pref === 'system') { applyTheme(); _themeSubs.forEach(f => f()); } };
  _mq.addEventListener ? _mq.addEventListener('change', onSys) : _mq.addListener && _mq.addListener(onSys); }
const DK_TEXT = { '#10183f': '#EEF0FA', '#4a5275': '#A3A9C6', '#3c4466': '#C9CDE2', '#6a7090': '#9CA2C0', '#8a8fa8': '#8E94B2', '#1b3db8': '#8FA6FF' };
const DK_FILL = { '#ffffff': '#1C2033', '#fff3df': '#0B0E1A', '#f7f7f8': '#0B0E1A', '#10183f': '#2E3C96', '#ffe2df': 'rgba(232,36,44,.2)', '#f2efe9': '#1A1F3A' };
const rgbaRe = /rgba\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*([\d.]+)\s*\)/g;
// Any other solid grey: light ones (tab tracks, wells) become a dark well, dark ones (text greys) a light grey,
// so a hard-coded shade never leaves white-on-light or navy-on-navy in dark mode.
const hexRGB = h => { h = String(h).trim().toLowerCase(); if (!/^#([0-9a-f]{3}|[0-9a-f]{6})$/.test(h)) return null;
  if (h.length === 4) h = '#' + [...h.slice(1)].map(c => c + c).join(''); const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const greyish = c => { const r = hexRGB(c); if (!r) return null; const mx = Math.max(...r), mn = Math.min(...r); return mx - mn <= 64 ? (r[0] * .3 + r[1] * .59 + r[2] * .11) / 255 : null; };
const darkVal = (k, v) => {
  if (typeof v !== 'string') return v;
  if (k === 'color' || k === 'caretColor') {
    const h = DK_TEXT[v.toLowerCase()]; if (h) return h;
    { const L = greyish(v); if (L != null && L < .55) return L < .2 ? '#EEF0FA' : '#A3A9C6'; }
    return v.replace(rgbaRe, (m, r, g, b, a) => r === '16' && g === '24' && b === '63' ? `rgba(238,240,250,${a})` : m);
  }
  if (k === 'background' || k === 'backgroundColor') {
    const h = DK_FILL[v.toLowerCase()]; if (h) return h;
    { const L = greyish(v); if (L != null && L > .82) return L > .97 ? '#1C2033' : 'rgba(255,255,255,.09)'; }
    // A plain navy tint (chips, wells) turns into a light tint; navy inside gradients (photo scrims) stays.
    if (/^rgba\(16,\s*24,\s*63,[\d.\s]+\)$/.test(v)) return v.replace(rgbaRe, (m, r, g, b, a) => `rgba(255,255,255,${Math.min(.16, +a * 1.1)})`);
    return v.replace(rgbaRe, (m, r, g, b, a) => +r >= 235 && +g >= 235 && +b >= 220 ? `rgba(30,37,76,${Math.min(.92, +a + .08)})` : m).replace(/#fff\b/gi, 'rgba(30,37,76,.9)');
  }
  // The squared-paper grid: navy lines turn into faint white lines on the dark background.
  if (k === 'backgroundImage' && /^linear-gradient/.test(v)) return v.replace(rgbaRe, (m, r, g, b, a) => r === '16' && g === '24' && b === '63' ? `rgba(255,255,255,${Math.min(.06, +a * 1.25).toFixed(3)})` : m);
  if (k.startsWith('border') && !/radius/i.test(k)) return v.replace(rgbaRe, (m, r, g, b, a) => r === '255' && g === '255' && b === '255' ? `rgba(255,255,255,${Math.min(.16, +a)})`
    : r === '16' && g === '24' && b === '63' ? `rgba(255,255,255,${Math.min(.22, +a * 1.2)})` : m).replace(/#ffffff\b|#fff\b/gi, 'rgba(255,255,255,.16)');
  if (k === 'boxShadow') return v.replace(rgbaRe, (m, r, g, b, a) => r === '255' && g === '255' && b === '255' ? `rgba(255,255,255,${(+a * .14).toFixed(3)})`
    : r === '16' && g === '24' && b === '63' ? `rgba(0,0,0,${Math.min(.6, +a * 1.8).toFixed(3)})` : m).replace(/#ffffff\b|#fff\b/gi, 'rgba(255,255,255,.12)');
  return v;
};

// Island Line restyle: one pass over every inline style, so the whole app follows the new look without
// rewriting each screen. Inter only, no italics or condensed type, no heavy-plus-thin pairs, flat grey instead of cream.
const ISL_W = { '900': '700', '800': '650', '200': '600', '300': '600', '100': '600' };
const island = o => {
  if (o.fontStyle === 'italic') o.fontStyle = 'normal';
  if (o.fontWeight && ISL_W[String(o.fontWeight)]) o.fontWeight = ISL_W[String(o.fontWeight)];
  if (o.fontStretch) delete o.fontStretch;
  if (o.textTransform === 'uppercase') delete o.textTransform; // Title Case, never ALL CAPS
  if (o.fontFamily && /mono/i.test(o.fontFamily)) { o.fontFamily = 'inherit'; o.fontVariantNumeric = 'tabular-nums'; }
  if (o.letterSpacing && /^-[\d.]+px$/.test(o.letterSpacing) && parseFloat(o.letterSpacing) < -1.2) o.letterSpacing = '-.03em';
  // Swiss pass: no tracked-out small labels. Positive tracking goes back to the face's own spacing.
  if (o.letterSpacing && /^[\d.]+(px|em)$/.test(o.letterSpacing) && parseFloat(o.letterSpacing) > (/em$/.test(o.letterSpacing) ? .02 : .3)) o.letterSpacing = '0';
  for (const k of ['background', 'backgroundColor', 'backgroundImage', 'borderColor', 'boxShadow', 'color']) if (typeof o[k] === 'string')
    o[k] = o[k].replace(/#FFF3DF\b/gi, '#F7F7F8').replace(/rgba\(\s*255\s*,\s*243\s*,\s*223\s*,/g, 'rgba(247,247,248,');
};
// Plain inline CSS -> style object, with none of S()'s house rules (no recasing, tracking or dark-mode swaps). For things
// baked into a picture, like the story sticker, so the editor shows exactly what gets posted.
const SR = str => { const o = {}; str.split(';').forEach(d => { const i = d.indexOf(':'); if (i < 0) return; const k = d.slice(0, i).trim(); if (k) o[k.replace(/-([a-z])/g, (_, c) => c.toUpperCase())] = d.slice(i + 1).trim(); }); return o; };
// Text drawn as is (not recased to Title Case).
const RAW = t => React.createElement(React.Fragment, null, t);
// Inline CSS strings -> React style objects (cached).
const S = str => {
  let o = _css.get(str); if (o) return o; o = {};
  str.split(';').forEach(d => {
    const i = d.indexOf(':'); if (i < 0) return;
    const k = d.slice(0, i).trim(), v = d.slice(i + 1).trim(); if (!k) return;
    o[k.startsWith('--') ? k : k.replace(/-([a-z])/g, (_, c) => c.toUpperCase())] = v;
  });
  // Glass look: plain white surfaces turn frosted. Use #FFFFFF where solid white is needed (e.g. on a colored button).
  if (o.background === '#fff') o.background = 'rgba(255,255,255,.66)';
  // A plain color plus a pattern (the squared-paper grid): use backgroundColor, so a re-render (light ↔ dark)
  // never resets the pattern's size through the background shorthand.
  if (o.backgroundImage && o.background && !/gradient|url\(/.test(o.background)) { o.backgroundColor = o.background; delete o.background; }
  island(o);
  if (THEME.dark) { const bg = String(o.background || o.backgroundColor || '').trim();
    // Text sitting on a colored fill (a yellow pill, a list's color card) keeps its own color.
    const colored = /#[0-9a-f]{3,8}\b/i.test(bg) && !/^#(fff|ffffff|fff3df|f2f2f7|10183f|f2efe9)$/i.test(bg) && !(greyish(bg) > .82);
    for (const k in o) if (!(colored && (k === 'color' || k === 'caretColor'))) o[k] = darkVal(k, o[k]); }
  if (_css.size > 4000) _css.clear(); _css.set(str, o); return o;
};
// Offsets: the design was drawn under a 46px status bar with no home indicator.
// --st is the top inset (46px in the desktop frame), --sb the bottom inset.
// --tt: room for the Island Line tab capsule, set on the four tab screens only.
const T = n => `calc(var(--st) + var(--tt,0px) + ${n - 46}px)`;
const B = n => `calc(var(--sb) + ${n}px)`;

// Glass: frosted panels over the map. GL for floating controls, GL2 for cards and sheets.
const GL = 'background:rgba(255,255,255,.58);-webkit-backdrop-filter:blur(22px) saturate(190%);backdrop-filter:blur(22px) saturate(190%);border:.5px solid rgba(255,255,255,.75);box-shadow:inset 0 .5px 0 rgba(255,255,255,.95),0 8px 24px rgba(16,24,63,.12),0 1px 3px rgba(16,24,63,.06)';
// Swiss pass: sheets sit on a 1px hairline grid (24px), the one texture in the app, like the street grid under a transit map.
const GRID = 'background-image:linear-gradient(rgba(16,24,63,.045) 1px,transparent 1px),linear-gradient(90deg,rgba(16,24,63,.045) 1px,transparent 1px);background-size:24px 24px';
const GL2 = 'background:#F7F7F8;'+GRID+';border:0;border-top:1px solid rgba(16,24,63,.1);box-shadow:0 -10px 30px rgba(16,24,63,.10)';
// Tab bar: the clear deep glass from the design's Round 2, and its light glass + button.
const GLX = 'background:rgba(255,255,255,.42);-webkit-backdrop-filter:blur(20px) saturate(200%);backdrop-filter:blur(20px) saturate(200%);border:.5px solid rgba(255,255,255,.6);box-shadow:inset 0 .5px 0 rgba(255,255,255,.9),0 10px 28px rgba(16,24,63,.16)';
const GLX_LIGHT = 'background:linear-gradient(150deg,rgba(255,255,255,.95),rgba(255,255,255,.7));-webkit-backdrop-filter:blur(30px) saturate(200%);backdrop-filter:blur(30px) saturate(200%);border:1px solid rgba(255,255,255,.95);box-shadow:inset 0 1.5px 0 #fff,0 18px 40px rgba(16,24,63,.25)';
const TILE = 'background:#FFFFFF;border:1px solid rgba(16,24,63,.08);box-shadow:none';
const ROW = 'background:#FFFFFF;border:1px solid rgba(16,24,63,.08);box-shadow:none';
// A category's line icon (see CAT_ICON in logic.js), or its emoji when it has none.
const icoCol = c => THEME.dark && typeof c === 'string' && DK_TEXT[c.toLowerCase()] ? DK_TEXT[c.toLowerCase()] : c;
const CatIcon = (em, px, col0) => { const col = icoCol(col0); return CAT_ICON[em]
  ? html`<svg width=${px} height=${px} viewBox="0 0 24 24" fill="none" stroke=${col} stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d=${CAT_ICON[em]}></path></svg>`
  : html`<span class="emo" aria-hidden="true" style=${S(`font-size:${Math.round(px * .95)}px`)}>${em}</span>`; };
const Ico = (d, px, col, sw) => html`<svg width=${px || 20} height=${px || 20} viewBox="0 0 24 24" fill="none" stroke=${icoCol(col) || 'currentColor'} stroke-width=${sw || 2.2} stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d=${d}></path></svg>`;
// Flat round buttons (design "Option A"): a soft tint of the action's color with a deeper icon of the same hue.
const INK = { '#ff6b1a': '#E8561A', '#1f9d6b': '#16805A', '#7a4fd6': '#5E35C0', '#f45fa0': '#C93A80', '#1b3db8': '#1B3DB8', '#e8242c': '#D11F27', '#10183f': '#10183F' };
const INK_DK = { '#ff6b1a': '#FF9A5C', '#1f9d6b': '#4FD1A0', '#7a4fd6': '#B596F5', '#f45fa0': '#FF8CC4', '#1b3db8': '#8FA6FF', '#e8242c': '#FF6B6F' };
const lum = c => { const n = parseInt(String(c).slice(1, 7), 16); return ((n >> 16) * .3 + ((n >> 8) & 255) * .59 + (n & 255) * .11) / 255; };
const inkOf = c => { const k = String(c || '').toLowerCase();
  if (THEME.dark) return INK_DK[k] || (/^#[0-9a-f]{6}$/i.test(k) && lum(k) < .35 ? '#EEF0FA' : c || '#EEF0FA');
  return INK[k] || c || '#10183F'; };
const tintOf = c => /^#[0-9a-f]{6}$/i.test(c || '') ? (THEME.dark && lum(c) < .35 ? 'rgba(255,255,255,.1)' : c + (THEME.dark ? '38' : '1F')) : 'rgba(16,24,63,.08)';
const THUMB_UP = 'M7 11v9H4v-9z M7 11l4-8a2 2 0 0 1 2 2v4h5.5a2 2 0 0 1 2 2.3l-1.2 6.5a2 2 0 0 1-2 1.7H7', THUMB_DOWN = 'M7 13V4H4v9z M7 13l4 8a2 2 0 0 0 2-2v-4h5.5a2 2 0 0 0 2-2.3l-1.2-6.5a2 2 0 0 0-2-1.7H7', NOTE_I = 'M5 4h14v12H9l-4 4z';
const BACK = 'M15 5l-7 7 7 7', ARROW_NE = 'M7 17L17 7M9 7h8v8';
// Drawn icons in place of text glyphs (✕ ✓ ★ 📅 🚶 ≡).
const X_D = 'M6 6l12 12M18 6L6 18', CHECK_D = 'M5 12.5l4.5 4.5L19 7', CAL_D = 'M4.5 6.5h15v13h-15z M4.5 10.5h15 M8.5 4v4 M15.5 4v4',
  WALK_D = 'M13 3.6a1.6 1.6 0 1 0 .01 0 M9.5 21l2.2-6.5 2.8 2.8V21 M8.5 12.5l1.5-4.5 4 1 2 3 M11.7 14.5L10 9', DOWN_D = 'M12 5v14M6.5 13.5L12 19l5.5-5.5',
  HOME_D = 'M4 11l8-7 8 7 M6 9.5V20h12V9.5 M10 20v-5h4v5', GRIP_D = 'M5 8h14M5 12h14M5 16h14', BAGEL_D = 'M12 4.5a7.5 5.5 0 1 0 .01 0 M12 8.5a3 2 0 1 0 .01 0', CITY_D = 'M4 20V9l5-3v14 M9 20V4h6v16 M15 20v-9l5 2v7 M3 20h18', CAR_D = 'M5 16.5V12l2-5h10l2 5v4.5 M5 12h14 M4 16.5h16 M7.5 19v-2.5 M16.5 19v-2.5';
const tCap = t => String(t || '').replace(/(^|[\s(])([a-z])/g, (m, a, b) => a + b.toUpperCase());
const PHONE_D = 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z';
const XI = (px, col) => html`<span aria-hidden="true" style=${S('display:flex;align-items:center;justify-content:center')}>${Ico(X_D, px || 15, col, 2.4)}</span>`;
const MONO = 'font-family:var(--mono)';
const Grab = () => html`<div aria-hidden="true" style=${S('align-self:center;width:40px;height:5px;border-radius:3px;background:rgba(16,24,63,.2);flex:none')}></div>`;

// Notes: every sentence starts on its own line. A full stop after a common abbreviation
// (Ave., St., Dr., a.m., e.g. …) or a single initial doesn't end the sentence.
const ABBR = /(?:^|[\s(])(?:ave|st|dr|blvd|rd|pl|sq|pkwy|ln|hwy|mt|ft|bldg|apt|ste|no|nos|mr|mrs|ms|jr|sr|vs|etc|e\.g|i\.e|approx|min|mins|hr|hrs|sec|oz|lb|lbs|a\.m|p\.m|[a-z])\.$/i;
const noteLines = txt => {
  // Cantonese: translate the whole text first (the copy doesn't always break where the English sentences do),
  // then start a new line after each Chinese full stop.
  if (I18N.zh && txt) { const z = I18N.t(String(txt)); if (z !== String(txt)) return z.split(/\n+/).flatMap(p => p.split(/(?<=[。！？])/)).map(x => x.trim()).filter(Boolean); }
  const out = [];
  String(txt || '').split(/\n+/).forEach(par => {
    let cur = '';
    par.split(/(?<=[.!?…])\s+/).forEach(bit => {
      cur = cur ? cur + ' ' + bit : bit;
      if (!ABBR.test(cur)) { if (cur.trim()) out.push(cur.trim()); cur = ''; }
    });
    if (cur.trim()) out.push(cur.trim());
  });
  return out;
};
// One sentence per line (the app's style for messages, tips and empty states).
const Lines = txt => noteLines(txt).map((l, i) => html`<span key=${i} style=${S('display:block')}>${l}</span>`);
const Note = (txt, extra) => html`<div style=${S(`display:flex;flex-direction:column;gap:3px;${extra || ''}`)}>${noteLines(txt).map((l, i) => html`<span key=${i}>${l}</span>`)}</div>`;

// A round profile photo, or the person's initial when they have none (or it fails to load).
// The Spotted In mark (logo Option 3, S Line): the S of Spotted drawn as a route from a yellow stop to a navy one.
const Mark = px => html`<svg width=${px} height=${px} viewBox="0 0 100 100" aria-hidden="true" style=${S('flex:none;border-radius:22.5%;box-shadow:0 0 0 1px rgba(16,24,63,.1)')}><rect width="100" height="100" fill="#FFFFFF"></rect><path d="M70 26H43a12 12 0 0 0 0 24h14a12 12 0 0 1 0 24H30" fill="none" stroke="#1B3DB8" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"></path><circle cx="70" cy="26" r="9" fill="#FFC425" stroke="#10183F" stroke-width="3.5"></circle><circle cx="30" cy="74" r="9" fill="#FFFFFF" stroke="#10183F" stroke-width="4.5"></circle></svg>`;
const Avatar = (src, initial, px, bg, extra) => html`
  <span style=${S(`position:relative;flex:none;width:${px}px;height:${px}px;border-radius:50%;overflow:hidden;background:${bg || '#1B3DB8'};color:#fff;display:flex;align-items:center;justify-content:center;font-size:${Math.round(px * .42)}px;font-weight:900;${extra || ''}`)}>
    <span aria-hidden="true">${initial}</span>
    ${src && html`<img key=${src} src=${src} alt="" onError=${e => { e.currentTarget.style.display = 'none'; }} style=${S('position:absolute;inset:0;width:100%;height:100%;object-fit:cover')}/>`}
  </span>`;
// A photo filling its box, over a fallback (initial, icon or number) that shows if there's no photo or it fails to load.
// A failed load is retried after 5 s, 30 s and 2 min (Google photos can fail for a while, e.g. a used-up quota), and the
// photo reappears once it loads; before, a failure hid it for as long as that tile stayed on screen (the Explore strip).
const photoRetry = e => {
  const im = e.currentTarget, n = +(im.dataset.retry || 0);
  im.style.visibility = 'hidden'; // not display:none, which would stop a lazy image from loading again
  if (n >= 3) return;
  im.dataset.retry = n + 1;
  setTimeout(() => { if (!im.isConnected) return; const s = im.getAttribute('src'); im.removeAttribute('src'); im.setAttribute('src', s); }, [5000, 30000, 120000][n]);
};
const Photo = (src, alt) => src && html`<img key=${src} src=${src} alt=${alt || ''} loading="lazy" onError=${photoRetry} onLoad=${e => { e.currentTarget.style.visibility = ''; }} style=${S('position:absolute;inset:0;width:100%;height:100%;object-fit:cover')}/>`;
const Bul = (b, i) => html`<span key=${i} style=${S(`width:20px;height:20px;border-radius:50%;background:${b.bg};color:${b.fg};font-size:10.5px;font-weight:800;display:flex;align-items:center;justify-content:center`)}>${b.t}</span>`;

// The spot card's quick bar: the fastest way from Home (any mode, with its icon) and the price, readable at a glance.
const MODE_D = {
  transit: 'M7 3h10a2 2 0 0 1 2 2v9a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V5a2 2 0 0 1 2-2zM5 10h14M9 21l1.5-4M15 21l-1.5-4M8.5 13.5h.01M15.5 13.5h.01',
  rail: 'M7 3h10a2 2 0 0 1 2 2v9a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V5a2 2 0 0 1 2-2zM5 10h14M9 21l1.5-4M15 21l-1.5-4M8.5 13.5h.01M15.5 13.5h.01',
  drive: 'M5 17v-5l2.2-5h9.6l2.2 5v5M3.5 17h17M7 20v-3M17 20v-3M5 12h14M8 14.5h.01M16 14.5h.01',
  walk: 'M14.5 3.5a1.6 1.6 0 1 0 .01 0M11 21l2.5-6-2.5-2.5 1.5-5M12.5 7.5L8.5 10v3M12.5 7.5l2.5 3.5h3M13.5 15l3 6'
};
const quickBar = (sel, v) => {
  const t = sel.homeMin ? (sel.homeMin > 99 ? Math.round(sel.homeMin / 6) / 10 + ' Hr' : sel.homeMin + ' Min') : '';
  const lbl = 'font-size:11.5px;font-weight:600;color:rgba(255,255,255,.66);white-space:nowrap;overflow:hidden;text-overflow:ellipsis';
  const big = 'font-size:20px;font-weight:800;letter-spacing:-.02em;line-height:1.1;white-space:nowrap';
  if (!sel.homeMin && !sel.hasPrice) return html`<button onClick=${v.openRoute} style=${S('align-self:flex-start;display:inline-flex;align-items:center;height:32px;padding:0 13px;border-radius:999px;border:0;background:rgba(27,61,184,.1);color:#1B3DB8;font-family:inherit;font-size:13px;font-weight:700;cursor:pointer')}>Set Home for Travel Times</button>`;
  return html`<div style=${S('display:flex;align-items:stretch;border-radius:20px;background:#10183F;color:#FFFFFF;overflow:hidden')}>
    <button onClick=${v.openRoute} aria-label=${t ? t + ', ' + sel.homeModeLabel + ' from Home' : 'Set Home for Travel Times'} style=${S('flex:1.35;min-width:0;display:flex;align-items:center;gap:10px;padding:11px 14px;border:0;background:none;color:inherit;text-align:left;cursor:pointer;font-family:inherit')}>
      ${t ? html`<span style=${S('flex:none;width:34px;height:34px;border-radius:50%;background:rgba(255,196,37,.16);display:flex;align-items:center;justify-content:center')}>${Ico(MODE_D[sel.homeMode] || MODE_D.walk, 19, '#FFC425', 2)}</span>
      <span style=${S('min-width:0;display:flex;flex-direction:column;gap:1px')}><span style=${S(big + ';color:#FFC425')}>${t}</span><span style=${S(lbl)}>${sel.homeModeLabel + ' from Home'}</span></span>`
      : html`<span style=${S('font-size:13.5px;font-weight:700;color:#FFC425')}>Set Home for Travel Times</span>`}
    </button>
    ${sel.hasPrice && html`<div style=${S('flex:1;min-width:0;display:flex;flex-direction:column;justify-content:center;gap:1px;padding:11px 14px;border-left:1px solid rgba(255,255,255,.14)')}>
      <span style=${S(big + ';color:#5BD69A')}>${sel.price}</span><span style=${S(lbl)}>${sel.priceHint}</span>
    </div>`}
  </div>`;
};
const H3 = (title, onClear, clearLabel, mt) => html`
  <div style=${S(`display:flex;align-items:baseline;justify-content:space-between;margin:${mt}`)}>
    <h3 style=${S('margin:0;font-size:19px;font-weight:800')}>${title}</h3>
    <button onClick=${onClear} style=${S('border:0;background:none;color:#1B3DB8;font-weight:700;font-size:13px;cursor:pointer;padding:0')}>${clearLabel}</button>
  </div>`;

// Map D glass, exactly as on the design canvas: chips and map buttons (MDG), the tab capsule (MDT).
const MDG = 'background:rgba(255,255,255,.66);-webkit-backdrop-filter:blur(18px) saturate(1.6);backdrop-filter:blur(18px) saturate(1.6);border:1px solid rgba(255,255,255,.75)';
const MDT = MDG.replace('rgba(255,255,255,.66)', 'rgba(238,239,245,.7)') + ';box-shadow:0 8px 24px rgba(16,24,63,.14)';
// Liquid glass (Map D): a clear lens with a bright rim, used for the Nearest To You pill.
const LIQ = 'background:linear-gradient(135deg,rgba(255,255,255,.46),rgba(255,255,255,.16) 55%,rgba(255,255,255,.3));-webkit-backdrop-filter:blur(10px) saturate(2.1) brightness(1.08);backdrop-filter:blur(10px) saturate(2.1) brightness(1.08);border:1px solid rgba(255,255,255,.65);box-shadow:inset 0 1.5px 1px rgba(255,255,255,.95),inset 0 -1px 1px rgba(255,255,255,.35),inset 0 0 20px rgba(255,255,255,.28),0 12px 30px rgba(16,24,63,.2)';
function MapScreen(v) {
  const sideBtn = 'width:48px;height:48px;border-radius:16px;display:flex;align-items:center;justify-content:center;cursor:pointer';
  const hide = v.mapChrome ? 'flex' : 'none';   // the banner, chips and side buttons hide under a spot or Get There
  return html`
  <div data-screen-label="Map" style=${S(`position:absolute;inset:0;--tt:${v.desk ? 0 : 50}px;display:${v.mapDisplay}`)}>
    <div ref=${v.mainMapRef} style=${S('position:absolute;inset:0')}></div>
    <div style=${S(`--tt:0px;position:absolute;top:${T(56)};left:16px;right:16px;z-index:500;display:${v.desk ? 'none' : hide};flex-direction:column;gap:10px;pointer-events:none`)}>
      <div style=${S('display:flex;align-items:center;gap:8px;height:46px')}>
        <span style=${S('flex:1')}></span>
        ${v.syncOn && html`<button class="lg" onClick=${v.openMe} aria-label=${'Your Profile' + (v.frBadge ? ': ' + v.frBadge + ' Friend Request' + (v.frBadge > 1 ? 's' : '') : '')} style=${S('pointer-events:auto;position:relative;flex:none;border:0;padding:0;background:none;border-radius:50%;cursor:pointer')}>${Avatar(v.avatarSrc, v.avatarInitial, 44, '#1B3DB8', 'box-sizing:border-box;border:2px solid #FFFFFF;box-shadow:0 4px 12px rgba(16,24,63,.2);font-size:18px;font-weight:700')}${v.frBadge > 0 && html`<span aria-hidden="true" style=${S('position:absolute;right:-4px;top:-4px;min-width:20px;height:20px;padding:0 5px;box-sizing:border-box;border-radius:999px;background:#E8242C;color:#fff;border:2px solid #FFFFFF;font-size:10.5px;font-weight:900;display:flex;align-items:center;justify-content:center')}>${v.frBadge}</span>`}</button>`}
      </div>
      <nav aria-label="Categories" class="noscroll" style=${S('pointer-events:auto;display:flex;gap:7px;overflow-x:auto;margin:0 -16px;padding:0 16px 10px')}>
        <button class="lg" onClick=${v.openCity} aria-label=${'Change City — Now ' + v.cityName} aria-haspopup="dialog" style=${S('flex:none;display:flex;align-items:center;gap:4px;height:34px;padding:0 10px 0 12px;border-radius:999px;border:0;background:#FFC425;color:#10183F;font-size:13px;font-weight:700;cursor:pointer;white-space:nowrap')}>${v.cityShort}${Ico('M6 9l6 6 6-6', 12, 'currentColor', 2.6)}</button>
        ${v.mapChips.map((c, i) => c.bg === '#fff' ? html`
        <button key=${i} class="lg" onClick=${c.onClick} style=${S(`${MDG};box-shadow:0 2px 6px rgba(16,24,63,.1);flex:none;display:flex;align-items:center;gap:6px;height:34px;padding:0 12px;border-radius:999px;color:#10183F;font-size:13px;font-weight:700;cursor:pointer;white-space:nowrap`)}>${i > 0 && html`<span style=${S(`width:8px;height:8px;border-radius:50%;background:${c.dot}`)}></span>`}${i ? c.label : 'All Spots'}</button>` : html`
        <button key=${i} onClick=${c.onClick} style=${S(`flex:none;display:flex;align-items:center;gap:6px;height:34px;padding:0 12px;border-radius:999px;border:none;background:${c.bg};color:${c.fg};font-size:13px;font-weight:700;cursor:pointer;white-space:nowrap`)}>${i > 0 && html`<span style=${S(`width:8px;height:8px;border-radius:50%;background:${c.dot}`)}></span>`}${i ? c.label : 'All Spots'}</button>`)}
      </nav>
      ${v.soonCard && html`<div style=${S('pointer-events:auto')}>${SoonCard(v.soonCard)}</div>`}
    </div>
    <div style=${S(`position:absolute;right:${v.frDock ? 336 : 16}px;bottom:${B(34)};z-index:600;display:${hide};flex-direction:column;align-items:center;gap:10px`)}>
      ${v.hasLayers && html`<button class="lg" onClick=${v.toggleLayers} aria-label="Map Layers" aria-expanded=${v.layersOpen} style=${S(`width:46px;height:46px;border-radius:16px;padding:0;display:flex;align-items:center;justify-content:center;cursor:pointer;${v.layersOn ? 'border:1px solid rgba(255,255,255,.5);background:#10183F;box-shadow:0 8px 24px rgba(16,24,63,.3)' : MDG + ';box-shadow:0 8px 24px rgba(16,24,63,.14)'};color:${v.layersOn ? '#FFC425' : '#10183F'}`)}>${Ico('M12 3l9 5-9 5-9-5z M3 13l9 5 9-5', 21, 'currentColor', 2.2)}</button>`}
      <button class="lg" onClick=${v.locateMe} aria-label="My Location" style=${S(`width:46px;height:46px;border-radius:16px;padding:0;display:flex;align-items:center;justify-content:center;cursor:pointer;${MDG};box-shadow:0 8px 24px rgba(16,24,63,.14);color:#1B3DB8`)}><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21 3L3 10.5l7.5 2.9L13.4 21z"></path></svg></button>
      ${!v.desk && !v.placing && html`<button onClick=${v.openAdd} aria-label="Add a Spot or Paste a Link" style=${S(`margin-top:6px;width:60px;height:60px;border-radius:50%;border:0;background:${THEME.dark ? '#FF6B1A' : '#1B3DB8'};color:#FFFFFF;box-shadow:0 10px 24px ${THEME.dark ? 'rgba(255,107,26,.45)' : 'rgba(27,61,184,.4)'};display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0`)}>${Ico('M12 5v14M5 12h14', 26, 'currentColor', 2.6)}</button>`}
    </div>
    ${v.layersOpen && v.mapChrome && html`
    <div role="dialog" aria-label="Map Layers" class="lg" style=${S(`position:absolute;right:76px;bottom:${B(v.desk ? 34 : 110)};z-index:700;width:236px;${GL};border-radius:26px;padding:8px;display:flex;flex-direction:column;gap:4px`)}>
      <div style=${S('display:flex;align-items:center;justify-content:space-between;padding:6px 8px 4px')}>
        <span style=${S('font-weight:900;font-style:italic;font-size:17px')}>Map Layers</span>
        <button onClick=${v.closeLayers} aria-label="Close" style=${S('width:30px;height:30px;border-radius:50%;border:0;background:rgba(16,24,63,.07);color:#10183F;font-weight:800;cursor:pointer')}>${XI()}</button>
      </div>
      ${v.layerRows.map(r => html`
      <button key=${r.key} onClick=${r.onClick} role="switch" aria-checked=${r.on} style=${S(`display:flex;align-items:center;gap:10px;min-height:52px;padding:8px 10px;border-radius:18px;border:0;background:${r.on ? 'rgba(255,255,255,.85)' : 'transparent'};color:#10183F;text-align:left;cursor:pointer;box-shadow:${r.on ? '0 4px 12px rgba(16,24,63,.1)' : 'none'}`)}>
        <span style=${S(`width:30px;height:30px;flex:none;border-radius:10px;background:${r.col};color:#fff;display:flex;align-items:center;justify-content:center`)}>${r.key === 'sub' ? Ico('M8 3h8a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3z M5 10h14 M8 21l2-4 M16 21l-2-4', 17, '#fff', 2) : r.key === 'bus' ? Ico('M6 3h12a2 2 0 0 1 2 2v11H4V5a2 2 0 0 1 2-2z M4 10h16 M7 19v2 M17 19v2 M4 16v3h16v-3', 17, '#fff', 2) : r.key === 'tram' ? Ico('M8 2h8 M12 2v3 M7 5h10a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z M5 11h14 M9 18l-2 4 M15 18l2 4', 17, '#fff', 2) : r.key === 'ferry' ? Ico('M3 17c2 1.5 4 1.5 6 0s4-1.5 6 0 4 1.5 6 0 M4 14l1.5-5h13L20 14 M8 9V6h8v3 M12 3v3', 17, '#fff', 2) : Ico('M5.5 17.5a3.5 3.5 0 1 0 0-.01z M18.5 17.5a3.5 3.5 0 1 0 0-.01z M5.5 17.5L9 9h6l3.5 8.5 M9 9l3 8.5 M8 6h3', 17, '#fff', 2)}</span>
        <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:1px')}><span style=${S('font-weight:800;font-size:14px')}>${r.label}</span><span style=${S('font-size:11.5px;font-weight:600;color:#4A5275')}>${r.sub}</span></span>
        <span aria-hidden="true" style=${S(`width:40px;height:24px;flex:none;border-radius:999px;background:${r.on ? '#1B3DB8' : 'rgba(16,24,63,.15)'};position:relative;transition:background .2s`)}><span style=${S(`position:absolute;top:2px;left:${r.on ? 18 : 2}px;width:20px;height:20px;border-radius:50%;background:#FFFFFF;box-shadow:0 1px 3px rgba(16,24,63,.3);transition:left .2s`)}></span></span>
      </button>`)}
      <div style=${S('padding:4px 10px 4px;font-size:10.5px;color:#6A7090')}>${v.layersNote}</div>
    </div>`}
    ${v.nearest && v.mapChrome && !v.layersOpen && html`
    <button class="lg" onClick=${v.nearest.onClick} aria-label=${'Nearest to You: ' + v.nearest.name + ', ' + v.nearest.big + ' ' + v.nearest.unit + ' Walk'} style=${S(`position:absolute;left:16px;right:${v.desk ? 82 : 92}px;bottom:${B(35)};height:58px;z-index:600;border-radius:29px;padding:0 16px 0 10px;display:flex;align-items:center;gap:10px;text-align:left;color:#10183F;cursor:pointer;${LIQ}`)}>
      <span style=${S('width:40px;height:40px;flex:none;border-radius:50%;background:linear-gradient(150deg,rgba(255,227,143,.9),rgba(255,196,37,.62));border:1px solid rgba(255,255,255,.7);box-shadow:inset 0 1.5px 1px rgba(255,255,255,.9),0 4px 10px rgba(255,196,37,.3);display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1')}><span style=${S('font-size:15px;font-weight:700')}>${v.nearest.big}</span><span style=${S('font-size:8.5px;font-weight:700')}>${String(v.nearest.unit).toUpperCase()}</span></span>
      <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column')}><span style=${S('font-size:11px;font-weight:600;color:#2E3658;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>Nearest to You</span><span style=${S('font-size:15px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${v.nearest.name}</span></span>
    </button>`}
    ${v.locLine && !v.nearest && html`
    <div class="lg" style=${S(`position:absolute;left:16px;right:${v.desk ? 82 : 92}px;bottom:${B(35)};min-height:58px;box-sizing:border-box;justify-content:center;z-index:600;${LIQ};border-radius:24px;padding:8px 14px;display:flex;flex-direction:column;gap:1px;box-shadow:0 8px 22px rgba(16,24,63,.2),inset 0 1px 0 rgba(255,255,255,.4)`)}>
      <span style=${S('font-size:12px;font-weight:800;color:#1B3DB8')}>${v.locTitle}</span><span style=${S('font-size:12px;font-weight:600;color:#3C4466;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${v.locSub}</span>
    </div>`}
    ${v.locFailOpen && html`
    <div class="lg" style=${S(`position:absolute;left:8px;right:8px;bottom:${B(108)};z-index:960;${GL2};border-radius:28px;padding:16px;display:flex;flex-direction:column;gap:10px`)}>
      <div style=${S('display:flex;justify-content:space-between;align-items:flex-start;gap:10px')}><div style=${S('font-weight:900;font-style:italic;font-size:20px;color:#1B3DB8;line-height:1.1')}>Can't Find You Yet</div>
        <button onClick=${v.closeLocFail} aria-label="Close" style=${S('flex:none;width:30px;height:30px;border-radius:50%;border:0;background:rgba(16,24,63,.07);color:#10183F;font-weight:800;cursor:pointer')}>${XI()}</button></div>
      <div style=${S('font-size:13px;line-height:1.4;color:#3C4466')}>${v.locFailMsg}</div>
      <div style=${S('display:grid;grid-template-columns:1fr 1fr;gap:8px')}>
        <button onClick=${v.locateMe} style=${S('height:42px;border-radius:14px;border:1.5px solid rgba(16,24,63,.14);background:#fff;color:#10183F;font-weight:800;font-size:13px;cursor:pointer')}>Try Again</button>
        <button onClick=${v.setHereOnMap} style=${S('height:42px;border-radius:14px;border:0;background:#FF6B1A;color:#fff;font-weight:800;font-size:13px;cursor:pointer')}>Tap Where I Am</button>
      </div>
    </div>`}
    ${v.placing && html`
    <div style=${S(`position:absolute;top:${T(52)};left:12px;right:12px;z-index:700;background:#FF6B1A;color:#fff;border-radius:24px;padding:14px 16px;display:flex;align-items:center;justify-content:space-between;gap:12px;box-shadow:0 8px 22px rgba(16,24,63,.2),inset 0 1px 0 rgba(255,255,255,.4)`)}>
      <div style=${S('display:flex;flex-direction:column;gap:2px')}><span style=${S('font-weight:900;font-stretch:100%;font-style:italic;font-size:18px')}>${v.placingTitle}</span><span style=${S('font-size:12px;font-weight:600')}>Zoom In to See Every Street</span></div>
      <button onClick=${v.cancelPlacing} style=${S('flex:none;height:36px;padding:0 14px;border:0;border-radius:999px;background:#10183F;color:#fff;font-weight:800;font-size:13px;cursor:pointer')}>Back</button>
    </div>`}
  </div>`;
}

// Explore: the hybrid "Command Center + Deck" design. Search, category chips and a glass matches card on top
// (filters live behind the navy button), then the matches as a swipeable deck: right adds to the plan, left skips,
// a tap opens the spot. "See All" still opens the full results list and map.
// What shows on the card while you swipe it ("Colour Wash"): the card floods green (Plan) or red (Skip) from the side
// it's heading to, a big Plan / Skip slides in, and a light bar on the edge fills until the swipe counts (90px).
function DeckStamp(p, kind) {
  p = Math.min(1, p); if (p <= 0) return null;
  const plan = kind === 'plan', rgb = plan ? '31,157,107' : '232,36,44', armed = p >= 1;
  const icon = plan ? 'M12 5v14M5 12h14' : 'M6 6l12 12M18 6L6 18';
  return html`
  <span aria-hidden="true" style=${S(`position:absolute;top:0;bottom:0;${plan ? 'left:0' : 'right:0'};width:${Math.round(40 + 60 * p)}%;pointer-events:none;background:linear-gradient(${plan ? '90deg' : '270deg'},rgba(${rgb},.92),rgba(${rgb},.6) 55%,rgba(${rgb},0))`)}></span>
  <span aria-hidden="true" style=${S(`position:absolute;top:14px;bottom:14px;${plan ? 'left:14px' : 'right:14px'};width:6px;border-radius:3px;background:rgba(255,255,255,.35);overflow:hidden;pointer-events:none`)}><span style=${S(`position:absolute;left:0;right:0;bottom:0;height:${Math.round(p * 100)}%;border-radius:3px;background:#fff;box-shadow:0 0 10px #fff`)}></span></span>
  <span aria-hidden="true" style=${S(`position:absolute;top:50%;${plan ? 'left:34px' : 'right:34px'};transform:translateY(-50%) translateX(${(plan ? -1 : 1) * 24 * (1 - p)}px);opacity:${p};display:flex;flex-direction:column;align-items:${plan ? 'flex-start' : 'flex-end'};gap:6px;color:#fff;pointer-events:none`)}>
    ${Ico(icon, 40, '#fff', 3)}
    <span style=${S('font-size:30px;font-weight:900;font-style:italic;letter-spacing:-1px;line-height:1')}>${plan ? 'Plan' : 'Skip'}</span>
    <span style=${S(`${MONO};font-size:10px;font-weight:800;letter-spacing:1.6px;opacity:.9`)}>${armed ? 'Let Go' : plan ? 'Add to Today' : 'Not Today'}</span>
  </span>`;
}

function DeckCard(c, i, v) {
  const front = i === 0, dx = front ? v.deckDx : 0;
  const fly = front && v.deckFly ? (v.deckFly === 'right' ? 'translateX(130%) rotate(22deg)' : 'translateX(-130%) rotate(-22deg)') : '';
  const tf = front ? (fly || `translateX(${dx}px) rotate(${dx / 16}deg)`) : i === 1 ? 'rotate(-3deg) translateY(8px) scale(.97)' : 'rotate(4deg) translateY(16px) scale(.94)';
  const still = front && dx !== 0 && !v.deckFly;
  const grad = `linear-gradient(150deg,${c.col}88,${c.col})`;
  return html`
  <div key=${c.id} class="lg" onPointerDown=${front ? c.onDown : null} onPointerMove=${front ? c.onMove : null} onPointerUp=${front ? c.onUp : null} onPointerCancel=${front ? c.onCancel : null}
    style=${S(`position:absolute;left:0;right:0;top:0;z-index:${3 - i};${GL};background:linear-gradient(150deg,rgba(255,255,255,.94),rgba(255,247,234,.8));border-radius:32px;padding:8px;display:flex;flex-direction:column;touch-action:pan-y;user-select:none;-webkit-user-select:none;cursor:${front ? 'grab' : 'default'};transform:${tf};transform-origin:50% 110%;opacity:${i === 2 ? .7 : 1};transition:${still ? 'none' : 'transform .24s ease, opacity .24s'}`)}>
    <div style=${S(`position:relative;height:230px;border-radius:25px;overflow:hidden;background:${grad};display:flex;align-items:center;justify-content:center`)}>
      <div aria-hidden="true" style=${S('position:absolute;inset:0;background-image:linear-gradient(rgba(255,255,255,.18) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.18) 1px,transparent 1px);background-size:24px 24px')}></div>
      <span style=${S('position:relative;opacity:.85')}>${CatIcon(c.emoji, 58, c.fg)}</span>
      ${Photo(c.img, c.bold + ' ' + c.light)}
      ${front && html`
      <span class="lg" style=${S(`position:absolute;left:10px;top:10px;${GLX};height:26px;padding:0 9px;border-radius:999px;display:flex;align-items:center;${MONO};font-size:10.5px;font-weight:700;color:#10183F;background:rgba(255,255,255,.55)`)}>${c.idx} / ${v.deckTotal}</span>
      ${(c.inPlan || c.visited) && html`<span style=${S(`position:absolute;right:10px;top:10px;height:26px;padding:0 9px;border-radius:999px;display:flex;align-items:center;gap:4px;${MONO};font-size:10.5px;font-weight:700;background:rgba(255,255,255,.85);color:${c.inPlan ? '#1B3DB8' : '#1F9D6B'}`)}>${c.inPlan ? 'In Plan' : 'Been Here'}</span>`}
      ${DeckStamp(Math.max(0, Math.min(1, (dx - 20) / 70)) + (v.deckFly === 'right' ? 1 : 0), 'plan')}
      ${DeckStamp(Math.max(0, Math.min(1, (-dx - 20) / 70)) + (v.deckFly === 'left' ? 1 : 0), 'skip')}`}
    </div>
    <div style=${S(`display:flex;align-items:center;gap:8px;padding:10px 4px 2px 8px;min-height:52px;visibility:${front ? 'visible' : 'hidden'}`)}>
      <div style=${S('flex:1;min-width:0')}>
        <div style=${S('font-size:21px;letter-spacing:-.6px;line-height:1.15;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}><span style=${S('font-weight:900')}>${c.bold}</span> <span style=${S('font-weight:200')}>${c.light}</span></div>
        <div style=${S(`${MONO};font-size:10px;font-weight:700;color:#4A5275;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis`)}>${c.meta}</div>
        ${(c.why || c.hours) && html`<div style=${S('font-size:12px;font-weight:700;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:' + (c.why ? '#7A4FD6' : c.hoursCol))}>${c.why || c.hours}</div>`}
      </div>
      ${front && html`
      <button onPointerDown=${e => e.stopPropagation()} onClick=${v.deckSkip} aria-label="Skip" style=${S(`width:46px;height:46px;flex:none;border-radius:50%;border:0;background:rgba(232,36,44,.12);color:#E8242C;display:flex;align-items:center;justify-content:center;cursor:pointer`)}>${Ico('M6 6l12 12M18 6L6 18', 18, 'currentColor', 2.8)}</button>
      <button onPointerDown=${e => e.stopPropagation()} onClick=${v.deckPlan} aria-label="Add to Plan" style=${S('width:50px;height:50px;flex:none;border-radius:50%;border:0;background:#FF6B1A;color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer;box-shadow:0 4px 10px rgba(255,107,26,.3)')}>${Ico('M12 5v14M5 12h14', 20, 'currentColor', 2.8)}</button>`}
    </div>
  </div>`;
}


// Explore: "Swipe + Peek Strip" (design EX1b). A big swipe deck (right = Plan, left = Skip, tap = open the spot),
// with a strip of every match underneath so you can see all your options and jump straight to one.
// The search bar takes a name or a vibe; its filter button opens When, Category, Price and Neighborhoods.
// Drawn in light colors like every other screen, so S() flips it for dark mode. FD() picks the few accents
// (purple, hours, skip) that need their own shade on a dark card.
const FEED_INK = '#10183F', FEED_GL = 'background:rgba(255,255,255,.62);-webkit-backdrop-filter:blur(20px) saturate(180%);backdrop-filter:blur(20px) saturate(180%);border:1px solid rgba(255,255,255,.9);box-shadow:0 8px 22px rgba(16,24,63,.08)';
const FD = (light, dark) => THEME.dark ? dark : light;
const FEED_BG = () => FD('#FFF3DF', '#0E1433');
const SPARK = 'M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z';
const SLIDERS = 'M4 7h10M18 7h2M4 17h4M12 17h8M16 5v4M10 15v4';
const FEED_STRIP_MAX = 60;

function FeedCard(f, i, v) {
  // Explore B (Kotis's pick): each match is a big photo card (or its category colour and icon) with a dark glass
  // panel at the bottom for its name, where it is and why. No buttons: swipe right = Plan, left = Skip, tap = open.
  // The very first card shows the swipe coach from Explore C (a hand with Skip and Plan); later cards don't.
  if (i > 1) return null;
  const front = i === 0, dx = front ? v.deckDx : 0;
  const fly = front && v.deckFly ? (v.deckFly === 'right' ? 'translateX(130%) rotate(10deg)' : 'translateX(-130%) rotate(-10deg)') : '';
  const tf = front ? (fly || `translateX(${dx}px) rotate(${dx / 30}deg)`) : 'none';
  const still = front && dx !== 0 && !v.deckFly, g = v.deckGrab;
  const meta = [f.tag, f.away].filter(Boolean).join(' · ');
  const coach = front && v.deckFirst && dx === 0 && !v.deckFly;
  const line = (t, col, w) => html`<div style=${S(`font-size:12.5px;font-weight:${w || 600};color:${col};white-space:nowrap;overflow:hidden;text-overflow:ellipsis`)}>${t}</div>`;
  const chev = d => Ico(d, 18, '#FFFFFF', 2.6);
  return html`
  <div key=${f.id} role=${front ? 'button' : null} aria-label=${front ? f.bold + ' ' + f.light + '. Swipe Right to Plan It, Left to Skip, or Tap to Open.' : null}
    onPointerDown=${front ? g.onDown : null} onPointerMove=${front ? g.onMove : null} onPointerUp=${front ? () => v.deckUp(f.id) : null} onPointerCancel=${front ? g.onCancel : null}
    aria-hidden=${front ? null : 'true'}
    style=${S(`position:absolute;top:${T(206)};left:16px;right:16px;bottom:${B(34)};z-index:${3 - i};overflow:hidden;border-radius:30px;box-shadow:0 18px 40px rgba(16,24,63,.24);background:linear-gradient(160deg,${f.col}AA,${f.col}),#FFFFFF;touch-action:pan-y;user-select:none;-webkit-user-select:none;cursor:${front ? 'grab' : 'default'};transform:${tf};transform-origin:50% 120%;transition:${still ? 'none' : 'transform .26s ease'};color:#FFFFFF`)}>
    <span aria-hidden="true" style=${S('position:absolute;left:50%;top:38%;transform:translate(-50%,-50%);opacity:.85')}>${CatIcon(f.emoji, 84, f.fg)}</span>
    ${Photo(f.img, front ? f.bold + ' ' + f.light : '')}
    ${front && html`
    ${DeckStamp(Math.max(0, Math.min(1, (dx - 20) / 70)) + (v.deckFly === 'right' ? 1 : 0), 'plan')}
    ${DeckStamp(Math.max(0, Math.min(1, (-dx - 20) / 70)) + (v.deckFly === 'left' ? 1 : 0), 'skip')}`}
    ${coach && html`
    <div aria-hidden="true" style=${S('position:absolute;inset:0;background:rgba(16,24,63,.35);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;color:#FFFFFF;padding-bottom:110px;pointer-events:none')}>
      <div style=${S('display:flex;align-items:center;gap:26px')}>
        <span style=${S('display:flex;align-items:center;gap:4px;font-size:13px;font-weight:700')}>${chev('M15 6l-6 6 6 6')}Skip</span>
        ${Ico('M9 11V5a1.5 1.5 0 0 1 3 0v5 M12 10V4a1.5 1.5 0 0 1 3 0v6 M15 10V6a1.5 1.5 0 0 1 3 0v8a6 6 0 0 1-6 6h-1a6 6 0 0 1-5-2.7L3.5 13a1.5 1.5 0 0 1 2.5-1.6L9 14', 44, '#FFFFFF', 1.8)}
        <span style=${S('display:flex;align-items:center;gap:4px;font-size:13px;font-weight:700')}>Plan${chev('M9 6l6 6-6 6')}</span>
      </div>
      <div style=${S('font-size:13px;font-weight:600;text-align:center;opacity:.95')}>Swipe Right to Plan It.<br/>Swipe Left to Skip.</div>
    </div>`}
    <div style=${S('position:absolute;left:0;right:0;bottom:0;padding:16px 18px 18px;background:rgba(16,24,63,.55);-webkit-backdrop-filter:blur(20px) saturate(1.5);backdrop-filter:blur(20px) saturate(1.5);border-top:1px solid rgba(255,255,255,.25);color:#FFFFFF;display:flex;flex-direction:column;gap:4px')}>
      ${(f.inPlan || f.visited || f.friend) && html`<div style=${S('display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:2px')}>
        ${(f.inPlan || f.visited) && html`<span style=${S(`height:22px;padding:0 9px;border-radius:999px;display:flex;align-items:center;font-size:11.5px;font-weight:700;background:${f.inPlan ? 'rgba(201,212,255,.22)' : 'rgba(127,224,168,.22)'};color:${f.inPlan ? '#C9D4FF' : '#7FE0A8'}`)}>${f.inPlan ? 'In Plan' : 'Been Here'}</span>`}
        ${f.friend && html`<span style=${S('display:flex;align-items:center;gap:5px;font-size:12.5px;font-weight:600;color:#FFD66B')}>${Ico(STAR, 13, '#FFD66B', 2)}${f.friend.score + ' from ' + f.friend.who}</span>`}
      </div>`}
      <div style=${S('display:flex;justify-content:space-between;align-items:center;gap:10px')}><span style=${S('min-width:0;font-size:20px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${f.bold} ${f.light}</span>${front && f.idx && html`<span style=${S('flex:none;font-size:11.5px;font-weight:700;opacity:.8;font-variant-numeric:tabular-nums')}>${f.idx}</span>`}</div>
      ${meta && line(meta, '#D5D9EE')}
      ${f.hours && line(f.hours, f.hoursDk || '#7FE0A8', 700)}
      ${f.why && line(f.why, '#D9C8FF')}
      ${(f.ev || f.dish) && line(f.ev ? f.ev.name + ' · ' + f.ev.rel : f.dish, f.ev ? '#FFB4A8' : '#FFFFFF')}
    </div>
  </div>`;
}

function FeedScreen(v, endCard, pill) {
  const mono = (t, col) => html`<span style=${S(`font-size:13px;font-weight:650;color:${col || '#4A5275'}`)}>${t}</span>`;
  const cards = v.deckEmpty || v.deckDone ? [] : v.feedItems.slice(v.deckPos, v.deckPos + 2);
  const empty = v.deckDone || v.deckEmpty;
  return html`
  <div style=${S(`--tt:0px;position:absolute;inset:0;display:${v.exPickDisplay};background:#F7F7F8;${GRID};overflow:hidden`)}>
    ${cards.map((f, i) => FeedCard(f, i, v)).reverse()}
    ${v.deckDone && html`<div style=${S(`position:absolute;left:16px;right:16px;top:${T(206)}`)}><div style=${S('position:relative;height:250px')}>${endCard('That’s All', v.deckTotal, 'You Saw Every Single One.\nShuffle for a New Order, or See Them All at Once.', [pill('See All', v.showResults), pill('Shuffle Again', v.deckShuffle, true)])}</div>${v.guideRecs.length > 0 && html`<button onClick=${v.goGuides} style=${S(`margin-top:12px;width:100%;display:flex;align-items:center;gap:12px;padding:10px;border-radius:22px;${GLC};font-family:inherit;color:#10183F;text-align:left;cursor:pointer`)}>
          <span style=${S('display:flex;flex:none')}>${v.guideRecs.slice(0, 3).map((g, j) => html`<span key=${g.key} style=${S(`margin-left:${j ? -14 : 0}px;border-radius:14px;box-shadow:0 0 0 2px #FFFFFF;display:flex`)}>${gdThumbG(g.cover, '', 44)}</span>`)}</span>
          <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:1px')}><span style=${S('font-size:15px;font-weight:800')}>Want More Spots?</span><span style=${S('font-size:12.5px;font-weight:600;color:#4A5275;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${v.guideRecN} Creator Guide${v.guideRecN === 1 ? '' : 's'} Picked for You</span></span>
          ${Ico('M9 6l6 6-6 6', 16)}</button>`}</div>`}
    ${v.deckEmpty && html`<div style=${S(`position:absolute;left:16px;right:16px;top:${T(206)}`)}><div style=${S('position:relative;height:250px')}>${v.exSaved ? endCard('Nothing', 'Matches Yet', 'Nothing Fits That, Bestie.\nTry Fewer Filters or Go Spot Something New!', [pill('Clear Filters', v.clearExAll), pill('Add a Spot', v.openAdd, true)]) : endCard('Your Map', 'Is Empty', 'Your Map Is Empty, Bestie.\nSave a Spot You Saw Online, or Start from a Creator’s Guide.', [v.guideRecN ? pill('Browse Guides', v.goGuides) : null, pill('Add a Spot', v.openAdd, true)].filter(Boolean))}</div></div>`}
    <nav aria-label="Filters" class="noscroll" style=${S(`position:absolute;top:${T(120)};left:0;right:0;z-index:5;display:flex;gap:8px;overflow-x:auto;padding:0 16px`)}>
      <button onClick=${v.openFeedSearch} aria-label=${'Search and Filters' + (v.feedFilterN ? ', ' + v.feedFilterN + ' On' : '')} style=${S('flex:none;height:36px;padding:0 13px;border-radius:999px;display:flex;align-items:center;gap:6px;font-family:inherit;font-size:13px;font-weight:700;white-space:nowrap;cursor:pointer;padding:0 12px;border:0;background:#1B3DB8;color:#FFFFFF')}>${Ico('M4 6h9 M17 6h3 M4 12h3 M11 12h9 M4 18h11 M19 18h1 M15 4v4 M9 10v4 M17 16v4', 16, '#FFFFFF', 2.2)}${v.feedFilterN ? 'Filters · ' + v.feedFilterN : 'Filters'}</button>
      ${[...v.feedWhenChips.filter(c => c.key === 'open'), ...v.feedCatChips].map(c => html`<button key=${c.key} onClick=${c.onClick} aria-pressed=${c.on} style=${S(`flex:none;height:36px;padding:0 13px;border-radius:999px;display:flex;align-items:center;gap:6px;font-family:inherit;font-size:13px;font-weight:700;white-space:nowrap;cursor:pointer;border:${c.on ? '0' : '1px solid rgba(16,24,63,.12)'};background:${c.on ? '#10183F' : '#FFFFFF'};color:${c.on ? '#FFFFFF' : '#10183F'}`)}><span style=${S(`width:8px;height:8px;border-radius:50%;background:${c.col}`)}></span>${c.label}</button>`)}
    </nav>
    <div style=${S(`position:absolute;top:${T(172)};left:20px;right:20px;z-index:5;display:flex;justify-content:space-between;align-items:center;gap:10px;font-size:12.5px;font-weight:600;color:${v.vibeOn ? '#5E35C0' : '#4A5275'}`)}>
      <span style=${S('min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${v.feedLine}</span>
      ${v.vibeOn ? html`<button onClick=${v.clearVibe} style=${S('flex:none;border:0;background:none;padding:0;font-family:inherit;font-size:12.5px;font-weight:700;color:#1B3DB8;cursor:pointer')}>Back to Keywords</button>`
        : v.exCount > 0 && html`<button onClick=${v.showResults} style=${S('flex:none;border:0;background:none;padding:0;font-family:inherit;font-size:12.5px;font-weight:700;color:#1B3DB8;cursor:pointer')}>See All</button>`}
    </div>
    ${v.exFiltersOpen && FeedSearch(v, mono)}
  </div>`;
}

// Search & filters for the feed: search your spots, vibe search, price and neighborhoods, and See All.
function FeedSearch(v, mono) {
  return html`
  <div style=${S('position:absolute;inset:0;z-index:6')}>
    <div onClick=${v.closeExFilters} style=${S('position:absolute;inset:0;background:rgba(10,15,46,.45)')}></div>
    <div class="lg noscroll" style=${S(`position:absolute;left:12px;right:12px;top:${T(112)};max-height:calc(100% - ${T(112)} - ${B(34)});overflow-y:auto;${GL};border-radius:30px;padding:14px;display:flex;flex-direction:column;gap:12px`)}>
      <div style=${S('display:flex;align-items:center;justify-content:space-between;padding:2px 4px 0')}>
        <div style=${S('font-size:24px;letter-spacing:-.7px')}>${I18N.zh ? html`<span style=${S('font-weight:800')}>Filter Your Spots</span>` : html`<span style=${S('font-weight:900;font-style:italic')}>Filter</span> <span style=${S('font-weight:200')}>Your Spots</span>`}</div>
        <button onClick=${v.closeExFilters} aria-label="Close Filters" style=${S('width:36px;height:36px;flex:none;border-radius:50%;border:0;background:rgba(16,24,63,.08);color:#10183F;font-weight:800;cursor:pointer')}>${XI()}</button>
      </div>
      <label style=${S('flex:none;height:48px;border-radius:999px;background:rgba(255,255,255,.85);border:1px solid rgba(16,24,63,.1);display:flex;align-items:center;gap:10px;padding:0 6px 0 16px;box-sizing:border-box')}>
        ${Ico(SPARK, 17, FD('#5E35C0', '#C9B6FF'), 2)}
        <input value=${v.exQuery} onInput=${v.onExQuery} onKeyDown=${e => { if (e.key === 'Enter' && v.showVibe) v.runVibe(); }} placeholder="Search a Name or Describe a Vibe" aria-label="Search or Describe a Vibe" enterkeyhint="search" style=${S(`flex:1;min-width:0;border:0;background:transparent;font-family:inherit;font-size:16px;font-weight:500;color:${FEED_INK};outline:none`)}/>
        ${v.exQuery && html`<button onClick=${v.clearExQuery} aria-label="Clear Search" style=${S('width:30px;height:30px;flex:none;border-radius:50%;border:0;background:rgba(16,24,63,.07);color:#10183F;cursor:pointer')}>${XI()}</button>`}
      </label>
      ${(v.showVibe || v.vibeBusy) && html`
      <button onClick=${() => { v.runVibe(); v.closeExFilters(); }} disabled=${v.vibeBusy} class=${v.vibeBusy ? 'ai-busy' : ''} style=${S('align-self:flex-start;max-width:100%;height:36px;padding:0 15px;border-radius:999px;border:0;background:#1B3DB8;color:#FFFFFF;font-family:inherit;font-size:14px;font-weight:650;cursor:pointer;display:flex;align-items:center;gap:7px')}>
        ${Ico(SPARK, 15, '#FFFFFF', 1.8)}<span style=${S('white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${v.vibeBusy ? 'Reading Your Spots…' : 'Vibe Search: “' + v.vibeQ + '”'}</span>
      </button>`}
      ${v.vibeMsg && html`<div style=${S('font-size:13px;font-weight:600;color:#D21F27')}>${Lines(v.vibeMsg)}</div>`}
      ${[['When', v.feedWhenChips, null], ['Category', v.feedCatChips, v.clearCatsLabel && v.clearCats]].map(([t, chips, clr]) => chips.length > 0 && html`
      <div key=${t} style=${S('display:flex;flex-direction:column;gap:7px')}>
        <div style=${S('display:flex;justify-content:space-between')}>${mono(t)}${clr && html`<button onClick=${clr} style=${S(`border:0;background:none;padding:0;cursor:pointer;${MONO};font-size:10.5px;font-weight:700;color:#1B3DB8`)}>Clear</button>`}</div>
        <div style=${S('display:flex;flex-wrap:wrap;gap:6px')}>
          ${chips.map(c => html`<button key=${c.key} onClick=${c.onClick} aria-pressed=${c.on} style=${S(`height:36px;padding:0 13px;border-radius:999px;cursor:pointer;font-size:13.5px;font-weight:800;display:flex;align-items:center;gap:7px;border:${c.on ? '0' : '1px solid rgba(16,24,63,.12)'};background:${c.on ? '#10183F' : 'rgba(255,255,255,.6)'};color:${c.on ? '#FFFFFF' : '#10183F'}`)}>
            ${c.col ? html`<span style=${S(`width:9px;height:9px;flex:none;border-radius:50%;background:${c.col}`)}></span>` : ''}${c.label}${c.n != null && html`<span style=${S(`${MONO};font-size:10px;font-weight:700;opacity:.65`)}>${c.n}</span>`}</button>`)}
        </div>
      </div>`)}
      ${v.exShowPrice && html`
      <div style=${S('display:flex;flex-direction:column;gap:7px')}>
        <div style=${S('display:flex;justify-content:space-between')}>${mono('Price · Restaurants')}${v.clearPricesLabel && html`<button onClick=${v.clearPrices} style=${S(`border:0;background:none;padding:0;cursor:pointer;${MONO};font-size:10.5px;font-weight:700;color:#1B3DB8`)}>Clear</button>`}</div>
        <div style=${S('display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;padding:4px;border-radius:999px;background:rgba(16,24,63,.06)')}>
          ${v.exPriceChips.map((p, i) => html`<button key=${i} onClick=${p.onClick} aria-pressed=${p.on} style=${S(`height:38px;border-radius:999px;border:0;cursor:pointer;font-weight:800;font-size:14px;background:${p.on ? '#10183F' : 'transparent'};color:${p.on ? '#FFC425' : '#10183F'}`)}>${p.label}</button>`)}
        </div>
      </div>`}
      ${v.exBoroughs.length > 0 && html`
      <div style=${S('display:flex;flex-direction:column;gap:7px')}>
        <div style=${S('display:flex;justify-content:space-between')}>${mono('Neighborhoods')}${v.clearAreasLabel && html`<button onClick=${v.clearAreas} style=${S(`border:0;background:none;padding:0;cursor:pointer;${MONO};font-size:10.5px;font-weight:700;color:#1B3DB8`)}>Clear</button>`}</div>
        ${v.exBoroughs.map((b, i) => html`
        <div key=${i} style=${S('display:flex;flex-wrap:wrap;gap:6px;align-items:center')}>
          ${html`<span style=${S(`${MONO};font-size:9.5px;font-weight:700;letter-spacing:1.1px;color:#E8242C;margin-right:2px`)}>${b.name}</span>`}
          ${b.areas.map((a, j) => html`<button key=${j} onClick=${a.onClick} aria-pressed=${a.on} style=${S(`height:32px;padding:0 11px;border-radius:999px;cursor:pointer;font-size:12.5px;font-weight:700;opacity:${a.op};border:${a.on ? '0' : '1px solid rgba(16,24,63,.12)'};background:${a.on ? '#1B3DB8' : 'rgba(255,255,255,.6)'};color:${a.on ? '#FFFFFF' : '#10183F'}`)}>${a.name}</button>`)}
        </div>`)}
      </div>`}
      <div style=${S('display:flex;gap:8px;flex:none')}>
        <button onClick=${v.clearExAll} style=${S('flex:1;height:44px;border-radius:999px;border:1.5px solid rgba(16,24,63,.14);background:rgba(255,255,255,.6);color:#10183F;font-weight:800;font-size:13.5px;cursor:pointer')}>Clear All</button>
        <button onClick=${v.exCount ? () => { v.closeExFilters(); v.showResults(); } : null} style=${S('flex:1;height:44px;border-radius:999px;border:1.5px solid rgba(16,24,63,.14);background:rgba(255,255,255,.6);color:#10183F;font-weight:800;font-size:13.5px;cursor:pointer')}>See All as a List</button>
      </div>
      <button onClick=${v.closeExFilters} style=${S('flex:none;height:48px;border-radius:999px;border:0;background:#FF6B1A;color:#FFFFFF;font-weight:800;font-size:15px;cursor:pointer')}>${v.exCount ? 'Show ' + v.exCount + (v.exCount === 1 ? ' Spot' : ' Spots') : 'No Matches Yet'}</button>
    </div>
  </div>`;
}

function ExploreScreen(v) {
  const mono = (t, col, extra) => html`<span style=${S(`${MONO};font-size:10.5px;font-weight:700;letter-spacing:1.1px;color:${col || '#4A5275'};${extra || ''}`)}>${t}</span>`;
  const endCard = (title, light, body, btns) => html`
    <div class="lg" style=${S(`position:absolute;left:0;right:0;top:0;${GL};border-radius:32px;padding:26px 20px;display:flex;flex-direction:column;align-items:center;gap:10px;text-align:center`)}>
      <div style=${S('font-size:26px;letter-spacing:-.8px;line-height:1.1')}><span style=${S('font-weight:900;font-style:italic')}>${title}</span> <span style=${S('font-weight:200')}>${light}</span></div>
      <div style=${S('font-size:14px;font-weight:500;color:#4A5275;line-height:1.4')}>${Lines(body)}</div>
      <div style=${S('display:flex;gap:8px;margin-top:6px;flex-wrap:wrap;justify-content:center')}>${btns}</div>
    </div>`;
  const pill = (label, onClick, dark) => html`<button onClick=${onClick} style=${S(`height:44px;padding:0 18px;border-radius:999px;border:${dark ? '0' : '1.5px solid rgba(16,24,63,.14)'};background:${dark ? '#10183F' : 'rgba(255,255,255,.7)'};color:${dark ? '#fff' : '#10183F'};font-weight:800;font-size:14px;cursor:pointer`)}>${label}</button>`;
  return html`
  <div data-screen-label="Explore" style=${S(`position:absolute;inset:0;--tt:${v.desk ? 0 : 52}px;display:${v.exDisplay};background:#F7F7F8;${GRID}`)}>
    ${FeedScreen(v, endCard, pill)}
    <div style=${S(`position:absolute;inset:0;display:${v.exResDisplay};flex-direction:column`)}>
      <div class="lg" style=${S(`flex:none;margin:${T(52)} 16px 0;${GL};border-radius:28px;padding:12px;display:flex;flex-direction:column;gap:10px;z-index:5`)}>
        <div style=${S('display:flex;justify-content:space-between;gap:8px')}>
          <button onClick=${v.backToPick} style=${S('border:0;background:rgba(16,24,63,.07);color:#10183F;font-weight:800;font-size:13px;height:34px;padding:0 14px;border-radius:999px;cursor:pointer')}>${Ico(BACK, 14)}Deck</button>
          <button onClick=${v.addAllToPlan} style=${S('border:0;background:#10183F;color:#FFC425;font-weight:800;font-size:13px;height:34px;padding:0 14px;border-radius:999px;cursor:pointer')}>+ Add All to Plan</button>
        </div>
        <div style=${S('padding:0 4px')}>
          <div style=${S('font-weight:900;font-style:italic;font-size:24px;letter-spacing:-.6px;line-height:1.05;color:#10183F;text-wrap:pretty')}>${v.exTitle}</div>
          <div style=${S('font-family:var(--mono);font-size:10.5px;font-weight:700;letter-spacing:.8px;color:#4A5275;margin-top:5px;text-transform:uppercase')}>${v.exSub}</div>
        </div>
        <div style=${S('display:grid;grid-template-columns:1fr 1fr;gap:4px;padding:4px;background:rgba(16,24,63,.07);border-radius:999px')}>
          <button onClick=${v.viewList} style=${S(`height:36px;border:0;border-radius:999px;background:${v.exView === 'list' ? '#10183F' : 'transparent'};color:${v.exView === 'list' ? '#FFC425' : '#10183F'};font-weight:800;font-size:14px;cursor:pointer`)}>List</button>
          <button onClick=${v.viewMap} style=${S(`height:36px;border:0;border-radius:999px;background:${v.exView === 'map' ? '#10183F' : 'transparent'};color:${v.exView === 'map' ? '#FFC425' : '#10183F'};font-weight:800;font-size:14px;cursor:pointer`)}>Map</button>
        </div>
      </div>
      <div style=${S('position:relative;flex:1;min-height:0;margin-top:8px')}>
        <div class="noscroll" style=${S(`position:absolute;inset:0;overflow-y:auto;padding:4px 16px ${B(124)};display:${v.exListDisplay};flex-direction:column;gap:10px`)}>
          ${v.resultCards.map((r, i) => html`
          <div key=${i} onClick=${r.onClick} style=${S(`flex:none;display:flex;gap:14px;align-items:stretch;width:100%;background:#fff;border:2px solid ${r.ring};border-radius:24px;padding:12px;cursor:pointer;box-shadow:0 2px 8px rgba(16,24,63,.06)`)}>
            <div style=${S(`position:relative;overflow:hidden;width:62px;flex:none;border-radius:16px;background:${r.catBg};color:${r.catFg};display:flex;align-items:center;justify-content:center;font-weight:900;font-stretch:100%;font-style:italic;font-size:30px`)}>${r.initial}${Photo(r.img)}</div>
            <div style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:4px;padding:2px 0')}>
              <div style=${S('display:flex;justify-content:space-between;align-items:flex-start;gap:8px')}><span style=${S('font-weight:800;font-size:17px;line-height:1.2')}>${r.name}</span>
                ${r.visited && html`<span style=${S('flex:none;font-size:11px;font-weight:800;background:#1F9D6B;color:#fff;padding:3px 8px;border-radius:999px')}>Been Here</span>`}</div>
              <div style=${S('display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:13px;font-weight:600;color:#4A5275')}><span>${r.catName} · ${r.area}</span>${r.hasPrice && html`<span style=${S('font-weight:900;color:#1F9D6B')}>${r.price}</span>`}</div>
              ${r.hasNote && Note(r.note, 'font-size:13px;color:#3C4466;line-height:1.35')}
              <div style=${S('display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:2px')}>
                <span style=${S(`font-size:11px;font-weight:700;background:${r.srcBg};color:#fff;padding:3px 8px;border-radius:6px`)}>${r.srcLabel}</span>
                <button onClick=${r.onPlan} style=${S(`height:30px;padding:0 12px;border-radius:999px;border:1.5px solid rgba(16,24,63,.14);background:${r.planBg};color:${r.planFg};font-weight:800;font-size:12px;cursor:pointer`)}>${r.planLabel}</button>
              </div>
            </div>
          </div>`)}
          ${v.noResults && html`
          <div style=${S('text-align:center;padding:40px 20px;display:flex;flex-direction:column;gap:12px;align-items:center')}>
            <div style=${S('font-weight:900;font-stretch:100%;font-style:italic;font-size:24px;color:#1B3DB8')}>Nothing Here Yet</div>
            <div style=${S('font-size:14px;color:#4A5275')}>Try Another Area, or Save a Spot You Saw Online.</div>
            <button onClick=${v.openAdd} style=${S('height:46px;padding:0 20px;border:0;border-radius:999px;background:#FF6B1A;color:#fff;font-weight:800;font-size:15px;cursor:pointer')}>Add a Spot</button>
          </div>`}
        </div>
        <div ref=${v.exMapRef} style=${S(`position:absolute;inset:0;visibility:${v.exMapVis}`)}></div>
      </div>
    </div>
  </div>`;
}

// Route: the map fills the screen under a glass panel (total time, ride vs walk, start point) and a timeline
// sheet. The sheet sits halfway up; drag or tap its handle to pull it up (the panel shrinks to two pills).
// Each stop gets a clock time from the "Leave At" time, the travel legs and how long you stay (tap STAY to change it).
// Route (design RT-G2 · Floating Cards): the map fills the screen; a glass bar on top with the trip time and the start
// point (tap it for start, leave time); stops are glass cards you swipe sideways above Start Route.
const RT_DARK = 'background:linear-gradient(150deg,rgba(16,24,63,.72),rgba(16,24,63,.52));-webkit-backdrop-filter:blur(22px) saturate(180%);backdrop-filter:blur(22px) saturate(180%);border:1px solid rgba(255,255,255,.28);box-shadow:inset 0 1.5px 0 rgba(255,255,255,.3),0 14px 34px rgba(16,24,63,.3)';
function PlanScreen(v) {
  const mono = (t, col, extra) => html`<span style=${S(`${MONO};font-size:10.5px;font-weight:700;letter-spacing:.9px;color:${col || '#4A5275'};${extra || ''}`)}>${t}</span>`;
  const startLbl = (v.planStartChips.find(c => c.bg !== '#fff') || {}).label || 'Start';
  const small = (label, on, d, op, extra) => html`<button onClick=${on} aria-label=${label} style=${S(`width:32px;height:30px;border-radius:999px;border:0;background:rgba(16,24,63,.07);color:#10183F;display:flex;align-items:center;justify-content:center;cursor:pointer;opacity:${op == null ? 1 : op};${extra || ''}`)}>${Ico(d, 14, 'currentColor', 2.6)}</button>`;
  const legLine = (bullets, walk, txt, open) => html`<button onClick=${open} disabled=${!open} style=${S(`align-self:flex-start;border:0;background:none;padding:0;display:flex;align-items:center;gap:6px;color:#1B3DB8;cursor:${open ? 'pointer' : 'default'};min-height:22px`)}>
    ${walk ? Ico(WALK_D, 14, '#1B3DB8') : html`<span style=${S('display:flex;gap:3px')}>${bullets.map(Bul)}</span>`}${mono(txt + (open ? ' · Maps' : ''), '#1B3DB8', 'font-size:9.5px')}</button>`;
  const card = (key, body, extra) => html`<div key=${key} class="lg" style=${S(`${GL};flex:none;width:252px;scroll-snap-align:center;border-radius:26px;padding:12px;box-sizing:border-box;display:flex;flex-direction:column;gap:9px;${extra || ''}`)}>${body}</div>`;
  return html`
  <div data-screen-label="Plan" style=${S(`position:absolute;inset:0;--tt:${v.desk ? 0 : 96}px;display:${v.planDisplay}`)}>
    <div ref=${v.planMapRef} style=${S('position:absolute;inset:0')}></div>
    <div style=${S(`position:absolute;top:${T(74)};left:14px;right:14px;z-index:600;display:flex;flex-direction:column;gap:8px`)}>
      <div class="lg" data-plan-top style=${S(`${GL};min-height:56px;border-radius:999px;display:flex;align-items:center;gap:10px;padding:0 8px 0 20px`)}>
        ${v.planHas ? html`<span style=${S('display:flex;align-items:baseline;white-space:nowrap')}>${v.planHr > 0 && html`<span style=${S('font-size:26px;font-weight:200;letter-spacing:-1px')}>${v.planHr}</span><span style=${S('font-size:13px;font-weight:300;margin:0 5px 0 2px')}>Hr</span>`}<span style=${S('font-size:26px;font-weight:200;letter-spacing:-1px')}>${v.planMin}</span><span style=${S('font-size:13px;font-weight:300;margin-left:2px')}>Min</span></span>
          <span aria-hidden="true" style=${S('width:1px;height:26px;background:rgba(16,24,63,.15);flex:none')}></span>
          <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:3px')}>${mono(`${v.planStopsN} ${v.planStopsN === 1 ? 'Stop' : 'Stops'} · ${v.planRide > 0 ? v.planRide + ' Ride' : 'All Walk'}`, '#10183F', 'font-size:10px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}${mono(`${v.planEndLabel === 'Back Home' ? 'Home' : 'Done'} ${v.endClock}`, '#4A5275', 'font-size:9.5px;white-space:nowrap')}</span>`
        : html`<span style=${S('flex:1;font-size:21px;font-weight:900;font-style:italic;letter-spacing:-.5px;white-space:nowrap')}>Plan${I18N.zh ? '' : html` <span style=${S('font-weight:200;font-style:normal')}>A Day</span>`}</span>`}
        <button onClick=${v.togglePlanStart} aria-expanded=${v.planStartOpen} aria-label=${'Start From: ' + startLbl} style=${S('flex:none;height:40px;max-width:130px;padding:0 12px 0 14px;border-radius:999px;border:0;background:#10183F;color:#FFC425;font-size:12.5px;font-weight:800;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:flex;align-items:center;gap:4px')}>${startLbl.replace(/ \(Set It\)$/, '')}${Ico('M6 9l6 6 6-6', 13, 'currentColor', 2.8)}</button>
      </div>
      ${v.planStartOpen && html`<div class="lg" style=${S(`${GL};border-radius:24px;padding:12px;display:flex;flex-direction:column;gap:10px`)}>
        ${mono('Start From')}
        <div style=${S('display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;padding:4px;border-radius:999px;background:rgba(255,255,255,.4);border:1px solid rgba(255,255,255,.7)')}>
          ${v.planStartChips.map((c, i) => html`<button key=${i} onClick=${c.onClick} aria-pressed=${c.bg !== '#fff'} style=${S(`height:34px;padding:0 6px;border-radius:999px;border:0;background:${c.bg !== '#fff' ? '#10183F' : 'transparent'};color:${c.bg !== '#fff' ? '#FFC425' : '#10183F'};font-weight:800;font-size:12px;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis`)}>${c.label}</button>`)}
        </div>
        ${v.planStartMsg && html`<div style=${S('font-size:12px;font-weight:700;color:#E8242C;padding:0 4px')}>${v.planStartMsgText}</div>`}
        ${v.planChangeHome && html`<div style=${S('display:flex;align-items:center;gap:10px;min-height:36px;padding:0 4px')}>
          <span style=${S('flex:1;min-width:0;font-size:13px;font-weight:700;color:#4A5275;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>Home · ${v.homeArea}</span>
          <button onClick=${v.changeHomePlan} style=${S('height:32px;padding:0 14px;border-radius:999px;border:0;background:rgba(27,61,184,.12);color:#1B3DB8;font-family:inherit;font-weight:800;font-size:12.5px;cursor:pointer')}>Change Home</button>
        </div>`}
        ${v.planHas && html`<label style=${S('display:flex;align-items:center;gap:10px;min-height:40px;padding:0 4px')}>
          <span style=${S('flex:1;font-size:14px;font-weight:800')}>Leave At</span>
          <span style=${S('position:relative')}><span style=${S(`height:32px;padding:0 12px;border-radius:999px;background:#10183F;color:#FFC425;${MONO};font-size:11px;font-weight:700;display:flex;align-items:center`)}>${v.leaveClock}</span><input type="time" value=${v.planLeave} onChange=${v.onPlanLeave} aria-label="Leave At" style=${S('position:absolute;inset:0;opacity:0;width:100%;height:100%;cursor:pointer')}/></span>
        </label>`}
      </div>`}
    </div>
    <div class="lg" data-plan-bottom style=${S(`position:absolute;left:10px;right:10px;bottom:${B(v.planHas ? 96 : 28)};z-index:650;${GL};background:rgba(255,255,255,.66);border-radius:32px;padding:14px 14px 12px;display:flex;flex-direction:column;gap:12px`)}>
      <div style=${S('display:flex;align-items:center;gap:8px;padding:0 4px')}>
        <span style=${S('flex:1;min-width:0;font-size:19px;font-weight:700;letter-spacing:-.02em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${v.planHas ? 'Today' : 'Plan a Day'}</span>
        ${v.planHas && v.planStopsN > 1 && html`<button onClick=${v.togglePlanEdit} aria-pressed=${v.planEdit} style=${S(`height:32px;padding:0 13px;border-radius:999px;border:0;background:${v.planEdit ? '#10183F' : 'rgba(16,24,63,.07)'};color:${v.planEdit ? '#FFFFFF' : '#10183F'};font-size:13px;font-weight:600;cursor:pointer;white-space:nowrap`)}>${v.planEdit ? 'Done' : 'Edit'}</button>`}
        ${v.planHas && v.planStopsN > 1 && !v.planEdit && html`<button onClick=${v.autoOrder} style=${S('height:32px;padding:0 13px;border-radius:999px;border:0;background:rgba(16,24,63,.07);color:#1B3DB8;font-size:13px;font-weight:600;cursor:pointer;white-space:nowrap')}>Auto-Order</button>`}
        <button onClick=${v.openPicker} aria-label="Add Spots" style=${S('width:32px;height:32px;border-radius:50%;border:0;background:#1B3DB8;color:#FFFFFF;display:flex;align-items:center;justify-content:center;cursor:pointer;flex:none')}>${Ico('M12 5v14M5 12h14', 17, 'currentColor', 2.6)}</button>
      </div>
      ${v.planEmpty ? html`
      <div style=${S('padding:0 4px 4px;font-size:14px;color:#4A5275;line-height:1.45')}>No Stops Yet. Tap + To Add Spots, or Plan on Any Place.</div>`
      : v.planEdit ? html`
        <div class="noscroll" style=${S('display:flex;gap:10px;overflow-x:auto;scroll-snap-type:x mandatory;padding:4px 2px 6px;scroll-padding:0 2px')}>
          ${v.planEmpty ? card('empty', html`
            <div style=${S('font-weight:900;font-style:italic;font-size:21px')}>No Stops <span style=${S('font-weight:200;font-style:normal')}>Yet</span></div>
            <div style=${S('font-size:13px;color:#4A5275;line-height:1.4')}>Tap + To Add Spots, or “+ Plan” on Any Place.</div>
            <button onClick=${v.openPicker} style=${S('align-self:flex-start;height:40px;padding:0 16px;border-radius:999px;border:0;background:#10183F;color:#fff;font-weight:800;font-size:13.5px;cursor:pointer')}>+ Add Spots</button>`, 'width:calc(100% - 0px)') : html`
          ${v.planRows.map((p, i) => card(p.id, html`
            ${p.hasLeg && legLine(p.legBullets, p.legWalk, p.legText.replace(/^(Subway|Walk|Drive) · ~/, '').replace(/ · .*$/, '') + (p.legWalk ? ' Walk' : ''), p.legOpen)}
            <button onClick=${p.onClick} style=${S('border:0;background:none;padding:0;display:flex;align-items:center;gap:10px;text-align:left;color:#10183F;cursor:pointer;min-width:0')}>
              <span style=${S('position:relative;flex:none')}><span style=${S(`position:relative;overflow:hidden;width:46px;height:46px;border-radius:14px;background:${p.catBg};color:${p.catFg};display:flex;align-items:center;justify-content:center;box-shadow:inset 0 2px 1px rgba(255,255,255,.35)`)}>${CatIcon(p.catEmoji, 20, p.catFg)}${Photo(p.img)}</span><span style=${S(`position:absolute;top:-5px;left:-5px;width:21px;height:21px;border-radius:50%;background:#10183F;color:#FFC425;border:2px solid #FFFFFF;${MONO};font-size:10px;font-weight:700;display:flex;align-items:center;justify-content:center`)}>${p.num}</span></span>
              <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:3px')}>${mono(p.time, i === 0 ? inkOf('#FF6B1A') : '#4A5275', 'font-size:10px')}<span style=${S('font-size:16px;font-weight:900;line-height:1.15;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${p.name}</span></span>
            </button>
            <div style=${S('display:flex;align-items:center;gap:6px;min-width:0')}>
              ${mono(p.area, '#4A5275', 'font-size:9.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;flex:1')}
              <button onClick=${p.cycleStay} aria-label=${'Stay ' + p.stayLbl.toLowerCase() + ', Tap to Change'} style=${S(`flex:none;height:26px;padding:0 9px;border-radius:999px;border:0;background:rgba(255,196,37,.55);color:#10183F;${MONO};font-size:9.5px;font-weight:700;cursor:pointer`)}>${p.stayLbl}</button>
            </div>
            <div style=${S('display:flex;gap:6px;align-items:center')}>
              ${small('Move Earlier', p.up, 'M15 6l-6 6 6 6', p.upOp)}${small('Move Later', p.down, 'M9 6l6 6-6 6', p.downOp)}
              <span style=${S('flex:1')}></span>
              ${small('Remove ' + p.name, p.remove, 'M6 6l12 12M18 6L6 18', 1, 'background:#FFE2DF;color:#E8242C')}
            </div>`))}
          ${card('end', html`
            ${v.planBack && legLine(v.planBack.bullets, v.planBack.walk, v.planBack.min + (v.planBack.walk ? ' Walk' : ''), null)}
            ${mono(v.endClock, '#4A5275', 'font-size:10px')}
            <div style=${S('font-size:16px;font-weight:900')}>${v.planEndLabel}</div>
            ${mono('Times Are Estimates · Tap a Leg for Live Times', '#6A7090', 'font-size:9px;letter-spacing:.4px;line-height:1.5')}
            <button onClick=${v.clearPlan} style=${S('align-self:flex-start;height:32px;padding:0 14px;border-radius:999px;border:0;background:#FFE2DF;color:#E8242C;font-weight:800;font-size:12.5px;cursor:pointer')}>Clear Plan</button>`, 'width:180px;justify-content:center')}`}
        </div>`
      : html`
      <div class="noscroll" style=${S('overflow-x:auto;margin:0 -4px;padding:0 4px')}>
        <div style=${S(`position:relative;display:grid;grid-template-columns:repeat(${v.planRows.length + (v.planBack ? 1 : 0)},minmax(78px,1fr));min-width:100%`)}>
          <div aria-hidden="true" style=${S(`position:absolute;left:${50 / (v.planRows.length + (v.planBack ? 1 : 0))}%;right:${50 / (v.planRows.length + (v.planBack ? 1 : 0))}%;top:28px;height:6px;border-radius:3px;background:#1B3DB8`)}></div>
          ${[...v.planRows, ...(v.planBack ? [{ id: 'end', end: true }] : [])].map((p, i, all) => {
            const nx = all[i + 1], leg = nx && (nx.end ? v.planBack && v.planBack.min : nx.hasLeg && nx.legText.replace(/^(Subway|Walk|Drive) · ~/, '').replace(/ · .*$/, ''));
            return html`
            <div key=${p.id} style=${S('position:relative;display:flex;flex-direction:column;align-items:center;text-align:center;min-width:0;padding:0 3px')}>
              <span style=${S('font-size:11.5px;font-weight:600;color:#4A5275;height:15px;font-variant-numeric:tabular-nums;white-space:nowrap')}>${String(p.end ? v.endClock : p.time).replace(/\s?[AP]M$/i, '')}</span>
              <button onClick=${p.end ? null : p.onClick} aria-label=${p.end ? v.planEndLabel : (i + 1) + ': ' + p.name} style=${S(`margin-top:4px;width:28px;height:28px;border-radius:50%;border:0;padding:0;background:${p.end ? '#1B3DB8' : '#FFFFFF'};box-shadow:inset 0 0 0 4px #1B3DB8;color:${p.end ? '#FFFFFF' : '#10183F'};font-size:12px;font-weight:700;display:flex;align-items:center;justify-content:center;cursor:${p.end ? 'default' : 'pointer'};position:relative;z-index:1`)}>${p.end ? Ico('M4 11l8-7 8 7v9H4z', 13, 'currentColor', 2.6) : i + 1}</button>
              <button onClick=${p.end ? null : p.onClick} style=${S('margin-top:7px;border:0;background:none;padding:0;color:#10183F;font-family:inherit;font-size:13px;font-weight:600;line-height:1.2;max-width:100%;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;cursor:pointer')}>${p.end ? v.planEndLabel : p.name}</button>
              ${leg && html`<span style=${S('position:absolute;right:0;top:0;transform:translateX(50%);font-size:11px;font-weight:600;color:#1B3DB8;white-space:nowrap;display:flex;align-items:center;gap:2px')}>${(nx.end ? v.planBack.walk : nx.legWalk) ? Ico('M13 4a1.5 1.5 0 1 0 0 3a1.5 1.5 0 0 0 0-3z M10 21l2-6 3 3v3 M9 11l3-3 3 3 2 1 M12 8l-2 6', 11, 'currentColor', 2.4) : html`<span style=${S('display:flex;transform:scale(.7);margin:-3px')}>${((nx.end ? v.planBack.bullets : nx.legBullets) || []).slice(0, 1).map(Bul)}</span>`}${String(leg).replace(/\s*min$/i, 'm')}</span>`}
            </div>`; })}
        </div>
      </div>
      <div style=${S('font-size:11.5px;color:#6A7090;padding:0 4px')}>Times Are Estimates. Tap a Stop to Open It.</div>`}
    </div>
    ${v.planHas && html`
    <div style=${S(`position:absolute;left:14px;right:14px;bottom:${B(28)};z-index:700;display:flex`)}>
      <button onClick=${v.startRoute} disabled=${v.planStopsN < 2 && v.planFromFirst} style=${S(`flex:1;height:56px;border-radius:999px;border:0;background:#10183F;color:#FFFFFF;box-shadow:0 12px 28px rgba(16,24,63,.3);display:flex;align-items:center;justify-content:space-between;padding:0 7px 0 22px;font-size:16px;font-weight:600;cursor:pointer;opacity:${v.planStopsN < 2 && v.planFromFirst ? .5 : 1}`)}>Start Route in Maps
        <span style=${S('width:42px;height:42px;border-radius:50%;background:#FFC425;display:flex;align-items:center;justify-content:center')}>${Ico('M5 12h14M13 6l6 6-6 6', 19, '#10183F', 2.6)}</span></button>
    </div>`}
  </div>`;
}

// Swipe a sheet down to close it (like iOS sheets). Starts only when the sheet is scrolled to the top and the finger
// moves down; the sheet follows the finger and closes past ~110px or on a quick flick, else springs back.
// Native listeners so the touchmove can stop the page from scrolling; attached once per element.
// Swipe the Friends drawer left to close it: it follows your finger and closes past ~80px or on a quick flick.
const dragLeft = onClose => el => {
  if (!el) return; el._close = onClose; if (el._dl) return; el._dl = 1;
  let x0 = null, y0 = 0, dx = 0, t0 = 0, on = false, just = 0;
  const panel = () => el.querySelector('aside');
  const start = (x, y) => { x0 = x; y0 = y; dx = 0; t0 = Date.now(); on = false; };
  const move = (x, y, e) => {
    if (x0 == null) return; const d = x - x0, dv = y - y0;
    if (!on) { if (d < -10 && Math.abs(d) > Math.abs(dv) * 1.3) { on = true; const p = panel(); if (p) { p.style.animation = 'none'; p.style.transition = 'none'; } } else if (Math.abs(dv) > 12 || d > 10) { x0 = null; return; } else return; }
    dx = Math.min(0, d); if (e && e.cancelable) e.preventDefault();
    const p = panel(); if (p) p.style.transform = `translateX(${dx}px)`; el.style.background = `rgba(16,24,63,${Math.max(0, .12 + dx / 2400)})`;
  };
  const end = () => {
    if (x0 == null) return; x0 = null; if (!on) return; on = false; just = Date.now();
    const p = panel(); if (!p) return;
    const fast = -dx / Math.max(1, Date.now() - t0) > .5 && dx < -30;
    p.style.transition = 'transform .22s cubic-bezier(.2,.8,.2,1)';
    if (dx < -80 || fast) { p.style.transform = 'translateX(-105%)'; el.style.background = 'rgba(16,24,63,0)'; setTimeout(() => { el._close && el._close(); }, 200); }
    else { p.style.transform = ''; el.style.background = ''; }
  };
  el.addEventListener('touchstart', e => start(e.touches[0].clientX, e.touches[0].clientY), { passive: true });
  el.addEventListener('touchmove', e => move(e.touches[0].clientX, e.touches[0].clientY, e), { passive: false });
  el.addEventListener('touchend', end); el.addEventListener('touchcancel', end);
  el.addEventListener('click', e => { if (Date.now() - just < 350) { e.stopPropagation(); e.preventDefault(); } }, true);
};
const dragDown = onClose => el => {
  // Swipe down to close, like iPhone sheets: the sheet follows your finger 1:1, starts the moment you pull down with
  // everything under your finger scrolled to the top (even mid-gesture), and either glides away at your swipe's speed
  // or springs back. Works on any bottom sheet, with or without its own scrolling list inside. The dimmed backdrop
  // (the sheet's parent, or a backdrop just before it) fades as you pull. Sideways swipes, sliders, text boxes and
  // anything with its own drag (touch-action:none, or data-nodrag) are left alone.
  if (!el) return; el._close = onClose; if (el._dd) return; el._dd = 1;
  el.style.overscrollBehavior = 'contain';
  let y0 = null, x0 = 0, yAnchor = null, dy = 0, on = false, just = 0, raf = 0, last = [], tgt = null, dim = null, dimBg = null, saved = null;
  const scrolled = () => { for (let n = tgt; n && n.nodeType === 1; n = n.parentElement) { if (n.scrollTop > 0) return true; if (n === el) break; } return false; };
  const blocked = t => { if (!t || !t.closest) return false;
    if (t.closest('[data-nodrag],textarea,select,input[type=range],[contenteditable=true]')) return true;
    for (let n = t; n && n !== el; n = n.parentElement) { const ta = getComputedStyle(n).touchAction; if (ta === 'none' || ta === 'pan-x') return true; }
    return false; };
  const findDim = () => {
    const pick = n => { if (!n || n.nodeType !== 1) return null; const c = getComputedStyle(n).backgroundColor, m = /rgba?\(([^)]+)\)/.exec(c || '');
      if (!m) return null; const p = m[1].split(',').map(x => parseFloat(x)); if (p.length < 4 || !(p[3] > 0)) return null; return [n, p, n.style.backgroundColor]; };
    const prev = el.previousElementSibling, prevDim = prev && !prev.children.length && pick(prev);
    return prevDim || (el.parentElement && el.parentElement.children.length <= 2 && pick(el.parentElement)) || null; };
  const paint = () => { raf = 0; el.style.transform = `translate3d(0,${dy}px,0)`;
    if (dim) { const h = el.offsetHeight || 600, k = Math.max(0, 1 - Math.max(0, dy) / h), p = dim[1]; dim[0].style.backgroundColor = `rgba(${p[0]},${p[1]},${p[2]},${p[3] * k})`; } };
  const start = (y, x, t) => { y0 = blocked(t) ? null : y; x0 = x; tgt = t; yAnchor = null; dy = 0; on = false; last = [[y, performance.now()]]; };
  const move = (y, x, e) => {
    if (y0 == null) return; last.push([y, performance.now()]); if (last.length > 6) last.shift();
    if (!on) {
      if (scrolled()) { y0 = y; x0 = x; return; }               // still scrolling the content: wait until it reaches the top
      const d = y - y0, dx = x - x0;
      if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(d)) { y0 = null; return; }   // a sideways swipe (a row of chips): not ours
      if (d > 6) { on = true; yAnchor = y; saved = [el.style.transition, el.style.transform]; el.style.transition = 'none'; el.style.willChange = 'transform';
        dim = findDim(); if (dim) dim[0].style.transition = 'none';
        const ae = document.activeElement; if (ae && el.contains(ae) && ae.blur && /^(INPUT|TEXTAREA)$/.test(ae.tagName)) ae.blur(); }
      else if (d < -6) { y0 = y; x0 = x; return; } else return;
    }
    const d = y - yAnchor; dy = d > 0 ? d : d / 6;               // a little give if you push back up
    if (e && e.cancelable) e.preventDefault(); if (!raf) raf = requestAnimationFrame(paint);
  };
  const end = () => {
    if (y0 == null) return; y0 = null; if (!on) return; on = false; just = Date.now(); if (raf) { cancelAnimationFrame(raf); raf = 0; }
    const [a, b] = [last[0], last[last.length - 1]], vel = (b[0] - a[0]) / Math.max(1, b[1] - a[1]);   // px per ms, recent moves only
    const h = el.offsetHeight || 600, d = dim;
    if (dy > Math.min(140, h * .25) || (vel > .45 && dy > 24)) {
      const left = h + 40 - dy, ms = Math.round(Math.max(160, Math.min(320, left / Math.max(vel, 1.6))));
      el.style.transition = `transform ${ms}ms cubic-bezier(.25,.6,.35,1)`; el.style.transform = `translate3d(0,${h + 40}px,0)`;
      if (d) { const p = d[1]; d[0].style.transition = `background-color ${ms}ms linear`; d[0].style.backgroundColor = `rgba(${p[0]},${p[1]},${p[2]},0)`; }
      setTimeout(() => { el.style.transition = saved ? saved[0] : 'none'; el.style.transform = saved ? saved[1] : ''; el.style.willChange = '';
        if (d) { d[0].style.transition = ''; d[0].style.backgroundColor = d[2]; } el._close && el._close(); }, ms);
    } else {
      el.style.transition = 'transform .38s cubic-bezier(.2,1.25,.35,1)'; el.style.transform = saved ? saved[1] : '';
      if (d) { d[0].style.transition = 'background-color .3s'; d[0].style.backgroundColor = d[2]; }
      setTimeout(() => { el.style.willChange = ''; if (saved && !on && y0 == null) el.style.transition = saved[0]; if (d) d[0].style.transition = ''; }, 400);
    }
  };
  el.addEventListener('touchstart', e => { if (e.touches.length > 1) { y0 = null; return; } start(e.touches[0].clientY, e.touches[0].clientX, e.target); }, { passive: true });
  el.addEventListener('touchmove', e => { if (e.touches.length > 1) { if (on) end(); y0 = null; return; } move(e.touches[0].clientY, e.touches[0].clientX, e); }, { passive: false });
  el.addEventListener('touchend', end); el.addEventListener('touchcancel', end);
  // Mouse (desktop testing): drag from anywhere on the sheet that isn't a text box or button.
  el.addEventListener('mousedown', e => { if (e.button || (e.target.closest && e.target.closest('input,button,a,label'))) return; start(e.clientY, e.clientX, e.target);
    const mm = ev => move(ev.clientY, ev.clientX, ev), mu = () => { end(); window.removeEventListener('mousemove', mm); window.removeEventListener('mouseup', mu); };
    window.addEventListener('mousemove', mm); window.addEventListener('mouseup', mu); });
  // A drag isn't a tap on whatever it started over.
  el.addEventListener('click', e => { if (Date.now() - just < 350) { e.stopPropagation(); e.preventDefault(); } }, true);
};

function PlaceCard(v) {
  // Island Line: a floating glass card with the name, then the nearest station as a navy sign (tap for Get There),
  // what friends say, round action buttons and one blue Get There.
  const sel = v.sel, onMap = v.onMapTab;
  const words = String(sel.name || '').trim().split(/\s+/), split = words.length > 1 && sel.name.length > 8;
  const lab = t => html`<span style=${S('font-size:11px;font-weight:700;color:#4A5275;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${t}</span>`;
  const big = (n, unit) => html`<span style=${S('font-size:30px;font-weight:200;letter-spacing:-1.4px;line-height:1;white-space:nowrap')}>${n}${unit && html`<span style=${S('font-size:12px;font-weight:800;letter-spacing:0;margin-left:4px')}>${unit}</span>`}</span>`;
  const cell = 'min-width:0;display:flex;flex-direction:column;gap:5px;padding:0 12px';
  // tint: [see-through fill, icon color, solid color when on] for the colored circles (Plan, Visited, To List).
  const bubble = (go, label, d, col, on, tint) => html`
    <button onClick=${go} aria-label=${label} aria-pressed=${on ? 'true' : null} style=${S('flex:1;min-width:0;border:0;background:none;padding:0;display:flex;flex-direction:column;align-items:center;gap:5px;cursor:pointer;color:#10183F')}>
      <span style=${S(`width:50px;height:50px;border-radius:50%;border:0;${on ? `background:${tint ? tint[2] : '#1B3DB8'};color:#FFFFFF;box-shadow:0 4px 10px rgba(16,24,63,.2)` : tint ? `background:${tint[0]};color:${tint[1]}` : 'background:rgba(16,24,63,.06);color:#10183F'};display:flex;align-items:center;justify-content:center`)}>${Ico(d, 21, 'currentColor', 2.4)}</span>
      <span style=${S('max-width:100%;font-size:11px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${label}</span>
    </button>`;
  const inPlan = sel.planBg !== '#fff', visited = sel.visBg !== '#fff';
  return html`
  ${onMap && html`<button class="lg" onClick=${v.closeSel} aria-label="Back to Map" style=${S(`position:absolute;top:${T(56)};left:16px;z-index:900;width:46px;height:46px;border-radius:50%;${GL};color:#10183F;display:flex;align-items:center;justify-content:center;cursor:pointer`)}>${Ico(BACK, 20, 'currentColor', 2.4)}</button>`}
  ${onMap && html`<button class="lg" onClick=${v.editSel} aria-label="Edit Spot" style=${S(`position:absolute;top:${T(56)};right:16px;z-index:900;width:46px;height:46px;border-radius:50%;${GL};color:#10183F;display:flex;align-items:center;justify-content:center;cursor:pointer`)}>${Ico('M4 20h4L19 9l-4-4L4 16z', 18, 'currentColor', 2.2)}</button>`}
  <section ref=${dragDown(v.closeSel)} aria-label=${sel.name} class="noscroll" style=${S(`position:absolute;left:8px;right:8px;bottom:${onMap ? B(8) : B(16)};z-index:900;${GL2};border-radius:42px;padding:12px 18px 18px;display:flex;flex-direction:column;gap:15px;max-height:calc(100% - var(--st) - ${onMap ? 70 : 82}px);min-height:min(560px,calc(100% - var(--st) - ${onMap ? 70 : 82}px));overflow-y:auto;animation:sheetUp .42s cubic-bezier(.2,.9,.25,1) backwards`)}>
    ${Grab()}
    ${sel.img && html`
    <div style=${S(`position:relative;flex:none;height:170px;border-radius:26px;overflow:hidden;background:${sel.catBg};box-shadow:0 10px 26px rgba(16,24,63,.16)`)}>
      <span aria-hidden="true" style=${S('position:absolute;inset:0;display:flex;align-items:center;justify-content:center;opacity:.5')}>${CatIcon(sel.catEmoji, 44, sel.catFg)}</span>
      ${Photo(sel.img, sel.name)}
      <div style=${S('position:absolute;left:10px;right:10px;bottom:10px;display:flex;align-items:center;gap:6px')}>
        ${!sel.ownPhoto && html`<span style=${S('font-size:10.5px;font-weight:700;color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.5)')}>Photo from Google Maps</span>`}
        <span style=${S('flex:1')}></span>
        <label class=${sel.photoBusy ? 'ai-busy lg' : 'lg'} style=${S(`position:relative;display:inline-flex;align-items:center;height:32px;padding:0 12px;border-radius:999px;${GL};color:#10183F;font-size:12px;font-weight:800;cursor:pointer`)}>${sel.photoBusy ? 'Saving…' : sel.ownPhoto ? 'Change Photo' : 'Use My Photo'}<input type="file" accept="image/*" onChange=${sel.onPhoto} disabled=${sel.photoBusy} style=${S('position:absolute;width:1px;height:1px;opacity:0;pointer-events:none')}/></label>
        ${sel.ownPhoto && !sel.photoBusy && html`<button class="lg" onClick=${sel.removePhoto} aria-label="Remove Photo" style=${S(`width:32px;height:32px;border-radius:50%;${GL};color:#E8242C;font-weight:800;font-size:13px;cursor:pointer`)}>${XI()}</button>`}
      </div>
    </div>`}
    <div style=${S('display:flex;flex-direction:column;gap:10px')}>
      <div style=${S('display:flex;align-items:center;gap:8px;min-width:0')}>
        <span style=${S(`flex:none;display:inline-flex;align-items:center;height:26px;padding:0 11px;border-radius:999px;background:${sel.catBg};color:${sel.catFg};font-size:12px;font-weight:800`)}>${sel.catName}</span>
        <span style=${S('flex:1;min-width:0;font-size:12px;font-weight:700;color:#4A5275;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${sel.area}${sel.srcBadge ? ' · ' + sel.srcBadge : ''}</span>
        ${!onMap && html`<button onClick=${v.closeSel} aria-label="Close" style=${S('flex:none;width:32px;height:32px;border-radius:50%;border:1px solid rgba(255,255,255,.95);background:rgba(255,255,255,.6);color:#10183F;font-weight:800;font-size:14px;cursor:pointer')}>${XI()}</button>`}
      </div>
      <h1 style=${S('margin:0;font-size:32px;line-height:1.08;font-weight:700;letter-spacing:-.03em;text-wrap:balance;overflow-wrap:anywhere')}>${sel.name}</h1>
      ${sel.hours && html`<div style=${S(`display:flex;align-items:center;gap:7px;font-size:13.5px;font-weight:800;color:${sel.hoursCol}`)}><span style=${S(`width:8px;height:8px;border-radius:50%;background:${sel.hoursCol};box-shadow:0 0 0 3px ${sel.hoursCol}33`)}></span>${sel.hours}</div>`}
      ${sel.phone && html`<a href=${sel.tel} aria-label=${'Call ' + sel.name + ': ' + sel.phone} style=${S('align-self:flex-start;display:inline-flex;align-items:center;gap:7px;font-size:13.5px;font-weight:700;color:#1B3DB8;text-decoration:none')}>${Ico(PHONE_D, 15, '#1B3DB8', 2.2)}${sel.phone}</a>`}
      ${sel.friend && html`<div style=${S('display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:18px;background:rgba(16,24,63,.06)')}>
        <span style=${S('flex:none;display:inline-flex;align-items:center;gap:4px;height:24px;padding:0 9px;border-radius:999px;background:#FFC425;color:#10183F;font-size:12px;font-weight:700')}>${Ico(STAR, 12, '#10183F', 2)}${sel.friend.score}</span>
        <span style=${S('min-width:0;font-size:14px;color:#3C4466;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}><b style=${S('font-weight:700;color:#10183F')}>Friends Say</b> · ${sel.friend.who}</span>
      </div>`}
      ${sel.ev && html`<div style=${S(`align-self:flex-start;max-width:100%;display:flex;align-items:center;gap:9px;padding:7px 12px 7px 9px;border-radius:16px;background:${sel.ev.over ? 'rgba(16,24,63,.07)' : tintOf('#FF6B1A')};color:#10183F`)}>
        ${Ico(CAL_D, 20, '#FFC425')}
        <span style=${S('min-width:0;display:flex;flex-direction:column;gap:1px')}>
          <span style=${S('font-size:14px;font-weight:900;font-style:italic;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${sel.ev.name}</span>
          <span style=${S(`${MONO};font-size:10px;font-weight:700;letter-spacing:.6px;color:${sel.ev.over ? '#4A5275' : inkOf('#FF6B1A')};white-space:nowrap;overflow:hidden;text-overflow:ellipsis`)}>${sel.ev.when + ' · ' + sel.ev.rel}</span>
        </span>
      </div>`}
    </div>
    ${sel.locs && html`
    <div style=${S('flex:none;display:flex;flex-direction:column;gap:8px')}>
      <span style=${S('padding:0 2px;font-size:13px;font-weight:600;color:#4A5275;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}><b style=${S('font-weight:800;color:#10183F')}>${sel.locs.title}</b>${sel.locs.address ? ' · ' + sel.locs.address : ''}</span>
      <div role="group" aria-label=${sel.locs.title} class="noscroll" style=${S('display:flex;gap:6px;margin:0 -18px;padding:0 18px;overflow-x:auto')}>
        ${sel.locs.rows.map(r => html`<button key=${r.key} onClick=${r.go} aria-pressed=${r.on ? 'true' : 'false'} aria-label=${[r.label, r.address].filter((x, i, a) => x && a.indexOf(x) === i).join(', ')} style=${S(`flex:none;height:34px;padding:0 13px;border-radius:999px;border:0;font-family:inherit;font-size:13px;font-weight:700;white-space:nowrap;cursor:pointer;${r.on ? 'background:#1B3DB8;color:#FFFFFF' : 'background:rgba(16,24,63,.06);color:#10183F'}`)}>${r.label}</button>`)}
      </div>
    </div>`}
    ${quickBar(sel, v)}
    ${sel.hasStation ? html`
    <button onClick=${v.openRoute} aria-label=${'Nearest Station: ' + sel.stName + ', ' + sel.stWalk} style=${S('align-self:flex-start;max-width:100%;display:inline-flex;align-items:center;gap:8px;height:34px;padding:0 12px 0 7px;border-radius:999px;border:0;background:rgba(16,24,63,.06);color:#10183F;text-align:left;cursor:pointer;font-family:inherit')}>
      <span style=${S('display:flex;gap:2px;flex:none')}>${sel.stRoutes.slice(0, 3).map(Bul)}</span>
      <span style=${S('min-width:0;font-size:13px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${sel.stName}<span style=${S('font-weight:600;color:#4A5275')}> · ${sel.stWalk}</span></span>
      <span style=${S('flex:none;color:#4A5275')}>${Ico('M9 6l6 6-6 6', 14, 'currentColor', 2.4)}</span>
    </button>` : null}
    ${sel.hasNote && Note(sel.note, 'padding:2px 2px 0;font-size:14px;line-height:1.45;font-weight:500;color:#3C4466')}
    ${sel.noteTwice && html`<button onClick=${v.openNoteFix} style=${S('align-self:flex-start;border:0;background:none;padding:2px;color:#1B3DB8;font-family:inherit;font-size:13px;font-weight:800;cursor:pointer')}>Fix Repeated Descriptions</button>`}
    ${sel.hasOrder ? html`
    <div style=${S('display:flex;flex-direction:column;gap:8px;padding:0 2px')}>
      <span style=${S('font-size:13px;font-weight:600;color:#4A5275')}>${'What to ' + sel.orderWord}</span>
      <div style=${S('display:flex;flex-wrap:wrap;gap:6px')}>
        ${sel.order.map((d, i) => html`<span key=${i} style=${S('display:inline-flex;align-items:center;gap:6px;min-height:32px;padding:5px 13px;border-radius:999px;background:rgba(255,196,37,.3);border:1px solid rgba(229,64,43,.18);color:#10183F;font-size:13.5px;font-weight:800;line-height:1.2')}>${i === 0 ? Ico(STAR, 14, '#E5402B', 2) : ''}${d}</span>`)}
      </div>
    </div>` : !sel.orderNone && html`
    <button onClick=${v.findOrderSel} disabled=${sel.orderBusy} class=${sel.orderBusy ? 'lg ai-busy' : 'lg'} style=${S(`${GL};align-self:center;height:38px;padding:0 15px 0 12px;border-radius:999px;display:inline-flex;align-items:center;gap:7px;color:#7A4FD6;font-family:inherit;font-size:13.5px;font-weight:800;cursor:pointer`)}>
      ${Ico(SPARK, 15, '#E5402B', 1.8)}${sel.orderBusy ? 'Looking…' : 'Find What to ' + sel.orderWord}
    </button>`}
    <div style=${S('display:flex;gap:4px')}>
      ${sel.hasUrl && bubble(v.openSource, String(sel.openLabel || 'Open').replace(/^Open\s+/, ''), ARROW_NE, sel.srcBg && sel.srcBg !== '#fff' ? sel.srcBg : '#10183F')}
      ${bubble(v.togglePlanSel, inPlan ? 'In Plan' : 'Plan', 'M12 5v14M5 12h14', '#FF6B1A', inPlan && { bg: sel.planBg, fg: sel.planFg }, ['rgba(27,61,184,.12)', '#1B3DB8', '#1B3DB8'])}
      ${bubble(v.toggleVisited, 'Visited', 'M5 12l5 5 9-10', '#1F9D6B', visited && { bg: sel.visBg, fg: sel.visFg }, ['rgba(31,157,107,.14)', '#1F9D6B', '#1F9D6B'])}
      ${bubble(v.addToListSel, 'To List', 'M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01', '#7A4FD6', null, ['rgba(255,196,37,.28)', '#B07A00', '#FFC425'])}
      ${!sel.img && html`
      <label style=${S('position:relative;flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;gap:5px;cursor:pointer;color:#10183F')}>
        <span class=${sel.photoBusy ? 'ai-busy' : ''} style=${S(`width:54px;height:54px;border-radius:50%;border:0;background:rgba(16,24,63,.06);color:#10183F;display:flex;align-items:center;justify-content:center`)}>${Ico('M4 8h3l2-3h6l2 3h3v11H4z M12 17a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z', 21, 'currentColor', 2.2)}</span>
        <span style=${S('font-size:11px;font-weight:800;white-space:nowrap')}>${sel.photoBusy ? 'Saving…' : 'Photo'}</span>
        <input type="file" accept="image/*" aria-label="Add a Photo of This Spot" onChange=${sel.onPhoto} disabled=${sel.photoBusy} style=${S('position:absolute;width:1px;height:1px;opacity:0;pointer-events:none')}/>
      </label>`}
      ${!onMap && bubble(v.editSel, 'Edit', 'M4 20h4L19 9l-4-4L4 16z', '#1B3DB8')}
    </div>
    ${visited && html`
    <div style=${S('display:flex;flex-direction:column;gap:8px;padding:0 2px')}>
      <span style=${S('font-size:13px;font-weight:600;color:#4A5275')}>How Was It?</span>
      <div role="group" aria-label="How Was It?" style=${S('display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px')}>
        ${['loved', 'fine', 'skip'].map(k => html`<button key=${k} aria-pressed=${sel.verdict === k} onClick=${() => v.setVerdict(k)} style=${S(`height:40px;border-radius:999px;border:1.5px solid ${sel.verdict === k ? '#10183F' : 'rgba(16,24,63,.12)'};background:${sel.verdict === k ? '#10183F' : '#FFFFFF'};color:${sel.verdict === k ? '#FFFFFF' : '#10183F'};font-family:inherit;font-size:11.5px;font-weight:800;display:flex;align-items:center;justify-content:center;gap:5px;cursor:pointer;white-space:nowrap`)}>${vSym(k, 13)}${VERDICT[k][0]}</button>`)}
      </div>
    </div>`}
    ${sel.withFriends && html`
    <div style=${S('display:flex;flex-direction:column;gap:8px;padding:0 2px')}>
      <span style=${S('font-size:13px;font-weight:600;color:#4A5275')}>Who Came with You?</span>
      <div class="noscroll" role="group" aria-label="Who Came with You?" style=${S('display:flex;gap:6px;overflow-x:auto;margin:0 -2px;padding:0 2px 2px')}>
        ${sel.withFriends.map(f => html`<button key=${f.id} onClick=${f.toggle} aria-pressed=${f.on} style=${S(`flex:none;height:38px;padding:0 12px 0 4px;border-radius:999px;border:1.5px solid ${f.on ? '#10183F' : 'rgba(16,24,63,.12)'};background:${f.on ? '#10183F' : '#FFFFFF'};color:${f.on ? '#FFFFFF' : '#10183F'};display:flex;align-items:center;gap:7px;font-family:inherit;font-size:13px;font-weight:700;cursor:pointer`)}>${Avatar(f.src, f.initial, 28, f.bg, 'font-size:12px;font-weight:700')}${f.name}${f.on ? Ico('M5 12l5 5 9-10', 14, 'currentColor', 2.8) : ''}</button>`)}
      </div>
    </div>`}
    ${sel.friendsSay && html`
    <button onClick=${sel.friendsSay.open} style=${S('display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:18px;border:1px solid rgba(16,24,63,.1);background:#FFFFFF;color:#10183F;font-family:inherit;text-align:left;cursor:pointer')}>
      <span style=${S('display:flex;flex:none')}>${sel.friendsSay.ppl.slice(0, 3).map((f, j) => html`<span key=${f.id} style=${S(`margin-left:${j ? -8 : 0}px;border-radius:50%;box-shadow:0 0 0 2px #FFFFFF;display:flex`)}>${Avatar(f.src, f.initial, 28, f.bg, '')}</span>`)}</span>
      <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:2px')}><span style=${S('font-size:12px;font-weight:600;color:#4A5275')}>Friends Say</span><span style=${S('font-size:14px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${sel.friendsSay.line}</span></span>
      ${sel.friendsSay.v ? Verdict(sel.friendsSay.v, true) : Ico('M9 6l6 6-6 6', 16)}
    </button>`}
    ${v.guideForSel && html`
    <button onClick=${v.guideForSel.open} style=${S('display:flex;align-items:center;gap:10px;padding:8px 12px 8px 8px;border-radius:18px;border:1px solid rgba(27,61,184,.18);background:rgba(27,61,184,.06);color:#10183F;font-family:inherit;text-align:left;cursor:pointer')}>
      ${gdThumbG(v.guideForSel.cover, '', 42)}
      <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:1px')}><span style=${S('font-size:12px;font-weight:600;color:#1B3DB8')}>${v.guideForSel.got ? 'In Your Guide' : v.guideForSel.more ? 'In ' + (v.guideForSel.more + 1) + ' Creator Guides' : 'In a Creator Guide'}</span><span style=${S('font-size:14px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${v.guideForSel.title}</span><span style=${S('font-size:11.5px;font-weight:600;color:#5A6285;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${v.guideForSel.line}</span></span>
      ${Ico('M9 6l6 6-6 6', 16)}
    </button>`}
    ${sel.showReserve && html`
    <div style=${S('display:flex;flex-direction:column;gap:6px')}>
      <button onClick=${v.onReserve} disabled=${sel.reserveBusy} class=${sel.reserveBusy ? 'ai-busy' : ''} style=${S(`height:50px;border-radius:999px;border:0;padding:0 8px 0 18px;display:flex;align-items:center;gap:10px;font-family:inherit;cursor:${sel.reserveMuted ? 'default' : 'pointer'};background:${sel.reserveMuted ? 'rgba(16,24,63,.06)' : tintOf('#E8242C')};color:#10183F`)}>
        ${Ico('M4 7h16v13H4z M4 11h16 M8 4v5M16 4v5', 19, sel.reserveMuted ? '#4A5275' : inkOf('#E8242C'), 2.2)}
        <span style=${S('flex:1;min-width:0;text-align:left;font-size:13px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${sel.reserveLabel}</span>
        ${!sel.reserveMuted && html`<span style=${S('width:34px;height:34px;flex:none;border-radius:50%;background:#E8242C;color:#FFFFFF;display:flex;align-items:center;justify-content:center')}>${Ico(sel.reserveSaved ? ARROW_NE : 'M11 4a7 7 0 1 0 0 14a7 7 0 1 0 0-14 M20 20l-3.5-3.5', 15, 'currentColor', 2.6)}</span>`}
      </button>
      ${(sel.reserveSub || sel.reserveRetry) && html`
      <div style=${S('display:flex;flex-wrap:wrap;align-items:center;gap:4px 12px;padding:0 8px;font-size:12.5px;font-weight:600;color:#4A5275')}>
        ${sel.reserveSub && html`<span>${Lines(sel.reserveSub)}</span>`}
        <button onClick=${v.editSel} style=${S('border:0;background:none;padding:2px 0;color:#1B3DB8;font-family:inherit;font-size:12.5px;font-weight:800;cursor:pointer')}>Add Their Link</button>
        ${sel.reserveRetry && html`<button onClick=${v.retryReserve} style=${S('border:0;background:none;padding:2px 0;color:#1B3DB8;font-family:inherit;font-size:12.5px;font-weight:800;cursor:pointer')}>Check Again</button>`}
      </div>`}
    </div>`}
    <button class="lg" onClick=${v.openRoute} style=${S('height:54px;border-radius:999px;border:0;background:#1B3DB8;color:#FFFFFF;display:flex;align-items:center;justify-content:center;gap:8px;font-size:16.5px;font-weight:600;cursor:pointer;box-shadow:0 10px 24px rgba(27,61,184,.3)')}>Get There${Ico('M5 12h14M13 6l6 6-6 6', 19, 'currentColor', 2.4)}</button>
    ${sel.revShow && Reviews(sel)}
  </section>`;
}

// Nearby Nudge: a small banner when you're a short walk from a saved spot you haven't been to.
function Nudge(n) {
  return html`
    <div role="alert" style=${S(`position:absolute;top:${T(56)};left:12px;right:12px;z-index:1250;display:flex;justify-content:center;animation:nudgeIn .35s cubic-bezier(.2,.9,.3,1.2)`)}>
      <div class="lg" style=${S(`width:100%;max-width:440px;${GL};border-radius:26px;padding:10px;display:flex;align-items:center;gap:11px;box-shadow:0 14px 34px rgba(16,24,63,.22)`)}>
        <button onClick=${n.onShow} aria-label=${'Show ' + n.name} style=${S(`width:58px;height:58px;flex:none;border-radius:19px;border:0;padding:0;overflow:hidden;cursor:pointer;background:${n.col};display:flex;align-items:center;justify-content:center;font-size:26px`)}>
          ${n.img ? html`<img src=${n.img} alt="" style=${S('width:100%;height:100%;object-fit:cover')} onError=${e => { e.target.style.display = 'none'; }}/>` : n.em}
        </button>
        <button onClick=${n.onShow} style=${S('flex:1;min-width:0;border:0;background:none;padding:0;text-align:left;cursor:pointer;color:#10183F;font-family:inherit;display:flex;flex-direction:column;gap:2px')}>
          <span style=${S(`${MONO};font-size:9.5px;font-weight:700;letter-spacing:1.1px;color:#FF6B1A`)}>Psst · ${n.min} MIN AWAY</span>
          <span style=${S('font-size:17px;font-weight:900;font-style:italic;letter-spacing:-.4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${n.name}</span>
          <span style=${S('font-size:12.5px;font-weight:700;color:#4A5275;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${n.line}</span>
        </button>
        <div style=${S('display:flex;flex-direction:column;gap:6px;flex:none')}>
          <button onClick=${n.onShow} style=${S('height:32px;padding:0 13px;border-radius:999px;border:0;background:#FF6B1A;color:#FFFFFF;font-family:inherit;font-size:12.5px;font-weight:800;cursor:pointer;box-shadow:0 3px 8px rgba(255,107,26,.3)')}>Show Me</button>
          <button onClick=${n.onLater} style=${S('height:28px;padding:0 10px;border-radius:999px;border:0;background:rgba(16,24,63,.07);color:#4A5275;font-family:inherit;font-size:12px;font-weight:800;cursor:pointer')}>Not Now</button>
        </div>
      </div>
    </div>`;
}

// Share coach: same banner as the Nearby Nudge. Teaches Share → Spotted In after a slow save, offers a link copied in
// another app, or starts an empty map. The tile loops share arrow → app icon → pin (a copied link shows a link icon).
function ShareCoach(c, v) {
  const f = (k, inner) => html`<span class=${'coach-f ' + k} style=${S(`position:absolute;inset:0;display:flex;align-items:center;justify-content:center;animation:coach${k.toUpperCase()} 3.6s ease-in-out infinite`)}>${inner}</span>`;
  const tile = c.kind === 'clip'
    ? html`<span style=${S('width:58px;height:58px;flex:none;border-radius:19px;background:#FFC425;color:#10183F;display:flex;align-items:center;justify-content:center')}>${Ico('M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1 M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1', 26, 'currentColor', 2.4)}</span>`
    : html`<span aria-hidden="true" style=${S('position:relative;width:58px;height:58px;flex:none;border-radius:19px;background:#10183F;overflow:hidden')}>
        ${f('a', Ico('M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6', 26, '#FFFFFF', 2.3))}
        ${f('b', html`<img src="/icons/apple-touch-icon.png" alt="" draggable="false" style=${S('width:40px;height:40px;border-radius:11px;display:block')}/>`)}
        ${f('c', html`<svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" fill="#FFC425"></path><circle cx="12" cy="9.5" r="2.6" fill="#10183F"></circle></svg>`)}
      </span>`;
  const go = c.addGo ? v.openAdd : c.onGo, later = c.addLater ? v.openAdd : c.onLater;
  return html`
    <div role=${c.kind === 'empty' ? 'region' : 'alert'} aria-label=${c.title} style=${S(`position:absolute;top:${v.desk ? '90px' : T(56)};left:12px;right:12px;z-index:1250;display:flex;justify-content:center;animation:nudgeIn .35s cubic-bezier(.2,.9,.3,1.2)`)}>
      <div class="lg" style=${S(`width:100%;max-width:440px;${GL};background:rgba(255,255,255,.94);border-radius:26px;padding:10px;display:flex;align-items:center;gap:11px;box-shadow:0 14px 34px rgba(16,24,63,.22)`)}>
        ${tile}
        <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:2px;color:#10183F')}>
          <span style=${S(`${MONO};font-size:9.5px;font-weight:700;letter-spacing:1.1px;color:#FF6B1A;text-transform:uppercase`)}>${c.eyebrow}</span>
          <span style=${S('font-size:16px;font-weight:900;font-style:italic;letter-spacing:-.4px;line-height:1.15')}>${c.title}</span>
          <span style=${S('font-size:12.5px;font-weight:700;color:#4A5275;line-height:1.3')}>${Lines(c.line)}</span>
        </span>
        <div style=${S('display:flex;flex-direction:column;gap:6px;flex:none')}>
          ${c.go && html`<button onClick=${go} style=${S('height:32px;padding:0 13px;border-radius:999px;border:0;background:#FF6B1A;color:#FFFFFF;font-family:inherit;font-size:12.5px;font-weight:800;cursor:pointer;box-shadow:0 3px 8px rgba(255,107,26,.3)')}>${c.go}</button>`}
          <button onClick=${later} style=${S('height:28px;padding:0 10px;border-radius:999px;border:0;background:rgba(16,24,63,.07);color:#4A5275;font-family:inherit;font-size:12px;font-weight:800;cursor:pointer')}>${c.later}</button>
        </div>
      </div>
    </div>`;
}

// Reviews on the place card: everyone who saved this place can read them (supabase/reviews.sql).
const STAR = 'M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z';
const Stars = (n, px, gap) => html`<span aria-label=${n + ' Out of 5 Stars'} role="img" style=${S(`display:inline-flex;gap:${gap || 1}px`)}>${[1, 2, 3, 4, 5].map(k => html`<svg key=${k} width=${px} height=${px} viewBox="0 0 24 24" aria-hidden="true"><path d=${STAR} fill=${k <= n ? '#FFC425' : 'none'} stroke=${k <= n ? '#F5AE10' : icoCol('#A3A9C6')} stroke-width="1.8" stroke-linejoin="round"></path></svg>`)}</span>`;
function Reviews(sel) {
  return html`
    <div style=${S('display:flex;flex-direction:column;gap:10px;padding-top:4px;border-top:1px solid rgba(16,24,63,.1)')}>
      <div style=${S('display:flex;align-items:center;gap:10px;padding-top:10px')}>
        <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:3px')}>
          <span style=${S('font-size:22px;letter-spacing:-.6px;font-weight:900;font-style:italic')}>Reviews</span>
          ${sel.revLoading ? html`<span style=${S('font-size:12px;font-weight:600;color:#4A5275')}>Loading…</span>` : sel.revN ? html`<span style=${S('display:flex;align-items:center;gap:6px;font-size:12.5px;font-weight:700;color:#4A5275')}>${Stars(sel.revStars, 14)}<b style=${S('color:#10183F')}>${sel.revAvg}</b> · ${sel.revN} ${sel.revN === 1 ? 'Review' : 'Reviews'}</span>` : html`<span style=${S('font-size:12.5px;font-weight:600;color:#4A5275')}>No Reviews Yet — Be the First.</span>`}
        </span>
        ${!sel.revLoading && sel.onWriteReview && html`<button onClick=${sel.onWriteReview} style=${S(`flex:none;height:36px;padding:0 13px;border-radius:999px;border:0;background:${sel.revMine ? tintOf('#1B3DB8') : '#10183F'};color:${sel.revMine ? inkOf('#1B3DB8') : '#FFFFFF'};font-family:inherit;font-size:12px;font-weight:800;cursor:pointer;display:flex;align-items:center;gap:6px`)}>${Ico(sel.revMine ? 'M4 20h4L19 9l-4-4L4 16z' : 'M12 5v14M5 12h14', 15, 'currentColor', 2.6)}${sel.revLabel}</button>`}
      </div>
      ${(sel.revList || []).map(r => html`
      <article key=${r.key} style=${S('display:flex;flex-direction:column;gap:8px;padding:12px;border-radius:20px;background:rgba(16,24,63,.05)')}>
        <div style=${S('display:flex;align-items:center;gap:9px')}>
          <span style=${S(`width:30px;height:30px;flex:none;border-radius:50%;background:${r.isMine ? '#FF6B1A' : '#1B3DB8'};color:#FFFFFF;font-size:13px;font-weight:900;display:flex;align-items:center;justify-content:center`)}>${r.initial}</span>
          <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:2px')}><b style=${S('font-size:13.5px;font-weight:800')}>${r.name}</b><span style=${S('display:flex;align-items:center;gap:6px')}>${Stars(r.stars, 12)}<span style=${S(`${MONO};font-size:9.5px;font-weight:700;color:#4A5275`)}>${r.ago.toUpperCase()}</span></span></span>
          ${!r.isMine && html`<button onClick=${r.onMenu} aria-label="More" aria-expanded=${r.menuOpen} style=${S('width:32px;height:32px;flex:none;border-radius:50%;border:0;background:transparent;color:#4A5275;cursor:pointer;font-size:18px;font-weight:900;line-height:1')}>···</button>`}
        </div>
        ${r.menuOpen && html`<div style=${S('display:flex;gap:6px;flex-wrap:wrap')}>
          <button onClick=${r.onReport} style=${S(`height:34px;padding:0 12px;border-radius:999px;border:0;background:${tintOf('#E8242C')};color:${inkOf('#E8242C')};font-family:inherit;font-size:12.5px;font-weight:800;cursor:pointer`)}>Report Review</button>
          <button onClick=${r.onBlock} style=${S('height:34px;padding:0 12px;border-radius:999px;border:0;background:rgba(16,24,63,.07);color:#10183F;font-family:inherit;font-size:12.5px;font-weight:800;cursor:pointer')}>Block ${r.name.split(' ')[0]}</button>
        </div>`}
        ${r.body && html`<p style=${S('margin:0;font-size:14px;line-height:1.45;font-weight:500;color:#10183F;overflow-wrap:anywhere;white-space:pre-line')}>${r.body}</p>`}
        ${r.photo && html`<img src=${r.photo} alt=${'Photo from ' + r.name} loading="lazy" style=${S('width:100%;max-height:240px;object-fit:cover;border-radius:14px;display:block')}/>`}
      </article>`)}
    </div>`;
}
function ReviewSheet(v) {
  const r = v.reviewSheet, img = r.preview || r.photo;
  return html`
  <div onClick=${r.close} style=${S('position:absolute;inset:0;z-index:1100;background:rgba(16,24,63,.32);display:flex;flex-direction:column;justify-content:flex-end')}>
    <div ref=${dragDown(r.close)} role="dialog" aria-modal="true" aria-label=${'Review ' + r.name} class="lg noscroll" onClick=${e => e.stopPropagation()} style=${S(`${GL2};border-bottom:0;border-radius:34px 34px 0 0;padding:18px 18px ${B(26)};display:flex;flex-direction:column;gap:14px;max-height:calc(100% - var(--st) - 40px);overflow-y:auto`)}>
      <div style=${S('display:flex;align-items:center;justify-content:space-between;gap:10px')}>
        <span style=${S('min-width:0;display:flex;flex-direction:column;gap:2px')}><span style=${S(`${MONO};font-size:10px;font-weight:700;letter-spacing:1px;color:#4A5275`)}>${r.mine ? 'Edit Your Review' : 'Your Review'}</span><span style=${S('font-size:24px;font-weight:900;font-style:italic;letter-spacing:-.6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${r.name}</span></span>
        <button onClick=${r.close} style=${S('flex:none;height:38px;padding:0 16px;border-radius:999px;border:0;background:rgba(16,24,63,.07);color:#10183F;font-family:inherit;font-weight:800;font-size:14px;cursor:pointer')}>Cancel</button>
      </div>
      <div role="radiogroup" aria-label="Your Rating" style=${S('display:flex;justify-content:center;gap:6px')}>
        ${[1, 2, 3, 4, 5].map(k => html`<button key=${k} role="radio" aria-checked=${r.stars === k} aria-label=${k + (k === 1 ? ' Star' : ' Stars')} onClick=${() => r.setStars(k)} style=${S('width:52px;height:52px;border:0;background:none;padding:0;cursor:pointer;display:flex;align-items:center;justify-content:center')}><svg width="42" height="42" viewBox="0 0 24 24" aria-hidden="true"><path d=${STAR} fill=${k <= r.stars ? '#FFC425' : 'none'} stroke=${k <= r.stars ? '#F5AE10' : icoCol('#A3A9C6')} stroke-width="1.6" stroke-linejoin="round"></path></svg></button>`)}
      </div>
      <label for="rev-body" style=${S('position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)')}>Your Comment</label>
      <textarea id="rev-body" value=${r.body} onInput=${r.onBody} rows="4" maxlength="1000" placeholder="What Did You Order? Was It Worth the Line? Tips for the Next Person…" style=${S('border-radius:18px;border:1.5px solid rgba(16,24,63,.14);background:#FFFFFF;padding:12px 14px;font-family:inherit;font-size:15px;line-height:1.45;color:#10183F;resize:none;outline:none')}></textarea>
      ${img ? html`<div style=${S('position:relative;border-radius:18px;overflow:hidden')}><img src=${img} alt="Your Photo" style=${S('width:100%;max-height:220px;object-fit:cover;display:block')}/><button onClick=${r.removePhoto} aria-label="Remove Photo" style=${S('position:absolute;top:8px;right:8px;width:34px;height:34px;border-radius:50%;border:0;background:rgba(16,24,63,.6);color:#FFFFFF;font-weight:800;cursor:pointer')}>${XI()}</button></div>`
        : html`<label style=${S(`position:relative;height:52px;border-radius:18px;border:1.5px dashed rgba(16,24,63,.25);display:flex;align-items:center;justify-content:center;gap:8px;font-size:14px;font-weight:800;color:${inkOf('#F45FA0')};cursor:pointer`)}>${Ico('M4 8h3l2-3h6l2 3h3v11H4z M12 16.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z', 18, 'currentColor', 2.2)}Add a Photo<input type="file" accept="image/*" onChange=${r.onPhoto} style=${S('position:absolute;width:1px;height:1px;opacity:0;pointer-events:none')}/></label>`}
      ${r.msg && html`<div role="status" style=${S('font-size:13px;font-weight:700;color:#E8242C')}>${r.msg}</div>`}
      <button onClick=${r.save} disabled=${r.busy} class=${r.busy ? 'ai-busy' : ''} style=${S('height:54px;border-radius:999px;border:0;background:#FF6B1A;color:#FFFFFF;font-family:inherit;font-size:16px;font-weight:900;font-style:italic;cursor:pointer;box-shadow:0 4px 10px rgba(255,107,26,.3)')}>${r.busy ? 'Posting…' : r.mine ? 'Update Review' : 'Post Review'}</button>
      <span style=${S('font-size:11.5px;line-height:1.4;color:#4A5275;text-align:center')}>Other Spotted In Users Who Saved This Place Can Read Your Review and See Your First Name. Keep It Kind: No Hate, Harassment or Spam.<br/>Reported Reviews Are Hidden, and Anything That Breaks the <a href=${v.termsUrl} target="_blank" rel="noopener" style=${S('color:#1B3DB8;font-weight:800')}>Terms of Use</a> Is Removed Within 24 Hours.</span>
      ${r.mine && html`<button onClick=${r.del} style=${S('align-self:center;border:0;background:none;color:#E8242C;font-family:inherit;font-weight:800;font-size:13px;cursor:pointer;padding:4px')}>Delete My Review</button>`}
    </div>
  </div>`;
}

// Drag a sheet by its header: down calls onDown (e.g. shrink it), up calls onUp (e.g. grow it). The sheet is the
// nearest [data-sheet] ancestor; it follows the finger, then springs back while the state change resizes it.
const dragHandle = (onDown, onUp) => el => {
  if (!el) return; el._down = onDown; el._up = onUp; if (el._dh) return; el._dh = 1;
  let y0 = null, dy = 0, t0 = 0, on = false, just = 0;
  const sheet = () => el.closest('[data-sheet]') || el;
  const start = y => { y0 = y; dy = 0; t0 = Date.now(); on = false; };
  const move = (y, e) => {
    if (y0 == null) return; const d = y - y0;
    if (!on) { if (Math.abs(d) > 8) { on = true; sheet().style.transition = 'none'; } else return; }
    dy = d; if ((dy > 0 && !el._down) || (dy < 0 && !el._up)) dy /= 4;
    if (e && e.cancelable) e.preventDefault(); sheet().style.transform = `translateY(${Math.max(dy, -60)}px)`;
  };
  const end = () => {
    if (y0 == null) return; y0 = null; if (!on) return; on = false; just = Date.now();
    const sh = sheet(), vel = dy / Math.max(1, Date.now() - t0);
    sh.style.transition = 'transform .24s cubic-bezier(.2,.8,.2,1),height .28s cubic-bezier(.2,.8,.2,1)'; sh.style.transform = '';
    if ((dy > 70 || (vel > .5 && dy > 30)) && el._down) el._down();
    else if ((dy < -40 || (vel < -.5 && dy < -20)) && el._up) el._up();
  };
  el.addEventListener('touchstart', e => start(e.touches[0].clientY), { passive: true });
  el.addEventListener('touchmove', e => move(e.touches[0].clientY, e), { passive: false });
  el.addEventListener('touchend', end); el.addEventListener('touchcancel', end);
  el.addEventListener('mousedown', e => { if (e.button) return; start(e.clientY);
    const mm = ev => move(ev.clientY, ev), mu = () => { end(); window.removeEventListener('mousemove', mm); window.removeEventListener('mouseup', mu); };
    window.addEventListener('mousemove', mm); window.addEventListener('mouseup', mu); });
  el.addEventListener('click', e => { if (Date.now() - just < 350) { e.stopPropagation(); e.preventDefault(); } }, true);
};

function RouteSheet(v) {
  const best = v.routeOpts.find(o => o.best) || v.routeOpts[0];
  // Swiped down: just the destination and the fastest way, so the map shows. Tap or swipe up to open it again.
  if (v.routeMini) return html`
  <div class="lg" data-sheet="" data-screen-label="Get There" style=${S(`position:absolute;left:12px;right:12px;bottom:${B(100)};z-index:980;${GL2};border-radius:30px;display:flex;flex-direction:column;padding-top:8px;box-shadow:0 18px 40px rgba(16,24,63,.22),inset 0 2px 1px #fff`)}>
    <div ref=${dragHandle(null, v.routeExpand)} onClick=${v.routeExpand} role="button" aria-label="Show Route Options" style=${S('display:flex;flex-direction:column;gap:8px;padding:0 10px 10px 18px;cursor:pointer;touch-action:none')}>
      ${Grab()}
      <div style=${S('display:flex;align-items:center;gap:12px')}>
        <div style=${S('flex:1;min-width:0')}>
          <div style=${S('font-size:12px;font-weight:700;color:#4A5275;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>Get There · To ${v.routeDest}</div>
          ${best ? html`<div style=${S('display:flex;align-items:baseline;gap:8px;margin-top:2px')}><span style=${S(`font-weight:900;font-style:italic;font-size:24px;line-height:1.1;color:${best.color}`)}>${best.mins}</span><span style=${S('font-size:13.5px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${best.title}</span></div>`
            : html`<div style=${S('font-size:15px;font-weight:800;margin-top:2px')}>Pick Where You're Starting</div>`}
        </div>
        <span style=${S(`width:38px;height:38px;flex:none;border-radius:50%;${GL};color:#10183F;display:flex;align-items:center;justify-content:center`)}>${Ico('M6 15l6-6 6 6', 18, 'currentColor', 2.6)}</span>
        <button onClick=${e => { e.stopPropagation(); v.closeRoute(); }} aria-label="Close" style=${S('flex:none;width:38px;height:38px;border-radius:50%;border:0;background:#fff;color:#10183F;font-weight:800;font-size:15px;cursor:pointer')}>${XI()}</button>
      </div>
    </div>
  </div>`;
  return html`
  <div class="lg" data-sheet="" data-screen-label="Get There" style=${S(`position:absolute;left:0;right:0;bottom:0;z-index:980;${v.routeFull ? 'height:calc(100% - var(--st) - 12px)' : 'max-height:60%'};transition:height .28s cubic-bezier(.2,.8,.2,1);${GL2};border-bottom:0;border-radius:34px 34px 0 0;display:flex;flex-direction:column;padding-top:10px`)}>
    <div ref=${dragHandle(v.routeCollapse, v.routeGrow)} onClick=${v.routeGrabTap} role="button" aria-label=${v.routeFull ? 'Show Less' : 'Show More'} style=${S('flex:none;display:flex;flex-direction:column;touch-action:none;cursor:pointer')}>${Grab()}<div style=${S('height:6px')}></div></div>
    <div ref=${dragHandle(v.routeCollapse, v.routeGrow)} style=${S('flex:none;padding:4px 18px 10px;display:flex;flex-direction:column;gap:10px')}>
      <div style=${S('display:flex;align-items:center;justify-content:space-between;gap:10px')}>
        <div style=${S('min-width:0')}><div style=${S('font-weight:900;font-stretch:100%;font-style:italic;font-size:24px;color:#1B3DB8;line-height:1')}>Get There</div><div style=${S('font-size:13px;font-weight:700;margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>To ${v.routeDest}</div></div>
        <button onClick=${v.closeRoute} aria-label="Close" style=${S('flex:none;width:34px;height:34px;border-radius:50%;border:0;background:#fff;color:#10183F;font-weight:800;font-size:15px;cursor:pointer')}>${XI()}</button>
      </div>
      <div style=${S('display:flex;gap:6px;flex-wrap:wrap;justify-content:center')}>
        ${v.originChips.map((c, i) => html`
        <button key=${i} onClick=${c.onClick} style=${S(`height:34px;padding:0 12px;border-radius:999px;border:2px solid ${c.border};background:${c.bg};color:${c.fg};font-weight:700;font-size:12.5px;cursor:pointer`)}>${c.label}</button>`)}
      </div>
      ${v.originIsSpot && html`
      <select id="route-spot" value=${v.routeSpotVal} onChange=${v.onRouteSpot} style=${S('height:42px;border-radius:12px;border:1.5px solid rgba(16,24,63,.14);background:#fff;padding:0 10px;font-family:inherit;font-size:14px;font-weight:600;color:#10183F')}>
        ${v.spotOptions.map(o => html`<option key=${o.id} value=${o.id}>${o.name}</option>`)}
      </select>`}
      ${v.originIsOther && (v.routeOtherLabel ? html`
      <div style=${S('display:flex;align-items:center;gap:10px;height:44px;padding:0 6px 0 14px;border-radius:14px;border:1.5px solid rgba(16,24,63,.14);background:#fff')}>
        ${Ico('M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z M12 7.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 0 0 0-5z', 17, '#1B3DB8', 2.2)}
        <span style=${S('flex:1;min-width:0;font-size:14px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>From ${v.routeOtherLabel}</span>
        <button onClick=${v.clearRouteOther} style=${S('flex:none;height:32px;padding:0 12px;border-radius:999px;border:0;background:rgba(16,24,63,.06);color:#1B3DB8;font-family:inherit;font-size:12.5px;font-weight:700;cursor:pointer')}>Change</button>
      </div>` : html`
      <form onSubmit=${v.searchRouteOther} style=${S('display:flex;flex-direction:column;gap:6px')}>
        <div style=${S('display:flex;gap:6px')}>
          <input value=${v.routeOtherQ} onInput=${v.onRouteOtherQ} placeholder="An Address or a Place" aria-label="Start from an Address or a Place" enterkeyhint="search" style=${S('flex:1;min-width:0;height:44px;border-radius:14px;border:1.5px solid rgba(16,24,63,.14);background:#fff;padding:0 12px;font-family:inherit;font-size:15px;font-weight:500;color:#10183F')}/>
          <button type="submit" disabled=${v.routeOtherBusy} class=${v.routeOtherBusy ? 'ai-busy' : ''} style=${S('flex:none;height:44px;padding:0 16px;border-radius:14px;border:0;background:#10183F;color:#fff;font-family:inherit;font-size:13.5px;font-weight:700;cursor:pointer')}>${v.routeOtherBusy ? 'Looking…' : 'Search'}</button>
        </div>
        ${v.routeOtherMsg && html`<div style=${S('font-size:12.5px;font-weight:600;color:#4A5275;padding:0 4px')}>${v.routeOtherMsg}</div>`}
        ${v.routeOtherRes.length > 0 && html`<div style=${S('display:flex;flex-direction:column;border-radius:14px;overflow:hidden;border:1px solid rgba(16,24,63,.1);background:#fff')}>
          ${v.routeOtherRes.map(r => html`<button key=${r.key} type="button" onClick=${r.pick} style=${S('display:flex;flex-direction:column;align-items:flex-start;gap:1px;padding:9px 12px;border:0;border-bottom:1px solid rgba(16,24,63,.07);background:#fff;color:#10183F;font-family:inherit;text-align:left;cursor:pointer')}><span style=${S('font-size:14px;font-weight:700')}>${r.name}</span><span style=${S('font-size:12px;font-weight:600;color:#4A5275')}>${r.sub}</span></button>`)}
        </div>`}
      </form>`)}
    </div>
    <div class="noscroll" style=${S(`flex:1;min-height:0;overflow-y:auto;padding:0 18px ${B(22)};display:flex;flex-direction:column;gap:10px`)}>
      ${v.routeHasMsg && html`
      <div style=${S('background:#fff;border-radius:18px;padding:14px;display:flex;flex-direction:column;gap:10px')}>
        <div style=${S('font-size:14px;font-weight:700')}>${v.routeMsg}</div>
        ${v.routeNeedsHere && html`<button onClick=${v.setHereRoute} style=${S('height:42px;border-radius:12px;border:0;background:#FF6B1A;color:#fff;font-weight:800;font-size:14px;cursor:pointer')}>Tap Where I Am on the Map</button>`}
        ${v.routeNeedsHome && html`<button onClick=${v.setHome} style=${S('height:42px;border-radius:12px;border:0;background:#10183F;color:#fff;font-weight:800;font-size:14px;cursor:pointer')}>Set Home on the Map</button>`}
      </div>`}
      ${v.routeChangeHome && html`<div style=${S('display:flex;align-items:center;gap:10px;min-height:36px;padding:0 4px')}>
        <span style=${S('flex:1;min-width:0;font-size:13px;font-weight:700;color:#4A5275;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>From Home · ${v.homeArea}</span>
        <button onClick=${v.setHome} style=${S('height:32px;padding:0 14px;border-radius:999px;border:0;background:rgba(27,61,184,.12);color:#1B3DB8;font-family:inherit;font-weight:800;font-size:12.5px;cursor:pointer')}>Change Home</button>
      </div>`}
      ${v.routeOpts.length > 1 && html`
      <div role="tablist" aria-label="How to Get There" style=${S(`display:grid;grid-template-columns:repeat(${v.routeOpts.length},minmax(0,1fr));gap:6px`)}>
        ${v.routeOpts.map((o, i) => { const on = o.border !== 'transparent', ic = o.title === 'Drive' ? 'M5 16h14M6 16l1.5-5h9L18 16M5 16v3h2v-2M19 16v3h-2v-2M8 13.5h.01M16 13.5h.01' : o.title === 'Walk' ? 'M13 4a1.5 1.5 0 1 0 0 3a1.5 1.5 0 0 0 0-3z M10 21l2-6 3 3v3 M9 11l3-3 3 3 2 1 M12 8l-2 6' : 'M8 3h8a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3z M5 10h14 M8 21l2-4 M16 21l-2-4';
          return html`<button key=${i} role="tab" aria-selected=${on} onClick=${o.onPick} style=${S(`min-width:0;height:58px;border-radius:18px;border:0;background:${on ? '#10183F' : 'rgba(16,24,63,.06)'};color:${on ? '#FFFFFF' : '#10183F'};display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;cursor:pointer;font-family:inherit`)}>
            <span style=${S('display:flex;align-items:center;gap:5px;font-size:13px;font-weight:600')}>${Ico(ic, 16, 'currentColor', 2.2)}${o.title}</span>
            <span style=${S(`font-size:15px;font-weight:700;color:${on ? '#FFC425' : '#10183F'}`)}>${o.mins.replace('~', '')}</span></button>`; })}
      </div>`}
      ${v.routeOpts.filter(o => v.routeOpts.length < 2 || o.border !== 'transparent').map((o, i) => html`
      <div key=${i} onClick=${o.onPick} style=${S(`background:#fff;border:2.5px solid transparent;border-radius:22px;padding:14px;display:flex;flex-direction:column;gap:10px;cursor:pointer`)}>
        <div style=${S('display:flex;align-items:center;justify-content:space-between;gap:8px')}>
          <div style=${S('display:flex;align-items:baseline;gap:8px')}><span style=${S(`font-weight:900;font-stretch:100%;font-style:italic;font-size:24px;color:${o.color}`)}>${o.mins}</span><span style=${S('font-size:14px;font-weight:800')}>${o.title}</span></div>
          ${o.best && html`<span style=${S('font-size:11px;font-weight:800;background:#FFC425;color:#10183F;padding:4px 9px;border-radius:999px')}>Fastest</span>`}
        </div>
        <div style=${S('display:flex;flex-direction:column;gap:8px')}>
          ${o.steps.map((st, j) => html`
          <div key=${j} style=${S('display:flex;align-items:center;gap:10px;font-size:13px;font-weight:600')}>
            <span style=${S('min-width:22px;display:flex;gap:3px;justify-content:center;flex:none')}>
              <span style=${S(`width:12px;height:12px;border-radius:50%;border:2.5px dotted #10183F;display:${st.walkDisp}`)}></span>
              <span style=${S(`width:12px;height:12px;transform:rotate(45deg);background:#10183F;display:${st.xferDisp}`)}></span>
              ${st.bullets.map(Bul)}
            </span>
            <span style=${S('flex:1;min-width:0')}>${st.text}</span><span style=${S('font-weight:800;flex:none')}>${st.min}</span>
          </div>`)}
        </div>
        <button onClick=${o.onGoogle} style=${S('height:40px;border-radius:12px;border:2px solid #1B3DB8;background:#fff;color:#1B3DB8;font-weight:800;font-size:13px;cursor:pointer')}>${o.gLabel}</button>
      </div>`)}
      <div style=${S('font-size:11px;color:#6A7090;text-align:center')}>Estimates from Distance and Nearby Lines. Apple Maps and Google Maps Have Live Times.</div>
    </div>
  </div>`;
}

function Picker(v) {
  return html`
  <div style=${S('position:absolute;inset:0;z-index:1050;background:rgba(16,24,63,.26);display:flex;flex-direction:column;justify-content:flex-end')}>
    <div class="lg" ref=${dragDown(v.closePicker)} style=${S(`max-height:78%;${GL2};border-bottom:0;border-radius:34px 34px 0 0;display:flex;flex-direction:column;padding-top:10px`)}>
      ${Grab()}
      <div style=${S('flex:none;padding:10px 18px 10px;display:flex;align-items:center;justify-content:space-between')}>
        <div style=${S('font-weight:900;font-stretch:100%;font-style:italic;font-size:24px;color:#1B3DB8')}>Add to Plan</div>
        <button onClick=${v.closePicker} style=${S('height:38px;padding:0 16px;border-radius:999px;border:0;background:#10183F;color:#fff;font-weight:800;font-size:14px;cursor:pointer')}>Done</button>
      </div>
      <div class="noscroll" style=${S(`flex:1;min-height:0;overflow-y:auto;padding:0 16px ${B(30)};display:flex;flex-direction:column;gap:8px`)}>
        ${v.pickerRows.map((r, i) => html`
        <button key=${i} onClick=${r.onClick} style=${S(`display:flex;align-items:center;gap:12px;width:100%;text-align:left;background:#fff;border:2px solid ${r.ring};border-radius:18px;padding:10px 12px;cursor:pointer;color:#10183F`)}>
          <span style=${S(`width:34px;height:34px;border-radius:12px;background:${r.catBg};flex:none;display:flex;align-items:center;justify-content:center`)}>${CatIcon(r.emoji, 17, r.catBg === '#FFC425' ? '#10183F' : '#fff')}</span>
          <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:2px')}><span style=${S('font-weight:800;font-size:15px')}>${r.name}</span><span style=${S('font-size:12px;font-weight:600;color:#4A5275')}>${r.catName} · ${r.area}</span></span>
          <span style=${S(`width:28px;height:28px;border-radius:50%;flex:none;background:${r.chkBg};color:#fff;border:1.5px solid rgba(16,24,63,.14);display:flex;align-items:center;justify-content:center;font-weight:900;font-size:14px`)}>${r.chk}</span>
        </button>`)}
      </div>
    </div>
  </div>`;
}


// A QR code for a link (vendor/qrcode.js), drawn as one SVG path. Cached per link.
const QR_CACHE = new Map();
const qrPath = text => { if (QR_CACHE.has(text)) return QR_CACHE.get(text); let out = null;
  try { const q = qrcode(0, 'M'); q.addData(text); q.make(); const n = q.getModuleCount(); let d = '';
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += 'M' + x + ' ' + y + 'h1v1h-1z';
    out = { n, d }; } catch (e) {}
  QR_CACHE.set(text, out); return out; };
const QR = (text, px) => { const q = qrPath(text); if (!q) return null;
  return html`<svg width=${px} height=${px} viewBox=${'-1 -1 ' + (q.n + 2) + ' ' + (q.n + 2)} role="img" aria-label="QR Code for the Invite Link" shape-rendering="crispEdges" style=${S('display:block')}><rect x="-1" y="-1" width=${q.n + 2} height=${q.n + 2} fill="#FFFFFF"></rect><path d=${q.d} fill="#10183F"></path></svg>`; };

const PEN = 'height:44px;border-radius:14px;font-weight:800;font-size:13.5px;cursor:pointer';
const Sheet = (title, close, body, closeLabel, z, titlePx) => html`
  <div onClick=${close} style=${S(`position:absolute;inset:0;z-index:${z || 1050};background:rgba(16,24,63,.26);display:flex;flex-direction:column;justify-content:flex-end`)}>
    <div class="lg" ref=${dragDown(close)} onClick=${e => e.stopPropagation()} style=${S(`max-height:86%;${GL2};border-bottom:0;border-radius:34px 34px 0 0;display:flex;flex-direction:column;padding-top:10px`)}>
      ${Grab()}
      <div style=${S('flex:none;margin:6px 18px 14px;padding-bottom:12px;border-bottom:1px solid rgba(16,24,63,.12);display:flex;align-items:flex-end;justify-content:space-between;gap:10px')}>
        <div style=${S(`min-width:0;font-weight:700;font-size:${titlePx || 28}px;line-height:1.05;letter-spacing:-.025em;color:#10183F`)}>${title}</div>
        <button onClick=${close} style=${S('flex:none;height:44px;padding:0 2px 0 12px;margin-bottom:-10px;border:0;background:none;color:#1B3DB8;font-weight:650;font-size:16px;cursor:pointer')}>${closeLabel || 'Done'}</button>
      </div>
      <div class="noscroll" style=${S(`flex:1;min-height:0;overflow-y:auto;padding:0 16px ${B(30)};display:flex;flex-direction:column;gap:12px`)}>${body}</div>
    </div>
  </div>`;
const Msg = (title, text, btn, onBtn) => html`
  <div style=${S('background:#fff;border-radius:22px;padding:22px;text-align:center;display:flex;flex-direction:column;gap:8px;align-items:center')}>
    <div style=${S('font-weight:900;font-stretch:100%;font-style:italic;font-size:20px;color:#1B3DB8')}>${title}</div>
    <div style=${S('font-size:13px;line-height:1.4;color:#4A5275')}>${Lines(text)}</div>
    ${btn && html`<button onClick=${onBtn} style=${S('margin-top:4px;height:42px;padding:0 18px;border:0;border-radius:999px;background:#FF6B1A;color:#fff;font-weight:800;font-size:14px;cursor:pointer')}>${btn}</button>`}
  </div>`;

// Lists: an Apple Wallet–style stack of colored list cards (the newest is the full card in front; tap any card).
// Opening a list lifts its card to the top as the header (stops, travel time, dates, countdown, who's here now),
// then the day switcher and the stops; the other lists tuck away as card edges at the bottom.
const SHEEN = 'background-image:linear-gradient(115deg,rgba(255,255,255,.5) 0%,rgba(255,255,255,0) 32%,rgba(255,255,255,0) 62%,rgba(255,255,255,.2) 100%),linear-gradient(rgba(255,255,255,.13) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.13) 1px,transparent 1px);background-size:auto,22px 22px,22px 22px';
const WCARD = (bg, extra) => `position:relative;border-radius:26px;background:${bg};box-shadow:inset 0 1.5px 0 rgba(255,255,255,.55),inset 0 -1px 0 rgba(0,0,0,.08),0 -6px 18px rgba(16,24,63,.12),0 16px 34px rgba(16,24,63,.18);overflow:hidden;${extra || ''}`;
const wMono = (t, fg, extra) => html`<span style=${S(`${MONO};font-size:10px;font-weight:700;letter-spacing:.8px;color:${fg === '#fff' ? 'rgba(255,255,255,.85)' : 'rgba(16,24,63,.7)'};${extra || ''}`)}>${t}</span>`;
const wIcon = (fg, img, initial) => html`<span style=${S(`position:relative;overflow:hidden;width:34px;height:34px;flex:none;border-radius:11px;background:${fg === '#fff' ? 'rgba(255,255,255,.22)' : 'rgba(16,24,63,.1)'};border:1px solid rgba(255,255,255,.45);display:flex;align-items:center;justify-content:center;font-weight:900;font-style:italic;font-size:16px;color:${fg}`)}>${initial}${Photo(img)}</span>`;
const wName = (name, size) => { const w = String(name).trim().split(/\s+/); return html`<span style=${S(`flex:1;min-width:0;font-size:${size || 20}px;letter-spacing:-.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis`)}><span style=${S('font-weight:900;font-style:italic')}>${w[0]}</span> <span style=${S('font-weight:200')}>${w.slice(1).join(' ')}</span></span>`; };
const wPeople = (list, fg) => html`<span style=${S('display:flex;padding-left:8px')}>${list.map(a => html`<span key=${a.key} style=${S('display:flex;margin-left:-8px')}>${Avatar(a.src, a.initial, 28, a.bg, `border:2px solid ${fg === '#fff' ? 'rgba(255,255,255,.9)' : '#FFFFFF'}`)}</span>`)}</span>`;

function ListsScreen(v) {
  const t = v.trip, mapOn = v.tripMapOn;
  const glassBtn = (label, onClick, icon, aria) => html`<button class="lg" onClick=${onClick} aria-label=${aria || label} style=${S(`pointer-events:auto;height:40px;padding:0 14px 0 ${icon ? 10 : 14}px;border-radius:999px;${GL};color:#10183F;display:flex;align-items:center;gap:5px;font-size:13px;font-weight:800;cursor:pointer;white-space:nowrap`)}>${icon}${label}</button>`;
  return html`
  <div data-screen-label="Lists" style=${S(`position:absolute;inset:0;--tt:${v.desk ? 0 : 96}px;display:${v.listsDisplay}`)}>
    <div ref=${v.tripMapRef} style=${S(`position:absolute;inset:0;z-index:0;isolation:isolate;visibility:${mapOn ? 'visible' : 'hidden'}`)}></div>
    ${v.listsIndex ? html`
    <div class="noscroll" style=${S(`position:absolute;inset:0;z-index:5;background:var(--bgfx);${GRID};overflow-y:auto;padding:${T(82)} 16px ${B(36)};display:flex;flex-direction:column;gap:12px`)}>
      <div style=${S('display:flex;align-items:center;justify-content:space-between;gap:10px;padding:0 4px')}>
        <h1 style=${S('margin:0;min-width:0;font-size:38px;line-height:1.02;letter-spacing:-1.5px;color:#10183F;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}><span style=${S('font-weight:900;font-style:italic')}>${v.listsTitle ? v.listsTitle + (/s$/i.test(v.listsTitle) ? '’' : '’s') : 'My'}</span> <span style=${S('font-weight:200')}>Lists</span></h1>
        ${v.listsSignedIn && !v.listsMissing && html`<button onClick=${v.openNewTrip} aria-label="New List" style=${S('flex:none;height:44px;padding:0 16px 0 12px;border-radius:999px;border:0;background:#1B3DB8;color:#FFFFFF;font-family:inherit;font-size:15px;font-weight:650;display:flex;align-items:center;gap:6px;cursor:pointer;box-shadow:none')}>${Ico('M12 5v14M5 12h14', 18, '#FFFFFF', 2.6)}New List</button>`}
      </div>
      ${v.listTabs && v.listTabs.some(t => !t.label.endsWith(' 0')) && html`
      <div role="tablist" aria-label="Filter Lists" style=${S('display:flex;gap:22px;padding:0 4px;border-bottom:1px solid rgba(16,24,63,.12)')}>
        ${v.listTabs.map(t => html`<button key=${t.key} role="tab" aria-selected=${t.on} onClick=${t.onClick} style=${S(`height:40px;margin-bottom:-1px;padding:0;border:0;border-bottom:2px solid ${t.on ? '#1B3DB8' : 'transparent'};background:none;font-family:inherit;font-size:15px;cursor:pointer;white-space:nowrap;font-weight:${t.on ? 650 : 500};color:${t.on ? '#10183F' : '#4A5275'}`)}>${t.label}</button>`)}
      </div>`}
      ${v.walletDragging && html`<div style=${S(`${MONO};font-size:10.5px;font-weight:700;letter-spacing:1.1px;color:#FF6B1A;padding:0 4px`)}>Drag to Reorder · Let Go to Drop</div>`}
      ${v.listsLocal && Msg('Sign In to Use Lists', 'Lists Live in Your Account So You Can Share Them with Friends.')}
      ${v.listsMissing && Msg('One Quick Setup Step', 'Lists Need Their Database Tables. Run supabase/lists.sql Once in Supabase → SQL Editor, Then Come Back.', 'Check Again', v.retryLists)}
      ${v.listsLoading && html`<div role="status" style=${S('text-align:center;font-weight:700;color:#4A5275;padding:20px')}>Loading Your Lists…</div>`}
      ${v.listsError && Msg('Can’t Load Lists Right Now', 'Check Your Connection and Try Again.', 'Try Again', v.retryLists)}
      ${v.listsEmpty && Msg('No Lists Yet', 'Make One for a Friend’s Visit, a Birthday or a Weekend Away. Then Invite Them to Add Spots Too.')}
      ${v.listCards.length > 0 && html`
      <div ref=${v.walletRef} style=${S('display:flex;flex-direction:column;padding-top:4px')}>
        ${[...v.listCards].reverse().map((c, i, arr) => { const front = i === arr.length - 1, lift = c.lifted ? ';box-shadow:0 30px 60px rgba(16,24,63,.38),0 8px 18px rgba(16,24,63,.2)' : '';
          const motion = `z-index:${c.lifted ? 50 : i + 1};transform:${c.wTf || 'none'};transition:${c.lifted ? 'box-shadow .2s' : 'transform .22s cubic-bezier(.2,.8,.2,1), box-shadow .2s'};-webkit-touch-callout:none;user-select:none;-webkit-user-select:none`;
          if (!front) return html`
        <button key=${c.id} class=${c.dragging ? '' : 'press'} onClick=${c.onClick} onPointerDown=${c.onDown} onContextMenu=${e => e.preventDefault()} aria-label=${'Open ' + c.name + '. Hold to Reorder.'} style=${S(`position:relative;height:62px;margin-bottom:-18px;border:0;border-radius:20px 20px 0 0;padding:0 14px 18px;overflow:hidden;background:${c.wbg};color:${c.wfg};display:flex;align-items:center;gap:12px;text-align:left;font-family:inherit;cursor:${c.lifted ? 'grabbing' : 'pointer'};width:100%;box-shadow:inset 0 1.5px 0 rgba(255,255,255,.45),0 -6px 16px rgba(16,24,63,.12)${lift};${motion}`)}>
          ${c.img && html`<span aria-hidden="true" style=${S('position:absolute;inset:0;opacity:.35')}>${Photo(c.img)}</span>`}
          <span style=${S('position:relative;font-size:13px;font-weight:800;letter-spacing:2px')}>${c.code}</span>
          ${html`<span style=${S('position:relative;flex:1;min-width:0;display:flex')}>${wName(c.name, 14)}</span>`}
          <span style=${S(`position:relative;${MONO};font-size:10px;font-weight:700;letter-spacing:.8px;opacity:.9;white-space:nowrap`)}>${[c.d1 ? (c.d1.split(', ')[1] || c.d1) : '', c.cd ? tCap(c.cd.big) : c.spots != null ? c.spots + (c.spots === 1 ? ' Spot' : ' Spots') : 'Map Only'].filter(Boolean).join(' · ')}</span>
        </button>`;
          return html`
        <div key=${c.id} role="button" tabindex="0" onClick=${c.onClick} onPointerDown=${c.onDown} onContextMenu=${e => e.preventDefault()} onKeyDown=${e => { if (e.key === 'Enter') c.onClick(); }} aria-label=${'Open ' + c.name + '. Hold to Reorder.'} class=${c.dragging ? '' : 'press'} style=${S(`position:relative;border-radius:24px;overflow:hidden;background:#FFFFFF;color:#10183F;cursor:${c.lifted ? 'grabbing' : 'pointer'};box-shadow:0 -6px 18px rgba(16,24,63,.14),0 20px 40px rgba(16,24,63,.2)${lift};${motion}`)}>
          <div style=${S(`position:relative;height:200px;overflow:hidden;color:#FFFFFF;background:${c.wbg}`)}>
            ${c.img && Photo(c.img, c.name)}
            <span aria-hidden="true" style=${S('position:absolute;inset:0;background:linear-gradient(180deg,rgba(10,12,30,.18),rgba(10,12,30,0) 35%,rgba(10,12,30,.62))')}></span>
            <div style=${S('position:absolute;top:12px;left:12px;right:12px;display:flex;align-items:center;justify-content:space-between')}>
              ${c.cd ? html`<span style=${S('height:30px;padding:0 12px;border-radius:999px;background:rgba(255,255,255,.9);color:#10183F;font-size:13px;font-weight:650;display:flex;align-items:center;white-space:nowrap')}>${tCap(c.cd.top === 'IN' ? 'In ' + c.cd.big : c.cd.big)}</span>` : html`<span></span>`}
              ${c.canPhoto && html`<label onClick=${e => e.stopPropagation()} onPointerDown=${e => e.stopPropagation()} class=${v.tripPhotoBusy ? 'ai-busy' : ''} style=${S('position:relative;height:30px;padding:0 12px 0 9px;border-radius:999px;border:1px solid rgba(255,255,255,.45);background:rgba(255,255,255,.2);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);color:#FFFFFF;font-size:12px;font-weight:800;display:flex;align-items:center;gap:6px;cursor:pointer')}>${Ico('M4 8h3l2-3h6l2 3h3v11H4z M12 16.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z', 15, 'currentColor', 2.4)}${v.tripPhotoBusy ? 'Saving…' : 'Photo'}<input type="file" accept="image/*" aria-label="Change List Photo" onChange=${c.onPhoto} disabled=${v.tripPhotoBusy} style=${S('position:absolute;width:1px;height:1px;opacity:0;pointer-events:none')}/></label>`}
            </div>
            <div style=${S('position:absolute;left:16px;right:16px;bottom:12px;display:flex;flex-direction:column;gap:2px')}>
              <span style=${S('font-size:26px;font-weight:700;letter-spacing:-.03em;line-height:1.05;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${c.name}</span>
              <span style=${S('font-size:13.5px;font-weight:500;opacity:.9;white-space:nowrap')}>${[c.spots != null ? c.spots + (c.spots === 1 ? ' Spot' : ' Spots') : 'Map Only', c.days ? c.days + (c.days === 1 ? ' Day' : ' Days') : '', c.travel ? (c.travel >= 60 ? Math.floor(c.travel / 60) + 'h ' + (c.travel % 60) + 'm' : c.travel + 'm') + ' Travel' : ''].filter(Boolean).join(' · ')}</span>
            </div>
          </div>
          <div style=${S('padding:12px 14px;display:flex;align-items:center;gap:12px;border-top:2px dashed rgba(16,24,63,.14)')}>
            <span style=${S('flex:none;height:40px;padding:0 10px;border-radius:10px;background:#10183F;color:#FFC425;font-size:17px;font-weight:700;letter-spacing:.04em;display:flex;align-items:center')}>${c.code}</span>
            <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:3px')}>
              <span style=${S('font-size:15px;font-weight:650;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${c.d1 ? (c.d1.split(', ')[1] || c.d1) + (c.dN ? ' – ' + (c.dN.split(', ')[1] || c.dN) : '') : 'Anytime'}</span>
              <span style=${S('display:flex;align-items:center;gap:8px;min-width:0')}>${wPeople(c.ppl, '#10183F')}<span style=${S(`min-width:0;font-size:12.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:${c.hereLabel ? '#16805A' : '#4A5275'}`)}>${c.hereLabel || c.tagMono || (c.who || '')}</span></span>
            </span>
            ${c.qr && html`<button onClick=${c.openQr} onPointerDown=${e => e.stopPropagation()} onKeyDown=${e => e.stopPropagation()} aria-label=${'Show the QR Code to Share ' + c.name} style=${S('flex:none;width:52px;height:52px;margin:-8px 0;padding:2px;border:1.5px solid rgba(16,24,63,.14);border-radius:10px;background:#FFFFFF;cursor:pointer;display:flex')}>${QR(c.qr, 46)}</button>`}
          </div>
        </div>`; })}
      </div>`}
      ${v.listActivity ? html`
      <button class="lg" onClick=${v.listActivity.onClick} role="status" style=${S(`${GL};height:46px;border-radius:18px;padding:0 10px 0 14px;display:flex;align-items:center;gap:10px;color:#10183F;text-align:left;font-family:inherit;cursor:pointer;margin-top:4px`)}>
        <span style=${S('width:8px;height:8px;flex:none;border-radius:50%;background:#1F9D6B;box-shadow:0 0 0 3px rgba(31,157,107,.2)')}></span>
        <span style=${S('flex:1;min-width:0;font-size:13.5px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${v.listActivity.who} Added <b style=${S('font-weight:900')}>${v.listActivity.name}</b> ${v.listActivity.where.replace(/^To/, 'to')}</span>
        <span style=${S(`${MONO};font-size:10px;font-weight:700;color:#4A5275;flex:none`)}>${v.listActivity.ago}</span>
      </button>` : v.listCards[0] && v.listCards[0].next && html`
      <button class="lg" onClick=${v.listCards[0].onClick} style=${S(`${GL};border-radius:20px;padding:7px 12px 7px 7px;display:flex;align-items:center;gap:10px;color:#10183F;text-align:left;cursor:pointer;margin-top:4px;font-family:inherit`)}>
        <span style=${S('position:relative;overflow:hidden;width:38px;height:38px;flex:none;border-radius:12px;background:linear-gradient(140deg,#FFE38F,#FFC425)')}>${Photo(v.listCards[0].next.img)}</span>
        <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:2px')}><span style=${S(`${MONO};font-size:9.5px;font-weight:700;color:#4A5275`)}>Up Next · ${v.listCards[0].next.sub}</span><span style=${S('font-size:14.5px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${v.listCards[0].next.name}</span></span>
        ${Ico(ARROW_NE, 16, '#1B3DB8', 2.4)}
      </button>`}
      ${BoughtSection(v)}
    </div>` : mapOn ? html`
    <div style=${S(`position:absolute;top:${T(56)};left:16px;right:16px;z-index:600;display:flex;flex-direction:column;gap:10px;pointer-events:none`)}>
      <div style=${S('display:flex;align-items:center;justify-content:space-between;gap:8px')}>
        ${t.stopMap ? glassBtn('List', t.closeStopMap, Ico(BACK, 16, 'currentColor', 2.6), 'Back to the List') : glassBtn('Wallet', t.back, Ico(BACK, 16, 'currentColor', 2.6), 'All Lists')}
        ${t.hasToggle && !t.stopMap && html`
        <div role="tablist" class="lg" style=${S(`pointer-events:auto;display:grid;grid-template-columns:1fr 1fr;padding:4px;border-radius:999px;${GL}`)}>
          <button role="tab" aria-selected=${t.showList} onClick=${t.viewList} style=${S('height:32px;padding:0 12px;border:0;border-radius:999px;background:transparent;color:#10183F;font-weight:700;font-size:12.5px;cursor:pointer')}>This List</button>
          <button role="tab" aria-selected=${t.showMap} onClick=${t.viewMap} style=${S('height:32px;padding:0 12px;border:0;border-radius:999px;background:#10183F;color:#fff;font-weight:800;font-size:12.5px;cursor:pointer;white-space:nowrap')}>${t.mapTabLabel}</button>
        </div>`}
      </div>
      <div class="lg" style=${S(`align-self:flex-start;pointer-events:auto;${GL};border-radius:18px;padding:9px 13px;display:flex;flex-direction:column;gap:2px;max-width:100%`)}>
        <span style=${S('font-weight:900;font-style:italic;font-size:16px')}>${t.name}</span>
        <span style=${S('font-family:var(--mono);font-size:10.5px;font-weight:700;color:#3A4470;text-transform:uppercase')}>${t.stopMap ? t.metaMono : t.mapNote}</span>
      </div>
    </div>` : html`
    <section aria-label=${t.name} class="noscroll" style=${S(`position:absolute;inset:0;z-index:5;background:var(--bgfx);${GRID};overflow-y:auto;padding:${T(82)} 16px ${B(36)}`)}><div style=${S('display:flex;flex-direction:column;gap:14px')}>
      <div style=${S(`position:relative;height:236px;border-radius:28px;overflow:hidden;color:#FFFFFF;background:${t.coverBg || '#1B3DB8'}`)}>
        ${t.coverImg && Photo(t.coverImg, t.name)}
        <span aria-hidden="true" style=${S('position:absolute;inset:0;background:linear-gradient(180deg,rgba(10,12,30,.28),rgba(10,12,30,0) 38%,rgba(10,12,30,.7))')}></span>
        <div style=${S('position:absolute;top:12px;left:12px;right:12px;display:flex;align-items:center;gap:8px')}>
          <button onClick=${t.back} aria-label="Back to All Lists" style=${S(`width:40px;height:40px;flex:none;border-radius:50%;border:0;background:rgba(255,255,255,.9);color:#10183F;display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0;-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px)`)}>${Ico(BACK, 18, 'currentColor', 2.6)}</button>
          <span style=${S('flex:1')}></span>
          <button onClick=${t.openStopMap} aria-label="Show the List on a Map" style=${S(`width:40px;height:40px;flex:none;border-radius:50%;border:0;background:rgba(255,255,255,.9);color:#10183F;display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0;-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px)`)}>${Ico('M9 4L3 6v14l6-2 6 2 6-2V4l-6 2z M9 4v14 M15 6v14', 17, 'currentColor', 2.2)}</button>
          <button onClick=${t.canEdit ? t.openShare : null} aria-label=${t.canEdit ? 'Share and Invite' : 'People on This List'} style=${S(`height:40px;flex:none;border-radius:999px;border:0;background:rgba(255,255,255,.9);display:flex;align-items:center;gap:8px;padding:0 12px 0 8px;cursor:${t.canEdit ? 'pointer' : 'default'};color:#10183F;font-family:inherit;font-size:13px;font-weight:700`)}>${wPeople(t.avatars, '#10183F')}${t.canEdit && html`<span>Invite</span>`}</button>
        </div>
        <button onClick=${t.canEdit ? t.openEdit : null} aria-label=${t.canEdit ? 'Edit ' + t.name : t.name} style=${S(`position:absolute;left:16px;right:16px;bottom:16px;border:0;background:none;padding:0;text-align:left;color:#FFFFFF;font-family:inherit;cursor:${t.canEdit ? 'pointer' : 'default'};display:flex;flex-direction:column;gap:8px`)}>
          <span style=${S('align-self:flex-start;height:28px;padding:0 9px;border-radius:8px;background:#10183F;color:#FFC425;font-size:14px;font-weight:700;letter-spacing:.04em;display:flex;align-items:center')}>${t.code}</span>
          <span style=${S('font-size:28px;line-height:1.05;font-weight:700;letter-spacing:-.03em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${t.name}</span>
          <span style=${S(`font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:${t.here ? '#7CF0B4' : 'rgba(255,255,255,.88)'}`)}>${t.here || t.coverMeta.map((x, i) => html`<span key=${i}>${i ? ' · ' : ''}${x}</span>`)}</span>
        </button>
      </div>
      ${t.hasToggle && html`
      <div role="tablist" class="lg" style=${S(`display:grid;grid-template-columns:1fr 1fr;padding:4px;border-radius:999px;${GL}`)}>
        <button role="tab" aria-selected=${true} onClick=${t.viewList} style=${S('height:34px;border:0;border-radius:999px;background:#10183F;color:#fff;font-weight:800;font-size:13px;cursor:pointer')}>This List</button>
        <button role="tab" aria-selected=${false} onClick=${t.viewMap} style=${S('height:34px;border:0;border-radius:999px;background:transparent;color:#10183F;font-weight:700;font-size:13px;cursor:pointer')}>${t.mapTabLabel}</button>
      </div>`}
      ${t.syncNote && html`<span role="status" style=${S('font-size:11px;font-weight:700;color:#5A6080;padding:0 6px')}>${t.syncNote}</span>`}
      ${t.empty && !t.canEdit && Msg('Nothing on the List Yet', 'Spots Will Show Up Here as They’re Added.')}
      <div style=${S('display:flex;flex-direction:column;margin-top:6px')}>
      ${t.timeline.map((sec, si) => html`
        <div key=${sec.key} style=${S('display:flex;gap:14px')}>
          <div aria-hidden="true" style=${S('width:14px;flex:none;display:flex;flex-direction:column;align-items:center')}>
            <span style=${S(`width:14px;height:14px;flex:none;margin-top:3px;border-radius:50%;box-sizing:border-box;${sec.hollow ? 'border:2px solid #8A8FA8' : 'background:#FFFFFF;border:3px solid #1B3DB8'}`)}></span>
            ${(si < t.timeline.length - 1 || t.canEdit) && html`<span style=${S('flex:1;width:3px;margin-top:6px;border-radius:2px;background:#1B3DB8')}></span>`}
          </div>
          <div data-day=${sec.day} style=${S(`flex:1;min-width:0;display:flex;flex-direction:column;gap:8px;padding-bottom:22px;border-radius:22px;transition:background .15s,box-shadow .15s;${sec.dropOn ? 'background:rgba(27,61,184,.07);box-shadow:0 0 0 8px rgba(27,61,184,.07)' : ''}`)}>
            <div style=${S('display:flex;align-items:baseline;justify-content:space-between;gap:8px')}>
              <span style=${S(`font-size:15.5px;font-weight:700;letter-spacing:-.2px;color:${sec.hollow ? '#4A5275' : '#10183F'}`)}>${sec.title} <span style=${S('font-weight:500;color:#4A5275')}>${sec.tag}</span></span>
              <span style=${S('display:flex;gap:10px;align-items:baseline;flex:none')}>
                ${sec.canBest && html`<button onClick=${sec.onBest} aria-label=${'Shortest Route for Day ' + sec.day} style=${S(`border:0;background:none;padding:4px 0;cursor:pointer;${MONO};font-size:10.5px;font-weight:700;letter-spacing:1px;color:#FF6B1A;white-space:nowrap`)}><span aria-hidden="true" style=${S('display:inline-flex;vertical-align:-1.5px;margin-right:3px')}>${Ico('M13 2L4 14h7l-1 8 9-12h-7z', 11, 'currentColor', 2.4)}</span>Shortest Route</button>`}
                ${sec.hasDirs && html`<button onClick=${sec.onDirs} style=${S(`border:0;background:none;padding:4px 0;cursor:pointer;${MONO};font-size:10.5px;font-weight:700;letter-spacing:1px;color:#1B3DB8`)}>Directions</button>`}
                <span style=${S(`${MONO};font-size:10.5px;font-weight:700;letter-spacing:1px;color:#4A5275`)}>${sec.count}</span>
              </span>
            </div>
            ${sec.hint && html`<span style=${S('margin-top:-4px;font-size:12.5px;font-weight:600;line-height:1.35;color:#4A5275')}>${sec.hint}</span>`}
            ${sec.rows.map(r => html`
            <div key=${r.key} data-stop=${r.key} style=${S('display:flex;flex-direction:column;gap:8px')}>
              ${r.dropBefore && html`<span aria-hidden="true" style=${S('height:4px;border-radius:2px;background:#1B3DB8;box-shadow:0 0 0 3px rgba(27,61,184,.15)')}></span>`}
              ${r.leg && html`<span style=${S(`display:flex;align-items:center;gap:5px;padding-left:14px;${MONO};font-size:10px;font-weight:700;letter-spacing:.8px;color:${r.leg.walk ? '#1F9D6B' : '#4A5275'}`)}>${Ico(DOWN_D, 12)}${r.leg.min} Min${r.leg.walk ? ' Walk' : ''}${r.leg.bullets.map((b, i) => html`<span key=${i} style=${S(`width:16px;height:16px;border-radius:50%;background:${b.bg};color:${b.fg};font-family:inherit;font-size:9px;display:inline-flex;align-items:center;justify-content:center`)}>${b.t}</span>`)}</span>`}
              <button onClick=${r.onClick} onPointerDown=${r.onDown} onContextMenu=${r.onDown ? e => e.preventDefault() : null} style=${S(`${ROW};border-radius:18px;padding:8px 14px 8px 8px;display:flex;align-items:center;gap:12px;text-align:left;color:#10183F;cursor:${r.lifted ? 'grabbing' : 'pointer'};width:100%;-webkit-touch-callout:none;user-select:none;-webkit-user-select:none;${r.ring !== 'transparent' ? 'box-shadow:0 0 0 2px #10183F;' : ''}${r.lifted ? `position:relative;z-index:60;pointer-events:none;transform:${r.dragTf};box-shadow:0 18px 40px rgba(16,24,63,.28);opacity:.96` : 'transition:transform .2s'}`)}>
                <span style=${S(`position:relative;overflow:hidden;width:40px;height:40px;flex:none;border-radius:50%;background:${r.badge};color:${r.badgeFg};font-size:17px;font-weight:700;box-shadow:0 0 0 3px #FFFFFF;display:flex;align-items:center;justify-content:center`)}>${r.num || CatIcon(r.catEmoji, 18, r.badgeFg)}${Photo(r.img)}</span>
                <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:2px')}>
                  <span style=${S('font-size:15.5px;font-weight:800;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${r.name}</span>
                  <span style=${S(`${MONO};font-size:10px;font-weight:700;letter-spacing:.6px;color:#4A5275;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-transform:uppercase`)}>${r.sub}${r.hasBy ? ' · ' + r.by : ''}</span>
                </span>
                ${(r.yesN > 0 || r.noN > 0 || r.notesN > 0) && html`<span style=${S(`flex:none;display:flex;flex-direction:column;align-items:flex-end;gap:2px;${MONO};font-size:10px;font-weight:700;letter-spacing:.6px`)}>${r.yesN > 0 && html`<span style=${S('color:#1F9D6B')}>${r.yesN} IN</span>`}${r.noN > 0 && html`<span style=${S('color:#E8242C')}>${r.noN} SKIP</span>`}${r.notesN > 0 && html`<span style=${S('color:#7A4FD6')}>${r.notesN} ${r.notesN === 1 ? 'Note' : 'Notes'}</span>`}</span>`}
              </button>
            </div>`)}
            ${sec.dropEnd && html`<span aria-hidden="true" style=${S('height:4px;border-radius:2px;background:#1B3DB8;box-shadow:0 0 0 3px rgba(27,61,184,.15)')}></span>`}
            ${sec.canAdd && html`<button onClick=${sec.onAdd} style=${S('height:50px;width:100%;border-radius:20px;border:1.5px dashed rgba(16,24,63,.25);background:transparent;color:#4A5275;font-family:inherit;font-size:14.5px;font-weight:700;display:flex;align-items:center;justify-content:center;gap:7px;cursor:pointer')}>${Ico('M12 5v14M5 12h14', 15, 'currentColor', 2.6)}${sec.addLabel}</button>`}
          </div>
        </div>`)}
      ${t.canEdit && html`
        <div style=${S('display:flex;gap:14px')}>
          <span aria-hidden="true" style=${S('width:14px;flex:none;display:flex;justify-content:center')}><span style=${S('width:14px;height:14px;margin-top:18px;border-radius:50%;box-sizing:border-box;border:2px dashed #8A8FA8')}></span></span>
          <button onClick=${t.addDay} style=${S('flex:1;min-width:0;height:50px;border-radius:20px;border:0;background:rgba(16,24,63,.06);color:#10183F;font-family:inherit;font-size:14.5px;font-weight:800;display:flex;align-items:center;justify-content:center;gap:7px;cursor:pointer')}>${Ico('M12 5v14M5 12h14', 15, 'currentColor', 2.6)}${t.addDayLabel}</button>
        </div>`}
      </div>
      <div style=${S('display:flex;justify-content:center;margin-top:10px')}><button onClick=${t.onDel} style=${S('border:0;background:none;color:#E8242C;font-weight:700;font-size:13px;cursor:pointer;padding:6px')}>${t.delLabel}</button></div>
    </div></section>`}
  </div>`;
}

function TripSelCard(v) {
  const p = v.tsel;
  return html`
  <div class="lg" style=${S(`position:absolute;left:12px;right:12px;bottom:${B(102)};z-index:900;background:#FFFFFF;border:1px solid rgba(16,24,63,.08);box-shadow:0 10px 26px rgba(16,24,63,.1);border-radius:26px;padding:18px;display:flex;flex-direction:column;gap:12px`)}>
    <div style=${S('display:flex;align-items:center;justify-content:space-between;gap:8px')}>
      <div style=${S('display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0')}>
        <span style=${S(`font-size:12px;font-weight:700;background:${p.catBg};color:${p.catFg};padding:4px 10px;border-radius:999px`)}>${p.catName}</span>
        <span style=${S('font-size:12.5px;font-weight:600;color:#4A5275')}>${p.area}</span>
        ${p.hasPrice && html`<span style=${S('font-size:12px;font-weight:900;color:#1F9D6B;background:#E3F5EA;padding:4px 8px;border-radius:999px')}>${p.price}</span>`}
      </div>
      <button onClick=${p.close} aria-label="Close" style=${S('flex:none;width:32px;height:32px;border-radius:50%;border:0;background:rgba(16,24,63,.07);color:#10183F;font-weight:800;font-size:15px;cursor:pointer')}>${XI()}</button>
    </div>
    <div style=${S('display:flex;flex-direction:column;gap:2px')}><span style=${S('font-size:22px;font-weight:700')}>${p.name}</span>${p.by && html`<span style=${S('font-size:12px;font-weight:600;color:#C2357A')}>${p.by}</span>`}</div>
    ${p.hasNote && Note(p.note, 'padding:10px 12px;border-radius:14px;background:#FBF3D9;font-size:13.5px;line-height:1.4;font-weight:400;color:#10183F')}
    ${p.isStop && (p.canVote || p.yesN || p.noN) && html`
    <div style=${S('display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap')}>
      ${[[1, p.yesN, p.onYes, 'M7 11v9H4v-9z M7 11l4-7a2 2 0 0 1 3 2l-1 4h5a2 2 0 0 1 2 2.4l-1.4 6A2 2 0 0 1 16.6 20H7', '#E3F4EA', '#137A44', 'I’m In'], [-1, p.noN, p.onNo, 'M7 13V4H4v9z M7 13l4 7a2 2 0 0 0 3-2l-1-4h5a2 2 0 0 0 2-2.4l-1.4-6A2 2 0 0 0 16.6 4H7', '#FBE6E6', '#C22A2A', 'Skip It']].map(([val, n, go, ic, bg, fg, lab]) => { const on = p.myVote === val; return html`
      <button key=${val} onClick=${p.canVote ? go : null} disabled=${!p.canVote} aria-pressed=${on} style=${S(`width:140px;height:44px;padding:0;border-radius:999px;border:0;display:flex;align-items:center;justify-content:center;gap:7px;font-family:inherit;font-size:14px;font-weight:700;cursor:${p.canVote ? 'pointer' : 'default'};background:${on ? fg : bg};color:${on ? '#FFFFFF' : fg}`)}>${Ico(ic, 18, 'currentColor', 2.2)}${lab}${n ? ' · ' + n : ''}</button>`; })}
      ${p.votersLine && html`<span style=${S('flex:1 1 100%;text-align:center;font-size:12px;font-weight:600;color:#4A5275')}>${p.votersLine}</span>`}
    </div>`}
    ${p.isStop && html`
    <div style=${S('display:flex;flex-direction:column;gap:6px')}>
      ${p.notes.map(n => html`
      <div key=${n.key} style=${S('display:flex;gap:9px;align-items:flex-start;padding:9px 11px;border-radius:16px;background:rgba(16,24,63,.05)')}>
        <span style=${S('width:26px;height:26px;flex:none;border-radius:50%;background:#7A4FD6;color:#FFFFFF;font-size:12px;font-weight:900;display:flex;align-items:center;justify-content:center')}>${n.initial}</span>
        <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:2px')}><span style=${S('display:flex;gap:6px;align-items:baseline')}><b style=${S('font-size:12.5px;font-weight:800')}>${n.name}</b><span style=${S(`${MONO};font-size:9.5px;font-weight:700;color:#4A5275`)}>${n.ago}</span></span><span style=${S('font-size:13.5px;line-height:1.4;font-weight:500;overflow-wrap:anywhere')}>${n.text}</span></span>
      </div>`)}
      ${p.editingNote ? html`
      <div style=${S('display:flex;flex-direction:column;gap:6px')}>
        <label for="stop-note" style=${S('position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)')}>Your Note</label>
        <textarea id="stop-note" value=${p.noteDraft} onInput=${p.onNoteInput} rows="2" maxlength="500" placeholder="What Should Everyone Know? “Get the Vodka Pizza”, “Only If It’s Sunny”…" style=${S('border-radius:16px;border:1.5px solid rgba(16,24,63,.14);background:#FFFFFF;padding:10px 12px;font-family:inherit;font-size:14px;line-height:1.4;color:#10183F;resize:none;outline:none')}></textarea>
        <div style=${S('display:flex;gap:6px;justify-content:flex-end')}>
          <button onClick=${p.cancelNote} style=${S('height:36px;padding:0 14px;border-radius:999px;border:0;background:rgba(16,24,63,.07);color:#10183F;font-family:inherit;font-size:13px;font-weight:800;cursor:pointer')}>Cancel</button>
          <button onClick=${p.saveNote} style=${S('height:36px;padding:0 16px;border-radius:999px;border:0;background:#10183F;color:#FFFFFF;font-family:inherit;font-size:13px;font-weight:800;cursor:pointer')}>${p.noteDraft.trim() ? 'Save Note' : p.myNote ? 'Remove Note' : 'Save Note'}</button>
        </div>
      </div>` : p.canVote && html`
      <button onClick=${p.startNote} style=${S('display:flex;gap:10px;align-items:center;text-align:left;padding:11px 12px;border-radius:14px;border:1.5px dashed rgba(123,79,214,.4);background:rgba(123,79,214,.06);color:#4A3A80;font-family:inherit;cursor:pointer')}>
        ${Ico('M5 4h14v12H9l-4 4z', 17, '#7B4FD6', 2.2)}
        <span style=${S('flex:1;min-width:0;font-size:13.5px;line-height:1.4;font-weight:600')}>${p.myNote ? html`<b style=${S('font-weight:800')}>Your Note · </b>${p.myNote}` : 'Add Your Note for the Group'}</span>
      </button>`}
    </div>`}
    ${p.canMove && html`
    <div style=${S('display:flex;align-items:center;gap:6px')}>
      <div class="noscroll" style=${S('flex:1;min-width:0;display:flex;gap:5px;overflow-x:auto')}>
        ${(p.dayChips || []).map(c => html`<button key=${c.key} onClick=${c.onClick} aria-pressed=${c.on} style=${S(`flex:none;height:34px;padding:0 12px;border-radius:999px;border:0;display:flex;align-items:center;gap:6px;font-family:inherit;font-size:12.5px;font-weight:800;cursor:pointer;background:${c.on ? '#10183F' : 'rgba(16,24,63,.07)'};color:${c.on ? '#FFFFFF' : '#10183F'}`)}><span style=${S(`width:8px;height:8px;border-radius:50%;background:${c.col}`)}></span>${c.label}</button>`)}
      </div>
      <button onClick=${p.moveUp} aria-label="Move Up" style=${S('flex:none;width:34px;height:34px;border-radius:50%;border:0;background:rgba(16,24,63,.07);color:#10183F;display:flex;align-items:center;justify-content:center;cursor:pointer')}>${Ico('M12 19V5M6 11l6-6 6 6', 15, 'currentColor', 2.6)}</button>
      <button onClick=${p.moveDown} aria-label="Move Down" style=${S('flex:none;width:34px;height:34px;border-radius:50%;border:0;background:rgba(16,24,63,.07);color:#10183F;display:flex;align-items:center;justify-content:center;cursor:pointer')}>${Ico('M12 5v14M6 13l6 6 6-6', 15, 'currentColor', 2.6)}</button>
    </div>`}
    ${p.canAdd && html`<button onClick=${p.onAdd} style=${S(`height:42px;border-radius:16px;border:0;background:${p.addBg};color:${p.addFg};font-weight:900;font-stretch:100%;font-style:italic;font-size:17px;cursor:pointer;box-shadow:0 8px 22px rgba(16,24,63,.2),inset 0 1px 0 rgba(255,255,255,.4)`)}>${p.addLabel}</button>`}
    <div style=${S(`display:grid;grid-template-columns:${p.hasUrl ? '1fr 1fr 1fr' : '1fr 1fr'};gap:8px`)}>
      ${p.hasUrl && html`<button onClick=${p.openSource} style=${S(`${PEN};border:0;background:${p.srcBg};color:#fff;font-size:12.5px`)}>${p.openLabel}</button>`}
      <button onClick=${p.openDirs} style=${S(`${PEN};border:2px solid #1B3DB8;background:#fff;color:#1B3DB8;font-size:12.5px`)}>Maps</button>
      <button onClick=${p.onSave} style=${S(`${PEN};border:2px solid #1F9D6B;background:${p.saveBg};color:${p.saveFg};font-size:12.5px`)}>${p.saveLabel}</button>
    </div>
    ${p.canRemove && html`<div style=${S('display:flex;justify-content:center')}><button onClick=${p.onRemove} style=${S('border:0;background:none;color:#E8242C;font-weight:700;font-size:13px;cursor:pointer;padding:6px')}>${p.delLabel}</button></div>`}
  </div>`;
}

// "Open in Maps" asks which app: Apple Maps or Google Maps (openMaps in logic.js).
function MapsPicker(m) {
  // Liquid Glass: a frosted card over a light blur of the app, with glass pill buttons.
  const pin = Ico('M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z M12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5', 19, 'currentColor', 2.2);
  const btn = (go, label, tint, fg) => html`<button class="lg press" onClick=${go} style=${S(`height:56px;border-radius:999px;${GL};${tint ? `background:${tint};border-color:rgba(255,255,255,.35)` : ''};color:${fg};font-family:inherit;font-size:16.5px;font-weight:800;display:flex;align-items:center;justify-content:center;gap:10px;cursor:pointer`)}>${pin}${label}</button>`;
  return html`
  <div onClick=${m.close} style=${S('position:absolute;inset:0;z-index:1250;background:rgba(10,14,35,.14);display:flex;align-items:flex-end;justify-content:center')}>
    <div ref=${dragDown(m.close)} role="dialog" aria-label=${m.title} class="lg" onClick=${e => e.stopPropagation()} style=${S(`width:100%;max-width:440px;box-sizing:border-box;margin:0 12px ${B(12)};padding:16px;border-radius:34px;${GL};background:rgba(255,255,255,.46);-webkit-backdrop-filter:blur(28px) saturate(200%);backdrop-filter:blur(28px) saturate(200%);box-shadow:inset 0 1px 0 rgba(255,255,255,.95),0 20px 50px rgba(16,24,63,.25);display:flex;flex-direction:column;gap:10px`)}>
      <div style=${S('text-align:center;font-size:14px;font-weight:800;color:#3A4470;padding:2px 0 4px')}>${m.title}</div>
      ${btn(m.apple, 'Apple Maps', 'rgba(16,24,63,.82)', '#FFFFFF')}
      ${btn(m.google, 'Google Maps', '', '#1B3DB8')}
      <button onClick=${m.close} style=${S('height:44px;border:0;background:none;color:#3A4470;font-family:inherit;font-size:15px;font-weight:700;cursor:pointer')}>Cancel</button>
    </div>
  </div>`;
}

function TripShareSheet(v) {
  const sh = v.tripShare;
  return Sheet('Share “' + sh.name + '”', sh.close, html`
    ${sh.own && html`<div style=${S('display:flex;flex-direction:column;gap:8px')}>
      <div style=${S('font-weight:800;font-size:13.5px')}>What Do They Get?</div>
      ${sh.opts.map((o, i) => html`
      <button key=${i} onClick=${o.onClick} style=${S(`display:flex;align-items:center;gap:10px;text-align:left;padding:9px 12px;border-radius:16px;border:2.5px solid ${o.border};background:${o.bg};color:${o.fg};cursor:pointer`)}>
        <span style=${S(`width:18px;height:18px;border-radius:50%;flex:none;border:2px solid ${o.on ? '#fff' : '#10183F'};background:${o.on ? '#FFC425' : '#fff'}`)}></span>
        <span style=${S('display:flex;flex-direction:column;gap:2px')}><span style=${S('font-weight:800;font-size:13.5px')}>${o.title}</span><span style=${S(`font-size:11px;font-weight:600;color:${o.subFg}`)}>${o.sub}</span></span>
      </button>`)}
    </div>`}
    <div style=${S('display:flex;flex-direction:column;gap:8px')}>
      <div style=${S('font-weight:800;font-size:13.5px')}>Add Friends</div>
      ${sh.hasFriends ? html`
      <div style=${S('background:#fff;border-radius:20px;padding:4px 14px')}>
        ${sh.friendSearch && html`<input value=${sh.friendQ} onInput=${sh.onFriendQ} aria-label="Search Friends" placeholder="Search Friends" style=${S('box-sizing:border-box;width:100%;height:38px;margin:8px 0 4px;border-radius:999px;border:1.5px solid rgba(16,24,63,.12);background:#F7F7F8;padding:0 14px;font-family:inherit;font-size:16px;font-weight:600;color:#10183F;outline:none')}/>`}
        <div style=${S('max-height:280px;overflow-y:auto;-webkit-overflow-scrolling:touch')}>
        ${sh.friends.length ? sh.friends.map((f, i) => html`
        <div key=${f.key} style=${S(`display:flex;align-items:center;gap:10px;padding:8px 0;${i ? 'border-top:1px solid rgba(16,24,63,.08)' : ''}`)}>
          ${Avatar(f.src, f.initial, 34, f.bg)}
          <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:1px')}><span style=${S('font-weight:800;font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${f.name}</span>${f.handle && f.handle !== f.name && html`<span style=${S('font-size:11.5px;font-weight:600;color:#5A6285')}>${f.handle}</span>`}</span>
          ${f.on ? html`<span style=${S('height:30px;padding:0 12px;border-radius:999px;background:#E3F5EC;color:#1F9D6B;font-weight:800;font-size:12px;display:flex;align-items:center;gap:4px')}>${Ico('M5 12l5 5 9-10', 12, '#1F9D6B', 3)}Added</span>`
            : html`<button onClick=${f.add} aria-label=${'Add ' + f.name} style=${S('height:30px;padding:0 14px;border-radius:999px;border:0;background:#1B3DB8;color:#fff;font-family:inherit;font-weight:800;font-size:12px;cursor:pointer')}>Add</button>`}
        </div>`) : html`<div style=${S('padding:10px 0;font-size:12.5px;font-weight:600;color:#4A5275')}>No Friends Match That.</div>`}
        </div>
      </div>
      ${!I18N.zh && html`<div style=${S('font-size:11px;line-height:1.4;color:#4A5275')}>They Get It Right Away, No Link Needed.</div>`}`
      : html`<div style=${S('background:#fff;border-radius:20px;padding:12px 14px;font-size:12.5px;font-weight:600;line-height:1.4;color:#4A5275')}>Once You Have Friends on Spotted In, You Can Add Them Here in One Tap. Or Send the Invite Link Below.</div>`}
    </div>
    <div style=${S('background:#fff;border-radius:20px;padding:12px;display:flex;flex-direction:column;gap:8px')}>
      <div style=${S('font-weight:800;font-size:13.5px')}>Invite Link</div>
      <div style=${S('display:flex;flex-direction:column;align-items:center;gap:6px;padding:4px 0 2px')}>
        <span style=${S('display:flex;padding:10px;border-radius:18px;background:#FFFFFF;border:1.5px solid rgba(16,24,63,.1)')}>${QR(sh.link, 148)}</span>
        <span style=${S('font-size:11.5px;font-weight:700;color:#4A5275')}>Scan with a Phone Camera to Join</span>
      </div>
      <div style=${S('font-size:11.5px;font-weight:700;color:#1B3DB8;background:rgba(255,255,255,.6);border-radius:12px;padding:8px 10px;word-break:break-all;user-select:all;-webkit-user-select:all')}>${sh.link}</div>
      <div style=${S(`display:grid;grid-template-columns:${sh.canNativeShare ? '1fr 1fr' : '1fr'};gap:8px`)}>
        ${sh.canNativeShare && html`<button onClick=${sh.share} style=${S(`${PEN};height:38px;border:0;background:#FF6B1A;color:#fff;font-size:12.5px`)}>Send Invite…</button>`}
        <button onClick=${sh.copy} style=${S(`${PEN};height:38px;border:1.5px solid rgba(16,24,63,.14);background:#fff;color:#10183F;font-size:12.5px`)}>Copy Link</button>
      </div>
      ${!I18N.zh && html`<div style=${S('font-size:11px;line-height:1.4;color:#4A5275')}>Anyone with the Link and an Account Can Join and See the List.</div>`}
      <button onClick=${sh.newLink} style=${S('align-self:flex-start;border:0;background:none;color:#E8242C;font-weight:700;font-size:11.5px;cursor:pointer;padding:2px 0')}>${sh.newLinkLabel}</button>
    </div>
    ${sh.own && v.sellFrom && SellCard(v, v.sellFrom(sh.id))}
    ${sh.hasPeople && html`
    <div style=${S('display:flex;flex-direction:column;gap:8px')}>
      <div style=${S('font-weight:800;font-size:13.5px')}>${sh.own ? 'Already Joined' : 'On This List'}</div>
      <div style=${S('background:#fff;border-radius:20px;padding:4px 14px')}>
        ${sh.people.map((p, i) => html`
        <div key=${p.key} style=${S(`display:flex;align-items:center;gap:10px;padding:9px 0;${i ? 'border-top:1px solid rgba(16,24,63,.08)' : ''}`)}>
          <span style=${S('flex:1;font-weight:800;font-size:13px')}>${p.name}</span>
          ${p.onRemove && html`<button onClick=${p.onRemove} style=${S('height:30px;padding:0 12px;border-radius:999px;border:0;background:#FFE2DF;color:#E8242C;font-weight:800;font-size:12px;cursor:pointer')}>Remove</button>`}
        </div>`)}
      </div>
    </div>`}`, null, null, 22);
}

function EditTripSheet(v) {
  // Smaller and centred: the photo on top, then name, days and first day, each label above its field.
  // Nothing is saved until Save Changes (see editSheet in lists.js).
  const e = v.tripEdit;
  const inp = S('height:44px;width:100%;box-sizing:border-box;border-radius:14px;border:1.5px solid rgba(16,24,63,.14);background:#fff;padding:0 12px;font-family:inherit;font-size:15px;font-weight:600;color:#10183F;outline:none;text-align:center');
  const step = S('width:38px;height:38px;border-radius:12px;border:1.5px solid rgba(16,24,63,.14);background:#fff;color:#10183F;font-weight:800;font-size:18px;cursor:pointer;display:flex;align-items:center;justify-content:center');
  const lab = S('font-weight:700;font-size:13px;color:#4A5275;text-align:center');
  const col = S('display:flex;flex-direction:column;align-items:center;gap:6px');
  return Sheet('Edit List', e.close, html`
    ${e.canPhoto && html`
    <div style=${col}>
      <span style=${S('position:relative;overflow:hidden;width:60px;height:60px;flex:none;border-radius:18px;background:#FFC425;color:#10183F;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:26px;box-shadow:0 6px 16px rgba(16,24,63,.15)')}>${e.initial}${Photo(e.photo)}</span>
      <div style=${S('display:flex;gap:8px;flex-wrap:wrap;justify-content:center')}>
        <label class=${e.photoBusy ? 'ai-busy' : ''} style=${S('position:relative;display:inline-flex;align-items:center;height:32px;padding:0 13px;border-radius:999px;background:#10183F;color:#fff;font-weight:700;font-size:12.5px;cursor:pointer')}>${e.photoBusy ? 'Saving…' : e.photo ? 'Change Photo' : 'Add Photo'}<input type="file" accept="image/*" onChange=${e.onPhoto} disabled=${e.photoBusy} style=${S('position:absolute;width:1px;height:1px;opacity:0;pointer-events:none')}/></label>
        ${e.photo && !e.photoBusy && html`<button onClick=${e.removePhoto} style=${S('height:32px;padding:0 12px;border-radius:999px;border:1.5px solid rgba(16,24,63,.14);background:transparent;color:#10183F;font-weight:700;font-size:12.5px;cursor:pointer')}>Use Initial</button>`}
      </div>
    </div>`}
    <div style=${col}>
      <label for="te-name" style=${lab}>List Name</label>
      ${e.canRename ? html`<input id="te-name" value=${e.name} onInput=${e.onName} placeholder="E.g. Sonia’s Visit" style=${inp} />`
        : html`<div style=${S('font-weight:700;font-size:15px')}>${e.name}</div><div style=${S('font-size:12px;color:#5A6080')}>Only ${e.ownerName} Can Rename This List.</div>`}
    </div>
    <div style=${col}>
      <span style=${lab}>Days</span>
      <div style=${S('display:flex;align-items:center;gap:12px')}>
        <button onClick=${e.less} aria-label="One Less Day" style=${step}>−</button>
        <span style=${S('min-width:76px;text-align:center;font-weight:700;font-size:17px;color:#1B3DB8;font-variant-numeric:tabular-nums')}>${e.daysLabel}</span>
        <button onClick=${e.more} aria-label="One More Day" style=${step}>+</button>
      </div>
      ${e.dropNote && html`<div style=${S('font-size:12px;font-weight:700;color:#E8242C;text-align:center')}>${e.dropNote}</div>`}
    </div>
    ${e.days > 0 && html`
    <div style=${col}>
      <label for="te-start" style=${lab}>First Day</label>
      <input id="te-start" type="date" value=${e.start} onChange=${e.onStart} style=${inp} />
      <div style=${S('font-size:12px;color:#5A6080;text-align:center')}>${e.range}</div>
    </div>`}
    <button onClick=${e.save} style=${S(`flex:none;margin-top:2px;height:46px;border-radius:999px;border:0;background:${e.saveBg};color:#fff;font-weight:700;font-size:16px;cursor:pointer;box-shadow:0 8px 22px rgba(16,24,63,.18)`)}>Save Changes</button>
    <button onClick=${e.onDel} style=${S('flex:none;align-self:center;height:44px;padding:0 16px;margin:-4px 0;border:0;background:none;color:#E8242C;font-family:inherit;font-weight:700;font-size:14px;cursor:pointer')}>${e.delLabel}</button>`, 'Cancel', 1080);
}

const CheckRow = r => html`
  <button key=${r.key} onClick=${r.onClick} style=${S(`display:flex;align-items:center;gap:12px;width:100%;text-align:left;background:#fff;border:2px solid ${r.ring};border-radius:18px;padding:10px 12px;cursor:pointer;color:#10183F`)}>
    ${r.emoji != null && html`<span style=${S(`width:34px;height:34px;border-radius:12px;background:${r.catBg};flex:none;display:flex;align-items:center;justify-content:center`)}>${CatIcon(r.emoji, 17, r.catBg === '#FFC425' ? '#10183F' : '#fff')}</span>`}
    <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:2px')}><span style=${S('font-weight:800;font-size:15px')}>${r.name}</span><span style=${S('font-size:12px;font-weight:600;color:#4A5275')}>${r.sub || (r.catName + ' · ' + r.area)}</span></span>
    <span style=${S(`width:28px;height:28px;border-radius:50%;flex:none;background:${r.chkBg};color:#fff;border:1.5px solid rgba(16,24,63,.14);display:flex;align-items:center;justify-content:center;font-weight:900;font-size:14px`)}>${r.chk}</span>
  </button>`;

function TripPicker(v) {
  const pk = v.tripPick;
  return Sheet(pk.title, pk.close, html`
    <button onClick=${pk.newSpot} style=${S('flex:none;height:46px;border-radius:14px;border:1.5px dashed rgba(255,107,26,.6);background:rgba(255,107,26,.08);color:#E05A10;font-family:inherit;font-size:14.5px;font-weight:800;display:flex;align-items:center;justify-content:center;gap:7px;cursor:pointer')}>${Ico('M12 5v14M5 12h14', 15, 'currentColor', 2.6)}Paste a Link or Search</button>
    <input value=${pk.q} onChange=${pk.onQ} placeholder="Search Your Spots" aria-label="Search Your Spots" style=${S('flex:none;height:46px;border-radius:14px;border:1.5px solid rgba(16,24,63,.14);background:#fff;padding:0 14px;font-family:inherit;font-size:15px;color:#10183F;outline:none')} />
    ${pk.empty && html`<div style=${S('text-align:center;padding:20px;font-size:13px;font-weight:600;color:#4A5275')}>${pk.emptyMsg}</div>`}
    ${pk.rows.map(CheckRow)}`);
}

// Review a post read by the share sheet before anything is saved: tick the spots to keep (one or many).
function ShareReview(v) {
  const r = v.sharePick;
  return Sheet(r.title, r.later, html`
    <div style=${S('font-size:13px;font-weight:600;color:#4A5275;line-height:1.35;margin-top:-4px')}>${r.sub}</div>
    ${r.where && html`<div style=${S('font-size:12.5px;font-weight:700;color:#1B3DB8')}>${r.where}</div>`}
    ${r.multi && html`<button onClick=${r.onAll} style=${S('align-self:flex-end;margin:-4px 0 -4px;height:30px;padding:0 4px;border:0;background:none;color:#1B3DB8;font-weight:800;font-size:13px;cursor:pointer')}>${r.allLbl}</button>`}
    ${r.rows.map(x => html`<div key=${x.key} style=${S('flex:none;display:flex;flex-direction:column;gap:6px')}>
      <button onClick=${x.onClick} role="checkbox" aria-checked=${x.on} style=${S(`flex:none;display:flex;align-items:flex-start;gap:12px;width:100%;text-align:left;background:#fff;border:2px solid ${x.on ? '#FF6B1A' : 'transparent'};border-radius:18px;padding:10px 12px;cursor:pointer;color:#10183F;${x.on ? '' : 'opacity:.62'}`)}>
        <span style=${S(`width:36px;height:36px;border-radius:12px;background:${x.bg};flex:none;display:flex;align-items:center;justify-content:center`)}>${CatIcon(x.emoji, 18, x.bg === '#FFC425' ? '#10183F' : '#fff')}</span>
        <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:3px')}>
          <span style=${S('font-weight:800;font-size:15px;line-height:1.2')}>${x.name}</span>
          <span style=${S('font-family:var(--mono);font-size:10.5px;color:#3A4470;text-transform:uppercase')}>${x.sub}</span>
          ${x.note && html`<span style=${S('font-size:12.5px;font-weight:500;color:#4A5275;line-height:1.35;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden')}>${x.note}</span>`}
          ${x.order && html`<span style=${S('font-size:12px;font-weight:700;color:#E05A10;line-height:1.3')}>Get: ${x.order}</span>`}
        </span>
        <span aria-hidden="true" style=${S(`margin-top:4px;width:28px;height:28px;border-radius:9px;flex:none;display:flex;align-items:center;justify-content:center;${x.on ? 'background:#FF6B1A;color:#fff' : 'border:2px solid rgba(16,24,63,.3)'}`)}>${x.on && Ico('M5 12l5 5 9-10', 15, 'currentColor', 3)}</span>
      </button>
      ${x.warn && html`<div style=${S('display:flex;align-items:center;gap:10px;padding:0 4px 4px 12px')}><span style=${S(`flex:1;min-width:0;font-size:12.5px;font-weight:700;color:${THEME.dark ? '#FFB27A' : '#B4570B'};line-height:1.35`)}>${Lines(x.warn)}</span><button onClick=${x.onFix} style=${S('flex:none;height:34px;padding:0 14px;border-radius:999px;border:0;background:#1B3DB8;color:#fff;font-family:inherit;font-weight:800;font-size:13px;cursor:pointer')}>Fix the Pin</button></div>`}
    </div>`)}
    <button onClick=${r.onSave} style=${S(`flex:none;margin-top:4px;height:52px;border-radius:999px;border:0;${r.none ? 'background:rgba(16,24,63,.08);color:#10183F' : 'background:#10183F;color:#FFC425'};font-weight:900;font-size:16px;cursor:pointer`)}>${r.saveLbl}</button>
    ${r.more > 0 && html`<div style=${S('text-align:center;font-size:12px;font-weight:700;color:#4A5275')}>${r.more === 1 ? '1 More Shared Post to Review' : r.more + ' More Shared Posts to Review'}</div>`}`, 'Later', 1060);
}

// Repeated Descriptions: spots saved more than once kept every copy's description. Tick the one to keep on each.
function NoteFixSheet(v) {
  const r = v.noteFixSheet;
  return Sheet('Repeated Descriptions', r.close, html`
    <div style=${S('font-size:13px;font-weight:600;color:#4A5275;line-height:1.35;margin-top:-4px')}>${Lines('The first one is ticked on every spot. Tap another to keep that instead.')}</div>
    ${r.rows.map(x => html`
      <div key=${x.id} role="radiogroup" aria-label=${x.name} style=${S(`flex:none;display:flex;flex-direction:column;gap:4px;border-radius:18px;padding:12px;${ROW};color:#10183F`)}>
        <div style=${S('display:flex;align-items:center;gap:12px;padding-bottom:4px')}>
          <span style=${S(`width:36px;height:36px;border-radius:12px;background:${x.bg};flex:none;display:flex;align-items:center;justify-content:center`)}>${CatIcon(x.emoji, 18, x.bg === '#FFC425' ? '#10183F' : '#fff')}</span>
          <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:3px')}>
            <span style=${S('font-weight:800;font-size:15px;line-height:1.2')}>${x.name}</span>
            <span style=${S('font-family:var(--mono);font-size:10.5px;color:#3A4470;text-transform:uppercase')}>${x.sub}</span>
          </span>
        </div>
        ${x.opts.map(o => html`
          <button key=${o.key} onClick=${o.go} role="radio" aria-checked=${o.on} style=${S(`display:flex;align-items:center;gap:10px;width:100%;min-height:44px;padding:6px 0;border:0;background:none;text-align:left;font-family:inherit;cursor:pointer;color:${o.on ? '#10183F' : '#4A5275'}`)}>
            <span aria-hidden="true" style=${S(`width:24px;height:24px;border-radius:50%;flex:none;display:flex;align-items:center;justify-content:center;${o.on ? 'background:#FF6B1A;color:#fff' : 'border:2px solid rgba(16,24,63,.3)'}`)}>${o.on && Ico('M5 12l5 5 9-10', 13, 'currentColor', 3)}</span>
            <span style=${S(`flex:1;min-width:0;font-size:13.5px;line-height:1.35;font-weight:${o.on ? 700 : 500}`)}>${o.t}</span>
          </button>`)}
      </div>`)}
    <button onClick=${r.save} style=${S('position:sticky;bottom:0;flex:none;margin-top:4px;height:52px;border-radius:999px;border:0;background:#10183F;color:#FFC425;font-weight:900;font-size:16px;cursor:pointer')}>${r.saveLbl}</button>`, 'Close', 1120, 24);
}

function ListChooser(v) {
  const c = v.listChoose;
  return Sheet('Add “' + c.name + '” to a List', c.close, html`
    ${c.setupMsg && html`<div style=${S('font-size:13px;font-weight:700;color:#E8242C')}>${c.setupMsg}</div>`}
    ${c.rows.map(CheckRow)}
    ${c.empty && c.ready && html`<div style=${S('text-align:center;padding:6px;font-size:13px;font-weight:600;color:#4A5275')}>No Lists Yet. Make Your First One!</div>`}
    ${!c.setupMsg && html`<button onClick=${c.newList} style=${S('height:46px;border-radius:14px;border:1.5px dashed rgba(16,24,63,.32);background:transparent;color:#10183F;font-weight:800;font-size:14px;cursor:pointer')}>+ New List</button>`}`);
}

function NewTripSheet(v) {
  const n = v.newTrip;
  const inp = S('height:50px;border-radius:16px;border:1.5px solid rgba(16,24,63,.14);background:#fff;padding:0 14px;font-family:inherit;font-size:16px;font-weight:600;color:#10183F;outline:none');
  return Sheet('New List', n.close, html`
    <div style=${S('display:flex;flex-direction:column;gap:8px')}>
      <label for="nt-name" style=${S('font-weight:800;font-size:15px')}>What’s It For?</label>
      <input id="nt-name" value=${n.name} onChange=${n.onName} placeholder="E.g. Sonia’s Visit" style=${inp} />
    </div>
    ${n.needMe && html`
    <div style=${S('display:flex;flex-direction:column;gap:8px')}>
      <label for="nt-me" style=${S('font-weight:800;font-size:15px')}>Your Name</label>
      <input id="nt-me" value=${n.me} onChange=${n.onMe} placeholder="Shown to People You Invite" style=${inp} />
    </div>`}
    <div style=${S('display:flex;flex-direction:column;gap:8px')}>
      <span style=${S('font-weight:800;font-size:15px')}>How Many Days?</span>
      <div style=${S('display:flex;gap:6px;flex-wrap:wrap')}>
        ${n.dayChips.map((c, i) => html`<button key=${i} onClick=${c.onClick} style=${S(`height:38px;min-width:42px;padding:0 13px;border-radius:999px;border:2px solid ${c.border};background:${c.bg};color:${c.fg};font-weight:800;font-size:13px;cursor:pointer`)}>${c.label}</button>`)}
      </div>
      <div style=${S('font-size:12px;color:#5A6080')}>Optional. You Can Add or Remove Days Anytime.</div>
    </div>
    ${n.showStart && html`
    <div style=${S('display:flex;flex-direction:column;gap:8px')}>
      <label for="nt-start" style=${S('font-weight:800;font-size:15px')}>First Day</label>
      <input id="nt-start" type="date" value=${n.start} onChange=${n.onStart} style=${inp} />
    </div>`}
    <button onClick=${n.create} style=${S(`flex:none;margin-top:4px;height:50px;border-radius:999px;border:0;background:${n.btnBg};color:#fff;font-weight:900;font-stretch:100%;font-style:italic;font-size:19px;cursor:pointer;box-shadow:0 8px 22px rgba(16,24,63,.2),inset 0 1px 0 rgba(255,255,255,.4)`)}>${n.btn}</button>`, 'Cancel', 1080);
}

// ---- Friends: a drawer from your profile photo (activity and friends), a friend's profile, adding friends, what friends see ----
const PEOPLE_I = 'M16 19c0-2.5-2.2-4.5-5-4.5S6 16.5 6 19 M11 12a3.2 3.2 0 1 0 0-6.4a3.2 3.2 0 0 0 0 6.4 M17 12.5a2.7 2.7 0 1 0-1-5.2 M18.5 18.5c0-1.8-1-3.3-2.5-4';
const ADDP_I = 'M15 19c0-2.8-2.7-5-6-5s-6 2.2-6 5 M9 11a3.5 3.5 0 1 0 0-7a3.5 3.5 0 0 0 0 7 M19 8v6M16 11h6';
const EYE_I = 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z M12 15a3 3 0 1 0 0-6a3 3 0 0 0 0 6';
const LOCK_I = 'M6 11h12v9H6z M8.5 11V8a3.5 3.5 0 0 1 7 0v3';
const frH = (bold, light, px) => html`<h2 style=${S(`margin:0;font-size:${px || 30}px;line-height:1;letter-spacing:-1px;font-weight:900;font-style:italic;color:#10183F`)}>${bold} <span style=${S('font-weight:200;font-style:normal')}>${light}</span></h2>`;
const frMono = t => html`<div style=${S(`${MONO};font-size:10px;font-weight:700;letter-spacing:1.1px;color:#4A5275`)}>${t}</div>`;
const frRound = (d, label, onClick, bg, fg, px) => html`<button onClick=${onClick} aria-label=${label} style=${S(`position:relative;width:${px || 42}px;height:${px || 42}px;flex:none;border-radius:50%;border:0;background:${bg || 'rgba(16,24,63,.07)'};color:${fg || '#10183F'};display:flex;align-items:center;justify-content:center;cursor:pointer`)}>${Ico(d, 19)}</button>`;
const frSw = on => html`<span aria-hidden="true" style=${S(`width:50px;height:30px;flex:none;border-radius:999px;padding:3px;box-sizing:border-box;background:${on ? '#1F9D6B' : 'rgba(16,24,63,.16)'};display:flex;justify-content:${on ? 'flex-end' : 'flex-start'}`)}><span style=${S('width:24px;height:24px;border-radius:50%;background:#FFFFFF;box-shadow:0 2px 5px rgba(16,24,63,.25)')}></span></span>`;
const frThumb = (x, px) => html`<span style=${S(`position:relative;overflow:hidden;width:${px}px;height:${px}px;flex:none;border-radius:12px;background:${tintOf(x.col)};color:${inkOf(x.col)};display:flex;align-items:center;justify-content:center`)}>${CatIcon(x.emoji, Math.round(px * .42), 'currentColor')}${Photo(x.img)}</span>`;
// Verdicts are level die-cut stickers in Title Case, each with its own symbol so they read without colour.
const VERDICT = { loved: ['Loved It', '#E5402B'], fine: ['It Was Fine', '#B98500'], skip: ['Skip It', '#E5402B'] };
const vSym = (k, px) => k === 'loved' ? html`<svg width=${px} height=${px} viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2z" fill="#E5402B"/></svg>`
  : k === 'fine' ? html`<svg width=${px} height=${px} viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#FFC425"/><circle cx="8.6" cy="10" r="1.4" fill="#10183F"/><circle cx="15.4" cy="10" r="1.4" fill="#10183F"/><path d="M8 15.5h8" stroke="#10183F" stroke-width="1.8" stroke-linecap="round"/></svg>`
  : html`<svg width=${px} height=${px} viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="#E5402B" stroke-width="3.2" stroke-linecap="round"/></svg>`;
const Verdict = (k, small) => VERDICT[k] ? html`<span style=${S(`display:inline-flex;align-items:center;gap:${small ? 4 : 5}px;height:${small ? 22 : 26}px;padding:0 ${small ? 8 : 10}px 0 ${small ? 6 : 7}px;border-radius:999px;background:#FFFFFF;border:1.5px solid rgba(16,24,63,.14);box-shadow:0 1px 2px rgba(16,24,63,.12);color:#10183F;font-size:${small ? 10 : 11}px;font-weight:800;white-space:nowrap`)}>${vSym(k, small ? 11 : 13)}${VERDICT[k][0]}</span>` : '';
// A circle's badge looks like a subway line bullet: its letter on its colour.
const CircBul = (c, px) => html`<span aria-hidden="true" style=${S(`flex:none;width:${px}px;height:${px}px;border-radius:50%;background:${c.color};color:${c.fg};display:flex;align-items:center;justify-content:center;font-size:${Math.round(px * .5)}px;font-weight:800`)}>${c.letter || (c.name || 'C')[0].toUpperCase()}</span>`;
const frSaveBtn = x => x.mine
  ? html`<button onClick=${x.unsave} aria-label=${'Remove ' + x.name + ' from My Map'} style=${S(`display:inline-flex;align-items:center;gap:4px;height:28px;padding:0;border:0;background:none;font-family:inherit;cursor:pointer;font-size:12px;font-weight:800;color:${inkOf('#1F9D6B')}`)}>${Ico('M5 12l5 5 9-10', 13, 'currentColor', 2.8)}On Your Map</button>`
  : html`<button onClick=${x.save} style=${S(`height:28px;padding:0 11px;border-radius:999px;border:0;background:rgba(255,107,26,.16);color:${THEME.dark ? '#FF9A5C' : '#B8460A'};font-family:inherit;font-size:12px;font-weight:800;cursor:pointer;white-space:nowrap`)}>+ Save to My Map</button>`;

// The Friends panel, livelier: your own glass member card with an invite button, friends as story rings
// (a ring in their taste colors means they did something in the last 3 days), spots several friends saved,
// and activity as clear glass cards.
const fsRing = (f, px) => html`<span style=${S(`flex:none;width:${px + 8}px;height:${px + 8}px;border-radius:50%;padding:2.5px;box-sizing:border-box;background:${f.fresh && f.cols.length ? `conic-gradient(${f.cols.concat(f.cols[0]).join(',')})` : 'rgba(16,24,63,.14)'};display:flex`)}><span style=${S('flex:1;border-radius:50%;padding:2px;background:#FFF3DF;display:flex')}>${Avatar(f.src, f.initial, px, f.bg, '')}</span></span>`;
const fsHead = t => html`<div style=${S('font-size:13px;font-weight:800;color:#10183F')}>${t}</div>`;
function FriendsDrawer(v, docked) {
  const me = v.frMeCard || { counts: [] }, seg = (k, label) => html`<button role="tab" aria-selected=${v.frTab === k} onClick=${() => v.frSetTab(k)} style=${S(`height:40px;border:0;border-bottom:2px solid ${v.frTab === k ? '#1B3DB8' : 'transparent'};background:none;font-family:inherit;font-size:14px;cursor:pointer;${v.frTab === k ? 'font-weight:700;color:#10183F' : 'font-weight:600;color:#4A5275'}`)}>${label}</button>`;
  // Activity cards are clear liquid glass, like your card up top: a transit line in the spot's color runs behind each one.
  // Activity rows are plain white cards with a hairline, like every other row in Island Line.
  const card = (x, i) => html`<div key=${x.key} class="fp-row" style=${S(`animation-delay:${Math.min(i, 8) * 45}ms;border-radius:20px;background:#FFFFFF;border:1px solid rgba(16,24,63,.08);padding:12px;display:flex;flex-direction:column;gap:10px`)}>
    <div style=${S('display:flex;align-items:center;gap:9px')}><button onClick=${x.open} aria-label=${'Open ' + x.who.name + '’s Profile'} style=${S('flex:none;border:0;background:none;padding:0;cursor:pointer;display:flex')}>${Avatar(x.who.src, x.who.initial, 30, x.who.bg, '')}</button>
      <span style=${S('flex:1;min-width:0;font-size:13.5px;line-height:1.3;color:#10183F')}><b style=${S('font-weight:700')}>${x.who.name}</b> ${x.verb === 'added' ? 'Saved' : 'Went to'}</span><span style=${S(`${MONO};font-size:10.5px;color:#4A5275`)}>${x.when}</span></div>
    <button onClick=${x.openSpot} aria-label=${'Open ' + x.name} style=${S('display:flex;gap:11px;align-items:center;border:0;background:none;padding:0;margin:0;font-family:inherit;text-align:left;cursor:pointer;width:100%')}>${frThumb(x, 58)}<span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:3px')}><span style=${S('font-size:15px;font-weight:900;color:#10183F;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${x.name}</span><span style=${S('font-size:12px;font-weight:600;color:#4A5275;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${x.sub}</span>${x.dish && html`<span style=${S('font-size:12px;font-weight:700;color:#10183F')}>Get the ${x.dish.toLowerCase()}</span>`}</span>${Ico('M9 6l6 6-6 6', 16, '#8A8FA8', 2.4)}</button>
    <div style=${S('display:flex;align-items:center;justify-content:space-between;gap:8px')}>${x.verb !== 'added' && x.v ? Verdict(x.v, true) : html`<span></span>`}${x.verb !== 'added' && !x.mine ? html`<button onClick=${x.save} style=${S('height:28px;padding:0 12px;border-radius:999px;border:0;background:#1B3DB8;color:#FFFFFF;font-family:inherit;font-size:12px;font-weight:700;cursor:pointer;white-space:nowrap')}>Me Too</button>` : frSaveBtn(x)}</div></div>`;
  const trending = (v.frTrending || []).length > 0 && html`<div style=${S('display:flex;flex-direction:column;gap:10px')}>${fsHead('Saved by Your Friends')}
    <div class="noscroll" style=${S('display:flex;gap:10px;overflow-x:auto;margin:0 -18px;padding:0 18px 2px')}>${v.frTrending.map(x => html`<button key=${x.key} onClick=${x.open} style=${S('flex:none;width:150px;border-radius:18px;overflow:hidden;background:#FFFFFF;border:1px solid rgba(16,24,63,.08);padding:0;font-family:inherit;text-align:left;cursor:pointer;display:flex;flex-direction:column')}>
      <span style=${S(`position:relative;height:84px;background:${tintOf(x.col)};display:flex;align-items:center;justify-content:center;overflow:hidden`)}>${CatIcon(x.emoji, 26, x.col)}${Photo(x.img)}</span>
      <span style=${S('padding:9px 10px 10px;display:flex;flex-direction:column;gap:6px')}><span style=${S('font-size:13.5px;font-weight:900;color:#10183F;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${x.name}</span>
        <span style=${S('display:flex;align-items:center;gap:6px')}><span style=${S('display:flex')}>${x.who.slice(0, 3).map((w, j) => html`<span key=${w.id} style=${S(`margin-left:${j ? -7 : 0}px;border-radius:50%;box-shadow:0 0 0 2px #FFFFFF;display:flex`)}>${Avatar(w.src, w.initial, 20, w.bg, '')}</span>`)}</span><span style=${S('font-size:11.5px;font-weight:700;color:#4A5275')}>${x.who.length} Friends</span></span></span></button>`)}</div></div>`;
  const tl = g => g === 'TODAY' ? 'Today' : g === 'THIS WEEK' ? 'This Week' : 'Earlier';
  const panel = html`
    <aside aria-label="Your Friends" class=${docked ? '' : 'fr-anim'} onClick=${e => e.stopPropagation()} style=${S(docked ? `position:absolute;right:20px;top:20px;bottom:20px;width:300px;z-index:820;border-radius:32px;overflow:hidden;background:#F7F7F8;${GRID};border:1px solid rgba(16,24,63,.08);box-shadow:0 18px 44px rgba(16,24,63,.2);display:flex;flex-direction:column;--st:4px` : `position:absolute;left:0;top:0;bottom:0;width:min(88%,350px);border-radius:0 34px 34px 0;overflow:hidden;background:#F7F7F8;${GRID};box-shadow:16px 0 44px rgba(16,24,63,.22);display:flex;flex-direction:column;animation:frIn .28s cubic-bezier(.2,.9,.3,1)`)}>
      <div class="noscroll" style=${S('flex:1;min-height:0;overflow-y:auto;overflow-x:hidden')}>
      <div style=${S(`padding:${T(58)} 18px 0;display:flex;flex-direction:column;gap:16px`)}>
        <div style=${S('display:flex;align-items:center;justify-content:space-between;gap:10px')}><h2 style=${S('margin:0;font-size:30px;line-height:1;letter-spacing:-.03em;font-weight:700;color:#10183F')}>Friends</h2>
          <span style=${S('position:relative;display:flex')}>${frRound(ADDP_I, 'Add a Friend', v.frOpenAdd, '#1B3DB8', '#FFFFFF')}${v.frIncoming > 0 && html`<span aria-hidden="true" style=${S('position:absolute;right:-3px;top:-3px;min-width:18px;height:18px;padding:0 5px;box-sizing:border-box;border-radius:999px;background:#E8242C;color:#fff;border:2px solid #F7F7F8;font-size:10px;font-weight:900;display:flex;align-items:center;justify-content:center')}>${v.frIncoming}</span>`}</span></div>
        ${v.frSetup ? '' : html`
        <div style=${S('position:relative')}>
          <div style=${S('position:relative;border-radius:22px;padding:14px;display:flex;flex-direction:column;gap:12px;background:#FFFFFF;border:1px solid rgba(16,24,63,.08)')}>
            <div style=${S('display:flex;align-items:center;gap:10px')}>${Avatar(v.avatarSrc, v.avatarInitial, 40, '#1B3DB8', 'border:2px solid rgba(250,250,255,.9)')}<span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:1px')}><span style=${S('font-size:16px;font-weight:900;color:#10183F;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${me.name}</span><span style=${S('font-size:12px;font-weight:700;color:#4A5275')}>${me.handle || 'Your Card'}</span></span>
              <button onClick=${me.invite} style=${S('flex:none;height:34px;padding:0 13px;border-radius:999px;border:0;background:#1B3DB8;color:#FFFFFF;font-family:inherit;font-size:12.5px;font-weight:700;cursor:pointer;display:flex;align-items:center;gap:6px')}>${Ico('M4 12v7h16v-7 M12 3v13 M7 8l5-5 5 5', 13, '#FFFFFF', 2.4)}Invite</button></div>
            <div style=${S('display:flex;gap:16px')}>${me.counts.map(([n, l]) => html`<span key=${l} style=${S('display:flex;align-items:baseline;gap:5px;color:#10183F')}><span ref=${fpCount(n)} style=${S(`${MONO};font-size:16px;font-weight:700`)}>${n}</span><span style=${S('font-size:11.5px;font-weight:700;color:#4A5275')}>${l}</span></span>`)}</div></div></div>
        ${v.frIncoming > 0 && html`<button onClick=${v.frOpenAdd} style=${S('height:46px;border-radius:16px;border:1px solid rgba(232,36,44,.25);background:#FFFFFF;padding:0 14px;display:flex;align-items:center;gap:10px;color:#10183F;font-family:inherit;font-size:14px;font-weight:800;cursor:pointer;text-align:left')}><span style=${S('width:9px;height:9px;border-radius:50%;background:#E8242C')}></span><span style=${S('flex:1')}>${v.frIncoming === 1 ? '1 Friend Request' : v.frIncoming + ' Friend Requests'}</span>${Ico('M9 6l6 6-6 6', 16)}</button>`}
        <div class="noscroll" style=${S('display:flex;gap:12px;overflow-x:auto;margin:0 -18px;padding:2px 18px')}>
          <button onClick=${v.frOpenAdd} style=${S('flex:none;width:60px;display:flex;flex-direction:column;align-items:center;gap:5px;border:0;background:none;padding:0;color:#10183F;font-family:inherit;font-size:11.5px;font-weight:800;cursor:pointer')}><span style=${S('width:56px;height:56px;border-radius:50%;border:2px dashed rgba(16,24,63,.25);box-sizing:border-box;display:flex;align-items:center;justify-content:center')}>${Ico('M12 5v14M5 12h14', 20)}</span>Add</button>
          ${v.frPeople.map(f => html`<button key=${f.id} onClick=${f.open} style=${S('flex:none;width:60px;display:flex;flex-direction:column;align-items:center;gap:4px;border:0;background:none;padding:0;color:#10183F;font-family:inherit;font-size:11.5px;font-weight:800;cursor:pointer')}>${fsRing(f, 48)}<span style=${S('max-width:60px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap')}>${f.name}</span></button>`)}
        </div>
        ${v.frCount > 0 && html`<div style=${S('display:flex;flex-direction:column;gap:8px')}>${fsHead('Circles')}
          ${v.frCircSetup ? html`<div style=${S('font-size:12.5px;line-height:1.4;font-weight:600;color:#4A5275')}>Circles Need One Setup Step: Run supabase/circles.sql Once.</div>` : html`
          <div class="noscroll" style=${S('display:flex;gap:8px;overflow-x:auto;margin:0 -18px;padding:0 18px 2px')}>
            ${v.frCircles.map(c => html`<button key=${c.id} onClick=${c.open} style=${S('flex:none;height:40px;padding:0 13px 0 6px;border-radius:999px;border:1px solid rgba(16,24,63,.1);background:#FFFFFF;display:flex;align-items:center;gap:8px;color:#10183F;font-family:inherit;font-size:13.5px;font-weight:700;cursor:pointer;white-space:nowrap')}>${CircBul(c, 28)}${c.name}<span style=${S('font-size:12px;font-weight:600;color:#4A5275')}>${c.people.length}</span></button>`)}
            <button onClick=${v.frNewCircle} style=${S('flex:none;height:40px;padding:0 14px;border-radius:999px;border:1.5px dashed rgba(16,24,63,.22);background:transparent;display:flex;align-items:center;gap:6px;color:#1B3DB8;font-family:inherit;font-size:13.5px;font-weight:700;cursor:pointer;white-space:nowrap')}>${Ico('M12 5v14M5 12h14', 15, 'currentColor', 2.4)}New Circle</button>
          </div>`}</div>`}
        <div role="tablist" aria-label="Show" style=${S('display:grid;grid-template-columns:1fr 1fr;border-bottom:1px solid rgba(16,24,63,.1)')}>${seg('feed', 'Activity')}${seg('people', 'Friends · ' + v.frCount)}</div>`}
      </div>
      <div style=${S('padding:16px 18px 18px;display:flex;flex-direction:column;gap:16px')}>
        ${v.frSetup ? Msg('One Setup Step', 'Friends Need Their Tables in Supabase.\nRun supabase/friends.sql Once, Then Reopen This.')
          : !v.frCount ? html`<div style=${S('border-radius:22px;background:#FFFFFF;border:1px solid rgba(16,24,63,.08);padding:18px;display:flex;flex-direction:column;gap:12px')}>
            <div style=${S('display:flex')}>${['#FF6B1A', '#F45FA0', '#1F9D6B', '#1B3DB8'].map((c, i) => html`<span key=${c} style=${S(`margin-left:${i ? -10 : 0}px;width:36px;height:36px;border-radius:50%;background:${c};border:3px solid #FFFFFF`)}></span>`)}</div>
            <div style=${S('font-size:18px;line-height:1.2;font-weight:900;color:#10183F')}>Spotted In Is Better with Friends</div>
            <div style=${S('font-size:13.5px;line-height:1.45;font-weight:600;color:#4A5275')}>See Where They Go, Save Their Finds and Plan Lists Together.</div>
            <button onClick=${me.invite} style=${S('height:42px;border-radius:999px;border:0;background:#1B3DB8;color:#FFFFFF;font-family:inherit;font-size:14px;font-weight:700;cursor:pointer')}>Share Your Invite Link</button>
            <button onClick=${v.frOpenAdd} style=${S('height:42px;border-radius:999px;border:1px solid rgba(16,24,63,.14);background:#FFFFFF;color:#10183F;font-family:inherit;font-size:14px;font-weight:800;cursor:pointer')}>Find by Username</button></div>`
          : v.frTab === 'feed' ? html`${trending}${v.frFeedEmpty ? html`<div style=${S('font-size:14px;line-height:1.45;font-weight:600;color:#4A5275;padding:2px')}>${Lines(v.frFeedEmpty)}</div>`
            : v.frGroups.map(g => html`<div key=${g.label} style=${S('display:flex;flex-direction:column;gap:10px')}>${fsHead(tl(g.label))}${g.items.filter(x => !x.badge).map(card)}</div>`)}`
          : html`<div style=${S('display:flex;flex-direction:column;gap:8px')}>
            ${v.frPeople.map((f, i) => html`<button key=${f.id} class="fp-row" onClick=${f.open} style=${S(`animation-delay:${Math.min(i, 8) * 45}ms;border-radius:20px;background:#FFFFFF;border:1px solid rgba(16,24,63,.08);padding:10px 12px;display:flex;align-items:center;gap:12px;color:#10183F;font-family:inherit;cursor:pointer;text-align:left`)}>${fsRing(f, 40)}
              <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:4px')}><span style=${S('font-size:15px;font-weight:900')}>${f.name}</span><span style=${S('font-size:12px;font-weight:600;color:#4A5275;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${f.last ? 'Active ' + f.last : f.sub}</span>
                ${(f.cols.length > 0 || f.common > 0) && html`<span style=${S('display:flex;align-items:center;gap:8px')}>${f.cols.length > 0 && html`<span style=${S('display:flex;gap:2px')}>${f.cols.map((c, j) => html`<span key=${j} style=${S(`width:14px;height:4px;border-radius:2px;background:${c}`)}></span>`)}</span>`}${f.common > 0 && html`<span style=${S('font-size:11px;font-weight:800;color:#1F9D6B')}>${f.common} in Common</span>`}</span>`}</span>${Ico('M9 6l6 6-6 6', 16)}</button>`)}
            <button onClick=${v.frOpenAdd} style=${S('height:46px;border-radius:18px;border:2px dashed rgba(16,24,63,.2);background:transparent;color:#10183F;font-family:inherit;font-size:14px;font-weight:800;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:6px')}>${Ico('M12 5v14M5 12h14', 16)}Add a Friend</button></div>`}
      </div></div>
      <div style=${S(`flex:none;padding:10px 18px ${B(18)};border-top:1px solid rgba(16,24,63,.08);display:flex;flex-direction:column;gap:4px;background:#FFFFFF`)}>
        ${!v.frSetup && html`<button onClick=${v.frOpenSee} style=${S('height:44px;border:0;background:none;padding:0;display:flex;align-items:center;gap:10px;color:#1B3DB8;font-family:inherit;cursor:pointer;text-align:left')}>${Ico(EYE_I, 18)}<span style=${S('flex:1;display:flex;flex-direction:column')}><span style=${S('font-size:14px;font-weight:800')}>What My Friends See</span><span style=${S('font-size:12px;font-weight:600;color:#4A5275')}>${v.frSeeLabel}</span></span>${Ico('M9 6l6 6-6 6', 16)}</button>`}
        <button onClick=${v.frOpenAcct} style=${S('height:48px;border:0;background:none;padding:0;display:flex;align-items:center;gap:10px;color:#10183F;font-family:inherit;cursor:pointer;text-align:left')}>${Avatar(v.avatarSrc, v.avatarInitial, 32, '#1B3DB8')}<span style=${S('flex:1;font-size:14px;font-weight:800')}>Your Account</span>${Ico('M9 6l6 6-6 6', 16)}</button>
      </div>
    </aside>`;
  if (docked) return panel;
  return html`<div ref=${dragLeft(v.frClose)} onClick=${v.frClose} class="fr-anim" style=${S('position:absolute;inset:0;z-index:1040;background:rgba(16,24,63,.18);animation:frFade .2s ease')}>${panel}</div>`;
}
const LQ_DARK = 'background:linear-gradient(160deg,rgba(30,39,87,.74),rgba(14,20,51,.66));-webkit-backdrop-filter:blur(28px) saturate(170%);backdrop-filter:blur(28px) saturate(170%);border:1px solid rgba(255,255,255,.16);box-shadow:inset 0 1px 0 rgba(255,255,255,.22),0 14px 34px rgba(0,0,0,.3)';
const FP_DIM = 'rgba(255,255,255,.6)';
const fpMono = (t, c, px) => html`<span style=${S(`${MONO};font-size:${px || 10}px;font-weight:700;letter-spacing:1.3px;color:${c || FP_DIM}`)}>${t}</span>`;
// Counts tick up from 00 the first time they show (and again when the number changes).
const fpCount = n => el => {
  if (!el || el._n === n) return; el._n = n; const to = +n || 0, pad = v => String(v).padStart(2, '0');
  if (!to || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) { el.textContent = pad(to); return; }
  const t0 = performance.now(), dur = 650; cancelAnimationFrame(el._raf);
  const step = t => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.textContent = pad(Math.round(to * e)); if (k < 1) el._raf = requestAnimationFrame(step); };
  el.textContent = '00'; el._raf = requestAnimationFrame(step);
};

// A friend's spot, opened from their profile: the photo, what it is, where it is and what to get, like a card in
// Explore, in the same navy glass. Save puts it on your map; if it's already there, View On My Map opens yours.
function FriendSpotSheet(p, x) {
  // Laid out like your own spot's card (PlaceCard): photo, category and source, name, hours and phone, the navy
  // travel/price bar, nearest station, what to get, round buttons and one blue Get There. Whose spot it is sits
  // in a row with their photo.
  const bubble = (go, label, d, tint, on) => html`
    <button onClick=${go} aria-label=${label} style=${S('flex:1;min-width:0;border:0;background:none;padding:0;display:flex;flex-direction:column;align-items:center;gap:5px;cursor:pointer;color:#10183F')}>
      <span style=${S(`width:50px;height:50px;border-radius:50%;border:0;${on ? `background:${tint[2]};color:#FFFFFF;box-shadow:0 4px 10px rgba(16,24,63,.2)` : tint ? `background:${tint[0]};color:${tint[1]}` : 'background:rgba(16,24,63,.06);color:#10183F'};display:flex;align-items:center;justify-content:center`)}>${Ico(d, 21, 'currentColor', 2.4)}</span>
      <span style=${S('max-width:100%;font-size:11px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${label}</span>
    </button>`;
  const who = x.been ? p.name + ' Has Been Here' : p.name + ' Wants to Go', when = x.added ? (/^\d+[mh]$/.test(x.added) ? 'Added ' + x.added + ' Ago' : 'Added ' + x.added) : '';
  return html`
  <div onClick=${x.close} style=${S('position:absolute;inset:0;z-index:2;background:rgba(5,9,30,.35);animation:frFade .2s ease')}>
    <section ref=${dragDown(x.close)} role="dialog" aria-modal="true" aria-label=${x.name} class="noscroll" onClick=${e => e.stopPropagation()} style=${S(`position:absolute;left:8px;right:8px;bottom:${B(16)};${GL2};border-radius:42px;padding:12px 18px 18px;display:flex;flex-direction:column;gap:15px;max-height:calc(100% - var(--st) - 82px);overflow-y:auto;color:#10183F;animation:sheetUp .42s cubic-bezier(.2,.9,.25,1) backwards`)}>
      ${Grab()}
      ${x.img && html`
      <div style=${S(`position:relative;flex:none;height:170px;border-radius:26px;overflow:hidden;background:${x.col};box-shadow:0 10px 26px rgba(16,24,63,.16)`)}>
        <span aria-hidden="true" style=${S('position:absolute;inset:0;display:flex;align-items:center;justify-content:center;opacity:.5')}>${CatIcon(x.emoji, 44, x.catFg)}</span>
        ${Photo(x.img, x.name)}
        <span style=${S('position:absolute;left:12px;bottom:10px;font-size:10.5px;font-weight:700;color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.5)')}>Photo from Google Maps</span>
      </div>`}
      <div style=${S('display:flex;flex-direction:column;gap:10px')}>
        <div style=${S('display:flex;align-items:center;gap:8px;min-width:0')}>
          <span style=${S(`flex:none;display:inline-flex;align-items:center;height:26px;padding:0 11px;border-radius:999px;background:${x.col};color:${x.catFg};font-size:12px;font-weight:800`)}>${x.catName}</span>
          <span style=${S('flex:1;min-width:0;font-size:12px;font-weight:700;color:#4A5275;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${[x.area, x.srcBadge].filter(Boolean).join(' · ')}</span>
          <button onClick=${x.close} aria-label=${'Close ' + x.name} style=${S('flex:none;width:32px;height:32px;border-radius:50%;border:1px solid rgba(255,255,255,.95);background:rgba(255,255,255,.6);color:#10183F;font-weight:800;font-size:14px;cursor:pointer')}>${XI()}</button>
        </div>
        <h1 style=${S('margin:0;font-size:32px;line-height:1.08;font-weight:700;letter-spacing:-.03em;text-wrap:balance;overflow-wrap:anywhere')}>${x.name}</h1>
        ${x.hours && html`<div style=${S(`display:flex;align-items:center;gap:7px;font-size:13.5px;font-weight:800;color:${x.hoursCol}`)}><span style=${S(`width:8px;height:8px;border-radius:50%;background:${x.hoursCol};box-shadow:0 0 0 3px ${x.hoursCol}33`)}></span>${x.hours}</div>`}
        ${x.phone && html`<a href=${x.tel || null} aria-label=${'Call ' + x.name + ': ' + x.phone} style=${S('align-self:flex-start;display:inline-flex;align-items:center;gap:7px;font-size:13.5px;font-weight:700;color:#1B3DB8;text-decoration:none')}>${Ico(PHONE_D, 15, '#1B3DB8', 2.2)}${x.phone}</a>`}
        ${x.address && html`<button onClick=${x.dirs} aria-label=${'Open ' + x.address + ' in Maps'} style=${S('align-self:flex-start;display:inline-flex;align-items:flex-start;gap:7px;border:0;background:none;padding:0;font-family:inherit;text-align:left;cursor:pointer;font-size:13.5px;font-weight:600;line-height:1.35;color:#4A5275')}>${Ico('M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z M12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5', 15, '#4A5275', 2.2)}${x.address}</button>`}
      </div>
      <div style=${S('display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:18px;border:1px solid rgba(16,24,63,.1);background:#FFFFFF')}>
        ${Avatar(p.src, p.initial, 30, p.bg, '')}
        <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:1px')}><span style=${S('font-size:14px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${who}</span>${when && html`<span style=${S('font-size:12px;font-weight:600;color:#4A5275')}>${when}</span>`}</span>
        ${x.v ? Verdict(x.v, true) : ''}
      </div>
      ${quickBar(x, { openRoute: x.getThere })}
      ${x.station && html`
      <button onClick=${x.getThere} aria-label=${'Nearest Station: ' + x.station.name + ', ' + x.station.walk + ' Walk'} style=${S('align-self:flex-start;max-width:100%;display:inline-flex;align-items:center;gap:8px;height:34px;padding:0 12px 0 7px;border-radius:999px;border:0;background:rgba(16,24,63,.06);color:#10183F;text-align:left;cursor:pointer;font-family:inherit')}>
        <span style=${S('display:flex;gap:2px;flex:none')}>${x.station.routes.slice(0, 3).map(Bul)}</span>
        <span style=${S('min-width:0;font-size:13px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${x.station.name}<span style=${S('font-weight:600;color:#4A5275')}> · ${x.station.walk} Walk</span></span>
        <span style=${S('flex:none;color:#4A5275')}>${Ico('M9 6l6 6-6 6', 14, 'currentColor', 2.4)}</span>
      </button>`}
      ${x.note && Note(x.note, 'padding:2px 2px 0;font-size:14px;line-height:1.45;font-weight:500;color:#3C4466')}
      ${x.order.length > 0 && html`
      <div style=${S('display:flex;flex-direction:column;gap:8px;padding:0 2px')}>
        <span style=${S('font-size:13px;font-weight:600;color:#4A5275')}>What to Get</span>
        <div style=${S('display:flex;flex-wrap:wrap;gap:6px')}>
          ${x.order.map((d, i) => html`<span key=${i} style=${S('display:inline-flex;align-items:center;gap:6px;min-height:32px;padding:5px 13px;border-radius:999px;background:rgba(255,196,37,.3);border:1px solid rgba(229,64,43,.18);color:#10183F;font-size:13.5px;font-weight:800;line-height:1.2')}>${i === 0 ? Ico(STAR, 14, '#E5402B', 2) : ''}${d}</span>`)}
        </div>
      </div>`}
      <div style=${S('display:flex;gap:4px')}>
        ${x.source && bubble(x.source.open, x.source.label, ARROW_NE)}
        ${x.mine ? bubble(x.viewMine || (() => {}), 'On Your Map', 'M5 12l5 5 9-10', ['rgba(31,157,107,.14)', '#1F9D6B', '#1F9D6B'], true)
          : bubble(x.save, 'Save', 'M12 5v14M5 12h14', ['rgba(27,61,184,.12)', '#1B3DB8', '#1B3DB8'])}
        ${bubble(x.dirs, 'Maps', 'M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z M12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5')}
      </div>
      <button class="lg" onClick=${x.getThere} style=${S('flex:none;height:54px;border-radius:999px;border:0;background:#1B3DB8;color:#FFFFFF;display:flex;align-items:center;justify-content:center;gap:8px;font-family:inherit;font-size:16.5px;font-weight:600;cursor:pointer;box-shadow:0 10px 24px rgba(27,61,184,.3)')}>Get There${Ico('M5 12h14M13 6l6 6-6 6', 19, 'currentColor', 2.4)}</button>
      ${x.revShow && Reviews(x)}
    </section>
  </div>`;
}

// ---- A friend's profile. Drawn in light colors, so S() flips them for dark mode. ----
const FPL_BG = 'position:absolute;inset:0;z-index:1045;background:#FFF3DF;display:flex;flex-direction:column;animation:fpUp .3s cubic-bezier(.2,.9,.3,1)';
const fplSave = x => x.mine
  ? html`<button onClick=${e => { e.stopPropagation(); x.unsave(e); }} aria-label=${'Remove ' + x.name + ' from My Map'} style=${S(`flex:none;display:inline-flex;align-items:center;gap:4px;height:30px;padding:0;border:0;background:none;font-family:inherit;cursor:pointer;font-size:12.5px;font-weight:800;color:${inkOf('#1F9D6B')};animation:fpPop .3s cubic-bezier(.3,1.6,.5,1)`)}>${Ico('M5 12l5 5 9-10', 14, 'currentColor', 2.8)}On Map</button>`
  : html`<button class="lg" onClick=${e => { e.stopPropagation(); x.save(e); }} aria-label=${'Save ' + x.name + ' to My Map'} style=${S('flex:none;height:30px;padding:0 12px;border-radius:999px;border:0;background:#FF6B1A;color:#FFFFFF;font-family:inherit;font-size:12.5px;font-weight:800;cursor:pointer;display:inline-flex;align-items:center;gap:4px;white-space:nowrap')}>${Ico('M12 5v14M5 12h14', 12, '#FFFFFF', 3)}Save</button>`;
const fplThumb = (x, px, r) => html`<span style=${S(`position:relative;overflow:hidden;flex:none;width:${px}px;height:${px}px;border-radius:${r || 14}px;background:${x.col};color:#FFFFFF;display:flex;align-items:center;justify-content:center`)}>${CatIcon(x.emoji, Math.round(px * .42), '#FFFFFF')}${Photo(x.img)}</span>`;
const fplRow = (p, x, i) => html`<div key=${x.key} class="fp-row" role="button" tabindex="0" aria-label=${'Open ' + x.name} onClick=${() => p.toggleSpot(x.key)} onKeyDown=${e => { if (e.key === 'Enter') p.toggleSpot(x.key); }} style=${S(`min-height:64px;padding:8px 12px;display:flex;align-items:center;gap:12px;cursor:pointer;animation-delay:${Math.min(i, 12) * 35}ms;${i ? 'border-top:1px solid rgba(16,24,63,.07)' : ''}`)}>
  ${fplThumb(x, 46)}
  <div style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:3px')}><span style=${S('font-size:15px;font-weight:800;color:#10183F;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${x.name}</span><span style=${S('font-size:12.5px;font-weight:600;color:#4A5275;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${x.sub}</span></div>
  ${fplSave(x)}</div>`;
const fplCard = (kids, extra) => html`<div style=${S(`background:#FFFFFF;border:1px solid rgba(16,24,63,.08);border-radius:22px;overflow:hidden;${extra || ''}`)}>${kids}</div>`;
const fplCommon = (v, p) => p.common.length > 0 && html`<div style=${S('display:flex;flex-direction:column;gap:8px')}>
  <div style=${S('display:flex;align-items:center;gap:8px;padding:0 4px')}><span style=${S('display:flex')}>${Avatar(p.src, p.initial, 24, p.bg, 'border:2px solid #FFF3DF')}<span style=${S('margin-left:-8px;display:flex')}>${Avatar(v.avatarSrc, v.avatarInitial, 24, '#FF6B1A', 'border:2px solid #FFF3DF')}</span></span><span style=${S('font-size:14px;font-weight:800;color:#10183F')}>You Both Saved ${p.common.length}</span></div>
  <div class="noscroll" style=${S('display:flex;gap:8px;overflow-x:auto;margin:0 -16px;padding:0 16px 2px')}>${p.common.map(x => html`<button key=${x.key} onClick=${() => p.toggleSpot(x.key)} style=${S('flex:none;display:flex;align-items:center;gap:8px;height:44px;padding:0 14px 0 5px;border-radius:999px;border:1px solid rgba(16,24,63,.08);background:#FFFFFF;font-family:inherit;cursor:pointer;color:#10183F')}>${fplThumb(x, 34, 17)}<span style=${S('font-size:13.5px;font-weight:800;white-space:nowrap')}>${x.name}</span></button>`)}</div></div>`;
const fplBody = (p, listCard, spotGrid) => html`<div key=${p.tab + '|' + p.cat} style=${S('display:flex;flex-direction:column;gap:10px')}>
  ${p.empty ? fplCard(html`<div style=${S('padding:18px;font-size:14px;font-weight:600;color:#4A5275')}>${p.empty}</div>`)
    : p.tab === 'lists' ? p.lists.map((l, i) => listCard(l, i)) : spotGrid ? spotGrid(p.spots) : fplCard(p.spots.map((x, i) => fplRow(p, x, i)))}</div>`;
const fplFoot = p => html`
  <div style=${S('display:flex;align-items:center;gap:8px;padding:4px;color:#4A5275;font-size:12.5px;font-weight:600')}>${Ico(LOCK_I, 14)}${p.name} Chose What You See Here.</div>
  <button onClick=${p.confirm ? p.remove : p.askRemove} style=${S(`height:44px;flex:none;border-radius:14px;border:${p.confirm ? '0' : '1px solid rgba(232,36,44,.3)'};background:${p.confirm ? '#E8242C' : 'transparent'};color:${p.confirm ? '#FFFFFF' : '#E8242C'};font-family:inherit;font-size:14px;font-weight:800;cursor:pointer`)}>${p.confirm ? 'Tap Again to Remove ' + p.name : 'Remove Friend'}</button>
  ${p.confirm && html`<button onClick=${p.cancelRemove} style=${S('height:38px;flex:none;border:0;background:transparent;color:#4A5275;font-family:inherit;font-size:13.5px;font-weight:800;cursor:pointer')}>Keep ${p.name}</button>`}`;

// The profile: a clear glass member card up top, sticker badges, what you both saved, and their spots as photo cards.
// Kept calm: color only where it means something (categories, list colors). The tabs float as glass while you scroll.
const FPJ_INK = 'background:linear-gradient(150deg,rgba(10,15,40,.5),rgba(10,15,40,.3));-webkit-backdrop-filter:blur(16px) saturate(170%);backdrop-filter:blur(16px) saturate(170%);border:1px solid rgba(250,250,255,.25);box-shadow:inset 0 1px 0 rgba(250,250,255,.25)';
const fpjMono = t => html`<span style=${S(`${MONO};font-size:10.5px;font-weight:700;letter-spacing:1.4px;color:#4A5275`)}>${t}</span>`;
// Badges as die-cut stickers, each a different everyday object (ticket, woven label, plate, name tag, receipt,
// key fob...). Shared rules keep them one family: a white die-cut edge, muted print colors, condensed Archivo
// caps with the badge's key word heavy and big, and small mono for the filler words.
// Text: s size, w weight, f fill, m mono, n normal width (not condensed), r rotate, L max width, st/sw outline, a anchor, ff font family (the inspo's font, loaded in index.html).
const fT = (x, y, t, o) => { o = o || {}; const L = o.L && t.length * (o.s || 12) * (o.m ? .62 : o.n || o.ff ? .66 : .5) > o.L ? o.L : null;
  return html`<text x=${x} y=${y} text-anchor=${o.a || 'middle'} dominant-baseline="middle" font-size=${o.s || 12} font-weight=${o.w || 800} fill=${o.f || '#10183F'} transform=${o.r ? `rotate(${o.r} ${x} ${y})` : null} textLength=${L} lengthAdjust=${L ? 'spacingAndGlyphs' : null} stroke=${o.st || null} stroke-width=${o.sw || null} paint-order="stroke" style=${{ fontFamily: o.ff ? `'${o.ff}', 'Archivo', sans-serif` : o.m ? 'var(--mono)' : "'Archivo', sans-serif", fontStretch: o.m || o.n || o.ff ? '100%' : '68%', letterSpacing: o.ls || (o.m ? '.12em' : '0') }}>${t}</text>`; };
const fCut = (d, fill, line, lw) => html`<path d=${d} fill="#FFFFFF" stroke="#FFFFFF" stroke-width="7" stroke-linejoin="round"/><path d=${d} fill=${fill} stroke=${line || 'none'} stroke-width=${lw || 1.5} stroke-linejoin="round"/>`;
const FB = {
  // Kotis's own Touched Grass ticket art, used as is, with a white die-cut edge drawn around it.
  first: () => html`<defs><filter id="fbFirstCut" x="-6%" y="-10%" width="112%" height="120%"><feMorphology in="SourceAlpha" operator="dilate" radius="3" result="d"/><feFlood flood-color="#FFFFFF"/><feComposite in2="d" operator="in" result="edge"/><feMerge><feMergeNode in="edge"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
    <image href="/img/badges/touched-grass.webp" x="3" y="14" width="114" height="62.4" preserveAspectRatio="xMidYMid meet" filter="url(#fbFirstCut)"/>`,
  locked: () => html`<g transform="rotate(-5 60 45)">${fCut('M10 22 H110 V68 H10Z', '#EDECE8')}${Array.from({ length: 23 }).map((_, i) => html`<path key=${i} d=${`M10 ${23 + i * 2} H110`} stroke="#BDBAB3" stroke-opacity=".35" stroke-width=".6"/>`)}
    ${fT(17, 33, 'BUILT', { a: 'start', ff: 'Shantell Sans', s: 12, w: 700, f: '#1A1A1A' })}${fT(17, 47, 'DIFFERENT.', { a: 'start', ff: 'Shantell Sans', s: 15, w: 800, f: '#1A1A1A', L: 86 })}${fT(17, 60, 'MADE WITH FOCUS', { a: 'start', ff: 'Shantell Sans', s: 5.6, w: 700, f: '#1A1A1A' })}</g>`,
  // Kotis's own Side Quests plate art, used as is, with a white die-cut edge drawn around it.
  hood: () => html`<defs><filter id="fbHoodCut" x="-6%" y="-8%" width="112%" height="116%"><feMorphology in="SourceAlpha" operator="dilate" radius="3.5" result="d"/><feFlood flood-color="#FFFFFF"/><feComposite in2="d" operator="in" result="edge"/><feMerge><feMergeNode in="edge"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
    <image href="/img/badges/side-quests.webp" x="4" y="9" width="112" height="72" preserveAspectRatio="xMidYMid meet" filter="url(#fbHoodCut)"/>`,
  // Kotis's own name tag art, used as is.
  plan: () => html`<defs><clipPath id="fbPlanClip"><rect x="4" y="7.75" width="112" height="74.5" rx="4.5"/></clipPath></defs><rect x="4" y="7.75" width="112" height="74.5" rx="4.5" fill="#FFFFFF" stroke="#FFFFFF" stroke-width="7"/>
    <image href="/img/badges/group-chat-planner.webp" x="4" y="7.75" width="112" height="74.5" preserveAspectRatio="xMidYMid slice" clip-path="url(#fbPlanClip)"/>`,
  // Kotis's own That Girl sticker art, used as is (it has its own white die-cut edge).
  main: () => html`<image href="/img/badges/that-girl.webp" x="4" y="5" width="112" height="80" preserveAspectRatio="xMidYMid meet"/>`,
  hungry: () => html`<defs><filter id="fbHungryCut" x="-6%" y="-12%" width="112%" height="124%"><feMorphology in="SourceAlpha" operator="dilate" radius="3" result="d"/><feFlood flood-color="#FFFFFF"/><feComposite in2="d" operator="in" result="edge"/><feMerge><feMergeNode in="edge"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
    <image href="/img/badges/hungry-girls.webp" x="4" y="15" width="112" height="60" preserveAspectRatio="xMidYMid meet" filter="url(#fbHungryCut)"/>`,
  bougie: () => html`<defs><filter id="fbBougieCut" x="-6%" y="-10%" width="112%" height="120%"><feMorphology in="SourceAlpha" operator="dilate" radius="3" result="d"/><feFlood flood-color="#FFFFFF"/><feComposite in2="d" operator="in" result="edge"/><feMerge><feMergeNode in="edge"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
    <image href="/img/badges/lowkey-bougie.webp" x="5" y="11" width="110" height="67.6" preserveAspectRatio="xMidYMid meet" filter="url(#fbBougieCut)"/>`,
  bean: () => html`<defs><filter id="fbBeanCut" x="-6%" y="-14%" width="112%" height="128%"><feMorphology in="SourceAlpha" operator="dilate" radius="3" result="d"/><feFlood flood-color="#FFFFFF"/><feComposite in2="d" operator="in" result="edge"/><feMerge><feMergeNode in="edge"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
    <image href="/img/badges/caffeineholic.webp" x="5" y="24.4" width="110" height="41.2" preserveAspectRatio="xMidYMid meet" filter="url(#fbBeanCut)" transform="rotate(-4 60 45)"/>`,
  matcha: () => html`<defs><filter id="fbMatchaCut" x="-6%" y="-8%" width="112%" height="116%"><feMorphology in="SourceAlpha" operator="dilate" radius="3" result="d"/><feFlood flood-color="#FFFFFF"/><feComposite in2="d" operator="in" result="edge"/><feMerge><feMergeNode in="edge"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
    <image href="/img/badges/addicted-to-matcha.webp" x="5" y="9" width="110" height="72.4" preserveAspectRatio="xMidYMid meet" filter="url(#fbMatchaCut)"/>`,
  budget: () => html`<defs><filter id="fbBudgetCut" x="-8%" y="-8%" width="116%" height="116%"><feMorphology in="SourceAlpha" operator="dilate" radius="3" result="d"/><feFlood flood-color="#FFFFFF"/><feComposite in2="d" operator="in" result="edge"/><feMerge><feMergeNode in="edge"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
    <image href="/img/badges/budget-baddie.webp" x="15.5" y="2.5" width="89" height="85" preserveAspectRatio="xMidYMid meet" filter="url(#fbBudgetCut)"/>`, };
// Print texture shared by every sticker: fine paper grain and a little worn ink, so they read like real paper,
// fabric and enamel rather than flat vectors. Filter ids are per badge so several can sit on one page.
const fbFx = k => html`<defs><filter id=${'fbx-' + k} x="-5%" y="-5%" width="110%" height="110%">
    <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed=${k.length * 7} result="n"/>
    <feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="3" seed=${k.length * 11} result="w"/>
    <feColorMatrix in="w" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -9 0 0 0 7.6" result="wear"/>
    <feComposite in="SourceGraphic" in2="wear" operator="in" result="worn"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 .1  0 0 0 0 .08  0 0 0 0 .05  .55 0 0 0 -.24" result="grain"/>
    <feComposite in="grain" in2="SourceAlpha" operator="in" result="g2"/>
    <feMerge><feMergeNode in="worn"/><feMergeNode in="g2"/></feMerge></filter></defs>`;
const fbPin = b => ['plan', 'main', 'hood', 'first', 'bougie', 'hungry', 'budget', 'matcha', 'bean'].includes(b.key) ? FB[b.key](b) : html`${fbFx(b.key)}<g filter=${'url(#fbx-' + b.key + ')'}>${(FB[b.key] || FB.locked)(b)}</g>`;
// A friend's earned badges, laid out like Your Badges on your own profile (3 across, sticker art, name and what earned it).
const fpjBadges = p => html`<div style=${S('display:flex;flex-direction:column;gap:12px')}>
  <div style=${S('display:flex;justify-content:space-between;align-items:baseline;padding:0 4px')}><span style=${S('font-size:17px;font-weight:700;color:#10183F')}>${p.name}’s Badges</span><span style=${S('font-size:12px;font-weight:600;color:#5A6285')}>${p.badges.length ? p.badges.length + ' Earned' : ''}</span></div>
  ${p.badges.length ? html`<div style=${S('display:grid;grid-template-columns:repeat(3,minmax(0,1fr));row-gap:14px;margin:-4px -6px 0')}>
    ${p.badges.map((b, i) => html`<div key=${b.key} class="fp-row" style=${S(`animation-delay:${i * 60}ms;display:flex;flex-direction:column;align-items:center;gap:4px;text-align:center`)}>
      <svg viewBox="0 0 120 90" width="104" height="78" role="img" aria-label=${b.label} style=${S('overflow:visible;filter:drop-shadow(0 4px 6px rgba(16,24,63,.18))')}>${fbPin(b)}</svg>
      <span style=${S('font-size:12px;font-weight:700;line-height:1.2;color:#10183F')}>${b.label}</span>
      <span style=${S('font-size:10.5px;font-weight:600;color:#5A6285')}>${b.sub}</span></div>`)}</div>`
  : html`<div style=${S('border-radius:20px;padding:14px 16px;background:#FFFFFF;border:1px solid rgba(16,24,63,.08);font-size:13.5px;font-weight:600;color:#4A5275')}>${p.name} Hasn’t Earned a Badge Yet.</div>`}</div>`;
// The friend profile header: a clear liquid glass member card over the squared-paper grid.
const fphChips = (p, pickMix, tot) => html`<div style=${S('display:flex;flex-wrap:wrap;gap:6px')}>${p.mix.map(m => { const on = p.cat === m.key; return html`<button key=${m.key} onClick=${() => pickMix(m.key)} aria-pressed=${on} style=${S(`height:30px;padding:0 11px;border-radius:999px;border:1px solid ${on ? m.col : 'rgba(16,24,63,.1)'};background:${on ? tintOf(m.col) : '#FFFFFF'};color:#10183F;font-family:inherit;font-size:12.5px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;gap:6px;opacity:${p.cat && !on ? .5 : 1}`)}><span style=${S(`width:8px;height:8px;border-radius:50%;background:${m.col}`)}></span>${m.name}</button>`; })}</div>`;
// The friend profile header: a Spotted Blue member pass (blue into navy, yellow accents) with their photo or initial,
// a big faded initial behind, name, handle, and the counts that switch the tabs below.
const shade = (c, f) => { const n = parseInt(String(c).slice(1, 7), 16) || 0, h = v => Math.round(v * f).toString(16).padStart(2, '0'); return '#' + h(n >> 16) + h((n >> 8) & 255) + h(n & 255); };
const fphStats = (p, fg, acc, sz) => html`<div style=${S('position:relative;display:flex;gap:18px')}>${p.counts.map(([n, l], i) => { const on = p.tab === ['saved', 'been', 'lists'][i]; return html`<button key=${l} onClick=${() => p.tabs[[1, 2, 0][i]].pick()} aria-pressed=${on} style=${S(`border:0;background:none;padding:0 0 4px;color:${fg};font-family:inherit;cursor:pointer;display:flex;align-items:baseline;gap:5px;border-bottom:2.5px solid ${on ? acc : 'transparent'}`)}><span ref=${fpCount(n)} style=${S(`font-size:${sz || 17}px;font-weight:800;font-variant-numeric:tabular-nums`)}>${n}</span><span style=${S('font-size:11.5px;font-weight:700;opacity:.8')}>${l === 'SPOTS' ? 'Spots' : l === 'LISTS' ? 'Lists' : 'Been'}</span></button>`; })}</div>`;
// Pass colors: each person picks one on their own profile and friends see it on theirs.
// A special edition shows in the picker only until `until`; anyone who picked it keeps it.
const PASSES = [
  { id: 'blue', name: 'Spotted Blue', bg: 'linear-gradient(150deg,#3D63FF 0%,#1B3DB8 45%,#10183F 100%)', fg: '#FFFFFF', acc: '#FFC425', av: '#FFC425', avFg: '#10183F', glow: 'rgba(27,61,184,.4)', dot: '#1B3DB8' },
  { id: 'ny27', name: 'New Year', special: 1, until: Date.UTC(2027, 1, 1, 5), big: '2027', kicker: 'New Year Edition', bg: 'radial-gradient(circle at 18% 22%,rgba(255,92,141,.7) 0,rgba(255,92,141,0) 30%),radial-gradient(circle at 80% 30%,rgba(245,196,81,.75) 0,rgba(245,196,81,0) 32%),radial-gradient(circle at 60% 95%,rgba(61,99,255,.75) 0,rgba(61,99,255,0) 40%),#0B1030', fg: '#FFFFFF', acc: '#F5C451', av: '#F5C451', avFg: '#0B1030', glow: 'rgba(11,16,48,.45)', dot: 'radial-gradient(circle at 30% 30%,#FF5C8D,rgba(255,92,141,0) 55%),radial-gradient(circle at 75% 35%,#F5C451,rgba(245,196,81,0) 55%),radial-gradient(circle at 55% 90%,#3D63FF,rgba(61,99,255,0) 60%),#0B1030', confetti: 1 },
  { id: 'sky', name: 'Sky', bg: 'linear-gradient(150deg,#BFE3FF 0%,#6FB8FF 50%,#2F7BE8 100%)', fg: '#10183F', acc: '#10183F', av: '#10183F', avFg: '#FFFFFF', glow: 'rgba(47,123,232,.35)', dot: '#6FB8FF' },
  { id: 'lilac', name: 'Lilac', bg: 'linear-gradient(150deg,#F1E4FF 0%,#CDB3FF 50%,#A98BF5 100%)', fg: '#10183F', acc: '#7A4FD6', av: '#7A4FD6', avFg: '#FFFFFF', glow: 'rgba(122,79,214,.3)', dot: '#CDB3FF' },
  { id: 'rose', name: 'Rose', bg: 'linear-gradient(150deg,#FFA3C2 0%,#FF5C8D 50%,#D63B6F 100%)', fg: '#FFFFFF', acc: '#FFFFFF', av: '#FFFFFF', avFg: '#D63B6F', glow: 'rgba(214,59,111,.35)', dot: '#FF5C8D' },
  { id: 'sunset', name: 'Sunset', bg: 'linear-gradient(150deg,#FFB35C 0%,#FF6B1A 42%,#E5407A 100%)', fg: '#FFFFFF', acc: '#10183F', av: '#10183F', avFg: '#FFC425', glow: 'rgba(229,64,122,.35)', dot: '#FF6B1A' },
  { id: 'peach', name: 'Peach', bg: 'linear-gradient(150deg,#FFE1CC 0%,#FFB38A 50%,#FF8A65 100%)', fg: '#10183F', acc: '#E5402B', av: '#10183F', avFg: '#FFE1CC', glow: 'rgba(255,138,101,.35)', dot: '#FFB38A' },
  { id: 'butter', name: 'Butter', bg: 'linear-gradient(150deg,#FFE680 0%,#FFC425 50%,#FF9F1A 100%)', fg: '#10183F', acc: '#E5402B', av: '#10183F', avFg: '#FFC425', glow: 'rgba(255,159,26,.35)', dot: '#FFC425' },
  { id: 'emerald', name: 'Emerald', bg: 'linear-gradient(150deg,#2ECC8F 0%,#0F8A5F 50%,#064D36 100%)', fg: '#FFFFFF', acc: '#FFFFFF', av: '#FFFFFF', avFg: '#0F8A5F', glow: 'rgba(15,138,95,.35)', dot: '#0F8A5F' },
  { id: 'aurora', name: 'Aurora', bg: 'linear-gradient(135deg,#3D63FF 0%,#7A4FD6 35%,#E5407A 70%,#FF9F1A 100%)', fg: '#FFFFFF', acc: '#FFFFFF', av: '#FFFFFF', avFg: '#7A4FD6', glow: 'rgba(122,79,214,.35)', dot: 'linear-gradient(135deg,#3D63FF,#E5407A,#FF9F1A)' },
  { id: 'glow', name: 'Night Glow', bg: 'radial-gradient(circle at 12% 18%,#FF6B1A 0,rgba(255,107,26,0) 46%),radial-gradient(circle at 92% 28%,#E5407A 0,rgba(229,64,122,0) 50%),radial-gradient(circle at 55% 110%,#3D63FF 0,rgba(61,99,255,0) 58%),#10183F', fg: '#FFFFFF', acc: '#FFC425', av: '#FFFFFF', avFg: '#10183F', glow: 'rgba(16,24,63,.4)', dot: 'radial-gradient(circle at 25% 25%,#FF6B1A,rgba(255,107,26,0) 60%),radial-gradient(circle at 80% 80%,#3D63FF,rgba(61,99,255,0) 60%),#10183F' },
];
const passOf = id => PASSES.find(x => x.id === id) || PASSES[0];
// Confetti stays in the top right, clear of the name and the stats.
const CONFETTI = [[58, 8, 20, '#F5C451', 0], [66, 22, 70, '#FF5C8D', 1], [74, 6, 130, '#FFFFFF', 0], [82, 18, 40, '#3D63FF', 1], [90, 9, 160, '#2ECC8F', 0], [62, 36, 100, '#FFFFFF', 1], [70, 46, 15, '#F5C451', 0], [78, 34, 150, '#FF5C8D', 0], [88, 42, 60, '#F5C451', 1], [94, 26, 110, '#FFFFFF', 0], [55, 52, 80, '#2ECC8F', 1], [84, 55, 30, '#FFFFFF', 0]];
const passCard = (P, o) => html`<div style=${S(`position:relative;aspect-ratio:1.586;max-height:${o.maxH || 240}px;border-radius:24px;overflow:hidden;box-sizing:border-box;padding:16px 18px;display:flex;flex-direction:column;justify-content:space-between;color:${P.fg};background:${P.bg};box-shadow:0 18px 36px ${P.glow},inset 0 1px 0 rgba(255,255,255,.35)`)}>
      <span aria-hidden="true" style=${S(`position:absolute;right:${P.big ? '-8px' : '-18px'};bottom:${P.big ? '-34px' : '-70px'};font-size:${P.big ? 150 : 240}px;line-height:1;font-weight:900;letter-spacing:${P.big ? '-6px' : '0'};color:${P.fg === '#FFFFFF' ? 'rgba(255,255,255,.13)' : 'rgba(16,24,63,.09)'};pointer-events:none`)}>${RAW(P.big || o.initial)}</span>
      ${P.confetti && CONFETTI.map(([x, y, r, c, round], k) => html`<i key=${k} aria-hidden="true" style=${S(`position:absolute;left:${x}%;top:${y}%;width:${round ? 7 : 4}px;height:${round ? 7 : 10}px;border-radius:${round ? '50%' : '1px'};background:${c};opacity:.85;transform:rotate(${r}deg);pointer-events:none`)}></i>`)}
      <span aria-hidden="true" style=${S('position:absolute;inset:0;pointer-events:none;background:linear-gradient(118deg,rgba(255,255,255,.3) 0%,rgba(255,255,255,0) 40%)')}></span>
      <div style=${S('position:relative;display:flex;align-items:center;gap:10px')}><span style=${S(`display:flex;border-radius:50%;color:${P.avFg}`)}>${Avatar(o.src, o.initial, 48, P.av, `color:${P.avFg};border:2.5px solid #FFFFFF;box-shadow:0 4px 12px rgba(0,0,0,.18)`)}</span><span style=${S('font-size:11px;font-weight:800;opacity:.85')}>Spotted In · ${P.kicker || o.kicker}</span></div>
      <div style=${S('position:relative;display:flex;flex-direction:column;gap:4px')}><h2 style=${S(`margin:0;font-size:30px;line-height:1;letter-spacing:-.8px;font-weight:900;color:${P.fg}`)}>${o.name}</h2>${o.line && html`<span style=${S(`font-size:12.5px;font-weight:700;color:${P.fg};opacity:.85`)}>${o.line}</span>`}</div>
      ${o.stats}
    </div>`;
const fphGlass = (p, pickMix, tot) => { const P = passOf(p.pass);
  return html`<div style=${S(`padding:${T(104)} 16px 4px`)}><div style=${S('max-width:528px;margin:0 auto;display:flex;flex-direction:column;gap:14px')}>
    ${passCard(P, { src: p.src, initial: p.initial, kicker: 'Friend', name: p.name, line: `${p.handle}${p.handle && p.since ? ' · ' : ''}${p.since ? 'Friends Since ' + p.since : ''}`, stats: fphStats(p, P.fg, P.acc) })}
    ${p.mix.length > 0 && fphChips(p, pickMix, tot)}</div></div>`; };
// Your profile: a preview of the pass friends see, and the colors to pick from.
const passPicker = (v, p) => { const P = passOf(v.passId), now = Date.now();
  const list = PASSES.filter(x => !x.until || x.until > now || x.id === v.passId);
  return html`<div style=${S('display:flex;flex-direction:column;gap:10px')}>
    <div style=${S('display:flex;justify-content:space-between;align-items:baseline;padding:0 4px')}><span style=${S('font-size:17px;font-weight:700;color:#10183F')}>Your Pass <span style=${S('font-size:12px;font-weight:500;color:#5A6285')}>· Friends See This</span></span><span style=${S('font-size:12px;font-weight:600;color:#5A6285')}>${P.name}</span></div>
    ${passCard(P, { src: v.avatarSrc, initial: v.avatarInitial || p.initial, kicker: 'Friend', name: p.name, line: p.handle, maxH: 220, stats: html`<div style=${S('position:relative;display:flex;gap:18px')}>${p.stats.slice(0, 3).map(([n, l]) => html`<span key=${l} style=${S('display:flex;align-items:baseline;gap:5px')}><b style=${S('font-size:17px;font-weight:800;font-variant-numeric:tabular-nums')}>${n}</b><span style=${S('font-size:11.5px;font-weight:700;opacity:.8')}>${l}</span></span>`)}</div>` })}
    <div role="radiogroup" aria-label="Pass Color" class="noscroll" style=${S('display:flex;gap:12px;overflow-x:auto;padding:6px 4px 4px;margin:0 -4px')}>
      ${list.map(x => { const on = x.id === P.id; return html`<button key=${x.id} role="radio" aria-checked=${on} aria-label=${x.name} onClick=${() => v.pickPass(x.id)} style=${S('flex:none;border:0;background:none;padding:0;font-family:inherit;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:5px;width:58px')}>
        <span style=${S(`position:relative;width:44px;height:44px;border-radius:50%;background:${x.dot};box-shadow:${on ? '0 0 0 2.5px #FFFFFF,0 0 0 5px #1B3DB8' : '0 2px 6px rgba(16,24,63,.18)'}`)}>${x.special && html`<span style=${S('position:absolute;top:-6px;right:-10px;background:#F5C451;color:#0B1030;font-size:9px;font-weight:800;padding:2px 5px;border-radius:8px')}>New</span>`}</span>
        <span style=${S(`font-size:10.5px;font-weight:${on ? 800 : 600};color:${on ? '#10183F' : '#5A6285'};text-align:center;line-height:1.15`)}>${x.name}</span></button>`; })}
    </div></div>`; };
const fphCardStats = (p, fg, acc) => html`<div style=${S('position:relative;display:flex;gap:18px')}>${p.counts.map(([n, l], i) => { const on = p.tab === ['saved', 'been', 'lists'][i]; return html`<button key=${l} onClick=${() => p.tabs[[1, 2, 0][i]].pick()} aria-pressed=${on} style=${S(`border:0;background:none;padding:0 0 4px;color:${fg};font-family:inherit;cursor:pointer;display:flex;align-items:baseline;gap:5px;border-bottom:2px solid ${on ? acc : 'transparent'}`)}><span ref=${fpCount(n)} style=${S(`${MONO};font-size:17px;font-weight:700`)}>${n}</span><span style=${S('font-size:11.5px;font-weight:700;opacity:.7')}>${l === 'SPOTS' ? 'Spots' : l === 'LISTS' ? 'Lists' : 'Been'}</span></button>`; })}</div>`;
function FriendProfile(v) {
  const p = v.frProf, tot = p.mix.reduce((a, m) => a + m.n, 0) || 1;
  const card = (x, i) => html`<div key=${x.key} class="fp-row" role="button" tabindex="0" aria-label=${'Open ' + x.name} onClick=${() => p.toggleSpot(x.key)} onKeyDown=${e => { if (e.key === 'Enter') p.toggleSpot(x.key); }} style=${S(`animation-delay:${Math.min(i, 10) * 40}ms;background:#FFFFFF;border:1px solid rgba(16,24,63,.08);border-radius:20px;overflow:hidden;display:flex;flex-direction:column;cursor:pointer`)}>
    <span style=${S(`position:relative;height:118px;background:${tintOf(x.col)};display:flex;align-items:center;justify-content:center;overflow:hidden`)}>${CatIcon(x.emoji, 30, x.col)}${Photo(x.img)}
      ${x.been && html`<span style=${S(`position:absolute;left:8px;top:8px;height:24px;padding:0 9px;border-radius:999px;${FPJ_INK};color:#FFFFFF;font-size:11px;font-weight:800;display:flex;align-items:center;gap:4px`)}>${Ico('M5 12l5 5 9-10', 11, '#FFFFFF', 3)}Been</span>`}
      ${x.mine ? html`<span aria-label="On Your Map" style=${S('position:absolute;right:8px;top:8px;width:32px;height:32px;border-radius:50%;background:#1F9D6B;display:flex;align-items:center;justify-content:center;animation:fpPop .3s cubic-bezier(.3,1.6,.5,1)')}>${Ico('M5 12l5 5 9-10', 14, '#FFFFFF', 3)}</span>`
        : html`<button class="lg" onClick=${e => { e.stopPropagation(); x.save(e); }} aria-label=${'Save ' + x.name + ' to My Map'} style=${S(`position:absolute;right:8px;top:8px;width:32px;height:32px;border-radius:50%;padding:0;${FPJ_INK};display:flex;align-items:center;justify-content:center;cursor:pointer`)}>${Ico('M12 5v14M5 12h14', 14, '#FFFFFF', 2.8)}</button>`}</span>
    <span style=${S('padding:10px 12px 12px;display:flex;flex-direction:column;gap:3px')}><span style=${S('font-size:14.5px;font-weight:800;color:#10183F;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${x.name}</span><span style=${S('display:flex;align-items:center;gap:6px;font-size:12px;font-weight:600;color:#4A5275;min-width:0')}><span style=${S(`flex:none;width:7px;height:7px;border-radius:50%;background:${x.col}`)}></span><span style=${S('white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${x.area || x.catName}</span></span></span></div>`;
  const grid = xs => html`<div style=${S('display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px')}>${xs.map(card)}</div>`;
  const list = (l, i) => html`<div key=${l.key} class="fp-row" style=${S(`animation-delay:${i * 50}ms;display:flex;flex-direction:column;gap:8px`)}>
    <button onClick=${l.toggle} aria-expanded=${l.open} style=${S('min-height:68px;border-radius:20px;border:1px solid rgba(16,24,63,.08);background:#FFFFFF;padding:12px 14px 12px 12px;font-family:inherit;text-align:left;cursor:pointer;display:flex;align-items:center;gap:12px;color:#10183F')}>
      <span style=${S(`flex:none;width:44px;height:44px;border-radius:12px;background:${l.bg};color:${l.fg};${MONO};font-size:13px;font-weight:700;letter-spacing:.5px;display:flex;align-items:center;justify-content:center`)}>${l.code}</span>
      <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:5px')}><span style=${S('font-size:15.5px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${l.name}</span>
        <span style=${S('display:flex;align-items:center')}>${Array.from({ length: Math.min(l.n, 8) }).map((_, j) => html`${j > 0 && html`<span style=${S(`width:10px;height:2px;background:${l.bg}`)}></span>`}<span style=${S(`width:8px;height:8px;border-radius:50%;border:2px solid ${l.bg};box-sizing:border-box`)}></span>`)}<span style=${S('margin-left:8px;font-size:12px;font-weight:700;color:#4A5275')}>${l.n} ${l.n === 1 ? 'Stop' : 'Stops'}</span></span></span>
      ${Ico(l.open ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6', 18, '#4A5275', 2.4)}</button>
    ${l.open && fplCard(l.stops.map((x, j) => fplRow(p, x, j)))}</div>`;
  const chips = p.tab !== 'lists' && p.cats.length > 1 && html`<div class="noscroll" style=${S('display:flex;gap:6px;overflow-x:auto;margin:0 -16px;padding:2px 16px')}>
    ${[{ key: '', name: 'All', n: p.total, col: '#10183F' }, ...p.cats].map(c => { const on = p.cat === c.key; return html`<button key=${c.key || 'all'} onClick=${() => p.pickCat(c.key)} aria-pressed=${on} style=${S(`flex:none;height:34px;padding:0 13px;border-radius:999px;border:${on ? '0' : '1px solid rgba(16,24,63,.1)'};background:${on ? '#10183F' : '#FFFFFF'};color:${on ? '#FFFFFF' : '#10183F'};font-family:inherit;font-size:13px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;gap:6px;white-space:nowrap`)}>${c.key && html`<span style=${S(`width:7px;height:7px;border-radius:50%;background:${c.col}`)}></span>`}${c.name}<span style=${S(`${MONO};font-size:10.5px;opacity:.6`)}>${c.n}</span></button>`; })}</div>`;
  const mine = p.myMode, shareAll = mine === 'all';
  const ti = Math.max(0, p.tabs.findIndex(t => t.on));
  const pickMix = k => { if (p.tab === 'lists') p.tabs[1].pick(); p.pickCat(p.cat === k ? '' : k); };
  return html`
  <section role="dialog" aria-modal="true" aria-label=${p.name + '’s Profile'} class="fr-anim" style=${S(FPL_BG + ';background:#F7F7F8;' + GRID)}>
    <div style=${S(`position:absolute;z-index:3;top:${T(52)};right:14px`)}><button class="lg" onClick=${p.back} aria-label=${'Close ' + p.name + '’s Profile'} style=${S(`width:40px;height:40px;border-radius:50%;padding:0;background:#FFFFFF;border:1px solid rgba(16,24,63,.12);display:flex;align-items:center;justify-content:center;cursor:pointer`)}>${Ico('M6 6l12 12 M18 6L6 18', 16, THEME.dark ? '#FFFFFF' : '#10183F', 2.6)}</button></div>
    <div class="noscroll" style=${S('flex:1;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch')}>
      ${fphGlass(p, pickMix, tot)}
      <div style=${S(`max-width:560px;margin:0 auto;padding:18px 16px ${B(28)};display:flex;flex-direction:column;gap:14px`)}>
        ${fpjBadges(p)}
        <div style=${S('border-radius:20px;padding:12px 12px 12px 14px;display:flex;align-items:center;gap:12px;background:#FFFFFF;border:1px solid rgba(16,24,63,.08)')}>
          <span style=${S(`width:38px;height:38px;flex:none;border-radius:12px;background:${shareAll ? tintOf('#1F9D6B') : 'rgba(16,24,63,.06)'};display:flex;align-items:center;justify-content:center`)}>${Ico(shareAll ? 'M5 12l5 5 9-10' : 'M4 12v7h16v-7 M12 3v12 M7 8l5-5 5 5', 18, shareAll ? '#1F9D6B' : '#10183F', 2.4)}</span>
          <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:2px')}><span style=${S('font-size:14.5px;font-weight:800;color:#10183F')}>${shareAll ? 'You’re Sharing Everything' : 'Share Back with ' + p.name}</span><span style=${S('font-size:12.5px;font-weight:600;color:#4A5275;line-height:1.35')}>${p.name} Shares ${!p.sharing ? 'Nothing Yet' : p.onlyBeen ? 'The Places They’ve Been' : 'All Their Spots'} with You.${shareAll ? '' : mine === 'been' ? ' You Share Where You’ve Been.' : ' You Don’t Share Anything Yet.'}</span></span>
          ${!shareAll && html`<button class="lg" onClick=${v.frOpenSee} style=${S('flex:none;height:34px;padding:0 14px;border-radius:999px;border:0;background:#10183F;color:#FFFFFF;font-family:inherit;font-size:13px;font-weight:800;cursor:pointer')}>Share</button>`}
        </div>
        ${fplCommon(v, p)}
        <div role="tablist" aria-label=${p.name + '’s Places'} style=${S(`position:sticky;top:${T(102)};z-index:2;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));padding:4px;border-radius:999px;background:rgba(255,255,255,.72);-webkit-backdrop-filter:blur(24px) saturate(180%);backdrop-filter:blur(24px) saturate(180%);border:1px solid rgba(16,24,63,.08);box-shadow:inset 0 1px 0 rgba(255,255,255,.9),0 8px 22px rgba(16,24,63,.1)`)}>
          <span aria-hidden="true" style=${S(`position:absolute;top:4px;bottom:4px;left:4px;width:calc((100% - 8px) / 3);border-radius:999px;background:#10183F;box-shadow:inset 0 1px 0 rgba(250,250,255,.2),0 4px 10px rgba(16,24,63,.18);transform:translateX(${ti * 100}%);transition:transform .35s cubic-bezier(.3,1.3,.5,1)`)}></span>
          ${p.tabs.map(t => html`<button key=${t.key} role="tab" aria-selected=${t.on} onClick=${t.pick} style=${S(`position:relative;height:38px;border:0;border-radius:999px;background:transparent;font-family:inherit;font-size:13.5px;font-weight:800;cursor:pointer;transition:color .2s;color:${t.on ? '#FFFFFF' : '#10183F'}`)}>${t.label}</button>`)}</div>
        ${chips}
        ${fplBody(p, list, grid)}
        ${fplFoot(p)}
      </div>
    </div>
    ${p.sheet && FriendSpotSheet(p, p.sheet)}
  </section>`;
}

function UsernameCard(u, bare) {
  if (!u || !u.ready) return null;
  if (!u.editing) return html`<div style=${S(`${ROW};border-radius:18px;padding:12px 14px;display:flex;align-items:center;gap:12px`)}>
    <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:3px')}>${frMono('Your Username')}<span style=${S('font-size:17px;font-weight:900;font-style:italic;color:#10183F;overflow:hidden;text-overflow:ellipsis')}>@${u.name}</span></span>
    <button onClick=${u.edit} style=${S('height:34px;padding:0 14px;border-radius:999px;border:0;background:rgba(16,24,63,.07);color:#10183F;font-family:inherit;font-size:13px;font-weight:800;cursor:pointer')}>Change</button></div>`;
  return html`<form onSubmit=${u.save} style=${S(`${ROW};border-radius:18px;padding:12px 14px;display:flex;flex-direction:column;gap:8px`)}>
    <label for="fr-user" style=${S(bare ? 'position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)' : '')}>${frMono(u.has ? 'Change Your Username' : 'Pick a Username')}</label>
    <div style=${S('display:flex;gap:8px;align-items:center')}>
      <span style=${S('flex:1;min-width:0;height:44px;border-radius:14px;background:#fff;border:1.5px solid rgba(16,24,63,.12);display:flex;align-items:center;padding:0 12px;gap:2px')}>
        <span aria-hidden="true" style=${S('font-size:16px;font-weight:800;color:#4A5275')}>@</span>
        <input id="fr-user" value=${u.draft} onInput=${u.onInput} autocapitalize="none" autocorrect="off" spellcheck="false" autocomplete="username" maxlength="21" placeholder="kotis" style=${S('flex:1;min-width:0;border:0;outline:none;background:transparent;font-family:inherit;font-size:16px;font-weight:700;color:#10183F')}/>
      </span>
      <button type="submit" disabled=${u.busy} class=${u.busy ? 'ai-busy' : ''} style=${S('height:44px;padding:0 16px;border-radius:999px;border:0;background:#FF6B1A;color:#fff;font-family:inherit;font-size:14px;font-weight:800;cursor:pointer')}>${u.busy ? 'Saving…' : 'Save'}</button>
      ${u.has && html`<button type="button" onClick=${u.cancel} style=${S('height:44px;padding:0 12px;border-radius:999px;border:0;background:transparent;color:#4A5275;font-family:inherit;font-size:13px;font-weight:800;cursor:pointer')}>Cancel</button>`}
    </div>
    ${u.msg ? html`<div role="status" style=${S('font-size:12.5px;font-weight:700;color:#E8242C')}>${Lines(u.msg)}</div>` : !bare && html`<div style=${S('font-size:12px;font-weight:600;color:#4A5275')}>Friends Can Find You by It.</div>`}
  </form>`;
}

// Accounts without a username pick one before going on (it's how friends find each other).
function UsernameGate(v) {
  return html`<div role="dialog" aria-modal="true" aria-label="Pick a Username" style=${S('position:absolute;inset:0;z-index:1150;background:rgba(16,24,63,.35);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:20px')}>
    <div class="lg" style=${S(`${GL2};width:100%;max-width:360px;border-radius:32px;padding:22px 18px 18px;display:flex;flex-direction:column;gap:14px`)}>
      <div style=${S('display:flex;flex-direction:column;gap:6px;padding:0 4px')}>
        ${frMono('New · Friends')}
        ${frH('Pick a', 'Username', 30)}
        <div style=${S('font-size:14px;font-weight:600;line-height:1.45;color:#3C4466')}>Friends Can Find You by It.<br/>You Can Change It Any Time in Your Account.</div>
      </div>
      ${UsernameCard(v.frUser, true)}
    </div>
  </div>`;
}

// A circle: who's in it, Pick A Spot For Us, and what its people did lately.
function CircleSheet(v) {
  const c = v.frCircle; if (!c) return '';
  return Sheet(html`<span style=${S('display:flex;align-items:center;gap:10px')}>${CircBul(c, 34)}<span style=${S('min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap')}>${c.name}</span></span>`, c.close, html`
    <div style=${S('display:flex;align-items:center;gap:10px')}>
      <span style=${S('display:flex')}>${c.people.slice(0, 6).map((f, j) => html`<span key=${f.id} style=${S(`margin-left:${j ? -8 : 0}px;border-radius:50%;box-shadow:0 0 0 2px #F7F7F8;display:flex`)}>${Avatar(f.src, f.initial, 32, f.bg, '')}</span>`)}</span>
      <span style=${S('flex:1;min-width:0;font-size:13px;font-weight:600;color:#4A5275;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${c.people.map(f => f.name).join(', ')}</span>
      ${c.edit && html`<button onClick=${c.edit} style=${S('flex:none;height:34px;padding:0 12px;border-radius:999px;border:1px solid rgba(16,24,63,.14);background:#FFFFFF;color:#10183F;font-family:inherit;font-size:13px;font-weight:700;cursor:pointer')}>Edit</button>`}
    </div>
    <div style=${S('display:flex;flex-direction:column;gap:8px')}>${fsHead('Pick a Spot for Us')}
      ${c.picks.length ? c.picks.map(x => html`<div key=${x.key} style=${S(`border-radius:20px;background:#FFFFFF;border:${x.top ? '2px solid #1B3DB8' : '1px solid rgba(16,24,63,.08)'};padding:10px;display:flex;align-items:center;gap:11px`)}>
        <span role=${x.openSpot ? 'button' : null} onClick=${x.openSpot} style=${S(`flex:1;min-width:0;display:flex;align-items:center;gap:11px;${x.openSpot ? 'cursor:pointer' : ''}`)}>${frThumb(x, 54)}
        <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:3px')}>${x.top && html`<span style=${S('font-size:11px;font-weight:800;color:#1B3DB8')}>Top Pick</span>`}<span style=${S('font-size:15px;font-weight:800;color:#10183F;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${x.name}</span>
          <span style=${S('display:flex;align-items:center;gap:6px;min-width:0')}><span style=${S('display:flex;flex:none')}>${x.who.slice(0, 3).map((w, j) => html`<span key=${w.id} style=${S(`margin-left:${j ? -6 : 0}px;border-radius:50%;box-shadow:0 0 0 1.5px #FFFFFF;display:flex`)}>${Avatar(w.src, w.initial, 18, w.bg, '')}</span>`)}</span><span style=${S('font-size:12px;font-weight:600;color:#4A5275;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${x.why}</span></span></span></span>
        ${x.open ? html`<button onClick=${x.open} style=${S('flex:none;height:30px;padding:0 12px;border-radius:999px;border:0;background:#1B3DB8;color:#FFFFFF;font-family:inherit;font-size:12px;font-weight:700;cursor:pointer')}>Open</button>` : frSaveBtn(x)}
      </div>`) : html`<div style=${S('font-size:13.5px;line-height:1.45;font-weight:600;color:#4A5275')}>Nothing in Common Yet. Once a Few of You Save the Same Spots, the Best One Shows Up Here.</div>`}
    </div>
    ${c.feed.length > 0 && html`<div style=${S('display:flex;flex-direction:column;gap:8px')}>${fsHead('Lately')}
      ${c.feed.map(x => html`<div key=${x.key} role="button" tabindex="0" aria-label=${'Open ' + x.name} onClick=${x.openSpot} onKeyDown=${e => { if (e.key === 'Enter') x.openSpot(); }} style=${S('border-radius:18px;background:#FFFFFF;border:1px solid rgba(16,24,63,.08);padding:10px 12px;display:flex;align-items:center;gap:10px;cursor:pointer')}>${Avatar(x.who.src, x.who.initial, 30, x.who.bg, '')}
        <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:2px')}><span style=${S('font-size:13px;color:#10183F;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}><b style=${S('font-weight:700')}>${x.who.name}</b> ${x.verb === 'added' ? 'Saved' : 'Went to'} <b style=${S('font-weight:700')}>${x.name}</b></span><span style=${S('font-size:11.5px;font-weight:600;color:#4A5275')}>${x.when}</span></span>
        ${x.verb !== 'added' && x.v ? Verdict(x.v, true) : ''}</div>`)}</div>`}
    ${c.confirm ? html`<div style=${S('display:flex;gap:8px')}>
      <button onClick=${c.cancelRemove} style=${S('flex:1;height:44px;border-radius:999px;border:1px solid rgba(16,24,63,.14);background:#FFFFFF;color:#10183F;font-family:inherit;font-size:14px;font-weight:700;cursor:pointer')}>Cancel</button>
      <button onClick=${c.remove} style=${S('flex:1;height:44px;border-radius:999px;border:0;background:#E5402B;color:#FFFFFF;font-family:inherit;font-size:14px;font-weight:700;cursor:pointer')}>${c.mine ? 'Delete Circle' : 'Leave Circle'}</button></div>`
      : html`<button onClick=${c.askRemove} style=${S('height:44px;border-radius:999px;border:0;background:none;color:#E5402B;font-family:inherit;font-size:14px;font-weight:700;cursor:pointer')}>${c.mine ? 'Delete Circle' : 'Leave Circle'}</button>`}
  `, null, 1060);
}
// New Circle / Edit Circle: a name, a one-letter badge, a colour and who's in it.
function CircleDraftSheet(v) {
  const d = v.frCircDraft; if (!d) return '';
  const field = 'height:48px;border-radius:14px;border:1.5px solid rgba(16,24,63,.12);background:#FFFFFF;padding:0 14px;font-family:inherit;font-size:16px;font-weight:600;color:#10183F;outline:none;box-sizing:border-box;width:100%';
  return Sheet(d.isNew ? 'New Circle' : 'Edit Circle', d.close, html`
    <form onSubmit=${d.save} style=${S('display:flex;flex-direction:column;gap:14px')}>
      <div style=${S('display:flex;align-items:center;gap:12px')}>
        ${CircBul({ color: d.color, fg: d.fg, letter: d.letterShown }, 52)}
        <input value=${d.name} onInput=${d.onName} aria-label="Circle Name" placeholder="Name Your Circle" style=${S(field + ';flex:1;width:auto;min-width:0')}/>
        <input value=${d.letter} onInput=${d.onLetter} aria-label="Badge Letter" placeholder=${d.letterShown} maxlength="1" style=${S(field + ';flex:none;width:52px;text-align:center;padding:0;text-transform:uppercase')}/>
      </div>
      <div role="radiogroup" aria-label="Colour" style=${S('display:flex;gap:8px;flex-wrap:wrap')}>${d.cols.map(c => html`<button type="button" key=${c.c} role="radio" aria-checked=${c.on} aria-label=${c.c} onClick=${c.pick} style=${S(`width:34px;height:34px;border-radius:50%;border:0;background:${c.c};cursor:pointer;box-shadow:${c.on ? '0 0 0 2px #F7F7F8,0 0 0 4px #10183F' : 'none'}`)}></button>`)}</div>
      <div style=${S('display:flex;flex-direction:column;gap:4px')}>${fsHead('Who’s In It')}
        ${d.people.length ? d.people.map(f => html`<button type="button" key=${f.id} onClick=${f.toggle} aria-pressed=${f.on} style=${S('min-height:52px;border:0;border-bottom:1px solid rgba(16,24,63,.08);background:none;padding:0 2px;display:flex;align-items:center;gap:11px;color:#10183F;font-family:inherit;cursor:pointer;text-align:left')}>${Avatar(f.src, f.initial, 36, f.bg)}<span style=${S('flex:1;font-size:15px;font-weight:700')}>${f.name}</span>
          <span style=${S(`width:24px;height:24px;border-radius:50%;box-sizing:border-box;border:${f.on ? '0' : '2px solid rgba(16,24,63,.25)'};background:${f.on ? '#1B3DB8' : 'transparent'};display:flex;align-items:center;justify-content:center`)}>${f.on && Ico('M5 12l5 5 9-10', 14, '#FFFFFF', 3)}</span></button>`)
          : html`<div style=${S('font-size:13.5px;font-weight:600;color:#4A5275')}>Add a Friend First, Then Make a Circle with Them.</div>`}
      </div>
      <button type="submit" disabled=${d.busy || !d.name.trim() || !d.members.length} style=${S(`height:50px;border-radius:999px;border:0;background:${d.busy || !d.name.trim() || !d.members.length ? 'rgba(16,24,63,.12)' : '#1B3DB8'};color:#FFFFFF;font-family:inherit;font-size:16px;font-weight:700;cursor:pointer`)}>${d.busy ? 'Saving…' : d.isNew ? 'Make Circle' : 'Save'}</button>
    </form>
  `, 'Cancel', 1070);
}
function FriendAddSheet(v) {
  const a = v.frAdd, btn = (t, on, bg, fg) => html`<button onClick=${on} style=${S(`height:34px;padding:0 14px;border-radius:999px;border:0;background:${bg};color:${fg};font-family:inherit;font-size:13px;font-weight:800;cursor:pointer;white-space:nowrap`)}>${t}</button>`;
  const who = (f, sub, right) => html`<div key=${f.id} style=${S('display:flex;align-items:center;gap:11px;min-height:48px')}>${Avatar(f.src, f.initial, 40, f.bg)}<div style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:2px')}><span style=${S('font-size:15px;font-weight:900;color:#10183F')}>${f.name}</span>${sub && html`<span style=${S('font-size:12px;font-weight:600;color:#4A5275')}>${sub}</span>`}</div>${right}</div>`;
  const act = r => r.status === 'friends' ? html`<button onClick=${r.open} style=${S('height:34px;padding:0 12px;border-radius:999px;border:0;background:transparent;color:#16805A;font-family:inherit;font-size:13px;font-weight:800;cursor:pointer;display:flex;align-items:center;gap:4px')}>${Ico('M5 12l5 5 9-10', 13, 'currentColor', 2.8)}Friends</button>`
    : r.status === 'sent' ? html`<span style=${S('font-size:13px;font-weight:800;color:#4A5275;padding:0 6px')}>Requested</span>`
    : r.status === 'incoming' ? btn('Accept', r.accept, '#FF6B1A', '#fff') : btn('Add', r.add, '#FF6B1A', '#fff');
  return Sheet('Add a Friend', a.close, html`
    <div role="search" style=${S('display:flex;align-items:center;gap:8px;height:48px;border-radius:999px;background:#fff;border:1.5px solid rgba(16,24,63,.12);padding:0 8px 0 14px')}>
      ${Ico('M11 18a7 7 0 1 0 0-14a7 7 0 0 0 0 14z M20 20l-4-4', 18, '#4A5275')}
      <input value=${a.q} onInput=${a.onQ} aria-label="Find by Username" placeholder="Find by Username" autocapitalize="none" autocorrect="off" spellcheck="false" style=${S('flex:1;min-width:0;border:0;outline:none;background:transparent;font-family:inherit;font-size:16px;font-weight:700;color:#10183F')}/>
      ${a.q && html`<button onClick=${a.clearQ} aria-label="Clear" style=${S('width:32px;height:32px;border-radius:50%;border:0;background:rgba(16,24,63,.07);color:#10183F;display:flex;align-items:center;justify-content:center;cursor:pointer')}>${Ico('M6 6l12 12M18 6L6 18', 14)}</button>`}
    </div>
    ${a.searching && html`<div style=${S('font-size:13px;font-weight:600;color:#4A5275')}>Looking…</div>`}
    ${a.none && html`<div style=${S('font-size:13px;font-weight:600;color:#4A5275')}>${a.none}</div>`}
    ${a.results.map(r => who(r, r.handle, act(r)))}
    ${!a.q && UsernameCard(v.frUser)}
    <div style=${S(`${ROW};border-radius:22px;padding:16px;display:flex;flex-direction:column;gap:12px`)}>
      <div style=${S('font-size:14px;font-weight:700;line-height:1.4;color:#10183F')}>Or Send Your Friend Link.<br/>When They Open It, You’ll Get a Request Here.</div>
      <div style=${S(`${MONO};font-size:11px;font-weight:700;color:#4A5275;word-break:break-all`)}>${a.link || '…'}</div>
      <div style=${S('display:flex;gap:8px')}>
        <button onClick=${a.share} style=${S('flex:1;height:42px;border-radius:999px;border:0;background:#FF6B1A;color:#fff;font-family:inherit;font-size:14px;font-weight:800;cursor:pointer;box-shadow:0 4px 10px rgba(255,107,26,.3)')}>Share My Link</button>
        <button onClick=${a.copy} style=${S('height:42px;padding:0 16px;border-radius:999px;border:0;background:rgba(16,24,63,.07);color:#10183F;font-family:inherit;font-size:14px;font-weight:800;cursor:pointer')}>Copy</button>
      </div>
    </div>
    ${a.incoming.length > 0 && html`${frMono('Requests · ' + a.incoming.length)}${a.incoming.map(r => who(r, 'Wants to Be Friends · ' + r.when, html`<span style=${S('display:flex;gap:6px')}>${btn('Accept', r.accept, '#FF6B1A', '#fff')}${btn('Decline', r.decline, 'rgba(16,24,63,.07)', '#10183F')}</span>`))}`}
    ${a.outgoing.length > 0 && html`${frMono('Waiting for a Yes · ' + a.outgoing.length)}${a.outgoing.map(r => who(r, 'Sent ' + r.when, btn('Cancel', r.cancel, 'rgba(16,24,63,.07)', '#10183F')))}`}
    ${a.friends.length > 0 && html`${frMono('Your Friends · ' + a.friends.length)}${a.friends.map(f => who(f, f.confirm ? 'Remove ' + f.name + '? They Aren’t Told.' : '', f.confirm
        ? html`<span style=${S('display:flex;gap:6px')}>${btn('Remove', f.sure, '#E8242C', '#fff')}${btn('Keep', f.notSure, 'rgba(16,24,63,.07)', '#10183F')}</span>`
        : btn('Remove', f.remove, 'rgba(232,36,44,.1)', '#C21D24')))}`}`, 'Done', 1070);
}

// Your Profile (Map D: tap your photo on the map): your counts, every badge as a sticker (earned ones in color,
// the rest faded with what's left to earn them), the closest badge still to get, and links to friends and settings.
const GEAR_D = 'M12 15a3 3 0 1 0 0-6a3 3 0 0 0 0 6z M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z';
function MyProfile(v) {
  const p = v.myProf, rbtn = 'width:40px;height:40px;border-radius:50%;border:0;padding:0;background:#FFFFFF;box-shadow:0 2px 8px rgba(16,24,63,.1);color:#10183F;display:flex;align-items:center;justify-content:center;cursor:pointer';
  const row = (d, label, sub, go, last) => html`<button onClick=${go} style=${S(`min-height:56px;padding:10px 14px;border:0;${last ? '' : 'border-bottom:1px solid rgba(16,24,63,.07);'}background:#FFFFFF;font-family:inherit;text-align:left;cursor:pointer;display:flex;align-items:center;gap:12px;color:#10183F`)}>
    <span style=${S('width:34px;height:34px;flex:none;border-radius:11px;background:rgba(27,61,184,.08);color:#1B3DB8;display:flex;align-items:center;justify-content:center')}>${Ico(d, 18)}</span>
    <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:1px')}><span style=${S('font-size:14.5px;font-weight:700')}>${label}</span>${sub && html`<span style=${S('font-size:12px;font-weight:500;color:#5A6285')}>${sub}</span>`}</span>
    ${Ico('M9 6l6 6-6 6', 16, '#8A8FA8', 2.4)}</button>`;
  return html`
  <section role="dialog" aria-modal="true" aria-label="Your Profile" class="fr-anim" style=${S(FPL_BG + ';background:#F7F7F8;' + GRID + ';z-index:1046')}>
    <div style=${S(`position:absolute;z-index:3;top:${T(52)};left:16px;right:16px;display:flex;justify-content:space-between;pointer-events:none`)}>
      <button onClick=${p.close} aria-label="Back to Map" style=${S(rbtn + ';pointer-events:auto')}>${Ico(BACK, 20, 'currentColor', 2.4)}</button>
      <button onClick=${p.openAcct} aria-label="Account and Settings" style=${S(rbtn + ';pointer-events:auto')}>${Ico(GEAR_D, 20, 'currentColor', 1.9)}</button>
    </div>
    <div class="noscroll" style=${S('flex:1;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch')}>
      <div style=${S(`max-width:560px;margin:0 auto;padding:${T(96)} 16px ${B(28)};display:flex;flex-direction:column;gap:16px`)}>
        <div style=${S('display:flex;flex-direction:column;align-items:center;gap:4px;text-align:center')}>
          ${Avatar(v.avatarSrc, v.avatarInitial || p.initial, 84, '#1B3DB8', 'border:3px solid #FFFFFF;box-shadow:0 8px 20px rgba(16,24,63,.16)')}
          <h2 style=${S('margin:8px 0 0;font-size:24px;font-weight:700;letter-spacing:-.4px;color:#10183F')}>${p.name}</h2>
          <span style=${S('font-size:13px;font-weight:600;color:#5A6285')}>${[p.handle, v.cityShort].filter(Boolean).join(' · ')}</span>
        </div>
        <div style=${S('background:#FFFFFF;border:1px solid rgba(16,24,63,.08);border-radius:20px;padding:12px 4px;display:grid;grid-template-columns:repeat(4,minmax(0,1fr))')}>
          ${p.stats.map(([n, l], i) => html`<div key=${l} style=${S(`display:flex;flex-direction:column;align-items:center;gap:2px;${i ? 'border-left:1px solid rgba(16,24,63,.07)' : ''}`)}><b style=${S('font-size:20px;font-weight:700;color:#10183F')}>${n}</b><span style=${S('font-size:11.5px;font-weight:600;color:#5A6285')}>${l}</span></div>`)}
        </div>
        ${v.pickPass && passPicker(v, p)}
        <div style=${S('display:flex;justify-content:space-between;align-items:baseline;padding:0 4px')}><span style=${S('font-size:17px;font-weight:700;color:#10183F')}>Your Badges <span style=${S('font-size:12px;font-weight:500;color:#5A6285')}>· Tap One to See It</span></span><span style=${S('font-size:12px;font-weight:600;color:#5A6285')}>${p.nEarned} of ${p.nAll} Earned</span></div>
        <div style=${S('display:grid;grid-template-columns:repeat(3,minmax(0,1fr));row-gap:14px;margin:-4px -6px 0')}>
          ${p.badges.map(b => html`<div key=${b.key} role=${b.ok ? 'button' : 'img'} tabindex=${b.ok ? 0 : null} onClick=${b.share} aria-label=${b.label + (b.ok ? ', Earned: ' + b.sub + '. Tap to Share.' : ', Not Yet: ' + b.sub)} style=${S(`display:flex;flex-direction:column;align-items:center;gap:4px;text-align:center;cursor:${b.ok ? 'pointer' : 'default'}`)}>
            <svg viewBox="0 0 120 90" width="104" height="78" aria-hidden="true" style=${S(`overflow:visible;filter:${b.ok ? 'drop-shadow(0 4px 6px rgba(16,24,63,.18))' : 'grayscale(1)'};opacity:${b.ok ? 1 : .32}`)}>${fbPin(b)}</svg>
            <span style=${S(`font-size:12px;font-weight:700;line-height:1.2;color:${b.ok ? '#10183F' : '#8A8FA8'}`)}>${b.label}</span>
            <span style=${S('font-size:10.5px;font-weight:600;color:#5A6285')}>${b.sub}</span></div>`)}
        </div>
        ${p.next && html`<div style=${S('border-radius:16px;background:#10183F;color:#FFFFFF;padding:12px 14px;display:flex;flex-direction:column;gap:6px')}>
          <span style=${S('font-size:13px;font-weight:700')}>Next: ${p.next.label}</span>
          <span style=${S('height:6px;border-radius:3px;background:rgba(255,255,255,.2);display:block')}><span style=${S(`display:block;width:${p.next.pct}%;height:6px;border-radius:3px;background:#FFC425`)}></span></span>
          <span style=${S('font-size:11.5px;color:#C9CDE3')}>${p.next.left}</span></div>`}
        <div style=${S('border-radius:18px;overflow:hidden;border:1px solid rgba(16,24,63,.08);display:flex;flex-direction:column')}>
          ${v.frAvail && row(PEOPLE_I, 'Friends', v.frBadge ? v.frBadge + ' New Request' + (v.frBadge > 1 ? 's' : '') : 'See What Your Friends Save', p.openFriends)}
          ${v.frAvail && row(EYE_I, 'What My Friends See', '', p.openSee)}
          ${row('M4 5h11a3 3 0 013 3v11H7a3 3 0 01-3-3zM8 9h6M8 13h4', 'Creator Guides', v.guideCreator && !v.guideCreator.pending ? 'Your Guides and New Ones to Try' : 'Make Guides of Your Favorite Spots', p.openGuides)}
          ${row(GEAR_D, 'Account and Settings', '', p.openAcct, 1)}
        </div>
      </div>
    </div>
  </section>`;
}

// Friends A (Kotis's pick): Friends as a full page under the tab capsule. A row of story rings (Add, then you, then
// friends with new stories), Activity · Friends · Circles, and activity cards with a photo, a heart and Save.
// "Went with" names who came along (tagged on Been There). On a wide computer the docked panel stays as it was.
function FriendsPage(v) {
  const me = v.frMeCard || { counts: [] }, byId = {}; (v.frPeople || []).forEach(f => { byId[f.id] = f; });
  const tl = g => g === 'TODAY' ? 'Today' : g === 'THIS WEEK' ? 'This Week' : 'Earlier';
  const and = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
  const b = t => html`<b style=${S('color:#10183F;font-weight:700')}>${t}</b>`;
  const heart = 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z';
  const tab = (k, label) => { const on = v.frTab === k; return html`<button role="tab" aria-selected=${on} onClick=${() => v.frSetTab(k)} style=${S(`flex:1;height:34px;border-radius:999px;border:0;background:${on ? '#FFFFFF' : 'transparent'};box-shadow:${on ? '0 1px 4px rgba(16,24,63,.12)' : 'none'};color:#10183F;font-family:inherit;font-size:13px;font-weight:${on ? 700 : 600};cursor:pointer`)}>${label}</button>`; };
  const likeBtn = x => html`<button onClick=${x.like} aria-label=${x.liked ? 'Unlike' : 'Like'} aria-pressed=${x.liked} style=${S(`flex:none;height:38px;min-width:38px;padding:0 ${x.likes ? 11 : 0}px;box-sizing:border-box;border-radius:999px;border:1px solid ${x.liked ? 'rgba(229,64,43,.3)' : 'rgba(16,24,63,.12)'};background:${x.liked ? '#FDECEA' : '#FFFFFF'};display:flex;align-items:center;justify-content:center;gap:5px;cursor:pointer;color:#E5402B;font-family:inherit;font-size:13px;font-weight:700`)}><svg width="18" height="18" viewBox="0 0 24 24" fill=${x.liked ? '#E5402B' : 'none'} stroke="#E5402B" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d=${heart}></path></svg>${x.likes ? x.likes : ''}</button>`;
  const badgeCard = (x, i) => html`<div key=${x.key} class="fp-row" style=${S(`animation-delay:${Math.min(i, 8) * 45}ms;background:#FFFFFF;border:1px solid rgba(16,24,63,.08);border-radius:20px;padding:12px;display:flex;flex-direction:column;gap:10px`)}>
    <div style=${S('display:flex;align-items:center;gap:10px')}>
      <button onClick=${x.open} aria-label=${'Open ' + x.who.name + '’s Profile'} style=${S('flex:none;border:0;background:none;padding:0;cursor:pointer;display:flex')}>${Avatar(x.who.src, x.who.initial, 34, x.who.bg, 'font-size:14px;font-weight:700')}</button>
      <span style=${S('flex:1;min-width:0;font-size:13.5px;font-weight:500;color:#4A5275;line-height:1.3')}>${b(x.who.name)} Earned a Badge</span>
      <span style=${S('flex:none;font-size:11.5px;font-weight:600;color:#8A8FA8')}>${x.when}</span>
    </div>
    <div style=${S('margin:-30px 0 -30px;display:flex;align-items:center;justify-content:center')}><svg viewBox="0 0 120 90" width="220" height="165" role="img" aria-label=${x.name} style=${S('overflow:visible;filter:drop-shadow(0 6px 10px rgba(16,24,63,.2))')}>${fbPin(x.badge)}</svg></div>
    <div style=${S('display:flex;align-items:center;gap:8px')}>
      <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column')}><span style=${S('font-size:15px;font-weight:700;color:#10183F')}>${x.name}</span><span style=${S('font-size:12px;font-weight:600;color:#5A6285')}>${x.sub}</span></span>
      ${likeBtn(x)}
    </div>
  </div>`;
  const card = (x, i) => x.badge ? badgeCard(x, i) : html`<div key=${x.key} class="fp-row" style=${S(`animation-delay:${Math.min(i, 8) * 45}ms;background:#FFFFFF;border:1px solid rgba(16,24,63,.08);border-radius:20px;padding:12px;display:flex;flex-direction:column;gap:10px`)}>
    <div style=${S('display:flex;align-items:center;gap:10px')}>
      <button onClick=${x.open} aria-label=${'Open ' + x.who.name + '’s Profile'} style=${S('flex:none;border:0;background:none;padding:0;cursor:pointer;display:flex')}>${Avatar(x.who.src, x.who.initial, 34, x.who.bg, 'font-size:14px;font-weight:700')}</button>
      <span style=${S('flex:1;min-width:0;font-size:13.5px;font-weight:500;color:#4A5275;line-height:1.3')}>${b(x.who.name)} ${x.verb === 'added' ? 'saved' : x.withN.length ? html`Went with ${x.withN.map((n, j) => html`${j ? (j === x.withN.length - 1 ? ' and ' : ', ') : ''}${n === 'you' ? b('You') : b(n)}`)}` : 'Went to'}</span>
      <span style=${S('flex:none;font-size:11.5px;font-weight:600;color:#8A8FA8')}>${x.when}</span>
    </div>
    ${x.img && html`<button onClick=${x.openSpot} aria-label=${'Open ' + x.name} style=${S(`position:relative;height:150px;border-radius:14px;overflow:hidden;border:0;padding:0;cursor:pointer;background:${tintOf(x.col)};display:flex;align-items:center;justify-content:center`)}>${CatIcon(x.emoji, 30, x.col)}${Photo(x.img, x.name)}</button>`}
    <div style=${S('display:flex;align-items:center;gap:8px')}>
      <button onClick=${x.openSpot} aria-label=${'Open ' + x.name} style=${S('flex:1;min-width:0;display:flex;flex-direction:column;border:0;background:none;padding:0;margin:0;font-family:inherit;text-align:left;cursor:pointer')}><span style=${S('max-width:100%;font-size:15px;font-weight:700;color:#10183F;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${x.name}</span><span style=${S('max-width:100%;font-size:12px;font-weight:600;color:#5A6285;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${[x.area, x.catName].filter(Boolean).join(' · ')}</span></button>
      <button onClick=${x.like} aria-label=${x.liked ? 'Unlike' : 'Like'} aria-pressed=${x.liked} style=${S(`flex:none;height:38px;min-width:38px;padding:0 ${x.likes ? 11 : 0}px;box-sizing:border-box;border-radius:999px;border:1px solid ${x.liked ? 'rgba(229,64,43,.3)' : 'rgba(16,24,63,.12)'};background:${x.liked ? '#FDECEA' : '#FFFFFF'};display:flex;align-items:center;justify-content:center;gap:5px;cursor:pointer;color:#E5402B;font-family:inherit;font-size:13px;font-weight:700`)}><svg width="18" height="18" viewBox="0 0 24 24" fill=${x.liked ? '#E5402B' : 'none'} stroke="#E5402B" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d=${heart}></path></svg>${x.likes ? x.likes : ''}</button>
      ${x.mine ? html`<button onClick=${x.unsave} aria-label=${'Saved. Tap to Remove ' + x.name + ' from My Map'} style=${S('flex:none;height:38px;padding:0 12px;border-radius:999px;border:0;background:#E3F4EA;color:#137A44;display:flex;align-items:center;gap:5px;font-family:inherit;font-size:13px;font-weight:700;cursor:pointer')}>${Ico('M5 12l5 5 9-10', 15, 'currentColor', 2.6)}Saved</button>`
        : html`<button onClick=${x.save} style=${S('flex:none;height:38px;padding:0 12px;border-radius:999px;border:0;background:#1B3DB8;color:#FFFFFF;display:flex;align-items:center;gap:5px;font-family:inherit;font-size:13px;font-weight:700;cursor:pointer')}>${Ico('M12 5v14M5 12h14', 16, 'currentColor', 2.6)}Save</button>`}
    </div>
  </div>`;
  const ring = (p, inner) => html`<span style=${S(`padding:2px;border-radius:50%;border:2px solid ${p.ring === 'new' ? p.bg : p.ring === 'seen' ? '#C9CCD8' : 'transparent'};display:flex`)}>${inner}</span>`;
  const person = p => { const f = byId[p.id], go = p.ring ? () => v.storyOpen(p.id) : f ? f.open : null;
    return html`<button key=${p.id} onClick=${go} aria-label=${p.ring ? 'Watch ' + (p.name === 'You' ? 'Your' : p.name + '’s') + ' Story' : 'Open ' + p.name + '’s Profile'} style=${S('flex:none;display:flex;flex-direction:column;align-items:center;gap:5px;border:0;background:none;padding:0;font-family:inherit;font-size:11.5px;font-weight:600;color:#10183F;cursor:pointer')}>
      ${ring(p, Avatar(p.src, p.initial, 50, p.bg, 'font-size:21px;font-weight:700'))}<span style=${S('max-width:62px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${p.name}</span></button>`; };
  const row = (d, label, sub, go) => html`<button onClick=${go} style=${S('min-height:56px;padding:10px 14px;border:0;border-radius:18px;border:1px solid rgba(16,24,63,.08);background:#FFFFFF;font-family:inherit;text-align:left;cursor:pointer;display:flex;align-items:center;gap:12px;color:#10183F')}>
    <span style=${S('width:34px;height:34px;flex:none;border-radius:11px;background:rgba(27,61,184,.08);color:#1B3DB8;display:flex;align-items:center;justify-content:center')}>${Ico(d, 18)}</span>
    <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:1px')}><span style=${S('font-size:14.5px;font-weight:700')}>${label}</span>${sub && html`<span style=${S('font-size:12px;font-weight:500;color:#5A6285')}>${sub}</span>`}</span>${Ico('M9 6l6 6-6 6', 16, '#8A8FA8', 2.4)}</button>`;
  const body = v.frSetup ? Msg('One Setup Step', 'Friends Need Their Tables in Supabase.\nRun supabase/friends.sql Once, Then Reopen This.')
    : v.frTab === 'people' ? html`<div style=${S('display:flex;flex-direction:column;gap:8px')}>
        ${v.frIncoming > 0 && row(ADDP_I, v.frIncoming + ' Friend Request' + (v.frIncoming > 1 ? 's' : ''), 'Tap to See Who', v.frOpenAdd)}
        ${v.frPeople.map((f, i) => html`<button key=${f.id} class="fp-row" onClick=${f.open} style=${S(`animation-delay:${Math.min(i, 8) * 45}ms;border-radius:20px;background:#FFFFFF;border:1px solid rgba(16,24,63,.08);padding:10px 12px;display:flex;align-items:center;gap:12px;font-family:inherit;text-align:left;cursor:pointer;color:#10183F`)}>
          ${Avatar(f.src, f.initial, 44, f.bg, 'font-weight:700')}<span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:2px')}><span style=${S('font-size:15px;font-weight:700')}>${f.name}</span><span style=${S('font-size:12px;font-weight:600;color:#5A6285;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${f.sub}</span></span>${Ico('M9 6l6 6-6 6', 16, '#8A8FA8', 2.4)}</button>`)}
        <button onClick=${v.frOpenAdd} style=${S('height:46px;border-radius:18px;border:2px dashed rgba(16,24,63,.2);background:transparent;color:#10183F;font-family:inherit;font-size:14px;font-weight:700;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px')}>${Ico(ADDP_I, 18)}Add Friends</button>
        ${row(EYE_I, 'What My Friends See', '', v.frOpenSee)}</div>`
    : v.frTab === 'circles' ? html`<div style=${S('display:flex;flex-direction:column;gap:8px')}>
        ${v.frCircSetup ? html`<div style=${S('font-size:13px;line-height:1.4;font-weight:600;color:#4A5275')}>Circles Need One Setup Step: Run supabase/circles.sql Once.</div>` : html`
        ${(v.frCircles || []).map(c => html`<button key=${c.id} onClick=${c.open} style=${S('min-height:60px;padding:10px 12px;border-radius:20px;border:1px solid rgba(16,24,63,.08);background:#FFFFFF;display:flex;align-items:center;gap:12px;font-family:inherit;text-align:left;cursor:pointer;color:#10183F')}>
          <span style=${S(`width:40px;height:40px;flex:none;border-radius:50%;background:${c.color};color:${c.fg};display:flex;align-items:center;justify-content:center;font-size:17px;font-weight:800`)}>${c.letter}</span>
          <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:2px')}><span style=${S('font-size:15px;font-weight:700')}>${c.name}</span><span style=${S('font-size:12px;font-weight:600;color:#5A6285;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${c.people.map(p => p.name).join(', ')}</span></span>${Ico('M9 6l6 6-6 6', 16, '#8A8FA8', 2.4)}</button>`)}
        <button onClick=${v.frNewCircle} style=${S('height:46px;border-radius:18px;border:2px dashed rgba(16,24,63,.2);background:transparent;color:#1B3DB8;font-family:inherit;font-size:14px;font-weight:700;cursor:pointer')}>+ New Circle</button>`}</div>`
    : !v.frCount ? html`<div style=${S('border-radius:20px;background:#FFFFFF;border:1px solid rgba(16,24,63,.08);padding:18px;display:flex;flex-direction:column;gap:12px')}>
        <div style=${S('font-size:18px;line-height:1.2;font-weight:700;color:#10183F')}>Spotted In Is Better with Friends</div>
        <div style=${S('font-size:13.5px;line-height:1.45;font-weight:500;color:#4A5275')}>See Where They Go, Save Their Finds and Plan Lists Together.</div>
        <button onClick=${me.invite} style=${S('height:42px;border-radius:999px;border:0;background:#1B3DB8;color:#FFFFFF;font-family:inherit;font-size:14px;font-weight:700;cursor:pointer')}>Share Your Invite Link</button>
        <button onClick=${v.frOpenAdd} style=${S('height:42px;border-radius:999px;border:1px solid rgba(16,24,63,.14);background:#FFFFFF;color:#10183F;font-family:inherit;font-size:14px;font-weight:700;cursor:pointer')}>Find by Username</button></div>`
    : v.frFeedEmpty ? html`<div style=${S('font-size:14px;line-height:1.45;font-weight:500;color:#4A5275;padding:2px')}>${Lines(v.frFeedEmpty)}</div>`
    : v.frGroups.map(g => html`<div key=${g.label} style=${S('display:flex;flex-direction:column;gap:12px')}><span style=${S('font-size:13px;font-weight:700;color:#5A6285')}>${tl(g.label)}</span>${g.items.map(card)}</div>`);
  return html`
  <section aria-label="Friends" style=${S(`--tt:0px;position:absolute;inset:0;z-index:940;background:#F7F7F8;${GRID};display:flex;flex-direction:column`)}>
    <div class="noscroll" style=${S('flex:1;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch')}>
      <div style=${S(`max-width:560px;margin:0 auto;padding:${T(112)} 0 ${B(34)};display:flex;flex-direction:column`)}>
        <div style=${S('margin:0 16px;height:42px;display:flex;align-items:center;gap:10px')}><h1 style=${S('flex:1;margin:0;font-size:26px;font-weight:700;letter-spacing:-.02em;color:#10183F')}>Friends</h1>
          <span style=${S('position:relative;display:flex')}><button onClick=${v.frOpenAdd} aria-label="Add a Friend" style=${S('width:42px;height:42px;border-radius:50%;border:0;background:#1B3DB8;color:#FFFFFF;display:flex;align-items:center;justify-content:center;padding:0;cursor:pointer')}>${Ico('M9 11a4 4 0 1 0 0-8a4 4 0 0 0 0 8z M2 21a7 7 0 0 1 14 0 M19 8v6 M16 11h6', 20, 'currentColor', 2.2)}</button>
            ${v.frIncoming > 0 && html`<span aria-hidden="true" style=${S('position:absolute;right:-3px;top:-3px;min-width:18px;height:18px;padding:0 4px;box-sizing:border-box;border-radius:999px;background:#E5402B;color:#FFFFFF;border:2px solid #FFFFFF;font-size:10px;font-weight:800;display:flex;align-items:center;justify-content:center')}>${v.frIncoming}</span>`}</span></div>
        ${!v.frSetup && html`<div class="noscroll" role="list" aria-label="Stories" style=${S('margin-top:14px;display:flex;gap:14px;overflow-x:auto;padding:0 16px 2px')}>
          <button onClick=${v.storyAddOpen} aria-label="Add a Story" aria-haspopup="dialog" style=${S('flex:none;display:flex;flex-direction:column;align-items:center;gap:5px;font-family:inherit;font-size:11.5px;font-weight:600;color:#10183F;cursor:pointer;border:0;background:none;padding:0')}>
            <span style=${S('width:58px;height:58px;border-radius:50%;border:2px dashed rgba(16,24,63,.25);display:flex;align-items:center;justify-content:center;box-sizing:border-box')}>${Ico('M12 5v14M5 12h14', 22, '#10183F', 2.2)}</span>Add</button>
          ${(v.storyPeople || []).map(person)}</div>`}
        ${!v.frSetup && html`<div role="tablist" aria-label="Show" style=${S('margin:19px 16px 0;display:flex;padding:3px;border-radius:999px;background:#EAECF2')}>${tab('feed', 'Activity')}${tab('people', 'Friends · ' + v.frCount)}${tab('circles', 'Circles')}</div>`}
        <div style=${S('margin:16px 16px 0;display:flex;flex-direction:column;gap:12px')}>${body}</div>
      </div>
    </div>
  </section>`;
}

// ── Creator Guides (src/guides.js). Screens follow the canvas: Guide A (guide page), B (Make A Guide), C (creator page),
// D (Plans → Guides). Free for now; paid guides arrive Jan 1, 2027.
const GLC = 'background:rgba(255,255,255,.58);-webkit-backdrop-filter:blur(22px) saturate(1.8);backdrop-filter:blur(22px) saturate(1.8);border:1px solid rgba(255,255,255,.8);box-shadow:0 10px 30px rgba(16,24,63,.12),inset 0 1px 0 rgba(255,255,255,.9)';
const GLD = 'background:rgba(16,24,63,.32);-webkit-backdrop-filter:blur(18px) saturate(1.6);backdrop-filter:blur(18px) saturate(1.6);border:1px solid rgba(255,255,255,.28)';
// A soft blurred copy of the cover behind the lower half, so the glass rows have color to frost.
const gdGlow = (src, top) => src ? html`<div aria-hidden="true" style=${S(`position:absolute;top:${top};left:-40px;right:-40px;bottom:-40px;overflow:hidden;pointer-events:none;-webkit-mask-image:linear-gradient(transparent,#000 140px);mask-image:linear-gradient(transparent,#000 140px)`)}><img src=${src} alt="" style=${S('width:100%;height:100%;object-fit:cover;filter:blur(46px) saturate(1.4);opacity:.4')}/></div>` : null;
const gdThumbG = (src, emoji, px) => html`<span style=${S(`width:${px}px;height:${px}px;flex:none;border-radius:${px > 50 ? 14 : 13}px;overflow:hidden;background:#EEF1FC;display:flex;align-items:center;justify-content:center;font-size:20px`)}>${src ? html`<img src=${src} alt="" onError=${e => { e.currentTarget.style.display = 'none'; }} style=${S('width:100%;height:100%;object-fit:cover')}/>` : (emoji || '📍')}</span>`;
const GD_ROW = 'display:flex;align-items:center;gap:12px;padding:10px;background:#FFFFFF;border:1px solid rgba(16,24,63,.08);border-radius:16px';
const gdThumb = (src, emoji) => html`<span style=${S('width:44px;height:44px;flex:none;border-radius:12px;overflow:hidden;background:#EEF1FC;display:flex;align-items:center;justify-content:center;font-size:20px')}>${src ? html`<img src=${src} alt="" onError=${e => { e.currentTarget.style.display = 'none'; }} style=${S('width:100%;height:100%;object-fit:cover')}/>` : (emoji || '📍')}</span>`;
const gdRow = (key, thumb, title, sub, onClick, extra) => html`<button key=${key} onClick=${onClick} style=${S(GD_ROW + ';width:100%;text-align:left;font-family:inherit;color:#10183F;cursor:pointer' + (extra || ''))}>${thumb}<span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:1px')}><span style=${S('font-size:14.5px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap')}>${title}</span><span style=${S('font-size:12px;font-weight:600;color:#5A6285;overflow:hidden;text-overflow:ellipsis;white-space:nowrap')}>${sub}</span></span></button>`;
const gdCard = g => html`<button key=${g.key} onClick=${g.open} style=${S('background:#FFFFFF;border:1px solid rgba(16,24,63,.08);border-radius:18px;overflow:hidden;display:flex;flex-direction:column;padding:0;text-align:left;font-family:inherit;color:#10183F;cursor:pointer')}>
  <div style=${S('height:104px;position:relative;width:100%;background:#EEF1FC')}>${g.cover && html`<img src=${g.cover} alt="" style=${S('width:100%;height:100%;object-fit:cover;display:block')}/>`}<span style=${S(`position:absolute;top:8px;left:8px;padding:3px 9px;border-radius:999px;background:${g.free ? '#1E9E5A' : '#FFC425'};color:${g.free ? '#FFFFFF' : '#10183F'};font-size:11.5px;font-weight:700`)}>${g.price}</span></div>
  <div style=${S('padding:9px 10px 11px;display:flex;flex-direction:column;gap:2px')}><span style=${S('font-size:13.5px;font-weight:700;line-height:1.25')}>${g.title}</span><span style=${S('font-size:11.5px;font-weight:600;color:#5A6285')}>${g.n} Spots${g.by ? ' · ' + g.by : ''}</span></div></button>`;
// Picked for You: a wider card in a sideways row, with why it was picked under the title.
const gdRec = g => html`<button key=${g.key} onClick=${g.open} style=${S(`flex:none;width:228px;scroll-snap-align:start;border-radius:22px;overflow:hidden;background:#FFFFFF;border:1px solid rgba(16,24,63,.08);box-shadow:0 8px 22px rgba(16,24,63,.1);display:flex;flex-direction:column;padding:0;text-align:left;font-family:inherit;color:#10183F;cursor:pointer`)}>
  <div style=${S('height:132px;position:relative;width:100%;background:#EEF1FC')}>${g.cover && html`<img src=${g.cover} alt="" style=${S('width:100%;height:100%;object-fit:cover;display:block')}/>`}
    <span aria-hidden="true" style=${S('position:absolute;inset:0;background:linear-gradient(to top,rgba(10,15,46,.72),rgba(10,15,46,0) 58%)')}></span>
    <span style=${S(`position:absolute;top:9px;left:9px;padding:3px 9px;border-radius:999px;background:${g.free ? '#1E9E5A' : '#FFC425'};color:${g.free ? '#FFFFFF' : '#10183F'};font-size:11.5px;font-weight:700`)}>${g.price}</span>
    <span style=${S('position:absolute;left:11px;right:11px;bottom:9px;color:#FFFFFF;font-size:15.5px;font-weight:800;line-height:1.2;letter-spacing:-.01em;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden')}>${g.title}</span></div>
  <div style=${S('padding:9px 11px 11px;display:flex;flex-direction:column;gap:3px;min-width:0')}>
    <span style=${S('display:flex;align-items:center;gap:5px;font-size:12px;font-weight:700;color:#1B3DB8;min-width:0')}>${Ico(SPARK, 12, '#1B3DB8', 2)}<span style=${S('white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${g.why}</span></span>
    <span style=${S('font-size:11.5px;font-weight:600;color:#5A6285;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${[g.n + ' Spots', g.by, g.city].filter(Boolean).join(' · ')}</span></div></button>`;
const gdBack = (onClick, light) => html`<button onClick=${onClick} aria-label="Back" style=${S(`width:40px;height:40px;border-radius:50%;border:0;background:${light ? 'rgba(255,255,255,.9)' : '#FFFFFF'};${light ? '' : 'box-shadow:0 2px 8px rgba(16,24,63,.1);'}display:flex;align-items:center;justify-content:center;padding:0;cursor:pointer`)}>${Ico('M15 6l-6 6 6 6', 20, '#10183F', 2.2)}</button>`;
const gdMore = (onClick, light) => html`<button onClick=${onClick} aria-label="More" style=${S(`width:40px;height:40px;border-radius:50%;border:0;background:${light ? 'rgba(255,255,255,.9)' : '#FFFFFF'};${light ? '' : 'box-shadow:0 2px 8px rgba(16,24,63,.1);'}display:flex;align-items:center;justify-content:center;padding:0;cursor:pointer`)}><svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="2" fill="#10183F"/><circle cx="12" cy="12" r="2" fill="#10183F"/><circle cx="19" cy="12" r="2" fill="#10183F"/></svg></button>`;
const gdSheet = (close, label, body) => html`<div onClick=${close} style=${S('position:absolute;inset:0;z-index:30;background:rgba(16,24,63,.35)')}></div>
  <div ref=${dragDown(close)} role="dialog" aria-label=${label} style=${S(`position:absolute;left:0;right:0;bottom:0;z-index:31;max-height:78%;overflow-y:auto;background:#FFFFFF;border-radius:26px 26px 0 0;padding:10px 16px ${B(18)};display:flex;flex-direction:column;gap:10px;box-shadow:0 -8px 30px rgba(16,24,63,.18);color:#10183F`)}>
    <span aria-hidden="true" style=${S('align-self:center;width:38px;height:5px;border-radius:999px;background:#D9DCE6')}></span>${body}</div>`;
const gdBtn = (label, onClick, kind) => html`<button onClick=${onClick} style=${S(`height:48px;border-radius:999px;border:${kind === 'line' ? '1px solid rgba(16,24,63,.14)' : '0'};background:${kind === 'line' ? '#FFFFFF' : kind === 'red' ? '#FBE6E6' : kind === 'plain' ? 'transparent' : '#1B3DB8'};color:${kind === 'red' ? '#C22A2A' : kind === 'line' || kind === 'plain' ? '#10183F' : '#FFFFFF'};font-family:inherit;font-size:15px;font-weight:700;cursor:pointer;padding:0 18px`)}>${label}</button>`;

// Creator payouts, only for Kotis (GUIDES_ADMIN): the month's draft from the 15th, Stripe's balance, and Send.
function GuideAdmin(a) {
  return html`<div style=${S('margin-top:10px;border-radius:20px;background:#FFFFFF;border:1.5px solid rgba(27,61,184,.25);padding:14px;display:flex;flex-direction:column;gap:8px')}>
    <div style=${S('display:flex;justify-content:space-between;align-items:baseline')}><span style=${S('font-size:16px;font-weight:700')}>Creator Payouts</span><span style=${S('font-size:11.5px;font-weight:600;color:#5A6285')}>Only You See This</span></div>
    <span style=${S('font-size:13px;font-weight:500;color:#5A6285')}>Stripe Balance ${a.balance}${a.last ? ' · Last Sent ' + a.last : ''}</span>
    ${a.draft ? html`<span style=${S('font-size:14px;font-weight:700')}>${a.draft.total} for ${a.draft.date}</span>
      ${a.draft.empty ? html`<span style=${S('font-size:13px;color:#5A6285')}>No Creator Is Owed $10 or More This Month.</span>` : a.draft.items.map(i => html`<div key=${i.key} style=${S('display:flex;justify-content:space-between;font-size:13.5px;font-weight:600')}><span>${i.who}</span><span style=${S(i.status === 'sent' ? 'color:#1E9E5A' : i.status === 'failed' ? 'color:#C22A2A' : '')}>${i.amount}${i.status === 'sent' ? ' · Sent' : i.status === 'failed' ? ' · Failed' : ''}</span></div>`)}
      ${a.short && html`<span style=${S('font-size:12.5px;font-weight:600;color:#C22A2A;line-height:1.4')}>Add Money to Your Stripe Balance First: Stripe → Balances → Add Funds.</span>`}
      ${!a.draft.empty && (a.ask ? html`<div style=${S('display:flex;gap:8px')}>${gdBtn('Cancel', a.cancel, 'line')}<button onClick=${a.send} disabled=${a.busy} style=${S('flex:1;height:48px;border-radius:999px;border:0;background:#1B3DB8;color:#FFFFFF;font-family:inherit;font-size:15px;font-weight:700;cursor:pointer')}>${a.busy ? 'Sending…' : 'Send ' + a.draft.total}</button></div>`
        : gdBtn('Send Payouts', a.askSend))}` : html`<span style=${S('font-size:13px;color:#5A6285')}>The Next Draft Appears on the 15th.</span>`}
    <button onClick=${a.build} disabled=${a.busy} style=${S('align-self:flex-start;border:0;background:none;padding:0;font-family:inherit;font-size:12.5px;font-weight:700;color:#1B3DB8;cursor:pointer')}>${a.busy ? 'Working…' : 'Rebuild Draft Now'}</button>
  </div>`;
}

// Plans → Guides (Guide D): your creator card, the guides you made, the ones you got, and new guides to try.
// The paid-guide price wheel: scrolls up and down and snaps to each price, like the iPhone's own pickers.
const WHEEL_ROW = 38;
const priceWheel = e => html`<div style=${S('position:relative;height:' + WHEEL_ROW * 5 + 'px;margin:2px 0')}>
  <div style=${S(`position:absolute;left:0;right:0;top:${WHEEL_ROW * 2}px;height:${WHEEL_ROW}px;border-radius:12px;background:#FFF4D1;pointer-events:none`)}></div>
  <div class="noscroll" data-nodrag role="listbox" aria-label="Price"
    ref=${el => { if (el && el.__idx !== e.priceIdx && !el.__moving) { el.__idx = e.priceIdx; el.scrollTop = e.priceIdx * WHEEL_ROW; } }}
    onScroll=${ev => { const el = ev.currentTarget; el.__moving = 1; clearTimeout(el.__t); el.__t = setTimeout(() => { el.__moving = 0; const i = Math.round(el.scrollTop / WHEEL_ROW); el.__idx = i; e.setPriceIdx(i); }, 120); }}
    style=${S(`position:relative;height:100%;overflow-y:auto;scroll-snap-type:y mandatory;overscroll-behavior:contain;-webkit-mask-image:linear-gradient(to bottom,transparent,#000 35%,#000 65%,transparent);mask-image:linear-gradient(to bottom,transparent,#000 35%,#000 65%,transparent)`)}>
    <div style=${S(`height:${WHEEL_ROW * 2}px`)}></div>
    ${e.priceList.map((label, i) => html`<div key=${label} role="option" aria-selected=${i === e.priceIdx}
      onClick=${ev => ev.currentTarget.parentNode.scrollTo({ top: i * WHEEL_ROW, behavior: 'smooth' })}
      style=${S(`height:${WHEEL_ROW}px;scroll-snap-align:center;display:flex;align-items:center;justify-content:center;font-size:${i === e.priceIdx ? 21 : 17}px;font-weight:${i === e.priceIdx ? 800 : 600};color:${i === e.priceIdx ? '#10183F' : '#8A8FA8'};cursor:pointer`)}>${label}</div>`)}
    <div style=${S(`height:${WHEEL_ROW * 2}px`)}></div>
  </div>
</div>`;

// Plans → Guides (Your Guides G3): the blue glass earnings card, Made By You / Guides You Got, then Guides To Try.
const GD_BLOBS_ = () => html`<div aria-hidden="true" style=${S('position:absolute;inset:0;overflow:hidden;background:#F7F7F8;pointer-events:none')}>
  <div style=${S(`position:absolute;top:-60px;left:-80px;width:300px;height:300px;border-radius:50%;background:#FFD970;filter:blur(70px);opacity:${FD(.7, .22)}`)}></div>
  <div style=${S(`position:absolute;top:260px;right:-120px;width:320px;height:320px;border-radius:50%;background:#7C95FF;filter:blur(80px);opacity:${FD(.45, .3)}`)}></div>
  <div style=${S(`position:absolute;bottom:-80px;left:-40px;width:300px;height:280px;border-radius:50%;background:#FFB3C7;filter:blur(80px);opacity:${FD(.45, .16)}`)}></div></div>`;
const GD_BLUE = 'position:relative;overflow:hidden;border-radius:26px;padding:16px;color:#FFFFFF;background:linear-gradient(135deg,rgba(27,61,184,.82),rgba(16,24,63,.78));-webkit-backdrop-filter:blur(22px) saturate(1.6);backdrop-filter:blur(22px) saturate(1.6);border:1px solid rgba(255,255,255,.3);box-shadow:0 14px 34px rgba(16,24,63,.25),inset 0 1px 0 rgba(255,255,255,.35)';
const gdGlowY = html`<div aria-hidden="true" style=${S('position:absolute;top:-50px;right:-40px;width:160px;height:160px;border-radius:50%;background:#FFC425;filter:blur(50px);opacity:.35;pointer-events:none')}></div>`;
const gdGlassRow = (key, cover, title, line, right, onClick) => html`<button key=${key} onClick=${onClick} style=${S(`display:flex;align-items:center;gap:12px;padding:9px;border-radius:18px;${GLC};width:100%;text-align:left;font-family:inherit;color:#10183F;cursor:pointer`)}>
  ${gdThumbG(cover, '', 48)}<span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:1px')}><span style=${S('font-size:14.5px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${title}</span><span style=${S('font-size:12px;font-weight:600;color:#4A5275;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${line}</span></span>
  ${right ? html`<span style=${S('flex:none;font-size:15px;font-weight:800;font-variant-numeric:tabular-nums')}>${right}</span>` : null}</button>`;
// Guides search results: creators first, then guides.
const gdFound = k => html`${k.creators.length > 0 && html`<span style=${S('font-size:16px;font-weight:700;margin-top:6px')}>Creators</span>
    ${k.creators.map(c => html`<button key=${c.key} onClick=${c.open} style=${S(`display:flex;align-items:center;gap:12px;padding:9px 14px 9px 9px;border-radius:18px;${GLC};width:100%;text-align:left;font-family:inherit;color:#10183F;cursor:pointer`)}>
      ${Avatar(c.avatar, c.initial, 48, '#1B3DB8', 'flex:none;font-size:19px;font-weight:700')}<span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:2px')}><span style=${S('font-size:15px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap')}>${RAW(c.name)}</span>${c.handle && html`<span style=${S('font-size:12.5px;font-weight:600;color:#4A5275;overflow:hidden;text-overflow:ellipsis;white-space:nowrap')}>${RAW(c.handle)}</span>`}</span>${Ico('M9 6l6 6-6 6', 16, '#5A6285', 2.4)}</button>`)}`}
  ${k.guides.length > 0 && html`<span style=${S('font-size:16px;font-weight:700;margin-top:6px')}>Guides</span><div style=${S('display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px')}>${k.guides.map(gdCard)}</div>`}
  <div role="status" style=${S('text-align:center;font-size:13px;font-weight:600;color:#4A5275')}>${k.finding ? html`<span style=${S('display:block;padding:10px 0')}>Searching All Guides…</span>`
    : k.failed ? html`<span style=${S('display:block;padding:10px 0')}>Couldn’t Search All Guides. Check Your Connection?</span>`
    : !k.guides.length && !k.creators.length ? html`<span style=${S('display:flex;flex-direction:column;gap:8px;padding:36px 20px')}><span style=${S('font-size:20px;font-weight:700;color:#10183F')}>No Matches Yet</span><span style=${S('font-size:14px;font-weight:500;line-height:1.45')}>Try another guide name or creator.</span></span>` : null}</div>`;
function GuidesScreen(v) {
  const c = v.guideCreator, e = v.guideEarn, p = v.guidePay, creator = c && !c.pending, seg = v.guideSeg;
  const stat = (n, l) => html`<span key=${l} style=${S('display:flex;flex-direction:column;align-items:center;text-align:center')}><b style=${S('font-size:17px;font-variant-numeric:tabular-nums')}>${n}</b><span style=${S('font-size:11.5px;font-weight:600;opacity:.8')}>${l}</span></span>`;
  const glassBtn = (label, onClick, yellow) => html`<button onClick=${onClick} disabled=${p && p.busy} style=${S(`flex:none;height:32px;padding:0 12px;border-radius:999px;border:${yellow ? '0' : '1px solid rgba(255,255,255,.5)'};background:${yellow ? '#FFC425' : 'rgba(255,255,255,.18)'};color:${yellow ? '#10183F' : '#FFFFFF'};font-family:inherit;font-size:12.5px;font-weight:700;cursor:pointer`)}>${label}</button>`;
  const segBtn = (k, l) => html`<button key=${k} role="tab" aria-selected=${seg === k} onClick=${() => v.setGuideSeg(k)} style=${S(`flex:1;height:34px;border-radius:999px;border:0;background:${seg === k ? '#FFFFFF' : 'transparent'};box-shadow:${seg === k ? '0 2px 6px rgba(16,24,63,.12)' : 'none'};color:#10183F;font-family:inherit;font-size:13.5px;font-weight:${seg === k ? 700 : 600};cursor:pointer`)}>${l}</button>`;
  const got = html`${v.guideGot.map(g => gdGlassRow(g.key, g.cover, g.title, [g.by && 'By ' + g.by, g.price].filter(Boolean).join(' · '), '', g.open))}
    ${v.guideGot.length ? html`<div style=${S('display:flex;justify-content:center')}><button onClick=${v.guideAddAllGot} style=${S(`height:40px;padding:0 16px;border-radius:999px;${GLC};color:#1B3DB8;font-family:inherit;font-size:13.5px;font-weight:700;cursor:pointer`)}>${v.guideGotOn ? 'See on Map' : 'Add All ' + v.guideGotSpots + ' to My Map'}</button></div>`
      : html`<span style=${S('font-size:13px;font-weight:500;color:#5A6285;text-align:center')}>Guides You Get Show Up Here.</span>`}`;
  return html`
  <div data-screen-label="Guides" style=${S(`position:absolute;inset:0;--tt:0px;display:${v.guidesDisplay};color:#10183F`)}>
    ${GD_BLOBS_()}
    <div class="noscroll" style=${S('position:absolute;inset:0;overflow-y:auto;-webkit-overflow-scrolling:touch')}>
      <div style=${S(`max-width:560px;margin:0 auto;padding:${T(166)} 16px ${B(40)};display:flex;flex-direction:column;gap:10px`)}>
        ${v.guideSetup === 'missing' ? html`<div style=${S(GD_ROW + ';flex-direction:column;align-items:flex-start;gap:4px;padding:14px')}><b>Guides Need One Setup Step</b><span style=${S('font-size:13px;color:#5A6285')}>Run supabase/guides.sql in Supabase → SQL Editor.</span></div>` : null}
        ${v.guideSetup !== 'missing' && gpSearch(v.guideSearch, 'flex:none')}
        ${v.guideSearch.on ? gdFound(v.guideSearch) : html`
        ${v.guideRecs.length > 0 && html`<div style=${S('display:flex;justify-content:space-between;align-items:baseline')}><span style=${S('font-size:20px;font-weight:800;letter-spacing:-.02em')}>Guides Picked for You</span></div>
        <div class="noscroll" style=${S('display:flex;gap:10px;overflow-x:auto;scroll-snap-type:x mandatory;scroll-padding:0 16px;margin:0 -16px;padding:2px 16px 6px')}>${v.guideRecs.map(gdRec)}</div>`}
        ${creator ? html`<div style=${S(GD_BLUE + ';display:flex;flex-direction:column;gap:12px')}>${gdGlowY}
          <div style=${S('position:relative;display:flex;align-items:flex-start')}><span style=${S('flex:1;display:flex;flex-direction:column;gap:2px')}><span style=${S('font-size:13px;font-weight:600;opacity:.85')}>You Earned in ${e.month}</span><span style=${S('font-size:34px;font-weight:800;letter-spacing:-.02em;font-variant-numeric:tabular-nums')}>${e.total}</span></span>
            ${e.change != null && html`<span style=${S(`padding:5px 10px;border-radius:999px;background:${e.change >= 0 ? 'rgba(120,230,160,.22)' : 'rgba(255,150,150,.22)'};color:${e.change >= 0 ? '#B9F5CE' : '#FFD0D0'};font-size:12px;font-weight:700`)}>${e.change >= 0 ? '+' : ''}${e.change}%</span>`}</div>
          ${e.bars.length > 0 && html`<div style=${S('position:relative;display:flex;gap:8px;align-items:flex-end;height:82px')}>${e.bars.map(b => html`<span key=${b.m} style=${S('flex:1;display:flex;flex-direction:column;align-items:center;gap:4px')}><span style=${S(`width:100%;height:${b.h}px;border-radius:7px;background:${b.now ? '#FFC425' : 'rgba(255,255,255,.22)'}`)}></span><span style=${S(`font-size:10.5px;font-weight:${b.now ? 700 : 600};color:${b.now ? '#FFFFFF' : 'rgba(255,255,255,.75)'}`)}>${b.m}</span></span>`)}</div>`}
          <div style=${S('position:relative;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));padding-top:10px;border-top:1px solid rgba(255,255,255,.18)')}>${stat(e.sold, 'Sold')}${stat(e.saves, 'Saves')}${stat(e.followers, 'Followers')}</div>
          <div style=${S('position:relative;display:flex;align-items:center;gap:8px;padding:8px 8px 8px 12px;border-radius:16px;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.2)')}>
            ${!p || !p.on ? html`<span style=${S('flex:1;font-size:12.5px;font-weight:600;opacity:.9;line-height:1.35')}>Paid Guides Open Jan 1.</span>`
            : p.ready ? html`<span style=${S('flex:1;font-size:12.5px;font-weight:600;opacity:.9;line-height:1.35')}>${p.next ? html`Next Payout <b>${p.next}</b> · To Your Bank Through Stripe` : 'Payouts Go to Your Bank Through Stripe, Monthly.'}</span>${glassBtn('Payouts', p.dash)}`
            : html`<span style=${S('flex:1;font-size:12.5px;font-weight:600;opacity:.9;line-height:1.35')}>To Sell Guides, Tell Stripe Where to Send Your Money.</span>${glassBtn(p.busy ? 'Opening…' : p.started ? 'Finish Setup' : 'Set Up Payouts', p.start, true)}`}</div></div>
          <div role="tablist" style=${S(`display:flex;padding:3px;border-radius:999px;${GLC}`)}>${segBtn('mine', 'Made by You · ' + v.guideMine.length)}${segBtn('got', 'Guides You Got · ' + v.guideGot.length)}</div>
          ${seg === 'mine' ? html`${v.guideMine.map(g => gdGlassRow(g.key, g.cover, g.title, g.line, g.amount, g.open))}
            <button onClick=${v.guideNew} style=${S('height:46px;border-radius:999px;border:1.5px dashed rgba(27,61,184,.4);background:rgba(255,255,255,.4);color:#1B3DB8;font-family:inherit;font-size:14.5px;font-weight:700;cursor:pointer')}>+ Make a New Guide</button>` : got}`
        : html`${v.guideSignedIn && v.guideSetup !== 'missing' ? html`<div style=${S(GD_BLUE + ';display:flex;flex-direction:column;gap:8px;align-items:flex-start')}>${gdGlowY}
            <span style=${S('position:relative;font-size:17px;font-weight:700')}>${c ? 'You’re on the List' : 'Make Your Own Guides'}</span>
            <span style=${S('position:relative;font-size:13px;font-weight:500;opacity:.85;line-height:1.4')}>${c ? 'We’re Looking at Your Request. You’ll Be Able to Publish Guides Once You’re Approved.' : 'Share Your Favorite Spots as a Guide Anyone Can Follow.'}</span>
            <button onClick=${v.guideApplyStart} style=${S('position:relative;margin-top:4px;height:38px;padding:0 16px;border-radius:999px;border:0;background:#FFC425;color:#10183F;font-family:inherit;font-size:13.5px;font-weight:700;cursor:pointer')}>${c ? 'Edit My Request' : 'Become a Creator'}</button></div>` : null}
          ${v.guideGot.length > 0 && html`<div style=${S('display:flex;justify-content:space-between;align-items:baseline;margin-top:6px')}><span style=${S('font-size:16px;font-weight:700')}>Guides You Got</span><span style=${S('font-size:13px;font-weight:600;color:#5A6285')}>${v.guideGot.length}</span></div>${got}`}`}
        ${v.guideMore.length > 0 && html`<div style=${S('display:flex;justify-content:space-between;align-items:baseline;margin-top:8px')}><span style=${S('font-size:16px;font-weight:700')}>More Guides to Try</span></div>
        <div style=${S('display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px')}>${v.guideMore.map(gdCard)}</div>`}
        ${v.guideAdmin && GuideAdmin(v.guideAdmin)}
        ${!v.guideSetup && !v.guideRecN && !v.guideGot.length && !creator && !I18N.zh && html`<span style=${S('font-size:13px;font-weight:500;color:#5A6285;text-align:center;margin-top:8px')}>New Guides from Creators Will Show Up Here.</span>`}`}
      </div>
    </div>
  </div>`;
}

// A guide (Guide A): cover with the title, the spots in order (tap one for the creator's tip), and the bar at the bottom.
function GuidePage(v) {
  const g = v.guideOpen;
  if (g.loading) return html`<section role="dialog" aria-label="Guide" style=${S(`position:absolute;inset:0;z-index:1000;--tt:0px;background:#F7F7F8;${GRID}`)}><div style=${S(`position:absolute;top:${T(56)};left:16px`)}>${gdBack(g.close)}</div><div style=${S('position:absolute;top:45%;left:0;right:0;text-align:center;font-size:14px;font-weight:600;color:#5A6285')}>Opening the Guide…</div></section>`;
  let lastDay = 0;
  const rows = g.spots.map(p => { const head = g.days > 1 && p.day !== lastDay ? (lastDay = p.day, html`<span key=${'d' + p.day} style=${S('font-size:13px;font-weight:700;color:#5A6285;margin-top:6px')}>Day ${p.day}</span>`) : null;
    return html`${head}<div key=${p.key} style=${S(p.locked ? 'filter:blur(5px);opacity:.55;pointer-events:none' : '')} aria-hidden=${p.locked ? 'true' : undefined}>
      ${gdRow(p.key, gdThumbG(p.photo, p.emoji, 48), p.n + '. ' + (p.locked ? 'Locked Spot' : p.name), p.sub + (p.tip && !p.locked ? (p.open ? '' : ' · Tap for the Tip') : ''), p.toggle, ';' + GLC + ';border-radius:18px;padding:9px')}
      ${p.open && p.tip && html`<div style=${S('margin:6px 0 2px;padding:10px 12px;border-radius:14px;background:#FBF3D9;font-size:13.5px;font-weight:500;line-height:1.45;color:#3C4466;white-space:pre-line')}>${p.tip.trim().split(/(?<=[.!?])\s+(?=\S)/).join('\n')}</div>`}</div>`; });
  const menu = g.menu === 'more' ? gdSheet(() => g.setMenu(''), 'Guide Options', html`
      ${gdBtn('Share This Guide', () => { g.setMenu(''); g.share(); }, 'line')}
      ${g.mine ? html`${gdBtn('Edit Guide', g.edit, 'line')}${gdBtn('Delete Guide', () => g.setMenu('del'), 'red')}` : html`${g.got && g.free && gdBtn('Remove from My Guides', () => { g.setMenu(''); g.drop(); }, 'line')}${!g.got && gdBtn('Not Interested', g.notFor, 'line')}${g.signedIn && gdBtn('Report Guide', () => g.setMenu('report'), 'red')}${g.signedIn && gdBtn('Block ' + g.by, () => g.setMenu('block'), 'red')}`}
      ${gdBtn('Cancel', () => g.setMenu(''), 'plain')}`)
    : g.menu === 'report' ? gdSheet(() => g.setMenu(''), 'Report Guide', html`<div style=${S('font-size:17px;font-weight:700;text-align:center;margin:2px 0 4px')}>What’s Wrong with It?</div>
      ${['Wrong or Closed Spots', 'Copied from Someone Else', 'Spam or Ads', 'Offensive'].map(r => html`<span key=${r} style=${S('display:contents')}>${gdBtn(r, () => g.report(r), 'line')}</span>`)}${gdBtn('Cancel', () => g.setMenu(''), 'plain')}`)
    : g.menu === 'block' ? gdSheet(() => g.setMenu(''), 'Block', html`<div style=${S('font-size:17px;font-weight:700;text-align:center;margin:2px 0')}>Block ${g.by}?</div><div style=${S('font-size:13.5px;color:#5A6285;text-align:center')}>You Won’t See Their Guides or Stories.</div>${gdBtn('Block', g.block, 'red')}${gdBtn('Cancel', () => g.setMenu(''), 'plain')}`)
    : g.menu === 'app' ? gdSheet(() => g.setMenu(''), 'Get the App', html`<div style=${S('font-size:17px;font-weight:700;text-align:center;margin:2px 0')}>Get It in the Spotted In App</div><div style=${S('font-size:13.5px;color:#5A6285;text-align:center;line-height:1.4')}>Paid Guides Can Be Bought in the iPhone and Android Apps for Now. Buying on the Web Is Coming Soon.</div>${gdBtn('OK', () => g.setMenu(''))}`)
    : g.menu === 'del' ? gdSheet(() => g.setMenu(''), 'Delete Guide', html`<div style=${S('font-size:17px;font-weight:700;text-align:center;margin:2px 0')}>Delete This Guide?</div><div style=${S('font-size:13.5px;color:#5A6285;text-align:center')}>People Who Got It Will Lose It Too.</div>${gdBtn('Delete Guide', g.del, 'red')}${gdBtn('Cancel', () => g.setMenu(''), 'plain')}`) : null;
  const bar = g.mine ? ['Your Guide', g.saves + ' ' + (g.saves === 1 ? 'Person Got' : 'People Got') + ' It', 'Share', g.share]
    : g.got ? [g.price, g.free ? 'In Your Guides' : 'Yours to Keep', g.allOn ? 'See on Map' : 'Add All to My Map', g.addAll]
    : g.free ? ['Free', g.spots.length + ' Spots' + (g.days > 1 ? ' · ' + g.days + ' Days' : ''), 'Get This Guide', g.get]
    : [g.price, g.locked ? g.locked + ' More Spot' + (g.locked === 1 ? '' : 's') + ' Unlock' : 'One-Time Purchase', g.buying ? 'Opening…' : 'Get This Guide', g.get];
  return html`
  <section role="dialog" aria-label=${g.title} style=${S(`position:absolute;inset:0;z-index:1000;--tt:0px;background:#F7F7F8;${GRID};color:#10183F;overflow:hidden`)}>
    ${gdGlow(g.cover, 'calc(var(--st) + 254px)')}
    <div class="noscroll" style=${S('position:absolute;inset:0;overflow-y:auto;-webkit-overflow-scrolling:touch')}>
      <div style=${S(`position:relative;height:calc(var(--st) + 284px);overflow:hidden;background:#1B3DB8`)}>
        ${g.cover && html`<img src=${g.cover} alt="Guide Cover" style=${S('width:100%;height:100%;object-fit:cover')}/>`}
        <div style=${S('position:absolute;inset:0;background:linear-gradient(180deg,rgba(10,12,30,.25),rgba(10,12,30,0) 35%,rgba(10,12,30,.78))')}></div>
        <div style=${S('position:absolute;bottom:22px;left:18px;right:18px;color:#FFFFFF;display:flex;flex-direction:column;gap:6px')}>
          <span style=${S('align-self:flex-start;padding:4px 10px;border-radius:999px;background:#FFC425;color:#10183F;font-size:12px;font-weight:700')}>${g.tag}</span>
          <span style=${S('font-size:26px;font-weight:700;letter-spacing:-.02em;line-height:1.1')}>${g.title}</span>
          <button onClick=${g.openCreator} style=${S('align-self:flex-start;display:flex;align-items:center;gap:8px;font-family:inherit;font-size:13px;font-weight:600;color:#FFFFFF;border:0;background:none;padding:0;cursor:pointer')}>${Avatar(g.avatar, g.initial, 26, '#1B3DB8', 'font-size:11px;font-weight:700')}By ${g.by}${g.updated ? ' · Updated ' + g.updated : ''}</button>
        </div>
      </div>
      <div style=${S(`padding:16px 16px ${B(110)};display:flex;flex-direction:column;gap:8px;max-width:560px;margin:0 auto`)}>
        ${g.intro && html`<div style=${S('font-size:13.5px;line-height:1.45;font-weight:500;color:#3C4466;white-space:pre-line')}>${g.intro}</div>`}
        ${rows}
      </div>
    </div>
    <div style=${S(`position:absolute;top:${T(56)};left:16px`)}>${gdBack(g.close, true)}</div>
    <div style=${S(`position:absolute;top:${T(56)};right:16px`)}>${gdMore(() => g.setMenu('more'), true)}</div>
    <div style=${S(`position:absolute;left:16px;right:16px;bottom:${B(12)};max-width:528px;margin:0 auto;border-radius:999px;padding:8px 8px 8px 20px;${GLC};display:flex;align-items:center;gap:10px;z-index:3`)}>
      <span style=${S('flex:1;display:flex;flex-direction:column;min-width:0;line-height:1.15')}><span style=${S('font-size:19px;font-weight:800')}>${bar[0]}</span><span style=${S('font-size:11.5px;font-weight:600;color:#4A5275;overflow:hidden;text-overflow:ellipsis;white-space:nowrap')}>${bar[1]}</span></span>
      <button onClick=${bar[3]} style=${S('flex:none;height:48px;padding:0 22px;border-radius:999px;border:0;background:#1B3DB8;color:#FFFFFF;font-family:inherit;font-size:15.5px;font-weight:700;box-shadow:0 8px 20px rgba(27,61,184,.3);cursor:pointer')}>${bar[2]}</button>
    </div>
    ${menu}
  </section>`;
}

// A creator's page (Creator A): cover that fades out, avatar, Follow, Most Popular in glass, All Guides as glass rows.
function CreatorPage(v) {
  const c = v.creatorOpen;
  const glassBtn = (label, onClick, icon) => html`<button onClick=${onClick} aria-label=${label} style=${S(`width:40px;height:40px;border-radius:50%;${GL};display:flex;align-items:center;justify-content:center;padding:0;cursor:pointer`)}>${icon}</button>`;
  const back = html`<div style=${S(`position:absolute;top:${T(54)};left:16px;z-index:4`)}>${glassBtn('Back', c.close, Ico('M15 6l-6 6 6 6', 20, '#10183F', 2.2))}</div>`;
  if (c.loading) return html`<section role="dialog" aria-label="Creator" style=${S(`position:absolute;inset:0;z-index:1010;--tt:0px;background:#F7F7F8;${GRID}`)}>${back}</section>`;
  const link = Ico('M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1 M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1', 18, '#10183F', 2.2);
  const dots = html`<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="2" fill="#10183F"/><circle cx="12" cy="12" r="2" fill="#10183F"/><circle cx="19" cy="12" r="2" fill="#10183F"/></svg>`;
  const pill = g => html`<span style=${S(`flex:none;padding:4px 10px;border-radius:999px;background:${g.free ? 'rgba(30,158,90,.9)' : '#FFC425'};color:${g.free ? '#FFFFFF' : '#10183F'};font-size:12.5px;font-weight:700`)}>${g.price}</span>`;
  const t = c.top;
  const menu = c.menu === 'more' ? gdSheet(() => c.setMenu(''), 'Creator Options', html`
      ${gdBtn('Share', () => { c.setMenu(''); c.share(); }, 'line')}
      ${!c.self && gdBtn('Block ' + c.handle, () => c.setMenu('block'), 'red')}
      ${gdBtn('Cancel', () => c.setMenu(''), 'plain')}`)
    : c.menu === 'block' ? gdSheet(() => c.setMenu(''), 'Block', html`<div style=${S('font-size:17px;font-weight:700;text-align:center;margin:2px 0')}>Block ${c.handle}?</div><div style=${S('font-size:13.5px;color:#5A6285;text-align:center')}>You Won’t See Their Guides or Stories.</div>${gdBtn('Block', () => { c.setMenu(''); c.block(); }, 'red')}${gdBtn('Cancel', () => c.setMenu(''), 'plain')}`) : null;
  return html`
  <section role="dialog" aria-label=${c.name} style=${S(`position:absolute;inset:0;z-index:1010;--tt:0px;background:#F7F7F8;${GRID};color:#10183F;overflow:hidden`)}>
    ${gdGlow(c.cover, 'calc(var(--st) + 254px)')}
    <div class="noscroll" style=${S('position:absolute;inset:0;overflow-y:auto;-webkit-overflow-scrolling:touch')}>
      <div style=${S('position:relative;min-height:100%')}>
        <div aria-hidden="true" style=${S('position:absolute;top:0;left:0;right:0;height:calc(var(--st) + 224px);overflow:hidden;background:#1B3DB8;-webkit-mask-image:linear-gradient(#000 45%,rgba(0,0,0,.55) 68%,transparent);mask-image:linear-gradient(#000 45%,rgba(0,0,0,.55) 68%,transparent)')}>${c.cover && html`<img src=${c.cover} alt="" style=${S('width:100%;height:100%;object-fit:cover')}/>`}</div>
        <div style=${S(`position:relative;max-width:560px;margin:0 auto;padding:${T(150)} 16px ${B(40)};display:flex;flex-direction:column`)}>
          <div style=${S('display:flex;align-items:flex-end;justify-content:space-between;gap:8px')}>
            ${Avatar(c.avatar, c.initial, 80, '#1B3DB8', 'font-size:34px;font-weight:700;border:2px solid #FFFFFF;box-shadow:0 4px 12px rgba(16,24,63,.2);box-sizing:border-box')}
            <div style=${S('display:flex;gap:8px;padding-bottom:10px')}>
              ${!c.self && html`<button onClick=${c.follow} style=${S(`height:40px;padding:0 24px;border-radius:999px;border:${c.following ? '1px solid rgba(16,24,63,.14)' : '0'};background:${c.following ? '#FFFFFF' : '#1B3DB8'};color:${c.following ? '#10183F' : '#FFFFFF'};font-family:inherit;font-size:14px;font-weight:700;cursor:pointer`)}>${c.following ? 'Following' : 'Follow'}</button>`}
              <button onClick=${c.share} aria-label="Share" style=${S('width:40px;height:40px;border-radius:50%;border:1px solid rgba(16,24,63,.14);background:#FFFFFF;display:flex;align-items:center;justify-content:center;padding:0;cursor:pointer')}>${link}</button>
            </div>
          </div>
          <span style=${S('font-size:23px;font-weight:800;margin-top:14px')}>${c.name}</span>
          <span style=${S('font-size:13.5px;font-weight:600;color:#5A6285;margin-top:4px')}>${c.handle}${c.bio ? ' · ' + c.bio : ''}</span>
          <div style=${S('display:flex;gap:16px;margin-top:8px;font-size:13px;font-weight:600;color:#5A6285')}>${c.stats.map(([n, l]) => html`<span key=${l}><b style=${S('color:#10183F;font-variant-numeric:tabular-nums')}>${n}</b> ${l}</span>`)}</div>
          ${t ? html`
            <span style=${S('font-size:16px;font-weight:700;margin-top:26px')}>Most Popular</span>
            <button onClick=${t.open} style=${S('margin-top:10px;position:relative;height:180px;border-radius:24px;overflow:hidden;padding:0;border:1px solid rgba(255,255,255,.8);box-shadow:0 10px 30px rgba(16,24,63,.14);background:#1B3DB8;text-align:left;font-family:inherit;cursor:pointer')}>
              ${t.cover && html`<img src=${t.cover} alt="" style=${S('width:100%;height:100%;object-fit:cover;display:block')}/>`}
              <span style=${S(`position:absolute;top:12px;left:12px;padding:4px 10px;border-radius:999px;background:${t.free ? '#1E9E5A' : '#FFC425'};color:${t.free ? '#FFFFFF' : '#10183F'};font-size:12.5px;font-weight:700`)}>${t.price}</span>
              <span style=${S(`position:absolute;left:10px;right:10px;bottom:10px;border-radius:18px;padding:10px 12px;color:#FFFFFF;display:flex;flex-direction:column;gap:2px;${GLD}`)}><span style=${S('font-size:17px;font-weight:800;overflow:hidden;text-overflow:ellipsis;white-space:nowrap')}>${t.title}</span><span style=${S('font-size:12.5px;font-weight:600;opacity:.92')}>${t.n} Spots${t.got ? ' · ' + guideCount(t.got) + ' Got It' : ''}</span></span>
            </button>
            ${c.rest.length > 0 && html`<span style=${S('font-size:16px;font-weight:700;margin-top:18px')}>All Guides</span>
            <div style=${S('margin-top:10px;display:flex;flex-direction:column;gap:10px')}>${c.rest.map(g => html`<button key=${g.key} onClick=${g.open} style=${S(`display:flex;align-items:center;gap:12px;padding:10px;border-radius:20px;${GLC};text-align:left;font-family:inherit;color:#10183F;cursor:pointer`)}>
              ${gdThumbG(g.cover, '', 60)}
              <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:2px')}><span style=${S('font-size:15px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${g.title}</span><span style=${S('font-size:12.5px;font-weight:600;color:#4A5275;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${g.n} Spots${g.area ? ' · ' + g.area : ''}</span></span>
              ${pill(g)}</button>`)}</div>`}`
          : html`<div style=${S('margin-top:40px;text-align:center;font-size:13.5px;font-weight:600;color:#5A6285')}>No Guides Yet.</div>`}
        </div>
      </div>
    </div>
    ${back}
    <div style=${S(`position:absolute;top:${T(54)};right:16px;z-index:4`)}>${glassBtn('More', () => c.setMenu('more'), dots)}</div>
    ${menu}
  </section>`;
}

// Add Spots, from Make A Guide's Spots step: like Explore's results, with a search, filters, and List or Map.
const gpAdd = (r, px) => html`<span aria-hidden="true" style=${S(`width:${px}px;height:${px}px;flex:none;border-radius:50%;display:flex;align-items:center;justify-content:center;background:${r.on ? '#1B3DB8' : FD('rgba(27,61,184,.1)', 'rgba(143,166,255,.16)')};color:${r.on ? '#FFFFFF' : FD('#1B3DB8', '#8FA6FF')};opacity:${r.wait ? .4 : 1}`)}>${Ico(r.on ? 'M5 12.5l4.5 4.5L19 7.5' : 'M12 5v14M5 12h14', Math.round(px * .5), 'currentColor', 2.6)}</span>`;
const gpThumb = (r, px) => html`<span style=${S(`position:relative;width:${px}px;height:${px}px;flex:none;border-radius:14px;overflow:hidden;background:${r.col};color:${r.fg};display:flex;align-items:center;justify-content:center`)}>${CatIcon(r.emoji, Math.round(px * .42), r.fg)}${Photo(r.photo)}</span>`;
const gpRow = (r, go) => html`<button key=${r.key} onClick=${go || r.toggle} disabled=${r.wait} aria-pressed=${go ? null : r.on} aria-label=${(go ? 'Show ' : r.on ? 'Remove ' : 'Add ') + r.name} style=${S(`flex:none;width:100%;display:flex;align-items:center;gap:12px;padding:9px 12px 9px 9px;border-radius:20px;border:1.5px solid ${r.on ? '#1B3DB8' : 'rgba(16,24,63,.08)'};background:#FFFFFF;text-align:left;font-family:inherit;color:#10183F;cursor:pointer`)}>
  ${gpThumb(r, 54)}<span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:2px')}><span style=${S('font-size:15.5px;font-weight:700;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${RAW(r.name)}</span><span style=${S('font-size:12.5px;font-weight:600;color:#4A5275;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${r.sub}</span></span>${gpAdd(r, 34)}</button>`;
const gpChip = c => html`<button key=${c.key} onClick=${c.go} aria-pressed=${!!c.on} style=${S(`flex:none;height:36px;padding:0 13px;border-radius:999px;cursor:pointer;font-family:inherit;font-size:13.5px;font-weight:650;display:flex;align-items:center;gap:7px;white-space:nowrap;border:1px solid ${c.on ? 'transparent' : 'rgba(16,24,63,.12)'};background:${c.on ? '#10183F' : 'rgba(255,255,255,.7)'};color:${c.on ? '#FFFFFF' : '#10183F'}`)}>${c.col ? html`<span style=${S(`width:9px;height:9px;flex:none;border-radius:50%;background:${c.col}`)}></span>` : ''}${c.label}${c.n != null && html`<span style=${S('font-size:11.5px;font-weight:600;opacity:.65')}>${c.n}</span>`}</button>`;
const gpLabel = (t, n) => html`<span style=${S('display:flex;justify-content:space-between;align-items:baseline;padding:4px 4px 0;font-size:13px;font-weight:700;color:#4A5275')}><span>${t}</span>${n != null && html`<span style=${S('font-weight:600')}>${n}</span>`}</span>`;
const gpSearch = (k, extra) => html`<label style=${S(`height:46px;border-radius:999px;background:rgba(255,255,255,.85);border:1px solid rgba(16,24,63,.1);display:flex;align-items:center;gap:10px;padding:0 6px 0 16px;box-sizing:border-box;${extra || ''}`)}>${Ico('M11 4a7 7 0 1 0 0 14a7 7 0 0 0 0-14z M20 20l-4-4', 18, '#4A5275', 2.4)}
    <input value=${k.q} onInput=${k.onQ} placeholder=${k.ph} aria-label=${k.ph} enterkeyhint="search" onKeyDown=${e => { if (e.key === 'Enter') e.currentTarget.blur(); }} autocomplete="off" style=${S('flex:1;min-width:0;border:0;background:transparent;font-family:inherit;font-size:16px;font-weight:500;color:#10183F;outline:none')}/>
    ${k.q && html`<button onClick=${k.clearQ} aria-label="Clear Search" style=${S('width:32px;height:32px;flex:none;border-radius:50%;border:0;background:rgba(16,24,63,.07);color:#10183F;cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0')}>${Ico(X_D, 14, 'currentColor', 2.6)}</button>`}</label>`;
const gpChips = k => html`<div class="noscroll" style=${S('display:flex;gap:6px;overflow-x:auto;margin:0 -12px;padding:0 12px')}>
    <button onClick=${k.openFilt} aria-label="Filters" style=${S(`flex:none;height:36px;padding:0 13px;border-radius:999px;border:0;background:#1B3DB8;color:#FFFFFF;font-family:inherit;font-size:13.5px;font-weight:650;display:flex;align-items:center;gap:7px;cursor:pointer`)}>${Ico('M4 7h16M7 12h10M10 17h4', 15, 'currentColor', 2.4)}${k.filtN ? k.filtN : 'Filters'}</button>
    ${gpChip({ key: 'all', label: 'All', n: k.allN, on: k.allCats, go: k.clearCats })}${k.cats.map(gpChip)}</div>`;
const gpNews = (k, go) => html`${k.news.length > 0 && html`${gpLabel('More Places')}${k.news.map(r => gpRow(r, go && !r.on ? r.show : null))}`}
    ${k.finding && !k.news.length && html`<span role="status" style=${S('text-align:center;font-size:13px;font-weight:600;color:#4A5275;padding:10px 0')}>Looking for More Places…</span>`}`;
const gpDone = (e, k) => html`<button onClick=${k.back} style=${S('width:100%;height:52px;border-radius:999px;border:0;background:#1B3DB8;color:#FFFFFF;font-family:inherit;font-size:16px;font-weight:700;box-shadow:0 10px 24px rgba(27,61,184,.32);cursor:pointer')}>${k.n ? k.n + (k.n === 1 ? ' Spot' : ' Spots') + ' · Done' : 'Done'}</button>`;
const gpFilters = k => gdSheet(k.closeFilt, 'Filters', html`<div style=${S('display:flex;align-items:center;justify-content:space-between')}><span style=${S('font-size:20px;font-weight:700;letter-spacing:-.02em')}>Filter Your Spots</span>${k.filtN > 0 && html`<button onClick=${k.clearAll} style=${S('border:0;background:none;padding:6px 0;font-family:inherit;font-size:14px;font-weight:650;color:#1B3DB8;cursor:pointer')}>Clear All</button>`}</div>
    ${[['City', k.cities], ['Category', k.cats], ['Been Here', [{ key: 'been', label: 'Only Places I’ve Been', on: k.been, go: k.setBeen }]], ['Neighborhoods', k.areas]].map(([t, l]) => l.length > 0 && html`<div key=${t} style=${S('display:flex;flex-direction:column;gap:7px')}>${gpLabel(t)}<div style=${S('display:flex;flex-wrap:wrap;gap:6px')}>${l.map(gpChip)}</div></div>`)}
    <button onClick=${k.closeFilt} style=${S('position:sticky;bottom:0;flex:none;height:48px;border-radius:999px;border:0;background:#1B3DB8;color:#FFFFFF;font-family:inherit;font-size:15px;font-weight:700;cursor:pointer;margin-top:4px')}>${k.total ? 'Show ' + k.total + (k.total === 1 ? ' Spot' : ' Spots') : 'No Matches Yet'}</button>`);
function GuidePicker(e) {
  const k = e.pk, seg = (label, on, go) => html`<button onClick=${go} aria-pressed=${on} style=${S(`height:34px;border:0;border-radius:999px;background:${on ? '#10183F' : 'transparent'};color:${on ? '#FFC425' : '#10183F'};font-family:inherit;font-weight:700;font-size:14px;cursor:pointer`)}>${label}</button>`;
  const none = !k.rows.length && !k.news.length && !k.finding;
  return html`
  <div role="dialog" aria-label="Add Spots" style=${S(`position:absolute;inset:0;z-index:20;background:#F7F7F8;${GRID};color:#10183F;display:flex;flex-direction:column`)}>
    <div ref=${k.mapRef} style=${S(`position:absolute;inset:0;z-index:0;isolation:isolate;visibility:${k.map ? 'visible' : 'hidden'}`)}></div>
    <div style=${S(`position:relative;z-index:2;flex:none;padding:${T(52)} 16px 0`)}>
      <div class="lg" style=${S(`max-width:560px;margin:0 auto;box-sizing:border-box;${GL};border-radius:28px;padding:12px;display:flex;flex-direction:column;gap:10px`)}>
        <div style=${S('display:flex;align-items:center;gap:10px')}>
          <button onClick=${k.back} aria-label="Back" style=${S('width:38px;height:38px;flex:none;border-radius:50%;border:0;background:rgba(16,24,63,.07);color:#10183F;display:flex;align-items:center;justify-content:center;padding:0;cursor:pointer')}>${Ico('M15 6l-6 6 6 6', 18, 'currentColor', 2.4)}</button>
          <span style=${S('flex:1;min-width:0;font-size:20px;font-weight:700;letter-spacing:-.02em')}>Add Spots</span>
          <div style=${S('width:138px;flex:none;display:grid;grid-template-columns:1fr 1fr;gap:3px;padding:3px;background:rgba(16,24,63,.07);border-radius:999px')}>${seg('List', !k.map, () => k.setMap(false))}${seg('Map', k.map, () => k.setMap(true))}</div></div>
        ${gpSearch(k)}${k.any && gpChips(k)}</div>
      ${k.map && (k.news.length > 0 || k.finding) && !k.sel && html`<div class="lg noscroll" style=${S(`max-width:560px;margin:8px auto 0;box-sizing:border-box;max-height:232px;overflow-y:auto;${GL};border-radius:26px;padding:8px 10px 10px;display:flex;flex-direction:column;gap:7px`)}>${gpNews(k, true)}</div>`}
    </div>
    ${!k.map && html`<div class="noscroll" style=${S('position:relative;flex:1;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch')}><div style=${S(`max-width:560px;margin:0 auto;padding:8px 16px ${B(92)};display:flex;flex-direction:column;gap:8px`)}>
      ${k.rows.length > 0 && html`${gpLabel('Your Spots', k.total)}${k.rows.map(r => gpRow(r))}`}
      ${k.more && html`<button onClick=${k.more} style=${S('align-self:center;height:40px;padding:0 18px;border-radius:999px;border:1px solid rgba(16,24,63,.14);background:#FFFFFF;font-family:inherit;font-size:14px;font-weight:650;color:#10183F;cursor:pointer')}>Show More</button>`}
      ${gpNews(k)}
      ${none && html`<div style=${S('text-align:center;padding:40px 20px;display:flex;flex-direction:column;gap:8px')}><span style=${S('font-size:20px;font-weight:700')}>${k.any || k.q ? 'No Matches Yet' : 'No Saved Spots Yet'}</span><span style=${S('font-size:14px;font-weight:500;color:#4A5275;line-height:1.45')}>${k.filtN ? 'Try fewer filters.' : 'Type a name to find any place.'}</span></div>`}
    </div></div>`}
    <div style=${S(`position:absolute;left:16px;right:16px;bottom:${B(16)};max-width:528px;margin:0 auto;z-index:3;display:flex;flex-direction:column;gap:10px`)}>
      ${k.sel && html`<div class="lg" style=${S(`${GL};border-radius:26px;padding:10px;display:flex;align-items:center;gap:12px`)}>${gpThumb(k.sel, 64)}<span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:2px')}><span style=${S('font-size:16.5px;font-weight:700;line-height:1.2')}>${RAW(k.sel.name)}</span><span style=${S('font-size:12.5px;font-weight:600;color:#4A5275')}>${k.sel.sub}</span></span>
        <button onClick=${k.sel.toggle} style=${S(`flex:none;height:42px;padding:0 18px;border-radius:999px;border:0;background:${k.sel.on ? 'rgba(16,24,63,.08)' : '#FFC425'};color:#10183F;font-family:inherit;font-size:14.5px;font-weight:700;cursor:pointer`)}>${k.sel.on ? 'Remove' : 'Add'}</button></div>`}
      ${gpDone(e, k)}</div>
    ${k.filt && gpFilters(k)}
  </div>`;
}

// Make A Guide (Guide B): cover, title, a line about it, spots from your map with a tip each, days, price.
// Make A Guide (G2): three steps (Cover, Spots, Price with the G1 price card), then "Your guide is live!".
function GuideEditor(v) {
  const e = v.guideEd, step = e.step;
  const field = 'width:100%;box-sizing:border-box;border:0;background:transparent;padding:0;font-family:inherit;color:#10183F;outline:none';
  const small = (label, go, d) => html`<button onClick=${go} disabled=${!go} aria-label=${label} style=${S(`width:34px;height:34px;border-radius:50%;border:1px solid rgba(16,24,63,.12);background:rgba(255,255,255,.7);display:flex;align-items:center;justify-content:center;padding:0;cursor:pointer;opacity:${go ? 1 : .35}`)}>${Ico(d, 16, '#10183F', 2.2)}</button>`;
  const h1 = (t, sub) => html`<span style=${S('font-size:24px;font-weight:800;letter-spacing:-.02em')}>${t}</span><span style=${S('font-size:13.5px;font-weight:600;color:#4A5275;margin-top:-6px')}>${sub}</span>`;
  const steps = ['Cover', 'Spots', 'Price'].map((t, i) => html`<span key=${t} style=${S('flex:1;display:flex;flex-direction:column;gap:6px;align-items:center')}><span style=${S(`height:5px;width:100%;border-radius:3px;background:${i <= step ? '#1B3DB8' : 'rgba(16,24,63,.12)'}`)}></span><span style=${S(`font-size:12px;font-weight:${i === step ? 700 : 600};color:${i === step ? '#10183F' : '#4A5275'}`)}>${t}</span></span>`);
  const sw = on => html`<span style=${S(`width:38px;height:22px;border-radius:999px;background:${on ? '#1B3DB8' : 'rgba(16,24,63,.15)'};position:relative;flex:none`)}><span style=${S(`position:absolute;top:2px;left:${on ? 18 : 2}px;width:18px;height:18px;border-radius:50%;background:#FFFFFF;box-shadow:0 1px 3px rgba(16,24,63,.25)`)}></span></span>`;
  const body = step === 0 ? html`
      ${h1('Start with a Cover', 'A Photo and a Name People Will Want to Tap.')}
      <label style=${S('position:relative;height:210px;border-radius:26px;overflow:hidden;background:#E3E7F5;display:block;cursor:pointer;border:1px solid rgba(255,255,255,.8);box-shadow:0 10px 26px rgba(16,24,63,.14)')}>
        ${e.coverShown ? html`<img src=${e.coverShown} alt="Cover" style=${S('width:100%;height:100%;object-fit:cover')}/>` : html`<span style=${S('position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:13.5px;font-weight:600;color:#5A6285')}>Add a Cover Photo</span>`}
        <span style=${S(`position:absolute;right:10px;bottom:10px;height:34px;padding:0 14px;border-radius:999px;${GLC};font-size:13px;font-weight:700;display:flex;align-items:center`)}>${e.coverBusy ? 'Uploading…' : e.cover ? 'Change Cover' : 'Add Cover'}</span>
        <input type="file" accept="image/*" onChange=${e.onCover} style=${S('position:absolute;width:1px;height:1px;opacity:0;pointer-events:none')}/></label>
      <label style=${S(`border-radius:22px;padding:12px 14px;${GLC};display:flex;flex-direction:column;gap:4px`)}><span style=${S('font-size:12px;font-weight:700;color:#4A5275')}>Title</span><input value=${e.title} onInput=${e.onTitle} placeholder="The Perfect Matcha Day in NYC" style=${S(field + ';font-size:18px;font-weight:800;height:26px')}/></label>
      <label style=${S(`border-radius:22px;padding:12px 14px;${GLC};display:flex;flex-direction:column;gap:4px`)}><span style=${S('font-size:12px;font-weight:700;color:#4A5275')}>About It</span><textarea value=${e.intro} onInput=${e.onIntro} rows="3" placeholder="My Go-To Route, What to Order at Each Stop, and When to Go." style=${S(field + ';font-size:14px;font-weight:500;line-height:1.45;resize:none;color:#2E3657')}></textarea><span style=${S('align-self:flex-end;font-size:11.5px;font-weight:600;color:#8A90AA')}>${e.intro.length} / 400</span></label>`
    : step === 1 ? html`
      ${h1('Pick Your Spots', html`Tips Are Optional.<br/>You Can Add or Change Them Anytime.`)}
      <div style=${S('display:flex;gap:8px')}><button onClick=${e.openPick} style=${S('flex:1;height:42px;border-radius:999px;border:0;background:#1B3DB8;color:#FFFFFF;font-family:inherit;font-size:14px;font-weight:700;cursor:pointer')}>+ Add Spots</button>
        <button onClick=${() => e.setDays(e.days > 1 ? 1 : 2)} aria-pressed=${e.days > 1} style=${S(`display:flex;align-items:center;gap:8px;padding:0 12px;border-radius:999px;${GLC};font-family:inherit;font-size:13px;font-weight:700;color:#10183F;cursor:pointer`)}>Split into Days${sw(e.days > 1)}</button></div>
      ${e.days > 1 && html`<div style=${S(`display:flex;align-items:center;gap:10px;padding:8px 8px 8px 14px;border-radius:18px;${GLC}`)}><span style=${S('flex:1;font-size:13.5px;font-weight:600')}>Days</span>${small('Fewer Days', e.days > 2 ? () => e.setDays(e.days - 1) : null, 'M6 12h12')}<b style=${S('min-width:24px;text-align:center')}>${e.days}</b>${small('More Days', e.days < 14 ? () => e.setDays(e.days + 1) : null, 'M12 6v12M6 12h12')}</div>`}
      ${e.spots.map(p => html`<div key=${p.key} style=${S(`padding:9px 10px;border-radius:18px;${GLC};`)}>
        <button onClick=${p.editTip} style=${S('width:100%;display:flex;align-items:center;gap:10px;border:0;background:none;padding:0;text-align:left;font-family:inherit;color:#10183F;cursor:pointer')}>${gdThumbG(p.photo, p.emoji, 44)}<span style=${S('flex:1;min-width:0;display:flex;flex-direction:column')}><span style=${S('font-size:14.5px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${p.n}. ${p.name}</span><span style=${S('font-size:12px;font-weight:600;color:#4A5275;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${p.area || ''}${e.days > 1 ? (p.area ? ' · ' : '') + 'Day ' + (p.day || 1) : ''}</span></span></button>
        ${p.tipOpen ? html`<div style=${S('margin-top:8px;display:flex;flex-direction:column;gap:8px')}>
            <textarea value=${p.tip} onInput=${p.onTip} rows="3" placeholder="What to Order, When to Go, What to Skip…" style=${S('width:100%;box-sizing:border-box;border-radius:14px;border:0;padding:9px 11px;background:rgba(255,244,209,.85);font-family:inherit;font-size:13.5px;font-weight:500;line-height:1.4;color:#3C4466;resize:none;outline:none')}></textarea>
            <div style=${S('display:flex;align-items:center;gap:8px')}>
              ${e.days > 1 ? html`<span class="noscroll" style=${S('display:flex;gap:4px;flex:1;overflow-x:auto')}>${Array.from({ length: e.days }, (_, d) => html`<button key=${d} onClick=${() => p.setDay(d + 1)} style=${S(`flex:none;height:30px;padding:0 10px;border-radius:999px;border:0;background:${(p.day || 1) === d + 1 ? '#10183F' : 'rgba(16,24,63,.08)'};color:${(p.day || 1) === d + 1 ? '#FFFFFF' : '#10183F'};font-family:inherit;font-size:12.5px;font-weight:700;cursor:pointer`)}>Day ${d + 1}</button>`)}</span>` : html`<span style=${S('flex:1')}></span>`}
              ${small('Move Earlier', p.up, 'M6 15l6-6 6 6')}${small('Move Later', p.down, 'M6 9l6 6 6-6')}${small('Remove', p.remove, X_D)}</div></div>`
          : html`<div style=${S(`margin-top:6px;font-size:12.5px;font-weight:600;color:${p.tip ? '#4A5275' : '#8A90AA'};white-space:nowrap;overflow:hidden;text-overflow:ellipsis`)}>${p.tip ? 'Tip: ' + p.tip : 'Add a Tip (Optional)'}</div>`}</div>`)}
      <span style=${S('text-align:center;font-size:12.5px;font-weight:600;color:#4A5275')}>${e.n} Spot${e.n === 1 ? '' : 's'}${e.n < 3 ? ' · Add at Least 3' : ' · Paid Guides Need at Least 5'}</span>`
    : html`
      ${h1('How Much Is It?', html`Free Guides Get More People.<br/>Paid Ones Pay You Monthly.`)}
      <div style=${S(`border-radius:22px;padding:12px 14px;${GLC};display:flex;flex-direction:column;gap:8px`)}>
        <div style=${S('display:flex;align-items:center;gap:10px')}><span style=${S('flex:1;font-size:15px;font-weight:700')}>Price</span>
          <div role="radiogroup" aria-label="Price" style=${S('width:170px;display:flex;padding:3px;border-radius:999px;background:rgba(16,24,63,.07)')}>
            ${[['Free', !e.paid, e.setFree], [e.payOn ? 'Paid' : 'Paid · Jan 1', e.paid, e.setPaid]].map(([l, on, go]) => html`<button key=${l} role="radio" aria-checked=${on} onClick=${go} style=${S(`flex:1;height:32px;border-radius:999px;border:0;background:${on ? '#FFFFFF' : 'transparent'};box-shadow:${on ? '0 2px 6px rgba(16,24,63,.12)' : 'none'};font-family:inherit;font-size:13.5px;font-weight:${on ? 700 : 600};color:${!e.payOn && l !== 'Free' ? '#8A8FA8' : '#10183F'};cursor:pointer`)}>${l}</button>`)}</div></div>
        ${e.paid ? html`<div style=${S('display:flex;align-items:center;gap:10px')}><div style=${S('flex:1;min-width:0')}>${priceWheel(e)}</div><span style=${S('width:150px;font-size:12.5px;font-weight:600;color:#4A5275;line-height:1.4')}>${e.youGet}.<br/>First 3 Spots Are a Free Preview.</span></div>`
          : html`<span style=${S('font-size:12.5px;font-weight:600;color:#4A5275;line-height:1.4')}>Everyone Can See Every Spot.</span>`}
      </div>
      <span style=${S('font-size:13px;font-weight:700;color:#4A5275;padding:0 4px;margin-top:4px')}>How It Looks in Explore</span>
      <div style=${S('border-radius:22px;overflow:hidden;position:relative;height:170px;box-shadow:0 10px 26px rgba(16,24,63,.14);background:#1B3DB8')}>${e.coverShown && html`<img src=${e.coverShown} alt="" style=${S('width:100%;height:100%;object-fit:cover')}/>`}
        <span style=${S(`position:absolute;top:10px;left:10px;padding:4px 10px;border-radius:999px;background:${e.paid ? '#FFC425' : '#1E9E5A'};color:${e.paid ? '#10183F' : '#FFFFFF'};font-size:12.5px;font-weight:700`)}>${e.paid ? e.priceLabel : 'Free'}</span>
        <div style=${S(`position:absolute;left:8px;right:8px;bottom:8px;border-radius:16px;padding:8px 12px;color:#FFFFFF;${GLD}`)}><div style=${S('font-size:15.5px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${e.title || 'Your Guide'}</div><div style=${S('font-size:12px;font-weight:600;opacity:.9')}>${e.me ? 'By ' + e.me + ' · ' : ''}${e.n} Spots</div></div></div>`;
  const label = step === 0 ? 'Next: Spots' : step === 1 ? 'Next: Price' : e.busy ? 'Publishing…' : e.editing ? 'Save Changes' : 'Publish Guide';
  return html`
  <section role="dialog" aria-label=${e.editing ? 'Edit Guide' : 'New Guide'} style=${S('position:absolute;inset:0;z-index:1020;--tt:0px;color:#10183F')}>
    ${GD_BLOBS_()}
    <div class="noscroll" style=${S('position:absolute;inset:0;overflow-y:auto;-webkit-overflow-scrolling:touch')}>
      <div style=${S(`max-width:560px;margin:0 auto;padding:${T(160)} 16px ${B(110)};display:flex;flex-direction:column;gap:12px`)}>${body}</div>
    </div>
    <div style=${S(`position:absolute;top:0;left:0;right:0;padding:${T(54)} 16px 10px;z-index:3;background:linear-gradient(rgba(247,247,248,.92) 70%,rgba(247,247,248,0));-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)`)}>
      <div style=${S('max-width:560px;margin:0 auto;display:flex;flex-direction:column;gap:14px')}>
        <div style=${S('display:flex;align-items:center;gap:10px')}>
          <button onClick=${step === 0 ? e.close : e.back} aria-label=${step === 0 ? 'Close' : 'Back'} style=${S(`width:40px;height:40px;border-radius:50%;${GLC};display:flex;align-items:center;justify-content:center;padding:0;cursor:pointer`)}>${Ico(step === 0 ? X_D : 'M15 6l-6 6 6 6', 19, '#10183F', 2.2)}</button>
          <span style=${S('flex:1;text-align:center;font-size:16px;font-weight:700')}>${e.editing ? 'Edit Guide' : 'New Guide'}</span><span style=${S('width:40px')}></span></div>
        <div style=${S('display:flex;gap:8px;padding:0 4px')}>${steps}</div></div></div>
    <div style=${S(`position:absolute;left:16px;right:16px;bottom:${B(16)};max-width:528px;margin:0 auto;display:flex;gap:10px;z-index:3`)}>
      ${step > 0 && html`<button onClick=${e.back} style=${S(`height:52px;padding:0 24px;border-radius:999px;${GLC};font-family:inherit;font-size:16px;font-weight:700;color:#10183F;cursor:pointer`)}>Back</button>`}
      <button onClick=${step < 2 ? e.next : e.publish} disabled=${e.busy} style=${S(`flex:1;height:52px;border-radius:999px;border:0;background:#1B3DB8;color:#FFFFFF;font-family:inherit;font-size:16px;font-weight:700;box-shadow:0 10px 24px rgba(27,61,184,.32);cursor:pointer;opacity:${e.busy ? .6 : 1}`)}>${label}</button></div>
    ${e.pk && GuidePicker(e)}
  </section>`;
}

// A badge, big: tapping one on Your Profile (or earning a new one) opens it full screen, with Share for Instagram,
// TikTok, Messages and the rest (a story-size picture, see badgeImage in stories.js). New badges get confetti.
function BadgeEarned(v) {
  const b = v.badgeNew;
  return html`
  <section role="dialog" aria-modal="true" aria-label=${(b.fromProfile ? 'Your Badge: ' : 'New Badge: ') + b.label} style=${S('position:absolute;inset:0;z-index:1250;overflow:hidden;color:#FFFFFF;background:radial-gradient(120% 70% at 50% 38%,#2A3A9E 0%,#141B4A 55%,#0B0E1A 100%);animation:frFade .2s ease')}>
    <div aria-hidden="true" style=${S('position:absolute;left:50%;top:38%;width:420px;height:420px;margin:-210px 0 0 -210px;border-radius:50%;background:radial-gradient(circle,rgba(255,196,37,.42),rgba(255,196,37,0) 65%);pointer-events:none')}></div>
    <button onClick=${b.close} aria-label="Close" style=${S(`position:absolute;top:${T(54)};right:16px;z-index:3;width:40px;height:40px;border-radius:50%;border:1px solid rgba(255,255,255,.22);background:rgba(255,255,255,.12);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);display:flex;align-items:center;justify-content:center;padding:0;cursor:pointer`)}>${Ico(X_D, 19, '#FFFFFF', 2.3)}</button>
    <div style=${S(`position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:${T(96)} 24px ${B(24)};text-align:center`)}>
      <div style=${S('display:flex;align-items:center;gap:9px;margin-bottom:6px')}><img src="/icons/icon-192.png" alt="" style=${S('width:36px;height:36px;border-radius:10px;box-shadow:0 4px 12px rgba(0,0,0,.35)')}/><span style=${S('font-size:17px;font-weight:800;color:#FFFFFF')}>Spotted In</span></div>
      <span style=${S('font-size:13px;font-weight:800;color:#FFC425')}>${b.fromProfile ? 'Your Badge' : 'New Badge!'}</span>
      <svg viewBox="0 0 120 90" role="img" aria-label=${b.label} style=${S('width:min(86vw,360px);height:auto;overflow:visible;margin:8px 0 14px;transform:rotate(-4deg);filter:drop-shadow(0 18px 28px rgba(0,0,0,.45));animation:fpUp .45s cubic-bezier(.2,1.3,.3,1)')}>${fbPin(b)}</svg>
      <h2 style=${S('margin:0;font-size:30px;font-weight:800;letter-spacing:-.02em;color:#FFFFFF')}>${b.label}</h2>
      <span style=${S('font-size:15px;font-weight:600;color:rgba(255,255,255,.78)')}>${b.sub}</span>
      ${b.note && html`<span style=${S('font-size:13px;font-weight:500;color:rgba(255,255,255,.62)')}>${b.note}</span>`}
      <div style=${S('flex:1;min-height:20px;max-height:90px')}></div>
      <div style=${S('display:flex;flex-direction:column;align-items:center')}>
      <button onClick=${b.share} disabled=${b.busy} class=${b.busy ? 'ai-busy' : ''} style=${S('align-self:center;padding:0 24px;margin:0 auto;height:46px;border-radius:999px;border:0;background:#FFC425;color:#10183F;font-family:inherit;font-size:15px;font-weight:800;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px;box-shadow:0 10px 22px rgba(255,196,37,.3)')}>${Ico('M12 3v12 M7 8l5-5 5 5 M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6', 17, 'currentColor', 2.4)}${b.busy ? 'Getting It Ready…' : 'Share to Your Socials'}</button>
      
      <button onClick=${b.close} style=${S('align-self:center;padding:0 24px;margin:12px auto 0;height:42px;border-radius:999px;border:0;background:transparent;color:#FFFFFF;font-family:inherit;font-size:14.5px;font-weight:700;cursor:pointer')}>${b.fromProfile ? 'Close' : 'Not Now'}</button></div>
    </div>
    ${!b.fromProfile && html`<canvas ref=${gdConfetti} aria-hidden="true" style=${S('position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2')}></canvas>`}
  </section>`;
}

// Confetti over "Your guide is live!": app-colored pieces burst up from the card, flutter down and fade (about 3 s).
// Runs once per canvas; skipped when the phone asks for reduced motion.
const gdConfetti = cv => {
  if (!cv || cv._on) return; cv._on = 1;
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight, g = cv.getContext('2d');
  cv.width = W * dpr; cv.height = H * dpr; g.scale(dpr, dpr);
  const cols = ['#FFC425', '#1B3DB8', '#FF6B9A', '#3DBE7A', '#FF8A1F', '#7FA6FF'], R = Math.random;
  const ps = Array.from({ length: 150 }, (_, i) => { const a = -Math.PI / 2 + (R() - .5) * 1.9, v = 7 + R() * 9;
    return { x: W / 2 + (R() - .5) * 60, y: H * .42, vx: Math.cos(a) * v, vy: Math.sin(a) * v, w: 6 + R() * 6, h: 9 + R() * 8,
      r: R() * 6.3, vr: (R() - .5) * .35, f: R() * 6.3, c: cols[i % cols.length], round: R() < .25, d: R() * 8 }; });
  const t0 = performance.now(), step = t => { if (!cv.isConnected) return; const k = (t - t0) / 1000; g.clearRect(0, 0, W, H);
    for (const p of ps) { if (p.d > 0) { p.d--; continue; }
      p.vx *= .985; p.vy = p.vy * .985 + .32; p.x += p.vx + Math.sin(p.f) * .6; p.y += p.vy; p.r += p.vr; p.f += .12;
      g.save(); g.globalAlpha = Math.max(0, Math.min(1, 3.2 - k)); g.translate(p.x, p.y); g.rotate(p.r); g.scale(1, Math.cos(p.f)); g.fillStyle = p.c;
      if (p.round) { g.beginPath(); g.arc(0, 0, p.w / 2, 0, 6.3); g.fill(); } else g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); g.restore(); }
    if (k < 3.3) requestAnimationFrame(step); else g.clearRect(0, 0, W, H); };
  requestAnimationFrame(step);
};

// "Your guide is live!" after publishing a new guide.
function GuideDone(v) {
  const d = v.guideDone, wide = 'width:100%;box-sizing:border-box;height:52px;border-radius:999px;font-family:inherit;font-size:16px;font-weight:700;cursor:pointer';
  return html`
  <section role="dialog" aria-label="Your Guide Is Live" style=${S('position:absolute;inset:0;z-index:1030;--tt:0px;overflow:hidden;background:#10183F')}>
    ${d.cover && html`<img src=${d.cover} alt="" style=${S('position:absolute;inset:0;width:100%;height:100%;object-fit:cover')}/>`}
    <div style=${S('position:absolute;inset:0;background:linear-gradient(180deg,rgba(16,24,63,.1),rgba(16,24,63,.55))')}></div>
    <div style=${S('position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:0 16px')}>
      <div style=${S(`width:100%;max-width:420px;border-radius:30px;padding:22px 18px;${GLC};background:rgba(255,255,255,.8);display:flex;flex-direction:column;align-items:center;gap:10px;text-align:center;color:#10183F`)}>
        <span aria-hidden="true" style=${S('width:64px;height:64px;border-radius:50%;background:#FFC425;display:flex;align-items:center;justify-content:center;font-size:30px;box-shadow:0 8px 20px rgba(255,196,37,.45)')}>🎉</span>
        <span style=${S('font-size:24px;font-weight:800;letter-spacing:-.02em')}>Your Guide Is Live!</span>
        <span style=${S('font-size:14px;font-weight:600;color:#4A5275;line-height:1.4')}>It’s in Explore Now.<br/>Share the Link So People Can Find It.</span>
        <div style=${S('width:100%;box-sizing:border-box;height:52px;display:flex;align-items:center;gap:8px;margin-top:6px;padding:6px 6px 6px 16px;border-radius:999px;background:rgba(255,255,255,.7);border:1px solid rgba(16,24,63,.08)')}>
          <span style=${S('flex:1;min-width:0;text-align:left;font-size:13px;font-weight:600;color:#4A5275;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${d.link}</span>
          <button onClick=${d.copy} style=${S('flex:none;height:40px;padding:0 16px;border-radius:999px;border:0;background:#10183F;color:#FFFFFF;font-family:inherit;font-size:13.5px;font-weight:700;cursor:pointer')}>Copy</button></div>
        <button onClick=${d.share} style=${S(wide + ';border:0;background:#1B3DB8;color:#FFFFFF;box-shadow:0 10px 24px rgba(27,61,184,.32)')}>Share Guide</button>
        <button onClick=${d.see} style=${S(wide + ';border:1px solid rgba(16,24,63,.12);background:rgba(255,255,255,.7);color:#10183F')}>See My Guide</button>
      </div></div>
    <canvas ref=${gdConfetti} aria-hidden="true" style=${S('position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2')}></canvas>
  </section>`;
}

// Share Your Guide (src/guide-share.js): the story or post picture, then share it, save it or copy the guide's link.
function GuideShare(v) {
  const o = v.guideShr, wide = 'box-sizing:border-box;width:100%;height:52px;border-radius:999px;font-family:inherit;font-size:16px;font-weight:700;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px';
  const story = o.kind === 'story', off = o.src ? '' : ';opacity:.5';
  const seg = (k, l) => html`<button key=${k} role="tab" aria-selected=${o.kind === k} onClick=${() => o.setKind(k)} style=${S(`flex:1;height:44px;border:0;border-radius:999px;background:${o.kind === k ? '#FFFFFF' : 'transparent'};color:${o.kind === k ? '#10183F' : '#4A5275'};font-family:inherit;font-size:15px;font-weight:700;cursor:pointer`)}>${l}</button>`;
  const second = (d, l, go, dis) => html`<button onClick=${go} disabled=${!!dis} style=${S(wide + ';flex:1;min-width:0;border:1px solid rgba(16,24,63,.14);background:#FFFFFF;color:#10183F' + (dis ? off : ''))}>${Ico(d, 18, 'currentColor', 2.2)}${l}</button>`;
  const DOWN = 'M12 4v11M7 11l5 5 5-5M5 20h14', LINK = 'M10 14a4 4 0 006 0l3-3a4 4 0 00-6-6l-1 1M14 10a4 4 0 00-6 0l-3 3a4 4 0 006 6l1-1';
  return html`<div style=${S('position:absolute;inset:0;z-index:1040;--tt:0px')}>
    <div onClick=${o.close} style=${S('position:absolute;inset:0;background:rgba(16,24,63,.45)')}></div>
    <div ref=${dragDown(o.close)} role="dialog" aria-label=${o.mine ? 'Share Your Guide' : 'Share This Guide'} style=${S(`position:absolute;left:0;right:0;bottom:0;top:${T(52)};box-sizing:border-box;border-radius:30px 30px 0 0;background-color:#F7F7F8;${GRID};padding:10px 20px ${B(20)};display:flex;flex-direction:column;align-items:center;gap:14px;color:#10183F`)}>
      <span aria-hidden="true" style=${S('flex:none;width:38px;height:5px;border-radius:3px;background:#C9CDDB')}></span>
      <button onClick=${o.close} aria-label="Close" style=${S('position:absolute;top:14px;right:16px;width:40px;height:40px;border-radius:50%;border:0;padding:0;background:#FFFFFF;color:#10183F;display:flex;align-items:center;justify-content:center;cursor:pointer')}>${Ico(X_D, 18, 'currentColor', 2.3)}</button>
      <h2 style=${S('flex:none;margin:0;font-size:22px;font-weight:800;letter-spacing:-.02em')}>${o.mine ? 'Share Your Guide' : 'Share This Guide'}</h2>
      <div role="tablist" style=${S('flex:none;display:flex;width:220px;padding:3px;border-radius:999px;background:#E6E8F0')}>${seg('story', 'Story')}${seg('post', 'Post')}</div>
      <div style=${S('flex:1;min-height:0;width:100%;display:flex;align-items:center;justify-content:center')}>
        ${o.src ? html`<img key=${o.kind} src=${o.src} alt=${story ? 'Story Picture' : 'Post Picture'} style=${S(`display:block;max-width:100%;max-height:min(100%,${story ? 420 : 390}px);border-radius:22px;box-shadow:0 12px 30px rgba(16,24,63,.25)`)}/>`
        : o.fail ? html`<div style=${S('display:flex;flex-direction:column;align-items:center;gap:12px;font-size:14px;font-weight:600;color:#4A5275;text-align:center')}><span>Couldn’t Make the Picture.<br/>Check Your Connection?</span>${gdBtn('Try Again', o.retry, 'line')}</div>`
        : html`<span role="status" style=${S('font-size:14px;font-weight:600;color:#4A5275')}>Making Your Picture…</span>`}</div>
      <span style=${S('flex:none;font-size:13.5px;line-height:1.45;font-weight:500;color:#4A5275;text-align:center')}>${o.can ? html`Your guide link is copied when you share.<br/>` : html`Copy your guide link too.<br/>`}${story ? 'Paste it into a Link sticker on your story.' : 'Add it to your bio so people can open it.'}</span>
      ${o.can || o.linkOnly ? html`<button onClick=${o.share} disabled=${o.can && !o.src} style=${S('flex:none;' + wide + ';border:0;background:#1B3DB8;color:#FFFFFF' + (o.can ? off : ''))}>${o.linkOnly ? 'Share Link' : story ? 'Share Story' : 'Share Post'}</button>
        <div style=${S('flex:none;width:100%;display:flex;gap:10px')}>${o.canSave && second(DOWN, 'Save Picture', o.save, !o.src)}${second(LINK, 'Copy Link', o.copy)}</div>`
      : html`<button onClick=${o.save} disabled=${!o.src} style=${S('flex:none;' + wide + ';border:0;background:#1B3DB8;color:#FFFFFF' + off)}>${Ico(DOWN, 18, 'currentColor', 2.2)}Save Picture</button>
        <div style=${S('flex:none;width:100%;display:flex')}>${second(LINK, 'Copy Link', o.copy)}</div>`}
    </div></div>`;
}

// Asking to become a creator.
function GuideApply(v) {
  const a = v.guideApply, input = 'height:44px;border-radius:14px;border:1.5px solid rgba(16,24,63,.14);background:#FFFFFF;padding:0 12px;font-family:inherit;font-size:15px;font-weight:600;color:#10183F;box-sizing:border-box;width:100%';
  const lab = 'display:flex;flex-direction:column;gap:5px;font-size:12.5px;font-weight:700;color:#4A5275';
  return html`<div style=${S('position:absolute;inset:0;z-index:1030;--tt:0px')}>${gdSheet(a.close, 'Become a Creator', html`
    <div style=${S('font-size:18px;font-weight:700;text-align:center;margin:2px 0')}>Become a Creator</div>
    <div style=${S('font-size:13.5px;font-weight:500;color:#5A6285;text-align:center;line-height:1.4')}>${a.pending ? 'Your Request Is In. You Can Change It While We Look.' : 'Tell People Who You Are. We Look at Every Request, Usually Within a Day.'}</div>
    <label style=${S(lab)}>Your Handle<input value=${a.handle} onInput=${a.onHandle} placeholder="sonia.eats" autocapitalize="none" style=${S(input)}/></label>
    <label style=${S(lab)}>Name<input value=${a.name} onInput=${a.onName} style=${S(input)}/></label>
    <label style=${S(lab)}>About You<input value=${a.bio} onInput=${a.onBio} placeholder="Matcha, Bakeries and Cute Shops in NYC" style=${S(input)}/></label>
    ${a.err && html`<div style=${S('font-size:13px;font-weight:600;color:#C22A2A')}>${a.err}</div>`}
    ${gdBtn(a.busy ? 'Sending…' : a.pending ? 'Save' : 'Send Request', a.send)}${gdBtn('Cancel', a.close, 'plain')}`)}</div>`;
}

// The story camera: live camera full screen, shutter in the middle, camera roll bottom left, flip top right.
function StoryCamera(v) {
  const c = v.storyCam, glass = 'background:rgba(16,24,63,.42);-webkit-backdrop-filter:blur(14px) saturate(1.5);backdrop-filter:blur(14px) saturate(1.5);border:1px solid rgba(255,255,255,.22)';
  const round = 'width:46px;height:46px;border-radius:50%;display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0;color:#FFFFFF;' + glass;
  return html`
  <section role="dialog" aria-modal="true" aria-label="Story Camera" style=${S('position:absolute;inset:0;z-index:1190;background:#000000;color:#FFFFFF;overflow:hidden')}>
    <video ref=${c.bind} autoplay playsinline muted aria-hidden="true" style=${S(`position:absolute;inset:0;width:100%;height:100%;object-fit:cover;${c.mirror ? 'transform:scaleX(-1);' : ''}opacity:${c.ready ? 1 : 0};transition:opacity .2s`)}></video>
    ${c.err && html`<div style=${S('position:absolute;left:28px;right:28px;top:38%;display:flex;flex-direction:column;align-items:center;gap:14px;text-align:center')}>
      <div style=${S('font-size:18px;font-weight:700')}>${c.err === 'denied' ? 'Spotted In Can’t Use Your Camera' : 'The Camera Didn’t Start'}</div>
      <div style=${S('font-size:14px;font-weight:500;color:#C9CEE8;line-height:1.4')}>${c.err === 'denied' ? 'Turn On Camera for Spotted In in Settings, or Use Your Phone’s Camera Below.' : 'You Can Use Your Phone’s Camera Instead, or Pick a Photo You Already Took.'}</div>
      <label style=${S('position:relative;height:46px;padding:0 22px;border-radius:999px;background:#FFFFFF;color:#10183F;font-size:15px;font-weight:700;display:flex;align-items:center;cursor:pointer')}>Open Camera
        <input type="file" accept="image/*" capture="environment" onChange=${c.pick} style=${S('position:absolute;width:1px;height:1px;opacity:0;pointer-events:none')}/></label></div>`}
    <div aria-hidden="true" style=${S(`position:absolute;left:0;right:0;top:0;height:${T(130)};background:linear-gradient(rgba(0,0,0,.35),rgba(0,0,0,0));pointer-events:none`)}></div>
    <div aria-hidden="true" style=${S(`position:absolute;left:0;right:0;bottom:0;height:${B(170)};background:linear-gradient(rgba(0,0,0,0),rgba(0,0,0,.4));pointer-events:none`)}></div>
    <button onClick=${c.close} aria-label="Close Camera" style=${S(`position:absolute;top:${T(58)};left:14px;${round}`)}>${Ico(X_D, 20, '#FFFFFF', 2.4)}</button>
    ${!c.err && html`<button onClick=${c.flip} aria-label=${c.facing === 'user' ? 'Use the Back Camera' : 'Use the Front Camera'} style=${S(`position:absolute;top:${T(58)};right:14px;${round}`)}>${Ico('M4 9a8 8 0 0 1 14-3l2 2 M20 4v4h-4 M20 15a8 8 0 0 1-14 3l-2-2 M4 20v-4h4', 20, '#FFFFFF', 2.2)}</button>`}
    <div style=${S(`position:absolute;left:0;right:0;bottom:${B(34)};height:84px;display:flex;align-items:center;justify-content:center`)}>
      <label aria-label="Choose from Your Camera Roll" style=${S(`position:absolute;left:28px;${round}`)}>
        ${Ico('M4 5h16v14H4z M4 15l5-5 4 4 3-3 4 4 M15.5 9.5a1 1 0 1 0 0-.01', 22, '#FFFFFF', 2)}
        <input type="file" accept="image/*" onChange=${c.pick} style=${S('position:absolute;width:1px;height:1px;opacity:0;pointer-events:none')}/></label>
      ${!c.err && html`<button onClick=${c.shoot} disabled=${!c.ready} aria-label="Take Photo" style=${S(`width:80px;height:80px;border-radius:50%;border:5px solid #FFFFFF;background:rgba(255,255,255,.25);padding:0;cursor:pointer;display:flex;align-items:center;justify-content:center;opacity:${c.ready ? 1 : .5}`)}><span style=${S('width:60px;height:60px;border-radius:50%;background:#FFFFFF')}></span></button>`}
    </div>
    ${c.flash && html`<div aria-hidden="true" style=${S('position:absolute;inset:0;background:#FFFFFF;opacity:.7;pointer-events:none')}></div>`}
  </section>`;
}

// Making a story (like Instagram or Snapchat): the photo full screen with tools down the right side: Aa adds
// words (tap them to edit, drag to move), the pen draws, the wand picks a filter, the pin tags a spot (its sticker
// can be dragged too). Share bakes it all into one picture.
function StoryComposer(v) {
  const n = v.storyNew, glass = 'background:rgba(16,24,63,.42);-webkit-backdrop-filter:blur(14px) saturate(1.5);backdrop-filter:blur(14px) saturate(1.5);border:1px solid rgba(255,255,255,.22)';
  const tool = (label, d, go, on, txt) => html`<button onClick=${go} aria-label=${label} aria-pressed=${!!on} style=${S(`width:44px;height:44px;border-radius:50%;${on ? 'background:#FFFFFF;color:#10183F;border:0' : glass + ';color:#FFFFFF'};display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0;font-family:inherit;font-size:17px;font-weight:800`)}>${txt || Ico(d, 20, 'currentColor', 2.2)}</button>`;
  const dots = html`<div style=${S('display:flex;gap:8px;align-items:center')}>${n.cols.map(c => html`<button key=${c} onClick=${() => n.setCol(c)} aria-label=${'Color ' + c} aria-pressed=${n.col === c} style=${S(`width:${n.col === c ? 30 : 24}px;height:${n.col === c ? 30 : 24}px;border-radius:50%;border:2.5px solid #FFFFFF;background:${c};padding:0;cursor:pointer;flex:none;box-shadow:0 1px 4px rgba(0,0,0,.3)`)}></button>`)}</div>`;
  const pill = (label, go, primary) => html`<button onClick=${go} style=${S(`height:38px;padding:0 16px;border-radius:999px;border:0;background:${primary ? '#FFFFFF' : 'rgba(255,255,255,.18)'};color:${primary ? '#10183F' : '#FFFFFF'};font-family:inherit;font-size:14px;font-weight:700;cursor:pointer`)}>${label}</button>`;
  const textEl = t => html`<div key=${t.id} onPointerDown=${e => n.grab(e, 'text', t.id)} onWheel=${e => n.wheel(e, 'text', t.id)}
    style=${S(`position:absolute;left:${t.x * 100}%;top:${t.y * 100}%;transform:translate(-50%,-50%) rotate(${t.r || 0}deg);text-align:center;white-space:pre;touch-action:none;cursor:grab;font-size:${(t.k || n.k0) * 100}cqw;line-height:1.22;font-weight:800;color:${t.col};${t.bg ? `background:${t.col === '#FFFFFF' ? '#10183F' : '#FFFFFF'};padding:.22em .4em;border-radius:.35em` : 'text-shadow:0 1px 8px rgba(0,0,0,.35)'};display:${n.mode === 'text' && n.editing && t.id === n.editId ? 'none' : 'block'}`)}>${t.t}</div>`;
  return html`
  <section role="dialog" aria-modal="true" aria-label="New Story" style=${S('position:absolute;inset:0;z-index:1200;background:#000000;color:#FFFFFF;overflow:hidden')}>
    <div style=${S('position:absolute;inset:0;display:flex;align-items:center;justify-content:center;container-type:size')}>
      <div data-story-frame onPointerDown=${n.frameDown} onPointerMove=${n.ptrMove} onPointerUp=${n.ptrUp} onPointerCancel=${n.ptrUp} style=${S(`touch-action:none;position:relative;width:min(100cqw, calc(100cqh / ${n.ar}));aspect-ratio:1080 / ${n.H};overflow:hidden;container-type:inline-size;background:#111`)}>
        <img src=${n.url} alt="Your Story Photo" draggable="false" style=${S(`position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:${n.css || 'none'};user-select:none;-webkit-user-select:none;pointer-events:none`)}/>
        <div aria-hidden="true" style=${S(`position:absolute;left:0;right:0;top:0;height:${T(130)};background:linear-gradient(rgba(0,0,0,.38),rgba(0,0,0,0));pointer-events:none`)}></div>
        <div aria-hidden="true" style=${S(`position:absolute;left:0;right:0;bottom:0;height:${B(120)};background:linear-gradient(rgba(0,0,0,0),rgba(0,0,0,.42));pointer-events:none`)}></div>
        <svg viewBox=${'0 0 1080 ' + n.H} preserveAspectRatio="none" aria-hidden="true" style=${S('position:absolute;inset:0;width:100%;height:100%;pointer-events:none')}>
          ${n.strokes.map((st, i) => html`<polyline key=${i} points=${st.pts.map(([x, y]) => (x * 1080).toFixed(1) + ',' + (y * n.H).toFixed(1)).join(' ')} fill="none" stroke=${st.col} stroke-width=${st.w * 1080} stroke-linecap="round" stroke-linejoin="round"/>`)}
        </svg>
        ${n.texts.map(textEl)}
        ${n.sticker && (() => { const k = n.sticker, L = k.L, Z = k.S, u = k.k || 1, c = v => `${v * u}Cqw`;
          const shade = L.shade ? (L.glass ? 'text-shadow:0 .15cqw 1.2cqw rgba(0,0,0,.28);' : 'text-shadow:0 .3cqw 2cqw rgba(0,0,0,.45);') : '';
          const dash = html`<i style=${SR(`width:${c(Z.dash)};height:${c(.5)};border-radius:${c(.25)};background:${L.kick};flex:none`)}></i>`;
          return html`<div onPointerDown=${e => n.grab(e, 'sticker')} onWheel=${e => n.wheel(e, 'sticker')} aria-label=${'Spot Sticker: ' + k.name + '. Tap to Change Its Look.'}
          style=${SR(`position:absolute;left:${k.x * 100}%;top:${k.y * 100}%;transform:translate(-50%,-50%) rotate(${k.r || 0}deg);width:max-content;max-width:${c(Z.max)};padding:${c(Z.py)} ${c(Z.px)};box-sizing:border-box;border-radius:${c(Z.r)};background:${L.glass ? 'linear-gradient(rgba(255,255,255,.32),rgba(255,255,255,.06) 50%,rgba(255,255,255,0)),' + L.bg : (L.bg || 'transparent')};${L.glass ? `-webkit-backdrop-filter:blur(${k.blur}cqw) saturate(1.5);backdrop-filter:blur(${k.blur}cqw) saturate(1.5);box-shadow:inset 0 0 0 ${c(.28)} rgba(255,255,255,.55),0 .8cqw 3cqw rgba(0,0,0,.2);` : L.bg ? 'box-shadow:0 .8cqw 3cqw rgba(0,0,0,.28);' : ''}display:flex;flex-direction:column;align-items:center;gap:${c(Z.gap)};text-align:center;white-space:nowrap;touch-action:none;cursor:grab;${shade}`)}>
            <span style=${SR(`display:flex;align-items:center;gap:${c(Z.dashGap)};height:${c(Z.kick * 1.2)};font-size:${c(Z.kick)};font-weight:800;letter-spacing:${Z.kickSp}em;color:${L.kick}`)}>${dash}<span style=${SR(`margin-right:-${Z.kickSp}em`)}>${RAW('SPOTTED IN')}</span>${dash}</span>
            <span style=${SR(`max-width:100%;overflow:hidden;text-overflow:ellipsis;font-size:${c(Z.name)};line-height:1.15;font-weight:800;letter-spacing:-.025em;color:${L.name}`)}>${RAW(k.name)}</span>
            ${k.sub && html`<span style=${SR(`max-width:100%;overflow:hidden;text-overflow:ellipsis;font-size:${c(Z.sub)};line-height:1.24;font-weight:700;letter-spacing:${Z.subSp}em;padding-left:${Z.subSp}em;box-sizing:border-box;text-transform:uppercase;color:${L.sub}`)}>${RAW(k.sub.toUpperCase())}</span>`}
          </div>`; })()}
        ${n.mode === 'draw' && html`<div onPointerDown=${n.drawStart} onPointerMove=${n.drawMove} onPointerUp=${n.drawEnd} onPointerCancel=${n.drawEnd} aria-label="Draw on Your Photo" style=${S('position:absolute;inset:0;touch-action:none;cursor:crosshair')}></div>`}
        ${n.mode === 'filter' && html`<div class="noscroll" role="group" aria-label="Filters" style=${S(`position:absolute;left:0;right:0;bottom:${B(96)};display:flex;gap:10px;overflow-x:auto;padding:0 12px`)}>
          ${n.filters.map(f => html`<button key=${f.key} onClick=${f.pick} aria-pressed=${f.on} style=${S('flex:none;display:flex;flex-direction:column;align-items:center;gap:5px;border:0;background:none;padding:0;cursor:pointer;color:#FFFFFF;font-family:inherit;font-size:12px;font-weight:700;text-shadow:0 1px 4px rgba(0,0,0,.5)')}>
            <span style=${S(`width:58px;height:78px;border-radius:12px;overflow:hidden;border:${f.on ? '3px solid #FFFFFF' : '1px solid rgba(255,255,255,.4)'};box-sizing:border-box;display:block`)}><img src=${n.url} alt="" style=${S(`width:100%;height:100%;object-fit:cover;filter:${f.css || 'none'};display:block`)}/></span>${f.label}</button>`)}</div>`}
      </div>
    </div>
    ${n.mode === 'draw' ? html`
    <div style=${S(`position:absolute;top:${T(56)};left:14px;right:14px;display:flex;align-items:center;justify-content:space-between;gap:10px`)}>
      ${pill('Undo', n.undo)}${dots}${pill('Done', () => n.setMode('draw'), true)}</div>` : html`
    <button onClick=${n.close} aria-label="Cancel" style=${S(`position:absolute;top:${T(58)};left:14px;width:44px;height:44px;border-radius:50%;${glass};color:#FFFFFF;display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0`)}>${Ico(X_D, 20, '#FFFFFF', 2.4)}</button>
    <div style=${S(`position:absolute;top:${T(58)};right:14px;display:flex;flex-direction:column;gap:10px`)}>
      ${tool('Add Words', '', n.openText, false, 'Aa')}
      ${tool('Draw', 'M4 20l4-1 11-11-3-3L5 16z M14 6l3 3', () => n.setMode('draw'), false)}
      ${tool('Filters', 'M5 19L19 5 M15 4v2 M19 8h2 M14 9l1 1 M4 15v2 M7 18h2', () => n.setMode('filter'), n.mode === 'filter')}
      ${tool('Tag a Spot', 'M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12Z M12 6.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5', n.changeSpot, false)}
    </div>`}
    <div style=${S(`position:absolute;left:14px;right:14px;bottom:${B(24)};height:56px;display:flex;align-items:center;gap:10px`)}>
      <button onClick=${n.changeSpot} style=${S(`flex:1;min-width:0;height:48px;padding:0 14px;border-radius:999px;${glass};color:#FFFFFF;display:flex;align-items:center;gap:8px;font-family:inherit;font-size:14px;font-weight:700;cursor:pointer;text-align:left`)}>
        ${Ico('M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12Z M12 6.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5', 18, '#FFFFFF', 2.2)}<span style=${S('white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${n.spot ? n.spot.name : 'Tag a Spot'}</span></button>
      <button onClick=${n.post} disabled=${n.busy} class=${n.busy ? 'ai-busy' : ''} style=${S('flex:none;height:48px;padding:0 20px;border-radius:999px;border:0;background:#1B3DB8;color:#FFFFFF;font-family:inherit;font-size:15px;font-weight:700;cursor:pointer;display:flex;align-items:center;gap:6px')}>${n.busy ? 'Sharing…' : html`Share${Ico('M9 6l6 6-6 6', 16, 'currentColor', 2.6)}`}</button>
    </div>
    ${n.mode === 'text' && html`
    <div style=${S('position:absolute;inset:0;background:rgba(0,0,0,.78);display:flex;flex-direction:column')}>
      <div style=${S(`flex:none;padding:${T(56)} 14px 0;display:flex;align-items:center;justify-content:space-between`)}>${n.editing ? pill('Delete', n.textDel) : html`<span></span>`}${pill('Done', n.textDone, true)}</div>
      <div style=${S('flex:1;display:flex;align-items:center;justify-content:center;padding:0 20px')}>
        <textarea value=${n.tdraft} onInput=${n.onTDraft} rows="3" autofocus placeholder="Type Something" aria-label="Your Words"
          style=${S(`width:100%;border:0;outline:none;resize:none;text-align:center;background:${n.tbg ? (n.col === '#FFFFFF' ? '#10183F' : '#FFFFFF') : 'transparent'};border-radius:14px;padding:8px;color:${n.col};font-family:inherit;font-weight:800;font-size:30px;line-height:1.22;caret-color:#FFFFFF`)}></textarea>
      </div>
      <div style=${S(`flex:none;padding:0 14px ${B(24)};display:flex;flex-direction:column;align-items:center;gap:12px`)}>
        ${dots}
        <div style=${S('display:flex;gap:8px')}>
          <button onClick=${n.toggleBg} aria-pressed=${n.tbg} aria-label="Background Behind Words" style=${S(`height:36px;padding:0 14px;border-radius:999px;border:0;background:${n.tbg ? '#FFFFFF' : 'rgba(255,255,255,.18)'};color:${n.tbg ? '#10183F' : '#FFFFFF'};font-family:inherit;font-size:14px;font-weight:800;cursor:pointer`)}>A</button>
          <span style=${S('font-size:12.5px;font-weight:600;color:rgba(255,255,255,.75)')}>Pinch the Words to Resize</span>
        </div>
      </div>
    </div>`}
    ${n.picking && html`
    <div onClick=${n.closePick} style=${S('position:absolute;inset:0;background:rgba(0,0,0,.45)')}></div>
    <div ref=${dragDown(n.closePick)} role="dialog" aria-label="Tag a Spot" style=${S(`position:absolute;left:0;right:0;bottom:0;max-height:70%;background:#FFFFFF;color:#10183F;border-radius:26px 26px 0 0;padding:16px 16px ${B(20)};display:flex;flex-direction:column;gap:12px;box-sizing:border-box`)}>
      <div style=${S('display:flex;align-items:center;justify-content:space-between')}><span style=${S('font-size:17px;font-weight:700')}>Which Spot Is This?</span>
        <button onClick=${n.closePick} aria-label="Close" style=${S('width:32px;height:32px;border-radius:50%;border:0;background:rgba(16,24,63,.07);color:#10183F;cursor:pointer')}>${XI()}</button></div>
      ${n.empty ? html`<span style=${S('font-size:13.5px;font-weight:500;color:#4A5275')}>Save the Spot to Your Map First, Then Post Your Story.</span>` : html`
      <input value=${n.q} onInput=${n.onQ} placeholder="Search Your Spots" aria-label="Search Your Spots" style=${S('flex:none;height:44px;border-radius:14px;border:1px solid rgba(16,24,63,.12);background:#F7F7F8;padding:0 14px;font-family:inherit;font-size:16px;color:#10183F;outline:none')}/>
      <div class="noscroll" style=${S('flex:1;min-height:0;overflow-y:auto;display:flex;flex-direction:column;gap:6px')}>
        ${n.spots.map(x => html`<button key=${x.key} onClick=${x.pick} style=${S(`min-height:52px;padding:8px 10px;border-radius:14px;border:1px solid ${x.on ? '#1B3DB8' : 'rgba(16,24,63,.08)'};background:#FFFFFF;display:flex;align-items:center;gap:10px;font-family:inherit;text-align:left;cursor:pointer;color:#10183F`)}>
          <span style=${S(`width:34px;height:34px;flex:none;border-radius:10px;background:${tintOf(x.col)};display:flex;align-items:center;justify-content:center`)}>${CatIcon(x.emoji, 18, x.col)}</span>
          <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column')}><span style=${S('font-size:14.5px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${x.name}</span><span style=${S('font-size:12px;font-weight:600;color:#5A6285;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${x.sub}</span></span></button>`)}
      </div>`}
    </div>`}
  </section>`;
}

// Watching stories: full screen, a bar per story up top, tap right for next and left for back. The spot it's tagged
// to sits at the bottom with Save. "..." has Report and Block on a friend's story, Delete on yours.
function StoryViewer(v) {
  const x = v.storyView, glass = 'background:rgba(16,24,63,.45);-webkit-backdrop-filter:blur(14px) saturate(1.5);backdrop-filter:blur(14px) saturate(1.5)';
  const mBtn = (label, go, col) => html`<button onClick=${go} style=${S(`height:52px;border-radius:16px;border:0;background:#F2F3F7;color:${col || '#10183F'};font-family:inherit;font-size:15.5px;font-weight:700;cursor:pointer`)}>${label}</button>`;
  return html`
  <section role="dialog" aria-modal="true" aria-label=${(x.own ? 'Your' : x.who.name + '’s') + ' Story'} style=${S('position:absolute;inset:0;z-index:1200;background:#000000;color:#FFFFFF;overflow:hidden')}>
    <img key=${x.key} src=${x.photo} alt=${x.caption || 'Story Photo'} style=${S('position:absolute;inset:0;width:100%;height:100%;object-fit:cover')}/>
    <div aria-hidden="true" style=${S('position:absolute;left:0;right:0;top:0;height:170px;background:linear-gradient(rgba(0,0,0,.45),rgba(0,0,0,0))')}></div>
    <div aria-hidden="true" style=${S('position:absolute;left:0;right:0;bottom:0;height:260px;background:linear-gradient(rgba(0,0,0,0),rgba(0,0,0,.55))')}></div>
    <button onClick=${x.prev} aria-label="Back" style=${S('position:absolute;left:0;top:0;bottom:0;width:35%;border:0;background:transparent;cursor:pointer')}></button>
    <button onClick=${x.next} aria-label="Next" style=${S('position:absolute;right:0;top:0;bottom:0;width:65%;border:0;background:transparent;cursor:pointer')}></button>
    <div style=${S(`position:absolute;top:${T(50)};left:12px;right:12px;display:flex;gap:4px;pointer-events:none`)}>
      ${Array.from({ length: x.n }).map((_, j) => html`<span key=${j} style=${S('flex:1;height:3px;border-radius:2px;background:rgba(255,255,255,.35);overflow:hidden')}><span key=${x.key + (x.menu ? 'm' : '')} style=${S(`display:block;height:100%;background:#FFFFFF;transform-origin:left;transform:scaleX(${j < x.i ? 1 : 0});${j === x.i && !x.menu ? `animation:stBar ${x.dur}ms linear forwards` : ''}`)}></span></span>`)}
    </div>
    <div style=${S(`position:absolute;top:${T(62)};left:14px;right:10px;display:flex;align-items:center;gap:10px`)}>
      ${Avatar(x.who.src, x.who.initial, 34, x.who.bg, 'border:2px solid #FFFFFF;font-size:14px;font-weight:700')}
      <span style=${S('flex:1;min-width:0;display:flex;align-items:baseline;gap:8px;pointer-events:none')}><b style=${S('font-size:14.5px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${x.who.name}</b><span style=${S('font-size:12.5px;font-weight:600;opacity:.8')}>${x.when}</span></span>
      <button onClick=${x.openMenu} aria-label="More" style=${S('width:40px;height:40px;border-radius:50%;border:0;background:transparent;color:#FFFFFF;display:flex;align-items:center;justify-content:center;cursor:pointer')}>${Ico('M5 12h.01 M12 12h.01 M19 12h.01', 24, '#FFFFFF', 3.2)}</button>
      <button onClick=${x.close} aria-label="Close" style=${S('width:40px;height:40px;border-radius:50%;border:0;background:transparent;color:#FFFFFF;display:flex;align-items:center;justify-content:center;cursor:pointer')}>${Ico(X_D, 22, '#FFFFFF', 2.4)}</button>
    </div>
    <div style=${S(`position:absolute;left:14px;right:14px;bottom:${B(28)};display:flex;flex-direction:column;gap:12px`)}>
      ${x.caption && html`<div style=${S('font-size:17px;font-weight:600;line-height:1.35;text-shadow:0 1px 6px rgba(0,0,0,.4);pointer-events:none')}>${x.caption}</div>`}
      ${x.spot && html`<div style=${S(`${glass};border:1px solid rgba(255,255,255,.25);border-radius:22px;padding:10px 10px 10px 12px;display:flex;align-items:center;gap:10px`)}>
        <span style=${S(`width:40px;height:40px;flex:none;border-radius:12px;background:${x.spot.col};display:flex;align-items:center;justify-content:center`)}>${CatIcon(x.spot.emoji, 20, '#FFFFFF')}</span>
        <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column')}><span style=${S('font-size:15px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${x.spot.name}</span><span style=${S('font-size:12px;font-weight:600;color:#D5D9EE;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${x.spot.sub}</span></span>
        ${!x.own && (x.saved ? html`<span style=${S('flex:none;height:38px;padding:0 12px;border-radius:999px;background:rgba(127,224,168,.22);color:#7FE0A8;display:flex;align-items:center;gap:5px;font-size:13px;font-weight:700')}>${Ico('M5 12l5 5 9-10', 15, 'currentColor', 2.6)}Saved</span>`
          : html`<button onClick=${x.save} style=${S('flex:none;height:38px;padding:0 12px;border-radius:999px;border:0;background:#1B3DB8;color:#FFFFFF;display:flex;align-items:center;gap:5px;font-family:inherit;font-size:13px;font-weight:700;cursor:pointer')}>${Ico('M12 5v14M5 12h14', 16, 'currentColor', 2.6)}Save</button>`)}
      </div>`}
    </div>
    ${x.menu && html`
    <div onClick=${x.closeMenu} style=${S('position:absolute;inset:0;background:rgba(0,0,0,.45)')}></div>
    <div ref=${dragDown(x.closeMenu)} role="dialog" aria-label="Story Options" style=${S(`position:absolute;left:10px;right:10px;bottom:${B(16)};background:#FFFFFF;color:#10183F;border-radius:26px;padding:14px;display:flex;flex-direction:column;gap:8px`)}>
      ${x.menu === 'block' ? html`
        <span style=${S('font-size:17px;font-weight:700;text-align:center;padding-top:4px')}>Block ${x.who.name}?</span>
        <span style=${S('font-size:13.5px;font-weight:500;color:#4A5275;text-align:center;line-height:1.4;padding:0 8px 4px')}>You Won’t See Their Stories or Reviews Anymore. They Won’t Be Told.</span>
        ${mBtn('Block', x.block, '#E5402B')}${mBtn('Cancel', x.closeMenu)}`
      : x.own ? html`${mBtn('Delete Story', x.del, '#E5402B')}${mBtn('Cancel', x.closeMenu)}`
      : html`${mBtn('Report Story', x.report, '#E5402B')}${mBtn('Block ' + x.who.name, x.askBlock, '#E5402B')}${mBtn('Cancel', x.closeMenu)}`}
    </div>`}
  </section>`;
}

function FriendSeeSheet(v) {
  const e = v.frSee;
  return Sheet('What Friends See', e.close, html`
    ${frMono('When You Add or Visit a Spot')}
    <div role="radiogroup" aria-label="What Friends See" style=${S('display:flex;flex-direction:column;gap:8px')}>
      ${e.modes.map(m => html`<button key=${m.key} role="radio" aria-checked=${m.on} onClick=${m.pick} style=${S(`display:flex;align-items:center;gap:12px;padding:13px 14px;border-radius:18px;border:0;font-family:inherit;cursor:pointer;text-align:left;color:#10183F;${m.on ? 'background:#FFFFFF;box-shadow:0 0 0 2px #FF6B1A' : 'background:rgba(255,255,255,.55)'}`)}>
        <span aria-hidden="true" style=${S(`width:20px;height:20px;flex:none;border-radius:50%;box-sizing:border-box;border:${m.on ? '6px solid #FF6B1A' : '2px solid rgba(16,24,63,.3)'};background:#fff`)}></span>
        <span style=${S('display:flex;flex-direction:column;gap:2px')}><span style=${S('font-size:15px;font-weight:900')}>${m.label}</span><span style=${S('font-size:12px;font-weight:600;color:#4A5275')}>${m.sub}</span></span></button>`)}
    </div>
    ${frMono('Lists Friends Can Open')}
    ${e.noLists ? html`<div style=${S('font-size:13px;font-weight:600;color:#4A5275')}>Make a List on the Lists Tab, Then Share It with Friends Here.</div>` : html`
    <div style=${S(`${ROW};border-radius:20px;padding:4px 14px`)}>
      ${e.lists.map(l => html`<button key=${l.key} role="switch" aria-checked=${l.on} onClick=${l.toggle} style=${S('width:100%;display:flex;align-items:center;gap:12px;min-height:50px;border:0;background:none;padding:0;color:#10183F;font-family:inherit;cursor:pointer;text-align:left')}><span aria-hidden="true" style=${S(`width:12px;height:12px;flex:none;border-radius:4px;background:${l.col}`)}></span><span style=${S('flex:1;min-width:0;font-size:15px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${l.name}</span>${frSw(l.on)}</button>`)}
    </div>`}
    ${frMono('One Spot at a Time')}
    <div style=${S(`${ROW};border-radius:20px;padding:12px 14px;display:flex;align-items:center;gap:12px`)}>${Ico(LOCK_I, 20, '#4A5275')}<div style=${S('flex:1;font-size:13px;font-weight:600;line-height:1.4;color:#10183F')}>Any Spot Can Stay Just Yours.<br/>Tap Edit, Then <b>Keep This One from Friends</b>.${e.kept ? html`<br/><span style=${S('color:#4A5275')}>${e.kept} Kept So Far.</span>` : ''}</div></div>
    <div style=${S('font-size:12px;font-weight:600;line-height:1.45;color:#4A5275')}>Friends Never See Your Home, Notes or Plans.</div>`, 'Done', 1070);
}

function TabBar(v) {
  // Map D: the tabs are a small glass capsule at the top left (Map · Explore · Plans · Friends; your photo sits top right
  // on the map), Plans opens on Today or Lists with a switch under it, and the map keeps just the blue + at the bottom
  // right (it opens Add A Spot, which takes a search or a pasted link).
  const on = fg => fg === '#1B3DB8';
  const plansOn = on(v.tabPlanFg) || on(v.tabListFg) || on(v.tabGuideFg), frOn = !!v.frOpen;
  // From the Friends page, any other tab closes it first.
  const leave = go => () => { if (frOn && v.frClose) v.frClose(); if (go) go(); };
  const goPlans = () => { const was = (on(v.tabListFg) || on(v.tabPlanFg) || on(v.tabGuideFg)) && !frOn; if (frOn && v.frClose) v.frClose(); if (!was) (v.planCount > 0 ? v.goPlan() : v.goLists()); };
  const goFriends = v.frAvail ? v.openFriends : v.openAcct;
  const tab = (go, active, label, badge) => html`
    <button onClick=${go} aria-current=${active ? 'page' : null} style=${S(`position:relative;height:38px;padding:0 13px;border:0;border-radius:999px;background:${active ? '#FFFFFF' : 'transparent'};color:#10183F;font-size:14.5px;font-weight:600;cursor:pointer;white-space:nowrap;box-shadow:${active ? '0 1px 4px rgba(16,24,63,.14)' : 'none'}`)}>${label}${badge ? html`<span aria-label=${badge + ' New'} style=${S('position:absolute;top:4px;right:4px;width:8px;height:8px;border-radius:50%;background:#E5402B')}></span>` : null}</button>`;
  { const k = [v.tabPlanFg, v.tabListFg, v.tabGuideFg, v.trip && v.trip.name].join(); if (k !== PBAR.key) { PBAR.key = k; PBAR.hide = false; pbarApply(); } }
  const showTop = !((v.hasSel && v.onMapTab && !frOn) || v.frProf || v.routeOpen || v.hasTripSel || v.placing || v.storyNew || v.storyView || v.storyCam || v.guideOpen || v.creatorOpen || v.guideEd);
  return html`
  <nav aria-label="Tabs" class="lg" style=${S(`position:absolute;left:16px;top:${T(56)};z-index:950;${MDT};border-radius:999px;display:${showTop ? 'flex' : 'none'};align-items:center;gap:2px;padding:3px`)}>
    ${tab(leave(v.goMap), on(v.tabMapFg) && !frOn, 'Map')}
    ${tab(leave(v.goExplore), on(v.tabExFg) && !frOn, 'Explore')}
    ${tab(goPlans, plansOn && !frOn, 'Plans', (v.planCount > 0 || v.guideDot) && !plansOn)}
    ${tab(goFriends, frOn, 'Friends', v.frBadge > 0)}
  </nav>
  ${showTop && v.syncOn && (!v.onMapTab || frOn) && html`<button class="lg" onClick=${v.openMe} aria-label=${'Your Profile' + (v.frBadge ? ': ' + v.frBadge + ' Friend Request' + (v.frBadge > 1 ? 's' : '') : '')} style=${S(`position:absolute;right:16px;top:${T(56)};z-index:950;border:0;padding:0;background:none;border-radius:50%;cursor:pointer`)}>${Avatar(v.avatarSrc, v.avatarInitial, 44, '#1B3DB8', 'box-sizing:border-box;border:2px solid #FFFFFF;box-shadow:0 4px 12px rgba(16,24,63,.2);font-size:18px;font-weight:700')}${v.frBadge > 0 && html`<span aria-hidden="true" style=${S('position:absolute;right:-4px;top:-4px;min-width:20px;height:20px;padding:0 5px;box-sizing:border-box;border-radius:999px;background:#E8242C;color:#fff;border:2px solid #FFFFFF;font-size:10.5px;font-weight:900;display:flex;align-items:center;justify-content:center')}>${v.frBadge}</span>`}</button>`}
  ${plansOn && showTop && !frOn && html`
  <div ref=${pbarRef} role="tablist" aria-label="Plans" class="lg" style=${S(`position:absolute;left:50%;transform:translateX(-50%);top:${T(112)};z-index:950;${GL};border-radius:999px;display:flex;padding:3px`)}>
    ${[['Today', v.goPlan, on(v.tabPlanFg)], ['Lists', v.goLists, on(v.tabListFg)], ['Guides', v.goGuides, on(v.tabGuideFg)]].map(([l, go, act]) => html`<button key=${l} role="tab" aria-selected=${act} onClick=${go} style=${S(`position:relative;height:32px;padding:0 16px;border:0;border-radius:999px;background:${act ? '#10183F' : 'transparent'};color:${act ? '#FFFFFF' : '#10183F'};font-size:13.5px;font-weight:600;cursor:pointer`)}>${l}${l === 'Today' && v.planCount > 0 ? html`<span style=${S(`margin-left:6px;opacity:.7`)}>${v.planCount}</span>` : null}${l === 'Guides' && v.guideDot ? html`<span aria-label="New Guides" style=${S('position:absolute;top:5px;right:7px;width:7px;height:7px;border-radius:50%;background:#FF6B1A')}></span>` : null}</button>`)}
  </div>`}`;
}

// Plans' Today / Lists / Guides bar hides while you scroll down a Plans page and comes back when you scroll up
// (or switch pages). Done on the element directly so scrolling never re-renders the app.
const PBAR = { el: null, hide: false, key: '', last: new WeakMap() };
const pbarApply = () => { const el = PBAR.el; if (!el) return;
  el.style.transition = 'Opacity .2s Ease, Translate .2s Ease'; el.style.opacity = PBAR.hide ? '0' : '1';
  el.style.translate = PBAR.hide ? '0 -14px' : '0 0'; el.style.pointerEvents = PBAR.hide ? 'none' : 'auto'; };
document.addEventListener('scroll', e => {
  const t = e.target; if (!PBAR.el || !(t instanceof Element)) return;
  const y = t.scrollTop, prev = PBAR.last.get(t) || 0; PBAR.last.set(t, y);
  const hide = y <= 40 ? false : y > prev + 2 ? true : y < prev - 4 ? false : PBAR.hide;
  if (hide !== PBAR.hide) { PBAR.hide = hide; pbarApply(); }
}, true);
const pbarRef = el => { PBAR.el = el; pbarApply(); };

// Import from Google Maps (src/import.js): get the Takeout file, choose lists, look the places up, tick what to keep.
const IMP_ICON = 'M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z M12 6.5v6M9.3 10l2.7 2.7 2.7-2.7';
function ImportSheet(v) {
  const m = v.imp, main = (label, on, off) => html`<button onClick=${on} disabled=${off} style=${S(`flex:none;width:100%;min-height:54px;border-radius:999px;border:0;background:${off ? '#A9ADC2' : '#FF6B1A'};color:#fff;font-family:inherit;font-size:16px;font-weight:800;cursor:pointer`)}>${label}</button>`;
  const small = t => html`<div style=${S('font-size:13px;font-weight:600;line-height:1.4;color:#4A5275')}>${Lines(t)}</div>`;
  const msg = m.msg && html`<div role="status" style=${S('font-size:13.5px;font-weight:700;line-height:1.4;color:#E8242C')}>${Lines(m.msg)}</div>`;
  const tick = (on, toggle, label) => html`<button onClick=${toggle} role="checkbox" aria-checked=${on} aria-label=${label} style=${S('flex:none;width:44px;height:44px;margin:-6px -9px -6px 0;border:0;background:none;padding:0;cursor:pointer;display:flex;align-items:center;justify-content:center')}><span style=${S(`width:26px;height:26px;box-sizing:border-box;border-radius:9px;display:flex;align-items:center;justify-content:center;${on ? 'background:#1B3DB8;color:#fff' : 'border:2px solid rgba(16,24,63,.3)'}`)}>${on && Ico('M5 12l5 5 9-10', 14, 'currentColor', 3)}</span></button>`;
  const step = (n, title, sub) => html`<li key=${n} style=${S('display:flex;gap:12px;align-items:flex-start')}>
    <span aria-hidden="true" style=${S('width:26px;height:26px;flex:none;border-radius:50%;background:#1B3DB8;color:#fff;font-size:13px;font-weight:800;display:flex;align-items:center;justify-content:center')}>${n}</span>
    <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:2px;padding-top:3px')}><span style=${S('font-size:15px;font-weight:800;line-height:1.3;color:#10183F')}>${title}</span>${sub && small(sub)}</span></li>`;
  const foot = b => html`<div style=${S(`position:sticky;bottom:calc(-1 * ${B(30)});margin:auto -16px calc(-1 * ${B(30)});padding:10px 16px ${B(30)};background:#F7F7F8;border-top:1px solid rgba(16,24,63,.08)`)}>${b}</div>`;
  let body = null;
  if (m.step === 'start') body = html`
    ${small('Google gives you your saved places as a file.\nBring it here and I’ll pin them all.')}
    <ol style=${S(`list-style:none;margin:0;padding:16px;border-radius:22px;${ROW};display:flex;flex-direction:column;gap:14px`)}>
      ${step(1, 'Open Google Takeout and sign in.')}
      ${step(2, 'Tap “Deselect all,” then tick “Saved.”', 'Tick “Maps (your places)” too if you star places.')}
      ${step(3, 'Tap “Next step,” then “Create export.”', 'Google emails you a download, usually in a few minutes.')}
      ${step(4, 'Download the file, then choose it here.', 'No need to unzip it.')}
    </ol>
    <button onClick=${m.takeout} style=${S(`flex:none;min-height:50px;border-radius:999px;${ROW};color:#1B3DB8;font-family:inherit;font-size:15px;font-weight:800;cursor:pointer`)}>Open Google Takeout</button>
    ${msg}
    <label for="f-import" style=${S(`flex:none;min-height:54px;border-radius:999px;background:${m.busy ? '#A9ADC2' : '#FF6B1A'};color:#fff;font-size:16px;font-weight:800;cursor:pointer;display:flex;align-items:center;justify-content:center`)}>${m.busy ? 'Opening…' : 'Choose the File'}</label>
    <input id="f-import" type="file" multiple accept=".zip,.csv,.json,application/zip,text/csv,application/json" disabled=${m.busy} onChange=${m.onFiles} style=${S('position:absolute;width:1px;height:1px;opacity:0;pointer-events:none')} />`;
  else if (m.step === 'lists') body = html`
    ${small('Pick the lists to bring in.')}
    <div style=${S(`flex:none;border-radius:20px;overflow:hidden;${ROW}`)}>${m.lists.map((l, i) => html`
      <div key=${l.key} style=${S(`display:flex;align-items:center;gap:10px;min-height:54px;padding:4px 14px;${i ? 'border-top:1px solid rgba(16,24,63,.08)' : ''}`)}>
        <span style=${S('flex:1;min-width:0;font-size:15.5px;font-weight:800;color:#10183F;overflow:hidden;text-overflow:ellipsis;white-space:nowrap')}>${l.name}</span>
        <span style=${S('flex:none;font-size:13.5px;font-weight:600;color:#4A5275')}>${l.n + (l.n === 1 ? ' Place' : ' Places')}</span>
        ${tick(l.on, l.toggle, 'Include ' + l.name)}
      </div>`)}</div>
    ${m.had > 0 && small(m.had + (m.had === 1 ? ' is' : ' are') + ' already on your map.')}
    ${m.more > 0 && small('That’s a lot of places!\nI’ll do 1,000 now. Import the file again for the rest.')}
    ${msg}
    ${foot(main(m.n ? 'Find ' + m.n + (m.n === 1 ? ' Place' : ' Places') : 'Nothing New to Find', m.find, !m.n))}`;
  else if (m.step === 'find') body = html`
    <div role="status" style=${S('padding:18px;border-radius:22px;background:#10183F;color:#fff;display:flex;flex-direction:column;gap:12px')}>
      <span style=${S('font-size:16px;font-weight:800')}>Finding Your Places</span>
      <span aria-hidden="true" style=${S('height:6px;border-radius:3px;background:rgba(255,255,255,.18);overflow:hidden')}><span style=${{ display: 'block', height: '100%', borderRadius: 3, background: '#FFC425', transition: 'width .3s', width: Math.max(4, Math.round(m.done / m.total * 100)) + '%' }}></span></span>
      <span style=${S('font-size:13px;font-weight:600;color:#C4D0FF')}>${m.done + ' of ' + m.total}</span>
    </div>`;
  else {
    const rows = (p, title, sub) => p.n > 0 && html`
      <div style=${S('flex:none;display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:4px')}>
        <span style=${S('min-width:0;display:flex;flex-direction:column;gap:2px')}><span style=${S('font-size:17px;font-weight:800;color:#10183F')}>${title}</span>${sub && small(sub)}</span>
        <button onClick=${p.all} style=${S('flex:none;min-height:36px;border:0;background:none;padding:0 2px;color:#1B3DB8;font-family:inherit;font-size:14px;font-weight:800;cursor:pointer')}>${p.allOn ? 'Untick All' : 'Tick All'}</button>
      </div>
      <div style=${S(`flex:none;border-radius:20px;overflow:hidden;${ROW}`)}>${p.rows.map((r, i) => html`
        <div key=${r.key} style=${S(`display:flex;align-items:center;gap:10px;min-height:62px;padding:6px 14px 6px 10px;${i ? 'border-top:1px solid rgba(16,24,63,.08)' : ''}`)}>
          <span aria-hidden="true" style=${S(`width:36px;height:36px;flex:none;border-radius:12px;background:${r.bg};display:flex;align-items:center;justify-content:center`)}>${CatIcon(r.emoji, 18, r.bg === '#FFC425' ? '#10183F' : '#fff')}</span>
          <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:1px')}>
            <span style=${S('font-size:15px;font-weight:800;color:#10183F;overflow:hidden;text-overflow:ellipsis;white-space:nowrap')}>${r.name}</span>
            <span style=${S('display:flex;gap:6px;align-items:center;min-width:0;font-size:12.5px;font-weight:600;color:#4A5275')}>
              <select aria-label=${'Category for ' + r.name} value=${r.cat} onChange=${r.onCat} style=${S('flex:none;max-width:150px;height:28px;margin-left:-4px;border:0;background:transparent;color:#1B3DB8;font-family:inherit;font-size:12.5px;font-weight:700;cursor:pointer')}>${!r.cat && html`<option value="">Pick a Category</option>`}${m.cats.map(c => html`<option key=${c.id} value=${c.id}>${c.name}</option>`)}</select>
              <span style=${S('min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap')}>${r.sub}</span></span>
          </span>
          ${tick(r.on, r.toggle, 'Include ' + r.name)}
        </div>`)}</div>
      ${p.left > 0 && html`<button onClick=${p.more} style=${S('flex:none;min-height:40px;border:0;background:none;color:#1B3DB8;font-family:inherit;font-size:14px;font-weight:800;cursor:pointer')}>${'Show ' + Math.min(200, p.left) + ' More'}</button>`}`;
    body = html`
      ${rows(m.spots, 'Food, Drinks & Shops · ' + m.spots.n)}
      ${rows(m.other, 'Everything Else · ' + m.other.n, 'Pick a category for any you want.')}
      ${!m.found && small('Nothing new here to add.')}
      ${m.had > 0 && small(m.had + (m.had === 1 ? ' is' : ' are') + ' already on your map.')}
      ${m.more > 0 && small(m.more + ' more to go.\nImport the file again for the rest.')}
      ${m.lost.length > 0 && html`<div style=${S('flex:none;display:flex;flex-direction:column;gap:3px')}>${small('Google couldn’t find ' + m.lost.length + '. They may have closed.')}<span style=${S('font-size:12.5px;font-weight:600;line-height:1.4;color:#4A5275')}>${m.lost.slice(0, 12).join(', ') + (m.lost.length > 12 ? ' + ' + (m.lost.length - 12) : '')}</span></div>`}
      ${foot(m.found ? main(m.picked ? 'Add ' + m.picked + ' to My Map' : 'Tick a Place to Add', m.add, !m.picked) : main('Done', m.close))}`;
  }
  return Sheet(m.step === 'review' ? 'Pick Your Spots' : 'Import from Google Maps', m.close, body, 'Close', 1120, 24);
}

function AddSheet(v) {
  const f = v.form, mode = v.addMode, open = v.addY === '0%';
  const lab = S('font-family:var(--mono);font-size:10px;font-weight:700;letter-spacing:1.2px;color:#3A4470');
  const inp = 'border-radius:16px;border:1.5px solid rgba(16,24,63,.12);background:rgba(255,255,255,.75);padding:0 14px;font-family:inherit;font-size:15px;color:#10183F;outline:none';
  const col6 = S('display:flex;flex-direction:column;gap:6px');
  const hint = t => html`<div style=${S('font-size:12px;line-height:1.4;color:#4A5275')}>${Lines(t)}</div>`;
  const status = t => html`<div role="status" style=${S('font-size:13px;font-weight:700;color:#1B3DB8;line-height:1.35')}>${Lines(t)}</div>`;
  const plain = t => String(t || '').replace(/^[^A-Za-z0-9]+/, '').replace(/…$/, '');
  const sparkle = html`<span style=${S('width:34px;height:34px;flex:none;border-radius:12px;background:#FFC425;color:#10183F;display:flex;align-items:center;justify-content:center')}><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2l2.2 6.3L20 10l-5.8 1.7L12 18l-2.2-6.3L4 10l5.8-1.7zM19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9z"></path></svg></span>`;
  const darkCard = 'border-radius:22px;padding:14px;background:#10183F;color:#fff;display:flex;flex-direction:column;gap:10px;box-shadow:0 10px 30px rgba(16,24,63,.3)';
  const busyCard = reads => html`
    <div role="status" style=${S(darkCard)}>
      <div style=${S('display:flex;align-items:center;gap:10px')}>${sparkle}
        <div style=${S('display:flex;flex-direction:column;gap:2px;min-width:0')}><span style=${S('font-size:15px;font-weight:900;font-style:italic')}>${plain(v.aiBtn)}</span><span style=${S('font-family:var(--mono);font-size:10.5px;font-weight:500;color:#C4D0FF')}>${reads}</span></div>
      </div>
      <div class="ai-bar" style=${S('height:6px;border-radius:3px;background:rgba(255,255,255,.15)')}></div>
    </div>`;
  // Google's best guess has another name, or is outside the post's neighborhood: ask before using its pin.
  const pinAsk = v.pinAsk && html`
    <div role="alert" class="lg" style=${S(`${GL};border-radius:22px;padding:14px;display:flex;flex-direction:column;gap:10px`)}>
      <div style=${S('display:flex;align-items:center;gap:12px')}>
        <span aria-hidden="true" style=${S('width:44px;height:44px;flex:none;border-radius:14px;background:#FFC425;color:#10183F;display:flex;align-items:center;justify-content:center;box-shadow:inset 0 2px 1px rgba(255,255,255,.6)')}>${Ico('M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z M12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5', 22, 'currentColor', 2.2)}</span>
        <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:3px')}><span style=${S('font-size:16px;font-weight:900;font-style:italic;line-height:1.15')}>Is This the Right Place?</span><span style=${S('font-size:12.5px;font-weight:600;color:#4A5275;line-height:1.35')}>${Lines(v.pinAsk.msg)}</span></span>
      </div>
      <div style=${S('display:grid;grid-template-columns:1fr 1.4fr;gap:8px')}>
        <button onClick=${v.pinAsk.yes} style=${S('height:42px;border-radius:999px;border:1.5px solid rgba(16,24,63,.14);background:rgba(255,255,255,.6);color:#10183F;font-weight:800;font-size:13.5px;cursor:pointer')}>Yes, Use It</button>
        <button onClick=${v.pinAsk.search} style=${S('height:42px;border-radius:999px;border:0;background:#10183F;color:#FFC425;font-weight:800;font-size:13.5px;cursor:pointer;box-shadow:inset 0 1.5px 0 rgba(255,255,255,.25)')}>No, Search by Name</button>
      </div>
    </div>`;
  const found = v.aiMulti && html`
    <div style=${S('display:flex;align-items:baseline;justify-content:space-between;gap:8px')}>
      <h2 style=${S('margin:0;font-size:18px;font-weight:900;font-style:italic')}>Found ${v.aiCount} Places</h2>
      <span style=${S(`font-family:var(--mono);font-size:10.5px;font-weight:700;color:${v.aiConfHigh ? '#1F9D6B' : '#B4570B'}`)}>${v.aiConfHigh ? 'High Confidence' : 'Check the Details'}</span>
    </div>
    <ul style=${S('list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px')}>
      ${v.aiRows.map((r, i) => html`
      <li key=${i} style=${S(`display:flex;align-items:center;gap:6px;padding:4px 12px 4px 4px;border-radius:18px;${ROW};${r.on ? 'box-shadow:0 0 0 2px #FF6B1A' : ''}`)}>
        <button onClick=${r.onPick} style=${S('flex:1;min-width:0;display:flex;align-items:center;gap:12px;padding:6px 8px;border:none;background:none;text-align:left;cursor:pointer;color:#10183F')}>
          <span style=${S(`width:36px;height:36px;flex:none;border-radius:12px;background:${r.bg};display:flex;align-items:center;justify-content:center`)}>${CatIcon(r.emoji, 18, r.bg === '#FFC425' ? '#10183F' : '#fff')}</span>
          <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:2px')}><span style=${S('font-size:15px;font-weight:800')}>${r.name}</span><span style=${S('font-family:var(--mono);font-size:10.5px;color:#3A4470;text-transform:uppercase')}>${r.sub}</span>${r.warn && html`<span style=${S(`font-size:12px;font-weight:700;color:${THEME.dark ? '#FFB27A' : '#B4570B'};line-height:1.35`)}>${Lines(r.warn)}</span>`}</span>
        </button>
        <button onClick=${r.onCheck} role="checkbox" aria-checked=${r.checked} aria-label=${'Include ' + r.name} style=${S(`flex:none;width:26px;height:26px;border-radius:9px;padding:0;cursor:pointer;display:flex;align-items:center;justify-content:center;${r.checked ? 'border:none;background:#1B3DB8;color:#fff' : 'border:2px solid rgba(16,24,63,.3);background:transparent'}`)}>${r.checked && Ico('M5 12l5 5 9-10', 14, 'currentColor', 3)}</button>
      </li>`)}
    </ul>`;

  // Faster than pasting: Share → Spotted In from the post itself (iPhone and Android app only).
  const shareRow = v.shareRow && html`
    <div style=${S('display:flex;align-items:center;gap:10px;padding:9px 10px 9px 12px;border-radius:16px;background:rgba(27,61,184,.07);border:1px solid rgba(27,61,184,.12)')}>
      <span aria-hidden="true" style=${S('width:30px;height:30px;flex:none;border-radius:10px;background:#1B3DB8;color:#fff;display:flex;align-items:center;justify-content:center')}>${Ico('M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6', 16, 'currentColor', 2.4)}</span>
      <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:1px')}>
        <span style=${S('font-size:13.5px;font-weight:800;color:#10183F')}>Faster from TikTok, IG or Threads</span>
        <span style=${S('font-size:12px;font-weight:600;color:#4A5275;line-height:1.3')}>Tap Share on the Post, Then Spotted In.</span>
      </span>
      ${v.shareRowHow && html`<button onClick=${v.shareRowHow} style=${S('flex:none;height:30px;padding:0 12px;border-radius:999px;border:0;background:#10183F;color:#fff;font-family:inherit;font-size:12px;font-weight:800;cursor:pointer')}>Show Me</button>`}
    </div>`;
  const linkBlock = html`
    ${shareRow}
    <div style=${col6}>
      <label for="f-url" style=${lab}>Link</label>
      <div class="fld" style=${S('display:flex;align-items:center;gap:8px;height:52px;padding:0 8px 0 14px;border-radius:16px;background:rgba(255,255,255,.75);border:1.5px solid rgba(16,24,63,.12)')}>
        <input id="f-url" value=${f.url} onChange=${v.onUrl} placeholder="TikTok, IG, Threads or Maps Link" style=${S('flex:1;min-width:0;border:none;background:transparent;font-family:var(--mono);font-size:13px;font-weight:500;color:#10183F;outline:none')} />
        ${v.hasSrcBadge ? html`<span style=${S(`flex:none;height:28px;padding:0 10px;border-radius:10px;background:${v.srcBadgeBg};color:#fff;font-family:var(--mono);font-size:10px;font-weight:700;letter-spacing:1px;display:flex;align-items:center`)}>${v.srcShort}</span>`
          : html`<button onClick=${v.pasteUrl} style=${S('flex:none;height:34px;padding:0 12px;border-radius:10px;border:none;background:#FFC425;color:#10183F;font-weight:800;font-size:13px;cursor:pointer')}>Paste</button>`}
      </div>
    </div>
    ${v.aiBusy ? busyCard(v.aiReads) : v.aiShow && !v.aiMulti && html`
    <button onClick=${v.aiRun} style=${S(`${darkCard};flex-direction:row;align-items:center;border:none;cursor:pointer;text-align:left`)}>${sparkle}<span style=${S('display:flex;flex-direction:column;gap:2px')}><span style=${S('font-size:15px;font-weight:900;font-style:italic')}>${plain(v.aiBtn)}</span><span style=${S('font-family:var(--mono);font-size:10.5px;font-weight:500;color:#C4D0FF')}>${v.aiReads}</span></span></button>`}
    ${v.aiCityAsk && html`
    <div role="alert" class="lg" style=${S(`${GL};border-radius:22px;padding:14px;display:flex;flex-direction:column;gap:10px`)}>
      <div style=${S('display:flex;align-items:center;gap:12px')}>
        <span aria-hidden="true" style=${S('width:44px;height:44px;flex:none;border-radius:14px;background:#FFC425;display:flex;align-items:center;justify-content:center;font-size:24px;box-shadow:inset 0 2px 1px rgba(255,255,255,.6)')}><span style=${S('font-size:13px;font-weight:700;color:#10183F')}>${cityCode(v.aiCityAsk)}</span></span>
        <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:3px')}><span style=${S('font-size:16px;font-weight:900;font-style:italic;line-height:1.15')}>${v.aiCityAsk.title}</span><span style=${S('font-size:12.5px;font-weight:600;color:#4A5275;line-height:1.3')}>${v.aiCityAsk.sub}</span></span>
      </div>
      <div style=${S('display:grid;grid-template-columns:1fr 1.4fr;gap:8px')}>
        <button onClick=${v.aiCityAsk.stay} style=${S('height:42px;border-radius:999px;border:1.5px solid rgba(16,24,63,.14);background:rgba(255,255,255,.6);color:#10183F;font-weight:800;font-size:13.5px;cursor:pointer')}>${v.aiCityAsk.stayLbl}</button>
        <button onClick=${v.aiCityAsk.go} style=${S('height:42px;border-radius:999px;border:0;background:#10183F;color:#FFC425;font-weight:800;font-size:13.5px;cursor:pointer;box-shadow:inset 0 1.5px 0 rgba(255,255,255,.25)')}>${v.aiCityAsk.btn}</button>
      </div>
    </div>`}
    ${v.aiHasMsg && status(v.aiMsg)}
    ${found}
    ${pinAsk}
    ${!f.url && !f.id && v.canImport && html`
    <button onClick=${v.openImport} style=${S(`display:flex;align-items:center;gap:12px;padding:10px 12px;border-radius:18px;${ROW};text-align:left;cursor:pointer;color:#10183F;font-family:inherit`)}>
      <span aria-hidden="true" style=${S('width:36px;height:36px;flex:none;border-radius:12px;background:#1F9D6B;color:#fff;display:flex;align-items:center;justify-content:center')}>${Ico(IMP_ICON, 18, 'currentColor', 2.3)}</span>
      <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:1px')}><span style=${S('font-size:14.5px;font-weight:800')}>Import from Google Maps</span><span style=${S('font-size:12px;font-weight:600;color:#4A5275')}>Bring all your saved places at once.</span></span>
      ${acChev()}
    </button>`}
    ${!f.url && hint('Paste a Post or a Google Maps Link and AI Fills in the Rest. It Even Listens to What’s Said Out Loud.')}`;

  const videoBlock = html`
    <div style=${col6}>
      <span style=${lab}>Video</span>
      <label for="f-video" style=${S('min-height:120px;border-radius:20px;border:1.5px dashed rgba(16,24,63,.3);background:rgba(255,255,255,.5);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;cursor:pointer;color:#10183F;padding:16px;text-align:center')}>
        <span style=${S('width:44px;height:44px;border-radius:14px;background:#10183F;color:#FFC425;display:flex;align-items:center;justify-content:center')}>${Ico('M4 6h12v12H4z M16 10l4-2v8l-4-2', 22)}</span>
        <span style=${S('font-size:15px;font-weight:900;font-style:italic')}>Pick a Video from Your Phone</span>
        <span style=${S('font-family:var(--mono);font-size:10.5px;font-weight:700;color:#3A4470')}>Audio + 3 Frames · Up to 10 Min</span>
      </label>
      <input id="f-video" type="file" accept="video/*" onChange=${v.onVideo} style=${S('position:absolute;width:1px;height:1px;opacity:0;pointer-events:none')} />
    </div>
    ${v.aiBusy && busyCard('Audio · On-Screen Text')}
    ${v.aiCityAsk && html`
    <div role="alert" class="lg" style=${S(`${GL};border-radius:22px;padding:14px;display:flex;flex-direction:column;gap:10px`)}>
      <div style=${S('display:flex;align-items:center;gap:12px')}>
        <span aria-hidden="true" style=${S('width:44px;height:44px;flex:none;border-radius:14px;background:#FFC425;display:flex;align-items:center;justify-content:center;font-size:24px;box-shadow:inset 0 2px 1px rgba(255,255,255,.6)')}><span style=${S('font-size:13px;font-weight:700;color:#10183F')}>${cityCode(v.aiCityAsk)}</span></span>
        <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:3px')}><span style=${S('font-size:16px;font-weight:900;font-style:italic;line-height:1.15')}>${v.aiCityAsk.title}</span><span style=${S('font-size:12.5px;font-weight:600;color:#4A5275;line-height:1.3')}>${v.aiCityAsk.sub}</span></span>
      </div>
      <div style=${S('display:grid;grid-template-columns:1fr 1.4fr;gap:8px')}>
        <button onClick=${v.aiCityAsk.stay} style=${S('height:42px;border-radius:999px;border:1.5px solid rgba(16,24,63,.14);background:rgba(255,255,255,.6);color:#10183F;font-weight:800;font-size:13.5px;cursor:pointer')}>${v.aiCityAsk.stayLbl}</button>
        <button onClick=${v.aiCityAsk.go} style=${S('height:42px;border-radius:999px;border:0;background:#10183F;color:#FFC425;font-weight:800;font-size:13.5px;cursor:pointer;box-shadow:inset 0 1.5px 0 rgba(255,255,255,.25)')}>${v.aiCityAsk.btn}</button>
      </div>
    </div>`}
    ${v.aiHasMsg && status(v.aiMsg)}
    ${found}
    ${pinAsk}
    ${hint('The Video Stays on Your Phone. Only the Sound and Three Stills Are Sent So AI Can Find the Places.')}`;

  const nameField = html`
    <div style=${col6}>
      <label for="f-name" style=${lab}>Place Name</label>
      <input id="f-name" value=${f.name} onChange=${v.onName} autocomplete="off" placeholder="Start Typing, E.g. Devoción" style=${S(`height:52px;${inp};font-size:16px;font-weight:600`)} />
      ${v.suggBusy && html`<div role="status" style=${S('font-family:var(--mono);font-size:11px;font-weight:700;color:#3A4470')}>Looking It Up…</div>`}
      ${v.hasSugg && html`
      <div style=${S(`display:flex;flex-direction:column;border-radius:18px;overflow:hidden;${ROW}`)}>
        <div style=${S('display:flex;align-items:center;justify-content:space-between;padding:9px 14px 6px')}>
          <span style=${S('font-family:var(--mono);font-size:10px;font-weight:700;letter-spacing:1px;color:#3A4470;text-transform:uppercase')}>${v.suggTitle}</span>
          <button onClick=${v.closeSugg} style=${S('border:0;background:transparent;color:#1B3DB8;font-weight:800;font-size:12px;cursor:pointer;padding:0')}>None of These</button>
        </div>
        ${v.suggRows.map((r, i) => html`
        <button key=${i} onClick=${r.onPick} style=${S('display:flex;align-items:center;gap:10px;text-align:left;padding:9px 14px;border:0;border-top:1px solid rgba(16,24,63,.07);background:transparent;cursor:pointer;color:#10183F')}>
          <span style=${S(`width:32px;height:32px;border-radius:11px;background:${r.bg};flex:none;display:flex;align-items:center;justify-content:center`)}>${CatIcon(r.emoji, 16, r.bg === '#FFC425' ? '#10183F' : '#fff')}</span>
          <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:1px')}><span style=${S('font-weight:800;font-size:14px')}>${r.name}</span><span style=${S('font-family:var(--mono);font-size:10.5px;color:#3A4470')}>${r.sub}</span></span>
        </button>`)}
        ${v.suggGoogle && html`<div style=${S('padding:6px 14px 8px;border-top:1px solid rgba(16,24,63,.07);font-family:var(--mono);font-size:10px;font-weight:700;color:#5A6080;text-align:right')}>Suggestions from Google</div>`}
      </div>`}
      ${v.webShow && html`<button onClick=${v.webFind} style=${S(`${darkCard};flex-direction:row;align-items:center;padding:10px 12px;border:none;cursor:pointer;text-align:left`)}>${sparkle}<span style=${S('font-size:14px;font-weight:900;font-style:italic')}>${plain(v.webLabel)}</span></button>`}
      ${v.webBusy && html`<div role="status" style=${S(darkCard)}><div style=${S('display:flex;align-items:center;gap:10px')}>${sparkle}<span style=${S('font-size:15px;font-weight:900;font-style:italic')}>Searching the Web</span></div><div class="ai-bar" style=${S('height:6px;border-radius:3px;background:rgba(255,255,255,.15)')}></div></div>`}
      ${v.webHasMsg && status(v.webMsg)}
    </div>`;

  const details = html`
    <h2 style=${S('margin:6px 0 0;font-size:18px;font-weight:900;font-style:italic')}>${f.id ? 'Details' : mode === 'name' ? 'The Rest' : 'Details'}</h2>
    ${mode !== 'name' && nameField}
    <div style=${col6}>
      <label for="f-look" style=${lab}>Location</label>
      <div style=${S('display:flex;gap:8px')}>
        <input id="f-look" value=${v.lookQ} onChange=${v.onLookQ} onKeyDown=${v.onLookKey} placeholder="Search an Address or Place" style=${S(`flex:1;min-width:0;height:52px;${inp}`)} />
        <button onClick=${v.runLookup} style=${S('flex:none;height:52px;padding:0 16px;border-radius:16px;border:0;background:#1B3DB8;color:#fff;font-weight:800;font-size:14px;cursor:pointer')}>${v.lookBtn}</button>
      </div>
      ${v.lookHasMsg && html`<div style=${S('font-size:12px;font-weight:600;color:#E8242C')}>${Lines(v.lookMsg)}</div>`}
      ${v.lookHasResults && html`
      <div style=${S(`display:flex;flex-direction:column;border-radius:18px;overflow:hidden;${ROW}`)}>
        ${v.lookResults.map((r, i) => html`
        <button key=${i} onClick=${r.onPick} style=${S(`display:flex;flex-direction:column;gap:2px;text-align:left;padding:10px 14px;border:0;${i ? 'border-top:1px solid rgba(16,24,63,.07);' : ''}background:transparent;cursor:pointer;color:#10183F`)}>
          <span style=${S('font-weight:800;font-size:14px')}>${r.title}</span><span style=${S('font-size:12px;font-weight:600;color:#4A5275')}>${r.sub}</span>
        </button>`)}
      </div>`}
      ${v.hasPin && html`
      <div style=${S('display:flex;align-items:center;justify-content:space-between;gap:10px;background:#1F9D6B;color:#fff;border-radius:18px;padding:12px 14px')}>
        <div style=${S('display:flex;flex-direction:column;gap:2px;min-width:0')}><span style=${S('font-weight:800;font-size:15px')}>Pin Dropped</span><span style=${S('font-family:var(--mono);font-size:11px;font-weight:500')}>${v.pinLine}</span></div>
        <button onClick=${v.startPlacing} style=${S('flex:none;height:36px;padding:0 14px;border:0;border-radius:999px;background:#FFFFFF;color:#1F9D6B;font-weight:800;font-size:13px;cursor:pointer')}>Move Pin</button>
      </div>`}
      ${v.noPin && html`
        <button onClick=${v.startPlacing} style=${S('height:52px;border-radius:16px;border:1.5px dashed #1B3DB8;background:rgba(255,255,255,.5);color:#1B3DB8;font-weight:800;font-size:15px;cursor:pointer')}>Drop a Pin on the Map</button>
        ${hint('Or Just Pick a Neighborhood Below and I’ll Place It There.')}`}
    </div>
    <div style=${col6}>
      <span style=${lab}>Category</span>
      <div style=${S('display:flex;flex-wrap:wrap;gap:8px')}>
        ${v.formCats.map((c, i) => html`
        <button key=${i} onClick=${c.onClick} style=${S(`display:flex;align-items:center;gap:7px;height:38px;padding:0 13px;border-radius:999px;${c.bg === '#fff' ? ROW : `border:none;background:${c.bg};box-shadow:0 6px 16px rgba(16,24,63,.18)`};color:${c.fg};font-weight:${c.bg === '#fff' ? 700 : 800};font-size:13px;cursor:pointer`)}><span style=${S(`width:9px;height:9px;border-radius:50%;background:${c.dot}`)}></span>${c.name}</button>`)}
        <button onClick=${v.toggleNewCat} style=${S('height:38px;padding:0 13px;border-radius:999px;border:1.5px dashed rgba(16,24,63,.32);background:transparent;color:#10183F;font-weight:700;font-size:13px;cursor:pointer')}>+ New Category</button>
      </div>
      ${f.newCatOpen && html`
      <div style=${S(`border-radius:20px;padding:14px;display:flex;flex-direction:column;gap:12px;${ROW}`)}>
        <input id="f-newcat" value=${f.newCatName} onChange=${v.onNewCatName} placeholder="E.g. Matcha Spots" aria-label="New Category Name" style=${S(`height:46px;${inp}`)} />
        <span style=${lab}>Icon</span>
        <div style=${S('display:flex;flex-wrap:wrap;gap:6px')}>
          ${v.emojiChoices.map((m, i) => html`<button key=${i} onClick=${m.onClick} aria-label=${'Icon ' + m.e} aria-pressed=${m.ring === '#10183F'} style=${S(`width:40px;height:40px;border-radius:12px;padding:0;cursor:pointer;display:flex;align-items:center;justify-content:center;${m.ring === '#10183F' ? 'border:none;background:#10183F;color:#FFC425' : 'border:1px solid rgba(255,255,255,.95);background:rgba(255,255,255,.6);color:#10183F'}`)}>${CatIcon(m.e, 19, 'currentColor')}</button>`)}
        </div>
        <span style=${lab}>Pin Color</span>
        <div style=${S('display:flex;gap:10px;align-items:center')}>
          ${v.swatches.map((w, i) => html`<button key=${i} onClick=${w.onClick} aria-label=${'Color ' + (i + 1)} style=${S(`width:30px;height:30px;border-radius:50%;background:${w.color};border:3px solid ${w.ring === '#fff' ? '#FFFFFF' : w.ring};cursor:pointer;padding:0;box-shadow:0 2px 6px rgba(16,24,63,.2)`)}></button>`)}
        </div>
        <button onClick=${v.addCat} style=${S('height:44px;border-radius:14px;border:0;background:#10183F;color:#fff;font-weight:800;font-size:14px;cursor:pointer')}>Create Category</button>
      </div>`}
    </div>
    ${v.showPrice && html`
    <div style=${col6}>
      <span style=${lab}>Price Range</span>
      <div style=${S('display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px')}>
        ${v.priceChips.map((p, i) => html`
        <button key=${i} onClick=${p.onClick} style=${S(`height:46px;border-radius:14px;${p.bg === '#fff' ? ROW : `border:none;background:${p.bg}`};color:${p.fg};font-family:var(--mono);font-weight:700;font-size:15px;cursor:pointer`)}>${p.label}</button>`)}
      </div>
      ${hint(v.priceHint)}
    </div>`}
    <div style=${col6}>
      <label for="f-area" style=${lab}>Neighborhood</label>
      <select id="f-area" value=${f.area} onChange=${v.onArea} style=${S(`height:52px;${inp};padding:0 12px;font-weight:600`)}>
        <option value="auto">Auto-Detect from Pin</option>
        ${v.areaGroups.map(g => html`<optgroup key=${g.b} label=${g.b}>${g.areas.map(a => html`<option key=${a.name} value=${a.name}>${a.name}</option>`)}</optgroup>`)}
      </select>
    </div>
    <div style=${col6}>
      <label for="f-addr" style=${lab}>Address or Cross Streets</label>
      <input id="f-addr" value=${f.address} onChange=${v.onAddress} placeholder="Optional — Helps Google Maps Find It" style=${S(`height:52px;${inp}`)} />
    </div>
    <div style=${col6}>
      <label for="f-note" style=${lab}>Notes</label>
      <textarea id="f-note" value=${f.note} onChange=${v.onNote} placeholder="What to Order, When to Go…" rows="3" style=${S(`${inp};padding:12px 14px;resize:none;line-height:1.45`)}></textarea>
      ${hint('Each Sentence Shows on Its Own Line.')}
    </div>
    <div style=${col6}>
      <label for="f-evn" style=${lab}>Event</label>
      <input id="f-evn" value=${f.evN || ''} onChange=${v.onEvN} placeholder="Pop-Up, Market, Supper Club…" style=${S(`height:52px;${inp}`)} />
      ${(f.evN || '').trim() && html`
      <div style=${S('display:grid;grid-template-columns:1fr 1fr;gap:8px')}>
        <label style=${S('display:flex;flex-direction:column;gap:4px;font-size:11.5px;font-weight:700;color:#4A5275')}>Starts<input type="date" value=${f.evD1 || ''} onChange=${v.onEvD1} style=${S(`height:46px;${inp}`)} /></label>
        <label style=${S('display:flex;flex-direction:column;gap:4px;font-size:11.5px;font-weight:700;color:#4A5275')}>Ends<input type="date" value=${f.evD2 || ''} min=${f.evD1 || ''} onChange=${v.onEvD2} style=${S(`height:46px;${inp}`)} /></label>
      </div>
      <input aria-label="Event Time" value=${f.evTm || ''} onChange=${v.onEvTm} placeholder="Time, e.g. 7 PM" style=${S(`height:46px;${inp}`)} />`}
      ${hint('Only for Something with a Date. It Drops Off Your Map Once It’s Over.')}
    </div>
    <div style=${col6}>
      <label for="f-order" style=${lab}>What to Order</label>
      <input id="f-order" value=${f.order || ''} onChange=${v.onOrderField} placeholder="Vodka Pizza, Tiramisu" style=${S(`height:52px;${inp}`)} />
      ${hint('Separate Them with Commas. The First One Gets a Star.')}
    </div>
    ${v.showReserveField && html`
    <div style=${col6}>
      <label for="f-reserve" style=${lab}>Booking Link</label>
      <input id="f-reserve" type="url" inputmode="url" value=${f.reserve || ""} onChange=${v.onReserveField} placeholder="Resy, OpenTable, Tock or Their Website" style=${S(`height:52px;${inp}`)} />
      ${hint('Optional. The Place Card’s Reserve Button Opens It.')}
    </div>`}
    ${v.showPubField && html`
    <button type="button" role="switch" aria-checked=${!!f.pub} onClick=${v.togglePubField} style=${S('display:flex;align-items:center;gap:12px;border:0;background:none;padding:4px 2px;text-align:left;cursor:pointer;color:#10183F;font-family:inherit')}>
      <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:2px')}><span style=${S('font-size:15px;font-weight:800')}>On My Public Map</span><span style=${S('font-size:11.5px;font-weight:600;color:#6A7090')}>Anyone with Your Map Link Can See It.</span></span>
      <span style=${S(`width:50px;height:30px;flex:none;border-radius:999px;padding:3px;background:${f.pub ? '#1F9D6B' : 'rgba(16,24,63,.16)'};display:flex;justify-content:${f.pub ? 'flex-end' : 'flex-start'}`)}><span style=${S('width:24px;height:24px;border-radius:50%;background:#FFFFFF;box-shadow:0 2px 5px rgba(16,24,63,.25)')}></span></span>
    </button>`}
    ${v.showFprivField && html`
    <button type="button" role="switch" aria-checked=${!!f.fpriv} onClick=${v.toggleFprivField} style=${S('display:flex;align-items:center;gap:12px;border:0;background:none;padding:4px 2px;text-align:left;cursor:pointer;color:#10183F;font-family:inherit')}>
      <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:2px')}><span style=${S('font-size:15px;font-weight:800')}>Keep This One from Friends</span><span style=${S('font-size:11.5px;font-weight:600;color:#6A7090')}>Friends Won’t See This Spot.</span></span>
      ${frSw(!!f.fpriv)}
    </button>`}
    ${f.id && html`<div style=${S('display:flex;justify-content:center')}><button onClick=${() => { const sure = v.delLabel !== 'Delete'; v.deleteSel(); if (sure) v.closeAdd(); }} style=${S('border:0;background:none;color:#E8242C;font-weight:800;font-size:14px;cursor:pointer;padding:8px')}>${v.delLabel === 'Delete' ? 'Delete This Spot' : v.delLabel}</button></div>`}`;

  const seg = (m, label) => html`<button role="tab" aria-selected=${mode === m} onClick=${() => v.setAddMode(m)} style=${S(`height:38px;border:none;border-radius:12px;background:${mode === m ? '#FFFFFF' : 'transparent'};color:${mode === m ? '#10183F' : '#3A4470'};font-size:13px;font-weight:${mode === m ? 800 : 700};cursor:pointer;${mode === m ? 'box-shadow:0 2px 8px rgba(16,24,63,.12)' : ''}`)}>${label}</button>`;
  const multiBtn = v.aiMulti && !f.id;
  return html`
  <div data-screen-label="Add Spot" aria-hidden=${!open} style=${S(`position:absolute;inset:0;z-index:1100;pointer-events:${open ? 'auto' : 'none'}`)}>
    <div onClick=${v.closeAdd} style=${S(`position:absolute;inset:0;background:rgba(16,24,63,.18);opacity:${open ? 1 : 0};transition:opacity .3s`)}></div>
    <section ref=${dragDown(v.closeAdd)} style=${S(`position:absolute;left:8px;right:8px;top:${T(54)};bottom:${B(8)};${GL2};border-radius:38px;display:flex;flex-direction:column;transform:translateY(${open ? '0' : 'calc(100% + 80px)'});transition:transform .38s cubic-bezier(.2,.8,.2,1)`)}>
      <div style=${S('flex:none;padding:12px 18px 0;display:flex;flex-direction:column;gap:16px')}>
        ${Grab()}
        <div style=${S('display:flex;align-items:center;justify-content:space-between;gap:10px')}>
          <div style=${S('min-width:0')}>
            <h1 style=${S('margin:0;font-size:30px;font-weight:900;font-style:italic;font-stretch:100%;letter-spacing:-.6px')}>${v.formTitle}</h1>
            ${v.formFor && html`<div style=${S('font-size:13px;font-weight:700;color:#F45FA0;margin-top:2px')}>Just for “${v.formFor}”</div>`}
          </div>
          <button onClick=${v.closeAdd} aria-label="Close" style=${S('flex:none;width:40px;height:40px;border-radius:50%;border:1px solid rgba(255,255,255,.9);background:rgba(255,255,255,.6);color:#10183F;display:flex;align-items:center;justify-content:center;cursor:pointer')}>${Ico('M6 6l12 12M18 6L6 18', 16, 'currentColor', 2.8)}</button>
        </div>
        ${!f.id && html`
        <div role="tablist" aria-label="How to Add" style=${S('display:grid;grid-template-columns:repeat(3,minmax(0,1fr));padding:4px;border-radius:16px;background:rgba(16,24,63,.08)')}>
          ${seg('link', 'Paste a Link')}${seg('video', 'From a Video')}${seg('name', 'By Name')}
        </div>`}
      </div>
      <div class="noscroll" style=${S('flex:1;min-height:0;overflow-y:auto;padding:16px 18px 16px;display:flex;flex-direction:column;gap:16px')}>
        ${!f.id && (mode === 'link' ? linkBlock : mode === 'video' ? videoBlock : nameField)}
        ${f.id && nameField}
        ${details}
      </div>
      <div style=${S('flex:none;padding:0 18px 20px')}>
        ${multiBtn ? html`<button onClick=${v.aiAddAll} disabled=${!v.aiPickCount} style=${S(`width:100%;height:58px;border-radius:20px;border:none;background:${v.aiPickCount ? '#FF6B1A' : '#A9ADC2'};color:#fff;font-size:17px;font-weight:900;font-style:italic;font-stretch:100%;cursor:pointer;box-shadow:${v.aiPickCount ? '0 10px 26px rgba(255,107,26,.5),inset 0 1px 0 rgba(255,255,255,.45)' : 'none'}`)}>${v.aiAddAllLabel}</button>`
          : html`<button onClick=${v.save} style=${S(`width:100%;height:58px;border-radius:20px;border:none;background:${v.saveBg};color:#fff;font-size:17px;font-weight:900;font-style:italic;font-stretch:100%;cursor:pointer;box-shadow:${v.saveBg === '#FF6B1A' ? '0 10px 26px rgba(255,107,26,.5),' : ''}inset 0 1px 0 rgba(255,255,255,.45)`)}>${v.saveLabel}</button>`}
      </div>
    </section>
  </div>`;
}

// Your Account, drawn like a transit pass and a timetable: a navy pass card on top, then numbered sections of flat
// rows (label left, value right in mono). Name, username and password open an editor right under their row.
const AC_LINE = ['#FF6B1A', '#FFC425', '#1F9D6B', '#F45FA0'];
const acField = 'width:100%;box-sizing:border-box;height:46px;border-radius:12px;border:1.5px solid rgba(16,24,63,.14);background:#FFFFFF;padding:0 12px;font-family:inherit;font-size:16px;font-weight:700;color:#10183F;outline:none';
const acBtn = (bg, fg) => `height:40px;padding:0 16px;border-radius:999px;border:0;background:${bg};color:${fg};font-family:inherit;font-size:14px;font-weight:800;cursor:pointer;white-space:nowrap`;
const acSec = (n, t) => html`<div style=${S('margin-top:8px;padding:10px 4px 0;border-top:1px solid rgba(16,24,63,.12);font-size:13px;font-weight:650;color:#10183F')}>${t}</div>`;
const acGroup = (...kids) => html`<div style=${S('background:#FFFFFF;border:1px solid rgba(16,24,63,.09);border-radius:18px;overflow:hidden;display:flex;flex-direction:column')}>${kids}</div>`;
const acHair = () => html`<div aria-hidden="true" style=${S('height:1px;margin-left:14px;background:rgba(16,24,63,.08)')}></div>`;
// One row: a label, a value in mono, and an action ("Change", a chevron, or whatever is passed).
const acRow = (label, value, action, onClick, opts) => {
  const o = opts || {}, inner = html`
    <span style=${S(`flex:none;font-size:15px;font-weight:800;color:${o.color || '#10183F'}`)}>${label}</span>
    <span style=${S(`flex:1;min-width:0;text-align:right;font-size:14px;font-weight:600;color:#4A5275;overflow:hidden;text-overflow:ellipsis;white-space:nowrap`)}>${value}</span>
    ${action}`;
  const st = S(`min-height:52px;width:100%;box-sizing:border-box;padding:8px 14px;display:flex;align-items:center;gap:12px;border:0;background:${o.open ? 'rgba(16,24,63,.035)' : 'transparent'};font-family:inherit;text-align:left;color:#10183F;${onClick ? 'cursor:pointer' : ''}`);
  return onClick ? html`<button onClick=${onClick} aria-expanded=${o.expand == null ? undefined : !!o.open} style=${st}>${inner}</button>` : html`<div style=${st}>${inner}</div>`;
};
const acAct = (t, open) => html`<span style=${S(`flex:none;font-size:13px;font-weight:800;color:${open ? '#4A5275' : '#1B3DB8'}`)}>${open ? 'Cancel' : t}</span>`;
const acChev = () => Ico('M9 6l6 6-6 6', 16, '#4A5275', 2.4);
const acErr = m => m && html`<div role="status" style=${S('font-size:12.5px;font-weight:700;line-height:1.4;color:#E8242C')}>${Lines(m)}</div>`;
const acEditor = (...kids) => html`<div style=${S('padding:4px 14px 14px;background:rgba(16,24,63,.035);display:flex;flex-direction:column;gap:10px')}>${kids}</div>`;
const acLab = (id, t) => html`<label for=${id} style=${S(`${MONO};font-size:10px;font-weight:700;letter-spacing:1.1px;color:#4A5275`)}>${t}</label>`;

function AccountSheet(v) {
  const a = v.acct || {}, u = v.frUser, p = v.pub || {}, plus = v.plusAcct, ed = a.edit || '';
  const uname = u && u.name ? '@' + u.name : '';
  const eye = on => on ? Ico('M3 3l18 18 M10.6 10.6a2 2 0 0 0 2.8 2.8 M9.9 5.1A9.8 9.8 0 0 1 12 5c5 0 9 5 10 7a13 13 0 0 1-3 3.8 M6.1 6.1A13 13 0 0 0 2 12c1 2 5 7 10 7a9.7 9.7 0 0 0 4-.9', 18, 'currentColor', 2) : Ico('M2 12c1-2 5-7 10-7s9 5 10 7c-1 2-5 7-10 7S3 14 2 12z M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', 18, 'currentColor', 2);
  const strength = ['Too Short', 'OK', 'Good', 'Strong'][a.pwStrength || 0];
  return html`
  <div onClick=${v.closeAcct} style=${S('position:absolute;inset:0;z-index:1050;background:rgba(16,24,63,.32);display:flex;flex-direction:column;justify-content:flex-end')}>
    <div class="acct" ref=${dragDown(v.closeAcct)} data-sheet role="dialog" aria-modal="true" aria-label="Your Account" onClick=${e => e.stopPropagation()} style=${S(`width:100%;max-width:560px;align-self:center;box-sizing:border-box;max-height:calc(100% - ${T(58)});overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;background:#FFF3DF;border-radius:28px 28px 0 0;box-shadow:0 -12px 40px rgba(16,24,63,.22);padding:0 16px ${B(28)};display:flex;flex-direction:column;gap:12px`)}>
      <div ref=${dragHandle(v.closeAcct, null)} style=${S('position:sticky;top:0;z-index:2;margin:0 -16px;padding:8px 16px 10px;background:#FFF3DF;display:flex;flex-direction:column;gap:10px;touch-action:none;border-bottom:1px solid rgba(16,24,63,.06)')}>
        ${Grab()}
        <div style=${S('display:flex;align-items:flex-end;justify-content:space-between;gap:10px')}>
        <div style=${S('display:flex;flex-direction:column;gap:4px')}>
          <h2 style=${S('margin:0;font-size:26px;line-height:1;letter-spacing:-.6px;font-weight:900;color:#10183F')}>Your Account</h2>
        </div>
        <button onClick=${v.closeAcct} aria-label="Close Your Account" style=${S(acBtn('#10183F', '#FFFFFF') + ';height:44px;display:flex;align-items:center;gap:6px')}>${Ico('M6 6l12 12 M18 6L6 18', 15, '#FFFFFF', 2.6)}Done</button>
        </div>
      </div>

      <section aria-label="Your Pass" style=${S('position:relative;overflow:hidden;border-radius:22px;background:#10183F;color:#FFFFFF;padding:16px 16px 22px;display:flex;flex-direction:column;gap:14px')}>
        <div style=${S('display:flex;align-items:center;gap:14px')}>
          ${Avatar(v.avatarSrc, v.avatarInitial, 60, '#1B3DB8', 'border:2px solid rgba(255,255,255,.9)')}
          <div style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:5px')}>
            <span style=${S('font-size:21px;line-height:1.1;font-weight:900;letter-spacing:-.3px;color:#FFFFFF;overflow:hidden;text-overflow:ellipsis;white-space:nowrap')}>${a.name || 'Add Your Name'}</span>
            <span style=${S('font-size:14.5px;font-weight:800;color:#FFC425;overflow:hidden;text-overflow:ellipsis;white-space:nowrap')}>${uname || 'No Username Yet'}</span>
          </div>
        </div>
        <div style=${S('display:grid;grid-template-columns:1fr auto;gap:10px 14px;padding-top:12px;border-top:1.5px dashed rgba(255,255,255,.22)')}>
          <span style=${S('display:flex;flex-direction:column;gap:3px;min-width:0')}><span style=${S(`${MONO};font-size:9.5px;font-weight:700;letter-spacing:1.1px;color:rgba(255,255,255,.55)`)}>Signed In As</span><span style=${S('font-size:13.5px;font-weight:700;color:#FFFFFF;overflow:hidden;text-overflow:ellipsis;white-space:nowrap')}>${a.email || v.syncEmail}</span></span>
          ${a.since && html`<span style=${S('display:flex;flex-direction:column;gap:3px;text-align:right')}><span style=${S(`${MONO};font-size:9.5px;font-weight:700;letter-spacing:1.1px;color:rgba(255,255,255,.55)`)}>Member Since</span><span style=${S('font-size:13.5px;font-weight:700;color:#FFFFFF')}>${a.since}</span></span>`}
        </div>
        <div aria-hidden="true" style=${S('position:absolute;left:0;right:0;bottom:0;height:6px;display:flex')}>${AC_LINE.map(c => html`<span key=${c} style=${S(`flex:1;background:${c}`)}></span>`)}</div>
      </section>

      ${acSec('01', 'Profile')}
      ${acGroup(
        html`<div style=${S('min-height:60px;padding:8px 14px;display:flex;align-items:center;gap:12px')}>
          <span style=${S('flex:1;font-size:15px;font-weight:800;color:#10183F')}>Photo</span>
          ${v.hasAvatar && !v.avatarBusy && html`<button onClick=${v.removeAvatar} style=${S('border:0;background:none;padding:6px 4px;font-family:inherit;font-size:13px;font-weight:800;color:#4A5275;cursor:pointer')}>Remove</button>`}
          <label class=${v.avatarBusy ? 'ai-busy' : ''} style=${S('position:relative;display:flex;align-items:center;gap:10px;cursor:pointer;font-size:13px;font-weight:800;color:#1B3DB8')}>
            ${v.avatarBusy ? 'Saving…' : v.hasAvatar ? 'Change' : 'Add Photo'}
            ${Avatar(v.avatarSrc, v.avatarInitial, 40, '#1B3DB8')}
            <input type="file" accept="image/*" onChange=${v.onAvatarFile} disabled=${v.avatarBusy} aria-label="Profile Photo" style=${S('position:absolute;width:1px;height:1px;opacity:0;pointer-events:none')}/>
          </label>
        </div>`,
        v.avatarMsg && html`<div style=${S('padding:0 14px 10px')}>${acErr(v.avatarMsg)}</div>`,
        acHair(),
        acRow('Name', a.name || 'Not Set', acAct('Change', ed === 'name'), a.open && a.open('name'), { open: ed === 'name', expand: true }),
        ed === 'name' && acEditor(html`<form onSubmit=${a.saveName} style=${S('display:flex;flex-direction:column;gap:8px')}>
          ${acLab('ac-name', 'Name Friends See')}
          <div style=${S('display:flex;gap:8px')}>
            <input id="ac-name" value=${a.nameDraft} onInput=${a.onName} autocomplete="name" maxlength="40" placeholder="Your Name" style=${S(acField + ';flex:1;min-width:0')}/>
            <button type="submit" disabled=${a.nameBusy} class=${a.nameBusy ? 'ai-busy' : ''} style=${S(acBtn('#FF6B1A', '#FFFFFF') + ';height:46px')}>${a.nameBusy ? 'Saving…' : 'Save'}</button>
          </div>
          ${acErr(a.nameMsg)}
        </form>`),
        u && u.ready && acHair(),
        u && u.ready && acRow('Username', uname || 'Pick One', acAct(u.has ? 'Change' : 'Pick', ed === 'username'), a.open && a.open('username'), { open: ed === 'username', expand: true }),
        u && u.ready && ed === 'username' && acEditor(html`<form onSubmit=${u.save} style=${S('display:flex;flex-direction:column;gap:8px')}>
          ${acLab('ac-user', u.has ? 'New Username' : 'Pick a Username')}
          <div style=${S('display:flex;gap:8px')}>
            <span style=${S(acField + ';flex:1;min-width:0;display:flex;align-items:center;gap:2px')}>
              <span aria-hidden="true" style=${S(`${MONO};font-size:15px;font-weight:700;color:#4A5275`)}>@</span>
              <input id="ac-user" value=${u.draft} onInput=${u.onInput} autocapitalize="none" autocorrect="off" spellcheck="false" autocomplete="username" maxlength="21" placeholder="kotis" style=${S(`flex:1;min-width:0;border:0;outline:none;background:transparent;${MONO};font-size:16px;font-weight:700;color:#10183F`)}/>
            </span>
            <button type="submit" disabled=${u.busy} class=${u.busy ? 'ai-busy' : ''} style=${S(acBtn('#FF6B1A', '#FFFFFF') + ';height:46px')}>${u.busy ? 'Saving…' : 'Save'}</button>
          </div>
          ${u.msg ? acErr(u.msg) : html`<span style=${S('font-size:12px;font-weight:600;color:#4A5275')}>3 to 20 Letters, Numbers, _ or . Friends Find You by It.</span>`}
        </form>`),
        acHair(),
        acRow('Email', a.email || v.syncEmail, Ico(LOCK_I, 15, '#8A8FA8'))
      )}

      ${acSec('02', 'Security')}
      ${acGroup(
        acRow('Password', a.pwRecover ? 'Set a New One' : '••••••••', acAct('Change', ed === 'password'), a.open && a.open('password'), { open: ed === 'password', expand: true }),
        ed === 'password' && acEditor(html`<form onSubmit=${a.savePw} style=${S('display:flex;flex-direction:column;gap:10px')}>
          <input type="email" autocomplete="username" value=${a.email} readonly aria-hidden="true" tabindex="-1" style=${S('position:absolute;width:1px;height:1px;opacity:0;pointer-events:none')}/>
          ${!a.pwRecover && html`<div style=${S('display:flex;flex-direction:column;gap:6px')}>
            ${acLab('ac-pw-cur', 'Current Password')}
            <input id="ac-pw-cur" type=${a.pwShow ? 'text' : 'password'} value=${a.pwCur} onInput=${a.onPwCur} autocomplete="current-password" autocapitalize="off" autocorrect="off" spellcheck="false" style=${S(acField)}/>
          </div>`}
          <div style=${S('display:flex;flex-direction:column;gap:6px')}>
            ${acLab('ac-pw-new', 'New Password')}
            <span style=${S('position:relative;display:flex')}>
              <input id="ac-pw-new" type=${a.pwShow ? 'text' : 'password'} value=${a.pwNew} onInput=${a.onPwNew} autocomplete="new-password" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="At Least 6 Characters" style=${S(acField + ';padding-right:48px')}/>
              <button type="button" onClick=${a.togglePw} aria-label=${a.pwShow ? 'Hide Passwords' : 'Show Passwords'} aria-pressed=${a.pwShow} style=${S('position:absolute;right:5px;top:5px;width:36px;height:36px;border-radius:10px;border:0;background:transparent;color:#4A5275;display:flex;align-items:center;justify-content:center;cursor:pointer')}>${eye(a.pwShow)}</button>
            </span>
            ${a.pwNew && html`<span style=${S('display:flex;align-items:center;gap:10px')}>
              <span aria-hidden="true" style=${S('flex:1;display:grid;grid-template-columns:repeat(3,1fr);gap:4px')}>${[1, 2, 3].map(i => html`<span key=${i} style=${S(`height:4px;border-radius:2px;background:${a.pwStrength >= i ? ['', '#FFC425', '#1F9D6B', '#1F9D6B'][a.pwStrength] : 'rgba(16,24,63,.12)'}`)}></span>`)}</span>
              <span style=${S(`${MONO};flex:none;width:72px;text-align:right;font-size:11px;font-weight:700;color:${a.pwStrength ? '#4A5275' : '#E8242C'}`)}>${strength}</span>
            </span>`}
          </div>
          ${acErr(a.pwMsg)}
          <div style=${S('display:flex;align-items:center;gap:10px;flex-wrap:wrap')}>
            <button type="submit" disabled=${a.pwBusy} class=${a.pwBusy ? 'ai-busy' : ''} style=${S(acBtn('#FF6B1A', '#FFFFFF') + ';height:44px')}>${a.pwBusy ? 'Saving…' : 'Change Password'}</button>
            ${!a.pwRecover && (a.pwSent
              ? html`<span role="status" style=${S('font-size:12.5px;font-weight:700;color:#1F9D6B')}>Reset Link Sent to Your Email.</span>`
              : html`<button type="button" onClick=${a.sendReset} style=${S('border:0;background:none;padding:6px 2px;font-family:inherit;font-size:13px;font-weight:800;color:#1B3DB8;cursor:pointer')}>Forgot It? Email Me a Link</button>`)}
          </div>
        </form>`)
      )}

      ${plus && acSec('03', 'Plan')}
      ${plus && acGroup(html`<button onClick=${plus.open} style=${S('min-height:60px;width:100%;box-sizing:border-box;padding:8px 14px;display:flex;align-items:center;gap:12px;border:0;background:transparent;font-family:inherit;text-align:left;color:#10183F;cursor:pointer')}>
        <span style=${S('width:32px;height:32px;flex:none;border-radius:9px;background:#FFC425;color:#10183F;display:flex;align-items:center;justify-content:center')}>${Ico('M12 3l2.6 5.6 6 .7-4.4 4.1 1.2 6L12 16.4 6.6 19.4l1.2-6L3.4 9.3l6-.7z', 17, '#10183F', 2.2)}</span>
        <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:2px')}>
          <span style=${S('font-size:15px;font-weight:800')}>${plus.on ? 'Spotted In Plus' : 'Get Spotted In Plus'}</span>
          <span style=${S(`${MONO};font-size:11.5px;font-weight:600;color:#4A5275`)}>${plus.sub}</span>
        </span>${acChev()}</button>`)}

      ${acSec(plus ? '04' : '03', 'App')}
      ${acGroup(
        html`<div style=${S('padding:10px 14px 12px;display:flex;flex-direction:column;gap:8px')}>
          <span style=${S('font-size:15px;font-weight:800;color:#10183F')}>Appearance</span>
          <div role="radiogroup" aria-label="Appearance" style=${S('display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:3px;padding:3px;border-radius:12px;background:rgba(16,24,63,.07)')}>
            ${v.themeOpts.map(t => html`<button key=${t.key} role="radio" aria-checked=${t.on} onClick=${t.onClick} style=${S(`height:36px;border:0;border-radius:9px;font-family:inherit;font-size:13px;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:6px;background:${t.on ? '#10183F' : 'transparent'};font-weight:800;color:${t.on ? '#FFFFFF' : '#4A5275'}`)}>${Ico(t.icon, 15, 'currentColor', 2.3)}${t.label}</button>`)}
          </div>
          <span style=${S('font-size:11.5px;font-weight:600;color:#6A7090')}>Automatic Follows Your Phone’s Light or Dark Setting.</span>
        </div>`,
        acHair(),
        html`<div style=${S('padding:10px 14px 12px;display:flex;flex-direction:column;gap:8px')}>
          <span style=${S('font-size:15px;font-weight:800;color:#10183F')}>Language</span>
          <div role="radiogroup" aria-label="Language" style=${S('display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:3px;padding:3px;border-radius:12px;background:rgba(16,24,63,.07)')}>
            ${v.langOpts.map(t => html`<button key=${t.key} role="radio" aria-checked=${t.on} lang=${t.key} onClick=${t.onClick} style=${S(`height:36px;border:0;border-radius:9px;font-family:inherit;font-size:13px;cursor:pointer;background:${t.on ? '#10183F' : 'transparent'};font-weight:800;color:${t.on ? '#FFFFFF' : '#4A5275'}`)}>${t.label}</button>`)}
          </div>
        </div>`,
        acHair(),
        html`<button role="switch" aria-checked=${v.nudgesOn} onClick=${v.toggleNudges} style=${S('min-height:60px;width:100%;box-sizing:border-box;padding:8px 14px;display:flex;align-items:center;gap:12px;border:0;background:transparent;font-family:inherit;text-align:left;color:#10183F;cursor:pointer')}>
          <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:2px')}>
            <span style=${S('font-size:15px;font-weight:800')}>Nearby Nudges</span>
            <span style=${S('font-size:11.5px;font-weight:600;color:#6A7090')}>A Heads-Up When You’re a Few Minutes from a Spot You Haven’t Tried.</span>
          </span>${frSw(v.nudgesOn)}</button>`,
        acHair(),
        acRow('Home', v.homeArea || 'Not Set', acAct(v.homeArea ? 'Change' : 'Set'), v.changeHomeAcct),
        acHair(),
        v.canImport && acRow('Import from Google Maps', '', acChev(), v.openImport),
        v.canImport && acHair(),
        v.noteFixN > 0 && acRow('Repeated Descriptions', v.noteFixN === 1 ? '1 Spot' : v.noteFixN + ' Spots', acChev(), v.openNoteFix),
        v.noteFixN > 0 && acHair(),
        acRow('How to Use Spotted In', '', acChev(), v.openTour)
      )}

      ${p.signedIn && acSec(plus ? '05' : '04', 'Public Map')}
      ${p.signedIn && acGroup(html`<div style=${S('padding:12px 14px 14px;display:flex;flex-direction:column;gap:10px')}>
        <div style=${S('display:flex;align-items:center;gap:12px')}>
          <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:2px')}>
            <span style=${S('font-size:15px;font-weight:800;color:#10183F')}>My Public Map</span>
            <span style=${S('font-size:11.5px;font-weight:600;color:#6A7090')}>${p.on ? 'Anyone with the Link Can See It. Never Your Home, Notes or Lists.' : 'A Link Anyone Can Open, No App Needed.'}</span>
          </span>
          <span style=${S(`${MONO};flex:none;font-size:10.5px;font-weight:700;letter-spacing:1px;padding:4px 8px;border-radius:6px;background:${p.on ? 'rgba(31,157,107,.14)' : 'rgba(16,24,63,.07)'};color:${p.on ? '#16805A' : '#4A5275'}`)}>${p.on ? 'Live' : 'Off'}</span>
        </div>
        ${p.missing ? html`<span style=${S('font-size:12.5px;font-weight:600;color:#4A5275')}>${Lines('This Needs One Setup Step. Run supabase/public.sql Once in Supabase.')}</span>
          <button onClick=${p.retry} style=${S(acBtn('#10183F', '#FFFFFF') + ';align-self:flex-start')}>Check Again</button>`
        : p.on ? html`
          <button onClick=${p.open} style=${S(`height:40px;border-radius:10px;border:1.5px dashed rgba(27,61,184,.35);background:rgba(27,61,184,.06);color:#1B3DB8;${MONO};font-size:11.5px;font-weight:700;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:0 12px`)}>${p.link}</button>
          <div role="radiogroup" aria-label="Which Spots" style=${S('display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:3px;padding:3px;border-radius:12px;background:rgba(16,24,63,.07)')}>
            ${p.modes.map(m => html`<button key=${m.key} role="radio" aria-checked=${m.on} onClick=${m.onClick} style=${S(`height:34px;border:0;border-radius:9px;font-family:inherit;font-size:12.5px;cursor:pointer;font-weight:800;background:${m.on ? '#10183F' : 'transparent'};color:${m.on ? '#FFFFFF' : '#4A5275'}`)}>${m.label}</button>`)}
          </div>
          ${p.modes[2].on && html`<span style=${S('font-size:11.5px;font-weight:600;color:#6A7090')}>${Lines(p.picked + ' Picked So Far. Choose Spots with Edit → On My Public Map.')}</span>`}
          <div style=${S('display:grid;grid-template-columns:1fr auto;gap:8px')}>
            <button onClick=${p.share} style=${S(acBtn('#FF6B1A', '#FFFFFF') + ';height:42px')}>Share My Map</button>
            <button onClick=${p.turnOff} disabled=${p.busy} style=${S(acBtn('rgba(16,24,63,.08)', '#4A5275') + ';height:42px')}>Turn Off</button>
          </div>`
        : html`<button onClick=${p.turnOn} disabled=${p.busy} class=${p.busy ? 'ai-busy' : ''} style=${S(acBtn('#10183F', '#FFFFFF') + ';height:42px')}>${p.busy ? 'Making It…' : 'Make My Map Public'}</button>`}
      </div>`)}

      ${acSec(plus ? (p.signedIn ? '06' : '05') : (p.signedIn ? '05' : '04'), 'Sync & Sign Out')}
      ${acGroup(
        acRow('Sync', html`<span style=${S('display:inline-flex;align-items:center;gap:6px')}><span style=${S(`width:7px;height:7px;border-radius:50%;background:${v.syncDot}`)}></span>${v.syncLabel}</span>`, acAct('Sync Now'), v.syncNow),
        acHair(),
        acRow('Sign Out', '', Ico('M9 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h3 M16 17l5-5-5-5 M21 12H9', 17, '#E8242C', 2.2), v.signOut, { color: '#E8242C' })
      )}
      <span style=${S('padding:0 4px;font-size:11.5px;line-height:1.45;font-weight:600;color:#6A7090')}>Your Spots, Categories, Home and Day Plan Sync to Every Device You Sign In On.</span>

      <div style=${S('display:flex;flex-direction:column;align-items:center;gap:4px;text-align:center;padding-top:6px')}>
        <button onClick=${v.deleteAccount} style=${S('border:0;background:none;color:#E8242C;font-family:inherit;font-weight:800;font-size:13px;cursor:pointer;padding:6px')}>${v.delAcctLabel}</button>
        <span style=${S('font-size:11px;line-height:1.45;color:#6A7090')}>Deletes Your Account, Your Map, Your Reviews and the Lists You Made.<br/><a href=${v.privacyUrl} target="_blank" rel="noopener">Privacy Policy</a> · <a href=${v.termsUrl} target="_blank" rel="noopener">Terms of Use</a></span>
      </div>
    </div>
  </div>`;
}

// Welcome pages after a first sign-in, styled like a subway ride: a station sign per stop, route bullets for progress.
// A Coming Soon city's card on its map: what works there yet, and the vote to open it.
// Swiss pass: a city is named by its short code in a tile, not by an emoji.
const cityCode = c => c.short || ((typeof CITIES !== 'undefined' && (CITIES[c.id] || Object.values(CITIES).find(x => x.emoji === c.emoji))) || {}).short || (c.name || '').split(/[\s,]+/).map(w => w[0]).join('').slice(0, 3).toUpperCase();
function SoonCard(c, flat) {
  return html`
  <div class="lg" role="note" style=${S(`${flat ? 'background:rgba(255,255,255,.7);border:1px solid rgba(255,255,255,.95)' : GL};pointer-events:auto;border-radius:26px;padding:12px;display:flex;align-items:center;gap:12px;color:#10183F`)}>
    <span aria-hidden="true" style=${S('width:46px;height:46px;flex:none;border-radius:12px;background:#10183F;color:#FFFFFF;display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:700;font-variant-numeric:tabular-nums')}>${cityCode(c)}</span>
    <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:2px')}>
      <span style=${S('font-size:15px;font-weight:900;font-style:italic;letter-spacing:-.2px;line-height:1.15')}>${c.title}</span>
      <span style=${S('font-size:11.5px;font-weight:600;color:#4A5275;line-height:1.3')}>${Lines(c.sub)}</span>
    </span>
    ${c.vote && html`<button onClick=${c.vote} aria-pressed=${c.voted} style=${S(`flex:none;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;min-width:74px;height:52px;padding:0 10px;border-radius:18px;border:0;cursor:pointer;font-family:inherit;${c.voted ? 'background:#10183F;color:#FFC425' : 'background:#FFC425;color:#10183F;box-shadow:inset 0 2px 1px rgba(255,255,255,.6)'}`)}>
      <span style=${S('font-size:12.5px;font-weight:900;white-space:nowrap')}>${c.btn}</span>
      ${c.count > 0 && html`<span style=${S(`${MONO};font-size:9.5px;font-weight:700;opacity:.8`)}>${c.count} WANT IT</span>`}
    </button>`}
  </div>`;
}

// City picker: opened from the yellow city button on the map header. US cities grouped by state, open maps and
// Coming Soon ones together (vote on those), then the rest of the world.
function CityPicker(v) {
  const rowBtn = c => html`
      <div key=${c.id} style=${S(`display:flex;align-items:center;gap:8px;padding:6px;border-radius:24px;color:${c.on ? '#fff' : '#10183F'};border:${c.on ? '0' : '1px solid rgba(255,255,255,.95)'};background:${c.on ? '#10183F' : c.soon ? 'rgba(255,255,255,.45)' : 'rgba(255,255,255,.7)'};${c.on ? 'box-shadow:0 10px 24px rgba(16,24,63,.25)' : 'box-shadow:inset 0 2px 1px #fff'}`)}>
        <button onClick=${c.onClick} aria-pressed=${c.on} style=${S('flex:1;min-width:0;display:flex;align-items:center;gap:12px;padding:4px 6px 4px 4px;border:0;background:none;color:inherit;font-family:inherit;text-align:left;cursor:pointer')}>
          <span aria-hidden="true" style=${S(`width:46px;height:46px;flex:none;border-radius:12px;background:${c.on ? '#FFFFFF' : c.soon ? 'rgba(16,24,63,.06)' : '#10183F'};color:${c.on ? '#10183F' : c.soon ? '#4A5275' : '#FFFFFF'};display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:700`)}>${cityCode(c)}</span>
          <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:2px')}><span style=${S('font-size:17px;font-weight:900;font-style:italic;letter-spacing:-.3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${c.name}</span><span style=${S(`${MONO};font-size:10px;font-weight:700;color:${c.on ? '#FFC425' : c.soon ? '#7A4FD6' : '#4A5275'};white-space:nowrap;overflow:hidden;text-overflow:ellipsis`)}>${c.sub.toUpperCase()}</span></span>
          ${c.on && html`<span style=${S('width:28px;height:28px;border-radius:50%;background:#FFC425;color:#10183F;display:flex;align-items:center;justify-content:center;flex:none')}>${Ico('M5 12l5 5 9-10', 14, 'currentColor', 3)}</span>`}
          ${!c.on && !c.soon && Ico('M9 6l6 6-6 6', 16, '#4A5275', 2.4)}
        </button>
        ${c.soon && c.id !== 'else' && html`<button onClick=${c.vote} aria-pressed=${c.voted} aria-label=${(c.voted ? 'Voted for ' : 'Vote to Open ') + c.name} style=${S(`flex:none;height:36px;padding:0 13px;border-radius:999px;border:0;cursor:pointer;font-family:inherit;font-size:12.5px;font-weight:900;white-space:nowrap;${c.voted ? 'background:' + (c.on ? '#FFC425;color:#10183F' : '#10183F;color:#FFC425') : 'background:#FFC425;color:#10183F;box-shadow:inset 0 2px 1px rgba(255,255,255,.6)'}`)}>${c.voted ? 'Voted' : 'Vote'}</button>`}
      </div>`;
  return html`
  <div style=${S('position:absolute;inset:0;z-index:1150;display:flex;flex-direction:column;justify-content:flex-end')}>
    <div onClick=${v.closeCity} aria-hidden="true" style=${S('position:absolute;inset:0;background:rgba(16,24,63,.28)')}></div>
    <div ref=${dragDown(v.closeCity)} role="dialog" aria-label="Choose a City" class="lg" style=${S(`position:relative;margin:0 8px ${B(8)};${GL2};border-radius:34px;padding:12px 14px 16px;display:flex;flex-direction:column;gap:10px`)}>
      ${Grab()}
      <div style=${S('display:flex;align-items:center;justify-content:space-between;padding:0 4px')}>
        <div><div style=${S('font-size:28px;font-weight:700;letter-spacing:-.025em;line-height:1.05')}>Pick a City</div></div>
        <button onClick=${v.closeCity} aria-label="Close" style=${S('width:34px;height:34px;border-radius:50%;border:0;background:rgba(16,24,63,.07);color:#10183F;font-weight:800;cursor:pointer')}>${XI()}</button>
      </div>
      <div style=${S('display:flex;flex-direction:column;gap:8px;max-height:min(560px,calc(100vh - 250px));overflow-y:auto;-webkit-overflow-scrolling:touch;margin:0 -4px;padding:0 4px')}>
      ${v.cityGroups.map((g, i) => g.big ? html`
        <div key=${'h' + i} style=${S(`font-size:19px;font-weight:900;font-style:italic;letter-spacing:-.4px;padding:${i ? '12px' : '2px'} 6px 0`)}>${g.label}</div>` : html`
        <div key=${'g' + i} role="group" aria-label=${g.label} style=${S('display:flex;flex-direction:column;gap:6px')}>
          <div style=${S(`${MONO};font-size:10px;font-weight:700;letter-spacing:1px;color:#4A5275;padding:4px 8px 0`)}>${g.label}</div>
          ${g.rows.map(rowBtn)}
        </div>`)}
      </div>
      <div style=${S('font-size:11.5px;font-weight:600;color:#5A6080;padding:0 6px;line-height:1.4')}>${Lines('Spots Go to the City They’re In. Coming Soon Cities Keep Your Spots on a Simple Map Until They Open. Vote for the Ones You Want Next.')}</div>
    </div>
  </div>`;
}

function Onboarding(v) {
  // Stops: welcome, name, home, share sheet (iPhone app only), all set. One subway bullet per stop on the sign.
  const step = v.obStep, bullets = [['S', '#808183'], ['1', '#EE352E'], ['2', '#FCCC0A'], ...(v.obShare ? [['3', '#1B3DB8']] : []), [v.obShare ? '4' : '3', '#00933C']];
  const at = v.obShare || step < 4 ? step : 3;
  const sign = (txt) => html`
    <div style=${S('align-self:stretch;display:flex;align-items:center;gap:10px;background:#111111;color:#fff;border-radius:16px;padding:12px 14px;box-shadow:0 10px 24px rgba(16,24,63,.25),inset 0 1px 0 rgba(255,255,255,.12)')}>
      <span style=${S('flex:1;min-width:0;font-size:15px;font-weight:800;letter-spacing:.2px;text-align:left;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${txt}</span>
      ${!v.obSolo && html`<span style=${S('display:flex;gap:5px;flex:none')}>${bullets.map(([t, c], i) => html`<span key=${i} aria-hidden="true" style=${S(`width:24px;height:24px;border-radius:50%;background:${i <= at ? c : 'transparent'};border:2px solid ${c};color:${i <= at ? (c === '#FCCC0A' ? '#111' : '#fff') : c};font-size:12px;font-weight:800;display:flex;align-items:center;justify-content:center;box-sizing:border-box`)}>${t}</span>`)}</span>`}
    </div>`;
  const art = (d, bg) => html`<div aria-hidden="true" style=${S(`width:118px;height:118px;border-radius:50%;background:#FFFFFF;box-shadow:inset 0 0 0 1px rgba(16,24,63,.1);display:flex;align-items:center;justify-content:center;position:relative`)}>${Ico(d, 54, '#10183F', 1.6)}<span style=${S(`position:absolute;right:-4px;bottom:6px;width:34px;height:34px;border-radius:50%;background:${bg};border:3px solid #FFFFFF`)}></span></div>`;
  const title = (t, sub) => html`<div style=${S('align-self:stretch;display:flex;flex-direction:column;gap:10px;align-items:flex-start')}><h1 style=${S('margin:0;font-size:38px;line-height:1.02;font-weight:700;letter-spacing:-.035em;text-wrap:balance')}>${t}</h1>${sub && html`<p style=${S('margin:0;font-size:15px;line-height:1.45;font-weight:500;color:#3C4466;text-wrap:pretty;display:flex;flex-direction:column;gap:6px')}>${noteLines(sub).map((l, i) => html`<span key=${i}>${l}</span>`)}</p>`}</div>`;
  const go = (label, onClick, type) => html`
    <div style=${S('align-self:stretch;display:flex;align-items:center')}>
      <button type=${type || 'button'} onClick=${onClick} style=${S('flex:1;min-width:0;height:58px;border-radius:999px;border:0;background:#10183F;color:#fff;font-size:17px;font-weight:900;font-style:italic;cursor:pointer;text-align:left;padding-left:24px;box-shadow:inset 0 1.5px 0 rgba(255,255,255,.25),0 12px 26px rgba(16,24,63,.25)')}>${label}</button>
      <button type=${type || 'button'} onClick=${onClick} aria-label=${label} style=${S('margin-left:8px;width:58px;height:58px;flex:none;border-radius:50%;border:0;background:#1B3DB8;color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer;box-shadow:none')}>${Ico('M5 12h14M13 6l6 6-6 6', 20, 'currentColor', 2.4)}</button>
    </div>`;
  const back = !v.obSolo && step > 0 && step < 4 && html`<button onClick=${v.obBack} style=${S('align-self:flex-start;border:0;background:none;color:#1B3DB8;font-weight:800;font-size:14px;cursor:pointer;padding:4px 0')}>${Ico(BACK, 15)}Back</button>`;
  const field = 'width:100%;height:56px;border-radius:999px;border:1px solid rgba(255,255,255,.95);background:rgba(255,255,255,.85);box-shadow:inset 0 2px 1px #fff,0 8px 20px rgba(16,24,63,.08);padding:0 20px;font-family:inherit;font-size:17px;font-weight:700;color:#10183F;outline:none;box-sizing:border-box';
  const msg = v.obMsg && html`<div role="status" style=${S('font-size:13px;font-weight:700;color:#E8242C')}>${Lines(v.obMsg)}</div>`;
  return html`
  <div data-screen-label="Welcome" class="noscroll" style=${S(`position:absolute;inset:0;z-index:1260;background:var(--bgfx);${GRID};overflow-y:auto;padding:${T(58)} 22px ${B(30)};display:flex;flex-direction:column;align-items:flex-start;gap:22px;text-align:left;color:#10183F`)}>
    ${step === 0 && html`
      ${sign('The Spotted In Express')}
      <div style=${S('margin-top:auto')}>${art(CITY_D, '#FFC425')}</div>
      ${title('Welcome Aboard!', 'Your Map of Every Café, Bakery, Restaurant and Cute Shop You Spot Online. Stand Clear of the Closing Doors. We’ll Set You Up in ' + (v.obShare ? 'three' : 'two') + ' Quick Stops.')}
      <div style=${S('margin-top:auto;align-self:stretch;display:flex;flex-direction:column;gap:10px')}>${go('Let’s Ride', v.obStart)}</div>`}
    ${step === 1 && html`
      ${sign('Next Stop: You')}
      ${back}
      ${art(BAGEL_D, '#EE352E')}
      ${title('How Do You Want Us to Call You?', 'Your Bodega Guy Knows You by Name. So Should We. Friends on Your Shared Lists See It Too.')}
      <form onSubmit=${v.obNameNext} style=${S('align-self:stretch;display:flex;flex-direction:column;gap:12px;margin-top:auto')}>
        <label for="ob-name" style=${S('position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)')}>First Name</label>
        <input id="ob-name" autocomplete="given-name" autocapitalize="words" value=${v.obName} onChange=${v.onObName} placeholder="First Name or Nickname" maxlength="40" style=${S(field)}/>
        ${msg}
        ${go('That’s Me', null, 'submit')}
      </form>`}
    ${step === 2 && html`
      ${sign('Next Stop: Home Base')}
      ${back}
      ${art(HOME_D, '#FCCC0A')}
      ${title('Where’s Home, ' + v.obFirst + '?', 'Pick Your City, Then Your Address If You Like. We’ll Use It to Show How Far Each Spot Is from Your Couch. It Stays Private to Your Account.')}
      <div role="radiogroup" aria-label="Your City" style=${S('align-self:stretch;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px')}>
        ${v.cityRows.map(c => html`<button key=${c.id} type="button" role="radio" aria-checked=${c.on} onClick=${c.onClick} style=${S(`height:62px;border-radius:20px;border:${c.on ? '0' : '1px solid rgba(16,24,63,.1)'};background:${c.on ? '#10183F' : '#FFFFFF'};color:${c.on ? '#fff' : '#10183F'};display:flex;flex-direction:column;align-items:flex-start;justify-content:space-between;padding:9px 11px;box-sizing:border-box;cursor:pointer;box-shadow:none`)}><span style=${S('font-size:17px;font-weight:700;line-height:1')}>${c.short}</span><span style=${S(`font-size:10.5px;font-weight:600;opacity:.7;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%`)}>${c.name}</span></button>`)}
      </div>
      <form onSubmit=${v.obFind} style=${S('align-self:stretch;display:flex;flex-direction:column;gap:10px;margin-top:auto;text-align:left')}>
        <label for="ob-addr" style=${S('position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)')}>Home Address</label>
        <div style=${S('display:flex;gap:8px')}>
          <input id="ob-addr" autocomplete="street-address" value=${v.obAddr} onChange=${v.onObAddr} placeholder="Address or Cross Streets" style=${S(field + ';flex:1;min-width:0')}/>
          <button type="submit" class=${v.obBusy ? 'ai-busy' : ''} style=${S('flex:none;height:56px;padding:0 18px;border-radius:999px;border:0;background:#FFC425;color:#10183F;font-weight:900;font-size:15px;cursor:pointer;box-shadow:inset 0 2px 1px rgba(255,255,255,.7)')}>${v.obBusy ? '…' : 'Find'}</button>
        </div>
        ${msg}
        ${v.obRes.length > 0 && html`<div class="lg" style=${S(`${GL};border-radius:24px;padding:6px`)}>${v.obRes.map((r, i) => html`
          <button key=${i} type="button" onClick=${() => v.obPick(r)} style=${S(`display:flex;flex-direction:column;gap:2px;width:100%;text-align:left;border:0;background:transparent;padding:10px 12px;border-radius:18px;cursor:pointer;color:#10183F;${i ? 'border-top:1px solid rgba(16,24,63,.08)' : ''}`)}><span style=${S('font-weight:800;font-size:15px')}>${r.label}</span><span style=${S('font-size:12px;font-weight:600;color:#4A5275')}>${r.area || v.cityName}</span></button>`)}</div>`}
        ${v.obHome && html`<div class="lg" style=${S(`${GL};border-radius:24px;padding:12px 16px;display:flex;align-items:center;gap:10px`)}><span style=${S('width:32px;height:32px;border-radius:50%;background:#1F9D6B;color:#fff;display:flex;align-items:center;justify-content:center;flex:none')}>${Ico('M5 12l5 5 9-10', 16, 'currentColor', 3)}</span><span style=${S('display:flex;flex-direction:column;min-width:0')}><span style=${S('font-weight:800;font-size:15px')}>Home Base Set</span><span style=${S('font-size:12.5px;font-weight:600;color:#4A5275;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${v.obHome.label}${v.obHome.area ? ' · ' + v.obHome.area : ''}</span></span></div>`}
      </form>
      <div style=${S('align-self:stretch;display:flex;flex-direction:column;gap:6px')}>
        ${v.obHome ? go('Save Home', v.obHomeNext) : ''}
        <button onClick=${v.obSkipHome} style=${S('align-self:flex-start;border:0;background:none;color:#1B3DB8;font-weight:800;font-size:14px;cursor:pointer;padding:10px')}>${v.obHome ? 'Skip Instead' : 'Skip for Now — I’ll Add It Later'}</button>
      </div>`}
    ${step === 3 && ShareStop(v, sign, back, go)}
    ${step === 4 && html`
      ${sign('Last Stop: The Whole City')}
      <div style=${S('margin-top:auto')}>${art(CAR_D, '#00933C')}</div>
      ${title('You’re All Set, ' + v.obFirst + '!', 'Here’s a 30-second Tour of How Spotted In Works. Five Quick Stops, and You Can Skip Anytime.')}
      <div style=${S('margin-top:auto;align-self:stretch')}>${go('Show Me Around', v.obDone)}</div>`}
  </div>`;
}

// Welcome stop 3 (iPhone app): how to pin Spotted In to the front of the share sheet. A drawing of the two
// share-sheet screens (the app row with More, then Apps → Edit) with numbered markers that match the steps below.
const SHARE_STEPS = [
  'Tap Share on a Post, or Tap Try It Now Below.',
  'Swipe the Row of Apps to the End. Tap More.',
  'Tap Edit, Then the Green + By Spotted In.',
  'Hold the Grip and Drag Spotted In Up into Favorites.'
];
function ShareStop(v, sign, back, go) {
  const OR = '#FF6B1A', INK = '#10183F', SUB = '#6A7090', LINE = 'rgba(16,24,63,.09)';
  const num = (n, px) => html`<span aria-hidden="true" style=${S(`width:${px}px;height:${px}px;flex:none;border-radius:50%;background:${OR};color:#FFFFFF;display:flex;align-items:center;justify-content:center;font-size:${Math.round(px * .52)}px;font-weight:900;line-height:1;font-style:normal`)}>${n}</span>`;
  const sq = (bg, px, inner) => html`<span style=${S(`width:${px}px;height:${px}px;flex:none;border-radius:${Math.round(px * .26)}px;background:${bg};display:flex;align-items:center;justify-content:center;overflow:hidden`)}>${inner || ''}</span>`;
  const glyph = (bg, d, px) => sq(bg, px, Ico(d, Math.round(px * .55), '#FFFFFF', 2.2));
  const MSG = 'M4 5h16v11H9l-5 4z', MAIL = 'M3 6h18v12H3z M3 7l9 6 9-6', NOTE = 'M7 8h10M7 12h10M7 16h6';
  const logo = px => sq('#1B3DB8', px, html`<img src="/icons/apple-touch-icon.png" alt="" draggable="false" style=${S('width:100%;height:100%;display:block')}/>`);
  const appCol = (icon, label) => html`<span style=${S('display:flex;flex-direction:column;align-items:center;gap:4px;width:48px;flex:none')}>${icon}<span style=${S(`font-size:9.5px;font-weight:600;color:${SUB};white-space:nowrap`)}>${label}</span></span>`;
  const row = (mark, icon, name, end, hi) => html`<div style=${S(`display:flex;align-items:center;gap:8px;padding:6px 10px;${hi ? `background:${OR}14;box-shadow:inset 0 0 0 1.5px ${OR};border-radius:10px;margin:0 4px` : ''}`)}>
    ${mark}${icon}<span style=${S(`flex:1;min-width:0;font-size:12px;font-weight:${hi ? 800 : 600};color:${INK};text-align:left`)}>${name}</span>${end}</div>`;
  const minus = html`<span style=${S('width:16px;height:16px;flex:none;border-radius:50%;background:#E8242C;display:flex;align-items:center;justify-content:center')}><span style=${S('width:8px;height:2px;background:#fff;border-radius:1px')}></span></span>`;
  const plus = html`<span style=${S('width:16px;height:16px;flex:none;border-radius:50%;background:#1F9D6B;color:#fff;font-size:14px;font-weight:800;line-height:16px;text-align:center')}>+</span>`;
  const grip = html`${Ico(GRIP_D, 15, SUB)}`;
  const card = (body, extra) => html`<div style=${S(`position:relative;background:#FFFFFF;border:1px solid ${LINE};border-radius:16px;box-shadow:0 8px 20px rgba(16,24,63,.08);${extra || ''}`)}>${body}</div>`;
  const cap = t => html`<span style=${S(`font-size:11px;font-weight:700;color:${SUB};text-align:left;padding:7px 16px 3px`)}>${t}</span>`;
  // iOS draws each section of the Apps list as its own rounded group on a light gray sheet.
  const group = (body, hi) => html`<div style=${S(`position:relative;margin:0 8px;background:${hi ? OR + '14' : 'rgba(16,24,63,.05)'};border-radius:12px;${hi ? `box-shadow:inset 0 0 0 1.5px ${OR}` : ''}`)}>${body}</div>`;
  const AIRDROP = 'M12 12m-1.5 0a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0 M8 16a5.5 5.5 0 1 1 8 0 M5.5 18.5a9 9 0 1 1 13 0';
  return html`
    ${sign(v.obSolo ? 'New: Save In One Tap' : 'Next Stop: Sharing')}
    ${back}
    <div style=${S('display:flex;flex-direction:column;gap:8px;align-items:center')}>
      <h1 style=${S('margin:0;font-size:30px;line-height:1.02;font-weight:900;font-style:italic;letter-spacing:-1.1px;text-wrap:balance')}>Put Spotted In Up Front</h1>
      <p style=${S('margin:0;font-size:14.5px;line-height:1.4;font-weight:500;color:#3C4466;text-wrap:pretty')}>Add It to Your Share Sheet Favorites Once. Then Saving from TikTok or Instagram Is One Tap.</p>
    </div>
    <figure aria-label="The Share Sheet: Tap More, Then Edit, Add Spotted In and Drag It to the Top" style=${S(`margin:0;align-self:stretch;padding:10px;border-radius:20px;background:${tintOf('#1B3DB8')};display:flex;flex-direction:column;gap:8px`)}>
      ${card(html`<div style=${S('display:flex;align-items:flex-start;gap:6px;padding:10px 10px 8px;overflow:hidden')}>
        ${appCol(glyph('#34C759', MSG, 38), 'Messages')}${appCol(glyph('#1E88F7', MAIL, 38), 'Mail')}${appCol(glyph('#F5C33B', NOTE, 38), 'Notes')}${appCol(glyph('#8E8E93', 'M8 7h10M8 12h10M8 17h10 M4.5 7h.01M4.5 12h.01M4.5 17h.01', 38), 'Reminders')}
        <span style=${S('position:relative;display:flex;flex-direction:column;align-items:center;gap:4px;width:48px;flex:none;margin-left:auto')}>
          <span style=${S(`width:38px;height:38px;border-radius:50%;background:#E9E9EE;box-shadow:0 0 0 2.5px ${OR};display:flex;align-items:center;justify-content:center;gap:3px`)}>${[0, 1, 2].map(k => html`<span key=${k} style=${S(`width:4px;height:4px;border-radius:50%;background:${INK}`)}></span>`)}</span>
          <span style=${S(`font-size:9.5px;font-weight:800;color:${INK}`)}>More</span>
          <span style=${S('position:absolute;top:-6px;right:-2px')}>${num(2, 18)}</span>
        </span>
      </div>`)}
      ${card(html`<div style=${S('display:flex;flex-direction:column;padding-bottom:8px')}>
        <div style=${S('display:flex;align-items:center;justify-content:space-between;padding:8px 10px 2px')}>
          <span style=${S('width:28px;height:28px;border-radius:50%;background:#1E7CF5;display:flex;align-items:center;justify-content:center')}>${Ico('M5 12l5 5 9-10', 15, '#FFFFFF', 2.6)}</span>
          <span style=${S(`font-size:12.5px;font-weight:800;color:${INK}`)}>Apps</span>
          <span style=${S(`position:relative;height:28px;padding:0 11px;border-radius:999px;background:rgba(16,24,63,.07);box-shadow:0 0 0 2px ${OR};display:flex;align-items:center;font-size:12px;font-weight:700;color:${INK}`)}>Edit<span style=${S('position:absolute;top:-8px;right:-8px')}>${num(3, 18)}</span></span>
        </div>
        ${cap('Favorites')}
        ${group(html`${row(minus, glyph('#1E88F7', AIRDROP, 22), 'AirDrop', grip)}`)}
        ${cap('Suggestions')}
        ${group(row(plus, logo(22), 'Spotted In',
            html`<span style=${S(`display:flex;align-items:center;gap:5px;font-size:10.5px;font-weight:800;color:${OR}`)}>${Ico('M12 19V5M6 11l6-6 6 6', 13, 'currentColor', 2.6)}Up to Favorites ${num(4, 18)}${grip}</span>`), true)}
      </div>`)}
    </figure>
    <ol style=${S(`margin:0;padding:0;list-style:none;align-self:stretch;background:#FFFFFF;border:1px solid ${LINE};border-radius:18px;overflow:hidden;text-align:left`)}>
      ${SHARE_STEPS.map((t, k) => html`<li key=${k} style=${S(`display:flex;align-items:center;gap:11px;padding:8px 12px;${k ? `border-top:1px solid ${LINE}` : ''}`)}>${num(k + 1, 22)}<span style=${S(`flex:1;min-width:0;font-size:13.5px;line-height:1.3;font-weight:600;color:${INK}`)}>${t}</span></li>`)}
    </ol>
    <div style=${S('margin-top:auto;align-self:stretch;display:flex;flex-direction:column;gap:10px')}>
      <button onClick=${v.obShareTry} style=${S(`height:48px;border-radius:999px;border:1.5px solid rgba(16,24,63,.18);background:transparent;color:${INK};font-family:inherit;font-size:16px;font-weight:800;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px`)}>${Ico('M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6', 18, 'currentColor', 2.3)}Try It Now</button>
      ${go('All Done', v.obShareNext)}
    </div>`;
}

// How-to tour: five stops on one line (Save, Map, Explore, Plan, Lists), each with a real screenshot from the app.
// Drawn like Your Account: flat cream page, a transit line for the steps, white cards with hairlines. Swipe or tap Next.
const TOUR = [
  { key: 'save', col: '#FF6B1A', label: 'Save', title: 'Save a Spot', img: '/img/tour/save.webp', at: 'top', alt: 'The Add a Spot Sheet with Paste a Link, from a Video and by Name',
    lines: [['M7 17L17 7M9 7h8v8', 'Share a TikTok, Instagram, Threads or Google Maps Post to Spotted In, or Tap + And Paste the Link.'],
      ['M12 3l1.8 4.7L18.5 9l-4.7 1.8L12 15.5l-1.8-4.7L5.5 9l4.7-1.3z', 'AI Reads the Post, Even the Video, and Fills in the Name, Address and Neighborhood.'],
      ['M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z', 'Check It, Pick a Category, and It’s Pinned on Your Map.']] },
  { key: 'map', col: '#1B3DB8', label: 'Map', title: 'Your Map', img: '/img/tour/map.webp', at: 'top', alt: 'The Map of New York with Saved Spots Pinned and Category Chips Under the Tabs',
    lines: [['M4 6h16M7 12h10M10 18h4', 'Pick a Category Chip, or Tap Open Now to See What’s Open Right Now.'],
      ['M12 7v5l3 2 M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18', 'Tap a Pin for Travel Time, the Nearest Subway, Hours, Price and Your Notes.'],
      ['M12 12a4 4 0 1 0 0-8a4 4 0 0 0 0 8z M4 21a8 8 0 0 1 16 0', 'Tap Your Photo Up Top for Your Profile and the Badges You’ve Earned.']] },
  { key: 'explore', col: '#7A4FD6', label: 'Explore', title: 'Where to Today?', img: '/img/tour/explore.webp', at: 'top', alt: 'The Explore Deck Showing a Saved Spot as a Big Swipeable Card',
    lines: [['M5 12h14M13 6l6 6-6 6', 'Swipe the Deck: Right Adds a Spot to Today’s Plan, Left Skips It.'],
      ['M4 6h16M7 12h10M10 18h4', 'Tap Filters to Search Your Spots, or Type a Vibe Like “Cozy Cafe to Work”.'],
      ['M5 12l5 5 9-10', 'Hide Spots You’ve Been to, and Filter by Price or Neighborhood.']] },
  { key: 'plan', col: '#1F9D6B', label: 'Plan', title: 'Plan Your Day', img: '/img/tour/plan.webp', at: 'top', alt: 'Today’s Plan on the Map with the Route and a Timeline of Stops',
    lines: [['M12 5v14M5 12h14', 'Swipe Right in Explore, or Tap + Plan on Any Spot, to Add It to Plans → Today.'],
      ['M8 6h13M8 12h13M8 18h13', 'Start from Home, Where You Are, or the First Stop, Then Reorder the Stops.'],
      ['M5 12h14M13 6l6 6-6 6', 'See the Whole Route with Subway Lines and Walking Times, Then Open It in Apple Maps or Google Maps.']] },
  { key: 'lists', col: '#F45FA0', label: 'Lists', title: 'Lists with Friends', img: '/img/tour/lists.webp', at: 'top', alt: 'Plans → Lists with Lists Drawn as Passes, with Their Dates and Who’s In',
    lines: [['M12 5v14M5 12h14', 'In Plans → Lists, Make a List for a Trip, a Birthday or a Friend’s Visit.'],
      ['M16 11a3 3 0 1 0 0-.01 M8 11a3 3 0 1 0 0-.01 M3 20a5 5 0 0 1 10 0 M11 20a5 5 0 0 1 10 0', 'Invite Friends: They Add Spots and Vote I’m In or Skip It.'],
      ['M4 8h3l2-3h6l2 3h3v11H4z', 'Give Each List a Photo; Hold a Pass to Reorder Your Wallet.']] },
  { key: 'friends', col: '#E8242C', label: 'Friends', title: 'Friends', img: '/img/tour/friends.webp', at: 'top', alt: 'The Friends Page with Stories Up Top and Friends’ Recent Spots and Badges',
    lines: [['M16 11a3 3 0 1 0 0-.01 M8 11a3 3 0 1 0 0-.01 M3 20a5 5 0 0 1 10 0 M11 20a5 5 0 0 1 10 0', 'Add Friends with Your Invite Link or Their Username.'],
      ['M12 21s-7-4.5-9-9a5 5 0 0 1 9-3a5 5 0 0 1 9 3c-2 4.5-9 9-9 9z', 'See Where They Go and What They Save, Like It, or Save It to Your Map.'],
      ['M4 8h3l2-3h6l2 3h3v11H4z M12 16a3 3 0 1 0 0-6a3 3 0 0 0 0 6z', 'Post a Story with a Spot Sticker, and Tag Who Came with You.']] },
  { key: 'guides', col: '#C98A00', label: 'Guides', title: 'Creator Guides', img: '/img/tour/guides.webp', at: 'top', alt: 'A Creator’s Guide with Its Cover, Days and Spots with Tips',
    lines: [['M4 5h7v14H4z M13 5h7v14h-7z', 'Guides Are a Creator’s Favorite Spots, with Tips on What to Order and When to Go.'],
      ['M12 5v14M5 12h14', 'Get One and Add Every Spot to Your Map in One Tap. Find Them in Plans → Guides.'],
      ['M12 3l2.5 5.5L20 9.3l-4 4 1 5.7-5-2.8-5 2.8 1-5.7-4-4 5.5-.8z', 'Love Making Lists? Apply to Be a Creator and Share Your Own Guides.']] }
];
function Tour(v) {
  const i = v.tourStep, last = i === TOUR.length - 1, t = TOUR[i], nx = TOUR[i + 1];
  let x0 = null;
  const down = e => { x0 = e.clientX; }, up = e => { if (x0 == null) return; const dx = e.clientX - x0; x0 = null; if (dx < -40 && !last) v.tourGo(i + 1); else if (dx > 40 && i > 0) v.tourGo(i - 1); };
  // A subway-style bullet: a solid circle in the step's color with its number.
  const bullet = (s, k, px) => html`<span aria-hidden="true" style=${S(`width:${px}px;height:${px}px;flex:none;border-radius:50%;background:${s.col};color:#FFFFFF;display:flex;align-items:center;justify-content:center;font-size:${Math.round(px * .5)}px;font-weight:900;line-height:1`)}>${k + 1}</span>`;
  return html`
  <div data-screen-label="How To" role="dialog" aria-modal="true" aria-label="How to Use Spotted In" class="noscroll" onPointerDown=${down} onPointerUp=${up}
    style=${S(`position:absolute;inset:0;z-index:1270;background:#FFF3DF;${GRID};background-attachment:local;overflow-y:auto;padding:${T(52)} 16px ${B(24)};display:flex;flex-direction:column;gap:14px;color:#10183F;touch-action:pan-y`)}>
    <div style=${S('width:100%;max-width:520px;margin:0 auto;flex:1 0 auto;display:flex;flex-direction:column;gap:14px')}>
      <div style=${S('display:flex;align-items:flex-end;justify-content:space-between;gap:10px')}>
        <div style=${S('display:flex;flex-direction:column;gap:4px;min-width:0')}>
          <span style=${S(`${MONO};font-size:10.5px;font-weight:700;letter-spacing:1.2px;color:#4A5275`)}>${v.tourFirst ? 'Quick Tour · 5 Stops' : ''}</span>
          <h2 style=${S('margin:0;font-size:26px;line-height:1.05;letter-spacing:-.6px;font-weight:900;color:#10183F')}>${v.tourFirst ? 'Welcome, ' + v.tourName : 'How to Use Spotted In'}</h2>
        </div>
        <button onClick=${v.tourClose} style=${S(acBtn(last ? '#10183F' : 'rgba(16,24,63,.08)', last ? '#FFFFFF' : '#10183F'))}>${last ? 'Done' : 'Skip'}</button>
      </div>

      <div role="tablist" aria-label="Tour Steps" style=${S(`position:relative;display:grid;grid-template-columns:repeat(${TOUR.length},minmax(0,1fr));padding-top:2px`)}>
        <span aria-hidden="true" style=${S('position:absolute;left:7%;right:7%;top:15px;height:3px;border-radius:2px;background:rgba(16,24,63,.14)')}></span>
        <span aria-hidden="true" style=${S(`position:absolute;left:7%;top:15px;height:3px;border-radius:2px;background:#10183F;width:${i * 86 / (TOUR.length - 1)}%;transition:width .25s ease`)}></span>
        ${TOUR.map((s, k) => html`<button key=${s.key} role="tab" aria-selected=${k === i} aria-label=${s.title} onClick=${() => v.tourGo(k)} style=${S('position:relative;border:0;background:transparent;padding:0;display:flex;flex-direction:column;align-items:center;gap:6px;cursor:pointer;font-family:inherit')}>
          ${k === i ? bullet(s, k, 30) : html`<span aria-hidden="true" style=${S(`margin:5px 0;width:20px;height:20px;box-sizing:border-box;border-radius:50%;background:${k < i ? s.col : '#FFFFFF'};border:3px solid ${k < i ? s.col : 'rgba(16,24,63,.22)'}`)}></span>`}
          <span style=${S(`font-size:11.5px;font-weight:800;color:${k === i ? '#10183F' : '#6A7090'}`)}>${s.label}</span>
        </button>`)}
      </div>

      <figure style=${S(`position:relative;margin:0;flex:none;height:clamp(220px,40vh,420px);border-radius:20px;overflow:hidden;background:${tintOf(t.col)}`)}>
        ${TOUR.map((s, k) => html`<img key=${s.key} src=${s.img} alt=${k === i ? s.alt : ''} aria-hidden=${k === i ? undefined : 'true'} draggable="false" decoding="async" style=${S(`position:absolute;left:50%;${s.at === 'bottom' ? 'bottom:22px' : 'top:22px'};transform:translateX(-50%);width:min(72%,300px);height:auto;filter:drop-shadow(0 14px 22px rgba(16,24,63,.18));display:${k === i ? 'block' : 'none'}`)}/>`)}
      </figure>

      <div style=${S('display:flex;align-items:center;gap:10px;padding:0 2px')}>
        ${bullet(t, i, 30)}
        <h1 style=${S('margin:0;flex:1;min-width:0;font-size:26px;line-height:1.05;letter-spacing:-.6px;font-weight:900;color:#10183F')}>${t.title}</h1>
        <span style=${S(`${MONO};flex:none;font-size:12px;font-weight:700;color:#4A5275`)}>${i + 1} / ${TOUR.length}</span>
      </div>

      <div style=${S('background:#FFFFFF;border:1px solid rgba(16,24,63,.09);border-radius:18px;overflow:hidden;display:flex;flex-direction:column')}>
        ${t.lines.map(([ic, txt], k) => html`
        ${k > 0 && html`<div aria-hidden="true" style=${S('height:1px;margin-left:56px;background:rgba(16,24,63,.08)')}></div>`}
        <div key=${k} style=${S('padding:11px 14px;display:flex;align-items:center;gap:12px')}>
          <span style=${S(`width:30px;height:30px;flex:none;border-radius:9px;background:${tintOf(t.col)};color:${inkOf(t.col)};display:flex;align-items:center;justify-content:center`)}>${Ico(ic, 16, 'currentColor', 2.3)}</span>
          <span style=${S('flex:1;min-width:0;font-size:14px;line-height:1.4;font-weight:600;color:#10183F')}>${Lines(txt)}</span>
        </div>`)}
      </div>

      <div style=${S('margin-top:auto;display:flex;align-items:center;gap:10px;padding-top:4px')}>
        ${i > 0 && html`<button onClick=${() => v.tourGo(i - 1)} aria-label="Back" style=${S('width:54px;height:54px;flex:none;border-radius:50%;border:1.5px solid rgba(16,24,63,.16);background:transparent;color:#10183F;display:flex;align-items:center;justify-content:center;cursor:pointer')}>${Ico(BACK, 20, 'currentColor', 2.4)}</button>`}
        <button onClick=${last ? v.tourClose : () => v.tourGo(i + 1)} style=${S(`flex:1;min-width:0;height:54px;border-radius:999px;border:0;background:${last ? '#FF6B1A' : '#10183F'};color:#FFFFFF;font-family:inherit;font-size:16px;font-weight:800;cursor:pointer;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:0 10px 0 22px`)}>
          <span style=${S('overflow:hidden;text-overflow:ellipsis;white-space:nowrap')}>${last ? 'Start Spotting' : 'Next: ' + nx.label}</span>
          <span aria-hidden="true" style=${S(`width:36px;height:36px;flex:none;border-radius:50%;background:${last ? '#FFFFFF' : nx.col};color:${last ? '#FF6B1A' : '#FFFFFF'};display:flex;align-items:center;justify-content:center`)}>${Ico('M5 12h14M13 6l6 6-6 6', 18, 'currentColor', 2.6)}</span>
        </button>
      </div>
    </div>
  </div>`;
}

// Sign in (design SI1 · Frosted Over Your Map): a soft, blurred map with colored pins behind a frosted glass card.
// The map is drawn here (no tiles needed before sign-in) and follows light and dark mode.
const AUTH_PINS = [[16, 17, '#FF6B1A'], [77, 11, '#F45FA0'], [38, 7, '#1B3DB8'], [64, 83, '#FFC425'], [10, 90, '#1F9D6B'], [85, 62, '#E8242C'], [22, 52, '#FFC425'], [90, 30, '#1F9D6B']];
function AuthBackdrop() {
  // The squared paper the rest of the app uses, nothing else.
  return html`
  <div aria-hidden="true" style=${S(`position:absolute;inset:0;overflow:hidden;pointer-events:none;background:#F7F7F8;${GRID}`)}></div>`;
}

function AuthScreen(v) {
  const field = 'height:52px;border-radius:14px;border:1px solid rgba(16,24,63,.14);background:#FFFFFF;box-shadow:none;font-family:inherit;font-size:16px;font-weight:600;color:#10183F;outline:none';
  const inp = S(field + ';padding:0 14px');
  const lab = S('font-weight:800;font-size:14px;color:#10183F;margin:0 4px');
  const glass = 'background:#FFFFFF;border:1px solid rgba(16,24,63,.1);box-shadow:0 12px 32px rgba(16,24,63,.08)';
  return html`
  <div data-screen-label="Sign In" style=${S('position:absolute;inset:0;z-index:1250')}>
    ${AuthBackdrop()}
    <div class="noscroll" style=${S(`position:absolute;inset:0;overflow-y:auto;padding:${T(60)} 20px ${B(30)};display:flex;flex-direction:column;align-items:stretch;gap:22px;text-align:left`)}>
      <div style=${S('margin-top:auto;width:100%;max-width:420px;margin-left:auto;margin-right:auto;font-size:22px;font-weight:700;letter-spacing:-.02em;color:#10183F;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:10px')}>${Mark(56)}Spotted In</div>
      ${v.hasJoin && html`
      <div style=${S('align-self:stretch;width:100%;max-width:420px;margin:0 auto;background:#F45FA0;color:#FFFFFF;border-radius:22px;padding:14px 16px;display:flex;flex-direction:column;gap:3px;box-shadow:0 10px 24px rgba(244,95,160,.3),inset 0 1px 0 rgba(255,255,255,.4)')}>
        <span style=${S('font-weight:900;font-style:italic;font-size:20px;line-height:1.1')}>${v.joinTitle}</span>
        <span style=${S('font-size:13.5px;font-weight:700')}>${v.joinSub}</span>
      </div>`}
      <form onSubmit=${v.authSubmit} class="lg" style=${S(`align-self:stretch;width:100%;max-width:420px;margin:0 auto;text-align:left;${glass};border-radius:34px;padding:22px 18px 18px;box-sizing:border-box;display:flex;flex-direction:column;gap:14px`)}>
        <div style=${S('margin-bottom:2px')}>
          <div style=${S('font-size:30px;line-height:1.05;letter-spacing:-.03em;font-weight:700;color:#10183F')}>${I18N.zh ? v.authTitle : v.authTitleA + ' ' + v.authTitleB}</div>
          <div style=${S('font-size:14px;font-weight:600;color:#4A5275;margin-top:6px;line-height:1.35')}>${v.authSub}</div>
        </div>
        ${v.authUp && v.hasJoin && html`
        <div style=${S('display:flex;flex-direction:column;gap:6px')}>
          <label for="auth-name" style=${lab}>Your Name</label>
          <input id="auth-name" autocomplete="given-name" value=${v.authName} onChange=${v.onAuthName} placeholder="So Friends Know It’s You" style=${inp} />
        </div>`}
        <div style=${S('display:flex;flex-direction:column;gap:6px')}>
          <label for="auth-email" style=${lab}>Email</label>
          <input id="auth-email" name="email" type="email" autocomplete="username email" inputmode="email" value=${v.authEmail} onChange=${v.onAuthEmail} placeholder="you@example.com" style=${inp} />
        </div>
        ${!v.authReset && html`<div style=${S('display:flex;flex-direction:column;gap:6px')}>
          <label for="auth-pass" style=${lab}>Password</label>
          <div style=${S('position:relative;display:flex')}>
            <input id="auth-pass" name="password" type=${v.showPass ? 'text' : 'password'} autocomplete=${v.authUp ? 'new-password' : 'current-password'} autocapitalize="off" autocorrect="off" spellcheck="false" value=${v.authPass} onChange=${v.onAuthPass} placeholder=${v.authUp ? 'At Least 6 Characters' : 'Your Password'} style=${S(field + ';flex:1;min-width:0;padding:0 54px 0 14px')} />
            <button type="button" onClick=${v.toggleShowPass} aria-label=${v.showPass ? 'Hide Password' : 'Show Password'} aria-pressed=${v.showPass} style=${S('position:absolute;right:7px;top:7px;width:38px;height:38px;border-radius:50%;border:0;background:rgba(16,24,63,.06);color:#4A5275;display:flex;align-items:center;justify-content:center;cursor:pointer')}>${v.showPass ? Ico('M3 3l18 18 M10.6 10.6a2 2 0 0 0 2.8 2.8 M9.9 5.1A9.8 9.8 0 0 1 12 5c5 0 9 5 10 7a13 13 0 0 1-3 3.8 M6.1 6.1A13 13 0 0 0 2 12c1 2 5 7 10 7a9.7 9.7 0 0 0 4-.9', 19, 'currentColor', 2) : Ico('M2 12c1-2 5-7 10-7s9 5 10 7c-1 2-5 7-10 7S3 14 2 12z M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', 19, 'currentColor', 2)}</button>
          </div>
          ${!v.authUp && html`<button type="button" onClick=${v.authForgot} style=${S('align-self:flex-end;border:0;background:none;padding:4px 4px 0;font-family:inherit;font-size:13px;font-weight:800;color:#1B3DB8;cursor:pointer')}>Forgot Password?</button>`}
        </div>`}
        ${v.authResetSent && html`<div role="status" style=${S('display:flex;gap:10px;align-items:flex-start;padding:12px 14px;border-radius:16px;background:rgba(22,128,90,.1);color:#16805A;font-size:13.5px;font-weight:700;line-height:1.4')}>${Ico('M20 6 9 17l-5-5', 18, 'currentColor', 2.6)}<span>${v.authResetNote}</span></div>`}
        ${v.hasAuthMsg && html`<div role="status" style=${S('font-size:13px;font-weight:700;color:#E8242C;line-height:1.35;margin:0 4px')}>${Lines(v.authMsg)}</div>`}
        <button type="submit" style=${S('height:54px;margin-top:4px;border-radius:999px;border:0;background:#1B3DB8;color:#FFFFFF;font-family:inherit;font-weight:650;font-size:17px;cursor:pointer;box-shadow:none')}>${v.authBtn}</button>
        ${v.authUp && html`<span style=${S('display:block;margin-top:2px;font-size:11.5px;line-height:1.45;font-weight:600;color:#4A5275')}>By Creating an Account, You Agree to the <a href=${v.termsUrl} target="_blank" rel="noopener" style=${S('color:#1B3DB8;font-weight:800')}>Terms of Use</a> and <a href=${v.privacyUrl} target="_blank" rel="noopener" style=${S('color:#1B3DB8;font-weight:800')}>Privacy Policy</a>.</span>`}
      </form>
      <button onClick=${v.authToggle} style=${S('align-self:center;margin-bottom:auto;height:44px;padding:0 20px;border:0;background:none;color:#1B3DB8;font-family:inherit;font-weight:800;font-size:14px;cursor:pointer;white-space:nowrap')}>${v.authSwitch}</button>
    </div>
  </div>`;
}

// ---- Web app on a computer (design D3 · D1 + D2): the map fills the window, a glass top bar, a glass sidebar with
// Spots / Explore / Route / Lists, the place card floating on the right, and sheets in a window in the middle.
// The sidebar and the middle window reuse the phone screens; --st and --sb shift their top and bottom spacing.
function DeskSpots(v) {
  // Island Line, like the phone: a plain title with the counts beside it, white chips (navy when picked) and white
  // hairline rows; the picked spot gets a blue ring.
  const stat = (n, l) => html`<span style=${S('display:flex;align-items:baseline;gap:4px;white-space:nowrap')}><b style=${S('font-size:15px;font-weight:700;color:#10183F;font-variant-numeric:tabular-nums')}>${n}</b><span style=${S('font-size:13px;font-weight:600;color:#4A5275')}>${l}</span></span>`;
  return html`<div class="noscroll" style=${S('position:absolute;inset:0;overflow-y:auto;padding:2px 16px 18px;display:flex;flex-direction:column;gap:10px')}>
    <div style=${S('display:flex;align-items:baseline;justify-content:space-between;gap:8px;padding:0 2px')}>
      <h2 style=${S('margin:0;font-size:26px;line-height:1.1;font-weight:700;letter-spacing:-.02em;color:#10183F')}>Your Spots</h2>
      <span style=${S('display:flex;align-items:baseline;gap:10px')}>${stat(v.spotCount, v.spotCount === 1 ? 'Spot' : 'Spots')}${stat(v.planCount, 'In Plan')}${v.visitedCount > 0 && stat(v.visitedCount, 'Been')}</span>
    </div>
    <nav aria-label="Categories" style=${S('display:flex;gap:6px;flex-wrap:wrap')}>
      ${v.mapChips.map((c, i) => html`<button key=${i} onClick=${c.onClick} aria-pressed=${c.bg !== '#fff'} style=${S(`height:34px;padding:0 12px;border-radius:999px;font-size:13px;font-weight:700;cursor:pointer;display:flex;align-items:center;gap:6px;white-space:nowrap;${c.bg === '#fff' ? 'background:#FFFFFF;border:1px solid rgba(16,24,63,.08);color:#10183F' : `border:1px solid transparent;background:${c.bg};color:${c.fg}`}`)}>${i > 0 && html`<span style=${S(`width:8px;height:8px;border-radius:50%;background:${c.dot}`)}></span>`}${i ? c.label : 'All Spots'}</button>`)}
    </nav>
    ${v.deskSpots.length ? v.deskSpots.map(p => html`<button key=${p.id} onClick=${p.onClick} aria-current=${p.sel ? 'true' : null} style=${S(`${TILE};display:flex;gap:12px;align-items:center;padding:10px;border-radius:18px;text-align:left;cursor:pointer;color:#10183F;font-family:inherit;${p.sel ? 'border-color:#1B3DB8;box-shadow:0 0 0 1px #1B3DB8,0 8px 18px rgba(16,24,63,.08)' : ''}`)}>
        <span style=${S(`position:relative;overflow:hidden;width:56px;height:56px;flex:none;border-radius:14px;background:${p.col};color:${p.fg};display:flex;align-items:center;justify-content:center`)}>${CatIcon(p.emoji, 22, p.fg)}${Photo(p.img)}</span>
        <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:3px;align-items:flex-start')}>
          <span style=${S('max-width:100%;font-size:16px;font-weight:700;letter-spacing:-.01em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${p.name}</span>
          <span style=${S('max-width:100%;font-size:12.5px;font-weight:600;color:#4A5275;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${p.sub}</span>
          ${p.dish && html`<span style=${S('max-width:100%;height:22px;padding:0 8px;border-radius:999px;background:rgba(255,196,37,.3);border:1px solid rgba(229,64,43,.18);color:#10183F;font-size:11.5px;font-weight:700;display:inline-flex;align-items:center;gap:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${Ico(STAR, 11, '#E5402B', 2)}${p.dish}</span>`}
        </span>
        ${(p.visited || p.inPlan) && html`<span style=${S(`flex:none;height:24px;padding:0 9px;border-radius:999px;display:flex;align-items:center;font-size:11.5px;font-weight:700;background:${p.visited ? 'rgba(31,157,107,.12)' : 'rgba(27,61,184,.1)'};color:${p.visited ? '#16805A' : '#1B3DB8'}`)}>${p.visited ? 'Been Here' : 'In Plan'}</span>`}
      </button>`) : html`<div style=${S('padding:20px 6px;display:flex;flex-direction:column;gap:10px;align-items:flex-start')}><div style=${S('font-size:14px;font-weight:600;color:#3C4466')}>No Spots Here Yet.</div><button onClick=${v.openAdd} style=${S('height:40px;padding:0 16px;border-radius:999px;border:0;background:#1B3DB8;color:#FFFFFF;font-family:inherit;font-weight:700;font-size:14px;cursor:pointer')}>Add a Spot</button></div>`}
  </div>`;
}
function DeskApp(v) {
  // Same tabs as the phone's capsule (Map · Explore · Plans · Friends) and Plans' Today / Lists / Guides switch.
  const on = fg => fg === '#1B3DB8';
  const plansOn = on(v.tabPlanFg) || on(v.tabListFg) || on(v.tabGuideFg), frOn = !!v.frOpen && !v.frDock;
  const leave = go => () => { if (frOn && v.frClose) v.frClose(); if (go) go(); };
  const goPlans = () => { if (frOn && v.frClose) v.frClose(); if (!plansOn) (v.planCount > 0 ? v.goPlan() : v.goLists()); };
  const tabs = [['map', 'Map', leave(v.goMap), on(v.tabMapFg) && !frOn, false],
    ['explore', 'Explore', leave(v.goExplore), on(v.tabExFg) && !frOn, false],
    ['plans', 'Plans', goPlans, plansOn && !frOn, (v.planCount > 0 || v.guideDot) && !plansOn]];
  if (!v.frDock) tabs.push(['friends', 'Friends', v.frAvail ? v.openFriends : v.openAcct, frOn, v.frBadge > 0]);
  const sheetOpen = v.pickerOpen || v.acctOpen || v.plusSheet || v.tripShare || v.tripEdit || v.tripPick || v.listChoose || v.newTrip || v.addY === '0%' || v.authOpen || v.cityOpen || v.obOpen || v.reviewSheet || v.imp || v.noteFixSheet || v.tourOpen || v.frNeedUser || v.myProf || v.storyNew || v.storyView || ((v.frOpen || v.frDock) && (v.frProf || v.frAdd || v.frSee));
  return html`
  <div class="desk" style=${S('position:fixed;inset:0;overflow:hidden;background:var(--bgfx)')}>
    ${MapScreen(v)}
    ${v.frDock && FriendsDrawer(v, true)}
    <header style=${S(`position:absolute;left:20px;right:${v.frDock ? 340 : 20}px;top:18px;z-index:900;display:flex;align-items:center;gap:12px;pointer-events:none`)}>
      <div class="lg" style=${S(`${MDT};pointer-events:auto;flex:none;height:52px;padding:0 8px 0 10px;border-radius:999px;display:flex;align-items:center;gap:10px`)}>
        <span role="img" aria-label="Spotted In" style=${S('display:flex;align-items:center;gap:9px;font-size:18px;font-weight:700;letter-spacing:-.02em;color:#10183F;white-space:nowrap')}>${Mark(34)}<span aria-hidden="true">Spotted In</span></span>
        <button onClick=${v.openCity} aria-label=${'Change City — Now ' + v.cityName} aria-haspopup="dialog" style=${S('height:36px;padding:0 10px 0 13px;border-radius:999px;border:0;background:#FFC425;color:#10183F;font-family:inherit;font-size:14px;font-weight:700;cursor:pointer;display:flex;align-items:center;gap:4px;white-space:nowrap')}>${v.cityShort}${Ico('M6 9l6 6 6-6', 12, 'currentColor', 2.6)}</button>
      </div>
      <nav aria-label="Tabs" class="lg" style=${S(`${MDT};pointer-events:auto;flex:none;border-radius:999px;display:flex;align-items:center;gap:2px;padding:3px`)}>
        ${tabs.map(([k, label, go, act, dot]) => html`<button key=${k} onClick=${go} aria-current=${act ? 'page' : null} style=${S(`position:relative;height:44px;padding:0 16px;border:0;border-radius:999px;background:${act ? '#FFFFFF' : 'transparent'};color:#10183F;font-family:inherit;font-size:15px;font-weight:600;cursor:pointer;white-space:nowrap;box-shadow:${act ? '0 1px 4px rgba(16,24,63,.14)' : 'none'}`)}>${label}${dot ? html`<span aria-label="New" style=${S('position:absolute;top:6px;right:6px;width:8px;height:8px;border-radius:50%;background:#E5402B')}></span>` : null}</button>`)}
      </nav>
      <span style=${S('flex:1')}></span>
      <button class="lg" onClick=${v.openAdd} style=${S(`${MDG};box-shadow:0 8px 24px rgba(16,24,63,.14);pointer-events:auto;flex:0 1 340px;min-width:0;height:52px;border-radius:999px;display:flex;align-items:center;gap:10px;padding:0 18px;color:#4A5275;font-family:inherit;cursor:pointer;text-align:left`)}>${Ico('M11 18a7 7 0 1 0 0-14a7 7 0 0 0 0 14z M21 21l-5-5', 19, '#10183F', 2.2)}<span style=${S('flex:1;min-width:0;font-size:15px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>Search or Paste a Link</span></button>
      <button onClick=${v.openAdd} aria-label="Add a Spot or Paste a Link" style=${S(`pointer-events:auto;flex:none;width:52px;height:52px;border-radius:50%;border:0;padding:0;background:${THEME.dark ? '#FF6B1A' : '#1B3DB8'};color:#FFFFFF;display:flex;align-items:center;justify-content:center;cursor:pointer;box-shadow:0 10px 24px ${THEME.dark ? 'rgba(255,107,26,.45)' : 'rgba(27,61,184,.4)'}`)}>${Ico('M12 5v14M5 12h14', 24, 'currentColor', 2.6)}</button>
      ${v.syncOn && html`<button class="lg" onClick=${v.openMe} aria-label=${'Your Profile' + (v.frBadge ? ': ' + v.frBadge + ' Friend Request' + (v.frBadge > 1 ? 's' : '') : '')} style=${S('pointer-events:auto;position:relative;flex:none;border:0;padding:0;background:none;border-radius:50%;cursor:pointer')}>${Avatar(v.avatarSrc, v.avatarInitial, 48, '#1B3DB8', 'box-sizing:border-box;border:2px solid #FFFFFF;box-shadow:0 4px 12px rgba(16,24,63,.2);font-size:19px;font-weight:700')}${v.frBadge > 0 && !v.frDock && html`<span aria-hidden="true" style=${S('position:absolute;right:-4px;top:-4px;min-width:20px;height:20px;padding:0 5px;box-sizing:border-box;border-radius:999px;background:#E8242C;color:#fff;border:2px solid #FFFFFF;font-size:10.5px;font-weight:700;display:flex;align-items:center;justify-content:center')}>${v.frBadge}</span>`}</button>`}
    </header>
    <aside aria-label="Spotted In" style=${S(`background:#F7F7F8;${GRID};border:1px solid rgba(16,24,63,.08);box-shadow:0 20px 46px rgba(16,24,63,.16);position:absolute;left:20px;top:88px;bottom:20px;width:400px;z-index:800;border-radius:28px;display:flex;flex-direction:column;overflow:hidden`)}>
      ${plansOn && html`<div role="tablist" aria-label="Plans" class="lg" style=${S(`position:absolute;left:50%;transform:translateX(-50%);top:14px;z-index:1000;${GL};border-radius:999px;display:flex;padding:3px`)}>
        ${[['Today', v.goPlan, on(v.tabPlanFg)], ['Lists', v.goLists, on(v.tabListFg)], ['Guides', v.goGuides, on(v.tabGuideFg)]].map(([l, go, act]) => html`<button key=${l} role="tab" aria-selected=${act} onClick=${go} style=${S(`position:relative;height:32px;padding:0 16px;border:0;border-radius:999px;background:${act ? '#10183F' : 'transparent'};color:${act ? '#FFFFFF' : '#10183F'};font-family:inherit;font-size:13.5px;font-weight:600;cursor:pointer`)}>${l}${l === 'Today' && v.planCount > 0 ? html`<span style=${S('margin-left:6px;opacity:.7')}>${v.planCount}</span>` : null}${l === 'Guides' && v.guideDot ? html`<span aria-label="New Guides" style=${S('position:absolute;top:5px;right:7px;width:7px;height:7px;border-radius:50%;background:#FF6B1A')}></span>` : null}</button>`)}
      </div>`}
      ${v.soonCard && html`<div style=${S('flex:none;margin:14px 16px 0')}>${SoonCard(v.soonCard, true)}</div>`}
      <div style=${S(`position:relative;flex:1;min-height:0;overflow:hidden;margin-top:${on(v.tabMapFg) && !v.soonCard ? 16 : 0}px;--st:${on(v.tabPlanFg) ? 36 : plansOn ? 46 : 0}px;--sb:-70px`)}>
        ${on(v.tabMapFg) ? DeskSpots(v) : html`${ExploreScreen(v)}${PlanScreen(v)}${ListsScreen(v)}${GuidesScreen(v)}`}
      </div>
    </aside>
    <div style=${S(`position:absolute;right:${v.frDock ? 340 : 20}px;top:92px;bottom:20px;width:400px;z-index:850;pointer-events:none;--st:0px;--sb:-10px`)}>
      <div style=${S('position:absolute;inset:0;pointer-events:auto;display:' + (v.hasSel || v.hasTripSel || v.routeOpen ? 'block' : 'none'))}>
        ${v.hasSel && PlaceCard(v)}${v.hasTripSel && TripSelCard(v)}${v.routeOpen && RouteSheet(v)}
      </div>
    </div>
    ${v.frOpen && !v.frDock && !v.frProf && FriendsDrawer(v)}
    ${sheetOpen && html`<div aria-hidden="true" style=${S('position:absolute;inset:0;z-index:1090;background:rgba(16,24,63,.3)')}></div>`}
    <div class="desk-sheet" style=${S('position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:460px;height:min(880px,calc(100vh - 40px));z-index:1100;border-radius:38px;overflow:hidden;pointer-events:none;--st:30px;--sb:0px')}>
      ${v.pickerOpen && Picker(v)}
      ${(v.frOpen || v.frDock) && v.frProf && FriendProfile(v)}
      ${v.myProf && MyProfile(v)}
      ${(v.frOpen || v.frDock) && v.frAdd && FriendAddSheet(v)}${v.frCircle && CircleSheet(v)}${v.frCircDraft && CircleDraftSheet(v)}
      ${(v.frOpen || v.frDock) && v.frSee && FriendSeeSheet(v)}
      ${v.guideEd && GuideEditor(v)}${v.guideDone && GuideDone(v)}${v.guideShr && GuideShare(v)}${v.creatorOpen && CreatorPage(v)}${v.guideOpen && GuidePage(v)}${v.guideApply && GuideApply(v)}${v.storyCam && StoryCamera(v)}${v.storyNew && StoryComposer(v)}${v.storyView && StoryViewer(v)}${v.badgeNew && BadgeEarned(v)}
      ${v.frNeedUser && UsernameGate(v)}
      ${v.acctOpen && AccountSheet(v)}${v.plusSheet && PlusSheet(v)}
      ${v.tripShare && TripShareSheet(v)}${v.sell && SellSheet(v)}${v.boughtSheet && BoughtSheet(v)}
      ${v.tripEdit && EditTripSheet(v)}
      ${v.tripPick && TripPicker(v)}
      ${v.listChoose && ListChooser(v)}
      ${v.sharePick && ShareReview(v)}
      ${v.newTrip && NewTripSheet(v)}
      ${AddSheet(v)}
      ${v.authOpen && AuthScreen(v)}
      ${v.cityOpen && CityPicker(v)}
      ${v.obOpen && Onboarding(v)}
      ${v.reviewSheet && ReviewSheet(v)}${v.imp && ImportSheet(v)}${v.noteFixSheet && NoteFixSheet(v)}
      ${v.tourOpen && !v.obOpen && Tour(v)}
    </div>
    ${v.nudgeCard && !v.obOpen && !v.tourOpen && Nudge(v.nudgeCard)}
    ${v.shareCoach && !v.nudgeCard && ShareCoach(v.shareCoach, v)}
    ${v.mapsPick && MapsPicker(v.mapsPick)}
    ${v.hasToast && html`
    <div role="status" style=${S('position:absolute;top:90px;left:0;right:0;z-index:1300;display:flex;justify-content:center;pointer-events:none')}><div style=${S('max-width:90%;text-align:center;background:#10183F;color:#FFC425;font-weight:800;font-size:14px;padding:12px 20px;border-radius:24px;box-shadow:0 8px 24px rgba(16,24,63,.35)')}>${Lines(v.toast)}</div></div>`}
  </div>`;
}

function App(v) {
  if (v.desk) return DeskApp(v);
  return html`
  <div class="stage">
    <div class="device">
      <div class="screen">
        <div class="statusbar" aria-hidden="true">
          <span>9:41</span>
          <span style=${S('width:120px;height:30px;border-radius:20px;background:#10183F;margin-top:2px')}></span>
          <span style=${S('display:flex;align-items:center;gap:3px')}><span style=${S('width:24px;height:12px;border-radius:4px;border:1.5px solid #10183F;padding:1.5px;display:flex')}><span style=${S('flex:1;background:#10183F;border-radius:2px')}></span></span></span>
        </div>
        ${MapScreen(v)}
        ${ExploreScreen(v)}
        ${PlanScreen(v)}
        ${ListsScreen(v)}
        ${GuidesScreen(v)}
        ${v.hasSel && PlaceCard(v)}
        ${v.hasTripSel && TripSelCard(v)}
        ${v.routeOpen && RouteSheet(v)}
        ${v.pickerOpen && Picker(v)}
        ${TabBar(v)}
        ${v.frOpen && !v.frProf && FriendsPage(v)}
        ${v.frOpen && v.frProf && FriendProfile(v)}
        ${v.myProf && MyProfile(v)}
        ${v.frOpen && v.frAdd && FriendAddSheet(v)}${v.frCircle && CircleSheet(v)}${v.frCircDraft && CircleDraftSheet(v)}
        ${v.frOpen && v.frSee && FriendSeeSheet(v)}
        ${v.guideEd && GuideEditor(v)}${v.guideDone && GuideDone(v)}${v.guideShr && GuideShare(v)}${v.creatorOpen && CreatorPage(v)}${v.guideOpen && GuidePage(v)}${v.guideApply && GuideApply(v)}${v.storyCam && StoryCamera(v)}${v.storyNew && StoryComposer(v)}${v.storyView && StoryViewer(v)}${v.badgeNew && BadgeEarned(v)}
        ${v.frNeedUser && UsernameGate(v)}
        ${v.acctOpen && AccountSheet(v)}${v.plusSheet && PlusSheet(v)}
        ${v.tripShare && TripShareSheet(v)}${v.sell && SellSheet(v)}${v.boughtSheet && BoughtSheet(v)}
        ${v.tripEdit && EditTripSheet(v)}
        ${v.tripPick && TripPicker(v)}
        ${v.listChoose && ListChooser(v)}
        ${v.sharePick && ShareReview(v)}
        ${v.newTrip && NewTripSheet(v)}
        ${AddSheet(v)}
        ${v.authOpen && AuthScreen(v)}
        ${v.cityOpen && CityPicker(v)}
        ${v.obOpen && Onboarding(v)}
        ${v.reviewSheet && ReviewSheet(v)}${v.imp && ImportSheet(v)}${v.noteFixSheet && NoteFixSheet(v)}
        ${v.tourOpen && !v.obOpen && Tour(v)}
        ${v.nudgeCard && !v.obOpen && !v.tourOpen && Nudge(v.nudgeCard)}
        ${v.shareCoach && !v.nudgeCard && ShareCoach(v.shareCoach, v)}
        ${v.mapsPick && MapsPicker(v.mapsPick)}
        ${v.hasToast && html`
        <div role="status" style=${S(`position:absolute;top:${T(54)};left:0;right:0;z-index:1300;display:flex;justify-content:center;pointer-events:none`)}><div style=${S('max-width:90%;text-align:center;background:#10183F;color:#FFC425;font-weight:800;font-size:14px;padding:12px 20px;border-radius:24px;box-shadow:0 8px 24px rgba(16,24,63,.35)')}>${Lines(v.toast)}</div></div>`}
      </div>
    </div>
  </div>`;
}

// Host: mirrors the design runtime (synchronous logic state, renderVals -> view).
class Host extends React.Component {
  constructor(props) {
    super(props);
    this.state = { v: 0 };
    this.logic = new Component(props);
    this.logic.__host = this;
  }
  __setLogicState(update, cb) {
    const prev = this.logic.state;
    const patch = typeof update === 'function' ? update(prev) : update;
    this.logic.state = { ...prev, ...patch };
    this.setState(s => ({ v: s.v + 1 }), cb);
  }
  componentDidMount() { try { this.logic.componentDidMount(); } catch (e) { console.error(e); } }
  componentDidUpdate(prev) { this.logic.props = this.props; try { this.logic.componentDidUpdate(prev); } catch (e) { console.error(e); } }
  componentWillUnmount() { try { this.logic.componentWillUnmount(); } catch (e) { console.error(e); } }
  render() { return App({ ...this.props, ...this.logic.renderVals() }); }
}

ReactDOM.createRoot(document.getElementById('root')).render(React.createElement(Host, APP_PROPS));
