"use strict";
// The gateway routes work already split by the subagent scheduler.
const collaboration=[
  {key:"cli",name:"CLI \u59d4\u6d3e",tier:1,cost:1800n,slots:2,
    text:"\u4e3b\u529b\u8c03\u7528\u4e0a\u4e00\u6b3e\u5de5\u5177\u7684\u547d\u4ee4\u884c\uff0c\u4e24\u6b3e\u4e00\u8d77\u5de5\u4f5c\u3002"},
  {key:"workers",name:"\u5e76\u884c\u5b50\u4ee3\u7406",tier:2,cost:36000n,slots:4,
    text:"\u628a\u4efb\u52a1\u62c6\u6210\u5b50\u4efb\u52a1\uff0c\u4e3b\u529b\u548c\u6700\u8fd1\u4e09\u6b3e\u5de5\u5177\u5e76\u884c\u3002"},
  {key:"gateway",name:"\u53cd\u5411\u4ee3\u7406\u4e0e\u8c03\u5ea6",tier:4,cost:7200000n,slots:10,
    text:"\u8c03\u5ea6\u5668\u5206\u914d\u5b50\u4efb\u52a1\uff0c\u7f51\u5173\u8f6c\u53d1\u8bf7\u6c42\u3002\u5168\u90e8\u5df2\u89e3\u9501\u5de5\u5177\u90fd\u80fd\u63a5\u6d3b\u3002"}
];
const specialties=[
  ["orders","\u81ea\u52a8\u63a5\u5355","\u57fa\u7840 Agent \u81ea\u5df1\u63a5\u79c1\u6d3b\uff0c\u53ea\u6709\u5b83\u7684\u6536\u5165\u7ffb\u500d\u3002"],
  ["extract","\u7ed3\u6784\u5316\u63d0\u53d6","\u6bcf\u6b21 AI \u8865\u5168\uff0c\u4ece\u7f51\u9875\u63d0\u53d6 3 \u4e2a\u989d\u5916 Token\uff0c\u53d7\u5e93\u5b58\u4e0a\u9650\u9650\u5236\u3002"],
  ["trace","\u65e5\u5fd7\u6eaf\u6e90","\u4ea4\u4ed8\u9879\u76ee\u65f6\uff0c\u4ece\u65e5\u5fd7\u627e\u56de\u6f0f\u5355\uff0c\u8865\u53d1 15 \u79d2\u56e2\u961f\u6536\u5165\u3002\u6bcf\u4e2a\u9879\u76ee\u53ea\u7ed3\u7b97\u4e00\u6b21\u3002"],
  ["tests","\u56de\u5f52\u6d4b\u8bd5","\u81ea\u52a8\u8dd1\u6d4b\u8bd5\uff0c\u6240\u6709\u5de5\u5177\u4ece 4 \u7ea7\u5f80\u4e0a\u5347\u7ea7\u65f6\u7701 12% \u8d39\u7528\u3002"],
  ["inventory","MCP \u5e93\u5b58\u8054\u67e5","\u8c03\u62e8\u95f2\u7f6e\u7b97\u529b\uff0c\u7a33\u5b9a\u4ea7\u91cf\u589e\u52a0 20%\uff0c\u6700\u591a\u591a\u4ea7 30 Token/\u79d2\u3002"],
  ["reason","\u957f\u94fe\u63a8\u7406","\u6bcf\u53d1 10 \u6b21\u201c\u7ee7\u7eed\u201d\uff0c\u63a8\u7406\u51fa\u4e00\u6761\u6377\u5f84\uff0c\u63a8\u8fdb\u9879\u76ee 0.5%\u3002\u6bcf\u4e2a\u9879\u76ee\u9650 5 \u6b21\u3002"],
  ["split","\u4efb\u52a1\u5206\u89e3","\u62c6\u51fa\u4e24\u6761\u7f16\u8bd1\u961f\u5217\uff0c\u6700\u591a\u5b58 2 \u6b21\u5e76\u884c\u7f16\u8bd1\u3002\u6bcf\u6b21\u4ecd\u9700 25 \u79d2\u5145\u80fd\u3002"],
  ["index","RAG \u7d22\u5f15","\u590d\u7528\u68c0\u7d22\u5230\u7684\u8bad\u7ec3\u6837\u672c\uff0c\u5168\u961f\u6a21\u578b\u5fae\u8c03\u5c11\u7528 20% Token\u3002"],
  ["route","\u6a21\u578b\u8def\u7531","\u6258\u7ba1\u65f6\u628a\u7b80\u5355\u4efb\u52a1\u8f6c\u7ed9\u5feb\u6a21\u578b\uff0c\u56e2\u961f\u6536\u5165\u52a0\u6210\u4ece 25% \u63d0\u9ad8\u5230 40%\u3002"],
  ["review","\u4ee3\u7801\u5ba1\u67e5","\u9879\u76ee\u8fbe\u5230 90% \u65f6\u81ea\u52a8\u901a\u8fc7\u6700\u540e\u7684\u5ba1\u67e5\u3002\u53d1\u5e03\u4ecd\u7531\u4f60\u786e\u8ba4\u3002"]
];
const perks=[...collaboration,...specialties.map(([key,name,text],i)=>({
  key,tier:i,name,text,cost:1080n*BigInt(power(i)),tool:i
}))];
const specialized=i=>participating(i)&&g[specialties[i][0]];
// Additive percentage points, only for tools receiving Token.
const projectBoost=[8,12,10,12,12,8,10,12,10,0];
const reviewGoal=goal=>Math.ceil(goal/10*9);
function previewTime(i){
  if(!participating(i))return "\u5f85\u673a \u00b7 \u63a5\u5165\u540e\u751f\u6548";
  if(!g.tier||ready())return "\u4e0b\u4e2a\u9879\u76ee\u751f\u6548";
  const supply=production()+g.free+g.tokens;
  const before=crewStats(supply);
  const after=crewStats(supply,-1,0,slots(),i);
  if(!before.work)return "\u7b49\u5f85 Token";
  const goal=target(g.tier);
  const from=specialized(9)?reviewGoal(goal):goal;
  const to=i===9?reviewGoal(goal):from;
  const saved=Math.ceil((from-g.done)/before.work)-Math.max(0,Math.ceil((to-g.done)/after.work));
  return saved>0?"\u6309\u5f53\u524d\u901f\u5ea6\u53ef\u7701 "+(saved>=60?fmt(saved/60)+" \u5206":saved+" \u79d2"):
    before.work===after.work?"\u5148\u8865\u8db3 Token":"\u672c\u5173\u53ef\u7701\u4e0d\u8db3 1 \u79d2";
}
const compileLimit=()=>specialized(6)?50:25;
const routePercent=()=>specialized(8)?40:25;
function reasoningStep(){
  if(!specialized(5)||ready()||g.reasonSteps>=50)return;
  g.reasonSteps++;
  if(g.reasonSteps%10===0){
    advance(Math.floor(target(g.tier)/200));
    notify("\u63a8\u7406\u5b8c\u6210 \u00b7 \u9879\u76ee +0.5% \u00b7 \u5269 "+(5-g.reasonSteps/10)+" \u6b21");
  }
}
function specialtyNote(i){
  if(!participating(i))return "\u5f85\u673a \u00b7 \u63a5\u5165\u534f\u4f5c\u540e\u751f\u6548";
  if(i===5)return "\u672c\u9879\u76ee\u5df2\u53d1\u9001 "+g.reasonSteps+" / 50 \u6b21";
  if(i===6)return "\u5df2\u5145\u80fd "+g.charge+" / 50 \u79d2";
  if(i===9)return "\u5ba1\u67e5\u8fdb\u5ea6\u95e8\u69db 90%";
  return "\u5df2\u751f\u6548";
}
function slots(){
  return g.solo?1:g.gateway?10:g.workers?4:g.cli?2:1;
}
const participating=i=>g.agent&&i<=g.tier&&i>g.tier-slots();
function prerequisite(p){
  if(!g.agent||g.tier<p.tier)return "\u5148\u89e3\u9501 "+toolNames[p.tier];
  if(p.tool!==undefined)return countAt(p.tool)<4?"\u9700\u8981 Lv.4":"";
  const prev=collaboration[collaboration.indexOf(p)-1];
  return prev&&!g[prev.key]?"\u5148\u4e70"+prev.name:"";
}
const affordable=p=>!g[p.key]&&!prerequisite(p)&&g.cash>=p.cost;
function buyAbility(p){
  if(!affordable(p))return false;
  g.cash-=p.cost;
  g[p.key]=true;
  if(p.slots)g.solo=false;
  if(p.key==="review")advance(0);
  return true;
}
function abilityStatus(){
  const total=Math.min(slots(),g.tier+1);
  return (total===1?"\u5355\u72ec\u5de5\u4f5c":"\u534f\u4f5c\u4e2d \u00b7 "+total+" \u6b3e\u5de5\u5177")+" \u00b7 \u4e3b\u529b "+toolNames[g.tier];
}
function renderAbilities(){
  $("abilityStatus").textContent=abilityStatus();
  $("soloSwitch").hidden=!g.cli;
  $("solo").checked=g.solo;
  const list=$("perks");
  if(!list.childElementCount){
    for(const p of perks){
      const card=document.createElement("article");
      card.innerHTML="<div><h3></h3><p></p><small></small></div><button></button>";
      const button=card.querySelector("button");
      button.id="buy-"+p.key;
      button.onclick=()=>{
        tick();
        if(!buyAbility(p))return;
        notify(p.slots?p.name+" \u5df2\u63a5\u901a":toolNames[p.tool]+" \u00b7 "+p.name+" \u5df2\u89e3\u9501");
        draw();
      };
      list.append(card);
    }
  }
  const next=collaboration.find(p=>!g[p.key]);
  [...list.children].forEach((card,k)=>{
    const p=perks[k],i=p.tool,owned=g[p.key],btn=card.querySelector("button");
    card.hidden=p.slots?!owned&&p!==next:i>g.tier;
    if(card.hidden)return;
    const reason=prerequisite(p);
    card.style.order=owned?100+k:p.slots?0:10-i;
    card.querySelector("h3").textContent=p.slots?p.name:toolNames[i]+" \u00b7 "+p.name;
    card.querySelector("p").textContent=(projectBoost[i]?"\u56e2\u961f DPS +"+projectBoost[i]+"%\u3002":"")+p.text;
    const note=card.querySelector("small");
    if(owned)note.textContent=p.slots?"\u6c38\u4e45\u89e3\u9501":specialtyNote(i);
    else if(p.slots){
      const now=crewStats(),after=crewStats(Infinity,-1,0,p.slots);
      note.textContent=reason||"\u6ee1\u4f9b +"+fmt(after.work-now.work)+" DPS \u00b7 \u6bcf\u79d2\u591a\u7528 "+(after.people-now.people)+" Token";
    }else{
      note.textContent=reason||previewTime(i);
    }
    btn.disabled=!affordable(p);
    btn.classList.toggle("done",owned);
    btn.textContent=owned?"\u2713 \u5df2\u8d2d":reason?"\u672a\u5f00\u653e":"\u8d2d\u4e70";
    if(!owned)btn.innerHTML+="<small>"+fmt(p.cost)+" \u5143</small>";
  });
}
function bindAbilities(){
  $("solo").onchange=e=>{
    const checked=e.target.checked;
    tick();
    g.solo=g.cli&&checked;
    draw();
  };
}
