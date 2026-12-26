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
const specialties=[
  ["orders","\u81ea\u52a8\u63a5\u5355","\u57fa\u7840 Agent \u6536\u5165 \u00d74\u3002\u6bcf\u4ea4\u4ed8\u4e00\u6b21\u591a\u4e00\u4f4d\u8001\u5ba2\u6237\uff0c\u6700\u591a 6 \u4f4d\u3002\u6bcf\u4f4d\u8d5e\u52a9\u6ee1\u989d\u4e91\u7b97\u529b 1 \u79d2\u3002"],
  ["extract","\u7ed3\u6784\u5316\u63d0\u53d6","AI \u8865\u5168\u591a\u5f97 15 Token\uff0c\u6362\u9879\u76ee\u8865\u534a\u4ed3\u3002\u661f\u9645\u4ea7\u7ebf\u6bcf\u6ea2\u51fa 1.2 \u4e07 Token\uff0c\u4e0b\u4e00\u5173\u591a\u5b8c\u6210 1%\uff0c\u6700\u591a 5%\u3002"],
  ["trace","\u65e5\u5fd7\u6eaf\u6e90","\u4ea4\u4ed8\u8ffd\u56de 120 \u79d2\u6536\u5165\u3002\u661f\u9645\u8fdb\u5ea6\u5230 20%\u300140%\u300160%\u300180% \u65f6\u91cd\u653e\u5931\u8d25\u4efb\u52a1\uff0c\u5404\u8ffd\u56de 1%\u3002"],
  ["tests","\u56de\u5f52\u6d4b\u8bd5","\u5de5\u5177\u4ece 4 \u7ea7\u8d77\u5347\u7ea7\u6253\u516d\u6298\u3002\u661f\u9645\u8fdb\u5ea6\u8fc7\u534a\u65f6\uff0c\u6bcf\u6b3e\u6ee1\u7ea7\u5728\u5c97\u5de5\u5177\u514d\u53bb 1% \u8fd4\u5de5\uff0c\u6700\u591a 5%\u3002"],
  ["inventory","MCP \u5e93\u5b58\u8054\u67e5","\u4ea7\u91cf +50%\uff0c\u6bcf\u79d2\u6700\u591a\u591a\u4ea7 100 Token\u3002\u8dc3\u8fc1\u4ece 0.5% \u63d0\u81f3 1%\u3002\u7814\u53d1\u6ee1\u7ea7\u540e\u6258\u7ba1\u81ea\u52a8\u8dc3\u8fc1\uff0c\u4fdd\u7559\u4e00\u5206\u949f\u7528\u91cf\u3002"],
  ["reason","\u957f\u94fe\u63a8\u7406","\u6bcf\u53d1 10 \u6b21\u201c\u7ee7\u7eed\u201d\u63a8\u8fdb 1.6%\u3002\u661f\u9645\u6258\u7ba1\u6bcf\u5de5\u4f5c 180 \u79d2\u81ea\u52a8\u63a8\u7406\u4e00\u6b21\uff0c\u63a8\u8fdb 1%\u3002\u6bcf\u5173\u5171\u7528 5 \u6b21\u3002"],
  ["split","\u4efb\u52a1\u5206\u89e3","\u53ef\u5b58\u4e24\u6b21\u7f16\u8bd1\u3002\u6258\u7ba1\u6bcf 50 \u79d2\u81ea\u52a8\u8fde\u7f16\u4e24\u6b21\uff0c\u6bcf\u6b21\u63a8\u8fdb 3 \u79d2\u3002\u7ed3\u5bf9\u624b\u52a8\u7f16\u8bd1\u4ece 3 \u79d2\u63d0\u5347\u5230 5 \u79d2\u3002"],
  ["index","RAG \u7d22\u5f15","\u5fae\u8c03\u6210\u672c\u51cf\u534a\u3002\u6362\u9879\u76ee\u65f6\u590d\u7528\u4e0a\u4e2a\u9879\u76ee\u56db\u5206\u4e4b\u4e00\u7684\u5de5\u4f5c\u91cf\uff0c\u6700\u591a\u62b5\u65b0\u9879\u76ee\u7684 6%\u3002"],
  ["route","\u6a21\u578b\u8def\u7531","\u6258\u7ba1\u6536\u5165\u52a0\u6210\u4ece 25% \u5347\u5230 45%\u3002\u6bcf\u6b3e\u5728\u5c97\u7684\u4f4e\u9636\u5de5\u5177\u8fbe\u5230 10 \u7ea7\uff0c\u5c31\u80fd\u5206\u62c5\u6ee1\u989d\u4e91\u4efb\u52a1 1 \u79d2\uff0c\u6700\u591a 6 \u79d2\u3002"],
  ["review","\u4ee3\u7801\u5ba1\u67e5","\u8fdb\u5ea6\u8fbe\u5230 94% \u65f6\u81ea\u52a8\u5b8c\u6210\u9a8c\u6536\uff0c\u53d1\u5e03\u8fd8\u5f97\u4f60\u6765\u70b9\u3002"]
];
const specialtyRank=i=>4+Math.floor(i/2);
const perks=[...collaboration,...specialties.map(([key,name,text],i)=>({
  key,tier:i,name,text,cost:BigInt(1080+450*i)*BigInt(power(i)),tool:i
}))];
const specialized=i=>participating(i)&&g[specialties[i][0]];
const reviewGoal=goal=>Math.ceil(goal/100*94);
const reuse=(oldGoal,newGoal)=>Math.min(Math.floor(oldGoal/4),Math.floor(newGoal/100*(senior(7)?7:6)));
function previewEffect(i){
  if(!participating(i))return "\u5f85\u673a \u00b7 \u63a5\u5165\u540e\u751f\u6548";
  const live=crewStats(g.free+g.tokens+production());
  switch(i){
    case 0:return "\u6bcf\u79d2\u591a\u63a5 "+fmt(output(0)*BigInt(countAt(0))*3n)+" \u5143\u8ba2\u5355\uff08\u6ee1\u4f9b\uff09";
    case 1:return "\u8fde\u70b9 30 \u6b21\u53ef\u989d\u5916\u83b7\u5f97 150 Token\uff0c\u53d7\u5e93\u5b58\u4e0a\u9650\u9650\u5236";
    case 2:return "\u73b0\u5728\u4ea4\u4ed8\u53ef\u8ffd\u56de "+fmt(live.pay*120n)+" \u5143";
    case 3:return countAt(g.tier)>=40?"\u4e3b\u529b\u5df2\u6ee1\u7ea7\uff0c\u6298\u6263\u9002\u7528\u4e8e\u5176\u4ed6\u5de5\u5177":countAt(g.tier)<4?"\u4ece 4 \u7ea7\u5347\u5230 5 \u7ea7\u5f00\u59cb\u6253\u6298":"\u4e3b\u529b\u4e0b\u6b21\u5347\u7ea7\u7701 "+fmt(upgradeCost(g.tier)*40n/100n)+" \u5143";
    case 4:return "\u7a33\u5b9a\u4ea7\u91cf +"+inventoryBoost(rawProduction())+" Token/\u79d2";
    case 5:return "手动最多推进 8% · 托管最多推进 5%";
    case 6:return "两次编译可推进 "+fmt(live.work*(2*compileSeconds()+4))+" 格";
    case 7:return g.tech<10?"\u4e0b\u6b21\u5fae\u8c03\u8282\u7701 "+fmt(trainingPrice()/2)+" Token":"\u4e0b\u4e2a\u9879\u76ee\u81ea\u52a8\u8bfb\u53d6\u65e7\u6210\u679c";
    case 8:return "可分派给基础 Agent 到 Kiwi Code CLI 的工具";
    case 9:return "\u5f53\u524d\u9879\u76ee\u6700\u591a\u514d\u5ba1 "+fmt(target(g.tier)-reviewGoal(target(g.tier)))+" \u683c";
  }
}
const compileLimit=()=>specialized(6)?50:25;
const routePercent=()=>specialized(8)?45:25;
const compileSeconds=()=>(g.idle?(specialized(6)?3:1):(specialized(6)?5:3))+g.recycle/4+g.incremental/2+(senior(6)?0.5:0)+(g.factory===4?0.25:0);
const mentorNotes=[
  "满额云任务再加 1 秒","缓存命中时再推进 1%","每次日志重放多推进 0.25%",
  "满员测试上限升至 5.5%","每次跃迁再推进 0.3%","每次推理再推进 0.2%",
  "每次编译多推进 0.5 秒","成果复用上限升到 7%","满额路由再分担 1 秒"
];
const senior=i=>countAt(i)>=30&&specialized(i);
const thoughtPermille=manual=>(manual?16:10)+(senior(5)?2:0);
function reasoningStep(steps=1){
  if(!specialized(5)||ready()||g.reasonSteps>=50)return;
  const prev=Math.floor(g.reasonSteps/10);
  g.reasonSteps=Math.min(50,g.reasonSteps+steps);
  if(Math.floor(g.reasonSteps/10)>prev){
    advance(Math.floor(target(g.tier)/1000*thoughtPermille(steps===1)));
    if(steps===1)notify("\u63a8\u7406\u5b8c\u6210 \u00b7 \u9879\u76ee +"+fmt(thoughtPermille(true)/10)+"% \u00b7 \u5269 "+(5-Math.floor(g.reasonSteps/10))+" \u6b21");
  }
}
function specialtyNote(i){
  if(!participating(i))return "\u5f85\u673a \u00b7 \u63a5\u5165\u534f\u4f5c\u540e\u751f\u6548";
  if(i===0)return "老客户 "+g.clients+"/6 · 每级每秒 "+fmt(output(0))+" 元";
  if(i===1)return "已压缩 "+fmt(g.contextTokens)+" Token · 下关 +"+Math.floor(g.contextTokens/12000)+"%";
  if(i===2)return "\u9884\u8ba1\u8865\u53d1 "+fmt(120n*crewStats(g.free+g.tokens+production()).pay)+" \u5143";
  if(i===3)return "升级六折 · 当前测试覆盖可免 "+testedPercent()+"% 返工";
  if(i===4)return !g.world?"星际项目开放跃迁 · 当前自动增产":g.tech<10?"微调满级后可跃迁":(g.idle?"自动跃迁":"手动跃迁")+" · "+g.warps+"/5";
  if(i===5)return "点「发送继续」 · "+Math.floor(g.reasonSteps/10)+"/5 次"+(g.reasonSteps<50?" · 再点 "+(10-g.reasonSteps%10)+" 下":"");
  if(i===6)return (g.idle?"满 50 秒自动连编":"每 25 秒可手动编译")+" · 已编译 "+g.compiles+" 次";
  if(i===7)return g.tech===10?"\u4e0b\u5173\u53ef\u590d\u7528\u6210\u679c":"\u4e0b\u6b21\u5fae\u8c03\u6d88\u8017 "+fmt(trainingPrice())+" Token";
  if(i===8)return "满额云任务多分担 "+delegatedSeconds()+" 秒";
  if(i===9)return "\u5ba1\u67e5\u8fdb\u5ea6\u95e8\u69db 94%";
  return "\u5df2\u751f\u6548";
}
function slots(){
  return g.solo?1:g.gateway?10:g.workers?4:g.cli?2:1;
}
const participating=i=>g.agent&&i<=g.tier&&i>g.tier-slots();
function prerequisite(p){
  if(!g.agent||g.tier<p.tier)return "\u5148\u89e3\u9501 "+toolNames[p.tier];
  if(p.tool!==undefined)return countAt(p.tool)<specialtyRank(p.tool)?"\u9700\u8981 Lv."+specialtyRank(p.tool):"";
  const prev=collaboration[collaboration.indexOf(p)-1];
  return prev&&!g[prev.key]?"\u5148\u4e70"+prev.name:"";
}
const affordable=p=>!g[p.key]&&!prerequisite(p)&&g.cash>=p.cost;
function buyAbility(p){
  if(!affordable(p))return false;
  g.cash-=p.cost;
  g[p.key]=true;
  if(p.slots)g.solo=false;
  if(p.key==="review")advance(0);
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
      card.innerHTML="<div><h3></h3><p></p><small></small></div><button></button>";
      const button=card.querySelector("button");
      button.id="buy-"+p.key;
      button.onclick=()=>{
        if(g[p.key]){
          if(p.slots||!participating(p.tool))return;
          if(p.tool===4&&g.world&&g.tech<10)return openTab("fuel","train");
          if(p.tool===5)return $("quickCode").click();
          return showProject(true);
        }
        tick();
        if(!buyAbility(p))return;
        notify(p.slots?p.name+" \u5df2\u63a5\u901a":toolNames[p.tool]+" \u00b7 "+p.name+" \u5df2\u89e3\u9501");
        draw();
      };
      list.append(card);
    }
  }
  const next=collaboration.find(p=>!g[p.key]);
  [...list.children].forEach((card,k)=>{
    const p=perks[k],i=p.tool,owned=g[p.key],btn=card.querySelector("button");
    setFlag(card,"hidden",p.slots?!owned&&p!==next:i>g.tier);
    if(card.hidden)return;
    const reason=prerequisite(p);
    card.style.order=p.slots?k:20-i;
    setText(card.querySelector("h3"),p.slots?p.name:toolNames[i]+" \u00b7 "+p.name);
    const mentor=mentorNotes[i];
    setText(card.querySelector("p"),p.text+(mentor?" "+(senior(i)?"导师生效":"专精 + Lv.30")+" · "+mentor+"。":""));
    const note=card.querySelector("small");
    if(owned)setText(note,p.slots?"\u6c38\u4e45\u89e3\u9501":specialtyNote(i));
    else if(p.slots){
      const now=crewStats(),after=crewStats(Infinity,-1,0,p.slots);
      setText(note,reason||"\u6ee1\u4f9b +"+fmt(after.work-now.work)+" DPS \u00b7 \u6bcf\u79d2\u591a\u7528 "+(after.people-now.people)+" Token");
    }else{
      setText(note,reason||previewEffect(i));
    }
    let action="";
    if(owned&&!p.slots&&participating(i)&&!ready()){
      if(i===4&&g.world&&g.warps<5)action=g.tech<10?"去微调":"去跃迁";
      if(i===5&&g.reasonSteps<50)action="发继续";
      if(i===6)action="去编译";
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
