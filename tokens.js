"use strict";
// Each source has its own save key, availability, cost curve and yield.
const sources=[
  {id:"factory",name:"\ud83d\udcbb \u684c\u9762\u77ff\u673a",at:0,base:60,unit:1},
  {id:"keys",name:"\u2328\ufe0f \u952e\u76d8\u53d1\u7535",at:0,base:35,unit:1,event:"\u624b\u52a8\u70b9\u51fb"},
  {id:"cache",name:"\ud83e\udeb6 \u8865\u5168\u7f13\u5b58",at:1,base:140,unit:5,event:"AI \u8865\u5168"},
  {id:"server",name:"\ud83d\uddc4\ufe0f \u673a\u623f\u6258\u7ba1",at:1,base:300,unit:4},
  {id:"pool",name:"\ud83e\udd1d \u7b97\u529b\u5171\u4eab",at:3,base:1800,unit:1},
  {id:"farm",name:"\ud83c\udfed \u7b97\u529b\u519c\u573a",at:2,base:1500,unit:16},
  {id:"recycle",name:"\u267b\ufe0f \u7f16\u8bd1\u56de\u6536",at:6,base:24000,unit:800,event:"\u5e76\u884c\u7f16\u8bd1"},
  {id:"solar",name:"\u2600\ufe0f \u592a\u9633\u80fd\u9635\u5217",at:7,base:150000,unit:64},
  {id:"orbit",name:"\ud83e\ude90 \u8f68\u9053\u8ba1\u7b97\u7ad9",at:11,base:1500000,unit:256}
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
const sourceRate=s=>s.id==="pool"?Math.floor(crewStats().people/4):s.unit;
const supplyCurve={factory:[0,1,4,12,40],server:[0,6,16,32,60],farm:[0,20,48,96,160]};
const supplyAt=(s,lv)=>supplyCurve[s.id]?.[lv]??sourceRate(s)*lv;
const production=()=>sources.reduce((sum,s)=>sum+(s.event||!g[s.id]?0:supplyAt(s,g[s.id])),0);
const capacity=()=>Math.max(120*production(),120*g.keys+300*g.cache+1600*g.recycle);
const sourcePrice=s=>Math.ceil(s.base*(supplyCurve[s.id]?2:4)**g[s.id]);
const availableSource=s=>g.agent&&(stage()>=s.at||g[s.id]>0);
function buySource(s){
  if(!availableSource(s)||g[s.id]>=4||g.cash<sourcePrice(s))return false;
  if(!production()&&!g.free&&!g.tokens)next=performance.now()+1000;
  g.cash-=BigInt(sourcePrice(s));
  g[s.id]++;
  return true;
}
function earnTokens(amount){
  if(!amount)return 0;
  if(!production()&&!g.free&&!g.tokens)next=performance.now()+1000;
  const gain=Math.min(amount,capacity()-g.free);
  g.free+=gain;
  return gain;
}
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
    row.hidden=!open&&preview;
    if(!open)preview=true;
    row.querySelector("h3").textContent=s.name+(lv?" \u00b7 Lv."+lv:"");
    row.querySelector("b").textContent=(s.event?s.event+" +":"")+fmt(supplyAt(s,lv))+(lv<4?" \u2192 "+fmt(supplyAt(s,lv+1)):"")+(s.event?" Token":" Token/\u79d2");
    row.querySelector("p").textContent=!open?"\u9700\u8981 "+(s.at<=9?projects[s.at][1]+" Agent":worlds[s.at-10][0]):
      s.id==="pool"?"\u6bcf 4 \u7ea7 Agent \u63d0\u4f9b\u4e00\u4efd\u7b97\u529b":s.event?"\u64cd\u4f5c\u65f6\u89e6\u53d1\uff0c\u79bb\u7ebf\u4e0d\u8ba1":"\u6301\u7eed\u751f\u4ea7\uff0c\u79bb\u7ebf\u534a\u901f";
    button.disabled=!open||lv===4||g.cash<sourcePrice(s);
    button.innerHTML=!open?"\u672a\u5f00\u653e":lv===4?"\u5df2\u6ee1\u7ea7":(lv?"\u5347\u7ea7":"\u89e3\u9501")+"<small>"+fmt(sourcePrice(s))+" \u5143</small>";
  });
}
