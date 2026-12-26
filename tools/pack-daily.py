"""Order lines per day for lesson S8 (UCI Online Retail, CC BY 4.0).

    python3 -I tools/pack-daily.py <the file as csv, encoding latin-1>

285 days on which the shop worked, 4 January to 8 December 2011: number of order lines and orders per day. Without cancellations, lines at price 0 and 9 December, on which the data end at noon.
"""
import csv, pathlib, sys
from datetime import date, datetime

days = {}
with open(sys.argv[1], encoding="latin-1", newline="") as f:
    for r in csv.DictReader(f):
        if r["InvoiceNo"].startswith("C") or float(r["UnitPrice"]) <= 0 or int(r["Quantity"]) <= 0:
            continue
        t = datetime.strptime(r["InvoiceDate"], "%m/%d/%Y %H:%M").date()
        if date(2011, 1, 4) <= t <= date(2011, 12, 8):
            d = days.setdefault(t, [0, set()])
            d[0] += 1
            d[1].add(r["InvoiceNo"])
text = " ".join(f"{d:%m-%d},{n},{len(o)}" for d, (n, o) in sorted(days.items()))
js = f"""/* Real data for S8, made by tools/pack-daily.py: order lines and orders of a British online shop on {len(days)} working days, 4 January to 8 December 2011. See the source `ret`. */
const Daily = '{text}'.split(' ').map(s => {{ const [d, lines, orders] = s.split(','), date = '2011-' + d; return {{ date, weekday: new Date(date + 'T12:00:00Z').getUTCDay(), lines: +lines, orders: +orders }}; }});
Store.files['shopdays.csv'] = 'date,weekday,lines,orders\\n' + Daily.map(d => `${{d.date}},${{['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.weekday]}},${{d.lines}},${{d.orders}}`).join('\\n') + '\\n';
"""
out = pathlib.Path(__file__).parent.parent / "data/s8-daily-orders.js"
out.write_text(js, encoding="utf-8")
print(len(days), "days,", out.stat().st_size, "bytes")
