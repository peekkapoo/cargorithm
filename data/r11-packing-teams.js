/* R11. Eight packing teams with the real weeks of shop.csv (data/k6-shop-products.js), solved with model.py (data/r1-model-layer.js). */
Store.files["teams.py"] = String.raw`"""Helpers of lesson R11. Eight packing teams of a real online shop, one for each family of products. Unit: 1,000 pieces a week.
A permanent place costs 100 pounds a week, help from outside in a peak week 400."""
import numpy as np
import pandas as pd
from model import Model, total

shop = pd.read_csv("shop.csv", dtype={"code": str}).fillna(0)
weeks = shop.iloc[:, 4:].groupby(shop["family"]).sum()
names = list(weeks.index)
D = weeks.to_numpy() / 1000                                  # 8 rows, 104 weeks
FIRST, SECOND = D[:, :52], D[:, 52:]
OWN = [(i, i) for i in range(8)]                             # (team, family): each team knows only its own family
PLACE, HELP = 100, 400


def solve(links, demand, places=None):
    """the best plan for all weeks of the table demand. links: who can pack what. With places, only the second stage is solved.
    Returns the cost per week and the places of each team"""
    S = demand.shape[1]
    m = Model("teams")
    x = [m.var(f"x{i}") if places is None else float(places[i]) for i in range(8)]
    y = {(i, j, s): m.var(f"y{i}{j}{s}") for i, j in links for s in range(S)}
    z = [[m.var(f"z{j}{s}") for s in range(S)] for j in range(8)]
    for s in range(S):
        for i in range(8):
            m.add(total(y[i, j, s] for a, j in links if a == i) <= x[i])
        for j in range(8):
            m.add(total(y[i, j, s] for i, b in links if b == j) + z[j][s] >= float(demand[j, s]))
    m.min(PLACE * total(x) + HELP / S * total(z[j][s] for j in range(8) for s in range(S)) if places is None
          else HELP / S * total(z[j][s] for j in range(8) for s in range(S)))
    m.solve()
    if places is None:
        return m.value, np.array([v.value for v in x])
    return m.value + PLACE * float(np.sum(places)), np.asarray(places)
`;
