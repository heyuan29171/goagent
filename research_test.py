from pathlib import Path
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as w:
    b=w.chromium.launch(channel="chrome")
    for width in [320,390,1366]:
        p=b.new_page(viewport={"width":width,"height":780},has_touch=True)
        p.set_default_timeout(4500)
        errors=[]
        p.on("pageerror",lambda e:errors.append(str(e)))
        p.goto(Path("index.html").resolve().as_uri())
        print(width,errors,flush=True)
        assert p.is_hidden("#modelLink")
        p.evaluate("""()=>{Object.assign(g,{ai:true,agent:true,level:3,tier:9,rank9:32,world:12,launched:true,factory:4,tech:10,worked:3000,victory:true});g.done=target(9);draw();
            const s=JSON.parse(localStorage.getItem(saveKey));for(const k in modelDefaults)delete s[k];localStorage.setItem(saveKey,JSON.stringify(s))}""")
        p.reload()
        assert p.evaluate("finished()&&g.epoch===0")
        assert p.evaluate("g.done===target(9)&&g.version===11&&planTotal()===0")
        p.evaluate("g.mesh=14;g.relay=14;g.incremental=14;draw()")
        p.tap("#modelLink")
        p.once("dialog",lambda d:d.dismiss())
        p.tap("#rebirth")
        assert p.evaluate("finished()")
        p.once("dialog",lambda d:d.accept())
        p.tap("#rebirth")
        assert p.evaluate("g.epoch===1&&!g.agent&&g.cash===0n&&samples(g)===1&&JSON.parse(localStorage.getItem(saveKey+'.beforeRebirth')).victory")
        assert p.evaluate("planTotal()===0&&blueprints()===0")
        assert p.evaluate("document.getElementById('models').scrollWidth<=document.getElementById('models').clientWidth")
        if width==390 and os.environ.get("LAB_PREVIEW"):
            p.screenshot(path=os.environ["LAB_PREVIEW"])
        p.tap("#branch-distill button")
        p.reload()
        assert p.evaluate("g.training===1&&g.studied===0")
        p.evaluate("""()=>{Object.assign(g,{agent:true,ai:true,rank0:1,factory:1});settleAway(60000);draw()}""")
        assert p.evaluate("g.studied>=30&&g.studied<40")
        p.evaluate("settleAway(60000);draw()")
        p.tap("#modelLink")
        p.tap("#branch-distill button")
        assert p.evaluate("g.distill===1&&!g.training&&!trainModel(1)&&clickPay()===2")
        p.reload()
        assert p.evaluate("g.distill===1&&g.epoch===1")
        assert p.evaluate("""()=>{
          Object.assign(g,{tier:4,rank4:1,free:119});
          if(trainModel(2)||g.free!==119)return false;
          g.free++;
          if(!trainModel(2)||g.free!==0||trainModel(2))return false;
          study(180);
          if(trainModel(3)||!trainModel(2)||trainModel(2)||production()!==2)return false;
          Object.assign(g,{epoch:6,world:12,tier:9,rank9:40,distill:6,quant:6,
            inference:5,victory:true,free:1200});
          if(trainModel(1)||!trainModel(3))return false;
          study(600);
          if(!trainModel(3)||samples(g)!==0||!validModel(g))return false;
          rebirth();
          return g.epoch===6&&modelLevel(g)===18&&!trainModel(1);
        }""")
        assert not errors,errors
        p.close()
    b.close()
print('PASS: legacy victory, cancel/reset, backup, training, half-speed offline, deployment, reload')
