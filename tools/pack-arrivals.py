"""Arrival times of real orders for lesson T6 (UCI Online Retail, CC BY 4.0).

    python3 -I tools/pack-arrivals.py <the file as csv, encoding latin-1>

56 working days, 1 February to 20 April 2011: the minute of the day at which each invoice was written. Without cancellations and without lines at price 0.
"""
import csv, pathlib, sys
from datetime import datetime

seen, days = set(), {}
with open(sys.argv[1], encoding="latin-1", newline="") as f:
    for r in csv.DictReader(f):
        i = r["InvoiceNo"]
        if i in seen or i.startswith("C") or float(r["UnitPrice"]) <= 0:
            continue
        seen.add(i)
        t = datetime.strptime(r["InvoiceDate"], "%m/%d/%Y %H:%M")
        if datetime(2011, 2, 1) <= t < datetime(2011, 4, 20) and t.weekday() < 5:
            days.setdefault(t.date(), []).append(t.hour * 60 + t.minute)
text = "/".join(f"{d:%m-%d}:" + ",".join(str(b - a) for a, b in zip([0] + sorted(m), sorted(m))) for d, m in sorted(days.items()))
js = f"""/* Real data for T6, made by tools/pack-arrivals.py: {sum(map(len, days.values()))} orders of a British online shop on {len(days)} working days, 1 February to 19 April 2011. See the source `ret`. */
const Arrive = (() => {{
  /* month-day: minutes between the orders, the first one counted from midnight */
  const days = '{text}'.split('/').map(s => {{ const [day, m] = s.split(':'); let t = 0; return {{ day: '2011-' + day, at: m.split(',').map(x => t += +x) }}; }});
  Store.files['arrivals.csv'] = 'day,minute\\n' + days.flatMap(d => d.at.map(m => `${{d.day}},${{m}}`)).join('\\n') + '\\n';
  return {{ days, hour: h => days.map(d => d.at.filter(m => Math.floor(m / 60) === h).length) }}; }})();
"""
out = pathlib.Path(__file__).parent.parent / "data/t6-arrivals.js"
out.write_text(js, encoding="utf-8")
print(len(days), "days,", sum(map(len, days.values())), "orders,", out.stat().st_size, "bytes")
