"use strict";
// Base net income per second. A pack costs 10 and powers ten work ticks.
const net = Array.from({length:10},(_,i)=>8*10**i);
const toolNames=["\u57fa\u7840 Agent","TRAY SOLO","Grox Build","ZKode","Qwin Code",
  "DeepPeek Harness","MiniMix Code","Kiwi Code CLI","Kodex","Klaude Code"];
const projects = [
  ["\ud83e\udd16","\u57fa\u7840 Agent","\u542f\u52a8\u5de5\u4f5c\u53f0","\u624b\u52a8\u5199\u4ee3\u7801\u6216\u8fd0\u884c Agent\uff0c\u6512\u591f 1600 \u5143\u89e3\u9501 TRAY SOLO\u3002"],
  ["\ud83c\udf31","\u9017\u5305","\u6211\u7684\u7b2c\u4e00\u4e2a\u5c0f\u722c\u866b","\u4ece\u6a21\u62df\u7f51\u9875\u91c7\u96c6\u56fe\u4e66\u6807\u9898\uff0c\u53bb\u6389\u91cd\u590d\u8bb0\u5f55\u3002"],
  ["\ud83e\udd8a","Grox","\u627e\u56de\u6d88\u5931\u7684\u8ba2\u5355","\u9762\u5305\u5e97\u6bcf\u5929\u96f6\u70b9\u4e22\u5355\u3002\u7ffb\u65e5\u5fd7\uff0c\u91cd\u653e\u51fa\u9519\u7684\u90a3\u4e00\u5206\u949f\u3002"],
  ["\ud83d\udd78\ufe0f","\u667a\u666e","\u7ed9\u65e7\u4ee3\u7801\u8865\u6d4b\u8bd5","\u4ece\u4e0b\u5355\u5230\u9001\u8fbe\uff0c\u7ed9\u6bcf\u4e00\u6b65\u5199\u4e00\u6761\u81ea\u52a8\u6d4b\u8bd5\u3002"],
  ["\ud83d\udc26","\u5343\u95fb","\u8ba9\u4e24\u5bb6\u5e97\u5171\u7528\u5e93\u5b58","\u628a\u4e24\u5957\u5546\u54c1\u7f16\u53f7\u5bf9\u9f50\uff0c\u5408\u5e76\u91cd\u590d\u8d27\u54c1\u3002"],
  ["\ud83d\udc0b","DeepPeek","\u642c\u8fc1\u5341\u5e74\u8d26\u672c","\u9010\u6279\u5bfc\u5165\u65e7\u8d26\uff0c\u6838\u5bf9\u6bcf\u4e2a\u6708\u7684\u6536\u652f\u3002"],
  ["\ud83d\udc22","MiniMix","\u62c6\u5206\u62e5\u5835\u7684\u4efb\u52a1","\u628a\u56fe\u7247\u5904\u7406\u4ea4\u7ed9\u540e\u53f0\u961f\u5217\uff0c\u6536\u94f6\u53f0\u5c31\u4e0d\u7528\u7b49\u4e86\u3002"],
  ["\ud83d\udc07","Kiwi","\u68c0\u7d22\u5168\u57ce\u6863\u6848","\u7ed9\u65e7\u62a5\u7eb8\u5efa\u7d22\u5f15\uff0c\u641c\u4e00\u53e5\u8bdd\u5c31\u80fd\u627e\u5230\u539f\u7248\u3002"],
  ["\ud83e\udd81","GPD","\u5b88\u4f4f\u8de8\u5e74\u5012\u6570","\u6a21\u62df\u5168\u57ce\u540c\u65f6\u4e0a\u7ebf\uff0c\u8ba9\u5907\u7528\u670d\u52a1\u5668\u5206\u62c5\u8bf7\u6c42\u3002"],
  ["\ud83e\udd8c","Klaude","\u53d1\u5e03\u5c0f\u9547\u4e91\u7aef\u7248","\u4e32\u8d77\u4e5d\u4e2a\u8857\u533a\u7684\u670d\u52a1\uff0c\u8dd1\u5b8c\u6700\u540e\u4e00\u8f6e\u4e0a\u7ebf\u68c0\u67e5\u3002"]
];
const power=i=>10**i;
const minRank=i=>Math.min(15,8+i);
const rankReady=()=>g.world>0||countAt(g.tier)>=minRank(g.tier);
// All targets stay integral at 0.25% checkpoints.
const previousScale=[100,100,100,100,100,162,176,189,202,212,226,240];
const starScale=[225,194,165,160,187,257,292,320,352,382,418,456];
const target = (i,world=g.world) => world?worldGoals[world-1]*486000*starScale[world-1]:
  i?power(i)*minRank(i)*(240+75*i):0;
const fee = i => net[i]*(200+100*i);
const gross = () => crewStats().pay;
const clickPay = () => (g.level+1+g.distill + (g.tier ? Math.floor(net[g.tier]/6) : 0))*scale();
const ready = () => g.done >= target(g.tier);

// Only actual productive ticks after completion may pre-build the next project.
const prepLimit=world=>world>0&&world<worlds.length?target(9,world+1)/100*6:0;
function workProgress(rate,seconds=1){
  if(!ready()){
    if(rate>0)chargeIncidents(seconds);
    return advance(rate*seconds);
  }
  const cap=prepLimit(g.world);
  if(cap&&g.prep<cap)g.prep+=Math.min(cap-g.prep,rate*seconds);
}

function testedPercent(){
  let tested=0;
  for(let i=0;i<=9;i++)if(participating(i)&&countAt(i)===40)tested++;
  return Math.min(tested,senior(3)?5.5:5);
}
function advance(amount){
  if(!g.tier||amount<0)return;
  const goal=target(g.tier);
  const before=g.done;
  g.done=Math.min(goal,g.done+amount);
  // Each checkpoint fires once even when a single batch crosses several.
  if(g.world||specialized(2)){
    for(const pct of [20,40,50,60,80]){
      const checkpoint=goal/100*pct;
      if(before>=checkpoint||g.done<checkpoint)continue;
      if(g.world&&pct===20&&(g.cache||senior(1)))g.done=Math.min(goal,g.done+goal/200*(g.cache+(g.cache===4?1:0)+(senior(1)?2:0)));
      if(g.world&&pct===50&&g.level===3)g.done=Math.min(goal,g.done+goal/50);
      if(g.world&&pct===50&&veteran(3))g.done=Math.min(goal,g.done+goal/100*canaryPercent());
      if(pct===50?g.world&&specialized(3):specialized(2)){
        g.done=Math.min(goal,g.done+goal/100*(pct===50?testedPercent():senior(2)?1.25:1));
      }
    }
  }
  if(g.done>=reviewGoal(goal))g.done=goal;
}
// Tickets accrue at progress boundaries, including those crossed offline.
const ticketJobs=["核对配送地址","校准换乘时间","复核译文","同步街区地图","备份月面数据","联调供水站","校验航线","调平能源负载","测试星际时钟","复核轨道分配","重跑宇宙样本","合并星系分支"];
const ticketCost=20000;
// Leave a full percentage point to turn in the last ticket before automatic acceptance.
const ticketThreshold=n=>Math.min(5*n,reviewPercent()-1);
function ticketsReady(){
  if(!g.world||g.tech<10||ready())return 0;
  const goal=target(9);
  const remaining=(reviewGoal(goal))-g.done;
  const unlocked=g.done>=goal/100*ticketThreshold(18)?18:Math.floor(g.done/(goal/20));
  return Math.max(0,Math.min(unlocked-g.tickets,Math.floor(g.free/ticketCost),Math.ceil(remaining/(goal/400))));
}
function deliverTickets(){
  const n=ticketsReady();
  if(!n)return;
  g.free-=ticketCost*n;
  g.tickets+=n;
  advance(target(9)/400*n);
  notify(ticketJobs[g.world-1]+" · 交付 "+n+" 单，推进 "+n/4+"%");
}
function renderTickets(){
  const panel=$("nextAction"),btn=$("actionGo");
  setFlag(panel,"hidden",!g.world);
  if(panel.hidden)return;
  const summary=ticketJobs[g.world-1]+" · "+g.tickets+"/18\n";
  // Keep the next station's button out from under a second tap on the last ticket.
  if(ready()){
    setText($("actionInfo"),summary+(finished()?"已征服宇宙":g.world===worlds.length?"终章已验收":"可前往下一站"));
    setText(btn,"已验收");
    setFlag(btn,"disabled",true);
    return;
  }
  const n=ticketsReady(),pct=ticketThreshold(Math.min(18,g.tickets+1));
  const capped=g.tech<10&&g.tech>=trainingLimit();
  const next=capped?"本站微调已满，下站继续。":g.tech<10?"微调升到 10 级后开放工单":g.tickets===18?"本关工单已清空":g.done<target(9)/100*pct?"下张工单 "+pct+"% · 每单 +0.25%":"每单 2 万 Token，现有 "+fmt(g.free);
  setText($("actionInfo"),summary+(n?"消耗 "+fmt(n*ticketCost)+" Token · 推进 "+n/4+"%":next));
  setText(btn,n?"交付 "+n+" 单":capped?"等下一站":g.tech<10?"去微调":g.tickets===18?"已完成":g.done<target(9)/100*pct?"未开放":"缺 Token");
  setFlag(btn,"disabled",capped||(!n&&g.tech===10));
}
function projectHint(shortage){
  const i=g.tier;
  if(finished())return "所有项目已完成。";
  if(ready()&&rankReady()){
    if(g.world===worlds.length)return "终章已验收，点「征服宇宙」。";
    if(i===9)return g.world?"点「继续」进入下一站。":"点「发布小镇」进入星际。";
    return g.cash<fee(i)?"再赚 "+fmt(BigInt(fee(i))-g.cash)+" 元解锁新 Agent。":"可以解锁新 Agent 了。";
  }
  if(shortage>0)return "每秒还差 "+perSecond(shortage)+" Token。升级产线，或先手动买一包。";
  if(!rankReady())return toolNames[i]+" 还差 "+(minRank(i)-countAt(i))+" 级。攒够 "+fmt(upgradeCost(i))+" 元就能再升一级。";
  if(canEarlyRebirth())return "发布小镇前可选择首次转生，带入门工作台重跑小镇。";
  if(!g.world&&pendingIncidents())return "点选项目里的问题环节，或发「继续」让 Klaude 代查。";
  if(!g.world)return "升级 Agent 或在专精卡查看触发方式。";
  if(g.tech<10)return g.tech<trainingLimit()?"到 Token 来源页用产线结余微调，本站可升至 Lv."+trainingLimit()+"。":"本关微调已完成。下一关再开放两级，满级后开启跃迁和工单。";
  if(g.tickets>=18)return "本站工单已交完，进度到 "+reviewPercent()+"% 即可验收。";
  const pct=ticketThreshold(g.tickets+1);
  return (g.done<target(9)/100*pct?"进度到 "+pct+"% 解锁下张工单。":"已有工单，可攒着一起交。")+"每单用 2 万 Token 推进 0.25%。";
}
const retryBonus=count=>g.compiles%4+count>=4?retrySeconds():0;
function updateLab(){
  const i=g.tier,end=i===9;
  setFlag($("lab"),"hidden",!g.agent);
  setFlag($("showBuild"),"hidden",!g.launched);
  $("helper").style.filter="hue-rotate("+i*32+"deg)";
  $("scene").style.setProperty("--sun",i*3+"deg");
  $("scene").classList.toggle("launched",g.launched);
  setFlag($("lights"),"hidden",!g.launched);
  if(!g.agent)return;
  const [title,brief]=g.world?worlds[g.world-1]:projects[i].slice(2);
  const full=crewStats(),live=crewStats(g.free+g.tokens+production());
  setFlag($("cloudPanel"),"hidden",!g.world||finished());
  if(g.world&&!finished()){
    const quote=cloudQuote(live);
    $("cloud").checked=g.cloud;
    setText($("cloudTimer"),ready()?"已停租":!g.cloud?"已关闭":!live.work?"等 Token":(60-g.cycle%60)+" 秒后结算");
    const reserve=quote.reserve>60n*live.pay?"为专精留 "+fmt(quote.reserve)+" 元":"预留 60 秒收入";
    setText($("cloudInfo"),"每工作 60 秒最多花 "+fmt(quote.price)+" 元，推进 "+quote.seconds+" 秒。"+reserve+"，钱少就按比例租。");
    const context=g.world<worlds.length&&contextLimit()?" · 下关压缩包 +"+Math.floor(g.contextTokens/12000)+"%":"";
    setText($("cloudDetail"),(g.cloud&&!ready()&&live.work?"按当前余额可租 "+fmt(quote.cost)+" 元，推进 "+fmt(quote.work)+" 格":"暂停时不扣费")+context);
  }
  renderTickets();
  const shortage=full.people-production(),speed=projectedDps(full,production());
  setText($("chapter"),g.world?"\u661f\u9645 "+g.world+" / 12":"\u9879\u76ee "+i+" / 9");
  setText($("project"),finished()?"\u2605 \u4f60\u5f81\u670d\u4e86\u5b87\u5b99\uff01":title);
  setText($("brief"),finished()?"\u4ece\u4e00\u4e2a\u5c0f\u722c\u866b\uff0c\u5230\u6574\u4e2a\u5b87\u5b99\u90fd\u5728\u8fd0\u884c\u4f60\u7684\u4ee3\u7801\u3002":brief);
  setFlag($("bar"),"max",i?target(i):fee(0));
  setFlag($("bar"),"value",i?g.done:Math.min(Number(g.cash),fee(0)));
  if(!g.world||ready())setText($("steps"),i?(ready()?"\u4ea4\u4ed8 "+fmt(target(i))+" \u683c":"\u8fd8\u5dee "+fmt(target(i)-g.done)+" \u683c"):
    "\u5de5\u574a\u8d44\u91d1 "+fmt(Math.min(Number(g.cash),fee(0)))+" / "+fmt(fee(0))+" \u5143");
  setFlag($("tools"),"hidden",i<3);
  const state=[g.idle?"托管":"结对"];
  const charge=g.charge+"/"+compileLimit(),auto=autoBatchSize();
  if(i>=6&&!ready())state.push((auto===2?"连编 ":auto?"自动编译 ":"编译 ")+charge);
  if(g.world&&g.tech===10&&!ready())state.push("跃迁 "+g.warps+"/"+warpLimit());
  setText($("toolState"),state.join(" · "));
  const finishAt=reviewGoal(target(i));
  const nextJob=g.world&&g.tech===10&&g.tickets<18?target(9)/100*ticketThreshold(g.tickets+1):0;
  const untilJob=nextJob>g.done&&nextJob<finishAt;
  const seconds=speed?Math.ceil(((untilJob?nextJob:finishAt)-g.done)/speed):0;
  const eta=seconds<60?seconds+" \u79d2":seconds<3600?Math.ceil(seconds/60)+" \u5206":fmt(seconds/3600)+" \u5c0f\u65f6";
  setText($("eta"),i&&ready()?"\u2713 \u5df2\u5b8c\u6210":!live.work?"\u7b49\u5f85 Token":speed<perSecond(full.work)?"\u7f3a\u4f9b \u00b7 \u5c11 "+fmt(perSecond(full.work)-speed)+" DPS":!i?"":(untilJob?"距工单约 ":"按基础速度约 ")+eta);
  if(g.world&&!ready()){
    setText($("steps"),(100*g.done/target(9)).toFixed(2)+"% · "+(reviewPercent())+"% 验收");
  }
  setFlag($("warp"),"hidden",!g.world||g.tech<9||(g.tech===9&&trainingLimit()<10));
  setFlag($("warp"),"disabled",ready()||g.tech<10||g.free<60000||g.warps>=warpLimit());
  setText($("warp"),ready()?"本站已验收":g.tech<10?"微调到 10 级后可跃迁":g.warps>=warpLimit()?"本关跃迁已用完":
    (autoWarp()?"自动跃迁已开 · ":"")+"跃迁 +"+fmt(warpPermille()/10)+"% · 6万 Token · 剩 "+Math.max(0,warpLimit()-g.warps)+" 次");
  $("pair").classList.toggle("selected",!g.idle);
  $("idle").classList.toggle("selected",g.idle);
  setText($("explain"),g.idle?"\u6a21\u578b\u6258\u7ba1 \u00b7 \u81ea\u52a8\u6536\u5165 +"+routePercent()+"%":"\u6bcf\u6b21 AI \u8865\u5168\u63a8\u8fdb "+fmt(power(i)*2)+" \u683c\u3002");
  setFlag($("burst"),"hidden",i<6||(!g.world&&ready()));
  setFlag($("burst"),"disabled",ready()||g.charge<25||!live.work);
  setText($("burst"),ready()?"本站已验收":g.charge<25?(auto===2?"托管连编":auto?"托管编译":"并行编译")+" · 充能 "+charge+(workRate()>1?" 工作秒":" 秒"):
    !live.work?"编译等待 Token":(workRate()>1?"编译 1 次 · 推进 "+(compileSeconds()+retryBonus(1))+" 工作秒":"编译 1 次 · 用 25 秒充能 · 推进 "+(compileSeconds()+retryBonus(1))+" 秒"));
  setText($("offer"),end?(finished()?"\u901a\u5173":g.world===worlds.length?"\u5b87\u5b99\u7ec8\u7ae0":"\u4e0b\u4e00\u7ad9 \u00b7 "+worlds[g.world][0]):
    "\u89e3\u9501 "+toolNames[i+1]);
  let info=end?(finished()?"看看你写过的代码。":g.world===worlds.length?"验收后，点「征服宇宙」。":ready()?"项目已验收，可以交付。":"完成项目后前往下一站。"):
    "+"+fmt(perSecond(dps(i+1,1)))+" DPS \u00b7 +"+fmt(perSecond(output(i+1)))+" \u5143/\u79d2";
  if(!rankReady())info=toolNames[i]+" \u8fd8\u9700\u5347 "+(minRank(i)-countAt(i))+" \u7ea7";
  if(!end)info+=" \u00b7 "+projects[i+1][1]+" \u6a21\u578b \u00b7 "+agentSkills[i+1].split(" \u00b7 ")[0];
  const cap=prepLimit(g.world);
  setFlag($("prepPanel"),"hidden",!ready()||!cap);
  if(ready()&&cap){
    const pct=Math.floor(600*g.prep/cap)/100;
    const left=live.work?Math.ceil((cap-g.prep)/live.work):0;
    setFlag($("prepBar"),"max",cap);
    setFlag($("prepBar"),"value",g.prep);
    setText($("prepValue"),(g.prep&&!pct?"<0.01":fmt(pct))+"% / 6%");
    setText($("prepHint"),g.prep===cap?"已存满，点「继续」带入下一站。":live.work?
      "现在就能交付，预研会一起带走。按当前速度约 "+(left<60?left+" 秒":Math.ceil(left/60)+" 分钟")+" 存满。":"缺 Token，预研暂停。仍可交付。");
  }
  setText($("upgradeInfo"),info);
  setFlag($("acquire"),"disabled",finished()||!rankReady()||!ready()||(!end&&g.cash<fee(i)));
  setText($("acquire"),end?(finished()?"\u5df2\u5b8c\u6210":g.world===worlds.length?"\u5f81\u670d\u5b87\u5b99":g.world?"\u7ee7\u7eed":"\u53d1\u5e03\u5c0f\u9547"):
    (ready()?"\u89e3\u9501":"\u5148\u5b8c\u6210\u9879\u76ee")+" \u00b7 "+fmt(fee(i))+" \u5143");
  if(!rankReady())setText($("acquire"),"\u5148\u5347\u5230 Lv."+minRank(i));
  if(!g.tier)return;
  setText($("hintTitle"),shortage>0&&!(ready()&&rankReady())?"产线不足":"下一步");
  setText($("hint"),projectHint(shortage));
}
function compileBatch(live,count,time){
  if(!live.work||g.charge<count*25||ready())return 0n;
  g.charge-=count*25;
  const retry=retryBonus(count);
  g.compiles+=count;
  const seconds=count*compileSeconds();
  advance(Math.floor((seconds+retry)*live.work));
  const reward=BigInt(seconds*4)*live.pay/4n;
  g.cash+=reward;
  if(time>performance.now()-5000)recent.push({time,amount:reward});
  earnTokens(800*g.recycle*count);
  return reward;
}
function bindLab(){
  $("actionGo").onclick=()=>{
    tick();
    if(!g.world||ready()||(g.tech<10&&g.tech>=trainingLimit()))return;
    if(g.tech<10){openTab("fuel","train");return;}
    deliverTickets();
    draw();
  };
  for(const id of ["pair","idle"])$(id).onclick=()=>{
    tick();
    if(g.tier>=3)g.idle=id==="idle";
    draw();
  };
  $("cloud").onchange=e=>{
    const checked=e.target.checked;
    tick();
    g.cloud=checked;
    draw();
  };
  $("burst").onclick=()=>{
    tick();
    if(g.charge<25||ready()||g.tier<6)return;
    const live=crewStats(g.tokens+g.free+production());
    if(!live.work)return;
    const reward=compileBatch(live,1,performance.now());

    notify("\u5e76\u884c\u7f16\u8bd1\u5b8c\u6210 +"+fmt(reward)+" \u5143");
    draw();
  };
  $("acquire").onclick=()=>{
    tick();
    if(!g.agent||!rankReady()||!ready()||finished())return;
    if(g.tier!==9&&g.cash<fee(g.tier))return;
    const previous=target(g.tier);
    const prepared=g.prep;
    g.prep=0;
    const indexed=specialized(7),extracting=specialized(1);
    const recovered=specialized(2)?120n*crewStats(g.tokens+g.free+production()).pay:0n;
    if(recovered){
      changeCash(recovered);
      float("\u6f0f\u5355 +"+fmt(recovered),55,65);
    }
    g.reasonSteps=0;
    g.compiles=0;
    g.cycle=0;
    if(specialized(0))g.clients=Math.min(6,g.clients+1);
    if(g.tier===9){
      g.launched=true;
      if(g.world===worlds.length){
        g.victory=true;
        g.earlyRebirth=false;
      }
      else{
        g.world++;
        g.warps=g.tickets=g.treeRuns=0;
        g["start"+stage()]=2+g.clicks+g.bonus+g.worked;
        g.done=g.charge=0;
      }
      notify(finished()?"\u5b87\u5b99\u5df2\u5f81\u670d\uff01":"\u65b0\u9879\u76ee \u00b7 "+worlds[g.world-1][0]);
    }else{
      g.cash-=BigInt(fee(g.tier));
      g.tier++;
      g["rank"+g.tier]=1;
      currentTab="agents";
      g["start"+g.tier]=2+g.clicks+g.bonus+g.worked;
      g.done=g.charge=0;
      notify(canEarlyRebirth()?"Klaude 已就位 · 现可首次转生":delegating()&&g.tier===5?"DeepPeek Harness \u5df2\u63a5\u624b\u3002\u4f60\u53ea\u7ba1\u53d1\u201c\u7ee7\u7eed\u201d\u3002":toolNames[g.tier]+" \u5df2\u5c31\u7eea");
    }
    if(!finished()){
      if(g.tier===9){
        g.incidentCharge=Math.max(incidentPeriod,g.incidentCharge);
        g.incidentNo=g.incidentTaps=0;
      }
      g.contextUsed=contextLimit()?Math.floor(g.contextTokens/12000):0;
      g.contextTokens=0;
      if(g.contextUsed)advance(target(g.tier)/100*g.contextUsed);
      if(indexed)advance(reuse(previous,target(g.tier)));
      if(prepared)advance(prepared);
      if(extracting)earnTokens(Math.floor(capacity()/2));
    }
    draw();
  };
}
