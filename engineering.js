"use strict";
// Earned blueprints are derived from delivery history. No timer or claim loop.
const plans=[
  ["relay","\u2601 \u4e91\u7aef\u4e2d\u7ee7","\u6ee1\u989d\u79df\u7528\u6bcf\u6b21\u591a\u63a8\u8fdb 2 \u79d2\uff0c\u79df\u91d1\u4e0d\u53d8\u3002"],
  ["incremental","\u2699 \u589e\u91cf\u7f16\u8bd1","\u590d\u7528\u6784\u5efa\u4ea7\u7269\uff0c\u6bcf\u6b21\u7f16\u8bd1\u591a\u63a8\u8fdb 0.5 \u79d2\u3002"],
  ["mesh","\u2726 \u534f\u4f5c\u7f51\u7edc","\u8001\u52a9\u624b\u6bcf\u4efd\u63a8\u7406\u591a\u5b8c\u6210 15% \u5de5\u4f5c\u91cf\uff0c\u4e0d\u591a\u8017 Token\u3002"]
];
const planSteps=[0,47,65,71,77,83];
const planTotal=()=>g.relay+g.incremental+g.mesh;
function blueprints(){
  if(g.world<6)return 0;
  return Math.max(g.legacyPlans,(g.world-6)*6+planSteps.filter(n=>g.done>=target(9)/100*n).length);
}
function planPrice(key){
  return output(9)*BigInt(900+120*g[key]);
}
function planAvailable(key){
  return g.world>=6&&!finished()&&g[key]<14&&planTotal()<blueprints()&&g.cash>=planPrice(key);
}
function buildPlan(key){
  if(!plans.some(([id])=>id===key)||!planAvailable(key))return false;
  g.cash-=planPrice(key);
  g[key]++;
  if(libraryPermille())advance(target(9)/1000*libraryPermille());
  if(planTotal()===42)advance(target(9)/100*3);
  return true;
}
function bindEngineering(){
  if(typeof window==="undefined")return;
  for(const [key,title,note] of plans){
    const row=document.createElement("article");
    row.innerHTML="<div><h3></h3><p></p></div><button></button>";
    row.querySelector("h3").textContent=title;
    row.querySelector("p").textContent=note;
    const btn=row.lastElementChild;
    btn.id="plan-"+key;
    btn.onclick=()=>{
      tick();
      if(!buildPlan(key))return;
      notify(planTotal()===42?"联合验收 · 终章推进 3%":title+" \u00b7 Lv."+g[key]);
      draw();
    };
    $("planRows").append(row);
  }
}
function renderEngineering(){
  if(typeof window==="undefined")return;
  const panel=$("engineering");
  setFlag(panel,"hidden",g.world<6||finished());
  if(panel.hidden)return;
  const earned=blueprints(),spent=planTotal(),left=earned-spent;
  const next=planSteps[earned-(g.world-6)*6];
  const hint=earned===42?"\u84dd\u56fe\u5df2\u96c6\u9f50":next==null?"\u4e0b\u4e00\u7ad9\u518d\u5f97 1 \u5f20":"\u4e0b\u4e00\u5f20\u5728 "+next+"%";
  setText($("planCount"),spent+"/42");
  setText($("planHint"),"\u5269\u4f59\u84dd\u56fe "+left+" \u5f20 \u00b7 "+hint+"\u3002\u6bcf\u6b21\u5efa\u8bbe\u7528 1 \u5f20\uff0c\u672a\u7528\u53ef\u7559\u5230\u4e0b\u4e00\u7ad9\u3002");
  setText($("planReward"),spent===42?"✓ 联合验收已完成":"三条路线全部建成，联合验收直接推进终章 3%。");
  for(const [key,title] of plans){
    const btn=$("plan-"+key);
    const level=g[key];
    setText(btn.previousElementSibling.firstElementChild,title+" "+level+"/14");
    setFlag(btn,"disabled",!planAvailable(key));
    setButton(btn,level>=14?"\u6ee1\u7ea7":!left?"\u7b49\u84dd\u56fe":btn.disabled?"\u8d44\u91d1\u4e0d\u8db3":"\u5efa\u8bbe",level>=14?"":fmt(planPrice(key))+" \u5143");
  }
  const jobs=batchQuote(crewStats().people);
  setText($("planStatus"),(g.cloud?"\u6ee1\u79df "+cloudQuote(crewStats()).seconds+" \u79d2":"\u4e91\u7b97\u529b\u5df2\u5173\u95ed")+" \u00b7 \u6bcf\u6b21\u7f16\u8bd1 "+compileSeconds()+" \u79d2 \u00b7 \u672c\u6b21\u63a8\u7406 "+fmt(jobs.seconds)+" \u79d2");
}
