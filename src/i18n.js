// Languages: English (the copy as written) and Hong Kong Cantonese (zh-HK).
// The views are written in English. When Cantonese is on, every text child and label passed to
// html`` (see view.js) is looked up in I18N_DICT['zh-HK'] (src/lang-zh-hk.js) at render time, so app
// state and saved data stay in English and nothing changes for English. The choice is saved on this
// device (Your Account → Language); with no choice saved, a Hong Kong phone or browser starts in Cantonese.
"use strict";
const I18N = (() => {
  const KEY = 'nycList.lang', LANGS = ['en', 'zh-HK'];
  const deviceLang = () => {
    const l = (navigator.languages && navigator.languages[0]) || navigator.language || '';
    return /^(zh|yue)(-hant)?-(hk|mo)\b/i.test(l) || /^yue\b/i.test(l) ? 'zh-HK' : 'en';
  };
  let saved = null; try { saved = localStorage.getItem(KEY); } catch (e) {}
  const lang = LANGS.includes(saved) ? saved : deviceLang();
  if (lang !== 'en') {
    document.documentElement.setAttribute('lang', lang);
    // Chinese has no italics: browsers just slant the characters, so headings stay upright in Cantonese.
    const st = document.createElement('style'); st.textContent = 'html[lang="zh-HK"] *{font-style:normal!important}'; document.head.appendChild(st);
  }

  const exact = new Map(), lower = new Map(), cache = new Map();
  let frags = null; // [en, zh] pieces used inside longer sentences, longest first
  const norm = s => s.replace(/\s+/g, ' ').trim();
  const put = (k, v) => { exact.set(k, v); lower.set(k.toLowerCase(), v); };
  // Labels with a number or a name inside: [pattern, (match) => Cantonese]. Added with I18N.pattern().
  const pats = [];
  // Patterns match in any case, since the app shows its copy in Title Case.
  const pattern = (code, re, fn) => { if (code === lang) { pats.push([re.flags.includes('i') ? re : new RegExp(re.source, re.flags + 'i'), fn]); cache.clear(); } };
  const add = (code, dict) => {
    if (code !== lang) return;
    for (const k in dict) {
      const n = norm(k), v = dict[k]; put(n, v);
      // Screens often show each sentence on its own line, so also learn the sentences one by one when they pair up.
      const en = n.split(/(?<=[.!?])\s+(?=[A-Z“"])/), zh = v.split(/(?<=[。！？])(?![！？。])/).map(x => x.trim()).filter(Boolean);
      if (en.length > 1 && en.length === zh.length) en.forEach((e, i) => { if (!exact.has(e)) put(e, zh[i]); });
    }
    frags = null; cache.clear();
  };
  const isWord = c => !!c && /[A-Za-z0-9]/.test(c);
  const look = s => {
    const n = norm(s); if (!n || !/[A-Za-z]/.test(n)) return null;
    const hit = exact.get(n) ?? lower.get(n.toLowerCase()); // Labels match their copy in any case (ALL CAPS, Title Case)
    if (hit != null) return hit;
    for (const [re, fn] of pats) { const m = n.match(re); if (m) return fn(m); }
    // A sentence built from pieces ("Saved to " + city + "."): swap the known pieces in place.
    if (!frags) frags = [...exact.entries()].filter(([k]) => k.length >= 8 && /\s/.test(k)).sort((a, b) => b[0].length - a[0].length);
    // Pieces match in any case ("Saved To " finds "Saved to ").
    let out = n, did = false;
    for (const [k, v] of frags) {
      const kl = k.toLowerCase();
      let i = out.toLowerCase().indexOf(kl);
      while (i !== -1) {
        if (!isWord(out[i - 1]) && !isWord(out[i + k.length])) { out = out.slice(0, i) + v + out.slice(i + k.length); did = true; i = out.toLowerCase().indexOf(kl, i + v.length); }
        else i = out.toLowerCase().indexOf(kl, i + 1);
      }
    }
    return did ? out : null;
  };
  // Translate one string, keeping the spaces around it (htm keeps "Saved to " next to ${name}).
  const t = s => {
    if (lang === 'en' || typeof s !== 'string') return s;
    if (cache.has(s)) return cache.get(s);
    const zh = look(s); let r = s;
    if (zh != null) { const lead = /^\s/.test(s), trail = /\s$/.test(s); r = (lead ? ' ' : '') + zh + (trail ? ' ' : ''); }
    if (cache.size > 5000) cache.clear();
    cache.set(s, r); return r;
  };
  const PROPS = ['placeholder', 'title', 'aria-label', 'alt'];
  const tc = c => typeof c === 'string' ? t(c) : Array.isArray(c) ? c.map(tc) : c;
  // React.createElement with the strings swapped. English never comes through here.
  const h = (type, props, ...kids) => {
    if (props && PROPS.some(k => typeof props[k] === 'string')) { props = { ...props }; for (const k of PROPS) if (typeof props[k] === 'string') props[k] = t(props[k]); }
    return React.createElement(type, props, ...kids.map(tc));
  };
  const set = code => {
    if (!LANGS.includes(code)) return;
    try { localStorage.setItem(KEY, code); } catch (e) {}
    try { window.NYCNative && NYCNative.setLang && NYCNative.setLang(code); } catch (e) {}
    if (code !== lang) location.reload();
  };
  return { lang, t, add, pattern, h, set, zh: lang === 'zh-HK' };
})();
window.I18N_DICT = window.I18N_DICT || {};
window.I18N = I18N;
