"use strict";
// The gateway routes work already split by the subagent scheduler.
const collaboration=[
  {key:"cli",name:"CLI \u59d4\u6d3e",tier:1,cost:1800n,slots:2,
    text:"\u4e3b\u529b\u8c03\u7528\u4e0a\u4e00\u6b3e\u5de5\u5177\u7684\u547d\u4ee4\u884c\uff0c\u4e24\u6b3e\u4e00\u8d77\u5de5\u4f5c\u3002"},
  {key:"workers",name:"\u5e76\u884c\u5b50\u4ee3\u7406",tier:2,cost:36000n,slots:4,
    text:"\u628a\u4efb\u52a1\u62c6\u6210\u5b50\u4efb\u52a1\uff0c\u4e3b\u529b\u548c\u6700\u8fd1\u4e09\u6b3e\u5de5\u5177\u5e76\u884c\u3002"},
  {key:"gateway",name:"\u53cd\u5411\u4ee3\u7406\u4e0e\u8c03\u5ea6",tier:4,cost:7200000n,slots:10,
    text:"\u8c03\u5ea6\u5668\u5206\u914d\u5b50\u4efb\u52a1\uff0c\u7f51\u5173\u8f6c\u53d1\u8bf7\u6c42\u3002\u5168\u90e8\u5df2\u89e3\u9501\u5de5\u5177\u90fd\u80fd\u63a5\u6d3b\u3002"}
];
// The first assignment comes two projects after hire. Keep the old keys so
// a returning player keeps every previously bought specialty, even before its new gate.
const specialties=[
  ["orders","自动接单","基础订单 ×4。基础 Agent 每级再接主力单级收入的 10%。每次交付积累 1 位客户，最多 6 位，星际满额云任务每位多跑 1 秒。"],
  ["extract","结构化提取","小镇每分钟预编译上限从 12 秒升至 17 秒，补全多得 15 Token。交付补半仓，星际每溢出 1.2 万 Token，下站多做 1%，最多 5%。"],
  ["trace","日志溯源","进度每过 20%、40%、60%、80%，重放日志各追回 1% 工作量。交付还补发 120 秒收入。"],
  ["tests","回归测试","所有工具从 4 级升 5 级起打六折。星际过半，每款满级在岗工具免去 1% 返工，最多 5%。"],
  ["inventory","MCP 库存联查","常驻产量 +50%，最多多产 100 Token/秒。小镇预编译每满 3 秒再送 1 秒。星际跃迁从 0.5% 升到 1%，满级微调后托管可自动跃迁。"],
  ["reason","长链推理","每发 10 次「继续」推进 1.6%。托管每工作 180 秒自动推理，推进 1%。每关共用 5 次。"],
  ["split","任务分解","托管每 50 秒自动连编两次，每次推进 3 秒并结算收入。结对可存两次，单次从 3 秒升至 5 秒。"],
  ["index","RAG 索引","购买时和换项目时，复用上一项目 25% 的工作量，最多抵下个项目的 6%。模型微调成本减半。"],
  ["route","模型路由","托管收入加成从 25% 提至 45%。前八款工具中，每款在岗且达到 10 级，满额云任务多跑 1 秒，最多 6 秒。"],
  ["review","代码审查","进度到 94% 自动验收，交付仍由你确认。"]
];
// Each later role has its own trigger. It works even if the first was skipped.
// Stars use the expected economy of the chapter, never the current wallet.
const careers=[
  ["retainer","驻场维护","老客户包下值班时段。每工作 60 秒，额外完成 {n} 秒任务，不消耗云预算。"],
  ["kvPool","KV 缓存池","多存 {n} 份上下文。每份用 1.2 万溢出的 Token，在下一站抵 1% 的工作量。"],
  ["snapshot","故障快照","每 4 次编译追回 {retry} 秒工作量。没学任务分解时，托管每 25 秒自动编译一次。"],
  ["canary","灰度发布","到 50% 时自动灰度验证。每款达到 30 级的在岗工具减少 0.25% 返工，最多免 {canary}%。"],
  ["resupply","跨仓调拨","每站多跃迁 {n} 次，满级微调后托管自动执行。每次消耗 6 万 Token，留足一分钟用量。"],
  ["branchesAI","树搜索","每工作 180 秒，独立验证 {n} 个备选答案，每个推进 0.25%。每站最多验证 2 批。"],
  ["shards","弹性分片","把空闲线程分给老助手。每份分布式推理多做 {share}% 工作，不增加 Token 用量。"],
  ["library","向量知识库","建造工程时检索相似方案。每用一张蓝图，立即完成本关的 {reuse}%。"],
  ["overflowRoute","负载均衡","云算力满额后，用结余追加最多 {burst} 秒任务，每秒花 100 倍主力单级收入。不动用预留款。"],
  ["mergeQueue","合并队列","提前合并已验收的分支。验收门槛再降低 {n} 个百分点，可与代码审查叠加。"]
];
const starUnit=w=>BigInt(Math.round(9*1.5**w)*2**Math.min(10,2*w))*1000000000n;
const careerBudget=[980,1850,1750,3200,3800,10000,20000,30000,38000,36000];
const specialtyRank=i=>i?6+Math.floor(i/2):5;
const firstRoles=specialties.map(([key,name,text],i)=>({
  key,tool:i,name,text,tier:i+2,rank:1,at:i<8?0:15,
  cost:i<8?BigInt(260+70*i)*9n*BigInt(power(i+2)):starUnit(i-7)*BigInt(i===8?620:1200)
}));
// Time the purchase to the work it helps: canary before halfway, shards after the warp rush.
const starMilestones=[42,50,25,25,25,25,45,39,36,42];
const starRoles=careers.map(([key,name,text],i)=>({
  key,tool:i,name,text,tier:10+i,rank:2,at:starMilestones[i],
  cost:starUnit(i+1)*BigInt(careerBudget[i])
}));
const perks=[...collaboration,...firstRoles,...starRoles];
const spaceRoles=perks.filter(p=>p.tier>=10);
const specialized=i=>participating(i)&&g[firstRoles[i].key];
const veteran=i=>participating(i)&&g[starRoles[i].key];
const bands=i=>Math.floor(countAt(i)/10);
const reviewPercent=(s=g)=>100-(s.review?6:0)-(s.mergeQueue?Math.floor(s.rank9/10):0);
const reviewGoal=(goal,s=g)=>Math.ceil(goal/100*reviewPercent(s));
const reuse=(oldGoal,newGoal)=>Math.min(Math.floor(oldGoal/4),Math.floor(newGoal/100*(senior(7)?7:6)));
const contextLimit=()=>12000*((specialized(1)?5:0)+(veteran(1)?bands(1):0));
const warpLimit=()=>5+(veteran(4)?bands(4):0);
const canaryPercent=()=>Math.min(bands(3)/2,toolNames.filter((_,i)=>participating(i)&&countAt(i)>=30).length/4);
const localLimit=()=>specialized(1)?17:12;
const shardPercent=()=>veteran(6)?bands(6)*6:0;
const libraryPermille=()=>veteran(7)?bands(7):0;
const cloudBurst=()=>veteran(8)?bands(8)*3:0;
const retrySeconds=()=>veteran(2)?bands(2)*2:0;
const commission=(n,lead=g.tier)=>lead?BigInt(n)*output(lead)/10n:0n;
const autoWarp=()=>g.idle&&(specialized(4)||veteran(4));
const autoBatchSize=()=>!g.idle?0:specialized(6)?2:veteran(2)?1:0;
const compileLimit=()=>specialized(6)?50:25;
const routePercent=()=>specialized(8)?45:25;
const compileSeconds=(idle=g.idle,split=specialized(6))=>(idle?(split?3:1):(split?5:3))+
  g.recycle/2+g.incremental/2+(split&&countAt(6)>=30?0.5:0)+(g.factory===4?0.75:g.factory===3?0.25:0);
const mentorNotes=[
  "满额云任务再加 1 秒","缓存命中时再推进 1%","每次日志重放多推进 0.25%",
  "满员测试上限升至 5.5%","每次跃迁再推进 0.2%","每次推理再推进 0.2%",
  "每次编译多推进 0.5 秒","成果复用上限升到 7%","满额路由再分担 1 秒"
];
const senior=i=>countAt(i)>=30&&specialized(i);
const thoughtPermille=(manual,trained=senior(5))=>(manual?16:10)+(trained?2:0);
function reasoningStep(steps=1,manual=steps===1){
  if(!specialized(5)||ready()||g.reasonSteps>=50)return;
  const prev=Math.floor(g.reasonSteps/10);
  g.reasonSteps=Math.min(50,g.reasonSteps+steps);
  if(Math.floor(g.reasonSteps/10)>prev){
    advance(Math.floor(target(g.tier)/1000*thoughtPermille(manual)));
    if(steps===1)notify("\u63a8\u7406\u5b8c\u6210 \u00b7 \u9879\u76ee +"+fmt(thoughtPermille(true)/10)+"% \u00b7 \u5269 "+(5-Math.floor(g.reasonSteps/10))+" \u6b21");
  }
}
function roleText(p){
  if(p.slots)return p.text;
  const i=p.tool;
  if(p.rank===1){
    const note=mentorNotes[i];
    if(p.key==="reason"&&g.tier===9)return "每发 10 次「继续」或手动排障成功一次，额外推进 "+fmt(thoughtPermille(true)/10)+"%。托管每工作 "+(180/workRate())+" 秒推进 "+fmt(thoughtPermille(false)/10)+"%。三种方式每关共用 5 次。";
    const text=workRate()===1?p.text:({
      1:"小镇每 6 秒预编译一次，上限由 12 升至 17 工作秒。补全多得 15 Token，交付补半仓。星际每溢出 1.2 万 Token，下站多做 1%，最多 5%。",
      2:"进度每过 20%、40%、60%、80%，各追回 1%。交付补发 120 工作秒的收入，相当于当前 12 秒的自动收入。",
      4:"常驻产量 +50%，最多多产 1000 Token/秒。预编译每满 3 工作秒再送 1 工作秒。星际跃迁从 0.5% 升到 1%，满级微调后托管可自动跃迁。",
      5:"每发 10 次「继续」推进 1.6%。托管每工作 18 秒自动推理，推进 1%。每关共用 5 次。",
      6:"托管每 5 秒连编两次，每次推进 3 工作秒并结算收入。结对可存两次，单次从 3 工作秒升至 5 工作秒。"
    }[i]||p.text);
    return text+(note?" "+(countAt(i)>=30?"Lv.30":"升至 Lv.30")+" · "+note+"。":"");
  }
  const n=Math.max(2,bands(i));
  return p.text.replace("{n}",n).replace("{canary}",n/2).replace("{retry}",2*n).replace("{share}",6*n)
    .replace("{reuse}",fmt(n/10)).replace("{burst}",n*3);
}
function roleStatus(p){
  const i=p.tool;
  if(!participating(i))return "待机 · 接入协作后生效";
  if(p.rank===2){
    const next=countAt(i)<40?" · Lv."+10*(bands(i)+1)+" 增强":"";
    switch(i){
      case 0:return (60-g.cycle%60)+" 秒后值班 · 每轮 +"+bands(0)+" 秒"+next;
      case 1:return "下站已存 "+Math.floor(g.contextTokens/12000)+"/"+contextLimit()/12000+"%"+next;
      case 2:return "还差 "+(4-g.compiles%4)+" 次编译 · 追回 "+retrySeconds()+" 秒"+next;
      case 3:return "灰度覆盖 "+canaryPercent()+"% · "+(g.done>=target(9)/2?"下站再检":"进度过半触发")+next;
      case 4:return "跃迁 "+g.warps+"/"+warpLimit()+next;
      case 5:return "已验证 "+g.treeRuns+"/2 批 · 每批 +"+fmt(bands(5)/4)+"%"+next;
      case 6:return "推理分片 +"+shardPercent()+"%"+next;
      case 7:return "还可建 "+(42-planTotal())+" 次工程"+next;
      case 8:return g.cloud?"追加上限 "+cloudBurst()+" 秒"+next:"云算力已暂停";
      case 9:return "当前 "+reviewPercent()+"% 验收"+next;
    }
  }
  switch(i){
    case 0:return "满供派单 +"+fmt(perSecond(commission(countAt(0))))+" 元/秒 · 客户 "+g.clients+"/6";
    case 1:return g.world?"下站压缩包 +"+Math.floor(g.contextTokens/12000)+"%":"预编译上限 "+localLimit()+(workRate()>1?" 工作秒":" 秒");
    case 2:return "交付可补发 "+fmt(120n*crewStats(g.free+g.tokens+production()).pay)+" 元";
    case 3:return "升级六折"+(g.world?" · 测试覆盖 "+testedPercent()+"%":"");
    case 4:return "增产 "+perSecond(inventoryBoost(rawProduction()))+" Token/秒"+(g.tech===10?" · 跃迁 "+g.warps+"/"+warpLimit():"");
    case 5:return "推理 "+Math.floor(g.reasonSteps/10)+"/5 次"+(g.reasonSteps<50?" · 再发 "+(10-g.reasonSteps%10)+" 次继续":"");
    case 6:return (g.idle?"托管连编":"手动编译")+" · 已编译 "+g.compiles+" 次";
    case 7:return g.tech===10?"下站可复用成果":"下次微调 "+fmt(trainingPrice())+" Token";
    case 8:return "满额云任务分担 "+delegatedSeconds()+" 秒";
    case 9:return "当前 "+reviewPercent()+"% 验收";
  }
}
const retrieveWork=()=>reuse(g.world?target(9,g.world-1):target(8,0),target(9));
function rolePreview(p){
  const i=p.tool,n=bands(i);
  switch(p.key){
    case "orders":return "满供派单 +"+fmt(perSecond(commission(countAt(0))))+" 元/秒，另计基础订单";
    case "extract":return !g.world?"每轮预编译上限增加 5 "+(workRate()>1?"工作秒":"秒"):g.world===worlds.length?"AI 补全多得 15 Token":
      "每溢出 1.2 万 Token，下站多做 1% · 上限增加 5%";
    case "trace":return "交付可追回 "+fmt(120n*crewStats(g.free+g.tokens+production()).pay)+" 元";
    case "tests":{
      const r=countAt(g.tier);
      return r>=40?"主力已满级，折扣适用于其他助手":r<4?"主力升至 4 级后享受折扣":"主力下一级省 "+fmt(upgradeCost(g.tier)*40n/100n)+" 元";
    }
    case "inventory":return "立即增产 "+perSecond(inventoryBoost(rawProduction()))+" Token/秒";
    case "reason":{
      const trained=countAt(i)>=30;
      return "5 次全手动推进 "+thoughtPermille(true,trained)/2+"% · 全托管 "+thoughtPermille(false,trained)/2+"%";
    }
    case "split":return "托管连编推进 "+fmt(compileSeconds(true,true)*2)+" 秒 · 结对每次 "+fmt(compileSeconds(false,true))+" 秒";
    case "index":return ready()?"交付后复用成果":"立即检索 "+fmt(Math.min(retrieveWork(),target(g.tier)-g.done))+" 格";
    case "route":return "可委派给前八款助手 · 托管加成 +20 个百分点";
    case "review":return "提前验收 "+fmt(target(9)/100*6)+" 格";
    case "retainer":return "每分钟多做 "+fmt(n*crewStats().work)+" 格（满供）";
    case "kvPool":return "压缩上限 +"+fmt(n*12000)+" Token";
    case "snapshot":return "下次快照还差 "+(4-g.compiles%4)+" 次编译";
    case "canary":return "当前可免 "+canaryPercent()+"% 返工";
    case "resupply":return "本关跃迁上限 5 → "+(5+n)+" 次";
    case "branchesAI":return "验证 2 批可推进 "+fmt(n/2)+"%";
    case "shards":{
      const seconds=batchQuote(crewStats().people).seconds;
      return seconds?"按当前库存每轮多做 "+fmt(seconds*n*0.06)+" 秒":"等 Token 结余 · 每份推理 +"+(6*n)+"%";
    }
    case "library":return "本关每张蓝图再做 "+fmt(target(9)/1000*n)+" 格";
    case "overflowRoute":return g.cloud?"满额时每轮最多追加 "+(3*n)+" 秒":"需开启云算力";
    case "mergeQueue":return "验收门槛 "+reviewPercent()+"% → "+(reviewPercent()-n)+"%";
  }
}
function roleLabel(p){
  if(g[p.key])return "✓ "+p.name+" · "+(participating(p.tool)?roleStatus(p):"待机")+" ›";
  const reason=prerequisite(p);
  return p.name+" · "+(reason|| (g.cash>=p.cost?"可购买":fmt(p.cost)+" 元"))+" ›";
}
function slots(){
  return g.solo?1:g.gateway?10:g.workers?4:g.cli?2:1;
}
const participating=i=>g.agent&&i<=g.tier&&i>g.tier-slots();
function prerequisite(p){
  if(!g.agent)return "先解锁基础 Agent";
  if(p.slots){
    if(g.tier<p.tier)return "先解锁 "+toolNames[p.tier];
    const prev=collaboration[collaboration.indexOf(p)-1];
    return prev&&!g[prev.key]?"先买"+prev.name:"";
  }
  if(stage()<p.tier)return p.tier<10?"等 "+toolNames[p.tier]:"星际 "+(p.tier-9)+" · "+p.at+"%";
  if(stage()===p.tier){
    if(p.tier<10&&countAt(p.tier)<specialtyRank(p.tool))return toolNames[p.tier]+" Lv."+specialtyRank(p.tool);
    if(p.at&&g.done<target(9)/100*p.at)return "本站进度 "+p.at+"%";
  }
  if(!participating(p.tool))return g.solo?"先关闭只开主力":"先接入协作";
  if(p.rank===2&&countAt(p.tool)<20)return toolNames[p.tool]+" Lv.20";
  if(finished()||g.world===worlds.length&&ready())return "本轮已通关";
  if(p.key==="library"&&planTotal()===42)return "工程已建完";
  if(g.world===worlds.length){
    if(p.key==="kvPool")return "已到最后一站";
    if(p.key==="canary"&&g.done>=target(9)/2)return "已过灰度节点";
  }
  return "";
}
const affordable=p=>!g[p.key]&&!prerequisite(p)&&g.cash>=p.cost;
function buyAbility(p){
  if(!affordable(p))return false;
  g.cash-=p.cost;
  g[p.key]=true;
  if(p.slots)g.solo=false;
  if(p.key==="index"&&!ready())advance(retrieveWork());
  if(p.tool===9)advance(0);
  return true;
}
function abilityStatus(){
  const total=Math.min(slots(),g.tier+1);
  return (total===1?"\u5355\u72ec\u5de5\u4f5c":"\u534f\u4f5c\u4e2d \u00b7 "+total+" \u6b3e\u5de5\u5177")+" \u00b7 \u4e3b\u529b "+toolNames[g.tier];
}
function renderAbilities(){
  setText($("abilityStatus"),abilityStatus());
  setFlag($("soloSwitch"),"hidden",!g.cli);
  $("solo").checked=g.solo;
  const list=$("perks");
  if(!list.childElementCount){
    for(const p of perks){
      const card=document.createElement("article");
      card.innerHTML="<div><span></span><h3></h3><p></p><small></small></div><button></button>";
      card.querySelector("h3").textContent=p.name;
      const button=card.querySelector("button");
      button.id="buy-"+p.key;
      button.onclick=()=>{
        if(g[p.key]){
          if(p.slots||!participating(p.tool))return;
          if(p.tool===4&&g.world&&g.tech<10)return openTab("fuel","train");
          if(p.key==="reason")return $("quickCode").click();
          return showProject(true);
        }
        tick();
        if(!buyAbility(p))return;
        notify(p.slots?p.name+" 已接通":toolNames[p.tool]+" · "+p.name+" 已解锁");
        draw();
      };
      list.append(card);
    }
  }
  const next=collaboration.find(p=>!g[p.key]);
  const arrange=list._stage!==stage();
  list._stage=stage();
  const count=perks.filter(p=>p.tool!==undefined&&g[p.key]).length;
  setText($("roleGuide"),g.solo?"只开主力时，待机助手的专精也会暂停。":!g.tier?"再招两款助手，基础 Agent 就能学习自动接单。":
    !g.world?"新助手接手项目，老助手解锁接力专精。点 Agent 卡上的专精名称可查看条件。":
    "星际专精需要对应助手达到 Lv.20，升到 Lv.30、40 时各增强一次。");
  setText($("roleCount"),count+"/20");
  [...list.children].forEach((card,k)=>{
    const p=perks[k],i=p.tool,owned=g[p.key],btn=card.querySelector("button");
    const future=!owned&&stage()<p.tier;
    setFlag(card,"hidden",p.slots?!owned&&p!==next:i>g.tier||p.rank===2&&future&&!g[firstRoles[i].key]);
    if(card.hidden){
      if(card.style.order)card.style.order="";
      return;
    }
    const reason=prerequisite(p);
    // Sort on entry, never move a button under a player's finger.
    if(arrange||!card.style.order){
      const group=owned?4:p.slots&&!future?0:!reason?1:future?3:2;
      card.style.order=100*group+(future?p.tier:30-p.tier);
    }
    card.classList.toggle("locked",future);
    card.classList.toggle("learned",owned);
    card.classList.toggle("canLearn",affordable(p));
    setText(card.querySelector("span"),p.slots?"团队协作":toolNames[i]+(p.rank===1?" · 接力专精":" · 星际专精"));
    setText(card.querySelector("p"),roleText(p));
    const note=card.querySelector("small");
    if(owned)setText(note,p.slots?"已接通":roleStatus(p));
    else if(p.slots){
      const now=crewStats(),after=crewStats(Infinity,-1,0,p.slots);
      setText(note,reason||"满供 +"+fmt(perSecond(after.work-now.work))+" DPS · 每秒多用 "+perSecond(after.people-now.people)+" Token");
    }else{
      setText(note,reason||(g.cash<p.cost?"还差 "+fmt(p.cost-g.cash)+" 元":rolePreview(p)));
    }
    let action="";
    if(owned&&!p.slots&&participating(i)&&!ready()){
      if(i===4&&g.world&&g.warps<warpLimit())action=g.tech<10?"去微调":"去跃迁";
      if(p.key==="reason"&&g.reasonSteps<50)action="发继续";
      if(i===6&&p.rank===1)action="去编译";
    }
    setFlag(btn,"disabled",owned?!action:!affordable(p));
    btn.classList.toggle("done",owned&&!action);
    setButton(btn,owned?action||(!p.slots&&!participating(i)?"待机":"✓ 已购"):reason?"未开放":"购买",owned?"":fmt(p.cost)+" 元");
  });
}
function bindAbilities(){
  $("solo").onchange=e=>{
    const checked=e.target.checked;
    tick();
    g.solo=g.cli&&checked;
    draw();
  };
}
