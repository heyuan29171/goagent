"""Exercise controls that change meaning or move while a player is tapping."""
from pathlib import Path
import argparse
from playwright.sync_api import sync_playwright

SETUP="""state=>{
  g={...initial,ai:true,agent:true,level:3,rank0:20,rank9:40,tier:9,world:11,tech:10,
    gateway:true,cli:true,workers:true,launched:true,factory:4,free:30000,
    reduced:true,...state,cash:1000000000000000000000n};
  if(g.world){
    for(let i=1;i<9;i++)g["rank"+i]=20;
    Object.assign(g,{server:4,farm:4,solar:4,orbit:4});
    if(g.free>capacity())throw Error('fixture exceeds production capacity');
  }
  next=Infinity;
  currentTab="agents";draw();
}"""


def height(p,selector):
    return p.locator(selector).bounding_box()['y']


def hit(p,selector):
    r=p.locator(selector).bounding_box()
    x,y=r['x']+r['width']/2,r['y']+r['height']/2
    assert p.evaluate("([x,y,s])=>document.querySelector(s).contains(document.elementFromPoint(x,y))",[x,y,selector]),(selector,r)
    return x,y


def probe(b,width,height_px):
    p=b.new_page(viewport={'width':width,'height':height_px},is_mobile=True,has_touch=True,
                 reduced_motion='reduce')
    p.set_default_timeout(3800)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(Path(__file__).with_name('index.html').resolve().as_uri())
    issues=[]

    p.evaluate(SETUP,dict(epoch=6,distill=6,quant=6,inference=5,free=1199))
    p.tap('#modelLink')
    s='#branch-inference button'
    old=height(p,s)
    p.evaluate("g.free=1200;draw()")
    new=height(p,s)
    if abs(new-old)>1:
        issues.append(('research moved',round(new-old,1)))
    assert p.is_enabled(s)
    p.tap('#leaveLab')

    # A second pointer event on the deployment button must not buy another course.
    p.evaluate(SETUP,dict(epoch=2,quant=1,training=1,studied=180))
    p.tap('#modelLink')
    s='#branch-distill button'
    x,y=hit(p,s)
    p.touchscreen.tap(x,y)
    assert p.evaluate("g.distill===1 && !g.training")
    p.wait_for_timeout(75)
    p.touchscreen.tap(x,y)
    if not p.evaluate("g.distill===1 && !g.training && g.free===30000"):
        issues.append(('restarted training',p.evaluate("[g.training,g.free]")))
    else:
        p.wait_for_timeout(380)
        p.tap(s)
        assert p.evaluate("g.training===1 && g.free===28800")
    p.tap('#leaveLab')

    for world in (5,12):
        p.evaluate(SETUP,dict(world=world,tickets=15,free=20000))
        p.evaluate("g.done=reviewGoal(target(9))-1;draw();showProject()")
        x,y=hit(p,"#actionGo")
        p.touchscreen.tap(x,y)
        assert p.evaluate("g.tickets===16 && g.free===0 && ready()")
        p.wait_for_timeout(75)
        p.touchscreen.tap(x,y)
        if not p.evaluate("world=>g.world===world && !g.victory",world):
            issues.append(('advanced twice',world))
        else:
            assert p.is_enabled('#acquire') and p.is_disabled('#actionGo')
            p.tap('#acquire')
            assert p.evaluate("old=>old===12?g.victory:g.world===old+1",world)

    p.evaluate(SETUP,dict(world=5,tech=9,free=100000))
    p.evaluate("$('tools').open=true;openTab('fuel');$('train').scrollIntoView({block:'center',behavior:'instant'})")
    old=height(p,'#train')
    p.touchscreen.tap(*hit(p,'#train'))
    assert p.evaluate('g.tech===10')
    p.wait_for_timeout(80)
    new=height(p,'#train')
    if abs(new-old)>2:
        issues.append(('tune moved',round(new-old,1)))

    p.evaluate(SETUP,{})
    p.evaluate("openTab('abilities');restartGame()")
    p.evaluate(SETUP,dict(world=0,tier=2,launched=False,gateway=False,rank1=10,rank2=10,rank9=0,tech=0))
    p.evaluate("openTab('abilities')")
    old=height(p,'#buy-orders')
    p.tap('#buy-orders')
    assert p.evaluate("g.orders")
    if height(p,'#buy-retainer')<height(p,'#buy-orders') or abs(old-height(p,'#buy-orders'))>12:
        issues.append(('stale perk order',old,height(p,'#buy-orders')))
    assert not errors,errors
    p.close()
    return issues


if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--webkit',action='store_true')
    args=parser.parse_args()
    with sync_playwright() as w:
        b=w.webkit.launch() if args.webkit else w.chromium.launch(channel='chrome')
        problems={width:probe(b,width,h) for width,h in [(390,700),(320,568),(430,932)]}
        b.close()
        assert not any(problems.values()),problems
        print('PASS: research, deployment double tap, last ticket, warp and new-run perks')
