"""Move a save code between isolated mobile profiles. Optional arguments are TapTap zips."""
import argparse
import json
from base64 import b64decode, b64encode
from contextlib import contextmanager
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

from rebirth_touch_test import HOST, ORIGIN, ROOT, TYPES, bundle

KEY = "goagent.v1"
NOW = 1_800_000_000_000
# One deployed model and one in training leave one unreserved sample at world 5.
SOURCE = dict(version=12, savedAt=NOW, level=3, ai=True, agent=True, tier=9,
              world=5, launched=True, factory=4, server=4, farm=4, solar=4,
              tech=10, done=624129440840905, worked=2503537, tokens=217, free=31415,
              cash="9007199254740993123456", rank0=16, rank9=19, epoch=1,
              earlyRebirth=True, distill=1, lastModel=1, training=3, studied=87,
              awayPart=1350, reduced=True)
PREVIOUS = dict(version=12, savedAt=NOW, level=2, ai=True, agent=True, tier=4,
                world=0, rank0=8, rank4=11, factory=3, done=7000, worked=900,
                cash="12345678901234567", reduced=True)
TRUNCATED = '{"version":12, "cash":"12345678901234567","worked":900,'

# Keep dialog timers live, freeze economy and offline clocks, and never touch
# the user's clipboard. Record both the async API and the legacy copy command.
INIT = """
Date.now=()=>%d;
performance.now=()=>0;
window.copies=[];
Object.defineProperty(navigator,'clipboard',{configurable:true,value:{
  writeText:async text=>{copies.push(text)}
}});
document.execCommand=command=>{
  if(command!=='copy')return false;
  copies.push(document.querySelector('#saveCode').value);
  return true;
};
""" % NOW


@contextmanager
def mobile(browser, files, seed=None):
    # storage_state populates only this new context. A reload cannot reapply the seed.
    origins = [] if seed is None else [{
        "origin": ORIGIN.rstrip("/"),
        "localStorage": [{"name": KEY, "value": seed if isinstance(seed, str) else json.dumps(seed)}],
    }]
    context = browser.new_context(storage_state={"cookies": [], "origins": origins},
                                  viewport={"width": 375, "height": 667},
                                  is_mobile=True, has_touch=True, reduced_motion="reduce",
                                  service_workers="block")

    def serve(route):
        url = route.request.url.split("?")[0]
        name = url.removeprefix(ORIGIN)
        if not url.startswith(ORIGIN) or name not in files:
            return route.abort()
        route.fulfill(body=files[name], content_type=TYPES[Path(name).suffix])

    errors = []
    try:
        context.route("**/*", serve)
        tap = any(b"tapHost" in data for data in files.values())
        context.add_init_script(INIT + (HOST if tap else ""))
        page = context.new_page()
        page.set_default_timeout(5000)
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto(ORIGIN + "index.html")
        expect(page.locator("#settings")).to_be_visible()
        yield page
        assert not errors, errors
    finally:
        context.close()


def snapshot(page):
    return page.evaluate("""key=>['','.backup','.beforeImport','.beforeRebirth']
        .map(suffix=>localStorage.getItem(key+suffix))""", KEY)


def open_dialog(page, action):
    if not page.is_visible("#modal"):
        page.tap("#settings")
    page.tap("#" + action)
    dialog = page.locator("#saveDialog")
    expect(dialog).to_be_visible()
    assert dialog.evaluate("el=>el.scrollWidth<=el.clientWidth+1")
    field = dialog.locator("textarea#saveCode")
    expect(field).to_be_visible()
    return field


def export_code(page):
    field = open_dialog(page, "exportSave")
    code = field.input_value()
    assert code.startswith("GA1.") and len(code) > 12
    assert field.evaluate("el=>el.readOnly")
    assert page.evaluate("copies") == []
    page.tap("#copySaveCode")
    assert page.evaluate("copies") == [code]
    page.tap("#closeSaveCode")
    expect(page.locator("#saveDialog")).to_be_hidden()
    return code


def preview(page, code):
    field = page.locator("#saveCode")
    if not field.is_visible():
        field = open_dialog(page, "importSave")
    expect(field).to_be_editable()
    field.fill(code)
    page.tap("#restoreSave")
    expect(page.locator("#cancelImport")).to_be_visible()
    expect(page.locator("#confirmImport")).to_be_visible()
    expect(page.locator("#importWarning")).to_contain_text("\u661f\u9645\u7b2c 5 \u7ad9")


def restore(page, code, seed):
    before = snapshot(page)
    if seed == TRUNCATED:
        assert before[0] == TRUNCATED
        expect(page.locator("#saveWarning")).to_be_visible()
    elif seed is not None:
        old = json.loads(before[0])
        assert all(old[key] == value for key, value in PREVIOUS.items())
        field = open_dialog(page, "importSave")
        # A complete, well-formed code with invalid research must also be rejected.
        invalid = json.loads(b64decode(code[4:], validate=True))
        invalid["training"] = 4
        invalid_code = "GA1." + b64encode(json.dumps(invalid).encode()).decode()
        for bad in ("GA1.invalid$", code[:-8], "GA2." + code[4:], invalid_code):
            field.fill(bad)
            page.tap("#restoreSave")
            expect(page.locator("#confirmImport")).to_be_hidden()
            expect(page.locator("#saveCodeHint")).to_contain_text("\u65e0\u6548")
            expect(field).to_be_editable()
            assert snapshot(page) == before
        preview(page, code)
        assert snapshot(page) == before
        page.tap("#cancelImport")
        expect(page.locator("#confirmImport")).to_be_hidden()
        assert snapshot(page) == before
    else:
        assert before[0] is None or not json.loads(before[0])["agent"]
        assert before[2] is None

    preview(page, code)
    assert snapshot(page) == before
    page.tap("#confirmImport")
    for selector in ("#confirmImport", "#saveDialog", "#modal"):
        expect(page.locator(selector)).to_be_hidden()
    expect(page.locator("#modelLink")).to_be_visible()
    assert page.evaluate("copies") == []
    current = snapshot(page)
    if seed is not None:
        assert current[2] == before[0], "pre-import snapshot differs from the original save"
    restored = json.loads(current[0])
    for key, value in SOURCE.items():
        assert restored[key] == value, (key, restored[key], value)
    page.reload()
    assert json.loads(snapshot(page)[0]) == restored
    assert snapshot(page)[2] == current[2]
    page.tap("#modelLink")
    expect(page.locator("#samples")).to_contain_text("可用样本 1")
    page.tap("#leaveLab")


def check(browser, files):
    with mobile(browser, files, SOURCE) as source:
        code = export_code(source)
    # The source partition has been discarded. Only the exported text crosses over.
    for seed in (PREVIOUS, None, TRUNCATED):
        with mobile(browser, files, seed) as destination:
            restore(destination, code, seed)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--webkit", action="store_true")
    parser.add_argument("archives", type=Path, nargs="*")
    args = parser.parse_args()
    with sync_playwright() as pw:
        browser = pw.webkit.launch() if args.webkit else pw.chromium.launch(channel="chrome")
        for path in [ROOT, *args.archives]:
            check(browser, bundle(path))
            print("PASS", browser.browser_type.name, path.name,
                  "save code, explicit copy, reject, cancel, backup, empty partition, reload and samples",
                  flush=True)
        browser.close()
