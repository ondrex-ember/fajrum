'use strict';
// Průvodce je Kunc: po jeho odchodu mlčí, po návratu naváže. Čisté funkce stavu, bez RNG.
//   node tests/guide-away.js
const { load } = require('./lib/engine.js');
const { apply } = require('./golden.js');
let n = 0, fail = 0;
const ok = (c, m) => { n++; if (!c) { fail++; console.log('FAIL: ' + m); } };
const e = load({ seed: 3 }); const A = e.api;
apply(e, { t: 'newGame', difficulty: 'easy', huteName: 'test' });
ok(A.G.guide.on === true, 'easy: průvodce zapnutý');
ok(A.G.workers.some(w => w.npcId === 'npc_kunc'), 'Kunc je ve startovní partě');
ok(A.call('guideKuncHere') === true && A.call('guideAway') === false, 'Kunc přítomen: průvodce není „away"');
const v0 = A.call('guideView');
ok(!!v0 && !!v0.id, 'Kunc přítomen: průvodce radí (' + (v0 && v0.id) + ')');

// Kunc odejde
const kunc = A.G.workers.find(w => w.npcId === 'npc_kunc');
A.G.workers = A.G.workers.filter(w => w.npcId !== 'npc_kunc');
const before = JSON.stringify(A.G);
ok(A.call('guideCurrentStep') === null && A.call('guideView') === null, 'Kunc pryč: žádný krok');
ok(A.call('guideAway') === true, 'Kunc pryč: guideAway');
ok(JSON.stringify(A.G) === before, 'výběr kroku nemění stav');
apply(e, { t: 'guideDo', id: v0.id });
ok(JSON.stringify(A.G) === before, 'Kunc pryč: guideDo je no-op (' + v0.id + ')');
const doneBefore = JSON.stringify(A.G.guide.done);

// vypnutý průvodce není „away"
A.G.guide.on = false;
ok(A.call('guideAway') === false, 'průvodce vypnutý: není „away"');
A.G.guide.on = true;

// jiná fáze než playing není „away"
const ph = A.G.phase; A.G.phase = 'summary';
ok(A.call('guideAway') === false, 'mimo fázi playing není „away"');
A.G.phase = ph;

// Kunc se vrátí
A.G.workers.push(kunc);
ok(A.call('guideKuncHere') === true && A.call('guideAway') === false, 'Kunc zpět: není „away"');
const v1 = A.call('guideView');
ok(!!v1 && v1.id === v0.id, 'Kunc zpět: navazuje stejným krokem');
ok(JSON.stringify(A.G.guide.done) === doneBefore, 'hotové kroky zůstaly');
console.log(fail ? fail + ' z ' + n + ' selhalo' : n + ' kontrol, vše OK');
process.exit(fail ? 1 : 0);
