'use strict';
// Riziko odchodu: sdílené pravidlo leaveChanceFor (shodné s původním vzorcem v processRound) a odhad workerLeaveRisk pro UI.
//   node tests/leave-risk.js
const { load } = require('./lib/engine.js');
const { apply } = require('./golden.js');
let n = 0, fail = 0;
const ok = (c, m) => { n++; if (!c) { fail++; console.log('FAIL: ' + m); } };
const e = load({ seed: 2 }); apply(e, { t: 'newGame', difficulty: 'easy', huteName: 'test' }); const A = e.api;

// 1) shoda s původním vzorcem (před refaktorem) na mřížce hodnot
const legacy = (w, loy, unp, hp, mor) => { const houz = w.traits?.includes('houzevatny'), kunc = w.npcId === 'npc_kunc', thr = houz ? 0 : 20;
  return houz ? (loy <= 0 && (unp >= 800 || hp < 35 || mor <= 10) ? (kunc ? 0.45 : 0.6) : 0) : (loy < thr ? 0.35 : loy < 35 ? 0.12 : 0); };
const probes = [{ npcId: 'npc_kunc', traits: ['houzevatny', 'ucitel'] }, { npcId: 'npc_mana', traits: ['houzevatny'] }, { npcId: 'npc_komar', traits: ['silak'] }, { npcId: 'x', traits: [] }, { npcId: 'y' }];
let same = true;
for (const w of probes) for (const loy of [-1, 0, 5, 19, 19.5, 20, 34, 35, 40, 100]) for (const unp of [0, 799, 800, 5000]) for (const hp of [0, 34, 35, 100]) for (const mor of [0, 10, 11, 50])
  if (A.call('leaveChanceFor', w, { loyalty: loy, unpaid: unp, health: hp, mor }) !== legacy(w, loy, unp, hp, mor)) same = false;
ok(same, 'leaveChanceFor == původní vzorec na celé mřížce');

// 2) odhad pro UI
const W = (o) => Object.assign({ id: 't', npcId: 'npc_komar', traits: ['silak'], loyalty: 80, unpaidDebt: 0, health: 90, contract: null }, o);
const risk = (w, mor, food) => { A.G.morale = mor; A.G.res.food = food == null ? 10 : food; return A.call('workerLeaveRisk', w, A.G); };
ok(risk(W({}), 60).level === 'none', 'spokojený: none');
ok(risk(W({ loyalty: 30 }), 50).level === 'watch', 'loajalita 30 (střední morálka): watch (projekce 30 → 12 %)');
ok(risk(W({ loyalty: 15 }), 50).level === 'acute' && risk(W({ loyalty: 15 }), 50).chance === 0.35, 'loajalita 15: acute 35 %');
ok(risk(W({ loyalty: 38 }), 50).level === 'watch' && risk(W({ loyalty: 38 }), 50).chance === 0, 'loajalita 38 a nad 35: jen watch');
ok(risk(W({ loyalty: 15, contract: { roundsLeft: 5 } }), 50).level === 'none', 'aktivní kontrakt chrání');
ok(risk(W({ loyalty: 15, contract: { roundsLeft: 1 } }), 50).level === 'acute', 'kontrakt dobíhá (roundsLeft 1): nechrání');
const kunc = (o) => W(Object.assign({ npcId: 'npc_kunc', traits: ['houzevatny', 'ucitel'] }, o));
ok(risk(kunc({ loyalty: 90 }), 60).level === 'none', 'Kunc spokojený: none');
ok(risk(kunc({ loyalty: 30 }), 60).level === 'watch' && risk(kunc({ loyalty: 30 }), 60).chance === 0, 'Kunc loajalita 30: jen watch (neodejde)');
const kh = risk(kunc({ loyalty: 10, unpaidDebt: 90000, health: 20 }), 40);
ok(kh.level === 'acute' && kh.chance === 0.45, 'Kunc dluh + zdraví + loajalita 10: acute 45 % (' + kh.level + ' ' + kh.chance + ')');
ok(kh.reasons.some(r => r.k === 'debt') && kh.reasons.some(r => r.k === 'health') && kh.reasons.some(r => r.k === 'loyalty'), 'důvody: dluh, zdraví, loajalita');
ok(risk(W({ loyalty: 50, unpaidDebt: 90000 }), 50).level === 'watch' && risk(W({ loyalty: 50, unpaidDebt: 90000 }), 50).chance === 0.12, 'vysoký dluh stahuje loajalitu v odhadu (50 → 30: watch 12 %)');
ok(risk(W({ loyalty: 15 }), 50, 0).reasons.some(r => r.k === 'food'), 'důvod: chybí jídlo');
// čistota
const before = JSON.stringify(A.G); A.call('leaveRiskList', A.G); A.call('workerLeaveRisk', A.G.workers[0], A.G);
ok(JSON.stringify(A.G) === before, 'odhad nemění stav');
// seřazení: akutní první
A.G.workers.forEach((w, i) => { w.loyalty = i === 1 ? 10 : i === 0 ? 30 : 90; w.traits = (w.traits || []).filter(t => t !== 'houzevatny'); });
A.G.morale = 50;
const lst = A.call('leaveRiskList', A.G);
ok(lst.length >= 2 && lst[0].risk.level === 'acute', 'leaveRiskList: akutní první');
console.log(fail ? fail + ' z ' + n + ' selhalo' : n + ' kontrol, vše OK');
process.exit(fail ? 1 : 0);
