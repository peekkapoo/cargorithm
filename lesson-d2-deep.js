/* D2, deep dives: a file from three offices, what a join does to rows, which average is right.
   Data: store-d2.js. All programs use pandas in the page. */
{ const R = String.raw, L = Lessons.d2, O = Orders, sum = a => a.reduce((x, y) => x + y, 0), pc = (x, d = 1) => fmt(x * 100, d) + '%', N = O.n;
/* ---------- numbers of deep dive 3: real flights ---------- */
const air = ['Alaska', 'America West'].map(a => O.flights.filter(f => f.airline === a)), all = a => sum(a.map(f => f.on_time + f.delayed)), late = f => f.delayed / (f.on_time + f.delayed), rate = air.map(a => sum(a.map(f => f.delayed)) / all(a)), share = air.map(a => a.map(f => (f.on_time + f.delayed) / all(a)));
const rateEff = sum(air[0].map((f, i) => (share[0][i] + share[1][i]) / 2 * (late(f) - late(air[1][i])))), mixEff = sum(air[0].map((f, i) => (late(f) + late(air[1][i])) / 2 * (share[0][i] - share[1][i]))), swap = sum(air[0].map((f, i) => share[1][i] * late(f)));
const net = Object.fromEntries(['North', 'Central', 'South'].map(g => [g, sum(O.clean.filter(x => O.region[x.customer] === g).map(x => x.amount)) - sum(O.credits.filter(x => O.region[x.customer] === g).map(x => x.credit))]));
const cnt = (a, k) => a.filter(x => x.customer === k).length, fan = sum(O.shops.map(s => cnt(O.clean, s.customer) * cnt(O.credits, s.customer))), credit = sum(O.credits.map(x => x.credit)), fanCredit = sum(O.credits.map(x => x.credit * cnt(O.clean, x.customer)));

L.days.push(
  ['A file from three offices', ['control', 'look', 'pieces'], 50, 'You will take stock of 612 rows with many faults, and repair them with pandas in the right order.', 'deep'],
  ['Faults that look healthy', ['hidden', 'dates', 'bridge'], 45, 'You will find the last fault with a second witness, and prove the result against a number from outside.', 'deep'],
  ['What a join does to rows', ['count', 'blank', 'fan', 'before', 'drill4'], 65, 'You will derive how many rows a join gives, before you run it, and repair a report that is wrong by a factor of 16.', 'deep'],
  ['Which average is right?', ['planes', 'weights', 'split', 'choose', 'drill5'], 65, 'You will meet a real data set in which the better airline looks worse, and take the difference apart.', 'deep']);

L.sections.push(
  /* ================= Deep dive 1 ================= */
  { id: 'control', lens: 'sc', title: 'Two numbers that you did not calculate', html: R`
<p>A distributor sells to 40 small shops. Three offices type the orders, and somebody puts the three lists into one file, <code>orders.csv</code>. Your question is simple: how many pieces did we ship in April?</p>
<p>Before you open the file, ask two people for a number:</p>
<ul><li><b>Finance</b> has sent invoices for <b>${fmt(O.money)}</b> thousand VND.</li><li><b>The warehouse</b> has counted <b>${fmt(O.pieces)}</b> pieces at the gate, returns already subtracted.</li></ul>
<p>These are [[control totals::A total from an independent source. Your result must agree with it, or you must explain the difference]]. They come from other systems, so they do not share the mistakes of your file. Accountants have worked in this way for centuries. Many data projects forget it, and then the first person who notices the mistake is the customer.</p>
<div class="key"><p>A cleaned file is finished when it agrees with a number from outside, and not when it looks tidy.</p></div>
<p>The file has the columns order, date, customer, sku, quantity, unit and amount. The rule behind them is: amount = pieces × price. <code>items.csv</code> has the price and the number of pieces in a case.</p>` },
  { id: 'look', lens: 'data', title: 'Take stock of the faults', html: R`
<p>The first program does not repair anything. It counts. A useful tool for this is <code>pd.to_numeric(column, errors="coerce")</code>: it turns text into numbers, and everything that it cannot read becomes <code>NaN</code>, "not a number".</p>
<div data-run="7"></div>
<p>Now look at the most natural mistake. Somebody reads the column with <code>errors="coerce"</code> and adds it up. The program runs without a warning and prints ${fmt(O.steps[0][1])}. The warehouse says ${fmt(O.pieces)}. Without the control total you would have sent the first number to your manager.</p>
<div data-ask="3"></div>` },
  { id: 'pieces', lens: 'tech', title: 'From text to pieces', html: R`
<p>The repair has four steps, and the order matters:</p>
<ol><li><b>Remove the copies.</b> A row is a copy if <b>every</b> cell is the same. The same shop may order the same product twice in a day, but then the order number differs.</li><li><b>Read "24 pcs".</b> Take the unit out of the text.</li><li><b>Fill the empty cells.</b> The amount and the price are there, so pieces = amount ÷ price. This is a calculation, not a guess.</li><li><b>Convert cases.</b> Where the unit is "case", multiply by the pieces in a case.</li></ol>
<div data-run="8"></div>
<p>The result is ${fmt(O.pieces - O.steps[5][1])}. The warehouse counted ${fmt(O.pieces)}. You are ${fmt(O.steps[5][1])} pieces short, about 1%. Is this good enough? Many people stop here. Go on, because a difference that you cannot explain could hide two large mistakes that cancel each other.</p>` },
  { id: 'hidden', lens: 'data', title: 'Faults that look perfectly healthy', html: R`
<p>Every cell is now a number in the right format. The remaining fault can only be found with a rule that connects cells: amount = pieces × price. Find the rows that break it.</p>
<div data-run="10"></div>
<p>${N.silent} rows say "pcs", but the amount fits only if the quantity means cases. Somebody forgot to change the unit. No check of a single column could find them: 4 pieces of water is a normal order, and so is an amount of 336. Only together they are impossible.</p>
<div data-ask="5"></div>` },
  { id: 'dates', lens: 'data', title: 'Is 05/04 in April or in May?', html: R`
<p>The office in the South writes dates as day/month/year, like everyone in Vietnam. The others write 2027-04-05. Watch what pandas does with the southern dates when you do not say anything.</p>
<div data-run="9"></div>
<p>By default pandas reads 05/04/2027 in the American way: May 4. There is no error message, because May 4 is a perfectly good date. The dates from the 13th on cannot be a month, so there pandas complains, or worse, older versions switch the order for those rows only.</p>
<p>The rule is the same as for numbers. <b>Never let a program guess a format. Tell it.</b> And check the result with something that you know: all orders are from April.</p>
<div data-ask="4"></div>` },
  { id: 'bridge', lens: 'sc', title: 'The bridge from wrong to right', html: R`
<p>Now the two numbers agree: ${fmt(O.pieces)}. When you present this, do not say "I cleaned the data". Show the way from the first number to the last one. Finance people call it a bridge.</p>
<div data-fig="bridge"></div>
<p>The first number was too low by ${pc((O.pieces - O.steps[0][1]) / O.pieces)}. But look at the directions. The copies pushed the total up, and everything else pushed it down. In another month the two could cancel, and the first number would look right by accident. The parts would still be wrong: one shop too high, another one too low. So check the totals of the parts too, for example per region and per product.</p>
<div data-essay="0"></div>` },

  /* ================= Deep dive 2 ================= */
  { id: 'count', lens: 'math', title: 'Predict the rows before you join', html: R`
<p>Day 3 gave you a habit: count the rows before and after. An engineer goes one step further and <b>predicts</b> the count. Then every difference is a message.</p>
<p>Take one value of the key, say the shop 00103. Suppose the left table has $n$ rows with it, and the right table has $m$. The join pairs every left row with every right row of the same shop. This gives $n \times m$ rows. Different shops never meet, so you simply add:</p>
$$\text{rows of the inner join} = \sum_{k} n_k\, m_k$$
<p>For a left join, a left row without a partner stays as one row. So $m_k$ is replaced by 1 where it is 0:</p>
$$\text{rows of the left join} = \sum_{k} n_k \max(1, m_k)$$
<p><b>Two special cases you know already.</b> If the right table is a list of products with every key once, then $m_k = 1$ and the count is $\sum n_k$, all left rows. That is the guard <code>many_to_one</code>. If one product is there twice, $m_k = 2$, and its rows double.</p>
<div data-ask="6"></div>
<p>Now write the prediction as a program. <code>value_counts()</code> gives $n_k$ for all keys at once, and pandas multiplies two such lists key by key.</p>
<div data-run="11"></div>` },
  { id: 'blank', lens: 'data', title: 'When nothing meets nothing', html: R`
<p>In our data ${N.none} orders have no customer code. In the list of customers two new shops are waiting for their code, so these cells are empty too. What will a join do with empty keys?</p>
<p>In a database, an empty key matches nothing, not even another empty key. That is reasonable: "unknown" is not equal to "unknown". pandas behaves differently. Empty keys <b>do</b> match each other. The manual says so itself and warns that this can surprise you. {{pdm}}</p>
<div data-ask="7"></div>
<p>So the five orders without a customer are all given to <b>both</b> new shops. The row count rises by five, and five amounts are counted twice. The guard from day 3 would have found this: <code>validate="many_to_one"</code> stops, because the empty key is there twice.</p>
<p>The clean way is to decide first what an empty key means. Take these rows out, give them a name such as "unknown", and report how much money they carry: ${fmt(sum(O.clean.filter(x => !x.customer).map(x => x.amount)))} thousand VND.</p>` },
  { id: 'fan', lens: 'sc', title: `A report that is wrong by a factor of ${fmt(fanCredit / credit)}`, html: R`
<p>Some shops received credit notes for damaged goods. They are in <code>credits.csv</code>, with one, two or three rows for a shop. The manager wants the sales of each shop minus its credits. A colleague joins the orders with the credits by customer and adds up both columns. It looks reasonable. Predict before you read on.</p>
<p>Take a shop with 15 orders and 2 credit notes. The join gives $15 \times 2 = 30$ rows. Each order appears twice, and each credit note fifteen times. <b>Both</b> totals are wrong, each by its own factor:</p>
<div class="scroll"><table><thead><tr><th>Thousand VND</th><th>True total</th><th>After the join</th></tr></thead><tbody><tr><td>Credits</td><td>${fmt(credit)}</td><td>${fmt(fanCredit)}</td></tr><tr><td>Rows</td><td>600 orders, ${O.credits.length} credits</td><td>${fmt(fan)} matching rows</td></tr></tbody></table></div>
<p>This happens whenever you join two tables that both have many rows for each key. Orders and credits, sales and visits, shipments and complaints. The two lists have nothing to do with each other row by row. The first credit note does not belong to the first order.</p>
<div data-ask="8"></div>` },
  { id: 'before', lens: 'tech', title: 'Group first, then join', html: R`
<p>The repair follows from the formula. The sums stay right if every key appears at most once on the right side, $m_k \leq 1$. So bring each table to one row per shop <b>before</b> you join.</p>
<p><b>Why does that work?</b> After grouping, the left table has one row for shop $k$ with its sum $S_k$, and the right table has at most one row with its credit $C_k$. The join pairs one with one. Nothing is copied, so the total is still $\sum_k S_k$. And adding in groups gives the same as adding everything at once, because the order of a sum does not matter. You proved that in T1.</p>
<div data-run="12"></div>
<p>Two details decide whether this works in practice. The customer code is text: read as a number, "00103" becomes 103, and in another file it may stay "00103". Then nothing matches. And a shop without credits has an empty cell after the left join. Here empty really means zero, so <code>fillna(0)</code> is right. In the order file an empty quantity did <b>not</b> mean zero. The computer cannot know the difference. You must.</p>
<div data-essay="1"></div>` },
  { id: 'drill4', lens: 'math', title: 'Practice: rows and copies', html: R`<div data-drills="8-10"></div>` },

  /* ================= Deep dive 3 ================= */
  { id: 'planes', lens: 'data', title: 'Two airlines, real flights', html: R`
<p>These are real numbers from the United States, reported by two airlines for five airports. They became famous through an article by Arnold Barnett in 1994. {{fly}} The question is one that a logistics manager asks every week: who is more punctual?</p>
<div data-run="13"></div>
<p>Alaska Airlines was late more often: ${pc(rate[0])} against ${pc(rate[1])}. So a customer should choose America West?</p>
<p>Now look at each airport separately.</p>
<div data-fig="planes"></div>
<p>At <b>every</b> airport Alaska was more punctual. And in total it was less punctual. There is no mistake in the numbers and no trick in the calculation. This is called [[Simpson's paradox::A comparison that holds in every group is reversed when the groups are combined]].</p>
<div data-ask="9"></div>` },
  { id: 'weights', lens: 'math', title: 'A total rate is a weighted average', html: R`
<p>Let $f_i$ be the flights to airport $i$ and $r_i$ the share that is late. The number of late flights is $\sum f_i r_i$. Divide by all flights $F$:</p>
$$\text{total rate} = \frac{\sum f_i r_i}{F} = \sum_i \frac{f_i}{F}\, r_i = \sum_i w_i\, r_i$$
<p>Each airport counts with its <b>weight</b> $w_i$, its share of the flights. The weights add up to 1. So a total rate contains two things: how good you are at each place, and <b>where you fly</b>.</p>
<p>In the year of these data, planes to Seattle and San Francisco were often late, whoever flew them. ${pc(share[0][4], 0)} of Alaska's flights went to Seattle. ${pc(share[1][1], 0)} of the flights of America West went to Phoenix, where planes were rarely late.</p>
<p>What if both airlines had flown the same routes? Give Alaska the weights of America West and keep its own rates. Its total would be ${pc(swap)} instead of ${pc(rate[0])}, better than the ${pc(rate[1])} of America West. This is called [[standardization::Comparing two rates with the same weights for both, to remove the effect of the mix]].</p>
<div data-ask="10"></div>` },
  { id: 'split', lens: 'math', title: 'Take the difference apart', html: R`
<p>We want more than "it is a paradox". How much of the gap comes from the routes, and how much from punctuality? Start with one airport. Let airline A have the weight $a$ and the rate $x$, and B the weight $b$ and the rate $y$. The difference of the two products can be written like this:</p>
$$a x - b y = \underbrace{\frac{a + b}{2}\,(x - y)}_{\text{rate}} + \underbrace{\frac{x + y}{2}\,(a - b)}_{\text{mix}}$$
<p><b>Check it</b> with the rules from T1. Open the brackets on the right, and multiply everything by 2:</p>
$$(ax - ay + bx - by) + (ax - bx + ay - by) = 2ax - 2by$$
<p>The terms $ay$ and $bx$ cancel. So the equation is always true, for any numbers. Add it over all airports, and the whole gap is split into two parts without any rest.</p>
<div data-run="14"></div>
<p>The gap of ${fmt((rate[0] - rate[1]) * 100, 1)} points is made of ${fmt(rateEff * 100, 1)} from punctuality and +${fmt(mixEff * 100, 1)} from the routes. Alaska was better by about ${fmt(-rateEff * 100, 0)} points, and its difficult airports cost it almost ${fmt(mixEff * 100, 0)}.</p>
<p>You will use this split for the rest of your career: fill rate per region, cost per kilometer per type of truck, margin per product group. Each time a total changes, ask whether the parts changed or only the mix.</p>` },
  { id: 'choose', lens: 'sc', title: 'So which number is the right one?', html: R`
<p>It is tempting to say "always look at the groups". That is not right either. Think about what the group does.</p>
<ul><li><b>The group is a condition that you did not choose.</b> Fog in Seattle makes every airline late. To compare the airlines, remove the effect of the airport. The groups are right.</li><li><b>The group is a result of what you want to judge.</b> A warehouse introduces fast packing. The share of damaged boxes falls among "express" orders and also among "normal" orders, but fast packing turned many normal orders into express orders, where damage is higher. Here the total tells you what really happened to the customers.</li></ul>
<p>No formula can decide this, because both tables contain the same numbers. You need to know how the data came about. It is the first time in this course that mathematics alone cannot answer. Lesson K8 returns to it under the name of causal inference.</p>
<div data-ask="11"></div>
<div data-essay="2"></div>` },
  { id: 'drill5', lens: 'math', title: 'Practice: weights and mixes', html: R`<div data-drills="10-12"></div>` });

L.asks.push(
  { q: 'Why is the option <code>errors="coerce"</code> dangerous?', opts: [['It hides cells such as "24 pcs" as missing, and a sum ignores missing cells', 'The program keeps running and the total is too low. Always count how many cells were lost.'], ['It changes "24 pcs" to 24 without telling you', 'It does not. It gives NaN.'], ['It stops the program with an error', 'That is what happens <b>without</b> the option. An error would be better here.']] },
  { q: 'An order from the South has the date 05/04/2027. pandas reads it as May 4. Which check would find this mistake for certain?', opts: [['All dates must be in April, because the file is for April', 'A fact from outside the file. May 4 fails at once.'], ['The column must have a date type', 'It has one. May 4 is a date.'], ['There must be no empty dates', 'There are none. The date is filled with a wrong value.'], ['The dates must be sorted', 'A file from three offices does not need to be sorted.']] },
  { q: 'Water costs 7 and has 12 pieces in a case. A row says: quantity 4, unit pcs, amount 336. How many pieces were really shipped?', num: 48, tol: .1, hint: 'What does the amount say?', why: '$336 / 7 = 48$ pieces, which is exactly 4 cases of 12. The unit was wrong.' },
  { q: 'Left table: shop A 3 rows, B 2 rows, C 1 row. Right table: A 2 rows, B 1 row, D 5 rows. How many rows does the <b>left</b> join have?', num: 9, tol: .1, hint: '$\\sum n_k \\max(1, m_k)$ over the shops of the left table.', why: 'A: $3 \\times 2 = 6$. B: $2 \\times 1 = 2$. C has no partner and stays as 1. D is not in the left table. $6 + 2 + 1 = 9$.' },
  { q: `The orders have 600 rows, ${N.none} of them without a customer. The customer list has two rows without a code, and every other code once. How many rows does the left join give in pandas?`, num: 600 + N.none, tol: .1, hint: 'For the empty key: $n = 5$ and $m = 2$.', why: `All other rows stay single: 595. The empty key gives $5 \\times 2 = 10$. Together ${600 + N.none}. In a database it would be 600.` },
  { q: 'A shop has 12 orders with a total of 9,000 and 3 credit notes with a total of 400. What does the joined table show as the total of the <b>credits</b>?', num: 4800, tol: .5, hint: 'How often does each credit note appear?', why: 'Each credit note appears once for each of the 12 orders: $400 \\times 12 = 4800$. And each order appears 3 times, so sales would be 27,000.' },
  { q: 'How can Alaska be better at every airport and worse in total?', opts: [['It flies mostly to airports where all planes are often late', 'Its total is dominated by Seattle. The mix is different, not the skill.'], ['The numbers of one airline must be wrong', 'All numbers are right. You can check each division.'], ['The total ignores the small airports', 'It counts every flight once.'], ['Alaska has fewer flights, so its rate is less exact', 'It has more than 3,700 flights. Chance is not the reason.']] },
  { q: 'Two warehouses. In A, 80% of the orders are small with 1% errors, and 20% are large with 6% errors. What is the total error rate in percent?', num: 2, tol: .02, hint: '$w_1 r_1 + w_2 r_2$', why: '$0.8 \\times 1 + 0.2 \\times 6 = 0.8 + 1.2 = 2\\%$. The simple average of 1 and 6 would be 3.5%.' },
  { q: 'The fill rate of a company fell from 95% to 93%. In every one of its four regions it rose. What happened?', opts: [['More orders now come from a region with a low fill rate', 'Only the mix can lower the total when every part improves.'], ['The regions must have calculated their numbers wrongly', 'Possible in life, but not needed. The numbers can all be right.'], ['The company became worse at serving its customers', 'In every region it became better.'], ['This is impossible', 'You have just seen a real example with airlines.']] });

L.essays = [
  { q: 'Write to the manager of the three offices, 80 to 150 words. What was wrong, how much did it matter, and what <b>one</b> change in the way of working would prevent the most damage? Name nobody.', min: 55, answer: R`<p>We checked the 612 order lines of April against the count of the warehouse. A simple sum gives ${fmt(O.steps[0][1])} pieces, and the true number is ${fmt(O.pieces)}. After the repair both agree exactly.</p><p>There were six kinds of faults. Twelve lines were in the file twice. The largest effect came from units: in ${N.cases + N.silent} lines the quantity meant cases and not pieces, and in ${N.silent} of these the file did not even say so.</p><p>I suggest one change: a form with a separate field for the unit, a list to choose from, and an immediate check that quantity times price gives the amount. It takes the clerk no extra time and would have stopped the unit mistakes, the texts and the empty cells. The copies come from the way we combine the lists. I will solve that on our side.</p>`, points: ['The difference in pieces, and the source of the right number', 'The kinds of faults, with the most important one first', 'One change, not a list of ten', 'A reason why this change and not another one', 'No blame'] },
  { q: 'A dashboard shows sales that are 8% higher than the number from finance. You have one hour. Describe your plan step by step, 80 to 150 words. What do you check first, and why?', min: 55, answer: R`<p>First I would compare the number of order rows in the dashboard with the number in the source. Too much money usually means too many rows, and this check takes a minute.</p><p>If there are more rows, a join has copied some. I would go through the joins one by one, count the rows before and after, and look for keys that appear twice in a table that should have them once. Empty keys and products that were entered twice are the usual suspects. <code>validate="many_to_one"</code> finds the place.</p><p>If the number of rows is right, I would compare the totals per month, region and product. A gap of 8% in every group points to a definition, for example prices with tax. A gap in one group only points to a data fault there.</p><p>I would not change the dashboard before I can explain the 8% completely.</p>`, points: ['Row counts come first, because they are cheap and informative', 'Joins with repeated or empty keys', 'A second path if the rows are right: definitions, such as tax', 'Comparing by group to locate the gap', 'The gap must be explained before anything is changed'] },
  { q: 'Two transport companies deliver for you. Company P is late in 9% of all deliveries, company Q in 6%. P delivers mostly to the mountains, Q mostly in the city. Your manager wants to end the contract with P. Write 80 to 150 words: what do you need to know, and how would you decide?', min: 55, answer: R`<p>Please wait. The two numbers cannot be compared yet, because P drives mostly to places where every truck is late more often. I need the late deliveries of both companies separately for the city and the mountains.</p><p>Then I would calculate what each company would reach with the <b>same</b> mix, for example our own mix of deliveries. If P is also better in the city, it may be the better company although its total is worse. If P is worse in both, the manager is right.</p><p>One problem remains. If Q hardly ever drives to the mountains, its rate there rests on a few trips and tells us little. In that case I would give Q some mountain routes for two months and compare again. Ending the contract now could leave us with a company that has never done the difficult part of the work.</p>`, points: ['The mix is named as a possible reason', 'Rates per region for both companies', 'A comparison with the same weights', 'Few data for Q in the mountains', 'A next step that is cheap and can be reversed'] }];

const ORD = R`import pandas as pd

orders = pd.read_csv("orders.csv", dtype={"customer": str})
items = pd.read_csv("items.csv")
`, CLEAN = R`
orders = orders.drop_duplicates()
orders["pieces"] = pd.to_numeric(orders["quantity"].str.replace(" pcs", ""), errors="coerce")
orders = orders.merge(items, on="sku", validate="many_to_one")
gap = orders["pieces"].isna()
orders.loc[gap, "pieces"] = orders["amount"] / orders["price"]
case = orders["unit"] == "case"
orders.loc[case, "pieces"] = orders["pieces"] * orders["per_case"]
`, CLN = R`import pandas as pd

orders = pd.read_csv("orders_clean.csv", dtype={"customer": str})
customers = pd.read_csv("customers.csv", dtype={"customer": str})
credits = pd.read_csv("credits.csv", dtype={"customer": str})
`;
L.runs.push(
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
print(round(rate_effect, 4), round(mix_effect, 4), round(gap, 4))`, done: '<code>transform("sum")</code> calculates the sum of each group and writes it next to every row of the group. It is the standard way to turn numbers into shares.' });

const names = ['A', 'B', 'C', 'D'];
L.drills.push(
  { s: 'Predict the rows of a join', make: r => { const n = [r.int(1, 9), r.int(1, 9), r.int(1, 9)], m = [r.int(0, 4), r.int(0, 4), r.int(1, 4)], d = r.int(1, 6), left = r.int(0, 1), f = i => left ? n[i] * Math.max(1, m[i]) : n[i] * m[i], v = f(0) + f(1) + f(2); return { q: `Rows per key in the left table: A ${n[0]}, B ${n[1]}, C ${n[2]}. In the right table: A ${m[0]}, B ${m[1]}, C ${m[2]}, D ${d}. How many rows does the <b>${left ? 'left' : 'inner'}</b> join have?`, num: v, hint: left ? 'For each key of the left table: $n \\times m$, but at least $n$.' : 'For each key: $n \\times m$. A key that is missing on one side gives 0.', steps: [n.map((x, i) => `${names[i]}: ${x} × ${m[i]}${left && !m[i] ? ', no partner, so ' + x : ' = ' + x * m[i]}`).join('. ') + '.', `D is only on the right side, so it adds nothing.`, `$${f(0)} + ${f(1)} + ${f(2)} = ${v}$`] }; } },
  { s: 'Two lists joined by mistake', make: r => { const o = [r.int(2, 9), r.int(2, 9)], c = [r.int(1, 4), r.int(1, 4)], s = [r.int(5, 40) * 100, r.int(5, 40) * 100], v = s[0] * c[0] + s[1] * c[1] - s[0] - s[1]; return { q: `Shop A has ${o[0]} orders with a total of ${fmt(s[0])} and ${c[0]} credit ${c[0] > 1 ? 'notes' : 'note'}. Shop B has ${o[1]} orders with a total of ${fmt(s[1])} and ${c[1]} credit ${c[1] > 1 ? 'notes' : 'note'}. Somebody joins orders and credits by shop and adds the order amounts. By how much is the result too high?`, num: v, hint: 'How often does each order appear after the join?', steps: [`Each order of A appears ${c[0]} ${c[0] > 1 ? 'times' : 'time'}, each order of B ${c[1]} ${c[1] > 1 ? 'times' : 'time'}.`, `After the join: $${s[0]} \\times ${c[0]} + ${s[1]} \\times ${c[1]} = ${s[0] * c[0] + s[1] * c[1]}$`, `Right: $${s[0]} + ${s[1]} = ${s[0] + s[1]}$. Too high by ${v}.`] }; } },
  { s: 'The same mix for both', make: r => { const w = r.int(2, 8) * 10, u = 100 - r.int(2, 8) * 10, a = r.int(1, 8), b = a + r.int(3, 14), v = (u * a + (100 - u) * b) / 100, own = (w * a + (100 - w) * b) / 100; return { q: `Carrier P is late in ${a}% of its city trips and in ${b}% of its mountain trips. ${w}% of its trips are in the city. Carrier Q has ${u}% city trips. Which total rate would P have with the mix of Q, in percent? One decimal.`, num: v, tol: .06, hint: 'Keep the rates of P. Use the weights of Q.', steps: [`With its own mix: $0.${w} \\times ${a} + 0.${100 - w} \\times ${b} = ${fmt(own, 1)}\\%$. This is not asked.`, `Weights of Q: city ${u}%, mountains ${100 - u}%`, `$${u / 100} \\times ${a} + ${(100 - u) / 100} \\times ${b} = ${fmt(v, 1)}\\%$`] }; } },
  { s: 'Rate or mix?', make: r => { const a = r.int(2, 8) * 10, b = r.int(2, 8) * 10, x1 = r.int(1, 10), y1 = r.int(1, 10), x2 = r.int(8, 25), y2 = r.int(8, 25), v = ((x1 + y1) / 2 * (a - b) + (x2 + y2) / 2 * (b - a)) / 100, tot = (a * x1 + (100 - a) * x2 - b * y1 - (100 - b) * y2) / 100; return { q: `Last month ${b}% of the orders were small, with ${y1}% errors. The others were large, with ${y2}% errors. This month ${a}% were small, with ${x1}% errors, and the large ones had ${x2}% errors. How many points of the change in the total error rate come from the <b>mix</b>? Two decimals. It can be negative.`, num: v, tol: .011, hint: 'For each group: average rate × change of the share. Then add both groups.', steps: [`Small: $\\frac{${x1} + ${y1}}{2} \\times ${fmt((a - b) / 100, 1).replace('−', '-')} = ${fmt((x1 + y1) / 2 * (a - b) / 100, 2).replace('−', '-')}$`, `Large: $\\frac{${x2} + ${y2}}{2} \\times ${fmt((b - a) / 100, 1).replace('−', '-')} = ${fmt((x2 + y2) / 2 * (b - a) / 100, 2).replace('−', '-')}$`, `Mix: $${fmt(v, 2).replace('−', '-')}$ points. The total changed by ${fmt(tot, 2)}, the rest is the rates.`] }; } });

/* ---------- figures ---------- */
Object.assign(L.figs, {
  bridge(b) { figure(b, 'From the first number to the right one', 'Pieces shipped in April. Step through the repairs.'); const S = O.steps, tot = S.map((_, i) => sum(S.slice(0, i + 1).map(x => x[1]))), lo = 29500, hi = 32600, say = el('<p class="say"></p>'); let k = 0; const draw = plot(b, 290, w => { const n = S.length + 1, c = w / n, Y = v => 236 - (v - lo) / (hi - lo) * 214, bw = Math.min(70, c - 10); const col = i => i ? S[i][1] < 0 ? 'var(--hot)' : 'var(--teal)' : 'var(--navy)'; return `<path d="M0 ${Y(O.pieces)}H${w}" stroke="var(--blue)" stroke-width="2.5" stroke-dasharray="7 6"/>` + S.map((s, i) => { if (i > k) return ''; const a = i ? tot[i - 1] : lo, z = tot[i], x = i * c + (c - bw) / 2; return `<rect data-k="b${i}" x="${x}" y="${Y(Math.max(a, z))}" width="${bw}" height="${Math.max(3, Math.abs(Y(a) - Y(z)))}" rx="5" fill="${col(i)}"/><text class="b" x="${x + bw / 2}" y="${Y(Math.max(a, z)) - 7}" text-anchor="middle">${i ? (s[1] > 0 ? '+' : '−') + fmt(Math.abs(s[1])) : fmt(s[1])}</text>`; }).join('') + (k === S.length - 1 ? `<rect data-k="end" x="${(n - 1) * c + (c - bw) / 2}" y="${Y(O.pieces)}" width="${bw}" height="${236 - Y(O.pieces)}" rx="5" fill="var(--navy)"/>` : '') + Array.from({ length: n }, (_, i) => `<text x="${i * c + c / 2}" y="258" text-anchor="middle">${i === n - 1 ? 'end' : i || 'start'}</text>`).join('') + `<text x="0" y="284">The scale begins at ${fmt(lo)}.</text>`; }, 'Waterfall of six repairs');
    b.append(legend([['Too low before', 'var(--teal)'], ['Too high before', 'var(--hot)'], ['Count of the warehouse', 'var(--blue)']])); const go = () => { draw(); say.innerHTML = `<b>${k ? `${k}. ` : ''}${S[k][0]}.</b> Total now: ${fmt(tot[k])}. ${tot[k] === O.pieces ? 'It agrees with the warehouse.' : `Still ${fmt(Math.abs(O.pieces - tot[k]))} ${tot[k] < O.pieces ? 'too low' : 'too high'}.`}`; }, p = player(S.length - 1, v => { k = v; go(); }, 1500); b.append(p, say); p.set(0); },
  planes(b) { figure(b, 'Share of late flights', 'Alaska Airlines and America West, five airports.'); let k = 'air'; const o = el('<div style="margin-top:16px"></div>'), say = el('<p class="say"></p>'), go = () => { const row = (n, i, v, c) => [n, v * 100, i ? 'hot' : '', n + i + c]; flow(o, k === 'tot' ? hbars([row('Alaska', 0, rate[0], 't'), row('America West', 1, rate[1], 't')], 32, 1, '%') : air[0].map((f, i) => `<h4>${f.airport}</h4>` + hbars([row('Alaska', 0, late(f), i), row('America West', 1, late(air[1][i]), i)], 32, 1, '%')).join('')); say.innerHTML = k === 'tot' ? '<b>In total Alaska is late more often.</b>' : '<b>At each of the five airports Alaska is late less often.</b>'; }; b.append(seg('View', [['tot', 'All flights'], ['air', 'By airport']], k, v => { k = v; go(); }), o, say); go(); } }); }
