"""Check phone layout using the shared entry or real standalone TapTap archives."""
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile
import sys
from playwright.sync_api import sync_playwright

# Agent 5, project 5. Resume after 22 seconds to show the offline result and the level's chat.
SEED = """Date.now=()=>1230000;performance.now=()=>0;
localStorage.setItem('goagent.v1',JSON.stringify({version:12,ai:true,agent:true,level:3,
  rank0:29,rank1:32,rank2:30,rank3:30,rank4:10,rank5:15,tech:1,cli:true,workers:true,
  gateway:true,tier:5,world:0,free:32000,tokens:0,factory:4,server:4,cash:"491000000",
  savedAt:1208000,worked:1584,start5:1000}));"""


def check_late(browser,url,tap):
    p=browser.new_page(viewport={"width":390,"height":700},is_mobile=True,has_touch=True,
                       reduced_motion="reduce")
    p.add_init_script(SEED+"""
      const saved=JSON.parse(localStorage["goagent.v1"]);
      Object.assign(saved,{epoch:6,distill:6,quant:6,inference:5,tier:9,rank9:40,world:12,
        tech:10,done:10,tickets:15,free:1199,launched:true,cash:'987654321012345678901234567890'});
      localStorage["goagent.v1"]=JSON.stringify(saved);
    """+("window.tap={};" if tap else ""))
    p.goto(url)
    for width in [280,300,319,320,350,375,393,430,520,521,660,768,850,851,1366]:
        p.set_viewport_size({"width":width,"height":700})
        issues=p.evaluate("""()=>{
          const problems=[],box=s=>document.querySelector(s).getBoundingClientRect();
          const e=box('#code'),label=box('.cta');
          if(label.left<e.left||label.right>e.right)problems.push('clipped pay');
          for(const el of document.querySelectorAll('#dock button,#quickPay,#quickLabel,#settings,#viewCode')){
            const r=el.getBoundingClientRect();
            if(!r.width)continue;
            if(r.left<-.5||r.right>innerWidth+.5||el.scrollWidth>el.clientWidth+1)problems.push(el.id);
          }
          if(document.documentElement.scrollWidth>innerWidth+1)problems.push("page overflow");
          if(window.tap&&box("#settings").right>innerWidth-96)problems.push("menu");
          return problems
        }""")
        assert not issues,(width,issues)
    p.close()


def check(browser, url, tap):
    p=browser.new_page(viewport={"width":393,"height":852},is_mobile=True,has_touch=True,
                       reduced_motion="reduce")
    p.set_default_timeout(5000)
    errors=[]
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.add_init_script(SEED+("window.tap={};" if tap else ""))
    p.goto(url)
    assert p.inner_text("#chatPosition")=="11 / 11"
    assert p.inner_text("#dialogue").startswith("DeepPeek"),p.inner_text("#dialogue")
    assert p.is_visible("#awayResult") and "+" in p.inner_text("#awayPay")
    assert ("金币" if tap else "元") in p.inner_text("#awayPay")
    for width in (320,344,360,375,390,393,414,430,520,768,820,1024,1366):
        p.set_viewport_size({"width":width,"height":852})
        issues=p.evaluate("""()=>{
          const bad=[],rect=id=>document.querySelector(id).getBoundingClientRect();
          const code=rect('#code'), room=rect('#scene'), text=rect('#source'), cta=rect('.cta');
          if(Math.abs(code.left+code.right-room.left-room.right)>1)bad.push('monitor not centered');
          if(Math.abs(code.width/(document.querySelector('#scene').clientWidth)-.664)>.003)bad.push('screen width');
          if(text.bottom>cta.top+1||cta.right>code.right||cta.left<code.left)bad.push(['editor lines',text.bottom,cta.top]);
          for(const s of ['#awayWork','#awayPay','#awayResult','#settings','#viewCode']){
            const e=document.querySelector(s);
            if(e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+1)bad.push(s);
          }
          const a=rect('#awayPay'), b=rect('#awayResult > span:last-child');
          if(a.height>25||b.left<a.right-1||b.bottom>rect('#awayResult').bottom)bad.push('offline overflow');
          if(document.documentElement.scrollWidth>innerWidth)bad.push('page width');
          return bad;
        }""")
        assert not issues,(width,issues)
    p.set_viewport_size({"width":393,"height":852})
    p.tap("#awayResult")
    assert not p.is_visible("#awayResult")
    p.tap("#settings")
    p.tap("#close")
    p.tap(".cta")
    assert p.evaluate("JSON.parse(localStorage.getItem('goagent.v1')).clicks===1")
    p.tap("#viewCode")
    assert p.is_visible("#viewer")
    p.tap("#exitViewer")
    if not tap:
        p.evaluate("""()=>{Object.assign(g,{start5:1000,worked:1809,clicks:0,bonus:0});drawSource()}""")
        assert "return len(set(credits))" in p.inner_text('#source')
        assert p.evaluate("""()=>{
          const row=document.querySelector('#source .previewLine');
          return row.scrollWidth<=row.clientWidth+1;
        }""")
        assert p.evaluate("""()=>{
          let large=0;
          for(let n=1000;n<1100;n++){
            g.worked=n;drawSource();
            for (const row of document.querySelectorAll('#source .previewLine')){
              if (row.scrollWidth<=row.clientWidth+1)continue;
              if (getComputedStyle(row).textOverflow!=='ellipsis')return false;
              row.scrollLeft=1000;
              if(row.scrollLeft<1)return false;
              large++;
            }
          }
          return large>0;
        }""")
    assert not errors,errors
    p.close()
    check_late(browser,url,tap)


with TemporaryDirectory() as tmp,sync_playwright() as w:
    b=w.chromium.launch(channel='chrome')
    check(b,Path(__file__).with_name('index.html').resolve().as_uri(),False)
    print("PASS: 13 desk and 15 endgame widths, code, controls, offline amount and project 5 chat")
    for name in sys.argv[1:]:
        with ZipFile(name) as z:
            f=Path(tmp)/Path(name).with_suffix('.html').name
            f.write_bytes(z.read("goagent/index.html"))
        check(b,f.as_uri(),True)
        print('PASS:',Path(name).name)
    b.close()
