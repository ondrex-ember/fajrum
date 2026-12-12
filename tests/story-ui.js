'use strict';
// Příběhová linka v UI: karta na Přehledu (hajný, písař, listina) a panel „Cesta hutě“ v Huť › Vztahy. Playwright + systémový Chrome (mimo repo):
//   NODE_PATH=/cesta/k/node_modules node tests/story-ui.js <kořen repa>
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
  let fail = 0, n = 0;
  const ok = (c, m) => { n++; if (!c) { fail++; console.log('FAIL: ' + m); } };
  for (const [label, vp] of [['desktop', { width: 1400, height: 900 }], ['mobile', { width: 390, height: 800 }]]) {
    const ctx = await browser.newContext({ viewport: vp, serviceWorkers: 'block' });
    await ctx.route(/googletagmanager|google-analytics|fonts\.g/, r => r.abort());
    const page = await ctx.newPage(); const errs = [];
    page.on('pageerror', e => errs.push(e.message));
    await page.goto(base, { waitUntil: 'load' });
    // klasická hra: nic
    await page.evaluate(() => { const g = initState(); g.huteName = 't'; G = g; startGame('normal'); delete G._econ; G.phase = 'playing'; G.curEvt = null; G.events = []; G.summary = null; G.tab = 'overview'; render(); });
    ok(await page.evaluate(() => !document.querySelector('.fj-story-card')), label + ': klasika bez karty');
    // nová ekonomika, tier 2, sezóna 4 → nabídka hajného
    await page.evaluate(() => { const g = initState(); g.huteName = 't'; G = g; startGame('normal'); G.phase = 'playing'; G.curEvt = null; G.events = []; G.summary = null; G.seasonTier = 2; G.season = 4; G.grose = 50000; G.tab = 'overview'; G.firstVisit = false; render(); });
    await page.waitForTimeout(300);
    ok(await page.evaluate(() => !!document.querySelector('.fj-story-card[data-story-step="hajny_arrive"]')), label + ': karta hajného na Přehledu');
    const txt = await page.evaluate(() => document.querySelector('.fj-story-card').innerText);
    ok(/18 zl/.test(txt) && /Hajný/.test(txt), label + ': text a cena v kartě: ' + txt.replace(/\n/g, ' | ').slice(0, 120));
    await page.click('.fj-story-card button[data-story-do="hajny_arrive"]');
    await page.waitForTimeout(300);
    ok(await page.evaluate(() => G.story && G.story.hajny.hired === true && G.grose === 48200), label + ': klik najme hajného');
    ok(await page.evaluate(() => !!document.querySelector('.fj-story-card[data-story-step="pisar_intro"]')), label + ': po najmutí karta písaře');
    await page.click('.fj-story-card button[data-story-do="pisar_intro"]');
    // listina
    await page.evaluate(() => { G.endgame = { church: true, noble: false, trade: true }; render(); });
    await page.waitForTimeout(200);
    const btns = await page.evaluate(() => [...document.querySelectorAll('.fj-story-card[data-story-step="pisar_listina"] button[data-story-do]')].map(b => b.innerText));
    ok(btns.length === 2 && btns.every(b => /30 zl/.test(b)), label + ': listina, dvě tlačítka: ' + JSON.stringify(btns));
    if (label === 'mobile') { const c = await page.$('.fj-story-card'); await c.scrollIntoViewIfNeeded(); await c.screenshot({ path: '/home/claude/out/story-card-mobile.png' }); }
    // Huť › Vztahy
    await page.evaluate(() => { G.forest2.hist = [8, 9]; G.forestMax = 80; G.forest = 9; goTab('accounts', 'relations'); });
    await page.waitForTimeout(300);
    const panel = await page.evaluate(() => { const p = document.querySelector('[data-story-panel]'); return p ? p.innerText : null; });
    ok(panel && /Cesta hutě/.test(panel) && /Klíč 1/.test(panel) && /Klíč 2/.test(panel), label + ': panel Cesta hutě: ' + (panel || 'chybí').replace(/\n/g, ' | ').slice(0, 220));
    ok(panel && /2\/2/.test(panel) && /znalosti 1\/3/.test(panel), label + ': stav Klíče 1 (2/2) a hajného (1/3)');
    // angličtina
    await page.evaluate(() => { G.lang = 'en'; render(); });
    await page.waitForTimeout(200);
    const pen = await page.evaluate(() => { const p = document.querySelector('[data-story-panel]'); return p ? p.innerText : null; });
    ok(pen && /The glasshouse's road/.test(pen) && /Forester/.test(pen), label + ': EN panel');
    if (label === 'desktop') { const el = await page.$('[data-story-panel]'); await el.scrollIntoViewIfNeeded(); await el.screenshot({ path: '/home/claude/out/story-panel-desktop.png' }); }
    ok(errs.length === 0, label + ': bez chyb v konzoli ' + errs.join(' ; '));
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log(n + ' kontrol, ' + (fail ? fail + ' SELHALO' : 'vše OK'));
  process.exit(fail ? 1 : 0);
})();
