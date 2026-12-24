"use strict";
// A hidden page and a closed page share a single half-speed clock.
let away=false;
function settleAway(ms){
  if(!g.agent||ms<=0)return 0;
  const elapsed=ms+g.awayPart;
  let left=Math.floor(elapsed/2000);
  g.awayPart=elapsed%2000;
  const full=crewStats(),prod=production(),before=g.worked;
  while(left>0){
    if(!prod&&!g.tokens&&!g.free&&(!g.enabled||g.cash<10))break;
    const demand=Math.max(0,full.people-prod);
    const stable=!demand||(!g.free&&g.enabled&&g.cash>=full.people+10);
    if(!stable){
      if(!g.enabled&&!g.free&&!g.tokens&&prod<full.people){
        const run=crewStats(prod);
        const n=Math.min(left,Math.floor(1e15/run.pay));
        g.cash+=run.pay*n;
        advance(run.work*n);
        g.worked+=run.work*n;
        left-=n;
        bankCash();
        continue;
      }
      workTick(-Infinity,full);
      left--;
      continue;
    }
    // At steady production we can account for many ticks in one operation.
    const n=Math.min(left,Math.floor(1e15/full.pay));
    if(demand){
      const packs=Math.max(0,Math.ceil(((n+1)*demand-g.tokens)/10));
      g.tokens+=packs*10-n*demand;
      g.cash-=packs*10;
    }else{
      g.free=Math.min(capacity()-full.people,g.free+n*(prod-full.people));
    }
    g.cash+=full.pay*n;
    bankCash();
    advance(n*full.work);
    g.worked+=n*full.work;
    left-=n;
  }
  if(g.tier>=6&&!ready()&&g.worked>before){
    g.charge=Math.min(25,g.charge+Math.floor(elapsed/2000));
  }
  return g.worked-before;
}
function resumeGame(){
  const diff=Date.now()-g.savedAt;
  const start=g.bank*1e15+g.cash;
  const work=g.savedAt?settleAway(diff):0;
  next=performance.now()+1000;
  away=false;
  draw();
  if(work&&diff>=10000){
    $("awayResult").hidden=false;
    $("awayResult").textContent="\u79bb\u7ebf\u534a\u901f \u00b7 \u5b8c\u6210 "+fmt(work)+" \u884c \u00b7 \u94b1\u5305\u53d8\u5316 +"+fmt(g.bank*1e15+g.cash-start)+" \u5143\u3000\u00d7";
  }
}
function pauseGame(){
  if(away)return;
  tick();
  save();
  away=true;
}
function bindAway(){
  $("awayResult").onclick=()=>$("awayResult").hidden=true;
  if(typeof window==="undefined")return;
  document.addEventListener("visibilitychange",()=>{
    if(document.hidden)pauseGame();
    else if(away)resumeGame();
  });
  window.addEventListener("pagehide",pauseGame);
  window.addEventListener("pageshow",()=>{if(away&&!document.hidden)resumeGame()});
}
