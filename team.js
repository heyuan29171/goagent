"use strict";
const worlds=[
  ["\u5168\u57ce\u914d\u9001\u7f51","\u8ba9\u5168\u57ce\u7684\u914d\u9001\u7ad9\u5171\u4eab\u4e00\u4efd\u5b9e\u65f6\u5730\u56fe\u3002","routes"],
  ["\u5168\u56fd\u94c1\u8def\u65f6\u523b\u8868","\u7ed9\u6bcf\u6b21\u6362\u4e58\u7559\u51fa\u8d76\u8f66\u65f6\u95f4\u3002","trains"],
  ["\u5168\u7403\u7ffb\u8bd1\u7f51\u7edc","\u8ba9\u4e16\u754c\u5404\u5730\u7684\u5c0f\u5c4b\u542c\u61c2\u5f7c\u6b64\u3002","languages"],
  ["\u5730\u7403\u6570\u5b57\u5206\u8eab","\u628a\u6574\u9897\u884c\u661f\u88c5\u8fdb\u4e00\u53f0\u6a21\u62df\u5668\u3002","regions"],
  ["\u6708\u7403\u6570\u636e\u4e2d\u5fc3","\u628a\u7b2c\u4e00\u4efd\u5f02\u5730\u5907\u4efd\u653e\u5230\u6708\u7403\u3002","backups"],
  ["\u706b\u661f\u81ea\u6cbb\u57ce","\u901a\u4fe1\u5ef6\u8fdf\u592a\u957f\uff0c\u8ba9\u57ce\u5e02\u81ea\u5df1\u8c03\u5ea6\u4f9b\u6c34\u3002","habitats"],
  ["\u592a\u9633\u7cfb\u7269\u6d41\u7f51","\u7ed9\u516b\u9897\u884c\u661f\u7f16\u6392\u8d27\u8fd0\u822a\u73ed\u3002","planets"],
  ["\u6234\u68ee\u4e91","\u8c03\u5ea6\u73af\u7ed5\u592a\u9633\u7684\u8ba1\u7b97\u8282\u70b9\u3002","nodes"],
  ["\u94f6\u6cb3\u7cfb\u64cd\u4f5c\u7cfb\u7edf","\u7ed9\u4e0d\u540c\u6052\u661f\u7684\u65f6\u949f\u5bf9\u65f6\u3002","stars"],
  ["\u661f\u7cfb\u56e2\u8c03\u5ea6\u5668","\u628a\u8de8\u661f\u7cfb\u4efb\u52a1\u5206\u7ed9\u7a7a\u95f2\u7684\u8ba1\u7b97\u4e2d\u5fc3\u3002","galaxies"],
  ["\u5b87\u5b99\u6a21\u62df\u5668","\u5728\u865a\u62df\u5b87\u5b99\u91cc\u6d4b\u8bd5\u6700\u540e\u4e00\u6b21\u66f4\u65b0\u3002","universes"],
  ["\u5f81\u670d\u5b87\u5b99","\u628a\u6700\u540e\u4e00\u884c\u4ee3\u7801\u540c\u6b65\u5230\u6240\u6709\u661f\u7cfb\u3002","clusters"]
];
const stage=()=>g.tier+g.world;
const worldGoals=[120000,920000,3100000,5700000,8800000,12300000,
  16200000,20100000,23900000,27400000,31200000,35700000];
const finished=()=>g.world===worlds.length&&g.victory;
const scale=()=>Math.round(1.5**g.world*2**g.tech);
const output=i=>Math.round(net[i]*1.5**g.world)*2**g.tech;
const countAt=i=>(g["team"+i]||0)+(i===g.tier?1:0);
const hirePrice=i=>Math.ceil(net[i]*(120-10*i)*1.75**(g["team"+i]||0));
function order(i,limit){
  let cost=0,n=0;
  while(n<limit&&countAt(i)+n<40){
    const price=Math.ceil(net[i]*(120-10*i)*1.75**((g["team"+i]||0)+n));
    if(cost+price>g.cash)break;
    cost+=price;
    n++;
  }
  return {cost,n};
}
function hire(i,limit){
  const {cost,n}=order(i,limit);
  g.cash-=cost;
  g["team"+i]+=n;
  bankCash();
}
const production=()=>g.factory?2**(g.factory-1):0;
const capacity=()=>production()*120;
const generatorPrice=()=>120*5**g.factory;
const trainingPrice=()=>60*2**g.tech;
function fmt(n){
  if(Math.abs(n)<1000000)return n.toLocaleString("zh-CN");
  const [unit,label]=Math.abs(n)>=1e12?[1e12,"\u4e07\u4ebf"]:Math.abs(n)>=1e8?[1e8,"\u4ebf"]:[1e4,"\u4e07"];
  return +(n/unit).toFixed(2)+label;
}
// Keep operating cash exact even after a long absence. Each reserve unit
// represents a quadrillion yuan. Individual purchases cost less than one unit.
function bankCash(){
  const unit=1e15;
  if(g.cash>=4*unit){
    const move=Math.floor(g.cash/unit)-1;
    g.bank+=move;
    g.cash-=move*unit;
  }
  if(g.bank&&g.cash<unit){g.cash+=unit;g.bank--;}
}
const wallet=()=>fmt(g.cash+g.bank*1e15);
function crewStats(limit=Infinity){
  let people=0,pay=0,work=0;
  for(let i=g.tier;i>=0&&people<limit;i--){
    const n=Math.min(countAt(i),limit-people);
    people+=n;
    pay+=n*output(i);
    work+=n*(i+1);
  }
  return {people,work:Math.floor(work*(5+g.tech)/5),
    pay:pay+(g.idle?Math.floor(pay/4):0)+people};
}
function buyPacks(n){
  const k=Math.min(n,Math.floor(g.cash/10));
  g.tokens+=10*k;
  g.cash-=10*k;
}
function stockTeam(people){
  const shortage=people-g.free-g.tokens;
  if(g.enabled&&shortage>0)buyPacks(Math.ceil(shortage/10));
}
function workTick(time,full){
  g.free=Math.min(capacity(),g.free+production());
  stockTeam(full.people);
  const run=g.free+g.tokens>=full.people?full:crewStats(g.free+g.tokens);
  if(!run.people)return 0;
  const local=Math.min(g.free,run.people);
  const paid=run.people-local;
  g.free-=local;
  g.tokens-=paid;
  g.cash+=run.pay;
  if(time>performance.now()-5000)recent.push({time,amount:run.pay-paid});
  if(g.tier>=6&&!ready())g.charge=Math.min(25,g.charge+1);
  advance(run.work);
  g.worked+=run.work;
  bankCash();
  // Keep enough paid stock for the next tick, allowing for local production.
  stockTeam(full.people-production());
  return run.pay;
}
function showTeam(){
  $("warp").hidden=!g.world||g.tech<10||ready();
  $("warp").disabled=g.free<60000||g.warps>=5;
  $("warp").textContent=g.warps>=5?"\u672c\u5173\u8dc3\u8fc1\u5df2\u7528\u5b8c":"\u8dc3\u8fc1 +2% \u00b7 \u81ea\u4ea7 "+fmt(Math.min(60000,g.free))+"/60,000 \u00b7 \u5269 "+(5-g.warps)+" \u6b21";
  const full=crewStats();
  const available=g.tokens+g.free+production();
  $("crew").hidden=!g.auto;
  if(!g.auto)return;
  const remaining=target(g.tier)-g.done;
  const eta=Math.ceil(remaining/full.work);
  $("eta").textContent=remaining>0?"\u6ee1\u5458\u7ea6 "+(eta>=60?Math.floor(eta/60)+" \u5206 ":"")+eta%60+" \u79d2\u5b8c\u6210":"";
  if(g.world){
    $("collection").innerHTML=worlds.map(([name],k)=>'<span title="'+name+'" class="'+(k<g.world-1||finished()?"owned":k===g.world-1?"soon":"")+'">'+(k<g.world-1||finished()?"\u2605":k+1)+'</span>').join("");
  }
  $("crew").textContent="\u62db\u52df Agent \u00b7 "+full.people+" \u4eba\u3000|\u3000Token \u5de5\u5382 Lv."+g.factory;
  $("speed").textContent=fmt(crewStats(available).pay);
  $("stock").textContent=fmt(g.tokens+g.free)+" Token";
  $("runtime").textContent="\u7528 "+full.people+"/\u79d2 \u00b7 \u4ea7 "+production()+"/\u79d2"+(available<full.people?" \u00b7 \u7f3a\u8d27":"");
  $("deskText").textContent="Token "+fmt(g.tokens+g.free);
  $("helper").classList.toggle("working",available>0);
  $("agentHint").textContent=full.people+" \u4eba \u00b7 \u6ee1\u5458\u6bcf\u79d2 "+fmt(full.work)+" \u683c";
  if(available>0&&g.tier)$("bubble").textContent=projects[g.tier][1]+" \u00d7"+full.people;
  if(!$("staff").open)return;
  $("teamInfo").textContent="\u4f59\u989d "+wallet()+" \u5143 \u00b7 "+full.people+" \u4eba \u00b7 \u6ee1\u5458 "+fmt(full.work)+" \u683c/\u79d2";
  $("factoryInfo").textContent="\u81ea\u4ea7 "+g.free+"/"+capacity()+" \u00b7 \u4ed8\u8d39 "+fmt(g.tokens)+" \u00b7 \u6bcf\u79d2\u4ea7 "+production()+" / \u7528 "+full.people;
  const f=$("factory"),r=$("train");
  f.disabled=g.factory>=11||g.cash<generatorPrice();
  f.textContent=g.factory>=11?"\u5de5\u5382\u5df2\u6ee1\u7ea7":"\u4ea7\u91cf\u5347\u81f3 "+2**g.factory+"/\u79d2 \u00b7 "+fmt(generatorPrice())+" \u5143";
  r.disabled=g.tech>=10||g.free<trainingPrice();
  r.textContent=g.tech>=10?"\u7814\u53d1\u5df2\u6ee1\u7ea7":"\u7814\u53d1 \u00b7 "+fmt(trainingPrice())+" \u81ea\u4ea7";
  $("researchInfo").textContent="\u7814\u53d1 Lv."+g.tech+" \u00b7 \u6d88\u8017\u5bcc\u4f59\u7684\u81ea\u4ea7 Token\uff0c\u6bcf\u7ea7\u57fa\u7840\u51c0\u6536\u5165\u7ffb\u500d\uff0c\u901f\u5ea6\u589e\u52a0\u521d\u59cb\u503c\u7684 20%\u3002";
  const best=Array.from({length:g.tier+1},(_,k)=>k).filter(k=>countAt(k)<40)
    .sort((a,b)=>hirePrice(a)/(a+1)-hirePrice(b)/(b+1))[0];
  $("suggest").textContent=best===undefined?"\u5168\u5458\u5230\u9f50":"\u6309\u6bcf\u683c\u901f\u5ea6\u7684\u5355\u4ef7\uff0c\u4e0b\u4e00\u4f4d\u63a8\u8350 "+projects[best][1]+"\u3002";
  if($("roster").childElementCount!==g.tier+1){
    $("roster").replaceChildren();
    for(let i=g.tier;i>=0;i--){
      const row=document.createElement("article");
      row.innerHTML="<div><h3></h3><p></p></div><button></button>";
      row.querySelector("button").onclick=()=>{
        tick();
        const price=hirePrice(i);
        if(i>g.tier||g.cash<price||countAt(i)>=40)return;
        hire(i,$("bulk").checked?10:1);
        draw();
      };
      $("roster").append(row);
    }
  }
  [...$("roster").children].forEach((row,k)=>{
    const i=g.tier-k,n=countAt(i),b=row.querySelector("button");
    row.querySelector("h3").textContent=projects[i][0]+" "+projects[i][1]+" \u00d7"+n;
    row.querySelector("p").textContent="\u5355\u4eba\u57fa\u7840 "+(i+1)+" \u683c/\u79d2 \u00b7 \u51c0\u8d5a "+fmt(output(i))+" \u5143/\u79d2";
    b.textContent=n>=40?"\u6ee1\u5458":"\u62db\u52df "+fmt(hirePrice(i));
    b.disabled=n>=40||g.cash<hirePrice(i);
    if(!b.disabled&&$("bulk").checked){
      const pack=order(i,10);
      b.textContent="+"+pack.n+" / "+fmt(pack.cost);
    }
  });
}
function bindTeam(){
  $("warp").onclick=()=>{
    tick();
    if(!g.world||g.tech<10||ready()||g.free<60000||g.warps>=5)return;
    g.free-=60000;
    g.warps++;
    advance(Math.ceil(target(g.tier)/50));
    draw();
  };
  $("bulk").onchange=showTeam;
  $("crew").onclick=()=>{$("staff").showModal();showTeam()};
  $("back").onclick=()=>$("staff").close();
  $("factory").onclick=()=>{
    tick();
    if(g.factory>=11||g.cash<generatorPrice())return;
    g.cash-=generatorPrice();
    g.factory++;
    draw();
  };
  $("train").onclick=()=>{
    tick();
    if(g.tech>=10||g.free<trainingPrice())return;
    g.free-=trainingPrice();
    g.tech++;
    draw();
  };
}
