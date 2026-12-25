/* S15: external supply. Real: 1,243 deliveries of generic medicine (store-s15.js, source `usd`), the makers have letters. Invented: the five sellers of drawer slides, the coat of S8, all contracts and all fires except the one at Aisin.
   Money for the slides in thousand VND per pair. */
{ const R = String.raw, { sum, mean } = Stat,
  plain = (x, d = 0) => fmt(x, d).replace(/,/g, '').replace('−', '-'), pc = (x, d = 0) => fmt(x * 100, d) + '%',
  tab = (h, rows) => `<div class="scroll"><table><thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,
  IMP = 'import numpy as np\nimport pandas as pd\n', root = Math.sqrt,
  phi = z => Math.exp(-z * z / 2) / root(2 * Math.PI), PHI = z => { if (z < -8) return 0; if (z > 8) return 1; let s = z, t = z; for (let i = 3; i < 200; i += 2) { t *= z * z / i; s += t; } return .5 + s * phi(z); }, LOSS = z => phi(z) - z * (1 - PHI(z)), inv = p => { let a = -6, b = 6; for (let i = 0; i < 60; i++) { const m = (a + b) / 2; PHI(m) < p ? a = m : b = m; } return a; },
  /* five sellers: price, freight and duty, weeks, their standard deviation, share of bad pairs, lot, cost of one order (thousand VND) */
  SELL = { Near: [34, .3, 1, .2, .005, 1000, 200], North: [32.5, .8, 2, .4, .01, 2000, 300], Coast: [28.5, 1.9, 5, 1.2, .02, 8000, 2500], Island: [30, 2, 4, .5, .004, 6000, 2500], Far: [26.5, 2.8, 8, 2.5, .035, 12000, 3000] }, NAMES = Object.keys(SELL), WEEK = 1000, SD = 250, BADCOST = 120,
  tco = ([p, f, L, s, d, Q, K], { bad = BADCOST, hold = .25, z = 1.645 } = {}) => { const h = hold * (p + f) / 52, sig = root(L * SD ** 2 + (WEEK * s) ** 2); return { price: p, freight: f, order: K / Q, lot: h * Q / 2 / WEEK, safety: z * sig * h / WEEK, way: h * L, bad: d * bad, sig }; }, all = t => t.price + t.freight + t.order + t.lot + t.safety + t.way + t.bad, COST = Object.fromEntries(NAMES.map(n => [n, all(tco(SELL[n]))])),
  /* the real deliveries: one row per delivery */
  DEL = [...new Map([...Tablets].reverse().map(t => [t.order, t])).values()], MAK = ['A', 'B', 'C', 'D', 'E'], rate = (m, a = 2006, b = 2015) => { const d = DEL.filter(t => t.maker === m && t.year >= a && t.year <= b), k = d.filter(t => t.late > 0).length; return { n: d.length, k, p: k / d.length }; },
  wilson = (k, n, z = 1.96) => { const p = k / n, c = (p + z * z / 2 / n) / (1 + z * z / n), h = z * root(p * (1 - p) / n + z * z / 4 / n / n) / (1 + z * z / n); return [Math.max(0, c - h), c + h]; },
  EFV = Array.from({ length: 10 }, (_, i) => { const y = 2006 + i, r = Tablets.filter(t => t.year === y && t.medicine.startsWith('Efavirenz 600')), q = sum(r.map(t => t.packs)); return { y, p: sum(r.map(t => t.packs * t.price)) / q, m: new Set(r.map(t => t.maker)).size, q }; }),
  onday = m => { const d = DEL.filter(t => t.maker === m); return d.filter(t => t.late === 0).length / d.length; },
  /* the coat of S8: price 1500, sale 600, factory cost 700 (thousand VND), demand 500 +- 150 */
  P_ = 1500, S_ = 600, C_ = 700, MU = 500, SG = 150, prof = (q, cu, co) => cu * MU - co * (q - MU) - (cu + co) * SG * LOSS((q - MU) / SG), deal = (w, b) => { const r = (P_ - w) / (P_ - b), q = MU + SG * inv(Math.min(.9999, r)), chain = prof(q, P_ - C_, C_ - S_), shop = prof(q, P_ - w, w - b); return { r, q, chain, shop, factory: chain - shop }; }, D0 = deal(900, 600), D1 = deal(900, 750), D2 = deal(900, 825), D3 = deal(952, 883.5),
  /* a supplier that stops: share of time without him f, mean length m weeks */
  MISS = 100, HOLD = .154, PREM = COST.Near - COST.Island, stop = (f, m) => { let k = 0, best = Infinity; for (let j = 0; j <= 60; j++) { const c = WEEK * HOLD * j + WEEK * MISS * f * (1 - 1 / m) ** j; if (c < best) { best = c; k = j; } } return { nothing: WEEK * MISS * f, stock: best, k, safe: WEEK * PREM, two: .3 * WEEK * PREM + .4 * WEEK * MISS * f }; };
Lessons.s15 = { code: 'S15', title: 'External supply', cpim: 3, lead: 'More than half of what a factory spends goes to other companies. In this lesson you choose among five sellers and find out what a low price really costs. You look at ten years of real orders for medicine, share out an order, write a contract in which both sides win, and prepare for the day on which a supplier does not answer the phone.', strands: ['sc', 'math', 'data'],
  days: [
    ['Buy it or make it?', ['cheap', 'make', 'four', 'drill1'], 60, 'You will decide what a company should buy at all, and how much attention each purchase deserves.'],
    ['What the price does not say', ['terms', 'total', 'slow', 'drill2'], 70, 'You will calculate what a pair of drawer slides costs from five sellers, and the cheapest one will lose.'],
    ['Ten years of real orders', ['fall', 'late', 'few', 'zero', 'drill3'], 75, 'You will see a price fall by 80%, and learn how easily a late supplier is judged wrongly.'],
    ['Points and weights', ['score', 'third', 'worse', 'drill4'], 60, 'You will find the mistakes in a method that nearly every company uses.'],
    ['Who gets how much?', ['split', 'tier', 'ask', 'drill5'], 70, 'You will share out a year of orders with a model, and answer a seller who wants to know why he lost.'],
    ['A contract in which both win', ['margins', 'back', 'window', 'share', 'drill6'], 75, 'You will prove why two careful companies earn less than one, and repair it with a contract.'],
    ['The day nobody answers', ['fire', 'rhythm', 'two', 'report', 'drill7'], 70, 'You will choose between stock, a second supplier and hope, and see that the same risk needs different medicine.']],
  sections: [
  /* ================= Part 1 ================= */
  { id: 'cheap', lens: 'sc', title: 'Five percent cheaper', html: R`
<p>The furniture factory needs drawer slides, 1,000 pairs a week. Today they come from the next town, for 34,000 VND a pair. On Monday an e-mail arrives: the same slides, 26,500 VND, from a company two oceans away. "You save 22%," writes the seller. "Shall I send the contract?"</p>
<p>The head of purchasing is happy. 7,500 VND times 52,000 pairs is 390 million a year. Then people from the factory come in, one after the other:</p>
<ul><li>"How long do they need?" Eight weeks by ship, sometimes eleven.</li><li>"What about the bad ones?" About 3 or 4 of 100 do not run well.</li><li>"How many must we take?" At least 12,000 pairs at once.</li><li>"And who pays if the ship is late in August?"</li></ul>
<p>No question is about the price, and each of them costs money. At the end of Part 2 you will know the answer to the thousand dong. But first, two questions that come before every contract: should we buy this at all, and how much of our time is it worth?</p>
<div data-ask="0"></div>` },
  { id: 'make', lens: 'math', title: 'Make or buy', html: R`
<p>The factory could also make the slides itself. The accountant calculates: steel 14, wages 9, machines 12, together 35. "Buying for 34 is cheaper," he says. Is he right?</p>
<p>You know the trap from R3. Ask for each number: <b>does it change with this decision?</b></p>
<p>Steel, 14: yes, you buy it only if you make the slides. Wages, 9: only if you must pay more people or more hours. Machines, 12: no. This is a part of the price of machines that you already have, and it is paid in any case. So of the 35 in the calculation, between 14 and 23 have to do with the question.</p>
<p>So if the press has free hours and the people are there, making costs 14, and buying for 34 would be crazy. But if the press is full, each pair takes time away from something else. A pair needs 0.05 hours of the press. If one hour of the press is worth 500 (its shadow price), the pair costs $14 + 9 + 0.05 \cdot 500 = 48$. Then you should buy.</p>
<p>So the same part can be a "make" in February and a "buy" in August. The invoice does not decide it. The bottleneck does.</p>
<p>There is a second question, and it is not about this year. Who makes a part learns something about it. If you give away the only thing that you can do better than others, the calculation is right this year and wrong for the next ten. A rule that helps: buy what others can do as well, and make what customers choose you for.</p>
<div data-ask="1"></div>` },
  { id: 'four', lens: 'sc', title: 'Not all purchases are equal', html: R`
<p>A factory buys 3,000 different things. It cannot think about all of them as carefully as about steel. In 1983 Peter Kraljic proposed two questions for each of them. {{krj}} How much money is in it? And how difficult would it be to get it somewhere else? This gives four fields:</p>
${tab(['', 'Easy to replace', 'Hard to replace'], [['<b>Much money</b>', '<b>Boards, steel.</b> Many sellers, large sums. Compare, negotiate, change if necessary', '<b>The motor of the electric desk.</b> One or two makers. Work together, plan together, look into their books'], ['<b>Little money</b>', '<b>Screws, tape, pens.</b> The work around the order costs more than the goods. Order rarely, let a system do it', '<b>A special sensor for 4 dollars.</b> Nobody notices it until it is missing. Keep stock, look for a second source']])}
<p>The field at the bottom right is the dangerous one. In S1 you saw it at Ford: the cheap parts that stop a whole factory. An ABC list (S4) would put this sensor into class C, and nobody would look at it. So sort your purchases by money <b>and</b> by the damage if they are missing.</p>
<p>In which field are the drawer slides? 1.8 billion a year is much money, and there are at least five sellers. Top left: here it is worth to compare carefully. Let us do it.</p>
<div data-ask="2"></div>` },
  { id: 'drill1', lens: 'math', title: 'Practice: make or buy', html: R`<div data-drills="0-3"></div>` },
  /* ================= Part 2 ================= */
  { id: 'terms', lens: 'sc', title: 'Until where does the price go?', html: R`
<p>The slides are worth a careful look. So take the five offers and compare. This is harder than it sounds, because the offers do not talk about the same thing.</p>
<p>"26,500" is not yet a price. The question is: 26,500 <b>where</b>? In the factory of the seller, on the ship, or in your warehouse? International trade has short names for this, the [[Incoterms::Three-letter rules of international trade. They say who pays for which part of the way, and at which point the risk goes to the buyer]]. Three of them show the idea:</p>
${tab(['', 'The seller pays until', 'If the goods are lost on the ship'], [['EXW, "ex works"', 'his own door', 'your problem'], ['CIP, "carriage and insurance paid"', 'the agreed place. He also pays an insurance', 'your risk, but insured'], ['DDP, "delivered duty paid"', 'your door, with customs and duty', 'his problem']])}
<p>In the real orders that you will see in Part 3, all three are used, and "ex works" most of all. So a table with prices from five sellers is worth nothing as long as nobody has written the three letters behind each number. Bring all of them to the same point first: <b>your own warehouse, unpacked and checked</b>.</p>
<p>From now on, all numbers for the slides are in thousand VND per pair.</p>
<div data-ask="3"></div>` },
  { id: 'total', lens: 'math', title: 'The seven parts of a price', html: R`
<p>[[Total cost of ownership::Everything that a purchase costs until it is used: price, way, stock, orders, bad pieces and more. Short: TCO]] is a long name for a simple idea: add everything that would not exist without this seller. Lisa Ellram described in the 1990s how companies do it. {{ell}} You have learned every single part already. For one pair of slides:</p>
${tab(['Part', 'Formula', 'From'], [['Price', '$p$', 'the offer'], ['Way and duty', '$f$', 'the forwarder'], ['Orders', '$K / Q$', 'S5: one order costs $K$, a lot has $Q$ pairs'], ['Lots on the shelf', '$h\\,\\frac{Q}{2} / D$', 'S5: half a lot lies there on average'], ['Safety stock', '$h\\,z\\sqrt{L\\sigma^2 + D^2 s^2} / D$', 'S7: demand and lead time are both uncertain'], ['Goods on the way', '$h\\,L$', 'Little: $D L$ pairs are at sea, and you have paid for them'], ['Bad pairs', '$d \\cdot 120$', 'a drawer that is taken apart again costs 120']])}
<p>$D = 1{,}000$ pairs a week, $\sigma = 250$, and $h$ is 25% of the value per year. Here are the five offers:</p>
${tab(['Seller', 'Price', 'Way', 'Weeks', '± weeks', 'Bad', 'Lot', 'Cost of an order'], NAMES.map(n => { const s = SELL[n]; return [n, fmt(s[0], 1), fmt(s[1], 1), s[2], fmt(s[3], 1), pc(s[4], 1), fmt(s[5]), fmt(s[6])]; }))}
<div data-run="0"></div>
<p>Before you look at the bars, put the five sellers into an order. Then move the cost of a bad pair to 0, and see who becomes interesting again.</p>
<div data-fig="tco"></div>
<p>The seller with the lowest price, Far, is the <b>most expensive</b> of all: ${fmt(COST.Far, 2)}. The bad pairs alone cost 4.20, more than the ship. The best one is Island with ${fmt(COST.Island, 2)}, although two others ask a lower price. And between the best and the worst there are ${pc(COST.Far / COST.Island - 1, 0)}, not 22%.</p>
<p>So the answer to the e-mail is no. In the factory, everybody had a feeling that it would be so. Now there is a number, and the head of purchasing can check each line of it.</p>
<div data-ask="4"></div>` },
  { id: 'slow', lens: 'math', title: 'What does a week cost?', html: R`
<p>Look at the last formula of the table: goods on the way cost $h\,L$ per pair. Every pair waits $L$ weeks on the ship, whether you order often or seldom. With a value of 32 and 25% a year, one week costs</p>
$$\frac{0.25 \cdot 32}{52} = 0.154$$
<p>For slides this is little. For an electric motor worth 3,000 it is 14.4 a week, and eight weeks are 115. Then an airplane may be cheaper than a ship. You will calculate this in S20.</p>
<p>The <b>uncertainty</b> of the lead time is often worse than the lead time itself. Compare the two sellers from overseas:</p>
${tab(['', 'Weeks', 'Uncertainty from demand', 'from the lead time', 'Safety stock'], ['Island', 'Far'].map(n => { const s = SELL[n]; return [n, `${s[2]} ± ${s[3]}`, fmt(SD * root(s[2])), fmt(WEEK * s[3]), fmt(1.645 * tco(s).sig)]; }))}
<p>For Far, ${pc((WEEK * 2.5) ** 2 / tco(SELL.Far).sig ** 2)} of the variance comes from the ship and not from your customers. If this seller asks how he could become better, do not say "cheaper". Say: "Tell us honestly when the goods will come." One week less uncertainty is worth ${fmt(all(tco(SELL.Far)) - all(tco([26.5, 2.8, 8, 1.5, .035, 12000, 3000])), 2)} per pair, and it costs him nothing but care.</p>
<div data-ask="5"></div>` },
  { id: 'drill2', lens: 'math', title: 'Practice: total cost', html: R`<div data-drills="4-9"></div>` },
  /* ================= Part 3 ================= */
  { id: 'fall', lens: 'data', title: 'A price falls by 80%', html: R`
<p>Enough invented numbers. From 2006 to 2015 the American government bought medicine against HIV for many poor countries, and it has published every order. {{usd}} You get ${fmt(Tablets.length)} lines in ${fmt(DEL.length)} deliveries from five makers in India. We give them letters, because this lesson is about methods and not about companies.</p>
<p>Take one medicine, Efavirenz, 30 tablets of 600 mg, the pack for one month:</p>
<div data-fig="fall"></div>
<p>From ${fmt(EFV[0].p, 2)} dollars to ${fmt(EFV[8].p, 2)}. For the same tablet. For a country with 100,000 patients, this is a difference of ${fmt((EFV[0].p - EFV[8].p) * 12 * 100000 / 1e6)} million dollars a year. What happened?</p>
<p>Your first idea may be volume: whoever buys more pays less. Researchers tested this with more than 7,000 purchases. For 19 of 24 medicines they found <b>no</b> connection between the size of an order and its price. {{wan}} In our data it is the same: in the years after 2010, the largest orders for Efavirenz were not the cheapest.</p>
<p>What counts more is that several makers <b>can</b> deliver. In 2006 there were two of them, and nobody had much practice. Later up to five factories could make the same tablet, everybody could see the prices, and each new year began with a new comparison. This is the strongest tool of a buyer: not a good argument, but a second offer.</p>
<div data-run="1"></div>
<div data-ask="6"></div>` },
  { id: 'late', lens: 'data', title: 'Who is late?', html: R`
<p>For each delivery you know the promised date and the real one. Count the late ones:</p>
${tab(['Maker', 'Deliveries', 'Late', 'Share', 'Likely between'], MAK.map(m => { const r = rate(m), w = wilson(r.k, r.n); return [m, fmt(r.n), r.k, pc(r.p, 1), `${pc(w[0])} and ${pc(w[1])}`]; }))}
<p>Clear, isn't it? A and D are often late, B and C nearly never. If they are late, it is by 27 or 33 days (the middle value). In a meeting, someone would say now: "Never again with A."</p>
<p>Wait. You learned in T4 and K1 to ask: <b>do we compare the same things?</b> Split the table by time:</p>
<div data-fig="late"></div>
${tab(['Late deliveries', ...MAK], [[2006, 2009], [2010, 2011], [2012, 2013], [2014, 2015]].map(([a, b]) => [`${a} to ${b}`, ...MAK.map(m => { const r = rate(m, a, b); return r.n ? `${r.k} of ${r.n}` : '–'; })]))}
<p>In 2010 and 2011, more than a quarter of A's deliveries were late. In 2014 and 2015 it was ${pc(rate('A', 2014).p)}, the same as C with ${pc(rate('C', 2014).p)}. A had a bad time, perhaps too many orders at once (it delivered 258 times in these two years, C only 31 times). Then the problem was solved. The average over ten years still accuses A, and it praises C, which became a large supplier only when the difficult years were over.</p>
<p>So a rating has a date. For a decision about next year, the last two years count, and not the last ten. But B stays remarkable: 63 deliveries in the bad years, and none was late.</p>
<div data-run="2"></div>
<div data-ask="7"></div>` },
  { id: 'few', lens: 'math', title: 'Ten good deliveries prove little', html: R`
<p>A new supplier delivers ten times, always on time. Is he reliable? Suppose that in truth 20% of his deliveries are late. Then ten good ones in a row have the chance $0.8^{10} = 11\%$. This is not so rare. You cannot exclude it.</p>
<p>What can you exclude? Ask for the late share $p$ at which $n$ perfect deliveries would be a surprise of only 5%:</p>
$$(1 - p)^n = 0.05 \quad\Rightarrow\quad p = 1 - 0.05^{1/n} \approx \frac{3}{n}$$
<p>Test it with $n = 100$: $0.97^{100} = 4.8\%$, so 3% is just the border. The last step uses $\ln 0.05 = -3.0$ and $\ln(1 - p) \approx -p$ (T7). This is called the [[rule of three::If something has never happened in n tries, its chance is probably below 3/n]]. After ten good deliveries you only know: probably fewer than 26 to 30% are late. After 100, fewer than 3%.</p>
<p>So do not punish a small supplier for one bad delivery, and do not marry him after ten good ones. For a pair of slides you order once in six weeks. A judgment with 100 deliveries would need twelve years. Until then, other information must help: a visit to the factory, the experience of other customers, and a contract that says what happens if he is late.</p>
<div data-ask="8"></div>` },
  { id: 'zero', lens: 'data', title: 'Too good to be true, again', html: R`
<p>Look at the data once more, now with the eyes of a detective. How many deliveries came exactly on the promised day? Not one day early, not one day late?</p>
${tab(['', ...MAK], [['Exactly on the day', ...MAK.map(m => pc(onday(m)))]])}
<p>Between ${pc(Math.min(...MAK.map(onday)))} and ${pc(Math.max(...MAK.map(onday)))}. By plane and by ship, through the customs of forty countries. Nobody on earth can deliver like this. So what do the numbers mean?</p>
<p>We do not know for sure. A likely explanation: if a delivery was going to be late, the buyer and the maker agreed on a <b>new date</b>, and the new date was written over the old one. Then a delivery is "late" only if it breaks the last promise. A maker who calls early and moves the date looks perfect. A maker who says nothing looks bad.</p>
<p>This is no mistake. It answers another question. If you want to know who is honest about dates, it is a good measure. If you want to know how long your patients wait, it is useless. So before you compare anybody, ask three questions about "on time":</p>
<ol><li>Compared with <b>which</b> promise, the first or the last?</li><li>How many days are still "on time"? 0? 3? And is early also bad?</li><li>Who writes the date: the supplier, the forwarder or your warehouse?</li></ol>
<p>Two companies can have the same supplier, the same ships and the same sea, and one reports 97% and the other 70%.</p>
<div data-ask="9"></div>
<div data-essay="0"></div>` },
  { id: 'drill3', lens: 'data', title: 'Practice: judge with few data', html: R`<div data-drills="10-14"></div>` },
  /* ================= Part 4 ================= */
  { id: 'score', lens: 'sc', title: 'The table that everybody uses', html: R`
<p>You can put a price on late ships and bad pairs. But purchasing also asks for things that nobody can put into thousand dong so easily: experience, language, trust.</p>
<p>Not everything has a price in thousand dong. In 1966 Gary Dickson asked purchasing managers how they choose. He got a list of 23 points. Quality was first, delivery second, and the price was only on place 6. {{dic}} Later reviews with 74 articles found the same names again and again. {{wbr}}</p>
<p>So companies make a table. Each supplier gets points for each criterion, each criterion gets a weight, and the sum decides:</p>
${tab(['', 'Weight', 'Near', 'Island', 'Far'], [['Price', '40%', '4', '7', '10'], ['Quality', '30%', '9', '9', '4'], ['Delivery', '30%', '10', '6', '2'], ['<b>Sum</b>', '', '<b>7.3</b>', '<b>7.3</b>', '<b>5.8</b>']])}
<p>It is quick, everybody can take part, and it brings people to talk. These are real advantages. But look what happens if you move the weights a little:</p>
<div data-fig="weights"></div>
<p>Near and Island are equal at 40%. With 45% for the price, Island wins. With 35% it is Near. And who chooses the weights? The person who already has a favorite. Often the weights are changed until the table says what somebody has wanted from the beginning. Then it is not a method, but a costume.</p>
<p>Two rules make it honest. Write down the weights <b>before</b> you see the offers. And show in which range of the weights the winner stays the same.</p>
<div data-ask="10"></div>` },
  { id: 'third', lens: 'math', title: 'The third man', html: R`
<p>There is a deeper problem. Where do the points come from? Many tools calculate them from the offers: the best one gets 1, the worst gets 0, and the others lie between them. This looks fair. Watch.</p>
<p>Two offers, the price counts 55% and lateness 45%:</p>
${tab(['', 'Price', 'Late', 'Points price', 'Points late', 'Sum'], [['A', '30', '8%', '1', '0', '<b>0.55</b>'], ['B', '32', '4%', '0', '1', '0.45']])}
<p>A wins. Now a third offer arrives, from C, with the price 40 and 5% late. Nobody would take it. B is better in both. But the scale changes:</p>
${tab(['', 'Price', 'Late', 'Points price', 'Points late', 'Sum'], [['A', '30', '8%', '1', '0', '0.55'], ['B', '32', '4%', '0.8', '1', '<b>0.89</b>'], ['C', '40', '5%', '0', '0.75', '0.34']])}
<p>Now B wins. Nothing has changed at A or B. A loser came in, and the winner fell. A seller who knows your method can use this: he asks a friend to send a silly offer.</p>
<p>The reason is simple. The weight 55% has no meaning without a scale. "Price counts 55%" of <b>what</b>? Of the distance between the cheapest and the most expensive offer, and this distance has just grown from 2 to 10. So fix the scale before you see the offers: "One point is one thousand dong. One percent late is worth 0.7 thousand." And now look what you have written: a price for being late. The honest version of the scoring table is the total cost of Part 2.</p>
<div data-ask="11"></div>` },
  { id: 'worse', lens: 'math', title: 'What needs no weights', html: R`
<p>Some offers can be thrown away without any discussion. C is worse than B in the price <b>and</b> in the lateness. Whatever the weights are, C can never win. We say that B dominates C.</p>
<p>So the first step is always: look at all pairs, and cross out everybody who is dominated. This is safe. Often half of the table disappears. What is left is the real choice, and there it is honest to say: "Near costs 1.3 more than Island and is three weeks faster. What are three weeks worth to us?" This question can be answered by people who know the factory. "What weight has delivery?" cannot be answered by anybody.</p>
<p>And one thing does not belong into the sum at all. If a supplier lets children work or pours acid into the river, he does not get "2 points for ethics", which a low price can repair. Some criteria are <b>limits</b> and not weights. In the language of R1: a rule, and no wish.</p>
<div data-ask="12"></div>` },
  { id: 'drill4', lens: 'math', title: 'Practice: points and weights', html: R`<div data-drills="15-18"></div>` },
  /* ================= Part 5 ================= */
  { id: 'split', lens: 'math', title: 'The best one cannot deliver everything', html: R`
<p>Island is the best seller, but it can deliver only 28,000 pairs a year, and you need 52,000. And the owner has two wishes: nobody gets more than 60%, and whoever gets an order must get at least 8,000 pairs, or he will not take us seriously. Each supplier also costs 15 million a year for visits and paper.</p>
<p>This is a model of R1. $x_i$ is the number of pairs from seller $i$, and $y_i$ says if we work with him:</p>
$$\min \sum_i \big(c_i x_i + 15{,}000\, y_i\big) \qquad \sum_i x_i = 52{,}000 \qquad 8{,}000\,y_i \le x_i \le K_i\,y_i \qquad x_i \le 31{,}200$$
<div data-run="3"></div>
<p>28,000 from Island and 24,000 from Coast. Notice what the model did with your work from Part 2: the prices $c_i$ are the <b>total</b> costs. With the prices of the invoices, it would have given 60% to Far, and it would have been proud of it.</p>
<div data-ask="13"></div>` },
  { id: 'tier', lens: 'math', title: 'Buy more, pay less', html: R`
<p>Coast has heard that it gets 24,000 pairs. It writes: "From 30,000 pairs a year on, all pairs cost 0.5 less." Now every pair is cheaper, also the first one. How do you calculate with it?</p>
<div data-fig="tier"></div>
<p>The bill jumps <b>down</b> at 30,000. 29,900 pairs cost ${fmt(29900 * COST.Coast / 1000)} million, and 30,000 pairs cost ${fmt(30000 * (COST.Coast - .5) / 1000)} million. So nobody should ever buy 29,900. A line with a jump is not linear, and the simplex method cannot see it. You must tell the model that Coast is two sellers: Coast small, with at most 29,999 pairs at the old price, and Coast large, with at least 30,000 at the new one. And only one of them may be chosen, $y_{small} + y_{large} \le 1$.</p>
<p>The answer: 30,000 from Coast and 22,000 from Island. You take pairs away from your best seller, although Coast is still a little more expensive per pair (${fmt(COST.Coast - .5, 2)}). The 6,000 additional pairs make the other 24,000 cheaper. You save ${fmt((28000 * COST.Island + 24000 * COST.Coast - 22000 * COST.Island - 30000 * (COST.Coast - .5)) / 1000)} million a year. And not one pair more than 30,000: behind the step, Island is better again.</p>
<p>In S5 you learned that discounts are often a trap, because the larger lot fills the shelf. Here the 30,000 pairs are a sum over a year, in lots as before. So the discount is real. Read such an offer twice: does it count per order or per year?</p>
<div data-run="4"></div>
<div data-ask="14"></div>` },
  { id: 'ask', lens: 'sc', title: '"Why did I lose?"', html: R`
<p>The seller North calls. He got nothing, and he wants to know what he must do next year. A bad buyer says "the price". A good buyer has a number.</p>
<p>In the plan without the discount, the most expensive pair that you buy costs ${fmt(COST.Coast, 2)} (from Coast). North costs ${fmt(COST.North, 2)}. So he must become cheaper by at least ${fmt(COST.North - COST.Coast, 2)} per pair. In R3 this was called the reduced cost. And because you have his seven parts, you can tell him <b>where</b>:</p>
<p>He can take 0.52 off the price. Or he can bring the bad pairs down from 1.0% to about ${fmt((1.2 - (COST.North - COST.Coast)) / 1.2, 1)}%, which costs him perhaps only a better check at the end of his line. Or he mixes both. For you, all of these are worth the same. For him, one of them is probably much cheaper than the others, and only he knows which.</p>
<p>He will be surprised, because nobody has ever told him that his bad pairs cost you 1.20 each time you buy one. This is the best moment in the work of a buyer: both sides look at the same sheet and search for money that nobody earns. A better drawer slide makes both richer. A lower price only moves money from one pocket to the other.</p>
<div data-ask="15"></div>
<div data-essay="1"></div>` },
  { id: 'drill5', lens: 'math', title: 'Practice: share it out', html: R`<div data-drills="19-22"></div>` },
  /* ================= Part 6 ================= */
  { id: 'margins', lens: 'math', title: 'Two careful companies earn less than one', html: R`
<p>So far the seller was somebody whom we compare and choose. In this part he is somebody with whom we share a business, and we ask a new question. Is the contract itself good?</p>
<p>A factory makes a lamp for 20. A shop sells it. If the price in the shop is $p$, customers buy $100 - p$ lamps a week. Who sets which price?</p>
<p>First imagine that factory and shop belong together. They earn $(p - 20)(100 - p)$ a week. By T8, the top lies in the middle between 20 and 100: $p = 60$, 40 lamps, a profit of <b>1,600</b>.</p>
<p>Now they are two companies. The factory asks a price $w$. The shop has the cost $w$, and it takes the middle between $w$ and 100. So it orders $q = \frac{100 - w}{2}$ lamps. The factory knows this. It earns</p>
$$(w - 20) \cdot \frac{100 - w}{2}$$
<p>This is a hill in $w$ with zeros at 20 and 100, so again it takes the middle: $w = 60$. The shop then asks 80 and sells 20 lamps. The factory earns 800, the shop 400. Together <b>1,200</b>. A quarter of the profit is gone, and the customers pay 80 and not 60.</p>
<div data-fig="margins"></div>
<p>Nobody made a mistake. Everybody added a fair margin to his cost. But the second margin was added to a price that already contained the first one. Economists have known this since 1950. It is called [[double marginalization::Two companies in a chain each add their margin. The price becomes higher and the profit of the whole chain smaller than if they decided together]]. In S12 you saw the same with two departments: two perfect plans, and a bad factory.</p>
<div data-ask="16"></div>` },
  { id: 'back', lens: 'math', title: 'Take back what is left', html: R`
<p>Back to the coat of S8. The factory makes it for 700 and sells it to the shop for 900. The shop sells it for 1,500, or for 600 at the end of the season. The shop orders ${fmt(D0.q)} coats. For both together ${fmt(D2.q)} would be best. In S8 the factory took back unsold coats for 750, and the shop ordered ${fmt(D1.q)}. Better, but not yet the best. Can we hit it exactly?</p>
<p>The shop orders by its ratio (S8), and so does the chain:</p>
$$\frac{C_u}{C_u + C_o}: \qquad \text{shop } \frac{p - w}{p - b} \qquad \text{chain } \frac{p - c}{p - s}$$
<p>$b$ is the price for a coat that comes back. The shop decides like the chain if both are equal. Now a beautiful trick. Choose a number $\lambda$ between 0 and 1, and set (Do not look for the reason yet. You will see in three lines why it works.)</p>
$$p - w = \lambda\,(p - c) \qquad\text{and}\qquad p - b = \lambda\,(p - s)$$
<p>Then $\lambda$ cancels, and the ratios are equal. But much more is true. For each sold coat the shop earns $p - w$, and for each coat left it loses $w - b = \lambda(c - s)$. So <b>whatever happens in winter</b>, the profit of the shop is exactly $\lambda$ times the profit of the chain. $\blacksquare$</p>
<p>Read this again. The shop wants to make its own profit large. Its profit is a fixed share of the common profit. So it does what is best for both, without any control, any promise and any love. This is the difference between a contract and a wish. Pasternack found it in 1985. {{pas}}</p>
<div data-ask="17"></div>` },
  { id: 'window', lens: 'sc', title: 'Who gets the gain?', html: R`
<p>With the old price $w = 900$ you get $\lambda = \frac{600}{800} = 0.75$ and $b = 825$. Look at the money:</p>
${tab(['Contract', 'Coats', 'Chain', 'Shop', 'Factory'], [['900, nothing back', D0], ['900, back for 750', D1], ['900, back for 825', D2], ['952, back for 883.5', D3]].map(([n, d]) => [n, fmt(d.q), fmt(d.chain), fmt(d.shop), fmt(d.factory)]))}
<p>The third contract is the best one for the chain, and the factory will never sign it. It earns ${fmt(D0.factory - D2.factory)} less than before! All the gain went to the shop, and a bit more. The price $w$ must rise as well. With $\lambda = 0.685$ both are better off than before.</p>
<div data-fig="window"></div>
<p>So there are two steps, and people often mix them up. First make the cake as large as possible: this is mathematics, every $\lambda$ does it. Then cut it: this is negotiation, and only $\lambda$ between ${fmt(D0.shop / D2.chain, 3)} and ${fmt(1 - D0.factory / D2.chain, 3)} makes both happy.</p>
<p>And be honest about the size of the cake. The best contract brings the chain ${fmt(D2.chain - D0.chain)} thousand, or ${pc(D2.chain / D0.chain - 1, 1)}. Somebody must count the coats that come back, and pay the truck. Cachon and Lariviere, who studied such contracts, warn that sometimes the simple price is good enough, because the gain is smaller than the work. {{cla}}</p>
<div data-run="5"></div>
<div data-ask="18"></div>` },
  { id: 'share', lens: 'sc', title: 'The video shop', html: R`
<p>Around 1997, a video shop paid about 65 dollars for one cassette of a new film, and customers paid about 3 dollars to rent it. {{cla}} So a cassette had to be rented 22 times before it earned a cent, and after a few weeks nobody wanted the film any more. The shops bought few cassettes, and on Friday evening the shelf was empty.</p>
<p>Then the chain Blockbuster and the film studios changed the contract. The shop paid only about 8 dollars for a cassette, and gave the studio a share of the money from each rental. If it keeps half of the 3 dollars, six rentals are enough. Suddenly it was sensible to buy 50 cassettes and not 10. The market share of Blockbuster grew from 24% in 1997 to 40% in 2002, and a study estimated that the profit of the whole industry rose by about 7%. {{cla}}</p>
<p>This is [[revenue sharing::A contract with a low price per piece and a share of the income for the supplier]]. It looks quite different from taking back coats, but for a problem like ours both are the same: Cachon and Lariviere proved that each contract of one kind can be written as one of the other kind. {{cla}} The low price makes the second margin small, and so the shop orders what the chain needs.</p>
<p>Why doesn’t everybody do it? Because the studio must know how often a film was rented. It needs a computer in each shop, and trust. Many good contracts are not used for this reason: nobody can check them. Before you invent a clever contract, ask: <b>who sees the number on which the payment depends?</b></p>
<div data-ask="19"></div>` },
  { id: 'drill6', lens: 'math', title: 'Practice: contracts', html: R`<div data-drills="23-27"></div>` },
  /* ================= Part 7 ================= */
  { id: 'fire', lens: 'sc', title: 'A fire on a Saturday', html: R`
<p>1 February 1997, before sunrise. A factory of Aisin in Japan burns down. It made a small valve for the brakes, and it was nearly the only maker for Toyota. Because of just-in-time there was stock for two or three days. {{nib}} Without the valve no car can leave the factory. Everybody expected that Toyota would stand still for weeks.</p>
<p>It did not. Aisin sent its drawings by fax to everybody who wanted to help. More than 200 companies did, and about 70 of them made valves, among them a maker of sewing machines who had never made a car part. Nobody waited for a contract. The assembly plants were closed for about two days, and ten days after the fire everything was normal again. {{nib}}</p>
<p>Two lessons can be taken from this story, and they point in opposite directions. The first: it was crazy to have one source and stock for three days. The second: the network of people who knew and trusted each other was a better insurance than any stock. The authors heard that Toyota would most likely stay with Aisin alone for this valve. {{nib}}</p>
<p>But most companies are not Toyota. Nobody will build valves for you on a Sunday. So you need a calculation.</p>
<div data-ask="20"></div>` },
  { id: 'rhythm', lens: 'math', title: 'Often and short, or rare and long', html: R`
<p>Island is cheap. Suppose that 98% of the time it delivers, and 2% of the time it does not. Is this enough to decide? No. Two suppliers can have the same 98%:</p>
<p>Think of a <b>nervous</b> supplier. Every two years or so he stops for 2 weeks: a strike, a broken machine. And think of an <b>unlucky</b> one. For 24 years nothing happens. Then he stops for 26 weeks: a fire, a flood, a new law.</p>
<p>You need 1,000 pairs a week, and a missing pair costs you 100 (the desk cannot be sold, the customer is angry). If you do nothing, both cost the same on average: $0.02 \cdot 1{,}000 \cdot 100 = 2{,}000$ a week.</p>
<p>Now keep a stock for $k$ weeks. It helps as long as the stop is shorter than $k$. If the length of a stop has the mean $m$ and no memory (T6), a week more of waiting is needed with the chance $1 - \frac1m$. So after the stock is empty, the expected loss has shrunk to</p>
$$2{,}000 \cdot \Big(1 - \frac1m\Big)^k$$
<p>For the nervous supplier $m = 2$: each week of stock halves the loss. Three weeks leave an eighth. For the unlucky one $m = 26$: each week of stock saves only 4%. You could fill the whole factory with slides, and it would still not be enough.</p>
<div data-ask="21"></div>` },
  { id: 'two', lens: 'math', title: 'Which medicine?', html: R`
<p>Compare four plans, in thousand VND a week:</p>
<ul><li><b>Hope.</b> Buy from Island, do nothing.</li><li><b>Stock.</b> Buy from Island and keep $k$ weeks. A pair costs 0.154 a week on the shelf. Take the best $k$.</li><li><b>Safe.</b> Buy everything from Near, which never stops. It costs ${fmt(PREM, 2)} more per pair, so ${fmt(PREM * WEEK)} a week.</li><li><b>Two.</b> Buy 30% from Near, always. If Island stops, Near can double its deliveries. Then only 40% are missing.</li></ul>
${tab(['Cost a week', 'Hope', 'Stock', 'Safe', 'Two'], [['Nervous: 2 weeks', stop(.02, 2)], ['Unlucky: 26 weeks', stop(.02, 26)]].map(([n, s]) => { const v = [s.nothing, s.stock, s.safe, s.two], b = Math.min(...v); return [n, ...v.map((x, i) => (x === b ? '<b>' : '') + fmt(x) + (i === 1 ? ` (${s.k} weeks)` : '') + (x === b ? '</b>' : ''))]; }))}
<p>The same risk on paper, 98%, and the best answers are different. Against short stops, stock is the cheap medicine. Against long ones you need another <b>source</b>. Brian Tomlin proved results of this kind in 2006: not only the share of good time counts, but also if stops are frequent and short or rare and long. {{tom}}</p>
<div data-fig="map"></div>
<p>Look at the plan with two suppliers. Its 30% are not only an insurance that you pay each week. Near stays awake: it knows your part, its machines are set, and its phone number works. A second supplier who never gets an order is only a name on a list.</p>
<div data-run="6"></div>
<div data-ask="22"></div>` },
  { id: 'report', lens: 'sc', title: 'The sheet for the owner', html: R`
<p>You have everything now for the decision about the slides. The owner has two minutes and wants to know three things: with whom, why not the cheapest, and what happens if something burns.</p>
<p>One more word before you write. This lesson was full of numbers, because numbers protect you from a nice seller. But a supplier is not a line in a table. The people who built valves for Toyota on a Sunday did not calculate. They had worked together for thirty years, had been paid on time and had been treated fairly in bad years. This, too, is a part of the total cost, and no formula in this course can show it.</p>
<div data-essay="2"></div>` },
  { id: 'drill7', lens: 'math', title: 'Practice: when it stops', html: R`<div data-drills="28-31"></div>` }],
  mine: [[R`Explain it`, R`Explain to your family why the cheapest offer on the internet can be the most expensive one. Use one thing that you bought, and name at least three parts of its real price.`], [R`Use it`, R`You depend on something every day, such as one bus line or one laptop. Is its risk of failure nervous or unlucky? Which medicine fits: a reserve, a second source, or hope?`], [R`Doubt it`, R`A table shows that supplier X was on time in 97% of all cases. Write the three questions that you would ask about this number before you compare X with anybody.`]],
  asks: [
    { q: 'Which question should you ask first when you see a price of 26,500?', opts: [['What do we pay until the slides are in our warehouse, checked and ready?', 'Only then can you compare two offers at all.'], ['Can you make it 25,000?', 'A good question for the end. First you must know what the offer contains.'], ['Which other customers do you have?', 'Useful later, when you judge how reliable the seller is.']] },
    { q: 'The press has free hours, and the workers are paid in any case. The steel for one part costs 14, the accountant says 35 in total. Buying costs 20. What is right?', opts: [['Make it: only the 14 are really new costs', 'The other 21 are paid with or without this part.'], ['Buy it: 20 is less than 35', 'You would pay 20 more and save only 14.'], ['It does not matter', 'The difference is 6 for each part.']] },
    { q: 'A plastic cap costs 200 VND. Only one company in the country makes it, and without it no bottle can be sold. Which field?', opts: [['Little money, hard to replace', 'Keep stock and look for a second source. The price is not important here.'], ['Little money, easy to replace', 'There is only one maker.'], ['Much money, hard to replace', 'The damage is large, but not the amount that you spend.']] },
    { q: 'One seller offers 100 EXW, another one 112 DDP. The way with customs and duty costs 15. Who is cheaper?', opts: [['The second: 112 against 115', 'With DDP the seller has already paid for the way.'], ['The first: 100 against 112', 'You compare his door with your door.'], ['The first: 115 against 127', 'With DDP you do not pay the way a second time.']] },
    { q: 'Which change would help the seller Far most?', opts: [['Bad pairs from 3.5% to 1%', 'This saves 3.0 per pair. The whole way costs 2.8.'], ['A price lower by 1', 'It saves about 1.'], ['Seven weeks and not eight', 'One week costs only about 0.14 per pair.']] },
    { q: 'A seller offers: "The way takes 9 weeks and not 8, but it is always exactly 9." What do you think about it, if today it is 8 ± 2.5?', opts: [['It is a good offer', 'The goods wait one week more, but the safety stock falls from about 4,300 to about 1,200 pairs.'], ['It is a bad offer, because it is slower', 'A slow and sure way is often cheaper than a faster one with surprises.'], ['It makes no difference', 'Put 9 and 0 into the formula for the safety stock.']] },
    { q: 'What is the most likely reason that the price of Efavirenz fell so much?', opts: [['Several makers could deliver it, and the prices were public', 'With the years the makers also learned to make it cheaper. But without competition, they would have kept the gain.'], ['The orders became larger', 'In 19 of 24 medicines there was no connection between size and price.'], ['The tablets became worse', 'They must pass the same tests.']] },
    { q: 'Maker A was late in 17% of ten years, but in 2% of the last two years. You need a supplier for next year. What do you write?', opts: [['"2 of 96 late in the last two years. Bad years: 2010 and 2011"', 'Both facts, with their dates. The reader can judge.'], ['"17% late"', 'True, and it leads to a wrong decision.'], ['"2% late"', 'Better. But somebody will find the bad years and ask why you did not say it.']] },
    { q: 'A machine has worked for 60 days without a fault. What can you say with 95% confidence?', opts: [['A fault comes on fewer than about 5% of the days', '$3/60 = 5\\%$.'], ['It never fails', 'You have only not seen it yet.'], ['A fault comes on fewer than 1% of the days', 'For this you need about 300 days.']] },
    { q: '97% of the deliveries of a maker came exactly on the promised day. What do you ask first?', opts: [['How often was the promised day changed after the order?', 'If the date moves with the goods, everybody is always on time.'], ['How do you manage this?', 'First find out if it is true.'], ['Can you make it 99%?', 'The number may measure something else than you think.']] },
    { q: 'When should the weights of a scoring table be written down?', opts: [['Before the offers are opened', 'Otherwise somebody can choose the weights that make his favorite win.'], ['When the first results are known', 'Then the result chooses the weights.'], ['Once for all purchases of the company', 'A pen and a motor do not need the same weights.']] },
    { q: 'Why did the silly offer from C change the winner?', opts: [['It made the scale of the price longer, so the small price advantage of A lost its points', 'From a distance of 2 to a distance of 10.'], ['C was better than A in one point', 'C was worse than B in everything.'], ['The weights were wrong', 'No weights are safe if the scale moves with the offers.']] },
    { q: 'Four offers (price, days): A (50, 10), B (48, 12), C (52, 11), D (47, 20). Who can be crossed out without any weights?', opts: [['C', 'A is cheaper and faster.'], ['D, because it is so slow', 'It is also the cheapest. With a high weight for the price it can win.'], ['Nobody', 'Compare C with A in both numbers.']] },
    { q: 'What would the model do if you gave it the prices of the invoices and not the total costs?', opts: [['It would give as much as possible to Far', 'And the plan would look excellent until the first ship arrives.'], ['It would find the same plan', 'The order of the sellers is quite different: Far 26.5, Coast 28.5, Island 30.'], ['It would find no plan', 'All limits can still be met.']] },
    { q: 'Coast offers a discount from 30,000 pairs on. Your need from Coast would be 27,000. What do you check?', opts: [['If 30,000 at the new price cost less than 27,000 at the old one, and where the 3,000 more pairs come from', 'They replace pairs from another seller, or they lie on the shelf.'], ['Nothing, 27,000 is less than 30,000', 'Then you miss a bill that is lower for more goods.'], ['If Coast can also deliver 40,000', 'You do not need them.']] },
    { q: 'What do you tell a seller who lost by 0.52 per pair?', opts: [['The number, and how his price, his bad pairs and his delivery add up to it', 'He can only improve what he knows.'], ['"You were too expensive"', 'He will lower the price, although better quality might cost him less.'], ['Nothing, it is confidential', 'Do not tell him the names and prices of the others. His own sheet belongs to him.']] },
    { q: 'The factory lowers its price from 60 to 50. The shop then takes the middle between 50 and 100. What happens to both together?', opts: [['Price 75, 25 lamps, together 1,375', '$(75 - 20) \\cdot 25$. More than 1,200, less than 1,600.'], ['Price 70, 30 lamps, together 1,500', 'The middle between 50 and 100 is 75.'], ['Nothing changes', 'The factory earns 750 and the shop 625. More together, but less for the factory.']] },
    { q: 'What makes the shop order the right amount in the contract with $\\lambda$?', opts: [['Its profit is always the same share of the common profit', 'So what is best for the shop is best for both.'], ['It promises to order 683 coats', 'Then the factory would have to control it.'], ['It carries no risk any more', 'It still loses $w - b$ for each coat that is left.']] },
    { q: 'A contract makes the chain richer by 10,000, but the factory loses 19,000. What now?', opts: [['Change the price $w$, so that both get a part of the gain', 'The size of the cake does not depend on $\\lambda$.'], ['Forget the contract', 'There is a version in which both win.'], ['The factory should accept it for the good of the chain', 'Would you?']] },
    { q: 'A bakery wants to give a café bread for a very low price and 60% of the income from each slice. What is the weak point?', opts: [['The bakery cannot see how many slices are sold', 'A payment should depend on a number that both can check.'], ['The café will order too little', 'With a low price it will rather order more.'], ['Bread cannot be shared', 'The income can.']] },
    { q: 'What saved Toyota in 1997?', opts: [['Many companies that could and wanted to help at once', 'Stock was there for only two or three days.'], ['A second supplier', 'Aisin was nearly the only one.'], ['A good insurance', 'It can pay for a fire. It cannot make valves.']] },
    { q: 'Stops last 10 weeks on average. By how much does one more week of stock reduce the loss that is left?', opts: [['By 10%', 'The factor is $1 - \\frac{1}{10}$.'], ['By a half', 'This would be the factor for stops of 2 weeks.'], ['By one week of ten, so after ten weeks nothing is left', 'After ten weeks $0.9^{10} = 35\\%$ are still left. Some stops are much longer than the mean.']] },
    { q: 'Why does the second supplier get 30% all the time, although he is more expensive?', opts: [['So that he can really deliver when he is needed', 'A supplier without orders has no material, no people and no practice.'], ['Because the law asks for it', 'No law does.'], ['Because it makes the first one cheaper', 'Sometimes it does. But this is not in our calculation.']] }],
  essays: [
    { q: 'Your boss sees the table "A is late in 17% of its deliveries, C in 1%" and wants to stop buying from A. Write to him. Use the numbers of the last two years and explain how the average can mislead. 80 to 140 words.', min: 35, answer: R`<p>The numbers are correct, but they mix good and bad years. In 2010 and 2011 more than a quarter of A's deliveries were late, 71 of 258. Since 2014 it was 2 of 96. C had 2 of 110 in the same time. So today both are equally reliable.</p><p>Why does the average look so different? A was our largest supplier in the difficult years. C had only 31 deliveries then. Most of C's deliveries came later, when everybody was on time.</p><p>I suggest that we keep A. We should ask what went wrong in 2010 and what they have changed. If the answer was "too many orders at once", we should not give them more than they can carry. And from now on, I will show such tables for the last two years only.</p>`, points: ['You compared the same years.', 'You explained why C looks so good: its orders came later.', 'You did not hide the bad years.', 'You ended with a question for the supplier or a change of the report.'] },
    { q: 'The seller North (32.5, 1.0% bad pairs) lost by about 0.5 per pair. Write him a short, friendly mail in 70 to 120 words that helps him to win next year. Do not name another seller or his price.', min: 30, answer: R`<p>Dear Mr. Minh, thank you for your offer. This year we could not give you an order. I would like to tell you why, so that we can work together next year.</p><p>We do not compare prices, but the full cost until a drawer works. Your offer comes to 35.3 per pair, about 0.5 too much. The largest part after the price is quality: one of 100 pairs does not run well, and each of them costs us 120. This is 1.2 for every pair that we buy.</p><p>If you could halve this number, you would be in the race without changing your price. Shall we look at the returned pairs together? I will send you a box of them.</p>`, points: ['You said how much was missing, in one number.', 'You showed that quality can close the gap, and not only the price.', 'You did not name another seller.', 'You offered a next step that costs little.'] },
    { q: 'Write the sheet for the owner about the drawer slides (120 to 180 words): from whom we buy how much, why the cheapest offer was not taken, and what happens if a supplier stops.', min: 50, answer: R`<p>I suggest that we buy 28,000 pairs a year from Island and 24,000 from Coast.</p><p>The offer for 26,500 VND was the lowest price, but the most expensive slide. With the ship, the stock and 3.5% bad pairs, it costs us ${fmt(COST.Far, 1)} thousand per pair. Island costs ${fmt(COST.Island, 1)} and Coast ${fmt(COST.Coast, 1)}. Our present seller in the next town costs ${fmt(COST.Near, 1)}. The change saves about ${fmt((52000 * COST.Near - 28000 * COST.Island - 24000 * COST.Coast) / 1000)} million a year.</p><p>Both new sellers are far away. Against a stop of two or three weeks, we keep stock for three weeks. This costs about 24 million a year. Against a long stop, stock does not help. So I would like to keep a small contract with our neighbor, about 5,000 pairs a year. He is more expensive, but he can deliver in a week, and he knows our drawers.</p><p>What I do not know: how honest the two are about delays. After the first ten deliveries I will tell you more, but not everything.</p>`, points: ['The first sentence is the decision.', 'You explained the difference between price and cost with at most three numbers.', 'You named one measure against short stops and one against long ones.', 'You said what you do not know.'] }],
  runs: [
    { task: 'Write the function <code>cost</code> with the seven parts. <code>h</code> is the cost of one pair for one week on the shelf. Then the program sorts the five sellers.', start: R`import numpy as np

need, sd, z, bad = 1000, 250, 1.645, 120       # pairs a week, its error, safety factor, cost of a bad pair
#           price  way  weeks  ± weeks  bad   lot    order
sellers = {"Near":   (34.0, 0.3, 1, 0.2, 0.005,  1000,  200),
           "North":  (32.5, 0.8, 2, 0.4, 0.010,  2000,  300),
           "Coast":  (28.5, 1.9, 5, 1.2, 0.020,  8000, 2500),
           "Island": (30.0, 2.0, 4, 0.5, 0.004,  6000, 2500),
           "Far":    (26.5, 2.8, 8, 2.5, 0.035, 12000, 3000)}

def cost(p, f, L, s, d, Q, K):
    h = 0.25 * (p + f) / 52
    order  = K / Q
    lot    = h * Q / 2 / need
    safety =
    way    =
    return p + f + order + lot + safety + way + d * bad

for name in sorted(sellers, key=lambda n: cost(*sellers[n])):
    print(f"{name:7} price {sellers[name][0]:5.1f}   total {cost(*sellers[name]):6.2f}")`, check: R`
assert abs(cost(30.0, 0, 4, 0, 0, 1e12, 0) - 30 - 0.25 * 30 / 52 * (1e12 / 2000) - 0.25 * 30 / 52 * (1.645 * 500 / 1000 + 4)) < 1, "Safety stock: z * sqrt(L * sd**2 + (need * s)**2) pairs. Per pair and week: times h, divided by need. The goods on the way: h * L."
assert abs(cost(*sellers["Island"]) - ${plain(COST.Island, 6)}) < 1e-3 and abs(cost(*sellers["Far"]) - ${plain(COST.Far, 6)}) < 1e-3, "One of the two lines is not right. All parts are per pair."`, hint: '<code>safety = h * z * np.sqrt(L * sd**2 + (need * s)**2) / need</code> and <code>way = h * L</code>.', answer: R`import numpy as np

need, sd, z, bad = 1000, 250, 1.645, 120       # pairs a week, its error, safety factor, cost of a bad pair
#           price  way  weeks  ± weeks  bad   lot    order
sellers = {"Near":   (34.0, 0.3, 1, 0.2, 0.005,  1000,  200),
           "North":  (32.5, 0.8, 2, 0.4, 0.010,  2000,  300),
           "Coast":  (28.5, 1.9, 5, 1.2, 0.020,  8000, 2500),
           "Island": (30.0, 2.0, 4, 0.5, 0.004,  6000, 2500),
           "Far":    (26.5, 2.8, 8, 2.5, 0.035, 12000, 3000)}

def cost(p, f, L, s, d, Q, K):
    h = 0.25 * (p + f) / 52
    order  = K / Q
    lot    = h * Q / 2 / need
    safety = h * z * np.sqrt(L * sd**2 + (need * s)**2) / need
    way    = h * L
    return p + f + order + lot + safety + way + d * bad

for name in sorted(sellers, key=lambda n: cost(*sellers[n])):
    print(f"{name:7} price {sellers[name][0]:5.1f}   total {cost(*sellers[name]):6.2f}")`, done: 'The lowest price is on the last place. Change <code>bad</code> from 120 to 20 and run again: if a bad pair costs little, the order of the sellers changes. So the number 120 is worth a careful look.' },
    { files: 1, task: 'The real orders for Efavirenz 600 mg. Calculate for each year the <b>weighted</b> mean price (dollars divided by packs) and the number of different makers. Then <code>r</code>: the correlation between <code>log(packs)</code> and price for all lines from 2010 on.', start: IMP + R`
t = pd.read_csv("tablets.csv", parse_dates=["date"])
e = t[t.medicine.str.startswith("Efavirenz 600")].copy()
e["year"] = e.date.dt.year
e["dollars"] = e.packs * e.price

g = e.groupby("year")
price  =
makers =
print(pd.DataFrame({"price": price.round(2), "makers": makers, "packs": g.packs.sum()}))

late = e[e.year >= 2010]
r =
print("size and price:", round(r, 2))`, check: R`
assert abs(price.loc[2006] - ${plain(EFV[0].p, 5)}) < 1e-3 and abs(price.loc[2014] - ${plain(EFV[8].p, 5)}) < 1e-3, "Sum of the dollars divided by the sum of the packs. The mean of the prices would count a small order as much as a large one."
assert int(makers.loc[2015]) == ${EFV[9].m} and int(makers.loc[2006]) == ${EFV[0].m}, "nunique counts the different makers."
assert 0.1 < r < 0.25, "np.corrcoef(np.log(late.packs), late.price)[0, 1]"`, hint: '<code>g.dollars.sum() / g.packs.sum()</code> and <code>g.maker.nunique()</code>.', answer: IMP + R`
t = pd.read_csv("tablets.csv", parse_dates=["date"])
e = t[t.medicine.str.startswith("Efavirenz 600")].copy()
e["year"] = e.date.dt.year
e["dollars"] = e.packs * e.price

g = e.groupby("year")
price  = g.dollars.sum() / g.packs.sum()
makers = g.maker.nunique()
print(pd.DataFrame({"price": price.round(2), "makers": makers, "packs": g.packs.sum()}))

late = e[e.year >= 2010]
r = np.corrcoef(np.log(late.packs), late.price)[0, 1]
print("size and price:", round(r, 2))`, done: 'If large orders were cheaper, the correlation would be negative. It is slightly positive, because the largest orders came in 2011, when the price was still higher than later. The year is the real reason here (K1).' },
    { files: 1, task: 'Fair comparison. Keep one row per delivery. Calculate the share of late deliveries for each maker, first for all years (<code>all_years</code>), then only for 2014 and 2015 (<code>recent</code>).', start: IMP + R`
t = pd.read_csv("tablets.csv", parse_dates=["date"])
d =                                            # one row per delivery
d["late"] = d.days_late > 0

all_years = d.groupby("maker").late.mean()
recent    =
print(pd.DataFrame({"all": all_years, "recent": recent}).round(3))
print(d.pivot_table(index=d.date.dt.year, columns="maker", values="late", aggfunc="mean").round(2))`, check: R`
assert len(d) == ${DEL.length}, "A delivery can have several lines. drop_duplicates('delivery') keeps the first one."
assert abs(all_years["A"] - ${plain(rate('A').p, 6)}) < 1e-4
assert abs(recent["A"] - ${plain(rate('A', 2014).p, 6)}) < 1e-4 and abs(recent["C"] - ${plain(rate('C', 2014).p, 6)}) < 1e-4, "Filter the rows with d.date.dt.year >= 2014 first."`, hint: '<code>d = t.drop_duplicates("delivery").copy()</code>. Then <code>d[d.date.dt.year >= 2014].groupby("maker").late.mean()</code>.', answer: IMP + R`
t = pd.read_csv("tablets.csv", parse_dates=["date"])
d = t.drop_duplicates("delivery").copy()       # one row per delivery
d["late"] = d.days_late > 0

all_years = d.groupby("maker").late.mean()
recent    = d[d.date.dt.year >= 2014].groupby("maker").late.mean()
print(pd.DataFrame({"all": all_years, "recent": recent}).round(3))
print(d.pivot_table(index=d.date.dt.year, columns="maker", values="late", aggfunc="mean").round(2))`, done: 'Two columns, two different stories about the same company. In the second table, look at the rows 2010 and 2011 for A and D: something happened there, and it was not a property of the makers.' },
    { files: 1, task: 'Share out 52,000 pairs. The total costs from Part 2 are given. Write the rules: the sum, the limits with <code>y</code> (at least 8,000 if chosen, at most what the seller can deliver), and at most 60% for one seller.', start: R`from model import Model, total

cost = {"Near": ${plain(COST.Near, 2)}, "North": ${plain(COST.North, 2)}, "Coast": ${plain(COST.Coast, 2)}, "Island": ${plain(COST.Island, 2)}, "Far": ${plain(COST.Far, 2)}}
can  = {"Near": 30000, "North": 25000, "Coast": 40000, "Island": 28000, "Far": 60000}
need = 52000

m = Model("slides")
x = m.vars("pairs", cost)
y = m.vars("chosen", cost, high=1, whole=True)
m.add(                                   )
for s in cost:
    m.add(                               )       # at most what he can deliver, and only if chosen
    m.add(                               )       # at least 8,000 if chosen
    m.add(                               )       # at most 60% of the need
m.min(total(cost[s] * x[s] + 15000 * y[s] for s in cost))
m.solve()
print(round(m.value / 1000), "million a year")
print({s: round(x[s].value) for s in cost if x[s].value > 0.5})`, check: R`
assert m.status == "optimal"
v = {s: round(x[s].value) for s in cost}
assert sum(v.values()) == 52000, "All pairs together must be 52,000."
assert v["Island"] == 28000 and v["Coast"] == 24000, f"Your plan is {v}. Check the limits: x <= can * y, x >= 8000 * y, x <= 0.6 * need."`, hint: '<code>x[s] &lt;= can[s] * y[s]</code>, <code>x[s] &gt;= 8000 * y[s]</code>, <code>x[s] &lt;= 0.6 * need</code>.', answer: R`from model import Model, total

cost = {"Near": ${plain(COST.Near, 2)}, "North": ${plain(COST.North, 2)}, "Coast": ${plain(COST.Coast, 2)}, "Island": ${plain(COST.Island, 2)}, "Far": ${plain(COST.Far, 2)}}
can  = {"Near": 30000, "North": 25000, "Coast": 40000, "Island": 28000, "Far": 60000}
need = 52000

m = Model("slides")
x = m.vars("pairs", cost)
y = m.vars("chosen", cost, high=1, whole=True)
m.add(total(x[s] for s in cost) == need)
for s in cost:
    m.add(x[s] <= can[s] * y[s])                 # at most what he can deliver, and only if chosen
    m.add(x[s] >= 8000 * y[s])                   # at least 8,000 if chosen
    m.add(x[s] <= 0.6 * need)                    # at most 60% of the need
m.min(total(cost[s] * x[s] + 15000 * y[s] for s in cost))
m.solve()
print(round(m.value / 1000), "million a year")
print({s: round(x[s].value) for s in cost if x[s].value > 0.5})`, done: 'Two sellers, and the best one is used to its limit. Change the numbers in <code>cost</code> to the prices 34, 32.5, 28.5, 30 and 26.5, and see how a wrong input makes a perfect mistake.' },
    { files: 1, task: 'The discount of Coast: from 30,000 pairs on, all pairs cost 0.5 less. Split Coast into <code>small</code> and <code>large</code>, and allow only one of them.', start: R`from model import Model, total

c_island, c_coast = ${plain(COST.Island, 2)}, ${plain(COST.Coast, 2)}
m = Model("discount")
island = m.var("Island", high=28000)
small, large = m.var("Coast small"), m.var("Coast large")
ys, yl = m.var("small?", high=1, whole=True), m.var("large?", high=1, whole=True)

m.add(island + small + large == 52000)
m.add(ys + yl <= 1)
m.add(                         )            # small: at most 29,999, only if chosen
m.add(                         )            # large: at least 30,000 if chosen
m.add(                         )            # large: at most 40,000, only if chosen
m.min(c_island * island + c_coast * small + (c_coast - 0.5) * large)
m.solve()
print(round(m.value / 1000, 1), "million", round(island.value), round(small.value), round(large.value))`, check: R`
assert m.status == "optimal"
assert round(large.value) == 30000 and round(island.value) == 22000, f"Coast large: {large.value:.0f}, Island: {island.value:.0f}. If large is chosen, it must be at least 30,000 pairs. If not, 0."
assert small.value < .5`, hint: '<code>small &lt;= 29999 * ys</code>, <code>large &gt;= 30000 * yl</code>, <code>large &lt;= 40000 * yl</code>.', answer: R`from model import Model, total

c_island, c_coast = ${plain(COST.Island, 2)}, ${plain(COST.Coast, 2)}
m = Model("discount")
island = m.var("Island", high=28000)
small, large = m.var("Coast small"), m.var("Coast large")
ys, yl = m.var("small?", high=1, whole=True), m.var("large?", high=1, whole=True)

m.add(island + small + large == 52000)
m.add(ys + yl <= 1)
m.add(small <= 29999 * ys)                  # small: at most 29,999, only if chosen
m.add(large >= 30000 * yl)                  # large: at least 30,000 if chosen
m.add(large <= 40000 * yl)                  # large: at most 40,000, only if chosen
m.min(c_island * island + c_coast * small + (c_coast - 0.5) * large)
m.solve()
print(round(m.value / 1000, 1), "million", round(island.value), round(small.value), round(large.value))`, done: 'Exactly 30,000, on the edge of the step. Such edges are typical for discounts: the best plan is either below the step, or exactly on it. Now try a discount of 1.0. Then Coast becomes cheaper than Island, and the plan jumps to the largest amount that Coast can deliver.' },
    { task: 'Test the proof with 100,000 winters. Choose <code>w</code> and <code>b</code> from <code>lam</code>, simulate the sales, and compare the profit of the shop with the profit of the chain, winter by winter.', start: R`import numpy as np
from statistics import NormalDist

p, s, c = 1500, 600, 700                 # price, end of season, cost of the factory
lam = 0.685
w =                                      # so that p - w = lam * (p - c)
b =                                      # so that p - b = lam * (p - s)

q = 500 + 150 * NormalDist().inv_cdf((p - w) / (p - b))
demand = np.random.default_rng(3).normal(500, 150, 100000).clip(0)
sold = np.minimum(demand, q)
left = q - sold

shop  = p * sold + b * left - w * q
chain = p * sold + s * left - c * q
print("w", round(w), " b", round(b), " order", round(q))
print("mean: chain", round(chain.mean()), " shop", round(shop.mean()), " factory", round((chain - shop).mean()))
print("share of the shop, smallest and largest winter:", (shop / chain).min(), (shop / chain).max())`, check: R`
assert abs(w - 952) < .01, "w = p - lam * (p - c)"
assert abs(b - 883.5) < .01, "b = p - lam * (p - s)"
assert abs((shop - lam * chain)).max() < 1e-6`, hint: '<code>w = p - lam * (p - c)</code> and <code>b = p - lam * (p - s)</code>.', answer: R`import numpy as np
from statistics import NormalDist

p, s, c = 1500, 600, 700                 # price, end of season, cost of the factory
lam = 0.685
w = p - lam * (p - c)                    # so that p - w = lam * (p - c)
b = p - lam * (p - s)                    # so that p - b = lam * (p - s)

q = 500 + 150 * NormalDist().inv_cdf((p - w) / (p - b))
demand = np.random.default_rng(3).normal(500, 150, 100000).clip(0)
sold = np.minimum(demand, q)
left = q - sold

shop  = p * sold + b * left - w * q
chain = p * sold + s * left - c * q
print("w", round(w), " b", round(b), " order", round(q))
print("mean: chain", round(chain.mean()), " shop", round(shop.mean()), " factory", round((chain - shop).mean()))
print("share of the shop, smallest and largest winter:", (shop / chain).min(), (shop / chain).max())`, done: '0.685 in the best winter and in the worst. The two companies can stop to watch each other. They have the same goal now.' },
    { task: 'Simulate 200,000 weeks with a supplier that stops. In each week without a stop, a stop begins with the chance <code>a</code>. A stop ends after each week with the chance <code>1/m</code>. Count the pairs that are missing if you keep <code>k</code> weeks of stock, and return the cost per week.', start: R`import numpy as np

def cost(k, m, down=0.02, weeks=200000, seed=1):
    """stock of k weeks (0.154 per pair and week), a missing pair costs 100, 1,000 pairs a week"""
    rng = np.random.default_rng(seed)
    a = down / (1 - down) / m              # so that the share of bad weeks is down
    stopped, length, missing = False, 0, 0
    for u in rng.random(weeks):
        if stopped:
            length += 1
            if length > k:
                missing +=                 # the stock is empty: pairs that are missing this week
            if u < 1 / m:
                stopped, length = False, 0
        elif u < a:
            stopped = True
    return

for m in (2, 26):
    print(f"stops of {m} weeks:", {k: round(cost(k, m)) for k in (0, 1, 2, 3, 4, 6, 10)})`, check: R`
assert 1500 < cost(0, 2) < 2500, "Without stock: 2% of the weeks, 1,000 pairs, 100 each. That is about 2,000 a week."
assert 500 < cost(3, 2) < 950, "The stock costs 0.154 for each of its 1,000 * k pairs, every week."
assert cost(3, 26) > 1200`, hint: '<code>missing += 1000</code>. At the end: <code>return 0.154 * 1000 * k + 100 * missing / weeks</code>.', answer: R`import numpy as np

def cost(k, m, down=0.02, weeks=200000, seed=1):
    """stock of k weeks (0.154 per pair and week), a missing pair costs 100, 1,000 pairs a week"""
    rng = np.random.default_rng(seed)
    a = down / (1 - down) / m              # so that the share of bad weeks is down
    stopped, length, missing = False, 0, 0
    for u in rng.random(weeks):
        if stopped:
            length += 1
            if length > k:
                missing += 1000            # the stock is empty: pairs that are missing this week
            if u < 1 / m:
                stopped, length = False, 0
        elif u < a:
            stopped = True
    return 0.154 * 1000 * k + 100 * missing / weeks

for m in (2, 26):
    print(f"stops of {m} weeks:", {k: round(cost(k, m)) for k in (0, 1, 2, 3, 4, 6, 10)})`, done: 'For short stops, three or four weeks of stock are the best answer. For long ones, each week of stock makes it more expensive. And look at the difference between 2,000 weeks and 200,000: with 40 years of data you would hardly see one long stop. Nobody can estimate such a risk from his own experience.' }],
  drills: [
    /* Part 1: 0-3 */
    { s: 'What does making really cost?', make: r => { const st = r.int(8, 30), wg = r.int(4, 15), mc = r.int(4, 15), h = r.int(1, 8) / 100, y = r.int(0, 6) * 100, over = r.int(0, 1), v = st + (over ? wg : 0) + h * y; return { q: `One part needs steel for ${st}, wages of ${wg} (${over ? 'more people must be paid' : 'the people are there and paid in any case'}) and ${fmt(h, 2)} h of a machine. The accountant adds ${mc} for the machine. One hour of the machine is worth ${y}. What does one part really cost?`, num: v, tol: .01, hint: 'Only what changes with the decision. For the machine take its shadow price.', steps: [`$${st} ${over ? `+ ${wg} ` : ''}+ ${plain(h, 2)} \\cdot ${y} = ${fmt(v, 1)}$`] }; } },
    { s: 'From which price of an hour on?', make: r => { const own = r.int(10, 30), h = r.pick([.02, .04, .05, .1]), g = r.int(2, 20), buy = own + g; return { q: `Making a part costs ${own} plus ${fmt(h, 2)} h of the press. Buying it costs ${buy}. From which value of a press hour on should you buy?`, num: g / h, tol: .01, hint: 'Both ways cost the same at the border.', steps: [`$${own} + ${plain(h, 2)}\\,y = ${buy}$`, `$y = ${fmt(g / h)}$`] }; } },
    { s: 'What does the order cost?', make: r => { const k = r.int(8, 40) * 10, q = r.int(1, 9) * 20, p = r.int(1, 9); return { q: `An order for ${q} screws at ${p} thousand VND each needs ${k} thousand VND of office work. How many percent of the price of the goods is the office work?`, num: 100 * k / (q * p), tol: .1, hint: 'Compare the work with the value of the goods.', steps: [`$\\frac{${k}}{${q} \\cdot ${p}} = ${fmt(100 * k / (q * p), 1)}\\%$`] }; } },
    { s: 'The cheap part that stops everything', make: r => { const u = r.int(2, 20) * 10, m = r.int(5, 40) * 10, d = r.int(3, 15), v = r.int(1, 9); return { q: `A part costs ${v}. You use ${u} a day, and each finished product earns ${m}. If the part is missing for ${d} days, how many times larger is the damage than the money that you spend for the part in these days?`, num: m / v, tol: .02, hint: 'Days and pieces cancel.', steps: [`Damage: $${u} \\cdot ${d} \\cdot ${m} = ${fmt(u * d * m).replace(/,/g, '{,}')}$`, `Cost of the parts: $${u} \\cdot ${d} \\cdot ${v} = ${fmt(u * d * v).replace(/,/g, '{,}')}$`, `${fmt(m / v, 2)} times`] }; } },
    /* Part 2: 4-9 */
    { s: 'Bring both prices to your door', make: r => { const a = r.int(50, 120), f = r.int(5, 20), t = r.int(0, 10), v = a + f + a * t / 100; return { q: `An offer says ${a} EXW. The way costs ${f}, the duty is ${t}% of the price of the goods. What is a fair price DDP to compare it with?`, num: v, tol: .01, hint: 'Goods, way and duty.', steps: [`$${a} + ${f} + ${plain(t / 100, 2)} \\cdot ${a} = ${fmt(v, 2)}$`] }; } },
    { s: 'A week on the sea', make: r => { const v = r.int(2, 60) * 10, i = r.pick([10, 15, 20, 25, 30]), L = r.int(2, 9), x = v * i / 100 / 52 * L; return { q: `A product is worth ${v}. Money and storage cost ${i}% a year. What does it cost per piece to have it on a ship for ${L} weeks?`, num: x, tol: .01, hint: 'Value times rate times weeks, divided by 52.', steps: [`$\\frac{${v} \\cdot ${plain(i / 100, 2)} \\cdot ${L}}{52} = ${fmt(x, 2)}$`] }; } },
    { s: 'What does a bad piece cost?', make: r => { const d = r.int(2, 60) / 10, c = r.int(4, 40) * 10, x = d / 100 * c; return { q: `${fmt(d, 1)}% of the pieces are bad, and each bad one costs ${c}. How much does this add to the price of every piece?`, num: x, tol: .01, hint: 'Share times damage.', steps: [`$${plain(d / 100, 3)} \\cdot ${c} = ${fmt(x, 2)}$`] }; } },
    { s: 'Two kinds of uncertainty', make: r => { const L = r.pick([1, 2, 4, 9]), sg = r.int(4, 30) * 10, D = r.int(5, 30) * 20, s = r.int(1, 25) / 10, v = root(L * sg * sg + (D * s) ** 2); return { q: `Demand: ${D} a week, with an error of ${sg}. The goods come after ${L} ± ${fmt(s, 1)} weeks. What is the standard deviation of the demand during the lead time?`, num: v, tol: 1, hint: '$\\sqrt{L\\sigma^2 + D^2 s^2}$', steps: [`$\\sqrt{${L} \\cdot ${sg}^2 + ${D}^2 \\cdot ${plain(s, 1)}^2} = ${fmt(v)}$`] }; } },
    { s: 'The lot on the shelf', make: r => { const v = r.int(2, 30) * 10, Q = r.int(2, 24) * 500, D = r.int(2, 20) * 100, x = .25 * v / 52 * Q / 2 / D; return { q: `A piece is worth ${v} and costs 25% of this per year on the shelf. You order lots of ${fmt(Q)} and need ${fmt(D)} a week. What does the lot add to the cost of one piece?`, num: x, tol: .02, hint: 'Half a lot lies on the shelf. Cost per week, divided by the pieces per week.', steps: [`One piece for a week: $${plain(.25 * v / 52, 3)}$`, `Half a lot: ${fmt(Q / 2)}`, `$${plain(.25 * v / 52, 3)} \\cdot ${Q / 2} / ${D} = ${fmt(x, 2)}$`] }; } },
    { s: 'Which offer wins?', make: r => { const mk = () => ({ p: r.int(40, 70), f: r.int(1, 9), d: r.int(1, 8) / 2, L: r.int(1, 10) }), A = mk(), B = mk(), c = r.int(8, 20) * 10, w = r.int(2, 9) / 10, t = o => o.p + o.f + o.d / 100 * c + w * o.L; return { q: `Offer 1: price ${A.p}, way ${A.f}, ${fmt(A.d, 1)}% bad, ${A.L} weeks. Offer 2: price ${B.p}, way ${B.f}, ${fmt(B.d, 1)}% bad, ${B.L} weeks. A bad piece costs ${c}, a week of waiting ${fmt(w, 1)}. What is the total cost of the better offer?`, num: Math.min(t(A), t(B)), tol: .02, hint: 'Four parts for each offer.', steps: [`Offer 1: $${A.p} + ${A.f} + ${plain(A.d / 100 * c, 2)} + ${plain(w * A.L, 1)} = ${fmt(t(A), 2)}$`, `Offer 2: $${B.p} + ${B.f} + ${plain(B.d / 100 * c, 2)} + ${plain(w * B.L, 1)} = ${fmt(t(B), 2)}$`] }; } },
    /* Part 3: 10-14 */
    { s: 'The mean price of a year', make: r => { const q = [r.int(1, 9) * 10, r.int(1, 9) * 10, r.int(1, 9) * 10], p = [r.int(30, 60) / 10, r.int(30, 60) / 10, r.int(30, 60) / 10], v = sum(q.map((x, i) => x * p[i])) / sum(q); return { q: `Three orders: ${q.map((x, i) => `${x},000 packs at ${fmt(p[i], 1)}`).join(', ')}. What is the mean price of a pack?`, num: v, tol: .01, hint: 'Dollars divided by packs.', steps: [`Dollars: ${fmt(sum(q.map((x, i) => x * p[i])))} thousand`, `Packs: ${sum(q)} thousand`, `${fmt(v, 2)}`] }; } },
    { s: 'What did competition save?', make: r => { const a = r.int(60, 160) / 10, b = r.int(20, 50) / 10, n = r.int(2, 30) * 10; return { q: `The price of a pack for one month falls from ${fmt(a, 1)} to ${fmt(b, 1)} dollars. ${n},000 patients take it all year. How many million dollars a year does this save?`, num: (a - b) * 12 * n / 1000, tol: .02, hint: 'Twelve packs for each patient.', steps: [`$(${plain(a, 1)} - ${plain(b, 1)}) \\cdot 12 \\cdot ${n}{,}000 = ${fmt((a - b) * 12 * n / 1000, 2)}$ million`] }; } },
    { s: 'Never seen, so how rare?', make: r => { const n = r.int(5, 200); return { q: `A supplier has delivered ${n} times, never late. Below which share (in %) is his true lateness with 95% confidence? Use $1 - 0.05^{1/n}$.`, num: 100 * (1 - .05 ** (1 / n)), tol: .1, hint: 'The rule of three gives a quick check: 3/n.', steps: [`$1 - 0.05^{1/${n}} = ${fmt(100 * (1 - .05 ** (1 / n)), 1)}\\%$`, `Rule of three: ${fmt(300 / n, 1)}%`] }; } },
    { s: 'Luck with a bad supplier', make: r => { const p = r.int(1, 8) * 5, n = r.int(3, 15); return { q: `In truth ${p}% of the deliveries of a supplier are late. With which chance (in %) do you see ${n} good deliveries in a row?`, num: 100 * (1 - p / 100) ** n, tol: .1, hint: 'All of them must be good.', steps: [`$${plain(1 - p / 100, 2)}^{${n}} = ${fmt(100 * (1 - p / 100) ** n, 1)}\\%$`] }; } },
    { s: 'The mixed average', make: r => { const a = [r.int(5, 30) * 10, r.int(5, 30) * 10], p = [r.int(10, 40), r.int(0, 8)], v = (a[0] * p[0] + a[1] * p[1]) / (a[0] + a[1]); return { q: `In the bad years a supplier delivered ${a[0]} times, ${p[0]}% late. In the good years ${a[1]} times, ${p[1]}% late. What does the report say for all years together (in %)?`, num: v, tol: .1, hint: 'Count the late deliveries, not the percentages.', steps: [`Late: ${fmt(a[0] * p[0] / 100, 1)} + ${fmt(a[1] * p[1] / 100, 1)}`, `Of ${a[0] + a[1]}: ${fmt(v, 1)}%`] }; } },
    /* Part 4: 15-18 */
    { s: 'The sum of the points', make: r => { const w1 = r.int(3, 6) * 10, w2 = r.int(1, 3) * 10, w = [w1, w2, 100 - w1 - w2], p = [r.int(1, 10), r.int(1, 10), r.int(1, 10)], v = sum(w.map((x, i) => x * p[i])) / 100; return { q: `Weights: price ${w[0]}%, quality ${w[1]}%, delivery ${w[2]}%. A seller has ${p.join(', ')} points. What is the sum?`, num: v, tol: .01, hint: 'Weights times points.', steps: [`$${w.map((x, i) => `${plain(x / 100, 1)} \\cdot ${p[i]}`).join(' + ')} = ${fmt(v, 1)}$`] }; } },
    { s: 'At which weight does the winner change?', make: r => { const a = [r.int(6, 10), r.int(1, 5)], b = [r.int(1, 5), r.int(6, 10)], w = (b[1] - a[1]) / (a[0] - a[1] - b[0] + b[1]); return { q: `Two criteria. Seller A has ${a[0]} points for the price and ${a[1]} for quality, seller B has ${b[0]} and ${b[1]}. At which weight of the price (in %) are both equal?`, num: 100 * w, tol: .1, hint: `$${a[0]}w + ${a[1]}(1 - w) = ${b[0]}w + ${b[1]}(1 - w)$`, steps: [`$w = \\frac{${b[1]} - ${a[1]}}{(${a[0]} - ${b[0]}) + (${b[1]} - ${a[1]})} = ${fmt(100 * w, 1)}\\%$`] }; } },
    { s: 'Points from the offers', make: r => { const lo = r.int(20, 40), hi = lo + r.int(5, 30), x = r.int(lo, hi); return { q: `The cheapest offer costs ${lo} and gets 1 point, the most expensive one costs ${hi} and gets 0. How many points does an offer of ${x} get?`, num: (hi - x) / (hi - lo), tol: .01, hint: 'How far is it from the most expensive one?', steps: [`$\\frac{${hi} - ${x}}{${hi} - ${lo}} = ${fmt((hi - x) / (hi - lo), 2)}$`] }; } },
    { s: 'Cross them out', make: r => { const A = Array.from({ length: 5 }, () => [r.int(30, 60), r.int(5, 40)]), dom = A.filter((x, i) => A.some((y, j) => j !== i && y[0] <= x[0] && y[1] <= x[1] && (y[0] < x[0] || y[1] < x[1]))).length; return { q: `Five offers (price, days): ${A.map(x => `(${x.join(', ')})`).join(', ')}. How many of them can be crossed out without any weights?`, num: dom, tol: .01, hint: 'An offer goes if another one is not worse in both numbers and better in one.', steps: [`Left: ${A.filter((x, i) => !A.some((y, j) => j !== i && y[0] <= x[0] && y[1] <= x[1] && (y[0] < x[0] || y[1] < x[1]))).map(x => `(${x.join(', ')})`).join(', ')}`, `Crossed out: ${dom}`] }; } },
    /* Part 5: 19-22 */
    { s: 'Fill the best one first', make: r => { const c = [r.int(20, 29), r.int(30, 39), r.int(40, 49)], k = [r.int(2, 6) * 1000, r.int(2, 6) * 1000, 20000], D = r.int(9, 16) * 1000, x = [Math.min(k[0], D), 0, 0]; x[1] = Math.min(k[1], D - x[0]); x[2] = D - x[0] - x[1]; const v = sum(x.map((q, i) => q * c[i])) / 1000; return { q: `You need ${fmt(D)} pieces. Seller 1 costs ${c[0]} and can deliver ${fmt(k[0])}, seller 2 costs ${c[1]} and can deliver ${fmt(k[1])}, seller 3 costs ${c[2]} without a limit. What is the lowest bill, in thousand?`, num: v, tol: .01, hint: 'Take the cheapest one until his limit, then the next.', steps: [x.map((q, i) => `${fmt(q)} at ${c[i]}`).join(', '), `${fmt(v)} thousand`] }; } },
    { s: 'Just below the step', make: r => { const p = r.int(20, 60), d = r.int(2, 10), S = r.int(2, 9) * 1000, x = S * (1 - d / 100); return { q: `Up to ${fmt(S - 1)} pieces cost ${p} each. From ${fmt(S)} on, all pieces are ${d}% cheaper. From how many pieces on is it better to order ${fmt(S)}?`, num: x, tol: 1, hint: 'When does the bill at the old price reach the bill for the step?', steps: [`Bill at the step: $${S} \\cdot ${plain(p * (1 - d / 100), 2)} = ${fmt(S * p * (1 - d / 100)).replace(/,/g, '{,}')}$`, `Divided by ${p}: ${fmt(x)} pieces`] }; } },
    { s: 'Is the discount worth it?', make: r => { const a = r.int(30, 40), b = a + r.int(1, 4), e = r.int(1, 6) / 2, S = r.int(3, 6) * 5000, now = S - r.int(1, 4) * 1000, v = now * b - (S * (b - e) - (S - now) * a); return { q: `Seller 1 costs ${a}, seller 2 costs ${b}. You buy ${fmt(now)} pieces from seller 2 and the rest from seller 1. Seller 2 offers ${fmt(e, 1)} less for all pieces from ${fmt(S)} on. You would move ${fmt(S - now)} pieces to him. How much do you save? (Negative: you lose.)`, num: v, tol: 1, hint: 'Compare only the pieces that change their price or their seller.', steps: [`${fmt(now)} pieces become ${fmt(e, 1)} cheaper: ${fmt(now * e)}`, `${fmt(S - now)} pieces cost ${fmt(b - e, 1)} and not ${a}: ${fmt((S - now) * (a - b + e))}`, `Together ${fmt(v)}`] }; } },
    { s: 'How much must he improve?', make: r => { const c = r.int(300, 400) / 10, g = r.int(2, 11) / 10, bd = r.int(10, 30) * 10, d = r.int(12, 40) / 10, x = d - g / bd * 100; return { q: `The last piece that you buy costs ${fmt(c, 1)} in total. A seller lost with ${fmt(c + g, 1)}. ${fmt(d, 1)}% of his pieces are bad, and each costs you ${bd}. To which share (in %) must it fall, so that he reaches ${fmt(c, 1)} without a lower price?`, num: x, tol: .02, hint: `He must save ${fmt(g, 1)} per piece.`, steps: [`One percent less saves ${fmt(bd / 100, 1)}`, `$${plain(d, 1)} - ${plain(g, 1)} / ${plain(bd / 100, 1)} = ${fmt(x, 2)}\\%$`] }; } },
    /* Part 6: 23-27 */
    { s: 'One company or two?', make: r => { const c = r.int(1, 10) * 4, M = 100 + r.int(0, 5) * 20, one = ((M - c) / 2) ** 2, two = 3 / 4 * one, k = r.int(0, 1); return { q: `At the price $p$, customers buy $${M} - p$ pieces. A piece costs ${c}. ${k ? 'Factory and shop are two companies, and each takes the best margin for itself. How much do they earn together?' : 'Factory and shop belong together. What is the largest profit?'}`, num: k ? two : one, tol: .01, hint: k ? 'The factory takes the middle, and then the shop takes the middle between this price and the top.' : 'The best price is in the middle between the cost and the price at which nobody buys.', steps: k ? [`Factory price: ${(M + c) / 2}, shop price: ${fmt((M + (M + c) / 2) / 2, 1)}`, `Pieces: ${fmt((M - c) / 4, 1)}`, `Together ${fmt(two)}`] : [`Price ${(M + c) / 2}, pieces ${(M - c) / 2}`, `$${(M - c) / 2}^2 = ${fmt(one).replace(/,/g, '{,}')}$`] }; } },
    { s: 'The ratio of the shop', make: r => { const p = r.int(10, 20) * 10, w = Math.round(p * r.int(5, 8) / 100) * 10, b = Math.round(w * r.int(2, 8) / 100) * 10, v = (p - w) / (p - b); return { q: `The shop buys for ${w}, sells for ${p} and gets ${b} for each piece that it returns. What is its critical ratio?`, num: v, tol: .005, hint: '$C_u = p - w$ and $C_o = w - b$', steps: [`$\\frac{${p - w}}{${p - w} + ${w - b}} = ${fmt(v, 3)}$`] }; } },
    { s: 'The price to give back', make: r => { const l = r.int(4, 8) / 10, c = r.int(3, 6) * 10, p = c + r.int(5, 12) * 10, s = r.int(0, 2) * 10, k = r.int(0, 1), w = p - l * (p - c), b = p - l * (p - s); return { q: `Price in the shop ${p}, cost of the factory ${c}, rest value ${s}. The shop shall get ${fmt(l * 100)}% of the common profit. ${k ? 'For how much does the factory take a piece back?' : 'What does the factory ask for a piece?'}`, num: k ? b : w, tol: .01, hint: k ? '$p - b = \\lambda (p - s)$' : '$p - w = \\lambda (p - c)$', steps: [k ? `$b = ${p} - ${plain(l, 1)} \\cdot ${p - s} = ${fmt(b, 1)}$` : `$w = ${p} - ${plain(l, 1)} \\cdot ${p - c} = ${fmt(w, 1)}$`] }; } },
    { s: 'Are both happy?', make: r => { const o = [r.int(20, 60) * 10, r.int(10, 40) * 10], T = o[0] + o[1] + r.int(2, 15) * 10, k = r.int(0, 1); return { q: `Before the contract, the shop earned ${o[0]} and the factory ${o[1]}. With the contract, both together earn ${T}, and the shop gets the share $\\lambda$. What is the ${k ? 'largest' : 'smallest'} $\\lambda$ (in %) at which nobody loses?`, num: 100 * (k ? 1 - o[1] / T : o[0] / T), tol: .1, hint: k ? 'The factory must get at least what it had.' : 'The shop must get at least what it had.', steps: [k ? `$1 - \\frac{${o[1]}}{${T}} = ${fmt(100 * (1 - o[1] / T), 1)}\\%$` : `$\\frac{${o[0]}}{${T}} = ${fmt(100 * o[0] / T, 1)}\\%$`] }; } },
    { s: 'How often must it be rented?', make: r => { const w = r.int(20, 80), v = r.int(2, 6), s = r.pick([100, 60, 50, 40]); return { q: `A film costs the shop ${w} dollars. Each rental brings ${v} dollars, and the shop keeps ${s}% of it. After how many rentals has it earned the price of the film?`, num: Math.ceil(w / (v * s / 100) - 1e-9), tol: .01, hint: 'Whole rentals, so round up.', steps: [`One rental brings the shop ${fmt(v * s / 100, 2)}`, `$${w} / ${plain(v * s / 100, 2)} = ${fmt(w / (v * s / 100), 1)}$`] }; } },
    /* Part 7: 28-31 */
    { s: 'What does hope cost?', make: r => { const f = r.int(5, 50) / 10, D = r.int(2, 20) * 100, c = r.int(2, 20) * 10; return { q: `A supplier does not deliver in ${fmt(f, 1)}% of the time. You need ${fmt(D)} pieces a week, and a missing one costs ${c}. What do you lose per week on average?`, num: f / 100 * D * c, tol: .5, hint: 'Share of the time times pieces times cost.', steps: [`$${plain(f / 100, 3)} \\cdot ${D} \\cdot ${c} = ${fmt(f / 100 * D * c).replace(/,/g, '{,}')}$`] }; } },
    { s: 'What is left after the stock?', make: r => { const L = r.int(5, 40) * 100, m = r.pick([2, 3, 4, 5, 8, 10, 20]), k = r.int(1, 8); return { q: `Without stock you lose ${fmt(L)} a week. A stop lasts ${m} weeks on average and has no memory. How much of the loss is left with a stock for ${k} week${k > 1 ? 's' : ''}?`, num: L * (1 - 1 / m) ** k, tol: 1, hint: `Each week of stock leaves the part $1 - \\frac{1}{${m}}$.`, steps: [`$${L} \\cdot ${plain(1 - 1 / m, 3)}^{${k}} = ${fmt(L * (1 - 1 / m) ** k).replace(/,/g, '{,}')}$`] }; } },
    { s: 'One more week of stock?', make: r => { const L = r.int(8, 40) * 100, m = r.pick([2, 3, 4, 5, 10, 20]), k = r.int(0, 5), h = r.int(5, 40) * 10, g = L * (1 - 1 / m) ** k / m; return { q: `With ${k} week${k === 1 ? '' : 's'} of stock, a loss of ${fmt(L * (1 - 1 / m) ** k)} a week is left. Stops last ${m} weeks on average. One more week of stock costs ${h} a week. How much do you win or lose with it?`, num: Math.round(L * (1 - 1 / m) ** k) / m - h, tol: 1, hint: 'The next week takes away the part $\\frac1m$ of the loss.', steps: [`Saved: ${fmt(g)}`, `Minus ${h}: ${fmt(Math.round(L * (1 - 1 / m) ** k) / m - h)}`] }; } },
    { s: 'The awake second supplier', make: r => { const D = r.int(5, 20) * 100, s = r.int(1, 4) * 10, e = r.int(5, 30) / 10, f = r.int(1, 5), c = r.int(4, 15) * 10, miss = Math.max(0, 1 - 2 * s / 100), v = s / 100 * D * e + f / 100 * miss * D * c; return { q: `You need ${fmt(D)} a week. A second supplier always gets ${s}% and costs ${fmt(e, 1)} more per piece. If the first one stops (${f}% of the time), the second can double. A missing piece costs ${c}. What does this plan cost per week?`, num: v, tol: 1, hint: 'The higher price for his share, plus what is still missing in bad weeks.', steps: [`Higher price: $${plain(s / 100, 1)} \\cdot ${D} \\cdot ${plain(e, 1)} = ${fmt(s / 100 * D * e).replace(/,/g, '{,}')}$`, `In a bad week ${fmt(miss * 100)}% are missing: $${plain(f / 100, 2)} \\cdot ${plain(miss, 1)} \\cdot ${D} \\cdot ${c} = ${fmt(f / 100 * miss * D * c).replace(/,/g, '{,}')}$`, `Together ${fmt(v)}`] }; } }],
  quiz: [
    { q: 'A part costs 14 for material and 21 for machines and people who are there and not busy. Somebody offers it for 25. What do you do?', opts: [['Make it, because only the 14 are new costs', 'The rest is paid in any case.'], ['Buy it, because 25 is less than 35', 'You would pay 25 to save 14.'], ['Buy it, because the seller is a specialist', 'Perhaps next year, when your machines are full.']] },
    { q: 'A pair of slides costs 28, the way 2, and 3% are bad at 100 each. All other parts together are 1. What is the total cost?', num: 34, tol: .01, hint: 'Add all parts.', why: '28 + 2 + 3 + 1 = 34' },
    { q: 'Why did the seller with the lowest price lose?', opts: [['His bad pairs, his long way and his uncertain dates cost more than the price saved', 'All of these were in the offer, only not in the price.'], ['His price was not honest', 'It was correct, but it was only one of seven parts.'], ['He could not deliver enough', 'He could deliver more than the others.']] },
    { q: 'What explains the lower prices of the medicine best?', opts: [['More makers could deliver, and everybody could see the prices', 'A second offer is the strongest tool of a buyer.'], ['The orders were large', 'In most medicines, size and price had no connection.'], ['The American government is a strong buyer', 'It was also there in 2006, when the price was 17 dollars.']] },
    { q: 'A supplier has delivered 30 times without a mistake. With 95% confidence, his error rate is below which percentage? (Rule of three)', num: 10, tol: .6, hint: '3/n', why: '3/30 = 10%' },
    { q: 'Maker A has more late deliveries than C over ten years, but not in the last two. What is the reason?', opts: [['Most deliveries of A were in the difficult years', 'So the average compares different times and not different makers.'], ['C has cheated', 'Nothing in the data says so.'], ['A is smaller than C', 'A was the largest of the five.']] },
    { q: 'Almost all deliveries come exactly on the promised day. What is the best next question?', opts: [['Was the promised day changed on the way?', 'Then "on time" means only that the last promise was kept.'], ['Can we get a discount for early deliveries?', 'First understand the number.'], ['Are the workers paid well?', 'A good question, but not about this number.']] },
    { q: 'A scoring table takes 0 points for the worst offer and 1 for the best. What is dangerous about it?', opts: [['A new bad offer can change the winner', 'It makes the scale longer, and all points move.'], ['Nobody can get more than 1 point', 'This is only a unit.'], ['The price always wins', 'It depends on the weights.']] },
    { q: 'A seller gives a lower price for all pieces from 10,000 on. You need 9,800. The price is 50 and falls to 48. How much do you save if you order 10,000?', num: 10000, tol: .5, hint: 'Compare the two bills.', why: '9,800 · 50 = 490,000 and 10,000 · 48 = 480,000' },
    { q: 'What is double marginalization?', opts: [['Two companies each add a margin, and together they earn less than one company would', 'The customer pays more, and fewer pieces are sold.'], ['A shop asks twice the price of the factory', 'The size of the margin is not the point.'], ['The factory sells to two shops', 'It happens with a single shop.']] },
    { q: 'In a good buyback contract the shop always gets 70% of the common profit. Why does it then order the right amount?', opts: [['Because 70% of the largest cake is also the largest piece for the shop', 'Its own interest and the common interest point in the same direction.'], ['Because it pays less than before', 'Often it pays more per piece.'], ['Because the factory decides the amount', 'The shop decides alone.']] },
    { q: 'A supplier stops rarely, but then for half a year. What helps?', opts: [['A second source that is really used', 'Stock for half a year is too expensive.'], ['Two more weeks of stock', 'They would change almost nothing.'], ['A penalty in the contract', 'It brings money, but no goods.']] },
    { q: 'Stops last 4 weeks on average. Without stock you lose 1,600 a week. What is left with one week of stock?', num: 1200, tol: .5, hint: 'Each week leaves $1 - \\frac{1}{4}$.', why: '1,600 · 0.75 = 1,200' }],
  handoff: ['r4', 'Several times in this lesson you had to say yes or no: work with this seller or not, take the discount or not. Half a yes does not exist. The solver found these answers, but how? It cannot walk from corner to corner any more. R4 opens this machine.'],
  figs: {
    tco(b) { figure(b, 'What does a pair really cost?', 'Seven parts for each seller. Change what is uncertain in your own house.'); let bad = 120, hold = 25; const PART = [['price', 'Price', 'navy'], ['freight', 'Way, duty', 'blue'], ['order', 'Orders', 'soft'], ['stock', 'Stock and way', 'teal'], ['bad', 'Bad pairs', 'hot']], host = el('<div></div>'), say = el('<p class="say" role="status"></p>'), go = () => { const T = NAMES.map(n => { const t = tco(SELL[n], { bad, hold: hold / 100 }); return { n, t: { ...t, stock: t.lot + t.safety + t.way }, a: all(t) }; }).sort((x, y) => x.a - y.a), lo = 24, hi = 44; host.innerHTML = T.map(({ n, t, a }) => { let left = 0; return `<div style="display:grid;grid-template-columns:62px 1fr 52px;gap:10px;align-items:center;margin:9px 0;font-size:15px"><span>${n}</span><span style="display:flex;height:26px;border-radius:8px;overflow:hidden;background:var(--line)">${PART.map(([k, , c]) => { const v = k === 'price' ? t[k] - lo : t[k]; return `<u title="${fmt(t[k], 2)}" style="display:block;height:100%;width:${Math.max(0, v) / (hi - lo) * 100}%;background:var(--${c})"></u>`; }).join('')}</span><b>${fmt(a, 2)}</b></div>`; }).join('') + '<p class="soft" style="font-size:14px;margin:4px 0 0">The bars begin at 24, so that the differences can be seen.</p>'; say.innerHTML = `Best: <b>${T[0].n}</b> with ${fmt(T[0].a, 2)}. Last: ${T.at(-1).n} with ${fmt(T.at(-1).a, 2)}. ${T[0].n === 'Far' ? 'Now the lowest price wins. Is a bad pair really so cheap?' : ''}`; }; b.append(host, legend(PART.map(([, n, c]) => [n, `var(--${c})`])), say); controls(b, range('A bad pair costs', { min: 0, max: 250, step: 10, value: bad }, v => { bad = v; go(); }), range('Stock, % a year', { min: 5, max: 50, value: hold }, v => { hold = v; go(); })); go(); },
    fall(b) { figure(b, 'One pack of Efavirenz', 'Mean price of the year, weighted by the packs. The number in the circle: how many of the five makers sold it that year.'); plot(b, 290, w => { const f = frame(w, 290, [2005.5, 2015.6, w > 500 ? EFV.map(e => e.y) : [2006, 2009, 2012, 2015], '', v => String(v)], [0, 18, [0, 5, 10, 15], 'dollars', v => '$' + v], 42); return f.grid + `<path d="${EFV.map((e, i) => (i ? 'L' : 'M') + f.X(e.y) + ' ' + f.Y(e.p)).join('')}" fill="none" stroke="var(--teal)" stroke-width="3"/>` + EFV.map(e => `<circle cx="${f.X(e.y)}" cy="${f.Y(e.p)}" r="12" fill="var(--teal)"/><text x="${f.X(e.y)}" y="${f.Y(e.p) + 4.5}" text-anchor="middle" font-size="13" font-weight="700" style="fill:var(--bg)">${e.m}</text>${(w > 500 ? e.y % 3 === 0 || e.y === 2006 : e.y === 2006 || e.y === 2009) ? `<text x="${f.X(e.y) + 16}" y="${f.Y(e.p) - 8}" font-size="13" style="fill:var(--ink)">$${fmt(e.p, 2)}</text>` : ''}`).join(''); }, 'The price falls from about 17 dollars in 2006 to about 3.20 in 2013', true); },
    late(b) { figure(b, 'Late deliveries, year by year', 'Share of the deliveries of a year that came after the promised day. The size of a circle shows the number of deliveries.'); let m = 'A'; const COL = { A: 'hot', B: 'teal', C: 'navy', D: 'blue', E: 'soft' }, say = el('<p class="say" role="status"></p>'), Y = Array.from({ length: 10 }, (_, i) => 2006 + i), draw = plot(b, 280, w => { const f = frame(w, 280, [2005.5, 2015.5, w > 500 ? Y : [2006, 2009, 2012, 2015], '', v => String(v)], [0, .5, [0, .1, .2, .3, .4, .5], 'late', v => pc(v)], 46), row = (k, on) => { const D = Y.map(y => ({ y, ...rate(k, y, y) })).filter(d => d.n); return `<g opacity="${on ? 1 : .2}"><path d="${D.map((d, i) => (i ? 'L' : 'M') + f.X(d.y) + ' ' + f.Y(d.p)).join('')}" fill="none" stroke="var(--${COL[k]})" stroke-width="2.500"/>${D.map(d => `<circle cx="${f.X(d.y)}" cy="${f.Y(d.p)}" r="${3 + root(d.n) * .9}" fill="var(--${COL[k]})"/>`).join('')}</g>`; }; return f.grid + MAK.filter(k => k !== m).map(k => row(k, false)).join('') + row(m, true); }, 'Lines for five makers. A and D rise in 2010 and 2011 and fall to zero later', true), go = () => { draw(); const r = rate(m), q = rate(m, 2014), z = rate(m, 2010, 2011); say.innerHTML = `Maker <b>${m}</b>: ${pc(r.p, 1)} late in ten years, ${z.n ? pc(z.p) : 'no deliveries'} in 2010 and 2011 (${z.k} of ${z.n}), <b>${pc(q.p, 1)}</b> since 2014 (${q.k} of ${q.n}).`; }; b.append(say); controls(b, seg('Maker', MAK.map(k => [k, 'Maker ' + k]), 'A', v => { m = v; go(); })); go(); },
    weights(b) { figure(b, 'Who wins?', 'Move the weight of the price. Quality and delivery share the rest equally.'); let w = 40; const P = { Near: [4, 9, 10], Island: [7, 9, 6], Far: [10, 4, 2] }, COL = { Near: 'navy', Island: 'teal', Far: 'hot' }, at = (n, v) => P[n][0] * v / 100 + (P[n][1] + P[n][2]) * (100 - v) / 200, say = el('<p class="say" role="status"></p>'), draw = plot(b, 260, W => { const f = frame(W, 260, [0, 100, [0, 25, 50, 75, 100], 'weight of the price, %'], [0, 10, [0, 2, 4, 6, 8, 10], 'points'], 36); return f.grid + Object.keys(P).map(n => `<path d="M${f.X(0)} ${f.Y(at(n, 0))}L${f.X(100)} ${f.Y(at(n, 100))}" stroke="var(--${COL[n]})" stroke-width="2.500"/>`).join('') + `<path data-k="v" d="M${f.X(w)} ${f.Y(0)}V${f.Y(10)}" stroke="var(--ink)" stroke-dasharray="4 4"/>` + Object.keys(P).map(n => `<circle data-k="${n}" cx="${f.X(w)}" cy="${f.Y(at(n, w))}" r="6" fill="var(--${COL[n]})"/>`).join(''); }, 'Three lines. Near falls, Far rises, Island is nearly flat'), go = () => { draw(); const L = Object.keys(P).map(n => [n, at(n, w)]).sort((x, y) => y[1] - x[1]); say.innerHTML = Math.abs(L[0][1] - L[1][1]) < .05 ? `<b>${L[0][0]} and ${L[1][0]}</b> have the same sum, ${fmt(L[0][1], 1)}.` : `<b>${L[0][0]}</b> wins with ${fmt(L[0][1], 1)}, then ${L[1][0]} ${fmt(L[1][1], 1)} and ${L[2][0]} ${fmt(L[2][1], 1)}.`; }; b.append(legend(Object.keys(P).map(n => [n, `var(--${COL[n]})`])), say); controls(b, range('Weight of the price, %', { min: 0, max: 100, step: 5, value: w }, v => { w = v; go(); })); go(); },
    tier(b) { figure(b, 'The bill of Coast', 'Total cost for a year, with 0.5 less per pair from 30,000 pairs on. The dashed line: the same pairs from Island.'); let q = 29000; const c = COST.Coast, bill = x => x * (x >= 30000 ? c - .5 : c) / 1000, isl = x => x * COST.Island / 1000, say = el('<p class="say" role="status"></p>'), draw = plot(b, 270, w => { const f = frame(w, 270, [28000, 32000, [28000, 29000, 30000, 31000, 32000], 'pairs a year'], [950, 1100, [950, 1000, 1050, 1100], 'million VND'], 50); return f.grid + `<path d="M${f.X(28000)} ${f.Y(isl(28000))}L${f.X(32000)} ${f.Y(isl(32000))}" stroke="var(--teal)" stroke-width="2" stroke-dasharray="6 5"/><path d="M${f.X(28000)} ${f.Y(bill(28000))}L${f.X(30000)} ${f.Y(30000 * c / 1000)}" stroke="var(--navy)" stroke-width="3"/><path d="M${f.X(30000)} ${f.Y(bill(30000))}L${f.X(32000)} ${f.Y(bill(32000))}" stroke="var(--navy)" stroke-width="3"/><path d="M${f.X(30000)} ${f.Y(30000 * c / 1000)}V${f.Y(bill(30000))}" stroke="var(--navy)" stroke-dasharray="3 4"/><circle data-k="p" cx="${f.X(q)}" cy="${f.Y(bill(q))}" r="7" fill="var(--hot)"/>`; }, 'A rising line with a small step down at 30,000 pairs'), go = () => { draw(); const b30 = bill(30000); say.innerHTML = `${fmt(q)} pairs cost <b>${fmt(bill(q), 1)} million</b>. ${q < 30000 && bill(q) > b30 ? `<b class="warn">30,000 pairs would cost only ${fmt(b30, 1)}.</b>` : q < 30000 ? 'No discount yet.' : 'All pairs have the lower price.'}`; }; b.append(say); controls(b, range('Pairs from Coast', { min: 28000, max: 32000, step: 50, value: q, show: v => fmt(v) }, v => { q = v; go(); })); go(); },
    margins(b) { figure(b, 'The lamp in two hands', 'The factory chooses its price. The shop answers with the price that is best for itself.'); let w = 60; const host = el('<div></div>'), say = el('<p class="say" role="status"></p>'), go = () => { const p = (100 + w) / 2, q = 100 - p, F = (w - 20) * q, S = (p - w) * q; host.innerHTML = `<div style="display:flex;height:40px;border-radius:10px;overflow:hidden;background:var(--line);font-size:14px;font-weight:600"><u style="display:grid;place-items:center;text-decoration:none;width:${F / 16}%;background:var(--navy);color:var(--bg)">${F > 180 ? 'Factory ' + fmt(F) : ''}</u><u style="display:grid;place-items:center;text-decoration:none;width:${S / 16}%;background:var(--teal);color:var(--bg)">${S > 180 ? 'Shop ' + fmt(S) : ''}</u></div><p class="soft" style="font-size:14px;margin:6px 0 0">The whole bar is 1,600, what one company would earn.</p>`; say.innerHTML = `The shop asks <b>${fmt(p, 1)}</b> and sells ${fmt(q, 1)} lamps. Factory ${fmt(F)}, shop ${fmt(S)}, together <b>${fmt(F + S)}</b>. ${w === 60 ? 'This is the best price for the factory.' : w === 20 ? 'Everything is earned, but the factory gets nothing.' : ''}`; }; b.append(host, say); controls(b, range('Price of the factory', { min: 20, max: 100, step: 2, value: w }, v => { w = v; go(); })); go(); },
    window(b) { figure(b, 'Cut the cake', 'Each λ gives the same large cake. It only decides who gets how much. In the red band, both have more than before the contract.'); let l = 68.5; const T = D2.chain, host = el('<div></div>'), say = el('<p class="say" role="status"></p>'), go = () => { const s = l / 100 * T, f = T - s, okS = s >= D0.shop - 1, okF = f >= D0.factory - 1; host.innerHTML = `<div style="position:relative;display:flex;height:40px;border-radius:10px;overflow:hidden;font-size:14px;font-weight:600"><u style="display:grid;place-items:center;text-decoration:none;width:${l}%;background:var(--teal);color:var(--bg)">${fmt(s)}</u><u style="display:grid;place-items:center;text-decoration:none;flex:1;background:var(--navy);color:var(--bg)">${fmt(f)}</u><u style="position:absolute;top:0;bottom:0;left:${D0.shop / T * 100}%;width:${(1 - (D0.shop + D0.factory) / T) * 100}%;background:var(--hot);opacity:.55"></u></div><p class="soft" style="font-size:14px;margin:6px 0 0">Red: the gain of the contract, ${fmt(T - D0.chain)}.</p>`; say.innerHTML = `λ = ${fmt(l / 100, 3)}: price ${fmt(P_ - l / 100 * (P_ - C_))}, back for ${fmt(P_ - l / 100 * (P_ - S_))}. ${okS && okF ? '<b>Both earn more than before.</b>' : okF ? 'The shop will say no.' : 'The factory will say no.'}`; }; b.append(host, legend([['Shop', 'var(--teal)'], ['Factory', 'var(--navy)']]), say); controls(b, range('Share of the shop, %', { min: 50, max: 90, step: .5, value: l, show: v => fmt(v, 1) }, v => { l = v; go(); })); go(); },
    map(b) { figure(b, 'Four medicines', 'How long does a stop last, and how much of the time is the supplier away? Each field shows the cheapest plan.'); let m = 6, f = 2; const PL = [['nothing', 'Hope', 'soft'], ['stock', 'Stock', 'teal'], ['two', 'Two suppliers', 'navy'], ['safe', 'Safe', 'hot']], M = [1.5, 2, 3, 4, 6, 8, 10, 13, 18, 26, 36, 52], F_ = [.2, .5, 1, 1.5, 2, 2.5, 3, 4, 5, 6], win = (ff, mm) => { const s = stop(ff / 100, mm); return PL.reduce((a, p) => s[p[0]] < s[a[0]] ? p : a, PL[0]); }, G = F_.map(ff => M.map(mm => win(ff, mm))), say = el('<p class="say" role="status"></p>'), draw = plot(b, 320, w => { const L = 46, cw = (w - L - 8) / M.length, ch = 258 / F_.length; return F_.map((ff, i) => M.map((mm, j) => `<rect x="${L + j * cw + 1}" y="${8 + (F_.length - 1 - i) * ch + 1}" width="${cw - 2}" height="${ch - 2}" rx="4" fill="var(--${G[i][j][2]})" opacity="${m === mm && f === ff ? 1 : .55}"/>`).join('')).join('') + F_.map((ff, i) => i % 2 === 0 || w > 500 ? `<text x="${L - 6}" y="${8 + (F_.length - 1 - i) * ch + ch / 2 + 4}" text-anchor="end" font-size="12.500" style="fill:var(--soft)">${fmt(ff, ff % 1 ? 1 : 0)}%</text>` : '').join('') + M.map((mm, j) => w > 500 || j % 2 ? `<text x="${L + j * cw + cw / 2}" y="${282}" text-anchor="middle" font-size="12.500" style="fill:var(--soft)">${fmt(mm, mm % 1 ? 1 : 0)}</text>` : '').join('') + `<text x="${w - 8}" y="304" text-anchor="end" font-size="13" style="fill:var(--soft)">mean length of a stop, weeks</text><rect data-k="sel" x="${L + M.indexOf(m) * cw}" y="${8 + (F_.length - 1 - F_.indexOf(f)) * ch}" width="${cw}" height="${ch}" rx="5" fill="none" stroke="var(--ink)" stroke-width="3"/>`; }, 'A map: stock for short stops, two suppliers for long ones, hope if stops are very rare', true), go = () => { draw(); const s = stop(f / 100, m), p = win(f, m); say.innerHTML = `Away ${fmt(f, f % 1 ? 1 : 0)}% of the time, ${fmt(m, m % 1 ? 1 : 0)} weeks each: hope ${fmt(s.nothing)}, stock ${fmt(s.stock)} (${s.k} weeks), two ${fmt(s.two)}, safe ${fmt(s.safe)}. Best: <b>${p[1]}</b>.`; }; b.append(legend(PL.map(([, n, c]) => [n, `var(--${c})`])), say); controls(b, range('Length of a stop, weeks', { min: 0, max: M.length - 1, value: M.indexOf(m), show: v => fmt(M[v], M[v] % 1 ? 1 : 0) }, v => { m = M[v]; go(); }), range('Away, % of the time', { min: 0, max: F_.length - 1, value: F_.indexOf(f), show: v => fmt(F_[v], F_[v] % 1 ? 1 : 0) }, v => { f = F_[v]; go(); })); go(); } } }; }
