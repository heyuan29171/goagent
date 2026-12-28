"""Exercise the Web/TapTap rebirth UI in a mobile, form-restricted iframe."""
import argparse
from pathlib import Path
from zipfile import ZipFile

from playwright.sync_api import expect, sync_playwright

from dialog_test import HOST

ROOT = Path(__file__).resolve().parent
ORIGIN = "https://goagent.test/"
FRAME = """<meta name="viewport" content="width=device-width,initial-scale=1">
<iframe name="game" sandbox="allow-scripts allow-same-origin allow-modals"
  style="position:fixed;inset:0;width:100%;height:100%;border:none" src="/index.html"></iframe>"""
TYPES = {".html": "text/html; charset=utf-8", ".js": "text/javascript",
         ".css": "text/css", ".svg": "image/svg+xml"}

# The first save predates model research. The second has a deployed model
# and puts the rebirth button below the fold on a small phone.
INIT = """
if (self !== parent) {
  const progress = OLD_SAVE ? {version:10,done:1822500000000000} :
    {version:12,done:8310600000000000,epoch:1,distill:1,lastModel:1};
  if (!localStorage['goagent.v1']) localStorage['goagent.v1']=JSON.stringify({
    ...progress,level:3,tier:9,world:12,agent:true,ai:true,rank9:40,tech:10,
    launched:true,victory:true,cash:'12345',savedAt:Date.now()
  });
  window.touches=[];
  document.addEventListener('touchstart', e=>{
    if (e.isTrusted) touches.push(e.target.closest('button')?.id);
  },true);
  // Some engines still allow method=dialog without allow-forms. Simulate
  // an embedding app intercepting form submissions on those engines too.
  window.submits=0;
  document.addEventListener('submit',e=>{submits++;e.preventDefault()},true);
  // In the second case, a missing close notification must not leave the
  // next attempt waiting forever after a button has dismissed the prompt.
  if (!OLD_SAVE) document.addEventListener('close',e=>e.stopImmediatePropagation(),true);
}
"""


def bundle(path):
    """Serve an unmodified checkout, standalone HTML, Web zip or TapTap zip."""
    if path.suffix.lower() == ".zip":
        with ZipFile(path) as z:
            prefix = "goagent/" if "goagent/index.html" in z.namelist() else ""
            return {name[len(prefix):]: z.read(name) for name in z.namelist()
                    if name.startswith(prefix) and "/" not in name[len(prefix):]
                    and Path(name).suffix in TYPES}
    entry = path / "index.html" if path.is_dir() else path
    files = {f.name: f.read_bytes() for f in entry.parent.iterdir()
             if f.suffix.lower() in (".css", ".js", ".svg") and f.is_file()}
    files["index.html"] = entry.read_bytes()
    return files


def check(browser, files, old):
    width, height = (390, 844) if old else (320, 568)
    epoch = 0 if old else 1
    page = browser.new_page(viewport={"width": width, "height": height},
                            is_mobile=True, has_touch=True, device_scale_factor=2)
    page.set_default_timeout(4000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    tap_host = any(b"tapHost" in data for data in files.values())
    page.add_init_script(INIT.replace("OLD_SAVE", "true" if old else "false") +
                         (HOST if tap_host else ""))

    def serve(route):
        url = route.request.url.split("?")[0]
        if url == ORIGIN:
            return route.fulfill(body=FRAME, content_type="text/html; charset=utf-8")
        name = url.removeprefix(ORIGIN)
        if not url.startswith(ORIGIN) or name not in files:
            return route.abort()
        route.fulfill(body=files[name], content_type=TYPES[Path(name).suffix])

    page.route("**/*", serve)
    # Freeze JS timers while sending the two real touches. Slow browser IPC
    # must not turn a double tap into an intentionally delayed confirmation.
    page.clock.install(time="2026-01-01T00:00:00Z")
    page.clock.pause_at("2026-01-01T00:00:10Z")
    page.goto(ORIGIN)
    game = page.frame(name="game")

    def tap(name, disabled=False):
        button = game.locator("#" + name)
        expect(button).to_be_visible()
        if not disabled:
            expect(button).to_be_enabled()
        x, y, hit = button.evaluate("""el=>{
          const r=el.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
          return [x,y,document.elementFromPoint(x,y)?.closest('button')?.id];
        }""")
        assert hit == name, (width, name, x, y, hit)
        page.touchscreen.tap(x, y)

    def open_check():
        # Timers and animation frames are paused until we have checked the 350ms guard.
        # Do not wait for two scroll-animation frames that cannot advance in that window.
        button = game.locator("#rebirth")
        expect(button).to_be_visible()
        button.evaluate("el=>el.scrollIntoView({block:'center',behavior:'instant'})")
        tap("rebirth")
        expect(game.locator("#rebirthCheck")).to_be_visible()

    def unchanged():
        expect(game.locator("#rebirthCheck")).to_be_hidden()
        expect(game.locator("#leaveLab")).to_be_visible()
        assert game.evaluate("""epoch=>{
          const saved=JSON.parse(localStorage['goagent.v1']);
          return saved.epoch===epoch && saved.victory && saved.cash==='12345' &&
            !localStorage['goagent.v1.beforeRebirth'];
        }""", epoch)

    tap("modelLink")
    open_check()
    # A second tap landing on Confirm must not authorize a new universe.
    expect(game.locator("#confirmRebirth")).to_be_disabled()
    tap("confirmRebirth", disabled=True)
    page.clock.run_for(349)
    expect(game.locator("#confirmRebirth")).to_be_disabled()
    page.clock.run_for(1)
    page.clock.resume()
    expect(game.locator("#confirmRebirth")).to_be_enabled()
    game.evaluate("""()=>{
      dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}));
      dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));
    }""")
    tap("cancelRebirth")
    unchanged()
    tap("leaveLab")
    expect(game.locator("#models")).to_be_hidden()
    tap("modelLink")
    open_check()
    page.keyboard.press("Escape")
    unchanged()
    open_check()
    tap("confirmRebirth")
    expect(game.locator("#rebirthCheck")).to_be_hidden()
    game.wait_for_function("n=>JSON.parse(localStorage['goagent.v1']).epoch===n", arg=epoch + 1)
    tap("leaveLab")
    expect(game.locator("#models")).to_be_hidden()
    assert game.evaluate("""()=>['cancelRebirth','confirmRebirth','leaveLab'].every(
      id=>touches.includes(id)) && !submits""")
    page.reload()
    game = page.frame(name="game")
    expect(game.locator("#modelLink")).to_be_visible()
    assert game.evaluate("""epoch=>{
      const saved=JSON.parse(localStorage['goagent.v1']);
      const backup=JSON.parse(localStorage['goagent.v1.beforeRebirth']);
      return backup.victory && backup.epoch===epoch && backup.cash==='12345' &&
        saved.epoch===epoch+1 && !saved.victory && !saved.agent &&
        saved.cash==='0' && saved.distill===epoch;
    }""", epoch)
    assert not errors, errors
    page.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--webkit", action="store_true")
    parser.add_argument("packages", type=Path, nargs="*", default=[ROOT])
    args = parser.parse_args()
    with sync_playwright() as pw:
        browser = pw.webkit.launch() if args.webkit else pw.chromium.launch(channel="chrome")
        for path in args.packages:
            files = bundle(path)
            for old in (True, False):
                check(browser, files, old)
                print("PASS", browser.browser_type.name, path.name, "v10" if old else "v12",
                      "restricted iframe, fast tap, resume, cancel, back, Escape, confirm, reload", flush=True)
        browser.close()
