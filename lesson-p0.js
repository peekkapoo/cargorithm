/* Project of stage 0: a status report for the store. */
{ const R = String.raw, B = Store.by, T = Store.total, READ = R`import csv

products = {}
for row in csv.DictReader(open("products.csv")):
    products[row["sku"]] = {"name": row["name"], "cost": int(row["cost"]), "price": int(row["price"])}

rows = []
for row in csv.DictReader(open("daily.csv")):
    for col in ["opening", "received", "asked", "sold", "closing"]:
        row[col] = int(row[col])
    rows.append(row)
`;
Lessons.p0 = { code: 'P0', title: 'Project: a status report for the store', lead: 'The owner has 224 rows and ten minutes. You turn the rows into one page: how the store is doing, what is wrong, and what to change first.', strands: {},
  days: [['Calculate', ['brief', 'load', 'money', 'service'], 75, 'You will check the data and calculate the four main numbers.'], ['Look closer', ['stock', 'cause', 'value'], 75, 'You will find the causes and put a value on your advice.'], ['Write', ['write', 'grade'], 70, 'You will write one page that a busy person can act on, and grade it.']],
  sections: [
  { id: 'brief', lens: 'sc', title: 'The assignment', html: R`
<p>The owner writes: "Customers complain and there is never any cash. Please tell me how we are doing, and what I should change first. One page."</p>
<p>You have two files. <code>products.csv</code> has 8 rows: sku, name, category, cost, price. <code>daily.csv</code> has 224 rows: date, sku, opening, received, asked, sold, closing. Money is in thousand VND. The data are invented.</p>
<p>The rules of the project are different from a lesson. The tasks tell you <b>what</b> to find, not how. Look back into the lessons as often as you like. Do not open the solution before you have a result of your own. A wrong result of your own teaches more than a correct one that you copied.</p>
<p>You may work in this page, in Google Colab with pandas, or in Excel.</p>
<div class="row"><button type="button" data-copy="daily.csv">Copy daily.csv</button><button type="button" data-copy="products.csv">Copy products.csv</button><span class="soft" id="copied" role="status"></span></div>
<div data-fig="copy"></div>` },
  { id: 'load', lens: 'data', title: '1. Can you trust the data?', html: R`
<p>Before any result, test the data. In every row, opening + received − sold must equal closing. Nothing may be sold that nobody asked for. Each product must have 28 days.</p>
<div data-run="0"></div>` },
  { id: 'money', lens: 'sc', title: '2. How much did the store earn?', html: R`<p>Calculate revenue, cost of goods sold and gross margin for all four weeks.</p><div data-run="1"></div>` },
  { id: 'service', lens: 'sc', title: '3. How well were customers served?', html: R`<p>Calculate the fill rate of each product, and the profit that was lost because goods were missing.</p><div data-run="2"></div>` },
  { id: 'stock', lens: 'sc', title: '4. Where is the money lying?', html: R`<p>Calculate the average stock value at cost and the days of supply of each product. Use the evening stock.</p><div data-run="3"></div>` },
  { id: 'cause', lens: 'data', title: '5. One event, or a habit?', html: R`
<p>For the two products with the largest lost profit, find out on how many days something was missing, and how much was lost on the worst three days together. A few bad days point to an event. Many small losses point to an order quantity that is too low.</p>
<div data-run="4"></div>` },
  { id: 'value', lens: 'math', title: '6. What is your advice worth?', html: R`
<p>Advice without a number is an opinion. Suppose that shampoo is reduced to 5 days of supply. How much money becomes free, once?</p>
<div data-ask="0"></div>
<p>And suppose that eggs are ordered in larger quantities, so that nothing is lost any more. How much more profit is that per four weeks, at most?</p>
<div data-ask="1"></div>
<p>These are two different kinds of money. The first is released once. The second comes back every month. Do not add them.</p>` },
  { id: 'write', lens: 'sc', title: '7. Write the page', html: R`
<p>Write in English, at most 250 words. Start with the answer, not with the method. A structure that works:</p>
<ol><li><b>One sentence</b> with the most important message.</li><li><b>Four numbers</b> that describe the store: revenue, gross margin, fill rate, days of supply.</li><li><b>Two problems</b>, each with its cause and its number.</li><li><b>What to do first</b>, and what it is worth.</li><li><b>One sentence</b> on what you do not know.</li></ol>
<div data-fig="paper"></div>` },
  { id: 'grade', lens: 'data', title: '8. Grade it like a stranger', html: R`
<p>Wait one day if you can. Then read your page as the owner would, and tick only what is really there. The project is passed when all eight are ticked.</p>
<div data-fig="rubric"></div>` }],
  asks: [
    { q: `Average stock value of shampoo is ${fmt(B.S01.inv, 1)}. COGS is ${fmt(B.S01.cogs / 28, 2)} per day. How much money is free if the stock falls to 5 days of supply? Round to a whole number.`, num: B.S01.inv - 5 * B.S01.cogs / 28, tol: 2, hint: 'What is the stock worth at 5 days? Subtract that from today\'s value.', why: `$5 \\times ${fmt(B.S01.cogs / 28, 2)} = ${fmt(5 * B.S01.cogs / 28)}$, and $${fmt(B.S01.inv, 1).replace(',', '')} - ${fmt(5 * B.S01.cogs / 28)} = ${fmt(B.S01.inv - 5 * B.S01.cogs / 28)}$. That is ${fmt((B.S01.inv - 5 * B.S01.cogs / 28) / T.inv * 100)}% of all the money in stock.` },
    { q: 'Use your result from task 3.', num: B.E01.lost, tol: 1, hint: 'Lost units of eggs times the profit per box.', why: `${B.E01.asked - B.E01.sold} boxes × 8 = ${fmt(B.E01.lost)}. "At most", because larger orders also bring more stock and perhaps old eggs. Finding the best amount is lesson S8.` }],
  runs: [
    { files: 1, task: 'The first part reads the files. Set <code>bad_balance</code> and <code>bad_sales</code> to the number of rows that break the two rules, and <code>days</code> to a dictionary with the number of rows per product.', start: READ + R`
bad_balance = 0
bad_sales = 0
days = {}


print(len(rows), bad_balance, bad_sales, days)`, check: R`
assert len(rows) == 224, "Keep the part that reads the file. There should be 224 rows."
assert len(days) == 8 and all(v == 28 for v in days.values()), "days should have 8 products with 28 rows each."
assert bad_balance == 0 and bad_sales == 0, "In these files no row breaks a rule. Check your condition."`, hint: 'One loop over <code>rows</code>. Inside: <code>if r["opening"] + r["received"] - r["sold"] != r["closing"]: bad_balance += 1</code>.', answer: READ + R`
bad_balance = 0
bad_sales = 0
days = {}
for r in rows:
    if r["opening"] + r["received"] - r["sold"] != r["closing"]:
        bad_balance += 1
    if r["sold"] > r["asked"]:
        bad_sales += 1
    days[r["sku"]] = days.get(r["sku"], 0) + 1

print(len(rows), bad_balance, bad_sales, days)`, done: 'The data are consistent. To be sure that your test works, change one number in <code>rows</code> and run it again. A test that never fails proves nothing.' },
    { files: 1, task: 'Set <code>revenue</code>, <code>cogs</code> and <code>gross_margin</code> (as a share, such as 0.31).', start: READ + R`
revenue = 0
cogs = 0

gross_margin = 
print(revenue, cogs, gross_margin)`, check: R`
assert revenue == ${T.rev}, "Revenue is the sum over all rows of units sold times price. It should be a little under 86,000."
assert cogs == ${T.cogs}, "Revenue is right. COGS uses the cost instead of the price."
assert abs(gross_margin - ${T.margin}) < 1e-6, "Gross margin is a share of revenue, not of cost."`, hint: 'In the loop, look up the product: <code>p = products[r["sku"]]</code>.', answer: READ + R`
revenue = 0
cogs = 0
for r in rows:
    p = products[r["sku"]]
    revenue += r["sold"] * p["price"]
    cogs += r["sold"] * p["cost"]

gross_margin = (revenue - cogs) / revenue
print(revenue, cogs, gross_margin)` },
    { files: 1, task: 'Set <code>fill</code>, a dictionary with the fill rate per product, <code>total_fill</code> for the whole store, and <code>lost</code>, a dictionary with the lost profit per product.', start: READ + R`
asked = {}
sold = {}
lost = {}


fill = {}
total_fill = 
print(fill)
print(total_fill)
print(lost)`, check: R`
assert len(fill) == 8 and len(lost) == 8, "Both dictionaries should have all 8 products."
assert abs(fill["E01"] - ${B.E01.fill}) < 1e-6, "The fill rate of eggs should be about 0.795. Add first, then divide."
assert abs(total_fill - ${T.fill}) < 1e-6, "For the whole store, divide all units sold by all units asked for. Do not average the eight rates."
assert lost["C01"] == ${B.C01.lost} and lost["E01"] == ${B.E01.lost}, "The lost profit uses price minus cost, not the price."`, hint: 'First collect the three sums per product in one loop. Then a second loop over the products for the rates.', answer: READ + R`
asked = {}
sold = {}
lost = {}
for r in rows:
    s = r["sku"]
    p = products[s]
    asked[s] = asked.get(s, 0) + r["asked"]
    sold[s] = sold.get(s, 0) + r["sold"]
    lost[s] = lost.get(s, 0) + (r["asked"] - r["sold"]) * (p["price"] - p["cost"])

fill = {s: sold[s] / asked[s] for s in asked}
total_fill = sum(sold.values()) / sum(asked.values())
print(fill)
print(total_fill)
print(lost)` },
    { files: 1, task: 'Set <code>stock_value</code> and <code>days_supply</code>, both dictionaries per product.', start: READ + R`
stock_value = {}
days_supply = {}


for s in stock_value:
    print(s, round(stock_value[s]), round(days_supply[s], 1))`, check: R`
assert len(stock_value) == 8 and len(days_supply) == 8, "Both dictionaries should have all 8 products."
assert abs(stock_value["S01"] - ${B.S01.inv}) < .01, "The average stock value of shampoo should be 2398.5. Average the evening stock over 28 days, times the cost."
assert abs(days_supply["S01"] - ${B.S01.dos}) < 1e-6, "Shampoo should have about 13 days. Divide the average stock value by the COGS per day."`, hint: 'Per product you need two sums: closing stock, and units sold. Days of supply = average stock ÷ units sold per day. The cost cancels out.', answer: READ + R`
closing = {}
sold = {}
for r in rows:
    s = r["sku"]
    closing[s] = closing.get(s, 0) + r["closing"]
    sold[s] = sold.get(s, 0) + r["sold"]

stock_value = {s: closing[s] / 28 * products[s]["cost"] for s in closing}
days_supply = {s: (closing[s] / 28) / (sold[s] / 28) for s in closing}

for s in stock_value:
    print(s, round(stock_value[s]), round(days_supply[s], 1))` },
    { files: 1, task: 'Set <code>bad_days</code>, the number of days with missing units, and <code>worst3</code>, the share of the lost units on the three worst days. Both are dictionaries for <code>"C01"</code> and <code>"E01"</code>.', start: READ + R`
bad_days = {}
worst3 = {}
for s in ["C01", "E01"]:
    missing = [r["asked"] - r["sold"] for r in rows if r["sku"] == s]
    

print(bad_days, worst3)`, check: (() => { const f = s => { const m = Store.one(s).map(x => x.asked - x.sold), t = m.reduce((a, b) => a + b), w = [...m].sort((a, b) => b - a).slice(0, 3).reduce((a, b) => a + b); return [m.filter(x => x > 0).length, w / t]; }, c = f('C01'), e = f('E01'); return R`
assert set(bad_days) == {"C01", "E01"} and set(worst3) == {"C01", "E01"}, "Both dictionaries need the keys C01 and E01."
assert bad_days["C01"] == ${c[0]} and bad_days["E01"] == ${e[0]}, "Count the days where missing is larger than 0."
assert abs(worst3["C01"] - ${c[1]}) < 1e-6 and abs(worst3["E01"] - ${e[1]}) < 1e-6, "Sort the list from large to small, add the first three, and divide by the total."`; })(), hint: '<code>sorted(missing, reverse=True)[:3]</code> gives the three largest values.', answer: READ + R`
bad_days = {}
worst3 = {}
for s in ["C01", "E01"]:
    missing = [r["asked"] - r["sold"] for r in rows if r["sku"] == s]
    bad_days[s] = len([m for m in missing if m > 0])
    worst3[s] = sum(sorted(missing, reverse=True)[:3]) / sum(missing)

print(bad_days, worst3)`, done: 'Look at the delivery dates of coffee too: which deliveries are missing?' }],
  handoff: ['home', 'Stage 0 is complete. Stage 1 asks how sure you can be of numbers like these. Four weeks are a small sample, and the next four will look different.'],
  figs: {
    copy(b) { b.remove(); $$('[data-copy]', main).forEach(x => { x.onclick = async () => { try { await navigator.clipboard.writeText(Store.files[x.dataset.copy]); $('#copied').textContent = `Copied ${x.dataset.copy}. Paste it into a text file, or into cell A1 of a sheet.`; } catch { $('#copied').textContent = 'The browser blocked copying.'; } }; }); },
    paper(b) { b.className = 'paper'; const old = Save.get('report.p0', ''); b.innerHTML = `<textarea id="report" rows="14" aria-label="Your report" placeholder="Your message in one sentence…"></textarea><div class="row"><button type="button" class="go">Send to Claude for feedback</button><span class="soft" role="status"></span></div>`; const t = $('textarea', b), s = $('[role=status]', b), n = () => { const w = t.value.trim().split(/\s+/).filter(Boolean).length; s.textContent = `${w} of 250 words`; }; t.value = old; n(); t.oninput = () => { Save.set('report.p0', t.value); n(); }; $('button', b).onclick = async () => { const ok = await Save.feedback('p0-report', { k: 'report', note: t.value }); s.textContent = ok ? 'Saved. Ask Claude in the chat to read your report.' : 'Saved in this browser only. Copy the text into the chat to get feedback.'; }; },
    rubric(b) { b.className = 'rubric'; const L = ['The first sentence says what the owner should know. It is not about the method.', `The four numbers are right: revenue ${fmt(T.rev)}, gross margin ${fmt(T.margin * 100, 1)}%, fill rate ${fmt(T.fill * 100, 1)}%, ${fmt(T.dos, 1)} days of supply.`, 'Every number has a unit and a period.', 'Eggs and coffee have different causes: a habit, and two missed deliveries in a row.', 'Shampoo is named as money that lies still.', 'The advice says who does what, and what it is worth.', 'Money that is freed once and profit that returns every month are not added together.', 'It says what the data cannot show, for example only four weeks, or customers who left without asking.']; const go = () => { const v = Save.get('rubric.p0', []); b.innerHTML = L.map((x, i) => `<label><input type="checkbox" data-i="${i}" ${v[i] ? 'checked' : ''}><span>${x}</span></label>`).join('') + `<p class="say" role="status">${v.filter(Boolean).length === L.length ? '<b>Passed.</b> Keep the page. It is the first piece of your portfolio.' : `${v.filter(Boolean).length} of ${L.length}`}</p>`; }; b.onchange = e => { const v = L.map((_, i) => $(`[data-i="${i}"]`, b).checked); Save.set('rubric.p0', v); const f = e.target.dataset.i; go(); $(`[data-i="${f}"]`, b).focus(); }; go(); } } }; }
