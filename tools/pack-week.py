"""One real week of the British online shop (UCI Online Retail, CC BY 4.0), with all its faults, for lesson D4.

    python3 -I tools/pack-week.py <the file as csv, encoding latin-1>

Nothing is repaired. 17 to 23 January 2011 was chosen because it holds the order over 74,215 jars that was cancelled after 16 minutes.
"""
import csv, json, pathlib, sys
from datetime import datetime

rows = []
with open(sys.argv[1], encoding="latin-1", newline="") as f:
    for r in csv.DictReader(f):
        t = datetime.strptime(r["InvoiceDate"], "%m/%d/%Y %H:%M")
        if datetime(2011, 1, 17) <= t < datetime(2011, 1, 24):
            rows.append((r["InvoiceNo"], r["StockCode"], r["Description"], int(r["Quantity"]), t, float(r["UnitPrice"]), r["CustomerID"], r["Country"]))
goods, heads, lines = {}, [], []
for inv, code, name, n, t, price, cust, land in rows:
    g = goods.setdefault((code, name), len(goods))
    h = f"{inv}|{(t - datetime(2011, 1, 17)).days}|{t:%H:%M}|{cust}|{land}"
    if not heads or heads[-1] != h:
        heads.append(h), lines.append([])
    lines[-1].append(f"{g},{n},{price:g}")
js = ["/* Real data for D4, made by tools/pack-week.py: all 9,395 lines that a British online shop wrote from 17 to 23 January 2011, with their faults. See the source `ret`. */",
      "const Week = (() => {",
      "  const goods = " + json.dumps("\n".join(f"{c}|{n}" for c, n in goods), ensure_ascii=False) + ".split('\\n').map(s => s.split('|'));",
      "  /* invoice|day|time|customer|country, then its lines: product, quantity, price */",
      "  const heads = " + json.dumps("\n".join(heads), ensure_ascii=False) + ".split('\\n'), body = '" + "/".join(" ".join(x) for x in lines) + "'.split('/');",
      "  const rows = heads.flatMap((h, i) => { const [invoice, day, time, customer, country] = h.split('|'); return body[i].split(' ').map(s => { const [g, n, p] = s.split(','); return { invoice, code: goods[g][0], name: goods[g][1], quantity: +n, day: 17 + +day, time, price: +p, customer, country }; }); });",
      "  const q = s => /[\",]/.test(s) ? '\"' + s.replace(/\"/g, '\"\"') + '\"' : s;",
      "  Store.files['week.csv'] = 'invoice,code,name,quantity,time,price,customer,country\\n' + rows.map(r => `${r.invoice},${r.code},${q(r.name)},${r.quantity},2011-01-${r.day} ${r.time},${r.price},${r.customer},${r.country}`).join('\\n') + '\\n';",
      "  return { rows }; })();", ""]
out = pathlib.Path(__file__).parent.parent / "data/d4-raw-week.js"
out.write_text("\n".join(js), encoding="utf-8")
print(len(rows), "lines,", len(heads), "blocks,", len(goods), "products,", out.stat().st_size, "bytes")
