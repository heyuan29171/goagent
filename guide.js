"use strict";
// Guide the next useful action without spending anything on the player's behalf.
let previousFocus;
function guide(){
  const early=!g.tier;
  $("guideBox").classList.toggle("early",early);
  if(previousFocus)previousFocus.classList.remove("suggested");
  if(!early)return;
  function step(number,label,detail,id,cost=0,tab="shop"){
    const missing=Math.max(0,cost-Number(g.cash));
    let taps=0;
    while((taps+(g.ai?Math.floor((g.progress+taps)/3):0))*clickPay()<missing)taps++;
    $("hintTitle").textContent=number+" / 8  \u00b7  "+label;
    $("hint").textContent=detail+(missing?" \u518d\u70b9 "+taps+" \u6b21\u5c31\u591f\u4e86\u3002":"");
    const mobile=matchMedia("(max-width:850px)").matches;
    const target=g.agent&&tab!==currentTab?(mobile?shortcuts[tab]:tab+"Tab"):id;
    previousFocus=$(missing?"code":target);
    previousFocus?.classList.add("suggested");
    $("quickCode").classList.toggle("suggested",!!missing);
  }
  if(!g.clicks)return step(1,"\u5199\u7b2c\u4e00\u884c\u4ee3\u7801","\u70b9\u7535\u8111\u5c4f\u5e55\uff0c\u6bcf\u6b21\u8d5a 1 \u5143\u3002\u5148\u6512 10 \u5143\u4e70\u63d2\u4ef6\u3002","code");
  if(!g.ai&&g.level<2)return step(2,"\u5347\u7ea7\u7f16\u8f91\u5668\u63d2\u4ef6","\u6bcf\u6b21\u591a\u8d5a 1 \u5143\uff0c\u5148\u5347\u5230 2 \u7ea7\u3002","plugin",costs[g.level]);
  if(!g.ai)return step(3,"\u89e3\u9501 TRAY","\u6bcf\u70b9 3 \u6b21\uff0cAI \u514d\u8d39\u591a\u5199 1 \u884c\u3002","ai",90);
  if(!g.agent)return step(4,"\u89e3\u9501\u57fa\u7840 Agent","\u82b1 240 \u5143\u8bf7\u52a9\u624b\u5199\u4ee3\u7801\u3002\u5b83\u6bcf\u79d2\u8981\u7528 1 Token\u3002","agent",240);
  if(!production()&&!g.tokens&&!g.free&&g.cash<60)
    return step(5,"\u7ed9\u52a9\u624b\u4e70\u4e00\u5305 Token","\u5728 Token \u6765\u6e90\u91cc\u70b9\u624b\u52a8\u8865\u8d27\u300210 \u5143\u80fd\u8ba9\u52a9\u624b\u8dd1 10 \u79d2\u3002","pack",10,"fuel");
  if(!production())return step(6,"\u89e3\u9501\u684c\u9762\u77ff\u673a","\u6709\u4e86\u77ff\u673a\uff0c\u6bcf\u79d2\u4ea7\u51fa 1 Token\uff0c\u52a9\u624b\u5c31\u80fd\u4e00\u76f4\u5de5\u4f5c\u3002","factory",60,"fuel");
  if(!rankReady()){
    if(production()<=crewStats().people&&g.factory<4)
      return step(7,"\u5148\u6269\u5145\u4f9b\u7ed9","\u5347\u7ea7\u684c\u9762\u77ff\u673a\uff0c\u7ed9\u4e0b\u4e00\u7ea7 Agent \u7559\u8db3 Token\u3002","factory",sourcePrice(sources[0]),"fuel");
    return step(7,"\u5347\u7ea7\u57fa\u7840 Agent","\u70b9 Agent \u6807\u7b7e\uff0c\u5347\u5230 8 \u7ea7\u3002\u52a9\u624b\u4e5f\u5728\u5e2e\u4f60\u6512\u94b1\u3002","firstRank",Number(upgradeCost(0)),"agents");
  }
  step(8,"\u63a5\u624b\u7b2c\u4e00\u4e2a\u9879\u76ee","\u5728\u9879\u76ee\u5361\u89e3\u9501 TRAY SOLO\u3002\u9017\u5305\u6a21\u578b\u6bcf\u7ea7\u63a8\u8fdb 10 \u683c\u3002","acquire",fee(0),currentTab);
}
