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
const worldGoals=[125000,970000,3250000,6000000,9240000,12900000,
  17000000,21100000,25100000,28800000,32800000,37500000];
const finished=()=>g.world===worlds.length&&g.victory;
const scale=()=>Math.round(1.5**g.world*2**g.tech);
const output=i=>BigInt(Math.round(9*1.5**g.world)*(g.world?2**g.tech:1))*BigInt(power(i))*(i===0&&g.orders?4n:1n);
const countAt=i=>g["rank"+i];
function upgradeCost(i,rank=countAt(i)){
  // Price in seconds of this model's base output. Never chase the wallet.
  const growth=i?(16+6*i)*rank**1.42:0;
  const base=BigInt(Math.ceil(Math.max(growth,(15-i)*1.55**(rank-1))))*BigInt(net[i]);
  return rank>=4&&specialized(3)?(base*60n+99n)/100n:base;
}
function quote(i,limit=1){
  let cost=0n,n=0;
  const rank=countAt(i);
  if(i>g.tier||!rank)return {cost,n};
  while(n<limit&&rank+n<40){
    const price=upgradeCost(i,rank+n);
    if(n&&cost+price>g.cash)break;
    cost+=price;
    n++;
  }
  return {cost,n};
}
function upgrade(i,limit){
  const {cost,n}=quote(i,limit);
  if(!participating(i)||!n||cost>g.cash)return false;
  g.cash-=BigInt(cost);
  g["rank"+i]+=n;
  if(i===9&&g.mergeQueue)advance(0);
  return true;
}
const trainingPrice=()=>(specialized(7)?30:60)*2**g.tech;
// Town starts with one local fine-tune. Launch carries it into the same 10-level ladder.
const trainingLimit=()=>!g.agent?0:Math.max(1,Math.min(10,2*g.world));
const nextTrainingWorld=()=>Math.floor(g.tech/2)+1;
const canTune=()=>g.tech<trainingLimit()&&g.free>=trainingPrice();
function tune(){
  if(!canTune())return false;
  g.free-=trainingPrice();
  g.tech++;
  return true;
}
// One Chinese unit per four digits. Round only for display.
const units=["","\u4e07","\u4ebf","\u4e07\u4ebf","\u4eac","\u5793","\u79ed","\u7a70","\u6c9f","\u6da7","\u6b63","\u8f7d"];
function fmt(value){
  const n=Number(value);
  if(!Number.isFinite(n))throw new RangeError("Invalid display value");
  let amount=Math.abs(n),index=0;
  while(amount>=10000&&index<units.length-1){amount/=10000;index++;}
  if(amount>=9999.995&&index<units.length-1){amount=1;index++;}
  return (n<0?"-":"")+Number(amount.toFixed(2))+units[index];
}
const wallet=()=>fmt(g.cash);
// One active level needs one Token per second. Rounding per model keeps
// the DPS shown on each upgrade card additive and independent of other ranks.
const dps=(i,rank=countAt(i))=>Math.floor(rank*power(i)*(5+g.tech)*(100+modelDpsPercent())/500);
function crewStats(limit=Infinity,preview=-1,extra=0,width=slots()){
  let people=0,pay=0n,work=0,support=0;
  for(let i=g.tier;g.agent&&i>=0&&i>g.tier-width&&people<limit;i--){
    const n=Math.min(countAt(i)+(i===preview?extra:0),limit-people);
    people+=n;
    if(i<g.tier)support+=Math.max(0,n-10);
    pay+=BigInt(n)*output(i);
    if(i===0&&g.orders)pay+=commission(n);
    work+=dps(i,n);
  }
  // Support is paid at the lead's town rate. Do not compound it with space multipliers.
  const bonus=BigInt(Math.min(120,support))*BigInt(9*power(g.tier))/24n;
  pay+=bonus;
  // Before launch the first tune runs locally. Once deployed, output() applies the full multiplier.
  if(!g.world&&g.tech)pay+=(pay*8n+99n)/100n;
  if(g.distill)pay+=pay*BigInt(g.distill)/4n;
  return {people,work,support,bonus,
    pay:pay+(g.idle?pay*BigInt(routePercent())/100n:0n)};
}
// At ten work ticks per second a nearly empty warehouse may run out mid-second.
// Project only base work. Bonuses from events are accounted for when they fire.
function projectedDps(full,prod,preview=-1,extra=0){
  const ticks=workRate(),gap=full.people-prod;
  if(gap<=0)return full.work*ticks;
  let bought=g.tokens,free=g.free;
  const cap=capacity();
  if(bought+Math.min(free,cap-prod)>=gap*ticks)return full.work*ticks;
  let work=0;
  for(let t=0;t<ticks;t++){
    free=Math.min(cap,free+prod);
    const stock=free+bought;
    if(stock<full.people){
      work+=crewStats(stock,preview,extra).work;
      return work+(ticks-t-1)*crewStats(prod,preview,extra).work;
    }
    work+=full.work;
    const used=Math.min(bought,full.people);
    bought-=used;
    free-=full.people-used;
  }
  return work;
}
function delegatedSeconds(){
  let delegates=0;
  if(specialized(8)){
    for(let i=0;i<8;i++)if(participating(i)&&countAt(i)>=10)delegates++;
  }
  return Math.min(6,delegates)+(senior(8)?1:0);
}
// A fixed tariff per world and research level, independent of savings.
function cloudQuote(run){
  const unit=output(9),base=unit*BigInt(4800-240*g.solar);
  const price=base+unit*BigInt(100*cloudBurst());
  // A one-minute cloud job must not drain the savings for a newly available role.
  let reserve=60n*run.pay;
  for(const p of spaceRoles){
    if(!g[p.key]&&p.cost>reserve&&!prerequisite(p))reserve=p.cost;
  }
  const budget=g.cash-reserve;
  const cost=budget<0n?0n:budget>price?price:budget;
  const clients=specialized(0)?g.clients:0;
  const seconds=14+clients+delegatedSeconds()+g.quant+2*g.relay+g.server+(senior(0)?1:0);
  // Spare funds buy a second pool only after the original quote has been paid.
  const work=cost<=base?BigInt(run.work*seconds)*cost/base:
    BigInt(run.work*seconds)+BigInt(run.work)*(cost-base)/(unit*100n);
  return {price,cost,reserve,work:Number(work),seconds:seconds+cloudBurst()};
}
function collectOverflow(amount){
  if(g.world&&amount>0&&contextLimit())g.contextTokens=Math.min(contextLimit(),g.contextTokens+amount);
}
// Batch jobs only use earned tokens beyond a minute of full operation.
const tokenReserve=people=>Math.max(60*people,researchReserve());
function batchQuote(people){
  if(g.world){
    // One shard per active veteran level over ten. Never spend the warp or ticket reserve.
    let slots=0;
    for(let i=0;i<g.tier;i++)if(participating(i))slots+=Math.max(0,countAt(i)-10);
    slots=Math.min(slots,130+35*g.orbit);
    const spare=Math.max(0,g.free-80000-60*people);
    const jobs=Math.min(slots,Math.floor(spare/240));
    // Shared workers fuse shards from the same context.
    return {seconds:jobs*(100+15*g.mesh)*(10+g.pool)*(100+shardPercent())/3600000,cost:jobs*240,slots};
  }
  const unit=8*people;
  const reserve=tokenReserve(people);
  const paid=people?Math.max(0,Math.min(localLimit(),Math.floor((g.free-reserve)/unit))):0;
  return {seconds:paid+(specialized(4)?Math.floor(paid/3):0),cost:paid*unit};
}
function runBatch(run,full){
  const {seconds,cost}=batchQuote(full.people);
  if(!seconds)return;
  g.free-=cost;
  advance(Math.floor(seconds*run.work));
}
function campaignTick(run){
  g.cycle=(g.cycle+1)%180;
  if(g.cycle%60)return;
  if(!g.cycle&&g.idle)reasoningStep(10);
  if(!g.world||ready())return;
  if(veteran(0))advance(run.work*bands(0));
  if(!g.cycle&&veteran(5)&&g.treeRuns<2&&!ready()){
    g.treeRuns++;
    advance(target(9)/400*bands(5));
  }
  // Replay recorded keyboard macros even when the player steps away.
  if(g.keys)advance(run.work*(g.keys+(g.keys===4?1:0)));
  if(!g.cycle&&g.solar&&!ready())advance(run.work*g.solar*2);
  if(g.cloud&&!ready()){
    const {cost,work}=cloudQuote(run);
    if(work){g.cash-=cost;advance(work);}
  }
}
// Manual packs are prepaid. Count their cost only as the Agent uses them.
// Platform editions can exempt any free trial portion of this same stock.
function spendTokens(count){
  const used=Math.min(g.tokens,count);
  g.tokens-=used;
  g.free-=count-used;
  return used;
}
function workTick(time,full){
  const stock=g.free+production(),cap=capacity();
  collectOverflow(stock-cap);
  g.free=Math.min(cap,stock);
  const run=g.free+g.tokens>=full.people?full:crewStats(g.free+g.tokens);
  if(!run.people)return 0n;
  const paid=spendTokens(run.people);
  g.cash+=run.pay;
  if(time>performance.now()-5000)recent.push({time,amount:run.pay-BigInt(paid)});
  if(g.tier>=6&&!ready()&&g.charge<compileLimit())g.charge++;
  workProgress(run.work);
  g.worked+=run.people;
  if(g.training)study(1);
  if(!ready()){
    if(g.tier)campaignTick(run);
    if(g.tier&&g.cycle%60===0&&!ready())runBatch(run,full);
  }
  if(!ready()&&g.idle){
    const size=autoBatchSize();
    if(size&&g.charge>=25*size)return run.pay+compileBatch(run,size,time);
    if(canAutoWarp(full))useWarp();
  }
  return run.pay;
}
function canAutoWarp(full){
  return autoWarp()&&g.world&&g.tech===10&&g.warps<warpLimit()&&g.free>=60000+tokenReserve(full.people);
}
const warpPermille=()=>(specialized(4)?10:5)+g.farm+(senior(4)?2:0);
function useWarp(){
  if(!g.world||g.tech<10||ready()||g.free<60000||g.warps>=warpLimit())return;
  g.free-=60000;
  g.warps++;
  advance(Math.ceil(target(g.tier)/1000*warpPermille()));
}
let currentTab="agents";
function updateBadges(){
  // Hidden tabs do not render their rows. Use the purchase rules directly.
  const shop=["plugin","ai","agent"].some(id=>!$(id).disabled);
  const agents=g.agent&&net.some((_,i)=>participating(i)&&countAt(i)>0&&countAt(i)<40&&g.cash>=upgradeCost(i));
  const abilities=perks.some(affordable);
  const projectHint=!g.agent?"":!$("acquire").disabled?"项目可交付":ticketsReady()?"可交付工单":
    plans.some(([key])=>planAvailable(key))?"有蓝图可建设":pendingIncidents()?"可排查项目问题":"";
  const fuel=g.agent&&(canTune()||sources.some(canBuySource));
  for(const [id,on] of Object.entries({shopTab:shop,agentsTab:agents,abilitiesTab:abilities,fuelTab:fuel,
      shopLink:shop,deskLink:fuel,labLink:agents,skillLink:abilities,projectLink:!!projectHint})){
    $(id).classList.toggle("available",on);
    const title=id==="projectLink"?projectHint:on?"\u6709\u53ef\u89e3\u9501\u6216\u5347\u7ea7\u7684\u9879\u76ee":"";
    if($(id).title!==title)$(id).title=title;
  }
}
const shortcuts={agents:"labLink",abilities:"skillLink",shop:"shopLink",fuel:"deskLink",project:"projectLink"};
function markSection(name){
  for(const [section,id] of Object.entries(shortcuts)){
    $(id).classList.toggle("current",section===name);
    if(section===name)$(id).setAttribute?.("aria-current","location");
    else $(id).removeAttribute?.("aria-current");
  }
}
const navigationMotion=()=>!g.reduced&&!matchMedia("(prefers-reduced-motion: reduce)").matches;
let navigationFrame=0,arrival;
function stopNavigation(){
  if(navigationFrame)cancelAnimationFrame(navigationFrame);
  navigationFrame=0;
  arrival?.cancel();
  arrival=null;
}
// Keep long trips through the roster short. Reuse the platform's safe-area padding.
function slidePage(target,done){
  const root=document.documentElement,from=window.scrollY;
  const stats=document.querySelector(".stats"),style=getComputedStyle(stats);
  const sticky=style.position==="sticky"?(parseFloat(style.top)||0)+stats.offsetHeight+10:0;
  const inset=Math.max(sticky,parseFloat(getComputedStyle(root).scrollPaddingTop)||12);
  const top=target?target.getBoundingClientRect().top:0;
  const visible=target===$("views")&&top>=0&&top<innerHeight-200;
  const end=visible?from:Math.max(0,Math.min(root.scrollHeight-innerHeight,target?from+top-inset:0));
  const distance=end-from;
  if(!navigationMotion()||Math.abs(distance)<4){
    window.scrollTo(0,end);
    done?.();
    return;
  }
  const start=performance.now(),duration=Math.min(440,210+Math.abs(distance)*0.14);
  function step(now){
    const t=Math.max(0,Math.min(1,(now-start)/duration));
    window.scrollTo(0,from+distance*t*t*(3-2*t));
    navigationFrame=t<1?requestAnimationFrame(step):0;
    if(t===1)done?.();
  }
  navigationFrame=requestAnimationFrame(step);
}
function showSection(panel,anchor=panel,from=window.scrollY){
  // A shorter tab can clamp scrollY. Ease that remaining shift with the column.
  const jump=window.scrollY-from;
  slidePage(anchor);
  if(navigationFrame||!navigationMotion())return;
  const shifted=jump<-4;
  arrival=(shifted?panel.parentElement:panel).animate?.([
    {opacity:.75,transform:"translateY("+(shifted?jump:16)+"px)"},
    {opacity:1,transform:"translateY(0)"}
  ],{duration:240,easing:"ease-out"});
}
function locateAction(target){
  const motion=navigationMotion();
  // scrollIntoView also positions the inner desktop list.
  target.scrollIntoView({behavior:motion?"smooth":"auto",block:"center"});
  if(motion)arrival=target.animate?.([{backgroundColor:"#ffea9f",offset:.45},{}],{duration:1250});
}
function showDesk(){
  stopNavigation();
  markSection("fuel");
  slidePage(matchMedia("(max-height:470px)").matches?$("scene"):null);
}
function showProject(tools=false){
  stopNavigation();
  markSection("project");
  if(!tools)return showSection($("lab"));
  $("tools").open=true;
  locateAction($("tools"));
}
function openTab(tab,focusId){
  stopNavigation();
  const mobile=matchMedia("(max-width:850px)").matches;
  const previous=$(currentTab),nextTab=g.agent?tab:"shop";
  function enter(){
    const from=typeof window!=="undefined"?window.scrollY:0;
    currentTab=nextTab;
    if(currentTab==="abilities")$("perks")._stage=null;
    markSection(currentTab);
    draw();
    if(typeof window==="undefined")return;
    if(currentTab==="abilities"&&!focusId)$("perks").scrollTop=0;
    const focus=focusId&&$(focusId);
    if(focus)return locateAction(focus.closest("article")||focus);
    const panel=$(currentTab);
    showSection(panel,mobile||!g.agent?panel:$("views"),from);
  }
  // A short page would otherwise collapse the scroll range before the trip begins.
  if(mobile&&!focusId&&currentTab!==nextTab&&navigationMotion()&&previous.getBoundingClientRect().top<0)
    slidePage(previous,enter);
  else enter();
}
const agentSkills=[
  "\u4efb\u52a1\u961f\u5217 \u00b7 \u4f60\u4e0b\u73ed\uff0c\u5b83\u63a5\u7740\u8dd1\u3002",
  "\u7ed3\u6784\u5316\u63d0\u53d6 \u00b7 \u300a\u8fd4\u56de\u9876\u90e8\u300b\u4e0d\u7b97\u4e66\u540d\u3002",
  "\u4e0a\u4e0b\u6587\u7a97\u53e3 \u00b7 \u7ffb\u65e5\u5fd7\uff0c\u627e\u4e22\u5355\u3002",
  "\u81ea\u52a8\u8bc4\u6d4b \u00b7 \u4fee\u4ee3\u7801\uff0c\u522b\u6539\u7b54\u6848\u3002",
  "MCP \u5de5\u5177\u8c03\u7528 \u00b7 \u4e24\u5bb6\u5e97\u5171\u67e5\u5e93\u5b58\u3002",
  "\u63a8\u7406\u6a21\u578b \u00b7 \u5b83\u8d1f\u8d23\u60f3\uff0c\u4f60\u8d1f\u8d23\u53d1\u201c\u7ee7\u7eed\u201d\u3002",
  "\u591a\u667a\u80fd\u4f53 \u00b7 \u5e76\u884c\u5e72\u6d3b\uff0c\u4e32\u884c\u7529\u9505\u3002",
  "RAG \u68c0\u7d22 \u00b7 \u7b54\u6848\u5f97\u5e26\u539f\u6587\u51fa\u5904\u3002",
  "\u6a21\u578b\u8def\u7531 \u00b7 \u7b80\u5355\u8bf7\u6c42\u8d70\u5feb\u8f66\u9053\u3002",
  "\u4eba\u7c7b\u5ba1\u6279 \u00b7 \u5b83\u5199\u5b8c\u4e86\uff0c\u7b49\u4f60\u70b9\u53d1\u5e03\u3002"
];
function renderRanks(full){
  const roster=$("roster");
  if(roster.childElementCount!==g.tier+1){
    roster.replaceChildren();
    for(let i=g.tier;i>=0;i--){
      const row=document.createElement("article");
      if(i===0)row.id="firstRank";
      row.innerHTML='<div><h3></h3><small class="skillNote"></small><b></b><p></p><span class="shortfall"></span></div><button></button>';
      for(const role of [firstRoles[i],starRoles[i]]){
        const link=document.createElement("button");
        link.className="skillJump";
        link.onclick=()=>openTab("abilities","buy-"+role.key);
        row.querySelector("div").append(link);
      }
      row.lastElementChild.onclick=()=>{
        tick();
        if(!participating(i)){openTab("abilities");return;}
        if(upgrade(i,$("bulk").checked?10:1)){
          const need=crewStats().people-production();
          notify(need>0?"升级完成，产线还差 "+perSecond(need)+" Token/\u79d2":toolNames[i]+" \u5df2\u5347\u5230 Lv."+countAt(i));
        }
        draw();
      };
      roster.append(row);
    }
  }
  const prod=production(),base=projectedDps(full,prod);
  [...roster.children].forEach((row,k)=>{
    const i=g.tier-k,rank=countAt(i),b=row.lastElementChild;
    const {n,cost}=quote(i,$("bulk").checked?10:1);
    const [icon,name]=projects[i];
    const on=participating(i);
    const [first,star]=row.querySelectorAll(".skillJump");
    const showStar=g[firstRoles[i].key]||stage()>=starRoles[i].tier;
    setFlag(star,"hidden",!showStar);
    for(const [btn,role] of [[first,firstRoles[i]],[star,starRoles[i]]]){
      if(btn.hidden)continue;
      setText(btn,roleLabel(role));
      btn.classList.toggle("owned",g[role.key]&&on);
      btn.classList.toggle("buyable",affordable(role));
    }
    const outputAfter=n&&on&&g.pool?production(full.people+n):prod;
    const short=n&&on&&outputAfter<full.people+n;
    const projectedStock=g.tokens+g.free+outputAfter;
    const key=[rank,on,n,g.tech,cost,g.world,g.idle,g.orders,g.route,full.pay,modelDpsPercent(),workRate(),
      short?outputAfter:0,short?projectedStock:0,short?base:0,short?full.people:0].join("/");
    const disabled=on&&(!n||g.cash<cost);
    if(b.disabled!==disabled)b.disabled=disabled;
    if(row._key===key)return;
    row._key=key;
    row.classList.toggle("standby",!on);
    row.querySelector("h3").textContent=icon+" "+toolNames[i]+" · Lv."+rank;
    row.querySelector(".skillNote").textContent=(i?name+" 模型 · ":"")+agentSkills[i];
    row.querySelector("b").textContent="基础 "+fmt(perSecond(dps(i)))+(n?" → "+fmt(perSecond(dps(i,rank+n))):"")+" DPS";
    const upgraded=n&&on?crewStats(Infinity,i,n):full;
    row.querySelector("p").textContent=n?"每秒 +"+fmt(perSecond(upgraded.pay-full.pay))+" 元 · 多用 "+perSecond(n)+" Token":"每秒消耗 "+perSecond(rank)+" Token";
    if(g.world&&on&&i<g.tier)row.querySelector("p").textContent+=" · 分担 "+Math.max(0,rank-10)+(n?" → "+Math.max(0,rank+n-10):"")+" 份推理";
    const warning=row.querySelector(".shortfall");
    warning.textContent=short?"当前全队 +"+fmt(projectedDps(upgraded,outputAfter,i,n)-base)+" DPS · 满供还缺 "+perSecond(full.people+n-outputAfter)+"/秒":"";
    if(!on){
      row.querySelector("b").textContent="\u5f85\u673a \u00b7 \u7b49\u5f85\u8c03\u7528";
      row.querySelector("p").textContent="\u4fdd\u7559\u7b49\u7ea7\uff0c\u4e0d\u6d88\u8017 Token\u3002";
      warning.textContent="";
      b.disabled=false;
      b.textContent="\u53bb\u534f\u4f5c";
      return;
    }

    b.textContent=n?"\u5347 "+n+" \u7ea7":"\u5df2\u6ee1\u7ea7";
    if(n)b.innerHTML+="<small>"+fmt(cost)+" \u5143</small>";
  });
}
function showTeam(){
  const tab=g.agent?currentTab:"shop";
  $("dock").classList.toggle("playing",g.agent);
  setFlag($("views"),"hidden",!g.agent);
  for(const id of ["shop","agents","abilities","fuel"]){
    setFlag($(id),"hidden",id!==tab);
    $(id+"Tab").classList.toggle("selected",id===tab);
  }
  setText($("deskText"),g.agent?"Token":"\u5de5\u4f5c\u53f0");
  if(!g.agent){setText($("speed"),"0");setFlag($("boost"),"hidden",true);}
  setText($("stock"),fmt(g.tokens+g.free)+" Token");
  if(!g.agent)return;
  const full=crewStats(),prod=production(),stock=g.free+g.tokens;
  const active=crewStats(stock+prod);
  const assist=$("assist");
  setFlag(assist,"hidden",slots()<=1);
  if(!assist.hidden)setText(assist,"老助手超过 Lv.10 的在岗等级可协作接单。当前 "+Math.min(120,active.support)+"/120 级，基础补贴 +"+fmt(perSecond(active.bonus))+" 元/秒。"+(g.world?"另可分担星际推理。":""));
  const short=full.people-prod;
  const speed=projectedDps(full,prod);
  setText($("speed"),fmt(speed));
  const events=[];
  if(g.compiles)events.push("\u5df2\u7f16\u8bd1 "+g.compiles+" \u6b21");
  if(g.warps)events.push("\u8dc3\u8fc1 "+g.warps+"/"+warpLimit());
  if(reviewPercent()<100)events.push(reviewPercent()+"% \u9a8c\u6536");
  setFlag($("boost"),"hidden",!events.length);
  setText($("boost"),events.join(" \u00b7 "));
  setText($("runtime"),"\u4ea7 "+fmt(perSecond(prod))+"/\u79d2 \u00b7 \u9700 "+fmt(perSecond(full.people))+"/\u79d2");
  $("supply").classList.toggle("short",short>0);
  setText($("supplyLink"),short>0?"\u8865\u5145\u4ea7\u80fd":"\u7ba1\u7406\u4ea7\u7ebf");
  $("fuelTab").classList.toggle("warning",short>0);
  $("helper").classList.toggle("working",active.work>0);
  setText($("bubble"),!active.work?"\u7b49 Token":speed<perSecond(full.work)?"\u4f9b\u7ed9\u4e0d\u8db3":"\u5de5\u4f5c\u4e2d\u266a");
  setText($("capacity"),abilityStatus()+"\u3002"+(short>0?"\u5e93\u5b58\u8017\u5c3d\u540e\u4f18\u5148\u4f9b\u7ed9\u9ad8\u9636\u5de5\u5177\u3002":
    slots()<g.tier+1?"在能力页接入待机工具。":"每升一级多用 "+workRate()+" Token/秒。"));
  if(tab==="fuel")renderSources();
  setText($("balance"),short>0?"每秒缺 "+perSecond(short)+" Token · 还能满供 "+fmt(Math.floor(stock/short)/workRate())+" 秒":"每秒结余 "+fmt(perSecond(-short))+" Token");
  setText($("packNote"),workRate()>1?"补 10 工作秒的缺口，最少 10 Token。每个 1 元，优先消耗，不能用于研发。":"按缺口补 10 秒用量，最少 10 Token。每个 1 元，助手优先用，不能用于研发。");
  setText($("techLevel"),"模型微调 · Lv."+g.tech+"/10");
  const batch=$("localBatch");
  setFlag(batch,"hidden",!g.tier||ready());
  if(!batch.hidden){
    const q=batchQuote(full.people);
    const clock=elapsedSeconds(60-g.cycle%60)+" 秒后结算";
    const forecast="按当前库存花 "+fmt(q.cost)+" Token，推进 "+fmt(q.seconds)+(workRate()>1?" 工作秒。":" 秒。");
    setText(batch,g.world?
      "分布式推理 · "+clock+"。老助手分担 "+(q.cost/240)+"/"+q.slots+" 份。保留 8 万 Token 和 60 秒用量。"+forecast:
      "自动预编译 · "+clock+"。保留 "+(60/workRate())+" 秒用量，每次最多推进 "+(localLimit()+(specialized(4)?Math.floor(localLimit()/3):0))+(workRate()>1?" 工作秒。":" 秒。")+forecast);
  }
  const limit=trainingLimit(),fee=trainingPrice(),missing=Math.max(0,fee-g.free);
  const maxed=g.tech>=10,locked=g.tech>=limit;
  const world=nextTrainingWorld();
  const hint=maxed?"已完成全部微调。":locked?
    "进入星际第 "+world+" 站后可升至 Lv."+(2*world)+"。":
    "产线可用 "+fmt(g.free)+" / "+fmt(fee)+" Token · "+(missing?
      "还差 "+fmt(missing)+(prod<=full.people&&!g.tokens?"，请扩建产线。":"。"):"可以微调");
  setText($("tuneHint"),hint);
  setText($("tuneEffect"),g.world?"每级基础收入翻倍，DPS 增加初始值的 20%。":
    "小镇首级手动收入翻倍，团队收入 +8%。DPS 加初始值的 20%，按卡取整。进入星际后，团队加成改为基础收入翻倍。");
  setFlag($("train"),"disabled",!canTune());
  setButton($("train"),maxed?"已满级":locked?"等星际 "+world:missing?"缺 Token":"微调",locked?"":fmt(fee)+" Token");
  setText($("researchInfo"),"研发 Token "+fmt(g.free)+" / "+fmt(capacity())+" · 手动购买 "+fmt(g.tokens)+" Token，Agent 优先消耗。");
  if(tab==="agents")renderRanks(full);
  if(tab==="abilities")renderAbilities();
}
function bindTeam(){
  if(typeof window!=="undefined"){
    for(const event of ["wheel","touchmove","keydown"])
      window.addEventListener(event,stopNavigation,{passive:true});
  }
  for(const tab of ["agents","abilities","fuel","shop"])$(tab+"Tab").onclick=()=>openTab(tab);
  $("supplyLink").onclick=()=>openTab("fuel");
  $("warp").onclick=()=>{
    tick();
    useWarp();
    draw();
  };
  $("bulk").onchange=showTeam;
  $("train").onclick=()=>{
    tick();
    if(!tune())return;
    notify("微调完成 · Lv."+g.tech+(g.world?"":" · 手动收入翻倍"));
    draw();
  };
}
