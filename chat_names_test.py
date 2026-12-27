"""Check the actual chat panel on new unlocks and after loading an old save."""
from pathlib import Path

from playwright.sync_api import Error, sync_playwright


with sync_playwright() as pw:
    try:
        browser = pw.chromium.launch(channel="msedge")
    except Error:
        browser = pw.chromium.launch(channel="chrome")
    page = browser.new_page(viewport={"width": 320, "height": 568}, reduced_motion="reduce")
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(Path(__file__).with_name("index.html").resolve().as_uri())
    models = page.evaluate("projects.map(p => p[1])")
    tools = page.evaluate("toolNames")
    worlds = page.evaluate("worlds.length")
    assert len(models) == len(tools) == 10

    def current():
        return page.evaluate("""() => [
          $("topic").textContent, $("dialogue").textContent, $("chatPosition").textContent,
          $("dialogue").scrollWidth <= $("dialogue").clientWidth
        ]""")

    messages = []

    def unlock(**state):
        page.evaluate("s => { Object.assign(g, s); draw() }", state)
        topic, text, position, fits = current()
        messages.append((topic, text))
        assert position == f"{len(messages)} / {len(messages)}", (topic, position)
        assert fits and text and topic, (topic, text)
        return [line.split("\u3000", 1)[0] for line in text.splitlines()]

    unlock()
    unlock(clicks=1)
    assert unlock(ai=True) == ["TRAY", "\u6211", "TRAY"]
    unlock(agent=True, rank0=1)
    unlock(worked=1)
    unlock(factory=1)
    # Speaker order varies by project. Some models have two lines.
    for tier, cast in enumerate([
        [1, "\u6211"], [2, "\u6211"], [3, "\u6211"], ["\u4e91\u7aef\u540c\u4e8b", 4], [5, "\u8d22\u52a1"],
        ["\u6211", 6], [7, "\u6211", 7], ["\u6674\u5929", 8], [9, "\u6211", 9],
    ], 1):
        speakers = unlock(tier=tier, **{f"rank{tier}": 1})
        expected = [models[n] if isinstance(n, int) else n for n in cast]
        assert speakers == expected, (tools[tier], messages[-1][0], speakers, expected)
    for world in range(1, worlds + 1):
        unlock(world=world, launched=True)
    unlock(victory=True)
    assert len(messages) == page.evaluate("banter.length")

    # An older save contains progress only. Its history should match a fresh run.
    page.evaluate("""() => {
      pauseGame();
      localStorage.setItem(saveKey, JSON.stringify({
        version: 11, ai: true, agent: true, tier: 9, world: worlds.length,
        launched: true, victory: true, rank9: 15, savedAt: Date.now()
      }));
    }""")
    page.reload()
    for i in reversed(range(len(messages))):
        topic, text, position, fits = current()
        assert (topic, text) == messages[i] and fits, (i, topic, text)
        assert position == f"{i + 1} / {len(messages)}"
        if i:
            page.evaluate("$('history').click()")
    assert page.is_disabled("#history")
    page.evaluate("$('chatLatest').click()")
    assert tuple(current()[:2]) == messages[-1] and page.is_disabled("#chatNext")
    assert not errors, errors
    browser.close()
    print(f"PASS: {len(messages)} unlocks, {len(models)-1} project casts, "
          f"{len(messages)} messages from legacy save at 320px")
