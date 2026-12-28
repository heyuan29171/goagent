"""Play the first early rebirth on Web and optionally in standalone TapTap archives."""
import argparse
import json
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

from rebirth_touch_test import HOST, ORIGIN, ROOT, TYPES, bundle


def town_goal(tier):
    return 10**tier * min(15, 8 + tier) * (240 + 75 * tier)


# No earlyRebirth property. This is an existing v12 player about to unlock Klaude.
OLD = dict(version=12, epoch=0, ai=True, agent=True, level=3, tier=8, rank0=1,
           rank8=15, factory=4, world=0, done=town_goal(8), cash="900000000000",
           tokens=1000, free=30, worked=2500, reduced=True, savedAt=1230000)
INIT = """
(() => {
  const key='goagent.v1';
  if(sessionStorage.fixture){
    localStorage[key]=sessionStorage.fixture;
    delete sessionStorage.fixture;
  }
  if(!localStorage[key])localStorage[key]=JSON.stringify(%s);
  // Leave animation and dialog timers alone. Only advance the game's two clocks.
  const start=JSON.parse(localStorage[key]).savedAt;
  window.testMs=0;
  performance.now=()=>window.testMs;
  Date.now=()=>start+window.testMs;
})();
""" % json.dumps(OLD)


def saved(page, suffix=""):
    return page.evaluate("suffix=>JSON.parse(localStorage.getItem('goagent.v1'+suffix))", suffix)


def load(page, state):
    # The outgoing document saves on pagehide. Apply the fixture in the new document.
    page.evaluate("data=>sessionStorage.fixture=JSON.stringify(data)", state)
    page.reload()


def online(page, people, seconds):
    before = saved(page)["worked"]
    page.evaluate("window.testMs+=1000")
    # Exercise the game's interval, including its save, without calling tick() ourselves.
    page.wait_for_function("n=>JSON.parse(localStorage['goagent.v1']).worked>n", arg=before)
    actual = saved(page)["worked"] - before
    assert actual == people * seconds, (actual, people, seconds)


def offline(page, ms):
    page.evaluate("""ms=>{
      dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}));
      window.testMs+=ms;
      dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));
    }""", ms)


def check(browser, files):
    page = browser.new_page(viewport={"width": 375, "height": 812}, has_touch=True,
                            is_mobile=True, reduced_motion="reduce", service_workers="block")
    page.set_default_timeout(5000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    tap = any(b"tapHost" in data for data in files.values())
    page.add_init_script(INIT + (HOST if tap else ""))

    def serve(route):
        url = route.request.url.split("?")[0]
        name = url.removeprefix(ORIGIN)
        if not url.startswith(ORIGIN) or name not in files:
            return route.abort()
        route.fulfill(body=files[name], content_type=TYPES[Path(name).suffix])

    def press(selector):
        button = page.locator(selector)
        button.evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})")
        button.tap()

    def samples(count):
        expect(page.locator("#samples")).to_contain_text(f"\u53ef\u7528\u6837\u672c {count}")

    def lab(selector, count=None):
        press(selector)
        expect(page.locator("#models:modal")).to_be_visible()
        if count is not None:
            samples(count)

    def no_rebirth():
        expect(page.locator("#nextUniverse")).to_be_hidden()
        expect(page.locator("#rebirth")).to_be_disabled()

    page.route("**/*", serve)
    page.goto(ORIGIN + "index.html")
    assert not errors, errors
    assert saved(page)["tier"] == 8
    assert page.is_hidden("#modelLink") and page.is_hidden("#nextUniverse")
    press("#acquire")
    old = saved(page)
    assert (old["epoch"], old["tier"], old["rank9"], old["world"]) == (0, 9, 1, 0)
    assert not old["victory"] and old["tokens"] and old["free"] and int(old["cash"])
    lab("#modelLink")
    press("#rebirth")
    expect(page.locator("#rebirthCheck:modal")).to_be_visible()
    press("#cancelRebirth")
    expect(page.locator("#rebirthCheck")).to_be_hidden()
    assert saved(page) == old and saved(page, ".beforeRebirth") is None
    press("#leaveLab")
    press("#projectLink")
    lab("#nextUniverse")
    press("#rebirth")
    expect(page.locator("#rebirthCheck:modal")).to_be_visible()
    press("#confirmRebirth")
    expect(page.locator("#rebirthCheck")).to_be_hidden()
    samples(1)
    no_rebirth()
    fresh = saved(page)
    assert saved(page, ".beforeRebirth") == old
    assert fresh["epoch"] == 1 and fresh["earlyRebirth"] is True
    assert fresh["level"] == 2 and fresh["ai"] and fresh["agent"] and fresh["reduced"]
    assert fresh["rank0"] == fresh["factory"] == 1
    assert fresh["cash"] == "0" and not any(fresh[k] for k in (
        "tokens", "free", "worked", "tier", "rank9", "done", "world", "victory"))
    expect(page.locator("#speed")).to_have_text("10")
    expect(page.locator("#legacy")).to_contain_text("+3%")
    expect(page.locator("#speedLabel")).to_contain_text("×10")
    expect(page.locator("#runtime")).to_have_text("产 10/秒 · 需 10/秒")
    press("#branch-inference button")
    online(page, 1, 10)
    started = saved(page)
    expect(page.locator("#profit")).to_have_text("+18.0")
    assert started["studied"] == 10 and started["cash"] == "90"
    page.reload()
    assert saved(page) == started and saved(page, ".beforeRebirth") == old
    lab("#modelLink", 0)
    offline(page, 1000)
    assert saved(page)["worked"] == saved(page)["studied"] == 15
    assert saved(page)["cash"] == "135"
    offline(page, 9000)
    press("#branch-inference button")
    assert saved(page)["inference"] == 1
    expect(page.locator("#legacy")).to_contain_text("+4%")
    samples(0)

    deployed = saved(page)
    # The stock runs out within a single accelerated second. The HUD must not assume 30 DPS.
    load(page, dict(deployed, rank0=3, tokens=3, cash="0", worked=0))
    expect(page.locator("#speed")).to_have_text("13")
    online(page, 1, 13)
    assert saved(page)["tokens"] == 0 and saved(page)["cash"] == "117"
    expect(page.locator("#speed")).to_have_text("10")
    expect(page.locator("#profit")).to_have_text("+22.8")
    load(page, deployed)

    # One deployed sample. The next two are still earned at Qwin and town launch.
    load(page, dict(saved(page), tier=3, rank3=11, done=town_goal(3),
                    cash="900000000000", tokens=1000))
    lab("#modelLink", 0)
    press("#leaveLab")
    press("#acquire")
    assert saved(page)["tier"] == 4
    lab("#modelLink", 1)
    load(page, dict(saved(page), tier=9, rank9=15, done=town_goal(9)))
    expect(page.locator("#speed")).to_have_text("1560\u4ebf")  # 15 x 10^9 x (1 + .03 + .01) x 10
    lab("#modelLink", 1)
    no_rebirth()
    press("#leaveLab")
    press("#acquire")
    assert saved(page)["world"] == 1 and saved(page)["earlyRebirth"]
    expect(page.locator("#speed")).to_have_text("156\u4ebf")
    lab("#modelLink", 2)
    no_rebirth()
    online(page, 15, 1)
    expect(page.locator("#speedLabel")).not_to_contain_text("×10")
    assert saved(page)["done"] == 15_600_000_000
    offline(page, 2000)
    assert saved(page)["done"] == 31_200_000_000
    page.reload()
    expect(page.locator("#speed")).to_have_text("156\u4ebf")

    load(page, dict(saved(page), world=12, done=37_500_000 * 486_000 * 456))
    expect(page.locator("#speed")).to_have_text("156\u4ebf")
    press("#acquire")
    won = saved(page)
    assert won["victory"] and not won["earlyRebirth"]
    expect(page.locator("#speed")).to_have_text("202.5\u4ebf")  # Full +20% and +15%.
    lab("#nextUniverse", 2)
    expect(page.locator("#legacy")).to_contain_text("+35%")
    expect(page.locator("#rebirth")).to_be_enabled()
    assert saved(page, ".beforeRebirth") == old
    press("#rebirth")
    press("#confirmRebirth")
    expect(page.locator("#rebirthCheck")).to_be_hidden()
    normal = saved(page)
    assert normal["epoch"] == 2 and normal["inference"] == 1
    assert not normal["earlyRebirth"] and not normal["agent"] and not normal["factory"]
    assert saved(page, ".beforeRebirth") == won

    # Ordinary v12 epoch 1 players keep full benefits and never get another shortcut.
    load(page, dict(OLD, epoch=1, tier=9, rank9=15, done=0, inference=1))
    assert saved(page)["epoch"] == 1 and not saved(page).get("earlyRebirth")
    expect(page.locator("#speed")).to_have_text("202.5\u4ebf")
    lab("#modelLink", 1)
    no_rebirth()
    online(page, 15, 1)
    assert saved(page)["done"] == 20_250_000_000
    load(page, dict(OLD, tier=9, rank9=15, world=1, done=0, launched=True))
    assert saved(page)["world"] == 1
    assert page.is_hidden("#modelLink") and page.is_hidden("#nextUniverse")
    assert not errors, errors
    page.close()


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
                  "early rebirth, backup, reload, samples, speed, victory and legacy saves", flush=True)
        browser.close()
