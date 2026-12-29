/* S16: distribution and returns. The lamp importer is the one of S7 (720 lamps a week). The returns are real (data/s16-returns.js, made from the shop data of source `ret`).
   HOLD_: results of a simulation of 6,000 ships for each point (the same model as in the fifth program). */
{ const R = String.raw, { sum } = Stat, root = Math.sqrt,
  cdf = z => { if (z < -8) return 0; if (z > 8) return 1; let s = z, t = z; for (let i = 3; i < 200; i += 2) { t *= z * z / i; s += t; } return .5 + s * Math.exp(-z * z / 2) / root(2 * Math.PI); }, IMP = 'import numpy as np\nimport pandas as pd\n',
  plain = (x, d = 0) => fmt(x, d).replace(/,/g, '').replace('−', '-'), pc = (x, d = 0) => fmt(x * 100, d) + '%',
  tab = (h, rows) => `<div class="scroll"><table><thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,
  code = s => `<pre class="ex"><code>${s}</code></pre>`,
  /* five regions: forecast for 8 weeks (Tet in week 6), stock, on the road (arrives in week 1), safety stock, weeks on the road */
  REG = [['HCMC', [260, 260, 260, 260, 300, 420, 260, 200], 640, 0, 130, 1], ['Hanoi', [200, 200, 200, 200, 260, 340, 180, 160], 500, 200, 160, 2], ['Da Nang', [90, 90, 90, 90, 90, 140, 90, 60], 150, 100, 60, 1], ['Can Tho', [100, 100, 100, 100, 120, 160, 100, 80], 340, 0, 60, 1], ['Hai Phong', [70, 70, 70, 70, 90, 120, 60, 50], 230, 0, 60, 2]], PALLET = 20,
  drp = (d, st, road, ss, L, q = PALLET) => { const need = Array(d.length).fill(0), send = Array(d.length).fill(0), end = []; let s = st, late = 0; d.forEach((x, w) => { if (!w) s += road; s -= x; if (s < ss) { const k = Math.ceil((ss - s) / q) * q; need[w] = k; s += k; if (w - L >= 0) send[w - L] += k; else late += k; } end.push(s); }); return { need, send, end, late }; },
  /* the central warehouse: stock now, a ship in week 3 */
  CEN = { stock: 1400, ship: [0, 0, 2400, 0, 0, 0, 0, 0], ss: 200, L: 4, lot: 1200 },
  central = need => { let s = CEN.stock; const end = [], order = Array(8).fill(0), arrive = Array(8).fill(0); need.forEach((x, w) => { s += CEN.ship[w] - x; if (s < CEN.ss) { const k = Math.ceil((CEN.ss - s) / CEN.lot) * CEN.lot; arrive[w] = k; s += k; order[Math.max(0, w - CEN.L)] += k; } end.push(s); }); return { end, order, arrive }; },
  net = (extra = 0) => { const T = REG.map(([, d, s, r, ss, L], i) => drp(i === 1 ? d.map((x, w) => x + (w === 5 ? extra : 0)) : d, s, r, ss, L)), need = Array.from({ length: 8 }, (_, w) => sum(T.map(t => t.send[w]))); return { T, need, c: central(need) }; },
  HOLD_ = [[1, 19.53, 0], [1.25, 9.67, 1], [1.5, 4.18, 3], [1.75, 1.7, 7], [2, .82, 12], [2.5, .58, 24], [3, .69, 37], [4, .93, 62], [6, 1.21, 100]],
  /* fair shares: need for the four weeks until the next ship, its error, stock now */
  FAIR = [['HCMC', 1040, 130, 420], ['Hanoi', 800, 240, 60], ['Da Nang', 360, 60, 250], ['Can Tho', 400, 150, 310], ['Hai Phong', 280, 50, 20]],
  phi = z => Math.exp(-z * z / 2) / root(2 * Math.PI), miss = (x, m, s) => s * (phi((x - m) / s) - (x - m) / s * (1 - cdf((x - m) / s))),
  share = (A, rule) => { const T = A + sum(FAIR.map(f => f[3])), M = sum(FAIR.map(f => f[1])); if (rule === 'chance') { let P = FAIR.map((_, i) => i), x = FAIR.map(() => 0); for (;;) { const left = A + sum(P.map(i => FAIR[i][3])), z = (left - sum(P.map(i => FAIR[i][1]))) / sum(P.map(i => FAIR[i][2])), bad = P.filter(i => FAIR[i][1] + z * FAIR[i][2] < FAIR[i][3]); if (!bad.length) { P.forEach(i => x[i] = FAIR[i][1] + z * FAIR[i][2] - FAIR[i][3]); return x; } P = P.filter(i => !bad.includes(i)); } } if (rule === 'size') return FAIR.map(f => A * f[1] / M); const x = FAIR.map(() => 0); let c = A; [0, 1, 2, 4, 3].forEach(i => { const f = FAIR[i], w = Math.min(c, Math.max(0, f[1] + 1.645 * f[2] - f[3])); x[i] = w; c -= w; }); return x; },
  lost = x => sum(FAIR.map((f, i) => miss(f[3] + x[i], f[1], f[2]))),
  /* real returns: share of the returned lines that came back in week 1, 2, ... after the sale (last: all later weeks) */
  BACK = Returned.length ? Array.from({ length: 10 }, (_, w) => Returned.filter(r => Math.min(9, Math.floor(r[1] / 7)) === w).length / Returned.length) : [], early = d => Returned.filter(r => r[1] <= d).length / Returned.length,
  /* what happens to returned computers: share, part of the value that can be saved (Figure 2 of `bla`) */
  WAY = [['Like new', .2, .95], ['Small repair', .1, .75], ['Real repair', .45, .55], ['Parts', .1, .2], ['Scrap', .15, 0]], melt = (T, door, l) => WAY.map(([, s, f], i) => 1000 * s * f * Math.pow(1 - l, i === 0 && door ? 1 : T)),
  /* coats with returns */
  CO = { p: 1500, c: 700, s: 600, cr: 60, r: .35, k: .7, m: 800, sd: 200 }, VAL = ((1 - CO.r) * CO.p + CO.r * (1 - CO.k) * CO.s - CO.r * CO.cr) / (1 - CO.r * CO.k);
Lessons.s16 = {
  code: 'S16', title: 'Distribution and returns', cpim: 8,
  lead: 'There are enough lamps in the country, and a customer in Da Nang cannot buy one. This lesson is about goods on their way to people: why they stop, who gets them if there are too few, and how long they should wait in the middle. Then we turn round and follow what comes back. For that you get 1,204 real returns.',
  strands: [],
  days: [
    ['The lamp in the wrong city', ['wrong', 'jobs', 'lines', 'drill1'], 60, 'You will find out what a warehouse is really good for, and when it only costs time.'],
    ['One plan for all places', ['alone', 'table', 'sumup', 'drill2'], 70, 'You will plan five regions and one center, and see how a promotion in Hanoi changes what the center must do today.'],
    ['Not enough for everybody', ['rules', 'chance', 'shout', 'drill3'], 70, 'You will share out 2,300 lamps, prove which way is the best, and see why one should not listen to orders.'],
    ['Wait in the middle, or go?', ['hold', 'empty', 'side', 'drill4'], 65, 'You will simulate 24,000 weeks and learn why a good central warehouse is often empty.'],
    ['It comes back', ['back', 'when', 'unseen', 'wave', 'drill5'], 75, 'You will find the pattern of real returns, avoid a trap in the data, and forecast the wave after a sale.'],
    ['A return melts', ['melt', 'door', 'less', 'drill6'], 70, 'You will put a price on each week of waiting, and order fewer coats because some will come back.'],
    ['Boxes in a circle', ['circle', 'empties', 'report', 'drill7'], 65, 'You will calculate how many crates a circle needs, and bring the empty ones home.']],
  sections: [
  /* ================= Part 1 ================= */
  { id: 'wrong', lens: 'sc', title: 'Enough lamps, but not here', html: R`
<p>You know the lamp importer from S7. He has grown. His ship arrives at one central warehouse near Ho Chi Minh City, and from there trucks go to five regional warehouses: HCMC, Hanoi, Da Nang, Can Tho and Hai Phong. Together they sell 720 lamps a week.</p>
<p>On Tuesday a hotel in Da Nang wants 40 lamps. The regional warehouse there has 12, but in Can Tho there are 340. The computer says: "Stock in the country: 3,500 lamps, five weeks." The hotel buys somewhere else.</p>
<p>Nobody has forecast badly, and nobody has ordered too little. Is this just bad luck? Calculate how often it happens. Suppose that each region has a safety stock for a service of 95% per cycle, which sounds good. The chance that all five have enough at the same time is only</p>
$$0.95^5 = 77\%$$
<p>So in nearly every fourth cycle, at least one region has nothing, while the others are full. With 30 regions it would be four cycles of five. Each place alone is well protected, and still the network has a problem somewhere nearly all the time. More places do not only mean more stock. They mean more chances to be wrong.</p>
<div data-ask="0"></div>
<p>The figure "five weeks in the country" adds things that cannot be added. A lamp has a <b>place</b>, and a lamp in the wrong place is, for the hotel, no lamp. In S5 to S8 we decided how much and when. In a distribution network there is a third question, again and again: <b>where to</b>. And it is the hardest one to correct, because a lamp in Can Tho can only get to Da Nang by a second trip. This lesson is about this third question, first on the way to the customer and then on the way back.</p>` },
  { id: 'jobs', lens: 'sc', title: 'Why do goods stop at all?', html: R`
<p>The first idea of the owner is radical. "If the lamps are in the wrong region, why do we have regions? Why do goods stop at all?" It is a very good question. Each stop costs money. A truck is unloaded, the boxes are put away, picked and loaded again. It costs days. And each stop has its own safety stock, as we have just seen.</p>
<p>So a warehouse in the middle must <b>earn</b> its place. What can it do that a road cannot? If you collect the reasons that companies give, they all belong to four jobs:</p>
${tab(['Job', 'What happens', 'What you win'], [['<b>Break</b>', 'A full container comes in, small trucks go out', 'The long way is driven with full loads'], ['<b>Mix</b>', 'Goods from ten suppliers become one delivery', 'The shop unloads one truck and not ten'], ['<b>Wait</b>', 'Goods stay until it is clear who needs them', 'One stock for all: risk pooling (S1, S7)'], ['<b>Finish</b>', 'Label, plug or manual are added at the last moment', 'One neutral product for many countries']])}
<p>The third job and the fourth one are the same idea. In both, a decision is made later, when you know more. A lamp that waits in the middle has not yet decided for a region. A lamp without a plug has not yet decided for a country. The second one has a name, [[postponement::Do the step that makes products different as late as possible, near the customer]], and you met the idea in S1 and S7. The first two jobs are different. They have nothing to do with knowledge. They only make trucks full.</p>
<p>This difference explains a strange building: a warehouse without shelves. In a [[cross-dock::A hall where goods are moved from arriving trucks to leaving trucks within hours, without going into storage]], trucks come in on one side and leave on the other. It does the first two jobs, and it refuses the third. So it only works if you already know on arrival where each box goes. If you do not know it, the boxes stay, and after a month the cross-dock is an ordinary warehouse without shelves.</p>
<p>The table is also a test. Take a warehouse that you know, and ask which of the four jobs it does. If nobody can name one, the warehouse is there only because it has always been there. Then the best improvement is to close it (R6 will calculate this).</p>
<div data-ask="1"></div>` },
  { id: 'lines', lens: 'math', title: 'Count the lines', html: R`
<p>Let us check the first two jobs with numbers. How much can a stop in the middle save? Take ten suppliers and 30 shops. If each supplier drives to each shop, there are $10 \cdot 30 = 300$ lines on the map. With one stop in the middle there are $10 + 30 = 40$. The same goods now use 40 lines, so each truck is seven times as full.</p>
<p>In the figure, begin with 300 kg for each pair of supplier and shop. Read how full the trucks are. Then raise the amount, and find the point at which the middle no longer helps.</p>
<div data-fig="lines"></div>
<p>The rule is simple. With $n$ suppliers and $m$ shops:</p>
$$\text{direct: } n \cdot m \qquad\qquad \text{through the middle: } n + m$$
<p>A product grows much faster than a sum, so the advantage becomes larger with every new supplier and every new shop. This is why the middle was invented by those who have many of both, such as supermarkets and parcel services.</p>
<p>But look at the other side of the slider. If each supplier sends a full truck to each shop anyway, the stop brings nothing. Counting lines is only useful as long as the lines are <b>empty</b>. A full truck does not become cheaper because there are fewer other trucks. Then the stop is only a detour with two more people who touch each box.</p>
<p class="key">A stop in the middle pays if the direct trucks would be nearly empty. The more you sell on one line, the less you need it.</p>
<p>So the right question is not "with or without a center?". It is a question for each product. Most companies do both. The 20 products that sell most go directly in full trucks, and the other 2,000 go through the middle.</p>
<div data-ask="2"></div>` },
  { id: 'drill1', lens: 'math', title: 'Practice: stops and lines', html: '<div data-drills="0-3"></div>' },
  /* ================= Part 2 ================= */
  { id: 'alone', lens: 'sc', title: 'Five good regions, one bad surprise', html: R`
<p>Now you know why goods stop. The next question is who decides when they move on. The natural answer is: the region itself. It knows its customers, and you have taught it in S7 how to work, with a reorder point and then an order for four weeks. Let us do this in all five regions, and let the demand be perfectly quiet, 720 lamps a week. What does the center see?</p>
${tab(['Week', '1', '2', '3', '4', '5', '6', '7', '8'], [['Customers buy', ...Array(8).fill('720')], ['Regions order from the center', '1,080', '1,400', '400', '0', '1,080', '1,400', '400', '0']])}
<p>The customers buy the same every week, but the center sees chaos, with 1,400 in one week and nothing in another. If it calculates a safety stock from this row, as you learned it, it needs a very large one. The formula is correct, but the result is nonsense. The reason is that a safety stock protects against what nobody can know, and here there is nothing random at all. The regions <b>know</b> when they will order. They can see it days before, when the stock comes near the reorder point. They only do not tell anybody.</p>
<p>You have seen this before, in S12: legs of a desk look random as long as nobody asks the desks. The answer was MRP, a table that turns the plan of the desks into the demand for legs. So why not do the same for places? In the 1970s André Martin did it at the medicine company Abbott in Canada. He called it [[DRP::Distribution requirements planning. The table of MRP, used for places and not for parts: the planned deliveries of the regions are the demand of the center]]. {{mrt}}</p>` },
  { id: 'table', lens: 'data', title: 'The table of Hanoi', html: R`
<p>How does a region tell the center what it will need? With a table that looks into the future. Each region has a forecast, now for eight weeks, with the New Year festival Tet in week 6. Take Hanoi. It has 500 lamps, 200 more are on a truck and arrive this week. It wants never less than 160. The truck needs 2 weeks, and lamps travel on pallet layers of 20.</p>
${(() => { const [n, d, s, r, ss, L] = REG[1], t = drp(d, s, r, ss, L); return tab(['Hanoi', ...d.map((_, i) => 'W' + (i + 1))], [['Forecast', ...d], ['Arrives (already on the road)', r, ...Array(7).fill('')], ['Must arrive', ...t.need.map(x => x || '')], ['Stock at the end', ...t.end], ['<b>Must leave the center</b>', ...t.send.map((x, i) => x ? `<b>${x}</b>` : '')]]); })()}
<p>Read week 3, and calculate it yourself. 300 lamps are left from week 2, and 200 will be sold. 100 would be left, but 160 is the minimum. So 60 must arrive in week 3, and because the truck needs 2 weeks, they must <b>leave in week 1</b>. That is now, although there are still 300 lamps on the shelf and a visitor would say that Hanoi has enough.</p>
<p>It is exactly the calculation of S12. Only the words are different: a lead time is now a road, and a "part" is the same lamp in another place. If you have understood one of the two tables, you have both.</p>
<div data-ask="3"></div>
<p>The last two fields of the bottom line are empty. This does not mean that Hanoi needs nothing. The table ends in week 8, and what leaves in week 7 would arrive in week 9. Nobody has a forecast for week 9 yet. So an empty field at the end means "I cannot see so far". A plan must always look further than the longest way (S11).</p>
<div data-run="0"></div>` },
  { id: 'sumup', lens: 'data', title: 'The center adds up', html: R`
<p>Now something disappears that has caused much trouble: the forecast of the center. It needs none of its own any more. It adds the bottom lines of five regions, and this sum <b>is</b> its demand:</p>
<div data-fig="plan"></div>
<p>The center has 1,400 lamps, a ship with 2,400 arrives in week 3, and new lamps need 4 weeks on the sea, in containers of 1,200. Without a promotion, the next container must be ordered in week 2. There is time.</p>
<p>Now Hanoi plans a promotion for week 6, with 200 more lamps. It seems to be far away. Before you move the slider, count back with your fingers when the center must act. Then check your answer.</p>
<p>The promotion is in week 6. The lamps for it leave the center in week 4. The center would fall below its minimum in week 5. The ship needs 4 weeks. So the container must be ordered <b>this week</b>. With reorder points, the center would learn of the promotion in week 4, when Hanoi sends a large order. That is three weeks too late, and then everybody would say that the ship is slow.</p>
<p>A good student asks: why not simply give the center more safety stock? It would also survive the promotion. Yes, but it would pay for these 200 lamps all year, and it would still not know <b>why</b> it needs them. Stock is the price of not knowing. If somebody already knows, a message is cheaper than a pile (S9).</p>
<p class="key">DRP does not make the forecast better. It makes sure that everybody uses the same one, and that they see it early.</p>
<div data-ask="4"></div>
<p>The method inherits the weaknesses of MRP, too. It believes each number in the system. If a forecast jumps, all levels jump with it (S12). It does not see if a truck or a hall is full. And it has no answer to one question, because the table assumes that everything planned can also be delivered: what if the center does not have enough? This is the subject of the next part.</p>` },
  { id: 'drill2', lens: 'data', title: 'Practice: from region to center', html: '<div data-drills="4-8"></div>' },
  /* ================= Part 3 ================= */
  { id: 'rules', lens: 'sc', title: 'Five calls on Monday', html: R`
<p>The ship is in, with 2,300 lamps, and the next one comes in four weeks. All five regions call, and together they want more than there is. Who gets how much?</p>
${tab(['Region', 'Need for four weeks', 'Error of the forecast', 'In stock now'], FAIR.map(([n, m, s, k]) => [n, fmt(m), '± ' + s, k]))}
<p>In many companies nobody has decided this question. So there is a rule that nobody has chosen: <b>first come, first served</b>. HCMC calls at 7:30 and gets all that it wants, then Hanoi, then Da Nang. When people notice this, they want something fairer, <b>by size</b>. HCMC sells 36% of all lamps, so it gets 36%. A third rule sounds more complicated, <b>equal chance</b>: everybody gets so much that the chance of running out is the same everywhere.</p>
<p>Before you change the rule, guess which region will suffer most in each of the three.</p>
<div data-fig="fair"></div>
<p>With "first come, first served", ${fmt(lost(share(2300, 'first')))} lamps will be missing on average, while HCMC has a cushion. The rule rewards the person with the telephone. "By size" sounds fair, but it forgets what is already there. Can Tho has 310 lamps and gets 319 more, and Hanoi will be empty: ${fmt(lost(share(2300, 'size')))} missing. With equal chances only ${fmt(lost(share(2300, 'chance')))} are missing. The same lamps, the same trucks, the same day. No money was spent, and compared with the first rule, more than two thirds of the lost sales are gone.</p>
<p>Notice which question each rule answers. The first one asks who was quick. The second one asks who is large. Only the third one asks what we want to know: where will a customer find an empty shelf?</p>
<div data-ask="5"></div>` },
  { id: 'chance', lens: 'math', title: 'Why equal chances are best', html: R`
<p>Is this only one of many good rules, and somebody will find a better one next year? No. It can be proved that there is no better one, with an argument that you know from S3: move one lamp, and look what happens.</p>
<p>Let $P_i$ be the chance that region $i$ runs out before the next ship. One more lamp in region $i$ is useful exactly if the region runs out. So it saves $P_i$ lost sales on average (this is the marginal argument of S8). Now suppose that somebody has a plan with $P_{\text{Hanoi}} = 66\%$ and $P_{\text{HCMC}} = 5\%$. Take one lamp from HCMC and give it to Hanoi. HCMC loses 0.05, Hanoi wins 0.66. So the plan was not the best one. This works as long as two chances are different. Only if all are equal, no move helps. $\blacksquare$</p>
<p>The proof also tells you how to calculate the shares. For a bell-shaped error, the same chance means the same $z$. Region $i$ needs the level $\mu_i + z\sigma_i$. Add all levels, and the sum must be what is there:</p>
$$z = \frac{\text{all lamps} - \sum \mu_i}{\sum \sigma_i} = \frac{2{,}300 + 1{,}060 - 2{,}880}{630} = 0.76$$
<p>This one number does everything. Hanoi gets the level $800 + 0.76 \cdot 240 = 983$, has 60, so 923 go on the truck. The chance of running out is 22% everywhere.</p>
<p>Test the formula at its ends. If the ship and the stock together are exactly the average need, the top of the fraction is zero, so $z = 0$ and each region runs out with 50%. If there is less, $z$ is negative: the lack is shared as well, and nobody is saved at the cost of another. And if one forecast has no error, $\sigma_i = 0$, this region gets exactly its need and no lamp more.</p>
<p>This last case shows who gets a cushion. It is not the largest region, but the one with the largest <b>error</b>. A region that forecasts better gets fewer lamps, and it does not suffer from it. One practical warning: if somebody has more than his level, the formula would take lamps away from him, and this is not possible. He gets nothing. Take him out of the sums and calculate again.</p>
<div data-ask="6"></div>
<div data-run="1"></div>
<p>You have two methods now, a table that looks ahead and a rule for sharing. Are they rivals? At a conference in 1985 two famous consultants argued about just this. Robert Brown wanted fair shares: the center decides, with the numbers of today. André Martin wanted DRP: a time-phased plan for all. A comparison two years later came to the result that most companies would be better off with fair shares, a few with DRP, and that everybody should understand both. {{crb}} Today a good system does both, because they answer different questions. DRP looks ahead and tells you when to call the ship. Fair shares decide on the day on which the truck leaves.</p>` },
  { id: 'shout', lens: 'sc', title: 'Who shouts loudest', html: R`
<p>There is a fourth rule, and you will meet it more often than all others: "Everybody gets 80% of what he orders." It looks fair, it needs no statistics, and nobody complains in the meeting. But a rule is not finished when it is written. People read it, and then they act. What will the regions do next time?</p>
<p>The boss of Da Nang needs 200. He knows that he will get 80%. So he orders 250. The others are not stupid either. After three rounds the center sees orders for 5,000 lamps, although 2,900 are needed. It believes that the demand has exploded, and it orders a second ship. Then the shortage is over, and all of them cancel. You know this from S9: the shortage game, one of the four causes of the bullwhip.</p>
<p>It is easy to call the regions dishonest. But the honest boss who orders 200 gets 160 and loses customers. The rule has punished him for telling the truth. So do not try to change the people. Change the number that the rule looks at. A rule for hard times must not depend on orders. It must use numbers that nobody can make larger by asking: real sales, real stock, a common forecast. The rule with $z$ does this. A region that shouts gets no lamp more, so after a while it stops shouting, and then its orders tell you something again.</p>
<div data-ask="7"></div>` },
  { id: 'drill3', lens: 'math', title: 'Practice: fair shares', html: '<div data-drills="9-12"></div>' },
  /* ================= Part 4 ================= */
  { id: 'hold', lens: 'data', title: 'Send everything, or keep something?', html: R`
<p>Until now all 2,300 lamps left on the first day. We only asked who gets them. But the ship comes every four weeks. Why should all of them leave at once? You could keep a part in the center and send it later, when you see where it is needed. Then you decide with better information. In S7 you pooled the risk of several places. Here you pool the risk of several weeks.</p>
<p>It has a price. A lamp in the center cannot be sold. A customer in Da Nang does not wait a week for a truck. So how much should stay? There is no simple formula for this, and we asked a computer. Each week every region is filled up to a level: "enough for $b$ weeks" (with the week on the road). What is then left stays in the center. If there is not enough, all get the same number of weeks. We simulated 24,000 weeks for each $b$, always with the same total stock.</p>
<p>What do you expect? Think of the two ends first, where everything leaves on day one, or nearly nothing does. Then move the slider.</p>
<div data-fig="hold"></div>
<p>If you send very little, the regions are empty although the center is full. If you send everything on the first day, 1.21% of the demand is lost. In between, with 2.5 weeks, it is 0.58%, <b>less than half</b>. The same lamps, only sent later. To get the same result with "send everything", you would need about 200 lamps more, all year.</p>
<p>Look at the shape of the curve. To the left of the best point it is a wall, to the right it is nearly flat. Why? Because the two mistakes are not equally bad. A lamp that was sent too early is probably sold later in the same region. A lamp that was sent too late has lost a customer. So you hold back only a little, just enough to repair the bad luck of the first weeks. And if you are not sure about the best level, make your mistake on the right side. You did the same with the flat cost curve in S5: the shape of a curve tells you how careful you must be, and in which direction.</p>
<div data-ask="8"></div>
<div data-run="2"></div>` },
  { id: 'empty', lens: 'sc', title: 'A good center is empty', html: R`
<p>Look at the second number in the figure. In the best plan the center is empty in 24% of all weeks, that is in most cycles just before the ship comes. The manager of the center is ashamed. "We were out of stock again! I want 98% service, like the regions." He is a careful man, and his wish sounds responsible.</p>
<p>Give him 98%, and you make the network worse. With the same total stock, his lamps must come from somewhere, and they come from the shelves where customers stand. A lamp that lies in the center on the day before the ship comes has helped nobody. It had four weeks to go somewhere.</p>
<p>Is this only true for our lamps? Stephen Graves found the same in 1989, in a study with 64 test problems: the policy with the least stock keeps its safety stock at the places that sell, and the center runs out with a high chance, sometimes 98%. Its main work is to order for all and to share out. {{gvs}}</p>
<p class="key">Do not measure a center by its own service. Measure what the customer at the end sees.</p>
<div data-ask="9"></div>
<p>You have met this lesson twice already. In S12, the best plan of the desks made the plan of the legs worse. In S15, two careful companies earned less than one. If each place is good for itself, the chain is not good. A number on the wall of one department makes its people work for this number, so choose the number with care.</p>` },
  { id: 'side', lens: 'sc', title: 'Help from the neighbor', html: R`
<p>You have kept some lamps back, and still it can happen: Da Nang is empty, the center too, and Hue is full. A truck can go from region to region. This is called a [[lateral transshipment::Goods go from one regional warehouse to another one, because one has too much and the other too little]]. It costs more than a normal way, and it takes from the neighbor what he may need tomorrow. So when does it pay?</p>
<p>Ask the question for one lamp, as before. In the full region it is needed with the chance $P_A$ before the next ship, in the empty one with the chance $P_B$. The trip changes one into the other. If a lost sale costs $c$ and the trip costs $t$ per lamp:</p>
$$\text{send if } (P_B - P_A)\,c > t$$
<p>For the lamps, a lost sale costs 400 thousand VND and the trip 60. With $P_B = 90\%$ and $P_A = 5\%$ you win $0.85 \cdot 400 = 340$. Go. With 30% and 20% you win 40. Stay. If trips cost nothing, $t = 0$, you would drive until both chances are equal, and this is the rule of the last part. So sharing the ship is the same problem as helping a neighbor, only without the price of the second trip.</p>
<p>The formula needs $P_A$ and $P_B$, and both change during the cycle. On the day before the ship arrives, $P_A$ is nearly zero, because the neighbor will hardly need his lamps any more. Then nearly every trip pays that saves a sale. In the first week it is the other way round. So the same request can be right on Friday and wrong on Monday, and a fixed rule such as "never more than ten lamps" is wrong on both days.</p>
<p>A few places that help each other act like one large place, and they need less stock. S18 will calculate how much. But if there are many such trips every week, something else is wrong: the shares, the forecast, or the number of places. Then the trips are not a help any more. They are a daily repair of a decision that somebody should make better.</p>
<div data-ask="10"></div>` },
  { id: 'drill4', lens: 'data', title: 'Practice: center and region', html: '<div data-drills="13-16"></div>' },
  /* ================= Part 5 ================= */
  { id: 'back', lens: 'sc', title: 'The other direction', html: R`
<p>Until now all arrows pointed to the customer. But goods come back. American retailers expected in 2025 that 15.8% of their sales would be returned, for 850 billion dollars, and online it was 19.3%. {{nrf}} Much of it is planned, because people order a shoe in three sizes and keep one.</p>
<p>For most companies, returns are a dark corner of the hall. Boxes are piled up, nobody knows what is inside, and "we will look at it when there is time". It is strange if you think about it. A returned lamp is often as good as new, and the company pays a ship to bring just such lamps from another continent. Why do people treat this delivery so differently? Because it seems to have two bad qualities that no other delivery has: nobody ordered it, and nobody told you that it would come.</p>
<p>The first one is true. Is the second one true as well? Let us look at the data. You know the British online shop from S3. {{ret}} Its data also contain cancelled lines. For customers outside Britain we matched each of them with the purchase before it. So you get 1,204 returns with the day of the sale, the days until it came back, the pieces and the value. Of 42,352 lines that were sold, 1,162 came back, 2.7%. That is little, because most customers are small shops and not people who try on shoes.</p>
<p>(A cancelled line is not always a parcel. Sometimes a customer only changed an order, for 11% were cancelled within a day, and the data do not say which. So we use them to learn a <b>method</b>, and not to say how many parcels a shop gets.)</p>` },
  { id: 'when', lens: 'data', title: 'When do they come?', html: R`
<p>If you want to know when goods come back, do not ask the hall. The people there will say "any time", because this is how it feels. Ask the data. Each return has an age: the days between the sale and the day on which it came back. Move the line, and find the day on which half of all returns are back.</p>
<div data-fig="lag"></div>
<p>There is a clear pattern. ${pc(BACK[0])} of the returned lines are back within a week, ${pc(BACK[1])} in the second week, and ${pc(BACK[2])} in the third. After 30 days, ${pc(early(30))} are there. The rest comes over months, and the last one after 362 days.</p>
<p>A single return is a surprise. Nobody can say when the lamp of Mrs. Lan will come. But the <b>shares</b> are stable, as with the customers of T6: you do not know the next one, and you know very well how a thousand of them behave. Such a list of shares by age is called a [[lag distribution::For each age, the share of the returns that come back at this age. It tells how a sale today is spread over the returns of the next weeks]]. For your company it will have other numbers: fashion comes back faster, broken machines slower. But every company has one, and it is nearly free to calculate, because both dates are already in the system. Few do it.</p>
<div data-run="3"></div>` },
  { id: 'unseen', lens: 'data', title: 'The good month that was too young', html: R`
<p>The lag distribution has a first use that you may not expect, because it protects you from a false success. The manager of the shop shows you a table. "Look, the share of returns falls! In November we became much better."</p>
${(() => { const bk = (a, b) => { const seen = new Set(); Returned.forEach(r => { const w = Math.floor(r[0] / 7); if (w >= a && w <= b) seen.add(r); }); return seen.size / sum(SoldLines.slice(a, b + 1)); }; return tab(['Sold in weeks', '30 to 39', '40 to 49', '50 to 51', '52 and 53'], [['Returned until the end of the data', pc(bk(30, 39), 1), pc(bk(40, 49), 1), pc(bk(50, 51), 1), pc(bk(52, 53), 1)]]); })()}
<p>Before you celebrate, ask one question: when do the data end? In week 53. A lamp that was sold in week 53 had no time to come back. The youngest sales look best, and they always will, in every company and in every report. If he shows you the same table next year, it will fall again at its end, whatever the shop does.</p>
<p>In T4 you learned to ask how the data were made. Here the end of the data hides something that will still happen. Statisticians call this [[censoring::The data end before the event could happen. So you know only that it did not happen until now]]. It is everywhere: how long machines live, how long customers stay, how late an order is that has not arrived yet. In each of these cases, "it has not happened" and "it will not happen" look the same in the table.</p>
<p>There are two honest ways out. You can <b>compare the same age</b>: which share came back within 14 days, only for sales that are at least 14 days old? This is safe, but it throws the newest weeks away. Or you can <b>correct with the lag distribution</b>: of the returns of sales that are one week old, about ${pc(BACK[0])} are visible. So divide by ${fmt(BACK[0], 2)}. This keeps the newest weeks, but it believes that people behave as before.</p>
<p>A small case shows how strong the correction is. In the last week you sold 100 lines, and one has come back. That looks like 1%. But at this age only about ${fmt(BACK[0], 2)} of the returns are visible. So the honest estimate is $1 / ${fmt(BACK[0], 2)}$, about 2.5 returns. And because it rests on one single parcel, it is also very uncertain (T10). For very young sales, "we do not know yet" is the better answer.</p>
<div data-ask="11"></div>` },
  { id: 'wave', lens: 'math', title: 'Returns are a shadow of sales', html: R`
<p>The second use is the one that nobody in the hall believes: you can <b>forecast</b> the returns. You know what was sold in the last weeks. You know which share comes back, and at which age. So the returns of next week have already been decided. They only have not arrived.</p>
<p>Let $S_t$ be the sales of week $t$, $r$ the share that comes back, and $p_k$ the share of the returns with an age of $k$ weeks. The returns of week $t$ come from the sales of all weeks before:</p>
$$R_t = r \sum_{k \ge 0} p_k\, S_{t-k}$$
<p>Read it from the side of the sales. Each week of sales throws a shadow into the next weeks, and in week $t$ you stand in all shadows at once, so you add them. (Mathematicians call such a sum a convolution.) If the sales are always the same, $S$, the shares add up to 1, and you get $R = rS$. The formula contains the simple case, as it should.</p>
<p>It becomes interesting when the sales jump. A shoe shop sells 1,000 pairs a week, and 30% come back. In week 4 there is a sale, and it sells 5,000. Where will the highest bar stand, and how many weeks will the hall be busy? Decide first, then look.</p>
<div data-fig="wave"></div>
<p>The normal 300 returns become ${fmt(300 + 1200 * BACK[0])} in the week of the sale, and they stay high for two more weeks. So the hall needs its additional people <b>after</b> the sale, not only during it. Usually the company sends them home on the last day of the sale. And the 1,200 pairs that come back are the first stock for the next week. If you do not count them, you order too much, and then you hold another sale.</p>
<div data-ask="12"></div>
<div data-run="4"></div>` },
  { id: 'drill5', lens: 'data', title: 'Practice: returns in time', html: '<div data-drills="17-20"></div>' },
  /* ================= Part 6 ================= */
  { id: 'melt', lens: 'sc', title: 'Ice cream in the hall', html: R`
<p>You know now that the returns come and when they come, but what are they worth? The value of a returned computer depends on the day. Blackburn, Guide, Souza and Van Wassenhove looked at such flows in several companies. A computer loses more than 1% of its value each week, and a drill about 1% a month. And in one company, returned goods waited more than 3.5 months until somebody decided what to do with them. {{bla}}</p>
<p>In one of their examples, of 1,000 dollars of returned goods more than 45% of the value disappeared. Only a fifth of the goods went back to the shelf as new. Here is a calculation of this kind, with their shares:</p>
${tab(['What happens to it', 'Share', 'Saves of the value'], WAY.map(([n, s, f]) => [n, pc(s), pc(f)]))}
<p>Two enemies eat the value: the <b>work</b> (repair, parts, scrap) and the <b>time</b>. They are very different. The work does something with the lamp. The time does nothing at all, it is only waiting, and as with the order in S17, it is most of what happens to a returned piece.</p>
<p>Which of the two is larger? Take the decision after 14 weeks, as in the company above, with a loss of 1% a week. Then set the loss to the level of a computer or of fashion, and change to "at the door".</p>
<div data-fig="melt"></div>
<p>For slow goods, the work is the larger enemy, and time hardly matters. For fast goods it turns round. So a return is like ice cream: whether you may wait depends on how fast it melts. Most companies organize returns for the lowest cost. They collect, wait until the truck is full, send everything to one center far away, and let it wait in line. For drills this is right. For computers and fashion, each week costs more than the truck. It is the choice between two chains from S1, cheap or fast, now in the other direction.</p>
<div data-ask="13"></div>` },
  { id: 'door', lens: 'sc', title: 'Look into the box at the door', html: R`
<p>If time is the enemy, where can we save it? Working faster does not help much, because the work takes hours, while the waiting takes weeks. So look for pieces that need not wait at all.</p>
<p>In the example, 20% are like new, and 15% are scrap. Neither group needs a specialist. A trained person at the counter sees it in two minutes: is the box closed? Does it switch on? If you sort there, 35% of the flow never travels to the center. {{bla}} The good ones are back on the shelf next week. And the second effect may be even larger: the center has a shorter line for the rest. You know the reason from S17. If the arrivals at a full station fall by a third, the waiting time falls by much more than a third. So the two minutes at the door help also the pieces that still travel.</p>
<p>And what do you do with each piece? Not "what do we always do", but the largest number:</p>
$$\text{value of a way} = \text{price you get} \cdot (1 - \text{loss per week})^{\text{weeks}} - \text{work}$$
<p>Take a phone that costs 300 dollars new. A repair costs 60, takes 6 weeks, and then it sells for 220. Or you sell it now as it is, for 130. With a loss of 1.5% a week, the repair brings $220 \cdot 0.985^6 - 60 = 141$, so repair it. But now let the line in the workshop be 14 weeks long. Then it brings $220 \cdot 0.985^{14} - 60 = 118$, so sell it as it is. The phone, the workshop and the price are the same, and only the <b>line</b> decides. A fixed rule such as "we always repair phones" is right in March and burns money in January, when everybody sends back his presents.</p>
<div data-ask="14"></div>` },
  { id: 'less', lens: 'math', title: 'Order less, because some come back', html: R`
<p>If returned goods are worth so much, they should change what you buy. Back to S8, one order for one season. A web shop sells coats: price 1,500, cost 700, rest value 600 (thousand VND). Customers will order 800 coats, ± 200. But 35% send them back, each return costs 60, and 70% of the returned coats arrive in time and are good enough to be sold again.</p>
<p>How many coats do you buy? One person in the office thinks: 800 orders, so buy for 800 plus safety. That gives 1,044, and it is far too much, because it forgets that coats come back. Another one thinks: only 65% keep the coat, so plan with 520. That gives 679, and it is too little, because before a coat comes back, it cannot be sold to somebody else, and some never come back in time. Both have counted the <b>customers</b>. Let us count the coats.</p>
<p>Follow one coat. It is sold. With the chance $rk = 0.35 \cdot 0.7 = 0.245$ it comes back in time, so it is sold again, and so on. So one coat serves on average</p>
$$1 + rk + (rk)^2 + \dots = \frac{1}{1 - rk} = 1.32 \text{ orders}$$
<p>(You know this sum from S6.) To serve 800 orders you need $800 \cdot (1 - 0.245) = 604$ coats, not 800 and not 520.</p>
<p>This is the average. For the cushion we need to know what a coat is worth, so ask what it brings if there are enough customers. In each round, it is kept with 65% (1,500), or it is returned and too late with 10.5% (600), and with 35% you pay 60. For all rounds together this gives</p>
$$V = \frac{0.65 \cdot 1{,}500 + 0.105 \cdot 600 - 0.35 \cdot 60}{1 - 0.245} = 1{,}347$$
<p>So one coat too few costs $1{,}347 - 700 = 647$, one too many costs $700 - 600 = 100$. The ratio is 0.866, $z = 1.11$, and</p>
$$q = (1 - rk)\,(800 + 1.11 \cdot 200) = 771$$
<p>The formula is new, so do not trust it yet. Check it with a case that you can solve without it. If nobody sends anything back, $r = 0$, then $V$ is simply the price 1,500, and the factor $(1 - rk)$ is 1. You are back in S8. A new formula must always contain the old one. If it does not, one of them is wrong.</p>
<p>Mostard and Teunter found this form of the newsvendor and tested it with data of a large mail order company. {{mos}} And our own test: a simulation of 20,000 winters gives a profit of 367,325 with 771 coats, 361,488 with 679, and 347,630 with 1,044. The two simple ideas were wrong in opposite directions, and the careful one lies between them. Notice also that the mistakes are not equally expensive. If you must guess, the 679 is much closer to the best.</p>
<div data-ask="15"></div>
<div data-run="5"></div>` },
  { id: 'drill6', lens: 'sc', title: 'Practice: what is it worth?', html: '<div data-drills="21-26"></div>' },
  /* ================= Part 7 ================= */
  { id: 'circle', lens: 'math', title: 'How many crates?', html: R`
<p>The coats came back against your will. Some things are <b>made</b> to come back: crates for bottles, pallets, gas bottles, containers. They travel in a circle, and companies always have too few of them. "We bought 1,000 new crates in spring. Where are they?"</p>
<p>You can answer without leaving your chair, with Little's law (S2). A drinks company fills 300 crates a day. A crate waits 2 days in the factory, 3 on the road, 9 in the shop, 2 on the way back, and 1 day in the washing machine. This is a circle of 17 days. So it needs</p>
$$300 \cdot 17 = 5{,}100 \text{ crates}$$
<p>If it owns fewer, some bottles wait for a crate, whatever anybody does. Move the two sliders separately. One changes the size of the ring, the other the price of a trip. They are different problems with different cures.</p>
<div data-fig="crate"></div>
<p>The first problem is <b>time</b>. More than half of the crates stand in shops. If the shops give them back three days earlier, 900 crates are free. No factory could make them so cheaply. So before you buy crates, look for the longest stop. The 1,000 new crates of the spring did not disappear. If the shops began to keep them a few days longer, the circle has simply swallowed them.</p>
<p>The second problem is <b>loss</b>. Suppose that 4% do not come back from a trip. Then a crate makes $\frac{1}{0.04} = 25$ trips on average (T6), and you must buy $300 \cdot 0.04 = 12$ new ones every day, for ever. If a crate costs 90, that is 3.6 per trip. A cardboard box costs 5 and needs no way back. With the way back and the washing for 2 per trip, crates cost 5.6. The box wins! With 2% loss, the crate costs 3.8 and wins. So whether the "green" crate is better, for the money and for the world, is decided by one small number that few companies know.</p>
<p>That is why there is a [[deposit::Money that the customer pays for a crate or bottle and gets back when he returns it]]. It does not pay for the crate. It changes the 4% into 2%, and it brings the crate back a week earlier, so it works on both problems at once. Kroon and Vrijens described such systems in 1995, with the question of who owns the crates and who brings them back. {{kro}}</p>
<div data-ask="16"></div>` },
  { id: 'empties', lens: 'data', title: 'Bring the empty ones home', html: R`
<p>There is one problem left, and it is the question of the first section again, now with empty crates: where should they go? Goods flow from south to north. So the empty crates collect in the north, and in the south they are missing. Every week it looks like this:</p>
${tab(['Too many', '', 'Missing', ''], [['Hanoi', 320, 'HCMC', 380], ['Hai Phong', 140, 'Can Tho', 180], ['Da Nang', 160, '', '']])}
${tab(['Cost per crate', 'to HCMC', 'to Can Tho'], [['from Hanoi', 22, 30], ['from Hai Phong', 20, 27], ['from Da Nang', 12, 13]])}
<p>Try it with a pencil. Your first idea may be to take the cheapest way first, Da Nang to HCMC for 12, then Hai Phong to HCMC, and so on. This plan costs 11,880, because at the end Hanoi must send 180 crates the long way to Can Tho, for 30 each. A small linear program finds 10,740.</p>
<p>What did the first idea do wrong? It used the cheapest way for the wrong place. Da Nang is close to HCMC, but it is just as close to Can Tho, 12 and 13. For Hanoi, the two differ by 8. So Da Nang loses only 1 per crate if it takes the unpleasant job, and Hanoi loses 8. What counts is not the smallest cost, but the <b>difference</b>: who loses least if he does not get his first choice? This is the reduced cost of R3 in a new dress, and people overlook it because no table shows it.</p>
<div data-run="6"></div>
<p>The world has the same problem with containers. Full ones go from Asia to America and Europe, and much less comes back. Somebody must carry the empty ones. You will meet this again in S20, where it explains strange prices, and in R5, where you learn why such a model always gives whole numbers.</p>
<div data-ask="17"></div>` },
  { id: 'report', lens: 'sc', title: 'Three answers', html: R`
<p>Three people want an answer from you, and each of them has looked at a correct number and drawn a wrong conclusion.</p>
<p>The manager of the <b>central warehouse</b> has complained to the owner. His hall was empty in the last week of each month, and he wants more stock. He measures how full his hall is. What should he measure?</p>
<div data-essay="0"></div>
<p>The <b>head of sales</b> is proud: the share of returns for the last two weeks is only 1%, after 3% in the summer. He wants to say it in the annual report. Be friendly, and help him before somebody else asks.</p>
<div data-essay="1"></div>
<p>The <b>owner</b> has read that returns are the future. "We should do something," he says. Tell him what to do first with the laptops that come back, and why just this.</p>
<div data-essay="2"></div>` },
  { id: 'drill7', lens: 'math', title: 'Practice: circles', html: '<div data-drills="27-31"></div>' }],
  mine: [[R`Explain it`, R`Explain to a friend why a central warehouse that is empty at the end of the month can be a sign of good work. Use a kitchen with one large fridge and three rooms with small ones.`], [R`Use it`, R`Choose something that you share out: time, money or food. Is it now "first call", "by size", or "equal chance"? Move one unit in your head from the person who needs it least to the one who needs it most. What changes?`], [R`Doubt it`, R`A report shows that returns have fallen every week for the last four weeks. Say what else could cause this picture, and which table you would ask for.`]],
  asks: [
    { q: 'The country has stock for five weeks, and one region is empty. What is the right first question?', opts: [['Where are the lamps, and how did they get there?', 'The amount is fine. The places are wrong.'], ['Should we order more lamps?', 'Then you have six weeks, and probably still one empty region.'], ['Is the service level of 95% too low?', 'With 99% in each of five regions, still 5% of the cycles have an empty one.']] },
    { q: 'Fish from ten boats must reach 40 restaurants on the same day. Which building helps?', opts: [['A cross-dock', 'It mixes the fish of ten boats for each restaurant, and nothing waits.'], ['A central warehouse with stock for two weeks', 'Think of the smell.'], ['None, each boat should deliver directly', 'These would be 400 trips with a few kilos.']] },
    { q: 'A shop chain sells two full trucks of water a week in each store. Should the water go through the central warehouse?', opts: [['No, directly from the factory to the store', 'The trucks are full anyway. The stop would only add work.'], ['Yes, because all goods should go one way', 'A simple rule, and expensive for heavy goods.'], ['Yes, because of risk pooling', 'Water is sold evenly. There is little risk to pool.']] },
    { q: 'Hanoi’s truck needs 3 weeks and not 2. What changes in the table?', opts: [['The same amounts must leave one week earlier, and 60 lamps should have left last week', 'So Hanoi will fall below its minimum in week 3.'], ['The amounts that must arrive become larger', 'What is needed in Hanoi does not depend on the road.'], ['Nothing, only the last row moves to the right', 'It moves to the left, into the past.']] },
    { q: 'The center uses the planned deliveries of the regions as its demand. How large should its safety stock against "random demand" be?', opts: [['Small. Most of what looked random is now known', 'It still needs something for a wrong forecast and a late ship.'], ['As large as before', 'Before, it had to be ready for a surprise of 1,400 lamps.'], ['Zero', 'The forecast of the regions can be wrong.']] },
    { q: 'Hanoi gets 923 of the 2,300 lamps, although it sells less than HCMC. Why?', opts: [['It has nearly no stock, and its forecast is the least certain', '60 lamps now, and an error of ± 240.'], ['It is far away', 'The distance is not in the rule.'], ['It has the best manager', 'The rule does not know him.']] },
    { q: 'Region A runs out with a chance of 40%, region B with 25%. You move one lamp from B to A. What happens to the expected number of lost sales?', opts: [['It falls by 0.15', 'A wins 0.40, and B loses 0.25.'], ['It falls by 0.40', 'You forgot that the lamp is now missing in B.'], ['It does not change, the lamps are the same', 'But they are now where they are used more often.']] },
    { q: 'Why does the rule with $z$ stop the game with the orders?', opts: [['It uses stock and sales. A larger order changes nothing', 'So nobody has a reason to exaggerate.'], ['It punishes regions that order too much', 'It does not even read the orders.'], ['It gives everybody the same number of lamps', 'It gives everybody the same chance.']] },
    { q: 'Why is it better to keep some lamps back in the first week?', opts: [['After some weeks you know which region sold more than expected', 'The last lamps then go where they are missing.'], ['Because the regions have no space', 'Perhaps, but this is not in the simulation.'], ['Because stock in the center is cheaper', 'The simulation counts only lost sales.']] },
    { q: 'The center was empty in the week before the ship came. No region lost a sale. What do you say to its manager?', opts: [['Perfect. All lamps were where customers could buy them', 'This is the goal of the network.'], ['You need more safety stock', 'It would have waited in the wrong place.'], ['You sent the lamps too early', 'If a region had lost sales, that would be possible. But none did.']] },
    { q: 'Every week 15% of all lamps go from region to region. What do you do first?', opts: [['Look for the cause: wrong shares, bad forecasts, or lamps that are sent out too early', 'Such trips are medicine. This is an illness.'], ['Buy a second truck', 'Then it becomes a habit.'], ['Forbid these trips', 'Then the lost sales come back.']] },
    { q: 'Sales of the last week: 1,000 lines, 8 are back already. As a rule, 40% of the returns come in the first week. How many returns do you expect in the end?', opts: [['About 20, that is 2%', '$8 / 0.4 = 20$'], ['8, that is 0.8%', 'The others are still on their way.'], ['About 3', 'You multiplied where you must divide.']] },
    { q: 'The large sale is in week 4. When does the hall for returns need most people?', opts: [['In weeks 4 and 5, and a bit less in week 6', 'With this lag distribution, two thirds come in the first two weeks.'], ['Only in week 4', 'More than half of the wave comes later.'], ['A month later', 'By then most of it is over.']] },
    { q: 'Returned garden chairs lose 0.2% of their value per week. The cheap truck to the center needs 4 weeks longer than the fast one. A chair is worth 50 dollars, and the fast way costs 3 dollars more. What do you choose?', opts: [['The slow one', 'Four weeks cost $50 \\cdot 0.008 = 0.40$ dollars.'], ['The fast one, because returns melt', 'Chairs melt very slowly.'], ['Throw them away', 'They are worth 50 dollars.']] },
    { q: 'Which returned goods should not be sent to the repair center at all?', opts: [['Those that are like new, and those that are scrap', 'For both, the decision is clear at the door.'], ['Those with a real defect', 'These are the ones for which the center was built.'], ['The expensive ones', 'They need it most.']] },
    { q: 'What happens to the order if more returned coats can be sold again ($k$ goes from 0.7 to 0.9)?', opts: [['It becomes smaller', 'Each coat serves more customers.'], ['It becomes larger, because coats earn more', 'They do, a little. But you need fewer to serve the same demand.'], ['It stays the same', '$1 - rk$ falls from 0.755 to 0.685.']] },
    { q: 'You have 5,100 crates and always too few. What do you check before you buy more?', opts: [['How many days a crate stays at each stop', 'Each day less frees 300 crates.'], ['If the crates are too large', 'Interesting, but not the reason for the shortage.'], ['If the factory can fill fewer crates', 'Then you sell less.']] },
    { q: 'Which place should send its crates to Can Tho?', opts: [['Da Nang: only 1 more than to HCMC', 'For Hai Phong it is 7 more, for Hanoi 8 more.'], ['Hanoi, because Da Nang should take its cheapest way, to HCMC', 'You save 1 per crate in Da Nang and lose 8 in Hanoi.'], ['Hai Phong: it is in the middle', 'The middle is no argument.']] }],
  essays: [
    { q: 'Write to the manager of the central warehouse (70 to 130 words). He wants a service of 98% for his hall. Explain why an empty hall before the ship is a good sign, and tell him by which number you will judge his work from now on.', min: 30, answer: R`<p>You think that an empty hall is a failure. I think it shows that you did your work well. A lamp in your hall cannot be sold. If it is still there when the next ship comes, it was in the wrong place for four weeks.</p><p>We tested it on the computer. If we send everything on the first day, we lose 1.2% of the sales. If we keep a part and send it later to the regions that need it, we lose 0.6%. In this better plan, your hall is empty in one week of four.</p><p>So from now on, I will not ask "Was the center out of stock?" I will ask: "How many customers in the five regions did not get a lamp?" This number is yours, too, because you decide who gets the last lamps.</p>`, points: ['You did not blame him.', 'You explained it with a lamp and a customer, not with a formula.', 'You used one comparison in numbers.', 'You named a new measure at the end of the chain.'] },
    { q: 'Answer the head of sales in 60 to 110 words. The share of returns of the last two weeks is 1%, in summer it was 3%. Why should he not write it into the annual report yet? What can he write?', min: 25, answer: R`<p>Please wait with this number. Most returns need time: about 40% come in the first week after the sale, 27% in the second, and the rest later. So for the sales of the last two weeks, we can see only a part of the returns. If I correct for this, 1% becomes about 2%. That may still be better than in summer, but it is not a third.</p><p>In a month we will know. If you need a number today, take the sales up to four weeks ago. Or compare the same age: which share came back within 14 days, in summer and now? This is fair for both.</p>`, points: ['You said what is missing in the data, in simple words.', 'You gave a rough correction.', 'You offered a number that he can use today.', 'You did not say that he lies.'] },
    { q: 'What should the owner do first with the laptops that come back? They wait 14 weeks on average, and a laptop loses 1% a week. 90 to 150 words, one clear first step, and a number for it.', min: 35, answer: R`<p>First, look into each box on the day on which it arrives. This needs no new building and no software. One trained person decides in some minutes: like new, repair, or scrap.</p><p>About one of five laptops is like new. Today it waits 14 weeks for this decision and loses 13% of its value. If it goes back to the shelf in a week, we save about 23 dollars for every 1,000 dollars of returned goods. Scrap leaves the line as well. So a third of the boxes never go to the workshop, and the others wait less.</p><p>Second, write down two dates for each piece: arrived and decided. In two months we know where the time is lost. Only then should we talk about a larger workshop. I would not begin with it, because a long line is often only a sign that everything goes through one door.</p>`, points: ['One first step, and not a list of ten.', 'You connected time with money.', 'You explained why sorting also helps the rest.', 'You asked for data before you ask for money.'] }],
  runs: [
    { task: 'The table for one place. For each week: if the stock would fall below the minimum, order enough pallet layers of 20, and note them in the week in which they must <b>leave</b>.', start: IMP + R`
def drp(forecast, stock, on_road, low, weeks, layer=20):
    """weeks: how long the truck needs. Returns what must leave the center in each week, and the stock at the end"""
    n = len(forecast)
    leave, end = np.zeros(n, int), []
    for w in range(n):
        stock += (on_road if w == 0 else 0) - forecast[w]
        if stock < low:
            boxes =                                         # full layers, rounded up
            stock += boxes
            if w - weeks >= 0:
                leave[             ] += boxes
            else:
                print("too late for week", w + 1)
        end.append(stock)
    return leave, end

region = {"HCMC":      ([260, 260, 260, 260, 300, 420, 260, 200], 640, 0, 130, 1),
          "Hanoi":     ([200, 200, 200, 200, 260, 340, 180, 160], 500, 200, 160, 2),
          "Da Nang":   ([90, 90, 90, 90, 90, 140, 90, 60], 150, 100, 60, 1),
          "Can Tho":   ([100, 100, 100, 100, 120, 160, 100, 80], 340, 0, 60, 1),
          "Hai Phong": ([70, 70, 70, 70, 90, 120, 60, 50], 230, 0, 60, 2)}
plan = pd.DataFrame({r: drp(*x)[0] for r, x in region.items()}, index=range(1, 9)).T
plan.loc["center"] = plan.sum()
print(plan)`, check: R`
assert list(plan.loc["Hanoi"]) == [60, 200, 260, 340, 180, 160, 0, 0], f"Hanoi: {list(plan.loc['Hanoi'])}. Missing pieces: low - stock, in layers of 20, rounded up. They leave 'weeks' weeks earlier."
assert list(plan.loc["center"]) == [120, 640, 800, 960, 960, 680, 340, 0]`, hint: '<code>int(np.ceil((low - stock) / layer)) * layer</code> and <code>leave[w - weeks]</code>.', answer: IMP + R`
def drp(forecast, stock, on_road, low, weeks, layer=20):
    """weeks: how long the truck needs. Returns what must leave the center in each week, and the stock at the end"""
    n = len(forecast)
    leave, end = np.zeros(n, int), []
    for w in range(n):
        stock += (on_road if w == 0 else 0) - forecast[w]
        if stock < low:
            boxes = int(np.ceil((low - stock) / layer)) * layer      # full layers, rounded up
            stock += boxes
            if w - weeks >= 0:
                leave[w - weeks] += boxes
            else:
                print("too late for week", w + 1)
        end.append(stock)
    return leave, end

region = {"HCMC":      ([260, 260, 260, 260, 300, 420, 260, 200], 640, 0, 130, 1),
          "Hanoi":     ([200, 200, 200, 200, 260, 340, 180, 160], 500, 200, 160, 2),
          "Da Nang":   ([90, 90, 90, 90, 90, 140, 90, 60], 150, 100, 60, 1),
          "Can Tho":   ([100, 100, 100, 100, 120, 160, 100, 80], 340, 0, 60, 1),
          "Hai Phong": ([70, 70, 70, 70, 90, 120, 60, 50], 230, 0, 60, 2)}
plan = pd.DataFrame({r: drp(*x)[0] for r, x in region.items()}, index=range(1, 9)).T
plan.loc["center"] = plan.sum()
print(plan)`, done: 'The last row is the demand of the center, without any forecast of its own. Give the same function this row, a stock of 1,400 and a minimum of 200, and you have planned the ship. Change the truck to Hanoi to 3 weeks and read the message.' },
    { task: 'Share out the ship. Find one <code>z</code> for all regions. If a region already has more than its level, take it out and calculate again.', start: IMP + R`
need  = np.array([1040, 800, 360, 400, 280.])         # until the next ship
error = np.array([130, 240, 60, 150, 50.])
stock = np.array([420, 60, 250, 310, 20.])
name  = ["HCMC", "Hanoi", "Da Nang", "Can Tho", "Hai Phong"]

def fair(ship):
    in_ = np.ones(5, bool)                             # who takes part
    while True:
        z =
        level = need + z * error
        rich = in_ & (level < stock)                   # has more than its level
        if not rich.any():
            return np.where(in_, level - stock, 0), z
        in_ &= ~rich

for ship in (2300, 1000):
    x, z = fair(ship)
    print(f"ship {ship}: z = {z:.2f}", dict(zip(name, x.round().astype(int).tolist())), "sum", round(x.sum()))`, check: R`
x, z = fair(2300)
assert abs(z - 480 / 630) < 1e-9, "z = (ship + stock of those who take part - their need) / their error"
assert abs(x.sum() - 2300) < 1e-6
x, z = fair(1000)
assert abs(x.sum() - 1000) < 1e-6 and x.min() >= 0, "Use only the regions that take part: stock[in_], need[in_], error[in_]."`, hint: '<code>(ship + stock[in_].sum() - need[in_].sum()) / error[in_].sum()</code>', answer: IMP + R`
need  = np.array([1040, 800, 360, 400, 280.])         # until the next ship
error = np.array([130, 240, 60, 150, 50.])
stock = np.array([420, 60, 250, 310, 20.])
name  = ["HCMC", "Hanoi", "Da Nang", "Can Tho", "Hai Phong"]

def fair(ship):
    in_ = np.ones(5, bool)                             # who takes part
    while True:
        z = (ship + stock[in_].sum() - need[in_].sum()) / error[in_].sum()
        level = need + z * error
        rich = in_ & (level < stock)                   # has more than its level
        if not rich.any():
            return np.where(in_, level - stock, 0), z
        in_ &= ~rich

for ship in (2300, 1000):
    x, z = fair(ship)
    print(f"ship {ship}: z = {z:.2f}", dict(zip(name, x.round().astype(int).tolist())), "sum", round(x.sum()))`, done: 'With only 1,000 lamps, z is negative: everybody gets less than the average need. Can Tho gets nothing, because it already has more than its level, and Da Nang gets 19. Not a single order was read for this.' },
    { wait: 40, task: 'Ship by ship: how much should stay in the center? Each region is filled up to <code>b</code> weeks (plus the week on the road). Write what each region would like to get. If the center has too little, the program gives all the same number of weeks.', start: IMP + R`
mean = np.array([260, 200, 90, 100, 70.])
error = 0.35 * mean

def lost(b, safety=720, ships=600, seed=1):
    """share of the demand that is not served at once"""
    r = np.random.default_rng(seed)
    level = 9 * 720 + safety                          # 4 weeks at sea + 4 until the next ship + 1 on the road
    center, region, road = 4 * 720.0, 2 * mean, np.zeros(5)
    sea, missing, demand = [4 * 720.0, 0, 0, 0], 0, 0
    for week in range(4 * ships):
        center += sea.pop(0)
        region = region + road
        sea.append(level - center - sum(sea) - region.sum() if week % 4 == 0 else 0)
        wish =
        if wish.sum() > center:                       # not enough: the same number of weeks for all
            low, high = -20.0, b + 1
            for _ in range(30):
                m = (low + high) / 2
                low, high = (low, m) if np.maximum(0, m * mean - region).sum() > center else (m, high)
            wish = np.maximum(0, low * mean - region)
        road, center = wish, center - wish.sum()
        d = np.maximum(0, r.normal(mean, error))
        missing += np.maximum(0, d - np.maximum(region, 0)).sum()
        demand += d.sum()
        region = region - d
    return missing / demand

for b in (1, 1.5, 2, 2.5, 3, 6):
    print(f"{b:4} weeks: {lost(b):.2%} missing")`, check: R`
v = [lost(b, ships=300) for b in (1.5, 2.5, 6)]
assert v[1] < v[2] < v[0], f"{v}. The wish of a region is (b + 1) * mean minus what it has, but never below 0."
assert v[1] < .015`, hint: '<code>np.maximum(0, (b + 1) * mean - region)</code>', answer: IMP + R`
mean = np.array([260, 200, 90, 100, 70.])
error = 0.35 * mean

def lost(b, safety=720, ships=600, seed=1):
    """share of the demand that is not served at once"""
    r = np.random.default_rng(seed)
    level = 9 * 720 + safety                          # 4 weeks at sea + 4 until the next ship + 1 on the road
    center, region, road = 4 * 720.0, 2 * mean, np.zeros(5)
    sea, missing, demand = [4 * 720.0, 0, 0, 0], 0, 0
    for week in range(4 * ships):
        center += sea.pop(0)
        region = region + road
        sea.append(level - center - sum(sea) - region.sum() if week % 4 == 0 else 0)
        wish = np.maximum(0, (b + 1) * mean - region)
        if wish.sum() > center:                       # not enough: the same number of weeks for all
            low, high = -20.0, b + 1
            for _ in range(30):
                m = (low + high) / 2
                low, high = (low, m) if np.maximum(0, m * mean - region).sum() > center else (m, high)
            wish = np.maximum(0, low * mean - region)
        road, center = wish, center - wish.sum()
        d = np.maximum(0, r.normal(mean, error))
        missing += np.maximum(0, d - np.maximum(region, 0)).sum()
        demand += d.sum()
        region = region - d
    return missing / demand

for b in (1, 1.5, 2, 2.5, 3, 6):
    print(f"{b:4} weeks: {lost(b):.2%} missing")`, done: 'The best place is between 2 and 3 weeks. The curve is steep on the left and flat on the right: it is much worse to be too careful with the regions than too generous. If you are not sure, send a bit more.' },
    { files: 1, task: 'The real returns. Calculate the share of the returned lines by age: week 1 (days below 7), week 2, and so on. Then find the age at which 90% are back.', start: IMP + R`
back = pd.read_csv("returns.csv")
sold = pd.read_csv("sold.csv")
print(len(back), "returns,", sold.lines.sum(), "lines sold")

age  =                                       # whole weeks: 0, 1, 2, ...
lag  =                                       # share of each age, sorted by age
print(lag.head(8).round(3).to_dict())
day90 =
print("90% are back after", day90, "days")`, check: R`
assert abs(lag.iloc[0] - ${plain(0.396179, 6)}) < 1e-3, "Whole weeks: back.days // 7. Then value_counts(normalize=True).sort_index()."
assert abs(lag.iloc[1] - 0.2666) < 1e-3
assert 28 < day90 < 31, "back.days.quantile(0.9)"`, hint: '<code>(back.days // 7).astype(int)</code>, <code>age.value_counts(normalize=True).sort_index()</code>, <code>back.days.quantile(0.9)</code>.', answer: IMP + R`
back = pd.read_csv("returns.csv")
sold = pd.read_csv("sold.csv")
print(len(back), "returns,", sold.lines.sum(), "lines sold")

age  = (back.days // 7).astype(int)          # whole weeks: 0, 1, 2, ...
lag  = age.value_counts(normalize=True).sort_index()
print(lag.head(8).round(3).to_dict())
day90 = back.days.quantile(0.9)
print("90% are back after", day90, "days")`, done: 'Four numbers describe most of it: 40, 27, 17 and 6%. If a shop gives its customers 30 days to return something, look for a small hill at day 28 to 30. People are punctual when money is waiting. Count the returns by day (<code>back.days.astype(int).value_counts()</code>): in this shop there is no such hill.' },
    { files: 1, task: 'Forecast the returns of a shoe shop with the lag distribution of the real shop. 1,000 pairs a week, 5,000 in week 4, 30% come back.', start: IMP + R`
back = pd.read_csv("returns.csv")
lag = (back.days // 7).clip(upper=9).astype(int).value_counts(normalize=True).sort_index().to_numpy()

sales = np.full(24, 1000.0)
sales[13] = 5000                              # the sale. Before it, 13 normal weeks
rate = 0.30

def returns(week):
    """sum over all ages k of rate * lag[k] * sales[week - k]"""
    return

R = np.array([returns(w) for w in range(10, 24)])
for w, x in zip(range(1, 15), R):
    print(f"week {w:2}: {x:6.0f}", "#" * int(x / 25))
print("more than usual, all together:", round((R - 300).sum()))`, check: R`
assert abs(returns(12) - 300) < 1e-6, "In a normal week all shadows add up to 300."
assert abs(returns(13) - (300 + 1200 * lag[0])) < 1e-6 and abs(returns(15) - (300 + 1200 * lag[2])) < 1e-6
assert abs((R - 300).sum() - 1200) < 1e-6`, hint: '<code>sum(rate * lag[k] * sales[week - k] for k in range(len(lag)))</code>', answer: IMP + R`
back = pd.read_csv("returns.csv")
lag = (back.days // 7).clip(upper=9).astype(int).value_counts(normalize=True).sort_index().to_numpy()

sales = np.full(24, 1000.0)
sales[13] = 5000                              # the sale. Before it, 13 normal weeks
rate = 0.30

def returns(week):
    """sum over all ages k of rate * lag[k] * sales[week - k]"""
    return sum(rate * lag[k] * sales[week - k] for k in range(len(lag)))

R = np.array([returns(w) for w in range(10, 24)])
for w, x in zip(range(1, 15), R):
    print(f"week {w:2}: {x:6.0f}", "#" * int(x / 25))
print("more than usual, all together:", round((R - 300).sum()))`, done: 'The 4,000 additional pairs bring 1,200 additional returns, and you know in which week. <code>np.convolve(sales, rate * lag)</code> does the same in one step. (The small hill at the end is not real: we put all returns after the ninth week into one place.)' },
    { task: 'Test the order with returns. Fill in the formula for the value <code>V</code> of a coat and for the best order. The simulation then sells, takes back and sells again.', start: IMP + R`from statistics import NormalDist

price, cost, rest, work = 1500, 700, 600, 60          # work: cost of one return
r, k = 0.35, 0.70                                     # returned; of these in time and good
mean, error = 800, 200                                # customers who order

V =
under, over = V - cost, cost - rest
z = NormalDist().inv_cdf(under / (under + over))
q =

def profit(q, winters=20000):
    g = np.random.default_rng(2)
    wants = np.maximum(0, g.normal(mean, error, winters)).round().astype(int)
    stock, money = np.full(winters, int(q)), np.full(winters, -cost * q, float)
    for _ in range(40):
        sold = np.minimum(wants, stock)
        back = g.binomial(sold, r)
        good = g.binomial(back, k)
        money += price * (sold - back) - work * back + rest * (back - good)
        wants, stock = wants - sold, stock - sold + good
    return (money + rest * stock).mean()

print(f"a coat is worth {V:.0f}, ratio {under / (under + over):.3f}, order {q:.0f}")
for name, x in {"for all orders": 1044, "for those who keep it": 679, "our formula": round(q)}.items():
    print(f"{name:22} {x:5} coats: {profit(x):9,.0f}")`, check: R`
assert abs(V - 1347.02) < .1, f"V = {V}. ((1 - r) * price + r * (1 - k) * rest - r * work) / (1 - r * k)"
assert abs(q - 771.35) < .1, "q = (1 - r * k) * (mean + z * error)"`, hint: '<code>((1 - r) * price + r * (1 - k) * rest - r * work) / (1 - r * k)</code> and <code>(1 - r * k) * (mean + z * error)</code>.', answer: IMP + R`from statistics import NormalDist

price, cost, rest, work = 1500, 700, 600, 60          # work: cost of one return
r, k = 0.35, 0.70                                     # returned; of these in time and good
mean, error = 800, 200                                # customers who order

V = ((1 - r) * price + r * (1 - k) * rest - r * work) / (1 - r * k)
under, over = V - cost, cost - rest
z = NormalDist().inv_cdf(under / (under + over))
q = (1 - r * k) * (mean + z * error)

def profit(q, winters=20000):
    g = np.random.default_rng(2)
    wants = np.maximum(0, g.normal(mean, error, winters)).round().astype(int)
    stock, money = np.full(winters, int(q)), np.full(winters, -cost * q, float)
    for _ in range(40):
        sold = np.minimum(wants, stock)
        back = g.binomial(sold, r)
        good = g.binomial(back, k)
        money += price * (sold - back) - work * back + rest * (back - good)
        wants, stock = wants - sold, stock - sold + good
    return (money + rest * stock).mean()

print(f"a coat is worth {V:.0f}, ratio {under / (under + over):.3f}, order {q:.0f}")
for name, x in {"for all orders": 1044, "for those who keep it": 679, "our formula": round(q)}.items():
    print(f"{name:22} {x:5} coats: {profit(x):9,.0f}")`, done: 'Now set <code>k = 0.9</code>: the returns are handled faster. The order falls, and the profit rises. So the hall for returns is not a cost. It is a small factory that makes coats.' },
    { files: 1, task: 'Bring the empty crates home. All missing crates must arrive, and no place can send more than it has.', start: R`from model import Model, total

extra   = {"Hanoi": 320, "Hai Phong": 140, "Da Nang": 160}
missing = {"HCMC": 380, "Can Tho": 180}
cost = {("Hanoi", "HCMC"): 22, ("Hanoi", "Can Tho"): 30, ("Hai Phong", "HCMC"): 20,
        ("Hai Phong", "Can Tho"): 27, ("Da Nang", "HCMC"): 12, ("Da Nang", "Can Tho"): 13}

m = Model("empty crates")
x = m.vars("send", cost)
for a in extra:
    m.add(                                    , a)
for b in missing:
    m.add(                                    , b)
m.min(total(cost[k] * x[k] for k in cost))
m.solve()
print(round(m.value), {k: round(x[k].value) for k in cost if x[k].value > 0.5})
print({p: round(m.price(p), 1) for p in list(extra) + list(missing)})`, check: R`
assert m.status == "optimal"
assert abs(m.value - 10740) < 1e-6, f"The lowest cost is 10,740, yours is {m.value}."`, hint: '<code>total(x[a, b] for b in missing) &lt;= extra[a]</code> and <code>total(x[a, b] for a in extra) == missing[b]</code>.', answer: R`from model import Model, total

extra   = {"Hanoi": 320, "Hai Phong": 140, "Da Nang": 160}
missing = {"HCMC": 380, "Can Tho": 180}
cost = {("Hanoi", "HCMC"): 22, ("Hanoi", "Can Tho"): 30, ("Hai Phong", "HCMC"): 20,
        ("Hai Phong", "Can Tho"): 27, ("Da Nang", "HCMC"): 12, ("Da Nang", "Can Tho"): 13}

m = Model("empty crates")
x = m.vars("send", cost)
for a in extra:
    m.add(total(x[a, b] for b in missing) <= extra[a], a)
for b in missing:
    m.add(total(x[a, b] for a in extra) == missing[b], b)
m.min(total(cost[k] * x[k] for k in cost))
m.solve()
print(round(m.value), {k: round(x[k].value) for k in cost if x[k].value > 0.5})
print({p: round(m.price(p), 1) for p in list(extra) + list(missing)})`, done: 'The prices of R3 are here as well. One more missing crate in Can Tho costs 29. One more empty crate in Da Nang would save 16. And all answers are whole numbers, although you did not ask for it.' }],
  drills: [
    /* Part 1: 0-3 */
    { s: 'All places at the same time', make: r => { const p = r.pick([90, 92, 95, 97, 98, 99]), n = r.int(3, 30); return { q: `Each of ${n} places has enough in ${p}% of the cycles, independently. In how many percent of the cycles is at least one place empty?`, num: 100 * (1 - (p / 100) ** n), tol: .1, hint: 'First calculate the chance that all have enough.', steps: [`All have enough: $${plain(p / 100, 2)}^{${n}} = ${fmt(100 * (p / 100) ** n, 1)}\\%$`, `At least one is empty: ${fmt(100 * (1 - (p / 100) ** n), 1)}%`] }; } },
    { s: 'Lines on the map', make: r => { const n = r.int(3, 20), m = r.int(10, 80), h = r.int(1, 3); return { q: `${n} suppliers, ${m} shops. How many lines do you save if everything goes through ${h === 1 ? 'one cross-dock' : `${h} cross-docks (each supplier drives to all of them, each shop is served by one)`}?`, num: n * m - (n * h + m), tol: .01, hint: 'Direct: n times m.', steps: [`Direct: ${n * m}`, `Through the middle: $${n} \\cdot ${h} + ${m} = ${n * h + m}$`, `Saved: ${n * m - n * h - m}`] }; } },
    { s: 'How full is the truck?', make: r => { const n = r.int(4, 15), m = r.int(10, 40), q = r.int(2, 30) * 10, C = r.pick([8000, 10000, 12000]), k = r.int(0, 1), v = k ? n * q / C : q / C; return { q: `Each of ${n} suppliers sends ${q} kg a week to each of ${m} shops. A truck carries ${fmt(C)} kg. How full (in %) is a truck ${k ? 'from the cross-dock to one shop, once a week' : 'from one supplier directly to one shop, once a week'}?`, num: 100 * v, tol: .1, hint: k ? 'The goods of all suppliers for this shop are on it.' : 'Only one supplier and one shop.', steps: [k ? `$${n} \\cdot ${q} = ${fmt(n * q).replace(/,/g, '{,}')}$ kg` : `${q} kg`, `$/ ${C} = ${fmt(100 * v, 1)}\\%$`] }; } },
    { s: 'Is the stop worth it?', make: r => { const t = r.int(2, 9) * 100, k = r.int(3, 12), h = r.int(4, 20) * 10, T = r.int(1, 3), v = k * t - (T * t + h); return { q: `${k} nearly empty trucks drive to a shop every week, ${t} for each trip. Through a cross-dock ${T} truck${T > 1 ? 's' : ''} would be enough, and the work in the hall costs ${h}. (The trips of the suppliers to the hall are paid by others.) How much do you save a week?`, num: v, tol: .01, hint: 'Before and after.', steps: [`Before: ${k * t}`, `After: $${T} \\cdot ${t} + ${h} = ${T * t + h}$`, `Saved: ${v}`] }; } },
    /* Part 2: 4-8 */
    { s: 'When must it leave?', make: r => { const w = r.int(4, 12), L = r.int(1, 3), P = r.int(0, 1), S = r.int(2, 5), v = w - L - (P ? S : 0); return { q: `The lamps must arrive in the region in week ${w}. The truck needs ${L} week${L > 1 ? 's' : ''}. ${P ? `The center has nothing left, and the ship needs ${S} weeks. In which week must the center order? (0 or less: too late.)` : 'In which week must they leave the center?'}`, num: v, tol: .01, hint: 'Go backwards in time.', steps: [`Leave the center: week $${w} - ${L} = ${w - L}$`, P ? `Order the ship: week $${w - L} - ${S} = ${v}$` : ''].filter(Boolean) }; } },
    { s: 'What must arrive?', make: r => { const s = r.int(5, 30) * 10, d = r.int(5, 30) * 10, ss = r.int(2, 10) * 10, q = r.pick([20, 25, 40, 50]), m = Math.max(0, d + ss - s), v = Math.ceil(m / q) * q; return { q: `A region has ${s} lamps, will sell ${d} this week and wants to keep at least ${ss}. Lamps come in layers of ${q}. How many must arrive?`, num: v, tol: .01, hint: 'First what is missing, then whole layers.', steps: [`$${d} + ${ss} - ${s} = ${d + ss - s}$`, m ? `Rounded up to layers of ${q}: ${v}` : 'Nothing is missing: 0'] }; } },
    { s: 'The bottom line of a table', make: r => { const d = Array.from({ length: 4 }, () => r.int(4, 15) * 10), s = r.int(4, 25) * 10, ss = r.int(2, 6) * 10, L = r.int(1, 2), w = r.int(1, 4 - L), t = drp(d, s, 0, ss, L, 10); return { q: `Forecast for weeks 1 to 4: ${d.join(', ')}. Stock ${s}, nothing on the road, minimum ${ss}. The truck needs ${L} week${L > 1 ? 's' : ''}, single boxes of 10 are possible. How much must leave the center in week ${w}?`, num: t.send[w - 1], tol: .01, hint: `This is what must arrive in week ${w + L}.`, steps: [`Stock at the end without help: ${(() => { let x = s; return d.map(q => x -= q).join(', '); })()}`, `Must arrive: ${t.need.map((x, i) => `week ${i + 1}: ${x}`).join(', ')}`, `Leaves in week ${w}: ${t.send[w - 1]}`] }; } },
    { s: 'The demand of the center', make: r => { const L = [1, 2, r.int(1, 3)], n = L.map(() => Array.from({ length: 6 }, () => r.int(1, 20) * 10)), w = r.int(1, 3), v = sum(L.map((l, i) => n[i][w - 1 + l])); return { q: `Must arrive in weeks 1 to 6: ${n.map((x, i) => `region ${'ABC'[i]} (road ${L[i]} week${L[i] > 1 ? 's' : ''}): ${x.join(', ')}`).join('; ')}. How much leaves the center in week ${w}?`, num: v, tol: .01, hint: 'For each region, look the weeks on the road further to the right.', steps: L.map((l, i) => `Region ${'ABC'[i]}: week ${w + l}, ${n[i][w - 1 + l]}`).concat(`Together ${v}`) }; } },
    { s: 'The first empty week', make: r => { for (;;) { const s = r.int(8, 25) * 100, d = Array.from({ length: 6 }, () => r.int(3, 9) * 100), ss = r.int(1, 4) * 100; let x = s, w = 0; for (let i = 0; i < 6 && !w; i++) { x -= d[i]; if (x < ss) w = i + 1; } if (!w || w < 2) continue; const T = r.int(1, 4), k = r.int(0, 1); return { q: `The center has ${fmt(s)} lamps, and must send ${d.map(q => fmt(q)).join('; ')} in the next six weeks. It wants to keep ${ss}. ${k ? `The ship needs ${T} week${T > 1 ? 's' : ''}. In which week must it order? (0 or less: too late.)` : 'In which week does it fall below its minimum?'}`, num: k ? w - T : w, tol: .01, hint: 'Subtract week by week.', steps: [`Stock: ${(() => { let y = s; return d.slice(0, w).map(q => fmt(y -= q)).join('; '); })()}`, `Week ${w} is the first below ${ss}`, k ? `Order in week $${w} - ${T} = ${w - T}$` : ''].filter(Boolean) }; } } },
    /* Part 3: 9-12 */
    { s: 'One z for all', make: r => { const n = r.int(3, 4), m = Array.from({ length: n }, () => r.int(10, 60) * 10), s = Array.from({ length: n }, () => r.int(2, 15) * 10), k = Array.from({ length: n }, () => r.int(0, 8) * 10), z = r.int(-8, 18) / 10, A = Math.round(sum(m) + z * sum(s) - sum(k)); return { q: `Needs ${m.join(', ')}; errors ${s.join(', ')}; stock now ${k.join(', ')}. ${A} lamps have arrived. Which $z$ is the same for all?`, num: (A + sum(k) - sum(m)) / sum(s), tol: .01, hint: 'All lamps minus all needs, divided by all errors.', steps: [`All lamps: $${A} + ${sum(k)} = ${A + sum(k)}$`, `$z = \\frac{${A + sum(k)} - ${sum(m)}}{${sum(s)}} = ${fmt((A + sum(k) - sum(m)) / sum(s), 2)}$`] }; } },
    { s: 'How much goes on the truck?', make: r => { const m = r.int(10, 80) * 10, s = r.int(2, 20) * 10, k = r.int(0, Math.floor(m / 20)) * 10, z = r.int(0, 20) / 10, v = m + z * s - k; return { q: `A region needs ${m} until the next ship, with an error of ${s}, and has ${k}. The common $z$ is ${fmt(z, 1)}. How many lamps does it get?`, num: v, tol: .5, hint: 'Its level minus its stock.', steps: [`Level: $${m} + ${plain(z, 1)} \\cdot ${s} = ${fmt(m + z * s)}$`, `Minus ${k}: ${fmt(v)}`] }; } },
    { s: 'Move some lamps', make: r => { const a = r.int(2, 30), b = r.int(35, 95), n = r.int(1, 9), c = r.int(2, 9) * 100; return { q: `Region A runs out with a chance of ${a}%, region B with ${b}%. ${n} lamp${n > 1 ? 's' : ''} go${n > 1 ? '' : 'es'} from A to B (so few that the chances do not change). A lost sale costs ${c}. How much do you save on average?`, num: n * (b - a) / 100 * c, tol: .5, hint: 'What B wins minus what A loses.', steps: [`$${n} \\cdot (${plain(b / 100, 2)} - ${plain(a / 100, 2)}) \\cdot ${c} = ${fmt(n * (b - a) / 100 * c).replace(/,/g, '{,}')}$`] }; } },
    { s: 'What do the orders say?', make: r => { const n = r.int(10, 60) * 10, p = r.pick([50, 60, 70, 75, 80, 90]), k = r.int(1, 2); return { q: `Every region gets ${p}% of what it orders. A region really needs ${n}. ${k === 1 ? 'How much does it order to get it?' : `It thinks that the others do the same, and the share will fall to ${p - 10}%. How much does it order?`}`, num: n / ((k === 1 ? p : p - 10) / 100), tol: .5, hint: 'Order times share = need.', steps: [`$${n} / ${plain((k === 1 ? p : p - 10) / 100, 2)} = ${fmt(n / ((k === 1 ? p : p - 10) / 100))}$`] }; } },
    /* Part 4: 13-16 */
    { s: 'Up to b weeks', make: r => { const m = r.int(5, 40) * 10, b = r.int(2, 8) / 2, s = r.int(0, 30) * 10, v = Math.max(0, (b + 1) * m - s); return { q: `A region sells ${m} a week. It is filled up to ${fmt(b, 1)} weeks plus one week on the road. It has ${s} (with the lamps on the road). How much does the center send?`, num: v, tol: .1, hint: 'Never less than 0.', steps: [`Level: $${plain(b + 1, 1)} \\cdot ${m} = ${fmt((b + 1) * m)}$`, `Minus ${s}: ${fmt((b + 1) * m - s)}${(b + 1) * m < s ? ', so 0' : ''}`] }; } },
    { s: 'The same weeks for all', make: r => { const m = Array.from({ length: 3 }, () => r.int(5, 30) * 10), w = r.int(10, 25) / 10, k = m.map(x => Math.round(x * r.int(1, 9) / 10 / 10) * 10), A = Math.round(sum(m) * w - sum(k)); return { q: `Three regions sell ${m.join(', ')} a week and have ${k.join(', ')}. The center has only ${A} lamps left. To how many weeks of sales can all three be filled?`, num: (A + sum(k)) / sum(m), tol: .01, hint: 'All lamps together, divided by all sales.', steps: [`$${A} + ${sum(k)} = ${A + sum(k)}$`, `$/ ${sum(m)} = ${fmt((A + sum(k)) / sum(m), 2)}$ weeks`] }; } },
    { s: 'Help from the neighbor?', make: r => { const a = r.int(1, 40), b = r.int(20, 98), c = r.int(2, 9) * 100, t = r.int(2, 20) * 10; return { q: `A lost sale costs ${c}. A trip from A to B costs ${t} per lamp. A runs out with a chance of ${a}%, B with ${b}%. How much do you win per lamp if you send it? (Negative: do not send.)`, num: (b - a) / 100 * c - t, tol: .5, hint: '$(P_B - P_A)\\,c - t$', steps: [`$${plain((b - a) / 100, 2)} \\cdot ${c} - ${t} = ${fmt((b - a) / 100 * c - t, 1)}$`] }; } },
    { s: 'The lost pieces of a year', make: r => { const d = r.int(3, 20) * 100, a = r.int(80, 200) / 100, b = r.int(20, 75) / 100, g = r.int(1, 9) * 100; return { q: `The network sells ${fmt(d)} a week, 50 weeks a year. "Send all" loses ${fmt(a, 2)}% of the demand, "keep some back" ${fmt(b, 2)}%. A lost sale costs ${g} thousand VND. How many million VND a year does the better rule save?`, num: d * 50 * (a - b) / 100 * g / 1000, tol: .1, hint: 'Pieces saved, times cost.', steps: [`Pieces: $${d} \\cdot 50 \\cdot ${plain((a - b) / 100, 4)} = ${fmt(d * 50 * (a - b) / 100, 1)}$`, `Times ${g}: ${fmt(d * 50 * (a - b) / 100 * g / 1000, 1)} million`] }; } },
    /* Part 5: 17-20 */
    { s: 'How many will still come?', make: r => { const p = [r.int(30, 50), r.int(20, 30), r.int(8, 18)], S = r.int(5, 60) * 100, q = r.int(5, 40), a = r.int(1, 3), seen = sum(p.slice(0, a)), v = S * q / 100 * (1 - seen / 100); return { q: `${p[0]}% of the returns come in the first week after the sale, ${p[1]}% in the second, ${p[2]}% in the third. You sold ${fmt(S)} pieces ${a === 1 ? 'one full week' : a + ' full weeks'} ago, and ${q}% come back in the end. How many are still on their way?`, num: v, tol: .5, hint: 'All returns minus the share that should be back by now.', steps: [`All returns: ${fmt(S * q / 100)}`, `Back by now: ${seen}%`, `Still to come: ${fmt(v)}`] }; } },
    { s: 'Correct the young month', make: r => { const seen = r.pick([40, 50, 60, 65, 70, 80]), S = r.int(5, 60) * 100, b = r.int(5, 90); return { q: `Of ${fmt(S)} pieces sold last week, ${b} are back. As a rule, ${seen}% of the returns are back at this age. Which share of the sales (in %) will come back in the end?`, num: 100 * b / (seen / 100) / S, tol: .02, hint: 'First the final number of returns.', steps: [`$${b} / ${plain(seen / 100, 2)} = ${fmt(b / (seen / 100), 1)}$`, `$/ ${S} = ${fmt(100 * b / (seen / 100) / S, 2)}\\%$`] }; } },
    { s: 'Add the shadows', make: r => { const p = r.pick([[50, 30, 20], [40, 40, 20], [60, 30, 10], [50, 25, 25]]), S = [r.int(5, 30) * 100, r.int(5, 30) * 100, r.int(5, 30) * 100], q = r.pick([10, 20, 25, 30, 40]), v = q / 100 * (p[0] * S[2] + p[1] * S[1] + p[2] * S[0]) / 100; return { q: `Sales in weeks 1, 2, 3: ${S.map(x => fmt(x)).join('; ')}. ${q}% come back: ${p[0]}% of them in the same week, ${p[1]}% one week later, ${p[2]}% two weeks later. How many returns come in week 3?`, num: v, tol: .5, hint: 'Week 3 itself, then week 2, then week 1.', steps: [`$${plain(q / 100, 2)} \\cdot (${plain(p[0] / 100, 2)} \\cdot ${S[2]} + ${plain(p[1] / 100, 2)} \\cdot ${S[1]} + ${plain(p[2] / 100, 2)} \\cdot ${S[0]}) = ${fmt(v)}$`] }; } },
    { s: 'What must be ordered?', make: r => { const d = r.int(8, 60) * 100, R0 = r.int(1, 12) * 50, g = r.int(5, 9) * 10, s = r.int(0, 8) * 50, v = d - s - R0 * g / 100; return { q: `Next week ${fmt(d)} pairs will be sold. ${s} are in stock. ${R0} returns are expected in time, and ${g}% of them are as good as new. How many new pairs do you need?`, num: v, tol: .5, hint: 'The good returns are stock.', steps: [`Good returns: ${fmt(R0 * g / 100)}`, `$${d} - ${s} - ${plain(R0 * g / 100)} = ${fmt(v)}$`] }; } },
    /* Part 6: 21-26 */
    { s: 'The price of waiting', make: r => { const v = r.int(2, 30) * 50, l = r.int(1, 8) / 2, w = r.int(2, 16); return { q: `A returned product is worth ${v}. It loses ${fmt(l, 1)}% of its value each week. How much is lost in ${w} weeks?`, num: v * (1 - (1 - l / 100) ** w), tol: .1, hint: 'Each week leaves the same share.', steps: [`Left: $${v} \\cdot ${plain(1 - l / 100, 3)}^{${w}} = ${fmt(v * (1 - l / 100) ** w, 1)}$`, `Lost: ${fmt(v * (1 - (1 - l / 100) ** w), 1)}`] }; } },
    { s: 'Repair or sell as it is?', make: r => { const p = r.int(10, 60) * 10, c = r.int(1, 12) * 10, w = r.int(2, 14), l = r.int(1, 6) / 2, a = r.int(3, 30) * 10, x = p * (1 - l / 100) ** w - c; return { q: `Repair: work ${c}, ${w} weeks, then it sells for ${p} at the prices of today, but these fall by ${fmt(l, 1)}% a week. Or sell it as it is today for ${a}. How much more does the repair bring? (Negative: less.)`, num: x - a, tol: .2, hint: 'Price after the waiting time, minus the work.', steps: [`$${p} \\cdot ${plain(1 - l / 100, 3)}^{${w}} - ${c} = ${fmt(x, 1)}$`, `Minus ${a}: ${fmt(x - a, 1)}`] }; } },
    { s: 'What is a box of returns worth?', make: r => { const n = r.int(2, 9) * 100, a = r.int(10, 60), b = r.int(10, 90 - a), pa = r.int(5, 20) * 10, pb = Math.round(pa * r.int(2, 6) / 10 / 5) * 5, h = r.int(1, 9), v = n * (a * pa + b * pb) / 100 - n * h; return { q: `${n} returns: ${a}% are as good as new (${pa} each), ${b}% can be sold cheaply (${pb} each), the rest is scrap. Handling costs ${h} for each piece. What do you earn?`, num: v, tol: .5, hint: 'The handling must be paid for all.', steps: [`New: ${fmt(n * a / 100 * pa)}, cheap: ${fmt(n * b / 100 * pb)}`, `Handling: ${fmt(n * h)}`, `Together ${fmt(v)}`] }; } },
    { s: 'From which share on do you lose?', make: r => { const m = r.int(5, 40), c = r.int(4, 30), s = r.int(1, m - 2); return { q: `A sold and kept product brings a margin of ${m}. Sending it costs ${s} in any case. A return costs ${c} more, and brings no margin. At which share of returns (in %) is the profit zero?`, num: 100 * (m - s) / (m + c), tol: .1, hint: `$(1 - r) \\cdot ${m} - ${s} - r \\cdot ${c} = 0$`, steps: [`$r = \\frac{${m} - ${s}}{${m} + ${c}} = ${fmt(100 * (m - s) / (m + c), 1)}\\%$`] }; } },
    { s: 'How many orders does a coat serve?', make: r => { const a = r.int(2, 12) * 5, k = r.int(3, 9) * 10, D = r.int(4, 40) * 100, j = r.int(0, 1), x = a / 100 * k / 100; return { q: `${a}% of the orders come back, and ${k}% of these can be sold again in time. ${j ? `How many coats do you need for ${fmt(D)} orders (without safety stock)?` : 'How many orders does one coat serve on average?'}`, num: j ? D * (1 - x) : 1 / (1 - x), tol: j ? 1 : .005, hint: 'One coat serves $1 + rk + (rk)^2 + \\dots$ orders.', steps: [`$rk = ${plain(x, 3)}$`, j ? `$${D} \\cdot (1 - ${plain(x, 3)}) = ${fmt(D * (1 - x))}$` : `$\\frac{1}{1 - ${plain(x, 3)}} = ${fmt(1 / (1 - x), 3)}$`] }; } },
    { s: 'The value of a coat with returns', make: r => { const p = r.int(8, 20) * 10, s = r.int(1, 5) * 10, c = r.int(1, 9), a = r.pick([.2, .3, .4, .5]), k = r.pick([.5, .6, .8]), v = ((1 - a) * p + a * (1 - k) * s - a * c) / (1 - a * k); return { q: `Price ${p}, rest value ${s}, a return costs ${c}. ${fmt(a * 100)}% come back, ${fmt(k * 100)}% of these can be sold again. How much does one coat bring if there are always customers?`, num: v, tol: .05, hint: 'One round, divided by $1 - rk$.', steps: [`One round: $${plain(1 - a, 1)} \\cdot ${p} + ${plain(a * (1 - k), 2)} \\cdot ${s} - ${plain(a, 1)} \\cdot ${c} = ${fmt((1 - a) * p + a * (1 - k) * s - a * c, 2)}$`, `Divided by ${plain(1 - a * k, 2)}: ${fmt(v, 2)}`] }; } },
    /* Part 7: 27-31 */
    { s: 'How many crates?', make: r => { const d = r.int(5, 60) * 10, L = [r.int(1, 4), r.int(1, 5), r.int(3, 14), r.int(1, 5)], x = r.int(0, 20); return { q: `${d} crates are filled a day. A crate spends ${L[0]} days in the factory, ${L[1]} on the road, ${L[2]} in the shop and ${L[3]} on the way back. ${x ? `You want ${x}% more for bad days. ` : ''}How many crates do you need?`, num: d * sum(L) * (1 + x / 100), tol: 1, hint: 'Little: crates per day times days.', steps: [`Circle: ${sum(L)} days`, `$${d} \\cdot ${sum(L)}${x ? ` \\cdot ${plain(1 + x / 100, 2)}` : ''} = ${fmt(d * sum(L) * (1 + x / 100)).replace(/,/g, '{,}')}$`] }; } },
    { s: 'The life of a crate', make: r => { const q = r.int(1, 16) / 2, c = r.int(4, 20) * 10, w = r.int(5, 40) / 10; return { q: `A crate costs ${c}. On each trip ${fmt(q, 1)}% are lost. The way back and washing cost ${fmt(w, 1)} per trip. What does one trip cost?`, num: c * q / 100 + w, tol: .02, hint: 'On average a crate makes 1/q trips.', steps: [`Trips: $1 / ${plain(q / 100, 3)} = ${fmt(100 / q, 1)}$`, `$${c} \\cdot ${plain(q / 100, 3)} + ${plain(w, 1)} = ${fmt(c * q / 100 + w, 2)}$`] }; } },
    { s: 'Crate or box?', make: r => { const c = r.int(5, 20) * 10, w = r.int(5, 30) / 10, b = w + r.int(5, 40) / 10; return { q: `A crate costs ${c}, its way back ${fmt(w, 1)} per trip. A cardboard box costs ${fmt(b, 1)}. Up to which loss per trip (in %) is the crate cheaper?`, num: 100 * (b - w) / c, tol: .02, hint: `$${c}\\,q + ${plain(w, 1)} = ${plain(b, 1)}$`, steps: [`$q = \\frac{${plain(b, 1)} - ${plain(w, 1)}}{${c}} = ${fmt(100 * (b - w) / c, 2)}\\%$`] }; } },
    { s: 'What does a faster circle bring?', make: r => { const d = r.int(5, 60) * 10, k = r.int(1, 6), c = r.int(4, 15) * 10; return { q: `${d} crates a day. The shops give them back ${k} day${k > 1 ? 's' : ''} earlier. A new crate costs ${c} thousand VND. How many million VND do you not have to spend on new crates?`, num: d * k * c / 1000, tol: .1, hint: 'How many crates become free?', steps: [`$${d} \\cdot ${k} = ${fmt(d * k).replace(/,/g, '{,}')}$ crates`, `Times ${c}: ${fmt(d * k * c / 1000, 1)} million`] }; } },
    { s: 'Who goes the long way?', make: r => { const a = r.int(2, 9) * 10, b = r.int(2, 9) * 10, T = [[r.int(10, 30), r.int(10, 40)], [r.int(10, 30), r.int(10, 40)]], X = r.int(2, 9) * 10, x1 = Math.min(X, a + b - 10); let bst = Infinity, y = 0; for (let i = 0; i <= Math.min(a, x1); i += 10) { if (x1 - i > b) continue; const c = i * T[0][0] + (a - i) * T[0][1] + (x1 - i) * T[1][0] + (b - x1 + i) * T[1][1]; if (c < bst) { bst = c; y = i; } } return { q: `Place A has ${a} empty crates, place B ${b}. ${x1} are needed in X, the other ${a + b - x1} in Y. Cost per crate: A to X ${T[0][0]}, A to Y ${T[0][1]}, B to X ${T[1][0]}, B to Y ${T[1][1]}. What is the lowest cost?`, num: bst, tol: .01, hint: 'Compare the differences: how much more does each place pay for Y than for X?', steps: [`A: $${T[0][1]} - ${T[0][0]} = ${T[0][1] - T[0][0]}$, B: $${T[1][1]} - ${T[1][0]} = ${T[1][1] - T[1][0]}$. The place with the smaller difference should go to Y`, `A sends ${y} to X and ${a - y} to Y, B sends ${x1 - y} and ${b - x1 + y}: ${fmt(bst)}`] }; } }],
  quiz: [
    { q: 'The country has enough stock, but one region is empty again and again. What is most likely wrong?', opts: [['How the stock is shared out among the places', 'The amount is not the problem.'], ['The total stock', 'It is enough.'], ['The customers of this region', 'They only buy.']] },
    { q: 'Eight suppliers and 50 shops. How many lines are there through one cross-dock?', num: 58, tol: .01, hint: 'n + m', why: '8 + 50 = 58, and 400 directly' },
    { q: 'What makes a cross-dock different from a warehouse?', opts: [['Nothing stays there. Goods leave within hours', 'So it must be known in advance where they go.'], ['It is larger', 'It is often long and narrow.'], ['It is only for food', 'Food likes it, but not only food.']] },
    { q: 'What does DRP use as the demand of the central warehouse?', opts: [['The planned deliveries to the regions', 'Added up, and shifted by the time on the road.'], ['The average sales of the center in the last year', 'Then it sees only the waves of the past.'], ['The largest order of the regions', 'It needs all of them, with their weeks.']] },
    { q: 'Lamps must arrive in Hanoi in week 9. The truck needs 2 weeks. The center must order them 4 weeks before they leave. In which week?', num: 3, tol: .01, hint: '9 − 2 − 4', why: '9 − 2 = 7, 7 − 4 = 3' },
    { q: 'There are too few lamps. Which share-out loses the fewest sales?', opts: [['The one in which all regions run out with the same chance', 'As long as two chances differ, moving a lamp helps.'], ['The one in which all get the same percentage of their orders', 'And next time all of them order more.'], ['The one in which the largest region is served first', 'It gets a cushion, and the others get nothing.']] },
    { q: 'Needs 300 and 500, errors 50 and 150, nothing in stock, 900 lamps. What is $z$?', num: .5, tol: .005, hint: '(900 − 800) / 200', why: '100 / 200 = 0.5' },
    { q: 'The center is empty in the week before each ship. What does this tell you?', opts: [['Perhaps nothing is wrong. Look at the lost sales in the regions', 'A lamp in the center cannot be sold.'], ['The safety stock of the center is too small', 'In the best plan it was empty in 24% of the weeks.'], ['The ship is too small', 'You would see this in the regions.']] },
    { q: 'The share of returns looks lowest in the last two weeks of the report. Why?', opts: [['These sales had little time to come back', 'The end of the data hides what will still happen.'], ['The quality became better', 'Possible, but you cannot see it here.'], ['Customers forget to send things back', 'Then it would be the same in older weeks.']] },
    { q: '60 pieces of last week’s sales are back. As a rule 40% of the returns come in the first week. How many returns do you expect in the end?', num: 150, tol: .5, hint: '60 is 40%.', why: '60 / 0.4 = 150' },
    { q: 'Which returns should go the fast and expensive way?', opts: [['Those that lose value quickly, like phones and fashion', 'For them a week costs more than the truck.'], ['The heavy ones', 'Weight makes the fast way more expensive.'], ['All of them', 'For a garden chair it is wasted money.']] },
    { q: 'You need 200 crates a day, and the circle takes 12 days. How many crates are in the circle?', num: 2400, tol: .5, hint: 'Little’s law', why: '200 · 12' },
    { q: 'What is the most important effect of a deposit on crates?', opts: [['More crates come back, and earlier', 'So you buy fewer new ones.'], ['The customer pays for the washing', 'He gets the money back.'], ['The company earns interest', 'A little. This is not the reason.']] }],
  handoff: ['s20', 'All day you have sent trucks, ships and empty crates through this lesson, and each of them had a price that fell from the sky. Where does it come from? Why can a box from Hanoi to HCMC cost more than one back? S20 looks at the bill of the carrier.'],
  figs: {
    lines(b) { figure(b, 'Direct, or through the middle?', 'Left: every supplier to every shop. Right: one stop. A truck carries 10,000 kg, and each supplier sends each shop the same amount a week.'); let n = 5, m = 12, q = 300; const two = el('<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:6px 20px"></div>'), A_ = el('<div></div>'), B_ = el('<div></div>'), say = el('<p class="say" role="status"></p>'); two.append(A_, B_); b.append(two); const Y = (i, k, h) => 16 + (h - 32) * (k === 1 ? .5 : i / (k - 1)), dots = (w, h) => Array.from({ length: n }, (_, i) => `<circle cx="18" cy="${Y(i, n, h)}" r="6" fill="var(--navy)"/>`).join('') + Array.from({ length: m }, (_, j) => `<circle cx="${w - 18}" cy="${Y(j, m, h)}" r="4.500" fill="var(--teal)"/>`).join(''), P = plot(A_, 220, w => Array.from({ length: n * m }, (_, k) => `<path d="M18 ${Y(k % n, n, 220)}L${w - 18} ${Y(k / n | 0, m, 220)}" stroke="var(--soft)" stroke-width="1" opacity=".45"${n * m <= 90 ? ` data-go="3.2,soft,1,2.6,1,1"` : ''}/>`).join('') + dots(w, 220), 'Many crossing lines', true), Q = plot(B_, 220, w => Array.from({ length: n }, (_, i) => `<path d="M18 ${Y(i, n, 220)}L${w / 2} 110" stroke="var(--navy)" stroke-width="2.500" data-go="3.2,navy,1,5,1,1"/>`).join('') + Array.from({ length: m }, (_, j) => `<path d="M${w / 2} 110L${w - 18} ${Y(j, m, 220)}" stroke="var(--teal)" stroke-width="2" data-go="3.2,teal,1,4,1,1"/>`).join('') + dots(w, 220) + `<rect x="${w / 2 - 14}" y="96" width="28" height="28" rx="6" fill="var(--hot)"/>`, 'All lines meet in one point', true), go = () => { P(); Q(); const f1 = q / 10000, f2 = n * q / 10000, f3 = m * q / 10000; say.innerHTML = `Direct: <b>${n * m} lines</b>, each truck ${pc(Math.min(1, f1))} full. With a stop: <b>${n + m} lines</b>, ${pc(Math.min(1, f3 > 1 ? 1 : f3))} full on the way in and ${pc(Math.min(1, f2))} on the way out. ${f1 >= .8 ? '<b>The direct trucks are nearly full. The stop only costs time.</b>' : ''}`; }; b.append(say); controls(b, range('Suppliers', { min: 1, max: 15, value: n }, v => { n = v; go(); }), range('Shops', { min: 2, max: 30, value: m }, v => { m = v; go(); }), range('kg per supplier and shop', { min: 100, max: 10000, step: 100, value: q, show: v => fmt(v) }, v => { q = v; go(); })); go(); },
    plan(b) { figure(b, 'Eight weeks of the center', 'Bars: what must leave for the five regions. Line: stock of the center at the end of the week. Add a promotion in Hanoi in week 6.'); let x = 0; const say = el('<p class="say" role="status"></p>'), COL = ['teal', 'navy', 'blue', 'soft', 'hot'], draw = plot(b, 300, w => { const N = net(x), f = frame(w, 300, [.4, 8.6, [1, 2, 3, 4, 5, 6, 7, 8], 'week'], [0, 2600, [0, 500, 1000, 1500, 2000, 2500], 'lamps'], 46), bw = Math.min(40, (w - 60) / 12); let o = f.grid; for (let t = 0; t < 8; t++) { let y = 0; N.T.forEach((r, i) => { const q = r.send[t]; if (q) { o += `<rect x="${f.X(t + 1) - bw / 2}" y="${f.Y(y + q)}" width="${bw}" height="${Math.max(0, f.Y(y) - f.Y(y + q) - 1)}" fill="var(--${COL[i]})"/>`; y += q; } }); } return o + `<path d="M${f.X(.4)} ${f.Y(CEN.ss)}H${f.X(8.6)}" stroke="var(--soft)" stroke-dasharray="4 4"/><path d="M${N.c.end.map((s, t) => f.X(t + 1) + ' ' + f.Y(s)).join('L')}" fill="none" stroke="var(--ink)" stroke-width="2.500"/>` + N.c.end.map((s, t) => `<circle cx="${f.X(t + 1)}" cy="${f.Y(s)}" r="4.500" fill="var(--ink)"/>`).join(''); }, 'Stacked bars for eight weeks and the stock line of the center', true), go = () => { draw(); const N = net(x), k = N.c.order.findIndex(q => q), a = N.c.order.map((q, i) => q ? `${fmt(q)} in week ${i + 1}` : '').filter(Boolean).join(' and '); say.innerHTML = `Leaves the center: ${N.need.map(q => fmt(q)).join(' · ')}. Order from the ship: <b>${a}</b>. ${k === 0 ? '<b class="warn">That is today.</b>' : 'You have a week to think.'}`; }; b.append(legend([...REG.map((r, i) => [r[0], `var(--${COL[i]})`]), ['Stock', 'var(--ink)']]), say); controls(b, range('More lamps for Hanoi, week 6', { min: 0, max: 400, step: 20, value: 0 }, v => { x = v; go(); })); go(); },
    fair(b) { figure(b, 'Share out the ship', 'Violet: what the region has. Green: what it gets. The number: its chance of running out before the next ship.'); let A = 2300, k = 'first'; const host = el('<div></div>'), say = el('<p class="say" role="status"></p>'), go = () => { const x = share(A, k), W = 1500; host.innerHTML = FAIR.map(([n, m, s, st], i) => { const l = st + x[i], p = 1 - cdf((l - m) / s); return `<div style="display:grid;grid-template-columns:78px 1fr 48px;gap:10px;align-items:center;margin:10px 0;font-size:15px"><span>${n}</span><span style="position:relative;height:24px;background:var(--line);border-radius:7px;overflow:hidden"><u style="position:absolute;left:0;top:0;bottom:0;width:${st / W * 100}%;background:var(--navy)"></u><u style="position:absolute;left:${st / W * 100}%;top:0;bottom:0;width:${x[i] / W * 100}%;background:var(--teal);opacity:.75"></u><u style="position:absolute;left:${m / W * 100}%;top:0;bottom:0;width:3px;background:var(--ink)"></u></span><b class="${p > .5 ? 'warn' : ''}">${pc(p)}</b></div>`; }).join('') + '<p class="soft" style="font-size:14px;margin:4px 0 0">The mark shows the average need of the region.</p>'; say.innerHTML = `Sent: ${x.map((q, i) => `${FAIR[i][0]} ${fmt(q)}`).join(', ')}. On average <b>${fmt(lost(x))} lamps will be missing</b>.`; }; b.append(host, say); controls(b, seg('Rule', [['first', 'First call'], ['size', 'By size'], ['chance', 'Equal chance']], 'first', v => { k = v; go(); }), range('Lamps on the ship', { min: 1200, max: 3000, step: 50, value: A, show: v => fmt(v) }, v => { A = v; go(); })); go(); },
    hold(b) { figure(b, 'How far do you fill the regions?', 'The share of the demand that finds an empty shelf. Always the same total stock.'); let i = 5; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 270, w => { const f = frame(w, 270, [.8, 6.2, [1, 2, 3, 4, 5, 6], 'weeks'], [0, 6, [0, 1, 2, 3, 4, 5, 6], 'missing', v => v + '%'], 40), P = HOLD_.filter(h => h[1] < 6); return f.grid + `<path d="M${f.X(1.4)} ${f.Y(6)}L${P.map(h => f.X(h[0]) + ' ' + f.Y(h[1])).join('L')}" fill="none" stroke="var(--teal)" stroke-width="3"/>` + P.map(h => `<circle cx="${f.X(h[0])}" cy="${f.Y(h[1])}" r="4" fill="var(--teal)"/>`).join('') + (HOLD_[i][1] < 6 ? `<circle data-k="p" cx="${f.X(HOLD_[i][0])}" cy="${f.Y(HOLD_[i][1])}" r="9" fill="var(--hot)"/>` : `<text data-k="p" x="${f.X(1.15)}" y="${f.Y(5.5)}" text-anchor="middle" font-size="15" font-weight="700" style="fill:var(--hot)">↑</text>`); }, 'A curve that falls steeply until 2.5 weeks and then rises slowly'), go = () => { draw(); const [x, m, e] = HOLD_[i]; say.innerHTML = `${x === 6 ? 'Everything leaves on the first day' : `Fill up to ${fmt(x, 2)} weeks`}: <b>${fmt(m, 2)}% missing</b>. The center is empty in ${e}% of the weeks. ${x === 2.5 ? '<b>The best one.</b>' : x < 1.6 ? 'The lamps lie in the center, and the shelves are empty.' : ''}`; }; b.append(say); controls(b, range('Weeks', { min: 0, max: HOLD_.length - 1, value: i, show: v => v === 8 ? 'all' : fmt(HOLD_[v][0], 2) }, v => { i = v; go(); })); go(); },
    lag(b) { figure(b, '1,204 returns', 'Each bar is one day after the sale. Move the line.'); let d = 14; const D = Array(43).fill(0); Returned.forEach(r => { const k = Math.floor(r[1]); if (k < 43) D[k]++; }); const T = Returned.length, say = el('<p class="say" role="status"></p>'), draw = plot(b, 260, w => { const f = frame(w, 260, [0, 43, [0, 7, 14, 21, 28, 35, 42], 'days after the sale'], [0, 140, [0, 50, 100], 'returns'], 36), bw = (f.X(1) - f.X(0)) - 1.5; return f.grid + D.map((n, k) => `<rect x="${f.X(k)}" y="${f.Y(n)}" width="${bw}" height="${f.Y(0) - f.Y(n)}" fill="var(--${k < d ? 'teal' : 'line'})"/>`).join('') + `<path data-k="v" d="M${f.X(d)} ${f.Y(0)}V${f.Y(140)}" stroke="var(--hot)" stroke-width="2"/>`; }, 'Most returns come in the first four weeks', true), go = () => { draw(); say.innerHTML = `After ${d} day${d === 1 ? '' : 's'}, <b>${pc(early(d))}</b> of the returns are back. ${pc(1 - early(d))} are still on their way.`; }; b.append(say); controls(b, range('Days', { min: 1, max: 42, value: d }, v => { d = v; go(); })); go(); },
    wave(b) { figure(b, 'The shadow of a sale', 'Violet line: pairs sold, divided by 10. Bars: pairs that come back. The sale is in week 4.'); let m = 5, r0 = 30; const say = el('<p class="say" role="status"></p>'), ret = t => sum(BACK.map((p, k) => p * r0 / 100 * (t - k === 4 ? 1000 * m : 1000))), draw = plot(b, 270, w => { const top = 1200, f = frame(w, 270, [.4, 14.6, w > 480 ? Array.from({ length: 14 }, (_, i) => i + 1) : [2, 4, 6, 8, 10, 12, 14], 'week'], [0, top, [0, 300, 600, 900, 1200], 'returns'], 44), bw = (w - 60) / 20; return f.grid + Array.from({ length: 14 }, (_, i) => i + 1).map(t => { const v = Math.min(top, ret(t)); return `<rect x="${f.X(t) - bw / 2}" y="${f.Y(v)}" width="${bw}" height="${f.Y(0) - f.Y(v)}" fill="var(--teal)"/>`; }).join('') + `<path d="M${Array.from({ length: 14 }, (_, i) => f.X(i + 1) + ' ' + f.Y(i === 3 ? 100 * m : 100)).join('L')}" fill="none" stroke="var(--navy)" stroke-width="2.500"/>`; }, 'Sales jump in one week, returns stay high for four weeks', true), go = () => { draw(); const E = 1000 * (m - 1) * r0 / 100; say.innerHTML = `Week 4: <b>${fmt(ret(4))}</b> returns, week 5: <b>${fmt(ret(5))}</b>, week 6: ${fmt(ret(6))}, week 7: ${fmt(ret(7))}. ${E ? `The sale brings ${fmt(E)} additional returns, and ${pc(1 - BACK[0])} of them come after the sale.` : ''}`; }; b.append(say); controls(b, range('Sales in week 4, times the normal', { min: 1, max: 8, value: m }, v => { m = v; go(); }), range('Share that comes back, %', { min: 5, max: 50, step: 5, value: r0 }, v => { r0 = v; go(); })); go(); },
    melt(b) { figure(b, '1,000 dollars of returned goods', 'What is left, for each way. The rest is gone.'); let T = 14, l = 1, door = 0; const C = ['teal', 'blue', 'navy', 'soft', 'line'], host = el('<div></div>'), say = el('<p class="say" role="status"></p>'), go = () => { const v = melt(T, door, l / 100), s = sum(v), best = sum(melt(0, 0, 0)); host.innerHTML = `<div style="display:flex;height:42px;border-radius:10px;overflow:hidden;background:var(--line)">${v.map((x, i) => `<u style="display:block;height:100%;width:${x / 10}%;background:var(--${C[i]})"></u>`).join('')}<u style="display:block;height:100%;width:${(best - s) / 10}%;background:var(--hot)"></u></div>`; say.innerHTML = `Saved: <b>${fmt(s)}</b> of 1,000. Lost by waiting: <b class="warn">${fmt(best - s)}</b>. Lost by work and scrap: ${fmt(1000 - best)}.${door ? ' The good ones went back after one week.' : ''}`; }; b.append(host, legend([['Like new', 'var(--teal)'], ['Small repair', 'var(--blue)'], ['Real repair', 'var(--navy)'], ['Parts', 'var(--soft)'], ['Lost by waiting', 'var(--hot)']]), say); controls(b, range('Weeks until the decision', { min: 1, max: 26, value: T }, v => { T = v; go(); }), range('Loss per week, %', { min: 0, max: 5, step: .5, value: l, show: v => fmt(v, 1) }, v => { l = v; go(); }), seg('Sort', [['0', 'In the center'], ['1', 'At the door']], '0', v => { door = +v; go(); })); go(); },
    crate(b) { figure(b, 'The circle of a crate', '300 crates a day. Each part of the ring shows where they stand.'); let shop = 9, q = 4; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 250, w => { const L = [['Factory', 2, 'navy'], ['Road', 3, 'blue'], ['Shop', shop, 'hot'], ['Way back', 2, 'soft'], ['Washing', 1, 'teal']], T = sum(L.map(x => x[1])), cx = w / 2, cy = 125, R1 = 82; let a = -Math.PI / 2, o = ''; L.forEach(([n, d, c]) => { const e = a + d / T * 2 * Math.PI, m = (a + e) / 2; o += `<path d="M${cx + R1 * Math.cos(a + .02)} ${cy + R1 * Math.sin(a + .02)}A${R1} ${R1} 0 ${e - a > Math.PI ? 1 : 0} 1 ${cx + R1 * Math.cos(e - .02)} ${cy + R1 * Math.sin(e - .02)}" fill="none" stroke="var(--${c})" stroke-width="26"/>`; const lx = cx + (R1 + 22) * Math.cos(m), ly = cy + (R1 + (Math.sin(m) < -.8 ? 30 : 22)) * Math.sin(m) + 5; o += `<text x="${lx}" y="${ly}" text-anchor="${Math.cos(m) > .25 ? 'start' : Math.cos(m) < -.25 ? 'end' : 'middle'}" font-size="13.500" style="fill:var(--ink)">${n} ${fmt(d * 300)}</text>`; a = e; }); return o + `<text x="${cx}" y="${cy}" text-anchor="middle" font-size="26" font-weight="700" style="fill:var(--ink)">${fmt(T * 300)}</text><text x="${cx}" y="${cy + 22}" text-anchor="middle" font-size="14" style="fill:var(--soft)">crates, ${T} days</text>`; }, 'A ring with five parts. The shop is the largest', true), go = () => { draw(); const c = 90 * q / 100 + 2; say.innerHTML = `New crates every day: <b>${fmt(300 * q / 100, 1)}</b>. A crate lives for ${fmt(100 / q)} trips, and a trip costs ${fmt(c, 1)}. ${c < 5 ? '<b>Cheaper than a cardboard box for 5.</b>' : 'A cardboard box costs 5.'}`; }; b.append(say); controls(b, range('Days in the shop', { min: 1, max: 20, value: shop }, v => { shop = v; go(); }), range('Lost per trip, %', { min: .5, max: 10, step: .5, value: q, show: v => fmt(v, 1) }, v => { q = v; go(); })); go(); } } }; }
