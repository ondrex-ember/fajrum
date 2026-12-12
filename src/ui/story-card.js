// story-card.js — pozdní příběhová linka (hajný, písař): karta s replikou na Přehledu a panel „Cesta hutě“ v Huť › Vztahy.
// Jen zobrazuje; kroky a klíče stěhování počítá core/story.js (čisté funkce), akce jsou storyDo / storySnooze.
function storyCardNode(){
  const v=storyView();if(!v)return null;
  const cs=G.lang!=="en";
  const portrait=h("span",{style:{width:"44px",height:"54px",flexShrink:"0",display:"flex",alignItems:"center",justifyContent:"center",fontSize:"24px",
    background:"rgba(42,26,10,.08)",borderRadius:"4px",overflow:"hidden"}},v.emoji);
  if(v.portrait){
    const img=h("img",{src:"img/"+v.portrait,alt:"",width:"44",height:"54",loading:"lazy",style:{objectFit:"cover",objectPosition:"center 30%",display:"block"}});
    img.addEventListener("load",()=>{portrait.textContent="";portrait.append(img);},{once:true});
  }
  const actions=h("div",{style:{display:"flex",gap:"6px",flexWrap:"wrap",alignItems:"center",marginTop:"6px"}});
  v.buttons.forEach(b=>{
    if(b.enabled)actions.append(h("button",{class:"btn btn-s btn-p","data-story-do":v.id,onClick:()=>storyDo(v.id,b.arg)},b.label));
    else actions.append(h("button",{class:"btn btn-s","data-story-do":v.id,disabled:true,style:{opacity:.5,cursor:"not-allowed"}},b.label));
  });
  actions.append(h("button",{class:"btn btn-s",style:{fontSize:"10px"},onClick:()=>storySnooze(v.id)},cs?"Později":"Later"));
  const body=h("div",{style:{flex:"1",minWidth:"0"}},
    h("div",{style:{fontSize:"11px",fontWeight:"700",color:"#8b5e34",marginBottom:"2px"}},v.role+(v.name?" "+v.name:"")),
    h("div",{style:{fontSize:"12px",lineHeight:"1.5",color:"#3a2a14"}},v.text));
  if(v.hint&&v.buttons.every(b=>!b.enabled))body.append(h("div",{style:{fontSize:"10px",color:"#a03020",fontStyle:"italic",marginTop:"4px"}},v.hint));
  body.append(actions);
  return h("div",{class:"fj-story-card sec","data-story-step":v.id,style:{display:"flex",gap:"10px",alignItems:"flex-start",
    borderLeft:"3px solid #5a7a3a",background:"rgba(90,122,58,.08)",marginBottom:"8px"}},portrait,body);
}
// Panel „Cesta hutě“: Klíč 1 (tlak) a Klíč 2 (hajný + listina) jedním řádkem každý, postavy hajný a písař. Jen když linka začala.
function storyRelPanel(){
  if(!storyVisible())return null;
  const mk=moveKeys();if(!mk)return null;
  const cs=G.lang!=="en",U=STORY_NPCS.ui,tr=(o,k)=>cs?o[k+"_cs"]:o[k+"_en"];
  const tick=ok=>ok?"✅":"▫️";
  const panel=h("div",{class:"fj-story-panel","data-story-panel":"1",style:{borderTop:"1px solid rgba(42,26,10,.12)",paddingTop:"10px",marginTop:"10px"}});
  panel.append(h("div",{style:{fontSize:"11px",fontWeight:"600",color:"#8b5e34",marginBottom:"8px"}},"🧭 "+tr(U,"title")));
  const k1=mk.key1;
  const k1txt=cs
    ?`Les stojí ${k1.standing}/${k1.max} (${Math.round(k1.ratio*100)} %). Tlak nastává, když je ho ≤ ${Math.round(_sRule().move.ratio*100)} % ve ${k1.streakNeed} meziobdobích po sobě (teď ${Math.min(k1.streak,k1.streakNeed)}/${k1.streakNeed}).`
    :`The wood stands at ${k1.standing}/${k1.max} (${Math.round(k1.ratio*100)}%). Pressure comes when it is ≤ ${Math.round(_sRule().move.ratio*100)}% in ${k1.streakNeed} consecutive interseasons (now ${Math.min(k1.streak,k1.streakNeed)}/${k1.streakNeed}).`;
  const k2=mk.key2,pat=k2.listina?STORY_NPCS.patrons[k2.listina]:null;
  const k2txt=cs
    ?`Hajný: znalosti ${k2.lv}/${k2.lvNeed}. Listina o přesunu: ${pat?pat.emoji+" "+pat.cs:"zatím není"}.`
    :`Forester: knowledge ${k2.lv}/${k2.lvNeed}. Charter to move: ${pat?pat.emoji+" "+pat.en:"not yet"}.`;
  const row=(label,ok,txt)=>h("div",{style:{fontSize:"10px",color:"#3a2a14",lineHeight:"1.45",padding:"2px 0"}},
    h("strong",{style:{color:"#8b5e34"}},tick(ok)+" "+label+": "),txt);
  panel.append(row(tr(U,"key1"),k1.ok,k1txt),row(tr(U,"key2"),k2.ok,k2txt));
  const stTxt={ready:cs?"Podmínky pro přesun hutě jsou splněny. Stěhování se otevře později.":"The conditions to move the glasshouse are met. Moving will open later.",
    crisis:cs?"Dřevo dochází a k přesunu chybí schopnost: najmi hajného a získej listinu.":"Wood is running out and you lack the ability to move: hire the forester and obtain a charter.",
    optional:cs?"Schopnost k přesunu máš, tlak na dřevo zatím ne.":"You have the ability to move, but the wood is not under pressure yet.",none:""}[mk.state];
  if(stTxt)panel.append(h("div",{style:{fontSize:"10px",fontStyle:"italic",color:"#3a2a14",marginTop:"3px"}},stTxt));
  const npcs=h("div",{style:{fontSize:"10px",color:"#3a2a14",marginTop:"6px",lineHeight:"1.4"}});
  ["hajny","pisar"].forEach(id=>{
    const n=STORY_NPCS.npcs[id],S=storyRead();
    const known=id==="hajny"?!!(S.hajny&&S.hajny.hired):!!(S.pisar&&S.pisar.met);
    if(!known)return;
    npcs.append(h("div",{style:{padding:"1px 0"}},`${n.emoji} ${tr(n,"role")}${n.name?" "+n.name:""}: `+
      (id==="hajny"?(cs?n.lv_cs:n.lv_en)[Math.min(3,S.hajny.lv|0)]:tr(n,"bio"))));
  });
  if(npcs.childNodes.length)panel.append(npcs);
  return panel;
}
