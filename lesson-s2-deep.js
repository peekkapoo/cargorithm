/* S2, deep dives: what service costs, variability and waiting, reading a company's numbers.
   They follow the core days of lesson-s2.js and may be studied later. Store numbers come from store.js. */
{ const R = String.raw, B = Store.by, L = Lessons.s2, plus = x => Math.max(0, x), pc = (x, d = 1) => fmt(x * 100, d) + '%';
/* ---------- numbers of deep dive 1 ---------- */
const cyc = Store.cycles('E01').map(c => c.asked), M = 8, C = 24, SPOIL = .02;
const plan = (sku, level, w = SPOIL, m, days) => { const p = Store.of[sku], r = Store.replay(sku, level, days), short = r.short * (m ?? p.price - p.cost), spoil = w * r.eve * p.cost; return { ...r, lostp: short, spoil, total: short + spoil }; };
const best = (sku, w, m) => { let b = null; for (let v = 20; v <= 170; v++) { const x = plan(sku, v, w, m); if (!b || x.total < b.total - 1e-9) b = { level: v, ...x }; } return b; };
const B87 = best('E01'), now = plan('E01', 62), milk = best('M01'), milkNow = plan('M01', Store.of.M01.level), need = S => cyc.map(d => plus(d - S)), sum = a => a.reduce((x, y) => x + y, 0);
const box = n => { const a = plan('E01', n - 1), b = plan('E01', n), eves = b.eve - a.eve, save = (a.short - b.short) * M; return `<tr><td>The ${n}${{ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10 === n % 100 % 10 && ![11, 12, 13].includes(n % 100) ? n % 10 : 0] || 'th'} box</td><td>${cyc.filter(d => d >= n).length} of 7</td><td>${save}</td><td>${eves}</td><td>${fmt(eves * C * SPOIL, 1)}</td><td>${save > eves * C * SPOIL ? 'Worth it' : 'Not worth it'}</td></tr>`; };
const world = (name, w, m, why) => { const b = best('E01', w, m), a = plan('E01', 87, w, m); return `<tr><td>${name}</td><td>${b.level}</td><td>${fmt(a.total - b.total)}</td><td>${why}</td></tr>`; };
/* ---------- numbers of deep dive 2: one dock, a truck every 30 minutes ---------- */
const wq = (t, c2 = 1, gap = 30) => { const p = t / gap; return c2 * p / (1 - p) * t; };
/* ---------- numbers of deep dive 3, USD million ---------- */
const CO = { Walmart: { rev: 713163, cogs: 535395, ar: [9975, 11172], inv: [56435, 58851], ap: [58666, 63061] }, Nike: { rev: 46398, cogs: 26487, ar: [4717, 5931], inv: [7489, 7501], ap: [3479, 3600] } };
const days = c => { const a = x => (x[0] + x[1]) / 2, dio = a(c.inv) / c.cogs * 365, dso = a(c.ar) / c.rev * 365, dpo = a(c.ap) / c.cogs * 365; return { dio, dso, dpo, ccc: dio + dso - dpo, turns: 365 / dio, m: 1 - c.cogs / c.rev }; }, W = days(CO.Walmart), N = days(CO.Nike), pull = (N.m / W.m) ** -.29;
const gm = s => { const p = B[s]; return { t: p.cogs * 365 / 28 / p.inv, m: 1 - Store.of[s].cost / Store.of[s].price }; }, gmroi = s => { const { t, m } = gm(s); return t * m / (1 - m); };

L.days.push(
  ['What service costs', ['price', 'lossmath', 'nextbox', 'replay'], 65, 'You will derive how many units a shelf level loses, and let a program find the cheapest level.', 'deep'],
  ['Doubt the best level', ['break', 'cycles', 'drill5'], 50, 'You will break the assumptions one at a time and see which guess matters.', 'deep'],
  ['Why queues grow', ['dock', 'spread', 'queue', 'formula'], 75, 'You will derive why a dock that is free 20% of the time has a long queue in front of it.', 'deep'],
  ['Test it, then invest', ['simulate', 'invest', 'drill6'], 65, 'You will test the formula with a simulation, and decide between two investments.', 'deep'],
  ["Reading a company's numbers", ['filings', 'snapshot', 'fair'], 55, 'You will calculate the measures from two real annual reports, and see where a comparison becomes unfair.', 'deep'],
  ['Profit and partners', ['gmroi', 'chain', 'drill7'], 55, 'You will combine margin and speed in one number, and find an agreement that is good for both sides.', 'deep']);

L.sections.push(
  /* ================= Deep dive 1 ================= */
  { id: 'price', lens: 'sc', title: 'How much service should the owner buy?', html: R`
<p>Day 1 found a fill rate of ${pc(B.E01.fill)} for eggs. "Order more" is the quick advice. Two questions are still open. How much more? And what does it cost?</p>
<p>The store works with an [[order-up-to level::At every delivery the shelf is filled up to this number of units]]. Today the level for eggs is 62 boxes. The files tell us what customers asked for, also when the shelf was empty. So we can replay the same 28 days with another level.</p>
<p>More eggs on the shelf also means more old and broken eggs. The owner estimates that 2% of the value left in the evening is lost overnight. That is a guess, and we will come back to it.</p>
<div data-fig="level"></div>
<p>Move the level slowly from 50 to 140. The first steps help a lot. Later steps cost more and help less. Where should you stop? The next two sections find the point without trying.</p>` },
  { id: 'lossmath', lens: 'math', title: 'The lost units in one line', html: R`
<p>First the assumptions. Every result below is true only as long as they are.</p>
<ol><li>At each delivery the shelf is filled up to $S$ boxes.</li><li>A customer who finds no eggs is lost. Nobody comes back for them.</li><li>What customers ask for does not depend on $S$.</li></ol>
<p>The time from one delivery to the next is a <b>cycle</b>. Let $D_c$ be the number of boxes asked for in cycle $c$. If $D_c$ is at most $S$, nothing is lost. If it is larger, $D_c - S$ boxes are missing. Mathematics has a short notation for "the difference, but never below zero":</p>
$$(x)^+ = \max(0, x) \qquad\qquad \text{lost units}(S) = \sum_{c} (D_c - S)^+$$
<p>In our 28 days there were 7 cycles. Here is the sum for today's level, 62:</p>
<div class="scroll"><table><tbody><tr><th>Asked for, $D_c$</th>${cyc.map(d => `<td>${d}</td>`).join('')}<td></td></tr><tr><th>$(D_c - 62)^+$</th>${need(62).map(d => `<td>${d}</td>`).join('')}<td><b>${sum(need(62))}</b></td></tr></tbody></table></div>
<p>$${sum(need(62))} \times 8 = ${sum(need(62)) * 8}$, the same lost profit that day 1 found by adding up single days. Two different ways, one result. That is a good test of a formula.</p>
<div data-ask="4"></div>` },
  { id: 'nextbox', lens: 'math', title: 'Think about one more box', html: R`
<p>Do not compare whole plans. Compare a level with the level plus one. This is called [[marginal analysis::Compare what the next unit adds with what the next unit costs]].</p>
<p><b>What the next box saves.</b> It is sold only in the cycles where customers would have asked for it. So the saving is 8 times the number of cycles with $D_c \geq$ that box.</p>
<p><b>What the next box costs.</b> It stands on the shelf on every evening until its customer comes. Each evening costs 2% of 24, which is 0.48.</p>
<div class="scroll"><table><thead><tr><th></th><th>Cycles that need it</th><th>Saves</th><th>Evenings on the shelf</th><th>Costs</th><th></th></tr></thead><tbody>${[63, 74, 87, 88].map(box).join('')}</tbody></table></div>
<p>As $S$ grows, the number of cycles that need the next box can only fall, and the evenings can only rise. So once a box is not worth it, no later box is worth it either. This is why the total cost has one lowest place, at ${B87.level}, and why you may stop at the first "no".</p>
<div class="key"><p>The rule has nothing to do with eggs. Add units as long as the next one earns more than it costs. In lesson S8 the same comparison becomes the newsvendor formula.</p></div>
<div data-ask="5"></div>` },
  { id: 'replay', lens: 'tech', title: 'Let the program search', html: R`
<p>The table shows four boxes. A program can test all levels for all products. First it must be able to replay one level.</p>
<div data-run="0"></div>
<p>Now use it. A loop tries every level and keeps the cheapest.</p>
<div data-run="1"></div>` },
  { id: 'break', lens: 'data', title: 'Break one assumption at a time', html: R`
<p>The program says 87. It says so with great confidence, because a program does not know what we guessed. So change one guess at a time and look at two things: where the best level moves, and how much we would lose if we had chosen 87 anyway.</p>
<div class="scroll"><table><thead><tr><th>What if</th><th>Best level</th><th>Extra cost of choosing 87</th><th>Why it moves</th></tr></thead><tbody>
${world('All as assumed', .02, 8, 'The starting point')}
${world('One third of the customers come back at the next delivery', .02, 8 * 2 / 3, 'A missing box costs less')}
${world('A customer without eggs also leaves without bread, 4 more profit', .02, 12, 'A missing box costs more')}
${world('Only 1% is lost overnight', .01, 8, 'Waiting on the shelf is cheap')}
${world('5% is lost overnight', .05, 8, 'Waiting on the shelf is expensive')}</tbody></table></div>
<p>The two guesses are not equally important. A wrong profit per box changes the total by a little. If in truth 5% is lost, choosing 87 is worse than leaving the level at 62, and the improvement of ${Math.round(now.total) - Math.round(B87.total)} turns into a loss. So the most useful next step is not better mathematics. It is a week of counting broken and old eggs every evening.</p>
<h3>One cycle decides</h3>
<p>There is one more thing that the seven numbers hide. The cycle with 132 boxes was not a week of hungry customers. One planned delivery did not come, so the cycle lasted seven days instead of three. ${Store.cycles('E01').filter(c => c.missed).reduce((s, c) => s + c.lost, 0)} of the ${sum(need(62))} lost boxes belong to that one event.</p>
<p>A higher level is one repair. A supplier who comes every time is another, and it costs no shelf space. You will compare them in the project.</p>
<div data-essay="0"></div>` },
  { id: 'cycles', lens: 'sc', title: 'Two meanings of service, two meanings of missing', html: R`
<p>At level 90 the store delivers ${pc(plan('E01', 90).fill)} of all boxes, and it runs out in 1 of 7 cycles. So the fill rate is ${pc(plan('E01', 90).fill)} and the cycle service level is $6/7 = 85.7\%$. At level 62 the two are ${pc(now.fill)} and $4/7 = 57.1\%$. They answer different questions, and a contract that says only "95% service" has not said anything yet.</p>
<div data-ask="6"></div>
<p>"Missing" has two meanings as well. In a shop the customer walks away: a [[lost sale::Demand that is not met at once disappears]]. Between companies the order usually waits: a [[backorder::Demand that is not met at once and is delivered later]]. The difference changes the arithmetic:</p>
<div class="scroll"><table><thead><tr><th></th><th>Lost sale</th><th>Backorder</th></tr></thead><tbody><tr><td>Sold in the end</td><td>Less than was asked for</td><td>Everything, some of it late</td></tr><tr><td>Next order must replace</td><td>What was sold</td><td>What was asked for</td></tr><tr><td>Cost of a missing unit</td><td>Its profit, perhaps the customer</td><td>Per unit <b>and per day of waiting</b>: penalties, extra transport</td></tr><tr><td>Mathematics</td><td>Harder, and often only by simulation</td><td>Easier. Most formulas in textbooks assume it</td></tr></tbody></table></div>
<p>Remember the last line. If you take a textbook formula to a supermarket shelf, you have probably changed the assumption without noticing.</p>` },
  { id: 'drill5', lens: 'math', title: 'Practice: levels and costs', html: R`<div data-drills="14-17"></div>` },

  /* ================= Deep dive 2 ================= */
  { id: 'dock', lens: 'sc', title: 'A dock that is free, and a queue in front of it', html: R`
<p>The warehouse that supplies our store has one dock. A truck arrives every 30 minutes on average, 16 trucks in a day of eight hours. Unloading takes 24 minutes on average. So the dock is busy for $24/30 = 80\%$ of the time.</p>
<p>The drivers complain about waiting. The manager does not believe them: "The dock is free for more than an hour and a half every day." Both are right. Build such a day yourself.</p>
<div data-fig="dock"></div>
<p>Without any variation nobody waits, even at 95%. Switch on one kind of variation and a queue appears. The averages are the same. What is new is that free time at nine o'clock cannot be saved and used at eleven.</p>
<p>Little's law connects the queue to the waiting time, but it cannot tell you either of them. For that we need a model.</p>` },
  { id: 'spread', lens: 'math', title: 'A number for "irregular"', html: R`
<p>Two suppliers send a truck every 30 minutes on average. Supplier A: gaps of 28, 32, 30, 30. Supplier B: gaps of 5, 60, 10, 45. We need a number for the difference.</p>
<p>Take the distance of each gap from the mean, square it, and average the squares. This is the <b>variance</b>. Its square root is the [[standard deviation::A typical distance from the mean, in the same unit as the data]]. Divide by the mean to get rid of the unit. The result is the [[coefficient of variation::Standard deviation divided by the mean. 0 means perfectly regular]], $c$:</p>
$$c = \frac{\text{standard deviation}}{\text{mean}}$$
<div class="scroll"><table class="work"><tbody>
<tr><td>B: distances from 30</td><td>$-25,\ 30,\ -20,\ 15$</td></tr>
<tr><td>Squares</td><td>$625,\ 900,\ 400,\ 225$, with the mean $537.5$</td></tr>
<tr><td>Standard deviation</td><td>$\sqrt{537.5} = 23.2$ minutes</td></tr>
<tr><td>$c$</td><td>$23.2/30 = 0.77$, so $c^2 = 0.60$</td></tr></tbody></table></div>
<p>For supplier A the same steps give $c = ${fmt(Math.sqrt(2) / 30, 2)}$. As a rough guide: 0 is a clock, 0.5 is a well-organized process, and 1 is a process where the next event can come at any moment, no matter how long you have waited already. Lesson T3 returns to the variance in detail.</p>
<div data-ask="7"></div>` },
  { id: 'queue', lens: 'math', title: 'Derive the length of the queue', html: R`
<p>We take the case where everything is as random as possible, because it is the easiest one to calculate. The assumptions:</p>
<ol><li>In every minute a truck arrives with the same small probability, whatever happened before. On average $\lambda$ arrive per hour. Here $\lambda = 2$.</li><li>In every minute the truck at the dock is finished with the same small probability. A dock that is always busy finishes $\mu$ (mu) trucks per hour. Here $\mu = 60/24 = 2.5$.</li><li>There is one dock, nobody leaves the queue, and we look at a very long time.</li></ol>
<p>The [[utilization::Share of time that a machine, dock or person is busy]] is $\rho$ (rho) $= \lambda/\mu = 0.8$. It must be below 1. Let $p_n$ be the share of the time with exactly $n$ trucks in the yard, including the one at the dock.</p>
<h3>Step 1. Count crossings</h3>
<p>Draw a line between "2 trucks" and "3 trucks". Each time the number goes up across the line, it must come down before it can go up again. So over a long time both directions are equally frequent. Upward crossings happen while 2 trucks are there, at the rate $\lambda$. Downward crossings happen while 3 are there, at the rate $\mu$:</p>
$$\lambda\, p_2 = \mu\, p_3 \quad\Longrightarrow\quad p_3 = \rho\, p_2 \qquad \text{and in general} \quad p_{n} = \rho^{\,n} p_0$$
<div data-fig="states"></div>
<h3>Step 2. The shares add up to 1</h3>
<p>We need $1 + \rho + \rho^2 + \rho^3 + \dots$ Call this sum $G$. If you multiply $G$ by $\rho$, you get the same sum without its first term, so $\rho G = G - 1$. Solve for $G$:</p>
$$G = \frac{1}{1 - \rho} \qquad\Longrightarrow\qquad p_0 = 1 - \rho$$
<p>The dock is empty for a share $1 - \rho = 20\%$ of the time. That is what the manager said, so the model has passed its first test.</p>
<h3>Step 3. The average number</h3>
<p>$L$ is the average number of trucks in the yard. A yard with $n$ trucks has "at least 1", "at least 2", up to "at least $n$": exactly $n$ true statements. So $L$ is the sum of the shares of time in which these statements are true. The share for "at least $n$" is $\rho^n$, because it is $p_0(\rho^n + \rho^{n+1} + \dots) = p_0\, \rho^n G$.</p>
$$L = \rho + \rho^2 + \rho^3 + \dots = \rho G = \frac{\rho}{1 - \rho} = \frac{0.8}{0.2} = 4 \text{ trucks}$$
<h3>Step 4. From trucks to minutes</h3>
<p>Now Little's law does the rest. $W = L/\lambda = 4/2 = 2$ hours in the yard. Take away the 24 minutes at the dock:</p>
$$W_q = 120 - 24 = 96 \text{ minutes of waiting}$$
<p>A dock that is free 20% of the time makes trucks wait more than an hour and a half on average. That is what the model says.</p>
<div class="key"><p><b>Something does not fit.</b> In the figure at the start of this session, with both kinds of variation, 300 days gave an average of about 36 minutes. The model gives 96. Neither has a mistake in it. Look at the three assumptions again and write down your guess. Deep dive 4 has the answer.</p></div>` },
  { id: 'formula', lens: 'math', title: 'The formula that fits most docks', html: R`
<p>Write step 4 with letters. With $t$ for the average unloading time, the waiting time is $\frac{\rho}{1-\rho}\, t$. Real processes are often less random than our model. Then this approximation is used. $c_a$ describes the gaps between arrivals, $c_s$ the unloading times: {{tue,tec}}</p>
$$W_q \approx \underbrace{\frac{c_a^2 + c_s^2}{2}}_{\text{variability}} \times \underbrace{\frac{\rho}{1 - \rho}}_{\text{utilization}} \times \underbrace{t}_{\text{time}}$$
<p>With $c_a = c_s = 1$ you get our result back. For arrivals that are completely random ($c_a = 1$) it is exact, whatever the unloading times look like. For other arrivals it is an approximation, good when the dock is very busy and usually somewhat too high. {{tue,tec}}</p>
<div data-fig="curve"></div>
<p>Keep this curve in mind whenever somebody plans capacity. Between 50% and 60% almost nothing happens. From 80% to 90% the waiting time grows from ${fmt(wq(24))} to ${fmt(wq(27))} minutes. A plan with 95% utilization looks efficient in a spreadsheet and is a disaster in the yard.</p>
<div data-ask="8"></div>
<div class="key"><p><b>Three ways out of a queue.</b> Less variability, less utilization, or less time per job. Buying capacity is only one of the three, and often not the cheapest.</p></div>` },
  { id: 'simulate', lens: 'tech', title: 'Do not believe the formula. Test it', html: R`
<p>A simulation needs one line of thought. A truck finds the work that is left from the truck before it: its waiting time, plus its unloading time, minus the gap between the two arrivals. If the result is negative, the dock was free.</p>
$$\text{wait}_{i} = \big(\text{wait}_{i-1} + \text{service}_{i-1} - \text{gap}_i\big)^+$$
<p>You know the notation from deep dive 1.</p>
<div data-run="2"></div>
<p>Now with random numbers. <code>random.expovariate(1/30)</code> gives a random gap with the mean 30 and $c = 1$. The program compares three things: the formula, a dock that never closes, and our dock, which starts every morning with an empty yard.</p>
<div data-run="3"></div>
<p>Look at the last number again. The formula says 96 minutes, and the dock that never closes agrees. But a real day of 16 trucks has only about 37. In the morning the yard is empty, and before the queue can reach its long-run size, the day is over. The formula is right. The assumption "a very long time" is not true for this dock.</p>` },
  { id: 'invest', lens: 'sc', title: 'Appointments or a faster dock?', html: R`
<p>The warehouse has 250 working days, so 4,000 trucks a year. One hour of a waiting truck costs 200 thousand VND. Two offers are on the table:</p>
<div class="scroll"><table><thead><tr><th></th><th>Appointments</th><th>Faster unloading</th></tr></thead><tbody><tr><td>What it changes</td><td>Trucks come more regularly: $c_a^2$ falls from 1 to 0.25</td><td>Unloading takes 21.6 minutes instead of 24</td></tr><tr><td>Cost per year, million VND</td><td>40</td><td>120</td></tr></tbody></table></div>
<div data-ask="9"></div>
<p>By the formula, faster unloading brings the waiting time to ${fmt(wq(21.6), 1)} minutes, and each truck also leaves 2.4 minutes earlier. That is worth ${fmt((wq(24) - wq(21.6) + 2.4) * 4000 / 60 * .2, 0)} million a year, or ${fmt((wq(24) - wq(21.6) + 2.4) * 4000 / 60 * .2 - 120)} after its cost. The two offers look almost equal, and faster unloading is slightly ahead.</p>
<p>Now calculate the same for days that start with an empty yard.</p>
<div data-run="4"></div>
<div data-essay="1"></div>` },
  { id: 'drill6', lens: 'math', title: 'Practice: waiting times', html: R`<div data-drills="17-20"></div>` },

  /* ================= Deep dive 3 ================= */
  { id: 'filings', lens: 'data', title: 'Two real reports', html: R`
<p>So far all numbers came from an invented store. Listed companies publish the same numbers every year. These lines are from the reports of Walmart, for the year to 31 January 2026, and Nike, for the year to 31 May 2026. All values are in million US dollars. {{wmt,nke}}</p>
<div class="scroll"><table><thead><tr><th></th><th>Walmart</th><th>Nike</th></tr></thead><tbody>
<tr><td>Revenue</td><td>${fmt(CO.Walmart.rev)}</td><td>${fmt(CO.Nike.rev)}</td></tr><tr><td>Cost of sales</td><td>${fmt(CO.Walmart.cogs)}</td><td>${fmt(CO.Nike.cogs)}</td></tr>
${[['Receivables: customers have not paid yet', 'ar'], ['Inventories', 'inv'], ['Accounts payable: suppliers are not paid yet', 'ap']].map(([n, k]) => `<tr><td>${n}<br><span class="soft">start and end of the year</span></td><td>${CO.Walmart[k].map(v => fmt(v)).join('<br>')}</td><td>${CO.Nike[k].map(v => fmt(v)).join('<br>')}</td></tr>`).join('')}</tbody></table></div>
<p>The names in reports differ from the names on day 2. Days of supply are called DIO, days inventory outstanding. The time until customers pay is DSO, days sales outstanding. The time until we pay is DPO, days payables outstanding.</p>
<p><b>Which base?</b> Divide each amount by the flow that fills it. Inventory and payables are recorded at cost, so divide them by the cost of sales per day. Receivables are recorded at selling price, so divide them by revenue per day. This is Little's law three times: an amount, divided by a flow, is a time.</p>
$$\text{DIO} = \frac{\text{inventory}}{\text{cost of sales}/365} \qquad \text{DSO} = \frac{\text{receivables}}{\text{revenue}/365} \qquad \text{DPO} = \frac{\text{payables}}{\text{cost of sales}/365}$$
<div data-ask="10"></div>
<div data-run="5"></div>` },
  { id: 'snapshot', lens: 'data', title: 'A photo on a quiet day', html: R`
<p>For Walmart you used the average of two days, both at the end of January. For a retailer this is the quietest moment: Christmas is over and the shelves are being emptied. Walmart also publishes a balance sheet after each quarter. On 31 October 2025, before Christmas, its inventories were 65,354 million. {{wmq}}</p>
<div data-ask="11"></div>
<p>The number for January is not false, and nobody did anything wrong. But if one company closes its books in January and another in October, you compare a quiet day with a busy one. When you can, use the average of all quarters. When you cannot, say so.</p>
<h3>One event in two places</h3>
<p>Nike's receivables rose from 4,717 to 5,931. Do its customers pay later? The notes to the report give another reason. The United States had to return certain customs duties, and 684 of the 5,931 were refunds still on their way to Nike. {{nke}} That money has nothing to do with shops that buy shoes.</p>
<p>The same event also made the year look more profitable. Nike booked a refund of 986 in total as a reduction of its cost of sales. {{nke}} Take it out, and the cost of sales is ${fmt(CO.Nike.cogs + 986)}. The gross margin is then ${fmt((1 - (CO.Nike.cogs + 986) / CO.Nike.rev) * 100, 1)}% instead of ${fmt(N.m * 100, 1)}%. No product became cheaper to make.</p>
<div class="key"><p>Before you explain a jump, look for a single event in the notes. It is the same rule as for the coffee on day 1: one event, or a habit?</p></div>` },
  { id: 'fair', lens: 'data', title: 'When is a comparison fair?', html: R`
<p>Walmart turns its inventory ${fmt(W.turns, 1)} times a year and Nike ${fmt(N.turns, 1)} times. Does Nike manage its inventory badly? On day 2 you read that retailers with a higher margin turn more slowly: 1% more margin, 0.29% fewer turns. {{gfr}} Use it to see how much of the gap the margin can explain.</p>
<div class="scroll"><table class="work"><tbody>
<tr><td>Gross margins</td><td>Walmart $${fmt(W.m * 100, 1)}\%$, Nike $${fmt(N.m * 100, 1)}\%$</td></tr>
<tr><td>Ratio of the margins</td><td>$${fmt(N.m * 100, 1)}/${fmt(W.m * 100, 1)} = ${fmt(N.m / W.m, 2)}$</td></tr>
<tr><td>Effect on turns</td><td>$${fmt(N.m / W.m, 2)}^{-0.29} = ${fmt(pull, 2)}$</td></tr>
<tr><td>Expected turns</td><td>$${fmt(W.turns, 1)} \times ${fmt(pull, 2)} = ${fmt(W.turns * pull, 1)}$</td></tr></tbody></table></div>
<p>The margin explains a small part. ${fmt(W.turns * pull, 1)} is still far from ${fmt(N.turns, 1)}. Before you call the rest "bad management", doubt the calculation itself:</p>
<ul><li>Nike's margin contains the refund from the last section. Without it the expected turns change a little, but not the conclusion.</li><li>The 0.29 was estimated from US <b>retailers</b> between 1987 and 2000. Nike designs shoes, has them made in Asia and sells most of them to other shops. It is outside the group that the number describes.</li><li>A large part of Walmart's sales is food, which must turn fast. A shoe exists in 15 sizes and is ordered months before the season.</li><li>Goods on a ship from Vietnam to the United States can belong to Nike for weeks. A longer chain needs more stock. That is Little's law, not laziness.</li></ul>
<p>A better question for Nike would be: how did its turns change over ten years, and how do they compare with Adidas or Puma?</p>` },
  { id: 'gmroi', lens: 'math', title: 'Profit per dong on the shelf', html: R`
<p>Two products compete for the same shelf. One has a high margin and moves slowly. The other has a low margin and moves fast. Neither turns nor margin alone can decide. Ask instead: for each dong that lies in stock, how much gross profit comes back per year? This is [[GMROI::Gross margin return on inventory: gross profit per year divided by average inventory at cost]].</p>
<p>Let $V$ be the revenue per year, $m$ the gross margin and $I$ the average inventory at cost. Gross profit is $mV$ and COGS is $(1-m)V$. Multiply and divide by COGS:</p>
$$\text{GMROI} = \frac{mV}{I} = \frac{mV}{(1-m)V} \times \frac{(1-m)V}{I} = \frac{m}{1-m} \times \text{turns}$$
<p>$\frac{m}{1-m}$ is the markup from lesson T1. So GMROI is <b>markup times turns</b>: how much you earn each time, times how often.</p>
<div data-ask="12"></div>
<div data-fig="shelf"></div>
<p>Every product on the same dashed curve earns the same. The curve has the form $y = k/x$ from lesson T2. Shampoo has the higher markup, 44% against 28% for rice. Still, rice earns almost twice as much per dong, because it moves faster. Shampoo is last, although one bottle earns more money than any other product in the store.</p>
<p><b>What the number leaves out.</b> Shelf space, handling, and customers who come for the water and buy the rice. A product with a low GMROI may be the reason why people enter the store. Use it to find products to talk about, not to remove them automatically.</p>` },
  { id: 'chain', lens: 'sc', title: 'Paying later: who wins, who loses?', html: R`
<p>A company buys goods for 20 million VND a day. It pays after 45 days. A manager proposes to pay after 90 days: "Our cash-to-cash cycle falls by 45 days, and it costs nothing."</p>
<p>By Little's law the extra debt to the supplier is $20 \times 45 = 900$ million VND. The company no longer needs to borrow this amount. The supplier must borrow it now. The bank knows them both: the large company pays 8% interest a year, the small supplier 14%.</p>
<div data-ask="13"></div>
<p>So the proposal moves money from a weak partner to a strong one, and some is lost on the way. Is there an agreement that both prefer? The company continues to pay after 45 days, and the supplier lowers its price a little.</p>
<div data-fig="deal"></div>
<div data-essay="2"></div>` },
  { id: 'drill7', lens: 'math', title: 'Practice: reports and profit', html: R`<div data-drills="20-23"></div>` });

const annual = 20 * 365;
L.asks.push(
  { q: 'Use the row of $D_c$ above. How much profit would be lost at the level $S = 75$? Each box earns 8.', num: sum(need(75)) * M, tol: .5, hint: 'Only two cycles ask for more than 75 boxes: 132 and 87.', why: `$(132-75) + (87-75) = 57 + 12 = 69$ boxes, and $69 \\times 8 = ${sum(need(75)) * M}$.` },
  { q: 'A supplier now offers eggs with a better box, so that less is broken. The loss overnight falls, everything else stays. What happens to the best level?', opts: [['It rises, because each evening on the shelf costs less', 'The saving of the next box is unchanged and its cost is lower. So more boxes are worth it.'], ['It falls, because fewer eggs need to be replaced', 'Compare the next box again. Its saving is the same. What happened to its cost?'], ['It stays, because customers ask for the same number', 'The demand is the same, but the best level depends on two sides.']] },
  { q: 'A product has the fill rate 98% and the cycle service level 60%. What describes it best?', opts: [['It runs out often, but only by a few units', '4 of 10 cycles end empty, and still only 2% of the units are missing.'], ['It runs out rarely, but then by many units', 'Then the cycle service level would be high.'], ['One of the two numbers must be wrong', 'They count different things: cycles and units.']] },
  { q: 'Unloading times of four trucks: 14, 34, 24, 24 minutes. The mean is 24. What is the coefficient of variation $c$? Two decimals.', num: Math.sqrt(50) / 24, tol: .012, hint: 'The distances are $-10, 10, 0, 0$. Average their squares over 4 trucks, then take the root.', why: `Squares: 100, 100, 0, 0. Their mean is 50. $\\sqrt{50} = 7.07$, and $7.07/24 = ${fmt(Math.sqrt(50) / 24, 2)}$.` },
  { q: 'Appointments make the arrivals more regular: $c_a^2 = 0.25$ instead of 1. Unloading stays at $c_s^2 = 1$, $\\rho = 0.8$ and $t = 24$. What is the waiting time in minutes?', num: 60, tol: .3, hint: 'First the variability part: $(0.25 + 1)/2$.', why: '$0.625 \\times \\frac{0.8}{0.2} \\times 24 = 0.625 \\times 96 = 60$ minutes.' },
  { q: 'Use the formula. Appointments bring the wait from 96 to 60 minutes for 4,000 trucks. What is the net benefit per year in million VND, after the cost of 40?', num: 440, tol: 1, hint: 'Minutes saved per truck, times trucks, divided by 60, times 0.2 million per hour. Then subtract the cost.', why: '$36 \\times 4000 / 60 = 2400$ hours. $2400 \\times 0.2 = 480$ million. $480 - 40 = 440$.' },
  { q: 'Before you program: calculate DIO for Walmart by hand. Use the average of the two inventories. One decimal.', num: W.dio, tol: .15, hint: `The average is $(56435 + 58851)/2 = 57643$. The cost of sales per day is $535395/365$.`, why: `$535395/365 = ${fmt(535395 / 365, 1).replace(',', '')}$ per day, and $57643 / ${fmt(535395 / 365, 1).replace(',', '')} = ${fmt(W.dio, 1)}$ days.` },
  { q: 'By how many percent were the inventories in October 2025 higher than at the end of January 2026 (58,851)? Whole percent.', num: (65354 / 58851 - 1) * 100, tol: .6, hint: 'Divide the larger by the smaller value and subtract 1.', why: `$65354/58851 = ${fmt(65354 / 58851, 3)}$, so about ${fmt((65354 / 58851 - 1) * 100)}% higher.` },
  { q: 'Product A: margin 20%, 12 turns a year. Product B: margin 50%, 3 turns a year. Which one earns more gross profit per dong of stock?', opts: [['Both earn the same', 'A: $\\frac{0.2}{0.8} \\times 12 = 3$. B: $\\frac{0.5}{0.5} \\times 3 = 3$.'], ['A, because it moves four times as fast', 'Its markup is only a quarter of B\'s. Calculate both.'], ['B, because its margin is higher', 'It earns more each time, but not as often. Calculate both.']] },
  { q: 'What does the change cost the two companies together per year, in million VND? The company saves 8% of 900, the supplier pays 14% of 900.', num: 54, tol: .5, hint: 'Supplier: $0.14 \\times 900$. Company: $0.08 \\times 900$.', why: 'The supplier pays 126 more and the company saves 72. Together they lose $126 - 72 = 54$ million a year.' });

L.essays = [
  { q: 'The owner asks: "So shall I set the level for eggs to 87?" Answer in 60 to 120 words. Give a recommendation, its value, and the reason why you are not certain.', min: 50, answer: R`<p>Yes, raise the level, but treat 87 as a first try. In these 28 days it would have reduced lost profit plus spoiled eggs from ${fmt(now.total)} to ${fmt(B87.total)} thousand VND. Most of the benefit comes from one cycle in which a delivery did not come. If the supplier becomes reliable, a much lower level is enough. The result also depends on the guess that 2% is lost overnight: with 5%, today's 62 would be the best level. So please count broken and old eggs every evening for two weeks, and ask the supplier about the missing delivery. Then we calculate again.</p>`, points: ['A clear recommendation in the first sentence', `The value in money and its period: about ${Math.round(now.total) - Math.round(B87.total)} thousand VND in four weeks`, 'The one missed delivery, or the fact that a single cycle decides', 'The 2% as a guess, and what happens if it is wrong', 'A next step that reduces the uncertainty'] },
  { q: 'Write to the manager of the warehouse, 80 to 150 words. Which offer do you recommend? Explain why the textbook formula and your simulation disagree, in words that a manager understands.', min: 60, answer: R`<p>I recommend appointments. On a normal day of 16 trucks they shorten the average wait from about 37 to about 26 minutes. That is worth about 150 million VND a year and costs 40. Faster unloading saves about 8 minutes of waiting and 2.4 minutes at the dock. That is worth about 145 million and costs 120.</p><p>The usual formula shows much larger savings and puts the two offers almost level. It describes a dock that works day and night, where the queue has time to grow. Ours starts every morning with an empty yard, so the long queues never fully build up.</p><p>Two things I do not know: whether the drivers will keep their appointments, and whether trucks really come evenly over the day. We should write down arrival times for two weeks before we sign.</p>`, points: ['One clear recommendation', 'Net value: the benefit minus the cost, for both offers', 'The reason for the disagreement: the formula describes the long run, a day starts empty', 'No formulas and no Greek letters in a letter to a manager', 'An assumption that could be wrong, and how to check it'] },
  { q: 'You advise the company. Write 80 to 150 words: should it pay after 90 days, or make another agreement with the supplier? Name the range of prices that both sides accept, and one risk that the interest calculation does not show.', min: 60, answer: R`<p>Do not extend to 90 days. Offer to keep 45 days in exchange for a lower price. The extension saves the company 72 million VND a year in interest and costs the supplier 126 million. So any price reduction between 72 and 126 million a year is better for both than the extension. On purchases of ${fmt(annual)} million, this is between ${fmt(72 / annual * 100, 1)}% and ${fmt(126 / annual * 100, 1)}%. A reduction of about 1.4% shares the advantage.</p><p>There is also a risk that no interest rate shows. A small supplier without cash buys less material, delivers late or closes. Finding a new one could cost far more than 72 million. And the cash-to-cash number would have looked excellent until that day.</p>`, points: ['Both effects in money: 72 saved, 126 lost', 'The range between 72 and 126 million, or about 1.0% to 1.7% of the price', 'The view of the whole chain, not of one company', 'A risk beyond interest: late deliveries, lower quality or a supplier that fails'] }];

const READ = R`import csv

rows = []
for row in csv.DictReader(open("daily.csv")):
    for col in ["opening", "received", "asked", "sold", "closing"]:
        row[col] = int(row[col])
    rows.append(row)
`, REP = R`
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
`, SIM = R`import random

def average_wait(gap, service, trucks, days):
    total = 0
    for d in range(days):
        wait = 0
        for i in range(trucks):
            total += wait
            wait = max(0, wait + service() - gap())
    return total / (trucks * days)
`;
L.runs = [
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
    print([round(x, 1) for x in measures(c)])`, done: `Walmart waits about ${fmt(W.ccc)} days for its money, Nike about ${fmt(N.ccc)}. Most of the difference is inventory, and a good part is customers: Walmart is paid at the checkout, Nike sends invoices to shops.` }];

L.drills.push(
  { s: 'Lost profit at a level', make: r => { const S = r.int(8, 14) * 5, m = r.int(3, 12), d = Array.from({ length: 5 }, () => S + r.int(-20, 25)); if (!d.some(x => x > S)) d[2] = S + 9; const x = d.map(v => plus(v - S)), t = sum(x); return { q: `The shelf is filled up to $S = ${S}$ at each delivery. In five cycles customers asked for ${d.join(', ')} units. Each unit earns ${m}. How much profit was lost?`, num: t * m, hint: '$(D_c - S)^+$ for each cycle, then the sum, then the profit per unit.', steps: [`Missing per cycle: ${x.join(', ')}`, `Sum: ${t} units`, `$${t} \\times ${m} = ${t * m}$`] }; } },
  { s: 'Is a higher level worth it?', make: r => { const S = r.int(8, 14) * 5, k = r.pick([5, 10]), m = r.int(4, 12), h = r.int(8, 30) * 10 / 10, d = Array.from({ length: 6 }, () => S + r.int(-15, 22)); if (!d.some(x => x > S)) d[1] = S + k + 3; const lost = v => sum(d.map(x => plus(x - v))), a = lost(S), b = lost(S + k), g = (a - b) * m - h; return { q: `Six cycles asked for ${d.join(', ')} units. A unit earns ${m}. The level rises from ${S} to ${S + k}, and the extra stock costs ${h} in total over this time. What is the net gain? It can be negative.`, num: g, hint: 'Lost units at both levels first. Only the difference counts.', steps: [`Lost at ${S}: ${a} units. Lost at ${S + k}: ${b} units.`, `Saved: $${a} - ${b} = ${a - b}$ units, worth $${a - b} \\times ${m} = ${(a - b) * m}$`, `$${(a - b) * m} - ${h} = ${g}$`] }; } },
  { s: 'Level for a target fill rate', make: r => { const S0 = r.int(6, 10) * 10, d = [S0 - r.int(5, 20), S0 + r.int(12, 30), S0 - r.int(1, 15), S0 + r.int(2, 10)], A = sum(d), miss = Math.max(1, Math.floor(A * r.pick([.02, .03, .05]))), a = Math.max(...d), b = [...d].sort((x, y) => y - x)[1]; const S = a - miss >= b ? a - miss : (a + b - miss) / 2, need = Math.ceil(S - 1e-9), lost = sum(d.map(x => plus(x - need))); return { q: `Four cycles asked for ${d.join(', ')} units, ${A} in total. At most ${miss} units may be missing over all four cycles. What is the lowest whole-number level that is enough?`, num: need, hint: `Start below the largest demand, ${a}, and ask how many units are missing. Then look at the second largest, ${b}.`, steps: [`If only the largest cycle runs short, the level is at least $${a} - ${miss} = ${a - miss}$.`, a - miss >= b ? `This is not below ${b}, so no other cycle runs short.` : `This is below ${b}, so two cycles run short: $(${a} - S) + (${b} - S) \\leq ${miss}$, which gives $S \\geq ${fmt(S, 1)}$.`, `The lowest level is ${need}. Then ${lost} units are missing.`] }; } },
  { s: 'Wait at a dock', make: r => { const gap = r.pick([20, 30, 40, 60]), p = r.pick([.5, .6, .75, .8, .9]), t = gap * p, ca = r.pick([0, .25, .5, 1]), cs = r.pick([.25, .5, 1]), v = (ca + cs) / 2 * p / (1 - p) * t; return { q: `A truck arrives every ${gap} minutes on average. Unloading takes ${fmt(t, t % 1 ? 1 : 0)} minutes. $c_a^2 = ${ca}$ and $c_s^2 = ${cs}$. What is the average waiting time in minutes by the formula? One decimal.`, num: v, tol: .06, hint: 'Three factors: variability, utilization, time.', steps: [`$\\rho = ${fmt(t, t % 1 ? 1 : 0)}/${gap} = ${p}$, so $\\frac{\\rho}{1-\\rho} = ${fmt(p / (1 - p), 2)}$`, `Variability: $(${ca} + ${cs})/2 = ${(ca + cs) / 2}$`, `$${(ca + cs) / 2} \\times ${fmt(p / (1 - p), 2)} \\times ${fmt(t, t % 1 ? 1 : 0)} = ${fmt(v, 1)}$ minutes`] }; } },
  { s: 'Follow four trucks', make: r => { const g = [r.int(10, 40), r.int(10, 40), r.int(10, 40)], s = [r.int(20, 45), r.int(20, 45), r.int(20, 45)], w = [0]; g.forEach((x, i) => w.push(plus(w[i] + s[i] - x))); return { q: `The first truck finds a free dock. The gaps to the next three trucks are ${g.join(', ')} minutes. Unloading the first three trucks takes ${s.join(', ')} minutes. How long does the fourth truck wait?`, num: w[3], hint: 'Go truck by truck: wait before + unloading before − gap, but never below 0.', steps: g.map((x, i) => `Truck ${i + 2}: $${w[i]} + ${s[i]} - ${x} = ${w[i] + s[i] - x}$${w[i] + s[i] < x ? ', so it waits 0 minutes' : ` minutes${i < 2 ? '' : ` of waiting: ${w[3]}`}`}`) }; } },
  { s: 'How many trucks in the yard?', make: r => { const l = r.pick([2, 3, 4, 5]), p = r.pick([.5, .75, .8, .9]), Ls = p / (1 - p), W1 = Ls / l * 60, t = p / l * 60, v = W1 - t; return { q: `${l} trucks arrive per hour, completely at random. The dock is busy ${p * 100}% of the time, and unloading times are completely random as well. How many minutes does a truck wait <b>before</b> unloading, on average? One decimal.`, num: v, tol: .06, hint: 'First the average number in the yard, then Little\'s law, then subtract the unloading time.', steps: [`$L = \\frac{${p}}{${fmt(1 - p, 2)}} = ${fmt(Ls, 1)}$ trucks in the yard`, `$W = L/\\lambda = ${fmt(Ls, 1)}/${l}$ hours $= ${fmt(W1, 1)}$ minutes`, `Unloading takes $\\rho/\\lambda = ${p}/${l}$ hours $= ${fmt(t, 1)}$ minutes. Waiting: $${fmt(W1, 1)} - ${fmt(t, 1)} = ${fmt(v, 1)}$`] }; } },
  { s: 'Cash-to-cash from a report', make: r => { const c = r.int(2, 9) * 365, v = Math.round(c * r.pick([1.25, 1.5, 2])), i = [r.int(20, 60), r.int(20, 60)].map(d => c / 365 * d), a = r.int(5, 50), p = r.int(20, 70), ar = Math.round(v / 365 * a), ap = c / 365 * p, dio = (i[0] + i[1]) / 2 / c * 365, dso = ar / v * 365, x = dio + dso - p; return { q: `Million VND: revenue ${fmt(v)}, cost of sales ${fmt(c)}. Inventory was ${fmt(i[0])} at the start and ${fmt(i[1])} at the end of the year. Average receivables ${fmt(ar)}, average payables ${fmt(ap)}. What is the cash-to-cash cycle in days? One decimal.`, num: x, tol: .11, hint: 'Inventory and payables: divide by the cost of sales per day. Receivables: divide by revenue per day.', steps: [`DIO: $${fmt((i[0] + i[1]) / 2, 1)} / (${c}/365) = ${fmt(dio, 1)}$`, `DSO: $${ar} / (${v}/365) = ${fmt(dso, 1)}$`, `DPO: $${ap} / (${c}/365) = ${p}$`, `$${fmt(dio, 1)} + ${fmt(dso, 1)} - ${p} = ${fmt(x, 1)}$ days`] }; } },
  { s: 'GMROI', make: r => { const cost = r.int(20, 80), k = r.pick([.25, .5, .6, .8, 1]), price = cost * (1 + k), units = r.int(20, 90) * 10, stock = r.int(3, 25) * 5, v = units * cost * k / (stock * cost); return { q: `A product costs ${cost} and sells for ${fmt(price, price % 1 ? 2 : 0)}. The store sells ${units} units a year and has ${stock} in stock on average. How much gross profit does each dong of stock bring per year? One decimal.`, num: v, tol: .06, hint: 'Markup times turns.', steps: [`Markup: $(${fmt(price, price % 1 ? 2 : 0)} - ${cost})/${cost} = ${k}$`, `Turns: $${units}/${stock} = ${fmt(units / stock, 2)}$`, `$${k} \\times ${fmt(units / stock, 2)} = ${fmt(v, 1)}$`] }; } },
  { s: 'Who pays for later payment?', make: r => { const d = r.int(5, 40), k = r.pick([15, 30, 45]), a = r.pick([5, 6, 8]), b = a + r.pick([4, 5, 7]), D = d * k, v = D * (b - a) / 100; return { q: `A company buys for ${d} million VND a day and starts to pay ${k} days later than before. Its interest rate is ${a}% a year, its supplier's is ${b}%. How much do both together lose per year, in million VND? Two decimals.`, num: v, tol: .011, hint: 'The extra debt is a stock: flow times time. Then compare the two interest rates.', steps: [`Extra debt: $${d} \\times ${k} = ${D}$ million`, `The company saves $${a}\\% \\times ${D} = ${fmt(D * a / 100, 2)}$. The supplier pays $${b}\\% \\times ${D} = ${fmt(D * b / 100, 2)}$.`, `Together they lose ${fmt(v, 2)} million a year.`] }; } });

/* ---------- figures ---------- */
const short = { R01: 'Rice', N01: 'Noodles', C01: 'Coffee', W01: 'Water', M01: 'Milk', E01: 'Eggs', S01: 'Shampoo', T01: 'Toothpaste' };
Object.assign(L.figs, {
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
  deal(b) { figure(b, 'A lower price instead of a later payment', `Purchases of ${fmt(annual)} million VND a year. Compared with today, per year.`); let d = 5; const o = el('<div></div>'), say = el('<p class="say"></p>'), go = () => { const v = annual * d / 1000, row = (n, x, c) => [n, x, c]; flow(o, `<div class="pairs">${[['Pay after 90 days', 72, -126], ['Pay after 45 days, price ' + fmt(d / 10, 1) + '% lower', v, -v]].map(([t, x, y]) => `<h4>${t}</h4>${hbars([row('Company gains', Math.abs(x), ''), row('Supplier loses', Math.abs(y), 'hot')].map((r, i) => [...r, t.slice(0, 9) + i]), 150)}`).join('')}</div>`); say.innerHTML = v <= 72 ? `The company gains only ${fmt(v)}. It prefers to pay later.` : v >= 126 ? `The supplier loses ${fmt(v)}. It prefers to be paid later.` : `<b>Both prefer this agreement.</b> The company gains ${fmt(v - 72)} more and the supplier loses ${fmt(126 - v)} less than with 90 days.`; }; b.append(o); controls(b, range('Price reduction', { min: 0, max: 20, value: d, show: v => fmt(v / 10, 1) + '%' }, v => { d = v; go(); })); b.append(say); go(); } }); }
