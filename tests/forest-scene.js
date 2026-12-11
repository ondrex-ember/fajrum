'use strict';
// Les: scéna podle hustoty lesa (ui/fajrum-worksites.js, ui/fajrum-f1-tabhead.js). Playwright + systémový Chrome (mimo repo):
//   NODE_PATH=/cesta/k/node_modules node tests/forest-scene.js <kořen repa>
// Ověří výběr obrázku (hustý / prořídlý / vykácený), řetěz záložních obrázků na worksites/forestry.webp, desktop i mobil.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = process.argv[2];
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg' };
(async () => {
  const server = http.createServer((req, res) => {
    const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/^\/$/, '/index.html'));
    if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.statusCode = 404; return res.end(); }
    res.setHeader('Content-Type', MIME[path.extname(p)] || 'application/octet-stream'); fs.createReadStream(p).pipe(res);
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port + '/';
  const browser = await chromium.launch({ args: ['--no-sandbox'] });
  let fail = 0;
  for (const [label, vp] of [['desktop', { width: 1400, height: 900 }], ['mobile', { width: 390, height: 800 }]]) {
    const ctx = await browser.newContext({ viewport: vp, serviceWorkers: 'block' });
    await ctx.route(/googletagmanager|google-analytics|fonts\.g/, r => r.abort());
    const page = await ctx.newPage(); const errs = [];
    page.on('pageerror', e => errs.push(e.message));
    await page.goto(base, { waitUntil: 'load' });
    await page.evaluate(() => { const g = initState(); g.huteName = 't'; G = g; startGame('normal'); G.phase = 'playing'; G.curEvt = null; G.events = []; G.summary = null; });
    for (const [f, max, want] of [[80, 80, 'forest.webp'], [40, 80, 'forest-thinned.webp'], [10, 80, 'forest-cleared.webp'], [0, 80, 'forest-cleared.webp']]) {
      await page.evaluate(([f, max]) => { G.forest = f; G.forestMax = max; G.tab = 'forest'; render(); }, [f, max]);
      await page.waitForTimeout(500);
      const r = await page.evaluate(() => {
        const out = {};
        for (const [k, sel] of [['card', '.fj-worksite-card[data-worksite="forestry"] img'], ['hero', '.fj-f1-forest img.fj-section-art-image']]) {
          const i = document.querySelector(sel); out[k] = i ? { src: i.getAttribute('src'), ok: i.complete && i.naturalWidth > 0 } : null;
        }
        return out;
      });
      const hit = (x) => x && x.src.endsWith('world/' + want) && x.ok;
      const okCard = label === 'mobile' ? hit(r.card) : true;   // desktop: the card is merged (hidden) into the hero
      const okHero = label === 'desktop' ? hit(r.hero) : true;
      const ok = okCard && okHero;
      if (!ok) fail++;
      console.log(`${label} forest ${f}/${max}: ${ok ? 'OK' : 'FAIL'} ${JSON.stringify(r)}`);
    }
    await ctx.close();
    // fallback chain: a fresh context where the scene images do not load → worksites/forestry.webp
    const ctx2 = await browser.newContext({ viewport: vp, serviceWorkers: 'block' });
    await ctx2.route(/googletagmanager|google-analytics|fonts\.g/, r => r.abort());
    await ctx2.route(/img\/world\/forest/, r => r.abort());
    const p2 = await ctx2.newPage();
    await p2.goto(base, { waitUntil: 'load' });
    await p2.evaluate(() => { const g = initState(); g.huteName = 't'; G = g; startGame('normal'); G.phase = 'playing'; G.curEvt = null; G.events = []; G.summary = null; G.forest = 10; G.forestMax = 80; G.tab = 'forest'; render(); });
    await p2.waitForTimeout(900);
    const fb = await p2.evaluate(() => [...document.querySelectorAll(window.innerWidth > 900 ? '.fj-f1-forest img.fj-section-art-image' : '.fj-worksite-card[data-worksite="forestry"] img')].map(i => ({ src: i.getAttribute('src'), ok: i.complete && i.naturalWidth > 0 })));
    const okFb = fb.length > 0 && fb.every(x => x.src.endsWith('worksites/forestry.webp') && x.ok);
    if (!okFb) fail++;
    console.log(`${label} fallback: ${okFb ? 'OK' : 'FAIL'} ${JSON.stringify(fb)}`);
    await ctx2.close();
    if (errs.length) { fail++; console.log(label + ' pageerror: ' + errs.slice(0, 3).join(' | ')); }
  }
  await browser.close(); server.close();
  console.log(fail ? 'FAILED ' + fail : 'forest scene: all OK'); process.exit(fail ? 1 : 0);
})();
