"""Prepares the data of project 5.

    python3 tools/pack-orders.py <onlineretail2.rda> <folder with shop.csv and many.py>   writes planned.csv and big.csv

big.csv: order lines of 200 pieces and more, with a new number for each customer (1 = most pieces). Orders without a customer number get 0.
planned.csv: forecasts of the model of lesson K6 for eleven Mondays, each one learned only from the weeks before. all: with all sales, rest: without the large lines.
Needs rdata, lightgbm 4.5 and pandas.
"""
import os, sys
import pandas as pd, rdata

d = list(rdata.read_rda(os.path.abspath(sys.argv[1])).values())[0]
os.chdir(sys.argv[2])
sys.path.insert(0, os.getcwd())
import many
import numpy as np
import lightgbm as lgb

d.columns = ["order", "code", "name", "pieces", "t", "price", "customer", "country"]
d["t"] = pd.to_datetime(d["t"], unit="s")
d = d.drop_duplicates()
real = d[d["code"].str.match(r"^\d{5}")].copy()
real["code"] = real["code"].str.upper()
back = real["order"].str.upper().str.startswith("C")
buy = real[(real["pieces"] > 0) & (real["price"] > 0) & ~back].copy()
stock = {}
for i, c, s, q in zip(buy.index, buy["customer"].fillna(-1), buy["code"], buy["pieces"]):
    stock.setdefault((c, s, q), []).append(i)
b = real[back]
buy = buy.drop(index=[stock[k].pop() for k in zip(b["customer"].fillna(-1), b["code"], -b["pieces"]) if stock.get(k)])
buy["week"] = (buy["t"].dt.normalize() - pd.Timestamp("2009-12-07")).dt.days // 7
row = {c: i for i, c in enumerate(many.shop["code"])}
buy = buy[buy["code"].isin(row) & buy["week"].between(0, 103)]
buy["row"] = buy["code"].map(row)

big = buy[buy["pieces"] >= 200].copy()
rank = {c: i + 1 for i, c in enumerate(big.groupby("customer")["pieces"].sum().sort_values(ascending=False).index)}
big["who"] = big["customer"].map(rank).fillna(0).astype(int)
big = big.sort_values(["week", "row"])
large = np.zeros((1000, 104))
np.add.at(large, (big["row"].to_numpy(), big["week"].to_numpy()), big["pieces"].to_numpy())

settings = dict(objective="poisson", num_leaves=31, learning_rate=0.05, min_child_samples=40, feature_fraction=0.7, bagging_fraction=0.7, bagging_freq=1, num_threads=2, verbose=-1)
sales, mondays, out = many.W.copy(), range(60, 104, 4), {}
for name, S in (("all", sales), ("rest", sales - large)):
    many.W, many.C = S, np.cumsum(np.c_[np.zeros(1000), S], axis=1)
    for t in mondays:
        X, y, w = many.lessons(t)
        now = many.table(t)
        X["family"], now["family"] = X["family"].astype("category"), now["family"].astype("category")
        out[f"{name}{t}"] = lgb.train(settings, lgb.Dataset(X, y, weight=w), 250).predict(now) * 4 * many.scale(t)

with open("big.csv", "w") as f:
    f.write("week,row,pieces,paid,customer\n" + "".join(f"{w + 1},{i},{int(q)},{p:g},{c}\n" for w, i, q, p, c in zip(big["week"], big["row"], big["pieces"], big["price"], big["who"])))
with open("planned.csv", "w") as f:
    f.write("row," + ",".join(out) + "\n" + "".join(f"{i}," + ",".join(f"{v[i]:.3g}" for v in out.values()) + "\n" for i in range(1000)))
