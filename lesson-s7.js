/* S7: reorder point and safety stock. The lamp importer is invented and known from S4 and S5: 36,000 lamps a year in 50 weeks, 3,795 per order, 100 thousand VND a year to keep one lamp. The 500 real products are in store-s3.js (source `ret`). Results called "simulated" for the lamps: 2 million days, normal demand per day. */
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
    ['Does it keep its word?', ['test', 'why', 'levers', 'drill6'], 65, 'You will test the formula on 500 real products, and compare more stock with a shorter lead time.'],
    ['One plan for the lamps', ['level', 'pool', 'care', 'report', 'drill7'], 60, 'You will choose the service level by its cost, and write rules that still work next year.']],
  sections: [
  /* ================= Part 1 ================= */
  { id: 'signal', lens: 'sc', title: 'Four weeks without lamps', html: R`
<p>You know the lamp importer from S4 and S5. He sells 36,000 lamps a year, 720 a week. Since S5 he orders 3,795 lamps at a time. Very good. But <b>when</b> does he order? "When the shelf is empty," he says.</p>
<p>The ship needs four weeks. So an order lasts 5.3 weeks, and then the shelf is empty for four. That would be 43% of the year without lamps. In truth he has learned to order earlier. "When it looks low." Sometimes this is early enough, and sometimes not.</p>
<p>An order policy needs two answers: how much, and when. The first one saves some percent, as you saw in S5, because the cost curve is flat. The second one decides whether the customer gets a lamp.</p>
<p>We need a signal: "When the stock falls to this number, order." This number is the [[reorder point::The level of the inventory position at which you place the next order]]. If nothing were uncertain, it would be easy. During the four weeks, $4 \cdot 720 = 2{,}880$ lamps are sold. So order when 2,880 are left. The ship arrives at the very moment when the last lamp is sold.</p>
<div data-ask="0"></div>` },
  { id: 'position', lens: 'tech', title: 'The lamps that are at sea', html: R`
<p>Monday: 2,850 lamps on the shelf. That is less than 2,880, so the computer orders 3,795. Tuesday: 2,710 lamps on the shelf. Less than 2,880, so the computer orders 3,795. Wednesday...</p>
<p>After four weeks, 20 ships arrive. This is not a joke. It is a well-known mistake in new systems and in tired heads. The signal must not look at the shelf alone. It must look at everything that is already on the way:</p>
$$\boxed{\;\text{inventory position} = \text{on the shelf} + \text{on order} - \text{promised to customers}\;}$$
<p>The [[inventory position::Stock on the shelf, plus everything ordered but not yet arrived, minus what is already promised to customers]] jumps up at the moment when you <b>order</b>, not when the goods arrive. On Tuesday it is $2{,}710 + 3{,}795 = 6{,}505$, and the computer stays quiet.</p>
<p>Why is it the right measure? Because of the following thought. An order that you place now arrives in four weeks. By then, <b>everything</b> that is on order today has arrived as well. So the position of today, minus the demand of the next four weeks, is exactly what you will have just before the new order comes. No other order can change this number any more. The next four weeks are decided.</p>
<p>So the whole problem of "when" becomes one question about one random number: <b>how much will be sold in the next four weeks?</b></p>
<div data-ask="1"></div>` },
  { id: 'point', lens: 'math', title: 'The average plus something', html: R`
<p>Call the demand during the lead time $D_L$, with the average $\mu_L$. If you order at $R$, then just before the delivery $R - D_L$ lamps are left. If this is negative, somebody waits.</p>
<p>With $R = \mu_L = 2{,}880$, the demand is larger than $R$ in about half of all cases. So half of all orders end with an empty shelf. The average is not enough. Add a [[safety stock::The part of the stock that is there for the uncertain part of the demand and of the lead time. On average, it is what is left when the delivery comes]]:</p>
$$\boxed{\;R = \mu_L + S\;}$$
<p>Try it. The lamps have a standard deviation of 120 per week.</p>
<div data-fig="saw"></div>
<p>Look at the lowest points of the teal line, just before each delivery. They go up and down around $S$. The safety stock is not a special corner of the warehouse with a red sign "do not touch". It is the <b>average of the lowest points</b>. In half of the cycles you use some of it, and that is what it is for.</p>
<div data-ask="2"></div>` },
  { id: 'drill1', lens: 'math', title: 'Practice: the signal', html: R`<div data-drills="0-4"></div>` },
  /* ================= Part 2 ================= */
  { id: 'wait', lens: 'math', title: 'From one week to four', html: R`
<p>How large must $S$ be? Suppose that the weekly demand has the standard deviation $\sigma = 120$, and that weeks are independent. By T5, variances add up, so over $L$ weeks:</p>
$$\sigma_L = \sigma\sqrt{L} = 120 \cdot \sqrt{4} = 240$$
<p>And a sum of many small things is nearly normal (T6). For the promise "in 95% of all cycles, nobody waits" we need the point that is exceeded in only 5% of the cases, $z = 1.645$:</p>
$$S = z\,\sigma\sqrt{L} = 1.645 \cdot 240 = 395 \qquad\qquad R = 2{,}880 + 395 = 3{,}275$$
<p>Here it is, the most famous formula of inventory management. Every planning system contains it. Read its three parts: how much you want to promise ($z$), how uncertain a week is ($\sigma$), and how long you are blind ($\sqrt{L}$).</p>
<p>The root is good news and bad news. A lead time that is four times as long needs only twice the safety stock. But if you halve the lead time, you save only 29% of it, not 50%.</p>
<div data-ask="3"></div>` },
  { id: 'error', lens: 'data', title: 'Not the demand. The error', html: R`
<p>Which $\sigma$ do you put in? Many systems take the standard deviation of the <b>demand</b>. This is wrong as soon as you have a forecast.</p>
<p>Think of an ice cream shop. In summer it sells 1,000 a week, in winter 100. The standard deviation of the demand is about 450. But everybody knows that summer is coming. If the forecast is good, it is wrong by only 80. The known part belongs into the forecast, and $R$ moves with the season. Only the <b>unknown</b> part needs safety. So:</p>
<div class="key"><p>$\sigma$ is the standard deviation of the <b>forecast error</b>, and the forecast error over the whole lead time.</p></div>
<p>The last words matter. In S6 you measured it for the 500 real products. If the errors of the weeks were independent, the error over four weeks would be 2 times the error of one week. It was <b>2.43</b> times. Why? If the forecast is too low this week, it is probably too low next week as well. The errors do not balance each other.</p>
<p>So do not calculate $\sigma\sqrt{L}$ if you can measure it directly. Take the old forecasts. For each week, add up the demand of the next $L$ weeks, subtract what you had forecast for them, and take the standard deviation of these errors. The computer does this in a second, and the root is no longer needed.</p>
<p>If your system stores only the MAE, then $\sigma \approx 1.25 \cdot \text{MAE}$. This is exact for normal errors, because the average distance from the mean is $\sigma\sqrt{2/\pi} = 0.80\,\sigma$. For errors with a long tail it is too small.</p>
<div data-ask="4"></div>` },
  { id: 'cost', lens: 'math', title: 'What does one more nine cost?', html: R`
<p>To keep a lamp for a year costs 100 thousand VND (S5). The safety stock lies there all the time. So each service level has a price:</p>
${tab(['Promise per cycle', '$z$', 'Safety stock', 'Million VND per year', 'Orders with an empty shelf'], [.9, .95, .98, .99, .999].map(p => [pc(p, p > .99 ? 1 : 0), fmt(Z(p), 2), fmt(Z(p) * SL), fmt(Z(p) * SL / 10, 1), p > .99 ? 'one in 105 years' : `one in ${fmt(1 / (1 - p) / (36000 / Q), 1)} years`]))}
<p>From 90% to 95% costs 8.7 million a year, for 5 points. From 99% to 99.9% costs 18 million, for less than one point. How fast does it rise? Ask the derivative. $z$ is the inverse of $\Phi$, and the slope of an inverse function is one divided by the slope (T7):</p>
$$\frac{dz}{dp} = \frac{1}{\varphi(z)}$$
<p>At 95% it is $\frac{1}{0.103} = 9.7$. At 99% it is 38, and at 99.9% almost 300. The same step costs 30 times as much. There is no point at which you have "enough". For 100%, $z$ is infinite.</p>
<p>So "we want 100% service" is not a goal. It is a sentence of somebody who has not seen this table.</p>
<div data-ask="5"></div>` },
  { id: 'drill2', lens: 'math', title: 'Practice: safety stock', html: R`<div data-drills="4-9"></div>` },
  /* ================= Part 3 ================= */
  { id: 'late', lens: 'math', title: 'Four weeks, more or less', html: R`
<p>The ship does not always need four weeks. Sometimes three, sometimes six. Its lead time has the average $L = 4$ and the standard deviation $\sigma_{LT} = 1$ week. In T5 you derived the variance of a sum with a random number of terms:</p>
$$\boxed{\;\sigma_L = \sqrt{L\,\sigma^2 + \mu^2\,\sigma_{LT}^2}\;}$$
<p>The first part comes from the customers, the second one from the supplier. Put in the numbers:</p>
$$\sqrt{4 \cdot 120^2 + 720^2 \cdot 1^2} = \sqrt{57{,}600 + 518{,}400} = 759$$
<p>From 240 to 759! The safety stock rises from 395 to <b>1,248</b> lamps. 90% of the variance now comes from the ship and only 10% from the customers. A better forecast would hardly help. The importer could predict every customer perfectly, and he would still need 1,184.</p>
<p>Why does the ship weigh so much? The customers are only a little irregular: 120 of 720. But if the ship is one week late, a <b>whole week of demand</b> is missing, 720 lamps. For products that sell fast and regularly, the reliability of the supplier is almost everything.</p>
<p>So before you improve a forecast, calculate both parts under the root. The larger one is your problem.</p>
<div data-ask="6"></div>` },
  { id: 'two', lens: 'data', title: 'The supplier with two faces', html: R`
<p>The last formula gives the correct standard deviation. But then we multiply it by $z$, and that needs a bell. Do lead times have the shape of a bell?</p>
<p>Take a supplier who needs 2 weeks if he has the goods. This is so in 90% of the cases. Otherwise he must produce first, and it takes 6 weeks. Demand is 100 a week with $\sigma = 10$. The average lead time is 2.4 weeks, its variance 1.44, and $\sigma_L = \sqrt{2.4 \cdot 100 + 100^2 \cdot 1.44} = 121$. Now set $R$ with the formula, and then calculate what it really delivers:</p>
${tab(['Promise', 'Formula says $R$', 'Really delivered', 'Really needed $R$'], [['89%', '388', '90%', '<b>232</b>'], ['95%', '439', '<b>90%</b>', '600'], ['99%', '521', '<b>90%</b>', '631']])}
<div data-fig="faces"></div>
<p>The demand during the lead time has two hills: one near 200 and one near 600. Between them there is a desert. Every $R$ from 240 to 550 has the same effect: it covers the first hill and nothing of the second. So at 89% the formula keeps 156 pieces too many, and at 95% it breaks the promise, although it keeps 239 in reserve.</p>
<p>Eppen and Martin showed with such examples that the standard procedure can be far from the goal. {{epm}} Chopra, Reinhardt and Dada went on: for the service levels that most companies use, also the usual advice about what to improve can be wrong. {{chd}}</p>
<p>What do you do? Draw the lead times first. If you see two hills, do not calculate one average. Ask the supplier which case it is, at the moment when you order.</p>
<div data-ask="7"></div>` },
  { id: 'act', lens: 'sc', title: 'Fight the cause, not the result', html: R`
<p>Safety stock is medicine against the symptom. The table shows what each other cure is worth for the lamps (with $\sigma_{LT} = 1$ week, 95%):</p>
${tab(['Measure', '$\\sigma_L$', 'Safety stock', 'Saved'], (() => { const f = (L, s, m) => root(L * s * s + 720 * 720 * m * m), b = 1.645 * f(4, 120, 1); return [['As it is', f(4, 120, 1)], ['Forecast error 25% smaller', f(4, 90, 1)], ['Two weeks by plane, equally unreliable', f(2, 120, 1)], ['Four weeks, but half as unreliable', f(4, 120, .5)], ['Four weeks, always on time', f(4, 120, 0)]].map(([n, v], i) => [n, fmt(v), fmt(1.645 * v), i ? fmt(b - 1.645 * v) + ' lamps' : '']); })())}
<p>How do you make a lead time more reliable, without a new supplier?</p>
<ul><li><b>Measure it.</b> Most companies store the promised date and not the real one. Write down for each order: ordered, promised, arrived.</li><li><b>Share your plan.</b> A supplier who knows your next three orders can buy his material earlier.</li><li><b>Order regularly.</b> Each second Monday is easier to plan than "when it looks low". You know from S17 what lumps do to a workshop.</li><li><b>Watch the ship.</b> If you know on day 10 that it will be late, you still have 18 days to do something: send 300 lamps by plane, or tell the customers. A <b>known</b> delay is no uncertainty any more.</li></ul>
<div data-ask="8"></div>` },
  { id: 'drill3', lens: 'math', title: 'Practice: uncertain lead times', html: R`<div data-drills="9-13"></div>` },
  /* ================= Part 4 ================= */
  { id: 'which', lens: 'sc', title: 'Two managers, one number', html: R`
<p>"We need 98% service," says the manager of the warehouse. "Agreed, 98%," says the manager of sales. Both are happy, and both mean something different.</p>
<ul><li>The first one means: in 98 of 100 order cycles, the shelf does not become empty. This is the [[cycle service level::The share of order cycles in which nothing is missing]].</li><li>The second one means: 98 of 100 lamps are delivered at once. This is the <b>fill rate</b>, which you know from S2.</li></ul>
<p>Up to now, this lesson used the first one, because it is easy to calculate. It answers "how <b>often</b> is something missing?" The customer cares about the second one: "will <b>I</b> get my lamp?"</p>
<p>How different are they? With $S = 395$, the shelf becomes empty in 5% of the cycles. But if it does, usually only a few dozen lamps are missing. And one cycle has 3,795 lamps. So the fill rate must be much higher than 95%. How high?</p>
<div data-ask="9"></div>` },
  { id: 'fill', lens: 'math', title: 'From the bell to the fill rate', html: R`
<p>You did the hard part in T9. There you derived the expected shortage of a normal demand: $\sigma \cdot L(z)$ with $L(z) = \varphi(z) - z(1 - \Phi(z))$. Here the uncertain time is the lead time, so in each cycle on average</p>
$$\text{missing per cycle} = \sigma_L \cdot L(z)$$
<p>And in each cycle $Q$ lamps are sold on average, because $Q$ lamps arrive. So the missing share is one divided by the other:</p>
$$\boxed{\;\text{fill rate} = 1 - \frac{\sigma_L\,L(z)}{Q}\;} \qquad\blacksquare$$
<p>For the lamps: $L(1.645) = 0.0209$, so $240 \cdot 0.0209 = 5$ lamps are missing per cycle, of 3,795. The fill rate is <b>99.87%</b>. The manager of the warehouse says "95%", and 99.87% of the customers get their lamp at once.</p>
<p>The formula contains something new: $Q$. The cycle service did not care how much you order. The fill rate does. With large orders you are rarely in the dangerous moment before a delivery. S5 said that $Q$ hardly matters for the cost. Now you see a second job of it: <b>a large $Q$ protects the customer</b>.</p>
<p>(The formula assumes that a shortage never lasts longer than one cycle. If $Q$ is smaller than $\sigma_L$, simulate.)</p>
<div data-ask="10"></div>` },
  { id: 'search', lens: 'tech', title: 'Backwards: 98% of the lamps', html: R`
<p>Now turn it around. The promise is a fill rate of 98%. How much safety stock is needed? Solve for the loss function:</p>
$$L(z) = \frac{(1 - \beta)\,Q}{\sigma_L} = \frac{0.02 \cdot 3{,}795}{240} = 0.316$$
<p>There is no formula for $z$, but a table or a short search finds it: $z = 0.18$. So $S = 0.18 \cdot 240 = 43$ lamps. For the other meaning of 98% it was $2.05 \cdot 240 = 493$. <b>43 or 493 lamps, for the same sentence.</b></p>
${tab(['Lamps per order', 'Safety stock for a fill rate of 95%', '98%', '99%'], [400, 720, 1500, Q].map(q => [fmt(q), ...[.95, .98, .99].map(b => fmt(ZL((1 - b) * q / SL) * SL))]))}
<p>Look at the last line. For 95% the safety stock is <b>negative</b>, −151. This is no mistake. If you may lose 5% of 3,795 lamps, that is 190 per cycle. You are allowed to order so late that the shelf is usually empty before the ship comes. This is what "95% fill rate" means, and nobody who says it wants it. It is a good test for your numbers: if the target gives you nonsense, the target is wrong.</p>
<div data-fig="mean"></div>
<div data-run="0"></div>` },
  { id: 'choose', lens: 'sc', title: 'Which one do you promise?', html: R`
<p>Neither is better in all cases. Think of what a shortage does:</p>
${tab(['If something is missing', 'What counts', 'Measure'], [['A production line stops, whether 1 or 100 screws are missing', 'Whether it happens', 'Cycle service'], ['Each customer who gets nothing goes to another shop', 'How many pieces', 'Fill rate'], ['A customer orders ten products and needs all of them', 'Whether the whole order is complete', 'Complete orders. With ten products at 95% each, only $0.95^{10} = 60\\%$'], ['A patient needs the medicine', 'How long he waits', 'Days until delivery']])}
<p>The third line is a trap in nearly every company. Each product has a good number, and the customer still gets an incomplete box four times out of ten. If your customers order many lines, measure <b>orders</b>.</p>
<p>And write the definition next to the number, always: "Fill rate: pieces delivered from the shelf on the day of the order, divided by pieces ordered, per week, all shops." In D7 you will build a page of such numbers.</p>
<div data-ask="11"></div>` },
  { id: 'drill4', lens: 'math', title: 'Practice: cycle service and fill rate', html: R`<div data-drills="13-18"></div>` },
  /* ================= Part 5 ================= */
  { id: 'monday', lens: 'math', title: 'If you look only once a week', html: R`
<p>The formula assumes that somebody watches the stock every second and orders at the moment when it reaches $R$. Often this is not so. The ship leaves every Friday. The planner has 2,000 products and looks at the lamps on Mondays. This is called [[periodic review::Look at the stock at fixed times only, for example every Monday, and order then]].</p>
<p>The usual rule for this case: every Monday, order as much as is missing to a fixed level $M$. How high must $M$ be? Follow one Monday. The order of today arrives in 4 weeks. The <b>next</b> order is placed in 1 week and arrives in 5. Until then, nothing else can come. So the position of today must be enough for <b>five</b> weeks, not four:</p>
$$\boxed{\;M = \mu\,(L + T) + z\,\sigma\sqrt{L + T}\;}$$
<p>$T$ is the time between two looks. $L + T$ is the [[protection interval::The time that today's decision must cover: the lead time plus the time until the next chance to order]]. For the lamps:</p>
$$M = 720 \cdot 5 + 1.645 \cdot 120 \cdot \sqrt{5} = 3{,}600 + 441 = 4{,}041$$
<p>We simulated two million days with this rule. It delivers in 95.0% of the cycles, exactly as promised. With a level for four weeks only, 3,275, it would be 11%.</p>
<p>So a supplier who delivers in 1 day, but takes orders only once a month, is a supplier with a lead time of a month. "Can I order more often?" is sometimes the cheapest question of all.</p>
<div data-ask="12"></div>` },
  { id: 'under', lens: 'data', title: 'Too late by half a week', html: R`
<p>Many companies mix both rules without noticing it. They calculate a reorder point $R = 3{,}275$ as in Part 2, with a fixed $Q$. But a program checks the stock only once a night, or once a week. What happens to the promise of 95%? We simulated it:</p>
${tab(['The stock is checked', 'When it orders, the position is below $R$ by', 'Cycles without a shortage'], [['At every moment', '0', '95%'], ['Every evening', '82 lamps on average', '<b>90%</b>'], ['Every Monday', '371 lamps on average', '<b>53%</b>']])}
<p>From 95% to 53%, only because somebody looks on Mondays! The reason is the [[undershoot::How far the stock is already below the reorder point when somebody notices it]]. On the last look, the position was a little above $R$. A week later it is far below. The safety stock is already half eaten before the order is written.</p>
<p>The repair: at the look, the position is anywhere between $R$ and one period of demand below it. So it is flat between 0 and $\mu T$. From T9: the average is $\frac{\mu T}{2}$ and the variance $\frac{(\mu T)^2}{12}$. Add both:</p>
$$R = \mu L + \frac{\mu T}{2} + z\sqrt{L\sigma^2 + \frac{(\mu T)^2}{12}} = 2{,}880 + 360 + 1.645 \cdot 317 = 3{,}762$$
<p>In the simulation this gives 94%. So a planner who sees that his system "always runs out, although the formula is right" should first ask how often the system looks.</p>
<div data-ask="13"></div>` },
  { id: 'names', lens: 'tech', title: 'The names in the software', html: R`
<p>Planning systems offer four rules. They differ only in the two questions "when do I look?" and "how much do I order?".</p>
${tab(['Rule', 'When', 'How much', 'Good for'], [['$(R, Q)$', 'At $R$, watched all the time', 'Always $Q$', 'Full pallets, one supplier per product'], ['$(s, S)$ or min-max', 'At $s$ or below', 'Up to $S$', 'Products with orders of very different sizes'], ['$(T, M)$', 'Every $T$ days', 'Up to $M$', 'Many products from one supplier, fixed ship days'], ['Kanban', 'When a box becomes empty', 'One box', 'Parts next to the machine']])}
<p>What does "watched all the time" win? For the lamps, $\sqrt{5}$ in place of $\sqrt{4}$ under the safety stock, so 47 lamps or 12%. In return the weekly rule lets you order 30 products together in one container, and S5 showed what a shared container is worth. For most companies this is the better deal.</p>
<p>Be careful with letters. In one book $S$ is the safety stock, in another one the upper level. In one system "minimum stock" is the reorder point, in another one the safety stock. Before you type a number into a field, ask what the field <b>does</b>. A reorder point of 395 in place of 3,275 gives you an empty shelf for three and a half weeks.</p>
<div data-ask="14"></div>` },
  { id: 'drill5', lens: 'math', title: 'Practice: review periods', html: R`<div data-drills="18-22"></div>` },
  /* ================= Part 6 ================= */
  { id: 'test', lens: 'data', title: 'Five hundred promises', html: R`
<p>Enough of lamps with a perfect bell. Take the 500 real products of the British online shop. {{ret}} We play the planner for 24 weeks:</p>
<ul><li>At the end of each week, forecast with exponential smoothing, $\alpha = 0.2$ (S6).</li><li>$\sigma$ is the standard deviation of all forecast errors so far, for each product.</li><li>The supplier needs 2 weeks, and we order once a week. So the protection interval is 3 weeks.</li><li>Order up to $3 \cdot \text{forecast} + z\,\sigma\sqrt{3}$. We use only what was known at that time.</li></ul>
<p>With $z = 1.645$ the textbook promises 95%.</p>
<div data-fig="real"></div>
<p>The result: in only <b>${pc(RUN(1.645, 2).weeks)}</b> of the product weeks there was enough for everybody, and only <b>${pc(RUN(1.645, 2).fill)}</b> of the pieces were delivered at once. Not 5% are wrong but 13%, and more than a fifth of the pieces is late.</p>
<p>Now try to repair it with more stock. Move $z$ to 3.5. The bell says 99.98%. Reality says ${pc(RUN(3.5, 2).weeks)} of the weeks and ${pc(RUN(3.5, 2).fill)} of the pieces, with ${fmt((RUN(3.5, 2).value / RUN(1.645, 2).value - 1) * 100)}% more money on the shelf.</p>
<div data-ask="15"></div>` },
  { id: 'why', lens: 'data', title: 'Three reasons', html: R`
<p>Do not say "the formula is bad". Ask which assumption is broken. We looked at each one:</p>
<p><b>The errors do not balance each other.</b> The formula takes $\sqrt{3} = 1.73$. We measured the real error over three weeks for each product: it is <b>2.02</b> times the error of one week (median). So $\sigma_L$ should be a sixth larger. You can repair this: measure the error over the whole interval, as in Part 2.</p>
<p><b>The world has changed.</b> From week 37 on, Christmas came. The products sold 17% more than their forecasts, all in the same direction. $\sigma$ was measured in calm months. Here a seasonal forecast helps, or a planner who knows the calendar. More safety stock is the most expensive answer.</p>
<p><b>A few huge orders.</b> In 4.6% of the product weeks, the demand was more than five times the forecast. These weeks contain 11% of all pieces. Behind them are wholesalers who buy 500 at once. No shelf is made for this. T6 gave the answer: serve normal orders from stock, and for a giant one, promise a date.</p>
<p>So the formula is a good <b>first</b> number. It tells you which product needs more than another. But it is not a promise. The only number that you may report to your boss is the one that you have <b>measured</b>.</p>
<div data-ask="16"></div>
<div data-run="1"></div>` },
  { id: 'levers', lens: 'sc', title: 'More stock, or less waiting?', html: R`
<p>The same 500 products, the same money on the shelf, about 130,000 pounds. But now the supplier becomes faster. We look for the $z$ that uses exactly the same money:</p>
${tab(['Lead time', '$z$ for the same money', 'Pieces delivered at once', 'Weeks with enough'], [['4 weeks', '1.01', '66%', '79%'], ['2 weeks', '1.645', '78%', '87%'], ['1 week', '2.16', '87%', '92%'], ['The next Monday', '3.21', '<b>94%</b>', '97%']])}
<p>With two weeks less, 94% in place of 78%, for the same money. With more stock, you did not reach this number even at nearly twice the money.</p>
<p>Why is time so strong here? It works in three ways at once. The root becomes smaller. The errors have less time to go in the same direction. And a forecast for next week is simply better than one for the third week. The formula knows only the first one. Real data know all three.</p>
<p>So the question to the supplier is worth a lot: "What would it cost to deliver in one week?" Now you can say what you would pay for it.</p>
<div data-ask="17"></div>` },
  { id: 'drill6', lens: 'math', title: 'Practice: promises and reality', html: R`<div data-drills="22-26"></div>` },
  /* ================= Part 7 ================= */
  { id: 'level', lens: 'math', title: 'Which level is right?', html: R`
<p>Up to now somebody said "95%". Who decides this? You can. In S4 you compared the cost of one more piece with its use, and found the chance of a shortage that you should accept:</p>
$$p = \frac{h\,Q}{b\,D}$$
<p>For the lamps: $h = 100$ thousand VND per year, $Q = 3{,}795$, $D = 36{,}000$. If a missing lamp costs $b = 200$ thousand (the lost profit, and an unhappy customer), then $p = \frac{379{,}500}{7{,}200{,}000} = 5.3\%$. So about 95% per cycle is right, and we were lucky. For $b = 1{,}000$ it would be 99%.</p>
<p>You will never know $b$ exactly. So turn it around, as with the exchange curve in S5. Go to the head of sales: "With 95% we say that one missing lamp costs us 200 thousand. With 99% we say it costs 1 million. Which one is true?" This is a question that people can answer.</p>
<p>And do not give all products the same level. Products with a high $\frac{bD}{hQ}$ deserve more. Project 2 at the end of this stage does this for 50 products, with a budget that is too small for all wishes.</p>
<div data-ask="18"></div>` },
  { id: 'pool', lens: 'math', title: 'Four warehouses or one', html: R`
<p>The importer wants to open four regional warehouses. Each gets a quarter of the demand. What does this do to the safety stock?</p>
<p>From T5: if four independent regions have the same $\sigma_1$, then together they have $\sqrt{4}\,\sigma_1$, not 4. Our 240 for the whole country means 120 for each region. So:</p>
$$\text{one warehouse: } 1.645 \cdot 240 = 395 \qquad\qquad \text{four: } 4 \cdot 1.645 \cdot 120 = 790$$
<p>Four warehouses need <b>twice</b> the safety stock, in general $\sqrt{n}$ times as much. And if the regions move together, with the correlation $\rho$? Then the sum has the variance $\sigma_1^2\,(n + n(n - 1)\rho)$. For $\rho = 0.5$ it is $\sqrt{4 + 6} = 3.16$ times $\sigma_1$. Splitting then costs only a factor of $\frac{4}{3.16} = 1.26$, but it also means that a central warehouse helps less.</p>
<p>You met pooling in S17 with the docks. It has many faces in inventory: one warehouse for the country, a common part for three products, a neutral box that gets its label only after the customer has ordered. The question is always the same: <b>can I decide later who gets it?</b></p>
<div data-ask="19"></div>` },
  { id: 'care', lens: 'sc', title: 'Numbers get old', html: R`
<p>An importer calculates all reorder points in January. In June he wonders why his system "does not work". Somebody must take care of the numbers. A simple routine:</p>
<ul><li><b>Every week, automatically:</b> new forecast, new error, new $R$ or $M$. Do not let people type them in by hand.</li><li><b>Every month:</b> compare promise and reality, by class of product. Promised 95%, delivered 87%. Look at the ten worst products, one by one.</li><li><b>Every quarter:</b> check the lead times. Compare the field in the system with the last ten real deliveries. This field is often years old.</li><li><b>At once, if something changes:</b> a new supplier, a promotion, the end of a product. A formula that looks at the past does not know the future.</li></ul>
<p>And one thing to avoid. After each shortage, someone raises the safety stock "to be sure". After each clearance sale, someone lowers it. After two years, the numbers are a diary of old fears. If a planner changes a number, he writes down why, and the change ends after three months unless somebody renews it.</p>
<div data-ask="20"></div>` },
  { id: 'report', lens: 'sc', title: 'One page for the importer', html: R`
<p>All numbers together, for a ship that needs exactly 4 weeks:</p>
${tab(['Question', 'Answer', 'From'], [['How much?', '3,795 lamps, or 4,000 if this fills the container', 'S5'], ['When?', 'Position at 3,275, if the system looks at every sale. 3,357 if it looks every evening', 'Parts 2 and 5'], ['How often is the shelf empty?', 'About once in two years, for a few days', 'Part 2'], ['How many customers get their lamp at once?', '99.9%', 'Part 4'], ['Average stock', '$\\frac{3{,}795}{2} + 395 = 2{,}293$ lamps', 'S4'], ['Cost of the safety stock', '39.5 million VND a year', 'Part 2'], ['What if the ship varies by one week?', '1,248 lamps of safety in place of 395', 'Part 3']])}
<p>The last line is the most important message for the next meeting. The importer talks about his customers all day. His real problem is the ship.</p>
<div data-essay="0"></div>
<div data-essay="1"></div>` },
  { id: 'drill7', lens: 'math', title: 'Practice: decisions', html: R`<div data-drills="26-31"></div>` }],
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
    print(f"promised {promise}%, kept {result:.1f}%")`, done: 'Promised 90, 95 and 99%, kept 82, 85 and 89%. The higher the promise, the larger the gap. Replace <code>np.sqrt(3)</code> by 2.02, the factor that was measured, and run it again. It becomes better, but not good.' }],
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
    { q: 'What did the test with 500 real products show?', opts: [['Promised 95%, delivered 87% of the weeks and 78% of the pieces', 'Errors in one direction, Christmas, and a few giant orders.'], ['The formula keeps its promise', 'It does so for perfect bells.'], ['The formula is useless', 'It is a good first number.']] },
    { q: 'You can raise the stock or shorten the lead time. What did the simulation say for the same money?', opts: [['A shorter lead time brings much more', '94% in place of 78% of the pieces.'], ['More stock brings more', 'Twice the money did not reach the same service.'], ['Both are the same', 'Only if errors were independent and the bell were true.']] },
    { q: 'Sixteen independent warehouses become one. Which share of the safety stock is still needed, in percent?', num: 25, tol: .1, hint: '$4/16$', why: '25%.' }],
  handoff: ['s8', 'All products in this lesson could be ordered again next week. The next lesson is about the others: newspapers, flowers, winter coats. You order once, and then you live with it.'],
  figs: {
    saw(b) { figure(b, 'One year of lamps', 'Teal: on the shelf. Dashed: inventory position. The ship needs four weeks, and an order has 3,795 lamps.'); let S = 395, s = 2; const say = el('<p class="say" role="status"></p>'), run = () => { const r = Model.rng(s * 37 + 1), pipe = {}, a = [], p = []; let i = 3400, pos = 3400, low = [], miss = 0; for (let d = 0; d <= 260; d++) { if (pipe[d]) { low.push(i); i += pipe[d]; } a.push([d / 5, i]); p.push([d / 5, pos]); const x = Math.max(0, 144 + 120 / root(5) * nz(r)); i -= x; pos -= x; while (pos <= MU * LT + S) { pipe[d + 21] = (pipe[d + 21] || 0) + Q; pos += Q; } if (i < 0) miss++; } return { a, p, low, miss }; }; let D = run(); const draw = plot(b, 300, w => { const F = frame(w, 300, [0, 52, [0, 10, 20, 30, 40, 50], 'weeks'], [-1000, 8000, [0, 2000, 4000, 6000, 8000], 'lamps']); return F.grid + `<path d="M${F.X(0)} ${F.Y(MU * LT + S)}H${F.X(52)}" stroke="var(--hot)" stroke-width="2"/><path d="${line(D.p.map(([x, y]) => [F.X(x), F.Y(Math.min(8000, y))]))}" fill="none" stroke="var(--navy)" stroke-width="1.5" stroke-dasharray="4 3"/><path d="${line(D.a.map(([x, y]) => [F.X(x), F.Y(Math.max(-1000, y))]))}" fill="none" stroke="var(--teal)" stroke-width="3"/><path d="M${F.X(0)} ${F.Y(0)}H${F.X(52)}" stroke="var(--ink)" stroke-width="1.5"/>`; }, 'Stock of lamps over one year', true), go = () => { D = run(); draw(); say.innerHTML = `Reorder point ${fmt(MU * LT + S)}. Just before the ${D.low.length} deliveries there were ${D.low.map(x => fmt(x)).join(', ')} lamps. ${D.miss ? `On <b>${D.miss} days</b> customers had to wait.` : 'Nobody had to wait.'}`; }, bt = el('<button type="button" class="go">Another year</button>'); bt.onclick = () => { s++; go(); }; b.append(legend([['On the shelf', 'var(--teal)'], ['Position', 'var(--navy)'], ['Reorder point', 'var(--hot)']])); controls(b, range('Safety stock', { min: -600, max: 1200, step: 5, value: S }, v => { S = v; go(); }), bt); b.append(say); go(); },
    faces(b) { figure(b, 'Two hills', 'Demand during the lead time: 2 weeks in 90% of the cases, 6 weeks in 10%. The bell has the same average and spread.'); let Rr = 439; const n = (x, m, s) => phi((x - m) / s) / s, f = x => .9 * n(x, 200, root(200)) + .1 * n(x, 600, root(600)), G = x => .9 * PHI((x - 200) / root(200)) + .1 * PHI((x - 600) / root(600)), g = root(14640), say = el('<p class="say" role="status"></p>'), draw = plot(b, 270, w => { const F = frame(w, 270, [0, 750, [0, 200, 400, 600], 'pieces'], [0, .027, [], 'chance']); return F.grid + `<path d="${F.curve(x => n(x, 240, g), 0, 750, 200)}" fill="none" stroke="var(--navy)" stroke-width="2" stroke-dasharray="6 4"/><path d="${F.curve(f, 0, 750, 500)}L${F.X(750)} ${F.Y(0)}L${F.X(0)} ${F.Y(0)}Z" fill="var(--teal)" opacity=".4"/><path d="${F.curve(f, 0, 750, 500)}" fill="none" stroke="var(--teal)" stroke-width="3"/><path d="M${F.X(Rr)} 22V${F.Y(0)}" stroke="var(--hot)" stroke-width="3"/>`; }, 'Two-peaked demand'), go = () => { draw(); say.innerHTML = `Reorder point ${Rr}. The bell promises ${pc(PHI((Rr - 240) / g))}. Really delivered: <b>${pc(G(Rr), 1)}</b>.`; }; b.append(legend([['Real demand', 'var(--teal)'], ['The bell of the formula', 'var(--navy)'], ['Reorder point', 'var(--hot)']])); controls(b, range('Reorder point', { min: 150, max: 700, step: 1, value: Rr }, v => { Rr = v; go(); })); b.append(say); go(); },
    mean(b) { figure(b, 'One safety stock, two service levels', 'The lamps: σ = 240 during the lead time.'); let S = 43, q = Q; const box = el('<div></div>'), say = el('<p class="say" role="status"></p>'), go = () => { const z = S / SL, c = PHI(z), f = Math.max(0, 1 - SL * LOSS(z) / q); box.innerHTML = hbars([['Cycles without a shortage', c * 100, 'hot', 'c'], ['Lamps delivered at once', f * 100, '', 'f']], 100, 1, '%'); say.innerHTML = `Safety stock ${S} lamps. In ${pc(1 - c)} of the cycles the shelf becomes empty, and on average <b>${fmt(SL * LOSS(z), 1)}</b> of ${fmt(q)} lamps per cycle are missing.`; }; controls(b, range('Safety stock', { min: -200, max: 700, step: 1, value: S }, v => { S = v; go(); }), seg('Lamps per order', [400, 720, 1500, Q].map(x => [x, fmt(x)]), Q, v => { q = +v; go(); })); b.append(box, say); go(); },
    real(b) { figure(b, 'The promise against 24 real weeks', '500 products of the online shop, weeks 25 to 48. Orders once a week.'); let z = 1.65, L = 2; const box = el('<div></div>'), say = el('<p class="say" role="status"></p>'), go = () => { const v = RUN(z, L); box.innerHTML = hbars([['The formula promises', PHI(z) * 100, '', 'p'], ['Weeks with enough', v.weeks * 100, 'hot', 'w'], ['Pieces delivered at once', v.fill * 100, 'hot', 'f']], 100, 1, '%'); say.innerHTML = `Lead time ${L ? `${L} week${L > 1 ? 's' : ''}` : 'only until the next Monday'}, z = ${fmt(z, 2)}. Average stock: <b>${fmt(v.value / 1000)} thousand pounds</b>.`; }; controls(b, range('z', { min: 0, max: 4, step: .05, value: z, show: v => fmt(v, 2) }, v => { z = +v.toFixed(2); go(); }), seg('Lead time in weeks', [[0, '0'], [1, '1'], [2, '2'], [4, '4']], 2, v => { L = +v; go(); })); b.append(box, say); go(); }
  } };
}
