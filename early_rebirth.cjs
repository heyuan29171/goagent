// node early_rebirth.cjs        — production clocks, saves and three buying profiles
// node early_rebirth.cjs --all  — all 27 orders, six cycles, role omissions and active play
'use strict';
const assert=require('node:assert/strict');
const {profiles,sim,nodes,play,restore,seconds,tickAt}=require('./audit.cjs');
const all=process.argv.includes('--all');
const orders=Array.from({length:27},(_,i)=>[1+Math.floor(i/9),1+Math.floor(i/3)%3,1+i%3].join(''));
// Wall seconds from the approved balance study (kit_results.json). Index 0 skips
// research. Remaining entries are in 111, 112, ..., 333 order, including repeats.
const expected=[
  {base:36141,trigger:5691,klaude:510,launch:570,times:[
    29505,29130,29010,29010,29010,28890,28830,29010,28830,28830,
    29010,28890,28830,28965,28965,28845,28905,28845,28785,
    29010,28830,28830,28905,28845,28785,28905,28785,28725]},
  {base:32656,trigger:5736,klaude:460,launch:510,times:[
    26040,25780,25630,25600,25650,25530,25470,25620,25470,25470,
    25650,25560,25500,25590,25500,25380,25530,25380,25350,
    25680,25500,25500,25530,25380,25350,25520,25340,25310]},
  {base:37086,trigger:4746,klaude:1080,launch:1200,times:[
    31500,30900,30900,30900,31200,31200,30900,31200,30900,30900,
    30900,31200,30900,31500,31500,31500,31200,31500,31500,
    31200,30900,30900,30900,31200,31200,30900,31200,31200]}
];

// No overrides of tick, settlement, research or rebirth. The buyer only acts
// on its scheduled visits, including when a trained model needs deployment.
function run(profile,startState,order='',omit='',{tickets=false,solve=false}={}){
  let deployed=0,klaude;
  const arrivals=[],early=!!startState?.earlyRebirth;
  function train(g){
    while(deployed<order.length){
      const queued=g.training;
      if(!sim.trainModel(Number(order[deployed]))||!queued)return;
      deployed++;
    }
  }
  const {metrics}=play({...profiles[profile],startState,onStart:train,
    onVisit(g){
      train(g);
      if(solve&&g.tier===9&&!sim.ready()){
        const q=sim.incidentQuote();
        if(q.available)assert(sim.resolveIncident(q.correct));
      }
      if(tickets&&g.world>=5&&!sim.ready())nodes.actionGo.onclick({});
    },
    onAcquire(g){
      arrivals.push(seconds());
      assert.equal(sim.earlyRun(),early&&!g.victory);
      assert.equal(sim.workRate(),early&&!g.world?10:1);
      if(g.tier===9&&!g.world)klaude={...g};
    }
  },omit);
  const won={...sim.state()};
  assert(sim.finished()&&arrivals.length===22&&metrics.seconds===arrivals[21]);
  assert(arrivals.every((t,i)=>!i||t>arrivals[i-1]));
  assert.equal(metrics.usage.roles.length,omit?19:20);
  assert.equal(metrics.starved,0);
  if(!omit)assert(metrics.maxedAt>0);
  assert.equal(deployed,order.length);
  assert.equal(won.training,0);
  assert(sim.validModel(won));
  assert.equal(sim.samples(won),startState?sim.samples(startState)+2-order.length:0);
  for(const [i,key] of ['distill','quant','inference'].entries()){
    assert.equal(won[key],(startState?.[key]??0)+[...order].filter(n=>Number(n)===i+1).length);
  }
  return {won,klaude,trigger:arrivals[8],launch:arrivals[9],time:metrics.seconds};
}

function boundaries(base,fresh){
  const seed=(overrides={})=>Object.assign(sim.reset({recycles:0,recovered:0,compressed:0,lost:0}),fresh,overrides);
  const k=base.klaude;
  assert(sim.canEarlyRebirth(k));
  for(const patch of [{agent:false},{tier:8},{rank9:0},{world:1},{launched:true},
    {victory:true},{training:1},{epoch:1},{epoch:6}]){
    const blocked={...k,...patch};
    assert.equal(sim.canEarlyRebirth(blocked),false);
    assert.equal(sim.rebirthState(blocked),null);
  }
  assert.equal(sim.rebirthState({...base.won,training:1}),null);
  assert.equal(sim.rebirthState({...base.won,epoch:6}),null);
  assert.equal(sim.rebirthState(fresh),null);
  assert.deepEqual({...fresh,savedAt:0},{...sim.reset({}),epoch:1,earlyRebirth:true,
    level:2,ai:true,agent:true,rank0:1,factory:1});
  assert.equal(sim.samples(fresh),1);
  // Old v12 saves with the same ranks and epoch never opt in implicitly.
  const {earlyRebirth,...old}={...fresh,cash:123456789123456789n,worked:81,inference:1};
  const legacy=restore(old);
  assert.deepEqual(legacy,{...old,savedAt:0,earlyRebirth:false});
  for(const flag of [1,'true',null])assert.deepEqual(restore({...old,earlyRebirth:flag}),legacy);
  for(const patch of [{epoch:0},{epoch:2},{victory:true,world:12,tier:9,rank9:15,launched:true}]){
    const saved=restore({...fresh,cash:77n,...patch});
    assert.equal(saved.cash,77n);
    assert.equal(saved.earlyRebirth,false);
  }
  const saved=restore({...fresh,training:1,studied:31,awayPart:1900});
  assert.deepEqual(saved,{...fresh,training:1,studied:31,awayPart:1900,savedAt:0});
  // Per-card DPS is rounded before combining ranks. The reduced bonus lasts
  // until victory, including the space campaign. The work clock stops at launch.
  for(const [patch,rate,pct] of [
    [{},10,103],[{inference:1},10,104],[{factory:0},1,103],
    [{world:1,launched:true,inference:2},1,105],
    [{world:12,launched:true,victory:true,inference:2},1,150],
    [{earlyRebirth:false,inference:1},1,135],[{epoch:2,inference:1},1,155]
  ]){
    seed(patch);
    assert.equal(sim.workRate(),rate);
    assert.equal(sim.dps(2,1),pct);
    assert.equal(sim.dps(0,37),Math.floor(37*pct/100));
  }
  let g=seed({training:1});
  tickAt(999);
  assert.equal(g.worked,0);
  tickAt(1000);
  assert.deepEqual([g.worked,g.cash,g.free,g.studied],[10,90n,0,10]);
  g=seed({training:1});
  sim.settleAway(199);
  assert.equal(g.worked,0);
  sim.settleAway(1);
  assert.equal(g.worked,1);
  sim.settleAway(800);
  assert.deepEqual([g.worked,g.cash,g.free,g.studied],[5,45n,0,5]);
  // Ten units produced, three prepaid, then partial staffing for the same second.
  g=seed({rank0:3,tokens:3,training:1});
  tickAt(1000);
  assert.deepEqual([g.worked,g.cash,g.free,g.tokens,g.studied],[13,117n,0,0,10]);
  g=seed({factory:0,tokens:2,training:1});
  tickAt(50000);
  sim.settleAway(120000);
  assert.deepEqual([g.worked,g.cash,g.studied,g.tokens],[2,18n,2,0]);
  // Compare every field after a long foreground stall and split offline time.
  // A separate workTick replay catches double scaling in either production clock.
  for(const extra of [{training:1},{factory:2,rank0:7,tokens:71,free:55,training:2},
    {factory:4,rank0:8,free:4799,tokens:81},{...k,earlyRebirth:true,epoch:1}]){
    const online=seed(extra),before={...online};
    tickAt(91000);
    const offline=seed(before);
    sim.settleAway(181999);
    sim.settleAway(1);
    assert.deepEqual(offline,online);
    const reference=seed(before),crew=sim.crewStats();
    for(let n=0;n<910;n++)sim.workTick(-Infinity,crew);
    assert.deepEqual(online,reference);
  }
  g=seed({tier:9,rank9:15,world:1,launched:true,factory:4,awayPart:1000});
  sim.settleAway(999);
  assert.equal(g.worked,0);
  sim.settleAway(1);
  assert.equal(g.worked,15);
  console.log('PASS gates, kit, saves, DPS, production, partial supply, starvation, clocks and offline carry');
}

function extended(base,fresh,full){
  const cycleTimes=[27171,21693.5,18053.5,15422,13317.5,11784];
  let previous=base.won,total=base.trigger+full.time;
  for(let epoch=1;epoch<=6;epoch++){
    const start=sim.rebirthState(previous);
    assert.equal(start.epoch,epoch);
    assert.equal(start.earlyRebirth,false);
    assert.equal(start.agent,false);
    if(epoch===2)assert.deepEqual({...start,savedAt:0},{...sim.rebirthState(full.won),savedAt:0});
    const r=run(0,start,'123');
    assert.equal(r.time,cycleTimes[epoch-1]);
    assert.deepEqual([r.won.distill,r.won.quant,r.won.inference],[epoch,epoch,epoch]);
    if(epoch>1)total+=r.time;
    previous=r.won;
    console.log('LEGACY',epoch,r.time);
  }
  assert.equal(sim.rebirthState(previous),null);
  assert.equal(total,114791.5);
  console.log('EARLY + FIVE VICTORY REBIRTHS',total);
  const costs={orders:1095,extract:4935,trace:4140,tests:4710,inventory:4935,reason:4860,
    split:1140,index:5580,route:1080,review:4680,retainer:600,kvPool:3240,snapshot:720,
    canary:1500,resupply:4860,branchesAI:1440,shards:600,library:1440,overflowRoute:1020,mergeQueue:1680};
  assert.deepEqual(Object.keys(costs).sort(),sim.perks.filter(p=>p.rank).map(p=>p.key).sort());
  for(const [key,cost] of Object.entries(costs)){
    const delta=run(0,fresh,'123',key).time-full.time;
    assert.equal(delta,cost,key);
    assert(delta>0);
    console.log('OMIT',key,delta);
  }
  for(const [profile,tickets,solve,total,saved] of [
    [0,true,false,31161,1560],[0,false,true,30441,1335],
    [0,true,true,27381,1215],[1,true,true,26856,1210]
  ]){
    const mode={tickets,solve},base=run(profile,null,'','',mode);
    const replay=run(profile,sim.rebirthState(base.klaude),'123','',mode);
    assert.equal(base.trigger+replay.time,total);
    assert.equal(base.time-total,saved);
    console.log('ACTIVE',profiles[profile].name,mode,total,saved);
  }
}

let idle;
for(const [profile,mode] of profiles.entries()){
  const ref=expected[profile],base=run(profile),fresh=sim.rebirthState(base.klaude);
  assert.deepEqual([base.time,base.trigger],[ref.base,ref.trigger]);
  if(!profile)boundaries(base,fresh);
  console.log('BASE',mode.name,'victory',base.time,'Klaude',base.trigger);
  for(const order of ['',...all?orders:['123']]){
    const r=run(profile,fresh,order);
    const total=base.trigger+r.time;
    assert.equal(r.time,ref.times[1+orders.indexOf(order)],mode.name+' '+(order||'no research'));
    assert(total<base.time);
    if(order==='123'){
      assert.deepEqual([r.trigger,r.launch],[ref.klaude,ref.launch]);
      if(!profile)idle=[base,fresh,r];
    }
    console.log(mode.name,order||'skip','Klaude',r.trigger,'launch',r.launch,'total',total,'saved',base.time-total);
  }
}
if(all)extended(...idle);
console.log('PASS',all?'all 27 orders, 6 cycles, 20 specialties and 4 active profiles':'quick checks','across three profiles');
