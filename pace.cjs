// Run the browser economy with a deterministic clock. No packages needed.
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const nodes = {};
function element(id) {
  return nodes[id] ??= {
    classList:{toggle(){},add(){},remove(){}},style:{setProperty(){}},getBoundingClientRect(){return {}}
  };
}
let now = 0;
const context = vm.createContext({
  document:{body:element('body'),getElementById:element,querySelector:element},
  performance:{now:()=>now}, matchMedia:()=>({matches:true}),
  setTimeout(){},clearTimeout(){},setInterval(){},
  localStorage:{getItem(){return null},setItem(){}}
});
for(const file of ['lab.js','team.js','abilities.js','tokens.js','away.js','programs.js','runner.js','guide.js','banter.js','game.js'])
  vm.runInContext(fs.readFileSync(__dirname+'/'+file,'utf8'),context);
const {tick,draw,fee,net,state} = vm.runInContext(`({
  tick,draw,fee,net,state:()=>g={...initial,level:2,ai:true,agent:true,worked:12,
    tokens:0,rank0:1,factory:1,reduced:true}
})`,context);
const {sources,buySource,production,availableSource,sourcePrice,sourceRate,migrateSources}=vm.runInContext(
  '({sources,buySource,production,availableSource,sourcePrice,sourceRate,migrateSources})',context);
function improveSupply(g){
  const options=sources.filter(s=>!s.event&&availableSource(s)&&sourceRate(s)&&g[s.id]<4);
  options.sort((a,b)=>sourcePrice(a)/sourceRate(a)-sourcePrice(b)/sourceRate(b));
  if(options.length)buySource(options[0]);
}
for(let level=0;level<=11;level++){
  const g=state();
  g.factory=level;
  migrateSources(g);
  assert(production()>=(level?2**(level-1):0));
}
const {upgrade,minRank,crewStats,dps,perks,buyAbility,participating}=vm.runInContext('({upgrade,minRank,crewStats,dps,perks,buyAbility,participating})',context);
for(let i=0;i<10;i++){
  const g=state();
  g.tier=i;
  g.gateway=true;
  for(let k=0;k<=i;k++)g['rank'+k]=40;
  for(const s of sources)if(availableSource(s)&&!s.event)g[s.id]=4;
  assert(production()>=crewStats().people);
  if(i)assert.equal(dps(i,1),10*dps(i-1,1));
  if(i)assert(vm.runInContext("output("+i+")===10n*output("+(i-1)+")",context));
}
const starts={};
for(const route of ['passive','partial','cheap','managed','active']){
  const g=state(), times=[];
  now=0;
  vm.runInContext("next=1000;currentTab='fuel';renderRanks=renderSources=()=>{}",context);
  draw();
  let elapsed=0;
  for(let t=1;t<=60000&&!g.launched;t++){
    now+=1000;
    tick();
    elapsed++;
    if(route!=='active' && g.tier>=3&&!g.idle)nodes.idle.onclick();
    if(route==='active'){
      nodes.code.onclick({});
      nodes.code.onclick({});
      if(g.tier>=6&&!nodes.burst.disabled&&!nodes.burst.hidden)nodes.burst.onclick();
    }
    assert(g.cash>=0 && g.tokens===0);
    for(const p of perks){
      if(route==='passive'&&!p.slots)continue;
      if(route==='partial'&&!p.slots&&p.tool%2)continue;
      if(route==='cheap'&&!p.slots&&p.tool>=5)continue;
      if(buyAbility(p))assert(!buyAbility(p));
    }
    if(production()<=crewStats().people)improveSupply(g);
    else if(g['rank'+g.tier]<minRank(g.tier))upgrade(g.tier,1);
    draw();
    if(!nodes.acquire.disabled){
      if(g.tier<9)assert(g.cash>=fee(g.tier)&&net[g.tier]<net[g.tier+1]);
      vm.runInContext("currentTab='fuel'",context);
      nodes.acquire.onclick();
      times.push(elapsed);
      elapsed=0;
    }
  }
  assert(g.launched && times.length===10);
  starts[route]={...g,elapsed:now/1000+66};
  if(route==='managed'){
    assert(perks.every(p=>g[p.key]));
  }
  console.log(route,times.join(' + '),'=',now/1000,'s');
}
// Carry the same team and production into the space campaign.
// workTick is advanced explicitly below. Don't replay it on button clicks.
vm.runInContext('next=Infinity',context);
const sim=vm.runInContext(`({workTick,crewStats,ready,upgradeCost,target,reviewGoal,
  trainingPrice,production,worlds,finished,scale,upgrade,settleAway})`,context);
const totals={};
for(const route of ['passive','partial','cheap','managed','bulk','active']){
  const g=state();
  Object.assign(g,starts[route==='bulk'?'managed':route]);
  now=0;
  const times=[];
  let elapsed=0;
  for(let t=0;t<=300000&&!sim.finished();){
    // Use the same batched work ticks as offline settlement, at online speed.
    const goal=g.review?sim.reviewGoal(sim.target(9)):sim.target(9);
    const seconds=Math.ceil((goal-g.done)/sim.crewStats().work);
    const step=Math.max(1,Math.min(60-t%60,seconds));
    sim.settleAway(step*2000);
    now+=1000*step;
    t+=step;
    elapsed+=step;
    if(t%60===0){
      if(route!=='active'||sim.production()<=sim.crewStats().people*2)improveSupply(g);
      if(route==='bulk'){
        for(const source of sources)while(buySource(source)){}
        for(let k=9;k>=0;k--)while(upgrade(k,10)){}
      }
      if(g.tech<10&&g.free>=sim.trainingPrice()){
        g.free-=sim.trainingPrice();g.tech++;
      }
      const candidates=(route!=='active'?[9,8,7,6,5,4,3,2,1]:[9])
        .filter(i=>participating(i)&&g['rank'+i]<40);
      candidates.sort((a,b)=>Number(sim.upgradeCost(a))/dps(a,1)-Number(sim.upgradeCost(b))/dps(b,1));
      const i=candidates[0];
      if(i&&sim.upgradeCost(i)<=g.cash){
        sim.upgrade(i,10);
      }
    }
    assert(typeof g.cash==='bigint'&&g.cash>=0&&g.free>=0&&g.tokens>=0);
    if(sim.ready()){
      times.push(elapsed);elapsed=0;
      nodes.acquire.onclick();
    }
  }
  assert(g.victory);
  console.log(route,times.join(' + '),'=',now/1000,'s',sim.crewStats(),g.tech);
  console.log('campaign',route,now/1000+g.elapsed);
  totals[route]=now/1000+g.elapsed;
  if(route==='managed'||route==='bulk'){
    assert(Math.abs(now/1000+g.elapsed-36000)<1800);
  }
}
assert(totals.passive-totals.partial>3*3600);
assert(totals.partial-totals.managed>2*3600);
for(const free of [0,5])for(const factory of [0,1,2,4,8]){
  for(const tokens of [0,1,12,100]){
    const seed={...state(),tier:6,rank1:2,rank4:1,rank5:2,rank6:4,gateway:true,orders:true,split:true,inventory:true,free:factory?free:0,
      factory:Math.min(4,factory),server:factory===8?1:0,keys:2,cache:1,tokens,cash:0n};
    const run=Object.assign(state(),seed);
    const full=sim.crewStats();
    for(let t=0;t<120;t++)sim.workTick(-Infinity,full);
    const slept=Object.assign(state(),seed);
    sim.settleAway(240000);
    for(const key of ['cash','done','free','tokens','worked','charge'])
      assert.equal(slept[key],run[key],JSON.stringify({key,free,factory,tokens}));
  }
}
console.log('40 offline comparisons passed');
{
  const g=Object.assign(state(),{tier:9,world:12,tech:10,cash:10n**25n});
  for(let i=0;i<=9;i++)g['rank'+i]=40;
  assert.equal(crewStats().people,40);
  assert(!buyAbility(perks[2]));
  for(const [i,n] of [80,160,400].entries()){
    assert(buyAbility(perks[i]));
    assert.equal(crewStats().people,n);
  }
  const base=crewStats();
  const price=sim.upgradeCost(9,4);
  const rate=vm.runInContext("output(0)",context);
  for(const p of perks.slice(3)){
    assert(buyAbility(p));
    const wallet=g.cash;
    assert(!buyAbility(p));
    assert.equal(g.cash,wallet);
  }
  const boosted=crewStats();
  assert.equal(boosted.pay,base.pay+40n*rate);
  assert.equal(sim.upgradeCost(9,4),(price*88n+99n)/100n);
  assert.equal(sim.trainingPrice(),48*2**10);
  g.idle=true;
  assert.equal(crewStats().pay,boosted.pay*140n/100n);
  g.idle=false;
  g.orbit=4;
  assert.equal(production(),1+1024+30);
  g.factory=0;g.orbit=0;
  assert.equal(boosted.boost,94);
  assert.equal(boosted.work,base.work+Math.floor(base.work*94/100));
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
  const goal=vm.runInContext('target(g.tier)', context);
  for(let i=0;i<10;i++)g['rank'+i]=4;
  for(let n=0;n<90;n++)nodes.code.onclick({});
  assert.equal(g.free,90);
  assert.equal(g.reasonSteps,50);
  assert.equal(g.done,5*Math.floor(goal/200));
  const before=g.done;
  for(let j=0;j<3;j++)nodes.burst.onclick();
  assert.equal(g.done-before,20*crewStats().work);
  assert.equal(g.charge,0);
  g.done=Math.ceil(goal*.90)-1;
  assert(!sim.ready());
  vm.runInContext('advance(1)',context);
  assert(sim.ready());
  const money=g.cash, pay=crewStats().pay;
  nodes.acquire.onclick();
  nodes.acquire.onclick();
  assert.equal(g.cash-money,15n*pay);
  assert.equal(g.world,2);
  assert.equal(g.reasonSteps,0);
  console.log("Action limits, review and delivery checks passed");
}
