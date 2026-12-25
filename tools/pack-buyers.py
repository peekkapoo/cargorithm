"""Prepares the customer data of lesson K7.

    python3 tools/pack-buyers.py <onlineretail2.rda>   writes buyers.csv

Online Retail II (Chen, UCI Machine Learning Repository, CC BY 4.0), as in the R package onlineretail2.
Doubled lines and orders that were cancelled later are taken out. One row for each customer who ordered between December 2009 and November 2010, in a random order and without the customer number.
"""
import sys
import pandas as pd, rdata

d = list(rdata.read_rda(sys.argv[1]).values())[0]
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
buy = buy.dropna(subset=["customer"])
buy["value"] = buy["pieces"] * buy["price"]
start, middle, end = pd.Timestamp("2009-12-01"), pd.Timestamp("2010-12-01"), pd.Timestamp("2011-12-01")
one, two = buy[(buy["t"] >= start) & (buy["t"] < middle)], buy[(buy["t"] >= middle) & (buy["t"] < end)]
g = one.groupby("customer")
T = pd.DataFrame({"value": g["value"].sum(), "orders": g["order"].nunique(), "products": g["code"].nunique(), "lines": g.size(),
                  "pieces": g["pieces"].sum(), "rest": (middle - g["t"].max()).dt.days})
T["next"] = two.groupby("customer")["value"].sum().reindex(T.index).fillna(0)
T = T[T["value"] > 5].sample(frac=1, random_state=1)
with open("buyers.csv", "w") as f:
    f.write("value,orders,products,lines,pieces,rest,next\n")
    for r in T.itertuples():
        f.write(f"{r.value:.0f},{r.orders},{r.products},{r.lines},{int(r.pieces)},{r.rest},{r.next:.0f}\n")
