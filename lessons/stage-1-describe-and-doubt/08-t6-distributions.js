/* T6: binomial, Poisson, exponential, normal, lognormal. Data: arrival times of real orders (data/t6-arrivals.js) and 500 real products (data/s3-demand.js). */
{ const R = String.raw,
  plain = (x, d = 0) => fmt(x, d).replace(/,/g, '').replace('−', '-'),
  pc = (x, d = 0) => fmt(x * 100, d) + '%',
  { sum, mean, sd, svar } = Stat,
  fac = n => n < 2 ? 1 : n * fac(n - 1),
  C = (n, k) => { let v = 1; for (let i = 1; i <= k; i++) v = v * (n - k + i) / i; return v; },
  bi = (n, p, k) => k > n ? 0 : C(n, k) * p ** k * (1 - p) ** (n - k),
  po = (m, k) => { let v = Math.exp(-m); for (let i = 1; i <= k; i++) v *= m / i; return v; },
  upto = (k, f) => { let v = 0; for (let i = 0; i <= k; i++) v += f(i); return v; },
  bC = (n, p, k) => upto(k, i => bi(n, p, i)), pC = (m, k) => upto(k, i => po(m, i)),
  /* The normal curve: an even series near the middle, a continued fraction in the tail */
  Phi = z => { const a = Math.abs(z); let v; if (a < 5) { let t = a, s = a; for (let i = 1; i < 90; i++) { t *= -a * a / 2 / i; s += t / (2 * i + 1); } v = s / Math.sqrt(2 * Math.PI); } else { let f = 0; for (let i = 60; i > 0; i--) f = i / (a + f); v = .5 - Math.exp(-a * a / 2) / Math.sqrt(2 * Math.PI) / (a + f); } return z >= 0 ? .5 + v : .5 - v; },
  zq = p => { let a = -8, b = 8; for (let i = 0; i < 60; i++) { const c = (a + b) / 2; Phi(c) < p ? a = c : b = c; } return a; },
  bell = z => Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI),
  /* The dock */
  DOCK = 20, IDLE = 40, TURN = 150, COME = .9,
  dockCost = (n, p = COME) => upto(n, k => bi(n, p, k) * (IDLE * Math.max(DOCK - k, 0) + TURN * Math.max(k - DOCK, 0))),
  full = (n, p = COME) => 1 - bC(n, p, DOCK - 1),
  tw = (n, r) => Math.sqrt(n * COME * (1 - COME) * (1 + (n - 1) * r)),
  /* Orders of a real shop, 56 working days */
  HR = Object.fromEntries([8, 9, 10, 11, 12, 13, 14, 15, 16, 17].map(h => [h, Arrive.hour(h)])), rat = a => svar(a) / mean(a), NOON = HR[12], M12 = mean(NOON), DAYT = Arrive.days.map(d => d.at.length),
  GAP = Arrive.days.flatMap(d => d.at.slice(1).map((t, i) => [d.at[i], t]).filter(([a, b]) => a >= 600 && b < 900).map(([a, b]) => b - a)), MG = mean(GAP), over = t => GAP.filter(g => g > t).length / GAP.length,
  /* 500 products */
  W = Real.products.map(p => p.weeks), NAME = Real.products.map(p => p.name), item = n => W[NAME.indexOf(n)],
  MU = W.map(mean), SD = W.map(sd), missIn = q => { const z = zq(q); let n = 0; W.forEach((w, i) => w.forEach(v => { n += v > MU[i] + z * Math.max(SD[i], .5); })); return n / W.length / 48; },
  part = (a, b) => W.map(w => { const x = w.slice(a, b); return [mean(x), Math.max(sd(x), .5)]; }), E24 = part(0, 24), E12 = part(0, 12), F12 = part(12, 24),
  missOut = q => { const z = zq(q); let n = 0; W.forEach((w, i) => { for (let t = 24; t < 36; t++) n += w[t] > E24[i][0] + z * E24[i][1]; }); return n / W.length / 12; },
  far = k => { let n = 0; W.forEach((w, i) => w.forEach(v => { n += v > MU[i] + k * SD[i]; })); return n / W.length / 48; },
  ERR = W.flatMap((w, i) => w.slice(12, 24).map(v => (v - E12[i][0]) / E12[i][1])), LZ = Object.fromEntries([.9, .95, .99].map(q => [q, Stat.q(ERR, q)])),
  missZ = z => { let n = 0; W.forEach((w, i) => { for (let t = 24; t < 36; t++) n += w[t] > F12[i][0] + z * F12[i][1]; }); return n / W.length / 12; },
  NEG = Stat.q(MU.map((m, i) => Phi(-m / SD[i])), .5),
  PAR = item('Edwardian Parasol Black'), LOVE = item('Black Love Bird T-Light Holder'), hist = (a, m) => Array.from({ length: m + 1 }, (_, k) => a.filter(v => k < m ? v === k : v >= m).length),
  LG = MU.map(Math.log), LM = mean(LG), LS = sd(LG), TOT = W[0].map((_, t) => sum(W.map(w => w[t]))).slice(0, 36),
  /* Spare parts */
  FAIL = .8, LEADM = 2.5, PIPE = FAIL * LEADM, HOLD = 80, WAITC = 2000, BEST = (m, r) => { let s = 0; while (pC(m, s) < r) s++; return s; }, RATIO = WAITC / (WAITC + HOLD),
  /* Table of z */
  ZT = [[.8, .842], [.9, 1.282], [.95, 1.645], [.975, 1.96], [.99, 2.326], [.999, 3.09]],
  tab = (h, rows) => `<div class="scroll"><table><thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,
  LOADW = `import numpy as np\nimport pandas as pd\n\nweekly = pd.read_csv("weekly.csv")\nW = weekly.pivot_table(index="code", columns="week", values="units", aggfunc="sum", fill_value=0)\n`;
Lessons.t6 = { code: 'T6', title: 'The distributions you will use', cpim: null, lead: 'Trucks that do not come, orders per hour, machines that break, demand per week. Behind most uncertain numbers in a supply chain you find one of a few shapes. If you know why a shape appears, you can calculate with it. If you know when it fails, you will not be fooled by it.', strands: [],
  days: [['How many of them will come?', ['dock', 'binom', 'bmean', 'last', 'convoy', 'drill1'], 65, 'You will derive the binomial distribution, and decide how many trucks to invite for 20 places.'],
    ['Rare things with many chances', ['motors', 'limit', 'finger', 'psum', 'drill2'], 55, 'You will derive the Poisson distribution from the binomial. It needs only one number.'],
    ['Is it true in a real shop?', ['hours', 'pieces', 'drill2b'], 50, 'You will test the formula on 56 days of real orders, and find out why the number of pieces is so much wilder than the number of orders.'],
    ['How long until the next one?', ['wait', 'tsize', 'memory', 'gaps', 'wear', 'fleet', 'drill3'], 70, 'You will turn "how many" into "how long", and find out when a planned repair is a waste of money.'],
    ['The bell', ['adding', 'curve', 'quantile', 'leadn', 'borrow', 'drill4'], 60, 'You will use the normal distribution forwards and backwards, and explain the strange number 1.4826.'],
    ['How much stock for 95%?', ['promise', 'tails', 'next', 'learn', 'offer', 'drill5'], 65, 'You will test the most common formula of inventory management on 500 real products, and see where it breaks its promise.'],
    ['Does it fit?', ['predict', 'qq', 'factors', 'large', 'drill6'], 60, 'You will check a distribution with counts and with pictures, and meet the shape of sizes and amounts.'],
    ['From the shape to the decision', ['spare', 'ratio', 'dice', 'which', 'drill7'], 65, 'You will find the right stock of a spare part, prove the rule behind it, and let a computer play the future.']],
  sections: [
  /* ================= Part 1 ================= */
  { id: 'dock', lens: 'sc', title: 'How many trucks do you invite?', html: R`
<p>A warehouse can unload ${DOCK} trucks in the morning. Trucks must book a place. But of all booked trucks only ${pc(COME)} come. The others are stuck, have a wrong paper, or simply forget it. An empty place costs ${IDLE} euros, because the workers wait. If a truck comes and all places are taken, it must come back in the afternoon, and you pay ${TURN} euros. How many bookings do you accept?</p>
<p>Most people calculate like this: "20 divided by 0.9 is 22.2, so take 22." It sounds logical, so let us test it. In the figure, start with 22 bookings and look at both kinds of bad mornings. Then search for a cheaper number.</p>
<div data-fig="dock"></div>
<p>22 is not the best answer. The simple division uses only the average, and in T5 you saw what happens to plans with averages. On average, 19.8 trucks come. But no morning is average, and the two mistakes do not cost the same. To decide well, you need the chance of <b>each</b> possible number of trucks. The figure knows these chances already, and in this part you will learn to calculate them.</p>
<p>This is the idea of the whole lesson. In T5 you worked with an average and a spread, and at the end you saw that they are not the whole story. The shape was missing. A few shapes appear again and again in warehouses, shops and factories, and each of them has a reason. If you know the reason, you can recognize the shape, write it with one or two numbers, and use it for a decision.</p>
<div data-ask="0"></div>` },
  { id: 'binom', lens: 'math', title: 'Count the ways', html: R`
<p>Start small, with three trucks. Each comes with the chance $p = 0.9$, and they do not influence each other. What is the chance that exactly two come?</p>
<p>One way is: the first and the second come, the third does not. For independent events you multiply (T4): $0.9 \cdot 0.9 \cdot 0.1 = 0.081$. But the missing truck could also be the first or the second one. Each of these ways has the same three factors, only in another order. So there are three ways with 0.081 each:</p>
$$P(\text{two of three}) = 3 \cdot 0.9^2 \cdot 0.1 = 0.243$$
<p>The small case contains the whole idea: the chance of one way, times the number of ways. Now take $n$ trucks. A way in which exactly $k$ of them come has $k$ factors $p$ and $n - k$ factors $(1 - p)$. To count these ways, choose the $k$ trucks that come out of the $n$, and in T4 you learned that there are $\binom{n}{k}$ choices. The product is the [[binomial distribution::The number of successes in n independent tries, if each try has the same chance p]]: {{obs}}</p>
$$P(X = k) = \binom{n}{k}\, p^k (1 - p)^{n - k}$$
<p>For ${DOCK + 1} bookings, all come with the chance $0.9^{21} = ${plain(bi(21, .9, 21), 3)}$. Exactly 20 come with $21 \cdot 0.9^{20} \cdot 0.1 = ${plain(bi(21, .9, 20), 3)}$.</p>
<p>A formula is only as good as the story behind it. Go back and look at what we have used. There is a <b>fixed number</b> of tries. Each one ends with yes or no. The chance is <b>the same</b> for all. And the tries are <b>independent</b>. If one of the four is missing, the formula is not for you, even if it gives a number with three decimals. At the end of this part you will see what happens then.</p>
<div data-ask="1"></div>
<div data-ask="2"></div>` },
  { id: 'bmean', lens: 'math', title: 'Average and spread, without a long sum', html: R`
<p>What is the average of $X$, and how large is its spread? You could add up all $k \cdot P(X = k)$, and for 21 trucks this is 22 terms. There is a better way, and it is worth more than the time that it saves, because it shows where the result comes from. Give each truck its own number: $I_1 = 1$ if the first truck comes, and 0 if not. You know such a number from T5, it is an [[indicator::A random variable that is 1 if something happens and 0 if not. A count is a sum of indicators]]. The count is the sum:</p>
$$X = I_1 + I_2 + \dots + I_n$$
<p>One indicator is easy. Its average is $E(I) = 1 \cdot p + 0 \cdot (1 - p) = p$. Because $1^2 = 1$ and $0^2 = 0$, its square is the same number, so $E(I^2) = p$ as well. The short formula from T5 then gives</p>
$$\mathrm{Var}(I) = E(I^2) - \big(E(I)\big)^2 = p - p^2 = p\,(1 - p)$$
<p>Now go from one truck to all of them. Averages always add up, and variances add up if the trucks are independent. So the sum of $n$ equal parts has</p>
$$E(X) = np \qquad\qquad \mathrm{Var}(X) = np\,(1 - p)$$
<p>With 21 bookings, $${plain(21 * .9, 1)}$ trucks come on average, with a standard deviation of $\sqrt{21 \cdot 0.9 \cdot 0.1} = ${plain(tw(21, 0), 2)}$. Look at the spread for different $p$. It is zero for $p = 0$ and for $p = 1$, when everything is certain, and largest in the middle. You used the same two steps in D4, for the spread of a share. That was a binomial number divided by $n$.</p>
<div data-ask="3"></div>` },
  { id: 'last', lens: 'math', title: 'One more booking?', html: R`
<p>Now the shape can work for a decision. For each number of bookings $n$, multiply the cost of each outcome by its chance, and add:</p>
${tab(['Bookings', 'Trucks on average', 'More than 20 come', 'Average cost per morning'], [20, 21, 22, 23, 24].map(n => [n, fmt(n * COME, 1), pc(1 - bC(n, COME, DOCK), 0), n === 21 ? `<b>${fmt(dockCost(n), 1)}</b>` : fmt(dockCost(n), 1)]))}
<p>21 is best. The 22 from the simple division costs ${pc(dockCost(22) / dockCost(21) - 1)} more. The table is correct, but it does not explain why. It would also have to be calculated again for every change of the costs. So ask only about the <b>last</b> booking, as with the fruit boxes in T5. Suppose you have $n$ bookings and think about one more. It changes something only if this truck comes, and then there are two cases. If at least 20 of the others came too, all places are taken, and the new truck costs ${TURN}. If fewer than 20 came, it fills an empty place and saves ${IDLE}. So accept one more as long as</p>
$$${TURN} \cdot P(X \ge 20) < ${IDLE} \cdot \big(1 - P(X \ge 20)\big) \quad\Longleftrightarrow\quad P(X \ge 20) < \frac{${IDLE}}{${IDLE} + ${TURN}} = ${pc(IDLE / (IDLE + TURN), 0).replace('%', '\\%')}$$
<p>With 20 bookings, $P(X \ge 20) = 0.9^{20} = ${pc(full(20), 0).replace('%', '\\%')}$, which is small enough, so you accept the 21st truck. With 21 bookings the chance is ${pc(full(21), 0)}, and you stop. Two numbers have replaced the whole table.</p>
<div class="key"><p>The answer depends on the relation of the two costs, not on their size. Airlines, hotels and doctors solve the same problem. And you know the fraction "cost of one mistake, divided by both": it told you how much milk to order in T3, and when to act on an alarm in T4. It comes back in Part 8.</p></div>
<div data-ask="4"></div>
<div data-run="0"></div>` },
  { id: 'convoy', lens: 'sc', title: 'When the trucks are not independent', html: R`
<p>We have to come back to the four conditions. Twelve of the 21 trucks come over the same bridge. If the bridge is closed, all twelve are missing. The average does not change much, so a manager who looks at the average sees no problem. But the spread changes, and the decision depends on the spread. In T5 you derived it for shops that have a common weather. With the same correlation $\rho$ between any two trucks:</p>
$$\sigma = \sqrt{np(1 - p)\big(1 + (n - 1)\rho\big)}$$
${tab(['Correlation', 'Standard deviation of the number of trucks'], [0, .05, .1, .3].map(r => [plain(r, 2), fmt(tw(21, r), 2)]))}
<p>A correlation of only 0.1 makes the spread ${fmt(tw(21, .1) / tw(21, 0), 1)} times as large. Then "almost all come" and "a quarter is missing" both happen much more often than the binomial formula says, and the 21 bookings may no longer be the best.</p>
<p>How do you find out in which world you are? Compare the spread of your own data with $np(1 - p)$. If the real variance is clearly larger, something connects the tries, or the chance is not the same every day. The formula is useful here even if it is wrong, because it tells you how calm the mornings <b>would</b> be if nothing connected them. The most dangerous sentence in planning is "we assume that they are independent", said without this check.</p>
<div data-ask="5"></div>
<div data-essay="0"></div>` },
  { id: 'drill1', lens: 'math', title: 'Practice: yes or no, n times', html: R`<div data-drills="0-5"></div>` },
  /* ================= Part 2 ================= */
  { id: 'motors', lens: 'sc', title: 'Four thousand motors', html: R`
<p>The binomial formula needs $n$ and $p$. What if you do not know them, or if they are inconvenient? A factory has 4,000 small motors. Each one breaks in a given week with a chance of 1 in 2,000. How many spare motors should lie on the shelf on Monday morning?</p>
<p>This is a binomial number with $n = 4000$ and $p = 0.0005$, so on average $np = 2$ motors break. The formula works, but it looks strange: $\binom{4000}{3}$ is more than ten billion, and $0.9995^{3997}$ has thousands of factors. A computer can live with this. There is a deeper problem, because often you do not know $n$ and $p$ at all. How many people <i>could</i> order something from your shop in the next hour, and with which chance does each of them do it? Nobody can say whether it is a hundred thousand or a million. You know only one number: usually, about 9 orders come in this hour.</p>
<p>Is this one number enough? In the figure, start with 4 motors that break often, and then raise the number of motors. The average stays 2 all the time, because each motor breaks less often. Watch what the bars do.</p>
<div data-fig="shrink"></div>
<p>At first the bars change, and then they stop changing. From a few hundred motors on, nobody can see whether there are 400 or 4,000. So $n$ and $p$ alone do not matter any more, only their product. There must be a formula that contains nothing else. The dots show it, and we derive it now.</p>
<div data-ask="6"></div>` },
  { id: 'limit', lens: 'math', title: 'Many chances, each one tiny', html: R`
<p>Call the average number $\lambda$ ("lambda"), so $\lambda = np$ and $p = \lambda/n$. Now make $n$ larger and larger, while $\lambda$ stays the same. This is exactly what you did with the slider. We need two steps, one fact about a limit, and then some sorting.</p>
<p><b>Step 1. The number $e$.</b> What is $\left(1 - \frac{2}{n}\right)^n$ for a large $n$? The answer is not clear at once, because two things pull in opposite directions. The bracket comes closer to 1, and at the same time it is multiplied more and more often. So try some values:</p>
${tab(['n', ...[10, 100, 1000, 100000].map(v => fmt(v))], [['(1 − 2/n)ⁿ', ...[10, 100, 1000, 100000].map(n => fmt((1 - 2 / n) ** n, 4))]])}
<p>It comes to rest at $${plain(Math.exp(-2), 4)} = e^{-2}$. To see why, take the logarithm (T2), which turns the power into a product: $n \cdot \ln\left(1 - \frac{2}{n}\right)$. For a tiny number $u$, $\ln(1 + u)$ is almost the same as $u$, as you can try with $\ln(1.001) = ${plain(Math.log(1.001), 7)}$. So the product becomes $n \cdot \left(-\frac{2}{n}\right) = -2$, and the $n$ cancels. In general:</p>
$$\left(1 - \frac{\lambda}{n}\right)^n \to e^{-\lambda}$$
<p><b>Step 2. Sort the binomial formula.</b> Put $p = \lambda/n$ into it. Then move the parts, so that everything that depends on $n$ stands together:</p>
$$\binom{n}{k}\left(\frac{\lambda}{n}\right)^k\left(1 - \frac{\lambda}{n}\right)^{n - k} = \frac{\lambda^k}{k!} \cdot \underbrace{\frac{n(n-1)\cdots(n-k+1)}{n^k}}_{\to\ 1} \cdot \underbrace{\left(1 - \frac{\lambda}{n}\right)^n}_{\to\ e^{-\lambda}} \cdot \underbrace{\left(1 - \frac{\lambda}{n}\right)^{-k}}_{\to\ 1}$$
<p>Now let $n$ grow, and go through the parts. The second one has $k$ factors on top and $k$ below, such as $\frac{4000 \cdot 3999 \cdot 3998}{4000^3} = ${plain(3999 * 3998 / 4000 / 4000, 4)}$, so it comes close to 1. The third one is step 1. The last part has only $k$ factors that are almost 1, so it disappears too. What stays is the [[Poisson distribution::The number of events in a period, if there are very many chances and each one is tiny. It needs only one number, the average λ]]: {{obs}}</p>
$$P(X = k) = \frac{\lambda^k}{k!}\, e^{-\lambda}$$
<p>For the motors, $\lambda = 2$. The chance that none breaks is $e^{-2} = ${pc(po(2, 0), 1).replace('%', '\\%')}$. For three motors it is $\frac{8}{6} e^{-2} = ${pc(po(2, 3), 1).replace('%', '\\%')}$. The binomial formula with all its billions gives ${pc(bi(4000, .0005, 3), 1)}. The proof also tells you when you may use the new formula: when there are many chances, when each is tiny, and when they are independent. Orders, breakdowns, accidents and phone calls fit this description.</p>
<div data-ask="7"></div>` },
  { id: 'finger', lens: 'math', title: 'The fingerprint', html: R`
<p>How can you recognize a Poisson number in data? Its average is $\lambda$, because this was $np$ all the time. Its variance comes from the binomial, where it is $np(1 - p) = \lambda(1 - p)$. When $p$ goes to zero, the bracket goes to 1, and the variance becomes $\lambda$ too:</p>
<div class="key"><p>For a Poisson number, the variance is equal to the average: $E(X) = \mathrm{Var}(X) = \lambda$, so $\sigma = \sqrt{\lambda}$.</p></div>
<p>This is its fingerprint. A normal product has an average and a spread, and the two have nothing to do with each other. Here one of them decides the other, and therefore <b>you can test it</b>. Divide the variance of your data by the average. If the result is close to 1, a Poisson distribution is possible. If it is 5, the data cannot come from one.</p>
<p>The fingerprint also says something about size. The relative spread is $\sqrt{\lambda}/\lambda = 1/\sqrt{\lambda}$. A small shop with 4 orders an hour has a spread of 50%. A large one with 400 orders has 5%. A visitor would say that the large shop is better organized. But nobody there works better. Large numbers are calmer, because highs and lows cancel out. It is the square root rule of T5 again, and it is a warning for everybody who compares small and large branches.</p>
<p>For the calculation there is a useful trick that avoids the factorials. Start with $P(0) = e^{-\lambda}$. Then each next chance is the last one times $\lambda$, divided by the new $k$:</p>
$$P(k) = P(k - 1) \cdot \frac{\lambda}{k}$$
<p>With $\lambda = 2$ you get $${[0, 1, 2, 3, 4].map(k => plain(po(2, k), 3)).join(',\\; ')}$. The trick also shows where the hill is. The chances grow as long as $k < \lambda$, because then you multiply by more than 1, and after that they fall.</p>
<div data-ask="8"></div>` },
  { id: 'psum', lens: 'math', title: 'Two streams make one', html: R`
<p>In practice, streams of events meet. Orders come from the website with $a = 5$ per hour, and by phone with $b = 3$ per hour. Both are Poisson and independent. What can you say about the total? Its average is 8, as you know from T5. But this does not tell you whether the shape is still Poisson.</p>
<p>It is, and you can feel it before you prove it: many tiny chances plus many other tiny chances are still many tiny chances. The proof is short. The total is $k$ if $j$ orders come from the website and $k - j$ by phone, for any $j$ from 0 to $k$:</p>
$$\sum_{j=0}^{k} \frac{a^j}{j!}e^{-a} \cdot \frac{b^{k-j}}{(k-j)!}e^{-b} = \frac{e^{-(a+b)}}{k!} \sum_{j=0}^{k} \binom{k}{j} a^j b^{k-j} = \frac{(a+b)^k}{k!}\,e^{-(a+b)}$$
<p>In the last step, the sum is what you get if you multiply out $(a + b)^k$: from $k$ brackets, choose the $j$ brackets that give an $a$.</p>
<p>This small result makes the distribution so convenient. You may change the period. If 2 motors break per week, then 8 break in four weeks on average, and the number is again Poisson. And you may <b>split</b> a stream. If each order is an express order with 20%, independent of the others, then the express orders are Poisson with $0.2\lambda$. So once you know the rate of a stream, you know it for every period and for every part.</p>
<div data-ask="9"></div>` },
  { id: 'drill2', lens: 'math', title: 'Practice: counts', html: R`<div data-drills="5-9"></div>` },
  /* ================= Part 3 ================= */
  { id: 'hours', lens: 'data', title: 'Fifty-six real days', html: R`
<p>Enough theory. A formula that was derived with a pencil makes a claim about the world, and we should check it. Here are the ${fmt(sum(DAYT))} orders of a British online shop, on ${DAYT.length} working days from February to April 2011. {{ret}} Thousands of customers, each with a tiny chance to order in this hour. This should be Poisson. Choose an hour, and compare the bars with the dots.</p>
<div data-fig="hours"></div>
<p>Between 12 and 1 o'clock, the average is ${fmt(M12, 2)} and the variance ${fmt(svar(NOON), 2)}, so the ratio is <b>${fmt(rat(NOON), 2)}</b>. The bars follow the formula, although we gave it only one number. This is remarkable, because nobody told the customers how to behave. They only had to be many, and to decide independently.</p>
<p>From 13 to 14 o'clock the ratio is ${fmt(rat(HR[13]), 2)}. Is this a contradiction, or only luck? With ${DAYT.length} days, the ratio is never exactly 1. Even for perfect Poisson numbers it varies, with a standard deviation of about $\sqrt{2/(n - 1)} = ${plain(Math.sqrt(2 / 55), 2)}$. So values from 0.6 to 1.4 are normal, and ${fmt(rat(HR[13]), 2)} is not.</p>
<p>What does a ratio above 1 mean? Go back to the conditions. The derivation assumed one $\lambda$ for all days, and a Monday is not a Friday. If $\lambda$ changes from day to day, there are two sources of uncertainty, as with the truck in T5. For a fixed $\lambda$, the short formula gives $E(X^2) = \lambda + \lambda^2$. Take the average over all days and subtract the square of the average, $\big(E(\lambda)\big)^2$:</p>
$$\mathrm{Var}(X) = \underbrace{E(\lambda)}_{\text{pure luck}} + \underbrace{\mathrm{Var}(\lambda)}_{\text{good and bad days}}$$
<p>This line is worth more than the test, because it tells a forecaster where his work can help. For the orders of a whole day, the average is ${fmt(mean(DAYT), 0)} and the variance ${fmt(svar(DAYT), 0)}. So about ${fmt(mean(DAYT), 0)} is luck that no forecast can ever remove. The other ${fmt(svar(DAYT) - mean(DAYT), 0)} comes from good and bad days. Only this part is worth the work of a forecaster.</p>
<p>Brown and colleagues found the same for a bank's call center. Within short blocks of time the calls are Poisson, but the rate changes during the day, and from day to day. {{bgm}}</p>
<div data-ask="10"></div>
<div data-ask="11"></div>
<div data-run="1"></div>
<div data-essay="1"></div>` },
  { id: 'pieces', lens: 'math', title: 'Orders are calm, pieces are not', html: R`
<p>The orders were calm. The warehouse is not, and its manager will tell you that your formula is nonsense, because he does not pick orders. He picks pieces. For the 500 products of the same shop, divide the variance of the weekly pieces by the average. The middle product has a ratio of <b>${fmt(Stat.q(MU.map((m, i) => SD[i] ** 2 / m), .5), 0)}</b> and not of 1. What happened to our Poisson?</p>
<p>The orders may still be close to Poisson. But each order takes several pieces, and one customer may take 100. Let $N$ be the number of orders, Poisson with $\lambda$, and $X$ the pieces per order. This is the formula of T5 with two sources (there it was the demand during a random lead time):</p>
$$\mathrm{Var}(S) = E(N)\,\mathrm{Var}(X) + \mathrm{Var}(N)\,E(X)^2$$
<p>For Poisson, $E(N) = \mathrm{Var}(N) = \lambda$. So $\mathrm{Var}(S) = \lambda\big(\mathrm{Var}(X) + E(X)^2\big)$, and by the short formula the bracket is $E(X^2)$, which gives $\lambda E(X^2)$. The average of the total is $\lambda E(X)$. Now divide the first by the second:</p>
$$\frac{\mathrm{Var}(S)}{E(S)} = \frac{E(X^2)}{E(X)}$$
<p>The $\lambda$ is gone, so it does not matter for the ratio how many customers you have. Only the <b>size of the orders</b> matters. Check it with an example: 70% of the customers take 1 piece, 25% take a box of 12, and 5% take 50. Then $E(X) = 0.7 + 3 + 2.5 = 6.2$ and $E(X^2) = 0.7 + 36 + 125 = 161.7$, and the ratio is ${fmt(161.7 / 6.2, 0)}. Look at the parts of the second sum. Of the 161.7, the few large orders alone make 125.</p>
<p>Such a total is called [[compound Poisson::The number of orders is Poisson, and each order has a random size. The variance is then larger than the average]]. The lesson for a planner is concrete. If you want calm demand, do not look at the number of customers. Look at the size of the largest orders. In S3 you saw what to do about them.</p>
<div data-ask="12"></div>` },
  { id: 'drill2b', lens: 'data', title: 'Practice: luck or not?', html: R`<div data-drills="9-12"></div>` },
  /* ================= Part 4 ================= */
  { id: 'wait', lens: 'math', title: 'From "how many" to "how long"', html: R`
<p>So far you have counted events. A mechanic asks another question. A forklift breaks down 0.2 times a week on average, and the number of breakdowns is Poisson. How long does it run until the next one?</p>
<p>It looks like a new problem that needs a new distribution. But the two questions describe the same events. What does it mean that the forklift is still running after $t$ weeks? It means that in $t$ weeks there were <b>zero</b> breakdowns. In $t$ weeks, the average number is $\lambda t$. So put $k = 0$ into the Poisson formula:</p>
$$P(T > t) = P(\text{no event in time } t) = e^{-\lambda t}$$
<p>This is the [[exponential distribution::The time until the next event, if events happen at a constant rate λ, whatever has happened before]]. We did not need a new assumption for it, since it is only the Poisson formula, read for zero events. The chance that the forklift survives 5 weeks is $e^{-0.2 \cdot 5} = e^{-1} = ${pc(Math.exp(-1), 0).replace('%', '\\%')}$.</p>
<p>One thing is new, because $T$ is not a count. It can be 3 weeks, or 3.7219 weeks. For such a number, the chance of one exact value is zero, since there are endlessly many values. So you ask only for ranges, for example $P(T \le t) = 1 - e^{-\lambda t}$, or the chance to lie between two times:</p>
$$P(2 < T \le 5) = e^{-0.4} - e^{-1} = ${plain(Math.exp(-.4), 3)} - ${plain(Math.exp(-1), 3)} = ${plain(Math.exp(-.4) - Math.exp(-1), 3)}$$
<div data-ask="13"></div>` },
  { id: 'tsize', lens: 'math', title: 'The average waiting time', html: R`
<p>If 0.2 breakdowns come per week, one comes every 5 weeks on average, so $E(T) = 1/\lambda$. Everybody believes this at once, but can you prove it? Until now an average was a sum over all values, and here there are too many values for a sum.</p>
<p>In T5 there was a second way to get an average: add up $P(X \ge 1) + P(X \ge 2) + \dots$ I promised that you would need it. Do the same with time. Cut the time into short steps of the length $h$. Each step that is reached adds $h$. The chance to reach step number $k$ is $e^{-\lambda h k}$. So the average is about</p>
$$h + h\,q + h\,q^2 + h\,q^3 + \dots \qquad\text{with } q = e^{-\lambda h}$$
<p>Such a sum can be found with a trick. Call it $S$ and multiply it by $q$. Every term moves one place, and only the first one is missing, so $qS = S - h$. Solve this for $S$:</p>
$$S = \frac{h}{1 - q} = \frac{h}{1 - e^{-\lambda h}} \approx \frac{h}{\lambda h} = \frac{1}{\lambda}$$
<p>In the last step, $h$ is tiny, so $e^{-\lambda h}$ is almost $1 - \lambda h$. The shorter the steps, the better it is. For the forklift with steps of one hour ($h = 1/168$ weeks), the sum is ${fmt(1 / 168 / (1 - Math.exp(-.2 / 168)), 3)} weeks.</p>
<p>The standard deviation is also $1/\lambda$. {{obs}} So the average waiting time and its spread are the same, and this is the fingerprint of this shape. What does it mean for a planner? "5 weeks on average" says very little about the next one. The most common waiting times are the short ones, and a few very long ones pull the average up. Half of all breakdowns come before $\ln 2 / \lambda = ${plain(Math.log(2) / .2, 1)}$ weeks.</p>
<div data-ask="14"></div>` },
  { id: 'memory', lens: 'math', title: 'It does not remember', html: R`
<p>The forklift has now run for 10 weeks without a problem, and the average is 5. "It must break any day now", says the shift leader. Is he right? Decide before you calculate.</p>
<p>What is the chance to run $s$ more weeks, given that it has already run $t$ weeks? Use the formula for "given" from T4. To run for $t + s$ weeks <i>and</i> for $t$ weeks simply means to run for $t + s$:</p>
$$P(T > t + s \mid T > t) = \frac{P(T > t + s)}{P(T > t)} = \frac{e^{-\lambda(t + s)}}{e^{-\lambda t}} = e^{-\lambda s} = P(T > s)$$
<p>The 10 weeks have disappeared from the result. The old forklift is as good as a new one. This is called [[memoryless::The time already waited changes nothing. The remaining time has the same distribution as at the start]], and among all continuous waiting times only the exponential distribution has it.</p>
<p>This feels wrong to many students, so test it on something that you have experienced. Trucks arrive at random, one every 10 minutes on average, and you come at some moment. How long do you wait for the next one? You wait 10 minutes on average, and not 5. The past does not count, so from the moment when you arrive it is 10 again. (If the trucks came exactly every 10 minutes, it would be 5.) The shift leader thinks of a clock that runs down, but random events have no clock.</p>
<div class="key"><p>If a part fails at random and not from age, then changing it early is a waste. The new part is not better than the old one that still works.</p></div>
<div data-ask="15"></div>` },
  { id: 'gaps', lens: 'data', title: 'The minutes between real orders', html: R`
<p>This is a strong claim, so test it. If orders are Poisson, then the time from one order to the next must be exponential. The theory now predicts something that we have not used yet. Take all ${fmt(GAP.length)} gaps between 10 and 15 o'clock. The average is ${fmt(MG, 1)} minutes and the standard deviation ${fmt(sd(GAP), 1)}. Almost the same, as it should be.</p>
<p>The picture tests the whole shape. The points are the real share of gaps that are longer than $t$ minutes, the line is $e^{-t/${plain(MG, 1)}}$. Nothing was adjusted except the average. (The shop writes only full minutes, so the point for "longer than 10" stands at 10.5.) Compare them first on the normal axis, and then on the logarithmic one.</p>
<div data-fig="gaps"></div>
<p>Why the second axis? $\ln(e^{-\lambda t}) = -\lambda t$ is a straight line, so an exponential distribution must become <b>straight</b>. Your eye is bad at judging curves, but good at judging lines (D4). A difference that was invisible at the end of the curve is now easy to see. At the far right the real points lie a little higher: ${pc(over(30), 1)} of the gaps are longer than half an hour, and the formula says ${pc(Math.exp(-30.5 / MG), 1)}.</p>
<p>You can already explain it. On quiet days the rate is lower, and there the long gaps are born. So the small deviation is not a fault of the theory. It is the same change from day to day that you found in Part 3, seen from another side.</p>
<div data-ask="16"></div>
<div data-run="2"></div>` },
  { id: 'wear', lens: 'sc', title: 'When things do remember', html: R`
<p>"No memory" was a result about random events. Tires, brake pads and batteries do get old. A tire with 50,000 km is not as good as a new one. So ask for each kind of part: how does the chance to fail <b>in the next week</b> change with the age? This is called the [[failure rate::The chance to fail in the next short time, for a part that still works. Also called the hazard rate]]. For the exponential distribution it is constant. In the figure, choose one of three kinds of parts, and find out when a planned change saves money.</p>
<div data-fig="wear"></div>
${tab(['Failure rate', 'Reason', 'Example', 'What to do'], [['Falls with age', 'Bad pieces fail early', 'New electronics', 'Test before use. Never replace early'], ['Constant', 'Hits from outside, at random', 'A forklift hits a rack. A stone breaks a window', 'Keep a spare. Replace only after failure'], ['Rises with age', 'Wear', 'Tires, brakes, batteries', 'Plan the replacement before the end']])}
<p>Only for wear does the plan save money. For the other two, every early change throws away a good part, and in the first case it even replaces a tested part by an untested one. So the maintenance plan of a factory should not begin with the calendar. It should begin with the question how each part fails.</p>
<p>It would be natural to answer this question with data, and here a trap is waiting. Proschan looked at the air conditioning of a fleet of jet planes. Over all planes together, the failure rate seemed to fall with age, as if old systems got better. But for each single plane, the times were exponential, with a constant rate. The planes only had <b>different</b> rates. {{pro}}</p>
<p>How can this be? Take two groups of machines, of which half have a rate of 0.1 per day and half 0.01. If you choose any machine on day 0, the chance that it fails in the next day is about ${pc((1 - Math.exp(-.1) + 1 - Math.exp(-.01)) / 2, 1)}. Now look at the machines that have survived 30 days. Of the bad ones, $e^{-3} = ${pc(Math.exp(-3), 0).replace('%', '\\%')}$ are left, and of the good ones $e^{-0.3} = ${pc(Math.exp(-.3), 0).replace('%', '\\%')}$. The chance is now only ${pc((Math.exp(-3) * (1 - Math.exp(-.1)) + Math.exp(-.3) * (1 - Math.exp(-.01))) / (Math.exp(-3) + Math.exp(-.3)), 1)}. No machine has become better. The bad ones have left the group.</p>
<p>So before you say "it depends on the age", separate the machines. A mixture of groups can look like a change over time. You saw in D4 that missing rows change an average. Here the missing ones are the machines that have already failed.</p>
<div data-ask="17"></div>` },
  { id: 'fleet', lens: 'math', title: 'Forty forklifts', html: R`
<p>One forklift breaks down once in 200 days on average. That sounds very good, and a salesman would stop here. But you have 40 of them. How long is it until <b>the first one</b> stops?</p>
<p>Until then, all 40 must survive. For independent machines, multiply:</p>
$$P(\text{all run longer than } t) = e^{-\lambda t} \cdot e^{-\lambda t} \cdots e^{-\lambda t} = e^{-40\lambda t}$$
<p>This is an exponential distribution again, with the rate $40 \lambda = 40/200 = 0.2$ per day. So every 5 days one forklift stops. In general, <b>rates add up</b>, also if they are different. The average times do not. The same machine is reliable for its driver and a weekly problem for the workshop, and both are right.</p>
<p>If the repair takes 3 days, how many forklifts are in repair on average? You know this from S2, Little's law: rate times time, $0.2 \times 3 = 0.6$. This gives the average. And a remarkable theorem by Palm gives the whole shape. If the breakdowns are Poisson and nobody waits for a free mechanic, the number in repair is Poisson too, with exactly this average, whatever the repair times look like. You need to know nothing about the repairs except how long they take on average. The famous models for spare parts of airplanes are built on it. {{she}} You will use it in Part 8.</p>
<div data-ask="18"></div>` },
  { id: 'drill3', lens: 'math', title: 'Practice: waiting times', html: R`<div data-drills="12-18"></div>` },
  /* ================= Part 5 ================= */
  { id: 'adding', lens: 'math', title: 'Add enough small things', html: R`
<p>Two shapes were born from events. The third one is born from addition. Remember the stall with the fruit boxes from T5: 0 to 4 boxes a day, with the chances 10%, 20%, 30%, 25% and 15%. The shape is crooked, and it has only five bars. Now add the days of a week, and then of a month. Before you move the slider, say what you expect: five crooked bars, only wider?</p>
<div data-fig="bell"></div>
<p>A bell appears, and it does not matter much what the single days look like. Why does addition forget the shape of its parts? The reason is counting. A total in the middle can come about in very many ways, with a strong day here and a weak day there. An extreme total can come about in only one way, because every day must be extreme. Two dice show it best: there are six ways to get 7, and only one way to get 12.</p>
<p>This is the <b>central limit theorem</b>: the sum of many independent parts comes close to one and the same shape, the [[normal distribution::The bell curve. It appears when many small independent parts are added. It is described by its average μ and its standard deviation σ]], if none of the parts is much larger than the others. {{obs}} The proof is too long for this lesson. But the condition is at least as important as the theorem, and most people forget it. Switch the figure to "Rare large customer". Now one single day can decide the month, and even after 30 days there is no bell.</p>
<div data-ask="19"></div>` },
  { id: 'curve', lens: 'math', title: 'One curve for all bells', html: R`
<p>Bells can be wide or narrow, and stand anywhere. Do we need a new table for each of them? No. They are all the same curve in another unit. Measure the distance from the average in standard deviations, as you did with the z-score in T3:</p>
$$Z = \frac{X - \mu}{\sigma}$$
<p>By the rules of T5, $E(Z) = \frac{\mu - \mu}{\sigma} = 0$ and $\sigma_Z = \frac{\sigma}{\sigma} = 1$, whatever $\mu$ and $\sigma$ were. So all bells become the same bell. It is called the standard normal distribution, and its curve is</p>
$$f(z) = \frac{1}{\sqrt{2\pi}}\, e^{-z^2/2}$$
<p>You will never calculate with this formula by hand. What you should know is how to read it: <b>the area under the curve is the chance</b>. The whole area is 1. The area to the left of $z$ is written $\Phi(z)$ ("phi"), and a computer gives it to you. Move the stock in the figure and watch how the area becomes a service.</p>
<div data-fig="area"></div>
${tab(['Distance from the average', 'Chance to be inside', 'Chance to be outside', 'Chebyshev allows (T5)'], [1, 2, 3].map(k => [`${k} σ`, pc(2 * Phi(k) - 1, k === 3 ? 1 : 0), pc(2 * (1 - Phi(k)), k === 3 ? 1 : 0), pc(1 / k / k, 0)]))}
<p>Look at the last two columns. Chebyshev holds for every shape, so it must be careful. If you know that the shape is a bell, you may be 5 to 40 times more exact. This is what knowledge of the shape is worth. And it is what you lose if you only <i>believe</i> that you know it. Part 6 will show how much this belief costs.</p>
<div data-ask="20"></div>` },
  { id: 'quantile', lens: 'math', title: 'Backwards: from the chance to the stock', html: R`
<p>The demand of a week is normal with $\mu = 200$ and $\sigma = 40$. Two kinds of questions are possible, and students mix them up all the time. So say first what is given and what is wanted.</p>
<p><b>Forwards</b>, the stock is given and the chance is wanted. We have 260 pieces, and we want to know whether this is enough. First measure the distance from the average: $z = \frac{260 - 200}{40} = 1.5$. Then look up its chance: $\Phi(1.5) = ${pc(Phi(1.5), 1).replace('%', '\\%')}$. So the stock is enough in about 14 of 15 weeks.</p>
<p><b>Backwards</b>, the chance is given and the stock is wanted. We want to have enough in 95% of the weeks. How many pieces? Find the $z$ that has 95% of the area on its left, and go back to pieces:</p>
$$q = \mu + z\,\sigma \qquad\qquad q = 200 + 1.645 \cdot 40 = ${plain(200 + 1.645 * 40, 0)}$$
${tab(['Enough in', ...ZT.map(([p]) => pc(p, p === .975 || p === .999 ? 1 : 0))], [['z', ...ZT.map(([, z]) => fmt(z, z === 2.326 || z === .842 || z === 1.645 || z === 1.282 ? 3 : 2))]])}
<p>The value $q$ is called a [[quantile::The value that is not exceeded with a given chance. The 95% quantile is enough in 95% of the cases]]. You know quantiles from T3, where you took them from data. Here they come from a formula. Data give you a quantile without an assumption. The formula gives you one for weeks that you have never seen, and for this it needs the shape.</p>
<p>Look at how $z$ grows. From 80% to 90% you need 0.44 more, from 90% to 99% another 1.04, and from 99% to 99.9% another 0.76 for a gain of less than one point. The last percents are the expensive ones, as the flights to Chicago have shown.</p>
<div data-ask="21"></div>
<div data-run="3"></div>` },
  { id: 'leadn', lens: 'math', title: 'Four days, and an old debt', html: R`
<p>If you add independent normal numbers, the result is again exactly normal. Together with the rules of T5, this is all you need for a lead time. The demand per day is normal with $\mu = 100$ and $\sigma = 30$, and the truck needs 4 days:</p>
$$\mu_4 = 400 \qquad \sigma_4 = 30\sqrt{4} = 60 \qquad q = 400 + 1.645 \cdot 60 = ${plain(400 + 1.645 * 60, 0)}$$
<p>There is a shortcut that looks right and is expensive. It calculates the stock for one day, $100 + 1.645 \cdot 30 = 149$, and multiplies by 4, which gives ${fmt(4 * (100 + 1.645 * 30))}. What is wrong with it? It would protect you against four bad days in a row, but bad days rarely come together, and you pay for ${fmt(4 * 1.645 * 30 - 1.645 * 60, 0)} pieces too many. The averages may be multiplied by 4. The spread may only be multiplied by 2, the root of 4.</p>
<p>Now I can pay an old debt. In D4 you multiplied the MAD by the strange number 1.4826, and I asked you to believe it. Here is the reason. The MAD is the distance that half of the values do not exceed. For a standard normal number, this distance $m$ must satisfy</p>
$$P(-m \le Z \le m) = 0.5 \quad\Rightarrow\quad \Phi(m) = 0.75 \quad\Rightarrow\quad m = ${plain(zq(.75), 4)}$$
<p>So for a bell, $\text{MAD} = 0.6745\,\sigma$, and therefore $\sigma = \text{MAD}/0.6745 = 1.4826 \cdot \text{MAD}$. This is where the strange number of D4 comes from. It is not magic, because it is right for bells and only for them.</p>
<div data-ask="22"></div>` },
  { id: 'borrow', lens: 'math', title: 'A bell for counts', html: R`
<p>The shapes of this lesson are relatives, and you can use one for another. A Poisson number with a large $\lambda$ is a sum of many small ones (you may cut the hour into minutes). So it must look like a bell, with $\mu = \lambda$ and $\sigma = \sqrt{\lambda}$. The same is true for a binomial number if $np$ and $n(1 - p)$ are both large. How good is the loan? For the noon hour with $\lambda = 9.1$, what is the chance of 15 orders or more?</p>
${tab(['Way', 'Calculation', 'Result'], [['Exact, Poisson', '1 − P(0) − … − P(14)', pc(1 - pC(9.1, 14), 1)], ['Bell, from 15', `z = (15 − 9.1)/3.02 = ${fmt(5.9 / Math.sqrt(9.1), 2)}`, pc(1 - Phi(5.9 / Math.sqrt(9.1)), 1)], ['Bell, from 14.5', `z = (14.5 − 9.1)/3.02 = ${fmt(5.4 / Math.sqrt(9.1), 2)}`, pc(1 - Phi(5.4 / Math.sqrt(9.1)), 1)]])}
<p>Why 14.5 and not 15? The bar for 15 orders is one unit wide, and it goes from 14.5 to 15.5. If you start at 15, you lose half of the bar. This small shift is called the <b>half-step correction</b>.</p>
<p>It helps, but the bell is still too low here. The Poisson distribution has a longer right tail. Try 20 orders or more: exactly ${pc(1 - pC(9.1, 19), 2)}, with the bell ${pc(1 - Phi(10.4 / Math.sqrt(9.1)), 2)}. In the middle the bell is good. Far out it is wrong by a factor. For a description of the normal day this does not matter. But planners live far out, because their job is the bad day. Remember this for the next part.</p>
<div data-ask="23"></div>` },
  { id: 'drill4', lens: 'math', title: 'Practice: the bell', html: R`<div data-drills="18-23"></div>` },
  /* ================= Part 6 ================= */
  { id: 'promise', lens: 'sc', title: 'The formula makes a promise', html: R`
<p>Most textbooks of inventory management contain this formula: to be able to deliver in 95% of the weeks, keep $\mu + 1.645\,\sigma$. You can now derive it yourself. It is a promise: only 5% of the weeks will go wrong. The derivation is correct, and it contains one assumption, the bell.</p>
<p>Does the formula keep its promise? Take the 500 real products with 48 weeks each. {{ret}} For each product, calculate $\mu$ and $\sigma$ from its own weeks, then the stock, and count the weeks in which the demand was higher. The demand is what was sold, so it is a little too low if something was missing (S3). In the figure, raise the promise and compare the two bars.</p>
<div data-fig="cover"></div>
<p>At 95%, ${pc(missIn(.95), 1)} of the weeks go wrong, not 5%. This is not bad. At 99%, it is ${pc(missIn(.99), 1)}, not 1%. That is four times as many. <b>The higher the promise, the worse it is broken.</b> A company that asks for more safety gets a formula that is more and more wrong.</p>
<div data-ask="24"></div>
<div data-run="4"></div>` },
  { id: 'tails', lens: 'data', title: 'Why it breaks far out', html: R`
<p>Why does the formula fail at the high promises and not at the low ones? Count how often the real weeks lie far above their average, and compare with the bell:</p>
${tab(['Above the average by more than', 'Bell', 'Real weeks', 'Factor'], [1, 2, 3, 4].map(k => [`${k} σ`, pc(1 - Phi(k), k < 2 ? 1 : k < 4 ? 2 : 4), pc(far(k), 1), `${fmt(far(k) / (1 - Phi(k)), k < 3 ? 1 : 0)}`]))}
<p>At one standard deviation, reality is even calmer than the bell. In most weeks nothing special happens. But at three, real weeks are ${fmt(far(3) / (1 - Phi(3)), 0)} times as frequent as the bell allows, and at four they are hundreds of times as frequent. So real demand is not simply "wilder". It is calmer <b>and</b> wilder, with many quiet weeks and a few giants.</p>
<p>You already know the reason from Part 3. The pieces are a compound number. Most weeks have a few small orders. From time to time a customer orders 200 pieces. One single part of the sum is much larger than all others. That is exactly the condition that the central limit theorem does not allow, and nobody has checked it.</p>
<p>There is a second sign, and you can check it in ten seconds. The bell has no lower end, so for our products with their large $\sigma$ it gives negative demand a real chance. For the middle one of the 500 products, the formula believes that the demand is <b>below zero in ${pc(NEG, 0)} of the weeks</b>. But no customer orders minus 12 mugs.</p>
<div class="key"><p>A quick test: if $\sigma$ is larger than about a third of $\mu$, the bell reaches below zero. Then do not trust its high quantiles.</p></div>
<div data-ask="25"></div>` },
  { id: 'next', lens: 'data', title: 'And we have cheated', html: R`
<p>The result was bad, and I must confess that the test was too kind. We calculated $\mu$ and $\sigma$ from 48 weeks, and then we judged the stock with the <b>same</b> 48 weeks. The large weeks were already inside $\sigma$. In real life you do not know them yet. It is like an exam in which the students have seen the questions.</p>
<p>A fair test uses only the past. Take weeks 1 to 24 for the calculation, and judge with weeks 25 to 36. (The weeks before Christmas are left out, so the test is still kind.) Switch the figure above to "New weeks":</p>
${tab(['Promise', 'Should go wrong', 'Same weeks', 'New weeks'], [.9, .95, .99].map(q => [pc(q), pc(1 - q), pc(missIn(q), 1), `<b>${pc(missOut(q), 1)}</b>`]))}
<p>A promise of 99% becomes ${pc(1 - missOut(.99), 0)}. The number of bad weeks is ${fmt(missOut(.99) / .01, 0)} times as large as promised. A part of the error comes from the shape, and a part comes from the fact that the world has moved on.</p>
<p>This is a rule for your whole life with data: <b>never judge a method with the numbers from which it has learned</b>. In K2 it will get a name and a fixed procedure.</p>
<div data-ask="26"></div>` },
  { id: 'learn', lens: 'data', title: 'Learn from your own mistakes', html: R`
<p>What can you do if the shape is not a bell? You could look for a better formula. There is a more honest way. If the $z$ from the bell does not work, take a $z$ from experience. T5 gave you the hint: safety stock must come from the errors of the forecast, not from the demand. So collect your own errors:</p>
<ol><li>Pretend that it is week 12. Calculate $\mu$ and $\sigma$ for each product from weeks 1 to 12.</li><li>Look at weeks 13 to 24. For each of these ${fmt(ERR.length)} weeks, write down how many standard deviations the demand was above the average.</li><li>Take the 95% quantile of this list. This is your real $z$.</li></ol>
<p>The bell says ${fmt(1.645, 2)}. Experience says <b>${fmt(LZ[.95], 2)}</b>. For 99%, the bell says ${fmt(2.33, 2)}, experience <b>${fmt(LZ[.99], 1)}</b>. After the last section you know what must come now. These numbers have learned from weeks 13 to 24, so they must be judged elsewhere. Use them for weeks 25 to 36, which nobody has seen yet, with $\mu$ and $\sigma$ from weeks 13 to 24:</p>
${tab(['Promise', 'Goes wrong with the z of the bell', 'Goes wrong with the learned z'], [.9, .95, .99].map(q => [pc(q), pc(missZ(zq(q)), 1), pc(missZ(LZ[q]), 1)]))}
<p>Much better, but still not what was promised. The world of weeks 25 to 36 was not the world of weeks 13 to 24. No formula can repair that.</p>
<p>And look at the price. For 99% you would need ${fmt(LZ[.99], 1)} standard deviations of safety stock in place of 2.3, four times as much. The true message is not "use a better distribution". It is: <b>for such products, 99% is very expensive, and the bell was hiding it from you.</b></p>
<div data-ask="27"></div>` },
  { id: 'offer', lens: 'sc', title: 'What to offer instead', html: R`
<p>Your boss wants 99% for all products. "The software can do it. I only have to change one number." You have now seen what this number will do. But "it does not work" is not an answer that helps a boss, so what can you offer him?</p>
<p>The strongest offer attacks the cause. The tail is made by a few giant orders, so <b>separate the giants</b>. Promise 99% for normal orders, for example up to 24 pieces, and for larger orders promise a date. This cuts the tail, and with it the reason of the problem, and it costs nothing but a conversation.</p>
<p>The second offer questions the target. In S4 you derived which chance of a stock-out is right for a product: $\frac{hQ}{bD}$. For many products it is not 1%, so <b>choose the level for each product</b>. Only the third offer changes the mathematics. For slow products, use Poisson if the ratio of variance and average is near 1. If the ratio is larger, use the negative binomial distribution. It is a Poisson distribution whose $\lambda$ is itself uncertain, as in Part 3. And whatever you choose, <b>measure the promise</b>. Report every month: promised 95%, delivered 91%. It costs one line of code, and it ends every discussion about formulas.</p>
<p>How important is the shape? Syntetos, Babai and Altay tested five distributions on more than 12,000 spare parts of two armed forces and an electronics company. The normal distribution fitted well for only about one part in nine. Poisson fitted well for 33% to 60% of them, depending on the company, and the negative binomial for 71% to 82%. In a simulation of the stock, the bell was acceptable at a target of 90%, but not at 95% and 99%. {{syn}} It is the same picture as with our mugs and doormats.</p>
<div data-essay="2"></div>` },
  { id: 'drill5', lens: 'math', title: 'Practice: promises and tails', html: R`<div data-drills="23-27"></div>` },
  /* ================= Part 7 ================= */
  { id: 'predict', lens: 'data', title: 'Let the formula predict, then count', html: R`
<p>Part 6 used a shape without checking it, and it was expensive. How do you check? The best method is simple: let the formula predict, and then count. Two products of the shop sell exactly the same: ${fmt(mean(PAR), 2)} pieces a week on average, ${sum(PAR)} in 48 weeks. One is a black parasol, the other a candle holder with a love bird. A planner would give both the same stock. Should he?</p>
<p>Take a Poisson distribution with $\lambda = ${plain(mean(PAR), 2)}$. It predicts how many of the 48 weeks have 0, 1, 2 or more pieces, namely $48 \cdot P(k)$ for each number $k$. Then count the real weeks and compare:</p>
${tab(['Pieces in a week', '0', '1', '2', '3', '4', '5 or more', 'Variance / average'], [['Predicted', ...[0, 1, 2, 3, 4].map(k => fmt(48 * po(mean(PAR), k), 1)), fmt(48 * (1 - pC(mean(PAR), 4)), 1), '1'], ['Parasol', ...hist(PAR, 5), fmt(rat(PAR), 1)], ['Love bird', ...hist(LOVE, 5), fmt(rat(LOVE), 1)]])}
<p>The parasol follows the prediction. Not exactly, but the differences are of the size that luck makes. The love bird does not. In ${hist(LOVE, 5)[0]} weeks nothing was sold, and in one week ${Math.max(...LOVE)} pieces. This is not a product with a demand of 1.5 a week. It is a product that sometimes has a customer. For the parasol, a small stock and a rule are enough. For the love bird, the average describes no week at all, and it would be better to know the customer.</p>
<p>The two fastest checks need no table. The first is the ratio of variance and average. The second is the number of zeros. Poisson predicts $n \cdot e^{-\lambda}$ weeks without a sale, here ${fmt(48 * Math.exp(-mean(PAR)), 0)}, so count them. If there are many more, the demand comes in lumps.</p>
<div data-ask="28"></div>` },
  { id: 'qq', lens: 'data', title: 'A picture that is straight when all is well', html: R`
<p>A table of counts works for small numbers. For numbers that are not small counts, use a picture. The idea is the one of the logarithmic axis in Part 4: draw the data so that the right shape becomes a straight line, because lines are easy to judge.</p>
<p>Sort your $n$ values. The smallest one stands for the first part of the distribution, the largest one for the last part. The value number $i$ should lie at the quantile $\frac{i - 0.5}{n}$. So draw each value against the $z$ that the bell has at this place. This is a [[Q–Q plot::A picture that compares the sorted data with the quantiles of a distribution. If the data have this shape, the points lie on a straight line]]. If the data are normal, then value $= \mu + z\sigma$. This is the equation of a line. So the points lie on a straight line, and its slope is $\sigma$. Go through the five data sets, and say for each one whether you would trust a bell, and where not.</p>
<div data-fig="qq"></div>
<p>How do you read it? Forget single points and look at the ends, because there the decisions are made. If the right end bends <b>upwards</b>, the large values are larger than a bell allows: a heavy right tail. If the left end lies flat at the bottom, there is a border, usually zero. Small waves are luck, above all at the two ends.</p>
<div data-ask="29"></div>
<div data-run="5"></div>` },
  { id: 'factors', lens: 'math', title: 'When effects multiply', html: R`
<p>In the figure, the sizes of the 500 products were far from a line, and their logarithms were almost on it. This cannot be luck with 500 values. What is the reason?</p>
<p>Think about how a product becomes large. A good place in the catalog gives it 30% more, and a good photo another 20%. Then a magazine writes about it, and the sales double. These effects do not add pieces. They <b>multiply</b>. Take the logarithm, and the product becomes a sum: $\ln(X) = \ln(f_1) + \ln(f_2) + \dots$ And you know from Part 5 that a sum of many parts looks like a bell. So $\ln(X)$ is normal, and $X$ itself is called [[lognormal::A positive number whose logarithm is normal. It appears when many effects multiply. It has a long right tail]]. This is why T2 promised you that logarithms would come back.</p>
<p>For the logarithms of our products, $m = ${plain(LM, 2)}$ and $s = ${plain(LS, 2)}$. With these two numbers, the model can predict things that we can check. The middle product (median) should sell $e^m$: ${fmt(Math.exp(LM), 0)} pieces, in reality ${fmt(Stat.q(MU, .5), 0)}. The average should be much higher, $e^{m + s^2/2}$: ${fmt(Math.exp(LM + LS * LS / 2), 0)}, in reality ${fmt(mean(MU), 0)}. (The proof needs an integral, so take it as given.) For a quantile, go to the logarithm, use the bell, and come back: $e^{m + zs}$. For 95% this is ${fmt(Math.exp(LM + 1.645 * LS), 0)} pieces, in reality ${fmt(Stat.q(MU, .95), 0)}.</p>
<p>The model is not exact. The very largest products are a bit smaller than it says. But it describes 500 products with two numbers. Sizes and durations often have this shape, in very different sciences. {{lim}} In the bank's call center, the lengths of the calls were very close to lognormal, not exponential, as the usual theory of queues assumes. {{bgm}} And it explains the Pareto curve from S4: where effects multiply, a few products make most of the money.</p>
<div data-ask="30"></div>` },
  { id: 'large', lens: 'data', title: 'Good enough for what?', html: R`
<p>We say "almost on the line" and "of the size that luck makes". Is this science? There are formal tests, and you will learn them in T10. But they have a surprising property. With 20 values, almost every shape passes, because luck is large. With a million values, almost every shape fails, because no real thing follows a formula exactly. So a test tells you as much about the number of your data as about the shape.</p>
<p>Brown and colleagues had 48,000 calls. Their test said clearly: this is not exactly exponential. Then they looked at the size of the deviation. It was tiny, and with 22,000 calls nobody would have seen it. They kept the model, and they were right. {{bgm}}</p>
<p>So do not ask "is it true?", because no model is true. Ask three other questions, which are all about your decision:</p>
<ol><li><b>Where do I need it?</b> For the average day, almost any shape is good. For a promise of 99%, only the tail counts, and there the shapes differ most.</li><li><b>Would another shape change my decision?</b> Calculate the stock with both. If you get 6 pieces and 7 pieces, stop thinking.</li><li><b>Do I need a shape at all?</b> If you have 1,000 similar cases, take the quantile from the data (T3). A formula is a help when data are few. It fills the gaps with an assumption.</li></ol>
<div data-ask="31"></div>` },
  { id: 'drill6', lens: 'math', title: 'Practice: does it fit?', html: R`<div data-drills="27-31"></div>` },
  /* ================= Part 8 ================= */
  { id: 'spare', lens: 'sc', title: 'The pump that costs 4,000 euros', html: R`
<p>Now use everything for one expensive decision. A mine has many pumps of the same kind. Together they have ${FAIL} failures a month. A new pump costs 4,000 euros and needs ${LEADM} months to arrive. Each time one fails, you take a pump from the shelf and order a new one <b>at once</b>, one for one. If the shelf is empty, a line stands still, and this costs ${fmt(WAITC)} euros a month. Keeping a pump costs ${HOLD} euros a month (24% a year, S4). With how many pumps should you start?</p>
<p>Begin with the story and not with a formula. Call the number $S$. All pumps are always in one of two places, on the shelf or on the way to you. How many are on the way? Exactly those that failed in the last ${LEADM} months, because each failure starts an order that takes ${LEADM} months. There are many pumps, and each has a small chance to fail, so this number $N$ is Poisson with the average $${FAIL} \times ${LEADM} = ${PIPE}$. It is Little's law again.</p>
<p>So the shelf follows from $N$. If $N \le S$, then $S - N$ pumps lie on the shelf. If $N > S$, then $N - S$ lines stand still and wait. In the figure, begin with 2 pumps, exactly the average, and look for the cheapest number.</p>
<div data-fig="spare"></div>
<p>With 2 pumps you have enough only ${pc(pC(2, 2), 0)} of the time. The average is a bad plan here for the same reason as at the dock. Ordering one for one is the right rule for expensive parts that fail rarely. Sherbrooke's famous model for the spare parts of airplanes, from 1968, uses it too. {{she}}</p>
<div data-ask="32"></div>` },
  { id: 'ratio', lens: 'math', title: 'Find the best S without trying', html: R`
<p>Can we find the best $S$ without trying? You know the method by now: ask only about one more pump. What changes if you have $S + 1$ instead of $S$? Look at any moment. If $N \le S$, nobody needs the new pump now, so it lies on the shelf and costs $h = ${HOLD}$ a month. If $N \ge S + 1$, a line is waiting, and the new pump lets it run and saves $b = ${WAITC}$ a month.</p>
<p>So one more pump is worth it as long as $h \cdot P(N \le S) < b \cdot \big(1 - P(N \le S)\big)$. Bring all $P$ to one side:</p>
$$P(N \le S) < \frac{b}{b + h} = \frac{${WAITC}}{${WAITC + HOLD}} = ${pc(RATIO, 1).replace('%', '\\%')}$$
<div class="key"><p>The best $S$ is the smallest one with $P(N \le S) \ge \dfrac{b}{b + h}$. The fraction is called the [[critical ratio::The cost of having too little, divided by the cost of too little plus the cost of too much. The best stock is the quantile at this level]].</p></div>
${tab(['S', ...[0, 1, 2, 3, 4, 5, 6].map(String)], [['P(N ≤ S)', ...[0, 1, 2, 3, 4, 5, 6].map(k => k === BEST(2, RATIO) ? `<b>${pc(pC(2, k), 1)}</b>` : pc(pC(2, k), 1))]])}
<p>The first value that reaches ${pc(RATIO, 1)} is <b>$S = ${BEST(2, RATIO)}$</b>. Two and a half times the average, although a pump costs 4,000 euros. The standing line is so expensive.</p>
<p>Notice what has happened to the service level. In Part 6 the boss wanted to choose it. Here nobody chooses it. It <b>follows</b> from the two costs. This is one thought that runs through the whole stage: the milk in T3, the alarm in T4, the fruit boxes in T5, the trucks in Part 1, and now the pumps. Always two mistakes with different prices, and always the same fraction. It is one of the most important ideas of inventory theory, and S8 is only about it.</p>
<div data-ask="33"></div>
<div data-run="6"></div>` },
  { id: 'dice', lens: 'tech', title: 'How does a computer roll the dice?', html: R`
<p>What do you do when a problem is too complicated for a formula, for example with pumps of two kinds and a mechanic who is sometimes ill? You let a computer play the future many times. For this it needs random numbers with a given shape. But a computer can only make one kind: numbers $U$ between 0 and 1, where every place is equally likely. How do you get a waiting time from this?</p>
<p>Go backwards, as with the quantile. A number $U$ between 0 and 1 can be read as a chance. So ask which time $t$ has exactly the chance $U$ on its left:</p>
$$1 - e^{-\lambda t} = U \quad\Rightarrow\quad e^{-\lambda t} = 1 - U \quad\Rightarrow\quad t = -\frac{\ln(1 - U)}{\lambda}$$
<p>Why is this right? The time is below some $t_0$ exactly when $U$ is below $1 - e^{-\lambda t_0}$. And the chance that $U$ lies below a number between 0 and 1 is this number itself. So $P(T \le t_0) = 1 - e^{-\lambda t_0}$, as we wanted. Throw some numbers in the figure, and look at where the points gather below.</p>
<div data-fig="dice"></div>
<p>Where the curve is steep, many values of $U$ hit a short piece of time, so the points come close together. Where it is flat, they are far apart. The curve translates "equally likely" into the shape that you want. This works for <b>every</b> distribution: throw $U$, and go from the chance back to the value. For the bell it is $\mu + z\sigma$, with the $z$ that belongs to $U$. For the bell, computers often use a faster trick, but the result is the same. In R9 you will build whole warehouses from such throws.</p>
<div data-ask="34"></div>
<div data-run="7"></div>` },
  { id: 'which', lens: 'sc', title: 'Which one do I take?', html: R`
<p>You have met five shapes. In an exam you are told which one to use, but in a company nobody tells you. Many analysts then let a program try all shapes and take the one that fits best. After Part 6 you know why this is dangerous: a good fit to old data says little about the far end. So do not begin with the data. Begin with the story, and ask how this number is made:</p>
<div class="scroll"><table><thead><tr><th>How the number is made</th><th>Shape</th><th>Quick check</th></tr></thead><tbody>
<tr><td>A fixed number of tries, each one yes or no</td><td>Binomial, $n$ and $p$</td><td>Same chance? Independent? Variance near $np(1-p)$?</td></tr>
<tr><td>Events in a period, from many sources</td><td>Poisson, $\lambda$</td><td>Variance near the average? Number of zeros near $n e^{-\lambda}$?</td></tr>
<tr><td>The time until the next event</td><td>Exponential, $\lambda$</td><td>No wear? Standard deviation near the average?</td></tr>
<tr><td>A sum of many small parts</td><td>Normal, $\mu$ and $\sigma$</td><td>No giant part? $\mu$ larger than $3\sigma$, or negative values possible?</td></tr>
<tr><td>Many effects that multiply, sizes and amounts</td><td>Lognormal, $m$ and $s$</td><td>Straight Q–Q plot of the logarithms?</td></tr>
<tr><td>None of these, or a mixture</td><td>The data themselves</td><td>Enough similar cases for the quantile you need?</td></tr></tbody></table></div>
<p>The third column is there because a story can be wrong. The story proposes, and the check decides.</p>
<p>All shapes in this lesson grow out of one idea, a small yes or no. If you count many of them, you get the binomial. If there are very many and each has a tiny chance, it becomes Poisson. The time between the events is exponential. A large sum is normal, and if the logarithms add up, the number itself is lognormal. If you remember this family, you do not have to learn the formulas by heart, because you can derive each of them from the one before.</p>
<div data-ask="35"></div>
<div data-essay="3"></div>` },
  { id: 'drill7', lens: 'math', title: 'Practice: decisions', html: R`<div data-drills="31-35"></div>` }],
  mine: [[R`Explain it`, R`A colleague says: "The machine has run for a year without a failure, so it will fail soon, let us replace the part today." Explain in which case he is right and in which case he wastes money, and how he can find out.`], [R`Use it`, R`Choose something that you can count for a week (messages per hour, buses, customers in a shop). Predict its shape from the way it is made, count it, and compare the variance with the average.`], [R`Doubt it`, R`Your software offers a field "service level" with the value 99%. Write down the assumptions that must be true so that this number means what it says. Which one would you check first?`]],
  asks: [
    { q: '20 places, and each booked truck comes with 90%. You accept exactly 20 bookings. How many places stay empty on average?', num: 2, tol: .01, hint: 'Each of the 20 trucks is missing with 10%.', why: '$20 \\times 0.1 = 2$. Two gangs of workers wait every morning, 80 euros a day.' },
    { q: 'Five trucks have booked, each comes with 80%. In how many ways can exactly three of them come?', num: 10, tol: .01, hint: 'Choose the three that come: $\\binom{5}{3}$.', why: '$\\frac{5 \\cdot 4 \\cdot 3}{3 \\cdot 2 \\cdot 1} = 10$. Each way has the chance $0.8^3 \\cdot 0.2^2 = 0.0205$, together 20.5%.' },
    { q: 'Which number is binomial?', opts: [['The wrong lines among 50 lines, if each line is wrong with 1%, independent of the others', 'A fixed number of tries, yes or no, one chance.'], ['The boxes until you find the first broken one', 'Here the number of tries is not fixed. It is the result.'], ['The broken boxes in a sample of 5 from a pallet with only 10 boxes', 'You do not put boxes back, so the chance changes with each box. In T4 you had another formula for this. For a large pallet the difference is tiny.']] },
    { q: 'A picker makes 1,000 lines a day, and each is wrong with 1%. What is the standard deviation of the number of wrong lines? One decimal.', num: Math.sqrt(9.9), tol: .06, hint: '$\\sqrt{np(1 - p)}$', why: '$\\sqrt{1000 \\cdot 0.01 \\cdot 0.99} = 3.1$, around an average of 10. So a day with 14 wrong lines is still normal luck.' },
    { q: `A hall for a training has 20 chairs. An empty chair costs nothing, but a person without a chair is very angry. How does the best number of bookings change?`, opts: [['It becomes 20: nobody too many is accepted', 'If an empty place costs 0, the limit $\\frac{0}{0 + b}$ is 0. No risk is worth it.'], ['It stays 21', 'The 21 came from the relation 40 to 150.'], ['It becomes 22, because 10% never come', 'This looks only at the average.']] },
    { q: 'For 60 days you counted how many of 20 booked trucks came. The average is 18, the variance 5.4. What do you conclude?', opts: [['The trucks are not independent, or the chance is not the same every day', 'The binomial formula gives $20 \\cdot 0.9 \\cdot 0.1 = 1.8$. The real variance is three times as large.'], ['Everything is fine, because the average is 90%', 'The average is right. The spread is not.'], ['There were too few days to say anything', 'With 60 days, a factor of 3 is far more than luck.']] },
    { q: 'Move the figure from 4 chances to 4,000. The average stays 2. What happens?', opts: [['The bars move, and then they stop at a fixed shape', 'With 100 chances you can hardly see a difference to 4,000. This fixed shape is what you will calculate next.'], ['The bars become lower and lower until nothing is left', 'They always add up to 1, and most of them stay near 2.'], ['The bars move to the right', 'The average is 2 in every case.']] },
    { q: 'A web server fails 0.5 times a month on average. What is the chance of a month without a failure? In percent, one decimal.', num: 100 * Math.exp(-.5), tol: .06, hint: '$P(0) = e^{-\\lambda}$', why: '$e^{-0.5} = 60.7\\%$. In Python: math.exp(-0.5).' },
    { q: 'One hospital has 9 emergencies a day, another one has 100. Both are Poisson. What is the relative spread of the second one, in percent?', num: 10, tol: .05, hint: '$\\frac{\\sqrt{\\lambda}}{\\lambda}$', why: '$10/100 = 10\\%$. For the small hospital it is $3/9 = 33\\%$. So the small one needs relatively more free beds for the same safety.' },
    { q: 'Call centers in two cities get 12 and 20 calls an hour, Poisson and independent. They are joined. What is the standard deviation of the calls per hour now? Two decimals.', num: Math.sqrt(32), tol: .006, hint: 'First the new λ.', why: '$\\lambda = 32$, so $\\sqrt{32} = 5.66$. Alone they had $3.46 + 4.47 = 7.93$ together.' },
    { q: 'You count calls per hour for 201 hours. For perfect Poisson numbers, up to which ratio (1 plus two standard deviations) is everything normal? One decimal.', num: 1.2, tol: .01, hint: '$\\sqrt{2/(n - 1)}$', why: '$\\sqrt{2/200} = 0.1$, so up to 1.2. More data make the test sharper.' },
    { q: 'The number of orders per day has an average of 50 and a variance of 150. A salesman promises a forecast "without error". What is the smallest variance that is still possible, if the orders of one day are Poisson?', num: 50, tol: .01, hint: 'Which of the two parts can a forecast remove?', why: 'Even if you knew $\\lambda$ of each day exactly, the luck remains: 50. So the standard deviation is at least 7.1 orders. Doubt everybody who promises less.' },
    { q: 'Every customer orders exactly 6 pieces, and the number of orders is Poisson. What is the ratio of variance and average for the pieces?', num: 6, tol: .01, hint: '$E(X^2)/E(X)$ with $X = 6$', why: '$36/6 = 6$. Even without any difference between the customers, boxes of 6 make the demand six times as wild.' },
    { q: 'A shop gets 6 orders an hour, Poisson. What is the chance that no order comes in the next 20 minutes? In percent, one decimal.', num: 100 * Math.exp(-2), tol: .06, hint: 'How many orders come in 20 minutes on average?', why: '$\\lambda t = 6 \\cdot \\frac{1}{3} = 2$, and $e^{-2} = 13.5\\%$.' },
    { q: 'A machine fails once in 10 weeks on average, at random. After how many weeks have half of such machines failed? One decimal.', num: 10 * Math.log(2), tol: .06, hint: '$e^{-t/10} = 0.5$. Take the logarithm.', why: '$10 \\cdot \\ln 2 = 6.9$ weeks. The other half needs much longer, and this pulls the average up to 10.' },
    { q: 'A light in the warehouse fails at random, once in 3 years on average. One lamp has worked for 5 years. The ladder is here today. Do you change it?', opts: [['No. It is as good as a new one', 'If it really fails at random. The ladder is a reason only if lamps get old.'], ['Yes. It is already 2 years over the average', 'The average is not a date of expiry. A third of all lamps live longer than 3 years.'], ['Yes, because the chance to fail is now higher', 'For the exponential distribution, it is the same at every age.']] },
    { q: 'On a logarithmic axis, the points of your waiting times are not a line. They bend downwards more and more. What does it mean?', opts: [['Long times are rarer than the formula says: the chance to end grows with the time', 'For machines this is wear. For buses it is a timetable.'], ['Long times are more frequent than the formula says', 'Then the points would lie above the line.'], ['There are not enough data', 'Few data make waves, not a steady bend.']] },
    { q: 'A service company sells a contract: "We change the filter every 3 months, before it fails." When is this a good offer?', opts: [['When the filters fail from dirt that collects over time', 'Then the failure rate rises with age, and a new filter is really better.'], ['When the filters fail at random', 'Then the new filter is not better than the old one. You pay for nothing.'], ['Always. Prevention is better than repair', 'Only if there is something to prevent.']] },
    { q: 'A line has three machines in a row. They fail once in 30, 60 and 20 days on average, at random. If one stops, the line stops. How many days does the line run on average?', num: 10, tol: .01, hint: 'Add the rates: $\\frac{1}{30} + \\frac{1}{60} + \\frac{1}{20}$.', why: '$\\frac{2 + 1 + 3}{60} = \\frac{1}{10}$ per day, so 10 days. It is less than the time of the worst machine alone.' },
    { q: 'Which total looks most like a bell?', opts: [['The weight of 200 parcels from many different customers', 'Many parts, independent, and none is much larger than the rest.'], ['The sales of a week in which one customer orders 80% of everything', 'One part decides the sum.'], ['The number of trucks, if a closed bridge stops all of them together', 'The parts are not independent.']] },
    { q: 'What is the chance to be more than 2σ <b>above</b> the average? In percent, one decimal.', num: 100 * (1 - Phi(2)), tol: .06, hint: 'Outside of 2σ on both sides: 4.6%. The bell is symmetric.', why: 'Half of 4.6%: 2.3%. For a stock, only the upper side is a problem.' },
    { q: 'A weekly demand is normal with an average of 500 and σ = 80. How many pieces are enough in 99% of the weeks? (z = 2.326)', num: 500 + 2.326 * 80, tol: .6, hint: '$\\mu + z\\sigma$', why: '$500 + 2.326 \\cdot 80 = 686$.' },
    { q: 'The demand per day is normal, average 50, σ = 12. The lead time is 9 days. What is the standard deviation of the demand in this time?', num: 36, tol: .05, hint: 'Variances add up: $9 \\cdot 12^2$.', why: '$12 \\cdot \\sqrt{9} = 36$, not $9 \\cdot 12 = 108$.' },
    { q: 'You calculate with the bell how often a counter gets more than 30 customers an hour, with λ = 25. At which number do you start?', num: 30.5, tol: .001, hint: '"More than 30" begins with the bar of 31.', why: 'The bar for 31 goes from 30.5 to 31.5. So $z = (30.5 - 25)/5 = 1.1$.' },
    { q: 'The formula promises 99%, and 3.9% of the weeks go wrong. Your customer checks 50 weeks. How many bad weeks does he expect, and how many does he see on average?', opts: [['He expects 0 or 1, and sees 2', '$50 \\times 0.01 = 0.5$ and $50 \\times 0.039 = 1.95$. He will ask questions.'], ['He expects 5 and sees 4', 'This would be a promise of 90%.'], ['He sees no difference, because both are small', 'Four times as many failures is what customers remember.']] },
    { q: 'A product sells 20 pieces a week on average, with σ = 25. Before you use the bell, what do you notice?', opts: [['Zero is only 0.8σ below the average. The bell gives 21% of the weeks a negative demand', '$z = -20/25 = -0.8$ and $\\Phi(-0.8) = 21\\%$. This product needs another shape.'], ['Nothing. Average and σ are all you need', 'They are all you need <b>if</b> it is a bell.'], ['σ must be wrong, because it can never be larger than the average', 'It can. For demand with lumps it is normal.']] },
    { q: 'A student tests his forecast for sales with the same 12 months that he used to build it. The error is 2%. What is this number worth?', opts: [['Little. He must test it with months that the method has not seen', 'A method can learn past data by heart, with their luck.'], ['It is reliable, because 12 months are a full year', 'The length does not repair it.'], ['It is reliable if the error is below 5%', 'A small error on known data is easy to get.']] },
    { q: 'The learned z for 95% is 2.8, and the bell says 1.645. What does the 2.8 contain that 1.645 does not?', opts: [['The heavy tail, and the mistakes in μ and σ from only 12 weeks', 'Both make real deviations larger than the formula expects.'], ['A higher service level', 'Both stand for 95%.'], ['The growth of the shop before Christmas', 'These weeks were not used.']] },
    { q: 'A slow product sells 0.5 pieces a week on average. In 40 weeks, how many weeks without a sale do you expect, if it is Poisson? One decimal.', num: 40 * Math.exp(-.5), tol: .06, hint: '$n \\cdot e^{-\\lambda}$', why: '$40 \\cdot 0.6065 = 24.3$. If you count 35, the few customers buy several pieces at a time.' },
    { q: 'In a Q–Q plot, the points on the right end lie clearly above the line. You use the bell for a 99% stock. What will happen?', opts: [['The stock will be too small', 'The large values are larger than the bell believes.'], ['The stock will be too large', 'Then the points would lie below the line.'], ['Nothing, because the middle fits', 'A 99% stock lives at the right end, not in the middle.']] },
    { q: 'The logarithm (ln) of the order value is normal with m = 5 and s = 1. What is the median order value? One decimal.', num: Math.exp(5), tol: .06, hint: 'Half of the logarithms lie below 5.', why: '$e^5 = 148.4$. The average is higher: $e^{5.5} = 244.7$.' },
    { q: 'You need a stock for 90% of the weeks. Poisson says 7 pieces, the negative binomial says 8. A test cannot decide which one is right. What do you do?', opts: [['Take 8 if a missing piece is expensive, 7 if not, and go on', 'The difference is one piece. More analysis costs more than it brings.'], ['Collect data for another year', 'For one piece?'], ['Use the average of 7.5', 'There is no half piece, and the question was not that important.']] },
    { q: `Another part fails 3 times a month in the whole mine and needs 2 weeks to arrive (half a month). How many are on the way on average?`, num: 1.5, tol: .001, hint: 'Rate times time.', why: '$3 \\times 0.5 = 1.5$. The number on the way is Poisson with $\\lambda = 1.5$.' },
    { q: 'A standing line costs 900 euros a month, keeping the part 100. What is the critical ratio, in percent?', num: 90, tol: .01, hint: '$\\frac{b}{b + h}$', why: '$900/1000 = 90\\%$. Take the smallest $S$ whose Poisson sum reaches 90%.' },
    { q: 'A computer throws U = 0.5. The waiting time has the rate λ = 0.2 per week. Which time does it write down? In weeks, one decimal.', num: Math.log(2) / .2, tol: .06, hint: '$-\\ln(1 - U)/\\lambda$', why: '$0.693/0.2 = 3.5$ weeks. It is the median: half of all times are shorter.' },
    { q: 'A container ship is late. The delay is the sum of many small things: waiting at two canals, weather on 25 days, work in three ports. But sometimes a strike adds 14 days. Which shape?', opts: [['A bell for normal trips, and the strike as a separate event with its own chance', 'This is a mixture. T5 showed such a truck, with two hills.'], ['A bell for everything, because it is a sum', 'The strike is much larger than all other parts.'], ['Exponential, because it is a time', 'The exponential distribution is for waiting without memory. The most common delay would be zero.']] }],
  essays: [
    { q: `The boss of the warehouse has read that airlines sell more seats than they have. He wants to accept 24 bookings for the ${DOCK} places from now on, "because the trucks have to pay for it, not we". Write 90 to 150 words. Use the numbers of this part.`, min: 45, answer: R`<p>With 24 bookings, more than 20 trucks will come on ${pc(1 - bC(24, COME, DOCK), 0)} of the mornings. This is not an exception any more, it is the normal case. If we count ${TURN} euros for each truck that must come back, we lose about ${fmt(dockCost(24))} euros per morning. With 21 bookings it is ${fmt(dockCost(21))}.</p><p>It may look as if the carriers pay this, and not we. But they will write the waiting time into their next price, or they will come late on purpose. Both cost us more than an empty place.</p><p>I propose 21 bookings, and one small step more: a message on the evening before that asks each driver to confirm. If fewer trucks are missing, we do not need the trick at all. We should also check our numbers of the last three months. If trucks are often missing together, even 21 may be too risky.</p>`, points: ['You used the chance of too many trucks, not only the average.', 'You compared 24 with 21 in money.', 'You explained why costs of the carrier come back to you.', 'You offered something better than a no.', 'You mentioned that the trucks may not be independent.'] },
    { q: 'The shop wants one packing team for the hour from 12 to 13, with an average of 9.1 orders. The manager says: "Plan for 9 orders. If more come, the team was lazy." Explain in 80 to 130 words why this is unfair, and what you would plan.', min: 40, answer: R`<p>Nobody decides together how many orders come in an hour. Thousands of customers each have a tiny chance to order. So the number moves around its average, with a standard deviation of about 3. We checked this on 56 real days: the average is 9.1 and the variance 9.3, just as the theory says.</p><p>So more than 9 orders come on ${pc(1 - pC(M12, 9), 0)} of the days, although nobody did anything wrong. The team cannot change this.</p><p>I would plan for 14 orders. This is enough on ${pc(pC(M12, 14), 0)} of the days. In quiet hours, the team prepares boxes. We should judge the team by the time per order, which it can influence, and not by the number of orders, which it cannot.</p>`, points: ['You said where the variation comes from.', 'You used the standard deviation or a chance.', 'You proposed a number above the average, with a reason.', 'You separated what the team can influence from what it cannot.'] },
    { q: 'Your boss writes: "From Monday, set the service level to 99% for all 500 products. The software can do it." Answer him in 110 to 170 words.', min: 55, answer: R`<p>I can change the number today. But the software will not keep the promise. It assumes that demand follows a bell curve. I tested this with our own data. With a setting of 99%, about ${pc(missOut(.99), 0)} of the weeks still went wrong, not 1%. The reason is a few very large orders, which the formula treats as almost impossible.</p><p>To reach a true 99%, we would need several times the safety stock, for products that often earn very little.</p><p>I propose three steps. First, we promise 99% for normal orders of up to 24 pieces, and give a delivery date for larger ones. This removes most of the problem and costs nothing. Second, we set the high level only for products where a missing piece is expensive for the customer. Third, I will report every month what we promised and what we delivered, so that we do not depend on a formula.</p><p>May I show you the first list on Friday?</p>`, points: ['You did not just say yes or no.', 'You used a number from a fair test, with weeks that the method had not seen.', 'You gave the reason in simple words.', 'You offered steps that the boss can accept.', 'You will measure the result.'] },
    { q: 'Choose three uncertain numbers from your own life or work, for example the minutes until the next bus, the messages per hour, or what you spend per week. For each one, say how the number is made, which shape you expect, and how you would check it. 90 to 160 words.', min: 45, answer: R`<p>1. Messages per hour in our group chat. Many people, each with a small chance to write: Poisson. But people answer each other, so messages come in groups. I expect a variance clearly above the average, and I would check this ratio with 50 hours.</p><p>2. Minutes until the next bus. If the buses came at random, the time would be exponential. But there is a timetable, so very long times should be missing. On a logarithmic axis, the points should bend downwards.</p><p>3. What I spend per week. Many small things that are added, so a bell. But sometimes I pay for a phone or a trip. Then one part is much larger than all others, and the bell fails. I would separate the large payments, and draw a Q–Q plot of the rest. Its left end may be flat, because I cannot spend less than zero.</p>`, points: ['For each number, you began with how it is made.', 'You named a shape and a reason.', 'You named one thing that could break it.', 'Each check can really be done with data.'] }],
  runs: [
    { task: 'Find the best number of bookings. For each <code>n</code>, <code>chance(n, k)</code> must be the binomial chance that exactly <code>k</code> of <code>n</code> trucks come. Complete the function.', start: R`from math import comb

places, p = 20, 0.9
idle, turned_away = 40, 150

def chance(n, k):
    return 

result = {}
for n in range(20, 26):
    cost = 0
    for k in range(n + 1):
        empty = max(places - k, 0)
        too_many = max(k - places, 0)
        cost += chance(n, k) * (idle * empty + turned_away * too_many)
    result[n] = cost
    print(n, "bookings:", round(cost, 1))

best = min(result, key=result.get)
print("best:", best)`, check: R`
assert abs(sum(chance(20, k) for k in range(21)) - 1) < 1e-9, "All chances together must be 1. Do you have the number of ways, p**k and (1 - p)**(n - k)?"
assert best == 21 and abs(result[21] - ${plain(dockCost(21), 6)}) < 1e-3, "The best number should be 21."`, hint: '<code>comb(n, k) * p**k * (1 - p)**(n - k)</code>', answer: R`from math import comb

places, p = 20, 0.9
idle, turned_away = 40, 150

def chance(n, k):
    return comb(n, k) * p**k * (1 - p)**(n - k)

result = {}
for n in range(20, 26):
    cost = 0
    for k in range(n + 1):
        empty = max(places - k, 0)
        too_many = max(k - places, 0)
        cost += chance(n, k) * (idle * empty + turned_away * too_many)
    result[n] = cost
    print(n, "bookings:", round(cost, 1))

best = min(result, key=result.get)
print("best:", best)`, done: 'Set <code>p</code> to 0.85. One more booking is worth it. Then set <code>turned_away</code> to 40: now both mistakes cost the same.' },
    { files: 1, task: `Test the fingerprint for every hour. The table <code>counts</code> has one row for each of the ${DAYT.length} days and one column for each hour. Calculate <code>ratio</code>: the variance of each column, divided by its average.`, start: R`import pandas as pd

a = pd.read_csv("arrivals.csv")          # one row per order: day, minute of the day
a["hour"] = a["minute"] // 60
print(a.head(3))

counts = a.groupby(["day", "hour"]).size().unstack(fill_value=0)
counts = counts.loc[:, 8:17]             # from 8 to 18 o'clock

ratio = 

table = pd.DataFrame({"average": counts.mean(), "variance": counts.var(), "ratio": ratio})
print(table.round(2))`, check: R`
assert abs(ratio[12] - ${plain(rat(NOON), 6)}) < 1e-4, "pandas calculates .var() and .mean() for each column. Divide one by the other."
assert len(ratio) == 10, "There should be one ratio for each of the ten hours."`, hint: '<code>counts.var() / counts.mean()</code>', answer: R`import pandas as pd

a = pd.read_csv("arrivals.csv")          # one row per order: day, minute of the day
a["hour"] = a["minute"] // 60
print(a.head(3))

counts = a.groupby(["day", "hour"]).size().unstack(fill_value=0)
counts = counts.loc[:, 8:17]             # from 8 to 18 o'clock

ratio = counts.var() / counts.mean()

table = pd.DataFrame({"average": counts.mean(), "variance": counts.var(), "ratio": ratio})
print(table.round(2))`, done: 'Values from about 0.6 to 1.4 are normal luck for 56 days. <code>fill_value=0</code> matters: an hour without an order has no row in the file, but it is a real zero.' },
    { files: 1, task: 'Compare the real gaps between orders with the exponential distribution. For each <code>t</code>, <code>formula</code> is the chance that a gap is longer than <code>t</code> minutes.', start: R`import numpy as np
import pandas as pd

a = pd.read_csv("arrivals.csv")
a["before"] = a.groupby("day")["minute"].shift(1)     # the order before, on the same day
inside = a[(a["before"] >= 600) & (a["minute"] < 900)]
gap = inside["minute"] - inside["before"]
mean = gap.mean()
print(len(gap), "gaps, average", round(mean, 2), "standard deviation", round(gap.std(), 2))

rows = []
for t in [2, 5, 10, 15, 20, 30]:
    real = (gap > t).mean()
    formula = 
    rows.append([t, real, formula])

result = pd.DataFrame(rows, columns=["t", "real", "formula"])
print(result.round(3))`, check: R`
assert abs(result["formula"].iloc[1] - ${plain(Math.exp(-5 / MG), 6)}) < 1e-4, "The rate is 1 / mean. The chance to wait longer than t is e to the power of -rate * t."`, hint: '<code>np.exp(-t / mean)</code>', answer: R`import numpy as np
import pandas as pd

a = pd.read_csv("arrivals.csv")
a["before"] = a.groupby("day")["minute"].shift(1)     # the order before, on the same day
inside = a[(a["before"] >= 600) & (a["minute"] < 900)]
gap = inside["minute"] - inside["before"]
mean = gap.mean()
print(len(gap), "gaps, average", round(mean, 2), "standard deviation", round(gap.std(), 2))

rows = []
for t in [2, 5, 10, 15, 20, 30]:
    real = (gap > t).mean()
    formula = np.exp(-t / mean)
    rows.append([t, real, formula])

result = pd.DataFrame(rows, columns=["t", "real", "formula"])
print(result.round(3))`, done: 'The clock of the shop writes only full minutes. So "longer than 2" means 3 or more in the file. Put <code>t + 0.5</code> into the formula, and the fit becomes even better.' },
    { task: 'Python knows the bell. Calculate <code>enough</code>, the chance that 260 pieces are enough, and <code>stock</code>, the pieces for 95% of the weeks.', start: R`from statistics import NormalDist

week = NormalDist(mu=200, sigma=40)

enough =         # forwards: from the pieces to the chance
stock =          # backwards: from the chance to the pieces
print(round(enough, 4), round(stock, 1))

# four weeks: averages and variances add up
month = NormalDist(mu=4 * 200, sigma=40 * 4**0.5)
print("four weeks:", round(month.inv_cdf(0.95), 1), "and not", round(4 * stock, 1))

for p in [0.8, 0.9, 0.95, 0.99, 0.999]:
    print(p, round(NormalDist().inv_cdf(p), 3))`, check: R`
assert abs(enough - ${plain(Phi(1.5), 6)}) < 1e-4, "Use week.cdf(...) for the chance to be below a number."
assert abs(stock - ${plain(200 + zq(.95) * 40, 4)}) < 0.01, "Use week.inv_cdf(...) with the chance 0.95."`, hint: '<code>week.cdf(260)</code> and <code>week.inv_cdf(0.95)</code>', answer: R`from statistics import NormalDist

week = NormalDist(mu=200, sigma=40)

enough = week.cdf(260)         # forwards: from the pieces to the chance
stock = week.inv_cdf(0.95)     # backwards: from the chance to the pieces
print(round(enough, 4), round(stock, 1))

# four weeks: averages and variances add up
month = NormalDist(mu=4 * 200, sigma=40 * 4**0.5)
print("four weeks:", round(month.inv_cdf(0.95), 1), "and not", round(4 * stock, 1))

for p in [0.8, 0.9, 0.95, 0.99, 0.999]:
    print(p, round(NormalDist().inv_cdf(p), 3))`, done: '<code>cdf</code> means "cumulative distribution function", the area to the left. <code>inv_cdf</code> is the way back.' },
    { files: 1, task: 'Test the promise on 500 products, once with the same weeks and once fairly. Complete the line for <code>wrong</code>: the share of all tested weeks with a demand above the stock.', start: LOADW + R`from statistics import NormalDist

def test(learn, judge, promise):
    z = NormalDist().inv_cdf(promise)
    m = learn.mean(axis=1)
    s = learn.std(axis=1).clip(lower=0.5)       # a quiet product still gets a little safety
    stock = m + z * s                           # one stock for each product
    wrong = 
    return wrong

for promise in [0.90, 0.95, 0.99]:
    same = test(W, W, promise)
    fair = test(W.iloc[:, :24], W.iloc[:, 24:36], promise)
    print(promise, " promised:", round(1 - promise, 2), " same weeks:", round(same, 4), " new weeks:", round(fair, 4))`, check: R`
assert abs(test(W, W, 0.95) - ${plain(missIn(.95), 6)}) < 2e-4, "judge.gt(stock, axis=0) compares each row with its own stock. Then take the mean of the whole table."
assert abs(test(W.iloc[:, :24], W.iloc[:, 24:36], 0.99) - ${plain(missOut(.99), 6)}) < 2e-4, "Use judge, not learn, for the comparison."`, hint: '<code>judge.gt(stock, axis=0).to_numpy().mean()</code>', answer: LOADW + R`from statistics import NormalDist

def test(learn, judge, promise):
    z = NormalDist().inv_cdf(promise)
    m = learn.mean(axis=1)
    s = learn.std(axis=1).clip(lower=0.5)       # a quiet product still gets a little safety
    stock = m + z * s                           # one stock for each product
    wrong = judge.gt(stock, axis=0).to_numpy().mean()
    return wrong

for promise in [0.90, 0.95, 0.99]:
    same = test(W, W, promise)
    fair = test(W.iloc[:, :24], W.iloc[:, 24:36], promise)
    print(promise, " promised:", round(1 - promise, 2), " same weeks:", round(same, 4), " new weeks:", round(fair, 4))`, done: 'Try the last twelve weeks as well: <code>W.iloc[:, :36]</code> to learn and <code>W.iloc[:, 36:]</code> to judge. Before Christmas the promise breaks even more. No spread from the past contains a new season.' },
    { files: 1, task: 'Draw two Q–Q plots of the average sales of 500 products: the numbers themselves, and their logarithms. Complete <code>z</code>: the quantile of the bell for each of the <code>n</code> sorted values.', start: LOADW + R`import matplotlib.pyplot as plt
from statistics import NormalDist

size = np.sort(W.mean(axis=1).to_numpy())
n = len(size)
place = (np.arange(1, n + 1) - 0.5) / n          # where value number i stands, from 0 to 1
z = np.array([ for p in place])

fig, (left, right) = plt.subplots(1, 2, figsize=(9, 4))
for ax, y, name in [(left, size, "pieces per week"), (right, np.log(size), "logarithm")]:
    ax.plot(z, y, ".")
    ax.plot(z, y.mean() + z * y.std(), "-")      # the line of a perfect bell
    ax.set_xlabel("z")
    ax.set_title(name)
plt.show()
print("how straight:", round(np.corrcoef(z, size)[0, 1], 3), round(np.corrcoef(z, np.log(size))[0, 1], 3))`, check: R`
assert len(z) == 500 and abs(z[0] - NormalDist().inv_cdf(0.001)) < 1e-9, "For each p in place, ask the standard bell: NormalDist().inv_cdf(p)."
assert abs(z.mean()) < 1e-6, "The z must be symmetric around 0."`, hint: '<code>NormalDist().inv_cdf(p) for p in place</code>', answer: LOADW + R`import matplotlib.pyplot as plt
from statistics import NormalDist

size = np.sort(W.mean(axis=1).to_numpy())
n = len(size)
place = (np.arange(1, n + 1) - 0.5) / n          # where value number i stands, from 0 to 1
z = np.array([NormalDist().inv_cdf(p) for p in place])

fig, (left, right) = plt.subplots(1, 2, figsize=(9, 4))
for ax, y, name in [(left, size, "pieces per week"), (right, np.log(size), "logarithm")]:
    ax.plot(z, y, ".")
    ax.plot(z, y.mean() + z * y.std(), "-")      # the line of a perfect bell
    ax.set_xlabel("z")
    ax.set_title(name)
plt.show()
print("how straight:", round(np.corrcoef(z, size)[0, 1], 3), round(np.corrcoef(z, np.log(size))[0, 1], 3))`, done: 'The two numbers at the end say the same as your eye. 1 would be a perfect line.' },
    { task: 'Find the best stock of pumps, and test it. <code>enough(S)</code> is the chance that a Poisson number with the average <code>pipe</code> is at most <code>S</code>. Complete the condition of the loop.', start: R`from math import exp, factorial

pipe = 0.8 * 2.5                    # failures per month times months of lead time
b, h = 2000, 80                     # a line that waits, a pump on the shelf

def enough(S):
    return sum(pipe**k / factorial(k) * exp(-pipe) for k in range(S + 1))

ratio = b / (b + h)
S = 0
while :
    S += 1
print("critical ratio", round(ratio, 3), " best stock", S, " enough in", round(enough(S), 3))

def cost(S):
    chance = [pipe**k / factorial(k) * exp(-pipe) for k in range(40)]
    return sum(c * (h * max(S - k, 0) + b * max(k - S, 0)) for k, c in enumerate(chance))

for s in range(3, 8):
    print(s, "pumps:", round(cost(s)), "euros a month")`, check: R`
assert S == ${BEST(2, RATIO)}, "Go on as long as the chance is still smaller than the critical ratio."
assert cost(S) < cost(S - 1) and cost(S) < cost(S + 1), "The costs should confirm the rule."`, hint: '<code>while enough(S) < ratio:</code>', answer: R`from math import exp, factorial

pipe = 0.8 * 2.5                    # failures per month times months of lead time
b, h = 2000, 80                     # a line that waits, a pump on the shelf

def enough(S):
    return sum(pipe**k / factorial(k) * exp(-pipe) for k in range(S + 1))

ratio = b / (b + h)
S = 0
while enough(S) < ratio:
    S += 1
print("critical ratio", round(ratio, 3), " best stock", S, " enough in", round(enough(S), 3))

def cost(S):
    chance = [pipe**k / factorial(k) * exp(-pipe) for k in range(40)]
    return sum(c * (h * max(S - k, 0) + b * max(k - S, 0)) for k, c in enumerate(chance))

for s in range(3, 8):
    print(s, "pumps:", round(cost(s)), "euros a month")`, done: 'Halve the lead time: <code>pipe = 0.8 * 1.25</code>. How many pumps do you save? Compare it with a lower price of the pump.' },
    { task: 'Close the circle: make waiting times from random numbers, put them one after another, and count the events per week. Complete the line for <code>times</code>.', start: R`import numpy as np

rng = np.random.default_rng(6)
rate = 3.0                                   # events per week
U = rng.random(60_000)                       # numbers between 0 and 1

times = 
print("average", round(times.mean(), 3), "standard deviation", round(times.std(), 3))

moments = np.cumsum(times)                   # when each event happens
weeks = int(moments[-1])
counts = np.bincount(moments.astype(int))[:weeks]
print(weeks, "weeks, average", round(counts.mean(), 3), "variance", round(counts.var(), 3))
print("weeks without an event:", round((counts == 0).mean(), 4), " e^-3 =", round(np.exp(-3), 4))`, check: R`
assert abs(times.mean() - 1 / 3) < 0.01, "The average waiting time should be 1 / rate."
assert times.min() >= 0, "A waiting time cannot be negative. The logarithm of a number below 1 is negative, so you need a minus."
assert abs(counts.var() / counts.mean() - 1) < 0.06, "Counts from exponential times should be Poisson."`, hint: '<code>-np.log(1 - U) / rate</code>', answer: R`import numpy as np

rng = np.random.default_rng(6)
rate = 3.0                                   # events per week
U = rng.random(60_000)                       # numbers between 0 and 1

times = -np.log(1 - U) / rate
print("average", round(times.mean(), 3), "standard deviation", round(times.std(), 3))

moments = np.cumsum(times)                   # when each event happens
weeks = int(moments[-1])
counts = np.bincount(moments.astype(int))[:weeks]
print(weeks, "weeks, average", round(counts.mean(), 3), "variance", round(counts.var(), 3))
print("weeks without an event:", round((counts == 0).mean(), 4), " e^-3 =", round(np.exp(-3), 4))`, done: 'You put in only exponential times, and Poisson counts came out. Replace the line by <code>times = np.full(60_000, 1 / rate)</code>, one event exactly every third of a week. The average stays, and the variance disappears.' }],
  drills: [
    /* Part 1: 0-4 */
    { s: 'Exactly k of n', make: r => { const n = r.int(4, 8), k = r.int(1, n - 1), p = r.pick([.6, .7, .8, .9, .95]), v = 100 * bi(n, p, k); return { q: `${n} deliveries are planned. Each one is on time with ${pc(p)}, independent of the others. What is the chance that exactly ${k} are on time? In percent, one decimal.`, num: v, tol: .06, hint: `Ways: $\\binom{${n}}{${k}}$. Each way has ${k} factors ${p} and ${n - k} factors ${plain(1 - p, 2)}.`, steps: [`$\\binom{${n}}{${k}} = ${C(n, k)}$`, `$${C(n, k)} \\cdot ${p}^{${k}} \\cdot ${plain(1 - p, 2)}^{${n - k}} = ${plain(v, 1)}\\%$`] }; } },
    { s: 'At most one', make: r => { const n = r.pick([10, 20, 30, 50, 80]), p = r.pick([.01, .02, .03, .05]), v = 100 * bC(n, p, 1); return { q: `A pallet has ${n} boxes. Each one is damaged with ${pc(p)}, independent of the others. The customer accepts at most one damaged box. What is the chance that he accepts? In percent, one decimal.`, num: v, tol: .06, hint: 'Add the chances for 0 and for 1.', steps: [`None: $${plain(1 - p, 2)}^{${n}} = ${plain(100 * bi(n, p, 0), 2)}\\%$`, `One: $${n} \\cdot ${p} \\cdot ${plain(1 - p, 2)}^{${n - 1}} = ${plain(100 * bi(n, p, 1), 2)}\\%$`, `Together ${plain(v, 1)}%`] }; } },
    { s: 'Average and spread of a count', make: r => { const n = r.int(2, 40) * 10, p = r.pick([.02, .05, .1, .2, .3, .5, .9]), k = r.int(0, 1), v = k ? Math.sqrt(n * p * (1 - p)) : n * p; return { q: `${n} customers get an offer. Each one buys with ${pc(p)}, independent of the others. What is the ${k ? 'standard deviation of the number of buyers? Two decimals.' : 'average number of buyers?'}`, num: v, tol: .006, hint: k ? '$\\sqrt{np(1 - p)}$' : '$np$', steps: k ? [`$${n} \\cdot ${p} \\cdot ${plain(1 - p, 2)} = ${plain(n * p * (1 - p), 2)}$`, `$\\sqrt{${plain(n * p * (1 - p), 2)}} = ${plain(v, 2)}$`] : [`$${n} \\cdot ${p} = ${plain(v, 1)}$`] }; } },
    { s: 'One more booking?', make: r => { const a = r.int(2, 9) * 10, b = r.int(3, 20) * 10, v = 100 * a / (a + b); return { q: `An empty place costs ${a} euros, a guest too many costs ${b}. Up to which chance that all places are already taken do you accept one more booking? In percent, one decimal.`, num: v, tol: .06, hint: 'At the limit, both sides are equal: loss times its chance, gain times its chance.', steps: [`$${b} \\cdot P < ${a} \\cdot (1 - P)$`, `$P < \\frac{${a}}{${a} + ${b}} = ${plain(v, 1)}\\%$`] }; } },
    { s: 'Tries that move together', make: r => { const n = r.pick([10, 20, 25, 40, 50, 100]), p = r.pick([.1, .2, .5, .8, .9]), c = r.pick([.02, .05, .1, .2]), v = Math.sqrt(n * p * (1 - p) * (1 + (n - 1) * c)); return { q: `${n} trucks have booked, each comes with ${pc(p)}. Any two of them have the correlation ${c}. What is the standard deviation of the number that come? Two decimals.`, num: v, tol: .006, hint: '$\\sqrt{np(1 - p)(1 + (n - 1)\\rho)}$', steps: [`Independent: $${n} \\cdot ${p} \\cdot ${plain(1 - p, 1)} = ${plain(n * p * (1 - p), 2)}$`, `Times $1 + ${n - 1} \\cdot ${c} = ${plain(1 + (n - 1) * c, 2)}$`, `$\\sqrt{${plain(v * v, 3)}} = ${plain(v, 2)}$`] }; } },
    /* Part 2: 5-11 */
    { s: 'Exactly k events', make: r => { const m = r.pick([.5, .8, 1.2, 1.5, 2, 2.5, 3, 4]), k = r.int(0, 5), v = 100 * po(m, k); return { q: `A shop gets ${m} complaints a day on average, Poisson. What is the chance of exactly ${k} in a day? In percent, one decimal.`, num: v, tol: .06, hint: '$\\frac{\\lambda^k}{k!}e^{-\\lambda}$', steps: [`$e^{-${m}} = ${plain(Math.exp(-m), 4)}$`, `$\\frac{${m}^{${k}}}{${k}!} = ${plain(m ** k / fac(k), 4)}$`, `Together ${plain(v, 1)}%`] }; } },
    { s: 'At least one', make: r => { const n = r.int(2, 30) * 100, d = r.pick([500, 1000, 2000, 2500, 4000]), m = n / d, v = 100 * (1 - Math.exp(-m)); return { q: `Of ${n} parcels, each one gets lost with a chance of 1 in ${d}. What is the chance that at least one gets lost? Use Poisson. In percent, one decimal.`, num: v, tol: .06, hint: 'First λ = np. Then the complement of "none".', steps: [`$\\lambda = ${n}/${d} = ${plain(m, 3)}$`, `$1 - e^{-${plain(m, 3)}} = ${plain(v, 1)}\\%$`] }; } },
    { s: 'Another period', make: r => { const a = r.int(2, 24), d = r.pick([5, 10, 15, 20, 30, 40]), m = a * d / 60, v = 100 * Math.exp(-m); return { q: `${a} calls come per hour on average, Poisson. What is the chance that no call comes in ${d} minutes? In percent, two decimals.`, num: v, tol: .006, hint: 'Change λ to the new period first.', steps: [`$\\lambda = ${a} \\cdot ${d}/60 = ${plain(m, 3)}$`, `$e^{-${plain(m, 3)}} = ${plain(v, 2)}\\%$`] }; } },
    { s: 'Join streams', make: r => { const a = r.int(2, 40), b = r.int(2, 40), c = r.int(2, 40), v = Math.sqrt(a + b + c); return { q: `Three shops get ${a}, ${b} and ${c} orders a day on average, all Poisson and independent. One warehouse packs all of them. What is the standard deviation of its orders per day? Two decimals.`, num: v, tol: .006, hint: 'The averages add up, and the total is Poisson again.', steps: [`$\\lambda = ${a + b + c}$`, `$\\sqrt{${a + b + c}} = ${plain(v, 2)}$`] }; } },
    { s: 'Is it still Poisson?', make: r => { const n = r.int(12, 260), v = 1 + 2 * Math.sqrt(2 / (n - 1)); return { q: `You counted orders on ${n} days. Up to which ratio of variance and average is the result normal luck for Poisson numbers (1 plus two standard deviations)? Two decimals.`, num: v, tol: .006, hint: 'The standard deviation of the ratio is about $\\sqrt{2/(n - 1)}$.', steps: [`$\\sqrt{2/${n - 1}} = ${plain(Math.sqrt(2 / (n - 1)), 3)}$`, `$1 + 2 \\cdot ${plain(Math.sqrt(2 / (n - 1)), 3)} = ${plain(v, 2)}$`] }; } },
    { s: 'Luck, and what can be forecast', make: r => { const m = r.int(3, 40) * 10, x = r.int(1, 30) * 10, v = Math.sqrt(x); return { q: `The orders per day have the average ${m} and the variance ${m + x}. On any single day they are Poisson, but λ changes from day to day. What is the standard deviation of λ? One decimal.`, num: v, tol: .06, hint: 'Variance = average of λ (luck) + variance of λ.', steps: [`$${m + x} - ${m} = ${x}$`, `$\\sqrt{${x}} = ${plain(v, 1)}$`] }; } },
    { s: 'Pieces, not orders', make: r => { const a = r.pick([.5, .6, .7, .8]), b = 1 - a, k = r.pick([6, 10, 12, 20, 24, 48]), v = (a + b * k * k) / (a + b * k); return { q: `${pc(a)} of the customers take 1 piece, ${pc(b)} take ${k}. The number of orders is Poisson. What is the ratio of variance and average for the pieces? One decimal.`, num: v, tol: .06, hint: '$E(X^2)/E(X)$', steps: [`$E(X) = ${plain(a, 1)} + ${plain(b, 1)} \\cdot ${k} = ${plain(a + b * k, 2)}$`, `$E(X^2) = ${plain(a, 1)} + ${plain(b, 1)} \\cdot ${k * k} = ${plain(a + b * k * k, 1)}$`, `Ratio ${plain(v, 1)}`] }; } },
    /* Part 3: 12-17 */
    { s: 'Longer than t', make: r => { const m = r.int(2, 40), t = r.int(1, 2 * m), v = 100 * Math.exp(-t / m); return { q: `A machine fails at random, once in ${m} days on average. What is the chance that it runs longer than ${t} ${t > 1 ? 'days' : 'day'}? In percent, one decimal.`, num: v, tol: .06, hint: `The rate is 1/${m} per day.`, steps: [`$e^{-${t}/${m}} = ${plain(v, 1)}\\%$`] }; } },
    { s: 'Between two times', make: r => { const m = r.int(4, 20), a = r.int(1, m), b = a + r.int(2, m), v = 100 * (Math.exp(-a / m) - Math.exp(-b / m)); return { q: `Customers arrive at random, one every ${m} minutes on average. What is the chance that the next one comes between minute ${a} and minute ${b}? In percent, one decimal.`, num: v, tol: .06, hint: 'Longer than the first time, minus longer than the second.', steps: [`$e^{-${a}/${m}} = ${plain(Math.exp(-a / m), 4)}$ and $e^{-${b}/${m}} = ${plain(Math.exp(-b / m), 4)}$`, `Difference ${plain(v, 1)}%`] }; } },
    { s: 'It has already waited', make: r => { const m = r.int(3, 30), t = r.int(1, 4) * m, s = r.int(1, 2 * m), v = 100 * Math.exp(-s / m); return { q: `A sensor fails at random, once in ${m} months on average. It has worked for ${t} months. What is the chance that it works for ${s} more ${s > 1 ? 'months' : 'month'}? In percent, one decimal.`, num: v, tol: .06, hint: 'Does the past matter?', steps: [`The ${t} months do not matter.`, `$e^{-${s}/${m}} = ${plain(v, 1)}\\%$`] }; } },
    { s: 'When has a share of them failed?', make: r => { const m = r.int(5, 60), p = r.pick([10, 20, 25, 50, 75, 90]), v = -m * Math.log(1 - p / 100); return { q: `Pumps fail at random, once in ${m} weeks on average. After how many weeks have ${p}% of many such pumps failed? One decimal.`, num: v, tol: .06, hint: `$1 - e^{-t/${m}} = ${p / 100}$. Take the logarithm.`, steps: [`$e^{-t/${m}} = ${plain(1 - p / 100, 2)}$`, `$t = -${m} \\cdot \\ln ${plain(1 - p / 100, 2)} = ${plain(v, 1)}$`] }; } },
    { s: 'The first of many', make: r => { const a = r.int(2, 30), b = r.int(2, 20), m = r.int(4, 40) * 10, k = r.int(6, 60) * 10, v = 1 / (a / m + b / k); return { q: `A warehouse has ${a} forklifts that fail once in ${m} days on average, and ${b} conveyors that fail once in ${k} days. All failures are random and independent. How many days is it on average until something fails? Two decimals.`, num: v, tol: .006, hint: 'Rates add up. Times do not.', steps: [`$${a}/${m} + ${b}/${k} = ${plain(a / m + b / k, 5)}$ per day`, `$1/${plain(a / m + b / k, 5)} = ${plain(v, 2)}$ days`] }; } },
    { s: 'Who is left?', make: r => { const a = r.pick([5, 10, 20]), b = r.pick([50, 100, 200]), t = r.pick([5, 10, 20, 30]), x = Math.exp(-t / a), y = Math.exp(-t / b), v = 100 * x / (x + y); return { q: `Half of the machines fail once in ${a} days on average, the other half once in ${b} days, always at random. What share of the machines that still run after ${t} days belongs to the bad half? In percent, one decimal.`, num: v, tol: .06, hint: 'How many of each half are left?', steps: [`Bad: $e^{-${t}/${a}} = ${plain(x, 4)}$. Good: $e^{-${t}/${b}} = ${plain(y, 4)}$`, `$${plain(x, 4)} / (${plain(x, 4)} + ${plain(y, 4)}) = ${plain(v, 1)}\\%$`] }; } },
    /* Part 4: 18-22 */
    { s: 'How many standard deviations?', make: r => { const m = r.int(5, 60) * 10, s = r.int(2, 30), k = r.int(-25, 30) / 10, x = m + k * s; return { q: `$\\mu = ${m}$, $\\sigma = ${s}$. What is the $z$ of ${plain(x, 1)}? One decimal, negative if it is below the average.`, num: k, tol: .01, hint: '$\\frac{x - \\mu}{\\sigma}$', steps: [`$(${plain(x, 1)} - ${m}) / ${s} = ${plain(k, 1)}$`] }; } },
    { s: 'Stock for a promise', make: r => { const m = r.int(5, 90) * 10, s = r.int(5, 30) * m / 100, [p, z] = r.pick(ZT), v = m + z * s; return { q: `The weekly demand is normal with $\\mu = ${m}$ and $\\sigma = ${plain(s, 1)}$. Which stock is enough in ${pc(p, p === .975 || p === .999 ? 1 : 0)} of the weeks? ($z = ${z}$) One decimal.`, num: v, tol: .06, hint: '$\\mu + z\\sigma$', steps: [`$${m} + ${z} \\cdot ${plain(s, 1)} = ${plain(v, 1)}$`] }; } },
    { s: 'Stock for a lead time', make: r => { const m = r.int(2, 30) * 10, s = r.int(1, 8) * m / 20, L = r.pick([2, 3, 4, 5, 9, 14, 16]), [p, z] = r.pick([[.9, 1.282], [.95, 1.645], [.99, 2.326]]), v = z * s * Math.sqrt(L); return { q: `The demand per day is normal and independent, with $\\mu = ${m}$ and $\\sigma = ${plain(s, 1)}$. The lead time is ${L} days. How much <b>safety</b> stock do you need for ${pc(p)}? ($z = ${z}$) One decimal.`, num: v, tol: .06, hint: 'Safety stock is only the part above the average demand.', steps: [`$\\sigma_{${L}} = ${plain(s, 1)} \\cdot \\sqrt{${L}} = ${plain(s * Math.sqrt(L), 2)}$`, `$${z} \\cdot ${plain(s * Math.sqrt(L), 2)} = ${plain(v, 1)}$. The average, ${m * L}, comes on top.`] }; } },
    { s: 'From the MAD to σ', make: r => { const d = r.int(2, 60), m = r.int(5, 40) * 10, v = m + 3 * 1.4826 * d; return { q: `The median of normal delivery weights is ${m} kg, the MAD is ${d} kg. Up to which weight is a delivery within 3σ? One decimal.`, num: v, tol: .06, hint: '$\\sigma = 1.4826 \\cdot \\text{MAD}$', steps: [`$\\sigma = 1.4826 \\cdot ${d} = ${plain(1.4826 * d, 2)}$`, `$${m} + 3 \\cdot ${plain(1.4826 * d, 2)} = ${plain(v, 1)}$`] }; } },
    { s: 'A bell for a count', make: r => { const m = r.pick([16, 25, 36, 49, 64, 100]), k = m + r.int(3, Math.round(2.5 * Math.sqrt(m))), v = (k - .5 - m) / Math.sqrt(m); return { q: `A Poisson number has $\\lambda = ${m}$. You want the chance of ${k} <b>or more</b> with the bell and the half-step correction. Which $z$ do you use? Two decimals.`, num: v, tol: .006, hint: `The bar for ${k} begins at ${k - .5}.`, steps: [`$\\sigma = \\sqrt{${m}} = ${Math.sqrt(m)}$`, `$(${k - .5} - ${m}) / ${Math.sqrt(m)} = ${plain(v, 2)}$`] }; } },
    /* Part 5: 23-26 */
    { s: 'Promised and delivered', make: r => { const p = r.pick([.9, .95, .98, .99]), n = r.pick([52, 100, 150, 250]), b = Math.round(n * (1 - p) * r.pick([1.5, 2, 3, 4, 5])) + r.int(0, 2), v = b / n / (1 - p); return { q: `The software promises ${pc(p)}. In ${n} weeks, ${b} went wrong. How many times as many is this as promised? One decimal.`, num: v, tol: .06, hint: 'First find how many should go wrong.', steps: [`Expected: $${n} \\cdot ${plain(1 - p, 2)} = ${plain(n * (1 - p), 2)}$`, `$${b} / ${plain(n * (1 - p), 2)} = ${plain(v, 1)}$`] }; } },
    { s: 'How far away is zero?', make: r => { const c = r.pick([20, 25, 40, 50, 80, 100, 125, 160]), m = r.int(1, 20) * 20, v = -100 / c; return { q: `A product has $\\mu = ${m}$ and $\\sigma = ${plain(m * c / 100, 1)}$. At which $z$ lies a demand of zero? Two decimals.`, num: v, tol: .006, hint: '$\\frac{0 - \\mu}{\\sigma}$', steps: [`$-${m} / ${plain(m * c / 100, 1)} = ${plain(v, 2)}$`, c > 33 ? 'This is less than 3 standard deviations. The bell gives negative demand a real chance.' : 'Zero is far away. The bell may be fine.'] }; } },
    { s: 'What does the last percent cost?', make: r => { const s = r.int(5, 80), c = r.int(2, 30), i = r.int(0, 3), [p, z] = ZT[i + 1], [q, y] = ZT[i], v = (z - y) * s * c; return { q: `A product has $\\sigma = ${s}$ pieces, and each piece costs ${c} euros a year to keep. How much more does a promise of ${pc(p, p === .975 ? 1 : 0)} cost per year than ${pc(q, q === .975 ? 1 : 0)}? ($z = ${z}$ and $${y}$) One decimal.`, num: v, tol: .06, hint: 'Only the safety stock changes.', steps: [`$(${z} - ${y}) \\cdot ${s} = ${plain((z - y) * s, 2)}$ pieces`, `$${plain((z - y) * s, 2)} \\cdot ${c} = ${plain(v, 1)}$ euros`] }; } },
    { s: 'A learned z', make: r => { const m = r.int(5, 40) * 5, s = r.int(2, 30) * 2, z = r.pick([2.1, 2.4, 2.8, 3.2, 3.6]), v = (z - 1.645) * s; return { q: `$\\mu = ${m}$, $\\sigma = ${s}$. The bell needs $z = 1.645$ for 95%, your own past errors say ${z}. How many pieces more do you keep with the learned value? One decimal.`, num: v, tol: .06, hint: 'The average does not change.', steps: [`$(${z} - 1.645) \\cdot ${s} = ${plain(v, 1)}$`] }; } },
    /* Part 6: 27-30 */
    { s: 'Weeks without a sale', make: r => { const n = r.pick([40, 48, 52, 100, 150]), m = r.pick([.3, .5, .8, 1, 1.4, 1.8, 2.2, 3]), v = n * Math.exp(-m); return { q: `A product sells ${m} pieces a week on average. In how many of ${n} weeks do you expect no sale, if it is Poisson? One decimal.`, num: v, tol: .06, hint: '$n e^{-\\lambda}$', steps: [`$e^{-${m}} = ${plain(Math.exp(-m), 4)}$`, `$${n} \\cdot ${plain(Math.exp(-m), 4)} = ${plain(v, 1)}$`] }; } },
    { s: 'Find λ from the zeros', make: r => { const n = r.pick([50, 100, 200]), z = r.int(5, 80) * n / 100, v = -Math.log(z / n); return { q: `You know only this: of ${n} days, ${z} had no order. If the orders are Poisson, how many come per day on average? Two decimals.`, num: v, tol: .006, hint: `$e^{-\\lambda} = ${plain(z / n, 2)}$. Solve for λ.`, steps: [`$\\lambda = -\\ln ${plain(z / n, 2)} = ${plain(v, 2)}$`] }; } },
    { s: 'The place in a Q–Q plot', make: r => { const n = r.pick([10, 20, 25, 40, 50]), i = r.int(1, n), v = 100 * (i - .5) / n; return { q: `You sort ${n} values. For a Q–Q plot, which quantile belongs to value number ${i}? In percent, one decimal.`, num: v, tol: .06, hint: '$\\frac{i - 0.5}{n}$', steps: [`$(${i} - 0.5)/${n} = ${plain(v, 1)}\\%$`] }; } },
    { s: 'Quantiles of a lognormal', make: r => { const m = r.int(10, 60) / 10, s = r.int(3, 15) / 10, [p, z] = r.pick([[.9, 1.282], [.95, 1.645], [.99, 2.326]]), k = r.int(0, 2), v = k === 0 ? Math.exp(m) : k === 1 ? Math.exp(m + s * s / 2) : Math.exp(m + z * s); return { q: `The logarithm (ln) of the order value is normal with $m = ${plain(m, 1)}$ and $s = ${plain(s, 1)}$. What is the ${['median', 'average', `${pc(p)} quantile`][k]} order value?${k === 2 ? ` ($z = ${z}$)` : ''} One decimal.`, num: v, tol: Math.max(.06, v * 2e-4), hint: ['$e^m$', '$e^{m + s^2/2}$', '$e^{m + zs}$'][k], steps: [`$e^{${plain([m, m + s * s / 2, m + z * s][k], 4)}} = ${plain(v, 1)}$`] }; } },
    /* Part 7: 31-34 */
    { s: 'How many are on the way?', make: r => { const a = r.int(1, 30) / 10, L = r.int(2, 16), v = a * L / 4; return { q: `A part fails ${plain(a, 1)} times a month, and a new one needs ${L} weeks (4 weeks are a month). It is ordered one for one. How many are on the way on average? Two decimals.`, num: v, tol: .006, hint: "Little's law: rate times time, in the same unit.", steps: [`$${plain(a, 1)} \\cdot ${L}/4 = ${plain(v, 2)}$`] }; } },
    { s: 'Enough parts?', make: r => { const m = r.pick([.5, .8, 1, 1.5, 2, 2.5]), S = r.int(1, 3), v = 100 * pC(m, S); return { q: `On average ${m} parts are on the way, Poisson. You started with ${S}. In what share of the time does nobody wait? In percent, one decimal.`, num: v, tol: .06, hint: `Add the chances for 0 to ${S}.`, steps: [`$e^{-${m}}\\left(${Array.from({ length: S + 1 }, (_, k) => k ? k === 1 ? `${m}` : `\\frac{${m}^${k}}{${fac(k)}}` : '1').join(' + ')}\\right) = ${plain(v, 1)}\\%$`] }; } },
    { s: 'The best number of parts', make: r => { const m = r.pick([.5, 1, 1.5, 2, 3]), h = r.pick([20, 50, 100, 200]), b = h * r.pick([1.5, 3, 5, 8, 15, 30]), q = b / (b + h), S = BEST(m, q); return { q: `On average ${m} parts are on the way, Poisson. A waiting line costs ${b} a month, a part on the shelf ${h}. With how many parts should you start?`, num: S, tol: .001, hint: `Critical ratio $\\frac{${b}}{${b + h}}$. Add Poisson chances until you reach it.`, steps: [`Critical ratio ${plain(100 * q, 1)}%`, `Sums: ${Array.from({ length: S + 1 }, (_, k) => `${k}: ${plain(100 * pC(m, k), 1)}%`).join(', ')}`, `The first that reaches it is ${S}.`] }; } },
    { s: 'Roll the dice', make: r => { const u = r.int(5, 98) / 100, m = r.int(2, 40), k = r.int(0, 1), s = r.int(2, 20), z = r.pick(ZT), v = k ? m * 10 + z[1] * s : -m * Math.log(1 - u); return { q: k ? `The computer throws $U = ${z[0]}$. The demand is normal with $\\mu = ${m * 10}$ and $\\sigma = ${s}$. Which demand does it write down? ($z = ${z[1]}$) One decimal.` : `The computer throws $U = ${plain(u, 2)}$. A waiting time is exponential, ${m} minutes on average. Which time does it write down? One decimal.`, num: v, tol: .06, hint: k ? '$\\mu + z\\sigma$' : '$-\\frac{\\ln(1 - U)}{\\lambda}$, and $1/\\lambda$ is the average.', steps: [k ? `$${m * 10} + ${z[1]} \\cdot ${s} = ${plain(v, 1)}$` : `$-${m} \\cdot \\ln ${plain(1 - u, 2)} = ${plain(v, 1)}$`] }; } }],
  quiz: [
    { q: '15 lines are picked, each is wrong with 2%, independent. What is the chance that all are right? In percent, one decimal.', num: 100 * .98 ** 15, tol: .06, hint: 'Binomial with zero mistakes.', why: '$0.98^{15} = 73.9\\%$.' },
    { q: 'What must be true so that you may use the binomial formula?', opts: [['A fixed number of independent tries with the same chance', 'If one of these is missing, above all the spread is wrong.'], ['A large number of tries', 'It is exact for 3 tries too.'], ['A small chance', 'This is the condition for the step to Poisson.']] },
    { q: 'You count 7 returns a day on average, Poisson. What is the variance?', num: 7, tol: .01, hint: 'The fingerprint.', why: 'For Poisson, the variance is equal to the average. $\\sigma = 2.6$.' },
    { q: 'The number of pieces per week has the average 40 and the variance 1,600. What is the most likely reason?', opts: [['Some orders are very large', 'The ratio is 40. For the pieces it is $E(X^2)/E(X)$, and large orders decide it.'], ['There are too few customers', 'The number of orders does not appear in the ratio.'], ['The average was calculated wrongly', 'Such ratios are normal for real products. The middle one of our 500 has 30.']] },
    { q: 'Trucks arrive at random, 4 per hour. What is the chance to wait longer than 30 minutes for the next one? In percent, one decimal.', num: 100 * Math.exp(-2), tol: .06, hint: 'No truck in half an hour.', why: '$e^{-4 \\cdot 0.5} = 13.5\\%$.' },
    { q: 'A pump fails at random and is 3 years old. The average life is 2 years. What do you do?', opts: [['Nothing. It is as good as a new one', 'Without wear, age says nothing. Keep a spare.'], ['Change it at once', 'You would pay for a pump that is not better.'], ['Order the next one, because it will fail soon', 'You need a spare in any case, but not because of the 3 years.']] },
    { q: 'A demand is normal, average 300, σ = 50. How many pieces are enough in 97.5% of the weeks? (z = 1.96)', num: 398, tol: .6, hint: '$\\mu + z\\sigma$', why: '$300 + 98 = 398$.' },
    { q: 'Why does a sum of many small independent parts look like a bell?', opts: [['There are many ways to get a middle total and few to get an extreme one', 'As with two dice: six ways for 7, one for 12.'], ['Because each part is a bell', 'The parts may have any shape.'], ['Because errors are always symmetric', 'The parts may be crooked. The sum repairs it.']] },
    { q: 'For 500 real products, a stock for "99%" failed in 6.7% of new weeks. What is the main reason?', opts: [['A few very large orders. The bell believes that they almost never come', 'The heavy tail comes from the size of the orders, and the past weeks did not contain all of it.'], ['The average was wrong for most products', 'It was a little wrong. The tail did most of the damage.'], ['99% is not possible for any product', 'For calm products it works well.']] },
    { q: 'Of 200 weeks, 120 had no sale. The average is 1.2 pieces a week. Is it Poisson?', opts: [['No. Poisson expects about 60 weeks without a sale', '$200 \\cdot e^{-1.2} = 60$. The demand comes in lumps.'], ['Yes. A slow product has many zeros', 'Many, but only 60.'], ['It cannot be said without the variance', 'The zeros alone are clear enough here.']] },
    { q: 'Where do you look first in a Q–Q plot, if you want to set a high service level?', opts: [['At the right end', 'There are the large values that empty the shelf.'], ['At the middle', 'The middle fits almost always.'], ['At the slope of the line', 'The slope is σ. It says nothing about the shape.']] },
    { q: 'Parts on the way: Poisson with λ = 1. A waiting line costs 700, a part on the shelf 100 a month. With how many parts do you start? (Sums: 36.8%, 73.6%, 92.0%, 98.1%)', num: 2, tol: .001, hint: 'Critical ratio $\\frac{700}{800}$.', why: '87.5%. The sum for 0 is 36.8%, for 1 it is 73.6%, for 2 it is 92.0%. So 2.' },
    { q: 'What is the first question when you choose a distribution?', opts: [['How is this number made?', 'Counted, waited, added or multiplied: the story gives you the shape, and the data check it.'], ['Which one has the best test result?', 'With many data every shape fails, with few data every shape passes.'], ['Which one does the software offer?', 'This is how the bell gets into places where it does not belong.']] }],
  handoff: ['r0', 'You now have the shapes, and you know where they break. All numbers of this stage can be counted, cleaned, described and doubted. The last lesson of the stage, R0, changes the direction: from "what will happen?" to "what is the best that I can do?".'],
  figs: (() => {
    const grid = (w, h, top, max, ticks, f = v => pc(v, 0)) => ticks.filter(v => v <= max).map(v => { const y = h - v / max * (h - top); return `<path d="M46 ${y}H${w - 8}" stroke="var(--line)"/><text x="40" y="${y + 5}" text-anchor="end">${f(v)}</text>`; }).join(''),
      ticks = m => { const s = [.01, .02, .05, .1, .2, .25, .5].find(x => m / x <= 5) || .5; return Array.from({ length: 6 }, (_, i) => +(i * s).toFixed(4)); },
      skip = (n, w) => [1, 2, 5, 10, 20, 50].find(s => n / s * 30 < w - 60),
      /* bars from value a on, with an optional second row of dots */
      bars = (w, h, a, v, max, col, dots, f) => { const n = v.length, bw = (w - 60) / n, X = i => 50 + i * bw, Y = y => h - y / max * (h - 16), st = skip(n, w); return v.map((y, i) => `<rect data-k="b${a + i}" x="${X(i) + bw * .1}" y="${Y(y)}" width="${bw * .8}" height="${Math.max(0, h - Y(y))}" rx="${Math.min(4, bw / 5)}" fill="var(--${col(a + i)})"/>` + ((a + i) % st === 0 ? `<text x="${X(i) + bw / 2}" y="${h + 22}" text-anchor="middle">${f ? f(a + i) : a + i}</text>` : '')).join('') + (dots ? dots.map((y, i) => `<circle data-k="d${a + i}" cx="${X(i) + bw / 2}" cy="${Y(y)}" r="${Math.min(6, bw / 3.2)}" fill="var(--navy)" stroke="var(--mist)" stroke-width="1.5"/>`).join('') : ''); };
    return {
    dock(b) { figure(b, 'Tomorrow morning at the dock', `${DOCK} places. An empty one costs ${IDLE} euros, a truck too many ${TURN}.`); let n = 22, p = 90; const say = el('<p class="say"></p>'), draw = plot(b, 230, w => { const lo = 12, v = Array.from({ length: 17 }, (_, i) => bi(n, p / 100, lo + i)), m = Math.max(.3, ...v); return grid(w, 196, 16, m, ticks(m)) + bars(w, 196, lo, v, m, k => k > DOCK ? 'hot' : k === DOCK ? 'navy' : 'teal'); }, 'Chance of each number of trucks'), go = () => { draw(); const q = p / 100; say.innerHTML = `On average ${fmt(n * q, 1)} trucks come. Empty places on ${pc(bC(n, q, DOCK - 1), 0)} of the mornings, too many trucks on ${pc(1 - bC(n, q, DOCK), 0)}. Average cost: <b>${fmt(dockCost(n, q))}</b> euros a morning.`; }; b.append(legend([['Empty places', 'var(--teal)'], ['Exactly 20', 'var(--navy)'], ['Too many', 'var(--hot)']])); controls(b, range('Bookings', { min: 18, max: 28, value: n }, v => { n = v; go(); }), range('A booked truck comes with', { min: 70, max: 99, value: p, show: v => v + '%' }, v => { p = v; go(); })); b.append(say); go(); },
    shrink(b) { figure(b, 'More chances, each one smaller', 'The average stays 2. Dots: the formula that you will derive now.'); const N = [4, 6, 10, 20, 50, 100, 400, 4000]; let i = 0; const say = el('<p class="say"></p>'), draw = plot(b, 230, w => { const n = N[i], v = Array.from({ length: 9 }, (_, k) => bi(n, 2 / n, k)); return grid(w, 196, 16, .4, [0, .1, .2, .3, .4]) + bars(w, 196, 0, v, .4, () => 'teal', Array.from({ length: 9 }, (_, k) => po(2, k))); }, 'Chance of each number of events'), go = () => { draw(); const n = N[i]; say.innerHTML = `${fmt(n)} motors, each breaks with ${pc(2 / n, n > 1000 ? 2 : n > 60 ? 1 : 0)}. Chance that none breaks: <b>${pc(bi(n, 2 / n, 0), 1)}</b>. ${n > 60 ? 'You can hardly see a difference any more.' : ''}`; }; b.append(legend([['Binomial', 'var(--teal)'], ['Limit', 'var(--navy)']])); controls(b, range('Motors', { min: 0, max: N.length - 1, value: 0, show: v => fmt(N[v]) }, v => { i = v; go(); })); b.append(say); go(); },
    hours(b) { figure(b, 'Orders in one hour, 56 working days', 'Bars: how many days had so many orders. Dots: Poisson with the same average.'); let h = '12'; const say = el('<p class="say"></p>'), draw = plot(b, 240, w => { const a = HR[h], m = mean(a), top = 19, c = hist(a, top).slice(0, top), d = c.map((_, k) => DAYT.length * po(m, k)), mx = Math.max(12, ...c, ...d) * 1.05; return grid(w, 206, 16, mx, [0, 5, 10, 15, 20], v => v) + bars(w, 206, 0, c, mx, () => 'teal', d); }, 'Number of days for each number of orders'), go = () => { draw(); const a = HR[h], q = rat(a); say.innerHTML = `Average ${fmt(mean(a), 2)}, variance ${fmt(svar(a), 2)}. Ratio: <b>${fmt(q, 2)}</b>. ${q > 1.4 ? 'Too much for pure luck. The rate is not the same every day.' : 'Inside the normal luck of 56 days, from 0.6 to 1.4.'}`; }; b.append(legend([['Real days', 'var(--teal)'], ['Poisson', 'var(--navy)']])); controls(b, seg('Hour', [['9', '9–10'], ['11', '11–12'], ['12', '12–13'], ['13', '13–14'], ['15', '15–16'], ['16', '16–17']], h, v => { h = v; go(); })); b.append(say); go(); },
    gaps(b) { figure(b, 'How long until the next order?', `${fmt(GAP.length)} real gaps, 10 to 15 o'clock.`); let k = 'lin', t = 10; const T = Array.from({ length: 41 }, (_, i) => i), say = el('<p class="say"></p>'), draw = plot(b, 260, w => { const X = v => 52 + v / 40 * (w - 68), Y = k === 'lin' ? v => 220 - v * 204 : v => 16 + Math.log(1 / Math.max(v, .003)) / Math.log(1 / .003) * 204, tk = k === 'lin' ? [0, .25, .5, .75, 1] : [.01, .03, .1, .3, 1]; return tk.map(v => `<path d="M52 ${Y(v)}H${w - 12}" stroke="var(--line)"/><text x="46" y="${Y(v) + 5}" text-anchor="end">${pc(v)}</text>`).join('') + `<path data-k="l" d="${line(T.map(v => [X(v), Y(Math.exp(-v / MG))]))}" fill="none" stroke="var(--navy)" stroke-width="3"/>` + T.slice(0, 40).filter(v => over(v) > .003).map(v => `<circle data-k="p${v}" cx="${X(v + .5)}" cy="${Y(over(v))}" r="${v === t ? 7 : 4}" fill="var(--${v === t ? 'hot' : 'teal'})"/>`).join('') + [0, 10, 20, 30, 40].map(v => `<text x="${X(v)}" y="246" text-anchor="${v === 40 ? 'end' : 'middle'}">${v}${v === 40 ? ' min' : ''}</text>`).join(''); }, 'Share of gaps longer than t minutes'), go = () => { draw(); say.innerHTML = `Longer than ${t} minutes: really <b>${pc(over(t), 1)}</b> of the gaps, by the formula ${pc(Math.exp(-(t + .5) / MG), 1)}.`; }; b.append(legend([['Real gaps', 'var(--teal)'], ['Exponential', 'var(--navy)']])); controls(b, range('Minutes', { min: 0, max: 35, value: t }, v => { t = v; go(); }), seg('Axis', [['lin', 'Normal axis'], ['log', 'Logarithmic axis']], k, v => { k = v; go(); })); b.append(say); go(); },
    wear(b) { figure(b, 'Does it pay to change the part early?', 'A part lives 20 weeks on average. A failure costs 1,000, a planned change 200.'); const G = { early: .6, random: 1, wear: 4 }, NM = [['early', 'Bad pieces fail early'], ['random', 'Hits at random'], ['wear', 'Wear']], gam = x => { let v = 1; while (x < 9) v /= x++; return v * Math.exp((x - .5) * Math.log(x) - x + .918938533 + 1 / 12 / x - 1 / 360 / x ** 3); }, sc = g => 20 / gam(1 + 1 / g), sur = (g, t) => Math.exp(-((t / sc(g)) ** g)), rate = (g, t) => g / sc(g) * (t / sc(g)) ** (g - 1), life = (g, t) => { let a = 0; const n = 400; for (let i = 0; i < n; i++) a += sur(g, (i + .5) * t / n); return a * t / n; }, cost = (g, t) => (1000 * (1 - sur(g, t)) + 200 * sur(g, t)) / life(g, t); let k = 'wear', t = 13; const say = el('<p class="say"></p>'), draw = plot(b, 230, w => { const X = v => 50 + v / 40 * (w - 66), Y = v => 196 - Math.min(v, .25) / .25 * 180, g = G[k], x = Array.from({ length: 160 }, (_, i) => .25 + i * .25).filter(v => rate(g, v) <= .25); return [0, .05, .1, .15, .2, .25].map(v => `<path d="M50 ${Y(v)}H${w - 12}" stroke="var(--line)"/><text x="44" y="${Y(v) + 5}" text-anchor="end">${pc(v)}</text>`).join('') + `<path data-k="c" d="${line(x.map(v => [X(v), Y(rate(g, v))]))}" fill="none" stroke="var(--teal)" stroke-width="4"/><path data-k="t" d="M${X(t)} 16V196" stroke="var(--hot)" stroke-width="2.5" stroke-dasharray="6 4"/>` + [0, 10, 20, w > 500 ? 30 : 0, 40].map(v => `<text x="${X(v)}" y="220" text-anchor="${v === 40 ? 'end' : 'middle'}">${v}${v === 40 ? ' weeks' : ''}</text>`).join(''); }, 'Failure rate per week against the age in weeks'), go = () => { draw(); const a = cost(G[k], t); say.innerHTML = `Change at ${t} weeks: <b>${fmt(a, 1)}</b> a week, failures and planned changes together. Only after a failure: 50.0 a week. ${a < 49.95 ? 'The plan saves money.' : 'The plan costs more than it saves.'}`; }; b.append(legend([['Failure rate per week', 'var(--teal)'], ['Planned change', 'var(--hot)']])); controls(b, seg('Reason of the failures', NM, k, v => { k = v; go(); }), range('Planned change after', { min: 2, max: 39, value: t, show: v => v + ' weeks' }, v => { t = v; go(); })); b.append(say); go(); },
    bell(b) { figure(b, 'Add the days', 'Chance of each total. Line: the bell with the same average and spread.'); const PXS = { stall: [.1, .2, .3, .25, .15], giant: [.5, .47, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, .03] }, conv = (a, c) => { const o = Array(a.length + c.length - 1).fill(0); a.forEach((x, i) => { if (x) c.forEach((y, j) => { o[i + j] += x * y; }); }); return o; }, M = {}; const dist = (k, n) => M[k + n] ??= n === 1 ? PXS[k] : conv(dist(k, n - 1), PXS[k]); let k = 'stall', n = 1; const say = el('<p class="say"></p>'), draw = plot(b, 240, w => { const d = dist(k, n), m = d.reduce((a, p, i) => a + p * i, 0), s = Math.sqrt(d.reduce((a, p, i) => a + p * (i - m) ** 2, 0)), lo = Math.max(0, Math.floor(m - 4 * s)), hi = Math.min(d.length - 1, Math.ceil(m + (k === 'giant' ? 5 : 4) * s)), v = d.slice(lo, hi + 1), mx = Math.max(...v, bell(0) / s) * 1.05, bw = (w - 60) / v.length, X = i => 50 + (i - lo + .5) * bw, Y = y => 206 - y / mx * 190; return grid(w, 206, 16, mx, ticks(mx)) + bars(w, 206, lo, v, mx, () => 'teal').replace(/ data-k="b\d+"/g, '') + `<path d="${line(Array.from({ length: 121 }, (_, i) => { const x = lo - .5 + i / 120 * v.length; return [X(x), Y(bell((x - m) / s) / s)]; }))}" fill="none" stroke="var(--navy)" stroke-width="3"/>`; }, 'Chance of each total', true), go = () => { draw(); const d = dist(k, n), m = d.reduce((a, p, i) => a + p * i, 0), s = Math.sqrt(d.reduce((a, p, i) => a + p * (i - m) ** 2, 0)), q = d.reduce((a, p, i) => a + (i > m + 2.326 * s ? p : 0), 0); say.innerHTML = `${n} ${n > 1 ? 'days' : 'day'}: average ${fmt(m, 1)}, standard deviation ${fmt(s, 1)}. The bell says that 1% of the totals lie above ${fmt(m + 2.326 * s, 1)}. In truth it is <b>${pc(q, 1)}</b>.`; }; b.append(legend([['Exact', 'var(--teal)'], ['Bell', 'var(--navy)']])); controls(b, seg('Demand per day', [['stall', 'Fruit stall'], ['giant', 'Rare large customer']], k, v => { k = v; go(); }), range('Days', { min: 1, max: 30, value: n }, v => { n = v; go(); })); b.append(say); go(); },
    area(b) { figure(b, 'The area is the chance', 'Average 200 pieces a week, standard deviation 40.'); let z = 1.5; const say = el('<p class="say"></p>'), draw = plot(b, 230, w => { const X = v => 16 + (v + 3.6) / 7.2 * (w - 32), Y = v => 194 - v / .42 * 180, pts = (a, c) => Array.from({ length: 81 }, (_, i) => { const v = a + (c - a) * i / 80; return [X(v), Y(bell(v))]; }); return `<path d="${line(pts(-3.6, z))}L${X(z)} 194L${X(-3.6)} 194Z" fill="var(--teal)" opacity=".35"/><path d="${line(pts(z, 3.6))}L${X(3.6)} 194L${X(z)} 194Z" fill="var(--hot)" opacity=".45"/><path d="${line(pts(-3.6, 3.6))}" fill="none" stroke="var(--teal)" stroke-width="3.5"/><path d="M${X(z)} 14V194" stroke="var(--hot)" stroke-width="2.5"/>` + [-3, -2, -1, 0, 1, 2, 3].map(v => `<text x="${X(v)}" y="218" text-anchor="middle">${200 + 40 * v}</text>`).join(''); }, 'The bell curve with the area to the left of the stock', true), go = () => { draw(); say.innerHTML = `Stock ${fmt(200 + 40 * z)}: z = ${fmt(z, 2)}. Enough in <b>${pc(Phi(z), 1)}</b> of the weeks, too little in ${pc(1 - Phi(z), 1)}.`; }; b.append(legend([['Enough', 'var(--teal)'], ['Too little', 'var(--hot)']])); controls(b, range('Stock', { min: 80, max: 330, value: 260 }, v => { z = (v - 200) / 40; go(); })); b.append(say); go(); },
    cover(b) { figure(b, 'Promised and delivered', '500 real products. Share of the weeks in which the stock was too small.'); let q = 95, k = 'same'; const o = el('<div></div>'), say = el('<p class="say"></p>'), M = {}, f = () => M[k + q] ??= k === 'same' ? missIn(q / 100) : missOut(q / 100), go = () => { const v = f(), p = 1 - q / 100; flow(o, hbars([['Promised', p * 100, 'teal'], ['Really', v * 100, 'hot']], 24, 1, '%')); say.innerHTML = `Promise ${q}%, delivered <b>${pc(1 - v, 1)}</b>. That is ${fmt(v / p, 1)} times as many bad weeks as promised.`; }; b.append(o); controls(b, range('Promise', { min: 80, max: 99, value: q, show: v => v + '%' }, v => { q = v; go(); }), seg('Judged with', [['same', 'The same 48 weeks'], ['new', 'New weeks']], k, v => { k = v; go(); })); b.append(say); go(); },
    qq(b) { figure(b, 'Straight or bent?', 'Sorted values against the bell. The line is a perfect bell.'); const S = { noon: ['Orders from 12 to 13', NOON, 0], total: ['All pieces of a week', TOT, 0], size: ['Size of 500 products', MU, 0], log: ['Logarithm of the size', LG, 1], love: ['Love bird', LOVE, 0] }, T = { noon: 'Counts make small steps, but the points follow the line.', total: 'Weeks 1 to 36, all products together. Near the line, with small waves at the ends. This is luck.', size: 'The right end shoots up and the left end lies on the floor. No bell at all.', log: 'The same 500 products after a logarithm. Almost a perfect line: the size is lognormal.', love: 'Most weeks are zero, and then come the jumps. No smooth shape can describe this.' }; let k = 'noon'; const say = el('<p class="say"></p>'), draw = plot(b, 280, w => { const a = Stat.sorted(S[k][1]), n = a.length, m = mean(a), s = sd(a), z = a.map((_, i) => zq((i + .5) / n)), lo = Math.min(a[0], m + z[0] * s), hi = Math.max(a.at(-1), m + z.at(-1) * s), X = v => 58 + (v + 3.2) / 6.4 * (w - 72), Y = v => 244 - (v - lo) / (hi - lo) * 228, st = [.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 5000, 10000].find(x => (hi - lo) / x <= 5), tk = Array.from({ length: 8 }, (_, i) => (Math.ceil(lo / st) + i) * st).filter(v => v <= hi); return tk.map(v => `<path d="M58 ${Y(v)}H${w - 12}" stroke="var(--line)"/><text x="52" y="${Y(v) + 5}" text-anchor="end">${fmt(v)}</text>`).join('') + `<path d="M${X(z[0])} ${Y(m + z[0] * s)}L${X(z.at(-1))} ${Y(m + z.at(-1) * s)}" stroke="var(--navy)" stroke-width="2.5"/>` + a.map((v, i) => `<circle cx="${X(z[i])}" cy="${Y(v)}" r="${n > 100 ? 3 : 4.5}" fill="var(--teal)"/>`).join('') + [-3, -2, -1, 0, 1, 2, 3].map(v => `<text x="${X(v)}" y="268" text-anchor="middle">${v < 0 ? '−' + -v : v}</text>`).join(''); }, 'Q–Q plot', true), go = () => { draw(); say.innerHTML = `<b>${S[k][0]}</b>, ${S[k][1].length} values. ${T[k]}`; }; controls(b, seg('Data', Object.entries(S).map(([i, v]) => [i, v[0]]), k, v => { k = v; go(); })); b.append(say); go(); },
    spare(b) { figure(b, 'How many pumps are on the way?', `${FAIL} failures a month, ${LEADM} months of lead time.`); let S = 2, L = 25; const say = el('<p class="say"></p>'), co = (m, s) => upto(40, k => po(m, k) * (HOLD * Math.max(s - k, 0) + WAITC * Math.max(k - s, 0))), draw = plot(b, 230, w => { const m = FAIL * L / 10, v = Array.from({ length: 11 }, (_, k) => po(m, k)), mx = Math.max(.3, ...v); return grid(w, 196, 16, mx, ticks(mx)) + bars(w, 196, 0, v, mx, k => k > S ? 'hot' : 'teal'); }, 'Chance of each number on the way'), go = () => { draw(); const m = FAIL * L / 10; say.innerHTML = `Start with ${S}: nobody waits in <b>${pc(pC(m, S), 1)}</b> of the time. Pumps on the shelf and waiting lines cost ${fmt(co(m, S))} euros a month.`; }; b.append(legend([['Enough pumps', 'var(--teal)'], ['A line waits', 'var(--hot)']])); controls(b, range('Pumps at the start', { min: 0, max: 9, value: S }, v => { S = v; go(); }), range('Lead time, months', { min: 5, max: 50, step: 5, value: L, show: v => fmt(v / 10, 1) }, v => { L = v; go(); })); b.append(say); go(); },
    dice(b) { figure(b, 'From a chance to a waiting time', 'Rate 0.2 per week. Each U on the left becomes a time below.'); let U = [.5], r = Model.rng(8); const X = (t, w) => 52 + Math.min(t, 25) / 25 * (w - 68), Y = u => 212 - u * 196, T = u => -Math.log(1 - u) / .2, say = el('<p class="say" role="status"></p>'), draw = plot(b, 250, w => { const u = U.at(-1); return [0, .25, .5, .75, 1].map(v => `<path d="M52 ${Y(v)}H${w - 12}" stroke="var(--line)"/><text x="46" y="${Y(v) + 5}" text-anchor="end">${v}</text>`).join('') + `<path d="${line(Array.from({ length: 101 }, (_, i) => [X(i / 4, w), Y(1 - Math.exp(-.2 * i / 4))]))}" fill="none" stroke="var(--teal)" stroke-width="3.5"/>` + U.map(v => `<path d="M${X(T(v), w)} 204V220" stroke="var(--navy)" stroke-width="2" opacity=".55"/><path d="M52 ${Y(v)}h10" stroke="var(--navy)" stroke-width="2" opacity=".55"/>`).join('') + `<path d="M52 ${Y(u)}H${X(T(u), w)}V212" fill="none" stroke="var(--hot)" stroke-width="2.5"/><circle cx="${X(T(u), w)}" cy="${Y(u)}" r="6" fill="var(--hot)"/>` + [0, 5, 10, 15, w > 500 ? 20 : 0, 25].map(v => `<text x="${X(v, w)}" y="242" text-anchor="${v === 25 ? 'end' : 'middle'}">${v}${v === 25 ? ' weeks' : ''}</text>`).join(''); }, 'The cumulative curve of the exponential distribution', true), go = () => { draw(); const u = U.at(-1), t = U.map(T); say.innerHTML = `Last throw: U = ${fmt(u, 3)}, so T = <b>${fmt(T(u), 1)}</b> weeks. ${U.length > 1 ? `Average of ${U.length} throws: ${fmt(mean(t), 1)}. In the long run it is 5.` : ''}`; }, bt = (n, k) => { const x = el(`<button type="button"${k === 1 ? ' class="go"' : ''}>${n}</button>`); x.onclick = () => { for (let i = 0; i < k; i++) U.push(r()); if (U.length > 300) U = U.slice(-300); go(); }; return x; }; controls(b, bt('Throw once', 1), bt('Throw 40 times', 40)); b.append(say); go(); } }; })() }; }
