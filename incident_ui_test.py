"""Real mobile input against a local build. No host account, network or ad calls."""
import argparse
import json
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent
GOAL = 9240000 * 486000 * 187
RATE = sum(40 * 10**i * 3 for i in range(10))  # Ten maxed agents with Lv.10 fine-tuning.


def save(page):
    return page.evaluate("JSON.parse(localStorage['goagent.v1'])")


def seed_page(browser, url, size, tap, **changes):
    page = browser.new_page(viewport=dict(zip(('width', 'height'), size)),
                            has_touch=True, is_mobile=True, reduced_motion="reduce")
    page.set_default_timeout(7000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    data = dict(version=12, ai=True, agent=True, level=3, tier=9, world=5,
                idle=True, launched=True, tech=10, done=GOAL * 56 // 100,
                cli=True, workers=True, gateway=True, reason=True, reasonSteps=50,
                free=175000, tokens=20, cash="184000000000000000", worked=4000,
                factory=4, solar=4, farm=4, orbit=4, server=4, savedAt=1230000)
    data.update({'rank'+str(i): 40 for i in range(10)})
    data.update(changes)
    page.add_init_script(("window.tap={createRewardedVideoAd:()=>{window.asked=true}};" if tap else "")+"""
        Date.now=()=>1230000;window.sim=0;performance.now=()=>sim;
        if(!localStorage.getItem('goagent.v1'))localStorage.setItem('goagent.v1',JSON.stringify(%s));
    """ % json.dumps(data))
    page.goto(url)
    page.wait_for_selector('#incident')
    return page, errors


def press(page, selector):
    btn = page.locator(selector)
    btn.evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})")
    page.evaluate("()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok(1))))")
    rect = btn.bounding_box()
    x, y = rect['x']+rect['width']/2, rect['y']+rect['height']/2
    assert btn.evaluate("(e,[x,y])=>e.contains(document.elementFromPoint(x,y))", [x,y]), (selector,rect)
    page.touchscreen.tap(x,y)
    page.wait_for_timeout(60)
    return x, y


def test(browser, url, size, tap, output):
    p,errors = seed_page(browser,url,size,tap,incidentCharge=270)
    card = p.locator('#incident')
    assert p.locator('#case0').is_enabled()
    # The first monthly backup task is to find the smallest completed quantity.
    def answers():
        return [int(p.locator('#case'+str(i)+' b').inner_text().split('/')[0]) for i in range(3)]
    displayed = answers()
    correct = '#case'+str(displayed.index(min(displayed)))
    wrong = '#case'+str(displayed.index(max(displayed)))
    before = save(p)
    h = card.bounding_box()['height']
    if output:
        p.tap('#projectLink')
        p.wait_for_timeout(280)
        p.screenshot(path=output/('cases-'+browser.browser_type.name+('-tap' if tap else '-web')+str(size[0])+'.png'))
    press(p,wrong)
    assert p.locator('#incident button.wrong').count()==1
    assert save(p)==before
    assert abs(card.bounding_box()['height']-h)<1
    x,y=press(p,correct)
    p.touchscreen.tap(x,y)
    p.wait_for_timeout(80)
    solved=save(p)
    assert solved['incidentCharge']==180 and solved['incidentNo']==1
    assert solved['done']==before['done']+24*RATE, (size,solved['done']-before['done'])
    assert not p.evaluate("!!window.asked")
    for key in ['cash','tech','tokens','free','tickets','world','reasonSteps']:
        assert solved[key]==before[key],key
    assert abs(card.bounding_box()['height']-h)<1
    p.reload()
    assert save(p)['incidentNo']==1 and save(p)['incidentCharge']==180
    # Alternate the two real controls at 49/50 ms and resume mid-case.
    p.evaluate("""()=>{for(let i=0;i<9;i++){
      document.getElementById('quickCode').click();sim+=49;
      document.getElementById('code').click();sim++;
    }}""")
    assert save(p)['incidentTaps']==9 and save(p)['clicks']==9
    p.reload()
    assert save(p)['incidentTaps']==9
    press(p,'#quickCode')
    delegated=save(p)
    assert delegated['done']==solved['done']+14*RATE
    assert delegated['incidentNo']==2 and delegated['incidentTaps']==0
    assert delegated['incidentCharge']==90 and delegated['clicks']==10
    assert abs(card.bounding_box()['height']-h)<1
    p.evaluate("""()=>{for(let i=0;i<10;i++){sim+=50;document.getElementById('code').click()}}""")
    empty=save(p)
    assert empty['incidentCharge']==0 and empty['incidentNo']==3
    assert p.is_disabled('#case0') and p.is_disabled('#case2')
    p.evaluate("""()=>{for(let i=0;i<100;i++){sim+=50;document.getElementById('code').click()}}""")
    assert save(p)['incidentNo']==3 and save(p)['incidentTaps']==0
    assert not p.evaluate("!!window.asked")
    assert not errors,errors
    p.close()


def test_acceptance(browser,url,tap,world):
    goal = GOAL if world==5 else 37500000*486000*456
    p,errors = seed_page(browser,url,(393,852),tap,world=world,done=goal-1,incidentCharge=270)
    values = [int(p.locator('#case'+str(i)+' b').inner_text().split('/')[0].split()[0]) for i in range(3)]
    pick=values.index(min(values) if world==5 else max(values))
    selector='#case'+str(pick)
    p.locator(selector).evaluate("el=>el.scrollIntoView({block:'center',behavior:'instant'})")
    pos=lambda: p.locator('#acquire').evaluate('e=>e.getBoundingClientRect().top+scrollY')
    before=pos()
    x,y=press(p,selector)
    p.touchscreen.tap(x,y)
    p.wait_for_timeout(100)
    state=save(p)
    assert not errors,errors
    assert (state['done'],state['incidentNo'],state['incidentCharge'])==(goal,1,180), (world, state['done'], state['incidentNo'],state['incidentCharge'])
    assert state['world']==world and not state['victory'] and not p.evaluate('!!window.asked')
    assert p.is_enabled('#acquire') and p.is_disabled(selector)
    assert abs(pos()-before)<=2,(world,before,pos())
    p.reload()
    assert p.is_enabled('#acquire') and p.is_disabled(selector)
    assert (save(p)['incidentNo'],save(p)['incidentCharge'],save(p)['done'])==(1,180,goal)
    p.tap('#acquire')
    state=save(p)
    if world==12:
        assert state['victory'] and p.is_visible('#modelLink')
    else:
        assert state['world']==6 and state['incidentNo']==0 and state['incidentCharge']==180
    assert not errors,errors
    p.close()


if __name__ == '__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--webkit',action='store_true')
    parser.add_argument('--output',type=Path)
    parser.add_argument('archives',type=Path,nargs='*')
    args=parser.parse_args()
    with sync_playwright() as context,TemporaryDirectory() as tmp:
        b=context.webkit.launch() if args.webkit else context.chromium.launch(channel='chrome')
        entries=[ROOT/'index.html']
        for i,archive in enumerate(args.archives):
            entry=Path(tmp)/('game'+str(i)+'.html')
            with ZipFile(archive) as pack:
                entry.write_bytes(pack.read('goagent/index.html'))
            entries.append(entry)
        for entry in entries:
            for world in [5,12]:
                test_acceptance(b,entry.as_uri(),entry!=entries[0],world)
            print('PASS',b.browser_type.name,entry.name,'double tap at station 5 and 12 acceptance', flush=True)
            for size in [(393,852),(320,568),(430,932)]:
                test(b,entry.as_uri(),size,entry!=entries[0],args.output)
                print('PASS',b.browser_type.name,entry.name,size,'wrong, double tap, reload, 49/50 ms, delegate, cap',flush=True)
        b.close()
