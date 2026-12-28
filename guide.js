"use strict";
// Guide the next useful action without spending anything on the player's behalf.
let previousFocus;
function guide(){
  const early=!g.tier;
  $("guideBox").classList.toggle("early",early);
  if(previousFocus)previousFocus.classList.remove("suggested");
  if(!early){
    $("quickCode").classList.remove("suggested");
    return;
  }
  function step(number,label,detail,id,cost=0,tab="shop"){
    const missing=Math.max(0,cost-Number(g.cash));
    let taps=0;
    while((taps+(g.ai?Math.floor((g.progress+taps)/3):0))*clickPay()<missing)taps++;
    setText($("hintTitle"),number+" / 8  \u00b7  "+label);
    setText($("hint"),detail+(missing?" 还差 "+fmt(missing)+" 元，手动再点 "+taps+" 次就够了。":""));
    const mobile=matchMedia("(max-width:850px)").matches;
    const target=g.agent&&tab!==currentTab?(mobile?shortcuts[tab]:tab+"Tab"):id;
    previousFocus=$(missing?"code":target);
    previousFocus?.classList.add("suggested");
    $("quickCode").classList.toggle("suggested",!!missing);
  }
  if(!g.clicks&&!g.agent)return step(1,"写第一行代码","点电脑屏幕，每次赚 "+fmt(clickPay())+" 元。攒 "+price("plugin")+" 元买插件。","code");
  if(!g.ai&&g.level<2)return step(2,"升级编辑器插件","每次多赚 "+fmt(scale())+" 元，先升到 2 级。","plugin",price("plugin"));
  if(!g.ai)return step(3,"解锁 TRAY","每点 3 次，AI 免费多写 1 行。","ai",price("ai"));
  if(!g.agent)return step(4,"解锁基础 Agent","花 "+price("agent")+" 元请助手写代码。满供 "+fmt(dps(0,1))+" DPS，每秒用 1 Token。","agent",price("agent"));
  const factory=sources[0],cost=sourcePrice(factory),prod=production(),demand=crewStats().people;
  if(!prod&&!g.tokens&&!g.free&&g.cash<cost&&packSize()<cost){
    const size=packSize();
    return step(5,"给助手买一包 Token","手动补货 "+size+" 元，够助手跑 "+size/demand+" 秒。","pack",size,"fuel");
  }
  if(!prod||(!rankReady()&&prod<=demand&&g.factory<4&&!sourceGate(factory))){
    const after=perSecond(afterSourceUpgrade(factory)),short=perSecond(demand)-after;
    const supply=(prod?"升级":"解锁")+"后每秒产 "+after+" Token，"+(short>0?"满供还差 "+short+" Token/秒。":short===0?"刚好够当前助手用。":"每秒结余 "+(-short)+" Token。");
    return step(prod?7:6,prod?"升级桌面矿机":"解锁桌面矿机",supply,"factory",cost,"fuel");
  }
  if(!rankReady()){
    const {n,cost}=quote(0,$("bulk").checked?10:1);
    const need=perSecond(demand+n-prod);
    return step(7,"升级基础 Agent","在 Agent 页升到 "+minRank(0)+" 级。"+(need>0?"本次升级后满供还差 "+need+" Token/秒。":""),"firstRank",Number(cost),"agents");
  }
  step(8,"接手第一个项目","在项目卡解锁 TRAY SOLO，初始 "+fmt(perSecond(dps(1,1)))+" DPS。","acquire",fee(0),currentTab);
}
