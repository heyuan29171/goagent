"""Opening economy. Run with python -B balance.py."""
from dataclasses import dataclass
from fractions import Fraction

PLUGINS = (10, 30, 90)
AI, AGENT, AUTO = 90, 240, 100
PRICE, PACK, PAY = 10, 10, 9
EVERY = 3


@dataclass
class Game:
    cash: int = 0
    level: int = 0
    ai: bool = False
    progress: int = 0
    agent: bool = False
    tokens: int = 0
    auto: bool = False
    enabled: bool = False
    worked: int = 0

    def refill(self):
        if self.enabled and self.tokens == 0:
            self.buy("pack")

    def click(self):
        self.cash += 1 + self.level
        if self.ai:
            self.progress = (self.progress + 1) % EVERY
            if not self.progress:
                self.cash += 1 + self.level
        self.refill()

    def buy(self, item):
        prices = {}
        if self.level < len(PLUGINS):
            prices["plugin"] = PLUGINS[self.level]
        if not self.ai:
            prices["ai"] = AI
        elif not self.agent:
            prices["agent"] = AGENT
        if self.agent:
            prices["pack"] = PRICE
            if self.worked and not self.auto:
                prices["auto"] = AUTO
        if item not in prices or self.cash < prices[item]:
            return False
        self.cash -= prices[item]
        if item == "plugin":
            self.level += 1
        elif item == "pack":
            self.tokens += PACK
        else:
            setattr(self, item, True)
        return True

    def toggle(self):
        if self.auto:
            self.enabled = not self.enabled
            self.refill()

    def second(self):
        if self.agent and self.tokens:
            self.tokens -= 1
            self.cash += PAY
            self.worked += 1
            self.refill()


def opening(level):
    game = Game()
    clicks = 0
    steps = []
    for item in ["plugin"] * level + ["ai", "agent", "pack"]:
        while not game.buy(item):
            game.click()
            clicks += 1
            if clicks > 10000:
                raise ValueError(item)
        steps.append(clicks)
    for elapsed in range(1, 601):
        game.second()
        if game.buy("auto"):
            game.toggle()
            return steps, elapsed, game.cash, game.tokens
        if not game.tokens and not game.buy("pack"):
            raise ValueError("No funds for next pack")
    raise ValueError("Auto upgrade still unavailable")


if __name__ == "__main__":
    assert min(*PLUGINS, AI, AGENT, AUTO, PRICE, PACK, PAY, EVERY) > 0
    net = PAY - Fraction(PRICE, PACK)
    assert net > 0
    print("Net per second:", net)
    for level in range(len(PLUGINS) + 1):
        print(level, "clicks by purchase, seconds to auto, cash, tokens:", opening(level))
    g = Game()
    g.click()
    assert g.cash == 1 and not g.buy("agent") and not g.buy("pack")
    g.cash = AI + AGENT
    assert g.buy("ai") and g.buy("agent") and g.cash == 0
    assert not g.buy("pack") and not g.buy("auto")
    while g.cash < PRICE:
        g.click()
    assert g.buy("pack")
    for _ in range(PACK + 1):
        g.second()
    assert g.worked == PACK and g.tokens == 0
    g.cash = AUTO + PRICE - 1
    assert g.buy("auto") and not g.enabled
    g.toggle()
    assert g.tokens == 0 and g.cash == PRICE - 1
    g.click()
    assert g.tokens == PACK
    initial = g.cash
    for _ in range(3600):
        g.second()
    assert g.cash - initial == PAY * 3600 - PRICE * (3600 // PACK)
    g.toggle()
    for _ in range(PACK + 1):
        g.second()
    assert g.tokens == 0 and not g.enabled
