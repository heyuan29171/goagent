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
const specialties=["\u81ea\u52a8\u63a5\u5355","\u7f51\u9875\u7ed3\u6784\u5316\u63d0\u53d6","\u65e5\u5fd7\u6eaf\u6e90","\u6d4b\u8bd5\u751f\u6210","MCP \u5e93\u5b58\u8054\u67e5","\u957f\u94fe\u63a8\u7406","\u4efb\u52a1\u5206\u89e3","RAG \u7d22\u5f15","\u6a21\u578b\u8def\u7531","\u4ee3\u7801\u5ba1\u67e5"];
const perks=[...collaboration,...specialties.map((name,i)=>({
  key:"double"+i,tier:i,name,cost:1080n*BigInt(power(i)),tool:i
}))];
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
        notify(p.slots?p.name+"\u5df2\u63a5\u901a":toolNames[p.tool]+" \u6536\u5165 \u00d72");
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
    card.querySelector("p").textContent=p.text||"\u8be5\u5de5\u5177\u6bcf\u79d2\u6536\u5165 \u00d72\uff0c\u540e\u7eed\u5347\u7ea7\u4e5f\u751f\u6548\u3002\u4e0d\u589e\u52a0 Token \u6d88\u8017\u3002";
    const note=card.querySelector("small");
    if(owned)note.textContent="\u6c38\u4e45\u751f\u6548";
    else if(p.slots){
      const now=crewStats(),after=crewStats(Infinity,-1,0,p.slots);
      note.textContent=reason||"\u6ee1\u4f9b +"+fmt(after.work-now.work)+" DPS \u00b7 \u6bcf\u79d2\u591a\u7528 "+(after.people-now.people)+" Token";
    }else{
      const base=BigInt(countAt(i))*output(i);
      note.textContent=(reason?reason+" \u00b7 ":"")+(participating(i)?"\u6ee1\u4f9b ":"\u5f85\u673a\uff0c\u63a5\u5165\u540e ")+fmt(base)+" \u2192 "+fmt(base*2n)+" \u5143/\u79d2";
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
