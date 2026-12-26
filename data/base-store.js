/* The case for stage 0: a small store, 8 products, 28 days. Invented data from a fixed seed. Money in thousand VND. */
const Store = (() => { const r = Model.rng(41), products = [
    ['R01', 'Jasmine rice 5 kg', 'Staples', 92, 118, 6, 40], ['N01', 'Instant noodles', 'Staples', 3, 5, 55, 300], ['C01', 'Canned coffee', 'Drinks', 9, 14, 38, 190], ['W01', 'Bottled water 1.5 L', 'Drinks', 7, 11, 30, 130],
    ['M01', 'Fresh milk 1 L', 'Fresh', 27, 36, 14, 46], ['E01', 'Eggs, box of 10', 'Fresh', 24, 32, 18, 62], ['S01', 'Shampoo 650 ml', 'Home', 78, 112, 2, 36], ['T01', 'Toothpaste', 'Home', 25, 39, 4, 34]
  ].map(([sku, name, category, cost, price, mean, level]) => ({ sku, name, category, cost, price, mean, level }));
  const start = Date.UTC(2027, 2, 1), daily = []; const stock = Object.fromEntries(products.map(p => [p.sku, p.level]));
  for (let t = 0; t < 28; t++) { const date = new Date(start + t * 864e5).toISOString().slice(0, 10), wd = t % 7; for (const p of products) { const opening = stock[p.sku]; let received = 0; if (t && (wd === 0 || wd === 3)) { received = r() < .12 ? 0 : Math.max(0, p.level - opening); }
      const m = p.mean * (wd > 4 ? 1.3 : .92), asked = Math.max(0, Math.round(m + Math.sqrt(m) * 1.15 * Model.normal(r))), sold = Math.min(asked, opening + received), closing = opening + received - sold; stock[p.sku] = closing; daily.push({ date, sku: p.sku, opening, received, asked, sold, closing }); } }
  const sum = (a, f) => a.reduce((s, x) => s + f(x), 0), of = Object.fromEntries(products.map(p => [p.sku, p]));
  const one = sku => daily.filter(x => x.sku === sku);
  const csv = (rows, cols) => cols.join(',') + '\n' + rows.map(o => cols.map(c => /,/.test(o[c]) ? `"${o[c]}"` : o[c]).join(',')).join('\n') + '\n';
  /* One cycle runs from one delivery to the next. `missed`: a planned delivery inside it did not come. */
  const planned = t => t > 0 && (t % 7 === 0 || t % 7 === 3);
  const came = sku => one(sku).map((x, t) => x.received > 0 ? t : -1).filter(t => t > 0);
  const cycles = sku => { const r = one(sku), a = [0, ...came(sku)]; return a.map((from, i) => { const to = a[i + 1] ?? 28, d = r.slice(from, to); return { from, to, asked: sum(d, x => x.asked), lost: sum(d, x => x.asked - x.sold), missed: d.some((_, j) => j && planned(from + j)) }; }); };
  /* The same 28 days with another shelf level. `days`: the days on which a delivery comes. */
  const replay = (sku, level, days = came(sku)) => { const p = of[sku]; let st = level, sold = 0, asked = 0, eve = 0; one(sku).forEach((x, t) => { if (days.includes(t)) st = level; const q = Math.min(st, x.asked); st -= q; sold += q; asked += x.asked; eve += st; }); return { fill: sold / asked, short: asked - sold, lost: (asked - sold) * (p.price - p.cost), avg: eve / 28, eve }; };
  /* What the clerk's own file looks like. Every fault can be found, and most can be repaired from the other cells. */
  const raw = () => { const a = daily.map(x => ({ ...x })), at = (d, s) => a.find(x => x.date === '2027-03-' + d && x.sku === s), set = (d, s, k, f) => { const x = at(d, s); x[k] = f(x[k]); };
    set('02', 'M01', 'sku', () => 'm01'); set('11', 'E01', 'sku', () => 'E01 '); set('19', 'C01', 'sku', () => 'c01'); set('05', 'N01', 'sold', v => v + ' pcs'); set('16', 'R01', 'asked', v => v + ' pcs'); set('22', 'W01', 'closing', v => v + ' pcs');
    set('08', 'M01', 'closing', () => ''); set('13', 'T01', 'closing', () => ''); set('20', 'N01', 'sold', () => ''); set('18', 'S01', 'date', () => '18/03/2027'); set('18', 'T01', 'date', () => '18/03/2027'); set('12', 'W01', 'closing', v => +String(v).split('').reverse().join('')); set('25', 'N01', 'closing', v => v + 100);
    const dup = [['09', 'M01'], ['09', 'E01'], ['26', 'C01']]; for (const [d, s] of dup) { const x = at(d, s); a.splice(a.indexOf(x) + 1, 0, { ...x }); } return a; };
  const files = { 'products.csv': csv(products, ['sku', 'name', 'category', 'cost', 'price']), 'daily.csv': csv(daily, ['date', 'sku', 'opening', 'received', 'asked', 'sold', 'closing']), 'daily_raw.csv': csv(raw(), ['date', 'sku', 'opening', 'received', 'asked', 'sold', 'closing']) };
  const kpi = rows => { const cogs = sum(rows, x => x.sold * of[x.sku].cost), rev = sum(rows, x => x.sold * of[x.sku].price), inv = sum(rows, x => x.closing * of[x.sku].cost) / 28, asked = sum(rows, x => x.asked), sold = sum(rows, x => x.sold); return { cogs, rev, inv, asked, sold, fill: sold / asked, lost: sum(rows, x => (x.asked - x.sold) * (of[x.sku].price - of[x.sku].cost)), margin: (rev - cogs) / rev, turns: cogs * 365 / 28 / inv, dos: inv / (cogs / 28), out: rows.filter(x => x.closing === 0).length }; };
  return { products, daily, files, kpi, cycles, replay, came, planned, one, of, sum, total: kpi(daily), by: Object.fromEntries(products.map(p => [p.sku, kpi(one(p.sku))])), milk: one('M01').map(x => x.sold) }; })();
