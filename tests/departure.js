'use strict';
// Odchod dělníka: fronta G._departNotices (jen UI), obsah oznámení, potvrzení. Žádné RNG navíc.
//   node tests/departure.js
const { load } = require('./lib/engine.js');
const { apply } = require('./golden.js');
let n = 0, fail = 0;
const ok = (c, m) => { n++; if (!c) { fail++; console.log('FAIL: ' + m); } };
function newGame(seed) { const e = load({ seed }); apply(e, { t: 'newGame', difficulty: 'easy', huteName: 'test' }); return e; }
function pass(e) { const A = e.api; for (let g = 0; g < 8; g++) { const ph = A.G.phase; if (ph === 'event') apply(e, { t: A.G.curEvt && A.G.curEvt.crack ? 'dismissCrackLoss' : 'dismissEvt' }); else if (ph === 'summary') apply(e, { t: 'ackSummary' }); else break; } }
// Kunc: houževnatý, odejde jen při loajalitě 0 a špatných podmínkách (45 % za kolo)
let found = null, calls = 0;
for (let seed = 1; seed <= 20 && !found; seed++) {
  const e = newGame(seed), A = e.api;
  const k = A.G.workers.find(w => w.npcId === 'npc_kunc');
  const pupil = A.G.workers.find(w => w.npcId !== 'npc_kunc'); pupil.mentorId = 'npc_kunc';
  A.G.workers.forEach(w => { if (w.npcId !== 'npc_kunc') w.traits = (w.traits || []).filter(t => t !== 'ucitel'); });   // Kunc je jediný učitel
  k.loyalty = 1; k.unpaidDebt = 900; k.health = 20;
  for (let i = 0; i < 10 && !found; i++) {
    A.G.workers.forEach(w => { if (w.npcId === 'npc_kunc') { w.loyalty = 1; w.unpaidDebt = Math.max(w.unpaidDebt || 0, 900); w.health = 20; } });
    apply(e, { t: 'nextRound' }); pass(e);
    if (!A.G.workers.some(w => w.npcId === 'npc_kunc')) found = { e, pupilName: pupil.name, seed };
  }
}
ok(!!found, 'Kunc v nějakém seedu odešel');
if (found) {
  const A = found.e.api, q = A.G._departNotices;
  ok(Array.isArray(q) && q.length === 1, 'fronta má 1 oznámení');
  const d = q && q[0];
  ok(d && d.npcId === 'npc_kunc' && d.name === 'František Kunc' && d.reason === 'kunc', 'oznámení: Kunc, důvod kunc');
  ok(d && d.owed >= 900, 'oznámení: dluh ' + (d && d.owed));
  ok(d && d.pupils.includes(found.pupilName), 'oznámení: žák ' + (d && d.pupils.join(',')));
  ok(d && d.lastTeacher === true, 'oznámení: poslední učitel');
  ok(d && d.season >= 1 && d.round >= 1 && d.lv === 6 && d.prof === 'tavic', 'oznámení: sezóna/kolo/lv/profese');
  ok(A.call('guideAway') === true, 'po odchodu: guideAway');
  ok(A.G.exCrewClaims.some(c => c.npcId === 'npc_kunc'), 'pohledávka je v knize dluhů');
  A.call('departureAck', false);
  ok(A.G._departNotices.length === 0 && A.G.tab !== 'parta', 'potvrzení vyprázdní frontu');
  A.G._departNotices.push({ id: 'x', name: 'Test', npcId: null, reason: 'mood', owed: 0, season: 1, round: 1, pupils: [], lastTeacher: false, lv: 1, prof: 'tavic' });
  A.call('departureAck', true);
  ok(A.G._departNotices.length === 0 && A.G.tab === 'parta', 'potvrzení s Partou otevře Partu');
}
// bez odchodu se klíč nevytváří
{ const e = newGame(5); for (let i = 0; i < 3; i++) { apply(e, { t: 'nextRound' }); pass(e); } ok(e.api.G._departNotices === undefined, 'bez odchodu klíč _departNotices nevzniká'); }
console.log(fail ? fail + ' z ' + n + ' selhalo' : n + ' kontrol, vše OK');
process.exit(fail ? 1 : 0);
