"""Tap each dialog in a live viewport. A native menu is above even modal DOM nodes."""
import argparse
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).parent
SEED="""performance.now=()=>0;Date.now=()=>1230000;
localStorage['goagent.v1']=JSON.stringify({version:12,epoch:1,rank0:24,rank9:40,world:2,
  tech:4,tier:9,ai:true,agent:true,launched:true,factory:4,worked:8000,restored:0,
  start1:20,start2:120,start3:200,start4:500,start5:600,start6:1800,start7:2400,
  start8:2900,start9:4400,start10:5000,start11:7200,savedAt:1230000,cash:"12345678901234"});"""
HOST="""window.nativeBox=(y,left=false)=>({top:y,bottom:y+32,left:left?12:innerWidth-93,
  right:left?93:innerWidth-12,width:81,height:32});
window.menu=window.nativeBox(72);
window.tap={getMenuButtonBoundingClientRect:()=>window.menu,
  onMenuButtonBoundingClientRectWeightChange(cb){window.moveMenu=cb}};
"""
BOUNDARY="""([sel,box])=>{
  const el=document.querySelector(sel),r=el.getBoundingClientRect();
  const x=r.left+r.width/2,y=r.top+r.height/2;
  if(!el.contains(document.elementFromPoint(x,y)))return ['not tappable',x,y];
  if(r.top < -1||r.bottom>innerHeight+1||r.left < -1||r.right>innerWidth+1)
    return ['out of bounds',r.toJSON()];
  if(box&&r.bottom>box.top&&r.top<box.bottom&&r.left<box.right&&r.right>box.left)
    return ['under native menu',r.toJSON(),box];
  return null;
}"""


def safe(p,sel,box):
    issue=p.evaluate(BOUNDARY,[sel,box])
    assert issue is None,(p.viewport_size,sel,issue)


def settle(p):
    p.evaluate('()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(1))))')


def check(browser,url,tap):
    p=browser.new_page(viewport={'width':393,'height':852},is_mobile=True,has_touch=True,reduced_motion='reduce')
    p.set_default_timeout(4500)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.add_init_script(SEED+(HOST if tap else ''))
    p.goto(url)
    for width,height in [(393,852),(320,568),(375,667),(360,640),(430,932),(568,320),(667,375),(844,390),(852,393),(1366,768)]:
        p.set_viewport_size({'width':width,'height':height})
        if tap:
            p.evaluate('menu=nativeBox(72);moveMenu(menu)')
        settle(p)
        box=p.evaluate('menu') if tap else None
        for button,dialog,close in [
            ('#settings','#modal','#close'),('#viewCode','#viewer','#exitViewer'),
            ('#modelLink','#models','#leaveLab')
        ]:
            p.evaluate("scrollTo({top:0,behavior:'instant'})")
            safe(p,button,box)
            p.tap(button)
            assert p.is_visible(dialog)
            assert p.locator(dialog).evaluate("d=>d.scrollWidth<=d.clientWidth+1"),(width,dialog)
            safe(p,close,box)
            if dialog=='#viewer':
                for s in ['#jump','#earlier','#later','#runCode']:
                    safe(p,s,box)
                p.locator('#listing').evaluate('e=>e.scrollLeft=1000')
                p.tap('#earlier')
                assert p.locator('#listing').evaluate('e=>e.scrollLeft===0')
                p.tap('#later')
                p.select_option('#jump', index=5)
                # Measure a glyph inside the target line. At the initial character
                # WebKit can also report a second box for the preceding newline.
                offset=p.locator('#listing').evaluate("""el=>{
                  const node=el.firstChild, start=node.data.indexOf('601  ');
                  if(start<0)return -1;
                  const range=document.createRange();
                  range.setStart(node,start+1);range.setEnd(node,start+2);
                  const text=range.getBoundingClientRect(),box=el.getBoundingClientRect();
                  return Math.min(text.top-box.top,box.bottom-text.bottom);
                }""")
                assert offset>=0,(width,height,'selected line clipped',offset)
                p.tap('#runCode')
                assert p.inner_text('#consoleOut')
                assert p.locator('#consoleOut').evaluate("el=>el.getBoundingClientRect().height>=48")
                p.locator('#listing').evaluate('e=>e.scrollLeft=1000')
                p.tap(close)
                p.tap(button)
                assert p.locator('#listing').evaluate('e=>e.scrollLeft===0')
            if dialog=='#models':
                p.evaluate("document.querySelector('#models').scrollTop=9999")
                safe(p,close,box)
            p.tap(close)
            assert not p.is_visible(dialog)
    if tap:
        # The old portrait measurement is outside the new viewport until the host refreshes it.
        p.set_viewport_size({'width':393,'height':852})
        p.evaluate('menu=nativeBox(755);moveMenu(menu)')
        settle(p)
        assert p.evaluate("document.querySelector('#dock').getBoundingClientRect().bottom<755")
        p.set_viewport_size({'width':812,'height':375})
        settle(p)
        assert p.evaluate("document.querySelector('#dock').getBoundingClientRect().bottom===innerHeight")
        p.set_viewport_size({'width':393,'height':852})
        p.evaluate('menu=nativeBox(72);moveMenu(menu);scrollTo(0,0)')
        p.tap('#viewCode')
        for top,left in [(58,True),(100,False),(223,False),(370,True),(680,False),(795,True),(72,False)]:
            p.evaluate("args=>{menu=nativeBox(...args);moveMenu(menu)}",[top,left])
            settle(p)
            safe(p,'#exitViewer',p.evaluate('menu'))
            safe(p,'#jump',p.evaluate('menu'))
        p.tap('#exitViewer')
    assert not errors,errors
    p.close()


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--webkit',action='store_true')
    parser.add_argument('packages',nargs='*')
    args=parser.parse_args()
    with TemporaryDirectory() as tmp,sync_playwright() as w:
        browser=w.webkit.launch() if args.webkit else w.chromium.launch(channel='chrome')
        check(browser,(ROOT/'index.html').resolve().as_uri(),False)
        print('PASS: settings, code viewer and models in ten viewports',flush=True)
        for package in args.packages:
            f=Path(tmp)/Path(package).with_suffix('.html').name
            f.write_bytes(ZipFile(package).read('goagent/index.html'))
            check(browser,f.as_uri(),True)
            print('PASS: drag, rotate, close and run in',Path(package).name,flush=True)
        browser.close()
