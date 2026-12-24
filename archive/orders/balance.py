"""Reproduce the two opening schedules using only the Python standard library."""
from fractions import Fraction
from math import lcm
from typing import NamedTuple


class Job(NamedTuple):
    manual: int
    pay: int
    automatic: int
    build: int


book = Job(5, 5, 10, 20)
cafe = Job(10, 16, 20, 30)
museum = Job(20, 40, 40, 45)
hire, slot, review = 60, 120, 60


def income(job, seconds):
    return max(0, seconds) // job.automatic * job.pay


def route(script_first):
    # Finish three book orders, optionally write the script, then do
    # at least three cafe orders. Hire as soon as both conditions hold.
    start = 3 * book.manual
    book_ready = start + book.build if script_first else None
    cafe_start = book_ready if script_first else start
    count = 3
    while True:
        hired = cafe_start + count * cafe.manual
        base = 3 * book.pay + count * cafe.pay
        if base + (income(book, hired - book_ready) if script_first else 0) >= hire:
            break
        count += 1

    # One agent takes museum orders, the other writes missing scripts.
    cafe_ready = hired + cafe.build
    if not script_first:
        book_ready = cafe_ready + book.build
    first, second = sorted([(book_ready, book), (cafe_ready, cafe)], key=lambda p: p[0])
    ready, running = first
    second_ready, waiting = second
    for t in range(hired, hired + 3601):
        orders = (t - hired) // museum.manual
        cash = base - hire + orders * museum.pay + income(running, t - ready)
        if cash >= slot:
            break
    else:
        raise ValueError("Second slot still unaffordable after one hour")
    online = max(t, second_ready)
    # Stop taking museum orders once both scripts run and 3 orders are done.
    stop = max(3, (online - hired + museum.manual - 1) // museum.manual)
    begin = hired + stop * museum.manual
    earned = sum(income(j, begin + review - s) - income(j, begin - s)
                 for s, j in [(ready, running), (online, waiting)])
    return hired, t, begin, begin + review, earned


if __name__ == "__main__":
    jobs = (book, cafe, museum)
    assert all(min(job) > 0 for job in jobs) and min(hire, slot, review) > 0
    period = lcm(book.automatic, cafe.automatic)
    print("Review income range by starting phase:",
          sum(income(j, review) for j in (book, cafe)),
          sum(income(j, review + j.automatic - 1) for j in (book, cafe)))
    print("Common cycle (s):", period)
    for job in jobs:
        rate = Fraction(job.pay, job.automatic)
        cost = job.build * Fraction(job.pay, job.manual)
        print(job, "coins/min", rate * 60, "continuous payback after build (s)", cost / rate)
    print("hire, buy slot, start review, finish, review income")
    for early in (False, True):
        print("script first" if early else "hire first", route(early))
    print("Max coins/min with two agents and two distinct scripts:",
          60 * (2 * max(Fraction(j.pay, j.manual) for j in jobs)
                + sum(sorted(Fraction(j.pay, j.automatic) for j in jobs)[-2:])))
    assert review % period == 0, "Review income depends on starting phase"
    assert route(False) == (45, 105, 105, 165, 78)
    assert route(True) == (65, 115, 125, 185, 78)
