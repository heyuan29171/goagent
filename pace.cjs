// Run the browser economy with a deterministic clock. No packages needed.
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const nodes = {};
function element(id) {
  return nodes[id] ??= {
    classList:{toggle(){}},style:{setProperty(){}},getBoundingClientRect(){return {}}
  };
}
let now = 0;
const context = vm.createContext({
  document:{body:element('body'),getElementById:element,querySelector:element},
  performance:{now:()=>now}, matchMedia:()=>({matches:true}),
  setTimeout(){},clearTimeout(){},setInterval(){},
  localStorage:{getItem(){return null},setItem(){}}
});
for(const file of ['lab.js','team.js','away.js','runner.js','game.js'])
  vm.runInContext(fs.readFileSync(__dirname+'/'+file,'utf8'),context);
const {tick,draw,fee,net,state} = vm.runInContext(`({
  tick,draw,fee,net,state:()=>g={...initial,level:2,ai:true,agent:true,worked:12,
    tokens:8,auto:true,enabled:true,reduced:true}
})`,context);
for(const route of ['passive','managed','active']){
  const g=state(), times=[];
  now=0;
  vm.runInContext('next=1000',context);
  draw();
  let elapsed=0;
  for(let t=1;t<=1800&&!g.launched;t++){
    now+=1000;
    tick();
    elapsed++;
    if(route==='managed' && g.tier>=3&&!g.idle)nodes.idle.onclick();
    if(route==='active'){
      nodes.code.onclick({});
      nodes.code.onclick({});
      if(g.tier>=6&&!nodes.burst.disabled&&!nodes.burst.hidden)nodes.burst.onclick();
    }
    assert(g.cash>=0 && g.tokens>0);
    if(!nodes.acquire.disabled){
      if(g.tier<9)assert(g.cash>=fee(g.tier)&&net[g.tier]<net[g.tier+1]);
      nodes.acquire.onclick();
      times.push(elapsed);
      elapsed=0;
    }
  }
  assert(g.launched && times.length===10);
  console.log(route,times.join(' + '),'=',now/1000,'s');
}
// Compare two purchasing policies, starting at town launch with one agent.
const sim=vm.runInContext(`({workTick,crewStats,ready,hirePrice,generatorPrice,
  trainingPrice,production,worlds,finished,scale,hire,settleAway})`,context);
for(const route of ['flagship','mixed']){
  const g=state();
  Object.assign(g,{tier:9,launched:true,world:1,idle:true});
  now=0;
  const times=[];
  let elapsed=0;
  for(let t=1;t<=300000&&!sim.finished();t++){
    now+=1000;
    elapsed++;
    const crew=sim.crewStats();
    sim.workTick(now-6000,crew);
    if(t%60===0){
      if(g.factory<11&&g.cash>=sim.generatorPrice()&&
         (route==='mixed'||sim.production()<=crew.people*2)){
        g.cash-=sim.generatorPrice();g.factory++;
      }
      if(g.tech<10&&g.free>=sim.trainingPrice()){
        g.free-=sim.trainingPrice();g.tech++;
      }
      const candidates=(route==='mixed'?[9,8,7,6,5,4,3,2,1]:[9])
        .filter(i=>g['team'+i]<(i===9?39:40));
      candidates.sort((a,b)=>sim.hirePrice(a)/(a+1)-sim.hirePrice(b)/(b+1));
      const i=candidates[0];
      if(i&&sim.hirePrice(i)<=g.cash){
        sim.hire(i,10);
      }
    }
    assert(Number.isSafeInteger(g.cash)&&g.cash>=0&&g.free>=0&&g.tokens>=0);
    if(sim.ready()){
      times.push(elapsed);elapsed=0;
      if(g.world===sim.worlds.length)g.victory=true;
      else {g.world++;g.done=0;}
    }
  }
  assert(g.victory);
  console.log(route,times.join(' + '),'=',now/1000,'s',sim.crewStats(),g.tech);
  if(route==='mixed')assert(Math.abs(now/1000+670+59-36000)<1800);
}
for(const enabled of [false,true])for(const factory of [0,1,2,4,8]){
  for(const tokens of [0,1,12,100]){
    const seed={...state(),tier:5,team1:2,team4:1,enabled,factory,tokens,cash:0};
    const run=Object.assign(state(),seed);
    const full=sim.crewStats();
    for(let t=0;t<120;t++)sim.workTick(-Infinity,full);
    const slept=Object.assign(state(),seed);
    sim.settleAway(240000);
    for(const key of ['cash','done','free','tokens','worked'])
      assert.equal(slept[key],run[key],JSON.stringify({key,enabled,factory,tokens}));
  }
}
console.log('40 offline comparisons passed');
