"use strict";
// Base net income per second. A pack costs 10 and powers ten work ticks.
const net = [8,14,24,40,68,116,196,332,564,960];
const projects = [
  ["\ud83e\udd16","\u5c0f\u52a9\u624b","\u642d\u597d\u5de5\u574a","\u8ba9\u52a9\u624b\u7ee7\u7eed\u5de5\u4f5c\uff0c\u6512\u94b1\u63a5\u5165\u7b2c\u4e00\u4e2a\u6a21\u578b\u3002"],
  ["\ud83c\udf31","\u9017\u5305","\u4fee\u597d\u5c0f\u9547\u7559\u8a00\u677f","\u6709\u4e9b\u7559\u8a00\u53d1\u4e86\u4e24\u904d\u3002\u7ed9\u6bcf\u6761\u6d88\u606f\u52a0\u4e0a\u7f16\u53f7\u3002"],
  ["\ud83e\udd8a","Grox","\u627e\u56de\u6d88\u5931\u7684\u8ba2\u5355","\u9762\u5305\u5e97\u6bcf\u5929\u96f6\u70b9\u4e22\u5355\u3002\u7ffb\u65e5\u5fd7\uff0c\u91cd\u653e\u51fa\u9519\u7684\u90a3\u4e00\u5206\u949f\u3002"],
  ["\ud83d\udd78\ufe0f","\u667a\u666e","\u7ed9\u65e7\u4ee3\u7801\u8865\u6d4b\u8bd5","\u4ece\u4e0b\u5355\u5230\u9001\u8fbe\uff0c\u7ed9\u6bcf\u4e00\u6b65\u5199\u4e00\u6761\u81ea\u52a8\u6d4b\u8bd5\u3002"],
  ["\ud83d\udc26","\u5343\u95fb","\u8ba9\u4e24\u5bb6\u5e97\u5171\u7528\u5e93\u5b58","\u628a\u4e24\u5957\u5546\u54c1\u7f16\u53f7\u5bf9\u9f50\uff0c\u5408\u5e76\u91cd\u590d\u8d27\u54c1\u3002"],
  ["\ud83d\udc0b","DeepPeek","\u642c\u8fc1\u5341\u5e74\u8d26\u672c","\u9010\u6279\u5bfc\u5165\u65e7\u8d26\uff0c\u6838\u5bf9\u6bcf\u4e2a\u6708\u7684\u6536\u652f\u3002"],
  ["\ud83d\udc22","MiniMix","\u62c6\u5206\u62e5\u5835\u7684\u4efb\u52a1","\u628a\u56fe\u7247\u5904\u7406\u4ea4\u7ed9\u540e\u53f0\u961f\u5217\uff0c\u6536\u94f6\u53f0\u5c31\u4e0d\u7528\u7b49\u4e86\u3002"],
  ["\ud83d\udc07","Kiwi","\u68c0\u7d22\u5168\u57ce\u6863\u6848","\u7ed9\u65e7\u62a5\u7eb8\u5efa\u7d22\u5f15\uff0c\u641c\u4e00\u53e5\u8bdd\u5c31\u80fd\u627e\u5230\u539f\u7248\u3002"],
  ["\ud83e\udd81","GPD","\u5b88\u4f4f\u8de8\u5e74\u5012\u6570","\u6a21\u62df\u5168\u57ce\u540c\u65f6\u4e0a\u7ebf\uff0c\u8ba9\u5907\u7528\u670d\u52a1\u5668\u5206\u62c5\u8bf7\u6c42\u3002"],
  ["\ud83e\udd8c","Klaude","\u53d1\u5e03\u5c0f\u9547\u4e91\u7aef\u7248","\u4e32\u8d77\u4e5d\u4e2a\u8857\u533a\u7684\u670d\u52a1\uff0c\u8dd1\u5b8c\u6700\u540e\u4e00\u8f6e\u4e0a\u7ebf\u68c0\u67e5\u3002"]
];
const target = i => i ? 20 + 10*i : 0;
const fee = i => net[i] * (i ? target(i)+10 : 20);
const gross = () => 1 + net[g.tier] + (g.idle ? Math.floor(net[g.tier]/4) : 0);
const clickPay = () => g.level+1 + (g.tier ? Math.floor(net[g.tier]/6) : 0);
const ready = () => g.done >= target(g.tier);
let labOpen = true;
function advance(amount){
  if(g.tier)g.done=Math.min(target(g.tier),g.done+amount);
}
function updateLab(){
  const i=g.tier, end=i===9, active=g.auto&&labOpen;
  $("views").hidden=!g.auto;
  $("lab").hidden=!active;
  document.querySelector("aside").classList.toggle("inLab",active);
  $("shopTab").classList.toggle("selected",!active);
  $("labTab").classList.toggle("selected",active);
  $("helper").style.filter="hue-rotate("+i*32+"deg)";
  $("scene").style.setProperty("--sun",i*3+"deg");
  $("scene").classList.toggle("launched",g.launched);
  $("lights").hidden=!g.launched;
  if(!g.auto)return;
  const [icon,name,title,brief]=projects[i];
  if(i)$("bubble").textContent=g.tokens?icon+" "+name:"\u997f\u5566\uff01";
  $("chapter").textContent=i+" / 9";
  $("collection").innerHTML=projects.slice(1).map(([symbol,animal],j)=>
    '<span class="'+(j<i?"owned":j===i?"soon":"")+'" title="'+animal+'">'+(j<=i?symbol:j+1)+'</span>').join("");
  $("pet").textContent=icon;
  $("model").textContent=name;
  $("stats").textContent="\u6bcf\u79d2\u51c0\u8d5a "+(gross()-1)+" \u5143 \u00b7 \u6bcf\u70b9 "+clickPay()+" \u5143";
  $("project").textContent=g.launched?"\u2605 \u5c0f\u9547\u4e91\u7aef\u7248\u5df2\u4e0a\u7ebf":title;
  $("brief").textContent=g.launched?"\u4e5d\u4f4d\u4f19\u4f34\u5168\u90e8\u5230\u9f50\u3002\u5c0f\u9547\u4eae\u706f\u5566\uff01":brief;
  $("bar").max=i?target(i):fee(0);
  $("bar").value=i?g.done:g.cash;
  $("steps").textContent=i?"\u9879\u76ee\u8fdb\u5ea6 "+g.done+" / "+target(i)+(ready()?"\u3000\u2713 \u5df2\u5b8c\u6210":""):
    "\u5de5\u574a\u8d44\u91d1 "+Math.min(g.cash,fee(0))+" / "+fee(0)+" \u5143";
  $("modes").hidden=i<3;
  $("pair").classList.toggle("selected",!g.idle);
  $("idle").classList.toggle("selected",g.idle);
  $("explain").textContent=!i?"\u89e3\u9501\u540e\u81ea\u52a8\u6362\u4e0a\u65b0\u6a21\u578b\uff0c\u4fdd\u7559\u5e93\u5b58\u548c\u63d2\u4ef6\u3002":
    g.idle?"\u6258\u7ba1\u63d0\u9ad8\u7ea6 25% \u51c0\u6536\u5165\uff0c\u6bcf\u79d2\u63a8\u8fdb 1 \u683c\u3002":
    "\u5de5\u4f5c\u6bcf\u79d2 +1 \u683c\uff0cAI \u8865\u5168\u6bcf\u6b21 +"+(i>=3?2:1)+" \u683c\u3002";
  $("burst").hidden=i<6||ready();
  $("burst").disabled=g.charge<25;
  $("burst").textContent=g.charge<25?"\u5e76\u884c\u7f16\u8bd1 \u00b7 \u5145\u80fd "+g.charge+"/25 \u79d2":"\u5e76\u884c\u7f16\u8bd1 \u00b7 \u63a8\u8fdb 10 \u683c\uff0c\u9886\u53d6 10 \u79d2\u57fa\u7840\u51c0\u6536\u5165";
  $("offer").textContent=end?"\u5c0f\u9547\u53d1\u5e03\u4f1a":"\u4e0b\u4e2a\u6a21\u578b\u3000"+projects[i+1][0]+" "+projects[i+1][1];
  $("upgradeInfo").textContent=end?(g.launched?"\u53ef\u4ee5\u7ee7\u7eed\u7ecf\u8425\uff0c\u6216\u5728\u8bbe\u7f6e\u91cc\u91cd\u65b0\u5f00\u5c40\u3002":"\u5b8c\u6210\u6700\u7ec8\u68c0\u67e5\uff0c\u70b9\u4eae\u5c0f\u9547\u3002"):
    "\u57fa\u7840\u51c0\u6536\u5165 "+net[i]+" \u2192 "+net[i+1]+" \u5143/\u79d2"+(i===2?" \u00b7 \u5f00\u653e\u4e24\u79cd\u5de5\u4f5c\u6a21\u5f0f":i===5?" \u00b7 \u5f00\u653e\u5e76\u884c\u7f16\u8bd1":"");
  $("acquire").disabled=g.launched||!ready()||(!end&&g.cash<fee(i));
  $("acquire").textContent=end?(g.launched?"\u2713 \u53d1\u5e03\u6210\u529f":"\u53d1\u5e03\u5c0f\u9547\u4e91\u7aef\u7248"):
    "\u89e3\u9501 "+fee(i).toLocaleString("zh-CN")+" \u5143"+(!ready()?" \u00b7 \u5148\u5b8c\u6210\u9879\u76ee":"");
  if(!end&&g.cash<fee(i))$("acquire").innerHTML+="<small>\u8fd8\u5dee "+(fee(i)-g.cash).toLocaleString("zh-CN")+" \u5143</small>";
  if(g.enabled&&g.tokens){
    $("hintTitle").textContent=g.launched?"\u4e5d\u4e2a\u9879\u76ee\u5168\u90e8\u5b8c\u6210":"\u6a21\u578b\u5de5\u574a";
    $("hint").textContent=!active?"\u6253\u5f00\u6a21\u578b\u5de5\u574a\uff0c\u67e5\u770b\u9879\u76ee\u548c\u65b0\u6a21\u578b\u3002":
      g.launched?"\u52a9\u624b\u8fd8\u5728\u5de5\u4f5c\uff0c\u6bcf\u79d2\u51c0\u8d5a "+(gross()-1)+" \u5143\u3002":
      !ready()?(g.idle?"\u6258\u7ba1\u4e2d\u3002\u5207\u56de\u7ed3\u5bf9\u7f16\u7a0b\u53ef\u4ee5\u624b\u52a8\u52a0\u901f\u3002":"\u70b9\u7f16\u8f91\u5668\u5e2e\u5fd9\uff0c\u6216\u8ba9\u52a9\u624b\u81ea\u5df1\u5b8c\u6210\u9879\u76ee\u3002"):
      end?"\u6240\u6709\u68c0\u67e5\u901a\u8fc7\uff0c\u53ef\u4ee5\u53d1\u5e03\u4e86\uff01":
      g.cash<fee(i)?"\u8fd8\u5dee "+(fee(i)-g.cash)+" \u5143\u89e3\u9501"+projects[i+1][1]+"\u3002":"\u8d44\u91d1\u5df2\u5c31\u7eea\uff0c\u53ef\u4ee5\u89e3\u9501\u65b0\u6a21\u578b\u4e86\uff01";
  }
}
function bindLab(){
  $("labTab").onclick=()=>{labOpen=true;draw()};
  $("shopTab").onclick=()=>{labOpen=false;draw()};
  for(const id of ["pair","idle"])$(id).onclick=()=>{
    tick();
    if(g.tier>=3)g.idle=id==="idle";
    draw();
  };
  $("burst").onclick=()=>{
    tick();
    if(g.charge<25||ready()||g.tier<6)return;
    g.charge=0;
    advance(10);
    const reward=10*net[g.tier];
    changeCash(reward);
    refill();
    notify("\u5e76\u884c\u7f16\u8bd1\u5b8c\u6210 +"+reward+" \u5143");
    draw();
  };
  $("acquire").onclick=()=>{
    tick();
    if(!g.auto||!ready()||g.launched)return;
    if(g.tier===9){
      g.launched=true;
      notify("\u5c0f\u9547\u4e0a\u7ebf\u5566\uff01");
    }else{
      if(g.cash<fee(g.tier))return;
      changeCash(-fee(g.tier));
      g.tier++;
      g.done=g.charge=0;
      notify(projects[g.tier][1]+" \u52a0\u5165\u4e86\u5c0f\u5c4b\uff01");
    }
    draw();
  };
}
