/* S7: reorder point and safety stock. The lamp importer is invented and known from S4 and S5: 36,000 lamps a year in 50 weeks, 3,795 per order, 100 thousand VND a year to keep one lamp. The 500 real products are in data/s3-demand.js (source `ret`). Results called "simulated" for the lamps: 2 million days, normal demand per day. */
{ const R = String.raw,
  plain = (x, d = 0) => fmt(x, d).replace(/,/g, '').replace('−', '-'), pc = (x, d = 0) => fmt(x * 100, d) + '%', root = Math.sqrt, { mean } = Stat,
  phi = z => Math.exp(-z * z / 2) / root(2 * Math.PI),
  PHI = z => { if (z < -8) return 0; if (z > 8) return 1; let s = z, t = z; for (let i = 3; i < 200; i += 2) { t *= z * z / i; s += t; } return .5 + s * phi(z); }, LOSS = z => phi(z) - z * (1 - PHI(z)),
  inv = (f, y, a = -4, b = 5) => { for (let i = 0; i < 60; i++) { const m = (a + b) / 2; f(m) > y === f(a) > y ? a = m : b = m; } return (a + b) / 2; }, Z = p => inv(PHI, p), ZL = l => inv(LOSS, l),
  MU = 720, SD = 120, LT = 4, Q = 3795, SL = SD * root(LT), SS = 1.645 * SL, RP = MU * LT + SS,
  nz = r => root(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r()),
  /* Real products: forecast by smoothing (0.2), error of the past weeks from week 5 on, order up to level at the end of every week */
  RUN = (() => { const memo = {}; let P; const prep = () => P ??= Real.products.map(p => { const y = p.weeks, F = [0, y[0]], S = []; for (let t = 1; t < 48; t++) F[t + 1] = F[t] + .2 * (y[t] - F[t]); let s = 0, n = 0; for (let t = 0; t <= 48; t++) { S[t] = n ? root(s / n) : 0; if (t >= 4 && t < 48) { s += (y[t] - F[t]) ** 2; n++; } } return { y, F, S, v: p.price }; });
    return (z, L) => memo[z + '|' + L] ??= (() => { let sold = 0, dem = 0, val = 0, good = 0; for (const { y, F, S, v } of prep()) { let i = null, pipe = Array(L).fill(0); for (let t = 20; t < 48; t++) { const up = Math.max(1, Math.ceil(F[t] * (L + 1) + z * S[t] * root(L + 1))); if (i === null) i = up; pipe.push(Math.max(0, up - i - pipe.reduce((a, b) => a + b, 0))); i += pipe.shift(); const have = Math.max(i, 0); i -= y[t]; if (t >= 24) { sold += Math.min(have, y[t]); dem += y[t]; val += Math.max(i, 0) * v; good += i >= 0; } } } return { fill: sold / dem, weeks: good / 12000, value: val / 24 }; })(); })(),
  tab = (h, rows) => `<div class="scroll"><table><thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
Lessons.s7 = { code: 'S7', title: 'Reorder point and safety stock', cpim: 6, lead: 'S5 told you how much to order. This lesson tells you when, and how much to keep for bad days. You will derive the formula that is in every planning system, and then test its promise on 500 real products. It does not keep it, and you will find out why.', strands: [],
  days: [['When do you order?', ['signal', 'position', 'point', 'drill1'], 60, 'You will set a reorder point, and avoid the mistake that makes people order everything twice.'],
    ['What can happen while you wait?', ['wait', 'error', 'cost', 'drill2'], 65, 'You will calculate a safety stock from forecast errors, and the price of each step from 90% to 99.9%.'],
    ['When the ship is late', ['late', 'two', 'act', 'drill3'], 60, 'You will add uncertain lead times, and see a case in which the famous formula is useless.'],
    ['95% of what?', ['which', 'fill', 'search', 'choose', 'drill4'], 65, 'You will derive the fill rate, and find out that the same words can mean 395 lamps or 43.'],
    ['Only on Mondays', ['monday', 'under', 'names', 'drill5'], 60, 'You will correct the formula for a world in which nobody looks at the stock every second.'],
    ['Does it keep its word?', ['test', 'why', 'levers', 'drill6'], 65, 'You will test the formula on 500 real products, find out how large each reason for its failure is, and compare more stock with a shorter lead time.'],
    ['One plan for the lamps', ['level', 'pool', 'care', 'report', 'drill7'], 60, 'You will choose the service level by its cost, and write rules that still work next year.']],
  sections: [
  /* ================= Part 1 ================= */
  { id: 'signal', lens: 'sc', title: 'How much is only half of a policy', html: R`
<p>The lamp importer from S4 and S5 sells 36,000 lamps a year, which is 720 a week, and since S5 he orders 3,795 at a time. That lesson answered the question "how much". It left a second question open, and for his customers the second one matters more. When does he place the order? His own answer is: "When the shelf is empty."</p>
<p>To see what this costs him, follow one cycle. One order lasts $3{,}795 / 720 = 5.3$ weeks, and the ship needs four weeks. If he waits for the empty shelf, each cycle has 5.3 weeks with lamps and four weeks without, so he has nothing to sell during 43% of the year. Compare this with a mistake in the order size. S5 showed that the cost curve is flat near its lowest point, so an order that is 20% too large costs him about 2% more. An error in the quantity costs some percent, while an error in the timing costs whole weeks of sales.</p>
<p>So the timing needs a rule that does not depend on how somebody feels when the shelf "looks low". The simplest rule is a number: when the stock falls to it, order. This number is the [[reorder point::The level of the inventory position at which you place the next order]]. If the future were certain, it would be easy to find. In the four weeks of waiting, $4 \cdot 720 = 2{,}880$ lamps are sold, so he should order when 2,880 are left, and the ship would arrive at the moment when the last lamp is sold.</p>
<p>The future is not certain, and this lesson is about what must be added to these 2,880 lamps. Before that, we must settle a smaller question that has emptied many budgets: 2,880 lamps <b>where</b>?</p>
<div data-ask="0"></div>` },
  { id: 'position', lens: 'tech', title: 'The signal must see the ship', html: R`
<p>Suppose that the computer compares the number 2,880 with the lamps on the shelf. On Monday it finds 2,850 and orders 3,795. On Tuesday it finds 2,710, which is again below 2,880, so it orders another 3,795. It does the same on Wednesday, and on every working day until the first ship arrives four weeks later. By then, 20 orders are on the sea.</p>
<p>The computer has followed its rule, but the rule looks at the wrong number. The shelf does not show that help is already on the way. A useful signal has to count everything that will be there when a new order arrives:</p>
$$\boxed{\;\text{inventory position} = \text{on the shelf} + \text{on order} - \text{promised to customers}\;}$$
<p>The [[inventory position::Stock on the shelf, plus everything ordered but not yet arrived, minus what is already promised to customers]] rises at the moment when you order, and not when the goods arrive. On Tuesday it is $2{,}710 + 3{,}795 = 6{,}505$, far above 2,880, and the computer stays quiet.</p>
<p>The position prevents double orders, but it is also the right measure for a deeper reason. An order that you place now arrives in four weeks. By that time, everything that is on order today has arrived too, because it left earlier. And nothing that you order after today can arrive before then. So the stock just before the new delivery is exactly</p>
$$\text{position today} - \text{demand of the next four weeks}$$
<p>and no later decision can change it. This sentence carries the rest of the lesson. The first term is known. So the question "when should I order?" has become a question about one random number: how much will be sold during the lead time?</p>
<div data-ask="1"></div>` },
  { id: 'point', lens: 'math', title: 'Why the average is not enough', html: R`
<p>Let $D_L$ be the demand during the lead time and $\mu_L$ its average. If you order when the position is $R$, then $R - D_L$ lamps are left just before the delivery. When this number is negative, customers are waiting.</p>
<p>With $R = \mu_L = 2{,}880$, the demand is larger than $R$ in about half of the cycles, because a symmetric number lies above its average half of the time. An order point without any addition therefore plans a shortage in every second cycle. The addition is called the [[safety stock::The part of the stock that is there for the uncertain part of the demand and of the lead time. On average, it is what is left when the delivery comes]]:</p>
$$\boxed{\;R = \mu_L + S\;}$$
<p>What does $S$ look like in a warehouse? The figure plays one year of the importer, with a standard deviation of 120 lamps per week. Do not watch the high points, which depend on the order size. Watch the lowest points of the green line, just before each delivery. First set $S$ to 0 and count how many of them fall below zero. Then set it to 395.</p>
<div data-fig="saw"></div>
<p>The lowest points move up and down around $S$, and they do so for every value of $S$ that you choose. This tells you what the safety stock is: the <b>average of the lowest points</b>. It is not a pile in the corner with a sign "do not touch". In about half of the cycles, some of it is used, and a safety stock that is never used would be too large.</p>
<p>The picture also shows what decides how large $S$ must be. If the lowest points lie close together, a small $S$ keeps all of them above zero. If they are spread widely, it does not. So the next part has to measure this spread.</p>
<div data-ask="2"></div>` },
  { id: 'drill1', lens: 'math', title: 'Practice: the signal', html: R`<div data-drills="0-4"></div>` },
  /* ================= Part 2 ================= */
  { id: 'wait', lens: 'math', title: 'From the spread of a week to a safety stock', html: R`
<p>We know the spread of one week, $\sigma = 120$, and we need the spread of four weeks together. If the weeks are independent, their variances add up (T5), so</p>
$$\sigma_L = \sigma\sqrt{L} = 120 \cdot \sqrt{4} = 240$$
<p>The spread doubles while the time becomes four times as long, because good and bad weeks partly cancel each other. The shape is also known. A sum of many small independent demands is nearly normal (T6). The importer wants enough lamps in 95% of all cycles, so he needs the point that a normal number exceeds in only 5% of the cases. It lies $z = 1.645$ standard deviations above the average:</p>
$$S = z\,\sigma\sqrt{L} = 1.645 \cdot 240 = 395 \qquad\qquad R = 2{,}880 + 395 = 3{,}275$$
<p>This formula is in nearly every planning system. Each of its three factors belongs to somebody else. The promise $z$ is a decision of the management. The uncertainty $\sigma$ depends on the forecast, and the waiting time $L$ on the supplier. When the stock is too high, it is worth asking whose factor is the reason.</p>
<p>The root decides how much each answer can bring. If the forecast error falls by half, the safety stock falls by half. If the lead time falls by half, it falls by only 29%, because $\sqrt{1/2} = 0.71$. From the formula alone you would conclude that a better forecast is always the stronger lever. Keep this conclusion in mind, because Part 3 and Part 6 will both contradict it, each for a different reason.</p>
<p>Everything here rests on two assumptions, independent weeks and a normal shape. We use them for the lamps now, and we test them on real products in Part 6.</p>
<div data-ask="3"></div>` },
  { id: 'error', lens: 'data', title: 'Which spread belongs in the formula?', html: R`
<p>Many systems put the standard deviation of the <b>demand</b> into the formula. An ice cream shop shows why this goes wrong. It sells 1,000 portions a week in summer and 100 in winter, so its demand has a standard deviation of about 450. But nobody is surprised by the summer. If the forecast knows the season, it misses by only about 80 portions. A safety stock for 450 would protect the shop against something that it already knows.</p>
<p>The known part of the demand belongs in the forecast, and through the forecast in $\mu_L$. Safety stock is only for the part that the forecast cannot see:</p>
<div class="key"><p>$\sigma$ is the standard deviation of the <b>forecast error</b>, measured over the whole lead time.</p></div>
<p>The second half of this sentence is easy to overlook, and it is often the more expensive half. The rule $\sigma\sqrt{L}$ assumes that the errors of different weeks are independent. Forecast errors usually are not. If a product becomes popular, the forecast is too low this week, and because it learns slowly, it is too low next week as well. Such errors add up instead of cancelling. In S6 you measured the result for 500 real products: over four weeks, the error was 2.43 times the error of one week, and not 2 times.</p>
<p>There is no need to repair the root with a better formula, since the error over the lead time can be measured directly. Go back to each past week, take the forecast that was made then, compare it with the demand of the next $L$ weeks together, and calculate the spread of these differences. The program does this for the 500 products and a lead time of three weeks.</p>
<div data-run="2"></div>
<p>The typical factor is 2.03 where the root promises 1.73. A company that uses the root for these products carries about 15% too little safety stock, for each product and before anything else goes wrong.</p>
<p>Sometimes a system stores only the MAE. For normal errors the average distance from the mean is $\sigma\sqrt{2/\pi} = 0.80\,\sigma$, so $\sigma \approx 1.25 \cdot \text{MAE}$. When a few errors are very large, this estimate is too small, because the MAE gives large errors less weight than the standard deviation does.</p>
<div data-ask="4"></div>` },
  { id: 'cost', lens: 'math', title: 'Why nobody can buy 100%', html: R`
<p>The factor $z$ was a decision, so somebody has to know what it costs. One lamp costs 100 thousand VND a year in storage (S5), and the safety stock lies there the whole year. This turns each promise into a yearly bill:</p>
${tab(['Promise per cycle', '$z$', 'Safety stock', 'Million VND per year', 'Orders with an empty shelf'], [.9, .95, .98, .99, .999].map(p => [pc(p, p > .99 ? 1 : 0), fmt(Z(p), 2), fmt(Z(p) * SL), fmt(Z(p) * SL / 10, 1), p > .99 ? 'one in 105 years' : `one in ${fmt(1 / (1 - p) / (36000 / Q), 1)} years`]))}
<p>Read the table by its steps. From 90% to 95%, the importer pays 8.7 million a year and gets five more points. From 99% to 99.9%, he pays 18 million and gets less than one. The price of a point rises, and the derivative tells you how fast. $z$ is the inverse of the function $\Phi$, and the slope of an inverse function is one divided by the slope of the original (T7):</p>
$$\frac{dz}{dp} = \frac{1}{\varphi(z)}$$
<p>At 95% this slope is $\frac{1}{0.103} = 9.7$, at 99% it is 38, and at 99.9% almost 300. The reason lies in the shape of the bell. Far from the middle the curve is very low, so you must move $R$ a long way to the right to cover even a few more cases. For 100% you would have to move it infinitely far.</p>
<p>It follows that "100% service" cannot be a target, because no stock reaches it. The useful question is at which point one more percent costs more than it brings. We can answer it in Part 7, when we also know what a missing lamp costs.</p>
<div data-ask="5"></div>` },
  { id: 'drill2', lens: 'math', title: 'Practice: safety stock', html: R`<div data-drills="4-9"></div>` },
  /* ================= Part 3 ================= */
  { id: 'late', lens: 'math', title: 'The customers or the ship?', html: R`
<p>Until now the ship always needed four weeks. In reality it sometimes needs three and sometimes six. Let the lead time have the average $L = 4$ and the standard deviation $\sigma_{LT} = 1$ week. The demand during the lead time is now a sum with a random number of terms, and in T5 you derived its variance:</p>
$$\boxed{\;\sigma_L = \sqrt{L\,\sigma^2 + \mu^2\,\sigma_{LT}^2}\;}$$
<p>The first term under the root comes from the customers, the second one from the supplier. For the lamps:</p>
$$\sqrt{4 \cdot 120^2 + 720^2 \cdot 1^2} = \sqrt{57{,}600 + 518{,}400} = 759$$
<p>The safety stock rises from 395 to <b>1,248</b> lamps. Before you accept this number, ask which of the two terms makes it so large. The figure shows both parts as one bar. Try to make the safety stock small twice: first only with a better forecast, then only with a more punctual ship.</p>
<div data-fig="parts"></div>
<p>With a perfect forecast, the importer would still need 1,184 lamps. With a perfectly punctual ship, he would need 395. The ship makes 90% of the variance, so work on the forecast can only change the other 10%. This is the first contradiction to the conclusion of Part 2: the forecast has the stronger place in the formula, but it is the wrong place to work.</p>
<p>The reason is in the units. The customers change by 120 lamps around an average of 720, which is a small part of a week. A ship that is one week late takes away a <b>whole</b> week of demand, 720 lamps. The faster a product sells and the more regular its customers are, the more its safety stock depends on the supplier. For a slow product with irregular customers it is the other way round. So calculate both terms before you decide where to improve.</p>
<div data-ask="6"></div>` },
  { id: 'two', lens: 'data', title: 'When the correct spread gives the wrong stock', html: R`
<p>The last formula gives the correct standard deviation for any lead time. But then we multiply it by $z$, and this step needs more than a standard deviation. It needs the shape of a bell. Lead times often have another shape.</p>
<p>Take a supplier who delivers in 2 weeks when the goods are in his store. This is true for 90% of the orders. For the other 10% he must produce first, and it takes 6 weeks. The demand is 100 a week with $\sigma = 10$. The average lead time is 2.4 weeks and its variance 1.44, so $\sigma_L = \sqrt{2.4 \cdot 100 + 100^2 \cdot 1.44} = 121$. Set $R$ with the formula, and compare the promise with what this supplier really delivers:</p>
${tab(['Promise', 'Formula says $R$', 'Really delivered', 'Really needed $R$'], [['89%', '388', '90%', '<b>232</b>'], ['95%', '439', '<b>90%</b>', '600'], ['99%', '521', '<b>90%</b>', '631']])}
<p>Two things are strange here. At 89%, the formula asks for 156 pieces more than necessary. At 95% and 99%, it asks for more and more pieces, and the service does not move at all. Look for the reason in the figure: slide the red line from 240 to 550 and watch the last number.</p>
<div data-fig="faces"></div>
<p>The demand during the lead time has two hills, one near 200 and one near 600, with almost nothing between them. An order point anywhere in the gap covers the first hill completely and the second one not at all, so each piece that you add there costs money and protects nobody. The bell (dashed) puts its centre at 240 and a large part of its weight into the gap, at values that never happen.</p>
<p>Eppen and Martin showed with examples of this kind how far the usual procedure can miss its goal. {{epm}} Chopra, Reinhardt and Dada found that the advice can fail as well: at the service levels that most companies use, a more reliable lead time does not always reduce the stock that is needed. {{chd}} The advice of the last section, "work on the larger term", is therefore safe only if the lead times have one hill.</p>
<p>So draw the lead times before you calculate with them. If you see two hills, the average describes neither of them, and no value of $z$ repairs this. What helps is information: ask the supplier at each order whether the goods are in his store. Then you know which hill you are on, and each hill alone is narrow.</p>
<div data-ask="7"></div>` },
  { id: 'act', lens: 'sc', title: 'What is each improvement worth?', html: R`
<p>Safety stock treats a symptom. It makes an uncertain supplier bearable, and it does so every day for a price. With the formula of this part you can now calculate what it would be worth to treat the cause ($\sigma_{LT} = 1$ week, 95%):</p>
${tab(['Measure', '$\\sigma_L$', 'Safety stock', 'Saved'], (() => { const f = (L, s, m) => root(L * s * s + 720 * 720 * m * m), b = 1.645 * f(4, 120, 1); return [['As it is', f(4, 120, 1)], ['Forecast error 25% smaller', f(4, 90, 1)], ['Two weeks by plane, equally unreliable', f(2, 120, 1)], ['Four weeks, but half as unreliable', f(4, 120, .5)], ['Four weeks, always on time', f(4, 120, 0)]].map(([n, v], i) => [n, fmt(v), fmt(1.645 * v), i ? fmt(b - 1.645 * v) + ' lamps' : '']); })())}
<p>The second and the third line are the projects that companies like to start, a new forecasting system and a faster way of transport. Each of them saves some percent of the safety stock. A ship that is half as unreliable, with the same speed, saves almost half of it. (The plane also shortens the pipeline and the reaction time, so it can be right for other reasons. For the safety stock it does little as long as it is just as unreliable.)</p>
<p>How do you reach the fourth line without a new supplier? The first step is to know the real lead times. Many systems store only the promised date, so nobody can say how late the ship usually is, and the discussion with the forwarder has no basis. Once ordered, promised and arrived dates are written down, a cause often becomes visible, and part of it is usually on your own side. A supplier who receives orders at irregular moments must fit each one into a full workshop, and you know from S17 what irregular arrivals do to waiting times. An order every second Monday, together with a plan of the next three orders, lets him buy material and reserve capacity earlier.</p>
<p>What remains can still be made less harmful. If you learn on day 10 that the ship will be late, 18 days are left to send 300 lamps by plane or to tell the customers. The delay is the same, but it is no longer a surprise, and safety stock is only needed against surprises.</p>
<div data-ask="8"></div>` },
  { id: 'drill3', lens: 'math', title: 'Practice: uncertain lead times', html: R`<div data-drills="9-13"></div>` },
  /* ================= Part 4 ================= */
  { id: 'which', lens: 'sc', title: 'Two managers agree on different things', html: R`
<p>"We need 98% service," says the manager of the warehouse. "Agreed, 98%," answers the manager of sales. Each of them has a clear picture in mind, but they are two different pictures.</p>
<p>The first manager counts cycles. For him, 98% means that in 98 of 100 order cycles the shelf does not become empty. This is the [[cycle service level::The share of order cycles in which nothing is missing]], and it is what we have used until now. The second manager counts lamps. For her, 98% means that 98 of 100 lamps are delivered at once. This is the <b>fill rate</b>, which you know from S2.</p>
<p>Why did we begin with the first one? Because it is easy: one value of the bell gives the answer. But it answers a question that no customer asks. It says how <b>often</b> something is missing, and not how <b>much</b>. A cycle in which one lamp is missing and a cycle in which 500 are missing both count as one bad cycle.</p>
<p>For the importer, the two numbers must lie far apart. With $S = 395$, the shelf becomes empty in 5% of the cycles, but then only some of the lamps are missing, and a cycle has 3,795. So his fill rate must be much higher than 95%. To know how high, we need the average number of missing lamps.</p>
<div data-ask="9"></div>` },
  { id: 'fill', lens: 'math', title: 'From the bell to the fill rate', html: R`
<p>The hard part is already done. In T9 you derived the expected shortage of a normal demand, $\sigma \cdot L(z)$ with $L(z) = \varphi(z) - z(1 - \Phi(z))$. The uncertain time is now the lead time, so on average</p>
$$\text{missing per cycle} = \sigma_L \cdot L(z)$$
<p>To get a share, divide by the number of lamps that customers ask for in one cycle. In the long run this is $Q$, because each cycle brings $Q$ lamps, and what comes in must go out. This gives</p>
$$\boxed{\;\text{fill rate} = 1 - \frac{\sigma_L\,L(z)}{Q}\;} \qquad\blacksquare$$
<p>For the lamps, $L(1.645) = 0.0209$, so $240 \cdot 0.0209 = 5$ lamps are missing in an average cycle of 3,795. (Most cycles miss nothing. In the bad 5%, about 100 lamps are missing.) The fill rate is <b>99.87%</b>. The same warehouse, with the same stock, can be reported as "95%" and as "99.9%", and both numbers are correct.</p>
<p>The formula also contains something that the cycle service does not: the order size $Q$. A shortage can only happen in the last days before a delivery. With large orders, there are few deliveries in a year, so there are few such moments, and the missing lamps are divided by a larger number. In S5, $Q$ was a question of cost, and the cost hardly depended on it. Here $Q$ has a second effect, and this one is not small: <b>a large order protects the customer</b>, and a small one needs more safety stock for the same fill rate. Whoever cuts the order size to save stock should calculate both effects.</p>
<p>(The formula assumes that a shortage is over when the next delivery comes. If $Q$ is smaller than $\sigma_L$, this is often false, and you should simulate.)</p>
<div data-ask="10"></div>` },
  { id: 'search', lens: 'tech', title: 'The same sentence, 43 lamps or 493', html: R`
<p>In practice the calculation runs backwards. The promise is given, a fill rate of 98%, and we look for the safety stock. Solve the last formula for the loss function:</p>
$$L(z) = \frac{(1 - \beta)\,Q}{\sigma_L} = \frac{0.02 \cdot 3{,}795}{240} = 0.316$$
<p>No formula gives $z$ from this, but $L$ always falls when $z$ rises, so a short search finds it (T8): $z = 0.18$, and $S = 0.18 \cdot 240 = 43$ lamps. If the 98% had meant cycles, the answer would be $2.05 \cdot 240 = 493$. The two managers who agreed on "98%" agreed on two stocks that differ by a factor of 11.</p>
<p>Before you conclude that the fill rate is the cheap choice, change the order size:</p>
${tab(['Lamps per order', 'Safety stock for a fill rate of 95%', '98%', '99%'], [400, 720, 1500, Q].map(q => [fmt(q), ...[.95, .98, .99].map(b => fmt(ZL((1 - b) * q / SL) * SL))]))}
<p>With 400 lamps per order, the same 98% needs far more stock than with 3,795. The table repeats the argument of the last section in numbers: small orders bring many dangerous moments. Its last line contains something else, a <b>negative</b> safety stock of −151 for a fill rate of 95%. This is no error in the calculation. Whoever accepts that 5% of 3,795 lamps are missing accepts 190 missing lamps in every cycle, and for that he may order so late that the shelf is usually empty before the ship comes. Nobody who says "95%" wants this. A target that leads to nonsense is a wrong target, and it is better to find this out here than in the warehouse.</p>
<div data-fig="mean"></div>
<p>The two bars of the figure answer to different things. Move the safety stock, and the cycle service reacts strongly while the fill rate hardly moves. Change the lamps per order, and it is the other way round: the first bar stays where it is, and the second one falls. So a report with only one of these numbers hides one of the two decisions. The program does the search for any product.</p>
<div data-run="0"></div>` },
  { id: 'choose', lens: 'sc', title: 'The right measure follows the damage', html: R`
<p>Neither number is better in general. The choice depends on what happens to the customer when something is missing, and in particular on whether the damage grows with the number of missing pieces.</p>
<p>If a production line stops, it stops for one missing screw as well as for 100. The damage depends on <b>whether</b> something is missing, so the cycle service is the right measure. In a shop, each customer who gets nothing goes to another shop. Here the damage grows with every piece, and the fill rate measures it. For a patient who needs a medicine, what counts is <b>how long</b> he waits, and neither of the two numbers shows this. A company with such customers has to measure the days until the delivery.</p>
<p>One case deserves special attention, because the usual reports hide it. A customer orders ten products and needs all of them. If each product has a service of 95%, and the shortages are independent, the box is complete with the probability</p>
$$0.95^{10} = 60\%$$
<p>Every product manager reports a good number, and four of ten customers still receive an incomplete box. No product is to blame. The measure was taken in the wrong place, at the product and not at the order. If your customers order many lines at once, measure complete <b>orders</b>, and expect that this number is much lower than all the others.</p>
<p>Whatever you choose, write the definition next to the number: "Fill rate: pieces delivered from the shelf on the day of the order, divided by pieces ordered, per week, all shops." Without it, the two managers from the beginning of this part will agree again. In D7 you will build a page of such numbers.</p>
<div data-ask="11"></div>` },
  { id: 'drill4', lens: 'math', title: 'Practice: cycle service and fill rate', html: R`<div data-drills="13-18"></div>` },
  /* ================= Part 5 ================= */
  { id: 'monday', lens: 'math', title: 'If you look only once a week', html: R`
<p>So far, somebody or something watched the stock at every moment and ordered as soon as the position reached $R$. Often this is not possible, or not useful. The ship leaves every Friday, or the planner has 2,000 products and comes to the lamps on Mondays. This is called [[periodic review::Look at the stock at fixed times only, for example every Monday, and order then]].</p>
<p>The usual rule for this case is: every Monday, order as much as is missing to a fixed level $M$. How high must $M$ be? Use the thought from Part 1 again and ask which demand today's decision must cover. The order of today arrives in 4 weeks. The next chance to order comes in one week, and that order arrives in 5. Until then nothing else can help, so the position of today must last for <b>five</b> weeks:</p>
$$\boxed{\;M = \mu\,(L + T) + z\,\sigma\sqrt{L + T}\;}$$
<p>$T$ is the time between two looks, and $L + T$ is the [[protection interval::The time that today's decision must cover: the lead time plus the time until the next chance to order]]. For the lamps:</p>
$$M = 720 \cdot 5 + 1.645 \cdot 120 \cdot \sqrt{5} = 3{,}600 + 441 = 4{,}041$$
<p>To test the argument, we simulated two million days with this rule. In 95.0% of the cycles nothing was missing, as promised. With a level for only four weeks, 3,275, it was 11%. The missing week does not make the plan a little worse. It destroys it, because one week of demand (720) is almost twice the whole safety stock (395).</p>
<p>The protection interval also changes how you should judge a supplier. One who delivers within a day but accepts orders only once a month leaves you without help for up to a month, whatever his catalogue says about "delivery in 24 hours". For such a supplier, the question "may I order more often?" is worth more than any discussion about faster trucks.</p>
<div data-ask="12"></div>` },
  { id: 'under', lens: 'data', title: 'How a correct formula reaches only 53%', html: R`
<p>Many companies mix the two rules without noticing it. They calculate a reorder point $R = 3{,}275$ as in Part 2, which assumes that somebody looks at every moment. But the program that compares the position with $R$ runs only at night, or only on Mondays. We simulated what is left of the 95%:</p>
${tab(['The stock is checked', 'When it orders, the position is below $R$ by', 'Cycles without a shortage'], [['At every moment', '0', '95%'], ['Every evening', '82 lamps on average', '<b>90%</b>'], ['Every Monday', '371 lamps on average', '<b>53%</b>']])}
<p>The formula, the demand and the supplier are the same in all three lines. Only the moment of looking changes, and with it the middle column. The figure shows where these lamps go. Follow the falling line to the point where it crosses the red level, and then to the next day on which somebody looks.</p>
<div data-fig="look"></div>
<p>The distance between the red level and the point where the order is written is the [[undershoot::How far the stock is already below the reorder point when somebody notices it]]. During this time the stock goes on falling, and nobody has ordered yet. With a weekly look, the undershoot takes 371 lamps on average, and the safety stock has only 395. It is nearly used up before the lead time even begins.</p>
<p>Because we know the reason, we can repair the formula. The position crosses $R$ at a random moment between two looks, so the undershoot is spread evenly between 0 and one period of demand, $\mu T$. From T9, such a number has the average $\frac{\mu T}{2}$ and the variance $\frac{(\mu T)^2}{12}$. The first belongs to the average demand that $R$ must cover, the second to the uncertainty:</p>
$$R = \mu L + \frac{\mu T}{2} + z\sqrt{L\sigma^2 + \frac{(\mu T)^2}{12}} = 2{,}880 + 360 + 1.645 \cdot 317 = 3{,}762$$
<p>In the simulation, this gives 94%. The program lets you check it, and try a look every second week.</p>
<div data-run="3"></div>
<p>This is a typical failure of planning systems. Each part is correct, but the formula assumes something that the program does not do. When a system "always runs out although the formula is right", ask first how often it looks.</p>
<div data-ask="13"></div>` },
  { id: 'names', lens: 'tech', title: 'Four rules in the software, two questions', html: R`
<p>Planning systems offer a choice of rules with different names. They become easy to compare if you ask each of them the two questions of this lesson, when to order and how much:</p>
${tab(['Rule', 'When', 'How much', 'Good for'], [['$(R, Q)$', 'At $R$, watched all the time', 'Always $Q$', 'Full pallets, one supplier per product'], ['$(s, S)$ or min-max', 'At $s$ or below', 'Up to $S$', 'Products with orders of very different sizes'], ['$(T, M)$', 'Every $T$ days', 'Up to $M$', 'Many products from one supplier, fixed ship days'], ['Kanban', 'When a box becomes empty', 'One box', 'Parts next to the machine']])}
<p>The real decision behind this table is whether to watch all the time or at fixed times. Watching saves stock, but less than people expect. For the lamps, the root contains 4 weeks in place of 5, so the safety stock is 395 and not 441, a difference of 47 lamps or 12%. What do fixed days bring in return? All products of one supplier can be ordered together, and S5 showed how much a shared container is worth. For most companies that buy many products from few suppliers, the shared container is worth more than 12% of the safety stock.</p>
<p>The names themselves are a source of mistakes. In one book $S$ is the safety stock, in another one the upper level. In one system "minimum stock" is the reorder point, in another one the safety stock. If the importer typed 395 into a field that expects 3,275, the system would order when 395 lamps are left. They last for half a week, and the shelf would be empty for the other three and a half. So before you type a number into a field, find out what the system <b>does</b> when the stock reaches it.</p>
<div data-ask="14"></div>` },
  { id: 'drill5', lens: 'math', title: 'Practice: review periods', html: R`<div data-drills="18-22"></div>` },
  /* ================= Part 6 ================= */
  { id: 'test', lens: 'data', title: 'Five hundred promises, tested', html: R`
<p>All results until now were calculated or simulated in a world that follows the assumptions: independent weeks and a normal demand. The lamps are invented, so they had no choice. Now we test the same rule in a world that nobody designed for it, with the 500 real products of the British online shop. {{ret}}</p>
<p>We play the planner for 24 weeks. At the end of each week he forecasts with exponential smoothing, $\alpha = 0.2$ (S6), and measures $\sigma$ from all forecast errors that he has seen so far, separately for each product. The supplier needs 2 weeks and the shop orders once a week, so the protection interval is 3 weeks, and the level is $3 \cdot \text{forecast} + z\,\sigma\sqrt{3}$. The planner uses only what was known at that time. For $z = 1.645$, the formula promises 95%.</p>
<p>Before you look at the red bars, write down what you expect. Then try to reach 95% with the slider for $z$, and watch what the average stock does.</p>
<div data-fig="real"></div>
<p>There was enough for everybody in only <b>${pc(RUN(1.645, 2).weeks)}</b> of the product weeks, and only <b>${pc(RUN(1.645, 2).fill)}</b> of the pieces were delivered at once. The formula accepted 5% bad weeks, and there were 13%.</p>
<p>The natural reaction is more safety stock. With $z = 3.5$, the formula promises 99.98%. In reality, ${pc(RUN(3.5, 2).weeks)} of the weeks and ${pc(RUN(3.5, 2).fill)} of the pieces are fine, and the shop has ${fmt((RUN(3.5, 2).value / RUN(1.645, 2).value - 1) * 100)}% more money on the shelf. If the shop had only been a little too optimistic about $z$, this would have solved the problem. It did not, so the error must lie somewhere else in the formula. The next section looks for it.</p>
<div data-ask="15"></div>` },
  { id: 'why', lens: 'data', title: 'Where the missing ten points go', html: R`
<p>It is easy to name reasons why a formula fails in practice. It is more useful to know how large each reason is, because only then can you decide which one to work on. So we repair one assumption after the other and measure what each repair brings.</p>
<p>We count as the program below does: for each product and each week, did the level cover the real demand of the next three weeks? Counted in this way, the formula promises 95% and keeps 84.8%. Ten points are missing.</p>
<div data-fig="ladder"></div>
<p><b>The errors do not cancel: 2.1 points.</b> This is the reason that you know from Part 2. If the planner measures the error over three weeks directly, and does not multiply by $\sqrt{3}$, he reaches 86.9%. The repair is free.</p>
<p><b>The whole shop moved: 1.4 points.</b> From week 37 on, Christmas came, and the products sold 17% more than their forecasts, nearly all in the same direction. If somebody had known the total of the shop in advance, the result would be 88.3%. This is less than most people guess. Christmas is easy to remember, and therefore it gets more blame than it deserves.</p>
<p><b>The spread itself changed: 4.2 points.</b> This is the largest part, and it is easy to miss, because the formula treats $\sigma$ as a known number. It is an estimate from the past of one product, and the past was often calm. For one third of the products, the errors in the test weeks were more than one and a half times as large as before. With the spread that these products really had in the test weeks, the result would be 92.5%. No planner can know this in advance, so this step is a diagnosis and not a repair.</p>
<p><b>The shape is no bell: 2.5 points.</b> Even with the correct spread, the errors have a longer tail than a normal number, so the last points are missing.</p>
<p>Behind the last two steps you find the same event. In 56% of all failures, at least one of the three weeks had a demand of more than five times the forecast, usually because a wholesaler bought hundreds of pieces at once. Such an order makes the spread jump, and no bell contains it. The failures are also not spread evenly: one third of the products causes 70% of them. (The sizes of the steps depend a little on their order, because the causes overlap. For 90% or 99% they change as well, as the figure shows.)</p>
<div data-run="1"></div>
<p>What does this mean for the planner? The first repair is free, and a calendar brings a part of the second one, but both together are only a third of the way. For the rest, a better formula for all 500 products is not the answer. T6 gave a better one: serve normal orders from stock, and promise the wholesaler a date. Since the failures sit in few products, this is a talk with some customers and not a new system. In K2 and K6 you will also learn to estimate the spread of one product with the help of similar ones. Until then, treat the result of the formula as a good <b>first</b> number that ranks the products correctly, and report to your boss only the service that you have <b>measured</b>.</p>
<div data-ask="16"></div>` },
  { id: 'levers', lens: 'sc', title: 'More stock, or less waiting?', html: R`
<p>If more stock does not repair the service, what does? Give the shop the same money, about 130,000 pounds on the shelf, but let the supplier become faster. For each lead time, we looked for the $z$ that uses exactly this money:</p>
${tab(['Lead time', '$z$ for the same money', 'Pieces delivered at once', 'Weeks with enough'], [['4 weeks', '1.01', '66%', '79%'], ['2 weeks', '1.645', '78%', '87%'], ['1 week', '2.16', '87%', '92%'], ['The next Monday', '3.21', '<b>94%</b>', '97%']])}
<p>When two weeks of lead time disappear, the shop delivers 94% of the pieces in place of 78%, with the same money. In the last section but one, it did not reach this number with nearly twice the money. According to the formula, this should not happen. In Part 2 the root said that time is the weak lever. This is the second contradiction, and the last section explains it.</p>
<p>The formula knows one effect of time, the smaller root. The real data contain two more. When the errors of several weeks point in the same direction, a shorter interval gives them less time to add up, so the spread falls faster than the root says. And a forecast for next week is better than one for the week after next, because less can change until then. All reasons in the ladder of the last section, the shared errors, the season and the changing spread, need time to do damage. Safety stock pays for the damage, and a shorter lead time prevents it.</p>
<p>For the talk with the supplier, this gives you a number. You can calculate how much stock would be needed for 94% with the slow delivery, or that it cannot be reached at all, and compare this with the price of a delivery in one week.</p>
<div data-ask="17"></div>` },
  { id: 'drill6', lens: 'math', title: 'Practice: promises and reality', html: R`<div data-drills="22-26"></div>` },
  /* ================= Part 7 ================= */
  { id: 'level', lens: 'math', title: 'Who decides that 95% is right?', html: R`
<p>Until now, "95%" came from nowhere. It is a decision about money, so it should follow from costs. In S4 you compared the cost of one more piece with its use, and found the chance of a shortage that you should accept:</p>
$$p = \frac{h\,Q}{b\,D}$$
<p>The formula says when a shortage is worth its price. Protection is expensive when a piece costs much to keep ($h$), and it is rarely needed when orders are large and cycles are few ($Q/D$). A shortage is expensive when a missing piece costs much ($b$). For the lamps, $h = 100$ thousand VND per year, $Q = 3{,}795$ and $D = 36{,}000$. If a missing lamp costs $b = 200$ thousand, the lost profit and an unhappy customer, then $p = \frac{379{,}500}{7{,}200{,}000} = 5.3\%$. So 95% per cycle was about right. For $b = 1{,}000$ thousand it would be 99%.</p>
<p>The weak point is $b$. Nobody knows exactly what an unhappy customer costs, and if you ask for this number, you will get either no answer or a random one. So turn the calculation around, as with the exchange curve in S5. Say to the head of sales: "With 95% we act as if one missing lamp costs us 200 thousand. With 99% we act as if it costs 1 million. Which of the two is closer to the truth?" People who cannot give a number can usually compare two.</p>
<p>The formula also shows that one level for all products cannot be right. Products with a high $\frac{bD}{hQ}$, which are cheap to keep and expensive to miss, deserve a higher level than the others. In project 2 you will do this for 50 products, with a budget that is too small for all wishes.</p>
<div data-ask="18"></div>` },
  { id: 'pool', lens: 'math', title: 'Four warehouses or one', html: R`
<p>The importer wants to be closer to his customers and plans four regional warehouses. Each gets a quarter of the demand. The total demand does not change, so why should the safety stock?</p>
<p>In one warehouse, a strong week in the north and a weak week in the south cancel each other. In four warehouses they cannot, because the lamps in the south do not help a customer in the north. T5 gives the size of this effect. If four independent regions have the spread $\sigma_1$ each, the country has $\sqrt{4}\,\sigma_1$. Our 240 for the country therefore means 120 for each region:</p>
$$\text{one warehouse: } 1.645 \cdot 240 = 395 \qquad\qquad \text{four: } 4 \cdot 1.645 \cdot 120 = 790$$
<p>Four warehouses need <b>twice</b> the safety stock, and $n$ warehouses need $\sqrt{n}$ times as much. This is the price of being close.</p>
<p>The argument depends on independent regions. If they move together, with the correlation $\rho$, the variance of the country is $\sigma_1^2\,(n + n(n - 1)\rho)$. For $\rho = 0.5$, the spread is $\sqrt{4 + 6} = 3.16$ times $\sigma_1$, and four warehouses need only $\frac{4}{3.16} = 1.26$ times as much stock as one. This sounds like good news for the regional plan, but read it from the other side: when all regions have their strong weeks together, one central warehouse cannot balance them either. Both plans then need a lot of stock.</p>
<p>The same thought appears in other forms: a common part for three products, or a neutral box that gets its label only after the customer has ordered. All of them delay one decision, namely who gets the piece. So whenever you see several small stocks of the same thing, ask whether this decision can be made later.</p>
<div data-ask="19"></div>` },
  { id: 'care', lens: 'sc', title: 'Why good numbers become bad ones', html: R`
<p>The importer calculates all reorder points in January. In June, the system "does not work" any more. Nothing in the program has changed, and this is the problem. $\mu$, $\sigma$ and $L$ describe a moment, and Part 6 showed that $\sigma$ changes within half a year for one of three products.</p>
<p>Each number should be renewed as fast as it gets old. The forecast and its error change every week, so the computer must calculate them every week, together with $R$ or $M$. Nobody should type them by hand. Lead times change more slowly, and a check every three months is enough: compare the field in the system with the last ten real deliveries. This field is often years old, and Part 3 showed how much depends on it. The comparison of promise and result belongs between the two. Once a month, look at promised 95% and delivered 87%, and go through the ten worst products one by one.</p>
<p>Some changes do not wait for a rhythm. A new supplier, a promotion or the end of a product must change the numbers on the same day, because a formula that learns from the past cannot see them coming.</p>
<p>There is a second way in which numbers become bad, and it looks like care. After each shortage somebody raises the safety stock "to be sure", and after each clearance sale somebody lowers it. Each change reacts to one event, which was often only chance. After two years, the numbers show which events people remember, and no longer how uncertain the products are. Forbidding such changes does not help, since planners often know something that the system does not. It is enough to ask for a reason and an end date: after three months the change disappears, unless somebody renews it.</p>
<div data-ask="20"></div>` },
  { id: 'report', lens: 'sc', title: 'One page for the importer', html: R`
<p>The importer began with "I order when the shelf is empty". This is what you can tell him now, for a ship that needs exactly 4 weeks:</p>
${tab(['Question', 'Answer', 'From'], [['How much?', '3,795 lamps, or 4,000 if this fills the container', 'S5'], ['When?', 'Position at 3,275, if the system looks at every sale. 3,357 if it looks every evening', 'Parts 2 and 5'], ['How often is the shelf empty?', 'About once in two years, for a few days', 'Part 2'], ['How many customers get their lamp at once?', '99.9%', 'Part 4'], ['Average stock', '$\\frac{3{,}795}{2} + 395 = 2{,}293$ lamps', 'S4'], ['Cost of the safety stock', '39.5 million VND a year', 'Part 2'], ['What if the ship varies by one week?', '1,248 lamps of safety in place of 395', 'Part 3']])}
<p>If he reads only one line, it should be the last one. The importer talks about his customers all day, and he thinks about a better forecast. But the customers cause a tenth of his uncertainty, and the ship causes the rest. No other number on this page can change by a factor of three.</p>
<p>The page also needs one honest sentence. All its numbers are calculated for a calm world, and in Part 6 a promise of 95% became 87% with real products. So he should write down from now on how often the shelf is really empty, and compare it with this page after a year.</p>
<div data-essay="0"></div>
<div data-essay="1"></div>` },
  { id: 'drill7', lens: 'math', title: 'Practice: decisions', html: R`<div data-drills="26-31"></div>` }],
  mine: [[R`Explain it`, R`A shop owner says: "I keep two weeks of stock for every product, so I am safe." Explain to him, without a formula, why the same two weeks can be far too much for one product and far too little for another.`], [R`Use it`, R`Choose something that you must never run out of: medicine, coffee, money for the bus. How long does it take to get more? What is more uncertain, your use or the delivery? Set a reorder point, and say what you would do to make the safety stock smaller.`], [R`Doubt it`, R`In this lesson, a correct formula failed because of something that it did not say. Describe one rule or number that you trust in your studies or work, and write down what it assumes. How could you check it with old data?`]],
  asks: [
    { q: 'A shop sells 50 bags of rice a day without any variation. The supplier needs 6 days. At how many bags do you order?', num: 300, tol: .5, hint: 'Demand during the lead time.', why: '$6 \\cdot 50 = 300$.' },
    { q: 'On the shelf: 400. On order: 600. Promised to customers: 150. What is the inventory position?', num: 850, tol: .5, hint: 'Shelf plus order minus promised.', why: '$400 + 600 - 150 = 850$.' },
    { q: 'You order at exactly the average demand of the lead time. In about how many percent of the cycles does something go missing?', num: 50, tol: 1, hint: 'How often is a symmetric number above its average?', why: 'In half of the cycles. An average is not a safe number.' },
    { q: 'The lead time falls from 9 days to 4. Which percentage of the safety stock is saved?', num: 33.3, tol: .4, hint: '$\\sqrt{9} = 3$ and $\\sqrt{4} = 2$', why: 'From 3 to 2 units: a third. The rest of the formula stays.' },
    { q: 'A product sells 1,000 in summer and 200 in winter, every year, and the forecast knows it. Its errors have $\\sigma = 50$. Which number goes into the safety stock?', opts: [['50, the spread of the errors', 'The known season belongs into the forecast.'], ['About 400, the spread of the demand', 'This would pay for something that you know already.'], ['0, because the forecast is good', 'It is still wrong by 50.']] },
    { q: 'Why does the step from 99% to 99.9% cost more than the step from 90% to 95%?', opts: [['The bell is very flat there, so you need many more pieces for each additional case', 'The slope is $1/\\varphi(z)$, and $\\varphi$ is tiny.'], ['The warehouse becomes full', 'Possible, but not the reason in the formula.'], ['The lead time becomes longer', 'It does not change.']] },
    { q: 'Demand 100 a day with $\\sigma = 30$. Lead time 9 days on average, with a standard deviation of 1.2 days. What is $\\sigma_L$?', num: 150, tol: .2, hint: '$\\sqrt{9 \\cdot 900 + 100^2 \\cdot 1.44}$', why: '$\\sqrt{8{,}100 + 14{,}400} = \\sqrt{22{,}500} = 150$.' },
    { q: 'The supplier with two faces: 90% of deliveries take 2 weeks, 10% take 6. You want 95%. What helps most?', opts: [['Ask at each order whether he has the goods, and look for another way only then', 'A known delay is no uncertainty.'], ['Raise $R$ from 439 to 500', 'It lies in the desert between the two hills, and changes nothing.'], ['A better forecast', 'The customers are not the problem here.']] },
    { q: 'What is the first step to a more reliable lead time?', opts: [['Write down the real arrival date of each order', 'You cannot improve or discuss what you do not know.'], ['Threaten the supplier', 'With what? You have no numbers yet.'], ['Order twice as much', 'This hides the problem behind stock.']] },
    { q: 'In 50 cycles a year with 1,000 pieces each, the shelf was empty 5 times, and each time 20 pieces were missing. What is the fill rate in percent? One decimal.', num: 99.8, tol: .05, hint: '100 missing of 50,000.', why: '99.8%, while the cycle service is only 90%.' },
    { q: 'You halve $Q$ and keep the safety stock. What happens to the share of missing pieces?', opts: [['It doubles', 'The dangerous moment before a delivery now comes twice as often.'], ['Nothing', 'This is true for the cycle service, not for the fill rate.'], ['It halves', 'Smaller lots mean more moments of danger.']] },
    { q: 'A customer orders five products, each with a cycle service and fill rate of 98%, independent of each other. In how many percent of the cases is the box complete? One decimal.', num: 90.4, tol: .1, hint: '$0.98^5$', why: '90.4%. One of ten customers misses something.' },
    { q: 'Lead time 1 day, but the supplier takes orders only on the first day of a month (30 days). How many days must an order cover?', num: 31, tol: .1, hint: '$L + T$', why: '31 days. The review period is the real problem.' },
    { q: 'A shop sells 200 a week and checks the stock every Monday. How far below the reorder point is it on average, when the order is written?', num: 100, tol: 1, hint: 'Half a week of demand.', why: 'About 100 pieces. If the safety stock is 100, it is gone before the order is on its way.' },
    { q: 'A field in the software is called "minimum stock". What do you do?', opts: [['Find out whether the system orders when the position reaches this number', 'If yes, it is a reorder point, and it must contain the demand of the lead time.'], ['Type in the safety stock', 'Perhaps right, perhaps an empty shelf for weeks.'], ['Leave it empty', 'Then the system may never order.']] },
    { q: 'You want to improve the service of the 500 products. You raise $z$ from 1.645 to 3.5. What do you learn from the simulation?', opts: [['Much more money brings only some of the missing service', 'The errors have a long tail, and more of the bell does not reach it.'], ['The service becomes 99.98%', 'This is what the bell says.'], ['Nothing changes', 'It does improve, but at a high price.']] },
    { q: 'What do you do about the wholesaler who sometimes orders 500 pieces at once?', opts: [['Agree with him on a date, and do not plan the shelf for him', 'His demand can be known in advance, if you ask.'], ['Keep 500 pieces of safety stock for each product', 'This is expensive, and next time he wants 800.'], ['Refuse his order', 'He is a good customer.']] },
    { q: 'Why does a shorter lead time help more than the formula says?', opts: [['The errors of several weeks go in the same direction, and near forecasts are better', 'The root assumes independent weeks.'], ['The supplier becomes cheaper', 'Usually he becomes more expensive.'], ['The demand falls', 'It stays the same.']] },
    { q: '$h = 5$, $Q = 200$, $b = 40$, $D = 1{,}000$. Which chance of a shortage per cycle do you accept, in percent?', num: 2.5, tol: .02, hint: '$\\frac{hQ}{bD}$', why: '$\\frac{1{,}000}{40{,}000} = 2.5\\%$.' },
    { q: 'Nine independent shops with the same spread are served from one warehouse in place of nine. What is left of the safety stock, in percent?', num: 33.3, tol: .4, hint: '$\\frac{\\sqrt{9}}{9}$', why: 'One third.' },
    { q: 'After a bad week, a planner doubles the safety stock of a product by hand. What should the system ask him?', opts: [['The reason, and an end date', 'Otherwise the exception stays forever.'], ['Nothing. He has experience', 'Experience is welcome, but written down.'], ['His password again', 'This does not make the number better.']] }],
  essays: [
    { q: 'Write to the lamp importer, 90 to 140 words. He says: "We have shortages, so we need a better forecast. The software costs 300 million VND." Use the numbers of Part 3. Avoid the words variance and standard deviation.', min: 45, answer: R`<p>Dear Mr. Minh, before you buy the software, please look at one number. We need about 1,250 lamps in reserve today. Even if the software knew every customer in advance, we would still need almost 1,200.</p><p>The reason is the ship. It needs four weeks on average, but sometimes three and sometimes six. If it is one week late, we miss 720 lamps at once. Our customers change by only about 120 a week.</p><p>If the ship always came on time, 400 lamps would be enough. That is 85 million VND a year less, and fewer empty shelves.</p><p>I propose to write down the real arrival dates of the last twelve orders, and to talk with the forwarder about a fixed weekly departure. This costs almost nothing. We can look at the software again in autumn.</p>`, points: ['You compared the effect of a perfect forecast with that of a punctual ship.', 'You explained why one late week is worse than irregular customers.', 'You translated the lamps into money.', 'You proposed a cheap first step.', 'You did not call his idea stupid.'] },
    { q: 'Your boss reads: "Our system guarantees 95% service." You measured 87%. Explain in 70 to 110 words, without blaming anybody, what the difference means and what you propose.', min: 35, answer: R`<p>The 95% is what the formula expects in a calm world. The 87% is what our customers had in the last 24 weeks. Three things were different from the formula: we were wrong for several weeks in the same direction, Christmas began, and a few customers ordered ten times the usual amount.</p><p>I propose that we report the measured number from now on, every month. For large orders we promise a date. For the season we adjust the forecast in September. And I would like to ask our supplier what a delivery in one week costs, because this would help more than a full warehouse.</p>`, points: ['You explained the difference between expected and measured.', 'You named concrete reasons.', 'You proposed to report the measured value.', 'You proposed something else than simply more stock.'] }],
  runs: [
    { task: 'Find the safety stock for a fill rate. <code>loss(z)</code> is ready. The search halves the interval again and again (T8). Complete the target for <code>loss</code>, and the condition that decides which half to keep.', start: R`from math import erf, exp, pi, sqrt

def loss(z):                                   # expected shortage for sigma = 1
    density = exp(-z * z / 2) / sqrt(2 * pi)
    above = 0.5 * (1 - erf(z / sqrt(2)))
    return density - z * above

def safety_stock(fill_rate, order, sigma):
    target =                                   # loss(z) must be equal to this
    low, high = -4, 5
    while high - low > 1e-6:
        middle = (low + high) / 2
        if                                     # still too many missing: z must be larger
            low = middle
        else:
            high = middle
    return middle * sigma

for order in (400, 720, 1500, 3795):
    row = [round(safety_stock(f, order, 240)) for f in (0.95, 0.98, 0.99)]
    print(f"order {order:5}: ", row)`, check: R`
assert abs(safety_stock(0.98, 3795, 240) - 43) < 1.5, "Missing pieces per cycle: (1 - fill rate) * order. Divide by sigma."
assert abs(safety_stock(0.99, 400, 240) - 417) < 1.5, "loss falls when z rises. If loss(middle) is larger than the target, z is too small."`, hint: '<code>(1 - fill_rate) * order / sigma</code> and <code>loss(middle) > target</code>. Do not forget the colon.', answer: R`from math import erf, exp, pi, sqrt

def loss(z):                                   # expected shortage for sigma = 1
    density = exp(-z * z / 2) / sqrt(2 * pi)
    above = 0.5 * (1 - erf(z / sqrt(2)))
    return density - z * above

def safety_stock(fill_rate, order, sigma):
    target = (1 - fill_rate) * order / sigma   # loss(z) must be equal to this
    low, high = -4, 5
    while high - low > 1e-6:
        middle = (low + high) / 2
        if loss(middle) > target:              # still too many missing: z must be larger
            low = middle
        else:
            high = middle
    return middle * sigma

for order in (400, 720, 1500, 3795):
    row = [round(safety_stock(f, order, 240)) for f in (0.95, 0.98, 0.99)]
    print(f"order {order:5}: ", row)`, done: 'The same table as above. One function, and every product with every order size can be answered. In project 2 you will use it for 50 products at once.' },
    { task: 'Test the promise on the 500 real products. In each week from 25 on, the level is 3 times the forecast plus <code>z * sigma * root(3)</code>. Complete the line for <code>level</code>, and count in how many cases the real demand of the next 3 weeks was not higher.', start: R`import numpy as np
import pandas as pd

sales = pd.read_csv("weekly.csv")                       # code, week, units. Weeks without sales are missing
Y = sales.pivot(index="code", columns="week", values="units").reindex(columns=range(1, 49)).fillna(0).to_numpy()
products, weeks = Y.shape

F = np.zeros((products, weeks + 1))                     # F[:, t]: forecast for week t+1, made after t weeks
F[:, 1] = Y[:, 0]
for t in range(1, weeks):
    F[:, t + 1] = F[:, t] + 0.2 * (Y[:, t] - F[:, t])
error = Y - F[:, :weeks]

for promise, z in [(90, 1.282), (95, 1.645), (99, 2.326)]:
    kept = []
    for t in range(24, weeks - 2):
        sigma = np.sqrt((error[:, 4:t] ** 2).mean(axis=1))
        level = 
        demand = Y[:, t:t + 3].sum(axis=1)
        kept.append( )
    result = 100 * np.mean(kept)
    print(f"promised {promise}%, kept {result:.1f}%")`, check: R`
assert np.shape(level) == (500,), "One level for each product."
s = np.sqrt((error[:, 4:45] ** 2).mean(axis=1))
assert np.allclose(level, 3 * F[:, 45] + 2.326 * s * np.sqrt(3)), "3 * F[:, t] + z * sigma * np.sqrt(3)"
assert abs(result - 89.0) < .3, "Compare for each product: demand <= level."`, hint: '<code>3 * F[:, t] + z * sigma * np.sqrt(3)</code> and <code>kept.append(demand <= level)</code>', answer: R`import numpy as np
import pandas as pd

sales = pd.read_csv("weekly.csv")                       # code, week, units. Weeks without sales are missing
Y = sales.pivot(index="code", columns="week", values="units").reindex(columns=range(1, 49)).fillna(0).to_numpy()
products, weeks = Y.shape

F = np.zeros((products, weeks + 1))                     # F[:, t]: forecast for week t+1, made after t weeks
F[:, 1] = Y[:, 0]
for t in range(1, weeks):
    F[:, t + 1] = F[:, t] + 0.2 * (Y[:, t] - F[:, t])
error = Y - F[:, :weeks]

for promise, z in [(90, 1.282), (95, 1.645), (99, 2.326)]:
    kept = []
    for t in range(24, weeks - 2):
        sigma = np.sqrt((error[:, 4:t] ** 2).mean(axis=1))
        level = 3 * F[:, t] + z * sigma * np.sqrt(3)
        demand = Y[:, t:t + 3].sum(axis=1)
        kept.append(demand <= level)
    result = 100 * np.mean(kept)
    print(f"promised {promise}%, kept {result:.1f}%")`, done: 'Promised 90, 95 and 99%, kept 82, 85 and 89%. The higher the promise, the larger the gap. Replace <code>np.sqrt(3)</code> by 2.03, the factor from Part 2, and run it again. It becomes better, but not good, because this was only the first of the four steps.' },
    { files: 1, wait: 60, task: 'Measure the error over three weeks, and compare it with the rule of the root. <code>forecast[:, t]</code> was made after <code>t</code> weeks and stands for each of the next weeks. Complete the error of three weeks together, and the factor for each product.', start: R`import numpy as np
import pandas as pd

sales = pd.read_csv("weekly.csv")                       # code, week, units. Weeks without sales are missing
Y = sales.pivot(index="code", columns="week", values="units").reindex(columns=range(1, 49)).fillna(0).to_numpy()
products, weeks = Y.shape

forecast = np.zeros((products, weeks + 1))
forecast[:, 1] = Y[:, 0]
for t in range(1, weeks):
    forecast[:, t + 1] = forecast[:, t] + 0.2 * (Y[:, t] - forecast[:, t])

def spread(errors):                                     # one number for each product
    return np.sqrt(np.mean(np.array(errors) ** 2, axis=0))

one = [Y[:, t] - forecast[:, t] for t in range(4, weeks)]
three = [                     for t in range(4, weeks - 2)]

factor =              
print("the root says  ", round(3 ** 0.5, 2))
print("typical product", round(float(np.median(factor)), 2))
print("products above the root:", round(100 * float(np.mean(factor > 3 ** 0.5))), "%")`, check: R`
assert len(three) == weeks - 6 and np.shape(three[0]) == (500,), "One error for each product and each start week."
assert abs(np.median(factor) - 2.03) < .01, "Demand of three weeks together, minus three times the forecast. Then divide the two spreads."`, hint: '<code>Y[:, t:t + 3].sum(axis=1) - 3 * forecast[:, t]</code> and <code>spread(three) / spread(one)</code>', answer: R`import numpy as np
import pandas as pd

sales = pd.read_csv("weekly.csv")                       # code, week, units. Weeks without sales are missing
Y = sales.pivot(index="code", columns="week", values="units").reindex(columns=range(1, 49)).fillna(0).to_numpy()
products, weeks = Y.shape

forecast = np.zeros((products, weeks + 1))
forecast[:, 1] = Y[:, 0]
for t in range(1, weeks):
    forecast[:, t + 1] = forecast[:, t] + 0.2 * (Y[:, t] - forecast[:, t])

def spread(errors):                                     # one number for each product
    return np.sqrt(np.mean(np.array(errors) ** 2, axis=0))

one = [Y[:, t] - forecast[:, t] for t in range(4, weeks)]
three = [Y[:, t:t + 3].sum(axis=1) - 3 * forecast[:, t] for t in range(4, weeks - 2)]

factor = spread(three) / spread(one)
print("the root says  ", round(3 ** 0.5, 2))
print("typical product", round(float(np.median(factor)), 2))
print("products above the root:", round(100 * float(np.mean(factor > 3 ** 0.5))), "%")`, done: 'The errors of neighbouring weeks point in the same direction, so they add up faster than the root allows. You did not need a new formula, only the old forecasts.' },
    { wait: 60, task: 'Simulate the lamps with a reorder point that is checked only every few days. Complete the condition for an order: today must be a day on which somebody looks, <b>and</b> the position must have reached <code>R</code>.', start: R`import numpy as np
import pandas as pd

def service(R, every, days=200_000):
    rng = np.random.default_rng(1)
    demand = np.maximum(0, rng.normal(144, 120 / 5 ** 0.5, days))    # five days are one week
    shelf = position = 6000.0
    ships, good, below = {}, 0, []
    for day in range(days):
        if day in ships:
            good += shelf >= 0                          # was there enough until the ship came?
            shelf += ships.pop(day)
        shelf -= demand[day]
        position -= demand[day]
        if                     :
            below.append(R - position)
            position += 3795
            ships[day + 21] = 3795                      # on the shelf after 20 full working days
    return 100 * good / len(below), np.mean(below)

for R in (3275, 3762):
    for every, name in [(1, "every evening"), (5, "every Monday"), (10, "every second Monday")]:
        kept, late = service(R, every)
        print(f"R = {R}, {name:20} {late:4.0f} lamps below R, {kept:3.0f}% of the cycles without a shortage")`, check: R`
a, b = service(3275, 5)
assert abs(a - 53.7) < 2 and abs(b - 370) < 8, "Look only if day % every == every - 1, and order only if position <= R."`, hint: '<code>day % every == every - 1 and position <= R</code>', answer: R`import numpy as np
import pandas as pd

def service(R, every, days=200_000):
    rng = np.random.default_rng(1)
    demand = np.maximum(0, rng.normal(144, 120 / 5 ** 0.5, days))    # five days are one week
    shelf = position = 6000.0
    ships, good, below = {}, 0, []
    for day in range(days):
        if day in ships:
            good += shelf >= 0                          # was there enough until the ship came?
            shelf += ships.pop(day)
        shelf -= demand[day]
        position -= demand[day]
        if day % every == every - 1 and position <= R:
            below.append(R - position)
            position += 3795
            ships[day + 21] = 3795                      # on the shelf after 20 full working days
    return 100 * good / len(below), np.mean(below)

for R in (3275, 3762):
    for every, name in [(1, "every evening"), (5, "every Monday"), (10, "every second Monday")]:
        kept, late = service(R, every)
        print(f"R = {R}, {name:20} {late:4.0f} lamps below R, {kept:3.0f}% of the cycles without a shortage")`, done: 'With a look every Monday, the repaired level brings the promise back. With a look every second week, it is again far too low, because the undershoot has doubled. For this rhythm, the formula asks for 4,390 lamps. Try it.' }],
  drills: [
    /* Part 1: 0-3 */
    { s: 'Order now?', make: r => { const m = r.int(2, 40) * 5, L = r.int(2, 10), S = r.int(0, 10) * 10; return { q: `A product sells ${m} pieces a day. The supplier needs ${L} days, and you want ${S} pieces of safety stock. What is the reorder point?`, num: m * L + S, tol: .5, hint: 'Demand of the lead time plus safety stock.', steps: [`$${L} \\cdot ${m} = ${m * L}$`, `$${m * L} + ${S} = ${m * L + S}$`] }; } },
    { s: 'Inventory position', make: r => { const a = r.int(5, 90) * 10, o = r.int(0, 9) * 100, b = r.int(0, 20) * 10; return { q: `On the shelf ${a}, on order ${o}, promised to customers ${b}. What is the inventory position?`, num: a + o - b, tol: .5, hint: 'Shelf plus order minus promised.', steps: [`$${a} + ${o} - ${b} = ${a + o - b}$`] }; } },
    { s: 'Up to the level', make: r => { const M = r.int(8, 30) * 100, a = r.int(1, 7) * 60, o = r.int(0, 3) * 100; return { q: `Every Monday you order up to ${M}. On the shelf are ${a}, on order ${o}. How many do you order today?`, num: M - a - o, tol: .5, hint: 'Level minus position.', steps: [`Position: $${a} + ${o} = ${a + o}$`, `$${M} - ${a + o} = ${M - a - o}$`] }; } },
    { s: 'Average low and high point', make: r => { const m = r.int(2, 20) * 10, L = r.int(2, 8), S = r.int(1, 12) * 10, Q0 = r.int(5, 40) * 50, u = r.int(0, 1); return { q: `Demand ${m} a week, lead time ${L} weeks, reorder point ${m * L + S}, order size ${Q0}. How many pieces are on the shelf on average ${u ? 'just after' : 'just before'} a delivery?`, num: u ? S + Q0 : S, tol: .5, hint: u ? 'Safety stock plus $Q$.' : 'Reorder point minus the average demand of the lead time.', steps: [`$${m * L + S} - ${L} \\cdot ${m} = ${S}$`, ...(u ? [`$${S} + ${Q0} = ${S + Q0}$`] : [])] }; } },
    /* Part 2: 4-8 */
    { s: 'Spread over the lead time', make: r => { const L = r.pick([4, 9, 16, 25, 2.25, 6.25]), s = r.int(2, 50) * 4; return { q: `The forecast error of one week has the standard deviation ${s}. The lead time is ${L} weeks, and the errors are independent. What is $\\sigma_L$?`, num: s * root(L), tol: .1, hint: '$\\sigma\\sqrt{L}$', steps: [`$${s} \\cdot ${root(L)} = ${s * root(L)}$`] }; } },
    { s: 'Safety stock', make: r => { const [p, z] = r.pick([[90, 1.28], [95, 1.645], [98, 2.05], [99, 2.33]]), L = r.pick([1, 4, 9, 16]), s = r.int(2, 40) * 5; return { q: `Promise ${p}% per cycle ($z = ${z}$), $\\sigma = ${s}$ per week, lead time ${L} week${L > 1 ? 's' : ''}. How large is the safety stock? One decimal.`, num: z * s * root(L), tol: .11, hint: '$z\\,\\sigma\\sqrt{L}$', steps: [`$\\sigma_L = ${s} \\cdot ${root(L)} = ${s * root(L)}$`, `$${z} \\cdot ${s * root(L)} = ${plain(z * s * root(L), 1)}$`] }; } },
    { s: 'The whole reorder point', make: r => { const L = r.pick([4, 9, 16]), s = r.int(1, 12) * 10, m = s * r.int(3, 8), v = m * L + 1.645 * s * root(L); return { q: `Demand ${m} a week with $\\sigma = ${s}$, lead time ${L} weeks, 95% per cycle ($z = 1.645$). What is the reorder point? Whole pieces.`, num: v, tol: .6, hint: '$\\mu L + z\\,\\sigma\\sqrt{L}$', steps: [`$${m} \\cdot ${L} = ${m * L}$`, `$1.645 \\cdot ${s} \\cdot ${root(L)} = ${plain(v - m * L, 1)}$`, `Sum: ${plain(v)}`] }; } },
    { s: 'From the MAE', make: r => { const m = r.int(4, 200); return { q: `The system stores an MAE of ${m} for the errors over the lead time. The errors are nearly normal. What is their standard deviation, about?`, num: 1.25 * m, tol: .3, hint: '$1.25 \\cdot \\text{MAE}$', steps: [`$1.25 \\cdot ${m} = ${1.25 * m}$`] }; } },
    { s: 'What does the safety cost?', make: r => { const [p, z] = r.pick([[90, 1.28], [95, 1.645], [98, 2.05], [99, 2.33]]), sl = r.int(2, 60) * 10, h = r.int(1, 30); return { q: `$\\sigma_L = ${sl}$. One piece costs ${h} to keep for a year. What does the safety stock for ${p}% ($z = ${z}$) cost per year? Whole number.`, num: z * sl * h, tol: .6, hint: 'Pieces times holding cost.', steps: [`$${z} \\cdot ${sl} = ${plain(z * sl, 1)}$ pieces`, `Times ${h}: ${plain(z * sl * h)}`] }; } },
    /* Part 3: 9-12 */
    { s: 'Two sources', make: r => { const L = r.int(2, 9), s = r.int(1, 12) * 5, m = r.int(2, 20) * 10, t = r.pick([.5, 1, 1.5, 2]), v = root(L * s * s + m * m * t * t); return { q: `Demand per day: average ${m}, $\\sigma = ${s}$. Lead time: average ${L} days, standard deviation ${t}. What is $\\sigma_L$? One decimal.`, num: v, tol: .06, hint: '$\\sqrt{L\\sigma^2 + \\mu^2\\sigma_{LT}^2}$', steps: [`Customers: $${L} \\cdot ${s * s} = ${L * s * s}$`, `Supplier: $${m * m} \\cdot ${t * t} = ${m * m * t * t}$`, `Root of ${plain(L * s * s + m * m * t * t, 2)}: ${plain(v, 1)}`] }; } },
    { s: 'Who is the problem?', make: r => { const L = r.int(2, 9), s = r.int(1, 12) * 5, m = r.int(2, 20) * 10, t = r.pick([.25, .5, 1, 1.5]), a = L * s * s, b = m * m * t * t; return { q: `Demand per day: average ${m}, $\\sigma = ${s}$. Lead time: average ${L} days, standard deviation ${t}. Which share of the variance comes from the supplier, in percent? One decimal.`, num: b / (a + b) * 100, tol: .06, hint: 'Compare the two parts under the root.', steps: [`Customers ${a}, supplier ${plain(b, 2)}`, `$${plain(b, 2)}/${plain(a + b, 2)} = ${plain(b / (a + b) * 100, 1)}\\%$`] }; } },
    { s: 'The supplier with two faces', make: r => { const m = r.int(2, 30) * 10, p = r.pick([5, 10, 15, 20]), a = r.int(1, 3), b = a + r.int(3, 6), k = r.int(1, 2) * .5 + a + .5; return { q: `Demand is exactly ${m} a week. ${100 - p}% of deliveries take ${a} week${a > 1 ? 's' : ''}, ${p}% take ${b}. You order at ${m * k}. In how many percent of the cycles is there enough?`, num: 100 - p, tol: .1, hint: `${m * k} pieces last for ${k} weeks.`, steps: [`Enough for ${k} weeks: more than ${a}, less than ${b}`, `So only the fast deliveries come in time: ${100 - p}%`] }; } },
    { s: 'Pieces for one late day', make: r => { const m = r.int(3, 60) * 10, d = r.int(1, 9); return { q: `A product sells ${m} pieces a day. The ship is ${d} day${d > 1 ? 's' : ''} later than planned. How many pieces does the safety stock lose by this?`, num: m * d, tol: .5, hint: 'Days times demand.', steps: [`$${d} \\cdot ${m} = ${m * d}$`] }; } },
    /* Part 4: 13-17 */
    { s: 'Missing per cycle', make: r => { const [z, l] = r.pick([[0, .3989], [.5, .1978], [1, .0833], [1.28, .0475], [1.645, .0209], [2, .0085]]), s = r.int(2, 80) * 10; return { q: `$\\sigma_L = ${s}$ and $z = ${z}$, so $L(z) = ${l}$. How many pieces are missing per cycle on average? Two decimals.`, num: s * l, tol: .02, hint: '$\\sigma_L \\cdot L(z)$', steps: [`$${s} \\cdot ${l} = ${plain(s * l, 2)}$`] }; } },
    { s: 'Fill rate', make: r => { const [z, l] = r.pick([[0, .3989], [.5, .1978], [1, .0833], [1.28, .0475]]), s = r.int(2, 30) * 10, q = s * r.pick([1, 2, 4, 5, 10]), v = (1 - s * l / q) * 100; return { q: `$\\sigma_L = ${s}$, $L(${z}) = ${l}$, order size ${q}. What is the fill rate in percent? Two decimals.`, num: v, tol: .011, hint: '$1 - \\frac{\\sigma_L L(z)}{Q}$', steps: [`Missing: $${s} \\cdot ${l} = ${plain(s * l, 2)}$`, `$1 - ${plain(s * l, 2)}/${q} = ${plain(v, 2)}\\%$`] }; } },
    { s: 'Which L do you need?', make: r => { const b = r.pick([.95, .98, .99, .995]), s = r.int(2, 30) * 10, q = s * r.pick([1, 2, 4, 5, 8]); return { q: `Fill rate ${pc(b, b === .995 ? 1 : 0)}, order size ${q}, $\\sigma_L = ${s}$. Which value must $L(z)$ have? Three decimals.`, num: (1 - b) * q / s, tol: .0006, hint: '$\\frac{(1 - \\beta)Q}{\\sigma_L}$', steps: [`$${plain(1 - b, 3)} \\cdot ${q} = ${plain((1 - b) * q, 2)}$ may be missing per cycle`, `$${plain((1 - b) * q, 2)}/${s} = ${plain((1 - b) * q / s, 3)}$`] }; } },
    { s: 'How often per year?', make: r => { const q = r.int(1, 12) * 100, n = r.pick([4, 5, 8, 10, 12, 20, 25, 50]), p = r.pick([90, 95, 98, 99]); return { q: `A product sells ${fmt(q * n)} pieces a year in orders of ${q}. The cycle service is ${p}%. How many times a year is the shelf empty before a delivery, on average? Two decimals.`, num: n * (100 - p) / 100, tol: .006, hint: 'Cycles per year, times the chance per cycle.', steps: [`$${q * n}/${q} = ${n}$ cycles`, `$${n} \\cdot ${(100 - p) / 100} = ${plain(n * (100 - p) / 100, 2)}$`] }; } },
    { s: 'The complete box', make: r => { const p = r.pick([90, 95, 97, 98, 99]), k = r.int(2, 12), v = (p / 100) ** k * 100; return { q: `A customer orders ${k} different products. Each is available with ${p}%, independent of the others. In how many percent of the cases is the order complete? One decimal.`, num: v, tol: .06, hint: 'Multiply the chances.', steps: [`$${p / 100}^{${k}} = ${plain(v, 1)}\\%$`] }; } },
    /* Part 5: 18-21 */
    { s: 'The level for Mondays', make: r => { const L = r.int(1, 8), T = r.pick([4, 9, 16]) - L, t = T > 0 ? T : 9 - L > 0 ? 9 - L : 16 - L, s = r.int(1, 10) * 10, m = s * r.int(3, 8), v = m * (L + t) + 2 * s * root(L + t); return { q: `Demand ${m} a week, $\\sigma = ${s}$. Lead time ${L} week${L > 1 ? 's' : ''}, you order every ${t === 1 ? 'week' : t + ' weeks'}. $z = 2$. Up to which level do you order?`, num: v, tol: .6, hint: `The order must cover ${L} + ${t} weeks.`, steps: [`$${m} \\cdot ${L + t} = ${m * (L + t)}$`, `$2 \\cdot ${s} \\cdot ${root(L + t)} = ${2 * s * root(L + t)}$`, `Sum: ${v}`] }; } },
    { s: 'Noticed too late', make: r => { const m = r.int(2, 40) * 10, T = r.pick([1, 2, 5, 7, 10]); return { q: `A product sells ${m} pieces a day. Somebody checks the stock every ${T === 1 ? 'day' : T + ' days'}. How far below the reorder point is it on average when the order is written?`, num: m * T / 2, tol: .6, hint: 'Half of the demand between two looks.', steps: [`$${m} \\cdot ${T}/2 = ${m * T / 2}$`] }; } },
    { s: 'The price of looking rarely', make: r => { const [a, b] = r.pick([[4, 5], [9, 7], [16, 9], [1, 3], [4, 12], [1, 8], [9, 16]]), v = (root((a + b) / a) - 1) * 100; return { q: `Lead time ${a} week${a > 1 ? 's' : ''}. You order every ${b} weeks in place of watching all the time. By how many percent does the safety stock grow? One decimal.`, num: v, tol: .06, hint: `Compare $\\sqrt{${a + b}}$ and $\\sqrt{${a}}$.`, steps: [`$\\sqrt{${a + b}}/\\sqrt{${a}} = ${plain(root((a + b) / a), 3)}$`, `Growth: ${plain(v, 1)}%`] }; } },
    { s: 'A wrong field', make: r => { const m = r.int(2, 20) * 10, L = r.int(10, 30), d = r.int(1, 6); return { q: `The reorder point should be ${m * L + m * d}. By mistake somebody types in the safety stock, ${m * d}. The product sells ${m} a day, and the lead time is ${L} days. For about how many days is the shelf empty before each delivery?`, num: L - d, tol: .1, hint: `${m * d} pieces last for ${d} day${d > 1 ? 's' : ''}.`, steps: [`$${L} - ${d} = ${L - d}$ days`] }; } },
    /* Part 6: 22-25 */
    { s: 'Broken promises', make: r => { const n = r.int(2, 20) * 100, p = r.pick([90, 95, 98, 99]), k = p - r.int(2, 12); return { q: `The system promises ${p}% for ${fmt(n)} product weeks. In reality ${k}% were fine. How many more weeks than promised went wrong?`, num: n * (p - k) / 100, tol: .6, hint: 'Difference of both shares, times the number.', steps: [`$${n} \\cdot ${(p - k)}\\% = ${plain(n * (p - k) / 100)}$`] }; } },
    { s: 'The measured factor', make: r => { const L = r.pick([3, 4, 5, 9]), k = r.pick([1.1, 1.2, 1.25, 1.4]), f = +(root(L) * k).toFixed(2), s = r.int(2, 40) * 5; return { q: `The error of one week is ${s}. Over ${L} weeks it was measured as ${f} times this value, not $\\sqrt{${L}}$ times. How large is the safety stock with $z = 1.645$? One decimal.`, num: 1.645 * f * s, tol: .11, hint: 'Use the measured factor.', steps: [`$\\sigma_L = ${f} \\cdot ${s} = ${plain(f * s, 2)}$`, `$1.645 \\cdot ${plain(f * s, 2)} = ${plain(1.645 * f * s, 1)}$`] }; } },
    { s: 'Which z did we really have?', make: r => { const z = r.pick([1, 1.5, 2, 2.5]), s = r.int(2, 30) * 10, u = r.pick([1.25, 1.6, 2]); return { q: `The safety stock is ${plain(z * s, 1)}, calculated with $\\sigma_L = ${s}$. The real spread is ${plain(s * u, 1)}. Which $z$ does this stock really give? Two decimals.`, num: z / u, tol: .006, hint: 'Safety stock divided by the real spread.', steps: [`$${plain(z * s, 1)}/${plain(s * u, 1)} = ${plain(z / u, 2)}$`] }; } },
    { s: 'A faster supplier', make: r => { const [a, b] = r.pick([[9, 4], [16, 9], [16, 4], [25, 16], [4, 1], [9, 1], [25, 9]]), S = r.int(2, 40) * 30, v = S * root(b / a); return { q: `The safety stock is ${S} for a protection interval of ${a} days. It becomes ${b} day${b > 1 ? 's' : ''}. How large is the safety stock now, by the root rule?`, num: v, tol: .6, hint: `Factor $\\sqrt{${b}/${a}}$.`, steps: [`$${S} \\cdot ${root(b)}/${root(a)} = ${plain(v, 1)}$`] }; } },
    /* Part 7: 26-30 */
    { s: 'The accepted chance', make: r => { const h = r.int(1, 10), q = r.int(1, 10) * 50, D = q * r.pick([4, 5, 10, 20, 25]), b = h * r.pick([2, 4, 5, 10, 20]), v = h * q / b / D * 100; return { q: `$h = ${h}$ per piece and year, $Q = ${q}$, $D = ${D}$ a year, a missing piece costs ${b}. Which chance of a shortage per cycle is right, in percent? Two decimals.`, num: v, tol: .006, hint: '$\\frac{hQ}{bD}$', steps: [`$\\frac{${h} \\cdot ${q}}{${b} \\cdot ${D}} = ${plain(v, 2)}\\%$`] }; } },
    { s: 'What does a shortage cost, if…', make: r => { const h = r.int(1, 10), n = r.pick([4, 5, 8, 10, 20]), p = r.pick([1, 2, 4, 5, 10]), v = h / n / (p / 100); return { q: `A manager wants ${100 - p}% per cycle. The product is ordered ${n} times a year, and one piece costs ${h} to keep for a year. Which cost of a missing piece does he assume? One decimal.`, num: v, tol: .06, hint: '$b = \\frac{h}{p \\cdot (D/Q)}$', steps: [`$\\frac{${h}}{${p / 100} \\cdot ${n}} = ${plain(v, 1)}$`] }; } },
    { s: 'From many to one', make: r => { const n = r.pick([4, 9, 16, 25]), S = r.int(2, 40) * 10; return { q: `${n} independent warehouses keep ${S} pieces of safety stock each. How many pieces does one central warehouse need for the same service?`, num: S * root(n), tol: .5, hint: '$\\sqrt{n}$ times the stock of one.', steps: [`$${root(n)} \\cdot ${S} = ${S * root(n)}$, in place of ${n * S}`] }; } },
    { s: 'Regions that move together', make: r => { const n = r.pick([2, 3, 4, 5]), p = r.pick([.1, .2, .5, .8]), s = r.int(2, 20) * 10, v = root(n + n * (n - 1) * p) * s; return { q: `${n} regions have $\\sigma = ${s}$ each, and each pair has the correlation ${p}. What is the standard deviation of their sum? One decimal.`, num: v, tol: .06, hint: '$\\sigma\\sqrt{n + n(n - 1)\\rho}$', steps: [`$${n} + ${n * (n - 1)} \\cdot ${p} = ${plain(n + n * (n - 1) * p, 2)}$`, `Root: ${plain(root(n + n * (n - 1) * p), 3)}, times ${s}: ${plain(v, 1)}`] }; } },
    { s: 'Average stock', make: r => { const q = r.int(2, 60) * 20, S = r.int(1, 40) * 10; return { q: `Orders of ${q} pieces, safety stock ${S}. How many pieces are on the shelf on average?`, num: q / 2 + S, tol: .5, hint: '$\\frac{Q}{2} + S$', steps: [`$${q}/2 + ${S} = ${q / 2 + S}$`] }; } }],
  quiz: [
    { q: 'What does the signal for a new order look at?', opts: [['The inventory position: shelf plus on order minus promised', 'Otherwise the system orders again every day.'], ['The shelf', 'It does not know about the ship that is on its way.'], ['The calendar', 'Only in rules with fixed order days, and even then it needs the position.']] },
    { q: 'Demand 60 a day, lead time 5 days, safety stock 90. What is the reorder point?', num: 390, tol: .5, hint: '$300 + 90$', why: '390.' },
    { q: '$\\sigma = 30$ per week, lead time 9 weeks, $z = 1.645$. How large is the safety stock? Whole number.', num: 148, tol: .6, hint: '$1.645 \\cdot 90$', why: '148.' },
    { q: 'Which $\\sigma$ belongs into the formula?', opts: [['The spread of the forecast errors over the lead time', 'Only the unknown part needs protection.'], ['The spread of the demand', 'It contains seasons that you already know.'], ['The spread of the prices', 'It has nothing to do with it.']] },
    { q: 'Demand 200 a week with $\\sigma = 30$. Lead time 4 weeks, standard deviation 0.4 weeks. What is $\\sigma_L$?', num: 100, tol: .1, hint: '$\\sqrt{3{,}600 + 6{,}400}$', why: '100. And 64% of the variance comes from the supplier.' },
    { q: 'Deliveries take either 2 weeks or 6. What is dangerous about the formula?', opts: [['It assumes one hill, but the demand of the lead time has two', 'So it keeps too much or too little, depending on the promise.'], ['It uses the wrong average', 'The average is right.'], ['Nothing, because the variance is right', 'The shape is wrong.']] },
    { q: '$\\sigma_L = 100$, $L(z) = 0.05$, $Q = 500$. What is the fill rate in percent?', num: 99, tol: .01, hint: '$1 - 5/500$', why: '99%.' },
    { q: 'Two products have the same safety stock and the same $\\sigma_L$. One is ordered in large lots, the other in small ones. Which has the higher fill rate?', opts: [['The one with large lots', 'It is in the dangerous moment less often.'], ['The one with small lots', 'It comes close to zero more often.'], ['Both the same', 'This is true for the cycle service.']] },
    { q: 'Lead time 2 weeks, orders every 2 weeks, demand 100 a week, $\\sigma = 20$, $z = 2$. Up to which level do you order?', num: 480, tol: .5, hint: '$400 + 2 \\cdot 20 \\cdot 2$', why: '480.' },
    { q: 'The formula promises 95%. The stock is checked every Monday, and the service is only 53%. Why?', opts: [['When the order is written, the stock is already far below the reorder point', 'The undershoot was not in the formula.'], ['The demand is not normal', 'In our simulation it was.'], ['The supplier is late', 'He always needed exactly four weeks.']] },
    { q: 'What did the test with 500 real products show?', opts: [['Promised 95%, delivered 87% of the weeks and 78% of the pieces', 'Mostly because the spread of a product changes, then because errors add up, and least because of Christmas.'], ['The formula keeps its promise', 'It does so for perfect bells.'], ['The formula is useless', 'It is a good first number.']] },
    { q: 'You can raise the stock or shorten the lead time. What did the simulation say for the same money?', opts: [['A shorter lead time brings much more', '94% in place of 78% of the pieces.'], ['More stock brings more', 'Twice the money did not reach the same service.'], ['Both are the same', 'Only if errors were independent and the bell were true.']] },
    { q: 'Sixteen independent warehouses become one. Which share of the safety stock is still needed, in percent?', num: 25, tol: .1, hint: '$4/16$', why: '25%.' }],
  handoff: ['s8', 'All products in this lesson could be ordered again next week. The next lesson is about the others: newspapers, flowers, winter coats. You order once, and then you live with it.'],
  figs: {
    parts(b) { figure(b, 'Two sources under one root', 'Variance of the demand during the lead time, split by its source. The safety stock is for 95% of the cycles.'); let s = 120, m = 1, L = 4; const box = el('<div></div>'), say = el('<p class="say" role="status"></p>'), draw = plot(b, 118, w => { const a = L * s * s, c = 720 * 720 * m * m, t = a + c || 1, x = w * a / t, st = 1.645 * root(a + c), k = v => Math.min(w, v / 2600 * w), lab = (x0, x1, v) => x1 - x0 > 44 ? `<text x="${(x0 + x1) / 2}" y="33" text-anchor="middle" style="fill:var(--bg)" font-weight="700">${pc(v)}</text>` : ''; return `<rect x="0" y="10" width="${x}" height="36" fill="var(--teal)"/><rect x="${x}" y="10" width="${w - x}" height="36" fill="var(--hot)"/>${lab(0, x, a / t)}${lab(x, w, c / t)}<rect x="0" y="66" width="${k(st)}" height="24" fill="var(--navy)"/><path d="M${k(1248)} 60V96" stroke="var(--ink)" stroke-width="2"/><text x="${k(1248) + 5}" y="111">today: 1,248 lamps</text>`; }, 'One bar for the shares of the variance, one for the safety stock'), go = () => { draw(); const a = L * s * s, c = 720 * 720 * m * m; say.innerHTML = `Safety stock <b>${fmt(1.645 * root(a + c))} lamps</b>. ${!m ? 'Only the customers are left.' : !s ? 'Only the ship is left.' : c > a ? `The ship causes ${pc(c / (a + c))} of the variance. Work on the ship.` : `The customers cause ${pc(a / (a + c))} of the variance. Work on the forecast.`}`; }; b.append(legend([['Customers: L · σ²', 'var(--teal)'], ['Ship: μ² · σ² of the lead time', 'var(--hot)'], ['Safety stock', 'var(--navy)']]), say); controls(b, range('Forecast error per week', { min: 0, max: 400, step: 10, value: s }, v => { s = v; go(); }), range('Spread of the lead time, weeks', { min: 0, max: 2, step: .1, value: m, show: v => fmt(v, 1) }, v => { m = +v.toFixed(1); go(); }), range('Lead time, weeks', { min: 1, max: 8, value: L }, v => { L = v; go(); })); go(); },
    look(b) { figure(b, 'The days before the order', 'One order cycle of the lamps. Dots: moments at which somebody looks. The red bar is the undershoot.'); let e = 5, s = 4; const say = el('<p class="say" role="status"></p>'), run = () => { const r = Model.rng(s * 53 + 7), R = 3275, y = [R + 260 + 620 * r()], off = Math.floor(r() * e); let t = 0, cross = -1, seen = -1; const P = 40; for (let i = 1; i <= 260; i++) { y[i] = y[i - 1] - Math.max(0, 144 + 120 / root(5) * nz(r)); if (cross < 0 && y[i] <= R) cross = i; if (seen < 0 && y[i] <= R && (i + off) % e === 0) seen = i; if (seen > 0 && i === seen + 20) { t = i; break; } } return { y: y.slice(0, t + 1), cross, seen, t, off, R }; }; let D = run(); const draw = plot(b, 300, w => { const F = frame(w, 300, [0, 40, [0, 10, 20, 30, 40], 'working days'], [-1200, 4400, [0, 1000, 2000, 3000, 4000], 'lamps'], 44), { y, seen, R, t, off } = D, dots = y.map((v, i) => i <= seen && (i + off) % e === 0 ? `<circle cx="${F.X(i)}" cy="${F.Y(v)}" r="${i === seen ? 7 : 4}" fill="var(--${i === seen ? 'hot' : 'navy'})"/>` : '').join(''); return F.grid + `<path d="M${F.X(0)} ${F.Y(R)}H${F.X(40)}" stroke="var(--hot)" stroke-width="2"/><path d="M${F.X(0)} ${F.Y(0)}H${F.X(40)}" stroke="var(--ink)" stroke-width="1.5"/><path d="${line(y.map((v, i) => [F.X(i), F.Y(v)]))}" fill="none" stroke="var(--teal)" stroke-width="3"/><path d="M${F.X(seen)} ${F.Y(R)}V${F.Y(y[seen])}" stroke="var(--hot)" stroke-width="7" opacity=".55"/><path d="M${F.X(t)} ${F.Y(-1100)}V${F.Y(4200)}" stroke="var(--line)" stroke-width="2" stroke-dasharray="4 4"/><text x="${F.X(t) - 5}" y="${F.Y(4050)}" text-anchor="end">ship</text>` + dots; }, 'A falling line that crosses the reorder level before somebody looks'), go = () => { D = run(); draw(); const u = D.R - D.y[D.seen], z = D.y[D.t], n = D.seen - D.cross; say.innerHTML = `The stock crossed 3,275 on day ${D.cross}. The order was written ${n ? `${n} day${n > 1 ? 's' : ''} later` : 'on the same day'}, <b>${fmt(u)} lamps</b> below the level. When the ship came, ${z < 0 ? `<b>${fmt(-z)} lamps were missing</b>.` : `${fmt(z)} lamps were left.`}`; }, bt = el('<button type="button" class="go">Another cycle</button>'); bt.onclick = () => { s++; go(); }; b.append(legend([['Stock without the ship', 'var(--teal)'], ['Reorder level 3,275', 'var(--hot)'], ['Somebody looks', 'var(--navy)']]), say); controls(b, seg('Somebody looks', [[1, 'Every evening'], [5, 'Once a week'], [10, 'Every second week']], 5, v => { e = +v; go(); }), bt); go(); },
    ladder(b) { figure(b, 'From the promise back to reality', 'Share of 11,000 cases (500 products, 22 weeks) in which the level covered the next three weeks. Each step repairs one more assumption.'); let k = 95; const DATA = { 90: [81.5, 83.8, 85.7, 88.3], 95: [84.8, 86.9, 88.3, 92.5], 99: [89, 90.9, 91.8, 98.2] }, N = [['Textbook formula', 'Textbook'], ['Error measured over 3 weeks', 'Error of 3 weeks'], ['Movement of the shop known', 'Shop known'], ['True spread known', 'Spread known'], ['The bell is true', 'True bell']], say = el('<p class="say" role="status"></p>'), draw = plot(b, 246, w => { const d = [...DATA[k], k], s = w < 480, lx = s ? 112 : 218, X = v => lx + (v - 80) / 20 * (w - lx - 8); return (s ? [80, 85, 90, 95] : [80, 85, 90, 95, 100]).map(v => `<path d="M${X(v)} 4V212" stroke="var(--line)"/><text x="${X(v)}" y="232" text-anchor="${v === 100 ? 'end' : 'middle'}">${v}%</text>`).join('') + d.map((v, i) => { const y = 8 + i * 42, p = i ? d[i - 1] : 80, inside = X(v) - X(p) > 48; return `<text x="0" y="${y + 19}">${N[i][s ? 1 : 0]}</text>${i ? `<path d="M${X(p)} ${y - 14}V${y + 28}" stroke="var(--ink)" stroke-dasharray="2 3"/>` : ''}<rect x="${X(p)}" y="${y}" width="${Math.max(2, X(v) - X(p))}" height="28" fill="var(--${i === 0 ? 'navy' : i < 3 ? 'teal' : 'hot'})"/><text x="${inside ? (X(p) + X(v)) / 2 : X(p) - 6}" y="${y + 19}" text-anchor="${inside ? 'middle' : 'end'}" font-weight="700"${inside ? ' style="fill:var(--bg)"' : ''}>${i ? '+' + fmt(v - p, 1) : fmt(v, 1) + '%'}</text>`; }).join(''); }, 'Five bars that lead from the measured service up to the promise', true), go = () => { draw(); const d = DATA[k], a = d[3] - d[2], g = k - d[0]; say.innerHTML = `Promised ${k}%, kept ${fmt(d[0], 1)}%. The changing spread alone explains <b>${fmt(a, 1)} of ${fmt(g, 1)} missing points</b>.${k === 99 ? ' The higher the promise, the more depends on a spread that nobody knows.' : ''}`; }; b.append(legend([['Kept', 'var(--navy)'], ['A planner can repair this, fully or partly', 'var(--teal)'], ['Known only afterwards', 'var(--hot)']]), say); controls(b, seg('Promise', [[90, '90%'], [95, '95%'], [99, '99%']], 95, v => { k = +v; go(); })); go(); },
    saw(b) { figure(b, 'One year of lamps', 'Green: on the shelf. Dashed: inventory position. The ship needs four weeks, and an order has 3,795 lamps.'); let S = 395, s = 2; const say = el('<p class="say" role="status"></p>'), run = () => { const r = Model.rng(s * 37 + 1), pipe = {}, a = [], p = []; let i = 3400, pos = 3400, low = [], miss = 0; for (let d = 0; d <= 260; d++) { if (pipe[d]) { low.push(i); i += pipe[d]; } a.push([d / 5, i]); p.push([d / 5, pos]); const x = Math.max(0, 144 + 120 / root(5) * nz(r)); i -= x; pos -= x; while (pos <= MU * LT + S) { pipe[d + 21] = (pipe[d + 21] || 0) + Q; pos += Q; } if (i < 0) miss++; } return { a, p, low, miss }; }; let D = run(); const draw = plot(b, 300, w => { const F = frame(w, 300, [0, 52, [0, 10, 20, 30, 40, 50], 'weeks'], [-1000, 8000, [0, 2000, 4000, 6000, 8000], 'lamps']); return F.grid + `<path d="M${F.X(0)} ${F.Y(MU * LT + S)}H${F.X(52)}" stroke="var(--hot)" stroke-width="2"/><path d="${line(D.p.map(([x, y]) => [F.X(x), F.Y(Math.min(8000, y))]))}" fill="none" stroke="var(--navy)" stroke-width="1.5" stroke-dasharray="4 3"/><path d="${line(D.a.map(([x, y]) => [F.X(x), F.Y(Math.max(-1000, y))]))}" fill="none" stroke="var(--teal)" stroke-width="3"/><path d="M${F.X(0)} ${F.Y(0)}H${F.X(52)}" stroke="var(--ink)" stroke-width="1.5"/>`; }, 'Stock of lamps over one year', true), go = () => { D = run(); draw(); say.innerHTML = `Reorder point ${fmt(MU * LT + S)}. Just before the ${D.low.length} deliveries there were ${D.low.map(x => fmt(x)).join(', ')} lamps. ${D.miss ? `On <b>${D.miss} days</b> customers had to wait.` : 'Nobody had to wait.'}`; }, bt = el('<button type="button" class="go">Another year</button>'); bt.onclick = () => { s++; go(); }; b.append(legend([['On the shelf', 'var(--teal)'], ['Position', 'var(--navy)'], ['Reorder point', 'var(--hot)']])); controls(b, range('Safety stock', { min: -600, max: 1200, step: 5, value: S }, v => { S = v; go(); }), bt); b.append(say); go(); },
    faces(b) { figure(b, 'Two hills', 'Demand during the lead time: 2 weeks in 90% of the cases, 6 weeks in 10%. The bell has the same average and spread.'); let Rr = 439; const n = (x, m, s) => phi((x - m) / s) / s, f = x => .9 * n(x, 200, root(200)) + .1 * n(x, 600, root(600)), G = x => .9 * PHI((x - 200) / root(200)) + .1 * PHI((x - 600) / root(600)), g = root(14640), say = el('<p class="say" role="status"></p>'), draw = plot(b, 270, w => { const F = frame(w, 270, [0, 750, [0, 200, 400, 600], 'pieces'], [0, .027, [], 'chance']); return F.grid + `<path d="${F.curve(x => n(x, 240, g), 0, 750, 200)}" fill="none" stroke="var(--navy)" stroke-width="2" stroke-dasharray="6 4"/><path d="${F.curve(f, 0, 750, 500)}L${F.X(750)} ${F.Y(0)}L${F.X(0)} ${F.Y(0)}Z" fill="var(--teal)" opacity=".4"/><path d="${F.curve(f, 0, 750, 500)}" fill="none" stroke="var(--teal)" stroke-width="3"/><path d="M${F.X(Rr)} 22V${F.Y(0)}" stroke="var(--hot)" stroke-width="3"/>`; }, 'Two-peaked demand'), go = () => { draw(); say.innerHTML = `Reorder point ${Rr}. The bell promises ${pc(PHI((Rr - 240) / g))}. Really delivered: <b>${pc(G(Rr), 1)}</b>.`; }; b.append(legend([['Real demand', 'var(--teal)'], ['The bell of the formula', 'var(--navy)'], ['Reorder point', 'var(--hot)']])); controls(b, range('Reorder point', { min: 150, max: 700, step: 1, value: Rr }, v => { Rr = v; go(); })); b.append(say); go(); },
    mean(b) { figure(b, 'One safety stock, two service levels', 'The lamps: σ = 240 during the lead time.'); let S = 43, q = Q; const box = el('<div></div>'), say = el('<p class="say" role="status"></p>'), go = () => { const z = S / SL, c = PHI(z), f = Math.max(0, 1 - SL * LOSS(z) / q); box.innerHTML = hbars([['Cycles without a shortage', c * 100, 'hot', 'c'], ['Lamps delivered at once', f * 100, '', 'f']], 100, 1, '%'); say.innerHTML = `Safety stock ${S} lamps. In ${pc(1 - c)} of the cycles the shelf becomes empty, and on average <b>${fmt(SL * LOSS(z), 1)}</b> of ${fmt(q)} lamps per cycle are missing.`; }; controls(b, range('Safety stock', { min: -200, max: 700, step: 1, value: S }, v => { S = v; go(); }), seg('Lamps per order', [400, 720, 1500, Q].map((x, i) => [x, (i ? '' : 'Lamps per order: ') + fmt(x)]), Q, v => { q = +v; go(); })); b.append(box, say); go(); },
    real(b) { figure(b, 'The promise against 24 real weeks', '500 products of the online shop, weeks 25 to 48. Orders once a week.'); let z = 1.65, L = 2; const box = el('<div></div>'), say = el('<p class="say" role="status"></p>'), go = () => { const v = RUN(z, L); box.innerHTML = hbars([['The formula promises', PHI(z) * 100, '', 'p'], ['Weeks with enough', v.weeks * 100, 'hot', 'w'], ['Pieces delivered at once', v.fill * 100, 'hot', 'f']], 100, 1, '%'); say.innerHTML = `Lead time ${L ? `${L} week${L > 1 ? 's' : ''}` : 'only until the next Monday'}, z = ${fmt(z, 2)}. Average stock: <b>${fmt(v.value / 1000)} thousand pounds</b>.`; }; controls(b, range('Safety factor z', { min: 0, max: 4, step: .05, value: z, show: v => fmt(v, 2) }, v => { z = +v.toFixed(2); go(); }), seg('Lead time in weeks', [[0, 'Lead time: 0'], [1, '1 week'], [2, '2 weeks'], [4, '4 weeks']], 2, v => { L = +v; go(); })); b.append(box, say); go(); }
  } };
}
