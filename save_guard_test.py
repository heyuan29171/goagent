"""Test local saves, failures and reopen behavior with a disposable mobile browser."""
import argparse
import json
import re
from contextlib import contextmanager
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

from rebirth_touch_test import HOST, ORIGIN, ROOT, TYPES, bundle

URL = ORIGIN + "index.html"
KEY = "goagent.v1"
OLD = dict(version=12, ai=True, agent=True, level=2, tier=4, rank0=2, rank4=11,
           world=0, factory=3, done=87654, clicks=11, worked=301, savedAt=1800000000000,
           cash="9007199254740993123", tokens=45, free=30, reduced=True, epoch=1, distill=1)
RAW = json.dumps(OLD)
MANUAL_OK = "\u5df2\u624b\u52a8\u4fdd\u5b58"  # Manual save explicitly acknowledged.
# Keep an independent handle to the actual data even when the game cannot read it.
# Only the synthetic origin is routed. No game code or platform storage is imported.
INIT = """
(() => {
  if(location.origin!=='https://goagent.test')return;
  window.testNow=1800000000000;
  Date.now=()=>window.testNow;
  performance.now=()=>0;
  const key='goagent.v1',store=window.localStorage;
  const get=Storage.prototype.getItem,set=Storage.prototype.setItem;
  window.originalSave=suffix=>get.call(store,key+suffix);
  window.writeCount=0;
  window.fault=%s;
  if(window.fault==='denied'){
    Object.defineProperty(window,'localStorage',{get(){
      throw new DOMException('Storage disabled','SecurityError');
    }});
  }
  Storage.prototype.getItem=function(k){
    if(this===store&&k===key&&window.fault==='read')
      throw new DOMException('Reads denied','SecurityError');
    return get.call(this,k);
  };
  Storage.prototype.setItem=function(k,v){
    if(this===store&&k===key){
      ++window.writeCount;
      if(window.fault==='write')throw new DOMException('Full','QuotaExceededError');
      if(window.fault==='drop')return;
    }
    return set.call(this,k,v);
  };
})();
"""


@contextmanager
def session(browser, files, raw, fault="", backup=None):
    # Seed once, before the first navigation. Reloading must never restore the fixture.
    items = [{"name": KEY + suffix, "value": data}
             for suffix, data in (("", raw), (".backup", backup)) if data is not None]
    state = {"cookies": [], "origins": [{"origin": ORIGIN.rstrip("/"),
             "localStorage": items}]}
    context = browser.new_context(storage_state=state, service_workers="block", is_mobile=True,
                                  has_touch=True, viewport={"width": 375, "height": 812},
                                  reduced_motion="reduce")
    context.set_default_timeout(5000)
    errors = []
    context.on("weberror", lambda error: errors.append(str(error.error)))

    def serve(route):
        url = route.request.url.split("?")[0]
        name = url.removeprefix(ORIGIN)
        if not url.startswith(ORIGIN) or name not in files:
            return route.abort()
        route.fulfill(body=files[name], content_type=TYPES[Path(name).suffix])

    tap = any(b"tapHost" in data for data in files.values())
    context.route("**/*", serve)
    context.add_init_script(INIT % json.dumps(fault) + (HOST if tap else ""))
    try:
        page = context.new_page()
        page.goto(URL)
        assert not errors, errors
        yield page
        assert not errors, errors
    finally:
        context.close()


def raw_save(page, suffix=""):
    return page.evaluate("suffix=>window.originalSave(suffix)", suffix)


def warning(page):
    notice = page.locator("#saveWarning")
    expect(notice).to_be_visible()
    expect(notice).to_be_in_viewport(ratio=0.9)
    expect(notice).to_have_text(re.compile(r"\u6682\u505c|\u672a\u6210\u529f|\u65e0\u6cd5|\u5931\u8d25"))


def settings(page):
    page.tap("#settings")
    expect(page.locator("#modal:modal")).to_be_visible()
    status = page.locator("#saveStatus")
    expect(status).to_be_visible()
    expect(status).to_have_text(re.compile(r"\S"))
    return status


def blocked(browser, files, raw, fault):
    with session(browser, files, raw, fault) as page:
        assert raw_save(page) == raw, (fault, "startup")
        warning(page)
        page.tap("#quickCode")
        status = settings(page)
        expect(status).to_have_text(page.locator("#saveWarning").text_content().rstrip(" \u203a"))
        if page.is_enabled("#saveNow"):
            page.tap("#saveNow")
            expect(status).not_to_contain_text(MANUAL_OK)
        assert raw_save(page) == raw, (fault, "manual")
        if fault in ("", "read", "denied"):
            assert page.evaluate("window.writeCount") == 0, fault
            assert raw_save(page, ".backup") is None
        page.reload()
        assert raw_save(page) == raw, (fault, "reload")
        warning(page)


def valid(browser, files):
    with session(browser, files, RAW) as page:
        current = json.loads(raw_save(page))
        assert all(current[k] == v for k, v in OLD.items())
        expect(page.locator("#saveWarning")).to_be_hidden()
        page.tap("#quickCode")
        status = settings(page)
        writes = page.evaluate("window.writeCount")
        page.tap("#saveNow")
        assert page.evaluate("window.writeCount") > writes
        expect(status).to_contain_text(MANUAL_OK)
        changed = json.loads(raw_save(page))
        assert changed["clicks"] == OLD["clicks"] + 1 and int(changed["cash"]) > int(OLD["cash"])
        assert json.loads(raw_save(page, ".backup")) == changed
        page.reload()
        assert json.loads(raw_save(page)) == changed
        expect(page.locator("#saveWarning")).to_be_hidden()
        # Close the WebView and create another in the same browser storage partition.
        context = page.context
        page.close()
        reopened = context.new_page()
        reopened.goto(URL)
        expect(reopened.locator("#modelLink")).to_be_visible()
        assert json.loads(raw_save(reopened)) == changed


def retry(browser, files):
    with session(browser, files, RAW) as page:
        initial = raw_save(page)
        page.evaluate("window.fault='write'")
        page.tap("#quickCode")
        warning(page)
        assert raw_save(page) == initial
        status = settings(page)
        page.evaluate("window.fault=''")
        page.tap("#saveNow")
        expect(status).to_contain_text(MANUAL_OK)
        expect(page.locator("#saveWarning")).to_be_hidden()
        saved = json.loads(raw_save(page))
        assert saved["clicks"] == OLD["clicks"] + 1
        assert json.loads(raw_save(page, ".backup")) == saved
        page.reload()
        assert json.loads(raw_save(page)) == saved


def recover(browser, files, raw):
    with session(browser, files, raw, backup=RAW) as page:
        expect(page.locator("#modelLink")).to_be_visible()
        expect(settings(page)).to_contain_text("\u627e\u56de\u8fdb\u5ea6")
        restored = json.loads(raw_save(page))
        assert all(restored[k] == v for k, v in OLD.items())
        if raw is not None:
            assert raw_save(page, ".unreadable") == raw
        page.reload()
        assert json.loads(raw_save(page)) == restored


def stale_window(browser, files):
    with session(browser, files, RAW) as old:
        newer = old.context.new_page()
        newer.goto(URL)
        newer.evaluate("window.testNow+=200")
        newer.tap("#quickCode")
        settings(newer)
        newer.tap("#saveNow")
        latest = json.loads(raw_save(newer))
        assert latest["clicks"] == OLD["clicks"] + 1
        # A later pagehide timestamp must not make stale in-memory progress newer.
        old.evaluate("""()=>{
          window.testNow+=400;
          dispatchEvent(new PageTransitionEvent("pagehide",{persisted:true}));
        }""")
        expect(old.locator("#saveWarning")).to_be_visible()
        assert json.loads(raw_save(newer)) == latest
        old.close()
        assert json.loads(raw_save(newer)) == latest
        assert json.loads(raw_save(newer, ".backup")) == latest


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--webkit", action="store_true")
    parser.add_argument("archives", type=Path, nargs="*")
    args = parser.parse_args()
    with sync_playwright() as pw:
        browser = pw.webkit.launch() if args.webkit else pw.chromium.launch(channel="chrome")
        for path in [ROOT, *args.archives]:
            files = bundle(path)
            valid(browser, files)
            print("PASS", browser.browser_type.name, path.name, "v12, manual save, reload, reopen", flush=True)
            retry(browser, files)
            recover(browser, files, None)
            recover(browser, files, '{"version":12,')
            stale_window(browser, files)
            print("PASS", browser.browser_type.name, path.name, "retry, backup recovery and stale pagehide", flush=True)
            for case, raw, fault in [
                ("truncated JSON", '{"version":12,"cash":', ""),
                ("empty entry", "", ""),
                ("JSON null", "null", ""),
                ("JSON array", "[]", ""),
                ("invalid state", json.dumps(dict(OLD, tier=99)), ""),
                ("denied read", RAW, "read"),
                ("storage disabled", RAW, "denied"),
                ("quota exceeded", RAW, "write"),
                ("ignored write", RAW, "drop"),
            ]:
                blocked(browser, files, raw, fault)
                print("PASS", browser.browser_type.name, path.name, case, flush=True)
        browser.close()
