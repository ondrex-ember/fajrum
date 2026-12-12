// ── Pozdní příběhová linka Části 1: hajný a panský písař (Klíč 2 stěhování hutě; spec part2-estate-spec §12) ──
//  * jen nová ekonomika (G._econ===2); klasické hry a staré savy tuhle linku nemají
//  * výběr kroku (storyCurrent) a klíče stěhování (moveKeys) jsou ČISTÉ funkce stavu: žádné RNG, žádné zápisy
//  * jediný stav: G.story = { hajny:{hired,lv 0–3,since}, pisar:{met}, listina:null|"church"|"noble"|"trade", snooze:{id:monthIndex} };
//    vzniká líně při první akci, takže hra, která linku nezačne, má bit-přesně stejný stav jako dřív
//  * akce (storyDo, storySnooze) jsou obyčejné akce hráče; nic odsud nevstupuje do ekonomiky, výroby ani počasí
//  * prahy a ceny jsou v STORY_NPCS.rules (nekalibrované); stěhování samo, odkup (b) a platba nákladu v téhle dávce nejsou
const _sMI=()=>(G.season-1)*ROUNDS+G.round;
const storyOn=()=>typeof STORY_NPCS!=="undefined"&&!!G&&G._econ===2;
const _sRule=()=>STORY_NPCS.rules;
function storyRead(){const s=G.story;return(s&&typeof s==="object"&&!Array.isArray(s))?s:{};}
const _sH=()=>storyRead().hajny||{};
const _sP=()=>storyRead().pisar||{};
const _sListina=()=>storyRead().listina||null;
const _sEg=()=>(G.endgame&&typeof G.endgame==="object")?G.endgame:{};
const _sDonePatrons=()=>Object.keys(STORY_NPCS.patrons).filter(c=>_sEg()[c]===true);
const _sSnoozed=id=>{const s=storyRead().snooze;return !!(s&&s[id]===_sMI());};

function storyState(){
  if(!G.story||typeof G.story!=="object"||Array.isArray(G.story))G.story={hajny:{hired:false,lv:0,since:0},pisar:{met:false},listina:null,snooze:{}};
  const s=G.story;
  if(!s.hajny||typeof s.hajny!=="object")s.hajny={hired:false,lv:0,since:0};
  if(!s.pisar||typeof s.pisar!=="object")s.pisar={met:false};
  if(!s.snooze||typeof s.snooze!=="object")s.snooze={};
  if(s.listina===undefined)s.listina=null;
  return s;
}
// Čištění z uloženého / importovaného savu (jen nová ekonomika). undefined = klíč zahodit.
function storySanitize(raw){
  if(!raw||typeof raw!=="object"||Array.isArray(raw))return undefined;
  const int=(v,lo,hi,d)=>Number.isSafeInteger(v)&&v>=lo&&v<=hi?v:d;
  const h=(raw.hajny&&typeof raw.hajny==="object")?raw.hajny:{};
  const hired=h.hired===true;
  const snooze={};
  if(raw.snooze&&typeof raw.snooze==="object")for(const id of Object.keys(STORY_NPCS.steps))if(Number.isSafeInteger(raw.snooze[id])&&raw.snooze[id]>=0)snooze[id]=raw.snooze[id];
  return{hajny:{hired,lv:hired?int(h.lv,1,3,1):0,since:int(h.since,0,100000,0)},
    pisar:{met:!!(raw.pisar&&typeof raw.pisar==="object"&&raw.pisar.met===true)},
    listina:Object.prototype.hasOwnProperty.call(STORY_NPCS.patrons,raw.listina)?raw.listina:null,snooze};
}

// ───────── kroky (pořadí = přednost) ─────────
const STORY_STEP_DEFS=[
  {id:"hajny_arrive",
   appears:()=>!_sH().hired&&(G.seasonTier||0)>=_sRule().hajny.appearTier&&G.season>=_sRule().hajny.appearSeason,
   canAct:()=>G.grose>=_sRule().hajny.hireCost,
   act:s=>{G.grose-=_sRule().hajny.hireCost;s.hajny={hired:true,lv:1,since:_sMI()};
     G.log.push(`__EVT__🪓 ${G.lang==="cs"?"Najal jsi hajného.":"You hired a forester."} (-${mny(_sRule().hajny.hireCost)})`);},
   vars:()=>({cost:mny(_sRule().hajny.hireCost)})},
  {id:"hajny_lv2",
   appears:()=>!!_sH().hired&&_sH().lv===1&&_sMI()-(_sH().since||0)>=_sRule().hajny.gapMonths[0],
   act:s=>{s.hajny.lv=2;s.hajny.since=_sMI();G.log.push(`__EVT__🪓 ${G.lang==="cs"?"Hajný ti ukázal hvozd (znalosti 2/3).":"The forester showed you the wood (knowledge 2/3)."}`);}},
  {id:"hajny_lv3",
   appears:()=>!!_sH().hired&&_sH().lv===2&&_sMI()-(_sH().since||0)>=_sRule().hajny.gapMonths[1],
   act:s=>{s.hajny.lv=3;s.hajny.since=_sMI();G.log.push(`__EVT__🪓 ${G.lang==="cs"?"Hajný zná cesty za hory (znalosti 3/3).":"The forester knows the paths beyond the hills (knowledge 3/3)."}`);}},
  {id:"pisar_intro",
   appears:()=>!_sP().met&&(!!_sH().hired||_sDonePatrons().length>0),
   act:s=>{s.pisar.met=true;G.log.push(`__EVT__🖋️ ${G.lang==="cs"?"Seznámil ses s panským písařem.":"You met the manorial clerk."}`);}},
  {id:"pisar_listina",
   appears:()=>!!_sP().met&&_sListina()===null&&_sDonePatrons().length>0,
   canAct:cat=>_sDonePatrons().includes(cat)&&G.grose>=_sRule().pisar.listinaFee,
   act:(s,cat)=>{G.grose-=_sRule().pisar.listinaFee;s.listina=cat;
     const p=STORY_NPCS.patrons[cat];
     G.log.push(`__EVT__📜 ${G.lang==="cs"?"Písař vystavil listinu o přesunu hutě na jméno patrona":"The clerk issued a charter to move the glasshouse in the name of"}: ${G.lang==="cs"?p.cs:p.en} (-${mny(_sRule().pisar.listinaFee)})`);},
   vars:()=>({fee:mny(_sRule().pisar.listinaFee)}),
   choices:()=>_sDonePatrons()}
];
const _STORY_BY_ID=Object.fromEntries(STORY_STEP_DEFS.map(d=>[d.id,d]));

// první krok, který platí a dnes není odložený (čistá funkce)
function storyCurrentDef(){
  if(!storyOn())return null;
  for(const d of STORY_STEP_DEFS)if(d.appears()&&!_sSnoozed(d.id))return d;
  return null;
}
function _sFill(t,vars){return String(t||"").replace(/\{(\w+)\}/g,(m,k)=>vars&&vars[k]!==undefined?vars[k]:m);}
// pohled pro UI: text, tlačítko(a) a jejich stav
function storyView(){
  const d=storyCurrentDef();if(!d)return null;
  const def=STORY_NPCS.steps[d.id],npc=STORY_NPCS.npcs[def.npc],cs=G.lang!=="en";
  const vars=d.vars?d.vars():{};
  const tr=(o,k)=>cs?o[k+"_cs"]:o[k+"_en"];
  const v={id:d.id,npc:def.npc,emoji:npc.emoji,portrait:npc.portrait,role:tr(npc,"role"),name:npc.name,text:_sFill(cs?def.cs:def.en,vars),
    hint:def.hint_cs?(cs?def.hint_cs:def.hint_en):"",buttons:[]};
  if(d.choices){
    for(const cat of d.choices()){
      const p=STORY_NPCS.patrons[cat];
      v.buttons.push({arg:cat,label:_sFill(cs?def.cta_cs:def.cta_en,{...vars,patron:cs?p.cs:p.en}),enabled:!d.canAct||d.canAct(cat)});
    }
  }else{
    v.buttons.push({arg:null,label:_sFill(cs?def.cta_cs:def.cta_en,vars),enabled:!d.canAct||d.canAct()});
  }
  return v;
}
function storyDo(id,arg){
  const d=_STORY_BY_ID[id];
  if(!d||!storyOn()||!d.appears())return;
  if(d.choices&&!d.choices().includes(arg))return;
  if(d.canAct&&!d.canAct(arg))return;   // UI gate
  const s=storyState();d.act(s,arg);delete s.snooze[id];
  Fx.render();
}
function storySnooze(id){
  if(!_STORY_BY_ID[id]||!storyOn())return;
  storyState().snooze[id]=_sMI();Fx.render();
}

// ───────── klíče stěhování (čistý pohled; stěhování samo v téhle dávce není) ─────────
// Klíč 1 (tlak): stojící les ≤ ratio × forestMax ve `streak` po sobě jdoucích meziobdobích (forest2.hist = les po zimním přírůstku),
//   nebo strop `cap` parcel a nouzové dřevo ≥ `emergBuys`× v této sezóně (záznam woodBought u Weisse).
// Klíč 2 (schopnost): hajný se znalostmi 3 + listina o přesunu od patrona.
function moveKeys(){
  if(!storyOn())return null;
  const R=_sRule().move,max=G.forestMax||INIT_FOREST;
  const hist=(G.forest2&&Array.isArray(G.forest2.hist))?G.forest2.hist:[];
  const tail=hist.slice(-R.streak);
  let streak=0;for(let i=hist.length-1;i>=0&&hist[i]<=max*R.ratio;i--)streak++;
  const lowOk=tail.length>=R.streak&&tail.every(x=>x<=max*R.ratio);
  const log=(G.partners&&G.partners.weiss&&Array.isArray(G.partners.weiss.log))?G.partners.weiss.log:[];
  const emerg=log.filter(e=>e&&e.ev==="woodBought"&&e.s===G.season).length;
  const capOk=max>=R.cap&&emerg>=R.emergBuys;
  const key1=lowOk||capOk;
  const H=_sH(),lv=H.hired?(H.lv|0):0,listina=_sListina();
  const key2=lv>=3&&listina!==null;
  const cost=[Math.round(R.buyoutA*R.costShare[0]),Math.round(R.buyoutA*R.costShare[1])];   // jen odhad (nekalibrováno), nikde se neplatí
  return{key1:{ok:key1,standing:G.forest|0,max,ratio:max>0?(G.forest|0)/max:0,streak,streakNeed:R.streak,emerg,emergNeed:R.emergBuys,capOk,lowOk},
    key2:{ok:key2,lv,lvNeed:3,listina,cost},
    state:key1&&key2?"ready":key1?"crisis":key2?"optional":"none"};   // crisis = tlak bez Klíče 2; optional = Klíč 2 bez tlaku
}
// Linka je v UI vidět, jakmile začala (hajný se ohlásil nebo je písař / listina)
function storyVisible(){
  if(!storyOn())return false;
  const s=storyRead();
  return !!(s.hajny&&s.hajny.hired)||!!(s.pisar&&s.pisar.met)||s.listina!=null||STORY_STEP_DEFS[0].appears();
}
