from pathlib import Path
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as w:
    b=w.chromium.launch(channel="chrome")
    for width in [320,390,1366]:
        height=568 if width==320 else 780
        p=b.new_page(viewport={"width":width,"height":height},has_touch=True,reduced_motion="reduce")
        p.set_default_timeout(4500)
        p.add_init_script("window.confirm=()=>false")
        errors=[]
        p.on("pageerror",lambda e:errors.append(str(e)))
        p.goto(Path("index.html").resolve().as_uri())
        print(width,errors,flush=True)
        assert p.is_hidden("#modelLink")
        p.evaluate("""()=>{Object.assign(g,{ai:true,agent:true,level:3,tier:9,rank9:32,world:12,launched:true,factory:4,tech:10,worked:3000,victory:true});g.done=target(9);draw();
            const s=JSON.parse(localStorage.getItem(saveKey));for(const k in modelDefaults)delete s[k];localStorage.setItem(saveKey,JSON.stringify(s))}""")
        p.reload()
        assert p.evaluate("finished()&&g.epoch===0")
        assert p.evaluate("g.done===target(9)&&g.version===12&&planTotal()===0")
        p.evaluate("g.mesh=14;g.relay=14;g.incremental=14;draw()")
        p.tap("#modelLink")
        box=p.locator('#rebirth').bounding_box()
        assert 0<box['y']<height-box['height']
        p.tap("#rebirth")
        assert p.evaluate("document.querySelector('#rebirthCheck').matches(':modal')")
        p.tap("#cancelRebirth")
        p.wait_for_function("!rebirthPending")
        assert p.evaluate("finished()")
        if width==320:
            for suffix in ['.beforeRebirth','']:
                p.evaluate("""suffix=>{
                    window.origSet=Storage.prototype.setItem;
                    Storage.prototype.setItem=function(key,value){
                      if(key===saveKey+suffix)throw Error('storage unavailable');
                      return window.origSet.call(this,key,value);
                    };
                }""",suffix)
                p.tap('#rebirth')
                p.tap('#confirmRebirth')
                p.wait_for_function("!rebirthPending")
                assert p.evaluate("g.epoch===0&&finished()&&JSON.parse(localStorage.getItem(saveKey)).victory")
                p.evaluate("()=>{Storage.prototype.setItem=window.origSet}")
        p.tap("#rebirth")
        p.tap("#confirmRebirth")
        p.wait_for_function("g.epoch===1")
        assert p.evaluate("g.epoch===1&&!g.agent&&g.cash===0n&&samples(g)===1&&JSON.parse(localStorage.getItem(saveKey+'.beforeRebirth')).victory")
        assert p.evaluate("planTotal()===0&&blueprints()===0")
        assert p.evaluate("document.getElementById('models').scrollWidth<=document.getElementById('models').clientWidth")
        if width==390 and os.environ.get("LAB_PREVIEW"):
            p.screenshot(path=os.environ["LAB_PREVIEW"])
        p.tap("#branch-distill button")
        assert p.is_visible('#studyHelp') and "Agent" in p.inner_text('#trainingNote')
        p.tap('#studyHelp')
        assert p.is_hidden('#models')
        p.reload()
        assert p.evaluate("g.training===1&&g.studied===0")
        p.evaluate("""()=>{Object.assign(g,{agent:true,ai:true,rank0:1,factory:1});settleAway(60000);draw()}""")
        assert p.evaluate("g.studied>=30&&g.studied<40")
        p.evaluate("settleAway(60000);draw()")
        p.tap("#modelLink")
        p.tap("#branch-distill button")
        assert p.evaluate("g.distill===1&&!g.training&&!trainModel(1)&&clickPay()===2")
        assert p.is_disabled('#branch-quant button') and 'Qwin Code' in p.inner_text('#trainingNote')
        p.tap('#studyHelp')
        assert p.get_attribute('#projectLink','aria-current')=='location'
        p.reload()
        assert p.evaluate("g.distill===1&&g.epoch===1")
        p.evaluate("""()=>{Object.assign(g,{tier:4,rank4:1,free:0,tokens:0,factory:1});draw()}""")
        p.tap('#modelLink')
        assert p.is_disabled('#branch-quant button')
        assert '120' in p.inner_text('#trainingNote')
        p.tap('#studyHelp')
        assert p.is_visible('#fuel')
        p.evaluate("""()=>{Object.assign(g,{factory:2,rank4:1,tokens:0,free:120});next=Infinity;draw()}""")
        p.tap('#modelLink')
        p.tap('#branch-quant button')
        assert p.evaluate("g.training===2&&g.free===0&&researchReserve()===0")
        p.evaluate('settleAway(360000);draw()')
        p.tap('#branch-quant button')
        assert p.evaluate('g.quant===1&&!g.training')
        assert p.is_disabled('#branch-inference button')
        p.evaluate("""()=>{Object.assign(g,{tier:9,world:12,rank9:30,victory:true,launched:true});
            g.done=target(9);draw()}""")
        assert p.evaluate("samples(g)===1")
        p.tap('#rebirth')
        p.tap('#confirmRebirth')
        p.wait_for_function("g.epoch===2")
        assert p.evaluate("samples(g)===2&&studyCost(g)===1200&&researchReserve()===1200")
        assert p.is_disabled('#branch-inference button')
        p.reload()
        assert p.evaluate("g.epoch===2&&samples(g)===2&&g.distill===1&&g.quant===1")
        p.evaluate("""()=>{Object.assign(g,{agent:true,ai:true,factory:2,rank0:1,cash:10000n});next=Infinity;draw()}""")
        p.tap('#modelLink')
        assert p.is_disabled('#branch-inference button')
        assert 'Lv.4' in p.inner_text('#trainingNote')
        p.tap('#studyHelp')
        assert p.is_visible('#firstRank')
        for _ in range(3):
            p.tap('#firstRank > button')
        p.tap('#modelLink')
        p.tap('#studyHelp')
        p.tap('#factory')
        p.evaluate('settleAway(300000);draw()')
        assert p.evaluate("g.factory===3&&g.free>=1200")
        p.tap('#modelLink')
        p.tap('#branch-inference button')
        p.evaluate('settleAway(1200000);draw()')
        p.tap('#branch-inference button')
        assert p.evaluate('g.inference===1&&samples(g)===1&&studyCost(g)===0')
        assert p.evaluate("""()=>{
          g={...initial,agent:true,ai:true,rank0:1,factory:1,epoch:1,distill:1};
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
        if width==390:
            # Start each run with its prior three upgrades and hit every sample milestone.
            assert p.evaluate("""()=>{
              for(let epoch=1;epoch<=6;epoch++){
                g={...initial,epoch,distill:epoch-1,quant:epoch-1,inference:epoch-1};
                for(let id=1;id<=3;id++){
                  if(id===2)Object.assign(g,{tier:4,rank4:10,agent:true,ai:true});
                  if(id===3)Object.assign(g,{tier:9,rank9:15,world:1,launched:true});
                  const cost=[0,120,1200][id-1];
                  if(!validModel(g)||samples(g)!==1||researchReserve()!==cost)return false;
                  if(cost){g.free=cost-1;g.tokens=9000;if(trainModel(id))return false}
                  g.free=cost;
                  if(!trainModel(id)||g.free||researchReserve()||!validModel(g))return false;
                  study(studyTime(g));
                  if(!trainModel(id)||samples(g)!==0||!validModel(g))return false;
                }
              }
              return modelLevel(g)===18;
            }""")
            assert p.evaluate("""()=>{
              const seed={...initial,agent:true,ai:true,epoch:1,distill:1,quant:1,tier:9,
                  rank9:15,rank4:1,world:5,launched:true,tech:10,idle:true,gateway:true,
                  inventory:true,orbit:4,free:60960};
              for(const offline of [false,true]){
                g={...seed};
                if(canAutoWarp(crewStats())||tokenReserve(16)!==1200)return false;
                if(offline)settleAway(2000);
                else workTick(-Infinity,crewStats());
                if(g.warps!==1||g.free<1200||!trainModel(3))return false;
              }
              return true;
            }""")
        p.close()
    b.close()
print('PASS: victory, confirmation, storage failure, stock limits, 6 rebirths, 18 deployments, warp reserve and reload')
