"use strict";
// A hidden page and a closed page share a single half-speed clock.
let away=false;
function settleAway(ms){
  if(!g.agent||ms<=0)return 0;
  // awayPart stores scaled milliseconds, including any carried fraction at launch.
  const elapsed=ms*workRate()+g.awayPart;
  let left=Math.floor(elapsed/2000);
  g.awayPart=elapsed%2000;
  const full=crewStats(),prod=production(),before=g.worked;
  if(!full.people)return 0;
  function credit(run,n){
    if(g.tier&&!ready())g.cycle+=n;
    if(g.tier>=6&&!ready()&&g.charge<compileLimit()){
      const goal=reviewGoal(target(g.tier));
      const working=Math.max(0,Math.ceil((goal-g.done)/run.work));
      g.charge=Math.min(compileLimit(),g.charge+Math.min(n,working));
    }
    g.cash+=run.pay*BigInt(n);
    workProgress(run.work,n);
    g.worked+=run.people*n;
    if(g.training)study(n);
    left-=n;
  }
  while(left>0){
    if(!prod&&!g.tokens&&!g.free)break;
    // Batch only until the tick before a queue or inventory event.
    let batch=left;
    // Never straddle the tick where an Agent switches to produced Token.
    if(g.tokens)batch=Math.min(batch,Math.floor(g.tokens/full.people));
    if(g.tier&&!ready()){
      batch=Math.min(batch,59-g.cycle%60);
      if(!g.world)batch=Math.min(batch,Math.ceil((target(g.tier)-g.done)/full.work)-1);
    }
    if((g.world||specialized(2))&&!ready()){
      // Stop before any milestone that might finish the project early.
      const goal=target(g.tier);
      const nextPct=[20,40,50,60,80,reviewPercent(),100].find(p=>goal/100*p>g.done);
      batch=Math.min(batch,Math.ceil((goal/100*nextPct-g.done)/full.work)-1);
    }
    if(!ready()&&g.idle){
      const size=autoBatchSize();
      if(size)batch=Math.min(batch,25*size-1-g.charge);
      if(autoWarp()&&g.world&&g.tech===10&&g.warps<warpLimit()){
        const need=60000+tokenReserve(full.people)-g.free;
        const growth=prod-(g.tokens?0:full.people);
        if(need<=0)batch=0;
        else if(growth>0)batch=Math.min(batch,Math.ceil(need/growth)-1);
      }
    }
    if(batch<=0){
      workTick(-Infinity,full);
      left--;
      continue;
    }
    if(g.tokens){
      const stock=g.free+batch*prod,cap=capacity();
      collectOverflow(stock-cap);
      g.free=Math.min(cap,stock);
      spendTokens(batch*full.people);
      credit(full,batch);
      continue;
    }
    const demand=Math.max(0,full.people-prod);
    if(demand){
      if(!g.free&&!g.tokens&&prod<full.people){
        const run=crewStats(prod);
        credit(run,batch);
        continue;
      }
      workTick(-Infinity,full);
      left--;
      continue;
    }
    // At steady production we can account for many ticks in one operation.
    const n=batch;
    const limit=capacity()-full.people,stock=g.free+n*(prod-full.people);
    collectOverflow(stock-limit);
    g.free=Math.min(limit,stock);
    credit(full,n);
  }
  return g.worked-before;
}
function resumeGame(){
  const diff=Date.now()-g.savedAt;
  const start=g.cash;
  const work=g.savedAt?settleAway(diff):0;
  next=performance.now()+1000;
  away=false;
  draw();
  if(work&&diff>=10000){
    $("awayResult").hidden=false;
    $("awayWork").textContent="离线半速 · 完成 "+fmt(work)+" 行";
    $("awayPay").textContent=(g.cash>=start?"+":"-")+fmt(g.cash>=start?g.cash-start:start-g.cash)+" 元";
  }
}
function pauseGame(){
  if(away)return;
  tick();
  save(true);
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
