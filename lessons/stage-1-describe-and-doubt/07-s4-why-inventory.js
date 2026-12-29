/* S4: why inventory exists and what it costs. Data: 500 real products (data/s3-demand.js); the lamp importer is invented. */
{ const R = String.raw,
  plain = (x, d = 0) => fmt(x, d).replace(/,/g, '').replace('−', '-'),
  pc = (x, d = 0) => fmt(x * 100, d) + '%',
  { sum, mean, sd } = Stat,
  tab = (h, rows) => `<div class="scroll"><table><thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,
  /* The lamp importer */
  DAY_ = 120, LOT = 6000, SEA = 40, SAFE = 1500, HAVE = 14100, COST = 400, PIPE = DAY_ * SEA, CYC = LOT / 2, OLD = HAVE - PIPE - CYC - SAFE,
  /* ABC on 500 products: value = units × usual price */
  P = Real.products.map((p, i) => ({ i, name: p.name, price: p.price, units: sum(p.weeks), v: sum(p.weeks) * p.price })), VAL = [...P].sort((a, b) => b.v - a.v), TV = sum(P.map(p => p.v)),
  CUM = (() => { let c = 0; return VAL.map(p => (c += p.v) / TV); })(), NA = CUM.findIndex(c => c >= .8), NB = CUM.findIndex(c => c >= .95) - NA, NC = 500 - NA - NB,
  VOL = [...P].sort((a, b) => b.units - a.units), both = VAL.slice(0, 100).filter(p => VOL.slice(0, 100).includes(p)).length,
  /* Stock that disappears without a record. Order Q when the record falls to rp; the goods come after 3 days. */
  leak = ({ loss, count = 0, rp = 41, Q = 50, T = 365, seed = 1 }) => { const r = Model.rng(seed), po = l => { let k = 0, p = r(), e = Math.exp(-l); while (p > e) { k++; p *= r(); } return k; }; let x = 60, rec = 60, miss = 0, ask = 0, gone = 0, pipe = [], real = [], book = []; for (let t = 0; t < T; t++) { if (count && t && t % count === 0) rec = x; pipe.filter(p => p === t).forEach(() => { x += Q; rec += Q; }); pipe = pipe.filter(p => p > t); const d = Math.max(0, Math.round(10 + 2 * Model.normal(r))), s = Math.min(x, d); x -= s; rec -= s; miss += d - s; ask += d; const z = Math.min(x, po(10 * loss)); x -= z; gone += z; if (rec + pipe.length * Q <= rp) pipe.push(t + 3); real.push(x); book.push(rec); } return { miss: miss / ask, gone, real, book, stock: mean(real) }; },
  leaks = o => { const a = Array.from({ length: 40 }, (_, i) => leak({ ...o, seed: i + 1 })); return { miss: mean(a.map(x => x.miss)), gone: mean(a.map(x => x.gone)), stock: mean(a.map(x => x.stock)) }; },
  L0 = leaks({ loss: 0 }), L1 = leaks({ loss: .01 }), L2 = leaks({ loss: .02 }), L1c = leaks({ loss: .01, count: 90 }),
  /* Valuation */
  BUY = [[100, 400], [100, 440], [100, 500]], SOLD = 180, PRICE = 600, cogs = m => { const n = sum(BUY.map(b => b[0])), all = sum(BUY.map(([q, c]) => q * c)); if (m === 'avg') return SOLD * all / n; let left = SOLD, c = 0; for (const [q, p] of m === 'fifo' ? BUY : [...BUY].reverse()) { const u = Math.min(left, q); c += u * p; left -= u; } return c; }, SPENT = sum(BUY.map(([q, c]) => q * c)),
  /* Clear or keep */
  HM = COST * .25 / 12, FULL = 450, CLEAR = 260, KEEPM = (FULL - CLEAR) / HM,
  need = (h, Q, b, D) => h * Q / (b * D);
Lessons.s4 = { code: 'S4', title: 'Why inventory exists and what it costs', cpim: 6, lead: 'Every box on a shelf is there for a reason, or because nobody asked. In this lesson you find the reason for each box, calculate what it costs to keep it, decide which products deserve your time, and find out why the computer is often wrong about what is there.', strands: [],
  days: [['Why is this box here?', ['cfo', 'reasons', 'split', 'levers', 'drill1'], 60, 'You will divide a stock into its reasons, and answer a manager who wants to cut 30% of everything.'],
    ['Half of the lot', ['saw', 'steps', 'floor2', 'flowin', 'drill2'], 60, 'You will prove how much stock a lot size creates, and see where the famous "half" stops being true.'],
    ['What does it cost to keep a box?', ['bill', 'disappear', 'rate', 'toolittle', 'drill3'], 55, 'You will calculate a yearly rate for holding stock, and learn which costs belong in it and which do not.'],
    ['Which products deserve your time?', ['pareto', 'trap', 'onemore', 'matrix', 'drill4'], 65, 'You will rank 500 real products, and derive why a cheap screw may need a better service than an expensive machine.'],
    ['The number in the computer is wrong', ['records', 'leaky', 'frozen', 'repair', 'drill5'], 60, 'You will watch how a loss of one percent empties a shelf, while the computer reports that everything is fine.'],
    ['Count smart', ['once', 'plan', 'accuracy', 'sample', 'drill6'], 50, 'You will make a counting plan that fits into the working day, and measure whether the records become better.'],
    ['What is the stock worth?', ['three', 'lower', 'clear', 'answer', 'drill7'], 65, 'You will see how the same goods give three different profits, and derive how much of an old stock you should sell today.']],
  sections: [
  /* ================= Part 1 ================= */
  { id: 'cfo', lens: 'sc', title: 'Cut 30%, everywhere', html: R`
<p>A company imports desk lamps. It sells ${DAY_} a day, on 300 days a year. The new head of finance looks at the books: ${fmt(HAVE)} lamps in stock, ${fmt(HAVE * COST / 1e6, 1)} billion VND. He writes to all departments: <b>"Cut the stock by 30% until the end of the quarter."</b> The money is real, and the wish is reasonable. Before you read on, think about what the buyers will do on the next morning.</p>
<p>They order less of everything, because this is the only thing that they can do quickly. The good lamps, which sell every day, run out first, because they move. The old lamps, which nobody buys, stay where they are. After three months the stock is 30% lower, the shelves of the best products are empty, and the old lamps are still there. The order was followed, the target was reached, and the company is worse than before.</p>
<p>The mistake is to see stock as one thing that somebody can make smaller. A stock is a result. Boxes lie there because somebody decided something: the size of an order, the choice of a ship and not a plane, a promise to customers. <b>If you do not change the decision, the boxes come back.</b> So this lesson treats stock like a doctor treats a fever. Before you fight it, you ask what causes it. For every box the question is: why are you here?</p>
<p>You will need four things for a good answer to the letter: the reasons for the stock, what it costs, where to look first, and whether the number ${fmt(HAVE)} is true at all. The seven parts follow this order, and at the end you write the answer.</p>
<div data-ask="0"></div>` },
  { id: 'reasons', lens: 'sc', title: 'Six reasons, and one that is none', html: R`
<p>Why does a company keep goods at all, if they cost money? There are six good reasons, and one more category that is only a polite name for a mistake:</p>
<div class="scroll"><table class="terms"><tbody>
<tr><td>Cycle stock</td><td>You buy or produce in lots, because each order costs something. The lot is used up slowly</td></tr>
<tr><td>Safety stock</td><td>Demand and lead times are uncertain. This stock is for the bad weeks</td></tr>
<tr><td>Pipeline stock</td><td>Goods that are on the way, on a ship or between two machines. You own them, but you cannot sell them yet</td></tr>
<tr><td>Anticipation stock</td><td>Built up before something that you know: a season, a promotion, a holiday of the factory</td></tr>
<tr><td>Decoupling stock</td><td>A buffer between two steps, so that one can work when the other one stands still</td></tr>
<tr><td>Hedge stock</td><td>Bought early because the price or the supply may become worse. This is a bet</td></tr>
<tr><td>Excess stock</td><td>More than any of these reasons can explain: old models, wrong forecasts, cancelled orders</td></tr></tbody></table></div>
<p>Do not learn the names. Learn the question behind each one: <b>what would have to change in the world, so that we do not need this box?</b> If orders cost nothing, you could order every day, and there is no cycle stock. If nothing were uncertain, there is no safety stock. If goods moved at the speed of light, there is no pipeline. So every reason points to something real in the world, and only when this changes the stock can fall for good.</p>
<p>In the figure, build a warehouse from its reasons. Switch them on one after the other. Each has its own shape over the year, and with some practice you can recognize a reason by its shape.</p>
<div data-fig="year"></div>
<p>The lots make a saw, the safety stock a flat floor, the season a hill. The old models look exactly like the safety stock, a flat floor that never moves. This is why nobody notices them. A chart cannot tell you whether a floor protects somebody or only lies there.</p>
<p>Is this only a nice classification, or do real companies behave like this? Rumyantsev and Netessine looked at 722 public companies in the United States from 1992 to 2002. Companies with more uncertain demand, longer lead times and higher margins had more stock, and large companies had less stock for their size. {{rnn}} This is what the reasons predict. A higher margin does it too, because a lost sale then hurts more (S2). Only for the cost of holding stock the results were mixed.</p>
<div data-ask="1"></div>` },
  { id: 'split', lens: 'math', title: 'Divide the lamps', html: R`
<p>Now use the reasons on the ${fmt(HAVE)} lamps. You need four facts, and each of them somebody in the company knows. The company orders ${fmt(LOT)} lamps at a time. The ship needs ${SEA} selling days. The planner keeps ${fmt(SAFE)} lamps for safety. And the company pays when the ship leaves, so lamps at sea are in the books.</p>
<p>Begin with the <b>pipeline</b>. Little's law from S2 says rate times time, so $${DAY_} \times ${SEA} = ${plain(PIPE)}$ lamps are always at sea, no matter how many ships carry them. Next comes the <b>cycle stock</b>. A lot arrives with ${fmt(LOT)} lamps and is used up evenly, so on average half of it is there, ${fmt(CYC)}. (Part 2 proves the half.) The <b>safety stock</b> is given, ${fmt(SAFE)}. Now subtract everything that has a reason. What is left is $${HAVE} - ${PIPE} - ${CYC} - ${SAFE} = ${plain(OLD)}$ lamps <b>without</b> a reason.</p>
<p>This is a prediction, made at a desk. A walk through the warehouse confirms it. In the last row there are about ${fmt(OLD)} lamps of three old models.</p>
<p>Now the letter of the finance department looks different. He wants 30%, that is ${fmt(HAVE * .3)} lamps. The old models alone are more than that. <b>The good products do not have to be touched at all.</b> The same target that would have emptied the best shelves can be reached without hurting one customer. But there is one question that the letter did not ask: how did ${fmt(OLD)} old lamps get there? If nobody answers it, they will be back in two years.</p>
<div data-ask="2"></div>` },
  { id: 'levers', lens: 'sc', title: 'Which decision moves which stock?', html: R`
<p>For the rest of the stock, each reason belongs to a decision. This is useful, because it tells you which person you must talk to. Each kind of stock has its own handle. Pull the wrong one, and nothing moves.</p>
${tab(['Decision', 'What changes', 'By how much'], [
    ['Order 3,000 lamps twice as often', 'Cycle stock', `$${LOT / 2}/2$ less, ${fmt(LOT / 4)}. But twice as many orders`],
    ['A ship that is 10 days faster', 'Pipeline', `$${DAY_} \\times 10 = ${DAY_ * 10}$ less. Safety stock falls a little too`],
    ['A supplier that is always on time', 'Safety stock', 'You know from T5 how much: the part $\\mu^2\\,\\mathrm{Var}(L)$ disappears'],
    ['A better forecast', 'Safety stock', 'Only the part that comes from the customers'],
    ['Pay when the lamps arrive, not when they leave', 'Nothing moves', `${fmt(PIPE)} lamps disappear from the books. The supplier now owns them, and will want a better price`]])}
<p>Read the last line twice. The books look better, but in the chain there is not one lamp less. Moving stock to somebody else is not the same as needing less of it. The supplier now pays for the lamps at sea, and he will not do this for free. In S9 you will see that it often comes back as a higher price.</p>
<p>The table also has a weakness that a good student will notice. It treats the kinds as if they were independent, and they are not. If you order twice as often, there are twice as many moments at which the stock is low and something can go wrong. So less cycle stock may need more safety stock. S7 will calculate both together. For now, remember that a saving in one line can be paid in another.</p>
<div data-ask="3"></div>
<div data-essay="0"></div>` },
  { id: 'drill1', lens: 'math', title: 'Practice: reasons and amounts', html: R`<div data-drills="0-4"></div>` },
  /* ================= Part 2 ================= */
  { id: 'saw', lens: 'math', title: 'The saw', html: R`
<p>We have used "half of the lot" without a proof. Let us repair this, because the half is one of the most used numbers in inventory control, and it is not always right. A lot of $Q$ pieces arrives. Every day the same number is sold. When the shelf is empty, the next lot arrives. Draw the stock over time, and you see a saw. How much is there <b>on average</b>? In the figure, change the lot and the sales per day, and find out which of the two moves the dashed line.</p>
<div data-fig="saw"></div>
<p>Only the lot moves it. Many people expect that faster sales mean less stock, so the result needs a reason. The average over a time is the area under the line, divided by the time. You used this in S2 for Little's law. One tooth is a triangle with the height $Q$ and the length $T$:</p>
$$\text{average} = \frac{\frac{1}{2}\,Q\,T}{T} = \frac{Q}{2}$$
<p>The length $T$ cancels out. Faster sales make each tooth shorter, but there are more of them, and the height stays the same. Two products with a lot of 600 have the same average stock of 300, even if one sells in a week and the other one in a year. Their <b>turns</b> are completely different, of course, because turns compare the stock with the sales.</p>
<p>With the yearly demand $D$, you order $D/Q$ times a year. So a small lot means little stock and many orders, and a large lot means the opposite. In S5 you will find the best $Q$ between the two. Here you only need the half.</p>
<div data-ask="4"></div>` },
  { id: 'steps', lens: 'math', title: 'Real sales come in steps', html: R`
<p>The triangle is only a drawing. In a real shop, nobody sells a third of a lamp, and the stock falls in steps. Does the half survive this? Let a lot of 6 arrive in the morning, and let one piece be sold each day. If you count the stock each <b>evening</b>, you find 5, 4, 3, 2, 1 and 0. The average is 2.5 and not 3.</p>
<p>Something is wrong by half a piece. To see whether this is important, do it in general. A lot lasts $n$ days, and $d$ pieces are sold per day, so $Q = n\,d$. The evening stocks are $(n-1)d, \dots, 2d, d, 0$. With the sum rule from T1, $1 + 2 + \dots + (n-1) = \frac{n(n-1)}{2}$:</p>
$$\text{evening average} = \frac{d \cdot \frac{n(n-1)}{2}}{n} = \frac{(n-1)\,d}{2} = \frac{Q}{2} - \frac{d}{2}$$
<p>In the <b>morning</b>, before the sales, each value is $d$ larger, so the average is $\frac{Q}{2} + \frac{d}{2}$. The truth during the day lies between, at $Q/2$. So the formula is right for the average over the whole day, and a count at one moment differs from it by half a day of sales.</p>
<p>Is half a day of sales important? For a lot that lasts 50 days, no. For a bakery that gets fresh goods every day, it is everything: $n = 1$, the evening stock is 0, and the morning stock is $Q$. So when somebody shows you "the average stock", ask <b>at which time of the day it was counted</b>. A company that counts on Sunday night, just before the Monday delivery, always looks good. Nobody has to lie for this. It is enough to choose the moment.</p>
<div data-ask="5"></div>` },
  { id: 'floor2', lens: 'math', title: 'With safety stock, and with real demand', html: R`
<p>The second thing that the saw ignores is uncertainty. Add a safety stock $S$, and the saw stands on a floor. Its lowest point is now $S$ and its highest point is $S + Q$, so the average is</p>
<div class="key">$$\text{average stock} = S + \dfrac{Q}{2}$$</div>
<p>But real demand is random. The stock does not fall in a straight line, and just before the delivery it is sometimes above $S$ and sometimes below. Is the formula still right? That would be a surprise, since we have derived it from a drawing that is never true.</p>
<p>T5 helps. Let $D_L$ be the demand between the order and the delivery. You order when $R$ pieces are left. Just before the delivery, $R - D_L$ are there. This is a straight line in $D_L$, and averages go through straight lines, so on average it is $R - E(D_L)$. This is exactly the definition of the safety stock:</p>
$$S = R - E(D_L)$$
<p>Just after the delivery it is $Q$ more. So the average low point is $S$ and the average high point is $S + Q$, whatever the distribution looks like. The single teeth of the saw are all different, and their average is still the simple drawing.</p>
<p>You also know from T5 where to look for the weak point: where the line bends. It ends at zero. If the shelf is often empty, $R - D_L$ would be negative, but a shelf cannot hold −5 pieces. Then the true average is higher than the formula. With a good service this happens rarely, and the formula is fine. With a poor service it is not. Test it.</p>
<div data-run="0"></div>
<div data-ask="6"></div>` },
  { id: 'flowin', lens: 'math', title: 'When the lot does not arrive at once', html: R`
<p>The third assumption was that the whole lot arrives at once. For a truck this is true. A factory that produces its own lot works differently. The machine makes $p$ pieces a day, and at the same time $d$ pieces a day are sold. The stock grows only by $p - d$ a day. The machine runs for $Q/p$ days, so the highest stock is</p>
$$(p - d) \cdot \frac{Q}{p} = Q\Big(1 - \frac{d}{p}\Big)$$
<p>The picture is still made of triangles, so the average is half of this:</p>
$$\text{average} = \frac{Q}{2}\Big(1 - \frac{d}{p}\Big)$$
<p>Test the formula at its two ends. If the machine is very fast, $d/p$ is close to 0, and you are back at $Q/2$, because a very fast machine is like a truck. If the machine is only as fast as the customers, $d = p$, the bracket is 0. There is no stock at all, although the lot is large: every piece goes from the machine to the customer. This goes against the feeling of most managers. They buy the fastest machine that they can pay for. Here a slow machine, running all the time, needs less stock than a fast one that stops and starts. This is one of the ideas behind the flow lines in S13.</p>
<div data-ask="7"></div>` },
  { id: 'drill2', lens: 'math', title: 'Practice: average stock', html: R`<div data-drills="4-8"></div>` },
  /* ================= Part 3 ================= */
  { id: 'bill', lens: 'sc', title: 'The bill that nobody sends', html: R`
<p>You can now say how much stock a decision creates. To judge the decision, you must also know what this stock costs, and here a strange problem begins. For transport you get an invoice, but for stock you do not. A lamp that lies in the warehouse for a year causes costs in four places, and nobody adds them up.</p>
<div class="scroll"><table class="terms"><tbody>
<tr><td>Cost of capital</td><td>The money in the lamp could pay back a loan or open a new shop. It is a real cost, even if the company has no loan</td></tr>
<tr><td>Storage cost</td><td>Space, heating, workers who move and count the goods</td></tr>
<tr><td>Risk cost</td><td>Damage, theft, goods that become old or go out of fashion</td></tr>
<tr><td>Service cost of stock</td><td>Insurance, and in some countries a tax on stock</td></tr></tbody></table></div>
<p>The first line is the one that people forget most often. "We have no loan, so our stock is free." It is not. The money in the lamp could open a new shop, and whoever keeps the lamp gives up this chance. A cost is not only what you pay. It is also what you give up.</p>
<p>The costs are written as a rate: percent of the value of the goods, per year. An example for the lamps, with invented but normal numbers: capital 12%, storage 6%, risk 6%, insurance 1%. Together $i = 25\%$. A lamp costs ${COST} thousand VND, so</p>
$$h = i \cdot c = 0.25 \times ${COST} = ${COST * .25} \text{ thousand VND per lamp and year}$$
<p>The ${fmt(HAVE)} lamps cost ${fmt(HAVE * COST * .25 / 1e6, 2)} billion VND a year. Use the <b>cost</b> $c$ that you paid, not the selling price. The profit is not in the lamp yet.</p>
<p>How sure is the 25%? It is not very sure. Azzi and colleagues studied how ten companies calculate this rate, and already the kind of warehouse, with workers or automatic, changes it. {{azz}} So treat $i$ as a range and not as a number. If a decision is the same for 15% and for 35%, you do not need a better value. This is the sensitivity analysis from D4, and it saves you weeks of discussion about a rate that nobody can know.</p>
<div data-ask="8"></div>` },
  { id: 'disappear', lens: 'sc', title: 'Which costs disappear?', html: R`
<p>Now use the rate in a meeting, and it will be attacked at once. You propose to remove 5,000 lamps, and you write: "This saves $5{,}000 \times ${COST * .25} = 500{,}000$ thousand VND a year." The finance department asks: "Really? The rent of the warehouse is fixed for two more years. And we will not send any worker home."</p>
<p>He is right, and you know the argument from S3, where customers seemed to lose money. The rate of 25% tells you what the average lamp costs. The proposal is about the 5,000 lamps that go. For a decision, only the costs count that <b>change because of the decision</b>. These are the [[relevant costs::Costs that are different between the two options. Everything that stays the same does not matter for the choice]]. So go through the parts of the rate, and ask for each one what really happens:</p>
${tab(['Part', 'Rate', 'If 5,000 lamps go', 'Counts?'], [['Capital', '12%', 'The money comes back at once', 'Yes'], ['Storage', '6%', 'Rent and wages stay the same for two years', 'Not now'], ['Risk', '6%', 'What is not there cannot become old', 'Yes'], ['Insurance', '1%', 'The contract follows the value', 'Yes']])}
<p>So for the next two years use 19%, and the saving is $5{,}000 \times 0.19 \times ${COST} = ${plain(5000 * .19 * COST)}$ thousand VND a year. In two years the contract ends. Then the space counts too, if you really rent less.</p>
<p>It also works in the other direction, and this is forgotten even more often. If the warehouse is full, and one more pallet means a second building, then the next pallet costs much more than 6%. <b>The cost of space comes in steps.</b> An average rate hides this. Ask: "What happens with the next pallet?" It is the same question as with the next box at the stall in T5.</p>
<div data-ask="9"></div>` },
  { id: 'rate', lens: 'math', title: 'How long until the profit is gone?', html: R`
<p>The rate also answers a question that every shop should ask about every product: how long may it lie here? A lamp costs ${COST} and sells for ${FULL}, so the profit is ${FULL - COST}. Each month in the warehouse costs $\frac{${COST * .25}}{12} = ${plain(HM, 2)}$ of it. The profit is therefore gone after</p>
$$\frac{${FULL - COST}}{${plain(HM, 2)}} = ${plain((FULL - COST) / HM, 1)} \text{ months}$$
<p>the profit is eaten up. In general, with the margin $m$ as a share of the cost and the yearly rate $i$, the time is $\frac{m}{i}$ years. A margin of 12.5% and a rate of 25% give half a year.</p>
<p>Now connect it with S2. A product with $t$ turns a year lies $1/t$ years on average. So the holding cost of one piece is $\frac{i\,c}{t}$, and it stays below the profit as long as $t > \frac{i}{m}$. A supermarket with a margin of 3% and a rate of 25% needs more than 8.3 turns, only to pay for its stock. A jeweler with a margin of 100% can wait for four years. So "good turns" do not exist without the margin. If you compare the turns of a supermarket and a jeweler, you compare two different businesses.</p>
<p>There is a trap in the word "average", as so often. Your fresh lamps are sold in a week. The ones at the back are three years old, and each of them has lost money for a long time already. The average time may be fine, and it describes neither the first nor the last lamp. That is why a report about stock should show its <b>age</b>, and not only its amount.</p>
<div data-ask="10"></div>` },
  { id: 'toolittle', lens: 'sc', title: 'And what does an empty shelf cost?', html: R`
<p>We have found many reasons to keep less. Holding stock is one side of the scale. If you only see this side, the best stock is zero, and every head of finance would agree. On the other side lies the cost of having too little, and it is even harder to see, because an empty shelf sends no invoice either. There is the profit of the lost sale, if the customer goes away (S2). There is the fast truck or the plane, if you must deliver anyway. There is the production line that waits for one part. And there is the customer who does not come back. In S3 you read how different customers react to an empty shelf.</p>
<p>A third cost works in its own way, the cost of <b>ordering</b>: the time of the buyer, the fixed part of the transport, the check at the dock. It is paid per order, not per piece. So it works against small lots, and it is the reason why there is a cycle stock at all.</p>
<p>Every rule in the next lessons is a balance of these three: <b>holding, ordering, missing</b>. S5 balances holding and ordering. S7 and S8 balance holding and missing. So when you meet a new formula, do not begin with the letters. Ask which two costs it holds against each other. If you know which two costs a question is about, you know which formula you need.</p>
<div data-ask="11"></div>
<div data-run="1"></div>` },
  { id: 'drill3', lens: 'math', title: 'Practice: the cost of keeping', html: R`<div data-drills="8-12"></div>` },
  /* ================= Part 4 ================= */
  { id: 'pareto', lens: 'data', title: 'A few products make most of the money', html: R`
<p>You know now what to calculate for one product. A real company has thousands, and you have one working day. Where should you look first? Take the 500 real products of the online shop from S3. {{ret}} Multiply the pieces of 48 weeks by the usual price, sort from the largest to the smallest, and add up. Before you use the figure, guess how many products make 80% of the value.</p>
<div data-fig="pareto"></div>
${NA} products, ${pc(NA / 500)} of the list, make 80% of the value. The next ${NB} make 15%. The last ${NC}, almost half of the list, make only 5%. This is the [[ABC analysis::Sort products by a measure of importance, usually value per year, and divide them into A (few, most of the value), B and C (many, little value)]]. You have seen this curve before. In T3 a few flights caused most of the late minutes, and in S3 a few customers brought most of the profit. The shape is found in so many places that it has a name, the [[Pareto principle::A small part of the causes makes a large part of the effect. Often said as 80/20, but the numbers are different in every case]].
<p>"80/20" is a slogan. Here it is ${pc(CUM[99])} from 20%, so always calculate your own numbers. The borders of 80% and 95% are only a habit, too. Look at the curve again: nothing special happens at 80%, and the last A product and the first B product are almost the same. So never write a rule in which everything changes at this border.</p>
<div data-ask="12"></div>
<div data-run="2"></div>` },
  { id: 'trap', lens: 'sc', title: 'Two traps', html: R`
<p>The analysis is easy, so almost everybody does it, and two mistakes are almost as common. The first one is in the <b>measure</b>. If you sort by pieces and not by value, you get another list: of the first 100 products by value, only ${both} are also among the first 100 by pieces. Which list is right depends on the question. For the money in stock, take the value. For the work in the warehouse, take the number of order lines (S19), and for the space, take cubic meters. So "the" ABC of a company does not exist.</p>
<p>The second mistake is in the <b>conclusion</b>, and it is more expensive. Many companies continue like this: "A products are important, so they get 99% service. C products get 90%." It sounds logical, and it stands in many textbooks. Think of a truck factory. A truck engine is an A product. A rubber ring for 200 dong is a C product. If the ring is missing, the truck cannot leave the factory, exactly as if the engine were missing. And to keep a thousand rings costs almost nothing. The class says how much money a product moves. It does not say how much it hurts when it is missing.</p>
<p>Teunter, Babai and Syntetos tested the usual way with three large real data sets. One service level per class, with classes by value or by volume, was far from the cheapest solution. {{tbs}} So what is a better measure? You can find it yourself, with one idea that you know from T5.</p>
<div data-ask="13"></div>` },
  { id: 'onemore', lens: 'math', title: 'One more piece of safety', html: R`
<p>In T5 you asked for the stall: is one more box worth it? Ask the same for the safety stock. You order $Q$ pieces each time, $D$ are sold per year, so there are $D/Q$ deliveries a year. Just before each delivery, the shelf is at its lowest. Let $p$ be the chance that the last piece is needed in such a moment.</p>
<p>What does one more piece cost, and what does it bring? It <b>costs</b> $h$ per year, because it lies there all the time. It <b>helps</b> in $p \cdot \frac{D}{Q}$ deliveries per year, and each time it saves the cost $b$ of a missing piece. Add pieces as long as they help more than they cost. The chance $p$ becomes smaller with each piece, so there is a point where you must stop. There, both are equal:</p>
$$p \cdot \frac{D}{Q} \cdot b = h \qquad\Rightarrow\qquad p = \frac{h\,Q}{b\,D}$$
<p>This is the chance of a stock-out that you should <b>accept</b> at each delivery. The word "accept" is important. The best plan is not a plan without empty shelves. It is a plan in which the last piece costs as much as it brings. Now put the engine and the ring in:</p>
${tab(['', 'D per year', 'Q', 'h', 'b', 'Accepted chance', 'Service'], [['Engine (A)', '12,000', '1,000', '10', '20', pc(need(10, 1000, 20, 12000), 1), pc(1 - need(10, 1000, 20, 12000), 1)], ['Rubber ring (C)', '300', '100', '1', '15', pc(need(1, 100, 15, 300), 1), pc(1 - need(1, 100, 15, 300), 1)]])}
<p>The C product deserves the better service. It costs little to keep, and it hurts when it is missing. So the right measure to sort by is $\frac{b\,D}{h\,Q}$: high means high service. This is the measure that Teunter and colleagues propose. {{tbs}} You have derived in four lines what the class rule gets wrong. The value of a product stands in $h$, <b>below</b> the line. If everything else is equal, a more expensive product should get a lower service, and not a higher one.</p>
<p>Know the limits before you use it. The formula needs $b$, and nobody knows $b$ exactly. It is enough to say "about ten times $h$" or "about a hundred times", because even such a rough guess is better than a class that ignores the question. And it assumes that a missing piece costs $b$ once, no matter how long the customer waits.</p>
<div data-ask="14"></div>
<div data-run="3"></div>` },
  { id: 'matrix', lens: 'sc', title: 'A map with two directions', html: R`
<p>A formula with four numbers for thousands of products is not always possible. In daily work, a small table is often better. It should keep the lesson of the last section: the money alone is not enough. So take two questions that need different actions. How much money is it? And how hard is it to replace?</p>
${tab(['', 'Easy to replace', 'Hard to replace'], [['<b>Much money</b>', 'Order often, in small lots. Watch it every day', 'Your most dangerous products. Look for a second supplier, share the forecast'], ['<b>Little money</b>', 'Two boxes on the shelf: when one is empty, order one. Spend no time', 'Keep plenty. It costs little, and it saves the plant']])}
<p>The field at the bottom right is the rubber ring. In a list sorted by value, you would find it on the last page.</p>
<p>With the map from S3 (smooth or lumpy demand), you can add a third question: how easy is it to forecast? But stop there. With three classes in three directions you have 27 boxes, and nobody remembers 27 rules. You know the test from S3. <b>Make a new class only if you do something different with it.</b> And calculate the classes again, two to four times a year. In the shop, the Christmas products are A in autumn and dead in spring.</p>
<div data-ask="15"></div>
<div data-essay="1"></div>` },
  { id: 'drill4', lens: 'math', title: 'Practice: classes and service', html: R`<div data-drills="12-16"></div>` },
  /* ================= Part 5 ================= */
  { id: 'records', lens: 'data', title: 'How often is the computer wrong?', html: R`
<p>Everything so far started with a number, ${fmt(HAVE)} lamps, and every rule in this course starts with "look at the stock". But nobody really looks at the shelf. Everybody looks at the screen. How good is the number on it? Guess the share of records that are exactly right in a well-known chain of shops.</p>
<p>DeHoratius and Raman compared almost 370,000 records with the real count, in 37 shops of one chain. <b>65% of the records were wrong.</b> {{dhr}} Kang and Gershwin report about another company: only 51% of the records were exactly right. Even if you allow a mistake of 5 pieces, one in four was wrong. {{kag}}</p>
<p>These were not bad companies. The record is changed by every delivery, every sale and every movement, thousands of times a day, and each time something small can go wrong:</p>
<ul><li>The supplier sends 98 pieces, the paper says 100, and nobody counts.</li>
<li>The cashier scans one yogurt three times, but the customer has three different kinds. One record is now too low, two are too high.</li>
<li>A box is broken and thrown away, without a note.</li>
<li>A box stands on the wrong shelf. It is there, but nobody finds it. For the customer this is the same as empty.</li>
<li>Something is stolen.</li></ul>
<p>Some of these mistakes go up and some go down. In T5 you learned that independent errors partly cancel, so you may hope that the sum is harmless. But two of them, theft and damage, go only in one direction: <b>the record is higher than the shelf</b>. Errors that all point in the same direction do not cancel. They add up, day after day. And this is also the dangerous direction. Now you will see why.</p>
<div data-ask="16"></div>` },
  { id: 'leaky', lens: 'tech', title: 'One percent', html: R`
<p>A shelf sells 10 pieces a day. The computer orders 50 new ones when the record falls to 41, and they come after 3 days. In these 3 days about 30 pieces are sold, so 11 pieces are left for safety. Without losses this is almost perfect, and only ${pc(L0.miss, 1)} of the demand is missed.</p>
<p>Now one piece in a hundred disappears without a note. That is one piece in ten days. How much of the demand will be missed, about 1% more? Let it run for a year, and compare the two lines at the beginning and at the end.</p>
<div data-fig="leak"></div>
<p>The thin line is what the computer believes. The thick one is what is on the shelf. The gap between them grows slowly, day by day. For three months nobody notices, because the safety stock covers it. Then the shelf is empty more and more often, just before each delivery. The computer sees nothing. In its world there are always 11 pieces left.</p>
<p>In this small model, a loss of 1% costs ${pc(L1.miss)} of the sales, and 2% costs ${pc(L2.miss)}. Kang and Gershwin found an even stronger effect with somewhat different rules: 17% of the demand lost with a stock loss of 1%. {{kag}} So the lost sales are many times larger than the stolen goods. The thief does not cause the damage with what he takes. He causes it with what he does to the number, because all decisions after him are made with a wrong number.</p>
<div data-ask="17"></div>
<div data-run="4"></div>` },
  { id: 'frozen', lens: 'math', title: 'The frozen shelf', html: R`
<p>Can we calculate how long it goes well? There are two dates. Let $\ell$ be the pieces that disappear per day, $S$ the safety stock and $R$ the order point. The gap after $t$ days is $\ell\,t$. On the first date <b>the safety is gone</b>. The gap is as large as the safety stock, and the shelf is empty before every normal delivery:</p>
$$t_1 = \frac{S}{\ell} = \frac{11}{0.1} = 110 \text{ days}$$
<p>This is the end of the three quiet months in the figure. The second date is worse. Imagine that the gap becomes larger than $R$. The shelf is empty, but the computer believes that more than $R$ pieces are there, so it does not order. And because nothing is on the shelf, nothing is sold, so the record never falls. <b>The computer will never order again.</b> The shelf is frozen.</p>
$$t_2 = \frac{R}{\ell} = \frac{41}{0.1} = 410 \text{ days}$$
<p>With a loss of 2%, it takes only 205 days. Set this in the figure and look at the second half of the year: the record stands still, the shelf is empty. In a real shop, such products can stay like this for months. No report shows an error. The product only looks as if nobody wants it. And then somebody deletes it from the list, because "it does not sell". You have now met the empty shelf that hides demand for the third time, after T3 and S3. Here it does not only hide the demand. It ends it.</p>
<p>The model lets the thefts stop when the shelf is empty, so the true dates are a little later. But the direction is certain.</p>
<div data-ask="18"></div>` },
  { id: 'repair', lens: 'sc', title: 'Four ways out', html: R`
<p>What can you do about it? Look at the mechanism, and four ways offer themselves. They attack different points of it, and they are not equally good.</p>
<p>You can <b>count and correct</b>. With one count every 90 days, the loss of sales in our model falls from ${pc(L1.miss)} to ${pc(L1c.miss, 1)}, because the gap is set back to zero before it has eaten the safety. This is why the 110 days from the last section are useful: they tell you how often to count. Part 6 is about this.</p>
<p>You can <b>use the silence</b>. If a product normally sells 10 a day, and for three days nothing, the shelf is probably empty. With T4 you can say how probable. For fast products this is an excellent alarm, and it costs nothing. For a product that sells once a month, silence says nothing.</p>
<p>You can <b>expect the loss</b>. If you know that 1% disappears, let the computer subtract 0.1 pieces a day. This is honest and cheap, but you must know the loss well, because a wrong estimate does harm in both directions.</p>
<p>And you can keep <b>more safety stock</b>. This is the most popular answer, and it is the worst. Put a larger $S$ into the first formula, and you see that it only moves the date. The gap keeps growing behind it.</p>
<p>The best way is not among the four: find out <b>where</b> the pieces go. A count only shows that something is wrong. If the same product is short in every count, the problem is in a process, and somebody can repair it.</p>
<div data-ask="19"></div>
<div data-essay="2"></div>` },
  { id: 'drill5', lens: 'math', title: 'Practice: gaps and dates', html: R`<div data-drills="16-20"></div>` },
  /* ================= Part 6 ================= */
  { id: 'once', lens: 'sc', title: 'Once a year is too late', html: R`
<p>So counting is necessary. Many companies close the warehouse for two days at the end of the year and count everything. The accountants need it. Is it also enough for the daily work? Compare it with the dates of Part 5. The safety was gone after 110 days, and the next count comes after 365. When a mistake is found, nobody remembers what happened in March. Tired people who never count otherwise make new mistakes. And for two days nothing is delivered.</p>
<p>The other way is [[cycle counting::Count a few products every day, important ones more often, so that every product has its turn. The warehouse never closes]]: a few places every day, all year. The same people do it, they become good at it, and a mistake is found while the trace is still warm. This last point changes the purpose of the work. A yearly count corrects numbers. A daily count can find out why the numbers were wrong. <b>The aim is to find the cause.</b></p>
<div data-ask="20"></div>` },
  { id: 'plan', lens: 'math', title: 'A plan that fits into the day', html: R`
<p>How often should each product be counted, and is there enough time for it? The classes of Part 4 give an answer. Here is an example for the 500 products:</p>
${tab(['Class', 'Products', 'Counts per year', 'Counts in total'], [['A', NA, 12, fmt(NA * 12)], ['B', NB, 4, fmt(NB * 4)], ['C', NC, 1, fmt(NC)], ['', 500, '', `<b>${fmt(NA * 12 + NB * 4 + NC)}</b>`]])}
<p>With 250 working days, this is $${NA * 12 + NB * 4 + NC}/250 = ${plain((NA * 12 + NB * 4 + NC) / 250, 1)}$ counts a day. If one count takes 6 minutes, you need about an hour a day. Compare it with 500 products once a year: $500 \times 6$ minutes are 50 hours in one go. The new plan costs more hours in total, about five times as many, and somebody will point this out. The answer is in Part 5. The hours must be compared with the lost sales and not with the old hours.</p>
<p>The class is a rough guide. Good systems also use their knowledge of the moment, and count when it is cheap or when something is strange:</p>
<ul><li>When the shelf should be almost empty. To count 3 pieces takes ten seconds, and to count 300 takes ten minutes. Just before a delivery is the best moment.</li><li>When the record is below zero. This is proof of a mistake.</li><li>When a picker finds nothing, although the record says 12.</li><li>When a fast product is silent.</li></ul>
<p>The first of these tricks is worth thinking about. It makes a count sixty times cheaper, and it does nothing except choose the right day.</p>
<div data-ask="21"></div>` },
  { id: 'accuracy', lens: 'data', title: 'Are we getting better?', html: R`
<p>You count every day, and you want to know whether it helps. For this you need one number for the quality of the records. The usual one is the [[inventory record accuracy::The share of counted places where the record is right, within a tolerance that was fixed before]]: right records divided by counted records. But when is a record "right"? For screws, 998 in place of 1,000 is fine, and for engines it is not. So each class gets a tolerance, for example 0% for A, 1% for B and 3% for C. The tolerance is fixed <b>before</b> the count, for the reason that you know from D4.</p>
<p>There is a wrong way that many reports use. Add up all differences: +50 here, −50 there, together 0. "Our stock is 100% right." The money may be right, and still two customers do not get their goods. Look at four places:</p>
${tab(['Place', 'Record', 'Counted', 'Difference', 'Right (±1%)?'], [['1', '200', '200', '0', 'yes'], ['2', '120', '150', '+30', 'no'], ['3', '80', '50', '−30', 'no'], ['4', '1,000', '993', '−7', 'yes']])}
<p>The sum of the differences is −7 of 1,400, which looks like 99.5%. The accuracy is 2 of 4, 50%. Both numbers come from the same table. The first one is what an accountant needs, and the second one is what a customer feels. <b>For planning, count wrong places, not the sum of the differences.</b> In T3 you removed the sign from a deviation for the same reason: plus and minus must not cancel out if each of them does harm.</p>
<div data-ask="22"></div>` },
  { id: 'sample', lens: 'math', title: 'How many must you count to know it?', html: R`
<p>A last question about counting saves a lot of work. You want to know the accuracy of 8,000 places. Fortunately you do not have to count all of them. You count $n$ places, chosen at random, and take the share that is right. How sure is this share?</p>
<p>In D4 you derived the answer. A share is an average of indicators, so its standard deviation is $\sqrt{p(1-p)/n}$. With $p = 0.9$ this gives:</p>
${tab(['Counted places', 'Standard deviation of the share', 'Usual range (±2)'], [50, 200, 800].map(n => [n, pc(Math.sqrt(.09 / n), 1), `${pc(.9 - 2 * Math.sqrt(.09 / n))} to ${pc(Math.min(1, .9 + 2 * Math.sqrt(.09 / n)))}`]))}
<p>Four times as many counts make the range half as wide, which is the square root again. And as in T4, the size of the warehouse does not appear in the formula. So 200 random places tell you as much about 8,000 places as about 80,000. It is the spoon of soup from T4, which is enough for a small pot and for a large one.</p>
<p>And as in T4, "chosen at random" is the hard part. If the workers choose the places that are easy to reach, you measure the easy places. So let the computer choose. T10 will say more about such ranges.</p>
<div data-ask="23"></div>` },
  { id: 'drill6', lens: 'math', title: 'Practice: counting plans', html: R`<div data-drills="20-23"></div>` },
  /* ================= Part 7 ================= */
  { id: 'three', lens: 'sc', title: 'The same lamps, three profits', html: R`
<p>The number of lamps is now reliable. But the head of finance does not see lamps, he sees money. How much are they worth? It sounds like a simple multiplication, and it is not, because prices rise. The company buys 100 lamps for 400 each, then 100 for 440, then 100 for 500. It sells ${SOLD} lamps for ${PRICE}, and all lamps look the same. What did the sold lamps cost? You can answer in three ways.</p>
<div class="scroll"><table class="terms"><tbody>
<tr><td>FIFO, first in, first out</td><td>The oldest lamps are sold first. What is left are the new, expensive ones</td></tr>
<tr><td>Weighted average</td><td>All lamps are mixed. Each one costs the average</td></tr>
<tr><td>LIFO, last in, first out</td><td>The newest lamps are sold first, in the books. What is left has old prices</td></tr></tbody></table></div>
<p>In the figure, switch between the three. Watch which squares are sold and what happens to the profit and to the cash.</p>
<div data-fig="value"></div>
${tab(['', 'Cost of the sold lamps', 'Value of the 120 that are left', 'Profit'], [['FIFO', 'fifo'], ['Average', 'avg'], ['LIFO', 'lifo']].map(([n, m]) => [n, fmt(cogs(m)), fmt(SPENT - cogs(m)), `<b>${fmt(SOLD * PRICE - cogs(m))}</b>`]))}
<p>The same lamps, the same customers, and three profits. Is one of them a lie? In each line, cost of the sold ones plus value of the rest is ${fmt(SPENT)}, the money that was spent. The methods only draw the border in another place. <b>The cash is the same in all three:</b> ${fmt(SOLD * PRICE)} came in, ${fmt(SPENT)} went out. So a profit is not a thing that you can find in the world, like a lamp. It is the result of a rule, and you must know the rule to read it.</p>
<p>The international rules (IAS 2) allow FIFO and the average for goods that can be exchanged, and not LIFO. {{ias}} In the United States LIFO is allowed. So when you compare the turns of two companies, as in S2, look at the notes first.</p>
<div data-ask="24"></div>
<div data-run="5"></div>` },
  { id: 'lower', lens: 'sc', title: 'When the stock is worth less than you paid', html: R`
<p>The value in the books can also be too high, and this has a strange effect on people. The new model comes out. The 120 old lamps can now be sold for only 410, and it costs 30 per lamp to sell them. By IAS 2, stock stands in the books at the <b>lower</b> of two values: what it cost, or what it will bring. {{ias}} The second one is the [[net realizable value::The expected selling price minus the costs that are still needed to finish and to sell the goods]]: $410 - 30 = 380$.</p>
<p>With the average method, a lamp stands in the books at $${SPENT}/300 = ${plain(SPENT / 300, 1)}$. This is more than 380. So the value must go down by $${plain(SPENT / 300, 1)} - 380 = ${plain(SPENT / 300 - 380, 1)}$ per lamp, together ${fmt((SPENT / 300 - 380) * 120)}. This loss appears <b>now</b>, in this quarter, not when the lamps are sold.</p>
<p>Now put yourself into the chair of the manager who knows that 4,800 lamps are old. If he says so, his profit falls today. If he is silent, they stay in the books at the full price, and he pays every month for storage. So people keep dead stock, because the truth is expensive. This answers a part of the question from Part 1, how the old lamps got there. In S1 you met such a trap: the measure rewards the wrong action. A good company separates the question "who made the mistake?" from the question "what do we do now?".</p>
<p>For the second question, what you once paid does not matter any more. The money is gone, whatever you do. This is a [[sunk cost::Money that is already spent and does not come back, whatever you decide now. It must not influence the decision]]. Most people understand this at once and find it very hard to follow. "We cannot sell it for less than we paid" is one of the most expensive sentences in a warehouse.</p>
<div data-ask="25"></div>` },
  { id: 'clear', lens: 'math', title: 'How many should you sell today?', html: R`
<p>So what do we do now? A model still sells 100 lamps a month for ${FULL}, but you have 4,800 of them, enough for 48 months. A dealer would take any number today, for ${CLEAR} each. How many do you give him?</p>
<p>If you give him all of them, you lose the good price for the lamps that would be sold next month. If you give him none, the last lamp waits for four years. Both answers treat the 4,800 lamps as one thing, and this was the mistake of the letter. So ask lamp by lamp. A lamp that would be sold after $t$ months brings</p>
$$${FULL} - ${plain(HM, 2)}\,t$$
<p>because each month of waiting costs ${plain(HM, 2)}. The dealer pays ${CLEAR} today. So waiting is better as long as</p>
$$${FULL} - ${plain(HM, 2)}\,t > ${CLEAR} \qquad\Rightarrow\qquad t < \frac{${FULL} - ${CLEAR}}{${plain(HM, 2)}} = ${plain(KEEPM, 1)} \text{ months}$$
<p>In the figure, the falling line is the value of waiting, and the dashed one is the dealer. Everything left of the crossing you keep. Change the price of the dealer, and then let the normal price fall a little each month.</p>
<div data-fig="clear"></div>
<div class="key"><p>So keep what you will sell within ${plain(KEEPM, 0)} months, about ${fmt(Math.floor(KEEPM) * 100)} lamps, and sell the rest, about ${fmt(4800 - Math.floor(KEEPM) * 100)}, today. In general: $t = \dfrac{\text{normal price} - \text{clearance price}}{\text{holding cost per month}}$.</p></div>
<p>Look at what is <b>not</b> in the formula: the ${COST} that you once paid. It is sunk.</p>
<p>The second slider shows where to be careful. The formula believes that the lamp can still be sold for ${FULL} in two years. For fashion and electronics the price falls, so you should sell more today. If it falls by 5 a month, put $${plain(HM, 2)} + 5$ in the place of ${plain(HM, 2)}. Another danger is not in the figure. The dealer may sell your lamps in your own market. Then your normal price falls too.</p>
<div data-ask="26"></div>` },
  { id: 'answer', lens: 'sc', title: 'The answer to the head of finance', html: R`
<p>Back to the letter: "Cut the stock by 30%." At the beginning you could only have said that it is a bad idea. Now you can offer something better, and every part of the lesson gives you one piece of it:</p>
<ol><li>The stock, divided into its reasons.</li><li>The part without a reason, and what to do with it.</li><li>For the rest: which decision would move it, what this saves, and what it costs.</li><li>How the excess was made, and which rule prevents it. For example: before a new model is ordered, plan the end of the old one.</li><li>A number that you will report every month: not only the amount, but also the age.</li></ol>
<p>Two sentences should be in your answer. "The good products do not have to be touched." This takes away the fear of the sales department. And: "This is a one-time effect. The stock stays low only if we change these decisions." This takes away the illusion of the finance department. The two sides of the scale from Part 3 usually sit in two different offices. A person who can calculate both is useful for the company.</p>
<div data-essay="3"></div>` },
  { id: 'drill7', lens: 'math', title: 'Practice: values and clearance', html: R`<div data-drills="23-27"></div>` }],
  mine: [[R`Explain it`, R`Explain to a friend who owns a small shop why "half of everything costs too much, so I order half as much of everything" is a bad plan. Use the word "reason" and one example from her shelves.`], [R`Use it`, R`Look at something that you keep a stock of at home (rice, medicine, printer paper, clothes). Divide it into the reasons of Part 1. How much is left without a reason, and which decision brought it there?`], [R`Doubt it`, R`The lesson says that a wrong record does more harm than the theft itself. In which kind of shop or product would this not be true? What would you have to know to decide it?`]],
  asks: [
    { q: 'All buyers order 30% less of everything for three months. Which products are empty first?', opts: [['The best sellers', 'Their stock lasts for days or weeks. The dead products do not move, so less buying changes nothing there.'], ['The old models', 'Nobody buys them, and nobody orders them. They stay.'], ['All at the same time', 'Only if all products sold at the same speed.']] },
    { q: 'A toy maker builds up stock from June to October for Christmas. In September, orders are uncertain, so it adds another 5% on top. What are the two kinds?', opts: [['Anticipation stock and safety stock', 'The first one is for something that you know, the second one for something that you do not know.'], ['Cycle stock and pipeline stock', 'There is no lot here, and nothing is on the way.'], ['Hedge stock and excess stock', 'Nobody bets on a price, and there is a good reason for both parts.']] },
    { q: 'The ship is replaced by a train that needs 18 selling days in place of 40. How many lamps are then on the way, on average?', num: DAY_ * 18, tol: 1, hint: 'Little\'s law: rate times time.', why: `$${DAY_} \\times 18 = ${DAY_ * 18}$. That is ${fmt(PIPE - DAY_ * 18)} fewer than today.` },
    { q: 'A company moves its stock to the supplier: the goods stay in the same building, but the supplier owns them until they are used. What changed in the chain?', opts: [['The owner, but not the number of boxes', 'It can still be useful: the supplier now sees the real use and can plan better.'], ['The chain needs less stock', 'No reason for a box has disappeared yet.'], ['The boxes cost nothing now', 'Somebody pays for the capital, and in the end it is part of the price.']] },
    { q: 'A product is ordered in lots of 900 and sells 10 a day. What is its average cycle stock?', num: 450, tol: .5, hint: 'The speed does not matter.', why: '$900/2 = 450$. A lot lasts 90 days.' },
    { q: 'A lot of 40 bread rolls arrives every morning. The shop is open for 4 hours and sells 10 in each of them. It counts the stock at the end of each hour. What is the average of these four counts?', num: 15, tol: .05, hint: '30, 20, 10, 0', why: '$(30 + 20 + 10 + 0)/4 = 15 = \\frac{40}{2} - \\frac{10}{2}$. Counted before each hour it would be 25.' },
    { q: 'You order when 260 pieces are left. In the lead time, 200 are sold on average. The lot is 500. What is the average stock?', num: 310, tol: .5, hint: 'First the safety stock: $260 - 200$.', why: '$60 + 250 = 310$.' },
    { q: 'A machine makes 200 pieces a day, customers take 150 a day. The lot is 1,000. What is the highest stock?', num: 250, tol: .5, hint: '$Q(1 - d/p)$', why: '$1{,}000 \\times (1 - 0.75) = 250$. The machine runs for 5 days, and each day 50 pieces are left over.' },
    { q: 'A product costs 80 euros and is sold for 120. The holding rate is 20% a year. What does it cost to keep one piece for half a year? In euros.', num: 8, tol: .01, hint: 'Use the cost, not the price.', why: '$80 \\times 0.20 \\times 0.5 = 8$.' },
    { q: 'You want to save space in a rented warehouse. The contract runs for 3 more years and cannot be changed. Which reason for less stock is still good?', opts: [['The money in the goods comes back, and fewer goods become old', 'These two parts change at once.'], ['We save rent', 'Not for three years, unless somebody else can use the space.'], ['We save the wages of the warehouse', 'Only if people really get other work.']] },
    { q: 'A product has a margin of 10% of its cost. The holding rate is 30% a year. After how many months is the profit gone?', num: 4, tol: .01, hint: '$m/i$ years', why: '$0.10/0.30 = 1/3$ of a year, 4 months. So it must turn at least 3 times a year.' },
    { q: 'You must decide how many pieces to order at once. Which two costs work against each other?', opts: [['Holding and ordering', 'A large lot saves orders and costs stock. This is S5.'], ['Holding and missing', 'This is the question of the safety stock.'], ['Ordering and the price of the goods', 'The price is the same for every lot, as long as there is no discount.']] },
    { q: 'In a company, 5% of the products make 80% of the value. A consultant says: "This is wrong. Pareto says 20%." What do you answer?', opts: [['The 20% is an example, not a law. We use our own curve', 'Pareto describes a shape: few causes, much effect. The numbers differ.'], ['He is right. We must change the classes until it fits', 'You never change data to fit a slogan.'], ['Then the ABC analysis cannot be used', 'It works even better here: only a few products need your attention.']] },
    { q: 'A hospital has a medicine that costs 2 dollars and is used 5 times a year. Without it, a patient may die. Which service level?', opts: [['The highest one, although it is a C product by value', 'It costs almost nothing to keep, and the damage without it is enormous.'], ['The lowest one, because its value per year is 10 dollars', 'This is trap 2. The value says nothing about the damage.'], ['The average of all medicines', 'One level for all ignores both the cost and the damage.']] },
    { q: 'A product sells 2,000 a year in lots of 200. One piece costs 3 a year to keep. A missing piece costs 60. Which chance of a stock-out per delivery should you accept? In percent, one decimal.', num: .5, tol: .01, hint: '$\\frac{h\\,Q}{b\\,D}$', why: '$\\frac{3 \\cdot 200}{60 \\cdot 2{,}000} = 0.5\\%$. So the service per delivery is 99.5%.' },
    { q: 'Your team wants to add a fourth class, D. When is this a good idea?', opts: [['If you will treat D products in another way than C products', 'For example: D is not kept in stock at all, only ordered for a customer.'], ['If the curve looks nicer with four parts', 'A class without its own rule is only a letter.'], ['Always. More classes are more exact', 'More classes also mean more rules that nobody follows.']] },
    { q: 'Which mistake makes the record <b>higher</b> than the shelf?', opts: [['A broken box is thrown away, and nobody writes it down', 'The piece is gone, the record still counts it.'], ['A customer brings a product back, and nobody writes it down', 'Then the shelf has one more than the record.'], ['The supplier sends 102, and the paper says 100', 'Then the shelf has two more.']] },
    { q: 'A shop loses 0.5% of its goods to theft. The manager says: "This is a small problem, it is part of the price." What is missing in his thinking?', opts: [['The sales that are lost because the computer orders too late', 'The stolen piece is a small loss. The empty shelf behind a wrong record is a large one.'], ['The price of the cameras', 'This belongs to the solution, not to the size of the problem.'], ['Nothing. 0.5% is 0.5%', 'The gap grows every day until somebody counts.']] },
    { q: 'A product sells 40 a day, and 0.2 pieces a day disappear. The order point is 130, of which 30 are safety stock. After how many days is the safety used up?', num: 150, tol: .5, hint: '$S/\\ell$', why: '$30/0.2 = 150$ days. If the records are corrected at least every five months, the worst does not happen.' },
    { q: 'For which product is the alarm "no sale for a week" useful?', opts: [['One that normally sells 5 a day', 'A week without a sale is almost impossible, so something is wrong.'], ['One that normally sells one piece a month', 'A week without a sale is normal here.'], ['Both in the same way', 'What silence means depends on the normal noise.']] },
    { q: 'What is the most important result of a cycle count?', opts: [['The reason for the difference', 'If the reason stays, the difference comes back.'], ['The corrected number', 'Useful, but only until the next mistake.'], ['The list of people who made mistakes', 'Then people will hide mistakes, and the records become worse.']] },
    { q: '60 A products are counted once a month, 200 B products four times a year, 740 C products once a year. There are 250 working days. How many counts a day? One decimal.', num: (720 + 800 + 740) / 250, tol: .06, hint: '$60 \\cdot 12 + 200 \\cdot 4 + 740$', why: `$2{,}260/250 = ${plain(2260 / 250, 1)}$.` },
    { q: 'You count 5 places. Records: 100, 40, 300, 10, 50. Counted: 100, 42, 298, 10, 50. The tolerance is 1%. What is the accuracy, in percent?', num: 80, tol: .1, hint: 'Check each place alone: 42 against 40 is 5%.', why: 'Place 2 is wrong (5% off). Place 3 is right (0.7%). So 4 of 5 are right. The sum of the differences is 0 and shows nothing.' },
    { q: 'You counted 100 random places, and 80% were right. You want the usual range to be half as wide. How many places do you need?', num: 400, tol: .5, hint: 'The standard deviation falls with the square root of $n$.', why: 'Half the width needs $2^2 = 4$ times as many.' },
    { q: 'Prices fall all year. Which method shows the higher profit?', opts: [['LIFO', 'The newest, cheapest goods are counted as sold. The cost is low, so the profit is high. With rising prices it is the other way round.'], ['FIFO', 'The old, expensive goods are counted as sold. The profit is low.'], ['Both the same', 'Only if the prices do not change.']] },
    { q: 'You paid 400 for a lamp. A new one like it now costs 250. A customer offers 300. All other offers are lower. What do you do?', opts: [['Sell it', 'The 400 is gone in any case. 300 is more than you will get later, and more than a new one costs.'], ['Keep it until the price is 400 again', 'You pay every month for a hope.'], ['Sell it only if the accountants agree to a loss', 'The loss is already there. The sale only shows it.']] },
    { q: 'The normal price is 90, a dealer pays 60. Holding costs 2 a month, and the price falls by 1 a month. For how many months of sales do you keep stock?', num: 10, tol: .05, hint: 'Each month of waiting costs $2 + 1$.', why: '$(90 - 60)/3 = 10$ months. Sell everything beyond that today.' }],
  essays: [
    { q: 'Write to the head of finance about his letter "30% less stock, everywhere". 90 to 150 words. You have the numbers of Part 1.', min: 55, answer: R`<p>I understand that the stock is too high, and I think that we can reach your goal. But please let us not cut everywhere in the same way.</p><p>I have divided the 14,100 lamps. About 4,800 are at sea, because the ship needs 40 days. About 3,000 are there because we order 6,000 at a time, and 1,500 are for safety. All of these work for us every day. But 4,800 lamps are old models that nobody asks for any more. This alone is 34%.</p><p>If all buyers order less, the old lamps stay, and our best products run out before the end of the quarter. So I propose that we sell the old models now, and leave the others as they are.</p><p>I also want to find out why we still had so many when the new model came. If we do not change this, we will write the same letter again in two years.</p>`, points: ['The goal is taken seriously', 'The four parts with numbers', 'What would happen with an equal cut', 'A proposal that reaches the 30%', 'The cause'] },
    { q: 'Your company gives 99% service to A products, 95% to B and 90% to C. A mechanic complains again that a cheap seal is missing. Explain in 80 to 130 words to the head of logistics what is wrong with the rule, and propose something simple.', min: 50, answer: R`<p>Our classes show how much money a product moves in a year. They do not show how much it hurts when the product is missing. The seal costs less than a dollar, so it is a C product. But without it, a repair for 2,000 dollars has to wait.</p><p>To keep one more seal costs us a few cents a year. To keep one more engine costs hundreds of dollars. So we should be generous with cheap parts and careful with expensive ones. Our rule does the opposite.</p><p>I do not want to calculate a level for each of our 6,000 products. Let us start small: the mechanics give us a list of parts that stop a job. All cheap parts on this list get 99%. I estimate that this costs less than one engine. After three months we count the waiting jobs again.</p>`, points: ['Value is not the same as damage', 'The cost of one more piece, cheap against expensive', 'A simple rule, not a formula for everything', 'How the success is measured'] },
    { q: 'A shop manager says: "The system shows 35 pieces, so there is no problem. Customers simply do not want this shampoo any more." It sold 8 a day until last week. Answer in 60 to 120 words.', min: 40, answer: R`<p>Please go to the shelf and look, before we take the shampoo off the list. It sold 8 pieces a day for months, and now nothing for seven days. Such a sudden stop is very unusual. I think the shelf is empty and the system does not know it.</p><p>This can happen when pieces are stolen or broken and nobody writes it down. The system still counts them. It believes that 35 are there, so it does not order. And without goods nothing is sold, so the number never changes. It would stay like this forever.</p><p>If I am right, correct the number to zero today, and the order will start by itself. Then let us look for other products that suddenly stopped selling. There are probably more of them.</p>`, points: ['First look at the shelf', 'Why the silence is suspicious', 'How a frozen record works', 'What to do now, and for other products'] },
    { q: 'Write the final proposal: "How we reduce the stock of lamps and keep it low." 120 to 180 words, with the five points of the last section.', min: 75, answer: R`<p>We have 14,100 lamps in the books, worth 5.6 billion VND. 9,300 of them have a reason: 4,800 are at sea, 3,000 come from the size of our orders, and 1,500 protect us against bad weeks. The other 4,800 are old models.</p><p>I propose to sell about 2,600 of the old lamps now to a dealer, for 260 each. The other 2,200 we can still sell ourselves within 22 months at the normal price, and this brings more. We should not think about the 400 that we once paid. This money is gone.</p><p>So the stock falls by 18% at once and by 34% within two years. The good products are not touched. If we want more, we can order 3,000 lamps at a time. This saves 1,500 lamps, but doubles the number of orders. I will calculate whether it pays off.</p><p>So that it does not happen again, no new model is ordered before there is a plan for the last 2,000 pieces of the old one. Every month I will report the stock and its age.</p>`, points: ['The stock in its parts', 'How many are sold now, how many are kept, and why', 'The good products stay', 'One more lever with its price', 'A rule against the cause, and a regular report with age'] }],
  runs: [
    { task: 'A shelf with random demand. Order <code>Q</code> when the stock and the open order together fall to <code>R</code>. Set <code>formula</code> to the average stock by the formula, and compare it with the simulation.', start: R`import numpy as np

rng = np.random.default_rng(3)
Q, R, lead = 200, 75, 5
mu, sigma = 10, 4                      # demand per day

stock, coming, seen = 150, [], []
for day in range(20_000):
    stock += sum(q for t, q in coming if t == day)
    coming = [(t, q) for t, q in coming if t > day]
    demand = max(0, round(rng.normal(mu, sigma)))
    before = stock
    stock = max(0, stock - demand)
    seen.append((before + stock) / 2)              # between morning and evening
    if stock + sum(q for t, q in coming) <= R:
        coming.append((day + lead + 1, Q))

safety = 
formula = 
print("safety stock:", safety)
print("formula:", formula, " simulated:", round(np.mean(seen), 1))`, check: R`
assert safety == 25, "Safety stock: the order point minus the average demand in the lead time, R - lead * mu."
assert formula == 125, "Safety stock plus half of the lot."`, hint: '<code>safety = R - lead * mu</code> and <code>formula = safety + Q / 2</code>', answer: R`import numpy as np

rng = np.random.default_rng(3)
Q, R, lead = 200, 75, 5
mu, sigma = 10, 4                      # demand per day

stock, coming, seen = 150, [], []
for day in range(20_000):
    stock += sum(q for t, q in coming if t == day)
    coming = [(t, q) for t, q in coming if t > day]
    demand = max(0, round(rng.normal(mu, sigma)))
    before = stock
    stock = max(0, stock - demand)
    seen.append((before + stock) / 2)              # between morning and evening
    if stock + sum(q for t, q in coming) <= R:
        coming.append((day + lead + 1, Q))

safety = R - lead * mu
formula = safety + Q / 2
print("safety stock:", safety)
print("formula:", formula, " simulated:", round(np.mean(seen), 1))`, done: 'The simulation is a few pieces lower, because the program looks only once a day: when it orders, the stock is already a little below R. Set R to 45. The formula then says 95, but the shelf is often empty, and the simulation is higher than it.' },
    { task: 'Write <code>saving(pieces, cost, rates, fixed)</code>: the yearly saving if this many pieces leave the stock. <code>rates</code> is a dictionary. The parts whose names are in <code>fixed</code> do not change and must not count.', start: R`rates = {"capital": 0.12, "storage": 0.06, "risk": 0.06, "insurance": 0.01}

def saving(pieces, cost, rates, fixed=()):
    rate = 
    return pieces * cost * rate

print("on paper     ", round(saving(5000, 400, rates)))
print("for two years", round(saving(5000, 400, rates, fixed=["storage"])))

for r in [0.15, 0.25, 0.35]:
    print(f"rate {r:.0%}: one lamp costs {400 * r / 12:.2f} thousand VND a month")`, check: R`
assert abs(saving(5000, 400, rates) - 500000) < 1, "Without fixed parts, all four rates count: 0.25."
assert abs(saving(5000, 400, rates, fixed=["storage"]) - 380000) < 1, "Add only the rates whose name is not in fixed."
assert abs(saving(10, 100, rates, fixed=["storage", "risk"]) - 130) < 1e-6`, hint: '<code>sum(r for name, r in rates.items() if name not in fixed)</code>', answer: R`rates = {"capital": 0.12, "storage": 0.06, "risk": 0.06, "insurance": 0.01}

def saving(pieces, cost, rates, fixed=()):
    rate = sum(r for name, r in rates.items() if name not in fixed)
    return pieces * cost * rate

print("on paper     ", round(saving(5000, 400, rates)))
print("for two years", round(saving(5000, 400, rates, fixed=["storage"])))

for r in [0.15, 0.25, 0.35]:
    print(f"rate {r:.0%}: one lamp costs {400 * r / 12:.2f} thousand VND a month")`, done: 'The same function answers another question: what if we must rent a second building? Then storage is not fixed, but much higher than 6% for the next pallets.' },
    { files: 1, task: 'ABC analysis of the 500 real products. The table <code>t</code> has the value of each product, sorted. Add the column <code>share</code> (running share of the total), then the class.', start: R`import numpy as np
import pandas as pd

weekly = pd.read_csv("weekly.csv")
price = pd.read_csv("prices.csv").set_index("code")
t = weekly.groupby("code")["units"].sum().to_frame("units").join(price)
t["value"] = t["units"] * t["price"]
t = t.sort_values("value", ascending=False)

t["share"] = 
t["class"] = np.where(t["share"] < 0.80, "A", np.where(t["share"] < 0.95, "B", "C"))

print(t.head(5))
summary = t.groupby("class")["value"].agg(["size", "sum"])
summary["percent"] = (summary["sum"] / t["value"].sum() * 100).round(1)
print(summary)`, check: R`
assert abs(t["share"].iloc[-1] - 1) < 1e-9, "The last value of the running share must be 1. Use cumsum() and divide by the total."
assert t["share"].is_monotonic_increasing
assert abs((t["class"] == "A").sum() - ${NA}) <= 1`, hint: '<code>t["value"].cumsum() / t["value"].sum()</code>', answer: R`import numpy as np
import pandas as pd

weekly = pd.read_csv("weekly.csv")
price = pd.read_csv("prices.csv").set_index("code")
t = weekly.groupby("code")["units"].sum().to_frame("units").join(price)
t["value"] = t["units"] * t["price"]
t = t.sort_values("value", ascending=False)

t["share"] = t["value"].cumsum() / t["value"].sum()
t["class"] = np.where(t["share"] < 0.80, "A", np.where(t["share"] < 0.95, "B", "C"))

print(t.head(5))
summary = t.groupby("class")["value"].agg(["size", "sum"])
summary["percent"] = (summary["sum"] / t["value"].sum() * 100).round(1)
print(summary)`, done: 'Sort by <code>units</code> in place of <code>value</code>, and count how many products change their class. More than a third of the first hundred do.' },
    { task: 'Two ways to give service levels to six products. The old rule uses the class. Complete <code>accept</code>, the chance of a stock-out that you should accept, and compare the two columns.', start: R`import pandas as pd

t = pd.DataFrame({
    "name":  ["engine", "gearbox", "pump", "belt", "seal", "bolt"],
    "D":     [12000, 9000, 4000, 2500, 300, 40000],     # pieces per year
    "Q":     [1000, 1500, 500, 500, 100, 20000],        # lot
    "cost":  [900, 700, 120, 15, 0.8, 0.05],
    "b":     [600, 600, 300, 300, 250, 100],            # cost of one missing piece
}).set_index("name")
t["h"] = 0.25 * t["cost"]                               # holding cost per piece and year
t["value"] = t["D"] * t["cost"]

t["accept"] = 
t["service"] = (1 - t["accept"]).round(4)
t = t.sort_values("value", ascending=False)
t["old rule"] = [0.99, 0.99, 0.95, 0.95, 0.90, 0.90]
print(t[["value", "h", "b", "old rule", "service"]])`, check: R`
assert abs(t.loc["engine", "accept"] - 225 * 1000 / (600 * 12000)) < 1e-9, "accept = h * Q / (b * D)"
assert t.loc["seal", "service"] > t.loc["engine", "service"]`, hint: '<code>t["h"] * t["Q"] / (t["b"] * t["D"])</code>', answer: R`import pandas as pd

t = pd.DataFrame({
    "name":  ["engine", "gearbox", "pump", "belt", "seal", "bolt"],
    "D":     [12000, 9000, 4000, 2500, 300, 40000],     # pieces per year
    "Q":     [1000, 1500, 500, 500, 100, 20000],        # lot
    "cost":  [900, 700, 120, 15, 0.8, 0.05],
    "b":     [600, 600, 300, 300, 250, 100],            # cost of one missing piece
}).set_index("name")
t["h"] = 0.25 * t["cost"]                               # holding cost per piece and year
t["value"] = t["D"] * t["cost"]

t["accept"] = t["h"] * t["Q"] / (t["b"] * t["D"])
t["service"] = (1 - t["accept"]).round(4)
t = t.sort_values("value", ascending=False)
t["old rule"] = [0.99, 0.99, 0.95, 0.95, 0.90, 0.90]
print(t[["value", "h", "b", "old rule", "service"]])`, done: 'The order is almost turned around. Double all values of <code>b</code>: the services change a little, but the ranking stays. So a rough estimate of b is good enough to sort.' },
    { task: 'The shelf that loses goods without a record. Complete the two lines: a stolen piece leaves the shelf, but not the record. Then see what a count every 90 days does.', start: R`import numpy as np

def year(loss, count_every=0, seed=1, days=365):
    rng = np.random.default_rng(seed)
    shelf = record = 60
    coming, missed, asked = [], 0, 0
    for day in range(days):
        if count_every and day and day % count_every == 0:
            record = shelf                         # count and correct
        if day in coming:
            shelf += 50
            record += 50
        demand = max(0, round(rng.normal(10, 2)))
        sold = min(shelf, demand)
        shelf -= sold
        record -= sold
        missed += demand - sold
        asked += demand
        stolen = min(shelf, rng.poisson(10 * loss))
        shelf = 
        open_orders = sum(d > day for d in coming)
        if record + 50 * open_orders <= 41:        # the computer looks only at the record
            coming.append(day + 3)
    return missed / asked

for loss in [0, 0.005, 0.01, 0.02]:
    without = np.mean([year(loss, seed=s) for s in range(50)])
    counted = np.mean([year(loss, 90, seed=s) for s in range(50)])
    print(f"loss {loss:.1%}: missed demand {without:.1%}, with a count every 90 days {counted:.1%}")`, check: R`
assert year(0) < 0.01, "Without theft, almost nothing should be missed."
assert year(0.02) > 0.2, "The stolen pieces must leave the shelf: shelf - stolen. The record stays as it is."
assert year(0.02, 30) < year(0.02)`, hint: '<code>shelf = shelf - stolen</code>. The record does not change, because nobody knows about it.', answer: R`import numpy as np

def year(loss, count_every=0, seed=1, days=365):
    rng = np.random.default_rng(seed)
    shelf = record = 60
    coming, missed, asked = [], 0, 0
    for day in range(days):
        if count_every and day and day % count_every == 0:
            record = shelf                         # count and correct
        if day in coming:
            shelf += 50
            record += 50
        demand = max(0, round(rng.normal(10, 2)))
        sold = min(shelf, demand)
        shelf -= sold
        record -= sold
        missed += demand - sold
        asked += demand
        stolen = min(shelf, rng.poisson(10 * loss))
        shelf = shelf - stolen
        open_orders = sum(d > day for d in coming)
        if record + 50 * open_orders <= 41:        # the computer looks only at the record
            coming.append(day + 3)
    return missed / asked

for loss in [0, 0.005, 0.01, 0.02]:
    without = np.mean([year(loss, seed=s) for s in range(50)])
    counted = np.mean([year(loss, 90, seed=s) for s in range(50)])
    print(f"loss {loss:.1%}: missed demand {without:.1%}, with a count every 90 days {counted:.1%}")`, done: 'Try to raise the order point from 41 to 60 in place of counting. It helps for a while, and then the gap is larger than the new safety too.' },
    { task: 'Write <code>fifo(purchases, sold)</code>: the cost of the sold pieces if the oldest ones go first. <code>purchases</code> is a list of (quantity, price).', start: R`def fifo(purchases, sold):
    cost = 0
    for quantity, price in purchases:          # the oldest first
        used = min(quantity, sold)
        cost += 
        sold -= 
    return cost

purchases = [(100, 400), (100, 440), (100, 500)]
spent = sum(q * p for q, p in purchases)
pieces = sum(q for q, p in purchases)

a = fifo(purchases, 180)
b = 180 * spent / pieces                       # weighted average
c = fifo(purchases[::-1], 180)                 # LIFO: the same function, the list turned around
for name, cost in [("FIFO", a), ("average", b), ("LIFO", c)]:
    print(f"{name:8s} sold {cost:9,.0f}   left {spent - cost:9,.0f}   profit {180 * 600 - cost:9,.0f}")`, check: R`
assert fifo([(100, 400), (100, 440), (100, 500)], 180) == 75200, "100 pieces at 400 and 80 pieces at 440."
assert fifo([(5, 10), (5, 20)], 3) == 30, "If fewer are sold than the first purchase has, only the first price counts."`, hint: '<code>cost += used * price</code> and <code>sold -= used</code>', answer: R`def fifo(purchases, sold):
    cost = 0
    for quantity, price in purchases:          # the oldest first
        used = min(quantity, sold)
        cost += used * price
        sold -= used
    return cost

purchases = [(100, 400), (100, 440), (100, 500)]
spent = sum(q * p for q, p in purchases)
pieces = sum(q for q, p in purchases)

a = fifo(purchases, 180)
b = 180 * spent / pieces                       # weighted average
c = fifo(purchases[::-1], 180)                 # LIFO: the same function, the list turned around
for name, cost in [("FIFO", a), ("average", b), ("LIFO", c)]:
    print(f"{name:8s} sold {cost:9,.0f}   left {spent - cost:9,.0f}   profit {180 * 600 - cost:9,.0f}")`, done: 'This is about the books. In the warehouse, food and medicine should leave in the order of their dates, whatever the accountants do. This physical rule has its own name: FEFO, first expired, first out.' }],
  drills: [
    { s: 'Goods on the way', make: r => { const d = r.int(2, 40) * 10, l = r.int(3, 50), k = r.int(1, Math.min(l - 1, 20)), t = r.int(0, 1); return { q: `A company sells ${d} pieces a day. The ship needs ${l} days. ${t ? `A faster way saves ${k} ${k > 1 ? 'days' : 'day'}. By how many pieces does the pipeline stock fall?` : 'How many pieces are on the way on average?'}`, num: t ? d * k : d * l, tol: .1, hint: 'Little\'s law: rate times time.', steps: [`$${d} \\times ${t ? k : l} = ${t ? d * k : d * l}$`] }; } },
    { s: 'What has no reason?', make: r => { const d = r.int(3, 30) * 10, l = r.int(5, 40), q = r.int(5, 60) * d, s = r.int(2, 20) * d, x = r.int(0, 25) * d * 2, t = d * l + q / 2 + s + x; return { q: `Stock in the books: ${fmt(t)}. Sales: ${d} a day. Goods are ${l} days on the way and belong to you. The lot is ${fmt(q)}, the safety stock ${fmt(s)}. How many pieces have no reason?`, num: x, tol: .1, hint: 'Pipeline, half of the lot, safety.', steps: [`Pipeline: $${d} \\times ${l} = ${d * l}$. Cycle: $${q}/2 = ${q / 2}$. Safety: ${s}`, `$${t} - ${d * l} - ${q / 2} - ${s} = ${x}$`] }; } },
    { s: 'Order more often', make: r => { const q = r.int(4, 60) * 100, k = r.pick([2, 3, 4, 5]), c = r.int(2, 40) * 5, i = r.pick([.1, .2, .25, .3]), v = (q / 2 - q / k / 2) * c * i; return { q: `The lot is ${fmt(q)} pieces. You divide it by ${k} and order ${k} times as often. A piece costs ${c}, the holding rate is ${pc(i)} a year. How much holding cost do you save per year?`, num: v, tol: Math.max(.6, v * .001), hint: 'Average cycle stock before and after.', steps: [`Before: ${q / 2}. After: $${q}/${k}/2 = ${plain(q / k / 2, 1)}$`, `$${plain(q / 2 - q / k / 2, 1)} \\times ${c} \\times ${i} = ${plain(v, 0)}$`] }; } },
    { s: 'Stock before the season', make: r => { const m = r.int(3, 6), c = r.int(5, 20) * 100, hi = c + r.int(1, 9) * 100, n = r.int(1, 3), lo = r.int(1, 4) * 100 + c - 500; return { q: `A factory makes at most ${fmt(c)} pieces a month. In the season of ${n} ${n > 1 ? 'months' : 'month'}, customers want ${fmt(hi)} a month. How many pieces must be in stock when the season begins?`, num: (hi - c) * n, tol: .1, hint: 'What is missing in each month of the season?', steps: [`Missing per month: $${hi} - ${c} = ${hi - c}$`, `$${hi - c} \\times ${n} = ${(hi - c) * n}$. This is anticipation stock.`] }; } },
    { s: 'Average stock with a floor', make: r => { const q = r.int(2, 60) * 20, s = r.int(0, 40) * 5; return { q: `The lot is ${fmt(q)}, the safety stock ${s}. What is the average stock?`, num: s + q / 2, tol: .1, hint: '$S + Q/2$', steps: [`$${s} + ${q}/2 = ${s + q / 2}$`] }; } },
    { s: 'Counted in the evening', make: r => { const n = r.int(2, 20), d = r.int(2, 30), k = r.int(0, 1), q = n * d, v = q / 2 + (k ? d : -d) / 2; return { q: `A lot of ${q} lasts ${n} days, with ${d} pieces sold each day. There is no safety stock. What is the average stock if you count every ${k ? 'morning before the sales' : 'evening after the sales'}?`, num: v, tol: .01, hint: k ? `${q}, ${q - d}, …, ${d}` : `${q - d}, …, ${d > 0 ? d + ', ' : ''}0`, steps: [`$\\frac{Q}{2} ${k ? '+' : '-'} \\frac{d}{2} = ${q / 2} ${k ? '+' : '-'} ${d / 2} = ${plain(v, 1)}$`] }; } },
    { s: 'From the order point to the average', make: r => { const m = r.int(5, 60), l = r.int(2, 15), s = r.int(1, 12) * 5, q = r.int(5, 40) * 20, k = r.int(0, 1); return { q: `You order when ${m * l + s} pieces are left. ${m} are sold per day, the lead time is ${l} days, the lot is ${q}. What is the ${k ? 'average stock' : 'safety stock'}?`, num: k ? s + q / 2 : s, tol: .1, hint: 'Safety stock: order point minus the average demand in the lead time.', steps: [`$${m * l + s} - ${m} \\times ${l} = ${s}$`].concat(k ? `$${s} + ${q}/2 = ${s + q / 2}$` : []) }; } },
    { s: 'A machine and its customers', make: r => { const p = r.int(4, 40) * 10, d = r.int(1, p / 10 - 1) * 10, q = r.int(2, 30) * p, k = r.int(0, 1), hi = q * (1 - d / p); return { q: `A machine makes ${p} pieces a day in lots of ${fmt(q)}. Customers take ${d} a day, also while the machine runs. What is the ${k ? 'average' : 'highest'} stock, without safety stock?`, num: k ? hi / 2 : hi, tol: .1, hint: 'While the machine runs, the stock grows by the difference.', steps: [`The machine runs for $${q}/${p} = ${q / p}$ days, and the stock grows by ${p - d} a day: $${q / p} \\times ${p - d} = ${plain(hi, 0)}$`].concat(k ? `Half of it: ${plain(hi / 2, 1)}` : []) }; } },
    { s: 'What does the stock cost?', make: r => { const n = r.int(2, 90) * 100, c = r.int(2, 60) * 5, i = r.pick([.15, .18, .2, .22, .25, .3]), k = r.int(1, 11); return { q: `${fmt(n)} pieces lie in the warehouse for ${k} ${k > 1 ? 'months' : 'month'}. One costs ${c}. The holding rate is ${pc(i)} a year. What does it cost? Round to whole numbers.`, num: n * c * i * k / 12, tol: Math.max(.6, n * c * i * k / 12 * .001), hint: 'Value times rate times part of the year.', steps: [`Value: $${n} \\times ${c} = ${n * c}$`, `$${n * c} \\times ${i} \\times ${k}/12 = ${plain(n * c * i * k / 12, 0)}$`] }; } },
    { s: 'Only what changes', make: r => { const a = r.int(6, 15), b = r.int(2, 9), c = r.int(1, 9), d = r.int(1, 2), n = r.int(2, 30) * 100, w = r.int(2, 50) * 10, k = r.int(0, 1), t = a + c + d + (k ? b : 0); return { q: `Yearly rates: capital ${a}%, storage ${b}%, risk ${c}%, insurance ${d}%. You remove ${fmt(n)} pieces that cost ${w} each. ${k ? 'You can give back the space at once.' : 'The warehouse is rented for three more years and stays.'} How much do you save next year?`, num: n * w * t / 100, tol: 1, hint: k ? 'All four parts change.' : 'The rent does not change.', steps: [`Rate: $${k ? `${a} + ${b} + ${c} + ${d}` : `${a} + ${c} + ${d}`} = ${t}\\%$`, `$${n} \\times ${w} \\times ${t / 100} = ${plain(n * w * t / 100, 0)}$`] }; } },
    { s: 'When is the profit gone?', make: r => { const c = r.int(4, 60) * 10, m = r.int(1, 20) * c / 20, i = r.pick([.12, .18, .24, .3, .36]), h = c * i / 12, v = m / h; return { q: `A product costs ${c} and brings a profit of ${plain(m, 1)}. The holding rate is ${pc(i)} a year. After how many months in stock is the profit gone? One decimal.`, num: v, tol: .06, hint: 'First the holding cost per month.', steps: [`$${c} \\times ${i}/12 = ${plain(h, 3)}$ a month`, `$${plain(m, 1)}/${plain(h, 3)} = ${plain(v, 1)}$ months`] }; } },
    { s: 'The turns that you need', make: r => { const m = r.int(2, 60), i = r.pick([15, 20, 25, 30, 35]), v = i / m; return { q: `The margin is ${m}% of the cost, the holding rate ${i}% a year. How many turns a year does the product need at least, so that the stock does not eat the whole margin? Two decimals.`, num: v, tol: .006, hint: 'One piece lies $1/t$ years.', steps: [`$i/t = m$, so $t = ${i}/${m} = ${plain(v, 2)}$`] }; } },
    { s: 'Which class?', make: r => { const a = [r.int(40, 60), r.int(18, 26), r.int(8, 12), r.int(4, 6), r.int(2, 3), 1].map(x => x * 10), t = sum(a), k = r.int(1, 5), c = sum(a.slice(0, k + 1)) / t * 100; return { q: `Six products, sorted by value per year: ${a.join(', ')}. What is the running share after product ${k + 1}? In percent, one decimal.`, num: c, tol: .06, hint: 'Add up from the top, then divide by the total.', steps: [`Total: ${t}. First ${k + 1}: ${sum(a.slice(0, k + 1))}`, `$${sum(a.slice(0, k + 1))}/${t} = ${plain(c, 1)}\\%$. ${c <= 80 ? 'Still in the first 80%: class A.' : c <= 95 ? 'Between 80% and 95%: class B.' : 'Above 95%: class C.'}`] }; } },
    { s: 'How much risk is right?', make: r => { const h = r.int(1, 20), Q = r.int(1, 20) * 50, b = r.int(2, 30) * 10, D = r.int(4, 40) * Q, v = need(h, Q, b, D) * 100, k = r.int(0, 1); return { q: `Holding costs ${h} per piece and year. The lot is ${fmt(Q)}, the demand ${fmt(D)} a year, and a missing piece costs ${b}. Which ${k ? 'service per delivery (no stock-out)' : 'chance of a stock-out per delivery'} is right? In percent, two decimals.`, num: k ? 100 - v : v, tol: .006, hint: '$\\frac{h\\,Q}{b\\,D}$ is the chance that you accept.', steps: [`$\\frac{${h} \\cdot ${Q}}{${b} \\cdot ${D}} = ${plain(v, 2)}\\%$`].concat(k ? `$100 - ${plain(v, 2)} = ${plain(100 - v, 2)}\\%$` : []) }; } },
    { s: 'Is one more piece worth it?', make: r => { const h = r.int(2, 40), n = r.int(4, 52), b = r.int(5, 60), p = r.int(1, 20), v = p / 100 * n * b - h; return { q: `One more piece of safety stock costs ${h} a year. There are ${n} deliveries a year. The piece would be needed before ${p}% of them, and each time it saves ${b}. What does it bring per year, after its cost? One decimal, negative if it loses.`, num: v, tol: .06, hint: 'How often is it needed in a year?', steps: [`Needed $${p / 100} \\times ${n} = ${plain(p / 100 * n, 2)}$ times, saves ${plain(p / 100 * n * b, 1)}`, `$${plain(p / 100 * n * b, 1)} - ${h} = ${plain(v, 1)}$. ${v > 0 ? 'Add it.' : 'Do not add it.'}`] }; } },
    { s: 'What a missing piece costs you', make: r => { const h = r.int(2, 40), Q = r.int(1, 10) * 50, D = r.int(4, 30) * Q, s = r.pick([90, 95, 97.5, 98, 99]), v = h * Q / ((1 - s / 100) * D); return { q: `A planner uses a service of ${s}% per delivery. Holding costs ${h} a year, the lot is ${Q}, the demand ${fmt(D)} a year. Which cost of a missing piece does he believe in, without saying it? One decimal.`, num: v, tol: .06, hint: 'Turn the formula around: $b = \\frac{h\\,Q}{p\\,D}$.', steps: [`Accepted chance: $p = ${plain(1 - s / 100, 3)}$`, `$\\frac{${h} \\cdot ${Q}}{${plain(1 - s / 100, 3)} \\cdot ${D}} = ${plain(v, 1)}$. Ask him if this is realistic.`] }; } },
    { s: 'When is the safety gone?', make: r => { const d = r.int(2, 40) * 5, p = r.pick([.2, .4, .5, 1, 2]), l = d * p / 100, s = r.int(1, 12) * 5, v = s / l; return { q: `A shelf sells ${d} pieces a day. ${p}% of this amount disappears without a record. The safety stock is ${s}. After how many days is the gap as large as the safety stock? One decimal.`, num: v, tol: .06, hint: 'How many pieces disappear per day?', steps: [`$${d} \\times ${p / 100} = ${plain(l, 3)}$ pieces a day`, `$${s}/${plain(l, 3)} = ${plain(v, 1)}$ days`] }; } },
    { s: 'When does it freeze?', make: r => { const d = r.int(2, 30) * 5, p = r.pick([.5, 1, 2, 3]), l = d * p / 100, L = r.int(2, 8), s = r.int(1, 10) * 5, R0 = d * L + s, v = R0 / l; return { q: `${d} pieces are sold per day, the lead time is ${L} days, the safety stock ${s}. ${p}% of the sales amount disappears without a record. After how many days, about, does the computer stop ordering forever? Round to whole days.`, num: v, tol: .6, hint: 'The gap must be as large as the order point.', steps: [`Order point: $${d} \\times ${L} + ${s} = ${R0}$. Loss: ${plain(l, 3)} a day`, `$${R0}/${plain(l, 3)} = ${plain(v, 0)}$ days`] }; } },
    { s: 'How suspicious is the silence?', make: r => { const p = r.pick([5, 10, 20, 30, 40, 50, 60, 80]), n = r.int(3, 14), v = (1 - p / 100) ** n * 100; return { q: `A product is sold on ${p}% of all days, independent of each other. For ${n} days there was no sale. How likely is this, if the shelf is full? In percent, two decimals.`, num: v, tol: .006, hint: 'T4: multiply the chances of a day without a sale.', steps: [`$(1 - ${p / 100})^{${n}} = ${plain(v, 2)}\\%$. ${v < 1 ? 'Go and look at the shelf.' : 'This can easily happen by chance.'}`] }; } },
    { s: 'How large is the gap now?', make: r => { const a = r.int(5, 60) * 10, i = r.int(3, 40) * 10, o = r.int(3, Math.max(4, Math.floor((a + i) / 10) - 4)) * 10, x = r.int(1, 9), c = a + i - o - x * r.pick([1, 1, 1, -1]); return { q: `The last count found ${a} pieces. Since then ${i} came in and ${o} went out, by the records. Today you count ${c}. What is the difference (counted minus record)?`, num: c - (a + i - o), tol: .01, hint: 'First the number that the record shows.', steps: [`Record: $${a} + ${i} - ${o} = ${a + i - o}$`, `$${c} - ${a + i - o} = ${plain(c - (a + i - o))}$`] }; } },
    { s: 'Counts per day', make: r => { const a = r.int(2, 20) * 10, b = r.int(5, 50) * 10, c = r.int(20, 200) * 10, d = r.pick([240, 250, 300]), fa = r.pick([6, 12, 24]), fb = r.pick([2, 4, 6]), v = (a * fa + b * fb + c) / d; return { q: `${a} A products are counted ${fa} times a year, ${b} B products ${fb} times, ${fmt(c)} C products once. There are ${d} working days. How many counts a day? One decimal.`, num: v, tol: .06, hint: 'First the counts of the whole year.', steps: [`$${a} \\cdot ${fa} + ${b} \\cdot ${fb} + ${c} = ${a * fa + b * fb + c}$`, `$${a * fa + b * fb + c}/${d} = ${plain(v, 1)}$`] }; } },
    { s: 'Accuracy with a tolerance', make: r => { const t = r.pick([1, 2, 5]), R_ = Array.from({ length: 5 }, () => r.int(2, 40) * 10), e = R_.map(x => r.pick([0, 0, Math.max(1, Math.floor(x * t / 100 * .9)), Math.ceil(x * t / 100 * 1.6) + 1]) * r.pick([1, -1])), C = R_.map((x, i) => x + e[i]), ok = R_.map((x, i) => Math.abs(e[i]) / x * 100 <= t + 1e-9), n = ok.filter(Boolean).length; return { q: `Records: ${R_.join(', ')}. Counted: ${C.join(', ')}. The tolerance is ${t}% of the record. What is the accuracy of the records? In percent.`, num: n * 20, tol: .1, hint: 'Check each place alone.', steps: [R_.map((x, i) => `${x}: ${plain(Math.abs(e[i]) / x * 100, 1)}% ${ok[i] ? 'right' : 'wrong'}`).join(', '), `${n} of 5 are right: ${n * 20}%`] }; } },
    { s: 'How exact is the sample?', make: r => { const p = r.pick([50, 60, 70, 80, 90, 95]), n = r.pick([50, 100, 200, 300, 400, 500, 900]), v = 2 * Math.sqrt(p * (100 - p) / n), k = r.int(0, 1); return { q: `You counted ${n} random places, and ${p}% of the records were right. What is the ${k ? 'lower end' : 'upper end'} of the usual range (two standard deviations)? In percent, one decimal.`, num: p + (k ? -v : v), tol: .06, hint: '$2\\sqrt{p(1-p)/n}$', steps: [`$2\\sqrt{${p / 100} \\cdot ${plain(1 - p / 100, 2)}/${n}} = ${plain(v, 2)}$ points`, `$${p} ${k ? '-' : '+'} ${plain(v, 2)} = ${plain(p + (k ? -v : v), 1)}\\%$`] }; } },
    { s: 'FIFO, average, LIFO', make: r => { const q = [r.int(2, 9) * 10, r.int(2, 9) * 10, r.int(2, 9) * 10], p0 = r.int(4, 30), p = [p0, p0 + r.int(1, 5), p0 + r.int(6, 12)], n = sum(q), s = r.int(q[0] / 10 + 1, n / 10 - 1) * 10, m = r.int(0, 2), all = sum(q.map((x, i) => x * p[i])), take = o => { let left = s, c = 0; const t = []; for (const i of o) { const u = Math.min(left, q[i]); if (u) t.push(`${u} \\cdot ${p[i]}`); c += u * p[i]; left -= u; } return [c, t]; }, [c, t] = m === 1 ? [s * all / n, []] : take(m ? [2, 1, 0] : [0, 1, 2]); return { q: `Purchases, in this order: ${q.map((x, i) => `${x} pieces at ${p[i]}`).join(', ')}. ${s} pieces are sold. What is the cost of the sold pieces with ${['FIFO', 'the weighted average', 'LIFO'][m]}? One decimal.`, num: c, tol: .06, hint: ['The oldest ones first.', 'Total cost divided by total pieces.', 'The newest ones first.'][m], steps: m === 1 ? [`Average: $${all}/${n} = ${plain(all / n, 3)}$`, `$${s} \\times ${all}/${n} = ${plain(c, 1)}$`] : [`$${t.join(' + ')} = ${plain(c, 1)}$`] }; } },
    { s: 'The lower of two values', make: r => { const c = r.int(10, 90), p = c + r.int(-9, 12), k = r.int(1, 8), n = r.int(2, 40) * 10, v = Math.max(0, c - (p - k)) * n; return { q: `${n} pieces stand in the books at ${c} each. They can be sold for ${p}, and selling costs ${k} per piece. By how much must the value of the stock go down?`, num: v, tol: .1, hint: 'Price minus selling cost, compared with the book value.', steps: [`Net value: $${p} - ${k} = ${p - k}$`, v ? `$(${c} - ${p - k}) \\times ${n} = ${v}$` : `This is not below ${c}, so nothing changes: 0`] }; } },
    { s: 'How long is waiting better?', make: r => { const h = r.int(1, 9), f = r.int(0, 6), t = r.int(3, 30), c = r.int(20, 200), n = c + (h + f) * t, k = r.int(0, 1), d = r.int(1, 20) * 10, S_ = d * t + r.int(1, 30) * d; return { q: `The normal price is ${n}, a dealer pays ${c} at once. Keeping a piece costs ${h} a month${f ? `, and the price falls by ${f} a month` : ''}. ${k ? `${d} pieces a month are sold, and you have ${fmt(S_)}. How many do you give to the dealer?` : 'For how many months of sales do you keep stock?'}`, num: k ? S_ - d * t : t, tol: .1, hint: 'What does one month of waiting cost?', steps: [`$(${n} - ${c})/${f ? `(${h} + ${f})` : h} = ${t}$ months`].concat(k ? `Keep $${t} \\times ${d} = ${t * d}$, sell $${S_} - ${t * d} = ${S_ - t * d}$` : []) }; } },
    { s: 'Age of the stock', make: r => { const a = r.int(1, 9) * 100, b = r.int(1, 9) * 100, c = r.int(1, 9) * 100, d = r.int(1, 6) * 100, t = a + b + c + d, k = r.int(0, 1); return { q: `Stock by age: ${a} pieces are up to 3 months old, ${b} are 3 to 6 months, ${c} are 6 to 12 months, ${d} are older. Which share is older than ${k ? '6 months' : '3 months'}? In percent, one decimal.`, num: (k ? c + d : b + c + d) / t * 100, tol: .06, hint: 'Add the older groups.', steps: [`$${k ? c + d : b + c + d}/${t} = ${plain((k ? c + d : b + c + d) / t * 100, 1)}\\%$`] }; } }],
  quiz: [
    { q: 'Which stock becomes smaller if you use a plane and not a ship, with the same lots and the same reliability?', opts: [['The pipeline stock', 'Rate times time: less time on the way, fewer goods on the way.'], ['The cycle stock', 'It depends only on the lot.'], ['The anticipation stock', 'It is there because of the season.']] },
    { q: 'A company orders 2,400 pieces at a time and keeps 300 for safety. What is its average stock?', num: 1500, tol: .5, hint: '$S + Q/2$', why: '$300 + 1{,}200 = 1{,}500$.' },
    { q: 'Two products have the same lot of 500. One sells 50 a day, the other one 5. Whose average cycle stock is larger?', opts: [['Both are the same', 'Half of the lot: 250. The slow one keeps it for ten times as long.'], ['The one that sells 5 a day', 'It stays longer, but the average height of the saw is the same.'], ['The one that sells 50 a day', 'It needs ten times as many lots, not a larger stock.']] },
    { q: 'A machine makes 300 a day, customers take 240 a day. The lot is 1,500. What is the average stock?', num: 150, tol: .5, hint: '$\\frac{Q}{2}(1 - \\frac{d}{p})$', why: '$750 \\times 0.2 = 150$.' },
    { q: 'The holding rate contains the cost of capital. The company has no loan at all. Is the cost zero?', opts: [['No. The money could earn something in another place', 'The cost is the best thing that you cannot do because the money lies on the shelf.'], ['Yes. Without a loan there is no interest', 'Nobody sends a bill, but the money is missing for other plans.'], ['Only if the stock is sold with a loss', 'The capital cost has nothing to do with the selling price.']] },
    { q: 'A piece costs 60 and lies in stock for 4 months. The rate is 25% a year. What does it cost?', num: 5, tol: .01, hint: '4 months are a third of a year.', why: '$60 \\times 0.25 / 3 = 5$.' },
    { q: 'Which product should have the highest service?', opts: [['The one with the largest $\\frac{b\\,D}{h\\,Q}$', 'High damage, low holding cost. This can be a very cheap product.'], ['The one with the largest value per year', 'It ties up much money and may be easy to replace.'], ['The one with the largest demand in pieces', 'The number of pieces says nothing about the damage.']] },
    { q: 'Holding costs 4 a year, the lot is 100, the demand 1,000 a year, a missing piece costs 20. Which chance of a stock-out per delivery is right? In percent.', num: 2, tol: .01, hint: '$\\frac{h\\,Q}{b\\,D}$', why: '$\\frac{400}{20{,}000} = 2\\%$.' },
    { q: 'The record says 20, the shelf is empty, the order point is 15. What will happen?', opts: [['Nothing. The computer waits for sales that cannot happen', 'This is the frozen shelf. Only a count, or the silence, can end it.'], ['The computer orders tomorrow', 'It orders only when the record falls to 15. Without goods, nothing is sold.'], ['The record falls by itself', 'It changes only when something is scanned.']] },
    { q: 'Differences of five counted places: +40, −38, 0, 0, −2. What do you report?', opts: [['Two or three of five places are wrong, depending on the tolerance', 'Each wrong place can disappoint a customer.'], ['The stock is right, because the sum is 0', 'Plus and minus cancel out, but the customers of place 2 get nothing.'], ['The stock is wrong by 80 pieces', 'The absolute sum says something about the size, but not how many places are wrong.']] },
    { q: 'Prices rise. Which method gives the higher value of the stock that is left?', opts: [['FIFO', 'What is left are the newest, most expensive goods.'], ['LIFO', 'What is left has old, low prices.'], ['The average', 'It lies between the two.']] },
    { q: 'You paid 90 for a piece. You can sell it for 70 today or for 72 in one year. Keeping it costs 10. What do you do?', opts: [['Sell today', '70 is more than $72 - 10 = 62$. The 90 does not matter any more.'], ['Keep it, because 72 is more than 70', 'You forgot the cost of keeping it.'], ['Keep it until somebody pays 90', 'The 90 is a sunk cost.']] },
    { q: 'Normal price 200, dealer 140, holding cost 5 a month. You sell 30 a month and have 600. How many do you sell to the dealer today?', num: 240, tol: .5, hint: 'Keep $(200 - 140)/5$ months of sales.', why: '12 months, so $12 \\times 30 = 360$ stay. $600 - 360 = 240$ go.' }],
  handoff: ['t6', 'You can now say why each box is there and what it costs. In the reasons you met uncertainty again and again: how many are sold in a week, how long the truck needs, how many places are wrong. The next lesson, T6, gives you four shapes that describe most of these numbers, so that you can calculate them and do not have to guess.'],
  figs: {
    year(b) { figure(b, 'A year in the warehouse', 'Switch the reasons on and off, and watch the stock.'); const on = { cyc: true, saf: true, sea: false, ex: false }, N = { cyc: ['Orders in lots', 'teal'], saf: ['Safety', 'navy'], sea: ['Before the season', 'foam'], ex: ['Old models', 'hot'] }, say = el('<p class="say" role="status"></p>'), at = t => ({ ex: on.ex ? 220 : 0, saf: on.saf ? 120 : 0, sea: on.sea ? (t < 60 ? 0 : t < 180 ? (t - 60) / 120 * 420 : t < 230 ? 420 * (1 - (t - 180) / 50) : 0) : 0, cyc: on.cyc ? 400 * (1 - (t % 40) / 40) : 8 }), draw = plot(b, 260, w => { const X = t => 44 + t / 300 * (w - 58), Y = v => 226 - v / 1200 * 210, T = Array.from({ length: 301 }, (_, i) => i); let base = T.map(() => 0); return [0, 400, 800, 1200].map(v => `<path d="M44 ${Y(v)}H${w - 12}" stroke="var(--line)"/><text x="38" y="${Y(v) + 5}" text-anchor="end">${fmt(v)}</text>`).join('') + ['ex', 'saf', 'sea', 'cyc'].map(k => { const up = T.map((t, i) => base[i] + at(t)[k]), d = line(T.map((t, i) => [X(t), Y(up[i])])) + 'L' + T.map((t, i) => `${X(300 - i).toFixed(1)} ${Y(base[300 - i]).toFixed(1)}`).join('L') + 'Z'; base = up; return `<path d="${d}" fill="var(--${k === 'sea' ? 'teal' : N[k][1]})" opacity="${k === 'sea' ? .4 : .85}"/>`; }).join('') + `<text x="44" y="250">Day 1</text><text x="${w - 12}" y="250" text-anchor="end">Day 300</text>`; }, 'Stock over a year by reason', true), ctl = el('<div class="ctl"></div>'), go = () => { draw(); const a = k => mean(Array.from({ length: 300 }, (_, t) => at(t)[k])), t = sum(Object.keys(on).map(a)); say.innerHTML = `Average stock: <b>${fmt(t)}</b>. ${Object.keys(on).filter(k => on[k]).map(k => `${N[k][0]} ${fmt(a(k))}`).join(', ')}.`; }; for (const k in on) { const x = el(`<button type="button" class="tog" aria-pressed="${on[k]}">${N[k][0]}</button>`); x.onclick = () => { on[k] = !on[k]; x.setAttribute('aria-pressed', on[k]); go(); }; ctl.append(x); } b.append(ctl, say); go(); },
    saw(b) { figure(b, 'The saw', 'The dashed line is the average.'); let Q = 600, d = 30, S = 0; const say = el('<p class="say"></p>'), draw = plot(b, 240, w => { const X = t => 48 + t / 120 * (w - 62), Y = v => 206 - v / 1400 * 192, T = Q / d, pts = []; for (let t = 0; t < 120; t += T) { pts.push([t, S + Q]); const e = Math.min(120, t + T); pts.push([e, S + Q - (e - t) * d]); } return [0, 400, 800, 1200].map(v => `<path d="M48 ${Y(v)}H${w - 12}" stroke="var(--line)"/><text x="42" y="${Y(v) + 5}" text-anchor="end">${fmt(v)}</text>`).join('') + `<path d="${line(pts.map(([t, v]) => [X(t), Y(v)]))}L${X(120)} ${Y(0)}L${X(0)} ${Y(0)}Z" fill="var(--teal)" opacity=".2"/><path d="${line(pts.map(([t, v]) => [X(t), Y(v)]))}" fill="none" stroke="var(--teal)" stroke-width="3" stroke-linejoin="round"/><path data-k="m" d="M48 ${Y(S + Q / 2)}H${w - 12}" stroke="var(--hot)" stroke-width="2.5" stroke-dasharray="7 5"/><text x="48" y="230">Day 0</text><text x="${w - 12}" y="230" text-anchor="end">Day 120</text>`; }, 'Stock over time', true), go = () => { draw(); say.innerHTML = `A lot lasts ${fmt(Q / d, 1)} days, ${fmt(300 * d / Q, 1)} orders a year. Average stock: <b>${fmt(S + Q / 2)}</b>, that is ${fmt((S + Q / 2) / d, 1)} days of sales.`; }; controls(b, range('Lot', { min: 100, max: 1000, step: 50, value: Q }, v => { Q = v; go(); }), range('Sales per day', { min: 10, max: 100, step: 5, value: d }, v => { d = v; go(); }), range('Safety stock', { min: 0, max: 400, step: 25, value: S }, v => { S = v; go(); })); b.append(say); go(); },
    pareto(b) { figure(b, '500 real products', 'Sorted by value. The curve adds them up.'); let n = NA, k = 'v'; const say = el('<p class="say"></p>'), run = key => { const a = [...P].sort((x, y) => y[key] - x[key]), t = sum(P.map(p => p[key])); let c = 0; return a.map(p => (c += p[key]) / t); }, C = { v: run('v'), units: run('units') }, draw = plot(b, 270, w => { const X = i => 46 + i / 500 * (w - 60), Y = v => 226 - v * 208, c = C[k]; return [0, .25, .5, .8, .95].map(v => `<path d="M46 ${Y(v)}H${w - 12}" stroke="var(--line)"/><text x="40" y="${Y(v) + 5}" text-anchor="end">${fmt(v * 100)}%</text>`).join('') + `<path d="${line([[X(0), Y(0)], ...c.slice(0, n).map((v, i) => [X(i + 1), Y(v)])])}L${X(n)} ${Y(0)}Z" fill="var(--teal)" opacity=".25"/><path d="${line([[X(0), Y(0)], ...c.map((v, i) => [X(i + 1), Y(v)])])}" fill="none" stroke="var(--teal)" stroke-width="3.5"/><path data-k="n" d="M${X(n)} ${Y(c[n - 1])}V${Y(0)}" stroke="var(--hot)" stroke-width="2.5"/><circle data-k="c" cx="${X(n)}" cy="${Y(c[n - 1])}" r="7" fill="var(--hot)"/>${[0, 100, 200, 300, 400, 500].map(v => `<text x="${X(v)}" y="252" text-anchor="${v === 500 ? 'end' : 'middle'}">${v}</text>`).join('')}`; }, 'Running share against number of products', true), go = () => { draw(); say.innerHTML = `The first ${n} products (${pc(n / 500)}) make <b>${pc(C[k][n - 1], 1)}</b> of the ${k === 'v' ? 'value' : 'pieces'}.`; }; controls(b, range('Products', { min: 1, max: 500, value: n }, v => { n = v; go(); }), seg('Sorted by', [['v', 'Value'], ['units', 'Pieces']], k, v => { k = v; go(); })); b.append(say); go(); },
    leak(b) { figure(b, 'The shelf and the screen', 'One year. Order point 41, lot 50, three days of lead time.'); let l = 10, c = 0; const say = el('<p class="say"></p>'), draw = plot(b, 260, w => { const X = t => 44 + t / 364 * (w - 58), Y = v => 222 - v / 100 * 208, o = leak({ loss: l / 1000, count: c, seed: 3 }), low = x => w > 560 ? x.map((v, t) => [t, v]) : Array.from({ length: 52 }, (_, i) => [i * 7 + 3, Math.min(...x.slice(i * 7, i * 7 + 7))]); return [0, 25, 50, 75, 100].map(v => `<path d="M44 ${Y(v)}H${w - 12}" stroke="var(--line)"/><text x="38" y="${Y(v) + 5}" text-anchor="end">${v}</text>`).join('') + `<path d="${line(low(o.real).map(([t, v]) => [X(t), Y(v)]))}" fill="none" stroke="var(--hot)" stroke-width="2.2"/><path d="${line(low(o.book).map(([t, v]) => [X(t), Y(v)]))}" fill="none" stroke="var(--navy)" stroke-width="1.4"/><text x="44" y="246">January</text><text x="${w - 12}" y="246" text-anchor="end">December</text>`; }, 'Real stock and recorded stock', true), go = () => { draw(); const a = leaks({ loss: l / 1000, count: c }); say.innerHTML = `Average of 40 such years: ${fmt(a.gone)} pieces disappear, and <b>${pc(a.miss, 1)}</b> of the demand is missed. That is about ${fmt(a.miss * 3650)} pieces.${draw.host.clientWidth > 560 ? '' : ' The lines show the lowest stock of each week.'}`; }; b.append(legend([['On the shelf', 'var(--hot)'], ['On the screen', 'var(--navy)']])); controls(b, range('Disappears without a record', { min: 0, max: 30, value: l, show: v => fmt(v / 10, 1) + '%' }, v => { l = v; go(); }), seg('Count', [[0, 'Never'], [180, 'Twice a year'], [90, 'Every 90 days'], [30, 'Every 30 days']], c, v => { c = +v; go(); })); b.append(say); go(); },
    value(b) { figure(b, 'Which lamps were sold?', '300 lamps bought at three prices, 180 sold. Each square is ten lamps.'); let k = 'fifo'; const o = el('<div class="scroll"><div class="lamps"></div></div>'), say = el('<p class="say"></p>'), g = $('.lamps', o), go = () => { const sold = k === 'fifo' ? i => i < 18 : k === 'lifo' ? i => i >= 12 : () => null; g.innerHTML = [0, 1, 2].map(j => `<div><b>${BUY[j][1]}</b>${Array.from({ length: 10 }, (_, i) => { const s = sold(j * 10 + i); return `<i class="${s === null ? 'mix' : s ? 'sold' : ''}"></i>`; }).join('')}</div>`).join(''); const c = cogs(k); say.innerHTML = `Cost of the sold lamps ${fmt(c)}, value of the rest ${fmt(SPENT - c)}. Profit: <b>${fmt(SOLD * PRICE - c)}</b>. Cash: ${fmt(SOLD * PRICE - SPENT)} in every case.`; }; b.append(o, legend([['Sold', 'var(--hot)'], ['Still there', 'var(--teal)']])); controls(b, seg('Method', [['fifo', 'FIFO'], ['avg', 'Average'], ['lifo', 'LIFO']], k, v => { k = v; go(); })); b.append(say); go(); },
    clear(b) { figure(b, 'Keep or clear?', 'What a lamp brings if it is sold after some months, against the price of the dealer.'); const m = { c: CLEAR, f: 0 }, say = el('<p class="say"></p>'), at = t => FULL - (HM + m.f) * t, cut = () => Math.min(48, (FULL - m.c) / (HM + m.f)), draw = plot(b, 250, w => { const X = t => 48 + t / 48 * (w - 62), Y = v => 212 - Math.max(0, v) / 480 * 200, t = cut(); return [0, 100, 200, 300, 400].map(v => `<path d="M48 ${Y(v)}H${w - 12}" stroke="var(--line)"/><text x="42" y="${Y(v) + 5}" text-anchor="end">${v}</text>`).join('') + `<path data-k="a" d="M${X(0)} ${Y(m.c)}L${X(0)} ${Y(FULL)}L${X(t)} ${Y(at(t))}L${X(t)} ${Y(m.c)}Z" fill="var(--teal)" opacity=".25"/><path data-k="l" d="M${X(0)} ${Y(FULL)}L${X(48)} ${Y(at(48))}" stroke="var(--teal)" stroke-width="3.5"/><path data-k="c" d="M${X(0)} ${Y(m.c)}H${X(48)}" stroke="var(--hot)" stroke-width="3" stroke-dasharray="7 5"/><circle data-k="p" cx="${X(t)}" cy="${Y(m.c)}" r="7" fill="var(--hot)"/>${[0, 12, 24, 36, 48].map(v => `<text x="${X(v)}" y="238" text-anchor="${v === 48 ? 'end' : 'middle'}">${v}</text>`).join('')}`; }, 'Value of a lamp against months of waiting'); b.append(legend([['Sold later, after the cost of waiting', 'var(--teal)'], ['Dealer, today', 'var(--hot)']])); const go = () => { draw(); const n = Math.min(4800, Math.floor(cut()) * 100), gain_ = sum(Array.from({ length: Math.floor(cut()) }, (_, i) => (at(i + .5) - m.c) * 100)); say.innerHTML = `Keep ${fmt(cut(), 1)} months of sales, about <b>${fmt(n)}</b> lamps, and sell ${fmt(4800 - n)} today. This brings about ${fmt(gain_ / 1000)} million more than selling all of them today.`; }; controls(b, range('Dealer price', { min: 100, max: 440, step: 10, value: m.c }, v => { m.c = v; go(); }), range('The price falls each month by', { min: 0, max: 20, value: m.f }, v => { m.f = v; go(); })); b.append(say); go(); } } }; }
