/* S18: stock for many products and places. Real data: 500 products of the British shop (data/s3-demand.js, source `ret`), weeks 1 to 48 of 2011.
   Test as in S7: the shop orders once a week, goods need 2 weeks, so the protection time is 3 weeks. Stock up to 3 · forecast + z · sd. sd: measured directly on errors over 3 weeks. Weeks 25 to 48 are the test. */
{ const R = String.raw, { sum } = Stat, IMP = 'import numpy as np\nimport pandas as pd\n', root = Math.sqrt,
  plain = (x, d = 0) => fmt(x, d).replace(/,/g, '').replace('−', '-'), pc = (x, d = 0) => fmt(x * 100, d) + '%',
  tab = (h, rows) => `<div class="scroll"><table><thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,
  code = s => `<pre class="ex"><code>${s}</code></pre>`,
  pdf = z => Math.exp(-z * z / 2) / root(2 * Math.PI),
  cdf = z => { const t = 1 / (1 + .2316419 * Math.abs(z)), p = pdf(z) * t * (.31938153 + t * (-.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429)))); return z > 0 ? 1 - p : p; },
  inv = p => { let a = -8, b = 8; for (let i = 0; i < 60; i++) { const m = (a + b) / 2; cdf(m) < p ? a = m : b = m; } return (a + b) / 2; },
  loss = z => pdf(z) - z * (1 - cdf(z)),
  /* the shop: forecasts, errors, and the test of 24 weeks */
  LAB = (() => { let o; return () => o ??= (() => { const P = Real.products, X = P.map(p => p.weeks), c = P.map(p => p.price), F = X.map(x => { const f = Array(49).fill(0); f[4] = (x[0] + x[1] + x[2] + x[3]) / 4; for (let t = 4; t < 48; t++) f[t + 1] = f[t] + .2 * (x[t] - f[t]); return f; }), SD = X.map((x, i) => { const s = Array(49).fill(0); let q = 0, n = 0; for (let t = 4; t < 46; t++) { q += (x[t] + x[t + 1] + x[t + 2] - 3 * F[i][t]) ** 2; n++; s[t + 3] = root(q / n); } return s; }); return { P, X, c, F, SD, s: SD.map(x => x[24]) }; })(); })(),
  test = z => { const { X, c, F, SD } = LAB(); let sold = 0, need = 0, stock = 0; X.forEach((x, i) => { const up = t => Math.max(0, Math.round(3 * F[i][t] + z[i] * SD[i][t])); let inv = up(24), a = 0, b = 0; for (let t = 24; t < 48; t++) { inv += a; a = b; b = Math.max(0, up(t) - inv - a); const d = x[t]; sold += Math.min(Math.max(inv, 0), d); need += d; inv -= d; stock += c[i] * Math.max(inv, 0); } }); return { fill: sold / need, money: stock / 24 }; },
  /* the same chance for all, or the price rule: chance of a shortage = λ · cost of the piece */
  SAME = {}, same = z => SAME[z] ??= test(LAB().c.map(() => z)), byPrice = l => LAB().c.map(c => Math.min(4, Math.max(0, inv(Math.min(1 - 1e-9, Math.max(1e-9, 1 - l * c)))))),
  spend = z => { const { c, s } = LAB(); return sum(z.map((v, i) => v * c[i] * s[i])); },
  RULE = {}, rule = z => RULE[z] ??= (() => { const { c, s } = LAB(), B = z * sum(c.map((x, i) => x * s[i])); let a = 1e-7, b = 10; for (let i = 0; i < 40; i++) { const m = root(a * b); spend(byPrice(m)) > B ? a = m : b = m; } const v = byPrice(b); return { l: b, z: v, ...test(v) }; })(),
  /* slow movers */
  pois = (l, k) => { let p = Math.exp(-l); for (let i = 1; i <= k; i++) p *= l / i; return p; }, over = (l, s) => 1 - sum(Array.from({ length: s + 1 }, (_, k) => pois(l, k))), wait = (l, s) => l - s + sum(Array.from({ length: s + 1 }, (_, k) => (s - k) * pois(l, k))),
  PARTS = [['Belt', 3, 1], ['Motor', 1.5, 8], ['Sensor', .6, 3]], buy = n => { const s = [0, 0, 0], o = [[s.slice(), 0, null]]; let cost = 0; for (let k = 0; k < n; k++) { const g = PARTS.map(([, l, c], i) => over(l, s[i]) / c), i = g.indexOf(Math.max(...g)); s[i]++; cost += PARTS[i][2]; o.push([s.slice(), cost, i, g[i]]); } return o; }, waiting = s => sum(PARTS.map(([, l], i) => wait(l, s[i]))),
  /* one center and N regions: METRIC. lam: pieces a week per region, T0: weeks to the center, T: center to region */
  two = (S0, S, N = 5, lam = .5, T0 = 6, T = 1) => { const L = N * lam, d = wait(L * T0, S0) / L, rest = S - S0; return { d, w: sum(Array.from({ length: N }, (_, i) => wait(lam * (T + d), Math.floor(rest / N) + (i < rest % N ? 1 : 0)))) }; },
  together = (s, r) => root(sum(s.map((a, i) => sum(s.map((b, j) => (i === j ? 1 : r) * a * b))))),
  /* near or far: yearly cost of safety stock in 4 regions, or in one center with t pounds more per piece */
  WHERE = {}, where = (t, n = 4, h = .25) => WHERE[t + '|' + n + '|' + h] ??= (() => { const { X, c, SD } = LAB(); let near = 0, far = 0, mix = 0, k = 0, pn = 0, pa = 0, mc = 0, ma = 0; X.forEach((x, i) => { const D = sum(x) * 52 / 48, H = h * c[i] * 1.645 * SD[i][48], a = H * root(n), b = H + t * D; near += a; far += b; mix += Math.min(a, b); pa += D; ma += H; if (a < b) pn += D; else { k++; mc += H; } }); return { near, far, mix, k, pieces: 1 - pn / pa, money: mc / ma }; })();
Lessons.s18 = { code: 'S18', title: 'Stock for many products and places', cpim: 6,
  lead: 'S7 found the right stock for one product in one place. Your company has 500 products and five warehouses, and one amount of money for all of them. This lesson divides the money with the price from T15, and tests it on real sales: the same service for 16% less money. Then it asks where the stock should lie, and finds a surprise in the central warehouse.',
  strands: ['sc', 'data', 'math'],
  days: [
    ['95% for everybody?', ['promise', 'price', 'count', 'drill1'], 70, 'You will replace one service level for all by one price for all, and halve the shortages without a cent more.'],
    ['500 real products', ['real', 'curve', 'classes', 'drill2'], 65, 'You will test the rule on 24 weeks that it has never seen, and compare theory and reality.'],
    ['Things that you almost never need', ['slow', 'next', 'machine', 'drill3'], 70, 'You will buy spare parts one by one, always the piece that helps most per dollar.'],
    ['Put it together', ['pool', 'together', 'neutral', 'drill4'], 65, 'You will find the limit of pooling, and see why 500 real products do not cancel each other as the formula promises.'],
    ['Center and regions', ['twolevel', 'delay', 'empty', 'drill5'], 70, 'You will divide 20 pieces between a center and five regions, and test a famous approximation by simulation.'],
    ['Near or far?', ['near', 'split', 'moving', 'drill6'], 60, 'You will decide for each product if it should lie close to the customer.'],
    ['One page for the board', ['board', 'rules', 'report', 'drill7'], 55, 'You will turn 500 decisions into one curve and one number that a board can choose.']],
  sections: [
    { id: 'promise', lens: 'sc', title: 'The same promise for a candle and a chair', html: R`
<p>In S7 you protected one product at one place. A real company has hundreds of products in several places, and only one purse. Everything that you gave to one of them, another one does not get. So the question changes. It is no longer "how much safety stock does this product need?". It is "who gets the next dollar?".</p>
<p>Most companies never ask it. Their planning system has a field with the name "service level". Somebody types 95%, for all products, and nobody touches it again. It sounds fair, and nobody can complain. Let us look at what it does with three products, ordered once a week. Their demand during the waiting time varies by $\sigma$:</p>
${tab(['', 'Cost of a piece', 'σ', 'Safety stock at 95%', 'Money on the shelf', 'Pieces missing per week'], [['Candle', 1, 100, '165', '165', '2.09'], ['Lamp', 8, 40, '66', '526', '0.84'], ['Chair', 40, 10, '16', '658', '0.21'], ['<b>Together</b>', '', '', '', '<b>1,349</b>', '<b>3.13</b>']])}
<p>(The last column is $\sigma \cdot L(z)$ from S7, with $z = 1.645$.) All three keep the same promise. But read the last two columns together. Half of the money protects the chairs, but only 0.21 chairs are missing. The candles cost almost nothing, and two of them are missing every week. The equal promise has produced a very unequal use of the money.</p>
<p>Now take 40 from the chairs. This is one chair less on the shelf. With the money you can put 40 more candles there. Do you feel that this is a good exchange? If yes, then the same promise for everybody cannot be right, because a plan that can be improved by a simple exchange is not the best one. You know this argument, and T15 has given it a name.</p>
<div data-ask="0"></div>` },
    { id: 'price', lens: 'math', title: 'One price for all', html: R`
<p>Many products share one budget $B$. Find the $z_i$ so that as few pieces as possible are missing:</p>
$$\min \sum_i \sigma_i L(z_i) \qquad\text{with}\qquad \sum_i c_i \sigma_i z_i = B$$
<p>This is Lagrange, with one rule and so with one price $\lambda$. We need to know what a little more safety stock brings. The derivative of the loss function is simple: $L'(z) = -(1 - \Phi(z))$. (In S8 you saw why: one more piece helps exactly when it is needed.) So the balance condition is</p>
$$\sigma_i\,(1 - \Phi(z_i)) = \lambda\,c_i\,\sigma_i \quad\Rightarrow\quad \boxed{\,P(\text{shortage of } i) = \lambda \cdot c_i\,}$$
<p>$\sigma_i$ has disappeared. <b>The chance of a shortage should be proportional to the cost of the piece.</b> Nothing else matters, not how much is sold, and not how much it varies. Is this possible? A product that varies more surely needs more stock, and it does get more. The rule fixes only the <b>chance</b>, and so $z$. The stock itself is $z_i\sigma_i$, and there $\sigma_i$ is back. So a jumpy product gets more pieces, but no better promise.</p>
<p>Turn the dial until the money is the same 1,349. Then $\lambda = 0.0032$:</p>
${tab(['', 'Cost', 'Chance of a shortage', 'z', 'Pieces missing per week'], [['Candle', 1, '0.3%', '2.72', '0.10'], ['Lamp', 8, '2.6%', '1.95', '0.39'], ['Chair', 40, '12.9%', '1.13', '0.64'], ['<b>Together</b>', '', '', '', '<b>1.13</b>']])}
<p>The same money, and only a third of the missing pieces. The chairs are missing more often, and the candles almost never. Test the idea of the last unit on this table. One dollar more for candles would help with a chance of 0.3%, one dollar for chairs, which is a fortieth of a chair, with $12.9 / 40 = 0.3\%$. So no exchange helps any more.</p>
<p>The figure lets you compare both rules with any amount of money. Find out when the difference between them is large: when money is short, or when there is plenty?</p>
<div data-fig="dial"></div>
<div data-ask="1"></div>` },
    { id: 'count', lens: 'sc', title: 'What do you count?', html: R`
<p>Before you change all numbers in your system, stop. The result was surprising, and surprising results deserve a second look at the question. Our rule depends on one word: <b>pieces</b>. We said that a missing candle is as bad as a missing chair. Is it?</p>
<p>Suppose that you count <b>money</b>. A missing chair costs 40 of sales, a candle 1. Then each piece gets the weight $c_i$, and the balance is $c_i(1 - \Phi(z_i)) = \lambda c_i$. Now $c_i$ disappears, too, and $z$ is the <b>same for all</b>. So "95% for everybody" is the right rule, if you want to deliver as much <b>value</b> as possible. The old field in the system was not stupid. It answered a question that nobody had asked aloud.</p>
<p>Suppose that you count <b>orders</b>. A customer orders 15 different things and wants one parcel. If one is missing, the parcel is not complete, and it does not matter which one. Then a cheap candle can spoil an order as well as a chair, and the candles deserve a lot of protection.</p>
<p>Or count what you really lose, the profit of a piece plus what an angry customer costs. This is the general case, and the others are contained in it:</p>
$$P(\text{shortage of } i) = \lambda \cdot \frac{\text{cost of a piece}}{\text{harm of a missing piece}}$$
<p>If all pieces do the same harm, you get our price rule. If the harm is the price, you get the same $z$ for all. So the two sides in the old quarrel do not disagree about mathematics. They disagree about the harm, and they do not know it.</p>
<p class="key">First decide what a missing piece costs you. Then one price does the rest.</p>
<p>And there are pieces for which no formula counts, such as the medicine without which somebody dies, or the screw without which the factory stands still. Take them out of the budget, and give them their own promise. A price is a good servant only where an exchange is allowed.</p>
<div data-ask="2"></div>` },
    { id: 'drill1', lens: 'math', title: 'Practice: one price', html: '<div data-drills="0-4"></div>' },
    { id: 'real', lens: 'data', title: 'Does it work with real sales?', html: R`
<p>In S7 you tested the textbook formula on 500 products of the British shop, and it broke its promise. {{ret}} Our new rule uses the same bell curve. So be careful, and test it, too, before you believe a table with three invented products.</p>
<p>The shop orders once a week, and goods need two weeks. So the stock must protect three weeks. We learn the errors of the forecast from weeks 1 to 24. Then we play weeks 25 to 48, which nobody has seen. And to make it fair, both rules get the same money for their safety stock.</p>
${tab(['Money for safety stock', 'z = 1 for all', 'Price rule', 'z = 1.645 for all', 'Price rule', 'z = 2.33 for all', 'Price rule'], [['Pieces delivered at once', ...[1, 1.645, 2.33].flatMap(z => [pc(same(z).fill, 1), `<b>${pc(rule(z).fill, 1)}</b>`])]])}
<p>The rule wins every time. But look at the size. In theory, the missing pieces fall from 824 to 510 a week, by 38%. In reality, they fall from 19.2% to 16.2%, by <b>16%</b>. Where is the rest? Real sales have jumps that no bell knows (T9), and they hit both rules in the same way. So a good part of the shortages does not come from a wrong division of the money, and no division can repair it. A rule can be right and smaller than its promise.</p>
<p>Is 16% worth the trouble? Turn the question around: how much money do you need for the same service? With one $z$ for all, you need $z = 2.01$ to deliver 83.8%. That is 172 thousand pounds on the shelf, against 145 thousand. So the price rule gives the <b>same service for 16% less money</b>. It costs one line of code.</p>
<div data-run="0"></div>
<div data-ask="3"></div>` },
    { id: 'curve', lens: 'data', title: 'The curve of all good plans', html: R`
<p>We have compared the rules at three amounts of money. But who says how much money there should be? This is not a question for a formula, and you should not answer it alone. What you can do is to show all possible answers. Turn the dial slowly from "very little" to "very much". Each position gives one plan, and each plan has two numbers: the money and the service. Draw all of them.</p>
<div data-fig="curve"></div>
<p>This is the [[exchange curve::All best plans in one picture: how much service you get for how much money]]. Below it lie bad plans, above it impossible ones. If your company does not lie on the curve, it can have more service without paying, or the same service for less. The distance between the two curves in the figure is the price of a comfortable field in a system.</p>
<p>And if you are on the curve, you can only exchange. The slope of the curve says at which rate. Around 145 thousand pounds, one more percent of service costs about 11 thousand. Around 200 thousand, it costs 17 thousand. You know such a slope since R3: it is a price, and it rises. Now the board can decide something that it understands.</p>
<div data-ask="4"></div>` },
    { id: 'classes', lens: 'sc', title: 'What happens to A, B and C?', html: R`
<p>There is an old rule that seems to do what we do. In S3 you sorted products into classes A, B and C by their sales. Many companies then write: "A gets 99%, B gets 95%, C gets 90%." The important products get the best service. It sounds logical, and it is not one level for all. Is it nearly our rule?</p>
<p>It is nearly the opposite. Our rule never looks at how much a product sells! It looks at what a <b>piece costs</b>. A class by sales mixes two very different things: the cheap candle that sells 10,000 times, and the expensive chair that sells 200 times. Both are "A", because their sales in money are large. The candle should get 99.7%, and the chair 87%. If you give both 99%, you pay a lot for the chair and save a little on the candle.</p>
<p>So what are classes good for? For <b>attention</b>: which products does a planner look at each week, and which ones may the computer do alone? There the money that flows is the right measure. They are a bad tool for service levels, because there the money that <b>lies</b> is what counts. Ruud Teunter, Zied Babai and Aris Syntetos showed this in 2010 and suggested to sort by $\frac{b\,D}{h\,Q}$, with the harm of a missing piece on top and its cost below. {{tbs}} It is our price rule, written for classes.</p>
<div data-ask="5"></div>` },
    { id: 'drill2', lens: 'data', title: 'Practice: money and service', html: '<div data-drills="5-9"></div>' },
    { id: 'slow', lens: 'math', title: 'Two pieces a year', html: R`
<p>The candles sell every day. Now go to a factory and look at its spare parts. A motor breaks perhaps once in ten weeks. The bell curve is useless here: you cannot have $-0.7$ motors, and "$\sigma$" of something that is mostly zero means little. But the question is the same, and the prices of such parts are high. So we need another picture of the demand.</p>
<p>From S17 you know the right one. If things break independently and rarely, the number in a given time follows <b>Poisson</b>, with only one parameter: the average $m$ during the lead time. And for expensive slow things, nobody collects orders. As soon as one piece is used, you order one new piece. This makes the calculation beautifully simple. $s$ pieces are always either on the shelf or on their way. If more than $s$ are on the way, the shelf is empty and somebody waits:</p>
$$\text{waiting}(s) = \sum_{k > s} (k - s)\,P(X = k) \qquad X \sim \text{Poisson}(m)$$
<p>For the motor, $m = 1.5$:</p>
${tab(['Pieces s', 0, 1, 2, 3, 4], [['Average number of people who wait', ...[0, 1, 2, 3, 4].map(s => fmt(wait(1.5, s), 2))], ['One more piece brings', ...[0, 1, 2, 3, 4].map(s => fmt(over(1.5, s), 2))]])}
<p>Look at the second line. The first motor shortens the queue by 0.78, and the second one by 0.44. Where do these numbers come from? 0.78 is the chance that at least one is on its way, and 0.44 is the chance that at least two are. In general:</p>
$$\boxed{\,\text{waiting}(s) - \text{waiting}(s + 1) = P(X > s)\,}$$
<p>The next piece helps exactly when more than $s$ are needed. This is the newsvendor of S8 again, piece by piece. The bell has disappeared, and the thought has stayed the same.</p>
<div data-ask="6"></div>` },
    { id: 'next', lens: 'tech', title: 'Which piece do I buy next?', html: R`
<p>Now there are three parts, and money for some of them:</p>
${tab(['', 'On the way on average', 'Price'], PARTS.map(p => [p[0], fmt(p[1], 1), p[2]]))}
<p>You could turn a dial, as with the candles. But with so few pieces, there is a more natural way. Start with nothing. Ask each part: how much shorter does the queue become per dollar, if I buy one more of you?</p>
$$\frac{P(X_i > s_i)}{c_i}$$
<p>Buy the piece with the largest number. Then ask again. Craig Sherbrooke built this into a system for the American air force in 1968, for the parts of airplanes. {{shb}} Buy piece by piece, and guess each time what comes next. When does the expensive motor get its turn for the first time?</p>
<div data-fig="buy"></div>
<p>You should be suspicious now. This is a greedy rule, and greedy rules have disappointed you in S13, R6 and R7. Why is it right here? In R6, a new warehouse changed the value of the old ones. Here nothing that you have bought becomes wrong later. Each additional piece of the same part only helps <b>less</b> than the one before, and it does not disturb the other parts at all. The curve is a bowl, and with whole numbers. So the order of buying is the order of the prices in Everett's theorem (T15): every stop on this list is the best possible plan <b>for exactly this amount of money</b>. {{fox}}</p>
<p>Compare it with "90% for everybody". That means 5 belts, 3 motors and 2 sensors for 35 dollars, and 0.25 people wait on average. With 37 dollars, the list buys 7, 3 and 2, and only 0.13 wait. Two dollars more for belts, and half of the waiting is gone.</p>
<div data-run="1"></div>
<div data-ask="7"></div>` },
    { id: 'machine', lens: 'sc', title: 'The machine does not ask which part', html: R`
<p>We have added up the waiting for belts, motors and sensors, as if they were the same. For candles and chairs we had to be careful with such a sum. Here it is exactly right, because a machine with a missing sensor stands as still as one with a missing motor. The harm is really the same. If a factory has 50 machines, and on average 0.5 of them wait for something, then</p>
$$\text{running} \approx 1 - \frac{\text{all waiting}}{\text{machines}} = 1 - \frac{0.5}{50} = 99\%$$
<p>So do not promise "95% for each part". No customer has ever bought a part level. Promise "99% of the machines run", and let the prices find the parts. This is called the <b>system approach</b>. {{shb,thb}} A cheap screw then gets 99.99%, and a gearbox for 80,000 dollars perhaps 60%. The buyer of gearboxes will be nervous, because in his list there is a red number. Show him the machines, not his list.</p>
<p>And one warning. The Poisson model believes that breakdowns are independent. After five years, all belts of the same age break in the same month. Then the average $m$ is not constant, and more stock is the wrong answer. You need a plan for replacing them <b>before</b> they break.</p>
<div data-ask="8"></div>` },
    { id: 'drill3', lens: 'math', title: 'Practice: slow parts', html: '<div data-drills="10-14"></div>' },
    { id: 'pool', lens: 'math', title: 'What does one place save?', html: R`
<p>Until now we asked who gets the money. Now the second question of this lesson: <b>where</b>? You know the basic law from S16. If four regions of the same size do not influence each other, one central stock needs only half of the safety stock: $\sqrt{4} = 2$ and not 4. The law has a condition, and people love to forget it. Let us see what happens when it is broken.</p>
<p>Gary Eppen wrote the general form in 1979. {{epp}} For $n$ regions with the same $\sigma$ and the correlation $\rho$ between each two of them:</p>
$$\frac{\text{one place}}{\text{n places}} = \sqrt{\frac{1 + (n - 1)\rho}{n}}$$
<p>Test the ends. $\rho = 0$ gives $\frac{1}{\sqrt n}$, the old law. $\rho = 1$ gives 1. If all regions go up and down together, pooling saves <b>nothing</b>, because there is never a full region that could help an empty one. And $\rho = -1$ with two regions gives 0, because what one needs less, the other one needs more. Set a small correlation, and add more and more places:</p>
<div data-fig="pool"></div>
<p>The ratio does not go to zero. It stops at $\sqrt{\rho}$. With a correlation of 0.25, even a thousand regions in one place still need half of the stock. Each region has two kinds of surprises: its own, and those that it shares with all the others. The first kind cancels. What everybody has in common cannot be averaged away. So before you calculate with a root, ask what your regions have in common: the same holidays, the same weather, the same advertising.</p>
<div data-ask="9"></div>` },
    { id: 'together', lens: 'data', title: 'How independent are 500 products?', html: R`
<p>How large is this common part in reality? Take the weekly sales of the 500 products. The average correlation between two of them is only <b>0.03</b>. That looks like nothing, and most people would call it "no relation".</p>
<p>But calculate. If they were independent, the total of all products would vary by 8% of the sum of the single $\sigma_i$. In truth it varies by <b>23%</b>, almost three times as much. Put $\rho = 0.03$ into the formula of Eppen, and you see it coming: $\sqrt{0.03} = 17\%$ is the floor, however many products there are. (Our products are not all equally large, so the real number is a bit higher.) A tiny correlation, multiplied by 500 · 499 pairs, becomes a wave. It is Christmas. It is the weather. It is the week with the holiday.</p>
<p>This is the reason why warehouses are too small in November, although every single product has been planned well. The mistakes of single products cancel each other. The common wave does not. You cannot see it if you look at one product, because there it is hidden behind much larger noise. So plan it separately: a forecast for the <b>total</b> (S10), and space and people for that.</p>
<div data-run="2"></div>
<div data-ask="10"></div>` },
    { id: 'neutral', lens: 'sc', title: 'The printer without a plug', html: R`
<p>To pool, we moved goods to one place. There is a cleverer way, in which nothing is moved at all. In the 1990s Hewlett-Packard made printers in America and sent them to Europe by ship. Each country needs its own plug and its own handbook. So there were too many printers for France and none for Germany, <b>in the same hall</b>. The place was common, and still the stock was not.</p>
<p>Then they changed the design. The factory made one <b>neutral</b> printer. The plug and the handbook came into the box only in the European warehouse, when it was known which country needed it. So one stock could serve all countries. Hau Lee, Corey Billington and Brent Carter described this in 1993. {{lbc}}</p>
<p>It is called [[postponement::Make things different as late as possible. Until then, one common stock serves all versions]], and you met the idea in S16 as one of the jobs of a warehouse. Now you can say what it is worth. Until the last step, one common stock serves all countries, and the $\sqrt{n}$ works for you. You find it everywhere: paint is mixed in the shop, T-shirts are printed after the order, and your burger is assembled in front of you.</p>
<p>So ask of each product: at which step does it become special? Can this step come later? Often it costs a little more to do it late, because a machine does it more cheaply than a person in a warehouse. Compare this with the safety stock that you save, and with the versions that nobody wants at the end.</p>
<div data-ask="11"></div>` },
    { id: 'drill4', lens: 'math', title: 'Practice: pooling', html: '<div data-drills="15-19"></div>' },
    { id: 'twolevel', lens: 'sc', title: 'Twenty pieces for five regions', html: R`
<p>Until now it was all or nothing: everything in the center, or everything in the regions. The center pools, and the regions are near the customer. Both are good, so most companies have both. How do you divide the stock?</p>
<p>A spare part is needed 0.5 times a week in each of five regions. A region gets it from the center in 1 week. The center gets new ones from the factory in 6 weeks. You own 20 pieces.</p>
<p>Try the two ends first. Put <b>all pieces into the regions</b>, 4 each. Then the center has nothing, so each order of a region waits until a piece comes from the factory, 7 weeks. On average 2.6 people wait. Now leave <b>all pieces in the center</b>. It almost always has something, but nobody has anything near, so each customer waits at least one week. On average 2.7 people wait.</p>
<p>Both are bad, and nearly equally bad. A company can change from one to the other with each new boss, and nothing becomes better. What is in between? Before you try it, guess: how many of the 20 pieces should stay in the center?</p>
<div data-fig="two"></div>
<div data-ask="12"></div>` },
    { id: 'delay', lens: 'math', title: 'The delay that comes from above', html: R`
<p>Can we calculate this curve? It seems to be a very difficult problem, because the regions wait for the center, the center waits for the factory, and all of it is random. Sherbrooke's method for this has the name METRIC (Multi-Echelon Technique for Recoverable Item Control), and it is surprisingly short. It uses only two things that you know: the waiting function of Part 3, and Little's law (S17).</p>
<p>Begin with the center alone. It gets all orders, $5 \cdot 0.5 = 2.5$ a week. During 6 weeks, 15 pieces are on their way on average. With $S_0$ pieces, the number of regions that wait for the center is $\text{waiting}_{15}(S_0)$. This is only the motor again, with larger numbers.</p>
<p>Now ask what a region feels from this. It does not care how many others wait. It feels a <b>delay</b>. By Little, the average waiting time is the number waiting, divided by the arrivals per week:</p>
$$W = \frac{\text{waiting}_{15}(S_0)}{2.5}$$
<p>Test the ends. With an empty center, 15 wait, and $W = 15 / 2.5 = 6$ weeks: exactly the lead time of the factory. With a very full center, nobody waits, $W = 0$, and a region sees only its own week on the road. So the center can remove at most 6 weeks from the 7, and each piece in it removes a little less than the one before.</p>
<p>And then the regions are easy. For them, the lead time is not 1 week but $1 + W$. So on average $m = 0.5 \cdot (1 + W)$ pieces are on their way to a region. Use the waiting function again, with the stock of the region. The whole center has become one number, a delay.</p>
${tab(['In the center', 'In each region', 'Delay W, weeks', 'People waiting in all regions'], [0, 5, 10, 15, 20].map(s => { const r = two(s, 20); return [s, (20 - s) / 5, fmt(r.d, 2), s === 15 ? `<b>${fmt(r.w, 2)}</b>` : fmt(r.w, 2)]; }))}
<p>The best plan has <b>15 in the center and only one in each region</b>. With it, half as many people wait as in both extreme plans, with the same 20 pieces. Was your guess so high?</p>
<p>Is the method exact? It is not, because the delays of different orders are not independent. If the center is empty, several regions wait at the same time. We simulated 200,000 weeks, and in truth 1.43 people wait, and not 1.27. So the method is too optimistic. But it chooses the right division, and that is what we asked. A model may be wrong about the height of the curve, if it is right about the place of its lowest point.</p>
<div data-run="3"></div>
<p>And here is the simulation that found 1.43. Look how short it is: the center hands out its pieces in the order of the calls, so call number $j$ gets the piece that was ordered by call number $j - S_0$.</p>
<div data-run="5"></div>
<div data-ask="13"></div>` },
    { id: 'empty', lens: 'sc', title: 'The center should often be empty', html: R`
<p>Now look at the best plan with the eyes of the manager of the center. He has 15 pieces, and 15 are on their way on average. So his shelf is empty in <b>53%</b> of the time. His service level is 47%! He will be ashamed, and his boss will ask questions.</p>
<p>But the plan is the best one. You saw the same in S16 with the lamps: a good center is often empty. There it was a simulation, and here you can see the reason in the calculation. The center has no customers. Its only product is a short delay for the regions. From 6 weeks without a center, the delay falls to 0.6 weeks. To make it zero, you would need many more pieces, and each of them would be missing in a region.</p>
<p>So never measure the center like a shop. Measure what the <b>customer</b> feels. If you give the center the goal of 95%, it takes pieces away from the regions, and more customers wait. This is one of the most expensive mistakes in large companies, and every system makes it easy: each warehouse has its own field for the service level.</p>
<p class="key">Only the last place before the customer needs a service level. For all others, it is a result and not a goal.</p>
<div data-ask="14"></div>` },
    { id: 'drill5', lens: 'math', title: 'Practice: two levels', html: '<div data-drills="20-23"></div>' },
    { id: 'near', lens: 'sc', title: 'Not every product belongs everywhere', html: R`
<p>We have divided one part between center and regions. With 500 products, the first question is simpler: which of them should lie in the regions at all? The shop wants to open four regional warehouses. The consultants say: "Everything close to the customer!" The head of finance says: "Four times the stock!" Both speak about an average product that does not exist.</p>
<p>So ask each product. In four regions, its safety stock is $\sqrt 4 = 2$ times as large as in one center (not four times, as the head of finance believes), and this costs holding cost. From the center, on the other hand, each piece travels further, and the customer waits longer. Say this costs $t$ per piece. If the four regions are equal and independent, then</p>
$$\text{near costs more by } \ h\,c_i\,z\,\sigma_i\,(\sqrt n - 1) \qquad\qquad \text{far costs more by } \ t \cdot D_i$$
<p>The left side does not depend on how much is sold, and the right side does. So near is better if $t\,D_i > h\,c_i\,z\,\sigma_i(\sqrt n - 1)$. Put a product near the customer if it is sold <b>often</b>, is <b>cheap</b>, and sells <b>evenly</b>. Keep it in the center if it is slow, expensive and jumpy. It is the opposite of what many people feel. They want the expensive things to be close, because they are "important".</p>
<p>The formula has two borders. If customers do not care at all where the goods come from, $t = 0$, everything belongs in the center. If a long way loses the customer, $t$ is very large, and everything belongs in the regions. The consultants and the head of finance each stand at one of these borders, and argue about products that lie between them.</p>
<div data-ask="15"></div>` },
    { id: 'split', lens: 'data', title: 'The 126 who stay in the center', html: R`
<p>How many products lie between them in reality? Do it for the 500 real products, with a holding cost of 25% a year and $t = 0.10$ pounds per piece:</p>
${(() => { const w = where(.1); return tab(['Plan', 'Pounds a year'], [['All products near, in four regions', fmt(w.near)], ['All products in one center', fmt(w.far)], [`Each product where it belongs: ${500 - w.k} near, ${w.k} in the center`, `<b>${fmt(w.mix)}</b>`]]); })()}
<p>The mixture saves 9% against "all near". This is a nice number, but it is not the interesting one. Look at <b>who</b> moves: 126 products, a quarter of the list. They are only 6% of the pieces, but they hold <b>34%</b> of the money in safety stock. So 94 of 100 pieces are still close to the customer, and a third of the stock is pooled. The two wishes, near and cheap, seemed to fight each other. For most products they do not, because the products that need to be near are not the ones that are expensive to spread.</p>
<div data-fig="where"></div>
<p>Each point is a product, and the line is the rule. Raise the extra cost and watch the line move. At $t = 0.20$ only 48 products stay in the center. But there are always some. A company that puts everything everywhere has not asked the question.</p>
<div data-run="4"></div>
<div data-ask="16"></div>` },
    { id: 'moving', lens: 'sc', title: 'Help between neighbors', html: R`
<p>There is a third way between near and far. All regions have a little, and if one is empty, a neighbor sends a piece. In S16 you calculated when a single trip pays. As a plan for many products, this works almost like pooling: the goods lie apart, but the <b>information</b> is together. Everybody sees every shelf. So one can have the near shelf and most of the root law at the same time, and one pays only for the trips that really happen.</p>
<p>Car dealers do this. Each has a few cars, and all of them see the list of all. Hospitals do it with rare blood. Web shops with stores do it, too, because the parcel for the customer can be packed in the store that still has the last piece.</p>
<p>What must be true so that it works? The stock numbers must be right (S4), because a trip to a shelf that is empty in reality helps nobody. The trip between the places must be fast. And the one who gives must get a fair price. This last point is not about being nice. If the giver gets nothing, he has lost his last piece and perhaps a customer, so next time he will hide it. This was the problem with the shouting in S16. A system without the right price teaches people to lie, and then the common information is gone, and with it the pooling.</p>
<div data-ask="17"></div>` },
    { id: 'drill6', lens: 'sc', title: 'Practice: near or far', html: '<div data-drills="24-27"></div>' },
    { id: 'board', lens: 'sc', title: 'Do not show 500 numbers', html: R`
<p>You have 500 values of $z$, four regions, and a lambda with four zeros. Nobody on a board can discuss this. They do not have to. All good plans lie on one curve, so they can choose <b>one point on one curve</b>.</p>
${tab(['Plan', 'Money for the whole stock, thousand pounds', 'Pieces delivered at once'], [1, 1.645, 2.33].map((z, i) => [['Lean', 'Today’s budget', 'Generous'][i], fmt(rule(z).money / 1000), pc(rule(z).fill, 1)]))}
<p>Ask: "Is it worth 51 thousand pounds to you to go from 84% to 88%?" This is a real question, and only the board can answer it. Whatever they answer, you turn one dial, and 500 products follow. Next year the prices and the sales are different, and you turn the same dial again. The work is clearly divided. The board says how much service it wants to pay for. The rule says where the money goes.</p>
<p>And if somebody comes with a wish, "but my product must have 99%!", then do not say no. Answer with a number. For a chair of 40 pounds and $\sigma = 10$, going from 87% to 99% costs $40 \cdot 10 \cdot (2.33 - 1.13) = 480$ pounds of stock. This is as much as 480 candles. Everybody may have a wish. But it should have a price tag, and somebody should say who pays.</p>
<div data-ask="18"></div>` },
    { id: 'rules', lens: 'tech', title: 'Three fences around the formula', html: R`
<p>Before you switch it on: a formula that runs alone over 500 products will meet cases for which it was not made. It needs three fences, and each belongs to something that the model does not know.</p>
<p>The first is a <b>lower limit</b>. For expensive things, $\lambda c$ can be 0.8 or even larger than 1. A chance cannot be larger than 1, so the formula says "no safety stock, or even less". In our test we stopped at $z = 0$, and three products hit this fence. The fence is only a first help. The formula is telling you something: perhaps you should not have these products on the shelf at all, but order them when somebody wants one.</p>
<p>The second is an <b>upper limit</b>. A pencil for 6 pence would get $z = 3.1$, and this is fine. But for things that are almost free, the formula fills the hall with them, because it does not know that space also has a price (S19, T15). So a $z$ of 4 is a good fence.</p>
<p>The third is no number but a habit: <b>fresh data</b>. $\sigma$ must be the error of your forecast over the <b>whole</b> waiting time, measured and not calculated with a square root (S7). You saw there how much of the broken promise came from this one step.</p>
<p>And measure every month if the promise is kept. If reality is worse for a group of products, do not turn the dial for all. This would pay with the money of the good ones. Look at this group.</p>
<div data-ask="19"></div>` },
    { id: 'report', lens: 'sc', title: 'Three people do not agree', html: R`
<p>You have built a plan that is good for the whole company. So it cannot be the best one for everybody in it, and three people have noticed. Each of them sees a number of his own.</p>
<p>The manager of furniture is angry. His chairs now have 87%, and candles have 99.7%. "Chairs bring us more money than candles!" Remember that he may have a point, if the company counts something else.</p>
<div data-essay="0"></div>
<p>The head of logistics sees that the central warehouse is empty half of the time. She wants to set its service level to 95%.</p>
<div data-essay="1"></div>
<p>The founder wants "everything everywhere": all 500 products in all four regions.</p>
<div data-essay="2"></div>` },
    { id: 'drill7', lens: 'sc', title: 'Practice: decisions', html: '<div data-drills="28-31"></div>' }],
  mine: [[R`Explain it`, R`Explain to a shop owner why "95% for every product" is unfair to his own money. Use a candle and a chair, and say what each cent should buy.`], [R`Use it`, R`Look at the things that you keep in reserve at home, such as batteries, medicine or a spare key. Which one is cheap and would hurt most if it were missing? Which one do you store without a good reason?`], [R`Doubt it`, R`The rule promised 38% fewer missing pieces, and reality gave 16%. Is the rule wrong, the bell curve, or the data? What would you check, and would you still use the rule?`]],
  asks: [
    { q: 'All products get the same z. Where does most of the money go?', opts: [['To expensive pieces that vary', 'Money = c · σ · z. A cheap candle needs many pieces but little money.'], ['To the products that sell most', 'Sales do not appear in c · σ · z. A cheap bestseller costs little.'], ['It is spread evenly', 'The chairs cost four times as much as the candles, with a tenth of the pieces.']] },
    { q: 'Product A costs 5, product B costs 20. In the best plan, A is short in 2% of the weeks. And B?', opts: [['In 8%', 'Four times the cost, four times the chance.'], ['In 0.5%', 'Then the expensive one would be protected better. It is the other way round.'], ['In 2%', 'This is the same promise for all, and it wastes money.']] },
    { q: 'A shop for wedding tables sends only complete orders. What changes?', opts: [['A cheap napkin gets even more protection', 'It can stop a large order, and it costs almost nothing to have more of it.'], ['Expensive things get more protection', 'A missing chair and a missing napkin do the same harm: the order waits.'], ['Nothing', 'The harm of a missing piece is different now, so the weights are, too.']] },
    { q: 'Theory promised 38% fewer missing pieces, reality gave 16%. Is the rule wrong?', opts: [['No. Both rules suffer from jumps that the model does not know', 'The rule is still clearly better, but the size of the gain comes from the test and not from the formula.'], ['Yes, a formula must agree with reality', 'It was better at each of the three budgets. That is what we needed to know.'], ['Yes, use the same z for all', 'It would need 19% more money for the same service.']] },
    { q: 'Your company has 170 thousand pounds of stock and delivers 80%. The curve shows 84% for 145 thousand. What do you say?', opts: [['We can have more service and less stock at the same time', 'You lie below the curve. This is rare good news, so take it before anybody discusses a goal.'], ['We must decide between service and stock', 'Only companies on the curve must decide.'], ['We need more money for stock', 'First use the money that you have.']] },
    { q: 'Two class A products sell for 50,000 a year each: 50,000 pencils for 1, and 50 machines for 1,000. Which one should have the higher service level, if you count pieces?', opts: [['The pencils', 'One more pencil on the shelf costs 1 and not 1,000.'], ['The machines', 'For the money of one machine you can protect 1,000 pencils.'], ['Both the same, they are both A', 'This is exactly the mistake of classes by sales.']] },
    { q: 'You have 3 motors, and on average 1.5 are on their way. When does a fourth motor help?', opts: [['Exactly when more than 3 are on their way', 'Then somebody waits, and the fourth motor would serve him.'], ['Always', 'With 1 motor on its way, three are on the shelf. A fourth one would only stand there.'], ['When at least one is on its way', 'This was the value of the first motor.']] },
    { q: 'Why does "always buy the piece with the best value per dollar" give the best plan here, but not for tours in R7?', opts: [['Each next piece of a part helps less than the one before', 'So a good later piece never hides behind a bad earlier one. For tours, it can.'], ['Because the numbers are small', 'It works for 100,000 parts, too.'], ['It is only a good guess here as well', 'Everett: at each stop, it is the best plan for exactly this money.']] },
    { q: 'A gearbox costs 80,000 dollars, and the system wants to keep only 60% for it. The machine runs 99% of the time. What do you do?', opts: [['Accept it, if the 99% is what we need', 'The money works harder in 500 cheaper parts.'], ['Raise the gearbox to 95%', 'Then 99% costs much more. The customer only sees the machine.'], ['Buy no gearboxes at all', 'The rule bought some because they help.']] },
    { q: 'Four shops sell umbrellas in the same city. One central stock instead of four. What happens to the safety stock?', opts: [['It hardly falls', 'The rain falls on all of them at the same time. The correlation is close to 1.'], ['It halves', 'Only if the shops are independent.'], ['It disappears', 'Only opposite movements could do this.']] },
    { q: 'An average correlation of 0.03 looks like zero. Why does it matter for 500 products?', opts: [['There are almost 250,000 pairs in the sum', 'Many small pushes in the same direction become a wave.'], ['It does not matter', 'The total varies almost three times as much as without it.'], ['Because some products are strongly correlated', 'Some are. But even if all had exactly 0.03, the total would vary much more.']] },
    { q: 'For which product is it best to wait with the last step?', opts: [['A T-shirt with 40 different prints', 'One white shirt serves all 40, and the last step takes a minute.'], ['Sugar in one kind of bag', 'There is only one version. Nothing to pool.'], ['A ship built for one customer', 'It is made to order anyway.']] },
    { q: 'All 20 pieces lie in the center, and the center is almost never empty. Why do people wait anyway?', opts: [['Each piece still needs a week to the region', '2.5 customers a week wait 1 week each. By Little, 2.5 people wait all the time.'], ['Because the center is too slow', 'It sends at once. But the way is long.'], ['Because 20 pieces are not enough', 'With 1,000 pieces in the center, 2.5 people would still wait.']] },
    { q: 'You move 5 pieces from the regions to the center, from 10 to 15. The delay falls from 2.05 to 0.61 weeks. Who pays for this?', opts: [['The regions have one piece less each', 'But their lead time falls from 3 weeks to 1.6, and this is worth more.'], ['Nobody', 'The total is still 20 pieces, so somebody must have less.'], ['The factory', 'It still needs 6 weeks.']] },
    { q: 'The center raises its own service level from 47% to 95%, with the same number of pieces in the company. What happens to the customers?', opts: [['More of them wait', 'The pieces come from the regions, where they were close to the customer.'], ['Fewer of them wait', 'It would be so if the pieces were additional ones.'], ['Nothing', 'Look at the figure: to the right of the best point, the curve rises again.']] },
    { q: 'Which product belongs in all regions?', opts: [['Cheap, sold every day, evenly', 'It needs little safety stock, and each trip from far away costs.'], ['Expensive, sold twice a year', 'You would need it several times, and it would stand there for years.'], ['Expensive and jumpy, but important for the image', 'Pool it, and send it by express when somebody wants it.']] },
    { q: 'A quarter of the products move to the center. How many customers notice it?', opts: [['Few: it is only 6% of the pieces', 'Slow products are many in the list and few in the parcels.'], ['A quarter', 'You mix up products and pieces.'], ['Nobody', '6 of 100 pieces travel further.']] },
    { q: 'Shop B always sends its last piece to other shops and gets no thanks. What will happen?', opts: [['B reports that it has none', 'So give the sender a part of the profit, and count the piece as his sale.'], ['Nothing, everybody works for the same company', 'People follow what is measured, and B is measured by its own sales.'], ['B orders less', 'More likely it will order more, and hide it.']] },
    { q: 'The board chooses the point "88% for 196 thousand". What do you change?', opts: [['Only λ', 'All 500 levels follow from it.'], ['All 500 levels by hand', 'This is why nobody did it before.'], ['z for the class A products', 'Then the plan would leave the curve.']] },
    { q: 'For a product, λ · c = 0.7. What does the formula say, and what do you do?', opts: [['A shortage in 70% of the cases: think about ordering it only on request', 'The shelf is too expensive for this piece.'], ['There is a bug', 'It is an honest answer about a very expensive piece.'], ['Set z = 0.7', 'z would be −0.52. The chance of a shortage is 0.7.']] }],
  essays: [
    { q: 'Write to the manager of furniture. Why do his chairs get 87%, what does it bring to the company, and what would change your mind?', min: 60, answer: 'You are right that a chair brings more money than a candle. But a chair on the shelf also costs 40 times as much. For the 480 pounds that would lift your chairs from 87% to 99%, we can put 480 candles on the shelf, and then many more customers get what they want. With the same budget, the new plan leaves 1.1 pieces missing per week, and the old one 3.1. This is true if a missing chair annoys a customer as much as a missing candle. If you can show me that customers without a chair cancel the whole order, or that a chair brings much more profit for its cost than a candle, then the chair gets a higher weight and more stock. Send me the cancelled orders of the last six months, and we will calculate it.', points: ['Shows the exchange: what the same money does for other products', 'Names the assumption that all missing pieces do the same harm', 'Says which number would change the decision'] },
    { q: 'Answer the head of logistics. Should the center have a service level of 95%?', min: 60, answer: 'I would not do it. The center has no customers. Its job is to keep the delay for the regions short, and it does: 0.6 weeks instead of 6. In our example it is empty 53% of the time, and this is part of the best plan for 20 pieces. To reach 95%, it would need 23 of them, more than we own. If we take them from the regions, the shelves close to the customers are empty and more people wait: 2.7 instead of 1.3. If we buy more pieces, they help most in the regions first. So please measure two things: how many customers wait, and how long a region waits for the center. The service level of the center is a result. It should stand in no contract and in no bonus.', points: ['Explains what the center is for: a short delay', 'Compares the number of waiting customers in both plans', 'Offers a better measure than the service level of the center'] },
    { q: 'The founder wants all 500 products in all four regions. Advise him with numbers, and say what the numbers do not contain.', min: 70, answer: 'Speed is a good goal, and for most of our sales you are right. 374 products should lie in all four regions. They are 94 of 100 pieces. But 126 products are slow, expensive or jumpy. They hold a third of the money in safety stock and are only 6% of the pieces. If we keep these in the center, we save about 9% of the yearly cost, and 6 of 100 pieces travel a little further. This assumes that a piece from the center costs 10 pence more, four equal regions, and independent sales. If the regions move together, pooling saves less, and more products should lie near the customer. The numbers also do not contain what a slow delivery costs us in customers. If you think it is more than 10 pence per piece, tell me: at 20 pence, only 48 products stay in the center.', points: ['Agrees with the part that is right and says how many pieces it covers', 'Separates products, pieces and money', 'Names the assumptions: price of distance, equal and independent regions'] }],
  runs: [
    { files: 1, wait: 60, task: 'The test of this lesson. Both rules get the same money. Write the price rule: the chance of a shortage is λ times the cost of the piece.', start: R`import numpy as np
import pandas as pd
from statistics import NormalDist

normal = NormalDist()
sales = pd.read_csv("weekly.csv").pivot(index="code", columns="week", values="units").fillna(0)
cost = pd.read_csv("prices.csv").set_index("code")["price"].reindex(sales.index).values
X = sales.loc[:, 1:48].values

# forecasts (exponential smoothing), and the size of the errors over 3 weeks
F = np.zeros((500, 49))
F[:, 4] = X[:, :4].mean(axis=1)
for t in range(4, 48):
    F[:, t + 1] = F[:, t] + 0.2 * (X[:, t] - F[:, t])
def sd(week):
    errors = [X[:, t:t + 3].sum(axis=1) - 3 * F[:, t] for t in range(4, week - 2)]
    return np.sqrt((np.array(errors) ** 2).mean(axis=0))

def play(z):                                             # weeks 25 to 48
    upto = lambda t: np.maximum(0, np.round(3 * F[:, t] + z * sd(t)))
    stock, way, sold, money = upto(24), [np.zeros(500), np.zeros(500)], 0, 0
    for t in range(24, 48):
        stock = stock + way.pop(0)
        way.append(np.maximum(0, upto(t) - stock - sum(way)))
        sold += np.minimum(np.maximum(stock, 0), X[:, t]).sum()
        stock = stock - X[:, t]
        money += (cost * np.maximum(stock, 0)).sum() / 24
    return sold / X[:, 24:].sum(), money

def rule(price):
    chance = np.clip(                 , 1e-9, 1 - 1e-9)  # the chance of a shortage
    return np.clip([normal.inv_cdf(1 - p) for p in chance], 0, 4)

spend = lambda z: (cost * sd(24) * z).sum()
for z in (1, 1.645, 2.33):
    low, high = 1e-7, 10
    for _ in range(50):                                  # turn the dial until the money is the same
        price = np.sqrt(low * high)
        low, high = (price, high) if spend(rule(price)) > spend(z) else (low, price)
    a, b = play(np.full(500, z)), play(rule(price))
    print(f"z = {z}: {a[0]:.1%} of the pieces with {a[1]:,.0f}   |   price {price:.4f}: {b[0]:.1%} with {b[1]:,.0f}")`, check: R`
assert abs(rule(0.0163)[0] - normal.inv_cdf(1 - 0.0163 * cost[0])) < .01, "chance of a shortage = price * cost of the piece"
assert .836 < play(rule(0.01627))[0] < .841`, hint: '<code>price * cost</code>', answer: R`import numpy as np
import pandas as pd
from statistics import NormalDist

normal = NormalDist()
sales = pd.read_csv("weekly.csv").pivot(index="code", columns="week", values="units").fillna(0)
cost = pd.read_csv("prices.csv").set_index("code")["price"].reindex(sales.index).values
X = sales.loc[:, 1:48].values

# forecasts (exponential smoothing), and the size of the errors over 3 weeks
F = np.zeros((500, 49))
F[:, 4] = X[:, :4].mean(axis=1)
for t in range(4, 48):
    F[:, t + 1] = F[:, t] + 0.2 * (X[:, t] - F[:, t])
def sd(week):
    errors = [X[:, t:t + 3].sum(axis=1) - 3 * F[:, t] for t in range(4, week - 2)]
    return np.sqrt((np.array(errors) ** 2).mean(axis=0))

def play(z):                                             # weeks 25 to 48
    upto = lambda t: np.maximum(0, np.round(3 * F[:, t] + z * sd(t)))
    stock, way, sold, money = upto(24), [np.zeros(500), np.zeros(500)], 0, 0
    for t in range(24, 48):
        stock = stock + way.pop(0)
        way.append(np.maximum(0, upto(t) - stock - sum(way)))
        sold += np.minimum(np.maximum(stock, 0), X[:, t]).sum()
        stock = stock - X[:, t]
        money += (cost * np.maximum(stock, 0)).sum() / 24
    return sold / X[:, 24:].sum(), money

def rule(price):
    chance = np.clip(price * cost, 1e-9, 1 - 1e-9)       # the chance of a shortage
    return np.clip([normal.inv_cdf(1 - p) for p in chance], 0, 4)

spend = lambda z: (cost * sd(24) * z).sum()
for z in (1, 1.645, 2.33):
    low, high = 1e-7, 10
    for _ in range(50):                                  # turn the dial until the money is the same
        price = np.sqrt(low * high)
        low, high = (price, high) if spend(rule(price)) > spend(z) else (low, price)
    a, b = play(np.full(500, z)), play(rule(price))
    print(f"z = {z}: {a[0]:.1%} of the pieces with {a[1]:,.0f}   |   price {price:.4f}: {b[0]:.1%} with {b[1]:,.0f}")`, done: 'The rule wins at each budget, with a little less stock. These weeks were never used to choose anything.' },
    { task: 'The shopping list for spare parts. Always buy the piece with the largest help per dollar.', start: R`from math import exp, factorial

parts = {"Belt": (3, 1), "Motor": (1.5, 8), "Sensor": (0.6, 3)}       # on the way on average, price
stock = {name: 0 for name in parts}

def chance(k, m):                                        # Poisson: exactly k when m are expected
    return exp(-m) * m ** k / factorial(k)

def waiting(m, s):
    return m - s + sum((s - k) * chance(k, m) for k in range(s + 1))

def value(name):
    m, price = parts[name]
    more = 1 -                                            # chance that more than stock[name] are needed
    return more / price

spent = 0
while spent < 37:
    best = max(parts, key=value)
    gain = value(best)
    stock[best] += 1
    spent += parts[best][1]
    total = sum(waiting(parts[p][0], stock[p]) for p in parts)
    print(f"buy {best:7} {gain:.4f} per dollar   spent {spent:3}   waiting {total:.3f}")
print(stock)`, check: R`
assert stock == {"Belt": 7, "Motor": 3, "Sensor": 2}, f"Your list ends with {stock}. Take 1 minus the chances of 0, 1, ... up to stock[name]"
assert abs(total - .134) < .002`, hint: '<code>sum(chance(k, m) for k in range(stock[name] + 1))</code>: the chances of 0, 1, … up to the stock.', answer: R`from math import exp, factorial

parts = {"Belt": (3, 1), "Motor": (1.5, 8), "Sensor": (0.6, 3)}       # on the way on average, price
stock = {name: 0 for name in parts}

def chance(k, m):                                        # Poisson: exactly k when m are expected
    return exp(-m) * m ** k / factorial(k)

def waiting(m, s):
    return m - s + sum((s - k) * chance(k, m) for k in range(s + 1))

def value(name):
    m, price = parts[name]
    more = 1 - sum(chance(k, m) for k in range(stock[name] + 1))      # chance that more than stock[name] are needed
    return more / price

spent = 0
while spent < 37:
    best = max(parts, key=value)
    gain = value(best)
    stock[best] += 1
    spent += parts[best][1]
    total = sum(waiting(parts[p][0], stock[p]) for p in parts)
    print(f"buy {best:7} {gain:.4f} per dollar   spent {spent:3}   waiting {total:.3f}")
print(stock)`, done: 'The column "per dollar" falls from line to line. It is λ, and each line is the best plan for its money.' },
    { files: 1, task: 'How much do 500 real products cancel each other? Compare the total with the two extremes. If all were independent, you would add the variances.', start: R`import numpy as np
import pandas as pd

sales = pd.read_csv("weekly.csv").pivot(index="code", columns="week", values="units").fillna(0)
X = sales.loc[:, 1:48].values
sd = X.std(axis=1, ddof=1)

together = X.sum(axis=0).std(ddof=1)
no_help = sd.sum()                                       # correlation 1: nothing cancels
independent =                                            # correlation 0: the variances add up

C = np.corrcoef(X)
print(f"average correlation of two products: {(C.sum() - 500) / (500 * 499):.3f}")
print(f"independent: {independent / no_help:.1%},   real: {together / no_help:.1%},   no help: 100%")

for n in (2, 5, 20, 100, 500):                           # groups of random products
    rng, ratios = np.random.default_rng(1), []
    for _ in range(300):
        g = rng.choice(500, n, replace=False)
        ratios.append(X[g].sum(axis=0).std(ddof=1) / sd[g].sum())
    print(f"{n:3} products together: {np.mean(ratios):.0%} of the single deviations,  1/sqrt(n) = {1 / np.sqrt(n):.0%}")`, check: R`
assert abs(independent / no_help - .08405) < .0005, f"You have {independent / no_help:.3f}. Take the root of the sum of the squares"
assert abs(together / no_help - .2317) < .001`, hint: '<code>np.sqrt((sd ** 2).sum())</code>', answer: R`import numpy as np
import pandas as pd

sales = pd.read_csv("weekly.csv").pivot(index="code", columns="week", values="units").fillna(0)
X = sales.loc[:, 1:48].values
sd = X.std(axis=1, ddof=1)

together = X.sum(axis=0).std(ddof=1)
no_help = sd.sum()                                       # correlation 1: nothing cancels
independent = np.sqrt((sd ** 2).sum())                   # correlation 0: the variances add up

C = np.corrcoef(X)
print(f"average correlation of two products: {(C.sum() - 500) / (500 * 499):.3f}")
print(f"independent: {independent / no_help:.1%},   real: {together / no_help:.1%},   no help: 100%")

for n in (2, 5, 20, 100, 500):                           # groups of random products
    rng, ratios = np.random.default_rng(1), []
    for _ in range(300):
        g = rng.choice(500, n, replace=False)
        ratios.append(X[g].sum(axis=0).std(ddof=1) / sd[g].sum())
    print(f"{n:3} products together: {np.mean(ratios):.0%} of the single deviations,  1/sqrt(n) = {1 / np.sqrt(n):.0%}")`, done: 'The curve of the real shop stops falling long before 1/sqrt(n) does. What remains is the wave that all products have in common.' },
    { task: 'METRIC in ten lines. Fill in the delay (Little), and find the best division of 20 pieces.', start: R`from math import exp, factorial

N, rate, to_center, to_region, pieces = 5, 0.5, 6, 1, 20

def chance(k, m):                                        # Poisson: exactly k when m are expected
    return exp(-m) * m ** k / factorial(k)

def waiting(m, s):
    return m - s + sum((s - k) * chance(k, m) for k in range(s + 1))

def plan(center):
    calls = N * rate                                     # per week at the center
    delay =                                              # average time that a region waits for the center
    m = rate * (to_region + delay)                       # on the way to one region
    rest = pieces - center
    local = [rest // N + (i < rest % N) for i in range(N)]
    return sum(waiting(m, s) for s in local), delay

for center in range(pieces + 1):
    people, delay = plan(center)
    empty = 1 - sum(chance(k, N * rate * to_center) for k in range(center))
    print(f"center {center:2}: delay {delay:.2f} weeks, center empty {empty:4.0%}, people waiting {people:.2f}  " + "#" * round(people * 15))
best = min(range(pieces + 1), key=lambda c: plan(c)[0])
print("best:", best)`, check: R`
assert best == 15 and abs(plan(15)[0] - 1.267) < .002, f"Best center: {best} with {plan(best)[0]:.3f}. Little: average time = number that wait / calls per week"
assert abs(plan(0)[1] - 6) < 1e-9`, hint: 'Number of waiting calls at the center: <code>waiting(calls * to_center, center)</code>. Divide it by <code>calls</code>.', answer: R`from math import exp, factorial

N, rate, to_center, to_region, pieces = 5, 0.5, 6, 1, 20

def chance(k, m):                                        # Poisson: exactly k when m are expected
    return exp(-m) * m ** k / factorial(k)

def waiting(m, s):
    return m - s + sum((s - k) * chance(k, m) for k in range(s + 1))

def plan(center):
    calls = N * rate                                     # per week at the center
    delay = waiting(calls * to_center, center) / calls   # average time that a region waits for the center
    m = rate * (to_region + delay)                       # on the way to one region
    rest = pieces - center
    local = [rest // N + (i < rest % N) for i in range(N)]
    return sum(waiting(m, s) for s in local), delay

for center in range(pieces + 1):
    people, delay = plan(center)
    empty = 1 - sum(chance(k, N * rate * to_center) for k in range(center))
    print(f"center {center:2}: delay {delay:.2f} weeks, center empty {empty:4.0%}, people waiting {people:.2f}  " + "#" * round(people * 15))
best = min(range(pieces + 1), key=lambda c: plan(c)[0])
print("best:", best)`, done: 'Change pieces to 30 and look at the center again: it stays at 15, and the regions get the rest.' },
    { files: 1, task: 'Near or far, for each of the 500 products. Fill in the yearly cost of a product that lies in the center.', start: R`import numpy as np
import pandas as pd

sales = pd.read_csv("weekly.csv").pivot(index="code", columns="week", values="units").fillna(0)
cost = pd.read_csv("prices.csv").set_index("code")["price"].reindex(sales.index).values
X = sales.loc[:, 1:48].values
F = np.zeros((500, 49)); F[:, 4] = X[:, :4].mean(axis=1)
for t in range(4, 48):
    F[:, t + 1] = F[:, t] + 0.2 * (X[:, t] - F[:, t])
errors = np.array([X[:, t:t + 3].sum(axis=1) - 3 * F[:, t] for t in range(4, 46)])
sd = np.sqrt((errors ** 2).mean(axis=0))
year = X.sum(axis=1) * 52 / 48                           # pieces a year

def compare(extra, regions=4, holding=0.25, z=1.645):
    safety = holding * cost * z * sd                     # yearly cost of one common safety stock
    near = safety * np.sqrt(regions)
    far =                                                # one stock, but each piece costs "extra" more
    return near, far

for extra in (0.02, 0.05, 0.1, 0.2, 0.5):
    near, far = compare(extra)
    center = far < near
    print(f"{extra:.2f} per piece: near {near.sum():,.0f}  far {far.sum():,.0f}  best mixture {np.minimum(near, far).sum():,.0f}  "
          f"in the center: {center.sum()} products, {year[center].sum() / year.sum():.0%} of the pieces, "
          f"{(cost * sd)[center].sum() / (cost * sd).sum():.0%} of the stock")`, check: R`
near, far = compare(.1)
assert abs(far.sum() - 138638) < 5, f"All in the center: {far.sum():,.0f} instead of 138,638. Safety stock once, plus the extra cost of all pieces of a year"
assert (far < near).sum() == 126`, hint: '<code>safety + extra * year</code>', answer: R`import numpy as np
import pandas as pd

sales = pd.read_csv("weekly.csv").pivot(index="code", columns="week", values="units").fillna(0)
cost = pd.read_csv("prices.csv").set_index("code")["price"].reindex(sales.index).values
X = sales.loc[:, 1:48].values
F = np.zeros((500, 49)); F[:, 4] = X[:, :4].mean(axis=1)
for t in range(4, 48):
    F[:, t + 1] = F[:, t] + 0.2 * (X[:, t] - F[:, t])
errors = np.array([X[:, t:t + 3].sum(axis=1) - 3 * F[:, t] for t in range(4, 46)])
sd = np.sqrt((errors ** 2).mean(axis=0))
year = X.sum(axis=1) * 52 / 48                           # pieces a year

def compare(extra, regions=4, holding=0.25, z=1.645):
    safety = holding * cost * z * sd                     # yearly cost of one common safety stock
    near = safety * np.sqrt(regions)
    far = safety + extra * year                          # one stock, but each piece costs "extra" more
    return near, far

for extra in (0.02, 0.05, 0.1, 0.2, 0.5):
    near, far = compare(extra)
    center = far < near
    print(f"{extra:.2f} per piece: near {near.sum():,.0f}  far {far.sum():,.0f}  best mixture {np.minimum(near, far).sum():,.0f}  "
          f"in the center: {center.sum()} products, {year[center].sum() / year.sum():.0%} of the pieces, "
          f"{(cost * sd)[center].sum() / (cost * sd).sum():.0%} of the stock")`, done: 'The number of products moves a lot with the price of distance. The pieces hardly move. So start with the products that nobody would miss.' },
    { wait: 60, task: 'Check the famous approximation. Call number j gets the piece that was ordered by call number j minus S₀. Write when a piece leaves the center.', start: R`import numpy as np
rng = np.random.default_rng(1)

N, rate, to_center, to_region = 5, 0.5, 6, 1
weeks = 100_000
calls = np.cumsum(rng.exponential(1 / (N * rate), int(N * rate * weeks)))       # times of all calls
region = rng.integers(0, N, len(calls))                                       # who calls

def simulate(center, local):
    ordered = np.concatenate([np.full(center, -99.0), calls])[:len(calls)]      # when the piece for call j was ordered
    leaves = np.maximum(calls,                    )      # not before the call, and not before the piece is there
    arrives = leaves + to_region
    wait = 0
    for r in range(N):
        t, a = calls[region == r], arrives[region == r]
        if local: t, a = t[local:], a[:-local]           # in the region it is the same: customer j gets piece j - S
        wait += np.maximum(0, a - t).sum()
    return wait / weeks                                  # Little: people waiting on average

for center, local, metric in ((0, 4, 2.618), (5, 3, 2.066), (10, 2, 1.466), (15, 1, 1.267), (20, 0, 2.712)):
    print(f"center {center:2}, {local} in each region: {simulate(center, local):.2f} people wait.  METRIC says {metric:.2f}")`, check: R`
a, b = simulate(15, 1), simulate(0, 4)
assert 1.3 < a < 1.55, f"With 15 in the center: {a:.2f}. A piece is there to_center weeks after it was ordered"
assert 2.4 < b < 2.85`, hint: '<code>ordered + to_center</code>', answer: R`import numpy as np
rng = np.random.default_rng(1)

N, rate, to_center, to_region = 5, 0.5, 6, 1
weeks = 100_000
calls = np.cumsum(rng.exponential(1 / (N * rate), int(N * rate * weeks)))       # times of all calls
region = rng.integers(0, N, len(calls))                                       # who calls

def simulate(center, local):
    ordered = np.concatenate([np.full(center, -99.0), calls])[:len(calls)]      # when the piece for call j was ordered
    leaves = np.maximum(calls, ordered + to_center)      # not before the call, and not before the piece is there
    arrives = leaves + to_region
    wait = 0
    for r in range(N):
        t, a = calls[region == r], arrives[region == r]
        if local: t, a = t[local:], a[:-local]           # in the region it is the same: customer j gets piece j - S
        wait += np.maximum(0, a - t).sum()
    return wait / weeks                                  # Little: people waiting on average

for center, local, metric in ((0, 4, 2.618), (5, 3, 2.066), (10, 2, 1.466), (15, 1, 1.267), (20, 0, 2.712)):
    print(f"center {center:2}, {local} in each region: {simulate(center, local):.2f} people wait.  METRIC says {metric:.2f}")`, done: 'The approximation is too optimistic in the middle, and exact at both ends. The order of the plans is right.' }],
  drills: [
    /* Part 1: 0-4 */
    { s: 'The chance of a shortage', make: r => { const c1 = r.int(1, 12), k = r.pick([2, 3, 4, 5, 6, 8, 1.5, 2.5]), p = r.int(1, 10) / 2; return { q: `In the best plan (counting pieces), a product that costs ${c1} is short in ${fmt(p, 1)}% of the weeks. How often is a product short that costs ${fmt(c1 * k, 1)}, in percent?`, num: p * k, tol: .05, hint: 'The chance of a shortage is proportional to the cost of a piece.', steps: [`$${plain(p, 1)} \\cdot \\frac{${plain(c1 * k, 1)}}{${c1}} = ${plain(p * k, 2)}\\%$`] }; } },
    { s: 'Read the price', make: r => { const l = r.int(5, 90) / 10000, c = r.int(1, 60); return { q: `The price of money is λ = ${fmt(l, 4)}. A piece costs ${c}. How often should it be available (chance of no shortage), in percent?`, num: 100 * (1 - l * c), tol: .06, hint: 'First the chance of a shortage: λ · c.', steps: [`$${plain(l, 4)} \\cdot ${c} = ${plain(l * c, 4)}$`, `$1 - ${plain(l * c, 4)}$, so ${fmt(100 * (1 - l * c), 2)}%`] }; } },
    { s: 'Money in safety stock', make: r => { const P = [0, 1, 2].map(() => [r.int(1, 40), r.int(2, 30) * 5, r.int(8, 28) / 10]), t = sum(P.map(p => p[0] * p[1] * p[2])); return { q: `Three products have the costs ${P.map(p => p[0]).join(', ')}, the deviations σ = ${P.map(p => p[1]).join(', ')} and the levels z = ${P.map(p => fmt(p[2], 1)).join(', ')}. How much money lies in their safety stocks?`, num: t, tol: .6, hint: 'For each product: cost · σ · z.', steps: [P.map(p => `$${p[0]} \\cdot ${p[1]} \\cdot ${plain(p[2], 1)} = ${plain(p[0] * p[1] * p[2], 1)}$`).join(', '), `Together ${fmt(t, 1)}`] }; } },
    { s: 'Missing pieces', make: r => { const T = [[.5, .1978], [1, .0833], [1.28, .0475], [1.5, .0293], [1.645, .0209], [2, .0085], [2.33, .0034]], a = r.int(0, 3), b = r.int(a + 1, 6), s1 = r.int(4, 40) * 5, s2 = r.int(4, 40) * 5; return { q: `Product A has σ = ${s1} and z = ${T[a][0]}. Product B has σ = ${s2} and z = ${T[b][0]}. The loss function is L(${T[a][0]}) = ${T[a][1]} and L(${T[b][0]}) = ${T[b][1]}. How many pieces are missing per week, together?`, num: s1 * T[a][1] + s2 * T[b][1], tol: .02, hint: 'σ · L(z) for each product.', steps: [`$${s1} \\cdot ${T[a][1]} + ${s2} \\cdot ${T[b][1]} = ${plain(s1 * T[a][1] + s2 * T[b][1], 3)}$`] }; } },
    { s: 'Different harm', make: r => { const l = r.int(1, 12) / 100, c = r.int(2, 60), h = r.pick([2, 4, 5, 8, 10, 20, 25]) * (c > 30 ? 2 : 1); return { q: `λ = ${fmt(l, 2)}. A piece costs ${c}, and a missing piece does a harm of ${h}. What is the best chance of a shortage, in percent? (If the formula gives more than 100, answer 100.)`, num: Math.min(100, 100 * l * c / h), tol: .06, hint: 'λ · cost / harm.', steps: [`$${plain(l, 2)} \\cdot ${c} / ${h} = ${plain(l * c / h, 4)}$`, `So ${fmt(Math.min(100, 100 * l * c / h), 2)}%`] }; } },
    /* Part 2: 5-9 */
    { s: 'How much better?', make: r => { const a = r.int(700, 930) / 10, b = a + r.int(8, 60) / 10; return { q: `The old rule delivers ${fmt(a, 1)}% of the pieces at once, the new one ${fmt(b, 1)}%. By how many percent do the <b>missing</b> pieces fall?`, num: 100 * (b - a) / (100 - a), tol: .1, hint: 'First the missing shares: 100 minus each number.', steps: [`Missing: ${fmt(100 - a, 1)}% and ${fmt(100 - b, 1)}%`, `$1 - \\frac{${plain(100 - b, 1)}}{${plain(100 - a, 1)}} = ${plain(100 * (b - a) / (100 - a), 1)}\\%$`] }; } },
    { s: 'The price of one percent', make: r => { const m1 = r.int(20, 160), dm = r.int(5, 60), f1 = r.int(700, 900) / 10, df = r.int(5, 50) / 10; return { q: `Two plans on the curve: ${m1} thousand for ${fmt(f1, 1)}%, and ${m1 + dm} thousand for ${fmt(f1 + df, 1)}%. How many thousand does one more percent of service cost between them?`, num: dm / df, tol: .02 * dm / df, hint: 'Difference in money, divided by difference in service.', steps: [`$${dm} / ${plain(df, 1)} = ${plain(dm / df, 2)}$`] }; } },
    { s: 'Same service, less money', make: r => { const M = r.int(30, 400), z1 = r.int(12, 26) / 10, z2 = r.int(8, Math.round(z1 * 10) - 2) / 10, h = r.int(12, 30); return { q: `The safety stock with the same z = ${fmt(z1, 1)} for all costs ${M} thousand. The price rule gives the same service for the money of z = ${fmt(z2, 1)}. Holding costs ${h}% a year. How many thousand do you save per year?`, num: M * (1 - z2 / z1) * h / 100, tol: .03 + .005 * M * (1 - z2 / z1) * h / 100, hint: 'The money in safety stock is proportional to z.', steps: [`Less stock: $${M} \\cdot (1 - \\frac{${plain(z2, 1)}}{${plain(z1, 1)}}) = ${plain(M * (1 - z2 / z1), 2)}$`, `$\\cdot\\ ${plain(h / 100, 2)} = ${plain(M * (1 - z2 / z1) * h / 100, 2)}$`] }; } },
    { s: 'Classes by the right number', make: r => { const P = [0, 1].map(() => { const h = r.int(1, 20), Q = r.int(2, 20) * 10; return [r.int(1, 30), r.int(2, 40) * 50, h, Q]; }), v = P.map(p => p[0] * p[1] / (p[2] * p[3])); return { q: `Sort by b·D/(h·Q). Product A: b = ${P[0][0]}, D = ${P[0][1]}, h = ${P[0][2]}, Q = ${P[0][3]}. Product B: b = ${P[1][0]}, D = ${P[1][1]}, h = ${P[1][2]}, Q = ${P[1][3]}. How large is the number of the product that deserves the higher service level?`, num: Math.max(...v), tol: .02 * Math.max(...v), hint: 'Calculate both and take the larger one.', steps: [`A: ${fmt(v[0], 2)}, B: ${fmt(v[1], 2)}`] }; } },
    { s: 'Weeks and years', make: r => { const p = r.int(2, 30) / 2, n = r.pick([26, 52, 104]); return { q: `A product is ordered every week and is short in ${fmt(p, 1)}% of the weeks. In how many of the next ${n} weeks do you expect a shortage?`, num: p / 100 * n, tol: .05, hint: 'Chance times number of weeks.', steps: [`$${plain(p / 100, 3)} \\cdot ${n} = ${plain(p / 100 * n, 2)}$`] }; } },
    /* Part 3: 10-14 */
    { s: 'More than s', make: r => { const m = r.int(2, 30) / 10, s = r.int(0, 3); return { q: `On average ${fmt(m, 1)} pieces are on their way (Poisson). You own ${s}. What is the chance that one more piece would help, so that more than ${s} are on their way, in percent?`, num: 100 * over(m, s), tol: .15, hint: `$1 - e^{-m}(1 + m + \\frac{m^2}{2} + \\ldots)$, with ${s + 1} ${s ? 'terms' : 'term'} in the brackets.`, steps: [`$e^{-${plain(m, 1)}} = ${plain(Math.exp(-m), 4)}$`, `Chance of 0 to ${s}: ${fmt(1 - over(m, s), 4)}`, `More: ${fmt(100 * over(m, s), 2)}%`] }; } },
    { s: 'People who wait', make: r => { const m = r.int(3, 30) / 10, s = r.int(1, 3), S = Array.from({ length: s }, (_, i) => i); return { q: `On average ${fmt(m, 1)} pieces are on their way (Poisson), and you own ${s}. How many people wait on average? (Start with ${fmt(m, 1)} and subtract the help of each piece.)`, num: wait(m, s), tol: .006, hint: 'waiting(s + 1) = waiting(s) − P(X > s).', steps: S.map(i => `Piece ${i + 1} helps by ${fmt(over(m, i), 4)}: ${fmt(wait(m, i + 1), 4)} wait`) }; } },
    { s: 'Per dollar', make: r => { const P = [0, 1, 2].map(() => [r.int(5, 98) / 100, r.int(1, 60)]), v = P.map(p => p[0] / p[1]), i = v.indexOf(Math.max(...v)); return { q: `One more piece of A, B or C helps with the chance ${P.map(p => fmt(p[0], 2)).join(', ')} and costs ${P.map(p => p[1]).join(', ')}. You buy the best one. How large is its help per 100 dollars?`, num: 100 * v[i], tol: .006 + .01 * 100 * v[i], hint: 'Chance / price for each. Take the largest.', steps: [`Per 100 dollars: ${v.map(x => fmt(100 * x, 2)).join(', ')}`, `So buy ${'ABC'[i]}`] }; } },
    { s: 'Machines that run', make: r => { const n = r.int(4, 40) * 5, W = [0, 1, 2].map(() => r.int(2, 90) / 100), t = sum(W); return { q: `A factory has ${n} machines. On average ${W.map(x => fmt(x, 2)).join(', ')} machines wait for a belt, a motor and a sensor. How many percent of the machines run?`, num: 100 * (1 - t / n), tol: .02, hint: 'Add the waiting machines.', steps: [`${fmt(t, 2)} machines wait`, `$1 - \\frac{${plain(t, 2)}}{${n}} = ${plain(100 * (1 - t / n), 3)}\\%$`] }; } },
    { s: 'On the way', make: r => { const y = r.int(2, 60), L = r.int(2, 30); return { q: `A part is used ${y} times a year (52 weeks), and the supplier needs ${L} weeks. You order one new piece for each used one. How many pieces are on their way on average?`, num: y * L / 52, tol: .012, hint: 'Little: number = rate · time, with both in weeks.', steps: [`$\\frac{${y}}{52} \\cdot ${L} = ${plain(y * L / 52, 3)}$`] }; } },
    /* Part 4: 15-19 */
    { s: 'n equal regions', make: r => { const n = r.pick([2, 3, 4, 5, 6, 8, 9, 10, 12, 16, 20, 25]), s = r.int(4, 90) * 5; return { q: `${n} independent regions have a safety stock of ${s} pieces each. How many pieces does one common stock need for the same z?`, num: s * root(n), tol: .5, hint: 'Variances add up, so the deviation grows with √n.', steps: [`$${s} \\cdot \\sqrt{${n}} = ${plain(s * root(n), 1)}$`] }; } },
    { s: 'Pooling with a common wave', make: r => { const n = r.pick([2, 3, 4, 5, 6, 8, 10]), p = r.int(1, 9) / 10; return { q: `${n} equal regions have a correlation of ${fmt(p, 1)} between each two. How many percent of the safety stock does the common place save?`, num: 100 * (1 - root((1 + (n - 1) * p) / n)), tol: .15, hint: '$1 - \\sqrt{\\frac{1 + (n - 1)\\rho}{n}}$', steps: [`$\\sqrt{\\frac{1 + ${n - 1} \\cdot ${plain(p, 1)}}{${n}}} = ${plain(root((1 + (n - 1) * p) / n), 4)}$`, `Saved: ${fmt(100 * (1 - root((1 + (n - 1) * p) / n)), 1)}%`] }; } },
    { s: 'The limit of pooling', make: r => { const p = r.int(1, 90) / 100, S = r.int(10, 90) * 100; return { q: `Very many equal regions with a correlation of ${fmt(p, 2)} hold ${fmt(S)} pieces of safety stock together. Below which number can you never come, however many regions you pool?`, num: S * root(p), tol: 1 + .002 * S * root(p), hint: 'For very large n, the ratio goes to √ρ.', steps: [`$${S} \\cdot \\sqrt{${plain(p, 2)}} = ${plain(S * root(p), 1)}$`] }; } },
    { s: 'Two different regions', make: r => { const a = r.int(2, 40) * 5, b = r.int(2, 40) * 5, p = r.pick([-.5, -.3, -.2, .1, .2, .3, .5, .6, .8]); return { q: `North has σ = ${a}, south has σ = ${b}, and their correlation is ${fmt(p, 1)}. What is the deviation of the sum?`, num: together([a, b], p), tol: .15, hint: '$\\sqrt{\\sigma_1^2 + \\sigma_2^2 + 2\\rho\\,\\sigma_1 \\sigma_2}$', steps: [`$${a * a} + ${b * b} + 2 \\cdot (${plain(p, 1)}) \\cdot ${a} \\cdot ${b} = ${plain(together([a, b], p) ** 2, 1)}$`, `Root: ${fmt(together([a, b], p), 2)}`] }; } },
    { s: 'Does the late step pay?', make: r => { const n = r.pick([4, 9, 16, 25]), s = r.int(4, 40) * 25, h = r.int(1, 15), e = r.int(1, 30) / 100, D = r.int(4, 60) * 1000; return { q: `A product has ${n} versions with a safety stock of ${s} pieces each. Holding costs ${h} a year per piece. With one neutral stock (independent versions), you need less, but the late step costs ${fmt(e, 2)} more for each of the ${fmt(D)} pieces a year. How much do you win per year? (Negative: you lose.)`, num: h * s * (n - root(n)) - e * D, tol: 1, hint: `Safety stock falls from ${n} · ${s} to √${n} · ${s}.`, steps: [`Less stock: ${fmt(s * (n - root(n)))} pieces, worth ${fmt(h * s * (n - root(n)))} a year`, `Late step: ${fmt(e * D, 1)}`, `Difference: ${fmt(h * s * (n - root(n)) - e * D, 1)}`] }; } },
    /* Part 5: 20-23 */
    { s: 'What the center has on its way', make: r => { const n = r.int(3, 12), l = r.int(1, 20) / 10, T = r.int(2, 12); return { q: `${n} regions each need ${fmt(l, 1)} pieces a week. The center orders one new piece for each piece that it sends, and the factory needs ${T} weeks. How many pieces are on their way to the center on average?`, num: n * l * T, tol: .05, hint: 'All regions together, times the weeks.', steps: [`$${n} \\cdot ${plain(l, 1)} \\cdot ${T} = ${plain(n * l * T, 1)}$`] }; } },
    { s: 'The delay', make: r => { const n = r.int(3, 10), l = r.int(2, 20) / 10, w = r.int(1, 90) / 10; return { q: `${n} regions each call the center ${fmt(l, 1)} times a week. On average ${fmt(w, 1)} calls wait there. How many weeks does a call wait on average?`, num: w / (n * l), tol: .006 + .005 * w / (n * l), hint: 'Little: time = number / rate. The rate is that of all regions together.', steps: [`$${plain(w, 1)} / ${plain(n * l, 1)} = ${plain(w / (n * l), 3)}$`] }; } },
    { s: 'On the way to a region', make: r => { const l = r.int(1, 30) / 10, T = r.int(1, 4), n = r.int(3, 9), w = r.int(1, 80) / 10; return { q: `${n} regions each need ${fmt(l, 1)} pieces a week. At the center, ${fmt(w, 1)} calls wait on average. The way from the center takes ${T} week${T > 1 ? 's' : ''}. How many pieces are on their way to <b>one</b> region on average (waiting time at the center included)?`, num: l * T + w / n, tol: .02, hint: 'First the delay, w / (n · rate). Then rate · (way + delay).', steps: [`Delay: $${plain(w, 1)} / ${plain(n * l, 1)} = ${plain(w / (n * l), 3)}$ weeks`, `$${plain(l, 1)} \\cdot (${T} + ${plain(w / (n * l), 3)}) = ${plain(l * T + w / n, 3)}$`] }; } },
    { s: 'A small network', make: r => { const l = r.pick([.1, .2, .3, .4, .5]), n = r.int(2, 5), T0 = r.int(1, 4), T = r.int(1, 2), m = n * l * T0, b = wait(m, 1), M = l * T + b / n; return { q: `${n} regions each need ${fmt(l, 1)} pieces a week. The factory needs ${T0} week${T0 > 1 ? 's' : ''}, the way to a region ${T}. The center has <b>one</b> piece, and each region has one. How many people wait in all regions together (METRIC)? You need $\\text{waiting}_m(1) = m - 1 + e^{-m}$.`, num: n * (M - 1 + Math.exp(-M)), tol: .012, hint: 'Center: m = n · rate · weeks. Then each region: m = rate · way + (waiting at the center) / n.', steps: [`Center: m = ${fmt(m, 2)}, waiting ${fmt(b, 4)}`, `Region: m = ${fmt(M, 4)}, waiting ${fmt(M - 1 + Math.exp(-M), 4)}`, `All ${n}: ${fmt(n * (M - 1 + Math.exp(-M)), 3)}`] }; } },
    /* Part 6: 24-27 */
    { s: 'The price of being near', make: r => { const h = r.int(15, 35), c = r.int(1, 80), S = r.int(2, 60) * 5, n = r.pick([4, 9, 16]); return { q: `A piece costs ${c}, holding costs ${h}% a year. One central safety stock would be ${S} pieces. How much more per year does it cost to put the product into ${n} equal, independent regions?`, num: h / 100 * c * S * (root(n) - 1), tol: .01 * h / 100 * c * S * (root(n) - 1) + .02, hint: `The regions need √${n} times as much.`, steps: [`More pieces: $${S} \\cdot (${root(n)} - 1) = ${S * (root(n) - 1)}$`, `$${plain(h / 100, 2)} \\cdot ${c} \\cdot ${S * (root(n) - 1)} = ${plain(h / 100 * c * S * (root(n) - 1), 1)}$`] }; } },
    { s: 'The limit in distance', make: r => { const h = r.int(15, 35), c = r.int(1, 80), S = r.int(2, 60) * 5, n = r.pick([4, 9, 16]), D = r.int(2, 90) * 100, v = h / 100 * c * S * (root(n) - 1) / D; return { q: `A product sells ${fmt(D)} pieces a year and costs ${c} per piece. Holding costs ${h}% a year. The central safety stock would be ${S} pieces, and ${n} independent regions would need √${n} times as much. From which extra cost per piece is it better to lie in the regions?`, num: v, tol: .006 + .01 * v, hint: 'The extra stock per year, divided by the pieces per year.', steps: [`Extra stock: ${fmt(v * D, 1)} a year`, `$${plain(v * D, 1)} / ${D} = ${plain(v, 3)}$`] }; } },
    { s: 'Sort three products', make: r => { const P = [0, 1, 2].map(() => [r.int(1, 60) * 20, r.int(1, 40) * 50]), t = r.int(5, 40) / 100, c = P.map(([a, D]) => Math.min(a, t * D)); return { q: `Lying in the regions costs more stock: ${P.map(p => p[0]).join(', ')} a year for the products A, B and C. Lying in the center costs ${fmt(t, 2)} more per piece, and they sell ${P.map(p => p[1]).join(', ')} pieces a year. How much do you pay on top if each product lies where it is cheaper?`, num: sum(c), tol: .5, hint: 'For each product, take the smaller of the two costs.', steps: P.map(([a, D], i) => `${'ABC'[i]}: ${a} or ${fmt(t * D, 1)}, so ${a < t * D ? 'near' : 'center'}`).concat(`Together ${fmt(sum(c), 1)}`) }; } },
    { s: 'A trip between neighbors', make: r => { const m = r.int(20, 150), t = r.int(3, 40), q = r.int(5, 60); return { q: `Shop A has no piece left and a customer who would bring ${m} of profit. Shop B has one piece, and sells it itself with the chance ${q}% before the next delivery, for the same profit. The trip costs ${t}. How much does the company win on average if B sends the piece? (Negative: it loses. A piece that is not sold is worth nothing.)`, num: m * (1 - q / 100) - t, tol: .1, hint: 'What A wins for sure, minus what B gives up on average, minus the trip.', steps: [`$${m} - ${plain(q / 100, 2)} \\cdot ${m} - ${t} = ${plain(m * (1 - q / 100) - t, 1)}$`] }; } },
    /* Part 7: 28-31 */
    { s: 'The price of a wish', make: r => { const Z = [[80, .84], [85, 1.04], [90, 1.28], [95, 1.645], [97, 1.88], [99, 2.33], [99.9, 3.09]], a = r.int(0, 4), b = r.int(a + 1, 6), c = r.int(1, 90), s = r.int(1, 40) * 5; return { q: `A manager wants to raise a product from ${Z[a][0]}% (z = ${Z[a][1]}) to ${Z[b][0]}% (z = ${Z[b][1]}). A piece costs ${c}, and σ = ${s}. How much more money lies on the shelf?`, num: c * s * (Z[b][1] - Z[a][1]), tol: .5 + .002 * c * s, hint: 'cost · σ · change of z', steps: [`$${c} \\cdot ${s} \\cdot (${Z[b][1]} - ${Z[a][1]}) = ${plain(c * s * (Z[b][1] - Z[a][1]), 1)}$`] }; } },
    { s: 'What else could the money do?', make: r => { const c = r.int(5, 90), s = r.int(2, 30) * 5, d = r.int(3, 15) / 10, k = r.pick([.5, 1, 2, 4, 5]); return { q: `You raise the z of a product by ${fmt(d, 1)}. A piece costs ${c}, and σ = ${s}. How many pieces for ${fmt(k, 2)} could you put on the shelf instead?`, num: c * s * d / k, tol: .5, hint: 'First the money: cost · σ · change of z.', steps: [`Money: ${fmt(c * s * d, 1)}`, `$${plain(c * s * d, 1)} / ${plain(k, 2)} = ${plain(c * s * d / k, 1)}$`] }; } },
    { s: 'Off the shelf', make: r => { const l = r.int(4, 90) / 1000; return { q: `λ = ${fmt(l, 3)}. From which cost of a piece does the rule say "no safety stock"? (z = 0 means a shortage in 50% of the cases.)`, num: .5 / l, tol: .01 * .5 / l, hint: 'λ · c = 0.5', steps: [`$0.5 / ${plain(l, 3)} = ${plain(.5 / l, 2)}$`] }; } },
    { s: 'More for the board', make: r => { const m = r.int(3, 40) * 5, a = r.int(780, 900) / 10, d = r.int(10, 50) / 10, S = r.int(2, 30), g = r.int(20, 50), h = r.int(15, 30); return { q: `The board pays ${m} thousand more for stock, and service rises from ${fmt(a, 1)}% to ${fmt(a + d, 1)}%. The company sells ${S} million a year, and earns ${g}% on what is sold. Missing pieces are lost. Holding costs ${h}% a year. How many thousand does this bring per year? (Negative: it loses.)`, num: S * 1000 * d / 100 * g / 100 - m * h / 100, tol: .5, hint: `More sales: ${fmt(d, 1)}% of ${S} million. Take the profit on them, minus the holding cost.`, steps: [`More profit: $${S * 1000} \\cdot ${plain(d / 100, 3)} \\cdot ${plain(g / 100, 2)} = ${plain(S * 1000 * d / 100 * g / 100, 1)}$`, `Holding: ${fmt(m * h / 100, 1)}`, `Together ${fmt(S * 1000 * d / 100 * g / 100 - m * h / 100, 1)}`] }; } }],
  quiz: [
    { q: 'All products count the same per piece, and one budget must do for all. What is the same for all in the best plan?', opts: [['The help of the last dollar', 'This is λ. The service levels are different.'], ['The service level', 'Only if you count money and not pieces.'], ['The safety stock', 'It depends on σ and on the cost.']] },
    { q: 'λ = 0.004, and a piece costs 25. What is the best chance of a shortage, in percent?', num: 10, tol: .05, hint: 'λ · c', why: '0.004 · 25 = 0.10' },
    { q: 'When is "the same z for all" the best rule?', opts: [['When you want to deliver as much value as possible', 'Then a missing piece weighs as much as it costs, and the cost cancels out.'], ['Always, because it is fair', 'Fair to products is not fair to customers.'], ['When all products sell the same', 'Sales do not appear in the rule.']] },
    { q: 'What does the slope of the exchange curve tell the board?', opts: [['What one more percent of service costs', 'And it rises, the closer you are to 100%.'], ['How good the forecast is', 'A better forecast moves the whole curve.'], ['Which products are class A', 'The curve contains all of them.']] },
    { q: 'On average 2 pieces are on their way (Poisson). You own 1. What is the chance that a second one helps, in percent?', num: 59.4, tol: .3, hint: '$1 - e^{-2}(1 + 2)$', why: '1 − 0.1353 · 3 = 0.594' },
    { q: 'Why may you buy spare parts one after the other, always the best per dollar?', opts: [['Each next piece of a part helps less than the one before', 'So nothing good hides behind something bad.'], ['Parts are cheap', 'It works for engines, too.'], ['Greedy rules are always right', 'Think of the nearest neighbor in R7.']] },
    { q: 'Nine independent regions have a safety stock of 60 each. How much does one common stock need?', num: 180, tol: .5, hint: '60 · √9', why: 'Together they have 540 now.' },
    { q: 'The correlation between regions is 0.36. How much of the safety stock remains at least, however many regions you pool, in percent?', num: 60, tol: .3, hint: '√ρ', why: '√0.36 = 0.6. What all have in common cannot be averaged away.' },
    { q: 'Why did 500 real products vary almost three times as much in total as independent ones?', opts: [['A small common wave runs through all pairs', 'Average correlation 0.03, but almost 250,000 pairs.'], ['The data had mistakes', 'Seasons and holidays are real.'], ['The products are very similar', 'Two random ones hardly have anything in common.']] },
    { q: 'What is postponement?', opts: [['Make the versions different as late as possible', 'Until then, one common stock serves all.'], ['Deliver later', 'The customer gets it at the same time or sooner.'], ['Order later from the supplier', 'It is about the product, not about the order.']] },
    { q: 'In the best plan, the center is empty half of the time. What do you do?', opts: [['Leave it, and measure how many customers wait', 'The center only has to keep the delay short.'], ['Raise its service level to 95%', 'This takes pieces away from the shelves near the customers.'], ['Close it', 'Then each region waits 6 weeks for the factory.']] },
    { q: 'Which product should stay in the center?', opts: [['Slow, expensive and jumpy', 'Its safety stock would be needed several times, and few pieces travel.'], ['Fast, cheap and even', 'It belongs near the customer.'], ['The product with the highest sales in money', 'Sales in money mix price and pieces.']] },
    { q: 'What do you show to the board?', opts: [['One curve, and the question which point they want', 'Then λ sets all 500 levels.'], ['500 service levels', 'Nobody can discuss them.'], ['λ = 0.0163', 'This is for you. They need money and service.']] }],
  handoff: ['r13', 'Today a price solved a problem with 500 products in one line, although no computer could test all plans. In R13 this becomes a method: you take away the rule that makes a problem hard, give it a price, and learn how far any plan is from the best one. Then you attack the problems that were too big for R4, R6 and R7.'],
  figs: {
    dial(b) { figure(b, 'The same money, two rules', 'Pieces that are missing per week. Move the money.'); const P = [['Candle', 1, 100, 'hot'], ['Lamp', 8, 40, 'teal'], ['Chair', 40, 10, 'navy']]; let ze = 1.645, m = 'p'; const say = el('<p class="say" role="status"></p>'), host = el('<div></div>'), M = z => sum(P.map((p, i) => p[1] * p[2] * z[i])), solve = B => { let a = 1e-7, h = 1 / 40.001; for (let i = 0; i < 60; i++) { const l = root(a * h); M(P.map(p => inv(1 - l * p[1]))) > B ? a = l : h = l; } return h; }, go = () => { const B = 820 * ze, l = solve(B), z = P.map(p => m === 'p' ? inv(1 - l * p[1]) : ze), S = P.map((p, i) => p[2] * loss(z[i])); host.innerHTML = P.map((p, i) => `<div style="display:grid;grid-template-columns:64px 1fr 1fr;align-items:center;gap:12px;margin:12px 0"><span>${p[0]}<br><small>costs ${p[1]}</small></span><div><i style="display:block;height:16px;border-radius:5px;width:${Math.max(1, Math.min(100, p[1] * p[2] * z[i] / 9))}%;background:var(--${p[3]})"></i><small>${fmt(p[1] * p[2] * z[i])} on the shelf</small></div><div><i style="display:block;height:16px;border-radius:5px;width:${Math.max(1, Math.min(100, S[i] * 11))}%;background:var(--${p[3]});opacity:.55"></i><small>${fmt(S[i], 2)} missing, chance ${pc(1 - cdf(z[i]), 1)}</small></div></div>`).join(''); say.innerHTML = `Money ${fmt(B)}: together <b>${fmt(sum(S), 2)} pieces</b> are missing per week. ${m === 'p' ? `λ = ${fmt(l, 4)}, and each chance is λ · cost.` : 'Everybody has the same chance, and the candles pay for it.'}`; }; b.append(host, say); controls(b, seg('Rule', [['p', 'One price'], ['s', 'Same for all']], m, v => { m = v; go(); }), range('Money', { min: .7, max: 2.4, step: .005, value: ze, show: v => fmt(820 * v) }, v => { ze = v; go(); })); go(); },
    curve(b) { figure(b, 'All good plans of the shop', '500 products, weeks 25 to 48. Each point is a plan that was really played.'); const T = [[.4, 59.6, 61.4, 59.8, 68.3, .154], [.6, 72.3, 65.9, 72, 73, .104], [.8, 85.4, 69.9, 84.8, 76.5, .0718], [1, 98.9, 73.3, 98.3, 78.9, .0513], [1.2, 112.9, 76.1, 112.4, 80.7, .0372], [1.4, 127.1, 78.4, 126.7, 82.2, .0262], [1.6, 141.6, 80.4, 141.2, 83.5, .0178], [1.8, 156.4, 82.2, 155.9, 84.8, .0117], [2, 171.2, 83.7, 170.8, 86, .00744], [2.2, 186.3, 85.2, 185.8, 87.2, .00454], [2.4, 201.5, 86.5, 201, 88.1, .00269], [2.6, 216.7, 87.7, 216.2, 89, .00155], [2.8, 232.1, 88.8, 231.5, 89.8, .000853], [3, 247.5, 89.8, 247, 90.6, .000453]]; let k = 6; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 320, w => { const F = frame(w, 320, [50, 255, [50, 100, 150, 200, 250], 'stock, thousand £'], [60, 95, [60, 70, 80, 90], '% at once'], 40), L = (i, j, c) => `<path d="M${T.map(t => F.X(t[i]).toFixed(1) + ' ' + F.Y(t[j]).toFixed(1)).join('L')}" fill="none" stroke="var(--${c})" stroke-width="3"/>` + T.map(t => `<circle cx="${F.X(t[i])}" cy="${F.Y(t[j])}" r="3.500" fill="var(--${c})"/>`).join(''), t = T[k]; return F.grid + `<path d="M${F.X(t[3])} ${F.Y(60)}V${F.Y(t[4])}" stroke="var(--ink)" stroke-dasharray="3 4"/>` + L(1, 2, 'hot') + L(3, 4, 'teal') + `<circle data-k="p" cx="${F.X(t[3])}" cy="${F.Y(t[4])}" r="8" fill="var(--teal)"/><circle data-k="q" cx="${F.X(t[1])}" cy="${F.Y(t[2])}" r="8" fill="var(--hot)"/>`; }, 'Two rising curves that become flatter. The price rule always lies above the rule with the same level for all'), go = () => { draw(); const t = T[k], u = T[k + 1], q = u && (u[3] - t[3]) / (u[4] - t[4]), c = [1, 5, 20].map(x => Math.min(.5, t[5] * x)); say.innerHTML = `With ${fmt(t[3])} thousand pounds: <b>${fmt(t[4], 1)}%</b> with one price, ${fmt(t[2], 1)}% with the same level for all. ${q ? `The next percent costs about <b>${fmt(q)} thousand</b>. ` : ''}Pieces for £1, £5 and £20 are short in ${c.map(x => pc(x, x < .1 ? 1 : 0)).join(', ')} of the cases.`; }; b.append(legend([['One price for all', 'var(--teal)'], ['Same level for all', 'var(--hot)']]), say); controls(b, range('Turn the dial', { min: 0, max: 13, step: 1, value: k, show: v => fmt(T[v][3]) + 'k' }, v => { k = v; go(); })); go(); },
    buy(b) { figure(b, 'Shopping for a workshop', 'Bars: how much shorter the queue becomes per dollar, if you buy one more.'); const L = buy(16), C = ['teal', 'navy', 'blue']; let k = 0; const say = el('<p class="say" role="status"></p>'), host = el('<div></div>'), draw = () => { const [s, cost] = L[k], g = PARTS.map(([, l, c], i) => over(l, s[i]) / c), mx = Math.max(...g); host.innerHTML = PARTS.map((p, i) => `<div style="display:grid;grid-template-columns:78px 1fr 58px;align-items:center;gap:10px;margin:12px 0"><span>${p[0]}<br><small>${p[2]} dollar${p[2] > 1 ? 's' : ''}</small></span><div><div style="height:16px;margin-bottom:5px">${Array.from({ length: s[i] }, () => `<i style="display:inline-block;width:12px;height:12px;border-radius:3px;margin-right:4px;background:var(--${C[i]})"></i>`).join('')}</div><i style="display:block;height:14px;border-radius:5px;width:${g[i] / mx * 100}%;background:var(--${g[i] === mx ? 'hot' : 'soft'})"></i></div><b>${fmt(g[i], 3)}</b></div>`).join(''); plotted(); const W = waiting(s); say.innerHTML = `Spent <b>${cost} dollars</b> for ${s.join(', ')} pieces. On average <b>${fmt(W, 2)}</b> people wait. Next: ${PARTS[g.indexOf(mx)][0].toLowerCase()}.`; }; b.append(host); const plotted = plot(b, 200, w => { const F = frame(w, 200, [0, 60, [0, 10, 20, 30, 40, 50, 60], 'dollars'], [0, 5.2, [0, 1, 2, 3, 4, 5], 'waiting'], 34); return F.grid + `<path d="M${L.slice(0, k + 1).map(p => F.X(p[1]) + ' ' + F.Y(waiting(p[0]))).join('L')}" fill="none" stroke="var(--teal)" stroke-width="2.500"/>` + L.slice(0, k + 1).map((p, i) => `<circle cx="${F.X(p[1])}" cy="${F.Y(waiting(p[0]))}" r="${i === k ? 7 : 3.5}" fill="var(--${i === k ? 'hot' : 'teal'})"/>`).join(''); }, 'The number of waiting people falls with the money, first fast and then slowly', true); b.append(say); const bt = el('<button type="button" class="go">Buy the next piece</button>'), rs = el('<button type="button" class="go">Start again</button>'); bt.onclick = () => { if (k < 16) k++; draw(); }; rs.onclick = () => { k = 0; draw(); }; controls(b, bt, rs); draw(); },
    pool(b) { figure(b, 'How much is left?', 'Safety stock in one place, as a share of the stock in n places.'); let p = .2, n = 6; const say = el('<p class="say" role="status"></p>'), R1 = (n, p) => root(Math.max(0, (1 + (n - 1) * p) / n)), draw = plot(b, 290, w => { const F = frame(w, 290, [1, 40, [1, 10, 20, 30, 40], 'places n'], [0, 1, [0, .25, .5, .75, 1], '', v => pc(v)], 48), N = Array.from({ length: 40 }, (_, i) => i + 1), L = (p, c, d) => `<path d="M${N.map(n => F.X(n) + ' ' + F.Y(R1(n, p))).join('L')}" fill="none" stroke="var(--${c})" stroke-width="${d ? 2 : 3.5}"${d ? ' stroke-dasharray="5 4"' : ''}/>`; return F.grid + L(0, 'navy', 1) + `<path d="M${F.X(1)} ${F.Y(root(p))}H${F.X(40)}" stroke="var(--hot)" stroke-width="2" stroke-dasharray="2 4"/>` + L(p, 'teal') + `<circle data-k="p" cx="${F.X(n)}" cy="${F.Y(R1(n, p))}" r="8" fill="var(--teal)"/>`; }, 'A falling curve that stops at the square root of the correlation'), go = () => { draw(); say.innerHTML = `${n} place${n > 1 ? 's' : ''}, correlation ${fmt(p, 2)}: one place needs <b>${pc(R1(n, p))}</b> of the stock. Independent places would need ${pc(R1(n, 0))}. More places can never bring it below ${pc(root(p))}.`; }; b.append(legend([['Your correlation', 'var(--teal)'], ['Independent', 'var(--navy)'], ['The floor √ρ', 'var(--hot)']]), say); controls(b, range('Correlation ρ', { min: 0, max: 1, step: .02, value: p, show: v => fmt(v, 2) }, v => { p = v; go(); }), range('Places', { min: 1, max: 40, value: n }, v => { n = v; go(); })); go(); },
    two(b) { figure(b, 'Divide 20 pieces', 'Move pieces between the center and the five regions.'); let c = 0; const say = el('<p class="say" role="status"></p>'), host = el('<div></div>'), dots = (n, col) => Array.from({ length: n }, () => `<i style="display:inline-block;width:11px;height:11px;border-radius:3px;margin:2px;background:var(--${col})"></i>`).join('') || '<small>empty</small>', draw = plot(b, 230, w => { const F = frame(w, 230, [-.7, 20.7, [0, 5, 10, 15, 20], 'pieces in the center'], [0, 3, [0, 1, 2, 3], 'people waiting'], 34), bw = Math.max(5, (F.X(1) - F.X(0)) * .7); return F.grid + Array.from({ length: 21 }, (_, i) => { const v = two(i, 20).w; return `<rect x="${F.X(i) - bw / 2}" y="${F.Y(v)}" width="${bw}" height="${F.Y(0) - F.Y(v)}" rx="3" fill="var(--${i === c ? 'hot' : 'soft'})"/>`; }).join(''); }, 'Bars for 0 to 20 pieces in the center. The lowest bar is at 15', true), go = () => { const r = two(c, 20), q = 20 - c; host.innerHTML = `<div style="text-align:center;padding:10px;border-radius:12px;border:2px solid var(--navy)"><b>Center</b><div style="min-height:20px">${dots(c, 'navy')}</div><small>delay for a region: ${fmt(r.d, 1)} weeks</small></div><div style="display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin-top:8px">${[0, 1, 2, 3, 4].map(i => `<div style="text-align:center;padding:6px 2px;border-radius:10px;border:2px solid var(--teal)">${dots(Math.floor(q / 5) + (i < q % 5 ? 1 : 0), 'teal')}</div>`).join('')}</div>`; draw(); const e = 1 - sum(Array.from({ length: c }, (_, k) => pois(15, k))); say.innerHTML = `On average <b>${fmt(r.w, 2)}</b> people wait. The center is empty in ${pc(e)} of the time. ${c === 15 ? '<b>This is the best division.</b>' : ''}`; }; b.append(host); b.append(say); controls(b, range('Pieces in the center', { min: 0, max: 20, value: c }, v => { c = v; go(); })); go(); },
    where(b) { figure(b, 'Where does each product belong?', 'Each point is one of the 500 products. Four regions, holding cost 25% a year.'); let t = .1; const { X, c, SD } = LAB(), Q = X.map((x, i) => [Math.log10(Math.max(1, sum(x) * 52 / 48)), Math.log10(Math.max(.1, .25 * c[i] * 1.645 * SD[i][48]))]), say = el('<p class="say" role="status"></p>'), draw = plot(b, 340, w => { const F = frame(w, 340, [1, 5, [1, 2, 3, 4, 5], 'pieces a year', v => fmt(10 ** v)], [-.5, 3.2, [0, 1, 2, 3], 'extra stock, £ a year', v => fmt(10 ** v)], 48), l = Math.log10(t), a = Math.max(1, -.5 - l), z = Math.min(5, 3.2 - l); return F.grid + Q.map(([x, y]) => `<circle cx="${F.X(Math.max(1, Math.min(5, x))).toFixed(1)}" cy="${F.Y(Math.max(-.5, Math.min(3.2, y))).toFixed(1)}" r="3.200" fill="var(--${y > x + l ? 'hot' : 'teal'})" opacity=".65"/>`).join('') + (z > a ? `<path d="M${F.X(a)} ${F.Y(a + l)}L${F.X(z)} ${F.Y(z + l)}" stroke="var(--ink)" stroke-width="2.500"/>` : ''); }, 'A cloud of 500 points and a rising line. Points above the line stay in the center', true), go = () => { draw(); const r = where(t); say.innerHTML = `A piece from the center costs £${fmt(t, 2)} more: <b>${r.k} products stay in the center</b>. They are ${pc(r.pieces)} of the pieces and ${pc(r.money)} of the stock. The mixture costs £${fmt(r.mix)} a year, all near £${fmt(r.near)}.`; }; b.append(legend([['Near, in all regions', 'var(--teal)'], ['In the center', 'var(--hot)']]), say); controls(b, range('Extra cost per piece from the center', { min: .02, max: .5, step: .01, value: t, show: v => '£' + fmt(v, 2) }, v => { t = v; go(); })); go(); } } }; }
