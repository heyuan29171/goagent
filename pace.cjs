// Run the browser economy with a deterministic clock. No packages needed.
const fs = require('node:fs');
const assert = require('node:assert/strict');
const nodes = {};
function element(id) {
  return nodes[id] ??= {
    append(){},classList:{toggle(){},add(){},remove(){}},style:{setProperty(){}},getBoundingClientRect(){return {}}
  };
}
let now = 0;
const context = {
  document:{createElement:()=>({}),body:element('body'),getElementById:element,querySelector:element},
  performance:{now:()=>now}, matchMedia:()=>({matches:true}),
  setTimeout(){},clearTimeout(){},setInterval(){},
  localStorage:{getItem(){return null},setItem(){}}
};
const code=['research.js','engineering.js','lab.js','team.js','abilities.js','tokens.js','away.js','programs.js','runner.js','guide.js','banter.js','saves.js','game.js']
  .map(file=>fs.readFileSync(__dirname+'/'+file,'utf8')).join('\n');
const sim=new Function(...Object.keys(context),`${code}
  // Advance real transactions without rendering thousands of offscreen frames.
  showProfit=()=>{recent.length=0};
  draw=()=>{
    $("acquire").disabled=finished()||!rankReady()||!ready()||(g.tier<9&&g.cash<fee(g.tier));
    $("burst").disabled=g.charge<25||ready();
    $("burst").hidden=g.tier<6;
    showProfit(performance.now());
  };
  return {plans,blueprints,buildPlan,planTotal,deliverTickets,ticketsReady,cloudQuote,sources,buySource,production,availableSource,sourceGate,sourcePrice,sourceRate,migrateSources,tune,batchQuote,packSize,
  upgrade,minRank,crewStats,dps,perks,buyAbility,participating,workTick,ready,upgradeCost,target,reviewGoal,
  trainingPrice,worlds,finished,scale,settleAway,output,advance,trainModel,modelLevel,samples,validModel,
  resetClock:t=>{lastManual=-Infinity;next=t;currentTab="fuel"},
  tick,draw,fee,net,state:()=>g={...initial,level:2,ai:true,agent:true,worked:12,
    tokens:0,rank0:1,factory:1,reduced:true}
}`)(...Object.values(context));
const {tick,draw,fee,net,state,sources,buySource,production,availableSource,sourcePrice,sourceRate,migrateSources}=sim;
function improveSupply(g){
  const options=sources.filter(s=>(!s.event||g.world&&production()>crewStats().people)&&availableSource(s)&&!sim.sourceGate(s)&&sourceRate(s)&&g[s.id]<4);
  options.sort((a,b)=>sourcePrice(a)/sourceRate(a)-sourcePrice(b)/sourceRate(b));
  if(options.length)buySource(options[0]);
}
for(let level=0;level<=11;level++){
  const g=state();
  g.factory=level;
  migrateSources(g);
  assert(production()>=(level?2**(level-1):0));
}
const {upgrade,minRank,crewStats,dps,perks,buyAbility,participating}=sim;
for(let i=0;i<10;i++){
  const g=state();
  g.tier=i;
  g.gateway=true;
  for(let k=0;k<=i;k++)g['rank'+k]=40;
  for(const s of sources)if(availableSource(s)&&!s.event)g[s.id]=4;
  assert(production()>=crewStats().people);
  if(i)assert.equal(dps(i,1),10*dps(i-1,1));
  if(i)assert.equal(sim.output(i),10n*sim.output(i-1));
}
function tapPair(){
  nodes.code.onclick({});
  now+=500;
  nodes.code.onclick({});
  now-=500;
}
const starts={};
const variants=process.argv.includes('--compare')?Array.from({length:10},(_,i)=>'omit'+i):[];
const cycles=process.argv.includes('--cycles');
const routes=cycles?['managed','cycle1','cycle2','cycle3','cycle4','cycle5','cycle6']:
  ['passive','partial','cheap','managed','active','collector',...variants,...variants.map(v=>'active'+v)];
function buyRoles(route){
  for(const p of perks){
    if(route.endsWith('omit'+p.tool))continue;
    if(route==='passive'&&!p.slots)continue;
    if(route==='partial'&&!p.slots&&p.tool%2)continue;
    if(route==='cheap'&&!p.slots&&p.tool>=5)continue;
    if(buyAbility(p))assert(!buyAbility(p));
  }
}
function studyWhenReady(g){
  if(!g.epoch)return;
  sim.trainModel(g.training||[3,1,2][sim.modelLevel(g)%3]);
  assert(sim.validModel(g));
}
for(const route of routes){
  const active=route.startsWith('active');
  const g=state(), times=[];
  if(route.startsWith('cycle')){
    const epoch=Number(route.slice(5));
    Object.assign(g,{epoch,distill:epoch-1,inference:epoch-1,quant:epoch-1});
  }
  now=0;
  sim.resetClock(1000);
  draw();
  let elapsed=0;
  const openingRanks=[];
  for(let t=1;t<=60000&&!g.launched;t++){
    now+=1000;
    tick();
    elapsed++;
    if(g.epoch)studyWhenReady(g);
    if(g.level===2&&g.cash>=90n)nodes.plugin.onclick();
    if(!g.tech)sim.tune();
    if(!active && g.tier>=3&&!g.idle)nodes.idle.onclick();
    if(active){
      tapPair();
      if(g.tier>=6&&!nodes.burst.disabled&&!nodes.burst.hidden)nodes.burst.onclick();
    }
    assert(g.cash>=0 && g.tokens===0);
    if(elapsed===1){
      let wallet=g.cash,rank=1;
      while(rank<40&&wallet>=sim.upgradeCost(g.tier,rank)){
        wallet-=sim.upgradeCost(g.tier,rank++);
      }
      openingRanks.push(rank);
      if(route==='managed'||route==='collector')assert(rank<minRank(g.tier));
    }
    buyRoles(route);
    if(route==='collector'&&elapsed%5===0){
      for(const s of sources)while(buySource(s)){}
      if(!sim.ready()||(!g.tier&&g.rank0<8)){
        for(let i=g.tier;i>=0;i--)while(upgrade(i,1)){}
      }
    }
    if(production()<=crewStats().people)improveSupply(g);
    else if(g['rank'+g.tier]<minRank(g.tier))upgrade(g.tier,1);
    draw();
    if(!nodes.acquire.disabled){
      if(g.tier<9)assert(g.cash>=fee(g.tier)&&net[g.tier]<net[g.tier+1]);
      nodes.acquire.onclick();
      times.push(elapsed);
      elapsed=0;
    }
  }
  assert(g.launched && times.length===10);
  if(route==='managed'||route==='collector')console.log(route,'opening ranks',openingRanks.join(','));
  starts[route]={...g,elapsed:now/1000+66};
  if(route==='managed'||active||route.includes('omit')){
    for(const p of perks.filter(p=>p.tier<=9))assert.equal(g[p.key],!route.endsWith('omit'+p.tool),route+' '+p.key);
  }
  console.log(route,times.join(' + '),'=',now/1000,'s');
}
// Carry the same team and production into the space campaign.
// workTick is advanced explicitly below. Don't replay it on button clicks.
const totals={};
for(const route of cycles?routes:[...routes,'bulk','noCloud','unlimited','tickets']){
  const active=route.startsWith('active');
  const g=state();
  sim.resetClock(Infinity);
  Object.assign(g,starts[route]??starts.managed);
  now=0;
  if(route==="noCloud")g.cloud=false;
  const times=[];
  let elapsed=0;
  for(let t=0;t<=300000&&!sim.finished();){
    // Stop on the actual completion tick, including mid-minute events.
    const tapping=active&&elapsed<25;
    if(route==='unlimited')g.cash=10n**36n;
    sim.workTick(-Infinity,crewStats());
    if(g.epoch)studyWhenReady(g);
    now+=1000;
    t++;
    elapsed++;
    if(tapping)tapPair();
    if(active&&g.charge>=25)nodes.burst.onclick();
    if(route==="tickets"&&t%60===0)sim.deliverTickets();
    if(t%60===0){
      buyRoles(route);
      improveSupply(g);
      if(route==='bulk'||route==='collector'){
        for(const source of sources)while(buySource(source)){}
        for(let k=9;k>=0;k--)while(upgrade(k,10)){}
      }
      sim.tune();
      while(g.world>=6&&sim.planTotal()<42&&sim.buildPlan(sim.plans[sim.planTotal()%3][0])){}
      const candidates=[9,8,7,6,5,4,3,2,1,0]
        .filter(i=>participating(i)&&g['rank'+i]<40);
      candidates.sort((a,b)=>Number(sim.upgradeCost(a))/dps(a,1)-Number(sim.upgradeCost(b))/dps(b,1));
      const i=candidates[0];
      if(i!==undefined&&sim.upgradeCost(i)<=g.cash){
        sim.upgrade(i,10);
      }
    }
    if(active&&g.tech===10&&g.free>=60000)nodes.warp.onclick();
    assert(typeof g.cash==='bigint'&&g.cash>=0&&g.free>=0&&g.tokens>=0);
    if(sim.ready()){
      times.push(elapsed);elapsed=0;
      nodes.acquire.onclick();
    }
  }
  assert(g.victory);
  if(!['passive','cheap','partial'].includes(route)){
    for(const p of perks)assert.equal(g[p.key],!route.endsWith('omit'+p.tool),route+' '+p.key);
  }
  if(g.epoch){
    assert.equal(sim.modelLevel(g),g.epoch*3);
    assert.equal(sim.samples(g),0);
  }
  console.log(route,times.join(' + '),'=',now/1000,'s',sim.crewStats(),g.tech);
  console.log('campaign',route,now/1000+g.elapsed);
  totals[route]=now/1000+g.elapsed;
  if(route.includes('omit')){
    const delta=totals[route]-totals[active?'active':'managed'];
    console.log('difference',route,delta);
    assert(delta>0,route+' failed to save time: '+delta);
  }
  if(route==='managed'||route==='bulk'||route==='collector'){
    assert(Math.abs(totals[route]-36000)<1200,route+' '+totals[route]);
  }
}
if(cycles)console.log('All universes (hours)',Object.values(totals).reduce((a,b)=>a+b,0)/3600);
for(const free of [0,5])for(const factory of [0,1,2,4,8]){
  for(const tokens of [0,1,12,100]){
    const seed={...state(),tier:6,rank1:2,rank4:1,rank5:2,rank6:4,gateway:true,orders:true,idle:true,split:true,inventory:true,free:factory?free:0,
      factory:Math.min(4,factory),server:factory===8?1:0,keys:2,cache:1,tokens,cash:0n};
    const run=Object.assign(state(),seed);
    const full=sim.crewStats();
    for(let t=0;t<120;t++)sim.workTick(-Infinity,full);
    const slept=Object.assign(state(),seed);
    sim.settleAway(240000);
    for(const key of ['cash','done','free','tokens','worked','charge','compiles'])
      assert.equal(slept[key],run[key],JSON.stringify({key,free,factory,tokens}));
  }
}
console.log('40 offline comparisons passed');
// Waiting does not deliver a project or prebuild later chapters for free.
{
  const seed={...state(),tier:9,rank9:20,world:6,tech:10,done:0,factory:4};
  const online=Object.assign(state(),seed),run=crewStats();
  const goal=sim.target(9);
  online.done=goal-run.work;
  sim.workTick(-Infinity,run);
  assert.equal(online.prep,0);
  for(let i=0;i<90;i++)sim.workTick(-Infinity,run);
  assert.equal(online.prep,90*run.work);
  const sleep=Object.assign(state(),seed,{done:goal-run.work});
  sim.settleAway(181999);
  assert.equal(sleep.prep,89*run.work);
  sim.settleAway(1);
  assert.equal(sleep.prep,online.prep);
  for(const id of ['cash','done','worked','free'])assert.equal(sleep[id],online[id]);
  sim.settleAway(86400000);
  assert.equal(sleep.world,6);
  const limit=sim.target(9,7)/100*6;
  assert.equal(sleep.prep,limit);
  nodes.acquire.onclick();
  assert.equal(sleep.done,limit);
  assert.equal(sleep.prep,0);
  nodes.acquire.onclick();
  assert.equal(sleep.done,limit);
  const stalled=Object.assign(state(),seed,{done:goal,factory:0,tokens:7});
  sim.settleAway(200000);
  assert.equal(stalled.prep,dps(9,7));
  assert.equal(stalled.tokens,0);
  console.log('Next-project work: partial supply, offline clock, cap and single delivery passed');
}
{
  const g=Object.assign(state(),{world:5,tier:9,rank9:40,tech:10,cash:10n**30n});
  assert(!sim.buildPlan('relay'));
  g.world=6;
  assert.equal(sim.blueprints(),1);
  const cash=g.cash;
  g.cash=0n;
  assert(!sim.buildPlan('relay'));
  g.cash=cash;
  assert(sim.buildPlan('relay'));
  const paid=g.cash;
  assert(paid<cash&&!sim.buildPlan('mesh')&&!sim.buildPlan('relay'));
  assert.equal(g.cash,paid);
  g.done=sim.target(9)/100*47-1;
  assert.equal(sim.blueprints(),1);
  sim.advance(1);
  assert.equal(sim.blueprints(),2);
  sim.advance(sim.target(9));
  assert.equal(sim.blueprints(),6);
  nodes.acquire.onclick();
  assert.equal(sim.blueprints(),7);
  assert.equal(sim.planTotal(),1);
  g.world=12;
  g.done=sim.target(9)/100*87;
  for(const [key] of sim.plans){
    while(sim.buildPlan(key)){}
    assert.equal(g[key],14);
    assert(!sim.buildPlan(key));
  }
  assert.equal(sim.planTotal(),42);
  assert.equal(g.done,sim.target(9)/100*90);
  console.log('Blueprint thresholds, carry-over, affordability and limits passed');
}
// A large wallet must not skip the entire production chain on unlock.
for(const s of sources){
  const g=Object.assign(state(),{cash:10n**28n,tier:Math.min(s.at,9),world:Math.max(0,s.at-9)});
  g['rank'+g.tier]=1;
  g[s.id]=0;
  if(s.id==='pool'){
    assert(!buySource(s));
    // Three assisting levels make the first unit productive at ZKode Lv.1.
    g.cli=true;g.rank2=3;
  }
  let last=0;
  for(let lv=0;lv<4;lv++){
    if(lv>=2||lv&&s.at)assert(!buySource(s),s.id+' skipped prerequisite');
    g['rank'+g.tier]=(s.at?[1,4,8,15]:[1,1,4,7])[lv];
    if(s.at>9)g.world=2+lv;
    const price=sourcePrice(s),before=g.cash;
    assert(Number.isSafeInteger(price)&&price>last,s.id);
    assert(buySource(s));
    assert.equal(before-g.cash,BigInt(price));
    last=price;
  }
  assert(!buySource(s));
}
for(const ticks of [59,60,61,121,720]){
  const seed={...state(),tier:4,rank4:9,rank3:20,rank1:12,gateway:true,
    factory:4,farm:4,free:5000,epoch:1,training:1};
  const run=Object.assign(state(),seed),full=crewStats();
  for(let i=0;i<ticks;i++)sim.workTick(-Infinity,full);
  const slept=Object.assign(state(),seed);
  sim.settleAway(ticks*2000);
  for(const k of ['cash','free','done','worked','studied','cycle'])assert.equal(slept[k],run[k],k+' after '+ticks);
}
{
  const g=Object.assign(state(),{cash:10n**28n,free:10000,tier:7,rank7:1});
  const solar=sources.find(s=>s.id==='solar');
  g.free=59;g.tokens=100;
  assert(!sim.tune());
  g.free=60;
  assert(sim.tune()&&g.free===0&&g.tokens===100&&g.tech===1);
  g.free=10000;
  assert(!sim.tune()&&g.free===10000);
  for(const rank of [1,4,8,15]){
    g.rank7=rank;
    assert(buySource(solar));
    assert(!buySource(solar));
  }
  g.world=1;g.tier=9;g.rank9=20;g.gateway=true;
  assert(sim.tune()&&g.tech===2&&!sim.tune());
  assert.equal(sim.batchQuote(36).cost,0);
  g.free=100000;
  assert.equal(sim.batchQuote(36).cost,1200);
  assert.equal(crewStats().support,5);
  g.solo=true;
  assert.equal(sim.batchQuote(20).cost,0);
  assert.equal(crewStats().bonus,0n);
  g.factory=g.solar=0;
  assert.equal(sim.packSize(),200);
}
for(const ticks of [49,50,51,59,60,61,100,179,180,181,601,3500,15000]){
  const seed={...state(),tier:9,world:12,rank9:40,rank6:4,rank4:5,
    gateway:true,tech:10,idle:true,split:true,inventory:true,review:true,
    reason:true,trace:true,tests:true,orders:true,extract:true,route:true,clients:6,recycle:2,orbit:4,free:50000,charge:13,
    keys:4,cache:4,farm:4,server:4,solar:4,pool:4,mesh:10,relay:10,incremental:10,level:3};
  const run=Object.assign(state(),seed),full=crewStats();
  for(let t=0;t<ticks;t++)sim.workTick(-Infinity,full);
  const slept=Object.assign(state(),seed);
  sim.settleAway(ticks*2000);
  for(const key of ['cash','done','free','tokens','worked','charge','compiles','warps','cycle','contextTokens','reasonSteps'])
    assert.equal(slept[key],run[key],key+' after '+ticks);
}
{
  const g=Object.assign(state(),{tier:9,world:11,tech:10,cash:10n**25n});
  for(let i=0;i<=9;i++)g['rank'+i]=40;
  assert.equal(crewStats().people,40);
  assert(!buyAbility(perks[2]));
  for(const [i,n] of [80,160,400].entries()){
    assert(buyAbility(perks[i]));
    assert.equal(crewStats().people,n);
  }
  const base=crewStats();
  const price=sim.upgradeCost(9,4);
  const rate=sim.output(0);
  for(const p of perks.slice(3)){
    assert(buyAbility(p),p.key);
    const wallet=g.cash;
    assert(!buyAbility(p));
    assert.equal(g.cash,wallet);
  }
  const boosted=crewStats();
  assert.equal(boosted.pay,base.pay+120n*rate+4n*sim.output(9));
  assert.equal(sim.upgradeCost(9,4),(price*60n+99n)/100n);
  assert.equal(sim.trainingPrice(),30*2**10);
  g.idle=true;
  assert.equal(crewStats().pay,boosted.pay+boosted.pay*45n/100n);
  g.idle=false;
  g.orbit=4;
  assert.equal(production(),1+1024+100);
  g.factory=0;g.orbit=0;
  assert.equal(boosted.work,base.work);
  assert.equal(boosted.people,base.people);
  assert.equal(crewStats(1).work,dps(9,1));
  assert.equal(crewStats(0).pay,0n);
  g.solo=true;
  assert.equal(crewStats().people,40);
  assert.equal(crewStats().pay,crewStats(40).pay);
  g.solo=false;
  assert.deepEqual(crewStats(),boosted);
  console.log("Maximum ranks, one-time purchases and dispatch checks passed");
}
{
  const g=Object.assign(state(),{tier:9,world:1,gateway:true,rank9:4,rank1:4,
    reason:true,extract:true,trace:true,review:true,split:true,inventory:true,
    factory:4,charge:50,idle:true});
  const goal=sim.target(g.tier);
  // Isolate manual bonuses from any timer armed by source purchases above.
  sim.resetClock(Infinity);
  for(let i=0;i<10;i++)g['rank'+i]=4;
  // No elapsed game time. The first ten prompts spend exactly the starting
  // case. The next eighty must not grant any more cases or reasoning uses.
  const initialCase=Math.min(14*crewStats().work,Math.floor(goal/1000*4));
  for(let n=0;n<10;n++){now+=50;nodes.code.onclick({});}
  assert.equal(g.incidentNo,1);
  assert.equal(g.incidentCharge,0);
  assert.equal(g.done,Math.floor(goal/100*1.6)+initialCase);
  for(let n=10;n<90;n++){now+=50;nodes.code.onclick({});}
  assert.equal(g.free,450);
  assert.equal(g.reasonSteps,50);
  assert.equal(g.incidentNo,1);
  assert.equal(g.done-initialCase,5*Math.floor(goal/100*1.6));
  const before=g.done;
  for(let j=0;j<3;j++)nodes.burst.onclick();
  assert.equal(g.done-before,7.5*crewStats().work);
  assert.equal(g.charge,0);
  g.done=sim.reviewGoal(goal)-1;
  assert(!sim.ready());
  sim.advance(1);
  assert(sim.ready());
  const money=g.cash, pay=crewStats().pay;
  nodes.acquire.onclick();
  nodes.acquire.onclick();
  assert.equal(g.cash-money,120n*pay);
  assert.equal(g.world,2);
  assert.equal(g.reasonSteps,0);
  console.log("Action limits, review and delivery checks passed");
}

{
  const g=Object.assign(state(),{tier:9,world:12,rank9:40,orbit:4,mergeQueue:true});
  const run=crewStats(),reserve=60n*run.pay;
  g.cash=reserve;
  const {price,seconds}=sim.cloudQuote(run);
  assert.equal(sim.cloudQuote(run).cost,0n);
  g.cash+=price/2n;
  assert.equal(sim.cloudQuote(run).work,seconds*run.work/2);
  g.cash=price*2n;
  sim.settleAway(119999);
  assert.equal(g.cash,price*2n+59n*run.pay);
  sim.settleAway(1);
  assert.equal(g.cash,price+reserve);
  assert.equal(g.done,(60+seconds)*run.work);
  g.cloud=false;
  sim.settleAway(120000);
  assert.equal(g.cash,price+2n*reserve);
  g.cloud=true;
  sim.advance(sim.target(9));
  sim.settleAway(120000);
  assert.equal(g.cash,price+3n*reserve);
  console.log('Cloud budget, fractional clock, pause and completion passed');
}
{
  const g=Object.assign(state(),{world:12,tier:9,rank9:40,review:true,mergeQueue:true,tech:10,tickets:17,free:20000});
  const goal=sim.target(9);
  g.done=goal/100*89-1;
  assert.equal(sim.ticketsReady(),0);
  sim.advance(1);
  assert.equal(sim.ticketsReady(),1);
  sim.deliverTickets();
  assert.equal(g.tickets,18);
  assert(!sim.ready());
  assert.equal(g.free,0);
  sim.advance(goal/100);
  assert(sim.ready());
}
{
  const g=Object.assign(state(),{tier:3,rank3:15,solo:true,factory:3,pool:1,cash:10n**14n});
  assert.equal(production(),15);
  const expectedSupply=production(16);
  const expected=crewStats(expectedSupply,3,1);
  assert.equal(expectedSupply,16);
  assert(upgrade(3,1));
  assert.equal(production(),expectedSupply);
  assert.deepEqual(crewStats(production()),expected);
  console.log('Final ticket, early acceptance and pooled Token upgrade preview passed');
}
