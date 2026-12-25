/* R9. An invented warehouse, played event by event. */
Store.files["dock.py"] = String.raw`"""Helpers of lesson R9: a small warehouse from 5:00 to 14:00, played event by event. All numbers are invented. Times are in hours."""
import heapq
import numpy as np


def rate(t):
    """trucks per hour at the time t: a rush around 9:00"""
    return 3 + 10 * np.exp(-(t - 9) ** 2 / 5.77)


def arrivals(rng):
    """thinning: throw too many trucks (13 an hour), and keep each one with the chance rate / 13"""
    t, times = 5.0, []
    while True:
        t += rng.exponential(1 / 13)
        if t > 14:
            return np.array(times)
        if rng.random() < rate(t) / 13:
            times.append(t)


def play(seed, doors=8, forklifts=5, papers=10):
    """One day. A truck needs a door, then a forklift for the unloading, then papers (minutes) while it still blocks the door.
    Returns for each truck: hours in the yard, wait for a door, wait for a forklift. And the time when the last one leaves."""
    a, b, c = (np.random.default_rng([seed, k]) for k in range(3))        # three streams: arrivals, unloading, papers
    come = arrivals(a)
    unload = b.gamma(4, 25 / 4, 400)[:len(come)] / 60                     # 25 minutes on average
    write = c.exponential(1, 400)[:len(come)] * papers / 60
    events = [(t, "arrive", i) for i, t in enumerate(come)]
    heapq.heapify(events)
    yard, inside = [], []                                                 # waiting for a door, waiting for a forklift
    at_door, start, end = (np.zeros(len(come)) for _ in range(3))
    while events:
        now, what, i = heapq.heappop(events)                              # the clock jumps to the next event
        if what == "arrive":
            yard.append(i)
        elif what == "unloaded":
            forklifts += 1
            heapq.heappush(events, (now + write[i], "leave", i))
        else:
            doors += 1
            end[i] = now
        while yard and doors:
            j = yard.pop(0)
            doors -= 1
            at_door[j] = now
            inside.append(j)
        while inside and forklifts:
            j = inside.pop(0)
            forklifts -= 1
            start[j] = now
            heapq.heappush(events, (now + unload[j], "unloaded", j))
    return end - come, at_door - come, start - at_door, end.max()
`;
