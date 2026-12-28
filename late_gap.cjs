// node late_gap.cjs [--json]
// Compare matched runs from station 5 and incident choices from the Klaude unlock.
// Times are simulated seconds. No saved game or external dependencies are used.
'use strict';
const assert=require('node:assert/strict');
// Keep each route's input handlers and simulated clock independent.
function makeAudit(){
  const file=require.resolve('./audit.cjs');
  delete require.cache[file];
  return require(file);
}

function gaps(start,end,times){
  const unique=[...new Set(times)].sort((a,b)=>a-b);
  const boundaries=[start,...unique,end];
  const spans=boundaries.slice(1).map((t,i)=>t-boundaries[i]);
  return {visits:unique.length,max:Math.max(...spans),tail:spans.at(-1)};
}

function measure(name,profile,options={}){
  const {sim,play,profiles,nodes,seconds}=makeAudit();
  const policy=options.incidents;
  const mode={...profiles.find(p=>p.name===profile)};
  const {reset}=sim;
  const press=nodes.code.onclick;
  const activity=Array.from({length:13},()=>({
    times:[],checks:0,taps:0,afterCap:0,afterCapWork:0,tickets:0,bursts:0,warps:0,
    manual:0,delegated:0
  }));
  let g;
  sim.reset=stats=>g=reset(stats);
  // The hands profile also uses auto mode. Switch explicitly for the pair run.
  if(options.pair){
    const idle=nodes.idle.onclick,deliver=nodes.acquire.onclick;
    nodes.idle.onclick=e=>{if(g.world<5)idle(e)};
    nodes.acquire.onclick=e=>{
      deliver(e);
      if(g.world===5)nodes.pair.onclick({});
    };
  }
  nodes.code.onclick=e=>{
    if(g.tier<9||(!policy&&g.world<5))return press(e);
    // Keep the same 500 ms click slots and check-in clock in all three runs.
    // A player relying on Continue stops clicking when the queue empties.
    if(policy&&policy!=='continue')return;
    const pending=policy&&!sim.ready()?sim.incidentQuote().available:0;
    if(policy&&!pending)return;
    const after=g.reasonSteps>=50;
    if(options.noTaps||(options.stopAtCap&&after))return;
    const row=activity[g.world],before=g.done;
    if(!press(e))return;
    row.taps++;
    if(pending&&sim.incidentQuote().available<pending)row.delegated++;
    if(after)row.afterCap++;
    if(g.done>before){
      row.times.push(seconds());
      if(after)row.afterCapWork++;
    }
  };
  // audit visits the lead once per check-in, after tuning and before upgrades.
  // Count only actions that actually change state. Do not credit automatic work.
  mode.onVisit=()=>{
    if(g.tier===9&&policy==='manual'&&!sim.ready()){
      const row=activity[g.world];
      const count=sim.incidentQuote().available;
      assert(Number.isInteger(count)&&count>=0&&count<=3);
      for(let n=0;n<count&&!sim.ready();n++){
        const {available,correct,seconds:reward}=sim.incidentQuote();
        assert.equal(available,count-n);
        assert(Number.isInteger(correct)&&correct>=0&&correct<=2);
        assert(Number.isFinite(reward)&&reward>0);
        const before=g.done;
        assert.equal(sim.resolveIncident(correct),true);
        assert(g.done>before,'correct diagnosis did not advance work');
        row.manual++;
        row.times.push(seconds());
      }
    }
    if(g.world>=5){
      const row=activity[g.world];
      row.checks++;
      const use=(id,key,metric)=>{
        const before=g[key],done=g.done;
        nodes[id].onclick({});
        if(g[key]===before){
          assert.equal(id,'actionGo',id+' unexpectedly unavailable');
          return;
        }
        assert(g[key]>before&&g.done>done,id+' did not advance the project');
        row[metric]+=g[key]-before;
        row.times.push(seconds());
      };
      if(options.boost){
        while(!sim.ready()&&g.charge>=25)use('burst','compiles','bursts');
        while(!sim.ready()&&g.tech===10&&g.free>=60000&&g.warps<sim.warpLimit())
          use('warp','warps','warps');
      }
      if(options.tickets&&g.tech===10&&!sim.ready())use('actionGo','tickets','tickets');
    }
  };
  const {metrics,stages,events}=play(mode,'',true);
  assert.equal(stages.length,22,name+' did not finish');
  assert.equal(metrics.starved,0,name+' ran out of supply');
  assert(metrics.maxedAt,name+' missed a permanent upgrade');
  const deliveries=events.filter(([,key])=>key==='acquire').map(([ms])=>ms/1000);
  const purchases=events.filter(([,key])=>!['code','idle','acquire','pack'].includes(key))
    .map(([ms])=>ms/1000);
  const rows=stages.slice(9).map(({stage,duration,visits})=>{
    const world=stage-9,start=deliveries[stage-1],end=deliveries[stage];
    const {times,checks,...actions}=activity[world];
    assert.equal(end-start,duration);
    if(world>=5)assert.equal(checks,visits,name+' visit hook drifted');
    const bought=purchases.filter(t=>t>start&&t<=end);
    return {world,start,duration,purchases:gaps(start,end,bought),
      inputs:gaps(start,end,[...bought,...times]),...actions};
  });
  const late=rows.filter(row=>row.world>=5);
  if(policy){
    const sum=key=>rows.reduce((total,row)=>total+row[key],0);
    return {name,unlock:rows[0].start,finish:metrics.seconds,fromUnlock:metrics.seconds-rows[0].start,
      fromStation5:metrics.seconds-late[0].start,taps:sum('taps'),manual:sum('manual'),
      delegated:sum('delegated'),maxInputGap:Math.max(...rows.map(r=>r.inputs.max)),rows};
  }
  const total=key=>late.reduce((sum,row)=>sum+row[key],0);
  return {name,finish:metrics.seconds,unlock:rows[0].start,station5:late[0].start,
    remaining:metrics.seconds-late[0].start,maxBuyGap:Math.max(...late.map(r=>r.purchases.max)),
    maxInputGap:Math.max(...late.map(r=>r.inputs.max)),taps:total('taps'),afterCap:total('afterCap'),
    afterCapWork:total('afterCapWork'),tickets:total('tickets'),bursts:total('bursts'),
    warps:total('warps'),rows};
}

const runs=[
  measure('idle','idle'),
  measure('idle+tickets','idle',{tickets:true}),
  measure('hands','hands'),
  measure('hands:noTaps','hands',{noTaps:true}),
  measure('hands:stopAtCap','hands',{stopAtCap:true}),
  measure('hands+tickets','hands',{tickets:true}),
  measure('hands+all','hands',{tickets:true,boost:true}),
  measure('pair+all','hands',{tickets:true,boost:true,pair:true}),
  measure('infrequent','awayFromKeyboard')
];
const [idle,idleJobs,hands,noTaps,stop,handsJobs,all,pair]=runs;
assert.equal(idle.station5,idleJobs.station5);
for(const run of [noTaps,stop,handsJobs,all,pair])assert.equal(run.station5,hands.station5);
assert.equal(stop.afterCap,0);
assert.equal(noTaps.taps,0);
for(const [base,jobs] of [[idle,idleJobs],[hands,handsJobs]]){
  assert(jobs.rows.slice(5).every(r=>r.tickets>0));
  assert(jobs.finish<base.finish,base.name+' tickets no longer save time');
}
assert(pair.bursts>0&&pair.warps>0);
const saved={
  idleTickets:idle.finish-idleJobs.finish,
  handsTaps:noTaps.finish-hands.finish,
  handsTapsAfterCap:stop.finish-hands.finish,
  handsTickets:hands.finish-handsJobs.finish,
  manualBoosts:handsJobs.finish-all.finish,
  switchingToPair:all.finish-pair.finish
};
// Same hands opening, then no tickets or manual boosts. This isolates the three
// available ways to play incidents. Continue also earns ordinary tap rewards.
const incidents=['none','manual','continue'].map(incidents=>
  measure(incidents,'hands',{incidents})).filter(Boolean);
if(incidents.length){
  const [none,manual,ai]=incidents;
  assert.equal(incidents.length,3);
  for(const r of incidents)assert.equal(r.unlock,hands.unlock);
  assert.equal(none.manual+none.taps+manual.taps+ai.manual,0);
  assert(manual.manual>0&&ai.delegated>0,'no incidents resolved');
  saved.manualVsNone=none.finish-manual.finish;
  saved.continueVsNone=none.finish-ai.finish;
  saved.manualVsContinue=ai.finish-manual.finish;
  assert(saved.manualVsContinue>0,'manual diagnosis should beat delegation');
  assert(manual.maxInputGap<=90&&ai.maxInputGap<=90,'inactive interval exceeds a work cycle');
  assert(saved.handsTapsAfterCap>0,'Continue stopped helping after reasoning reached its cap');
  assert(saved.manualVsNone>0&&saved.continueVsNone>0,'incident route has no net benefit');
}
if(process.argv.includes('--json')){
  console.log(JSON.stringify({runs,saved,incidents}));
}else{
  console.log('Seconds. Matched changes start at station 5. hands = auto + 6 taps/30s.');
  console.log('Buy gaps count permanent upgrades. Input gaps also count direct progress actions.');
  console.table(runs.map(({rows,...summary})=>summary));
  console.log('Net seconds saved (negative means slower)',saved);
  console.table(idle.rows.map((r,i)=>({
    station:r.world||'Klaude',idle:r.duration,idleBuyGap:r.purchases.max,idleTail:r.purchases.tail,
    hands:hands.rows[i].duration,handsBuyGap:hands.rows[i].purchases.max,
    handsTail:hands.rows[i].purchases.tail,withTickets:handsJobs.rows[i].duration,
    withTicketsGap:handsJobs.rows[i].inputs.max
  })));
  if(incidents.length){
    console.log('From Klaude: no action, correct diagnosis, or Continue while a case is open.');
    console.table(incidents.map(({rows,...summary})=>summary));
    const [none,manual,ai]=incidents;
    console.table(none.rows.map((r,i)=>({
      station:r.world||'Klaude',none:r.duration,manual:manual.rows[i].duration,ai:ai.rows[i].duration,
      noneGap:r.inputs.max,manualGap:manual.rows[i].inputs.max,aiGap:ai.rows[i].inputs.max,
      manualSolved:manual.rows[i].manual,aiSolved:ai.rows[i].delegated
    })));
  }
}
