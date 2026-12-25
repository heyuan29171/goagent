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
  ["orders","\u81ea\u52a8\u63a5\u5355","\u57fa\u7840 Agent \u6536\u5165\u53d8\u4e3a 4 \u500d\u3002\u53ea\u63a5\u81ea\u5df1\u7684\u8ba2\u5355\uff0c\u4e0d\u7ed9\u5168\u961f\u4e58\u500d\u7387\u3002"],
  ["extract","\u7ed3\u6784\u5316\u63d0\u53d6","\u6bcf\u6b21 AI \u8865\u5168\u63d0\u53d6 15 Token\u3002\u65b0\u9879\u76ee\u5f00\u59cb\u65f6\uff0c\u89e3\u6790\u9700\u6c42\u518d\u586b\u6ee1\u4e00\u534a\u4ed3\u5e93\u3002"],
  ["trace","\u65e5\u5fd7\u6eaf\u6e90","\u6bcf\u6b21\u4ea4\u4ed8\u65f6\u627e\u56de\u6f0f\u5355\uff0c\u6309\u5f53\u65f6\u7684\u81ea\u52a8\u6536\u5165\u8865\u53d1 120 \u79d2\uff0c\u6bcf\u5173\u53ea\u7ed3\u7b97\u4e00\u6b21\u3002"],
  ["tests","\u56de\u5f52\u6d4b\u8bd5","\u81ea\u52a8\u8dd1\u6d4b\u8bd5\uff0c\u4ece 4 \u7ea7\u5f80\u4e0a\u5347\u7ea7\u5de5\u5177\u53ea\u4ed8\u539f\u4ef7\u7684 60%\uff0c\u6279\u91cf\u5347\u7ea7\u4e5f\u9002\u7528\u3002"],
  ["inventory","MCP \u5e93\u5b58\u8054\u67e5","\u4ea7\u91cf\u63d0\u9ad8 50%\uff0c\u6700\u591a\u591a\u4ea7 100 Token/\u79d2\u3002\u6ee1\u7ea7\u7814\u53d1\u540e\uff0c\u6258\u7ba1\u6bcf\u6b21\u7528 6 \u4e07\u81ea\u4ea7 Token \u8dc3\u8fc1\uff0c\u7559\u8db3\u4e00\u5206\u949f\u7528\u91cf\u3002"],
  ["reason","\u957f\u94fe\u63a8\u7406","\u6bcf\u53d1 10 \u6b21\u201c\u7ee7\u7eed\u201d\u627e\u5230\u4e00\u6761\u6377\u5f84\uff0c\u63a8\u8fdb 2%\u3002\u6bcf\u4e2a\u9879\u76ee\u9650 5 \u6b21\u3002"],
  ["split","\u4efb\u52a1\u5206\u89e3","\u7f16\u8bd1\u961f\u5217\u53ef\u5b58\u4e24\u6b21\u3002\u6258\u7ba1\u6bcf\u5145\u6ee1 50 \u79d2\u81ea\u52a8\u8fde\u7f16\u4e24\u6b21\uff0c\u624b\u52a8\u4e0e\u81ea\u52a8\u5171\u7528\u540c\u4e00\u961f\u5217\u3002"],
  ["index","RAG \u7d22\u5f15","\u5fae\u8c03\u6210\u672c\u51cf\u534a\u3002\u4ea4\u4ed8\u540e\u590d\u7528\u4e0a\u4e00\u9879\u76ee\u7684\u56db\u5206\u4e4b\u4e00\uff0c\u6700\u591a\u62b5\u65b0\u9879\u76ee\u7684 12%\u3002"],
  ["route","\u6a21\u578b\u8def\u7531","\u6258\u7ba1\u628a\u4f4e\u6210\u672c\u8bf7\u6c42\u4ea4\u7ed9\u5c0f\u6a21\u578b\uff0c\u6536\u5165\u52a0\u6210\u4ece 25% \u63d0\u9ad8\u5230 100%\u3002"],
  ["review","\u4ee3\u7801\u5ba1\u67e5","\u5b8c\u6210 85% \u540e\u81ea\u52a8\u9a8c\u6536\u5269\u4f59\u4ee3\u7801\u3002\u4ecd\u9700\u4f60\u786e\u8ba4\u53d1\u5e03\u3002"]
];
const perks=[...collaboration,...specialties.map(([key,name,text],i)=>({
  key,tier:i,name,text,cost:1080n*BigInt(power(i)),tool:i
}))];
const specialized=i=>participating(i)&&g[specialties[i][0]];
const reviewGoal=goal=>Math.ceil(goal/20*17);
const reuse=(oldGoal,newGoal)=>Math.min(Math.floor(oldGoal/4),Math.floor(newGoal/100*12));
function previewEffect(i){
  if(!participating(i))return "\u5f85\u673a \u00b7 \u63a5\u5165\u540e\u751f\u6548";
  const live=crewStats(g.free+g.tokens+production());
  switch(i){
    case 0:return "\u6bcf\u79d2\u591a\u63a5 "+fmt(output(0)*BigInt(countAt(0))*3n)+" \u5143\u8ba2\u5355\uff08\u6ee1\u4f9b\uff09";
    case 1:return "\u8fde\u70b9 30 \u6b21\u53ef\u989d\u5916\u83b7\u5f97 150 Token\uff0c\u53d7\u5e93\u5b58\u4e0a\u9650\u9650\u5236";
    case 2:return "\u73b0\u5728\u4ea4\u4ed8\u53ef\u8ffd\u56de "+fmt(live.pay*120n)+" \u5143";
    case 3:return countAt(g.tier)>=40?"\u4e3b\u529b\u5df2\u6ee1\u7ea7\uff0c\u6298\u6263\u9002\u7528\u4e8e\u5176\u4ed6\u5de5\u5177":countAt(g.tier)<4?"\u4ece 4 \u7ea7\u5347\u5230 5 \u7ea7\u5f00\u59cb\u6253\u6298":"\u4e3b\u529b\u4e0b\u6b21\u5347\u7ea7\u7701 "+fmt(upgradeCost(g.tier)*40n/100n)+" \u5143";
    case 4:return "\u7a33\u5b9a\u4ea7\u91cf +"+inventoryBoost(rawProduction())+" Token/\u79d2";
    case 5:return "\u6bcf\u5173\u6700\u591a\u624b\u52a8\u8df3\u8fc7 10%";
    case 6:return "\u6512\u6ee1\u53ef\u5904\u7406 "+fmt(live.work*20)+" \u683c\u989d\u5916\u5de5\u4f5c";
    case 7:return g.tech<10?"\u4e0b\u6b21\u5fae\u8c03\u8282\u7701 "+fmt(trainingPrice()/2)+" Token":"\u4e0b\u4e2a\u9879\u76ee\u81ea\u52a8\u8bfb\u53d6\u65e7\u6210\u679c";
    case 8:return "\u6258\u7ba1\u6bcf\u79d2\u591a\u8d5a\u7ea6 "+fmt(live.pay*3n/(g.idle?5n:4n))+" \u5143";
    case 9:return "\u5f53\u524d\u9879\u76ee\u6700\u591a\u514d\u5ba1 "+fmt(target(g.tier)-reviewGoal(target(g.tier)))+" \u683c";
  }
}
const compileLimit=()=>specialized(6)?50:25;
const routePercent=()=>specialized(8)?100:25;
function reasoningStep(){
  if(!specialized(5)||ready()||g.reasonSteps>=50)return;
  g.reasonSteps++;
  if(g.reasonSteps%10===0){
    advance(Math.floor(target(g.tier)/50));
    notify("\u63a8\u7406\u5b8c\u6210 \u00b7 \u9879\u76ee +2% \u00b7 \u5269 "+(5-g.reasonSteps/10)+" \u6b21");
  }
}
function specialtyNote(i){
  if(!participating(i))return "\u5f85\u673a \u00b7 \u63a5\u5165\u534f\u4f5c\u540e\u751f\u6548";
  if(i===0)return "\u5f53\u524d\u6bcf\u7ea7 "+fmt(output(0))+" \u5143/\u79d2";
  if(i===1)return "\u4e0b\u6b21\u8865\u5168 +15 Token\uff0c\u53d7\u5e93\u5b58\u4e0a\u9650\u9650\u5236";
  if(i===2)return "\u9884\u8ba1\u8865\u53d1 "+fmt(120n*crewStats(g.free+g.tokens+production()).pay)+" \u5143";
  if(i===3)return "4 \u7ea7\u4ee5\u4e0a\u5347\u7ea7\u6309\u516d\u6298\u7ed3\u7b97";
  if(i===4)return "\u8c03\u62e8 +"+inventoryBoost(rawProduction())+" Token/\u79d2 \u00b7 \u5df2\u8dc3\u8fc1 "+g.warps+" \u6b21";
  if(i===5)return "\u672c\u5173\u5df2\u627e\u5230 "+Math.floor(g.reasonSteps/10)+" / 5 \u6761\u6377\u5f84";
  if(i===6)return "\u5145\u80fd "+g.charge+"/50 \u79d2 \u00b7 \u672c\u5173\u5df2\u7f16\u8bd1 "+g.compiles+" \u6b21";
  if(i===7)return g.tech===10?"\u4e0b\u5173\u53ef\u590d\u7528\u6210\u679c":"\u4e0b\u6b21\u5fae\u8c03\u6d88\u8017 "+fmt(trainingPrice())+" Token";
  if(i===8)return g.idle?"\u6258\u7ba1\u6536\u5165\u52a0\u6210 +100%":"\u5207\u6362\u5230\u6258\u7ba1\u6a21\u5f0f\u751f\u6548";
  if(i===9)return "\u5ba1\u67e5\u8fdb\u5ea6\u95e8\u69db 85%";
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
    card.querySelector("p").textContent=p.text;
    const note=card.querySelector("small");
    if(owned)note.textContent=p.slots?"\u6c38\u4e45\u89e3\u9501":specialtyNote(i);
    else if(p.slots){
      const now=crewStats(),after=crewStats(Infinity,-1,0,p.slots);
      note.textContent=reason||"\u6ee1\u4f9b +"+fmt(after.work-now.work)+" DPS \u00b7 \u6bcf\u79d2\u591a\u7528 "+(after.people-now.people)+" Token";
    }else{
      note.textContent=reason||previewEffect(i);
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
