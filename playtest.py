from playwright.sync_api import sync_playwright, Error
from pathlib import Path
import tempfile
out=Path(tempfile.mkdtemp())
print(out,flush=True)
with sync_playwright() as w:
 try:
  b=w.chromium.launch(channel="msedge",headless=True)
 except Error:
  b=w.chromium.launch(channel="chrome",headless=True)
 # The economy checks use a paused clock. navigation_test.py covers animated travel.
 p=b.new_page(viewport={"width":1366,"height":768},has_touch=True,reduced_motion="reduce")
 errors=[]
 p.on("pageerror",lambda e:errors.append(str(e)))
 def tap(id):
  if id=="quickCode":p.clock.fast_forward(50)
  box=p.locator("#"+id).bounding_box()
  assert box and box["height"]>=44,(id,box)
  x,y=box["x"]+box["width"]/2,box["y"]+box["height"]/2
  assert p.evaluate("([x,y,id])=>document.getElementById(id).contains(document.elementFromPoint(x,y))",[x,y,id]),id
  p.touchscreen.tap(x,y)
  capture()
 p.clock.install()
 p.goto(Path(__file__).with_name("index.html").resolve().as_uri())
 p.clock.pause_at(p.evaluate("Date.now()+2000")/1000)
 p.screenshot(path=out/"start.png",full_page=True)
 texts=set()
 def capture():
  texts.update(p.locator("body").inner_text().splitlines())
 def click(k,n=1):
  if k=="code":
   for _ in range(n):
    p.clock.fast_forward(50)
    p.evaluate("document.getElementById('code').click()")
   capture()
   return
  p.evaluate("([id,n])=>{while(n--)document.getElementById(id).click()}",[k,n])
  capture()
 def check(c,t=0):
  assert p.inner_text("#cash")==str(c),(c,p.inner_text("#cash"))
  assert p.inner_text("#stock")==f"{t} Token"
 capture()
 click("code");check(1)
 p.evaluate("document.getElementById('quickCode').click()")
 p.clock.fast_forward(49)
 p.evaluate("document.getElementById('code').click()")
 check(1)
 assert p.evaluate("g.clicks===1")
 assert p.inner_text("#hintTitle").startswith("2 / 8")
 assert p.inner_text("#topic")=="Vibe Coding"
 click("history")
 assert p.is_visible("#dialogue")
 assert p.is_disabled("#history") and p.inner_text("#chatPosition")=="1 / 2"
 click("chatNext")
 assert p.inner_text("#topic")=="Vibe Coding" and p.is_disabled("#chatNext")
 click("history")
 click("chatLatest")
 assert p.is_disabled("#chatLatest") and p.inner_text("#chatPosition")=="2 / 2"
 click("history")
 p.evaluate("g.ai=true;draw()")
 assert p.inner_text("#chatPosition")=="3 / 3" and p.is_disabled("#chatNext")
 click("history",2)
 click("chatNext")
 assert p.inner_text("#chatPosition")=="2 / 3"
 click("chatLatest")
 assert p.inner_text("#chatPosition")=="3 / 3"
 p.evaluate("g.ai=false;draw()")
 click("viewCode");click("runCode")
 assert p.inner_text("#consoleOut")=="Hello, world!"
 click("exitViewer")
 assert p.inner_text("#profit")=="+0.2"
 p.clock.fast_forward(1)
 p.evaluate("document.getElementById('quickCode').click()")
 check(2)
 click("code",8)
 assert p.inner_text("#profit")=="+2.0"
 p.clock.fast_forward(5100)
 assert p.inner_text("#profit")=="0.0"
 click("plugin");check(0)
 assert p.inner_text("#profit")=="0.0"
 click("code",15);click("plugin");check(0)
 assert p.inner_text("#profit")=="+6.0"
 p.clock.fast_forward(5100)
 click("code",30);click("ai");check(0)
 click("code",60);click("agent");check(0)
 assert p.inner_text("#profit")=="+66.0",p.inner_text("#profit")
 click("code",3);click("pack");check(2,10)
 def badges():
  return p.locator("#views .available").evaluate_all("els=>els.map(e=>e.id)")
 assert badges()==[]
 p.clock.fast_forward(10000);check(92)
 assert p.inner_text("#profit")=="+8.0"
 assert p.locator("#enabled,#auto").count()==0
 p.clock.fast_forward(6000);check(92)
 assert p.inner_text("#profit")=="0.0"
 click("factory");check(32)
 assert badges()==[]
 p.clock.fast_forward(10000);check(122)
 assert badges()==["agentsTab","fuelTab","shopTab"]
 p.screenshot(path=out/"badges.png")
 assert p.inner_text("#profit")=="+9.0"
 p.reload();check(122)
 p.evaluate("pauseGame()")
 p.clock.fast_forward(20000)
 p.evaluate("resumeGame()")
 check(212)
 assert p.inner_text("#profit")=="0.0"
 click("awayResult")
 p.clock.fast_forward(200000)
 assert p.is_disabled("#acquire")
 assert p.evaluate("g.cash>=fee(0)&&g.rank0===1")
 click("fuelTab");click("factory",3)
 assert p.evaluate("g.factory===2&&!buySource(sources[0])")
 assert p.is_disabled("#train")
 click("agentsTab")
 for _ in range(7):
  p.clock.fast_forward(120000)
  p.locator("#roster article>button").first.evaluate("b=>b.click()")
  if p.evaluate("g.rank0") in (4,7):
   click("fuelTab");click("factory");click("agentsTab")
 assert p.evaluate("g.rank0===8&&production()===40")
 click("acquire")
 assert p.evaluate("g.rank1===1&&crewStats().work===10&&crewStats().people===1")
 assert p.locator("#roster .standby").count()==1
 click("abilitiesTab")
 assert p.is_disabled("#buy-extract")
 assert p.is_enabled("#buy-cli")
 p.screenshot(path=out/"abilities.png",full_page=True)
 click("buy-cli")
 assert p.evaluate("crewStats().work===18&&crewStats().people===9")
 amount=p.evaluate("String(g.cash)")
 assert p.is_disabled("#buy-orders")
 assert "Grox Build" in p.locator("#buy-orders").locator("..").inner_text()
 click("buy-orders",2)
 assert p.is_hidden("#boost")
 assert int(amount)-int(p.evaluate("String(g.cash)"))==0
 assert p.evaluate("crewStats().work===18&&crewStats().pay===162n")
 click("solo")
 assert p.evaluate("crewStats().work===10&&crewStats().pay===90n")
 assert p.is_hidden("#boost")
 click("solo")
 p.reload()
 assert p.evaluate("g.cli&&!g.orders&&!g.solo&&crewStats().pay===162n")
 assert p.evaluate("output(1)===90n&&output(9)===9000000000n")
 assert "/" not in p.inner_text("#eta")
 click("fuelTab")
 click("keys",2);click("cache")
 assert p.evaluate("g.keys===2&&g.cache===1")
 p.screenshot(path=out/"sources.png",full_page=True)
 click("agentsTab")
 p.screenshot(path=out/"upgrades.png",full_page=True)
 for i in range(1,10):
  assert p.evaluate("g.tier")==i
  label="\u70b9\u51fb\u53d1\u9001\u201c\u7ee7\u7eed\u201d" if i>=5 else "\u70b9\u51fb\u5199\u4ee3\u7801"
  assert p.inner_text("#actionLabel")==label
  assert p.get_attribute("#code","aria-label")==label
  assert p.evaluate("document.querySelector('#roster h3').textContent.includes(toolNames[g.tier])")
  if i==5:
   assert "DeepPeek Harness" in p.inner_text("#roster")
   click("code")
   assert p.evaluate("g.continues===1")
   p.screenshot(path=out/"continue.png",full_page=True)
  if i==8:assert "Kodex" in p.inner_text("#roster")
  if i==3:
   click("idle")
   assert p.evaluate("g.idle")
  if i==6:
   p.reload()
   assert p.evaluate("g.rank1>=9&&g.idle")
   p.set_viewport_size({"width":375,"height":812})
   assert p.inner_text("#quickLabel")==label
   tap("quickCode")
   assert p.evaluate("g.continues===2")
   tap("labLink")
   assert 0<p.locator("#agents").bounding_box()["y"]<180
   tap("projectLink")
   assert 0<p.locator("#lab").bounding_box()["y"]<180
   tap("skillLink")
   assert p.is_visible("#perks")
   tap("labLink")
   p.locator(".skillJump").first.tap()
   assert p.is_visible("#buy-split") and 110<p.locator("#buy-split").bounding_box()["y"]<720
   tap("labLink")
   p.screenshot(path=out/"lab-phone.png")
   tap("deskLink")
   assert p.is_visible("#factory")
   assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
   tap("shopLink")
   assert p.is_visible("#plugin")
   tap("labLink")
   p.set_viewport_size({"width":1366,"height":768})
  p.evaluate("()=>{settleAway(2000*(Math.ceil(target(g.tier)/crewStats().work)+1));draw()}")
  assert p.evaluate("ready()")
  assert p.is_disabled("#acquire")
  if i in (2,4):
   click("abilitiesTab")
   click("buy-workers" if i==2 else "buy-gateway")
   assert p.evaluate("slots()")==(4 if i==2 else 10)
  click("fuelTab")
  if i==1: click("server",4)
  if i==2: click("farm",4)
  if i in (1,2):assert p.evaluate("g[g.tier===1?'server':'farm']===1")
  if i==6: click("recycle")
  click("agentsTab")
  p.evaluate("()=>{while(g['rank'+g.tier]<minRank(g.tier)){if(!upgrade(g.tier,1))throw Error('upgrade')}draw()}")
  if i in (1,2):
   click("fuelTab")
   source="server" if i==1 else "farm"
   for _ in range(3):
    if p.is_disabled("#"+source):
     p.evaluate("()=>{settleAway(600000);draw()}")
    click(source)
   assert p.evaluate("g[g.tier===1?'server':'farm']===4")
   click("agentsTab")
  assert p.is_enabled("#acquire")
  if i==6:
   p.screenshot(path=out/"lab.png",full_page=True)
  click("abilitiesTab")
  assert p.is_disabled("#buy-"+p.evaluate("specialties[g.tier][0]"))
  if i>=2:
   role=p.evaluate("firstRoles[g.tier-2].key")
   if p.is_disabled("#buy-"+role):
    p.evaluate("()=>{settleAway(600000);draw()}")
   before=p.evaluate("String(g.cash)")
   click("buy-"+role,2)
   assert p.evaluate("specialized(g.tier-2)")
   assert p.evaluate("cash=>g.cash===BigInt(cash)-firstRoles[g.tier-2].cost",before)
   if i==2:
    assert p.evaluate("g.orders&&crewStats().pay>output(2)*BigInt(g.rank2)")
   if p.is_disabled("#acquire"):p.evaluate("()=>{settleAway(600000);draw()}")
  if i==9:p.screenshot(path=out/"skills.png",full_page=True)
  click("acquire")
 assert p.evaluate("g.launched")
 p.reload()
 assert p.evaluate("g.launched")
 p.set_viewport_size({"width":375,"height":812})
 assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
 assert p.is_visible("#cloudPanel") and p.is_checked("#cloud")
 click("cloud")
 assert p.evaluate("!g.cloud")
 p.reload()
 assert not p.is_checked("#cloud")
 p.set_viewport_size({"width":1366,"height":768})
 click("cloud")
 assert p.evaluate("g.cloud")
 click("fuelTab")
 click("pool")
 assert p.evaluate("g.pool===1")
 p.clock.fast_forward(20000)
 assert p.evaluate("g.free>=60")
 click("train")
 assert p.evaluate("g.tech===1")
 p.screenshot(path=out/"fuel.png",full_page=True)
 for i in range(1,13):
  assert p.evaluate("g.world")==i
  assert p.evaluate("g.done>0")
  if i>1:assert p.evaluate("prior=>g.prep===0&&g.done===reuse(target(9,g.world-1),target(9))+g.contextUsed*target(9)/100+prior",prepared)
  if i==1:
   p.clock.fast_forward(50000)
   assert p.evaluate("g.compiles===2&&g.charge===20")
   assert p.is_visible("#boost")
  if i==2:
   click("orbit")
   assert p.evaluate("g.orbit===1")
   p.evaluate("()=>{g.free=0;g.charge=25;draw()}")
   click("burst")
   assert p.evaluate("g.free===800")
  p.evaluate("()=>{settleAway(2000*(Math.ceil((target(g.tier)-g.done)/crewStats().work)+1));draw()}")
  if i<=2:
   click("abilitiesTab")
   role=p.evaluate("firstRoles[g.world+7].key")
   if p.is_disabled("#buy-"+role):p.evaluate("()=>{settleAway(1200000);draw()}")
   click("buy-"+role)
   assert p.evaluate("specialized(g.world+7)")
   click("fuelTab")
  if i==2:
   p.evaluate("settleAway(40000);draw()")
   assert p.is_visible("#prepPanel")
   before=p.evaluate("g.prep")
   assert before>0
   p.reload()
   assert p.evaluate("g.prep")==before
  if i==12:assert p.is_hidden("#prepPanel")
  prepared=p.evaluate("g.prep")
  click("acquire")
 assert p.evaluate("g.victory")
 p.evaluate("""()=>{pauseGame();const old=JSON.parse(localStorage.getItem("goagent.v1"));
 Object.assign(old,{version:7,done:worldGoals[11]*10300000,victory:false});
 localStorage.setItem("goagent.v1",JSON.stringify(old))}""")
 p.reload()
 assert p.evaluate("g.done===target(9)/2&&g.version===12")
 p.evaluate("""()=>{pauseGame();const old=JSON.parse(localStorage.getItem("goagent.v1"));
 Object.assign(old,{version:8,done:worldGoals[11]*23300000});localStorage.setItem("goagent.v1",JSON.stringify(old))}""")
 p.reload()
 assert p.evaluate("g.done===target(9)/2&&g.version===12")
 p.evaluate("""()=>{pauseGame();const old=JSON.parse(localStorage.getItem("goagent.v1"));
 Object.assign(old,{version:9,done:worldGoals[11]*11650000});localStorage.setItem("goagent.v1",JSON.stringify(old))}""")
 p.reload()
 assert p.evaluate("g.done===target(9)/4&&g.version===12")
 p.evaluate("""()=>{pauseGame();const old=JSON.parse(localStorage.getItem("goagent.v1"));
 Object.assign(old,{version:10,done:worldGoals[11]*24300000});
 localStorage.setItem("goagent.v1",JSON.stringify(old))}""")
 p.reload()
 assert p.evaluate("g.version===12&&g.done===target(9)/2&&blueprints()===38")
 assert p.is_visible("#engineering")
 click("plan-mesh")
 assert p.evaluate("planTotal()===1")
 p.reload()
 assert p.evaluate("g.done===target(9)/2&&blueprints()===38&&g.mesh===1")
 p.evaluate("()=>{advance(target(9));draw()}")
 click("acquire")
 assert p.evaluate("g.victory")
 p.evaluate("()=>{g.cash=100000000000000000001n;draw()}")
 p.reload()
 assert p.evaluate("g.cash===100000000000000000001n")
 assert p.evaluate("fmt(9999)==='9999' && fmt(10000).startsWith('1') && fmt(100000000).startsWith('1')")
 click("showBuild");click("runCode")
 assert "synced:" not in p.inner_text("#consoleOut")
 assert len(set(p.inner_text("#consoleOut").splitlines()))>12
 p.screenshot(path=out/"runner.png")
 p.select_option("#jump",index=1)
 click("runCode")
 assert len(set(p.inner_text("#consoleOut").splitlines()))>10
 click("exitViewer")
 p.reload()
 assert p.evaluate("g.victory&&g.rank8===15&&g.tech===1")
 p.evaluate("""()=>{Object.assign(g,{cash:10n,free:0,tech:10,level:3});
 for(const s of sources)g[s.id]=4;draw()}""")
 assert badges()==[]
 p.evaluate("()=>{g.tech=0;g.free=60;draw()}")
 assert badges()==["fuelTab"]
 p.screenshot(path=out/"end.png",full_page=True)
 for width in [1024,860,768,430,390,320,360]:
  p.set_viewport_size({"width":width,"height":800})
  assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
  if width<=768:
   assert p.evaluate("Array.from(document.querySelectorAll('#dock button')).every(b=>b.offsetWidth>=44&&b.offsetHeight>=44)")
  if width==360:p.screenshot(path=out/"mobile.png",full_page=True)
 p.evaluate("window.scrollTo(0,0)")
 tap("viewCode");tap("runCode");tap("exitViewer")
 p.evaluate("()=>{Object.assign(g,{orbit:4,tech:10,free:120000,victory:false,done:0});draw()}")
 click("warp")
 assert p.evaluate("g.free===60000&&g.warps===1&&g.done===target(9)/1000*14")
 # All three manual inputs share the same clock, including the specialty action.
 p.evaluate("()=>{g.reasonSteps=0;g.done=target(9)/10;g.free=40000;draw()}")
 tap("skillLink")
 p.clock.fast_forward(50)
 p.evaluate("""()=>{const before=g.clicks;for(let n=0;n<100;n++){
 document.getElementById(['code','quickCode','buy-reason'][n%3]).click()}
 if(g.clicks!==before+1||g.reasonSteps!==1)throw Error('cooldown')}""")
 p.clock.fast_forward(49)
 click("buy-reason")
 assert p.evaluate("g.reasonSteps===1")
 p.clock.fast_forward(1)
 click("buy-reason")
 assert p.evaluate("g.reasonSteps===2")
 tap("projectLink")
 p.evaluate("()=>{g.free=40000;draw()}")
 assert p.is_enabled("#actionGo")
 tap("actionGo")
 assert p.evaluate("g.tickets===2&&g.free===0&&g.done===target(9)*0.105")
 p.reload()
 assert p.evaluate("g.tickets===2&&!ticketsReady()")
 p.evaluate("()=>{g.free=120000;g.done=target(9)/2;draw()}")
 click("actionGo")
 assert p.evaluate("g.tickets===8&&g.free===0")
 p.evaluate("pauseGame()")
 p.evaluate("""()=>{const old={agent:true,ai:true,auto:true,enabled:true,cash:5000,tier:2,team1:2,team2:1,worked:15};localStorage.setItem("goagent.v1",JSON.stringify(old))}""")
 p.reload()
 assert p.evaluate("g.rank0===1&&g.rank1===3&&g.rank2===2&&crewStats().people===6&&production()>=6&&!('auto' in g)")
 p.reload()
 assert p.evaluate("g.rank1===3")
 p.evaluate("""()=>{pauseGame();const old=JSON.parse(localStorage.getItem("goagent.v1"));
 Object.assign(old,{version:6,double0:true,double1:true,double2:true});
 localStorage.setItem("goagent.v1",JSON.stringify(old))}""")
 p.reload()
 assert p.evaluate("g.orders&&g.extract&&g.trace&&!('double2' in g)&&output(2)===900n")
 p.evaluate("window.scrollTo(0,0)")
 click("settings")
 click("restart")
 assert p.is_disabled("#confirmReset")
 click("cancelReset")
 assert p.is_visible("#modal") and p.evaluate("g.tier>=2")
 click("restart")
 p.clock.fast_forward(400)
 click("confirmReset");check(0)
 assert p.evaluate("g.continues===0&&!delegating()")
 assert p.inner_text("#profit")=="0.0"
 p.evaluate("window.scrollTo(0,0)")
 p.clock.fast_forward(2000)
 p.screenshot(path=out/"phone.png")
 tap("settings")
 star=p.locator("#githubStar")
 assert star.is_visible() and star.get_attribute("href")=="https://github.com/heyuan29171/goagent"
 assert star.get_attribute("target")=="_blank" and "noopener" in star.get_attribute("rel")
 assert star.bounding_box()["height"]>=44
 capture()
 tap("close")
 for _ in range(10):tap("quickCode")
 check(10)
 tap("shopLink")
 tap("plugin")
 check(0)
 tap("quickCode")
 check(2)
 assert not errors,errors
 (out/"screen.txt").write_text("\n".join(sorted(texts)),encoding="utf8")
 b.close()
 print("PASS")
