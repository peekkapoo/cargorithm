"""Prepares the real data of lessons S3 and D3.

    python3 tools/pack-retail.py <online-retail.csv> <orangeJuice.rda>

1. Online Retail (Chen 2015, UCI, doi 10.24432/C5BW33, CC BY 4.0): 541,909 order lines of a British online shop.
   sql/export.json  all 46,431 lines of customers outside the United Kingdom, as four tables, unchanged
   data/s3-demand.js      weekly demand of 500 products in 2011, and value, orders and lines of each customer
2. Orange juice at Dominick's (Montgomery 1997, R package bayesm): weeks 43 to 58, all stores with complete data.
"""
import json, pathlib, sys
import numpy as np, pandas as pd, rdata

OUT = pathlib.Path(__file__).parent.parent
d = pd.read_csv(sys.argv[1], dtype={"InvoiceNo": str, "StockCode": str, "CustomerID": str}, encoding="utf-8", encoding_errors="replace")
d["t"] = pd.to_datetime(d["InvoiceDate"], format="%m/%d/%Y %H:%M")
d["CustomerID"] = d["CustomerID"].str.replace(".0", "", regex=False)

# ---------- D3: four tables ----------
x = d[d["Country"] != "United Kingdom"].copy()
orders = x.groupby("InvoiceNo", sort=False).agg(customer=("CustomerID", "first"), t=("t", "min"), country=("Country", "first")).reset_index()
names = d.dropna(subset=["Description"]).groupby("StockCode")["Description"].agg(lambda s: s.str.strip().value_counts().index[0])
codes = sorted(x["StockCode"].unique()); at = {c: i for i, c in enumerate(codes)}; countries = sorted(x["Country"].unique())
base = pd.Timestamp("2010-12-01")
b36 = lambda n: np.base_repr(n, 36).lower()
lines = {k: g for k, g in x.groupby("InvoiceNo", sort=False)}
rows = []
for o in orders.itertuples():
    g = lines[o.InvoiceNo]
    rows.append([o.InvoiceNo, "" if pd.isna(o.customer) else o.customer, int((o.t - base).total_seconds() // 60), countries.index(o.country),
                 " ".join(f"{b36(at[c])},{q},{p:g}" for c, q, p in zip(g["StockCode"], g["Quantity"], g["UnitPrice"]))])
(OUT / "sql").mkdir(exist_ok=True)
(OUT / "sql" / "export.json").write_text("{\n\"countries\": " + json.dumps(countries) + ",\n\"products\": " + json.dumps([[c, names.get(c, None)] for c in codes], ensure_ascii=False, separators=(",", ":"))
    + ",\n\"orders\": [\n" + ",\n".join(json.dumps(r, separators=(",", ":")) for r in rows) + "\n]}\n", encoding="utf-8")
print("orders", len(orders), "lines", len(x), "products", len(codes), "without a name", sum(c not in names for c in codes))

# ---------- S3: take out goods that were cancelled later ----------
real = d[d["StockCode"].str.match(r"^\d{5}")].copy()
buy = real[(real["Quantity"] > 0) & (real["UnitPrice"] > 0) & ~real["InvoiceNo"].str.startswith("C")].copy()
back = real[real["InvoiceNo"].str.startswith("C")]
stock = {}
for i, c, s, q in zip(buy.index, buy["CustomerID"].fillna("?"), buy["StockCode"], buy["Quantity"]):
    stock.setdefault((c, s, q), []).append(i)
gone = [stock[k].pop() for k in zip(back["CustomerID"].fillna("?"), back["StockCode"], -back["Quantity"]) if stock.get(k)]
buy = buy.drop(index=gone); print("cancelled orders taken out:", len(gone), "of", len(back))
buy["w"] = (buy["t"].dt.normalize() - pd.Timestamp("2011-01-03")).dt.days // 7
W = 48
g = buy[buy["w"].between(0, W - 1)].pivot_table(index="StockCode", columns="w", values="Quantity", aggfunc="sum", fill_value=0).reindex(columns=range(W), fill_value=0)
alive = g[(g.iloc[:, :6].sum(axis=1) > 0) & (g.iloc[:, -6:].sum(axis=1) > 0) & ((g > 0).sum(axis=1) >= 8)]
pick = alive.sample(500, random_state=11).sort_index(); print("products on sale all year:", len(alive))
price = buy.groupby("StockCode")["UnitPrice"].median()
cust = buy.dropna(subset=["CustomerID"]).assign(v=lambda z: z["Quantity"] * z["UnitPrice"]).groupby("CustomerID").agg(v=("v", "sum"), o=("InvoiceNo", "nunique"), l=("v", "size")).sort_values("v", ascending=False)
print("customers", len(cust), "value", round(cust["v"].sum()), "orders", cust["o"].sum(), "lines", cust["l"].sum())

# ---------- S3: orange juice ----------
y = rdata.read_rda(sys.argv[2])["orangeJuice"]["yx"].astype({"week": int, "brand": int, "store": int})
y["price"] = [r[f"price{int(r['brand'])}"] * 64 for _, r in y.iterrows()]
y["cartons"] = np.exp(y["logmove"]).round() / 64
n = y[y["week"].between(43, 58)].groupby("store")["week"].nunique(); S = n[n == 16].index
z = y[y["store"].isin(S) & y["week"].between(43, 58)].copy(); z["rev"] = z["cartons"] * z["price"]; z["gp"] = z["rev"] * z["profit"] / 100
j = z.groupby(["week", "brand"]).agg(c=("cartons", "sum"), rev=("rev", "sum"), gp=("gp", "sum"), p=("price", "median"), ad=("feat", "mean"), n=("store", "nunique")).reset_index()
print("stores", len(S), "store-weeks", z.groupby("week")["store"].nunique().tolist())
juice = [f"{r.week},{r.brand},{round(r.c)},{round(r.p, 2):g},{round(r.rev)},{round(r.gp)},{int(r.ad > .5)}" for r in j.itertuples()]
js = ["/* Real data for S3, made by tools/pack-retail.py. See the sources `ret` and `dff`. */",
      "const Real = (() => {",
      "  /* 500 products of the British online shop, units ordered in 48 weeks from 3 January 2011: code|name|usual price in pounds|weeks (empty: nothing) */",
      "  const products = `" + "\n".join(f"{c}|{names[c].title().replace('`', '').replace('|', '/')}|{price[c]:g}|" + ",".join("" if v == 0 else str(v) for v in pick.loc[c]) for c in pick.index) + "`.split('\\n').map(l => { const [code, name, price, w] = l.split('|'); return { code, name, price: +price, weeks: w.split(',').map(Number) }; });",
      "  /* Each customer with a number, December 2010 to December 2011: value in pounds, orders, lines. Sorted by value. */",
      "  const customers = '" + " ".join(f"{round(r.v)},{r.o},{r.l}" for r in cust.itertuples()) + "'.split(' ').map(s => { const [value, orders, lines] = s.split(',').map(Number); return { value, orders, lines }; });",
      "  /* Orange juice at Dominick's, Chicago, 61 stores: week, brand, cartons of 64 ounces, price in dollars, sales, gross profit, 1 = in the newspaper ad */",
      "  const juice = '" + " ".join(juice) + "'.split(' ').map(s => { const [week, brand, cartons, price, sales, profit, ad] = s.split(',').map(Number); return { week, brand, cartons, price, sales, profit, ad }; });",
      "  return { products, customers, juice }; })();",
      '/* The same data as files for Python. */',
      "Store.files['weekly.csv'] = 'code,week,units\\n' + Real.products.flatMap(p => p.weeks.map((v, i) => v ? `${p.code},${i + 1},${v}` : '').filter(Boolean)).join('\\n') + '\\n';",
      "Store.files['shop_customers.csv'] = 'value,orders,lines\\n' + Real.customers.map(c => `${c.value},${c.orders},${c.lines}`).join('\\n') + '\\n';",
      "Store.files['juice.csv'] = 'week,brand,cartons,price,sales,profit,ad\\n' + Real.juice.map(x => `${x.week},${x.brand},${x.cartons},${x.price},${x.sales},${x.profit},${x.ad}`).join('\\n') + '\\n';",
      "Store.files['prices.csv'] = 'code,price\\n' + Real.products.map(p => `${p.code},${p.price}`).join('\\n') + '\\n';",
      ""]
(OUT / "data/s3-demand.js").write_text("\n".join(js), encoding="utf-8")
