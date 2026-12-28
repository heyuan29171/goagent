"use strict";
// Each source has its own save key, availability, cost curve and yield.
const sources=[
  {id:"factory",name:"\ud83d\udcbb \u684c\u9762\u77ff\u673a",at:0,unit:1},
  {id:"keys",name:"\u2328\ufe0f \u952e\u76d8\u53d1\u7535",at:0,unit:1,event:"\u624b\u52a8\u70b9\u51fb"},
  {id:"cache",name:"\ud83e\udeb6 \u8865\u5168\u7f13\u5b58",at:1,unit:5,event:"AI \u8865\u5168"},
  {id:"server",name:"\ud83d\uddc4\ufe0f \u673a\u623f\u6258\u7ba1",at:1,unit:4},
  {id:"pool",name:"\ud83e\udd1d \u7b97\u529b\u5171\u4eab",at:3,unit:1},
  {id:"farm",name:"\ud83c\udfed \u7b97\u529b\u519c\u573a",at:2,unit:16},
  {id:"recycle",name:"\u267b\ufe0f \u7f16\u8bd1\u56de\u6536",at:6,unit:800,event:"\u5e76\u884c\u7f16\u8bd1"},
  {id:"solar",name:"\u2600\ufe0f \u592a\u9633\u80fd\u9635\u5217",at:7,unit:64},
  {id:"orbit",name:"\ud83e\ude90 \u8f68\u9053\u8ba1\u7b97\u7ad9",at:11,unit:256}
];
function migrateSources(data){
  // Positive radix-four digits preserve every former passive rate exactly.
  let remaining=data.factory?2**(data.factory-1):0;
  for(const key of ["factory","server","farm","solar","orbit"]){
    data[key]=remaining?1+(remaining-1)%4:0;
    remaining=(remaining-data[key])/4;
  }
  data.version=3;
}
// A larger installed fleet produces longer prompts and more reusable completions.
const promptScale=()=>1+Math.floor(crewStats(Infinity,-1,0,10).people/20);
const sourceRate=(s,people)=>s.id==="pool"?Math.floor((people??crewStats().people)/4):
  s.id==="keys"||s.id==="cache"?s.unit*promptScale():s.unit;
const supplyCurve={factory:[0,1,4,12,40],server:[0,6,16,32,60],farm:[0,20,48,96,160]};
const supplyAt=(s,lv,people)=>supplyCurve[s.id]?.[lv]??sourceRate(s,people)*lv;
const rawProduction=people=>sources.reduce((sum,s)=>sum+(s.event||!g[s.id]?0:supplyAt(s,g[s.id],people)),0);
const inventoryBoost=base=>Math.min(100,Math.floor(base/2));
const productionFrom=base=>base+Math.ceil(base*g.quant/4)+(specialized(4)?inventoryBoost(base):0);
const production=people=>productionFrom(rawProduction(people));
const afterSourceUpgrade=(s,base=rawProduction())=>productionFrom(base-supplyAt(s,g[s.id])+supplyAt(s,g[s.id]+1));
// Reserve space for the whole installed fleet. Standby must not erase stock.
const capacity=()=>{
  const installed=crewStats(Infinity,-1,0,10).people;
  const base=rawProduction(installed);
  return Math.max(120*(base+Math.ceil(base*g.quant/4)+(g.inventory?inventoryBoost(base):0)),(120*g.keys+300*g.cache)*(1+Math.floor(installed/20))+1600*g.recycle+(g.extract?450:0));
};
// Calibrated to the income when each blueprint first appears.
const sourceBudget={
  factory:[60,120,360,900],keys:[35,140,540,1800],
  cache:[900,4200,12600,36000],server:[1800,7200,27000,81000],
  farm:[27000,108000,405000,1350000],pool:[360000,1440000,5400000,18000000],
  recycle:[540e6,1980e6,8280e6,27000e6],solar:[7200e6,28800e6,72000e6,396000e6],
  orbit:[90e12,54e13,36e14,72e14]
};
const sourcePrice=s=>sourceBudget[s.id][g[s.id]]??Infinity;
const availableSource=s=>g.agent&&(stage()>=s.at||g[s.id]>0);
function sourceGate(s){
  const lv=g[s.id];
  if(s.id==="pool"&&lv<4&&!sourceRate(s))return "在岗助手合计 4 级";
  if(!lv||lv>=4)return "";
  if(s.id==="orbit"){
    const world=2+lv;
    return g.world<world?"星际 "+world:"";
  }
  const rank=s.at?[1,4,8,minRank(s.at)][lv]:[1,1,4,7][lv];
  return countAt(s.at)<rank?toolNames[s.at]+" Lv."+rank:"";
}
const canBuySource=s=>availableSource(s)&&g[s.id]<4&&!sourceGate(s)&&g.cash>=sourcePrice(s);
function buySource(s){
  if(!canBuySource(s))return false;
  if(!production()&&!g.free&&!g.tokens)next=performance.now()+1000;
  g.cash-=BigInt(sourcePrice(s));
  g[s.id]++;
  return true;
}
function earnTokens(amount){
  if(!amount)return 0;
  if(!production()&&!g.free&&!g.tokens)next=performance.now()+1000;
  const gain=Math.min(amount,capacity()-g.free);
  collectOverflow(amount-gain);
  g.free+=gain;
  return gain;
}
const sourceNotes={
  factory:"本地推理 · 每次并行编译额外推进 0.25 秒（三级）或 0.75 秒（满级）。",
  keys:"每装机 20 级多产一份。星际每分钟自动回放键盘宏，每级推进 1 秒，满级再加 1 秒。",
  cache:"每装机 20 级多产一份。星际到 20% 时读取缓存，每级推进 0.5%，满级再加 0.5%。",
  server:"云端推理 · 每级让满额云任务多跑 1 秒。",
  pool:"每 4 级在岗助手共享算力。每级让星际分布式推理多完成 10%。",
  farm:"批量推理 · 每级让单次跃迁多推进项目的 0.1%。",
  recycle:"编译产物可复用，每级让每次编译多推进 0.5 秒。托管和手动都生效。",
  solar:"每级降低 5% 云租金，星际每工作 180 秒每级额外推进 2 秒。",
  orbit:"每级扩容 35 份分布式推理，上限从 130 份升到 270 份。"
};
function renderSources(){
  const list=$("sources");
  if(!list.childElementCount){
    for(const s of sources){
      const row=document.createElement("article");
      row.innerHTML="<div><h3></h3><b></b><p></p></div><button></button>";
      const button=row.querySelector("button");
      button.id=s.id;
      button.onclick=()=>{
        tick();
        if(buySource(s))notify(s.name+" \u00b7 Lv."+g[s.id]);
        draw();
      };
      list.append(row);
    }
  }
  $("factoryLevel").textContent=sources.filter(s=>g[s.id]).length+" / "+sources.length+" \u5df2\u89e3\u9501";
  const boosted=g.quant||specialized(4),base=rawProduction(),total=productionFrom(base);
  let preview=false;
  sources.forEach((s,k)=>{
    const row=list.children[k],lv=g[s.id],rate=sourceRate(s);
    const open=availableSource(s),button=row.querySelector("button");
    const gate=open?sourceGate(s):"";
    // Both bonuses round on the whole line. Quote the change in total production.
    const showGain=boosted&&!s.event;
    const gain=showGain&&lv<4?afterSourceUpgrade(s,base)-total:0;
    const key=[lv,rate,workRate(),open,preview,gate,showGain,gain,g.cash>=sourcePrice(s)].join("/");
    if(row._key===key){if(!open)preview=true;return;}
    row._key=key;
    row.hidden=!open&&preview;
    if(!open)preview=true;
    row.querySelector("h3").textContent=s.name+(lv?" \u00b7 Lv."+lv:"");
    const shown=level=>fmt(supplyAt(s,level)*(s.event?1:workRate()));
    row.querySelector("b").textContent=showGain?
      "基础 "+shown(lv)+(lv<4?" · "+(lv?"升级":"解锁")+"后 +"+fmt(perSecond(gain)):"")+" Token/秒":
      (s.event?s.event+" +":"")+shown(lv)+(lv<4?" → "+shown(lv+1):"")+(s.event?" Token":" Token/秒");
    row.querySelector("p").textContent=!open?"\u9700\u8981 "+(s.at<=9?toolNames[s.at]:worlds[s.at-10][0]):
      sourceNotes[s.id]+(gate?" 下一级需 "+gate:"");
    button.disabled=!canBuySource(s);
    button.innerHTML=!open?"\u672a\u5f00\u653e":lv===4?"\u5df2\u6ee1\u7ea7":(lv?"\u5347\u7ea7":"\u89e3\u9501")+"<small>"+fmt(sourcePrice(s))+" \u5143</small>";
  });
}
