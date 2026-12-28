"""Measure game UI while earnings and production cross numeric display boundaries."""
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parent
MEASURE="""([tab,scenario])=>{
  const finishedStage=scenario==='prepared',late=scenario==='space'||finishedStage, fresh=scenario==='start';

  const tier=fresh?0:late?9:7;
  Object.assign(g,{...initial,reduced:true,agent:!fresh,ai:!fresh,tier,
    idle:late,world:late?10:0,launched:late,tech:late?10:0,cli:!fresh,gateway:!fresh,workers:!fresh,
    clicks:12,compiles:late?9:0,warps:late?3:0,keys:late?4:0,tickets:0,level:fresh?0:3});
  if(!fresh){
    for(let i=0;i<=tier;i++)g['rank'+i]=late?32:12;
    for(const source of sources)g[source.id]=late?4:source.id==='factory'?4:0;
    for(const role of perks)if(role.tier<=stage()&&role.key!=='mergeQueue'&&role.key!=='branchesAI')g[role.key]=true;
    if(late)Object.assign(g,{relay:6,mesh:6,incremental:6});
  }
  currentTab=tab;
  $('tools').open=true;$('bulk').checked=true;
  const ranges={},overflows=new Set();
  function measure(key,n){
    const row=ranges[key]??=[Infinity,-Infinity];
    row[0]=Math.min(row[0],n);row[1]=Math.max(row[1],n);
  }
  const vary=[
    [1,0,0,4,0,0],[9,1,0,5,1,9],[10,9,0,5,11,10],
    [9999,99,90,9,49,98],[10000,499,0,10,3,99],[10001,10000,10,13,8,100],
    [987654321,19999,999,18,25,999],[9999990000000000n,100000,5000,29,49,999],
    [10000000000000000n,127901,900,58,20,1000],[1234567890000000000000n,239994,552,71,44,1199],
    [1999900000000000000000000n,219999,10,85,0,1234]
  ];
  for(let [cash,stock,paid,pct,cycle,compiles] of vary){
    const stress=fmt(cash);
    if(fresh){cash=Number(cash)%15;stock=paid=compiles=0}
    g.cash=BigInt(cash);g.free=Math.min(stock,capacity());g.tokens=paid;
    g.done=Math.floor(target(g.tier)/100*(finishedStage?100:pct));g.prep=Math.floor(prepLimit(g.world)*pct/100);g.charge=cycle;g.cycle=cycle;g.compiles=compiles;
    if(late){g.incidentNo=pct;g.incidentCharge=(compiles*37)%271;g.incidentTaps=g.incidentCharge<90?0:cycle%10;}
    g.contextTokens=Math.min(108000,stock);g.worked=stock*111111;
    recent.length=0;recent.push({time:0,amount:g.cash});draw();
    if(fresh)for(const id of ['cash','speed','rate'])$(id).textContent=stress;
    const ids=['.stats','.stats > div svg','.stats>div b','#cash','#rate','#speed','#code','#supply','#supplyLink','#quickCode','#dock','#guideBox','#lab','.progressRow','#incident','#incident button','#caseHint','#caseResult','#nextAction','#actionGo','#acquire','#plan-relay','#planStatus','#prepHint','#cloudInfo','#cloudDetail','#burst','#warp','#toolState','#views','#localBatch','#balance','#researchInfo','#assist','#capacity','#pack','#train','#tuneHint','#tuneEffect','#tuneSource','#agent','#plugin','#ai','footer','#roster article','#roster article > button','#perks article','#perks article > button','#sources article','#sources article > button'];
    for(const selector of ids){
      let n=0;
      for(const el of document.querySelectorAll(selector)){
        if(!el.getClientRects().length)continue;
        const key=selector+(n++?':'+n:''), r=el.getBoundingClientRect();
        if(!['#cash','#rate','#speed'].includes(selector))measure(key+'-x',r.left);
        measure(key+'-h',r.height);
        measure(key+'-y',r.top+scrollY);
        if(el.scrollWidth>el.clientWidth+1&&!el.matches('svg,#code'))overflows.add(key);
      }
    }
    if(document.documentElement.scrollWidth>innerWidth+1)overflows.add('page');
  }
  return [Object.fromEntries(Object.entries(ranges).map(([k,v])=>[k,Math.round((v[1]-v[0])*10)/10]).filter(([k,x])=>x>1)),[...overflows]];
}"""
if __name__=='__main__':
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel='chrome')
        page=browser.new_page(viewport={'width':390,'height':820},has_touch=True,reduced_motion='reduce')
        page.add_init_script('performance.now=()=>0')
        page.goto((ROOT/'index.html').as_uri())
        issues=[]
        for width in [320,344,360,375,390,414,440,480,520,768,851,1024,1366]:
            page.set_viewport_size({'width':width,'height':812})
            for scenario,tab in [('start','shop'),('town','agents'),('space','agents'),('space','abilities'),('space','fuel'),('prepared','agents')]:
                shifts,overflow=page.evaluate(MEASURE,[tab,scenario])
                if shifts or overflow:
                    issues.append((width,scenario,tab,list(shifts.items())[:5],overflow[:5]))
        browser.close()
        assert not issues,issues
        print('PASS: stable values and controls at 13 widths, six game states, 11 live updates each')
