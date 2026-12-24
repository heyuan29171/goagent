"use strict";
const $ = id => document.getElementById(id);
const saveKey = "goagent.v1";
const initial = {cash:0,level:0,ai:false,agent:false,tokens:0,worked:0,auto:false,
  enabled:false,progress:0,clicks:0,bonus:0,reduced:false,
  tier:0,done:0,charge:0,idle:false,launched:false,restored:0,
  factory:0,free:0,tech:0,world:0,victory:false,bank:0,savedAt:0,awayPart:0,warps:0};
for(let i=0;i<=9;i++)initial["team"+i]=0;
const costs = [10,30,90];
let g = {...initial};
try {
  const saved=JSON.parse(localStorage.getItem(saveKey));
  const data = {...initial,...saved};
  if(saved && saved.restored===undefined)data.restored=2+data.clicks+data.bonus+data.worked;
  if(saved && saved.world===undefined){
    data.done*=data.tier+1;
    if(data.launched){data.world=1;data.done=0;data.start10=data.restored;}
  }
  if(data && Object.keys(initial).every(k=>typeof data[k] === typeof initial[k] &&
    (typeof data[k] === "boolean" || (Number.isSafeInteger(data[k]) && data[k]>=0))) &&
    data.level<=3 && data.progress<3 && data.tier<=9 &&
    data.world<=worlds.length && data.factory<=11 && data.tech<=10 &&
    data.done<=target(data.tier,data.world) && data.charge<=25 &&
    (!data.tier||data.auto) && (!data.idle||data.tier>=3)) g=data;
} catch {}
function save(){
  g.savedAt=Date.now();
  try {
    localStorage.setItem(saveKey,JSON.stringify(g));
    $("saved").textContent="\u2713 \u5df2\u81ea\u52a8\u4fdd\u5b58\u5230\u672c\u673a";
  } catch { $("saved").textContent="\u6d4f\u89c8\u5668\u672a\u5141\u8bb8\u4fdd\u5b58\uff0c\u5173\u95ed\u540e\u8fdb\u5ea6\u4f1a\u4e22\u5931"; }
}
let hideTimer;
function notify(msg){
  $("message").textContent=msg;
  clearTimeout(hideTimer);
  hideTimer=setTimeout(()=>$("message").textContent="",1600);
}
function float(text,x,y){
  if(g.reduced || matchMedia("(prefers-reduced-motion: reduce)").matches)return;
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
function price(id){
  return {ai:90,agent:240,plugin:costs[g.level],auto:100,pack:10}[id];
}
function unlocked(id){
  return {ai:!g.ai,agent:g.ai&&!g.agent,auto:g.worked>0&&!g.auto,plugin:g.level<3,pack:g.agent}[id];
}
function card(id,verb,owned){
  const b=$(id), ok=unlocked(id);
  b.disabled=!ok||g.cash<price(id);
  b.classList.toggle("done",owned);
  b.textContent=owned?(id==="plugin"?"\u2713 \u5df2\u6ee1\u7ea7":"\u2713 \u5df2\u89e3\u9501"):
    !ok?"\u672a\u5f00\u653e":verb+" "+price(id)+" \u5143";
  b.title=ok&&b.disabled?"\u8fd8\u5dee "+(price(id)-g.cash)+" \u5143":"";
  if(b.title)b.innerHTML+="<small>"+b.title+"</small>";
  if(id==="auto"&&owned)b.textContent=g.enabled?"\u2713 \u5df2\u5f00\u542f":"\u5df2\u8d2d\u4e70";
}
// Charge one yuan per consumed Token, regardless of when it was bought.
const recent=[];
function changeCash(amount){
  g.cash+=amount;
  recent.push({time:performance.now(),amount});
}
function showProfit(now){
  while(recent.length&&recent[0].time<=now-5000)recent.shift();
  const total=recent.reduce((sum,event)=>sum+event.amount,0);
  const value=(total>0?"+":"")+(Math.abs(total)>=5000000?fmt(total/5):(total/5).toFixed(1));
  const node=$("profit");
  if(node.textContent===value)return;
  node.textContent=value;
  node.classList.toggle("positive",total>0);
  node.classList.toggle("negative",total<0);
}
function draw(){
  showProfit(performance.now());
  const rate=clickPay();
  $("cash").textContent=wallet();
  $("cash").classList.toggle("large",g.cash>=1000000);
  $("rate").textContent=fmt(rate);
  $("speed").textContent=g.tokens?gross():0;
  $("gain").textContent="+"+fmt(rate)+" \u5143";
  $("level").textContent="Lv."+g.level;
  $("effect").textContent=g.level<3?rate+" \u2192 "+(rate+1)+" \u5143 / \u6b21":rate+" \u5143 / \u6b21";
  $("agentHint").textContent=g.ai?"\u6bcf\u79d2\u7528 1 Token\uff0c\u8d5a "+gross()+" \u5143":"\u5148\u89e3\u9501 TRAY";
  $("autoHint").textContent=g.worked?"\u7528\u5b8c\u81ea\u52a8\u8865\u4e00\u5305\uff0c\u82b1 10 \u5143":"Agent \u9996\u6b21\u8d5a\u94b1\u540e\u5f00\u653e";
  card("plugin","\u5347\u7ea7",g.level===3);
  card("ai","\u89e3\u9501",g.ai);
  card("agent","\u89e3\u9501",g.agent);
  card("auto","\u5347\u7ea7",g.auto);
  $("supply").hidden=$("helper").hidden=!g.agent;
  $("stock").textContent=g.tokens+" Token";
  $("runtime").textContent=g.tokens?"\u8fd8\u80fd\u5de5\u4f5c "+g.tokens+" \u79d2":"\u5df2\u505c\u5de5\uff0c\u7b49\u5f85\u8865\u7ed9";
  $("bubble").textContent=g.tokens?"\u5de5\u4f5c\u4e2d\u266a":"\u997f\u5566\uff01";
  $("helper").classList.toggle("working",!!g.tokens);
  $("pack").textContent="\u4e70 10 Token \u00b7 10 \u5143";
  $("pack").disabled=g.cash<10;
  if(g.cash<10&&!g.tokens)$("runtime").textContent="\u5df2\u505c\u5de5 \u00b7 \u8fd8\u5dee "+(10-g.cash)+" \u5143";
  $("switch").hidden=!g.auto;
  $("autoState").textContent=g.enabled?"\u81ea\u52a8\u8865\u7ed9\u5df2\u5f00":"\u5f00\u542f\u81ea\u52a8\u8865\u7ed9";
  $("enabled").checked=g.enabled;
  $("aiMeter").hidden=!g.ai;
  $("aiMeter").textContent="AI \u8865\u5168 "+"\u25cf".repeat(g.progress)+"\u25cb".repeat(3-g.progress);
  // The first two sample lines are already in the editor on day one.
  const lines=2+g.clicks+g.bonus+g.worked;
  const start=Math.max(0,lines-2);
  $("source").innerHTML=[0,1,2].map(i=>'<span>'+String(start+i+1).padStart(2,"0")+'</span>'+
    (start+i<lines?sourceLine(start+i):"")).join("\n");
  $("count").textContent="\u624b\u5199 "+g.clicks+" \u884c \u00b7 AI "+g.bonus+" \u884c \u00b7 Agent "+g.worked+" \u884c";
  $("hintTitle").textContent=g.enabled&&g.tokens?"\u5df2\u5b9e\u73b0\u81ea\u52a8\u8d5a\u94b1":"\u4e0b\u4e00\u6b65";
  const goal=(n,what)=>g.cash>=n?"\u53ef\u4ee5"+what+"\u5566\uff01":"\u518d\u8d5a "+(n-g.cash)+" \u5143\u5c31\u80fd"+what+"\u3002";
  $("hint").textContent=!g.clicks?"\u70b9\u51fb\u7535\u8111\u5c4f\u5e55\u5199\u4ee3\u7801\uff0c\u8d5a\u5230\u4f60\u7684\u7b2c\u4e00\u5757\u94b1\uff01":
    !g.level&&!g.ai?goal(10,"\u5347\u7ea7\u7f16\u8f91\u5668\u63d2\u4ef6"):
    !g.ai?goal(90,"\u89e3\u9501 TRAY\uff0c\u4f53\u9a8c AI \u8865\u5168"):
    !g.agent?goal(240,"\u89e3\u9501 Agent \u52a9\u624b"):
    !g.tokens?g.cash<10?"\u70b9\u5c4f\u5e55\u518d\u8d5a "+(10-g.cash)+" \u5143\uff0c\u7ed9\u52a9\u624b\u4e70 Token\u3002":"\u5728\u7535\u8111\u4e0b\u65b9\u4e70\u4e00\u5305 Token\uff0c\u52a9\u624b\u5c31\u4f1a\u5f00\u5de5\u3002":
    !g.auto?goal(100,"\u5347\u7ea7\u81ea\u52a8\u4e70 Token"):
    !g.enabled?"\u6253\u5f00\u5de5\u4f4d\u4e0a\u7684\u81ea\u52a8\u4e70 Token \u5f00\u5173\uff0c\u52a9\u624b\u5c31\u80fd\u4e00\u76f4\u5de5\u4f5c\u3002":
    "\u6bcf\u5305\u80fd\u7528 10 \u79d2\uff0c\u6263\u9664\u8865\u7ed9\u8d39\u540e\u51c0\u8d5a 80 \u5143\u3002";
  updateLab();
  $("showBuild").hidden=!g.launched;
  $("quickPay").textContent="+"+fmt(rate);
  $("labLink").hidden=!g.auto;
  $("deskText").textContent=g.agent?"Token "+g.tokens:"\u5de5\u4f5c\u53f0";
  showTeam();
  $("shopLink").classList.toggle("available",["plugin","ai","agent","auto"].some(id=>!$(id).disabled));
  $("labLink").classList.toggle("available",!$("acquire").disabled);
  document.body.classList.toggle("reduced",g.reduced);
  save();
}
let next=0;
function pack(){
  if(!g.tokens&&!g.factory&&!g.free)next=performance.now()+1000;
  g.cash-=10;
  g.tokens+=10;
}
function refill(){
  if(g.enabled&&!g.tokens&&!g.free&&!g.factory&&g.cash>=10){
    pack();
    notify("\u81ea\u52a8\u8865\u7ed9 +10 Token \u00b7 \u221210 \u5143");
  }
}
function tick(){
  if(away)return;
  const now=performance.now();
  if(now<next)return showProfit(now);
  if(!g.tokens&&!g.factory&&!g.free){next=now+1000;return showProfit(now);}
  const full=crewStats();
  let income=0;
  while(next<=now){
    income+=workTick(next,full);
    next+=1000;
    if(!g.tokens&&!g.factory&&!g.free){next=now+1000;break;}
  }
  if(income)float("+"+fmt(income),18,70);
  draw();
}
$("code").onclick=e=>{
  tick();
  g.clicks++;
  const extra=g.ai && (g.progress=(g.progress+1)%3)===0;
  if(extra)g.bonus++;
  if(extra&&!g.idle)advance((g.tier+1)*(g.tier>=3?2:1));
  const rate=clickPay();
  changeCash(rate*(extra?2:1));
  const rect=$("scene").getBoundingClientRect();
  float("+"+rate,e.detail?(e.clientX-rect.left)*100/rect.width:50,e.detail?(e.clientY-rect.top)*100/rect.height:50);
  if(extra)float("AI +"+rate,72,42);
  refill();
  draw();
};
for(const id of ["plugin","ai","agent","auto","pack"]){
  $(id).onclick=()=>{
    tick();
    if(!unlocked(id)||g.cash<price(id))return;
    if(id==="pack")pack();
    else{
      g.cash-=price(id);
      if(id==="plugin")g.level++;
      else g[id]=true;
    }
    notify({plugin:"\u63d2\u4ef6\u5347\u7ea7\uff01\u6bcf\u6b21\u70b9\u51fb\u591a\u8d5a 1 \u5143",ai:"AI \u8865\u5168\u5df2\u5f00\u542f",agent:"\u52a9\u624b\u6765\u4e86\uff01\u4e70\u5305 Token \u5427",auto:"\u8bf7\u5728\u5de5\u4f4d\u5f00\u542f\u81ea\u52a8\u8865\u7ed9",pack:"+10 Token \u00b7 \u221210 \u5143"}[id]);
    draw();
    if(id==="agent"||id==="auto"){
      $("supply").scrollIntoView({block:"nearest"});
      if(matchMedia("(max-width:850px)").matches)$("supply").scrollIntoView({block:"center"});
    }
  };
}
$("enabled").onchange=e=>{
  const value=e.target.checked;
  tick();
  g.enabled=g.auto&&value;
  refill();
  draw();
};
$("settings").onclick=()=>{
  $("motion").checked=g.reduced;
  $("modal").showModal();
};
$("motion").onchange=e=>{g.reduced=e.target.checked;draw()};
$("close").onclick=()=>$("modal").close();
$("restart").onclick=()=>{
  if(!confirm("\u6e05\u7a7a\u5f53\u524d\u8fdb\u5ea6\uff0c\u4ece\u7b2c\u4e00\u884c\u4ee3\u7801\u91cd\u65b0\u5f00\u59cb\uff1f"))return;
  g={...initial,reduced:g.reduced};
  recent.length=0;
  $("awayResult").hidden=true;
  labOpen=true;
  $("modal").close();
  notify("\u65b0\u7684\u4e00\u5929\u5f00\u59cb\u5566\uff01");
  draw();
};
bindLab();
bindViewer();
bindTeam();
$("quickCode").onclick=()=>{
  $("code").click();
  if(!g.reduced&&!matchMedia("(prefers-reduced-motion: reduce)").matches){
    $("cash").animate([{color:"#bd5314",transform:"scale(1.2)"},{color:"inherit",transform:"scale(1)"}],{duration:220});
  }
};
$("deskLink").onclick=()=>{
  if(g.agent)$("supply").scrollIntoView({block:"center"});
  else window.scrollTo(0,0);
};
for(const page of ["shop","lab"]){
  $(page+"Link").onclick=()=>{
    $(page+"Tab").click();
    document.querySelector("aside").scrollIntoView({block:"start"});
  };
}
bindAway();
resumeGame();
setInterval(tick,80);
