/* T5: random variables. Data: 500 real products (data/s3-demand.js), otherwise small tables that can be added up by hand. */
{ const R = String.raw,
  plain = (x, d = 0) => fmt(x, d).replace(/,/g, '').replace('−', '-'),
  pc = (x, d = 0) => fmt(x * 100, d) + '%',
  { sum, mean, sd } = Stat,
  /* The stall: chance of selling 0 to 4 boxes a day, prices in thousand VND */
  PX = [.1, .2, .3, .25, .15], PRICE = 100, COST = 35,
  EX = (p, f = x => x) => p.reduce((a, v, x) => a + v * f(x), 0),
  VX = p => EX(p, x => x * x) - EX(p) ** 2,
  gain = (x, q) => PRICE * Math.min(x, q) - COST * q,
  EG = q => EX(PX, x => gain(x, q)),
  atLeast = k => sum(PX.slice(k)),
  /* Two shops, 0 to 2 pallets each */
  J = { same: [[.15, .10, .05], [.10, .20, .10], [.05, .10, .15]], ind: [[.09, .12, .09], [.12, .16, .12], [.09, .12, .09]], opp: [[.05, .10, .15], [.10, .20, .10], [.15, .10, .05]] },
  jE = (T, f) => T.reduce((a, r, i) => a + r.reduce((b, v, j) => b + v * f(i, j), 0), 0),
  jCov = T => jE(T, (x, y) => x * y) - jE(T, x => x) * jE(T, (x, y) => y),
  jS = T => [0, 1, 2, 3, 4].map(s => jE(T, (x, y) => x + y === s ? 1 : 0)),
  /* The 500 products */
  W = Real.products.map(p => p.weeks), Wn = Real.products.map(p => p.name), item = n => W[Wn.indexOf(n)],
  cov = (a, b) => { const x = mean(a), y = mean(b); return sum(a.map((v, i) => (v - x) * (b[i] - y))) / (a.length - 1); },
  cor = (a, b) => cov(a, b) / sd(a) / sd(b), drop = (a, i) => a.filter((_, j) => j !== i), top = a => a.indexOf(Math.max(...a)),
  SDS = W.map(sd), VARS = SDS.map(x => x * x), TOT = W[0].map((_, t) => sum(W.map(w => w[t]))), sT = sd(TOT), sSep = sum(SDS), sInd = Math.sqrt(sum(VARS)),
  part = (a, b) => { const w = W.map(x => x.slice(a, b)), s = w.map(sd), t = TOT.slice(a, b); return { sep: sum(s), ind: Math.sqrt(sum(s.map(x => x * x))), real: sd(t), m: mean(t) }; }, P1 = part(0, 36),
  nice = m => { const e = 10 ** Math.floor(Math.log10(m / 2)); return [5, 2, 1].map(x => x * e).find(x => x * 2 <= m) || e; },
  far = k => { let n = 0; W.forEach((w, i) => { const m = mean(w); w.forEach(v => { n += Math.abs(v - m) >= k * SDS[i]; }); }); return n / (W.length * 48); },
  AVC = (() => { const z = W.map((w, i) => { const m = mean(w); return w.map(v => (v - m) / SDS[i]); }), t = z[0].map((_, k) => sum(z.map(x => x[k]))); return (sd(t) ** 2 - 500) / (500 * 499); })(),
  D1 = item('Doormat Peace On Earth Blue'), D2 = item('Doormat Topiary'), B1 = item('Chocolate Hot Water Bottle'), B2 = item('White Skull Hot Water Bottle'), PI = item('Picnic Basket Wicker Large'), CR = cor(D1, D2), CR0 = cor(drop(D1, top(D1)), drop(D2, top(D1))),
  /* Pooling */
  sdn = (n, s, r = 0) => s * Math.sqrt(n * (1 + (n - 1) * r)), UNIT = 125, ROAD = 35e3, SHOP = 30, keep = r => 2 * (10 * SHOP - sdn(10, SHOP, r)), RHO = ((10 * SHOP - ROAD / UNIT / 2) ** 2 / SHOP ** 2 / 10 - 1) / 9,
  /* Demand during a random lead time */
  vD = (l, vl, m, s) => l * s * s + m * m * vl, LEAD = [[3, .25], [5, .5], [7, .25]], lE = L => sum(L.map(([l, p]) => l * p)), lV = L => sum(L.map(([l, p]) => l * l * p)) - lE(L) ** 2,
  Phi = z => { const t = 1 / (1 + .2316419 * Math.abs(z)), d = .3989422804 * Math.exp(-z * z / 2), q = d * t * (.31938153 + t * (-.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429)))); return z > 0 ? 1 - q : q; },
  cdf = (L, x, m = 100, s = 30) => sum(L.map(([l, p]) => p * Phi((x - m * l) / (s * Math.sqrt(l))))), qtl = (L, p) => { let a = 0, b = 3000; for (let i = 0; i < 60; i++) { const c = (a + b) / 2; cdf(L, c) < p ? a = c : b = c; } return a; },
  FIX = [[5, 1]], RISK = [[4, .75], [8, .25]], sR = Math.sqrt(vD(lE(RISK), lV(RISK), 100, 30)), RULE = 500 + 1.645 * sR,
  tab = (h, rows) => `<div class="scroll"><table><thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,
  LOADW = `import numpy as np\nimport pandas as pd\n\nweekly = pd.read_csv("weekly.csv")\nW = weekly.pivot_table(index="code", columns="week", values="units", aggfunc="sum", fill_value=0)\nprint(W.shape)      # 500 products, 48 weeks\n`;
Lessons.t5 = { code: 'T5', title: 'Random variables', cpim: null, lead: 'Tomorrow\'s demand is a number that you do not know yet. But you can calculate with it: what it is worth on average, how far it can jump, and what happens when you add up ten shops, five hundred products, or the days until a truck arrives.', strands: [],
  days: [['What is it worth on average?', ['cake', 'rv', 'expect', 'profit', 'flaw', 'drill1'], 65, 'You will choose the stock for a day with an unknown demand, and see why a plan with the average demand promises too much.'],
    ['How far from the average?', ['same', 'variance', 'short', 'rules', 'cheb', 'drill2'], 60, 'You will measure how uncertain a number is, and prove a limit that holds for every demand, whatever its shape.'],
    ['Two unknown numbers together', ['joint', 'sume', 'cov', 'sumvar', 'zero', 'drill3'], 65, 'You will prove what happens to the average and to the variance when you add two uncertain numbers.'],
    ['What a correlation can hide', ['corr', 'bound', 'oneweek', 'pairs', 'cause', 'drill4'], 55, 'You will see a correlation of 0.98 between two real products disappear when one single week is taken away.'],
    ['Ten shops or one warehouse?', ['root', 'rho', 'decide', 'not', 'drill5'], 60, 'You will derive the square root rule, and find the correlation at which a central warehouse stops paying off.'],
    ['Five hundred real products', ['guess', 'floor', 'season', 'matrix', 'heavy', 'drill6'], 65, 'You will test the rule on a real shop, find that it is wrong by a factor of almost three, and find out why.'],
    ['The truck that is sometimes late', ['truck', 'twoparts', 'lever', 'shape', 'drill7'], 65, 'You will decide what is worth more: a faster supplier or a more reliable one.']],
  sections: [
  /* ================= Part 1 ================= */
  { id: 'cake', lens: 'sc', title: 'How many boxes for tomorrow?', html: R`
<p>A stall sells fresh fruit boxes for ${PRICE} thousand VND each. A box costs ${COST} thousand. What is left in the evening is thrown away. From many days of notes, the owner knows this:</p>
${tab(['Boxes asked for in a day', ...PX.map((_, x) => x)], [['Share of the days', ...PX.map(p => pc(p))]])}
<p>How many boxes should be ready in the morning? In T3 you solved a problem of this kind with a list of past days. Now we go one step further and work with probabilities, because then we can answer questions that no past day has asked. But first use your eyes. Choose a number of boxes, let the stall run for one day, then for thirty, then for a thousand, and watch what becomes calm.</p>
<div data-fig="stall"></div>
<p>One day tells you nothing. With three boxes, you may lose ${COST * 3} or win ${gain(3, 3)}. But after some hundred days, the average profit hardly moves any more. It comes to rest on a number that depends only on your choice of boxes. This is the most important observation of the lesson. A single day is unpredictable, and the average of many days is not. So although we cannot plan tomorrow, we can plan a <b>rule</b> for all days.</p>
<p>In this part you will calculate the number without running the stall at all. Then the lesson asks what happens around this average, what happens when several uncertain things are added, and how much a warehouse, a truck or a contract is worth because of it.</p>
<div data-ask="0"></div>` },
  { id: 'rv', lens: 'math', title: 'A number that depends on chance', html: R`
<p>We need words for what the stall has shown. In T4, an event happened or did not happen. Now each outcome gives a <b>number</b>: the boxes sold, the days until a truck arrives, the weight of a pallet. Such a number is called a [[random variable::A number that is decided by chance. Written with a capital letter, such as X. Its possible values are written with a small letter]].</p>
<p>The notation confuses many students, so take a minute for it. The capital letter $X$ stands for the number before you know it. The small letter $x$ stands for one possible value. In the morning, the demand is $X$. In the evening, it has become an $x$. So $P(X = 2) = ${PX[2]}$ reads: "the chance that the demand is 2".</p>
<p>The list of all values with their chances is the [[distribution::All possible values of a random variable, each with its probability. The probabilities add up to 1]] of $X$. The chances add up to 1, since exactly one of the values must happen:</p>
$$\sum_x P(X = x) = ${PX.join(' + ')} = 1$$
<p>From the distribution you can answer any question about one day. The chance that at least 3 boxes are asked for is $P(X \ge 3) = ${PX[3]} + ${PX[4]} = ${plain(atLeast(3), 2)}$.</p>
<p>Where does the table come from? From past days. This makes it a <b>model</b> and not a fact about tomorrow. It is right only if tomorrow is a day like the others. A holiday, or a new stall next door, needs another table. All results of this lesson are proved correctly, and all of them are only as good as the table that you put in.</p>
<div data-ask="1"></div>` },
  { id: 'expect', lens: 'math', title: 'The expected value', html: R`
<p>Now we want the number on which the average comes to rest. Begin with the demand. Imagine 1,000 days. In about 100 of them nobody comes, in 200 one box is asked for, in 300 two, in 250 three, in 150 four. Add up all boxes and divide by 1,000:</p>
$$\frac{100 \cdot 0 + 200 \cdot 1 + 300 \cdot 2 + 250 \cdot 3 + 150 \cdot 4}{1{,}000} = ${plain(EX(PX), 2)}$$
<p>The 1,000 cancels out. What stays is each value times its chance, and this no longer needs any days. It is the [[expected value::The average over very many repetitions: each possible value times its probability, all added up. Written E(X), or μ]] of $X$:</p>
$$E(X) = \sum_x x \cdot P(X = x) = ${PX.map((p, x) => `${x} \\cdot ${p}`).slice(1).join(' + ')} = ${plain(EX(PX), 2)}$$
<p>It is often written $\mu$ ("mu"). {{gsn}} The name is not a good one. You should not <i>expect</i> ${plain(EX(PX), 2)} boxes, because no day has ${plain(EX(PX), 2)} boxes. It is a weighted average, as in T3, with probabilities as weights. If you put weights on a ruler, at 0, 1, 2, 3 and 4, the ruler is in balance at ${plain(EX(PX), 2)}.</p>
<p>There is a second way to get the same number, and it looks at the boxes and not at the days. Ask for each box how likely it is that somebody wants it. The first box is asked for with the chance $P(X \ge 1) = ${plain(atLeast(1), 2)}$, the second with $P(X \ge 2) = ${plain(atLeast(2), 2)}$, and so on:</p>
$$E(X) = P(X \ge 1) + P(X \ge 2) + P(X \ge 3) + P(X \ge 4) = ${[1, 2, 3, 4].map(k => plain(atLeast(k), 2)).join(' + ')} = ${plain(EX(PX), 2)}$$
<p>Why is it the same? Look at a day with 3 boxes. In the first sum it counts 3 times its chance. In the second sum its chance appears in $P(X \ge 1)$, in $P(X \ge 2)$ and in $P(X \ge 3)$: also three times. The two ways count the same boxes in another order, like adding a table by rows or by columns. The first way is better for calculating. The second one is better for deciding, because a decision is usually about one more box. You will need it in a moment.</p>
<div data-ask="2"></div>` },
  { id: 'profit', lens: 'sc', title: 'From the demand to the profit', html: R`
<p>The owner is not paid for demand. He is paid for sales, and he cannot sell more than he has. With $q$ boxes in the morning, the profit is a function of the demand:</p>
$$g(X) = ${PRICE} \cdot \min(X, q) - ${COST}\,q$$
<p>To find the average profit, do we need the distribution of the profit first? No. Every demand leads to exactly one profit, so the chance of the demand is also the chance of this profit. Take each demand, calculate its profit, and multiply by its chance:</p>
$$E\big(g(X)\big) = \sum_x g(x) \cdot P(X = x)$$
${tab(['Boxes ready', ...PX.map((_, x) => `Demand ${x}`), 'Average profit'], [1, 2, 3, 4].map(q => [q, ...PX.map((_, x) => fmt(gain(x, q))), `<b>${fmt(EG(q), 1)}</b>`]))}
<p>Three boxes are best, with ${plain(EG(3), 0)} thousand a day. Compare this with the first figure: it is the height at which the line for three boxes came to rest. Many people would have prepared two, because the average demand is only ${plain(EX(PX), 2)}. Why is three better than the average suggests? The table gives the answer and hides the reason, so use the second way from the last section, and ask only about the last box.</p>
<p>The third box costs ${COST} for sure. It is sold with the chance $P(X \ge 3) = ${plain(atLeast(3), 2)}$, so it brings ${plain(atLeast(3) * PRICE, 0)} on average. That is ${plain(atLeast(3) * PRICE - COST, 0)} more than it costs: take it. The fourth box brings $${plain(atLeast(4), 2)} \times ${PRICE} = ${plain(atLeast(4) * PRICE, 0)}$ and costs ${COST}: leave it. So a box may be worth preparing although it will be thrown away on most days. What counts is the price that it brings on the other days.</p>
<div class="key"><p>Add one more unit as long as the chance to sell it, times the price, is more than its cost. This little rule is the seed of lesson S8.</p></div>
<div data-ask="3"></div>
<div data-run="0"></div>` },
  { id: 'flaw', lens: 'math', title: 'Why plans with averages promise too much', html: R`
<p>A manager makes the plan in another way. "The average demand is about 2. So we prepare 2 boxes, sell 2 boxes, and earn $2 \times ${PRICE} - 2 \times ${COST} = ${gain(2, 2)}$." In truth, 2 boxes earn only ${plain(EG(2), 0)} on average. The plan is wrong by ${plain((gain(2, 2) / EG(2) - 1) * 100, 0)}%, and it will be missed month after month, although the forecast of the demand is right. People will look for somebody who works badly, and nobody does.</p>
<p>What went wrong? He put the average into the function. But in general</p>
$$E\big(g(X)\big) \ne g\big(E(X)\big)$$
<p>The figure shows why, with only two days. Both together have a demand of 2.5 on average. Move them apart, and compare the profit at the average demand with the average of the two profits.</p>
<div data-fig="flaw"></div>
<p>As long as both days lie on the straight part of the line, nothing is lost. The gap opens as soon as one day passes the corner. On good days the profit cannot rise, because the boxes are sold out. On bad days it falls. So the good days do not pay back the bad ones. For every function that bends downwards like this one ([[concave::A curve that bends downwards. The straight line between two of its points lies below the curve]]), the average of the profits lies <b>below</b> the profit at the average. For a function that bends upwards, such as the cost of being late, it lies above. This is Jensen's inequality from T2, now with probabilities.</p>
<p>Savage calls this mistake the flaw of averages. {{sav}} You find it in every budget that puts one number where a distribution belongs: average travel time, average price of fuel, average number of sick workers.</p>
<p>Must we then never use an average? That would be too much. The figure has already shown when it is safe: on a straight line. Then the numbers $a$ and $b$ simply come out of the sum:</p>
$$E(aX + b) = \sum_x (ax + b)\,P(X = x) = a \sum_x x\,P(X = x) + b \sum_x P(X = x) = a\,E(X) + b$$
<p>A truck costs 2 million plus 15 thousand per km. Here you may use the average distance, because no capacity limit and no fine bends the line. So before you put an average into a calculation, look for a limit, a minimum or a fine. These are the places where the line bends.</p>
<div data-ask="4"></div>
<div data-essay="0"></div>` },
  { id: 'drill1', lens: 'math', title: 'Practice: expected values', html: R`<div data-drills="0-5"></div>` },
  /* ================= Part 2 ================= */
  { id: 'same', lens: 'sc', title: 'Two suppliers, the same average', html: R`
<p>The flaw of averages has one cause: days differ. The more they differ, the larger the gap. So the next question is how to measure this difference. Two suppliers both need 10 days on average.</p>
${tab(['', '8 days', '9 days', '10 days', '11 days', '18 days'], [['Supplier A', '–', '25%', '50%', '25%', '–'], ['Supplier B', '80%', '–', '–', '–', '20%']])}
<p>Check it: for B, $0.8 \cdot 8 + 0.2 \cdot 18 = 10$. In most weeks B is even the faster one. Still, no planner would call them equal. With A you are ready after 11 days for sure. With B you must be able to wait 18 days, or explain an empty shelf every fifth time.</p>
<p>The expected value is blind for this. You need a second number that says how far the values lie from the average. You know it already from T3, for data. Now you will build it for a random variable, and this time it will do more than describe. It will tell you what happens when you add things.</p>
<div data-ask="5"></div>` },
  { id: 'variance', lens: 'math', title: 'Variance and standard deviation', html: R`
<p>The distance from the average is $X - \mu$. The first idea is to take its expected value. It is useless, because the distances to the left and to the right cancel out:</p>
$$E(X - \mu) = E(X) - \mu = 0$$
<p>So do what helped in T3, and square the distance first. The [[variance::The expected squared distance from the expected value. Written Var(X) or σ²]] is the expected squared distance, and the standard deviation $\sigma$ ("sigma") is its square root:</p>
$$\mathrm{Var}(X) = E\big((X - \mu)^2\big) \qquad\qquad \sigma = \sqrt{\mathrm{Var}(X)}$$
<p>For supplier A this gives $0.25 \cdot (-1)^2 + 0.5 \cdot 0^2 + 0.25 \cdot 1^2 = 0.5$, so $\sigma = 0.71$ days. For supplier B it gives $0.8 \cdot (-2)^2 + 0.2 \cdot 8^2 = 16$, so $\sigma = 4$ days. The planner's feeling has become a number. Look at where the 16 comes from: the rare delay of 8 days brings 12.8 of it, although it happens only in one case of five. Squares give much weight to rare, large surprises, and for a planner this is usually right.</p>
<p>A careful student asks why T3 divided by $n - 1$ and here nothing is divided at all. There you had $n$ data points, and your number was an <b>estimate</b> of $\sigma^2$, made from what happened to happen. Here the distribution itself is known, so nothing is estimated, and there is no $n$. The two numbers belong to two worlds, the sample and the model. The more days you collect, the closer the estimate comes to $\sigma^2$.</p>
<div data-ask="6"></div>` },
  { id: 'short', lens: 'math', title: 'A shorter way to calculate it', html: R`
<p>As in T3, the definition explains the variance, and another form is better for calculating it. Multiply out the square. The expected value of several terms is taken term by term, as in the rule for straight lines from Part 1. Remember that $\mu$ is a fixed number:</p>
$$E\big((X - \mu)^2\big) = E\big(X^2 - 2\mu X + \mu^2\big) = E(X^2) - 2\mu\,\underbrace{E(X)}_{\mu} + \mu^2 = E(X^2) - \mu^2$$
<div class="key"><p>$\mathrm{Var}(X) = E(X^2) - \big(E(X)\big)^2$. In words: the average of the squares, minus the square of the average.</p></div>
<p>For the stall, $E(X^2) = ${PX.map((p, x) => `${x * x} \\cdot ${p}`).slice(1).join(' + ')} = ${plain(EX(PX, x => x * x), 2)}$. So $\mathrm{Var}(X) = ${plain(EX(PX, x => x * x), 2)} - ${plain(EX(PX), 2)}^2 = ${plain(VX(PX), 4)}$ and $\sigma = ${plain(Math.sqrt(VX(PX)), 2)}$ boxes.</p>
<p>Do not treat this only as a trick for calculating. Read it once more from the side of the last part. $E(X^2)$ is the average of a function, and $(E(X))^2$ is the function at the average. The difference between them is never negative, because it is a variance. So here is the flaw of averages for the function $x^2$, which bends upwards, and now we even know its size. If your storage cost grows with the square of the stock, a plan with the average stock is too cheap, by exactly the variance.</p>
<div data-ask="7"></div>` },
  { id: 'rules', lens: 'math', title: 'Other units, another starting point', html: R`
<p>In practice you rarely want the variance of the pallets. You want the variance of the money. A pallet costs 12 euros to handle, and the office costs 500 euros a day. If $X$ pallets arrive, the cost is $12X + 500$. What is its variance? The mean moves to $12\mu + 500$. So the distance from the mean is</p>
$$(12X + 500) - (12\mu + 500) = 12\,(X - \mu)$$
<p>The 500 is gone. Square it, take the expected value, and the 12 comes out as $12^2$. In general:</p>
$$\mathrm{Var}(aX + b) = a^2\,\mathrm{Var}(X) \qquad\qquad \sigma_{aX + b} = |a|\,\sigma_X$$
<p>So a fixed amount never changes the risk. A factor changes the standard deviation in the same way as the unit: 0.5 days are 12 hours. You know both results from T3 for data. They hold here for the same reason, because only distances from the mean enter the calculation.</p>
<p>There is a consequence for percentages that surprises many managers. The coefficient of variation from T3 is $\sigma / \mu$. A factor $a$ cancels out, so it is the same in boxes and in kilograms. But a fixed amount does change it, because it changes only $\mu$. Take a product with $\mu = 20$ and $\sigma = 10$. If a large customer adds a fixed order of 80 a week, the coefficient falls from 50% to 10%. The report says that the product has become easy to plan. The uncertain part is exactly as large as before, and it needs the same safety stock.</p>
<div data-ask="8"></div>` },
  { id: 'cheb', lens: 'math', title: 'A limit that holds for every shape', html: R`
<p>What is a standard deviation good for, if you know nothing else? A product has a weekly demand with $\mu = 200$ and $\sigma = 40$. You do not know the shape. How often can the demand be 80 or more away from the average, that is, two standard deviations? It sounds impossible to answer. But think of what a large distance costs. Values far away make the variance large, and the variance is given. So there cannot be too many of them.</p>
<p>This thought becomes a proof in one line. Look at the sum that makes the variance, and keep only the values that are at least $k\sigma$ away from the average. Each of them has a squared distance of at least $k^2\sigma^2$:</p>
$$\sigma^2 = \sum_x (x - \mu)^2 P(X = x) \;\ge \sum_{\text{far } x} (x - \mu)^2 P(X = x) \;\ge\; k^2\sigma^2 \cdot P(\text{far})$$
<p>Divide by $k^2\sigma^2$, and you have the [[Chebyshev inequality::For every distribution, the chance to be k or more standard deviations away from the average is at most 1/k²]]:</p>
$$P\big(|X - \mu| \ge k\sigma\big) \le \frac{1}{k^2}$$
<p>So two standard deviations are reached in at most 25% of the weeks, whatever the shape. The proof has not used a single property of the product. How good is such a general statement for real products? Here are 500 products of a British online shop over 48 weeks. {{ret}} For each product, the average and the standard deviation come from its own weeks. Move $k$ and compare the limit with what really happened.</p>
<div data-fig="cheb"></div>
<p>The limit holds, and it is far away. Only ${pc(far(2), 1)} of the weeks are two or more standard deviations out, not 25%. This is the price for knowing nothing: <b>the limit is safe, but wasteful</b>. It must also be true for the strangest distribution that anybody can invent, and your product is not so strange. If you know the shape, you can do much better. That is the subject of T6. Use Chebyshev when you must promise something about a product that nobody knows yet.</p>
<div data-ask="9"></div>
<div data-run="1"></div>` },
  { id: 'drill2', lens: 'math', title: 'Practice: variance', html: R`<div data-drills="5-10"></div>` },
  /* ================= Part 3 ================= */
  { id: 'joint', lens: 'sc', title: 'Two shops on the same street', html: R`
<p>So far there was one uncertain number. Real decisions depend on several, and here the interesting part begins. Two shops each sell 0, 1 or 2 pallets of water a day. One truck brings the water for both. What it must carry is the sum $X + Y$. If you know each shop perfectly, do you know the sum?</p>
<p>You do not. You must also know how they move <b>together</b>. The table in the figure shows the chance of each pair. This is the [[joint distribution::A table with the probability of every pair of values of two random variables]]. The sums at the edge are the distributions of each shop alone. Switch between the three worlds. Look first at the edges, and then at the sum.</p>
<div data-fig="joint"></div>
<p>In all three worlds, each shop alone is the same: 30%, 40%, 30%, with an average of 1 and a variance of 0.6. If you asked the two shop managers separately, you could never find out in which world you live. The average of the sum is also the same, 2 pallets. But the days with 4 pallets, the ones that decide the size of the truck, happen three times as often on a hot street as in a world where the shops share the same customers.</p>
<p>So the average of a sum seems to be easy, and its spread is not. The next sections prove both.</p>
<div data-ask="10"></div>` },
  { id: 'sume', lens: 'math', title: 'Averages always add up', html: R`
<p>Start with the easy one. Take the joint table. The expected sum is the sum over all cells. Split it into two parts:</p>
$$E(X + Y) = \sum_x \sum_y (x + y)\,P(x, y) = \sum_x x \underbrace{\sum_y P(x, y)}_{P(X = x)} + \sum_y y \underbrace{\sum_x P(x, y)}_{P(Y = y)}$$
<p>The inner sums are the edges of the table, and the edges were the same in all three worlds. So</p>
<div class="key"><p>$E(X + Y) = E(X) + E(Y)$. Always. The two numbers may depend on each other in any way. {{gsn}}</p></div>
<p>Go through the proof again and look for the word "independent". It is not there. This makes the rule much stronger than it looks. Take a warehouse with 400 products. Product $i$ is out of stock with the chance $p_i$. How many products are out of stock on average? It sounds like a hard question, because the products influence each other: they share suppliers, ships and workers.</p>
<p>Give each product a variable $X_i$ that is 1 if it is out of stock and 0 if not. Its expected value is $1 \cdot p_i + 0 \cdot (1 - p_i) = p_i$. The number of empty places is the sum of all $X_i$, so the average is simply $p_1 + p_2 + \dots + p_{400}$. If each $p_i$ is 3%, you expect 12 empty places. Perhaps many are empty on the same day, because one ship is late. The average does not care. The bad days are worse then, but for this there are more good ones.</p>
<p>A variable that is only 0 or 1 is called an [[indicator::A random variable that is 1 if an event happens and 0 if not. Its expected value is the probability of the event]]. It turns counting questions into sums. You used it in T1, in T4 and in SQL, and you will use it again and again in optimization.</p>
<div data-ask="11"></div>` },
  { id: 'cov', lens: 'math', title: 'Do they move together?', html: R`
<p>Now the spread, where the three worlds did differ. You need a number that says whether two variables are high at the same time. Take a week and look at both distances from the average, $X - \mu_X$ and $Y - \mu_Y$. If both are high or both are low, the product of the two is positive. If one is high and the other low, it is negative. So the sign of the product says "together" or "against each other". The average of this product is the [[covariance::The expected product of the two distances from the average. Positive if two variables tend to be high at the same time]]:</p>
$$\mathrm{Cov}(X, Y) = E\big((X - \mu_X)(Y - \mu_Y)\big)$$
<p>A product of two lengths is an area, so you can see a covariance. In the picture, every week is a point, and its product is the area of a rectangle between the point and the two averages. Move through the weeks, and look for the ones that decide the result.</p>
<div data-fig="quad"></div>
<p>Most weeks add almost nothing. Three weeks before Christmas bring the large rectangles, and they alone make about 70% of the covariance. Keep this in mind for Part 4.</p>
<p>As with the variance, there is a shorter way. Multiply out and use that averages add up:</p>
$$\mathrm{Cov}(X, Y) = E(XY) - \mu_X\mu_Y - \mu_X\mu_Y + \mu_X\mu_Y = E(XY) - \mu_X\,\mu_Y$$
<p>On the hot street, $E(XY) = 1 \cdot 0.2 + 2 \cdot (0.1 + 0.1) + 4 \cdot 0.15 = ${plain(jE(J.same, (x, y) => x * y), 1)}$, so the covariance is $${plain(jE(J.same, (x, y) => x * y), 1)} - 1 \cdot 1 = ${plain(jCov(J.same), 1)}$. Compare the definitions, and you see that the variance is the covariance of a variable with itself. From data, you divide the sum of the products by $n - 1$, as in T3.</p>
<div data-ask="12"></div>` },
  { id: 'sumvar', lens: 'math', title: 'Variances add up only sometimes', html: R`
<p>With this number the spread of a sum is easy. The distance of the sum from its average is the sum of the two distances. Square it, as you did at school with $(a + b)^2$:</p>
$$\big((X - \mu_X) + (Y - \mu_Y)\big)^2 = (X - \mu_X)^2 + (Y - \mu_Y)^2 + 2\,(X - \mu_X)(Y - \mu_Y)$$
<p>Take the expected value of each part, and you have the most important line of this lesson:</p>
<div class="key"><p>$\mathrm{Var}(X + Y) = \mathrm{Var}(X) + \mathrm{Var}(Y) + 2\,\mathrm{Cov}(X, Y)$</p></div>
<p>Check it with the three worlds. On the hot street it gives $0.6 + 0.6 + 2 \cdot 0.2 = 1.6$, as the figure said. With shared customers it gives $0.6 + 0.6 - 2 \cdot 0.2 = 0.8$. So the connection between the shops is a part of the risk of the truck, and it stands in no report about a single shop.</p>
<p>If the two are independent, the covariance is zero, and the last term disappears. Independent means that every cell of the table is the product of its two edges. Then the double sum falls apart into two simple sums:</p>
$$E(XY) = \sum_x\sum_y x\,y\,P(X = x)\,P(Y = y) = \Big(\sum_x x\,P(X = x)\Big)\Big(\sum_y y\,P(Y = y)\Big) = \mu_X\,\mu_Y$$
<p>So for independent variables, the <b>variances</b> add up. The standard deviations never do, unless one of them is zero or the two always move in step. With $\sigma = 3$ and $\sigma = 4$, the sum has $\sqrt{9 + 16} = 5$, not 7. Remember this small example, because Part 5 will turn it into a warehouse.</p>
<p>What about a difference? Many people think that uncertainty also cancels when you subtract. $Y$ becomes $-Y$, its variance stays the same, and only the sign of the covariance changes: $\mathrm{Var}(X - Y) = \mathrm{Var}(X) + \mathrm{Var}(Y) - 2\,\mathrm{Cov}(X, Y)$. If a delivery and a demand are both uncertain and independent, the stock that is left is <b>more</b> uncertain than each of them.</p>
<div data-ask="13"></div>
<div data-run="2"></div>` },
  { id: 'zero', lens: 'math', title: 'Zero covariance is not independence', html: R`
<p>Independent variables have a covariance of zero. Does it work backwards? If the covariance is zero, may you treat two things as independent? Many reports do this, and it is wrong. Here is the smallest example. A cold store should have 4 degrees. The temperature is 1 degree too low, right, or 1 degree too high, each with the chance 1/3. The energy that is lost grows with the square of the mistake:</p>
${tab(['Mistake $X$', '−1', '0', '1'], [['Lost energy $Y = X^2$', '1', '0', '1']])}
<p>If you know $X$, you know $Y$ exactly. There is no stronger dependence. But $E(XY) = E(X^3) = \frac{-1 + 0 + 1}{3} = 0$ and $E(X) = 0$, so the covariance is zero.</p>
<p>How can this be? The covariance asks only one question: does a <b>straight line</b> through the points go up or down? A curve that first falls and then rises answers "neither". This happens in real data. Too little stock is expensive, and too much stock is expensive too. Put stock and cost into a table, and the covariance may be close to zero, although the stock decides the cost. So a covariance of zero means "no straight line", and not "no connection". Always draw the points before you trust the number.</p>
<div data-ask="14"></div>` },
  { id: 'drill3', lens: 'math', title: 'Practice: sums and covariance', html: R`<div data-drills="10-15"></div>` },
  /* ================= Part 4 ================= */
  { id: 'corr', lens: 'data', title: 'A covariance without units', html: R`
<p>Two bottles from the real shop have a covariance of ${fmt(cov(B1, B2))}. Is that much? You cannot say, because the number depends on the unit. If you count in dozens and not in pieces, it becomes 144 times smaller, and the shop is still the same. You had this problem with the variance in T3, and the same cure helps. Divide by both standard deviations. The units cancel out, and you get the [[correlation::The covariance divided by both standard deviations. A number from −1 to 1 without a unit. Written ρ, or r when it comes from data]]:</p>
$$\rho = \frac{\mathrm{Cov}(X, Y)}{\sigma_X\,\sigma_Y}$$
<p>Say "rho". From data, it is often called $r$. For the two bottles: ${plain(cov(B1, B2), 0)} / (${plain(sd(B1), 1)} · ${plain(sd(B2), 1)}) = ${plain(cor(B1, B2), 2)}. For the hot street: $0.2 / (\sqrt{0.6} \cdot \sqrt{0.6}) = 0.33$.</p>
<p>You can turn the formula around, and that is how you will use it in planning. If somebody gives you two standard deviations and a correlation, then $\mathrm{Cov}(X, Y) = \rho\,\sigma_X\,\sigma_Y$, and the variance of the sum is</p>
$$\mathrm{Var}(X + Y) = \sigma_X^2 + \sigma_Y^2 + 2\,\rho\,\sigma_X\,\sigma_Y$$
<p>Test it at the two ends. With $\rho = 1$, the right side is $(\sigma_X + \sigma_Y)^2$: the standard deviations add up, and nothing is saved. With $\rho = -1$ it is $(\sigma_X - \sigma_Y)^2$: each one cancels the other. Everything in between is a partial saving, and $\rho$ tells you how large it is.</p>
<div data-ask="15"></div>` },
  { id: 'bound', lens: 'math', title: 'Why it never leaves −1 to 1', html: R`
<p>I have used the ends 1 and −1 as if they were natural limits. Are they? A correlation is a covariance divided by something, so why should it never be 1.3? There is a nice proof in three lines. Measure both variables in their own standard deviations: $U = X/\sigma_X$ and $V = Y/\sigma_Y$. Both have the variance 1, and their covariance is $\rho$. Now look at the sum and the difference:</p>
$$\mathrm{Var}(U + V) = 1 + 1 + 2\rho = 2(1 + \rho) \qquad\qquad \mathrm{Var}(U - V) = 1 + 1 - 2\rho = 2(1 - \rho)$$
<p>A variance is an average of squares, so it cannot be negative. The first one gives $\rho \ge -1$, the second one $\rho \le 1$.</p>
<p>The proof also tells you what happens at the end. If $\rho = 1$, then $\mathrm{Var}(U - V) = 0$. So $U - V$ never changes, and $Y$ is a straight line in $X$: all points lie on one rising line. This is the only way to reach 1.</p>
<p>And what does 0.5 mean? <b>Not</b> "half of the time" and not "50%". In K1 you will see that $\rho^2$ is the share of the variance that a straight line explains. With $\rho = 0.5$ that is 25%. So a correlation of 0.5 sounds stronger than it is, and one of 0.3 explains only 9%.</p>
<div data-ask="16"></div>` },
  { id: 'oneweek', lens: 'data', title: 'A strong correlation that is one week', html: R`
<p>Now you have a clean number between −1 and 1, and it is tempting to let the computer search with it. Search the 500 real products for pairs that sell together, and one of the first hits is a pair of doormats, "Peace on Earth Blue" and "Topiary". Their correlation over 48 weeks is ${plain(CR, 2)}. Should you put them next to each other in the warehouse, or sell them as a set? Look at the points first, and then take the largest week away.</p>
<div data-fig="week"></div>
<p>In one single week, ${fmt(Math.max(...D1))} and ${fmt(D2[top(D1)])} pieces were ordered. In the other 47 weeks there is no connection at all: without that week, the correlation is $${plain(CR0, 2)}$. Probably one business customer filled his own shop.</p>
<p>How can one week of 48 decide everything? Remember the rectangles from Part 3. The covariance is made of products of distances, and a week that is far away in both directions has a rectangle that is larger than all others together. Here this one week makes 98% of the whole covariance. It is the same weakness as the mean and the variance had in T3. So a correlation answers the question "was there a common movement?", and you wanted to know "is there a common <b>habit</b>?".</p>
<p>There is a simple defense, and you should make it a routine. Draw the points, which takes ten seconds. Then calculate the correlation again without the largest week. If the number breaks down, it was one event and not a habit. If you have too many pairs for drawing, use ranks in place of the values (largest week = 48, next = 47, …). Then no week can count more than another.</p>
<div data-ask="17"></div>
<div data-run="3"></div>` },
  { id: 'pairs', lens: 'data', title: 'If you search long enough', html: R`
<p>Even an honest correlation without a single extreme week can mean nothing. The reason is not in the data but in the way you found it. How many pairs did you search? With 500 products there are $\binom{500}{2} = ${fmt(500 * 499 / 2)}$ pairs. In T4 you saw what happens if you look at many small samples and pick the best one: you find luck.</p>
<p>How strong can luck be here? We can measure it. Mix the 48 weeks of every product at random, each product on its own. Now nothing can be connected. Search again. The highest correlation in the mixed data is about 0.96, in twenty tries never below 0.92. In such data, "0.96" means nothing at all.</p>
<p>So use the mixing as a ruler, as you used the nonsense groups in T3. In the real data, 560 pairs are above 0.7. In mixed data it is about 120 pairs. So there are real connections in the list, more than luck can explain. But you cannot tell from the number alone which pair is one of them.</p>
<div class="key"><p>A pattern that you <b>searched</b> for needs a second test: other weeks, another year, or a reason that you can check.</p></div>
<div data-ask="18"></div>` },
  { id: 'cause', lens: 'sc', title: 'Which question do you ask?', html: R`
<p>Suppose that a correlation has passed all these tests. It is a habit, and it is no luck. What may you do with it? Hot water bottles and candles sell in the same weeks. Nobody buys a candle because of the bottle. Winter sells both. A [[common cause::Something that moves two variables at the same time, so that they are correlated without influencing each other]] stands behind most correlations in demand. You met it in T4, as the storm that hits two suppliers.</p>
<p>Every textbook warns that correlation is not causation, and students then believe that a correlation without a cause is useless. This goes too far. Whether you need the cause depends on the decision. If you ask <b>"how much space do I need for both?"</b>, you only need the correlation. Whatever the reason, both are full in December. If you ask <b>"will more candles be sold if I make the bottles cheaper?"</b>, the correlation is worthless. Now you want to know what happens if <b>you</b> change something, and the data show only what happened when nobody did. For this you need an experiment, or the methods of K8. In short, watching and acting need different knowledge.</p>
<p>And a third question comes before both: is the common cause something that you can <b>forecast</b>? Winter comes every year. You will see in Part 6 that this changes everything.</p>
<div data-ask="19"></div>
<div data-essay="1"></div>` },
  { id: 'drill4', lens: 'math', title: 'Practice: correlation', html: R`<div data-drills="15-19"></div>` },
  /* ================= Part 5 ================= */
  { id: 'root', lens: 'sc', title: 'The square root rule', html: R`
<p>You know now what happens to the spread when uncertain numbers are added. This line of mathematics is worth warehouses. Ten shops sell the same electric fan. In each shop the weekly demand has an average of 100 and a standard deviation of ${SHOP}. Every shop keeps a safety stock of two standard deviations, 60 pieces. (Why two, and what this protects, comes in S7. Here it is just the rule of the company.) Together: 600 pieces that wait for a bad week.</p>
<p>Somebody proposes one central warehouse for all ten. What safety stock does it need by the same rule? The demand is now $X_1 + X_2 + \dots + X_{10}$. If the shops are independent, all covariances are zero, and the variances add up:</p>
$$\mathrm{Var}(X_1 + \dots + X_n) = n\,\sigma^2 \qquad\Rightarrow\qquad \sigma_{\text{total}} = \sigma\sqrt{n}$$
<p>With ten shops: $${SHOP}\sqrt{10} = ${plain(sdn(10, SHOP), 1)}$. Two of them are ${plain(2 * sdn(10, SHOP), 0)} pieces. Not 600. The protection is the same as before, the customers are the same, and more than 400 fans have become unnecessary.</p>
<p>Where did the uncertainty go? The average demand grows with $n$, the uncertainty only with $\sqrt{n}$. When one shop has a bad week, another one has a good week. In ten separate rooms, the surplus of one shop cannot help the other. In one warehouse it can. This is called [[risk pooling::Serving several uncertain demands from one stock or one capacity, so that high and low demands cancel out]]. The share that you still need is $\frac{\sigma\sqrt{n}}{n\,\sigma} = \frac{1}{\sqrt{n}}$. Eppen showed in 1979, for normal demand, that the total cost of holding and missing stock follows the same rule. {{epp}}</p>
<div data-ask="20"></div>` },
  { id: 'rho', lens: 'math', title: 'When the shops are not independent', html: R`
<p>The calculation contains the word "if". If the shops are independent. But a hot week is hot for all ten shops, and everybody buys a fan. Write out the variance of the sum in full. There are $n$ variances, and one covariance $\rho\sigma^2$ for each ordered pair of different shops, $n(n-1)$ of them:</p>
$$\sigma_{\text{total}}^2 = n\,\sigma^2 + n(n-1)\,\rho\,\sigma^2 = n\,\sigma^2\big(1 + (n-1)\rho\big)$$
<p>Before you go on, use the figure. Set the correlation to 0.2, which looks small, and then raise the number of shops as far as you can. How far does the stock fall?</p>
<div data-fig="pool"></div>
<p>It falls at the beginning, and then it stops. The formula shows why. With $\rho = 0$ you have the square root rule. With $\rho = 1$ the bracket becomes $n$, so $\sigma_{\text{total}} = n\sigma$, and one warehouse needs exactly as much as ten. Between them, the bracket contains $(n-1)\rho$, so with many shops even a small correlation is multiplied by a large number. Divide $\sigma_{\text{total}}$ by the separate total $n\sigma$, and let $n$ grow:</p>
$$\frac{\sigma_{\text{total}}}{n\,\sigma} = \sqrt{\frac{1 + (n-1)\rho}{n}} \;\longrightarrow\; \sqrt{\rho}$$
<p>With $\rho = 0.2$ you will never get below $\sqrt{0.2} = 45\%$ of the separate safety stock, not with ten shops and not with a thousand. <b>What all shops share cannot be pooled away.</b> Only the part that belongs to each shop alone can. The weather is shared. The customer who happens to come on Tuesday is not.</p>
<div data-ask="21"></div>` },
  { id: 'decide', lens: 'sc', title: 'Is the central warehouse worth it?', html: R`
<p>Does this theoretical difference matter for a real contract? A fan costs 500 thousand VND. For the money in it, the space and the insurance, the company calculates with 25% a year. So one piece in stock costs ${UNIT} thousand a year. One central warehouse means longer ways to the customers: 35 million more for transport every year. All other costs stay the same.</p>
${tab(['Correlation', 'Safety stock, central', 'Pieces saved', 'Saved per year (million)', 'After transport'], [0, .1, .2, .3, .5].map(r => [r, fmt(600 - keep(r)), fmt(keep(r)), fmt(keep(r) * UNIT / 1000, 1), `<b>${fmt((keep(r) * UNIT - ROAD) / 1000, 1)}</b>`]))}
<p>The decision turns around. With independent shops the central warehouse wins clearly. At $\rho = 0.3$ it loses money. Nothing else has changed, neither the demand of any shop nor any cost. Where is the border? The saving must pay 35 million, so at least $35{,}000/${UNIT} = ${fmt(ROAD / UNIT)}$ pieces must go. Then 320 pieces are left, which is $\sigma_{\text{total}} = 160$:</p>
$$${SHOP}^2 \cdot 10\,(1 + 9\rho) = 160^2 \qquad\Rightarrow\qquad \rho = \frac{1}{9}\Big(\frac{25{,}600}{9{,}000} - 1\Big) = ${plain(RHO, 3)}$$
<p>So the whole project depends on one number that is on no invoice and that nobody will mention in the meeting. Before anybody signs a contract for a building, somebody should calculate the correlation from past weeks. And Part 4 has shown how carefully one must do that.</p>
<div data-ask="22"></div>
<div data-run="4"></div>` },
  { id: 'not', lens: 'sc', title: 'What the rule does not say', html: R`
<p>"One warehouse in place of ten saves 68% of the stock." You will hear this sentence from consultants, and you can now judge it like an expert. It takes a true theorem and forgets the conditions.</p>
<p>The first problem is that the theorem speaks about the <b>safety stock</b> only. A large part of the stock is there because goods arrive in large lots or are on the way. That part follows other rules (S4 and S5). The second is the word independent, which you know. The third is that the shops must be of <b>similar size</b>. If one shop makes 90% of the uncertainty, the other nine have little to add. And the fourth is that the theorem counts <b>only stock</b>. The customer waits longer, and transport costs more. S18 and R6 weigh these against each other.</p>
<p>On the other side, the idea is wider than the sentence. You can pool without moving a single box, wherever one resource serves several uncertain demands. A company can finish the product late. In S1, Hewlett-Packard kept one basic printer for all countries, and so the uncertainty of the countries was added before the stock was made. It can use the same part in many products. It can train workers for two jobs, so that they go where the queue is. Or the shops can see each other's stock and send goods between them.</p>
<p>In each case ask the same question: do the demands go up and down <b>at different times</b>? If they do, one shared resource is worth more than many separate ones. If they do not, you have only built a larger room.</p>
<div data-ask="23"></div>
<div data-essay="2"></div>` },
  { id: 'drill5', lens: 'math', title: 'Practice: pooling', html: R`<div data-drills="19-23"></div>` },
  /* ================= Part 6 ================= */
  { id: 'guess', lens: 'data', title: 'Test the rule on a real shop', html: R`
<p>A good theory should be tested on data that it has never seen. Five hundred real products, one warehouse. Each product alone is wild. The typical coefficient of variation is ${fmt(Stat.q(SDS.map((s, i) => s / mean(W[i])), .5) * 100)}%: the standard deviation is larger than the average. If you add up all 500 standard deviations, you get ${fmt(sSep)} pieces a week.</p>
<p>How uncertain is the <b>total</b> of all products? It decides how many people you need for packing. The average total is ${fmt(mean(TOT))} pieces a week. Products are of different size, so use the general form of the square root rule, "add the variances":</p>
$$\sqrt{\sigma_1^2 + \sigma_2^2 + \dots + \sigma_{500}^2} = ${plain(sInd, 0)}$$
<p>That would be only ${pc(sInd / mean(TOT))} of the average. Very calm. Now add up the real weeks and measure: the standard deviation of the total is <b>${fmt(sT)}</b>, or ${pc(sT / mean(TOT))}. The rule is wrong by a factor of ${fmt(sT / sInd, 1)}. What does this mean for the people in the packing hall? Suppose you hire them for the average plus two of the calculated standard deviations. Then ${TOT.slice(36).filter(v => v > mean(TOT) + 2 * sInd).length} of the last 12 weeks before Christmas are too much for them.</p>
<p>The formula was not wrong. Its condition was: the products are not independent. But how strong must the connection be to destroy the result so completely? Guess the average correlation between two products before you go on.</p>
<div data-ask="24"></div>` },
  { id: 'floor', lens: 'math', title: 'Tiny correlations, large effect', html: R`
<p>The average correlation over all ${fmt(500 * 499 / 2)} pairs is <b>${plain(AVC, 3)}</b>. In a drawing you would see nothing at all. Most people would call this zero, and a statistician who looks at one pair would agree. Now remember the bracket from Part 5, with $n = 500$:</p>
$$1 + (n - 1)\rho = 1 + 499 \cdot ${plain(AVC, 3)} = ${plain(1 + 499 * AVC, 1)}$$
<p>The variance of the total is not a little larger. It is about ${plain(1 + 499 * AVC, 0)} times as large as the independent one, for products of equal size. Here the products have different sizes, and the real factor is $(${plain(sT, 0)}/${plain(sInd, 0)})^2 = ${plain((sT / sInd) ** 2, 1)}$.</p>
<p>How can something invisible have such an effect? The reason is in the counting. There are 500 variances, but $500 \cdot 499 = ${fmt(500 * 499)}$ covariances. Each is tiny, and there are 499 of them for every variance. Of the variance of the total, only ${pc(sInd ** 2 / sT ** 2)} comes from the products themselves. The other ${pc(1 - sInd ** 2 / sT ** 2)} come from the many tiny connections. The figure adds the real products one after the other. Look for the point at which the two lines separate.</p>
<div data-fig="many"></div>
<p>With few products, the two lines are almost the same, so somebody who tests the rule on ten products will report that it works. The difference appears only when you add many. This is a general danger of small tests. An effect that is too small to be seen in the test can still decide the result at full size.</p>
<div data-ask="25"></div>` },
  { id: 'season', lens: 'data', title: 'What do they share?', html: R`
<p>What connects a doormat and a tea cup? A tiny correlation between all products must have a cause that touches all of them. Look at the total: in weeks 1 to 36 the shop sells ${fmt(P1.m)} pieces a week, in weeks 37 to 48 it sells ${fmt(part(36, 48).m)}. The whole shop grows before Christmas. A season is a common cause for everything.</p>
<p>Test this explanation. If it is right, the connection must become weaker without these weeks. Take only the first 36 weeks, and the standard deviation of the total falls from ${fmt(sT)} to ${fmt(P1.real)}. The independent rule would give ${fmt(P1.ind)}, so a connection is still there, but it is much weaker. You can see the same in the last figure with its second button.</p>
<p>Now the important question. <b>Is Christmas a risk?</b> You know that it comes, and you know roughly how large it is. A change that you can forecast needs a plan, not a safety stock. What you must protect yourself against is only the part that your forecast does not see.</p>
<div class="key"><p>Do not calculate a safety stock from the spread of the <b>demand</b>. Calculate it from the spread of the <b>forecast errors</b>. The same holds for correlations: what counts for pooling is whether the errors move together.</p></div>
<p>This mistake goes in both directions. With a season in the numbers, you keep too much stock. With a new product that has only calm weeks behind it, you keep too little. In both cases the standard deviation was calculated correctly from the wrong series. S6 will give you the errors, and S7 the stock.</p>
<div data-ask="26"></div>` },
  { id: 'matrix', lens: 'tech', title: 'All covariances in one table', html: R`
<p>We have spoken about 124,750 pairs. How do you calculate with so many numbers without getting lost? You need no loop. Put all covariances into one square table with 500 rows and 500 columns. This is the [[covariance matrix::A square table. Row i, column j holds the covariance of variable i with variable j. The variances stand on the diagonal]]. On its diagonal stand the variances, because $\mathrm{Cov}(X, X) = \mathrm{Var}(X)$.</p>
<p>Then the long formula becomes one short sentence. <b>The variance of the total is the sum of all cells.</b> With three products:</p>
${tab(['', 'A', 'B', 'C'], [['A', '<b>9</b>', '2', '0'], ['B', '2', '<b>16</b>', '−3'], ['C', '0', '−3', '<b>4</b>']])}
<p>The sum is $9 + 16 + 4 + 2(2 + 0 - 3) = 27$, so $\sigma = 5.2$. With independent products it would be $\sqrt{29} = 5.4$. The table also makes the counting argument visible. The diagonal has $n$ cells and the whole table has $n^2$. When $n$ grows, the diagonal becomes a thin line in a large field, and the field decides.</p>
<p>NumPy makes the table with <code>np.cov(W)</code>, one row of <code>W</code> for each product, and <code>.sum()</code> adds up all cells. In T12 you will learn to write this as a matrix product. Then you can ask at once: what if we buy twice as much of A and nothing of C?</p>
<div data-run="5"></div>
<div data-ask="27"></div>` },
  { id: 'heavy', lens: 'math', title: 'When single weeks are huge', html: R`
<p>There is one more hidden condition, and it is so basic that most books do not mention it. The square root rule needs a standard deviation that means something. In T3 you saw data with a long right tail, where a few cases decide the total. For some products, the more data you collect, the larger the standard deviation becomes, because sooner or later an even larger order comes. Then the number that you put into the rule is only a report about the past.</p>
<p>Bimpikis and Markakis have studied pooling for such [[heavy tails::A distribution in which extreme values are rare, but so large that they decide the total]]. The shops are still independent, but the benefit is smaller than the square root promises. {{bim}} In their model, the separate safety stock is $n^{(\alpha - 1)/\alpha}$ times as large as the central one. The number $\alpha$ describes the tail. For normal demand $\alpha = 2$, and you get $\sqrt{n}$. The smaller $\alpha$ is, the heavier is the tail.</p>
${tab(['Shops', 'Factor with α = 2', 'α = 1.7', 'α = 1.4', 'α = 1.2'], [4, 10, 100].map(n => [n, ...[2, 1.7, 1.4, 1.2].map(a => fmt(n ** ((a - 1) / a), 1))]))}
<p>For sneakers of a large shop chain in North America, they found a tail with $\alpha$ near 1.4. With ten shops, the central warehouse then needs about half of the separate stock, not a third.</p>
<p>Can you explain this without a formula? Pooling works because highs and lows cancel out. If one shop has a week that is 50 times the average, no other shop has a low that is deep enough, because demand cannot fall below zero. So a very large high has no partner, and it comes into the central warehouse with its full size.</p>
<div data-ask="28"></div>` },
  { id: 'drill6', lens: 'math', title: 'Practice: many products', html: R`<div data-drills="23-26"></div>` },
  /* ================= Part 7 ================= */
  { id: 'truck', lens: 'sc', title: 'How much will be sold until it arrives?', html: R`
<p>All sums so far were sums over shops or products. The same mathematics works over time. You have ordered. Until the truck comes, you live from what is on the shelf. The daily demand has $\mu = 100$ and $\sigma = 30$, and the days are independent. The truck needs 5 days. The demand until it comes is a sum of 5 days: average 500, standard deviation $30\sqrt{5} = ${plain(30 * Math.sqrt(5), 1)}$. This is the square root rule again.</p>
<p>But trucks are not exact. In truth this one needs 3 days with 25%, 5 days with 50%, and 7 days with 25%. The average is still 5. So the average demand until it arrives is still 500. And the standard deviation? Now you add up a <b>random number</b> of random days, and none of our rules covers this. Guess first: is it a little above ${plain(30 * Math.sqrt(5), 0)}, or a lot?</p>
<div data-ask="29"></div>` },
  { id: 'twoparts', lens: 'math', title: 'Two sources of uncertainty', html: R`
<p>Two things are uncertain at once, and this makes the problem look hard. The trick is one that you know from T4, where you split the parts of a factory by supplier. First pretend that you know one of the two, then take the average over it. Call the number of days $L$ and the demand until arrival $D$.</p>
<p>If the truck needs exactly $L = l$ days, $D$ is a sum of $l$ days. Its average is $\mu l$, and its variance is $\sigma^2 l$. Turn the short formula of the variance around, $E(D^2) = \mathrm{Var} + \text{average}^2$:</p>
$$E(D \mid l) = \mu\,l \qquad\qquad E(D^2 \mid l) = \sigma^2 l + \mu^2 l^2$$
<p>Why do we go through $E(D^2)$ and not simply average the variances? Because the average of $D$ also changes with $l$, and this change is a part of the uncertainty. $E(D^2)$ keeps both. Now take the average over the possible values of $L$. Averages add up, so</p>
$$E(D) = \mu\,E(L) \qquad\qquad E(D^2) = \sigma^2 E(L) + \mu^2 E(L^2)$$
<p>And the variance is $E(D^2) - (E(D))^2 = \sigma^2 E(L) + \mu^2\big(E(L^2) - E(L)^2\big)$. The last bracket is the variance of $L$:</p>
<div class="key"><p>$\mathrm{Var}(D) = E(L)\,\sigma^2 + \mu^2\,\mathrm{Var}(L)$</p></div>
<p>The first part comes from the customers, the second from the truck. For our truck, $\mathrm{Var}(L) = 0.25 \cdot 4 + 0.25 \cdot 4 = 2$:</p>
$$\mathrm{Var}(D) = 5 \cdot 900 + 10{,}000 \cdot 2 = 4{,}500 + 20{,}000 = 24{,}500 \qquad \sigma_D = ${plain(Math.sqrt(vD(5, 2, 100, 30)), 1)}$$
<p>More than twice as much as with the exact truck, and ${pc(20000 / 24500)} of the variance comes from the truck. Few people guess this. The formula explains it if you look at the letters in front. A day of delay costs a whole day of <b>average</b> sales. That is why $\mu$, and not $\sigma$, stands in front of $\mathrm{Var}(L)$. The customers may be completely regular, and a late truck still empties the shelf.</p>
<div data-ask="30"></div>` },
  { id: 'lever', lens: 'sc', title: 'Faster, or more reliable?', html: R`
<p>A formula with two parts is also a map for spending money, because you can pay to make each part smaller. Two carriers make you an offer. Today the truck needs 5 days on average, with a standard deviation of 1.41 days. <b>Fast</b> needs 4 days with the same standard deviation. <b>Steady</b> needs 5 days as today, but with a standard deviation of 0.5 days. Both cost the same. Which one would you take? Set both offers in the figure, once for a product that sells 100 a day and once for one that sells 5.</p>
<div data-fig="lead"></div>
${tab(['Product', 'Today', 'Fast', 'Steady'], [['Water: 100 a day, σ = 30', [100, 30]], ['Spare part: 5 a day, σ = 10', [5, 10]]].map(([n, [m, s]]) => [n, ...[[5, 2], [4, 2], [5, .25]].map(([l, v]) => fmt(Math.sqrt(vD(l, v, m, s)), 1))]))}
<p>The table shows $\sigma_D$. For water, Steady is far better: ${fmt(Math.sqrt(vD(5, .25, 100, 30)), 0)} against ${fmt(Math.sqrt(vD(4, 2, 100, 30)), 0)}. For the spare part, Fast wins. So "which carrier is better?" has no answer without the product. Compare the two parts of the formula, and you see which one to buy. If $\mu^2\,\mathrm{Var}(L)$ is the larger one, the product sells much and evenly, so <b>pay for reliability</b>. If $E(L)\,\sigma^2$ is the larger one, the product sells little and unevenly, so <b>pay for speed</b>.</p>
<p>Speed has a second advantage that is not in $\sigma_D$. By Little's law from S2, one day less means one day of sales less on the road, here 100 pieces, always. So the table does not finish the decision. It tells you what each offer is worth on one side of the balance.</p>
<div data-ask="31"></div>
<div data-essay="3"></div>` },
  { id: 'shape', lens: 'data', title: 'The spread is not the whole story', html: R`
<p>You know the average and the variance of $D$. Do you know how much stock you need? Most textbooks go on as if you did. Here are three trucks that all need 5 days on average. Switch between them, and compare the two vertical lines: the stock that is really enough for 95%, and the one that a usual rule gives.</p>
<div data-fig="mix"></div>
<p>The third truck needs 4 days in three of four cases. In the fourth case something goes wrong, and it takes 8. The demand until arrival has <b>two hills</b>, and a variance cannot say this. For 95% safety you need ${fmt(qtl(RISK, .95))} pieces. The usual rule for 95% is "average plus 1.64 standard deviations", and it gives ${fmt(RULE)}. This stock covers only ${pc(cdf(RISK, RULE))} of the cases, because it ends in the middle of the second hill. At the other end, the surprise is reversed. For 60% you need only ${fmt(qtl(RISK, .6))}, less than with the exact truck (${fmt(qtl(FIX, .6))}), because most of the time this truck is simply faster.</p>
<p>This is not a curiosity of an invented example. Eppen and Martin showed in 1988 that the usual rule can be far from the right stock when the lead time is random. {{emk}} Chopra, Reinhardt and Dada continued: for service levels between 50% and about 70%, a more reliable truck can even <b>raise</b> the stock that you need, and there it is better to cut the lead time itself. {{cho}}</p>
<p>The formula has one more condition. It needs a lead time that has nothing to do with the demand. Before a holiday, everybody orders more, and all trucks are late. Then both parts are high at the same time, and the truth is worse than the formula. So what should you do in practice? If you have the data, do not use a formula at all. Take past lead times and past days, draw them at random, and count. That is what the program does. The formula is still worth its proof, because it tells you <b>why</b> the stock is high and where to spend money. The simulation tells you how high it is.</p>
<div data-run="6"></div>
<div data-ask="32"></div>` },
  { id: 'drill7', lens: 'math', title: 'Practice: random lead times', html: R`<div data-drills="26-30"></div>` }],
  mine: [[R`Explain it`, R`Explain to a manager, without the word "variance", why ten shops need more safety stock than one warehouse, and why this advantage becomes small when all shops have the same weather.`], [R`Use it`, R`Find something in your life that adds uncertain parts: a way with a bus and a train, or a project with several steps. Estimate the average and the spread of each part, calculate the spread of the sum, and say which part you would make more reliable first.`], [R`Doubt it`, R`Which condition in this lesson (independent, similar size, normal weeks, a lead time that does not depend on demand) is most often wrong in a company that you know? How would you test it with data?`]],
  asks: [
    { q: 'You prepare 1 box every day. What is the average profit per day? In thousand VND.', num: EG(1), tol: .05, hint: `The box costs ${COST} for sure. It is sold unless nobody comes.`, why: `It is sold on ${pc(atLeast(1))} of the days: $${plain(atLeast(1), 1)} \\times ${PRICE} - ${COST} = ${plain(EG(1), 0)}$.` },
    { q: 'Which of these is a random variable?', opts: [['The number of damaged boxes in tomorrow\'s delivery', 'It is a number, and chance decides which one.'], ['"The delivery is late"', 'This is an event. It happens or not. But "1 if late, 0 if not" would be a random variable.'], ['The number of boxes that you ordered yesterday', 'It is fixed. You know it.']] },
    { q: 'A container is lost with a chance of 0.2%. Its goods are worth 80,000 dollars. What is the expected loss per container? In dollars.', num: 160, tol: .5, hint: 'Only two values: 80,000 with the chance 0.002, and 0.', why: '$80{,}000 \\times 0.002 = 160$. An insurance must cost more than this, or the insurer goes bankrupt. You may still buy it, if you could not survive the loss of one container.' },
    { q: `The stall can buy a fourth box for only 10 thousand. The other three still cost ${COST}. Is the fourth box a good idea now?`, opts: [['Yes. It brings 15 on average and costs 10', `$${atLeast(4)} \\times ${PRICE} = 15$. For the last box only its own cost counts.`], ['No. It is sold on only 15% of the days', 'Rarely sold, but at a price that is ten times its cost.'], ['No. Three boxes are the best number', 'They were, at the old cost. The rule must be used again when the cost changes.']] },
    { q: 'A warehouse can pack 500 orders a day. The number of orders is 500 on average, but it varies. How many orders are packed on average?', opts: [['Fewer than 500', 'On weak days it packs less. On strong days it still packs only 500. The function $\\min(X, 500)$ bends downwards.'], ['Exactly 500', 'This puts the average into the function. It is the flaw of averages.'], ['More than 500, because of the strong days', 'The strong days are cut off at 500.']] },
    { q: 'You must guarantee a delivery to your customer in 12 days. Which supplier do you take for a single, very important order?', opts: [['A, because it never needs more than 11 days', 'B is late in 20% of the cases, and then by 6 days.'], ['B, because it is usually faster', 'Usually. But the question is about the promise.'], ['It does not matter, because the average is the same', 'The average is 10 for both. The promise is broken by the spread.']] },
    { q: 'A truck needs 2 days with 50% and 6 days with 50%. What is the standard deviation, in days?', num: 2, tol: .01, hint: 'The average is 4. How far away is each value?', why: 'Both values are 2 days away: $0.5 \\cdot 4 + 0.5 \\cdot 4 = 4$, and $\\sqrt{4} = 2$.' },
    { q: 'For a product you know $E(X) = 20$ and $E(X^2) = 436$. What is the standard deviation?', num: 6, tol: .01, hint: 'The average of the squares, minus the square of the average.', why: '$436 - 400 = 36$, and $\\sqrt{36} = 6$.' },
    { q: 'The daily demand has a standard deviation of 15 boxes. A box weighs 8 kg, and there is a fixed daily order of 100 kg on top. What is the standard deviation of the weight, in kg?', num: 120, tol: .1, hint: 'The fixed part does not vary.', why: '$8 \\times 15 = 120$ kg. The 100 kg move only the average.' },
    { q: 'By Chebyshev, how many standard deviations do you need so that at most 4% of the cases lie further away?', num: 5, tol: .01, hint: '$1/k^2 = 0.04$', why: '$k^2 = 25$, so $k = 5$.' },
    { q: 'In the world "shared customers", why do days with a sum of 2 become so common?', opts: [['When one shop sells much, the other one sells little', 'The customers are the same. What goes to one shop is missing in the other. So the sum stays near its average.'], ['Because more customers come', 'The averages are the same in all three worlds.'], ['Because 2 is the average, and averages are common', 'In the world "same weather" the average is also 2, and the sum 2 is less common.']] },
    { q: 'Ten parcels get their ten labels in a random order. How many parcels have the right label on average?', num: 1, tol: .01, hint: 'One indicator for each parcel. What is its chance to be right?', why: 'Each parcel is right with the chance 1/10. $10 \\times 0.1 = 1$. The parcels depend on each other, but the average does not care. With 1,000 parcels it is also 1.' },
    { q: 'In four weeks, X was 2, 4, 6, 8 and Y was 9, 7, 5, 3. What is the sign of the covariance?', opts: [['Negative', 'When X is above its average of 5, Y is below its average of 6, in every week.'], ['Positive', 'Look at week 1: X is low, Y is high. The product of the distances is negative.'], ['Zero', 'All four products have the same sign, so they cannot cancel out.']] },
    { q: 'X has a variance of 25, Y has a variance of 16, and the covariance is $-8$. What is the <b>standard deviation</b> of X + Y?', num: 5, tol: .01, hint: '$25 + 16 + 2 \\cdot (-8)$', why: '$25 + 16 - 16 = 25$, and $\\sqrt{25} = 5$. X alone has the same spread as both together.' },
    { q: 'The covariance between the discount and the sales of a product is almost zero. What do you do first?', opts: [['Draw the points', 'Perhaps sales rise up to a discount of 20% and fall after it, because customers doubt the quality. A straight line cannot see this.'], ['Conclude that the discount has no effect', 'Zero covariance only means that there is no straight line.'], ['Collect data for one more year', 'Look at the data you have before you wait.']] },
    { q: '$\\sigma_X = 30$, $\\sigma_Y = 40$, $\\rho = 0.5$. What is the standard deviation of X + Y? One decimal.', num: Math.sqrt(900 + 1600 + 1200), tol: .06, hint: '$900 + 1600 + 2 \\cdot 0.5 \\cdot 30 \\cdot 40$', why: `$\\sqrt{3700} = ${plain(Math.sqrt(3700), 1)}$. Independent it would be 50, in step 70.` },
    { q: 'A colleague reports a correlation of 1.2. What do you know?', opts: [['There is a mistake in the calculation', 'Often the covariance was divided by $n - 1$ and the standard deviations by $n$, or the two columns have different rows.'], ['The connection is extremely strong', 'It cannot be stronger than 1. The proof allows no exception.'], ['One of the variables has a very large spread', 'The spread is divided out.']] },
    { q: 'Which number would have warned you about the doormats, before drawing anything?', opts: [['The largest week as a share of all weeks', `For "Peace on Earth Blue", one week has ${pc(Math.max(...D1) / sum(D1))} of all pieces of the year.`], ['The average', 'It hides the problem. It is also pulled up by the one week.'], ['The number of weeks', '48 is a normal number.']] },
    { q: 'You compare 200 products with 50 possible reasons (weather, holidays, prices, …) and find 12 strong correlations. What is the best next step?', opts: [['Test the 12 on weeks that you have not used yet', 'Luck does not repeat itself. A real connection does.'], ['Report the strongest one', 'It is also the one with the most luck in it.'], ['Report all 12, because 12 is a lot', 'You looked at 10,000 pairs. Twelve hits by luck are easy to get.']] },
    { q: 'Ice cream and sunscreen are strongly correlated. For which decision is this enough?', opts: [['How much cold and dry space do we need in July, together?', 'Only the common movement matters, not its reason.'], ['Shall we give away sunscreen to sell more ice cream?', 'The sun sells both. A gift changes nothing about the sun.'], ['Shall we stop selling sunscreen, because it hurts ice cream?', 'The correlation is positive, and it is not an effect of one on the other.']] },
    { q: 'Sixteen shops have independent demands, each with $\\sigma = 20$. What is the standard deviation of the total?', num: 80, tol: .1, hint: '$20\\sqrt{16}$', why: '$20 \\times 4 = 80$, and not 320.' },
    { q: 'Many similar shops have a correlation of 0.25. Which share of the separate safety stock remains, even with a very large number of shops? In percent.', num: 50, tol: .1, hint: '$\\sqrt{\\rho}$', why: '$\\sqrt{0.25} = 50\\%$. The other half can be pooled away.' },
    { q: 'The rent for the central warehouse falls, so that it costs only 20 million more per year in total. Does the border for $\\rho$ go up or down?', opts: [['Up: the project now pays off with stronger correlations too', `Only $20{,}000/${UNIT} = 160$ pieces must be saved. This is possible even with a correlation near ${plain(((10 * SHOP - 80) ** 2 / SHOP ** 2 / 10 - 1) / 9, 2)}.`], ['Down: less risk is allowed', 'A cheaper project needs a smaller saving, so it can live with more correlation.'], ['It stays the same, because $\\rho$ comes from the demand', '$\\rho$ does. The border comes from the money.']] },
    { q: 'Where will pooling help most?', opts: [['Two ski shops, one in Europe, one in New Zealand', 'Winter comes at opposite times. The covariance is negative.'], ['Two ski shops in the same valley', 'The same snow, the same weekends. Almost everything is shared.'], ['Two ski shops of the same owner', 'The owner does not decide when it snows.']] },
    { q: `What would the average correlation be if the products were independent and you had endless weeks of data?`, num: 0, tol: .001, hint: 'The covariance of independent variables.', why: 'Zero. With only 48 weeks, single pairs jump far away from zero, as you saw in Part 4. But they jump in both directions, so the average over many pairs stays close to zero.' },
    { q: '100 products have the same standard deviation of 10 and a correlation of 0.05 with each other. What is the standard deviation of the total? One decimal.', num: sdn(100, 10, .05), tol: .06, hint: '$10\\sqrt{100\\,(1 + 99 \\cdot 0.05)}$', why: `$10\\sqrt{595} = ${plain(sdn(100, 10, .05), 1)}$. Independent it would be 100.` },
    { q: 'A shop sells 50 tents a week in winter and 400 in summer. Each year it is almost the same. How large should the safety stock be?', opts: [['Small, because the forecast is almost right', 'The spread of the demand is huge, the spread of the forecast error is small. The tents for summer are in the plan, not in the safety stock.'], ['Large, because the standard deviation of the demand is large', 'That standard deviation measures the season, which you know.'], ['Zero in winter, and as large as possible in summer', 'What counts in each week is how wrong the forecast can be.']] },
    { q: 'A covariance matrix of 4 products has the variances 4, 9, 16 and 25. The sum of all cells is 74. What is the sum of the six different covariances?', num: 10, tol: .01, hint: 'Each covariance stands in the table twice.', why: '$74 - 54 = 20$, and half of it is 10.' },
    { q: 'You double the history of a product from 1 to 2 years, and its standard deviation becomes twice as large. What do you suspect?', opts: [['A heavy tail, or an event that happened only once', 'With a normal spread, more data make the number calmer, not larger. Look at the largest weeks.'], ['This is normal, because there are more data', 'More data give a better estimate of the same number.'], ['The square root rule', 'It is about adding demands, not about longer histories.']] },
    { q: 'If the truck always needs exactly 5 days, and the daily demand is always exactly 100, what is the standard deviation of the demand until arrival?', num: 0, tol: .001, hint: 'Nothing varies.', why: 'Zero. It needs one of the two sources of uncertainty.' },
    { q: 'Daily demand 40 with $\\sigma = 10$. The lead time is 9 days on average, with a standard deviation of 1 day. What is $\\sigma_D$?', num: 50, tol: .05, hint: '$9 \\cdot 100 + 1600 \\cdot 1$', why: '$900 + 1600 = 2500$, and $\\sqrt{2500} = 50$. One day of uncertainty weighs more than nine days of customers.' },
    { q: 'A product has $\\mu = 50$ and $\\sigma = 10$ per day, and a lead time of 4 days with a standard deviation of 2 days. What do you attack first?', opts: [['The reliability of the lead time', '$\\mu^2\\mathrm{Var}(L) = 2500 \\cdot 4 = 10{,}000$ against $4 \\cdot 100 = 400$.'], ['The speed', 'One day less takes away only 100 of 10,400.'], ['The forecast', 'Even a perfect forecast takes away only 400 of 10,400.']] },
    { q: 'Why does the rule "average plus 1.64 standard deviations" fail for the third truck?', opts: [['Because the distribution has two hills, and the rule is made for one', 'The rule is right for the normal curve, which you will meet in T6. Here the end of the stock falls into the second hill.'], ['Because the variance was calculated wrongly', 'The variance is right. It is only not the whole story.'], ['Because 5 days are too short', 'With 50 days and the same kind of delays, the problem would be there too.']] }],
  essays: [
    { q: 'The head of a call centre writes: "On average 480 calls come in a day, and my team can take 480. So we have exactly the right number of people." Answer in 70 to 130 words, without a formula.', min: 45, answer: R`<p>The average is right, but no day is an average day. On some days 420 calls come, on others 540. On a quiet day your team takes all 420 and then waits. On a busy day it takes 480, and 60 people hang up or call again tomorrow.</p><p>The quiet days cannot make up for the busy ones, because you cannot take a call before it comes. So with a capacity of exactly 480 you will answer fewer than 480 calls on average, and customers will be lost every week.</p><p>Please send me the number of calls for each day of the last three months. Then we can count how many calls you lose with 480, 510 and 540 places, and compare this with the cost of the people. Perhaps people from another team can help on the busy days.</p>`, points: ['An average day does not exist', 'Quiet days do not make up for busy days, with the reason', 'The result: fewer calls on average, lost customers', 'A next step with data, or a way to be flexible'] },
    { q: 'A colleague wants to store the two doormats next to each other, because "they have a correlation of 0.98". Write him 60 to 120 words.', min: 40, answer: R`<p>I looked at the weeks one by one. The high number comes from a single week. In week 37, more than 600 pieces of one mat and more than 300 of the other were ordered, probably by one business customer. In the other 47 weeks there is no connection between the two. Without that week, the correlation is about zero.</p><p>So placing them together would save almost no steps for the pickers. For a decision like this, I would not use weekly sales at all. We should count how often two products are in the <b>same order</b>. I can run this query for all products. If a pair appears together in many different orders of different customers, moving it makes sense.</p>`, points: ['The number comes from one week', 'What remains without it', 'What this means for the decision', 'A better question: products in the same order'] },
    { q: 'You are asked: "Ten shops, one central warehouse. Do we do it?" You know the numbers of this part, but nobody has calculated the correlation yet. Write 90 to 150 words to the board.', min: 55, answer: R`<p>I recommend that we wait three weeks before we decide. The central warehouse costs us 35 million more for transport each year. It pays off only if we can remove at least 280 of the 600 fans that we keep for bad weeks.</p><p>Whether this works depends on one question: do the shops have their bad weeks at the same time? If each shop has its own ups and downs, one warehouse needs only about 190 fans, and we win 16 million a year. If a heat wave empties all shops in the same week, we save much less, and we lose money. The border is a correlation of about 0.2.</p><p>We have the weekly sales of two years. I will calculate the correlation of the forecast errors and check that it does not come from a few single weeks. I will also ask the shops how much a longer waiting time would cost them in sales.</p>`, points: ['The saving that is needed: 280 pieces, or 35 million', 'In simple words, what the correlation means', 'The two possible results', 'How and until when you find out', 'Something that is not in the calculation, such as waiting time'] },
    { q: 'You buy a fast-moving product: 100 a day, σ = 30, today 5 days on average with a standard deviation of 1.41 days. The buyer prefers the carrier "Fast" (4 days). Explain in 80 to 140 words why "Steady" is better here. Say also what speaks for "Fast".', min: 50, answer: R`<p>For this product, our problem is not the length of the way but the surprise. We sell about 100 pieces every day, very evenly. If the truck comes two days late, 200 pieces are missing. This happens often today.</p><p>With "Fast", the truck comes one day earlier on average, but it is as unpredictable as today. The uncertainty until it arrives stays almost the same: about 154 pieces instead of 157. With "Steady" it falls to about 84. We can cut the safety stock almost in half.</p><p>One thing speaks for "Fast": there would always be about 100 pieces less on the road. So I compared both. "Steady" lets us remove more, because every standard deviation counts about twice in our safety stock. For slow spare parts with irregular demand it is the other way round, and there I would take "Fast".</p>`, points: ['The delay costs whole days of sales', 'Numbers for both offers', 'The advantage of Fast: less stock on the road', 'For which products the answer is different'] }],
  runs: [
    { task: 'Calculate the average profit for each number of boxes, from 0 to 4. Complete the line for <code>average</code>. The program then finds the best number.', start: R`import numpy as np

x = np.array([0, 1, 2, 3, 4])
p = np.array([0.10, 0.20, 0.30, 0.25, 0.15])
price, cost = 100, 35

print("E(X) =", (x * p).sum())

result = {}
for q in range(5):
    profit = price * np.minimum(x, q) - cost * q     # one profit for each demand
    average = 
    result[q] = average
    print(q, "boxes:", round(average, 2))

best = max(result, key=result.get)
print("best:", best)`, check: R`
assert abs(result[2] - ${EG(2)}) < 1e-6, "profit holds five numbers, one for each demand. Multiply each with its chance in p, then add."
assert best == 3, "The best number should be 3."`, hint: '<code>(profit * p).sum()</code>', answer: R`import numpy as np

x = np.array([0, 1, 2, 3, 4])
p = np.array([0.10, 0.20, 0.30, 0.25, 0.15])
price, cost = 100, 35

print("E(X) =", (x * p).sum())

result = {}
for q in range(5):
    profit = price * np.minimum(x, q) - cost * q     # one profit for each demand
    average = (profit * p).sum()
    result[q] = average
    print(q, "boxes:", round(average, 2))

best = max(result, key=result.get)
print("best:", best)`, done: 'Change the cost to 20 and to 60. The best number changes to 3 and to 2. At which cost is a fourth box worth it?' },
    { files: 1, task: 'Test Chebyshev on 500 real products. For each product, <code>z</code> tells how many standard deviations a week lies away from the average. Set <code>share</code> to the share of all weeks with <code>z</code> of at least <code>k</code>.', start: LOADW + R`
m = W.mean(axis=1)            # one average for each product
s = W.std(axis=1)
z = W.sub(m, axis=0).div(s, axis=0).abs()

shares = {}
for k in [1.5, 2, 3, 4]:
    share = 
    shares[k] = share
    print(k, "limit:", round(1 / k**2, 3), " real:", round(share, 4))`, check: R`
assert abs(shares[2] - ${far(2)}) < 1e-4, "z >= k gives a table of True and False. Take the mean over the whole table: .to_numpy().mean()"`, hint: '<code>(z >= k).to_numpy().mean()</code>', answer: LOADW + R`
m = W.mean(axis=1)            # one average for each product
s = W.std(axis=1)
z = W.sub(m, axis=0).div(s, axis=0).abs()

shares = {}
for k in [1.5, 2, 3, 4]:
    share = (z >= k).to_numpy().mean()
    shares[k] = share
    print(k, "limit:", round(1 / k**2, 3), " real:", round(share, 4))`, done: 'The file has no row for a week without sales. <code>fill_value=0</code> puts these zeros back. Without them, every average would be too high.' },
    { task: 'The table <code>P</code> is the hot street. Rows: pallets in shop 1, columns: pallets in shop 2. Calculate <code>cov</code> and <code>var_sum</code> with the formulas. The last line checks them with 200,000 random days.', start: R`import numpy as np

P = np.array([[0.15, 0.10, 0.05],
              [0.10, 0.20, 0.10],
              [0.05, 0.10, 0.15]])
v = np.array([0, 1, 2])

px, py = P.sum(axis=1), P.sum(axis=0)          # the edges of the table
ex, ey = (v * px).sum(), (v * py).sum()
var_x = (v**2 * px).sum() - ex**2
var_y = (v**2 * py).sum() - ey**2
exy = (np.outer(v, v) * P).sum()               # E(XY): each cell times x times y

cov = 
var_sum = 
print(round(cov, 3), round(var_sum, 3))

rng = np.random.default_rng(1)
cell = rng.choice(9, size=200_000, p=P.ravel())
total = cell // 3 + cell % 3
print("simulated:", round(total.var(), 3))`, check: R`
assert abs(cov - 0.2) < 1e-9, "E(XY) minus the product of the two averages."
assert abs(var_sum - 1.6) < 1e-9, "Both variances, plus two times the covariance."`, hint: '<code>exy - ex * ey</code> and <code>var_x + var_y + 2 * cov</code>', answer: R`import numpy as np

P = np.array([[0.15, 0.10, 0.05],
              [0.10, 0.20, 0.10],
              [0.05, 0.10, 0.15]])
v = np.array([0, 1, 2])

px, py = P.sum(axis=1), P.sum(axis=0)          # the edges of the table
ex, ey = (v * px).sum(), (v * py).sum()
var_x = (v**2 * px).sum() - ex**2
var_y = (v**2 * py).sum() - ey**2
exy = (np.outer(v, v) * P).sum()               # E(XY): each cell times x times y

cov = exy - ex * ey
var_sum = var_x + var_y + 2 * cov
print(round(cov, 3), round(var_sum, 3))

rng = np.random.default_rng(1)
cell = rng.choice(9, size=200_000, p=P.ravel())
total = cell // 3 + cell % 3
print("simulated:", round(total.var(), 3))`, done: 'Replace <code>P</code> with <code>np.outer(px, py)</code>, the independent table. The covariance becomes 0 and the variance 1.2.' },
    { files: 1, task: `Two real doormats. Calculate the correlation without the largest week of <code>a</code>. Set <code>r_without</code>.`, start: LOADW + R`
a = W.loc["22688"]          # Doormat Peace on Earth Blue
b = W.loc["48129"]          # Doormat Topiary

r_all = np.corrcoef(a, b)[0, 1]
biggest = a.idxmax()                 # the week with the most pieces
r_without = 

print("all weeks:", round(r_all, 3))
print("without week", biggest, ":", round(r_without, 3))
print("with ranks:", round(a.rank().corr(b.rank()), 3))`, check: R`
assert abs(r_without - (${CR0})) < 1e-4, "Remove the week from both: a.drop(biggest) and b.drop(biggest)."`, hint: '<code>np.corrcoef(a.drop(biggest), b.drop(biggest))[0, 1]</code>', answer: LOADW + R`
a = W.loc["22688"]          # Doormat Peace on Earth Blue
b = W.loc["48129"]          # Doormat Topiary

r_all = np.corrcoef(a, b)[0, 1]
biggest = a.idxmax()                 # the week with the most pieces
r_without = np.corrcoef(a.drop(biggest), b.drop(biggest))[0, 1]

print("all weeks:", round(r_all, 3))
print("without week", biggest, ":", round(r_without, 3))
print("with ranks:", round(a.rank().corr(b.rank()), 3))`, done: 'The correlation of the ranks has a name: Spearman\'s correlation. It was never fooled by the one week.' },
    { task: 'Ten shops share the weather. Each demand is 100 + a common part + an own part. The parts are chosen so that each shop has σ = 30 and the correlation is <code>rho</code>. Calculate both safety stocks: two standard deviations for each shop alone, added up, and two standard deviations of the total.', start: R`import numpy as np

rng = np.random.default_rng(5)
weeks, shops, sigma = 100_000, 10, 30

for rho in [0, 0.1, 0.2, 0.3, 0.5, 1]:
    common = rng.normal(0, sigma * np.sqrt(rho), size=(weeks, 1))
    own = rng.normal(0, sigma * np.sqrt(1 - rho), size=(weeks, shops))
    demand = 100 + common + own            # one row for each week, one column for each shop

    separate = 2 * demand.std(axis=0).sum()
    central = 
    saved = separate - central
    money = saved * 125 - 35_000           # thousand VND a year
    print(rho, round(separate), round(central), "after transport:", round(money))`, check: R`
assert abs(central - 600) < 12, "With rho = 1 (the last run of the loop) the central stock should be about 600."
assert abs(2 * (100 + rng.normal(0, 30, size=(50_000, 10))).sum(axis=1).std() - 190) < 5
import re
assert "189" in out or "190" in out or "191" in out, "With rho = 0 the central stock should be near 190. Add up the shops of each week first: demand.sum(axis=1)."`, hint: '<code>2 * demand.sum(axis=1).std()</code>. First add up the shops of each week, then take the standard deviation over the weeks.', answer: R`import numpy as np

rng = np.random.default_rng(5)
weeks, shops, sigma = 100_000, 10, 30

for rho in [0, 0.1, 0.2, 0.3, 0.5, 1]:
    common = rng.normal(0, sigma * np.sqrt(rho), size=(weeks, 1))
    own = rng.normal(0, sigma * np.sqrt(1 - rho), size=(weeks, shops))
    demand = 100 + common + own            # one row for each week, one column for each shop

    separate = 2 * demand.std(axis=0).sum()
    central = 2 * demand.sum(axis=1).std()
    saved = separate - central
    money = saved * 125 - 35_000           # thousand VND a year
    print(rho, round(separate), round(central), "after transport:", round(money))`, done: 'The line with <code>common</code> is the storm of T4 again: one cause that hits everybody. Look at how the variances are split, rho for the common part and 1 − rho for the own part.' },
    { files: 1, task: 'Three ways to the standard deviation of the total of all 500 products. Complete <code>s_independent</code> (add only the variances) and <code>s_matrix</code> (add all cells of the covariance matrix).', start: LOADW + R`
s_direct = W.sum(axis=0).std()        # add up each week, then measure

C = np.cov(W.to_numpy())              # 500 x 500
variances = np.diag(C)                # the diagonal

s_independent = 
s_matrix = 

print("direct     ", round(s_direct))
print("matrix     ", round(s_matrix))
print("independent", round(s_independent))
print("share of the covariances:", round(1 - variances.sum() / C.sum(), 3))`, check: R`
assert abs(s_independent - ${sInd}) < 1, "The square root of the sum of the 500 variances."
assert abs(s_matrix - ${sT}) < 1, "The square root of the sum of all 250,000 cells."`, hint: '<code>np.sqrt(variances.sum())</code> and <code>np.sqrt(C.sum())</code>', answer: LOADW + R`
s_direct = W.sum(axis=0).std()        # add up each week, then measure

C = np.cov(W.to_numpy())              # 500 x 500
variances = np.diag(C)                # the diagonal

s_independent = np.sqrt(variances.sum())
s_matrix = np.sqrt(C.sum())

print("direct     ", round(s_direct))
print("matrix     ", round(s_matrix))
print("independent", round(s_independent))
print("share of the covariances:", round(1 - variances.sum() / C.sum(), 3))`, done: 'Replace <code>W</code> by <code>W.loc[:, 1:36]</code> to leave out the weeks before Christmas, and compare again.' },
    { task: 'The third truck: 4 days in 75% of the cases, 8 days in 25%. Write <code>one_order()</code>: draw the number of days, then add up that many random days. The rest compares the result with the formula and the usual rule.', start: R`import numpy as np

rng = np.random.default_rng(9)
mu, sigma = 100, 30

def one_order():
    days = rng.choice([4, 8], p=[0.75, 0.25])
    return 

D = np.array([one_order() for _ in range(20_000)])

print("average", round(D.mean()), " formula", mu * 5)
print("sigma  ", round(D.std(), 1), " formula", round(np.sqrt(5 * sigma**2 + mu**2 * 3), 1))

need = np.quantile(D, 0.95)
rule = D.mean() + 1.64 * D.std()
print("95% need at most", round(need))
print("usual rule      ", round(rule), "covers", round((D <= rule).mean(), 3))`, check: R`
assert abs(D.mean() - 500) < 8, "The average should be near 500. Draw a list of random days with rng.normal(mu, sigma, days), then add them up."
assert abs(D.std() - ${sR}) < 5, "The spread is not right. Each day needs its own random number: rng.normal(mu, sigma, days).sum(), not days * rng.normal(mu, sigma)."`, hint: '<code>rng.normal(mu, sigma, days).sum()</code>', answer: R`import numpy as np

rng = np.random.default_rng(9)
mu, sigma = 100, 30

def one_order():
    days = rng.choice([4, 8], p=[0.75, 0.25])
    return rng.normal(mu, sigma, days).sum()

D = np.array([one_order() for _ in range(20_000)])

print("average", round(D.mean()), " formula", mu * 5)
print("sigma  ", round(D.std(), 1), " formula", round(np.sqrt(5 * sigma**2 + mu**2 * 3), 1))

need = np.quantile(D, 0.95)
rule = D.mean() + 1.64 * D.std()
print("95% need at most", round(need))
print("usual rule      ", round(rule), "covers", round((D <= rule).mean(), 3))`, done: 'With real data, replace the two <code>rng</code> calls by draws from your own past lead times and past days. Then you need no formula and no shape.' }],
  drills: [
    { s: 'Expected value from a table', make: r => { const p = Array.from({ length: 4 }, () => r.int(1, 6)), v0 = r.int(0, 3) * 5, st = r.pick([1, 2, 5, 10]), x = [0, 1, 2, 3].map(i => v0 + i * st), n = sum(p), v = sum(p.map((q, i) => q * x[i])) / n; return { q: `In the last ${n} weeks, the demand was ${x.map((q, i) => `${q} in ${p[i]} ${p[i] > 1 ? 'weeks' : 'week'}`).join(', ')}. Use these shares as chances. What is the expected demand? Two decimals.`, num: v, tol: .006, hint: 'Each value times its share, then add.', steps: [`$\\frac{${p.map((q, i) => `${q} \\cdot ${x[i]}`).join(' + ')}}{${n}}$`, `$= \\frac{${sum(p.map((q, i) => q * x[i]))}}{${n}} = ${plain(v, 2)}$`] }; } },
    { s: 'Expected loss', make: r => { const p = r.pick([.1, .2, .5, 1, 2, 4]), a = r.int(4, 60) * 1000, b = r.int(1, 9) * 100, v = p / 100 * a, w = v < b; return { q: `A machine fails in a week with a chance of ${p}%. A failure costs ${a} dollars. A service contract costs ${b} dollars a week and prevents every failure. How much do you win on average per week with the contract? (Negative if you lose.)`, num: v - b, tol: .6, hint: 'Expected cost of a failure, minus the price of the contract.', steps: [`Expected cost without the contract: $${plain(p / 100, 3)} \\times ${a} = ${plain(v, 1)}$`, `$${plain(v, 1)} - ${b} = ${plain(v - b, 1)}$. ${w ? 'On average you lose. The contract is worth it only if you cannot bear a failure.' : 'The contract pays off.'}`] }; } },
    { s: 'The average of the smaller one', make: r => { const p = r.pick([[.1, .2, .3, .4], [.2, .3, .3, .2], [.4, .3, .2, .1], [.1, .4, .4, .1], [.25, .25, .25, .25], [.3, .1, .2, .4], [.05, .25, .45, .25]]), q = r.int(1, 2), v = EX(p, x => Math.min(x, q)), n = r.int(1, 5) * 10, w = v * n; return { q: `The demand is 0, ${n}, ${2 * n} or ${3 * n} with the chances ${p.map(x => pc(x)).join(', ')}. You have ${q * n} in stock. How many do you sell on average? One decimal.`, num: w, tol: .06, hint: 'You sell the demand or the stock, whichever is smaller.', steps: [`Sales: ${p.map((_, x) => Math.min(x, q) * n).join(', ')}`, `$${p.map((c, x) => `${c} \\cdot ${Math.min(x, q) * n}`).slice(1).join(' + ')} = ${plain(w, 1)}$`] }; } },
    { s: 'One more unit?', make: r => { const c = r.int(2, 12) * 10, m = r.int(3, 20) * 10, pr = c + m, s = r.int(10, 90), v = s / 100 * pr - c; return { q: `A fresh cake costs ${c} and sells for ${pr}. What is not sold is worth nothing. The next cake would be sold with a chance of ${s}%. How much does it add to the profit on average? One decimal, negative if it loses.`, num: v, tol: .06, hint: 'Chance times price, minus cost.', steps: [`$${plain(s / 100, 2)} \\times ${pr} = ${plain(s / 100 * pr, 1)}$`, `$${plain(s / 100 * pr, 1)} - ${c} = ${plain(v, 1)}$. ${v > 0 ? 'Bake it.' : 'Leave it.'}`] }; } },
    { s: 'A straight line of X', make: r => { const m = r.int(20, 200), a = r.int(3, 25), b = r.int(1, 20) * 50; return { q: `A truck drives ${m} km on average. A trip costs ${b} plus ${a} per km. What is the expected cost of a trip?`, num: a * m + b, tol: .1, hint: '$E(aX + b) = a\\,E(X) + b$', steps: [`$${a} \\times ${m} + ${b} = ${a * m + b}$. The cost is a straight line, so the average may go in directly.`] }; } },
    { s: 'Variance from a table', make: r => { const m = r.int(5, 30), a = r.int(1, 6), p = r.pick([.1, .2, .25, .3, .4]), v = 2 * p * a * a; return { q: `The demand is ${m - a} with ${pc(p)}, ${m} with ${pc(1 - 2 * p)} and ${m + a} with ${pc(p)}. What is its standard deviation? Two decimals.`, num: Math.sqrt(v), tol: .006, hint: `The average is ${m}. Square the distances.`, steps: [`$\\mathrm{Var} = ${p} \\cdot ${a}^2 + ${p} \\cdot ${a}^2 = ${plain(v, 2)}$`, `$\\sqrt{${plain(v, 2)}} = ${plain(Math.sqrt(v), 2)}$`] }; } },
    { s: 'The short formula', make: r => { const m = r.int(5, 40), s = r.int(2, 12); return { q: `$E(X) = ${m}$ and $E(X^2) = ${m * m + s * s}$. What is the standard deviation?`, num: s, tol: .01, hint: '$\\mathrm{Var}(X) = E(X^2) - (E(X))^2$', steps: [`$${m * m + s * s} - ${m * m} = ${s * s}$`, `$\\sqrt{${s * s}} = ${s}$`] }; } },
    { s: 'Another unit', make: r => { const s = r.int(3, 40), a = r.pick([2, 4, 5, 12, 24, 60]), b = r.int(1, 9) * 100, k = r.int(0, 1); return { q: `The number of pallets has a standard deviation of ${s}. The cost is ${a} per pallet plus ${b} per day. What is the ${k ? 'variance' : 'standard deviation'} of the cost?`, num: k ? a * a * s * s : a * s, tol: .1, hint: `The ${b} do not vary. ${k ? 'A factor is squared in the variance.' : ''}`, steps: [`Standard deviation: $${a} \\times ${s} = ${a * s}$`].concat(k ? `Variance: $${a * s}^2 = ${a * a * s * s}$` : []) }; } },
    { s: 'Chebyshev', make: r => { const m = r.int(10, 60) * 10, s = r.int(5, 40), k = r.pick([1.5, 2, 2.5, 3, 4, 5]), v = 100 / k / k; return { q: `A demand has $\\mu = ${m}$ and $\\sigma = ${s}$. Its shape is unknown. At most how often is it ${plain(k * s, 1)} or more away from ${m}? In percent, one decimal.`, num: v, tol: .06, hint: 'How many standard deviations is that?', steps: [`$${plain(k * s, 1)} / ${s} = ${k}$ standard deviations`, `$1/${k}^2 = ${plain(v, 1)}\\%$`] }; } },
    { s: 'A fixed customer on top', make: r => { const m = r.int(2, 12) * 10, c = r.pick([20, 25, 40, 50, 80]), s = m * c / 100, b = m * r.int(1, 4), v = s / (m + b) * 100; return { q: `A product has an average demand of ${m} and a coefficient of variation of ${c}%. A new customer orders exactly ${b} every week. What is the coefficient of variation now? In percent, one decimal.`, num: v, tol: .06, hint: 'First find σ. The new customer does not change it.', steps: [`$\\sigma = ${c / 100} \\times ${m} = ${plain(s, 1)}$`, `$${plain(s, 1)} / (${m} + ${b}) = ${plain(v, 1)}\\%$`] }; } },
    { s: 'How many on average?', make: r => { const a = r.int(20, 200), p = r.int(1, 8), b = r.int(10, 90), q = r.int(10, 30), v = a * p / 100 + b * q / 100; return { q: `A warehouse has ${a} normal products, each out of stock with a chance of ${p}%, and ${b} imported products, each with ${q}%. They often fail together. How many products are out of stock on average? One decimal.`, num: v, tol: .06, hint: 'Averages add up, also when the events depend on each other.', steps: [`$${a} \\times ${p / 100} = ${plain(a * p / 100, 2)}$ and $${b} \\times ${q / 100} = ${plain(b * q / 100, 2)}$`, `Together ${plain(v, 1)}. "They fail together" changes the spread, not the average.`] }; } },
    { s: 'Covariance from a table', make: r => { const a = r.pick([.1, .2, .3, .4, .45]), d = r.pick([.1, .2, .3, .4]), z = 1 - a - d; const x1 = Math.round(z * r.pick([.25, .5, .75]) * 100) / 100, b = x1, c = Math.round((z - x1) * 100) / 100, px = d + c, py = d + b, v = d - px * py; return { q: `Two products are out of stock (1) or not (0). Both: ${plain(d, 2)}. Only the first: ${plain(c, 2)}. Only the second: ${plain(b, 2)}. None: ${plain(a, 2)}. What is the covariance? Four decimals.`, num: v, tol: .00006, hint: '$E(XY)$ is simply the chance that both are 1.', steps: [`$E(X) = ${plain(px, 2)}$, $E(Y) = ${plain(py, 2)}$, $E(XY) = ${plain(d, 2)}$`, `$${plain(d, 2)} - ${plain(px, 2)} \\cdot ${plain(py, 2)} = ${plain(v, 4)}$`] }; } },
    { s: 'Spread of a sum', make: r => { const a = r.int(5, 40), b = r.int(5, 40), c = Math.round(r.int(-7, 9) / 10 * a * b), v = Math.sqrt(a * a + b * b + 2 * c); return { q: `$\\sigma_X = ${a}$, $\\sigma_Y = ${b}$, and the covariance is $${c}$. What is the standard deviation of $X + Y$? One decimal.`, num: v, tol: .06, hint: 'Add variances, not standard deviations.', steps: [`$${a}^2 + ${b}^2 + 2 \\cdot (${c}) = ${a * a + b * b + 2 * c}$`, `$\\sqrt{${a * a + b * b + 2 * c}} = ${plain(v, 1)}$`] }; } },
    { s: 'What is left in the evening', make: r => { const m = r.int(20, 90) * 10, n = r.int(5, 19) * 10, a = r.int(3, 30), b = r.int(10, 60), v = Math.sqrt(a * a + b * b); return { q: `A delivery brings ${m} pieces on average, with $\\sigma = ${a}$. The demand is ${m - n} on average, with $\\sigma = ${b}$, independent of the delivery. What is the standard deviation of what is left? One decimal.`, num: v, tol: .06, hint: 'For a difference of independent variables, the variances still add up.', steps: [`$${a}^2 + ${b}^2 = ${a * a + b * b}$`, `$\\sqrt{${a * a + b * b}} = ${plain(v, 1)}$. The average, ${n}, does not matter here.`] }; } },
    { s: 'A sum of several', make: r => { const s = Array.from({ length: r.int(3, 4) }, () => r.int(2, 20)), t = sum(s.map(x => x * x)), v = Math.sqrt(t); return { q: `A process has ${s.length} independent steps. Their standard deviations are ${s.join(', ')} minutes. What is the standard deviation of the total time? One decimal.`, num: v, tol: .06, hint: 'Square, add, take the root.', steps: [`$${s.map(x => x + '^2').join(' + ')} = ${t}$`, `$\\sqrt{${t}} = ${plain(v, 1)}$. Adding them directly would say ${sum(s)}.`] }; } },
    { s: 'From covariance to correlation', make: r => { const a = r.int(4, 40), b = r.int(4, 40), c = Math.round(a * b * r.int(-9, 9) / 10), v = c / a / b; return { q: `$\\sigma_X = ${a}$, $\\sigma_Y = ${b}$, $\\mathrm{Cov}(X, Y) = ${c}$. What is the correlation? Two decimals.`, num: v, tol: .006, hint: 'Divide by both standard deviations.', steps: [`$${c} / (${a} \\cdot ${b}) = ${c} / ${a * b} = ${plain(v, 2)}$`] }; } },
    { s: 'Correlation from four weeks', make: r => { const X = [-3, -1, 1, 3], Y = r.pick([[-1, -3, 3, 1], [-3, 1, -1, 3], [1, -3, 3, -1], [3, -1, 1, -3], [-1, 1, -3, 3], [3, 1, -1, -3], [1, 3, -3, -1], [-1, 3, -3, 1], [-3, 3, -1, 1]]), m = r.int(10, 40), n = r.int(10, 40), k = r.int(1, 4), l = r.int(1, 4), t = sum(X.map((x, i) => x * Y[i])), v = t / 20; return { q: `Four weeks. X: ${X.map(x => m + k * x).join(', ')}. Y: ${Y.map(y => n + l * y).join(', ')}. What is the correlation? Two decimals.`, num: v, tol: .006, hint: `The averages are ${m} and ${n}. Write down the distances first.`, steps: [`Distances X: ${X.map(x => k * x).join(', ')}. Distances Y: ${Y.map(y => l * y).join(', ')}`, `Sum of the products: ${t * k * l}. Sums of the squares: ${20 * k * k} and ${20 * l * l}`, `$${t * k * l} / \\sqrt{${20 * k * k} \\cdot ${20 * l * l}} = ${plain(v, 2)}$. The $n - 1$ cancels out.`] }; } },
    { s: 'Two products, one shelf', make: r => { const a = r.int(2, 12) * 5, b = r.int(2, 12) * 5, p = r.pick([-.8, -.5, -.3, .2, .4, .6, .8]), t = a * a + b * b + 2 * p * a * b, v = Math.sqrt(t); return { q: `$\\sigma_X = ${a}$, $\\sigma_Y = ${b}$, $\\rho = ${p}$. What is the standard deviation of the sum? One decimal.`, num: v, tol: .06, hint: '$\\mathrm{Cov} = \\rho\\,\\sigma_X\\,\\sigma_Y$', steps: [`Covariance: $${p} \\cdot ${a} \\cdot ${b} = ${plain(p * a * b, 1)}$`, `$${a * a} + ${b * b} + 2 \\cdot (${plain(p * a * b, 1)}) = ${plain(t, 1)}$`, `$\\sqrt{${plain(t, 1)}} = ${plain(v, 1)}$`] }; } },
    { s: 'Find the correlation behind a sum', make: r => { const a = r.int(2, 9) * 5, b = r.int(2, 9) * 5, p = r.int(-8, 8) / 10, t = a * a + b * b + 2 * p * a * b, s = Math.sqrt(t), S = Math.round(s * 10) / 10, v = (S * S - a * a - b * b) / 2 / a / b; return { q: `Two shops have $\\sigma = ${a}$ and $\\sigma = ${b}$. The total of both has $\\sigma = ${plain(S, 1)}$. What is their correlation? Two decimals.`, num: v, tol: .006, hint: 'Solve $\\sigma^2 = \\sigma_X^2 + \\sigma_Y^2 + 2\\rho\\,\\sigma_X\\sigma_Y$ for $\\rho$.', steps: [`$2\\rho \\cdot ${a} \\cdot ${b} = ${plain(S, 1)}^2 - ${a * a} - ${b * b} = ${plain(S * S - a * a - b * b, 2)}$`, `$\\rho = ${plain(S * S - a * a - b * b, 2)} / ${2 * a * b} = ${plain(v, 2)}$`] }; } },
    { s: 'The square root rule', make: r => { const n = r.pick([4, 5, 8, 9, 12, 16, 20, 25, 30, 36]), s = r.int(5, 60), v = s * Math.sqrt(n); return { q: `${n} independent shops each have a weekly demand with $\\sigma = ${s}$. What is $\\sigma$ of the total? One decimal.`, num: v, tol: .06, hint: '$\\sigma\\sqrt{n}$', steps: [`$${s} \\cdot \\sqrt{${n}} = ${plain(v, 1)}$. Added up separately: ${n * s}.`] }; } },
    { s: 'With a correlation', make: r => { const n = r.int(3, 20), s = r.int(5, 60), p = r.pick([.05, .1, .2, .3, .4, .5]), b = 1 + (n - 1) * p, v = sdn(n, s, p); return { q: `${n} shops, each with $\\sigma = ${s}$, every pair with $\\rho = ${p}$. What is $\\sigma$ of the total? One decimal.`, num: v, tol: .06, hint: '$\\sigma\\sqrt{n\\,(1 + (n-1)\\rho)}$', steps: [`Bracket: $1 + ${n - 1} \\cdot ${p} = ${plain(b, 2)}$`, `$${s}\\sqrt{${n} \\cdot ${plain(b, 2)}} = ${plain(v, 1)}$`] }; } },
    { s: 'How much stock is saved?', make: r => { const n = r.int(2, 25), p = r.pick([0, 0, .1, .2, .3, .5]), v = (1 - sdn(n, 1, p) / n) * 100; return { q: `${n} equal shops with $\\rho = ${p}$ are served from one warehouse. By how many percent does the safety stock fall? One decimal.`, num: v, tol: .06, hint: 'Compare $\\sigma_{\\text{total}}$ with $n\\sigma$.', steps: [`What is left: $\\sqrt{\\frac{1 + ${n - 1} \\cdot ${p}}{${n}}} = ${plain(100 - v, 1)}\\%$`, `Saved: ${plain(v, 1)}%`] }; } },
    { s: 'Does the warehouse pay off?', make: r => { const n = r.pick([4, 9, 16, 25]), s = r.int(2, 10) * 10, c = r.int(2, 12) * 5, k = 2 * s * (n - Math.sqrt(n)), t = Math.round(k * c * r.pick([.5, .7, 1.2, 1.5]) / 100) * 100, v = k * c - t; return { q: `${n} independent shops, each with $\\sigma = ${s}$, keep 2σ as safety stock. One piece in stock costs ${c} dollars a year. A central warehouse needs ${fmt(t)} dollars more for transport. How many dollars does it save per year? (Negative if it costs more.)`, num: v, tol: .6, hint: 'Pieces before, pieces after, difference times the cost.', steps: [`Before: $${n} \\cdot 2 \\cdot ${s} = ${2 * n * s}$. After: $2 \\cdot ${s} \\cdot \\sqrt{${n}} = ${2 * s * Math.sqrt(n)}$`, `Saved: $${k} \\times ${c} = ${k * c}$`, `$${k * c} - ${t} = ${v}$`] }; } },
    { s: 'Sum of a covariance matrix', make: r => { const v = [r.int(4, 30), r.int(4, 30), r.int(4, 30)], c = [r.int(-3, 6), r.int(-3, 6), r.int(-3, 6)], t = sum(v) + 2 * sum(c), s = Math.sqrt(t); return { q: `Three products have the variances ${v.join(', ')} and the covariances A–B: ${c[0]}, A–C: ${c[1]}, B–C: ${c[2]}. What is the standard deviation of the total? Two decimals.`, num: s, tol: .006, hint: 'All nine cells of the table. Each covariance stands there twice.', steps: [`$${v.join(' + ')} + 2 \\cdot (${c.join(' + ').replace(/\+ -/g, '- ')}) = ${t}$`, `$\\sqrt{${t}} = ${plain(s, 2)}$`] }; } },
    { s: 'The part from the covariances', make: r => { const n = r.int(3, 40) * 5, p = r.pick([.01, .02, .03, .05, .1]), v = (n - 1) * p / (1 + (n - 1) * p) * 100; return { q: `${n} products of equal size have an average correlation of ${p}. Which part of the variance of the total comes from the covariances? In percent, one decimal.`, num: v, tol: .06, hint: 'In $1 + (n-1)\\rho$, the 1 stands for the variances and the rest for the covariances.', steps: [`$(n-1)\\rho = ${n - 1} \\cdot ${p} = ${plain((n - 1) * p, 2)}$`, `$${plain((n - 1) * p, 2)} / ${plain(1 + (n - 1) * p, 2)} = ${plain(v, 1)}\\%$`] }; } },
    { s: 'What can never be pooled', make: r => { const p = r.int(1, 60) / 100, v = Math.sqrt(p) * 100; return { q: `Every pair of shops has $\\rho = ${plain(p, 2)}$. Which share of the separate safety stock stays, even with endlessly many shops? In percent, one decimal.`, num: v, tol: .06, hint: '$\\sqrt{\\rho}$', steps: [`$\\sqrt{${plain(p, 2)}} = ${plain(v, 1)}\\%$`] }; } },
    { s: 'Average and variance of a lead time', make: r => { const a = r.int(1, 8), d = r.int(2, 9), p = r.pick([.1, .2, .25, .3, .4, .5]), m = a * (1 - p) + (a + d) * p, v = p * (1 - p) * d * d, k = r.int(0, 1); return { q: `A truck needs ${a} ${a > 1 ? 'days' : 'day'} with ${pc(1 - p)} and ${a + d} days with ${pc(p)}. What is the ${k ? 'variance' : 'expected value'} of the lead time? Two decimals.`, num: k ? v : m, tol: .006, hint: k ? 'First the average, then the squared distances.' : 'Each value times its chance.', steps: [`Average: $${plain(1 - p, 2)} \\cdot ${a} + ${p} \\cdot ${a + d} = ${plain(m, 2)}$`].concat(k ? `Variance: $${plain(1 - p, 2)} \\cdot (${plain(a - m, 2)})^2 + ${p} \\cdot (${plain(a + d - m, 2)})^2 = ${plain(v, 2)}$` : []) }; } },
    { s: 'Demand until the truck arrives', make: r => { const l = r.int(2, 12), v = r.pick([0, .25, 1, 2.25, 4]), m = r.int(1, 12) * 10, s = r.int(1, 9) * 5, t = vD(l, v, m, s), a = Math.sqrt(t); return { q: `The daily demand has $\\mu = ${m}$ and $\\sigma = ${s}$. The lead time has an average of ${l} days and a standard deviation of ${plain(Math.sqrt(v), 1)} days. What is $\\sigma_D$? One decimal.`, num: a, tol: .06, hint: '$E(L)\\,\\sigma^2 + \\mu^2\\,\\mathrm{Var}(L)$', steps: [`Customers: $${l} \\cdot ${s * s} = ${l * s * s}$`, `Truck: $${m * m} \\cdot ${v} = ${plain(m * m * v, 0)}$`, `$\\sqrt{${plain(t, 0)}} = ${plain(a, 1)}$`] }; } },
    { s: 'Whose fault is the spread?', make: r => { const l = r.int(2, 12), v = r.pick([.25, 1, 2.25, 4]), m = r.int(1, 12) * 5, s = r.int(1, 9) * 5, t = vD(l, v, m, s), a = m * m * v / t * 100; return { q: `$\\mu = ${m}$ and $\\sigma = ${s}$ per day. Lead time: ${l} days on average, variance ${v}. Which part of the variance of the demand until arrival comes from the lead time? In percent, one decimal.`, num: a, tol: .06, hint: 'Calculate both parts. The lead time stands in the second one.', steps: [`Customers: $${l} \\cdot ${s * s} = ${l * s * s}$. Lead time: $${m * m} \\cdot ${v} = ${plain(m * m * v, 2)}$`, `$${plain(m * m * v, 2)} / ${plain(t, 2)} = ${plain(a, 1)}\\%$. ${a > 50 ? 'Reliability first.' : 'Speed first.'}`] }; } },
    { s: 'Faster or steadier', make: r => { const l = r.int(4, 12), v = r.pick([1, 2.25, 4]), m = r.int(1, 10) * 10, s = r.int(1, 9) * 5, k = r.int(0, 1), t = k ? vD(l, v / 4, m, s) : vD(l - 2, v, m, s), a = Math.sqrt(t); return { q: `$\\mu = ${m}$, $\\sigma = ${s}$ per day. The lead time has an average of ${l} days and a standard deviation of ${plain(Math.sqrt(v), 1)}. ${k ? 'A better carrier cuts this standard deviation in half' : 'A faster carrier saves 2 days, with the same standard deviation'}. What is $\\sigma_D$ now? One decimal.`, num: a, tol: .06, hint: k ? 'Half the standard deviation is a quarter of the variance.' : 'Only the first part changes.', steps: [`Customers: $${k ? l : l - 2} \\cdot ${s * s} = ${(k ? l : l - 2) * s * s}$. Truck: $${m * m} \\cdot ${plain(k ? v / 4 : v, 4).replace(/0+$/, '').replace(/\.$/, '')} = ${plain(m * m * (k ? v / 4 : v), 1)}$`, `$\\sqrt{${plain(t, 1)}} = ${plain(a, 1)}$. Before: ${plain(Math.sqrt(vD(l, v, m, s)), 1)}.`] }; } }],
  quiz: [
    { q: 'The demand is 10 with 20%, 20 with 50% and 40 with 30%. What is the expected value?', num: 24, tol: .01, hint: 'Each value times its chance.', why: '$2 + 10 + 12 = 24$.' },
    { q: 'What does $E(X) = 24$ promise?', opts: [['The average over very many repetitions comes close to 24', 'It says nothing about the next single day.'], ['Tomorrow the demand is about 24', 'In this example, 24 is not even a possible value.'], ['24 is the most common value', 'That is the mode, and it may be far away.']] },
    { q: 'A shop has exactly as much stock as the average demand. What are the average sales?', opts: [['Less than the average demand', 'On strong days the stock is the limit, and weak days do not make up for it.'], ['Equal to the average demand', 'This is the flaw of averages.'], ['More than the average demand', 'You can never sell more than the demand.']] },
    { q: 'X has $\\sigma = 6$. What is the standard deviation of $3X - 40$?', num: 18, tol: .01, hint: 'The 40 does not vary.', why: '$3 \\times 6 = 18$.' },
    { q: 'You know only $\\mu = 500$ and $\\sigma = 50$. What can you say for sure about $P(X \\ge 650 \\text{ or } X \\le 350)$?', opts: [['It is at most 1/9', 'The distance is three standard deviations: $1/3^2$.'], ['It is 0.3%', 'Only for one special shape, the normal curve. You do not know the shape.'], ['Nothing', 'Chebyshev holds for every distribution.']] },
    { q: 'When is $E(X + Y) = E(X) + E(Y)$ true?', opts: [['Always', 'The proof only adds up the cells of the table in another order.'], ['Only if X and Y are independent', 'You need this for the product and for the variance, not for the average of a sum.'], ['Only if they have the same distribution', 'They may be completely different.']] },
    { q: 'X and Y are independent, with $\\sigma_X = 12$ and $\\sigma_Y = 5$. What is the standard deviation of $X - Y$?', num: 13, tol: .01, hint: 'The variances add up, also for a difference.', why: '$\\sqrt{144 + 25} = 13$.' },
    { q: 'Two products have a correlation of 0. What follows?', opts: [['There is no straight-line connection. Another connection is possible', 'Think of the cold store: the energy depends completely on the temperature.'], ['They are independent', 'Only the other direction is true.'], ['One replaces the other', 'Then the correlation would be negative.']] },
    { q: 'A correlation of 0.9 over 52 weeks falls to 0.1 when one week is removed. What do you report?', opts: [['There is one unusual week, and otherwise almost no connection', 'Say both, and find out what happened in this week.'], ['0.9, because all data must be used', 'The number is right, and it leads to a wrong decision.'], ['0.1, without a comment', 'Removing data without saying so is not honest.']] },
    { q: '25 independent shops each keep a safety stock of 40. How much does one central warehouse need by the same rule?', num: 200, tol: .5, hint: '$40\\sqrt{25}$', why: '$40 \\times 5 = 200$ in place of 1,000.' },
    { q: '9 shops have $\\sigma = 20$ each and $\\rho = 0.5$ for every pair. What is $\\sigma$ of the total? One decimal.', num: sdn(9, 20, .5), tol: .06, hint: '$20\\sqrt{9 \\cdot (1 + 8 \\cdot 0.5)}$', why: `$20\\sqrt{45} = ${plain(sdn(9, 20, .5), 1)}$. Independent it would be 60, separately 180.` },
    { q: 'The demand of all shops rises every December. What does this mean for the safety stock?', opts: [['Nothing, if the forecast contains the December', 'What is known belongs in the plan. The safety stock covers the errors of the forecast.'], ['It must be calculated from the spread of the whole year', 'Then you keep the December stock in May too.'], ['Pooling removes the problem', 'What all shops share cannot be pooled away.']] },
    { q: 'Daily demand: $\\mu = 20$, $\\sigma = 5$. Lead time: 4 days on average, standard deviation 1 day. What is $\\sigma_D$? One decimal.', num: Math.sqrt(500), tol: .06, hint: '$4 \\cdot 25 + 400 \\cdot 1$', why: `$\\sqrt{500} = ${plain(Math.sqrt(500), 1)}$. Four fifths of the variance come from the lead time.` }],
  handoff: ['d4', 'You can now calculate with numbers that you do not know yet: their average, their spread, and what happens when they are added. The next lesson, D4, goes back to the data themselves: what to do when values are missing or impossible, and how to draw them so that others see the truth.'],
  figs: {
    stall(b) { figure(b, 'Run the stall', `Price ${PRICE}, cost ${COST} thousand VND a box.`); let q = 2, n = 0, tot = 0, hist = [], last = null, r = Model.rng(21); const say = el('<p class="say" role="status"></p>'), draw = plot(b, 230, w => { const m = Math.max(60, n), X = v => 50 + v / m * (w - 64), Y = v => 196 - (v + 150) / 420 * 184, st = Math.max(1, Math.floor(hist.length / 300)); return [-100, 0, 100, 200].map(v => `<path d="M50 ${Y(v)}H${w - 12}" stroke="var(--line)"${v ? '' : ' stroke-width="2"'}/><text x="44" y="${Y(v) + 5}" text-anchor="end">${v < 0 ? '−' + -v : v}</text>`).join('') + (n >= 500 ? `<path d="M50 ${Y(EG(q))}H${w - 12}" stroke="var(--hot)" stroke-width="2" stroke-dasharray="5 4"/>` : '') + (n ? `<path d="${line(hist.map((v, i) => [X(i + 1), Y(v)]).filter((_, i) => i % st === 0 || i === hist.length - 1))}" fill="none" stroke="var(--teal)" stroke-width="3"/>` : '') + `<text x="50" y="220">Day 1</text><text x="${w - 12}" y="220" text-anchor="end">Day ${fmt(m)}</text>`; }, 'Average profit per day so far');
      const day = () => { let u = r(), x = 0; while (x < 4 && u >= PX[x]) u -= PX[x++]; last = x; n++; tot += gain(x, q); hist.push(tot / n); }, show = () => { draw(); say.innerHTML = n ? `${n === 1 ? 'One day' : fmt(n) + ' days'} with ${q} ${q === 1 ? 'box' : 'boxes'}. ${n < 10 ? `Last day: ${last} asked for, profit ${fmt(gain(last, q))}. ` : ''}Average profit so far: <b>${fmt(tot / n, 1)}</b>.` : 'The stall is closed. Choose the boxes and open it.'; }, reset = () => { n = tot = 0; hist = []; r = Model.rng(21); show(); }, bt = (t, k) => { const x = el(`<button type="button"${k === 1 ? ' class="go"' : ''}>${t}</button>`); x.onclick = () => { for (let i = 0; i < k; i++) day(); show(); }; return x; };
      controls(b, seg('Boxes every morning', [1, 2, 3, 4].map(v => [v, v + (v > 1 ? ' boxes' : ' box')]), 2, v => { q = +v; reset(); })); controls(b, bt('One day', 1), bt('30 days', 30), bt('1,000 days', 1000)); b.append(say); show(); },
    flaw(b) { figure(b, 'Two days with 2.5 boxes on average', 'Three boxes are ready. Move the two days apart.'); let d = 1; const q = 3, say = el('<p class="say"></p>'), g = x => gain(x, q), draw = plot(b, 260, w => { const X = v => 50 + v / 5 * (w - 70), Y = v => 216 - (v + 120) / 340 * 200, a = 2.5 - d, z = 2.5 + d, m = (g(a) + g(z)) / 2; return [-100, 0, 100, 200].map(v => `<path d="M50 ${Y(v)}H${w - 12}" stroke="var(--line)"/><text x="44" y="${Y(v) + 5}" text-anchor="end">${v < 0 ? '−' + -v : v}</text>`).join('') + `<path d="${line([[X(0), Y(g(0))], [X(3), Y(g(3))], [X(5), Y(g(5))]])}" fill="none" stroke="var(--teal)" stroke-width="4"/><path data-k="c" d="M${X(a)} ${Y(g(a))}L${X(z)} ${Y(g(z))}" stroke="var(--navy)" stroke-width="2.5" stroke-dasharray="6 4"/><circle data-k="a" cx="${X(a)}" cy="${Y(g(a))}" r="7" fill="var(--navy)"/><circle data-k="z" cx="${X(z)}" cy="${Y(g(z))}" r="7" fill="var(--navy)"/><path data-k="g" d="M${X(2.5)} ${Y(g(2.5))}V${Y(m)}" stroke="var(--hot)" stroke-width="4"/><circle data-k="p" cx="${X(2.5)}" cy="${Y(g(2.5))}" r="6" fill="var(--teal)"/><circle data-k="m" cx="${X(2.5)}" cy="${Y(m)}" r="8" fill="var(--hot)"/>${[0, 1, 2, 3, 4, 5].map(v => `<text x="${X(v)}" y="242" text-anchor="middle">${v}</text>`).join('')}`; }, 'Profit against demand'); b.append(legend([['Profit for each demand', 'var(--teal)'], ['Average of the two days', 'var(--hot)']])); const go = () => { draw(); const m = (g(2.5 - d) + g(2.5 + d)) / 2; say.innerHTML = `Demand ${fmt(2.5 - d, 1)} on one day and ${fmt(2.5 + d, 1)} on the other. Profit at the average demand: ${fmt(g(2.5))}. Average profit: <b>${fmt(m, 0)}</b>. ${g(2.5) - m > .5 ? `The plan promises ${fmt(g(2.5) - m)} too much.` : 'No difference: up to 3 boxes the profit is a straight line.'}`; }; controls(b, range('Distance from the average', { min: 0, max: 2.5, step: .1, value: d, show: v => fmt(v, 1) }, v => { d = v; go(); })); b.append(say); go(); },
    cheb(b) { figure(b, 'The limit and 500 real products', 'Share of weeks that are k or more standard deviations away.'); let k = 2; const o = el('<div></div>'), say = el('<p class="say"></p>'), F = Object.fromEntries(Array.from({ length: 41 }, (_, i) => 1 + i / 10).map(v => [v.toFixed(1), 0])); let done = false; const f = v => { const s = v.toFixed(1); return done && F[s] || (F[s] = far(v)); }, go = () => { done = true; flow(o, hbars([['Limit 1/k²', Math.min(1, 1 / k / k) * 100, 'teal'], ['Real weeks', f(k) * 100, 'hot']], 115, 1, '%')); say.innerHTML = `At ${fmt(k, 1)} standard deviations, at most ${pc(Math.min(1, 1 / k / k), 1)} are allowed. In the shop it is <b>${pc(f(k), 1)}</b>.${k === 1 ? ' At k = 1 the limit says nothing.' : ''}`; }; b.append(o); controls(b, range('k', { min: 1, max: 5, step: .5, value: k, show: v => fmt(v, 1) }, v => { k = v; go(); })); b.append(say); go(); },
    joint(b) { figure(b, 'Two shops, three worlds', 'Rows: pallets in shop 1. Columns: pallets in shop 2.'); let k = 'same'; const o = el('<div class="scroll"></div>'), h = el('<div></div>'), say = el('<p class="say"></p>'), go = () => { const T = J[k], S = jS(T), v = 1.2 + 2 * jCov(T); o.innerHTML = `<table class="heat"><thead><tr><th></th><th>0</th><th>1</th><th>2</th><th>Shop 1</th></tr></thead><tbody>${T.map((r, i) => `<tr><th>${i}</th>${r.map(x => `<td style="background:color-mix(in srgb,var(--teal) ${Math.round(x * 220)}%,transparent)">${pc(x)}</td>`).join('')}<td><b>${pc(sum(r))}</b></td></tr>`).join('')}<tr><th>Shop 2</th>${[0, 1, 2].map(j => `<td><b>${pc(sum(T.map(r => r[j])))}</b></td>`).join('')}<td></td></tr></tbody></table>`; flow(h, hbars(S.map((x, i) => [`Sum ${i}`, x * 100, i === 4 ? 'hot' : 'teal']), 48, 0, '%')); say.innerHTML = `Average of the sum: 2. Variance: <b>${fmt(v, 1)}</b>. Standard deviation: <b>${fmt(Math.sqrt(v), 2)}</b> pallets.`; }; controls(b, seg('World', [['same', 'Same weather'], ['ind', 'No connection'], ['opp', 'Shared customers']], k, v => { k = v; go(); })); b.append(o, h, say); go(); },
    quad(b) { figure(b, 'Each week is a rectangle', 'Chocolate and white skull hot water bottles, 48 weeks.'); let at = top(B2); const mx = mean(B1), my = mean(B2), say = el('<p class="say" role="status"></p>'), draw = plot(b, 320, w => { const X = v => 50 + v / 520 * (w - 66), Y = v => 280 - v / 520 * 264, x = B1[at], y = B2[at], pos = (x - mx) * (y - my) >= 0; return [0, 250, 500].map(v => `<path d="M50 ${Y(v)}H${w - 12}" stroke="var(--line)"/><text x="44" y="${Y(v) + 5}" text-anchor="end">${v}</text><text x="${X(v)}" y="304" text-anchor="middle">${v}</text>`).join('') + `<path d="M${X(mx)} 14V280M50 ${Y(my)}H${w - 12}" stroke="var(--ink)" stroke-dasharray="4 4"/><rect data-k="r" x="${Math.min(X(mx), X(x))}" y="${Math.min(Y(my), Y(y))}" width="${Math.abs(X(x) - X(mx))}" height="${Math.abs(Y(y) - Y(my))}" fill="var(--${pos ? 'teal' : 'hot'})" opacity=".3"/>` + B1.map((v, i) => `<circle data-i="${i}" cx="${X(v)}" cy="${Y(B2[i])}" r="${i === at ? 9 : 6}" fill="var(--${(v - mx) * (B2[i] - my) >= 0 ? 'teal' : 'hot'})" stroke="var(--mist)" stroke-width="1.5"/>`).join(''); }, 'Pieces of two products per week, with the averages as lines'); b.append(legend([['Positive product', 'var(--teal)'], ['Negative product', 'var(--hot)']])); const go = () => { draw(); const p = (B1[at] - mx) * (B2[at] - my); say.innerHTML = `Week ${at + 1}: ${B1[at]} and ${B2[at]}. Distances ${fmt(B1[at] - mx, 0)} and ${fmt(B2[at] - my, 0)}, product <b>${fmt(p)}</b>. Sum of all 48 products, divided by 47: ${fmt(cov(B1, B2))}.`; }; draw.host.onpointermove = draw.host.onclick = e => { const i = e.target.dataset?.i; if (i !== undefined && +i !== at) { at = +i; go(); } }; controls(b, range('Week', { min: 1, max: 48, value: at + 1 }, v => { at = v - 1; go(); })); b.append(say); go(); },
    week(b) { figure(b, 'Pairs of real products', 'Each point is one week. Take the largest week away.'); let k = 'mats', cut = 'no'; const PA = { mats: ['Two doormats', D1, D2], bottles: ['Two hot water bottles', B1, B2], picnic: ['Picnic basket and bottle', PI, B1] }, say = el('<p class="say" role="status"></p>'), get = () => { let [, x, y] = PA[k]; const i = top(x); return cut === 'yes' ? [drop(x, i), drop(y, i)] : [x, y]; }, draw = plot(b, 300, w => { const [x, y] = get(), mx = Math.max(...x) * 1.05, my = Math.max(...y) * 1.05, X = v => 50 + v / mx * (w - 66), Y = v => 260 - v / my * 246; return `<path d="M50 14V260H${w - 12}" fill="none" stroke="var(--line)" stroke-width="2"/>` + [0, 1, 2, 3].map(i => { const u = nice(mx), v = nice(my); return (i * u < mx * .97 ? `<text x="${X(i * u)}" y="284" text-anchor="middle">${fmt(i * u)}</text>` : '') + (i * v < my * .97 ? `<text x="44" y="${Y(i * v) + 5}" text-anchor="end">${fmt(i * v)}</text>` : ''); }).join('') + x.map((v, i) => `<circle cx="${X(v)}" cy="${Y(y[i])}" r="6" fill="var(--teal)" opacity=".75"/>`).join(''); }, 'Pieces of two products per week', true), go = () => { draw(); const [x, y] = get(); say.innerHTML = `${x.length} weeks. Correlation: <b>${fmt(cor(x, y), 2)}</b>`; }; controls(b, seg('Pair', Object.entries(PA).map(([i, v]) => [i, v[0]]), k, v => { k = v; go(); }), seg('Largest week', [['no', 'With'], ['yes', 'Without']], cut, v => { cut = v; go(); })); b.append(say); go(); },
    pool(b) { figure(b, 'Safety stock: ten times alone, or once together', 'Every shop: standard deviation 30, safety stock two standard deviations.'); let n = 10, p = 0; const o = el('<div></div>'), say = el('<p class="say"></p>'), go = () => { const a = 60 * n, c = 2 * sdn(n, 30, p / 100); flow(o, hbars([['Each shop alone', a, 'teal'], ['One warehouse', c, 'navy']], a * 1.18)); say.innerHTML = `The central stock is <b>${pc(c / a)}</b> of the separate one. With endlessly many shops it would be ${p ? pc(Math.sqrt(p / 100)) : 'close to 0%'}.`; }; b.append(o); controls(b, range('Shops', { min: 1, max: 60, value: n }, v => { n = v; go(); }), range('Correlation', { min: 0, max: 100, step: 5, value: p, show: v => fmt(v / 100, 2) }, v => { p = v; go(); })); b.append(say); go(); },
    many(b) { figure(b, 'The more products, the calmer the total?', 'Standard deviation of the total, as a share of the added single ones.'); const N = [1, 2, 5, 10, 20, 50, 100, 200, 350, 500], calc = to => N.map(n => { const r = Model.rng(n + to), t = n === 500 ? 1 : n > 100 ? 6 : 24; let a = 0, c = 0; for (let i = 0; i < t; i++) { const id = Array.from({ length: 500 }, (_, j) => [r(), j]).sort((x, y) => x[0] - y[0]).slice(0, n).map(x => x[1]), w = id.map(j => W[j].slice(0, to)), s = w.map(sd); a += sd(w[0].map((_, k) => sum(w.map(x => x[k])))) / sum(s); c += Math.sqrt(sum(s.map(x => x * x))) / sum(s); } return [n, a / t, c / t]; }), M = {}; let k = 48; const say = el('<p class="say"></p>'), at = () => M[k] ??= calc(k), draw = plot(b, 260, w => { const X = n => 48 + Math.log(n) / Math.log(500) * (w - 66), Y = v => 218 - v * 204; return [0, .25, .5, .75, 1].map(v => `<path d="M48 ${Y(v)}H${w - 12}" stroke="var(--line)"/><text x="42" y="${Y(v) + 5}" text-anchor="end">${v * 100}%</text>`).join('') + [[2, 'navy'], [1, 'hot']].map(([i, c]) => `<path data-k="${c}" d="${line(at().map(x => [X(x[0]), Y(x[i])]))}" fill="none" stroke="var(--${c})" stroke-width="3.5"/>`).join('') + [1, 5, 20, 100, 500].map(n => `<text x="${X(n)}" y="244" text-anchor="${n === 500 ? 'end' : 'middle'}">${n}</text>`).join(''); }, 'Relative spread of the total against the number of products'); b.append(legend([['Real total', 'var(--hot)'], ['If they were independent', 'var(--navy)']])); const go = () => { draw(); const z = at().at(-1); say.innerHTML = `All 500 products${k === 36 ? ', weeks 1 to 36' : ''}: ${pc(z[1])} of the added single ones are left, not ${pc(z[2])}. The red line stops falling. What all products share stays.`; }; controls(b, seg('Weeks', [[48, 'All 48 weeks'], [36, 'Without the weeks before Christmas']], k, v => { k = +v; go(); })); b.append(say); go(); },
    lead(b) { figure(b, 'Where does the uncertainty come from?', 'Variance of the demand until the truck arrives, in two parts.'); const m = { l: 5, v: 14, m: 100, s: 30 }; const o = el('<div></div>'), say = el('<p class="say"></p>'), go = () => { const a = m.l * m.s ** 2, c = m.m ** 2 * (m.v / 10) ** 2, t = a + c; flow(o, `<div class="cut2" role="img" aria-label="Share of customers ${pc(a / (t || 1))}"><i data-k="a" style="width:${a / (t || 1) * 100}%;background:var(--teal)"></i><i data-k="c" style="width:${c / (t || 1) * 100}%;background:var(--hot)"></i></div>`); say.innerHTML = t ? `Customers ${pc(a / t)}, truck ${pc(c / t)}. Standard deviation: <b>${fmt(Math.sqrt(t), 0)}</b> pieces, around an average of ${fmt(m.l * m.m)}. ${c > a ? 'Pay for reliability.' : 'Pay for speed.'}` : 'Nothing varies.'; }; b.append(legend([['From the customers', 'var(--teal)'], ['From the truck', 'var(--hot)']]), o); controls(b, range('Lead time, average days', { min: 1, max: 12, value: m.l }, v => { m.l = v; go(); }), range('Lead time, standard deviation', { min: 0, max: 30, value: m.v, show: v => fmt(v / 10, 1) + ' days' }, v => { m.v = v; go(); }), range('Demand per day', { min: 5, max: 200, step: 5, value: m.m }, v => { m.m = v; go(); }), range('Standard deviation per day', { min: 0, max: 100, step: 5, value: m.s }, v => { m.s = v; go(); })); b.append(say); go(); },
    mix(b) { figure(b, 'Three trucks, 5 days on average', 'How much is sold until the truck arrives. 100 pieces a day, σ = 30.'); const T = { fix: ['Always 5 days', FIX], sym: ['3, 5 or 7 days', LEAD], risk: ['4 days, sometimes 8', RISK] }; let k = 'risk'; const say = el('<p class="say"></p>'), dens = (L, x) => sum(L.map(([l, p]) => p * Math.exp(-(((x - 100 * l) / (30 * Math.sqrt(l))) ** 2) / 2) / (30 * Math.sqrt(l) * 2.5066))), draw = plot(b, 250, w => { const L = T[k][1], X = v => 14 + (v - 150) / 900 * (w - 28), xs = Array.from({ length: 181 }, (_, i) => 150 + i * 5), mx = Math.max(...xs.map(x => dens(L, x))), Y = v => 206 - v / mx * 176, q = qtl(L, .95), s = Math.sqrt(vD(lE(L), lV(L), 100, 30)), u = 500 + 1.64 * s, right = Math.abs(X(q) - X(u)) < 90; return `<path data-k="f" d="${line(xs.map(x => [X(x), Y(dens(L, x))]))}L${X(1050)} 206L${X(150)} 206Z" fill="var(--teal)" opacity=".28"/><path data-k="l" d="${line(xs.map(x => [X(x), Y(dens(L, x))]))}" fill="none" stroke="var(--teal)" stroke-width="3"/><path data-k="q" d="M${X(q)} 22V206" stroke="var(--hot)" stroke-width="3"/><path data-k="u" d="M${X(u)} 22V206" stroke="var(--navy)" stroke-width="3" stroke-dasharray="6 4"/>${[200, 400, 600, 800, 1000].map(v => `<text x="${X(v)}" y="230" text-anchor="middle">${fmt(v)}</text>`).join('')}`; }, 'Distribution of the demand until arrival'); b.append(legend([['Enough for 95%', 'var(--hot)'], ['Usual rule', 'var(--navy)']])); const go = () => { draw(); const L = T[k][1], s = Math.sqrt(vD(lE(L), lV(L), 100, 30)); say.innerHTML = `Standard deviation ${fmt(s, 0)}. Enough for 95% of the cases: <b>${fmt(qtl(L, .95))}</b>. The usual rule says ${fmt(500 + 1.64 * s)} and covers ${pc(cdf(L, 500 + 1.64 * s))}. Enough for 60%: ${fmt(qtl(L, .6))}.`; }; controls(b, seg('Truck', Object.entries(T).map(([i, v]) => [i, v[0]]), k, v => { k = v; go(); })); b.append(say); go(); } } }; }
