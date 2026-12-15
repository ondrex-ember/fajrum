'use strict';
// Upozornění na hrozící odchod v UI: proužek pod hlavičkou (watch/acute) a retention modal jen při akutním riziku.
//   NODE_PATH=/cesta/k/node_modules node tests/leave-risk-ui.js <kořen repa>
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
    await ctx.addInitScript(() => { try { localStorage.setItem('sh_consent', 'denied'); } catch (e) {} });
    await ctx.route(/googletagmanager|google-analytics|fonts\.g/, r => r.abort());
    const page = await ctx.newPage(); const errs = [];
    page.on('pageerror', e => errs.push(e.message));
    await page.goto(base, { waitUntil: 'load' });
    await page.evaluate(() => { const g = initState(); g.huteName = 't'; G = g; startGame('easy'); G.phase = 'playing'; G.curEvt = null; G.events = []; G.summary = null; G.firstVisit = false; G.tab = 'overview'; G.morale = 50; G.res.food = 20; render(); });
    ok(await page.evaluate(() => !document.querySelector('[data-leave-risk]') && !document.querySelector('.retention-modal-box')), label + ': spokojená parta: žádný proužek ani modal');
    // jen nespokojený (watch) – žádný modal, proužek 👀, fronta se vyčistí
    await page.evaluate(() => { const w = G.workers.find(x => x.npcId === 'npc_komar'); w.loyalty = 30; G._retentionPending = [w.id]; render(); });
    ok(await page.evaluate(() => !document.querySelector('.retention-modal-box')), label + ': watch: modal se neukáže');
    ok(await page.evaluate(() => document.querySelector('[data-leave-risk]')?.getAttribute('data-leave-risk') === 'watch' && /Nespokojení: Milan Komár/.test(document.querySelector('[data-leave-risk]').innerText)), label + ': watch: proužek „Nespokojení"');
    ok(await page.evaluate(() => G._retentionPending.length === 0), label + ': watch: fronta modalu vyčištěna');
    // akutní: Kunc na hraně (dluh + zdraví + loajalita nízká)
    await page.evaluate(() => { const k = G.workers.find(x => x.npcId === 'npc_kunc'); k.loyalty = 10; k.unpaidDebt = 90000; k.health = 20; G.morale = 40; G._retentionPending = [k.id]; render(); });
    await page.waitForTimeout(250);
    const mt = await page.evaluate(() => document.querySelector('.retention-modal-box')?.innerText || null);
    ok(mt && /Hrozí odchod už příští měsíc — velmi vysoké riziko/.test(mt), label + ': akutní modal, stupeň: ' + (mt || 'chybí').replace(/\n/g, ' | ').slice(0, 110));
    ok(mt && /Důvody:/.test(mt) && /dluží/.test(mt) && /zdraví 20 %/.test(mt) && /loajalita 10 %/.test(mt), label + ': akutní modal, důvody');
    if (label === 'desktop') { const el = await page.$('.retention-modal-box'); if (el) await el.screenshot({ path: '/home/claude/out/leave-risk-modal-desktop.png' }); }
    await page.evaluate(() => { G.lang = 'en'; render(); });
    ok(await page.evaluate(() => /At risk of leaving next month — very high risk/.test(document.querySelector('.retention-modal-box')?.innerText || '')), label + ': EN modal');
    await page.evaluate(() => { G.lang = 'cs'; render(); });
    // „Neřešit nyní" → proužek zůstane
    await page.click('.retention-modal-box button:last-child');
    await page.waitForTimeout(200);
    const bt = await page.evaluate(() => document.querySelector('[data-leave-risk="acute"]')?.innerText || null);
    ok(bt && /Hrozí odchod: František Kunc/.test(bt) && /dluží/.test(bt), label + ': po „Neřešit nyní" zůstává proužek: ' + (bt || 'chybí').replace(/\n/g, ' | ').slice(0, 130));
    if (label === 'desktop') await page.screenshot({ path: '/home/claude/out/leave-risk-banner-desktop.png' });
    // proužek ve všech záložkách + klik otevře Partu
    await page.evaluate(() => { G.tab = 'market'; render(); });
    ok(await page.evaluate(() => !!document.querySelector('[data-leave-risk]')), label + ': proužek je i v jiné záložce');
    await page.click('[data-leave-open]');
    await page.waitForTimeout(200);
    ok(await page.evaluate(() => G.tab === 'parta'), label + ': tlačítko Parta otevře Partu');
    // kontrakt riziko zruší
    await page.evaluate(() => { const k = G.workers.find(x => x.npcId === 'npc_kunc'); k.contract = { roundsLeft: 6 }; G.workers.forEach(w => { if (w.loyalty < 40) w.loyalty = 80; }); render(); });
    ok(await page.evaluate(() => !document.querySelector('[data-leave-risk]')), label + ': po kontraktu a zlepšení proužek zmizí');
    ok(errs.length === 0, label + ': bez chyb v konzoli ' + errs.join(' ; '));
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log(fail ? fail + ' z ' + n + ' selhalo' : n + ' kontrol, vše OK');
  process.exit(fail ? 1 : 0);
})();
