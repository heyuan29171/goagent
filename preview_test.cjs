'use strict';
// Exercise the displayed quotes and their real actions with a stationary clock.
const assert=require('node:assert/strict');
const test=require('node:test');
const fs=require('node:fs'),path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,file),'utf8');
const code=[...read('index.html').matchAll(/<script src="([\w.-]+\.js)"/g)].map(m=>read(m[1])).join('\n');
const noop=()=>{};
function element(){
  const classes=new Set(),parts={};
  return {children:[],get childElementCount(){return this.children.length},
    append(child){this.children.push(child)},querySelector:k=>parts[k]??=element(),
    scrollIntoView:noop,style:{setProperty:noop},classes,
    classList:{add:k=>classes.add(k),remove:k=>classes.delete(k),toggle:(k,on)=>on?classes.add(k):classes.delete(k)}};
}
const nodes={},get=id=>nodes[id]??=element(),text=id=>get(id).textContent;
const dom={body:element(),getElementById:get,createElement:element};
const sim=new Function('document','performance','matchMedia','setInterval','setTimeout','clearTimeout','localStorage',code+`
showTeam=renderEngineering=renderResearch=showChat=()=>{};
return {draw,clickPay,packSize,dps,production,buySource,sources,renderSources,crewStats,compileBatch,reasoningStep,
  target,reviewGoal,ticketThreshold,buyAbility,rolePreview,perks,compileSeconds,compileLimit,tune,
  seed(extra,tab){
    currentTab=tab;
    g={...initial,reduced:true,clicks:1,level:2,ai:true,agent:true,rank0:1,...extra};
    draw();
    return g;
  }}
`)(dom,{now:()=>0},()=>({matches:true}),noop,noop,noop,{getItem:()=>null,setItem:noop});
const space={tier:9,rank9:15,gateway:true,world:5,launched:true,tech:10,factory:4,orbit:2,cash:10n**30n};
const role=key=>sim.perks.find(p=>p.key===key);

test('guide highlights a pack only once the actual ten-second supply is affordable',()=>{
  for(const rank0 of [1,2,5]){
    const g=sim.seed({rank0,cash:BigInt(10*rank0-1)},'fuel');
    assert(text('hint').includes(sim.packSize()+' 元'));
    assert(get('code').classes.has('suggested'));
    assert(!get('pack').classes.has('suggested'));
    g.cash++;
    sim.draw();
    assert(get('pack').classes.has('suggested'));
    assert(!get('pack').disabled);
    get('pack').onclick();
    assert.equal(g.cash,0n);
    assert.equal(g.tokens,10*rank0);
  }
});
test('rebirth previews include model bonuses',()=>{
  sim.seed({clicks:0,level:0,agent:false,ai:false,rank0:0,epoch:4,distill:3},'shop');
  assert(text('hint').includes(sim.clickPay()+' 元'));
  sim.seed({agent:false,rank0:0,epoch:4,inference:3},'shop');
  assert(text('agentHint').includes(sim.dps(0,1)+' DPS'));
});
test('first factory quote gives actual output and remaining shortage',()=>{
  for(const quant of [0,1,5]){
    sim.seed({rank0:4,cash:60n,quant,epoch:4},'fuel');
    const hint=text('hint');
    assert(sim.buySource(sim.sources[0]));
    assert(hint.includes(sim.production()+' Token'));
    assert(hint.includes('还差 '+(sim.crewStats().people-sim.production())));
  }
});
test('passive source previews include rounding and the inventory bonus cap',()=>{
  for(const quant of [0,1,6])for(const inventory of [true,false]){
    if(!quant&&!inventory)continue;
    for(const [k,s] of sim.sources.entries()){
      if(s.event)continue;
      for(const lv of [0,1,2,3]){
        const g=sim.seed({...space,rank0:20,rank1:20,rank2:20,rank3:20,rank4:20,rank7:20,
          quant,epoch:4,inventory,solar:2,farm:2,orbit:0,[s.id]:lv},'fuel');
        const before=sim.production();
        sim.renderSources();
        assert.equal(sim.production(),before);
        const card=get('sources').children[k],label=card.querySelector('b').textContent;
        assert(!card.querySelector('button').disabled,s.id+lv);
        assert(sim.buySource(s));
        assert(label.includes('+'+(sim.production()-before)+' Token'),s.id+' '+label);
      }
    }
  }
});
test('split preview uses the managed pair of compilations, even when bought in pair mode',()=>{
  for(const rank6 of [20,30])for(const idle of [false,true]){
    const g=sim.seed({...space,rank6,idle,charge:50},'shop');
    const p=role('split'),preview=sim.rolePreview(p);
    assert(sim.buyAbility(p));
    g.idle=true;
    const live=sim.crewStats();
    sim.compileBatch(live,2,0);
    const [pair,manual]=preview.match(/\d+(?:\.\d+)?/g).map(Number);
    assert.equal(g.done,Math.floor(pair*live.work),preview);
    g.idle=false;
    assert.equal(manual,sim.compileSeconds());
  }
});
test('reason preview includes the senior bonus for both ways to use the five triggers',()=>{
  for(const rank5 of [20,30])for(const manual of [false,true]){
    const g=sim.seed({...space,rank5},'shop');
    const p=role('reason'),preview=sim.rolePreview(p);
    assert(sim.buyAbility(p));
    for(let i=0;i<50;i+=manual?1:10)sim.reasoningStep(manual?1:10);
    const pct=g.done/(sim.target(9)/100);
    assert(preview.includes(pct+'%'),preview);
  }
});
test('extract preview follows the current campaign',()=>{
  sim.seed({tier:3,rank3:10,workers:true},'shop');
  assert.match(sim.rolePreview(role('extract')),/预编译/);
  sim.seed({...space,rank1:20},'shop');
  assert.doesNotMatch(sim.rolePreview(role('extract')),/预编译/);
  assert.match(sim.rolePreview(role('extract')),/压缩|溢出/);
});
test('manual compilation spends one charge block and advertises the real capacity',()=>{
  const g=sim.seed({...space,rank6:20,split:true,charge:50},'shop');
  assert.match(text('toolState'),/50\/50/);
  assert.doesNotMatch(text('burst'),/×2/);
  assert(text('burst').includes(sim.compileSeconds()+' 秒'));
  get('burst').onclick();
  assert.equal(g.charge,25);
  assert.equal(g.compiles,1);
  assert.match(text('toolState'),/25\/50/);
  get('burst').onclick();
  assert.equal(g.charge,0);
  assert.match(text('burst'),/0\/50/);
});
test('fourth compilation previews the additional recovery, not additional pay',()=>{
  const g=sim.seed({...space,rank2:30,snapshot:true,compiles:3,charge:25},'shop');
  const before=text('burst'),live=sim.crewStats(),cash=g.cash;
  get('burst').onclick();
  const seconds=sim.compileSeconds()+6;
  assert(before.includes(seconds+' '),before);
  assert.equal(g.done,Math.floor(seconds*live.work));
  assert.equal(g.cash-cash,BigInt(sim.compileSeconds()*4)*live.pay/4n);
});
test('last ticket follows the current review threshold and no tickets are offered after 18',()=>{
  const g=sim.seed({...space,world:11,review:true,mergeQueue:true,rank9:40,tickets:17},'shop');
  assert.equal(sim.ticketThreshold(18),89);
  assert.match(text('hint'),/89%/);
  g.tickets=18;
  g.done=sim.target(9)/100*89.25;
  sim.draw();
  assert.match(text('hint'),/清空|已交|已完成/);
});
test('last ticket keeps disabled controls in place, including at the final station',()=>{
  for(const world of [5,12]){
    const g=sim.seed({...space,world,free:40000,tickets:15,charge:25},'shop');
    g.done=sim.reviewGoal(sim.target(9))-1;
    sim.draw();
    assert(!get('actionGo').disabled);
    get('actionGo').onclick();
    assert.equal(g.free,20000);
    assert(!get('nextAction').hidden);
    for(const id of ['actionGo','burst','warp']){
      assert(!get(id).hidden&&get(id).disabled,id);
      get(id).onclick();
    }
    assert.deepEqual([g.free,g.tickets,g.world,g.charge,g.victory],[20000,16,world,25,false]);
    if(world===12){
      assert.match(text('hint'),/征服宇宙/);
      assert.doesNotMatch(text('upgradeInfo'),/下一站/);
    }
    get('acquire').onclick();
    if(world===5){
      assert.equal(g.world,6);
      assert.match(text('actionInfo'),/0\/18/);
    }else assert.equal(g.victory,true);
  }
});
test('warp stays visible across the last training level',()=>{
  sim.seed({...space,tech:9,free:100000},'shop');
  assert(!get('warp').hidden&&get('warp').disabled);
  assert(sim.tune());
  sim.draw();
  assert(!get('warp').hidden&&!get('warp').disabled);
});
