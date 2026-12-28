"use strict";
// Earned blueprints are derived from delivery history. No timer or claim loop.
const plans=[
  ["relay","\u2601 \u4e91\u7aef\u4e2d\u7ee7","\u6ee1\u989d\u79df\u7528\u6bcf\u6b21\u591a\u63a8\u8fdb 2 \u79d2\uff0c\u79df\u91d1\u4e0d\u53d8\u3002"],
  ["incremental","\u2699 \u589e\u91cf\u7f16\u8bd1","\u590d\u7528\u6784\u5efa\u4ea7\u7269\uff0c\u6bcf\u6b21\u7f16\u8bd1\u591a\u63a8\u8fdb 0.5 \u79d2\u3002"],
  ["mesh","\u2726 \u534f\u4f5c\u7f51\u7edc","\u8001\u52a9\u624b\u6bcf\u4efd\u63a8\u7406\u591a\u5b8c\u6210 15% \u5de5\u4f5c\u91cf\uff0c\u4e0d\u591a\u8017 Token\u3002"]
];
const planSteps=[0,47,65,71,77,83];
const planTotal=()=>g.relay+g.incremental+g.mesh;
function blueprints(){
  if(g.world<6)return 0;
  return Math.max(g.legacyPlans,(g.world-6)*6+planSteps.filter(n=>g.done>=target(9)/100*n).length);
}
function planPrice(key){
  return output(9)*BigInt(900+120*g[key]);
}
function planAvailable(key){
  return g.world>=6&&!finished()&&g[key]<14&&planTotal()<blueprints()&&g.cash>=planPrice(key);
}
function buildPlan(key){
  if(!plans.some(([id])=>id===key)||!planAvailable(key))return false;
  g.cash-=planPrice(key);
  g[key]++;
  if(libraryPermille())advance(target(9)/1000*libraryPermille());
  if(planTotal()===42)advance(target(9)/100*3);
  return true;
}
function bindEngineering(){
  if(typeof window==="undefined")return;
  bindIncident();
  for(const [key,title,note] of plans){
    const row=document.createElement("article");
    row.innerHTML="<div><h3></h3><p></p></div><button></button>";
    row.querySelector("h3").textContent=title;
    row.querySelector("p").textContent=note;
    const btn=row.lastElementChild;
    btn.id="plan-"+key;
    btn.onclick=()=>{
      tick();
      if(!buildPlan(key))return;
      notify(planTotal()===42?"联合验收 · 终章推进 3%":title+" \u00b7 Lv."+g[key]);
      draw();
    };
    $("planRows").append(row);
  }
}
function renderEngineering(){
  if(typeof window==="undefined")return;
  renderIncident();
  const panel=$("engineering");
  setFlag(panel,"hidden",g.world<6||finished());
  if(panel.hidden)return;
  const earned=blueprints(),spent=planTotal(),left=earned-spent;
  const next=planSteps[earned-(g.world-6)*6];
  const hint=earned===42?"\u84dd\u56fe\u5df2\u96c6\u9f50":next==null?"\u4e0b\u4e00\u7ad9\u518d\u5f97 1 \u5f20":"\u4e0b\u4e00\u5f20\u5728 "+next+"%";
  setText($("planCount"),spent+"/42");
  setText($("planHint"),"\u5269\u4f59\u84dd\u56fe "+left+" \u5f20 \u00b7 "+hint+"\u3002\u6bcf\u6b21\u5efa\u8bbe\u7528 1 \u5f20\uff0c\u672a\u7528\u53ef\u7559\u5230\u4e0b\u4e00\u7ad9\u3002");
  setText($("planReward"),spent===42?"✓ 联合验收已完成":"三条路线全部建成，联合验收直接推进终章 3%。");
  for(const [key,title] of plans){
    const btn=$("plan-"+key);
    const level=g[key];
    setText(btn.previousElementSibling.firstElementChild,title+" "+level+"/14");
    setFlag(btn,"disabled",!planAvailable(key));
    setButton(btn,level>=14?"\u6ee1\u7ea7":!left?"\u7b49\u84dd\u56fe":btn.disabled?"\u8d44\u91d1\u4e0d\u8db3":"\u5efa\u8bbe",level>=14?"":fmt(planPrice(key))+" \u5143");
  }
  const jobs=batchQuote(crewStats().people);
  setText($("planStatus"),(g.cloud?"\u6ee1\u79df "+cloudQuote(crewStats()).seconds+" \u79d2":"\u4e91\u7b97\u529b\u5df2\u5173\u95ed")+" \u00b7 \u6bcf\u6b21\u7f16\u8bd1 "+compileSeconds()+" \u79d2 \u00b7 \u672c\u6b21\u63a8\u7406 "+fmt(jobs.seconds)+" \u79d2");
}

// Optional debugging from Klaude onward. Only productive seconds fill this queue.
// One case is ready on arrival. A full queue neither slows work nor spends currency.
const incidentPeriod=90, incidentCap=3*incidentPeriod, incidentPrompts=10;
const incidentStages=[
  ["打包","上传","部署"],["分拣","装车","签收"],["检票","换乘","验票"],
  ["听写","翻译","校对"],["扫描","建模","同步"],["打包","地月传输","月面写入"],
  ["取冰","净化","送水"],["装货","变轨","卸货"],["集光","调度","回传"],
  ["读星钟","校准","授时"],["接单","分派","汇总"],["初始化","推演","存档"],
  ["拉取","解冲突","合并"]
];
function chargeIncidents(seconds){
  if(g.tier===9)g.incidentCharge=Math.min(incidentCap,g.incidentCharge+seconds);
}
const pendingIncidents=()=>g.tier===9&&!ready()?Math.floor(g.incidentCharge/incidentPeriod):0;
function incidentCase(serial){
  // The same save always reopens the same case, including its answer order.
  let seed=13+serial+10007*g.world+1000003*g.epoch;
  const roll=n=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return Math.floor(seed*n/4294967296);
  };
  const type=(serial+g.world+g.epoch)%6;
  const base=4+roll(14),mid=base+2+roll(9),high=mid+2+roll(12);
  const scores=[base,mid,high];
  for(let i=2;i>0;i--){
    const j=roll(i+1);
    [scores[j],scores[i]]=[scores[i],scores[j]];
  }
  const labels=incidentStages[g.world];
  const limit=high-1,total=high+roll(8)+2;
  const rules=[
    ["哪一步耗时最长？",high,x=>x*10+" ms"],
    ["哪一步每秒处理最少？",base,x=>x+" 件/秒"],
    ["哪里出错最多？",high,x=>x+" 次"],
    ["哪一步积压最多？",high,x=>x+" 单"],
    ["哪一步超出 "+limit+" 秒？",high,x=>x+" 秒"],
    ["哪一步完成量最少？",base,x=>x+"/"+total]
  ];
  const [question,bad,format]=rules[type];
  return {question,labels,values:scores.map(format),correct:scores.indexOf(bad)};
}
function incidentQuote(){
  const available=pendingIncidents();
  if(!available)return {available:0};
  const goal=target(9),rate=crewStats().work;
  const work=Math.min(24*rate,Math.floor(goal/1000*6));
  const delegated=Math.min(14*rate,Math.floor(goal/1000*4));
  // Manual diagnoses use the same five DeepPeek reasoning opportunities as Continue.
  const reasoning=specialized(5)&&g.reasonSteps<50?Math.floor(goal/1000*thoughtPermille(true)):0;
  return {...incidentCase(g.incidentNo),available,work,delegated,reasoning,seconds:rate?work/rate:0};
}
let caseFeedback=null,caseLock=0;
function applyIncident(q,hand){
  const amount=hand?q.work:q.delegated;
  if(!amount)return false;
  const before=g.done;
  g.incidentCharge-=incidentPeriod;
  g.incidentNo++;
  g.incidentTaps=0;
  if(hand&&q.reasoning)reasoningStep(10,true);
  advance(amount);
  if(typeof window!=="undefined"){
    const text=(hand?"修复":"Klaude 修复")+q.labels[q.correct]+" · 进度 +"+incidentPercent(g.done-before);
    caseFeedback={owner:g,world:g.world,index:g.incidentNo,text};
    caseLock=performance.now()+350;
    setTimeout(renderIncident,365);
    notify(text);
  }
  return true;
}
function resolveIncident(choice){
  const q=incidentQuote();
  return !!q.available&&q.correct===choice&&applyIncident(q,true);
}
function delegateIncident(){
  if(!pendingIncidents())return;
  if(++g.incidentTaps<incidentPrompts)return;
  if(!applyIncident(incidentQuote(),false))g.incidentTaps=incidentPrompts-1;
}
function incidentPercent(amount){
  const pct=100*amount/target(9);
  if(pct>0&&pct<0.001)return "<0.001%";
  return Number(pct.toFixed(pct<0.1?3:2))+"%";
}
function bindIncident(){
  for(let i=0;i<3;i++)$("case"+i).onclick=()=>{
    tick();
    if(performance.now()<caseLock||!pendingIncidents())return;
    if(resolveIncident(i)){draw();return;}
    caseFeedback={owner:g,world:g.world,index:g.incidentNo,wrong:i,text:"这里没问题，再试试。次数已保留。"};
    renderIncident();
  };
}
function renderIncident(){
  if(typeof window==="undefined")return;
  const panel=$("incident");
  setFlag(panel,"hidden",g.tier!==9||!g.agent);
  if(panel.hidden)return;
  const q=incidentQuote(),available=q.available,complete=ready();
  const feedbackApplies=caseFeedback?.owner===g&&caseFeedback.world===g.world&&caseFeedback.index===g.incidentNo;
  const last=feedbackApplies&&(!complete||caseFeedback.wrong==null)&&
    (!available||caseFeedback.wrong!=null||performance.now()<caseLock+3600)?caseFeedback:null;
  const show=available?q:incidentCase(Math.max(0,g.incidentNo-1));
  const timer=incidentPeriod-g.incidentCharge%incidentPeriod;
  const stalled=!(g.free||g.tokens||production());
  const status=complete?"本站已验收":available===3?"已存满 3/3":
    available+"/3 · "+(stalled?"等 Token 开工":workRate()>1?elapsedSeconds(timer)+" 秒后补充":timer+" 工作秒后补充");
  setText($("caseStock"),status);
  setText($("caseQuestion"),available?show.question:complete?"项目已通过检查":"已排查 · "+show.labels[show.correct]);
  const remaining=target(9)-g.done;
  // The next delegated fix only includes reasoning if the remaining taps reach its trigger.
  const nextThought=available&&g.reasonSteps%10>=g.incidentTaps?q.reasoning:0;
  setText($("caseReward"),available?"选对 +"+incidentPercent(Math.min(q.work+q.reasoning,remaining)):g.incidentNo+" 次修复");
  for(let i=0;i<3;i++){
    const btn=$("case"+i);
    setFlag(btn,"disabled",!available||performance.now()<caseLock);
    btn.classList.toggle("wrong",!!available&&last?.wrong===i);
    btn.classList.toggle("solved",!available&&g.incidentNo>0&&show.correct===i);
    setText(btn.firstElementChild,show.labels[i]);
    setText(btn.lastElementChild,show.values[i]);
  }
  setText($("caseHint"),available?"或再发 "+(incidentPrompts-g.incidentTaps)+" 次「继续」，代查 +"+incidentPercent(Math.min(q.delegated+nextThought,remaining)):
    complete?finished()?"全部项目已交付。":rankReady()?"可以交付本项目。":"升到 Lv."+minRank(9)+" 后发布小镇。" :"每工作 "+elapsedSeconds(incidentPeriod)+" 秒补 1 次，最多存 3 次。");
  const hint=complete?"排障结束，不再消耗次数。":q.reasoning?
    "含长链推理，本站还剩 "+(5-Math.floor(g.reasonSteps/10))+" 次。":
    available?"选出问题环节。不排查也能照常挂机。":stalled?"先补充 Token，再积攒排障机会。":"等待期间，项目照常推进。";
  setText($("caseResult"),last?.text||hint);
}
