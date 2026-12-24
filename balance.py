"""Opening economy. Run with python -B balance.py."""
from dataclasses import dataclass
from fractions import Fraction

PLUGINS = (10, 30, 90)
AI, AGENT, FACTORY = 90, 240, 60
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
    factory: bool = False
    worked: int = 0

    def click(self):
        self.cash += 1 + self.level
        if self.ai:
            self.progress = (self.progress + 1) % EVERY
            if not self.progress:
                self.cash += 1 + self.level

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
            if not self.factory:
                prices["factory"] = FACTORY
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

    def second(self):
        if self.agent and (self.factory or self.tokens):
            if not self.factory:
                self.tokens -= 1
            self.cash += PAY
            self.worked += 1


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
        if game.buy("factory"):
            return steps, elapsed, game.cash, game.tokens
        if not game.tokens:
            raise ValueError("The first pack cannot finance production")


if __name__ == "__main__":
    assert PAY - Fraction(PRICE, PACK) == 8
    for level in range(len(PLUGINS) + 1):
        print(level, "clicks, seconds to production, cash, tokens:", opening(level))
    assert opening(2) == ([10, 25, 55, 115, 118], 7, 5, 3)
    g = Game(cash=1000, agent=True, tokens=1)
    for _ in range(60):
        g.second()
    assert (g.cash, g.worked, g.tokens) == (1009, 1, 0)
    assert g.buy("factory")
    g.second()
    assert (g.cash, g.worked, g.tokens) == (958, 2, 0)
