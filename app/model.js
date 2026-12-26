/* Data and maths of every figure. No drawing here. All demand is simulated from a fixed seed; see `history`. */
(() => {
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const normal = r => { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r()); };
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
const variance = a => { const m = mean(a); return a.reduce((s, x) => s + (x - m) ** 2, 0) / a.length; };
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/* The case: cups of fresh fruit sold per day, 104 weeks, starting on a Monday.
   demand = 120 x weekday factor + normal noise with standard deviation 11, rounded. */
const FACTOR = [.84, .87, .92, .98, 1.10, 1.24, 1.05], LEVEL = 120, NOISE = 11;
const r0 = rng(2027);
const history = Array.from({ length: 728 }, (_, t) => Math.max(0, Math.round(LEVEL * FACTOR[t % 7] + NOISE * normal(r0))));

/* ---------- Lesson 1: forecasts ---------- */
const recent = history.slice(-70);                 // ten weeks: 49 days to learn from, 21 days to test on
const TRAIN = 49;
const factors = y => { const m = mean(y); return DAYS.map((_, k) => mean(y.filter((_, t) => t % 7 === k)) / m); };
const smooth = (y, a) => { const f = [mean(y.slice(0, 7))]; for (let t = 1; t < y.length; t++) f[t] = a * y[t - 1] + (1 - a) * f[t - 1]; return f; };   // f[t] uses days before t
const methods = {
  naive: y => y.map((_, t) => t ? y[t - 1] : y[0]),
  average7: y => y.map((_, t) => t >= 7 ? mean(y.slice(t - 7, t)) : mean(y.slice(0, 7))),
  seasonal: y => y.map((_, t) => t >= 7 ? y[t - 7] : y[t]),
  ses: (y, a = .3) => smooth(y, a),
  sesWeek: (y, a = .1) => { const s = factors(y.slice(0, TRAIN)); return smooth(y.map((v, t) => v / s[t % 7]), a).map((v, t) => v * s[t % 7]); }
};
const testMAE = f => mean(recent.map((v, t) => Math.abs(v - f[t])).slice(TRAIN));
const scale = mean(recent.slice(1, TRAIN).map((v, i) => Math.abs(v - recent[i])));       // naive MAE on the 49 learning days
const mase = f => testMAE(f) / scale;

/* ---------- Lesson 2: one order for one day (money in thousand VND) ---------- */
const PRICE = 40, COST = 14, SALVAGE = 4, CU = PRICE - COST, CO = COST - SALVAGE, CR = CU / (CU + CO);
const profit = (q, d) => PRICE * Math.min(q, d) + SALVAGE * Math.max(0, q - d) - COST * q;
const mismatch = (q, d) => CU * Math.max(0, d - q) + CO * Math.max(0, q - d);
const quantile = (a, p) => { const s = [...a].sort((x, y) => x - y); return s[Math.max(0, Math.ceil(p * s.length - 1e-9) - 1)]; };   // smallest value with share <= it at least p
const expProfit = q => mean(history.map(d => profit(q, d)));
const sells = q => history.filter(d => d >= q).length / history.length;      // chance that cup number q is sold
const qBest = quantile(history, CR);
const learn = history.slice(0, 364), test = history.slice(364);
const policies = () => { const m = Math.round(mean(learn)), one = quantile(learn, CR), wd = DAYS.map((_, k) => quantile(learn.filter((_, t) => t % 7 === k), CR)), wm = DAYS.map((_, k) => Math.round(mean(learn.filter((_, t) => t % 7 === k))));
  const c = f => mean(test.map((d, t) => mismatch(f(t % 7), d)));
  return { mean: [m, c(() => m)], one: [one, c(() => one)], weekMean: [wm, c(k => wm[k])], week: [wd, c(k => wd[k])] }; };

/* ---------- Lesson 3: orders along a chain ----------
   Each stage orders what it just received as demand, plus the change in its target stock: q = in + L (new mean - old mean).
   The mean covers the last p values of `in`, or of customer demand when it is shared. */
const chain = (demand, { L, p, stages = 3, share = false }) => { const out = [demand]; let inp = demand;
  for (let k = 0; k < stages; k++) { const sig = share ? demand : inp, start = sig[0]; inp = inp.map((v, t) => v + L / p * (sig[t] - (t >= p ? sig[t - p] : start))); out.push(inp); } return out; };
const bull = (L, p) => 1 + 2 * L / p + 2 * L * L / p / p;
const customers = (n, seed = 5, sd = 10) => { const r = rng(seed); return Array.from({ length: n }, () => 100 + sd * normal(r)); };
const ratios = (o, cut = 200) => { const v0 = variance(o[0].slice(cut)); return o.map(a => variance(a.slice(cut)) / v0); };

window.Model = { rng, normal, mean, variance, DAYS, history, recent, TRAIN, factors, smooth, methods, testMAE, scale, mase, PRICE, COST, SALVAGE, CU, CO, CR, profit, mismatch, quantile, expProfit, sells, qBest, policies, chain, bull, customers, ratios, FACTOR, LEVEL, NOISE };
})();
