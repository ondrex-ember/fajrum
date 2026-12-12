'use strict';
// Pozdní příběhová linka (hajný, písař; Klíč 2 stěhování). Čisté pohledy, líný stav, kroky, listina, klíče, save, hra dál.
//   node tests/story.js
const { load } = require('./lib/engine.js');
const { apply } = require('./golden.js');
let fail = 0, n = 0;
const ok = (c, msg) => { n++; if (!c) { fail++; console.log('FAIL: ' + msg); } };
const J = x => JSON.stringify(x);

function fresh(econ, seed) {
  const e = load({ seed: seed || 7 }); const A = e.api;
  apply(e, econ === false ? { t: 'newGame', difficulty: 'normal', huteName: 't' } : { t: 'newGame', difficulty: 'normal', huteName: 't', econ: 2 });
  return { e, A, G: () => A.G, c: (f, ...x) => A.call(f, ...x) };
}
const month = (G, s, r) => { G.season = s; G.round = r; };

// ── 1) klasická hra: linka neexistuje ──
{
  const t = fresh(false); const G = t.G();
  ok(t.c('storyOn') === false, 'klasika: storyOn false');
  ok(t.c('storyView') === null && t.c('moveKeys') === null && t.c('storyVisible') === false, 'klasika: žádný pohled');
  G.seasonTier = 3; G.season = 6; G.grose = 999999;
  t.c('storyDo', 'hajny_arrive');
  ok(G.story === undefined && G.grose === 999999, 'klasika: storyDo nic neudělá');
}

// ── 2) nová ekonomika: čisté pohledy, líný stav ──
{
  const t = fresh(true); const G = t.G();
  ok(G.story === undefined, 'nová hra nemá G.story (líný stav)');
  const before = J(G);
  t.c('storyView'); t.c('moveKeys'); t.c('storyCurrentDef'); t.c('storyVisible'); t.c('storyRead');
  ok(J(G) === before, 'pohledy nemění stav');
  ok(t.c('storyView') === null, 'na začátku hry žádný krok (tier 0, sezóna 1)');
  G.seasonTier = 2; G.season = 3;
  ok(t.c('storyView') === null, 'sezóna 3 < appearSeason: žádný krok');
  G.season = 4;
  const v = t.c('storyView');
  ok(v && v.id === 'hajny_arrive' && v.buttons.length === 1, 'tier 2 + sezóna 4: nabídka hajného');
  ok(/18 zl/.test(v.text) && /18 zl/.test(v.buttons[0].label), 'cena v textu a tlačítku (18 zl)');
  G.grose = 1000;
  ok(t.c('storyView').buttons[0].enabled === false, 'bez peněz tlačítko zašedlé');
  t.c('storyDo', 'hajny_arrive');
  ok(G.story === undefined && G.grose === 1000, 'bez peněz storyDo nic neudělá');
  G.grose = 50000;
  t.c('storyDo', 'hajny_arrive');
  ok(G.grose === 48200 && G.story.hajny.hired === true && G.story.hajny.lv === 1, 'najmutí: −18 zl, lv 1');
  t.c('storyDo', 'hajny_arrive');
  ok(G.grose === 48200, 'druhé najmutí nic neudělá');
  ok(G.log.some(l => /hajného|forester/.test(l)), 'záznam v kronice');
  ok(t.c('storyVisible') === true, 'linka viditelná');

  // znalosti: lv2 až po 6 měsících, lv3 po dalších 12
  ok(t.c('storyView') && t.c('storyView').id === 'pisar_intro', 'po najmutí se nabídne písař (lv2 ještě ne)');
  t.c('storyDo', 'hajny_lv2');
  ok(G.story.hajny.lv === 1, 'lv2 předčasně nejde');
  t.c('storyDo', 'pisar_intro');
  ok(G.story.pisar.met === true, 'písař: seznámení');
  ok(t.c('storyView') === null, 'zatím žádný další krok');
  const since = G.story.hajny.since;
  month(G, 5, 0);   // o rok později než najmutí v sezóně 4
  const gap = t.c('_sMI') - since;
  ok(gap >= 6, 'uplynulo ≥ 6 měsíců (gap ' + gap + ')');
  ok(t.c('storyView') && t.c('storyView').id === 'hajny_lv2', 'po 6 měsících nabídka lv2');
  // odložení
  t.c('storySnooze', 'hajny_lv2');
  ok(t.c('storyView') === null, 'odložený krok dnes zmizí');
  G.round += 1;
  ok(t.c('storyView') && t.c('storyView').id === 'hajny_lv2', 'další měsíc se vrátí');
  t.c('storyDo', 'hajny_lv2');
  ok(G.story.hajny.lv === 2, 'lv 2');
  ok(!('hajny_lv2' in G.story.snooze), 'snooze kroku se smazal');
  t.c('storyDo', 'hajny_lv3');
  ok(G.story.hajny.lv === 2, 'lv3 hned nejde');
  G.season += 2;
  t.c('storyDo', 'hajny_lv3');
  ok(G.story.hajny.lv === 3, 'lv 3 po 12 měsících');

  // listina: bez splněné endgame zakázky nic
  ok(t.c('storyView') === null, 'bez endgame zakázky žádná listina');
  t.c('storyDo', 'pisar_listina', 'church');
  ok(G.story.listina === null, 'listina bez zakázky nejde');
  let mk = t.c('moveKeys');
  ok(mk.key2.ok === false && mk.key2.lv === 3 && mk.key2.listina === null, 'Klíč 2 ještě ne (chybí listina)');
  G.endgame = { church: false, noble: true, trade: true };
  const lv = t.c('storyView');
  ok(lv && lv.id === 'pisar_listina' && lv.buttons.length === 2, 'listina: dvě volby (šlechta, obchod)');
  ok(lv.buttons.every(b => /30 zl/.test(b.label)), 'poplatek 30 zl v tlačítku');
  t.c('storyDo', 'pisar_listina', 'church');
  ok(G.story.listina === null, 'patron bez splněné zakázky se odmítne');
  t.c('storyDo', 'pisar_listina', 'xyz');
  ok(G.story.listina === null, 'neznámý patron se odmítne');
  const g0 = G.grose; G.grose = 100;
  t.c('storyDo', 'pisar_listina', 'noble');
  ok(G.story.listina === null && G.grose === 100, 'bez peněz listina nejde');
  G.grose = g0;
  t.c('storyDo', 'pisar_listina', 'noble');
  ok(G.story.listina === 'noble' && G.grose === g0 - 3000, 'listina šlechta: −30 zl');
  ok(t.c('storyView') === null, 'po vydání listiny žádný další krok');
  mk = t.c('moveKeys');
  ok(mk.key2.ok === true && mk.key2.listina === 'noble', 'Klíč 2 splněn');
  ok(mk.key2.cost[0] === 36000 && mk.key2.cost[1] === 54000, 'odhad nákladu 360–540 zl (placeholder)');
}

// ── 3) Klíč 1 (tlak) ──
{
  const t = fresh(true); const G = t.G();
  G.forestMax = 80; G.forest2.hist = [];
  let mk = t.c('moveKeys'); ok(mk.key1.ok === false && mk.state === 'none', 'bez historie žádný tlak');
  G.forest2.hist = [10]; mk = t.c('moveKeys'); ok(mk.key1.ok === false && mk.key1.streak === 1, 'jedno meziobdobí nestačí');
  G.forest2.hist = [50, 20, 15]; mk = t.c('moveKeys');
  ok(mk.key1.ok === true && mk.key1.streak === 2 && mk.state === 'crisis', '2 po sobě ≤ 25 % (20/80 = 25 %): tlak, chybí Klíč 2 → krize');
  G.forest2.hist = [10, 21]; mk = t.c('moveKeys'); ok(mk.key1.ok === false, '21/80 > 25 %: bez tlaku (streak přerušen)');
  G.forest2.hist = [10, 10]; G.story = { hajny: { hired: true, lv: 3, since: 0 }, pisar: { met: true }, listina: 'trade', snooze: {} };
  mk = t.c('moveKeys'); ok(mk.state === 'ready', 'tlak + Klíč 2 = ready');
  G.forest2.hist = [60, 60]; mk = t.c('moveKeys'); ok(mk.state === 'optional', 'Klíč 2 bez tlaku = optional');
  // strop 200 + nouzové dřevo 3× v sezóně
  G.forestMax = 200; G.forest2.hist = [150, 150]; G.season = 5;
  G.partners.weiss.log = [{ s: 5, r: 1, ev: 'woodBought', amt: 1, d: 0 }, { s: 5, r: 2, ev: 'woodBought', amt: 1, d: 0 }, { s: 4, r: 3, ev: 'woodBought', amt: 1, d: 0 }];
  mk = t.c('moveKeys'); ok(mk.key1.ok === false && mk.key1.emerg === 2, 'strop 200, jen 2 nákupy v sezóně 5: bez tlaku');
  G.partners.weiss.log.push({ s: 5, r: 4, ev: 'woodBought', amt: 1, d: 0 });
  mk = t.c('moveKeys'); ok(mk.key1.ok === true && mk.key1.capOk === true && mk.key1.emerg === 3, 'strop 200 + 3 nákupy: tlak');
}

// ── 4) save: sanitace a klasika ──
{
  const t = fresh(true); const G = t.G();
  G.seasonTier = 2; G.season = 5; G.grose = 90000;
  t.c('storyDo', 'hajny_arrive'); t.c('storySnooze', 'hajny_lv2');
  const raw = JSON.parse(J(G));
  const back = JSON.parse(J(t.c('validateGameSave', raw)));
  ok(J(back.story) === J(G.story), 'round-trip drží G.story');
  const bad = JSON.parse(J(raw)); bad.story = { hajny: { hired: false, lv: 3, since: -5 }, pisar: { met: 'ano' }, listina: 'papez', snooze: { hajny_lv2: 'x', cizi: 3, pisar_intro: 7 } };
  const sb = JSON.parse(J(t.c('validateGameSave', bad))).story;
  ok(sb.hajny.hired === false && sb.hajny.lv === 0 && sb.hajny.since === 0, 'nenajatý hajný: lv 0, since 0');
  ok(sb.pisar.met === false && sb.listina === null, 'špatné pole písaře a patron → výchozí');
  ok(J(sb.snooze) === J({ pisar_intro: 7 }), 'snooze: jen známé kroky s celým číslem');
  const bad2 = JSON.parse(J(raw)); bad2.story = 'nesmysl';
  ok(!('story' in JSON.parse(J(t.c('validateGameSave', bad2)))), 'špatný tvar → klíč zahozen');
  const bad3 = JSON.parse(J(raw)); bad3.story = { hajny: { hired: true, lv: 9, since: 3 } };
  ok(JSON.parse(J(t.c('validateGameSave', bad3))).story.hajny.lv === 1, 'lv mimo mez (9) → 1');
  const classic = JSON.parse(J(raw)); delete classic._econ; classic.story = raw.story;
  ok(!('story' in JSON.parse(J(t.c('validateGameSave', classic)))), 'klasický save: story se zahodí');
  const p = t.c('portableSave', G);
  ok(J(p.story) === J(G.story), 'export zachová story');
}

// ── 5) hra jde dál s rozehranou linkou (bez chyb, bez zásahu do RNG) ──
{
  function play(withStory) {
    const t = fresh(true, 11); const G = t.G();
    G.seasonTier = 2; G.season = 4; G.grose = 200000;
    if (withStory) { t.c('storyDo', 'hajny_arrive'); t.c('storyDo', 'pisar_intro'); }
    const base = G.grose;
    let guard = 0, rounds = 0;
    while (guard++ < 800 && rounds < 30) {
      const ph = t.G().phase;
      if (ph === 'game_over') break;
      if (ph === 'event') { apply(t.e, { t: t.G().curEvt && t.G().curEvt.crack ? 'dismissCrackLoss' : 'dismissEvt' }); continue; }
      if (ph === 'summary') { apply(t.e, { t: 'ackSummary' }); continue; }
      if (ph === 'interseasonPhase') { apply(t.e, { t: 'startInterseason' }); continue; }
      if (ph === 'interseason') { apply(t.e, { t: 'startNewSeason' }); continue; }
      if (withStory && t.c('storyView')) { const v = t.c('storyView'); t.c('storyDo', v.id, v.buttons[0] && v.buttons[0].arg); }
      apply(t.e, { t: 'nextRound' }); rounds++;
      t.c('moveKeys'); t.c('storyView');
    }
    return { rounds, phase: t.G().phase, story: t.G().story };
  }
  let err = null, a, b;
  try { a = play(true); b = play(false); } catch (e) { err = e; }
  ok(!err, 'hra s linkou dojede bez chyby: ' + (err && err.stack));
  ok(a && a.rounds >= 20, 'odehráno ≥ 20 kol (' + (a && a.rounds) + ')');
  ok(a && a.story && a.story.hajny.hired === true, 'hajný zůstal najatý po 20+ kolech');
  ok(b && b.story === undefined, 'bez linky zůstává G.story nedotčený (undefined)');
}

console.log(n + ' kontrol, ' + (fail ? fail + ' SELHALO' : 'vše OK'));
process.exit(fail ? 1 : 0);
