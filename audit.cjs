// Run with node audit.cjs. No saves, game files or prices are modified.
'use strict';
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const read=file=>fs.readFileSync(path.join(__dirname,file),'utf8');
const code=[...read('index.html').matchAll(/<script src="([\w.-]+\.js)"/g)].map(m=>read(m[1])).join('\n');
const el={append(){},scrollIntoView(){},classList:{toggle(){},add(){},remove(){}},style:{setProperty(){}},getBoundingClientRect(){return {}}};
const dom={body:el,getElementById:id=>nodes[id]??={...el},createElement:()=>({})};
const nodes={};
let now=0;
const noop=()=>{};
// Stub drawing before resumeGame as well, so a populated save needs no browser DOM.
const load=new Function('document','performance','matchMedia','setInterval','setTimeout','clearTimeout','localStorage',
  '"use strict";\ndraw=()=>{recent.length=0};\n'+code+`
let usage,compiling=false;
const compile=compileBatch,earn=earnTokens;
// Suppress the reserve for a paid-but-inactive role in isolated probes.
let paidRole;
const gate=prerequisite;
prerequisite=p=>paidRole&&p.key===paidRole?"paid":gate(p);
compileBatch=(...args)=>{
  compiling=true;
  try{return compile(...args)}finally{compiling=false}
};
earnTokens=amount=>{
  const before=g.contextTokens;
  const gain=earn(amount);
  if(compiling&&amount){
    usage.recycles++;
    usage.recovered+=gain;
    usage.compressed+=g.contextTokens-before;
    usage.lost+=amount-gain-(g.contextTokens-before);
  }
  return gain;
};
return {incidentQuote,resolveIncident,incidentCase,netFiveSeconds,pack,tokenReserve,capacity,plans,buildPlan,planTotal,sources,perks,prerequisite,target,reviewPercent,cloudQuote,batchQuote,trainingPrice,workTick,warpLimit,contextLimit,canaryPercent,autoBatchSize,shardPercent,libraryPermille,retrySeconds,
  loadState:(s,key)=>{paidRole=key;return g={...s}},manualAction,crewStats,production,ready,rankReady,fee,packSize,
  affordable,buyAbility,canBuySource,buySource,upgrade,upgradeCost,participating,
  minRank,canTune,tune,finished,stage,quote,tick,settleAway,trainModel,samples,studyTime,
  dps,validModel,canEarlyRebirth,rebirthState,earlyRun,workRate,state:()=>g,
  reset(stats){paidRole=undefined;usage=stats;g={...initial,reduced:true};lastManual=-Infinity;next=1000;recent.length=0;return g}}
`);
const sim=load(dom,{now:()=>now},()=>({matches:true}),noop,noop,noop,{getItem:()=>null,setItem:noop});
// Exercise the game's save parser in a separate instance, with no elapsed away time.
function restore(snapshot){
  const elements={};
  const document={...dom,getElementById:id=>elements[id]??={...el}};
  const json=JSON.stringify({...snapshot,cash:String(snapshot.cash),savedAt:0});
  return load(document,{now:()=>0},()=>({matches:true}),noop,noop,noop,{getItem:()=>json,setItem:noop}).state();
}
function play(mode,omit='',record=false){
  now=0;
  const usage={roles:[],keys:0,cache:0,recycles:0,recovered:0,compressed:0,lost:0,builds:[]};
  const g=sim.reset(usage),events=[],buys={},stages=[],seen={},metrics={starved:0,work:0,presses:0,seconds:0,usage};
  const mark=(key,amount=1)=>{buys[key]=(buys[key]||0)+amount};
  function event(key){
    if(record)events.push([now,key,String(g.cash),g.free,g.done,g.tokens,sim.crewStats().work,g.prep]);
  }
  function press(id){
    const bonus=g.bonus;
    nodes[id].onclick({});
    if(id==='code'){
      metrics.presses++;
      if(g.keys)usage.keys++;
      if(g.cache&&g.bonus>bonus)usage.cache++;
    }
    else mark(id);
    event(id);
  }
  function step(ms){
    if(mode.timing&&g.world&&ms>1000){
      for(let i=0;i<ms;i+=1000)step(Math.min(ms-i,1000));
      return;
    }
    if(mode.timing&&g.world&&sim.ready())metrics.waiting=(metrics.waiting||0)+ms/1000;
    now+=ms;
    sim.tick();
    if(g.cash<0n||g.free<0||g.tokens<0||!Number.isSafeInteger(g.done))throw Error('invalid state');
  }
  // No starting wallet, free production or unearned ranks.
  function earn(n){
    while(g.cash<n){step(500);press('code')}
  }
  function source(s){
    if(!sim.buySource(s))throw Error(s.id);
    mark(s.id);event(s.id);
  }
  if(mode.startState)Object.assign(g,mode.startState);
  mode.onStart?.(g);
  if(!g.agent){
    for(const [id,cost] of [['plugin',10],['plugin',30],['ai',90],['agent',240],['pack',10]]){
      earn(cost);press(id);
    }
    while(g.cash<60n)step(1000);
    if(omit!=='factory')source(sim.sources[0]);
  }
  const townEnd=()=>!g.world&&g.tier<9;
  let stageStart=now,visits=0,firstRank=null,lastRank=null,lastPurchase=now;
  let boughtAt=now;
  metrics.longestGap=0;
  const maxed=()=>g.level===3&&g.tech===10&&sim.sources.every(s=>g[s.id]===4)
    &&sim.planTotal()===42&&sim.perks.every(p=>g[p.key])&&sim.crewStats().people===400;
  const {town,space,taps}=mode;
  while(!sim.finished()&&now<140000000){
    const wait=g.world?space:town;
    const work=g.worked;
    // Click briefly at check-in; the remaining interval is hands-off.
    for(let n=0;n<taps;n++){step(500);press('code')}
    for(let s=taps/2;s<wait;s+=30)step(Math.min(30,wait-s)*1000);
    metrics.work+=g.worked-work;
    if(g.worked===work)metrics.starved+=wait;
    visits++;
    if(g.tier>=3&&!g.idle)press('idle');
    const wallet=g.cash;
    if(g.level<3&&omit!=='plugin3'&&g.cash>=90n)press('plugin');
    for(const p of sim.perks){
      if(g[p.key]||omit===p.key||sim.prerequisite(p))continue;
      const pay=sim.crewStats().pay;
      const before=g.cash,progress=g.done;
      if(!sim.buyAbility(p))continue;
      if(p.rank&&mode.capture)mode.capture(p,{...g},progress);
      if(p.rank)usage.roles.push({key:p.key,stage:sim.stage(),owner:p.tool,level:g['rank'+p.tool],
        elapsed:(now-stageStart)/1000,at:Math.round(100*progress/sim.target(g.tier)),price:String(p.cost),
        incomeSeconds:Math.round(Number(p.cost)/Number(pay)),balanceSeconds:Math.round(Number(before)/Number(pay)),
        payGain:Math.round(100*Number(sim.crewStats().pay-pay)/Number(pay))});
      mark(p.key);
      event('buy-'+p.key);
    }
    for(const s of sim.sources){
      if(omit===s.id)continue;
      while(omit!==s.id+':'+(g[s.id]+1)&&sim.canBuySource(s))source(s);
    }
    if(sim.production()<sim.crewStats().people&&g.free+g.tokens<sim.crewStats().people&&g.cash>=sim.packSize())press('pack');
    while(g.tech<mode.tech&&sim.tune()){mark('train');event('train')}
    if(mode.onVisit)mode.onVisit(g);
    for(let i=g.tier;i>=0;i--){
      if(!sim.participating(i))continue;
      const cap=omit==='rank'+i?sim.minRank(i):40;
      while(g['rank'+i]<cap){
        if(sim.ready()&&sim.rankReady())break;
        if(!sim.upgrade(i,1))break;
        if(i===g.tier){
          firstRank??=(now-stageStart)/1000;
          lastRank=(now-stageStart)/1000;
        }
        mark('rank'+i);event('rank'+i);
      }
    }
    if(g.world>=6){
      const choices=sim.plans.map(([key])=>key).filter(k=>omit!==k&&g[k]<14);
      while(choices.length&&sim.planTotal()<(mode.limit??42)){
        choices.sort((a,b)=>(a===mode.first?-1:g[a])-(b===mode.first?-1:g[b]));
        if(!sim.buildPlan(choices[0]))break;
        usage.builds.push(now/1000);
        mark(choices[0]);event("plan-"+choices[0]);
        if(g[choices[0]]===14)choices.shift();
      }
    }
    if(g.cash<wallet){
      metrics.longestGap=Math.max(metrics.longestGap,(now-boughtAt)/1000);
      lastPurchase=boughtAt=now;
    }
    if(!metrics.maxedAt&&maxed()){
      metrics.maxedAt=now/1000;
      metrics.maxedWorld=g.world;
    }
    if(sim.ready()&&sim.rankReady()&&(!townEnd()||g.cash>=sim.fee(g.tier))){
      const prior=sim.stage();
      const prep=g.prep;
      if(prep)metrics.prepared=(metrics.prepared||0)+1;
      stages.push({stage:prior,duration:(now-stageStart)/1000,firstRank,lastRank,rank:g['rank'+g.tier],visits,tail:(now-lastPurchase)/1000});
      press('acquire');
      mode.onAcquire?.(g);
      assert(sim.finished()||sim.stage()===prior+1);
      assert.equal(g.prep,0);
      if(prep)assert(g.done>=prep);
      stageStart=lastPurchase=now;visits=0;firstRank=lastRank=null;
      if(!g.world){
        let wallet=g.cash,rank=1;
        while(rank<40&&wallet>=sim.upgradeCost(g.tier,rank))wallet-=sim.upgradeCost(g.tier,rank++);
        seen[g.tier]=rank;
      }
    }
  }
  metrics.seconds=sim.finished()?now/1000:null;
  metrics.longestGap=Math.max(metrics.longestGap,(now-boughtAt)/1000);
  return {metrics,buys,stages,seen,events,stopped:sim.stage()};
}
const profiles=[
  {name:'idle',town:15,space:60,taps:0,tech:10},
  {name:'hands',town:10,space:30,taps:6,tech:10},
  {name:'awayFromKeyboard',town:60,space:300,taps:0,tech:10}
];
if(require.main!==module){
  module.exports={profiles,sim,play,nodes,restore,seconds:()=>now/1000,tickAt(ms){now=ms;sim.tick()}};
}else if(process.argv.includes('--plans')){
  for(const mode of profiles){
    for(const first of [undefined,'relay','incremental','mesh']){
      const full=play({...mode,first,timing:true}).metrics;
      const last=play({...mode,first,timing:true,limit:41}).metrics;
      assert(full.maxedAt&&full.seconds&&last.seconds);
      console.log(mode.name,first||'balanced',full.seconds,full.longestGap,
        'last blueprint work saved',last.seconds-full.seconds+full.waiting-last.waiting);
    }
  }
}else if(process.argv.includes('--timing')){
  for(const period of [240,300,360]){
    const mode={...profiles[2],timing:true,space:period};
    const run=key=>{
      const {metrics,stages}=play(mode,key);
      const town=stages.slice(0,10).reduce((sum,stage)=>sum+stage.duration,0);
      return [metrics.seconds,town,metrics.seconds-town-metrics.waiting-66,metrics.waiting];
    };
    const base=run('');
    console.log('period, key, total, town, space work, waiting');
    console.log(period,'base',...base);
    for(const key of ['server','solar','recycle','incremental','rank3','rank6']){
      console.log(period,key,...run(key).map((n,i)=>n-base[i]));
    }
  }
}else if(process.argv.includes('--trace')){
  console.log(JSON.stringify(play(profiles[0],'',true)));
}else if(process.argv.includes('--sweep')){
  for(const town of [8,12,15,20,30]){
    const profile={town,space:60,tech:10,taps:6};
    const base=play(profile);
    const deltas={};
    for(const id of ['plugin3','keys','cache','recycle','solar','orbit','rank5']){
      const test=play(profile,id);
      assert(test.metrics.seconds);
      deltas[id]=test.metrics.seconds-base.metrics.seconds;
    }
    console.log(town,JSON.stringify(deltas));
  }
}else{
  for(const mode of profiles){
    const base=play(mode);
    assert.equal(base.stages.length,22);
    assert.equal(base.metrics.usage.roles.length,20);
    assert.equal(base.metrics.starved,0);
    if(mode.name==='idle')assert(Math.abs(base.metrics.seconds-36000)<=1200);
    assert(base.metrics.maxedAt>0);
    assert.equal(base.metrics.maxedWorld,12);
    assert(base.metrics.seconds-base.metrics.maxedAt<=1800);
    assert(base.metrics.longestGap<=1800);
    const buildTimes=base.metrics.usage.builds;
    assert.equal(buildTimes.length,42);
    const gaps=buildTimes.slice(1).map((t,i)=>t-buildTimes[i]);
    console.log('ENGINEERING',mode.name,'longest gap',Math.max(...gaps),'simultaneous',gaps.filter(x=>x===0).length);
    console.log('AFTER_MAX',mode.name,base.metrics.seconds-base.metrics.maxedAt);
    console.log('BASE',mode.name,JSON.stringify(base.metrics),JSON.stringify(base.seen),JSON.stringify(base.buys));
    console.log('TOWN',mode.name,base.stages.slice(0,10).map(s=>[s.duration,s.firstRank,s.lastRank].join('/')).join(' '));
    console.log('SPACE',mode.name,base.stages.slice(10).map(s=>s.duration).join(' '));
    console.log('NO_CASH_PURCHASE_AT_END',mode.name,base.stages.slice(10).map(s=>s.tail).join(' '));
    if(process.argv.includes('--baseline'))continue;
    const delta=(key,tech=10)=>{
      const r=play({...mode,tech},key);
      return r.metrics.seconds===null?'timeout@'+r.stopped:r.metrics.seconds-base.metrics.seconds;
    };
    const keys=['plugin3',...sim.plans.map(([key])=>key),...sim.sources.map(s=>s.id),...sim.perks.map(p=>p.key),...Array.from({length:10},(_,i)=>'rank'+i)];
    for(const key of keys){
      const elapsed=delta(key);
      console.log('SKIP',mode.name,key,elapsed);
      if(sim.perks.some(p=>p.rank&&p.key===key)){
        assert(Number.isFinite(elapsed)&&elapsed>0,mode.name+' no net benefit: '+key);
      }
    }
    if(mode.name==='idle'){
      for(const s of sim.sources){
        const caps=[2,3,4].map(k=>delta(s.id+':'+k));
        console.log('CAP',s.id,caps.join(' '));
        assert(caps[0]>caps[1]&&caps[1]>caps[2]&&caps[2]>0,'check '+s.id+' marginal value');
      }
      console.log('TECH',Array.from({length:10},(_,i)=>delta('',i)).join(' '));
    }
  }
}
