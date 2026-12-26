/* R10. The best ordering rule for one product, and a test with the real weeks of shop.csv (data/k6-shop-products.js). */
Store.files["policy.py"] = String.raw`"""Helpers of lesson R10: the best ordering rule for one product, and a test with real weeks. An order arrives at once, every Monday."""
import numpy as np
import pandas as pd


def table(chance, keep, missing, top):
    """for each stock level y after ordering: average cost of the week, and the chances for the stock on the next Sunday"""
    d, L, P = np.arange(len(chance)), np.zeros(top + 1), np.zeros((top + 1, top + 1))
    for y in range(top + 1):
        L[y] = chance @ (keep * np.maximum(0, y - d) + missing * np.maximum(0, d - y))
        np.add.at(P[y], np.maximum(0, y - d), chance)
    return L, P


def best_rule(chance, keep, missing, order, top, g=0.998):
    """policy iteration (Howard). Returns for each stock x the level y after ordering"""
    L, P = table(chance, keep, missing, top)
    x, I = np.arange(top + 1), np.eye(top + 1)
    y = np.where(x == 0, min(top, 1 + int(2 * chance @ np.arange(len(chance)))), x)
    while True:
        V = np.linalg.solve(I - g * P[y], L[y] + order * (y > x))        # what does this rule cost for ever?
        G = L + g * P @ V
        new = np.array([k + np.argmin(G[k:] + order * (x[k:] > k)) for k in x])      # is there something better today?
        if (new == y).all():
            return y
        y = new


def play(rule, sales, keep, missing, order):
    """rule(x): level after ordering. Returns the cost of all weeks"""
    x, cost = 0, 0.0
    for d in sales:
        y = max(x, int(rule(x)))
        cost += order * (y > x) + keep * max(0, y - d) + missing * max(0, d - y)
        x = max(0, y - d)
    return cost


def slow():
    """products of the web shop that were sold from the start, 0.5 to 8 pieces a week in the first year: prices, and one row of 104 weeks each"""
    s = pd.read_csv("shop.csv", dtype={"code": str}).fillna(0)
    W = s.iloc[:, 4:].to_numpy(int)
    year = W[:, :52]
    ok = ((W > 0).argmax(axis=1) < 4) & (year.mean(axis=1) > 0.5) & (year.mean(axis=1) < 8) & (year.max(axis=1) < 60)
    return s["price"].to_numpy()[ok], W[ok]
`;
