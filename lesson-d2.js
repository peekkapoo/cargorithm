/* D2: tables. Data: store.js. All programs run in the page with pandas 2.2 (py/pkg). */
{ const R = String.raw, D = Store.daily, NAME = Object.fromEntries(Store.products.map(p => [p.sku, p.name]));
const DAILY = R`import pandas as pd

daily = pd.read_csv("daily.csv")
`;
const tab = (cols, rows, cls = '') => `<table class="grid ${cls}"><thead><tr>${cols.map(c => `<th${/sku|date|name|category/.test(c) ? '' : ' class="n"'}>${c}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr${r._c ? ` class="${r._c}"` : ''}>${cols.map(c => `<td${/sku|date|name|category/.test(c) ? '' : ' class="n"'}>${r[c] ?? ''}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
/* Small random tables for the drills. */
const add = (a, b) => a + b, CODES = ['M01', 'E01', 'C01', 'R01', 'N01', 'W01', 'S01', 'T01'], SKU = (r, n) => { const a = [...CODES]; return Array.from({ length: n }, () => a.splice(r.int(0, a.length - 1), 1)[0]); };
const mixed = (r, K, n) => { const a = [...K, ...K, ...Array.from({ length: n - 2 * K.length }, () => r.pick(K))].map(k => [k, r.int(2, 40)]); for (let i = a.length - 1; i; i--) { const j = r.int(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const small = (cols, rows) => `<div class="scroll mini-t"><table class="grid"><thead><tr>${cols.map((c, i) => `<th${i ? ' class="n"' : ''}>${c}</th>`).join('')}</tr></thead><tbody>${rows.map(x => `<tr>${x.map((v, i) => `<td${i ? ' class="n"' : ''}>${v}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const pair = (L, P) => `<div class="mini-p">${small(['sku', 'sold'], L)}${small(['sku', 'price'], P)}</div>`;
// Three known products, one of them perhaps entered twice, and one sale without a product.
const tables = r => { const K = SKU(r, 4), dup = r.int(0, 1), P = [...K.slice(0, 3), ...(dup ? [K[r.int(0, 1)]] : [])].map(k => [k, 5 * (2 + CODES.indexOf(k))]), L = [K[0], K[1], K[3], ...Array.from({ length: r.int(1, 3) }, () => K[r.int(0, 3)])].map(k => [k, r.int(2, 30)]); return { K, L, P, n: k => P.filter(x => x[0] === k).length }; };
Lessons.d2 = { code: 'D2', title: 'Tables: from Excel to pandas', lead: 'Almost all business data are tables. Four moves answer most questions about them: filter, add a column, group, and join. You will see each move, build it by hand, and then write it in one line.', strands: {},
  days: [['A good table', ['ask', 'tidy', 'load', 'filter'], 55, 'You will recognize a table that a computer can use, and pull out the rows you need.'],
    ['New columns and groups', ['column', 'group', 'inside', 'agg', 'drill2'], 65, 'You will turn 224 rows into 8 answers, and know what happens inside.'],
    ['Joining two tables', ['join', 'merge', 'byhand', 'excel', 'limits', 'drill3'], 70, 'You will combine sales with prices, and catch the mistake that doubles revenue.']],
  sections: [
  { id: 'ask', lens: 'sc', title: 'Which product costs us the most sales?', html: R`
<p>Our store has 8 products and kept records for 28 days. That makes $8 \times 28 = 224$ rows. Each evening the clerk wrote down six things, including how many units customers <b>asked for</b>, even if the shelf was empty. Here are the first rows:</p>
<div class="scroll">${tab(['date', 'sku', 'opening', 'received', 'asked', 'sold', 'closing'], D.slice(0, 8))}</div>
<p>The owner asks: "Which product makes us lose the most money because the shelf is empty?" The answer is in this table. Nobody can see it there.</p>
<div data-ask="0"></div>
<p>You will answer the question at the end of day 3. The data are invented, but the way to the answer is the one you would use at work.</p>` },
  { id: 'tidy', lens: 'data', title: 'One row, one observation', html: R`
<p>A table is easy to work with when it is [[tidy::Each variable is a column, each observation is a row, and each kind of thing has its own table]]. Every column is one variable. Every row is one observation. Each kind of thing has its own table. {{tdy}} In our table one row is "one product on one day". Say this sentence for every table you open. If you cannot finish it, stop and find out.</p>
<p>Broman and Woo collected rules for spreadsheets that prevent most later trouble. {{bro}} Here is a sheet that breaks six of them. Click everything that would hurt a computer.</p>
<div data-fig="messy"></div>
<div class="key"><p><b>Keep the raw file untouched.</b> Make changes in a copy, or better in code. Then you can always start again, and everybody can see what you did.</p></div>` },
  { id: 'load', lens: 'tech', title: 'Load a file and look at it first', html: R`
<p>[[pandas::The Python library for tables. A table in pandas is called a DataFrame]] is the Python library for tables. A table is called a [[DataFrame::A table in pandas: named columns, and rows with an index]]. It runs inside this page. The first program with pandas loads 36 MB, once. After that it is quick. You can copy every program into a notebook on <a href="https://colab.research.google.com/" target="_blank" rel="noopener">Google Colab</a>, where it works in the same way.</p>
<div data-run="2"></div>
<p>Do these four checks with every new file: how many rows, which columns, which types, what is missing. If a number column has a text type, a cell contains something like "12 pcs". If you expected 224 rows and see 220, find the four missing rows before you calculate anything.</p>` },
  { id: 'filter', lens: 'data', title: 'Filter: keep the rows you need', html: R`
<p>A filter is a question to every row. <code>daily["closing"] == 0</code> gives a column of True and False, one per row. Put it into square brackets, and only the True rows stay.</p>
<div data-run="3"></div>
<p>Two rules for more than one condition. Put each condition in its own brackets. Join them with <code>&amp;</code> for "and" or <code>|</code> for "or".</p>
<div data-ask="1"></div>` },
  { id: 'column', lens: 'data', title: 'A new column, without a loop', html: R`
<p>In lesson D1 you wrote a loop to calculate one result per value. In pandas you write the formula once for whole columns:</p>
<pre class="show">daily["lost"] = daily["asked"] - daily["sold"]</pre>
<p>Row by row, <code>lost</code> becomes asked minus sold. In mathematical notation this is $l_i = a_i - s_i$ for every $i$. It is shorter than a loop and much faster on large tables.</p>
<div data-run="4"></div>` },
  { id: 'group', lens: 'data', title: 'Group: split, calculate, combine', html: R`
<p>"Per product", "per day", "per category". Whenever a question contains the word <b>per</b>, you need a group. The table is split into small tables, something is calculated in each, and the results are put together. Try it on 12 rows.</p>
<div data-fig="lab"></div>
<p>Notice what changes: the <b>meaning of a row</b>. Before, one row was a product on a day. After grouping by <code>sku</code>, one row is a product. The day is gone, and you cannot bring it back.</p>` },
  { id: 'inside', lens: 'tech', title: 'Build it by hand once', html: R`
<p>You already wrote this program at the end of day 3 in lesson D1. Now it works on the real file, which this page puts next to your code. <code>csv.DictReader</code> reads the file row by row. Each row is a dictionary, and every value is <b>text</b>.</p>
<div data-run="0"></div>` },
  { id: 'agg', lens: 'data', title: 'The same in one line', html: R`
<p><code>groupby</code> names the column that splits the table. <code>agg</code> says what to calculate, one new column per line.</p>
<div data-run="5"></div>
<p>The last column is the [[fill rate::Units delivered from stock divided by units asked for]]: units sold divided by units asked for. Look at the order of the steps. First both sums, then one division. The other way, one fill rate per day and then their average, would give a quiet day the same weight as a busy one. You met this mistake in T1 as "averaging averages".</p>
<div data-ask="2"></div>` },
  { id: 'drill2', lens: 'data', title: 'Practice for day 2', html: R`<p>Small tables, new numbers each time. Do them by hand. Later, when a program gives a strange total, this is how you check it.</p><div data-drills="0-4"></div>` },
  { id: 'join', lens: 'data', title: 'Join: bring in what another table knows', html: R`
<p>The sales table has no prices. They are in a second table with one row per product. That is good design: if the price of milk were written on 28 rows, one day somebody would change only 27 of them.</p>
<p>A [[join::Combining two tables by matching the values of a shared column, the key]] looks up each row of the left table in the right table, by a column that both have. This column is the [[key::A column that identifies a row, such as the product code]].</p>
<div data-fig="join"></div>
<ul><li><b>Left join:</b> keep every row of the left table. If there is no match, the new cells are empty.</li><li><b>Inner join:</b> keep only rows with a match. Rows disappear without a warning.</li></ul>
<p>Switch on the duplicate and look at the revenue. If the key appears twice in the right table, every matching row is copied. Revenue doubles, and no error appears. This is one of the most expensive mistakes in data work, and one line prevents it.</p>` },
  { id: 'merge', lens: 'tech', title: 'Join in pandas, with a guard', html: R`
<div data-run="6"></div>
<p><code>validate="many_to_one"</code> is the guard. It means: many sales rows may share one product, but each product may appear only once on the right. If that is not true, pandas stops with an error, and that is what you want.</p>
<p>So the answer to the owner's question is <b>${NAME.C01}</b>, with ${fmt(Store.by.C01.lost)} thousand VND of lost profit, closely followed by eggs with ${fmt(Store.by.E01.lost)}. Eggs have the worse fill rate, ${fmt(Store.by.E01.fill * 100, 1)}% against ${fmt(Store.by.C01.fill * 100, 1)}%, but fewer units and money are involved. "What is worst?" depends on what you measure. This is the subject of the next lesson.</p>` },
  { id: 'byhand', lens: 'tech', title: 'The whole question in plain Python', html: R`
<p>Now do it once yourself, in the page. You have all the parts: read a file, a dictionary as a price list, a dictionary for totals.</p>
<div data-run="1"></div>` },
  { id: 'excel', lens: 'data', title: 'From Excel to pandas', html: R`
<p>If you know Excel, you know these ideas already. Only the words change.</p>
<div class="scroll"><table><thead><tr><th>Move</th><th>Excel</th><th>pandas</th></tr></thead><tbody>
<tr><td>Filter rows</td><td>Filter, or <code>FILTER()</code></td><td><code>df[df["x"] &gt; 5]</code></td></tr><tr><td>Sort</td><td>Sort, or <code>SORT()</code></td><td><code>df.sort_values("x")</code></td></tr><tr><td>New column</td><td>A formula, filled down</td><td><code>df["z"] = df["x"] * df["y"]</code></td></tr><tr><td>Total per group</td><td>PivotTable, or <code>SUMIFS()</code></td><td><code>df.groupby("g")["x"].sum()</code></td></tr><tr><td>Look up</td><td><code>XLOOKUP()</code></td><td><code>df.merge(other, on="key")</code></td></tr></tbody></table></div>
<p><b>When is Excel the better tool?</b> For a small table that you look at once, or that a colleague must edit. <b>When is code better?</b> When the work repeats, when the table is large, or when somebody must be able to check every step. An Excel sheet shows results. A program also shows how you got them.</p>` },
  { id: 'limits', lens: 'data', title: 'Where tables lie', html: R`
<ul><li><b>Missing is not zero.</b> An empty cell may mean "no sales", "store closed" or "clerk forgot". pandas skips empty cells when it calculates an average. If they were real zeros, your average is too high.</li><li><b>Sales are not demand.</b> Without the column <code>asked</code>, eggs would look like a product that sells ${fmt(Store.by.E01.sold / 28, 1)} a day. Customers wanted ${fmt(Store.by.E01.asked / 28, 1)}. Most real stores do not have this column.</li><li><b>Codes that look like numbers.</b> A product code "00123" read as a number becomes 123, and the join finds nothing. Read codes as text: <code>dtype={"sku": str}</code>.</li><li><b>Row counts.</b> Write down the number of rows before and after every filter and join. It is the cheapest test there is.</li></ul>` },
  { id: 'drill3', lens: 'data', title: 'Practice for day 3', html: R`<p>Count the rows before you join, and say how many you expect after it. This habit finds most join mistakes.</p><div data-drills="4-8"></div>` }],
  asks: [
    { q: 'Before any calculation: what do you need to answer the owner\'s question?', opts: [['Units not served, and the profit per unit', 'Lost money = lost units × profit per unit. The first is in this table, the second is not. So we will need another table.'], ['Only the number of days with an empty shelf', 'A shelf that is empty at closing time may have lost 1 customer or 30.'], ['Only the units sold', 'What was sold was not lost. We need what customers asked for and did not get.']] },
    { q: 'Which line keeps the rows for milk with an empty shelf?', opts: [['<code>daily[(daily["sku"] == "M01") & (daily["closing"] == 0)]</code>', 'Two conditions, each in brackets, joined by &.'], ['<code>daily[daily["sku"] == "M01" and daily["closing"] == 0]</code>', '<code>and</code> works for one True or False. Here there are 224 of them. pandas needs &.'], ['<code>daily[(daily["sku"] = "M01") & (daily["closing"] = 0)]</code>', 'One equals sign gives a name. A question needs two.']] },
    { q: 'You group the 224 rows by <code>date</code>. How many rows does the result have?', num: 28, tol: .01, hint: 'One row per group. How many different dates are there?', why: 'There are 28 dates. Each group had 8 rows, one per product.' }],
  runs: [
    { files: 1, task: 'Calculate <code>sold</code>, a dictionary with the total units sold per product, from the file <code>daily.csv</code>.', start: R`
import csv

sold = {}
for row in csv.DictReader(open("daily.csv")):
    sku = row["sku"]
    

print(sold)`, check: R`
assert len(sold) == 8, f"There should be 8 products. You have {len(sold)}."
assert all(isinstance(v, int) for v in sold.values()), "The totals should be numbers. Values from a file are text: use int()."
assert sold["M01"] == ${Store.by.M01.sold} and sold["E01"] == ${Store.by.E01.sold}, "Milk should be ${Store.by.M01.sold}. Do you add every row to the total so far?"`, hint: '<code>sold[sku] = sold.get(sku, 0) + int(row["sold"])</code>', answer: R`
import csv

sold = {}
for row in csv.DictReader(open("daily.csv")):
    sku = row["sku"]
    sold[sku] = sold.get(sku, 0) + int(row["sold"])

print(sold)`, done: 'Split by key, add, combine in a dictionary. This is what <code>groupby("sku")["sold"].sum()</code> does.' },
    { files: 1, task: 'Calculate <code>lost</code>, a dictionary with the lost profit per product: (asked − sold) × (price − cost). The files are <code>daily.csv</code> and <code>products.csv</code>.', start: R`
import csv

unit_profit = {}
for row in csv.DictReader(open("products.csv")):
    

lost = {}
for row in csv.DictReader(open("daily.csv")):
    

for sku in sorted(lost, key=lost.get, reverse=True):
    print(sku, lost[sku])`, check: R`
assert len(unit_profit) == 8, "First fill unit_profit: one entry per product, price minus cost."
assert unit_profit["M01"] == 9, "Milk earns 36 - 27 = 9 per carton."
assert len(lost) == 8, "lost should have all 8 products, also those with 0."
assert lost["C01"] == ${Store.by.C01.lost} and lost["E01"] == ${Store.by.E01.lost}, "Canned coffee should be ${Store.by.C01.lost}. Check the units: asked minus sold."`, hint: 'First loop: <code>unit_profit[row["sku"]] = int(row["price"]) - int(row["cost"])</code>. In the second loop use <code>unit_profit[row["sku"]]</code>. This is the join.', answer: R`
import csv

unit_profit = {}
for row in csv.DictReader(open("products.csv")):
    unit_profit[row["sku"]] = int(row["price"]) - int(row["cost"])

lost = {}
for row in csv.DictReader(open("daily.csv")):
    sku = row["sku"]
    units = int(row["asked"]) - int(row["sold"])
    lost[sku] = lost.get(sku, 0) + units * unit_profit[sku]

for sku in sorted(lost, key=lost.get, reverse=True):
    print(sku, lost[sku])`, done: 'You wrote a join and a group without any library. Everything else is convenience.' },
    { files: 1, task: 'Replace each <code>___</code>. You want the size of the table, the first three rows, the types, and the number of empty cells in each column. Then set <code>rows</code> to the number of rows.', start: DAILY + R`
print(daily.___)              # number of rows and columns, no brackets
print(daily.___(3))           # the first three rows
print(daily.dtypes)           # the type of each column
print(daily.isna().___())     # empty cells per column
rows = `, check: R`
assert "(224, 7)" in out, "The size of a table is daily.shape, without brackets after it."
assert "opening" in out and "2027-03-01" in out, "daily.head(3) shows the first three rows."
assert rows == 224, "rows should be 224. len(daily) and daily.shape[0] both give it."`, hint: 'The three words are <code>shape</code>, <code>head</code> and <code>sum</code>. <code>isna()</code> gives True and False, and a sum counts the True.', answer: DAILY + R`
print(daily.shape)            # number of rows and columns, no brackets
print(daily.head(3))          # the first three rows
print(daily.dtypes)           # the type of each column
print(daily.isna().sum())     # empty cells per column
rows = len(daily)`, done: 'No cell is empty, and the numbers are whole numbers. Good. This was real pandas, not an imitation.' },
    { files: 1, task: 'Set <code>empty</code> to the rows where the shelf was empty in the evening. Then set <code>top</code> to the same rows, sorted so that the largest demand is on top.', start: DAILY + R`
empty = 
print(len(empty), "of", len(daily), "rows")

top = 
print(top[["date", "sku", "asked", "sold"]].head(5))`, check: R`
assert len(empty) == ${Store.daily.filter(x => x.closing === 0).length} and (empty["closing"] == 0).all(), "Keep the rows where closing is 0: daily[daily['closing'] == 0]."
assert len(top) == len(empty), "top has the same rows as empty, only in another order."
assert top["asked"].is_monotonic_decreasing, "Sort by asked, from large to small: ascending=False."`, hint: '<code>daily[daily["closing"] == 0]</code> and <code>empty.sort_values("asked", ascending=False)</code>.', answer: DAILY + R`
empty = daily[daily["closing"] == 0]
print(len(empty), "of", len(daily), "rows")

top = empty.sort_values("asked", ascending=False)
print(top[["date", "sku", "asked", "sold"]].head(5))` },
    { files: 1, task: 'Add two columns to <code>daily</code>: <code>lost</code>, the units that customers did not get, and <code>empty</code>, True if the shelf was empty in the evening. Then set <code>total_lost</code> and <code>share_empty</code>.', start: DAILY + R`
daily["lost"] = 
daily["empty"] = 

total_lost = 
share_empty =                 # share of all rows with an empty shelf
print(total_lost, share_empty)`, check: R`
assert "lost" in daily and daily["lost"].sum() == ${Store.total.asked - Store.total.sold}, "lost is asked minus sold."
assert daily["empty"].dtype == bool, "empty should be True or False: daily['closing'] == 0."
assert total_lost == ${Store.total.asked - Store.total.sold}, "Add the column lost with .sum()."
assert abs(share_empty - ${Store.daily.filter(x => x.closing === 0).length / 224}) < 1e-9, "The share is the number of True divided by 224. There is a shorter way: the mean of True and False."`, hint: 'The average of True and False is the share of True: <code>daily["empty"].mean()</code>.', answer: DAILY + R`
daily["lost"] = daily["asked"] - daily["sold"]
daily["empty"] = daily["closing"] == 0

total_lost = daily["lost"].sum()
share_empty = daily["empty"].mean()                 # share of all rows with an empty shelf
print(total_lost, share_empty)`, done: 'The mean of True and False is the share of True. This small trick is used everywhere in data work.' },
    { files: 1, task: 'Build <code>by_sku</code>: one row per product with <code>asked</code>, <code>sold</code> and <code>fill_rate</code>, the worst fill rate first.', start: DAILY + R`
by_sku = daily.groupby("sku").agg(
    asked=("asked", "sum"),

)
by_sku["fill_rate"] = 
by_sku = 
print(by_sku.round(3))`, check: R`
assert len(by_sku) == 8 and {"asked", "sold", "fill_rate"} <= set(by_sku.columns), "by_sku needs 8 rows and the columns asked, sold and fill_rate."
assert abs(by_sku.loc["E01", "fill_rate"] - ${Store.by.E01.fill}) < 1e-9, "Eggs should be 0.795. Divide the two sums."
assert by_sku.index[0] == "E01", "Sort by fill_rate, the smallest first, and store the sorted table in by_sku."`, hint: 'The second line in <code>agg</code> looks like the first one. Then <code>by_sku["sold"] / by_sku["asked"]</code>, and <code>sort_values("fill_rate")</code>.', answer: DAILY + R`
by_sku = daily.groupby("sku").agg(
    asked=("asked", "sum"),
    sold=("sold", "sum"),
)
by_sku["fill_rate"] = by_sku["sold"] / by_sku["asked"]
by_sku = by_sku.sort_values("fill_rate")
print(by_sku.round(3))` },
    { files: 1, task: 'Join the prices, calculate the column <code>lost_profit</code>, and set <code>answer</code> to the lost profit per product name, the largest first.', start: DAILY + R`products = pd.read_csv("products.csv")

full = daily.merge(products, on="sku", how="left", validate="many_to_one")
print(len(daily), len(full))        # the row count must not change

full["lost_profit"] = 
answer = 
print(answer.head(4))`, check: R`
assert len(full) == 224, "The join must keep 224 rows."
assert full["lost_profit"].sum() == ${Store.total.lost}, "(asked - sold) times (price - cost), for whole columns."
assert answer.index[0] == "Canned coffee" and answer.iloc[0] == ${Store.by.C01.lost}, "Group by name, take the sum of lost_profit, and sort with ascending=False."`, hint: '<code>full.groupby("name")["lost_profit"].sum().sort_values(ascending=False)</code>', answer: DAILY + R`products = pd.read_csv("products.csv")

full = daily.merge(products, on="sku", how="left", validate="many_to_one")
print(len(daily), len(full))        # the row count must not change

full["lost_profit"] = (full["asked"] - full["sold"]) * (full["price"] - full["cost"])
answer = full.groupby("name")["lost_profit"].sum().sort_values(ascending=False)
print(answer.head(4))`, done: 'Write a second entry for M01 into <code>products</code> and run it again. <code>validate</code> stops the program. Remove <code>validate</code>, and nobody warns you.' }],
  drills: [
    { s: 'Total of one group', make: r => { const K = SKU(r, 3), rows = mixed(r, K, 7), k = r.pick(K), v = rows.filter(x => x[0] === k).map(x => x[1]); return { q: `${small(['sku', 'sold'], rows)}<code>df.groupby("sku")["sold"].sum()</code> gives one number per product. What is the number for ${k}?`, num: v.reduce(add), hint: `Mark the rows with ${k} first. Ignore all others.`, steps: [`Rows with ${k}: ${v.join(', ')}`, `$${v.join(' + ')} = ${v.reduce(add)}$`] }; } },
    { s: 'Average of one group', make: r => { const K = SKU(r, 3), rows = mixed(r, K, 7), k = r.pick(K), v = rows.filter(x => x[0] === k).map(x => x[1]), m = v.reduce(add) / v.length; return { q: `${small(['sku', 'sold'], rows)}What does <code>df.groupby("sku")["sold"].mean()</code> give for ${k}? One decimal.`, num: m, tol: .06, hint: 'Divide by the number of rows in this group, not by all rows.', steps: [`Rows with ${k}: ${v.join(', ')}. That is ${v.length}.`, `$${v.reduce(add)}/${v.length} = ${fmt(m, 1)}$`] }; } },
    { s: 'Rows after grouping', make: r => { const a = r.int(3, 30), b = r.int(5, 60), c = r.pick([7, 14, 28, 30]), w = r.pick([['store', a, 'one row per store'], ['product', b, 'one row per product'], ['store", "product', a * b, 'one row per pair of store and product'], ['store", "day', a * c, 'one row per pair of store and day']]); return { q: `A table has one row for each store, product and day: ${a} stores, ${b} products, ${c} days. Nothing is missing. How many rows are left after <code>groupby(["${w[0]}"])</code> and a sum?`, num: w[1], hint: 'What does one row mean after the group? Count how many of those exist.', steps: [`After the group: ${w[2]}.`, w[1] === a * b ? `$${a} \\times ${b} = ${w[1]}$` : w[1] === a * c && w[0].includes('day') ? `$${a} \\times ${c} = ${w[1]}$` : `There are ${w[1]} of them.`] }; } },
    { s: 'Fill rate of a group', make: r => { const K = SKU(r, 2), rows = [0, 1, 0, 1, 0].map(i => { const a = r.int(20, 80); return [K[i], a, a - r.int(0, 15)]; }), k = K[0], g = rows.filter(x => x[0] === k), A = g.reduce((s, x) => s + x[1], 0), S = g.reduce((s, x) => s + x[2], 0); return { q: `${small(['sku', 'asked', 'sold'], rows)}What is the fill rate of ${k} over all its rows, in percent? One decimal.`, num: S / A * 100, tol: .06, hint: 'Two sums first, one division after. Do not average the rates of the rows.', steps: [`Asked: $${g.map(x => x[1]).join(' + ')} = ${A}$. Sold: $${g.map(x => x[2]).join(' + ')} = ${S}$`, `$${S}/${A} = ${fmt(S / A * 100, 1)}\\%$`] }; } },
    { s: 'Rows after a left join', make: r => { const { L, P, n } = tables(r); const rows = L.reduce((s, x) => s + Math.max(1, n(x[0])), 0); return { q: `${pair(L, P)}The left table is joined with the right one by <code>sku</code>, <code>how="left"</code>. How many rows does the result have?`, num: rows, hint: 'Take the left rows one by one. No match still gives one row. Two matches give two rows.', steps: [L.map(x => `${x[0]}: ${n(x[0]) || 'no match, 1'}`).join('. ') + '.', `$${L.map(x => Math.max(1, n(x[0]))).join(' + ')} = ${rows}$`] }; } },
    { s: 'Rows after an inner join', make: r => { const { L, P, n } = tables(r); const rows = L.reduce((s, x) => s + n(x[0]), 0); return { q: `${pair(L, P)}The two tables are joined by <code>sku</code>, <code>how="inner"</code>. How many rows does the result have?`, num: rows, hint: 'An inner join drops every row without a match.', steps: [L.map(x => `${x[0]}: ${n(x[0])}`).join('. ') + '.', `$${L.map(x => n(x[0])).join(' + ')} = ${rows}$`] }; } },
    { s: 'Revenue after a join', make: r => { const K = SKU(r, 3), p = Object.fromEntries(K.map(k => [k, r.int(2, 12) * 5])), L = [0, 1, 2, r.int(0, 2)].map(i => [K[i], r.int(2, 20)]), v = L.map(x => x[1] * p[x[0]]); return { q: `${pair(L, K.map(k => [k, p[k]]))}What is the total revenue after the join?`, num: v.reduce(add), hint: 'Look up the price for each sales row, multiply, then add.', steps: [L.map(x => `$${x[1]} \\times ${p[x[0]]} = ${x[1] * p[x[0]]}$`).join(', '), `$${v.join(' + ')} = ${v.reduce(add)}$`] }; } },
    { s: 'What a duplicate costs', make: r => { const K = SKU(r, 3), p = Object.fromEntries(K.map(k => [k, r.int(2, 12) * 5])), L = [0, 1, 2, 0].map(i => [K[i], r.int(2, 20)]), d = K[0], u = L.filter(x => x[0] === d).map(x => x[1]); return { q: `${pair(L, [...K.map(k => [k, p[k]]), [d, p[d]]])}Somebody entered ${d} twice in the product table. By how much is the revenue too high after the join?`, num: u.reduce(add) * p[d], hint: `Every sales row of ${d} is copied once.`, steps: [`Units of ${d}: $${u.join(' + ')} = ${u.reduce(add)}$`, `They are counted a second time: $${u.reduce(add)} \\times ${p[d]} = ${u.reduce(add) * p[d]}$`] }; } }],
  quiz: [
    { q: 'In a tidy table, what is a row?', opts: [['One observation, for example one product on one day', 'And each column is one variable.'], ['One variable, for example units sold', 'Variables are columns.'], ['One report', 'A report is made from a table. It is not a row in it.']] },
    { q: 'A table has 300 stores, 50 products and 7 days, with one row per store, product and day. How many rows?', num: 105000, tol: .5, hint: 'Each combination has its own row.', why: '$300 \\times 50 \\times 7 = 105{,}000$.' },
    { q: 'Which question needs a group?', opts: [['How many units did each category sell?', '"Each" and "per" are signs of a group.'], ['Which rows have an empty shelf?', 'This is a filter.'], ['What is the profit on every row?', 'This is a new column.']] },
    { q: 'Sales have 1,000 rows. After a left join with the product table there are 1,040. What happened?', opts: [['Some product codes appear twice in the product table', 'Each matching sales row was copied. Use <code>validate="many_to_one"</code>.'], ['Some products are missing in the product table', 'In a left join those rows stay, with empty cells. The count would not change.'], ['Forty new sales were found', 'A join does not create sales.']] },
    { q: 'Day 1: 10 asked, 5 sold. Day 2: 90 asked, 90 sold. What is the fill rate over both days, in percent?', num: 95, tol: .05, hint: 'Add first, then divide.', why: '95 sold of 100 asked. The average of 50% and 100% would be 75%, which gives a quiet day too much weight.' },
    { q: 'A column of quantities has the type text. The most likely cause is', opts: [['at least one cell has something that is not a number', 'For example "12 pcs" or "-". One such cell turns the whole column into text.'], ['the numbers are too large', 'Large numbers are still numbers.'], ['the table has too many rows', 'The number of rows does not change types.']] },
    { q: 'From lesson D1: <code>totals.get("X9", 0)</code> when the key "X9" does not exist gives', opts: [['0', 'The second value is the answer for missing keys.'], ['an error', '<code>totals["X9"]</code> would give a KeyError. <code>get</code> does not.'], ['"X9"', 'It gives a value, not the key.']] },
    { q: 'From lesson T2: a table shows monthly orders of 200, 210, 220.5 and 231.5. The shape is', opts: [['exponential: 5% more each month', '210/200 = 1.05, 220.5/210 = 1.05. The ratio is constant.'], ['a line: 10 more each month', 'The first step is 10, but the next ones are 10.5 and 11.'], ['a parabola', 'Look at the ratio between neighbors first.']] }],
  handoff: ['s2', 'You can now get any number out of a table. The next question is harder: which numbers should a supply chain look at, and what do they really say?'],
  figs: {
    messy(b) { figure(b, 'Find six problems', 'A sheet as you may receive it from a colleague.'); const H = ['Date', 'Product', 'Sold', '', 'Note'], G = [['1/3/27', 'Milk', '10', '', ''], ['', 'Eggs', '17 boxes', '', ''], ['2/3/27', 'milk 1L', '5', '', 'rain'], ['', 'Eggs', '', '', ''], ['Total', '', '32', '', ''], ['', '', '', '', 'yellow = check!!']], P = { '0,0': ['date', 'Is this 1 March or 3 January? Write dates as 2027-03-01.'], '2,0': ['date', 'Is this 2 March or 3 February? Write dates as 2027-03-01.'], '1,0': ['gap', 'An empty cell that means "same as above". After sorting, nobody knows which day it was. Fill every cell.'], '3,0': ['gap', 'An empty cell that means "same as above". Fill every cell.'], '1,2': ['unit', 'Two things in one cell. The column becomes text. Put the unit in the column name or in its own column.'], '0,1': ['name', '"Milk" and "milk 1L" are two different products for a computer. Use one code, such as M01.'], '2,1': ['name', '"Milk" and "milk 1L" are two different products for a computer. Use one code, such as M01.'], '3,2': ['miss', 'Is it zero, or did somebody forget? Write 0 if it was zero, and a fixed code such as NA if it is unknown.'] }; ['0', '1', '2', '3', '4'].forEach(c => { P['4,' + c] = ['total', 'A total inside the data. The next sum will count everything twice. Calculations belong in another place.']; }); P['5,4'] = ['color', '(Also a problem: a rule about cell colors. A computer does not see colors. Make a column "check" with yes or no.)']; const found = new Set(), t = el(`<div class="scroll"><table class="grid pick"><thead><tr>${H.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${G.map((r, i) => `<tr>${r.map((c, j) => `<td><button type="button" data-p="${i},${j}" class="${i === 5 && j === 4 ? 'yel' : ''}" aria-label="${c || 'empty cell'}">${c || '&nbsp;'}</button></td>`).join('')}</tr>`).join('')}</tbody></table></div>`), say = el('<p class="say" role="status">Click a cell.</p>'); t.onclick = e => { const x = e.target.closest('button'); if (!x) return; const p = P[x.dataset.p]; if (!p) { say.textContent = 'This cell is fine.'; return; } found.add(p[0]); $$('button', t).forEach(y => { if (P[y.dataset.p]?.[0] === p[0]) y.classList.add('hit'); }); const n = [...found].filter(k => k !== 'color').length; say.innerHTML = `${p[1]} <b>${n} of 6 found${n === 6 ? '. All of them.' : '.'}</b>`; }; b.append(t, say); },
    lab(b) { figure(b, 'Twelve rows, one question', 'Four products on three days. Press Play: split, calculate, combine.'); const S = ['M01', 'E01', 'C01', 'R01'], tone = ['var(--teal)', 'var(--navy)', 'var(--blue)', 'var(--soft)'], rows = D.filter(r => S.includes(r.sku) && r.date <= '2027-03-03').map((r, i) => ({ ...r, i, date: r.date.slice(5) })); let g = 'sku', a = 'sum'; const o = el('<div class="split lab"><div></div><div></div></div>'), code = el('<pre class="show"></pre>'), say = el('<p class="say" role="status"></p>');
      const F = { sum: v => v.reduce((x, y) => x + y, 0), mean: v => fmt(v.reduce((x, y) => x + y, 0) / v.length, 1), max: v => Math.max(...v), count: v => v.length }, what = () => g === 'sku' ? 'product' : 'day';
      const show = (k, moved) => { const ks = [...new Set(rows.map(r => r[g]))], list = k ? ks.flatMap(x => rows.filter(r => r[g] === x)) : rows, dot = x => `<i style="background:${tone[g === 'sku' ? S.indexOf(x) : ks.indexOf(x)]}"></i>`;
        flow(o.children[0], `<table class="grid"><thead><tr><th></th><th>date</th><th>sku</th><th class="n">sold</th></tr></thead><tbody>${list.map((r, i) => `<tr data-m="r${r.i}" class="${k && i && list[i - 1][g] !== r[g] ? 'cut' : ''}"><td class="k">${dot(r[g])}</td><td>${r.date}</td><td>${r.sku}</td><td class="n" data-from="${r[g]}">${r.sold}</td></tr>`).join('')}</tbody></table>`);
        o.children[1].innerHTML = `<table class="grid"><thead><tr><th></th><th>${g}</th><th class="n">${a}</th></tr></thead><tbody>${ks.map(x => `<tr class="${k ? '' : 'wait'}"><td class="k">${dot(x)}</td><td>${x}</td><td class="n" data-to="${x}"><b>${k > 1 ? F[a](rows.filter(r => r[g] === x).map(r => r.sold)) : '&nbsp;'}</b></td></tr>`).join('')}</tbody></table>`;
        if (k > 1 && moved) ks.forEach((x, i) => { const to = $(`[data-to="${x}"]`, o); $$(`[data-from="${x}"]`, o).forEach((f, j) => fly(f, to, i * 260 + j * 60)); anim($('b', to), [{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'none' }], { duration: 300, delay: i * 260 + 620 }); });
        say.textContent = [`The table as it was written, day after day. The color marks the ${what()}.`, `Split. All rows of one ${what()} move together.`, `Calculate and combine. 12 rows became ${ks.length}. One row is now one ${what()}.`][k]; code.textContent = `daily.groupby("${g}")["sold"].${a}()`; }, p = player(2, show, 1700), again = () => show(p.at(), true);
      controls(b, seg('Group by', [['sku', 'per product'], ['date', 'per day']], g, k => { g = k; again(); }), seg('Calculate', [['sum', 'sum'], ['mean', 'mean'], ['max', 'max'], ['count', 'count']], a, k => { a = k; again(); })); b.append(p, say, o, code); p.set(0); },
    join(b) { figure(b, 'Look up the price', 'Left: sales. Right: products. The key is sku. Each step looks up one row of the sales table.'); let how = 'left', dup = false; const L = [['M01', 10], ['E01', 17], ['X99', 4], ['M01', 5]], o = el('<div class="joins"><div></div><div></div><div></div></div>'), say = el('<p class="say" role="status"></p>'), d = el('<button type="button" aria-pressed="false">Add a second row for M01</button>');
      const show = (k, moved) => { const Rt = [['M01', 36], ['E01', 32], ['R01', 118], ...(dup ? [['M01', 36]] : [])], look = i => { const [s, u] = L[i], m = Rt.map((r, j) => [r, j]).filter(([r]) => r[0] === s); return m.length ? m.map(([r, j]) => ({ i, j, row: [s, u, r[1]] })) : how === 'left' ? [{ i, j: -1, row: [s, u, null] }] : []; }, res = L.slice(0, k).flatMap((_, i) => look(i)), cur = k - 1, hit = moved && k ? L[cur][0] : null;
        const t = (n, h, r, id, on) => `<p>${n}</p><table class="grid"><thead><tr>${h.map((x, i) => `<th class="${i ? 'n' : ''}">${x}</th>`).join('')}</tr></thead><tbody>${r.map((x, q) => `<tr data-m="${id(q)}" class="k-${x[0]}${on(q) ? ' cur' : ''}">${x.map((v, i) => `<td class="${i ? 'n' : ''}">${v === null ? '<em>empty</em>' : v}</td>`).join('')}</tr>`).join('')}</tbody></table>`, [A, B, C] = o.children;
        flow(A, t('Sales, 4 rows', ['sku', 'sold'], L, q => 's' + q, q => moved && q === cur)); flow(B, t(`Products, ${Rt.length} rows`, ['sku', 'price'], Rt, q => 'p' + q, q => Rt[q][0] === hit)); flow(C, t(`Result, ${res.length} ${res.length === 1 ? 'row' : 'rows'}`, ['sku', 'sold', 'price'], res.map(x => x.row), q => `r${res[q].i}-${res[q].j}`, () => false));
        if (moved && k) res.forEach((x, q) => { if (x.i !== cur) return; const c = $$('tbody tr', C)[q].children; fly($$('tbody tr', A)[cur].children[1], c[1]); if (x.j >= 0) fly($$('tbody tr', B)[x.j].children[1], c[2], 120); });
        const rev = res.reduce((s, r) => s + r.row[1] * (r.row[2] || 0), 0), n = k ? look(cur).length : 0; say.innerHTML = k === 0 ? 'The result is still empty.' : k < L.length ? `${L[cur][0]}: ${!Rt.some(r => r[0] === L[cur][0]) ? how === 'left' ? 'no match. A left join keeps the row, with an empty price.' : 'no match. An inner join drops the row.' : n > 1 ? `two rows match, so the sale is copied twice.` : `one match, price ${look(cur)[0].row[2]}.`}` : `Revenue from the result: <b class="${dup ? 'warn' : ''}">${fmt(rev)}</b>. ${dup ? 'The true value is 1,084. Milk is counted twice, and nothing warns you.' : how === 'left' ? 'X99 stays, with an empty price. You can see that something is missing.' : 'X99 has disappeared. Four units were sold, and the result does not know it.'}`; }, p = player(L.length, show, 1500);
      d.onclick = () => { dup = !dup; d.setAttribute('aria-pressed', dup); d.textContent = dup ? 'Remove the second row' : 'Add a second row for M01'; show(p.at()); }; controls(b, seg('Kind of join', [['left', 'Left join'], ['inner', 'Inner join']], how, k => { how = k; show(p.at()); }), d); b.append(p, say, o); p.set(0); } } }; }
