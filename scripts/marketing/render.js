// Renders every store and Instagram image from marketing/frames.html.
// Run from the repo root with a static server on port 8101 (python3 -m http.server 8101), then: node scripts/marketing/render.js
const { chromium } = require('playwright');
const fs = require('fs');
const BASE = process.env.BASE || 'http://localhost:8101';
const JOBS = [];
const add = (ids, w, h, dir, name) => ['en', 'zh'].forEach(lang => ids.forEach((id, i) => JOBS.push({ id, w, h, lang, out: `${dir}/${lang === 'zh' ? 'zh-hk/' : ''}${name(id, i)}` })));
const store = [1, 2, 3, 4, 5, 6, 7].map(n => 'store-' + n), sn = ['map', 'place', 'add', 'plan', 'lists', 'friends', 'circles'];
add(store, 1320, 2868, 'native/screenshots', (id, i) => `${i + 1}-${sn[i]}.jpg`);          // iPhone 6.9"
add(store, 1284, 2778, 'native/screenshots/6.5', (id, i) => `${i + 1}-${sn[i]}.jpg`);      // iPhone 6.5"
add(store, 1206, 2622, 'native/screenshots/6.3', (id, i) => `${i + 1}-${sn[i]}.jpg`);      // iPhone 6.3"
add(store, 1179, 2556, 'native/screenshots/6.1', (id, i) => `${i + 1}-${sn[i]}.jpg`);      // iPhone 6.1"
add(store, 1080, 1920, 'native/android/play-store/phone', (id, i) => `${i + 1}-${sn[i]}.jpg`);
add(['feature'], 1024, 500, 'native/android/play-store', () => 'feature-graphic-1024x500.png');
add(['ig-post'], 1080, 1350, 'marketing/instagram', () => 'post.jpg');
add(['ig-story'], 1080, 1920, 'marketing/instagram', () => 'story.jpg');
add(['ig-1', 'ig-2', 'ig-3', 'ig-4', 'ig-5'], 1080, 1350, 'marketing/instagram', (id, i) => `carousel-${i + 1}.jpg`);
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  for (const j of JOBS.filter(j => !process.env.ONLY || j.out.includes(process.env.ONLY))) {
    await p.setViewportSize({ width: j.w, height: j.h });
    await p.goto(`${BASE}/marketing/frames.html?id=${j.id}&w=${j.w}&h=${j.h}&lang=${j.lang}`, { waitUntil: 'networkidle' });
    await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(150);
    fs.mkdirSync(require('path').dirname(j.out), { recursive: true });
    await p.screenshot({ path: j.out, ...(j.out.endsWith('.jpg') ? { type: 'jpeg', quality: 92 } : {}), clip: { x: 0, y: 0, width: j.w, height: j.h } });
    console.log(j.out);
  }
  await b.close();
})();
