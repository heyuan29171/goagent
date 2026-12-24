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
for(const file of ['lab.js','game.js'])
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
