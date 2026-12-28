"use strict";
const $ = id => document.getElementById(id);
const saveKey = "goagent.v1";
const host=typeof gameHost==="undefined"?null:gameHost;
const initial = {...modelDefaults,incidentCharge:incidentPeriod,incidentNo:0,incidentTaps:0,prep:0,relay:0,incremental:0,mesh:0,cash:0n,level:0,ai:false,agent:false,tokens:0,worked:0,
  continues:0,version:12,cloud:true,cycle:0,tickets:0,clients:0,treeRuns:0,legacyPlans:0,contextTokens:0,contextUsed:0,compiles:0,programFrom:11,progress:0,clicks:0,bonus:0,reduced:false,solo:false,reasonSteps:0,
  tier:0,done:0,charge:0,idle:false,launched:false,earlyRebirth:false,restored:0,
  factory:0,free:0,tech:0,world:0,victory:false,bank:0,savedAt:0,awayPart:0,warps:0};
for(let i=0;i<=9;i++)initial["rank"+i]=0;
for(const s of sources)initial[s.id]=0;
for(const p of perks)initial[p.key]=false;
const costs = [10,30,90];
let g = {...initial};
function decodeProgress(saved){
  if(!saved||typeof saved!=="object"||Array.isArray(saved)||
     !("cash" in saved||"clicks" in saved||"agent" in saved||"worked" in saved)||
     saved.version!==undefined&&(!Number.isInteger(saved.version)||saved.version<1||saved.version>initial.version)||
     saved.cash!==undefined&&!(typeof saved.cash==="string"&&/^\d{1,80}$/.test(saved.cash)||Number.isSafeInteger(saved.cash)))return null;
  const data = {...initial,...saved};
  if(!validModel(data))return null;
  if(saved && saved.restored===undefined)data.restored=2+data.clicks+data.bonus+data.worked;
  if(saved && saved.world===undefined){
    data.done*=data.tier+1;
    if(data.launched){data.world=1;data.done=0;data.start10=data.restored;}
  }
  if(saved && (saved.version??1)<2){
    // Old purchases were extra agents. Preserve each one and the unlocked base levels.
    let demand=0;
    for(let i=0;i<=9;i++){
      if(data.agent&&i<=data.tier){
        data["rank"+i]=Math.min(40,1+(data["team"+i]||0));
        demand+=data["rank"+i];
      }
      delete data["team"+i];
    }
    if(data.auto&&demand)data.factory=Math.max(data.factory,1+Math.ceil(Math.log2(demand)));
    delete data.auto;
    delete data.enabled;
  }
  if(saved&&(saved.version??1)<3)migrateSources(data);
  if(saved&&(saved.version??1)<4){
    const i=data.tier;
    const old=data.world?worldGoals[data.world-1]:(20+10*i)*(i+1);
    data.done=Math.round(data.done/old*target(i,data.world));
    data.version=4;
  }
  if(saved&&(saved.version??1)<5){
    data.programFrom=Math.max(11,2+data.clicks+data.bonus+data.worked);
    data.version=5;
  }
  if(saved&&(saved.version??1)<6){
    for(const p of collaboration)data[p.key]=data.tier>=p.tier;
    data.version=6;
  }
  if(saved&&(saved.version??1)<7){
    specialties.forEach(([key],i)=>{
      if(saved["double"+i])data[key]=true;
      delete data["double"+i];
    });
    data.version=7;
  }
  if(saved&&(saved.version??1)<8){
    if(saved.version>=4&&data.world){
      const goal=target(data.tier,data.world);
      data.done=Math.round(data.done/(worldGoals[data.world-1]*20600000)*goal);
      if(data.review&&data.done>=reviewGoal(goal,data))data.done=goal;
    }
    data.version=8;
  }
  if(saved&&[8,9].includes(saved.version)&&data.world){
    data.done=Math.round(data.done/(worldGoals[data.world-1]*46600000)*target(data.tier,data.world));
  }
  if(saved&&saved.version<10&&data.orders)data.clients=Math.min(6,data.tier+data.world);
  if(saved&&saved.version===10&&data.world>=1&&data.world<=worlds.length){
    const old=worldGoals[data.world-1]*48600000;
    data.done=Math.round(data.done/old*target(9,data.world));
  }
  if(saved&&saved.version===11&&data.world>=1&&data.world<=worlds.length){
    // Round once, in integers. Old saves keep the same percent, including earned pre-work.
    const migrate=(n,w)=>{
      const old=BigInt(previousScale[w-1]);
      return Number((BigInt(n)*BigInt(starScale[w-1])+old/2n)/old);
    };
    if(data.world>=6){
      const goal=worldGoals[data.world-1]*486000*previousScale[data.world-1];
      data.legacyPlans=(data.world-6)*6+[0,38,55,66,76,87].filter(n=>data.done>=goal/100*n).length;
    }
    data.done=migrate(data.done,data.world);
    if(data.prep&&data.world<worlds.length)data.prep=migrate(data.prep,data.world+1);
  }
  data.version=12;
  data.earlyRebirth=earlyRun(data);
  // Older saves get the same first case as a newly unlocked Klaude.
  if(!Number.isSafeInteger(data.incidentCharge)||data.incidentCharge<0||data.incidentCharge>incidentCap)data.incidentCharge=incidentPeriod;
  if(!Number.isSafeInteger(data.incidentNo)||data.incidentNo<0||data.incidentNo>=Number.MAX_SAFE_INTEGER)data.incidentNo=0;
  if(!Number.isSafeInteger(data.incidentTaps)||data.incidentTaps<0||data.incidentTaps>=incidentPrompts||data.incidentCharge<incidentPeriod)data.incidentTaps=0;
  if(!Number.isSafeInteger(data.prep)||data.prep<0||!data.world||data.world>=worlds.length||
     data.done<target(9,data.world)||data.prep>prepLimit(data.world))data.prep=0;
  for(const [key] of plans)if(!Number.isInteger(data[key])||data[key]<0||data[key]>14)data[key]=0;
  if(data.tier===9&&data.done>=reviewGoal(target(9,data.world),data))data.done=target(9,data.world);
  data.cash=BigInt(data.cash)+BigInt(data.bank)*1000000000000000n;
  data.bank=0;
  if(data.cash>=0n && Object.keys(initial).filter(k=>k!=="cash").every(k=>typeof data[k] === typeof initial[k] &&
    (typeof data[k] === "boolean" || (Number.isSafeInteger(data[k]) && data[k]>=0))) &&
    data.level<=3 && data.progress<3 && data.tier<=9 &&
    Array.from({length:10},(_,n)=>data["rank"+n]).every(rank=>rank<=40) &&
    data.world<=worlds.length && sources.every(s=>data[s.id]<=4) && data.tech<=10 &&
    data.done<=target(data.tier,data.world) && data.charge<=50 && data.reasonSteps<=50 && data.tickets<=18 && data.cycle<180 && data.clients<=6 && data.warps<=9 && data.treeRuns<=2 && data.legacyPlans<=42 && data.contextTokens<=108000 && data.contextUsed<=9 &&
    (!data.tier||data.agent) && (!data.idle||data.tier>=3)) return data;
  return null;
}
let hideTimer;
function notify(msg){
  setText($("message"),msg);
  clearTimeout(hideTimer);
  hideTimer=setTimeout(()=>setText($("message"),"",1600));
}
let sceneVisible=true;
function float(text,x,y){
  if(!sceneVisible||g.reduced || matchMedia("(prefers-reduced-motion: reduce)").matches)return;
  const node=document.createElement("span");
  node.className="float";
  node.textContent=text;
  node.style.left=x+"%";
  node.style.top=y+"%";
  $("scene").append(node);
  setTimeout(()=>node.remove(),820);
}
const snippets=[
  '<b>def</b> hello():',
  '    print(<em>"Hello, world!"</em>)',
  'hello()',
  'cat = <em>"Mochi"</em>',
  'mood = <em>"happy"</em>',
  'print(cat, mood)',
  'stars = [<em>"\u2605"</em>] * 3',
  '<b>for</b> star <b>in</b> stars:',
  '    print(star)',
  'coffee = <em>"latte"</em>',
  'print(<em>"Time for"</em>, coffee)'
];
function packSize(){
  return g.agent?10*Math.max(1,crewStats().people-production()):10;
}
function price(id){
  if(id==="pack")return packSize();
  return {ai:90,agent:240,plugin:costs[g.level]}[id];
}
function unlocked(id){
  return {ai:!g.ai,agent:g.ai&&!g.agent,plugin:g.level<3,pack:g.agent}[id];
}
function card(id,verb,owned){
  const b=$(id), ok=unlocked(id);
  setFlag(b,"disabled",!ok||g.cash<price(id));
  b.classList.toggle("done",owned);
  const label=owned?(id==="plugin"?"\u2713 \u5df2\u6ee1\u7ea7":"\u2713 \u5df2\u89e3\u9501"):
    !ok?"\u672a\u5f00\u653e":verb+" "+price(id)+" \u5143";
  const title=ok&&b.disabled?"\u8fd8\u5dee "+(price(id)-Number(g.cash))+" \u5143":"";
  if(b.title!==title)b.title=title;
  setButton(b,label,title);
}
// Charge one yuan per consumed Token, regardless of when it was bought.
const recent=[];
function changeCash(amount){
  amount=BigInt(amount);
  g.cash+=amount;
  recent.push({time:performance.now(),amount});
}
function netFiveSeconds(now){
  while(recent.length&&recent[0].time<=now-5000)recent.shift();
  return recent.reduce((sum,event)=>sum+event.amount,0n);
}
function showProfit(now){
  const total=netFiveSeconds(now);
  const mean=Number(total)/5;
  const value=(total>0?"+":"")+(Math.abs(mean)>=10000?fmt(mean):mean.toFixed(1));
  const node=$("profit");
  if(node.textContent===value)return;
  node.textContent=value;
  node.classList.toggle("positive",total>0);
  node.classList.toggle("negative",total<0);
}
const delegating=()=>g.tier>=5;
function setText(el,value){
  if(el.textContent===value)return;
  // Replacing the only text node can briefly collapse a row and clamp scrollY
  // in WebKit. Keep it in place while changing live values.
  const text=el.firstChild;
  if(value!==""&&text?.nodeType===3&&!text.nextSibling)text.data=value;
  else el.textContent=value;
}
function setFlag(el,key,value){
  if(el[key]!==value)el[key]=value;
}
function setButton(el,label,detail=""){
  if(el._label===label&&el._detail===detail)return;
  el._label=label;
  el._detail=detail;
  if(detail&&el.firstChild?.nodeType===3&&el.lastElementChild?.tagName==="SMALL"){
    if(el.firstChild.data!==label)el.firstChild.data=label;
    setText(el.lastElementChild,detail);
    return;
  }
  el.textContent=label;
  if(detail){
    const small=document.createElement("small");
    small.textContent=detail;
    el.append(small);
  }
}
function drawSource(){
  // The first two sample lines are already in the editor on day one.
  const lines=2+g.clicks+g.bonus+g.worked;
  const start=Math.max(0,lines-2);
  const markup=[0,1,2].map(i=>'<span class="previewLine"><span>'+(lines>=10000?"&rsaquo;":String(start+i+1).padStart(2,"0"))+'</span>'+
    (start+i<lines?sourceLine(start+i):"")+'</span>').join("");
  if($("source")._markup!==markup)$("source").innerHTML=$("source")._markup=markup;
}
if(typeof IntersectionObserver!=="undefined"){
  new IntersectionObserver(([entry])=>{
    sceneVisible=entry.isIntersecting;
    $("scene").classList.toggle("offscreen",!sceneVisible);
    if(sceneVisible)drawSource();
  }).observe($("scene"));
}
function draw(){
  const prompt=delegating();
  setText($("speedLabel"),workRate()>1?"小镇 ×10":"项目速度");
  const label=prompt?"\u70b9\u51fb\u53d1\u9001\u201c\u7ee7\u7eed\u201d":"\u70b9\u51fb\u5199\u4ee3\u7801";
  setText($("actionLabel"),label);
  setText($("quickLabel"),prompt?label:"\u5199\u4ee3\u7801");
  if($("code").getAttribute?.("aria-label")!==label)$("code").setAttribute?.("aria-label",label);
  $("quickCode").classList.toggle("promptMode",prompt);
  if(g.level>=2)setText($("pluginTech"),(g.level<3?"升至三级":"智能重构已启用")+" · 星际项目到 50% 时自动消除重复代码，推进 2%。");
  else setText($("pluginTech"),prompt?"\u63d0\u793a\u8bcd\u6a21\u677f \u00b7 \u628a\u6574\u6bb5\u9700\u6c42\u538b\u6210\u4e24\u4e2a\u5b57\u3002":
    ["\u4ee3\u7801\u7247\u6bb5 \u00b7 \u5c11\u6572\u51e0\u6b21\u952e\u3002","\u8bed\u6cd5\u6811\u5206\u6790 \u00b7 \u62ec\u53f7\u4ea4\u7ed9\u63d2\u4ef6\u3002","\u667a\u80fd\u91cd\u6784 \u00b7 \u53d8\u91cf\u540d\u7ec8\u4e8e\u80fd\u770b\u61c2\u4e86\u3002","\u667a\u80fd\u91cd\u6784\u5df2\u542f\u7528\u3002"][g.level]);
  showProfit(performance.now());
  const rate=clickPay();
  setText($("cash"),wallet());
  $("cash").classList.toggle("large",g.cash>=1000000);
  setText($("rate"),fmt(rate));

  setText($("gain"),"+"+fmt(rate)+" \u5143");
  setText($("level"),"Lv."+g.level);
  setText($("effect"),fmt(rate)+(g.level<3?" \u2192 "+fmt(rate+scale()):"")+" \u5143/\u6b21");
  const baseRank=g.agent?countAt(0):1;
  setText($("agentHint"),!g.ai?"先解锁 TRAY，让 AI 从补全到接手任务。":g.agent&&!participating(0)?"待机中，不消耗 Token。":
    "满供 "+fmt(perSecond(dps(0,baseRank)))+" DPS，每秒用 "+perSecond(baseRank)+" Token。");
  card("plugin","\u5347\u7ea7",g.level===3);
  card("ai","\u89e3\u9501",g.ai);
  card("agent","\u89e3\u9501",g.agent);
  setFlag($("supply"),"hidden",!g.agent);
  setFlag($("helper"),"hidden",!g.agent);
  const size=packSize();
  setButton($("pack"),"买 "+fmt(size)+" Token",fmt(size)+" 元");
  setFlag($("pack"),"disabled",g.cash<size);
  setFlag($("aiMeter"),"hidden",!g.ai);
  setText($("aiMeter"),"AI \u8865\u5168 "+"\u25cf".repeat(g.progress)+"\u25cb".repeat(3-g.progress));
  if(sceneVisible)drawSource();
  setText($("count"),"\u624b\u5199 "+fmt(g.clicks-g.continues)+" \u884c \u00b7 AI "+fmt(g.bonus+g.continues)+" \u884c \u00b7 Agent "+fmt(g.worked)+" \u884c"+
    (prompt?" \u00b7 \u5df2\u53d1\u201c\u7ee7\u7eed\u201d "+fmt(g.continues)+" \u6b21":""));
  updateLab();
  renderEngineering();
  showTeam();
  setText($("quickPay"),"+"+fmt(rate));
  for(const id of ["labLink","skillLink","projectLink"])setFlag($(id),"hidden",!g.agent);
  updateBadges();
  guide();
  showChat();
  renderResearch();
  document.body.classList.toggle("reduced",g.reduced);
  save();
}
let next=0;
function pack(){
  if(!g.tokens&&!production()&&!g.free)next=performance.now()+1000;
  const amount=packSize();
  g.cash-=BigInt(amount);
  g.tokens+=amount;
  return amount;
}
function tick(){
  if(away)return;
  const now=performance.now();
  if(now<next)return showProfit(now);
  if(!g.tokens&&!production()&&!g.free){next=now+1000;return showProfit(now);}
  // Preserve the five-second wage window after a long foreground stall.
  const skipped=Math.floor((now-next)/1000)-5;
  if(skipped>30){
    settleAway(skipped*2000);
    next+=skipped*1000;
  }
  const full=crewStats(),rate=workRate();
  let income=0n;
  while(next<=now){
    // Keep the real five-second wage window and only redraw once per batch.
    for(let i=0;i<rate;i++)income+=workTick(next,full);
    next+=1000;
    if(!g.tokens&&!production()&&!g.free){next=now+1000;break;}
  }
  if(income)float("+"+fmt(income),18,70);
  draw();
}
const manualCooldown=50;
let lastManual=-Infinity;
function manualAction(e){
  const now=performance.now();
  if(now-lastManual<manualCooldown)return false;
  lastManual=now;
  tick();
  g.clicks++;
  if(delegating())g.continues++;
  const extra=g.ai && (g.progress=(g.progress+1)%3)===0;
  if(extra)g.bonus++;
  const eventTokens=g.keys+(extra?5*g.cache:0);
  const gained=earnTokens((eventTokens?eventTokens*promptScale():0)+(extra&&specialized(1)?15:0));
  if(delegating())reasoningStep();
  if(g.tier===9)delegateIncident();
  if(gained)float("+"+gained+" T",28,42);
  if(extra&&!g.idle)advance(power(g.tier)*(g.tier>=3?2:1));
  const rate=clickPay();
  changeCash(rate*(extra?2:1));
  const rect=e.detail&&sceneVisible&&!g.reduced?$("scene").getBoundingClientRect():null;
  float("+"+fmt(rate),rect?(e.clientX-rect.left)*100/rect.width:50,rect?(e.clientY-rect.top)*100/rect.height:50);
  if(extra)float("AI +"+fmt(rate),72,42);
  draw();
  return true;
}
$("code").onclick=manualAction;
for(const id of ["plugin","ai","agent","pack"]){
  $(id).onclick=()=>{
    tick();
    if(!unlocked(id)||g.cash<price(id))return;
    let purchased;
    if(id==="pack")purchased=pack();
    else{
      g.cash-=BigInt(price(id));
      if(id==="plugin")g.level++;
      else if(id==="agent"){
        g.agent=true;
        g.rank0=1;
        currentTab="fuel";
      }else g.ai=true;
    }
    notify({plugin:"\u70b9\u51fb\u6536\u5165\u63d0\u9ad8\u4e86",ai:"AI \u8865\u5168\u5df2\u5f00\u542f",agent:"\u57fa\u7840 Agent \u5df2\u89e3\u9501\uff0c\u5148\u7ed9\u5b83\u4f9b\u5e94 Token",pack:"+"+fmt(purchased||0)+" Token · −"+fmt(purchased||0)+" 元"}[id]);
    draw();
    if(id==="agent")openTab("fuel");
  };
}
$("settings").onclick=()=>{
  $("motion").checked=g.reduced;
  $("modal").showModal();
};
$("motion").onchange=e=>{g.reduced=e.target.checked;draw()};
$("close").onclick=()=>$("modal").close();
$("restart").onclick=async()=>{
  const warning=g.epoch?"清空全部进度，包括转生和自研等级？":"清空当前进度，从第一行代码重新开始？";
  if(!await askDecision("reset","重新开始？",warning,"确定重开"))return;
  try{await commitProgress({...initial,reduced:g.reduced,savedAt:Date.now()},"Reset")}
  catch{await askDecision("storage","重开失败","未能保存新进度，请保留当前存档并检查设备存储。");return}
  restartGame(true);
};
function restartGame(reborn=false){
  stopNavigation();
  rebirthError="";
  if(reborn!==true)g={...initial,reduced:g.reduced};
  next=performance.now()+1000;
  lastManual=-Infinity;
  recent.length=0;
  setFlag($("awayResult"),"hidden",true);
  currentTab="agents";
  markSection("");
  $("bulk").checked=false;
  $("tools").open=false;
  $("modal").close();
  notify("\u65b0\u7684\u4e00\u5929\u5f00\u59cb\u5566\uff01");
  draw();
}
bindResearch();
bindLab();
bindEngineering();
bindViewer();
bindChat();
bindTeam();
bindAbilities();
$("quickCode").onclick=()=>{
  if(!manualAction({}))return;
  if(!g.reduced&&!matchMedia("(prefers-reduced-motion: reduce)").matches){
    $("cash").animate([{color:"#bd5314",transform:"scale(1.2)"},{color:"inherit",transform:"scale(1)"}],{duration:220});
  }
};
$("deskLink").onclick=()=>g.agent?openTab("fuel"):showDesk();
$("shopLink").onclick=()=>openTab("shop");
$("labLink").onclick=()=>openTab("agents");
$("skillLink").onclick=()=>openTab("abilities");
$("projectLink").onclick=()=>showProject();
// WebKit may still deliver native pinch gestures in an embedded document.
// Do not intercept a single finger, mouse wheel or keyboard zoom.
if(typeof window!=="undefined"&&navigator.maxTouchPoints>0){
  const blockPinch=e=>{if(e.cancelable)e.preventDefault()};
  for(const type of ["gesturestart","gesturechange"]){
    document.addEventListener(type,blockPinch,{passive:false});
  }
}
function startGame(device){
  loadProgress(device);
  bindSaves();
  bindAway();
  if(host)host.bind(pauseGame,()=>{if(away&&!document.hidden)resumeGame()},saveFeedback);
  resumeGame();
  setInterval(tick,80);
}
if(typeof prepareGameStorage==="function"&&typeof window!=="undefined")prepareGameStorage(startGame);
else startGame();
