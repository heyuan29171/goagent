"""Regression for the published 1.1.0 save schema, including unspent blueprints."""
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel="chrome")
    page=browser.new_page(viewport={"width":390,"height":812},reduced_motion="reduce")
    page.set_default_timeout(5500)
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    url=Path(__file__).with_name("index.html").resolve().as_uri()
    page.goto(url)
    page.evaluate("window.scrollTo(0,0)")
    def load(data):
        page.evaluate("""s=>{pauseGame();localStorage.setItem('goagent.v1',JSON.stringify({
          version:11,cash:'105678901234567890123',ai:true,agent:true,rank0:8,rank1:6,cli:true,
          tier:9,rank9:40,orders:true,extract:true,worked:6700,...s,savedAt:Date.now()}))}""",data)
        page.reload()
        assert page.evaluate("g.version===12 && g.orders && g.extract && !g.retainer && g.cash===105678901234567890123n")
    load(dict(tier=1))
    assert page.evaluate("specialized(0)&&specialized(1)&&!buyAbility(firstRoles[0])")
    page.click('#skillLink')
    assert '2/20' in page.inner_text('#roleCount')
    assert not page.is_enabled('#buy-orders')
    for w,scale in enumerate([100,100,100,100,100,162,176,189,202,212,226,240],1):
        old=page.evaluate("w=>worldGoals[w-1]",w)*486000*scale
        load(dict(launched=True,world=w,done=old*56//100))
        assert page.evaluate("w=>g.world===w&&g.done===target(9)/100*56",w),w
        if w>=6:
            assert page.evaluate("w=>blueprints()===(w-6)*6+3",w)
            page.reload()
            assert page.evaluate("w=>blueprints()===(w-6)*6+3 && g.done===target(9)/100*56",w)
    load(dict(launched=True,world=11,done=32800000*486000*226,prep=37500000*486000*240*3//100))
    assert page.evaluate("ready()&&g.prep===target(9,12)/100*3")
    page.evaluate("$('acquire').click()")
    assert page.evaluate("g.world===12 && g.done===target(9)/100*3 && !g.prep")
    page.evaluate("""()=>{g.gateway=true;g.rank1=40;g.kvPool=true;g.contextTokens=108000;
        g.contextUsed=9;g.warps=9;g.treeRuns=2;g.mergeQueue=true;g.review=true;draw()}""")
    page.reload()
    assert page.evaluate("g.treeRuns===2&&g.contextTokens===108000&&g.warps===9&&reviewPercent()===90")
    load(dict(version=10,world=3,done=3250000*48600000//2))
    assert page.evaluate("g.done===target(9)/2")
    assert not errors,errors
    browser.close()
    print("PASS: legacy paid roles, 12 world ratios, blueprints, prework and new save limits")
