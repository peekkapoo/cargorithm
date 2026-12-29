/* D4: cleaning and charting. Data: one real week with all its faults (data/d4-raw-week.js). */
{ const R = String.raw,
  plain = (x, d = 0) => fmt(x, d).replace(/,/g, '').replace('−', '-'),
  pc = (x, d = 0) => fmt(x * 100, d) + '%',
  { sum, mean, sd } = Stat, med = a => Stat.q(a, .5), mad = a => { const m = med(a); return 1.4826 * med(a.map(x => Math.abs(x - m))); },
  ALL = Week.rows, val = r => r.quantity * r.price, tot = a => sum(a.map(val)),
  kind = r => r.invoice[0] === 'C' ? 'cancel' : !/^\d{5}/.test(r.code) ? 'extra' : r.price === 0 ? 'stock' : 'sale',
  BY_ = { cancel: [], extra: [], stock: [], sale: [] }, _ = ALL.forEach(r => BY_[kind(r)].push(r)),
  POS = tot(ALL.filter(r => r.quantity > 0)), NET = tot(ALL), SALE = tot(BY_.sale), JAR = BY_.sale.find(r => r.quantity > 7e4), jar = val(JAR),
  CG = BY_.cancel.filter(r => /^\d{5}/.test(r.code)), cGoods = -tot(CG), REAL = SALE - cGoods,
  DUP = (() => { const s = new Set(), o = []; BY_.sale.forEach(r => { const k = JSON.stringify(r); s.has(k) ? o.push(r) : s.add(k); }); return o; })(),
  LINES = BY_.sale.filter(r => r !== JAR), NOID = ALL.filter(r => !r.customer).length,
  ORD = (() => { const m = new Map(); LINES.forEach(r => { const o = m.get(r.invoice) || { id: r.customer, v: 0, n: 0, day: r.day, h: +r.time.slice(0, 2), land: r.country }; o.v += val(r); o.n++; m.set(r.invoice, o); }); return [...m.values()]; })(),
  OV = ORD.map(o => o.v), K1 = ORD.filter(o => o.id), K0 = ORD.filter(o => !o.id), mv = a => mean(a.map(o => o.v)),
  DOT = new Set(ALL.filter(r => r.code === 'DOT').map(r => r.invoice)), noL = LINES.filter(r => !r.customer), dotL = noL.filter(r => DOT.has(r.invoice)).length,
  Q0 = BY_.sale.map(r => r.quantity), Q1 = LINES.map(r => r.quantity), lim = a => mean(a) + 3 * sd(a),
  LG = OV.map(v => Math.log10(v)), lgM = med(LG), lgS = mad(LG), HI = 10 ** (lgM + 3 * lgS), LO = 10 ** (lgM - 3 * lgS),
  LAND = (() => { const m = {}; LINES.forEach(r => { m[r.country] = (m[r.country] || 0) + val(r); }); return Object.entries(m).sort((a, b) => b[1] - a[1]); })(),
  maxz = n => (n - 1) / Math.sqrt(n),
  /* 240 made-up deliveries: near (fast) and far (slow) */
  DEL = (() => { const r = Model.rng(4); return Array.from({ length: 240 }, (_, i) => { const far = i % 2, d = Math.max(.5, (far ? 6 : 2.5) + (far ? 1.6 : .8) * Model.normal(r)); return { far, d, u: r() }; }); })(),
  LOST = { mcar: () => .3, mar: x => x.far ? .5 : .1, mnar: x => x.d > 6 ? .75 : .1 }, seen = k => DEL.filter(x => x.u >= LOST[k](x)),
  tab = (h, rows, c = '') => `<div class="scroll"><table${c && ` class="${c}"`}><thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,
  LOAD = `import numpy as np\nimport pandas as pd\n\nw = pd.read_csv("week.csv", dtype={"customer": str}, parse_dates=["time"])\nw["value"] = w["quantity"] * w["price"]\n`,
  KINDS = R`
def kind(r):
    if r["invoice"].startswith("C"):
        return "cancel"
    if not r["code"][:5].isdigit():
        return "extra"
    if r["price"] == 0:
        return "stock"
    return "sale"

w["kind"] = w.apply(kind, axis=1)
`,
  ORDERS = R`
goods = w[(w["kind"] == "sale") & (w["quantity"] < 70000)]
orders = goods.groupby("invoice").agg(value=("value", "sum"), customer=("customer", "first"))
`;
Lessons.d4 = { code: 'D4', title: 'Cleaning and charting', cpim: null, lead: 'Real files have holes, corrections, freight, tests and one order over 74,215 jars. In this lesson you turn one real week of a shop into a number that you can defend, and into a picture that tells the truth.', strands: [],
  days: [['One week, many answers', ['week', 'rows', 'jars', 'twice', 'drill1'], 60, 'You will answer a simple question about a real file, find four different answers, and choose one with reasons.'],
    ['Why is it missing?', ['holes', 'three', 'bias', 'detective', 'drill2'], 60, 'You will calculate how wrong an average becomes when rows are missing, and find out why half of the customers have no number.'],
    ['Fill it, mark it, or leave it?', ['options', 'shrink', 'weight', 'worst', 'drill3'], 55, 'You will see what each repair does to the average and to the spread, and give an honest range when nothing can be repaired.'],
    ['Strange or wrong?', ['threekinds', 'hide', 'madrule', 'logs', 'dowhat', 'drill4'], 65, 'You will prove that the usual rule can never find an outlier among ten values, and use a better one.'],
    ['Which chart answers the question?', ['samenum', 'eye', 'choose', 'first', 'drill5'], 55, 'You will measure how well your own eye reads bars, pies and circles, and draw your first chart with Python.'],
    ['An honest chart', ['cut', 'scale', 'quiet', 'repair', 'drill6'], 55, 'You will see how an axis changes a story, and repair a bad chart.'],
    ['Clean it so that others can repeat it', ['log', 'tests', 'matter', 'watch', 'report', 'drill7'], 60, 'You will turn the week into a program that writes down every step, and report the result.']],
  sections: [
  /* ================= Part 1 ================= */
  { id: 'week', lens: 'sc', title: 'How much did the shop sell?', html: R`
<p>A British online shop for gifts wrote down every line of every order. {{ret}} Here is one real week, 17 to 23 January 2011, exactly as it came out of the system, with ${fmt(ALL.length)} lines. The boss asks a simple question: <b>"How much did we sell in this week?"</b></p>
<p>You multiply quantity and price in each line and add up. You get £${fmt(NET)}. A colleague adds up only the lines with a positive quantity. He gets £${fmt(POS)}. Both have calculated correctly, and one result is far larger than the other. If the boss receives both numbers, he will ask which one is wrong. The honest answer is that both answer a question that he did not ask. Open the file, and you find lines like these:</p>
${tab(['invoice', 'code', 'name', 'quantity', 'price', 'customer'], [ALL[0], JAR, ALL.find(r => r.invoice === 'C541433'), ALL.find(r => r.code === 'DOT'), ALL.find(r => r.name === 'Given away'), ALL.find(r => !r.name)].map(r => [r.invoice, r.code, r.name || '', fmt(r.quantity), fmt(r.price, 2), r.customer]))}
<p>A normal sale, an order over ${fmt(JAR.quantity)} jars, its cancellation, postage, goods that were given away, and a line without a name. Is this a bad file? No. The table was built to run a shop, and for this purpose every line is right. It was not built to answer your question. This is normal: <b>almost every file that you will ever get was made for another purpose</b>.</p>
<p>So cleaning data does not mean to remove dirt. It means to translate a file from the purpose for which it was made to the purpose that you have. This lesson does it in three stages. First you find out what the rows are, why some are missing and which ones are strange. Then you show what you have found, in charts that do not mislead. At the end you write everything into a program, so that another person can repeat and doubt your work.</p>
<p>Before you touch anything, take stock. How many lines, which period, what is missing, what is negative, what is zero, which codes look different? In D2 you did this with a small file. Now do it with a real one.</p>
<div data-run="0"></div>
<div data-ask="0"></div>` },
  { id: 'rows', lens: 'data', title: 'What is a row?', html: R`
<p>The most important question comes before any repair, and you know it from D2 and D3: <b>what does one row stand for?</b> Here the answer is uncomfortable, because one table holds four different things. An average over all rows would be an average over sales, postage and corrections, and such a number means nothing. So sort the rows before you calculate. Write down rules, and let the first rule that fits decide.</p>
${tab(['Rule', 'Kind', 'Lines', 'Value in £'], [['Invoice starts with C', 'Cancellation', BY_.cancel], ['Code does not start with five digits (postage, bank charges, manual entries)', 'Not a product', BY_.extra], ['Price is 0', 'Correction of the stock', BY_.stock], ['Everything else', 'Sale of goods', BY_.sale]].map(([a, b, c]) => [a, b, fmt(c.length), fmt(tot(c))]))}
<p>The order of the rules matters. A cancelled bank charge fits rule 1 and rule 2. With another order you would count it in another place. Neither is wrong, but two people must do it in the same way, so write the order down.</p>
<p>Where do the rules come from? <b>Not from the computer.</b> The description of the data says that a C marks a cancellation. {{ret}} The rest comes from looking: list all codes that are not five digits, and read them. In a company you would ask the person who types these lines. Ten minutes with this person are worth more than a day with the file.</p>
<p>Now decide yourself what counts as a sale. In the figure, take the parts out one after the other, and watch how your report moves away from the first number.</p>
<div data-fig="bridge"></div>
<p>You have built a bridge, as in D2. Each step has a name and an amount, so everybody can say "I disagree with step 2". This is much better than a single number, because now a discussion has an object. Take the postage: is it a sale? For the tax office it is. For the question "how many goods must we buy again?" it is not. <b>There is no clean number. There is only a number that is clean for a question.</b></p>
<div data-ask="1"></div>
<div data-run="1"></div>` },
  { id: 'jars', lens: 'data', title: 'Seventy-four thousand jars for sixteen minutes', html: R`
<p>One step of the bridge deserves a closer look. On Tuesday at 10:01, customer 12346 ordered ${fmt(JAR.quantity)} ceramic jars for £${fmt(jar)}, and at 10:17 the order was cancelled. It was probably a typing mistake or a test. In the total, the two lines cancel each other out, so it seems that there is nothing to worry about. But most questions do not use the total, and for them the two lines do harm:</p>
${tab(['Question', 'With the jar line', 'Without it'], [['Average quantity per line', fmt(mean(Q0), 1), fmt(mean(Q1), 1)], ['Standard deviation of the quantity', fmt(sd(Q0), 0), fmt(sd(Q1), 0)], ['Median quantity', fmt(med(Q0)), fmt(med(Q1))], ['Average value per line, £', fmt(SALE / Q0.length, 2), fmt(tot(LINES) / Q1.length, 2)]])}
<p>One line of ${fmt(BY_.sale.length)} makes the average quantity twice as large and the standard deviation thirty times as large. The median does not move at all, as you would expect after T3. If you took the week's demand for this product into a forecast, you would order jars for many years. So "it cancels out" is true for a sum, and it is false for almost everything else that you will calculate from the same file.</p>
<p>The repair follows from the meaning. A cancellation should be matched with the sale that it cancels, and <b>both</b> should go. The rule: same product, same customer, same quantity with the other sign, sale before cancellation.</p>
<p>In this week only some of the ${fmt(CG.length)} cancelled lines find their sale. The others belong to orders of earlier weeks. That is normal at the edge of every period, and you cannot repair it with this file. But you can decide what it means. Such a line reduces the sales of the week in which it was <b>written</b>, not in which it was sold. For the money that is right. For the demand of a product it is not.</p>
<div data-ask="2"></div>
<div data-run="2"></div>` },
  { id: 'twice', lens: 'data', title: 'The same line twice', html: R`
${DUP.length} sale lines are an exact copy of another line: same invoice, same product, same quantity, same minute. A famous line of pandas code, <code>drop_duplicates()</code>, removes them. Every course teaches it. Should you use it?
<p>Think of the shop before you think of the code. The customer puts a sign into the basket, and later another one. The system may write two lines with quantity 1, and both are true. Or the network failed for a moment, and one line was sent twice. <b>From the file alone you cannot know.</b> The command would not find mistakes. It would find copies, and only you can say whether a copy is a mistake.</p>
<p>When you cannot know, there are three questions that help. The first one is whether there is a key. A line number would decide it at once, and this table has none. You learned in D3 that a table without a key cannot protect itself. The second one is whether there is a pattern. If all copies came from one minute or from one computer, it would be a technical fault. Here they are spread over many invoices. The third one is the most useful, and it is asked too rarely: how much is it about? All copies together are worth £${fmt(tot(DUP))}, that is ${pc(tot(DUP) / tot(LINES), 2)} of the sales. No decision depends on it.</p>
<p>So the decision for this lesson is to keep them, and to write down that we keep them. A good note is worth more than a perfect guess.</p>
<div class="key"><p>Before you repair a fault, calculate how much it is worth. Spend your time on the faults that can change the decision.</p></div>
<div data-ask="3"></div>
<div data-essay="0"></div>` },
  { id: 'drill1', lens: 'data', title: 'Practice: from the file to the number', html: R`<div data-drills="0-3"></div>` },
  /* ================= Part 2 ================= */
  { id: 'holes', lens: 'data', title: 'Half of the customers have no number', html: R`
<p>Now the boss asks: "What is the value of an average order?" Your program needs the customer number later, so somebody has written <code>w.dropna()</code> at the top. This removes every line with an empty cell. In this week, ${fmt(NOID)} of ${fmt(ALL.length)} lines have no customer number. After <code>dropna()</code>, half of the file is gone, without any message.</p>
<p>"Never mind", says a colleague, "there are thousands of lines left, that is enough for an average." Is it? Look at the orders that are left, and at those that went away:</p>
${tab(['', 'Orders', 'Average value, £', 'Median lines per order'], [['With a customer number', K1], ['Without', K0], ['All', ORD]].map(([a, o]) => [a, o.length, fmt(mv(o), 0), fmt(med(o.map(x => x.n)))]))}
<p>The orders without a number are not like the others. They are ${fmt(mv(K0) / mv(K1), 1)} times as large. If you delete them, you report £${fmt(mv(K1))} in place of £${fmt(mv(ORD))}. This is ${pc(1 - mv(K1) / mv(ORD))} too low, and nobody will notice, because the file looks perfectly clean now. The colleague asked how <b>many</b> lines are left. The right question is <b>which</b> ones.</p>
<p>So a hole is not only a missing value. <b>The hole itself is information</b>, and the first question is always why the value is missing.</p>
<div data-ask="4"></div>` },
  { id: 'three', lens: 'math', title: 'Three reasons for a hole', html: R`
<p>In S3 you saw a first case of this. The days with an empty shelf were missing, and the reason had to do with the demand itself. Is it always so bad? In 1976 Rubin asked when one may simply ignore the reason why data are missing, {{rub}} and three cases come from his work. Their names are confusing, so learn them with a picture. Here are 240 invented deliveries to near and to far customers, and some delivery times are lost. Switch through the three cases. Each time, compare the average that you see with the true one, first for all deliveries and then inside each group.</p>
<div data-fig="holes"></div>
<div class="scroll"><table class="terms"><tbody>
<tr><td>Missing completely at random (MCAR)</td><td>The hole has nothing to do with anything. A coffee cup fell on some pages. What is left is a fair sample, only smaller</td></tr>
<tr><td>Missing at random (MAR)</td><td>The hole depends on something that you <b>can</b> see. Drivers of far tours forget the form more often. Inside each group, what is left is fair</td></tr>
<tr><td>Missing not at random (MNAR)</td><td>The hole depends on the missing value itself. Drivers do not write down the time when they are very late. What is left is not fair, not even inside a group</td></tr></tbody></table></div>
<p>In the first case, almost nothing happens. In the second case, the overall average is wrong, but the average <b>inside</b> each group is still right. The holes have changed the mix and not the values. This will be the way to repair it, in Part 3. In the third case even the groups are wrong, and nothing that you have can repair them.</p>
<p>So everything depends on the case, and you need to find out in which one you are. Now comes the uncomfortable truth: from the data alone you can never prove whether you are in case 2 or in case 3. {{cps}} The value that could prove it is exactly the one that is missing, so no test and no larger computer will change this. You need to know how the data were made, and for this you must go and ask.</p>
<div data-ask="5"></div>` },
  { id: 'bias', lens: 'math', title: 'How wrong is the average?', html: R`
<p>We can say more than "it can be wrong". We can say how wrong. Let $p$ be the share of missing values, $\bar{o}$ the average of the observed ones, and $\bar{m}$ the average of the missing ones, which you do not know. The average of all is the weighted mean, as so often:</p>
$$\bar{a} = (1 - p)\,\bar{o} + p\,\bar{m}$$
<p>Your mistake, if you use only the observed ones, is $\bar{o} - \bar{a}$. Put the first line in:</p>
$$\bar{o} - \bar{a} = \bar{o} - (1 - p)\,\bar{o} - p\,\bar{m} = p\,(\bar{o} - \bar{m})$$
<div class="key"><p>The mistake is the share of the holes, times the difference between what you see and what you do not see.</p></div>
<p>Test it with the shop. ${K0.length} of ${ORD.length} orders have no number, so $p = ${plain(K0.length / ORD.length, 3)}$. The formula says that the mistake is $${plain(K0.length / ORD.length, 3)} \times (${plain(mv(K1), 0)} - ${plain(mv(K0), 0)}) = ${plain(mv(K1) - mv(ORD), 0)}$ pounds, and this is exactly the difference that we saw.</p>
<p>The formula has two factors, and people usually look only at the first. "Only 5% are missing" sounds safe. But if the 5% are the late trucks, the mistake can be larger than with 40% that got wet. The second factor is the one that you cannot see, and it is the one that you must think about.</p>
<p>Then look at what is <b>not</b> in the formula: the number of rows. Here is the answer to the colleague with his thousands of lines. More data of the same kind make the average more stable and exactly as wrong. A large file can make you very sure of a false number.</p>
<div data-ask="6"></div>` },
  { id: 'detective', lens: 'data', title: 'Find the reason', html: R`
<p>Why do these orders have no customer number? We cannot ask the shop, so we must work like a detective and look for clues. Compare the lines with and without a number in every column that you have: country, hour, product, size of the order.</p>
${tab(['', 'With a number', 'Without'], [['Median quantity per line', fmt(med(LINES.filter(r => r.customer).map(r => r.quantity))), fmt(med(noL.map(r => r.quantity)))], ['Average price of a piece, £', fmt(mean(LINES.filter(r => r.customer).map(r => r.price)), 2), fmt(mean(noL.map(r => r.price)), 2)], ['Median lines per order', fmt(med(K1.map(o => o.n))), fmt(med(K0.map(o => o.n)))], ['Orders with a line "DOTCOM POSTAGE"', ORD.length && [...new Set(LINES.filter(r => r.customer && DOT.has(r.invoice)).map(r => r.invoice))].length, [...new Set(noL.filter(r => DOT.has(r.invoice)).map(r => r.invoice))].length]])}
<p>One piece per line, higher prices, often hundreds of lines in one order, and a line with the name DOTCOM POSTAGE. Before you read on, form a story that explains all four clues at once.</p>
<p>This looks like the website for private customers. Probably the system writes many small website orders into one large invoice, and such an invoice belongs to no single customer. ${pc(dotL / noL.length)} of the sale lines without a number stand in such invoices.</p>
<p>With this story, the whole problem changes. The hole is not a fault. It means "sold through the website". "Average order" was the wrong question, because one of these invoices is not one order, and the two channels must be reported separately. And a new column helps more than any repair: <code>channel</code>. You began with a missing value and ended with a better question. This happens often if you ask for the reason, and never if you begin with <code>dropna()</code>.</p>
<p>Be careful with the word "probably". The data support this story, but they do not prove it. In a company, one phone call would settle the question.</p>
<div data-ask="7"></div>
<div data-run="3"></div>
<div data-essay="1"></div>` },
  { id: 'drill2', lens: 'math', title: 'Practice: holes', html: R`<div data-drills="3-6"></div>` },
  /* ================= Part 3 ================= */
  { id: 'options', lens: 'data', title: 'Five things that you can do', html: R`
<p>Now you know why something is missing, and you must decide what to do. There are five honest answers. Which one is right depends on the reason that you have found, so none of them can be chosen before Part 2 is done.</p>
<div class="scroll"><table class="terms"><tbody>
<tr><td>Get the value</td><td>Ask, look into the paper file, weigh the pallet again. Boring, and often the cheapest way</td></tr>
<tr><td>Leave the row out</td><td>Right if the holes are few or have nothing to do with the question. Say how many</td></tr>
<tr><td>Mark it</td><td>Make "unknown" a group of its own. It stays visible in every report</td></tr>
<tr><td>Fill it (imputation)</td><td>Put in an estimate, and keep a second column that says which values are estimates</td></tr>
<tr><td>Give a range</td><td>Calculate the best and the worst case. Honest if nothing else is possible</td></tr></tbody></table></div>
<p>There is also one dishonest answer, which is to write 0. A zero is a statement about the world. "We sold 0" is not the same as "nobody wrote it down", as you know from the NULL in D3.</p>
<p>Values over time need special care. A stock level that is missing on Tuesday was probably close to that of Monday. So for a <b>level</b> (stock, price, temperature) you may carry the last value forward: <code>s.ffill()</code>. For a <b>flow</b> (sales, deliveries) this is wrong. If the scanner was broken on Tuesday, the sales of Monday did not happen twice. The difference is simple if you ask what the number describes. A level is a state, and a state stays until something changes it. A flow is an event, and an event does not stay. And if the shelf was empty, the sales are truly zero, but the demand was not. You know this from S3.</p>
<div data-ask="8"></div>` },
  { id: 'shrink', lens: 'math', title: 'Filling with the average makes the world too calm', html: R`
<p>The most popular repair is one line: <code>s.fillna(s.mean())</code>. The average stays the same, so the line looks harmless, and it is used everywhere. But a number that is right for the average can be wrong for everything else. Think about the spread before you read on. What happens to it, if you add many values that lie exactly in the middle?</p>
<p>Say $n$ values, of which the share $p$ is missing and gets the observed average $\bar{o}$. For the variance, add up the squared distances. The filled values lie exactly on the average, so they add nothing:</p>
$$\sigma^2_{\text{filled}} = \frac{1}{n}\Big(\sum_{\text{observed}} (x - \bar{o})^2 + \sum_{\text{filled}} 0\Big) = \frac{(1 - p)\,n\,\sigma^2_{\text{observed}}}{n} = (1 - p)\,\sigma^2_{\text{observed}}$$
<p>The filled values are counted in $n$ and bring no distance. They claim that on all these days nothing unusual happened. In the figure, raise the share of filled weeks and watch the red points: could you believe that these are real weeks?</p>
<div data-fig="fill"></div>
<p>With 36% filled values, the standard deviation shrinks to $\sqrt{0.64} = 80\%$. Now remember T5: the safety stock is built from the standard deviation. You would hold a fifth too little, because of one harmless line of code, and nobody would look for the reason of the empty shelves there. The correlation with other columns shrinks too.</p>
<p>So fill with the average only if you need nothing but the average. And then you did not need to fill at all, because pandas leaves out the holes when it calculates a mean.</p>
<div data-ask="9"></div>
<div data-run="4"></div>` },
  { id: 'weight', lens: 'math', title: 'Repair the mix, not the values', html: R`
<p>Filling invents values. In case 2 you can do better, because there the values that you have are right, and only their mix is wrong. Take a company with 1,000 deliveries, 600 near and 400 far. The delivery time was written down for 540 of the near ones, but for only 120 of the far ones.</p>
${tab(['', 'All', 'Written down', 'Average of these'], [['Near', 600, 540, '2 days'], ['Far', 400, 120, '7 days'], ['Together', '1,000', 660, '2.91 days']])}
<p>The simple average of what you have is $(540 \cdot 2 + 120 \cdot 7) / 660 = 2.91$ days. The far ones are 40% of all deliveries but only 18% of your numbers. If the holes are fair <b>inside</b> each group, the two averages 2 and 7 are right. And you know the true mix, since the orders were never lost, only the times. So use it:</p>
$$\frac{600 \cdot 2 + 400 \cdot 7}{1{,}000} = 4.0 \text{ days}$$
<p>The customers wait more than a day longer than the first number said. This is called [[weighting::Give each group the weight that it has in truth, not the weight that it has among the rows that you happen to have]]. Said in another way, each far delivery that you have stands for $400/120 = 3.3$ far deliveries. It needs no invented value, and it cannot shrink the spread.</p>
<p>Every repair rests on an assumption, and here it is this one: inside "far", the lost forms are like the others. If the drivers lose the forms of the <b>worst</b> tours, 4.0 is still too good. The calculation cannot tell you. But you can check: call twenty customers whose form is missing.</p>
<div data-ask="10"></div>` },
  { id: 'worst', lens: 'math', title: 'An honest range', html: R`
<p>Sometimes you can repair nothing and check nothing. Many reports then hide the holes in a footnote. There is a better way, which is to calculate how bad it <b>could</b> be, and for a share this is easy.</p>
<p>A carrier made 500 deliveries. 414 of them are marked as on time, 36 as late, and for 50 nothing was written. The carrier reports $414/450 = 92\%$, and with this he has quietly assumed that the 50 are like the others. You do not have to assume anything. In the worst case none of the 50 unknown deliveries was on time, and in the best case all of them were:</p>
$$\frac{414}{500} = 82.8\% \;\le\; \text{true share} \;\le\; \frac{414 + 50}{500} = 92.8\%$$
<p>The width of this range is always the share of the holes, here 10 points. No assumption is needed, so nobody can argue with it.</p>
<p>A range looks weak until you compare it with the decision. The contract promises 90%, and there is a penalty below it. The range contains 90%, so <b>the data cannot decide</b>. This is already a result. And you can go one step further and ask what would have to be true. The carrier needs 450 on time. He has 414, so 36 of the 50 must be on time. At most 14 may be late, which is 28%. Among the known ones, only 8% are late. So he is probably fine, unless the drivers stay silent when they are late. This is a sentence that you can say in a meeting. It tells everybody what the open question is, and who can answer it.</p>
<div data-ask="11"></div>` },
  { id: 'drill3', lens: 'math', title: 'Practice: repairs and ranges', html: R`<div data-drills="6-10"></div>` },
  /* ================= Part 4 ================= */
  { id: 'threekinds', lens: 'data', title: 'Three kinds of strange', html: R`
<p>Missing values cannot be seen. Strange values are the opposite, since they attract the eye at once. In T3 you learned that an outlier is a question and not a mistake. Now we sort the possible answers to this question, and Leys and colleagues use three kinds. {{ley}}</p>
<div class="scroll"><table class="terms"><tbody>
<tr><td>Error outlier</td><td>The value is wrong. A person who is 1.75 km tall, a price of 0, a delivery that arrived before it was sent. Correct it, or remove it if you cannot find the right value</td></tr>
<tr><td>Interesting outlier</td><td>The value is true and has a reason of its own: a new type of customer, a strike, a promotion. It may be the most valuable row of the file</td></tr>
<tr><td>Random outlier</td><td>The value is true and just rare. In 10,000 orders, some are very large. This will happen again</td></tr></tbody></table></div>
<p>The three kinds need three different actions, and they can look exactly the same. An order of 700 pieces may be a typing mistake, a new large customer, or a rare day. The computer can only say "far away". It cannot say which kind.</p>
<p>For errors, there is a better tool than statistics, because you know something about the business that no formula knows. A weight is above 0 and below 30 tons. The arrival is after the departure. Quantity times price is the amount. Every customer in the orders exists in the customer list. The first of these rules looks at one column, the next two compare columns, and the last one compares tables. Write such rules first, because they find errors that lie in the <b>middle</b> of the data, where no statistical rule will ever look. A delivery that arrived one day before it was sent does not have an extreme date. It is only impossible.</p>
<div data-ask="12"></div>` },
  { id: 'hide', lens: 'math', title: 'An outlier can hide itself', html: R`
<p>For what the business rules do not catch, you need a measure of "far away". The usual rule says: strange is what lies more than 3 standard deviations from the average. Try it with the quantities of the week. With the jar line, the limit is ${fmt(lim(Q0))} pieces. Only the jars are above it. Take the jars away and do it again: now the limit is ${fmt(lim(Q1))}, and ${Q1.filter(q => q > lim(Q1)).length} lines are above it. The one giant made all the others look normal. This is called [[masking::A very large outlier raises the average and the standard deviation so much that other outliers, or even itself, no longer look strange]].</p>
<p>The reason is a circle. The rule judges a value with the average and the standard deviation, but the value itself has helped to make both of them. So it is a judge in its own case. How far can this go? Push one value away in the figure, with ten values in all, and try to reach the limit of 3.</p>
<div data-fig="mask"></div>
<p>You cannot reach it. Whether the strange value is 200 or 100,000, the rule stops at ${plain(maxz(10), 2)}. This is not a weakness of the example, and we can prove it. Take $n$ values, one of which has the distance $d$ from the average. All distances add up to 0, so the other $n - 1$ distances add up to $-d$. In T5 you saw that the average of squares is at least the square of the average. For the others this means</p>
$$\sum_{\text{others}} \text{distance}^2 \;\ge\; (n - 1)\Big(\frac{-d}{n - 1}\Big)^2 = \frac{d^2}{n - 1}$$
<p>So the sum of all squares is at least $d^2 + \frac{d^2}{n - 1} = d^2\,\frac{n}{n - 1}$, and the variance $s^2$ is at least $\frac{d^2\,n}{(n - 1)^2}$. In words, a large $d$ makes a large $s$ by itself. Take the root and divide:</p>
$$\frac{|d|}{s} \le \frac{n - 1}{\sqrt{n}}$$
<p>For $n = 10$ this is $9/\sqrt{10} = ${plain(maxz(10), 2)}$, the wall that you met in the figure. So with ten values, the rule "more than 3" finds nothing, ever. You need at least 11 values before it can work at all. Many people use it for the last ten deliveries of a supplier, find nothing strange, and are satisfied.</p>
<div data-ask="13"></div>` },
  { id: 'madrule', lens: 'math', title: 'Measure with the median', html: R`
<p>The proof also shows the cure. The judge must not be moved by the one whom he judges, so we need two numbers that do not move. For the middle this is the median. For the spread, take the median again: calculate the distance of each value from the median, without the sign, and take the <b>median of these distances</b>. This is the [[MAD::Median absolute deviation: the median of the distances from the median. Multiplied by 1.4826 it can be compared with a standard deviation]].</p>
<p>Do it once by hand, with the seven delivery times 4, 5, 5, 6, 7, 8 and 60. The median is 6, and the distances from it are 2, 1, 1, 0, 1, 2, 54. In order they are 0, 1, 1, 1, 2, 2, 54, so their median is 1. Multiply it by 1.4826, and you get 1.48, a number that has the size of a standard deviation if the data have a normal shape (T6). The limit with 3 of them is $6 + 3 \times 1.48 = 10.4$. The 60 is now far outside, because it could not move its own judge.</p>
<p>Now the usual rule for the same seven values. The average is ${plain(mean([4, 5, 5, 6, 7, 8, 60]), 1)}, the standard deviation ${plain(sd([4, 5, 5, 6, 7, 8, 60]), 1)}, and the limit ${plain(mean([4, 5, 5, 6, 7, 8, 60]) + 3 * sd([4, 5, 5, 6, 7, 8, 60]), 1)}. The 60 looks normal. Replace it by 6,000, and the MAD does not change at all.</p>
<p>Up to half of the values may be wrong before the median and the MAD break down. That is the reason why Leys and colleagues recommend them, with a limit of 3 or 2.5. {{lee,ley}} You may ask why 3 and not 4. The number is a convention. It is not a law of nature, so choose it <b>before</b> you look at the result.</p>
<div data-ask="14"></div>` },
  { id: 'logs', lens: 'data', title: 'When the normal case is not symmetric', html: R`
<p>Use the new rule for the ${ORD.length} orders of the week. The median order is £${fmt(med(OV))}, and the MAD rule gives a limit of £${fmt(med(OV) + 3 * mad(OV))}. It marks ${OV.filter(v => v > med(OV) + 3 * mad(OV)).length} orders, which is one in nine. If one in nine orders is called strange, the word has lost its meaning. So the rule is robust, and still it does not fit these data. Look at the picture and find out why. Then switch to the logarithm.</p>
<div data-fig="strip"></div>
<p>Order values have a long right tail, as you know from T3. The rule expects the same spread on both sides, so it calls the whole tail strange. It was made for symmetric data, and these are not symmetric.</p>
<p>You know the answer from T2. If values grow by factors and not by steps, look at the <b>logarithm</b>. On this scale, "twice as much" and "half as much" are equally far away. Now the orders look symmetric, and the rule has the world for which it was made. Apply it to the logarithms and go back with a power of 10: the limits are £${fmt(LO)} and £${fmt(HI)}.</p>
<p>Now ${OV.filter(v => v > HI).length} orders are strangely large, and ${OV.filter(v => v < LO).length} are strangely small. The large ones have ${fmt(Math.min(...OV.filter(v => v > HI)))} pounds or more. Two of them come from one customer in the Netherlands. In the file of the whole year he has 74 orders: a true large customer, "interesting" and not wrong. The small ones raise another question. Does an order of £3 pay for its own handling? You know from S3 that it does not. The first version of the rule could never have found them, because its lower limit was negative. So a good rule returns a short list of rows that are worth a phone call.</p>
<div data-ask="15"></div>
<div data-run="5"></div>` },
  { id: 'dowhat', lens: 'sc', title: 'And then?', html: R`
<p>You have found strange values, and they are not errors. What do you do with them? The answer depends on what you want to calculate. You can <b>keep them</b> and use numbers that do not break, the median and the quantiles. This is best for a description. You can <b>separate them</b>. A business customer who orders 700 pieces at once, once a year, is not part of the daily demand. Forecast him by phone, and the rest with a method. This is best for planning. You can <b>cap them</b> and set everything above the limit to the limit ([[winsorizing::Replace values beyond a limit by the limit itself, so that they still count as "high" but no longer decide the result]]). Then they still count as high, but they no longer decide everything. And you can <b>remove them</b>, but only with a reason that has nothing to do with the result that you hope for.</p>
<p>This last sentence is the most important one of the part. If you may remove rows until the result looks good, you can prove anything, and you will not even notice that you are doing it. Nobody thinks "I am cheating". One thinks "this row is a bit strange, too". Three habits protect you, and they protect your reader too: {{ley}}</p>
<ul><li>Write the rule down before you see the result.</li><li>Use it once. Do not run it again on the data that are left. After each round, new values look strange.</li><li>Report both results, with and without. If they say the same, nobody will argue about the rule.</li></ul>
<div data-ask="16"></div>
<div data-essay="2"></div>` },
  { id: 'drill4', lens: 'math', title: 'Practice: strange values', html: R`<div data-drills="10-15"></div>` },
  /* ================= Part 5 ================= */
  { id: 'samenum', lens: 'data', title: 'The same numbers, another picture', html: R`
<p>You now know what is in the file. Before you report a number, look at the data once with your eyes, because all numbers of a report can be right and still hide the most important thing. Three warehouses have the same number of orders per hour on average, the same standard deviation, and almost the same report. In the figure you first get only the numbers. Guess the shape of each warehouse, and then show the picture.</p>
<div data-fig="same"></div>
<p>The first one has a normal day. The second one has two worlds, a quiet one and a busy one, and no hour that is "average". It needs two shifts of different size. The third one works calmly, and one single hour is terrible. It needs a plan for this hour. So the same report should lead to three different decisions, and nobody who reads it can know.</p>
<p>You met this idea in T3. Matejka and Fitzmaurice took it to the extreme and built twelve such sets of points. All have the same averages, standard deviations and correlation to two decimals, and one of them is a dinosaur. {{mat}} The message is old and still true: <b>a summary throws away the shape</b>. So draw first, for yourself, quickly and without beauty. The beautiful chart for others comes last.</p>
<div data-ask="17"></div>` },
  { id: 'eye', lens: 'data', title: 'How good is your eye?', html: R`
<p>A picture shows what numbers hide. But a picture is also an instrument, and every instrument has an error. A chart turns a number into something that the eye can measure, such as a position, a length, an angle or an area, and the eye does not measure all of them equally well. Test yourself. You will see two marked parts, nine times. <b>How large is B, in percent of A?</b> Do not measure, just look.</p>
<div data-fig="eye"></div>
<p>Compare your three errors. Most people are best with the bars and worst with the circles. Cleveland and McGill made this experiment in 1984. Heer and Bostock repeated it in 2010 with people on the internet. {{heb}} Positions on a common line were read best. Lengths without a common line were worse. Circles, where you must judge an area, came last, together with other area charts.</p>
<p>So the choice of a chart is not a question of taste. It decides how much of your careful work arrives in the head of the reader. From the experiment comes a simple order for your charts:</p>
<ol><li>Put the most important comparison on a common axis: bars, dots or lines.</li><li>Use angles and areas (pies, bubbles) only if a rough impression is enough.</li><li>Use color to separate a few groups, not to show an amount.</li></ol>
<div data-ask="18"></div>` },
  { id: 'choose', lens: 'data', title: 'From the question to the chart', html: R`
<p>The eye can compare well, but it must know what to compare. Do not ask "which chart looks good?". Ask "what does the reader want to compare?".</p>
${tab(['The question', 'The chart', 'Pay attention to'], [
    ['Which one is larger?', 'Bars, sorted by size', 'Start at zero. Horizontal bars if the names are long'],
    ['How does it change over time?', 'Line', 'Time from left to right, equal steps. Show gaps as gaps'],
    ['How are the values spread?', 'Histogram, or box plots side by side', 'Try several widths of the bins'],
    ['Do two things move together?', 'Scatter plot', 'One point for each case. No line between the points'],
    ['Which part of the whole?', 'Sorted bars with percentages', 'A pie only for two or three parts'],
    ['What is above the limit?', 'Line or dots, with the limit as a thin line', 'Write the limit on the chart']])}
<p>The left column is the important one. If you know the question, the chart is almost decided. If you do not know it, no table will help you.</p>
<p>Often the same data have several questions. Take the orders of the week. "Which day was the best?" needs six bars. "At which hour must the packers be there?" needs a line over the hours. "Is a typical order large?" needs a histogram. If you put all three into one chart, you answer none.</p>
<p><b>One chart, one question, one sentence.</b> If you cannot write the sentence, you do not need the chart.</p>
<div data-ask="19"></div>` },
  { id: 'first', lens: 'tech', title: 'Your first chart in Python', html: R`
<p>Now you draw a chart yourself. The library <code>matplotlib</code> makes it, and its first start here loads 14 MB. {{mpl}} The pattern is always the same: make an empty sheet, draw on it, and write the texts.</p>
<div class="show"><pre>import matplotlib.pyplot as plt

fig, ax = plt.subplots(figsize=(7, 4))     # the sheet and its axes
ax.barh(names, values)                     # horizontal bars
ax.set_title("What the reader should see")
ax.set_xlabel("Sales in pounds")
plt.show()</pre></div>
<p>The most useful methods of <code>ax</code> follow the table of the last section: <code>bar</code> and <code>barh</code> for bars, <code>plot</code> for lines, <code>hist</code> for histograms, <code>scatter</code> for points, <code>boxplot</code> for boxes, <code>axhline</code> for a limit.</p>
<p>Draw the sales by country. A problem appears at once. The United Kingdom has ${pc(LAND[0][1] / tot(LINES))} of all sales. If you leave it in, all other bars are too short to read. If you leave it out without a word, the reader believes that the Netherlands are the largest market. So show the others, and say so in the title. This is allowed, <b>because</b> you say it.</p>
<div data-run="6"></div>
<div data-ask="20"></div>` },
  { id: 'drill5', lens: 'math', title: 'Practice: numbers behind charts', html: R`<div data-drills="15-18"></div>` },
  /* ================= Part 6 ================= */
  { id: 'cut', lens: 'math', title: 'The axis that tells a story', html: R`
<p>"Because you say it" leads to a harder question. When does a chart lie, although every number on it is right? Two suppliers: 94% and 97% of the deliveries are on time. Choose where the axis starts, and watch the sentence below the chart.</p>
<div data-fig="axis"></div>
<p>A bar tells its value by its length. If the axis starts at $s$ and not at 0, the bars have the lengths $94 - s$ and $97 - s$, so the eye compares</p>
$$\frac{97 - s}{94 - s} \qquad\text{and not}\qquad \frac{97}{94} = 1.03$$
<p>With $s = 93$, the second bar is four times as long. Nothing on the chart is false. And still, the picture lies, because the eye reads the length and not the axis. Can you protect the reader with a warning? Yang and colleagues tested this in five studies. 83.5% of the people judged the difference larger when the axis was cut, and a warning in advance did not fully protect them. {{yan}} So for bars there is a clear rule: <b>start at zero</b>.</p>
<p>Is this also a rule for lines? A line shows its message with its slope, not with a length. A temperature from 36 to 41 degrees on an axis from 0 to 100 looks flat, and the fever is invisible. Here a cut axis can be right. But a line is no free ticket. Correll and colleagues expected that a cut axis exaggerates less in lines than in bars. In their experiment, both exaggerated in the same way. {{cor}}</p>
<p>So for lines the question is not "zero or not?" but "how large should this difference look, because of what it means?". Ask it also for our two suppliers. From 94% to 97% looks like very little on an honest axis, and yet it matters. Switch the figure to the <b>late</b> deliveries: 6% against 3%. That is twice as many angry customers. This is an honest chart with an axis from zero, and it shows what matters. The better solution was not another axis. It was another quantity.</p>
<div data-ask="21"></div>` },
  { id: 'scale', lens: 'math', title: 'Steps or factors', html: R`
<p>The axis can also mislead in a less obvious way, by its kind. On a normal axis, equal distances mean equal <b>steps</b>: from 10 to 20 is as far as from 100 to 110. On a logarithmic axis, equal distances mean equal <b>factors</b>: from 10 to 20 is as far as from 100 to 200. You used this in Part 4 to judge the orders.</p>
<p>Which one is right depends on what you mean by "the same change". If the question is about growth, a factor is meant. A constant growth of 5% a month is a curve on the normal axis, and a straight line on the logarithmic one (T2). The same is true if the values run over several sizes, as the orders from £3 to £8,000. But the reader pays a price. There is no zero on such an axis, so never use it for bars, whose length would then mean nothing. Many readers do not notice it, so write it on the axis. And halfway between 10 and 1,000 lies 100, not 505.</p>
<p>Another way to compare things of different size is an [[index::Divide every value by the value of a start period and multiply by 100. Then all lines start at 100 and show only the change]]: divide each series by its first value, and multiply by 100. All lines start at 100. A product that goes from 20 to 30 stands at 150, one that goes from 2,000 to 2,200 at 110. The first line looks like the winner, although the second product has gained 200 pieces and the first only 10. And if the first value was unusually low, everything after it looks like a success. So choose the start with care, and name it.</p>
<div data-ask="22"></div>` },
  { id: 'quiet', lens: 'data', title: 'One loud thing, the rest quiet', html: R`
<p>A chart can be honest and still not be understood. Here are the orders per hour on six days. First all lines are equally loud. Try to answer the question below the chart, and then choose a day.</p>
<div data-fig="focus"></div>
<p>The data are the same in both pictures, but in the first one you have to search, and in the second one you see. What has changed is only that somebody has decided what the chart is about, and has told your eye. This is the cheapest improvement of any chart, and it consists of a few decisions of the same kind:</p>
<ul><li><b>Color only what the sentence is about.</b> Everything else is gray, thin, and still there for comparison.</li>
<li><b>Write the message into the title.</b> Not "Orders by hour", but "On Monday the peak comes at 11".</li>
<li><b>Write names next to the lines</b>, not into a box far away.</li>
<li><b>Take away what says nothing:</b> frames, shadows, 3D, most of the grid.</li>
<li><b>Say what the reader cannot see:</b> unit, period, source, what was left out.</li></ul>
<p>Color needs one more thought. About one man in twelve does not see red and green like other people. So never let color carry a difference alone. Use a label, another shape or another brightness too.</p>
<div data-ask="23"></div>` },
  { id: 'repair', lens: 'tech', title: 'Repair a bad chart', html: R`
<p>Now use the whole part at once. A colleague wants to show his boss that the Friday was the best day. His chart starts at 9,000, the days are in the order of the alphabet, all bars have different colors, and the title is "Chart 1". Say first which of these four faults is a lie and which ones are only a burden for the reader. Then repair it. The program checks that the axis starts at zero, that the days stand in the right order, that there is a real title, and that the unit is on the axis.</p>
<div data-run="7"></div>
<p>Look at the result as your boss would, for three seconds. What does he say? If it is not the sentence that you wanted, change the chart, not the boss.</p>
<div data-ask="24"></div>` },
  { id: 'drill6', lens: 'math', title: 'Practice: axes', html: R`<div data-drills="18-21"></div>` },
  /* ================= Part 7 ================= */
  { id: 'log', lens: 'tech', title: 'The logbook', html: R`
<p>In three months somebody asks: "Why did you report £${fmt(REAL)} in January?" If you cleaned the file by hand in Excel, you cannot answer. You no longer remember which rows you deleted, and nobody else can find out. If you have a program, you run it again. This is the difference between a result and an opinion. In a laboratory it is taken for granted that another person can repeat the experiment, and it should be so for data. Four rules make a cleaning repeatable:</p>
<ol><li><b>Never change the raw file.</b> Read it, and write a new one.</li>
<li><b>Every rule is a line of code</b>, with a comment that says why. Not "drop 39 rows", but "postage and bank charges are not goods".</li>
<li><b>Every step writes into a log:</b> name, rows, value. The log is your bridge, and the program makes it for you.</li>
<li><b>Mark, do not delete.</b> Add a column <code>kind</code> and keep all rows. Then another person can count in another way.</li></ol>
<p>The last rule surprises many people. A deleted row is a decision that nobody can take back. A marked row is a decision that everybody can see.</p>
<div data-run="8"></div>
<div data-ask="25"></div>` },
  { id: 'tests', lens: 'tech', title: 'Let the program complain', html: R`
<p>A program that can be repeated will be repeated, and this creates a new danger. Next week a new file comes. Somebody has renamed a column, or the prices are in pence. Your program runs without an error and prints nonsense, with the same beautiful chart as always. So write down what you <b>expect</b>, and let the program stop if it is not true:</p>
<div class="show"><pre>assert w["quantity"].notna().all(), "a quantity is missing"
assert (w["price"] >= 0).all(), "a price is negative"
assert w["time"].between("2011-01-17", "2011-01-24").all(), "wrong week"
assert len(before) == len(after), "the join changed the number of rows"</pre></div>
<p>What should you expect? Three kinds of checks catch most accidents, and all three come from ideas that you know:</p>
<ul><li><b>Sums that must agree.</b> Kept plus removed equals all, in rows and in money.</li>
<li><b>Limits from the business.</b> No quantity above what fits into a truck.</li>
<li><b>Comparison with last time.</b> The number of rows changed by less than a third.</li></ul>
<p>A check that fails is not a problem. It is the best moment to find the fault: before the report, not after it. The student who writes checks is not less sure of himself. He has understood that the file will change and that he will not be looking.</p>
<div data-ask="26"></div>` },
  { id: 'matter', lens: 'sc', title: 'Does it change the decision?', html: R`
<p>You made many choices on the way: keep the copies, leave out the postage, count the cancellations of old orders. Somebody else would choose differently, and in a meeting people can argue about such choices for an hour. Which of them matter? Do not argue about this question. Calculate the result for each choice:</p>
${tab(['Choice', 'Sales of goods, £', 'Difference'], [['Our rules', REAL], ['Remove exact copies', REAL - tot(DUP)], ['Do not count cancellations of earlier weeks', SALE - jar], ['Count postage as sales', REAL + tot(BY_.extra)], ['Forget to match the jars', REAL + jar]].map(([a, v]) => [a, fmt(v), v === REAL ? '' : `${v > REAL ? '+' : '−'}${pc(Math.abs(v / REAL - 1), 1)}`]))}
<p>Four of the five agree within five percent. One mistake would change everything. This is a [[sensitivity analysis::Change one assumption at a time and see how much the result changes. It shows which assumptions deserve attention]], the same idea as in S2. It is the scientific way to end a discussion, because it does not say who is right. It says whether it matters who is right.</p>
<p>In the report you can then write: "Reasonable people could count between £${fmt(Math.min(REAL - tot(DUP), REAL) / 1000)},000 and £${fmt((REAL + tot(BY_.extra)) / 1000)},000. The decision does not depend on it."</p>
<div data-ask="27"></div>` },
  { id: 'watch', lens: 'sc', title: 'Watch the quality like a machine', html: R`
<p>Cleaning is a repair. It is better if the fault never happens. Hazen and colleagues propose to treat data like a product that is made on a line: measure its quality every day, and look for a change. {{haz}} But every measure changes a little every day. When is a change a reason to act?</p>
<p>Take the share of lines without a customer number. Usually it is 25%. Today 400 lines came, and 120 of them have none, 30%. Is something broken? We need to know how far such a share moves by chance alone. In T5 you met the indicator, a variable that is 1 with the chance $p$ and 0 otherwise. Its square is the same as itself, so its variance is</p>
$$E(X^2) - E(X)^2 = p - p^2 = p\,(1 - p)$$
<p>A share is the average of $n$ indicators. If they are independent, the variance of the average is $p(1 - p)/n$, so for 400 lines and a normal share of 25% we get</p>
$$\sigma_{\text{share}} = \sqrt{\frac{p\,(1 - p)}{n}} = \sqrt{\frac{0.25 \cdot 0.75}{400}} = 2.2\%$$
<p>The usual limits of such a [[control chart::A line over time with an upper and a lower limit. Points inside the limits are normal variation. A point outside is a reason to search]] stand at three standard deviations, here at 18.5% and 31.5%. The 30% are still inside, so there is no reason to wake anybody up. With 4,000 lines the limits are 22.9% to 27.1%, and the same 30% would be an alarm. So only the number of lines decides whether 30% is noise or a signal. You will meet these charts again in S14, for screws and not for data.</p>
<p>Now doubt the calculation, as you learned in T5. The formula needs independent lines. In our shop, whole invoices come without a number, a hundred lines at once. Then the share jumps much more than the formula says, and there would be many false alarms. You should count invoices and not lines.</p>
<div data-ask="28"></div>` },
  { id: 'report', lens: 'sc', title: 'The answer for the boss', html: R`
<p>Back to the first question: "How much did we sell in this week?" At the beginning you had two numbers and no reason to prefer one. Now you have a number, a bridge, a list of open points, and a chart. A good answer has five parts, and it fits on half a page:</p>
<ol><li><b>The answer</b>, in the first sentence, with the unit and the period.</li><li><b>What is in it and what is not</b>, in the words of the reader.</li><li><b>One surprise</b> that he should know.</li><li><b>How sure you are</b>, and what could change the number.</li><li><b>What you propose</b>, for the data or for the business.</li></ol>
<p>What does not belong into it is just as important: how hard it was, the names of the pandas functions, and a list of 12 faults that change nothing. The boss wants to decide something. Everything that you have learned in this lesson serves the first sentence of the report, and he should be able to trust it without knowing how you got there. The rest is in your program, for the person who wants to check.</p>
<div data-essay="3"></div>` },
  { id: 'drill7', lens: 'math', title: 'Practice: checks and limits', html: R`<div data-drills="21-24"></div>` }],
  mine: [[R`Explain it`, R`A classmate says: "Half of the answers in my survey are empty, but 500 are left, so the result is reliable." Explain what the size of his mistake depends on, and why 500 or 5,000 answers do not matter for it.`], [R`Use it`, R`Take a file or a list that you use (expenses, study hours, messages). Find one missing value, one strange value and one possible double entry. Write one line of a logbook for each: what you did, why, and how much it changes.`], [R`Doubt it`, R`Find a chart in the news or on social media this week. Which question does it answer, where does its axis start, and what would you need to know that it does not say?`]],
  asks: [
    { q: 'The boss wants to know how many jars the buyer should order again. Which of the two totals, £' + fmt(NET) + ' or £' + fmt(POS) + ', do you use?', opts: [['Neither. Both add up different things, and money is the wrong unit', 'For the buyer you need pieces of this product, without the order that was cancelled.'], ['The first, because cancellations are subtracted', 'It also contains postage, bank charges and cancellations of old orders.'], ['The second, because it is larger, so there is enough stock', 'It contains an order over 74,215 jars that never existed.']] },
    { q: 'You swap the first two rules: first "code is not five digits", then "starts with C". What happens?', opts: [['Four cancelled entries move from "cancellation" to "not a product"', 'The cancelled bank charge and manual entries fit both rules. The first one that fits decides.'], ['Nothing, because rules are rules', 'If a row fits two rules, the order decides.'], ['The total of all rows changes', 'Every row still belongs to exactly one kind, so the total stays the same.']] },
    { q: 'A shop has 200 lines with an average quantity of 5. Then one wrong line with a quantity of 10,005 is added. What is the average now? One decimal.', num: (1000 + 10005) / 201, tol: .06, hint: 'First the sum of all quantities.', why: `$(200 \\cdot 5 + 10{,}005)/201 = ${plain(11005 / 201, 1)}$. One line in 200 makes the average more than ten times as large.` },
    { q: `Which of these deserves your first hour of cleaning?`, opts: [['The one order that is worth more than a third of all positive lines', `The jars: £${fmt(jar)} of £${fmt(POS)}.`], [`The ${DUP.length} exact copies`, `They are worth £${fmt(tot(DUP))}.`], ['The names that are written in small and in capital letters', 'Ugly, but for this question it changes nothing.']] },
    { q: 'After <code>dropna()</code>, the program runs without an error and the table has no holes. What do you know about the result?', opts: [['Nothing yet. You must compare what is left with what was deleted', 'If the deleted rows are different, the result is wrong, and the table does not tell you.'], ['It is right, because all rows are complete', 'Complete rows are not the same as fair rows.'], ['It is wrong, because rows were deleted', 'If the holes are pure chance, the average is still fair, only less exact.']] },
    { q: 'Customers rate their delivery from 1 to 5 stars. Many do not answer. Angry customers answer more often. Which case is it?', opts: [['Not at random: the hole depends on the missing value itself', 'The happy and the neutral ones are missing. The average of the stars is too low.'], ['Completely at random', 'Then angry and happy customers would answer equally often.'], ['At random, given what you can see', 'Only if something in your table explained it completely, for example the delay. Inside each group the answers would then be fair.']] },
    { q: '20% of the delivery times are missing. The observed average is 3.0 days. You call the customers of the missing ones and find 6.0 days on average. What is the average of all? One decimal.', num: 3.6, tol: .05, hint: '$0.8 \\cdot 3.0 + 0.2 \\cdot 6.0$', why: '$2.4 + 1.2 = 3.6$ days. The mistake was $0.2 \\times (3 - 6) = -0.6$.' },
    { q: 'You have the theory "no number means website". Which finding would speak <b>against</b> it?', opts: [['Many of these invoices come from the shop in the street and are paid in cash', 'Always ask what you would see if you were wrong. Then look for exactly that.'], ['These invoices have many lines with one piece each', 'This fits the theory.'], ['Many of them contain a line for website postage', 'This fits very well.']] },
    { q: 'The temperature of a cold truck is measured every 10 minutes. Two values are missing. The door sensor says that the door was closed. What do you do?', opts: [['Fill them from the neighbors, and mark them as estimates', 'Temperature is a level that changes slowly. With a closed door there is no reason for a jump.'], ['Write 0', 'Then the report shows frost. A zero is a statement.'], ['Delete the whole tour', 'You would lose a hundred good values because of two holes.']] },
    { q: 'In a column, 19% of the values are missing. You fill them with the average. The standard deviation of the observed values was 50. What is it after filling?', num: 45, tol: .1, hint: '$50\\sqrt{1 - 0.19}$', why: '$50 \\times \\sqrt{0.81} = 50 \\times 0.9 = 45$.' },
    { q: 'In the example, the drivers now write down all near deliveries, but still only 120 of 400 far ones. What does the <b>simple</b> average of the written ones become? Two decimals.', num: (600 * 2 + 120 * 7) / 720, tol: .006, hint: '600 near and 120 far.', why: `$(1{,}200 + 840)/720 = ${plain(2040 / 720, 2)}$. More data, and an even larger mistake, because the mix became worse. The weighted value stays 4.0.` },
    { q: 'Of 800 orders, 700 are known to be correct, 40 are known to be wrong, and 60 are unknown. What is the highest possible share of wrong orders? In percent, one decimal.', num: 12.5, tol: .06, hint: 'In the worst case, all unknown ones are wrong.', why: '$(40 + 60)/800 = 12.5\\%$. The lowest is $40/800 = 5\\%$.' },
    { q: 'A clerk typed 45 kg for a pallet that weighs 54 kg. Normal pallets weigh between 30 and 80 kg. What finds this error?', opts: [['A second source, such as the sum of the boxes or the scale of the truck', 'The value lies in the middle of the others. No rule about "far away" can find it.'], ['The 3-sigma rule', '45 is close to the average.'], ['The MAD rule', 'The same problem. It also looks only for distance.']] },
    { q: 'How many standard deviations can one of 26 values be away from their average at most? One decimal.', num: maxz(26), tol: .06, hint: '$(n - 1)/\\sqrt{n}$', why: `$25/\\sqrt{26} = ${plain(maxz(26), 1)}$. With 26 values the rule can work, but only for extreme cases.` },
    { q: 'What is the MAD (without the 1.4826) of 10, 12, 13, 15, 90?', num: 2, tol: .01, hint: 'The median is 13. Write down the distances and take their median.', why: 'Distances: 3, 1, 0, 2, 77. In order 0, 1, 2, 3, 77. The middle one is 2.' },
    { q: 'For which column is a rule on the logarithm the better choice?', opts: [['The value of customer orders', 'It is never negative and has a long tail to the right. Factors describe it better than steps.'], ['The difference between promised and real delivery day', 'It can be negative or zero. There is no logarithm for that.'], ['The body temperature of drivers', 'It is nearly symmetric. The normal scale is fine.']] },
    { q: 'You remove the values beyond the limit, calculate a new limit and find 5 new outliers. You remove them, and find 3 more. What is wrong?', opts: [['The rule was made for one use. Every round makes the data narrower, and new values look strange', 'After some rounds you have a beautiful file and no large customers any more.'], ['Nothing. Go on until no outlier is left', 'With most real data, this takes away a large part of the true values.'], ['The limit was too large', 'A smaller limit would remove even more.']] },
    { q: 'Which number would have shown the difference between the first and the second warehouse?', opts: [['The share of hours that are close to the average', 'In the second warehouse almost no hour is there. A histogram shows it at once.'], ['The average', 'It is the same.'], ['The standard deviation', 'It is the same too.']] },
    { q: 'You want to show the market shares of six carriers. The largest have 24%, 22% and 21%. What do you draw?', opts: [['Sorted bars with the numbers', 'On a common line, the eye sees that 24 is a little more than 22.'], ['A pie', 'Three angles of nearly the same size. Nobody can order them.'], ['Six bubbles of different size', 'Areas are read even worse.']] },
    { q: '"Do heavy orders take longer to pack?" You have 400 orders with weight and minutes. Which chart?', opts: [['A scatter plot, weight to the right, minutes up', 'Each order is a point. You see the direction, the spread and the strange cases.'], ['Two lines, one for weight and one for minutes', 'The order of the orders means nothing, so the lines mean nothing.'], ['Bars, one for each order', '400 bars, and the question is not answered.']] },
    { q: 'You left the United Kingdom out of the chart. What must be on the chart?', opts: [['A note that says so, with the size of what is missing', 'Then the reader can judge. Leaving something out is fine. Hiding it is not.'], ['Nothing, because the title says "by country"', 'The reader will think that the Netherlands are the largest market.'], ['The United Kingdom as a bar that is cut off', 'A cut bar has the wrong length, and people see lengths.']] },
    { q: 'Costs rise from 200 to 210. The axis of the bar chart starts at 195. How many times as long is the second bar?', num: 3, tol: .01, hint: '$(210 - 195)/(200 - 195)$', why: '$15/5 = 3$. In truth it is 5% more.' },
    { q: 'On a logarithmic axis, which value lies halfway between 4 and 100?', num: 20, tol: .05, hint: 'The same factor on both sides: $4 \\cdot f \\cdot f = 100$.', why: '$f = 5$, so $4 \\times 5 = 20$. In general it is $\\sqrt{4 \\cdot 100}$.' },
    { q: 'Which title helps the reader most?', opts: [['"Late deliveries doubled after the new route plan"', 'It is a sentence with a message. The reader looks at the chart only to check it.'], ['"Late deliveries, March to August"', 'It says what is shown, not what it means. Good as a small line below.'], ['"Development of the KPI OTD (%)"', 'The reader must first decode the title.']] },
    { q: 'After the repair, the Friday bar is only a little higher than the Monday bar. Your colleague is disappointed. What do you tell him?', opts: [['The difference is as large as it looks now. The old chart made it larger', 'If the message disappears in an honest chart, it was not a message.'], ['Start the axis at 9,000 again, but write it in small letters', 'The eye does not read small letters.'], ['Use 3D bars, so that Friday comes to the front', 'Then the size depends on the place and not on the value.']] },
    { q: 'In a cleaning with a log, step 3 says "stock: 10 rows, £0". Why should you keep such a step, although it changes no money?', opts: [['It changes the number of rows, and the quantities', 'Another question, such as "how many pieces left the warehouse?", needs exactly these rows.'], ['It makes the log longer', 'Length is not a goal.'], ['It should be removed', 'Then rows disappear without an explanation, and the sums do not agree.']] },
    { q: 'What is the best moment for a program to stop with an error?', opts: [['As soon as the data are not what it expects', 'Then the message points to the place of the fault.'], ['At the end, after the report is written', 'Somebody may already have read it.'], ['Never. A program should always give a result', 'A wrong result is more expensive than none.']] },
    { q: 'You find that one choice changes the result by 40%. What do you do?', opts: [['Find out which choice is right, before you report anything', 'This is where an hour of work or a phone call pays off.'], ['Take the average of the two results', 'One of them is wrong. The average is then wrong too.'], ['Take the result that fits last year', 'Then you will never find out that something has changed.']] },
    { q: 'The usual share of faulty rows is 10%. A file has 900 rows. What is the standard deviation of the share, in percentage points?', num: 1, tol: .01, hint: '$\\sqrt{0.1 \\cdot 0.9 / 900}$', why: '$\\sqrt{0.0001} = 0.01$, so 1 percentage point. The limits are 7% and 13%.' }],
  essays: [
    { q: `Your boss has two reports for the same week on his desk: £${fmt(NET)} and £${fmt(POS)}. He is angry and asks who made the mistake. Answer in 70 to 130 words.`, min: 45, answer: R`<p>Nobody calculated wrongly. The two reports count different things.</p><p>The higher number adds up every order that was written, also one order over 74,215 jars that the customer cancelled after 16 minutes. This order alone explains £77,000. The lower number takes away everything that was cancelled in this week, but it also contains postage and bank charges, which are not goods.</p><p>If you want to know how much we sold in goods, my number is about £131,000: without postage, and without all cancelled orders. I attach a list that leads from both reports to this number, step by step.</p><p>So that this does not happen again, I suggest that we write down one definition of "sales", and that every report uses it.</p>`, points: ['No one is blamed: two definitions', 'The one order that explains most of the difference', 'A third number, with what it contains', 'A definition for the future'] },
    { q: 'A colleague writes: "49% of the customer numbers are missing. The data are useless for a customer analysis." Answer in 70 to 130 words, with what you found out.', min: 45, answer: R`<p>The number is right, but the missing ones are not spread by chance. Almost all of these lines stand in a few very large invoices, with one piece per product and a line for website postage. It looks as if the system collects the orders of the website in one invoice. So "no number" probably means "private customer of the website".</p><p>For the business customers, the data are nearly complete. We can analyze them, if we say clearly that the website is not included. What we cannot do is speak about "all customers" or about an average order of the whole shop.</p><p>I will ask the IT department today whether my reading is right. If yes, I will add a column for the channel. Perhaps the website has its own list of orders that we can connect.</p>`, points: ['The holes have a pattern, with a finding', 'What can still be analyzed', 'What cannot be said', 'It is a guess that must be checked, and how'] },
    { q: 'The 3-sigma rule marks one order of £8,060 as an outlier. The intern has deleted it "to make the data clean". Write him 60 to 120 words.', min: 40, answer: R`<p>Please put the order back. The rule only says that it is far away from the others. It does not say that it is wrong.</p><p>I looked it up: the customer exists, the products and the prices are normal, only the quantities are large, and there is no cancellation. So it is a real order, and one of our best. If we delete it, the week loses 6% of its sales, and we do not see our most important customers.</p><p>For the average order you are right that one such order changes the number. Let us report the median, and list the three largest orders separately. And please never delete rows. Add a column "check" and write your reason there, so that everybody can follow it.</p>`, points: ['Far away is not the same as wrong', 'What was checked', 'What the deletion would cost', 'A better way: median, separate list, mark in place of deleting'] },
    { q: 'Write the report to the boss: "How much did we sell in this week?" 100 to 170 words. Use your numbers and the five parts.', min: 65, answer: R`<p>From 17 to 23 January we sold goods worth about £131,000 in 228 orders.</p><p>This number is without postage and bank charges (about £5,900), and cancelled orders are taken away. One cancelled order was unusually large: a customer ordered 74,215 jars for £77,000 and cancelled after 16 minutes. If you see a report with £215,000, this order is still in it.</p><p>About a quarter of the sales come from 25 very large invoices without a customer number. They are probably the collected orders of the website. The average order of the other customers is £479.</p><p>I am sure about the total within about 5%. The open questions, such as lines that appear twice, change less than one percent.</p><p>I suggest two things. The system should ask back when somebody orders more than 5,000 pieces. And the website orders should get their own mark, so that we can follow both channels.</p>`, points: ['The number with unit and period in the first sentence', 'What is included and what is not', 'One surprise', 'How sure you are', 'One or two proposals'] }],
  runs: [
    { files: 1, task: 'Take stock of the week. Set <code>no_customer</code> (lines without a customer number), <code>cancelled</code> (lines whose invoice starts with C) and <code>free</code> (lines with a price of 0).', start: LOAD + R`
print(w.shape)
print(w.dtypes)
print(w.sample(5, random_state=1))
print("total", round(w["value"].sum(), 2), " only positive", round(w.loc[w["quantity"] > 0, "value"].sum(), 2))

no_customer = 
cancelled = 
free = 
print(no_customer, cancelled, free)`, check: R`
assert no_customer == ${NOID}, "Count the empty cells of the column customer: .isna().sum()"
assert cancelled == ${BY_.cancel.length}, "The first letter of the invoice: w['invoice'].str.startswith('C').sum()"
assert free == ${ALL.filter(r => r.price === 0).length}, "Compare the price with 0, then add up True and False."`, hint: '<code>w["customer"].isna().sum()</code>, <code>w["invoice"].str.startswith("C").sum()</code>, <code>(w["price"] == 0).sum()</code>', answer: LOAD + R`
print(w.shape)
print(w.dtypes)
print(w.sample(5, random_state=1))
print("total", round(w["value"].sum(), 2), " only positive", round(w.loc[w["quantity"] > 0, "value"].sum(), 2))

no_customer = w["customer"].isna().sum()
cancelled = w["invoice"].str.startswith("C").sum()
free = (w["price"] == 0).sum()
print(no_customer, cancelled, free)`, done: 'Also look at <code>w["code"].value_counts()</code> and at the codes that do not start with a digit. The strange ones are the short ones.' },
    { files: 1, task: 'Write the four rules as a function. The first rule that fits decides. Then make a table with the number of lines and the value of each kind.', start: LOAD + R`
def kind(r):
    if r["invoice"].startswith("C"):
        return "cancel"
    # not a product: the code does not start with five digits -> "extra"

    # price 0 -> "stock"

    return "sale"

w["kind"] = w.apply(kind, axis=1)
table = w.groupby("kind")["value"].agg(["size", "sum"]).round(2)
print(table)
print("together", round(table["sum"].sum(), 2))`, check: R`
assert set(table.index) == {"cancel", "extra", "stock", "sale"}, "There should be four kinds: cancel, extra, stock and sale."
assert table.loc["extra", "size"] == ${BY_.extra.length}, "Rule 2: not r['code'][:5].isdigit()"
assert table.loc["stock", "size"] == ${BY_.stock.length}, "Rule 3: r['price'] == 0"
assert abs(table.loc["sale", "sum"] - ${SALE}) < .01`, hint: '<code>if not r["code"][:5].isdigit(): return "extra"</code>', answer: LOAD + KINDS + R`table = w.groupby("kind")["value"].agg(["size", "sum"]).round(2)
print(table)
print("together", round(table["sum"].sum(), 2))`, done: 'The last line must be the total from the beginning. If it is not, a row was lost or counted twice.' },
    { files: 1, task: 'Match cancellations with sales: same product, same customer, same quantity. Turn the sign of the cancelled quantity around, then join. Set <code>pairs</code>.', start: LOAD + KINDS + R`
sales = w[w["kind"] == "sale"]
back = w[(w["kind"] == "cancel") & w["customer"].notna()].copy()
back["quantity"] = -back["quantity"]

pairs = back.merge(sales, on=, suffixes=("_back", "_sale"))
pairs = pairs[pairs["time_sale"] < pairs["time_back"]]      # first sold, then cancelled
pairs = pairs.drop_duplicates(["invoice_back", "code"])

print(len(back), "cancelled lines,", len(pairs), "find their sale in this week")
print(pairs.sort_values("value_sale", ascending=False)[["invoice_sale", "invoice_back", "quantity", "value_sale"]].head(3))`, check: R`
assert set(["code", "customer", "quantity"]).issubset(pairs.columns), "Join on three columns: a list with code, customer and quantity."
assert pairs["value_sale"].max() > 77000, "The jars should be in the table."
assert len(pairs) < 40, "Too many pairs. Is the quantity part of the join?"`, hint: '<code>on=["code", "customer", "quantity"]</code>', answer: LOAD + KINDS + R`
sales = w[w["kind"] == "sale"]
back = w[(w["kind"] == "cancel") & w["customer"].notna()].copy()
back["quantity"] = -back["quantity"]

pairs = back.merge(sales, on=["code", "customer", "quantity"], suffixes=("_back", "_sale"))
pairs = pairs[pairs["time_sale"] < pairs["time_back"]]      # first sold, then cancelled
pairs = pairs.drop_duplicates(["invoice_back", "code"])

print(len(back), "cancelled lines,", len(pairs), "find their sale in this week")
print(pairs.sort_values("value_sale", ascending=False)[["invoice_sale", "invoice_back", "quantity", "value_sale"]].head(3))`, done: 'Most cancelled lines find no partner. Some customers send back only a part of the quantity, and most sales are older than this week.' },
    { files: 1, task: 'Test the theory "no number = website". Mark every invoice that contains a line with the code DOT. Set <code>share</code>: of the sale lines without a customer number, which part stands in such an invoice?', start: LOAD + KINDS + R`
web = set(w.loc[w["code"] == "DOT", "invoice"])
w["channel"] = np.where(w["invoice"].isin(web), "website", "other")

goods = w[(w["kind"] == "sale") & (w["quantity"] < 70000)]
print(pd.crosstab(goods["channel"], goods["customer"].isna()))

nobody = goods[goods["customer"].isna()]
share = 
print(round(share, 3))`, check: R`
assert abs(share - ${dotL / noL.length}) < 1e-6, "Look only at the lines in nobody. In which share of them is the channel 'website'?"`, hint: '<code>(nobody["channel"] == "website").mean()</code>', answer: LOAD + KINDS + R`
web = set(w.loc[w["code"] == "DOT", "invoice"])
w["channel"] = np.where(w["invoice"].isin(web), "website", "other")

goods = w[(w["kind"] == "sale") & (w["quantity"] < 70000)]
print(pd.crosstab(goods["channel"], goods["customer"].isna()))

nobody = goods[goods["customer"].isna()]
share = (nobody["channel"] == "website").mean()
print(round(share, 3))`, done: 'The other direction is just as important: does any website invoice have a customer number? The table shows it: none in this week.' },
    { task: 'Compare three ways to treat holes. The true data are known here, so you can see the mistake. Complete the fill with the average of the own group.', start: R`import numpy as np
import pandas as pd

rng = np.random.default_rng(2)
n = 10_000
far = rng.random(n) < 0.4
days = np.where(far, rng.normal(7, 1.5, n), rng.normal(2, 0.7, n))
lost = rng.random(n) < np.where(far, 0.7, 0.1)          # far forms get lost more often

d = pd.DataFrame({"far": far, "days": days})
d.loc[lost, "days"] = np.nan

observed = d["days"].dropna()
mean_fill = d["days"].fillna(d["days"].mean())
group_mean = d.groupby("far")["days"].transform("mean")   # for each row, the average of its group
group_fill = 

for name, x in [("truth", days), ("observed", observed), ("mean fill", mean_fill), ("group fill", group_fill)]:
    print(f"{name:11s} average {np.mean(x):5.2f}   sigma {np.std(x):5.2f}")`, check: R`
assert group_fill.isna().sum() == 0, "There are still holes. Use fillna with group_mean."
assert abs(group_fill.mean() - days.mean()) < .08, "The average should be close to the truth now."`, hint: '<code>d["days"].fillna(group_mean)</code>', answer: R`import numpy as np
import pandas as pd

rng = np.random.default_rng(2)
n = 10_000
far = rng.random(n) < 0.4
days = np.where(far, rng.normal(7, 1.5, n), rng.normal(2, 0.7, n))
lost = rng.random(n) < np.where(far, 0.7, 0.1)          # far forms get lost more often

d = pd.DataFrame({"far": far, "days": days})
d.loc[lost, "days"] = np.nan

observed = d["days"].dropna()
mean_fill = d["days"].fillna(d["days"].mean())
group_mean = d.groupby("far")["days"].transform("mean")   # for each row, the average of its group
group_fill = d["days"].fillna(group_mean)

for name, x in [("truth", days), ("observed", observed), ("mean fill", mean_fill), ("group fill", group_fill)]:
    print(f"{name:11s} average {np.mean(x):5.2f}   sigma {np.std(x):5.2f}")`, done: 'The group fill repairs the average. Its spread is still a little too small, because the filled values lie exactly on the averages of their groups. Now change the line with <code>lost</code>, so that slow deliveries get lost: <code>rng.random(n) &lt; np.where(days &gt; 7, 0.8, 0.1)</code>. No fill can repair that.' },
    { files: 1, task: 'Find the strange orders with median and MAD, on the logarithm. Set <code>low</code> and <code>high</code>, the two limits in pounds.', start: LOAD + KINDS + ORDERS + R`
def limits(x, k=3):
    middle = x.median()
    mad = 1.4826 * (x - middle).abs().median()
    return middle - k * mad, middle + k * mad

print("normal scale:", limits(orders["value"]))

low_log, high_log = limits(np.log10(orders["value"]))
low = 
high = 
print("logarithm:   ", round(low, 2), round(high, 2))

print(orders[orders["value"] > high])
print(len(orders[orders["value"] < low]), "very small orders")`, check: R`
assert abs(high - ${HI}) < 1 and abs(low - ${LO}) < .1, "Go back from the logarithm with a power of 10: 10 ** low_log."`, hint: '<code>low = 10 ** low_log</code> and <code>high = 10 ** high_log</code>', answer: LOAD + KINDS + ORDERS + R`
def limits(x, k=3):
    middle = x.median()
    mad = 1.4826 * (x - middle).abs().median()
    return middle - k * mad, middle + k * mad

print("normal scale:", limits(orders["value"]))

low_log, high_log = limits(np.log10(orders["value"]))
low = 10 ** low_log
high = 10 ** high_log
print("logarithm:   ", round(low, 2), round(high, 2))

print(orders[orders["value"] > high])
print(len(orders[orders["value"] < low]), "very small orders")`, done: 'On the normal scale the lower limit is negative. A limit that no order can ever cross is a sign of the wrong scale.' },
    { files: 1, task: 'Draw the sales of the eight largest countries outside the United Kingdom, as horizontal bars, the largest on top. Give the chart a title that says what was left out, and write the unit on the axis.', start: LOAD + KINDS + R`import matplotlib.pyplot as plt

goods = w[(w["kind"] == "sale") & (w["quantity"] < 70000)]
by_country = goods.groupby("country")["value"].sum()
others = by_country.drop("United Kingdom").nlargest(8)
print(others.round(0))

fig, ax = plt.subplots(figsize=(7, 4))
bars = others.sort_values()              # barh draws from the bottom to the top
ax.barh(bars.index, bars.values)
# write the title and the label of the x axis here

plt.show()`, check: R`
import matplotlib.pyplot as plt
a = plt.gcf().axes[0]
assert len(a.patches) == 8, "There should be eight bars."
assert a.patches[-1].get_width() == max(p.get_width() for p in a.patches), "The largest country should be on top. Sort the values before you draw."
assert a.get_title(), "The title is missing: ax.set_title(...)"
assert "kingdom" in a.get_title().lower() or "uk" in a.get_title().lower().replace(".", "").split() or "without" in a.get_title().lower(), "Say in the title that the United Kingdom is left out."
assert a.get_xlabel(), "The unit is missing: ax.set_xlabel(...)"`, hint: '<code>ax.set_title("The Netherlands are the largest market outside the United Kingdom")</code> and <code>ax.set_xlabel("Sales in pounds, 17 to 23 January 2011")</code>', answer: LOAD + KINDS + R`import matplotlib.pyplot as plt

goods = w[(w["kind"] == "sale") & (w["quantity"] < 70000)]
by_country = goods.groupby("country")["value"].sum()
others = by_country.drop("United Kingdom").nlargest(8)
print(others.round(0))

fig, ax = plt.subplots(figsize=(7, 4))
bars = others.sort_values()              # barh draws from the bottom to the top
ax.barh(bars.index, bars.values)
ax.set_title("The Netherlands are the largest market outside the United Kingdom")
ax.set_xlabel("Sales in pounds, 17 to 23 January 2011")

plt.show()`, done: 'Is it a large market, or one large customer? Look at <code>goods[goods["country"] == "Netherlands"]["customer"].nunique()</code> before you send a salesman.' },
    { files: 1, task: 'Repair the chart of your colleague: start at zero, days in the right order, one color, a title that is a sentence, and the unit on the axis.', start: LOAD + KINDS + R`import matplotlib.pyplot as plt

goods = w[(w["kind"] == "sale") & (w["quantity"] < 70000)]
sales = goods.groupby(goods["time"].dt.day_name())["value"].sum()     # groupby sorts by the alphabet
print(sales.round(0))
days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Sunday"]

fig, ax = plt.subplots(figsize=(7, 4))
ax.bar(sales.index, sales.values, color=["red", "blue", "green", "orange", "purple", "brown"])
ax.set_ylim(9000, 32000)
ax.set_title("Chart 1")
plt.show()`, check: R`
import matplotlib.pyplot as plt
a = plt.gcf().axes[0]
names = [t.get_text() for t in a.get_xticklabels()]
assert names[:2] == ["Monday", "Tuesday"], "The days are not in the right order: sales = sales.loc[days]"
assert a.get_ylim()[0] == 0, "The axis must start at 0. Delete the line with set_ylim, or write set_ylim(0, ...)."
assert len({tuple(p.get_facecolor()) for p in a.patches}) <= 2, "Use one color for all bars, and perhaps a second one for the bar that you talk about."
assert len(a.get_title()) > 15 and a.get_title() != "Chart 1", "Write a title that is a sentence."
assert a.get_ylabel(), "The unit is missing: ax.set_ylabel(...)"`, hint: '<code>sales = sales.loc[days]</code> puts the rows in your order. For one loud bar: <code>color=["lightgray"] * 4 + ["teal"] + ["lightgray"]</code>.', answer: LOAD + KINDS + R`import matplotlib.pyplot as plt

goods = w[(w["kind"] == "sale") & (w["quantity"] < 70000)]
sales = goods.groupby(goods["time"].dt.day_name())["value"].sum()     # groupby sorts by the alphabet
print(sales.round(0))
days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Sunday"]
sales = sales.loc[days]

fig, ax = plt.subplots(figsize=(7, 4))
ax.bar(sales.index, sales.values, color=["lightgray"] * 4 + ["teal"] + ["lightgray"])
ax.set_ylim(0)
ax.set_title("Friday was the strongest day, Monday came second")
ax.set_ylabel("Sales in pounds")
plt.show()`, done: 'There is no Saturday. Is it a hole, or was the shop closed? Look at the other weeks of the year before you write a sentence about it. In this shop, no Saturday has any line.' },
    { files: 1, task: 'Build the cleaning as a program with a log. Complete <code>step</code>, so that it writes down name, rows and value of what is <b>removed</b>, and returns what is kept.', start: LOAD + R`
log = []

def step(data, remove, name):
    """remove is a column of True and False. Removes these rows and writes a line into the log."""
    gone = data[remove]
    log.append((name, len(gone), round(gone["value"].sum(), 2)))
    return 

raw_rows, raw_value = len(w), w["value"].sum()

data = step(w, ~w["code"].str[:5].str.isdigit(), "postage, charges, manual entries")
data = step(data, data["price"] == 0, "corrections of the stock")
data = step(data, data["quantity"].abs() > 70000, "the jars, ordered and cancelled")

for line in log:
    print(line)
print("kept:", len(data), "rows,", round(data["value"].sum(), 2), "pounds")

# nothing may get lost
assert len(data) + sum(l[1] for l in log) == raw_rows
assert abs(data["value"].sum() + sum(l[2] for l in log) - raw_value) < 0.05`, check: R`
assert abs(data["value"].sum() - ${REAL}) < .05, "step must return the rows that are not removed: data[~remove]"
assert [l[1] for l in log][1:] == [${ALL.filter(r => /^\d{5}/.test(r.code) && r.price === 0).length}, 2]`, hint: '<code>return data[~remove]</code>', answer: LOAD + R`
log = []

def step(data, remove, name):
    """remove is a column of True and False. Removes these rows and writes a line into the log."""
    gone = data[remove]
    log.append((name, len(gone), round(gone["value"].sum(), 2)))
    return data[~remove]

raw_rows, raw_value = len(w), w["value"].sum()

data = step(w, ~w["code"].str[:5].str.isdigit(), "postage, charges, manual entries")
data = step(data, data["price"] == 0, "corrections of the stock")
data = step(data, data["quantity"].abs() > 70000, "the jars, ordered and cancelled")

for line in log:
    print(line)
print("kept:", len(data), "rows,", round(data["value"].sum(), 2), "pounds")

# nothing may get lost
assert len(data) + sum(l[1] for l in log) == raw_rows
assert abs(data["value"].sum() + sum(l[2] for l in log) - raw_value) < 0.05`, done: 'The cancellations of goods stay in the data, so they are subtracted by themselves. This is the number of the report.' }],
  drills: [
    { s: 'From gross to net', make: r => { const a = r.int(200, 900) * 100, b = r.int(10, 90) * 100, c = r.int(5, 60) * 100, d = r.int(1, 30) * 100, o = r.int(1, 9) * 100, k = r.int(0, 1), v = a - b - c - (k ? d : 0); return { q: `All positive lines: £${fmt(a)}. In this sum: £${fmt(b)} postage, and £${fmt(c)} of an order that was cancelled later in the same week. Its cancellation is a separate negative line. There are also cancellations of older orders, £${fmt(d)}. How much did the shop sell in goods, ${k ? 'if cancellations of older orders are subtracted' : 'if only orders of this week count'}? In pounds.`, num: v, tol: .6, hint: 'Take each amount away once.', steps: [`Without postage: $${a} - ${b} = ${a - b}$`, `Without the cancelled order: $${a - b} - ${c} = ${a - b - c}$`].concat(k ? `Without older cancellations: $${a - b - c} - ${d} = ${v}$` : [`The older cancellations do not count here: ${v}`]) }; } },
    { s: 'The power of one wrong line', make: r => { const n = r.int(4, 40) * 5, m = r.int(3, 30), w = r.int(5, 90) * 100, k = r.int(0, 1), t = (n * m + w) / (n + 1); return k ? { q: `${n + 1} lines have an average of ${plain(t, 2)}. One of them is wrong: ${fmt(w)}. What is the average of the other ${n}? One decimal.`, num: ((n + 1) * Math.round(t * 100) / 100 - w) / n, tol: .06, hint: 'Go back to the sum.', steps: [`Sum: $${n + 1} \\times ${plain(t, 2)} = ${plain((n + 1) * Math.round(t * 100) / 100, 1)}$`, `$(${plain((n + 1) * Math.round(t * 100) / 100, 1)} - ${w}) / ${n} = ${plain(((n + 1) * Math.round(t * 100) / 100 - w) / n, 1)}$`] } : { q: `${n} lines have an average quantity of ${m}. A wrong line with ${fmt(w)} is added. What is the average now? One decimal.`, num: t, tol: .06, hint: 'New sum divided by the new number of lines.', steps: [`$(${n} \\cdot ${m} + ${w}) / ${n + 1} = ${n * m + w} / ${n + 1} = ${plain(t, 1)}$`] }; } },
    { s: 'How many rows are complete?', make: r => { const n = r.int(2, 20) * 500, c = r.int(3, 12), p = r.pick([1, 2, 3, 5, 8]), v = n * (1 - p / 100) ** c; return { q: `A table has ${fmt(n)} rows and ${c} columns. In each column, ${p}% of the cells are empty, independent of the other columns. How many rows are left after <code>dropna()</code>, about? Round to whole rows.`, num: v, tol: Math.max(.6, v * .004), hint: 'A row survives only if all of its cells are filled. T4: multiply.', steps: [`One row survives with $${plain(1 - p / 100, 2)}^{${c}} = ${plain((1 - p / 100) ** c, 4)}$`, `$${n} \\times ${plain((1 - p / 100) ** c, 4)} \\approx ${plain(v, 0)}$. So ${plain((1 - (1 - p / 100) ** c) * 100, 0)}% of the rows are lost.`] }; } },
    { s: 'The average of all', make: r => { const p = r.int(1, 12) * 5, o = r.int(10, 80) / 10, m = o + r.int(5, 60) / 10 * r.pick([1, 1, -1]) , mm = Math.max(.5, m), v = (1 - p / 100) * o + p / 100 * mm; return { q: `${p}% of the delivery times are missing. The observed average is ${plain(o, 1)} days. Later you learn that the missing ones have an average of ${plain(mm, 1)} days. What is the average of all? Two decimals.`, num: v, tol: .006, hint: 'A weighted average.', steps: [`$${plain(1 - p / 100, 2)} \\cdot ${plain(o, 1)} + ${plain(p / 100, 2)} \\cdot ${plain(mm, 1)} = ${plain(v, 2)}$`] }; } },
    { s: 'How large is the mistake?', make: r => { const p = r.int(2, 50), o = r.int(20, 90), m = o + r.int(5, 60) * r.pick([1, -1]), mm = Math.max(1, m), v = p / 100 * (o - mm); return { q: `Observed average: ${o}. Average of the missing values: ${mm}. Share of the holes: ${p}%. By how much is the observed average wrong (observed minus true)? One decimal, with the sign.`, num: v, tol: .06, hint: '$p\\,(\\bar{o} - \\bar{m})$', steps: [`$${plain(p / 100, 2)} \\times (${o} - ${mm}) = ${plain(v, 1)}$. The observed average is too ${v > 0 ? 'high' : 'low'}.`] }; } },
    { s: 'What must the missing ones be?', make: r => { const p = r.int(1, 8) * 5, o = r.int(70, 98), t = r.int(60, 95), v = (t - (1 - p / 100) * o) / (p / 100); return { q: `${100 - p}% of the deliveries have an entry, and of these ${o}% are on time. How many percent of the ${p}% without an entry must be on time, so that the total is exactly ${t}%? One decimal. (Below 0 or above 100 means: impossible.)`, num: v, tol: .06, hint: `Solve $${plain(1 - p / 100, 2)} \\cdot ${o} + ${plain(p / 100, 2)} \\cdot x = ${t}$.`, steps: [`$${plain(p / 100, 2)}\\,x = ${t} - ${plain((1 - p / 100) * o, 2)} = ${plain(t - (1 - p / 100) * o, 2)}$`, `$x = ${plain(v, 1)}$. ${v > 100 ? 'Impossible: the total is below ' + t + '% in every case.' : v < 0 ? 'Impossible: the total is above ' + t + '% in every case.' : 'Is this likely? Compare it with the known ' + o + '%.'}`] }; } },
    { s: 'The spread after filling', make: r => { const p = r.pick([5, 10, 19, 20, 25, 30, 36, 40, 51, 64]), s = r.int(5, 90), v = s * Math.sqrt(1 - p / 100); return { q: `${p}% of the values are filled with the average. The observed values had $\\sigma = ${s}$. What is $\\sigma$ after filling? One decimal.`, num: v, tol: .06, hint: 'The variance shrinks by the share of the holes.', steps: [`$${s}\\sqrt{1 - ${plain(p / 100, 2)}} = ${s} \\cdot ${plain(Math.sqrt(1 - p / 100), 3)} = ${plain(v, 1)}$`] }; } },
    { s: 'Repair the mix', make: r => { const A = r.int(2, 9) * 100, B = r.int(2, 9) * 100, a = r.int(1, 9), b = a + r.int(1, 9), v = (A * a + B * b) / (A + B), pa = r.int(6, 10) * 10, pb = r.int(1, 5) * 10; return { q: `There are ${A} near and ${B} far deliveries. An entry exists for ${pa}% of the near ones (average ${a} days) and for ${pb}% of the far ones (average ${b} days). Inside each group the holes are pure chance. What is the best estimate for the average of all? Two decimals.`, num: v, tol: .006, hint: 'Use the true numbers of deliveries as weights, not the numbers of entries.', steps: [`$(${A} \\cdot ${a} + ${B} \\cdot ${b}) / ${A + B} = ${plain(v, 2)}$`, `The simple average of the entries would be ${plain((A * pa * a + B * pb * b) / (A * pa + B * pb), 2)}.`] }; } },
    { s: 'Best case, worst case', make: r => { const n = r.int(2, 20) * 50, u = Math.round(n * r.int(2, 20) / 100), g = Math.round((n - u) * r.int(70, 97) / 100), k = r.int(0, 1), v = (g + (k ? u : 0)) / n * 100; return { q: `Of ${n} orders, ${g} are complete, ${n - u - g} are not, and for ${u} nobody knows. What is the ${k ? 'highest' : 'lowest'} possible share of complete orders? In percent, one decimal.`, num: v, tol: .06, hint: k ? 'All unknown ones are complete.' : 'None of the unknown ones is complete.', steps: [`$${k ? `(${g} + ${u})` : g} / ${n} = ${plain(v, 1)}\\%$`, `The range is ${plain(u / n * 100, 1)} points wide, the share of the unknown ones.`] }; } },
    { s: 'How many may fail?', make: r => { const n = r.int(4, 20) * 50, t = r.pick([85, 90, 95]), u = Math.round(n * r.int(5, 20) / 100), need = Math.ceil(n * t / 100 - 1e-9), g = need - r.int(Math.max(1, need - (n - u - 1)), u - 1), v = u - (need - g); return { q: `A contract asks for ${t}% on time. Of ${n} deliveries, ${g} were on time and ${n - g - u} late. For ${u} the entry is missing. How many of the ${u} may be late at most, so that the contract is still kept?`, num: v, tol: .1, hint: `How many must be on time in total?`, steps: [`Needed: $${plain(t / 100, 2)} \\times ${n} = ${plain(n * t / 100, 1)}$, so at least ${need}`, `Still missing: $${need} - ${g} = ${need - g}$ of the ${u}`, `Late at most: $${u} - ${need - g} = ${v}$`] }; } },
    { s: 'The largest possible distance', make: r => { const n = r.int(4, 60), v = maxz(n); return { q: `How many standard deviations can one of ${n} values lie away from their average at most? Two decimals.`, num: v, tol: .006, hint: '$(n - 1)/\\sqrt{n}$', steps: [`$${n - 1}/\\sqrt{${n}} = ${plain(v, 2)}$. ${v < 3 ? 'The rule "more than 3" can never find anything here.' : 'The rule can work, but only for extreme values.'}`] }; } },
    { s: 'Median absolute deviation', make: r => { const m = r.int(10, 60), a = Array.from({ length: 3 }, () => r.int(0, 7)), b = [r.int(0, 7), r.int(0, 7), r.int(20, 90)], x = [m, ...a.map(v => m - v), ...b.map(v => m + v)], D = x.map(v => Math.abs(v - m)).sort((p, q) => p - q), o = [...x].map((v, i) => [(i * 5 + 3) % 7, v]).sort((p, q) => p[0] - q[0]).map(v => v[1]); return { q: `${o.join(', ')}. What is the median of the distances from the median? (Without the factor 1.4826.)`, num: D[3], tol: .01, hint: 'First sort the values and find the median.', steps: [`Sorted: ${[...x].sort((p, q) => p - q).join(', ')}. Median ${m}`, `Distances, sorted: ${D.join(', ')}. The middle one is ${D[3]}`] }; } },
    { s: 'The limit from median and MAD', make: r => { const m = r.int(20, 200), d = r.int(2, 30), k = r.pick([2.5, 3]), v = m + k * 1.4826 * d; return { q: `The median is ${m}. The median of the distances from it is ${d}. Where is the upper limit with ${k} MAD, if you use the factor 1.4826? One decimal.`, num: v, tol: .06, hint: `$${m} + ${k} \\times 1.4826 \\times ${d}$`, steps: [`$1.4826 \\times ${d} = ${plain(1.4826 * d, 2)}$`, `$${m} + ${k} \\times ${plain(1.4826 * d, 2)} = ${plain(v, 1)}$`] }; } },
    { s: 'Limits on the logarithm', make: r => { const m = r.pick([1, 1.5, 2, 2.5, 3]), s = r.pick([.1, .2, .25, .3, .4, .5]), v = 10 ** (m + 3 * s); return { q: `The logarithms (base 10) of the order values have the median ${m} and a MAD of ${s} (factor included). What is the upper limit with 3 MAD, in pounds? Round to whole pounds.`, num: v, tol: Math.max(.6, v * .004), hint: 'First the limit on the logarithm, then a power of 10.', steps: [`$${m} + 3 \\times ${s} = ${plain(m + 3 * s, 2)}$`, `$10^{${plain(m + 3 * s, 2)}} = ${plain(v, 0)}$`] }; } },
    { s: 'What is strange here?', make: r => { const m = r.int(30, 90), s = r.int(3, 12), z = r.pick([-4, -2.5, -1.5, 1, 2, 2.8, 3.2, 3.5, 5]), x = Math.round(m + z * s), v = (x - m) / s; return { q: `Average ${m}, standard deviation ${s}. How many standard deviations is the value ${x} away? Two decimals, with the sign.`, num: v, tol: .006, hint: '(value − average) / standard deviation', steps: [`$(${x} - ${m})/${s} = ${plain(v, 2)}$. ${Math.abs(v) > 3 ? 'Beyond 3: look at it.' : 'Inside the usual limits. This does not prove that it is right.'}`] }; } },
    { s: 'Width of the bins', make: r => { const a = r.int(0, 20) * 10, k = r.pick([5, 8, 10, 12, 20]), w = r.pick([2, 5, 10, 20, 25, 50]), x = a + r.int(0, k - 1) * w + r.int(1, w - 1 || 1), v = Math.floor((x - a) / w) + 1; return { q: `A histogram goes from ${a} to ${a + k * w} with ${k} bins of equal width. In which bin is the value ${x}? (The first one is number 1.)`, num: v, tol: .1, hint: 'First the width of one bin.', steps: [`Width: $${k * w}/${k} = ${w}$`, `$(${x} - ${a})/${w} = ${plain((x - a) / w, 2)}$, so it is in bin ${v}`] }; } },
    { s: 'Circles that are too large', make: r => { const a = r.int(2, 20) * 10, f = r.pick([2, 3, 4, 5, 9]), R0 = r.int(5, 20), k = r.int(0, 1), v = k ? R0 * Math.sqrt(f) : f * f; return { q: k ? `A value of ${a} is drawn as a circle with a radius of ${R0} mm. The area should show the value. What radius does the value ${a * f} need? One decimal.` : `A value is ${f} times as large as another one. By mistake, the program makes the <b>radius</b> ${f} times as large. How many times as large does the circle look (area)?`, num: v, tol: .06, hint: 'The area grows with the square of the radius.', steps: [k ? `The area must be ${f} times as large, so the radius $\\sqrt{${f}}$ times: $${R0}\\sqrt{${f}} = ${plain(v, 1)}$` : `$${f}^2 = ${f * f}$. The chart exaggerates by a factor of ${f}.`] }; } },
    { s: 'Shares of a pie', make: r => { const n = r.int(3, 40) * 10, a = r.int(1, n - 1), v = a / n * 360; return { q: `${a} of ${n} complaints are about late deliveries. How many degrees does this part have in a pie? One decimal.`, num: v, tol: .06, hint: 'The whole pie has 360 degrees.', steps: [`$${a}/${n} \\times 360 = ${plain(v, 1)}$ degrees. As a percentage: ${plain(a / n * 100, 1)}%, which is easier to read.`] }; } },
    { s: 'How much does the axis lie?', make: r => { const a = r.int(20, 90), b = a + r.int(1, 12), s = a - r.int(1, Math.min(15, a - 1)), v = (b - s) / (a - s); return { q: `Two bars show ${a} and ${b}. The axis starts at ${s}. How many times as long as the first bar is the second one? Two decimals.`, num: v, tol: .006, hint: 'Take the start of the axis away from both.', steps: [`$(${b} - ${s})/(${a} - ${s}) = ${b - s}/${a - s} = ${plain(v, 2)}$`, `In truth: $${b}/${a} = ${plain(b / a, 2)}$`] }; } },
    { s: 'Halfway on a logarithmic axis', make: r => { const a = r.pick([1, 2, 4, 5, 9, 10, 20, 25]), f = r.int(2, 12), b = a * f * f; return { q: `On a logarithmic axis, which value lies exactly in the middle between ${a} and ${fmt(b)}?`, num: a * f, tol: .1, hint: 'Equal distance means equal factor.', steps: [`$\\sqrt{${a} \\cdot ${b}} = \\sqrt{${a * b}} = ${a * f}$`, `Check: from ${a} to ${a * f} is a factor of ${f}, and from ${a * f} to ${fmt(b)} too.`] }; } },
    { s: 'Index with a base of 100', make: r => { const a = r.int(4, 90) * 10, b = Math.round(a * r.int(60, 190) / 100), v = b / a * 100, k = r.int(0, 1), w = Math.round(v * 10) / 10; return k ? { q: `The index of a product started at 100 and is now ${plain(w, 1)}. At the start, ${a} pieces were sold. How many are sold now? Round to whole pieces.`, num: w * a / 100, tol: .6, hint: 'The index is a percentage of the start.', steps: [`$${plain(w, 1)}/100 \\times ${a} = ${plain(w * a / 100, 0)}$`] } : { q: `Sales went from ${a} to ${b}. What is the index now, if the start is 100? One decimal.`, num: v, tol: .06, hint: 'Now divided by start, times 100.', steps: [`$${b}/${a} \\times 100 = ${plain(v, 1)}$`] }; } },
    { s: 'Do the rows add up?', make: r => { const n = r.int(20, 90) * 100, a = r.int(10, 400), b = r.int(10, 400), o = r.int(1, 9) * 10, k = n - a - b + o; return { q: `The raw file has ${fmt(n)} rows. Rule 1 fits ${a} rows, rule 2 fits ${b} rows, and ${o} rows fit both rules. Each row is removed only once. How many rows are left?`, num: k, tol: .1, hint: 'T4: do not count the rows with both twice.', steps: [`Removed: $${a} + ${b} - ${o} = ${a + b - o}$`, `$${n} - ${a + b - o} = ${k}$`] }; } },
    { s: 'Limits for a share', make: r => { const p = r.pick([2, 5, 10, 20, 25, 40]), n = r.pick([100, 225, 400, 900, 1600, 2500]), s = Math.sqrt(p * (100 - p) / n), k = r.int(0, 1), v = k ? p + 3 * s : s; return { q: `Usually ${p}% of the lines have a fault. Today's file has ${fmt(n)} lines. What is ${k ? 'the upper limit with three standard deviations' : 'the standard deviation of the share'}? In percentage points, two decimals.`, num: v, tol: .006, hint: '$\\sqrt{p\\,(1 - p)/n}$', steps: [`$\\sqrt{${p / 100} \\cdot ${plain(1 - p / 100, 2)} / ${n}} = ${plain(s / 100, 4)}$, so ${plain(s, 2)} points`].concat(k ? `$${p} + 3 \\times ${plain(s, 2)} = ${plain(v, 2)}\\%$` : []) }; } },
    { s: 'Does the choice matter?', make: r => { const a = r.int(200, 900) * 100, b = Math.round(a * (1 + r.pick([-.3, -.12, -.04, -.01, .01, .03, .08, .25])) / 10) * 10, v = (b / a - 1) * 100; return { q: `With our rules the sales are ${fmt(a)}. With another rule for duplicates they are ${fmt(b)}. How large is the difference, in percent of our number? One decimal, with the sign.`, num: v, tol: .06, hint: 'New divided by old, minus 1.', steps: [`$${b}/${a} - 1 = ${plain(v, 1)}\\%$. ${Math.abs(v) < 5 ? 'Write one sentence about it and go on.' : 'This choice needs a good reason.'}`] }; } }],
  quiz: [
    { q: 'What is the first question about a new file, before any repair?', opts: [['What does one row stand for?', 'Without this you cannot know what to add up, or what a fault is.'], ['Which rows are outliers?', 'You cannot say what is strange before you know what is normal.'], ['How can I remove all empty cells?', 'Perhaps the empty cells are the most important information.']] },
    { q: 'An order is cancelled on the next day. You want to forecast the demand of the product. What do you do with the two lines?', opts: [['Remove both', 'The customer did not need the goods. For the forecast, the order never happened.'], ['Keep both, because the sum is zero', 'The sum is right, but the average line, the spread and the largest order are not.'], ['Remove only the cancellation', 'Then a demand stays in the data that did not exist.']] },
    { q: 'Late drivers often forget to enter their arrival time. Which statement is right?', opts: [['The average delay in the file is too low, and more data do not help', 'What is missing is worse than what you see. The mistake depends on the share and on the difference, not on the number of rows.'], ['With enough rows, the average becomes right', 'It becomes more stable, around the wrong value.'], ['The average delay in the file is too high', 'The late ones are missing, so it is too low.']] },
    { q: '10% of the values are missing. The observed average is 50, the missing ones have 70. What is the true average?', num: 52, tol: .01, hint: '$0.9 \\cdot 50 + 0.1 \\cdot 70$', why: '$45 + 7 = 52$.' },
    { q: 'You fill 36% of the values with the average. By how many percent does the standard deviation shrink?', num: 20, tol: .1, hint: '$\\sqrt{1 - 0.36}$', why: '$\\sqrt{0.64} = 0.8$, so 20% less.' },
    { q: 'The sales of one Wednesday are missing. The shop was open. Which repair is the worst?', opts: [['Write 0', 'It says that nothing was sold. Every average falls, and the forecast too.'], ['Leave the day out and say so', 'Often the best way.'], ['Fill it with the average of the other Wednesdays, and mark it', 'A fair estimate, as long as it is marked.']] },
    { q: 'Eight pallets were weighed. One value is wrong by a factor of 1,000. Will the rule "more than 3 standard deviations" find it?', opts: [['No. With 8 values, the distance cannot be more than 2.5', '$7/\\sqrt{8} = 2.47$. The wrong value makes the standard deviation large.'], ['Yes, because the value is a thousand times too large', 'The size does not help. The limit grows with the mistake.'], ['It depends on the other seven values', 'The proof holds for all values.']] },
    { q: 'Values: 20, 21, 22, 23, 80. What is the median of the distances from the median?', num: 1, tol: .01, hint: 'The median is 22.', why: 'Distances 2, 1, 0, 1, 58. Sorted 0, 1, 1, 2, 58. The middle one is 1.' },
    { q: 'When may you delete an outlier?', opts: [['When you know that the value is wrong and cannot be corrected', 'And you write down that you did it.'], ['When the result is easier to explain without it', 'This is the way to every wrong result.'], ['Always, because it disturbs the average', 'Then use the median. The value stays.']] },
    { q: 'You want to show how the number of orders changed over 24 months. What do you draw?', opts: [['A line', 'Time from left to right. The slope shows the change.'], ['A pie with 24 parts', 'Nobody can compare 24 angles.'], ['Sorted bars, the largest month first', 'Sorting destroys the time.']] },
    { q: 'Bars of 50 and 55 on an axis that starts at 45. How many times as long is the second bar?', num: 2, tol: .01, hint: '$(55 - 45)/(50 - 45)$', why: '$10/5 = 2$. In truth it is 10% more.' },
    { q: 'What does a logbook of the cleaning contain?', opts: [['Each rule, with the rows and the value that it removed', 'Then everybody can follow the way from the raw file to the result.'], ['The names of all colleagues who opened the file', 'Interesting for security, not for the number.'], ['Only the final result', 'Then nobody can check it.']] },
    { q: 'Of 1,000 deliveries, 880 were on time, 40 late, 80 unknown. The contract asks for 90%. What can you say?', opts: [['The data cannot decide it: the true share lies between 88% and 96%', '20 of the 80 unknown ones must be on time. This is likely, but not certain.'], ['The contract is kept, because $880/920 = 95.7\\%$', 'Only if the unknown ones are like the known ones.'], ['The contract is broken, because $880/1000 = 88\\%$', 'Only if all 80 were late.']] }],
  handoff: ['s4', 'You can now take a real file apart, defend every step, and show the result without a trick. The next lesson, S4, goes to the shelf: why companies keep stock at all, what it costs, and why the number in the computer is often not the number on the shelf.'],
  figs: {
    bridge(b) { figure(b, 'From one total to another', 'Decide what counts as a sale of goods.'); const on = { extra: false, jar: false, old: false, dup: false }, NAME = { extra: ['Postage and charges', tot(BY_.extra)], jar: ['Jars, cancelled after 16 minutes', jar], old: ['Other cancelled goods', cGoods - jar], dup: ['Exact copies', tot(DUP)] }, o = el('<div></div>'), say = el('<p class="say" role="status"></p>'), ctl = el('<div class="ctl"></div>'); const base = SALE + tot(BY_.extra), go = () => { let v = base; const rows = [['Orders of the week', base, 'teal']]; for (const k in on) if (on[k]) { v -= NAME[k][1]; rows.push([`− ${NAME[k][0]}`, NAME[k][1], 'hot', k]); } rows.push(['What you report', v, 'navy']); flow(o, hbars(rows, base * 1.16)); say.innerHTML = `You report <b>£${fmt(v)}</b>.${Object.values(on).every(Boolean) ? ' Four decisions, and each one has a reason that you can say aloud.' : ''}`; }; for (const k in on) { const x = el(`<button type="button" aria-pressed="false">Take out: ${NAME[k][0].toLowerCase()}</button>`); x.className = 'tog'; x.onclick = () => { on[k] = !on[k]; x.setAttribute('aria-pressed', on[k]); go(); }; ctl.append(x); } b.append(o, ctl, say); go(); },
    holes(b) { figure(b, '240 deliveries, some without a time', 'Each dot is a delivery, placed by its days. Hollow dots are lost: you would not see them.'); let k = 'mcar'; const N = { mcar: 'Pure chance', mar: 'Far tours', mnar: 'Slow tours' }, say = el('<p class="say" role="status"></p>'), H = x => x.u < LOST[k](x), draw = plot(b, 210, w => { const X = v => 14 + v / 11 * (w - 28); return [['Near', 0, 58], ['Far', 1, 138]].map(([n, f, y]) => `<text x="14" y="${y - 38}">${n}</text>` + DEL.filter(x => x.far === f).map((x, i) => `<circle data-k="${f}-${i}" cx="${X(x.d)}" cy="${y + (i * 37 % 41) - 20}" r="4.5" fill="${H(x) ? 'transparent' : 'var(--teal)'}" stroke="${H(x) ? 'var(--hot)' : 'none'}" stroke-width="1.6"/>`).join('')).join('') + [0, 2, 4, 6, 8, 10].map(v => `<text x="${X(v)}" y="196" text-anchor="middle">${v}</text>`).join('') ; }, 'Delivery times with holes'); b.append(legend([['Written down', 'var(--teal)'], ['Lost', 'var(--hot)']])); const go = () => { draw(); const S = seen(k), a = mean(DEL.map(x => x.d)), o = mean(S.map(x => x.d)), g = [0, 1].map(f => mean(S.filter(x => x.far === f).map(x => x.d))), t = [0, 1].map(f => mean(DEL.filter(x => x.far === f).map(x => x.d))); say.innerHTML = `True average: ${fmt(a, 2)} days. What you see: <b>${fmt(o, 2)}</b>. Inside the groups you see ${fmt(g[0], 1)} and ${fmt(g[1], 1)}, in truth ${fmt(t[0], 1)} and ${fmt(t[1], 1)}.`; }; controls(b, seg('What gets lost', Object.entries(N), k, v => { k = v; go(); })); b.append(say); go(); },
    fill(b) { figure(b, 'Fill the holes with the average', 'Weekly demand of 50 weeks. The filled weeks are red.'); let p = 36; const r = Model.rng(12), V = Array.from({ length: 50 }, () => Math.max(0, Math.round(100 + 30 * Model.normal(r)))), order = V.map((_, i) => [r(), i]).sort((a, z) => a[0] - z[0]).map(x => x[1]), say = el('<p class="say"></p>'), cut = () => new Set(order.slice(0, Math.round(p / 2))), get = () => { const c = cut(), o = mean(V.filter((_, i) => !c.has(i))); return V.map((v, i) => c.has(i) ? o : v); }, draw = plot(b, 210, w => { const c = cut(), x = get(), X = i => 44 + i / 49 * (w - 60), Y = v => 186 - v / 190 * 170; return [0, 50, 100, 150].map(v => `<path d="M44 ${Y(v)}H${w - 12}" stroke="var(--line)"/><text x="38" y="${Y(v) + 5}" text-anchor="end">${v}</text>`).join('') + x.map((v, i) => `<circle data-k="c${i}" cx="${X(i)}" cy="${Y(v)}" r="5" fill="var(--${c.has(i) ? 'hot' : 'teal'})"/>`).join(''); }, 'Weekly demand with filled values'); const go = () => { draw(); const c = cut(), O = V.filter((_, i) => !c.has(i)), pv = a => Stat.psd(a); say.innerHTML = `Average ${fmt(mean(get()), 1)}. Standard deviation of the observed weeks ${fmt(pv(O), 1)}, after filling <b>${fmt(pv(get()), 1)}</b>, that is ${pc(pv(get()) / pv(O))}. The formula says $\\sqrt{}$ of ${fmt(1 - c.size / 50, 2)}: ${pc(Math.sqrt(1 - c.size / 50))}.`.replace('$\\sqrt{}$ of', 'the root of'); }; controls(b, range('Share of filled weeks', { min: 0, max: 80, step: 2, value: p, show: v => v + '%' }, v => { p = v; go(); })); b.append(say); go(); },
    mask(b) { figure(b, 'Push one value away', 'All other values lie between 40 and 60.'); let n = 10, d = 4; const say = el('<p class="say"></p>'), get = () => { const r = Model.rng(5); return [...Array.from({ length: n - 1 }, () => 40 + 20 * r()), 50 + 10 ** d]; }, o = el('<div></div>'), go = () => { const x = get(), z = (x.at(-1) - mean(x)) / sd(x), m = mad(x), q = (x.at(-1) - med(x)) / m; flow(o, hbars([['Usual rule: distance in standard deviations', z, z > 3 ? 'hot' : 'teal'], ['Highest possible', maxz(n), 'navy'], ['The limit 3', 3, 'teal']], Math.max(maxz(n), 3) * 1.2, 2)); say.innerHTML = `The value is ${fmt(x.at(-1))}. Usual rule: <b>${fmt(z, 2)}</b> standard deviations, ${z > 3 ? 'found' : 'not found'}. With median and MAD: ${q > 1000 ? 'more than 1,000' : fmt(q, 1)}, ${q > 3 ? 'found' : 'not found'}.`; }; b.append(o); controls(b, range('Number of values', { min: 4, max: 40, value: n }, v => { n = v; go(); }), range('The strange value', { min: 1, max: 6, step: .1, value: d, show: v => fmt(50 + 10 ** v) }, v => { d = v; go(); })); b.append(say); go(); },
    strip(b) { figure(b, `${ORD.length} real orders`, 'Each dot is an order. Red ones lie beyond median ± 3 MAD.'); let k = 'lin'; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 200, w => { const lin = k === 'lin', hi = lin ? med(OV) + 3 * mad(OV) : HI, lo = lin ? med(OV) - 3 * mad(OV) : LO, X = v => lin ? 16 + v / 8300 * (w - 32) : 16 + (Math.log10(v) - .3) / 3.7 * (w - 32); return OV.map((v, i) => `<circle data-k="o${i}" cx="${X(v)}" cy="${80 + (i * 47 % 101) - 50}" r="5" fill="var(--${v > hi || v < lo ? 'hot' : 'teal'})" opacity=".65"/>`).join('') + [hi, lo].filter(v => v > 0).map((v, i) => `<path data-k="l${i}" d="M${X(v)} 16V148" stroke="var(--ink)" stroke-width="2" stroke-dasharray="5 4"/>`).join('') + (lin ? [0, 2000, 4000, 6000, 8000] : [3, 10, 30, 100, 300, 1000, 3000]).map(v => `<text x="${X(v)}" y="180" text-anchor="${lin && v === 8000 ? 'end' : lin && !v ? 'start' : 'middle'}">£${fmt(v)}</text>`).join(''); }, 'Order values with limits'), go = () => { draw(); const lin = k === 'lin', hi = lin ? med(OV) + 3 * mad(OV) : HI, lo = lin ? med(OV) - 3 * mad(OV) : LO; say.innerHTML = `Limits: ${lo > 0 ? `£${fmt(lo)} and £${fmt(hi)}` : `£${fmt(hi)} (the lower one is negative)`}. Marked: <b>${OV.filter(v => v > hi).length}</b> large and <b>${OV.filter(v => v < lo).length}</b> small orders.`; }; controls(b, seg('Scale', [['lin', 'Normal'], ['log', 'Logarithm']], k, v => { k = v; go(); })); b.append(say); go(); },
    same(b) { figure(b, 'Orders per hour in three warehouses', 'Average 50, standard deviation 15 in all three.'); let k = 'a', see = 'no'; const r = Model.rng(31), norm = a => { const m = mean(a), s = Stat.psd(a); return a.map(v => 50 + (v - m) / s * 15); }, D = { a: norm(Array.from({ length: 120 }, () => Model.normal(r))), b: norm(Array.from({ length: 120 }, (_, i) => (i % 2 ? 3 : -3) + Model.normal(r) * .6)), c: norm(Array.from({ length: 120 }, (_, i) => i === 60 ? 14 : Model.normal(r) * .55)) }, say = el('<p class="say" role="status"></p>'), draw = plot(b, 200, w => { const X = v => 14 + Math.min(200, Math.max(0, v)) / 200 * (w - 28), bins = {}; if (see === 'no') return `<text x="${w / 2}" y="90" text-anchor="middle" class="b">Average ${fmt(mean(D[k]), 1)}. Standard deviation ${fmt(Stat.psd(D[k]), 1)}.</text><text x="${w / 2}" y="118" text-anchor="middle">Guess the shape, then show it.</text>`; D[k].forEach(v => { const i = Math.floor(v / 5); bins[i] = (bins[i] || 0) + 1; }); const mx = Math.max(...Object.values(bins)); return Object.entries(bins).map(([i, n]) => `<rect data-k="b${i}" x="${X(i * 5) + 1}" y="${164 - n / mx * 146}" width="${Math.max(3, (w - 28) / 40 - 2)}" height="${n / mx * 146}" rx="2" fill="var(--teal)"/>`).join('') + [0, 50, 100, 150, 200].map(v => `<text x="${X(v)}" y="188" text-anchor="${v ? v === 200 ? 'end' : 'middle' : 'start'}">${v}</text>`).join(''); }, 'Histogram of orders per hour', true), go = () => { draw(); say.innerHTML = see === 'no' ? 'The report is the same for all three.' : { a: 'A normal day: most hours near 50.', b: 'Two worlds: quiet hours near 35, busy hours near 65, and almost nothing at 50.', c: `Calm hours, and one hour with ${fmt(Math.max(...D.c))} orders.` }[k]; }; controls(b, seg('Warehouse', [['a', 'North'], ['b', 'East'], ['c', 'South']], k, v => { k = v; go(); }), seg('Show', [['no', 'The numbers'], ['yes', 'The picture']], see, v => { see = v; go(); })); b.append(say); go(); },
    eye(b) { figure(b, 'Read it with your eye', 'How large is B, in percent of A?'); const r = Model.rng(Date.now() % 1e6), T = ['bar', 'pie', 'dot', 'bar', 'pie', 'dot', 'bar', 'pie', 'dot'].map(t => [t, 25 + Math.round(r() * 65), 40 + Math.round(r() * 30)]), NM = { bar: 'Bars', pie: 'Pie', dot: 'Circles' }; let i = 0, g = 50; const res = { bar: [], pie: [], dot: [] }, stage = el('<div></div>'), say = el('<p class="say" role="status"></p>'), out = el('<div></div>'), btn = el('<button type="button" class="go">This is my guess</button>'), pic = () => { const w = 300, [t, p, A] = T[Math.min(i, 8)], B = A * p / 100, c = (x, y, s) => `<text x="${x}" y="${y}" text-anchor="middle" style="fill:var(--ink);font-weight:600">${s}</text>`; if (t === 'bar') { const o = [30, 55, 22]; return `<svg viewBox="0 0 ${w} 190" width="${w}" role="img" aria-label="Bars A and B">${[[o[0], ''], [A * 1.6, 'A'], [o[1], ''], [B * 1.6, 'B'], [o[2], '']].map(([h, s], j) => `<rect x="${20 + j * 54}" y="${160 - h}" width="40" height="${h}" fill="var(--${s ? 'teal' : 'line'})"/>${s ? c(40 + j * 54, 180, s) : ''}`).join('')}</svg>`; } if (t === 'pie') { const parts = [[A * .9, 'A'], [28, ''], [B * .9, 'B']], rest = 360 * .5; const S = sum(parts.map(x => x[0])); let a0 = r.off ??= 40; const all = [...parts, [Math.max(20, 230 - S), '']], tt = sum(all.map(x => x[0])); return `<svg viewBox="0 0 ${w} 190" width="${w}" role="img" aria-label="Pie with parts A and B">${all.map(([v, s]) => { const f = x => [150 + 82 * Math.cos(x), 95 + 82 * Math.sin(x)], q = a0 / 180 * Math.PI, z = q + v / tt * 2 * Math.PI, m = (q + z) / 2, [x1, y1] = f(q), [x2, y2] = f(z); a0 += v / tt * 360; return `<path d="M150 95L${x1} ${y1}A82 82 0 ${z - q > Math.PI ? 1 : 0} 1 ${x2} ${y2}Z" fill="var(--${s ? 'teal' : 'line'})" stroke="var(--mist)" stroke-width="3"/>${s ? `<text x="${150 + 50 * Math.cos(m)}" y="${100 + 50 * Math.sin(m)}" text-anchor="middle" style="fill:var(--mist);font-weight:600">${s}</text>` : ''}`; }).join('')}</svg>`; } const R1 = 30 + A * .5, R2 = R1 * Math.sqrt(p / 100); return `<svg viewBox="0 0 ${w} 190" width="${w}" role="img" aria-label="Circles A and B"><circle cx="86" cy="84" r="${R1}" fill="var(--teal)"/><circle cx="220" cy="84" r="${R2}" fill="var(--teal)"/>${c(86, 182, 'A')}${c(220, 182, 'B')}</svg>`; };
      const sl = range('B in percent of A', { min: 5, max: 100, value: g, show: v => v + '%' }, v => { g = v; }), go = () => { if (i < 9) { stage.innerHTML = pic(); return; } stage.innerHTML = ''; btn.textContent = 'Test again'; const e = Object.entries(res).map(([k, a]) => [NM[k], mean(a), 'teal']); flow(out, hbars(e, Math.max(8, ...e.map(x => x[1])) * 1.2, 1)); say.innerHTML = 'Your average mistake for each kind, in percentage points. Nine tries are few, so luck plays a part. In the experiments with many people, circles came last.'; };
      btn.onclick = () => { if (i >= 9) { i = 0; T.forEach(t => { t[1] = 25 + Math.round(r() * 65); }); Object.keys(res).forEach(k => { res[k] = []; }); out.innerHTML = ''; say.textContent = ''; btn.textContent = 'This is my guess'; return go(); } const [t, p] = T[i]; res[t].push(Math.abs(g - p)); i++; say.innerHTML = `${i} of 9. You said ${g}%, right was <b>${p}%</b>.`; go(); }; b.append(stage, out); controls(b, sl, btn); b.append(say); go(); },
    axis(b) { figure(b, 'Where does the axis start?', 'Deliveries on time, in percent.'); let s = 90, k = 'ok'; const say = el('<p class="say"></p>'), draw = plot(b, 240, w => { const late = k === 'late', A = late ? 6 : 94, B = late ? 3 : 97, z = late ? 0 : s, top_ = late ? 8 : 100, Y = v => 200 - (v - z) / (top_ - z) * 180, t = late ? [0, 2, 4, 6, 8] : [0, .25, .5, .75, 1].map(f => z + f * (100 - z)); return t.map(v => `<path d="M52 ${Y(v)}H${w - 12}" stroke="var(--line)"/><text x="46" y="${Y(v) + 5}" text-anchor="end">${fmt(v, v % 1 ? 1 : 0)}%</text>`).join('') + [[A, 'Supplier A', .3], [B, 'Supplier B', .7]].map(([v, n, x], i) => `<rect data-k="r${i}" x="${52 + (w - 64) * x - 40}" y="${Y(v)}" width="80" height="${Math.max(0, 200 - Y(v))}" rx="4" fill="var(--${i ? 'navy' : 'teal'})"/><text x="${52 + (w - 64) * x}" y="226" text-anchor="middle">${n}</text>`).join(''); }, 'Two bars with a movable axis'), go = () => { draw(); say.innerHTML = k === 'late' ? 'Late deliveries: 6% and 3%. Supplier A has <b>twice as many</b>. The axis starts at zero, and the difference that matters is visible.' : `Bar B looks <b>${fmt((97 - s) / (94 - s), 2)} times</b> as long as bar A. In truth it is 1.03 times.`; }; const sl = range('The axis starts at', { min: 0, max: 93, value: s, show: v => v + '%' }, v => { s = v; k = 'ok'; go(); }); controls(b, sl, seg('Show', [['ok', 'On time'], ['late', 'Late']], k, v => { k = v; go(); })); b.append(say); go(); },
    focus(b) { figure(b, 'Orders per hour, 17 to 23 January', ''); let k = 'all'; const DN = { 17: 'Monday', 18: 'Tuesday', 19: 'Wednesday', 20: 'Thursday', 21: 'Friday', 23: 'Sunday' }, C = ['#a8efcb', '#ff9d88', '#a9d9ff', '#ffe48f', '#cdb9ff', '#ffbfda'], H = Array.from({ length: 12 }, (_, i) => i + 8), S = Object.keys(DN).map(d => H.map(h => ORD.filter(o => o.day === +d && o.h === h).length)), title = $('h3', b), say = el('<p class="say" role="status"></p>'), draw = plot(b, 250, w => { const X = h => 40 + (h - 8) / 11 * (w - 60), Y = v => 210 - v / 14 * 192; const one = (i, loud) => `<path d="${line(S[i].map((v, j) => [X(H[j]), Y(v)]))}" fill="none" stroke="${k === 'all' ? C[i] : loud ? 'var(--teal)' : 'var(--line)'}" stroke-width="${loud ? 4.5 : 2.5}" stroke-linejoin="round"/>`; const at = Object.keys(DN).indexOf(k); return [0, 5, 10].map(v => `<path d="M40 ${Y(v)}H${w - 12}" stroke="var(--line)" stroke-width=".7"/><text x="34" y="${Y(v) + 5}" text-anchor="end">${v}</text>`).join('') + S.map((_, i) => i === at ? '' : one(i, k === 'all' && false)).join('') + (at >= 0 ? one(at, true) + (() => { const m = Math.max(...S[at]), j = S[at].indexOf(m); return `<circle cx="${X(H[j])}" cy="${Y(m)}" r="7" fill="var(--teal)"/><text class="b" x="${X(H[j]) + (j > 7 ? -12 : 12)}" y="${Y(m) + 4}" text-anchor="${j > 7 ? 'end' : 'start'}">${m} orders at ${H[j]}</text>`; })() : '') + [8, 10, 12, 14, 16, 18].map(h => `<text x="${X(h)}" y="236" text-anchor="middle">${h}:00</text>`).join(''); }, 'Orders per hour for six days', true), leg = legend(Object.values(DN).map((n, i) => [n, C[i]])), go = () => { draw(); leg.style.visibility = k === 'all' ? '' : 'hidden'; const at = Object.keys(DN).indexOf(k); title.textContent = at < 0 ? 'Orders per hour, 17 to 23 January' : `On ${DN[k]}, ${sum(S[at])} orders came, with the peak at ${H[S[at].indexOf(Math.max(...S[at]))]}`; say.innerHTML = at < 0 ? 'Which day had the strongest hour? Search.' : 'Gray lines: the other five days.'; }; b.append(leg); controls(b, seg('Loud', [['all', 'All'], ...Object.entries(DN)], k, v => { k = v; go(); })); b.append(say); go(); } } }; }
