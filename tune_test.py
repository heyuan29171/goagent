"""Check the town and space fine-tune gates on Web and optional TapTap ZIPs.

Run python -B tune_test.py [path/to/GoAgent-video.zip ...]. Use only DOM actions
and the on-device save, including when the game is wrapped in a host closure.
"""
import json
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
from zipfile import ZipFile

from playwright.sync_api import sync_playwright


def start(browser, url, tap, **state):
    page = browser.new_page(viewport={"width": 375, "height": 812}, is_mobile=True,
                            has_touch=True, reduced_motion="reduce")
    page.set_default_timeout(6000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    seed = dict(version=12, ai=True, agent=True, level=3, rank0=8, tier=1, rank1=5,
                world=0, factory=1, free=59, tokens=24, cash="2500", savedAt=1_000_000)
    if tap:
        seed["trial"] = 9  # Subset of the 24 reserved tokens.
    seed.update(state)
    page.add_init_script("""
        window.testTime=0;
        performance.now=()=>window.testTime;
        Date.now=()=>1000000;
        if(!localStorage.getItem('goagent.v1'))
            localStorage.setItem('goagent.v1',JSON.stringify(%s));
    """ % json.dumps(seed) + ("window.tap={};" if tap else ""))
    page.goto(url)
    page.tap("#deskLink")
    page.wait_for_selector("#techLevel")
    return page, errors


def saved(page):
    return page.evaluate("JSON.parse(localStorage.getItem('goagent.v1'))")


def pay(page, price, level):
    before = saved(page)
    btn = page.locator("#train")
    assert btn.is_enabled() and f"{price} Token" in btn.inner_text(), btn.inner_text()
    btn.tap()
    btn.evaluate("el=>{for(let i=0;i<10;i++)el.click()}")
    after = saved(page)
    assert after["tech"] == level and after["free"] == before["free"] - price
    for key in ("cash", "tokens", "trial"):
        assert after.get(key) == before.get(key), key
    assert btn.is_disabled() and "Token" not in btn.inner_text()
    assert "星际" in page.inner_text("#tuneHint")
    assert f"Lv.{level}" in page.inner_text("#techLevel")


def check(browser, url, tap):
    p, errors = start(browser, url, tap)
    assert p.inner_text("#stock") == "83 Token"
    assert p.is_disabled("#train")
    hint = p.inner_text("#tuneHint")
    assert "59" in hint and "60" in hint and "还差 1" in hint, hint
    source = p.inner_text("#tuneSource")
    assert "手购" in source and ("试用" in source) == tap, source
    p.locator("#train").evaluate("el=>el.click()")
    assert saved(p)["tech"] == 0 and saved(p)["free"] == 59
    # One real production tick. Agent work consumes the purchased stock first.
    p.evaluate("window.testTime=1000")
    p.wait_for_function("JSON.parse(localStorage.getItem('goagent.v1')).free===60")
    assert saved(p)["tokens"] == 19 and saved(p).get("trial", 0) == (9 if tap else 0)
    rate = int(p.inner_text("#quickPay"))
    pay(p, 60, 1)
    assert int(p.inner_text("#quickPay")) == rate*2
    assert p.inner_text("#speed") == "60"
    p.reload()
    p.tap("#deskLink")
    assert p.is_disabled("#train") and saved(p)["tech"] == 1 and saved(p)["free"] == 0
    assert not errors, errors
    p.close()

    # Even with both prices in stock, a real town launch is needed for level two.
    p, errors = start(browser, url, tap, tier=9, rank9=15, factory=4, free=180)
    pay(p, 60, 1)
    p.evaluate("window.testTime=2000000")
    p.wait_for_selector("#acquire:enabled")
    p.tap("#projectLink")
    p.tap("#acquire")
    assert saved(p)["world"] == 1 and saved(p)["tech"] == 1
    p.tap("#deskLink")
    pay(p, 120, 2)
    p.reload()
    assert saved(p)["world"] == 1 and saved(p)["tech"] == 2
    assert not errors, errors
    p.close()


if __name__ == "__main__":
    with sync_playwright() as w:
        browser = w.chromium.launch(channel="chrome")
        check(browser, Path(__file__).with_name("index.html").resolve().as_uri(), False)
        print("PASS: Web fine-tuning, mixed stock, double taps, reload and town launch", flush=True)
        for name in sys.argv[1:]:
            with TemporaryDirectory() as folder, ZipFile(name) as pack:
                entry = Path(folder) / "index.html"
                entry.write_bytes(pack.read("goagent/index.html"))
                check(browser, entry.as_uri(), True)
                print("PASS:", Path(name).name, flush=True)
        browser.close()
