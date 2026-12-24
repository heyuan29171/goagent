from playwright.sync_api import sync_playwright
from pathlib import Path
import tempfile
out=Path(tempfile.mkdtemp())
print(out,flush=True)
with sync_playwright() as w:
 b=w.chromium.launch(channel="msedge",headless=True)
 p=b.new_page(viewport={"width":1366,"height":768},has_touch=True)
 errors=[]
 p.on("pageerror",lambda e:errors.append(str(e)))
 def tap(id):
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
  p.evaluate("([id,n])=>{while(n--)document.getElementById(id).click()}",[k,n])
  capture()
 def check(c,t=0):
  assert p.inner_text("#cash")==str(c),(c,p.inner_text("#cash"))
  assert p.inner_text("#stock")==f"{t} Token"
 capture()
 click("code");check(1)
 click("viewCode");click("runCode")
 assert p.inner_text("#consoleOut")=="Hello, world!"
 click("exitViewer")
 assert p.inner_text("#profit")=="+0.2"
 click("code",9)
 assert p.inner_text("#profit")=="+2.0"
 p.clock.fast_forward(5100)
 assert p.inner_text("#profit")=="0.0"
 click("plugin");check(0)
 assert p.inner_text("#profit")=="0.0"
 click("code",15);click("plugin");check(0)
 assert p.inner_text("#profit")=="+6.0"
 click("code",30);click("ai");check(0)
 click("code",60);click("agent");check(0)
 assert p.inner_text("#profit")=="+72.0"
 click("code",3);click("pack");check(2,10)
 p.clock.fast_forward(10000);check(92)
 assert p.inner_text("#profit")=="+8.0"
 click("pack")
 assert p.inner_text("#profit")=="+8.0"
 p.clock.fast_forward(2000);check(100,8)
 click("auto");click("enabled");check(0,8)
 assert p.inner_text("#profit")=="+8.0"
 p.clock.fast_forward(7000);check(63,1)
 assert p.inner_text("#profit")=="+8.0"
 p.clock.fast_forward(1000);check(62,10)
 assert p.inner_text("#profit")=="+8.0"
 p.reload();check(62,10)
 assert p.inner_text("#profit")=="0.0"
 assert p.is_checked("#enabled")
 p.evaluate("pauseGame()")
 p.clock.fast_forward(20000)
 p.evaluate("resumeGame()")
 check(142,10)
 assert p.inner_text("#profit")=="0.0"
 click("awayResult")
 p.evaluate("pauseGame()")
 p.evaluate("""()=>{const k='goagent.v1',old=JSON.parse(localStorage.getItem(k));
 for(const key of ['tier','done','idle','charge','launched'])delete old[key];
 localStorage.setItem(k, JSON.stringify(old))}""")
 p.reload();check(142,10)
 click("shopTab");click("plugin");check(52,10);click("labTab")
 p.clock.fast_forward(15000)
 wage=p.inner_text("#profit")
 click("acquire")
 assert p.inner_text("#profit")==wage
 for i in range(1,10):
  assert p.evaluate("g.tier")==i
  click("acquire")
  assert p.evaluate("g.tier")==i
  if i==3:
   click("code",3)
   assert p.evaluate("g.done")==8
   click("idle")
   assert p.evaluate("gross()")==51
  if i==6:
   p.clock.fast_forward(25000);click("burst",2)
   assert p.evaluate("g.done")==245
   p.reload()
   assert p.evaluate("g.done===245&&g.idle")
   p.clock.fast_forward(2200)
   p.screenshot(path=out/"lab.png",full_page=True)
   p.set_viewport_size({"width":375,"height":812})
   tap("labLink")
   p.screenshot(path=out/"lab-phone.png")
   tap("pair")
   assert not p.evaluate("g.idle")
   tap("deskLink")
   tap("switch")
   assert not p.is_checked("#enabled")
   tap("switch")
   tap("shopLink")
   assert p.is_visible("#plugin")
   tap("labLink")
   tap("idle")
   p.set_viewport_size({"width":1366,"height":768})
  p.clock.fast_forward(130000)
  click("acquire")
 assert p.evaluate("g.launched")
 p.reload()
 assert p.evaluate("g.launched")
 click("crew")
 assert p.evaluate("staff.scrollWidth<=staff.clientWidth")
 p.locator("#roster button").first.evaluate("b=>b.click()")
 p.locator("#roster button").nth(1).evaluate("b=>b.click()")
 assert p.evaluate("g.team9===1&&g.team8===1&&crewStats().work===29")
 click("factory",4)
 p.clock.fast_forward(20000)
 assert p.evaluate("g.free>=60")
 click("train")
 assert p.evaluate("g.tech===1")
 p.screenshot(path=out/"crew.png")
 p.set_viewport_size({"width":360,"height":800})
 assert p.evaluate("staff.scrollWidth<=staff.clientWidth")
 p.screenshot(path=out/"staff-phone.png")
 p.set_viewport_size({"width":1366,"height":768})
 click("back")
 for i in range(1,13):
  assert p.evaluate("g.world")==i
  p.evaluate("()=>{settleAway(2000*(Math.ceil((target(g.tier)-g.done)/crewStats().work)+1));draw()}")
  click("acquire")
 assert p.evaluate("g.victory")
 click("showBuild");click("runCode")
 assert "synced:" in p.inner_text("#consoleOut")
 p.screenshot(path=out/"runner.png")
 p.select_option("#jump",index=1)
 click("runCode")
 assert "unique:" in p.inner_text("#consoleOut")
 click("exitViewer")
 p.reload()
 assert p.evaluate("g.victory&&g.team8===1&&g.tech===1")
 p.screenshot(path=out/"end.png",full_page=True)
 for width in [1024,860,768,430,390,320,360]:
  p.set_viewport_size({"width":width,"height":800})
  assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
  if width==360:p.screenshot(path=out/"mobile.png",full_page=True)
 p.evaluate("window.scrollTo(0,0)")
 tap("viewCode");tap("runCode");tap("exitViewer")
 p.evaluate("()=>{Object.assign(g,{factory:11,tech:10,free:120000,victory:false,done:0});draw()}")
 click("warp")
 assert p.evaluate("g.free===60000&&g.warps===1&&g.done===target(9)/50")
 p.evaluate("()=>Object.assign(g,{factory:0,free:0})")
 click("enabled");p.clock.fast_forward(12000)
 assert p.evaluate("g.tokens===0")
 p.evaluate("pauseGame()")
 p.evaluate("""()=>{const k="goagent.v1",s=JSON.parse(localStorage.getItem(k));Object.assign(s,{tier:0,world:0,victory:false,tech:0,idle:false,charge:0,done:0,launched:false,enabled:true,cash:0,tokens:1,bank:0});localStorage.setItem(k,JSON.stringify(s))}""")
 p.reload()
 p.clock.fast_forward(10000);check(9)
 click("code");check(3,10)
 click("settings")
 p.on("dialog",lambda d:d.accept())
 click("restart");check(0)
 assert p.inner_text("#profit")=="0.0"
 p.evaluate("window.scrollTo(0,0)")
 p.clock.fast_forward(2000)
 p.screenshot(path=out/"phone.png")
 tap("settings")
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
