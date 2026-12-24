/* T8: best points. The juice is real (Dominick's own brand, 64 ounces, 83 stores, 4,341 store weeks without advertising, source `dff`). Every other number is invented. */
{ const R = String.raw,
  plain = (x, d = 0) => fmt(x, d).replace(/,/g, '').replace('−', '-'),
  pc = (x, d = 0) => fmt(x * 100, d) + '%', T = x => plain(x).replace(/\B(?=(\d{3})+(?!\d))/g, '{,}'),
  { sum } = Stat,
  /* The ship of T7 */
  TRIP = v => 1875 * v * v + 7.5e6 / v, TRIPS = v => 3750 * v - 7.5e6 / v / v, VS = Math.cbrt(2000), KS = TRIP(VS),
  /* Price, store weeks, cartons per store and week, corrected for the size of the stores */
  OJ = [[.99, 152, 363], [1.58, 1109, 132], [1.59, 260, 122], [1.69, 231, 146], [1.79, 283, 108], [1.89, 419, 82], [1.99, 431, 87], [2.09, 217, 62], [2.19, 400, 54], [2.29, 173, 40], [2.49, 241, 36], [2.69, 425, 40]], OC = 1.18,
  /* A line through points with weights: [start, slope] */
  fit = (x, y) => { const w = OJ.map(r => r[1]), W = sum(w), mx = sum(x.map((v, i) => v * w[i])) / W, my = sum(y.map((v, i) => v * w[i])) / W, k = sum(x.map((v, i) => w[i] * (v - mx) * (y[i] - my))) / sum(x.map((v, i) => w[i] * (v - mx) ** 2)); return [my - k * mx, k]; },
  P = OJ.map(r => r[0]), Q = OJ.map(r => r[2]), LI = fit(P, Q), PW = fit(P.map(Math.log), Q.map(Math.log)), EX = fit(P, Q.map(Math.log)),
  CURVES = { line: ['Line', p => Math.max(0, LI[0] + LI[1] * p), (OC - LI[0] / LI[1]) / 2], power: ['Power', p => Math.exp(PW[0]) * p ** PW[1], OC * PW[1] / (PW[1] + 1)], exp: ['Exponential', p => Math.exp(EX[0] + EX[1] * p), OC - 1 / EX[1]] },
  /* S-shaped demand, cost 14 */
  SQ = p => 1000 / (1 + Math.exp((p - 40) / 5)), SG = p => (p - 14) * SQ(p), S1 = p => { const q = SQ(p), s = 1 - q / 1000; return q - (p - 14) * q * s / 5; }, S2 = p => { const q = SQ(p), s = 1 - q / 1000, d = -q * s / 5; return 2 * d + (p - 14) * -(d * s + q * -d / 1000) / 5; }, SP = 34.3814,
  /* A weekly service with n ships: 12,000 miles, 4 days in ports */
  sail = n => 7 * n - 4, knots = n => 500 / sail(n), week = (n, f = 600) => 210000 * n + sail(n) * .0125 * knots(n) ** 3 * f,
  sg = (x, d = 0) => (x < 0 ? '- ' : '+ ') + plain(Math.abs(x), d),
  tab = (h, rows) => `<div class="scroll"><table><thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
Lessons.t8 = { code: 'T8', title: 'Finding the best point', cpim: null, lead: 'How fast should a ship sail? What should a carton of juice cost? Each question has a best answer, and slopes can find it. You will learn when a flat place is really the best one, what to do when no formula exists, and how much a wrong answer costs.', strands: [],
  days: [['Look for flat ground', ['flat', 'three', 'ends', 'drill1'], 55, 'You will prove that a smooth best point is flat, and learn where else a best point can hide.'],
    ['Which way does it bend?', ['bends', 'under', 'valleys', 'drill2'], 60, 'You will prove when a flat point is the best of all, and see why one valley is a gift.'],
    ['The best speed of a ship', ['trip', 'balance', 'react', 'cubic', 'drill3'], 65, 'You will derive the best speed, find a law behind it, and test how it depends on the fuel formula.'],
    ['The best price for real juice', ['juice', 'markup', 'curves', 'honest', 'drill4'], 65, 'You will prove the markup rule for every demand curve, and use it with 4,341 real weeks of sales.'],
    ['When no formula helps', ['stuck', 'half', 'newton', 'lost', 'drill5'], 65, 'You will let the computer search for the flat point, in a safe way and in a fast way.'],
    ['What does a mistake cost?', ['loss', 'price', 'envelope', 'drill6'], 60, 'You will calculate the cost of being a little wrong, and the value of a better price for fuel.'],
    ['Whole ships', ['fleet', 'steps', 'oil', 'decide', 'drill7'], 60, 'You will plan a weekly service with whole ships, and write the decision for the manager.']],
  sections: [
  /* ================= Part 1 ================= */
  { id: 'flat', lens: 'math', title: 'At the top, the ground is flat', html: R`
<p>In T7 the profit of the fruit stall had the slope $222 - 6p$. At the price 37 the slope is 0, and 37 is the best price. Is this always so? Think of a walk over a hill in thick fog. You cannot see the top. But under your feet you feel whether the ground goes up or down. As long as it goes up, you have not arrived. If it goes down, you went too far.</p>
<p>Now the proof. Let $f$ have its highest value at the point $c$. Assume that $f$ has a slope there, and that you can go a little to both sides.</p>
<ul><li><b>A step to the right</b>, $h > 0$. No value is higher than $f(c)$, so $f(c + h) - f(c) \le 0$. Divide by the positive $h$: the change per step is $\le 0$. Then the limit, $f'(c)$, is also $\le 0$.</li><li><b>A step to the left</b>, $h < 0$. Again the difference is $\le 0$, but now you divide by a negative number. The change per step is $\ge 0$, so $f'(c) \ge 0$.</li></ul>
<p>Both are true only if $f'(c) = 0$. $\blacksquare$ For a lowest point, all signs turn around, and the result is the same. {{osc}}</p>
<div class="key"><p>If a function has a slope at its best point, and you can go to both sides, then the slope is 0.</p></div>
<p>So the search becomes an equation. You do not try prices any more. You solve $f'(x) = 0$. A question about "the best of infinitely many" has become a question of T1.</p>
<div data-ask="0"></div>` },
  { id: 'three', lens: 'math', title: 'Flat does not mean best', html: R`
<p>Read the sentence again. It says: best $\Rightarrow$ flat. It does not say: flat $\Rightarrow$ best. Three functions are all flat at 0:</p>
<div data-fig="flats"></div>
<ul><li>$x^2$: a lowest point.</li><li>$-x^2$: a highest point.</li><li>$x^3$: neither. The function rises, rests for a moment, and rises again.</li></ul>
<p>There is also a flat point that is only the best in its neighborhood. A small hill next to a mountain has a flat top too. Such a point is called a [[local maximum::A point that is higher than everything close to it. There may be a higher point farther away]]. The highest point of all is the global maximum.</p>
<p>So $f'(x) = 0$ gives you a list of <b>candidates</b>. It is like the list of people who were in the building when the money disappeared. The thief is on the list, but not everybody on the list is a thief.</p>
<div data-ask="1"></div>` },
  { id: 'ends', lens: 'sc', title: 'And the best point may not be flat', html: R`
<p>The proof needed three conditions. If one of them fails, the best point can be somewhere else.</p>
<p><b>The end of the road.</b> A new rule says that a cup of fruit may cost at most 30. The slope at 30 is +42, so the owner would like to go higher, but she may not. The best allowed price is 30, and it is not flat there. The slope has a meaning: relaxing the rule by 1 would bring about 42 a day. You know this number from R0. It is the shadow price of the rule.</p>
<p><b>A corner.</b> The cost of a wrong order size has its lowest point at a sharp corner (T7). There is no slope at all.</p>
<p><b>A jump.</b> If a supplier gives 5% discount from 500 pieces on, the cost falls suddenly at 500. The best order is often exactly 500, although nothing is flat there.</p>
<p>So here is the complete method:</p>
<ol><li>Find all points with $f'(x) = 0$ in the allowed range.</li><li>Add the two ends of the range.</li><li>Add all corners and jumps.</li><li>Calculate $f$ at each candidate, and take the best.</li></ol>
<p>For a smooth function on a closed range this always works. There are only a few candidates, and step 4 is one line in Python.</p>
<div data-ask="2"></div><div data-ask="3"></div>` },
  { id: 'drill1', lens: 'math', title: 'Practice: candidates', html: R`<div data-drills="0-5"></div>` },
  /* ================= Part 2 ================= */
  { id: 'bends', lens: 'math', title: 'Bowl or hill?', html: R`
<p>You stand on a flat point. Is it the bottom of a bowl, or the top of a hill? Look at the slope a little to the left and a little to the right.</p>
${tab(['Slope on the left', 'Slope on the right', 'The point is'], [['negative (you came down)', 'positive (it goes up)', '<b>a lowest point</b>'], ['positive', 'negative', '<b>a highest point</b>'], ['the same sign on both sides', '', 'neither, like $x^3$']])}
<p>In the first case the slope grows from minus to plus. A growing slope has a positive slope of its own, and this is the second derivative of T7. So there is a quick test at a flat point:</p>
$$f''(c) > 0:\ \text{lowest point} \qquad\qquad f''(c) < 0:\ \text{highest point}$$
<p>If $f''(c) = 0$, the test says nothing, and you must look at the signs on both sides.</p>
<p>For the stall $G'' = -6$, so 37 is a highest point. An order cost $K(Q) = \frac{A}{Q} + hQ$ has $K'' = \frac{2A}{Q^3} > 0$, so its flat point is a lowest one.</p>
<div data-ask="4"></div>` },
  { id: 'under', lens: 'math', title: 'From "here" to "everywhere"', html: R`
<p>The test speaks only about the neighborhood. For a decision you want more: is there really nothing better <b>anywhere</b>? The key is a function that bends upward everywhere, so $f'' \ge 0$ at every point. In T2 you called it convex, and tested it with a string above the graph. Now look at a line <b>below</b> it.</p>
<div data-fig="tangents"></div>
<p><b>Claim.</b> If $f'' \ge 0$ everywhere, the graph never lies below any of its tangents:</p>
$$f(y) \ge f(x) + f'(x)\,(y - x) \quad\text{for all } x \text{ and } y$$
<p><b>Proof.</b> Go from $x$ to the right, to $y$. Because $f'' \ge 0$, the slope never becomes smaller on the way. So everywhere on the way it is at least $f'(x)$. A tangent climbs with exactly $f'(x)$ all the time. The graph climbs at least as fast, so at the end it is at least as high. Going to the left, the slope is at most $f'(x)$, so the graph loses at most as much height as the tangent. Again it is not below. $\blacksquare$</p>
<p>Now the reward. Let $x$ be a flat point, $f'(x) = 0$. Then the claim says</p>
$$f(y) \ge f(x) \quad\text{for all } y.$$
<p>One line, and the search is over. <b>For a convex function, one flat point is the lowest point of all.</b> No second candidate, no comparison with the ends. {{bvx}} For a function that bends downward everywhere ($f'' \le 0$, concave), a flat point is the highest point of all.</p>
<div data-ask="5"></div>` },
  { id: 'valleys', lens: 'sc', title: 'Two valleys', html: R`
<p>In practice many costs are not convex. A haulier has two kinds of trucks, and above 60 pallets he changes to the large one. The cost per pallet falls, rises a little when the small truck is full, jumps, and falls again.</p>
<p>What does a computer do that simply walks downhill? It stops in the first valley (T2). What do you do? Three honest ways:</p>
<ul><li><b>Cut the problem into convex pieces.</b> One piece for the small truck, one for the large one. Solve each piece, then compare the two winners. This is how S5 treats quantity discounts.</li><li><b>Start at many places</b>, and keep the best result. You can never be sure, but with one variable and 100 starts you are nearly always right.</li><li><b>Try all values.</b> With one variable, a computer calculates a million values in a moment. Draw the curve and look at it.</li></ul>
<p>And sometimes a better way of writing makes the problem convex. This is an art, and a large part of the work of an OR analyst. With two or three variables you can still look at a picture. With a thousand, "is it convex?" is the first question that decides whether you will get an answer.</p>
<p>How do you see that a function is convex? With the rules of T2, or now with one calculation: $f'' \ge 0$. And because the slope of a sum is the sum of the slopes, $(f + g)'' = f'' + g''$. So the sum of two bowls is a bowl. The rule that you proved with strings is now one line.</p>
<div data-ask="6"></div>` },
  { id: 'drill2', lens: 'math', title: 'Practice: bends', html: R`<div data-drills="5-9"></div>` },
  /* ================= Part 3 ================= */
  { id: 'trip', lens: 'sc', title: 'Solve the ship', html: R`
<p>In T7 a ship sailed 6,000 miles. Fuel costs 600 dollars a ton, and the ship itself 30,000 dollars a day. The cost of a trip at the speed $v$ was</p>
$$K(v) = 1{,}875\,v^2 + \frac{7{,}500{,}000}{v}$$
<p><b>Bowl?</b> $K'' = 3{,}750 + \frac{15{,}000{,}000}{v^3}$. This is positive for every $v > 0$. So one flat point is the best of all.</p>
<p><b>Flat point.</b> $K' = 3{,}750\,v - \frac{7{,}500{,}000}{v^2} = 0$. Multiply by $v^2$:</p>
$$3{,}750\,v^3 = 7{,}500{,}000 \quad\Rightarrow\quad v^3 = 2000 \quad\Rightarrow\quad v^* = \sqrt[3]{2000} = ${fmt(VS, 1)} \text{ knots}$$
<p>The trip then costs ${fmt(KS)} dollars. At the 18 knots of today it costs ${fmt(TRIP(18))}. The difference is ${fmt(TRIP(18) - KS)} dollars per trip, ${pc(1 - KS / TRIP(18))} of the cost.</p>
<p>Now with letters. Let the ship burn $k v^3$ tons a day at the price $f$, and cost $c$ a day. The trip has $D$ miles, so it takes $\frac{D}{24v}$ days:</p>
$$K(v) = \frac{D}{24}\Big(f k\,v^2 + \frac{c}{v}\Big) \qquad K' = 0 \;\Rightarrow\; v^* = \sqrt[3]{\frac{c}{2fk}}$$
<p>Look at what is missing: the distance $D$. It stands in front of everything, and a factor in front never moves the best point. A short trip and a long trip have the same best speed. You could have calculated for years with different routes before you noticed this. The formula says it at once.</p>
<p>Ronen published this trade-off in 1982, when oil had become expensive. {{ro1}} Since then, "slow steaming" has been a normal word in shipping.</p>
<div data-ask="7"></div>` },
  { id: 'balance', lens: 'math', title: 'The balance at the best point', html: R`
<p>How large are the two parts at the best speed? Fuel: ${fmt(1875 * VS * VS)}. Ship: ${fmt(7.5e6 / VS)}. The second one is exactly twice the first. This is not by chance.</p>
<p>Take any cost with one rising and one falling part, $K(x) = a\,x^m + b\,x^{-n}$. Set the slope to 0 and multiply by $x$:</p>
$$m \cdot a x^m - n \cdot b x^{-n} = 0 \qquad\Longleftrightarrow\qquad \boxed{\;m \cdot (\text{rising part}) = n \cdot (\text{falling part})\;}$$
<div data-fig="ship"></div>
<p>For the ship, $m = 2$ and $n = 1$. So the fuel should be one third of the cost, and the ship two thirds. For an order size in S5, $m = 1$ and $n = 1$. There, both parts are equal.</p>
<p>This gives you a test that needs no formula and no optimization. Ask the accountant for two numbers from last year: fuel and the daily cost of the ships. If fuel is far more than a third, the ships sail too fast. If it is far less, they sail too slowly. A good theory should end in a question that you can ask an accountant.</p>
<div data-ask="8"></div>` },
  { id: 'react', lens: 'sc', title: 'What if the oil price doubles?', html: R`
<p>Write the best speed as a power: $v^* = \Big(\frac{c}{2k}\Big)^{1/3} f^{-1/3}$. From T7 you know that a power is an elasticity. So 1% more for fuel means about 0.33% less speed. If the price doubles, the speed falls by the factor $2^{-1/3} = 0.79$, from ${fmt(VS, 1)} to ${fmt(VS * .5 ** (1 / 3), 1)} knots. A large shock in the input becomes a small change in the decision.</p>
<p>The other direction is interesting too. What makes a ship sail <b>faster</b>? A higher cost per day. The cargo belongs to somebody, and he waits. In S4 you learned that stock on a ship costs money. Containers for 100 million dollars, at 10% a year, cost</p>
$$\frac{100{,}000{,}000 \cdot 0.10}{365} \approx 27{,}400 \text{ dollars a day}$$
<p>This is almost as much as the ship. With both, $c = 57{,}400$ and the best speed is $${fmt(Math.cbrt(2000 * 57400 / 30000), 1)}$ knots. So who is right, the owner of the ship with ${fmt(VS, 1)}, or the owner of the goods with ${fmt(Math.cbrt(2000 * 57400 / 30000), 1)}? Both, for their own costs. <b>The best point depends on whose costs you count.</b> When two companies share a chain, one of them usually decides, and the other one pays. You will meet this again in S9.</p>
<div data-ask="9"></div>` },
  { id: 'cubic', lens: 'math', title: 'How much do you trust the cube?', html: R`
<p>Everything above rests on $v^3$. In T7 you read that real tankers follow this law only near the speed for which they were built. Below it, they react much less. {{adl}} So test the assumption. Let the fuel per day be $k v^\beta$, and choose $k$ so that every version burns the same amount at 18 knots, where we have measured. Then the best speed is</p>
$$v^* = 18 \cdot \left(\frac{c}{(\beta - 1) \cdot \text{fuel cost per day at 18 knots}}\right)^{1/\beta}$$
${tab(['Power $\\beta$', 'Best speed', 'Saving against 18 knots, per trip'], [3, 2.5, 2.2, 2].map(b => { const F = 600 * .0125 * 5832, v = 18 * (30000 / (b - 1) / F) ** (1 / b), K = x => 250 / x * (F * (x / 18) ** b + 30000); return [fmt(b, 1), fmt(v, 1) + ' knots', fmt(K(18) - K(v)) + ' dollars']; }))}
<p>All versions agree on the direction: 18 knots is too fast. They disagree on how far to go, and strongly on how much money it brings. With the power 2, the saving is only a third of what the cube promises.</p>
<p>This is the normal situation of an analyst. You have measured in one place, and the best point lies in another place. The formula builds a bridge between them, and the bridge is an assumption. So do not jump to ${fmt(VS, 1)} knots. Go to 16, measure, and calculate again. <b>Each step in the right direction also brings new data.</b></p>
<div data-ask="10"></div>` },
  { id: 'drill3', lens: 'math', title: 'Practice: derive the best point', html: R`<div data-drills="9-14"></div>` },
  /* ================= Part 4 ================= */
  { id: 'juice', lens: 'data', title: 'Twelve prices of one juice', html: R`
<p>In S3 you saw orange juice at the supermarket chain Dominick's in Chicago. {{dff}} Now we look at another carton: the juice with the store's own name, 64 ounces. For its own brand, the store decides the price alone. We leave out all weeks with an advertisement or a special deal, and all prices that were used in fewer than 150 store weeks. What is left are ${fmt(sum(OJ.map(r => r[1])))} store weeks in 83 stores with twelve prices.</p>
<div data-fig="juice"></div>
<p>Large stores sell more at every price. If the large stores had more of the low prices, we would mix up the two effects. So each store was first compared with its own average. The numbers in the chart are for a store of normal size.</p>
<p>The store pays about ${fmt(OC, 2)} dollars for a carton. (This is the average over all weeks, from the profit that the store itself has written down.) Which price is the best one? Before you use a formula, look at the profit $(p - ${fmt(OC, 2)}) \cdot q$ for each price that was really used:</p>
${tab(['Price', 'Store weeks', 'Cartons', 'Profit per store and week'], OJ.map(([p, n, q]) => [fmt(p, 2), fmt(n), q, fmt((p - OC) * q)]))}
<p>The profit jumps up and down: 53, 50, 74, 66, 58, 70. Each number is an average of a few hundred weeks, and still full of noise. If you choose the largest one, 1.69, you probably choose a lucky number. A curve through all points uses the whole information. It lets the neighbors help each other.</p>
<div data-ask="11"></div>` },
  { id: 'markup', lens: 'math', title: 'The markup rule, for every curve', html: R`
<p>In T2 we proved the rule for the best margin, but only for a line. Now we can pay this debt. Let $q(p)$ be <b>any</b> smooth demand curve that falls. The profit is $G(p) = (p - c)\,q(p)$. The product rule gives</p>
$$G'(p) = q(p) + (p - c)\,q'(p) = 0 \qquad\Rightarrow\qquad p - c = -\frac{q(p)}{q'(p)}$$
<p>Divide by $p$. On the right, $\frac{q}{p\,q'}$ is one divided by the elasticity:</p>
$$\boxed{\;\frac{p^* - c}{p^*} = \frac{1}{|\varepsilon(p^*)|}\;} \qquad\blacksquare$$
<p>No line, no power, nothing special was needed. The middle form is useful too: <b>your profit per piece should be $\frac{q}{|q'|}$</b>, the number of customers divided by the number that you lose per 1 of price.</p>
<p>Three curves are used most often, and for each one the rule becomes very simple:</p>
${tab(['Demand', '$q/|q\'|$', 'Best price', 'In words'], [['Line, $a - bp$', '$\\frac{a}{b} - p$', '$\\frac{1}{2}\\big(c + \\frac{a}{b}\\big)$', 'halfway between the cost and the price at which nobody buys'], ['Exponential, $A e^{-kp}$', '$\\frac{1}{k}$', '$c + \\frac{1}{k}$', 'the cost plus a fixed amount'], ['Power, $A p^{-\\varepsilon}$', '$\\frac{p}{\\varepsilon}$', '$c \\cdot \\frac{\\varepsilon}{\\varepsilon - 1}$', 'the cost times a fixed factor']])}
<p>Many shops use a rule such as "cost plus 40%". Now you know when this is right: when the elasticity is the same at every price, and exactly −3.5. Nobody in the shop has ever checked this.</p>
<div data-ask="12"></div><div data-ask="13"></div>` },
  { id: 'curves', lens: 'data', title: 'Three curves, one answer', html: R`
<p>Let the computer put each of the three curves through the twelve points. A price that was used in more weeks gets more weight. (How a computer finds the closest line is the subject of K1. For the power and the exponential curve, it puts a line through the logarithms, as in T2.)</p>
<div data-fig="models"></div>
${tab(['Curve', 'What the computer finds', 'Best price'], [['Line', `$q = ${plain(LI[0])} ${sg(LI[1])}\\,p$`, `<b>${fmt(CURVES.line[2], 2)}</b>`], ['Exponential', `$q = ${T(Math.exp(EX[0]))}\\,e^{${plain(EX[1], 2)}\\,p}$`, `<b>${fmt(CURVES.exp[2], 2)}</b>`], ['Power', `$q = ${plain(Math.exp(PW[0]))}\\,p^{${plain(PW[1], 2)}}$`, `<b>${fmt(CURVES.power[2], 2)}</b>`]])}
<p>The three curves are very different at the edges. At a price of 3, the line says "nobody", and the power curve says "27 cartons". But the best price lies in the middle, where there are data, and there they agree: between ${fmt(CURVES.line[2], 2)} and ${fmt(CURVES.power[2], 2)} dollars. In T2 you had two points, and the choice of the curve moved the best price from 37 to 48. With twelve points around the best price, this choice hardly matters any more. <b>Good data in the right place are worth more than the right formula.</b></p>
<p>What did the store do? Its most frequent price was 1.58, in ${fmt(1109)} of ${fmt(sum(OJ.map(r => r[1])))} store weeks. By the exponential curve, 1.58 brings ${fmt((1.58 - OC) * CURVES.exp[1](1.58))} dollars per store and week, and ${fmt(CURVES.exp[2], 2)} brings ${fmt((CURVES.exp[2] - OC) * CURVES.exp[1](CURVES.exp[2]))}. That is ${pc((CURVES.exp[2] - OC) * CURVES.exp[1](CURVES.exp[2]) / ((1.58 - OC) * CURVES.exp[1](1.58)) - 1)} more, with ${pc(1 - CURVES.exp[1](CURVES.exp[2]) / CURVES.exp[1](1.58))} fewer cartons to carry.</p>
<div data-ask="14"></div>
<div data-run="0"></div>` },
  { id: 'honest', lens: 'sc', title: 'Would you change the price tomorrow?', html: R`
<p>The calculation is right. Is the recommendation right too? Go through the assumptions.</p>
<ul><li><b>The other juices.</b> Customers who do not buy the own brand at 1.94 may take Minute Maid. If this brings profit, the best price is even higher. In S3 you saw how strong this effect is.</li><li><b>The people who come because of cheap juice.</b> A low price for the own brand may be an advertisement for the whole store. Then the best price is lower. We cannot see this in the table.</li><li><b>Why did the price change?</b> The store did not throw a coin. Perhaps it raised the price when oranges were scarce and everybody's juice became expensive. Then customers had no cheaper place to go, and the reaction in our data is too weak. To know the true reaction, somebody must change the price for a test, in stores chosen by lot (T11, K8).</li><li><b>The cost.</b> ${fmt(OC, 2)} is an average. In weeks in which the store paid 1.05, another price would be best.</li></ul>
<p>So what do you say on Monday? Not "the best price is 1.94". Say: "Prices from 1.80 to 2.10 look better than 1.58. The profit is almost the same in this range. Let us test 1.89 in 20 stores for eight weeks." The calculation has done its work. It has turned a quarrel into a test.</p>
<div data-ask="15"></div>
<div data-essay="0"></div>` },
  { id: 'drill4', lens: 'math', title: 'Practice: best prices', html: R`<div data-drills="14-19"></div>` },
  /* ================= Part 5 ================= */
  { id: 'stuck', lens: 'math', title: 'An equation that nobody can solve', html: R`
<p>Real customers often behave like an S. As long as the price is low, almost everybody buys. Then comes a range in which many leave, and at a high price only a few stay. For example, with 1,000 people:</p>
$$q(p) = \frac{1000}{1 + e^{(p - 40)/5}}$$
<p>One piece costs 14. Use the markup rule. For this curve, $\frac{q}{|q'|} = 5\,\big(1 + e^{(40 - p)/5}\big)$. So the best price satisfies</p>
$$p = 14 + 5\,\big(1 + e^{(40 - p)/5}\big)$$
<p>Try to solve it for $p$. The unknown stands outside and in the exponent at the same time. No operation from T1 or T2 can bring both together. This is not your fault. Most real problems end like this: you know exactly which equation the best point must satisfy, and no formula gives you the number.</p>
<p>So let the computer search. We look for the zero of</p>
$$g(p) = p - 14 - 5\,\big(1 + e^{(40 - p)/5}\big)$$
<p>At 30 it is $-25.9$, at 40 it is $+16$. The function rises, so there is exactly one zero, somewhere between.</p>
<div data-ask="16"></div>` },
  { id: 'half', lens: 'tech', title: 'The safe way: cut the range in half', html: R`
<p>You play "guess my number", and the other person says only "higher" or "lower". The best first guess is the middle. Do the same here. At 35, $g = +2.4$, so the zero lies to the left. The new range is 30 to 35. Next is 32.5: $g = -8.9$, so go to the right.</p>
<div data-fig="bisect"></div>
<p>Each step cuts the range in half. Starting with a width of 10, after $n$ steps it is $\frac{10}{2^n}$. When is it below 0.01?</p>
$$\frac{10}{2^n} < 0.01 \quad\Leftrightarrow\quad 2^n > 1000 \quad\Leftrightarrow\quad n > \log_2 1000 = 9.97$$
<p>10 steps. For a range that is a thousand times larger, 10 more. This method is called [[bisection::Find the zero of a function by cutting a range in half again and again, and keeping the half in which the sign changes]]. It needs only two things: a function without jumps, and two points with different signs. It cannot fail. A good programmer uses it whenever speed does not matter.</p>
<p>For a best point, use it with the slope. Slope negative: the lowest point is farther to the right. Slope positive: farther to the left.</p>
<div data-ask="17"></div>
<div data-run="1"></div>` },
  { id: 'newton', lens: 'math', title: 'The fast way: follow the tangent', html: R`
<p>Bisection asks only for the sign. But you know more: the slope tells you <b>how far</b> the zero probably is. Replace the curve by its tangent, and go to the place where the tangent is 0:</p>
$$g(x) + g'(x)\,h = 0 \quad\Rightarrow\quad h = -\frac{g(x)}{g'(x)} \qquad\qquad \boxed{\;x_{\text{new}} = x - \frac{g(x)}{g'(x)}\;}$$
<p>This is [[Newton's method::Go to the zero of the tangent, and repeat. For a best point, the function g is the slope f']]. For our price, $g'(p) = 1 + e^{(40 - p)/5}$. Start at 30:</p>
${tab(['Step', 'Price', 'Still wrong by'], (() => { const o = [], g = p => p - 14 - 5 * (1 + Math.exp((40 - p) / 5)), d = p => 1 + Math.exp((40 - p) / 5); let x = 30; for (let i = 0; i < 6; i++) { const e = Math.abs(x - 34.38139594432561); o.push([i, fmt(x, 6), e > 1e-9 ? e > .001 ? fmt(e, 4) : e.toFixed(9).replace(/0+$/, '') : 'less than 0.000000001']); x -= g(x) / d(x); } return o; })())}
<p>Look at the last column. The number of correct digits roughly doubles with each step: 0.1, 0.001, 0.0000001. Bisection would need 30 steps for this. The reason is the bend term of T7. The tangent is wrong by about $\frac{1}{2}g''h^2$, so the new error is proportional to the <b>square</b> of the old one. For a smooth bowl, close to the lowest point, this is always so. {{bvu}}</p>
<p>When you search for a best point of $f$, you look for the zero of $f'$. Then the step is</p>
$$x_{\text{new}} = x - \frac{f'(x)}{f''(x)}$$
<p>There is a second way to see it: put the parabola with the same slope and the same bend at your place, and jump to its lowest point (T2). With many variables, this idea is the engine inside most modern solvers.</p>
<div data-ask="18"></div>` },
  { id: 'lost', lens: 'tech', title: 'When Newton gets lost', html: R`
<p>The fast method trusts the tangent. Far away from the goal, the tangent may point into the desert. Take the profit $G(p) = (p - 14)\,q(p)$ itself, and use $x - \frac{G'}{G''}$. Choose a start:</p>
<div data-fig="lost"></div>
<p>From 30 or 40 it needs four or five steps. From 46 it runs away to the right and never comes back. Why? At 46 the curve bends upward ($G'' > 0$). There the method believes that it stands in a bowl, and it searches for the <b>lowest</b> point. The profit falls to 0 far on the right, and there it goes.</p>
<p>So a professional program does three things: {{bvu}}</p>
<ul><li>It checks the sign of the bend. If it is wrong, it goes simply uphill, with a small step.</li><li>It checks each step. If the new point is not better than the old one, it takes only half of the step.</li><li>It keeps a safe range, and uses bisection if a step leaves it.</li></ul>
<p>If a program tells you "converged", it has found a flat point. Whether this is the best point, a small hill, or the bottom of a valley, it does not know. You know it, from Part 2. <b>First ask about the shape, then press the button.</b></p>
<div data-ask="19"></div>` },
  { id: 'drill5', lens: 'math', title: 'Practice: search steps', html: R`<div data-drills="19-23"></div>` },
  /* ================= Part 6 ================= */
  { id: 'loss', lens: 'math', title: 'A little wrong is almost right', html: R`
<p>You will never hit the best point exactly. The data are wrong, the captain has wind, the price must end in 9. How much does it cost? Use the prediction with the bend from T7, at the best point $x^*$. The slope there is 0, so the middle term disappears:</p>
$$f(x^* + h) \approx f(x^*) + \tfrac{1}{2}f''(x^*)\,h^2$$
<p>The loss grows with the <b>square</b> of the error. Half the error, a quarter of the loss. This is the reason for the flat valleys that you have seen since T2, and it is true for every smooth best point.</p>
<p>For the ship it becomes a beautiful rule. Let the speed be wrong by the share $\delta$, so $v = (1 + \delta)v^*$. At the best point, fuel is $\frac{1}{3}$ of the cost and the ship $\frac{2}{3}$. So</p>
$$\frac{K(v)}{K^*} = \frac{1}{3}(1 + \delta)^2 + \frac{2}{3} \cdot \frac{1}{1 + \delta} \approx \frac{1}{3}(1 + 2\delta + \delta^2) + \frac{2}{3}(1 - \delta + \delta^2) = 1 + \delta^2$$
${tab(['Speed wrong by', 'Exact extra cost', 'Rule $\\delta^2$'], [.05, .1, .2, .3, -.2].map(d => [(d < 0 ? '−' : '+') + pc(Math.abs(d)), pc((1 + d) ** 2 / 3 + 2 / 3 / (1 + d) - 1, 1), pc(d * d, 1)]))}
<p>If you sail 10% too fast, you lose 1%. So nobody should fight about half a knot. But 18 knots is 43% above ${fmt(VS, 1)}, and this costs ${pc(TRIP(18) / KS - 1)}.</p>
<div data-ask="20"></div>` },
  { id: 'price', lens: 'sc', title: 'When are better data worth their money?', html: R`
<p>Put the last two results together. A wrong input leads to a wrong decision, and this leads to a loss.</p>
<p>Suppose your price for fuel is wrong by 20%. The best speed depends on the price with the power $-\frac{1}{3}$, so your speed is wrong by about 7%. And the loss is $0.07^2 \approx 0.4\%$. An error of 20% in the data has become a loss of half a percent.</p>
<div class="key"><p>Error in the data → times the elasticity → error in the decision → squared → loss.</p></div>
<p>At each arrow the error becomes smaller. So for a smooth problem with a flat valley, it is not worth paying much for better data. Look for three cases in which this is <b>not</b> true:</p>
<ul><li><b>At a corner.</b> There the loss grows in proportion to the error, and not with its square. The order size for one season (S8) is such a case.</li><li><b>At a jump.</b> A truck that is one pallet too full costs a whole truck.</li><li><b>For a large error.</b> 43% squared is not small any more.</li></ul>
<p>This is a real skill. A beginner asks for better data every time. An expert first asks where the best point lies: on flat ground, at a corner, or next to a cliff.</p>
<div data-ask="21"></div>` },
  { id: 'envelope', lens: 'math', title: 'What is a cheaper ton of fuel worth?', html: R`
<p>A trader offers the shipping company a contract that lowers the fuel price $f$ by 1 dollar per ton. What is it worth per trip? The company would also change its speed a little. So must you optimize again?</p>
<p>No. Let $V(f)$ be the lowest cost for the fuel price $f$: $V(f) = K(v^*(f),\, f)$. The price acts in two ways: directly, and through the speed. By the chain rule</p>
$$V'(f) = \underbrace{(\text{slope of } K \text{ in } v)}_{= 0 \text{ at the best point}} \cdot\; v^{*\prime}(f) \;+\; (\text{slope of } K \text{ in } f)$$
<p>The first part is 0, because you stand on flat ground. <b>So for a small change you may act as if the decision stayed the same.</b> This is the [[envelope theorem::For a small change of a given number, the best result changes as if the decision stayed the same]]. The slope of $K$ in $f$ is simply the number of tons that you burn, $3.125 \cdot ${fmt(VS, 1)}^2 = ${fmt(3.125 * VS * VS)}$ tons. So one dollar less per ton is worth ${fmt(3.125 * VS * VS)} dollars per trip.</p>
<p>And for a large change? If fuel becomes 300 dollars more expensive, the old plan costs $${fmt(3.125 * VS * VS)} \cdot 300 = ${fmt(3.125 * VS * VS * 300)}$ more. If the ship slows down, it is less: ${fmt(KS * 1.5 ** (1 / 3) - KS)}. The difference, ${fmt(3.125 * VS * VS * 300 - KS * 1.5 ** (1 / 3) + KS)} dollars, is the value of being able to react.</p>
<p>You have already used this theorem without its name. The shadow price in R0 is the slope of the best result when a limit moves. And the rule "the loss is squared" is the same fact from another side.</p>
<div data-ask="22"></div>` },
  { id: 'drill6', lens: 'math', title: 'Practice: loss and value', html: R`<div data-drills="23-27"></div>` },
  /* ================= Part 7 ================= */
  { id: 'fleet', lens: 'sc', title: 'A ship leaves every Monday', html: R`
<p>One trip is a simple world. A shipping line promises more: a ship leaves the port <b>every week</b> on the same day. The round trip has 12,000 miles, and each ship also spends 4 days in ports.</p>
<p>With $n$ ships and one departure a week, each ship has exactly $7n$ days for one round. So $7n - 4$ days are left for sailing, and the speed is no longer free:</p>
$$v_n = \frac{12{,}000}{24\,(7n - 4)} = \frac{500}{7n - 4} \text{ knots}$$
<p>If the ships sail slower, you need more ships. The question "how fast?" has become "how many?". The cost per week: $n$ ships for 7 days at 30,000 dollars, plus the fuel of one round (because each week one ship finishes a round).</p>
<div data-fig="fleet"></div>
<p>The best number is ${[4, 5, 6, 7, 8].sort((a, b) => week(a) - week(b))[0]} ships at ${fmt(knots(6), 1)} knots. The best speed of a single trip, ${fmt(VS, 1)} knots, is not possible here. You would need 6.24 ships. Ronen showed in 2011 how to calculate this, and how much money lies between the usual speed and the best one. {{ro2}}</p>
<div data-ask="23"></div>` },
  { id: 'steps', lens: 'math', title: 'Slopes for whole numbers', html: R`
<p>There is no derivative for whole ships. Half a step does not exist. But the idea survives. Replace the slope by the difference to the next number:</p>
$$\Delta(n) = K(n + 1) - K(n)$$
${tab(['Ships', 'Speed', 'Ships per week', 'Fuel per week', 'Total', 'Difference to the next'], [4, 5, 6, 7, 8].map(n => [n, fmt(knots(n), 1), fmt(210 * n), fmt((week(n) - 210000 * n) / 1000), `<b>${fmt(week(n) / 1000)}</b>`, (week(n + 1) > week(n) ? '+' : '') + fmt((week(n + 1) - week(n)) / 1000)]))}
<p>(In thousand dollars.) The differences grow: from strongly negative to positive. That is the bowl again, now with whole numbers. So the rule is: <b>add one more, as long as it lowers the cost. Stop at the first difference that is positive.</b></p>
<p>Each additional ship costs 210,000 a week. What it saves in fuel becomes smaller and smaller: the first step saves 651, the next one 327, then 186. One more is right as long as it brings more than it costs. Economists call this marginal thinking, and you will use the same rule for spare parts, for shops and for staff.</p>
<p>The rule stops at the right place only because the differences grow all the time. If they went down, up and down again, there would be two valleys, and you would have to test all numbers.</p>
<div data-ask="24"></div>` },
  { id: 'oil', lens: 'sc', title: 'The plan jumps', html: R`
<p>How does the plan change with the price of fuel? Calculate it for each number of ships:</p>
${tab(['Fuel, dollars per ton', '5 ships', '6 ships', '7 ships', 'Best'], [300, 450, 600, 750, 900].map(f => { const a = [5, 6, 7].map(n => week(n, f)), m = Math.min(...a); return [f, ...a.map(x => x === m ? `<b>${fmt(x / 1000)}</b>` : fmt(x / 1000)), a.indexOf(m) + 5 + ' ships']; }))}
<p>For one trip the best speed moved smoothly with the oil price. Here nothing happens for a long time, and then the whole plan jumps from 6 to 7 ships. You saw the same in R0 with the two bags. Whole numbers make a plan stiff.</p>
<p>This has a consequence for the real world. A company cannot buy a ship for each change of the oil price. So it needs a range: "Between about 390 and 670 dollars, 6 ships are right. If the price stays above for half a year, we need number 7." This is far more useful for a manager than a new optimization every Monday.</p>
<div data-ask="25"></div>
<div data-run="2"></div>` },
  { id: 'decide', lens: 'sc', title: 'From the calculation to the decision', html: R`
<p>Look back at the lesson. The method had always the same five steps:</p>
<ol><li><b>Write the goal as a function</b> of the decision. Check the units.</li><li><b>Ask about the shape.</b> One bowl, or several valleys? Ends, corners, jumps?</li><li><b>Find the candidates.</b> A formula if possible, a search if not.</li><li><b>Ask how flat it is.</b> What does an error of 10% cost?</li><li><b>Ask what is missing</b> in the function, and who pays for it.</li></ol>
<p>Beginners love step 3. In a company, the steps 1, 4 and 5 decide whether anybody will use your result.</p>
<p>What is missing in our ship? Slower ships bring the goods later. In the plan with 6 ships, a container is about ${fmt((sail(6) - sail(5)) / 2, 1)} days longer at sea than with 5. The customers pay for this with more stock on the way (S4). A storm, a full port, a strike: with a calm speed there is a reserve, because the ship can go faster when it is late. At 18 knots, there is none. And slower ships burn less fuel, which is good for the climate, although less than the cube promises.</p>
<div data-essay="1"></div>` },
  { id: 'drill7', lens: 'math', title: 'Practice: whole numbers and plans', html: R`<div data-drills="27-31"></div>` }],
  asks: [
    { q: '$f(x) = x^2 - 8x + 30$. At which $x$ is it flat?', num: 4, tol: .01, hint: '$2x - 8 = 0$', why: '$x = 4$. The value there is $16 - 32 + 30 = 14$.' },
    { q: 'For $f(x) = x^3 - 3x^2$ the slope is $3x^2 - 6x = 3x(x - 2)$. Which points are candidates?', opts: [['0 and 2', 'Both make the slope 0. At 0 there is a small hill, at 2 a valley.'], ['Only 2', 'A product is 0 if one factor is 0. $x = 0$ works too.'], ['0 and 3', 'At 3 the value is 0, but the slope is 9.']] },
    { q: 'The profit is a hill with its top at the price 37. By law the price may be at most 32. What is the best allowed price?', num: 32, tol: .01, hint: 'On which side of the hill are you?', why: 'Up to 37 the profit rises. So go as far as you may: 32. The slope there is not 0.' },
    { q: 'You minimize a smooth cost for order sizes from 100 to 800. The slope is 0 only at 350. Which values must you compare?', opts: [['100, 350 and 800', 'The flat point and both ends.'], ['Only 350', 'It could be a highest point. Without the shape you cannot know.'], ['All 701 values', 'It works, but three are enough.']] },
    { q: 'At a flat point, $f\'\' = -3$. What is this point?', opts: [['A highest point of its neighborhood', 'The slope falls from plus to minus.'], ['A lowest point', 'This needs a positive second derivative.'], ['It cannot be decided', 'Only if the second derivative is 0.']] },
    { q: 'A cost function bends upward everywhere, and it is flat at $Q = 420$. What do you know?', opts: [['No order size is cheaper than 420', 'The tangent at 420 is flat, and the graph never lies below it.'], ['420 is the best in its neighborhood, but there may be a better one far away', 'This is true for functions with several valleys. A convex function has only one.'], ['You must also compare the ends', 'Not needed for a convex function with a flat point in the range.']] },
    { q: 'Which cost is not convex in the number of pallets?', opts: [['300 per truck, 20 pallets fit into one truck', 'A staircase. Between two steps it is flat, then it jumps.'], ['12 per pallet', 'A line is convex.'], ['10 per pallet up to 100, and 14 for each one above', 'The slope grows at the corner, so it is convex.']] },
    { q: 'The trip becomes twice as long. What happens to the best speed?', opts: [['Nothing', 'The distance is a factor in front of both costs.'], ['It doubles', 'Then the fuel would explode.'], ['It falls, because more fuel is needed', 'More days are needed too, in the same proportion.']] },
    { q: 'A cost has the form $a\\,x + \\frac{b}{x^2}$. At the best point the rising part is 600. How large is the falling part?', num: 300, tol: .5, hint: '$m = 1$ and $n = 2$.', why: '$1 \\cdot 600 = 2 \\cdot (\\text{falling part})$, so 300.' },
    { q: 'The best speed is proportional to $c^{1/3}$. The cost of the ship per day rises by 9%. By about how many percent does the best speed rise?', num: 3, tol: .15, hint: 'The power is the elasticity.', why: '$\\frac{1}{3} \\cdot 9\\% = 3\\%$.' },
    { q: 'You measured fuel only between 17 and 19 knots. The formula says that 12.6 knots is best. What do you do?', opts: [['Go a part of the way, measure there, and calculate again', 'The direction is certain, the distance is not.'], ['Sail at 12.6 knots from tomorrow on', 'You have no data within 4 knots of this speed.'], ['Stay at 18, because the formula is not proved', 'All versions say that slower is cheaper.']] },
    { q: 'Why do we not simply take the price with the highest profit in the table?', opts: [['Its number contains luck, and the highest one probably contains good luck', 'You know this from T4: the winner of many noisy numbers looks better than it is.'], ['Because 1.69 is an unusual price', 'It is as usual as the others.'], ['Because the table is wrong', 'It is right. It is only noisy.']] },
    { q: 'The cost is 60 and the elasticity is −4 at every price. What is the best price?', num: 80, tol: .05, hint: '$c \\cdot \\frac{\\varepsilon}{\\varepsilon - 1}$ with $\\varepsilon = 4$.', why: '$60 \\cdot \\frac{4}{3} = 80$. Test: the margin is $\\frac{20}{80} = 25\\% = \\frac{1}{4}$.' },
    { q: 'At today\'s price a shop has 200 customers a week, and one more in price loses 8 of them. The profit per piece is 15. What should the shop do?', opts: [['Raise the price', '$q/|q\'| = 25$, and the profit per piece is only 15.'], ['Lower the price', 'This would be right for a profit per piece above 25.'], ['Nothing', 'At the best price both numbers are equal.']] },
    { q: 'The three curves give almost the same best price for the juice. Why?', opts: [['The best price lies in the middle of the prices that were tried', 'There, all curves must follow the same points.'], ['Because all demand curves are equal', 'At a price of 3 they differ strongly.'], ['Because the cost is the same', 'It is, but in T2 it was also the same, and the results were 37 and 48.']] },
    { q: 'The price was raised mostly in weeks in which all shops in the city were expensive. What does this do to our elasticity?', opts: [['The customers look less sensitive than they are', 'They stayed because everybody was expensive. If only our shop raises its price, more of them will leave.'], ['They look more sensitive', 'It would be so if the others were cheap at that time.'], ['Nothing, because we have 4,341 weeks', 'More data of the same kind repeat the same mistake (D4).']] },
    { q: 'Why can the equation $p = 14 + 5(1 + e^{(40-p)/5})$ have only one solution?', opts: [['The left side rises and the right side falls', 'Two such curves can cross only once.'], ['Because it is an equation', '$x^2 = 4$ has two solutions.'], ['Because the computer finds only one', 'A computer may miss others.']] },
    { q: 'The zero lies between 0 and 64. How many halvings do you need until the range is 1 wide?', num: 6, tol: .01, hint: '$64 = 2^?$', why: '$2^6 = 64$.' },
    { q: 'You search the lowest point of a function. At your place $f\' = 12$ and $f\'\' = 4$. You stand at $x = 10$. Where does Newton\'s method go?', num: 7, tol: .01, hint: '$x - \\frac{f\'}{f\'\'}$', why: '$10 - 3 = 7$. The slope is positive, so the lowest point is to the left.' },
    { q: 'You search a <b>highest</b> point with Newton\'s method, and at your place $f\'\' > 0$. What happens?', opts: [['The step goes in the wrong direction', 'The method sees a bowl and looks for its bottom.'], ['It needs only more steps', 'It moves away from the top.'], ['Nothing special', 'The sign of the bend decides what the method looks for.']] },
    { q: 'Near its best point, a cost rises by 2% if the decision is wrong by 10%. By about how many percent does it rise if the decision is wrong by 5%?', num: .5, tol: .02, hint: 'Half the error, a quarter of the loss.', why: '$2\\% / 4 = 0.5\\%$.' },
    { q: 'For which decision do better data help most?', opts: [['The number of newspapers for tomorrow, with a corner at the true demand', 'The loss grows in proportion to the error.'], ['The speed of a ship', 'The valley is flat. 10% wrong costs 1%.'], ['The size of a regular order', 'Also a flat valley, as you will see in S5.']] },
    { q: 'A company buys 5,000 tons of steel a year, and all its plans are optimal. The price falls by 2 per ton. About how much does it save?', num: 10000, tol: 10, hint: 'Act as if the plan stayed the same.', why: '$5000 \\cdot 2 = 10{,}000$. The change of the plan adds almost nothing.' },
    { q: 'With 6 ships there are 38 days for sailing. How many days are there with 7 ships?', num: 45, tol: .01, hint: '$7n - 4$', why: '$49 - 4 = 45$.' },
    { q: 'One more driver costs 500 a week. Driver number 5 saves 900, number 6 saves 620, number 7 saves 410. How many drivers should you have?', num: 6, tol: .01, hint: 'One more, as long as it brings more than it costs.', why: 'Number 6 brings $620 > 500$. Number 7 brings only 410.' },
    { q: 'The best plan stays the same between 390 and 670 dollars for fuel. Today the price is 600, and it falls to 520. What do you do?', opts: [['Keep the 6 ships', 'The decision does not change. Only the cost becomes lower.'], ['Sell one ship', 'Only below about 390.'], ['Optimize again every week', 'The range has already answered the question.']] }],
  essays: [
    { q: 'Write to the category manager of the supermarket, 100 to 160 words. The own-brand juice usually costs 1.58. The calculation says that prices from 1.80 to 2.10 bring almost a fifth more profit from this product. What do you propose, and what do you not know?', min: 45, answer: R`<p>Dear Mr. Miller,</p><p>I propose to test a price of 1.89 for our own orange juice in 20 stores for eight weeks. In the other stores the price stays at 1.58.</p><p>In the data of more than 4,000 store weeks, prices between 1.80 and 2.10 brought almost a fifth more profit from this carton than 1.58, although we sold about a third fewer cartons. Within this range the profit hardly changes, so 1.89 is a safe choice.</p><p>Two things the data cannot tell me. Do some customers come to us because this juice is so cheap? Then we may lose sales of other products. And did we raise the price in the past when all other shops did the same? Then customers may react more strongly now.</p><p>This is why I ask for a test and not for a new price everywhere. We should choose the 20 stores by lot, and compare the profit of the whole store, not only of the juice.</p>`, points: ['The first sentence says what to do.', 'You named a range, and said that the profit is flat inside it.', 'You named the loss in cartons too.', 'You named at least two things that the data do not show.', 'You proposed a test with a comparison group.', 'You measure the profit of the whole store.'] },
    { q: 'Write to the director of the shipping line, 110 to 170 words. Today the weekly service runs with 5 ships at 16.1 knots and costs about 2.03 million dollars a week. With 6 ships at 13.2 knots it would cost 1.91 million (fuel at 600). Use the five steps.', min: 50, answer: R`<p>Dear Ms. Tran,</p><p>I recommend a sixth ship for the Monday service. The ships would then sail at 13.2 knots and not at 16.1. This lowers the cost by about 120,000 dollars a week, or 6%.</p><p>The additional ship costs 210,000 a week, and the slower speed saves 327,000 for fuel. A seventh ship would not pay: it saves only 186,000.</p><p>The result is stable. As long as fuel costs between about 390 and 670 dollars a ton, 6 ships are the best number.</p><p>Three points are not in my calculation. The goods will be about 3.5 days longer at sea in each direction, and some customers will not like this. Our fuel formula promises a lot at low speed, so the true saving may be smaller. On the other hand, a slow ship can catch up after a storm.</p><p>I suggest that we rent a sixth ship for six months, measure the fuel, and ask our ten largest customers. Then we decide.</p>`, points: ['The first sentence contains the recommendation.', 'You compared one more ship with what it saves.', 'You gave the range of the fuel price in which the plan is right.', 'You named what the customers lose.', 'You said that the fuel formula is uncertain.', 'You proposed a step that can be taken back.'] }],
  runs: [
    { task: 'Find the best price for the juice with the exponential curve $q = A\\,e^{-kp}$. The logarithm of the cartons is a line in the price. <code>np.polyfit</code> finds its slope. Complete the two lines at the end: $k$ is the slope without its sign, and the best price is the cost plus $\\frac{1}{k}$.', start: R`import numpy as np

price = np.array([0.99, 1.58, 1.59, 1.69, 1.79, 1.89, 1.99, 2.09, 2.19, 2.29, 2.49, 2.69])
weeks = np.array([152, 1109, 260, 231, 283, 419, 431, 217, 400, 173, 241, 425])
cartons = np.array([363, 132, 122, 146, 108, 82, 87, 62, 54, 40, 36, 40])
cost = 1.18

# a line through (price, ln cartons). More weeks, more weight
slope, start = np.polyfit(price, np.log(cartons), 1, w=np.sqrt(weeks))

k = 
best = 

print("k =", round(k, 3))
print("best price:", round(best, 2))
for p in [1.58, best, 2.30]:
    print(round(p, 2), "brings", round((p - cost) * np.exp(start + slope * p), 1))`, check: R`
assert abs(k - 1.3089) < 0.001, "k is positive: the slope without its sign."
assert abs(best - 1.944) < 0.001, "The rule for the exponential curve: cost plus 1/k."`, hint: '<code>k = -slope</code> and <code>best = cost + 1 / k</code>', answer: R`import numpy as np

price = np.array([0.99, 1.58, 1.59, 1.69, 1.79, 1.89, 1.99, 2.09, 2.19, 2.29, 2.49, 2.69])
weeks = np.array([152, 1109, 260, 231, 283, 419, 431, 217, 400, 173, 241, 425])
cartons = np.array([363, 132, 122, 146, 108, 82, 87, 62, 54, 40, 36, 40])
cost = 1.18

# a line through (price, ln cartons). More weeks, more weight
slope, start = np.polyfit(price, np.log(cartons), 1, w=np.sqrt(weeks))

k = -slope
best = cost + 1 / k

print("k =", round(k, 3))
print("best price:", round(best, 2))
for p in [1.58, best, 2.30]:
    print(round(p, 2), "brings", round((p - cost) * np.exp(start + slope * p), 1))`, done: 'The best price is 1.94. Leave out the first price, 0.99, and run it again: the best price hardly moves. This is a good sign.' },
    { task: 'Write a bisection that works for every function. It gets a slope, and a range in which the slope changes from minus to plus. Complete the condition: which half contains the zero?', start: R`def bisect(slope, low, high, close=0.001):
    steps = 0
    while high - low > close:
        middle = (low + high) / 2
        if :
            low = middle        # the zero is in the right half
        else:
            high = middle       # the zero is in the left half
        steps += 1
    return (low + high) / 2, steps

def ship(v):                    # slope of the cost of a trip
    return 3750 * v - 7_500_000 / v ** 2

speed, steps = bisect(ship, 5, 25)
print("best speed:", round(speed, 2), "after", steps, "steps")`, check: R`
assert abs(speed - 12.599) < 0.01, "The best speed is about 12.6. If the slope is negative in the middle, the lowest point is to the right."
assert abs(bisect(lambda x: 2 * x - 8, 0, 100)[0] - 4) < 0.01, "It should work for other functions too."`, hint: '<code>slope(middle) < 0</code>', answer: R`def bisect(slope, low, high, close=0.001):
    steps = 0
    while high - low > close:
        middle = (low + high) / 2
        if slope(middle) < 0:
            low = middle        # the zero is in the right half
        else:
            high = middle       # the zero is in the left half
        steps += 1
    return (low + high) / 2, steps

def ship(v):                    # slope of the cost of a trip
    return 3750 * v - 7_500_000 / v ** 2

speed, steps = bisect(ship, 5, 25)
print("best speed:", round(speed, 2), "after", steps, "steps")`, done: 'A function can be an input of another function. So these ten lines solve every problem of this kind. Change the cost per day from 30,000 to 57,400 (then 7,500,000 becomes 14,350,000) and see how the speed changes.' },
    { task: 'Which number of ships is best at each fuel price? Complete the cost per week: the ships (7 days at 30,000 dollars each) plus the fuel of one round.', start: R`def week_cost(ships, fuel_price):
    days = 7 * ships - 4                  # days at sea
    speed = 12_000 / (24 * days)
    tons = 0.0125 * speed ** 3 * days     # one round
    return 

before = None
for fuel_price in range(200, 1101, 50):
    costs = {n: week_cost(n, fuel_price) for n in range(3, 12)}
    best = min(costs, key=costs.get)      # the number with the lowest cost
    mark = "  <- new plan" if before is not None and best != before else ""
    print(fuel_price, best, "ships", round(costs[best] / 1000), mark)
    before = best`, check: R`
assert abs(week_cost(6, 600) - 1909150) < 500, "6 ships at 600 dollars cost about 1,909 thousand a week."
assert abs(week_cost(5, 300) - 1537800) < 500, "Use the fuel price that the function gets."`, hint: '<code>ships * 7 * 30_000 + tons * fuel_price</code>', answer: R`def week_cost(ships, fuel_price):
    days = 7 * ships - 4                  # days at sea
    speed = 12_000 / (24 * days)
    tons = 0.0125 * speed ** 3 * days     # one round
    return ships * 7 * 30_000 + tons * fuel_price

before = None
for fuel_price in range(200, 1101, 50):
    costs = {n: week_cost(n, fuel_price) for n in range(3, 12)}
    best = min(costs, key=costs.get)      # the number with the lowest cost
    mark = "  <- new plan" if before is not None and best != before else ""
    print(fuel_price, best, "ships", round(costs[best] / 1000), mark)
    before = best`, done: 'The price of fuel changes in 19 steps, and the plan changes only three times. Such a table is a good page for a manager.' }],
  drills: [
    /* Part 1: 0-4 */
    { s: 'Where is it flat?', make: r => { const a = r.int(1, 6), x = r.int(2, 15), b = 2 * a * x, c = r.int(10, 90); return { q: `$f(x) = ${a === 1 ? '' : a}x^2 - ${b}x + ${c}$. At which $x$ is the slope 0?`, num: x, tol: .01, hint: 'Slope, set it to 0, solve.', steps: [`$${2 * a}x - ${b} = 0$`, `$x = ${x}$`] }; } },
    { s: 'The best value', make: r => { const a = r.int(1, 5), x = r.int(2, 12), c = r.int(0, 40); return { q: `The profit is $${2 * a * x}x - ${a === 1 ? '' : a}x^2 - ${c}$. How large is the highest profit?`, num: a * x * x - c, tol: .01, hint: 'First the flat point, then put it into the profit.', steps: [`$${2 * a * x} - ${2 * a}x = 0$, so $x = ${x}$`, `$${2 * a * x * x} - ${a * x * x} - ${c} = ${a * x * x - c}$`] }; } },
    { s: 'With a limit', make: r => { const a = r.int(1, 4), x = r.int(5, 20), m = x + r.int(-4, 4); return { q: `The profit is $${2 * a * x}x - ${a === 1 ? '' : a}x^2$. By rule, $x$ may be at most ${m}. What is the best $x$?`, num: Math.min(x, m), tol: .01, hint: 'Find the top, then compare it with the limit.', steps: [`Top: $${2 * a * x} - ${2 * a}x = 0$, so $x = ${x}$`, m < x ? `The top is not allowed. Up to ${m} the profit rises, so take ${m}.` : `This is allowed, so take ${x}.`] }; } },
    { s: 'Two flat points', make: r => { const u = r.int(1, 5), w = u + 2 * r.int(1, 4), s = 3 * (u + w) / 2; return { q: `$f(x) = x^3 - ${s}x^2 + ${3 * u * w}x$. Its slope is $3x^2 - ${2 * s}x + ${3 * u * w}$. It is 0 at two places. What is the larger one?`, num: w, tol: .01, hint: 'Divide by 3 and find two numbers with this sum and this product.', steps: [`$x^2 - ${u + w}x + ${u * w} = 0$`, `$(x - ${u})(x - ${w}) = 0$, so ${u} and ${w}`] }; } },
    { s: 'Compare the candidates', make: r => { const a = r.int(2, 9) * 10, b = r.int(1, 9), u = r.int(5, 30), v = [a + u, a, a + (u + r.int(4, 20)) % 30 + 1], w = v.map((x, i) => i === 1 ? x + (b > 6 ? 40 : 0) : x), m = Math.min(...w), pts = [100, 250, 600]; return { q: `A cost may be calculated for order sizes from 100 to 600. The slope is 0 only at 250. The cost is ${w[0]} at 100, ${w[1]} at 250, and ${w[2]} at 600. Which order size is best?`, num: pts[w.indexOf(m)], tol: .01, hint: 'A flat point can also be a highest point.', steps: [`The smallest of ${w.join(', ')} is ${m}, at the order size ${pts[w.indexOf(m)]}`, w[1] === m ? 'The flat point is a lowest point.' : 'Here the flat point is the top of a hill.'] }; } },
    /* Part 2: 5-8 */
    { s: 'The bend of an order cost', make: r => { const x = r.pick([10, 20, 50]), A = r.int(1, 9) * x ** 3 / 10, h = r.int(1, 9); return { q: `$K(Q) = \\frac{${plain(A)}}{Q} + ${h}Q$. What is $K''(${x})$?`, num: 2 * A / x ** 3, tol: .005, hint: '$\\left(\\frac{1}{Q}\\right)\'\' = \\frac{2}{Q^3}$', steps: [`$K'' = \\frac{${plain(2 * A)}}{Q^3}$`, `$\\frac{${plain(2 * A)}}{${plain(x ** 3)}} = ${plain(2 * A / x ** 3, 1)}$. Positive: a bowl.`] }; } },
    { s: 'Bowl or hill?', make: r => { const a = r.int(1, 4), b = -r.int(1, 9), x = r.int(1, 5); return { q: `$f(x) = ${a === 1 ? '' : a}x^3 ${sg(b)}x^2$. What is $f''(${x})$? (Positive means that it bends upward there.)`, num: 6 * a * x + 2 * b, tol: .01, hint: 'Take the slope twice.', steps: [`$f'' = ${6 * a}x ${sg(2 * b)}$`, `At ${x}: ${plain(6 * a * x + 2 * b)}. ${6 * a * x + 2 * b > 0 ? 'Upward.' : 6 * a * x + 2 * b < 0 ? 'Downward.' : 'Exactly between.'}`] }; } },
    { s: 'The tangent is a floor', make: r => { const f = r.int(20, 60) * 10, d = r.int(-9, 9) || 4, h = r.int(2, 9) * 5; return { q: `A convex cost is ${f} at $x = 50$, and its slope there is ${plain(d)}. What is the lowest value that it could have at $x = ${50 + h}$?`, num: f + d * h, tol: .01, hint: 'A convex function never lies below its tangent.', steps: [`$${f} ${sg(d)} \\cdot ${h} = ${f + d * h}$`] }; } },
    { s: 'Sum of two bends', make: r => { const a = r.int(2, 9), b = r.int(2, 9) * 2; return { q: `$f'' = ${a}$ and $g'' = ${b}$ at one point. What is the second derivative of $f + \\frac{1}{2}g$ there?`, num: a + b / 2, tol: .01, hint: 'Sums and factors pass through the derivative.', steps: [`$${a} + ${b / 2} = ${a + b / 2}$`] }; } },
    /* Part 3: 9-13 */
    { s: 'Best speed', make: r => { const v = r.pick([10, 12, 15, 20]), a = r.int(3, 20) * 100, B = 2 * a * v ** 3; return { q: `A trip costs $${a}v^2 + \\frac{${plain(B)}}{v}$. What is the best speed?`, num: v, tol: .05, hint: 'Slope = 0, then multiply by $v^2$.', steps: [`$${2 * a}v = \\frac{${plain(B)}}{v^2}$`, `$v^3 = ${plain(v ** 3)}$, so $v = ${v}$`] }; } },
    { s: 'The balance', make: r => { const m = r.int(1, 3), n = r.int(1, 2), F = r.int(2, 20) * 60 * n; return { q: `A cost is $a\\,x^{${m}} + b\\,x^{-${n}}$. At the best point the rising part is ${F}. How large is the falling part?`, num: m * F / n, tol: .1, hint: '$m$ times the rising part = $n$ times the falling part.', steps: [`$${m} \\cdot ${F} = ${n} \\cdot (\\text{falling})$`, `$${plain(m * F / n)}$`] }; } },
    { s: 'Order size by the slope', make: r => { const Q = r.int(4, 40) * 10, h = r.pick([.5, 1, 2, 3]), A = h * Q * Q; return { q: `The yearly cost of an order size is $\\frac{${plain(A)}}{Q} + ${h === 1 ? '' : h}Q$. Which $Q$ is best?`, num: Q, tol: .1, hint: '$\\frac{A}{Q^2} = h$', steps: [`$Q^2 = ${plain(A)} / ${h} = ${plain(Q * Q)}$`, `$Q = ${Q}$. There both parts are ${plain(h * Q)}.`] }; } },
    { s: 'How the best point reacts', make: r => { const k = r.pick([[.5, '1/2'], [-.5, '-1/2'], [1 / 3, '1/3'], [-1 / 3, '-1/3']]), x = r.pick([3, 6, 9, 12]); return { q: `The best decision is proportional to $z^{${k[1]}}$. The input $z$ grows by ${x}%. By about how many percent does the decision change?`, num: k[0] * x, tol: .05, hint: 'The power is the elasticity.', steps: [`$${k[1]} \\cdot ${x}\\% = ${plain(k[0] * x, 1)}\\%$`] }; } },
    { s: 'Read the accounts', make: r => { const s = r.int(20, 60) * 10, f = r.int(1, 9) * 100, want = s / 2; return { q: `For ships with the cube law, the cost of the ships should be twice the cost of the fuel. Last year the ships cost ${s} million. What should the fuel have cost at the best speed?`, num: want, tol: .1, hint: 'One third fuel, two thirds ships.', steps: [`$${s} / 2 = ${want}$ million`, `If the fuel was more, for example ${want + f}, the ships sailed too fast.`] }; } },
    /* Part 4: 14-18 */
    { s: 'Constant elasticity', make: r => { const e = r.pick([1.5, 2, 2.5, 3, 4, 5]), c = r.int(2, 20) * 6; return { q: `The elasticity is $-${e}$ at every price, and a piece costs ${c}. What is the best price?`, num: c * e / (e - 1), tol: .02, hint: '$c \\cdot \\frac{\\varepsilon}{\\varepsilon - 1}$', steps: [`$${c} \\cdot \\frac{${e}}{${plain(e - 1, 1)}} = ${plain(c * e / (e - 1), 2)}$`] }; } },
    { s: 'Exponential demand', make: r => { const k = r.pick([.02, .04, .05, .1, .2, .25]), c = r.int(5, 80); return { q: `Demand is $900\\,e^{-${k}p}$, and a piece costs ${c}. What is the best price?`, num: c + 1 / k, tol: .02, hint: 'Cost plus $\\frac{1}{k}$.', steps: [`$${c} + \\frac{1}{${k}} = ${plain(c + 1 / k)}$`] }; } },
    { s: 'Linear demand', make: r => { const b = r.int(1, 6), z = r.int(20, 90) * 2, c = r.int(3, 9) * 2; return { q: `Demand is $${b * z} - ${b === 1 ? '' : b}p$, and a piece costs ${c}. What is the best price?`, num: (c + z) / 2, tol: .02, hint: 'Halfway between the cost and the price at which nobody buys.', steps: [`Nobody buys at $${b * z} / ${b} = ${z}$`, `$(${c} + ${z}) / 2 = ${(c + z) / 2}$`] }; } },
    { s: 'Higher or lower?', make: r => { const q = r.int(5, 40) * 10, k = r.pick([2, 4, 5, 10]); return { q: `Today you have ${q} customers, and one more in price loses ${k} of them. What should the profit per piece be at the best price, if these numbers stay as they are?`, num: q / k, tol: .01, hint: '$\\frac{q}{|q\'|}$', steps: [`$${q} / ${k} = ${q / k}$`, 'If your profit per piece is smaller, raise the price.'] }; } },
    { s: 'What does the margin say?', make: r => { const e = r.pick([1.25, 2, 2.5, 4, 5, 8, 10]), p = r.int(4, 20) * 10; return { q: `A product costs ${plain(p * (1 - 1 / e), 1)} and sells for ${p}. If this price is the best one, how large must the elasticity be, without its sign?`, num: e, tol: .04, hint: 'Margin = 1 / elasticity.', steps: [`Margin: $${plain(p / e, 1)} / ${p} = ${plain(100 / e, 1)}\\%$`, `$1 / ${plain(1 / e, 3)} = ${e}$`] }; } },
    /* Part 5: 19-22 */
    { s: 'One step of bisection', make: r => { const a = r.int(1, 20) * 2, b = a + r.int(2, 10) * 4, m = (a + b) / 2, s = r.int(0, 1); return { q: `You look for a lowest point between ${a} and ${b}. In the middle, the slope is ${s ? 'positive' : 'negative'}. What is the middle of the new range?`, num: s ? (a + m) / 2 : (m + b) / 2, tol: .01, hint: s ? 'Positive slope: the lowest point is to the left.' : 'Negative slope: the lowest point is to the right.', steps: [`Middle: ${m}. New range: ${s ? `${a} to ${m}` : `${m} to ${b}`}`, `New middle: ${s ? (a + m) / 2 : (m + b) / 2}`] }; } },
    { s: 'How many halvings?', make: r => { const n = r.int(4, 12), t = r.pick([1, .5, .1]); return { q: `A range has the width ${plain(t * 2 ** n, 1)}. How many halvings do you need until it is ${t} wide?`, num: n, tol: .01, hint: '$2^n$ = old width divided by new width.', steps: [`$${plain(t * 2 ** n, 1)} / ${t} = ${2 ** n} = 2^{${n}}$`] }; } },
    { s: 'One step of Newton', make: r => { const x = r.int(5, 40), b = r.int(2, 9), h = r.int(1, 4) * (r.int(0, 1) ? 1 : -1), d = -h * b; return { q: `You search a lowest point and stand at $x = ${x}$. There $f' = ${plain(d)}$ and $f'' = ${b}$. Where does Newton's method go?`, num: x + h, tol: .01, hint: '$x - \\frac{f\'}{f\'\'}$', steps: [`$${x} - \\frac{${plain(d)}}{${b}} = ${x + h}$`] }; } },
    { s: 'A square root with Newton', make: r => { const x = r.int(3, 12), N = x * x + r.int(1, 2 * x); return { q: `To find $\\sqrt{${N}}$, look for the zero of $g(x) = x^2 - ${N}$. Start at ${x}. What is the next value? Three decimals.`, num: x - (x * x - N) / (2 * x), tol: .0011, hint: '$x - \\frac{x^2 - N}{2x}$', steps: [`$${x} - \\frac{${x * x - N}}{${2 * x}} = ${plain(x - (x * x - N) / 2 / x, 4)}$`, `The true value is ${plain(Math.sqrt(N), 4)}`] }; } },
    /* Part 6: 23-26 */
    { s: 'Loss with the bend', make: r => { const c = r.int(1, 9) * 2, h = r.int(1, 6); return { q: `At the best point, $f'' = ${c}$. By how much does the cost rise if you miss the best point by ${h}?`, num: c * h * h / 2, tol: .01, hint: '$\\frac{1}{2}f\'\'h^2$', steps: [`$\\frac{1}{2} \\cdot ${c} \\cdot ${h * h} = ${c * h * h / 2}$`] }; } },
    { s: 'The squared loss', make: r => { const a = r.pick([4, 5, 6, 8, 10]), L = r.pick([.4, .5, .8, 1, 1.5, 2]), k = r.pick([2, 3]); return { q: `A decision that is wrong by ${a}% raises a smooth cost by ${L}%. About how many percent does an error of ${a * k}% cost?`, num: L * k * k, tol: .02, hint: `The error is ${k} times as large.`, steps: [`$${L}\\% \\cdot ${k}^2 = ${plain(L * k * k, 1)}\\%$`] }; } },
    { s: 'From the data to the loss', make: r => { const e = r.pick([.5, 1 / 3]), x = r.int(4, 14) * 3, d = e * x; return { q: `The best speed depends on an input with the power ${e === .5 ? '$\\frac{1}{2}$' : '$\\frac{1}{3}$'}. The input is wrong by ${x}%. The loss is about $\\delta^2$, with the error $\\delta$ of the speed. How large is the loss in percent? Two decimals.`, num: d * d / 100, tol: .011, hint: 'First the error of the speed, then the square.', steps: [`Speed wrong by $${plain(d, 1)}\\%$`, `$${plain(d / 100, 3)}^2 = ${plain(d * d / 100, 2)}\\%$`] }; } },
    { s: 'What is a lower price worth?', make: r => { const t = r.int(2, 40) * 50, d = r.int(1, 9); return { q: `An optimal plan uses ${fmt(t)} tons of fuel a month. A new contract lowers the price by ${d} ${d > 1 ? 'dollars' : 'dollar'} per ton. About how much does it save per month?`, num: t * d, tol: .5, hint: 'Act as if the plan stayed the same.', steps: [`$${t} \\cdot ${d} = ${t * d}$ dollars`, 'If the plan is adapted, it saves a tiny bit more.'] }; } },
    /* Part 7: 27-30 */
    { s: 'One more?', make: r => { const c = r.int(3, 9) * 100, n = r.int(3, 6), g = Array.from({ length: 5 }, (_, i) => c + (n - i) * r.int(3, 6) * 25 - 40); g.sort((a, b) => b - a); const k = g.filter(v => v > c).length; return { q: `One more worker costs ${c} a week. Worker number 1 brings ${g[0]}, then ${g.slice(1).join(', ')} for the next ones. How many workers should you have?`, num: k, tol: .01, hint: 'One more, as long as it brings more than it costs.', steps: [`Larger than ${c}: ${g.filter(v => v > c).join(', ')}`, `${k} workers`] }; } },
    { s: 'Days at sea', make: r => { const n = r.int(4, 9), p = r.int(3, 8); return { q: `A weekly service has ${n} ships. Each ship spends ${p} days in ports per round. How many days are left for sailing?`, num: 7 * n - p, tol: .01, hint: 'One departure a week, so a round takes $7n$ days.', steps: [`$7 \\cdot ${n} - ${p} = ${7 * n - p}$`] }; } },
    { s: 'The speed of the schedule', make: r => { const n = r.int(4, 9), p = r.int(3, 6), v = r.int(10, 20), D = 24 * v * (7 * n - p); return { q: `A round has ${fmt(D)} miles. With ${n} ships and one departure a week, ${7 * n - p} days are left for sailing. How many knots (miles per hour at sea) are needed?`, num: v, tol: .05, hint: 'Miles divided by hours.', steps: [`$${plain(D)} / (24 \\cdot ${7 * n - p}) = ${v}$`] }; } },
    { s: 'Where does the plan jump?', make: r => { const a = r.int(5, 30) * 10, F = r.int(5, 20) * 10, G = F - r.int(1, 4) * 10, f = r.int(2, 8), x = (F - G) * f; return { q: `Plan A costs ${a} for ships and needs ${F} tons of fuel. Plan B costs ${a + x} for ships and needs ${G} tons. From which fuel price on is plan B cheaper?`, num: f, tol: .01, hint: 'Set the two costs equal.', steps: [`$${a} + ${F}f = ${a + x} + ${G}f$`, `$${F - G}f = ${x}$, so $f = ${f}$`] }; } }],
  quiz: [
    { q: 'At a smooth best point inside the allowed range, the slope is 0. Why?', opts: [['Otherwise a small step in one direction would make it better', 'This is the whole proof in one sentence.'], ['Because the best value is 0', 'The value can be anything. Only the slope is 0.'], ['Because the function is a parabola', 'It is true for every function with a slope.']] },
    { q: 'You minimize a cost on the range from 0 to 10. The slope is always positive. Where is the best point?', num: 0, tol: .001, hint: 'The cost rises all the way.', why: 'At the left end. No point is flat, and still there is a best one.' },
    { q: 'Which fact lets you stop searching after one flat point?', opts: [['The cost bends upward everywhere', 'Then the flat tangent is a floor for the whole graph.'], ['The computer says "converged"', 'It has found a flat point, nothing more.'], ['$f\'\' > 0$ at this point', 'This proves only the best in the neighborhood.']] },
    { q: '$K(x) = 3x + \\frac{1200}{x}$. Which $x$ is best?', num: 20, tol: .01, hint: '$3 = \\frac{1200}{x^2}$', why: '$x^2 = 400$. Both parts are then 60.' },
    { q: 'For the ship, fuel should be a third of the cost. The accounts say that it is 55%. What follows?', opts: [['The ships sail too fast', 'The rising part is too large.'], ['The ships sail too slowly', 'Then the fuel would be less than a third.'], ['The fuel is too expensive', 'The rule holds for each fuel price. At a high price you sail slower.']] },
    { q: 'A product costs 45. The elasticity is −2.5 at every price. What is the best price?', num: 75, tol: .05, hint: '$45 \\cdot \\frac{2.5}{1.5}$', why: '75. The margin is $30/75 = 40\\% = 1/2.5$.' },
    { q: 'The best price lies outside all prices that you have ever tried. What does this mean for the result?', opts: [['It depends on the curve that you chose, so test a price in this direction', 'Outside the data, the curves go apart.'], ['It is as good as any other result', 'In the middle of the data, all curves agree. Outside they do not.'], ['The product cannot be sold', 'Nobody knows this yet.']] },
    { q: 'You stand at $x = 8$. $f\' = -6$ and $f\'\' = 3$. Where does Newton\'s method go?', num: 10, tol: .01, hint: '$x - f\'/f\'\'$', why: '$8 + 2 = 10$.' },
    { q: 'What is the great advantage of bisection over Newton\'s method?', opts: [['It cannot run away', 'It always keeps the zero between two points.'], ['It needs fewer steps', 'It needs more. Newton doubles the number of correct digits.'], ['It works without a range', 'It needs two points with different signs.']] },
    { q: 'Your order size is 20% too large, and the cost is 1.7% higher than possible. About how much higher would it be with an error of 10% (in percent)?', num: .42, tol: .06, hint: 'Half the error, a quarter of the loss.', why: '$1.7 / 4 \\approx 0.4$.' },
    { q: 'An optimal plan uses 800 pallets a month. The rent per pallet rises by 3. About how much more does the plan cost per month?', num: 2400, tol: 1, hint: 'The plan stays the same for a small change.', why: '$800 \\cdot 3 = 2{,}400$. This is the envelope theorem.' },
    { q: 'Truck number 5 costs 300 a day and saves 280. What do you do?', opts: [['Stay with 4', 'It brings less than it costs.'], ['Buy it, because the cost per truck falls', 'The average is not the question. Only the next truck counts.'], ['Buy it, because it saves 280', 'And it costs 300.']] },
    { q: 'You found the best speed. Which question comes next?', opts: [['How much does it cost to be a little wrong, and what is missing in the model?', 'The answer decides how strictly you must follow the number.'], ['How many decimals does it have?', 'The valley is flat. One decimal is enough.'], ['Which program calculates faster?', 'The calculation takes a millisecond.']] }],
  handoff: ['s5', 'You can now find best points, prove that they are best, and say how much a mistake costs. S5 uses all of it for the oldest question of inventory: how much should you order at once?'],
  figs: {
    flats(b) { figure(b, 'Three flat places', 'Each curve is flat at 0. Move the ball a little and see what the slope does.'); const F3 = { bowl: ['x²', x => x * x, x => 2 * x, 'a lowest point'], hill: ['−x²', x => -x * x, x => -2 * x, 'a highest point'], rest: ['x³', x => x ** 3, x => 3 * x * x, 'neither: it only takes a rest']}; let k = 'bowl', x = -1; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 270, w => { const F = frame(w, 270, [-1.6, 1.6, [-1, 0, 1], 'x', v => fmt(v)], [-2.6, 2.6, [-2, 0, 2], '']), [, f, d] = F3[k], y = f(x), s = d(x), L = .55; return F.grid + `<path d="${F.curve(f)}" fill="none" stroke="var(--teal)" stroke-width="4"/><path data-k="t" d="M${F.X(x - L)} ${F.Y(y - s * L)}L${F.X(x + L)} ${F.Y(y + s * L)}" stroke="var(--hot)" stroke-width="3"/><circle data-k="b" cx="${F.X(x)}" cy="${F.Y(y)}" r="8" fill="var(--navy)"/>`; }, 'A curve with a flat place'), go = () => { draw(); const s = F3[k][2](x); say.innerHTML = Math.abs(x) < .01 ? `Slope 0. This point is <b>${F3[k][3]}</b>.` : `${x < 0 ? 'Left' : 'Right'} of the flat place, the slope is <b>${fmt(s, 1)}</b>.`; }; controls(b, seg('Curve', Object.entries(F3).map(([a, c]) => [a, c[0]]), k, v => { k = v; go(); }), range('Place', { min: -1.3, max: 1.3, step: .1, value: x, show: v => fmt(v, 1) }, v => { x = Math.round(v * 10) / 10; go(); })); b.append(say); go(); },
    tangents(b) { figure(b, 'The tangent is a floor', 'Cost of a trip, in thousand dollars. Move the point where the line touches the curve.'); let v = 9; const f = x => TRIP(x) / 1000, say = el('<p class="say" role="status"></p>'), draw = plot(b, 290, w => { const F = frame(w, 290, [5, 25, [5, 10, 15, 20, 25], 'knots'], [600, 1700, [800, 1200, 1600], 'thousand dollars']), s = TRIPS(v) / 1000, y = x => f(v) + s * (x - v), cl = t => Math.max(600, Math.min(1700, t)), xa = s ? Math.max(5, Math.min(25, v + ((s > 0 ? 600 : 1700) - f(v)) / s)) : 5, xz = s ? Math.max(5, Math.min(25, v + ((s > 0 ? 1700 : 600) - f(v)) / s)) : 25; return F.grid + `<path d="${F.curve(f)}" fill="none" stroke="var(--teal)" stroke-width="4"/><path data-k="t" d="M${F.X(xa)} ${F.Y(cl(y(xa)))}L${F.X(xz)} ${F.Y(cl(y(xz)))}" stroke="var(--hot)" stroke-width="3"/><circle data-k="p" cx="${F.X(v)}" cy="${F.Y(f(v))}" r="8" fill="var(--navy)"/>`; }, 'Cost curve with a tangent below it'), go = () => { draw(); say.innerHTML = Math.abs(v - VS) < .06 ? `At ${fmt(v, 1)} knots the tangent is flat. The whole curve lies above it. So nothing is cheaper than <b>${fmt(f(VS))}</b>.` : `Slope at ${fmt(v, 1)} knots: <b>${fmt(TRIPS(v) / 1000, 1)}</b>. The curve lies above the line on both sides. ${v < VS ? 'Go to the right.' : 'Go to the left.'}`; }; controls(b, range('Speed', { min: 7, max: 20, step: .1, value: v, show: x => fmt(x, 1) + ' knots' }, x => { v = x; go(); })); b.append(say); go(); },
    ship(b) { figure(b, 'Two costs and their sum', 'Cost of a trip of 6,000 miles. Change the price of fuel and the cost of a day.'); let f = 600, c = 30, v = 18; const say = el('<p class="say" role="status"></p>'), A = x => 3.125 * f * x * x / 1000, B = x => 250 * c / x, draw = plot(b, 310, w => { const F = frame(w, 310, [6, 24, [6, 9, 12, 15, 18, 21, 24], 'knots'], [0, 2400, [0, 800, 1600, 2400], 'thousand dollars']), s = Math.cbrt(c * 1000 / (2 * f * .0125)); return F.grid + `<path d="${F.curve(A)}" fill="none" stroke="var(--hot)" stroke-width="3"/><path d="${F.curve(B)}" fill="none" stroke="var(--navy)" stroke-width="3"/><path d="${F.curve(x => A(x) + B(x))}" fill="none" stroke="var(--teal)" stroke-width="4"/><path data-k="s" d="M${F.X(s)} ${F.Y(0)}V${F.Y(A(s) + B(s))}" stroke="var(--ink)" stroke-dasharray="5 4"/><circle data-k="o" cx="${F.X(v)}" cy="${F.Y(Math.min(2400, A(v) + B(v)))}" r="8" fill="var(--teal)"/>`; }, 'Fuel cost, ship cost and total'), go = () => { draw(); const s = Math.cbrt(c * 1000 / (2 * f * .0125)), t = A(v) + B(v), m = A(s) + B(s); say.innerHTML = `At ${fmt(v, 1)} knots: fuel ${fmt(A(v))} + ship ${fmt(B(v))} = <b>${fmt(t)}</b> thousand. Best: ${fmt(s, 1)} knots with fuel ${fmt(A(s))} + ship ${fmt(B(s))} = <b>${fmt(m)}</b>. You pay ${pc(t / m - 1, 1)} more than necessary.`; }; b.append(legend([['Fuel', 'var(--hot)'], ['Ship, per day', 'var(--navy)'], ['Together', 'var(--teal)']])); controls(b, range('Your speed', { min: 8, max: 22, step: .5, value: v, show: x => fmt(x, 1) + ' knots' }, x => { v = x; go(); }), range('Fuel per ton', { min: 200, max: 1200, step: 50, value: f, show: x => '$' + fmt(x) }, x => { f = x; go(); }), range('Ship per day', { min: 10, max: 60, step: 5, value: c, show: x => '$' + x + ',000' }, x => { c = x; go(); })); b.append(say); go(); },
    juice(b) { figure(b, 'Price and sales of the own brand', 'Cartons per store and week. A larger point stands for more store weeks.'); let i = 1; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 300, w => { const F = frame(w, 300, [.8, 2.9, [1, 1.5, 2, 2.5], 'price in dollars', v => fmt(v, 1)], [0, 400, [0, 100, 200, 300, 400], 'cartons']); return F.grid + OJ.map(([p, n, q], k) => `<circle cx="${F.X(p)}" cy="${F.Y(q)}" r="${(4 + Math.sqrt(n) / 3.2).toFixed(1)}" fill="var(--${k === i ? 'hot' : 'teal'})" opacity="${k === i ? 1 : .6}"/>`).join(''); }, 'Scatter of price and cartons'), go = () => { draw(); const [p, n, q] = OJ[i]; say.innerHTML = `Price <b>${fmt(p, 2)}</b>, used in ${fmt(n)} store weeks: ${q} cartons. Profit per store and week: <b>${fmt((p - OC) * q)}</b> dollars.`; }; controls(b, range('Point', { min: 0, max: 11, value: i, show: v => fmt(OJ[v][0], 2) }, v => { i = v; go(); })); b.append(say); go(); },
    models(b) { figure(b, 'Three curves through the same points', 'Top: demand. Bottom: profit per store and week.'); let k = 'exp'; const say = el('<p class="say" role="status"></p>'), hd = el('<div></div>'), up = plot(hd, 230, w => { const F = frame(w, 230, [.9, 3, [1, 1.5, 2, 2.5, 3], '', v => fmt(v, 1)], [0, 400, [0, 200, 400], 'cartons']); return F.grid + OJ.map(([p, n, q]) => `<circle cx="${F.X(p)}" cy="${F.Y(q)}" r="${(3 + Math.sqrt(n) / 5).toFixed(1)}" fill="var(--teal)" opacity=".55"/>`).join('') + `<path d="${F.curve(CURVES[k][1])}" fill="none" stroke="var(--navy)" stroke-width="3.5"/>`; }, 'Demand curve'), dn = plot(hd, 230, w => { const F = frame(w, 230, [.9, 3, [1, 1.5, 2, 2.5, 3], 'price in dollars', v => fmt(v, 1)], [-75, 90, [-50, 0, 50], 'profit in dollars']), c = CURVES[k], g = p => (p - OC) * c[1](p); return F.grid + OJ.map(([p, n, q]) => `<circle cx="${F.X(p)}" cy="${F.Y((p - OC) * q)}" r="${(3 + Math.sqrt(n) / 5).toFixed(1)}" fill="var(--teal)" opacity=".55"/>`).join('') + `<path d="${F.curve(g)}" fill="none" stroke="var(--navy)" stroke-width="3.5"/><circle data-k="b" cx="${F.X(c[2])}" cy="${F.Y(g(c[2]))}" r="8" fill="var(--hot)"/>`; }, 'Profit curve'), go = () => { up(); dn(); const c = CURVES[k], g = (c[2] - OC) * c[1](c[2]); say.innerHTML = `${c[0]}: best price <b>${fmt(c[2], 2)}</b>, with ${fmt(g)} dollars per store and week. At a price of 3.00 this curve expects ${fmt(c[1](3))} cartons.`; }; controls(b, seg('Curve', Object.entries(CURVES).map(([a, c]) => [a, c[0]]), k, v => { k = v; go(); })); b.append(hd, say); go(); },
    bisect(b) { figure(b, 'Half, and half again', 'The zero of g lies in the red range.'); const g = p => p - 14 - 5 * (1 + Math.exp((40 - p) / 5)), S = [[30, 40]]; for (let i = 0; i < 8; i++) { const [a, z] = S[i], m = (a + z) / 2; S.push(g(m) < 0 ? [m, z] : [a, m]); } let k = 0; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 260, w => { const F = frame(w, 260, [29, 41, [30, 32, 34, 36, 38, 40], 'price'], [-32, 20, [-30, -15, 0, 15], 'g']), [a, z] = S[k]; return F.grid + `<rect data-k="r" x="${F.X(a)}" y="22" width="${Math.max(2, F.X(z) - F.X(a))}" height="198" fill="var(--hot)" opacity=".25"/><path d="${F.curve(g)}" fill="none" stroke="var(--teal)" stroke-width="4"/>`; }, 'Bisection'); const pl = player(8, i => { k = i; draw(); const [a, z] = S[i]; say.innerHTML = i ? `The range is now ${fmt(a, 3)} to ${fmt(z, 3)}, <b>${fmt(z - a, 3)}</b> wide.` : 'The range starts at 30 and ends at 40.'; }, 1100); b.append(pl, say); pl.set(0); },
    lost(b) { figure(b, 'Where does it end?', 'Newton\'s method for the profit with S-shaped demand. Choose where it starts.'); let s = 30, k = 0, path = []; const calc = () => { path = [s]; let x = s; for (let i = 0; i < 6; i++) { x -= S1(x) / S2(x); path.push(x); if (!(x > 5 && x < 75)) break; } }; calc(); const say = el('<p class="say" role="status"></p>'), draw = plot(b, 280, w => { const F = frame(w, 280, [10, 70, [10, 20, 30, 40, 50, 60, 70], 'price'], [-4000, 17000, [0, 5000, 10000, 15000], 'profit']), x = path[k], out = !(x > 10 && x < 70); return F.grid + `<path d="${F.curve(SG)}" fill="none" stroke="var(--teal)" stroke-width="4"/>` + path.slice(0, k).filter(v => v > 10 && v < 70).map(v => `<circle cx="${F.X(v)}" cy="${F.Y(SG(v))}" r="5" fill="var(--navy)" opacity=".45"/>`).join('') + (out ? `<text x="${x > 70 ? w - 20 : 60}" y="60" text-anchor="${x > 70 ? 'end' : 'start'}" class="b">gone: ${fmt(x)}</text>` : `<circle data-k="x" cx="${F.X(x)}" cy="${F.Y(SG(x))}" r="9" fill="var(--hot)"/>`); }, 'Profit curve and the steps of the method'), tell = () => { const x = path[k]; say.innerHTML = !k ? `Start at ${s}. Here the curve bends ${S2(s) < 0 ? 'downward, like a hill. Good.' : 'upward, like a bowl. Careful.'}` : Math.abs(x - SP) < .005 ? `Step ${k}: ${fmt(x, 3)}. <b>Found it</b>, the best price is ${fmt(SP, 2)}.` : !(x > 5 && x < 75) ? `Step ${k}: ${fmt(x, 1)}. <b>Lost.</b> There is nobody left to buy, the curve is flat there, and the method will not come back.` : `Step ${k}: ${fmt(x, 3)}.`; }, box = el('<div class="row player"><button type="button" class="go">Next step</button><button type="button">Start again</button></div>'), [nx, ag] = $$('button', box), show = () => { draw(); tell(); nx.disabled = k >= path.length - 1; }; nx.onclick = () => { k++; show(); }; ag.onclick = () => { k = 0; show(); }; controls(b, range('Start', { min: 20, max: 55, value: s }, v => { s = v; k = 0; calc(); show(); })); b.append(box, say); show(); },
    fleet(b) { figure(b, 'How many ships?', 'Cost of the weekly service, in thousand dollars.'); let n = 5, f = 600; const o = el('<div></div>'), say = el('<p class="say" role="status"></p>'), go = () => { const a = [4, 5, 6, 7, 8, 9], m = a.reduce((x, y) => week(y, f) < week(x, f) ? y : x), mx = Math.max(...a.map(x => week(x, f))) / 1000; flow(o, hbars(a.map(x => [`${x} ships, ${fmt(knots(x), 1)} kn`, week(x, f) / 1000, x === n ? 'hot' : 'teal', 'f' + x]), mx * 1.25)); say.innerHTML = `${n} ships: ${fmt(210 * n)} for the ships and ${fmt((week(n, f) - 210000 * n) / 1000)} for fuel. ${n === m ? '<b>This is the best number.</b>' : `${m} ships would save <b>${fmt((week(n, f) - week(m, f)) / 1000)}</b> thousand a week.`}`; }; b.append(o); controls(b, range('Ships', { min: 4, max: 9, value: n }, v => { n = v; go(); }), range('Fuel per ton', { min: 200, max: 1200, step: 50, value: f, show: x => '$' + fmt(x) }, x => { f = x; go(); })); b.append(say); go(); }
  } };
}
