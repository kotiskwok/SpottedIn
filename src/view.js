// View: a faithful translation of the prototype's template into React (via htm).
const html = htm.bind(React.createElement);

const _css = new Map(); // S() cache (cleared when the theme changes)
// Light / dark appearance. THEME.pref is 'system', 'light' or 'dark' (saved on this device); THEME.dark is what's showing.
// The views are drawn in light colors; in dark mode S() below swaps the navy text, white glass, cream and navy fills for
// their dark versions, so every screen follows without its own dark styles.
const THEME = { pref: (() => { try { return localStorage.getItem('nycList.theme') || 'system'; } catch (e) { return 'system'; } })(), dark: false };
const _mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
const applyTheme = () => { THEME.dark = THEME.pref === 'dark' || (THEME.pref === 'system' && !!(_mq && _mq.matches));
  document.documentElement.setAttribute('data-theme', THEME.dark ? 'dark' : 'light');
  const mt = document.querySelector('meta[name="theme-color"]'); if (mt) mt.setAttribute('content', THEME.dark ? '#0E1433' : '#FFF3DF');
  try { window.NYCNative && NYCNative.statusBar && NYCNative.statusBar(THEME.dark); } catch (e) {} _css.clear(); };
applyTheme();
const _themeSubs = new Set();
window.THEME_DARK = () => THEME.dark; window.THEME_PREF = () => THEME.pref;
window.onThemeChange = fn => { _themeSubs.add(fn); return () => _themeSubs.delete(fn); };
window.setThemePref = pref => { THEME.pref = pref; try { localStorage.setItem('nycList.theme', pref); } catch (e) {} applyTheme(); _themeSubs.forEach(f => f()); };
if (_mq) { const onSys = () => { if (THEME.pref === 'system') { applyTheme(); _themeSubs.forEach(f => f()); } };
  _mq.addEventListener ? _mq.addEventListener('change', onSys) : _mq.addListener && _mq.addListener(onSys); }
const DK_TEXT = { '#10183f': '#EEF0FA', '#4a5275': '#A3A9C6', '#3c4466': '#C9CDE2', '#6a7090': '#9CA2C0', '#8a8fa8': '#8E94B2', '#1b3db8': '#8FA6FF' };
const DK_FILL = { '#ffffff': '#232B58', '#fff3df': '#0E1433', '#10183f': '#2E3C96', '#ffe2df': 'rgba(232,36,44,.2)', '#f2efe9': '#1A1F3A' };
const rgbaRe = /rgba\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*([\d.]+)\s*\)/g;
const darkVal = (k, v) => {
  if (typeof v !== 'string') return v;
  if (k === 'color' || k === 'caretColor') {
    const h = DK_TEXT[v.toLowerCase()]; if (h) return h;
    return v.replace(rgbaRe, (m, r, g, b, a) => r === '16' && g === '24' && b === '63' ? `rgba(238,240,250,${a})` : m);
  }
  if (k === 'background' || k === 'backgroundColor') {
    const h = DK_FILL[v.toLowerCase()]; if (h) return h;
    // A plain navy tint (chips, wells) turns into a light tint; navy inside gradients (photo scrims) stays.
    if (/^rgba\(16,\s*24,\s*63,[\d.\s]+\)$/.test(v)) return v.replace(rgbaRe, (m, r, g, b, a) => `rgba(255,255,255,${Math.min(.16, +a * 1.1)})`);
    return v.replace(rgbaRe, (m, r, g, b, a) => +r >= 235 && +g >= 235 && +b >= 220 ? `rgba(30,37,76,${Math.min(.92, +a + .08)})` : m).replace(/#fff\b/gi, 'rgba(30,37,76,.9)');
  }
  if (k.startsWith('border') && !/radius/i.test(k)) return v.replace(rgbaRe, (m, r, g, b, a) => r === '255' && g === '255' && b === '255' ? `rgba(255,255,255,${Math.min(.16, +a)})`
    : r === '16' && g === '24' && b === '63' ? `rgba(255,255,255,${Math.min(.22, +a * 1.2)})` : m).replace(/#ffffff\b|#fff\b/gi, 'rgba(255,255,255,.16)');
  if (k === 'boxShadow') return v.replace(rgbaRe, (m, r, g, b, a) => r === '255' && g === '255' && b === '255' ? `rgba(255,255,255,${(+a * .14).toFixed(3)})`
    : r === '16' && g === '24' && b === '63' ? `rgba(0,0,0,${Math.min(.6, +a * 1.8).toFixed(3)})` : m).replace(/#ffffff\b|#fff\b/gi, 'rgba(255,255,255,.12)');
  return v;
};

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
  if (THEME.dark) { const bg = String(o.background || o.backgroundColor || '').trim();
    // Text sitting on a colored fill (a yellow pill, a list's color card) keeps its own color.
    const colored = /#[0-9a-f]{3,8}\b/i.test(bg) && !/^#(fff|ffffff|fff3df|10183f|f2efe9)$/i.test(bg);
    for (const k in o) if (!(colored && (k === 'color' || k === 'caretColor'))) o[k] = darkVal(k, o[k]); }
  if (_css.size > 4000) _css.clear(); _css.set(str, o); return o;
};
// Offsets: the design was drawn under a 46px status bar with no home indicator.
// --st is the top inset (46px in the desktop frame), --sb the bottom inset.
const T = n => `calc(var(--st) + ${n - 46}px)`;
const B = n => `calc(var(--sb) + ${n}px)`;

// Glass: frosted panels over the map. GL for floating controls, GL2 for cards and sheets.
const GL = 'background:linear-gradient(150deg,rgba(255,255,255,.78),rgba(255,255,255,.36) 50%,rgba(255,255,255,.58));-webkit-backdrop-filter:blur(32px) saturate(210%) brightness(1.04);backdrop-filter:blur(32px) saturate(210%) brightness(1.04);border:1px solid rgba(255,255,255,.9);box-shadow:inset 0 2px 1px rgba(255,255,255,1),inset 0 -1px 1px rgba(255,255,255,.5),0 16px 36px rgba(16,24,63,.14),0 2px 6px rgba(16,24,63,.06)';
const GL2 = 'background:linear-gradient(170deg,rgba(255,255,255,.86),rgba(255,243,223,.66));-webkit-backdrop-filter:blur(36px) saturate(210%);backdrop-filter:blur(36px) saturate(210%);border:1px solid rgba(255,255,255,.95);box-shadow:0 -10px 40px rgba(16,24,63,.16),inset 0 2px 1px #fff';
// Tab bar: the clear deep glass from the design's Round 2, and its light glass + button.
const GLX = 'background:linear-gradient(150deg,rgba(255,255,255,.42),rgba(255,255,255,.12) 55%,rgba(255,255,255,.26));-webkit-backdrop-filter:blur(30px) saturate(220%) brightness(1.08);backdrop-filter:blur(30px) saturate(220%) brightness(1.08);border:1px solid rgba(255,255,255,.55);box-shadow:inset 0 1.5px 0 rgba(255,255,255,.8),inset 0 -1px 1px rgba(255,255,255,.2),inset 1px 0 0 rgba(255,255,255,.3),0 18px 40px rgba(16,24,63,.22)';
const GLX_LIGHT = 'background:linear-gradient(150deg,rgba(255,255,255,.95),rgba(255,255,255,.7));-webkit-backdrop-filter:blur(30px) saturate(200%);backdrop-filter:blur(30px) saturate(200%);border:1px solid rgba(255,255,255,.95);box-shadow:inset 0 1.5px 0 #fff,0 18px 40px rgba(16,24,63,.25)';
const TILE = 'background:linear-gradient(150deg,rgba(255,255,255,.78),rgba(255,255,255,.4) 55%,rgba(255,255,255,.6));border:1px solid rgba(255,255,255,.95);box-shadow:inset 0 2px 1px #fff,0 8px 20px rgba(16,24,63,.08)';
const ROW = 'background:linear-gradient(150deg,rgba(255,255,255,.84),rgba(255,255,255,.5) 55%,rgba(255,255,255,.7));border:1px solid rgba(255,255,255,.95);box-shadow:inset 0 2px 1px #fff,0 10px 24px rgba(16,24,63,.08)';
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
const MONO = 'font-family:var(--mono)';
const Grab = () => html`<div aria-hidden="true" style=${S('align-self:center;width:40px;height:5px;border-radius:3px;background:rgba(16,24,63,.2);flex:none')}></div>`;

// Notes: every sentence starts on its own line. A full stop after a common abbreviation
// (Ave., St., Dr., a.m., e.g. …) or a single initial doesn't end the sentence.
const ABBR = /(?:^|[\s(])(?:ave|st|dr|blvd|rd|pl|sq|pkwy|ln|hwy|mt|ft|bldg|apt|ste|no|nos|mr|mrs|ms|jr|sr|vs|etc|e\.g|i\.e|approx|min|mins|hr|hrs|sec|oz|lb|lbs|a\.m|p\.m|[a-z])\.$/i;
const noteLines = txt => {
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

// The Spotted In logo (design "E2a", same as the app icon): SPOTTED in chunky yellow with a stacked red-orange
// shadow and a map pin for the O, over a navy "in" pill with a you-are-here dot. Logo(true) is the big one
// (sign-in screen); Logo() a compact glass badge.
const stackShadow = (n, step) => Array.from({ length: n }, (_, i) => `${(i + 1) * step}px ${(i + 1) * step}px 0 #E5402B`).join(',');
const PIN_D = 'M50 148 C50 148 6 92 6 50 A44 44 0 1 1 94 50 C94 92 50 148 50 148 Z';
const PinO = (h, step) => html`<svg width=${Math.round(h * 0.635)} height=${h} viewBox="0 0 100 150" aria-hidden="true" style=${S(`overflow:visible;flex:none;margin:0 ${Math.max(1, h / 52)}px ${Math.max(1, h / 52)}px`)}><path d=${PIN_D} fill="#E5402B" transform=${`translate(${step * 4 * 150 / h} ${step * 4 * 150 / h})`}></path><path d=${PIN_D} fill="#FFC425"></path><circle cx="50" cy="50" r="19" fill="#1B3DB8"></circle></svg>`;
const Wordmark = (px, step) => html`<span style=${S(`display:flex;align-items:flex-end;color:#FFC425;font-weight:900;font-stretch:72%;font-size:${px}px;line-height:.86;letter-spacing:-.01em;white-space:nowrap;text-shadow:${stackShadow(4, step)}`)}><span>SP</span>${PinO(Math.round(px * 0.88), step)}<span>TTED</span></span>`;
const InPill = (px) => html`<span style=${S(`display:inline-flex;align-items:center;gap:${Math.round(px * .27)}px;background:#10183F;color:#FFC425;border-radius:999px;padding:${Math.round(px * .13)}px ${Math.round(px * .6)}px ${Math.round(px * .2)}px ${Math.round(px * .37)}px;font-weight:900;font-stretch:90%;font-size:${px}px;line-height:1;box-shadow:inset 0 2px 0 rgba(255,255,255,.18)`)}><span aria-hidden="true" style=${S(`width:${Math.round(px * .57)}px;height:${Math.round(px * .57)}px;margin-top:${Math.round(px * .1)}px;border-radius:50%;background:rgba(229,64,43,.35);display:flex;align-items:center;justify-content:center`)}><span style=${S(`width:${Math.round(px * .3)}px;height:${Math.round(px * .3)}px;border-radius:50%;background:#E5402B;border:${Math.max(2, Math.round(px * .05))}px solid #FFFFFF;box-sizing:border-box`)}></span></span>in</span>`;
const Logo = (big) => big ? html`
  <div aria-label="Spotted In" role="img" style=${S('display:flex;flex-direction:column;align-items:center;gap:16px;flex:none;pointer-events:auto')}>
    ${Wordmark(56, 1.2)}${InPill(28)}
  </div>` : html`
  <div class="lg" aria-label="Spotted In" role="img" style=${S(`${GL};display:flex;align-items:center;gap:8px;flex:none;pointer-events:auto;border-radius:999px;padding:7px 7px 7px 14px;background:#1B3DB8`)}>
    ${Wordmark(22, .6)}${InPill(14)}
  </div>`;

// A round profile photo, or the person's initial when they have none (or it fails to load).
const Avatar = (src, initial, px, bg, extra) => html`
  <span style=${S(`position:relative;flex:none;width:${px}px;height:${px}px;border-radius:50%;overflow:hidden;background:${bg || '#1B3DB8'};color:#fff;display:flex;align-items:center;justify-content:center;font-size:${Math.round(px * .42)}px;font-weight:900;${extra || ''}`)}>
    <span aria-hidden="true">${initial}</span>
    ${src && html`<img key=${src} src=${src} alt="" onError=${e => { e.currentTarget.style.display = 'none'; }} style=${S('position:absolute;inset:0;width:100%;height:100%;object-fit:cover')}/>`}
  </span>`;
// A photo filling its box, over a fallback (initial, icon or number) that shows if there's no photo or it fails to load.
const Photo = (src, alt) => src && html`<img key=${src} src=${src} alt=${alt || ''} loading="lazy" onError=${e => { e.currentTarget.style.display = 'none'; }} style=${S('position:absolute;inset:0;width:100%;height:100%;object-fit:cover')}/>`;
const Bul = (b, i) => html`<span key=${i} style=${S(`width:20px;height:20px;border-radius:50%;background:${b.bg};color:${b.fg};font-size:10.5px;font-weight:800;display:flex;align-items:center;justify-content:center`)}>${b.t}</span>`;
const H3 = (title, onClear, clearLabel, mt) => html`
  <div style=${S(`display:flex;align-items:baseline;justify-content:space-between;margin:${mt}`)}>
    <h3 style=${S('margin:0;font-size:19px;font-weight:800')}>${title}</h3>
    <button onClick=${onClear} style=${S('border:0;background:none;color:#1B3DB8;font-weight:700;font-size:13px;cursor:pointer;padding:0')}>${clearLabel}</button>
  </div>`;

function MapScreen(v) {
  const sideBtn = 'width:48px;height:48px;border-radius:16px;display:flex;align-items:center;justify-content:center;cursor:pointer';
  const hide = v.mapChrome ? 'flex' : 'none';   // the banner, chips and side buttons hide under a spot or Get There
  return html`
  <div data-screen-label="Map" style=${S(`position:absolute;inset:0;display:${v.mapDisplay}`)}>
    <div ref=${v.mainMapRef} style=${S('position:absolute;inset:0')}></div>
    <div style=${S(`position:absolute;top:${T(56)};left:16px;right:16px;z-index:500;display:${v.desk ? 'none' : hide};flex-direction:column;gap:16px;pointer-events:none`)}>
      <div class="lg" style=${S(`${GL};pointer-events:auto;border-radius:32px;padding:16px 16px 13px`)}>
        <div style=${S('display:flex;align-items:center;justify-content:space-between;gap:12px')}>
          <div style=${S('min-width:0')}>
            <div style=${S('display:flex;align-items:center;gap:6px;font-size:12.5px;font-weight:700;color:#4A5275')}>Spotted In<button onClick=${v.openCity} aria-label=${'Change City — Now ' + v.cityName} aria-haspopup="dialog" style=${S('display:inline-flex;align-items:center;gap:3px;height:22px;padding:0 6px 0 8px;border-radius:999px;border:0;background:#FFC425;color:#10183F;font-family:inherit;font-size:10.5px;font-weight:900;font-style:italic;letter-spacing:.4px;cursor:pointer;box-shadow:0 2px 6px rgba(255,170,0,.35)')}>${v.cityShort}${Ico('M6 9l6 6 6-6', 11, 'currentColor', 3)}</button></div>
            <div role="img" aria-label=${v.spotCount + (v.spotCount === 1 ? ' Spot To Try' : ' Spots To Try')} style=${S('display:flex;align-items:center;gap:10px;margin-top:6px')}>
              <span style=${S('font-size:58px;font-weight:200;line-height:.78;letter-spacing:-3.5px')}>${v.spotCount}</span>
              <span style=${S('display:flex;flex-direction:column;font-size:21px;line-height:.98;font-weight:900;font-style:italic;letter-spacing:-.4px')}><span>${v.spotCount === 1 ? 'Spot' : 'Spots'}</span><span>To Try</span></span>
            </div>
          </div>
          ${v.syncOn && html`<button class="lg" onClick=${v.frAvail ? v.openFriends : v.openAcct} aria-label=${v.frAvail ? 'Friends And Your Account' + (v.frBadge ? ': ' + v.frBadge + ' Friend Request' + (v.frBadge > 1 ? 's' : '') : '') : 'Your Account: ' + v.syncLabel} style=${S('position:relative;flex:none;border:0;padding:0;background:none;border-radius:50%;cursor:pointer')}>${Avatar(v.avatarSrc, v.avatarInitial, 52, '#1B3DB8', 'border:2px solid #FFFFFF;box-shadow:0 6px 16px rgba(16,24,63,.18)')}<span style=${S(`position:absolute;right:0;bottom:0;width:13px;height:13px;border-radius:50%;background:${v.syncDot};border:2px solid #FFFFFF`)}></span>${v.frBadge > 0 && html`<span aria-hidden="true" style=${S('position:absolute;right:-4px;top:-4px;min-width:20px;height:20px;padding:0 5px;box-sizing:border-box;border-radius:999px;background:#E8242C;color:#fff;border:2px solid #FFFFFF;font-size:10.5px;font-weight:900;display:flex;align-items:center;justify-content:center')}>${v.frBadge}</span>`}</button>`}
        </div>
        <div style=${S('display:flex;align-items:baseline;gap:16px;margin-top:12px;padding-top:10px;border-top:1px solid rgba(16,24,63,.08);font-size:11.5px;font-weight:700;color:#4A5275;white-space:nowrap')}>
          <span><span style=${S('font-size:21px;font-weight:200;letter-spacing:-.8px;color:#10183F')}>${v.visitedCount}</span> Visited</span>
          <span><span style=${S('font-size:21px;font-weight:200;letter-spacing:-.8px;color:#10183F')}>${v.planCount}</span> In Plan</span>
          <span style=${S('flex:1')}></span>
          ${v.syncOn && html`<span style=${S('display:flex;align-items:center;gap:6px;align-self:center')}><span style=${S(`width:7px;height:7px;border-radius:50%;background:${v.syncDot};box-shadow:0 0 0 3px ${v.syncDot}33`)}></span>${v.syncLabel}</span>`}
        </div>
      </div>
      <nav aria-label="Categories" class="noscroll" style=${S('display:flex;gap:8px;overflow-x:auto;margin:0 -16px;padding:2px 16px 6px;pointer-events:auto')}>
        ${v.mapChips.map((c, i) => c.bg === '#fff' ? html`
        <button key=${i} class="lg" onClick=${c.onClick} style=${S(`${GL};flex:none;display:flex;align-items:center;gap:7px;height:36px;padding:0 13px;border-radius:999px;color:#10183F;font-size:13px;font-weight:700;cursor:pointer;white-space:nowrap`)}>${i > 0 && html`<span style=${S(`width:9px;height:9px;border-radius:50%;background:${c.dot}`)}></span>`}${i ? c.label : 'All Spots'}</button>` : html`
        <button key=${i} onClick=${c.onClick} style=${S(`flex:none;display:flex;align-items:center;gap:7px;height:36px;padding:0 14px;border-radius:999px;border:none;background:${c.bg};color:${c.fg};font-size:13px;font-weight:800;cursor:pointer;white-space:nowrap;box-shadow:0 6px 16px rgba(16,24,63,.2)`)}>${i > 0 && html`<span style=${S(`width:9px;height:9px;border-radius:50%;background:${c.dot}`)}></span>`}${i ? c.label : 'All Spots'}</button>`)}
      </nav>
      ${v.soonCard && SoonCard(v.soonCard)}
    </div>
    <div style=${S(`position:absolute;right:${v.frDock ? 336 : 16}px;bottom:${B(v.nearest ? 196 : 112)};z-index:600;display:${hide};flex-direction:column;gap:10px`)}>
      ${v.hasLayers && html`<button class="lg" onClick=${v.toggleLayers} aria-label="Map Layers" aria-expanded=${v.layersOpen} style=${S(`${sideBtn};${v.layersOn ? 'border:1px solid rgba(255,255,255,.5);background:#10183F;box-shadow:0 10px 26px rgba(16,24,63,.3)' : GL};color:${v.layersOn ? '#FFC425' : '#10183F'}`)}>${Ico('M12 3l9 5-9 5-9-5z M3 13l9 5 9-5', 22)}</button>`}
      <button class="lg" onClick=${v.locateMe} aria-label="My Location" style=${S(`${sideBtn};${v.locBg === '#fff' ? GL : 'border:1px solid rgba(255,255,255,.5);background:' + v.locBg + ';box-shadow:0 10px 26px rgba(16,24,63,.3)'};color:${v.locBg === '#fff' ? '#1B3DB8' : v.locFg}`)}><svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21 3L3 10.5l7.5 2.9L13.4 21z"></path></svg></button>
    </div>
    ${v.layersOpen && v.mapChrome && html`
    <div role="dialog" aria-label="Map Layers" class="lg" style=${S(`position:absolute;right:76px;bottom:${B(v.nearest ? 196 : 112)};z-index:700;width:236px;${GL};border-radius:26px;padding:8px;display:flex;flex-direction:column;gap:4px`)}>
      <div style=${S('display:flex;align-items:center;justify-content:space-between;padding:6px 8px 4px')}>
        <span style=${S('font-weight:900;font-style:italic;font-size:17px')}>Map Layers</span>
        <button onClick=${v.closeLayers} aria-label="Close" style=${S('width:30px;height:30px;border-radius:50%;border:0;background:rgba(16,24,63,.07);color:#10183F;font-weight:800;cursor:pointer')}>✕</button>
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
    <button class="lg" onClick=${v.nearest.onClick} style=${S(`position:absolute;left:16px;right:16px;bottom:${B(104)};z-index:600;${GL};border-radius:28px;padding:11px;display:flex;align-items:center;gap:12px;text-align:left;color:#10183F;cursor:pointer`)}>
      <span style=${S('width:54px;height:54px;flex:none;border-radius:19px;background:linear-gradient(150deg,rgba(255,220,120,.95),rgba(255,196,37,.75));border:1px solid rgba(255,255,255,.8);box-shadow:inset 0 2px 1px rgba(255,255,255,.85);display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1')}><span style=${S('font-size:23px;font-weight:200')}>${v.nearest.big}</span><span style=${S('font-size:10px;font-weight:800')}>${v.nearest.unit} walk</span></span>
      <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:2px')}><span style=${S('font-size:11.5px;font-weight:700;color:#4A5275')}>Nearest To You · ${v.nearest.catName}</span><span style=${S('font-size:18px;font-weight:900;font-style:italic;letter-spacing:-.3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${v.nearest.name}</span></span>
      <span style=${S('width:44px;height:44px;flex:none;border-radius:50%;background:#10183F;color:#fff;display:flex;align-items:center;justify-content:center')}>${Ico(ARROW_NE, 18, 'currentColor', 2.4)}</span>
    </button>`}
    ${v.locLine && !v.nearest && html`
    <div class="lg" style=${S(`position:absolute;left:16px;right:76px;bottom:${B(116)};z-index:600;${GL};border-radius:18px;padding:8px 12px;display:flex;flex-direction:column;gap:1px;box-shadow:0 8px 22px rgba(16,24,63,.2),inset 0 1px 0 rgba(255,255,255,.4)`)}>
      <span style=${S('font-size:12px;font-weight:800;color:#1B3DB8')}>${v.locTitle}</span><span style=${S('font-size:12px;font-weight:600;color:#3C4466;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${v.locSub}</span>
    </div>`}
    ${v.locFailOpen && html`
    <div class="lg" style=${S(`position:absolute;left:8px;right:8px;bottom:${B(108)};z-index:960;${GL2};border-radius:28px;padding:16px;display:flex;flex-direction:column;gap:10px`)}>
      <div style=${S('display:flex;justify-content:space-between;align-items:flex-start;gap:10px')}><div style=${S('font-weight:900;font-style:italic;font-size:20px;color:#1B3DB8;line-height:1.1')}>Can't Find You Yet</div>
        <button onClick=${v.closeLocFail} aria-label="Close" style=${S('flex:none;width:30px;height:30px;border-radius:50%;border:0;background:rgba(16,24,63,.07);color:#10183F;font-weight:800;cursor:pointer')}>✕</button></div>
      <div style=${S('font-size:13px;line-height:1.4;color:#3C4466')}>${v.locFailMsg}</div>
      <div style=${S('display:grid;grid-template-columns:1fr 1fr;gap:8px')}>
        <button onClick=${v.locateMe} style=${S('height:42px;border-radius:14px;border:1.5px solid rgba(16,24,63,.14);background:#fff;color:#10183F;font-weight:800;font-size:13px;cursor:pointer')}>Try Again</button>
        <button onClick=${v.setHereOnMap} style=${S('height:42px;border-radius:14px;border:0;background:#FF6B1A;color:#fff;font-weight:800;font-size:13px;cursor:pointer')}>Tap Where I Am</button>
      </div>
    </div>`}
    ${v.placing && html`
    <div style=${S(`position:absolute;top:${T(52)};left:12px;right:12px;z-index:700;background:#FF6B1A;color:#fff;border-radius:24px;padding:14px 16px;display:flex;align-items:center;justify-content:space-between;gap:12px;box-shadow:0 8px 22px rgba(16,24,63,.2),inset 0 1px 0 rgba(255,255,255,.4)`)}>
      <div style=${S('display:flex;flex-direction:column;gap:2px')}><span style=${S('font-weight:900;font-stretch:100%;font-style:italic;font-size:18px')}>${v.placingTitle}</span><span style=${S('font-size:12px;font-weight:600')}>Zoom In To See Every Street</span></div>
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
    <span style=${S(`${MONO};font-size:10px;font-weight:800;letter-spacing:1.6px;opacity:.9`)}>${armed ? 'LET GO ✓' : plan ? 'ADD TO TODAY' : 'NOT TODAY'}</span>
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
      ${(c.inPlan || c.visited) && html`<span style=${S(`position:absolute;right:10px;top:10px;height:26px;padding:0 9px;border-radius:999px;display:flex;align-items:center;gap:4px;${MONO};font-size:10.5px;font-weight:700;background:rgba(255,255,255,.85);color:${c.inPlan ? '#1B3DB8' : '#1F9D6B'}`)}>${c.inPlan ? 'IN PLAN ✓' : 'BEEN HERE ✓'}</span>`}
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
      <button onPointerDown=${e => e.stopPropagation()} onClick=${v.deckPlan} aria-label="Add To Plan" style=${S('width:50px;height:50px;flex:none;border-radius:50%;border:0;background:#FF6B1A;color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer;box-shadow:0 4px 10px rgba(255,107,26,.3)')}>${Ico('M12 5v14M5 12h14', 20, 'currentColor', 2.8)}</button>`}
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
  const front = i === 0, dx = front ? v.deckDx : 0;
  const fly = front && v.deckFly ? (v.deckFly === 'right' ? 'translateX(130%) rotate(22deg)' : 'translateX(-130%) rotate(-22deg)') : '';
  const tf = front ? (fly || `translateX(${dx}px) rotate(${dx / 16}deg)`) : i === 1 ? 'rotate(3deg) translateY(10px) scale(.96)' : 'rotate(-3deg) translateY(18px) scale(.92)';
  const still = front && dx !== 0 && !v.deckFly, g = v.deckGrab;
  const meta = [f.tag, f.away].filter(Boolean).join(' · ').toUpperCase();
  return html`
  <div key=${f.id} onPointerDown=${front ? g.onDown : null} onPointerMove=${front ? g.onMove : null} onPointerUp=${front ? () => v.deckUp(f.id) : null} onPointerCancel=${front ? g.onCancel : null}
    aria-hidden=${front ? null : 'true'}
    style=${S(`position:absolute;left:0;right:0;top:0;bottom:12px;z-index:${3 - i};${FEED_GL};background:rgba(255,255,255,${front ? .92 : .6});box-shadow:0 18px 40px rgba(16,24,63,${front ? .16 : .06});border-radius:30px;padding:8px;box-sizing:border-box;display:flex;flex-direction:column;touch-action:pan-y;user-select:none;-webkit-user-select:none;cursor:${front ? 'grab' : 'default'};transform:${tf};transform-origin:50% 110%;opacity:${i === 2 ? .5 : 1};transition:${still ? 'none' : 'transform .24s ease, opacity .24s'};color:${FEED_INK}`)}>
    <div style=${S(`position:relative;flex:1;min-height:110px;border-radius:23px;overflow:hidden;background:linear-gradient(150deg,${f.col}99,${f.col});display:flex;align-items:center;justify-content:center`)}>
      <div aria-hidden="true" style=${S('position:absolute;inset:0;background-image:linear-gradient(rgba(255,255,255,.18) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.18) 1px,transparent 1px);background-size:24px 24px')}></div>
      <span style=${S('position:relative;opacity:.85')}>${CatIcon(f.emoji, 58, f.fg)}</span>
      ${Photo(f.img, front ? f.bold + ' ' + f.light : '')}
      ${front && html`
      <span style=${S(`position:absolute;left:10px;top:10px;height:26px;padding:0 10px;border-radius:999px;display:flex;align-items:center;${MONO};font-size:10.5px;font-weight:700;color:#10183F;background:rgba(255,255,255,.7);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px)`)}>${f.idx}</span>
      ${(f.inPlan || f.visited) && html`<span style=${S(`position:absolute;right:10px;top:10px;height:26px;padding:0 10px;border-radius:999px;display:flex;align-items:center;${MONO};font-size:10.5px;font-weight:700;background:rgba(255,255,255,.88);color:${f.inPlan ? '#1B3DB8' : '#1F9D6B'}`)}>${f.inPlan ? 'IN PLAN ✓' : 'BEEN HERE ✓'}</span>`}
      ${DeckStamp(Math.max(0, Math.min(1, (dx - 20) / 70)) + (v.deckFly === 'right' ? 1 : 0), 'plan')}
      ${DeckStamp(Math.max(0, Math.min(1, (-dx - 20) / 70)) + (v.deckFly === 'left' ? 1 : 0), 'skip')}`}
    </div>
    <div style=${S(`flex:none;display:flex;align-items:center;gap:8px;padding:11px 2px 3px 8px;visibility:${front ? 'visible' : 'hidden'}`)}>
      <div style=${S('flex:1;min-width:0')}>
        <div style=${S('font-size:22px;letter-spacing:-.7px;line-height:1.12;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}><span style=${S('font-weight:900;font-style:italic')}>${f.bold}</span> <span style=${S('font-weight:200')}>${f.light}</span></div>
        <div style=${S(`${MONO};font-size:10px;font-weight:700;letter-spacing:.8px;color:#4A5275;margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis`)}>${meta}</div>
        ${(f.why || f.hours) && html`<div style=${S('font-size:12.5px;font-weight:700;margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:' + (f.why ? FD('#7A4FD6', '#D9C8FF') : f.hoursCol))}>${f.why || f.hours}</div>`}
        ${(f.ev || f.friend || f.dish) && html`<div style=${S(`font-size:12.5px;font-weight:800;margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:${f.ev ? '#E5402B' : f.friend ? '#1B3DB8' : '#10183F'}`)}>${f.ev ? '📅 ' + f.ev.name + ' · ' + f.ev.rel : f.friend ? '★ ' + f.friend.score + ' From ' + f.friend.who : '⭐ ' + f.dish}</div>`}
      </div>
      ${front && html`
      <button onPointerDown=${e => e.stopPropagation()} onClick=${v.deckSkip} aria-label="Skip" style=${S(`width:46px;height:46px;flex:none;border-radius:50%;border:0;background:${FD('rgba(232,36,44,.12)', 'rgba(232,36,44,.18)')};color:${FD('#D21F27', '#FF8A8F')};display:flex;align-items:center;justify-content:center;cursor:pointer`)}>${Ico('M6 6l12 12M18 6L6 18', 18, 'currentColor', 2.8)}</button>
      <button onPointerDown=${e => e.stopPropagation()} onClick=${v.deckPlan} aria-label=${f.inPlan ? 'In Plan' : 'Add To Plan'} style=${S(`width:50px;height:50px;flex:none;border-radius:50%;border:0;background:${f.inPlan ? '#1B3DB8' : '#FF6B1A'};color:#FFFFFF;display:flex;align-items:center;justify-content:center;cursor:pointer;box-shadow:0 4px 12px rgba(255,107,26,.3)`)}>${Ico(f.inPlan ? 'M5 12l5 5 9-10' : 'M12 5v14M5 12h14', 20, 'currentColor', 2.8)}</button>`}
    </div>
  </div>`;
}

// Keeps the strip's current thumbnail in view as you swipe.
const stripRef = el => { if (!el || !el.parentNode) return; const p = el.parentNode, l = el.offsetLeft - p.offsetLeft, r = l + el.offsetWidth;
  if (l < p.scrollLeft + 8 || r > p.scrollLeft + p.clientWidth - 8) p.scrollTo({ left: Math.max(0, l - p.clientWidth / 2 + el.offsetWidth / 2), behavior: 'smooth' }); };

function FeedStrip(v) {
  const items = v.feedItems.slice(0, FEED_STRIP_MAX), more = v.feedItems.length - items.length;
  const mono = (t, col) => html`<span style=${S(`${MONO};font-size:10px;font-weight:700;letter-spacing:1.1px;color:${col}`)}>${t}</span>`;
  return html`
  <div style=${S(`flex:none;display:flex;flex-direction:column;gap:8px;visibility:${v.hasSel ? 'hidden' : 'visible'}`)}>
    <div style=${S('display:flex;justify-content:space-between;gap:8px;padding:0 4px')}>
      ${mono('ALL ' + v.feedItems.length + ' · TAP ONE TO JUMP', '#6A7090')}
      ${mono('← SKIP · PLAN →', '#6A7090')}
    </div>
    <div class="noscroll" style=${S('display:flex;gap:7px;overflow-x:auto;padding:5px;margin:-5px')}>
      ${items.map((f, i) => html`
      <button key=${f.id} ref=${f.cur ? stripRef : null} onClick=${f.onJump} aria-label=${f.bold + ' ' + f.light + (f.cur ? ', Showing' : f.seen ? ', Seen' : '')} aria-current=${f.cur ? 'true' : null}
        style=${S(`position:relative;width:48px;height:48px;flex:none;border-radius:14px;border:0;padding:0;overflow:hidden;cursor:pointer;background:${f.col};display:flex;align-items:center;justify-content:center;opacity:${f.seen ? .38 : 1};box-shadow:${f.cur ? '0 0 0 2px ' + FEED_BG() + ',0 0 0 4.5px #FF6B1A' : 'none'};transition:opacity .2s`)}>
        ${CatIcon(f.emoji, 20, f.fg)}${Photo(f.img, '')}
        ${f.inPlan && html`<span aria-hidden="true" style=${S(`position:absolute;right:3px;bottom:3px;width:14px;height:14px;border-radius:50%;background:#1B3DB8;border:1.5px solid ${FEED_BG()};display:flex;align-items:center;justify-content:center`)}>${Ico('M5 12l5 5 9-10', 8, '#FFFFFF', 4)}</span>`}
      </button>`)}
      ${more > 0 && html`<button onClick=${v.showResults} aria-label=${'See All, ' + more + ' More'} style=${S(`width:48px;height:48px;flex:none;border-radius:14px;border:1px solid rgba(16,24,63,.1);background:rgba(16,24,63,.06);color:${FEED_INK};font-family:inherit;font-size:13px;font-weight:900;cursor:pointer`)}>+${more}</button>`}
    </div>
  </div>`;
}

function FeedScreen(v, endCard, pill) {
  const mono = (t, col) => html`<span style=${S(`${MONO};font-size:10.5px;font-weight:700;letter-spacing:1.1px;color:${col || '#4A5275'}`)}>${t}</span>`;
  const cards = v.deckEmpty || v.deckDone ? [] : v.feedItems.slice(v.deckPos, v.deckPos + 3);
  const link = (t, on) => html`<button onClick=${on} style=${S(`flex:none;border:0;background:none;padding:6px 0;cursor:pointer;${MONO};font-size:10.5px;font-weight:700;letter-spacing:1.1px;color:#1B3DB8`)}>${t}</button>`;
  return html`
  <div style=${S(`position:absolute;inset:0;display:${v.exPickDisplay};background:var(--bgfx);overflow:hidden`)}>
    <div aria-hidden="true" style=${S(`position:absolute;left:-110px;top:-90px;width:320px;height:320px;border-radius:50%;background:radial-gradient(circle,rgba(255,107,26,${FD(.18, .26)}),rgba(255,107,26,0) 68%)`)}></div>
    <div aria-hidden="true" style=${S(`position:absolute;right:-120px;top:42%;width:340px;height:340px;border-radius:50%;background:radial-gradient(circle,rgba(27,61,184,${FD(.16, .42)}),rgba(27,61,184,0) 68%)`)}></div>
    <div style=${S(`position:absolute;left:16px;right:16px;top:${T(54)};bottom:${B(106)};display:flex;flex-direction:column;gap:12px;color:${FEED_INK}`)}>
      <h1 style=${S('flex:none;margin:0 4px;font-size:32px;line-height:1;font-weight:900;font-style:italic;letter-spacing:-1.4px')}>${v.exTitleA} <span style=${S('font-weight:200;font-style:normal')}>${v.exTitleB}</span></h1>
      <label style=${S(`flex:none;height:50px;border-radius:999px;${FEED_GL};display:flex;align-items:center;gap:10px;padding:0 5px 0 16px;box-sizing:border-box`)}>
        ${Ico(SPARK, 18, FD('#7A4FD6', '#C9B6FF'), 2)}
        <input value=${v.exQuery} onInput=${v.onExQuery} onKeyDown=${e => { if (e.key === 'Enter' && v.showVibe) v.runVibe(); }} placeholder="Ask Spotted Anything…" aria-label="Search Or Describe A Vibe" enterkeyhint="search" style=${S(`flex:1;min-width:0;border:0;background:transparent;font-family:inherit;font-size:16px;font-weight:600;color:${FEED_INK};outline:none`)}/>
        ${v.exQuery && html`<button onClick=${v.clearExQuery} aria-label="Clear Search" style=${S('width:30px;height:30px;flex:none;border-radius:50%;border:0;background:rgba(16,24,63,.07);color:#10183F;font-weight:800;cursor:pointer')}>✕</button>`}
        <button onClick=${v.openFeedSearch} aria-label=${'Filters' + (v.feedFilterN ? ', ' + v.feedFilterN + ' On' : '')} style=${S(`position:relative;width:40px;height:40px;flex:none;border-radius:50%;border:0;background:rgba(16,24,63,.07);color:${FD('#1B3DB8', '#FFC425')};display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0`)}>
          ${Ico(SLIDERS, 18, 'currentColor', 2.2)}
          ${v.feedFilterN > 0 && html`<span style=${S(`position:absolute;top:-3px;right:-3px;min-width:18px;height:18px;padding:0 4px;box-sizing:border-box;border-radius:999px;background:#FF6B1A;color:#FFFFFF;font-size:10px;font-weight:900;display:flex;align-items:center;justify-content:center;border:2px solid ${FEED_BG()}`)}>${v.feedFilterN}</span>`}
        </button>
      </label>
      ${(v.showVibe || v.vibeBusy) && html`
      <button onClick=${v.runVibe} disabled=${v.vibeBusy} class=${v.vibeBusy ? 'ai-busy' : ''} style=${S('flex:none;align-self:flex-start;max-width:100%;height:36px;padding:0 15px;border-radius:999px;border:0;background:linear-gradient(120deg,#1B3DB8,#7A4FD6);color:#FFFFFF;font-size:13.5px;font-weight:800;cursor:pointer;display:flex;align-items:center;gap:7px;margin-top:-4px')}>
        <span aria-hidden="true">✨</span><span style=${S('white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${v.vibeBusy ? 'Reading Your Spots…' : 'Vibe Search: “' + v.vibeQ + '”'}</span>
      </button>`}
      ${v.vibeMsg && html`<div style=${S(`flex:none;padding:0 4px;font-size:13px;font-weight:700;color:${FD('#D21F27', '#FF8A8F')}`)}>${Lines(v.vibeMsg)}</div>`}
      <div style=${S('flex:none;display:flex;justify-content:space-between;align-items:center;gap:10px;padding:0 4px;margin-top:-4px')}>
        <span style=${S(`min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;${MONO};font-size:10.5px;font-weight:700;letter-spacing:1.1px;color:${v.vibeOn ? FD('#7A4FD6', '#C9B6FF') : '#4A5275'}`)}>${v.feedCount}</span>
        ${v.vibeOn ? link('BACK TO KEYWORDS', v.clearVibe) : v.exCount > 0 && link('SEE ALL', v.showResults)}
      </div>
      <div style=${S('position:relative;flex:1;min-height:0')}>
        ${cards.map((f, i) => FeedCard(f, i, v)).reverse()}
        ${v.deckDone && html`<div style=${S('position:absolute;left:0;right:0;top:50%;transform:translateY(-50%)')}><div style=${S('position:relative;height:250px')}>${endCard('That’s All', v.deckTotal, 'You saw every single one.\nShuffle for a new order, or see them all at once.', [pill('See All', v.showResults), pill('Shuffle Again', v.deckShuffle, true)])}</div></div>`}
        ${v.deckEmpty && html`<div style=${S('position:absolute;left:0;right:0;top:50%;transform:translateY(-50%)')}><div style=${S('position:relative;height:250px')}>${v.exSaved ? endCard('Nothing', 'Matches Yet', 'Nothing fits that, bestie.\nTry fewer filters or go spot something new!', [pill('Clear Filters', v.clearExAll), pill('Add A Spot', v.openAdd, true)]) : endCard('Your Map', 'Is Empty', 'Your map is empty, bestie.\nSave a spot you saw online and it shows up here.', [pill('Add A Spot', v.openAdd, true)])}</div></div>`}
      </div>
      ${v.feedItems.length > 0 && FeedStrip(v)}
    </div>
    ${v.exFiltersOpen && FeedSearch(v, mono)}
  </div>`;
}

// Search & filters for the feed: search your spots, vibe search, price and neighborhoods, and See All.
function FeedSearch(v, mono) {
  return html`
  <div style=${S('position:absolute;inset:0;z-index:6')}>
    <div onClick=${v.closeExFilters} style=${S('position:absolute;inset:0;background:rgba(10,15,46,.45)')}></div>
    <div class="lg noscroll" style=${S(`position:absolute;left:12px;right:12px;top:${T(52)};max-height:calc(100% - ${T(52)} - ${B(110)});overflow-y:auto;${GL};border-radius:30px;padding:14px;display:flex;flex-direction:column;gap:12px`)}>
      <div style=${S('display:flex;align-items:center;justify-content:space-between;padding:2px 4px 0')}>
        <div style=${S('font-size:24px;letter-spacing:-.7px')}><span style=${S('font-weight:900;font-style:italic')}>Filter</span> <span style=${S('font-weight:200')}>Your Spots</span></div>
        <button onClick=${v.closeExFilters} aria-label="Close Filters" style=${S('width:36px;height:36px;flex:none;border-radius:50%;border:0;background:rgba(16,24,63,.08);color:#10183F;font-weight:800;cursor:pointer')}>✕</button>
      </div>
      ${[['WHEN', v.feedWhenChips, null], ['CATEGORY', v.feedCatChips, v.clearCatsLabel && v.clearCats]].map(([t, chips, clr]) => chips.length > 0 && html`
      <div key=${t} style=${S('display:flex;flex-direction:column;gap:7px')}>
        <div style=${S('display:flex;justify-content:space-between')}>${mono(t)}${clr && html`<button onClick=${clr} style=${S(`border:0;background:none;padding:0;cursor:pointer;${MONO};font-size:10.5px;font-weight:700;color:#1B3DB8`)}>CLEAR</button>`}</div>
        <div style=${S('display:flex;flex-wrap:wrap;gap:6px')}>
          ${chips.map(c => html`<button key=${c.key} onClick=${c.onClick} aria-pressed=${c.on} style=${S(`height:36px;padding:0 13px;border-radius:999px;cursor:pointer;font-size:13.5px;font-weight:800;display:flex;align-items:center;gap:7px;border:${c.on ? '0' : '1px solid rgba(16,24,63,.12)'};background:${c.on ? '#10183F' : 'rgba(255,255,255,.6)'};color:${c.on ? '#FFFFFF' : '#10183F'}`)}>
            ${c.col ? html`<span style=${S(`width:9px;height:9px;flex:none;border-radius:50%;background:${c.col}`)}></span>` : ''}${c.label}${c.n != null && html`<span style=${S(`${MONO};font-size:10px;font-weight:700;opacity:.65`)}>${c.n}</span>`}</button>`)}
        </div>
      </div>`)}
      ${v.exShowPrice && html`
      <div style=${S('display:flex;flex-direction:column;gap:7px')}>
        <div style=${S('display:flex;justify-content:space-between')}>${mono('PRICE · RESTAURANTS')}${v.clearPricesLabel && html`<button onClick=${v.clearPrices} style=${S(`border:0;background:none;padding:0;cursor:pointer;${MONO};font-size:10.5px;font-weight:700;color:#1B3DB8`)}>CLEAR</button>`}</div>
        <div style=${S('display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;padding:4px;border-radius:999px;background:rgba(16,24,63,.06)')}>
          ${v.exPriceChips.map((p, i) => html`<button key=${i} onClick=${p.onClick} aria-pressed=${p.on} style=${S(`height:38px;border-radius:999px;border:0;cursor:pointer;font-weight:800;font-size:14px;background:${p.on ? '#10183F' : 'transparent'};color:${p.on ? '#FFC425' : '#10183F'}`)}>${p.label}</button>`)}
        </div>
      </div>`}
      ${v.exBoroughs.length > 0 && html`
      <div style=${S('display:flex;flex-direction:column;gap:7px')}>
        <div style=${S('display:flex;justify-content:space-between')}>${mono('NEIGHBORHOODS')}${v.clearAreasLabel && html`<button onClick=${v.clearAreas} style=${S(`border:0;background:none;padding:0;cursor:pointer;${MONO};font-size:10.5px;font-weight:700;color:#1B3DB8`)}>CLEAR</button>`}</div>
        ${v.exBoroughs.map((b, i) => html`
        <div key=${i} style=${S('display:flex;flex-wrap:wrap;gap:6px;align-items:center')}>
          ${html`<span style=${S(`${MONO};font-size:9.5px;font-weight:700;letter-spacing:1.1px;color:#E8242C;margin-right:2px`)}>${b.name.toUpperCase()}</span>`}
          ${b.areas.map((a, j) => html`<button key=${j} onClick=${a.onClick} aria-pressed=${a.on} style=${S(`height:32px;padding:0 11px;border-radius:999px;cursor:pointer;font-size:12.5px;font-weight:700;opacity:${a.op};border:${a.on ? '0' : '1px solid rgba(16,24,63,.12)'};background:${a.on ? '#1B3DB8' : 'rgba(255,255,255,.6)'};color:${a.on ? '#FFFFFF' : '#10183F'}`)}>${a.name}</button>`)}
        </div>`)}
      </div>`}
      <div style=${S('display:flex;gap:8px;flex:none')}>
        <button onClick=${v.clearExAll} style=${S('flex:1;height:44px;border-radius:999px;border:1.5px solid rgba(16,24,63,.14);background:rgba(255,255,255,.6);color:#10183F;font-weight:800;font-size:13.5px;cursor:pointer')}>Clear All</button>
        <button onClick=${v.exCount ? () => { v.closeExFilters(); v.showResults(); } : null} style=${S('flex:1;height:44px;border-radius:999px;border:1.5px solid rgba(16,24,63,.14);background:rgba(255,255,255,.6);color:#10183F;font-weight:800;font-size:13.5px;cursor:pointer')}>See All As A List</button>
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
  <div data-screen-label="Explore" style=${S(`position:absolute;inset:0;display:${v.exDisplay}`)}>
    ${FeedScreen(v, endCard, pill)}
    <div style=${S(`position:absolute;inset:0;display:${v.exResDisplay};flex-direction:column`)}>
      <div class="lg" style=${S(`flex:none;margin:${T(52)} 16px 0;${GL};border-radius:28px;padding:12px;display:flex;flex-direction:column;gap:10px;z-index:5`)}>
        <div style=${S('display:flex;justify-content:space-between;gap:8px')}>
          <button onClick=${v.backToPick} style=${S('border:0;background:rgba(16,24,63,.07);color:#10183F;font-weight:800;font-size:13px;height:34px;padding:0 14px;border-radius:999px;cursor:pointer')}>← Deck</button>
          <button onClick=${v.addAllToPlan} style=${S('border:0;background:#10183F;color:#FFC425;font-weight:800;font-size:13px;height:34px;padding:0 14px;border-radius:999px;cursor:pointer')}>+ Add All To Plan</button>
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
            <div style=${S('font-size:14px;color:#4A5275')}>Try another area, or save a spot you saw online.</div>
            <button onClick=${v.openAdd} style=${S('height:46px;padding:0 20px;border:0;border-radius:999px;background:#FF6B1A;color:#fff;font-weight:800;font-size:15px;cursor:pointer')}>Add A Spot</button>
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
    ${walk ? html`<span aria-hidden="true" style=${S('font-size:13px')}>🚶</span>` : html`<span style=${S('display:flex;gap:3px')}>${bullets.map(Bul)}</span>`}${mono(txt + (open ? ' · MAPS ↗' : ''), '#1B3DB8', 'font-size:9.5px')}</button>`;
  const card = (key, body, extra) => html`<div key=${key} class="lg" style=${S(`${GL};flex:none;width:252px;scroll-snap-align:center;border-radius:26px;padding:12px;box-sizing:border-box;display:flex;flex-direction:column;gap:9px;${extra || ''}`)}>${body}</div>`;
  return html`
  <div data-screen-label="Plan" style=${S(`position:absolute;inset:0;display:${v.planDisplay}`)}>
    <div ref=${v.planMapRef} style=${S('position:absolute;inset:0')}></div>
    <div style=${S(`position:absolute;top:${T(54)};left:14px;right:14px;z-index:600;display:flex;flex-direction:column;gap:8px`)}>
      <div class="lg" style=${S(`${GL};min-height:56px;border-radius:999px;display:flex;align-items:center;gap:10px;padding:0 8px 0 20px`)}>
        ${v.planHas ? html`<span style=${S('display:flex;align-items:baseline;white-space:nowrap')}>${v.planHr > 0 && html`<span style=${S('font-size:26px;font-weight:200;letter-spacing:-1px')}>${v.planHr}</span><span style=${S('font-size:13px;font-weight:300;margin:0 5px 0 2px')}>hr</span>`}<span style=${S('font-size:26px;font-weight:200;letter-spacing:-1px')}>${v.planMin}</span><span style=${S('font-size:13px;font-weight:300;margin-left:2px')}>min</span></span>
          <span aria-hidden="true" style=${S('width:1px;height:26px;background:rgba(16,24,63,.15);flex:none')}></span>
          <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:3px')}>${mono(`${v.planStopsN} ${v.planStopsN === 1 ? 'STOP' : 'STOPS'} · ${v.planRide > 0 ? v.planRide + ' RIDE' : 'ALL WALK'}`, '#10183F', 'font-size:10px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}${mono(`${v.planEndLabel === 'Back Home' ? 'HOME' : 'DONE'} ${v.endClock}`, '#4A5275', 'font-size:9.5px;white-space:nowrap')}</span>`
        : html`<span style=${S('flex:1;font-size:21px;font-weight:900;font-style:italic;letter-spacing:-.5px;white-space:nowrap')}>Plan <span style=${S('font-weight:200;font-style:normal')}>A Day</span></span>`}
        <button onClick=${v.togglePlanStart} aria-expanded=${v.planStartOpen} aria-label=${'Start From: ' + startLbl} style=${S('flex:none;height:40px;max-width:130px;padding:0 12px 0 14px;border-radius:999px;border:0;background:#10183F;color:#FFC425;font-size:12.5px;font-weight:800;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:flex;align-items:center;gap:4px')}>${startLbl.replace(/ \(Set It\)$/, '')}${Ico('M6 9l6 6 6-6', 13, 'currentColor', 2.8)}</button>
      </div>
      ${v.planStartOpen && html`<div class="lg" style=${S(`${GL};border-radius:24px;padding:12px;display:flex;flex-direction:column;gap:10px`)}>
        ${mono('START FROM')}
        <div style=${S('display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;padding:4px;border-radius:999px;background:rgba(255,255,255,.4);border:1px solid rgba(255,255,255,.7)')}>
          ${v.planStartChips.map((c, i) => html`<button key=${i} onClick=${c.onClick} aria-pressed=${c.bg !== '#fff'} style=${S(`height:34px;padding:0 6px;border-radius:999px;border:0;background:${c.bg !== '#fff' ? '#10183F' : 'transparent'};color:${c.bg !== '#fff' ? '#FFC425' : '#10183F'};font-weight:800;font-size:12px;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis`)}>${c.label}</button>`)}
        </div>
        ${v.planStartMsg && html`<div style=${S('font-size:12px;font-weight:700;color:#E8242C;padding:0 4px')}>${v.planStartMsgText}</div>`}
        ${v.planHas && html`<label style=${S('display:flex;align-items:center;gap:10px;min-height:40px;padding:0 4px')}>
          <span style=${S('flex:1;font-size:14px;font-weight:800')}>Leave At</span>
          <span style=${S('position:relative')}><span style=${S(`height:32px;padding:0 12px;border-radius:999px;background:#10183F;color:#FFC425;${MONO};font-size:11px;font-weight:700;display:flex;align-items:center`)}>${v.leaveClock}</span><input type="time" value=${v.planLeave} onChange=${v.onPlanLeave} aria-label="Leave At" style=${S('position:absolute;inset:0;opacity:0;width:100%;height:100%;cursor:pointer')}/></span>
        </label>`}
      </div>`}
    </div>
    <div style=${S(`position:absolute;left:0;right:0;bottom:${B(v.planHas ? 172 : 104)};z-index:650;display:flex;flex-direction:column;gap:10px`)}>
      <div style=${S('display:flex;justify-content:space-between;align-items:center;padding:0 16px;gap:8px')}>
        <div class="lg" style=${S(`${GL};height:38px;padding:0 14px;border-radius:999px;display:flex;align-items:center`)}><span style=${S('font-size:17px;font-weight:900;font-style:italic;letter-spacing:-.4px;white-space:nowrap')}>Plan <span style=${S('font-weight:200;font-style:normal')}>A Day</span></span></div>
        <div style=${S('display:flex;gap:8px;align-items:center')}>
          ${v.planHas && v.planStopsN > 1 && html`<button onClick=${v.autoOrder} class="lg" style=${S(`${GL};height:38px;padding:0 14px;border-radius:999px;color:#1B3DB8;font-size:12.5px;font-weight:800;cursor:pointer;white-space:nowrap`)}>Auto-Order</button>`}
          <button onClick=${v.openPicker} aria-label="Add Spots" style=${S('width:38px;height:38px;border-radius:50%;border:1px solid rgba(255,255,255,.7);background:linear-gradient(150deg,rgba(255,220,120,.95),rgba(255,196,37,.85));color:#10183F;display:flex;align-items:center;justify-content:center;cursor:pointer;box-shadow:inset 0 2px 1px rgba(255,255,255,.85),0 6px 14px rgba(255,170,0,.3)')}>${Ico('M12 5v14M5 12h14', 18, 'currentColor', 2.6)}</button>
        </div>
      </div>
      <div class="noscroll" style=${S('display:flex;gap:10px;overflow-x:auto;scroll-snap-type:x mandatory;padding:4px 16px 12px;scroll-padding:0 16px')}>
        ${v.planEmpty ? card('empty', html`
          <div style=${S('font-weight:900;font-style:italic;font-size:21px')}>No Stops <span style=${S('font-weight:200;font-style:normal')}>Yet</span></div>
          <div style=${S('font-size:13px;color:#4A5275;line-height:1.4')}>Tap + to add spots, or “+ Plan” on any place.</div>
          <button onClick=${v.openPicker} style=${S('align-self:flex-start;height:40px;padding:0 16px;border-radius:999px;border:0;background:#10183F;color:#fff;font-weight:800;font-size:13.5px;cursor:pointer')}>+ Add Spots</button>`, 'width:calc(100% - 0px)') : html`
        ${v.planRows.map((p, i) => card(p.id, html`
          ${p.hasLeg && legLine(p.legBullets, p.legWalk, p.legText.replace(/^(Subway|Walk|Drive) · ~/, '').replace(/ · .*$/, '').toUpperCase() + (p.legWalk ? ' WALK' : ''), p.legOpen)}
          <button onClick=${p.onClick} style=${S('border:0;background:none;padding:0;display:flex;align-items:center;gap:10px;text-align:left;color:#10183F;cursor:pointer;min-width:0')}>
            <span style=${S('position:relative;flex:none')}><span style=${S(`position:relative;overflow:hidden;width:46px;height:46px;border-radius:14px;background:${p.catBg};color:${p.catFg};display:flex;align-items:center;justify-content:center;box-shadow:inset 0 2px 1px rgba(255,255,255,.35)`)}>${CatIcon(p.catEmoji, 20, p.catFg)}${Photo(p.img)}</span><span style=${S(`position:absolute;top:-5px;left:-5px;width:21px;height:21px;border-radius:50%;background:#10183F;color:#FFC425;border:2px solid #FFFFFF;${MONO};font-size:10px;font-weight:700;display:flex;align-items:center;justify-content:center`)}>${p.num}</span></span>
            <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:3px')}>${mono(p.time, i === 0 ? inkOf('#FF6B1A') : '#4A5275', 'font-size:10px')}<span style=${S('font-size:16px;font-weight:900;line-height:1.15;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${p.name}</span></span>
          </button>
          <div style=${S('display:flex;align-items:center;gap:6px;min-width:0')}>
            ${mono(p.area.toUpperCase(), '#4A5275', 'font-size:9.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;flex:1')}
            <button onClick=${p.cycleStay} aria-label=${'Stay ' + p.stayLbl.toLowerCase() + ', tap to change'} style=${S(`flex:none;height:26px;padding:0 9px;border-radius:999px;border:0;background:rgba(255,196,37,.55);color:#10183F;${MONO};font-size:9.5px;font-weight:700;cursor:pointer`)}>${p.stayLbl}</button>
          </div>
          <div style=${S('display:flex;gap:6px;align-items:center')}>
            ${small('Move Earlier', p.up, 'M15 6l-6 6 6 6', p.upOp)}${small('Move Later', p.down, 'M9 6l6 6-6 6', p.downOp)}
            <span style=${S('flex:1')}></span>
            ${small('Remove ' + p.name, p.remove, 'M6 6l12 12M18 6L6 18', 1, 'background:#FFE2DF;color:#E8242C')}
          </div>`))}
        ${card('end', html`
          ${v.planBack && legLine(v.planBack.bullets, v.planBack.walk, v.planBack.min.toUpperCase() + (v.planBack.walk ? ' WALK' : ''), null)}
          ${mono(v.endClock, '#4A5275', 'font-size:10px')}
          <div style=${S('font-size:16px;font-weight:900')}>${v.planEndLabel}</div>
          ${mono('TIMES ARE ESTIMATES · TAP A LEG FOR LIVE TIMES', '#6A7090', 'font-size:9px;letter-spacing:.4px;line-height:1.5')}
          <button onClick=${v.clearPlan} style=${S('align-self:flex-start;height:32px;padding:0 14px;border-radius:999px;border:0;background:#FFE2DF;color:#E8242C;font-weight:800;font-size:12.5px;cursor:pointer')}>Clear Plan</button>`, 'width:180px;justify-content:center')}`}
      </div>
    </div>
    ${v.planHas && html`
    <div style=${S(`position:absolute;left:14px;right:14px;bottom:${B(104)};z-index:700;display:flex`)}>
      <button onClick=${v.startRoute} disabled=${v.planStopsN < 2 && v.planFromFirst} style=${S(`flex:1;height:58px;border-radius:999px;${RT_DARK};color:#fff;display:flex;align-items:center;justify-content:space-between;padding:0 6px 0 22px;font-size:15px;font-weight:900;font-style:italic;cursor:pointer;opacity:${v.planStopsN < 2 && v.planFromFirst ? .5 : 1}`)}>Start Route In Google Maps
        <span style=${S('width:46px;height:46px;border-radius:50%;background:linear-gradient(160deg,#FF8A45,#FF6B1A);display:flex;align-items:center;justify-content:center;box-shadow:inset 0 1.5px 0 rgba(255,255,255,.5),0 4px 10px rgba(255,107,26,.3)')}>${Ico('M5 12h14M13 6l6 6-6 6', 18, '#fff', 2.6)}</span></button>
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
  if (!el) return; el._close = onClose; if (el._dd) return; el._dd = 1;
  let y0 = null, dy = 0, t0 = 0, on = false, just = 0;
  const start = y => { if (el.scrollTop > 0) return; y0 = y; dy = 0; t0 = Date.now(); on = false; };
  const move = (y, e) => {
    if (y0 == null) return; const d = y - y0;
    if (!on) { if (d > 8 && el.scrollTop <= 0) { on = true; el.style.transition = 'none'; } else if (d < -6) { y0 = null; return; } else return; }
    dy = Math.max(0, d); if (e && e.cancelable) e.preventDefault();
    el.style.transform = `translateY(${dy}px)`; el.style.opacity = String(Math.max(.55, 1 - dy / 700));
  };
  const end = () => {
    if (y0 == null) return; y0 = null; if (!on) return; on = false; just = Date.now();
    const fast = dy / Math.max(1, Date.now() - t0) > .55 && dy > 40;
    el.style.transition = 'transform .22s cubic-bezier(.2,.8,.2,1), opacity .22s';
    if (dy > 110 || fast) { el.style.transform = 'translateY(105%)'; el.style.opacity = '0'; setTimeout(() => { el.style.transition = 'none'; el.style.transform = ''; el.style.opacity = ''; el._close && el._close(); }, 200); }
    else { el.style.transform = ''; el.style.opacity = ''; }
  };
  el.addEventListener('touchstart', e => start(e.touches[0].clientY), { passive: true });
  el.addEventListener('touchmove', e => move(e.touches[0].clientY, e), { passive: false });
  el.addEventListener('touchend', end); el.addEventListener('touchcancel', end);
  // Mouse (desktop testing): drag from anywhere on the sheet.
  el.addEventListener('mousedown', e => { if (e.button) return; start(e.clientY);
    const mm = ev => move(ev.clientY, ev), mu = () => { end(); window.removeEventListener('mousemove', mm); window.removeEventListener('mouseup', mu); };
    window.addEventListener('mousemove', mm); window.addEventListener('mouseup', mu); });
  // A drag isn't a tap on whatever it started over.
  el.addEventListener('click', e => { if (Date.now() - just < 350) { e.stopPropagation(); e.preventDefault(); } }, true);
};

function PlaceCard(v) {
  // V5 mockup: a big frosted sheet with a two-weight name, a glass row of quick numbers, round glass action
  // bubbles and a Get There pill with an orange arrow button.
  const sel = v.sel, onMap = v.onMapTab;
  const words = String(sel.name || '').trim().split(/\s+/), split = words.length > 1 && sel.name.length > 8;
  const lab = t => html`<span style=${S('font-size:11px;font-weight:700;color:#4A5275;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${t}</span>`;
  const big = (n, unit) => html`<span style=${S('font-size:30px;font-weight:200;letter-spacing:-1.4px;line-height:1;white-space:nowrap')}>${n}${unit && html`<span style=${S('font-size:12px;font-weight:800;letter-spacing:0;margin-left:4px')}>${unit}</span>`}</span>`;
  const cell = 'min-width:0;display:flex;flex-direction:column;gap:5px;padding:0 12px';
  const bubble = (go, label, d, col, on) => html`
    <button onClick=${go} aria-label=${label} aria-pressed=${on ? 'true' : null} style=${S('flex:1;min-width:0;border:0;background:none;padding:0;display:flex;flex-direction:column;align-items:center;gap:5px;cursor:pointer;color:#10183F')}>
      <span style=${S(`width:54px;height:54px;border-radius:50%;border:0;${on ? `background:${on.bg};color:${on.fg};box-shadow:0 4px 10px rgba(16,24,63,.18)` : `background:${tintOf(col)};color:${inkOf(col)}`};display:flex;align-items:center;justify-content:center`)}>${Ico(d, 21, 'currentColor', 2.4)}</span>
      <span style=${S('max-width:100%;font-size:11px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${label}</span>
    </button>`;
  const inPlan = sel.planBg !== '#fff', visited = sel.visBg !== '#fff';
  return html`
  ${onMap && html`<button class="lg" onClick=${v.closeSel} aria-label="Back To Map" style=${S(`position:absolute;top:${T(56)};left:16px;z-index:900;width:46px;height:46px;border-radius:50%;${GL};color:#10183F;display:flex;align-items:center;justify-content:center;cursor:pointer`)}>${Ico(BACK, 20, 'currentColor', 2.4)}</button>`}
  ${onMap && html`<button class="lg" onClick=${v.editSel} aria-label="Edit Spot" style=${S(`position:absolute;top:${T(56)};right:16px;z-index:900;width:46px;height:46px;border-radius:50%;${GL};color:#10183F;display:flex;align-items:center;justify-content:center;cursor:pointer`)}>${Ico('M4 20h4L19 9l-4-4L4 16z', 18, 'currentColor', 2.2)}</button>`}
  <section ref=${dragDown(v.closeSel)} aria-label=${sel.name} class="noscroll" style=${S(`position:absolute;left:0;right:0;bottom:${onMap ? '0px' : B(96)};z-index:900;${GL2};border-radius:${onMap ? '42px 42px 0 0' : '40px'};${onMap ? 'border-bottom:0;' : 'margin:0 8px;'}padding:12px 20px ${onMap ? B(24) : '20px'};display:flex;flex-direction:column;gap:15px;max-height:calc(100% - var(--st) - ${onMap ? 70 : 150}px);overflow-y:auto`)}>
    ${Grab()}
    ${sel.img && html`
    <div style=${S(`position:relative;flex:none;height:170px;border-radius:26px;overflow:hidden;background:${sel.catBg};box-shadow:0 10px 26px rgba(16,24,63,.16)`)}>
      <span aria-hidden="true" style=${S('position:absolute;inset:0;display:flex;align-items:center;justify-content:center;opacity:.5')}>${CatIcon(sel.catEmoji, 44, sel.catFg)}</span>
      ${Photo(sel.img, sel.name)}
      <div style=${S('position:absolute;left:10px;right:10px;bottom:10px;display:flex;align-items:center;gap:6px')}>
        ${!sel.ownPhoto && html`<span style=${S('font-size:10.5px;font-weight:700;color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.5)')}>Photo From Google Maps</span>`}
        <span style=${S('flex:1')}></span>
        <label class=${sel.photoBusy ? 'ai-busy lg' : 'lg'} style=${S(`position:relative;display:inline-flex;align-items:center;height:32px;padding:0 12px;border-radius:999px;${GL};color:#10183F;font-size:12px;font-weight:800;cursor:pointer`)}>${sel.photoBusy ? 'Saving…' : sel.ownPhoto ? 'Change Photo' : 'Use My Photo'}<input type="file" accept="image/*" onChange=${sel.onPhoto} disabled=${sel.photoBusy} style=${S('position:absolute;width:1px;height:1px;opacity:0;pointer-events:none')}/></label>
        ${sel.ownPhoto && !sel.photoBusy && html`<button class="lg" onClick=${sel.removePhoto} aria-label="Remove Photo" style=${S(`width:32px;height:32px;border-radius:50%;${GL};color:#E8242C;font-weight:800;font-size:13px;cursor:pointer`)}>✕</button>`}
      </div>
    </div>`}
    <div style=${S('display:flex;flex-direction:column;gap:10px')}>
      <div style=${S('display:flex;align-items:center;gap:8px;min-width:0')}>
        <span style=${S(`flex:none;display:inline-flex;align-items:center;height:26px;padding:0 11px;border-radius:999px;background:${sel.catBg};color:${sel.catFg};font-size:12px;font-weight:800`)}>${sel.catName}</span>
        <span style=${S('flex:1;min-width:0;font-size:12px;font-weight:700;color:#4A5275;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${sel.area}${sel.srcBadge ? ' · ' + sel.srcBadge : ''}</span>
        ${!onMap && html`<button onClick=${v.closeSel} aria-label="Close" style=${S('flex:none;width:32px;height:32px;border-radius:50%;border:1px solid rgba(255,255,255,.95);background:rgba(255,255,255,.6);color:#10183F;font-weight:800;font-size:14px;cursor:pointer')}>✕</button>`}
      </div>
      <h1 style=${S('margin:0;font-size:48px;line-height:.9;font-weight:900;font-style:italic;font-stretch:100%;letter-spacing:-2px;text-wrap:balance;overflow-wrap:anywhere')}>${split ? html`${words.slice(0, -1).join(' ')}<br/><span style=${S('font-weight:200;font-style:normal;letter-spacing:-1.6px')}>${words[words.length - 1]}</span>` : sel.name}</h1>
      ${sel.hours && html`<div style=${S(`display:flex;align-items:center;gap:7px;font-size:13.5px;font-weight:800;color:${sel.hoursCol}`)}><span style=${S(`width:8px;height:8px;border-radius:50%;background:${sel.hoursCol};box-shadow:0 0 0 3px ${sel.hoursCol}33`)}></span>${sel.hours}</div>`}
      ${sel.friend && html`<div style=${S('display:flex;align-items:center;gap:8px;font-size:13px;font-weight:700;color:#4A5275')}>
        <span style=${S('display:inline-flex;align-items:center;gap:5px;height:26px;padding:0 10px;border-radius:999px;background:#10183F;color:#FFC425;font-size:13px;font-weight:900')}>★ ${sel.friend.score}</span>
        <span style=${S('min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}><b style=${S('font-weight:800;color:#10183F')}>Friend Score</b> · ${sel.friend.who}</span>
      </div>`}
      ${sel.ev && html`<div style=${S(`align-self:flex-start;max-width:100%;display:flex;align-items:center;gap:9px;padding:7px 12px 7px 9px;border-radius:16px;background:${sel.ev.over ? 'rgba(16,24,63,.07)' : tintOf('#FF6B1A')};color:#10183F`)}>
        <span aria-hidden="true" style=${S('font-size:20px;line-height:1')}>📅</span>
        <span style=${S('min-width:0;display:flex;flex-direction:column;gap:1px')}>
          <span style=${S('font-size:14px;font-weight:900;font-style:italic;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${sel.ev.name}</span>
          <span style=${S(`${MONO};font-size:10px;font-weight:700;letter-spacing:.6px;color:${sel.ev.over ? '#4A5275' : inkOf('#FF6B1A')};white-space:nowrap;overflow:hidden;text-overflow:ellipsis`)}>${(sel.ev.when + ' · ' + sel.ev.rel).toUpperCase()}</span>
        </span>
      </div>`}
    </div>
    <div class="lg" style=${S(`${GL};border-radius:26px;padding:14px 4px;display:grid;grid-template-columns:repeat(3,minmax(0,1fr))`)}>
      ${sel.homeMin ? html`<div style=${S(cell)}>${big(sel.homeMin > 99 ? Math.round(sel.homeMin / 6) / 10 : sel.homeMin, sel.homeMin > 99 ? 'hr' : 'min')}${lab('From Home')}</div>`
        : html`<button onClick=${v.openRoute} style=${S(`${cell};border:0;background:none;text-align:left;cursor:pointer;color:#10183F;font-family:inherit`)}><span style=${S('font-size:15px;font-weight:900;font-style:italic;line-height:1.05')}>Set<br/>Home</span>${lab('Travel Times')}</button>`}
      <div style=${S(`${cell};border-left:1px solid rgba(16,24,63,.1)`)}>${big(sel.hasPrice ? sel.price : '—')}${lab('Price')}</div>
      <div style=${S(`${cell};border-left:1px solid rgba(16,24,63,.1)`)}>
        ${sel.hasStation ? html`<span style=${S('display:flex;align-items:center;gap:5px;min-width:0')}><span style=${S('display:flex;gap:2px;flex:none')}>${sel.stRoutes.slice(0, 2).map(Bul)}</span><span style=${S('font-size:19px;font-weight:200;white-space:nowrap')}>${String(sel.stWalk || '').replace(/[^0-9]/g, '') || '—'}<span style=${S('font-size:11px;font-weight:800;margin-left:3px')}>min</span></span></span>${lab(sel.stName)}` : html`${big('—')}${lab('No Station Near')}`}
      </div>
    </div>
    ${sel.hasNote && Note(sel.note, 'padding:2px 2px 0;font-size:14px;line-height:1.45;font-weight:500;color:#3C4466')}
    ${sel.hasOrder ? html`
    <div style=${S('display:flex;flex-direction:column;gap:8px;padding:0 2px')}>
      <span style=${S(`${MONO};font-size:10px;font-weight:700;letter-spacing:1.2px;color:#4A5275`)}>WHAT TO ${sel.orderWord.toUpperCase()}</span>
      <div style=${S('display:flex;flex-wrap:wrap;gap:6px')}>
        ${sel.order.map((d, i) => html`<span key=${i} style=${S('display:inline-flex;align-items:center;gap:6px;min-height:32px;padding:5px 13px;border-radius:999px;background:rgba(255,196,37,.3);border:1px solid rgba(229,64,43,.18);color:#10183F;font-size:13.5px;font-weight:800;line-height:1.2')}>${i === 0 ? html`<span aria-hidden="true">⭐</span>` : ''}${d}</span>`)}
      </div>
    </div>` : !sel.orderNone && html`
    <button onClick=${v.findOrderSel} disabled=${sel.orderBusy} class=${sel.orderBusy ? 'lg ai-busy' : 'lg'} style=${S(`${GL};align-self:flex-start;height:38px;padding:0 15px 0 12px;border-radius:999px;display:inline-flex;align-items:center;gap:7px;color:#7A4FD6;font-family:inherit;font-size:13.5px;font-weight:800;cursor:pointer`)}>
      <span aria-hidden="true">✨</span>${sel.orderBusy ? 'Looking…' : 'Find What To ' + sel.orderWord}
    </button>`}
    <div style=${S('display:flex;gap:4px')}>
      ${sel.hasUrl && bubble(v.openSource, String(sel.openLabel || 'Open').replace(/^Open\s+/, ''), ARROW_NE, sel.srcBg && sel.srcBg !== '#fff' ? sel.srcBg : '#10183F')}
      ${bubble(v.togglePlanSel, inPlan ? 'In Plan' : 'Plan', 'M12 5v14M5 12h14', '#FF6B1A', inPlan && { bg: sel.planBg, fg: sel.planFg })}
      ${bubble(v.toggleVisited, 'Visited', 'M5 12l5 5 9-10', '#1F9D6B', visited && { bg: sel.visBg, fg: sel.visFg })}
      ${bubble(v.addToListSel, 'To List', 'M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01', '#7A4FD6')}
      ${!sel.img && html`
      <label style=${S('position:relative;flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;gap:5px;cursor:pointer;color:#10183F')}>
        <span class=${sel.photoBusy ? 'ai-busy' : ''} style=${S(`width:54px;height:54px;border-radius:50%;border:0;background:${tintOf('#F45FA0')};color:${inkOf('#F45FA0')};display:flex;align-items:center;justify-content:center`)}>${Ico('M4 8h3l2-3h6l2 3h3v11H4z M12 17a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z', 21, 'currentColor', 2.2)}</span>
        <span style=${S('font-size:11px;font-weight:800;white-space:nowrap')}>${sel.photoBusy ? 'Saving…' : 'Photo'}</span>
        <input type="file" accept="image/*" aria-label="Add A Photo Of This Spot" onChange=${sel.onPhoto} disabled=${sel.photoBusy} style=${S('position:absolute;width:1px;height:1px;opacity:0;pointer-events:none')}/>
      </label>`}
      ${!onMap && bubble(v.editSel, 'Edit', 'M4 20h4L19 9l-4-4L4 16z', '#1B3DB8')}
    </div>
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
    <div style=${S('display:flex;align-items:center')}>
      <button class="lg" onClick=${v.openRoute} style=${S('flex:1;height:58px;border-radius:999px;border:0;background:#10183F;color:#ffffff;display:flex;align-items:center;padding-left:24px;font-size:16px;font-weight:800;cursor:pointer;box-shadow:inset 0 1.5px 0 rgba(255,255,255,.25),0 12px 26px rgba(16,24,63,.25)')}>Get There</button>
      <button onClick=${v.openRoute} aria-label="Get There" style=${S('margin-left:8px;width:58px;height:58px;flex:none;border-radius:50%;border:0;background:#FF6B1A;color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer;box-shadow:0 4px 10px rgba(255,107,26,.3)')}>${Ico('M5 12h14M13 6l6 6-6 6', 20, 'currentColor', 2.4)}</button>
    </div>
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
          <span style=${S(`${MONO};font-size:9.5px;font-weight:700;letter-spacing:1.1px;color:#FF6B1A`)}>PSST · ${n.min} MIN AWAY</span>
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

// Reviews on the place card: everyone who saved this place can read them (supabase/reviews.sql).
const STAR = 'M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z';
const Stars = (n, px, gap) => html`<span aria-label=${n + ' Out Of 5 Stars'} role="img" style=${S(`display:inline-flex;gap:${gap || 1}px`)}>${[1, 2, 3, 4, 5].map(k => html`<svg key=${k} width=${px} height=${px} viewBox="0 0 24 24" aria-hidden="true"><path d=${STAR} fill=${k <= n ? '#FFC425' : 'none'} stroke=${k <= n ? '#F5AE10' : icoCol('#A3A9C6')} stroke-width="1.8" stroke-linejoin="round"></path></svg>`)}</span>`;
function Reviews(sel) {
  return html`
    <div style=${S('display:flex;flex-direction:column;gap:10px;padding-top:4px;border-top:1px solid rgba(16,24,63,.1)')}>
      <div style=${S('display:flex;align-items:center;gap:10px;padding-top:10px')}>
        <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:3px')}>
          <span style=${S('font-size:22px;letter-spacing:-.6px;font-weight:900;font-style:italic')}>Reviews</span>
          ${sel.revLoading ? html`<span style=${S('font-size:12px;font-weight:600;color:#4A5275')}>Loading…</span>` : sel.revN ? html`<span style=${S('display:flex;align-items:center;gap:6px;font-size:12.5px;font-weight:700;color:#4A5275')}>${Stars(sel.revStars, 14)}<b style=${S('color:#10183F')}>${sel.revAvg}</b> · ${sel.revN} ${sel.revN === 1 ? 'Review' : 'Reviews'}</span>` : html`<span style=${S('font-size:12.5px;font-weight:600;color:#4A5275')}>No reviews yet — be the first.</span>`}
        </span>
        ${!sel.revLoading && html`<button onClick=${sel.onWriteReview} style=${S(`flex:none;height:36px;padding:0 13px;border-radius:999px;border:0;background:${sel.revMine ? tintOf('#1B3DB8') : '#10183F'};color:${sel.revMine ? inkOf('#1B3DB8') : '#FFFFFF'};font-family:inherit;font-size:12px;font-weight:800;cursor:pointer;display:flex;align-items:center;gap:6px`)}>${Ico(sel.revMine ? 'M4 20h4L19 9l-4-4L4 16z' : 'M12 5v14M5 12h14', 15, 'currentColor', 2.6)}${sel.revLabel}</button>`}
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
        ${r.photo && html`<img src=${r.photo} alt=${'Photo From ' + r.name} loading="lazy" style=${S('width:100%;max-height:240px;object-fit:cover;border-radius:14px;display:block')}/>`}
      </article>`)}
    </div>`;
}
function ReviewSheet(v) {
  const r = v.reviewSheet, img = r.preview || r.photo;
  return html`
  <div onClick=${r.close} style=${S('position:absolute;inset:0;z-index:1100;background:rgba(16,24,63,.32);display:flex;flex-direction:column;justify-content:flex-end')}>
    <div role="dialog" aria-modal="true" aria-label=${'Review ' + r.name} class="lg noscroll" onClick=${e => e.stopPropagation()} style=${S(`${GL2};border-bottom:0;border-radius:34px 34px 0 0;padding:18px 18px ${B(26)};display:flex;flex-direction:column;gap:14px;max-height:calc(100% - var(--st) - 40px);overflow-y:auto`)}>
      <div style=${S('display:flex;align-items:center;justify-content:space-between;gap:10px')}>
        <span style=${S('min-width:0;display:flex;flex-direction:column;gap:2px')}><span style=${S(`${MONO};font-size:10px;font-weight:700;letter-spacing:1px;color:#4A5275`)}>${r.mine ? 'EDIT YOUR REVIEW' : 'YOUR REVIEW'}</span><span style=${S('font-size:24px;font-weight:900;font-style:italic;letter-spacing:-.6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${r.name}</span></span>
        <button onClick=${r.close} style=${S('flex:none;height:38px;padding:0 16px;border-radius:999px;border:0;background:rgba(16,24,63,.07);color:#10183F;font-family:inherit;font-weight:800;font-size:14px;cursor:pointer')}>Cancel</button>
      </div>
      <div role="radiogroup" aria-label="Your Rating" style=${S('display:flex;justify-content:center;gap:6px')}>
        ${[1, 2, 3, 4, 5].map(k => html`<button key=${k} role="radio" aria-checked=${r.stars === k} aria-label=${k + (k === 1 ? ' Star' : ' Stars')} onClick=${() => r.setStars(k)} style=${S('width:52px;height:52px;border:0;background:none;padding:0;cursor:pointer;display:flex;align-items:center;justify-content:center')}><svg width="42" height="42" viewBox="0 0 24 24" aria-hidden="true"><path d=${STAR} fill=${k <= r.stars ? '#FFC425' : 'none'} stroke=${k <= r.stars ? '#F5AE10' : icoCol('#A3A9C6')} stroke-width="1.6" stroke-linejoin="round"></path></svg></button>`)}
      </div>
      <label for="rev-body" style=${S('position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)')}>Your Comment</label>
      <textarea id="rev-body" value=${r.body} onInput=${r.onBody} rows="4" maxlength="1000" placeholder="What did you order? Was it worth the line? Tips for the next person…" style=${S('border-radius:18px;border:1.5px solid rgba(16,24,63,.14);background:#FFFFFF;padding:12px 14px;font-family:inherit;font-size:15px;line-height:1.45;color:#10183F;resize:none;outline:none')}></textarea>
      ${img ? html`<div style=${S('position:relative;border-radius:18px;overflow:hidden')}><img src=${img} alt="Your Photo" style=${S('width:100%;max-height:220px;object-fit:cover;display:block')}/><button onClick=${r.removePhoto} aria-label="Remove Photo" style=${S('position:absolute;top:8px;right:8px;width:34px;height:34px;border-radius:50%;border:0;background:rgba(16,24,63,.6);color:#FFFFFF;font-weight:800;cursor:pointer')}>✕</button></div>`
        : html`<label style=${S(`position:relative;height:52px;border-radius:18px;border:1.5px dashed rgba(16,24,63,.25);display:flex;align-items:center;justify-content:center;gap:8px;font-size:14px;font-weight:800;color:${inkOf('#F45FA0')};cursor:pointer`)}>${Ico('M4 8h3l2-3h6l2 3h3v11H4z M12 16.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z', 18, 'currentColor', 2.2)}Add A Photo<input type="file" accept="image/*" onChange=${r.onPhoto} style=${S('position:absolute;width:1px;height:1px;opacity:0;pointer-events:none')}/></label>`}
      ${r.msg && html`<div role="status" style=${S('font-size:13px;font-weight:700;color:#E8242C')}>${r.msg}</div>`}
      <button onClick=${r.save} disabled=${r.busy} class=${r.busy ? 'ai-busy' : ''} style=${S('height:54px;border-radius:999px;border:0;background:#FF6B1A;color:#FFFFFF;font-family:inherit;font-size:16px;font-weight:900;font-style:italic;cursor:pointer;box-shadow:0 4px 10px rgba(255,107,26,.3)')}>${r.busy ? 'Posting…' : r.mine ? 'Update Review' : 'Post Review'}</button>
      <span style=${S('font-size:11.5px;line-height:1.4;color:#4A5275;text-align:center')}>Other Spotted In users who saved this place can read your review and see your first name. Keep it kind: no hate, harassment or spam.<br/>Reported reviews are hidden, and anything that breaks the <a href=${v.termsUrl} target="_blank" rel="noopener" style=${S('color:#1B3DB8;font-weight:800')}>Terms of Use</a> is removed within 24 hours.</span>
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
    sh.style.transition = 'transform .24s cubic-bezier(.2,.8,.2,1)'; sh.style.transform = '';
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
        <button onClick=${e => { e.stopPropagation(); v.closeRoute(); }} aria-label="Close" style=${S('flex:none;width:38px;height:38px;border-radius:50%;border:0;background:#fff;color:#10183F;font-weight:800;font-size:15px;cursor:pointer')}>✕</button>
      </div>
    </div>
  </div>`;
  return html`
  <div class="lg" data-sheet="" data-screen-label="Get There" style=${S(`position:absolute;left:0;right:0;bottom:0;z-index:980;max-height:60%;${GL2};border-bottom:0;border-radius:34px 34px 0 0;display:flex;flex-direction:column;padding-top:10px`)}>
    <div ref=${dragHandle(v.routeCollapse, null)} style=${S('flex:none;display:flex;flex-direction:column;touch-action:none')}>${Grab()}<div style=${S('height:6px')}></div></div>
    <div ref=${dragHandle(v.routeCollapse, null)} style=${S('flex:none;padding:4px 18px 10px;display:flex;flex-direction:column;gap:10px')}>
      <div style=${S('display:flex;align-items:center;justify-content:space-between;gap:10px')}>
        <div style=${S('min-width:0')}><div style=${S('font-weight:900;font-stretch:100%;font-style:italic;font-size:24px;color:#1B3DB8;line-height:1')}>Get There</div><div style=${S('font-size:13px;font-weight:700;margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>To ${v.routeDest}</div></div>
        <button onClick=${v.closeRoute} aria-label="Close" style=${S('flex:none;width:34px;height:34px;border-radius:50%;border:0;background:#fff;color:#10183F;font-weight:800;font-size:15px;cursor:pointer')}>✕</button>
      </div>
      <div style=${S('display:flex;gap:6px;flex-wrap:wrap')}>
        ${v.originChips.map((c, i) => html`
        <button key=${i} onClick=${c.onClick} style=${S(`height:34px;padding:0 12px;border-radius:999px;border:2px solid ${c.border};background:${c.bg};color:${c.fg};font-weight:700;font-size:12.5px;cursor:pointer`)}>${c.label}</button>`)}
      </div>
      ${v.originIsSpot && html`
      <select id="route-spot" value=${v.routeSpotVal} onChange=${v.onRouteSpot} style=${S('height:42px;border-radius:12px;border:1.5px solid rgba(16,24,63,.14);background:#fff;padding:0 10px;font-family:inherit;font-size:14px;font-weight:600;color:#10183F')}>
        ${v.spotOptions.map(o => html`<option key=${o.id} value=${o.id}>${o.name}</option>`)}
      </select>`}
    </div>
    <div class="noscroll" style=${S(`flex:1;min-height:0;overflow-y:auto;padding:0 18px ${B(22)};display:flex;flex-direction:column;gap:10px`)}>
      ${v.routeHasMsg && html`
      <div style=${S('background:#fff;border-radius:18px;padding:14px;display:flex;flex-direction:column;gap:10px')}>
        <div style=${S('font-size:14px;font-weight:700')}>${v.routeMsg}</div>
        ${v.routeNeedsHere && html`<button onClick=${v.setHereRoute} style=${S('height:42px;border-radius:12px;border:0;background:#FF6B1A;color:#fff;font-weight:800;font-size:14px;cursor:pointer')}>Tap Where I Am On The Map</button>`}
        ${v.routeNeedsHome && html`<button onClick=${v.setHome} style=${S('height:42px;border-radius:12px;border:0;background:#10183F;color:#fff;font-weight:800;font-size:14px;cursor:pointer')}>Set Home On The Map</button>`}
      </div>`}
      ${v.routeOpts.map((o, i) => html`
      <div key=${i} onClick=${o.onPick} style=${S(`background:#fff;border:2.5px solid ${o.border};border-radius:22px;padding:14px;display:flex;flex-direction:column;gap:10px;cursor:pointer`)}>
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
      <div style=${S('font-size:11px;color:#6A7090;text-align:center')}>Estimates from distance and nearby lines. Google Maps has live times.</div>
    </div>
  </div>`;
}

function Picker(v) {
  return html`
  <div style=${S('position:absolute;inset:0;z-index:1050;background:rgba(16,24,63,.26);display:flex;flex-direction:column;justify-content:flex-end')}>
    <div class="lg" style=${S(`max-height:78%;${GL2};border-bottom:0;border-radius:34px 34px 0 0;display:flex;flex-direction:column;padding-top:10px`)}>
      ${Grab()}
      <div style=${S('flex:none;padding:10px 18px 10px;display:flex;align-items:center;justify-content:space-between')}>
        <div style=${S('font-weight:900;font-stretch:100%;font-style:italic;font-size:24px;color:#1B3DB8')}>Add To Plan</div>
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
  return html`<svg width=${px} height=${px} viewBox=${'-1 -1 ' + (q.n + 2) + ' ' + (q.n + 2)} role="img" aria-label="QR Code For The Invite Link" shape-rendering="crispEdges" style=${S('display:block')}><rect x="-1" y="-1" width=${q.n + 2} height=${q.n + 2} fill="#FFFFFF"></rect><path d=${q.d} fill="#10183F"></path></svg>`; };

const PEN = 'height:44px;border-radius:14px;font-weight:800;font-size:13.5px;cursor:pointer';
const Sheet = (title, close, body, closeLabel, z) => html`
  <div onClick=${close} style=${S(`position:absolute;inset:0;z-index:${z || 1050};background:rgba(16,24,63,.26);display:flex;flex-direction:column;justify-content:flex-end`)}>
    <div class="lg" onClick=${e => e.stopPropagation()} style=${S(`max-height:86%;${GL2};border-bottom:0;border-radius:34px 34px 0 0;display:flex;flex-direction:column;padding-top:10px`)}>
      ${Grab()}
      <div style=${S('flex:none;padding:10px 18px 10px;display:flex;align-items:center;justify-content:space-between;gap:10px')}>
        <div style=${S('min-width:0;font-weight:900;font-stretch:100%;font-style:italic;font-size:24px;line-height:1.05;color:#1B3DB8')}>${title}</div>
        <button onClick=${close} style=${S('flex:none;height:38px;padding:0 16px;border-radius:999px;border:0;background:#10183F;color:#fff;font-weight:800;font-size:14px;cursor:pointer')}>${closeLabel || 'Done'}</button>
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
  <div data-screen-label="Lists" style=${S(`position:absolute;inset:0;display:${v.listsDisplay}`)}>
    <div ref=${v.tripMapRef} style=${S(`position:absolute;inset:0;z-index:0;isolation:isolate;visibility:${mapOn ? 'visible' : 'hidden'}`)}></div>
    ${v.listsIndex ? html`
    <div class="noscroll" style=${S(`position:absolute;inset:0;z-index:5;background:var(--bgfx);overflow-y:auto;padding:${T(56)} 16px ${B(130)};display:flex;flex-direction:column;gap:12px`)}>
      <div style=${S('display:flex;align-items:center;justify-content:space-between;gap:10px;padding:0 4px')}>
        <h1 style=${S('margin:0;min-width:0;font-size:38px;line-height:1.02;letter-spacing:-1.5px;color:#10183F;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}><span style=${S('font-weight:900;font-style:italic')}>${v.listsTitle ? v.listsTitle + (/s$/i.test(v.listsTitle) ? '’' : '’s') : 'My'}</span> <span style=${S('font-weight:200')}>Lists</span></h1>
        ${v.listsSignedIn && !v.listsMissing && html`<button onClick=${v.openNewTrip} aria-label="New List" style=${S('flex:none;height:44px;padding:0 16px 0 12px;border-radius:999px;border:0;background:#10183F;color:#FFFFFF;font-family:inherit;font-size:14px;font-weight:800;display:flex;align-items:center;gap:6px;cursor:pointer;box-shadow:inset 0 1.5px 0 rgba(255,255,255,.25),0 10px 22px rgba(16,24,63,.22)')}>${Ico('M12 5v14M5 12h14', 18, '#FFC425', 3)}New</button>`}
      </div>
      ${v.listTabs && v.listTabs.some(t => !t.label.endsWith(' 0')) && html`
      <div role="tablist" aria-label="Filter Lists" style=${S('display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;padding:4px;border-radius:999px;background:rgba(16,24,63,.07)')}>
        ${v.listTabs.map(t => html`<button key=${t.key} role="tab" aria-selected=${t.on} onClick=${t.onClick} style=${S(`height:36px;border:0;border-radius:999px;font-family:inherit;font-size:13px;cursor:pointer;white-space:nowrap;background:${t.on ? '#FFFFFF' : 'transparent'};box-shadow:${t.on ? '0 4px 10px rgba(16,24,63,.1)' : 'none'};font-weight:${t.on ? 800 : 700};color:${t.on ? '#10183F' : '#4A5275'}`)}>${t.label}</button>`)}
      </div>`}
      ${v.walletDragging && html`<div style=${S(`${MONO};font-size:10.5px;font-weight:700;letter-spacing:1.1px;color:#FF6B1A;padding:0 4px`)}>DRAG TO REORDER · LET GO TO DROP</div>`}
      ${v.listsLocal && Msg('Sign In To Use Lists', 'Lists live in your account so you can share them with friends.')}
      ${v.listsMissing && Msg('One Quick Setup Step', 'Lists need their database tables. Run supabase/lists.sql once in Supabase → SQL Editor, then come back.', 'Check Again', v.retryLists)}
      ${v.listsLoading && html`<div role="status" style=${S('text-align:center;font-weight:700;color:#4A5275;padding:20px')}>Loading Your Lists…</div>`}
      ${v.listsError && Msg('Can’t Load Lists Right Now', 'Check your connection and try again.', 'Try Again', v.retryLists)}
      ${v.listsEmpty && Msg('No Lists Yet', 'Make one for a friend’s visit, a birthday or a weekend away. Then invite them to add spots too.')}
      ${v.listCards.length > 0 && html`
      <div ref=${v.walletRef} style=${S('display:flex;flex-direction:column;padding-top:4px')}>
        ${[...v.listCards].reverse().map((c, i, arr) => { const front = i === arr.length - 1, lift = c.lifted ? ';box-shadow:0 30px 60px rgba(16,24,63,.38),0 8px 18px rgba(16,24,63,.2)' : '';
          const motion = `z-index:${c.lifted ? 50 : i + 1};transform:${c.wTf || 'none'};transition:${c.lifted ? 'box-shadow .2s' : 'transform .22s cubic-bezier(.2,.8,.2,1), box-shadow .2s'};-webkit-touch-callout:none;user-select:none;-webkit-user-select:none`;
          if (!front) return html`
        <button key=${c.id} class=${c.dragging ? '' : 'press'} onClick=${c.onClick} onPointerDown=${c.onDown} onContextMenu=${e => e.preventDefault()} aria-label=${'Open ' + c.name + '. Hold To Reorder.'} style=${S(`position:relative;height:62px;margin-bottom:-18px;border:0;border-radius:20px 20px 0 0;padding:0 14px 18px;overflow:hidden;background:${c.wbg};color:${c.wfg};display:flex;align-items:center;gap:12px;text-align:left;font-family:inherit;cursor:${c.lifted ? 'grabbing' : 'pointer'};width:100%;box-shadow:inset 0 1.5px 0 rgba(255,255,255,.45),0 -6px 16px rgba(16,24,63,.12)${lift};${motion}`)}>
          ${c.img && html`<span aria-hidden="true" style=${S('position:absolute;inset:0;opacity:.35')}>${Photo(c.img)}</span>`}
          <span style=${S('position:relative;font-size:13px;font-weight:800;letter-spacing:2px')}>${c.code}</span>
          ${html`<span style=${S('position:relative;flex:1;min-width:0;display:flex')}>${wName(c.name, 14)}</span>`}
          <span style=${S(`position:relative;${MONO};font-size:10px;font-weight:700;letter-spacing:.8px;opacity:.9;white-space:nowrap`)}>${[c.d1 ? (c.d1.split(', ')[1] || c.d1).toUpperCase() : '', c.cd && c.cd.top === 'IN' ? c.cd.big.toUpperCase() : c.cd ? c.cd.big.toUpperCase() : c.spots != null ? c.spots + (c.spots === 1 ? ' SPOT' : ' SPOTS') : 'MAP ONLY'].filter(Boolean).join(' · ')}</span>
        </button>`;
          const big = t => html`<span style=${S('font-size:22px;font-weight:200;letter-spacing:-.8px;line-height:1;white-space:nowrap')}>${t}</span>`;
          const lab = t => html`<span style=${S(`${MONO};font-size:9.5px;font-weight:700;letter-spacing:1px;color:#4A5275;white-space:nowrap`)}>${t}</span>`;
          const md = x => x ? (x.split(', ')[1] || x) : '', wd = x => x ? x.split(', ')[0].toUpperCase() : '';
          const stat = (l, val, first) => html`<span style=${S(`display:flex;flex-direction:column;gap:1px;padding:0 12px;min-width:0;${first ? '' : 'border-left:1px solid rgba(16,24,63,.12)'}`)}>${lab(l)}<span style=${S('font-size:16px;font-weight:200;white-space:nowrap')}>${val}</span></span>`;
          return html`
        <div key=${c.id} role="button" tabindex="0" onClick=${c.onClick} onPointerDown=${c.onDown} onContextMenu=${e => e.preventDefault()} onKeyDown=${e => { if (e.key === 'Enter') c.onClick(); }} aria-label=${'Open ' + c.name + '. Hold To Reorder.'} class=${c.dragging ? '' : 'press'} style=${S(`position:relative;border-radius:24px;overflow:hidden;background:#FFFFFF;color:#10183F;cursor:${c.lifted ? 'grabbing' : 'pointer'};box-shadow:0 -6px 18px rgba(16,24,63,.14),0 20px 40px rgba(16,24,63,.2)${lift};${motion}`)}>
          <div style=${S(`position:relative;height:108px;overflow:hidden;color:#FFFFFF;background:${c.wbg}`)}>
            <span aria-hidden="true" style=${S(`position:absolute;inset:0;${SHEEN}`)}></span>
            ${c.img && Photo(c.img, c.name)}
            <span aria-hidden="true" style=${S('position:absolute;inset:0;background:linear-gradient(180deg,rgba(16,24,63,.12),rgba(16,24,63,0) 35%,rgba(16,24,63,.58))')}></span>
            <div style=${S('position:absolute;top:12px;left:12px;right:12px;display:flex;align-items:center;justify-content:space-between')}>
              <span style=${S('height:30px;padding:0 12px;border-radius:999px;background:rgba(255,255,255,.2);border:1px solid rgba(255,255,255,.45);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);font-size:14px;font-weight:800;letter-spacing:2.4px;display:flex;align-items:center')}>${c.code}</span>
              ${c.canPhoto && html`<label onClick=${e => e.stopPropagation()} onPointerDown=${e => e.stopPropagation()} class=${v.tripPhotoBusy ? 'ai-busy' : ''} style=${S('position:relative;height:30px;padding:0 12px 0 9px;border-radius:999px;border:1px solid rgba(255,255,255,.45);background:rgba(255,255,255,.2);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);color:#FFFFFF;font-size:12px;font-weight:800;display:flex;align-items:center;gap:6px;cursor:pointer')}>${Ico('M4 8h3l2-3h6l2 3h3v11H4z M12 16.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z', 15, 'currentColor', 2.4)}${v.tripPhotoBusy ? 'Saving…' : 'Photo'}<input type="file" accept="image/*" aria-label="Change List Photo" onChange=${c.onPhoto} disabled=${v.tripPhotoBusy} style=${S('position:absolute;width:1px;height:1px;opacity:0;pointer-events:none')}/></label>`}
            </div>
            <div style=${S('position:absolute;left:16px;right:16px;bottom:10px;display:flex;align-items:flex-end;justify-content:space-between;gap:10px')}>
              <span style=${S('min-width:0;display:flex;font-size:23px;letter-spacing:-.8px;line-height:1.05')}>${wName(c.name, 23)}</span>
              ${c.cd && html`<span style=${S(`flex:none;height:26px;padding:0 10px;border-radius:999px;background:#FFC425;color:#10183F;${MONO};font-size:10px;font-weight:700;display:flex;align-items:center;white-space:nowrap`)}>${(c.cd.top === 'IN' ? 'IN ' + c.cd.big : c.cd.big).toUpperCase()}</span>`}
            </div>
          </div>
          <div style=${S('padding:10px 16px 9px;display:flex;flex-direction:column;gap:9px')}>
            ${c.d1 ? html`
            <div style=${S('display:flex;align-items:center;gap:10px')}>
              <span style=${S('display:flex;flex-direction:column;gap:2px')}>${lab((c.dN ? 'ARRIVE · ' : 'ON · ') + wd(c.d1))}${big(md(c.d1))}</span>
              ${c.dN && html`
              <svg width="64" height="18" viewBox="0 0 64 18" fill="none" aria-hidden="true" style=${S('flex:1;min-width:24px')}><path d="M4 9h52" stroke="#1B3DB8" stroke-width="2" stroke-dasharray="2 5" stroke-linecap="round"></path><path d="M54 3l6 6-6 6" stroke="#1B3DB8" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"></path><circle cx="4" cy="9" r="3" fill="#FF6B1A"></circle></svg>
              <span style=${S('display:flex;flex-direction:column;gap:2px;align-items:flex-end')}>${lab('DEPART · ' + wd(c.dN))}${big(md(c.dN))}</span>`}
            </div>` : html`
            <div style=${S('display:flex;flex-direction:column;gap:2px')}>${lab('WHEN')}${big('Anytime')}</div>`}
            <div style=${S('display:grid;grid-template-columns:repeat(3,minmax(0,1fr));border-radius:14px;background:rgba(16,24,63,.05);padding:6px 0')}>
              ${stat('SPOTS', c.spots != null ? c.spots : '—', true)}${stat('DAYS', c.days || '—')}${stat('TRAVEL', c.travel ? (c.travel >= 60 ? Math.floor(c.travel / 60) + 'h ' + (c.travel % 60) + 'm' : c.travel + 'm') : '—')}
            </div>
          </div>
          <div aria-hidden="true" style=${S('position:relative;height:0;border-top:2px dashed rgba(16,24,63,.2);margin:0 18px')}>
            <span style=${S('position:absolute;left:-32px;top:-12px;width:24px;height:24px;border-radius:50%;background:#FFF3DF')}></span>
            <span style=${S('position:absolute;right:-32px;top:-12px;width:24px;height:24px;border-radius:50%;background:#FFF3DF')}></span>
          </div>
          <div style=${S('padding:9px 16px 10px;display:flex;align-items:center;gap:10px')}>
            ${wPeople(c.ppl, '#10183F')}
            <span style=${S(`flex:1;min-width:0;${MONO};font-size:10px;font-weight:700;letter-spacing:.8px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:${c.hereLabel ? '#1F9D6B' : '#4A5275'}`)}>${c.hereLabel || c.tagMono || (c.who || '').toUpperCase()}</span>
            ${c.qr ? html`<button onClick=${c.openQr} onPointerDown=${e => e.stopPropagation()} onKeyDown=${e => e.stopPropagation()} aria-label=${'Show The QR Code To Share ' + c.name} style=${S('flex:none;width:52px;height:52px;margin:-8px 0;padding:2px;border:1.5px solid rgba(16,24,63,.14);border-radius:10px;background:#FFFFFF;cursor:pointer;display:flex')}>${QR(c.qr, 46)}</button>`
              : html`<svg width="70" height="28" viewBox="0 0 74 30" role="img" aria-label=${'List Code ' + c.code} style=${S('flex:none;color:#10183F')}><g fill="currentColor">${c.bars.map((b, k) => html`<rect key=${k} x=${b.x} y="0" width=${b.w} height="30"></rect>`)}</g></svg>`}
          </div>
        </div>`; })}
      </div>`}
      ${v.listActivity ? html`
      <button class="lg" onClick=${v.listActivity.onClick} role="status" style=${S(`${GL};height:46px;border-radius:18px;padding:0 10px 0 14px;display:flex;align-items:center;gap:10px;color:#10183F;text-align:left;font-family:inherit;cursor:pointer;margin-top:4px`)}>
        <span style=${S('width:8px;height:8px;flex:none;border-radius:50%;background:#1F9D6B;box-shadow:0 0 0 3px rgba(31,157,107,.2)')}></span>
        <span style=${S('flex:1;min-width:0;font-size:13.5px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${v.listActivity.who} added <b style=${S('font-weight:900')}>${v.listActivity.name}</b> ${v.listActivity.where.replace(/^To/, 'to')}</span>
        <span style=${S(`${MONO};font-size:10px;font-weight:700;color:#4A5275;flex:none`)}>${v.listActivity.ago}</span>
      </button>` : v.listCards[0] && v.listCards[0].next && html`
      <button class="lg" onClick=${v.listCards[0].onClick} style=${S(`${GL};border-radius:20px;padding:7px 12px 7px 7px;display:flex;align-items:center;gap:10px;color:#10183F;text-align:left;cursor:pointer;margin-top:4px;font-family:inherit`)}>
        <span style=${S('position:relative;overflow:hidden;width:38px;height:38px;flex:none;border-radius:12px;background:linear-gradient(140deg,#FFE38F,#FFC425)')}>${Photo(v.listCards[0].next.img)}</span>
        <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:2px')}><span style=${S(`${MONO};font-size:9.5px;font-weight:700;color:#4A5275`)}>UP NEXT · ${v.listCards[0].next.sub}</span><span style=${S('font-size:14.5px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${v.listCards[0].next.name}</span></span>
        ${Ico(ARROW_NE, 16, '#1B3DB8', 2.4)}
      </button>`}
    </div>` : mapOn ? html`
    <div style=${S(`position:absolute;top:${T(56)};left:16px;right:16px;z-index:600;display:flex;flex-direction:column;gap:10px;pointer-events:none`)}>
      <div style=${S('display:flex;align-items:center;justify-content:space-between;gap:8px')}>
        ${t.stopMap ? glassBtn('List', t.closeStopMap, Ico(BACK, 16, 'currentColor', 2.6), 'Back To The List') : glassBtn('Wallet', t.back, Ico(BACK, 16, 'currentColor', 2.6), 'All Lists')}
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
    <section aria-label=${t.name} class="noscroll" style=${S(`position:absolute;inset:0;z-index:5;background:var(--bgfx);overflow-y:auto;padding:${T(56)} 16px ${B(130)}`)}><div style=${S('display:flex;flex-direction:column;gap:14px')}>
      <div style=${S('display:flex;align-items:center;gap:10px')}>
        <button class="lg" onClick=${t.back} aria-label="Back To All Lists" style=${S(`width:44px;height:44px;flex:none;border-radius:50%;${GL};color:#10183F;display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0`)}>${Ico(BACK, 18, 'currentColor', 2.6)}</button>
        <button onClick=${t.canEdit ? t.openEdit : null} aria-label=${t.canEdit ? 'Edit ' + t.name : t.name} style=${S(`flex:1;min-width:0;border:0;background:none;padding:0;text-align:left;color:#10183F;cursor:${t.canEdit ? 'pointer' : 'default'}`)}>
          <span style=${S('display:block;font-size:22px;letter-spacing:-.7px;line-height:1.05;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}><span style=${S('font-weight:900;font-style:italic')}>${t.nameA}</span> <span style=${S('font-weight:200')}>${t.nameB}</span></span>
          <span style=${S(`display:block;${MONO};font-size:10px;font-weight:700;letter-spacing:1px;margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:${t.here ? '#1F9D6B' : '#4A5275'}`)}>${t.here || t.rangeLine}</span>
        </button>
        <button class="lg" onClick=${t.openStopMap} aria-label="Show The List On A Map" style=${S(`width:44px;height:44px;flex:none;border-radius:50%;${GL};color:#10183F;display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0`)}>${Ico('M9 4L3 6v14l6-2 6 2 6-2V4l-6 2z M9 4v14 M15 6v14', 17, 'currentColor', 2.2)}</button>
        <button class="lg" onClick=${t.isOwner ? t.openShare : null} aria-label=${t.isOwner ? 'Share And Invite' : 'People On This List'} style=${S(`height:44px;flex:none;border-radius:999px;${GL};display:flex;align-items:center;padding:0 8px 0 16px;cursor:${t.isOwner ? 'pointer' : 'default'}`)}>${wPeople(t.avatars, '#10183F')}</button>
      </div>
      ${t.hasToggle && html`
      <div role="tablist" class="lg" style=${S(`display:grid;grid-template-columns:1fr 1fr;padding:4px;border-radius:999px;${GL}`)}>
        <button role="tab" aria-selected=${true} onClick=${t.viewList} style=${S('height:34px;border:0;border-radius:999px;background:#10183F;color:#fff;font-weight:800;font-size:13px;cursor:pointer')}>This List</button>
        <button role="tab" aria-selected=${false} onClick=${t.viewMap} style=${S('height:34px;border:0;border-radius:999px;background:transparent;color:#10183F;font-weight:700;font-size:13px;cursor:pointer')}>${t.mapTabLabel}</button>
      </div>`}
      ${t.syncNote && html`<span role="status" style=${S('font-size:11px;font-weight:700;color:#5A6080;padding:0 6px')}>${t.syncNote}</span>`}
      ${t.empty && !t.canEdit && Msg('Nothing On The List Yet', 'Spots will show up here as they’re added.')}
      <div style=${S('display:flex;flex-direction:column;margin-top:6px')}>
      ${t.timeline.map((sec, si) => html`
        <div key=${sec.key} style=${S('display:flex;gap:14px')}>
          <div aria-hidden="true" style=${S('width:14px;flex:none;display:flex;flex-direction:column;align-items:center')}>
            <span style=${S(`width:14px;height:14px;flex:none;margin-top:5px;border-radius:50%;box-sizing:border-box;${sec.hollow ? 'border:2px solid #8A8FA8' : `background:${sec.col};box-shadow:0 0 0 4px ${sec.col}33`}`)}></span>
            ${(si < t.timeline.length - 1 || t.canEdit) && html`<span style=${S('flex:1;width:2px;margin-top:6px;border-radius:1px;background:rgba(16,24,63,.12)')}></span>`}
          </div>
          <div style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:8px;padding-bottom:22px')}>
            <div style=${S('display:flex;align-items:baseline;justify-content:space-between;gap:8px')}>
              <span style=${S(`font-size:20px;font-weight:900;font-style:italic;letter-spacing:-.5px;color:${sec.hollow ? '#4A5275' : '#10183F'}`)}>${sec.title} <span style=${S('font-weight:200;font-style:normal')}>${sec.tag}</span></span>
              <span style=${S('display:flex;gap:10px;align-items:baseline;flex:none')}>
                ${sec.hasDirs && html`<button onClick=${sec.onDirs} style=${S(`border:0;background:none;padding:4px 0;cursor:pointer;${MONO};font-size:10.5px;font-weight:700;letter-spacing:1px;color:#1B3DB8`)}>ROUTE ↗</button>`}
                <span style=${S(`${MONO};font-size:10.5px;font-weight:700;letter-spacing:1px;color:#4A5275`)}>${sec.count}</span>
              </span>
            </div>
            ${sec.rows.map(r => html`
            <div key=${r.key} style=${S('display:flex;flex-direction:column;gap:8px')}>
              ${r.leg && html`<span style=${S(`display:flex;align-items:center;gap:5px;padding-left:14px;${MONO};font-size:10px;font-weight:700;letter-spacing:.8px;color:${r.leg.walk ? '#1F9D6B' : '#4A5275'}`)}>↓ ${r.leg.min} MIN${r.leg.walk ? ' WALK' : ''}${r.leg.bullets.map((b, i) => html`<span key=${i} style=${S(`width:16px;height:16px;border-radius:50%;background:${b.bg};color:${b.fg};font-family:inherit;font-size:9px;display:inline-flex;align-items:center;justify-content:center`)}>${b.t}</span>`)}</span>`}
              <button class="lg" onClick=${r.onClick} style=${S(`${GL};border-radius:22px;padding:8px 14px 8px 8px;display:flex;align-items:center;gap:12px;text-align:left;color:#10183F;cursor:pointer;width:100%;${r.ring !== 'transparent' ? 'box-shadow:0 0 0 2px #10183F' : ''}`)}>
                <span style=${S(`position:relative;overflow:hidden;width:44px;height:44px;flex:none;border-radius:15px;background:${r.badge};color:${r.badgeFg};font-size:19px;font-weight:300;display:flex;align-items:center;justify-content:center`)}>${r.num || CatIcon(r.catEmoji, 18, r.badgeFg)}${Photo(r.img)}</span>
                <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:2px')}>
                  <span style=${S('font-size:15.5px;font-weight:800;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${r.name}</span>
                  <span style=${S(`${MONO};font-size:10px;font-weight:700;letter-spacing:.6px;color:#4A5275;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-transform:uppercase`)}>${r.sub}${r.hasBy ? ' · ' + r.by : ''}</span>
                </span>
                ${(r.yesN > 0 || r.noN > 0 || r.notesN > 0) && html`<span style=${S(`flex:none;display:flex;flex-direction:column;align-items:flex-end;gap:2px;${MONO};font-size:10px;font-weight:700;letter-spacing:.6px`)}>${r.yesN > 0 && html`<span style=${S('color:#1F9D6B')}>${r.yesN} IN</span>`}${r.noN > 0 && html`<span style=${S('color:#E8242C')}>${r.noN} SKIP</span>`}${r.notesN > 0 && html`<span style=${S('color:#7A4FD6')}>${r.notesN} ${r.notesN === 1 ? 'NOTE' : 'NOTES'}</span>`}</span>`}
              </button>
            </div>`)}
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
    ${t && !mapOn && html`<div aria-hidden="true" style=${S(`position:absolute;left:0;right:0;bottom:0;height:${B(120)};z-index:5;pointer-events:none;background:linear-gradient(rgba(255,243,223,0),rgba(255,243,223,.94) 38%)`)}></div>`}
  </div>`;
}

function TripSelCard(v) {
  const p = v.tsel;
  return html`
  <div class="lg" style=${S(`position:absolute;left:12px;right:12px;bottom:${B(102)};z-index:900;${GL2};border-radius:34px;padding:16px 16px 12px;display:flex;flex-direction:column;gap:10px`)}>
    <div style=${S('display:flex;align-items:center;justify-content:space-between;gap:8px')}>
      <div style=${S('display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0')}>
        <span style=${S(`font-size:12px;font-weight:800;background:${p.catBg};color:${p.catFg};padding:5px 10px;border-radius:999px`)}>${p.catName}</span>
        <span style=${S('font-size:13px;font-weight:700;color:#4A5275')}>${p.area}</span>
        ${p.hasPrice && html`<span style=${S('font-size:12px;font-weight:900;color:#1F9D6B;background:#E3F5EA;padding:4px 8px;border-radius:999px')}>${p.price}</span>`}
      </div>
      <button onClick=${p.close} aria-label="Close" style=${S('flex:none;width:32px;height:32px;border-radius:50%;border:0;background:rgba(16,24,63,.07);color:#10183F;font-weight:800;font-size:15px;cursor:pointer')}>✕</button>
    </div>
    <div style=${S('font-weight:900;font-style:italic;font-stretch:100%;font-size:30px;line-height:1;letter-spacing:-.02em')}>${p.name}</div>
    <div style=${S('font-size:12px;font-weight:800;color:#F45FA0;margin-top:-4px')}>${p.by}</div>
    ${p.hasNote && Note(p.note, 'padding:12px 14px;border-radius:18px;background:rgba(255,196,37,.22);border:1px dashed rgba(16,24,63,.25);font-size:14px;line-height:1.4;font-weight:500;color:#10183F')}
    ${p.isStop && (p.canVote || p.yesN || p.noN) && html`
    <div style=${S('display:flex;align-items:center;gap:8px;flex-wrap:wrap')}>
      ${[[1, p.yesN, p.onYes, THUMB_UP, '#1F9D6B', 'I’m In'], [-1, p.noN, p.onNo, THUMB_DOWN, '#E8242C', 'Skip It']].map(([val, n, go, ic, col, lab]) => html`
      <button key=${val} onClick=${p.canVote ? go : null} disabled=${!p.canVote} aria-pressed=${p.myVote === val} style=${S(`height:40px;padding:0 14px;border-radius:999px;border:0;display:flex;align-items:center;gap:6px;font-family:inherit;font-size:13.5px;font-weight:800;cursor:${p.canVote ? 'pointer' : 'default'};background:${p.myVote === val ? col : tintOf(col)};color:${p.myVote === val ? '#FFFFFF' : inkOf(col)}`)}>${Ico(ic, 16, 'currentColor', 2.3)}${lab}${n ? html`<span style=${S(`${MONO};font-size:11px;opacity:.85`)}>${n}</span>` : ''}</button>`)}
      ${p.votersLine && html`<span style=${S('flex:1 1 100%;font-size:12px;font-weight:600;color:#4A5275')}>${p.votersLine}</span>`}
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
        <textarea id="stop-note" value=${p.noteDraft} onInput=${p.onNoteInput} rows="2" maxlength="500" placeholder="What should everyone know? “Get the vodka pizza”, “Only if it’s sunny”…" style=${S('border-radius:16px;border:1.5px solid rgba(16,24,63,.14);background:#FFFFFF;padding:10px 12px;font-family:inherit;font-size:14px;line-height:1.4;color:#10183F;resize:none;outline:none')}></textarea>
        <div style=${S('display:flex;gap:6px;justify-content:flex-end')}>
          <button onClick=${p.cancelNote} style=${S('height:36px;padding:0 14px;border-radius:999px;border:0;background:rgba(16,24,63,.07);color:#10183F;font-family:inherit;font-size:13px;font-weight:800;cursor:pointer')}>Cancel</button>
          <button onClick=${p.saveNote} style=${S('height:36px;padding:0 16px;border-radius:999px;border:0;background:#10183F;color:#FFFFFF;font-family:inherit;font-size:13px;font-weight:800;cursor:pointer')}>${p.noteDraft.trim() ? 'Save Note' : p.myNote ? 'Remove Note' : 'Save Note'}</button>
        </div>
      </div>` : p.canVote && html`
      <button onClick=${p.startNote} style=${S(`display:flex;gap:9px;align-items:flex-start;text-align:left;padding:9px 11px;border-radius:16px;border:1.5px dashed rgba(122,79,214,.45);background:${tintOf('#7A4FD6')};color:#10183F;font-family:inherit;cursor:pointer`)}>
        ${Ico(NOTE_I, 16, inkOf('#7A4FD6'), 2.3)}
        <span style=${S('flex:1;min-width:0;font-size:13.5px;line-height:1.4;font-weight:600')}>${p.myNote ? html`<b style=${S('font-weight:800')}>Your Note · </b>${p.myNote}` : 'Add Your Note For The Group'}</span>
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
      <button onClick=${p.openDirs} style=${S(`${PEN};border:2px solid #1B3DB8;background:#fff;color:#1B3DB8;font-size:12.5px`)}>Google Maps ↗</button>
      <button onClick=${p.onSave} style=${S(`${PEN};border:2px solid #1F9D6B;background:${p.saveBg};color:${p.saveFg};font-size:12.5px`)}>${p.saveLabel}</button>
    </div>
    ${p.canRemove && html`<div style=${S('display:flex;justify-content:center')}><button onClick=${p.onRemove} style=${S('border:0;background:none;color:#E8242C;font-weight:700;font-size:13px;cursor:pointer;padding:6px')}>${p.delLabel}</button></div>`}
  </div>`;
}

function TripShareSheet(v) {
  const sh = v.tripShare;
  return Sheet('Share “' + sh.name + '”', sh.close, html`
    <div style=${S('display:flex;flex-direction:column;gap:8px')}>
      <div style=${S('font-weight:800;font-size:15px')}>What Do They Get?</div>
      ${sh.opts.map((o, i) => html`
      <button key=${i} onClick=${o.onClick} style=${S(`display:flex;align-items:center;gap:12px;text-align:left;padding:12px 14px;border-radius:18px;border:2.5px solid ${o.border};background:${o.bg};color:${o.fg};cursor:pointer`)}>
        <span style=${S(`width:22px;height:22px;border-radius:50%;flex:none;border:2.5px solid ${o.on ? '#fff' : '#10183F'};background:${o.on ? '#FFC425' : '#fff'}`)}></span>
        <span style=${S('display:flex;flex-direction:column;gap:2px')}><span style=${S('font-weight:800;font-size:15px')}>${o.title}</span><span style=${S(`font-size:12px;font-weight:600;color:${o.subFg}`)}>${o.sub}</span></span>
      </button>`)}
    </div>
    <div style=${S('background:#fff;border-radius:20px;padding:14px;display:flex;flex-direction:column;gap:10px')}>
      <div style=${S('font-weight:800;font-size:15px')}>Invite Link</div>
      <div style=${S('display:flex;flex-direction:column;align-items:center;gap:6px;padding:4px 0 2px')}>
        <span style=${S('display:flex;padding:10px;border-radius:18px;background:#FFFFFF;border:1.5px solid rgba(16,24,63,.1)')}>${QR(sh.link, 188)}</span>
        <span style=${S('font-size:12.5px;font-weight:700;color:#4A5275')}>Scan With A Phone Camera To Join</span>
      </div>
      <div style=${S('font-size:13px;font-weight:700;color:#1B3DB8;background:rgba(255,255,255,.6);border-radius:12px;padding:10px 12px;word-break:break-all;user-select:all;-webkit-user-select:all')}>${sh.link}</div>
      <div style=${S(`display:grid;grid-template-columns:${sh.canNativeShare ? '1fr 1fr' : '1fr'};gap:8px`)}>
        ${sh.canNativeShare && html`<button onClick=${sh.share} style=${S(`${PEN};border:0;background:#FF6B1A;color:#fff;font-size:14px`)}>Send Invite…</button>`}
        <button onClick=${sh.copy} style=${S(`${PEN};border:1.5px solid rgba(16,24,63,.14);background:#fff;color:#10183F;font-size:14px`)}>Copy Link</button>
      </div>
      <div style=${S('font-size:12px;line-height:1.4;color:#4A5275')}>They Open The Link, Make An Account (Or Sign In), And Join. Anyone With The Link Can Join, So Send It Just To Your People.</div>
      <button onClick=${sh.newLink} style=${S('align-self:flex-start;border:0;background:none;color:#E8242C;font-weight:700;font-size:12.5px;cursor:pointer;padding:2px 0')}>${sh.newLinkLabel}</button>
    </div>
    ${sh.hasPeople && html`
    <div style=${S('display:flex;flex-direction:column;gap:8px')}>
      <div style=${S('font-weight:800;font-size:15px')}>Already Joined</div>
      <div style=${S('background:#fff;border-radius:20px;padding:4px 14px')}>
        ${sh.people.map((p, i) => html`
        <div key=${p.key} style=${S(`display:flex;align-items:center;gap:10px;padding:9px 0;${i ? 'border-top:1px solid rgba(16,24,63,.08)' : ''}`)}>
          <span style=${S('flex:1;font-weight:800;font-size:14px')}>${p.name}</span>
          <button onClick=${p.onRemove} style=${S('height:30px;padding:0 12px;border-radius:999px;border:0;background:#FFE2DF;color:#E8242C;font-weight:800;font-size:12px;cursor:pointer')}>Remove</button>
        </div>`)}
      </div>
    </div>`}`);
}

function EditTripSheet(v) {
  const e = v.tripEdit;
  const inp = S('height:50px;border-radius:16px;border:1.5px solid rgba(16,24,63,.14);background:#fff;padding:0 14px;font-family:inherit;font-size:16px;font-weight:600;color:#10183F;outline:none');
  const step = S('width:46px;height:46px;border-radius:14px;border:1.5px solid rgba(16,24,63,.14);background:#fff;color:#10183F;font-weight:900;font-size:22px;cursor:pointer;display:flex;align-items:center;justify-content:center');
  return Sheet('Edit List', e.close, html`
    ${e.canPhoto && html`
    <div style=${S('display:flex;align-items:center;gap:14px')}>
      <span style=${S('position:relative;overflow:hidden;width:72px;height:72px;flex:none;border-radius:20px;background:#FFC425;color:#10183F;display:flex;align-items:center;justify-content:center;font-weight:900;font-style:italic;font-size:32px;box-shadow:0 6px 16px rgba(16,24,63,.15)')}>${e.initial}${Photo(e.photo)}</span>
      <div style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:8px')}>
        <span style=${S('font-weight:800;font-size:15px')}>List Photo</span>
        <div style=${S('display:flex;gap:8px;flex-wrap:wrap')}>
          <label class=${e.photoBusy ? 'ai-busy' : ''} style=${S('position:relative;display:inline-flex;align-items:center;height:36px;padding:0 14px;border-radius:999px;background:#10183F;color:#fff;font-weight:800;font-size:13px;cursor:pointer')}>${e.photoBusy ? 'Saving…' : e.photo ? 'Change Photo' : 'Add Photo'}<input type="file" accept="image/*" onChange=${e.onPhoto} disabled=${e.photoBusy} style=${S('position:absolute;width:1px;height:1px;opacity:0;pointer-events:none')}/></label>
          ${e.photo && !e.photoBusy && html`<button onClick=${e.removePhoto} style=${S('height:36px;padding:0 12px;border-radius:999px;border:1.5px solid rgba(16,24,63,.14);background:transparent;color:#10183F;font-weight:700;font-size:13px;cursor:pointer')}>Use Initial</button>`}
        </div>
      </div>
    </div>`}
    <div style=${S('display:flex;flex-direction:column;gap:8px')}>
      <label for="te-name" style=${S('font-weight:800;font-size:15px')}>List Name</label>
      ${e.canRename ? html`<input id="te-name" value=${e.name} onChange=${e.onName} placeholder="E.g. Sonia’s Visit" style=${inp} />`
        : html`<div style=${S('font-weight:800;font-size:16px')}>${e.name}</div><div style=${S('font-size:12px;color:#5A6080')}>Only ${e.ownerName} Can Rename This List.</div>`}
    </div>
    <div style=${S('display:flex;flex-direction:column;gap:8px')}>
      <span style=${S('font-weight:800;font-size:15px')}>Days</span>
      <div style=${S('display:flex;align-items:center;gap:12px')}>
        <button onClick=${e.less} aria-label="One less day" style=${step}>−</button>
        <span style=${S('min-width:90px;text-align:center;font-weight:900;font-style:italic;font-size:22px;color:#1B3DB8')}>${e.daysLabel}</span>
        <button onClick=${e.more} aria-label="One more day" style=${step}>+</button>
      </div>
      ${e.dropNote && html`<div style=${S('font-size:12px;font-weight:700;color:#E8242C')}>${e.dropNote}</div>`}
    </div>
    ${e.days > 0 && html`
    <div style=${S('display:flex;flex-direction:column;gap:8px')}>
      <label for="te-start" style=${S('font-weight:800;font-size:15px')}>First Day</label>
      <input id="te-start" type="date" value=${e.start} onChange=${e.onStart} style=${inp} />
      <div style=${S('font-size:12px;color:#5A6080')}>${e.range}</div>
    </div>`}
    <button onClick=${e.save} style=${S(`flex:none;margin-top:4px;height:50px;border-radius:999px;border:0;background:${e.saveBg};color:#fff;font-weight:900;font-stretch:100%;font-style:italic;font-size:19px;cursor:pointer;box-shadow:0 8px 22px rgba(16,24,63,.2),inset 0 1px 0 rgba(255,255,255,.4)`)}>Save Changes</button>`, 'Cancel', 1080);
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
    <button onClick=${pk.newSpot} style=${S('flex:none;height:46px;border-radius:14px;border:1.5px dashed rgba(255,107,26,.6);background:rgba(255,107,26,.08);color:#E05A10;font-family:inherit;font-size:14.5px;font-weight:800;display:flex;align-items:center;justify-content:center;gap:7px;cursor:pointer')}>${Ico('M12 5v14M5 12h14', 15, 'currentColor', 2.6)}Paste A Link Or Search</button>
    <input value=${pk.q} onChange=${pk.onQ} placeholder="Search Your Spots" aria-label="Search your spots" style=${S('flex:none;height:46px;border-radius:14px;border:1.5px solid rgba(16,24,63,.14);background:#fff;padding:0 14px;font-family:inherit;font-size:15px;color:#10183F;outline:none')} />
    ${pk.empty && html`<div style=${S('text-align:center;padding:20px;font-size:13px;font-weight:600;color:#4A5275')}>${pk.emptyMsg}</div>`}
    ${pk.rows.map(CheckRow)}`);
}

function ListChooser(v) {
  const c = v.listChoose;
  return Sheet('Add “' + c.name + '” To A List', c.close, html`
    ${c.setupMsg && html`<div style=${S('font-size:13px;font-weight:700;color:#E8242C')}>${c.setupMsg}</div>`}
    ${c.rows.map(CheckRow)}
    ${c.empty && c.ready && html`<div style=${S('text-align:center;padding:6px;font-size:13px;font-weight:600;color:#4A5275')}>No lists yet. Make your first one!</div>`}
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
      <input id="nt-me" value=${n.me} onChange=${n.onMe} placeholder="Shown To People You Invite" style=${inp} />
    </div>`}
    <div style=${S('display:flex;flex-direction:column;gap:8px')}>
      <span style=${S('font-weight:800;font-size:15px')}>How Many Days?</span>
      <div style=${S('display:flex;gap:6px;flex-wrap:wrap')}>
        ${n.dayChips.map((c, i) => html`<button key=${i} onClick=${c.onClick} style=${S(`height:38px;min-width:42px;padding:0 13px;border-radius:999px;border:2px solid ${c.border};background:${c.bg};color:${c.fg};font-weight:800;font-size:13px;cursor:pointer`)}>${c.label}</button>`)}
      </div>
      <div style=${S('font-size:12px;color:#5A6080')}>Optional. You can add or remove days anytime.</div>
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
// Design G3 · Warm Tinted Glass: cream glass with orange, pink and blue glows; the map shows through.
const FR_GLASS = 'background:radial-gradient(70% 30% at 0% 0%,rgba(255,107,26,.28),rgba(255,107,26,0) 70%),radial-gradient(70% 30% at 100% 55%,rgba(244,95,160,.2),rgba(244,95,160,0) 70%),radial-gradient(70% 30% at 10% 100%,rgba(27,61,184,.16),rgba(27,61,184,0) 70%),linear-gradient(160deg,rgba(255,243,223,.78),rgba(255,243,223,.5));-webkit-backdrop-filter:blur(30px) saturate(180%);backdrop-filter:blur(30px) saturate(180%);border-right:1.5px solid rgba(255,255,255,.9);box-shadow:inset -2px 0 0 rgba(255,255,255,.7),inset 0 2px 1px rgba(255,255,255,.9),16px 0 44px rgba(16,24,63,.2)';
const FR_CARD = 'background:rgba(255,255,255,.5);border:1px solid rgba(255,255,255,.85);box-shadow:inset 0 1.5px 0 #FFFFFF';
const frH = (bold, light, px) => html`<h2 style=${S(`margin:0;font-size:${px || 30}px;line-height:1;letter-spacing:-1px;font-weight:900;font-style:italic;color:#10183F`)}>${bold} <span style=${S('font-weight:200;font-style:normal')}>${light}</span></h2>`;
const frMono = t => html`<div style=${S(`${MONO};font-size:10px;font-weight:700;letter-spacing:1.1px;color:#4A5275`)}>${t}</div>`;
const frRound = (d, label, onClick, bg, fg, px) => html`<button onClick=${onClick} aria-label=${label} style=${S(`position:relative;width:${px || 42}px;height:${px || 42}px;flex:none;border-radius:50%;border:0;background:${bg || 'rgba(16,24,63,.07)'};color:${fg || '#10183F'};display:flex;align-items:center;justify-content:center;cursor:pointer`)}>${Ico(d, 19)}</button>`;
const frSw = on => html`<span aria-hidden="true" style=${S(`width:50px;height:30px;flex:none;border-radius:999px;padding:3px;box-sizing:border-box;background:${on ? '#1F9D6B' : 'rgba(16,24,63,.16)'};display:flex;justify-content:${on ? 'flex-end' : 'flex-start'}`)}><span style=${S('width:24px;height:24px;border-radius:50%;background:#FFFFFF;box-shadow:0 2px 5px rgba(16,24,63,.25)')}></span></span>`;
const frThumb = (x, px) => html`<span style=${S(`position:relative;overflow:hidden;width:${px}px;height:${px}px;flex:none;border-radius:12px;background:${tintOf(x.col)};color:${inkOf(x.col)};display:flex;align-items:center;justify-content:center`)}>${CatIcon(x.emoji, Math.round(px * .42), 'currentColor')}${Photo(x.img)}</span>`;
const frSaveBtn = x => x.mine
  ? html`<span style=${S(`display:inline-flex;align-items:center;gap:4px;height:28px;font-size:12px;font-weight:800;color:${inkOf('#1F9D6B')}`)}>${Ico('M5 12l5 5 9-10', 13, 'currentColor', 2.8)}On Your Map</span>`
  : html`<button onClick=${x.save} style=${S(`height:28px;padding:0 11px;border-radius:999px;border:0;background:rgba(255,107,26,.16);color:${THEME.dark ? '#FF9A5C' : '#B8460A'};font-family:inherit;font-size:12px;font-weight:800;cursor:pointer;white-space:nowrap`)}>+ Save To My Map</button>`;

// The Friends panel, livelier: your own glass member card with an invite button, friends as story rings
// (a ring in their taste colors means they did something in the last 3 days), spots several friends saved,
// and activity as cards. ?fd=old on the preview shows the previous panel.
const fdVar = () => window.__fdv || (location.search.match(/[?&]fd=(old)/) || [])[1] || 'new';
const fsRing = (f, px) => html`<span style=${S(`flex:none;width:${px + 8}px;height:${px + 8}px;border-radius:50%;padding:2.5px;box-sizing:border-box;background:${f.fresh && f.cols.length ? `conic-gradient(${f.cols.concat(f.cols[0]).join(',')})` : 'rgba(16,24,63,.14)'};display:flex`)}><span style=${S('flex:1;border-radius:50%;padding:2px;background:#FFF3DF;display:flex')}>${Avatar(f.src, f.initial, px, f.bg, '')}</span></span>`;
const fsHead = t => html`<div style=${S('font-size:13px;font-weight:800;color:#10183F')}>${t}</div>`;
function FriendsSocial(v, docked) {
  const me = v.frMeCard || { counts: [] }, seg = (k, label) => html`<button role="tab" aria-selected=${v.frTab === k} onClick=${() => v.frSetTab(k)} style=${S(`height:34px;border:0;border-radius:999px;font-family:inherit;font-size:13px;cursor:pointer;transition:background .2s;${v.frTab === k ? 'background:#10183F;font-weight:800;color:#FFFFFF' : 'background:transparent;font-weight:700;color:#4A5275'}`)}>${label}</button>`;
  const card = (x, i) => html`<div key=${x.key} class="fp-row" style=${S(`animation-delay:${Math.min(i, 8) * 45}ms;border-radius:20px;background:#FFFFFF;border:1px solid rgba(16,24,63,.08);padding:12px;display:flex;flex-direction:column;gap:10px`)}>
    <div style=${S('display:flex;align-items:center;gap:9px')}><button onClick=${x.open} aria-label=${'Open ' + x.who.name + '’s Profile'} style=${S('flex:none;border:0;background:none;padding:0;cursor:pointer;display:flex')}>${Avatar(x.who.src, x.who.initial, 30, x.who.bg, '')}</button>
      <span style=${S('flex:1;min-width:0;font-size:13.5px;line-height:1.3;color:#10183F')}><b style=${S('font-weight:900')}>${x.who.name}</b> ${x.verb === 'added' ? 'saved' : 'went to'}</span><span style=${S(`${MONO};font-size:10.5px;color:#4A5275`)}>${x.when}</span></div>
    <div style=${S('display:flex;gap:11px;align-items:center')}>${frThumb(x, 58)}<span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:3px')}><span style=${S('font-size:15px;font-weight:900;color:#10183F;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${x.name}</span><span style=${S('font-size:12px;font-weight:600;color:#4A5275;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${x.sub}</span>${x.dish && html`<span style=${S('font-size:12px;font-weight:700;color:#10183F')}>Get the ${x.dish.toLowerCase()}</span>`}</span></div>
    <div>${frSaveBtn(x)}</div></div>`;
  const trending = (v.frTrending || []).length > 0 && html`<div style=${S('display:flex;flex-direction:column;gap:10px')}>${fsHead('Saved By Your Friends')}
    <div class="noscroll" style=${S('display:flex;gap:10px;overflow-x:auto;margin:0 -18px;padding:0 18px 2px')}>${v.frTrending.map(x => html`<button key=${x.key} onClick=${x.open} style=${S('flex:none;width:150px;border-radius:18px;overflow:hidden;background:#FFFFFF;border:1px solid rgba(16,24,63,.08);padding:0;font-family:inherit;text-align:left;cursor:pointer;display:flex;flex-direction:column')}>
      <span style=${S(`position:relative;height:84px;background:${tintOf(x.col)};display:flex;align-items:center;justify-content:center;overflow:hidden`)}>${CatIcon(x.emoji, 26, x.col)}${Photo(x.img)}</span>
      <span style=${S('padding:9px 10px 10px;display:flex;flex-direction:column;gap:6px')}><span style=${S('font-size:13.5px;font-weight:900;color:#10183F;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${x.name}</span>
        <span style=${S('display:flex;align-items:center;gap:6px')}><span style=${S('display:flex')}>${x.who.slice(0, 3).map((w, j) => html`<span key=${w.id} style=${S(`margin-left:${j ? -7 : 0}px;border-radius:50%;box-shadow:0 0 0 2px #FFFFFF;display:flex`)}>${Avatar(w.src, w.initial, 20, w.bg, '')}</span>`)}</span><span style=${S('font-size:11.5px;font-weight:700;color:#4A5275')}>${x.who.length} Friends</span></span></span></button>`)}</div></div>`;
  const tl = g => g === 'TODAY' ? 'Today' : g === 'THIS WEEK' ? 'This Week' : 'Earlier';
  const panel = html`
    <aside aria-label="Your Friends" class=${docked ? '' : 'fr-anim'} onClick=${e => e.stopPropagation()} style=${S(docked ? 'position:absolute;right:20px;top:20px;bottom:20px;width:300px;z-index:820;border-radius:32px;overflow:hidden;background:#FFF3DF;border:1px solid rgba(16,24,63,.08);box-shadow:0 18px 44px rgba(16,24,63,.2);display:flex;flex-direction:column;--st:4px' : 'position:absolute;left:0;top:0;bottom:0;width:min(88%,350px);border-radius:0 34px 34px 0;overflow:hidden;background:#FFF3DF;box-shadow:16px 0 44px rgba(16,24,63,.22);display:flex;flex-direction:column;animation:frIn .28s cubic-bezier(.2,.9,.3,1)')}>
      <div class="noscroll" style=${S('flex:1;min-height:0;overflow-y:auto;overflow-x:hidden')}>
      <div style=${S(`padding:${T(58)} 18px 0;display:flex;flex-direction:column;gap:16px`)}>
        <div style=${S('display:flex;align-items:center;justify-content:space-between;gap:10px')}><h2 style=${S('margin:0;font-size:30px;line-height:1;letter-spacing:-1px;font-weight:900;color:#10183F')}>Friends</h2>
          <span style=${S('position:relative;display:flex')}>${frRound(ADDP_I, 'Add A Friend', v.frOpenAdd, '#FF6B1A', '#FFFFFF')}${v.frIncoming > 0 && html`<span aria-hidden="true" style=${S('position:absolute;right:-3px;top:-3px;min-width:18px;height:18px;padding:0 5px;box-sizing:border-box;border-radius:999px;background:#E8242C;color:#fff;border:2px solid #FFF3DF;font-size:10px;font-weight:900;display:flex;align-items:center;justify-content:center')}>${v.frIncoming}</span>`}</span></div>
        ${v.frSetup ? '' : html`
        <div style=${S('position:relative')}>
          <svg aria-hidden="true" viewBox="0 0 320 330" preserveAspectRatio="none" style=${S(`position:absolute;left:-18px;top:calc(-1 * ${T(58)} - 46px);width:calc(100% + 36px);height:calc(100% + ${T(58)} + 76px)`)}>${['#FF6B1A', '#F45FA0', '#1F9D6B'].map((c, i) => html`<path key=${c} d=${`M${200 + i * 15} -10 L${200 + i * 15} ${200 + i * 10} Q${200 + i * 15} ${232 + i * 10} ${232 + i * 15} ${240 + i * 10} L330 ${240 + i * 10}`} fill="none" stroke=${c} stroke-width="9" stroke-linecap="round"/>`)}</svg>
          <div style=${S('position:relative;border-radius:22px;padding:14px;display:flex;flex-direction:column;gap:12px;-webkit-backdrop-filter:blur(9px) saturate(190%);backdrop-filter:blur(9px) saturate(190%);background:linear-gradient(140deg,rgba(232,236,252,.5),rgba(232,236,252,.22));border:1px solid rgba(250,250,255,.75);box-shadow:0 14px 28px rgba(16,24,63,.14),inset 0 1px 0 rgba(250,250,255,.95)')}>
            <div style=${S('display:flex;align-items:center;gap:10px')}>${Avatar(v.avatarSrc, v.avatarInitial, 40, '#1B3DB8', 'border:2px solid rgba(250,250,255,.9)')}<span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:1px')}><span style=${S('font-size:16px;font-weight:900;color:#10183F;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${me.name}</span><span style=${S('font-size:12px;font-weight:700;color:#4A5275')}>${me.handle || 'Your Card'}</span></span>
              <button onClick=${me.invite} style=${S('flex:none;height:34px;padding:0 13px;border-radius:999px;border:0;background:#10183F;color:#FFFFFF;font-family:inherit;font-size:12.5px;font-weight:800;cursor:pointer;display:flex;align-items:center;gap:6px')}>${Ico('M4 12v7h16v-7 M12 3v13 M7 8l5-5 5 5', 13, '#FFFFFF', 2.4)}Invite</button></div>
            <div style=${S('display:flex;gap:16px')}>${me.counts.map(([n, l]) => html`<span key=${l} style=${S('display:flex;align-items:baseline;gap:5px;color:#10183F')}><span ref=${fpCount(n)} style=${S(`${MONO};font-size:16px;font-weight:700`)}>${n}</span><span style=${S('font-size:11.5px;font-weight:700;color:#4A5275')}>${l}</span></span>`)}</div></div></div>
        ${v.frIncoming > 0 && html`<button onClick=${v.frOpenAdd} style=${S('height:46px;border-radius:16px;border:1px solid rgba(232,36,44,.25);background:#FFFFFF;padding:0 14px;display:flex;align-items:center;gap:10px;color:#10183F;font-family:inherit;font-size:14px;font-weight:800;cursor:pointer;text-align:left')}><span style=${S('width:9px;height:9px;border-radius:50%;background:#E8242C')}></span><span style=${S('flex:1')}>${v.frIncoming === 1 ? '1 Friend Request' : v.frIncoming + ' Friend Requests'}</span>${Ico('M9 6l6 6-6 6', 16)}</button>`}
        <div class="noscroll" style=${S('display:flex;gap:12px;overflow-x:auto;margin:0 -18px;padding:2px 18px')}>
          <button onClick=${v.frOpenAdd} style=${S('flex:none;width:60px;display:flex;flex-direction:column;align-items:center;gap:5px;border:0;background:none;padding:0;color:#10183F;font-family:inherit;font-size:11.5px;font-weight:800;cursor:pointer')}><span style=${S('width:56px;height:56px;border-radius:50%;border:2px dashed rgba(16,24,63,.25);box-sizing:border-box;display:flex;align-items:center;justify-content:center')}>${Ico('M12 5v14M5 12h14', 20)}</span>Add</button>
          ${v.frPeople.map(f => html`<button key=${f.id} onClick=${f.open} style=${S('flex:none;width:60px;display:flex;flex-direction:column;align-items:center;gap:4px;border:0;background:none;padding:0;color:#10183F;font-family:inherit;font-size:11.5px;font-weight:800;cursor:pointer')}>${fsRing(f, 48)}<span style=${S('max-width:60px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap')}>${f.name}</span></button>`)}
        </div>
        <div role="tablist" aria-label="Show" style=${S('display:grid;grid-template-columns:1fr 1fr;gap:4px;padding:4px;border-radius:999px;background:#FFFFFF;border:1px solid rgba(16,24,63,.08)')}>${seg('feed', 'Activity')}${seg('people', 'Friends · ' + v.frCount)}</div>`}
      </div>
      <div style=${S('padding:16px 18px 18px;display:flex;flex-direction:column;gap:16px')}>
        ${v.frSetup ? Msg('One Setup Step', 'Friends need their tables in Supabase.\nRun supabase/friends.sql once, then reopen this.')
          : !v.frCount ? html`<div style=${S('border-radius:22px;background:#FFFFFF;border:1px solid rgba(16,24,63,.08);padding:18px;display:flex;flex-direction:column;gap:12px')}>
            <div style=${S('display:flex')}>${['#FF6B1A', '#F45FA0', '#1F9D6B', '#1B3DB8'].map((c, i) => html`<span key=${c} style=${S(`margin-left:${i ? -10 : 0}px;width:36px;height:36px;border-radius:50%;background:${c};border:3px solid #FFFFFF`)}></span>`)}</div>
            <div style=${S('font-size:18px;line-height:1.2;font-weight:900;color:#10183F')}>Spotted In Is Better With Friends</div>
            <div style=${S('font-size:13.5px;line-height:1.45;font-weight:600;color:#4A5275')}>See where they go, save their finds and plan lists together.</div>
            <button onClick=${me.invite} style=${S('height:42px;border-radius:999px;border:0;background:#FF6B1A;color:#FFFFFF;font-family:inherit;font-size:14px;font-weight:800;cursor:pointer')}>Share Your Invite Link</button>
            <button onClick=${v.frOpenAdd} style=${S('height:42px;border-radius:999px;border:1px solid rgba(16,24,63,.14);background:#FFFFFF;color:#10183F;font-family:inherit;font-size:14px;font-weight:800;cursor:pointer')}>Find By Username</button></div>`
          : v.frTab === 'feed' ? html`${trending}${v.frFeedEmpty ? html`<div style=${S('font-size:14px;line-height:1.45;font-weight:600;color:#4A5275;padding:2px')}>${Lines(v.frFeedEmpty)}</div>`
            : v.frGroups.map(g => html`<div key=${g.label} style=${S('display:flex;flex-direction:column;gap:10px')}>${fsHead(tl(g.label))}${g.items.map(card)}</div>`)}`
          : html`<div style=${S('display:flex;flex-direction:column;gap:8px')}>
            ${v.frPeople.map((f, i) => html`<button key=${f.id} class="fp-row" onClick=${f.open} style=${S(`animation-delay:${Math.min(i, 8) * 45}ms;border-radius:20px;background:#FFFFFF;border:1px solid rgba(16,24,63,.08);padding:10px 12px;display:flex;align-items:center;gap:12px;color:#10183F;font-family:inherit;cursor:pointer;text-align:left`)}>${fsRing(f, 40)}
              <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:4px')}><span style=${S('font-size:15px;font-weight:900')}>${f.name}</span><span style=${S('font-size:12px;font-weight:600;color:#4A5275;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${f.last ? 'Active ' + f.last : f.sub}</span>
                ${(f.cols.length > 0 || f.common > 0) && html`<span style=${S('display:flex;align-items:center;gap:8px')}>${f.cols.length > 0 && html`<span style=${S('display:flex;gap:2px')}>${f.cols.map((c, j) => html`<span key=${j} style=${S(`width:14px;height:4px;border-radius:2px;background:${c}`)}></span>`)}</span>`}${f.common > 0 && html`<span style=${S('font-size:11px;font-weight:800;color:#1F9D6B')}>${f.common} In Common</span>`}</span>`}</span>${Ico('M9 6l6 6-6 6', 16)}</button>`)}
            <button onClick=${v.frOpenAdd} style=${S('height:46px;border-radius:18px;border:2px dashed rgba(16,24,63,.2);background:transparent;color:#10183F;font-family:inherit;font-size:14px;font-weight:800;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:6px')}>${Ico('M12 5v14M5 12h14', 16)}Add A Friend</button></div>`}
      </div></div>
      <div style=${S(`flex:none;padding:10px 18px ${B(18)};border-top:1px solid rgba(16,24,63,.08);display:flex;flex-direction:column;gap:4px;background:#FFF3DF`)}>
        ${!v.frSetup && html`<button onClick=${v.frOpenSee} style=${S('height:44px;border:0;background:none;padding:0;display:flex;align-items:center;gap:10px;color:#1B3DB8;font-family:inherit;cursor:pointer;text-align:left')}>${Ico(EYE_I, 18)}<span style=${S('flex:1;display:flex;flex-direction:column')}><span style=${S('font-size:14px;font-weight:800')}>What My Friends See</span><span style=${S('font-size:12px;font-weight:600;color:#4A5275')}>${v.frSeeLabel}</span></span>${Ico('M9 6l6 6-6 6', 16)}</button>`}
        <button onClick=${v.frOpenAcct} style=${S('height:48px;border:0;background:none;padding:0;display:flex;align-items:center;gap:10px;color:#10183F;font-family:inherit;cursor:pointer;text-align:left')}>${Avatar(v.avatarSrc, v.avatarInitial, 32, '#1B3DB8')}<span style=${S('flex:1;font-size:14px;font-weight:800')}>Your Account</span>${Ico('M9 6l6 6-6 6', 16)}</button>
      </div>
    </aside>`;
  if (docked) return panel;
  return html`<div ref=${dragLeft(v.frClose)} onClick=${v.frClose} class="fr-anim" style=${S('position:absolute;inset:0;z-index:1040;background:rgba(16,24,63,.18);animation:frFade .2s ease')}>${panel}</div>`;
}
function FriendsDrawer(v, docked) {
  if (fdVar() !== 'old') return FriendsSocial(v, docked);
  const seg = (k, label) => html`<button role="tab" aria-selected=${v.frTab === k} onClick=${() => v.frSetTab(k)} style=${S(`height:34px;border:0;border-radius:999px;font-family:inherit;font-size:13px;cursor:pointer;${v.frTab === k ? 'background:#FFFFFF;font-weight:800;color:#10183F;box-shadow:0 3px 8px rgba(16,24,63,.1)' : 'background:transparent;font-weight:700;color:#4A5275'}`)}>${label}</button>`;
  // Docked (web app on a wide screen): the same panel, always open on the left, with no backdrop.
  const panel = html`
    <aside aria-label="Your Friends" class=${docked ? '' : 'fr-anim'} onClick=${e => e.stopPropagation()} style=${S(docked ? `position:absolute;right:20px;top:20px;bottom:20px;width:300px;z-index:820;border-radius:32px;overflow:hidden;${FR_GLASS};border:1px solid rgba(255,255,255,.9);display:flex;flex-direction:column;--st:4px` : `position:absolute;left:0;top:0;bottom:0;width:min(86%,340px);border-radius:0 34px 34px 0;overflow:hidden;${FR_GLASS};display:flex;flex-direction:column;animation:frIn .28s cubic-bezier(.2,.9,.3,1)`)}>
      <div style=${S(`flex:none;padding:${T(58)} 18px 0;display:flex;flex-direction:column;gap:14px`)}>
        <div style=${S('display:flex;align-items:center;justify-content:space-between;gap:10px')}>
          ${frH('Your', 'Friends')}
          <span style=${S('position:relative;display:flex')}>${frRound(ADDP_I, 'Add A Friend', v.frOpenAdd, '#FF6B1A', '#FFFFFF')}${v.frIncoming > 0 && html`<span aria-hidden="true" style=${S('position:absolute;right:-3px;top:-3px;min-width:18px;height:18px;padding:0 5px;box-sizing:border-box;border-radius:999px;background:#E8242C;color:#fff;border:2px solid #FFF3DF;font-size:10px;font-weight:900;display:flex;align-items:center;justify-content:center')}>${v.frIncoming}</span>`}</span>
        </div>
        ${v.frSetup ? '' : html`
        ${v.frIncoming > 0 && html`<button onClick=${v.frOpenAdd} style=${S(`${FR_CARD};height:46px;border-radius:16px;padding:0 14px;display:flex;align-items:center;gap:10px;color:#10183F;font-family:inherit;font-size:14px;font-weight:800;cursor:pointer;text-align:left`)}><span style=${S('width:9px;height:9px;border-radius:50%;background:#E8242C')}></span><span style=${S('flex:1')}>${v.frIncoming === 1 ? '1 Friend Request' : v.frIncoming + ' Friend Requests'}</span>${Ico('M9 6l6 6-6 6', 16)}</button>`}
        ${v.frCount > 0 && html`<div class="noscroll" style=${S('display:flex;gap:12px;overflow-x:auto;margin:0 -18px;padding:2px 18px')}>
          ${v.frPeople.map(f => html`<button key=${f.id} onClick=${f.open} style=${S('flex:none;width:52px;display:flex;flex-direction:column;align-items:center;gap:5px;border:0;background:none;padding:0;color:#10183F;font-family:inherit;font-size:11px;font-weight:800;cursor:pointer')}>${Avatar(f.src, f.initial, 48, f.bg, 'border:2px solid #FFFFFF')}<span style=${S('max-width:52px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap')}>${f.name}</span></button>`)}
        </div>`}
        <div role="tablist" aria-label="Show" style=${S('display:grid;grid-template-columns:1fr 1fr;gap:4px;padding:4px;border-radius:999px;background:rgba(255,255,255,.4);border:1px solid rgba(255,255,255,.7)')}>${seg('feed', 'Activity')}${seg('people', 'Friends · ' + v.frCount)}</div>`}
      </div>
      <div class="noscroll" style=${S('flex:1;min-height:0;overflow-y:auto;padding:14px 18px 14px;display:flex;flex-direction:column;gap:14px')}>
        ${v.frSetup ? Msg('One Setup Step', 'Friends need their tables in Supabase.\nRun supabase/friends.sql once, then reopen this.') : v.frTab === 'feed' ? (v.frFeedEmpty ? html`
          <div style=${S('display:flex;flex-direction:column;align-items:flex-start;gap:12px;padding:6px 2px')}><div style=${S('font-size:14px;line-height:1.45;font-weight:600;color:#3C4466')}>${Lines(v.frFeedEmpty)}</div>${!v.frCount && html`<button onClick=${v.frOpenAdd} style=${S('height:40px;padding:0 16px;border-radius:999px;border:0;background:#FF6B1A;color:#fff;font-family:inherit;font-size:14px;font-weight:800;cursor:pointer;box-shadow:0 4px 10px rgba(255,107,26,.3)')}>Add A Friend</button>`}</div>`
          : v.frGroups.map(g => html`<div key=${g.label} style=${S('display:flex;flex-direction:column;gap:10px')}>${frMono(g.label)}
            ${g.items.map(x => html`<div key=${x.key} style=${S(`display:flex;gap:11px;align-items:flex-start;padding:10px;border-radius:18px;${FR_CARD}`)}>
              <button onClick=${x.open} aria-label=${'Open ' + x.who.name + '’s Profile'} style=${S('flex:none;border:0;background:none;padding:0;cursor:pointer')}>${Avatar(x.who.src, x.who.initial, 38, x.who.bg, 'border:2px solid #FFFFFF')}</button>
              <div style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:3px')}>
                <div style=${S('font-size:14px;line-height:1.3;color:#10183F')}><b style=${S('font-weight:900')}>${x.who.name}</b> ${x.verb} <b style=${S('font-weight:900;font-style:italic')}>${x.name}</b></div>
                <div style=${S('font-size:12px;font-weight:600;color:#4A5275')}>${x.sub}</div>
                ${x.dish && html`<div style=${S('font-size:12px;font-weight:700;color:#10183F')}>Get the ${x.dish.toLowerCase()}.</div>`}
                <div style=${S('margin-top:3px')}>${frSaveBtn(x)}</div>
              </div>
              ${frThumb(x, 48)}
            </div>`)}</div>`))
        : html`<div style=${S('display:flex;flex-direction:column;gap:8px')}>
            ${v.frPeople.map(f => html`<button key=${f.id} onClick=${f.open} style=${S(`${FR_CARD};border-radius:18px;padding:10px 12px;display:flex;align-items:center;gap:12px;color:#10183F;font-family:inherit;cursor:pointer;text-align:left`)}>${Avatar(f.src, f.initial, 40, f.bg)}<span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:2px')}><span style=${S('font-size:15px;font-weight:900')}>${f.name}</span><span style=${S('font-size:12px;font-weight:600;color:#4A5275')}>${f.sub}</span></span>${Ico('M9 6l6 6-6 6', 16)}</button>`)}
            <button onClick=${v.frOpenAdd} style=${S('height:46px;border-radius:18px;border:2px dashed rgba(16,24,63,.2);background:transparent;color:#10183F;font-family:inherit;font-size:14px;font-weight:800;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:6px')}>${Ico('M12 5v14M5 12h14', 16)}Add A Friend</button>
          </div>`}
      </div>
      <div style=${S(`flex:none;padding:10px 18px ${B(18)};border-top:1px solid rgba(16,24,63,.08);display:flex;flex-direction:column;gap:4px`)}>
        ${!v.frSetup && html`<button onClick=${v.frOpenSee} style=${S('height:44px;border:0;background:none;padding:0;display:flex;align-items:center;gap:10px;color:#1B3DB8;font-family:inherit;cursor:pointer;text-align:left')}>${Ico(EYE_I, 18)}<span style=${S('flex:1;display:flex;flex-direction:column')}><span style=${S('font-size:14px;font-weight:800')}>What My Friends See</span><span style=${S('font-size:11.5px;font-weight:600;color:#4A5275')}>${v.frSeeLabel}</span></span></button>`}
        <button onClick=${v.frOpenAcct} style=${S('height:48px;border:0;background:none;padding:0;display:flex;align-items:center;gap:10px;color:#10183F;font-family:inherit;cursor:pointer;text-align:left')}>${Avatar(v.avatarSrc, v.avatarInitial, 32, '#1B3DB8')}<span style=${S('flex:1;font-size:14px;font-weight:800')}>Your Account</span>${Ico('M9 6l6 6-6 6', 16)}</button>
      </div>
    </aside>`;
  if (docked) return panel;
  return html`
  <div ref=${dragLeft(v.frClose)} onClick=${v.frClose} class="fr-anim" style=${S('position:absolute;inset:0;z-index:1040;background:rgba(16,24,63,.12);animation:frFade .2s ease')}>${panel}</div>`;
}

// A friend's profile (design E · Glass HUD): a deep navy glass panel over the map in both themes, with mono readouts.
// Counts tick up on open and jump to their tab, the tab thumb slides, category chips filter the spots, a spot opens
// to show its details, a shared list draws as a line with its spots as stops, and dragging the top down closes it.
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

function FriendProfile(v) {
  const fv = fpVar(); // design options (J is the mix); the rest are removed once one is picked
  if (fv === 'G') return FriendProfileG(v); if (fv === 'H') return FriendProfileH(v); if (fv === 'I') return FriendProfileI(v); if (fv === 'J') return FriendProfileJ(v);
  const p = v.frProf, tabI = Math.max(0, p.tabs.findIndex(t => t.on));
  const statTab = ['saved', 'been', 'lists'];
  const save = x => x.mine ? html`<span style=${S('flex:none;height:30px;font-size:12px;font-weight:800;color:#52C496;display:inline-flex;align-items:center;gap:4px;animation:fpPop .3s cubic-bezier(.3,1.6,.5,1)')}>${Ico('M5 12l5 5 9-10', 13, '#52C496', 2.8)}On Map</span>`
    : html`<button class="lg" onClick=${e => { e.stopPropagation(); x.save(e); }} aria-label=${'Save ' + x.name + ' To My Map'} style=${S('flex:none;height:30px;padding:0 12px;border-radius:999px;border:1px solid rgba(255,255,255,.28);background:rgba(232,236,252,.08);color:#FFFFFF;font-family:inherit;font-size:12.5px;font-weight:800;cursor:pointer;display:inline-flex;align-items:center;gap:4px')}>${Ico('M12 5v14M5 12h14', 12, '#FFFFFF', 2.8)}Save</button>`;
    const row = (x, i, col) => html`<div key=${x.key} class="fp-row" style=${S(`border-top:1px solid rgba(255,255,255,.1);animation-delay:${Math.min(i, 12) * 35}ms`)}>
    <div role="button" tabindex="0" aria-label=${'Open ' + x.name} onClick=${() => p.toggleSpot(x.key)} onKeyDown=${e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); p.toggleSpot(x.key); } }} style=${S('min-height:62px;padding:8px 0;display:flex;align-items:center;gap:11px;cursor:pointer')}>
      <span style=${S(`flex:none;width:24px;${MONO};font-size:12px;font-weight:700;color:${col || '#FF8A4C'}`)}>${String(i + 1).padStart(2, '0')}</span>
      <span style=${S(`position:relative;overflow:hidden;flex:none;width:44px;height:44px;border-radius:12px;background:${x.col}40;color:#FFFFFF;display:flex;align-items:center;justify-content:center`)}>${CatIcon(x.emoji, 19, '#FFFFFF')}${Photo(x.img)}</span>
      <div style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:3px')}><span style=${S('font-size:15px;font-weight:800;color:#FFFFFF;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${x.name}</span>${fpMono(x.sub.toUpperCase())}</div>
      ${save(x)}
    </div></div>`;
  const chip = (k, label, n, col) => { const on = p.cat === k; return html`<button key=${k || 'all'} class="lg" onClick=${() => p.pickCat(k)} aria-pressed=${on} style=${S(`flex:none;height:32px;padding:0 12px;border-radius:999px;border:1px solid ${on ? 'rgba(255,255,255,.5)' : 'rgba(255,255,255,.14)'};background:${on ? 'rgba(232,236,252,.18)' : 'rgba(232,236,252,.05)'};color:${on ? '#FFFFFF' : 'rgba(255,255,255,.75)'};font-family:inherit;font-size:12.5px;font-weight:800;cursor:pointer;display:inline-flex;align-items:center;gap:6px;white-space:nowrap`)}>${col && html`<span style=${S(`width:8px;height:8px;border-radius:50%;background:${col}`)}></span>`}${label}<span style=${S(`${MONO};font-size:10.5px;opacity:.65`)}>${n}</span></button>`; };
  return html`
  <section role="dialog" aria-modal="true" aria-label=${p.name + '’s Profile'} class="fr-anim" style=${S('position:absolute;inset:0;z-index:1045;display:flex;flex-direction:column;animation:frFade .2s ease;background:rgba(5,9,30,.3);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)')}>
    <div data-sheet style=${S(`flex:1;min-height:0;width:calc(100% - 20px);max-width:560px;box-sizing:border-box;align-self:center;margin:${T(50)} 0 ${B(10)};${LQ_DARK};border-radius:30px;display:flex;flex-direction:column;overflow:hidden;color:#FFFFFF;transition:transform .3s cubic-bezier(.2,.9,.3,1);animation:fpUp .32s cubic-bezier(.2,.9,.3,1)`)}>
      <div ref=${dragHandle(p.back, null)} style=${S('flex:none;padding:8px 16px 0;display:flex;flex-direction:column;gap:12px;touch-action:none')}>
        <div aria-hidden="true" style=${S('align-self:center;width:38px;height:5px;border-radius:3px;background:rgba(232,236,252,.28)')}></div>
        <div style=${S('display:flex;align-items:center;justify-content:space-between')}>
          <span style=${S('display:flex;align-items:center;gap:7px')}><span class="fp-live" style=${S(`width:7px;height:7px;border-radius:50%;background:${p.sharing ? '#52C496' : '#8A8FA8'}`)}></span>${fpMono(!p.sharing ? 'NOT SHARING SPOTS' : p.onlyBeen ? 'SHARING BEEN THERE' : 'SHARING ALL SPOTS', p.sharing ? '#52C496' : FP_DIM)}</span>
          <button class="lg" onClick=${p.back} aria-label=${'Close ' + p.name + '’s Profile'} style=${S('width:40px;height:40px;border-radius:50%;border:1px solid rgba(255,255,255,.22);background:rgba(232,236,252,.1);color:#FFFFFF;display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0;box-shadow:inset 0 1px 0 rgba(255,255,255,.25)')}>${Ico('M6 6l12 12 M18 6L6 18', 16, '#FFFFFF', 2.6)}</button>
        </div>
        <div style=${S('display:flex;align-items:center;gap:14px')}>
          ${Avatar(p.src, p.initial, 62, p.bg, 'border:1.5px solid rgba(255,255,255,.6)')}
          <div style=${S('min-width:0;display:flex;flex-direction:column;gap:4px')}>
            <h2 style=${S('margin:0;font-size:30px;line-height:1;letter-spacing:-.8px;font-weight:900;color:#FFFFFF;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${p.name}</h2>
            <span style=${S('display:flex;gap:10px;align-items:center;flex-wrap:wrap')}>${p.handle && html`<span style=${S('font-size:14px;font-weight:700;color:#FFC425')}>${p.handle}</span>`}${p.since && fpMono('SINCE ' + p.since.toUpperCase())}</span>
          </div>
        </div>
        <div style=${S('display:grid;grid-template-columns:repeat(3,minmax(0,1fr));border-top:1px solid rgba(255,255,255,.12);border-bottom:1px solid rgba(255,255,255,.12)')}>
          ${p.counts.map(([n, l], i) => { const on = p.tab === statTab[i]; return html`<button key=${l} onClick=${() => p.tabs[[1, 2, 0][i]].pick()} aria-label=${n + ' ' + l + ': Show'} style=${S(`position:relative;padding:12px 0 12px ${i ? 12 : 0}px;border:0;${i ? 'border-left:1px solid rgba(255,255,255,.12);' : ''}background:transparent;color:#FFFFFF;font-family:inherit;text-align:left;cursor:pointer;display:flex;flex-direction:column;gap:5px`)}>
            <span ref=${fpCount(n)} style=${S(`${MONO};font-size:26px;line-height:1;font-weight:700;color:${on ? '#FFFFFF' : 'rgba(255,255,255,.72)'}`)}>${String(n).padStart(2, '0')}</span>${fpMono(l, on ? '#FF8A4C' : FP_DIM)}
            <span aria-hidden="true" style=${S(`position:absolute;left:${i ? 12 : 0}px;bottom:-1px;height:2px;width:${on ? 28 : 0}px;background:#FF8A4C;transition:width .25s ease`)}></span></button>`; })}
        </div>
        <div role="tablist" aria-label=${p.name + '’s Places'} style=${S('position:relative;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));padding:4px;border-radius:14px;background:rgba(0,0,0,.22);border:1px solid rgba(255,255,255,.1)')}>
          <span aria-hidden="true" style=${S(`position:absolute;top:4px;bottom:4px;left:4px;width:calc((100% - 8px) / 3);border-radius:10px;background:rgba(232,236,252,.16);box-shadow:inset 0 1px 0 rgba(255,255,255,.25);transform:translateX(${tabI * 100}%);transition:transform .35s cubic-bezier(.3,1.3,.5,1)`)}></span>
          ${p.tabs.map(t => html`<button key=${t.key} role="tab" aria-selected=${t.on} onClick=${t.pick} style=${S(`position:relative;height:36px;border:0;border-radius:10px;font-family:inherit;font-size:13.5px;font-weight:800;cursor:pointer;background:transparent;transition:color .2s;color:${t.on ? '#FFFFFF' : 'rgba(255,255,255,.6)'}`)}>${t.label}</button>`)}
        </div>
      </div>
      <div class="noscroll" style=${S('flex:1;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:10px 16px 18px;display:flex;flex-direction:column;gap:4px')}>
        ${p.tab !== 'lists' && p.cats.length > 1 && html`<div class="noscroll" style=${S('display:flex;gap:6px;overflow-x:auto;margin:0 -16px 8px;padding:2px 16px')}>${chip('', 'All', p.total)}${p.cats.map(c => chip(c.key, c.name, c.n, c.col))}</div>`}
        <div key=${p.tab + '|' + p.cat} style=${S('display:flex;flex-direction:column')}>
        ${p.empty ? html`<div style=${S('padding:16px 0;font-size:14px;font-weight:600;color:rgba(255,255,255,.7)')}>${p.empty}</div>` : p.tab === 'lists' ? p.lists.map((l, li) => html`<div key=${l.key} class="fp-row" style=${S(`animation-delay:${li * 40}ms`)}>
            <button onClick=${l.toggle} aria-expanded=${l.open} style=${S('width:100%;min-height:58px;padding:8px 0;display:flex;align-items:center;gap:12px;border:0;border-top:1px solid rgba(255,255,255,.1);background:transparent;font-family:inherit;text-align:left;color:#FFFFFF;cursor:pointer')}>
              <span style=${S(`flex:none;width:28px;height:28px;border-radius:50%;background:${l.bg};color:${l.fg};font-size:13px;font-weight:900;display:flex;align-items:center;justify-content:center;transition:transform .25s;transform:scale(${l.open ? 1.12 : 1})`)}>${l.code[0]}</span>
              <span style=${S('flex:1;min-width:0;font-size:15.5px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${l.name}</span>${fpMono(l.n + (l.n === 1 ? ' STOP' : ' STOPS'))}
              <span style=${S(`display:flex;transition:transform .25s;transform:rotate(${l.open ? 180 : 0}deg)`)}>${Ico('M6 9l6 6 6-6', 16, '#FFFFFF', 2.4)}</span></button>
            ${l.open && html`<div style=${S('position:relative;margin-left:13px;padding-left:15px')}><span aria-hidden="true" style=${S(`position:absolute;left:0;top:0;bottom:0;width:3px;border-radius:2px;background:${l.bg};transform-origin:top;animation:fpLine .45s cubic-bezier(.3,.9,.4,1)`)}></span>${l.stops.map((x, i) => row(x, i, l.bg))}</div>`}</div>`)
          : p.spots.map((x, i) => row(x, i))}
        </div>
        <div style=${S('display:flex;align-items:center;gap:8px;padding:12px 0 4px;border-top:1px solid rgba(255,255,255,.1);color:rgba(255,255,255,.6);font-size:12.5px;font-weight:600')}>${Ico(LOCK_I, 14, 'rgba(255,255,255,.6)')}${p.name} chose what you see here.</div>
        <button class="lg" onClick=${p.confirm ? p.remove : p.askRemove} style=${S(`margin-top:8px;height:46px;flex:none;border-radius:14px;border:1px solid ${p.confirm ? '#E8242C' : 'rgba(255,107,107,.45)'};background:${p.confirm ? '#E8242C' : 'rgba(232,36,44,.12)'};color:${p.confirm ? '#FFFFFF' : '#FF8A8A'};font-family:inherit;font-size:14px;font-weight:800;cursor:pointer`)}>${p.confirm ? 'Tap Again To Remove ' + p.name : 'Remove Friend'}</button>
        ${p.confirm && html`<button onClick=${p.cancelRemove} style=${S('height:40px;flex:none;border:0;background:transparent;color:rgba(255,255,255,.7);font-family:inherit;font-size:13.5px;font-weight:800;cursor:pointer')}>Keep ${p.name}</button>`}
      </div>
    </div>
    ${p.sheet && FriendSpotSheet(p, p.sheet)}
  </section>`;
}

// A friend's spot, opened from their profile: the photo, what it is, where it is and what to get, like a card in
// Explore, in the same navy glass. Save puts it on your map; if it's already there, View On My Map opens yours.
function FriendSpotSheet(p, x) {
  const words = String(x.name || '').trim().split(/\s+/), split = words.length > 1 && x.name.length > 8;
  const cell = (big, label, extra) => html`<div style=${S(`min-width:0;padding:0 12px;display:flex;flex-direction:column;gap:6px;${extra || ''}`)}>${big}${fpMono(label)}</div>`;
  const num = t => html`<span style=${S(`${MONO};font-size:22px;line-height:1;font-weight:700;color:#FFFFFF;white-space:nowrap`)}>${t}</span>`;
  const act = (label, d, onClick, primary, full) => html`<button class="lg" onClick=${onClick} style=${S(`${full ? 'flex:none;width:100%' : 'flex:1'};min-width:0;height:48px;border-radius:14px;border:1px solid ${primary ? '#FF6B1A' : 'rgba(255,255,255,.22)'};background:${primary ? '#FF6B1A' : 'rgba(232,236,252,.08)'};color:#FFFFFF;font-family:inherit;font-size:14px;font-weight:800;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:7px;white-space:nowrap`)}>${Ico(d, 16, '#FFFFFF', 2.6)}${label}</button>`;
  return html`
  <div onClick=${x.close} style=${S('position:absolute;inset:0;z-index:2;background:rgba(5,9,30,.45);animation:frFade .2s ease;display:flex;flex-direction:column;justify-content:flex-end')}>
    <div data-sheet role="dialog" aria-modal="true" aria-label=${x.name} onClick=${e => e.stopPropagation()} style=${S(`width:calc(100% - 20px);max-width:560px;max-height:calc(100% - ${T(70)});box-sizing:border-box;align-self:center;margin-bottom:${B(10)};${LQ_DARK};background:linear-gradient(160deg,rgba(32,42,94,.94),rgba(14,20,51,.92));border-radius:30px;overflow:hidden;display:flex;flex-direction:column;color:#FFFFFF;transition:transform .3s cubic-bezier(.2,.9,.3,1);animation:fpUp .32s cubic-bezier(.2,.9,.3,1)`)}>
      <div class="noscroll" style=${S('overflow-y:auto;-webkit-overflow-scrolling:touch;padding:10px 10px 14px;display:flex;flex-direction:column;gap:14px')}>
        <div ref=${dragHandle(x.close, null)} style=${S(`position:relative;flex:none;height:210px;border-radius:22px;overflow:hidden;background:linear-gradient(150deg,${x.col}99,${x.col});display:flex;align-items:center;justify-content:center;touch-action:none`)}>
          <div aria-hidden="true" style=${S('position:absolute;inset:0;background-image:linear-gradient(rgba(255,255,255,.16) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.16) 1px,transparent 1px);background-size:24px 24px')}></div>
          <span style=${S('position:relative;opacity:.85')}>${CatIcon(x.emoji, 58, '#FFFFFF')}</span>
          ${Photo(x.img, x.name)}
          <div aria-hidden="true" style=${S('position:absolute;left:0;right:0;top:0;height:70px;background:linear-gradient(rgba(5,9,30,.45),rgba(5,9,30,0))')}></div>
          <span style=${S('position:absolute;left:50%;top:7px;transform:translateX(-50%);width:38px;height:5px;border-radius:3px;background:rgba(232,236,252,.6)')}></span>
          <span style=${S(`position:absolute;left:12px;top:14px;height:28px;padding:0 11px;border-radius:999px;display:flex;align-items:center;gap:6px;background:rgba(5,9,30,.55);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);border:1px solid rgba(255,255,255,.2);font-size:12px;font-weight:800;color:#FFFFFF`)}><span style=${S(`width:8px;height:8px;border-radius:50%;background:${x.col}`)}></span>${x.catName}</span>
          <button class="lg" onClick=${x.close} aria-label=${'Close ' + x.name} style=${S('position:absolute;right:10px;top:10px;width:38px;height:38px;border-radius:50%;border:1px solid rgba(255,255,255,.3);background:rgba(5,9,30,.55);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);color:#FFFFFF;display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0')}>${Ico('M6 6l12 12 M18 6L6 18', 15, '#FFFFFF', 2.6)}</button>
          ${x.img && html`<span style=${S('position:absolute;left:12px;bottom:10px;font-size:10.5px;font-weight:700;color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.5)')}>Photo From Google Maps</span>`}
        </div>
        <div style=${S('padding:0 6px;display:flex;flex-direction:column;gap:8px')}>
          ${fpMono([x.area, x.catName].filter(Boolean).join(' · ').toUpperCase())}
          <h2 style=${S('margin:0;font-size:38px;line-height:.95;font-weight:900;letter-spacing:-1.4px;color:#FFFFFF;overflow-wrap:anywhere')}>${split ? html`${words.slice(0, -1).join(' ')} <span style=${S('font-weight:300')}>${words[words.length - 1]}</span>` : x.name}</h2>
          <span style=${S('display:flex;align-items:center;gap:8px;font-size:13.5px;font-weight:800;color:' + (x.been ? '#52C496' : '#FFC425'))}><span style=${S('width:8px;height:8px;border-radius:50%;background:currentColor')}></span>${x.been ? p.name + ' Has Been Here' : p.name + ' Wants To Go'}${x.added ? html`<span style=${S(`${MONO};font-size:10px;letter-spacing:1px;color:${FP_DIM};font-weight:700`)}>· ADDED ${x.added.toUpperCase()} AGO</span>` : ''}</span>
        </div>
        <div style=${S('margin:0 6px;padding:12px 0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));border-top:1px solid rgba(255,255,255,.12);border-bottom:1px solid rgba(255,255,255,.12)')}>
          ${cell(x.station ? html`<span style=${S('display:flex;align-items:center;gap:6px;min-width:0')}><span style=${S('display:flex;gap:2px;flex:none')}>${x.station.routes.slice(0, 3).map(Bul)}</span>${num(x.station.walk.replace(' Min', '').replace(' Hr', 'h'))}</span>` : num('—'), x.station ? ('MIN WALK · ' + x.station.name).toUpperCase() : 'NEAREST STATION', 'padding-left:0')}
          ${cell(num(x.price || '—'), 'PRICE', 'border-left:1px solid rgba(255,255,255,.12)')}
        </div>
        ${x.note && html`<div style=${S('margin:0 6px;padding:12px 14px;border-radius:14px;background:rgba(0,0,0,.22);border:1px solid rgba(255,255,255,.1);display:flex;flex-direction:column;gap:6px')}>${fpMono(p.name.toUpperCase() + '’S NOTE', '#FFC425')}<span style=${S('font-size:14px;line-height:1.45;font-weight:600;color:#FFFFFF')}>${x.note}</span></div>`}
        ${x.order.length > 0 && html`<div style=${S('margin:0 6px;display:flex;flex-direction:column;gap:8px')}>${fpMono('WHAT TO GET')}<div style=${S('display:flex;flex-wrap:wrap;gap:6px')}>${x.order.map((d, i) => html`<span key=${i} style=${S('display:inline-flex;align-items:center;gap:6px;min-height:32px;padding:5px 12px;border-radius:999px;background:rgba(255,196,37,.16);border:1px solid rgba(255,196,37,.4);color:#FFFFFF;font-size:13.5px;font-weight:800')}>${i === 0 && html`<span style=${S('color:#FFC425')}>★</span>`}${d}</span>`)}</div></div>`}
        <div style=${S('margin:0 6px;display:flex;flex-direction:column;gap:8px')}>
          ${x.viewMine ? act('View On My Map', 'M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z M12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5', x.viewMine, true, true) : x.mine ? act('On Your Map', 'M5 12l5 5 9-10', () => {}, false, true) : act('Save To My Map', 'M12 5v14M5 12h14', x.save, true, true)}
          <div style=${S('display:flex;gap:8px')}>
            ${act('Google Maps', ARROW_NE, x.dirs)}
            ${x.source && act(x.source.label.replace('Added By Name', 'Source'), ARROW_NE, x.source.open)}
          </div>
        </div>
      </div>
    </div>
  </div>`;
}

// ---- Community options for a friend's profile (G, H, I). Drawn in light colors, so S() flips them for dark mode. ----
const fpVar = () => window.__fpv || (location.search.match(/[?&]fp=([EGHIJ])/) || [])[1] || 'J';
const FPL_BG = 'position:absolute;inset:0;z-index:1045;background:#FFF3DF;display:flex;flex-direction:column;animation:fpUp .3s cubic-bezier(.2,.9,.3,1)';
const fplSave = x => x.mine
  ? html`<span style=${S(`flex:none;display:inline-flex;align-items:center;gap:4px;height:30px;font-size:12.5px;font-weight:800;color:${inkOf('#1F9D6B')};animation:fpPop .3s cubic-bezier(.3,1.6,.5,1)`)}>${Ico('M5 12l5 5 9-10', 14, 'currentColor', 2.8)}On Map</span>`
  : html`<button class="lg" onClick=${e => { e.stopPropagation(); x.save(e); }} aria-label=${'Save ' + x.name + ' To My Map'} style=${S('flex:none;height:30px;padding:0 12px;border-radius:999px;border:0;background:#FF6B1A;color:#FFFFFF;font-family:inherit;font-size:12.5px;font-weight:800;cursor:pointer;display:inline-flex;align-items:center;gap:4px;white-space:nowrap')}>${Ico('M12 5v14M5 12h14', 12, '#FFFFFF', 3)}Save</button>`;
const fplThumb = (x, px, r) => html`<span style=${S(`position:relative;overflow:hidden;flex:none;width:${px}px;height:${px}px;border-radius:${r || 14}px;background:${x.col};color:#FFFFFF;display:flex;align-items:center;justify-content:center`)}>${CatIcon(x.emoji, Math.round(px * .42), '#FFFFFF')}${Photo(x.img)}</span>`;
const fplRow = (p, x, i) => html`<div key=${x.key} class="fp-row" role="button" tabindex="0" aria-label=${'Open ' + x.name} onClick=${() => p.toggleSpot(x.key)} onKeyDown=${e => { if (e.key === 'Enter') p.toggleSpot(x.key); }} style=${S(`min-height:64px;padding:8px 12px;display:flex;align-items:center;gap:12px;cursor:pointer;animation-delay:${Math.min(i, 12) * 35}ms;${i ? 'border-top:1px solid rgba(16,24,63,.07)' : ''}`)}>
  ${fplThumb(x, 46)}
  <div style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:3px')}><span style=${S('font-size:15px;font-weight:800;color:#10183F;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${x.name}</span><span style=${S('font-size:12.5px;font-weight:600;color:#4A5275;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${x.sub}</span></div>
  ${fplSave(x)}</div>`;
const fplCard = (kids, extra) => html`<div style=${S(`background:#FFFFFF;border:1px solid rgba(16,24,63,.08);border-radius:22px;overflow:hidden;${extra || ''}`)}>${kids}</div>`;
const fplHead = t => html`<div style=${S('display:flex;align-items:center;gap:8px;padding:0 4px')}><span style=${S('font-size:17px;font-weight:900;letter-spacing:-.3px;color:#10183F')}>${t}</span></div>`;
const fplClose = (p, light) => html`<button class="lg" onClick=${p.back} aria-label=${'Close ' + p.name + '’s Profile'} style=${S(`width:42px;height:42px;flex:none;border-radius:50%;border:0;background:${light ? '#FFFFFF' : 'rgba(16,24,63,.08)'};color:#10183F;display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0;box-shadow:0 4px 12px rgba(16,24,63,.12)`)}>${Ico('M6 6l12 12 M18 6L6 18', 17, '#10183F', 2.6)}</button>`;
const fplTabs = (p, col) => { const i = Math.max(0, p.tabs.findIndex(t => t.on)); return html`<div role="tablist" aria-label=${p.name + '’s Places'} style=${S('position:relative;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));padding:4px;border-radius:999px;background:#FFFFFF;border:1px solid rgba(16,24,63,.08)')}>
  <span aria-hidden="true" style=${S(`position:absolute;top:4px;bottom:4px;left:4px;width:calc((100% - 8px) / 3);border-radius:999px;background:${col || '#10183F'};transform:translateX(${i * 100}%);transition:transform .35s cubic-bezier(.3,1.3,.5,1)`)}></span>
  ${p.tabs.map(t => html`<button key=${t.key} role="tab" aria-selected=${t.on} onClick=${t.pick} style=${S(`position:relative;height:38px;border:0;border-radius:999px;background:transparent;font-family:inherit;font-size:13.5px;font-weight:800;cursor:pointer;transition:color .2s;color:${t.on ? '#FFFFFF' : '#4A5275'}`)}>${t.label}</button>`)}</div>`; };
const fplChips = p => p.tab !== 'lists' && p.cats.length > 1 && html`<div class="noscroll" style=${S('display:flex;gap:6px;overflow-x:auto;margin:0 -16px;padding:2px 16px')}>
  ${[{ key: '', name: 'All', n: p.total, col: '#10183F' }, ...p.cats].map(c => { const on = p.cat === c.key; return html`<button key=${c.key || 'all'} class="lg" onClick=${() => p.pickCat(c.key)} aria-pressed=${on} style=${S(`flex:none;height:34px;padding:0 13px;border-radius:999px;border:${on ? '0' : '1px solid rgba(16,24,63,.1)'};background:${on ? c.col : '#FFFFFF'};color:${on ? '#FFFFFF' : '#10183F'};font-family:inherit;font-size:13px;font-weight:800;cursor:pointer;display:inline-flex;align-items:center;gap:6px;white-space:nowrap`)}>${!on && c.key && html`<span style=${S(`width:8px;height:8px;border-radius:50%;background:${c.col}`)}></span>`}${c.name}<span style=${S(`${MONO};font-size:10.5px;opacity:.7`)}>${c.n}</span></button>`; })}</div>`;
// Share back: tells you what they share with you and what you share with them, with one tap to change yours.
const fplShare = (v, p, col) => { const mine = p.myMode, them = !p.sharing ? 'nothing yet' : p.onlyBeen ? 'the places they’ve been' : 'all their spots';
  const done = mine === 'all';
  return html`<div style=${S(`border-radius:22px;padding:14px;display:flex;align-items:center;gap:12px;background:${done ? tintOf('#1F9D6B') : tintOf(col || '#FF6B1A')};border:1.5px ${done ? 'solid' : 'dashed'} ${done ? 'rgba(31,157,107,.35)' : 'rgba(255,107,26,.45)'}`)}>
    <span style=${S(`width:40px;height:40px;flex:none;border-radius:12px;background:${done ? '#1F9D6B' : (col || '#FF6B1A')};color:#FFFFFF;display:flex;align-items:center;justify-content:center`)}>${Ico(done ? 'M5 12l5 5 9-10' : 'M4 12v7h16v-7 M12 3v12 M7 8l5-5 5 5', 19, '#FFFFFF', 2.6)}</span>
    <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:2px')}><span style=${S('font-size:14.5px;font-weight:900;color:#10183F')}>${done ? 'You’re Sharing Everything' : 'Share Back With ' + p.name}</span><span style=${S('font-size:12.5px;font-weight:600;color:#4A5275;line-height:1.35')}>${p.name} shares ${them} with you.${done ? '' : mine === 'been' ? ' You share where you’ve been.' : ' You don’t share anything yet.'}</span></span>
    ${!done && html`<button class="lg" onClick=${v.frOpenSee} style=${S(`flex:none;height:36px;padding:0 14px;border-radius:999px;border:0;background:#10183F;color:#FFFFFF;font-family:inherit;font-size:13px;font-weight:800;cursor:pointer`)}>Share</button>`}
  </div>`; };
const fplCommon = (v, p) => p.common.length > 0 && html`<div style=${S('display:flex;flex-direction:column;gap:8px')}>
  <div style=${S('display:flex;align-items:center;gap:8px;padding:0 4px')}><span style=${S('display:flex')}>${Avatar(p.src, p.initial, 24, p.bg, 'border:2px solid #FFF3DF')}<span style=${S('margin-left:-8px;display:flex')}>${Avatar(v.avatarSrc, v.avatarInitial, 24, '#FF6B1A', 'border:2px solid #FFF3DF')}</span></span><span style=${S('font-size:14px;font-weight:800;color:#10183F')}>You Both Saved ${p.common.length}</span></div>
  <div class="noscroll" style=${S('display:flex;gap:8px;overflow-x:auto;margin:0 -16px;padding:0 16px 2px')}>${p.common.map(x => html`<button key=${x.key} onClick=${() => p.toggleSpot(x.key)} style=${S('flex:none;display:flex;align-items:center;gap:8px;height:44px;padding:0 14px 0 5px;border-radius:999px;border:1px solid rgba(16,24,63,.08);background:#FFFFFF;font-family:inherit;cursor:pointer;color:#10183F')}>${fplThumb(x, 34, 17)}<span style=${S('font-size:13.5px;font-weight:800;white-space:nowrap')}>${x.name}</span></button>`)}</div></div>`;
const fplBody = (p, listCard, spotGrid) => html`<div key=${p.tab + '|' + p.cat} style=${S('display:flex;flex-direction:column;gap:10px')}>
  ${p.empty ? fplCard(html`<div style=${S('padding:18px;font-size:14px;font-weight:600;color:#4A5275')}>${p.empty}</div>`)
    : p.tab === 'lists' ? p.lists.map((l, i) => listCard(l, i)) : spotGrid ? spotGrid(p.spots) : fplCard(p.spots.map((x, i) => fplRow(p, x, i)))}</div>`;
const fplFoot = p => html`
  <div style=${S('display:flex;align-items:center;gap:8px;padding:4px;color:#4A5275;font-size:12.5px;font-weight:600')}>${Ico(LOCK_I, 14)}${p.name} chose what you see here.</div>
  <button onClick=${p.confirm ? p.remove : p.askRemove} style=${S(`height:44px;flex:none;border-radius:14px;border:${p.confirm ? '0' : '1px solid rgba(232,36,44,.3)'};background:${p.confirm ? '#E8242C' : 'transparent'};color:${p.confirm ? '#FFFFFF' : '#E8242C'};font-family:inherit;font-size:14px;font-weight:800;cursor:pointer`)}>${p.confirm ? 'Tap Again To Remove ' + p.name : 'Remove Friend'}</button>
  ${p.confirm && html`<button onClick=${p.cancelRemove} style=${S('height:38px;flex:none;border:0;background:transparent;color:#4A5275;font-family:inherit;font-size:13.5px;font-weight:800;cursor:pointer')}>Keep ${p.name}</button>`}`;
// A shared list as a colored pass, like the Lists tab: big code, name, a row of stop dots; tap to see the stops.
const fplPass = p => (l, i) => html`<div key=${l.key} class="fp-row" style=${S(`animation-delay:${i * 50}ms;display:flex;flex-direction:column;gap:8px`)}>
  <button class="lg" onClick=${l.toggle} aria-expanded=${l.open} style=${S(`position:relative;overflow:hidden;min-height:104px;border:0;border-radius:24px;padding:16px;background:${l.bg};color:${l.fg};font-family:inherit;text-align:left;cursor:pointer;display:flex;flex-direction:column;justify-content:space-between;gap:12px;box-shadow:0 10px 22px rgba(16,24,63,.14)`)}>
    <span aria-hidden="true" style=${S(`position:absolute;right:-18px;top:-30px;${MONO};font-size:96px;font-weight:700;letter-spacing:-4px;opacity:.16;line-height:1`)}>${l.code}</span>
    <span style=${S('display:flex;align-items:center;justify-content:space-between;gap:10px')}><span style=${S(`${MONO};font-size:12px;font-weight:700;letter-spacing:1.6px;opacity:.85`)}>${l.code} · SHARED LIST</span>${Ico(l.open ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6', 18, 'currentColor', 2.6)}</span>
    <span style=${S('display:flex;flex-direction:column;gap:8px')}><span style=${S('font-size:22px;line-height:1.05;font-weight:900;letter-spacing:-.4px')}>${l.name}</span>
      <span style=${S('display:flex;align-items:center;gap:0')}>${Array.from({ length: Math.min(l.n, 8) }).map((_, j) => html`${j > 0 && html`<span style=${S('width:12px;height:3px;background:currentColor;opacity:.6')}></span>`}<span style=${S('width:10px;height:10px;border-radius:50%;border:2.5px solid currentColor;box-sizing:border-box')}></span>`)}<span style=${S('margin-left:10px;font-size:12.5px;font-weight:800;opacity:.9')}>${l.n} ${l.n === 1 ? 'Stop' : 'Stops'}</span></span></span>
  </button>
  ${l.open && fplCard(l.stops.map((x, j) => fplRow(p, x, j)))}</div>`;

// Option G · Color Pass: their color across the top with transit lines, colorful count tiles, lists as passes,
// spots as photo cards, plus what you have in common and a nudge to share back.
function FriendProfileG(v) {
  const p = v.frProf;
  const grid = xs => html`<div style=${S('display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px')}>${xs.map((x, i) => html`<div key=${x.key} class="fp-row" role="button" tabindex="0" onClick=${() => p.toggleSpot(x.key)} style=${S(`animation-delay:${Math.min(i, 10) * 40}ms;background:#FFFFFF;border:1px solid rgba(16,24,63,.08);border-radius:20px;overflow:hidden;display:flex;flex-direction:column;cursor:pointer`)}>
    <span style=${S(`position:relative;height:104px;background:${x.col};display:flex;align-items:center;justify-content:center;overflow:hidden`)}><span aria-hidden="true" style=${S('position:absolute;inset:0;background-image:linear-gradient(rgba(255,255,255,.18) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.18) 1px,transparent 1px);background-size:20px 20px')}></span>${CatIcon(x.emoji, 34, '#FFFFFF')}${Photo(x.img)}
      ${x.been && html`<span style=${S('position:absolute;left:8px;top:8px;height:22px;padding:0 8px;border-radius:999px;background:#FFFFFF;color:#16805A;font-size:11px;font-weight:900;display:flex;align-items:center;gap:3px')}>✓ Been</span>`}</span>
    <div style=${S('padding:10px 12px 12px;display:flex;flex-direction:column;gap:3px;flex:1')}><span style=${S('font-size:14.5px;font-weight:900;color:#10183F;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${x.name}</span><span style=${S('font-size:12px;font-weight:600;color:#4A5275;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${x.area || x.catName}</span><span style=${S('margin-top:8px;display:flex')}>${fplSave(x)}</span></div></div>`)}</div>`;
  const tiles = [['#FF6B1A', 0], ['#1F9D6B', 1], ['#1B3DB8', 2]];
  return html`
  <section role="dialog" aria-modal="true" aria-label=${p.name + '’s Profile'} class="fr-anim" style=${S(FPL_BG)}>
    <div class="noscroll" style=${S('flex:1;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch')}>
      <div style=${S(`position:relative;overflow:hidden;background:${p.bg};padding:${T(54)} 16px 58px`)}>
        <svg aria-hidden="true" viewBox="0 0 400 260" preserveAspectRatio="xMaxYMid slice" style=${S('position:absolute;inset:0;width:100%;height:100%;opacity:.9')}>${AC_LINE.map((c, i) => html`<path key=${c} d=${`M${230 + i * 22} -10 L${230 + i * 22} ${90 + i * 10} Q${230 + i * 22} ${130 + i * 12} ${270 + i * 22} ${150 + i * 12} L420 ${150 + i * 12}`} fill="none" stroke=${c} stroke-width="11" stroke-linecap="round"/>`)}${AC_LINE.map((c, i) => html`<circle key=${'s' + c} cx=${230 + i * 22} cy=${60 + i * 6} r="7" fill="#FFFFFF" stroke=${c} stroke-width="4"/>`)}</svg>
        <div style=${S('position:relative;display:flex;justify-content:flex-end')}>${fplClose(p, true)}</div>
        <div style=${S('position:relative;display:flex;flex-direction:column;gap:6px;margin-top:6px')}>
          ${Avatar(p.src, p.initial, 78, p.bg, 'border:4px solid #FFFFFF;box-shadow:0 8px 20px rgba(16,24,63,.2)')}
          <h2 style=${S('margin:8px 0 0;font-size:34px;line-height:1;letter-spacing:-1px;font-weight:900;color:#FFFFFF')}>${p.name}</h2>
          <span style=${S('display:flex;align-items:center;gap:8px;flex-wrap:wrap')}>${p.handle && html`<span style=${S('font-size:15px;font-weight:800;color:#FFFFFF;opacity:.92')}>${p.handle}</span>`}${p.since && html`<span style=${S('height:24px;padding:0 10px;border-radius:999px;background:rgba(255,255,255,.22);color:#FFFFFF;font-size:11.5px;font-weight:800;display:flex;align-items:center')}>Friends Since ${p.since}</span>`}</span>
        </div>
      </div>
      <div style=${S(`max-width:560px;margin:-40px auto 0;padding:0 16px ${B(28)};position:relative;display:flex;flex-direction:column;gap:14px`)}>
        <div style=${S('display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px')}>${p.counts.map(([n, l], i) => { const on = p.tab === ['saved', 'been', 'lists'][i]; return html`<button key=${l} class="lg" onClick=${() => p.tabs[[1, 2, 0][i]].pick()} style=${S(`border:0;border-radius:20px;padding:12px;background:${tiles[i][0]};color:#FFFFFF;font-family:inherit;text-align:left;cursor:pointer;display:flex;flex-direction:column;gap:4px;box-shadow:0 8px 18px rgba(16,24,63,.16);outline:${on ? '3px solid #10183F' : 'none'};outline-offset:2px`)}><span ref=${fpCount(n)} style=${S('font-size:28px;line-height:1;font-weight:900')}>${String(n).padStart(2, '0')}</span><span style=${S('font-size:12px;font-weight:800;opacity:.92')}>${l === 'SPOTS' ? 'Spots' : l === 'LISTS' ? 'Lists' : 'Been There'}</span></button>`; })}</div>
        ${fplShare(v, p)}
        ${fplCommon(v, p)}
        ${fplTabs(p, p.bg)}
        ${fplChips(p)}
        ${fplBody(p, fplPass(p), grid)}
        ${fplFoot(p)}
      </div>
    </div>
    ${p.sheet && FriendSpotSheet(p, p.sheet)}
  </section>`;
}

// Option H · Taste Profile: a ring around their photo shows what they save by category, a taste bar you can tap
// to filter, and their recent activity as a timeline of photo cards.
function FriendProfileH(v) {
  const p = v.frProf, tot = p.mix.reduce((a, m) => a + m.n, 0) || 1;
  let acc = 0; const ring = p.mix.length ? 'conic-gradient(' + p.mix.map(m => { const a = acc; acc += m.n / tot * 360; return `${m.col} ${a}deg ${acc - 2}deg,transparent ${acc - 2}deg ${acc}deg`; }).join(',') + ')' : '#E6E8F0';
  return html`
  <section role="dialog" aria-modal="true" aria-label=${p.name + '’s Profile'} class="fr-anim" style=${S(FPL_BG)}>
    <div class="noscroll" style=${S('flex:1;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch')}>
     <div style=${S(`max-width:560px;margin:0 auto;padding:${T(52)} 16px ${B(28)};display:flex;flex-direction:column;gap:16px`)}>
      <div style=${S('display:flex;justify-content:space-between;align-items:center')}><span style=${S(`${MONO};font-size:10.5px;font-weight:700;letter-spacing:1.3px;color:#4A5275`)}>FRIEND · ${p.since ? 'SINCE ' + p.since.toUpperCase() : ''}</span>${fplClose(p)}</div>
      <div style=${S('display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center')}>
        <span style=${S(`position:relative;width:120px;height:120px;border-radius:50%;background:${ring};display:flex;align-items:center;justify-content:center;animation:fpSpin .9s cubic-bezier(.2,.9,.3,1)`)}><span style=${S('width:104px;height:104px;border-radius:50%;background:#FFF3DF;display:flex;align-items:center;justify-content:center')}>${Avatar(p.src, p.initial, 92, p.bg)}</span></span>
        <h2 style=${S('margin:6px 0 0;font-size:32px;line-height:1;letter-spacing:-.9px;font-weight:900;color:#10183F')}>${p.name}</h2>
        ${p.handle && html`<span style=${S('font-size:14.5px;font-weight:800;color:#1B3DB8')}>${p.handle}</span>`}
        <div style=${S('display:flex;gap:18px;margin-top:4px')}>${p.counts.map(([n, l], i) => html`<button key=${l} onClick=${() => p.tabs[[1, 2, 0][i]].pick()} style=${S('border:0;background:none;padding:0;font-family:inherit;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:2px;color:#10183F')}><span ref=${fpCount(n)} style=${S('font-size:22px;font-weight:900;line-height:1')}>${n}</span><span style=${S(`font-size:12px;font-weight:700;color:${p.tab === ['saved', 'been', 'lists'][i] ? '#FF6B1A' : '#4A5275'}`)}>${l === 'SPOTS' ? 'Spots' : l === 'LISTS' ? 'Lists' : 'Been There'}</span></button>`)}</div>
      </div>
      ${p.mix.length > 0 && fplCard(html`<div style=${S('padding:14px;display:flex;flex-direction:column;gap:10px')}>
        <span style=${S('font-size:15px;font-weight:900;color:#10183F')}>${p.name}’s Taste</span>
        <div style=${S('display:flex;height:14px;border-radius:999px;overflow:hidden;gap:2px')}>${p.mix.map(m => html`<button key=${m.key} onClick=${() => { if (p.tab === 'lists') p.tabs[1].pick(); p.pickCat(p.cat === m.key ? '' : m.key); }} aria-label=${m.name + ': ' + m.n} style=${S(`flex:${m.n};border:0;padding:0;background:${m.col};cursor:pointer;opacity:${p.cat && p.cat !== m.key ? .3 : 1};transition:opacity .2s`)}></button>`)}</div>
        <div style=${S('display:flex;flex-wrap:wrap;gap:6px 12px')}>${p.mix.map(m => html`<span key=${m.key} style=${S('display:inline-flex;align-items:center;gap:6px;font-size:12.5px;font-weight:700;color:#10183F')}><span style=${S(`width:9px;height:9px;border-radius:3px;background:${m.col}`)}></span>${m.name}<span style=${S('color:#4A5275')}>${Math.round(m.n / tot * 100)}%</span></span>`)}</div>
      </div>`)}
      ${fplShare(v, p, '#7A4FD6')}
      ${p.activity.length > 0 && html`<div style=${S('display:flex;flex-direction:column;gap:10px')}>${fplHead('Lately')}
        <div class="noscroll" style=${S('display:flex;gap:10px;overflow-x:auto;margin:0 -16px;padding:0 16px 4px;scroll-snap-type:x mandatory')}>${p.activity.map((x, i) => html`<div key=${x.key} class="fp-row" role="button" tabindex="0" onClick=${() => p.toggleSpot(x.openKey)} style=${S(`animation-delay:${i * 50}ms;flex:none;width:200px;scroll-snap-align:start;background:#FFFFFF;border:1px solid rgba(16,24,63,.08);border-radius:22px;overflow:hidden;cursor:pointer`)}>
          <span style=${S(`position:relative;display:flex;height:120px;background:${x.col};align-items:center;justify-content:center;overflow:hidden`)}>${CatIcon(x.emoji, 40, '#FFFFFF')}${Photo(x.img)}<span style=${S(`position:absolute;left:8px;top:8px;height:24px;padding:0 9px;border-radius:999px;background:${x.verb === 'Went To' ? '#1F9D6B' : '#FFFFFF'};color:${x.verb === 'Went To' ? '#FFFFFF' : '#10183F'};font-size:11.5px;font-weight:900;display:flex;align-items:center`)}>${x.verb === 'Went To' ? '✓ Went' : '♥ Saved'} · ${x.when}</span></span>
          <div style=${S('padding:10px 12px 12px;display:flex;align-items:center;gap:8px')}><span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:2px')}><span style=${S('font-size:14.5px;font-weight:900;color:#10183F;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${x.name}</span><span style=${S('font-size:12px;font-weight:600;color:#4A5275;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${x.area}</span></span>${fplSave(x)}</div></div>`)}</div></div>`}
      ${fplCommon(v, p)}
      ${fplTabs(p, '#7A4FD6')}
      ${fplChips(p)}
      ${fplBody(p, fplPass(p))}
      ${fplFoot(p)}
     </div>
    </div>
    ${p.sheet && FriendSpotSheet(p, p.sheet)}
  </section>`;
}

// Option I · Passport: the places they've been as colored stamps, badges they've earned, and their lists and
// wishlist, so friends want to fill in a passport of their own.
function FriendProfileI(v) {
  const p = v.frProf;
  const stamp = (x, i) => html`<button key=${x.key} class="fp-row lg" onClick=${() => p.toggleSpot(x.key)} aria-label=${'Open ' + x.name} style=${S(`animation-delay:${Math.min(i, 12) * 45}ms;border:0;background:none;padding:0;font-family:inherit;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:6px;color:#10183F`)}>
    <span style=${S(`position:relative;width:88px;height:88px;border-radius:50%;border:3px dashed ${x.col};display:flex;align-items:center;justify-content:center;transform:rotate(${[-8, 6, -3, 9, -6, 4][i % 6]}deg)`)}><span style=${S(`position:relative;overflow:hidden;width:72px;height:72px;border-radius:50%;background:${x.col};color:#FFFFFF;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px`)}>${CatIcon(x.emoji, 24, '#FFFFFF')}<span style=${S(`${MONO};font-size:8.5px;font-weight:700;letter-spacing:.8px`)}>${(x.area || '').split(' ')[0].toUpperCase().slice(0, 9)}</span>${Photo(x.img)}</span></span>
    <span style=${S('max-width:96px;font-size:12.5px;font-weight:800;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${x.name}</span></button>`;
  const stamps = xs => fplCard(html`<div style=${S('padding:16px 8px;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px 4px;justify-items:center')}>${xs.map(stamp)}</div>`, 'background:#FFFFFF;background-image:radial-gradient(rgba(16,24,63,.06) 1px,transparent 1px);background-size:14px 14px');
  return html`
  <section role="dialog" aria-modal="true" aria-label=${p.name + '’s Profile'} class="fr-anim" style=${S(FPL_BG)}>
    <div class="noscroll" style=${S('flex:1;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch')}>
     <div style=${S(`max-width:560px;margin:0 auto;padding:${T(52)} 16px ${B(28)};display:flex;flex-direction:column;gap:14px`)}>
      <div style=${S('display:flex;justify-content:flex-end')}>${fplClose(p)}</div>
      <section aria-label=${p.name + '’s Passport'} style=${S('position:relative;overflow:hidden;border-radius:26px;background:#1F9D6B;color:#FFFFFF;padding:18px 18px 16px;display:flex;flex-direction:column;gap:14px;box-shadow:0 12px 26px rgba(16,24,63,.18)')}>
        <span aria-hidden="true" style=${S('position:absolute;right:-30px;bottom:-40px;width:180px;height:180px;border-radius:50%;border:3px dashed rgba(255,255,255,.35)')}></span>
        <span aria-hidden="true" style=${S('position:absolute;right:30px;bottom:10px;width:90px;height:90px;border-radius:50%;border:3px solid rgba(255,255,255,.25)')}></span>
        <div style=${S('display:flex;align-items:center;justify-content:space-between')}><span style=${S(`${MONO};font-size:11px;font-weight:700;letter-spacing:2px;opacity:.9`)}>SPOTTED IN · PASSPORT</span><span style=${S(`${MONO};font-size:11px;font-weight:700;letter-spacing:1px;opacity:.9`)}>${p.since ? 'SINCE ' + p.since.toUpperCase() : ''}</span></div>
        <div style=${S('display:flex;align-items:center;gap:14px')}>${Avatar(p.src, p.initial, 70, p.bg, 'border:3px solid #FFFFFF;border-radius:18px')}
          <div style=${S('min-width:0;display:flex;flex-direction:column;gap:4px')}><h2 style=${S('margin:0;font-size:32px;line-height:1;letter-spacing:-.9px;font-weight:900;color:#FFFFFF')}>${p.name}</h2>${p.handle && html`<span style=${S('font-size:14.5px;font-weight:800;color:#FFE38F')}>${p.handle}</span>`}</div></div>
        <div style=${S('position:relative;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px')}>${[[p.counts[1][0], 'Stamps', 2], [p.areas, 'Neighborhoods', 2], [p.counts[0][0], 'Spots Saved', 1]].map(([n, l, ti]) => html`<button key=${l} onClick=${() => p.tabs[ti].pick()} style=${S('border:0;border-radius:16px;padding:10px;background:rgba(255,255,255,.16);color:#FFFFFF;font-family:inherit;text-align:left;cursor:pointer;display:flex;flex-direction:column;gap:3px')}><span ref=${fpCount(n)} style=${S('font-size:24px;line-height:1;font-weight:900')}>${n}</span><span style=${S('font-size:11.5px;font-weight:800;opacity:.9')}>${l}</span></button>`)}</div>
      </section>
      ${p.badges.length > 0 && html`<div style=${S('display:flex;flex-direction:column;gap:8px')}>${fplHead('Badges')}<div class="noscroll" style=${S('display:flex;gap:8px;overflow-x:auto;margin:0 -16px;padding:0 16px 4px')}>${p.badges.map((b, i) => html`<div key=${b.key} class="fp-row" style=${S(`animation-delay:${i * 60}ms;flex:none;display:flex;align-items:center;gap:10px;padding:10px 14px 10px 10px;border-radius:18px;background:#FFFFFF;border:1px solid rgba(16,24,63,.08)`)}><span style=${S(`width:38px;height:38px;border-radius:12px;background:${b.col};color:#FFFFFF;display:flex;align-items:center;justify-content:center;transform:rotate(-6deg)`)}>${Ico('M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z', 18, '#FFFFFF', 2.2)}</span><span style=${S('display:flex;flex-direction:column;gap:1px')}><span style=${S('font-size:13.5px;font-weight:900;color:#10183F;white-space:nowrap')}>${b.label}</span><span style=${S('font-size:11.5px;font-weight:600;color:#4A5275;white-space:nowrap')}>${b.sub}</span></span></div>`)}</div></div>`}
      ${fplShare(v, p, '#1F9D6B')}
      ${fplCommon(v, p)}
      <div role="tablist" aria-label=${p.name + '’s Places'} style=${S('display:flex;gap:8px')}>${[[2, 'Stamps', '#1F9D6B'], [0, 'Lists', '#F45FA0'], [1, 'Wishlist', '#FF6B1A']].map(([ti, label, col]) => { const t = p.tabs[ti]; return html`<button key=${t.key} role="tab" aria-selected=${t.on} onClick=${t.pick} class="lg" style=${S(`flex:1;height:40px;border-radius:999px;border:${t.on ? '0' : '1px solid rgba(16,24,63,.1)'};background:${t.on ? col : '#FFFFFF'};color:${t.on ? '#FFFFFF' : '#10183F'};font-family:inherit;font-size:13.5px;font-weight:800;cursor:pointer;transition:background .2s`)}>${label}</button>`; })}</div>
      ${fplChips(p)}
      ${fplBody(p, fplPass(p), p.tab === 'been' ? stamps : null)}
      ${fplFoot(p)}
     </div>
    </div>
    ${p.sheet && FriendSpotSheet(p, p.sheet)}
  </section>`;
}

// Option J · the mix: G's pass header and photo cards, H's taste bar, I's badges, in liquid glass.
// Kept calm: a navy pass with faint transit lines and clear glass on it, white cards below, color only where it means
// something (categories, list colors). The tabs float as glass while you scroll.
const FPJ_GLASS = 'background:linear-gradient(150deg,rgba(232,236,252,.16),rgba(232,236,252,.05) 55%,rgba(232,236,252,.1));-webkit-backdrop-filter:blur(22px) saturate(160%);backdrop-filter:blur(22px) saturate(160%);border:1px solid rgba(250,250,255,.18);box-shadow:inset 0 1px 0 rgba(250,250,255,.28)';
const FPJ_INK = 'background:linear-gradient(150deg,rgba(10,15,40,.5),rgba(10,15,40,.3));-webkit-backdrop-filter:blur(16px) saturate(170%);backdrop-filter:blur(16px) saturate(170%);border:1px solid rgba(250,250,255,.25);box-shadow:inset 0 1px 0 rgba(250,250,255,.25)';
const FPJ_BADGE = { locked: 'M6 11h12v10H6z M8 11V7a4 4 0 018 0v4', first: 'M5 21V4 M5 4h11l-2 4 2 4H5', hood: 'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z M9 3v15 M15 6v15', plan: 'M8 6h12 M8 12h12 M8 18h12 M4 6h.01 M4 12h.01 M4 18h.01', scout: 'M12 2a10 10 0 100 20 10 10 0 000-20z M15.5 8.5l-2 5-5 2 2-5z' };
const fpjMono = t => html`<span style=${S(`${MONO};font-size:10.5px;font-weight:700;letter-spacing:1.4px;color:#4A5275`)}>${t}</span>`;
// Badges as die-cut stickers, each a different everyday object (ticket, woven label, plate, name tag, receipt,
// key fob...). Shared rules keep them one family: a white die-cut edge, muted print colors, condensed Archivo
// caps with the badge's key word heavy and big, and small mono for the filler words.
const fbStar = (n, r1, r2, cx, cy) => { const pts = []; cy = cy == null ? cx : cy; for (let i = 0; i < n * 2; i++) { const r = i % 2 ? r2 : r1, a = Math.PI * i / n - Math.PI / 2; pts.push((cx + r * Math.cos(a)).toFixed(1) + ',' + (cy + r * Math.sin(a)).toFixed(1)); } return pts.join(' '); };
const fbSpark = (x, y, r, f, o) => html`<path d=${`M${x} ${y - r} Q${x} ${y} ${x + r} ${y} Q${x} ${y} ${x} ${y + r} Q${x} ${y} ${x - r} ${y} Q${x} ${y} ${x} ${y - r}Z`} fill=${f} opacity=${o || 1}/>`;
// Text: s size, w weight, f fill, m mono, n normal width (not condensed), r rotate, L max width, st/sw outline, a anchor, ff font family (the inspo's font, loaded in index.html).
const fT = (x, y, t, o) => { o = o || {}; const L = o.L && t.length * (o.s || 12) * (o.m ? .62 : o.n || o.ff ? .66 : .5) > o.L ? o.L : null;
  return html`<text x=${x} y=${y} text-anchor=${o.a || 'middle'} dominant-baseline="middle" font-size=${o.s || 12} font-weight=${o.w || 800} fill=${o.f || '#10183F'} transform=${o.r ? `rotate(${o.r} ${x} ${y})` : null} textLength=${L} lengthAdjust=${L ? 'spacingAndGlyphs' : null} stroke=${o.st || null} stroke-width=${o.sw || null} paint-order="stroke" style=${{ fontFamily: o.ff ? `'${o.ff}', 'Archivo', sans-serif` : o.m ? 'var(--mono)' : "'Archivo', sans-serif", fontStretch: o.m || o.n || o.ff ? '100%' : '68%', letterSpacing: o.ls || (o.m ? '.12em' : '0') }}>${t}</text>`; };
const fCut = (d, fill, line, lw) => html`<path d=${d} fill="#FFFFFF" stroke="#FFFFFF" stroke-width="7" stroke-linejoin="round"/><path d=${d} fill=${fill} stroke=${line || 'none'} stroke-width=${lw || 1.5} stroke-linejoin="round"/>`;
const fCutE = (rx, ry, fill, line, lw) => html`<ellipse cx="60" cy="45" rx=${rx} ry=${ry} fill="#FFFFFF" stroke="#FFFFFF" stroke-width="7"/><ellipse cx="60" cy="45" rx=${rx} ry=${ry} fill=${fill} stroke=${line || 'none'} stroke-width=${lw || 1.5}/>`;
const F_TICKET = 'M14 16 H106 a6 6 0 0 0 6 6 V68 a6 6 0 0 0 -6 6 H14 a6 6 0 0 0 -6 -6 V22 a6 6 0 0 0 6 -6Z';
const fPad = n => String(n || 1).padStart(6, '0');
const FB = {
  first: b => html`${fCut('M10 14 H110 V76 H10Z', '#BCD0AC')}${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => html`<circle key=${'l' + i} cx="10" cy=${17 + i * 6.3} r="2.1" fill="#FFFFFF"/><circle key=${'r' + i} cx="110" cy=${17 + i * 6.3} r="2.1" fill="#FFFFFF"/>`)}<rect x="15" y="22" width="90" height="46" rx="3" fill="none" stroke="#56794D" stroke-width="1.3"/><path d="M27 22 V68 M93 22 V68" stroke="#56794D" stroke-width="1.3"/>
    ${fT(21, 45, fPad(b.n), { ff: 'Space Mono', s: 6, w: 700, f: '#2E3B2A', r: 90 })}${fT(99, 45, fPad(b.n), { ff: 'Space Mono', s: 6, w: 700, f: '#2E3B2A', r: -90 })}
    ${fT(60, 37, 'TOUCHED', { ff: 'Josefin Sans', s: 12.5, w: 700, f: '#1E2A1C', ls: '.04em', L: 54 })}${fT(60, 54, 'GRASS', { ff: 'Josefin Sans', s: 17, w: 700, f: '#1E2A1C', ls: '.04em', L: 58 })}`,
  locked: () => html`<g transform="rotate(-5 60 45)">${fCut('M10 22 H110 V68 H10Z', '#EDECE8')}${Array.from({ length: 23 }).map((_, i) => html`<path key=${i} d=${`M10 ${23 + i * 2} H110`} stroke="#BDBAB3" stroke-opacity=".35" stroke-width=".6"/>`)}
    ${fT(17, 33, 'BUILT', { a: 'start', ff: 'Shantell Sans', s: 12, w: 700, f: '#1A1A1A' })}${fT(17, 47, 'DIFFERENT.', { a: 'start', ff: 'Shantell Sans', s: 15, w: 800, f: '#1A1A1A', L: 86 })}${fT(17, 60, 'MADE WITH FOCUS', { a: 'start', ff: 'Shantell Sans', s: 5.6, w: 700, f: '#1A1A1A' })}</g>`,
  // Kotis's own Side Quests plate art, used as is, with a white die-cut edge drawn around it.
  hood: () => html`<defs><filter id="fbHoodCut" x="-6%" y="-8%" width="112%" height="116%"><feMorphology in="SourceAlpha" operator="dilate" radius="3.5" result="d"/><feFlood flood-color="#FFFFFF"/><feComposite in2="d" operator="in" result="edge"/><feMerge><feMergeNode in="edge"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
    <image href="/img/badges/side-quests.webp" x="4" y="9" width="112" height="72" preserveAspectRatio="xMidYMid meet" filter="url(#fbHoodCut)"/>`,
  fan: b => html`<ellipse cx="60" cy="45" rx="46" ry="23" fill="#FFFFFF" stroke="#FFFFFF" stroke-width="8"/><ellipse cx="60" cy="45" rx="46" ry="23" fill="#E8242C" stroke="#111111" stroke-width="2.4"/>
    ${fT(60, 41, b.top, { ff: 'Rubik', s: 25, w: 900, f: '#FFC93C', st: '#111111', sw: 5, ls: '-.05em', L: 106 })}${fT(60, 41, b.top, { ff: 'Rubik', s: 25, w: 900, f: '#FFC93C', ls: '-.05em', L: 106 })}${fT(60, 59, 'Era', { ff: 'Rubik', s: 9.5, w: 800, f: '#FFFFFF', ls: '-.02em' })}`,
  // Kotis's own name tag art, used as is.
  plan: () => html`<defs><clipPath id="fbPlanClip"><rect x="4" y="7.75" width="112" height="74.5" rx="4.5"/></clipPath></defs><rect x="4" y="7.75" width="112" height="74.5" rx="4.5" fill="#FFFFFF" stroke="#FFFFFF" stroke-width="7"/>
    <image href="/img/badges/group-chat-planner.webp" x="4" y="7.75" width="112" height="74.5" preserveAspectRatio="xMidYMid slice" clip-path="url(#fbPlanClip)"/>`,
  // Kotis's own That Girl sticker art, used as is (it has its own white die-cut edge).
  main: () => html`<image href="/img/badges/that-girl.webp" x="4" y="5" width="112" height="80" preserveAspectRatio="xMidYMid meet"/>`,
  bougie: () => html`<defs><radialGradient id="fbBg" cx="50%" cy="40%" r="60%"><stop offset="0" stop-color="#5C8BF0"/><stop offset="1" stop-color="#1F47B8"/></radialGradient></defs><defs><pattern id="fbHt" width="2.6" height="2.6" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><circle cx="1.3" cy="1.3" r=".75" fill="#0B2A86" opacity=".45"/></pattern></defs>${fCutE(54, 30, 'url(#fbBg)')}<ellipse cx="60" cy="45" rx="54" ry="30" fill="url(#fbHt)"/>
    ${fbSpark(24, 30, 6, '#FFFFFF', .9)}${fbSpark(96, 58, 5, '#FFFFFF', .85)}${fbSpark(90, 24, 3, '#FFFFFF', .7)}${fbSpark(30, 62, 2.6, '#FFFFFF', .6)}
    ${fT(60, 32, 'Lowkey', { ff: 'Baloo 2', s: 14, w: 800, f: '#FFE45C', ls: '-.02em' })}${fT(60, 52, 'Bougie', { ff: 'Baloo 2', s: 27, w: 800, f: '#FFE45C', ls: '-.03em', L: 76 })}`,
  bean: () => html`<defs><linearGradient id="fbLat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#D9A56A"/><stop offset=".45" stop-color="#C4864A"/><stop offset="1" stop-color="#A9672F"/></linearGradient></defs>
    <g stroke="#FFFFFF" stroke-width="8" stroke-linejoin="round" stroke-linecap="round" fill="#FFFFFF"><path d="M63 28 L71 5"/><path d="M38 27 H82 L75 84 H45Z"/></g>
    <path d="M63 28 L71 5" stroke="#E4507F" stroke-width="3.4" stroke-linecap="round"/><path d="M39.5 29 H80.5 L74 83 H46Z" fill="url(#fbLat)" stroke="#8D6A50" stroke-width=".8" stroke-linejoin="round"/><path d="M40 29.5 H80 L79.3 35 H40.7Z" fill="#F3E3CF" opacity=".75"/>
    ${[[44, 37, 9], [55, 39, 8], [66, 36, 9], [48, 46, 7], [62, 47, 8]].map(([x, y, w], i) => html`<rect key=${i} x=${x} y=${y} width=${w} height="6" rx="1.6" fill="#F0CFA4" opacity=".7" transform=${`rotate(${i % 2 ? 8 : -6} ${x + w / 2} ${y + 3})`}/>`)}
    <ellipse cx="60" cy="28" rx="23" ry="3.4" fill="#F2ECE4" stroke="#A89584" stroke-width=".8"/><path d="M63.6 27.5 L64.6 24.6" stroke="#E4507F" stroke-width="3.4"/>
    <polygon points=${fbStar(5, 5, 2.2, 51, 56)} fill="#F5A0BE" stroke="#E4507F" stroke-width=".6"/><polygon points=${fbStar(5, 6, 2.6, 67, 50)} fill="#F5A0BE" stroke="#E4507F" stroke-width=".6"/>
    <g transform="rotate(-6 60 70)"><rect x="13" y="61" width="94" height="17" rx="2" fill="#FFFFFF" stroke="#FFFFFF" stroke-width="4"/><rect x="13" y="61" width="94" height="17" rx="2" fill="#E4507F"/>${fT(60, 70, 'CAFFEINEHOLIC', { s: 14, w: 900, f: '#FFFFFF', L: 84 })}</g>`,
  matcha: () => html`${fCut('M10 14 H110 V76 H10Z', '#3D8B3D')}
    ${fT(17, 27, 'ADDICTED', { a: 'start', n: 1, s: 15.5, w: 900, f: '#FFFFFF', L: 82, ls: '-.02em' })}${fT(17, 42, 'TO', { a: 'start', n: 1, s: 15.5, w: 900, f: '#FFFFFF', ls: '-.02em' })}${fT(17, 57, 'MATCHA', { a: 'start', n: 1, s: 15.5, w: 900, f: '#FFFFFF', L: 72, ls: '-.02em' })}
    ${fT(17, 69.5, 'SPOTTED IN · WHISK CLUB', { a: 'start', m: 1, s: 4.4, w: 700, f: '#FFFFFF' })}`,
  budget: () => html`<defs><linearGradient id="fbChr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F7F8FA"/><stop offset=".3" stop-color="#9DA3AE"/><stop offset=".5" stop-color="#E9ECF1"/><stop offset=".72" stop-color="#6F7682"/><stop offset="1" stop-color="#D3D7DE"/></linearGradient>
    <linearGradient id="fbChr2" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".4" stop-color="#B7BCC6"/><stop offset=".6" stop-color="#8A909C"/><stop offset="1" stop-color="#F1F3F6"/></linearGradient></defs>
    <polygon points=${fbStar(5, 41, 19, 60, 47)} fill="#FFFFFF" stroke="#FFFFFF" stroke-width="7" stroke-linejoin="round"/><polygon points=${fbStar(5, 41, 19, 60, 47)} fill="url(#fbChr)" stroke="#5E6470" stroke-width=".8" stroke-linejoin="round"/>
    <polygon points=${fbStar(5, 35, 16, 60, 47.5)} fill="url(#fbChr2)" stroke="#FFFFFF" stroke-opacity=".8" stroke-width=".8" stroke-linejoin="round"/><ellipse cx="50" cy="30" rx="3" ry="7" fill="#FFFFFF" opacity=".75" transform="rotate(25 50 30)"/>
    <g transform="rotate(-5 60 56)"><rect x="17" y="48" width="86" height="17" rx="8.5" fill="#FFFFFF" stroke="#FFFFFF" stroke-width="4"/><rect x="17" y="48" width="86" height="17" rx="8.5" fill="#111216"/>${fT(43, 57, 'BUDGET', { m: 1, s: 6, w: 700, f: '#FFFFFF' })}${fT(78, 57, 'BADDIE', { s: 15, w: 900, f: '#FF8DC7', L: 40 })}</g>`, };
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
const fbPin = b => ['plan', 'main', 'hood'].includes(b.key) ? FB[b.key](b) : html`${fbFx(b.key)}<g filter=${'url(#fbx-' + b.key + ')'}>${(FB[b.key] || FB.first)(b)}</g>`;
const fpjBadges = p => html`<div style=${S('display:flex;flex-direction:column;gap:8px')}>
  <div style=${S('display:flex;align-items:center;justify-content:space-between;padding:0 4px')}>${fpjMono('BADGES')}${fpjMono(p.badges.length + ' EARNED')}</div>
  <div class="noscroll" style=${S('display:flex;gap:6px;overflow-x:auto;margin:0 -16px;padding:6px 16px 4px')}>${p.badges.map((b, i) => html`<div key=${b.key} class="fp-row fb-pin" style=${S(`animation-delay:${i * 70}ms;flex:none;width:118px;display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center`)}>
    <svg viewBox="0 0 120 90" width="112" height="84" role="img" aria-label=${b.label} style=${S('filter:drop-shadow(0 4px 6px rgba(16,24,63,.18));overflow:visible')}>${fbPin(b)}</svg>
    <span style=${S('display:flex;flex-direction:column;gap:2px')}><span style=${S('font-size:12.5px;font-weight:800;color:#10183F;line-height:1.2')}>${b.label}</span><span style=${S('font-size:11px;font-weight:600;color:#4A5275')}>${b.sub}</span></span></div>`)}</div></div>`;
// Header options for Kotis to compare (?head=K..T on the preview; J is the navy pass).
const fphVar = () => window.__fph || (location.search.match(/[?&]head=([J-V])/) || [])[1] || 'V';
const fphStats = (p, o) => { o = o || {}; return html`<div style=${S(`display:grid;grid-template-columns:repeat(3,minmax(0,1fr));${o.box || ''}`)}>${p.counts.map(([n, l], i) => { const on = p.tab === ['saved', 'been', 'lists'][i];
  return html`<button key=${l} onClick=${() => p.tabs[[1, 2, 0][i]].pick()} aria-pressed=${on} style=${S(`position:relative;border:0;${i ? 'border-left:1px solid rgba(16,24,63,.1);' : ''}background:transparent;padding:${o.pad || '4px 0 10px'};color:#10183F;font-family:inherit;text-align:${o.left ? 'left' : 'center'};${o.left && i ? 'padding-left:16px;' : ''}cursor:pointer;display:flex;flex-direction:column;align-items:${o.left ? 'flex-start' : 'center'};gap:4px`)}>
    <span ref=${fpCount(n)} style=${S(`font-size:${o.big || 24}px;line-height:1;font-weight:900;letter-spacing:-.5px`)}>${n}</span><span style=${S('font-size:12px;font-weight:700;color:#4A5275')}>${l === 'SPOTS' ? 'Spots' : l === 'LISTS' ? 'Lists' : 'Been There'}</span>
    ${on && html`<span style=${S(`position:absolute;${o.left ? `left:${i ? 16 : 0}px;width:28px` : 'left:50%;width:28px;margin-left:-14px'};bottom:0;height:3px;border-radius:2px;background:#FF6B1A`)}></span>`}</button>`; })}</div>`; };
const fphChips = (p, pickMix, tot) => html`<div style=${S('display:flex;flex-wrap:wrap;gap:6px')}>${p.mix.map(m => { const on = p.cat === m.key; return html`<button key=${m.key} onClick=${() => pickMix(m.key)} aria-pressed=${on} style=${S(`height:30px;padding:0 11px;border-radius:999px;border:1px solid ${on ? m.col : 'rgba(16,24,63,.1)'};background:${on ? tintOf(m.col) : '#FFFFFF'};color:#10183F;font-family:inherit;font-size:12.5px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;gap:6px;opacity:${p.cat && !on ? .5 : 1}`)}><span style=${S(`width:8px;height:8px;border-radius:50%;background:${m.col}`)}></span>${m.name}</button>`; })}</div>`;
const fphMeta = p => html`${p.handle && html`<span>${p.handle}</span>`}${p.handle && p.since && html`<span style=${S('opacity:.5')}>·</span>`}${p.since && html`<span>Friends Since ${p.since}</span>`}`;
const FPJ_HEAD = {
  // K · Transit card: a white card like a metro card, their taste as the colored stripes along the top.
  K: (p, pickMix, tot) => html`<div style=${S(`padding:${T(104)} 16px 4px`)}><div style=${S('max-width:528px;margin:0 auto;display:flex;flex-direction:column;gap:14px')}>
    <div style=${S('border-radius:22px;background:#FFFFFF;border:1px solid rgba(16,24,63,.08);box-shadow:0 10px 24px rgba(16,24,63,.08);overflow:hidden')}>
      <div style=${S('display:flex;flex-direction:column;gap:2px')}>${(p.mix.length ? p.mix : [{ key: '_', col: '#10183F', n: 1 }]).slice(0, 4).map(m => html`<button key=${m.key} onClick=${() => m.name && pickMix(m.key)} aria-label=${m.name ? 'Show ' + m.name : 'Spots'} style=${S(`height:7px;border:0;padding:0;background:${m.col};cursor:pointer;margin-right:${100 - Math.round(m.n / tot * 100)}%;border-radius:0 4px 4px 0;opacity:${p.cat && p.cat !== m.key ? .3 : 1};transition:opacity .2s,margin .3s`)}></button>`)}</div>
      <div style=${S('padding:16px;display:flex;align-items:center;gap:14px')}>${Avatar(p.src, p.initial, 60, p.bg, 'border:2px solid #FFFFFF;box-shadow:0 0 0 1px rgba(16,24,63,.12)')}
        <div style=${S('min-width:0;display:flex;flex-direction:column;gap:4px')}><h2 style=${S('margin:0;font-size:26px;line-height:1.05;letter-spacing:-.6px;font-weight:900;color:#10183F;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${p.name}</h2>
          <span style=${S('display:flex;gap:6px;flex-wrap:wrap;font-size:13px;font-weight:700;color:#4A5275')}>${fphMeta(p)}</span></div></div>
      <div style=${S('border-top:1px dashed rgba(16,24,63,.16);padding:12px 16px 0')}>${fphStats(p, { left: 1, pad: '2px 0 12px' })}</div>
    </div>
    ${p.mix.length > 0 && fphChips(p, pickMix, tot)}</div></div>`,
  // L · Centered: big avatar with a ring split into their taste colors (tap a color to filter).
  L: (p, pickMix, tot) => { const R = 56, C = 2 * Math.PI * R; let at = 0;
    return html`<div style=${S(`padding:${T(54)} 16px 4px`)}><div style=${S('max-width:528px;margin:0 auto;display:flex;flex-direction:column;align-items:center;gap:12px')}>
      <div style=${S('position:relative;width:128px;height:128px')}>
        <svg viewBox="0 0 128 128" width="128" height="128" style=${S('position:absolute;inset:0;transform:rotate(-90deg)')}>${p.mix.map(m => { const len = m.n / tot * C, off = at; at += len; return html`<circle key=${m.key} cx="64" cy="64" r=${R} fill="none" stroke=${m.col} stroke-width="6" stroke-linecap="round" stroke-dasharray=${`${Math.max(len - 7, 1)} ${C}`} stroke-dashoffset=${-off - 3.5} opacity=${p.cat && p.cat !== m.key ? .25 : 1} onClick=${() => pickMix(m.key)} style=${{ cursor: 'pointer', transition: 'opacity .2s' }}/>`; })}</svg>
        <div style=${S('position:absolute;inset:14px')}>${Avatar(p.src, p.initial, 100, p.bg, '')}</div></div>
      <h2 style=${S('margin:2px 0 0;font-size:28px;line-height:1.05;letter-spacing:-.7px;font-weight:900;color:#10183F;text-align:center')}>${p.name}</h2>
      <span style=${S('display:flex;gap:6px;flex-wrap:wrap;justify-content:center;font-size:13.5px;font-weight:700;color:#4A5275;margin-top:-4px')}>${fphMeta(p)}</span>
      <div style=${S('width:100%;max-width:340px')}>${fphStats(p)}</div>
      ${p.mix.length > 0 && html`<div style=${S('display:flex;justify-content:center')}>${fphChips(p, pickMix, tot)}</div>`}</div></div>`; },
  // M · Bold type: big name, numbers as the headline, and a full-width taste bar with names inside.
  M: (p, pickMix, tot) => html`<div style=${S(`padding:${T(58)} 16px 4px`)}><div style=${S('max-width:528px;margin:0 auto;display:flex;flex-direction:column;gap:16px')}>
    <div style=${S('display:flex;align-items:center;gap:12px;padding-right:52px')}>${Avatar(p.src, p.initial, 44, p.bg, '')}<span style=${S('display:flex;flex-direction:column;gap:2px;font-size:13px;font-weight:700;color:#4A5275')}>${p.handle && html`<span style=${S('color:#10183F;font-weight:800')}>${p.handle}</span>`}${p.since && html`<span>Friends Since ${p.since}</span>`}</span></div>
    <h2 style=${S('margin:0;font-size:44px;line-height:.95;letter-spacing:-1.6px;font-weight:900;color:#10183F;font-stretch:85%')}>${p.name}</h2>
    ${fphStats(p, { left: 1, big: 34, pad: '0 0 12px' })}
    ${p.mix.length > 0 && html`<div style=${S('display:flex;height:34px;border-radius:12px;overflow:hidden;gap:3px')}>${p.mix.map(m => { const pc = Math.round(m.n / tot * 100); return html`<button key=${m.key} onClick=${() => pickMix(m.key)} aria-pressed=${p.cat === m.key} aria-label=${'Show ' + m.name} style=${S(`flex:${m.n};min-width:0;border:0;padding:0 10px;background:${m.col};color:#FFFFFF;font-family:inherit;font-size:12px;font-weight:800;text-align:left;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer;opacity:${p.cat && p.cat !== m.key ? .3 : 1};transition:opacity .2s`)}>${pc >= 30 ? m.name + ' ' + pc + '%' : pc >= 15 ? m.name : ''}</button>`; })}</div>`}</div></div>`,
  // N · Fare card: a transit-yellow card with a black stripe holding the numbers.
  N: (p, pickMix, tot) => html`<div style=${S(`padding:${T(104)} 16px 4px`)}><div style=${S('max-width:528px;margin:0 auto;display:flex;flex-direction:column;gap:14px')}>
    <div style=${S('position:relative;aspect-ratio:1.586;max-height:240px;border-radius:20px;background:#FFC93C;color:#10183F;overflow:hidden;box-shadow:0 12px 26px rgba(16,24,63,.16);display:flex;flex-direction:column')}>
      <div style=${S('padding:16px 18px 0;display:flex;align-items:flex-start;justify-content:space-between')}><span style=${S(`${MONO};font-size:11px;font-weight:700;letter-spacing:2px`)}>SPOTTED IN</span>
        <span style=${S('display:flex;gap:4px')}>${p.mix.slice(0, 4).map(m => html`<button key=${m.key} onClick=${() => pickMix(m.key)} aria-label=${'Show ' + m.name} style=${S(`width:22px;height:22px;border-radius:50%;border:0;padding:0;background:${m.col};color:#FFFFFF;font-family:inherit;font-size:11px;font-weight:900;cursor:pointer;opacity:${p.cat && p.cat !== m.key ? .35 : 1}`)}>${m.name[0]}</button>`)}</span></div>
      <div style=${S('flex:1;padding:0 18px;display:flex;align-items:center;gap:12px')}>${Avatar(p.src, p.initial, 52, p.bg, 'border:2px solid #10183F')}
        <span style=${S('min-width:0;display:flex;flex-direction:column;gap:3px')}><h2 style=${S('margin:0;font-size:28px;line-height:1;letter-spacing:-.8px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${p.name}</h2><span style=${S('font-size:12.5px;font-weight:700;opacity:.75')}>${p.handle}${p.handle && p.since ? ' · ' : ''}${p.since && 'Since ' + p.since}</span></span></div>
      <div style=${S('background:#10183F;display:grid;grid-template-columns:repeat(3,minmax(0,1fr))')}>${p.counts.map(([n, l], i) => { const on = p.tab === ['saved', 'been', 'lists'][i]; return html`<button key=${l} onClick=${() => p.tabs[[1, 2, 0][i]].pick()} aria-pressed=${on} style=${S(`border:0;background:${on ? 'rgba(255,201,60,.16)' : 'transparent'};padding:10px 18px 12px;color:#FFFFFF;font-family:inherit;text-align:left;cursor:pointer;display:flex;align-items:baseline;gap:6px`)}><span ref=${fpCount(n)} style=${S(`${MONO};font-size:18px;font-weight:700;color:${on ? '#FFC93C' : '#FFFFFF'}`)}>${n}</span><span style=${S('font-size:11.5px;font-weight:700;opacity:.75')}>${l === 'SPOTS' ? 'Spots' : l === 'LISTS' ? 'Lists' : 'Been'}</span></button>`; })}</div>
    </div>
    ${p.mix.length > 0 && fphChips(p, pickMix, tot)}</div></div>`,
  // O · ID card: a white member card with a navy top band, labeled fields and subway-style category bullets.
  O: (p, pickMix, tot) => { const fld = (l, v, big) => html`<span style=${S('min-width:0;display:flex;flex-direction:column;gap:2px')}><span style=${S(`${MONO};font-size:9.5px;font-weight:700;letter-spacing:1.4px;color:#4A5275`)}>${l}</span><span style=${S(`font-size:${big ? 24 : 13.5}px;line-height:1.1;font-weight:${big ? 900 : 800};color:#10183F;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;${big ? 'letter-spacing:-.6px' : ''}`)}>${v}</span></span>`;
    return html`<div style=${S(`padding:${T(104)} 16px 4px`)}><div style=${S('max-width:528px;margin:0 auto;display:flex;flex-direction:column;gap:14px')}>
    <div style=${S('border-radius:20px;background:#FFFFFF;border:1px solid rgba(16,24,63,.1);box-shadow:0 10px 24px rgba(16,24,63,.08);overflow:hidden')}>
      <div style=${S('height:38px;padding:0 14px;background:#10183F;display:flex;align-items:center;justify-content:space-between')}><span style=${S(`${MONO};font-size:10.5px;font-weight:700;letter-spacing:1.8px;color:#FFFFFF`)}>SPOTTED IN · FRIEND</span>
        <span style=${S('display:flex;gap:4px')}>${p.mix.slice(0, 4).map(m => html`<button key=${m.key} onClick=${() => pickMix(m.key)} aria-label=${'Show ' + m.name} style=${S(`width:22px;height:22px;border-radius:50%;border:0;padding:0;background:${m.col};color:#FFFFFF;font-family:inherit;font-size:11px;font-weight:900;cursor:pointer;opacity:${p.cat && p.cat !== m.key ? .35 : 1}`)}>${m.name[0]}</button>`)}</span></div>
      <div style=${S('padding:16px 14px 14px;display:flex;gap:14px')}>${Avatar(p.src, p.initial, 84, p.bg, 'border-radius:16px')}
        <div style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:10px')}>${fld('NAME', p.name, 1)}<div style=${S('display:grid;grid-template-columns:1fr 1fr;gap:8px')}>${fld('HANDLE', p.handle || '—')}${fld('FRIENDS SINCE', p.since || '—')}</div></div></div>
      <div style=${S('border-top:1px dashed rgba(16,24,63,.16);padding:12px 14px 0')}>${fphStats(p, { left: 1, big: 22, pad: '0 0 12px' })}</div>
      ${p.mix.length > 0 && html`<div style=${S('display:flex;height:6px')}>${p.mix.map(m => html`<span key=${m.key} style=${S(`flex:${m.n};background:${m.col};opacity:${p.cat && p.cat !== m.key ? .25 : 1}`)}></span>`)}</div>`}
    </div>
    ${p.mix.length > 0 && fphChips(p, pickMix, tot)}</div></div>`; },
  // P · Member card: a navy card like a bank card, with their taste as transit lines along the right edge.
  P: (p, pickMix, tot) => html`<div style=${S(`padding:${T(104)} 16px 4px`)}><div style=${S('max-width:528px;margin:0 auto;display:flex;flex-direction:column;gap:14px')}>
    <div style=${S('position:relative;aspect-ratio:1.586;max-height:240px;border-radius:22px;background:linear-gradient(160deg,#1E2A6B,#10183F 65%);color:#FFFFFF;overflow:hidden;box-shadow:0 14px 30px rgba(16,24,63,.25),inset 0 1px 0 rgba(250,250,255,.18)')}>
      <svg aria-hidden="true" viewBox="0 0 320 200" preserveAspectRatio="xMaxYMid slice" style=${S('position:absolute;inset:0;width:100%;height:100%')}>${(p.mix.length ? p.mix : [{ key: '_', col: '#FF6B1A' }]).slice(0, 4).map((m, i) => html`<path key=${m.key} d=${`M${230 + i * 14} -10 L${230 + i * 14} ${60 + i * 10} Q${230 + i * 14} ${90 + i * 10} ${260 + i * 14} ${104 + i * 10} L330 ${104 + i * 10}`} fill="none" stroke=${m.col} stroke-width="6" stroke-linecap="round" opacity=${p.cat && p.cat !== m.key ? .25 : .95} onClick=${() => m.name && pickMix(m.key)} style=${{ cursor: 'pointer' }}/>`)}</svg>
      <div style=${S('position:relative;height:100%;box-sizing:border-box;padding:16px 18px;display:flex;flex-direction:column;justify-content:space-between')}>
        <div style=${S('display:flex;align-items:center;gap:10px')}>${Avatar(p.src, p.initial, 44, p.bg, 'border:2px solid rgba(250,250,255,.85)')}<span style=${S(`${MONO};font-size:10.5px;font-weight:700;letter-spacing:1.8px;opacity:.75`)}>SPOTTED IN</span></div>
        <div style=${S('display:flex;flex-direction:column;gap:3px')}><h2 style=${S('margin:0;font-size:28px;line-height:1;letter-spacing:-.8px;font-weight:900;color:#FFFFFF')}>${p.name}</h2><span style=${S('font-size:12.5px;font-weight:700;opacity:.7')}>${p.handle}${p.handle && p.since ? ' · ' : ''}${p.since && 'Friends Since ' + p.since}</span></div>
        <div style=${S('display:flex;gap:18px')}>${p.counts.map(([n, l], i) => { const on = p.tab === ['saved', 'been', 'lists'][i]; return html`<button key=${l} onClick=${() => p.tabs[[1, 2, 0][i]].pick()} aria-pressed=${on} style=${S(`border:0;background:none;padding:0 0 4px;color:#FFFFFF;font-family:inherit;cursor:pointer;display:flex;align-items:baseline;gap:5px;border-bottom:2px solid ${on ? '#FF6B1A' : 'transparent'}`)}><span ref=${fpCount(n)} style=${S(`${MONO};font-size:17px;font-weight:700`)}>${n}</span><span style=${S('font-size:11.5px;font-weight:700;opacity:.7')}>${l === 'SPOTS' ? 'Spots' : l === 'LISTS' ? 'Lists' : 'Been'}</span></button>`; })}</div>
      </div></div>
    ${p.mix.length > 0 && fphChips(p, pickMix, tot)}</div></div>`,
  // Q · Black card: matte charcoal with fine pinstripes, a gold chip and silver lettering.
  Q: (p, pickMix, tot) => fphCard(p, pickMix, tot, 'background:repeating-linear-gradient(115deg,rgba(255,255,255,.035) 0 1px,transparent 1px 7px),linear-gradient(160deg,#2A2C33,#141519 70%);border:1px solid rgba(255,255,255,.08)', html`
    <div style=${S('display:flex;align-items:center;justify-content:space-between')}><span style=${S(`${MONO};font-size:10.5px;font-weight:700;letter-spacing:2.4px;color:#C9CCD3`)}>SPOTTED IN</span>${Avatar(p.src, p.initial, 38, p.bg, 'border:1.5px solid #C9CCD3')}</div>
    <span aria-hidden="true" style=${S('width:40px;height:30px;border-radius:7px;background:linear-gradient(135deg,#F3D58A,#B8913A 55%,#E9C870);box-shadow:inset 0 0 0 1px rgba(0,0,0,.25);background-image:linear-gradient(90deg,transparent 12px,rgba(0,0,0,.25) 12px 13px,transparent 13px 27px,rgba(0,0,0,.25) 27px 28px,transparent 28px),linear-gradient(0deg,transparent 14px,rgba(0,0,0,.25) 14px 15px,transparent 15px),linear-gradient(135deg,#F3D58A,#B8913A 55%,#E9C870)')}></span>
    <div style=${S('display:flex;flex-direction:column;gap:3px')}><h2 style=${S('margin:0;font-size:26px;line-height:1;letter-spacing:.5px;font-weight:800;color:#E8EAEE;text-transform:uppercase;text-shadow:0 1px 0 rgba(0,0,0,.6),0 -1px 0 rgba(255,255,255,.12)')}>${p.name}</h2><span style=${S(`${MONO};font-size:11px;font-weight:700;letter-spacing:1px;color:#9EA2AB`)}>${(p.handle || '').toUpperCase()}${p.since ? ' · SINCE ' + p.since.toUpperCase() : ''}</span></div>
    ${fphCardStats(p, '#E8EAEE', '#F3D58A')}`),
  // R · Route card: navy, with their taste drawn as a subway line across the card, one stop per category.
  R: (p, pickMix, tot) => fphCard(p, pickMix, tot, 'background:linear-gradient(160deg,#1E2A6B,#10183F 65%)', html`
    <div style=${S('display:flex;align-items:center;gap:10px')}>${Avatar(p.src, p.initial, 44, p.bg, 'border:2px solid rgba(250,250,255,.85)')}<span style=${S('min-width:0;display:flex;flex-direction:column;gap:2px')}><h2 style=${S('margin:0;font-size:24px;line-height:1;letter-spacing:-.6px;font-weight:900;color:#FFFFFF')}>${p.name}</h2><span style=${S('font-size:12px;font-weight:700;color:#FFFFFF;opacity:.7')}>${p.handle}${p.handle && p.since ? ' · ' : ''}${p.since && 'Since ' + p.since}</span></span></div>
    ${p.mix.length > 0 && html`<div style=${S('position:relative;display:flex;align-items:flex-start;padding-top:2px')}>${p.mix.slice(0, 4).map((m, i, a) => html`<button key=${m.key} onClick=${() => pickMix(m.key)} aria-label=${'Show ' + m.name} style=${S(`flex:${m.n};min-width:56px;border:0;background:none;padding:0;cursor:pointer;display:flex;flex-direction:column;gap:6px;color:#FFFFFF;font-family:inherit;text-align:left;opacity:${p.cat && p.cat !== m.key ? .35 : 1};transition:opacity .2s`)}>
      <span style=${S('display:flex;align-items:center;width:100%')}><span style=${S(`flex:none;width:14px;height:14px;border-radius:50%;background:#FFFFFF;border:3px solid ${m.col};box-sizing:border-box`)}></span><span style=${S(`flex:1;height:5px;background:${m.col};${i === a.length - 1 ? 'border-radius:0 3px 3px 0' : ''}`)}></span></span>
      <span style=${S('font-size:11.5px;font-weight:800;white-space:nowrap')}>${m.name} <span style=${S(`${MONO};font-size:10px;opacity:.6`)}>${Math.round(m.n / tot * 100)}%</span></span></button>`)}</div>`}
    ${fphCardStats(p, '#FFFFFF', '#FF6B1A')}`, 1),
  // S · Glass card: big transit lines in their colors behind a liquid glass panel that holds the name and numbers.
  S: (p, pickMix, tot) => fphCard(p, pickMix, tot, 'background:#10183F', html`
    <svg aria-hidden="true" viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" style=${S('position:absolute;inset:0;width:100%;height:100%')}>${(p.mix.length ? p.mix : [{ key: '_', col: '#FF6B1A' }]).slice(0, 4).map((m, i) => html`<path key=${m.key} d=${`M-10 ${40 + i * 22} L${120 + i * 22} ${40 + i * 22} Q${170 + i * 22} ${40 + i * 22} ${170 + i * 22} ${-10}`} fill="none" stroke=${m.col} stroke-width="16" stroke-linecap="round" opacity=${p.cat && p.cat !== m.key ? .25 : 1}/>`)}</svg>
    <div style=${S('position:relative;display:flex;justify-content:flex-end')}>${Avatar(p.src, p.initial, 40, p.bg, 'border:2px solid rgba(250,250,255,.9)')}</div>
    <div style=${S(`position:relative;margin:0 -6px -6px;border-radius:16px;padding:12px 14px;${FPJ_GLASS};background:linear-gradient(150deg,rgba(232,236,252,.22),rgba(232,236,252,.08));display:flex;flex-direction:column;gap:8px`)}>
      <div style=${S('display:flex;flex-direction:column;gap:2px')}><h2 style=${S('margin:0;font-size:24px;line-height:1;letter-spacing:-.6px;font-weight:900;color:#FFFFFF')}>${p.name}</h2><span style=${S('font-size:12px;font-weight:700;color:#FFFFFF;opacity:.8')}>${p.handle}${p.handle && p.since ? ' · ' : ''}${p.since && 'Friends Since ' + p.since}</span></div>
      ${fphCardStats(p, '#FFFFFF', '#FFFFFF')}</div>`),
  // T · Pearl card: the same member card in white, with their colors as a curved line bundle.
  T: (p, pickMix, tot) => fphCard(p, pickMix, tot, 'background:linear-gradient(160deg,#FFFFFF,#EEF0F7);border:1px solid rgba(16,24,63,.1)', html`
    <svg aria-hidden="true" viewBox="0 0 320 200" preserveAspectRatio="xMaxYMid slice" style=${S('position:absolute;inset:0;width:100%;height:100%')}>${(p.mix.length ? p.mix : [{ key: '_', col: '#FF6B1A' }]).slice(0, 4).map((m, i) => html`<path key=${m.key} d=${`M${230 + i * 14} -10 L${230 + i * 14} ${60 + i * 10} Q${230 + i * 14} ${90 + i * 10} ${260 + i * 14} ${104 + i * 10} L330 ${104 + i * 10}`} fill="none" stroke=${m.col} stroke-width="6" stroke-linecap="round" opacity=${p.cat && p.cat !== m.key ? .25 : 1}/>`)}</svg>
    <div style=${S('position:relative;display:flex;align-items:center;gap:10px')}>${Avatar(p.src, p.initial, 44, p.bg, '')}<span style=${S(`${MONO};font-size:10.5px;font-weight:700;letter-spacing:1.8px;color:#4A5275`)}>SPOTTED IN</span></div>
    <div style=${S('position:relative;display:flex;flex-direction:column;gap:3px')}><h2 style=${S('margin:0;font-size:28px;line-height:1;letter-spacing:-.8px;font-weight:900;color:#10183F')}>${p.name}</h2><span style=${S('font-size:12.5px;font-weight:700;color:#4A5275')}>${p.handle}${p.handle && p.since ? ' · ' : ''}${p.since && 'Friends Since ' + p.since}</span></div>
    ${fphCardStats(p, '#10183F', '#FF6B1A')}`),
  // U · Glass member card: the member card as tinted liquid glass, its transit lines running behind it and bending through.
  U: (p, pickMix, tot) => fphGlass(p, pickMix, tot, 1),
  // V · Clear glass member card: the same, in clear glass with navy type.
  V: (p, pickMix, tot) => fphGlass(p, pickMix, tot, 0),
};
const fphGlass = (p, pickMix, tot, dark) => { const fg = dark ? '#FFFFFF' : '#10183F', sub = dark ? 'opacity:.75' : 'color:#4A5275';
  const lines = (p.mix.length ? p.mix : [{ key: '_', col: '#FF6B1A' }]).slice(0, 4);
  return html`<div style=${S(`padding:${T(104)} 16px 4px`)}><div style=${S('max-width:528px;margin:0 auto;display:flex;flex-direction:column;gap:14px')}>
  <div style=${S('position:relative')}>
    <svg aria-hidden="true" viewBox="0 0 360 330" preserveAspectRatio="none" style=${S('position:absolute;left:-16px;top:-110px;width:calc(100% + 32px);height:calc(100% + 136px)')}>${lines.map((m, i) => html`<path key=${m.key} d=${`M${215 + i * 18} -10 L${215 + i * 18} ${180 + i * 12} Q${215 + i * 18} ${220 + i * 12} ${255 + i * 18} ${230 + i * 12} L370 ${230 + i * 12}`} fill="none" stroke=${m.col} stroke-width="11" stroke-linecap="round" opacity=${p.cat && p.cat !== m.key ? .25 : 1}/>`)}
</svg>
    <div style=${S(`position:relative;aspect-ratio:1.586;max-height:240px;border-radius:24px;overflow:hidden;box-sizing:border-box;padding:16px 18px;display:flex;flex-direction:column;justify-content:space-between;
      -webkit-backdrop-filter:blur(9px) saturate(190%);backdrop-filter:blur(9px) saturate(190%);
      background:${dark ? 'linear-gradient(140deg,rgba(30,42,107,.78),rgba(16,24,63,.9) 70%)' : 'linear-gradient(140deg,rgba(232,236,252,.5),rgba(232,236,252,.22))'};
      border:1px solid rgba(250,250,255,${dark ? '.28' : '.75'});box-shadow:0 18px 36px rgba(16,24,63,.22),inset 0 1px 0 rgba(250,250,255,${dark ? '.45' : '.95'}),inset 0 -1px 0 rgba(250,250,255,.12),inset 1px 0 0 rgba(250,250,255,.18)`)}>
      <span aria-hidden="true" style=${S(`position:absolute;inset:0;pointer-events:none;background:linear-gradient(118deg,rgba(250,250,255,${dark ? '.2' : '.55'}) 0%,rgba(250,250,255,.05) 34%,transparent 48%,transparent 78%,rgba(250,250,255,${dark ? '.08' : '.25'}) 100%)`)}></span>
      <div style=${S('position:relative;display:flex;align-items:center;gap:10px')}>${Avatar(p.src, p.initial, 44, p.bg, 'border:2px solid rgba(250,250,255,.9)')}<span style=${S(`${MONO};font-size:10.5px;font-weight:700;letter-spacing:1.8px;color:${fg};${dark ? 'opacity:.75' : ''}`)}>SPOTTED IN</span></div>
      <div style=${S('position:relative;display:flex;flex-direction:column;gap:3px')}><h2 style=${S(`margin:0;font-size:28px;line-height:1;letter-spacing:-.8px;font-weight:900;color:${fg}`)}>${p.name}</h2><span style=${S(`font-size:12.5px;font-weight:700;color:${fg};${sub}`)}>${p.handle}${p.handle && p.since ? ' · ' : ''}${p.since && 'Friends Since ' + p.since}</span></div>
      ${fphCardStats(p, fg, '#FF6B1A')}
    </div></div>
  ${p.mix.length > 0 && fphChips(p, pickMix, tot)}</div></div>`; };
// A member card shell (bank card proportions) with content inside, and the taste chips under it.
const fphCard = (p, pickMix, tot, bg, inner, noChips) => html`<div style=${S(`padding:${T(104)} 16px 4px`)}><div style=${S('max-width:528px;margin:0 auto;display:flex;flex-direction:column;gap:14px')}>
  <div style=${S(`position:relative;aspect-ratio:1.586;max-height:240px;border-radius:22px;${bg};overflow:hidden;box-shadow:0 14px 30px rgba(16,24,63,.22);box-sizing:border-box;padding:16px 18px;display:flex;flex-direction:column;justify-content:space-between`)}>${inner}</div>
  ${!noChips && p.mix.length > 0 && fphChips(p, pickMix, tot)}</div></div>`;
const fphCardStats = (p, fg, acc) => html`<div style=${S('position:relative;display:flex;gap:18px')}>${p.counts.map(([n, l], i) => { const on = p.tab === ['saved', 'been', 'lists'][i]; return html`<button key=${l} onClick=${() => p.tabs[[1, 2, 0][i]].pick()} aria-pressed=${on} style=${S(`border:0;background:none;padding:0 0 4px;color:${fg};font-family:inherit;cursor:pointer;display:flex;align-items:baseline;gap:5px;border-bottom:2px solid ${on ? acc : 'transparent'}`)}><span ref=${fpCount(n)} style=${S(`${MONO};font-size:17px;font-weight:700`)}>${n}</span><span style=${S('font-size:11.5px;font-weight:700;opacity:.7')}>${l === 'SPOTS' ? 'Spots' : l === 'LISTS' ? 'Lists' : 'Been'}</span></button>`; })}</div>`;
function FriendProfileJ(v) {
  const p = v.frProf, tot = p.mix.reduce((a, m) => a + m.n, 0) || 1;
  const card = (x, i) => html`<div key=${x.key} class="fp-row" role="button" tabindex="0" aria-label=${'Open ' + x.name} onClick=${() => p.toggleSpot(x.key)} onKeyDown=${e => { if (e.key === 'Enter') p.toggleSpot(x.key); }} style=${S(`animation-delay:${Math.min(i, 10) * 40}ms;background:#FFFFFF;border:1px solid rgba(16,24,63,.08);border-radius:20px;overflow:hidden;display:flex;flex-direction:column;cursor:pointer`)}>
    <span style=${S(`position:relative;height:118px;background:${tintOf(x.col)};display:flex;align-items:center;justify-content:center;overflow:hidden`)}>${CatIcon(x.emoji, 30, x.col)}${Photo(x.img)}
      ${x.been && html`<span style=${S(`position:absolute;left:8px;top:8px;height:24px;padding:0 9px;border-radius:999px;${FPJ_INK};color:#FFFFFF;font-size:11px;font-weight:800;display:flex;align-items:center;gap:4px`)}>${Ico('M5 12l5 5 9-10', 11, '#FFFFFF', 3)}Been</span>`}
      ${x.mine ? html`<span aria-label="On Your Map" style=${S('position:absolute;right:8px;top:8px;width:32px;height:32px;border-radius:50%;background:#1F9D6B;display:flex;align-items:center;justify-content:center;animation:fpPop .3s cubic-bezier(.3,1.6,.5,1)')}>${Ico('M5 12l5 5 9-10', 14, '#FFFFFF', 3)}</span>`
        : html`<button class="lg" onClick=${e => { e.stopPropagation(); x.save(e); }} aria-label=${'Save ' + x.name + ' To My Map'} style=${S(`position:absolute;right:8px;top:8px;width:32px;height:32px;border-radius:50%;padding:0;${FPJ_INK};display:flex;align-items:center;justify-content:center;cursor:pointer`)}>${Ico('M12 5v14M5 12h14', 14, '#FFFFFF', 2.8)}</button>`}</span>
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
  const fph = fphVar();
  return html`
  <section role="dialog" aria-modal="true" aria-label=${p.name + '’s Profile'} class="fr-anim" style=${S(FPL_BG)}>
    <div style=${S(`position:absolute;z-index:3;top:${T(52)};right:14px`)}><button class="lg" onClick=${p.back} aria-label=${'Close ' + p.name + '’s Profile'} style=${S(`width:40px;height:40px;border-radius:50%;padding:0;${fph === 'J' ? FPJ_INK : 'background:#FFFFFF;border:1px solid rgba(16,24,63,.12)'};display:flex;align-items:center;justify-content:center;cursor:pointer`)}>${Ico('M6 6l12 12 M18 6L6 18', 16, fph === 'J' || THEME.dark ? '#FFFFFF' : '#10183F', 2.6)}</button></div>
    <div class="noscroll" style=${S('flex:1;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch')}>
      ${fph === 'J' ? html`
      <div style=${S(`position:relative;overflow:hidden;background:linear-gradient(170deg,#1A2560,#10183F 70%);padding:${T(54)} 16px 18px;border-radius:0 0 28px 28px`)}>
        <svg aria-hidden="true" viewBox="0 0 400 260" preserveAspectRatio="xMaxYMin slice" style=${S('position:absolute;inset:0;width:100%;height:100%;opacity:.32')}>${AC_LINE.map((c, i) => html`<path key=${c} d=${`M${250 + i * 16} -10 L${250 + i * 16} ${70 + i * 8} Q${250 + i * 16} ${100 + i * 10} ${280 + i * 16} ${116 + i * 10} L420 ${116 + i * 10}`} fill="none" stroke=${c} stroke-width="5" stroke-linecap="round"/>`)}</svg>
        <div style=${S('position:relative;max-width:528px;margin:0 auto;display:flex;flex-direction:column;gap:14px')}>
          <div style=${S('display:flex;align-items:center;gap:14px;padding-right:52px')}>
            ${Avatar(p.src, p.initial, 64, p.bg, 'border:2px solid rgba(250,250,255,.85)')}
            <div style=${S('min-width:0;display:flex;flex-direction:column;gap:4px')}>
              <h2 style=${S('margin:0;font-size:28px;line-height:1.05;letter-spacing:-.7px;font-weight:900;color:#FFFFFF;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${p.name}</h2>
              <span style=${S('display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:13.5px;font-weight:700;color:#FFFFFF')}>${p.handle && html`<span style=${S('opacity:.8')}>${p.handle}</span>`}${p.handle && p.since && html`<span style=${S('opacity:.4')}>·</span>`}${p.since && html`<span style=${S('opacity:.8')}>Friends Since ${p.since}</span>`}</span>
            </div>
          </div>
          <div style=${S(`display:grid;grid-template-columns:repeat(3,minmax(0,1fr));border-radius:18px;overflow:hidden;${FPJ_GLASS}`)}>${p.counts.map(([n, l], i) => { const on = p.tab === ['saved', 'been', 'lists'][i]; return html`<button key=${l} onClick=${() => p.tabs[[1, 2, 0][i]].pick()} aria-pressed=${on} style=${S(`position:relative;border:0;${i ? 'border-left:1px solid rgba(250,250,255,.14);' : ''}background:${on ? 'rgba(232,236,252,.12)' : 'transparent'};padding:12px 14px;color:#FFFFFF;font-family:inherit;text-align:left;cursor:pointer;display:flex;flex-direction:column;gap:3px;transition:background .2s`)}><span ref=${fpCount(n)} style=${S('font-size:24px;line-height:1;font-weight:900')}>${n}</span><span style=${S('font-size:12px;font-weight:700;opacity:.75')}>${l === 'SPOTS' ? 'Spots' : l === 'LISTS' ? 'Lists' : 'Been There'}</span>${on && html`<span style=${S('position:absolute;left:14px;right:14px;bottom:0;height:2.5px;border-radius:2px;background:#FF6B1A')}></span>`}</button>`; })}</div>
          ${p.mix.length > 0 && html`<div style=${S(`border-radius:18px;padding:12px 14px;${FPJ_GLASS};display:flex;flex-direction:column;gap:10px`)}>
            <span style=${S('display:flex;align-items:center;justify-content:space-between;gap:8px')}><span style=${S('font-size:13.5px;font-weight:800;color:#FFFFFF')}>${p.name}’s Taste</span>${p.cat ? html`<button onClick=${() => p.pickCat('')} style=${S('border:0;background:none;padding:0;color:#FFFFFF;opacity:.8;font-family:inherit;font-size:12px;font-weight:700;cursor:pointer')}>Show All</button>` : html`<span style=${S('font-size:11.5px;font-weight:600;color:#FFFFFF;opacity:.55')}>Tap To Filter</span>`}</span>
            <div style=${S('display:flex;height:8px;border-radius:999px;overflow:hidden;gap:2px')}>${p.mix.map(m => html`<button key=${m.key} onClick=${() => pickMix(m.key)} aria-label=${'Show ' + m.name + ' (' + m.n + ')'} aria-pressed=${p.cat === m.key} style=${S(`flex:${m.n};border:0;padding:0;background:${m.col};cursor:pointer;opacity:${p.cat && p.cat !== m.key ? .25 : 1};transition:opacity .2s`)}></button>`)}</div>
            <div style=${S('display:flex;flex-wrap:wrap;gap:4px 14px')}>${p.mix.map(m => html`<button key=${m.key} onClick=${() => pickMix(m.key)} style=${S(`border:0;background:none;padding:2px 0;color:#FFFFFF;font-family:inherit;font-size:12px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;gap:6px;opacity:${p.cat && p.cat !== m.key ? .45 : 1}`)}><span style=${S(`width:7px;height:7px;border-radius:50%;background:${m.col}`)}></span>${m.name}<span style=${S(`${MONO};font-size:11px;opacity:.6`)}>${Math.round(m.n / tot * 100)}%</span></button>`)}</div>
          </div>`}
        </div>
      </div>` : FPJ_HEAD[fph](p, pickMix, tot)}
      <div style=${S(`max-width:560px;margin:0 auto;padding:18px 16px ${B(28)};display:flex;flex-direction:column;gap:14px`)}>
        ${p.badges.length > 0 && fpjBadges(p)}
        <div style=${S('border-radius:20px;padding:12px 12px 12px 14px;display:flex;align-items:center;gap:12px;background:#FFFFFF;border:1px solid rgba(16,24,63,.08)')}>
          <span style=${S(`width:38px;height:38px;flex:none;border-radius:12px;background:${shareAll ? tintOf('#1F9D6B') : 'rgba(16,24,63,.06)'};display:flex;align-items:center;justify-content:center`)}>${Ico(shareAll ? 'M5 12l5 5 9-10' : 'M4 12v7h16v-7 M12 3v12 M7 8l5-5 5 5', 18, shareAll ? '#1F9D6B' : '#10183F', 2.4)}</span>
          <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:2px')}><span style=${S('font-size:14.5px;font-weight:800;color:#10183F')}>${shareAll ? 'You’re Sharing Everything' : 'Share Back With ' + p.name}</span><span style=${S('font-size:12.5px;font-weight:600;color:#4A5275;line-height:1.35')}>${p.name} shares ${!p.sharing ? 'nothing yet' : p.onlyBeen ? 'the places they’ve been' : 'all their spots'} with you.${shareAll ? '' : mine === 'been' ? ' You share where you’ve been.' : ' You don’t share anything yet.'}</span></span>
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
    <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:3px')}>${frMono('YOUR USERNAME')}<span style=${S('font-size:17px;font-weight:900;font-style:italic;color:#10183F;overflow:hidden;text-overflow:ellipsis')}>@${u.name}</span></span>
    <button onClick=${u.edit} style=${S('height:34px;padding:0 14px;border-radius:999px;border:0;background:rgba(16,24,63,.07);color:#10183F;font-family:inherit;font-size:13px;font-weight:800;cursor:pointer')}>Change</button></div>`;
  return html`<form onSubmit=${u.save} style=${S(`${ROW};border-radius:18px;padding:12px 14px;display:flex;flex-direction:column;gap:8px`)}>
    <label for="fr-user" style=${S(bare ? 'position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)' : '')}>${frMono(u.has ? 'CHANGE YOUR USERNAME' : 'PICK A USERNAME')}</label>
    <div style=${S('display:flex;gap:8px;align-items:center')}>
      <span style=${S('flex:1;min-width:0;height:44px;border-radius:14px;background:#fff;border:1.5px solid rgba(16,24,63,.12);display:flex;align-items:center;padding:0 12px;gap:2px')}>
        <span aria-hidden="true" style=${S('font-size:16px;font-weight:800;color:#4A5275')}>@</span>
        <input id="fr-user" value=${u.draft} onInput=${u.onInput} autocapitalize="none" autocorrect="off" spellcheck="false" autocomplete="username" maxlength="21" placeholder="kotis" style=${S('flex:1;min-width:0;border:0;outline:none;background:transparent;font-family:inherit;font-size:16px;font-weight:700;color:#10183F')}/>
      </span>
      <button type="submit" disabled=${u.busy} class=${u.busy ? 'ai-busy' : ''} style=${S('height:44px;padding:0 16px;border-radius:999px;border:0;background:#FF6B1A;color:#fff;font-family:inherit;font-size:14px;font-weight:800;cursor:pointer')}>${u.busy ? 'Saving…' : 'Save'}</button>
      ${u.has && html`<button type="button" onClick=${u.cancel} style=${S('height:44px;padding:0 12px;border-radius:999px;border:0;background:transparent;color:#4A5275;font-family:inherit;font-size:13px;font-weight:800;cursor:pointer')}>Cancel</button>`}
    </div>
    ${u.msg ? html`<div role="status" style=${S('font-size:12.5px;font-weight:700;color:#E8242C')}>${Lines(u.msg)}</div>` : !bare && html`<div style=${S('font-size:12px;font-weight:600;color:#4A5275')}>Friends can find you by it.</div>`}
  </form>`;
}

// Accounts without a username pick one before going on (it's how friends find each other).
function UsernameGate(v) {
  return html`<div role="dialog" aria-modal="true" aria-label="Pick A Username" style=${S('position:absolute;inset:0;z-index:1150;background:rgba(16,24,63,.35);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:20px')}>
    <div class="lg" style=${S(`${GL2};width:100%;max-width:360px;border-radius:32px;padding:22px 18px 18px;display:flex;flex-direction:column;gap:14px`)}>
      <div style=${S('display:flex;flex-direction:column;gap:6px;padding:0 4px')}>
        ${frMono('NEW · FRIENDS')}
        ${frH('Pick A', 'Username', 30)}
        <div style=${S('font-size:14px;font-weight:600;line-height:1.45;color:#3C4466')}>Friends can find you by it.<br/>You can change it any time in Your Account.</div>
      </div>
      ${UsernameCard(v.frUser, true)}
    </div>
  </div>`;
}

function FriendAddSheet(v) {
  const a = v.frAdd, btn = (t, on, bg, fg) => html`<button onClick=${on} style=${S(`height:34px;padding:0 14px;border-radius:999px;border:0;background:${bg};color:${fg};font-family:inherit;font-size:13px;font-weight:800;cursor:pointer;white-space:nowrap`)}>${t}</button>`;
  const who = (f, sub, right) => html`<div key=${f.id} style=${S('display:flex;align-items:center;gap:11px;min-height:48px')}>${Avatar(f.src, f.initial, 40, f.bg)}<div style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:2px')}><span style=${S('font-size:15px;font-weight:900;color:#10183F')}>${f.name}</span>${sub && html`<span style=${S('font-size:12px;font-weight:600;color:#4A5275')}>${sub}</span>`}</div>${right}</div>`;
  const act = r => r.status === 'friends' ? html`<button onClick=${r.open} style=${S('height:34px;padding:0 12px;border-radius:999px;border:0;background:transparent;color:#16805A;font-family:inherit;font-size:13px;font-weight:800;cursor:pointer;display:flex;align-items:center;gap:4px')}>${Ico('M5 12l5 5 9-10', 13, 'currentColor', 2.8)}Friends</button>`
    : r.status === 'sent' ? html`<span style=${S('font-size:13px;font-weight:800;color:#4A5275;padding:0 6px')}>Requested</span>`
    : r.status === 'incoming' ? btn('Accept', r.accept, '#FF6B1A', '#fff') : btn('Add', r.add, '#FF6B1A', '#fff');
  return Sheet('Add A Friend', a.close, html`
    <div role="search" style=${S('display:flex;align-items:center;gap:8px;height:48px;border-radius:999px;background:#fff;border:1.5px solid rgba(16,24,63,.12);padding:0 8px 0 14px')}>
      ${Ico('M11 18a7 7 0 1 0 0-14a7 7 0 0 0 0 14z M20 20l-4-4', 18, '#4A5275')}
      <input value=${a.q} onInput=${a.onQ} aria-label="Find By Username" placeholder="Find by username" autocapitalize="none" autocorrect="off" spellcheck="false" style=${S('flex:1;min-width:0;border:0;outline:none;background:transparent;font-family:inherit;font-size:16px;font-weight:700;color:#10183F')}/>
      ${a.q && html`<button onClick=${a.clearQ} aria-label="Clear" style=${S('width:32px;height:32px;border-radius:50%;border:0;background:rgba(16,24,63,.07);color:#10183F;display:flex;align-items:center;justify-content:center;cursor:pointer')}>${Ico('M6 6l12 12M18 6L6 18', 14)}</button>`}
    </div>
    ${a.searching && html`<div style=${S('font-size:13px;font-weight:600;color:#4A5275')}>Looking…</div>`}
    ${a.none && html`<div style=${S('font-size:13px;font-weight:600;color:#4A5275')}>${a.none}</div>`}
    ${a.results.map(r => who(r, r.handle, act(r)))}
    ${!a.q && UsernameCard(v.frUser)}
    <div style=${S(`${ROW};border-radius:22px;padding:16px;display:flex;flex-direction:column;gap:12px`)}>
      <div style=${S('font-size:14px;font-weight:700;line-height:1.4;color:#10183F')}>Or send your friend link.<br/>When they open it, you’ll get a request here.</div>
      <div style=${S(`${MONO};font-size:11px;font-weight:700;color:#4A5275;word-break:break-all`)}>${a.link || '…'}</div>
      <div style=${S('display:flex;gap:8px')}>
        <button onClick=${a.share} style=${S('flex:1;height:42px;border-radius:999px;border:0;background:#FF6B1A;color:#fff;font-family:inherit;font-size:14px;font-weight:800;cursor:pointer;box-shadow:0 4px 10px rgba(255,107,26,.3)')}>Share My Link</button>
        <button onClick=${a.copy} style=${S('height:42px;padding:0 16px;border-radius:999px;border:0;background:rgba(16,24,63,.07);color:#10183F;font-family:inherit;font-size:14px;font-weight:800;cursor:pointer')}>Copy</button>
      </div>
    </div>
    ${a.incoming.length > 0 && html`${frMono('REQUESTS · ' + a.incoming.length)}${a.incoming.map(r => who(r, 'Wants to be friends · ' + r.when, html`<span style=${S('display:flex;gap:6px')}>${btn('Accept', r.accept, '#FF6B1A', '#fff')}${btn('Decline', r.decline, 'rgba(16,24,63,.07)', '#10183F')}</span>`))}`}
    ${a.outgoing.length > 0 && html`${frMono('WAITING FOR A YES · ' + a.outgoing.length)}${a.outgoing.map(r => who(r, 'Sent ' + r.when, btn('Cancel', r.cancel, 'rgba(16,24,63,.07)', '#10183F')))}`}
    ${a.friends.length > 0 && html`${frMono('YOUR FRIENDS · ' + a.friends.length)}${a.friends.map(f => who(f, f.confirm ? 'Remove ' + f.name + '? They aren’t told.' : '', f.confirm
        ? html`<span style=${S('display:flex;gap:6px')}>${btn('Remove', f.sure, '#E8242C', '#fff')}${btn('Keep', f.notSure, 'rgba(16,24,63,.07)', '#10183F')}</span>`
        : btn('Remove', f.remove, 'rgba(232,36,44,.1)', '#C21D24')))}`}`, 'Done', 1070);
}

function FriendSeeSheet(v) {
  const e = v.frSee;
  return Sheet('What Friends See', e.close, html`
    ${frMono('WHEN YOU ADD OR VISIT A SPOT')}
    <div role="radiogroup" aria-label="What friends see" style=${S('display:flex;flex-direction:column;gap:8px')}>
      ${e.modes.map(m => html`<button key=${m.key} role="radio" aria-checked=${m.on} onClick=${m.pick} style=${S(`display:flex;align-items:center;gap:12px;padding:13px 14px;border-radius:18px;border:0;font-family:inherit;cursor:pointer;text-align:left;color:#10183F;${m.on ? 'background:#FFFFFF;box-shadow:0 0 0 2px #FF6B1A' : 'background:rgba(255,255,255,.55)'}`)}>
        <span aria-hidden="true" style=${S(`width:20px;height:20px;flex:none;border-radius:50%;box-sizing:border-box;border:${m.on ? '6px solid #FF6B1A' : '2px solid rgba(16,24,63,.3)'};background:#fff`)}></span>
        <span style=${S('display:flex;flex-direction:column;gap:2px')}><span style=${S('font-size:15px;font-weight:900')}>${m.label}</span><span style=${S('font-size:12px;font-weight:600;color:#4A5275')}>${m.sub}</span></span></button>`)}
    </div>
    ${frMono('LISTS FRIENDS CAN OPEN')}
    ${e.noLists ? html`<div style=${S('font-size:13px;font-weight:600;color:#4A5275')}>Make a list on the Lists tab, then share it with friends here.</div>` : html`
    <div style=${S(`${ROW};border-radius:20px;padding:4px 14px`)}>
      ${e.lists.map(l => html`<button key=${l.key} role="switch" aria-checked=${l.on} onClick=${l.toggle} style=${S('width:100%;display:flex;align-items:center;gap:12px;min-height:50px;border:0;background:none;padding:0;color:#10183F;font-family:inherit;cursor:pointer;text-align:left')}><span aria-hidden="true" style=${S(`width:12px;height:12px;flex:none;border-radius:4px;background:${l.col}`)}></span><span style=${S('flex:1;min-width:0;font-size:15px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${l.name}</span>${frSw(l.on)}</button>`)}
    </div>`}
    ${frMono('ONE SPOT AT A TIME')}
    <div style=${S(`${ROW};border-radius:20px;padding:12px 14px;display:flex;align-items:center;gap:12px`)}>${Ico(LOCK_I, 20, '#4A5275')}<div style=${S('flex:1;font-size:13px;font-weight:600;line-height:1.4;color:#10183F')}>Any spot can stay just yours.<br/>Edit → <b>Keep This One From Friends</b>.${e.kept ? html`<br/><span style=${S('color:#4A5275')}>${e.kept} kept so far.</span>` : ''}</div></div>
    <div style=${S('font-size:12px;font-weight:600;line-height:1.45;color:#4A5275')}>Friends never see your home, notes or plans.</div>`, 'Done', 1070);
}

function TabBar(v) {
  // Round 2 deep glass: a clear frosted pill with the tabs, and a separate light glass + button.
  const on = fg => fg === '#1B3DB8';
  const tab = (go, fg, label, icon) => on(fg) ? html`
    <button onClick=${go} aria-current="page" aria-label=${label} style=${S('height:48px;min-width:0;padding:0 16px;border:none;border-radius:999px;background:#FFFFFF;color:#10183F;display:flex;align-items:center;justify-content:center;gap:6px;font-size:13px;font-weight:800;cursor:pointer;box-shadow:0 4px 12px rgba(16,24,63,.14),inset 0 1px 0 #fff;flex:none')}>${icon}<span>${label}</span></button>` : html`
    <button onClick=${go} aria-label=${label} style=${S('width:48px;height:48px;flex:none;border:none;border-radius:50%;background:transparent;color:#10183F;display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0')}>${icon}</button>`;
  const show = (v.hasSel && v.onMapTab) || (v.frOpen && v.frProf) ? 'none' : 'flex';
  return html`
  <nav aria-label="Tabs" class="lg" style=${S(`position:absolute;left:16px;right:92px;bottom:${B(22)};height:64px;z-index:950;${GLX};border-radius:999px;display:${show};align-items:center;justify-content:space-between;padding:0 8px`)}>
    ${tab(v.goMap, v.tabMapFg, 'Map', Ico('M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12Z M12 6.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5', 20))}
    ${tab(v.goExplore, v.tabExFg, 'Explore', html`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle><path d="M15.5 8.5l-2 5-5 2 2-5z"></path></svg>`)}
    ${tab(v.goPlan, v.tabPlanFg, 'Route', html`<span style=${S(`position:relative;display:flex;margin-right:${v.planCount > 0 && on(v.tabPlanFg) ? 8 : 0}px`)}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6" cy="18" r="2.5"></circle><circle cx="18" cy="6" r="2.5"></circle><path d="M8.5 18H15a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h6.5"></path></svg>${v.planCount > 0 && html`<span style=${S('position:absolute;top:-7px;right:-11px;min-width:17px;height:17px;padding:0 4px;border-radius:999px;background:#FF6B1A;color:#fff;font-size:10px;font-weight:800;display:flex;align-items:center;justify-content:center;border:2px solid #FFFFFF')}>${v.planCount}</span>`}</span>`)}
    ${tab(v.goLists, v.tabListFg, 'Lists', html`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4" width="7" height="7" rx="2"></rect><rect x="13" y="4" width="7" height="7" rx="2"></rect><rect x="4" y="13" width="7" height="7" rx="2"></rect><rect x="13" y="13" width="7" height="7" rx="2"></rect></svg>`)}
  </nav>
  <button onClick=${v.openAdd} aria-label="Add A Spot" style=${S(`position:absolute;right:16px;bottom:${B(22)};z-index:950;width:64px;height:64px;border-radius:50%;border:0;background:#FF6B1A;box-shadow:0 6px 14px rgba(255,107,26,.32);color:#FFFFFF;display:${show};align-items:center;justify-content:center;cursor:pointer;padding:0`)}>${Ico('M12 5v14M5 12h14', 26, 'currentColor', 2.8)}</button>`;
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
  const found = v.aiMulti && html`
    <div style=${S('display:flex;align-items:baseline;justify-content:space-between;gap:8px')}>
      <h2 style=${S('margin:0;font-size:18px;font-weight:900;font-style:italic')}>Found ${v.aiCount} Places</h2>
      <span style=${S(`font-family:var(--mono);font-size:10.5px;font-weight:700;color:${v.aiConfHigh ? '#1F9D6B' : '#B4570B'}`)}>${v.aiConfHigh ? 'HIGH CONFIDENCE' : 'CHECK THE DETAILS'}</span>
    </div>
    <ul style=${S('list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px')}>
      ${v.aiRows.map((r, i) => html`
      <li key=${i} style=${S(`display:flex;align-items:center;gap:6px;padding:4px 12px 4px 4px;border-radius:18px;${ROW};${r.on ? 'box-shadow:0 0 0 2px #FF6B1A' : ''}`)}>
        <button onClick=${r.onPick} style=${S('flex:1;min-width:0;display:flex;align-items:center;gap:12px;padding:6px 8px;border:none;background:none;text-align:left;cursor:pointer;color:#10183F')}>
          <span style=${S(`width:36px;height:36px;flex:none;border-radius:12px;background:${r.bg};display:flex;align-items:center;justify-content:center`)}>${CatIcon(r.emoji, 18, r.bg === '#FFC425' ? '#10183F' : '#fff')}</span>
          <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:2px')}><span style=${S('font-size:15px;font-weight:800')}>${r.name}</span><span style=${S('font-family:var(--mono);font-size:10.5px;color:#3A4470;text-transform:uppercase')}>${r.sub}</span></span>
        </button>
        <button onClick=${r.onCheck} role="checkbox" aria-checked=${r.checked} aria-label=${'Include ' + r.name} style=${S(`flex:none;width:26px;height:26px;border-radius:9px;padding:0;cursor:pointer;display:flex;align-items:center;justify-content:center;${r.checked ? 'border:none;background:#1B3DB8;color:#fff' : 'border:2px solid rgba(16,24,63,.3);background:transparent'}`)}>${r.checked && Ico('M5 12l5 5 9-10', 14, 'currentColor', 3)}</button>
      </li>`)}
    </ul>`;

  const linkBlock = html`
    <div style=${col6}>
      <label for="f-url" style=${lab}>LINK</label>
      <div class="fld" style=${S('display:flex;align-items:center;gap:8px;height:52px;padding:0 8px 0 14px;border-radius:16px;background:rgba(255,255,255,.75);border:1.5px solid rgba(16,24,63,.12)')}>
        <input id="f-url" value=${f.url} onChange=${v.onUrl} placeholder="TikTok, IG, Threads Or Maps Link" style=${S('flex:1;min-width:0;border:none;background:transparent;font-family:var(--mono);font-size:13px;font-weight:500;color:#10183F;outline:none')} />
        ${v.hasSrcBadge ? html`<span style=${S(`flex:none;height:28px;padding:0 10px;border-radius:10px;background:${v.srcBadgeBg};color:#fff;font-family:var(--mono);font-size:10px;font-weight:700;letter-spacing:1px;display:flex;align-items:center`)}>${v.srcShort}</span>`
          : html`<button onClick=${v.pasteUrl} style=${S('flex:none;height:34px;padding:0 12px;border-radius:10px;border:none;background:#FFC425;color:#10183F;font-weight:800;font-size:13px;cursor:pointer')}>Paste</button>`}
      </div>
    </div>
    ${v.aiBusy ? busyCard(v.aiReads) : v.aiShow && !v.aiMulti && html`
    <button onClick=${v.aiRun} style=${S(`${darkCard};flex-direction:row;align-items:center;border:none;cursor:pointer;text-align:left`)}>${sparkle}<span style=${S('display:flex;flex-direction:column;gap:2px')}><span style=${S('font-size:15px;font-weight:900;font-style:italic')}>${plain(v.aiBtn)}</span><span style=${S('font-family:var(--mono);font-size:10.5px;font-weight:500;color:#C4D0FF')}>${v.aiReads}</span></span></button>`}
    ${v.aiCityAsk && html`
    <div role="alert" class="lg" style=${S(`${GL};border-radius:22px;padding:14px;display:flex;flex-direction:column;gap:10px`)}>
      <div style=${S('display:flex;align-items:center;gap:12px')}>
        <span aria-hidden="true" style=${S('width:44px;height:44px;flex:none;border-radius:14px;background:#FFC425;display:flex;align-items:center;justify-content:center;font-size:24px;box-shadow:inset 0 2px 1px rgba(255,255,255,.6)')}><span class="emo">${v.aiCityAsk.emoji}</span></span>
        <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:3px')}><span style=${S('font-size:16px;font-weight:900;font-style:italic;line-height:1.15')}>${v.aiCityAsk.title}</span><span style=${S('font-size:12.5px;font-weight:600;color:#4A5275;line-height:1.3')}>${v.aiCityAsk.sub}</span></span>
      </div>
      <div style=${S('display:grid;grid-template-columns:1fr 1.4fr;gap:8px')}>
        <button onClick=${v.aiCityAsk.stay} style=${S('height:42px;border-radius:999px;border:1.5px solid rgba(16,24,63,.14);background:rgba(255,255,255,.6);color:#10183F;font-weight:800;font-size:13.5px;cursor:pointer')}>${v.aiCityAsk.stayLbl}</button>
        <button onClick=${v.aiCityAsk.go} style=${S('height:42px;border-radius:999px;border:0;background:#10183F;color:#FFC425;font-weight:800;font-size:13.5px;cursor:pointer;box-shadow:inset 0 1.5px 0 rgba(255,255,255,.25)')}>${v.aiCityAsk.btn}</button>
      </div>
    </div>`}
    ${v.aiHasMsg && status(v.aiMsg)}
    ${found}
    ${!f.url && hint('Paste a post or a Google Maps link and AI fills in the rest. It even listens to what’s said out loud.')}`;

  const videoBlock = html`
    <div style=${col6}>
      <span style=${lab}>VIDEO</span>
      <label for="f-video" style=${S('min-height:120px;border-radius:20px;border:1.5px dashed rgba(16,24,63,.3);background:rgba(255,255,255,.5);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;cursor:pointer;color:#10183F;padding:16px;text-align:center')}>
        <span style=${S('width:44px;height:44px;border-radius:14px;background:#10183F;color:#FFC425;display:flex;align-items:center;justify-content:center')}>${Ico('M4 6h12v12H4z M16 10l4-2v8l-4-2', 22)}</span>
        <span style=${S('font-size:15px;font-weight:900;font-style:italic')}>Pick A Video From Your Phone</span>
        <span style=${S('font-family:var(--mono);font-size:10.5px;font-weight:700;color:#3A4470')}>AUDIO + 3 FRAMES · UP TO 10 MIN</span>
      </label>
      <input id="f-video" type="file" accept="video/*" onChange=${v.onVideo} style=${S('position:absolute;width:1px;height:1px;opacity:0;pointer-events:none')} />
    </div>
    ${v.aiBusy && busyCard('AUDIO · ON-SCREEN TEXT')}
    ${v.aiCityAsk && html`
    <div role="alert" class="lg" style=${S(`${GL};border-radius:22px;padding:14px;display:flex;flex-direction:column;gap:10px`)}>
      <div style=${S('display:flex;align-items:center;gap:12px')}>
        <span aria-hidden="true" style=${S('width:44px;height:44px;flex:none;border-radius:14px;background:#FFC425;display:flex;align-items:center;justify-content:center;font-size:24px;box-shadow:inset 0 2px 1px rgba(255,255,255,.6)')}><span class="emo">${v.aiCityAsk.emoji}</span></span>
        <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:3px')}><span style=${S('font-size:16px;font-weight:900;font-style:italic;line-height:1.15')}>${v.aiCityAsk.title}</span><span style=${S('font-size:12.5px;font-weight:600;color:#4A5275;line-height:1.3')}>${v.aiCityAsk.sub}</span></span>
      </div>
      <div style=${S('display:grid;grid-template-columns:1fr 1.4fr;gap:8px')}>
        <button onClick=${v.aiCityAsk.stay} style=${S('height:42px;border-radius:999px;border:1.5px solid rgba(16,24,63,.14);background:rgba(255,255,255,.6);color:#10183F;font-weight:800;font-size:13.5px;cursor:pointer')}>${v.aiCityAsk.stayLbl}</button>
        <button onClick=${v.aiCityAsk.go} style=${S('height:42px;border-radius:999px;border:0;background:#10183F;color:#FFC425;font-weight:800;font-size:13.5px;cursor:pointer;box-shadow:inset 0 1.5px 0 rgba(255,255,255,.25)')}>${v.aiCityAsk.btn}</button>
      </div>
    </div>`}
    ${v.aiHasMsg && status(v.aiMsg)}
    ${found}
    ${hint('The video stays on your phone. Only the sound and three stills are sent so AI can find the places.')}`;

  const nameField = html`
    <div style=${col6}>
      <label for="f-name" style=${lab}>PLACE NAME</label>
      <input id="f-name" value=${f.name} onChange=${v.onName} autocomplete="off" placeholder="Start Typing, E.g. Devoción" style=${S(`height:52px;${inp};font-size:16px;font-weight:600`)} />
      ${v.suggBusy && html`<div role="status" style=${S('font-family:var(--mono);font-size:11px;font-weight:700;color:#3A4470')}>LOOKING IT UP…</div>`}
      ${v.hasSugg && html`
      <div style=${S(`display:flex;flex-direction:column;border-radius:18px;overflow:hidden;${ROW}`)}>
        <div style=${S('display:flex;align-items:center;justify-content:space-between;padding:9px 14px 6px')}>
          <span style=${S('font-family:var(--mono);font-size:10px;font-weight:700;letter-spacing:1px;color:#3A4470;text-transform:uppercase')}>${v.suggTitle}</span>
          <button onClick=${v.closeSugg} style=${S('border:0;background:transparent;color:#1B3DB8;font-weight:800;font-size:12px;cursor:pointer;padding:0')}>None Of These</button>
        </div>
        ${v.suggRows.map((r, i) => html`
        <button key=${i} onClick=${r.onPick} style=${S('display:flex;align-items:center;gap:10px;text-align:left;padding:9px 14px;border:0;border-top:1px solid rgba(16,24,63,.07);background:transparent;cursor:pointer;color:#10183F')}>
          <span style=${S(`width:32px;height:32px;border-radius:11px;background:${r.bg};flex:none;display:flex;align-items:center;justify-content:center`)}>${CatIcon(r.emoji, 16, r.bg === '#FFC425' ? '#10183F' : '#fff')}</span>
          <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:1px')}><span style=${S('font-weight:800;font-size:14px')}>${r.name}</span><span style=${S('font-family:var(--mono);font-size:10.5px;color:#3A4470')}>${r.sub}</span></span>
        </button>`)}
        ${v.suggGoogle && html`<div style=${S('padding:6px 14px 8px;border-top:1px solid rgba(16,24,63,.07);font-family:var(--mono);font-size:10px;font-weight:700;color:#5A6080;text-align:right')}>SUGGESTIONS FROM GOOGLE</div>`}
      </div>`}
      ${v.webShow && html`<button onClick=${v.webFind} style=${S(`${darkCard};flex-direction:row;align-items:center;padding:10px 12px;border:none;cursor:pointer;text-align:left`)}>${sparkle}<span style=${S('font-size:14px;font-weight:900;font-style:italic')}>${plain(v.webLabel)}</span></button>`}
      ${v.webBusy && html`<div role="status" style=${S(darkCard)}><div style=${S('display:flex;align-items:center;gap:10px')}>${sparkle}<span style=${S('font-size:15px;font-weight:900;font-style:italic')}>Searching The Web</span></div><div class="ai-bar" style=${S('height:6px;border-radius:3px;background:rgba(255,255,255,.15)')}></div></div>`}
      ${v.webHasMsg && status(v.webMsg)}
    </div>`;

  const details = html`
    <h2 style=${S('margin:6px 0 0;font-size:18px;font-weight:900;font-style:italic')}>${f.id ? 'Details' : mode === 'name' ? 'The Rest' : 'Details'}</h2>
    ${mode !== 'name' && nameField}
    <div style=${col6}>
      <label for="f-look" style=${lab}>LOCATION</label>
      <div style=${S('display:flex;gap:8px')}>
        <input id="f-look" value=${v.lookQ} onChange=${v.onLookQ} onKeyDown=${v.onLookKey} placeholder="Search An Address Or Place" style=${S(`flex:1;min-width:0;height:52px;${inp}`)} />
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
        <div style=${S('display:flex;flex-direction:column;gap:2px;min-width:0')}><span style=${S('font-weight:800;font-size:15px')}>Pin Dropped ✓</span><span style=${S('font-family:var(--mono);font-size:11px;font-weight:500')}>${v.pinLine}</span></div>
        <button onClick=${v.startPlacing} style=${S('flex:none;height:36px;padding:0 14px;border:0;border-radius:999px;background:#FFFFFF;color:#1F9D6B;font-weight:800;font-size:13px;cursor:pointer')}>Move Pin</button>
      </div>`}
      ${v.noPin && html`
        <button onClick=${v.startPlacing} style=${S('height:52px;border-radius:16px;border:1.5px dashed #1B3DB8;background:rgba(255,255,255,.5);color:#1B3DB8;font-weight:800;font-size:15px;cursor:pointer')}>Drop A Pin On The Map</button>
        ${hint('Or just pick a neighborhood below and I’ll place it there.')}`}
    </div>
    <div style=${col6}>
      <span style=${lab}>CATEGORY</span>
      <div style=${S('display:flex;flex-wrap:wrap;gap:8px')}>
        ${v.formCats.map((c, i) => html`
        <button key=${i} onClick=${c.onClick} style=${S(`display:flex;align-items:center;gap:7px;height:38px;padding:0 13px;border-radius:999px;${c.bg === '#fff' ? ROW : `border:none;background:${c.bg};box-shadow:0 6px 16px rgba(16,24,63,.18)`};color:${c.fg};font-weight:${c.bg === '#fff' ? 700 : 800};font-size:13px;cursor:pointer`)}><span style=${S(`width:9px;height:9px;border-radius:50%;background:${c.dot}`)}></span>${c.name}</button>`)}
        <button onClick=${v.toggleNewCat} style=${S('height:38px;padding:0 13px;border-radius:999px;border:1.5px dashed rgba(16,24,63,.32);background:transparent;color:#10183F;font-weight:700;font-size:13px;cursor:pointer')}>+ New Category</button>
      </div>
      ${f.newCatOpen && html`
      <div style=${S(`border-radius:20px;padding:14px;display:flex;flex-direction:column;gap:12px;${ROW}`)}>
        <input id="f-newcat" value=${f.newCatName} onChange=${v.onNewCatName} placeholder="E.g. Matcha Spots" aria-label="New category name" style=${S(`height:46px;${inp}`)} />
        <span style=${lab}>ICON</span>
        <div style=${S('display:flex;flex-wrap:wrap;gap:6px')}>
          ${v.emojiChoices.map((m, i) => html`<button key=${i} onClick=${m.onClick} aria-label=${'Icon ' + m.e} aria-pressed=${m.ring === '#10183F'} style=${S(`width:40px;height:40px;border-radius:12px;padding:0;cursor:pointer;display:flex;align-items:center;justify-content:center;${m.ring === '#10183F' ? 'border:none;background:#10183F;color:#FFC425' : 'border:1px solid rgba(255,255,255,.95);background:rgba(255,255,255,.6);color:#10183F'}`)}>${CatIcon(m.e, 19, 'currentColor')}</button>`)}
        </div>
        <span style=${lab}>PIN COLOR</span>
        <div style=${S('display:flex;gap:10px;align-items:center')}>
          ${v.swatches.map((w, i) => html`<button key=${i} onClick=${w.onClick} aria-label=${'Color ' + (i + 1)} style=${S(`width:30px;height:30px;border-radius:50%;background:${w.color};border:3px solid ${w.ring === '#fff' ? '#FFFFFF' : w.ring};cursor:pointer;padding:0;box-shadow:0 2px 6px rgba(16,24,63,.2)`)}></button>`)}
        </div>
        <button onClick=${v.addCat} style=${S('height:44px;border-radius:14px;border:0;background:#10183F;color:#fff;font-weight:800;font-size:14px;cursor:pointer')}>Create Category</button>
      </div>`}
    </div>
    ${v.showPrice && html`
    <div style=${col6}>
      <span style=${lab}>PRICE RANGE</span>
      <div style=${S('display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px')}>
        ${v.priceChips.map((p, i) => html`
        <button key=${i} onClick=${p.onClick} style=${S(`height:46px;border-radius:14px;${p.bg === '#fff' ? ROW : `border:none;background:${p.bg}`};color:${p.fg};font-family:var(--mono);font-weight:700;font-size:15px;cursor:pointer`)}>${p.label}</button>`)}
      </div>
      ${hint(v.priceHint)}
    </div>`}
    <div style=${col6}>
      <label for="f-area" style=${lab}>NEIGHBORHOOD</label>
      <select id="f-area" value=${f.area} onChange=${v.onArea} style=${S(`height:52px;${inp};padding:0 12px;font-weight:600`)}>
        <option value="auto">Auto-Detect From Pin</option>
        ${v.areaGroups.map(g => html`<optgroup key=${g.b} label=${g.b}>${g.areas.map(a => html`<option key=${a.name} value=${a.name}>${a.name}</option>`)}</optgroup>`)}
      </select>
    </div>
    <div style=${col6}>
      <label for="f-addr" style=${lab}>ADDRESS OR CROSS STREETS</label>
      <input id="f-addr" value=${f.address} onChange=${v.onAddress} placeholder="Optional — Helps Google Maps Find It" style=${S(`height:52px;${inp}`)} />
    </div>
    <div style=${col6}>
      <label for="f-note" style=${lab}>NOTES</label>
      <textarea id="f-note" value=${f.note} onChange=${v.onNote} placeholder="What To Order, When To Go…" rows="3" style=${S(`${inp};padding:12px 14px;resize:none;line-height:1.45`)}></textarea>
      ${hint('Each sentence shows on its own line.')}
    </div>
    <div style=${col6}>
      <label for="f-evn" style=${lab}>EVENT</label>
      <input id="f-evn" value=${f.evN || ''} onChange=${v.onEvN} placeholder="Pop-Up, Market, Supper Club…" style=${S(`height:52px;${inp}`)} />
      ${(f.evN || '').trim() && html`
      <div style=${S('display:grid;grid-template-columns:1fr 1fr;gap:8px')}>
        <label style=${S('display:flex;flex-direction:column;gap:4px;font-size:11.5px;font-weight:700;color:#4A5275')}>Starts<input type="date" value=${f.evD1 || ''} onChange=${v.onEvD1} style=${S(`height:46px;${inp}`)} /></label>
        <label style=${S('display:flex;flex-direction:column;gap:4px;font-size:11.5px;font-weight:700;color:#4A5275')}>Ends<input type="date" value=${f.evD2 || ''} min=${f.evD1 || ''} onChange=${v.onEvD2} style=${S(`height:46px;${inp}`)} /></label>
      </div>
      <input aria-label="Event Time" value=${f.evTm || ''} onChange=${v.onEvTm} placeholder="Time, e.g. 7 PM" style=${S(`height:46px;${inp}`)} />`}
      ${hint('Only for something with a date. It drops off your map once it’s over.')}
    </div>
    <div style=${col6}>
      <label for="f-order" style=${lab}>WHAT TO ORDER</label>
      <input id="f-order" value=${f.order || ''} onChange=${v.onOrderField} placeholder="Vodka Pizza, Tiramisu" style=${S(`height:52px;${inp}`)} />
      ${hint('Separate them with commas. The first one gets a star.')}
    </div>
    ${v.showReserveField && html`
    <div style=${col6}>
      <label for="f-reserve" style=${lab}>BOOKING LINK</label>
      <input id="f-reserve" type="url" inputmode="url" value=${f.reserve || ""} onChange=${v.onReserveField} placeholder="Resy, OpenTable, Tock Or Their Website" style=${S(`height:52px;${inp}`)} />
      ${hint('Optional. The place card’s Reserve button opens it.')}
    </div>`}
    ${v.showPubField && html`
    <button type="button" role="switch" aria-checked=${!!f.pub} onClick=${v.togglePubField} style=${S('display:flex;align-items:center;gap:12px;border:0;background:none;padding:4px 2px;text-align:left;cursor:pointer;color:#10183F;font-family:inherit')}>
      <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:2px')}><span style=${S('font-size:15px;font-weight:800')}>On My Public Map</span><span style=${S('font-size:11.5px;font-weight:600;color:#6A7090')}>Anyone with your map link can see it.</span></span>
      <span style=${S(`width:50px;height:30px;flex:none;border-radius:999px;padding:3px;background:${f.pub ? '#1F9D6B' : 'rgba(16,24,63,.16)'};display:flex;justify-content:${f.pub ? 'flex-end' : 'flex-start'}`)}><span style=${S('width:24px;height:24px;border-radius:50%;background:#FFFFFF;box-shadow:0 2px 5px rgba(16,24,63,.25)')}></span></span>
    </button>`}
    ${v.showFprivField && html`
    <button type="button" role="switch" aria-checked=${!!f.fpriv} onClick=${v.toggleFprivField} style=${S('display:flex;align-items:center;gap:12px;border:0;background:none;padding:4px 2px;text-align:left;cursor:pointer;color:#10183F;font-family:inherit')}>
      <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:2px')}><span style=${S('font-size:15px;font-weight:800')}>Keep This One From Friends</span><span style=${S('font-size:11.5px;font-weight:600;color:#6A7090')}>Friends won’t see this spot.</span></span>
      ${frSw(!!f.fpriv)}
    </button>`}
    ${f.id && html`<div style=${S('display:flex;justify-content:center')}><button onClick=${() => { const sure = v.delLabel !== 'Delete'; v.deleteSel(); if (sure) v.closeAdd(); }} style=${S('border:0;background:none;color:#E8242C;font-weight:800;font-size:14px;cursor:pointer;padding:8px')}>${v.delLabel === 'Delete' ? 'Delete This Spot' : v.delLabel}</button></div>`}`;

  const seg = (m, label) => html`<button role="tab" aria-selected=${mode === m} onClick=${() => v.setAddMode(m)} style=${S(`height:38px;border:none;border-radius:12px;background:${mode === m ? '#FFFFFF' : 'transparent'};color:${mode === m ? '#10183F' : '#3A4470'};font-size:13px;font-weight:${mode === m ? 800 : 700};cursor:pointer;${mode === m ? 'box-shadow:0 2px 8px rgba(16,24,63,.12)' : ''}`)}>${label}</button>`;
  const multiBtn = v.aiMulti && !f.id;
  return html`
  <div data-screen-label="Add Spot" aria-hidden=${!open} style=${S(`position:absolute;inset:0;z-index:1100;pointer-events:${open ? 'auto' : 'none'}`)}>
    <div onClick=${v.closeAdd} style=${S(`position:absolute;inset:0;background:rgba(16,24,63,.18);opacity:${open ? 1 : 0};transition:opacity .3s`)}></div>
    <section style=${S(`position:absolute;left:8px;right:8px;top:${T(54)};bottom:${B(8)};${GL2};border-radius:38px;display:flex;flex-direction:column;transform:translateY(${open ? '0' : 'calc(100% + 80px)'});transition:transform .38s cubic-bezier(.2,.8,.2,1)`)}>
      <div style=${S('flex:none;padding:12px 18px 0;display:flex;flex-direction:column;gap:16px')}>
        ${Grab()}
        <div style=${S('display:flex;align-items:center;justify-content:space-between;gap:10px')}>
          <div style=${S('min-width:0')}>
            <h1 style=${S('margin:0;font-size:30px;font-weight:900;font-style:italic;font-stretch:100%;letter-spacing:-.6px')}>${v.formTitle}</h1>
            ${v.formFor && html`<div style=${S('font-size:13px;font-weight:700;color:#F45FA0;margin-top:2px')}>Just For “${v.formFor}”</div>`}
          </div>
          <button onClick=${v.closeAdd} aria-label="Close" style=${S('flex:none;width:40px;height:40px;border-radius:50%;border:1px solid rgba(255,255,255,.9);background:rgba(255,255,255,.6);color:#10183F;display:flex;align-items:center;justify-content:center;cursor:pointer')}>${Ico('M6 6l12 12M18 6L6 18', 16, 'currentColor', 2.8)}</button>
        </div>
        ${!f.id && html`
        <div role="tablist" aria-label="How To Add" style=${S('display:grid;grid-template-columns:repeat(3,minmax(0,1fr));padding:4px;border-radius:16px;background:rgba(16,24,63,.08)')}>
          ${seg('link', 'Paste A Link')}${seg('video', 'From A Video')}${seg('name', 'By Name')}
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
const acSec = (n, t) => html`<div style=${S(`${MONO};display:flex;align-items:center;gap:8px;padding:0 4px;font-size:10.5px;font-weight:700;letter-spacing:1.2px;color:#4A5275`)}><span style=${S('color:#FF6B1A')}>${n}</span><span style=${S('flex:none;width:14px;height:1.5px;background:rgba(16,24,63,.2)')}></span>${t}</div>`;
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
  const strength = ['Too short', 'OK', 'Good', 'Strong'][a.pwStrength || 0];
  return html`
  <div onClick=${v.closeAcct} style=${S('position:absolute;inset:0;z-index:1050;background:rgba(16,24,63,.32);display:flex;flex-direction:column;justify-content:flex-end')}>
    <div class="acct" data-sheet role="dialog" aria-modal="true" aria-label="Your Account" onClick=${e => e.stopPropagation()} style=${S(`width:100%;max-width:560px;align-self:center;box-sizing:border-box;max-height:calc(100% - ${T(58)});overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;background:#FFF3DF;border-radius:28px 28px 0 0;box-shadow:0 -12px 40px rgba(16,24,63,.22);padding:0 16px ${B(28)};display:flex;flex-direction:column;gap:12px`)}>
      <div ref=${dragHandle(v.closeAcct, null)} style=${S('position:sticky;top:0;z-index:2;margin:0 -16px;padding:8px 16px 10px;background:#FFF3DF;display:flex;flex-direction:column;gap:10px;touch-action:none;border-bottom:1px solid rgba(16,24,63,.06)')}>
        ${Grab()}
        <div style=${S('display:flex;align-items:flex-end;justify-content:space-between;gap:10px')}>
        <div style=${S('display:flex;flex-direction:column;gap:4px')}>
          <span style=${S(`${MONO};font-size:10.5px;font-weight:700;letter-spacing:1.2px;color:#4A5275`)}>SPOTTED IN · ACCOUNT</span>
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
            <span style=${S('font-size:14.5px;font-weight:800;color:#FFC425;overflow:hidden;text-overflow:ellipsis;white-space:nowrap')}>${uname || 'No username yet'}</span>
          </div>
        </div>
        <div style=${S('display:grid;grid-template-columns:1fr auto;gap:10px 14px;padding-top:12px;border-top:1.5px dashed rgba(255,255,255,.22)')}>
          <span style=${S('display:flex;flex-direction:column;gap:3px;min-width:0')}><span style=${S(`${MONO};font-size:9.5px;font-weight:700;letter-spacing:1.1px;color:rgba(255,255,255,.55)`)}>SIGNED IN AS</span><span style=${S('font-size:13.5px;font-weight:700;color:#FFFFFF;overflow:hidden;text-overflow:ellipsis;white-space:nowrap')}>${a.email || v.syncEmail}</span></span>
          ${a.since && html`<span style=${S('display:flex;flex-direction:column;gap:3px;text-align:right')}><span style=${S(`${MONO};font-size:9.5px;font-weight:700;letter-spacing:1.1px;color:rgba(255,255,255,.55)`)}>MEMBER SINCE</span><span style=${S('font-size:13.5px;font-weight:700;color:#FFFFFF')}>${a.since}</span></span>`}
        </div>
        <div aria-hidden="true" style=${S('position:absolute;left:0;right:0;bottom:0;height:6px;display:flex')}>${AC_LINE.map(c => html`<span key=${c} style=${S(`flex:1;background:${c}`)}></span>`)}</div>
      </section>

      ${acSec('01', 'PROFILE')}
      ${acGroup(
        html`<div style=${S('min-height:60px;padding:8px 14px;display:flex;align-items:center;gap:12px')}>
          <span style=${S('flex:1;font-size:15px;font-weight:800;color:#10183F')}>Photo</span>
          ${v.hasAvatar && !v.avatarBusy && html`<button onClick=${v.removeAvatar} style=${S('border:0;background:none;padding:6px 4px;font-family:inherit;font-size:13px;font-weight:800;color:#4A5275;cursor:pointer')}>Remove</button>`}
          <label class=${v.avatarBusy ? 'ai-busy' : ''} style=${S('position:relative;display:flex;align-items:center;gap:10px;cursor:pointer;font-size:13px;font-weight:800;color:#1B3DB8')}>
            ${v.avatarBusy ? 'Saving…' : v.hasAvatar ? 'Change' : 'Add photo'}
            ${Avatar(v.avatarSrc, v.avatarInitial, 40, '#1B3DB8')}
            <input type="file" accept="image/*" onChange=${v.onAvatarFile} disabled=${v.avatarBusy} aria-label="Profile Photo" style=${S('position:absolute;width:1px;height:1px;opacity:0;pointer-events:none')}/>
          </label>
        </div>`,
        v.avatarMsg && html`<div style=${S('padding:0 14px 10px')}>${acErr(v.avatarMsg)}</div>`,
        acHair(),
        acRow('Name', a.name || 'Not set', acAct('Change', ed === 'name'), a.open && a.open('name'), { open: ed === 'name', expand: true }),
        ed === 'name' && acEditor(html`<form onSubmit=${a.saveName} style=${S('display:flex;flex-direction:column;gap:8px')}>
          ${acLab('ac-name', 'NAME FRIENDS SEE')}
          <div style=${S('display:flex;gap:8px')}>
            <input id="ac-name" value=${a.nameDraft} onInput=${a.onName} autocomplete="name" maxlength="40" placeholder="Your name" style=${S(acField + ';flex:1;min-width:0')}/>
            <button type="submit" disabled=${a.nameBusy} class=${a.nameBusy ? 'ai-busy' : ''} style=${S(acBtn('#FF6B1A', '#FFFFFF') + ';height:46px')}>${a.nameBusy ? 'Saving…' : 'Save'}</button>
          </div>
          ${acErr(a.nameMsg)}
        </form>`),
        u && u.ready && acHair(),
        u && u.ready && acRow('Username', uname || 'Pick one', acAct(u.has ? 'Change' : 'Pick', ed === 'username'), a.open && a.open('username'), { open: ed === 'username', expand: true }),
        u && u.ready && ed === 'username' && acEditor(html`<form onSubmit=${u.save} style=${S('display:flex;flex-direction:column;gap:8px')}>
          ${acLab('ac-user', u.has ? 'NEW USERNAME' : 'PICK A USERNAME')}
          <div style=${S('display:flex;gap:8px')}>
            <span style=${S(acField + ';flex:1;min-width:0;display:flex;align-items:center;gap:2px')}>
              <span aria-hidden="true" style=${S(`${MONO};font-size:15px;font-weight:700;color:#4A5275`)}>@</span>
              <input id="ac-user" value=${u.draft} onInput=${u.onInput} autocapitalize="none" autocorrect="off" spellcheck="false" autocomplete="username" maxlength="21" placeholder="kotis" style=${S(`flex:1;min-width:0;border:0;outline:none;background:transparent;${MONO};font-size:16px;font-weight:700;color:#10183F`)}/>
            </span>
            <button type="submit" disabled=${u.busy} class=${u.busy ? 'ai-busy' : ''} style=${S(acBtn('#FF6B1A', '#FFFFFF') + ';height:46px')}>${u.busy ? 'Saving…' : 'Save'}</button>
          </div>
          ${u.msg ? acErr(u.msg) : html`<span style=${S('font-size:12px;font-weight:600;color:#4A5275')}>3 to 20 letters, numbers, _ or . Friends find you by it.</span>`}
        </form>`),
        acHair(),
        acRow('Email', a.email || v.syncEmail, Ico(LOCK_I, 15, '#8A8FA8'))
      )}

      ${acSec('02', 'SECURITY')}
      ${acGroup(
        acRow('Password', a.pwRecover ? 'Set a new one' : '••••••••', acAct('Change', ed === 'password'), a.open && a.open('password'), { open: ed === 'password', expand: true }),
        ed === 'password' && acEditor(html`<form onSubmit=${a.savePw} style=${S('display:flex;flex-direction:column;gap:10px')}>
          <input type="email" autocomplete="username" value=${a.email} readonly aria-hidden="true" tabindex="-1" style=${S('position:absolute;width:1px;height:1px;opacity:0;pointer-events:none')}/>
          ${!a.pwRecover && html`<div style=${S('display:flex;flex-direction:column;gap:6px')}>
            ${acLab('ac-pw-cur', 'CURRENT PASSWORD')}
            <input id="ac-pw-cur" type=${a.pwShow ? 'text' : 'password'} value=${a.pwCur} onInput=${a.onPwCur} autocomplete="current-password" autocapitalize="off" autocorrect="off" spellcheck="false" style=${S(acField)}/>
          </div>`}
          <div style=${S('display:flex;flex-direction:column;gap:6px')}>
            ${acLab('ac-pw-new', 'NEW PASSWORD')}
            <span style=${S('position:relative;display:flex')}>
              <input id="ac-pw-new" type=${a.pwShow ? 'text' : 'password'} value=${a.pwNew} onInput=${a.onPwNew} autocomplete="new-password" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="At least 6 characters" style=${S(acField + ';padding-right:48px')}/>
              <button type="button" onClick=${a.togglePw} aria-label=${a.pwShow ? 'Hide Passwords' : 'Show Passwords'} aria-pressed=${a.pwShow} style=${S('position:absolute;right:5px;top:5px;width:36px;height:36px;border-radius:10px;border:0;background:transparent;color:#4A5275;display:flex;align-items:center;justify-content:center;cursor:pointer')}>${eye(a.pwShow)}</button>
            </span>
            ${a.pwNew && html`<span style=${S('display:flex;align-items:center;gap:10px')}>
              <span aria-hidden="true" style=${S('flex:1;display:grid;grid-template-columns:repeat(3,1fr);gap:4px')}>${[1, 2, 3].map(i => html`<span key=${i} style=${S(`height:4px;border-radius:2px;background:${a.pwStrength >= i ? ['', '#FFC425', '#1F9D6B', '#1F9D6B'][a.pwStrength] : 'rgba(16,24,63,.12)'}`)}></span>`)}</span>
              <span style=${S(`${MONO};flex:none;width:72px;text-align:right;font-size:11px;font-weight:700;color:${a.pwStrength ? '#4A5275' : '#E8242C'}`)}>${strength}</span>
            </span>`}
          </div>
          ${acErr(a.pwMsg)}
          <div style=${S('display:flex;align-items:center;gap:10px;flex-wrap:wrap')}>
            <button type="submit" disabled=${a.pwBusy} class=${a.pwBusy ? 'ai-busy' : ''} style=${S(acBtn('#FF6B1A', '#FFFFFF') + ';height:44px')}>${a.pwBusy ? 'Saving…' : 'Change password'}</button>
            ${!a.pwRecover && (a.pwSent
              ? html`<span role="status" style=${S('font-size:12.5px;font-weight:700;color:#1F9D6B')}>Reset link sent to your email.</span>`
              : html`<button type="button" onClick=${a.sendReset} style=${S('border:0;background:none;padding:6px 2px;font-family:inherit;font-size:13px;font-weight:800;color:#1B3DB8;cursor:pointer')}>Forgot it? Email me a link</button>`)}
          </div>
        </form>`)
      )}

      ${plus && acSec('03', 'PLAN')}
      ${plus && acGroup(html`<button onClick=${plus.open} style=${S('min-height:60px;width:100%;box-sizing:border-box;padding:8px 14px;display:flex;align-items:center;gap:12px;border:0;background:transparent;font-family:inherit;text-align:left;color:#10183F;cursor:pointer')}>
        <span style=${S('width:32px;height:32px;flex:none;border-radius:9px;background:#FFC425;color:#10183F;display:flex;align-items:center;justify-content:center')}>${Ico('M12 3l2.6 5.6 6 .7-4.4 4.1 1.2 6L12 16.4 6.6 19.4l1.2-6L3.4 9.3l6-.7z', 17, '#10183F', 2.2)}</span>
        <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:2px')}>
          <span style=${S('font-size:15px;font-weight:800')}>${plus.on ? 'Spotted In Plus' : 'Get Spotted In Plus'}</span>
          <span style=${S(`${MONO};font-size:11.5px;font-weight:600;color:#4A5275`)}>${plus.sub}</span>
        </span>${acChev()}</button>`)}

      ${acSec(plus ? '04' : '03', 'APP')}
      ${acGroup(
        html`<div style=${S('padding:10px 14px 12px;display:flex;flex-direction:column;gap:8px')}>
          <span style=${S('font-size:15px;font-weight:800;color:#10183F')}>Appearance</span>
          <div role="radiogroup" aria-label="Appearance" style=${S('display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:3px;padding:3px;border-radius:12px;background:rgba(16,24,63,.07)')}>
            ${v.themeOpts.map(t => html`<button key=${t.key} role="radio" aria-checked=${t.on} onClick=${t.onClick} style=${S(`height:36px;border:0;border-radius:9px;font-family:inherit;font-size:13px;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:6px;background:${t.on ? '#10183F' : 'transparent'};font-weight:800;color:${t.on ? '#FFFFFF' : '#4A5275'}`)}>${Ico(t.icon, 15, 'currentColor', 2.3)}${t.label}</button>`)}
          </div>
          <span style=${S('font-size:11.5px;font-weight:600;color:#6A7090')}>Automatic follows your phone’s light or dark setting.</span>
        </div>`,
        acHair(),
        html`<button role="switch" aria-checked=${v.nudgesOn} onClick=${v.toggleNudges} style=${S('min-height:60px;width:100%;box-sizing:border-box;padding:8px 14px;display:flex;align-items:center;gap:12px;border:0;background:transparent;font-family:inherit;text-align:left;color:#10183F;cursor:pointer')}>
          <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:2px')}>
            <span style=${S('font-size:15px;font-weight:800')}>Nearby Nudges</span>
            <span style=${S('font-size:11.5px;font-weight:600;color:#6A7090')}>A heads-up when you’re a few minutes from a spot you haven’t tried.</span>
          </span>${frSw(v.nudgesOn)}</button>`,
        acHair(),
        acRow('How To Use Spotted In', '', acChev(), v.openTour)
      )}

      ${p.signedIn && acSec(plus ? '05' : '04', 'PUBLIC MAP')}
      ${p.signedIn && acGroup(html`<div style=${S('padding:12px 14px 14px;display:flex;flex-direction:column;gap:10px')}>
        <div style=${S('display:flex;align-items:center;gap:12px')}>
          <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:2px')}>
            <span style=${S('font-size:15px;font-weight:800;color:#10183F')}>My Public Map</span>
            <span style=${S('font-size:11.5px;font-weight:600;color:#6A7090')}>${p.on ? 'Anyone with the link can see it. Never your home, notes or lists.' : 'A link anyone can open, no app needed.'}</span>
          </span>
          <span style=${S(`${MONO};flex:none;font-size:10.5px;font-weight:700;letter-spacing:1px;padding:4px 8px;border-radius:6px;background:${p.on ? 'rgba(31,157,107,.14)' : 'rgba(16,24,63,.07)'};color:${p.on ? '#16805A' : '#4A5275'}`)}>${p.on ? 'LIVE' : 'OFF'}</span>
        </div>
        ${p.missing ? html`<span style=${S('font-size:12.5px;font-weight:600;color:#4A5275')}>${Lines('This needs one setup step. Run supabase/public.sql once in Supabase.')}</span>
          <button onClick=${p.retry} style=${S(acBtn('#10183F', '#FFFFFF') + ';align-self:flex-start')}>Check again</button>`
        : p.on ? html`
          <button onClick=${p.open} style=${S(`height:40px;border-radius:10px;border:1.5px dashed rgba(27,61,184,.35);background:rgba(27,61,184,.06);color:#1B3DB8;${MONO};font-size:11.5px;font-weight:700;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:0 12px`)}>${p.link}</button>
          <div role="radiogroup" aria-label="Which Spots" style=${S('display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:3px;padding:3px;border-radius:12px;background:rgba(16,24,63,.07)')}>
            ${p.modes.map(m => html`<button key=${m.key} role="radio" aria-checked=${m.on} onClick=${m.onClick} style=${S(`height:34px;border:0;border-radius:9px;font-family:inherit;font-size:12.5px;cursor:pointer;font-weight:800;background:${m.on ? '#10183F' : 'transparent'};color:${m.on ? '#FFFFFF' : '#4A5275'}`)}>${m.label}</button>`)}
          </div>
          ${p.modes[2].on && html`<span style=${S('font-size:11.5px;font-weight:600;color:#6A7090')}>${Lines(p.picked + ' picked so far. Choose spots with Edit → On My Public Map.')}</span>`}
          <div style=${S('display:grid;grid-template-columns:1fr auto;gap:8px')}>
            <button onClick=${p.share} style=${S(acBtn('#FF6B1A', '#FFFFFF') + ';height:42px')}>Share my map</button>
            <button onClick=${p.turnOff} disabled=${p.busy} style=${S(acBtn('rgba(16,24,63,.08)', '#4A5275') + ';height:42px')}>Turn off</button>
          </div>`
        : html`<button onClick=${p.turnOn} disabled=${p.busy} class=${p.busy ? 'ai-busy' : ''} style=${S(acBtn('#10183F', '#FFFFFF') + ';height:42px')}>${p.busy ? 'Making it…' : 'Make my map public'}</button>`}
      </div>`)}

      ${acSec(plus ? (p.signedIn ? '06' : '05') : (p.signedIn ? '05' : '04'), 'SYNC & SIGN OUT')}
      ${acGroup(
        acRow('Sync', html`<span style=${S('display:inline-flex;align-items:center;gap:6px')}><span style=${S(`width:7px;height:7px;border-radius:50%;background:${v.syncDot}`)}></span>${v.syncLabel}</span>`, acAct('Sync now'), v.syncNow),
        acHair(),
        acRow('Sign Out', '', Ico('M9 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h3 M16 17l5-5-5-5 M21 12H9', 17, '#E8242C', 2.2), v.signOut, { color: '#E8242C' })
      )}
      <span style=${S('padding:0 4px;font-size:11.5px;line-height:1.45;font-weight:600;color:#6A7090')}>Your spots, categories, home and day plan sync to every device you sign in on.</span>

      <div style=${S('display:flex;flex-direction:column;align-items:center;gap:4px;text-align:center;padding-top:6px')}>
        <button onClick=${v.deleteAccount} style=${S('border:0;background:none;color:#E8242C;font-family:inherit;font-weight:800;font-size:13px;cursor:pointer;padding:6px')}>${v.delAcctLabel}</button>
        <span style=${S('font-size:11px;line-height:1.45;color:#6A7090')}>Deletes your account, your map, your reviews and the lists you made.<br/><a href=${v.privacyUrl} target="_blank" rel="noopener">Privacy Policy</a> · <a href=${v.termsUrl} target="_blank" rel="noopener">Terms of Use</a></span>
      </div>
    </div>
  </div>`;
}

// Welcome pages after a first sign-in, styled like a subway ride: a station sign per stop, route bullets for progress.
// A Coming Soon city's card on its map: what works there yet, and the vote to open it.
function SoonCard(c, flat) {
  return html`
  <div class="lg" role="note" style=${S(`${flat ? 'background:rgba(255,255,255,.7);border:1px solid rgba(255,255,255,.95)' : GL};pointer-events:auto;border-radius:26px;padding:12px;display:flex;align-items:center;gap:12px;color:#10183F`)}>
    <span class="emo" aria-hidden="true" style=${S('width:46px;height:46px;flex:none;border-radius:16px;background:#FFF3DF;display:flex;align-items:center;justify-content:center;font-size:24px')}>${c.emoji}</span>
    <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:2px')}>
      <span style=${S('font-size:15px;font-weight:900;font-style:italic;letter-spacing:-.2px;line-height:1.15')}>${c.title}</span>
      <span style=${S('font-size:11.5px;font-weight:600;color:#4A5275;line-height:1.3')}>${Lines(c.sub)}</span>
    </span>
    ${c.vote && html`<button onClick=${c.vote} aria-pressed=${c.voted} style=${S(`flex:none;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;min-width:74px;height:52px;padding:0 10px;border-radius:18px;border:0;cursor:pointer;font-family:inherit;${c.voted ? 'background:#10183F;color:#FFC425' : 'background:#FFC425;color:#10183F;box-shadow:inset 0 2px 1px rgba(255,255,255,.6)'}`)}>
      <span style=${S('font-size:12.5px;font-weight:900;white-space:nowrap')}>${c.voted ? '✓ ' : ''}${c.btn}</span>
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
          <span class="emo" aria-hidden="true" style=${S(`width:46px;height:46px;flex:none;border-radius:16px;background:${c.on ? 'rgba(255,255,255,.14)' : c.soon ? 'rgba(16,24,63,.05)' : '#FFF3DF'};display:flex;align-items:center;justify-content:center;font-size:24px;${c.soon && !c.on ? 'filter:saturate(.7)' : ''}`)}>${c.emoji}</span>
          <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:2px')}><span style=${S('font-size:17px;font-weight:900;font-style:italic;letter-spacing:-.3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${c.name}</span><span style=${S(`${MONO};font-size:10px;font-weight:700;color:${c.on ? '#FFC425' : c.soon ? '#7A4FD6' : '#4A5275'};white-space:nowrap;overflow:hidden;text-overflow:ellipsis`)}>${c.sub.toUpperCase()}</span></span>
          ${c.on && html`<span style=${S('width:28px;height:28px;border-radius:50%;background:#FFC425;color:#10183F;display:flex;align-items:center;justify-content:center;flex:none')}>${Ico('M5 12l5 5 9-10', 14, 'currentColor', 3)}</span>`}
          ${!c.on && !c.soon && Ico('M9 6l6 6-6 6', 16, '#4A5275', 2.4)}
        </button>
        ${c.soon && c.id !== 'else' && html`<button onClick=${c.vote} aria-pressed=${c.voted} aria-label=${(c.voted ? 'Voted For ' : 'Vote To Open ') + c.name} style=${S(`flex:none;height:36px;padding:0 13px;border-radius:999px;border:0;cursor:pointer;font-family:inherit;font-size:12.5px;font-weight:900;white-space:nowrap;${c.voted ? 'background:' + (c.on ? '#FFC425;color:#10183F' : '#10183F;color:#FFC425') : 'background:#FFC425;color:#10183F;box-shadow:inset 0 2px 1px rgba(255,255,255,.6)'}`)}>${c.voted ? '✓ Voted' : 'Vote'}</button>`}
      </div>`;
  return html`
  <div style=${S('position:absolute;inset:0;z-index:1150;display:flex;flex-direction:column;justify-content:flex-end')}>
    <div onClick=${v.closeCity} aria-hidden="true" style=${S('position:absolute;inset:0;background:rgba(16,24,63,.28)')}></div>
    <div role="dialog" aria-label="Choose A City" class="lg" style=${S(`position:relative;margin:0 8px ${B(8)};${GL2};border-radius:34px;padding:12px 14px 16px;display:flex;flex-direction:column;gap:10px`)}>
      ${Grab()}
      <div style=${S('display:flex;align-items:center;justify-content:space-between;padding:0 4px')}>
        <div><div style=${S(`${MONO};font-size:10.5px;font-weight:700;letter-spacing:1.1px;color:#4A5275`)}>SPOTTED IN · BETA</div><div style=${S('font-size:26px;font-weight:900;font-style:italic;letter-spacing:-.8px;line-height:1.05')}>Pick <span style=${S('font-weight:200;font-style:normal')}>A City</span></div></div>
        <button onClick=${v.closeCity} aria-label="Close" style=${S('width:34px;height:34px;border-radius:50%;border:0;background:rgba(16,24,63,.07);color:#10183F;font-weight:800;cursor:pointer')}>✕</button>
      </div>
      <div style=${S('display:flex;flex-direction:column;gap:8px;max-height:min(560px,calc(100vh - 250px));overflow-y:auto;-webkit-overflow-scrolling:touch;margin:0 -4px;padding:0 4px')}>
      ${v.cityGroups.map((g, i) => g.big ? html`
        <div key=${'h' + i} style=${S(`font-size:19px;font-weight:900;font-style:italic;letter-spacing:-.4px;padding:${i ? '12px' : '2px'} 6px 0`)}>${g.label}</div>` : html`
        <div key=${'g' + i} role="group" aria-label=${g.label} style=${S('display:flex;flex-direction:column;gap:6px')}>
          <div style=${S(`${MONO};font-size:10px;font-weight:700;letter-spacing:1px;color:#4A5275;padding:4px 8px 0`)}>${g.label.toUpperCase()}</div>
          ${g.rows.map(rowBtn)}
        </div>`)}
      </div>
      <div style=${S('font-size:11.5px;font-weight:600;color:#5A6080;padding:0 6px;line-height:1.4')}>${Lines('Spots go to the city they’re in. Coming Soon cities keep your spots on a simple map until they open. Vote for the ones you want next.')}</div>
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
  const art = (em, bg) => html`<div aria-hidden="true" class="lg" style=${S(`width:118px;height:118px;border-radius:50%;${GL};display:flex;align-items:center;justify-content:center;font-size:58px;position:relative`)}><span class="emo">${em}</span><span style=${S(`position:absolute;right:-4px;bottom:6px;width:34px;height:34px;border-radius:50%;background:${bg};border:3px solid #FFFFFF`)}></span></div>`;
  const title = (t, sub) => html`<div style=${S('display:flex;flex-direction:column;gap:10px;align-items:center')}><h1 style=${S('margin:0;font-size:38px;line-height:1;font-weight:900;font-style:italic;letter-spacing:-1.4px;text-wrap:balance')}>${t}</h1>${sub && html`<p style=${S('margin:0;font-size:15px;line-height:1.45;font-weight:500;color:#3C4466;text-wrap:pretty;display:flex;flex-direction:column;gap:6px')}>${noteLines(sub).map((l, i) => html`<span key=${i}>${l}</span>`)}</p>`}</div>`;
  const go = (label, onClick, type) => html`
    <div style=${S('align-self:stretch;display:flex;align-items:center')}>
      <button type=${type || 'button'} onClick=${onClick} style=${S('flex:1;min-width:0;height:58px;border-radius:999px;border:0;background:#10183F;color:#fff;font-size:17px;font-weight:900;font-style:italic;cursor:pointer;text-align:left;padding-left:24px;box-shadow:inset 0 1.5px 0 rgba(255,255,255,.25),0 12px 26px rgba(16,24,63,.25)')}>${label}</button>
      <button type=${type || 'button'} onClick=${onClick} aria-label=${label} style=${S('margin-left:8px;width:58px;height:58px;flex:none;border-radius:50%;border:0;background:#FF6B1A;color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer;box-shadow:0 4px 10px rgba(255,107,26,.3)')}>${Ico('M5 12h14M13 6l6 6-6 6', 20, 'currentColor', 2.4)}</button>
    </div>`;
  const back = !v.obSolo && step > 0 && step < 4 && html`<button onClick=${v.obBack} style=${S('align-self:flex-start;border:0;background:none;color:#1B3DB8;font-weight:800;font-size:14px;cursor:pointer;padding:4px 0')}>← Back</button>`;
  const field = 'width:100%;height:56px;border-radius:999px;border:1px solid rgba(255,255,255,.95);background:rgba(255,255,255,.85);box-shadow:inset 0 2px 1px #fff,0 8px 20px rgba(16,24,63,.08);padding:0 20px;font-family:inherit;font-size:17px;font-weight:700;color:#10183F;outline:none;box-sizing:border-box';
  const msg = v.obMsg && html`<div role="status" style=${S('font-size:13px;font-weight:700;color:#E8242C')}>${Lines(v.obMsg)}</div>`;
  return html`
  <div data-screen-label="Welcome" class="noscroll" style=${S(`position:absolute;inset:0;z-index:1260;background:var(--bgfx);overflow-y:auto;padding:${T(58)} 22px ${B(30)};display:flex;flex-direction:column;align-items:center;gap:22px;text-align:center;color:#10183F`)}>
    <div aria-hidden="true" style=${S('position:absolute;left:0;right:0;top:0;height:10px;background:repeating-linear-gradient(90deg,#111 0 10px,#FFC425 10px 20px);opacity:.9')}></div>
    ${step === 0 && html`
      ${sign('The Spotted In Express')}
      <div style=${S('margin-top:auto')}>${art('🗽', '#FFC425')}</div>
      ${title('Welcome Aboard!', 'Your map of every café, bakery, restaurant and cute shop you spot online. Stand clear of the closing doors. We’ll set you up in ' + (v.obShare ? 'three' : 'two') + ' quick stops.')}
      <div style=${S('margin-top:auto;align-self:stretch;display:flex;flex-direction:column;gap:10px')}>${go('Let’s Ride', v.obStart)}</div>`}
    ${step === 1 && html`
      ${sign('Next Stop: You')}
      ${back}
      ${art('🥯', '#EE352E')}
      ${title('How Do You Want Us To Call You?', 'Your bodega guy knows you by name. So should we. Friends on your shared lists see it too.')}
      <form onSubmit=${v.obNameNext} style=${S('align-self:stretch;display:flex;flex-direction:column;gap:12px;margin-top:auto')}>
        <label for="ob-name" style=${S('position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)')}>First Name</label>
        <input id="ob-name" autocomplete="given-name" autocapitalize="words" value=${v.obName} onChange=${v.onObName} placeholder="First Name Or Nickname" maxlength="40" style=${S(field + ';text-align:center')}/>
        ${msg}
        ${go('That’s Me', null, 'submit')}
      </form>`}
    ${step === 2 && html`
      ${sign('Next Stop: Home Base')}
      ${back}
      ${art('🏠', '#FCCC0A')}
      ${title('Where’s Home, ' + v.obFirst + '?', 'Pick your city, then your address if you like. We’ll use it to show how far each spot is from your couch. It stays private to your account.')}
      <div role="radiogroup" aria-label="Your City" style=${S('align-self:stretch;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px')}>
        ${v.cityRows.map(c => html`<button key=${c.id} type="button" role="radio" aria-checked=${c.on} onClick=${c.onClick} style=${S(`height:62px;border-radius:20px;border:${c.on ? '0' : '1px solid rgba(255,255,255,.95)'};background:${c.on ? '#10183F' : 'rgba(255,255,255,.75)'};color:${c.on ? '#fff' : '#10183F'};display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;cursor:pointer;box-shadow:${c.on ? '0 8px 18px rgba(16,24,63,.25)' : 'inset 0 2px 1px #fff'}`)}><span class="emo" aria-hidden="true" style=${S('font-size:20px')}>${c.emoji}</span><span style=${S('font-size:12px;font-weight:900;font-style:italic')}>${c.short}</span></button>`)}
      </div>
      <form onSubmit=${v.obFind} style=${S('align-self:stretch;display:flex;flex-direction:column;gap:10px;margin-top:auto;text-align:left')}>
        <label for="ob-addr" style=${S('position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)')}>Home Address</label>
        <div style=${S('display:flex;gap:8px')}>
          <input id="ob-addr" autocomplete="street-address" value=${v.obAddr} onChange=${v.onObAddr} placeholder="Address Or Cross Streets" style=${S(field + ';flex:1;min-width:0')}/>
          <button type="submit" class=${v.obBusy ? 'ai-busy' : ''} style=${S('flex:none;height:56px;padding:0 18px;border-radius:999px;border:0;background:#FFC425;color:#10183F;font-weight:900;font-size:15px;cursor:pointer;box-shadow:inset 0 2px 1px rgba(255,255,255,.7)')}>${v.obBusy ? '…' : 'Find'}</button>
        </div>
        ${msg}
        ${v.obRes.length > 0 && html`<div class="lg" style=${S(`${GL};border-radius:24px;padding:6px`)}>${v.obRes.map((r, i) => html`
          <button key=${i} type="button" onClick=${() => v.obPick(r)} style=${S(`display:flex;flex-direction:column;gap:2px;width:100%;text-align:left;border:0;background:transparent;padding:10px 12px;border-radius:18px;cursor:pointer;color:#10183F;${i ? 'border-top:1px solid rgba(16,24,63,.08)' : ''}`)}><span style=${S('font-weight:800;font-size:15px')}>${r.label}</span><span style=${S('font-size:12px;font-weight:600;color:#4A5275')}>${r.area || v.cityName}</span></button>`)}</div>`}
        ${v.obHome && html`<div class="lg" style=${S(`${GL};border-radius:24px;padding:12px 16px;display:flex;align-items:center;gap:10px`)}><span style=${S('width:32px;height:32px;border-radius:50%;background:#1F9D6B;color:#fff;display:flex;align-items:center;justify-content:center;flex:none')}>${Ico('M5 12l5 5 9-10', 16, 'currentColor', 3)}</span><span style=${S('display:flex;flex-direction:column;min-width:0')}><span style=${S('font-weight:800;font-size:15px')}>Home Base Set</span><span style=${S('font-size:12.5px;font-weight:600;color:#4A5275;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${v.obHome.label}${v.obHome.area ? ' · ' + v.obHome.area : ''}</span></span></div>`}
      </form>
      <div style=${S('align-self:stretch;display:flex;flex-direction:column;gap:6px')}>
        ${v.obHome ? go('Save Home', v.obHomeNext) : ''}
        <button onClick=${v.obSkipHome} style=${S('align-self:center;border:0;background:none;color:#1B3DB8;font-weight:800;font-size:14px;cursor:pointer;padding:10px')}>${v.obHome ? 'Skip Instead' : 'Skip For Now — I’ll Add It Later'}</button>
      </div>`}
    ${step === 3 && ShareStop(v, sign, back, go)}
    ${step === 4 && html`
      ${sign('Last Stop: The Whole City')}
      <div style=${S('margin-top:auto')}>${art('🚕', '#00933C')}</div>
      ${title('You’re All Set, ' + v.obFirst + '!', 'Here’s a 30-second tour of how Spotted In works. Five quick stops, and you can skip anytime.')}
      <div style=${S('margin-top:auto;align-self:stretch')}>${go('Show Me Around', v.obDone)}</div>`}
  </div>`;
}

// Welcome stop 3 (iPhone app): how to pin Spotted In to the front of the share sheet. A drawing of the two
// share-sheet screens (the app row with More, then Apps → Edit) with numbered markers that match the steps below.
const SHARE_STEPS = [
  'Tap Share on a post, or tap Try It Now below.',
  'Swipe the row of apps to the end. Tap More.',
  'Tap Edit, then the green + by Spotted In.',
  'Hold ≡ and drag Spotted In up into Favorites.'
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
  const grip = html`<span style=${S(`flex:none;color:${SUB};font-size:14px;line-height:1`)}>≡</span>`;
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
      <p style=${S('margin:0;font-size:14.5px;line-height:1.4;font-weight:500;color:#3C4466;text-wrap:pretty')}>Add it to your share sheet favorites once. Then saving from TikTok or Instagram is one tap.</p>
    </div>
    <figure aria-label="The share sheet: tap More, then Edit, add Spotted In and drag it to the top" style=${S(`margin:0;align-self:stretch;padding:10px;border-radius:20px;background:${tintOf('#1B3DB8')};display:flex;flex-direction:column;gap:8px`)}>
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
            html`<span style=${S(`display:flex;align-items:center;gap:5px;font-size:10.5px;font-weight:800;color:${OR}`)}>${Ico('M12 19V5M6 11l6-6 6 6', 13, 'currentColor', 2.6)}Up To Favorites ${num(4, 18)}${grip}</span>`), true)}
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
  { key: 'save', col: '#FF6B1A', label: 'Save', title: 'Save A Spot', img: '/img/tour/save.webp', at: 'top', alt: 'The Add A Spot sheet with Paste A Link, From A Video and By Name',
    lines: [['M7 17L17 7M9 7h8v8', 'Share a TikTok, Instagram, Threads or Google Maps post to Spotted In, or tap + and paste the link.'],
      ['M12 3l1.8 4.7L18.5 9l-4.7 1.8L12 15.5l-1.8-4.7L5.5 9l4.7-1.3z', 'AI reads the post, even the video, and fills in the name, address and neighborhood.'],
      ['M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z', 'Check it, pick a category, and it’s pinned on your map.']] },
  { key: 'map', col: '#1B3DB8', label: 'Map', title: 'Your Map', img: '/img/tour/map.webp', at: 'top', alt: 'The map of New York with saved spots pinned and category filters on top',
    lines: [['M4 6h16M7 12h10M10 18h4', 'Filter by category, or tap Open Now to see what’s open right now.'],
      ['M12 7v5l3 2 M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18', 'Tap a pin for travel time, the nearest subway, hours, price and your notes.'],
      ['M5 12h14M13 6l6 6-6 6', 'Get There shows routes; restaurants get Reserve A Table.']] },
  { key: 'explore', col: '#7A4FD6', label: 'Explore', title: 'Where To Today?', img: '/img/tour/explore.webp', at: 'top', alt: 'The Explore deck showing a saved cafe card with skip and plan buttons',
    lines: [['M11 4a7 7 0 1 0 0 14a7 7 0 1 0 0-14 M20 20l-3.5-3.5', 'Search your spots, or type a vibe like “cozy cafe to work” and tap ✨ Vibe Search.'],
      ['M5 12h14M13 6l6 6-6 6', 'Swipe the deck: right adds a spot to today’s plan, left skips it.'],
      ['M5 12l5 5 9-10', 'Hide spots you’ve visited, and filter by price or neighborhood.']] },
  { key: 'plan', col: '#1F9D6B', label: 'Plan', title: 'Plan Your Day', img: '/img/tour/plan.webp', at: 'bottom', alt: 'Get There showing the subway ride and walking times to a spot',
    lines: [['M12 5v14M5 12h14', 'Tap + Plan on any spot to add it to your day.'],
      ['M8 6h13M8 12h13M8 18h13', 'Start from home, where you are, or the first stop, then reorder the stops.'],
      ['M5 12h14M13 6l6 6-6 6', 'See the whole route with subway lines and walking times between stops.']] },
  { key: 'lists', col: '#F45FA0', label: 'Lists', title: 'Lists With Friends', img: '/img/tour/lists.webp', at: 'top', alt: 'A list drawn as a transit pass, with its dates, spots and the next stop',
    lines: [['M12 5v14M5 12h14', 'Make a list for a trip, a birthday or a friend’s visit, with dates if you like.'],
      ['M16 11a3 3 0 1 0 0-.01 M8 11a3 3 0 1 0 0-.01 M3 20a5 5 0 0 1 10 0 M11 20a5 5 0 0 1 10 0', 'Invite friends: they add spots, and you see when they’re editing.'],
      ['M4 8h3l2-3h6l2 3h3v11H4z', 'Give each list a photo; hold a pass to reorder your wallet.']] }
];
function Tour(v) {
  const i = v.tourStep, last = i === TOUR.length - 1, t = TOUR[i], nx = TOUR[i + 1];
  let x0 = null;
  const down = e => { x0 = e.clientX; }, up = e => { if (x0 == null) return; const dx = e.clientX - x0; x0 = null; if (dx < -40 && !last) v.tourGo(i + 1); else if (dx > 40 && i > 0) v.tourGo(i - 1); };
  // A subway-style bullet: a solid circle in the step's color with its number.
  const bullet = (s, k, px) => html`<span aria-hidden="true" style=${S(`width:${px}px;height:${px}px;flex:none;border-radius:50%;background:${s.col};color:#FFFFFF;display:flex;align-items:center;justify-content:center;font-size:${Math.round(px * .5)}px;font-weight:900;line-height:1`)}>${k + 1}</span>`;
  return html`
  <div data-screen-label="How To" role="dialog" aria-modal="true" aria-label="How To Use Spotted In" class="noscroll" onPointerDown=${down} onPointerUp=${up}
    style=${S(`position:absolute;inset:0;z-index:1270;background:#FFF3DF;overflow-y:auto;padding:${T(52)} 16px ${B(24)};display:flex;flex-direction:column;gap:14px;color:#10183F;touch-action:pan-y`)}>
    <div style=${S('width:100%;max-width:520px;margin:0 auto;flex:1 0 auto;display:flex;flex-direction:column;gap:14px')}>
      <div style=${S('display:flex;align-items:flex-end;justify-content:space-between;gap:10px')}>
        <div style=${S('display:flex;flex-direction:column;gap:4px;min-width:0')}>
          <span style=${S(`${MONO};font-size:10.5px;font-weight:700;letter-spacing:1.2px;color:#4A5275`)}>${v.tourFirst ? 'QUICK TOUR · 5 STOPS' : 'SPOTTED IN · GUIDE'}</span>
          <h2 style=${S('margin:0;font-size:26px;line-height:1.05;letter-spacing:-.6px;font-weight:900;color:#10183F')}>${v.tourFirst ? 'Welcome, ' + v.tourName : 'How To Use Spotted In'}</h2>
        </div>
        <button onClick=${v.tourClose} style=${S(acBtn(last ? '#10183F' : 'rgba(16,24,63,.08)', last ? '#FFFFFF' : '#10183F'))}>${last ? 'Done' : 'Skip'}</button>
      </div>

      <div role="tablist" aria-label="Tour Steps" style=${S('position:relative;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));padding-top:2px')}>
        <span aria-hidden="true" style=${S('position:absolute;left:10%;right:10%;top:15px;height:3px;border-radius:2px;background:rgba(16,24,63,.14)')}></span>
        <span aria-hidden="true" style=${S(`position:absolute;left:10%;top:15px;height:3px;border-radius:2px;background:#10183F;width:${i * 20}%;transition:width .25s ease`)}></span>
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
  const dk = THEME.dark, line = dk ? 'rgba(255,255,255,.06)' : 'rgba(16,24,63,.07)';
  return html`
  <div aria-hidden="true" style=${S(`position:absolute;inset:0;overflow:hidden;pointer-events:none;background:${dk ? '#141A38' : '#EDEAE2'}`)}>
    <div style=${S(`position:absolute;inset:-40%;background-image:linear-gradient(${line} 2px,transparent 2px),linear-gradient(90deg,${line} 2px,transparent 2px);background-size:46px 46px;transform:rotate(-29deg)`)}></div>
    <div style=${S(`position:absolute;left:-22%;top:30%;width:60%;height:95%;background:${dk ? '#1C2B5C' : '#BFD9EE'};transform:rotate(-12deg)`)}></div>
    <div style=${S(`position:absolute;left:60%;top:14%;width:32%;height:32%;border-radius:40px;background:${dk ? '#1C3A36' : '#C9E6CC'};transform:rotate(-29deg)`)}></div>
    <div style=${S(`position:absolute;left:8%;top:68%;width:26%;height:14%;border-radius:30px;background:${dk ? '#1C3A36' : '#C9E6CC'};transform:rotate(-29deg)`)}></div>
    ${AUTH_PINS.map(([x, y, c], i) => html`<span key=${i} style=${S(`position:absolute;left:${x}%;top:${y}%;width:28px;height:28px;border-radius:50%;background:${c};border:3px solid rgba(255,255,255,.9);box-shadow:0 6px 14px rgba(16,24,63,.25)`)}></span>`)}
    <div style=${S(`position:absolute;inset:0;-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);background:${dk ? 'rgba(14,20,51,.35)' : 'rgba(255,243,223,.25)'}`)}></div>
  </div>`;
}

function AuthScreen(v) {
  const field = 'height:52px;border-radius:18px;border:1px solid rgba(255,255,255,.9);background:rgba(255,255,255,.55);box-shadow:inset 0 1px 2px rgba(16,24,63,.06);font-family:inherit;font-size:16px;font-weight:600;color:#10183F;outline:none';
  const inp = S(field + ';padding:0 14px');
  const lab = S('font-weight:800;font-size:14px;color:#10183F;margin:0 4px');
  const glass = 'background:linear-gradient(150deg,rgba(255,255,255,.62),rgba(255,255,255,.28) 55%,rgba(255,255,255,.46));-webkit-backdrop-filter:blur(28px) saturate(200%);backdrop-filter:blur(28px) saturate(200%);border:1px solid rgba(255,255,255,.85);box-shadow:inset 0 2px 1px rgba(255,255,255,.95),inset 0 -1px 1px rgba(255,255,255,.4),0 24px 50px rgba(16,24,63,.22)';
  return html`
  <div data-screen-label="Sign In" style=${S('position:absolute;inset:0;z-index:1250')}>
    ${AuthBackdrop()}
    <div class="noscroll" style=${S(`position:absolute;inset:0;overflow-y:auto;padding:${T(60)} 20px ${B(30)};display:flex;flex-direction:column;align-items:center;gap:22px;text-align:center`)}>
      <div style=${S('margin-top:auto')}>${Logo(true)}</div>
      ${v.hasJoin && html`
      <div style=${S('align-self:stretch;width:100%;max-width:420px;margin:0 auto;background:#F45FA0;color:#FFFFFF;border-radius:22px;padding:14px 16px;display:flex;flex-direction:column;gap:3px;box-shadow:0 10px 24px rgba(244,95,160,.3),inset 0 1px 0 rgba(255,255,255,.4)')}>
        <span style=${S('font-weight:900;font-style:italic;font-size:20px;line-height:1.1')}>${v.joinTitle} 💌</span>
        <span style=${S('font-size:13.5px;font-weight:700')}>${v.joinSub}</span>
      </div>`}
      <form onSubmit=${v.authSubmit} class="lg" style=${S(`align-self:stretch;width:100%;max-width:420px;margin:0 auto;text-align:left;${glass};border-radius:34px;padding:22px 18px 18px;box-sizing:border-box;display:flex;flex-direction:column;gap:14px`)}>
        <div style=${S('text-align:center;margin-bottom:2px')}>
          <div style=${S('font-size:30px;line-height:1;letter-spacing:-.9px;color:#10183F')}><span style=${S('font-weight:900;font-style:italic')}>${v.authTitleA}</span> <span style=${S('font-weight:200')}>${v.authTitleB}</span></div>
          <div style=${S('font-size:14px;font-weight:600;color:#4A5275;margin-top:6px;line-height:1.35')}>Sign in to keep your spots in sync on every device.</div>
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
        <div style=${S('display:flex;flex-direction:column;gap:6px')}>
          <label for="auth-pass" style=${lab}>Password</label>
          <div style=${S('position:relative;display:flex')}>
            <input id="auth-pass" name="password" type=${v.showPass ? 'text' : 'password'} autocomplete=${v.authUp ? 'new-password' : 'current-password'} autocapitalize="off" autocorrect="off" spellcheck="false" value=${v.authPass} onChange=${v.onAuthPass} placeholder=${v.authUp ? 'At Least 6 Characters' : 'Your Password'} style=${S(field + ';flex:1;min-width:0;padding:0 54px 0 14px')} />
            <button type="button" onClick=${v.toggleShowPass} aria-label=${v.showPass ? 'Hide Password' : 'Show Password'} aria-pressed=${v.showPass} style=${S('position:absolute;right:7px;top:7px;width:38px;height:38px;border-radius:50%;border:0;background:rgba(16,24,63,.06);color:#4A5275;display:flex;align-items:center;justify-content:center;cursor:pointer')}>${v.showPass ? Ico('M3 3l18 18 M10.6 10.6a2 2 0 0 0 2.8 2.8 M9.9 5.1A9.8 9.8 0 0 1 12 5c5 0 9 5 10 7a13 13 0 0 1-3 3.8 M6.1 6.1A13 13 0 0 0 2 12c1 2 5 7 10 7a9.7 9.7 0 0 0 4-.9', 19, 'currentColor', 2) : Ico('M2 12c1-2 5-7 10-7s9 5 10 7c-1 2-5 7-10 7S3 14 2 12z M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', 19, 'currentColor', 2)}</button>
          </div>
        </div>
        ${v.hasAuthMsg && html`<div role="status" style=${S('font-size:13px;font-weight:700;color:#E8242C;line-height:1.35;margin:0 4px')}>${Lines(v.authMsg)}</div>`}
        <button type="submit" style=${S('height:54px;margin-top:4px;border-radius:999px;border:0;background:#FF6B1A;color:#FFFFFF;font-family:inherit;font-weight:900;font-style:italic;font-size:19px;cursor:pointer;box-shadow:0 8px 18px rgba(255,107,26,.35)')}>${v.authBtn}</button>
        ${v.authUp && html`<span style=${S('display:block;margin-top:2px;font-size:11.5px;line-height:1.45;font-weight:600;color:#4A5275;text-align:center')}>By creating an account, you agree to the <a href=${v.termsUrl} target="_blank" rel="noopener" style=${S('color:#1B3DB8;font-weight:800')}>Terms of Use</a> and <a href=${v.privacyUrl} target="_blank" rel="noopener" style=${S('color:#1B3DB8;font-weight:800')}>Privacy Policy</a>.</span>`}
      </form>
      <button onClick=${v.authToggle} class="lg" style=${S('align-self:center;margin-bottom:auto;height:44px;padding:0 20px;border-radius:999px;border:1px solid rgba(255,255,255,.85);background:rgba(255,255,255,.5);-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);color:#1B3DB8;font-family:inherit;font-weight:800;font-size:14px;cursor:pointer;white-space:nowrap')}>${v.authSwitch}</button>
    </div>
  </div>`;
}

// ---- Web app on a computer (design D3 · D1 + D2): the map fills the window, a glass top bar, a glass sidebar with
// Spots / Explore / Route / Lists, the place card floating on the right, and sheets in a window in the middle.
// The sidebar and the middle window reuse the phone screens; --st and --sb shift their top and bottom spacing.
const DK_GLASS = 'background:linear-gradient(165deg,rgba(255,255,255,.82),rgba(255,255,255,.55));-webkit-backdrop-filter:blur(28px) saturate(200%);backdrop-filter:blur(28px) saturate(200%);border:1px solid rgba(255,255,255,.9);box-shadow:inset 0 1.5px 0 #FFFFFF,0 20px 46px rgba(16,24,63,.18)';
function DeskSpots(v) {
  return html`<div class="noscroll" style=${S('position:absolute;inset:0;overflow-y:auto;padding:4px 14px 16px;display:flex;flex-direction:column;gap:10px')}>
    <div style=${S('display:flex;align-items:baseline;justify-content:space-between;gap:8px;padding:0 4px')}>
      <span style=${S('display:flex;align-items:baseline;gap:8px')}><span style=${S('font-size:40px;font-weight:200;letter-spacing:-2px;line-height:.9')}>${v.spotCount}</span><span style=${S('font-size:17px;font-weight:900;font-style:italic')}>${v.spotCount === 1 ? 'Spot To Try' : 'Spots To Try'}</span></span>
      <span style=${S(`${MONO};font-size:10px;font-weight:700;letter-spacing:.8px;color:#4A5275;white-space:nowrap`)}>${v.visitedCount} VISITED · ${v.planCount} IN PLAN</span>
    </div>
    <nav aria-label="Categories" style=${S('display:flex;gap:6px;flex-wrap:wrap')}>
      ${v.mapChips.map((c, i) => html`<button key=${i} onClick=${c.onClick} aria-pressed=${c.bg !== '#fff'} style=${S(`height:32px;padding:0 12px;border-radius:999px;border:0;font-size:12.5px;font-weight:800;cursor:pointer;display:flex;align-items:center;gap:6px;${c.bg === '#fff' ? 'background:rgba(255,255,255,.8);color:#10183F' : `background:${c.bg};color:${c.fg}`}`)}>${i > 0 && html`<span style=${S(`width:8px;height:8px;border-radius:50%;background:${c.dot}`)}></span>`}${i ? c.label : 'All'}</button>`)}
    </nav>
    ${v.deskSpots.length ? v.deskSpots.map(p => html`<button key=${p.id} onClick=${p.onClick} aria-current=${p.sel ? 'true' : null} style=${S(`display:flex;gap:12px;align-items:center;padding:10px;border-radius:18px;border:0;text-align:left;cursor:pointer;color:#10183F;font-family:inherit;${p.sel ? 'background:#FFFFFF;box-shadow:0 0 0 2px #FF6B1A,0 8px 18px rgba(16,24,63,.1)' : 'background:rgba(255,255,255,.6)'}`)}>
        <span style=${S(`position:relative;overflow:hidden;width:56px;height:56px;flex:none;border-radius:14px;background:${p.col};color:${p.fg};display:flex;align-items:center;justify-content:center`)}>${CatIcon(p.emoji, 22, p.fg)}${Photo(p.img)}</span>
        <span style=${S('flex:1;min-width:0;display:flex;flex-direction:column;gap:3px')}>
          <span style=${S('font-size:16px;font-weight:900;font-style:italic;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${p.name}</span>
          <span style=${S('font-size:12.5px;font-weight:600;color:#4A5275;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>${p.sub}</span>
          ${p.dish && html`<span style=${S(`font-size:12px;font-weight:800;color:${THEME.dark ? '#FF9A5C' : '#B8460A'};white-space:nowrap;overflow:hidden;text-overflow:ellipsis`)}>Get the ${p.dish.toLowerCase()}.</span>`}
        </span>
        ${(p.visited || p.inPlan) && html`<span style=${S(`flex:none;${MONO};font-size:9.5px;font-weight:700;letter-spacing:.6px;color:${p.visited ? '#16805A' : '#1B3DB8'}`)}>${p.visited ? 'BEEN' : 'IN PLAN'}</span>`}
      </button>`) : html`<div style=${S('padding:20px 6px;display:flex;flex-direction:column;gap:10px;align-items:flex-start')}><div style=${S('font-size:14px;font-weight:600;color:#3C4466')}>No spots here yet.</div><button onClick=${v.openAdd} style=${S('height:40px;padding:0 16px;border-radius:999px;border:0;background:#FF6B1A;color:#fff;font-family:inherit;font-weight:800;font-size:14px;cursor:pointer')}>Add A Spot</button></div>`}
  </div>`;
}
function DeskApp(v) {
  const tabs = [['map', 'Spots', v.goMap, 'M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12Z M12 6.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5', v.tabMapFg],
    ['explore', 'Explore', v.goExplore, 'M12 21a9 9 0 1 0 0-18a9 9 0 0 0 0 18z M15.5 8.5l-2 5-5 2 2-5z', v.tabExFg],
    ['plan', 'Route', v.goPlan, 'M6 19a2 2 0 1 0 0-4a2 2 0 0 0 0 4z M18 9a2 2 0 1 0 0-4a2 2 0 0 0 0 4z M8 17h7a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h7', v.tabPlanFg],
    ['lists', 'Lists', v.goLists, 'M4 4h7v7H4z M13 4h7v7h-7z M4 13h7v7H4z M13 13h7v7h-7z', v.tabListFg]];
  const sheetOpen = v.pickerOpen || v.acctOpen || v.plusSheet || v.tripShare || v.tripEdit || v.tripPick || v.listChoose || v.newTrip || v.addY === '0%' || v.authOpen || v.cityOpen || v.obOpen || v.reviewSheet || v.tourOpen || v.frNeedUser || ((v.frOpen || v.frDock) && (v.frProf || v.frAdd || v.frSee));
  return html`
  <div class="desk" style=${S('position:fixed;inset:0;overflow:hidden;background:var(--bgfx)')}>
    ${MapScreen(v)}
    ${v.frDock && FriendsDrawer(v, true)}
    <header style=${S(`position:absolute;left:20px;right:${v.frDock ? 340 : 20}px;top:18px;z-index:900;display:flex;align-items:center;gap:12px;pointer-events:none`)}>
      <div style=${S(`${DK_GLASS};pointer-events:auto;height:56px;padding:0 10px 0 18px;border-radius:999px;display:flex;align-items:center;gap:12px`)}>
        <span role="img" aria-label="Spotted In" style=${S('display:flex;align-items:flex-end;gap:6px')}>${Wordmark(22, .6)}${InPill(12)}</span>
        <span aria-hidden="true" style=${S('width:1px;height:26px;background:rgba(16,24,63,.15)')}></span>
        <button onClick=${v.openCity} aria-label=${'Change City — Now ' + v.cityName} style=${S('height:34px;padding:0 10px 0 12px;border-radius:999px;border:0;background:#FFC425;color:#10183F;font-family:inherit;font-size:13px;font-weight:900;font-style:italic;cursor:pointer;display:flex;align-items:center;gap:4px')}>${v.cityShort}${Ico('M6 9l6 6 6-6', 12, 'currentColor', 3)}</button>
      </div>
      <button onClick=${v.goExplore} style=${S(`${DK_GLASS};pointer-events:auto;flex:1;max-width:560px;height:56px;border-radius:999px;display:flex;align-items:center;gap:10px;padding:0 20px;color:#7A4FD6;font-family:inherit;cursor:pointer;text-align:left`)}>${Ico(SPARK, 20)}<span style=${S('min-width:0;font-size:15px;font-weight:700;color:#6A7090;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>Ask Spotted anything… “cozy date night near me”</span></button>
      <span style=${S('flex:1')}></span>
      <button onClick=${v.openAdd} style=${S('pointer-events:auto;height:56px;padding:0 22px;border-radius:999px;border:0;background:#FF6B1A;color:#FFFFFF;font-family:inherit;font-size:15px;font-weight:900;display:flex;align-items:center;gap:8px;cursor:pointer;box-shadow:0 10px 22px rgba(255,107,26,.35)')}>${Ico('M12 5v14M5 12h14', 18, 'currentColor', 2.8)}Add A Spot</button>
      ${v.syncOn && html`<button onClick=${v.frAvail && !v.frDock ? v.openFriends : v.openAcct} aria-label=${v.frAvail && !v.frDock ? 'Friends And Your Account' : 'Your Account'} style=${S('pointer-events:auto;position:relative;flex:none;border:0;padding:0;background:none;border-radius:50%;cursor:pointer')}>${Avatar(v.avatarSrc, v.avatarInitial, 56, '#1B3DB8', 'border:3px solid #FFFFFF;box-shadow:0 8px 18px rgba(16,24,63,.2)')}${v.frBadge > 0 && !v.frDock && html`<span aria-hidden="true" style=${S('position:absolute;right:-3px;top:-3px;min-width:20px;height:20px;padding:0 5px;box-sizing:border-box;border-radius:999px;background:#E8242C;color:#fff;border:2px solid #FFFFFF;font-size:10.5px;font-weight:900;display:flex;align-items:center;justify-content:center')}>${v.frBadge}</span>`}</button>`}
    </header>
    <aside aria-label="Spotted In" style=${S(`${DK_GLASS};position:absolute;left:20px;top:92px;bottom:20px;width:400px;z-index:800;border-radius:32px;display:flex;flex-direction:column;overflow:hidden`)}>
      <nav aria-label="Sections" style=${S('flex:none;margin:14px 14px 10px;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;padding:4px;border-radius:999px;background:rgba(16,24,63,.06)')}>
        ${tabs.map(([k, label, go, d, fg]) => { const on = fg === '#1B3DB8'; return html`<button key=${k} onClick=${go} aria-current=${on ? 'page' : null} style=${S(`position:relative;height:38px;border:0;border-radius:999px;display:flex;align-items:center;justify-content:center;gap:5px;font-family:inherit;font-size:13px;font-weight:800;cursor:pointer;${on ? 'background:#FFFFFF;color:#10183F;box-shadow:0 3px 8px rgba(16,24,63,.1)' : 'background:transparent;color:#4A5275'}`)}>${Ico(d, 15)}${label}${k === 'plan' && v.planCount > 0 && html`<span style=${S('min-width:16px;height:16px;padding:0 4px;border-radius:999px;background:#FF6B1A;color:#fff;font-size:9.5px;font-weight:900;display:flex;align-items:center;justify-content:center')}>${v.planCount}</span>`}</button>`; })}
      </nav>
      ${v.soonCard && html`<div style=${S('flex:none;margin:0 14px 10px')}>${SoonCard(v.soonCard, true)}</div>`}
      <div style=${S('position:relative;flex:1;min-height:0;overflow:hidden;--st:0px;--sb:-70px')}>
        ${v.tabMapFg === '#1B3DB8' ? DeskSpots(v) : html`${ExploreScreen(v)}${PlanScreen(v)}${ListsScreen(v)}`}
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
      ${(v.frOpen || v.frDock) && v.frAdd && FriendAddSheet(v)}
      ${(v.frOpen || v.frDock) && v.frSee && FriendSeeSheet(v)}
      ${v.frNeedUser && UsernameGate(v)}
      ${v.acctOpen && AccountSheet(v)}${v.plusSheet && PlusSheet(v)}
      ${v.tripShare && TripShareSheet(v)}
      ${v.tripEdit && EditTripSheet(v)}
      ${v.tripPick && TripPicker(v)}
      ${v.listChoose && ListChooser(v)}
      ${v.newTrip && NewTripSheet(v)}
      ${AddSheet(v)}
      ${v.authOpen && AuthScreen(v)}
      ${v.cityOpen && CityPicker(v)}
      ${v.obOpen && Onboarding(v)}
      ${v.reviewSheet && ReviewSheet(v)}
      ${v.tourOpen && !v.obOpen && Tour(v)}
    </div>
    ${v.nudgeCard && !v.obOpen && !v.tourOpen && Nudge(v.nudgeCard)}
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
        ${v.hasSel && PlaceCard(v)}
        ${v.hasTripSel && TripSelCard(v)}
        ${v.routeOpen && RouteSheet(v)}
        ${v.pickerOpen && Picker(v)}
        ${TabBar(v)}
        ${v.frOpen && !v.frProf && FriendsDrawer(v)}
        ${v.frOpen && v.frProf && FriendProfile(v)}
        ${v.frOpen && v.frAdd && FriendAddSheet(v)}
        ${v.frOpen && v.frSee && FriendSeeSheet(v)}
        ${v.frNeedUser && UsernameGate(v)}
        ${v.acctOpen && AccountSheet(v)}${v.plusSheet && PlusSheet(v)}
        ${v.tripShare && TripShareSheet(v)}
        ${v.tripEdit && EditTripSheet(v)}
        ${v.tripPick && TripPicker(v)}
        ${v.listChoose && ListChooser(v)}
        ${v.newTrip && NewTripSheet(v)}
        ${AddSheet(v)}
        ${v.authOpen && AuthScreen(v)}
        ${v.cityOpen && CityPicker(v)}
        ${v.obOpen && Onboarding(v)}
        ${v.reviewSheet && ReviewSheet(v)}
        ${v.tourOpen && !v.obOpen && Tour(v)}
        ${v.nudgeCard && !v.obOpen && !v.tourOpen && Nudge(v.nudgeCard)}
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
