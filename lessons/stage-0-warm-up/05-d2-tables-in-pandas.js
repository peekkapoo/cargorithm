/* D2: tables. Data: data/base-store.js and data/d2-forty-shops.js. All programs run in the page with pandas 2.2 (py/pkg). */
{ const R = String.raw,
  D = Store.daily,
  NAME = Object.fromEntries(Store.products.map(p => [p.sku, p.name])),
  DAILY = R`import pandas as pd

daily = pd.read_csv("daily.csv")
`,
  tab = (cols, rows, cls = '') => `<table class="grid ${cls}"><thead><tr>${cols.map(c => `<th${/sku|date|name|category/.test(c) ? '' : ' class="n"'}>${c}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr${r._c ? ` class="${r._c}"` : ''}>${cols.map(c => `<td${/sku|date|name|category/.test(c) ? '' : ' class="n"'}>${r[c] ?? ''}</td>`).join('')}</tr>`).join('')}</tbody></table>`,
  add = (a, b) => a + b,
  CODES = ['M01', 'E01', 'C01', 'R01', 'N01', 'W01', 'S01', 'T01'],
  SKU = (r, n) => { const a = [...CODES]; return Array.from({ length: n }, () => a.splice(r.int(0, a.length - 1), 1)[0]); },
  mixed = (r, K, n) => { const a = [...K, ...K, ...Array.from({ length: n - 2 * K.length }, () => r.pick(K))].map(k => [k, r.int(2, 40)]); for (let i = a.length - 1; i; i--) { const j = r.int(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; },
  small = (cols, rows) => `<div class="scroll mini-t"><table class="grid"><thead><tr>${cols.map((c, i) => `<th${i ? ' class="n"' : ''}>${c}</th>`).join('')}</tr></thead><tbody>${rows.map(x => `<tr>${x.map((v, i) => `<td${i ? ' class="n"' : ''}>${v}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,
  pair = (L, P) => `<div class="mini-p">${small(['sku', 'sold'], L)}${small(['sku', 'price'], P)}</div>`,
  tables = r => { const K = SKU(r, 4), dup = r.int(0, 1), P = [...K.slice(0, 3), ...(dup ? [K[r.int(0, 1)]] : [])].map(k => [k, 5 * (2 + CODES.indexOf(k))]), L = [K[0], K[1], K[3], ...Array.from({ length: r.int(1, 3) }, () => K[r.int(0, 3)])].map(k => [k, r.int(2, 30)]); return { K, L, P, n: k => P.filter(x => x[0] === k).length }; },
  O = Orders,
  sum = a => a.reduce((x, y) => x + y, 0),
  pc = (x, d = 1) => fmt(x * 100, d) + '%',
  N = O.n,
  air = ['Alaska', 'America West'].map(a => O.flights.filter(f => f.airline === a)),
  all = a => sum(a.map(f => f.on_time + f.delayed)),
  late = f => f.delayed / (f.on_time + f.delayed),
  rate = air.map(a => sum(a.map(f => f.delayed)) / all(a)),
  share = air.map(a => a.map(f => (f.on_time + f.delayed) / all(a))),
  rateEff = sum(air[0].map((f, i) => (share[0][i] + share[1][i]) / 2 * (late(f) - late(air[1][i])))),
  mixEff = sum(air[0].map((f, i) => (late(f) + late(air[1][i])) / 2 * (share[0][i] - share[1][i]))),
  swap = sum(air[0].map((f, i) => share[1][i] * late(f))),
  net = Object.fromEntries(['North', 'Central', 'South'].map(g => [g, sum(O.clean.filter(x => O.region[x.customer] === g).map(x => x.amount)) - sum(O.credits.filter(x => O.region[x.customer] === g).map(x => x.credit))])),
  cnt = (a, k) => a.filter(x => x.customer === k).length,
  fan = sum(O.shops.map(s => cnt(O.clean, s.customer) * cnt(O.credits, s.customer))),
  credit = sum(O.credits.map(x => x.credit)),
  fanCredit = sum(O.credits.map(x => x.credit * cnt(O.clean, x.customer))),
  ORD = R`import pandas as pd

orders = pd.read_csv("orders.csv", dtype={"customer": str})
items = pd.read_csv("items.csv")
`,
  CLEAN = R`
orders = orders.drop_duplicates()
orders["pieces"] = pd.to_numeric(orders["quantity"].str.replace(" pcs", ""), errors="coerce")
orders = orders.merge(items, on="sku", validate="many_to_one")
gap = orders["pieces"].isna()
orders.loc[gap, "pieces"] = orders["amount"] / orders["price"]
case = orders["unit"] == "case"
orders.loc[case, "pieces"] = orders["pieces"] * orders["per_case"]
`,
  CLN = R`import pandas as pd

orders = pd.read_csv("orders_clean.csv", dtype={"customer": str})
customers = pd.read_csv("customers.csv", dtype={"customer": str})
credits = pd.read_csv("credits.csv", dtype={"customer": str})
`,
  names = ['A', 'B', 'C', 'D'];
Lessons.d2 = { code: 'D2', title: 'Tables: from Excel to pandas', lead: 'Almost all business data are tables. Four moves answer most questions about them: filter, add a column, group, and join. You will see each move, build it by hand, and write it in one line. Then you meet a real mess: joins that copy rows, a file with hidden faults, and an average that says the opposite of its parts.', strands: {},
  days: [['A good table', ['ask', 'tidy', 'load', 'filter'], 55, 'You will see what makes a table easy to work with, and load your first file with pandas.'],
    ['New columns and groups', ['column', 'group', 'inside', 'agg', 'drill2'], 65, 'You will turn 224 rows into 8 answers, first by hand and then in one line.'],
    ['Joining two tables', ['join', 'merge', 'byhand', 'excel', 'drill3'], 65, 'You will combine two tables, and answer the question of the owner.'],
    ['What a join does to rows', ['count', 'blank', 'fan', 'before', 'drill4'], 65, 'You will predict the number of rows before you join, and repair a report that is wrong by a factor of 16.'],
    ['A file from three offices', ['limits', 'control', 'look', 'pieces'], 60, 'You will repair a dirty file step by step, with a number from outside as your judge.'],
    ['Faults that look healthy', ['hidden', 'dates', 'bridge'], 45, 'You will find faults that no single column shows, and explain the way from the wrong number to the right one.'],
    ['Which average is right?', ['planes', 'weights', 'split', 'choose', 'drill5'], 65, 'You will take a famous paradox apart with real flights, and decide which number to trust.']],
  sections: [
  /* ================= Part 1: A good table ================= */
  { id: 'ask', lens: 'sc', title: 'Which product costs us the most sales?', html: R`
<p>Our store has 8 products and kept records for 28 days. That makes $8 \times 28 = 224$ rows. Each evening the clerk wrote down six things, including how many units customers <b>asked for</b>, even if the shelf was empty. Here are the first rows:</p>
<div class="scroll">${tab(['date', 'sku', 'opening', 'received', 'asked', 'sold', 'closing'], D.slice(0, 8))}</div>
<p>The owner has one question: "Which product makes us lose the most money because the shelf is empty?" The answer is in this table, and nobody can see it there. It is spread over 224 rows, and to find it you must put together what belongs together.</p>
<div data-ask="0"></div>
<p>In lesson D1 you could have solved this with loops and a dictionary, one product after the other. In this lesson you will learn to say the same thing in a few words for a whole table. You will answer the owner in Part 3. After that, the lesson turns to something harder: tables that look right and are not. The data of the store are invented, but the way to the answer is the one that you would use at work.</p>` },
  { id: 'tidy', lens: 'data', title: 'One row, one observation', html: R`
<p>Before you calculate, look at the form of the table. The same data can be written down in many ways, and most of them make every later step difficult. A table is easy to work with when it is [[tidy::Each variable is a column, each observation is a row, and each kind of thing has its own table]]: every column is one variable, every row is one observation, and each kind of thing has its own table. {{tdy}}</p>
<p>The most useful part of this definition is the word "observation". In our table, one row is "one product on one day". Say such a sentence for every table that you open. If you cannot finish it, stop and find out, because everything that you count later will be a number of rows, and you must know what you are counting.</p>
<p>Most tables in companies are not tidy, since they were made for people who look and not for programs that calculate. Broman and Woo collected rules for spreadsheets that prevent most later trouble. {{bro}} The figure shows a sheet that breaks six of them. Click everything that would hurt a computer, and for each click say what a program would do with this cell.</p>
<div data-fig="messy"></div>
<p>Nothing in this sheet would have confused a person. We understand a color, a note and a merged cell without thinking. A program sees only the value of one cell in one row and one column, so everything that is said in another way is lost.</p>
<div class="key"><p><b>Keep the raw file untouched.</b> Make changes in a copy, or better in code. Then you can always start again, and everybody can see what you did.</p></div>` },
  { id: 'load', lens: 'tech', title: 'Load a file and look at it first', html: R`
<p>[[pandas::The Python library for tables. A table in pandas is called a DataFrame]] is the Python library for tables. A table is called a [[DataFrame::A table in pandas: named columns, and rows with an index]]. It runs inside this page. The first program with pandas loads 36 MB, once, and after that it is quick. You can copy every program into a notebook on <a href="https://colab.research.google.com/" target="_blank" rel="noopener">Google Colab</a>, where it works in the same way.</p>
<div data-run="2"></div>
<p>The program does not calculate anything yet. It asks four questions, and you should ask them for every new file: how many rows, which columns, which types, and what is missing. This takes one minute, and each question protects you from a different mistake. If you expected 224 rows and see 220, four are lost, and every total will be too small. If a column of numbers has a text type, some cell contains something like "12 pcs", and the sum will fail or join texts. If cells are missing, you must decide what they mean before a function decides it for you. Whoever skips this minute often finds the same mistakes a week later, in front of the manager.</p>` },
  { id: 'filter', lens: 'data', title: 'Filter: keep the rows you need', html: R`
<p>The first thing that you do with a table is usually to leave most of it out. On which days was a shelf empty in the evening? A filter is a question to every row. <code>daily["closing"] == 0</code> asks 224 rows at once and gives a column of True and False. Put this column into square brackets, and only the True rows stay.</p>
<div data-run="3"></div>
<p>It is worth looking at the two steps separately, because the first one can do more than filter. True counts as 1 and False as 0. So the sum of the column is the number of rows with a yes, and its average is their share. "On how many days?" and "on what share of the days?" need no filter at all.</p>
<p>For more than one condition, put each one in its own brackets, and join them with <code>&amp;</code> for "and" or <code>|</code> for "or". The brackets are necessary, because pandas would otherwise read the signs in the wrong order.</p>
<div data-ask="1"></div>` },
  /* ================= Part 2: New columns and groups ================= */
  { id: 'column', lens: 'data', title: 'A new column, without a loop', html: R`
<p>A filter tells us when the shelf was empty, but the owner wants to know what this cost. The table says what customers asked for and what was sold. The difference is not in it, so we have to add it. In lesson D1 you wrote a loop to calculate one result per value. In pandas you write the formula once for whole columns:</p>
<pre class="show">daily["lost"] = daily["asked"] - daily["sold"]</pre>
<p>In mathematical notation, this is $l_i = a_i - s_i$ for every $i$, and as there, you do not have to say "for every". The advantage is not only that it is shorter. A loop says <b>how</b> to do it, step by step, and the reader must find out what is meant. This line says <b>what</b> you want, and it can be checked by somebody who has never seen Python.</p>
<div data-run="4"></div>` },
  { id: 'group', lens: 'data', title: 'Group: split, calculate, combine', html: R`
<p>We now have the lost units of each product on each day. The question was not about days but about products, so 28 rows must become one. Whenever a question contains the word <b>per</b>, "per product", "per day", "per category", you need a group. The table is split into small tables, something is calculated in each, and the results are put together. In the figure you can watch the three steps with 12 rows. Before each step, say how many rows the next table will have.</p>
<div data-fig="lab"></div>
<p>The number of rows has changed, and with it the <b>meaning of a row</b>. Before, one row was a product on a day. After grouping by <code>sku</code>, one row is a product. The day is gone, and you cannot bring it back. So a group answers one question and makes others impossible. If you want to know later whether the eggs were always missing on Saturdays, you must return to the first table. This is why you should keep the detailed table and group as late as possible.</p>` },
  { id: 'inside', lens: 'tech', title: 'Build it by hand once', html: R`
<p>Before you use the short way, build it by hand once more. You already wrote this program in Part 3 of lesson D1, with a dictionary that holds one total for each product. Now it works on the real file, which this page puts next to your code. <code>csv.DictReader</code> reads the file row by row. Each row is a dictionary, and every value is <b>text</b>, so you must turn it into a number first.</p>
<div data-run="0"></div>
<p>You have now programmed the three steps of the figure yourself. The key of the dictionary splits the rows, the addition calculates, and the dictionary at the end is the combined table. When a tool like pandas gives you a strange total one day, you will know where to look.</p>` },
  { id: 'agg', lens: 'data', title: 'The same in one line', html: R`
<p>With pandas, the same work needs one line. <code>groupby</code> names the column that splits the table, and <code>agg</code> says what to calculate, one new column per line.</p>
<div data-run="5"></div>
<p>The last column is the [[fill rate::Units delivered from stock divided by units asked for]], the units sold divided by the units asked for. Look at the order of the steps in the program. It makes both sums first and divides once at the end. Why not calculate a fill rate for each day and take the average of the 28 rates?</p>
<p>Because then a quiet day would count as much as a busy one. If the store sells 1 of 1 on Monday and 10 of 40 on Saturday, the average of the two rates is 62.5%, although only 11 of 41 customers got something, 27%. You met this mistake in T1 as "averaging averages". The rule is short: first add, then divide. In Part 7, the same weights will produce one of the strangest results in statistics.</p>
<div data-ask="2"></div>` },
  { id: 'drill2', lens: 'data', title: 'Practice: groups', html: R`<p>Small tables, new numbers each time. Do them by hand. Later, when a program gives a strange total, this is how you check it.</p><div data-drills="0-4"></div>` },
  /* ================= Part 3: Joining two tables ================= */
  { id: 'join', lens: 'data', title: 'Join: bring in what another table knows', html: R`
<p>You can now count the lost units of each product. But the owner asked about money, and the sales table has no prices. They are in a second table with one row per product. Is this bad planning? No, it is good design. If the price of milk were written on 28 rows, one day somebody would change only 27 of them, and nobody would know which price is true. Each fact should stand in one place. The price for this order is that you must bring the tables together when you need both.</p>
<p>A [[join::Combining two tables by matching the values of a shared column, the key]] does this. It looks up each row of the left table in the right one, by a column that both have. This column is the [[key::A column that identifies a row, such as the product code]]. In the figure, go through the rows step by step. Then switch between the two kinds of join, and at the end switch on the duplicate.</p>
<div data-fig="join"></div>
<p>The two kinds differ only in what they do with a row that finds no partner. A <b>left join</b> keeps it and leaves the new cells empty, so you can see that something is missing. An <b>inner join</b> drops it without a warning. If one product is not in the price list, its sales disappear, and the total is too small. So use a left join unless you have a reason, and look at the empty cells.</p>
<p>The duplicate is more dangerous. If a key appears twice in the right table, every matching row is copied. The revenue doubles, and again no error appears. A total that is too small is often noticed. A total that is twice as large makes everybody happy, and this is why this mistake lives so long. Fortunately, one word prevents it.</p>` },
  { id: 'merge', lens: 'tech', title: 'Join in pandas, with a guard', html: R`
<p>In pandas, a join is called <code>merge</code>. Look for the word that protects us from the duplicate.</p>
<div data-run="6"></div>
<p><code>validate="many_to_one"</code> is the guard. It means: many sales rows may share one product, but each product may appear only once on the right. It is your knowledge about the data, written in a form that the computer can check. If it is not true, pandas stops with an error, and this is exactly what you want.</p>
<p>Now we can answer the owner. The product is <b>${NAME.C01}</b>, with ${fmt(Store.by.C01.lost)} thousand VND of lost profit, closely followed by eggs with ${fmt(Store.by.E01.lost)}. If you had looked only at the fill rate, you would have named the eggs, because they have the worse one, ${fmt(Store.by.E01.fill * 100, 1)}% against ${fmt(Store.by.C01.fill * 100, 1)}%. But fewer units and less money are involved. Both answers come from the same table, and both are correct. They answer different questions: "where do customers go away most often?" and "where do we lose most money?". The owner asked the second one. The next lesson is about choosing the measure before you calculate it.</p>` },
  { id: 'byhand', lens: 'tech', title: 'The whole question in plain Python', html: R`
<p>You have used one line for a join and one for a group. Do the whole question once yourself, in plain Python. You have all the parts: read a file, use a dictionary as a price list, and use a second one for the totals. A join, seen from inside, is nothing but looking up a key in a dictionary.</p>
<div data-run="1"></div>
<p>If your totals agree with those of pandas, you have done more than an exercise. You have checked one program with another one that works differently, and this is the best evidence for a result that you can produce without outside help.</p>` },
  { id: 'excel', lens: 'data', title: 'From Excel to pandas', html: R`
<p>Perhaps you have done all of this before, only with other words. If you know Excel, you know these ideas already:</p>
<div class="scroll"><table><thead><tr><th>Move</th><th>Excel</th><th>pandas</th></tr></thead><tbody>
<tr><td>Filter rows</td><td>Filter, or <code>FILTER()</code></td><td><code>df[df["x"] &gt; 5]</code></td></tr><tr><td>Sort</td><td>Sort, or <code>SORT()</code></td><td><code>df.sort_values("x")</code></td></tr><tr><td>New column</td><td>A formula, filled down</td><td><code>df["z"] = df["x"] * df["y"]</code></td></tr><tr><td>Total per group</td><td>PivotTable, or <code>SUMIFS()</code></td><td><code>df.groupby("g")["x"].sum()</code></td></tr><tr><td>Look up</td><td><code>XLOOKUP()</code></td><td><code>df.merge(other, on="key")</code></td></tr></tbody></table></div>
<p>So which tool should you use? Excel is better for a small table that you look at once, or that a colleague must edit. You see all the numbers, and you can change them with your hands. But this is also its weakness. A sheet shows results, and it does not show what somebody did to reach them. If a cell was changed by hand in March, nobody can see it in June. A program shows every step. So use code when the work repeats, when the table is large, or when somebody must be able to check it, and in a company at least one of the three is usually true.</p>` },
  { id: 'drill3', lens: 'data', title: 'Practice: joins', html: R`<p>Count the rows before you join, and say how many you expect after it. This habit finds most join mistakes.</p><div data-drills="4-8"></div>` },
  /* ================= Part 4: What a join does to rows ================= */
  { id: 'count', lens: 'math', title: 'Predict the rows before you join', html: R`
<p>A duplicate in the product table doubled the revenue in Part 3, and a guard stopped it. But the guard works only when one side should have every key once. Sometimes a key is allowed to appear many times on both sides. Then nothing stops you, and you must know what a join does. So go one step further than counting the rows before and after: <b>predict</b> the count. If the prediction fails, you have learned something about your data that you did not know.</p>
<p>The data are larger from now on. A distributor sells to 40 small shops. <code>orders_clean.csv</code> has its 600 orders of April, one row for each. <code>customers.csv</code> has the code and the region of each shop. The programs read the codes as text (<code>dtype</code>), so that "00103" keeps its zeros.</p>
<p>Take one value of the key, say the shop 00103. Suppose that the left table has $n$ rows with it, and the right table has $m$. The join knows nothing about these rows except that their keys are equal, so it pairs every left row with every right row. This gives $n \times m$ rows. Rows of different shops never meet, so you simply add over the shops:</p>
$$\text{rows of the inner join} = \sum_{k} n_k\, m_k$$
<p>For a left join, a left row without a partner stays as one row. So $m_k$ is replaced by 1 where it is 0:</p>
$$\text{rows of the left join} = \sum_{k} n_k \max(1, m_k)$$
<p>The formula contains the two cases that you know. If the right table is a list of products with every key once, then $m_k = 1$, and the count is $\sum n_k$, all left rows. This is what the guard <code>many_to_one</code> checks. If one product is there twice, $m_k = 2$, and its rows double. The third case is new: both $n_k$ and $m_k$ are larger than 1, and the rows multiply. We will meet it in a moment.</p>
<div data-ask="6"></div>
<p>Now write the prediction as a program. <code>value_counts()</code> gives $n_k$ for all keys at once, and pandas multiplies two such lists key by key.</p>
<div data-run="11"></div>` },
  { id: 'blank', lens: 'data', title: 'When nothing meets nothing', html: R`
<p>The prediction works as long as we know which keys are equal. This sounds trivial, but there is one case in which even programs disagree. In our data, ${N.none} orders have no customer code. In the list of customers, two new shops are waiting for their code, so these cells are empty too. Is an empty key equal to another empty key?</p>
<p>In a database, it is not. An empty key matches nothing, not even another empty one, and this is reasonable: "unknown" is not the same as "unknown". If two people have no address in your file, they do not live together. pandas behaves differently. Empty keys <b>do</b> match each other. The manual says so itself and warns that this can surprise you. {{pdm}}</p>
<div data-ask="7"></div>
<p>So the five orders without a customer are all given to <b>both</b> new shops. The row count rises by five, and five amounts are counted twice. The guard from Part 3 would have found this, since <code>validate="many_to_one"</code> stops when the empty key is there twice.</p>
<p>Repairing the program is not enough here, because the question behind it is still open: whose orders are these? Decide first what an empty key means. Take these rows out, give them a name such as "unknown", and report how much money they carry, ${fmt(sum(O.clean.filter(x => !x.customer).map(x => x.amount)))} thousand VND. Then a person can look for the customers, and nobody believes that the total is complete.</p>` },
  { id: 'fan', lens: 'sc', title: `A report that is wrong by a factor of ${fmt(fanCredit / credit)}`, html: R`
<p>Now the third case, in which the rows multiply. Some shops received credit notes for damaged goods. They are in <code>credits.csv</code>, with one, two or three rows for a shop. The manager wants the sales of each shop minus its credits. A colleague joins the orders with the credits by customer and adds up both columns. It looks reasonable, and the program runs. Predict what happens before you read on.</p>
<p>Take a shop with 15 orders and 2 credit notes. The join gives $15 \times 2 = 30$ rows. Each order appears twice, and each credit note fifteen times. So <b>both</b> totals are wrong, and each by its own factor:</p>
<div class="scroll"><table><thead><tr><th>Thousand VND</th><th>True total</th><th>After the join</th></tr></thead><tbody><tr><td>Credits</td><td>${fmt(credit)}</td><td>${fmt(fanCredit)}</td></tr><tr><td>Rows</td><td>600 orders, ${O.credits.length} credits</td><td>${fmt(fan)} matching rows</td></tr></tbody></table></div>
<p>Because the factors differ from shop to shop, the error cannot be removed afterwards by dividing. The report is not just too large, it is scrambled. A shop with many orders seems to have enormous credits, and the manager may call the wrong customer.</p>
<p>What went wrong is a question of meaning and not of technique. A join says that two rows belong together. The first credit note does not belong to the first order. The two lists have the shop in common and nothing else. The same thing happens whenever you join two tables that both have many rows for each key: sales and visits, shipments and complaints. Before a join, finish this sentence: "one row of the result is …". For orders and credits, you cannot finish it.</p>
<div data-ask="8"></div>` },
  { id: 'before', lens: 'tech', title: 'Group first, then join', html: R`
<p>The repair follows from the formula. The sums stay right if every key appears at most once on the right side, $m_k \leq 1$. So bring each table to one row per shop <b>before</b> you join.</p>
<p>Why does this work? After grouping, the left table has one row for shop $k$ with its sum $S_k$, and the right table has at most one row with its credit $C_k$. The join pairs one with one, so nothing is copied, and the total is still $\sum_k S_k$. And adding in groups gives the same as adding everything at once, because the order of a sum does not matter. You proved that in T1. Now you can also finish the sentence: one row of the result is a shop.</p>
<div data-run="12"></div>
<p>Two details decide whether this works in practice, and both are about meaning again. The customer code is text. Read as a number, "00103" becomes 103, and in another file it may stay "00103", so nothing matches. And a shop without credits has an empty cell after the left join. Here, empty really means zero, so <code>fillna(0)</code> is right. In another file, an empty cell may mean that somebody forgot to type the number, and then the same command would hide a mistake. The computer cannot know the difference. You must.</p>
<div data-essay="1"></div>` },
  { id: 'drill4', lens: 'math', title: 'Practice: rows and copies', html: R`<div data-drills="8-10"></div>` },
  /* ================= Part 5: A file from three offices ================= */
  { id: 'limits', lens: 'data', title: 'A clean table can still say something false', html: R`
<p>So far, somebody else had cleaned your tables. From now on, nobody has. The next file will contain visible faults, such as text in a column of numbers. But first look at the invisible ones, since they are in clean tables too. All of them come from the same source: a table says less than people read into it.</p>
<p>An empty cell, for example, says only that nothing was written. It may mean "no sales", "store closed" or "clerk forgot". pandas skips empty cells when it calculates an average. If they were real zeros, your average is too high, and nobody will tell you.</p>
<p>A number can also be complete and still measure something else than you think. The column <code>sold</code> looks like demand. But without the column <code>asked</code>, eggs would look like a product that sells ${fmt(Store.by.E01.sold / 28, 1)} a day, while customers wanted ${fmt(Store.by.E01.asked / 28, 1)}. An empty shelf makes sales small and leaves no trace of the customers who went away. Most real stores do not have the second column, so they plan with too small a number and create the next empty shelf.</p>
<p>You cannot find such things by staring at the table. You find them by asking the person who fills it in, and by counting. Write down the number of rows before and after every filter and join, and compare your totals with something that you know from elsewhere. The next section makes a method out of this last idea.</p>` },
  { id: 'control', lens: 'sc', title: 'Two numbers that you did not calculate', html: R`
<p>The order table of Part 4 was clean, but it did not arrive like that. Three offices of the distributor type the orders, and somebody puts the three lists into one file, <code>orders.csv</code>. Your question is simple: how many pieces did we ship in April?</p>
<p>How will you know that your answer is right? You could check the program, but the program may be perfect and the file wrong. You need somebody who knows the answer without your file. So before you open it, ask two people for a number:</p>
<ul><li><b>Finance</b> has sent invoices for <b>${fmt(O.money)}</b> thousand VND.</li><li><b>The warehouse</b> has counted <b>${fmt(O.pieces)}</b> pieces at the gate, returns already subtracted.</li></ul>
<p>These are [[control totals::A total from an independent source. Your result must agree with it, or you must explain the difference]]. They come from other systems, so they do not share the mistakes of your file, and this independence is what gives them their value. They are the second witness from lesson D1, now for a whole table. Accountants have worked in this way for centuries. Many data projects forget it, and then the first person who notices the mistake is the customer.</p>
<div class="key"><p>A cleaned file is finished when it agrees with a number from outside, and not when it looks tidy.</p></div>
<p>The file has the columns order, date, customer, sku, quantity, unit and amount. The rule behind them is: amount = pieces × price. <code>items.csv</code> has the price and the number of pieces in a case.</p>` },
  { id: 'look', lens: 'data', title: 'Take stock of the faults', html: R`
<p>It is tempting to repair the first fault as soon as you see it. Resist this. You do not know yet how many kinds of faults there are, and a repair can hide the next one. So the first program does not change anything. It only counts. A useful tool for this is <code>pd.to_numeric(column, errors="coerce")</code>, which turns text into numbers. Everything that it cannot read becomes <code>NaN</code>, "not a number".</p>
<div data-run="7"></div>
<p>The same tool is also the way to the most natural mistake. Somebody reads the column with <code>errors="coerce"</code>, adds it up, and is happy that the program runs. It prints ${fmt(O.steps[0][1])}. The warehouse says ${fmt(O.pieces)}. The word "coerce" has done what it promises: it has forced everything unclear out of the way, and with it many real pieces. Without the control total, you would have sent the first number to your manager, and it would have looked as good as any other.</p>
<div data-ask="3"></div>` },
  { id: 'pieces', lens: 'tech', title: 'From text to pieces', html: R`
<p>Now repair, one kind of fault after the other. The order of the steps matters, because each step needs what the one before has produced:</p>
<ol><li><b>Remove the copies.</b> A row is a copy if <b>every</b> cell is the same. The same shop may order the same product twice in a day, but then the order number differs.</li><li><b>Read "24 pcs".</b> Take the unit out of the text.</li><li><b>Fill the empty cells.</b> The amount and the price are there, so pieces = amount ÷ price. This is a calculation, not a guess.</li><li><b>Convert cases.</b> Where the unit is "case", multiply by the pieces in a case.</li></ol>
<p>The third step deserves a closer look. Filling empty cells sounds like guessing, and lesson D1 warned you about this. But here the amount and the price are in the row, and they leave only one possible number. This is a calculation. If the amount were missing too, you would have to leave the cell empty and report it.</p>
<div data-run="8"></div>
<p>The result is ${fmt(O.pieces - O.steps[5][1])}, and the warehouse counted ${fmt(O.pieces)}. You are ${fmt(O.steps[5][1])} pieces short, about 1%. Is this good enough? For many decisions, a number that is right within 1% would be fine. But you do not know that it is right within 1%. You only know that the total differs by 1%, and this could be two large mistakes that nearly cancel. A small difference that you cannot explain is more worrying than a large one that you can. So go on.</p>` },
  /* ================= Part 6: Faults that look healthy ================= */
  { id: 'hidden', lens: 'data', title: 'Faults that look healthy', html: R`
<p>A few pieces are still missing, although every cell is now a number in the right format. If you look at each column alone, you will find nothing, because there is nothing to find. The remaining fault does not sit in a cell. It sits between cells, and only a rule that connects them can show it: amount = pieces × price. Find the rows that break it.</p>
<div data-run="10"></div>
${N.silent} rows say "pcs", but the amount fits only if the quantity means cases. Somebody forgot to change the unit. Now you can see why no check of a single column could find them. 4 pieces of water is a normal order, and so is an amount of 336. Only together they are impossible.
<p>This is a general rule for judging data. The more columns a check connects, the more it can find. When you receive a new file, ask which of its columns are not independent of each other: price and amount, start and end, weight and number of boxes. Each such pair is a free witness.</p>
<div data-ask="5"></div>` },
  { id: 'dates', lens: 'data', title: 'Is 05/04 in April or in May?', html: R`
<p>One column is left, and it has caused more silent errors than any other. The office in the South writes dates as day/month/year, like everyone in Vietnam. The others write 2027-04-05. Watch what pandas does with the southern dates when you do not say anything.</p>
<div data-run="9"></div>
<p>By default, pandas reads 05/04/2027 in the American way, as May 4. There is no error message, because May 4 is a perfectly good date. Only from the 13th on does the American reading become impossible, since there is no month 13. There pandas complains, or worse, older versions switch the order for those rows only. Then one column contains both readings, and the first twelve days of April are spread over the whole year.</p>
<p>It is the problem of "1.200" from lesson D1 again. Both readings are normal, and the cell does not say which one was meant. So the rule is also the same. <b>Never let a program guess a format. Tell it.</b> And then check the result with something that you know: all these orders are from April.</p>
<div data-ask="4"></div>` },
  { id: 'bridge', lens: 'sc', title: 'The bridge from wrong to right', html: R`
<p>Now the two numbers agree: ${fmt(O.pieces)}. The work is finished, but you still have to convince somebody else. If you say "I cleaned the data", your manager has to believe you, and he cannot see whether you changed 5 rows or 500. Show him the way from the first number to the last one, step by step. Finance people call this a bridge.</p>
<div data-fig="bridge"></div>
<p>The first number was too low by ${pc((O.pieces - O.steps[0][1]) / O.pieces)}. But look at the directions of the steps. The copies pushed the total up, and everything else pushed it down. In another month the two could cancel, and the first number would agree with the warehouse by accident. The parts would still be wrong, one shop too high and another one too low. So the agreement of one total is good evidence, and it is no proof. Check the totals of the parts too, for example per region and per product.</p>
<div data-essay="0"></div>` },
  /* ================= Part 7: Which average is right? ================= */
  { id: 'planes', lens: 'data', title: 'Two airlines, real flights', html: R`
<p>Your data are clean, your joins are right, and still a table can mislead you. The last part of this lesson shows how, with real numbers from the United States that two airlines reported for five airports. They became famous through an article by Arnold Barnett in 1994. {{fly}} The question is one that a logistics manager asks every week about his carriers: who is more punctual?</p>
<div data-run="13"></div>
<p>Alaska Airlines was late more often, ${pc(rate[0])} against ${pc(rate[1])}. So a customer should choose America West? The calculation follows the rule from Part 2, first add and then divide, so nothing is wrong with it. Now look at each airport separately, and count at how many of them America West was better.</p>
<div data-fig="planes"></div>
<p>At none. At <b>every</b> airport, Alaska was more punctual, and in total it was less punctual. There is no mistake in the numbers and no trick in the calculation. This is called [[Simpson's paradox::A comparison that holds in every group is reversed when the groups are combined]]. If you are surprised, you are in good company. But do not leave it as a curiosity. Every total rate that you will ever compare can behave in this way, so you have to understand where it comes from.</p>
<div data-ask="9"></div>` },
  { id: 'weights', lens: 'math', title: 'A total rate is a weighted average', html: R`
<p>A total rate looks like one number about one airline. To see what is inside, write it down with letters. Let $f_i$ be the flights to airport $i$ and $r_i$ the share that is late. The number of late flights is $\sum f_i r_i$. Divide by all flights $F$:</p>
$$\text{total rate} = \frac{\sum f_i r_i}{F} = \sum_i \frac{f_i}{F}\, r_i = \sum_i w_i\, r_i$$
<p>Each airport counts with its <b>weight</b> $w_i$, its share of the flights, and the weights add up to 1. So a total rate contains two different things: how good you are at each place, and <b>where you fly</b>. The first is about the airline. The second is about its map.</p>
<p>The two maps were very different. In the year of these data, planes to Seattle and San Francisco were often late, whoever flew them. ${pc(share[0][4], 0)} of Alaska's flights went to Seattle. ${pc(share[1][1], 0)} of the flights of America West went to Phoenix, where planes were rarely late. So Alaska was judged mostly in the fog and America West mostly in the sun.</p>
<p>This explanation can be tested. What if both airlines had flown the same routes? Give Alaska the weights of America West, and keep its own rates. Its total would be ${pc(swap)} and not ${pc(rate[0])}, which is better than the ${pc(rate[1])} of America West. The paradox disappears as soon as the weights are equal. This method is called [[standardization::Comparing two rates with the same weights for both, to remove the effect of the mix]].</p>
<div data-ask="10"></div>` },
  { id: 'split', lens: 'math', title: 'Take the difference apart', html: R`
<p>We know now that the routes matter. A manager will ask how much. Of the gap between the two airlines, how much comes from the routes, and how much from punctuality? Start with one airport. Let airline A have the weight $a$ and the rate $x$, and B the weight $b$ and the rate $y$. The difference of the two products can be written like this:</p>
$$a x - b y = \underbrace{\frac{a + b}{2}\,(x - y)}_{\text{rate}} + \underbrace{\frac{x + y}{2}\,(a - b)}_{\text{mix}}$$
<p>The first part changes only the rate and uses the average weight. The second part changes only the weight and uses the average rate. This sounds reasonable, but is it also correct? Check it with the rules from T1. Open the brackets on the right, and multiply everything by 2:</p>
$$(ax - ay + bx - by) + (ax - bx + ay - by) = 2ax - 2by$$
<p>The terms $ay$ and $bx$ cancel, so the equation is true for any numbers. Its edges also say what they should. If both airlines have the same weights, $a = b$, the second part is zero, and the whole gap is punctuality. If they are equally punctual, $x = y$, the first part is zero, and the whole gap is the map. Add it over all airports, and the whole gap is split into two parts without any rest.</p>
<div data-run="14"></div>
<p>The gap of ${fmt((rate[0] - rate[1]) * 100, 1)} points is made of ${fmt(rateEff * 100, 1)} from punctuality and +${fmt(mixEff * 100, 1)} from the routes. Alaska was better by about ${fmt(-rateEff * 100, 0)} points, and its difficult airports cost it almost ${fmt(mixEff * 100, 0)}. The total showed only the sum of two large effects that point in opposite directions.</p>
<p>You will need this split again and again: for the fill rate per region, the cost per kilometer per type of truck, the margin per product group. Suppose that the fill rate of your company falls. Perhaps the service became worse. Perhaps every region is as good as before, and a difficult region has only grown. The first case needs a repair, and the second one needs an explanation. So each time a total changes, ask whether the parts have changed or only the mix.</p>` },
  { id: 'choose', lens: 'sc', title: 'So which number is the right one?', html: R`
<p>After this example, it is tempting to say: always look at the groups. This is not right either, and the difference is important. Compare two stories.</p>
<p>Fog in Seattle makes every airline late. The airport is a <b>condition</b> that lies outside the airline's work, and the comparison should not be about it. So remove its effect. Here the groups tell the truth, and the total misleads.</p>
<p>Now a warehouse introduces fast packing, and somebody asks whether it damages more goods. The share of damaged boxes falls among "express" orders and also among "normal" orders. It seems to be a success in every group. But fast packing has turned many normal orders into express orders, where damage is higher, and in total more boxes are damaged than before. Here the group is a <b>result</b> of what you want to judge. If you compare inside the groups, you remove a part of the effect that you are looking for. This time the total tells you what really happened to the customers.</p>
<p>Both tables can contain exactly the same numbers, so no formula can decide which way is right. You need to know how the data came about, and what caused what. It is the first time in this course that mathematics alone cannot answer. Lesson K8 returns to the question under the name of causal inference. Until then, whenever groups and total disagree, ask: did the group exist before the thing that I want to judge, or was it changed by it?</p>
<div data-ask="11"></div>
<div data-essay="2"></div>` },
  { id: 'drill5', lens: 'math', title: 'Practice: weights and mixes', html: R`<div data-drills="10-12"></div>` }],
  mine: [[R`Explain it`, R`Explain Simpson's paradox to a friend with an example that is not about airplanes: two hospitals, two teachers, two delivery companies. Invent small numbers that really show it, and say where the difference comes from.`], [R`Use it`, R`Take a table from your studies or from your phone (grades, expenses, bus rides). Finish the sentence "one row is …". Then name two questions that need the word "per", one question that needs a second table, and one number from outside that could serve as a control total.`], [R`Doubt it`, R`Remember a report or a chart with one total rate (a pass rate, a success rate, a late rate). Which mix could be hidden inside? What would you ask the person who made it?`]],
  asks: [
    { q: 'Before any calculation: what do you need to answer the owner\'s question?', opts: [['Units not served, and the profit per unit', 'Lost money = lost units × profit per unit. The first is in this table, the second is not. So we will need another table.'], ['Only the number of days with an empty shelf', 'A shelf that is empty at closing time may have lost 1 customer or 30.'], ['Only the units sold', 'What was sold was not lost. We need what customers asked for and did not get.']] },
    { q: 'Which line keeps the rows for milk with an empty shelf?', opts: [['<code>daily[(daily["sku"] == "M01") & (daily["closing"] == 0)]</code>', 'Two conditions, each in brackets, joined by &.'], ['<code>daily[daily["sku"] == "M01" and daily["closing"] == 0]</code>', '<code>and</code> works for one True or False. Here there are 224 of them. pandas needs &.'], ['<code>daily[(daily["sku"] = "M01") & (daily["closing"] = 0)]</code>', 'One equals sign gives a name. A question needs two.']] },
    { q: 'You group the 224 rows by <code>date</code>. How many rows does the result have?', num: 28, tol: .01, hint: 'One row per group. How many different dates are there?', why: 'There are 28 dates. Each group had 8 rows, one per product.' },
    { q: 'Why is the option <code>errors="coerce"</code> dangerous?', opts: [['It hides cells such as "24 pcs" as missing, and a sum ignores missing cells', 'The program keeps running and the total is too low. Always count how many cells were lost.'], ['It changes "24 pcs" to 24 without telling you', 'It does not. It gives NaN.'], ['It stops the program with an error', 'That is what happens <b>without</b> the option. An error would be better here.']] },
    { q: 'An order from the South has the date 05/04/2027. pandas reads it as May 4. Which check would find this mistake for certain?', opts: [['All dates must be in April, because the file is for April', 'A fact from outside the file. May 4 fails at once.'], ['The column must have a date type', 'It has one. May 4 is a date.'], ['There must be no empty dates', 'There are none. The date is filled with a wrong value.'], ['The dates must be sorted', 'A file from three offices does not need to be sorted.']] },
    { q: 'Water costs 7 and has 12 pieces in a case. A row says: quantity 4, unit pcs, amount 336. How many pieces were really shipped?', num: 48, tol: .1, hint: 'What does the amount say?', why: '$336 / 7 = 48$ pieces, which is exactly 4 cases of 12. The unit was wrong.' },
    { q: 'Left table: shop A 3 rows, B 2 rows, C 1 row. Right table: A 2 rows, B 1 row, D 5 rows. How many rows does the <b>left</b> join have?', num: 9, tol: .1, hint: '$\\sum n_k \\max(1, m_k)$ over the shops of the left table.', why: 'A: $3 \\times 2 = 6$. B: $2 \\times 1 = 2$. C has no partner and stays as 1. D is not in the left table. $6 + 2 + 1 = 9$.' },
    { q: `The orders have 600 rows, ${N.none} of them without a customer. The customer list has two rows without a code, and every other code once. How many rows does the left join give in pandas?`, num: 600 + N.none, tol: .1, hint: 'For the empty key: $n = 5$ and $m = 2$.', why: `All other rows stay single: 595. The empty key gives $5 \\times 2 = 10$. Together ${600 + N.none}. In a database it would be 600.` },
    { q: 'A shop has 12 orders with a total of 9,000 and 3 credit notes with a total of 400. What does the joined table show as the total of the <b>credits</b>?', num: 4800, tol: .5, hint: 'How often does each credit note appear?', why: 'Each credit note appears once for each of the 12 orders: $400 \\times 12 = 4800$. And each order appears 3 times, so sales would be 27,000.' },
    { q: 'How can Alaska be better at every airport and worse in total?', opts: [['It flies mostly to airports where all planes are often late', 'Its total is dominated by Seattle. The mix is different, not the skill.'], ['The numbers of one airline must be wrong', 'All numbers are right. You can check each division.'], ['The total ignores the small airports', 'It counts every flight once.'], ['Alaska has fewer flights, so its rate is less exact', 'It has more than 3,700 flights. Chance is not the reason.']] },
    { q: 'Two warehouses. In A, 80% of the orders are small with 1% errors, and 20% are large with 6% errors. What is the total error rate in percent?', num: 2, tol: .02, hint: '$w_1 r_1 + w_2 r_2$', why: '$0.8 \\times 1 + 0.2 \\times 6 = 0.8 + 1.2 = 2\\%$. The simple average of 1 and 6 would be 3.5%.' },
    { q: 'The fill rate of a company fell from 95% to 93%. In every one of its four regions it rose. What happened?', opts: [['More orders now come from a region with a low fill rate', 'Only the mix can lower the total when every part improves.'], ['The regions must have calculated their numbers wrongly', 'Possible in life, but not needed. The numbers can all be right.'], ['The company became worse at serving its customers', 'In every region it became better.'], ['This is impossible', 'You have just seen a real example with airlines.']] }],
  essays: [
    { q: 'Write to the manager of the three offices, 80 to 150 words. What was wrong, how much did it matter, and what <b>one</b> change in the way of working would prevent the most damage? Name nobody.', min: 55, answer: R`<p>We checked the 612 order lines of April against the count of the warehouse. A simple sum gives ${fmt(O.steps[0][1])} pieces, and the true number is ${fmt(O.pieces)}. After the repair both agree exactly.</p><p>There were six kinds of faults. Twelve lines were in the file twice. The largest effect came from units: in ${N.cases + N.silent} lines the quantity meant cases and not pieces, and in ${N.silent} of these the file did not even say so.</p><p>I suggest one change: a form with a separate field for the unit, a list to choose from, and an immediate check that quantity times price gives the amount. It takes the clerk no extra time and would have stopped the unit mistakes, the texts and the empty cells. The copies come from the way we combine the lists. I will solve that on our side.</p>`, points: ['The difference in pieces, and the source of the right number', 'The kinds of faults, with the most important one first', 'One change, not a list of ten', 'A reason why this change and not another one', 'No blame'] },
    { q: 'A dashboard shows sales that are 8% higher than the number from finance. You have one hour. Describe your plan step by step, 80 to 150 words. What do you check first, and why?', min: 55, answer: R`<p>First I would compare the number of order rows in the dashboard with the number in the source. Too much money usually means too many rows, and this check takes a minute.</p><p>If there are more rows, a join has copied some. I would go through the joins one by one, count the rows before and after, and look for keys that appear twice in a table that should have them once. Empty keys and products that were entered twice are the usual suspects. <code>validate="many_to_one"</code> finds the place.</p><p>If the number of rows is right, I would compare the totals per month, region and product. A gap of 8% in every group points to a definition, for example prices with tax. A gap in one group only points to a data fault there.</p><p>I would not change the dashboard before I can explain the 8% completely.</p>`, points: ['Row counts come first, because they are cheap and informative', 'Joins with repeated or empty keys', 'A second path if the rows are right: definitions, such as tax', 'Comparing by group to locate the gap', 'The gap must be explained before anything is changed'] },
    { q: 'Two transport companies deliver for you. Company P is late in 9% of all deliveries, company Q in 6%. P delivers mostly to the mountains, Q mostly in the city. Your manager wants to end the contract with P. Write 80 to 150 words: what do you need to know, and how would you decide?', min: 55, answer: R`<p>Please wait. The two numbers cannot be compared yet, because P drives mostly to places where every truck is late more often. I need the late deliveries of both companies separately for the city and the mountains.</p><p>Then I would calculate what each company would reach with the <b>same</b> mix, for example our own mix of deliveries. If P is also better in the city, it may be the better company although its total is worse. If P is worse in both, the manager is right.</p><p>One problem remains. If Q hardly ever drives to the mountains, its rate there rests on a few trips and tells us little. In that case I would give Q some mountain routes for two months and compare again. Ending the contract now could leave us with a company that has never done the difficult part of the work.</p>`, points: ['The mix is named as a possible reason', 'Rates per region for both companies', 'A comparison with the same weights', 'Few data for Q in the mountains', 'A next step that is cheap and can be reversed'] }],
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
print(answer.head(4))`, done: 'Write a second entry for M01 into <code>products</code> and run it again. <code>validate</code> stops the program. Remove <code>validate</code>, and nobody warns you.' },
    { files: 1, task: 'Count, do not repair. Set <code>copies</code> (rows that are a full copy of an earlier row), <code>empty</code> (empty cells in quantity), <code>text</code> (cells in quantity that are filled but are not a number) and <code>money</code> (the sum of amount without the copies).', start: ORD + R`print(orders.shape)
print(orders.head(4))
print(orders["unit"].value_counts())

copies = 
empty = 
numbers = pd.to_numeric(orders["quantity"], errors="coerce")
text = 
money = 
print(copies, empty, text, money)`, check: R`
assert copies == ${N.twice}, "orders.duplicated() is True for each row that is a copy of an earlier one. Count the True."
assert empty == ${O.raw.filter(x => x.quantity === '').length}, "Count the empty cells of the column quantity: isna() and sum()."
assert text == ${O.raw.filter(x => / /.test(x.quantity)).length}, "These cells are NaN in numbers, but not empty in the file. Two conditions, joined with &."
assert money == ${O.money}, "Remove the copies first, then add the column amount. It should agree with finance."`, hint: 'For text: <code>(numbers.isna() & orders["quantity"].notna()).sum()</code>. For money: <code>orders.drop_duplicates()["amount"].sum()</code>.', answer: ORD + R`print(orders.shape)
print(orders.head(4))
print(orders["unit"].value_counts())

copies = orders.duplicated().sum()
empty = orders["quantity"].isna().sum()
numbers = pd.to_numeric(orders["quantity"], errors="coerce")
text = (numbers.isna() & orders["quantity"].notna()).sum()
money = orders.drop_duplicates()["amount"].sum()
print(copies, empty, text, money)`, done: 'The money already agrees with finance. So the amounts are right, and you may use them to repair the quantities. This is the reason to check the totals one at a time.' },
    { files: 1, task: 'Do the four steps. At the end <code>orders</code> has 600 rows and a column <code>pieces</code>, and <code>total</code> is its sum.', start: ORD + R`
# 1. remove the copies
orders = 

# 2. read "24 pcs" as 24
orders["pieces"] = pd.to_numeric(orders["quantity"], errors="coerce")

# prices and pieces per case
orders = orders.merge(items, on="sku", validate="many_to_one")

# 3. fill the empty cells: amount / price
gap = orders["pieces"].isna()
orders.loc[gap, "pieces"] = 

# 4. convert the cases
case = orders["unit"] == "case"


total = orders["pieces"].sum()
print(len(orders), total)`, check: R`
assert len(orders) == 600, "After removing the copies there should be 600 rows. You have " + str(len(orders)) + "."
_t = orders.set_index("order")["pieces"]
assert not _t.isna().any(), "Some cells in pieces are still empty."
assert total != ${O.pieces - O.steps[5][1] - O.steps[4][1]}, "Step 4 is missing: where the unit is case, multiply pieces by per_case."
assert abs(total - ${O.pieces - O.steps[5][1]}) < .5, "The total should be ${O.pieces - O.steps[5][1]}. Check the steps one at a time, and print the total after each."`, hint: 'Step 2: <code>orders["quantity"].str.replace(" pcs", "")</code>. Step 4: <code>orders.loc[case, "pieces"] = orders["pieces"] * orders["per_case"]</code>.', answer: ORD + CLEAN + R`
total = orders["pieces"].sum()
print(len(orders), total)`, done: '<code>orders.loc[rows, "column"] = …</code> changes only the chosen rows. pandas matches the values by row, so you can write the full column on the right side.' },
    { files: 1, task: 'First run it and look at the months. Then set <code>good</code> to the right dates: read the two formats separately and put them together.', start: ORD + R`south = orders["date"].str.contains("/")
print(south.sum(), "dates with a slash")

first12 = orders["date"][south].str[:2].astype(int) <= 12
wrong = pd.to_datetime(orders["date"][south][first12])        # pandas decides
print(wrong.dt.month.value_counts().sort_index())

good = pd.to_datetime(orders["date"].where(~south), format="%Y-%m-%d")
good = good.fillna(pd.to_datetime(orders["date"].where(south), format="___"))
print(good.dt.month.value_counts())`, check: R`
assert good.notna().all(), "Some dates are still empty. Does the format describe 05/04/2027: day, month, year with slashes?"
assert (good.dt.month == 4).all(), "Not all dates are in April. %d is the day and %m is the month."
assert len(good) == 612, "Keep one date for each row."`, hint: 'The letters are the same as in the line above: <code>%d</code> for the day, <code>%m</code> for the month, <code>%Y</code> for the year with four digits.', answer: ORD + R`south = orders["date"].str.contains("/")
print(south.sum(), "dates with a slash")

first12 = orders["date"][south].str[:2].astype(int) <= 12
wrong = pd.to_datetime(orders["date"][south][first12])        # pandas decides
print(wrong.dt.month.value_counts().sort_index())

good = pd.to_datetime(orders["date"].where(~south), format="%Y-%m-%d")
good = good.fillna(pd.to_datetime(orders["date"].where(south), format="%d/%m/%Y"))
print(good.dt.month.value_counts())`, done: 'Without the format, April orders were spread over a whole year. A chart by month would have shown a very interesting season that never existed.' },
    { files: 1, task: 'The four steps are done. Set <code>bad</code> to the rows where pieces × price is not equal to amount. Look at them, repair them, and set <code>total</code>.', start: ORD + CLEAN + R`
bad = 
print(bad[["order", "sku", "quantity", "unit", "amount", "price", "per_case"]])

# repair


total = orders["pieces"].sum()
print(total)`, check: R`
assert len(bad) == ${N.silent}, "There are ${N.silent} rows in which pieces * price differs from amount."
assert (orders["pieces"] * orders["price"] == orders["amount"]).all(), "After the repair every row must follow the rule. What should pieces be, given amount and price?"
assert total == ${O.pieces}, "The warehouse counted ${O.pieces}."`, hint: 'Filter: <code>orders[orders["pieces"] * orders["price"] != orders["amount"]]</code>. For the repair, amount ÷ price gives the pieces, as for the empty cells.', answer: ORD + CLEAN + R`
bad = orders[orders["pieces"] * orders["price"] != orders["amount"]]
print(bad[["order", "sku", "quantity", "unit", "amount", "price", "per_case"]])

# repair
orders["pieces"] = orders["amount"] / orders["price"]

total = orders["pieces"].sum()
print(total)`, done: `${fmt(O.pieces)}. Both control totals agree, to the last piece. Now you may say that the file is clean.` },
    { files: 1, task: 'Write <code>predict(left, right, key)</code>. It returns the number of rows of a <b>left</b> join without doing the join. Empty keys count as a key of their own, as in pandas.', start: CLN + R`
def predict(left, right, key):
    n = left[key].value_counts(dropna=False)     # rows per key on the left
    m = right[key].value_counts(dropna=False)    # rows per key on the right
    m = m.reindex(n.index).fillna(0)             # the same keys, 0 if there is none


print(predict(orders, customers, "customer"), len(orders.merge(customers, on="customer", how="left")))
print(predict(orders, credits, "customer"), len(orders.merge(credits, on="customer", how="left")))`, check: R`
for _l, _r in [(orders, customers), (orders, credits), (credits, orders), (credits, customers), (customers, credits)]:
    _p = predict(_l, _r, "customer")
    assert _p is not None, "The function must return the number."
    assert _p == len(_l.merge(_r, on="customer", how="left")), "The prediction " + str(_p) + " is wrong for one pair of tables. A left row without a partner still gives one row: use max(1, m)."`, hint: '<code>m.clip(lower=1)</code> replaces every value below 1 by 1. Then multiply by <code>n</code> and add.', answer: CLN + R`
def predict(left, right, key):
    n = left[key].value_counts(dropna=False)     # rows per key on the left
    m = right[key].value_counts(dropna=False)    # rows per key on the right
    m = m.reindex(n.index).fillna(0)             # the same keys, 0 if there is none
    return int((n * m.clip(lower=1)).sum())

print(predict(orders, customers, "customer"), len(orders.merge(customers, on="customer", how="left")))
print(predict(orders, credits, "customer"), len(orders.merge(credits, on="customer", how="left")))`, done: 'The prediction is right for every pair of tables. Look at the first line: 605 rows from 600 orders. The next section explains the five.' },
    { files: 1, task: 'Set <code>net</code> to the sales minus the credits for each region, as a pandas Series with the three regions. Leave out the orders without a customer code.', start: CLN + R`
known = customers.dropna(subset=["customer"])
sales = orders.groupby("customer")["amount"].sum()      # one row per shop
credit =                                                # one row per shop

shops = known.merge(sales, on="customer", how="left")
shops = 
shops["net"] = 

net = 
print(net)`, check: R`
assert set(net.index) == {"North", "Central", "South"}, "net should have one value for each region: group shops by region."
assert not net.isna().any(), "A region is empty. Shops without credits have an empty cell. Use fillna(0)."
assert net["North"] == ${net.North} and net["Central"] == ${net.Central} and net["South"] == ${net.South}, "The numbers are not right yet. North should be ${net.North}. Did you forget fillna(0) for the shops without credits, or is a table joined before it is grouped?"`, hint: 'credit works like sales. Then join it as well, and calculate <code>shops["amount"].fillna(0) - shops["credit"].fillna(0)</code>.', answer: CLN + R`
known = customers.dropna(subset=["customer"])
sales = orders.groupby("customer")["amount"].sum()      # one row per shop
credit = credits.groupby("customer")["credit"].sum()    # one row per shop

shops = known.merge(sales, on="customer", how="left")
shops = shops.merge(credit, on="customer", how="left")
shops["net"] = shops["amount"].fillna(0) - shops["credit"].fillna(0)

net = shops.groupby("region")["net"].sum()
print(net)`, done: 'Without <code>fillna(0)</code>, half of the shops would have an empty net value, and the sum would skip them silently.' },
    { files: 1, task: 'Set <code>total_rate</code> to the share of late flights per airline, and <code>by_airport</code> to a table with the airports as rows and the airlines as columns.', start: R`import pandas as pd

flights = pd.read_csv("flights.csv")
flights["flights"] = flights["on_time"] + flights["delayed"]
print(flights)

total = flights.groupby("airline")[["delayed", "flights"]].sum()
total_rate = 

flights["rate"] = 
by_airport = flights.pivot(index="airport", columns="airline", values="rate")
print(total_rate)
print(by_airport.round(3))`, check: R`
assert abs(total_rate["Alaska"] - ${rate[0]}) < 1e-9, "The total rate is all late flights divided by all flights of the airline."
assert by_airport.shape == (5, 2) and abs(by_airport.loc["Seattle", "Alaska"] - ${late(air[0][4])}) < 1e-9, "rate is delayed divided by flights, for each row."`, hint: '<code>total["delayed"] / total["flights"]</code>, and the same with the columns of <code>flights</code>.', answer: R`import pandas as pd

flights = pd.read_csv("flights.csv")
flights["flights"] = flights["on_time"] + flights["delayed"]
print(flights)

total = flights.groupby("airline")[["delayed", "flights"]].sum()
total_rate = total["delayed"] / total["flights"]

flights["rate"] = flights["delayed"] / flights["flights"]
by_airport = flights.pivot(index="airport", columns="airline", values="rate")
print(total_rate)
print(by_airport.round(3))`, done: 'Compare the two outputs. Who is better?' },
    { files: 1, task: 'Set <code>rate_effect</code> and <code>mix_effect</code> with the formula above. A is Alaska and B is America West. Then test that both together give the whole gap.', start: R`import pandas as pd

flights = pd.read_csv("flights.csv")
flights["flights"] = flights["on_time"] + flights["delayed"]
flights["rate"] = flights["delayed"] / flights["flights"]
flights["weight"] = flights["flights"] / flights.groupby("airline")["flights"].transform("sum")

rate = flights.pivot(index="airport", columns="airline", values="rate")
weight = flights.pivot(index="airport", columns="airline", values="weight")
x, y = rate["Alaska"], rate["America West"]
a, b = weight["Alaska"], weight["America West"]

rate_effect = 
mix_effect = 
gap = (a * x).sum() - (b * y).sum()
print(round(rate_effect, 4), round(mix_effect, 4), round(gap, 4))`, check: R`
assert abs(rate_effect + mix_effect - gap) < 1e-9, "The two effects must add up to the gap. Did you add over the five airports with .sum()?"
assert abs(rate_effect - (${rateEff})) < 1e-9, "The rate effect is the average weight times the difference of the rates."
assert abs(mix_effect - ${mixEff}) < 1e-9, "The mix effect is the average rate times the difference of the weights."`, hint: '<code>((a + b) / 2 * (x - y)).sum()</code> is the first one.', answer: R`import pandas as pd

flights = pd.read_csv("flights.csv")
flights["flights"] = flights["on_time"] + flights["delayed"]
flights["rate"] = flights["delayed"] / flights["flights"]
flights["weight"] = flights["flights"] / flights.groupby("airline")["flights"].transform("sum")

rate = flights.pivot(index="airport", columns="airline", values="rate")
weight = flights.pivot(index="airport", columns="airline", values="weight")
x, y = rate["Alaska"], rate["America West"]
a, b = weight["Alaska"], weight["America West"]

rate_effect = ((a + b) / 2 * (x - y)).sum()
mix_effect = ((x + y) / 2 * (a - b)).sum()
gap = (a * x).sum() - (b * y).sum()
print(round(rate_effect, 4), round(mix_effect, 4), round(gap, 4))`, done: '<code>transform("sum")</code> calculates the sum of each group and writes it next to every row of the group. It is the standard way to turn numbers into shares.' }],
  drills: [
    { s: 'Total of one group', make: r => { const K = SKU(r, 3), rows = mixed(r, K, 7), k = r.pick(K), v = rows.filter(x => x[0] === k).map(x => x[1]); return { q: `${small(['sku', 'sold'], rows)}<code>df.groupby("sku")["sold"].sum()</code> gives one number per product. What is the number for ${k}?`, num: v.reduce(add), hint: `Mark the rows with ${k} first. Ignore all others.`, steps: [`Rows with ${k}: ${v.join(', ')}`, `$${v.join(' + ')} = ${v.reduce(add)}$`] }; } },
    { s: 'Average of one group', make: r => { const K = SKU(r, 3), rows = mixed(r, K, 7), k = r.pick(K), v = rows.filter(x => x[0] === k).map(x => x[1]), m = v.reduce(add) / v.length; return { q: `${small(['sku', 'sold'], rows)}What does <code>df.groupby("sku")["sold"].mean()</code> give for ${k}? One decimal.`, num: m, tol: .06, hint: 'Divide by the number of rows in this group, not by all rows.', steps: [`Rows with ${k}: ${v.join(', ')}. That is ${v.length}.`, `$${v.reduce(add)}/${v.length} = ${fmt(m, 1)}$`] }; } },
    { s: 'Rows after grouping', make: r => { const a = r.int(3, 30), b = r.int(5, 60), c = r.pick([7, 14, 28, 30]), w = r.pick([['store', a, 'one row per store'], ['product', b, 'one row per product'], ['store", "product', a * b, 'one row per pair of store and product'], ['store", "day', a * c, 'one row per pair of store and day']]); return { q: `A table has one row for each store, product and day: ${a} stores, ${b} products, ${c} days. Nothing is missing. How many rows are left after <code>groupby(["${w[0]}"])</code> and a sum?`, num: w[1], hint: 'What does one row mean after the group? Count how many of those exist.', steps: [`After the group: ${w[2]}.`, w[1] === a * b ? `$${a} \\times ${b} = ${w[1]}$` : w[1] === a * c && w[0].includes('day') ? `$${a} \\times ${c} = ${w[1]}$` : `There are ${w[1]} of them.`] }; } },
    { s: 'Fill rate of a group', make: r => { const K = SKU(r, 2), rows = [0, 1, 0, 1, 0].map(i => { const a = r.int(20, 80); return [K[i], a, a - r.int(0, 15)]; }), k = K[0], g = rows.filter(x => x[0] === k), A = g.reduce((s, x) => s + x[1], 0), S = g.reduce((s, x) => s + x[2], 0); return { q: `${small(['sku', 'asked', 'sold'], rows)}What is the fill rate of ${k} over all its rows, in percent? One decimal.`, num: S / A * 100, tol: .06, hint: 'Two sums first, one division after. Do not average the rates of the rows.', steps: [`Asked: $${g.map(x => x[1]).join(' + ')} = ${A}$. Sold: $${g.map(x => x[2]).join(' + ')} = ${S}$`, `$${S}/${A} = ${fmt(S / A * 100, 1)}\\%$`] }; } },
    { s: 'Rows after a left join', make: r => { const { L, P, n } = tables(r); const rows = L.reduce((s, x) => s + Math.max(1, n(x[0])), 0); return { q: `${pair(L, P)}The left table is joined with the right one by <code>sku</code>, <code>how="left"</code>. How many rows does the result have?`, num: rows, hint: 'Take the left rows one by one. No match still gives one row. Two matches give two rows.', steps: [L.map(x => `${x[0]}: ${n(x[0]) || 'no match, 1'}`).join('. ') + '.', `$${L.map(x => Math.max(1, n(x[0]))).join(' + ')} = ${rows}$`] }; } },
    { s: 'Rows after an inner join', make: r => { const { L, P, n } = tables(r); const rows = L.reduce((s, x) => s + n(x[0]), 0); return { q: `${pair(L, P)}The two tables are joined by <code>sku</code>, <code>how="inner"</code>. How many rows does the result have?`, num: rows, hint: 'An inner join drops every row without a match.', steps: [L.map(x => `${x[0]}: ${n(x[0])}`).join('. ') + '.', `$${L.map(x => n(x[0])).join(' + ')} = ${rows}$`] }; } },
    { s: 'Revenue after a join', make: r => { const K = SKU(r, 3), p = Object.fromEntries(K.map(k => [k, r.int(2, 12) * 5])), L = [0, 1, 2, r.int(0, 2)].map(i => [K[i], r.int(2, 20)]), v = L.map(x => x[1] * p[x[0]]); return { q: `${pair(L, K.map(k => [k, p[k]]))}What is the total revenue after the join?`, num: v.reduce(add), hint: 'Look up the price for each sales row, multiply, then add.', steps: [L.map(x => `$${x[1]} \\times ${p[x[0]]} = ${x[1] * p[x[0]]}$`).join(', '), `$${v.join(' + ')} = ${v.reduce(add)}$`] }; } },
    { s: 'What a duplicate costs', make: r => { const K = SKU(r, 3), p = Object.fromEntries(K.map(k => [k, r.int(2, 12) * 5])), L = [0, 1, 2, 0].map(i => [K[i], r.int(2, 20)]), d = K[0], u = L.filter(x => x[0] === d).map(x => x[1]); return { q: `${pair(L, [...K.map(k => [k, p[k]]), [d, p[d]]])}Somebody entered ${d} twice in the product table. By how much is the revenue too high after the join?`, num: u.reduce(add) * p[d], hint: `Every sales row of ${d} is copied once.`, steps: [`Units of ${d}: $${u.join(' + ')} = ${u.reduce(add)}$`, `They are counted a second time: $${u.reduce(add)} \\times ${p[d]} = ${u.reduce(add) * p[d]}$`] }; } },
    { s: 'Predict the rows of a join', make: r => { const n = [r.int(1, 9), r.int(1, 9), r.int(1, 9)], m = [r.int(0, 4), r.int(0, 4), r.int(1, 4)], d = r.int(1, 6), left = r.int(0, 1), f = i => left ? n[i] * Math.max(1, m[i]) : n[i] * m[i], v = f(0) + f(1) + f(2); return { q: `Rows per key in the left table: A ${n[0]}, B ${n[1]}, C ${n[2]}. In the right table: A ${m[0]}, B ${m[1]}, C ${m[2]}, D ${d}. How many rows does the <b>${left ? 'left' : 'inner'}</b> join have?`, num: v, hint: left ? 'For each key of the left table: $n \\times m$, but at least $n$.' : 'For each key: $n \\times m$. A key that is missing on one side gives 0.', steps: [n.map((x, i) => `${names[i]}: ${x} × ${m[i]}${left && !m[i] ? ', no partner, so ' + x : ' = ' + x * m[i]}`).join('. ') + '.', `D is only on the right side, so it adds nothing.`, `$${f(0)} + ${f(1)} + ${f(2)} = ${v}$`] }; } },
    { s: 'Two lists joined by mistake', make: r => { const o = [r.int(2, 9), r.int(2, 9)], c = [r.int(1, 4), r.int(1, 4)], s = [r.int(5, 40) * 100, r.int(5, 40) * 100], v = s[0] * c[0] + s[1] * c[1] - s[0] - s[1]; return { q: `Shop A has ${o[0]} orders with a total of ${fmt(s[0])} and ${c[0]} credit ${c[0] > 1 ? 'notes' : 'note'}. Shop B has ${o[1]} orders with a total of ${fmt(s[1])} and ${c[1]} credit ${c[1] > 1 ? 'notes' : 'note'}. Somebody joins orders and credits by shop and adds the order amounts. By how much is the result too high?`, num: v, hint: 'How often does each order appear after the join?', steps: [`Each order of A appears ${c[0]} ${c[0] > 1 ? 'times' : 'time'}, each order of B ${c[1]} ${c[1] > 1 ? 'times' : 'time'}.`, `After the join: $${s[0]} \\times ${c[0]} + ${s[1]} \\times ${c[1]} = ${s[0] * c[0] + s[1] * c[1]}$`, `Right: $${s[0]} + ${s[1]} = ${s[0] + s[1]}$. Too high by ${v}.`] }; } },
    { s: 'The same mix for both', make: r => { const w = r.int(2, 8) * 10, u = 100 - r.int(2, 8) * 10, a = r.int(1, 8), b = a + r.int(3, 14), v = (u * a + (100 - u) * b) / 100, own = (w * a + (100 - w) * b) / 100; return { q: `Carrier P is late in ${a}% of its city trips and in ${b}% of its mountain trips. ${w}% of its trips are in the city. Carrier Q has ${u}% city trips. Which total rate would P have with the mix of Q, in percent? One decimal.`, num: v, tol: .06, hint: 'Keep the rates of P. Use the weights of Q.', steps: [`With its own mix: $0.${w} \\times ${a} + 0.${100 - w} \\times ${b} = ${fmt(own, 1)}\\%$. This is not asked.`, `Weights of Q: city ${u}%, mountains ${100 - u}%`, `$${u / 100} \\times ${a} + ${(100 - u) / 100} \\times ${b} = ${fmt(v, 1)}\\%$`] }; } },
    { s: 'Rate or mix?', make: r => { const a = r.int(2, 8) * 10, b = r.int(2, 8) * 10, x1 = r.int(1, 10), y1 = r.int(1, 10), x2 = r.int(8, 25), y2 = r.int(8, 25), v = ((x1 + y1) / 2 * (a - b) + (x2 + y2) / 2 * (b - a)) / 100, tot = (a * x1 + (100 - a) * x2 - b * y1 - (100 - b) * y2) / 100; return { q: `Last month ${b}% of the orders were small, with ${y1}% errors. The others were large, with ${y2}% errors. This month ${a}% were small, with ${x1}% errors, and the large ones had ${x2}% errors. How many points of the change in the total error rate come from the <b>mix</b>? Two decimals. It can be negative.`, num: v, tol: .011, hint: 'For each group: average rate × change of the share. Then add both groups.', steps: [`Small: $\\frac{${x1} + ${y1}}{2} \\times ${fmt((a - b) / 100, 1).replace('−', '-')} = ${fmt((x1 + y1) / 2 * (a - b) / 100, 2).replace('−', '-')}$`, `Large: $\\frac{${x2} + ${y2}}{2} \\times ${fmt((b - a) / 100, 1).replace('−', '-')} = ${fmt((x2 + y2) / 2 * (b - a) / 100, 2).replace('−', '-')}$`, `Mix: $${fmt(v, 2).replace('−', '-')}$ points. The total changed by ${fmt(tot, 2)}, the rest is the rates.`] }; } }],
  quiz: [
    { q: 'In a tidy table, what is a row?', opts: [['One observation, for example one product on one day', 'And each column is one variable.'], ['One variable, for example units sold', 'Variables are columns.'], ['One report', 'A report is made from a table. It is not a row in it.']] },
    { q: 'A table has 300 stores, 50 products and 7 days, with one row per store, product and day. How many rows?', num: 105000, tol: .5, hint: 'Each combination has its own row.', why: '$300 \\times 50 \\times 7 = 105{,}000$.' },
    { q: 'Sales have 1,000 rows. After a left join with the product table there are 1,040. What happened?', opts: [['Some product codes appear twice in the product table', 'Each matching sales row was copied. Use <code>validate="many_to_one"</code>.'], ['Some products are missing in the product table', 'In a left join those rows stay, with empty cells. The count would not change.'], ['Forty new sales were found', 'A join does not create sales.']] },
    { q: 'Day 1: 10 asked, 5 sold. Day 2: 90 asked, 90 sold. What is the fill rate over both days, in percent?', num: 95, tol: .05, hint: 'Add first, then divide.', why: '95 sold of 100 asked. The average of 50% and 100% would be 75%, which gives a quiet day too much weight.' },
    { q: 'A column of quantities has the type text. The most likely cause is', opts: [['at least one cell has something that is not a number', 'For example "12 pcs" or "-". One such cell turns the whole column into text.'], ['the numbers are too large', 'Large numbers are still numbers.'], ['the table has too many rows', 'The number of rows does not change types.']] },
    { q: 'From lesson D1: <code>totals.get("X9", 0)</code> when the key "X9" does not exist gives', opts: [['0', 'The second value is the answer for missing keys.'], ['an error', '<code>totals["X9"]</code> would give a KeyError. <code>get</code> does not.'], ['"X9"', 'It gives a value, not the key.']] },
    { q: 'From lesson T2: a table shows monthly orders of 200, 210, 220.5 and 231.5. The shape is', opts: [['exponential: 5% more each month', '210/200 = 1.05, 220.5/210 = 1.05. The ratio is constant.'], ['a line: 10 more each month', 'The first step is 10, but the next ones are 10.5 and 11.'], ['a parabola', 'Look at the ratio between neighbors first.']] },
    { q: 'Table A has 4 rows for shop X and 1 row for shop Y. Table B has 3 rows for X and 2 rows for Y. How many rows does the inner join on the shop have?', num: 14, tol: .01, hint: 'For each shop, multiply the two counts. Then add.', why: '$4 \\times 3 + 1 \\times 2 = 14$.' },
    { q: 'You have orders and returns, both with many rows per customer. You need sales minus returns per customer. What is the safe way?', opts: [['Group each table to one row per customer, then join', 'Nothing is copied, because every key appears at most once on each side.'], ['Join both tables, then group', 'Each order is copied once for each return, and each return once for each order. Both totals are too high.'], ['Join them and remove the duplicate rows', 'Two real orders can look the same. You would lose them, and other copies would stay.']] },
    { q: 'You have repaired a file. How do you know that you are finished?', opts: [['The total agrees with a number from another system, or you can explain the difference', 'A control total does not share the mistakes of your file.'], ['There are no empty cells left', 'A wrong number is not empty. Six orders with the wrong unit looked perfectly healthy.'], ['The program runs without an error', 'It also ran when dates in April became dates in May.']] },
    { q: 'A team is faster than another team for small orders and also for large orders, but slower in total. What explains it?', opts: [['It has a larger share of large orders', 'The total mixes the speed with the kind of work. Compare both with the same weights.'], ['One of the three numbers is wrong', 'All three can be right. This is Simpson\'s paradox.'], ['It has too few orders', 'The size of the sample is not the reason here.']] }],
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
      d.onclick = () => { dup = !dup; d.setAttribute('aria-pressed', dup); d.textContent = dup ? 'Remove the second row' : 'Add a second row for M01'; show(p.at()); }; controls(b, seg('Kind of join', [['left', 'Left join'], ['inner', 'Inner join']], how, k => { how = k; show(p.at()); }), d); b.append(p, say, o); p.set(0); },
    bridge(b) { figure(b, 'From the first number to the right one', 'Pieces shipped in April. Step through the repairs.'); const S = O.steps, tot = S.map((_, i) => sum(S.slice(0, i + 1).map(x => x[1]))), lo = 29500, hi = 32600, say = el('<p class="say"></p>'); let k = 0; const draw = plot(b, 290, w => { const n = S.length + 1, c = w / n, Y = v => 236 - (v - lo) / (hi - lo) * 214, bw = Math.min(70, c - 10); const col = i => i ? S[i][1] < 0 ? 'var(--hot)' : 'var(--teal)' : 'var(--navy)'; return `<path d="M0 ${Y(O.pieces)}H${w}" stroke="var(--blue)" stroke-width="2.5" stroke-dasharray="7 6"/>` + S.map((s, i) => { if (i > k) return ''; const a = i ? tot[i - 1] : lo, z = tot[i], x = i * c + (c - bw) / 2; return `<rect data-k="b${i}" x="${x}" y="${Y(Math.max(a, z))}" width="${bw}" height="${Math.max(3, Math.abs(Y(a) - Y(z)))}" rx="5" fill="${col(i)}"/><text class="b" x="${x + bw / 2}" y="${Y(Math.max(a, z)) - 7}" text-anchor="middle">${i ? (s[1] > 0 ? '+' : '−') + fmt(Math.abs(s[1])) : fmt(s[1])}</text>`; }).join('') + (k === S.length - 1 ? `<rect data-k="end" x="${(n - 1) * c + (c - bw) / 2}" y="${Y(O.pieces)}" width="${bw}" height="${236 - Y(O.pieces)}" rx="5" fill="var(--navy)"/>` : '') + Array.from({ length: n }, (_, i) => `<text x="${i * c + c / 2}" y="258" text-anchor="middle">${i === n - 1 ? 'end' : i || 'start'}</text>`).join('') + `<text x="0" y="284">The scale begins at ${fmt(lo)}.</text>`; }, 'Waterfall of six repairs');
    b.append(legend([['Too low before', 'var(--teal)'], ['Too high before', 'var(--hot)'], ['Count of the warehouse', 'var(--blue)']])); const go = () => { draw(); say.innerHTML = `<b>${k ? `${k}. ` : ''}${S[k][0]}.</b> Total now: ${fmt(tot[k])}. ${tot[k] === O.pieces ? 'It agrees with the warehouse.' : `Still ${fmt(Math.abs(O.pieces - tot[k]))} ${tot[k] < O.pieces ? 'too low' : 'too high'}.`}`; }, p = player(S.length - 1, v => { k = v; go(); }, 1500); b.append(p, say); p.set(0); },
    planes(b) { figure(b, 'Share of late flights', 'Alaska Airlines and America West, five airports.'); let k = 'air'; const o = el('<div style="margin-top:16px"></div>'), say = el('<p class="say"></p>'), go = () => { const row = (n, i, v, c) => [n, v * 100, i ? 'hot' : '', n + i + c]; flow(o, k === 'tot' ? hbars([row('Alaska', 0, rate[0], 't'), row('America West', 1, rate[1], 't')], 32, 1, '%') : air[0].map((f, i) => `<h4>${f.airport}</h4>` + hbars([row('Alaska', 0, late(f), i), row('America West', 1, late(air[1][i]), i)], 32, 1, '%')).join('')); say.innerHTML = k === 'tot' ? '<b>In total Alaska is late more often.</b>' : '<b>At each of the five airports Alaska is late less often.</b>'; }; b.append(seg('View', [['tot', 'All flights'], ['air', 'By airport']], k, v => { k = v; go(); }), o, say); go(); } } }; }
