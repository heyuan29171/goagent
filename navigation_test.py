"""Exercise the real navigation handlers in an isolated Chrome context."""
from pathlib import Path
from playwright.sync_api import sync_playwright


def visible(page, selector):
    bounds = page.locator(selector).first.evaluate("""el=>{
        const box=el.getBoundingClientRect(), stats=document.querySelector('.stats');
        const dock=document.querySelector('#dock').getBoundingClientRect();
        const top=getComputedStyle(stats).position==='sticky'?stats.getBoundingClientRect().bottom:0;
        const x=box.left+box.width/2, y=box.top+box.height/2;
        return [top,box.top,box.bottom,dock.top||innerHeight,el.contains(document.elementFromPoint(x,y))];
    }""")
    top, start, end, bottom, clear = bounds
    assert top <= start < end <= bottom and clear, (selector, bounds)


def visit(page, link, target, direction=0):
    before = page.evaluate("scrollY")
    page.tap("#"+link)
    page.clock.run_for(120)
    mid = page.evaluate("scrollY")
    page.clock.run_for(430)
    end = page.evaluate("scrollY")
    if direction:
        assert direction*(mid-before)>0 and direction*(end-mid)>0, (link,before,mid,end)
    shortcut = "deskLink" if link=="supplyLink" else link
    assert page.get_attribute("#"+shortcut,"aria-current")=="location"
    visible(page,target)


def team(page):
    page.evaluate("""()=>{
        Object.assign(g,{ai:true,agent:true,level:3,tier:9,world:9,launched:true,
          tech:10,cash:20000000000000000n,gateway:true,workers:true,cli:true});
        for(let i=0;i<10;i++)g['rank'+i]=30;
        draw();
    }""")


with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chrome")
    for width,height in [(320,568),(390,812),(768,390),(1366,768)]:
        p = browser.new_page(viewport={"width":width,"height":height},has_touch=True)
        errors = []
        p.on("pageerror",lambda e:errors.append(str(e)))
        p.set_default_timeout(5000)
        p.clock.install()
        p.goto(Path(__file__).with_name("index.html").resolve().as_uri())
        p.clock.pause_at(p.evaluate("Date.now()+1500")/1000)
        if width < 850:
            visit(p,"shopLink","#plugin",1)
            visit(p,"deskLink","#code",-1)
            if width==390:
                # Simulate host chrome, safe area and an extra line in the stats.
                p.add_style_tag(content="""
                  html{scroll-padding-top:160px;scroll-padding-bottom:122px}
                  .stats{top:48px;padding-bottom:48px}
                  #dock{padding-bottom:46px}
                """)
            team(p)
            visit(p,"labLink","#agents h2",1)
            visit(p,"projectLink","#lab h2",-1)
            visit(p,"deskLink","#fuel h2",1)
            # Both panels share the same anchor. There should still be visual feedback.
            assert p.evaluate("""()=>{
              $('skillLink').click();
              return $('abilities').getAnimations().some(a=>a.playState==='running');
            }""")
            p.clock.run_for(550)
            visible(p,"#abilities h2")
            p.evaluate("window.scrollTo(0,document.documentElement.scrollHeight)")
            visit(p,"shopLink","#plugin",-1)
            # A different destination must win, even during a long upward trip.
            visit(p,"skillLink","#abilities h2")
            p.evaluate("window.scrollTo(0,document.documentElement.scrollHeight)")
            p.tap("#shopLink")
            p.clock.run_for(60)
            p.tap("#projectLink")
            p.clock.run_for(550)
            visible(p,"#lab h2")
            assert p.get_attribute("#projectLink","aria-current")=="location"
            p.tap("#labLink")
            p.clock.run_for(80)
            p.evaluate("window.dispatchEvent(new Event('touchmove'))")
            stopped = p.evaluate("scrollY")
            p.clock.run_for(500)
            assert p.evaluate("scrollY")==stopped
        else:
            team(p)
            visit(p,"supplyLink","#fuel h2",1)
            for tab in ["abilities","shop","agents"]:
                p.tap("#"+tab+"Tab")
                p.clock.run_for(550)
                visible(p,"#"+tab+" h2")
                visible(p,"#"+tab+"Tab")
        for system in (False,True):
            p.emulate_media(reduced_motion="reduce" if system else "no-preference")
            p.evaluate("""system=>{
                g.reduced=!system;
                window.scrollTo(0,0);
                $('labLink').click();
            }""",system)
            assert p.evaluate("!navigationFrame&&!$('agents').getAnimations().length")
            visible(p,"#agents h2")
            p.evaluate("document.querySelector('#firstRank .skillJump').click()")
            visible(p,"#buy-orders")
            p.evaluate("openTab('fuel','train')")
            visible(p,"#train")
            p.evaluate("showProject(true)")
            visible(p,"#tools summary")
            assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
        assert not errors,errors
        print("PASS: navigation",width,height,flush=True)
        p.close()
    browser.close()
