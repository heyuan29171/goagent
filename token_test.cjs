'use strict';
// Exercise the real settlement code with a mixed wallet. 'tokens' is prepaid stock,
// 'free' is produced by the player and can be spent on research.
const assert=require('node:assert/strict');
const {sim}=require('./audit.cjs');
const seed=extra=>Object.assign(sim.reset({recycles:0,recovered:0,compressed:0,lost:0}),{
  agent:true,ai:true,factory:4,rank0:8,free:100,cash:1000n
},extra);
{
  const g=seed({});
  const full=sim.crewStats();
  assert.equal(sim.pack(),10);
  assert.equal(g.cash,990n);
  assert.equal(sim.netFiveSeconds(0),0n);
  sim.workTick(1000,full);
  assert.deepEqual([g.free,g.tokens,g.cash],[140,2,1062n]);
  assert.equal(sim.netFiveSeconds(1000),64n);
  sim.workTick(2000,full);
  assert.deepEqual([g.free,g.tokens,g.cash],[174,0,1134n]);
  assert.equal(sim.netFiveSeconds(2000),134n);
  sim.workTick(3000,full);
  assert.deepEqual([g.free,g.tokens,g.cash],[206,0,1206n]);
  assert.equal(sim.netFiveSeconds(5999),206n);
  assert.equal(sim.netFiveSeconds(6000),142n);
  assert.equal(sim.netFiveSeconds(8000),0n);
}
{
  const g=seed({tokens:3200,free:4800});
  sim.settleAway(599999);
  assert.equal(g.tokens,808);
  assert.equal(g.free,4800);
  sim.settleAway(1);
  assert.equal(g.tokens,800);
  sim.settleAway(200000);
  assert.equal(g.tokens,0);
  assert.equal(g.free,4800);
  sim.settleAway(2000);
  assert.equal(g.free,4792);
  assert.equal(sim.netFiveSeconds(0),0n);
}
{
  const g=seed({tier:9,rank9:15,world:7,epoch:1,inference:2,tech:10,orbit:4,inventory:true,gateway:true,
    idle:true,free:60000,rank0:0,rank4:1,tokens:200});
  assert.equal(sim.tokenReserve(16),1200);
  sim.settleAway(2000);
  assert.equal(g.warps,0);
  sim.settleAway(2000);
  assert.equal(g.warps,1);
  assert(g.free>=1200);
}
let comparisons=0;
for(const factory of [0,1,3,4])for(const tokens of [0,1,7,8,9,56,137,800,5000]){
  for(const ticks of [1,2,8,19,60,101,642]){
    const g=seed({factory,tokens,free:factory?32:0});
    const before={...g},full=sim.crewStats();
    for(let n=0;n<ticks;n++)sim.workTick(-Infinity,full);
    const offline=sim.loadState(before);
    sim.settleAway(ticks*2000);
    assert.deepEqual(offline,g,JSON.stringify({factory,tokens,ticks}));
    assert.equal(offline.tokens,Math.max(0,tokens-8*ticks));
    comparisons++;
  }
}
// While paid packs last, full production is available for threshold-based warps,
// overflow, compilation, free batch jobs and training. Compare every field.
for(const tokens of [2,49,50,51,775,5000,50000])for(const ticks of [1,2,49,50,51,60,179,600,2400]){
  const g=seed({tokens,world:8,rank0:10,tier:9,rank9:40,gateway:true,tech:10,
    epoch:1,distill:1,training:2,idle:true,split:true,inventory:true,extract:true,kvPool:true,
    orbit:4,free:60000,rank1:40,rank4:40,rank6:40,recycle:3,solar:4,mesh:4});
  const before={...g},full=sim.crewStats();
  for(let n=0;n<ticks;n++)sim.workTick(-Infinity,full);
  const offline=sim.loadState(before);
  sim.settleAway(ticks*2000);
  assert.deepEqual(offline,g,JSON.stringify({tokens,ticks}));
  comparisons++;
}
console.log('PASS: manual pack priority, exact wage window, research reserve and',comparisons,'offline comparisons');
