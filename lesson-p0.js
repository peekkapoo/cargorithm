/* Project of stage 0: from a faulty file to a decision. The clean file is daily.csv, the clerk's own file is daily_raw.csv (store.js). */
{ const R = String.raw, B = Store.by, T = Store.total, plus = x => Math.max(0, x), sum = a => a.reduce((x, y) => x + y, 0), pc = (x, d = 1) => fmt(x * 100, d) + '%', READ = R`import csv

products = {}
for row in csv.DictReader(open("products.csv")):
    products[row["sku"]] = {"name": row["name"], "cost": int(row["cost"]), "price": int(row["price"])}

rows = []
for row in csv.DictReader(open("daily.csv")):
    for col in ["opening", "received", "asked", "sold", "closing"]:
        row[col] = int(row[col])
    rows.append(row)
`, RAW = R`import csv
raw = list(csv.DictReader(open("daily_raw.csv")))
NUMBERS = ["opening", "received", "asked", "sold", "closing"]
`, REP = R`
# day 0 is 1 March. These are the days on which a delivery is planned.
PLANNED = [3, 7, 10, 14, 17, 21, 24]

def came(sku):
    days = [r for r in rows if r["sku"] == sku]
    return [i for i in range(28) if days[i]["received"] > 0]

def replay(sku, level, deliveries):
    days = [r for r in rows if r["sku"] == sku]
    stock, lost, evenings = level, 0, 0
    for i in range(28):
        if i in deliveries:
            stock = level
        sold = min(stock, days[i]["asked"])
        lost += days[i]["asked"] - sold
        stock -= sold
        evenings += stock
    return lost, evenings
`;
const planned = [3, 7, 10, 14, 17, 21, 24], extra = [5, 12, 19, 26], TRIP = 40;
const plan = (s, level, days = Store.came(s)) => { const p = Store.of[s], r = Store.replay(s, level, days); return { ...r, total: r.short * (p.price - p.cost) + .02 * r.eve * p.cost }; };
const P = s => { const lv = Store.of[s].level, a = Store.came(s); return { now: plan(s, lv).total, high: plan(s, s === 'E01' ? 87 : 59).total, rely: plan(s, lv, planned).total, more: plan(s, lv, [...a, ...extra]).total }; }, E = P('E01'), K = P('M01');
const cyc = Store.cycles('E01').map(c => c.asked), split = s => [true, false].map(m => Store.sum(Store.cycles(s).filter(c => c.missed === m), c => c.lost)), CC = split('C01'), EC = split('E01'), MC = split('M01');
const hold = .02 * 24 * (Store.replay('E01', 87).eve - Store.replay('E01', 62).eve), gain = cyc.map(d => (plus(d - 62) - plus(d - 87)) * 8), free14 = (B.S01.inv - Store.replay('S01', 14).avg * 78);
Lessons.p0 = { code: 'P0', title: 'Project: a decision for the store', lead: 'The owner has a file full of small mistakes and ten minutes of time. You clean the file, find the causes, compare plans with their costs, and write one page that leads to a decision.', strands: {},
  days: [
    ['Clean the file', ['brief', 'dirty', 'clean'], 85, 'You will find every fault in a real-life file, repair it by a rule, and keep a log.'],
    ['Four numbers', ['money', 'service', 'stock'], 75, 'You will calculate the numbers that describe the store.'],
    ['Causes and plans', ['cause', 'options', 'together'], 90, 'You will separate events from habits, and compare three plans with their costs.'],
    ['How sure are you?', ['sure', 'shampoo', 'position'], 75, 'You will find out how much of your result is luck.'],
    ['Write', ['write', 'grade'], 80, 'You will write one page that a busy person can act on, and grade it like a stranger.']],
  sections: [
  { id: 'brief', lens: 'sc', title: 'The assignment', html: R`
<p>The owner writes: "Customers complain and there is never any cash. My nephew says we should simply order more. Please tell me how we are doing, and what I should change first. One page."</p>
<p><code>products.csv</code> has 8 rows: sku, name, category, cost, price. The clerk typed the daily numbers by hand into <code>daily_raw.csv</code>: date, sku, opening, received, asked, sold, closing. Money is in thousand VND. The data are invented, the kinds of mistakes are not.</p>
<p>The project is different from a lesson. The tasks tell you <b>what</b> to find, not how. Look back into the lessons as often as you like. Do not open a solution before you have a result of your own. A wrong result of your own teaches more than a correct one that you copied.</p>
<p>You may work in this page, with plain Python or with <code>import pandas as pd</code>, in Google Colab, or in Excel.</p>
<div class="row"><button type="button" data-copy="daily_raw.csv">Copy daily_raw.csv</button><button type="button" data-copy="products.csv">Copy products.csv</button><span class="soft" id="copied" role="status"></span></div>
<div data-fig="copy"></div>` },
  { id: 'dirty', lens: 'data', title: '1. What is wrong with the file?', html: R`
<p>There should be 8 products on 28 days, so 224 rows. Do not repair anything yet. First count the faults, because the number of faults tells you how much to trust the clerk's other numbers.</p>
<div data-run="0"></div>
<p>These four checks look at the form of the cells. A number can have the right form and still be wrong. For that you need a rule that connects several cells:</p>
$$\text{opening} + \text{received} - \text{sold} = \text{closing} \qquad\qquad \text{closing today} = \text{opening tomorrow}$$
<div data-ask="0"></div>` },
  { id: 'clean', lens: 'data', title: '2. Repair by rule, and write it down', html: R`
<p>Three principles separate cleaning from guessing:</p>
<ol><li><b>Repair only what a rule can prove.</b> If opening, received and sold are there, closing follows. If two rules agree on the new value, you can be sure.</li><li><b>Never change the original file.</b> Make a new one.</li><li><b>Log every change</b>: which row, which column, old value, new value, reason. Somebody will ask you in three months.</li></ol>
<div data-run="1"></div>
<div data-ask="1"></div>
<p>From tomorrow you work with <code>daily.csv</code>, a clean file that is already checked. So a mistake of today cannot follow you.</p>` },
  { id: 'money', lens: 'sc', title: '3. How much did the store earn?', html: R`<p>Calculate revenue, cost of goods sold and gross margin for all four weeks.</p><div data-run="2"></div>` },
  { id: 'service', lens: 'sc', title: '4. How well were customers served?', html: R`<p>Calculate the fill rate of each product, and the profit that was lost because goods were missing.</p><div data-run="3"></div>` },
  { id: 'stock', lens: 'sc', title: '5. Where is the money lying?', html: R`<p>Calculate the average stock value at cost and the days of supply of each product. Use the evening stock.</p><div data-run="4"></div>` },
  { id: 'cause', lens: 'data', title: '6. The supplier or the shelf?', html: R`
<p>Coffee, eggs and milk lose the most profit. There are two possible causes. A planned delivery did not come: then the supplier is the problem. Or everything came and it was not enough: then the shelf level is too low.</p>
<p>Deliveries are planned for 4, 8, 11, 15, 18, 22 and 25 March. Cut the 28 days into cycles: a new cycle starts when goods really arrive. A cycle that contains a planned day without goods is a cycle with a missed delivery. Add the lost units of the two kinds.</p>
<div data-run="5"></div>` },
  { id: 'options', lens: 'math', title: '7. Three plans for the eggs', html: R`
<p>The nephew's plan is not the only one. For each plan, calculate what the last 28 days would have cost: lost profit, plus 2% of the evening stock at cost for old and broken eggs, plus extra trips.</p>
<div class="scroll"><table><thead><tr><th>Plan</th><th>What changes</th><th>Who must act</th></tr></thead><tbody>
<tr><td>A. Higher shelf</td><td>Level 87 instead of 62. Deep dive 1 of S2 found it as the cheapest level</td><td>The owner, tomorrow</td></tr>
<tr><td>B. Reliable supplier</td><td>Level 62, and all planned deliveries come</td><td>The supplier</td></tr>
<tr><td>C. Third delivery</td><td>Level 62, and one more delivery every Saturday, 6, 13, 20 and 27 March. Each trip costs ${TRIP}</td><td>The owner, by contract</td></tr></tbody></table></div>
<div data-run="6"></div>` },
  { id: 'together', lens: 'sc', title: '8. The trip that carries two products', html: R`
<p>For eggs alone, the third delivery is only a little cheaper than a reliable supplier, and it costs 160 for trips every four weeks. But a Saturday trip can carry milk as well, and it is paid for only once.</p>
<div class="scroll"><table><thead><tr><th>28 days, without trips</th><th>Today</th><th>A. Best level</th><th>B. Reliable</th><th>C. Third delivery</th></tr></thead><tbody>${[['Eggs', E], ['Milk', K]].map(([n, x]) => `<tr><td>${n}</td><td>${fmt(x.now)}</td><td>${fmt(x.high)}</td><td>${fmt(x.rely)}</td><td>${fmt(x.more)}</td></tr>`).join('')}</tbody></table></div>
<div data-ask="2"></div>
<div data-fig="plans"></div>
<p>This is a general pattern. A fixed cost makes a plan look bad for one product and good for a group. If you optimize product by product, you never find it. Lessons S5 and R4 return to shared costs.</p>` },
  { id: 'sure', lens: 'data', title: '9. How much of this is luck?', html: R`
<p>Raising the egg level from 62 to 87 would have saved ${sum(gain)} in lost profit and cost ${fmt(hold)} in spoiled eggs. The saving comes from only 7 cycles: ${gain.join(', ')}. What if the next four weeks bring other cycles?</p>
<p>We cannot see the future, but we can ask how much the result depends on this particular set of 7. Write the cycles on 7 cards. Draw a card, note it, <b>put it back</b>, and draw again until you have 7. This is one possible month. Repeat it a thousand times. The method is called the [[bootstrap::Draw new samples from your own sample, with replacement, to see how much a result varies]].</p>
<div data-run="7"></div>
<div data-ask="3"></div>
<p>The bootstrap has a limit too. It only knows cycles that have happened. It cannot invent Tet, a new competitor, or two missed deliveries in a row.</p>` },
  { id: 'shampoo', lens: 'math', title: '10. The quiet product', html: R`
<p>Nobody complains about shampoo, so nobody talks about it. It is filled up to 36 bottles, and ${fmt(B.S01.inv)} thousand VND lie on the shelf, ${fmt(B.S01.inv / T.inv * 100)}% of all money in stock. In the 8 cycles customers asked for ${Store.cycles('S01').map(c => c.asked).join(', ')} bottles.</p>
<p>With a level of 13 nothing would have been lost. Would you choose 13? The largest demand so far is not the largest demand possible. A bottle more costs little, so a small reserve is reasonable. Let us take 14 for the calculation, and you decide in your report.</p>
<div data-ask="4"></div>
<p>Money that becomes free and profit that comes back every month are two different kinds of money. The first arrives once. Never add them.</p>` },
  { id: 'position', lens: 'sc', title: '11. Take a position', html: R`
<p>You have enough numbers. Before you write the report, decide. A page that lists everything and recommends nothing leaves the work to the reader.</p>
<div data-essay="0"></div>` },
  { id: 'write', lens: 'sc', title: '12. Write the page', html: R`
<p>Write in English, at most 300 words. Start with the answer, not with the method. A structure that works:</p>
<ol><li><b>One sentence</b> with the most important message.</li><li><b>Four numbers</b> that describe the store: revenue, gross margin, fill rate, days of supply.</li><li><b>Two problems</b>, each with its cause and its number.</li><li><b>Two plans</b> for the fresh products, with costs, and the one you choose.</li><li><b>Who does what, and when.</b></li><li><b>What you do not know</b>, and how the owner can find out.</li></ol>
<div data-fig="paper"></div>` },
  { id: 'grade', lens: 'data', title: '13. Grade it like a stranger', html: R`
<p>Wait one day if you can. Then read your page as the owner would, and tick only what is really there. The project is passed when all ten are ticked. For a second opinion, send the page to Claude with the button above and ask for a strict review.</p>
<div data-fig="rubric"></div>` }],
  asks: [
    { q: 'The clerk types 41 instead of 14 into one cell. In which column could neither of the two rules find the mistake?', opts: [['asked', 'It appears in neither rule. You can only see that sold must not be larger than asked. A number that is too high stays invisible.'], ['sold', 'Then opening + received − sold no longer equals closing.'], ['closing', 'Then it does not fit the row, and it does not fit the opening of the next day.'], ['received', 'Then the balance of the row is broken.']] },
    { q: 'In one row the balance is broken. Opening is 98, received 0, sold 28, closing 7. The next day opens with 70. What is the best repair?', opts: [['Set closing to 70, because both rules give this value', '$98 + 0 - 28 = 70$, and the next opening is 70. The clerk swapped the digits: 07.'], ['Set sold to 91, because then the row is balanced', 'The row is balanced, but the next day still opens with 70. One rule is not enough.'], ['Delete the row', 'You would lose correct numbers for demand and sales on that day.'], ['Set closing to the average of the days before', 'That is a guess. Here a rule gives the exact value.']] },
    { q: 'Add eggs and milk for plan C and include the four trips once. What does plan C cost in 28 days?', num: Math.round(E.more) + Math.round(K.more) + 4 * TRIP, tol: 2, hint: `Take the last column of the table. The trips cost $4 \\times ${TRIP}$, once.`, why: `$${fmt(E.more)} + ${fmt(K.more)} + ${4 * TRIP} = ${fmt(Math.round(E.more) + Math.round(K.more) + 4 * TRIP).replace(',', '')}$. Today both together cost ${fmt(Math.round(E.now) + Math.round(K.now))}, and the best levels cost ${fmt(Math.round(E.high) + Math.round(K.high))}.` },
    { q: 'In about one of six simulated months, the higher level would have cost more than it saved. What should the owner conclude?', opts: [['The higher level is probably better, but one month will not prove it', 'Five of six is a good bet, not a promise. After a bad first month, do not go back at once.'], ['The higher level is useless, because it can lose money', 'Almost every decision can lose. What matters is how often and how much.'], ['The higher level is certain to pay off within a few months', 'The method only repeats the cycles that we have seen. It cannot give certainty.'], ['The data are too bad to decide anything', 'They are few, not bad. And doing nothing is a decision as well: it costs 848 in lost profit.']] },
    { q: `At a level of 14, the average evening stock of shampoo would have been ${fmt(Store.replay('S01', 14).avg, 2)} bottles instead of ${fmt(B.S01.inv / 78, 2)}. One bottle costs 78. How much money becomes free, once?`, num: free14, tol: 2, hint: 'The difference in bottles, times the cost of a bottle.', why: `$${fmt(B.S01.inv / 78, 2)} - ${fmt(Store.replay('S01', 14).avg, 2)} = ${fmt(B.S01.inv / 78 - Store.replay('S01', 14).avg, 2)}$ bottles, and $\\times\\, 78 = ${fmt(free14).replace(',', '')}$. That is ${fmt(free14 / T.inv * 100)}% of all money in stock.` }],
  essays: [{ q: 'Which plan do you recommend for eggs and milk, and what would change your mind? 80 to 150 words. Use at least three numbers.', min: 60, answer: R`<p>I recommend a third delivery every Saturday for eggs and milk, with today's shelf levels. Over the last four weeks it would have cost about ${fmt(Math.round(E.more + K.more + 160))} thousand VND in lost profit, spoiled goods and trips, against ${fmt(Math.round(E.now + K.now))} today and ${fmt(Math.round(E.high + K.high))} with higher shelves. It also protects us when a normal delivery does not come, because the next truck is never far away.</p><p>I would change my mind in three cases. If a trip costs much more than ${TRIP}: above about ${fmt((E.high + K.high - E.more - K.more) / 4)} per trip, higher shelves are cheaper. If the store loses less than 2% overnight, because then more stock is cheap. And if the supplier can promise all planned deliveries, because then the need for a third one is smaller.</p>`, points: ['A clear choice', 'The total cost of at least two plans, over the same period', 'The trips are counted once, not per product', 'A condition with a number at which the decision changes', 'The rate of 2% as an assumption that nobody has measured'] }],
  runs: [
    { files: 1, task: 'Set <code>duplicates</code> (rows that appear a second time), <code>bad_sku</code> (rows whose sku is not in <code>GOOD</code>), <code>missing</code> (empty number cells) and <code>not_number</code> (number cells that are not empty and contain something else than digits).', start: RAW + R`GOOD = ["R01", "N01", "C01", "W01", "M01", "E01", "S01", "T01"]
print(len(raw), "rows. The first one:", raw[0])

duplicates = 0
bad_sku = 0
missing = 0
not_number = 0


print(duplicates, bad_sku, missing, not_number)`, check: R`
assert len(raw) == 227, "Do not change raw. The file has 227 rows."
assert duplicates == 3, "Three rows are exact copies of another row. Keep a list of rows that you have seen."
assert bad_sku == 3, "Three rows have a sku that is not in GOOD. Look for small letters and spaces. Do not repair them yet."
assert missing == 3, "Three number cells are empty. An empty cell is the text ''."
assert not_number == 3, "Three number cells contain text such as ' pcs'. 'abc'.isdigit() is False, and ''.isdigit() is False too, so test for empty cells first."`, hint: 'Two loops: one over the rows, and inside it one over <code>NUMBERS</code>. For copies: <code>if row in seen: … else: seen.append(row)</code>.', answer: RAW + R`GOOD = ["R01", "N01", "C01", "W01", "M01", "E01", "S01", "T01"]
print(len(raw), "rows. The first one:", raw[0])

duplicates = 0
bad_sku = 0
missing = 0
not_number = 0
seen = []
for row in raw:
    if row in seen:
        duplicates += 1
    else:
        seen.append(row)
    if row["sku"] not in GOOD:
        bad_sku += 1
    for col in NUMBERS:
        if row[col] == "":
            missing += 1
        elif not row[col].isdigit():
            not_number += 1

print(duplicates, bad_sku, missing, not_number)`, done: 'Twelve faults of form. The dates and two wrong numbers are still hidden. You will meet them in the next step.' },
    { files: 1, task: 'Build <code>clean</code>: 224 rows, dates like 2027-03-18, correct sku, whole numbers, and every row balanced. Write each change into <code>log</code>. Two parts are done for you. Finish the repair of empty and wrong cells.', start: RAW + R`
clean = []
log = []

for row in raw:
    r = dict(row)                       # a copy, the original stays as it is
    sku = r["sku"].strip().upper()
    if sku != r["sku"]:
        log.append([r["date"], sku, "sku", r["sku"], sku, "spelling"])
        r["sku"] = sku
    if "/" in r["date"]:
        d, m, y = r["date"].split("/")
        log.append([r["date"], sku, "date", r["date"], y + "-" + m + "-" + d, "format"])
        r["date"] = y + "-" + m + "-" + d
    for col in NUMBERS:
        text = r[col].replace(" pcs", "")
        r[col] = int(text) if text else None
    clean.append(r)

# 1. remove the copies
# 2. fill the empty cells with the balance rule
# 3. repair closing where it breaks the balance


print(len(clean), len(log))`, check: R`
import csv as _c
_t = {(r["date"], r["sku"]): r for r in _c.DictReader(open("daily.csv"))}
assert len(clean) == 224, "clean should have 224 rows. It has " + str(len(clean)) + ". Remove the copies."
assert all((r["date"], r["sku"]) in _t for r in clean), "A date or a sku still has the wrong form."
assert all(r[c] is not None for r in clean for c in NUMBERS), "Some cells are still empty. closing = opening + received - sold, and sold = opening + received - closing."
_b = [r for r in clean if r["opening"] + r["received"] - r["sold"] != r["closing"]]
assert not _b, "This row is not balanced: " + str(_b[0]["date"]) + " " + _b[0]["sku"] + ". Compare its closing with the opening of the next day."
assert all(int(_t[(r["date"], r["sku"])][c]) == r[c] for r in clean for c in NUMBERS), "Every row is balanced now, but one repair changed the wrong cell. The next opening tells you which cell was wrong."
assert len(log) >= 10, "Write the repairs of numbers into the log too. An empty or wrong cell that you filled is a change."`, hint: 'After the loop, make a new list without copies: <code>if r not in unique: unique.append(r)</code>. Then go through the rows once more. If sold is None, calculate it. Otherwise calculate closing and compare.', answer: RAW + R`
clean = []
log = []

for row in raw:
    r = dict(row)                       # a copy, the original stays as it is
    sku = r["sku"].strip().upper()
    if sku != r["sku"]:
        log.append([r["date"], sku, "sku", r["sku"], sku, "spelling"])
        r["sku"] = sku
    if "/" in r["date"]:
        d, m, y = r["date"].split("/")
        log.append([r["date"], sku, "date", r["date"], y + "-" + m + "-" + d, "format"])
        r["date"] = y + "-" + m + "-" + d
    for col in NUMBERS:
        text = r[col].replace(" pcs", "")
        if text != r[col]:
            log.append([r["date"], sku, col, r[col], text, "unit in the cell"])
        r[col] = int(text) if text else None
    # 1. remove the copies
    if r in clean:
        log.append([r["date"], sku, "row", "copy", "", "removed"])
    else:
        clean.append(r)

opening = {(r["date"], r["sku"]): r["opening"] for r in clean}

for r in clean:
    # 2. fill the empty cells with the balance rule
    if r["sold"] is None:
        r["sold"] = r["opening"] + r["received"] - r["closing"]
        log.append([r["date"], r["sku"], "sold", "", r["sold"], "balance"])
    # 3. repair closing where it breaks the balance
    should = r["opening"] + r["received"] - r["sold"]
    if r["closing"] != should:
        tomorrow = r["date"][:8] + str(int(r["date"][8:]) + 1).zfill(2)
        assert opening[(tomorrow, r["sku"])] == should     # the second rule agrees
        log.append([r["date"], r["sku"], "closing", r["closing"], should, "balance and next opening"])
        r["closing"] = should

print(len(clean), len(log))
for entry in log:
    print(entry)`, done: 'Read the log once from top to bottom. Three copies, three spellings, two dates, three units, three empty cells and two wrong numbers: 16 faults in 227 rows. Would you trust the column <code>asked</code>?' },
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
    { files: 1, task: 'Complete <code>split_lost(sku)</code>. It returns two numbers: units lost in cycles with a missed delivery, and units lost in normal cycles. Day 0 is 1 March.', start: READ + R`
PLANNED = [3, 7, 10, 14, 17, 21, 24]

def split_lost(sku):
    days = [r for r in rows if r["sku"] == sku]
    missed, normal = 0, 0
    lost, late = 0, False              # the current cycle
    for i in range(28):
        # does a new cycle start today? then store the old one first
        # is a delivery planned today, and nothing came?
        lost += days[i]["asked"] - days[i]["sold"]
    # do not forget the last cycle

    return missed, normal

for s in ["C01", "E01", "M01"]:
    print(s, split_lost(s))`, check: R`
assert sum(split_lost("C01")) == ${sum(CC)} and sum(split_lost("E01")) == ${sum(EC)}, "The two numbers together must be all lost units of the product. Is the last cycle included?"
assert split_lost("C01") == (${CC}), "For coffee, all lost units belong to the cycle with missed deliveries."
assert split_lost("E01") == (${EC}), "For eggs it is a mixture. A cycle is late if one of its planned days had received == 0."
assert split_lost("M01") == (${MC}), "Milk always received its deliveries."`, hint: 'When <code>days[i]["received"] > 0</code>: add <code>lost</code> to <code>missed</code> or <code>normal</code>, depending on <code>late</code>, and start again with <code>lost, late = 0, False</code>. Otherwise, if <code>i in PLANNED</code>: <code>late = True</code>.', answer: READ + R`
PLANNED = [3, 7, 10, 14, 17, 21, 24]

def split_lost(sku):
    days = [r for r in rows if r["sku"] == sku]
    missed, normal = 0, 0
    lost, late = 0, False              # the current cycle
    for i in range(28):
        if days[i]["received"] > 0:
            if late:
                missed += lost
            else:
                normal += lost
            lost, late = 0, False
        elif i in PLANNED:
            late = True
        lost += days[i]["asked"] - days[i]["sold"]
    if late:
        missed += lost
    else:
        normal += lost
    return missed, normal

for s in ["C01", "E01", "M01"]:
    print(s, split_lost(s))`, done: 'Three products, three stories. Coffee: only the supplier. Milk: only the shelf. Eggs: both, and two thirds of it the supplier. The nephew is right about milk, wrong about coffee, and half right about eggs.' },
    { files: 1, task: 'The function <code>replay</code> from lesson S2 is ready. It now takes a list of days with a delivery. Set <code>today</code>, <code>plan_a</code>, <code>plan_b</code> and <code>plan_c</code> to the cost of eggs in 28 days. Profit per box is 8, the cost of a box is 24.', start: READ + REP + R`
SATURDAYS = [5, 12, 19, 26]

def cost(level, deliveries, trips=0):
    lost, evenings = replay("E01", level, deliveries)
    return lost * 8 + 0.02 * evenings * 24 + trips * ${TRIP}

today = cost(62, came("E01"))
plan_a = 
plan_b = 
plan_c = 
print(round(today), round(plan_a), round(plan_b), round(plan_c))`, check: R`
assert abs(today - ${E.now}) < .01, "Do not change the line for today."
assert abs(plan_a - ${E.high}) < .01, "Plan A: level 87, and the deliveries that really came."
assert abs(plan_b - ${E.rely}) < .01, "Plan B: level 62, and all planned deliveries."
assert abs(plan_c - ${E.more + 4 * TRIP}) < .01, "Plan C: level 62, the deliveries that really came plus the four Saturdays, and four trips."`, hint: 'Two lists can be added: <code>came("E01") + SATURDAYS</code>.', answer: READ + REP + R`
SATURDAYS = [5, 12, 19, 26]

def cost(level, deliveries, trips=0):
    lost, evenings = replay("E01", level, deliveries)
    return lost * 8 + 0.02 * evenings * 24 + trips * ${TRIP}

today = cost(62, came("E01"))
plan_a = cost(87, came("E01"))
plan_b = cost(62, PLANNED)
plan_c = cost(62, came("E01") + SATURDAYS, trips=4)
print(round(today), round(plan_a), round(plan_b), round(plan_c))`, done: 'All three plans beat today. The plan that everybody mentions first, a higher shelf, is the weakest of the three. Try combinations too, for example level 87 with a reliable supplier.' },
    { task: 'Draw 1,000 possible months. Set <code>saved</code> to a list with the saving of each month, <code>low</code> and <code>high</code> to the limits that contain the middle 90%, and <code>worse</code> to the share of months in which the saving is below the extra cost of ' + fmt(hold) + '.', start: R`import random
random.seed(3)

# lost profit saved in each cycle if the level rises from 62 to 87
gain = [${gain.join(', ')}]

saved = []
for month in range(1000):


saved.sort()
low = saved[50]
high = saved[949]
worse = 
print(low, high, worse)`, check: R`
assert len(saved) == 1000, "saved needs one number per month, so 1,000 numbers."
assert all(abs(s / 8 - round(s / 8)) < 1e-9 for s in saved) and max(saved) <= 1400, "Each month is the sum of 7 cards drawn from gain."
assert len(set(saved)) > 10, "All months are nearly the same. Draw with replacement: random.choice(gain), seven times."
assert .11 < worse < .21, "worse is a share between 0 and 1: count the months below ${fmt(hold)} and divide by 1000."`, hint: '<code>random.choice(gain)</code> draws one card and puts it back. Sum seven of them. For the share: <code>len([s for s in saved if s < ' + fmt(hold) + ']) / 1000</code>.', answer: R`import random
random.seed(3)

# lost profit saved in each cycle if the level rises from 62 to 87
gain = [${gain.join(', ')}]

saved = []
for month in range(1000):
    saved.append(sum(random.choice(gain) for card in range(7)))

saved.sort()
low = saved[50]
high = saved[949]
worse = len([s for s in saved if s < ${fmt(hold)}]) / 1000
print(low, high, worse)`, done: 'The saving was 488, but months between about 90 and 890 would be no surprise. A single number without a range hides this from the owner.' }],
  handoff: ['home', 'Stage 0 is complete. Stage 1 asks how sure you can be of numbers like these. The cards from today come back there with their full theory.'],
  figs: {
    copy(b) { b.remove(); $$('[data-copy]', main).forEach(x => { x.onclick = async () => { try { await navigator.clipboard.writeText(Store.files[x.dataset.copy]); $('#copied').textContent = `Copied ${x.dataset.copy}. Paste it into a text file, or into cell A1 of a sheet.`; } catch { $('#copied').textContent = 'The browser blocked copying.'; } }; }); },
    plans(b) { figure(b, 'What does each plan cost in 28 days?', 'Lost profit, spoiled goods and trips, in thousand VND.'); let t = TRIP, k = 'both'; const o = el('<div style="margin-top:16px"></div>'), say = el('<p class="say"></p>'), go = () => { const f = x => k === 'both' ? E[x] + K[x] : (k === 'E' ? E : K)[x], a = [['Today', f('now')], ['A. Higher shelf', f('high')], ['B. Reliable supplier', f('rely')], ['C. Third delivery', f('more') + 4 * t]], m = Math.min(...a.map(x => x[1])); flow(o, hbars(a.map(([n, v]) => [n, v, v === m ? 'hot' : '']), 2100)); const alt = Math.min(f('now'), f('high'), f('rely')), lim = (alt - f('more')) / 4; say.innerHTML = `<b>${a.find(x => x[1] === m)[0]}</b> is the cheapest plan. The third delivery is the best choice as long as a trip costs less than ${fmt(Math.max(0, lim))}.`; }; b.append(o); controls(b, seg('Products', [['E', 'Only eggs'], ['K', 'Only milk'], ['both', 'Eggs and milk']], k, v => { k = v; go(); }), range('Cost of one trip', { min: 0, max: 150, step: 5, value: t }, v => { t = v; go(); })); b.append(say); go(); },
    paper(b) { b.className = 'paper'; const old = Save.get('report.p0', ''); b.innerHTML = `<textarea id="report" rows="16" aria-label="Your report" placeholder="Your message in one sentence…"></textarea><div class="row"><button type="button" class="go">Send to Claude for feedback</button><span class="soft" role="status"></span></div>`; const t = $('textarea', b), s = $('[role=status]', b), n = () => { const w = t.value.trim().split(/\s+/).filter(Boolean).length; s.textContent = `${w} of 300 words`; }; t.value = old; n(); t.oninput = () => { Save.set('report.p0', t.value); n(); }; $('button', b).onclick = async () => { const ok = await Save.feedback('p0-report', { k: 'report', note: t.value }); s.textContent = ok ? 'Saved. Ask Claude in the chat to read your report.' : 'Saved in this browser only. Copy the text into the chat to get feedback.'; }; },
    rubric(b) { b.className = 'rubric'; const L = ['The first sentence says what the owner should do. It is not about the method.', `The four numbers are right: revenue ${fmt(T.rev)}, gross margin ${fmt(T.margin * 100, 1)}%, fill rate ${fmt(T.fill * 100, 1)}%, ${fmt(T.dos, 1)} days of supply.`, 'Every number has a unit and a period.', 'The causes are separated: coffee is the supplier, milk is the shelf, eggs are both.', 'Two plans are compared with all their costs, and a trip for two products is counted once.', 'One plan is chosen, and the page says when another plan would be better.', 'Shampoo is named, with a new level, a reason, and the money that becomes free.', 'Money that is freed once and profit that returns every month are not added together.', 'It says who does what, and by when.', 'It says what nobody knows: the 2%, the column asked, only four weeks, a range instead of one number.']; const go = () => { const v = Save.get('rubric.p0', []); b.innerHTML = L.map((x, i) => `<label><input type="checkbox" data-i="${i}" ${v[i] ? 'checked' : ''}><span>${x}</span></label>`).join('') + `<p class="say" role="status">${v.filter(Boolean).length === L.length ? '<b>Passed.</b> Keep the page. It is the first piece of your portfolio.' : `${v.filter(Boolean).length} of ${L.length}`}</p>`; }; b.onchange = e => { const v = L.map((_, i) => $(`[data-i="${i}"]`, b).checked); Save.set('rubric.p0', v); const f = e.target.dataset.i; go(); $(`[data-i="${f}"]`, b).focus(); }; go(); } } }; }
