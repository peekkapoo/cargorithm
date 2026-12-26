/* Weekly numbers of the export orders for lesson D7, from sql/export.json and the zones in sql/run.js:
     node tools/pack-weekly.cjs
   Weeks from Monday 6 December 2010 to Sunday 4 December 2011. The week after Christmas had no orders. An order counts if it has goods with a positive quantity; postage and lines written by hand are left out, credits are negative quantities. */
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const d = JSON.parse(read('sql/export.json')), Z = Object.fromEntries(eval(read('sql/run.js').match(/const ZONES = (\[[\s\S]*?\]);\n/)[1]).map(z => [z[0], z])), t0 = Date.UTC(2010, 11, 1), W = {};
for (const [, customer, m, k, l] of d.orders) {
  const t = new Date(t0 + m * 6e4), monday = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate() - (t.getUTCDay() + 6) % 7)).toISOString().slice(0, 10);
  if (monday < '2010-12-06' || monday > '2011-11-28') continue;
  const w = W[monday] ??= { orders: 0, goods: 0, credits: 0, freight: 0, who: new Set(), largest: 0, o: [0, 0, 0, 0], g: [0, 0, 0, 0], docs: 0 }; w.docs++;
  let g = 0; for (const x of l.split(' ')) { const [p, q, u] = x.split(','); if (!/^\d/.test(d.products[parseInt(p, 36)][0])) continue; if (q > 0) g += q * u; else w.credits -= q * u; }
  if (g > 0) { w.orders++; w.goods += g; if (customer) w.who.add(customer); w.largest = Math.max(w.largest, g); const z = Z[d.countries[k]]; if (z) { w.freight += z[2]; w.o[z[1] - 1]++; w.g[z[1] - 1] += g; } }
}
const rows = Object.entries(W).sort().map(([k, w]) => [k, w.docs, w.orders, w.who.size, Math.round(w.goods), Math.round(w.credits), w.freight, Math.round(w.largest), w.o.join('/'), w.g.map(Math.round).join('/')].join(','));
fs.writeFileSync(path.join(ROOT, 'data/d7-export-weeks.js'), `/* Real data for D7, made by tools/pack-weekly.cjs from sql/export.json: ${rows.length} weeks of export orders. The freight is invented (see D3). See the source \`ret\`. */
const Weeks = '${rows.join(' ')}'.split(' ').map(s => { const [week, docs, orders, customers, goods, credits, freight, largest, o, g] = s.split(','); return { week, docs: +docs, orders: +orders, customers: +customers, goods: +goods, credits: +credits, freight: +freight, largest: +largest, zo: o.split('/').map(Number), zg: g.split('/').map(Number) }; });
Store.files['weeks.csv'] = 'week,orders,customers,goods,credits,freight,largest\\n' + Weeks.map(w => [w.week, w.orders, w.customers, w.goods, w.credits, w.freight, w.largest].join(',')).join('\\n') + '\\n';
`); console.log(rows.length, 'weeks');
