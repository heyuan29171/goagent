"""Exercise the actual viewport on Chrome mobile. Optional argument is a built HTML path."""
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile
import sys
from playwright.sync_api import sync_playwright

def check(browser, url, width, control=False):
    page=browser.new_page(viewport={'width':width,'height':740},is_mobile=True,has_touch=True,device_scale_factor=2)
    page.set_default_timeout(6000)
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.goto(url)
    page.wait_for_selector('#quickCode')
    scale=lambda: page.evaluate('visualViewport.scale')
    client=page.context.new_cdp_session(page)
    def pinch(factor):
        def touch(event,dist=0):
            points=[dict(id=i,x=width//2+side*dist,y=330) for i,side in enumerate([-1,1])] if dist else []
            client.send('Input.dispatchTouchEvent',dict(type=event,touchPoints=points))
        page.wait_for_timeout(120)
        start=55 if factor>1 else 122
        touch('touchStart',start)
        for step in range(1,13):
            touch('touchMove',int(start*(1+(factor-1)*step/12)))
            page.wait_for_timeout(20)
        touch('touchEnd')
        page.wait_for_timeout(250)
    assert scale()==1
    if control:
        pinch(1.6)
        assert scale()>1.1,scale()
        page.close()
        return
    button=page.locator('#quickCode')
    for _ in range(6):
        button.tap()
        page.wait_for_timeout(68)
    assert page.inner_text('#cash')=='6'
    assert scale()==1
    for amount in [1.6,0.6]:
        pinch(amount)
        assert scale()==1,scale()
    for step in range(12):
        finger=dict(id=0,x=width//2,y=510-18*step)
        client.send('Input.dispatchTouchEvent',dict(type='touchMove' if step else 'touchStart',touchPoints=[finger]))
        page.wait_for_timeout(28)
    page.wait_for_timeout(180)
    client.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
    page.wait_for_function('scrollY>20')
    assert scale()==1
    page.evaluate("window.scrollTo(0,0)")
    page.tap('#settings')
    pinch(1.6)
    assert scale()==1
    assert page.evaluate("""()=>['gesturestart','gesturechange'].every(name=>
      !document.dispatchEvent(new Event(name,{bubbles:true,cancelable:true})))""")
    assert page.evaluate("""()=>document.dispatchEvent(new WheelEvent('wheel',{ctrlKey:true,cancelable:true}))""")
    assert not errors,errors
    page.close()
    print('PASS: fast taps, pinch, one-finger scroll, modal, Ctrl+wheel',width)

with TemporaryDirectory() as tmp,sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chrome')
    sample=Path(tmp)/'control.html'
    sample.write_text('<meta name="viewport" content="width=device-width,initial-scale=1"><button id="quickCode">control</button>')
    check(browser,sample.as_uri(),390,True)
    entry=Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).with_name('index.html')
    if entry.suffix=='.zip':
        with ZipFile(entry) as pack:
            pack.extractall(tmp)
        entry=Path(tmp)/'goagent/index.html'
    for width in [320,390,768]:
        check(browser,entry.resolve().as_uri(),width)
    browser.close()
