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
const sourceRate=s=>s.id==="pool"?Math.floor(crewStats().people/4):
  s.id==="keys"||s.id==="cache"?s.unit*promptScale():s.unit;
const supplyCurve={factory:[0,1,4,12,40],server:[0,6,16,32,60],farm:[0,20,48,96,160]};
const supplyAt=(s,lv)=>supplyCurve[s.id]?.[lv]??sourceRate(s)*lv;
const rawProduction=()=>sources.reduce((sum,s)=>sum+(s.event||!g[s.id]?0:supplyAt(s,g[s.id])),0);
const inventoryBoost=base=>Math.min(100,Math.floor(base/2));
const production=()=>{
  const base=rawProduction();
  return base+Math.ceil(base*g.quant/4)+(specialized(4)?inventoryBoost(base):0);
};
// Reserve space for the whole installed fleet. Standby must not erase stock.
const capacity=()=>{
  const installed=crewStats(Infinity,-1,0,10).people;
  const extra=g.pool*(Math.floor(installed/4)-Math.floor(crewStats().people/4));
  const base=rawProduction()+extra;
  return Math.max(120*(base+Math.ceil(base*g.quant/4)+(g.inventory?inventoryBoost(base):0)),(120*g.keys+300*g.cache)*(1+Math.floor(installed/20))+1600*g.recycle+(g.extract?450:0));
};
// Calibrated to the income when each blueprint first appears.
const sourceBudget={
  factory:[60,120,360,1600],keys:[35,140,540,1800],
  cache:[900,4200,12600,36000],server:[1800,7200,27000,81000],
  farm:[27000,108000,405000,1350000],pool:[360000,1440000,5400000,18000000],
  recycle:[540e6,2160e6,8100e6,27000e6],solar:[7200e6,28800e6,108000e6,360000e6],
  orbit:[90e12,54e13,36e14,72e14]
};
const sourcePrice=s=>sourceBudget[s.id][g[s.id]]??Infinity;
const availableSource=s=>g.agent&&(stage()>=s.at||g[s.id]>0);
function sourceGate(s){
  const lv=g[s.id];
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
  factory:"\u672c\u5730\u63a8\u7406 \u00b7 \u663e\u5361\u5f00\u5de5\uff0c\u6696\u6c14\u4e0b\u5c97\u3002",
  keys:"每装机 20 级多产一倍基础量。\u63d0\u793a\u8bcd\u5956\u52b1 \u00b7 \u52a8\u624b\u624d\u6709\uff0c\u79bb\u7ebf\u4e0d\u8ba1\u3002",
  cache:"每装机 20 级多产一倍基础量。\u63d0\u793a\u8bcd\u7f13\u5b58 \u00b7 \u8865\u5168\u65f6\u56de\u6536\uff0c\u79bb\u7ebf\u4e0d\u8ba1\u3002",
  server:"\u4e91\u7aef\u63a8\u7406 \u00b7 \u79df\u6765\u7684\u7b97\u529b\u4e5f\u80fd\u503c\u591c\u73ed\u3002",
  pool:"\u7b97\u529b\u6c60 \u00b7 \u6bcf 4 \u7ea7 Agent \u8d21\u732e\u4e00\u4efd\u7b97\u529b\u3002",
  farm:"\u6279\u91cf\u63a8\u7406 \u00b7 \u4e00\u6279\u8bf7\u6c42\u4e00\u8d77\u8dd1\u3002",
  recycle:"手动和托管编译都能回收。星际满仓后，结构化提取可将溢出量留给下一关。",
  solar:"\u5149\u4f0f\u7b97\u529b \u00b7 \u628a\u9633\u5149\u53d8\u6210\u63a8\u7406\u9884\u7b97\u3002",
  orbit:"\u5206\u5e03\u5f0f\u63a8\u7406 \u00b7 \u8fd9\u6b21\u771f\u4e0a\u5929\u4e86\u3002"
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
  let preview=false;
  sources.forEach((s,k)=>{
    const row=list.children[k],lv=g[s.id],rate=sourceRate(s);
    const open=availableSource(s),button=row.querySelector("button");
    const gate=open?sourceGate(s):"";
    const key=[lv,rate,open,preview,gate,g.cash>=sourcePrice(s)].join("/");
    if(row._key===key){if(!open)preview=true;return;}
    row._key=key;
    row.hidden=!open&&preview;
    if(!open)preview=true;
    row.querySelector("h3").textContent=s.name+(lv?" \u00b7 Lv."+lv:"");
    row.querySelector("b").textContent=(s.event?s.event+" +":"")+fmt(supplyAt(s,lv))+(lv<4?" \u2192 "+fmt(supplyAt(s,lv+1)):"")+(s.event?" Token":" Token/\u79d2");
    row.querySelector("p").textContent=!open?"\u9700\u8981 "+(s.at<=9?toolNames[s.at]:worlds[s.at-10][0]):
      (gate?"\u4e0b\u4e00\u7ea7\u9700 "+gate:sourceNotes[s.id]);
    button.disabled=!canBuySource(s);
    button.innerHTML=!open?"\u672a\u5f00\u653e":lv===4?"\u5df2\u6ee1\u7ea7":(lv?"\u5347\u7ea7":"\u89e3\u9501")+"<small>"+fmt(sourcePrice(s))+" \u5143</small>";
  });
}
