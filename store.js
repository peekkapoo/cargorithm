/* The case for stage 0: a small store, 8 products, 28 days. Invented data from a fixed seed. Money in thousand VND. */
const Store = (() => { const r = Model.rng(41), products = [
    ['R01', 'Jasmine rice 5 kg', 'Staples', 92, 118, 6, 40], ['N01', 'Instant noodles', 'Staples', 3, 5, 55, 300], ['C01', 'Canned coffee', 'Drinks', 9, 14, 38, 190], ['W01', 'Bottled water 1.5 L', 'Drinks', 7, 11, 30, 130],
    ['M01', 'Fresh milk 1 L', 'Fresh', 27, 36, 14, 46], ['E01', 'Eggs, box of 10', 'Fresh', 24, 32, 18, 62], ['S01', 'Shampoo 650 ml', 'Home', 78, 112, 2, 36], ['T01', 'Toothpaste', 'Home', 25, 39, 4, 34]
  ].map(([sku, name, category, cost, price, mean, level]) => ({ sku, name, category, cost, price, mean, level }));
  const start = Date.UTC(2027, 2, 1), daily = []; const stock = Object.fromEntries(products.map(p => [p.sku, p.level]));
  for (let t = 0; t < 28; t++) { const date = new Date(start + t * 864e5).toISOString().slice(0, 10), wd = t % 7; for (const p of products) { const opening = stock[p.sku]; let received = 0; if (t && (wd === 0 || wd === 3)) { received = r() < .12 ? 0 : Math.max(0, p.level - opening); }
      const m = p.mean * (wd > 4 ? 1.3 : .92), asked = Math.max(0, Math.round(m + Math.sqrt(m) * 1.15 * Model.normal(r))), sold = Math.min(asked, opening + received), closing = opening + received - sold; stock[p.sku] = closing; daily.push({ date, sku: p.sku, opening, received, asked, sold, closing }); } }
  const csv = (rows, cols) => cols.join(',') + '\n' + rows.map(o => cols.map(c => /,/.test(o[c]) ? `"${o[c]}"` : o[c]).join(',')).join('\n') + '\n';
  const files = { 'products.csv': csv(products, ['sku', 'name', 'category', 'cost', 'price']), 'daily.csv': csv(daily, ['date', 'sku', 'opening', 'received', 'asked', 'sold', 'closing']) };
  const sum = (a, f) => a.reduce((s, x) => s + f(x), 0), of = Object.fromEntries(products.map(p => [p.sku, p]));
  const kpi = rows => { const cogs = sum(rows, x => x.sold * of[x.sku].cost), rev = sum(rows, x => x.sold * of[x.sku].price), inv = sum(rows, x => x.closing * of[x.sku].cost) / 28, asked = sum(rows, x => x.asked), sold = sum(rows, x => x.sold); return { cogs, rev, inv, asked, sold, fill: sold / asked, lost: sum(rows, x => (x.asked - x.sold) * (of[x.sku].price - of[x.sku].cost)), margin: (rev - cogs) / rev, turns: cogs * 365 / 28 / inv, dos: inv / (cogs / 28), out: rows.filter(x => x.closing === 0).length }; };
  const one = sku => daily.filter(x => x.sku === sku);
  return { products, daily, files, kpi, one, of, sum, total: kpi(daily), by: Object.fromEntries(products.map(p => [p.sku, kpi(one(p.sku))])), milk: one('M01').map(x => x.sold) }; })();
