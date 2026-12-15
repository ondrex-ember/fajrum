'use strict';
// Modal odchodu v UI + karta mentora v Partě. Playwright + systémový Chrome (mimo repo):
//   NODE_PATH=/cesta/k/node_modules node tests/departure-ui.js <kořen repa>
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
    await page.evaluate(() => { const g = initState(); g.huteName = 't'; G = g; startGame('easy'); G.phase = 'playing'; G.curEvt = null; G.events = []; G.summary = null; G.firstVisit = false; G.tab = 'overview'; render(); });
    ok(await page.evaluate(() => !document.querySelector('.fj-depart-modal')), label + ': bez oznámení modal není');
    // Kunc odešel
    await page.evaluate(() => {
      const k = G.workers.find(w => w.npcId === 'npc_kunc'); const pupil = G.workers.find(w => w.npcId !== 'npc_kunc'); pupil.mentorId = 'npc_kunc';
      G.workers = G.workers.filter(w => w.npcId !== 'npc_kunc');
      G._departNotices = [{ id: k.id, npcId: 'npc_kunc', name: k.name, prof: k.prof, lv: k.lv, portrait: k.portrait, task: 'potash', reason: 'kunc', owed: 90000, season: 2, round: 5, pupils: [pupil.name], lastTeacher: true }];
      render();
    });
    await page.waitForTimeout(250);
    const txt = await page.evaluate(() => { const m = document.querySelector('.fj-depart-modal'); return m ? m.innerText : null; });
    ok(txt && /František Kunc odešel z hutě/.test(txt), label + ': nadpis: ' + (txt || 'chybí').replace(/\n/g, ' | ').slice(0, 90));
    ok(txt && /Loužírna/.test(txt) && /bonus \+15 % XP zaniká/.test(txt) && /žádný učitel/.test(txt) && /dluží/.test(txt) && /Kunc už ti neporadí/.test(txt), label + ': následky (úkol, žák, učitel, dluh, průvodce)');
    if (label === 'desktop') { const el = await page.$('.fj-depart-modal .retention-modal-box'); if (el) await el.screenshot({ path: '/home/claude/out/departure-modal-desktop.png' }); }
    else { await page.screenshot({ path: '/home/claude/out/departure-modal-mobile.png' }); }
    // EN
    await page.evaluate(() => { G.lang = 'en'; render(); });
    ok(await page.evaluate(() => /has left the foundry/.test(document.querySelector('.fj-depart-modal')?.innerText || '')), label + ': EN');
    await page.evaluate(() => { G.lang = 'cs'; render(); });
    // potvrdit → modal zmizí, fronta prázdná
    await page.click('[data-depart-ack]');
    await page.waitForTimeout(150);
    ok(await page.evaluate(() => !document.querySelector('.fj-depart-modal') && G._departNotices.length === 0), label + ': „Rozumím" zavře modal');
    ok(await page.evaluate(() => !!document.querySelector('[data-guide-away]')), label + ': po potvrzení Přehled ukazuje oznámení průvodce');
    // druhé oznámení + Otevřít Partu
    await page.evaluate(() => { G._departNotices.push({ id: 'zz', npcId: null, name: 'Host', prof: 'tavic', lv: 2, task: null, reason: 'mood', owed: 0, season: 2, round: 6, pupils: [], lastTeacher: false }); render(); });
    ok(await page.evaluate(() => !!document.querySelector('.fj-depart-modal[data-depart="zz"]')), label + ': druhé oznámení');
    await page.click('[data-depart-crew]');
    await page.waitForTimeout(250);
    ok(await page.evaluate(() => G.tab === 'parta' && !document.querySelector('.fj-depart-modal')), label + ': „Otevřít Partu" přepne na Partu');
    // karta žáka: mentor odešel → bez „+15 % za každé kolo"
    const mentorTxt = await page.evaluate(() => { const w = G.workers.find(x => x.mentorId); if (!w) return null; G._partaDetail = w.id; G._partaSubtab = 'vazby'; render(); return document.body.innerText; });
    ok(mentorTxt && /už v huti není, bonus \+15% XP neplatí/.test(mentorTxt) && !/František Kunc — XP \+15% za každé kolo/.test(mentorTxt), label + ': karta žáka neslibuje bonus od odešlého mentora');
    ok(errs.length === 0, label + ': bez chyb v konzoli ' + errs.join(' ; '));
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log(fail ? fail + ' z ' + n + ' selhalo' : n + ' kontrol, vše OK');
  process.exit(fail ? 1 : 0);
})();
