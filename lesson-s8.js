/* S8: one order for one season. Coats, roses and calendars are invented. The daily order lines are real (store-s8.js, source `ret`): 284 days of a British online shop. The costs of 40 and 10 pence per line are invented. */
{ const R = String.raw,
  plain = (x, d = 0) => fmt(x, d).replace(/,/g, '').replace('−', '-'), pc = (x, d = 0) => fmt(x * 100, d) + '%', root = Math.sqrt, { mean } = Stat,
  phi = z => Math.exp(-z * z / 2) / root(2 * Math.PI),
  PHI = z => { if (z < -8) return 0; if (z > 8) return 1; let s = z, t = z; for (let i = 3; i < 200; i += 2) { t *= z * z / i; s += t; } return .5 + s * phi(z); }, LOSS = z => phi(z) - z * (1 - PHI(z)),
  Z = p => { let a = -6, b = 6; for (let i = 0; i < 60; i++) { const m = (a + b) / 2; PHI(m) < p ? a = m : b = m; } return (a + b) / 2; },
  nz = r => root(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r()),
  CU = 600, CO = 300, M = 500, S = 150, ZQ = Z(CU / (CU + CO)), QB = M + ZQ * S, COST = (q, cu = CU, co = CO, m = M, s = S) => co * (q - m) + (cu + co) * s * LOSS((q - m) / s), PROFIT = q => CU * M - COST(q), COST0 = COST(QB),
  /* The quantile of a list as a real value of the list */
  pickq = (a, p) => { const v = [...a].sort((x, y) => x - y); return v[Math.max(0, Math.ceil(p * v.length - 1e-9) - 1)]; },
  Y = Daily.map(d => d.lines), W = Daily.map(d => d.weekday), START = 125,
  /* Rules for the real days: order for day t with what was known the evening before */
  RULES = (() => { const lev = Y.map((_, t) => t < 20 ? null : mean(Y.slice(t - 20, t))), ratio = Y.map((y, t) => lev[t] ? y / lev[t] : null), same = t => ratio.filter((v, i) => i >= 20 && i < t && W[i] === W[t]);
    return { mean: ['Average of all days', t => mean(Y.slice(0, t))], all: ['Critical ratio, all days', (t, r) => pickq(Y.slice(0, t), r)], point: ['Good forecast, no ratio', t => lev[t] * mean(same(t))], recent: ['Critical ratio, last 20 days', (t, r) => pickq(Y.slice(t - 20, t), r)], full: ['Level, weekday and ratio', (t, r) => lev[t] * pickq(same(t), r)] }; })(),
  TEST = (k, cu, co) => { let c = 0, ok = 0; const r = cu / (cu + co), q = []; for (let t = START; t < Y.length; t++) { const x = RULES[k][1](t, r); q.push(x); c += x < Y[t] ? cu * (Y[t] - x) : co * (x - Y[t]); ok += x >= Y[t]; } return { cost: c / 100 / q.length, ok: ok / q.length, q }; },
  tab = (h, rows) => `<div class="scroll"><table><thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
Lessons.s8 = { code: 'S8', title: 'One order for one period', cpim: 6, lead: 'Winter coats, newspapers, roses, tomorrow\'s work force: you decide once, before you know, and you cannot correct it. The best amount is usually not the average. You will prove which one it is, try it on 284 real days, and see why experienced managers still get it wrong.', strands: [],
  days: [['Only one chance', ['coats', 'mistakes', 'roses', 'drill1'], 60, 'You will give a price to both mistakes, and find the best order in a small table.'],
    ['Two proofs of one rule', ['step', 'slope', 'read', 'drill2'], 65, 'You will derive the critical ratio twice, once by thinking about one more piece and once with an integral.'],
    ['What will the plan earn?', ['earn', 'unknown', 'flat', 'drill3'], 60, 'You will calculate the expected profit, and the price of not knowing the demand.'],
    ['From 284 real days to an order', ['data', 'few', 'known', 'drill4'], 70, 'You will order directly from data, without any bell, and learn how many days you need.'],
    ['Why people order wrongly', ['play', 'center', 'help', 'drill5'], 55, 'You will play the game yourself, and compare yourself with managers in an experiment.'],
    ['Change the game', ['wait', 'later', 'share', 'drill6'], 60, 'You will see how much it is worth to decide later, and who should carry the risk.'],
    ['When you do not know the costs', ['guess', 'spiral', 'when', 'report', 'drill7'], 60, 'You will work with rough costs, avoid a trap in your own data, and defend an order of 565 coats.']],
  sections: [
  /* ================= Part 1 ================= */
  { id: 'coats', lens: 'sc', title: 'The coats come in one ship', html: R`
<p>It is April. A fashion shop must order its winter coats now. The factory needs five months, so there will be no second ship. In October the season starts, and in February it is over. Then nobody wants a winter coat.</p>
<p>A coat costs 900 thousand VND and sells for 1,500. What is left in February goes to a clearance shop for 600. For the last years, the demand for such a coat was about 500, with a standard deviation of 150. How many coats do you order?</p>
<p>"500," say most people. "That is what we expect." You already have a bad feeling about this answer, because S7 has taught you that an average is not a safe number. But S7 does not help here. There, a lamp that is not sold today is sold next week. There is no "next week" for a winter coat.</p>
<p>This is the [[newsvendor problem::One order for one selling period, placed before the demand is known. What is left has little value]], named after the man who buys his newspapers at 5 in the morning. The same question in other clothes: roses for Valentine's Day, food for a wedding, seats on a flight, nurses for tomorrow night, a vaccine for next winter.</p>
<div data-ask="0"></div>` },
  { id: 'mistakes', lens: 'sc', title: 'Two ways to be wrong', html: R`
<p>You will be wrong, that is certain. Nobody sells exactly 500 coats. So do not ask "how can I be right?" but "<b>which mistake is cheaper?</b>"</p>
<ul><li><b>One coat too few.</b> A customer leaves. You lose what you would have earned: $C_u = 1{,}500 - 900 = 600$. This is the [[underage cost::What you lose for each missing unit: usually price minus cost]].</li><li><b>One coat too many.</b> You paid 900 and get 600 back: $C_o = 900 - 600 = 300$. This is the [[overage cost::What you lose for each unit left over: cost minus what you still get for it]].</li></ul>
<p>So a missing coat hurts twice as much as a coat that is left. The order should lean to the high side, above 500. How far? That is the question of this lesson.</p>
<p>Look carefully at what is <b>not</b> in these numbers. The rent of the shop is not there, because you pay it anyway (R0). And for $C_u$ we have assumed that the customer simply goes home. Perhaps he buys another coat from you. Then $C_u$ is smaller. Perhaps he never comes back. Then it is larger. Part 7 returns to this.</p>
<div data-ask="1"></div>` },
  { id: 'roses', lens: 'math', title: 'Small enough to see everything', html: R`
<p>Take a smaller case first. A student sells roses on one evening. A rose costs 20 and sells for 50. What is left is thrown away. So $C_u = 30$ and $C_o = 20$. From experience:</p>
${tab(['Demand', '10', '20', '30', '40', '50'], [['Chance', '10%', '25%', '30%', '20%', '15%']])}
<p>The average is 30.5. Try each amount. If he buys 40 and the demand is 20, he sells 20 and loses the money for the other 20: $20 \cdot 30 - 20 \cdot 20 = 200$. Do this for all cases and take the average:</p>
${tab(['He buys', 'Expected profit'], (() => { const D = [[10, .1], [20, .25], [30, .3], [40, .2], [50, .15]]; return [10, 20, 30, 40, 50].map(q => { const v = D.reduce((a, [d, p]) => a + p * (50 * Math.min(d, q) - 20 * q), 0); return [q, q === 30 ? `<b>${fmt(v)}</b>` : fmt(v)]; }); })())}
<p>Now look at the steps between the lines. From 10 to 20 the profit grows by 250, from 20 to 30 by 125, and from 30 to 40 it <b>falls</b> by 25. Each step brings less than the one before. This is always so, and it is the key to the whole problem.</p>
<div data-ask="2"></div>` },
  { id: 'drill1', lens: 'math', title: 'Practice: two mistakes', html: R`<div data-drills="0-4"></div>` },
  /* ================= Part 2 ================= */
  { id: 'step', lens: 'math', title: 'Proof one: just one more coat', html: R`
<p>You have decided to order $q$ coats. Somebody asks: "Why not one more?" This last coat is sold only if the demand is <b>larger</b> than $q$. Let $F(q)$ be the chance that the demand is at most $q$.</p>
<ul><li>With the chance $1 - F(q)$ it is sold and brings $C_u$.</li><li>With the chance $F(q)$ it stays and costs $C_o$.</li></ul>
<p>So one more coat is a good idea as long as</p>
$$C_u\,\big(1 - F(q)\big) \;>\; C_o\,F(q)$$
<p>The left side falls when $q$ grows, and the right side rises. So they cross exactly once. Stop there. Solve $C_u - C_u F = C_o F$ for $F$:</p>
$$\boxed{\;F(q^*) = \frac{C_u}{C_u + C_o}\;} \qquad\blacksquare$$
<div data-fig="step"></div>
<p>The number on the right is the [[critical ratio::The chance with which the best order is enough: underage cost divided by the sum of both costs]]. For the coats: $\frac{600}{900} = \frac{2}{3}$. Order so many coats that they are enough in two of three winters. With the bell, $z = 0.431$, so $q^* = 500 + 0.431 \cdot 150 = \mathbf{565}$.</p>
<p>You have met this thought several times: the sheets in T3, the trucks that do not come in T6, the spare pumps, the delivery date in T9. It was always the same rule.</p>
<div data-ask="3"></div>` },
  { id: 'slope', lens: 'math', title: 'Proof two: with an integral', html: R`
<p>The first proof is quick, but it shows only that you cannot improve by one single step. A second proof looks at the whole curve. The cost of both mistakes together is</p>
$$C(q) = C_o\,E\big((q - D)^+\big) + C_u\,E\big((D - q)^+\big)$$
<p>From T9 you know the expected shortage as an area: $E\big((D - q)^+\big) = \int_q^\infty (1 - F(x))\,dx$. In the same way, what is left is $\int_{-\infty}^q F(x)\,dx$. Now take the derivative. The derivative of an integral with respect to its limit is the function at this limit (T9):</p>
$$C'(q) = C_o\,F(q) - C_u\,\big(1 - F(q)\big)$$
<p>Set it to 0, and the same rule appears. And now the part that the first proof did not give. Take the derivative again, with the density $f = F'$:</p>
$$C''(q) = (C_u + C_o)\,f(q) \;\ge\; 0$$
<p>The curve bends upwards everywhere. So there is one valley, and its bottom is the best point of all (T8). $\blacksquare$</p>
<p>The second derivative is useful also for another reason. It says how <b>steep</b> the valley is. We need it in Part 4, when we ask how much a wrong order costs.</p>
<div data-ask="4"></div>` },
  { id: 'read', lens: 'sc', title: 'What the ratio tells you', html: R`
<p>Before you calculate a quantile, look at the ratio. It says in which direction to think:</p>
${tab(['Product', '$C_u$', '$C_o$', 'Ratio', 'Meaning'], [['Coat', '600', '300', '0.67', 'Above the average. In one winter of three something is missing, on purpose'], ['Newspaper, sent back for free', '5', '0.1', '0.98', 'Order a mountain'], ['Fresh fish, small margin', '20', '80', '0.20', 'Far <b>below</b> the average. Empty by noon on most days'], ['Seat on a plane for a late business passenger', '300', '100', '0.75', 'Keep some seats free (S3)']])}
<p>The third line is hard to accept. A fish shop that is empty at noon four days out of five looks badly managed. With these costs, it is managed perfectly.</p>
<p>And note what is missing in the ratio: the demand. The costs decide <b>which chance</b> you want. The demand decides <b>how many pieces</b> this means. So two people can work separately. The finance department says "two thirds", and the analyst looks for the number that is enough in two thirds of all winters.</p>
<div class="key"><p>The best order is a <b>quantile</b> of the demand. The average is right only by accident: when both mistakes cost the same and the demand is symmetric.</p></div>
<div data-ask="5"></div>` },
  { id: 'drill2', lens: 'math', title: 'Practice: the critical ratio', html: R`<div data-drills="4-9"></div>` },
  /* ================= Part 3 ================= */
  { id: 'earn', lens: 'math', title: 'The profit that you can expect', html: R`
<p>If you knew the demand in advance, you would order exactly $D$ and earn $C_u$ for each coat: $600 \cdot 500 = 300{,}000$ on average (thousand VND, so 300 million). Because you do not know it, you pay for mistakes. So</p>
$$E(\text{profit}) = C_u\,\mu - C(q)$$
<p>For a normal demand, C can be written with the loss function of T9. With $z = \frac{q - \mu}{\sigma}$: missing are $\sigma L(z)$ on average. What is left is $q - \mu$ plus the same amount, because (left) − (missing) = $q - D$. So</p>
$$C(q) = C_o\,(q - \mu) + (C_u + C_o)\,\sigma\,L(z)$$
<p>At the best point this becomes very short. Put in $L(z) = \varphi(z) - z(1 - \Phi(z))$ and $\Phi(z^*) = \frac{C_u}{C_u + C_o}$. Then $(C_u + C_o)(1 - \Phi) = C_o$, the terms with $z$ cancel, and</p>
$$\boxed{\;C(q^*) = (C_u + C_o)\,\sigma\,\varphi(z^*)\;} \qquad\blacksquare$$
<p>For the coats: $900 \cdot 150 \cdot 0.364 = 49{,}086$. So the best plan earns $300{,}000 - 49{,}086 = 250{,}914$. On average ${fmt(S * LOSS(ZQ))} coats are missing and ${fmt(QB - M + S * LOSS(ZQ))} are left.</p>
<div data-ask="6"></div>` },
  { id: 'unknown', lens: 'sc', title: 'The price of not knowing', html: R`
<p>Look at the short formula again: $(C_u + C_o)\,\sigma\,\varphi(z^*)$. The average demand is not in it. The cost of uncertainty is <b>proportional to $\sigma$</b>. If you halve the uncertainty, you halve this cost, 24.5 million a year for one coat.</p>
<p>Now you can answer a question that is usually answered by feeling: how much may a better forecast cost? A market test that brings $\sigma$ from 150 to 100 is worth a third of 49 million, so 16 million. If it costs 5, do it. If it costs 30, do not.</p>
<p>This has a name: the [[value of information::How much the expected result improves if you know something before you decide]]. Perfect information would be worth 49 million. No information in the world can be worth more than that for this coat. Remember this upper limit when somebody sells you an artificial intelligence.</p>
<p>And which product needs the best forecast? The one with the largest $(C_u + C_o)\,\sigma$. Not the one with the largest sales.</p>
<div data-ask="7"></div>` },
  { id: 'flat', lens: 'math', title: 'How bad is 500?', html: R`
<div data-fig="profit"></div>
<p>With 500 coats, the plan earns ${fmt(PROFIT(500))}, with 565 it earns ${fmt(PROFIT(QB))}. The difference is less than 2%. As in S5, the top of the hill is flat. If the factory sells only in boxes of 50, take 550 and sleep well.</p>
<p>So was all this work for nothing? No, for three reasons:</p>
<ul><li>The coat has a ratio of 0.67, which is close to the middle. For the fish with 0.2, the average costs much more. Set it in the figure.</li><li>The flat top is good news for people, too. You can discuss 550 or 600 calmly, and you know that 800 is a real mistake: it loses 42 million.</li><li>2% of the <b>sales margin</b> is often the whole profit of a shop after rent and wages.</li></ul>
<div data-ask="8"></div>` },
  { id: 'drill3', lens: 'math', title: 'Practice: expected results', html: R`<div data-drills="9-13"></div>` },
  /* ================= Part 4 ================= */
  { id: 'data', lens: 'data', title: 'No bell, only days', html: R`
<p>Where do $\mu = 500$ and $\sigma = 150$ come from? In real life nobody gives them to you. You have a list of numbers. Here is a real one: how many <b>order lines</b> the British online shop had to pick on each of ${Y.length} working days in 2011. {{ret}}</p>
<p>Each evening the shop must decide how many lines the team can pick tomorrow. (The next numbers are invented.) If there are more lines than places, a temporary worker comes at night, and each line costs 40 pence more. Each unused place costs 10 pence of wages. What cannot be used tomorrow is lost: nobody can store an hour of work. It is a newsvendor problem without a product.</p>
<p>The ratio is $\frac{40}{50} = 0.8$. Now you do not need any bell. Sort the days of the past, and take the value that 80% of them do not exceed. Is this only a rough trick? No. It is exactly the best order <b>for the days in your list</b>. Think of the cost as a function of $q$. If $k$ of $n$ days lie at or below $q$, then one more place costs $C_o$ on $k$ days and saves $C_u$ on the other $n - k$:</p>
$$\text{slope} = \frac{k\,C_o - (n - k)\,C_u}{n}$$
<p>It changes its sign when $\frac{k}{n}$ passes $\frac{C_u}{C_u + C_o}$. So the best $q$ is always one of your own data points: number $\lceil n \cdot \text{ratio} \rceil$ in the sorted list. $\blacksquare$</p>
<div data-ask="9"></div>` },
  { id: 'few', lens: 'math', title: 'How many days are enough?', html: R`
<p>But the days in your list are only a sample (T10). With another sample, another order. How much does this cost? Now the second derivative from Part 2 helps. Near the bottom, a valley looks like a parabola (T8). An order that is wrong by $\Delta$ costs</p>
$$\tfrac{1}{2}\,C''(q^*)\,\Delta^2 = \tfrac{1}{2}\,(C_u + C_o)\,f(q^*)\,\Delta^2$$
<p>And how wrong is a quantile $F = r$ from $n$ values? The share of values below a point has the variance $\frac{r(1 - r)}{n}$. To turn a share into pieces, divide by the density. So $\Delta^2$ is on average $\frac{r(1 - r)}{n\,f^2}$, and together:</p>
$$\boxed{\;\text{extra cost} \approx \frac{(C_u + C_o)\,r\,(1 - r)}{2\,n\,f(q^*)}\;}$$
<p>For the coats, compared with the unavoidable cost of 49,086:</p>
${tab(['Past winters', 'By the formula', 'Measured in 200,000 samples', 'If you simply order the average'], [[5, '16.8%', '14.4%', '20.2%'], [10, '8.4%', '7.9%', '15.0%'], [20, '4.2%', '4.0%', '12.4%'], [50, '1.7%', '1.7%', '10.8%'], [100, '0.8%', '0.8%', '10.3%']])}
<p>Two lessons. The error falls with $\frac{1}{n}$, not with the root, because the valley is flat. So 20 observations are already quite good. And the last column does <b>not</b> go to 0. More data make you more sure about the wrong number.</p>
<p>That sampling works so well, for any shape of demand, was proved by Levi, Roundy and Shmoys. {{lev}}</p>
<div data-ask="10"></div>` },
  { id: 'known', lens: 'tech', title: 'Use what you know this evening', html: R`
<p>Now the real days. We learn from everything before a day and pay for the mistakes on this day, from 6 June to the end, ${Y.length - START} days:</p>
<div data-fig="rules"></div>
<p>With the average of all past days, the shop pays <b>£${fmt(TEST('mean', 40, 10).cost)}</b> per day for mistakes. With the critical ratio, £${fmt(TEST('all', 40, 10).cost)}. But look at the line of the orders: it runs far below the real days, because the shop is growing, and in autumn it doubles. A quantile of <b>old</b> days is an answer to an old question.</p>
<p>So use what you know in the evening. How busy were the last 20 days? And what weekday is tomorrow? Mondays have ${fmt(mean(Daily.filter(d => d.weekday === 1).map(d => d.lines)))} lines on average, Sundays ${fmt(mean(Daily.filter(d => d.weekday === 0).map(d => d.lines)))}. Divide each past day by the level of its 20 days before. Take the 80% quantile of these ratios for the same weekday, and multiply by the level of today. Now it is <b>£${fmt(TEST('full', 40, 10).cost)}</b>. Most of this comes from the level. The weekday alone saves £4 of it.</p>
<p>And the test that shows why you need both: a good forecast with level and weekday, but <b>without</b> the ratio, costs £${fmt(TEST('point', 40, 10).cost)}. The forecast says what will happen. The ratio says what to do about it.</p>
<p>What we did by hand is machine learning in small. Ban and Rudin put many such facts into one model that learns the order directly. For nurses in an emergency room, the cost fell by up to 24% against the best practice. {{br19}} Huber and colleagues tested several ways with real data of perishable goods. A good forecast mattered most, and learning from data was better than a bell in most cases. {{h19}}</p>
<div data-ask="11"></div>
<div data-run="0"></div>` },
  { id: 'drill4', lens: 'math', title: 'Practice: orders from data', html: R`<div data-drills="13-18"></div>` },
  /* ================= Part 5 ================= */
  { id: 'play', lens: 'sc', title: 'Play ten rounds', html: R`
<p>You know the theory. Now decide with your own hands. The demand is any number from 1 to 300, all with the same chance. You sell for 12. There are two products: one costs 3, the other 9. What is left is worth nothing.</p>
<div data-fig="game"></div>
<p>Play both products before you read on.</p>` },
  { id: 'center', lens: 'data', title: 'Everybody goes to the middle', html: R`
<p>For the cheap product, $C_u = 9$ and $C_o = 3$, so the ratio is 0.75 and the best order is 225. For the expensive one it is 0.25 and 75. In every round, whatever happened before.</p>
<p>Schweitzer and Cachon gave exactly this game to students of an operations management course. {{sc00}} The average orders:</p>
${tab(['Product', 'Best', 'Ordered on average', 'Expected profit lost'], [['High margin', '225', '177', '5%'], ['Low margin', '75', '134', '<b>62%</b>']])}
<p>(The last column is our calculation: what it costs to order this amount in each round.) Both orders were pulled to the middle, 150. And the mistake is not equally bad. For the product with the small margin, ordering "a bit too much, to be sure" destroys more than half of the profit.</p>
<p>Perhaps only students do this? Bolton, Ockenfels and Thonemann compared them with experienced purchasing managers. The managers showed the same bias. {{bok}}</p>
<p>Why? Two explanations fit the data. People start from the average and do not go far enough from it. And people want to avoid the visible mistake. In round 4 you ordered 225, and only 60 came. It hurts. In round 5 you order less, although nothing has changed. The dice have no memory, but you do.</p>
<div data-ask="12"></div>` },
  { id: 'help', lens: 'sc', title: 'How to help a planner', html: R`
<p>You will not cure this with a lecture. In the experiment, feedback and training did not help much either. What does help is to change the way in which the decision is made:</p>
<ul><li><b>Separate the questions.</b> Let people estimate the demand, and only the demand. "In how many of 10 winters will we sell more than 600?" Then let the computer calculate the order from the costs.</li><li><b>Judge the rule, not the round.</b> After a bad season, do not ask "why did you order so many?" Ask: "Was the ratio right? Was the forecast honest?" A good decision can have a bad result.</li><li><b>Show the average of many products.</b> One coat fails, but of 40 coats, about 13 should be sold out and 27 not. If all 40 are left over, something is wrong.</li><li><b>Write the reason next to each change.</b> The planner may correct the computer. He may know that the competitor has closed. But "it feels like a lot" is no reason.</li></ul>
<p>The third point gives you a very practical test for a whole company: <b>in what share of all cases were we sold out?</b> With a ratio of 0.8 it should be about 20%. If it is 60%, someone orders the average, or less.</p>
<div data-ask="13"></div>` },
  { id: 'drill5', lens: 'math', title: 'Practice: judge an order', html: R`<div data-drills="18-22"></div>` },
  /* ================= Part 6 ================= */
  { id: 'wait', lens: 'sc', title: 'The skiwear that waited', html: R`
<p>Up to now you accepted the rules: one order, five months before the season. A good analyst asks: "Must it be so?"</p>
<p>A maker of ski clothes had this problem with hundreds of products. All had to be produced before the first customer had bought anything. Fisher and Raman proposed to split the production. Make the products whose demand is easy to guess <b>first</b>, in the quiet months. Keep free capacity for the difficult ones, and decide about them when the first orders of the shops are in.</p>
<p>The result at the company: compared with its old, informal way of reacting, profits rose by 60%. Compared with no reaction at all, they would be about four times as high. {{fra}}</p>
<p>The company did not learn to forecast better before the season. It arranged its work so that the important decisions fell <b>after</b> the first information. You know this thought already: S7 called it the lead time, S17 free capacity. Here you can calculate it.</p>
<div data-ask="14"></div>` },
  { id: 'later', lens: 'math', title: 'Two orders for one coat', html: R`
<p>Back to our coat. Suppose that a second factory, near the city, can deliver within the season. After three weeks of sales you know much more: the remaining uncertainty is $\sigma = 50$ in place of 150. But a coat from there costs 60 more.</p>
<p>If you could order <b>everything</b> after three weeks for the normal price, the cost of uncertainty would fall to a third, from 49 to 16 million. But you need coats in October, and the second order is more expensive. So order a first part $Q_1$ now, and later fill up to the new best level, if needed. How large should $Q_1$ be?</p>
<div data-fig="two"></div>
<p>The best first order is about 410 coats, <b>fewer</b> than without a second chance. The profit rises from 251 to 273 million, plus 9%, although the second factory is more expensive. The first order covers the part that is nearly certain. The second one covers the surprise.</p>
${tab(['Extra cost of a coat in the second order', 'Best first order', 'Profit, million', 'Better than one order'], [['0', '0', '284', '13%'], ['60', '410', '273', '9%'], ['100', '450', '268', '7%'], ['200', '500', '262', '4%']])}
<p>Even with 200 more per coat it pays. So when a buyer says "the local factory is 20% more expensive", the right answer is: "More expensive per coat, or per season?"</p>
<div data-ask="15"></div>
<div data-run="1"></div>` },
  { id: 'share', lens: 'sc', title: 'Who carries the risk?', html: R`
<p>Look at the coat from the view of the factory. It makes a coat for 700 and sells it to the shop for 900. The shop orders 565. How many coats would be best for <b>both together</b>? Together, a missing coat loses $1{,}500 - 700 = 800$, and a coat that is left loses only $700 - 600 = 100$. So the ratio is 0.89, and the best amount for the chain is 683 coats.</p>
<p>The shop orders less because it pays 900 and carries the whole risk alone. It sees only its own part of the margin. So the chain earns less than it could, although everybody decides correctly. This is one of the oldest problems of supply chains.</p>
<p>The repair is to share the risk. In a [[buyback contract::The supplier takes back unsold goods for an agreed price, so that the buyer orders more]] the factory takes back what is left, for example for 750. Then $C_o$ falls from 300 to 150, the ratio rises from 0.67 to 0.8, and the shop orders 626 coats. That is why newspapers are taken back everywhere, and books in many countries.</p>
<p>Such contracts are a whole topic of their own, and S15 comes back to them. Take one thing with you today: before you blame a shop for its empty shelves, look at its contract.</p>
<div data-ask="16"></div>` },
  { id: 'drill6', lens: 'math', title: 'Practice: later and together', html: R`<div data-drills="22-26"></div>` },
  /* ================= Part 7 ================= */
  { id: 'guess', lens: 'sc', title: 'What does an angry customer cost?', html: R`
<p>$C_o$ is easy: look at the invoice and at the clearance price. $C_u$ is hard. The margin is only the beginning. What does it cost if the customer tells her friends? If she buys another coat from you, it costs almost nothing.</p>
<p>So do not look for the exact number. Ask how much it matters:</p>
${tab(['If $C_u$ is', 'Ratio', 'Best order', 'Lost by ordering 565'], [300, 600, 900, 1500, 3000].map(c => { const q = M + S * Z(c / (c + CO)); return [fmt(c), fmt(c / (c + CO), 2), fmt(q), fmt(COST(QB, c) - COST(q, c)) + ` (${fmt((COST(QB, c) - COST(q, c)) / (c * M - COST(q, c)) * 100, 1)}%)`]; }))}
<p>If you believe 600 and the truth is 900, you lose 0.5% of the profit. If the truth is 3,000, you lose 3.3%. So a rough answer to "is it more like 600 or more like 3,000?" is enough. This is a question that a shop manager can answer.</p>
<p>And use the rule backwards. Look at an order that was made in the past. The shop ordered 700 coats, so 91% of the winters are covered. Then $\frac{C_u}{C_u + 300} = 0.91$, which means $C_u \approx 3{,}000$. "Do you really believe that a missing coat costs us 3 million?" This is called the [[implied cost::The cost that a person must believe in, if his decision is the best one]], and it turns a quarrel about feelings into a talk about numbers.</p>
<div data-ask="17"></div>` },
  { id: 'spiral', lens: 'data', title: 'The history that eats itself', html: R`
<p>The most dangerous trap is in your own computer. Where does the demand history come from? From sales. But in a winter with 565 coats, you can never see a demand of 700. You see 565, "sold out" (S3).</p>
<p>Next year, the program takes the quantile of these numbers. The high values are missing, so the order becomes smaller. With a smaller order, it is sold out more often, and the next history is cut off even lower.</p>
<div data-fig="spiral"></div>
<p>The real demand never changes in this picture. But the order sinks, on average over 400 simulated shops from 551 to 461 coats in 40 winters. Each single step is calculated correctly, and the planner even has a good feeling: less and less is left over!</p>
<p>Three ways out. Mark every period that was sold out, and never read it as demand. Write down <b>when</b> it was sold out: 565 coats by 10 January means that about 700 would have been sold by the end of February. And order more on purpose from time to time, to see how high the demand really is. How much may such an experiment cost? Compare it with the value of information from Part 3.</p>
<div data-ask="18"></div>` },
  { id: 'when', lens: 'sc', title: 'S7 or S8?', html: R`
<p>Two lessons, two rules. Which one do you take?</p>
${tab(['Question', 'Safety stock (S7)', 'One period (S8)'], [['What happens to a piece that is left?', 'It is sold next week', 'It loses much of its value'], ['Overage cost', 'Holding cost of one period, small', 'Cost minus clearance price, large'], ['Can you order again?', 'Yes, always', 'No, or only once'], ['Typical', 'Lamps, screws, rice', 'Fashion, food, seats, work hours, electronics at the end of their life']])}
<p>In truth they are the same rule. In S7 you found the accepted chance of a shortage $p = \frac{hQ}{bD}$. Call the cost of a missing piece $C_u = b$, and the cost of keeping one piece for one cycle $C_o = h\frac{Q}{D}$. Then $p = \frac{C_o}{C_u}$, which is nearly $\frac{C_o}{C_u + C_o}$ if $C_o$ is small. The critical ratio was hiding in S7 all the time.</p>
<p>Between both are products that live for a few days or weeks: milk, bread for two days, medicine with a date. For them, neither rule is exact. Start with the critical ratio, then simulate.</p>
<div data-ask="19"></div>` },
  { id: 'report', lens: 'sc', title: 'Why 565 and not 500?', html: R`
<p>The buyer has to defend the order in front of the owner. The owner remembers last winter, when 120 coats were left. Prepare three sentences:</p>
<ol><li><b>The two mistakes.</b> "A missing coat costs us 600, a coat too many 300. So we should be wrong on the high side."</li><li><b>What to expect.</b> "In two of three winters, some coats will be left, about 98 on average. This is planned. In one of three we will be sold out."</li><li><b>What we do about it.</b> "The clearance shop takes them for 600. And we ask the local factory for a price for a second order."</li></ol>
<p>The second sentence is the most important one. Say <b>before</b> the season what will probably happen. In February, nobody believes an explanation any more.</p>
<div data-essay="0"></div>
<div data-essay="1"></div>` },
  { id: 'drill7', lens: 'math', title: 'Practice: rough costs and hidden demand', html: R`<div data-drills="26-31"></div>` }],
  asks: [
    { q: 'Which of these is a newsvendor problem?', opts: [['Bread for tomorrow', 'One period, and what is left is worth little.'], ['Screws for a repair shop', 'They can be used next year as well.'], ['Sugar for a restaurant', 'It is bought again every week and does not spoil.']] },
    { q: 'A calendar costs 40 and sells for 100. In January it is worth 10. How large is the overage cost?', num: 30, tol: .01, hint: 'Cost minus what you still get.', why: '$40 - 10 = 30$. And $C_u = 60$.' },
    { q: 'The student already has 30 roses. What does the step to 40 bring on average, in the table above?', num: -25, tol: .01, hint: 'He sells 10 more only if the demand is 40 or 50.', why: 'With 35% he earns $10 \\cdot 30 = 300$, with 65% he loses $10 \\cdot 20 = 200$: $105 - 130 = -25$.' },
    { q: '$C_u = 90$ and $C_o = 30$. With which chance should the order be enough, in percent?', num: 75, tol: .1, hint: '$\\frac{90}{120}$', why: '75%.' },
    { q: 'What does $C\'\'(q) \\ge 0$ tell you?', opts: [['There is only one valley, so the point with slope 0 is the best of all', 'No other valley can be deeper.'], ['The cost is always positive', 'This is true, but it is not what the second derivative says.'], ['The demand is normal', 'The proof works for every density.']] },
    { q: 'A fish costs 80 and sells for 100. In the evening it is worth nothing. The average demand is 50. What do you order?', opts: [['Clearly less than 50', 'The ratio is $\\frac{20}{100} = 0.2$.'], ['50', 'Too many. A fish that is left costs four times as much as a missing one.'], ['More than 50, because customers are important', 'Then put a higher number for an unhappy customer into $C_u$, and calculate again.']] },
    { q: '$C_u + C_o = 100$, $\\sigma = 40$, $\\varphi(z^*) = 0.35$. What is the smallest possible expected cost of mistakes?', num: 1400, tol: 1, hint: '$(C_u + C_o)\\,\\sigma\\,\\varphi(z^*)$', why: '$100 \\cdot 40 \\cdot 0.35 = 1{,}400$.' },
    { q: 'The price of uncertainty for a product is 30 million a year. Somebody offers a forecast that makes $\\sigma$ 20% smaller, for 8 million a year. Do you buy?', opts: [['No, it is worth only 6 million', 'The cost is proportional to $\\sigma$: 20% of 30.'], ['Yes, 30 is more than 8', 'You do not save the whole 30.'], ['Yes, better forecasts are always worth it', 'Only up to their value.']] },
    { q: 'For which product is it worst to order simply the average?', opts: [['A ratio of 0.1', 'The best order is far from the middle.'], ['A ratio of 0.5', 'Here the average is even right, if the demand is symmetric.'], ['A ratio of 0.6', 'Close to the middle, the hill is flat.']] },
    { q: 'You have 50 past days and a ratio of 0.8. Which day in the sorted list is your order?', num: 40, tol: .01, hint: '$50 \\cdot 0.8$', why: 'Number 40, counted from the smallest.' },
    { q: 'With 10 past seasons, the extra cost is about 8%. What is it with 40?', num: 2, tol: .11, hint: 'It falls with $1/n$.', why: '2%. Four times the data, a quarter of the cost.' },
    { q: 'Why was the critical ratio with all past days still a bad rule for the real shop?', opts: [['The shop was growing, so old days were too small', 'The level had to be corrected first.'], ['The ratio of 0.8 was wrong', 'With the same ratio and the level it became the best rule.'], ['There were not enough days', 'More than 125 days were known at any time.']] },
    { q: 'You ordered 225, and only 60 were sold. The next round is independent. What do you order?', opts: [['225 again', 'The costs and the dice are the same.'], ['About 150', 'This is the pull to the center.'], ['60', 'The last result is no forecast.']] },
    { q: 'A bakery has a critical ratio of 0.9 for its bread. In 45% of the evenings the bread was sold out. What do you conclude?', opts: [['It orders too little', 'It should be sold out in about 10% of the evenings.'], ['It orders too much', 'Then it would hardly ever be sold out.'], ['Everything is fine', '45% is far from 10%.']] },
    { q: 'What did the ski company produce first?', opts: [['The products whose demand was easy to guess', 'For them, waiting brings little new information.'], ['The products with the highest price', 'The price alone does not say what you learn by waiting.'], ['The newest products', 'These are the ones that should wait.']] },
    { q: 'A second order is possible, but a coat costs more there. What happens to the first order?', opts: [['It becomes smaller than without the second chance', 'You can still react, so you do not need to cover everything now.'], ['It becomes larger', 'The opposite.'], ['It stays the same', 'It covers another part of the demand now.']] },
    { q: 'The clearance shop pays 600. The factory now offers to take unsold coats back for 825. What is the new ratio of the shop? Two decimals.', num: .89, tol: .005, hint: '$C_o = 900 - 825$', why: '$\\frac{600}{675} = 0.89$.' },
    { q: 'A shop covers 80% of all cases, and $C_o = 50$. Which underage cost does it assume?', num: 200, tol: .1, hint: '$\\frac{C_u}{C_u + 50} = 0.8$', why: '$C_u = 0.8C_u + 40$, so $C_u = 200$.' },
    { q: 'The bakery was sold out at 14:00, with 80 loaves. What do you write into the demand history?', opts: [['"At least 80, sold out at 14:00"', 'And then estimate the rest of the day from other days.'], ['80', 'This starts the spiral.'], ['Nothing', 'Then all good days are missing, and the average is too low.']] },
    { q: 'An old phone model will be sold for one more month. Which rule do you use for the last order?', opts: [['The critical ratio', 'After that, it loses its value. It is a newsvendor at the end of its life.'], ['A reorder point with safety stock', 'There will be no next order.'], ['The EOQ', 'It assumes that the demand goes on forever.']] }],
  essays: [
    { q: 'The owner says: "Last winter 120 coats were left. This year we order 400." Answer in 80 to 130 words. Numbers: average demand 500, a missing coat costs 600, a coat that is left 300, 400 coats earn 220 million, 565 earn 251.', min: 40, answer: R`<p>I understand that the 120 coats still hurt. We lost 36 million with them. But with 400 coats, we would be sold out in three of four winters. We do not see this loss, because nobody writes down the customers who leave.</p><p>A missing coat costs us twice as much as one that is left. So the best plan is to order a little too much: 565 coats. On average it earns 251 million. With 400 it is 220.</p><p>In two of three winters, some coats will be left, and we should plan for it now. Let us agree with the clearance shop already in summer. And let us ask the local factory for a second order. Then we can start with fewer coats and still react.</p>`, points: ['You took his experience seriously.', 'You showed the loss that he cannot see.', 'You compared both plans with money.', 'You said in advance that coats will be left.', 'You offered a way to reduce the risk.'] },
    { q: 'Explain in 60 to 100 words to a new colleague why a restaurant that never throws away food is probably badly managed.', min: 30, answer: R`<p>If nothing is ever left, then every evening the kitchen had exactly enough, or too little. Exactly enough is very rare. So on most evenings some guests did not get what they wanted.</p><p>We do not see them in the books. We see only the food in the bin. For a dish with a good margin, one lost guest costs more than one portion in the bin. So some waste is the price for happy guests.</p><p>The right goal is not zero waste, but the right amount for each dish. And for the expensive fish, it is fine to be sold out early.</p>`, points: ['You explained that no waste means many missing portions.', 'You said that one of the two losses is invisible.', 'You compared both costs.', 'You did not say that waste is good, but that it has a right size.'] }],
  runs: [
    { task: 'Book the team for tomorrow with real data. For each day, <code>level</code> is the average of the 20 days before, and <code>ratios</code> contains (lines / level) of all past days with the same weekday. Complete the critical ratio, the booking and the cost of a day.', start: R`import numpy as np
import pandas as pd

days = pd.read_csv("shopdays.csv")                      # date, weekday, lines, orders
lines, weekday = days["lines"].to_numpy(), days["weekday"].to_numpy()
under, over = 40, 10                                 # pence per line

ratio = 
level = np.array([lines[t - 20:t].mean() if t >= 20 else np.nan for t in range(len(lines))])
relative = lines / level

cost, enough = [], 0
for t in range(125, len(lines)):
    past = relative[20:t]
    ratios = past[weekday[20:t] == weekday[t]]
    book = level[t] * np.quantile(ratios, ratio, method="inverted_cdf")
    missing = max(lines[t] - book, 0)
    unused = 
    cost.append(under * missing + over * unused)
    enough += lines[t] <= book

print(f"critical ratio {ratio:.2f}")
print(f"cost of mistakes: {np.mean(cost) / 100:.1f} pounds per day")
print(f"enough on {100 * enough / len(cost):.0f}% of the days")`, check: R`
assert abs(ratio - under / (under + over)) < 1e-9, "Underage cost divided by the sum of both costs."
assert abs(unused - max(book - lines[t], 0)) < 1e-9, "Unused places: what was booked and not needed, never negative."`, hint: '<code>under / (under + over)</code> and <code>max(book - lines[t], 0)</code>', answer: R`import numpy as np
import pandas as pd

days = pd.read_csv("shopdays.csv")                      # date, weekday, lines, orders
lines, weekday = days["lines"].to_numpy(), days["weekday"].to_numpy()
under, over = 40, 10                                 # pence per line

ratio = under / (under + over)
level = np.array([lines[t - 20:t].mean() if t >= 20 else np.nan for t in range(len(lines))])
relative = lines / level

cost, enough = [], 0
for t in range(125, len(lines)):
    past = relative[20:t]
    ratios = past[weekday[20:t] == weekday[t]]
    book = level[t] * np.quantile(ratios, ratio, method="inverted_cdf")
    missing = max(lines[t] - book, 0)
    unused = max(book - lines[t], 0)
    cost.append(under * missing + over * unused)
    enough += lines[t] <= book

print(f"critical ratio {ratio:.2f}")
print(f"cost of mistakes: {np.mean(cost) / 100:.1f} pounds per day")
print(f"enough on {100 * enough / len(cost):.0f}% of the days")`, done: 'The goal was 80%, the result is 72%. The shop grows, so the average of the last 20 days is always a little too low. Try 10 days in place of 20. A trend (S6) would help as well.' },
    { task: 'Simulate the coat with two orders. After three weeks you know <code>news</code>, and only <code>rest</code> stays uncertain. Fill up to the new target if the first order was smaller, and pay 60 more for each of these coats.', start: R`import numpy as np
from statistics import NormalDist

rng = np.random.default_rng(1)
news = rng.normal(0, np.sqrt(150**2 - 50**2), 200_000)     # what the first three weeks tell you
rest = rng.normal(0, 50, 200_000)                          # what stays uncertain
demand = 500 + news + rest
price, cost, salvage, extra = 1500, 900, 600, 60

def profit(first):
    under = price - cost - extra                 # the second order is more expensive
    over = cost + extra - salvage
    z = NormalDist().inv_cdf(under / (under + over))
    target = 500 + news + z * 50
    total =                                      # never less than the first order
    second = total - first
    sold = np.minimum(demand, total)
    left = 
    return (price * sold + salvage * left - cost * total - extra * second).mean()

for first in (0, 200, 300, 400, 500, 600):
    print(f"first order {first:3}: profit {profit(first) / 1000:.1f} million")`, check: R`
assert abs(profit(400) - 272_600) < 1500, "total: the larger one of first and target, for each season: np.maximum(first, target). left = total - sold."
assert abs(profit(5000) - (1500 * 500 + 600 * 4500 - 900 * 5000)) < 3000, "If the first order is huge, there is no second one."`, hint: '<code>np.maximum(first, target)</code> and <code>total - sold</code>', answer: R`import numpy as np
from statistics import NormalDist

rng = np.random.default_rng(1)
news = rng.normal(0, np.sqrt(150**2 - 50**2), 200_000)     # what the first three weeks tell you
rest = rng.normal(0, 50, 200_000)                          # what stays uncertain
demand = 500 + news + rest
price, cost, salvage, extra = 1500, 900, 600, 60

def profit(first):
    under = price - cost - extra                 # the second order is more expensive
    over = cost + extra - salvage
    z = NormalDist().inv_cdf(under / (under + over))
    target = 500 + news + z * 50
    total = np.maximum(first, target)            # never less than the first order
    second = total - first
    sold = np.minimum(demand, total)
    left = total - sold
    return (price * sold + salvage * left - cost * total - extra * second).mean()

for first in (0, 200, 300, 400, 500, 600):
    print(f"first order {first:3}: profit {profit(first) / 1000:.1f} million")`, done: 'With one single order, the best profit was 250.9 million. Even a first order that is far from the best one beats it. Being able to react is worth more than guessing well.' }],
  drills: [
    /* Part 1: 0-3 */
    { s: 'Underage and overage', make: r => { const c = r.int(4, 60) * 5, p = c + r.int(2, 40) * 5, s = r.int(0, Math.floor(c / 5) - 1) * 5, u = r.int(0, 1); return { q: `A product costs ${c} and sells for ${p}. After the season it is worth ${s}. How large is the ${u ? 'underage' : 'overage'} cost?`, num: u ? p - c : c - s, tol: .01, hint: u ? 'Price minus cost.' : 'Cost minus what you still get.', steps: [u ? `$${p} - ${c} = ${p - c}$` : `$${c} - ${s} = ${c - s}$`] }; } },
    { s: 'After the season', make: r => { const cu = r.int(2, 30) * 5, co = r.int(1, 20) * 5, q = r.int(4, 40) * 10, d = Math.max(0, q + r.int(-12, 12) * 5), x = q > d ? co * (q - d) : cu * (d - q); return { q: `$C_u = ${cu}$, $C_o = ${co}$. You ordered ${q}, and the demand was ${d}. How much did the mistake cost?`, num: x, tol: .1, hint: 'Was something missing, or was something left?', steps: [q > d ? `${q - d} left: $${q - d} \\cdot ${co} = ${x}$` : `${d - q} missing: $${d - q} \\cdot ${cu} = ${x}$`] }; } },
    { s: 'Profit of one evening', make: r => { const c = r.int(1, 10) * 2, p = c + r.int(1, 15) * 2, q = r.int(2, 12) * 5, d = r.int(1, 14) * 5, v = p * Math.min(q, d) - c * q; return { q: `A rose costs ${c} and sells for ${p}. What is left is thrown away. You buy ${q}, and the demand is ${d}. What is the profit?`, num: v, tol: .1, hint: 'Sold is the smaller one of both numbers.', steps: [`Sold: ${Math.min(q, d)}`, `$${p} \\cdot ${Math.min(q, d)} - ${c} \\cdot ${q} = ${v}$`] }; } },
    { s: 'The next ten pieces', make: r => { const cu = r.int(2, 20) * 5, co = r.int(1, 12) * 5, p = r.int(2, 18) * 5, v = 10 * (cu * p / 100 - co * (1 - p / 100)); return { q: `$C_u = ${cu}$, $C_o = ${co}$. The next 10 pieces are all sold with a chance of ${p}%, and otherwise all are left. What do they bring on average?`, num: v, tol: .1, hint: 'Gain times its chance minus loss times its chance.', steps: [`$10 \\cdot (${cu} \\cdot ${p / 100} - ${co} \\cdot ${plain(1 - p / 100, 2)}) = ${plain(v, 1)}$`] }; } },
    /* Part 2: 4-8 */
    { s: 'The ratio', make: r => { const c = r.int(4, 40) * 5, p = c + r.int(2, 40) * 5, s = r.int(0, Math.floor(c / 5) - 1) * 5, v = (p - c) / (p - s); return { q: `Cost ${c}, price ${p}, value after the season ${s}. What is the critical ratio? Two decimals.`, num: v, tol: .006, hint: '$\\frac{C_u}{C_u + C_o}$', steps: [`$C_u = ${p - c}$, $C_o = ${c - s}$`, `$${p - c}/${p - s} = ${plain(v, 2)}$`] }; } },
    { s: 'From the ratio to the order', make: r => { const [k, z] = r.pick([[.1, -1.282], [.2, -.842], [.25, -.674], [.75, .674], [.8, .842], [.9, 1.282], [.95, 1.645]]), s = r.int(2, 40) * 5, m = s * r.int(3, 6), v = m + z * s; return { q: `The demand is normal with the average ${m} and $\\sigma = ${s}$. The critical ratio is ${k} ($z = ${String(z).replace('-', '−')}$). What is the best order? Whole number.`, num: v, tol: .6, hint: '$\\mu + z\\sigma$', steps: [`$${m} ${z < 0 ? '-' : '+'} ${Math.abs(z)} \\cdot ${s} = ${plain(v)}$`] }; } },
    { s: 'All amounts equally likely', make: r => { const a = r.int(0, 10) * 10, w = r.int(2, 30) * 10, cu = r.int(1, 9), co = r.int(1, 9), v = a + w * cu / (cu + co); return { q: `The demand lies between ${a} and ${a + w}, all values equally likely. $C_u = ${cu}$, $C_o = ${co}$. What is the best order? One decimal.`, num: v, tol: .06, hint: 'Go this share of the way from the lowest to the highest value.', steps: [`Ratio: $${cu}/${cu + co} = ${plain(cu / (cu + co), 3)}$`, `$${a} + ${plain(cu / (cu + co), 3)} \\cdot ${w} = ${plain(v, 1)}$`] }; } },
    { s: 'One more?', make: r => { const cu = r.int(2, 30) * 10, co = r.int(1, 20) * 10, F = r.int(4, 19) * 5, v = cu * (1 - F / 100) - co * F / 100; return { q: `$C_u = ${cu}$, $C_o = ${co}$. The present order is enough with a chance of ${F}%. What does one more piece bring on average? One decimal.`, num: v, tol: .06, hint: 'It is sold only if the present order is not enough.', steps: [`$${cu} \\cdot ${plain(1 - F / 100, 2)} - ${co} \\cdot ${F / 100} = ${plain(v, 1)}$`, v > 0 ? 'Positive: order more.' : 'Not positive: stop earlier.'] }; } },
    { s: 'How often sold out?', make: r => { const cu = r.int(1, 19) * 10, co = r.int(1, 19) * 10, v = co / (cu + co) * 100; return { q: `$C_u = ${cu}$, $C_o = ${co}$. You order the best amount for many products. About how many percent of them will be sold out? One decimal.`, num: v, tol: .06, hint: 'One minus the critical ratio.', steps: [`$${co}/${cu + co} = ${plain(v, 1)}\\%$`] }; } },
    /* Part 3: 9-12 */
    { s: 'The unavoidable cost', make: r => { const [k, f] = r.pick([[.5, .399], [.6, .386], [.75, .318], [.8, .28], [.9, .175], [.2, .28], [.95, .103]]), t = r.int(2, 20) * 10, s = r.int(2, 40) * 5; return { q: `$C_u + C_o = ${t}$, the ratio is ${k}, $\\varphi(z^*) = ${f}$ and $\\sigma = ${s}$. What does uncertainty cost with the best order? Whole number.`, num: t * s * f, tol: .6, hint: '$(C_u + C_o)\\,\\sigma\\,\\varphi(z^*)$', steps: [`$${t} \\cdot ${s} \\cdot ${f} = ${plain(t * s * f)}$`] }; } },
    { s: 'Missing and left', make: r => { const [z, l] = r.pick([[0, .3989], [.5, .1978], [1, .0833], [-.5, .6978]]), s = r.int(2, 30) * 10, m = s * r.int(3, 6), q = m + z * s, u = r.int(0, 1), v = u ? s * l : q - m + s * l; return { q: `Demand: normal, average ${m}, $\\sigma = ${s}$. You order ${q}, and $L(z) = ${l}$. How many pieces are ${u ? 'missing' : 'left'} on average? One decimal.`, num: v, tol: .06, hint: u ? '$\\sigma L(z)$' : '$q - \\mu + \\sigma L(z)$', steps: [`Missing: $${s} \\cdot ${l} = ${plain(s * l, 1)}$`, ...(u ? [] : [`Left: $${q} - ${m} + ${plain(s * l, 1)} = ${plain(v, 1)}$`])] }; } },
    { s: 'Expected profit', make: r => { const [k, f, a, b] = r.pick([[.75, .318, 3, 1], [.8, .28, 4, 1], [.5, .399, 1, 1], [.9, .175, 9, 1], [.25, .318, 1, 3]]), e = r.int(1, 10) * 10, s = r.int(2, 12) * 5, m = s * r.int(4, 8), v = a * e * m - (a + b) * e * s * f; return { q: `$C_u = ${a * e}$, $C_o = ${b * e}$, average demand ${m}, $\\sigma = ${s}$, $\\varphi(z^*) = ${f}$. What does the best order earn on average? Whole number.`, num: v, tol: .6, hint: '$C_u\\mu$ minus the cost of uncertainty.', steps: [`$${a * e} \\cdot ${m} = ${a * e * m}$`, `$${(a + b) * e} \\cdot ${s} \\cdot ${f} = ${plain((a + b) * e * s * f, 1)}$`, `Difference: ${plain(v)}`] }; } },
    { s: 'What may a forecast cost?', make: r => { const c = r.int(5, 90), a = r.int(4, 20) * 10, b = a * r.pick([.5, .75, .8, .9, .6]), v = c * (1 - b / a); return { q: `Uncertainty costs ${c} million a year with $\\sigma = ${a}$. A market test would lower $\\sigma$ to ${b}. How many million a year is it worth? Two decimals.`, num: v, tol: .011, hint: 'The cost is proportional to $\\sigma$.', steps: [`$${c} \\cdot (1 - ${b}/${a}) = ${plain(v, 2)}$`] }; } },
    /* Part 4: 13-17 */
    { s: 'Which one in the list?', make: r => { const n = r.pick([20, 25, 30, 40, 52, 60, 80, 90, 125]), k = r.pick([.6, .7, .75, .8, .9, .3]), v = Math.ceil(n * k - 1e-9); return { q: `You have ${n} past days, sorted from small to large, and a ratio of ${k}. Which number in the list is the order?`, num: v, tol: .01, hint: 'Multiply and round up.', steps: [`$${n} \\cdot ${k} = ${plain(n * k, 2)}$, rounded up: ${v}`] }; } },
    { s: 'The order from ten days', make: r => { const a = Array.from({ length: 10 }, () => r.int(20, 99)), k = r.pick([.7, .8, .9, .6, .4]), v = [...a].sort((x, y) => x - y)[Math.ceil(k * 10 - 1e-9) - 1]; return { q: `Demand of ten days: ${a.join(', ')}. The critical ratio is ${k}. What do you order?`, num: v, tol: .01, hint: `Sort them and take number ${Math.ceil(k * 10 - 1e-9)}.`, steps: [`Sorted: ${[...a].sort((x, y) => x - y).join(', ')}`, `Number ${Math.ceil(k * 10 - 1e-9)}: ${v}`] }; } },
    { s: 'Cost on the days of the list', make: r => { const a = Array.from({ length: 4 }, () => r.int(4, 20) * 5), cu = r.int(1, 6) * 2, co = r.int(1, 4), q = r.int(6, 18) * 5, v = a.reduce((s, d) => s + (d > q ? cu * (d - q) : co * (q - d)), 0) / 4; return { q: `$C_u = ${cu}$, $C_o = ${co}$. On four days the demand was ${a.join(', ')}. What would an order of ${q} have cost per day on average? Two decimals.`, num: v, tol: .01, hint: 'Calculate each day, then the average.', steps: [a.map(d => d > q ? `${cu * (d - q)}` : `${co * (q - d)}`).join(' + ') + ` = ${plain(v * 4)}`, `Divided by 4: ${plain(v, 2)}`] }; } },
    { s: 'More seasons', make: r => { const n = r.pick([5, 10, 20]), e = r.int(4, 24), k = r.pick([2, 4, 5, 10]); return { q: `With ${n} past seasons, the extra cost of a quantile from data is about ${e}%. What is it with ${n * k} seasons, in percent? Two decimals.`, num: e / k, tol: .011, hint: 'It falls with $1/n$.', steps: [`$${e}/${k} = ${plain(e / k, 2)}\\%$`] }; } },
    { s: 'Level times weekday', make: r => { const l = r.int(8, 40) * 50, q = r.pick([.9, 1.05, 1.1, 1.2, 1.25, 1.3, 1.4]); return { q: `The last 20 days had ${fmt(l)} order lines on average. The 80% quantile of the ratios (lines divided by level) for Mondays is ${q}. How many lines do you book for Monday?`, num: l * q, tol: .6, hint: 'Level times quantile.', steps: [`$${l} \\cdot ${q} = ${plain(l * q)}$`] }; } },
    /* Part 5: 18-21 */
    { s: 'The game of the experiment', make: r => { const w = r.pick([100, 200, 300, 400]), p = r.pick([8, 10, 12, 20]), c = r.int(1, p - 1), v = w * (p - c) / p; return { q: `The demand is any number from 1 to ${w} with the same chance. The price is ${p}, the cost ${c}, and what is left is worth nothing. What is the best order? Whole number.`, num: v, tol: .6, hint: `The ratio, times ${w}.`, steps: [`Ratio: $${p - c}/${p} = ${plain((p - c) / p, 3)}$`, `Times ${w}: ${plain(v)}`] }; } },
    { s: 'The price of the middle', make: r => { const w = r.pick([100, 200, 300]), t = r.pick([10, 12, 20]), d = r.int(1, 8) * 10; return { q: `The demand is any number from 0 to ${w}, and $C_u + C_o = ${t}$. You order ${d} pieces beside the best amount. How much does this cost per round? ($\\frac{1}{2}(C_u + C_o) f \\Delta^2$ with $f = \\frac{1}{${w}}$) Two decimals.`, num: t * d * d / 2 / w, tol: .011, hint: 'Put in the numbers.', steps: [`$\\frac{1}{2} \\cdot ${t} \\cdot \\frac{${d * d}}{${w}} = ${plain(t * d * d / 2 / w, 2)}$`] }; } },
    { s: 'Pulled to the center', make: r => { const m = 150, b = r.pick([225, 75, 250, 50, 210, 90]), k = r.pick([20, 25, 40, 50, 60]), v = b + (m - b) * k / 100; return { q: `The best order is ${b}, the average demand ${m}. A planner is pulled ${k}% of the way from the best order to the average. What does he order?`, num: v, tol: .06, hint: 'Start at the best order and go a part of the way.', steps: [`Distance: $${m} - ${b} = ${m - b}$`, `$${b} ${m > b ? '+' : '-'} ${k / 100} \\cdot ${Math.abs(m - b)} = ${plain(v, 1)}$`] }; } },
    { s: 'Is the company honest with itself?', make: r => { const n = r.int(2, 20) * 10, k = r.pick([.6, .7, .75, .8, .9]), x = r.int(1, n - 1); return { q: `A company has ${n} products with a critical ratio of ${k}. How many should be sold out at the end of the season, if all orders were right?`, num: n * (1 - k), tol: .1, hint: 'One minus the ratio.', steps: [`$${n} \\cdot ${plain(1 - k, 2)} = ${plain(n * (1 - k), 1)}$`] }; } },
    /* Part 6: 22-25 */
    { s: 'What is left to know', make: r => { const [a, b, c] = r.pick([[5, 4, 3], [13, 12, 5], [10, 8, 6], [17, 15, 8], [25, 24, 7]]), k = r.int(1, 10) * 5; return { q: `Before the season, the demand is uncertain with $\\sigma = ${a * k}$. The first weeks explain a part with the standard deviation ${b * k}. What is the standard deviation of the rest?`, num: c * k, tol: .1, hint: 'Variances: total minus explained.', steps: [`$${a * k}^2 - ${b * k}^2 = ${c * c * k * k}$`, `Root: ${c * k}`] }; } },
    { s: 'The value of waiting', make: r => { const c = r.int(6, 90), a = r.int(3, 20) * 10, b = a * r.pick([.2, .25, .5, .4]), v = c * (1 - b / a); return { q: `Uncertainty costs ${c} million with $\\sigma = ${a}$. After the first weeks, only $\\sigma = ${b}$ is left. You could order everything then, at the same price. How many million do you save? Two decimals.`, num: v, tol: .011, hint: 'The cost is proportional to $\\sigma$.', steps: [`$${c} \\cdot (1 - ${b / a}) = ${plain(v, 2)}$`] }; } },
    { s: 'Taken back', make: r => { const c = r.int(6, 40) * 10, m = r.int(2, 30) * 10, s = r.int(0, c / 10 - 3) * 10, b = s + r.int(1, (c - s) / 10 - 1) * 10, v = m / (m + c - b); return { q: `Cost ${c}, price ${c + m}. The clearance value is ${s}, but the supplier takes unsold goods back for ${b}. What is the critical ratio of the shop now? Two decimals.`, num: v, tol: .006, hint: 'The better offer decides about the overage cost.', steps: [`$C_u = ${m}$, $C_o = ${c} - ${b} = ${c - b}$`, `$${m}/${m + c - b} = ${plain(v, 2)}$`] }; } },
    { s: 'Two colors, one coat', make: r => { const n = r.pick([4, 9, 16]), s = r.int(1, 12) * 10; return { q: `A coat comes in ${n} colors with independent demand, $\\sigma = ${s}$ each. If the coats were made white and dyed only after the first orders, only the total would matter. What is the standard deviation of the total?`, num: s * root(n), tol: .1, hint: 'Variances add up.', steps: [`$${s} \\cdot \\sqrt{${n}} = ${s * root(n)}$, in place of ${n} times ${s}`] }; } },
    /* Part 7: 26-30 */
    { s: 'What does he believe?', make: r => { const co = r.int(1, 30) * 10, k = r.pick([.5, .6, .75, .8, .9, .95]), v = co * k / (1 - k); return { q: `An order covers ${pc(k)} of all cases. The overage cost is ${co}. Which underage cost does the buyer assume?`, num: v, tol: .2, hint: '$C_u = C_o \\cdot \\frac{r}{1 - r}$', steps: [`$${co} \\cdot \\frac{${k}}{${plain(1 - k, 2)}} = ${plain(v, 1)}$`] }; } },
    { s: 'Sold out early', make: r => { const T = r.pick([10, 12, 16, 20]), t = r.int(5, T - 1), u = r.int(2, 30), q = t * u; return { q: `The season has ${T} weeks. ${q} pieces were sold out after ${t} weeks, with equal sales in each week. What was the demand of the whole season, about?`, num: T * u, tol: .6, hint: 'Sales per week, times all weeks.', steps: [`$${q}/${t} = ${u}$ per week`, `$${T} \\cdot ${u} = ${T * u}$`] }; } },
    { s: 'Cut-off data', make: r => { const q = r.int(6, 12) * 10, a = Array.from({ length: 5 }, () => r.int(4, 16) * 10), v = mean(a.map(x => Math.min(x, q))); return { q: `The shop had ${q} pieces every week. The real demand was ${a.join(', ')}. Which average demand does the sales history show?`, num: v, tol: .06, hint: `Nothing above ${q} can be seen.`, steps: [`Visible: ${a.map(x => Math.min(x, q)).join(', ')}`, `Average: ${plain(v, 1)}, in truth ${plain(mean(a), 1)}`] }; } },
    { s: 'The bridge to S7', make: r => { const h = r.int(1, 10), n = r.pick([4, 5, 10, 20]), b = r.int(2, 20) * 10, co = h / n; return { q: `A product is ordered ${n} times a year. One piece costs ${h} to keep for a year, and a missing piece costs ${b}. Treat one cycle like a newsvendor. What is the overage cost for one cycle? Two decimals.`, num: co, tol: .006, hint: 'Holding cost of one cycle.', steps: [`$${h}/${n} = ${plain(co, 2)}$`] }; } },
    { s: 'More than the margin', make: r => { const m = r.int(2, 30) * 10, g = r.int(1, 20) * 10, co = r.int(1, 30) * 10, v = (m + g) / (m + g + co); return { q: `The margin of a product is ${m}. A disappointed customer costs another ${g}. The overage cost is ${co}. What is the critical ratio? Two decimals.`, num: v, tol: .006, hint: 'Both belong into $C_u$.', steps: [`$C_u = ${m + g}$`, `$${m + g}/${m + g + co} = ${plain(v, 2)}$`] }; } }],
  quiz: [
    { q: 'What makes a problem a newsvendor problem?', opts: [['One decision before the demand is known, and little value for what is left', 'Coats, bread, seats, work hours.'], ['The product is a newspaper', 'Only the name comes from there.'], ['The demand is normal', 'The rule works for every shape.']] },
    { q: 'Cost 30, price 50, value after the season 20. What is the critical ratio? Two decimals.', num: .67, tol: .006, hint: '$\\frac{20}{30}$', why: '$C_u = 20$, $C_o = 10$.' },
    { q: 'The best order is…', opts: [['a quantile of the demand', 'The ratio says which one.'], ['the average of the demand', 'Only by accident.'], ['the largest demand of the past', 'This would be right only if leftovers cost nothing.']] },
    { q: 'Demand: average 80, $\\sigma = 20$. Ratio 0.8, $z = 0.842$. What is the best order? Whole number.', num: 97, tol: .6, hint: '$80 + 16.8$', why: '97.' },
    { q: 'When is the best order below the average?', opts: [['When a leftover costs more than a missing piece', 'The ratio is below one half.'], ['Never', 'Think of the fish.'], ['When the demand is very uncertain', 'Uncertainty makes the distance larger, in both directions.']] },
    { q: 'The cost of uncertainty is 60 million with $\\sigma = 30$. What is it with $\\sigma = 20$?', num: 40, tol: .1, hint: 'Proportional.', why: '40 million.' },
    { q: 'You have 40 past days and a ratio of 0.9. Which number in the sorted list do you take?', num: 36, tol: .01, hint: '$40 \\cdot 0.9$', why: 'Number 36.' },
    { q: 'A good forecast without the critical ratio, or the critical ratio with old data: what did the real shop show?', opts: [['Both together are clearly better than each one alone', 'The forecast says what will happen, the ratio what to do.'], ['The forecast is enough', 'It cost a third more than both together.'], ['The ratio is enough', 'It cost twice as much, because the shop was growing.']] },
    { q: 'What did people do in the experiment?', opts: [['They ordered too close to the average', 'Too little of the good product, too much of the bad one.'], ['They always ordered too much', 'Only for the product with the small margin.'], ['They were nearly perfect', 'Not even after many rounds.']] },
    { q: 'What is the idea of a second order during the season?', opts: [['Decide a part later, when more is known', 'The first order can then be smaller.'], ['Get a better price', 'The second order is usually more expensive.'], ['Order the double amount', 'The total changes little.']] },
    { q: 'The supplier takes unsold goods back at a good price. What does the shop do?', opts: [['It orders more', 'Its overage cost falls, and the ratio rises.'], ['It orders less', 'The opposite.'], ['Nothing changes', 'The shop calculates again.']] },
    { q: 'An order covers 90% of the cases, and $C_o = 20$. Which $C_u$ does this assume?', num: 180, tol: .5, hint: '$20 \\cdot 9$', why: '180.' },
    { q: 'Why does an order that is calculated from sales become smaller every year?', opts: [['On sold-out days the real demand is not visible, so the history is too low', 'And the smaller order hides even more.'], ['Customers lose interest', 'In our simulation the demand never changed.'], ['The formula is wrong', 'It is right. The data are not demand.']] }],
  handoff: ['t11', 'You can now decide under uncertainty, once or again and again. But how do you know that a new idea is really better than the old one, and not only lucky? This is the question of T11.'],
  figs: {
    step(b) { figure(b, 'The last coat', 'Expected gain of one more coat, and its two parts.'); let q = 500; const say = el('<p class="say" role="status"></p>'), F0 = x => PHI((x - M) / S), draw = plot(b, 280, w => { const F = frame(w, 280, [100, 900, [200, 400, 600, 800], 'coats'], [0, 600, [0, 200, 400, 600], 'thousand VND']); return F.grid + `<path d="${F.curve(x => CU * (1 - F0(x)))}" fill="none" stroke="var(--teal)" stroke-width="4"/><path d="${F.curve(x => CO * F0(x))}" fill="none" stroke="var(--hot)" stroke-width="4"/><path data-k="v" d="M${F.X(q)} ${F.Y(0)}V22" stroke="var(--ink)" stroke-width="2" stroke-dasharray="5 4"/><circle data-k="a" cx="${F.X(q)}" cy="${F.Y(CU * (1 - F0(q)))}" r="7" fill="var(--teal)"/><circle data-k="b" cx="${F.X(q)}" cy="${F.Y(CO * F0(q))}" r="7" fill="var(--hot)"/>`; }, 'Gain and loss of one more coat'), go = () => { draw(); const g = CU * (1 - F0(q)), l = CO * F0(q); say.innerHTML = `After ${q} coats, one more is sold with ${pc(1 - F0(q))}. It brings ${fmt(g)} and costs ${fmt(l)} on average: <b>${g > l + .5 ? 'order more' : g < l - .5 ? 'too many' : 'stop here'}</b>.`; }; b.append(legend([['Gain if it is sold', 'var(--teal)'], ['Loss if it is left', 'var(--hot)']])); controls(b, range('Order', { min: 150, max: 850, step: 5, value: q }, v => { q = v; go(); })); b.append(say); go(); },
    profit(b) { figure(b, 'The hill of the profit', 'Expected profit of the order. Demand: average 500, σ = 150.'); let q = 500, cu = 600; const co = 300, say = el('<p class="say" role="status"></p>'), P = x => cu * M - COST(x, cu, co), draw = plot(b, 280, w => { const hi = cu * M, F = frame(w, 280, [100, 900, [200, 400, 600, 800], 'pieces'], [-.6 * hi, hi, [-.5 * hi, 0, .5 * hi, hi], 'share of the ideal profit', v => fmt(v / hi * 100) + '%']), qb = M + S * Z(cu / (cu + co)); return F.grid + `<path d="${F.curve(P)}" fill="none" stroke="var(--teal)" stroke-width="4"/><path d="M${F.X(qb)} ${F.Y(P(qb))}V${F.Y(-.6 * hi)}" stroke="var(--teal)" stroke-width="2" stroke-dasharray="5 4"/><circle data-k="p" cx="${F.X(q)}" cy="${F.Y(Math.max(-.6 * hi, P(q)))}" r="8" fill="var(--hot)"/>`; }, 'Expected profit by order size'), go = () => { draw(); const r = cu / (cu + co), qb = M + S * Z(r); say.innerHTML = `Ratio ${fmt(r, 2)}, best order <b>${fmt(qb)}</b>. With ${q} the plan loses ${fmt((P(qb) - P(q)) / Math.abs(P(qb)) * 100, 1)}% of the best expected result.`; }; controls(b, range('Order', { min: 120, max: 880, step: 5, value: q }, v => { q = v; go(); }), seg('Underage cost, with 300 for a leftover', [[75, '75, fish'], [300, '300'], [600, '600, coat'], [2700, '2,700']], 600, v => { cu = +v; go(); })); b.append(say); go(); },
    rules(b) { figure(b, 'Five rules, one real shop', 'Dots: order lines per day, 6 June to 8 December 2011. Line: how much the rule books.'); let k = 'mean'; const memo = {}, get = x => memo[x] ??= TEST(x, 40, 10), box = el('<div></div>'), say = el('<p class="say" role="status"></p>'), N = Y.length - START, draw = plot(b, 280, w => { const F = frame(w, 280, [0, N, [0, 40, 80, 120, 160], 'day'], [0, 5500, [0, 2000, 4000], 'lines']); return F.grid + Y.slice(START).map((y, i) => `<circle cx="${F.X(i + .5).toFixed(1)}" cy="${F.Y(Math.min(5500, y)).toFixed(1)}" r="${w < 520 ? 2.2 : 3.2}" fill="var(--teal)" opacity=".65"/>`).join('') + `<path d="${line(get(k).q.map((y, i) => [F.X(i + .5), F.Y(Math.min(5500, y))]))}" fill="none" stroke="var(--hot)" stroke-width="2.5"/>`; }, 'Real order lines and booked capacity', true), go = () => { draw(); box.innerHTML = hbars(Object.keys(RULES).map(x => [RULES[x][0], get(x).cost, x === k ? 'hot' : '', x]), 280, 0); say.innerHTML = `${RULES[k][0]}: <b>£${fmt(get(k).cost, 0)}</b> per day for mistakes. Enough places on ${pc(get(k).ok)} of the days. The goal is 80%.`; }; controls(b, seg('Rule', [['mean', 'Average'], ['all', 'Ratio, all'], ['point', 'Forecast only'], ['recent', 'Ratio, 20 days'], ['full', 'All together']], k, v => { k = v; go(); })); b.append(box, say); go(); },
    game(b) { figure(b, 'Your own ten rounds', 'Demand: 1 to 300, all equally likely. Price 12.'); let c = 3, r = Model.rng(Date.now() % 1e6 + 1), H = []; const inp = range('Your order', { min: 0, max: 300, step: 5, value: 150 }, () => {}), box = el('<div></div>'), say = el('<p class="say" role="status"></p>'), val = () => +inp.querySelector('input').value, go = () => { const best = 300 * (12 - c) / 12; box.innerHTML = H.length ? tab(['Round', 'Ordered', 'Demand', 'Profit'], H.map((h, i) => [i + 1, h[0], h[1], fmt(h[2])])) : ''; const t = H.reduce((a, h) => a + h[2], 0); say.innerHTML = H.length < 10 ? `Product with cost ${c}. Round ${H.length + 1} of 10. ${H.length ? `Profit so far: ${fmt(t)}.` : 'Choose an amount and press the button.'}` : `Your average order: <b>${fmt(mean(H.map(h => h[0])))}</b>. Best in each round: <b>${best}</b>. Your profit was ${fmt(t)}. With ${best} in the same ten rounds: ${fmt(H.reduce((a, h) => a + 12 * Math.min(best, h[1]) - c * best, 0))}. In ten rounds, luck still decides a lot.`; bt.disabled = H.length >= 10; }, bt = el('<button type="button" class="go">Order</button>'), again = el('<button type="button">Start again</button>'); bt.onclick = () => { const q = val(), d = 1 + Math.floor(r() * 300); H.push([q, d, 12 * Math.min(q, d) - c * q]); go(); }; again.onclick = () => { H = []; go(); }; controls(b, seg('Cost of one piece', [[3, '3, high margin'], [9, '9, low margin']], 3, v => { c = +v; H = []; go(); }), inp, bt, again); b.append(say, box); go(); },
    two(b) { figure(b, 'How much now, how much later?', 'Expected profit in million VND. The second order costs 60 more per coat.'); let q1 = 400, e = 60; const n = 4000, rr = Model.rng(77), A = Array.from({ length: n }, () => nz(rr) * root(S * S - 2500)), B = Array.from({ length: n }, () => nz(rr) * 50), ma = mean(A), mb = mean(B), D = A.map((a, i) => 500 + a - ma + B[i] - mb), P = (q, x) => { const cu = 600 - x, co = 300 + x, z = Z(cu / (cu + co)); let s = 0; for (let i = 0; i < n; i++) { const t = Math.max(q, 500 + A[i] - ma + z * 50), v = Math.min(D[i], t); s += 1500 * v + 600 * (t - v) - 900 * t - x * (t - q); } return s / n / 1000; }, memo = {}, C = x => memo[x] ??= Array.from({ length: 36 }, (_, i) => [i * 20, P(i * 20, x)]), say = el('<p class="say" role="status"></p>'), draw = plot(b, 270, w => { const F = frame(w, 270, [0, 700, [0, 200, 400, 600], 'first order'], [170, 290, [180, 210, 240, 270], 'million VND']); return F.grid + `<path d="M${F.X(0)} ${F.Y(250.9)}H${F.X(700)}" stroke="var(--navy)" stroke-width="2" stroke-dasharray="6 4"/><path d="${line(C(e).filter(p => p[1] > 170).map(([x, y]) => [F.X(x), F.Y(y)]))}" fill="none" stroke="var(--teal)" stroke-width="4"/><circle data-k="p" cx="${F.X(q1)}" cy="${F.Y(Math.max(170, P(q1, e)))}" r="8" fill="var(--hot)"/>`; }, 'Profit by size of the first order'), go = () => { draw(); const v = P(q1, e); say.innerHTML = `${q1} coats now, the rest after three weeks: about <b>${fmt(v)} million</b>, ${fmt(Math.abs(v / 250.9 - 1) * 100, 0)}% ${v > 250.9 ? 'more' : 'less'} than with one order.`; }; b.append(legend([['Two orders', 'var(--teal)'], ['Best single order', 'var(--navy)']])); controls(b, range('First order', { min: 0, max: 700, step: 10, value: q1 }, v => { q1 = v; go(); }), seg('Extra cost later', [[0, '0'], [60, '60'], [100, '100'], [200, '200']], 60, v => { e = +v; go(); })); b.append(say); go(); },
    spiral(b) { figure(b, 'Learning from sales', 'Each winter the shop orders the two-thirds quantile of its last ten winters.'); let s = 4, hid = 'y'; const say = el('<p class="say" role="status"></p>'), run = h => { const r = Model.rng(s * 7 + 1), a = Array.from({ length: 10 }, () => M + S * nz(r)), o = []; for (let t = 0; t < 40; t++) { const q = pickq(a.slice(-10), 2 / 3), d = M + S * nz(r); o.push(q); a.push(h ? Math.min(q, d) : d); } return o; }, draw = plot(b, 270, w => { const F = frame(w, 270, [0, 40, [0, 10, 20, 30, 40], 'winters'], [300, 700, [300, 400, 500, 600, 700], 'coats ordered']), c = v => Math.max(300, Math.min(700, v)); return F.grid + `<path d="M${F.X(0)} ${F.Y(QB)}H${F.X(40)}" stroke="var(--navy)" stroke-width="2" stroke-dasharray="6 4"/><path d="${line(run(hid === 'y').map((q, i) => [F.X(i + .5), F.Y(c(q))]))}" fill="none" stroke="var(--${hid === 'y' ? 'hot' : 'teal'})" stroke-width="3.5"/>`; }, 'Orders over forty winters', true), go = () => { draw(); const v = run(hid === 'y'); say.innerHTML = `First order ${fmt(v[0])}, after 40 winters <b>${fmt(v.at(-1))}</b>. The best order is always ${fmt(QB)}.`; }, bt = el('<button type="button" class="go">Another shop</button>'); bt.onclick = () => { s++; go(); }; controls(b, seg('History', [['y', 'Sales'], ['n', 'True demand']], 'y', v => { hid = v; go(); }), bt); b.append(say); go(); }
  } };
}
