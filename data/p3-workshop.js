/* Project 3: the sewing workshop. Needs data/s3-demand.js (what customers wanted, real) and data/r1-model-layer.js (model.py).
   Real: the eight bags, their sales in the weeks 1 to 48. Invented: the workshop, its hours, costs, stock and materials, and that a part of the sales of week 40 was promised in advance. */
Store.files['bags.csv'] = `code,name,per_hour,stock
22386,Jumbo Polkadot,70,330
85099F,Jumbo Strawberry,70,1000
85099C,Jumbo Baroque,70,350
21929,Jumbo Paisley,70,740
22663,Jumbo Dolly Girl,70,420
20725,Lunch Red Spots,90,200
20727,Lunch Black Skull,90,640
22355,Charlotte Suki,120,840
`;
Store.files['bagorders.csv'] = `code,week,units
22386,40,1200
85099F,40,600
`;
/* Meters or pieces for one bag. The cloth is printed for one pattern only. The rest is the same for all bags. */
Store.files['materials.csv'] = `code,cloth,webbing,zip,label
22386,0.9,1.6,0,1
85099F,0.9,1.6,0,1
85099C,0.9,1.6,0,1
21929,0.9,1.6,0,1
22663,0.9,1.6,0,1
20725,0.5,0.5,1,1
20727,0.5,0.5,1,1
22355,0.35,0.8,0,1
`;
Store.files['workshop.py'] = String.raw`"""The functions of project 3, as you wrote them step by step.

A plan is a table: one row for each bag, one column for each week. Weeks inside a plan are counted from 0.
"""
from types import SimpleNamespace
import numpy as np
import pandas as pd
from model import Model, total

HOURS, SETUP = 38, 2                         # hours of the team in a week, hours to change the pattern
START, SHELF, LATE = 20, 0.01, 0.10          # pounds: per start, per bag and week on the shelf, per bag and week too late


def load():
    """The eight bags, and what customers wanted: one column for each of the weeks 1 to 48."""
    bags = pd.read_csv("bags.csv", dtype={"code": str}).set_index("code")
    weekly = pd.read_csv("weekly.csv", dtype={"code": str})
    table = weekly.pivot_table(index="code", columns="week", values="units", aggfunc="sum", fill_value=0)
    return bags, table.loc[bags.index].to_numpy(float)


def forecast(past, weeks=12):
    """The mean of the last twelve weeks."""
    return past[:, -weeks:].mean(axis=1)


def error(past, weeks=12):
    """The typical error of one week, from the last twelve forecasts."""
    last = past.shape[1]
    e = [past[:, t] - past[:, max(0, t - 12):t].mean(axis=1) for t in range(max(4, last - weeks), last)]
    return np.sqrt(np.mean(np.square(e), axis=0))


def case(first=37):
    """All that a planner has on the Friday before week first, and the twelve real weeks that follow."""
    bags, wanted = load()
    now, orders = first - 1, np.zeros((len(bags), 12))
    if first == 37:                          # the two large orders with a date
        for row in pd.read_csv("bagorders.csv", dtype={"code": str}).itertuples():
            orders[bags.index.get_loc(row.code), row.week - first] = row.units
    stock = bags.stock.to_numpy(float)
    if first != 37:                          # the same number of weeks on the shelf as today
        stock = np.round(stock / forecast(wanted[:, :36]) * forecast(wanted[:, :now]) / 10) * 10
    known = wanted.copy()
    known[:, now:now + 12] -= orders         # a promised order must not change the forecast
    return SimpleNamespace(names=list(bags.name), rate=bags.per_hour.to_numpy(float), stock=stock, orders=orders,
                           past=wanted[:, :now], real=wanted[:, now:now + 12], known=known, now=now)


def need_from(c, t=0, weeks=12):
    """The need of the next weeks, as you see it on the Friday before week t: forecast plus promised orders."""
    need = np.repeat(forecast(c.known[:, :c.now + t])[:, None], weeks, axis=1)
    n = min(weeks, 12 - t)
    need[:, :n] += c.orders[:, t:t + n]
    return need


def judge(plan, need, stock, rate, setup=SETUP, start=START, late=LATE):
    """Play a plan against a need, and send the bill."""
    plan, need = np.asarray(plan, float), np.asarray(need, float)
    shelf = np.asarray(stock, float)[:, None] + np.cumsum(plan - need, axis=1)
    starts, rest, missing = (plan > 0).sum(), np.maximum(shelf, 0).sum(), np.maximum(-shelf, 0).sum()
    hours = (plan / np.asarray(rate, float)[:, None]).sum(axis=0) + setup * (plan > 0).sum(axis=0)
    return SimpleNamespace(cost=float(start * starts + SHELF * rest + late * missing), starts=int(starts),
                           shelf=float(rest / need.shape[1]), late=float(missing), hours=hours, stock=shelf)


def runs_out(stock, need):
    """In how many weeks is each shelf empty?"""
    out = []
    for s, row in zip(stock, need):
        t = 0
        while t < len(row) and s >= row[t]:
            s, t = s - row[t], t + 1
        out.append(t + max(s, 0) / row[t] if t < len(row) else float(t))
    return np.array(out)


def friday(stock, need, rate, limit=99, weeks=4, hours=HOURS, setup=SETUP):
    """Mr. Hale's rule. The bag that is empty first gets a lot for four weeks, then the next one, until the week is full.
    limit: leave a bag alone if its shelf lasts this many weeks or longer."""
    make, left, out = np.zeros(len(stock)), hours, runs_out(stock, need)
    for p in np.argsort(out, kind="stable"):
        if out[p] >= limit or left < setup + 1:
            break
        want = need[p][:int(out[p]) + weeks].sum() - stock[p]
        make[p] = 10 * np.floor(min(want, (left - setup) * rate[p]) / 10 + 1e-9)
        left -= setup + make[p] / rate[p]
    return make


def tens(plan):
    """Whole tens, without falling behind the need."""
    return np.diff(10 * np.ceil(np.cumsum(plan, axis=1) / 10 - 1e-6), axis=1, prepend=0)


def best(stock, need, rate, safety=None, end=0, hours=HOURS, setup=SETUP, start=START, also=None, late_ok=True, gap=0.03, seconds=20):
    """The plan of the solver. Each piece of work belongs to the week that needs it.
    late_ok=False: no bag may be late. also(m, y): your own rules for the starts."""
    P, T = need.shape
    safety, need = np.zeros(P) if safety is None else np.asarray(safety, float), need.copy()
    need[:, -1] += end                       # what must be on the shelf after the last week
    m, fixed = Model("workshop"), SHELF * float(np.sum(end * np.ones(P)))
    y = {(p, t): m.var(f"start {p} {t}", high=1, whole=True) for p in range(P) for t in range(T)}
    cost, load, made = [start * v for v in y.values()], [[] for _ in range(T)], {k: [] for k in y}

    def job(p, week, pieces, price, stays=0):
        parts = []
        for t in range(T if late_ok or stays else week + 1):
            x = m.var(f"part {p} {week} {t}")             # this part of the job is made in week t
            m.add(x <= y[p, t])                           # only if the team has set up for this bag
            wait = SHELF * (week - t) if t <= week else price * (t - week)
            cost.append(x * (pieces * (wait + SHELF * stays * (T - t))))
            load[t].append(x * (pieces / rate[p]))
            made[p, t].append(x * pieces)
            parts.append(x)
        never = m.var("not in these weeks")
        cost.append(never * (pieces * price * (T - week)))
        m.add(total(parts) + never == 1)

    for p in range(P):
        rest = max(stock[p] - safety[p], 0)
        need[p, 0] += max(-stock[p], 0)                   # bags that are late already
        if safety[p] > max(stock[p], 0):                  # fill the safety stock, but calmly
            job(p, 0, safety[p] - max(stock[p], 0), 0.02, stays=1)
        for t in range(T):
            used = min(rest, need[p, t])
            rest, fixed = rest - used, fixed + SHELF * used * t
            if need[p, t] > used:
                job(p, t, need[p, t] - used, LATE)
        fixed += SHELF * T * (rest + min(max(stock[p], 0), safety[p]))
    for t in range(T):
        m.add(total(load[t]) + setup * total(y[p, t] for p in range(P)) <= hours - 0.4, f"hours {t}")    # a little air for whole tens
    if also:
        also(m, y)
    m.min(total(cost) + fixed)
    m.solve(gap=gap, seconds=seconds)
    plan = np.array([[total(made[p, t]).value for t in range(T)] for p in range(P)])
    return tens(plan), m


def play(rule, c):
    """Twelve Fridays. rule(stock, t) sees the shelf and decides about one week. Then the real customers come."""
    stock, plan = c.stock.copy(), np.zeros((len(c.stock), 12))
    for t in range(12):
        plan[:, t] = rule(stock, t)
        stock = stock + plan[:, t] - c.real[:, t]
    return plan


def hale(c, limit=99, setup=SETUP):
    """Mr. Hale's rule as a function of the shelf and the week."""
    return lambda stock, t: friday(stock, need_from(c, t), c.rate, limit, setup=setup)


def solver(c, z=1, setup=SETUP, start=START):
    """Every Friday a new plan for six weeks. Only its first week is made."""
    def rule(stock, t):
        past = c.known[:, :c.now + t]
        plan, _ = best(stock, need_from(c, t, 6), c.rate, z * error(past), forecast(past), setup=setup, start=start, seconds=5)
        return plan[:, 0]
    return rule


def on_paper(c, limit=99):
    """Mr. Hale's plan for twelve weeks, if every forecast came true."""
    stock, plan = c.stock.copy(), np.zeros((len(c.stock), 12))
    need = np.hstack([need_from(c), need_from(c, 0, 12) - c.orders])
    for t in range(12):
        plan[:, t] = friday(stock, need[:, t:t + 12], c.rate, limit)
        stock = stock + plan[:, t] - need[:, t]
    return plan
`;
const Shop = (() => { const rows = f => Store.files[f].trim().split('\n').slice(1).map(l => l.split(',')), bags = rows('bags.csv').map(([code, name, rate, stock]) => ({ code, name, rate: +rate, stock: +stock, weeks: Real.products.find(p => p.code === code).weeks.map(v => v || 0) })),
  HOURS = 38, SETUP = 2, START = 20, SHELF = .01, LATE = .1, sum = a => a.reduce((s, x) => s + x, 0), mean = a => sum(a) / a.length, zero = () => bags.map(() => Array(12).fill(0));
  const make = first => { const now = first - 1, orders = zero(); if (first === 37) rows('bagorders.csv').forEach(([c, w, u]) => { orders[bags.findIndex(b => b.code === c)][w - first] = +u; }); const f = (p, n) => mean(bags[p].weeks.slice(n - 12, n)), stock = bags.map((b, p) => first === 37 ? b.stock : Math.round(b.stock / f(p, 36) * f(p, now) / 10) * 10), known = bags.map((b, p) => b.weeks.map((v, t) => t >= now && t < now + 12 ? v - orders[p][t - now] : v));
    return { now, orders, stock, known, rate: bags.map(b => b.rate), real: bags.map(b => b.weeks.slice(now, now + 12)) }; };
  const fore = (c, t = 0) => c.known.map(w => mean(w.slice(Math.max(0, c.now + t - 12), c.now + t))), need = (c, t = 0, weeks = 12) => fore(c, t).map((f, p) => Array.from({ length: weeks }, (_, k) => f + (t + k < 12 ? c.orders[p][t + k] : 0)));
  const judge = (plan, want, c, { setup = SETUP, start = START, late = LATE } = {}) => { let starts = 0, shelf = 0, miss = 0; const hours = Array(12).fill(0), stock = plan.map((row, p) => { let s = c.stock[p]; return row.map((x, t) => { s += x - want[p][t]; if (x > 0) { starts++; hours[t] += setup + x / c.rate[p]; } shelf += Math.max(s, 0); miss += Math.max(-s, 0); return s; }); }); return { cost: start * starts + SHELF * shelf + late * miss, starts, shelf: shelf / 12, late: miss, hours, stock }; };
  const out = (s, row) => { let t = 0; while (t < row.length && s >= row[t]) s -= row[t++]; return t < row.length ? t + Math.max(s, 0) / row[t] : t; };
  const friday = (stock, want, c, limit = 99, setup = SETUP) => { const o = want.map((row, p) => out(stock[p], row)), make = bags.map(() => 0); let left = HOURS; for (const p of o.map((_, i) => i).sort((a, b) => o[a] - o[b] || a - b)) { if (o[p] >= limit || left < setup + 1) break; const w = sum(want[p].slice(0, Math.floor(o[p]) + 4)) - stock[p]; make[p] = 10 * Math.floor(Math.min(w, (left - setup) * c.rate[p]) / 10 + 1e-9); left -= setup + make[p] / c.rate[p]; } return make; };
  const play = (rule, c) => { let s = [...c.stock]; const plan = zero(); for (let t = 0; t < 12; t++) { const x = rule(s, t); s = s.map((v, p) => { plan[p][t] = x[p]; return v + x[p] - c.real[p][t]; }); } return plan; };
  const hale = (c, limit = 99, setup = SETUP) => (s, t) => friday(s, need(c, t), c, limit, setup);
  const onPaper = (c, limit = 99) => { let s = [...c.stock]; const f = fore(c), all = need(c).map((r, p) => [...r, ...Array(12).fill(f[p])]), plan = zero(); for (let t = 0; t < 12; t++) { const x = friday(s, all.map(r => r.slice(t, t + 12)), c, limit); s = s.map((v, p) => { plan[p][t] = x[p]; return v + x[p] - all[p][t]; }); } return plan; };
  return { bags, HOURS, SETUP, START, SHELF, LATE, case: make, fore, need, judge, out, friday, play, hale, onPaper, zero }; })();
/* The plan that the reader made on the board. Without one, Mr. Hale's plan. */
Object.defineProperty(Store.files, 'myplan.csv', { enumerable: true, get: () => { const c = Shop.case(37), p = Save.get('p3.plan') || Shop.onPaper(c); return 'code,' + p[0].map((_, t) => t + 37).join(',') + '\n' + p.map((r, i) => Shop.bags[i].code + ',' + r.join(',')).join('\n') + '\n'; } });
/* Plans of the solver, made with workshop.py in this page. paper: twelve weeks from the forecast. two: at most two bags a week. s: a new plan every Friday, for the tests that begin in weeks 13, 25 and 37. k: with the real sales known. q: as s, with changes of one hour and £10. */
Shop.plans = {paper:[[1150,0,0,2520,0,0,930,0,1070,0,1720,0],[0,1140,0,0,380,1170,0,1140,0,0,0,1150],[0,1080,0,0,0,0,650,0,0,1160,0,0],[0,0,910,0,0,0,0,0,1230,0,0,0],[0,0,0,0,900,0,0,0,0,0,0,0],[1410,0,0,0,1200,0,0,1600,0,0,0,1210],[0,0,960,0,0,1290,0,0,0,1570,0,0],[0,0,850,0,0,0,1120,0,0,0,1120,0]],two:[[1090,0,0,2110,0,1400,0,0,1400,0,0,1390],[0,0,1910,0,0,0,1530,0,0,0,1540,0],[0,1270,0,0,0,0,0,1620,0,0,0,0],[0,0,0,0,1030,0,0,0,0,1030,0,0],[0,0,0,240,0,0,0,660,0,0,0,0],[1410,0,0,0,1600,0,0,0,1200,0,0,1210],[0,1280,0,0,0,0,950,0,0,1590,0,0],[0,0,570,0,0,1400,0,0,0,0,1120,0]],s13:[[940,690,0,0,0,990,0,0,0,1060,0,560],[0,1020,0,0,0,0,0,870,0,0,1030,0],[480,0,0,1120,0,0,0,0,980,0,0,690],[0,0,0,1050,0,0,0,0,550,0,0,860],[0,0,640,0,0,0,0,0,0,0,420,0],[950,0,1080,0,0,0,1160,880,0,1290,0,0],[0,670,0,0,1030,0,0,0,780,0,0,0],[0,0,1290,0,0,0,0,1150,0,0,960,0]],s25:[[1000,0,1120,0,0,410,810,0,960,0,1520,0],[0,900,0,920,0,0,820,0,0,760,840,0],[0,570,0,0,820,0,0,0,0,920,0,0],[0,0,0,0,0,900,0,1030,0,0,0,0],[0,0,0,0,570,0,0,0,0,550,0,0],[1000,0,0,840,0,890,0,830,800,0,0,840],[0,960,0,0,810,0,660,0,830,0,0,980],[0,0,0,1120,0,0,0,870,0,0,0,1330]],s37:[[1300,0,0,2500,0,630,710,1500,0,0,0,600],[0,0,1740,0,0,1060,0,0,0,0,680,0],[0,1070,0,0,0,0,970,0,880,0,760,0],[0,0,0,0,920,0,0,0,0,1110,0,0],[0,0,0,0,330,0,0,0,0,0,0,0],[1360,0,0,0,1270,0,0,1010,0,0,1010,0],[0,1060,0,0,0,700,0,0,0,840,0,1040],[0,0,1070,0,0,0,950,0,1100,0,0,1360]],k13:[[810,0,0,0,1000,0,0,0,1450,0,0,780],[0,0,260,0,0,0,990,0,0,1660,0,0],[0,0,1170,0,0,0,0,1150,0,0,0,780],[0,0,0,0,0,620,0,0,810,0,0,650],[200,0,0,0,0,0,450,0,0,0,0,0],[690,0,970,0,0,1040,0,1310,0,0,1480,0],[600,0,0,0,0,1020,0,0,0,860,0,0],[0,0,0,670,0,0,1330,0,0,0,1110,0]],k25:[[1300,0,0,1410,0,0,0,800,1200,0,0,1130],[0,1350,0,0,0,0,1390,0,0,1560,0,0],[0,0,730,0,0,0,960,0,0,0,1080,0],[0,0,0,0,0,1330,0,0,0,0,690,0],[0,0,0,930,0,0,0,0,0,0,0,0],[0,1000,0,0,1480,0,0,1690,0,0,0,1070],[0,0,1140,0,0,1100,0,0,1480,0,0,0],[0,0,0,0,1560,0,0,0,0,1360,0,0]],k37:[[1350,0,2500,0,0,0,1370,0,0,770,0,1140],[0,0,0,1780,0,0,0,660,0,0,0,1010],[0,980,0,0,0,950,0,0,0,1570,0,0],[0,470,0,0,0,0,0,1060,0,0,0,0],[0,0,0,0,0,0,0,450,0,0,0,0],[1260,0,0,0,1250,0,0,0,1200,0,1210,0],[0,650,0,0,720,0,0,0,1770,0,0,0],[0,0,0,960,0,0,1680,0,0,0,1710,0]],q13:[[940,330,0,560,0,430,0,200,520,630,0,630],[0,400,800,0,0,0,0,310,840,0,510,0],[480,0,400,0,310,820,0,0,0,720,0,0],[0,0,420,0,0,0,600,0,0,420,670,0],[0,220,570,0,0,0,0,0,0,0,0,0],[600,640,0,840,0,0,520,720,1210,0,630,1070],[0,600,0,570,0,0,0,850,0,0,590,0],[0,530,0,0,600,0,0,990,0,570,0,0]],q25:[[690,600,830,0,780,0,0,810,0,720,490,680],[0,1020,0,610,0,0,1010,0,570,0,1000,600],[0,0,770,0,0,640,0,0,430,320,0,370],[0,0,0,0,0,830,0,490,0,470,0,390],[0,0,0,390,0,0,0,230,0,180,0,260],[1430,0,0,510,0,330,840,0,790,800,0,0],[0,750,0,730,0,370,0,660,460,0,630,0],[0,0,0,560,0,490,0,420,570,0,660,0]],q37:[[1310,0,570,1720,350,950,0,410,800,0,480,170],[0,0,1370,0,780,0,680,0,0,0,370,0],[740,0,0,780,0,0,370,690,0,0,800,0],[0,0,0,0,740,0,750,0,0,0,0,0],[0,0,0,0,0,340,0,0,0,0,0,450],[430,1320,0,0,0,980,0,530,0,1060,0,640],[0,750,0,0,650,0,500,0,0,430,390,650],[0,0,850,0,0,540,0,930,0,720,430,1010]]};
