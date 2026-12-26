/* Project 2: the names of the products, and the functions of the project as a Python module. Needs data/s3-demand.js. */
Object.defineProperty(Store.files, 'names.csv', { enumerable: true, get: () => typeof Real === 'undefined' ? '' : 'code,name\n' + Real.products.map(p => `${p.code},"${p.name.replace(/\s+/g, ' ').replace(/"/g, '')}"`).join('\n') + '\n' });
Store.files['planner.py'] = `"""The functions of project 2, as you wrote them step by step."""
from statistics import NormalDist
from types import SimpleNamespace
import numpy as np
import pandas as pd

BELL = NormalDist()


def load(first=0, last=50):
    """Demand (products x 48 weeks), prices, codes. Sorted by the value of weeks 1 to 24."""
    weekly = pd.read_csv("weekly.csv")
    prices = pd.read_csv("prices.csv").set_index("code")["price"]
    W = weekly.pivot_table(index="code", columns="week", values="units", aggfunc="sum", fill_value=0)
    value = W.loc[:, 1:24].sum(axis=1) * prices
    codes = value.sort_values(ascending=False).index[first:last]
    return W.loc[codes].to_numpy(float), prices.loc[codes].to_numpy(float), codes


def learn(Y, weeks=24):
    """Forecast after some weeks (alpha 0.2), and the typical error of one week."""
    F, squares = Y[:, 0].copy(), []
    for t in range(1, weeks):
        error = Y[:, t] - F
        if t >= 4:
            squares.append(error ** 2)
        F = F + 0.2 * error
    return F, np.sqrt(np.mean(squares, axis=0))


def wait_error(F, sigma, lead=2):
    """Typical error over the lead time, when the stock is checked once a week (S7)."""
    return np.sqrt(lead * sigma ** 2 + F ** 2 / 12)


def loss(z):
    """Expected shortage for sigma = 1 (T9)."""
    return np.array([BELL.pdf(x) - x * (1 - BELL.cdf(x)) for x in np.atleast_1d(z)])


def root_lots(F, price, lines):
    """Lots with a given number of order lines per week (S5)."""
    w = np.sqrt(F / price)
    return np.maximum(1, np.round(w * (F / w).sum() / lines))


def today(F, sigma, price, budget, lead=2):
    """Four weeks for every product, and the same z for all."""
    Q = np.maximum(1, np.round(4 * F))
    S = wait_error(F, sigma, lead)
    z = (budget - (Q / 2 * price).sum()) / (S * price).sum()
    return Q, z * S


def one_z(F, sigma, price, budget, lead=2):
    """Root lots, and the same z for all."""
    Q = root_lots(F, price, len(F) / 4)
    S = wait_error(F, sigma, lead)
    z = (budget - (Q / 2 * price).sum()) / (S * price).sum()
    return Q, z * S


def one_price(F, sigma, price, budget, lead=2):
    """Root lots, and the same price for a pound of stock for all."""
    Q = root_lots(F, price, len(F) / 4)
    S = wait_error(F, sigma, lead)
    low, high = 1e-7, 100
    for _ in range(50):
        lam = np.sqrt(low * high)
        safety = np.array([BELL.inv_cdf(1 - min(0.5, x)) for x in lam * Q / F]) * S
        if ((Q / 2 + safety) * price).sum() > budget:
            low = lam                      # too expensive: stock must cost more
        else:
            high = lam
    return Q, safety


def simulate(Y, price, rule=one_price, budget=60_000, lead=2, every=0, limit=0):
    """Play weeks 25 to 48. every: make a new plan every so many weeks.
    limit: a week with more than limit x forecast gets a date and does not come from the shelf."""
    n = len(Y)
    F, sigma = learn(Y)
    squares, count = sigma ** 2 * 20, 20
    Q, safety = rule(F, sigma, price, budget, lead)
    shelf = (lead + 0.5) * F + safety + Q / 2
    way = np.zeros((n, lead + 1))
    missing, needed, dated, stock, lines = np.zeros(n), np.zeros(n), 0, [], 0
    for t in range(24, 48):
        shelf = shelf + way[:, 0]
        way = np.column_stack([way[:, 1:], np.zeros(n)])
        giant = Y[:, t] > limit * F if limit else np.zeros(n, bool)
        demand = np.where(giant, 0, Y[:, t])
        dated += (Y[:, t] * price)[giant].sum()
        there = np.minimum(np.maximum(shelf, 0), demand)
        missing += (demand - there) * price
        needed += demand * price
        shelf = shelf - demand
        stock.append((np.maximum(shelf, 0) * price).sum())
        squares, count = squares + (Y[:, t] - F) ** 2, count + 1
        F = F + 0.2 * (np.where(giant, limit * F, Y[:, t]) - F)
        if every and (t - 23) % every == 0 and t < 47:
            Q, safety = rule(np.maximum(F, 0.5), np.sqrt(squares / count), price, budget, lead)
        R = (lead + 0.5) * F + safety
        position = shelf + way.sum(axis=1)
        order = np.where(position <= R, np.maximum(np.ceil((R - position) / Q), 1) * Q, 0)
        way[:, lead] = order
        lines += (order > 0).sum()
    return SimpleNamespace(filled=1 - missing.sum() / needed.sum(), stock=np.mean(stock), lines=int(lines),
                           dated=dated / (dated + needed.sum()), missing=missing, needed=needed)
`;
