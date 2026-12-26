/* S2: measuring a supply chain. Store numbers come from data/base-store.js, company numbers from their reports. */
{ const R = String.raw,
  T = Store.total,
  B = Store.by,
  pc = (x, d = 1) => fmt(x * 100, d) + '%',
  nm = s => Store.of[s].name,
  E = B.E01,
  egg = Store.one('E01'),
  EC = [true, false].map(m => Store.sum(Store.cycles('E01').filter(c => c.missed === m), c => c.lost)),
  eggStock = Store.sum(egg, x => x.closing) / 28,
  BOX = [[0, 3], [1, 2], [1, 4], [2, 3], [4, 2], [4, 5], [5, 3], [6, 1], [7, 4], [8, 2], [9, 3], [9, 4]],
  plus = x => Math.max(0, x),
  cyc = Store.cycles('E01').map(c => c.asked),
  M = 8,
  C = 24,
  SPOIL = .02,
  plan = (sku, level, w = SPOIL, m, days) => { const p = Store.of[sku], r = Store.replay(sku, level, days), short = r.short * (m ?? p.price - p.cost), spoil = w * r.eve * p.cost; return { ...r, lostp: short, spoil, total: short + spoil }; },
  best = (sku, w, m) => { let b = null; for (let v = 20; v <= 170; v++) { const x = plan(sku, v, w, m); if (!b || x.total < b.total - 1e-9) b = { level: v, ...x }; } return b; },
  B87 = best('E01'),
  now = plan('E01', 62),
  milk = best('M01'),
  milkNow = plan('M01', Store.of.M01.level),
  need = S => cyc.map(d => plus(d - S)),
  sum = a => a.reduce((x, y) => x + y, 0),
  box = n => { const a = plan('E01', n - 1), b = plan('E01', n), eves = b.eve - a.eve, save = (a.short - b.short) * M; return `<tr><td>The ${n}${{ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10 === n % 100 % 10 && ![11, 12, 13].includes(n % 100) ? n % 10 : 0] || 'th'} box</td><td>${cyc.filter(d => d >= n).length} of 7</td><td>${save}</td><td>${eves}</td><td>${fmt(eves * C * SPOIL, 1)}</td><td>${save > eves * C * SPOIL ? 'Worth it' : 'Not worth it'}</td></tr>`; },
  world = (name, w, m, why) => { const b = best('E01', w, m), a = plan('E01', 87, w, m); return `<tr><td>${name}</td><td>${b.level}</td><td>${fmt(a.total - b.total)}</td><td>${why}</td></tr>`; },
  wq = (t, c2 = 1, gap = 30) => { const p = t / gap; return c2 * p / (1 - p) * t; },
  CO = { Walmart: { rev: 713163, cogs: 535395, ar: [9975, 11172], inv: [56435, 58851], ap: [58666, 63061] }, Nike: { rev: 46398, cogs: 26487, ar: [4717, 5931], inv: [7489, 7501], ap: [3479, 3600] } },
  days = c => { const a = x => (x[0] + x[1]) / 2, dio = a(c.inv) / c.cogs * 365, dso = a(c.ar) / c.rev * 365, dpo = a(c.ap) / c.cogs * 365; return { dio, dso, dpo, ccc: dio + dso - dpo, turns: 365 / dio, m: 1 - c.cogs / c.rev }; },
  W = days(CO.Walmart),
  N = days(CO.Nike),
  pull = (N.m / W.m) ** -.29,
  gm = s => { const p = B[s]; return { t: p.cogs * 365 / 28 / p.inv, m: 1 - Store.of[s].cost / Store.of[s].price }; },
  gmroi = s => { const { t, m } = gm(s); return t * m / (1 - m); },
  annual = 20 * 365,
  READ = R`import csv

rows = []
for row in csv.DictReader(open("daily.csv")):
    for col in ["opening", "received", "asked", "sold", "closing"]:
        row[col] = int(row[col])
    rows.append(row)
`,
  REP = R`
def replay(sku, level):
    stock = level
    lost = 0
    evenings = 0
    for r in rows:
        if r["sku"] == sku:
            if r["received"] > 0:
                stock = level
            sold = min(stock, r["asked"])
            lost += r["asked"] - sold
            stock -= sold
            evenings += stock
    return lost, evenings
`,
  SIM = R`import random

def average_wait(gap, service, trucks, days):
    total = 0
    for d in range(days):
        wait = 0
        for i in range(trucks):
            total += wait
            wait = max(0, wait + service() - gap())
    return total / (trucks * days)
`,
  short = { R01: 'Rice', N01: 'Noodles', C01: 'Coffee', W01: 'Water', M01: 'Milk', E01: 'Eggs', S01: 'Shampoo', T01: 'Toothpaste' };
Lessons.s2 = { code: 'S2', title: 'Measuring a supply chain', cpim: 1, lead: 'A chain can be fast, cheap, reliable or all wrong, and the numbers decide who notices. This lesson follows three questions. What does service cost? How long does money lie in the stock? And why do things wait? Each one ends with a decision.', strands: {},
  days: [['Service and money', ['report', 'service', 'money', 'drill1'], 60, 'You will find two problems in one small store, and see why one measure is never enough.'],
    ['What service costs', ['price', 'lossmath', 'nextbox', 'replay'], 65, 'You will find the best level for a shelf, by thinking about one more box.'],
    ['Doubt the best level', ['break', 'cycles', 'drill5'], 50, 'You will break your own assumptions one at a time, and see which one matters.'],
    ['How fast does stock move?', ['turns', 'compare', 'cash', 'drill2'], 60, 'You will measure how long money lies on a shelf, and when two companies may be compared.'],
    ['Reading a company\'s numbers', ['filings', 'snapshot', 'fair'], 55, 'You will calculate the same measures from the real reports of Walmart and Nike, and doubt them.'],
    ['Profit and partners', ['gmroi', 'chain', 'drill7'], 50, 'You will compare products by what each dong in stock earns, and see who pays when somebody pays later.'],
    ['One law behind it all', ['little', 'proof', 'use', 'drill3'], 55, 'You will prove a law with squared paper and use it in five different situations.'],
    ['Why queues grow', ['dock', 'spread', 'queue', 'formula'], 75, 'You will derive how long trucks wait, and why a dock that is almost always busy is a disaster.'],
    ['Test it, then invest', ['simulate', 'invest', 'drill6'], 65, 'You will find out when the formula is wrong, and choose between two investments.'],
    ['When numbers mislead', ['harm', 'limits', 'mixed', 'terms'], 60, 'You will see how a good measure turns bad, and solve three problems that need several steps.']],
  sections: [
  /* ================= Part 1: Service and money ================= */
  { id: 'report', lens: 'sc', title: 'Two products, two problems', html: R`
<p>After 28 days, the owner of our store has 224 rows of data and two questions. "Why do customers complain about eggs?" and "Why is there never any cash?" Both questions are about stock, and it seems strange that a store can have too little and too much of it at the same time. Look at the eight products in the figure. Switch between the measures, and decide which two products deserve attention.</p>
<div data-fig="kpi"></div>
<div data-ask="0"></div>
<p>One measure is enough to find each problem, but no single measure finds both. The fill rate shows that the eggs are missing, and it is silent about shampoo, because shampoo was always there. The days of supply show that too much shampoo lies on the shelf, and they even praise the eggs, since a shelf that is often empty has very little stock.</p>
<p>So a measure does not only show something. It also hides something, and it hides it from everybody who looks at this measure alone. A store that is led by its fill rate will fill its shelves with money. A store that is led by its days of supply will send its customers away. This is why a useful set of measures is small, and why its parts must pull in different directions.</p>` },
  { id: 'service', lens: 'sc', title: 'Did the customer get it?', html: R`
<p>Begin with the first question of the owner, the complaints. To know how bad the situation is, we need a number for service. You might expect that there is one correct way to calculate it. But there is more than one honest answer, because "did the customer get it?" can mean several things. The most common version counts units:</p>
$$\text{fill rate} = \frac{\text{units delivered from stock}}{\text{units asked for}} \qquad \text{store total: } \frac{${fmt(T.sold)}}{${fmt(T.asked)}} = ${fmt(T.fill * 100, 1)}\%$$
<p>This number is right, and yet a customer may not recognize his own experience in it. Compare it with two others:</p>
<div class="scroll"><table><thead><tr><th>Measure</th><th>Question</th><th>Good to know</th></tr></thead><tbody>
<tr><td>[[Fill rate::Units delivered from stock, divided by units asked for]]</td><td>What share of the <b>units</b> did we deliver at once?</td><td>Missing 1 of 100 units still gives 99%</td></tr><tr><td>[[Cycle service level::The share of order cycles without a stockout]]</td><td>In what share of <b>delivery cycles</b> did we never run out?</td><td>Missing 1 unit or 50 counts the same. Needed in lesson S7</td></tr><tr><td>[[OTIF::On time, in full. The share of orders that arrive complete and at the agreed time]]</td><td>What share of <b>orders</b> came on time and complete?</td><td>The strictest one. Used between companies</td></tr></tbody></table></div>
<p>What separates them is the thing that they count: units, cycles or orders. On the same data, the results can differ a lot. Suppose that an order has 10 lines, and each line is complete with a probability of 98%, independently of the others. Then all ten are complete with probability $0.98^{10} = ${fmt(.98 ** 10 * 100, 0)}\%$. So a warehouse that is proud of 98% per line disappoints almost every fifth customer. Nobody has lied. The warehouse counts lines, and the customer counts orders.</p>
<p>So before you compare two numbers for service, ask what each of them counts. And before you choose one, ask what the customer would count.</p>
<div data-ask="1"></div>` },
  { id: 'money', lens: 'sc', title: 'Money: what did we earn, and what did we miss?', html: R`
<p>A fill rate says how often something was missing, but it does not say whether this matters. For this, we have to speak about money. Three sums over all rows are enough, exactly as in T1. Write $s_i$ for the units sold in row $i$, $p_i$ for the price and $c_i$ for the cost:</p>
$$\text{revenue} = \sum p_i s_i = ${fmt(T.rev)} \qquad \text{COGS} = \sum c_i s_i = ${fmt(T.cogs)}$$
<p>[[COGS::Cost of goods sold: what the sold units cost the company]] is the cost of goods sold. The difference is the gross profit. As a share of revenue it is the [[gross margin::Gross profit divided by revenue]]:</p>
$$\frac{${fmt(T.rev)} - ${fmt(T.cogs)}}{${fmt(T.rev)}} = ${pc(T.margin).replace('%', '\\%')}$$
<p>Every accounting system can tell you this. What it cannot tell you is the profit that was lost, because nothing was sold, and nothing was written down. Our clerk wrote down what customers asked for, so we can calculate it: ${fmt(T.lost)} thousand VND in four weeks. That is ${pc(T.lost / (T.rev - T.cogs))} of the gross profit. Even this is a lower limit, since a customer who finds no eggs may also buy the bread somewhere else.</p>
<h3>One event, or a habit?</h3>
<p>Coffee lost ${fmt(B.C01.lost)} and eggs lost ${fmt(B.E01.lost)}. If you stop here, you have two problems of the same size, and you will probably give both the same treatment. Before you do, look at the days on which the units were missing.</p>
<div data-fig="gaps"></div>
<p>The two pictures have nothing in common. Coffee ran out once, after two deliveries in a row did not come, and all ${B.C01.asked - B.C01.sold} missing units belong to that event. This is a problem with the supplier. For the eggs, ${EC[0]} of the ${EC[0] + EC[1]} missing boxes also belong to one delivery that did not come. But the other ${EC[1]} were missing in normal weeks, again and again, just before the next delivery. This is a problem of planning, because the shelf is filled too low. More coffee on the shelf would be a waste in every normal week, and a talk with the egg supplier would leave most of the egg problem as it is.</p>
<p>So the same total can need opposite repairs. A total tells you where to look. Only the days behind it tell you what to do.</p>` },
  { id: 'drill1', lens: 'math', title: 'Practice: service and money', html: R`<div data-drills="0-3"></div>` },
  /* ================= Part 2: What service costs ================= */
  { id: 'price', lens: 'sc', title: 'How much service should the owner buy?', html: R`
<p>Part 1 found a fill rate of ${pc(B.E01.fill)} for eggs, and a part of the problem is that the shelf is filled too low. "Order more" is the quick advice. A manager cannot use it, because it leaves two questions open. How much more? And what does it cost?</p>
<p>The store works with an [[order-up-to level::At every delivery the shelf is filled up to this number of units]]. Today the level for eggs is 62 boxes. Because the files tell us what customers asked for, also when the shelf was empty, we can do something that is impossible in a real store: replay the same 28 days with another level.</p>
<p>More eggs on the shelf also means more old and broken eggs. The owner estimates that 2% of the value left in the evening is lost overnight. This is a guess, and we will come back to it. In the figure, move the level slowly from 50 to 140, and watch how much each step of ten boxes improves.</p>
<div data-fig="level"></div>
<p>The first steps help a lot. Later steps cost more and help less, and at some point the total becomes worse again. This is the valley of T2, now with real days in it. You could stop where the line is lowest and be satisfied. But then you would know the best level for eggs in these 28 days, and nothing about why it is there. For the next product you would have to start again. The next two sections find the point by thinking.</p>` },
  { id: 'lossmath', lens: 'math', title: 'The lost units in one line', html: R`
<p>To think about the level, we need a formula for what is lost. State the assumptions first, because every result below is true only as long as they are:</p>
<ol><li>At each delivery the shelf is filled up to $S$ boxes.</li><li>A customer who finds no eggs is lost. Nobody comes back for them.</li><li>What customers ask for does not depend on $S$.</li></ol>
<p>The second one is a decision about people, and Part 3 will question it.</p>
<p>The time from one delivery to the next is a <b>cycle</b>. It is the natural unit for this problem, because within a cycle nothing can be repaired. Let $D_c$ be the number of boxes asked for in cycle $c$. If $D_c$ is at most $S$, nothing is lost. If it is larger, $D_c - S$ boxes are missing. For this you know the little plus from T1:</p>
$$(x)^+ = \max(0, x) \qquad\qquad \text{lost units}(S) = \sum_{c} (D_c - S)^+$$
<p>In our 28 days there were 7 cycles. Here is the sum for today's level, 62:</p>
<div class="scroll"><table><tbody><tr><th>Asked for, $D_c$</th>${cyc.map(d => `<td>${d}</td>`).join('')}<td></td></tr><tr><th>$(D_c - 62)^+$</th>${need(62).map(d => `<td>${d}</td>`).join('')}<td><b>${sum(need(62))}</b></td></tr></tbody></table></div>
$${sum(need(62))} \times 8 = ${sum(need(62)) * 8}$, because each lost box would have brought 8. This is the same lost profit that Part 1 found by adding up single days. We have reached one number in two different ways, and this is the best test that a formula can pass before you use it for something new.
<div data-ask="4"></div>` },
  { id: 'nextbox', lens: 'math', title: 'Think about one more box', html: R`
<p>Now comes the step that makes the problem easy. Do not compare whole plans with each other. Compare a level with the level plus one, and ask only what this one additional box changes. This is called [[marginal analysis::Compare what the next unit adds with what the next unit costs]].</p>
<p>What does the next box save? It is sold only in those cycles in which customers would have asked for it. So the saving is 8 times the number of cycles with $D_c \geq$ that box. And what does it cost? It stands on the shelf on every evening until its customer comes, and each evening costs 2% of 24, which is 0.48.</p>
<div class="scroll"><table><thead><tr><th></th><th>Cycles that need it</th><th>Saves</th><th>Evenings on the shelf</th><th>Costs</th><th></th></tr></thead><tbody>${[63, 74, 87, 88].map(box).join('')}</tbody></table></div>
<p>Read the table from the top to the bottom. The number of cycles that need the next box can only fall, because fewer cycles reach a higher level. The evenings on the shelf can only rise. So the saving shrinks and the cost grows, and once a box is not worth it, no later box can be worth it either. This explains the valley that you saw in the figure. The total has exactly one lowest place, at ${B87.level}, and you may stop at the first "no".</p>
<div class="key"><p>Nothing in this argument was about eggs. Add units as long as the next one earns more than it costs. In lesson S8, the same comparison becomes the newsvendor formula.</p></div>
<div data-ask="5"></div>` },
  { id: 'replay', lens: 'tech', title: 'Let the program search', html: R`
<p>The table shows four boxes of one product. For all levels and all products, let the computer do the work. As in D1, build the program from small parts. The first part must be able to replay the 28 days with one given level.</p>
<div data-run="0"></div>
<p>Now use it. A loop tries every level and keeps the cheapest.</p>
<div data-run="1"></div>
<p>The program tries every level, although the last section has shown that it could stop at the first "no". For 100 levels this costs nothing, and it does not depend on our proof. When a simple search and a careful argument give the same answer, you can trust both.</p>` },
  /* ================= Part 3: Doubt the best level ================= */
  { id: 'break', lens: 'data', title: 'How sure is the 87?', html: R`
<p>The program says 87. It says so with great confidence, because a program does not know which of its numbers we have guessed. We do know it, so it is our duty to doubt. The method comes from T1. Change one guess at a time and look at two things: where the best level moves, and how much we would lose if we had chosen 87 anyway.</p>
<div class="scroll"><table><thead><tr><th>What if</th><th>Best level</th><th>Extra cost of choosing 87</th><th>Why it moves</th></tr></thead><tbody>
${world('All as assumed', .02, 8, 'The starting point')}
${world('One third of the customers come back at the next delivery', .02, 8 * 2 / 3, 'A missing box costs less')}
${world('A customer without eggs also leaves without bread, 4 more profit', .02, 12, 'A missing box costs more')}
${world('Only 1% is lost overnight', .01, 8, 'Waiting on the shelf is cheap')}
${world('5% is lost overnight', .05, 8, 'Waiting on the shelf is expensive')}</tbody></table></div>
<p>The third column is the important one. A wrong guess about the profit per box moves the best level, but if we had chosen 87, we would lose only a little. The guess about the eggs that are lost overnight is different. If in truth 5% is lost, choosing 87 is worse than leaving the level at 62, and the improvement of ${Math.round(now.total) - Math.round(B87.total)} turns into a loss.</p>
<p>So the two guesses do not deserve the same attention, and the table tells you what to do next. Better mathematics would not help. A better estimate of the customer's anger would not help much either. What helps is a week in which somebody counts the broken and old eggs every evening. This is how an analysis should end when a number is uncertain: with the name of the number that is worth measuring.</p>
<h3>One cycle decides</h3>
<p>There is one more thing that the seven numbers hide. The cycle with 132 boxes was not a week of hungry customers. One planned delivery did not come, so the cycle lasted seven days, and not three. ${Store.cycles('E01').filter(c => c.missed).reduce((s, c) => s + c.lost, 0)} of the ${sum(need(62))} lost boxes belong to that one event. If such a thing happens once a month, the shelf must be prepared for it. If it happens once a year, we have built our level on an accident.</p>
<p>A higher level is one repair. A supplier who comes every time is another, and it costs no shelf space. You will compare them in the project.</p>
<div data-essay="0"></div>` },
  { id: 'cycles', lens: 'sc', title: 'Two meanings of service, two meanings of missing', html: R`
<p>In the last sections, words such as "service" and "missing" looked harmless. In a contract they are not, because each of them has two meanings, and the two lead to different numbers.</p>
<p>Take the service first. At level 90, the store delivers ${pc(plan('E01', 90).fill)} of all boxes, and it runs out in 1 of 7 cycles. So the fill rate is ${pc(plan('E01', 90).fill)}, and the cycle service level is $6/7 = 85.7\%$. At level 62, the two are ${pc(now.fill)} and $4/7 = 57.1\%$. A contract that says only "95% service" has not said anything yet.</p>
<div data-ask="6"></div>
<p>"Missing" has two meanings as well. In a shop the customer walks away. This is a [[lost sale::Demand that is not met at once disappears]]. Between companies the order usually waits. This is a [[backorder::Demand that is not met at once and is delivered later]]. It sounds like a small difference, but it changes what you have to calculate:</p>
<div class="scroll"><table><thead><tr><th></th><th>Lost sale</th><th>Backorder</th></tr></thead><tbody><tr><td>Sold in the end</td><td>Less than was asked for</td><td>Everything, some of it late</td></tr><tr><td>Next order must replace</td><td>What was sold</td><td>What was asked for</td></tr><tr><td>Cost of a missing unit</td><td>Its profit, perhaps the customer</td><td>Per unit <b>and per day of waiting</b>: penalties, extra transport</td></tr><tr><td>Mathematics</td><td>Harder, and often only by simulation</td><td>Easier. Most formulas in textbooks assume it</td></tr></tbody></table></div>
<p>Think about the last line. Most formulas in textbooks assume that customers wait, because this makes the mathematics easier. If you take such a formula to a supermarket shelf, you have changed the assumption without noticing, and the formula will not warn you. We began this part with the assumption that nobody comes back. Now you know why it had to be said.</p>` },
  { id: 'drill5', lens: 'math', title: 'Practice: levels and costs', html: R`<div data-drills="3-6"></div>` },
  /* ================= Part 4: How fast does stock move? ================= */
  { id: 'turns', lens: 'sc', title: 'Turns and days: two ways to say speed', html: R`
<p>The complaints about eggs are explained. The owner had a second question: "Why is there never any cash?" Stock is money that lies on a shelf. So the question is how much of it lies there and for how long. Two measures answer it, and they are the same thing said in two ways. [[Inventory turns::COGS of a year divided by average inventory at cost. How often the stock is sold and replaced per year]] count how often the stock is replaced in a year:</p>
$$\text{turns} = \frac{\text{COGS per year}}{\text{average inventory at cost}}$$
<p>[[Days of supply::Average inventory divided by COGS per day. How long the stock would last]] say how long the stock would last at the current speed:</p>
$$\text{days of supply} = \frac{\text{average inventory at cost}}{\text{COGS per day}} = \frac{365}{\text{turns}}$$
<p>Do it once by hand, for shampoo. In 28 days the store sold ${B.S01.sold} bottles that cost 78 each, so COGS is $${B.S01.sold} \times 78 = ${fmt(B.S01.cogs)}$, or ${fmt(B.S01.cogs / 28, 1)} a day. The average stock in the evening was worth ${fmt(B.S01.inv, 1)}. So</p>
$$\frac{${fmt(B.S01.inv, 1)}}{${fmt(B.S01.cogs / 28, 1)}} = ${fmt(B.S01.dos, 1)} \text{ days} \qquad\qquad \frac{365}{${fmt(B.S01.dos, 1)}} \approx ${fmt(B.S01.turns)} \text{ turns a year}$$
<p>Shampoo is ${pc(B.S01.cogs / T.cogs, 0)} of the store's COGS and ${pc(B.S01.inv / T.inv, 0)} of its stock. A new delivery comes twice a week, so nobody needs 13 days of shampoo. Here is a part of the missing cash. It was never lost, it only stands on the wrong shelf.</p>
<p>The calculation is short, and still many published numbers are wrong. There are three usual reasons. Some people divide revenue by inventory, so the two sides contain different prices. Cost belongs on both sides. Some take the inventory of the last day of the year, when many companies empty their shelves, although the formula needs an <b>average</b>. And some forget that the periods must match: 28 days of COGS must first be scaled to a year, by $365/28$.</p>
<div data-ask="2"></div>` },
  { id: 'compare', lens: 'data', title: 'Is 5 turns a year good or bad?', html: R`
<p>The owner hears from a friend that his company has 5 turns a year. Is this good or bad? The question cannot be answered yet, and it is worth understanding why. Gaur, Fisher and Raman studied 311 listed US retailers from 1987 to 2000. The figure shows the median turns per year in some segments. {{gfr}} Before you look, order the segments yourself: who should be fast, and who slow?</p>
<div data-fig="segments"></div>
<p>A jeweler with 2 turns does better than the typical jeweler. A food store with 5 turns is far below the typical food store. A ring can wait for its customer, and a salad cannot, so a ranking of both in one list would only tell you what they sell.</p>
<p>Even inside one segment, a simple ranking misleads. The study found that retailers with higher margins turn their stock more slowly. When the gross margin rises by 1%, turns fall by about 0.29% on average. {{gfr}} This is not bad management. A shop that earns much on each sale can afford to wait for it. The authors give an example: in 1996, CompUSA had 8.2 turns and Radio Shack had 3.0. After adjusting for margin, capital and sales surprises, the numbers were 4.1 and 2.2. {{gfr}} Most of the gap came from the kind of business and not from skill.</p>
<p>Now apply this to ourselves. Our small store has ${fmt(T.turns)} turns a year and would look like a world champion on that chart. But the chart covers whole companies with their warehouses, while we counted one shop floor that is filled twice a week. So the comparison is not allowed, however good it feels. You will notice that people check a comparison very carefully when it makes them look bad, and hardly ever when it makes them look good.</p>` },
  { id: 'cash', lens: 'sc', title: 'From stock to cash', html: R`
<p>Turns tell you how long the money lies in the stock. For the owner, this is only a part of the story, because she does not pay for the goods on the day when they arrive, and some customers do not pay on the day when they buy. What she feels is the time between paying and being paid. This is the [[cash-to-cash cycle::Days of inventory plus days until customers pay, minus days until you pay suppliers]]:</p>
$$\text{cash-to-cash} = \text{days of stock} + \text{days until customers pay} - \text{days until you pay}$$
<p>Move the three times in the figure, and look for a position in which somebody else finances the goods.</p>
<div data-fig="cash"></div>
<p>A supermarket is in this position. It sells food in a few days for cash and pays its suppliers after a month, so the number is negative, and the suppliers finance the store. A factory that waits 60 days for its customers is in the opposite position. It needs money from a bank only to go on working, even when it earns well. This is how a company with full order books can become bankrupt.</p>
<p>The formula offers three ways to improve the number, and they are not equal. Less stock or faster payment by customers sets money free. The easiest way, paying suppliers later, looks just as good in the report. But for the chain as a whole, nothing has improved. The gap has only moved upstream, often to a small company that pays more for credit. In Part 6 you will calculate who wins and who loses. Until then, be careful when somebody presents such a change as a success.</p>` },
  { id: 'drill2', lens: 'math', title: 'Practice: turns and days', html: R`<div data-drills="6-10"></div>` },
  /* ================= Part 5: Reading a company's numbers ================= */
  { id: 'filings', lens: 'data', title: 'Two real reports', html: R`
<p>So far, all numbers came from an invented store. Can you use the same measures for a company that you cannot visit? You can, because listed companies publish them every year. These lines are from the reports of Walmart, for the year to 31 January 2026, and Nike, for the year to 31 May 2026. All values are in million US dollars. {{wmt,nke}}</p>
<div class="scroll"><table><thead><tr><th></th><th>Walmart</th><th>Nike</th></tr></thead><tbody>
<tr><td>Revenue</td><td>${fmt(CO.Walmart.rev)}</td><td>${fmt(CO.Nike.rev)}</td></tr><tr><td>Cost of sales</td><td>${fmt(CO.Walmart.cogs)}</td><td>${fmt(CO.Nike.cogs)}</td></tr>
${[['Receivables: customers have not paid yet', 'ar'], ['Inventories', 'inv'], ['Accounts payable: suppliers are not paid yet', 'ap']].map(([n, k]) => `<tr><td>${n}<br><span class="soft">start and end of the year</span></td><td>${CO.Walmart[k].map(v => fmt(v)).join('<br>')}</td><td>${CO.Nike[k].map(v => fmt(v)).join('<br>')}</td></tr>`).join('')}</tbody></table></div>
<p>The names in reports differ from the names in Part 4. Days of supply are called DIO, days inventory outstanding. The time until customers pay is DSO, days sales outstanding, and the time until we pay is DPO, days payables outstanding.</p>
<p>By what should you divide each amount? The names do not tell you, but a simple thought does. Divide each amount by the flow that fills it. Inventory and payables are recorded at cost, so divide them by the cost of sales per day. Receivables are recorded at the selling price, so divide them by the revenue per day:</p>
$$\text{DIO} = \frac{\text{inventory}}{\text{cost of sales}/365} \qquad \text{DSO} = \frac{\text{receivables}}{\text{revenue}/365} \qquad \text{DPO} = \frac{\text{payables}}{\text{cost of sales}/365}$$
<p>In all three cases, an amount divided by a flow gives a time. This looks like a coincidence of accounting. In Part 7 you will see that it is a law, and you will prove it.</p>
<div data-ask="10"></div>
<div data-run="5"></div>` },
  { id: 'snapshot', lens: 'data', title: 'A photo on a quiet day', html: R`
<p>The results look precise. How far can you trust them? For Walmart you used the average of two days, both at the end of January. A balance sheet is a photo of one day, and the day was not chosen by chance. For a retailer, the end of January is the quietest moment, since Christmas is over and the shelves are being emptied. Walmart also publishes a balance sheet after each quarter. On 31 October 2025, before Christmas, its inventories were 65,354 million. {{wmq}}</p>
<div data-ask="11"></div>
<p>The number for January is not false, and nobody did anything wrong. But if one company closes its books in January and another one in October, you compare a quiet day with a busy one, and the difference tells you about the calendar. When you can, use the average of all quarters. When you cannot, say so.</p>
<h3>One event in two places</h3>
<p>A second trap is to explain a number too quickly. Nike's receivables rose from 4,717 to 5,931. Do its customers pay later? It would be a good story, and it would be wrong. The notes to the report give another reason. The United States had to return certain customs duties, and 684 of the 5,931 were refunds still on their way to Nike. {{nke}} That money has nothing to do with shops that buy shoes.</p>
<p>The same event also made the year look more profitable. Nike booked a refund of 986 in total as a reduction of its cost of sales. {{nke}} Take it out, and the cost of sales is ${fmt(CO.Nike.cogs + 986)}. The gross margin is then ${fmt((1 - (CO.Nike.cogs + 986) / CO.Nike.rev) * 100, 1)}% and not ${fmt(N.m * 100, 1)}%. No product became cheaper to make.</p>
<p>You have met this question already with the coffee and the eggs in Part 1: one event, or a habit? A single event can sit in several numbers of a report at once and make all of them point in the same direction. So before you explain a jump, look for a single event in the notes.</p>` },
  { id: 'fair', lens: 'data', title: 'When is a comparison fair?', html: R`
<p>Now the comparison that a newspaper would make. Walmart turns its inventory ${fmt(W.turns, 1)} times a year and Nike ${fmt(N.turns, 1)} times. Does Nike manage its inventory badly? In Part 4 you read that retailers with a higher margin turn more slowly: 1% more margin, 0.29% fewer turns. {{gfr}} Use this to see how much of the gap the margin can explain.</p>
<div class="scroll"><table class="work"><tbody>
<tr><td>Gross margins</td><td>Walmart $${fmt(W.m * 100, 1)}\%$, Nike $${fmt(N.m * 100, 1)}\%$</td></tr>
<tr><td>Ratio of the margins</td><td>$${fmt(N.m * 100, 1)}/${fmt(W.m * 100, 1)} = ${fmt(N.m / W.m, 2)}$</td></tr>
<tr><td>Effect on turns</td><td>$${fmt(N.m / W.m, 2)}^{-0.29} = ${fmt(pull, 2)}$</td></tr>
<tr><td>Expected turns</td><td>$${fmt(W.turns, 1)} \times ${fmt(pull, 2)} = ${fmt(W.turns * pull, 1)}$</td></tr></tbody></table></div>
<p>The margin explains only a small part, since ${fmt(W.turns * pull, 1)} is still far from ${fmt(N.turns, 1)}. Should we call the rest bad management? A gap that we cannot explain is not yet an explanation. Before you blame somebody, doubt your own calculation.</p>
<p>The number 0.29 was estimated from US <b>retailers</b> between 1987 and 2000. Nike designs shoes, has them made in Asia and sells most of them to other shops, so it lies outside the group that the number describes. This is extrapolation, as in T2, only with companies and not with prices. The two businesses also differ in what they sell. A large part of Walmart's sales is food, which must turn fast, while a shoe exists in 15 sizes and is ordered months before the season. And goods on a ship from Vietnam to the United States can belong to Nike for weeks. A longer chain needs more stock, and this is distance and not laziness. (Nike's margin also contains the refund from the last section. Without it, the expected turns change a little, and the conclusion does not.)</p>
<p>After all this, we do not know whether Nike manages its inventory well. But we know what to ask. How did its turns change over ten years? And how do they compare with Adidas or Puma, which sell similar goods over a similar distance? A fair comparison is one in which the reasons that you are not interested in are the same on both sides.</p>` },
  /* ================= Part 6: Profit and partners ================= */
  { id: 'gmroi', lens: 'math', title: 'Profit per dong on the shelf', html: R`
<p>Back to the small store, with a question that no report answers. Two products compete for the same shelf. One has a high margin and moves slowly, and the other has a low margin and moves fast. Which one should get the space? The margin alone would choose the first one, and the turns alone would choose the second.</p>
<p>Both are only halves of one answer. What the owner wants to know is this: for each dong that lies in stock, how much gross profit comes back per year? This is [[GMROI::Gross margin return on inventory: gross profit per year divided by average inventory at cost]]. To see how it is connected with margin and turns, let $V$ be the revenue per year, $m$ the gross margin and $I$ the average inventory at cost. Gross profit is $mV$ and COGS is $(1-m)V$. Multiply and divide by COGS:</p>
$$\text{GMROI} = \frac{mV}{I} = \frac{mV}{(1-m)V} \times \frac{(1-m)V}{I} = \frac{m}{1-m} \times \text{turns}$$
<p>$\frac{m}{1-m}$ is the markup from lesson T1. So GMROI is <b>markup times turns</b>: how much you earn each time, times how often you earn it. The two halves are multiplied, so a weak one can be repaired by a strong one.</p>
<div data-ask="12"></div>
<p>The figure shows all eight products. The dashed curve joins all points that earn the same per dong as the product that you have chosen. Find out which product earns the least, and compare its position with its margin.</p>
<div data-fig="shelf"></div>
<p>The curve has the form $y = k/x$ from lesson T2. Shampoo has the higher markup, 44% against 28% for rice. Still, rice earns almost twice as much per dong, because it moves faster. Shampoo is last, although one bottle earns more money than any other product in the store. Here the two questions of the owner meet: the product that looks most profitable on the price list is the one that keeps her money.</p>
<p>Should she throw it out? The number leaves out shelf space, handling, and customers who come for the water and buy the rice. A product with a low GMROI may be the reason why people enter the store. So use the number to find the products that you should talk about, and do not let it decide alone.</p>` },
  { id: 'chain', lens: 'sc', title: 'Paying later: who wins, who loses?', html: R`
<p>In Part 4 you were warned about companies that pay later. Now you can calculate what happens. A company buys goods for 20 million VND a day and pays after 45 days. A manager proposes to pay after 90 days: "Our cash-to-cash cycle falls by 45 days, and it costs nothing."</p>
<p>The company buys for 20 million each day, and every bill now stays open for 45 days longer. So the additional debt to the supplier is $20 \times 45 = 900$ million VND. The company no longer needs to borrow this amount, and this is the advantage that the manager sees. But the money must come from somewhere, and now the supplier must borrow it. The bank knows them both: the large company pays 8% interest a year, the small supplier 14%.</p>
<div data-ask="13"></div>
<p>It does cost something, only not in the manager's own report. The proposal moves money from a weak partner to a strong one, and some of it is lost on the way, because the same loan has become more expensive. This is the café and the kitchen from S1 again: one company improves its own number, and the chain becomes poorer.</p>
<p>As there, a loss for both together means that a better agreement must exist. The company continues to pay after 45 days, and the supplier lowers his price a little in return. In the figure, look for the discounts that both sides would prefer to the manager's proposal.</p>
<div data-fig="deal"></div>
<p>There is a whole range of them. At its lower end the supplier gets nearly the whole gain, and at the upper end the company. Where they meet is a question of negotiation. That they should meet somewhere in this range is a question of arithmetic, and you can prove it to both.</p>
<div data-essay="2"></div>` },
  { id: 'drill7', lens: 'math', title: 'Practice: reports and profit', html: R`<div data-drills="10-13"></div>` },
  /* ================= Part 7: One law behind it all ================= */
  { id: 'little', lens: 'math', title: 'How many, how fast, how long', html: R`
<p>In Part 4, stock divided by sales per day was a time. In Part 5, the same worked for debts and unpaid bills. When the same calculation works for eggs, for shoes and for money, there must be a common reason. Begin with a question that needs no formula. A small warehouse receives 10 boxes a day, every day. Each box stays 3 days. How many boxes are in the warehouse?</p>
<div data-ask="3"></div>
<p>You have just used Little's law. Write $L$ for the average number of items inside, $\lambda$ (lambda) for the number that arrive per unit of time, and $W$ for the average time that one item stays:</p>
$$L = \lambda W$$
<p>For a steady warehouse this looks obvious, and you may wonder why it has a name. The surprise is how much it does <b>not</b> need. Arrivals can be irregular. Boxes can leave in any order. Some may stay an hour and others a month. In most formulas, such things destroy the result. Here they do not matter at all. John Little gave a proof in 1961, and fifty years later he reviewed what had become of it. {{ltl}}</p>` },
  { id: 'proof', lens: 'math', title: 'A proof on squared paper', html: R`
<p>How can a law hold for any order and any irregularity? The proof fits on squared paper. Each row is a box, and each column is a day. A square is filled if that box was in the warehouse on that day. Move the sliders until the picture is as irregular as possible, and then count the filled squares in two ways.</p>
<div data-fig="little"></div>
<div class="scroll"><table class="work"><tbody>
<tr><td>filled squares $= \sum W_i = n \cdot W$</td><td>count along the rows: each row is one box's stay</td></tr>
<tr><td>filled squares $= \sum L_t = T \cdot L$</td><td>count down the columns: each column is the stock of one day</td></tr>
<tr><td>$T \cdot L = n \cdot W$</td><td>the same squares</td></tr>
<tr><td>$L = \dfrac{n}{T} \cdot W = \lambda W$</td><td>divide by $T$. $n/T$ is the arrival rate $\lambda$</td></tr></tbody></table></div>
<p>This is the whole proof for a period that starts and ends empty. It is the trick from T1 again, one sum counted in two directions, like the box-weeks there. Now you can see why irregularity does no harm. If one box stays longer, a filled square is added. It is added to its row and to its column at the same time, so both counts grow by one. The two sides cannot separate, because they are the same squares.</p>
<p>If the warehouse is not empty at the start, the law still holds, as long as you count the boxes that were already there. {{ltl}} Over a long period, the difference disappears.</p>` },
  { id: 'use', lens: 'sc', title: 'One law, many names', html: R`
<p>In a factory, the same law is written with other letters. Throughput is what leaves per day, work in process is what is inside, and cycle time is how long one unit takes: {{ltl}}</p>
$$\text{throughput} = \frac{\text{work in process}}{\text{cycle time}}$$
<p>You have already used it without knowing its name. Take the eggs. The average stock in the evening was ${fmt(eggStock, 1)} boxes, and ${fmt(E.sold / 28, 1)} were sold per day. So a box stays</p>
$$W = \frac{L}{\lambda} = \frac{${fmt(eggStock, 1)}}{${fmt(E.sold / 28, 1)}} = ${fmt(E.dos, 1)} \text{ days}$$
<p>These are the days of supply from Part 4. Days of supply, turns, the DIO, DSO and DPO of a report are all Little's law in another costume. This is the reason why an amount divided by a flow is always a time.</p>
<p>A law with three quantities becomes valuable when one of them is hard to see, because the other two give it away. A supplier has 600 orders open and finishes 40 a day. A new order takes about $600/40 = 15$ days, whatever the salesperson promises. You did not need to ask him, only to count. In the same way you can plan space: if 200 containers arrive per week and stay 1.5 weeks, the yard needs room for 300 on average, and more on bad days.</p>
<p>The third use is the boldest. If the output stays the same and you cut the work in process by half, each order needs half the time, without any new machine. This is the core of lean production. But read the sentence again. "If the output stays the same" is a condition and not a promise. With too little work in process, a machine sometimes has nothing to do, and the output falls. How far you can go is the subject of lesson S17.</p>` },
  { id: 'drill3', lens: 'math', title: 'Practice: Little\'s law', html: R`<div data-drills="13-17"></div>` },
  /* ================= Part 8: Why queues grow ================= */
  { id: 'dock', lens: 'sc', title: 'A dock that is free, and a queue in front of it', html: R`
<p>Little's law says how waiting time and queue belong together. It does not say why there is a queue at all, and this is a real riddle. The warehouse that supplies our store has one dock. A truck arrives every 30 minutes on average, 16 trucks in a day of eight hours. Unloading takes 24 minutes on average. So the dock is busy for $24/30 = 80\%$ of the time, and there is enough time for everybody.</p>
<p>The drivers complain about waiting. The manager does not believe them: "The dock is free for more than an hour and a half every day." Who is right? Build such a day yourself. Begin without any variation, then switch on one kind after the other.</p>
<div data-fig="dock"></div>
<p>Both are right. Without variation nobody waits, even at 95%. Switch on one kind of variation, and a queue appears, although the averages have not changed. The reason is that time cannot be stored. When a truck comes late, the dock stands still, and these minutes are gone. When two trucks come together, the dock would need the lost minutes, and it cannot get them back. So the free time of the manager and the waiting of the drivers happen on the same day, at different hours.</p>
<p>This explains why there is a queue. It does not tell us how long it is, and for a decision we need this. So the rest of this part builds a model.</p>` },
  { id: 'spread', lens: 'math', title: 'A number for "irregular"', html: R`
<p>If variation is the cause, we must be able to measure it. Two suppliers send a truck every 30 minutes on average. Supplier A has gaps of 28, 32, 30, 30, and supplier B has gaps of 5, 60, 10, 45. The average is the same, so it cannot show the difference.</p>
<p>What differs is the distance from the average. Take the distance of each gap from the mean, square it, and average the squares. This is the <b>variance</b>. The squares prevent positive and negative distances from cancelling, but they also change the unit into "square minutes", so take the root at the end. The result is the [[standard deviation::A typical distance from the mean, in the same unit as the data]]. A standard deviation of 5 minutes is much for a gap of 10 and little for a gap of 300, so divide by the mean as well. This gives the [[coefficient of variation::Standard deviation divided by the mean. 0 means perfectly regular]], $c$:</p>
$$c = \frac{\text{standard deviation}}{\text{mean}}$$
<div class="scroll"><table class="work"><tbody>
<tr><td>B: distances from 30</td><td>$-25,\ 30,\ -20,\ 15$</td></tr>
<tr><td>Squares</td><td>$625,\ 900,\ 400,\ 225$, with the mean $537.5$</td></tr>
<tr><td>Standard deviation</td><td>$\sqrt{537.5} = 23.2$ minutes</td></tr>
<tr><td>$c$</td><td>$23.2/30 = 0.77$, so $c^2 = 0.60$</td></tr></tbody></table></div>
<p>For supplier A, the same steps give $c = ${fmt(Math.sqrt(2) / 30, 2)}$. As a rough guide, 0 is a clock and 0.5 is a well-organized process. At 1, the next event can come at any moment, no matter how long you have waited already. This last case sounds like the worst one, but for the next step it will be the most helpful. Lesson T3 returns to the variance in detail.</p>
<div data-ask="7"></div>` },
  { id: 'queue', lens: 'math', title: 'Derive the length of the queue', html: R`
<p>We now derive the length of a queue. It is the longest argument of this lesson, and it needs only things that you know. Why do we take the case in which everything is as random as possible? Because it is the easiest one: when the past does not matter, we do not have to remember it. The assumptions:</p>
<ol><li>In every minute a truck arrives with the same small probability, whatever happened before. On average $\lambda$ arrive per hour. Here $\lambda = 2$.</li><li>In every minute the truck at the dock is finished with the same small probability. A dock that is always busy finishes $\mu$ (mu) trucks per hour. Here $\mu = 60/24 = 2.5$.</li><li>There is one dock, nobody leaves the queue, and we look at a very long time.</li></ol>
<p>The [[utilization::Share of time that a machine, dock or person is busy]] is $\rho$ (rho) $= \lambda/\mu = 0.8$. It must be below 1, or the queue would grow for ever. Let $p_n$ be the share of the time with exactly $n$ trucks in the yard, including the one at the dock. If we knew all these shares, we could calculate everything else.</p>
<h3>Step 1. Count crossings</h3>
<p>Draw a line between "2 trucks" and "3 trucks". Each time the number goes up across the line, it must come down before it can go up again. So over a long time, both directions are equally frequent. Upward crossings happen while 2 trucks are there, at the rate $\lambda$. Downward crossings happen while 3 are there, at the rate $\mu$:</p>
$$\lambda\, p_2 = \mu\, p_3 \quad\Longrightarrow\quad p_3 = \rho\, p_2 \qquad \text{and in general} \quad p_{n} = \rho^{\,n} p_0$$
<p>Each share is the one before it, times 0.8. The figure shows what this means for a low and for a high utilization.</p>
<div data-fig="states"></div>
<h3>Step 2. The shares add up to 1</h3>
<p>We know all shares except the first one. Since the yard is always in some state, they must add up to 1, so we need $1 + \rho + \rho^2 + \rho^3 + \dots$ Call this sum $G$. If you multiply $G$ by $\rho$, you get the same sum without its first term, so $\rho G = G - 1$. Solve for $G$:</p>
$$G = \frac{1}{1 - \rho} \qquad\Longrightarrow\qquad p_0 = 1 - \rho$$
<p>The dock is empty for a share $1 - \rho = 20\%$ of the time. This is exactly what the manager said, so the model has passed its first test.</p>
<h3>Step 3. The average number</h3>
<p>$L$ is the average number of trucks in the yard. There is a clever way to count it. A yard with $n$ trucks has "at least 1", "at least 2", up to "at least $n$", which are exactly $n$ true statements. So $L$ is the sum of the shares of time in which these statements are true. The share for "at least $n$" is $\rho^n$, because it is $p_0(\rho^n + \rho^{n+1} + \dots) = p_0\, \rho^n G$.</p>
$$L = \rho + \rho^2 + \rho^3 + \dots = \rho G = \frac{\rho}{1 - \rho} = \frac{0.8}{0.2} = 4 \text{ trucks}$$
<h3>Step 4. From trucks to minutes</h3>
<p>Drivers do not care about the number of trucks. They care about time, and Little's law translates one into the other. $W = L/\lambda = 4/2 = 2$ hours in the yard. Take away the 24 minutes at the dock:</p>
$$W_q = 120 - 24 = 96 \text{ minutes of waiting}$$
<p>A dock that is free for 20% of the time makes trucks wait more than an hour and a half on average. This is what the model says.</p>
<div class="key"><p><b>Something does not fit.</b> In the figure at the start of this part, with both kinds of variation, 300 days gave an average of about 36 minutes. The model gives 96. Neither has a mistake in it. Look at the three assumptions again and write down your guess. Part 9 has the answer.</p></div>` },
  { id: 'formula', lens: 'math', title: 'The formula that fits most docks', html: R`
<p>Our result was for one special kind of dock. To use it elsewhere, look at what it is made of. Write step 4 with letters. With $t$ for the average unloading time, the waiting time is $\frac{\rho}{1-\rho}\, t$. Real processes are often less random than our model, and then the queue is shorter. The following approximation takes this into account. $c_a$ describes the gaps between arrivals and $c_s$ the unloading times: {{tue,tec}}</p>
$$W_q \approx \underbrace{\frac{c_a^2 + c_s^2}{2}}_{\text{variability}} \times \underbrace{\frac{\rho}{1 - \rho}}_{\text{utilization}} \times \underbrace{t}_{\text{time}}$$
<p>With $c_a = c_s = 1$ you get our result back. For arrivals that are completely random ($c_a = 1$) it is exact, whatever the unloading times look like. For other arrivals it is an approximation, good when the dock is very busy and usually somewhat too high. {{tue,tec}}</p>
<p>Ask it some questions for which you know the answer. With $c_a = c_s = 0$ there is no variation, and the waiting time is zero, even at 95%. This is what you built at the start of this part. When $\rho$ comes close to 1, the fraction grows without end, and so does the queue of a dock that has no free time left. And if unloading takes half as long at the same utilization, everybody waits half as long. The formula knows what you have seen with your own eyes.</p>
<p>It is a product of three things, and the one in the middle behaves very differently from the others. Move the utilization in the figure from 50% to 95% in steps of the same size, and compare what each step costs.</p>
<div data-fig="curve"></div>
<p>Between 50% and 60%, almost nothing happens. From 80% to 90%, the waiting time grows from ${fmt(wq(24))} to ${fmt(wq(27))} minutes. The denominator $1 - \rho$ is the free time, and the queue depends on the free time and not on the busy time. Going from 80% to 90% sounds like a little more work. In truth, it cuts the free time in half. This is why a plan with 95% utilization looks efficient in a spreadsheet and is a disaster in the yard.</p>
<div data-ask="8"></div>
<p>Since the three factors are multiplied, each of them is a way out. You can reduce the variability, the utilization, or the time per job. Most companies think only of the second one and buy capacity. It is often the most expensive of the three, and the next part shows how to choose.</p>` },
  /* ================= Part 9: Test it, then invest ================= */
  { id: 'simulate', lens: 'tech', title: 'Do not believe the formula. Test it', html: R`
<p>We still owe an answer. The model says 96 minutes, and the figure said 36. When a formula and an experiment disagree, do not choose the one that you like better. Build a second experiment that you understand completely.</p>
<p>A simulation of a dock needs only one thought. A truck finds the work that is left from the truck before it: its waiting time, plus its unloading time, minus the gap between the two arrivals. If the result is negative, the dock was free, and nobody waits. The little plus says this:</p>
$$\text{wait}_{i} = \big(\text{wait}_{i-1} + \text{service}_{i-1} - \text{gap}_i\big)^+$$
<div data-run="2"></div>
<p>Now with random numbers. <code>random.expovariate(1/30)</code> gives a random gap with the mean 30 and $c = 1$. The program compares three things: the formula, a dock that never closes, and our dock, which starts every morning with an empty yard.</p>
<div data-run="3"></div>
<p>The first two agree, so there is no mistake in the derivation. But the third one, our real day of 16 trucks, has only about 37 minutes. In the morning the yard is empty, and before the queue can reach its long-run size, the day is over. The third assumption was "a very long time", and for this dock it is not true.</p>
<p>Remember how this happened. The mathematics was right, the numbers were right, and the result would have been wrong by a factor of more than two. The mistake was in a sentence that is easy to skip.</p>` },
  { id: 'invest', lens: 'sc', title: 'Appointments or a faster dock?', html: R`
<p>Does it matter, if both numbers are high? It does as soon as money is involved. The warehouse has 250 working days, so 4,000 trucks a year. One hour of a waiting truck costs 200 thousand VND. Two offers are on the table, and each of them works on another factor of the formula:</p>
<div class="scroll"><table><thead><tr><th></th><th>Appointments</th><th>Faster unloading</th></tr></thead><tbody><tr><td>What it changes</td><td>Trucks come more regularly: $c_a^2$ falls from 1 to 0.25</td><td>Unloading takes 21.6 minutes instead of 24</td></tr><tr><td>Cost per year, million VND</td><td>40</td><td>120</td></tr></tbody></table></div>
<div data-ask="9"></div>
<p>By the formula, faster unloading brings the waiting time to ${fmt(wq(21.6), 1)} minutes, and each truck also leaves 2.4 minutes earlier. This is worth ${fmt((wq(24) - wq(21.6) + 2.4) * 4000 / 60 * .2, 0)} million a year, or ${fmt((wq(24) - wq(21.6) + 2.4) * 4000 / 60 * .2 - 120)} after its cost. The two offers look almost equal, and faster unloading is slightly ahead. A manager who trusts the formula would sign for the expensive one.</p>
<p>Now calculate the same for days that start with an empty yard.</p>
<div data-run="4"></div>
<p>The wrong assumption has not only made the waiting time too long. It has made one offer look better than the other. This is the real test of an assumption: not whether it is true, because it never is completely, but whether the decision would change without it.</p>
<div data-essay="1"></div>` },
  { id: 'drill6', lens: 'math', title: 'Practice: waiting times', html: R`<div data-drills="17-20"></div>` },
  /* ================= Part 10: When numbers mislead ================= */
  { id: 'harm', lens: 'data', title: 'When a measure starts to do harm', html: R`
<p>You now have good measures for service, stock, money and time. One danger is left, and it comes from the people who are measured. A measure describes what happens. When a bonus depends on it, people change what they do, and this may improve the work or only the number. In the figure, find out which trick belongs to which measure. You will notice that none of them needs a lie.</p>
<div data-fig="game"></div>
<p>How can you protect a measure? The first protection is the one from the beginning of this lesson. Put measures in pairs that pull against each other, such as fill rate with days of supply, because a trick that improves one of them usually damages the other. The second is an exact definition, including who may change a date. The third one is not technical at all. Talk to the people who do the work, since they know the tricks, and often they do not like them either.</p>
<p>Money is not everything that a chain should answer for. The same method works for energy per delivery, the share of goods that is thrown away, or accidents per year: define what is counted, divide by a fair base, and follow the trend.</p>` },
  { id: 'limits', lens: 'math', title: 'What an average cannot tell you', html: R`
<p>Nearly every number in this lesson was an average, so its limits are the limits of averages.</p>
<p>An average says nothing about the worst day. Little's law gives a yard for 300 containers, and on many days there will be more. Whoever builds the yard for exactly 300 has built it too small. An average also hides the parts that it is made of. The store as a whole has ${fmt(T.dos, 1)} days of supply. This is a mixture of eggs with ${fmt(B.E01.dos, 1)} and shampoo with ${fmt(B.S01.dos, 1)}, and the average product does not exist. And an average describes the period in which it was measured. For the past, Little's law is exact arithmetic. If you use it for next month, you assume that next month will be similar, and this is a forecast and no longer a law.</p>
<p>Two smaller things cause most of the everyday mistakes. Units must match: if $\lambda$ is per day, $W$ must be in days, and mixing days with weeks gives a result that is wrong by a factor of seven and still looks reasonable. And you must say how you counted. Our stock is the count in the evening. During the day there is more on the shelf, so the true average is a little higher. This is no problem as long as everybody who compares the number knows it.</p>` },
  { id: 'mixed', lens: 'math', title: 'Three longer problems', html: R`<p>The practice problems so far needed one or two steps. These need four or five, and nobody tells you which. Write the steps on paper before you calculate.</p><div data-drills="20-23"></div>` },
  { id: 'terms', lens: 'sc', title: 'Terms to know', html: R`
<div class="scroll"><table class="terms"><tbody>
<tr><td>KPI</td><td>Key performance indicator: one of the few measures that guide decisions</td></tr><tr><td>Fill rate</td><td>Units delivered from stock ÷ units asked for</td></tr><tr><td>OTIF</td><td>Share of orders that arrive on time and in full</td></tr><tr><td>Stockout</td><td>Demand arrives and the shelf is empty</td></tr><tr><td>COGS</td><td>What the sold goods cost the company</td></tr><tr><td>Gross margin</td><td>(Revenue − COGS) ÷ revenue</td></tr><tr><td>Inventory turns</td><td>COGS per year ÷ average inventory at cost</td></tr><tr><td>Days of supply</td><td>Average inventory ÷ COGS per day</td></tr><tr><td>Cash-to-cash cycle</td><td>Days of stock + days until customers pay − days until you pay</td></tr><tr><td>Throughput</td><td>Units finished per unit of time</td></tr><tr><td>Work in process, WIP</td><td>Units that have started and are not finished</td></tr><tr><td>Cycle time, lead time</td><td>Time that one unit spends in the system</td></tr></tbody></table></div>` }],
  mine: [[R`Explain it`, R`Explain to a manager why trucks have to wait at a dock that is free for 20% of the day. Use no formula. Use an example from daily life, such as a doctor or a cash desk.`], [R`Use it`, R`Find a queue or a store of things near you (unread messages, books, a canteen, laundry). Estimate two of the three numbers in Little's law and calculate the third one. Does the result fit what you see?`], [R`Doubt it`, R`Choose one number by which you or somebody you know is judged (a grade, a rating, the number of sales). What does it hide? How could somebody improve the number without improving the work? Which second number would you put beside it?`]],
  asks: [
    { q: 'Which pair of products needs a change in the order quantity most urgently?', opts: [['Eggs up, shampoo down', `Eggs have a fill rate of ${pc(B.E01.fill)} and only ${fmt(B.E01.dos, 1)} days of supply. Shampoo never runs out and holds ${fmt(B.S01.dos, 1)} days.`], ['Rice up, noodles down', 'Neither of them ever ran out, and both turn quickly.'], ['Shampoo up, eggs down', 'Look at the fill rate and at the days of supply again. It is the other way round.']] },
    { q: 'A shop has 5 orders. Four arrive complete. In the fifth, 1 of 20 units is missing. All orders have 20 units. What are the fill rate and the share of complete orders?', opts: [['99% and 80%', '99 of 100 units, but only 4 of 5 orders. Both numbers are correct.'], ['95% and 80%', '1 missing of 100 units, not of 20.'], ['80% and 99%', 'You swapped them. The fill rate counts units.']] },
    { q: 'A company has COGS of 7,300 a year and an average inventory of 600 at cost. How many days of supply is that?', num: 30, tol: .1, hint: 'COGS per day is $7300/365 = 20$.', why: '$600/20 = 30$ days. In turns: $7300/600 = 12.2$.' },
    { q: '10 boxes arrive per day and each stays 3 days. How many boxes are inside on average?', num: 30, tol: .1, hint: 'Today you find the boxes of today, of yesterday and of the day before.', why: 'Three days of arrivals are inside at any time: $10 \\times 3 = 30$.' },
    { q: 'Use the row of $D_c$ above. How much profit would be lost at the level $S = 75$? Each box earns 8.', num: sum(need(75)) * M, tol: .5, hint: 'Only two cycles ask for more than 75 boxes: 132 and 87.', why: `$(132-75) + (87-75) = 57 + 12 = 69$ boxes, and $69 \\times 8 = ${sum(need(75)) * M}$.` },
    { q: 'A supplier now offers eggs with a better box, so that less is broken. The loss overnight falls, everything else stays. What happens to the best level?', opts: [['It rises, because each evening on the shelf costs less', 'The saving of the next box is unchanged and its cost is lower. So more boxes are worth it.'], ['It falls, because fewer eggs need to be replaced', 'Compare the next box again. Its saving is the same. What happened to its cost?'], ['It stays, because customers ask for the same number', 'The demand is the same, but the best level depends on two sides.']] },
    { q: 'A product has the fill rate 98% and the cycle service level 60%. What describes it best?', opts: [['It runs out often, but only by a few units', '4 of 10 cycles end empty, and still only 2% of the units are missing.'], ['It runs out rarely, but then by many units', 'Then the cycle service level would be high.'], ['One of the two numbers must be wrong', 'They count different things: cycles and units.']] },
    { q: 'Unloading times of four trucks: 14, 34, 24, 24 minutes. The mean is 24. What is the coefficient of variation $c$? Two decimals.', num: Math.sqrt(50) / 24, tol: .012, hint: 'The distances are $-10, 10, 0, 0$. Average their squares over 4 trucks, then take the root.', why: `Squares: 100, 100, 0, 0. Their mean is 50. $\\sqrt{50} = 7.07$, and $7.07/24 = ${fmt(Math.sqrt(50) / 24, 2)}$.` },
    { q: 'Appointments make the arrivals more regular: $c_a^2 = 0.25$ instead of 1. Unloading stays at $c_s^2 = 1$, $\\rho = 0.8$ and $t = 24$. What is the waiting time in minutes?', num: 60, tol: .3, hint: 'First the variability part: $(0.25 + 1)/2$.', why: '$0.625 \\times \\frac{0.8}{0.2} \\times 24 = 0.625 \\times 96 = 60$ minutes.' },
    { q: 'Use the formula. Appointments bring the wait from 96 to 60 minutes for 4,000 trucks. What is the net benefit per year in million VND, after the cost of 40?', num: 440, tol: 1, hint: 'Minutes saved per truck, times trucks, divided by 60, times 0.2 million per hour. Then subtract the cost.', why: '$36 \\times 4000 / 60 = 2400$ hours. $2400 \\times 0.2 = 480$ million. $480 - 40 = 440$.' },
    { q: 'Before you program: calculate DIO for Walmart by hand. Use the average of the two inventories. One decimal.', num: W.dio, tol: .15, hint: `The average is $(56435 + 58851)/2 = 57643$. The cost of sales per day is $535395/365$.`, why: `$535395/365 = ${fmt(535395 / 365, 1).replace(',', '')}$ per day, and $57643 / ${fmt(535395 / 365, 1).replace(',', '')} = ${fmt(W.dio, 1)}$ days.` },
    { q: 'By how many percent were the inventories in October 2025 higher than at the end of January 2026 (58,851)? Whole percent.', num: (65354 / 58851 - 1) * 100, tol: .6, hint: 'Divide the larger by the smaller value and subtract 1.', why: `$65354/58851 = ${fmt(65354 / 58851, 3)}$, so about ${fmt((65354 / 58851 - 1) * 100)}% higher.` },
    { q: 'Product A: margin 20%, 12 turns a year. Product B: margin 50%, 3 turns a year. Which one earns more gross profit per dong of stock?', opts: [['Both earn the same', 'A: $\\frac{0.2}{0.8} \\times 12 = 3$. B: $\\frac{0.5}{0.5} \\times 3 = 3$.'], ['A, because it moves four times as fast', 'Its markup is only a quarter of B\'s. Calculate both.'], ['B, because its margin is higher', 'It earns more each time, but not as often. Calculate both.']] },
    { q: 'What does the change cost the two companies together per year, in million VND? The company saves 8% of 900, the supplier pays 14% of 900.', num: 54, tol: .5, hint: 'Supplier: $0.14 \\times 900$. Company: $0.08 \\times 900$.', why: 'The supplier pays 126 more and the company saves 72. Together they lose $126 - 72 = 54$ million a year.' }],
  essays: [
    { q: 'The owner asks: "So shall I set the level for eggs to 87?" Answer in 60 to 120 words. Give a recommendation, its value, and the reason why you are not certain.', min: 50, answer: R`<p>Yes, raise the level, but treat 87 as a first try. In these 28 days it would have reduced lost profit plus spoiled eggs from ${fmt(now.total)} to ${fmt(B87.total)} thousand VND. Most of the benefit comes from one cycle in which a delivery did not come. If the supplier becomes reliable, a much lower level is enough. The result also depends on the guess that 2% is lost overnight: with 5%, today's 62 would be the best level. So please count broken and old eggs every evening for two weeks, and ask the supplier about the missing delivery. Then we calculate again.</p>`, points: ['A clear recommendation in the first sentence', `The value in money and its period: about ${Math.round(now.total) - Math.round(B87.total)} thousand VND in four weeks`, 'The one missed delivery, or the fact that a single cycle decides', 'The 2% as a guess, and what happens if it is wrong', 'A next step that reduces the uncertainty'] },
    { q: 'Write to the manager of the warehouse, 80 to 150 words. Which offer do you recommend? Explain why the textbook formula and your simulation disagree, in words that a manager understands.', min: 60, answer: R`<p>I recommend appointments. On a normal day of 16 trucks they shorten the average wait from about 37 to about 26 minutes. That is worth about 150 million VND a year and costs 40. Faster unloading saves about 8 minutes of waiting and 2.4 minutes at the dock. That is worth about 145 million and costs 120.</p><p>The usual formula shows much larger savings and puts the two offers almost level. It describes a dock that works day and night, where the queue has time to grow. Ours starts every morning with an empty yard, so the long queues never fully build up.</p><p>Two things I do not know: whether the drivers will keep their appointments, and whether trucks really come evenly over the day. We should write down arrival times for two weeks before we sign.</p>`, points: ['One clear recommendation', 'Net value: the benefit minus the cost, for both offers', 'The reason for the disagreement: the formula describes the long run, a day starts empty', 'No formulas and no Greek letters in a letter to a manager', 'An assumption that could be wrong, and how to check it'] },
    { q: 'You advise the company. Write 80 to 150 words: should it pay after 90 days, or make another agreement with the supplier? Name the range of prices that both sides accept, and one risk that the interest calculation does not show.', min: 60, answer: R`<p>Do not extend to 90 days. Offer to keep 45 days in exchange for a lower price. The extension saves the company 72 million VND a year in interest and costs the supplier 126 million. So any price reduction between 72 and 126 million a year is better for both than the extension. On purchases of ${fmt(annual)} million, this is between ${fmt(72 / annual * 100, 1)}% and ${fmt(126 / annual * 100, 1)}%. A reduction of about 1.4% shares the advantage.</p><p>There is also a risk that no interest rate shows. A small supplier without cash buys less material, delivers late or closes. Finding a new one could cost far more than 72 million. And the cash-to-cash number would have looked excellent until that day.</p>`, points: ['Both effects in money: 72 saved, 126 lost', 'The range between 72 and 126 million, or about 1.0% to 1.7% of the price', 'The view of the whole chain, not of one company', 'A risk beyond interest: late deliveries, lower quality or a supplier that fails'] }],
  runs: [
    { files: 1, task: 'Complete <code>replay</code>. On a day with a delivery the shelf goes back to <code>level</code>. Then customers take what is there. Return the lost units, and the sum of the evening stock over all days.', start: READ + R`
def replay(sku, level):
    stock = level
    lost = 0
    evenings = 0
    for r in rows:
        if r["sku"] == sku:
            if r["received"] > 0:
                stock = level
            # how many are sold, how many are lost, what is left?

            evenings += stock
    return lost, evenings

print(replay("E01", 62))
print(replay("E01", 87))`, check: R`
a, b, c = replay("E01", 62), replay("E01", 87), replay("M01", 46)
assert a[0] == ${now.short}, "At level 62 the lost boxes should be ${now.short}, as in the table above. You can sell at most what is on the shelf."
assert a[1] == ${now.eve}, "The lost units are right. The evening stock is what remains after the sales of the day."
assert b == (${plan('E01', 87).short}, ${plan('E01', 87).eve}) and c == (${milkNow.short}, ${milkNow.eve}), "Level 62 works, but another level or product does not. Use the names level and sku, not fixed values."`, hint: '<code>sold = min(stock, r["asked"])</code>. Then update <code>lost</code> and <code>stock</code>.', answer: READ + REP + R`
print(replay("E01", 62))
print(replay("E01", 87))`, done: 'The replay with level 62 gives the same lost units as the original file. If a model cannot repeat the past, do not ask it about other levels.' },
    { files: 1, task: 'Write <code>total(sku, level)</code>: lost profit plus 2% of the evening stock at cost. Then set <code>best</code> to a dictionary with the cheapest level for <code>"E01"</code> and <code>"M01"</code>. Try all levels from 20 to 170.', start: READ + REP + R`
cost = {"E01": 24, "M01": 27}
profit = {"E01": 8, "M01": 9}

def total(sku, level):


best = {}


print(best)`, check: R`
assert abs(total("E01", 62) - ${now.total.toFixed(4)}) < .01, "total('E01', 62) should be 848 for lost profit plus 281.28 for spoiled eggs."
assert best.get("E01") == ${B87.level}, "The cheapest level for eggs should be ${B87.level}. Keep the level with the smallest total."
assert best.get("M01") == ${milk.level}, "Eggs are right. For milk, use its own cost and profit."`, hint: 'For one product: <code>min(range(20, 171), key=lambda s: total(sku, s))</code> gives the level with the smallest total. A normal loop with <code>if</code> works as well.', answer: READ + REP + R`
cost = {"E01": 24, "M01": 27}
profit = {"E01": 8, "M01": 9}

def total(sku, level):
    lost, evenings = replay(sku, level)
    return lost * profit[sku] + 0.02 * evenings * cost[sku]

best = {}
for sku in ["E01", "M01"]:
    lowest = None
    for level in range(20, 171):
        t = total(sku, level)
        if lowest is None or t < lowest:
            lowest = t
            best[sku] = level

print(best)
for sku in best:
    print(sku, round(total(sku, best[sku])))`, done: `Milk should go from 46 to ${milk.level}. Its total falls from ${fmt(milkNow.total)} to ${fmt(milk.total)}. Before you believe it, read the next section.` },
    { task: 'Complete <code>waits</code>. Both lists have one entry per truck. <code>gaps[i]</code> is the time between truck <code>i-1</code> and truck <code>i</code>. The first truck finds an empty yard.', start: R`
def waits(gaps, services):
    result = [0]
    for i in range(1, len(gaps)):


    return result

print(waits([0, 25, 35, 20], [30, 20, 40, 15]))`, check: R`
w = waits([0, 25, 35, 20], [30, 20, 40, 15])
assert len(w) == 4, "The list needs one waiting time for each truck."
assert min(w) >= 0, "A waiting time is never negative. Use max(0, ...)."
assert w == [0, 5, 0, 20], "Do it by hand for truck 2: it waits 0 + 30 - 25 = 5 minutes. Use the wait and the service of the truck before."
assert waits([0, 10, 10], [30, 30, 30]) == [0, 20, 40], "Waiting must add up from truck to truck when the gaps are short."`, hint: 'The truck before is <code>i - 1</code>: <code>result[i-1] + services[i-1] - gaps[i]</code>. Put it into <code>max(0, …)</code> and append it.', answer: R`
def waits(gaps, services):
    result = [0]
    for i in range(1, len(gaps)):
        left = result[i-1] + services[i-1] - gaps[i]
        result.append(max(0, left))
    return result

print(waits([0, 25, 35, 20], [30, 20, 40, 15]))`, done: 'One line of arithmetic, repeated, is a complete simulation of a dock.' },
    { task: 'The function is ready. Set <code>formula</code> to the waiting time by the formula, <code>long_run</code> to one "day" with 100,000 trucks, and <code>real_day</code> to the average of 4,000 days with 16 trucks.', start: SIM + R`
def gap():
    return random.expovariate(1/30)

def service():
    return random.expovariate(1/24)

random.seed(1)
rho = 24 / 30
formula = 
long_run = 
real_day = 
print(round(formula, 1), round(long_run, 1), round(real_day, 1))`, check: R`
assert abs(formula - 96) < .1, "The formula with both c equal to 1 is rho / (1 - rho) * 24."
assert 78 < long_run < 116, "long_run should be near 96: average_wait(gap, service, 100000, 1)."
assert 33 < real_day < 41, "real_day should be near 37: 16 trucks, 4,000 days."`, hint: 'Pass the functions without brackets: <code>average_wait(gap, service, 100000, 1)</code>.', answer: SIM + R`
def gap():
    return random.expovariate(1/30)

def service():
    return random.expovariate(1/24)

random.seed(1)
rho = 24 / 30
formula = rho / (1 - rho) * 24
long_run = average_wait(gap, service, 100000, 1)
real_day = average_wait(gap, service, 16, 4000)
print(round(formula, 1), round(long_run, 1), round(real_day, 1))`, done: 'Change the seed and run it again. Even 100,000 trucks do not give exactly 96. A simulation has an error too, and stage 1 teaches you to measure it.' },
    { task: 'Set <code>base</code>, <code>appointments</code> and <code>faster</code> to the average waits of 16-truck days. Then set <code>net_a</code> and <code>net_f</code>: the benefit minus the cost, in million VND a year. Do not forget the 2.4 minutes that faster unloading saves at the dock.', start: SIM + R`
def gap(): return random.expovariate(1/30)
def regular_gap(): return random.gammavariate(4, 7.5)   # mean 30, c squared 0.25
def service(): return random.expovariate(1/24)
def fast_service(): return random.expovariate(1/21.6)

random.seed(2)
base = average_wait(gap, service, 16, 6000)
appointments = 
faster = 

hours = 4000 / 60        # hours per year for each minute saved per truck
net_a = 
net_f = 
print(round(base, 1), round(appointments, 1), round(faster, 1))
print(round(net_a), round(net_f))`, check: R`
assert 34 < base < 40, "Do not change the line for base."
assert 23 < appointments < 28.5, "Appointments change the gaps, not the service: use regular_gap and service."
assert 25.5 < faster < 31, "Faster unloading changes the service, not the gaps."
assert abs(net_a - ((base - appointments) * hours * .2 - 40)) < .5, "net_a: minutes saved, times hours, times 0.2 million per hour, minus 40."
assert abs(net_f - ((base - faster + 2.4) * hours * .2 - 120)) < .5, "net_f: add the 2.4 minutes at the dock to the minutes of waiting saved, and subtract 120."`, hint: 'One minute saved for every truck is <code>4000 / 60</code> hours, and each hour is worth 0.2 million.', answer: SIM + R`
def gap(): return random.expovariate(1/30)
def regular_gap(): return random.gammavariate(4, 7.5)   # mean 30, c squared 0.25
def service(): return random.expovariate(1/24)
def fast_service(): return random.expovariate(1/21.6)

random.seed(2)
base = average_wait(gap, service, 16, 6000)
appointments = average_wait(regular_gap, service, 16, 6000)
faster = average_wait(gap, fast_service, 16, 6000)

hours = 4000 / 60        # hours per year for each minute saved per truck
net_a = (base - appointments) * hours * 0.2 - 40
net_f = (base - faster + 2.4) * hours * 0.2 - 120
print(round(base, 1), round(appointments, 1), round(faster, 1))
print(round(net_a), round(net_f))`, done: 'The formula promised more than 400 million for each offer and saw them almost level. On real days appointments are clearly ahead, and faster unloading hardly pays for itself.' },
    { task: 'Write <code>measures(c)</code>. It returns DIO, DSO, DPO and the cash-to-cash cycle, in this order. Use the average of the two values of each list.', start: R`
walmart = {"revenue": 713163, "cogs": 535395, "receivables": [9975, 11172],
           "inventory": [56435, 58851], "payables": [58666, 63061]}
nike = {"revenue": 46398, "cogs": 26487, "receivables": [4717, 5931],
        "inventory": [7489, 7501], "payables": [3479, 3600]}

def measures(c):


for c in [walmart, nike]:
    print([round(x, 1) for x in measures(c)])`, check: R`
w, n = measures(walmart), measures(nike)
assert len(w) == 4, "Return four numbers: DIO, DSO, DPO, cash-to-cash."
assert abs(w[0] - ${W.dio}) < .05, "DIO uses the average inventory and the cost of sales per day."
assert abs(w[1] - ${W.dso}) < .05, "DSO uses revenue, because receivables are recorded at selling price."
assert abs(w[2] - ${W.dpo}) < .05, "DPO uses the cost of sales."
assert abs(w[3] - ${W.ccc}) < .05 and abs(n[3] - ${N.ccc}) < .05, "Cash-to-cash is DIO + DSO - DPO."`, hint: 'A small helper makes it short: <code>def mean(a): return sum(a) / len(a)</code>.', answer: R`
walmart = {"revenue": 713163, "cogs": 535395, "receivables": [9975, 11172],
           "inventory": [56435, 58851], "payables": [58666, 63061]}
nike = {"revenue": 46398, "cogs": 26487, "receivables": [4717, 5931],
        "inventory": [7489, 7501], "payables": [3479, 3600]}

def measures(c):
    mean = lambda a: sum(a) / len(a)
    dio = mean(c["inventory"]) / (c["cogs"] / 365)
    dso = mean(c["receivables"]) / (c["revenue"] / 365)
    dpo = mean(c["payables"]) / (c["cogs"] / 365)
    return dio, dso, dpo, dio + dso - dpo

for c in [walmart, nike]:
    print([round(x, 1) for x in measures(c)])`, done: `Walmart waits about ${fmt(W.ccc)} days for its money, Nike about ${fmt(N.ccc)}. Most of the difference is inventory, and a good part is customers: Walmart is paid at the checkout, Nike sends invoices to shops.` }],
  drills: [
    { s: 'Fill rate over several days', make: r => { const a = [r.int(20, 60), r.int(20, 60), r.int(20, 60)], l = [0, r.int(2, 15), r.int(1, 10)], A = a.reduce((x, y) => x + y), S = A - l[1] - l[2]; return { q: `Customers asked for ${a.join(', ')} units on three days. The store sold ${a.map((v, i) => v - l[i]).join(', ')}. What is the fill rate in percent? One decimal.`, num: S / A * 100, tol: .06, hint: 'First two sums, then one division.', steps: [`Sold: ${S}. Asked: ${A}.`, `$${S}/${A} = ${fmt(S / A * 100, 1)}\\%$`] }; } },
    { s: 'Complete orders', make: r => { const p = r.pick([95, 97, 98, 99]), n = r.pick([5, 8, 10, 12, 20]), v = (p / 100) ** n * 100; return { q: `Each line of an order is complete with probability ${p}%, independently. What percentage of orders with ${n} lines are complete? One decimal.`, num: v, tol: .06, hint: 'All lines must be complete at the same time. Multiply.', steps: [`$${p / 100}^{${n}}$`, `$= ${fmt(v, 1)}\\%$`] }; } },
    { s: 'Lost profit', make: r => { const c = r.int(10, 40), m = r.int(4, 15), a = r.int(200, 400), s = a - r.int(15, 60); return { q: `Asked for: ${a}. Sold: ${s}. Price ${c + m}, cost ${c}. What is the lost profit?`, num: (a - s) * m, hint: 'What was lost is the profit on each missing unit, not its price.', steps: [`Lost units: $${a} - ${s} = ${a - s}$`, `Profit per unit: $${c + m} - ${c} = ${m}$`, `$${a - s} \\times ${m} = ${(a - s) * m}$`] }; } },
    { s: 'Lost profit at a level', make: r => { const S = r.int(8, 14) * 5, m = r.int(3, 12), d = Array.from({ length: 5 }, () => S + r.int(-20, 25)); if (!d.some(x => x > S)) d[2] = S + 9; const x = d.map(v => plus(v - S)), t = sum(x); return { q: `The shelf is filled up to $S = ${S}$ at each delivery. In five cycles customers asked for ${d.join(', ')} units. Each unit earns ${m}. How much profit was lost?`, num: t * m, hint: '$(D_c - S)^+$ for each cycle, then the sum, then the profit per unit.', steps: [`Missing per cycle: ${x.join(', ')}`, `Sum: ${t} units`, `$${t} \\times ${m} = ${t * m}$`] }; } },
    { s: 'Is a higher level worth it?', make: r => { const S = r.int(8, 14) * 5, k = r.pick([5, 10]), m = r.int(4, 12), h = r.int(8, 30) * 10 / 10, d = Array.from({ length: 6 }, () => S + r.int(-15, 22)); if (!d.some(x => x > S)) d[1] = S + k + 3; const lost = v => sum(d.map(x => plus(x - v))), a = lost(S), b = lost(S + k), g = (a - b) * m - h; return { q: `Six cycles asked for ${d.join(', ')} units. A unit earns ${m}. The level rises from ${S} to ${S + k}, and the extra stock costs ${h} in total over this time. What is the net gain? It can be negative.`, num: g, hint: 'Lost units at both levels first. Only the difference counts.', steps: [`Lost at ${S}: ${a} units. Lost at ${S + k}: ${b} units.`, `Saved: $${a} - ${b} = ${a - b}$ units, worth $${a - b} \\times ${m} = ${(a - b) * m}$`, `$${(a - b) * m} - ${h} = ${g}$`] }; } },
    { s: 'Level for a target fill rate', make: r => { const S0 = r.int(6, 10) * 10, d = [S0 - r.int(5, 20), S0 + r.int(12, 30), S0 - r.int(1, 15), S0 + r.int(2, 10)], A = sum(d), miss = Math.max(1, Math.floor(A * r.pick([.02, .03, .05]))), a = Math.max(...d), b = [...d].sort((x, y) => y - x)[1]; const S = a - miss >= b ? a - miss : (a + b - miss) / 2, need = Math.ceil(S - 1e-9), lost = sum(d.map(x => plus(x - need))); return { q: `Four cycles asked for ${d.join(', ')} units, ${A} in total. At most ${miss} units may be missing over all four cycles. What is the lowest whole-number level that is enough?`, num: need, hint: `Start below the largest demand, ${a}, and ask how many units are missing. Then look at the second largest, ${b}.`, steps: [`If only the largest cycle runs short, the level is at least $${a} - ${miss} = ${a - miss}$.`, a - miss >= b ? `This is not below ${b}, so no other cycle runs short.` : `This is below ${b}, so two cycles run short: $(${a} - S) + (${b} - S) \\leq ${miss}$, which gives $S \\geq ${fmt(S, 1)}$.`, `The lowest level is ${need}. Then ${lost} units are missing.`] }; } },
    { s: 'Turns', make: r => { const t = r.int(3, 20), inv = r.int(4, 40) * 50; return { q: `COGS is ${fmt(t * inv)} a year. Average inventory at cost is ${fmt(inv)}. How many turns a year?`, num: t, tol: .06, hint: 'How often does the inventory fit into the COGS?', steps: [`$${t * inv}/${inv} = ${t}$`] }; } },
    { s: 'Turns from a short period', make: r => { const cg = r.int(20, 90) * 100, d = r.pick([28, 30, 91]), inv = r.int(10, 40) * 100, v = cg * 365 / d / inv; return { q: `In ${d} days COGS was ${fmt(cg)}. Average inventory was ${fmt(inv)}. How many turns a year (365 days)? One decimal.`, num: v, tol: .06, hint: 'Scale COGS to a full year first.', steps: [`Per year: $${cg} \\times 365/${d} = ${fmt(cg * 365 / d)}$`, `Divide: $${fmt(cg * 365 / d).replace(/,/g, '')}/${inv} = ${fmt(v, 1)}$`] }; } },
    { s: 'Days of supply', make: r => { const day = r.int(8, 60), d = r.int(4, 40), inv = day * d; return { q: `The store sells goods that cost ${day} per day. Its stock is worth ${fmt(inv)} at cost. How many days does the stock last?`, num: d, tol: .06, hint: 'Stock divided by use per day.', steps: [`$${inv}/${day} = ${d}$ days`] }; } },
    { s: 'Cash-to-cash', make: r => { const a = r.int(5, 70), b = r.int(0, 60), c = r.int(10, 75); return { q: `Stock lasts ${a} days. Customers pay after ${b} days. The company pays its suppliers after ${c} days. What is the cash-to-cash cycle in days? It can be negative.`, num: a + b - c, hint: 'Time in stock and waiting for money are added. The credit from the supplier is subtracted.', steps: [`$${a} + ${b} - ${c} = ${a + b - c}$`, a + b - c < 0 ? 'Negative: the suppliers finance the goods.' : 'The company finances the goods for this long.'] }; } },
    { s: 'Cash-to-cash from a report', make: r => { const c = r.int(2, 9) * 365, v = Math.round(c * r.pick([1.25, 1.5, 2])), i = [r.int(20, 60), r.int(20, 60)].map(d => c / 365 * d), a = r.int(5, 50), p = r.int(20, 70), ar = Math.round(v / 365 * a), ap = c / 365 * p, dio = (i[0] + i[1]) / 2 / c * 365, dso = ar / v * 365, x = dio + dso - p; return { q: `Million VND: revenue ${fmt(v)}, cost of sales ${fmt(c)}. Inventory was ${fmt(i[0])} at the start and ${fmt(i[1])} at the end of the year. Average receivables ${fmt(ar)}, average payables ${fmt(ap)}. What is the cash-to-cash cycle in days? One decimal.`, num: x, tol: .11, hint: 'Inventory and payables: divide by the cost of sales per day. Receivables: divide by revenue per day.', steps: [`DIO: $${fmt((i[0] + i[1]) / 2, 1)} / (${c}/365) = ${fmt(dio, 1)}$`, `DSO: $${ar} / (${v}/365) = ${fmt(dso, 1)}$`, `DPO: $${ap} / (${c}/365) = ${p}$`, `$${fmt(dio, 1)} + ${fmt(dso, 1)} - ${p} = ${fmt(x, 1)}$ days`] }; } },
    { s: 'GMROI', make: r => { const cost = r.int(20, 80), k = r.pick([.25, .5, .6, .8, 1]), price = cost * (1 + k), units = r.int(20, 90) * 10, stock = r.int(3, 25) * 5, v = units * cost * k / (stock * cost); return { q: `A product costs ${cost} and sells for ${fmt(price, price % 1 ? 2 : 0)}. The store sells ${units} units a year and has ${stock} in stock on average. How much gross profit does each dong of stock bring per year? One decimal.`, num: v, tol: .06, hint: 'Markup times turns.', steps: [`Markup: $(${fmt(price, price % 1 ? 2 : 0)} - ${cost})/${cost} = ${k}$`, `Turns: $${units}/${stock} = ${fmt(units / stock, 2)}$`, `$${k} \\times ${fmt(units / stock, 2)} = ${fmt(v, 1)}$`] }; } },
    { s: 'Who pays for later payment?', make: r => { const d = r.int(5, 40), k = r.pick([15, 30, 45]), a = r.pick([5, 6, 8]), b = a + r.pick([4, 5, 7]), D = d * k, v = D * (b - a) / 100; return { q: `A company buys for ${d} million VND a day and starts to pay ${k} days later than before. Its interest rate is ${a}% a year, its supplier's is ${b}%. How much do both together lose per year, in million VND? Two decimals.`, num: v, tol: .011, hint: 'The extra debt is a stock: flow times time. Then compare the two interest rates.', steps: [`Extra debt: $${d} \\times ${k} = ${D}$ million`, `The company saves $${a}\\% \\times ${D} = ${fmt(D * a / 100, 2)}$. The supplier pays $${b}\\% \\times ${D} = ${fmt(D * b / 100, 2)}$.`, `Together they lose ${fmt(v, 2)} million a year.`] }; } },
    { s: 'How many inside?', make: r => { const l = r.int(5, 60), w = r.int(2, 14); return { q: `${l} pallets arrive per day and stay ${w} days on average. How many pallets are inside on average?`, num: l * w, hint: '$L = \\lambda W$', steps: [`$${l} \\times ${w} = ${l * w}$`] }; } },
    { s: 'How long does it take?', make: r => { const t = r.int(5, 40), w = r.int(3, 20); return { q: `A workshop has ${t * w} open orders and finishes ${t} per day. How many days does a new order take on average?`, num: w, hint: 'Solve $L = \\lambda W$ for $W$.', steps: ['$W = L/\\lambda$', `$${t * w}/${t} = ${w}$ days`] }; } },
    { s: 'Mind the units', make: r => { const wk = r.int(3, 20) * 7, d = r.int(3, 12); return { q: `${wk} containers arrive per <b>week</b>. Each stays ${d} <b>days</b>. How many are in the yard on average?`, num: wk / 7 * d, tol: .06, hint: 'Bring both to days first.', steps: [`Per day: $${wk}/7 = ${wk / 7}$`, `$${wk / 7} \\times ${d} = ${wk / 7 * d}$`, `If you got ${wk * d}, you mixed weeks and days.`] }; } },
    { s: 'What must change?', make: r => { const t = r.int(10, 40), w = r.int(8, 20), g = w - r.int(2, 5); return { q: `A plant finishes ${t} units a day and has ${t * w} in process. Management wants a cycle time of ${g} days with the same output. How many units must leave the shop floor?`, num: t * (w - g), hint: 'Which work in process fits the new cycle time?', steps: [`Target: $${t} \\times ${g} = ${t * g}$`, `Reduction: $${t * w} - ${t * g} = ${t * (w - g)}$`] }; } },
    { s: 'Wait at a dock', make: r => { const gap = r.pick([20, 30, 40, 60]), p = r.pick([.5, .6, .75, .8, .9]), t = gap * p, ca = r.pick([0, .25, .5, 1]), cs = r.pick([.25, .5, 1]), v = (ca + cs) / 2 * p / (1 - p) * t; return { q: `A truck arrives every ${gap} minutes on average. Unloading takes ${fmt(t, t % 1 ? 1 : 0)} minutes. $c_a^2 = ${ca}$ and $c_s^2 = ${cs}$. What is the average waiting time in minutes by the formula? One decimal.`, num: v, tol: .06, hint: 'Three factors: variability, utilization, time.', steps: [`$\\rho = ${fmt(t, t % 1 ? 1 : 0)}/${gap} = ${p}$, so $\\frac{\\rho}{1-\\rho} = ${fmt(p / (1 - p), 2)}$`, `Variability: $(${ca} + ${cs})/2 = ${(ca + cs) / 2}$`, `$${(ca + cs) / 2} \\times ${fmt(p / (1 - p), 2)} \\times ${fmt(t, t % 1 ? 1 : 0)} = ${fmt(v, 1)}$ minutes`] }; } },
    { s: 'Follow four trucks', make: r => { const g = [r.int(10, 40), r.int(10, 40), r.int(10, 40)], s = [r.int(20, 45), r.int(20, 45), r.int(20, 45)], w = [0]; g.forEach((x, i) => w.push(plus(w[i] + s[i] - x))); return { q: `The first truck finds a free dock. The gaps to the next three trucks are ${g.join(', ')} minutes. Unloading the first three trucks takes ${s.join(', ')} minutes. How long does the fourth truck wait?`, num: w[3], hint: 'Go truck by truck: wait before + unloading before − gap, but never below 0.', steps: g.map((x, i) => `Truck ${i + 2}: $${w[i]} + ${s[i]} - ${x} = ${w[i] + s[i] - x}$${w[i] + s[i] < x ? ', so it waits 0 minutes' : ` minutes${i < 2 ? '' : ` of waiting: ${w[3]}`}`}`) }; } },
    { s: 'How many trucks in the yard?', make: r => { const l = r.pick([2, 3, 4, 5]), p = r.pick([.5, .75, .8, .9]), Ls = p / (1 - p), W1 = Ls / l * 60, t = p / l * 60, v = W1 - t; return { q: `${l} trucks arrive per hour, completely at random. The dock is busy ${p * 100}% of the time, and unloading times are completely random as well. How many minutes does a truck wait <b>before</b> unloading, on average? One decimal.`, num: v, tol: .06, hint: 'First the average number in the yard, then Little\'s law, then subtract the unloading time.', steps: [`$L = \\frac{${p}}{${fmt(1 - p, 2)}} = ${fmt(Ls, 1)}$ trucks in the yard`, `$W = L/\\lambda = ${fmt(Ls, 1)}/${l}$ hours $= ${fmt(W1, 1)}$ minutes`, `Unloading takes $\\rho/\\lambda = ${p}/${l}$ hours $= ${fmt(t, 1)}$ minutes. Waiting: $${fmt(W1, 1)} - ${fmt(t, 1)} = ${fmt(v, 1)}$`] }; } },
    { s: 'From rows to days of supply', make: r => { const c = r.int(5, 40), d = r.pick([28, 30]), sold = r.int(6, 20) * d, e = [r.int(40, 200), r.int(40, 200), r.int(40, 200), r.int(40, 200)], a = e.reduce((x, y) => x + y) / 4, now = a / (sold / d), goal = Math.max(2, Math.floor(now) - r.int(2, 4)), v = Math.max(0, (now - goal) * sold / d * c); return { q: `In ${d} days a store sold ${fmt(sold)} units that cost ${c} each. The stock on four evenings, one per week, was ${e.join(', ')} units. The owner wants ${goal} days of supply. How much money becomes free?`, num: v, tol: .6, hint: 'Average stock, use per day, days today, difference in days, then back to money.', steps: [`Average stock: $${fmt(a, 2)}$ units. Sold per day: $${sold}/${d} = ${sold / d}$`, `Days of supply today: $${fmt(a, 2)}/${sold / d} = ${fmt(now, 2)}$`, `Stock at ${goal} days: $${goal} \\times ${sold / d} = ${goal * sold / d}$ units, so ${fmt(a - goal * sold / d, 2)} units too many`, `$${fmt(a - goal * sold / d, 2)} \\times ${c} = ${fmt(v, 0)}$`] }; } },
    { s: 'What does better service bring?', make: r => { const f = r.pick([80, 84, 88, 90, 92]), g = r.pick([95, 96, 98]), A = r.int(10, 40) * 100, c = r.int(10, 50), m = r.int(3, 12), ex = r.int(10, 60), h = r.pick([1, 1.5, 2]), S = A * f / 100, gain = A * (g - f) / 100 * m, cost = ex * c * h / 100, v = gain - cost; return { q: `A product sold ${fmt(S)} units last month with a fill rate of ${f}%. It costs ${c} and earns ${m} per unit. With ${ex} more units in stock the fill rate would be ${g}%. Holding stock costs ${h}% of its value per month. What is the net gain per month? One decimal.`, num: v, tol: .11, hint: 'First find out how many units customers asked for. The sales are only a part of them.', steps: [`Asked for: $${S}/${f / 100} = ${A}$`, `Extra sales: $${A} \\times (${g}\\% - ${f}\\%) = ${fmt(A * (g - f) / 100)}$ units, worth ${fmt(gain)}`, `Extra stock: $${ex} \\times ${c} = ${ex * c}$, which costs $${h}\\%$: ${fmt(cost, 1)}`, `$${fmt(gain)} - ${fmt(cost, 1)} = ${fmt(v, 1)}$`] }; } },
    { s: 'Two stations, one flow', make: r => { const l = r.int(4, 20) * 5, a = r.int(2, 9), b = r.int(2, 9), k = r.pick([10, 20, 25, 40]), back = l * k / 100, inB = back * b, v = (l * a + inB) / l; return { q: `${l} parcels arrive per day. Every parcel spends ${a} days in sorting. ${k}% of them then go to a repair station and stay ${b} days there. The others leave at once. How many days does an average parcel spend in the building? Two decimals.`, num: v, tol: .011, hint: "Use Little's law for each station, add the parcels, then use it once more for the building.", steps: [`In sorting: $${l} \\times ${a} = ${l * a}$ parcels`, `Into repair: $${l} \\times ${k}\\% = ${fmt(back, 2)}$ per day, so $${fmt(back, 2)} \\times ${b} = ${fmt(inB, 2)}$ parcels inside`, `Building: $${l * a} + ${fmt(inB, 2)} = ${fmt(l * a + inB, 2)}$ parcels`, `$${fmt(l * a + inB, 2)}/${l} = ${fmt(v, 2)}$ days`] }; } }],
  quiz: [
    { q: 'A company raised its inventory turns from 6 to 8 while COGS stayed the same. What happened to average inventory?', opts: [['It fell by 25%', 'Inventory = COGS / turns. The ratio is $6/8 = 0.75$.'], ['It rose by 33%', 'Turns rose by 33%. Inventory moves the other way.'], ['It fell by 33%', 'Take $1 - 6/8$, not $8/6 - 1$.'], ['It did not change', 'With the same COGS, turns can only change if inventory changes.']] },
    { q: 'A warehouse reports a line fill rate of 98%. A typical order has 20 lines, and customers say that a third of their orders is incomplete. Who is right?', opts: [['Both can be right', '$0.98^{20} = 0.67$. If the lines are independent, a third of the orders misses at least one line.'], ['The warehouse, because 98% leaves only 2% for errors', '2% of the lines, not of the orders. How many lines does one order have?'], ['The customers, so the 98% must be wrong', 'Calculate the chance that all 20 lines are complete.'], ['Neither, because the two numbers cannot be compared', 'They can: an order is complete if all of its lines are.']] },
    { q: 'An office finishes 15 requests per day. A request takes 6 days on average, of which 2 hours are real work. An office day has 8 hours. How many of the open requests are waiting at a random moment, on average?', num: 86.25, tol: .3, hint: 'Use the law twice: once for all 6 days, once for the 2 hours of work, which are a quarter of a day.', why: 'Open: $15 \\times 6 = 90$. In work: $15 \\times 0.25 = 3.75$. Waiting: $90 - 3.75 = 86.25$. Almost everything is waiting, so faster work would hardly help.' },
    { q: 'Which of these does Little\'s law require?', opts: [['That we use averages over the same period', 'Number inside, rate and time must describe the same system and the same period.'], ['That arrivals are evenly spaced', 'They can be irregular.'], ['First in, first out', 'The order does not matter for the averages.'], ['That all items stay equally long', 'Only the average time appears in the law.']] },
    { q: 'Company A sells diamonds and turns its stock 1.6 times a year. Company B sells vegetables with 7 turns. Based on the medians in this lesson,', opts: [['A does well for its business, B does poorly for its own', 'The medians are 1.48 for jewelry and 9.79 for food stores.'], ['B has the better inventory management', 'You compared two different businesses.'], ['A has the better inventory management because its margin is high', 'The margin explains low turns. It does not prove skill.'], ['nothing can be said at all', 'You can compare each one with its own segment.']] },
    { q: 'A manager reaches a 99% fill rate by holding 90 days of stock. Which second measure would show the price of this?', opts: [['Days of supply', 'Measures in pairs: one shows the service, the other what it costs.'], ['Units asked for', 'This is part of the fill rate itself.'], ['Number of customers', 'It says nothing about the stock.'], ['The fill rate of each product', 'It gives more detail about the service, but not about its cost.']] },
    { q: 'Suppliers are now paid after 90 days instead of 45. Everything else stays the same. The company\'s cash-to-cash cycle', opts: [['falls by 45 days, and the suppliers carry the difference', 'The chain as a whole did not become faster.'], ['rises by 45 days', 'The days until you pay are subtracted.'], ['falls by 45 days, so the whole chain has become more efficient', 'The number is right, the conclusion is not. The gap moved to the supplier.'], ['does not change', 'One of its three parts changed.']] },
    { q: 'A store has a fill rate of 90% and sells 1,800 units a month at a price of 32 and a cost of 24. More stock would bring the fill rate to 95%. The extra stock costs 600 a month. What is the net gain per month?', num: 200, tol: 1, hint: 'How many units were asked for? The sales are 90% of them.', why: 'Asked for: $1800/0.9 = 2000$. Sold at 95%: 1,900, so 100 more. $100 \\times 8 = 800$, and $800 - 600 = 200$.' },
    { q: 'From lesson S1: a product is assembled only after the customer orders, from parts in stock. Compared with make to stock, the company holds', opts: [['less finished stock, and customers wait longer', 'The work after the decoupling point is what they wait for.'], ['more finished stock, and customers wait less', 'This describes a move in the other direction.'], ['no stock at all', 'It holds parts.'], ['the same stock with another name', 'Parts can be used in many products, so fewer are needed in total.']] },
    { q: 'From lesson T1: $\\text{DOS} = 365 / \\text{turns}$. A product has 14.6 days of supply. How many turns a year?', num: 25, tol: .05, hint: 'Solve for turns: multiply by turns, then divide by DOS.', why: '$365 / 14.6 = 25$.' },
    { q: 'In 8 cycles customers asked for 40, 55, 62, 48, 70, 51, 66 and 58 units. The 60th unit on the shelf earns 5 each time it is needed. How much does it save over the 8 cycles?', num: 15, tol: .01, hint: 'In how many cycles did customers ask for at least 60?', why: 'In 3 cycles: 62, 70 and 66. So $3 \\times 5 = 15$. Compare this with the cost of holding it.' },
    { q: 'A machine is busy 90% of the time, a job takes 10 minutes, and arrivals and jobs are completely random ($c_a = c_s = 1$). How many minutes does a job wait on average over a long time?', num: 90, tol: .1, hint: '$\\frac{\\rho}{1 - \\rho} \\times t$', why: '$\\frac{0.9}{0.1} \\times 10 = 90$ minutes. At 80% it would be 40.' },
    { q: 'Product A has a markup of 50% and 4 turns a year. Product B has a markup of 20% and 15 turns. Which one earns more gross profit per dong of stock?', opts: [['B, with a GMROI of 3', '$0.20 \\times 15 = 3$, against $0.50 \\times 4 = 2$ for A.'], ['A, because it earns more on each sale', 'It also waits much longer for each sale.'], ['Both the same', 'Multiply markup and turns for each product.']] }],
  handoff: ['p0', 'You can read formulas, write small programs, handle tables and measure a chain. Now use everything at once: the owner wants a report.'],
  figs: {
    kpi(b) { figure(b, 'Eight products, four measures'); let k = 'fill'; const K = { fill: ['Fill rate', p => p.fill * 100, 1, '%', p => p.fill < .9], lost: ['Lost profit', p => p.lost, 0, '', p => p.lost > 800], dos: ['Days of supply', p => p.dos, 1, '', p => p.dos > 10], inv: ['Stock value', p => p.inv, 0, '', p => p.inv > 2000] }; const o = el('<div style="margin-top:16px"></div>'), go = () => { const [, f, d, u, hot] = K[k], a = Object.entries(B).sort((x, y) => f(y[1]) - f(x[1])); flow(o, hbars(a.map(([s, p]) => [nm(s), f(p), hot(p) ? 'hot' : '']), Math.max(...a.map(([, p]) => f(p))), d, u)); }; b.append(seg('Measure', Object.entries(K).map(([i, v]) => [i, v[0]]), k, v => { k = v; go(); }), o); go(); },
    gaps(b) { figure(b, 'When did customers not get what they asked for?', 'Coral marks the units that were missing.'); let s = 'C01'; const draw = plot(b, 210, w => { const a = Store.one(s), M = Math.max(...a.map(x => x.asked)), bw = w / 28; return a.map((x, i) => { const h = x.sold / M * 150, m = (x.asked - x.sold) / M * 150; return `<rect data-k="s${i}" x="${i * bw + 1.5}" y="${176 - h}" width="${bw - 3}" height="${h}" rx="3" fill="var(--teal)"/>${m ? `<rect data-k="m${i}" x="${i * bw + 1.5}" y="${176 - h - m}" width="${bw - 3}" height="${m}" rx="3" fill="var(--hot)"/>` : ''}${x.received ? `<path d="M${i * bw + bw / 2} 182v8" stroke="var(--blue)" stroke-width="4" stroke-linecap="round"/>` : ''}`; }).join('') + `<text x="0" y="207">1 March</text><text x="${w}" y="207" text-anchor="end">28 March</text>`; }, 'Units sold and missed per day'); b.append(legend([['Sold', 'var(--teal)'], ['Asked for, not available', 'var(--hot)'], ['Delivery arrived', 'var(--blue)']])); controls(b, seg('Product', [['C01', 'Coffee'], ['E01', 'Eggs'], ['S01', 'Shampoo']], s, k => { s = k; draw(); })); },
    segments(b) { figure(b, 'Median inventory turns per year', 'Listed US retailers, 1987 to 2000.'); const o = el('<div></div>'); o.innerHTML = hbars([['Food stores', 9.79], ['Drug stores', 4.38], ['Apparel and accessories', 4.22], ['Radio, TV, electronics', 3.93], ['Department stores', 3.55], ['Jewelry', 1.48]], 9.79, 2); b.append(o); },
    cash(b) { figure(b, 'Who finances the goods?'); let i = 13, r = 0, p = 30; const say = el('<div></div>'), draw = plot(b, 150, w => { const M = Math.max(i + r, p, 20) * 1.08, X = v => v / M * w, c = i + r - p; return `<rect x="0" y="24" width="${X(i)}" height="26" rx="8" fill="var(--teal)"/><rect x="${X(i) + 2}" y="24" width="${Math.max(0, X(r) - 2)}" height="26" rx="8" fill="var(--blue)"/><rect x="0" y="62" width="${X(p)}" height="26" rx="8" fill="var(--navy)"/><rect x="${X(Math.min(p, i + r))}" y="106" width="${Math.max(3, Math.abs(X(c)))}" height="18" rx="8" fill="${c > 0 ? 'var(--hot)' : 'var(--foam)'}"/><text x="0" y="16">stock, then waiting for customers</text><text x="0" y="144" class="b"></text>`; }, 'Days of stock, receivables and payables'); b.append(legend([['In stock', 'var(--teal)'], ['Customer has not paid', 'var(--blue)'], ['We have not paid yet', 'var(--navy)']])); const go = () => { draw(); const c = i + r - p; say.innerHTML = `<p class="say"><b>${fmt(i)} + ${fmt(r)} − ${fmt(p)} = ${fmt(c)} days.</b> ${c > 0 ? 'The company must finance its goods for this long (coral).' : c < 0 ? 'The money arrives before it is needed. The suppliers finance the goods (light bar).' : 'Money arrives on the day it is needed.'}</p>`; }; controls(b, range('Days in stock', { min: 1, max: 90, value: i }, v => { i = v; go(); }), range('Customers pay after', { min: 0, max: 90, value: r, show: v => v + ' days' }, v => { r = v; go(); }), range('We pay after', { min: 0, max: 90, value: p, show: v => v + ' days' }, v => { p = v; go(); })); b.append(say); go(); },
    little(b) { figure(b, 'Count the same squares twice'); let n = 12, x = 1, by = 'row', count = false; const say = el('<p class="bigeq"></p>'); const data = () => BOX.slice(0, n).map(([a, w]) => [a, w + x - 1]); const draw = plot(b, 380, w => { const d = data(), T = Math.max(...d.map(([a, k]) => a + k)), c = Math.min(27, (w - 96) / T), rows = d.map(([a, k], i) => Array.from({ length: k }, (_, j) => `<rect data-k="${i}-${j}"${count ? ` class="lit" style="--d:${by === 'row' ? i * 190 + j * 30 : (a + j) * 190 + i * 12}ms"` : ''} x="${64 + (a + j) * c + 1}" y="${8 + i * 27 + 1}" width="${c - 2}" height="25" rx="5" fill="${by === 'row' ? (i % 2 ? 'var(--teal)' : 'var(--navy)') : ((a + j) % 2 ? 'var(--teal)' : 'var(--navy)')}"/>`).join('') + `<text x="0" y="${26 + i * 27}">Box ${i + 1}</text>` + (by === 'row' ? `<text class="b${count ? ' lit' : ''}" style="--d:${i * 190 + 150}ms" x="${64 + (a + k) * c + 8}" y="${26 + i * 27}">${k}</text>` : '')).join(''), L = Array.from({ length: T }, (_, t) => d.filter(([a, k]) => a <= t && t < a + k).length), y = 8 + n * 27; return rows + `<path d="M64 ${y + 4}H${64 + T * c}" stroke="var(--line)" stroke-width="2"/>` + (by === 'col' ? L.map((v, t) => `<text class="b${count ? ' lit' : ''}" style="--d:${t * 190 + 150}ms" x="${64 + t * c + c / 2}" y="${y + 24}" text-anchor="middle">${v}</text>`).join('') : `<text x="64" y="${y + 24}">day 1</text><text x="${64 + T * c}" y="${y + 24}" text-anchor="end">day ${T}</text>`); }, 'Boxes and the days they spend in the warehouse'); const go = () => { draw(); const d = data(), T = Math.max(...d.map(([a, k]) => a + k)), S = d.reduce((s, [, k]) => s + k, 0); say.innerHTML = (by === 'row' ? tex(`${d.map(k => k[1]).join('+')} = ${S} \\text{ squares}`) + `<br><small>${n} boxes stay ${fmt(S / n, 2)} days on average. That is W.</small>` : tex(`${S} \\text{ squares over } ${T} \\text{ days}`) + `<br><small>${fmt(S / T, 2)} boxes are inside on average. That is L.</small>`) + `<br>` + tex(`L = ${fmt(S / T, 2)} \\qquad \\lambda W = \\tfrac{${n}}{${T}} \\times ${fmt(S / n, 2)} = ${fmt(S / T, 2)}`); }, again = el('<button type="button" class="go">Count them</button>'); again.onclick = () => { count = true; go(); count = false; }; controls(b, seg('Count', [['row', 'By box (rows)'], ['col', 'By day (columns)']], by, k => { by = k; again.onclick(); }), again, range('Boxes', { min: 3, max: 12, value: n }, v => { n = v; go(); }), range('Extra days for every box', { min: 0, max: 4, value: 0 }, v => { x = v + 1; go(); })); b.append(say); go(); },
    game(b) { figure(b, 'Better number, worse work'); const P = [['A supplier moves the promised date to next week, one day before the order would be late.', 'On-time delivery', 'The order is late for the customer, but on time in the system. Freeze the first promised date.'], ['On 30 December the warehouse refuses all deliveries until January.', 'Year-end inventory', 'The stock is low on exactly one day. Use an average over the year.'], ['A store removes slow products from the list, so that nobody can ask for them.', 'Fill rate', 'What is not offered cannot be missing. Look at sales and at the range of products too.']], O = ['On-time delivery', 'Year-end inventory', 'Fill rate']; let i = 0; const x = el('<div></div>'); b.append(x); const go = () => { if (i === P.length) { x.innerHTML = '<p class="say"><b>All three matched.</b> Think of a measure at your university or in a job. How would you cheat on it? That question shows you what else to measure.</p>'; return; } x.innerHTML = `<p class="story">${i + 1} of ${P.length}. ${P[i][0]}</p><div class="row">${O.map(o => `<button type="button">${o}</button>`).join('')}</div><p class="say" role="status"></p>`; $('.row', x).onclick = e => { const y = e.target.closest('button'); if (!y) return; if (y.textContent !== P[i][1]) { y.disabled = true; $('.say', x).textContent = 'That number would not improve through this trick.'; return; } $$('.row button', x).forEach(z => z.disabled = true); $('.say', x).innerHTML = `<b>Yes.</b> ${P[i][2]} <button type="button" class="go" style="margin-left:8px">Next</button>`; $('.say button', x).onclick = () => { i++; go(); }; }; }; go(); },
    level(b) { figure(b, 'The same 28 days with another shelf level', 'Upper chart: one bar for each time between two deliveries. Lower chart: money in thousand VND over the four weeks.'); let s = 'E01', S = 62, w = .02; const F = { E01: 'Eggs', M01: 'Milk' }, top = 150, num = el('<div></div>'), say = el('<p class="say"></p>');
    const up = plot(b, 215, W0 => { const cs = Store.cycles(s), mx = Math.max(150 * (s === 'E01' ? 1 : .55), ...cs.map(c => c.asked)), bw = W0 / cs.length, y = v => 176 - v / mx * top; return cs.map((c, i) => { const got = Math.min(c.asked, S), x = i * bw + 5, k = Math.min(64, bw - 10), x0 = x + (bw - 10 - k) / 2; return `<rect data-k="g${i}" x="${x0}" y="${y(got)}" width="${k}" height="${176 - y(got)}" rx="5" fill="var(--teal)"/><rect data-k="l${i}" x="${x0}" y="${y(c.asked)}" width="${k}" height="${Math.max(0, y(got) - y(c.asked))}" rx="5" fill="var(--hot)"/><text class="b on" x="${x0 + k / 2}" y="168" text-anchor="middle">${c.asked}</text><text x="${x0 + k / 2}" y="196" text-anchor="middle">${c.to - c.from}d</text>${c.missed ? `<text x="${x0 + k / 2}" y="212" text-anchor="middle">${W0 > 560 ? 'no delivery' : 'missed'}</text>` : ''}`; }).join('') + `<path data-k="lv" d="M0 ${y(S)}H${W0}" stroke="var(--blue)" stroke-width="3" stroke-dasharray="7 6"/>`; }, 'Demand per cycle and the shelf level');
    b.append(legend([['Sold', 'var(--teal)'], ['Missing', 'var(--hot)'], ['Shelf level', 'var(--blue)']]));
    const lo = 40, hi = 150, low = plot(b, 200, W0 => { const P = []; for (let v = lo; v <= hi; v++) P.push(plan(s, v, w)); const mx = Math.max(...P.map(p => p.total)), X = v => 6 + (v - lo) / (hi - lo) * (W0 - 12), Y = v => 172 - v / mx * 150, ln = (f, c, t) => `<path data-k="${t}" d="${line(P.map((p, i) => [X(lo + i), Y(f(p))]))}" fill="none" stroke="${c}" stroke-width="${t === 'tot' ? 4 : 2.5}"/>`, c = plan(s, S, w); return ln(p => p.lostp, 'var(--hot)', 'los') + ln(p => p.spoil, 'var(--teal)', 'spo') + ln(p => p.total, 'var(--ink)', 'tot') + `<path data-k="cu" d="M${X(S)} 18V172" stroke="var(--blue)" stroke-width="2" stroke-dasharray="5 5"/><circle data-k="cd" cx="${X(S)}" cy="${Y(c.total)}" r="7" fill="var(--blue)"/><text x="6" y="194">level ${lo}</text><text x="${W0 - 6}" y="194" text-anchor="end">${hi}</text>`; }, 'Lost profit, spoiled goods and their sum for each level');
    b.append(legend([['Lost profit', 'var(--hot)'], ['Spoiled goods', 'var(--teal)'], ['Both together', 'var(--ink)']]));
    const go = () => { up(); low(); const c = plan(s, S, w), z = best(s, w); num.innerHTML = nums([[pc(c.fill), 'fill rate'], [fmt(c.avg, 1), 'units left per evening'], [fmt(c.lostp), 'lost profit'], [fmt(c.spoil), 'spoiled'], [fmt(c.total), 'together', 'big']]); say.innerHTML = S === z.level ? `<b>${S} is the cheapest level</b> for these 28 days and this rate of loss.` : `The next unit is ${plan(s, S + 1, w).total < c.total ? 'worth it. Go higher.' : 'not worth it. Go lower.'}`; };
    const lv = range('Shelf level', { min: lo, max: hi, value: S, show: v => v + ' units' }, v => { S = v; go(); });
    controls(b, seg('Product', Object.entries(F), s, k => { s = k; S = Store.of[k].level; lv.set(S); go(); }), lv, range('Lost overnight', { min: 0, max: 10, value: 2, show: v => v + '%' }, v => { w = v / 100; go(); })); b.append(num, say); go(); },
    dock(b) { figure(b, 'One day at the dock', 'Each row is a truck. Coral: the driver waits. Teal: the truck is unloaded.'); let a = 0, u = 0, t = 24, seed = 126; const say = el('<p class="say"></p>'), run = (sd = seed) => { const r = Model.rng(sd), out = []; let at = 0, free = 0; for (let i = 0; i < 16; i++) { const x = -Math.log(1 - r()), y = -Math.log(1 - r()); if (i) at += 30 * (a ? x : 1); const s = t * (u ? y : 1), go = Math.max(at, free); out.push([at, go, go + s]); free = go + s; } return out; };
    const draw = plot(b, 330, w => { const d = run(), T = Math.max(540, ...d.map(x => x[2])), X = v => 4 + v / T * (w - 8); let h = ''; for (let m = 0; m <= T; m += 60) h += `<path d="M${X(m)} 4V304" stroke="var(--line)"/>${m % 120 === 0 ? `<text x="${X(m)}" y="324" text-anchor="${m ? 'middle' : 'start'}">${8 + m / 60}:00</text>` : ''}`; return h + d.map(([p, q, z], i) => `<rect data-k="w${i}" x="${X(p)}" y="${8 + i * 18.5}" width="${Math.max(0, X(q) - X(p))}" height="13" rx="4" fill="var(--hot)"/><rect data-k="s${i}" x="${X(q)}" y="${8 + i * 18.5}" width="${Math.max(2, X(z) - X(q))}" height="13" rx="4" fill="var(--teal)"/>`).join(''); }, 'Arrival, waiting and unloading of 16 trucks');
    const mean = d => d.reduce((s, x) => s + x[1] - x[0], 0) / 16, many = () => { let s = 0; for (let i = 1; i <= 300; i++) s += mean(run(i * 17 + 3)); return s / 300; };
    const go = () => { draw(); const d = run(), W0 = d.reduce((s, x) => s + x[1] - x[0], 0) / 16, late = d.filter(x => x[1] - x[0] > .5).length; say.innerHTML = `<b>${fmt(W0)} minutes of waiting on average.</b> ${late} of 16 trucks had to wait. The dock is planned to be busy ${fmt(t / 30 * 100)}% of the time.${!a && !u ? ' No variation, no queue.' : ` The average over 300 such days is ${fmt(many())} minutes.`}`; };
    const day = el('<button type="button" class="go">Another day</button>'); day.onclick = () => { seed = seed * 7 % 9973 + 1; if (!a && !u) { a = 1; $$('.dk button', b).forEach(x => x.setAttribute('aria-pressed', x.dataset.k === 'a')); } go(); }; const sg = seg('What varies', [['none', 'Nothing varies'], ['a', 'Arrivals vary'], ['u', 'Unloading varies'], ['both', 'Both vary']], 'none', k => { a = k === 'a' || k === 'both'; u = k === 'u' || k === 'both'; go(); }); sg.classList.add('dk'); controls(b, sg, day, range('Average unloading time', { min: 12, max: 29, value: t, show: v => `${v} min` }, v => { t = v; go(); })); b.append(say); go(); },
    states(b) { figure(b, 'Share of the time with n trucks in the yard'); let p = .8; const say = el('<p class="say"></p>'), n = 13, draw = plot(b, 210, w => { const c = w / n; return Array.from({ length: n }, (_, i) => { const v = (1 - p) * p ** i, h = v / .55 * 150; return `<rect data-k="${i}" x="${i * c + 3}" y="${172 - h}" width="${c - 6}" height="${h}" rx="4" fill="${i ? 'var(--teal)' : 'var(--foam)'}"/><text x="${i * c + c / 2}" y="194" text-anchor="middle">${i}</text>${c > 40 || i < 5 && c > 28 ? `<text class="b" x="${i * c + c / 2}" y="${166 - h}" text-anchor="middle">${fmt(v * 100, c > 40 && v < .1 ? 1 : 0)}</text>` : ''}`; }).join(''); }, 'Distribution of the number of trucks'); const go = () => { draw(); say.innerHTML = `Each bar is <b>${fmt(p, 2)} times</b> the bar before it. ${pc(1 - p, 0)} of the time the yard is empty. More than ${n - 1} trucks: ${pc(p ** n, 1)}. Average: ${tex(`L = \\frac{${fmt(p, 2)}}{${fmt(1 - p, 2)}} = ${fmt(p / (1 - p), 1)}`)} trucks.`; }; controls(b, range('Utilization ρ', { min: 45, max: 95, step: 5, value: 80, show: v => v + '%' }, v => { p = v / 100; go(); })); b.append(say); go(); },
    curve(b) { figure(b, 'Waiting time against utilization', 'One dock, a truck every 30 minutes. Unloading time = utilization × 30 minutes.'); let p = 80, c = 100; const say = el('<p class="say"></p>'), draw = plot(b, 280, w => { const X = v => 44 + (v - 30) / 67 * (w - 60), Y = v => 246 - Math.min(v, 480) / 480 * 226, f = v => wq(v * .3, c / 100), P = []; for (let v = 30; v <= 97; v += .5) if (f(v) <= 480) P.push([X(v), Y(f(v))]); return [0, 120, 240, 360, 480].map(v => `<path d="M44 ${Y(v)}H${w - 16}" stroke="var(--line)"/><text x="38" y="${Y(v) + 5}" text-anchor="end">${v / 60}h</text>`).join('') + [30, 50, 70, 90].map(v => `<text x="${X(v)}" y="270" text-anchor="middle">${v}%</text>`).join('') + `<path data-k="c" d="${line(P)}" fill="none" stroke="var(--teal)" stroke-width="4"/><circle data-k="d" cx="${X(p)}" cy="${Y(f(p))}" r="8" fill="var(--hot)"/>`; }, 'Curve that rises steeply near 100 percent'); const go = () => { draw(); const v = wq(p * .3, c / 100); say.innerHTML = `<b>${fmt(v)} minutes of waiting</b> at ${p}% utilization. ${p <= 92 ? `Five points more: ${fmt(wq((p + 5) * .3, c / 100))} minutes.` : 'Close to 100% there is no reasonable answer any more.'}`; }; controls(b, range('Utilization', { min: 30, max: 97, value: p, show: v => v + '%' }, v => { p = v; go(); }), range('Variability, (cₐ² + cₛ²) / 2', { min: 0, max: 150, step: 5, value: c, show: v => fmt(v / 100, 2) }, v => { c = v; go(); })); b.append(say); go(); },
    shelf(b) { figure(b, 'Markup and turns of the eight products', 'The dashed curve joins all points that earn the same gross profit per dong of stock.'); let s = 'S01'; const K = Object.keys(B), say = el('<p class="say"></p>'), draw = plot(b, 320, w => { const X = v => 46 + v / .75 * (w - 66), Y = v => 282 - Math.min(v, 215) / 215 * 266, q = gmroi(s), P = []; for (let m = .1; m <= .75; m += .01) if (q / m <= 215) P.push([X(m), Y(q / m)]); return [0, 50, 100, 150, 200].map(v => `<path d="M46 ${Y(v)}H${w - 16}" stroke="var(--line)"/><text x="40" y="${Y(v) + 5}" text-anchor="end">${v}</text>`).join('') + [.2, .4, .6].map(v => `<text x="${X(v)}" y="304" text-anchor="middle">${v * 100}%</text>`).join('') + `<text x="${w - 16}" y="318" text-anchor="end">markup</text><path data-k="c" d="${line(P)}" fill="none" stroke="var(--hot)" stroke-width="3" stroke-dasharray="7 6"/>` + K.map(k => { const g = gm(k), x = X(g.m / (1 - g.m)), y = Y(g.t), left = x > w - 130; return `<circle data-k="${k}" cx="${x}" cy="${y}" r="${k === s ? 10 : 7}" fill="${k === s ? 'var(--hot)' : 'var(--teal)'}"/><text class="${k === s ? 'b' : ''}" x="${x + (left ? -13 : 13)}" y="${y + ({ R01: -8, S01: 16, T01: 0 }[k] ?? 5)}" text-anchor="${left ? 'end' : 'start'}">${short[k]}</text>`; }).join(''); }, 'Products by markup and turns'); const go = () => { draw(); const g = gm(s); say.innerHTML = `<b>${Store.of[s].name}:</b> markup ${pc(g.m / (1 - g.m), 0)}, ${fmt(g.t)} turns a year. Each dong of stock brings ${fmt(gmroi(s), 1)} dong of gross profit a year.`; }; controls(b, seg('Product', K.map(k => [k, short[k]]), s, k => { s = k; go(); })); b.append(say); go(); },
    deal(b) { figure(b, 'A lower price instead of a later payment', `Purchases of ${fmt(annual)} million VND a year. Compared with today, per year.`); let d = 5; const o = el('<div></div>'), say = el('<p class="say"></p>'), go = () => { const v = annual * d / 1000, row = (n, x, c) => [n, x, c]; flow(o, `<div class="pairs">${[['Pay after 90 days', 72, -126], ['Pay after 45 days, price ' + fmt(d / 10, 1) + '% lower', v, -v]].map(([t, x, y]) => `<h4>${t}</h4>${hbars([row('Company gains', Math.abs(x), ''), row('Supplier loses', Math.abs(y), 'hot')].map((r, i) => [...r, t.slice(0, 9) + i]), 150)}`).join('')}</div>`); say.innerHTML = v <= 72 ? `The company gains only ${fmt(v)}. It prefers to pay later.` : v >= 126 ? `The supplier loses ${fmt(v)}. It prefers to be paid later.` : `<b>Both prefer this agreement.</b> The company gains ${fmt(v - 72)} more and the supplier loses ${fmt(126 - v)} less than with 90 days.`; }; b.append(o); controls(b, range('Price reduction', { min: 0, max: 20, value: d, show: v => fmt(v / 10, 1) + '%' }, v => { d = v; go(); })); b.append(say); go(); } } }; }
