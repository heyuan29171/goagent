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
const target = (i,world=g.world) => world?worldGoals[world-1]*48600000:
  i?power(i)*minRank(i)*(240+75*i):0;
const fee = i => net[i]*(200+100*i);
const gross = () => crewStats().pay;
const clickPay = () => (g.level+1 + (g.tier ? Math.floor(net[g.tier]/6) : 0))*scale();
const ready = () => g.done >= target(g.tier);

function testedPercent(){
  let tested=0;
  for(let i=0;i<=9;i++)if(participating(i)&&countAt(i)===40)tested++;
  return Math.min(tested,5);
}
function advance(amount){
  if(!g.tier||amount<0)return;
  const goal=target(g.tier);
  const before=g.done;
  g.done=Math.min(goal,g.done+amount);
  // Each checkpoint fires once even when a single batch crosses several.
  if(g.world){
    for(const pct of [20,40,50,60,80]){
      const checkpoint=goal/100*pct;
      if(before<checkpoint&&g.done>=checkpoint&&specialized(pct===50?3:2)){
        g.done=Math.min(goal,g.done+goal/100*(pct===50?testedPercent():1));
      }
    }
  }
  if(specialized(9)&&g.done>=reviewGoal(goal))g.done=goal;
}
function updateLab(){
  const i=g.tier,end=i===9;
  $("lab").hidden=!g.agent;
  $("showBuild").hidden=!g.launched;
  $("hintTitle").textContent="\u4e0b\u4e00\u6b65";
  $("hint").textContent=!g.clicks?"\u70b9\u51fb\u5c4f\u5e55\u5199\u4ee3\u7801\u3002\u6512\u5230 10 \u5143\uff0c\u5347\u7ea7\u7f16\u8f91\u5668\u63d2\u4ef6\u3002":
    !g.ai?"\u89e3\u9501 TRAY\uff0c\u5199\u4e09\u884c\u5c31\u591a\u8d5a\u4e00\u884c\u3002":"\u89e3\u9501\u57fa\u7840 Agent\uff0c\u8ba9\u5b83\u5e2e\u4f60\u8d5a\u94b1\u3002";
  $("helper").style.filter="hue-rotate("+i*32+"deg)";
  $("scene").style.setProperty("--sun",i*3+"deg");
  $("scene").classList.toggle("launched",g.launched);
  $("lights").hidden=!g.launched;
  if(!g.agent)return;
  const [title,brief]=g.world?worlds[g.world-1]:projects[i].slice(2);
  const full=crewStats(),live=crewStats(g.free+g.tokens+production());
  $("cloudPanel").hidden=!g.world||finished();
  if(g.world&&!finished()){
    const quote=cloudQuote(live);
    $("cloud").checked=g.cloud;
    $("cloudTimer").textContent=ready()?"已停租":!g.cloud?"已关闭":!live.work?"等 Token":(60-g.cycle%60)+" 秒后结算";
    $("cloudInfo").textContent="每工作 60 秒最多花 "+fmt(quote.price)+" 元，推进 "+quote.seconds+" 秒。预留 60 秒收入，钱少就按比例租。";
    const context=specialized(1)?" · 下关压缩包 +"+Math.floor(g.contextTokens/12000)+"%":"";
    $("cloudDetail").textContent=(g.cloud&&!ready()&&live.work?"按当前余额可租 "+fmt(quote.cost)+" 元，推进 "+fmt(quote.work)+" 格":"暂停时不扣费")+context;
  }
  const shortage=full.people-production();
  $("chapter").textContent=g.world?"\u661f\u9645 "+g.world+" / 12":"\u9879\u76ee "+i+" / 9";
  $("project").textContent=finished()?"\u2605 \u4f60\u5f81\u670d\u4e86\u5b87\u5b99\uff01":title;
  $("brief").textContent=finished()?"\u4ece\u4e00\u4e2a\u5c0f\u722c\u866b\uff0c\u5230\u6574\u4e2a\u5b87\u5b99\u90fd\u5728\u8fd0\u884c\u4f60\u7684\u4ee3\u7801\u3002":brief;
  $("bar").max=i?target(i):fee(0);
  $("bar").value=i?g.done:Math.min(Number(g.cash),fee(0));
  $("steps").textContent=i?(ready()?"\u4ea4\u4ed8 "+fmt(target(i))+" \u683c":"\u8fd8\u5dee "+fmt(target(i)-g.done)+" \u683c"):
    "\u5de5\u574a\u8d44\u91d1 "+fmt(Math.min(Number(g.cash),fee(0)))+" / "+fmt(fee(0))+" \u5143";
  $("tools").hidden=i<3;
  const finishAt=specialized(9)?reviewGoal(target(i)):target(i);
  const seconds=live.work?Math.ceil((finishAt-g.done)/live.work):0;
  const eta=seconds<60?seconds+" \u79d2":seconds<3600?Math.ceil(seconds/60)+" \u5206":fmt(seconds/3600)+" \u5c0f\u65f6";
  $("eta").textContent=i&&ready()?"\u2713 \u5df2\u5b8c\u6210":!live.work?"\u7b49\u5f85 Token":live.work<full.work?"\u7f3a\u4f9b \u00b7 \u5c11 "+fmt(full.work-live.work)+" DPS":!i?"":"\u6309\u57fa\u7840\u901f\u5ea6\u7ea6 "+eta;
  $("warp").hidden=!g.world||g.tech<10||ready();
  $("warp").disabled=g.free<60000||g.warps>=5;
  $("warp").textContent=g.warps>=5?"\u672c\u5173\u8dc3\u8fc1\u5df2\u7528\u5b8c":(specialized(4)&&g.idle?"\u81ea\u52a8\u8dc3\u8fc1\u5df2\u5f00 \u00b7 ":"")+"\u8dc3\u8fc1 +"+(specialized(4)?1:0.5)+"% \u00b7 6\u4e07 Token \u00b7 \u5269 "+(5-g.warps)+" \u6b21";
  $("pair").classList.toggle("selected",!g.idle);
  $("idle").classList.toggle("selected",g.idle);
  $("explain").textContent=g.idle?"\u6a21\u578b\u6258\u7ba1 \u00b7 \u81ea\u52a8\u6536\u5165 +"+routePercent()+"%":"\u6bcf\u6b21 AI \u8865\u5168\u63a8\u8fdb "+fmt(power(i)*2)+" \u683c\u3002";
  $("burst").hidden=i<6||ready();
  $("burst").disabled=g.charge<25||!live.work;
  $("burst").textContent=(specialized(6)&&g.idle)?"\u6258\u7ba1\u8fde\u7f16 \u00b7 "+g.charge+"/50 \u79d2":g.charge<25?"\u5e76\u884c\u7f16\u8bd1 \u00b7 \u5145\u80fd "+g.charge+"/25 \u79d2":
    "\u7f16\u8bd1 \u00d7"+Math.floor(g.charge/25)+" \u00b7 \u672c\u6b21\u63a8\u8fdb "+compileSeconds()+" \u79d2\uff0c\u9886\u53d6\u989d\u5916\u6536\u5165";
  $("offer").textContent=end?(finished()?"\u901a\u5173":g.world===worlds.length?"\u5b87\u5b99\u7ec8\u7ae0":"\u4e0b\u4e00\u7ad9 \u00b7 "+worlds[g.world][0]):
    "\u89e3\u9501 "+toolNames[i+1];
  $("upgradeInfo").textContent=end?(finished()?"\u770b\u770b\u4f60\u5199\u8fc7\u7684\u4ee3\u7801\u3002":"\u5b8c\u6210\u9879\u76ee\u540e\u524d\u5f80\u4e0b\u4e00\u7ad9\u3002"):
    "+"+fmt(dps(i+1,1))+" DPS \u00b7 +"+fmt(output(i+1))+" \u5143/\u79d2";
  if(!rankReady())$("upgradeInfo").textContent=toolNames[i]+" \u8fd8\u9700\u5347 "+(minRank(i)-countAt(i))+" \u7ea7";
  if(!end)$("upgradeInfo").textContent+=" \u00b7 "+projects[i+1][1]+" \u6a21\u578b \u00b7 "+agentSkills[i+1].split(" \u00b7 ")[0];
  $("acquire").disabled=finished()||!rankReady()||!ready()||(!end&&g.cash<fee(i));
  $("acquire").textContent=end?(finished()?"\u5df2\u5b8c\u6210":g.world===worlds.length?"\u5f81\u670d\u5b87\u5b99":g.world?"\u7ee7\u7eed":"\u53d1\u5e03\u5c0f\u9547"):
    (ready()?"\u89e3\u9501":"\u5148\u5b8c\u6210\u9879\u76ee")+" \u00b7 "+fmt(fee(i))+" \u5143";
  if(!rankReady())$("acquire").textContent="\u5148\u5347\u5230 Lv."+minRank(i);
  $("hintTitle").textContent=shortage>0?"\u4ea7\u7ebf\u4e0d\u8db3":"\u4e0b\u4e00\u6b65";
  $("hint").textContent=shortage>0?
    "\u6bcf\u79d2\u8fd8\u5dee "+shortage+" Token\u3002\u5347\u7ea7\u4ea7\u7ebf\uff0c\u6216\u5148\u624b\u52a8\u4e70\u4e00\u5305\u3002":
    !rankReady()?toolNames[i]+" \u8fd8\u5dee "+(minRank(i)-countAt(i))+" \u7ea7\u3002\u6512\u591f "+fmt(upgradeCost(i))+" \u5143\u5c31\u80fd\u518d\u5347\u4e00\u7ea7\u3002":
    finished()?"\u6240\u6709\u9879\u76ee\u5df2\u5b8c\u6210\u3002":ready()?(end?"\u8fdb\u5165\u4e0b\u4e00\u7ad9\u3002":g.cash<fee(i)?"\u518d\u8d5a "+fmt(BigInt(fee(i))-g.cash)+" \u5143\u89e3\u9501\u65b0 Agent\u3002":"\u53ef\u4ee5\u89e3\u9501\u65b0 Agent \u4e86\u3002"):
    "\u7ed9 Agent \u5347\u7ea7\uff0c\u63d0\u9ad8 DPS\u3002\u591a\u4f59\u7684 Token \u53ef\u4ee5\u7528\u4e8e\u7814\u53d1\u3002";
}
function compileBatch(live,count,time){
  if(!live.work||g.charge<count*25||ready())return 0n;
  g.charge-=count*25;
  g.compiles+=count;
  const seconds=count*compileSeconds();
  advance(seconds*live.work);
  const reward=BigInt(seconds)*live.pay;
  g.cash+=reward;
  if(time>performance.now()-5000)recent.push({time,amount:reward});
  earnTokens(800*g.recycle*count);
  return reward;
}
function bindLab(){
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
      if(g.world===worlds.length)g.victory=true;
      else{
        g.world++;
        g.warps=0;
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
      notify(delegating()&&g.tier===5?"DeepPeek Harness \u5df2\u63a5\u624b\u3002\u4f60\u53ea\u7ba1\u53d1\u201c\u7ee7\u7eed\u201d\u3002":toolNames[g.tier]+" \u5df2\u5c31\u7eea");
    }
    if(!finished()){
      g.contextUsed=extracting?Math.floor(g.contextTokens/12000):0;
      g.contextTokens=0;
      if(g.contextUsed)advance(target(g.tier)/100*g.contextUsed);
      if(indexed)advance(reuse(previous,target(g.tier)));
      if(extracting)earnTokens(Math.floor(capacity()/2));
    }
    draw();
  };
}
