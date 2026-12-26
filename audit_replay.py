"""Replay the no-cheat purchase trace in Chrome against actual rendered buttons."""
from pathlib import Path
import json
import subprocess
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parent
trace=json.loads(subprocess.check_output(['node','audit.cjs','--trace'],cwd=root))
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel="chrome")
    for width in [390,1366]:
        page=browser.new_page(viewport={"width":width,"height":812},reduced_motion="reduce",has_touch=True)
        errors=[]
        page.on("pageerror",lambda e: errors.append(str(e)))
        page.add_init_script("window.simTime=0;performance.now=()=>window.simTime")
        page.goto((root/'index.html').as_uri())
        result=page.evaluate("""events=>{
          const mobile=innerWidth<850;
          let buttons=0,checks=0;
          const hit=el=>{
            if(!el||el.disabled||!el.getClientRects().length)throw Error("Unavailable: "+el?.id+" at "+simTime);
            el.scrollIntoView({block:'center',behavior:'instant'});
            const r=el.getBoundingClientRect();
            const top=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
            if(!el.contains(top))throw Error("Covered "+(el.id||el.outerHTML)+" by "+top?.outerHTML.slice(0,100)+" at "+simTime);
            el.click();
            buttons++;
          };
          for(const [time,id,cash,stock,progress,paid,potential,prep] of events){
            while(simTime<time){window.simTime=Math.min(time,simTime+30000);tick()}
            const rank=id.startsWith('rank');
            const tab=rank?'agents':id.startsWith('buy-')?'abilities':
              id==='plugin'?'shop':id==='train'||id==='pack'||sources.some(s=>s.id===id)?'fuel':'';
            if(g.agent&&tab&&tab!==currentTab)hit($(mobile?shortcuts[tab]:tab+'Tab'));
            if(id==='idle'&&!$('tools').open)hit($('tools').querySelector('summary'));
            const button=rank?$('roster').children[g.tier-Number(id.slice(4))].lastElementChild:
              $(mobile&&id==='code'?'quickCode':id);
            hit(button);
            if(String(g.cash)!==cash||g.free!==stock||g.done!==progress||g.tokens!==paid||crewStats().work!==potential||g.prep!==prep)
              throw Error(JSON.stringify({id,time,cash,actual:String(g.cash),stock,free:g.free,progress,done:g.done}));
            if(document.documentElement.scrollWidth>innerWidth)throw Error("Horizontal overflow at "+id);
            checks++;
          }
          return {won:finished(),buttons,checks,seconds:simTime/1000};
        }""",trace['events'])
        assert not errors,errors
        assert result['won'] and result['checks']==len(trace['events']),result
        print(width,result,flush=True)
        page.reload()
        assert page.evaluate("finished()")
        page.close()
    browser.close()
