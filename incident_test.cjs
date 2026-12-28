// Exercise actual workTick / settleAway, including capped queues and shared reasoning.
'use strict';
const assert=require('node:assert/strict');
const {sim}=require('./audit.cjs');
const seed=(settings={})=>Object.assign(sim.reset({recycles:0,recovered:0,compressed:0,lost:0}),{
  ai:true,agent:true,level:3,rank9:40,rank5:40,tier:9,world:5,launched:true,tech:10,
  gateway:true,cloud:false,idle:true,solar:4,factory:4,free:22000,cash:123456789n
},settings);
let generated=0,comparisons=0;
// Recompute the right answer from just the visible numbers, across the whole campaign.
for(let world=0;world<=12;world++){
  for(let epoch=0;epoch<=6;epoch++){
    const g=seed({world,epoch});
    for(let i=0;i<120;i++){
      g.incidentNo=i;
      const q=sim.incidentQuote();
      const values=q.values.map(x=>parseInt(x,10));
      assert.equal(new Set(values).size,3);
      assert.equal(new Set(q.labels).size,3);
      const expected=[1,5].includes((i+world+epoch)%6)?Math.min(...values):Math.max(...values);
      assert.equal(q.correct,values.indexOf(expected));
      assert.deepEqual(q,sim.incidentQuote());
      assert(q.work>q.delegated&&q.delegated>0&&q.seconds<=24);
      ++generated;
    }
  }
}
for(const world of [0,1,5,9,12]){
  for(const ticks of [1,59,89,90,91,179,180,269,270,540,2500]){
    for(const incidentCharge of [0,17,89,90,269]){
      for(const supply of ['full','prepaid','none']){
        const g=seed({world,incidentCharge,incidentTaps:incidentCharge>=90?4:0,
          solar:supply==='full'?4:0,factory:0,tokens:supply==='prepaid'?80*97:0,free:0});
        const old={...g},crew=sim.crewStats();
        for(let k=0;k<ticks;k++)sim.workTick(-Infinity,crew);
        const offline=sim.loadState(old);
        sim.settleAway(ticks*2000-1);
        sim.settleAway(1);
        assert.deepEqual(offline,g,JSON.stringify({world,ticks,incidentCharge,supply}));
        if(!sim.ready()){
          const worked=supply==='none'?0:supply==='prepaid'?Math.min(ticks,97):ticks;
          assert.equal(g.incidentCharge,Math.min(270,incidentCharge+worked));
        }
        ++comparisons;
      }
    }
  }
}
{
  const g=seed({tier:8,rank8:40,world:0,launched:false});
  assert.equal(sim.incidentQuote().available,0);
  sim.settleAway(360000);
  assert.equal(g.incidentCharge,90);
  assert.equal(sim.resolveIncident(0),false);
}
{
  const g=seed({reason:true,reasonSteps:49,incidentCharge:270,incidentTaps:9});
  const q=sim.incidentQuote(),before={...g};
  assert.equal(q.reasoning,sim.target(9)/1000*18);
  for(const answer of [null,-1,3,undefined,(q.correct+1)%3]){
    assert.equal(sim.resolveIncident(answer),false);
    assert.deepEqual(g,before);
  }
  assert(sim.resolveIncident(q.correct));
  assert.equal(g.done,q.work+q.reasoning);
  assert.equal(g.reasonSteps,50);
  assert.equal(g.incidentTaps,0);
  assert.equal(sim.incidentQuote().reasoning,0);
  for(let i=1;i<3;i++)assert(sim.resolveIncident(sim.incidentQuote().correct));
  assert.equal(g.incidentNo,3);
  assert.equal(g.done,q.work*3+q.reasoning);
  assert.equal(g.incidentCharge,0);
  assert.equal(g.cash,before.cash);
  assert.equal(g.free,before.free);
  assert.equal(sim.resolveIncident(0),false);
  assert.equal(sim.netFiveSeconds(0),0n);
}
for(const world of [0,5,12]){
  const g=seed({world,reason:true,review:true,mergeQueue:true,incidentCharge:270});
  g.done=sim.target(9)/100*sim.reviewPercent()-1;
  assert(sim.resolveIncident(sim.incidentQuote().correct));
  assert.equal(g.done,sim.target(9));
  assert(!sim.finished());
  assert(!sim.resolveIncident(0));
  sim.settleAway(600000);
  assert.equal(g.incidentCharge,180);
  assert.equal(g.world,world);
}
console.log('PASS:',generated,'unique-answer checks,',comparisons,'offline comparisons, reasoning limit, no repeat rewards or auto-travel');
