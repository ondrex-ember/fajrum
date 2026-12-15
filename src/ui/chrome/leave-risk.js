// leave-risk.js — upozornění na hrozící odchod dělníka: slovní stupně a důvody (pravidlo je v core/crew.js: workerLeaveRisk).
function leaveRiskLevelText(risk,L){
  const cs=L==="cs";
  if(risk.level==="acute")return risk.chance>=0.4?(cs?"velmi vysoké riziko":"very high risk"):(cs?"vysoké riziko":"high risk");
  return cs?"střední riziko":"moderate risk";
}
function leaveRiskReasonText(r,L){
  const cs=L==="cs";
  switch(r.k){
    case"loyalty":return(cs?"💔 loajalita ":"💔 loyalty ")+r.v+" %";
    case"debt":return(cs?"💸 dluží mu ":"💸 owed ")+mny(r.v);
    case"health":return(cs?"🩺 zdraví ":"🩺 health ")+r.v+" %";
    case"morale":return(cs?"📉 nízká morálka hutě ":"📉 low foundry morale ")+r.v+" %";
    case"food":return cs?"🍞 v huti není jídlo":"🍞 no food in the foundry";
  }
  return"";
}
// proužek pod hlavičkou: kdo hrozí odchodem (akutní) a kdo je nespokojený; jen ve hře, ne při modalech
function renderLeaveRiskBanner(ctx){
  const {p,L}=ctx, cs=L==="cs";
  if(p.phase!=="playing"||p.failureReason)return;
  const list=leaveRiskList(p);if(!list.length)return;
  const acute=list.filter(x=>x.risk.level==="acute"), watch=list.filter(x=>x.risk.level==="watch");
  const bar=h("div",{class:"fj-leave-banner","data-leave-risk":acute.length?"acute":"watch",style:{
    background:acute.length?"linear-gradient(90deg,rgba(160,48,32,.95),rgba(110,34,22,.97))":"rgba(139,94,52,.9)",
    color:"#fff",padding:"6px 12px",display:"flex",justifyContent:"space-between",alignItems:"center",fontSize:"11px",
    borderBottom:"1px solid rgba(255,255,255,.2)",flexWrap:"wrap",gap:"6px"}});
  const parts=[];
  const why=x=>{const rs=x.risk.reasons.filter(r=>r.k!=="loyalty");return(rs.length?rs:x.risk.reasons).map(r=>leaveRiskReasonText(r,L)).join(", ");};
  if(acute.length)parts.push("⚠️ "+(cs?"Hrozí odchod: ":"At risk of leaving: ")+acute.map(x=>x.w.name+" ("+why(x)+")").join("; "));
  if(watch.length)parts.push("👀 "+(cs?"Nespokojení: ":"Unhappy: ")+watch.map(x=>x.w.name).join(", "));
  bar.append(h("span",{style:{lineHeight:"1.4",flex:"1",minWidth:"0"}},parts.join("  ·  ")),
    h("button",{class:"btn btn-s","data-leave-open":"1",style:{fontSize:"10px",background:"rgba(255,255,255,.2)",color:"#fff",border:"1px solid rgba(255,255,255,.4)"},
      onClick:()=>{G.tab="parta";render();}},cs?"👥 Parta":"👥 Crew"));
  app.append(bar);
}
