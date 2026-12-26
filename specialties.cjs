// Run with node specialties.cjs. Prove effects on the same actual purchase snapshots
// used by the full-game audit. The two arms pay the same amount to isolate mechanics.
'use strict';
const assert=require('node:assert/strict');
const {play,profiles,sim}=require('./audit.cjs');
const purchases=[];
const run=play({...profiles[0],capture:(p,s,progress)=>purchases.push([p,s,progress])});
const roles=sim.perks.filter(p=>p.rank);
assert.equal(roles.length,20);
assert.equal(new Set(roles.map(p=>p.key)).size,20);
assert.equal(purchases.length,roles.length);
assert(Math.abs(run.metrics.seconds-36000)<=1200);
assert(!run.metrics.starved);
assert(run.metrics.seconds-run.metrics.maxedAt>=300);
for(const [p,s,progress] of purchases){
  const i=p.tool;
  assert.equal(p.tier,s.tier+s.world,p.key);
  assert.equal(s[p.key],true);
  const before=sim.loadState({...s,[p.key]:false,cash:p.cost-1n});
  assert(!sim.buyAbility(p));
  before.cash++;
  assert(sim.buyAbility(p));
  assert.equal(before.cash,0n);
  assert(!sim.buyAbility(p));
  const rich={...s,done:0,[p.key]:false,cash:10n**30n};
  if(p.rank===1){
    // Even unlimited funds and a maxed roster cannot buy a specialty on hire.
    assert.equal(p.tier,i+2);
    for(let k=i;k<p.tier;k++){
      sim.loadState({...rich,tier:Math.min(k,9),world:Math.max(0,k-9),done:0});
      assert(!sim.buyAbility(p),p.key+' too early');
    }
    if(!s.world){
      sim.loadState({...rich,['rank'+s.tier]:1,done:0});
      assert(!sim.buyAbility(p),p.key+' on arrival');
    }
  }else{
    sim.loadState({...rich,world:s.world-1,done:0});
    assert(!sim.buyAbility(p));
    sim.loadState({...rich,['rank'+i]:19,done:s.done});
    assert(!sim.buyAbility(p),p.key+' at level 19');
  }
  if(p.at){
    sim.loadState({...rich,done:sim.target(9,s.world)/100*p.at-1});
    assert(!sim.buyAbility(p),p.key+' before checkpoint');
  }
  if(i!==s.tier){
    sim.loadState({...rich,solo:true,done:s.done});
    assert(!sim.buyAbility(p),p.key+' on standby');
  }
  // Compare the next relevant operation. Keep daily controls (e.g. cloud)
  // identical, and don't assign any benefit to the wallet reservation itself.
  function probe(enabled){
    const g=sim.loadState({...s,[p.key]:enabled},p.key);
    const crew=sim.crewStats();
    const money=crew.pay;
    switch(p.key){
      case 'orders':case 'route':return Number(money);
      case 'tests':return -Number(sim.upgradeCost(g.tier));
      case 'inventory':return sim.production();
      case 'index':return enabled?s.done:progress;
      case 'review':case 'mergeQueue':return -sim.reviewPercent();
      case 'resupply':return sim.warpLimit();
      case 'shards':return sim.batchQuote(crew.people).seconds;
      case 'overflowRoute':return sim.cloudQuote(crew).seconds;
      case 'library':{
        const start=g.done;
        for(let j=0;j<6000&&g.done<sim.target(9)/100*47;j++)sim.workTick(-Infinity,crew);
        const prior=g.done;
        assert(sim.buildPlan('relay'));
        assert(prior>=start);
        return g.done-prior;
      }
      case 'kvPool':
        for(let j=0;j<600;j++)sim.workTick(-Infinity,crew);
        return g.contextTokens;
    }
    // Run the current assignment without buying any further upgrades.
    // In this probe a skipped purchase is fully paid but has no effect.
    let ticks=0;
    while(!sim.ready()&&ticks<10000){
      sim.workTick(-Infinity,crew);
      ticks++;
    }
    assert(sim.ready());
    return -ticks;
  }
  const off=probe(false),on=probe(true);
  assert(on>off,p.key+' failed: '+off+' -> '+on);
  console.log(p.key,'stage',p.tier,'off/on',off,on);
}
for(let w=1;w<=12;w++){
  assert(Number.isSafeInteger(sim.target(9,w)));
  assert(Number.isSafeInteger(sim.target(9,w)/1000));
}
// A bulk offline award must be bit-for-bit equal to half as much online time,
// including checkpoints crossed by earlier rewards and starved teams.
let checks=0;
for(const [p,seed] of purchases){
  for(const ticks of [50,60,181,600,3600]){
    const g=sim.loadState(seed),crew=sim.crewStats();
    for(let j=0;j<ticks;j++)sim.workTick(-Infinity,crew);
    const asleep=sim.loadState(seed);
    sim.settleAway(2000*ticks);
    assert.deepEqual(asleep,g,p.key+' offline ticks '+ticks);
    checks++;
  }
}
console.log('PASS: 20 role gates, purchase-time effects and '+checks+' half-speed offline comparisons');
