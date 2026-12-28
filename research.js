"use strict";
const modelDefaults={epoch:0,distill:0,quant:0,inference:0,training:0,studied:0,lastModel:0};
const branches=[
  ["distill","\ud83d\udc23 \u84b8\u998f","\u6bcf\u7ea7\u70b9\u51fb\u57fa\u7840\u6536\u5165 +1\uff0cAgent \u6536\u5165 +25%\u3002","\u6a21\u578b\u5b66\u4f1a\u4e86\u6211\u7684\u5de5\u4f5c\u3002\u6211\u5b66\u4f1a\u4e86\u7ed9\u6a21\u578b\u5f00\u5de5\u8d44\u3002"],
  ["quant","\ud83e\uddca \u91cf\u5316","\u6bcf\u7ea7\u5e38\u9a7b\u4ea7\u7ebf\u989d\u5916\u4ea7\u51fa 25%\uff08\u5411\u4e0a\u53d6\u6574\uff09\uff0c\u4e91\u7b97\u529b\u6bcf\u6b21\u6ee1\u989d\u591a\u8dd1 1 \u79d2\u3002","\u663e\u5b58\u7701\u4e0b\u6765\u4e86\u3002\u8001\u677f\u95ee\uff0c\u5de5\u4f4d\u80fd\u4e0d\u80fd\u4e5f\u538b\u4e00\u538b\uff1f"],
  ["inference","\ud83d\ude80 \u63a8\u6d4b\u89e3\u7801","\u6bcf\u7ea7\u5168\u961f\u57fa\u7840 DPS +15%\uff0c\u4e0d\u589e\u52a0 Token \u6d88\u8017\u3002","\u5b83\u731c\u4e2d\u4e86\u6211\u7684\u4e0b\u4e00\u53e5\u8bdd\u3002\u662f\u300c\u7ee7\u7eed\u300d\u3002"]
];
const modelLevel=s=>s.distill+s.quant+s.inference;
// The opt-in flag distinguishes an early second universe from a legacy one.
const canEarlyRebirth=(s=g)=>s.epoch===0&&s.agent&&s.tier===9&&s.rank9>0&&s.world===0&&!s.launched&&!s.victory&&!s.training;
const earlyRun=(s=g)=>s.earlyRebirth===true&&s.epoch===1&&!s.victory;
const workRate=(s=g)=>earlyRun(s)&&!s.world&&s.agent&&s.factory>0?10:1;
const modelDpsPercent=(s=g)=>earlyRun(s)?3+s.inference:20*s.epoch+15*s.inference;
const perSecond=n=>typeof n==="bigint"?n*BigInt(workRate()):n*workRate();
const elapsedSeconds=n=>Math.ceil(n/workRate());
function rebirthState(s=g){
  const early=canEarlyRebirth(s);
  if(s.training||s.epoch>=6||(!early&&!(s.victory&&s.world===worlds.length)))return null;
  const fresh={...initial,epoch:s.epoch+1,earlyRebirth:early,reduced:s.reduced,lastModel:s.lastModel,savedAt:Date.now()};
  for(const [key] of branches)fresh[key]=s[key];
  if(early)Object.assign(fresh,{level:2,ai:true,agent:true,rank0:1,factory:1});
  return fresh;
}
// Past runs completed every milestone. Reserve the current sample until deployment.
const samples=s=>s.epoch?(s.epoch-1)*3+1+Number(s.tier>=4)+Number(s.world>0)-modelLevel(s):0;
const studyCost=s=>[0,120,1200][modelLevel(s)%3];
// A queued model has already paid its fee. Do not hold that fee twice.
const researchReserve=()=>g.epoch&&!g.training&&samples(g)>0?studyCost(g):0;
const studyTime=s=>[60,180,600][modelLevel(s)%3];
function validModel(s){
  return Object.keys(modelDefaults).every(k=>Number.isSafeInteger(s[k])&&s[k]>=0)
    &&s.epoch<=6&&s.lastModel<=3&&s.training<=3&&branches.every(([k])=>s[k]<=6)
    &&(s.epoch||!modelLevel(s))&&samples(s)>=0&&s.studied<=studyTime(s)
    &&(s.training?samples(s)>0&&s[branches[s.training-1][0]]<6:!s.studied);
}
function study(seconds){
  if(g.training)g.studied=Math.min(studyTime(g),g.studied+seconds);
}
function trainModel(id){
  if(!g.epoch||!branches[id-1])return false;
  const key=branches[id-1][0];
  if(g.training){
    if(g.training!==id||g.studied<studyTime(g))return false;
    g[key]++;
    g.lastModel=id;
    g.training=g.studied=0;
  }else{
    if(!samples(g)||g[key]>=6||g.free<studyCost(g))return false;
    g.free-=studyCost(g);
    g.training=id;
  }
  return true;
}
const earlyWarning="本轮资金、Token、团队、项目和代码将清空。新宇宙从两级插件、TRAY、一级基础 Agent 和一级桌面矿机起步。小镇自动工作 10 倍速，发布小镇后恢复常速。";
const trialText="首次征服宇宙前，转生增加 3% 基础 DPS，推测解码每级再加 1%。通关后恢复常规加成，分别为 20% 和 15%。";
const rebirthQuestion="\u672c\u8f6e\u8d44\u91d1\u3001Token\u3001\u56e2\u961f\u3001\u9879\u76ee\u548c\u4ee3\u7801\u5c06\u6e05\u7a7a\u3002\u4fdd\u7559\u5df2\u90e8\u7f72\u6a21\u578b\u3001\u672a\u7528\u6837\u672c\u548c\u52a8\u753b\u8bbe\u7f6e\u3002";
let rebirthPending=false,rebirthError="";
// Some embedded browsers allow dialogs but block form submissions, including method="dialog".
// A decision is a local button action. Dismissal never authorizes a destructive operation.
function askDecision(id,title,message,action){
  if(document.querySelector("dialog.decision"))return Promise.resolve(false);
  const check=document.createElement("dialog");
  check.id=id+"Check";
  check.className="decision";
  check.setAttribute("aria-labelledby",id+"Title");
  check.setAttribute("aria-describedby",id+"Warning");
  const heading=document.createElement("h2"),warning=document.createElement("p");
  heading.id=id+"Title";
  heading.textContent=title;
  warning.id=id+"Warning";
  warning.textContent=message;
  const actions=document.createElement("div");
  const cancel=document.createElement("button"),accept=document.createElement("button");
  cancel.type=accept.type="button";
  const suffix=id[0].toUpperCase()+id.slice(1);
  cancel.id="cancel"+suffix;
  cancel.autofocus=true;
  cancel.textContent=action?"取消":"知道了";
  actions.append(cancel);
  if(action){
    accept.id="confirm"+suffix;
    accept.textContent=action;
    accept.disabled=true;
    actions.append(accept);
  }
  check.append(heading,warning,actions);
  document.body.append(check);
  return new Promise((resolve,reject)=>{
    let settled=false,guard;
    function finish(yes){
      if(settled)return;
      settled=true;
      clearTimeout(guard);
      check.onclose=check.oncancel=null;
      if(check.open)check.close();
      check.remove();
      resolve(yes);
    }
    cancel.onclick=()=>finish(false);
    accept.onclick=()=>{if(check.open&&!accept.disabled)finish(true)};
    check.oncancel=e=>{e.preventDefault();finish(false)};
    check.onclose=()=>finish(false);
    try{
      check.showModal();
      // Let a trailing tap on the opener pass before enabling the destructive button.
      if(action)guard=setTimeout(()=>{accept.disabled=false},350);
    }catch(error){
      check.remove();
      reject(error);
    }
  });
}
function askRebirth(){
  if(canEarlyRebirth())return askDecision("rebirth","重新出发，启动第 2 宇宙？",earlyWarning,"确认转生");
  return askDecision("rebirth","启动第 "+(g.epoch+2)+" 宇宙？",rebirthQuestion,"确认转生");
}
async function rebirth(){
  if(rebirthPending||(!canEarlyRebirth()&&!finished())||g.epoch>=6||g.training)return;
  const old=g;
  rebirthPending=true;
  rebirthError="";
  try{
    const confirmed=await askRebirth();
    if(!confirmed||g!==old)return;
    const fresh=rebirthState();
    if(!fresh)return;
    await commitProgress(fresh,"Rebirth");
  }catch{
    rebirthError="\u8f6c\u751f\u672a\u5b8c\u6210\uff0c\u5df2\u4fdd\u7559\u672c\u8f6e\u8fdb\u5ea6\u3002\u8bf7\u68c0\u67e5\u672c\u673a\u5b58\u50a8\u7a7a\u95f4\u540e\u91cd\u8bd5\u3002";
    renderResearch();
    if(host)await askDecision("storage","存档写入失败",rebirthError);
    return;
  }finally{
    rebirthPending=false;
  }
  $("models").close();
  restartGame(true);
  window.scrollTo(0,0);
  $("models").showModal();
  $("models").scrollTop=0;
  renderResearch();
}
// Direct the player to a reachable next step without spending or resetting anything.
function studyHint(cost){
  const missing=cost-g.free,need="\u8fd8\u5dee "+fmt(missing)+" \u7814\u53d1 Token\u3002";
  if(!g.agent)return [need+"\u5148\u89e3\u9501\u57fa\u7840 Agent\uff0c\u518d\u5efa\u4ea7\u7ebf\u3002","\u53bb\u5de5\u4f5c\u53f0",showDesk];
  const cap=capacity(),rate=production(),demand=crewStats().people;
  const bought=g.tokens?"\u53e6\u6709 "+fmt(g.tokens)+" \u8865\u8d27 Token\uff0c\u53ea\u4f9b Agent \u4f7f\u7528\u3002":"";
  const enoughPacks=rate>0&&g.tokens>=demand*Math.ceil(missing/rate);
  if(cap>=cost&&(enoughPacks||cap-demand>=cost&&rate>demand)){
    return [need+bought+"\u4ea7\u7ebf\u6b63\u5728\u79ef\u6512\u3002","\u67e5\u770b\u4ea7\u7ebf",()=>openTab("fuel")];
  }
  const why=cap<cost?"\u5f53\u524d\u4ed3\u5bb9 "+fmt(cap)+"\uff0c\u8bad\u7ec3\u9700 "+fmt(cost)+"\u3002":
    cap-demand<cost?"\u6ee1\u4ed3\u6263\u9664\u56e2\u961f\u4e00\u79d2\u7528\u91cf\u540e\u53ea\u5269 "+fmt(Math.max(0,cap-demand))+"\u3002":
    "\u6bcf\u79d2\u4ea7 "+fmt(perSecond(rate))+"\uff0c\u56e2\u961f\u8981\u7528 "+fmt(perSecond(demand))+"\u3002";
  const line=sources.find(s=>!s.event&&availableSource(s)&&g[s.id]<4&&!sourceGate(s)&&sourceRate(s)>0);
  if(line)return [need+why+"\u5148\u6269\u5efa"+line.name+"\u3002","\u53bb\u6269\u5efa",()=>openTab("fuel",line.id)];
  const gate=g.factory<4&&sourceGate(sources[0]);
  if(gate)return [need+why+"\u5148\u5347\u5230"+gate+"\uff0c\u518d\u6269\u5efa\u684c\u9762\u77ff\u673a\u3002","\u53bb\u5347\u7ea7",()=>openTab("agents","firstRank")];
  if(g.cli&&!g.solo&&slots()>1)return [need+why+"\u53ef\u6682\u65f6\u53ea\u5f00\u4e3b\u529b\uff0c\u8ba9\u4ea7\u7ebf\u7559\u4f59\u91cf\u3002","\u53bb\u8c03\u5ea6",()=>openTab("abilities")];
  return [need+why+"\u53ef\u6269\u5efa\u4ea7\u7ebf\u6216\u7528\u8865\u8d27 Token \u9876\u73ed\u3002","\u53bb\u8865\u7ed9",()=>openTab("fuel")];
}
function researchPrompt(count,cost,total,readyModel,stalled){
  if(rebirthError)return [rebirthError];
  if(canEarlyRebirth())return ["会清空本轮资金、Token、团队、项目和代码。跳过可照常通关，之后再转生。"];
  if(!g.epoch)return ["\u6bcf\u8f6e\u6700\u591a\u65b0\u589e 3 \u4efd\u6837\u672c\u3002\u7b2c\u4e00\u6b21\u8f6c\u751f\u540e\u4efb\u9009\u4e00\u4e2a\u65b9\u5411\u514d\u8d39\u8bad\u7ec3\u3002"];
  if(g.training){
    const name=branches[g.training-1][1];
    if(readyModel)return [name+" \u00b7 \u8bad\u7ec3\u5b8c\u6210\uff0c\u70b9\u300c\u90e8\u7f72\u300d\u751f\u6548\u3002"];
    const remaining=total-g.studied;
    if(workRate()===10&&!stalled)return [name+" · 小镇 10 倍速，约 "+elapsedSeconds(remaining)+" 秒后可部署。离线半速。"];
    if(stalled)return !g.agent?
      [name+"\u5df2\u6392\u961f\u3002\u5148\u89e3\u9501\u57fa\u7840 Agent\uff0c\u518d\u8865\u5145 Token\u3002","\u53bb\u5de5\u4f5c\u53f0",showDesk]:
      [name+"\u7f3a\u5c11 Token\uff0c\u8865\u8d27\u540e\u518d\u5de5\u4f5c "+remaining+" \u79d2\u3002","\u53bb\u8865\u7ed9",()=>openTab("fuel")];
    return [name+" \u00b7 \u8fd8\u9700 "+remaining+" \u5de5\u4f5c\u79d2\u3002Agent \u5f00\u5de5\u65f6\u8ba1\u65f6\uff0c\u79bb\u7ebf\u534a\u901f\u3002"];
  }
  if(modelLevel(g)===18)return ["\u5168\u90e8\u8bad\u7ec3\u5b8c\u6210\uff01\u4f60\u7684\u5de5\u4f5c\u4ea4\u7ed9\u4e86 AI\uff0c\u5b83\u628a\u4f11\u5047\u7533\u8bf7\u4ea4\u7ed9\u4e86\u4f60\u3002"];
  if(!count){
    const next=g.tier<4?"\u89e3\u9501 Qwin Code\uff08\u5343\u95fb\uff09":!g.world?"\u53d1\u5e03\u5c0f\u9547\uff0c\u8fdb\u5165\u661f\u9645\u9636\u6bb5":"\u5f81\u670d\u5b87\u5b99\u540e\u8f6c\u751f";
    const note="\u6bcf\u8f6e\u65b0\u589e 3 \u4efd\u6837\u672c\u3002"+next+"\u53ef\u518d\u5f97 1 \u4efd\u3002";
    if(finished())return [note];
    return g.agent?[note,"\u67e5\u770b\u9879\u76ee",()=>showProject()]:[note,"\u53bb\u5de5\u4f5c\u53f0",showDesk];
  }
  if(g.free<cost)return studyHint(cost);
  if(workRate()===10)return ["小镇 10 倍速 · 用 1 份样本"+(cost?"和 "+fmt(cost)+" 研发 Token":"，免 Token")+"，约 "+elapsedSeconds(total)+" 秒完成训练。"];
  return ["\u8bad\u7ec3\u7528 1 \u4efd\u6837\u672c"+(cost?"\u548c "+fmt(cost)+" \u7814\u53d1 Token":"\uff0c\u514d Token")+"\uff0c\u9700 "+total+" \u5de5\u4f5c\u79d2\u3002"+(!g.agent?"\u53ef\u5148\u9009\u65b9\u5411\uff0cAgent \u5f00\u5de5\u540e\u8ba1\u65f6\u3002":"")];
}
function bindResearch(){
  if(typeof window==="undefined")return;
  $("modelLink").onclick=$("nextUniverse").onclick=()=>{
    $("models").showModal();
    $("models").scrollTop=0;
    renderResearch();
  };
  $("leaveLab").onclick=()=>$("models").close();
  const help=document.createElement("button");
  help.id="studyHelp";
  help.hidden=true;
  $("studyStatus").append(help);
  help.onclick=()=>{
    const go=help._go;
    if(!go)return;
    $("models").close();
    go();
  };
  $("rebirth").onclick=rebirth;
  for(const [i,[key,title,desc]] of branches.entries()){
    const row=document.createElement("article");
    row.innerHTML='<div><h3></h3><p></p></div><button></button>';
    row.querySelector("p").textContent=desc;
    row.id="branch-"+key;
    const button=row.lastElementChild;
    button.onclick=event=>{
      tick();
      const deploying=g.training===i+1;
      if(trainModel(i+1)){
        // Deployment turns this same control into a purchase. Ignore a trailing pointer tap.
        if(deploying&&event.detail){
          button.dataset.deployed="true";
          setTimeout(()=>{
            delete button.dataset.deployed;
            if($("models").open)renderResearch();
          },350);
        }
        rebirthError="";
        draw();
      }
    };
    $("branches").append(row);
  }
}
function renderResearch(){
  if(typeof window==="undefined")return;
  const won=finished(),offer=canEarlyRebirth(),trial=earlyRun(),fast=workRate()===10;
  const link=$("modelLink"),entry=$("nextUniverse");
  setFlag(link,"hidden",!won&&!g.epoch&&!offer);
  setFlag(entry,"hidden",!won&&!offer);
  setFlag($("earlyNote"),"hidden",!offer);
  if(!won&&!g.epoch&&!offer)return;
  entry.classList.toggle("firstTurn",offer);
  setText(entry,offer?"查看首次转生 · 小镇 10 倍速 ›":"进入自研实验室");
  const count=samples(g),total=studyTime(g),cost=studyCost(g);
  const readyModel=g.training&&g.studied===total;
  const action=(won||offer)&&g.epoch<6&&!g.training;
  const stalled=g.training&&!readyModel&&(!g.agent||!g.tokens&&!g.free&&!production());
  const label=offer?"首转可选":readyModel?"部署新模型":stalled?"等开工":g.training?"训练 "+Math.floor(100*g.studied/total)+"%":
    action?"重启宇宙":count?"样本 ×"+count:modelLevel(g)===18?"研发完成":"收集样本";
  const phase=fast?"小镇 ×10":"第 "+(g.epoch+1)+" 宇宙";
  setText(link,"🧬 自研实验室 · "+phase+"  ›  "+label);
  link.classList.toggle("available",!!(readyModel||action||(!g.training&&count&&g.free>=cost)));
  if(!$("models").open)return;
  setText($("edition"),offer?"Klaude 已就位 · 首次转生可选":"小屋模型 v"+g.epoch+"."+modelLevel(g)+"　·　转生 "+g.epoch+"/6");
  setText($("samples"),offer?"转生后从入门工作台起步，获得 1 份样本。重跑小镇时自动工作、产线和训练均为 10 倍速。":
    g.epoch?"可用样本 "+(count-Number(!!g.training))+"　·　研发 Token "+fmt(g.free)+"　·　已部署 "+modelLevel(g)+"/18":
    "征服宇宙后先转生，即可获得第一份训练样本。");
  setFlag($("trainingBar"),"hidden",offer);
  setFlag($("trainingBar"),"max",g.training?total:18);
  setFlag($("trainingBar"),"value",g.training?g.studied:modelLevel(g));
  const [note,destination,go]=researchPrompt(count,cost,total,readyModel,stalled);
  setText($("trainingNote"),note);
  const help=$("studyHelp");
  setFlag(help,"hidden",!go);
  help._go=go;
  if(go)setText(help,destination);
  for(const [i,[key,title]] of branches.entries()){
    const row=$("branch-"+key),btn=row.lastElementChild,active=g.training===i+1;
    setText(row.querySelector("h3"),title+" \u00b7 Lv."+g[key]+"/6");
    if(key==="inference")setText(row.querySelector("p"),offer||trial?"首次征服宇宙前每级基础 DPS +1%，通关后每级 +15%。":branches[i][2]);
    if(btn.dataset.deployed&&!g.training){
      setFlag(btn,"disabled",true);
      setText(btn,"已部署");
      continue;
    }
    setFlag(btn,"disabled",!!(g.training?!active||!readyModel:!count||g[key]>=6||g.free<cost));
    setText(btn,g[key]>=6?"\u6ee1\u7ea7":active?readyModel?"\u90e8\u7f72":stalled?"\u5f85\u5f00\u5de5":"\u8bad\u7ec3\u4e2d":g.training?"\u5fd9\u788c\u4e2d":!g.epoch?"\u8f6c\u751f\u540e":!count?"\u7f3a\u6837\u672c":g.free<cost?"\u7f3a Token":"\u8bad\u7ec3");
  }
  setText($("modelLog"),g.lastModel?branches[g.lastModel-1][3]:projects[0][1]+"\uff1a\u5982\u679c\u6211\u63a5\u66ff\u4e86\u4f60\uff0c\u8c01\u6765\u70b9\u300c\u7ee7\u7eed\u300d\uff1f");
  const current="累计基础 DPS +"+modelDpsPercent()+"%（逐项取整）。";
  setText($("legacy"),offer?trialText:current+(trial?(fast?"发布小镇后自动工作恢复常速。":"")+trialText:
    g.epoch>=6?"已到最终宇宙。":"每次常规转生永久增加 20% 基础 DPS。"+rebirthQuestion));
  const button=$("rebirth");
  // The first victory has no other available action. Keep it above the fold.
  const slot=$("models").querySelector(g.epoch?".labEnd":".labIntro");
  if(button.parentElement!==slot)slot.append(button);
  setFlag(button,"hidden",g.epoch>=6);
  setFlag(button,"disabled",!action);
  setText(button,offer?"首次转生 · 启动第 2 宇宙":!won?"\u5f81\u670d\u5b87\u5b99\u540e\u53ef\u8f6c\u751f":g.training?"\u8bf7\u5148\u5b8c\u6210\u8bad\u7ec3\u5e76\u90e8\u7f72":"\u8f6c\u751f \u00b7 \u542f\u52a8\u7b2c "+(g.epoch+2)+" \u5b87\u5b99");
}
