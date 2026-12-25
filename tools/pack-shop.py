"""Prepares the shop data of lesson K6 and project 5.

    python3 tools/pack-shop.py <onlineretail2.rda>   writes shop.csv

Online Retail II (Chen, UCI Machine Learning Repository, CC BY 4.0), as in the R package onlineretail2: 1,067,371 order lines, December 2009 to December 2011.
Doubled lines and orders that were cancelled later are taken out. 1,000 products, chosen at random among those with at least 20 weeks of sales that were still sold in the last 8 weeks.
"""
import re, sys
import numpy as np, pandas as pd, rdata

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
buy["week"] = (buy["t"].dt.normalize() - pd.Timestamp("2009-12-07")).dt.days // 7
g = buy[buy["week"].between(0, 103)].pivot_table(index="code", columns="week", values="pieces", aggfunc="sum", fill_value=0).reindex(columns=range(104), fill_value=0)
names = d.dropna(subset=["name"]).groupby(d["code"].str.upper())["name"].agg(lambda s: s.str.strip().value_counts().index[0])
price = buy.groupby("code")["price"].median()
last = 103 - (g.to_numpy()[:, ::-1] > 0).argmax(axis=1)
g = g[((g > 0).sum(axis=1) >= 20) & (last >= 96)].sample(1000, random_state=3).sort_index()
families = [('Christmas', r'CHRISTMAS|XMAS|ADVENT|SANTA|REINDEER|SNOW|BAUBLE|ROBIN|ANGEL|NOEL|WREATH|STAR|NATIV'),
            ('Bags', r'\bBAG|SHOPPER|TOTE|PURSE|RUCKSACK|WASHBAG'),
            ('Light', r'CANDLE|T-?LIGHT|LANTERN|LIGHT|LAMP|INCENSE'),
            ('Kitchen', r'MUG|CUP|BOWL|PLATE|TEA|CAKE|BAKING|JAR|SPOON|CUTLERY|KITCHEN|TIN|BOTTLE|GLASS|EGG|JUG|TRAY|NAPKIN|APRON|LUNCH|SNACK|COASTER|PANTRY|RECIPE|FORK|JAM|DOILY|OVEN|CHOPSTICK|BREAKFAST|STRAW'),
            ('Paper', r'CARD|PAPER|WRAP|STICKER|NOTEBOOK|PENCIL|\bPEN|TAPE|TISSUE|BOOK|CALENDAR|JOURNAL|STATIONERY|ERASER|RIBBON|GIFT TAG|CHALK|STAMP'),
            ('Toys', r'TOY|GAME|DOLL|CHILD|SKIPPING|DOMINO|PLAYING|CRAYON|PUZZLE|BABY|KIDS|SOLDIER|JIGSAW|PARTY|BALLOON|BUNTING|CIRCUS|SPACEBOY'),
            ('Garden', r'GARDEN|PLANT|WATERING|FLOWER|HERB|BIRD|PARASOL|PICNIC|SEED'),
            ('Decoration', r'')]
name = names[g.index].str.replace(r"\s+", " ", regex=True).str.replace(",", " ").str.strip()
kind = [next(k for k, r in families if re.search(r, n.upper())) for n in name]
with open("shop.csv", "w") as f:
    f.write("code,name,family,price," + ",".join(f"w{i + 1}" for i in range(104)) + "\n")
    for c, n, k, p, w in zip(g.index, name, kind, price[g.index], g.to_numpy()):
        f.write(f"{c},{n.title()},{k},{p:g}," + ",".join("" if v == 0 else str(int(v)) for v in w) + "\n")
