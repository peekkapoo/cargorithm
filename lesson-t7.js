/* T7: derivatives, from one more step in a price to the slope of any function. All numbers are invented and can be checked by hand. */
{ const R = String.raw,
  plain = (x, d = 0) => fmt(x, d).replace(/,/g, '').replace('−', '-'),
  pc = (x, d = 0) => fmt(x * 100, d) + '%',
  /* The fruit stall of T2: cost 14, demand 180 - 3p */
  gain = p => (p - 14) * (180 - 3 * p), gainS = p => 222 - 6 * p,
  /* A container ship. v in knots, 24 v miles a day, 6,000 miles, fuel 600 dollars a ton, the ship 30,000 a day */
  FU = v => .0125 * v ** 3, DAYS = v => 250 / v, TRIP = v => 1875 * v * v + 7.5e6 / v, TRIPS = v => 3750 * v - 7.5e6 / v / v,
  /* The line at a dock, S2 */
  LQ = u => u / (1 - u),
  sg = (x, d = 0) => (x < 0 ? '- ' : '+ ') + plain(Math.abs(x), d),
  tab = (h, rows, c = '') => `<div class="scroll"><table${c}><thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
Lessons.t7 = { code: 'T7', title: 'Derivatives', cpim: null, lead: 'You raise a price by a little. How much more do you earn? The answer depends on where you stand. The derivative is this answer at every point at once. You will build it from one idea, prove its rules, and use it for prices, ships, queues and stock.', strands: [],
  days: [['What does one step bring?', ['step', 'limit', 'tangent', 'units', 'drill1'], 60, 'You will turn "one more" into an exact number at a single point, and calculate it from the definition.'],
    ['Rules that save the work', ['power', 'sums', 'product', 'revenue', 'drill2'], 60, 'You will prove three rules, and use them to split a price change into its good part and its bad part.'],
    ['Functions inside functions', ['chain', 'quotient', 'average', 'drill3'], 60, 'You will take the slope of a chain of effects, and prove when an average cost falls.'],
    ['Growth, e and percentages', ['double', 'log', 'percent', 'elastic', 'drill4'], 65, 'You will find out where the number e comes from, and calculate with percentages as easily as with sums.'],
    ['Small steps, small errors', ['linear', 'dock', 'bend', 'drill5'], 60, 'You will use the slope to predict, see when the prediction breaks, and repair it.'],
    ['Where there is no slope', ['corner', 'jump', 'noise', 'drill6'], 60, 'You will meet corners and jumps, and see why a computer must not take steps that are too small.'],
    ['Slopes in a company', ['tub', 'knot', 'talk', 'drill7'], 60, 'You will read stock and flow charts that most people read wrongly, and decide about the speed of a ship.']],
  sections: [
  /* ================= Part 1 ================= */
  { id: 'step', lens: 'sc', title: 'One more in price', html: R`
<p>You know the fruit stall from T2. A cup costs 14 thousand VND to make. At the price $p$, it sells $180 - 3p$ cups a day. So the profit of a day is</p>
$$G(p) = (p - 14)(180 - 3p) = -3p^2 + 222p - 2520$$
<p>Today the price is 30. The owner asks: "What do I get if I raise it by 1?" Calculate both prices, and take the difference. $G(30) = ${gain(30)}$ and $G(31) = ${gain(31)}$. So one more in price brings ${gain(31) - gain(30)} a day.</p>
<p>Is this "the value of 1 more in price"? Ask the same question at other places:</p>
${tab(['Price today', 'Profit', 'Profit with 1 more', 'Difference'], [20, 30, 36, 37, 45].map(p => [p, fmt(gain(p)), fmt(gain(p + 1)), (gain(p + 1) > gain(p) ? '+' : '') + fmt(gain(p + 1) - gain(p))]))}
<p>There is no single value. At 20 one more step is worth a lot. At 36 it is almost nothing. At 45 it costs you money. In T2 you learned the slope of a line, and it was the same everywhere. For a curve, <b>each place has its own slope</b>.</p>
<p>And there is a second problem. What if she raises the price by 5, or by a half? Let us call the step $h$, and always calculate the change <b>per 1 thousand</b>, so that different steps can be compared:</p>
$$\frac{G(30 + h) - G(30)}{h}$$
${tab(['Step $h$', 'Profit at $30 + h$', 'Change', 'Change per 1'], [5, 1, .5, .1, .01].map(h => [h, fmt(gain(30 + h), h < 1 ? 4 : 0), fmt(gain(30 + h) - 1440, h < 1 ? 4 : 0), `<b>${fmt((gain(30 + h) - 1440) / h, 2)}</b>`]))}
<p>The smaller the step, the closer the number comes to 42. It seems that 42 is the true slope at the price 30, and that the size of the step only disturbs the picture.</p>
<div data-ask="0"></div>` },
  { id: 'limit', lens: 'math', title: 'Let the step disappear', html: R`
<p>We want the slope with the step 0. But with $h = 0$ the formula says $\frac{0}{0}$, and this means nothing. So do not put in 0. First simplify with letters, as long as $h$ is not 0:</p>
$$\begin{aligned} G(p + h) - G(p) &= -3(p + h)^2 + 222(p + h) - \big(-3p^2 + 222p\big) \\ &= -6ph - 3h^2 + 222h \\ \frac{G(p + h) - G(p)}{h} &= -6p + 222 - 3h \end{aligned}$$
<p>Now you can see what happens. The last term, $-3h$, is the disturbance. If the step becomes smaller and smaller, this term comes as close to 0 as you like. What stays is $222 - 6p$. At 30 this is $222 - 180 = 42$.</p>
<p>The number that is approached is called a [[limit::The number that an expression comes as close to as you like, when a variable comes close to a given value]]. And the limit of the change per step is the [[derivative::The slope of a function at one point: the limit of the change of the output divided by the change of the input]]: {{osc}}</p>
$$f'(x) = \lim_{h \to 0} \frac{f(x + h) - f(x)}{h}$$
<p>Read $f'(x)$ as "f prime of x". You will also see $\frac{df}{dx}$. It looks like a fraction, and it reminds you where it comes from: a tiny change of $f$ divided by a tiny change of $x$.</p>
<p>What did we win? One formula, $G'(p) = 222 - 6p$, answers the question of the owner for every price. At 20 the slope is 102, at 45 it is −48. And at 37 it is 0. This is exactly the best price of T2. T8 will explain why this is no accident.</p>
<div data-ask="1"></div>` },
  { id: 'tangent', lens: 'math', title: 'Every smooth curve is a line, if you look closely', html: R`
<p>What does the number 42 look like? Put two points on the curve, at $p$ and at $p + h$, and draw the line through them. Its slope is the change per step. Now let the second point move to the first.</p>
<div data-fig="secant"></div>
<p>The line turns, and in the end it only touches the curve. This last line is the [[tangent::The line that touches a curve at one point and has the same slope there]]. The derivative is its slope.</p>
<p>Now turn the thought around. If you zoom in at a point, the curve and its tangent become the same thing. The earth is round, and still your street looks flat. So close to a point $a$, you may replace the curve by its tangent:</p>
$$f(a + h) \approx f(a) + f'(a)\,h$$
<p>For the stall: $G(30 + h) \approx 1440 + 42h$. For a step of 0.5 this says 1,461, and the truth is ${fmt(gain(30.5), 2)}. How wrong is it in general? We have calculated it above: the error is exactly $-3h^2$. If the step is ten times smaller, the error is a hundred times smaller. This is the secret behind the whole method: <b>the error disappears faster than the step</b>.</p>
<div data-ask="2"></div>` },
  { id: 'units', lens: 'sc', title: 'A slope has a unit', html: R`
<p>A derivative is a change divided by a change, so its unit is a unit divided by a unit. This simple fact is the best way to understand what a slope tells you.</p>
${tab(['Function', 'Its derivative', 'Unit', 'In words'], [['Profit per day $G(p)$, price $p$', '$G\'(p)$', 'thousand VND a day, per 1 thousand of price', 'What does a higher price bring?'], ['Cost $C(q)$ of $q$ pieces', '$C\'(q)$', 'money per piece', 'What does one more piece cost?'], ['Stock $S(t)$ at the time $t$', '$S\'(t)$', 'pieces per day', 'How fast does the warehouse fill or empty?'], ['Distance $s(t)$ of a truck', '$s\'(t)$', 'km per hour', 'Its speed'], ['Speed $s\'(t)$ of the truck', '$s\'\'(t)$', 'km per hour, per hour', 'Does it get faster?']])}
<p>The sign tells you the direction. Positive: the function rises when you go to the right. Negative: it falls. Zero: here it is flat, at least for a moment.</p>
<p>Do not mix up the value and the slope. "The stock is 8,000 pieces" and "the stock falls by 300 pieces a day" are two different facts. A manager who sees only the first one thinks that all is well. The second one says that the shelf is empty in 27 days.</p>
<div data-ask="3"></div>
<div data-run="0"></div>` },
  { id: 'drill1', lens: 'math', title: 'Practice: from the definition', html: R`<div data-drills="0-5"></div>` },
  /* ================= Part 2 ================= */
  { id: 'power', lens: 'math', title: 'The slope of a power', html: R`
<p>You do not want to do this calculation again for each new function. So we do it once for whole families.</p>
<p>Start with $x^2$. $(x + h)^2 = x^2 + 2xh + h^2$. Subtract $x^2$ and divide by $h$: $2x + h$. The limit is $2x$. Now $x^3$:</p>
$$\frac{(x + h)^3 - x^3}{h} = \frac{3x^2h + 3xh^2 + h^3}{h} = 3x^2 + 3xh + h^2 \;\longrightarrow\; 3x^2$$
<p>Do you see the pattern? Now for every power $n$. Write $(x + h)^n$ as a product of $n$ brackets. When you open them, you take either $x$ or $h$ from each bracket.</p>
<ul><li>All $x$: this gives $x^n$, and it is subtracted.</li><li>One $h$ and $n - 1$ times $x$: there are $n$ ways to choose the bracket with the $h$. This gives $n\,x^{n-1}h$.</li><li>Two or more $h$: each of these terms contains $h^2$. After dividing by $h$, at least one $h$ is left, so they all disappear in the limit.</li></ul>
$$\boxed{\;(x^n)' = n\,x^{n-1}\;}$$
<p>The power comes to the front, and the new power is one smaller. We have proved it for whole numbers $n$. It is true for every number, also for negative ones and for fractions. One case we check directly, because every order formula needs it. For $\frac{1}{x} = x^{-1}$:</p>
$$\frac{1}{h}\left(\frac{1}{x + h} - \frac{1}{x}\right) = \frac{1}{h} \cdot \frac{x - (x + h)}{x(x + h)} = \frac{-1}{x(x + h)} \;\longrightarrow\; -\frac{1}{x^2}$$
<p>The rule says the same: $-1 \cdot x^{-2}$. The proof for all other powers comes in Part 4, when we have logarithms.</p>
<div data-ask="4"></div>` },
  { id: 'sums', lens: 'math', title: 'Sums and factors', html: R`
<p>Most cost functions are sums. Good news: you may take the slope of each part alone. If two people walk up two stairs, the sum of their heights grows as fast as both together. In letters:</p>
$$\frac{f(x+h) + g(x+h) - f(x) - g(x)}{h} = \frac{f(x+h) - f(x)}{h} + \frac{g(x+h) - g(x)}{h} \;\longrightarrow\; f'(x) + g'(x)$$
<p>A constant factor stays in front: $(c f)' = c f'$. And a constant term disappears: $(c)' = 0$, because it does not change.</p>
<p>So a polynomial is done in one line:</p>
$$C(q) = 800 + 4q + 0.02q^2 \quad\Rightarrow\quad C'(q) = 4 + 0.04q$$
<p>Look at what happened to the 800. It is the fixed cost: rent, machines, the salary of the foreman. It is not in the derivative. This is the mathematical version of a rule that you know from T1 and S4: <b>what does not change must not influence the decision</b>.</p>
<p>The cost of one more piece, $C'(q)$, has its own name, [[marginal cost::The cost of one more piece at the present amount. The derivative of the total cost]]. At 50 pieces it is 6, at 300 pieces it is 16. The factory becomes more expensive when it is full: overtime, more broken parts, people who stand in each other's way.</p>
<div data-ask="5"></div>` },
  { id: 'product', lens: 'math', title: 'A product is a rectangle', html: R`
<p>Revenue is price times quantity. Both change at the same time. A beginner writes $(fg)' = f' g'$. Test it: $x \cdot x = x^2$ has the slope $2x$, but $1 \cdot 1 = 1$. So it is wrong. What is right?</p>
<p>Draw the product as a rectangle with the sides $f$ and $g$. Now both sides grow a little, by $\Delta f$ and $\Delta g$.</p>
<div data-fig="rect"></div>
<p>The new area has three pieces: a strip $f\,\Delta g$, a strip $g\,\Delta f$, and a small corner $\Delta f\,\Delta g$. Divide by the step $h$:</p>
$$\frac{\Delta(fg)}{h} = f\,\frac{\Delta g}{h} + g\,\frac{\Delta f}{h} + \frac{\Delta f}{h}\,\Delta g$$
<p>In the limit the first two pieces become $f g'$ and $g f'$. In the last one, $\frac{\Delta f}{h}$ approaches $f'$, and $\Delta g$ approaches 0. So the corner disappears.</p>
$$\boxed{\;(f g)' = f'\,g + f\,g'\;}$$
<p>In words: the first changes while the second stands still, plus the second changes while the first stands still.</p>
<div data-ask="6"></div>` },
  { id: 'revenue', lens: 'sc', title: 'The good part and the bad part of a higher price', html: R`
<p>Now use it. The revenue is $R(p) = p \cdot q(p)$. The product rule gives</p>
$$R'(p) = \underbrace{q(p)}_{\text{gain}} + \underbrace{p\,q'(p)}_{\text{loss}}$$
<p>Read it as a story. If you raise the price by 1, you get 1 more from each of the $q$ customers who still buy. And you lose the whole price $p$ from each customer who goes away. The slope of the demand, $q'$, is negative, so the second part is a loss.</p>
<p>For the stall at 30: 90 customers pay 1 more, that is +90. Three customers go away, and each took 30 with her: −90. Together 0. So at the price 30, the revenue is flat. The profit is not, because the three lost cups also save $3 \cdot 14 = 42$ of cost. This is our 42 again.</p>
<p>Take $q$ out of the sum, and an old friend appears:</p>
$$R'(p) = q\left(1 + \frac{p}{q}\,q'(p)\right) = q\,(1 + \varepsilon) \qquad\text{with}\qquad \varepsilon = \frac{p}{q}\,q'(p)$$
<p>This is the elasticity from T2, but now for <b>every</b> demand curve and not only for a line. If $\varepsilon$ lies between −1 and 0, a higher price brings more revenue. If it is below −1, a higher price brings less. The border is exactly −1.</p>
<div data-ask="7"></div><div data-ask="8"></div>` },
  { id: 'drill2', lens: 'math', title: 'Practice: powers, sums, products', html: R`<div data-drills="5-10"></div>` },
  /* ================= Part 3 ================= */
  { id: 'chain', lens: 'math', title: 'One effect causes the next', html: R`
<p>A ship sails faster. So it burns more fuel. So it costs more money. Each arrow is a function, and the output of one is the input of the next.</p>
<p>A large container ship at the speed $v$ (in knots) burns about $F(v) = 0.0125\,v^3$ tons a day. A ton costs 600 dollars. At 20 knots:</p>
<ul><li>One more knot brings $F'(v) = 0.0375 \cdot 400 = 15$ more tons a day.</li><li>One more ton brings 600 more dollars.</li><li>So one more knot brings $600 \cdot 15 = 9{,}000$ more dollars a day.</li></ul>
<p><b>The slopes are multiplied.</b> This is the chain rule. For $y = f(u)$ and $u = g(x)$:</p>
$$\boxed{\;\big(f(g(x))\big)' = f'(g(x)) \cdot g'(x)\;} \qquad\text{or}\qquad \frac{dy}{dx} = \frac{dy}{du} \cdot \frac{du}{dx}$$
<p>Why is it true? A small step $h$ changes the inner function by about $k = g'(x)\,h$. The outer function sees a step of the size $k$, and changes by about $f'(u)\,k = f'(u)\,g'(x)\,h$. Divide by $h$. The two errors are small compared with the steps, and they disappear in the limit. (A complete proof needs one more line for the case $k = 0$. {{osc}})</p>
<p>A second example, without a story: $y = (3x + 1)^4$. Outside is $u^4$ with the slope $4u^3$, inside is $3x + 1$ with the slope 3. So $y' = 4(3x + 1)^3 \cdot 3 = 12(3x + 1)^3$. The usual mistake is to forget the inner slope. Ask yourself each time: "And how fast does the inside change?"</p>
<div data-ask="9"></div>` },
  { id: 'quotient', lens: 'math', title: 'Fractions come for free', html: R`
<p>Many measures of a supply chain are fractions: cost per piece, sales per stock, fuel per mile. You do not need a new idea. Write the fraction as a product, $\frac{f}{g} = f \cdot \frac{1}{g}$.</p>
<p>First the slope of $\frac{1}{g}$. Outside is $\frac{1}{u}$ with the slope $-\frac{1}{u^2}$, inside is $g$. The chain rule gives $-\frac{g'}{g^2}$. Now the product rule:</p>
$$\left(\frac{f}{g}\right)' = f' \cdot \frac{1}{g} - f \cdot \frac{g'}{g^2} \qquad\Longrightarrow\qquad \boxed{\;\left(\frac{f}{g}\right)' = \frac{f'\,g - f\,g'}{g^2}\;}$$
<p>An example from S2. When a dock is busy for the share $u$ of its time, the line of trucks grows like $L(u) = \frac{u}{1 - u}$. Here $f = u$ and $g = 1 - u$, so $f' = 1$ and $g' = -1$:</p>
$$L'(u) = \frac{1 \cdot (1 - u) - u \cdot (-1)}{(1 - u)^2} = \frac{1}{(1 - u)^2}$$
<p>At $u = 0.5$ the slope is 4. At $u = 0.9$ it is 100. At $u = 0.95$ it is 400. The same extra truck does a hundred times more damage at a busy dock than at a quiet one. The formula for the line tells you how bad it is today. <b>Its slope tells you how nervous you should be.</b></p>
<div data-ask="10"></div>` },
  { id: 'average', lens: 'sc', title: 'When does the average cost fall?', html: R`
<p>A factory makes $q$ pieces for the total cost $C(q)$. The average cost is $A(q) = \frac{C(q)}{q}$. Should it make more? Take the slope with the quotient rule:</p>
$$A'(q) = \frac{C'(q)\,q - C(q)}{q^2} = \frac{1}{q}\left(C'(q) - \frac{C(q)}{q}\right) = \frac{\text{marginal cost} - \text{average cost}}{q}$$
<p>This small formula contains a whole chapter of economics. If one more piece costs less than the average, the average falls. If it costs more, the average rises. Therefore <b>at the lowest average cost, both are equal</b>.</p>
<p>You know this from school. If your average grade is 7 and the next exam is a 9, the average rises, although it stays far below 9. The new one pulls the old average in its direction.</p>
<div data-fig="average"></div>
<p>For $C(q) = 800 + 4q + 0.02q^2$, set them equal: $4 + 0.04q = \frac{800}{q} + 4 + 0.02q$. So $0.02q = \frac{800}{q}$, $q^2 = 40{,}000$ and $q = 200$. There both are 12.</p>
<p>Be careful with the conclusion. 200 is the amount with the lowest cost <b>per piece</b>. It is not the amount with the highest profit. If a customer pays 16 for a piece, it is right to make more, up to the point where one more piece costs 16: $4 + 0.04q = 16$, so 300 pieces. A manager who gets a bonus for a low cost per piece will stop at 200, and refuse good orders.</p>
<div data-ask="11"></div>
<div data-essay="0"></div>` },
  { id: 'drill3', lens: 'math', title: 'Practice: chains and fractions', html: R`<div data-drills="10-15"></div>` },
  /* ================= Part 4 ================= */
  { id: 'double', lens: 'math', title: 'A function that is its own slope', html: R`
<p>A web shop doubles its orders every month: $f(t) = 2^t$. How fast does it grow at the time $t$? Use the definition, and take out the common factor:</p>
$$\frac{2^{t+h} - 2^t}{h} = 2^t \cdot \frac{2^h - 1}{h}$$
<p>The second factor does not contain $t$ any more. It approaches one fixed number when $h$ becomes small. Calculate it for different bases:</p>
${tab(['Base $a$', '$\\frac{a^h - 1}{h}$ for $h = 0.001$', 'So the slope of $a^t$ is'], [[2, fmt((2 ** .001 - 1) / .001, 4), 'about $0.69 \\cdot 2^t$'], [2.5, fmt((2.5 ** .001 - 1) / .001, 4), 'about $0.92 \\cdot 2.5^t$'], [2.718, fmt((2.718 ** .001 - 1) / .001, 4), 'about $1.00 \\cdot 2.718^t$'], [3, fmt((3 ** .001 - 1) / .001, 4), 'about $1.10 \\cdot 3^t$']])}
<p>So every exponential function grows in proportion to its own size. The more there is, the faster it grows. This is the exact meaning of "exponential growth", a phrase that people use far too often.</p>
<p>Somewhere between 2.5 and 3 there is a base for which the factor is exactly 1. This base has a name: $e = 2.71828\ldots$ It is the number that you met in T2 and T6. Now you know why it is special:</p>
$$\boxed{\;(e^x)' = e^x\;} \qquad\text{and with the chain rule}\qquad (e^{kx})' = k\,e^{kx}$$
<p>It is not a magic number. It is simply the base with which the slope needs no extra factor. That is why all formulas for growth, waiting times and interest are written with it.</p>
<div data-ask="12"></div>` },
  { id: 'log', lens: 'math', title: 'The slope of the logarithm', html: R`
<p>The logarithm is the inverse of $e^x$: $e^{\ln x} = x$. Take the slope on both sides. On the right it is 1. On the left use the chain rule: outside $e^u$, inside $\ln x$.</p>
$$e^{\ln x} \cdot (\ln x)' = 1 \quad\Rightarrow\quad x \cdot (\ln x)' = 1 \quad\Rightarrow\quad \boxed{\;(\ln x)' = \frac{1}{x}\;}$$
<p>One line, and no limit to calculate. (We used that the logarithm has a slope at all. This is true, because its graph is the mirror image of a smooth curve that is never flat.)</p>
<p>Now we can pay a debt from Part 2. For $x > 0$ and <b>any</b> number $a$, also 0.7 or −1.41, write $x^a = e^{a \ln x}$. Then</p>
$$(x^a)' = e^{a \ln x} \cdot \frac{a}{x} = x^a \cdot \frac{a}{x} = a\,x^{a-1} \qquad\blacksquare$$
<p>For example $\sqrt{x} = x^{0.5}$ has the slope $\frac{0.5}{\sqrt{x}}$. The slope becomes smaller and smaller, but it never reaches 0. This is the shape of the square root rule from T3 and T5: the safety stock grows with every new shop, but each new shop adds less.</p>
<p>And one more result for later. If the slope of $\ln x$ is $\frac{1}{x}$, then for a small step $\ln(1 + r) \approx r$. Test it: $\ln 1.05 = ${fmt(Math.log(1.05), 4)}$. A logarithm turns a growth of 5% into the number 0.05, almost exactly. For 50% it does not work: $\ln 1.5 = ${fmt(Math.log(1.5), 2)}$.</p>
<div data-ask="13"></div>` },
  { id: 'percent', lens: 'math', title: 'How fast in percent?', html: R`
<p>Two warehouses grow by 200 orders a month. One has 1,000 orders, the other one 50,000. The slope is the same, but the first one needs new people, and the second one does not notice it. What you want here is the slope <b>compared with the size</b>, $\frac{f'}{f}$. It is called the [[relative rate of change::The slope of a function divided by its value. The growth in percent per unit]].</p>
<p>And this is what a logarithm gives you, by the chain rule:</p>
$$\big(\ln f(t)\big)' = \frac{f'(t)}{f(t)}$$
<p>So the slope on a logarithmic scale is the growth in percent. In T2 you saw it in a picture. Now it is proved.</p>
<p>From this follow two rules for the head. Because $\ln(fg) = \ln f + \ln g$, <b>relative rates add up when you multiply</b>:</p>
$$\frac{(fg)'}{fg} = \frac{f'}{f} + \frac{g'}{g} \qquad\qquad \frac{(f/g)'}{f/g} = \frac{f'}{f} - \frac{g'}{g}$$
<p>The number of orders grows by 6% a year, and the value per order by 2%. Then sales grow by about 8%. The stock grows by 5%, and sales by 8%. Then the turns (sales divided by stock) grow by about 3%. No calculator is needed.</p>
<p>"About", because a year is not an infinitely small step. Exactly, $1.06 \cdot 1.02 = 1.0812$. The rule is good for small percentages, and bad for large ones.</p>
<div data-ask="14"></div>` },
  { id: 'elastic', lens: 'sc', title: 'One percent more: elasticity again', html: R`
<p>Elasticity asks: if the input grows by 1%, by how many percent does the output grow? Now you can write it for every function:</p>
$$\varepsilon = \frac{f'(x)}{f(x)} \cdot x = \frac{d \ln f}{d \ln x}$$
<p>For a power function $f = A x^k$ the calculation is short: $\frac{A k x^{k-1}}{A x^k} \cdot x = k$. <b>The power is the elasticity</b>, and it is the same everywhere. This makes powers so popular in practice. You read them like this:</p>
${tab(['Function', 'If the input grows by 1%'], [['Fuel of a ship per day, $v^3$', 'about 3% more fuel per day'], ['Days for a trip, $v^{-1}$', '1% fewer days'], ['Fuel for the whole trip, $v^3 \\cdot v^{-1} = v^2$', 'about 2% more fuel per trip'], ['Safety stock for $n$ shops, $\\sqrt{n}$', '0.5% more stock'], ['Demand at the price $p$, $p^{-2.6}$', '2.6% fewer pieces']])}
<p>The last number is close to reality. Bijmolt, van Heerde and Pieters collected 1,851 price elasticities from 81 studies. The average was −2.62. {{bij}} But the values spread widely, so never take the average for your own product.</p>
<p>The first number needs a warning too. The "cubic law" of ships is old and used everywhere. Adland, Cariou and Wolff checked it with the daily reports of 16 tankers. It holds only near the speed for which the ship was built. At the lower speeds that ships really use, the fuel reacts much less. {{adl}} So sailing slower saves less than the formula promises. A power that was measured in one range may be wrong in another. You will need this in T8.</p>
<div data-ask="15"></div>
<div data-run="1"></div>` },
  { id: 'drill4', lens: 'math', title: 'Practice: exponentials, logs, percent', html: R`<div data-drills="15-20"></div>` },
  /* ================= Part 5 ================= */
  { id: 'linear', lens: 'math', title: 'Predict without calculating again', html: R`
<p>The slope is a small machine for predictions. You know the value today and the slope. Then $f(a + h) \approx f(a) + f'(a)h$. Managers do this all day long, usually without the formula: "One more truck costs us about 300."</p>
<p>Three uses that you will need again and again.</p>
<p><b>One more piece.</b> The exact cost of piece number $q + 1$ is $C(q + 1) - C(q)$. The derivative says $C'(q)$. For $C = 800 + 4q + 0.02q^2$ at 100 pieces: exactly 8.02, and the derivative gives 8. The difference is $0.02 \cdot 1^2$. For pieces in the hundreds you can forget it.</p>
<p><b>A wrong input.</b> A pallet has the side $x = 1.20$ m, measured with an error of 1 cm. How wrong is the area $x^2$? About $2x \cdot 0.01 = 0.024$ m², that is 1.7%. In percent it is even easier: the power 2 doubles the percentage error, and a cube triples it. This is how errors travel through a calculation.</p>
<p><b>Which input matters most?</b> The need for trucks is $N = \frac{D}{c \cdot r}$, with the demand $D$, the load $c$ per truck and the number of rounds $r$ per day. In percent: 1% more demand means 1% more trucks, 1% more rounds means 1% fewer. All three have the same power, so the one that you know worst deserves your attention.</p>
<div data-ask="16"></div>` },
  { id: 'dock', lens: 'sc', title: 'When the prediction breaks', html: R`
<p>A dock is busy for 90% of its time. The line is on average $\frac{0.9}{0.1} = 9$ trucks. Next month the work grows a little, and it will be busy for 95%. What happens to the line? The slope at 0.9 is 100. A step of 0.05 gives $9 + 100 \cdot 0.05 = 14$ trucks.</p>
<p>The truth is $\frac{0.95}{0.05} = 19$. The prediction is wrong by 5 trucks, a full parking lot. For a step from 0.90 to 0.91 it would have been fine: 10 against ${fmt(LQ(.91), 1)}.</p>
<div data-fig="dock"></div>
<p>The tangent knows only what the curve does <b>here</b>. It does not know that the curve bends away. And this curve bends more and more. So the error is always in the same direction: the line of trucks is longer than predicted. This is not bad luck. It follows from the shape.</p>
<p>This is the mathematical reason why so many plans work well for years and then break in one month. "Last year 5% more work gave us two more trucks in the yard. So another 5% will give us two more." At 60%, this is true. At 90%, it is not.</p>
<div data-ask="17"></div>` },
  { id: 'bend', lens: 'math', title: 'The slope of the slope', html: R`
<p>How strongly does a curve bend? The slope itself changes. So take its slope. This is the [[second derivative::The derivative of the derivative. It says how fast the slope changes, so how strongly the curve bends]], $f''(x)$.</p>
<ul><li>$f'' > 0$: the slope grows. The curve bends upward, like a bowl. It is convex (T2).</li><li>$f'' < 0$: the slope becomes smaller. The curve bends downward, like a hill.</li><li>$f'' = 0$ everywhere: a line.</li></ul>
<p>With it you can repair the prediction. We look for a parabola that has the same value, the same slope <b>and</b> the same bend at $a$. Try $f(a) + f'(a)h + c\,h^2$. As a function of $h$, its second derivative is $2c$. So $c$ must be $\frac{1}{2}f''(a)$:</p>
$$f(a + h) \approx f(a) + f'(a)\,h + \tfrac{1}{2}f''(a)\,h^2$$
<p>For the dock, $L' = (1 - u)^{-2}$, and the chain rule gives $L'' = 2(1 - u)^{-3}$. At 0.9 this is 2,000. The prediction becomes $9 + 5 + \frac{1}{2} \cdot 2000 \cdot 0.0025 = 16.5$. Still not 19, but half of the error is gone.</p>
<p>This formula is the beginning of the Taylor series, one of the most useful tools of mathematics. You will need it in T8 for Newton's method, in T10 for errors, and in T14 with many variables.</p>
<p><b>In the news.</b> "The growth of costs has slowed down." What does this say about the costs? They still rise ($f' > 0$), only not as fast as before ($f'' < 0$). Nothing has become cheaper. Three quantities are mixed up here every day: the level, the slope, and the slope of the slope.</p>
<div data-ask="18"></div><div data-ask="19"></div>` },
  { id: 'drill5', lens: 'math', title: 'Practice: predictions and bends', html: R`<div data-drills="20-25"></div>` },
  /* ================= Part 6 ================= */
  { id: 'corner', lens: 'math', title: 'A corner has two slopes', html: R`
<p>A warehouse pays 10 for an hour up to 400 hours a week, and 15 for each hour above that. What does one more hour cost at exactly 400? From the left the slope is 10, from the right it is 15. The two limits do not agree, so there is <b>no derivative</b> at this point.</p>
<p>You have met such corners often: $|x|$, $\max(0, x)$, and the most important one in this course, the cost of a wrong order size. If $Q$ is ordered and $D$ is needed, each piece too much costs $h$, and each piece missing costs $b$:</p>
<div data-fig="corner"></div>
<p>At $Q = D$ the graph has a sharp point. To the left the slope is $-b$, to the right it is $+h$. The lowest cost lies exactly at the corner, and no slope there is 0. If you search only for flat places, you will never find it.</p>
<p>What can you say about a corner? The graph bends upward, like a bowl with a sharp bottom. So every line through the corner with a slope <b>between</b> the left and the right slope stays below the graph, and only touches it. The slope 0 lies between $-b$ and $+h$. So a flat line touches the graph from below, and the corner is the lowest point. For bowls with corners, this thought replaces "the slope is 0". It will be useful in T8 and S8.</p>
<div data-ask="20"></div>` },
  { id: 'jump', lens: 'sc', title: 'A jump, and a slope that lies', html: R`
<p>A truck carries 20 pallets and costs 300 per trip. The cost of $q$ pallets is $300 \cdot \lceil q/20 \rceil$, a staircase. What does one more pallet cost?</p>
<p>Between the steps the slope is 0. So the derivative says: nothing. For 19 of 20 pallets this is true. But pallet number 21 needs a new truck and costs 300. At the jump there is no derivative at all.</p>
<p>That a jump can never have a slope is easy to prove. If $f$ has a derivative at $a$, then</p>
$$f(a + h) - f(a) = \frac{f(a + h) - f(a)}{h} \cdot h \;\longrightarrow\; f'(a) \cdot 0 = 0$$
<p>So close to $a$ the values come close to $f(a)$. Such a function is called [[continuous::Without jumps: when the input changes a little, the output changes only a little]]. A slope is possible only where there is no jump. The converse is false: the corner has no jump and still no slope.</p>
<p>What do you do in practice? You choose the size of your question.</p>
<ul><li><b>Today, one pallet more.</b> Look at the stairs. There is space in the truck: 0. The truck is full: 300.</li><li><b>Next year, 5,000 pallets more.</b> Look from far away. The stairs become a line with the slope $\frac{300}{20} = 15$ per pallet.</li></ul>
<p>A company that calculates with 0 for each small order will be surprised by its transport bill at the end of the year. A company that calculates with 15 each time will send away customers although the truck has space. Both slopes are right, each for its own question.</p>
<div data-ask="21"></div>` },
  { id: 'noise', lens: 'tech', title: 'The computer takes a step', html: R`
<p>Often there is no formula. The cost comes out of a simulation or a long program. Then the computer does what we did in Part 1: it takes a small step, and divides.</p>
$$\text{forward:}\quad \frac{f(x + h) - f(x)}{h} \qquad\qquad \text{central:}\quad \frac{f(x + h) - f(x - h)}{2h}$$
<p>How small should $h$ be? "As small as possible" sounds right, and it is wrong.</p>
<p><b>Too large.</b> The curve bends. By the formula from Part 5, the forward step has an error of about $\frac{1}{2}f''h$. In the central step this part cancels out, because the bend is the same on both sides. What is left has the size $h^2$. So the central step is much better for the price of one more calculation.</p>
<p><b>Too small.</b> A computer stores about 16 digits (T1). $f(x + h)$ and $f(x)$ are then almost equal, and in the difference most of the digits are gone. The rest is noise, and you divide this noise by a very small number. {{pyt}}</p>
<div data-fig="noise"></div>
<p>For a normal formula, $h = 10^{-6}$ (forward) or $10^{-4}$ (central) times the size of $x$ is a good choice. If the function comes from a simulation or from data, the noise is much larger, and the step must be much larger too. For the price of the fruit stall, a step of 0.01 would be nonsense. No owner can measure its effect. She must change the price by 2 or 3.</p>
<div data-ask="22"></div>
<div data-run="2"></div>` },
  { id: 'drill6', lens: 'math', title: 'Practice: corners, jumps and steps', html: R`<div data-drills="25-29"></div>` },
  /* ================= Part 7 ================= */
  { id: 'tub', lens: 'sc', title: 'When is the warehouse full?', html: R`
<p>Goods come in, goods go out. The stock is what is left inside. Its slope is easy:</p>
$$S'(t) = \text{in}(t) - \text{out}(t)$$
<p>The figure shows two flows over one day. Before you look at the stock: at which hour is the warehouse fullest?</p>
<div data-fig="tub"></div>
<p>Most people point to the hour with the most deliveries. But at this hour the stock grows the <b>fastest</b>. It keeps growing as long as more comes in than goes out. The stock is highest where the two curves <b>cross</b>, and there the slope is 0. After that, more goes out than comes in.</p>
<p>Booth Sweeney and Sterman gave such tasks to students of an elite business school. Their understanding of stocks and flows was poor. {{bth}} So it is not a question of intelligence. It is a habit: we look at a curve and expect that the result has the same shape.</p>
<p>The same mistake appears in companies every day. "The orders are falling since March, so the backlog must be falling too." No. As long as more orders come in than you finish, the backlog rises, only more slowly. Or: "We reduced the new debts, so we have less debt." The flow became smaller, but the stock still grows.</p>
<div data-ask="23"></div><div data-ask="24"></div>` },
  { id: 'knot', lens: 'sc', title: 'One knot slower?', html: R`
<p>Back to the ship. A trip has ${fmt(6000)} miles. At the speed $v$ the ship makes $24v$ miles a day, so the trip takes $\frac{250}{v}$ days. Two costs:</p>
<ul><li>Fuel: $\frac{250}{v}$ days times $0.0125v^3$ tons times 600 dollars: $1{,}875\,v^2$.</li><li>The ship itself, with crew and insurance: 30,000 dollars a day, $\frac{7{,}500{,}000}{v}$.</li></ul>
$$K(v) = 1{,}875\,v^2 + \frac{7{,}500{,}000}{v} \qquad\qquad K'(v) = 3{,}750\,v - \frac{7{,}500{,}000}{v^2}$$
<p>The ship sails at 18 knots. The captain proposes 17. Put in 18: $K'(18) = 67{,}500 - ${fmt(7.5e6 / 324).replace(',', '{,}')} = ${fmt(TRIPS(18)).replace(',', '{,}')}$. One knot slower saves about 44,000 dollars per trip. Exactly it is ${fmt(TRIP(18) - TRIP(17))}, because the curve bends.</p>
<p>The sum has two parts with different signs, and this is typical. The faster ship burns more fuel, and it needs fewer days. At 18 knots, the fuel wins this fight three to one. At a lower speed the two parts come closer. Somewhere they are equal, and there no further step helps.</p>
${tab(['Speed', 'Cost of the trip', 'Slope: fuel', 'Slope: days', 'Together'], [18, 16, 14, 12].map(v => [v + ' knots', fmt(TRIP(v)), '+' + fmt(3750 * v), fmt(-7.5e6 / v / v), (TRIPS(v) > 0 ? '+' : '') + fmt(TRIPS(v))]))}
<p>Between 14 and 12 knots the sign changes. So the best speed lies between them. You found this without any theory about best points, only with slopes. T8 starts exactly here.</p>
<div data-ask="25"></div>` },
  { id: 'talk', lens: 'sc', title: 'How to say a slope in a meeting', html: R`
<p>Nobody in the meeting wants to hear the word "derivative". But everybody wants to know what one more costs. Translate:</p>
${tab(['You calculated', 'You say'], [['$K\'(18) = 44{,}352$', '"At today\'s speed, each knot less saves about 44,000 dollars per trip."'], ['$L\'(0.95) = 400$', '"At this dock, one percentage point more work means about four more trucks in the yard."'], ['$G\'(37) = 0$', '"Around 37, small changes of the price do not matter."'], ['$C\'(300) = 16$', '"An order below 16 a piece costs us money, even though our average cost is lower."']])}
<p>Three rules make such a sentence honest:</p>
<ol><li><b>Say where you stand.</b> "At today's speed". The slope is another one somewhere else.</li><li><b>Say how far it holds.</b> "For one or two knots, not for six."</li><li><b>Give the unit per what.</b> Per trip, per day, per piece. Half of all quarrels in meetings come from a missing "per".</li></ol>
<div data-essay="1"></div>
<div data-ask="26"></div>` },
  { id: 'drill7', lens: 'math', title: 'Practice: slopes with a story', html: R`<div data-drills="29-34"></div>` }],
  asks: [
    { q: 'The profit is $G(p) = -3p^2 + 222p - 2520$. At the price 25 it is 1,155, and at 26 it is 1,224. What is the change per 1 at the price 25 with the step 1?', num: 69, tol: .01, hint: 'The difference, divided by the step.', why: '$1224 - 1155 = 69$. The slope at 25 itself is $222 - 150 = 72$. The step of 1 hides 3 of it.' },
    { q: 'What is the slope of the profit at the price 40?', num: -18, tol: .01, hint: '$222 - 6p$.', why: '$222 - 240 = -18$. At 40 a higher price loses money: about 18 a day for 1 thousand more.' },
    { q: 'At a point, $f = 500$ and $f\' = 20$. What do you expect for the input 0.3 higher?', num: 506, tol: .01, hint: 'Value plus slope times step.', why: '$500 + 20 \\cdot 0.3 = 506$. This is exact for a line, and a good guess for a curve.' },
    { q: 'A stock is 6,000 pieces and its slope is −250 pieces a day. What is true?', opts: [['If nothing changes, the shelf is empty in 24 days', '$6000 / 250 = 24$.'], ['There are 250 pieces missing', 'The stock is still 6,000. The slope says how fast it falls.'], ['The stock is negative', 'The value is positive. Only its slope is negative.']] },
    { q: 'What is the slope of $x^4$ at $x = 2$?', num: 32, tol: .01, hint: '$4x^3$.', why: '$4 \\cdot 8 = 32$.' },
    { q: 'The cost is $C(q) = 5000 + 12q + 0.01q^2$. The rent rises, and 5000 becomes 6000. What happens to the marginal cost?', opts: [['Nothing', 'The constant disappears in the derivative. $C\' = 12 + 0.02q$ in both cases.'], ['It rises by 1000', 'The total cost rises by 1000. One more piece costs the same as before.'], ['It rises by 20%', 'The rent rises by 20%. The next piece does not know this.']] },
    { q: 'At some moment $f = 10$, $f\' = 2$, $g = 5$, $g\' = -1$. What is the slope of $f \\cdot g$?', num: 0, tol: .001, hint: '$f\'g + fg\'$.', why: '$2 \\cdot 5 + 10 \\cdot (-1) = 0$. One side grows by as much area as the other one loses.' },
    { q: 'A shop sells 200 pieces at the price 50. If the price rises by 1, it loses 3 pieces. What is the slope of the revenue?', num: 50, tol: .01, hint: 'Gain: 1 more from each customer. Loss: the price of each lost customer.', why: '$200 - 3 \\cdot 50 = 50$. The elasticity is $-3 \\cdot \\frac{50}{200} = -0.75$, and $200 \\cdot (1 - 0.75) = 50$.' },
    { q: 'For a product, $\\varepsilon = -2$. The price rises a little. What happens to the revenue?', opts: [['It falls', '$R\' = q(1 - 2) < 0$.'], ['It rises', 'Only if $\\varepsilon$ lies between −1 and 0.'], ['It stays the same', 'This happens at $\\varepsilon = -1$.']] },
    { q: 'What is the slope of $(2x + 1)^3$ at $x = 1$?', num: 54, tol: .01, hint: 'Outside: $3u^2$. Inside: slope 2.', why: '$3 \\cdot 3^2 \\cdot 2 = 54$. Without the inner slope you get 27.' },
    { q: 'A dock is busy for 80% of its time. What is the slope of $\\frac{u}{1 - u}$ there?', num: 25, tol: .01, hint: '$\\frac{1}{(1 - u)^2}$.', why: '$1/0.04 = 25$. One percentage point more, 0.01, adds about 0.25 trucks.' },
    { q: 'The average cost is 20 per piece. The next piece costs 15. What happens to the average?', opts: [['It falls', 'The new piece is cheaper than the average, so it pulls it down.'], ['It becomes 15', 'Only the new piece costs 15. The old ones still cost 20 on average.'], ['It rises, because the total cost rises', 'The total rises by 15, but it is divided by one more piece.']] },
    { q: 'What is the slope of $e^{0.05t}$ at $t = 0$?', num: .05, tol: .0005, hint: '$k\\,e^{kt}$ with $k = 0.05$.', why: '$0.05 \\cdot e^0 = 0.05$. It starts with a growth of 5% per unit of time.' },
    { q: 'What is the slope of $\\ln x$ at $x = 4$?', num: .25, tol: .001, hint: '$1/x$.', why: '$1/4$. The larger $x$ is, the less one more changes its logarithm.' },
    { q: 'The number of orders falls by 3% a year. The value per order grows by 5%. How fast do sales grow, in percent (use the simple rule)?', num: 2, tol: .1, hint: 'Relative rates add up.', why: '$-3 + 5 = 2$. Exactly: $0.97 \\cdot 1.05 = 1.0185$, so 1.85%.' },
    { q: 'The cost of a pipe per year grows with the power 0.6 of its size. The size grows by 10%. By about how many percent does the cost grow?', num: 6, tol: .2, hint: 'The power is the elasticity.', why: '$0.6 \\cdot 10\\% = 6\\%$. Exactly: $1.1^{0.6} = 1.059$.' },
    { q: 'The speed of a truck is known only to 2%. The air resistance grows with the square of the speed. How uncertain is it, in percent?', num: 4, tol: .1, hint: 'A square doubles the percentage.', why: 'About $2 \\cdot 2\\% = 4\\%$.' },
    { q: 'You use the tangent for a convex curve such as the waiting line. Is the prediction too high or too low?', opts: [['Always too low, or exact', 'The curve bends upward, away from the tangent, on both sides.'], ['Too high for a step to the right, too low for a step to the left', 'Draw it. A bowl lies above its tangent everywhere.'], ['It depends on the unit', 'A unit does not change the shape.']] },
    { q: 'What is the second derivative of $5x^2 + 7x + 1$?', num: 10, tol: .01, hint: 'Take the slope twice.', why: 'First $10x + 7$, then 10. The bend is the same everywhere. This is what makes a parabola a parabola.' },
    { q: 'A report says: "The increase in our transport costs is getting smaller." What is certainly true?', opts: [['The costs still rise', '$f\' > 0$ and $f\'\' < 0$.'], ['The costs fall', 'Then the report would say "a decrease".'], ['The costs have reached their highest point', 'Not yet. This would need $f\' = 0$.']] },
    { q: 'One piece too many costs 2, one missing piece costs 8. What are the slopes of the cost to the left and to the right of the right order size?', opts: [['−8 and +2', 'Too few: each more piece saves 8. Too many: each more piece costs 2.'], ['−2 and +8', 'The other way round. On the left you have too few pieces.'], ['0 and 0', 'At a corner nothing is flat.']] },
    { q: 'A truck takes 20 pallets and costs 300. You have 40 pallets, two full trucks. What does pallet number 41 cost?', num: 300, tol: .1, hint: 'Is there a free place?', why: 'A third truck, 300. The next 19 pallets are free.' },
    { q: 'A program calculates a slope with $h = 10^{-15}$, and the result jumps around. Why?', opts: [['The two values are almost equal, and the difference consists of rounding errors', 'This noise is then divided by a tiny number.'], ['The curve bends too strongly', 'This is the problem of large steps.'], ['The function has no slope', 'It has one. The calculation does not see it.']] },
    { q: 'In the morning 50 pallets come in per hour and 30 go out. At noon 40 come in and 38 go out. When does the stock grow faster?', opts: [['In the morning', '20 per hour against 2 per hour.'], ['At noon', 'The stock is higher at noon, but it hardly grows any more.'], ['The same', 'Compare in minus out.']] },
    { q: 'New orders fall from 100 to 80 a week. The factory finishes 70 a week all the time. What does the backlog do?', opts: [['It rises, by 10 a week at the end', '$80 - 70 = 10$. The slope became smaller, but it is still positive.'], ['It falls, because orders fall', 'It would fall only if fewer than 70 orders came in.'], ['It stays the same', 'Then in and out would be equal.']] },
    { q: 'At 10 knots the slope of the trip cost is $37{,}500 - 75{,}000$. What should the captain do, if only cost counts?', opts: [['Sail faster', 'The slope is −37,500. One knot more saves money, because the days are more expensive than the fuel.'], ['Sail slower', 'This saves fuel, but the ship costs 30,000 every day.'], ['Keep the speed', 'Only if the slope is 0.']] },
    { q: 'Which sentence is best for the manager of the dock?', opts: [['"At 90% busy, each percentage point more adds about one truck to the line."', 'It has the place, the step and the unit. $L\'(0.9) = 100$, times 0.01.'], ['"The derivative at 0.9 is 100."', 'True. But nobody knows what to do with it.'], ['"More work means longer lines."', 'Everybody knew this before.']] }],
  essays: [
    { q: 'The head of a factory gets a bonus for a low cost per piece. The average cost is lowest at 200 pieces, where it is 12. A customer wants 80 more pieces and pays 15 each. Making them costs between 12 and 15.2 per extra piece, on average 13.6. The head says no, "because it makes our average worse". Explain in 70 to 120 words what is wrong, and how the bonus should be changed.', min: 35, answer: R`<p>He is right about the average. Each new piece costs more than 12, so the average cost goes up. But the average is not the goal. The company wants money.</p><p>The 80 pieces bring $80 \cdot 15 = 1{,}200$ and cost about $80 \cdot 13.6 = 1{,}088$ more. So the company earns 112 more if it says yes. The last pieces cost a little more than 15. The very best answer is to make about 75.</p><p>The bonus rewards the wrong thing. It pays him for saying no to good orders. Pay the bonus for the profit, or compare the price of each order with the cost of the additional pieces. The cost per piece is a useful number, but only between factories with the same amount.</p>`, points: ['You said that the average rises, and that this does not matter.', 'You compared the price with the cost of the additional pieces.', 'You calculated the gain, about 112.', 'You proposed a measure that rewards profit and not a low average.'] },
    { q: 'Write a message to the operations manager of the shipping company, 90 to 150 words. Today the ship sails at 18 knots. $K\'(18) \\approx 44{,}000$ dollars per knot and trip. The curve bends, so the second knot saves less. What do you propose, and what must be checked first?', min: 45, answer: R`<p>Dear Ms. Hoa,</p><p>I propose that we sail this route one or two knots slower. At 18 knots, each knot less saves about 44,000 dollars per trip: 67,500 dollars less for fuel, and 23,000 more because the trip takes longer. The second knot saves a little less than the first.</p><p>From 18 to 16 knots, the trip becomes about 1.7 days longer.</p><p>Three things must be checked before we change the schedule. Do customers accept the later arrival? Do we still reach the reserved time at the port? And how much fuel does our own ship really save at this speed? The usual formula promises too much for slow ships. Two test trips at 17 knots would give us our own number.</p><p>May I prepare the test with the captain?</p>`, points: ['The first sentence says what you propose.', 'You gave the saving with its unit: per knot and per trip.', 'You said that the saving becomes smaller with each knot.', 'You named the longer trip and its consequences.', 'You said that the fuel formula must be checked with real data.'] }],
  runs: [
    { task: 'Let the step disappear, and watch the number that is approached. Complete the function <code>change_per_step</code>: the change of the profit, divided by the step.', start: R`def profit(p):
    return (p - 14) * (180 - 3 * p)

def change_per_step(p, h):
    return 

for h in [5, 1, 0.5, 0.1, 0.01, 0.001]:
    print(h, round(change_per_step(30, h), 4))

print("formula:", 222 - 6 * 30)`, check: R`
assert change_per_step(30, 1) == 39, "At 30 with the step 1, the answer is 39."
assert abs(change_per_step(20, 0.001) - 102) < 0.01, "Use p and h, not fixed numbers."`, hint: '<code>(profit(p + h) - profit(p)) / h</code>', answer: R`def profit(p):
    return (p - 14) * (180 - 3 * p)

def change_per_step(p, h):
    return (profit(p + h) - profit(p)) / h

for h in [5, 1, 0.5, 0.1, 0.01, 0.001]:
    print(h, round(change_per_step(30, h), 4))

print("formula:", 222 - 6 * 30)`, done: 'Each number misses 42 by exactly $3h$. Change the 30 to 37, and you will see how the slope goes to 0.' },
    { task: 'Which change matters most? The cost per box of a route is <code>(fuel + driver) / (stops * boxes)</code>. Raise each input by 1%, one after the other, and print by how many percent the cost per box changes. Complete the line for the elasticity.', start: R`today = {"fuel": 60, "driver": 140, "stops": 40, "boxes": 3}

def cost_per_box(d):
    return (d["fuel"] + d["driver"]) / (d["stops"] * d["boxes"])

base = cost_per_box(today)
print("today:", round(base, 3))

elasticity = {}
for name in today:
    new = dict(today)                 # a copy, so that "today" stays as it is
    new[name] = today[name] * 1.01    # 1% more
    elasticity[name] = 
    print(name, round(elasticity[name], 2))`, check: R`
assert abs(elasticity["fuel"] - 0.3) < 0.01, "Fuel is 30% of the cost, so 1% more fuel gives 0.3% more cost."
assert abs(elasticity["stops"] + 0.99) < 0.01, "1% more stops: about 1% less per box. Did you give the answer in percent?"`, hint: 'The change in percent, for an input that changed by 1%: <code>(cost_per_box(new) / base - 1) * 100</code>', answer: R`today = {"fuel": 60, "driver": 140, "stops": 40, "boxes": 3}

def cost_per_box(d):
    return (d["fuel"] + d["driver"]) / (d["stops"] * d["boxes"])

base = cost_per_box(today)
print("today:", round(base, 3))

elasticity = {}
for name in today:
    new = dict(today)                 # a copy, so that "today" stays as it is
    new[name] = today[name] * 1.01    # 1% more
    elasticity[name] = (cost_per_box(new) / base - 1) * 100
    print(name, round(elasticity[name], 2))`, done: 'In a sum, the elasticity is the share of the cost: fuel 0.3, driver 0.7. In a product or a fraction it is the power, here −1. So 1% more boxes per stop helps more than 3% cheaper fuel. This small loop works for every model, also if you have no formula.' },
    { task: 'Find the best size of the step. The true slope of $e^x$ at 1 is $e$. Complete the central step, and look where the error is smallest.', start: R`import math

def forward(f, x, h):
    return (f(x + h) - f(x)) / h

def central(f, x, h):
    return 

true = math.exp(1)
print("step     forward     central")
for k in range(1, 15):
    h = 10 ** -k
    a = abs(forward(math.exp, 1, h) - true)
    b = abs(central(math.exp, 1, h) - true)
    print(f"1e-{k:02d}    {a:.1e}     {b:.1e}")`, check: R`
assert abs(central(lambda x: x ** 3, 2, 0.1) - 12.01) < 1e-9, "One step to the right, one to the left, and the distance between them is 2h."`, hint: '<code>(f(x + h) - f(x - h)) / (2 * h)</code>', answer: R`import math

def forward(f, x, h):
    return (f(x + h) - f(x)) / h

def central(f, x, h):
    return (f(x + h) - f(x - h)) / (2 * h)

true = math.exp(1)
print("step     forward     central")
for k in range(1, 15):
    h = 10 ** -k
    a = abs(forward(math.exp, 1, h) - true)
    b = abs(central(math.exp, 1, h) - true)
    print(f"1e-{k:02d}    {a:.1e}     {b:.1e}")`, done: 'Going down the table, the error first falls and then rises again. The forward step is best near $10^{-8}$, the central step near $10^{-5}$ or $10^{-6}$, and it is about a thousand times more exact there.' }],
  drills: [
    /* Part 1: 0-4 */
    { s: 'Change per step', make: r => { const a = r.int(1, 6), b = r.int(2, 20), x = r.int(1, 9), h = r.pick([1, 2, 5, .5]), f = v => a * v * v + b * v, v = (f(x + h) - f(x)) / h; return { q: `$f(x) = ${a === 1 ? '' : a}x^2 + ${b}x$. What is the change per step from $x = ${x}$ with the step $h = ${h}$?`, num: v, tol: .01, hint: 'Both values, the difference, divided by $h$.', steps: [`$f(${x}) = ${plain(f(x), 2)}$ and $f(${x + h}) = ${plain(f(x + h), 2)}$`, `$${plain(f(x + h) - f(x), 2)} / ${h} = ${plain(v, 2)}$`] }; } },
    { s: 'Slope of a parabola', make: r => { const a = r.int(1, 5) * (r.int(0, 1) ? -1 : 1), b = r.int(10, 90), x = r.int(1, 12); return { q: `$f(x) = ${a === 1 ? '' : a === -1 ? '-' : a}x^2 + ${b}x$. The change per step is $${2 * a}x + ${b} ${a === 1 ? '+ ' : a === -1 ? '- ' : sg(a)}h$. What is the slope at $x = ${x}$?`, num: 2 * a * x + b, tol: .01, hint: 'Let $h$ become 0, then put in $x$.', steps: [`$f'(x) = ${2 * a}x + ${b}$`, `$${2 * a} \\cdot ${x} + ${b} = ${2 * a * x + b}$`] }; } },
    { s: 'Predict with the tangent', make: r => { const f = r.int(20, 90) * 10, d = r.int(2, 30) * (r.int(0, 1) ? -1 : 1), h = r.pick([.2, .5, 1.5, 2, 3]); return { q: `Today a cost is ${f}, and its slope is ${plain(d)} per unit. What do you expect if the input grows by ${h}?`, num: f + d * h, tol: .01, hint: 'Value plus slope times step.', steps: [`$${f} ${sg(d)} \\cdot ${h} = ${plain(f + d * h, 1)}$`] }; } },
    { s: 'When is the shelf empty?', make: r => { const d = r.int(3, 40) * 5, n = r.int(6, 40), c = r.int(1, 6) * 5; return { q: `The stock is ${fmt(d * n)} pieces. Every day ${d + c} go out and ${c} come in. After how many days is the shelf empty?`, num: n, tol: .05, hint: 'First the slope: in minus out.', steps: [`Slope: $${c} - ${d + c} = -${d}$ per day`, `$${plain(d * n)} / ${d} = ${n}$ days`] }; } },
    { s: 'Slope from two points', make: r => { const m = r.int(2, 30), x = r.int(5, 60), k = r.int(2, 9), y = r.int(100, 900); return { q: `A truck used ${y} liters of fuel after ${x} trips and ${y + m * k} liters after ${x + k} trips. What is the average slope, in liters per trip?`, num: m, tol: .01, hint: 'Rise divided by run.', steps: [`$(${y + m * k} - ${y}) / (${x + k} - ${x}) = ${m * k} / ${k} = ${m}$`] }; } },
    /* Part 2: 5-9 */
    { s: 'Power rule', make: r => { const n = r.int(3, 5), a = r.int(2, 6), x = r.int(1, 3); return { q: `What is the slope of $${a}x^${n}$ at $x = ${x}$?`, num: a * n * x ** (n - 1), tol: .01, hint: 'The power comes to the front, and becomes one smaller.', steps: [`$${a} \\cdot ${n} \\cdot x^{${n - 1}} = ${a * n}x^{${n - 1}}$`, `At ${x}: $${a * n * x ** (n - 1)}$`] }; } },
    { s: 'A cost with a fraction', make: r => { const h = r.int(1, 6), x = r.pick([5, 10, 20]), A = r.int(2, 30) * x * x / 5; return { q: `$K(Q) = \\frac{${plain(A)}}{Q} + ${h}Q$. What is $K'(${x})$?`, num: h - A / x / x, tol: .01, hint: 'The slope of $\\frac{1}{Q}$ is $-\\frac{1}{Q^2}$.', steps: [`$K'(Q) = -\\frac{${plain(A)}}{Q^2} + ${h}$`, `$-${plain(A / x / x, 1)} + ${h} = ${plain(h - A / x / x, 1)}$`] }; } },
    { s: 'Marginal cost', make: r => { const F = r.int(3, 30) * 100, a = r.int(2, 20), b = r.pick([.01, .02, .05, .1]), q = r.int(5, 40) * 10; return { q: `The total cost is $${F} + ${a}q + ${b}q^2$. What is the marginal cost at ${q} pieces?`, num: a + 2 * b * q, tol: .01, hint: 'The slope of the cost. The fixed part disappears.', steps: [`$C'(q) = ${a} + ${plain(2 * b, 2)}q$`, `$${a} + ${plain(2 * b * q, 1)} = ${plain(a + 2 * b * q, 1)}$`] }; } },
    { s: 'Product rule', make: r => { const f = r.int(2, 12), g = r.int(2, 12), a = r.int(-4, 5), b = r.int(-4, 5); return { q: `At one point $f = ${f}$, $f' = ${a}$, $g = ${g}$ and $g' = ${b}$. What is $(fg)'$?`, num: a * g + f * b, tol: .01, hint: '$f\'g + fg\'$', steps: [`$${a} \\cdot ${g} + ${f} \\cdot (${b}) = ${a * g + f * b}$`] }; } },
    { s: 'What does a higher price bring?', make: r => { const q = r.int(8, 60) * 10, p = r.int(4, 40) * 5, k = r.int(1, 6); return { q: `At the price ${p} a shop sells ${q} pieces a week. One more in price loses ${k} ${k > 1 ? 'customers' : 'customer'}. What is the slope of the revenue?`, num: q - k * p, tol: .01, hint: '$q + p\\,q\'$', steps: [`Gain: ${q}`, `Loss: $${k} \\cdot ${p} = ${k * p}$`, `$${q} - ${k * p} = ${q - k * p}$`] }; } },
    /* Part 3: 10-14 */
    { s: 'Chain rule', make: r => { const a = r.int(2, 5), b = r.int(1, 6), n = r.int(2, 4), x = r.int(0, 2), u = a * x + b; return { q: `What is the slope of $(${a}x + ${b})^${n}$ at $x = ${x}$?`, num: n * u ** (n - 1) * a, tol: .01, hint: 'The outer slope, times the slope of the inside.', steps: [`Inside: $u = ${u}$ with the slope ${a}`, `$${n} \\cdot ${u}^{${n - 1}} \\cdot ${a} = ${n * u ** (n - 1) * a}$`] }; } },
    { s: 'A chain of effects', make: r => { const a = r.int(2, 20), b = r.int(2, 9), c = r.pick([.5, 1.5, 2, 3, 5]); return { q: `One more order means ${b} more picks. One more pick means ${a} seconds of work. One second costs ${c} cents. How many cents does one more order cost?`, num: a * b * c, tol: .01, hint: 'Slopes along a chain are multiplied.', steps: [`$${b} \\cdot ${a} \\cdot ${c} = ${plain(a * b * c, 1)}$`] }; } },
    { s: 'Quotient rule', make: r => { const g = r.pick([2, 4, 5, 10]), f = r.int(2, 20), a = r.int(1, 8), b = r.int(1, 5); return { q: `At one point $f = ${f}$, $f' = ${a}$, $g = ${g}$ and $g' = ${b}$. What is $\\left(\\frac{f}{g}\\right)'$? Two decimals.`, num: (a * g - f * b) / g / g, tol: .006, hint: '$\\frac{f\'g - fg\'}{g^2}$', steps: [`$\\frac{${a} \\cdot ${g} - ${f} \\cdot ${b}}{${g}^2} = \\frac{${a * g - f * b}}{${g * g}} = ${plain((a * g - f * b) / g / g, 3)}$`] }; } },
    { s: 'Lowest average cost', make: r => { const b = r.pick([1, 2, 4, 5]), q = r.int(4, 30) * 5, F = b * q * q, a = r.int(3, 30); return { q: `The total cost is $${plain(F)} + ${a}q + ${b === 1 ? '' : b}q^2$. At which amount is the cost per piece lowest?`, num: q, tol: .05, hint: 'Marginal cost = average cost.', steps: [`$${a} + ${2 * b}q = \\frac{${plain(F)}}{q} + ${a} + ${b === 1 ? '' : b}q$`, `$${b === 1 ? '' : b}q^2 = ${plain(F)}$, so $q = ${q}$`] }; } },
    { s: 'Up or down?', make: r => { const n = r.int(10, 60), A = r.int(20, 80), m = A + r.int(5, 40) * (r.int(0, 1) ? 1 : -1); return { q: `${n} pieces cost ${A} on average. The next one costs ${m}. What is the new average? Two decimals.`, num: (n * A + m) / (n + 1), tol: .011, hint: 'New total, divided by one more piece.', steps: [`$(${n} \\cdot ${A} + ${m}) / ${n + 1} = ${plain((n * A + m) / (n + 1), 2)}$`, `The simple formula: $\\frac{${m} - ${A}}{${n}} = ${plain((m - A) / n, 2)}$ per piece`] }; } },
    /* Part 4: 15-19 */
    { s: 'Slope of an exponential', make: r => { const A = r.int(2, 40) * 10, k = r.pick([.02, .05, .1, .2, .5]); return { q: `$f(t) = ${A}\\,e^{${k}t}$. What is the slope at $t = 0$?`, num: A * k, tol: .01, hint: '$k$ times the value.', steps: [`$f'(t) = ${k} \\cdot ${A}\\,e^{${k}t}$`, `At 0: $${plain(A * k, 1)}$`] }; } },
    { s: 'Rates add up', make: r => { const a = r.int(-6, 9), b = r.int(-6, 9), w = r.int(0, 1); return { q: w ? `Sales change by ${plain(a)}% a year, the stock by ${plain(b)}%. By about how many percent do the turns (sales divided by stock) change?` : `The number of orders changes by ${plain(a)}% a year, the value per order by ${plain(b)}%. By about how many percent do sales change?`, num: w ? a - b : a + b, tol: .05, hint: w ? 'For a fraction, subtract.' : 'For a product, add.', steps: [`$${plain(a)} ${w ? '-' : '+'} (${plain(b)}) = ${plain(w ? a - b : a + b)}$`] }; } },
    { s: 'The power is the elasticity', make: r => { const k = r.pick([.5, .7, 2, 3, -1, -1.5, -2.6]), x = r.int(1, 4); return { q: `$y = 80\\,x^{${k}}$. The input grows by ${x}%. By about how many percent does $y$ change?`, num: k * x, tol: .02, hint: 'Power times percentage.', steps: [`$${k} \\cdot ${x}\\% = ${plain(k * x, 1)}\\%$`] }; } },
    { s: 'Elasticity from the slope', make: r => { const p = r.int(2, 20) * 10, q = r.int(2, 30) * 20, e = r.pick([-.5, -.8, -1.2, -1.5, -2, -3]), d = e * q / p; return { q: `At the price ${p} the demand is ${q}, and its slope is $${plain(d, 3)}$. What is the elasticity? One decimal.`, num: e, tol: .051, hint: 'Slope times $p/q$.', steps: [`$${plain(d, 3)} \\cdot \\frac{${p}}{${q}} = ${e}$`] }; } },
    { s: 'How long until it is larger?', make: r => { const k = r.pick([.02, .03, .05, .07, .1, .14]), m = r.pick([2, 3, 4]), n = { 2: 'doubled', 3: 'become three times as large', 4: 'become four times as large' }[m], g = plain(Math.log(m), 3); return { q: `Demand grows like $e^{${k}t}$, with $t$ in months. After how many months has it ${n}? One decimal. ($\\ln ${m} = ${g}$)`, num: Math.log(m) / k, tol: .06, hint: `Solve $e^{kt} = ${m}$.`, steps: [`$${k}t = ${g}$`, `$t = ${plain(Math.log(m) / k, 1)}$`] }; } },
    /* Part 5: 20-24 */
    { s: 'The line at the dock', make: r => { const u = r.pick([.5, .6, .7, .75, .8, .85, .9, .95]), d = r.int(1, 3), v = d / 100 / (1 - u) ** 2; return { q: `A dock is busy for ${pc(u)} of its time. The slope of the line is $\\frac{1}{(1 - u)^2}$. About how many more trucks wait if it becomes ${d} percentage ${d > 1 ? 'points' : 'point'} busier? Two decimals.`, num: v, tol: .011, hint: `The step is ${d / 100}.`, steps: [`Slope: $1 / ${plain((1 - u) ** 2, 4)} = ${plain(1 / (1 - u) ** 2, 1)}$`, `Times ${d / 100}: ${plain(v, 2)}`] }; } },
    { s: 'Error of a measurement', make: r => { const n = r.pick([2, 3]), e = r.pick([.5, .8, 1, 1.2, 1.5, 2, 2.5, 3]); return { q: `A side is measured with an error of ${e}%. ${n === 2 ? 'The area uses its square.' : 'The volume uses its cube.'} About how large is the error of the ${n === 2 ? 'area' : 'volume'}, in percent?`, num: n * e, tol: .02, hint: 'Power times percentage.', steps: [`$${n} \\cdot ${e}\\% = ${plain(n * e, 1)}\\%$`] }; } },
    { s: 'Second derivative', make: r => { const a = r.int(1, 4), b = r.int(-6, 6) || 2, x = r.int(1, 5); return { q: `$f(x) = ${a === 1 ? '' : a}x^3 ${sg(b)}x^2$. What is $f''(${x})$?`, num: 6 * a * x + 2 * b, tol: .01, hint: 'Take the slope twice.', steps: [`$f' = ${3 * a}x^2 ${sg(2 * b)}x$`, `$f'' = ${6 * a}x ${sg(2 * b)}$, at ${x}: ${6 * a * x + 2 * b}`] }; } },
    { s: 'Prediction with a bend', make: r => { const f = r.int(10, 60) * 10, d = r.int(-20, 30), c = r.int(1, 9) * 4, h = r.pick([.5, 1, 2]); return { q: `$f = ${f}$, $f' = ${d}$ and $f'' = ${c}$. What does the prediction with the bend give for a step of ${h}?`, num: f + d * h + c * h * h / 2, tol: .01, hint: '$f + f\'h + \\frac{1}{2}f\'\'h^2$', steps: [`$${f} ${sg(d)} \\cdot ${h} + \\frac{1}{2} \\cdot ${c} \\cdot ${h * h}$`, `$= ${plain(f + d * h + c * h * h / 2, 1)}$`] }; } },
    { s: 'One more piece, exactly', make: r => { const a = r.int(3, 20), b = r.pick([.01, .02, .05]), q = r.int(5, 30) * 10; return { q: `$C(q) = ${a}q + ${b}q^2$. What does piece number ${q + 1} cost exactly, so $C(${q + 1}) - C(${q})$?`, num: a + b * (2 * q + 1), tol: .0051, hint: `$(q + 1)^2 - q^2 = 2q + 1$`, steps: [`$${a} + ${b} \\cdot ${2 * q + 1} = ${plain(a + b * (2 * q + 1), 2)}$`, `The derivative gives ${plain(a + 2 * b * q, 2)}. The difference is only ${b}.`] }; } },
    /* Part 6: 25-28 */
    { s: 'The cost at a corner', make: r => { const h = r.int(1, 6), b = r.int(7, 25), D = r.int(10, 80), w = r.int(0, 1), e = r.int(2, 9), Q = w ? D + e : D - e; return { q: `Too much costs ${h} per piece, too little costs ${b}. You ordered ${Q}, and ${D} were needed. What did the mistake cost?`, num: e * (w ? h : b), tol: .01, hint: 'First: too much or too little?', steps: [`${e} pieces too ${w ? 'many' : 'few'}`, `$${e} \\cdot ${w ? h : b} = ${e * (w ? h : b)}$`] }; } },
    { s: 'Stairs', make: r => { const c = r.pick([12, 16, 20, 24, 33]), k = r.int(1, 5), p = r.int(10, 60) * 10, q = c * k - r.int(1, 6), m = r.int(7, 11); return { q: `A truck takes ${c} pallets and costs ${p}. Today you have ${q}. A customer wants to add ${m} pallets. How much more do the trucks cost?`, num: (Math.ceil((q + m) / c) - Math.ceil(q / c)) * p, tol: .01, hint: 'Count the trucks before and after.', steps: [`Before: ${Math.ceil(q / c)} ${Math.ceil(q / c) > 1 ? 'trucks' : 'truck'}. After: ${Math.ceil((q + m) / c)}`, `$${Math.ceil((q + m) / c) - Math.ceil(q / c)} \\cdot ${p} = ${(Math.ceil((q + m) / c) - Math.ceil(q / c)) * p}$`] }; } },
    { s: 'The slope from far away', make: r => { const c = r.pick([12, 20, 25, 30]), m = r.int(8, 30), n = r.int(2, 9) * 100; return { q: `A truck takes ${c} pallets and costs ${c * m}. Next year there will be ${fmt(n)} more pallets. About how much more will transport cost?`, num: n * m, tol: m * c, hint: 'Cost per pallet of a full truck.', steps: [`$${c * m} / ${c} = ${m}$ per pallet`, `$${n} \\cdot ${m} = ${n * m}$`] }; } },
    { s: 'Central step', make: r => { const h = r.pick([.5, 1, 2]), a = r.int(20, 90) * 10, d = r.int(3, 40), e = r.int(1, 9); return { q: `A simulation gives the cost ${plain(a + d * h + e, 1)} for the input $20 + ${h}$, and ${plain(a - d * h + e, 1)} for $20 - ${h}$. What is the slope at 20?`, num: d, tol: .01, hint: 'The distance between the two points is $2h$.', steps: [`$(${plain(a + d * h + e, 1)} - ${plain(a - d * h + e, 1)}) / ${2 * h} = ${d}$`] }; } },
    /* Part 7: 29-33 */
    { s: 'In minus out', make: r => { const i = r.int(20, 90), o = r.int(20, 90), S = r.int(20, 60) * 10, t = r.int(2, 6); return { q: `The stock is ${S} pallets. Now ${i} come in per hour, and ${o} go out. What is the stock after ${t} hours?`, num: S + (i - o) * t, tol: .01, hint: 'Slope times time.', steps: [`Slope: $${i} - ${o} = ${plain(i - o)}$ per hour`, `$${S} ${sg(i - o)} \\cdot ${t} = ${S + (i - o) * t}$`] }; } },
    { s: 'When is the stock highest?', make: r => { const o = r.int(3, 9) * 10, k = r.int(2, 9), t = r.int(3, 12), i = o + k * t; return { q: `At the time $t$ (in hours), $${i} - ${k}t$ pallets come in per hour. All the time ${o} go out per hour. After how many hours is the stock highest?`, num: t, tol: .01, hint: 'In = out.', steps: [`$${i} - ${k}t = ${o}$`, `$t = ${i - o} / ${k} = ${t}$`] }; } },
    { s: 'One knot more', make: r => { const v = r.pick([10, 12, 15, 16, 20]), a = r.int(4, 20) * 100, B = r.int(2, 9) * 1e6, s = 2 * a * v - B / v / v; return { q: `The cost of a trip is $${a}v^2 + \\frac{${plain(B)}}{v}$. What is its slope at $v = ${v}$? Round to whole numbers.`, num: s, tol: 1, hint: `$${2 * a}v - \\frac{${plain(B)}}{v^2}$`, steps: [`$${plain(2 * a * v)} - ${plain(B / v / v)} = ${plain(s)}$`, s > 0 ? 'Positive: slower is cheaper.' : 'Negative: faster is cheaper.'] }; } },
    { s: 'Accept the order?', make: r => { const a = r.int(5, 20), b = r.pick([.01, .02, .05]), q = r.int(10, 40) * 10; return { q: `The cost is $C(q) = 900 + ${a}q + ${b}q^2$. You make ${q} pieces today. What is the lowest price for a few more pieces at which you do not lose money?`, num: a + 2 * b * q, tol: .01, hint: 'The marginal cost, not the average.', steps: [`$C'(${q}) = ${a} + ${plain(2 * b, 2)} \\cdot ${q} = ${plain(a + 2 * b * q, 1)}$`] }; } },
    { s: 'The backlog', make: r => { const o = r.int(40, 90), i = o + r.int(3, 20), B = r.int(5, 30) * 10, w = r.int(3, 9); return { q: `The backlog is ${B} orders. New orders have fallen to ${i} a week. The factory finishes ${o} a week. What is the backlog in ${w} weeks?`, num: B + (i - o) * w, tol: .01, hint: 'It still grows, if more comes in than goes out.', steps: [`$${i} - ${o} = +${i - o}$ a week`, `$${B} + ${i - o} \\cdot ${w} = ${B + (i - o) * w}$`] }; } }],
  quiz: [
    { q: 'What is a derivative, in one sentence?', opts: [['The number that the change per step approaches when the step becomes smaller and smaller', 'It is the slope at one point.'], ['The change of the function for a step of 1', 'Close, but only a line gives exactly this.'], ['The height of the graph at a point', 'This is the value. The derivative says how fast it changes.']] },
    { q: '$f(x) = 2x^3 - 5x + 9$. What is $f\'(2)$?', num: 19, tol: .01, hint: '$6x^2 - 5$', why: '$6 \\cdot 4 - 5 = 19$. The 9 disappears.' },
    { q: 'The cost of an order size is $K(Q) = \\frac{6000}{Q} + 0.6Q$. What is $K\'(50)$?', num: -1.8, tol: .01, hint: '$-\\frac{6000}{Q^2} + 0.6$', why: '$-2.4 + 0.6 = -1.8$. One more piece per order still saves 1.8, so 50 is too small.' },
    { q: 'At the price 80 you sell 100 pieces. One more in price loses 2 customers. What does a slightly higher price do to the revenue?', opts: [['It lowers it', '$100 - 2 \\cdot 80 = -60$ per 1.'], ['It raises it', 'You gain 100, but you lose 160.'], ['Nothing', 'Only at $\\varepsilon = -1$.']] },
    { q: '$y = (x^2 + 1)^2$. What is the slope at $x = 1$?', num: 8, tol: .01, hint: 'Outside $2u$, inside $2x$.', why: '$2 \\cdot 2 \\cdot 2 = 8$.' },
    { q: 'The marginal cost is 9, the average cost is 11. You make a little more. What happens?', opts: [['The average cost falls', 'The new pieces are cheaper than the average.'], ['The average cost rises', 'This needs a marginal cost above 11.'], ['The marginal cost becomes 11', 'Nothing in the question says so.']] },
    { q: 'Why is $e$ used as the base for growth?', opts: [['Because $e^x$ is its own slope, without an extra factor', 'For the base 2 the factor is 0.69, for 3 it is 1.10.'], ['Because demand always grows by the factor 2.718', 'Demand grows by whatever it grows.'], ['Because it makes the numbers smaller', 'It does not.']] },
    { q: 'The turns are sales divided by stock. Sales grow by 4%, the stock grows by 7%. By about how many percent do the turns change?', num: -3, tol: .15, hint: 'Subtract the rates.', why: '$4 - 7 = -3$. Exactly: $1.04/1.07 = 0.972$.' },
    { q: 'A process is busy for 95% of its time. $L = \\frac{u}{1-u}$. About how many more jobs wait if it becomes 1 percentage point busier? Use the slope.', num: 4, tol: .05, hint: '$\\frac{1}{(1 - u)^2} \\cdot 0.01$', why: '$400 \\cdot 0.01 = 4$. The truth is 5, because the curve bends upward.' },
    { q: 'Where does the cost "2 per piece too many, 9 per piece too few" have its lowest point?', opts: [['At the corner, where the order equals the demand', 'The slopes there are −9 and +2. Zero lies between them.'], ['Where the derivative is 0', 'It is never 0.'], ['It has none', 'The cost is 0 at the corner and positive everywhere else.']] },
    { q: 'A computer needs the slope of a complicated formula. Which way is best?', opts: [['A central step of medium size', 'Too large: the bend disturbs. Too small: the rounding disturbs.'], ['A forward step, as small as the computer allows', 'Then only rounding errors are left.'], ['A forward step of 1', 'The size depends on the function.']] },
    { q: 'The deliveries into a warehouse are highest at 9 o\'clock. Until 14 o\'clock more comes in than goes out. When is the stock highest?', opts: [['At 14 o\'clock', 'There, in and out are equal.'], ['At 9 o\'clock', 'There it grows fastest.'], ['At the end of the day', 'After 14 o\'clock more goes out.']] },
    { q: 'The total cost is $400 + 6q + 0.01q^2$. A customer offers 12 per piece. Up to which amount is one more piece worth making?', num: 300, tol: .5, hint: 'Marginal cost = price.', why: '$6 + 0.02q = 12$, so $q = 300$.' }],
  handoff: ['t8', 'You can now read the slope of almost every function. Next comes the most famous use of it: at the best point, the slope is zero. But not every flat place is a best point, and some best points are not flat.'],
  figs: {
    secant(b) { figure(b, 'From two points to one', 'Profit of the fruit stall. Move the second point to the first one.'); let p = 30, h = 14; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 300, w => { const F = frame(w, 300, [15, 60, [20, 30, 40, 50, 60], 'price'], [0, 1800, [0, 500, 1000, 1500], 'profit per day']), s = h ? (gain(p + h) - gain(p)) / h : gainS(p), Lx = v => gain(p) + s * (v - p), lim = v => Math.max(15, Math.min(60, v)), at = y => p + (y - gain(p)) / s, a = s > 0 ? lim(at(0)) : lim(at(1800)), z = s > 0 ? lim(at(1800)) : lim(at(0)), [u, t] = Math.abs(s) < 1 ? [15, 60] : [a, z]; return F.grid + `<path d="${F.curve(gain)}" fill="none" stroke="var(--teal)" stroke-width="4"/><path data-k="s" d="M${F.X(u).toFixed(1)} ${F.Y(Lx(u)).toFixed(1)}L${F.X(t).toFixed(1)} ${F.Y(Lx(t)).toFixed(1)}" stroke="var(--hot)" stroke-width="3"/><circle data-k="b" cx="${F.X(p + h)}" cy="${F.Y(gain(p + h))}" r="7" fill="var(--hot)"/><circle data-k="a" cx="${F.X(p)}" cy="${F.Y(gain(p))}" r="8" fill="var(--navy)" stroke="var(--mist)" stroke-width="2"/>`; }, 'Profit curve with a line through two points'), go = () => { draw(); say.innerHTML = h ? `Step <b>${fmt(h, 1)}</b>. Change per 1: <b>${fmt((gain(p + h) - gain(p)) / h, 1)}</b>. The disturbance is $−3h$, here ${fmt(-3 * h, 1)}.`.replace(/\$/g, '') : `The step is gone. The line is now the tangent, and its slope is <b>${fmt(gainS(p))}</b>. ${gainS(p) > 0 ? 'A higher price brings more profit here.' : gainS(p) < 0 ? 'A higher price loses profit here.' : 'Flat: this is the top.'}`; }; b.append(legend([['Profit', 'var(--teal)'], ['Line through the two points', 'var(--hot)']])); controls(b, range('Step h', { min: 0, max: 14, step: .5, value: h, show: v => fmt(v, 1) }, v => { h = v; go(); }), range('Price', { min: 20, max: 45, value: p }, v => { p = v; go(); })); b.append(say); go(); },
    rect(b) { figure(b, 'Price times quantity', 'The area is the revenue. Raise the price of the stall and watch the two strips.'); let h = 6; const p = 30, q0 = 90, say = el('<p class="say" role="status"></p>'), draw = plot(b, 280, w => { const X = v => 50 + v / 104 * (w - 64), Y = v => 246 - v / 44 * 226, q = q0 - 3 * h; return `<rect data-k="a" x="${X(0)}" y="${Y(p)}" width="${X(q) - X(0)}" height="${Y(0) - Y(p)}" fill="var(--teal)" opacity=".45"/><rect data-k="l" x="${X(q)}" y="${Y(p)}" width="${X(q0) - X(q)}" height="${Y(0) - Y(p)}" fill="var(--hot)" opacity=".5"/><rect data-k="g" x="${X(0)}" y="${Y(p + h)}" width="${X(q) - X(0)}" height="${Y(p) - Y(p + h)}" fill="var(--navy)" opacity=".75"/><path d="M50 14V246H${w - 12}" fill="none" stroke="var(--line)" stroke-width="2"/><text x="44" y="${Y(p) + 5}" text-anchor="end">30</text><text x="58" y="12">price</text><text x="${X(q0)}" y="266" text-anchor="middle">90 cups</text>`; }, 'Rectangle of price times quantity'), go = () => { draw(); const g = h * (q0 - 3 * h), l = 3 * h * p; say.innerHTML = h ? `Price ${p + h}: <b>+${fmt(g)}</b> from the customers who stay, <b>−${fmt(l)}</b> from the ${3 * h} who go. Together ${g - l > 0 ? '+' : ''}${fmt(g - l)}. Per 1 of price: ${fmt((g - l) / h, 1)}. The smaller the step, the closer this comes to 90 − 90 = 0.` : 'No step, no change.'; }; b.append(legend([['More from each customer', 'var(--navy)'], ['Lost customers', 'var(--hot)']])); controls(b, range('Raise the price by', { min: 0, max: 12, value: h }, v => { h = v; go(); })); b.append(say); go(); },
    average(b) { figure(b, 'The next piece pulls the average', 'Cost of a factory: 800 + 4q + 0.02q².'); let q = 80; const A = v => 800 / v + 4 + .02 * v, M = v => 4 + .04 * v, say = el('<p class="say" role="status"></p>'), draw = plot(b, 290, w => { const F = frame(w, 290, [30, 400, [50, 100, 200, 300, 400], 'pieces'], [0, 30, [0, 10, 20, 30], 'cost per piece']); return F.grid + `<path d="${F.curve(A)}" fill="none" stroke="var(--teal)" stroke-width="4"/><path d="${F.curve(M)}" fill="none" stroke="var(--navy)" stroke-width="3"/><path data-k="v" d="M${F.X(q)} ${F.Y(A(q))}V${F.Y(M(q))}" stroke="var(--hot)" stroke-width="3"/><circle data-k="a" cx="${F.X(q)}" cy="${F.Y(A(q))}" r="7" fill="var(--teal)"/><circle data-k="m" cx="${F.X(q)}" cy="${F.Y(M(q))}" r="7" fill="var(--navy)"/>`; }, 'Average and marginal cost'), go = () => { draw(); const d = M(q) - A(q); say.innerHTML = `At ${q} pieces: average <b>${fmt(A(q), 1)}</b>, the next piece <b>${fmt(M(q), 1)}</b>. ${Math.abs(d) < .05 ? 'They are equal. This is the lowest average.' : d < 0 ? 'The next piece is cheaper, so the average still falls.' : 'The next piece is more expensive, so the average rises.'}`; }; b.append(legend([['Average cost', 'var(--teal)'], ['Cost of the next piece', 'var(--navy)']])); controls(b, range('Pieces', { min: 40, max: 400, step: 10, value: q }, v => { q = v; go(); })); b.append(say); go(); },
    dock(b) { figure(b, 'The curve bends away', 'Trucks in line at a dock. The prediction uses only the slope at your starting point.'); let u = .8, h = .1; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 300, w => { const F = frame(w, 300, [.4, 1, [.4, .5, .6, .7, .8, .9, 1], 'share of time that the dock is busy', v => fmt(v * 100) + '%'], [0, 30, [0, 10, 20, 30], 'trucks in line']), T = v => LQ(u) + (v - u) / (1 - u) ** 2, e = Math.min(.97, u + h), end = Math.min(1, u + (30 - LQ(u)) * (1 - u) ** 2), st = Math.max(.4, u - LQ(u) * (1 - u) ** 2); return F.grid + `<path d="${F.curve(LQ, .4, .967)}" fill="none" stroke="var(--teal)" stroke-width="4"/><path data-k="t" d="M${F.X(st)} ${F.Y(T(st))}L${F.X(end)} ${F.Y(T(end))}" stroke="var(--navy)" stroke-width="2.5" stroke-dasharray="7 5"/><path data-k="e" d="M${F.X(e)} ${F.Y(T(e))}V${F.Y(Math.min(30, LQ(e)))}" stroke="var(--hot)" stroke-width="4"/><circle data-k="s" cx="${F.X(u)}" cy="${F.Y(LQ(u))}" r="7" fill="var(--navy)"/><circle data-k="x" cx="${F.X(e)}" cy="${F.Y(Math.min(30, LQ(e)))}" r="7" fill="var(--hot)"/>`; }, 'Queue length and its tangent'), go = () => { draw(); const e = Math.min(.97, u + h), t = LQ(u) + (e - u) / (1 - u) ** 2; say.innerHTML = `From ${pc(u)} to ${pc(e)}. Predicted: <b>${fmt(t, 1)}</b> trucks. True: <b>${fmt(LQ(e), 1)}</b>. The prediction misses ${fmt(LQ(e) - t, 1)}.`; }; b.append(legend([['True line', 'var(--teal)'], ['Prediction with the slope', 'var(--navy)'], ['Error', 'var(--hot)']])); controls(b, range('Busy today', { min: .5, max: .92, step: .01, value: u, show: v => pc(v) }, v => { u = v; go(); }), range('More work', { min: .01, max: .15, step: .01, value: h, show: v => '+' + fmt(v * 100) + ' points' }, v => { h = v; go(); })); b.append(say); go(); },
    corner(b) { figure(b, 'A point without a slope', '100 pieces are needed. What does your order cost?'); let k = 3, m = 0; const h = 2, D = 100, say = el('<p class="say" role="status"></p>'), c = v => v > D ? h * (v - D) : k * h * (D - v), draw = plot(b, 280, w => { const F = frame(w, 280, [50, 150, [50, 75, 100, 125, 150], 'ordered pieces'], [-100, 300, [0, 100, 200, 300], 'cost of the mistake']), t = v => m * (v - D), cl = v => Math.max(-100, Math.min(300, v)), a = m ? Math.max(50, Math.min(150, D + (m > 0 ? -100 : 300) / m)) : 50, z = m ? Math.min(150, Math.max(50, D + (m > 0 ? 300 : -100) / m)) : 150; return F.grid + `<path d="M${F.X(Math.max(50, D - 300 / (k * h)))} ${F.Y(Math.min(300, k * h * 50))}L${F.X(D)} ${F.Y(0)}L${F.X(150)} ${F.Y(h * 50)}" fill="none" stroke="var(--teal)" stroke-width="4" stroke-linejoin="round"/><path data-k="t" d="M${F.X(a)} ${F.Y(cl(t(a)))}L${F.X(z)} ${F.Y(cl(t(z)))}" stroke="var(--${m >= -k * h && m <= h ? 'navy' : 'hot'})" stroke-width="3"/><circle cx="${F.X(D)}" cy="${F.Y(0)}" r="7" fill="var(--navy)"/>`; }, 'Cost with a corner and a line through it'), go = () => { draw(); say.innerHTML = m >= -k * h && m <= h ? `A line with the slope <b>${fmt(m)}</b> only touches the graph from below. This works for every slope from −${k * h} to ${h}. ${m === 0 ? 'The flat line is one of them. So the corner is the lowest point.' : ''}` : `A line with the slope <b>${fmt(m)}</b> cuts into the graph. It is ${m > 0 ? 'steeper than the right side' : 'steeper than the left side'}.`; }; b.append(legend([['Cost', 'var(--teal)'], ['Line through the corner', 'var(--navy)']])); controls(b, range('Slope of the line', { min: -12, max: 6, value: m, show: v => fmt(v) }, v => { m = v; go(); }), seg('A missing piece costs', [['1', 'Missing: 2'], ['3', 'Missing: 6'], ['5', 'Missing: 10']], '3', v => { k = +v; go(); })); b.append(say); go(); },
    noise(b) { figure(b, 'The best step is in the middle', 'Error of the calculated slope of eˣ at x = 1. Both axes are logarithmic.'); const E = Math.E, f = Math.exp, pts = c => { const o = []; for (let k = 1; k <= 14; k += .25) { const h = 10 ** -k, v = c ? (f(1 + h) - f(1 - h)) / (2 * h) : (f(1 + h) - f(1)) / h; o.push([k, Math.max(-12, Math.log10(Math.abs(v - E) + 1e-13))]); } return o; }, a = pts(0), z = pts(1); let k = 6; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 300, w => { const F = frame(w, 300, [1, 14, [1, 3, 5, 7, 9, 11, 13], 'size of the step (smaller to the right)', v => '10⁻' + ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹', '¹⁰', '¹¹', '¹²', '¹³'][v]], [-12, 1, [-12, -9, -6, -3, 0], 'error', v => v ? '10⁻' + { 3: '³', 6: '⁶', 9: '⁹', 12: '¹²' }[-v] : '1']); return F.grid + `<path data-k="k" d="M${F.X(k)} 22V260" stroke="var(--navy)" stroke-dasharray="4 4"/><path d="${line(a.map(([x, y]) => [F.X(x), F.Y(y)]))}" fill="none" stroke="var(--hot)" stroke-width="3"/><path d="${line(z.map(([x, y]) => [F.X(x), F.Y(y)]))}" fill="none" stroke="var(--teal)" stroke-width="3"/>`; }, 'Error against step size'), go = () => { draw(); const h = 10 ** -k, e1 = Math.abs((f(1 + h) - f(1)) / h - E), e2 = Math.abs((f(1 + h) - f(1 - h)) / (2 * h) - E); say.innerHTML = `Step 10<sup>−${k}</sup>. Error of the forward step: <b>${e1.toExponential(0)}</b>. Central step: <b>${e2.toExponential(0)}</b>. ${k < 5 ? 'The bend of the curve disturbs.' : k > 9 ? 'Only rounding errors are left.' : 'This is a good size.'}`; }; b.append(legend([['Forward step', 'var(--hot)'], ['Central step', 'var(--teal)']])); controls(b, range('Step: 10 to the power', { min: 1, max: 14, value: k, show: v => '−' + v }, v => { k = v; go(); })); b.append(say); go(); },
    tub(b) { figure(b, 'Two flows and one stock', 'Pallets per hour. Choose the hour at which the stock is highest.'); const IN = t => 20 + 60 * Math.exp(-(((t - 10) / 2.6) ** 2)), OUT = t => 20 + 45 * Math.exp(-(((t - 15) / 3) ** 2)); const S = [0]; for (let i = 0; i < 160; i++) { const t = 4 + i / 10; S.push(S[i] + (IN(t + .05) - OUT(t + .05)) / 10); } const sv = t => 60 + S[Math.round((t - 4) * 10)], TOP = 4 + S.indexOf(Math.max(...S)) / 10; let t = 10, seen = false; const say = el('<p class="say" role="status"></p>'), hs = [4, 6, 8, 10, 12, 14, 16, 18, 20], up = plot(b, 240, w => { const F = frame(w, 240, [4, 20, hs, '', v => v + ':00'], [0, 100, [0, 40, 80], 'pallets per hour']), g = []; for (let i = 0; i <= 80; i++) g.push(4 + i / 5); return F.grid + `<path d="${F.curve(IN)}" fill="none" stroke="var(--teal)" stroke-width="4"/><path d="${F.curve(OUT)}" fill="none" stroke="var(--hot)" stroke-width="4"/><path data-k="t" d="M${F.X(t)} 22V200" stroke="var(--navy)" stroke-width="2.5"/>`; }, 'Inflow and outflow over a day'); b.append(legend([['Comes in', 'var(--teal)'], ['Goes out', 'var(--hot)']]));
      const low = el('<div></div>'); let dn = null; const go = () => { up(); if (seen) dn(); say.innerHTML = `At ${Math.floor(t)}:${t % 1 ? '30' : '00'}, ${fmt(IN(t))} come in and ${fmt(OUT(t))} go out. ${seen ? `The stock is <b>${fmt(sv(t))}</b> and changes by <b>${IN(t) - OUT(t) > 0 ? '+' : ''}${fmt(IN(t) - OUT(t))}</b> an hour. ${Math.abs(t - TOP) < .3 ? 'The curves cross. This is the top.' : IN(t) > OUT(t) ? 'It still grows.' : 'It falls.'}` : 'Move the line to the hour with the highest stock, then check.'}`; }, bt = el('<button type="button" class="go">Show the stock</button>'); bt.onclick = () => { seen = true; bt.remove(); dn = plot(low, 220, w => { const F = frame(w, 220, [4, 20, hs, '', v => v + ':00'], [0, 300, [0, 100, 200, 300], 'pallets in stock']); return F.grid + `<path d="${F.curve(v => sv(Math.min(20, v)))}" fill="none" stroke="var(--navy)" stroke-width="4"/><circle data-k="c" cx="${F.X(t)}" cy="${F.Y(sv(t))}" r="8" fill="var(--hot)"/>`; }, 'Stock over a day'); go(); }; controls(b, range('Hour', { min: 4, max: 20, step: .5, value: t, show: v => Math.floor(v) + ':' + (v % 1 ? '30' : '00') }, v => { t = v; go(); }), bt); b.append(say, low); go(); }
  } };
}
