'use strict';
// Přenositelnost savu web ↔ Android (jen tvar G.fate a G.fall; počítání a losování se nesrovnávají).
//   node tests/save-portable.js
const { load } = require('./lib/engine.js');
const { apply } = require('./golden.js');
let fail = 0, n = 0;
const ok = (c, msg) => { n++; if (!c) { fail++; console.log('FAIL: ' + msg); } };
const J = x => JSON.stringify(x);
const same = (a, b, msg) => ok(J(a) === J(b), msg + '\n    got  ' + J(a) + '\n    want ' + J(b));

function fresh(econ, seed) {
  const e = load({ seed: seed || 5 }); const A = e.api;
  apply(e, econ === false ? { t: 'newGame', difficulty: 'normal', huteName: 't' } : { t: 'newGame', difficulty: 'normal', huteName: 't', econ: 2 });
  return { e, A, G: () => A.G, c: (f, ...x) => A.call(f, ...x) };
}
const roundtrip = (t, G) => JSON.parse(J(t.c('validateGameSave', JSON.parse(J(t.c('portableSave', G))))));

// ── 1) export zapíše Android tvar ──
{
  const t = fresh(); const G = t.G(); G.season = 3; G.round = 4; G.wSeed = 4242;
  G.fate.done = 3; G.fate.plagueSeason = 3;
  G.fate.pending = { kind: 'forest', season: 3, round: 4 };
  G.fate.plague = { season: 3, round: 6, src: 'army' };
  G.fate.fx = [
    { k: 'logMult', v: 0.7, from: 40, to: 42 }, { k: 'priceMult', v: 0.92, from: 40, to: 41 }, { k: 'fatigue', v: 0.1, from: 40, to: 40 },
    { k: 'frostMorale', v: 2, from: 40, to: 40 }, { k: 'marketClosed', v: true, from: 40, to: 41 }];
  G.fall = { hunger: 2, wageMonths: 3, wageSum: 700, rentTerms: 1, rentSum: 500, noWood: 4, closedMonths: 2, lastOut: 900 };
  const before = J(G);
  const p = t.c('portableSave', G);
  ok(J(G) === before, 'export nemění G');
  ok(p.fate.pending.id === 'forestLaw' && p.fate.pending.season === 3 && p.fate.pending.round === 4, 'pending: forest → forestLaw');
  ok(typeof p.fate.pending.kind === 'string' && p.fate.pending.kind === t.c('weatherKind', 3, 4), 'pending.kind = druh počasí (Android)');
  ok(p.fate.lastSeason === 3 && p.fate.plagueSeason === 3, 'lastSeason / plagueSeason');
  same(p.fate.plan, { season: 3, round: 6 }, 'plán moru');
  same(p.fate.fx, [
    { key: 'logMult', from: 40, until: 43, mul: 0.7 }, { key: 'priceMult', from: 40, until: 42, mul: 0.92 }, { key: 'fatigue', from: 40, until: 41, add: 0.1 },
    { key: 'frostMorale', from: 40, until: 41, mul: 0.4 }, { key: 'marketClosed', from: 40, until: 42, add: 1 }], 'fx: until = to+1, mul/add, frostMorale relativně k 5');
  same(p.fall, { hunger: 2, wages: 3, wagesSum: 700, rent: 1, rentSum: 500, wood: 4, closed: 2, lastOut: 900 }, 'fall: názvy Androidu');
  // 2) a zpět
  const back = roundtrip(t, G);
  same(back.fate, { ...G.fate, hist: [], plague: { season: 3, round: 6, src: 'army' } }, 'round trip fate (web → Android → web)');
  same(back.fall, G.fall, 'round trip fall');
}

// ── 3) skutečný tvar Androidu se načte ──
{
  const t = fresh(); const G0 = t.G();
  const android = JSON.parse(J(G0)); android.season = 3; android.round = 4;
  android.fate = {
    pending: { id: 'frost', season: 3, round: 4, kind: 'frost' }, lastSeason: 2, plagueSeason: 2, result: 'x',
    plan: { season: 3, round: 7 },
    fx: [{ key: 'frostMorale', mul: 1.6, from: 40, until: 41 }, { key: 'marketClosed', add: 1, from: 40, until: 42 }, { key: 'fatigue', add: 0.05, from: 40, until: 41 },
         { key: 'logMult', mul: 0.7, from: 40, until: 43 }, { key: 'nesmysl', mul: 2, from: 1, until: 2 }, { key: 'logMult', mul: 0.7, from: 5, until: 5 }]
  };
  android.fall = { hunger: 1, wages: 2, wagesSum: 300, rent: 1, rentSum: 200, wood: 3, closed: 4 };
  const v = t.c('validateGameSave', android);
  same(v.fate.pending, { kind: 'frost', season: 3, round: 4 }, 'Android pending {id} → {kind}');
  ok(v.fate.done === 2 && v.fate.plagueSeason === 2, 'lastSeason → done');
  same(v.fate.plague, { season: 3, round: 7, src: 'army' }, 'plan → plague');
  same(v.fate.fx, [{ k: 'frostMorale', v: 8, from: 40, to: 40 }, { k: 'marketClosed', v: true, from: 40, to: 41 }, { k: 'fatigue', v: 0.05, from: 40, to: 40 }, { k: 'logMult', v: 0.7, from: 40, to: 42 }], 'fx Androidu → web (prázdný a neznámý efekt zahozen)');
  same(v.fall, { hunger: 1, wageMonths: 2, wageSum: 300, rentTerms: 1, rentSum: 200, noWood: 3, closedMonths: 4, lastOut: 0 }, 'fall Androidu → web');
  android.fate.pending = { id: 'forestLaw', season: 3, round: 4, kind: 'normal' };
  same(t.c('validateGameSave', android).fate.pending, { kind: 'forest', season: 3, round: 4 }, 'forestLaw → forest');
  android.fate.pending = { id: 'neexistuje', season: 3, round: 4 };
  ok(t.c('validateGameSave', android).fate.pending === null, 'neznámá událost se zahodí');
}

// ── 4) starý webový save beze změny, sanitize je idempotentní ──
{
  const t = fresh(); const G = t.G();
  G.fate.done = 2; G.fate.pending = { kind: 'army', season: 2, round: 5 }; G.fate.fx = [{ k: 'priceMult', v: 0.92, from: 30, to: 31 }];
  G.fall.wageMonths = 2; G.fall.wageSum = 100; G.fall.lastOut = 77;
  const v1 = t.c('validateGameSave', JSON.parse(J(G)));
  same(v1.fate, { ...G.fate }, 'webový tvar zůstává beze změny');
  same(v1.fall, G.fall, 'webový fall zůstává beze změny');
  const v2 = t.c('validateGameSave', JSON.parse(J(v1)));
  same(v2.fate, v1.fate, 'idempotence fate'); same(v2.fall, v1.fall, 'idempotence fall');
}

// ── 5) klasická ekonomika: žádný fate/fall, export nic nepřidá ──
{
  const t = fresh(false); const G = t.G();
  const p = t.c('portableSave', G);
  ok(p.fate === undefined && p.fall === undefined, 'klasika: bez fate/fall');
}

// ── 6) po načtení Android savu hra běží dál bez výjimky a bez NaN ──
{
  const t = fresh(); const G0 = t.G();
  const android = JSON.parse(J(G0)); android.season = 2; android.round = 3;
  android.fate = { pending: { id: 'army', season: 2, round: 3, kind: 'normal' }, lastSeason: 0, fx: [{ key: 'logMult', mul: 0.7, from: 27, until: 30 }], plagueSeason: 0 };
  t.A.G = t.c('validateGameSave', android);
  const g = t.G();
  ok(t.c('fatePending') === true && t.c('fatePendingView').kind === 'army', 'čekající událost se po načtení zobrazí');
  const opt = t.c('fatePendingView').options.find(o => o.ok);
  ok(t.c('fateChoose', opt.id) === true && t.G().fate.pending === null, 'volbu lze provést');
  const bad = []; (function walk(v, p) { if (typeof v === 'number' && !Number.isFinite(v)) bad.push(p); else if (v && typeof v === 'object') for (const k of Object.keys(v)) walk(v[k], p + '.' + k); })(t.G(), 'G');
  ok(bad.length === 0, 'bez NaN/Infinity: ' + bad.join(','));
}

console.log(`save-portable: ${n - fail}/${n} OK`);
process.exit(fail ? 1 : 0);
