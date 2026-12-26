/* K4: helper functions for trees. They use departures.csv and late.py of data/k3-flights.js. */
Store.files['trees.py'] = String.raw`"""Helpers of lesson K4. The same flights as in K3, as a table for trees."""
import numpy as np
import pandas as pd
from late import load, columns, fit, chance, bill

AIRLINES = ("AA", "B6", "EV", "MQ", "UA", "US", "WN", "9E", "other")


def table(d):
    """20 columns as they are. A tree needs no squares, no units and no "after 12". It finds the cuts itself."""
    t = d[["hour", "weekday", "miles", "temp", "dew", "wind", "sight", "rain", "before"]].copy()
    for a in ("EWR", "JFK"):
        t[a] = d.airport == a
    for a in AIRLINES:
        t[a] = d.carrier == a
    return t.astype(float)


def log_loss(late, p):
    p, late = np.clip(p, 1e-6, 1 - 1e-6), np.asarray(late)
    return -np.mean(late * np.log(p) + (1 - late) * np.log(1 - p))


def auc(late, p):
    late, rank = np.asarray(late), pd.Series(np.asarray(p)).rank().values
    a, b = (late == 1).sum(), (late == 0).sum()
    return (rank[late == 1].sum() - a * (a + 1) / 2) / (a * b)


def simple(learn, new):
    """the logistic model of K3"""
    return chance(columns(new), fit(columns(learn), learn.late))


def boost(learn, new, rounds=184, rate=0.05, leaves=15):
    """boosted trees with LightGBM. The settings were chosen with January to September only."""
    from lightgbm import LGBMClassifier
    model = LGBMClassifier(n_estimators=rounds, learning_rate=rate, num_leaves=leaves, min_child_samples=50, verbose=-1)
    return model.fit(table(learn), learn.late).predict_proba(table(new))[:, 1]
`;
