// departure.js — modal „dělník odešel": kdo, proč a co se tím mění. Fronta G._departNotices (jen UI; pravidla ji nečtou).
function renderDepartureModal(ctx,n){
  const {L}=ctx, cs=L==="cs";
  const npc=NPC_ROSTER.find(x=>x.id===n.npcId)||null;
  const fem=((npc&&npc.gender)||"m")==="f";
  const modal=h("div",{class:"modal-bg fj-depart-modal","data-depart":n.id,style:{position:"fixed",inset:0,background:"rgba(0,0,0,.65)",
    display:"flex",alignItems:"center",justifyContent:"center",zIndex:211}});
  const box=h("div",{class:"retention-modal-box"});
  const headRow=h("div",{style:{display:"flex",gap:"12px",alignItems:"flex-start",marginBottom:"12px",
    paddingBottom:"10px",borderBottom:"1px solid rgba(42,26,10,.2)"}});
  const portBox=h("div",{style:{width:"56px",height:"56px",borderRadius:"5px",overflow:"hidden",background:"#1a0e06",flexShrink:0,filter:"grayscale(.6)"}});
  const imgEl=document.createElement("img");
  const pw={...n,gender:fem?"f":"m"};
  if(window.FajrumPortraits)FajrumPortraits.configure(imgEl,pw);else imgEl.src=`img/workers/${n.portrait||"unknown"}.jpg`;
  imgEl.style.cssText="width:100%;height:100%;object-fit:cover;object-position:top center;";
  imgEl.onerror=function(){this.style.display="none";};
  portBox.appendChild(imgEl);
  const tier=workerTier(n.lv||1);
  const when=(cs?"sezóna ":"season ")+n.season+(cs?", měsíc ":", month ")+n.round;
  headRow.append(portBox,h("div",{style:{flex:1}},
    h("div",{style:{fontWeight:"700",fontSize:"14px",color:"#3a2010",marginBottom:"2px"}},
      "👋 "+n.name+" "+(cs?(fem?"odešla z hutě":"odešel z hutě"):"has left the foundry")),
    h("div",{style:{fontSize:"10px",color:"#8b5e34"}},`${tier.cs} · ${tier.de} lv.${n.lv} · ${when}`)));
  box.append(headRow);

  const reasons={
    kunc:cs?"Ani mistr Kunc už nemohl tavit bez mezd, jídla a naděje. Uhasil pec a odešel.":"Not even master Kunc could keep melting without pay, food and hope. He put out the furnace and left.",
    stubborn:cs?"I ten nejvěrnější má své meze: z prázdných hrnců a nezaplacené práce se žít nedá.":"Even the most loyal have their limits: one cannot live on empty pots and unpaid labour.",
    debt:cs?"Huť mu dlužila mzdu a čekání ho přestalo bavit.":"The foundry owed him wages and he stopped waiting.",
    mood:cs?"Nálada v huti byla příliš nízká.":"Morale at the foundry was too low."
  };
  box.append(h("div",{style:{fontSize:"11px",color:"#5a2a10",marginBottom:"10px",lineHeight:"1.6",padding:"8px",
    background:"rgba(160,48,32,.07)",borderRadius:"4px",border:"1px solid rgba(160,48,32,.15)"}},"⚠️ "+(reasons[n.reason]||reasons.mood)));

  // co se mění (jen skutečné následky)
  const items=[];
  const taskLbl=n.task&&n.task!=="idle"?((cs?TASK_CS:TASK_EN)[n.task]||n.task):null;
  if(taskLbl)items.push(cs?`Úkol „${taskLbl}" zůstal bez obsazení — přeřaď někoho z party.`:`The task "${taskLbl}" is now uncovered — reassign someone from the crew.`);
  if(n.pupils&&n.pupils.length)items.push(cs?`Žáci ${n.pupils.join(", ")} přišli o mentora, bonus +15 % XP zaniká.`:`${n.pupils.join(", ")} lost their mentor; the +15% XP bonus ends.`);
  if(n.lastTeacher)items.push(cs?"V huti už není žádný učitel — ostatní ztrácejí bonus k XP.":"There is no teacher left in the foundry — the XP bonus for the others ends.");
  if(n.owed>0)items.push(cs?`Huť mu dluží ${mny(n.owed)}; pohledávka je zapsána v knize dluhů (Huť › Účty).`:`The foundry owes him ${mny(n.owed)}; the claim is recorded in the ledger (Foundry › Accounts).`);
  if(n.npcId==="npc_kunc")items.push(cs?"Mistr Kunc už ti neporadí. Rady průvodce se vrátí, až se vrátí on.":"Master Kunc can no longer advise you. The guide's advice returns when he does.");
  if(items.length){
    box.append(h("div",{style:{fontSize:"10px",fontWeight:"700",color:"#8b5e34",marginBottom:"5px"}},cs?"Co se mění:":"What changes:"));
    const ul=h("div",{style:{fontSize:"11px",color:"#3a2010",lineHeight:"1.55",marginBottom:"10px"}});
    items.forEach(t=>ul.append(h("div",{style:{marginBottom:"3px"}},"• "+t)));
    box.append(ul);
  }
  const act=h("div",{style:{display:"flex",flexDirection:"column",gap:"4px"}});
  act.append(h("button",{class:"btn btn-p","data-depart-ack":"1",style:{fontSize:"11px"},onClick:()=>departureAck(false)},cs?"Rozumím":"Understood"),
    h("button",{class:"btn","data-depart-crew":"1",style:{fontSize:"11px",opacity:.8},onClick:()=>departureAck(true)},cs?"👥 Otevřít Partu":"👥 Open Crew"));
  box.append(act);
  modal.append(box);app.append(modal);
}
