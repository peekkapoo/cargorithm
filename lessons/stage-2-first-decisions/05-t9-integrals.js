/* T9: integrals, from a flow of pallets to the expected shortage. All numbers are invented and can be checked by hand. */
{ const R = String.raw,
  plain = (x, d = 0) => fmt(x, d).replace(/,/g, '').replace('−', '-'), pc = (x, d = 0) => fmt(x * 100, d) + '%', root = Math.sqrt,
  /* Pallets per hour, t hours after 6:00 */
  IN = t => 12 * t - t * t, UP = t => 6 * t * t - t ** 3 / 3, OUT = 24, S0 = 28,
  /* Delivery time in days, from 2 to 6 */
  DF = t => t < 2 || t > 6 ? 0 : (t - 2) / 8, DC = t => t <= 2 ? 0 : t >= 6 ? 1 : (t - 2) ** 2 / 16,
  phi = z => Math.exp(-z * z / 2) / root(2 * Math.PI),
  /* Area under the normal curve up to z, by a series */
  PHI = z => { if (z < -8) return 0; if (z > 8) return 1; let s = z, t = z; for (let i = 3; i < 200; i += 2) { t *= z * z / i; s += t; } return .5 + s * phi(z); }, LOSS = z => phi(z) - z * (1 - PHI(z)),
  rect = (f, a, b, n, at) => { const w = (b - a) / n; let s = 0; for (let i = 0; i < n; i++) s += f(a + (i + at) * w); return s * w; }, trap = (f, a, b, n) => (rect(f, a, b, n, 0) + rect(f, a, b, n, 1)) / 2,
  tab = (h, rows) => `<div class="scroll"><table><thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
Lessons.t9 = { code: 'T9', title: 'Integrals', cpim: null, lead: 'A derivative takes a total apart into its speed. An integral puts the speed together again into a total. With this one idea you can turn a flow into a stock, give a chance to a delivery that may come at any moment, and calculate how many pieces will be missing.', strands: [],
  days: [['From a flow to a total', ['door', 'slices', 'sign', 'drill1'], 60, 'You will add up a flow that changes every second, and learn to read the integral sign.'],
    ['The great shortcut', ['theorem', 'back', 'reserve', 'drill2'], 65, 'You will prove that integrals and derivatives undo each other, and calculate how much stock a day must start with.'],
    ['A chance is an area', ['exact', 'density', 'upto', 'drill3'], 60, 'You will give chances to a time that can take any value, and find the date that you can promise.'],
    ['Averages without a list', ['mean', 'flat', 'tail', 'drill4'], 65, 'You will calculate averages and spreads of continuous numbers, and prove a formula that makes hard integrals easy.'],
    ['How many will be missing?', ['short', 'loss', 'bell', 'drill5'], 65, 'You will derive the expected shortage, the quantity behind every service level.'],
    ['Let the computer add up', ['trapeze', 'random', 'which', 'drill6'], 60, 'You will build two methods for areas that nobody can calculate by hand, and see how fast they become exact.'],
    ['Which date do you promise?', ['promise', 'slope', 'before', 'drill7'], 55, 'You will combine integrals and derivatives to find the best promise to a customer.']],
  sections: [
  /* ================= Part 1 ================= */
  { id: 'door', lens: 'sc', title: 'How many pallets came through the door?', html: R`
<p>In T7 you had a stock and asked how fast it changes. Today we turn the question around. We know how fast something changes, and we want the total. A warehouse is open from 6:00 to 18:00. A sensor at the door does not count pallets. It shows a <b>speed</b>: how many pallets per hour are coming in at this moment. In the morning few trucks arrive, at noon many, in the evening few again. The speed $t$ hours after 6:00 is</p>
$$r(t) = 12t - t^2 \quad\text{pallets per hour}$$
<p>At 7:00 it is 11, at noon it is 36, at 18:00 it is 0. The question of the boss: how many pallets came in between 6:00 and 12:00? Write down a guess before you go on.</p>
<p>If the speed were always 36, the answer would be $36 \cdot 6 = 216$. Speed times time. In a chart with the time to the right and the speed upward, this is the <b>area of a rectangle</b>: 6 wide, 36 high. But here the speed changes all the time, and which speed should you multiply? The answer must be the area <b>under the curve</b>. Only, there is no formula for the area of such a shape in your school book. So we know what we are looking for, and we do not know how to calculate it. This is a good place to start a lesson.</p>
<div data-ask="0"></div>` },
  { id: 'slices', lens: 'math', title: 'Cut it into slices', html: R`
<p>Do what you did in T7: look closely. In a very short time, the speed hardly changes. So cut the six hours into slices, and pretend that the speed is constant in each slice.</p>
<p>With slices of 2 hours, use the speed at the beginning of each slice, which is 0, 20 and 32. That gives $2 \cdot (0 + 20 + 32) = 104$ pallets, and this is too little, because the speed rises. With the speed at the <b>end</b> of each slice it is $2 \cdot (20 + 32 + 36) = 176$, and this is too much. We have not found the truth, but we have caught it between 104 and 176. Now close the trap. Raise the number of slices in the figure, and switch between beginning and end.</p>
<div data-fig="slices"></div>
${tab(['Slices', 'Speed at the beginning', 'Speed at the end', 'Distance'], [3, 6, 12, 60, 600].map(n => [n, fmt(rect(IN, 0, 6, n, 0), 2), fmt(rect(IN, 0, 6, n, 1), 2), fmt(rect(IN, 0, 6, n, 1) - rect(IN, 0, 6, n, 0), 2)]))}
<p>Both columns run toward 144. But "it looks like 144" is not a proof. Look at the distance between them. It is always the width of a slice times 36, because the two sums differ only in the first and the last rectangle. If you make the slices ten times thinner, the distance is ten times smaller, so it can be made as small as you like. Therefore exactly one number lies between all these pairs, and this number is the area.</p>
<p>Notice how the argument works. No single sum is right, but the truth is the only number that no pair can exclude.</p>
<div data-ask="1"></div>` },
  { id: 'sign', lens: 'math', title: 'A long S', html: R`
<p>The number that the sums approach is called the [[integral::The total that belongs to a changing speed. The area under the curve, reached by adding thinner and thinner slices]]. It is written with a sign that is simply a long S, for "sum":</p>
$$\int_0^6 r(t)\,dt = 144$$
<p>Many students are afraid of this sign. Read it piece by piece, as a sentence. $r(t)$ is the height of a slice, and $dt$ is its width, a very small piece of time. Height times width is the area of one slice, and $\int$ adds them all up, from $t = 0$ to $t = 6$. {{osi}} So it says: "add up speed times a little time, from 0 to 6". This is what you have just done with three slices.</p>
<p>Check the unit, as always: pallets per hour, times hours, is pallets. The unit of an integral is the unit of the height times the unit of the width.</p>
<p>Some rules follow directly from the picture, without any calculation. The area from 0 to 6 and the area from 6 to 12 together make the area from 0 to 12. The area under $f + g$ is the area under $f$ plus the area under $g$, and if all heights double, the area doubles. And <b>an area below the axis counts negative</b>. If the speed is negative, something goes out, and the total becomes smaller. This last rule is not a definition that somebody invented. It is what a warehouse does.</p>
<p>You have used integrals before without the name. The average stock in S4 was the area under the saw, divided by the time. Little's law in S2 compared two ways to calculate one area. The new thing is that the curve may now have any shape.</p>
<div data-ask="2"></div>
<div data-run="0"></div>` },
  { id: 'drill1', lens: 'math', title: 'Practice: slices and areas', html: R`<div data-drills="0-5"></div>` },
  /* ================= Part 2 ================= */
  { id: 'theorem', lens: 'math', title: 'Two roads that meet', html: R`
<p>Must we really add up 600 slices each time? No. One of the most beautiful facts of mathematics saves us, and you can discover it with one question.</p>
<p>Let $A(t)$ be the number of pallets that have come in <b>until</b> the time $t$: the area from 0 to $t$. If $t$ moves on, the area grows. How fast does it grow? Move the time in the figure, and compare the red height above with the red slope below.</p>
<div data-fig="grow"></div>
<p>The two numbers are always equal, and we want to know why. Take a small step $h$:</p>
$$A(t + h) - A(t) = \text{area of the slice from } t \text{ to } t + h$$
<p>This thin slice lies between two rectangles. If the speed rises, its area is at least $h \cdot r(t)$ and at most $h \cdot r(t + h)$. Divide by $h$, and you get</p>
$$r(t) \;\le\; \frac{A(t + h) - A(t)}{h} \;\le\; r(t + h)$$
<p>Now let $h$ become small. The right side comes as close to $r(t)$ as you like, because $r$ has no jump. The number in the middle is caught between the two sides, so it must go to the same value:</p>
$$\boxed{\;A'(t) = r(t)\;} \qquad\blacksquare$$
<p>(If the speed falls, the two signs turn around, and the result is the same.) In words: <b>the total grows exactly as fast as the flow at this moment.</b> Said like this, it is almost obvious. If 32 pallets an hour come through the door, then the number of pallets grows by 32 an hour.</p>
<p>You knew one half of this from the warehouse in T7: the slope of the stock is what comes in. Now you have it in the other direction too. The integral undoes the derivative. This is the [[fundamental theorem of calculus::The area under a curve grows as fast as the curve is high. So an area can be found by going backwards from a derivative]]. {{osi}} Two questions that look quite different, "how steep?" and "how large?", are one question, read from two sides.</p>
<div data-ask="3"></div>` },
  { id: 'back', lens: 'math', title: 'Derivatives backwards', html: R`
<p>What does the theorem give us in practice? It gives us a shortcut. To find the area, look for a function whose slope is $r$. It is called an [[antiderivative::A function whose derivative is the given one. For 2x it is x squared, or x squared plus any constant]]. For $r(t) = 12t - t^2$, ask first what has the slope $12t$. It is $6t^2$. Then ask what has the slope $t^2$, and it is $\frac{1}{3}t^3$. So $F(t) = 6t^2 - \frac{1}{3}t^3$.</p>
<p>Is this the only one? $F(t) + 5$ has the same slope, because a constant disappears. So a slope does not tell you where you started. But for the area this does not matter. We need only the <b>difference</b> between the end and the beginning, and there the constant cancels out:</p>
$$\int_a^b f(t)\,dt = F(b) - F(a)$$
$$\int_0^6 (12t - t^2)\,dt = \Big(6 \cdot 36 - \frac{216}{3}\Big) - 0 = 216 - 72 = 144$$
<p>One line, and no slices. You get the table for free, if you read the rules of T7 from right to left:</p>
${tab(['Function', 'Antiderivative', 'Check: its slope'], [['$x^n$ (but not $n = -1$)', '$\\dfrac{x^{n+1}}{n+1}$', '$\\frac{(n+1)x^n}{n+1} = x^n$'], ['$\\dfrac{1}{x}$, for $x > 0$', '$\\ln x$', '$\\frac{1}{x}$'], ['$e^{kx}$', '$\\dfrac{1}{k}e^{kx}$', '$\\frac{1}{k} \\cdot k\\,e^{kx}$'], ['a number $c$', '$c\\,x$', '$c$'], ['$(x - a)^n$', '$\\dfrac{(x - a)^{n+1}}{n+1}$', 'chain rule, inner slope 1']])}
<p>You do not have to trust such a table. Take the derivative of the right side, and you must get the left side. An answer that is hard to find is here easy to check.</p>
<p>One warning. To take a derivative is a craft: the rules always work. To go backwards is an art: for some functions, there is no formula at all. The bell curve $e^{-x^2/2}$ is the most famous one. That is why $\Phi$ needs a table or a computer.</p>
<div data-ask="4"></div>
<div data-ask="5"></div>` },
  { id: 'reserve', lens: 'sc', title: 'How much must be there at 6:00?', html: R`
<p>Now use the tool for a decision. The factory next door takes 24 pallets every hour, all day long, also in the early morning when almost nothing comes in. Over the whole day, 288 pallets come in and $12 \cdot 24 = 288$ go out. The balance is perfect. Will the factory run without a problem?</p>
<p>The stock $t$ hours after 6:00 is the stock at the beginning, plus everything that came in, minus everything that went out:</p>
$$S(t) = S_0 + \int_0^t \big(12s - s^2 - 24\big)\,ds = S_0 + 6t^2 - \frac{t^3}{3} - 24t$$
<div data-fig="reserve"></div>
<p>Start with 0 pallets in the figure, and the factory stands still at 6:01. The balance of the day is right, and the morning is wrong. How large must $S_0$ be, so that the stock never falls below 0?</p>
<p>Find the lowest point. The slope is $12t - t^2 - 24$, in minus out. It is 0 at $t^2 - 12t + 24 = 0$, so $t = 6 \pm \sqrt{12}$, that is 2.54 and 9.46. Until 8:32 more goes out than comes in, so there the stock is lowest:</p>
$$6 \cdot 2.54^2 - \frac{2.54^3}{3} - 24 \cdot 2.54 = -27.7$$
<p>So the day must begin with 28 pallets. At 15:28 the stock is highest, 28 above the beginning. The warehouse needs places for 56 pallets, although the balance of the day is zero. This is the decoupling stock of S4, now with an exact size. <b>A balance over the day says nothing about the hours inside it.</b> Remember this when somebody shows you a plan with one number per month.</p>
<p>Look also at how the two halves of calculus worked together. The integral gave the stock, and the derivative found its worst moment.</p>
<div data-ask="6"></div>` },
  { id: 'drill2', lens: 'math', title: 'Practice: exact areas', html: R`<div data-drills="5-10"></div>` },
  /* ================= Part 3 ================= */
  { id: 'exact', lens: 'math', title: 'Exactly 4 days, 0 hours, 0 minutes and 0 seconds', html: R`
<p>Now to a question that seems to belong to another lesson. In T5, a random variable had a list: 0 boxes 10%, 1 box 20%, and so on. A delivery time has no list. It can be 4 days, or 4.1, or 4.0937 days. What is the chance that it takes <b>exactly</b> 4 days, down to the last millionth of a second?</p>
<p>Zero. There are endlessly many possible values, and none of them can have a share of its own. And yet the delivery will take some exact time. So a chance of zero does not mean "impossible" here. This disturbs most students, and it should. When a correct calculation gives a strange answer, look at the question.</p>
<p>Nobody asks for an exact value. You ask how likely a delivery <b>between</b> 3 and 4 days is, and this question has a good answer. So for such numbers, chances belong to intervals and not to points. And you already know something else that belongs to intervals, namely an area.</p>
<p>Think of a pallet with rice. There is no rice exactly at one point. How much is in a certain box depends on the size of the box, and on how <b>densely</b> the rice lies there.</p>
<div data-ask="7"></div>` },
  { id: 'density', lens: 'math', title: 'How dense is the chance here?', html: R`
<p>So we need a curve that says how densely the chance lies. A supplier delivers in 2 to 6 days, and longer times are more frequent. We describe this with</p>
$$f(t) = \frac{t - 2}{8} \quad\text{for } 2 \le t \le 6, \qquad \text{otherwise } 0$$
<p>This is a [[density::A curve that shows how densely the chance lies. The chance of an interval is the area under the curve]]. The chance of an interval is the area under it:</p>
$$P(a \le T \le b) = \int_a^b f(t)\,dt$$
<div data-fig="density"></div>
<p>Move the two ends. The interval from 2 to 3 and the interval from 5 to 6 have the same width and very different chances. If you push the two ends together, the chance goes to zero, as it must.</p>
<p>Two conditions make a curve a density. It is never negative, because a chance cannot be negative. And its whole area is 1, because something must happen:</p>
$$\int_2^6 \frac{t - 2}{8}\,dt = \left[\frac{(t - 2)^2}{16}\right]_2^6 = \frac{16}{16} - 0 = 1 \;\checkmark$$
<p>The chance of a delivery between 3 and 4 days is $\frac{4}{16} - \frac{1}{16} = 19\%$.</p>
<p>One mistake is so common that I name it here. <b>The height is not a chance.</b> $f(6) = 0.5$ does not mean 50%. It has a unit: chance <b>per day</b>. A height can even be larger than 1. If a delivery always comes within a quarter of an hour, equally likely at each moment, the height is 4 per hour, and the area is still $4 \cdot \frac{1}{4} = 1$. In the bell curve of T6 you have used this all the time.</p>
<div data-ask="8"></div>
<div data-ask="9"></div>` },
  { id: 'upto', lens: 'sc', title: 'Until when?', html: R`
<p>The customer does not ask about an interval. She asks: "Will it be there in 5 days?" You need the area from the left end to 5. As a function of the end point, it is called the [[distribution function::The chance that the value is at most x. The area under the density from the left end to x]]:</p>
$$F(x) = P(T \le x) = \int_{-\infty}^{x} f(t)\,dt \qquad\text{here}\qquad F(x) = \frac{(x - 2)^2}{16}$$
<p>Here $F(5) = \frac{9}{16} = 56\%$. By the theorem of Part 2, $F' = f$, so the density is the slope of the distribution function. Where the density is high, $F$ climbs quickly.</p>
<p>Now read the question from the other side, because this is what a shop needs. Which time can you promise, if you want to be right in 90% of the cases? Solve $F(x) = 0.9$:</p>
$$(x - 2)^2 = 14.4 \quad\Rightarrow\quad x = 2 + \sqrt{14.4} = 5.79 \text{ days}$$
<p>This is the 90% quantile. In T3 you counted it in a list, in T6 you took it from the bell, and here you get it from an equation. For half of the cases it is $2 + \sqrt{8} = 4.83$. So a promise of the "usual" 4.8 days fails every second time, and a good promise needs about a day more. But is 90% the right number for a promise? We have only assumed it. Keep this question for Part 7.</p>
<div data-ask="10"></div>` },
  { id: 'drill3', lens: 'math', title: 'Practice: densities', html: R`<div data-drills="10-15"></div>` },
  /* ================= Part 4 ================= */
  { id: 'mean', lens: 'math', title: 'The average of endless many values', html: R`
<p>For a list, the average was $E(X) = \sum x \cdot P(X = x)$, each value times its chance. Now there are endless many values, and each one has the chance zero. Does the average disappear too? It does not. Cut the axis into thin slices. The slice at $x$ has the chance $f(x)\,dx$, so the sum becomes an integral:</p>
$$E(X) = \int x\,f(x)\,dx \qquad\qquad E\big(g(X)\big) = \int g(x)\,f(x)\,dx$$
<p>For the delivery:</p>
$$E(T) = \int_2^6 t \cdot \frac{t - 2}{8}\,dt = \int_2^6 \frac{t^2 - 2t}{8}\,dt = \left[\frac{t^3}{24} - \frac{t^2}{8}\right]_2^6 = \frac{14}{3} = 4.67 \text{ days}$$
<p>You can see the average in the picture of the density: cut the shape out of cardboard, and put it on your finger. It balances at 4.67. The median, 4.83, divides the <b>area</b> into two halves. It lies farther to the right, because the shape has its tail on the left. (In T3 the flights had their tail on the right, and the order was reversed.)</p>
<p>All rules of T5 stay true, because sums have become integrals and integrals obey the same rules: $E(X + Y) = E(X) + E(Y)$, $E(aX + b) = aE(X) + b$, and $\text{Var}(X) = E(X^2) - E(X)^2$. You do not have to learn anything twice. This is the reward for having learned them as rules about sums, and not as formulas for boxes.</p>
<div data-ask="11"></div>` },
  { id: 'flat', lens: 'math', title: 'All moments equally likely', html: R`
<p>Use the new average on the simplest density of all. "The parcel comes between 8:00 and 12:00." No moment is more likely than another. The density is flat, a rectangle of the width $b - a$. Its area must be 1, so its height is $\frac{1}{b - a}$. This is the [[uniform distribution::All values between a and b are equally likely. The density is a rectangle]].</p>
<p>The average is the middle, $\frac{a + b}{2}$. For the variance, put the middle at 0 and let the half width be $w = \frac{b - a}{2}$:</p>
$$\text{Var}(X) = \int_{-w}^{w} x^2 \cdot \frac{1}{2w}\,dx = \frac{1}{2w} \cdot \frac{2w^3}{3} = \frac{w^2}{3} = \frac{(b - a)^2}{12}$$
<p>For the parcel this is $\frac{16}{12} = 1.33$, so the standard deviation is 1.15 hours. Is this plausible? No value is farther than 2 hours from the middle, and many are closer, so a typical distance of about 1.15 makes sense.</p>
<p>You need this small formula more often than you think. A supplier says: "It takes 10 to 16 days." You know nothing more. Then take the flat distribution: average 13, $\sigma = \frac{6}{\sqrt{12}} = 1.73$ days. This is a better start than no number, and you can put it into the formula for random lead times of T5. It is an assumption, so write it down as one.</p>
<p>The waiting time for a bus that comes every 20 minutes, if you arrive at a random moment, is flat between 0 and 20: average 10. It is also flat for the free space in the last truck, and for the rest on the last pallet.</p>
<div data-ask="12"></div>` },
  { id: 'tail', lens: 'math', title: 'Average = area of the chances to be larger', html: R`
<p>Now comes a formula that few people know, and that makes hard problems easy. For a number that is never negative:</p>
$$\boxed{\;E(X) = \int_0^\infty P(X > x)\,dx\;}$$
<p>Look at the figure before the proof. The curve is the chance to take longer than $x$ days. The dashed rectangle has the height 1 and the width of the average. Both have the same area, for all three examples.</p>
<div data-fig="tail"></div>
<p><b>Proof.</b> A value $X$ is the length of a line from 0 to $X$. Cut this line into small pieces $dx$. The piece at the place $x$ belongs to the line exactly if $X > x$. So $X = \int_0^\infty [X > x]\,dx$, where $[\dots]$ is an indicator (T5), which is 1 if the statement is true and 0 if not. Now take the average on both sides. The average of a sum is the sum of the averages, and the average of an indicator is its chance. $\blacksquare$</p>
<p>Think of a class in which everybody holds up a hand as long as the question "are you taller than $x$?" is answered with yes. Count the hands for each $x$, and you have added up all heights without measuring anybody.</p>
<p>Try it with the waiting time of T6, which has $P(T > t) = e^{-\lambda t}$. In T6 you had to believe that its average is $\frac{1}{\lambda}$. Now the proof is one line:</p>
$$E(T) = \int_0^\infty e^{-\lambda t}\,dt = \left[-\frac{1}{\lambda}e^{-\lambda t}\right]_0^\infty = 0 - \Big(-\frac{1}{\lambda}\Big) = \frac{1}{\lambda}$$
<p>The upper end is $\infty$. This means: calculate up to a large number, and see what happens when it grows. Here $e^{-\lambda t}$ goes to 0, so the endless area is finite. That is not always so. The area under $\frac{1}{x}$ from 1 on grows without limit, although the curve becomes as low as you like. Such numbers exist in reality, for example sizes of disasters, and for them "the average" says little.</p>
<p>The same proof works for whole numbers, and there it says $E(X) = P(X \ge 1) + P(X \ge 2) + \dots$ You will see now why the formula is so useful, because shortages are exactly such tails.</p>
<div data-ask="13"></div>` },
  { id: 'drill4', lens: 'math', title: 'Practice: averages and spreads', html: R`<div data-drills="15-19"></div>` },
  /* ================= Part 5 ================= */
  { id: 'short', lens: 'sc', title: 'Often short, or short by a lot?', html: R`
<p>Two shops have enough stock in 95% of the weeks. In the first one, 2 pieces are missing in a bad week. In the second one, 200. The service level is the same, and the damage is not. So "how often?" is not enough. You also want to know <b>how many</b>, and until today you had no tool for this.</p>
<p>With the stock $Q$ and the random demand $D$, the missing amount is $D - Q$ if the demand is larger, and otherwise 0. In the notation of T2 this is $(D - Q)^+$. Its average is the [[expected shortage::The average number of pieces that will be missing, counting the good weeks with 0]]:</p>
$$E\big((D - Q)^+\big) = \int_Q^\infty (x - Q)\,f(x)\,dx$$
<p>This integral is correct, but unpleasant to calculate. Now use the formula of the tail. The missing amount is larger than $y$ exactly if $D > Q + y$. So</p>
$$\boxed{\;E\big((D - Q)^+\big) = \int_Q^\infty P(D > x)\,dx\;}$$
<p>Read it as a picture. Draw the chance that the demand is larger than $x$. It starts at 1 and falls to 0. The whole area is the average demand. The area to the <b>right</b> of $Q$ is what you will miss. The area to the left is what you will sell. And above the curve, left of $Q$, lies what will be left over. Everything about a stock is in this one picture. Move the stock, and watch how the three areas trade with each other.</p>
<div data-fig="short"></div>
<p>One more piece of stock moves the line by one step to the right. It takes a thin slice away from "missing". The height of this slice is the chance that the piece will be needed at all. At a high stock the slice is thin, so the last pieces help little. This one observation will solve the problem of Part 7.</p>
<div data-ask="14"></div>` },
  { id: 'loss', lens: 'math', title: 'Two demands by hand', html: R`
<p>Make it concrete, with two demands that you can calculate by hand.</p>
<p><b>Flat demand</b> between $a$ and $b$. The chance to be larger than $x$ is $\frac{b - x}{b - a}$, so the shortage is</p>
$$\int_Q^b \frac{b - x}{b - a}\,dx = \left[-\frac{(b - x)^2}{2(b - a)}\right]_Q^b = \frac{(b - Q)^2}{2(b - a)}$$
<p>Test the ends first. With $Q = b$ nothing is missing, and with $Q = a = 0$ the formula gives $\frac{b}{2}$, the whole average demand. Both are right. With a demand between 0 and 100, a stock of 50 misses 12.5 pieces on average, a stock of 80 misses 2, and a stock of 90 misses 0.5. So the last 10 pieces of stock save only 1.5 pieces.</p>
<p><b>Exponential demand</b> with the average $m$, so $P(D > x) = e^{-x/m}$:</p>
$$\int_Q^\infty e^{-x/m}\,dx = m\,e^{-Q/m}$$
<p>With $m = 50$ and a stock of 100, $50 \cdot e^{-2} = 6.8$ pieces are missing. To miss only 0.5 pieces, you need $Q = 50 \ln 100 = 230$. Both demands have the average 50, but for the same promise one needs 90 pieces and the other 230. So the average does not decide how much stock you need. The tail does.</p>
<p>And what is left over? You do not need a second integral for it. For every demand, stock minus demand equals what is left minus what is missing. Take the average of this equation:</p>
$$E\big((Q - D)^+\big) = Q - E(D) + E\big((D - Q)^+\big)$$
<p>With the flat demand and 80 pieces, $80 - 50 + 2 = 32$ pieces are left on average, for a shortage of 2. The sales are then $80 - 32 = 48$.</p>
<div data-ask="15"></div>
<div data-ask="16"></div>` },
  { id: 'bell', lens: 'math', title: 'The shortage of the bell', html: R`
<p>Most formulas for safety stock use the normal distribution, and its density has no antiderivative. So you would expect that we must give up here, but we do not have to. Work in standard units first, with the density $\varphi(x) = \frac{1}{\sqrt{2\pi}}e^{-x^2/2}$. We need</p>
$$L(z) = \int_z^\infty (x - z)\,\varphi(x)\,dx = \int_z^\infty x\,\varphi(x)\,dx \;-\; z\int_z^\infty \varphi(x)\,dx$$
<p>The second integral is $1 - \Phi(z)$, and the computer knows it. The first one looks hopeless, but it is easy. Take the slope of $\varphi$ with the chain rule, and you get $\varphi'(x) = -x\,\varphi(x)$. So $x\varphi(x)$ has the antiderivative $-\varphi(x)$, and the first integral is $\varphi(z)$. The additional $x$, which seemed to make it harder, is exactly the piece that the chain rule needs. Together:</p>
$$\boxed{\;L(z) = \varphi(z) - z\,\big(1 - \Phi(z)\big)\;} \qquad\qquad E\big((D - Q)^+\big) = \sigma \cdot L\Big(\frac{Q - \mu}{\sigma}\Big)$$
<p>This is the [[standard loss function::The expected shortage of a normal demand in standard units. Multiply it by σ to get pieces]]. It is in every textbook of inventory theory, usually only as a table at the end. Now you know where the table comes from.</p>
${tab(['$z$', 'Enough in', 'L(z)', 'Missing, with σ = 40'], [0, .5, 1, 1.28, 1.645, 2, 2.33, 3].map(z => [z, pc(PHI(z), 1), LOSS(z).toFixed(4), fmt(40 * LOSS(z), 2)]))}
<p>Take the shop of T6 with 200 pieces a week, $\sigma = 40$ and a stock of 266. It runs out in 5% of the weeks. How many pieces are missing? On average it is 0.83 per week, of 200. So <b>99.6% of the demand is served</b>, although 5% of the weeks go wrong. These are two different promises, and they are confused every day in contracts. A customer who hears "99.6%" and a supplier who means "95%" can both be honest. S7 will separate them.</p>
<div data-ask="17"></div>
<div data-run="1"></div>` },
  { id: 'drill5', lens: 'math', title: 'Practice: shortages', html: R`<div data-drills="19-24"></div>` },
  /* ================= Part 6 ================= */
  { id: 'trapeze', lens: 'tech', title: 'Better slices', html: R`
<p>We were lucky with the bell. For most real curves there is no antiderivative, or there is no formula at all, only data. Then you go back to slices, but not all slices are equally good.</p>
<p>In Part 1, the beginning of a slice gave too little and the end gave too much. Take the average of both. This is the same as putting a straight line on top of each slice, a [[trapezoid rule::Add slices with a straight top, from one point of the curve to the next. The error falls with the square of the width]]:</p>
$$\text{slice} = \text{width} \cdot \frac{\text{left height} + \text{right height}}{2}$$
${tab(['Slices', 'Error with the left height', 'Error with straight tops'], [3, 6, 12, 60].map(n => [n, fmt(rect(IN, 0, 6, n, 0) - 144, 2), fmt(trap(IN, 0, 6, n) - 144, 3)]))}
<p>You can see it in the first figure of this lesson, if you choose "Straight top". With twice as many slices, the sum with the left height becomes 2 times better, and the sum with the straight tops 4 times. This is no accident. By T7, a line misses the curve by about $\frac{1}{2}f''h^2$, and this error is much smaller than the $f'h$ of a flat top. So a better idea beats more work.</p>
<p>In your job you will use this with <b>data</b>. A sensor writes the temperature of a cool truck every 10 minutes, or the power of a machine every second. The energy, the total, the average over the time: always the trapezoid rule. In numpy it is <code>np.trapezoid(values, times)</code>, and it also works if the measurements have different distances.</p>
<div data-ask="18"></div>` },
  { id: 'random', lens: 'tech', title: 'Throw a million dice', html: R`
<p>There is a completely different way, and it sounds like a joke. An integral of the form $\int g(x) f(x)\,dx$ is an average. An average can be estimated from a sample. So <b>draw random numbers and take their average</b>. This is the [[Monte Carlo method::Calculate an average or an area with random numbers. The error falls with the square root of their number]].</p>
<p>For the shortage: draw 10,000 demands, calculate $\max(0, D - Q)$ for each, and take the mean. Three lines of Python, for every distribution, also for a demand that you have only as a list of old weeks. Draw new weeks several times in the figure, and look at how much the results differ.</p>
<div data-fig="random"></div>
<p>How exact is it? The mean of $n$ independent draws has the standard deviation $\frac{\sigma}{\sqrt{n}}$ (T5). So for one more correct digit you need <b>100 times</b> more draws, and this is slow. With 60 trapezoids you had three correct digits, while with random numbers you need about a million draws.</p>
<p>So why does anybody do it? The reason is the number of variables. For one uncertain number, use slices. But if a problem has 20 uncertain numbers, such as demand, lead time, damage and exchange rate, then 100 slices in each direction make $100^{20}$ boxes, and no computer can do this. Random numbers do not care, because the error is $\frac{\sigma}{\sqrt{n}}$ with 1 variable and with 1,000. The method that is worst for easy problems is the only one for hard ones. That is why simulation is so important in operations research (R9).</p>
<div data-ask="19"></div>
<div data-run="2"></div>` },
  { id: 'which', lens: 'tech', title: 'Which way when?', html: R`
<p>You have three ways to an area now: a formula, slices and random numbers. A beginner takes the one he learned last. Let the problem choose:</p>
${tab(['You have', 'Use', 'Because'], [['A simple formula', 'The antiderivative', 'Exact, and you see how the result depends on each letter'], ['A formula without an antiderivative, one variable', 'Trapezoids, or a ready function of scipy', 'Very exact in no time'], ['Measurements over time', 'Trapezoids', 'It needs only the points'], ['Many uncertain numbers, or a complicated process', 'Random numbers', 'Works always, slowly'], ['A normal distribution', 'Φ from the computer, and $L(z)$', 'Somebody has already done the work']])}
<p>Whatever you choose, use a second one as a witness. If the formula says 0.83 and 100,000 random weeks say 0.82, you can sleep well. If they say 8.3, one of them is wrong, and it is usually the formula with the forgotten factor. In this course every program and every formula was checked in this way. It costs three lines, and it has found many mistakes.</p>
<p>Random numbers have one trap: rare events. If something happens once in 10,000 weeks, then 10,000 draws contain it once, or not at all, or three times. The average of such a simulation means nothing. For rare events you need very many draws, or a formula.</p>
<div data-ask="20"></div>` },
  { id: 'drill6', lens: 'math', title: 'Practice: approximate areas', html: R`<div data-drills="24-28"></div>` },
  /* ================= Part 7 ================= */
  { id: 'promise', lens: 'sc', title: 'Fast and wrong, or slow and right?', html: R`
<p>Now return to the open question of Part 3. A web shop shows a delivery date for each order. Its supplier needs 2 to 6 days, with the density of Part 3. Which number of days $p$ should the page show? There we took 90%, because it sounded good. Now we ask what is right.</p>
<p>A short promise brings orders. For each day more on the page, some customers leave, and this costs about 3 per order and day. A late parcel costs calls, refunds and trust: about 12 per day of delay. A cautious manager wants 6 days, and is never late. A brave one wants 4. Each of them sees one of the two costs.</p>
<p>Write the cost as a function of $p$. The delay is $(T - p)^+$, and you know its average as an integral:</p>
$$C(p) = 3p + 12 \cdot E\big((T - p)^+\big) = 3p + 12\int_p^6 P(T > t)\,dt$$
<div data-fig="promise"></div>
<p>Look at the two parts. One rises in a straight line, while the other falls and becomes flat, and you know this pattern from S5 and T8. With $P(T > t) = 1 - \frac{(t - 2)^2}{16}$ you could calculate the integral. But for the best $p$ you do not need it, as the next step shows.</p>
<div data-ask="21"></div>` },
  { id: 'slope', lens: 'math', title: 'The integral disappears', html: R`
<p>We look for the lowest cost, so we need the slope. What is the slope of an integral, if you move its <b>lower</b> end? By the theorem of Part 2, the area changes by the height at the end that moves. Here the area becomes <b>smaller</b> when $p$ moves to the right. So</p>
$$\frac{d}{dp}\int_p^6 P(T > t)\,dt = -P(T > p) \qquad\Rightarrow\qquad C'(p) = 3 - 12 \cdot P(T > p)$$
<p>At the best point the slope is 0 (T8):</p>
$$P(T > p^*) = \frac{3}{12} = 25\%$$
<p>That is the whole answer, and no integral is left in it. Promise the date that is missed in 25% of the cases. From $\frac{(p - 2)^2}{16} = 0.75$ follows $p^* = 2 + \sqrt{12} = 5.46$ days. The page can show "5 to 6 days".</p>
<p>Is it really the lowest point? $C''(p) = 12 f(p) \ge 0$, because a density is never negative. So the cost is a bowl, and the flat point is the best of all. Now test the edges. If a late day costs very much, the share $\frac{3}{12}$ goes to 0, and you promise 6 days. If it costs only 3, the share is 1, and you promise 2 days and do not care. Both are what a sensible person would do.</p>
<p>Look at the story in this equation. One day more on the page costs 3, always. It saves 12, but only in the cases that would be late. Go on as long as the saving is larger. You have met this thought with the milk in T3, the alarm in T4 and the pumps in T6. Now you know the reason for it: <b>the slope of an average shortage is a chance.</b> It is the thin slice of Part 5. In S8 the same line gives the best order for one season, for every distribution.</p>
<div data-ask="22"></div>
<div data-ask="23"></div>` },
  { id: 'before', lens: 'sc', title: 'Before you change the web page', html: R`
<p>The equation is so short that it is easy to forget what stands behind it. Four things must be true so that 25% is right.</p>
<p><b>The cost per day is constant.</b> Is the second late day as bad as the first? Often the first day costs most, because the call comes on the first day, and then the cost function is another one. <b>Customers believe the date.</b> If one of four parcels is late, will they still believe it next year? This is a cost that nobody has written down, and it speaks for a later date. <b>The density is known.</b> Do not take it from the supplier, but from your last 200 deliveries. And finally, it is <b>one supplier in one season</b>, although before the holidays all times change.</p>
<p>There is also a better idea than the best promise: a better delivery. If the supplier becomes more reliable, both costs fall at the same time. The envelope theorem of T8 tells you what it is worth. This is a pattern of the whole course. First you find the best answer in the given world. Then the calculation shows you which part of the world you should change.</p>
<div data-essay="0"></div>
<div data-essay="1"></div>` },
  { id: 'drill7', lens: 'math', title: 'Practice: decide with areas', html: R`<div data-drills="28-32"></div>` }],
  mine: [[R`Explain it`, R`Explain to a friend why a warehouse can run empty although the same number of pallets come in and go out every day. Draw two curves and show him the area that matters.`], [R`Use it`, R`Think of a promise that you often make, such as "I will be there at 8". Estimate the earliest, the usual and the latest time. What does it cost to be late, and what does it cost to promise too late? Which date or time should you name?`], [R`Doubt it`, R`A simulation with 1,000 draws gives an average damage of 0. Is the risk zero? Say what you would check before you believe it.`]],
  asks: [
    { q: 'Between 6:00 and 12:00 the speed is between 0 and 36 pallets per hour. Without any calculation: what is certain?', opts: [['Fewer than 216 pallets came in', 'This would need a speed of 36 all the time.'], ['Exactly 108 came in, half of 216', 'This would be right for a straight line from 0 to 36. Our curve lies above it.'], ['More than 216 came in', 'The speed is never above 36.']] },
    { q: 'A speed rises from 10 to 30 pieces per hour in 4 hours. You use 8 slices. How large is the distance between the sum with the left heights and the sum with the right heights?', num: 10, tol: .01, hint: 'Width of a slice, times the difference between the last and the first height.', why: '$0.5 \\cdot (30 - 10) = 10$. With 80 slices it would be 1.' },
    { q: 'A machine uses $p(t)$ kilowatts at the time $t$ (in hours). What is $\\int_0^8 p(t)\\,dt$?', opts: [['The energy of 8 hours, in kilowatt hours', 'Kilowatts times hours.'], ['The average power', 'For this you must still divide by 8 hours.'], ['The highest power', 'An integral adds up. It does not look for a maximum.']] },
    { q: '$A(t)$ is the number of parcels that were sorted until the time $t$. At 10:00, $A\' = 500$ per hour. What does this mean?', opts: [['At 10:00 the machine sorts at a speed of 500 per hour', 'The slope of the total is the flow at this moment.'], ['Until 10:00, 500 parcels were sorted', 'This would be $A = 500$.'], ['At 10:00, 500 parcels wait', 'The total says nothing about those that wait.']] },
    { q: 'What is $\\int_0^3 2x\\,dx$?', num: 9, tol: .01, hint: 'The antiderivative is $x^2$.', why: '$9 - 0 = 9$. Check with the triangle: 3 wide, 6 high, half of 18.' },
    { q: 'What is $\\int_1^4 \\frac{1}{x^2}\\,dx$?', num: .75, tol: .005, hint: '$x^{-2}$ has the antiderivative $-x^{-1}$.', why: '$-\\frac{1}{4} - (-1) = 0.75$.' },
    { q: 'In one day exactly as much comes in as goes out. In the first two hours, 30 more go out than come in, then it turns around. How much stock do you need at the beginning, at least?', num: 30, tol: .01, hint: 'The lowest point.', why: 'After two hours the stock is 30 lower than at the beginning. The balance at the end does not help.' },
    { q: 'A delivery time can take any value between 2 and 6 days. The chance of exactly 5 days is 0. What follows?', opts: [['Only intervals have a chance larger than 0', 'For example "between 4.5 and 5.5".'], ['A delivery in 5 days is impossible', 'Every single value has the chance 0, and one of them will happen.'], ['The model is wrong', 'It is normal for all measured quantities.']] },
    { q: 'What is $P(4 \\le T \\le 6)$ for the supplier? In percent.', num: 75, tol: .1, hint: '$1 - \\frac{(4 - 2)^2}{16}$', why: '$1 - \\frac{4}{16} = 75\\%$.' },
    { q: 'A density has the value 2.5 at one point. Is this possible?', opts: [['Yes. Only the area must be 1', 'A narrow, high curve has a large density.'], ['No, a chance cannot be larger than 1', 'A height is not a chance.'], ['Only if it is negative somewhere else', 'A density is never negative.']] },
    { q: 'For another supplier, $F(x) = \\frac{x}{10}$ between 0 and 10 days. Which date can you promise with 80%?', num: 8, tol: .01, hint: '$F(x) = 0.8$', why: '$x = 8$ days. This is the flat distribution.' },
    { q: 'The density has a long tail on the left. How do average and median lie?', opts: [['The average lies to the left of the median', 'The far values pull the average, and not the median.'], ['The average lies to the right', 'This is so for a tail on the right, such as the delays of flights.'], ['They are equal', 'Only for a symmetric shape.']] },
    { q: 'A supplier says "8 to 20 days", nothing more. What is the standard deviation, if all times are equally likely? One decimal.', num: 3.5, tol: .06, hint: '$\\frac{b - a}{\\sqrt{12}}$', why: '$12 / 3.464 = 3.46$ days.' },
    { q: 'The chance that a repair takes longer than $x$ hours is $1 - \\frac{x}{6}$, up to 6 hours. What is the average time?', num: 3, tol: .01, hint: 'Area of a triangle: 6 wide, 1 high.', why: '$\\frac{1}{2} \\cdot 6 \\cdot 1 = 3$ hours.' },
    { q: 'In the picture of $P(D > x)$, what is the area to the left of $Q$?', opts: [['The average sales', 'All the area is the demand, the right part is missing.'], ['The average stock that is left', 'This is the part above the curve, up to the height 1.'], ['The service level', 'This is a height, $1 - P(D > Q)$, and not an area.']] },
    { q: 'Demand is flat between 0 and 60. The stock is 40. How many pieces are missing on average? Two decimals.', num: 3.33, tol: .01, hint: '$\\frac{(b - Q)^2}{2(b - a)}$', why: '$\\frac{400}{120} = 3.33$.' },
    { q: 'And how many are left on average, in the same case? Two decimals.', num: 13.33, tol: .02, hint: '$Q - E(D) + \\text{shortage}$', why: '$40 - 30 + 3.33 = 13.33$.' },
    { q: 'Demand is normal with the average 500 and $\\sigma = 100$. The stock is 600. How many pieces are missing on average? ($L(1) = 0.0833$)', num: 8.33, tol: .02, hint: '$\\sigma \\cdot L(z)$', why: '$100 \\cdot 0.0833 = 8.33$, that is 1.7% of the demand. But 16% of the periods run out.' },
    { q: 'With 20 slices, the trapezoid rule has an error of 0.08. What do you expect with 40 slices?', num: .02, tol: .002, hint: 'Twice as many slices, four times smaller.', why: '$0.08 / 4 = 0.02$.' },
    { q: 'A simulation with 1,000 draws has an error of about 2. How many draws do you need for an error of about 0.5?', num: 16000, tol: 10, hint: 'Four times more exact needs $4^2$ times more draws.', why: '$1{,}000 \\cdot 16 = 16{,}000$.' },
    { q: 'You have the power of a machine every second for one day. How do you get the energy?', opts: [['With the trapezoid rule', 'The data are points on a curve.'], ['With an antiderivative', 'There is no formula for the curve.'], ['With random numbers', 'Possible, but why? You have all points.']] },
    { q: 'The page shows 6 days, and no parcel is ever late. What does the calculation say?', opts: [['The promise is too slow. A day less would bring more than it costs', 'At 6 the slope is $3 - 0 > 0$.'], ['Perfect, no mistakes', 'You pay for it with customers who leave.'], ['It should show 7, to be safe', 'It is already 100% safe.']] },
    { q: 'Another shop: one day more on the page costs 2, a late day costs 20. Which share of the parcels may be late, in percent?', num: 10, tol: .05, hint: '$P(T > p^*) = \\frac{2}{20}$', why: '10%. The more a late day costs, the more careful the promise.' },
    { q: 'What is the slope of $\\int_0^x e^{-t^2}\\,dt$ at $x = 0$?', num: 1, tol: .001, hint: 'The height at the end that moves.', why: '$e^0 = 1$. You know the slope, although nobody has a formula for this integral.' }],
  essays: [
    { q: 'Explain to a colleague in the call center, in 60 to 110 words and without formulas, why "95% of the weeks without a shortage" and "99.6% of the pieces delivered at once" can describe the same warehouse.', min: 35, answer: R`<p>Both sentences are true. They count different things.</p><p>The first one counts weeks. In 95 of 100 weeks nobody had to wait. In 5 weeks, the shelf was empty at some moment.</p><p>The second one counts pieces. In such a bad week, we still delivered most of the orders. Only the last customers did not get everything. So over the whole year only 4 of 1,000 pieces came late.</p><p>If a customer asks about our service, first find out what he means. For somebody who needs one piece, the pieces are important. For a factory that stops when anything is missing, the weeks are important.</p>`, points: ['You said that one number counts weeks and the other one pieces.', 'You explained that a bad week still serves most customers.', 'You gave an example for whom each number matters.', 'You used no formula.'] },
    { q: 'Write to the head of the web shop, 90 to 150 words. Today the page says "3 to 4 days", and 75% of the parcels need more than 4 days. Our calculation proposes "5 to 6 days". Which fears will she have, and what do you propose?', min: 45, answer: R`<p>Dear Ms. Nguyen,</p><p>I propose that we show "5 to 6 days" on the page and not "3 to 4 days".</p><p>You may fear that we lose orders. We will lose some. But today three of four parcels come later than we promise. Each late day costs us calls, refunds and trust, about four times as much as a day more on the page.</p><p>With 5 to 6 days, most customers get their parcel in time, and many get it earlier than promised. This is a nice surprise and not a complaint.</p><p>We do not have to decide it for all products at once. Let us show the new date for half of the visitors for three weeks, chosen by lot. Then we compare orders and calls.</p><p>At the same time I will talk to the supplier. If he becomes one day faster, we can promise it, and it will be true.</p>`, points: ['You started with the proposal.', 'You took her fear about lost orders seriously.', 'You used the number: three of four are late today.', 'You compared the two costs.', 'You proposed a test for a part of the visitors.', 'You also work on the cause, the supplier.'] }],
  runs: [
    { task: 'Add up slices. Complete the function: the sum of all heights, times the width of a slice. The heights are taken at the beginning of each slice.', start: R`def speed(t):                    # pallets per hour, t hours after 6:00
    return 12 * t - t ** 2

def area(f, a, b, slices):
    width = (b - a) / slices
    heights = [f(a + i * width) for i in range(slices)]
    return 

for n in [3, 6, 60, 600, 6000]:
    print(n, "slices:", round(area(speed, 0, 6, n), 3))
print("exact:", 6 * 6 ** 2 - 6 ** 3 / 3)`, check: R`
assert abs(area(speed, 0, 6, 3) - 104) < 1e-9, "With 3 slices the result must be 104: 2 * (0 + 20 + 32)."
assert abs(area(lambda x: 5, 0, 4, 7) - 20) < 1e-9, "A constant height of 5 over a width of 4 must give 20."`, hint: '<code>sum(heights) * width</code>', answer: R`def speed(t):                    # pallets per hour, t hours after 6:00
    return 12 * t - t ** 2

def area(f, a, b, slices):
    width = (b - a) / slices
    heights = [f(a + i * width) for i in range(slices)]
    return sum(heights) * width

for n in [3, 6, 60, 600, 6000]:
    print(n, "slices:", round(area(speed, 0, 6, n), 3))
print("exact:", 6 * 6 ** 2 - 6 ** 3 / 3)`, done: 'Ten times more slices, ten times closer. Try <code>area(speed, 0, 12, 600)</code>: 288 for the whole day.' },
    { task: 'Check the formula for the shortage of a normal demand with 200,000 random weeks. Complete the line for <code>missing</code>: how many pieces are missing in each week? It is never negative.', start: R`import numpy as np
from math import exp, pi, sqrt, erf

mu, sigma, stock = 200, 40, 266

# the formula
z = (stock - mu) / sigma
density = exp(-z ** 2 / 2) / sqrt(2 * pi)
Phi = 0.5 * (1 + erf(z / sqrt(2)))
formula = sigma * (density - z * (1 - Phi))

# the test with random weeks
rng = np.random.default_rng(7)
demand = rng.normal(mu, sigma, 200_000)
missing = 

print("formula   ", round(formula, 3))
print("random    ", round(missing.mean(), 3))
print("bad weeks ", round(100 * (missing > 0).mean(), 1), "%")
print("delivered ", round(100 * (1 - missing.mean() / mu), 2), "%")`, check: R`
assert missing.min() >= 0, "In a good week nothing is missing: 0, not a negative number."
assert abs(missing.mean() - formula) < 0.05, "Missing is demand minus stock, if this is positive."`, hint: '<code>np.maximum(0, demand - stock)</code>', answer: R`import numpy as np
from math import exp, pi, sqrt, erf

mu, sigma, stock = 200, 40, 266

# the formula
z = (stock - mu) / sigma
density = exp(-z ** 2 / 2) / sqrt(2 * pi)
Phi = 0.5 * (1 + erf(z / sqrt(2)))
formula = sigma * (density - z * (1 - Phi))

# the test with random weeks
rng = np.random.default_rng(7)
demand = rng.normal(mu, sigma, 200_000)
missing = np.maximum(0, demand - stock)

print("formula   ", round(formula, 3))
print("random    ", round(missing.mean(), 3))
print("bad weeks ", round(100 * (missing > 0).mean(), 1), "%")
print("delivered ", round(100 * (1 - missing.mean() / mu), 2), "%")`, done: 'Two ways, one answer. You now have a tool for S7: replace <code>demand</code> with real weeks, and the second way still works, while the formula does not.' },
    { task: 'A cool truck writes its temperature at irregular times. The food may have an <b>average</b> of at most 5 degrees over the trip. Use the trapezoid rule: complete <code>slices</code>, the width of each slice times the average of its two heights.', start: R`import numpy as np

hours = np.array([0, 0.5, 1.0, 2.0, 2.5, 3.0, 5.0, 6.0])
temp = np.array([4.0, 4.2, 4.1, 9.0, 8.0, 5.0, 4.0, 4.0])

width = np.diff(hours)                        # distance between two measurements
slices = 
average = slices.sum() / (hours[-1] - hours[0])

print("simple mean of the 8 values:", round(temp.mean(), 2))
print("average over the time:      ", round(average, 2))`, check: R`
assert len(slices) == 7, "8 points make 7 slices."
assert abs(average - 5.196) < 0.01, "The height of a slice is the average of the left and the right temperature: temp[:-1] and temp[1:]."`, hint: '<code>width * (temp[:-1] + temp[1:]) / 2</code>', answer: R`import numpy as np

hours = np.array([0, 0.5, 1.0, 2.0, 2.5, 3.0, 5.0, 6.0])
temp = np.array([4.0, 4.2, 4.1, 9.0, 8.0, 5.0, 4.0, 4.0])

width = np.diff(hours)                        # distance between two measurements
slices = width * (temp[:-1] + temp[1:]) / 2
average = slices.sum() / (hours[-1] - hours[0])

print("simple mean of the 8 values:", round(temp.mean(), 2))
print("average over the time:      ", round(average, 2))`, done: 'The simple mean says 5.29, the average over the time 5.2. They differ because the points do not have equal distances. Both are above 5, and somebody must look at the hour between 1:00 and 3:00.' }],
  drills: [
    /* Part 1: 0-4 */
    { s: 'Constant speed', make: r => { const v = r.int(5, 60) * 2, h = r.int(2, 9), w = r.int(5, 60) * 2, k = r.int(1, 6); return { q: `A belt moves ${v} parcels per minute for ${h} minutes, then ${w} per minute for ${k} ${k > 1 ? 'minutes' : 'minute'}. How many parcels in total?`, num: v * h + w * k, tol: .01, hint: 'Two rectangles.', steps: [`$${v} \\cdot ${h} + ${w} \\cdot ${k} = ${v * h + w * k}$`] }; } },
    { s: 'A speed that rises', make: r => { const a = r.int(0, 20) * 2, b = a + r.int(2, 30) * 2, h = r.int(2, 10); return { q: `A speed rises in a straight line from ${a} to ${b} pallets per hour within ${h} hours. How many pallets is that?`, num: (a + b) / 2 * h, tol: .01, hint: 'The average height times the width.', steps: [`Average speed: $(${a} + ${b}) / 2 = ${(a + b) / 2}$`, `$${(a + b) / 2} \\cdot ${h} = ${(a + b) / 2 * h}$`] }; } },
    { s: 'Left slices', make: r => { const a = r.int(1, 6), w = r.pick([1, 2, 3]), n = 3, f = x => a * x * x, v = w * (f(0) + f(w) + f(2 * w)); return { q: `The speed is $${a === 1 ? '' : a}t^2$. Use 3 slices from 0 to ${n * w}, with the height at the <b>beginning</b> of each slice. What is the sum?`, num: v, tol: .01, hint: `The slices begin at 0, ${w} and ${2 * w}.`, steps: [`Heights: ${f(0)}, ${f(w)}, ${f(2 * w)}`, `$${w} \\cdot ${f(0) + f(w) + f(2 * w)} = ${v}$`, `The exact area is ${plain(a * (3 * w) ** 3 / 3, 1)}`] }; } },
    { s: 'Distance between the two sums', make: r => { const a = r.int(0, 10) * 5, b = a + r.int(2, 20) * 5, L = r.int(2, 12), n = r.pick([10, 20, 50, 100]); return { q: `A speed rises from ${a} to ${b} in ${L} hours. You use ${n} slices. How far are the sum with the left heights and the sum with the right heights apart?`, num: L / n * (b - a), tol: .01, hint: 'Width of a slice times the rise.', steps: [`Width: $${L}/${n} = ${plain(L / n, 2)}$`, `$${plain(L / n, 2)} \\cdot ${b - a} = ${plain(L / n * (b - a), 2)}$`] }; } },
    { s: 'In and out', make: r => { const i = r.int(10, 60), o = r.int(10, 60), a = r.int(2, 6), k = r.int(2, 6), S = r.int(20, 50) * 10; return { q: `The stock is ${S}. For ${a} hours, ${i} pieces per hour come in. After that, ${o} per hour go out for ${k} hours. What is the stock at the end?`, num: S + i * a - o * k, tol: .01, hint: 'Areas below the axis count negative.', steps: [`$${S} + ${i * a} - ${o * k} = ${S + i * a - o * k}$`] }; } },
    /* Part 2: 5-9 */
    { s: 'Integral of a power', make: r => { const n = r.int(1, 3), a = r.int(1, 4) * (n + 1), b = r.int(1, 4); return { q: `What is $\\int_0^{${b}} ${a}x${n > 1 ? `^${n}` : ''}\\,dx$?`, num: a / (n + 1) * b ** (n + 1), tol: .01, hint: `Antiderivative: $\\frac{${a}}{${n + 1}}x^{${n + 1}}$`, steps: [`$${a / (n + 1)} \\cdot ${b}^{${n + 1}} = ${a / (n + 1) * b ** (n + 1)}$`] }; } },
    { s: 'From a to b', make: r => { const a = r.int(1, 4), b = a + r.int(1, 4), p = r.int(1, 5) * 2, q = r.int(1, 12), F = x => p / 2 * x * x + q * x; return { q: `What is $\\int_{${a}}^{${b}} (${p}x + ${q})\\,dx$?`, num: F(b) - F(a), tol: .01, hint: 'Antiderivative at the end minus antiderivative at the beginning.', steps: [`$F(x) = ${p / 2 === 1 ? '' : p / 2}x^2 + ${q}x$`, `$${F(b)} - ${F(a)} = ${F(b) - F(a)}$`] }; } },
    { s: 'A total from a formula', make: r => { const T = r.pick([3, 6, 9, 12]), k = r.int(1, 4), v = k * T ** 3 / 6; return { q: `Trucks arrive at the speed $${k === 1 ? '' : k}\\,(${T}t - t^2)$ per hour, from $t = 0$ to $t = ${T}$. How many trucks arrive in total?`, num: v, tol: .05, hint: `Antiderivative of the bracket: $\\frac{${T}}{2}t^2 - \\frac{1}{3}t^3$`, steps: [`$${k} \\cdot (${plain(T ** 3 / 2, 1)} - ${plain(T ** 3 / 3, 1)}) = ${plain(v, 1)}$`] }; } },
    { s: 'Average of a curve', make: r => { const b = r.int(2, 9), a = r.int(1, 4) * 3; return { q: `A cost changes like $${a}x^2$ for $x$ from 0 to ${b}. What is its average height?`, num: a / 3 * b * b, tol: .01, hint: 'Area divided by width.', steps: [`Area: $${a / 3} \\cdot ${b}^3 = ${a / 3 * b ** 3}$`, `$${a / 3 * b ** 3} / ${b} = ${a / 3 * b * b}$`] }; } },
    { s: 'The lowest stock', make: r => { const t = r.int(2, 6), k = r.int(2, 9), d = k * t * t / 2; return { q: `At the beginning of a day, more goes out than comes in: the slope of the stock is $${k}t - ${k * t}$ pallets per hour. How many pallets must be there at $t = 0$, so that the stock never becomes negative?`, num: d, tol: .01, hint: `The slope is 0 at $t = ${t}$. How much is lost until then?`, steps: [`$\\int_0^{${t}} (${k}t - ${k * t})\\,dt = ${plain(k * t * t / 2, 1)} - ${k * t * t} = -${plain(d, 1)}$`, `So ${plain(d, 1)} pallets`] }; } },
    /* Part 3: 10-14 */
    { s: 'Make the area 1', make: r => { const w = r.int(2, 24); return { q: `A density is $f(x) = c\\,x$ for $x$ from 0 to ${w}, otherwise 0. What is $c$? Three decimals.`, num: 2 / w / w, tol: .0011, hint: `The triangle is ${w} wide and $${w}c$ high.`, steps: [`$\\frac{1}{2} \\cdot ${w} \\cdot ${w}c = 1$`, `$c = \\frac{2}{${w * w}} = ${plain(2 / w / w, 4)}$`] }; } },
    { s: 'Chance of an interval, flat', make: r => { const a = r.int(1, 12), w = r.pick([4, 5, 8, 10, 20]), u = r.int(0, w - 2), v = r.int(u + 1, w); return { q: `All times between ${a} and ${a + w} days are equally likely. What is the chance of a time between ${a + u} and ${a + v} days, in percent?`, num: (v - u) / w * 100, tol: .06, hint: 'Width of the interval divided by the whole width.', steps: [`$${v - u} / ${w} = ${plain((v - u) / w * 100, 1)}\\%$`] }; } },
    { s: 'With a distribution function', make: r => { const a = r.int(1, 5), w = r.pick([4, 5, 10]), x = r.int(1, w - 1), k = r.int(0, 1), p = (x / w) ** 2; return { q: `$F(x) = \\frac{(x - ${a})^2}{${w * w}}$ for $x$ from ${a} to ${a + w}. What is the chance that it takes ${k ? 'longer' : 'at most'} ${k ? 'than ' : ''}${a + x} days, in percent?`, num: (k ? 1 - p : p) * 100, tol: .06, hint: k ? '1 minus $F$.' : '$F$ at this place.', steps: [`$F(${a + x}) = \\frac{${x * x}}{${w * w}} = ${plain(p * 100, 1)}\\%$`, ...(k ? [`$100 - ${plain(p * 100, 1)} = ${plain((1 - p) * 100, 1)}\\%$`] : [])] }; } },
    { s: 'Which date to promise?', make: r => { const a = r.int(1, 6), w = r.pick([4, 5, 6, 8, 10]), p = r.pick([.25, .36, .49, .64, .81]); return { q: `$F(x) = \\frac{(x - ${a})^2}{${w * w}}$ for $x$ from ${a} to ${a + w} days. Which time is kept in ${pc(p)} of the cases? One decimal.`, num: a + w * root(p), tol: .06, hint: `Solve $(x - ${a})^2 = ${plain(p * w * w, 2)}$.`, steps: [`$x = ${a} + ${w} \\cdot ${root(p).toFixed(1)} = ${plain(a + w * root(p), 1)}$`] }; } },
    { s: 'Density of a flat distribution', make: r => { const m = r.pick([4, 5, 8, 10, 16, 20, 25, 40]), u = r.int(0, 1); return { q: `A parcel comes at any moment within ${m} ${u ? 'days' : 'hours'}, all equally likely. How high is the density, per ${u ? 'day' : 'hour'}?`, num: 1 / m, tol: .0006, hint: 'Width times height is 1.', steps: [`$1 / ${m} = ${plain(1 / m, 4)}$`] }; } },
    /* Part 4: 15-18 */
    { s: 'Flat: average and spread', make: r => { const a = r.int(1, 20), w = r.int(2, 24), k = r.int(0, 1); return { q: `A lead time lies between ${a} and ${a + w} days, all values equally likely. What is its ${k ? 'standard deviation? Two decimals.' : 'average?'}`, num: k ? w / root(12) : a + w / 2, tol: .006, hint: k ? '$\\frac{b - a}{\\sqrt{12}}$' : 'The middle.', steps: [k ? `$${w} / 3.464 = ${plain(w / root(12), 2)}$` : `$(${a} + ${a + w}) / 2 = ${a + w / 2}$`] }; } },
    { s: 'Average of a triangle', make: r => { const w = r.int(1, 12) * 3, a = r.int(0, 9); return { q: `A density rises in a straight line from 0 at ${a} to its highest value at ${a + w}, and is 0 outside. Its average lies at two thirds of the way. What is the average?`, num: a + 2 * w / 3, tol: .01, hint: 'Start plus two thirds of the width.', steps: [`$${a} + \\frac{2}{3} \\cdot ${w} = ${a + 2 * w / 3}$`] }; } },
    { s: 'Average from the tail', make: r => { const a = r.int(1, 8), b = a + r.int(1, 10); return { q: `A repair always takes at least ${a} ${a > 1 ? 'hours' : 'hour'}. After that, the chance that it is still running falls in a straight line, to 0 at ${b} hours. What is the average time?`, num: (a + b) / 2, tol: .01, hint: 'Area under $P(T > t)$: a rectangle and a triangle.', steps: [`Rectangle: $${a} \\cdot 1 = ${a}$`, `Triangle: $\\frac{1}{2} \\cdot ${b - a} = ${(b - a) / 2}$`, `Together ${(a + b) / 2}`] }; } },
    { s: 'Average of a whole number', make: r => { const p = [r.int(80, 99), r.int(45, 78), r.int(20, 44), r.int(2, 19)]; return { q: `A customer orders 0 to 4 boxes. $P(X \\ge 1) = ${p[0]}\\%$, $P(X \\ge 2) = ${p[1]}\\%$, $P(X \\ge 3) = ${p[2]}\\%$, $P(X \\ge 4) = ${p[3]}\\%$. What is the average?`, num: p.reduce((a, b) => a + b, 0) / 100, tol: .006, hint: 'Add up these chances.', steps: [`$(${p.join(' + ')}) / 100 = ${plain(p.reduce((a, b) => a + b, 0) / 100, 2)}$`] }; } },
    /* Part 5: 19-23 */
    { s: 'Shortage, flat demand', make: r => { const b = r.int(4, 20) * 10, Q = b - r.int(1, 6) * 5; return { q: `Demand is equally likely between 0 and ${b}. The stock is ${Q}. How many pieces are missing on average? Two decimals.`, num: (b - Q) ** 2 / 2 / b, tol: .006, hint: '$\\frac{(b - Q)^2}{2b}$', steps: [`$\\frac{${b - Q}^2}{2 \\cdot ${b}} = ${plain((b - Q) ** 2 / 2 / b, 2)}$`] }; } },
    { s: 'Shortage, normal demand', make: r => { const [z, L] = r.pick([[0, .3989], [.5, .1978], [1, .0833], [1.5, .0293], [2, .0085]]), s = r.int(2, 30) * 10, m = s * r.int(3, 8); return { q: `Demand is normal with the average ${m} and $\\sigma = ${s}$. The stock is ${m + z * s}. How many pieces are missing on average? ($L(${z}) = ${L}$.) Two decimals.`, num: s * L, tol: .011, hint: '$\\sigma \\cdot L(z)$', steps: [`$z = (${m + z * s} - ${m}) / ${s} = ${z}$`, `$${s} \\cdot ${L} = ${plain(s * L, 2)}$`] }; } },
    { s: 'What is left?', make: r => { const m = r.int(5, 40) * 10, Q = m + r.int(0, 12) * 10, n = r.int(1, 60) / 2; return { q: `The average demand is ${m}, the stock is ${Q}, and ${n} pieces are missing on average. How many pieces are left over on average?`, num: Q - m + n, tol: .01, hint: 'Stock minus demand plus shortage.', steps: [`$${Q} - ${m} + ${n} = ${Q - m + n}$`] }; } },
    { s: 'Share of the demand that is served', make: r => { const m = r.int(5, 40) * 10, n = r.int(1, 30) / 2; return { q: `The average demand is ${m} per week, and ${n} pieces are missing on average. Which share of the demand is served, in percent? One decimal.`, num: (1 - n / m) * 100, tol: .06, hint: '1 minus missing divided by demand.', steps: [`$1 - ${n}/${m} = ${plain((1 - n / m) * 100, 1)}\\%$`] }; } },
    { s: 'Shortage, exponential demand', make: r => { const m = r.int(2, 20) * 10, k = r.pick([1, 1.5, 2, 3]), e = { 1: .3679, 1.5: .2231, 2: .1353, 3: .0498 }[k]; return { q: `Demand is exponential with the average ${m}. The stock is ${m * k}. How many pieces are missing on average? ($e^{-${k}} = ${e}$.) One decimal.`, num: m * e, tol: .06, hint: '$m\\,e^{-Q/m}$', steps: [`$${m} \\cdot ${e} = ${plain(m * e, 1)}$`] }; } },
    /* Part 6: 24-27 */
    { s: 'One trapezoid', make: r => { const a = r.int(2, 40), b = r.int(2, 40), w = r.pick([.5, 1, 2, 3, 4]); return { q: `A sensor shows ${a} and, ${w} ${w === 1 ? 'hour' : 'hours'} later, ${b} pallets per hour. About how many pallets came in between?`, num: (a + b) / 2 * w, tol: .01, hint: 'Average height times width.', steps: [`$\\frac{${a} + ${b}}{2} \\cdot ${w} = ${plain((a + b) / 2 * w, 2)}$`] }; } },
    { s: 'Several trapezoids', make: r => { const y = Array.from({ length: 4 }, () => r.int(2, 30)), w = r.pick([1, 2]), v = w * (y[0] / 2 + y[1] + y[2] + y[3] / 2); return { q: `Every ${w === 1 ? 'hour' : '2 hours'} a sensor shows the speed: ${y.join(', ')}. What is the total with the trapezoid rule?`, num: v, tol: .01, hint: 'The first and the last value count half.', steps: [`$${y[0] / 2} + ${y[1]} + ${y[2]} + ${y[3] / 2} = ${v / w}$`, `Times ${w}: ${v}`] }; } },
    { s: 'How the error falls', make: r => { const e = r.pick([.8, 1.6, 3.2, 6.4]), k = r.pick([2, 4, 10]), w = r.int(0, 1); return { q: `With 10 slices the error is ${e}. You use the ${w ? 'trapezoid rule' : 'left heights'}. What error do you expect with ${10 * k} slices? Four decimals if needed.`, num: w ? e / k / k : e / k, tol: .0006, hint: w ? 'The error falls with the square.' : 'The error falls in proportion.', steps: [w ? `$${e} / ${k}^2 = ${plain(e / k / k, 4)}$` : `$${e} / ${k} = ${plain(e / k, 4)}$`] }; } },
    { s: 'How many random draws?', make: r => { const s = r.int(1, 20) * 5, e = r.pick([.5, 1, 2, 5]); return { q: `One draw has the standard deviation ${s}. The average of $n$ draws should have a standard deviation of ${e}. How large must $n$ be?`, num: (s / e) ** 2, tol: .6, hint: '$\\frac{\\sigma}{\\sqrt{n}} = e$', steps: [`$\\sqrt{n} = ${s}/${e} = ${s / e}$`, `$n = ${plain((s / e) ** 2)}$`] }; } },
    /* Part 7: 28-31 */
    { s: 'How often may it be late?', make: r => { const a = r.int(1, 9), b = a * r.pick([2, 4, 5, 10, 20]); return { q: `One day more in the promise costs ${a}, one day of delay costs ${b}. In how many percent of the cases may the parcel be late at the best promise?`, num: a / b * 100, tol: .06, hint: '$P(T > p^*) = \\frac{\\text{cost of a day more}}{\\text{cost of a late day}}$', steps: [`$${a} / ${b} = ${plain(a / b * 100, 1)}\\%$`] }; } },
    { s: 'The best promise, flat', make: r => { const a = r.int(1, 8), w = r.pick([4, 5, 8, 10]), p = r.pick([.1, .2, .25, .5]), c = r.int(1, 6); return { q: `Delivery times are equally likely between ${a} and ${a + w} days. A day more in the promise costs ${c}, a late day costs ${plain(c / p)}. How many days should you promise? One decimal.`, num: a + w * (1 - p), tol: .06, hint: `The parcel may be late in ${pc(p)} of the cases.`, steps: [`On time in ${pc(1 - p)}`, `$${a} + ${1 - p} \\cdot ${w} = ${plain(a + w * (1 - p), 1)}$`] }; } },
    { s: 'Slope of a cost with an integral', make: r => { const a = r.int(2, 9), b = r.int(12, 40), p = r.int(5, 60); return { q: `$C(p) = ${a}p + ${b} \\cdot E\\big((T - p)^+\\big)$. At today's promise, ${p}% of the parcels are late. What is the slope of the cost?`, num: a - b * p / 100, tol: .006, hint: `$${a} - ${b} \\cdot P(T > p)$`, steps: [`$${a} - ${b} \\cdot ${p / 100} = ${plain(a - b * p / 100, 2)}$`, a - b * p / 100 < 0 ? 'Negative: promise a later date.' : a - b * p / 100 > 0 ? 'Positive: promise an earlier date.' : 'Exactly right.'] }; } },
    { s: 'One more piece in stock', make: r => { const p = r.int(2, 40), n = r.int(2, 20) * 5; return { q: `The stock is not enough in ${p}% of the weeks. You add ${n} pieces. About how many fewer pieces will be missing per week on average, if you use only the slope?`, num: n * p / 100, tol: .01, hint: 'The slope of the shortage is minus the chance to run out.', steps: [`$${n} \\cdot ${p / 100} = ${plain(n * p / 100, 2)}$`, 'A little less in truth, because the chance falls with each piece.'] }; } }],
  quiz: [
    { q: 'What is an integral of a flow over the time?', opts: [['The total amount', 'Speed times time, added up over thin slices.'], ['The highest flow', 'For this you look for a flat point.'], ['The change of the flow', 'This is the derivative.']] },
    { q: 'What is $\\int_0^2 (3x^2 + 4)\\,dx$?', num: 16, tol: .01, hint: '$x^3 + 4x$', why: '$8 + 8 = 16$.' },
    { q: 'Why is $A\' = r$, if $A$ is the area under $r$ from the beginning until now?', opts: [['A thin new slice has the height $r$, so the area grows by $r$ times the width', 'This is the whole proof.'], ['Because the area is always larger than the curve', 'This is not even true.'], ['Because of the units', 'They fit, but this is not a proof.']] },
    { q: 'The slope of the stock is $2t - 10$ pallets per hour. How many pallets are needed at $t = 0$, so that the stock never falls below 0?', num: 25, tol: .01, hint: 'Lowest at $t = 5$.', why: '$25 - 50 = -25$.' },
    { q: 'The density at 3 days is 0.4. What does this say?', opts: [['Around 3 days, the chance is about 0.4 per day', 'For example 4% for a tenth of a day.'], ['The chance of 3 days is 40%', 'A single value has the chance 0.'], ['40% of the deliveries take at most 3 days', 'This would be $F(3) = 0.4$.']] },
    { q: 'All times between 4 and 10 days are equally likely. Which time can you promise with 90%?', num: 9.4, tol: .01, hint: '90% of the way from 4 to 10.', why: '$4 + 0.9 \\cdot 6 = 9.4$.' },
    { q: 'A supplier needs "15 to 27 days", all equally likely. What is the standard deviation? Two decimals.', num: 3.46, tol: .01, hint: '$12/\\sqrt{12}$', why: '$\\sqrt{12} = 3.46$.' },
    { q: 'What is the area under $P(D > x)$ to the right of the stock $Q$?', opts: [['The average number of missing pieces', 'The tail formula, starting at $Q$.'], ['The chance to run out', 'This is the height at $Q$.'], ['The average stock', 'This lies above the curve, to the left of $Q$.']] },
    { q: 'Normal demand, average 800, $\\sigma = 200$, stock 1,200. $L(2) = 0.0085$. How many pieces are missing on average?', num: 1.7, tol: .01, hint: '$200 \\cdot 0.0085$', why: '1.7 pieces of 800. The demand is served to 99.8%, while 2.3% of the periods run out.' },
    { q: 'What is right about random numbers and slices?', opts: [['Slices are better for one variable, random numbers for many', 'The error of random numbers does not depend on the number of variables.'], ['Random numbers are always better, because they are modern', 'For one variable they are much slower.'], ['Slices are always better, because they are exact', 'With 20 variables you would need endless many boxes.']] },
    { q: 'A sensor shows 12, 18, 10 pallets per hour, one hour apart. What is the total over the two hours, with straight tops?', num: 29, tol: .01, hint: 'Half, whole, half.', why: '$6 + 18 + 5 = 29$.' },
    { q: 'A day more in the promise costs 4, a late day costs 16. At today\'s promise, 40% are late. What do you do?', opts: [['Promise a later date', '40% is more than $4/16 = 25\\%$.'], ['Promise an earlier date', 'This makes even more parcels late.'], ['Nothing', 'Only at 25% late parcels.']] },
    { q: 'The stock is not enough in 10% of the weeks. You add one piece. By how much does the average shortage fall?', num: .1, tol: .005, hint: 'The slope is a chance.', why: 'The extra piece is needed in 10% of the weeks. So it saves 0.1 pieces on average.' }],
  handoff: ['t10', 'You can now work with numbers that take any value, and you know the exact price of a shortage. All of it assumed that the distribution is known. In reality you have only a sample. T10 asks how much 50 measurements are worth.'],
  figs: {
    slices(b) { figure(b, 'Thinner and thinner', 'Pallets per hour between 6:00 and 12:00.'); let n = 3, at = 0; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 280, w => { const F = frame(w, 280, [0, 6, [0, 1, 2, 3, 4, 5, 6], '', v => 6 + v + ':00'], [0, 40, [0, 10, 20, 30, 40], 'pallets per hour']), k = 6 / n; let s = ''; for (let i = 0; i < n; i++) { const h = at === 'mid' ? (IN(i * k) + IN((i + 1) * k)) / 2 : IN((i + at) * k), x = F.X(i * k), z = F.X((i + 1) * k); s += at === 'mid' ? `<path d="M${x} ${F.Y(0)}V${F.Y(IN(i * k))}L${z} ${F.Y(IN((i + 1) * k))}V${F.Y(0)}Z" fill="var(--teal)" opacity=".35" stroke="var(--mist)"/>` : `<rect x="${x}" y="${F.Y(h)}" width="${z - x}" height="${F.Y(0) - F.Y(h)}" fill="var(--teal)" opacity=".35" stroke="var(--mist)"/>`; } return F.grid + s + `<path d="${F.curve(IN)}" fill="none" stroke="var(--navy)" stroke-width="4"/>`; }, 'Area cut into slices', true), go = () => { draw(); const v = at === 'mid' ? trap(IN, 0, 6, n) : rect(IN, 0, 6, n, at); say.innerHTML = `${n} slices: <b>${fmt(v, 1)}</b> pallets. The exact area is 144. ${Math.abs(v - 144) < .05 ? 'No difference to see any more.' : v < 144 ? 'Too little.' : 'Too much.'}`; }; controls(b, seg('Height of a slice', [['0', 'At the beginning'], ['1', 'At the end'], ['mid', 'Straight top']], '0', v => { at = v === 'mid' ? v : +v; go(); }), range('Slices', { min: 2, max: 40, value: n }, v => { n = v; go(); })); b.append(say); go(); },
    grow(b) { figure(b, 'The area grows', 'Top: the flow. Bottom: how many pallets came in until now.'); let t = 4; const h = el('<div></div>'), say = el('<p class="say" role="status"></p>'), hr = [0, 2, 4, 6, 8, 10, 12], tm = v => `${6 + Math.floor(v)}:${String(Math.round(v % 1 * 60)).padStart(2, '0')}`, up = plot(h, 200, w => { const F = frame(w, 200, [0, 12, hr, '', v => 6 + v + ':00'], [0, 40, [0, 20, 40], 'pallets per hour']); return F.grid + `<path d="${F.curve(IN, 0, Math.max(.05, t))}L${F.X(t)} ${F.Y(0)}L${F.X(0)} ${F.Y(0)}Z" fill="var(--teal)" opacity=".35"/><path d="${F.curve(IN)}" fill="none" stroke="var(--teal)" stroke-width="4"/><path d="M${F.X(t)} ${F.Y(0)}V${F.Y(IN(t))}" stroke="var(--hot)" stroke-width="4"/>`; }, 'Flow with the area until now'), dn = plot(h, 200, w => { const F = frame(w, 200, [0, 12, hr, '', v => 6 + v + ':00'], [0, 300, [0, 100, 200, 300], 'pallets until now']), L = 1.4, a = Math.max(0, t - L), z = Math.min(12, t + L), y = v => UP(t) + IN(t) * (v - t); return F.grid + `<path d="${F.curve(UP)}" fill="none" stroke="var(--navy)" stroke-width="4"/><path d="M${F.X(a)} ${F.Y(Math.max(0, y(a)))}L${F.X(z)} ${F.Y(Math.min(300, y(z)))}" stroke="var(--hot)" stroke-width="3"/><circle cx="${F.X(t)}" cy="${F.Y(UP(t))}" r="7" fill="var(--navy)"/>`; }, 'Total with its slope'), go = () => { up(); dn(); say.innerHTML = `At ${tm(t)}: <b>${fmt(UP(t))}</b> pallets until now. The red height above is ${fmt(IN(t))}, and the red slope below is <b>${fmt(IN(t))}</b> per hour. They are always equal.`; }; b.append(h); controls(b, range('Time', { min: .5, max: 12, step: .5, value: t, show: tm }, v => { t = v; go(); })); b.append(say); go(); },
    reserve(b) { figure(b, 'Stock over the day', 'Goods come in like a wave, and 24 pallets go out every hour.'); let s = 10; const S = t => s + UP(t) - OUT * t, say = el('<p class="say" role="status"></p>'), draw = plot(b, 290, w => { const F = frame(w, 290, [0, 12, [0, 2, 4, 6, 8, 10, 12], '', v => 6 + v + ':00'], [-40, 80, [-40, 0, 40, 80], 'pallets in stock']); return F.grid + `<rect x="48" y="${F.Y(0)}" width="${w - 60}" height="${F.Y(-40) - F.Y(0)}" fill="var(--hot)" opacity=".26"/><path data-k="s" d="${F.curve(S)}" fill="none" stroke="var(--teal)" stroke-width="4"/><circle data-k="l" cx="${F.X(6 - root(12))}" cy="${F.Y(S(6 - root(12)))}" r="7" fill="var(--hot)"/><circle data-k="h" cx="${F.X(6 + root(12))}" cy="${F.Y(Math.min(80, S(6 + root(12))))}" r="7" fill="var(--navy)"/>`; }, 'Stock curve over the day'), go = () => { draw(); const l = S(6 - root(12)); say.innerHTML = `Start with ${s}. Lowest point at 8:32: <b>${fmt(l, 1)}</b>. ${l < 0 ? 'The factory stands still.' : `It is enough${l > 5 ? ', with more than necessary' : ''}.`} Highest point at 15:28: ${fmt(S(6 + root(12)))}.`; }; controls(b, range('Pallets at 6:00', { min: 0, max: 45, value: s }, v => { s = v; go(); })); b.append(say); go(); },
    density(b) { figure(b, 'Chance of an interval', 'Delivery time in days. The shaded area is the chance.'); let a = 3, z = 4; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 260, w => { const F = frame(w, 260, [1, 7, [1, 2, 3, 4, 5, 6, 7], 'days'], [0, .6, [0, .2, .4, .6], 'density per day', v => fmt(v, 1)]); return F.grid + `<path d="M${F.X(a)} ${F.Y(0)}L${F.X(a)} ${F.Y(DF(a))}L${F.X(z)} ${F.Y(DF(z))}L${F.X(z)} ${F.Y(0)}Z" fill="var(--hot)" opacity=".45"/><path d="M${F.X(1)} ${F.Y(0)}H${F.X(2)}L${F.X(6)} ${F.Y(.5)}V${F.Y(0)}H${F.X(7)}" fill="none" stroke="var(--teal)" stroke-width="4" stroke-linejoin="round"/>`; }, 'Density of the delivery time'), go = () => { if (z < a) [a, z] = [z, a]; draw(); say.innerHTML = `Between ${fmt(a, 1)} and ${fmt(z, 1)} days: <b>${pc(DC(z) - DC(a), 1)}</b>.${z - a < .05 ? ' A single moment has no area, so its chance is 0.' : ''}`; }; controls(b, range('From', { min: 2, max: 6, step: .1, value: a, show: v => fmt(v, 1) + ' days' }, v => { a = Math.min(v, z); go(); }), range('To', { min: 2, max: 6, step: .1, value: z, show: v => fmt(v, 1) + ' days' }, v => { z = Math.max(v, a); go(); })); b.append(say); go(); },
    tail(b) { figure(b, 'The average is an area', 'Chance that the delivery takes longer than x days.'); let k = 'd'; const G = { d: ['Our supplier', x => 1 - DC(x), 14 / 3], e: ['Exponential, average 3', x => Math.exp(-x / 3), 3], u: ['Flat, 1 to 7', x => x < 1 ? 1 : x > 7 ? 0 : (7 - x) / 6, 4] }, say = el('<p class="say" role="status"></p>'), draw = plot(b, 260, w => { const F = frame(w, 260, [0, 12, [0, 2, 4, 6, 8, 10, 12], 'x in days'], [0, 1, [0, .5, 1], 'chance to take longer', v => pc(v)]), [, f, m] = G[k]; return F.grid + `<path d="${F.curve(f, 0, 12, 240)}L${F.X(12)} ${F.Y(0)}L${F.X(0)} ${F.Y(0)}Z" fill="var(--teal)" opacity=".35"/><path d="${F.curve(f, 0, 12, 240)}" fill="none" stroke="var(--teal)" stroke-width="4"/><path data-k="m" d="M${F.X(0)} ${F.Y(1)}H${F.X(m)}V${F.Y(0)}" fill="none" stroke="var(--hot)" stroke-width="3" stroke-dasharray="6 4"/>`; }, 'Tail function with an equal rectangle'), go = () => { draw(); say.innerHTML = `${G[k][0]}. The shaded area is <b>${fmt(G[k][2], 2)}</b> days. The red rectangle has the same area: height 1, width ${fmt(G[k][2], 2)}. So the area is the average.`; }; controls(b, seg('Delivery time', Object.entries(G).map(([a, g]) => [a, g[0]]), k, v => { k = v; go(); })); b.append(say); go(); },
    short(b) { figure(b, 'Sold, missing, left', 'Demand of a week: normal, average 200, σ = 40.'); let Q = 210; const f = x => 1 - PHI((x - 200) / 40), say = el('<p class="say" role="status"></p>'), draw = plot(b, 270, w => { const F = frame(w, 270, [0, 340, [0, 50, 100, 150, 200, 250, 300], 'pieces'], [0, 1, [0, .5, 1], 'chance that the demand is larger', v => pc(v)]); return F.grid + `<path d="${F.curve(f, 0, Q)}L${F.X(Q)} ${F.Y(0)}L${F.X(0)} ${F.Y(0)}Z" fill="var(--teal)" opacity=".4"/><path d="${F.curve(f, Q, 340)}L${F.X(340)} ${F.Y(0)}L${F.X(Q)} ${F.Y(0)}Z" fill="var(--hot)" opacity=".7"/><path d="${F.curve(f, 0, Q)}L${F.X(Q)} ${F.Y(1)}L${F.X(0)} ${F.Y(1)}Z" fill="var(--navy)" opacity=".2"/><path d="${F.curve(f)}" fill="none" stroke="var(--ink)" stroke-width="2.5"/><path d="M${F.X(Q)} ${F.Y(1)}V${F.Y(0)}" stroke="var(--ink)" stroke-width="2.5"/>`; }, 'Tail function split by the stock'), go = () => { draw(); const s = 40 * LOSS((Q - 200) / 40); say.innerHTML = `Stock ${Q}. Sold <b>${fmt(200 - s, 1)}</b>, missing <b>${fmt(s, 1)}</b>, left <b>${fmt(Q - 200 + s, 1)}</b> on average. It runs out in ${pc(f(Q), 1)} of the weeks.`; }; b.append(legend([['Sold', 'var(--teal)'], ['Missing', 'var(--hot)'], ['Left', 'var(--navy)']])); controls(b, range('Stock', { min: 120, max: 320, step: 2, value: Q }, v => { Q = v; go(); })); b.append(say); go(); },
    random(b) { figure(b, 'The random way to 0.83', 'Average shortage of the shop, after more and more random weeks. The dashed line is the exact value.'); let seed = 1, N = 1000; const EX = 40 * LOSS(1.65), run = () => { const r = Model.rng(seed * 97 + 5), o = []; let s = 0; for (let i = 1; i <= 20000; i++) { s += Math.max(0, 200 + 40 * root(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r()) - 266); if (i <= 100 ? i % 5 === 0 : i % 100 === 0) o.push([i, s / i]); } return o; }; let P = run(); const say = el('<p class="say" role="status"></p>'), draw = plot(b, 270, w => { const F = frame(w, 270, [0, N, [0, N / 4, N / 2, 3 * N / 4, N], 'random weeks'], [0, 3, [0, 1, 2, 3], 'pieces missing on average']); return F.grid + `<path d="M48 ${F.Y(EX)}H${w - 12}" stroke="var(--navy)" stroke-width="2" stroke-dasharray="6 4"/><path d="${line(P.filter(p => p[0] <= N).map(([x, y]) => [F.X(x), F.Y(Math.min(3, y))]))}" fill="none" stroke="var(--teal)" stroke-width="3"/>`; }, 'Running average of the simulation', true), go = () => { draw(); const v = P.filter(p => p[0] <= N).at(-1)[1]; say.innerHTML = `After ${fmt(N)} weeks: <b>${fmt(v, 2)}</b>. Exact: ${fmt(EX, 2)}. The usual error at this point is about ${fmt(4.3 / root(N), 2)}.`; }, bt = el('<button type="button" class="go">New random weeks</button>'); bt.onclick = () => { seed++; P = run(); go(); }; controls(b, seg('Weeks', [['200', '200'], ['1000', '1,000'], ['5000', '5,000'], ['20000', '20,000']], '1000', v => { N = +v; go(); }), bt); b.append(say); go(); },
    promise(b) { figure(b, 'Which date should the page show?', 'Cost per order.'); let c = 12, p = 4; const late = x => { let s = 0; for (let i = 0; i < 200; i++) s += 1 - DC(x + (i + .5) * (6 - x) / 200); return s * (6 - x) / 200; }, C = x => 3 * x + c * late(x), say = el('<p class="say" role="status"></p>'), draw = plot(b, 280, w => { const F = frame(w, 280, [2, 6, [2, 3, 4, 5, 6], 'promised days'], [0, 60, [0, 20, 40, 60], 'cost per order']); return F.grid + `<path d="${F.curve(x => 3 * x)}" fill="none" stroke="var(--navy)" stroke-width="3"/><path d="${F.curve(x => c * late(x))}" fill="none" stroke="var(--hot)" stroke-width="3"/><path d="${F.curve(C)}" fill="none" stroke="var(--teal)" stroke-width="4"/><circle data-k="p" cx="${F.X(p)}" cy="${F.Y(Math.min(60, C(p)))}" r="8" fill="var(--teal)"/>`; }, 'Cost of a promise'), go = () => { draw(); const b0 = 2 + 4 * root(1 - 3 / c); say.innerHTML = `Promise ${fmt(p, 1)} days: ${pc(1 - DC(p))} of the parcels are late, cost <b>${fmt(C(p), 1)}</b>. The best promise is ${fmt(b0, 2)} days with ${pc(3 / c)} late and a cost of ${fmt(C(b0), 1)}.`; }; b.append(legend([['Customers who leave', 'var(--navy)'], ['Late parcels', 'var(--hot)'], ['Together', 'var(--teal)']])); controls(b, range('Promise', { min: 2, max: 6, step: .1, value: p, show: v => fmt(v, 1) + ' days' }, v => { p = v; go(); }), range('Cost of a late day', { min: 6, max: 24, step: 1, value: c }, v => { c = v; go(); })); b.append(say); go(); }
  } };
}
