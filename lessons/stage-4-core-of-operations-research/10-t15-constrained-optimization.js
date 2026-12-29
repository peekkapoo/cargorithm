/* T15: constrained optimization. All examples are invented.
   Ads: profit 40√x + 30√y with x + y = 25 (million): x = 16, y = 9, profit 250, price 5. In general value(b) = 50√b. */
{ const R = String.raw, { sum } = Stat, IMP = 'import numpy as np\nimport pandas as pd\n', root = Math.sqrt,
  plain = (x, d = 0) => fmt(x, d).replace(/,/g, '').replace('−', '-'), pc = (x, d = 0) => fmt(x * 100, d) + '%',
  tab = (h, rows) => `<div class="scroll"><table><thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,
  code = s => `<pre class="ex"><code>${s}</code></pre>`,
  ads = (x, y) => 40 * root(x) + 30 * root(y),
  /* find the price at which use(price) = limit, use falls */
  price = (use, limit, hi = 1e4) => { if (use(0) <= limit) return 0; let lo = 0; for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; use(m) > limit ? lo = m : hi = m; } return hi; },
  /* three products in one room: [name, a year, holding cost, m³ (tenths)], 40 per order */
  ROOM = [['Pillows', 900, 2, 1], ['Lamps', 1000, 8, .2], ['Cameras', 1600, 20, .05]], lot = (p, l) => root(2 * 40 * p[1] / (p[2] + 2 * l * p[3])), lots = l => ROOM.map(p => lot(p, l)), space = q => sum(q.map((x, i) => x * ROOM[i][3])), bill = q => sum(q.map((x, i) => 40 * ROOM[i][1] / x + ROOM[i][2] * x / 2)), roomPrice = V => price(l => space(lots(l)), V), squeeze = V => { const q = lots(0), s = Math.min(1, V / space(q)); return q.map(x => x * s); },
  /* three channels: profit a·ln(1 + x), budget b */
  CH = [60, 40, 15], pour = (b, a = CH) => { const l = b > 0 ? (() => { let lo = 1e-9, hi = Math.max(...a); for (let i = 0; i < 90; i++) { const m = (lo + hi) / 2; sum(a.map(z => Math.max(0, z / m - 1))) > b ? lo = m : hi = m; } return hi; })() : Math.max(...a); return { l, x: a.map(z => Math.max(0, z / l - 1)) }; },
  /* the workshop of R2 with walls of glass: the point for a given repulsion */
  inside = mu => { let x = 10, y = 10; for (let k = 0; k < 300; k++) { const s = [90 - x - 3 * y, 100 - 2 * x - 2 * y, x, y], A = [[-1, -3], [-2, -2], [1, 0], [0, 1]], g = [400, 600], H = [0, 0, 0]; A.forEach((a, i) => { g[0] += mu * a[0] / s[i]; g[1] += mu * a[1] / s[i]; H[0] += mu * a[0] * a[0] / s[i] ** 2; H[1] += mu * a[0] * a[1] / s[i] ** 2; H[2] += mu * a[1] * a[1] / s[i] ** 2; }); const D = H[0] * H[2] - H[1] ** 2, u = (H[2] * g[0] - H[1] * g[1]) / D, v = (H[0] * g[1] - H[1] * g[0]) / D; let t = 1; const ok = () => A.every((a, i) => s[i] + t * (a[0] * u + a[1] * v) > 0); while (!ok()) t /= 2; if (t < 1) t *= .9; x += t * u; y += t * v; if (Math.abs(u) + Math.abs(v) < 1e-9) break; } return { x, y, v: 400 * x + 600 * y, p: [mu / (90 - x - 3 * y), mu / (100 - 2 * x - 2 * y)] }; },
  mixture = s => { const w = s.map(x => 1 / x ** 2), t = sum(w); return { w: w.map(x => x / t), sd: root(1 / t) }; };
Lessons.t15 = { code: 'T15', title: 'Constrained optimization', cpim: null,
  lead: 'Without rules, the best point is where the slope is zero. But real problems have a budget, a room that is too small, a limit for CO₂. Then the best point stands at a wall, and the slope is not zero at all. This lesson gives the wall a price. With this one idea you can divide a budget, prove that you are done, and understand how modern solvers work.',
  strands: ['math'],
  days: [
    ['Along the fence', ['budget', 'touch', 'lagrange', 'drill1'], 65, 'You will divide 25 million between two channels, and see why the best point is where two lines touch.'],
    ['The price of the rule', ['lambda', 'envelope', 'dial', 'drill2'], 65, 'You will find out what one more million is worth, prove it, and solve a problem by turning one dial.'],
    ['Rules that may sleep', ['room', 'kkt', 'water', 'drill3'], 75, 'You will put three products into a room that is too small, and learn the four conditions that every best plan obeys.'],
    ['When is flat enough?', ['bowl', 'sets', 'global', 'drill4'], 65, 'You will learn the one property that makes a problem easy, and prove why.'],
    ['A bound from prices', ['floor', 'gap', 'everett', 'drill5'], 65, 'You will turn prices into a proof, see when it fails, and use it anyway.'],
    ['Through the middle', ['penalty', 'barrier', 'solver', 'drill6'], 65, 'You will build a solver that never touches a wall, and find the shadow prices of R3 on its way.'],
    ['Mixtures', ['variance', 'carbon', 'report', 'drill7'], 60, 'You will mix three suppliers so that together they are better than the best one, and set a price for CO₂.']],
  sections: [
    { id: 'budget', lens: 'sc', title: '25 million for two channels', html: R`
<p>T14 taught you to climb a hill until no direction goes up. In real life you rarely reach the top, because a fence stands in the way: a budget, a room, a number of hours. In the last lessons you met such fences again and again, and each time we found a trick: move one lamp, exchange two neighbors, set a price. It was always the same trick. This lesson shows what stands behind it.</p>
<p>Begin with the smallest case. You have 25 million VND a month for advertising, and two channels: a video platform and a search engine. From old data you know what the money brings (in million, too):</p>
$$f(x, y) = 40\sqrt{x} + 30\sqrt{y} \qquad\text{with}\qquad x + y = 25$$
<p>The roots say that each additional million brings less than the one before (T8). What would your colleagues do? One says: "Video is better, so everything into video." That brings $40 \cdot 5 = 200$. Another one says: "Half and half." That brings 247.5. The second one does not even look at the numbers, but he is much better. Can we beat him, and how would we know that nobody can beat us?</p>
<p>In T14 you walked in the direction of the gradient until it was zero. Here it is <b>never</b> zero. More money is always better in both channels. The only thing that stops you is the budget. So the best point lies somewhere on the line $x + y = 25$, and the old test cannot find it.</p>
<p>You could replace $y$ by $25 - x$ and use T8. For one simple rule this works, and it is good to check later results in this way. But with a curved rule, or with ten rules, it does not. So let us find a way that works for all of them.</p>
<div data-ask="0"></div>` },
    { id: 'touch', lens: 'math', title: 'Where two lines touch', html: R`
<p>Draw the contour lines of the profit, as in T14, and the budget as a fence. You may only walk along the fence. How do you notice that you have reached the best point, if you can see nothing but the lines near your feet?</p>
<p>Move the money for video, and watch the two arrows. One shows the steepest way up, the other one stands perpendicular on the fence. What happens to them when the profit is highest?</p>
<div data-fig="fence"></div>
<p>As long as you <b>cross</b> contour lines, you go up or down. If you go up, continue, and if you go down, turn around. You are at the best point only when you do neither, and that is where the fence runs <b>along</b> a contour line. There the two lines touch and do not cross.</p>
<p>This is a picture, and we want an equation. Remember that the gradient is always perpendicular to the contour line (T14). And for the rule $g(x, y) = x + y$, the gradient $\nabla g = (1, 1)$ is perpendicular to the fence. If the two lines have the same direction, their perpendicular arrows have the same direction, too. One arrow is a multiple of the other:</p>
$$\boxed{\,\nabla f = \lambda\,\nabla g\,}$$
<p>This is the whole idea. Read it as a sentence: at the best point, the hill still wants to pull you up, but it pulls <b>only against the fence</b>, and not along it. Joseph-Louis Lagrange wrote it down in the 18th century, for mechanics: a ball on a wire rests where the force pulls only against the wire. The number $\lambda$ (lambda) is the [[Lagrange multiplier::The number that connects the gradient of the goal with the gradient of a rule. It is the price of the rule]]. For the moment it is only a number that makes two arrows equally long. Do not worry if you do not know what it means. In the next part it will become the most important number of the lesson.</p>
<div data-ask="1"></div>` },
    { id: 'lagrange', lens: 'math', title: 'Three equations', html: R`
<p>Now calculate. The partial derivatives of $f$ are $\frac{20}{\sqrt{x}}$ and $\frac{15}{\sqrt{y}}$, and those of $g$ are 1 and 1:</p>
$$\frac{20}{\sqrt{x}} = \lambda \qquad \frac{15}{\sqrt{y}} = \lambda \qquad x + y = 25$$
<p>There are three unknowns and three equations. From the first two follows $\sqrt{x} = \frac{20}{\lambda}$ and $\sqrt{y} = \frac{15}{\lambda}$. Put them into the third one, and you get $\frac{400 + 225}{\lambda^2} = 25$, so $\lambda = 5$. Then <b>$x = 16$ and $y = 9$</b>, with a profit of $160 + 90 = 250$.</p>
<p>Test the answer by hand. Move one million from video to search, and the profit is $40\sqrt{15} + 30\sqrt{10} = 249.8$. Move it the other way, and it is $40\sqrt{17} + 30\sqrt{8} = 249.8$. Both are worse, but only by 0.2, although a whole million has changed its place. This is what "flat" means at the best point, and you will need it in Part 2.</p>
<p>Read the first two equations again, without letters: <i>the last million brings the same in both channels</i>. If video brought 6 and search 4, you would move money from search to video. You know this argument. In S16 it was the last lamp in each region, in S19 the last m³ of space, in R3 the last hour. Each time we proved it from the beginning. It was always the same theorem, and now it has its name.</p>
<p>One often packs everything into one function, the [[Lagrangian::The goal minus the price times the broken part of the rule. Its flat point is the best point under the rule]]:</p>
$$\mathcal{L}(x, y, \lambda) = f(x, y) - \lambda\,\big(g(x, y) - b\big)$$
<p>Why is this useful? Its derivatives by $x$ and $y$ give the first two equations, and its derivative by $\lambda$ gives the rule back. So a problem <b>with</b> a fence has become a problem <b>without</b> a fence, and you can use everything from T14. The price for this is one more unknown.</p>
<div data-run="0"></div>
<div data-ask="2"></div>` },
    { id: 'drill1', lens: 'math', title: 'Practice: along the fence', html: '<div data-drills="0-3"></div>' },
    { id: 'lambda', lens: 'sc', title: 'What does one more million bring?', html: R`
<p>Lambda was only a helper, a number that we needed on the way to $x$ and $y$. When the answer is found, most people throw it away. But look at its value, which is 5. Now increase the budget from 25 to 26 and calculate again. The profit grows from 250 to 254.95. That is <b>4.95</b> more, almost exactly 5.</p>
<p>Is this an accident? For our example you can check it completely, because the answer can be written for every budget. With a budget $b$, the best profit is</p>
$$V(b) = 50\sqrt{b} \qquad\Rightarrow\qquad V'(b) = \frac{25}{\sqrt{b}} \qquad\Rightarrow\qquad V'(25) = 5 = \lambda$$
<p>So it is exact. The multiplier tells you what one more unit of the rule is worth. It is the shadow price of R3, but now for curves. And this is why it stood in front of the fence in our equation: it measures how strongly the hill pulls against it. A fence at which nobody pulls has no price.</p>
<p>As with every slope, ask how far it is valid. The straight line in the figure is the promise "price times change". For which changes is it honest, and does it promise too much or too little?</p>
<div data-fig="value"></div>
<p>It always promises too much, in both directions, because the curve bends down. You know this from the stairs in R3. So lambda answers a question that nobody asked the model. If the bank wants 3 million for one more million, take it. At a budget of 69.4 million, lambda is 3, and you should stop. One calculation, and the boss gets a rule for the whole year.</p>
<div data-ask="3"></div>` },
    { id: 'envelope', lens: 'math', title: 'Why the plan does not matter', html: R`
<p>Something is strange here, and a careful student will not let it pass. If the budget grows, the best plan changes, too: $x$ and $y$ both move. So the new profit depends on how they move. But the price 5 was calculated from the <b>old</b> plan. How can it know what the new plan will do?</p>
<p><b>Proof.</b> Let $x(b)$ and $y(b)$ be the best plan for the budget $b$, and let $V(b)$ be its profit. With the chain rule (T14)</p>
$$V'(b) = f_x \cdot x'(b) + f_y \cdot y'(b)$$
<p>At the best point $f_x = \lambda g_x$ and $f_y = \lambda g_y$. So</p>
$$V'(b) = \lambda\,\big(g_x\,x'(b) + g_y\,y'(b)\big)$$
<p>The bracket is the speed at which $g$ grows along the plan. But the plan always uses the whole budget, so $g(x(b), y(b)) = b$. Therefore $g$ grows exactly as fast as $b$, the bracket is 1, and $V'(b) = \lambda$. $\blacksquare$</p>
<p>In words: the price does not know where the new million will go. It does not have to. At the best point, all ways to use a little more money are equally good, so it does not matter which one you take. This is the flatness that you tested by hand, when a whole million changed its place and only 0.2 was lost.</p>
<p>Economists call this the envelope theorem. It saves a lot of work: to see how a small change in the <b>data</b> changes the best <b>value</b>, you do not have to solve the problem again. Keep the old plan, and calculate what the change costs there.</p>
<div data-ask="4"></div>` },
    { id: 'dial', lens: 'tech', title: 'One dial for everything', html: R`
<p>We have used the budget to find the price. Now turn the whole thing around, and this is the step that makes Lagrange so powerful in practice. Forget the budget. Say to each channel: "Take as much as you like, but each million costs you $\lambda$." Then video calculates alone, without looking at search:</p>
$$\max_x\ 40\sqrt{x} - \lambda x \quad\Rightarrow\quad x = \Big(\frac{20}{\lambda}\Big)^2$$
<p>Search does the same. If the price is 4, they want $25 + 14.1 = 39.1$ together, which is too much. If it is 8, they want $6.3 + 3.5 = 9.8$, which is too little. So somewhere between lies the price at which they want exactly 25.</p>
<p>So you have a machine with <b>one dial</b>. Turn it up if too much is used, and down if too little. After 20 halvings of the interval you know the price to six digits. And now the important point: it does not matter if there are 2 channels or 2 million products. The equations would grow to 2 million. The dial stays one dial.</p>
<p class="key">A shared rule makes a problem difficult because everybody depends on everybody. A price makes everybody independent again.</p>
<p>You played this game in R3 with the press and two departments. There we had to be careful, because at the right price a department did not care, and somebody had to say the number. Here this does not happen. The curves are bent, so each channel has exactly one best amount for each price. The more a curve bends, the better a price can lead.</p>
<p>This is also how a company can work without a boss who knows everything. The head office sets one price, and each department decides for itself. You will use it for 500 products in S18, and for very large problems in R13.</p>
<div data-ask="5"></div>` },
    { id: 'drill2', lens: 'math', title: 'Practice: the price', html: '<div data-drills="4-8"></div>' },
    { id: 'room', lens: 'sc', title: 'Three products, one room', html: R`
<p>Use it for something from your own work. A shop orders pillows, lamps and cameras. For each one, S5 gives the best lot. But all three share one small room, and they are very different:</p>
${tab(['', 'A year', 'Holding cost per piece', 'Space per piece', 'Best lot alone', 'Space for it'], ROOM.map((p, i) => [p[0], fmt(p[1]), p[2], fmt(p[3], 2), fmt(lots(0)[i], 1), fmt(lots(0)[i] * p[3], 1)]))}
<p>(One order costs 40.) Together they need 213.7 units of space, but the room has only <b>120</b>. What can you do now?</p>
<p>Most people make all lots smaller by the same factor, 56%. It is simple, and everybody says that it is fair. It costs ${fmt(bill(squeeze(120)))} a year, against ${fmt(bill(lots(0)))} with a large room. Before you read on, look at the table and ask who should give up something.</p>
<p>Lagrange has a better idea. Give the space a price. Then a piece does not only cost its holding cost $h$, but also rent for its place:</p>
$$\min \sum_i \Big(\frac{K d_i}{q_i} + \frac{h_i q_i}{2}\Big) + \lambda\Big(\sum_i v_i q_i - V\Big) \quad\Rightarrow\quad \boxed{\,q_i = \sqrt{\frac{2 K d_i}{h_i + 2\lambda v_i}}\,}$$
<p>It is the old formula of S5, only with a more expensive $h$. Turn the dial until the room is full: $\lambda = ${fmt(roomPrice(120), 2)}$. Read the formula at its ends. If space is free, $\lambda = 0$, and you have the EOQ again. If space becomes extremely expensive, $h$ no longer counts, and the lot depends only on demand and size. So the price moves you smoothly from "count the money in stock" to "count the space".</p>
<div data-fig="room"></div>
<p>The pillows shrink to half, the lamps a little, and the cameras not at all. This costs <b>${fmt(bill(lots(roomPrice(120))))}</b> and not ${fmt(bill(squeeze(120)))}. The equal cut has asked the cameras to give up money for space that they do not use. Who takes the space should pay for it. If you want to call something fair, then perhaps this.</p>
<div data-run="1"></div>
<div data-ask="6"></div>` },
    { id: 'kkt', lens: 'math', title: 'Four conditions', html: R`
<p>And if the room has 300? Then the best lots fit, and the rule does nothing. It sleeps. But our three equations say "space = 300". They would force the shop to buy pillows only to fill the room. So for a rule with $\le$ the method of Lagrange needs a repair.</p>
<p>Such a rule has two possible states. If it is <b>tight</b>, it is a fence, and it has a price. If it is <b>loose</b>, its price is zero, and you may forget it. In one line, $\lambda \cdot (\text{what is free}) = 0$. You know this from R3 as complementary slackness. And there is one more point. The price of a tight rule must not be negative, because a negative price would mean that less space is better, and then you would simply use less.</p>
<p>Put everything together. For $\max f(x)$ with rules $g_j(x) \le b_j$, a best plan obeys these four conditions:</p>
${tab(['Condition', 'In symbols', 'In words'], [['Balance', R`$\nabla f = \sum_j \lambda_j \nabla g_j$`, 'What a step brings, the prices take away'], ['Allowed', R`$g_j(x) \le b_j$`, 'The plan keeps all rules'], ['Sign', R`$\lambda_j \ge 0$`, 'More space is never bad'], ['Sleep', R`$\lambda_j\,(b_j - g_j(x)) = 0$`, 'Only tight rules cost something']])}
<p>They are called the [[KKT conditions::Balance, allowed, sign, sleep: four conditions that every best plan of a smooth problem obeys, if its rules are not pathological]], after Kuhn and Tucker, who published them in 1951. {{kta}} Many years later people found out that a student named William Karush had proved them in his master's thesis in 1939. He never published it, because nobody was interested in rules with $\le$ at that time. So now his K stands first.</p>
<p>What are they good for? One could think that they help to calculate, and sometimes they do. But their real value is that they are a <b>test</b>. If somebody gives you a plan and prices, you can check in a minute if it can be the best one. You do not have to know how he found it. In R3 you tested the jam plan of a colleague in this way, line by line, with straight lines. Now the lines may be curves.</p>
<div data-ask="7"></div>` },
    { id: 'water', lens: 'sc', title: 'Who gets nothing?', html: R`
<p>Which rules sleep and which ones are awake? With one rule there are two cases. With three rules there are eight, and with a hundred nobody can try them all. An example shows how it goes in practice.</p>
<p>Now there are three channels, with profits $60\ln(1 + x)$, $40\ln(1 + x)$ and $15\ln(1 + x)$, and the budget is 4. Nobody can get a negative amount, so there are three more rules, $x_i \ge 0$. First hope that all three sleep. Then balance says $\frac{60}{1 + x_1} = \frac{40}{1 + x_2} = \frac{15}{1 + x_3} = \lambda$. If you solve this with all three, you get $x_3 = -0.09$, which is not allowed. The mathematics wants to take money <b>out</b> of the third channel. So the rule $x_3 \ge 0$ is tight. The third channel gets nothing, and the other two share the 4, with $\lambda = 16.7$ and $x = (2.6,\ 1.4,\ 0)$.</p>
<p>Is it right that he gets nothing, although his first million would bring a profit of 15? Money costs 16.7 everywhere else. So each million that he gets would be missed more in another place. The condition for a channel at zero is therefore not $=$ but $\le$:</p>
$$\text{gets something: } f_i'(x_i) = \lambda \qquad\qquad \text{gets nothing: } f_i'(0) \le \lambda$$
<p>There is a wonderful picture for this. Pour slowly. At which budget does the third channel get its first drop, and how high is the surface at that moment?</p>
<div data-fig="water"></div>
<p>It is like water in a vessel with steps on its floor. A little water fills only the deepest step. More water reaches the next one. The surface is the same everywhere, and it is the price. And the water solves the difficult question by itself: it never tries which steps to fill.</p>
<p>So do not ask "how much does each one get?" before you have asked "<b>who</b> gets something at all?" In R3 you saw the same with products that are not made.</p>
<div data-run="2"></div>
<div data-ask="8"></div>` },
    { id: 'drill3', lens: 'math', title: 'Practice: tight or loose', html: '<div data-drills="9-13"></div>' },
    { id: 'bowl', lens: 'math', title: 'Bowls', html: R`
<p>All conditions until now say: "if a plan is the best one, then …". But when you hold a plan in your hand, you want the other direction: "if the conditions hold, then I am done." Is that true? Not always. A flat point can be a small valley high in the mountains (T14). In R7 you saw how many such valleys there can be.</p>
<p>There is one property that makes everything good. Take any two points on a curve and connect them with a straight line. If the line never runs <b>below</b> the curve, the function is [[convex::A function whose straight connections never lie below it. It looks like a bowl. The negative of a convex function is called concave]]:</p>
$$f\big(t\,a + (1 - t)\,b\big) \ \le\ t\,f(a) + (1 - t)\,f(b) \qquad 0 \le t \le 1$$
<p>The left side is the curve at a point between $a$ and $b$. The right side is the straight line at the same point. Three curves are waiting. For each one, try to find two points whose connection runs below the curve. If you find a single pair, the curve is no bowl. If you do not find one, you have not proved anything. That is why we need a better test.</p>
<div data-fig="bowl"></div>
<p>With one variable, look at the second derivative. If it is never negative, you have a bowl: $x^2$, $e^x$, $\frac{1}{x}$ for $x > 0$, and all straight lines. With many variables, look at the matrix of second derivatives. It may have no direction in which it bends down (T14).</p>
<p>Mostly you do not have to calculate at all, because bowls can be built from bowls. A sum of bowls is a bowl. A bowl times a positive number is a bowl. The larger one of two bowls is a bowl. Try it on your old friends. The cost of S5, $\frac{Kd}{q} + \frac{hq}{2}$, is $\frac1q$ times something plus a straight line, so it is a bowl. The newsvendor cost of S8 is one, because for each demand it is the larger one of two straight lines, and then one adds. The squared error of K1 is one. For a maximum you need the opposite, a hill: $\sqrt{x}$ and $\ln x$ are hills, and $-$hill is a bowl. So these problems were easy for a reason, and nobody told you.</p>
<div data-ask="9"></div>` },
    { id: 'sets', lens: 'math', title: 'Rooms without corners that hide', html: R`
<p>A good curve is not enough. The rules must be good, too. In the best bowl of the world you can be stuck if there is a wall between you and the bottom. A set of plans is a [[convex set::A set that contains the straight line between any two of its points]] if you can walk straight from any plan to any other one without leaving it. A disk is convex, a banana is not. A room with a pillar in the middle is not.</p>
<p>Which rules give such sets? A linear rule cuts the world into two halves, and each half is convex. If $g$ is a bowl, then $\{x : g(x) \le b\}$ is convex, too. And if you put several convex rules together, what remains is convex, because the straight line lies in each of them, so it lies in all. So every linear program lives in a convex set, however many rows it has. This is one reason for its success.</p>
<p>And who is <b>not</b> convex? You have met them all:</p>
${tab(['Not convex', 'Why', 'Where'], [['Whole numbers', 'Between 2 and 3 there is nothing', 'R4'], ['"Nothing, or at least 50"', 'Two separate pieces', 'S15, minimum orders'], ['Fixed costs', 'A jump at zero', 'R6'], ['Discounts', 'Each additional piece is cheaper: a hill in a cost', 'S15, S20'], ['Tours', 'The middle of two tours is no tour', 'R7']])}
<p>Look at the last column. These are exactly the lessons in which you needed trees, cuts and tricks. In R3 and R5 you did not need them. So the line that divides easy from hard in this course did not run where you perhaps expected it, between small and large, or between straight and curved. In 1993, R. Tyrrell Rockafellar wrote just this: the great border in optimization does not run between linear and nonlinear, but between convex and nonconvex. {{rkf}}</p>
<div data-ask="10"></div>` },
    { id: 'global', lens: 'math', title: 'Here is the bottom', html: R`
<p>Now the reward for the two definitions. For a bowl on a convex set, every local minimum is the global one.</p>
<p><b>Proof.</b> Say you stand at $x$, and somewhere far away there is a better plan $z$, with $f(z) < f(x)$. Walk straight towards it. The set is convex, so the whole way is allowed. After a small step, with $t$ close to 0, you are at $x + t(z - x)$. Because $f$ is a bowl,</p>
$$f\big(x + t(z - x)\big) \le (1 - t)\,f(x) + t\,f(z) \ <\ f(x)$$
<p>So already the <b>first small step</b> goes down. If no small step goes down, there is no better plan anywhere. $\blacksquare$ Look at how both properties were needed, one for the way and one for the height.</p>
<p>Think about what this means. You can stand in the fog, look only at your own feet, and still know that nobody in the whole world stands lower. This is why the simplex method may stop in a corner without looking at the others, and why the gradient method of T14 is allowed to stop at all.</p>
<p>The same argument makes the KKT conditions perfect. In a convex problem, <b>every plan that passes the four conditions is a best plan</b>. So the test no longer says that a plan can be the best. It says that it is.</p>
<p class="key">First ask: is it convex? If yes, trust the first flat point. If no, be careful with every answer, also with those of a solver.</p>
<div data-ask="11"></div>` },
    { id: 'drill4', lens: 'math', title: 'Practice: bowls and sets', html: '<div data-drills="14-18"></div>' },
    { id: 'floor', lens: 'math', title: 'A price gives a bound', html: R`
<p>There is a second way to be sure, and it works without looking at the plan itself. Go back to the channels. Somebody claims: "My plan with 25 million brings 260." You want to prove that he is wrong, but he does not show you his plan.</p>
<p>Take <b>any</b> price, for example $\lambda = 4$. It need not be the right one. Let the channels calculate with it, without any budget, so video takes 25 and search 14.1. The company then has</p>
$$D(4) = \max_{x, y}\ \big[\,40\sqrt{x} + 30\sqrt{y} - 4\,(x + y - 25)\,\big] = 256.3$$
<p>Now think of his plan. It uses at most 25, so for him the bracket $x + y - 25$ is not positive, and the term with 4 is not negative. So the expression for his plan is at least his profit. But the maximum over all plans is 256.3. So his profit is <b>at most 256.3</b>, and 260 is impossible. $\blacksquare$ You have refuted a plan that you have never seen, with a price that you have simply guessed.</p>
<p>Every price gives such a bound. This is [[weak duality::Every price for a rule gives a bound that no plan can cross]]. For our example the bound is $D(\lambda) = \frac{625}{\lambda} + 25\lambda$. Some prices give better bounds than others, and the best bound is the lowest one, at $\lambda = 5$:</p>
$$D(5) = 125 + 125 = 250$$
<div data-fig="floor"></div>
<p>The best bound and the best plan meet at 250. For convex problems with a bit of room inside, this always happens. It is <b>strong duality</b>, and R3 was the special case with straight lines. The cards of the customers in R6 were such prices, too. So we have now two ways to the same certainty, one from below with the plan and one from above with the price.</p>
<div data-run="3"></div>
<div data-ask="12"></div>` },
    { id: 'gap', lens: 'math', title: 'When they do not meet', html: R`
<p>What happens if the problem is not convex? There are three projects, and you take each one completely or not at all. The budget is 10:</p>
${tab(['Project', 'Cost', 'Value'], [['A', 6, 13], ['B', 5, 10], ['C', 5, 9]])}
<p>You can solve it in your head: B with C, value 19. Now try to reach it with a price. With $\lambda$ per unit of money, each project says yes if its value is larger than its cost times $\lambda$:</p>
${tab(['Price', 'Who says yes', 'Money used', 'Bound'], [['1.7', 'A, B, C', 16, '32 − 1.7 · 6 = 21.8'], ['1.9', 'A, B', 11, '23 − 1.9 · 1 = 21.1'], ['2.0', 'A (B does not care)', '6 or 11', '<b>21</b>'], ['2.1', 'A', 6, '13 + 2.1 · 4 = 21.4']])}
<p>The best bound is 21, but the best plan has 19. Between them is a [[duality gap::The distance between the best bound and the best plan. It is zero for convex problems and can be positive for others]] of 2. Nothing was calculated badly. No price can make the projects choose B and C. As soon as B and C say yes, A wants to come, too, because per unit of money it is the best of the three. The price speaks to each project alone, and "you fit well with C" is something that it cannot say.</p>
<p>So for whole things, a price gives a limit, but not a solution. R4 filled such gaps with a tree: it takes the bound from the prices and splits where they disagree.</p>
<div data-ask="13"></div>` },
    { id: 'everett', lens: 'tech', title: 'Use it anyway', html: R`
<p>Is a price useless for whole things, then? Many books stop here. In 1963 Hugh Everett wrote a paper with a simple and surprising observation. {{evt}} (He is the same Everett who invented the "many worlds" of quantum physics. Then he left physics and did operations research.)</p>
<p><b>Everett's theorem.</b> Take any price $\lambda \ge 0$, let everybody choose his best answer, and look at how much they use: $U$. Then this plan is the <b>best possible plan for a budget of exactly $U$</b>.</p>
<p><b>Proof.</b> Any other plan that uses at most $U$ pays at most as much for its use. If it had more value, then its value minus price would be larger, too. But ours was the largest, so this is impossible. $\blacksquare$</p>
<p>Look for the assumptions. There are none, no bowls, no derivatives and no conditions, so it works for projects, trucks and warehouses. Check it with the three projects. At a price of 2.0 only A says yes and uses 6. A is really the best plan for a budget of 6, with 13 against 10 or 9. At 1.9, A and B use 11 and bring 23, and no other plan with at most 11 brings more. At 1.7 all three use 16.</p>
<p>So where is the catch? You cannot choose $U$ freely. You turn the dial and see which budgets come out. The dial finds the best plans for 6, 11 and 16, and the budget of 10 is one that it cannot hit. With three projects there are big jumps. But with 500 products each one changes only a little, the jumps are tiny, and you land almost exactly on your budget.</p>
<p>How large can the gap become? It is about as large as <b>one</b> item. With 3 items this is much, but with 500 it is almost nothing. This is why S18 may ignore whole numbers, and why the largest problems in practice are often easier than the small ones.</p>
<div data-run="6"></div>
<div data-ask="14"></div>` },
    { id: 'drill5', lens: 'math', title: 'Practice: bounds', html: '<div data-drills="19-23"></div>' },
    { id: 'penalty', lens: 'tech', title: 'Pay for every step outside', html: R`
<p>You know now what a best plan looks like. How does a computer find it, if there is not one rule but a thousand? It is good at walking downhill <b>without</b> rules (T14). So the idea is to hide the rules in the goal. There are two ways to do this, and they come from opposite sides.</p>
<p>The first one lets you step outside, but it costs. For $\min f(x)$ with $g(x) \le b$, add a <b>penalty</b>:</p>
$$\min\ f(x) + \rho \cdot \max(0,\ g(x) - b)^2$$
<p>With a small $\rho$ the answer lies outside, but not far. Make $\rho$ larger, start again from the last point, and so on. Take an example that you can calculate. The cheapest $x$ is 10, with cost $(x - 10)^2$, but only $x \le 6$ is allowed. The penalty method gives $x = \frac{10 + 6\rho}{1 + \rho}$: 8 for $\rho = 1$, 6.36 for $\rho = 10$, and 6.04 for $\rho = 100$. It comes closer and closer, always from the forbidden side. It never arrives, because exactly at the fence the penalty is zero, and nothing pushes any more.</p>
<p>Then why not begin with $\rho = 1{,}000{,}000$? The trouble is that the function becomes a very narrow canyon, and you know from T14 how slowly one walks there. It is the big M of R4 in another dress: a number that is too large makes a correct model useless. Better methods combine a medium penalty <b>and</b> a price, and learn the price from the mistakes. The price does the pushing that the penalty cannot do at the fence. Many large models, also in artificial intelligence, are trained in this way.</p>
<div data-ask="15"></div>` },
    { id: 'barrier', lens: 'math', title: 'Walls that push back', html: R`
<p>The second way does the opposite. Stay inside from the beginning, and make the walls push, a little already from far away. The function $\ln(\text{free space})$ falls to minus infinity if the free space goes to zero. Take the workshop of R2, and add such a wall, a <b>barrier</b>, for each rule:</p>
$$\max\ 400x + 600y + \mu\,\big[\ln(90 - x - 3y) + \ln(100 - 2x - 2y) + \ln x + \ln y\big]$$
<p>With a large $\mu$ the walls push hard, and you stand in the middle of the room. Then make $\mu$ smaller, step by step. Watch the way of the point, and compare it with the way that the simplex method would take:</p>
<div data-fig="inside"></div>
<p>The simplex method walks along the edges from corner to corner. This one goes straight through the <b>inside</b>. Narendra Karmarkar started a revolution with such an idea in 1984. {{kmk}} With a million variables there are very many corners, but an [[interior point method::A method that walks through the inside of the allowed set and lets the walls push it away less and less]] usually needs only 20 to 50 steps.</p>
<p>And a present comes with it. Set the derivative by $x$ to zero: $400 = \frac{\mu}{90 - x - 3y} \cdot 1 + \frac{\mu}{100 - 2x - 2y} \cdot 2 - \dots$ Compare this with the first rule of the neighbor in R3, $a + 2b = 400$. It is the balance condition of KKT, with</p>
$$\lambda_j = \frac{\mu}{\text{free space of rule } j}$$
<p>So the force of a wall <b>is</b> its price. For $\mu = 1$ you read 100 and 150: exactly the prices of cutting and sewing from R3. And instead of $\lambda \cdot \text{free} = 0$ you have $\lambda \cdot \text{free} = \mu$. The method is KKT with a little air, and it lets the air out slowly.</p>
<div data-run="4"></div>
<div data-ask="16"></div>` },
    { id: 'solver', lens: 'tech', title: 'Which solver for which problem?', html: R`
<p>You will almost never write a solver yourself. But you must choose one, and know what its answer means. After this lesson you can say why each line of this table is as it is:</p>
${tab(['Your problem', 'What to use', 'What the answer is worth'], [['All linear', 'HiGHS: simplex or interior point', 'The best plan, with prices'], ['Linear, some whole numbers', 'HiGHS: tree and cuts', 'The best plan, or a gap'], ['Smooth and convex', '<code>scipy.optimize.minimize</code>, or a tool for convex problems', 'The best plan'], ['Smooth, not convex', 'The same, from many starts', 'A valley. Perhaps the best one'], ['Goal is a bowl of second degree, linear rules', 'A solver for quadratic programs', 'The best plan. Used for portfolios'], ['One shared rule, many small problems', 'Your own dial for the price', 'Best, or very close']])}
<p>The last column is the important one, and it depends less on the solver than on your problem. For a convex problem, "optimal" means optimal. For the others it means "I do not find anything better near here", and no solver will add these last words for you.</p>
<p>Three habits protect you. Give the solver a good start, because it begins to walk there. Give all variables a similar size: millions next to thousandths confuse it, since a step that is small for one is enormous for the other. And check the four conditions yourself at the end. A message like "optimization terminated successfully" only means that it stopped.</p>
<div data-ask="17"></div>` },
    { id: 'drill6', lens: 'tech', title: 'Practice: inside a solver', html: '<div data-drills="24-27"></div>' },
    { id: 'variance', lens: 'data', title: 'Three suppliers are better than the best one', html: R`
<p>Now use the tool where nobody expects it. Three suppliers deliver the same part. Their delivery times vary, with standard deviations of 1, 2 and 3 days, and they do not influence each other. How do you divide your orders so that the average time varies as little as possible?</p>
$$\min \sum_i w_i^2 \sigma_i^2 \qquad\text{with}\qquad \sum_i w_i = 1$$
<p>Nearly everybody says: "All to the best one." That gives 1.00 day. And who would give orders to somebody who is three times as bad? Now use Lagrange. Balance says $2 w_i \sigma_i^2 = \lambda$, so</p>
$$\boxed{\,w_i = \frac{1/\sigma_i^2}{\sum_j 1/\sigma_j^2}\,}$$
<p>That is 73%, 18% and 8%, with a standard deviation of <b>0.86</b>. The bad suppliers make the mixture <b>better</b>, although each of them is worse than the first one alone. Their mistakes are independent, so they cancel each other a little (T5). The argument is again the last unit: the first small order to supplier 3 adds nearly no variance of its own, because it is squared, and it takes something away from supplier 1.</p>
<p>Two tests. If all three suppliers are equally good, each gets a third, and the standard deviation is $\sigma / \sqrt{3}$, the rule of T5. If one of them is perfect, $\sigma = 0$, he gets everything. Between these two ends, the formula says how much trust a noisy source deserves: never none, but the less, the more it varies.</p>
<div data-fig="mix"></div>
<p>You have just derived results from three sciences at once. In S6 you had several <b>forecasts</b>. Mix them with these weights, and the mixture is usually better than the best single one. Harry Markowitz did the same with <b>shares</b> in 1952 and got a Nobel prize for it. {{mkz}} His version also wants a certain profit, which is one more rule with one more price. And in <b>medicine</b>, doctors combine studies with exactly this formula. The things are different, and the fence is the same: the shares must add up to 1.</p>
<p>Be careful with one word, "independent". If all three suppliers use the same port, a storm hits all of them (S15). Then the formula needs the whole covariance matrix, and the mixture helps much less.</p>
<div data-run="5"></div>
<div data-ask="18"></div>` },
    { id: 'carbon', lens: 'sc', title: 'A budget for CO₂', html: R`
<p>The last example is large, and it shows that a price can also be a matter of politics. A company sends 1,000 shipments a year. For each one it can choose airplane, truck or ship. The board says: "Next year 30% less CO₂." How do you do it?</p>
<p>One way: every department must save 30%. This is the same factor for everybody, as with the pillows. It forces the medical department to put vaccines on a ship, while the furniture department still flies chairs.</p>
<p>The other way: <b>one price</b> for each ton of CO₂ inside the company. Each shipment looks for its cheapest way, with cost + price · CO₂. The furniture changes to the ship at once, because it loses little. The vaccines stay in the airplane and pay. Turn the dial until 30% are saved. Nobody in the head office had to know anything about vaccines.</p>
<p>By Everett's theorem, no other plan saves so much for less money, and it does not matter that shipments are whole things. And the final price tells you something that is worth reading aloud: "The last ton that we save costs us 90 dollars." If the government sells the right to emit a ton for 70, buy it. If it wants 120, save more.</p>
<p>Whole countries use this idea. A tax fixes the price and waits for the amount. A market with certificates fixes the amount and waits for the price. In the mathematics, both are the two sides of one Lagrange multiplier. Which one is better for a country is a question of politics, and good people disagree about it.</p>
<div data-ask="19"></div>` },
    { id: 'report', lens: 'sc', title: 'Say it without Lagrange', html: R`
<p>Nobody in a meeting wants to hear the word "multiplier". But everybody understands "the last million", "who uses the space pays for it" and "this is good only near here". These are the three ideas of this lesson, and three people need one of them today.</p>
<p>The manager of the shop says: "The room is too small. So we order 44% less of everything, because that is fair."</p>
<div data-essay="0"></div>
<p>The owner asks: "Should I rent the room next door? It has 30 units of space and costs 100 a year." You have a price, and you know in which direction it lies.</p>
<div data-essay="1"></div>
<p>A colleague used a solver for a problem with quantity discounts. It says "optimal", and he wants to order today.</p>
<div data-essay="2"></div>` },
    { id: 'drill7', lens: 'data', title: 'Practice: mixtures and prices', html: '<div data-drills="28-31"></div>' }],
  mine: [[R`Explain it`, R`Explain with a walk along a fence why the best allowed point is where the path no longer crosses a contour line. Then say in one sentence what the number λ tells the boss.`], [R`Use it`, R`You divide a limited thing between several uses, for example ten free hours in a week. What would one more hour bring in each? Move one hour, and stop when the last hour brings the same everywhere. Who gets nothing, and is that right?`], [R`Doubt it`, R`A solver reports "optimal" for a cost with quantity discounts. Say which property is missing, what the word then means, and what you do before you order.`]],
  asks: [
    { q: 'In video, the last million brings 6. In search, it brings 4. The budget is used up. What do you do?', opts: [['Move some money from search to video', 'You lose 4 and win 6. Go on until both are equal.'], ['Nothing, the budget is used up', 'You can still move money between the two.'], ['Put everything into video', 'After some millions, video brings less than search.']] },
    { q: 'You walk along the fence and cross a contour line to a higher one. Are you at the best point?', opts: [['No, continue in this direction', 'At the best point the fence only touches the contour line.'], ['Yes, because the profit grows', 'It grows, so there is something better in front of you.'], ['You cannot know', 'Crossing always means: up on one side, down on the other.']] },
    { q: 'What does the derivative of the Lagrangian by λ say?', opts: [['The rule itself: x + y = 25', 'The Lagrangian contains the goal and the rules at the same time.'], ['The profit', 'This is f alone.'], ['That λ is zero', 'It says something about x and y, not about λ.']] },
    { q: 'λ is 5 at a budget of 25. What does a budget of 50 bring?', opts: [['Less than 250 + 25 · 5 = 375', 'The price falls while you spend. In fact it is 353.6.'], ['Exactly 375', 'Lambda is only the slope at 25.'], ['More than 375', 'The curve bends down.']] },
    { q: 'The best lot of S5 is a little wrong because the holding cost h rises by 1%. You want to know how much the yearly cost rises. Must you calculate a new lot?', opts: [['No: take the derivative of the cost by h, with the old lot', 'Envelope theorem. The change of the lot has almost no effect.'], ['Yes, the lot changes', 'It changes, but at the best point this does not matter.'], ['Yes, everything depends on h', 'Only the direct effect counts for a small change.']] },
    { q: 'You turn the price up. What happens to the use of the budget?', opts: [['It falls or stays the same', 'So halving the interval always finds the price.'], ['It can also rise', 'Nobody wants more because it is more expensive. (Everett proves it.)'], ['It stays', 'Only for those who already take nothing.']] },
    { q: 'Why do the cameras keep almost their old lot?', opts: [['They need almost no space, so the rent hardly changes their cost', '20 + 2 · 2.8 · 0.05 = 20.3 in place of 20.'], ['Because they sell best', 'The number sold is not the reason.'], ['Because they are expensive', 'Expensive things have small lots already. The rent is what counts here.']] },
    { q: 'A plan uses 80 of 100 hours, and the price of an hour in the report is 12. What is wrong?', opts: [['A loose rule must have the price 0', 'The sleep condition is broken.'], ['Nothing', 'Why would you pay 12 for one more hour if 20 are free?'], ['The price must be negative', 'It can never be negative for such a rule.']] },
    { q: 'Money costs 10 everywhere. The first million in a new channel would bring 12. The plan gives it nothing. Is the plan the best one?', opts: [['No: the new channel should get some', 'For a channel at zero, its first million may bring at most λ.'], ['Yes, because its profit is small', '12 is more than 10.'], ['Yes, zero is always allowed', 'Allowed, but not the best.']] },
    { q: 'Which function is a bowl on x > 0?', opts: [['5/x + 2x', 'Both parts are bowls, so the sum is one. It is the cost of S5.'], ['√x', 'It is a hill: the connection lies below.'], ['x³ − 3x²', 'It bends down up to 1 and then up.']] },
    { q: 'You must order nothing or at least 100 pieces. Is the set of allowed amounts convex?', opts: [['No: 0 and 100 are allowed, but 50 is not', 'The straight line between them leaves the set.'], ['Yes, both parts are intervals', 'Each part alone is convex, together they are not.'], ['Yes, because the rule is linear', '"Or" is not a linear rule.']] },
    { q: 'A problem is convex, and you found a plan that no small change improves. What about large changes?', opts: [['They do not help either', 'If a far plan were better, the first step towards it would already help.'], ['You must test them all', 'The proof saves you exactly this.'], ['They can help', 'Only in problems that are not convex.']] },
    { q: 'For λ = 6 the bound is 254.2, for λ = 5 it is 250. Which one is wrong?', opts: [['None: both are true, and 250 is the better one', 'Every price gives a bound. You look for the lowest one.'], ['254.2', 'No plan reaches it, but it is still a bound.'], ['250', 'It is reached by the best plan.']] },
    { q: 'The bound is 21 and your plan has 19. What do you know?', opts: [['The best plan lies between 19 and 21', 'Perhaps 19 is already the best one. The prices alone cannot tell.'], ['There is a plan with 21', 'Not for whole projects. Here there is none.'], ['Your plan is wrong', 'It is allowed and has the value 19.']] },
    { q: 'You choose λ = 3 for 400 whole projects. They use 9.7 million. What have you found?', opts: [['The best plan for a budget of exactly 9.7 million', 'Everett’s theorem. For 10 million, it is at least very good.'], ['Only an approximation for 9.7', 'For what was used, it is exact.'], ['The best plan for 10 million', 'Perhaps something small still fits into the last 0.3.']] },
    { q: 'What is the weakness of a very large penalty from the beginning?', opts: [['The function becomes a narrow canyon, and walking takes for ever', 'Begin small, and use the last point as the next start.'], ['The answer lies too far outside', 'It lies very close to the wall.'], ['The rules are forgotten', 'They are taken very seriously.']] },
    { q: 'In the barrier method, a rule has 40 units of free space and μ = 0.001. What is its price?', opts: [['0.000025, almost zero', 'A loose rule sleeps.'], ['40', 'Price is μ divided by the free space.'], ['0.04', 'Divide, do not multiply.']] },
    { q: 'A solver says "optimal" for a problem with a discount. What do you do?', opts: [['Start again from several other points, and compare', 'A discount is not convex. "Optimal" can mean a valley.'], ['Trust it', 'It only knows its own valley.'], ['Remove the discount from the model', 'Then you solve another problem.']] },
    { q: 'Supplier 3 varies much more than supplier 1. Why does he get 8% and not 0?', opts: [['A little of him cancels some mistakes of the others', 'His first percent brings more than it costs. Compare the water.'], ['To be fair', 'The formula knows no fairness.'], ['Because he is cheaper', 'There are no prices in this model.']] },
    { q: 'Department A saves CO₂ for 20 dollars per ton, B for 200. Both must save 30%. What do you suggest?', opts: [['A saves more and B less, until the last ton costs the same in both', 'The same amount of CO₂, for less money.'], ['It is fair as it is', 'Equal percentages, but very unequal costs.'], ['Only A saves', 'After some tons, A becomes expensive, too.']] }],
  essays: [
    { q: 'Answer the manager in 70 to 110 words. Do not use the words "Lagrange", "multiplier" or "constraint". Use the numbers.', min: 25, answer: R`<p>I would not cut everything by the same share. The cameras need almost no space. If we order fewer of them, we pay for more orders and win nothing. The pillows take most of the room.</p><p>Let us pretend that each product pays rent for its place. Then the pillows go from 190 to 97 pieces per order, the lamps only from 100 to 94, and the cameras stay at about 80. Everything fits. This costs us 2,869 a year. With the same cut for all it would be 3,256. So we save almost 400, and nobody has to rent another room.</p>`, points: ['You explained with one example why "equal" is not good here.', 'You used the picture of a rent.', 'You gave the new lots.', 'You compared both plans in money.'] },
    { q: 'Answer the owner in 60 to 100 words. The price of one unit of space is 2.80 now. With 150 units, the yearly cost would be 2,811 and not 2,869.', min: 22, answer: R`<p>No, not for 100 a year. One more unit of space is worth 2.80 to us today, so 30 units could bring 84 at most. In fact it is less, because each additional unit helps a little less than the one before. I calculated it: our costs would fall from 2,869 to 2,811, so by 58 a year.</p><p>If you can get the room for less than 58, take it. Or ask if we can rent only ten units. The first ones are the most valuable.</p>`, points: ['You gave a clear answer first.', 'You used the price as a quick upper limit.', 'You explained why the true gain is smaller.', 'You named the price at which you would say yes.'] },
    { q: 'What do you say to your colleague, in 60 to 100 words? Why does "optimal" not mean what he thinks, and what should he do in the next ten minutes?', min: 22, answer: R`<p>Wait ten minutes. With discounts, the costs have several valleys. The solver walks down from its start and stops at the first bottom. Then it says "optimal", and it means: nothing near here is better. It has not seen the other valleys.</p><p>Please do two things. Start it again from five very different amounts, and compare the costs. And calculate the cost exactly at each discount step by hand, because the best amount is often there. If all answers are the same, order today. If not, you have just saved some money.</p>`, points: ['You explained the word "optimal" of a solver.', 'You said why discounts are the problem.', 'You suggested several starts.', 'You remembered the special points where the price jumps.'] }],
  runs: [
    { task: 'The fence, without any theory. Test all splits of 25 million in small steps. Then compare what the last million brings in both channels.', start: R`import numpy as np

def profit(x, y):
    return 40 * np.sqrt(x) + 30 * np.sqrt(y)

def best(budget):
    x = np.linspace(0.001, budget - 0.001, 200001)
    y =                                                  # the rest of the budget
    i = profit(x, y).argmax()
    return x[i], y[i], profit(x[i], y[i])

x, y, value = best(25)
print(f"x = {x:.2f}, y = {y:.2f}, profit {value:.2f}")
print(f"the last million brings {20 / np.sqrt(x):.3f} in video and {15 / np.sqrt(y):.3f} in search")
for budget in (25, 26, 50, 69.4):
    a, b = best(budget)[2], best(budget + 0.01)[2]
    print(f"budget {budget}: profit {a:.2f}, one more million is worth about {(b - a) / 0.01:.2f}")`, check: R`
a, b, v = best(25)
assert abs(a - 16) < .01 and abs(b - 9) < .01, f"x = {a:.2f}, y = {b:.2f}. Together they must be the budget: y = budget - x"
assert abs(best(100)[2] - 500) < .01`, hint: '<code>budget - x</code>', answer: R`import numpy as np

def profit(x, y):
    return 40 * np.sqrt(x) + 30 * np.sqrt(y)

def best(budget):
    x = np.linspace(0.001, budget - 0.001, 200001)
    y = budget - x                                       # the rest of the budget
    i = profit(x, y).argmax()
    return x[i], y[i], profit(x[i], y[i])

x, y, value = best(25)
print(f"x = {x:.2f}, y = {y:.2f}, profit {value:.2f}")
print(f"the last million brings {20 / np.sqrt(x):.3f} in video and {15 / np.sqrt(y):.3f} in search")
for budget in (25, 26, 50, 69.4):
    a, b = best(budget)[2], best(budget + 0.01)[2]
    print(f"budget {budget}: profit {a:.2f}, one more million is worth about {(b - a) / 0.01:.2f}")`, done: 'The computer knew nothing about gradients, and it still found a point where both slopes are equal. With two channels, trying works. With 500 products it would need more plans than there are atoms, and the dial still needs 40 turns.' },
    { task: 'One dial for one room. Write the lot size for a given price of space. The rest finds the price.', start: R`import numpy as np

names = ["pillows", "lamps", "cameras"]
d = np.array([900, 1000, 1600.0])                        # pieces a year
h = np.array([2, 8, 20.0])                               # holding cost per piece and year
v = np.array([1, 0.2, 0.05])                             # space per piece
K = 40                                                   # cost of one order

def lots(price):
    return

cost = lambda q: (K * d / q + h * q / 2).sum()

def fit(room):
    if (v * lots(0)).sum() <= room:
        return 0.0                                       # the rule sleeps
    low, high = 0, 1000
    for _ in range(60):
        middle = (low + high) / 2
        if (v * lots(middle)).sum() > room:
            low = middle
        else:
            high = middle
    return high

for room in (300, 200, 150, 120, 100):
    p = fit(room)
    q = lots(p)
    same = lots(0) * min(1, room / (v * lots(0)).sum())  # everybody gives the same share
    print(f"room {room}: price {p:5.2f}  lots {q.round(1)}  cost {cost(q):6.0f}   with equal cuts {cost(same):6.0f}")
print("one more unit in a room of 120 saves", round(cost(lots(fit(120))) - cost(lots(fit(121))), 2))`, check: R`
assert np.allclose(lots(0), np.sqrt(2 * K * d / h)), "Without a price it is the formula of S5."
assert abs(fit(120) - 2.8028) < .001, f"{fit(120):.3f}. q = sqrt(2 K d / (h + 2 price v))"`, hint: '<code>np.sqrt(2 * K * d / (h + 2 * price * v))</code>', answer: R`import numpy as np

names = ["pillows", "lamps", "cameras"]
d = np.array([900, 1000, 1600.0])                        # pieces a year
h = np.array([2, 8, 20.0])                               # holding cost per piece and year
v = np.array([1, 0.2, 0.05])                             # space per piece
K = 40                                                   # cost of one order

def lots(price):
    return np.sqrt(2 * K * d / (h + 2 * price * v))

cost = lambda q: (K * d / q + h * q / 2).sum()

def fit(room):
    if (v * lots(0)).sum() <= room:
        return 0.0                                       # the rule sleeps
    low, high = 0, 1000
    for _ in range(60):
        middle = (low + high) / 2
        if (v * lots(middle)).sum() > room:
            low = middle
        else:
            high = middle
    return high

for room in (300, 200, 150, 120, 100):
    p = fit(room)
    q = lots(p)
    same = lots(0) * min(1, room / (v * lots(0)).sum())  # everybody gives the same share
    print(f"room {room}: price {p:5.2f}  lots {q.round(1)}  cost {cost(q):6.0f}   with equal cuts {cost(same):6.0f}")
print("one more unit in a room of 120 saves", round(cost(lots(fit(120))) - cost(lots(fit(121))), 2))`, done: 'The last line is the envelope theorem with real numbers: about 2.8, the price. In truth, not all three products are full at the same time. Then the room can be planned for the average or for 80% of the maximum, and only the number V changes.' },
    { task: 'A judge for plans. <code>judge</code> gets a plan and a price, and tests the four conditions for the channels. Write the last two.', start: R`import numpy as np

a = np.array([60, 40, 15.0])                             # profit a * ln(1 + x)

def judge(x, price, budget):
    x = np.array(x, dtype=float)
    slope = a / (1 + x)                                  # what the next million brings
    free = budget - x.sum()
    balance = all(abs(s - price) < 0.02 if xi > 0 else s <= price + 0.02 for s, xi in zip(slope, x))
    allowed = free >= -1e-9 and (x >= 0).all()
    sign    =                                            # prices are never negative
    sleep   =                                            # price times free money is zero (almost)
    result = {"balance": balance, "allowed": allowed, "sign": sign, "sleep": sleep, "BEST": balance and allowed and sign and sleep}
    return {k: bool(v) for k, v in result.items()}

print("theory   ", judge([2.6, 1.4, 0], 50 / 3, 4))
print("equal    ", judge([4 / 3, 4 / 3, 4 / 3], 15, 4))
print("all three", judge([2.65, 1.44, -0.09], 16.43, 4))
print("budget 8 ", judge([4.739, 2.826, 0.435], 10.4545, 8))
print("too much ", judge([4.739, 2.826, 0.435], 10.4545, 10))`, check: R`
assert judge([2.6, 1.4, 0], 50 / 3, 4)["BEST"]
assert not judge([4.739, 2.826, 0.435], 10.4545, 10)["sleep"], "2 million are free, and the price is not zero. So 'sleep' is broken: abs(price * free) must be almost 0."
assert not judge([1, 1, 1], -5, 4)["sign"]`, hint: '<code>price &gt;= 0</code> and <code>abs(price * free) &lt; 1e-2</code>', answer: R`import numpy as np

a = np.array([60, 40, 15.0])                             # profit a * ln(1 + x)

def judge(x, price, budget):
    x = np.array(x, dtype=float)
    slope = a / (1 + x)                                  # what the next million brings
    free = budget - x.sum()
    balance = all(abs(s - price) < 0.02 if xi > 0 else s <= price + 0.02 for s, xi in zip(slope, x))
    allowed = free >= -1e-9 and (x >= 0).all()
    sign    = price >= 0                                 # prices are never negative
    sleep   = abs(price * free) < 1e-2                   # price times free money is zero (almost)
    result = {"balance": balance, "allowed": allowed, "sign": sign, "sleep": sleep, "BEST": balance and allowed and sign and sleep}
    return {k: bool(v) for k, v in result.items()}

print("theory   ", judge([2.6, 1.4, 0], 50 / 3, 4))
print("equal    ", judge([4 / 3, 4 / 3, 4 / 3], 15, 4))
print("all three", judge([2.65, 1.44, -0.09], 16.43, 4))
print("budget 8 ", judge([4.739, 2.826, 0.435], 10.4545, 8))
print("too much ", judge([4.739, 2.826, 0.435], 10.4545, 10))`, done: 'The logarithm is a hill and the rules are linear, so this problem is convex. That is why the judge may say BEST and not only "could be". A judge is much easier to write than a solver, and you can use him for the answers of others.' },
    { task: 'A price gives a bound. Write what video does at a given price. Then look for the lowest bound.', start: R`import numpy as np

BUDGET = 25

def bound(price):
    x =                                                  # the best x for 40 sqrt(x) - price * x
    y = (15 / price) ** 2
    return 40 * np.sqrt(x) + 30 * np.sqrt(y) - price * (x + y - BUDGET), x + y

for price in (2, 4, 4.5, 5, 5.5, 6, 10):
    b, used = bound(price)
    print(f"price {price:4}: no plan can bring more than {b:6.1f}   (they would use {used:5.1f})")

prices = np.linspace(1, 15, 1401)
bounds = [bound(p)[0] for p in prices]
print("lowest bound:", round(min(bounds), 3), "at price", round(prices[int(np.argmin(bounds))], 2))

r = np.random.default_rng(1)
x = r.uniform(0, 25, 100000)
print("best of 100,000 random plans:", round((40 * np.sqrt(x) + 30 * np.sqrt(25 - x)).max(), 3))`, check: R`
assert abs(bound(4)[0] - 256.25) < 1e-6, f"{bound(4)[0]:.2f}. Slope of 40 sqrt(x) is 20 / sqrt(x). It equals the price at x = (20 / price) ** 2."`, hint: '<code>(20 / price) ** 2</code>', answer: R`import numpy as np

BUDGET = 25

def bound(price):
    x = (20 / price) ** 2                                # the best x for 40 sqrt(x) - price * x
    y = (15 / price) ** 2
    return 40 * np.sqrt(x) + 30 * np.sqrt(y) - price * (x + y - BUDGET), x + y

for price in (2, 4, 4.5, 5, 5.5, 6, 10):
    b, used = bound(price)
    print(f"price {price:4}: no plan can bring more than {b:6.1f}   (they would use {used:5.1f})")

prices = np.linspace(1, 15, 1401)
bounds = [bound(p)[0] for p in prices]
print("lowest bound:", round(min(bounds), 3), "at price", round(prices[int(np.argmin(bounds))], 2))

r = np.random.default_rng(1)
x = r.uniform(0, 25, 100000)
print("best of 100,000 random plans:", round((40 * np.sqrt(x) + 30 * np.sqrt(25 - x)).max(), 3))`, done: 'Look at the last column: where the bound is lowest, the channels want exactly 25. That is no accident. The slope of the bound is "budget minus use". If they use too much, a higher price lowers the bound. So minimizing the bound and turning the dial are the same thing.' },
    { task: 'A small interior point solver for the workshop. The step is the one of Newton (T14). Write the free space of the four rules.', start: R`import numpy as np

# rules: A z <= b,  z = (daypacks, travel bags)
A = np.array([[1, 3], [2, 2], [-1, 0], [0, -1.0]])
b = np.array([90, 100, 0, 0.0])
c = np.array([400, 600.0])

def free(z):
    return

z, mu = np.array([10, 10.0]), 100000.0
while mu > 1e-3:
    for _ in range(50):                                             # walk to the best point for this mu
        s = free(z)
        slope = c - mu * A.T @ (1 / s)
        bend = -mu * A.T @ np.diag(1 / s ** 2) @ A
        step = np.linalg.solve(bend, -slope)
        t = 1.0
        while (free(z + t * step) <= 0).any():                      # never through a wall
            t /= 2
        z = z + (t if t == 1 else 0.9 * t) * step
        if abs(step).max() < 1e-9:
            break
    print(f"mu {mu:9.3f}   plan {z.round(3)}   profit {c @ z:9.1f}   prices {(mu / free(z)).round(1)}")
    mu /= 10`, check: R`
assert np.allclose(free(np.array([10, 10.0])), [50, 60, 10, 10]), "What is left of each rule: b - A @ z"
assert np.allclose(z, [30, 20], atol=1e-3)`, hint: '<code>b - A @ z</code>', answer: R`import numpy as np

# rules: A z <= b,  z = (daypacks, travel bags)
A = np.array([[1, 3], [2, 2], [-1, 0], [0, -1.0]])
b = np.array([90, 100, 0, 0.0])
c = np.array([400, 600.0])

def free(z):
    return b - A @ z

z, mu = np.array([10, 10.0]), 100000.0
while mu > 1e-3:
    for _ in range(50):                                             # walk to the best point for this mu
        s = free(z)
        slope = c - mu * A.T @ (1 / s)
        bend = -mu * A.T @ np.diag(1 / s ** 2) @ A
        step = np.linalg.solve(bend, -slope)
        t = 1.0
        while (free(z + t * step) <= 0).any():                      # never through a wall
            t /= 2
        z = z + (t if t == 1 else 0.9 * t) * step
        if abs(step).max() < 1e-9:
            break
    print(f"mu {mu:9.3f}   plan {z.round(3)}   profit {c @ z:9.1f}   prices {(mu / free(z)).round(1)}")
    mu /= 10`, done: 'Thirty lines, and you have written the heart of a modern solver. The prices of the last two rules (no negative bags) go to zero, because these rules sleep. Change <code>b[0]</code> to 91 and compare the profit: 100 more, as the first price says.' },
    { task: 'Mix three suppliers with <code>scipy</code>. Now two of them use the same port, so their delays move together. Write the rule that all shares add up to 1.', start: R`import numpy as np
from scipy.optimize import minimize

sd = np.array([1, 2, 3.0])

def mix(correlation, at_least=0.0):
    """correlation between supplier 1 and 2. Each supplier gets at least this share"""
    C = np.outer(sd, sd) * np.array([[1, correlation, 0], [correlation, 1, 0], [0, 0, 1]])
    answer = minimize(lambda w: w @ C @ w, x0=np.ones(3) / 3, method="SLSQP",
                      bounds=[(at_least, 1)] * 3,
                      constraints=[{"type": "eq", "fun": lambda w:             }])
    return answer.x, np.sqrt(answer.fun)

formula = (1 / sd ** 2) / (1 / sd ** 2).sum()
print("formula:", formula.round(3))
for correlation in (0, 0.3, 0.5, 0.8):
    w, s = mix(correlation)
    print(f"correlation {correlation}: shares {w.round(3)}  sd {s:.3f} days")
w, s = mix(0, at_least=0.15)
print("each at least 15%:", w.round(3), round(s, 3))`, check: R`
w, s = mix(0)
assert abs(w.sum() - 1) < 1e-6, f"The shares add up to {w.sum():.2f}. The function must be zero if the rule holds: w.sum() - 1"
assert np.allclose(w, formula, atol=.003)`, hint: '<code>w.sum() - 1</code>', answer: R`import numpy as np
from scipy.optimize import minimize

sd = np.array([1, 2, 3.0])

def mix(correlation, at_least=0.0):
    """correlation between supplier 1 and 2. Each supplier gets at least this share"""
    C = np.outer(sd, sd) * np.array([[1, correlation, 0], [correlation, 1, 0], [0, 0, 1]])
    answer = minimize(lambda w: w @ C @ w, x0=np.ones(3) / 3, method="SLSQP",
                      bounds=[(at_least, 1)] * 3,
                      constraints=[{"type": "eq", "fun": lambda w: w.sum() - 1}])
    return answer.x, np.sqrt(answer.fun)

formula = (1 / sd ** 2) / (1 / sd ** 2).sum()
print("formula:", formula.round(3))
for correlation in (0, 0.3, 0.5, 0.8):
    w, s = mix(correlation)
    print(f"correlation {correlation}: shares {w.round(3)}  sd {s:.3f} days")
w, s = mix(0, at_least=0.15)
print("each at least 15%:", w.round(3), round(s, 3))`, done: 'From a correlation of 0.5 on, supplier 2 gets nothing: he makes the same mistakes as number 1, only larger. Supplier 3 is the worst one alone, but he uses another port, and so he stays. In a mixture it counts how <b>different</b> somebody is, not only how good.' },
    { task: 'Everett for whole projects. 500 projects, a budget, one price. A project says yes if its value is larger than the price times its cost.', start: R`import random

r = random.Random(63)
projects = [(r.randint(5, 60), r.randint(5, 90)) for _ in range(500)]          # (cost, value)
BUDGET = 5000

def answer(price):
    yes = [(c, v) for c, v in projects if                    ]
    return sum(c for c, v in yes), sum(v for c, v in yes)

low, high = 0.0, 20.0
for _ in range(50):
    middle = (low + high) / 2
    if answer(middle)[0] > BUDGET:
        low = middle
    else:
        high = middle
cost, value = answer(high)
print(f"price {high:.4f}: cost {cost}, value {value}   <- the best plan for a budget of exactly {cost}")

bound = value + high * (BUDGET - cost)
print(f"no plan with {BUDGET} can have more than {bound:.1f}. So we lose at most {bound / value - 1:.3%}")

print("three projects:", [(p, [n for n, (c, v) in zip("ABC", [(6, 13), (5, 10), (5, 9)]) if v > p * c]) for p in (1.7, 1.9, 2.1)])`, check: R`
assert answer(0)[1] == sum(v for c, v in projects) and answer(100) == (0, 0), "yes if v > price * c"
assert cost <= BUDGET and bound - value < 60`, hint: '<code>v &gt; price * c</code>', answer: R`import random

r = random.Random(63)
projects = [(r.randint(5, 60), r.randint(5, 90)) for _ in range(500)]          # (cost, value)
BUDGET = 5000

def answer(price):
    yes = [(c, v) for c, v in projects if v > price * c]
    return sum(c for c, v in yes), sum(v for c, v in yes)

low, high = 0.0, 20.0
for _ in range(50):
    middle = (low + high) / 2
    if answer(middle)[0] > BUDGET:
        low = middle
    else:
        high = middle
cost, value = answer(high)
print(f"price {high:.4f}: cost {cost}, value {value}   <- the best plan for a budget of exactly {cost}")

bound = value + high * (BUDGET - cost)
print(f"no plan with {BUDGET} can have more than {bound:.1f}. So we lose at most {bound / value - 1:.3%}")

print("three projects:", [(p, [n for n, (c, v) in zip("ABC", [(6, 13), (5, 10), (5, 9)]) if v > p * c]) for p in (1.7, 1.9, 2.1)])`, done: 'With 500 projects, one dial finds a plan that is at most a tiny part of a percent below the best one. There are 2⁵⁰⁰ plans. With three projects, the same dial misses the best plan by 10% or more. Large problems can be easier than small ones.' }],
  drills: [
    /* Part 1: 0-3 */
    ...[0, 1].map(w => ({ s: w ? 'The best profit' : 'Divide the budget', make: r => { const [p, q] = r.pick([[3, 4], [4, 3], [1, 2], [2, 1], [1, 3], [2, 3], [3, 2], [1, 1], [5, 12], [3, 1], [4, 1], [1, 4]]), k = r.int(2, 9) * 2, a = p * k, b = q * k, B = r.int(2, 60); return { q: `The profit is $${a}\\sqrt{x} + ${b}\\sqrt{y}$ with $x + y = ${B}$. ${w ? 'How large is the best profit?' : 'How large is the best x?'}`, num: w ? root(a * a + b * b) * root(B) : B * a * a / (a * a + b * b), tol: w ? .1 : .02, hint: 'The slopes are equal: $\\frac{a}{2\\sqrt{x}} = \\frac{b}{2\\sqrt{y}}$, so x and y are in the ratio $a^2 : b^2$.', steps: [`$x : y = ${a * a} : ${b * b}$`, `$x = ${fmt(B * a * a / (a * a + b * b), 2)}$, $y = ${fmt(B * b * b / (a * a + b * b), 2)}$`, w ? `Profit $${a} \\cdot ${plain(root(B * a * a / (a * a + b * b)), 3)} + ${b} \\cdot ${plain(root(B * b * b / (a * a + b * b)), 3)} = ${fmt(root(a * a + b * b) * root(B), 1)}$` : ''].filter(Boolean) }; } })),
    { s: 'Move a little', make: r => { const u = r.int(10, 90) / 10, v = r.int(10, 90) / 10, d = r.int(1, 9) / 10; return { q: `The next million brings ${fmt(u, 1)} in channel A and ${fmt(v, 1)} in channel B. You move ${fmt(d, 1)} million from B to A. By how much does the profit change, approximately? (Negative: it falls.)`, num: d * (u - v), tol: .02, hint: 'What A wins, minus what B loses.', steps: [`$${plain(d, 1)} \\cdot (${plain(u, 1)} - ${plain(v, 1)}) = ${fmt(d * (u - v), 2)}$`] }; } },
    { s: 'The largest rectangle', make: r => { const p = r.int(2, 12), q = r.int(2, 12), B = r.int(5, 60) * 4; return { q: `A storage yard has the shape of a rectangle x · y. A meter of x costs ${p}, a meter of y costs ${q}, and you have ${B}: $${p}x + ${q}y = ${B}$. How large can the area be?`, num: B * B / (4 * p * q), tol: .05, hint: 'Balance: $y = \\lambda p$ and $x = \\lambda q$. So half of the money goes to each side.', steps: [`$x = ${B} / (2 \\cdot ${p}) = ${fmt(B / 2 / p, 2)}$, $y = ${B} / (2 \\cdot ${q}) = ${fmt(B / 2 / q, 2)}$`, `Area ${fmt(B * B / 4 / p / q, 2)}`] }; } },
    /* Part 2: 4-8 */
    { s: 'What is one more worth?', make: r => { const a = r.int(5, 60) * 2, x = r.int(2, 80); return { q: `In the best plan, channel A gets ${x} million, and its profit is $${a}\\sqrt{x}$. How large is λ, the price of the budget?`, num: a / 2 / root(x), tol: .01, hint: 'The slope: $\\frac{a}{2\\sqrt{x}}$', steps: [`$\\frac{${a}}{2\\sqrt{${x}}} = ${fmt(a / 2 / root(x), 2)}$`] }; } },
    { s: 'A quick estimate', make: r => { const V = r.int(100, 900), l = r.int(5, 90) / 10, d = r.pick([-3, -2, -1, 1, 2, 3, 4]); return { q: `The best profit is ${V}, and the price of the budget is ${fmt(l, 1)}. The budget changes by ${d > 0 ? '+' : '−'}${Math.abs(d)}. What is the new best profit, approximately?`, num: V + l * d, tol: .01, hint: 'Price times change.', steps: [`$${V} ${d < 0 ? '-' : '+'} ${plain(l, 1)} \\cdot ${Math.abs(d)} = ${fmt(V + l * d, 1)}$`] }; } },
    { s: 'From the value to the price', make: r => { const c = r.int(10, 90), b = r.int(4, 100); return { q: `With a budget b, the best profit is $V(b) = ${c}\\sqrt{b}$. How large is the price of the budget at $b = ${b}$?`, num: c / 2 / root(b), tol: .01, hint: '$\\lambda = V\'(b)$', steps: [`$V'(b) = \\frac{${c}}{2\\sqrt{b}}$`, `$= ${fmt(c / 2 / root(b), 2)}$`] }; } },
    { s: 'Turn the dial', make: r => { const a = [r.int(5, 30) * 2, r.int(5, 30) * 2], l = r.int(2, 9), B = r.int(5, 60), u = sum(a.map(z => (z / 2 / l) ** 2)); return { q: `Two channels with profits $${a[0]}\\sqrt{x}$ and $${a[1]}\\sqrt{y}$ pay the price ${l} per million. The budget is ${B}. How many million more than the budget do they want? (Negative: less.)`, num: u - B, tol: .05, hint: 'Each one wants $\\left(\\frac{a}{2\\lambda}\\right)^2$.', steps: [`They want ${a.map(z => fmt((z / 2 / l) ** 2, 2)).join(' and ')}`, `$${plain(u, 2)} - ${B} = ${fmt(u - B, 2)}$, so the price must go ${u > B ? 'up' : 'down'}`] }; } },
    { s: 'Up to which budget?', make: r => { const c = r.int(10, 90), i = r.int(2, 12); return { q: `The best profit for a budget b is $${c}\\sqrt{b}$. The bank takes ${i} for each million. Up to which budget should you borrow?`, num: (c / 2 / i) ** 2, tol: .05, hint: 'Until the price of the budget falls to the price of the bank.', steps: [`$\\frac{${c}}{2\\sqrt{b}} = ${i}$, so $\\sqrt{b} = ${fmt(c / 2 / i, 3)}$`, `$b = ${fmt((c / 2 / i) ** 2, 2)}$`] }; } },
    /* Part 3: 9-13 */
    { s: 'A lot with rent', make: r => { const K = r.int(2, 12) * 10, d = r.int(3, 40) * 50, h = r.int(1, 20), v = r.pick([.05, .1, .2, .5, 1, 2]), l = r.int(5, 60) / 10; return { q: `An order costs ${K}, ${fmt(d)} pieces are needed a year, holding a piece costs ${h}. Each piece needs ${plain(v, 2)} units of space, and a unit has the price ${fmt(l, 1)}. How large is the lot? ($q = \\sqrt{\\frac{2Kd}{h + 2\\lambda v}}$)`, num: root(2 * K * d / (h + 2 * l * v)), tol: .1, hint: 'First h + 2λv.', steps: [`$${h} + 2 \\cdot ${plain(l, 1)} \\cdot ${plain(v, 2)} = ${fmt(h + 2 * l * v, 2)}$`, `$\\sqrt{${2 * K * d} / ${plain(h + 2 * l * v, 2)}} = ${fmt(root(2 * K * d / (h + 2 * l * v)), 1)}$`] }; } },
    { s: 'Who gets something?', make: r => { const a = [r.int(5, 30) * 2, r.int(5, 30) * 2, r.int(5, 30) * 2], b = r.int(1, 10), p = pour(b, a), i = r.int(0, 2); return { q: `Profits $${a[0]}\\ln(1 + x_1)$, $${a[1]}\\ln(1 + x_2)$, $${a[2]}\\ln(1 + x_3)$, budget ${b}. How much does channel ${i + 1} get?`, num: p.x[i], tol: .01, hint: 'If all channels in the plan get something, $\\lambda = \\frac{\\text{sum of their } a}{b + \\text{their number}}$. Remove channels with $a \\le \\lambda$.', steps: [`Channels in the plan: ${p.x.map((x, j) => x > 1e-9 ? j + 1 : 0).filter(Boolean).join(', ')}`, `$\\lambda = ${fmt(p.l, 3)}$`, `$x_{${i + 1}} = ${p.x[i] > 1e-9 ? `${a[i]} / ${plain(p.l, 3)} - 1 = ` : ''}${fmt(p.x[i], 2)}$`] }; } },
    { s: 'What is the price of this rule?', make: r => { const f = r.int(0, 1) ? r.int(5, 60) : 0, b = r.int(80, 200), a = r.int(20, 90), m = r.int(2, 9); return { q: `A machine can run ${b} hours a week. In the best plan, ${f ? `${f} hours are free` : 'no hour is free'}. In one hour it makes ${m} pieces, and each piece earns ${a}. How large is the price λ of one more hour?`, num: f ? 0 : m * a, tol: .01, hint: f ? 'Who pays for something that is left over?' : 'What does one more unit bring?', steps: [f ? 'The rule is loose, so its price is 0' : `$${m} \\cdot ${a} = ${m * a}$`] }; } },
    { s: 'The top is outside', make: r => { const a = r.int(4, 30), c = r.int(2, 9), lo = r.int(0, 10), hi = lo + r.int(3, 15), x = Math.min(hi, Math.max(lo, a)); return { q: `$\\max\\ -${c}(x - ${a})^2$ with $${lo} \\le x \\le ${hi}$. Which x is the best one?`, num: x, tol: .01, hint: 'Where is the top without rules? Is it allowed?', steps: [`Without rules: $x = ${a}$`, a > hi ? `Too large, so the rule $x \\le ${hi}$ is tight: ${hi}` : a < lo ? `Too small, so the rule $x \\ge ${lo}$ is tight: ${lo}` : 'It is allowed, and both rules sleep'] }; } },
    { s: 'How strong does the wall push?', make: r => { const a = r.int(10, 40), c = r.int(1, 6), b = a - r.int(1, 9); return { q: `$\\max\\ -${c}(x - ${a})^2$ with $x \\le ${b}$. How large is the price λ of the rule?`, num: 2 * c * (a - b), tol: .01, hint: 'The slope of the goal at the wall.', steps: [`Best plan: $x = ${b}$`, `Slope there: $-2 \\cdot ${c} \\cdot (${b} - ${a}) = ${2 * c * (a - b)}$`] }; } },
    /* Part 4: 14-18 */
    { s: 'Line and curve', make: r => { const k = r.int(0, 2), a = r.int(1, 8), b = a + r.int(1, 5) * 2, m = (a + b) / 2, F = [[x => x * x, 'x^2'], [x => 24 / x, '24 / x'], [x => x ** 3, 'x^3']][k]; return { q: `$f(x) = ${F[1]}$. Connect the points at $x = ${a}$ and $x = ${b}$ with a straight line. How far above the curve is the line in the middle?`, num: (F[0](a) + F[0](b)) / 2 - F[0](m), tol: .02, hint: 'Average of the two values, minus the value in the middle.', steps: [`Values: ${fmt(F[0](a), 2)} and ${fmt(F[0](b), 2)}, average ${fmt((F[0](a) + F[0](b)) / 2, 2)}`, `$f(${m}) = ${fmt(F[0](m), 2)}$`, `Difference ${fmt((F[0](a) + F[0](b)) / 2 - F[0](m), 2)}`] }; } },
    { s: 'From where on is it a bowl?', make: r => { const a = r.int(1, 5), b = r.int(1, 12) * 3 * a; return { q: `$f(x) = ${a === 1 ? '' : a}x^3 - ${b}x^2 + 5x$. From which x on does the curve bend up (so that it is a bowl there)?`, num: b / (3 * a), tol: .01, hint: 'Where is the second derivative zero?', steps: [`$f''(x) = ${6 * a}x - ${2 * b}$`, `Zero at $x = ${fmt(b / (3 * a), 2)}$`] }; } },
    { s: 'On the way between two plans', make: r => { const a = [r.int(0, 40), r.int(0, 40)], b = [r.int(0, 40), r.int(0, 40)], t = r.int(1, 9) / 10, i = r.int(0, 1); return { q: `Plan A is (${a.join(', ')}), plan B is (${b.join(', ')}). You mix ${fmt(t * 100)}% of A with ${fmt((1 - t) * 100)}% of B. How large is the ${i ? 'second' : 'first'} number of the mixture?`, num: t * a[i] + (1 - t) * b[i], tol: .01, hint: '$t \\cdot A + (1 - t) \\cdot B$', steps: [`$${plain(t, 1)} \\cdot ${a[i]} + ${plain(1 - t, 1)} \\cdot ${b[i]} = ${fmt(t * a[i] + (1 - t) * b[i], 1)}$`] }; } },
    { s: 'Is the mixture allowed?', make: r => { const L = r.int(20, 60), a = r.int(0, L), b = r.int(0, L), t = r.int(1, 4) / 5, m = r.int(0, 1), g = m ? r.int(3, 12) * 5 : 0, x = t * a + (1 - t) * b; const ok = m ? x === 0 || x >= g : x <= L; const A = m ? 0 : a, B = m ? g + r.int(0, 4) * 5 : b, X = t * A + (1 - t) * B, OK = m ? X === 0 || X >= g : true; return { q: `The rule: ${m ? `x = 0 or x ≥ ${g}` : `x ≤ ${L}`}. Plan 1 has x = ${A}, plan 2 has x = ${B}. Both are allowed. Mix ${fmt(t * 100)}% of plan 1 with ${fmt(100 - t * 100)}% of plan 2. How large is x, if the mixture is allowed? Write −1 if it is not.`, num: OK ? X : -1, tol: .01, hint: 'Calculate x first. Then look at the rule.', steps: [`$x = ${fmt(X, 1)}$`, OK ? 'Allowed' : 'Not allowed: −1. This set is not convex.'] }; } },
    { s: 'Two valleys', make: r => { const K = r.int(3, 10) * 10, d = r.int(5, 30) * 100, h = r.pick([2, 4, 5, 8]), q0 = root(2 * K * d / h), s = Math.ceil(q0 * r.int(12, 30) / 10 / 10) * 10, p = r.int(1, 12) / 100, c0 = root(2 * K * d * h), c1 = K * d / s + h * s / 2 - p * d; return { q: `The usual cost of S5: an order costs ${K}, need ${fmt(d)} a year, holding ${h}. From ${s} pieces on, each piece is ${plain(p, 2)} cheaper. Compare the best lot without discount (${fmt(q0, 1)}) with a lot of exactly ${s}. How much does the cheaper way cost per year, minus the discount?`, num: Math.min(c0, c1), tol: .6, hint: 'Cost with q: Kd/q + hq/2. With the discount subtract '.concat(plain(p, 2), ' · ', String(d), '.'), steps: [`Without: ${fmt(c0, 1)}`, `With ${s}: $${fmt(K * d / s, 1)} + ${fmt(h * s / 2, 1)} - ${fmt(p * d, 1)} = ${fmt(c1, 1)}$`, `Cheaper: ${fmt(Math.min(c0, c1), 1)}`] }; } },
    /* Part 5: 19-23 */
    { s: 'The bound of a price', make: r => { const a = r.int(5, 25) * 2, b = r.int(5, 25) * 2, B = r.int(5, 40), l = r.int(2, 12), v = (a * a + b * b) / 4 / l + l * B; return { q: `$\\max\\ ${a}\\sqrt{x} + ${b}\\sqrt{y}$ with $x + y \\le ${B}$. The bound is $D(\\lambda) = \\frac{${a}^2 + ${b}^2}{4\\lambda} + ${B}\\lambda$. How large is it for $\\lambda = ${l}$?`, num: v, tol: .1, hint: 'Put in the number.', steps: [`$\\frac{${a * a + b * b}}{${4 * l}} + ${B * l} = ${fmt(v, 1)}$`] }; } },
    { s: 'The lowest bound', make: r => { const A = r.int(4, 90) * 5, B = r.int(2, 40); return { q: `Every price $\\lambda > 0$ gives the bound $\\frac{${A}}{\\lambda} + ${B}\\lambda$. How low can the bound become?`, num: 2 * root(A * B), tol: .05, hint: 'As in S5: both parts are equal at the lowest point.', steps: [`$\\lambda = \\sqrt{${A} / ${B}} = ${fmt(root(A / B), 3)}$`, `$2\\sqrt{${A} \\cdot ${B}} = ${fmt(2 * root(A * B), 1)}$`] }; } },
    ...[0, 1].map(w => ({ s: w ? 'The bound for projects' : 'Projects with a price', make: r => { let P, l, Y, U; do { P = Array.from({ length: 4 }, () => [r.int(2, 12), r.int(4, 40)]); l = r.int(10, 45) / 10; Y = P.filter(p => p[1] > l * p[0]); U = sum(Y.map(p => p[0])); } while (!Y.length || P.some(p => Math.abs(p[1] - l * p[0]) < .05)); const B = U + r.int(-Math.min(6, U - 1), 6), V = sum(Y.map(p => p[1])); return { q: `Four projects (cost, value): ${P.map(p => `(${p.join(', ')})`).join(', ')}. The price is ${fmt(l, 1)} per unit of cost, and a project says yes if its value is larger. ${w ? `The budget is ${B}. Which upper bound do you get for the value of every plan?` : 'How much value do the projects with a yes have together?'}`, num: w ? V + l * (B - U) : V, tol: .02, hint: w ? 'Value of the yes, plus price times (budget − cost of the yes).' : 'Compare the value with price times cost.', steps: [`Yes: ${Y.map(p => `(${p.join(', ')})`).join(', ')}: cost ${U}, value ${V}`, w ? `$${V} + ${plain(l, 1)} \\cdot (${B} - ${U}) = ${fmt(V + l * (B - U), 1)}$` : ''].filter(Boolean) }; } })),
    { s: 'How much can still be lost?', make: r => { const b = r.int(200, 5000), p = Math.round(b * (1 - r.int(1, 90) / 1000)); return { q: `The best bound of the prices is ${fmt(b)}, and your plan has the value ${fmt(p)}. By at most how many percent can the best plan be better than yours?`, num: 100 * (b / p - 1), tol: .03, hint: 'Compare the bound with your plan.', steps: [`$${b} / ${p} - 1 = ${fmt(100 * (b / p - 1), 2)}\\%$`] }; } },
    /* Part 6: 24-27 */
    { s: 'With a penalty', make: r => { const a = r.int(8, 40), c = a - r.int(2, 7), p = r.pick([1, 2, 3, 4, 9, 10, 19, 49, 99]); return { q: `$\\min\\ (x - ${a})^2 + ${p} \\cdot \\max(0,\\ x - ${c})^2$. Which x is the best one?`, num: (a + p * c) / (1 + p), tol: .01, hint: 'Derivative zero: $(x - a) + \\rho(x - c) = 0$', steps: [`$x = \\frac{${a} + ${p} \\cdot ${c}}{1 + ${p}} = ${fmt((a + p * c) / (1 + p), 2)}$ (a little outside of ${c})`] }; } },
    { s: 'The distance to the wall', make: r => { const p = r.int(2, 40), b = r.int(20, 100), m = r.int(1, 60); return { q: `$\\max\\ ${p}x + ${m}\\ln(${b} - x)$. Which x is the best one?`, num: b - m / p, tol: .01, hint: `Derivative zero: $${p} = \\frac{${m}}{${b} - x}$`, steps: [`Free space: $${m} / ${p} = ${fmt(m / p, 3)}$`, `$x = ${b} - ${plain(m / p, 3)} = ${fmt(b - m / p, 2)}$`] }; } },
    { s: 'Read the price from the air', make: r => { const m = r.pick([.01, .1, 1, 5, 10, 50, 100]), s = r.int(2, 900) / 100; return { q: `The barrier method stands at μ = ${plain(m, 2)}. A rule has ${fmt(s, 2)} units of free space. Which price does the method give for this rule?`, num: m / s, tol: Math.max(.0005, m / s * .005), hint: 'μ divided by the free space.', steps: [`$${plain(m, 2)} / ${plain(s, 2)} = ${fmt(m / s, 4)}$`] }; } },
    { s: 'One step, then back inside', make: r => { const x = r.int(2, 18), a = r.int(0, 30), s = r.int(1, 9) / 10, hi = r.int(x, 24), y = x - s * 2 * (x - a) / 2, z = Math.min(hi, Math.max(0, y)); return { q: `$\\min\\ \\frac12 (x - ${a})^2$ with $0 \\le x \\le ${hi}$. You stand at $x = ${x}$ and make one gradient step with length ${fmt(s, 1)}. If you land outside, go to the nearest allowed point. Where are you?`, num: z, tol: .01, hint: `The slope is $x - ${a}$.`, steps: [`$${x} - ${plain(s, 1)} \\cdot (${x} - ${a}) = ${fmt(y, 2)}$`, y > hi || y < 0 ? `Outside, so ${fmt(z, 2)}` : 'Inside'] }; } },
    /* Part 7: 28-31 */
    ...[0, 1].map(w => ({ s: w ? 'How much does the mixture vary?' : 'The best mixture', make: r => { const s = Array.from({ length: r.int(2, 3) }, () => r.int(1, 8)), m = mixture(s), i = r.int(0, s.length - 1); return { q: `${s.length === 2 ? 'Two' : 'Three'} suppliers with independent delivery times. Their standard deviations are ${s.join(', ')} days. ${w ? 'How large is the standard deviation of the best mixture?' : `Which share (in percent) does supplier ${i + 1} get in the best mixture?`}`, num: w ? m.sd : 100 * m.w[i], tol: w ? .006 : .2, hint: w ? '$1 / \\sqrt{\\sum 1/\\sigma_i^2}$' : 'Shares in proportion to $1/\\sigma^2$.', steps: [`$1/\\sigma^2$: ${s.map(x => fmt(1 / x ** 2, 4)).join(', ')}, together ${fmt(sum(s.map(x => 1 / x ** 2)), 4)}`, w ? `$1 / \\sqrt{${plain(sum(s.map(x => 1 / x ** 2)), 4)}} = ${fmt(m.sd, 3)}$` : `${fmt(100 * m.w[i], 1)}%`] }; } })),
    { s: 'At which price does he change?', make: r => { const c1 = r.int(36, 95) * 10, e1 = r.int(20, 90) / 10, c2 = c1 - r.int(3, 60) * 5, e2 = e1 + r.int(5, 80) / 10; return { q: `A shipment by train costs $${c1} and ${fmt(e1, 1)} tons of CO₂. By truck it costs $${c2} and ${fmt(e2, 1)} tons. From which price per ton of CO₂ on is the train better?`, num: (c1 - c2) / (e2 - e1), tol: .06, hint: 'Additional money divided by saved tons.', steps: [`$(${c1} - ${c2}) / (${plain(e2, 1)} - ${plain(e1, 1)}) = ${fmt((c1 - c2) / (e2 - e1), 2)}$`] }; } },
    { s: 'Everybody the same, or one price?', make: r => { const a = r.int(2, 9), b = a * r.int(2, 6), S = r.int(2, 12) * 10, e = (a + b) * (S / 2) ** 2, x = S * b / (a + b), o = a * x * x + b * (S - x) ** 2; return { q: `Two departments must save ${S} tons of CO₂ together. Saving x tons costs $${a}x^2$ in the first one and $${b}x^2$ in the second one. How much cheaper is the best division than half and half?`, num: e - o, tol: .6, hint: `Balance: $${2 * a}x = ${2 * b}(${S} - x)$`, steps: [`Half and half: $(${a} + ${b}) \\cdot ${S / 2}^2 = ${fmt(e)}$`, `Best: $x = ${fmt(x, 2)}$, cost ${fmt(o, 1)}`, `Difference ${fmt(e - o, 1)}`] }; } }],
  quiz: [
    { q: 'What is true at the best point on a fence?', opts: [['The fence touches a contour line and does not cross it', 'So both gradients point in the same direction.'], ['The gradient is zero', 'More would still be better. The fence stops you.'], ['It is the middle of the fence', 'Only by accident.']] },
    { q: '$\\max\\ 6\\sqrt{x} + 8\\sqrt{y}$ with $x + y = 100$. How large is x?', num: 36, tol: .01, hint: '36 : 64', why: '100 · 36 / 100 = 36' },
    { q: 'What is λ in the language of a manager?', opts: [['What one more unit of the budget is worth', 'So you can compare it with its price on the market.'], ['The profit of the plan', 'It is its slope, not its height.'], ['The amount of budget that is left', 'If something is left, λ is zero.']] },
    { q: 'Best profit 400, price of the budget 6. The budget grows by 2. What is the new profit, approximately?', num: 412, tol: .01, hint: '6 · 2', why: '400 + 12 = 412' },
    { q: 'Three products share a small room. Who should give up the most?', opts: [['The one that needs much space per piece and has low holding costs', 'The rent changes its cost the most.'], ['All by the same percentage', 'This costs 13% more in our example.'], ['The one that sells least', 'Sales alone say nothing about space.']] },
    { q: 'A rule with ≤ has free space in the best plan. What is its price?', num: 0, tol: .001, hint: 'It sleeps.', why: 'Price times free space must be 0.' },
    { q: 'A channel gets nothing in the best plan. What is true for its first million?', opts: [['It would bring at most λ', 'Otherwise it would get something.'], ['It would bring exactly λ', 'This is true for channels that get something.'], ['It would bring nothing', 'It can bring a lot, but less than elsewhere.']] },
    { q: 'What makes a flat point the best point of all?', opts: [['The problem is convex', 'A bowl on a convex set.'], ['The solver says "optimal"', 'It says so in every valley.'], ['The function is smooth', 'Mountains are smooth, too.']] },
    { q: 'Which of these is not convex?', opts: [['"Order nothing, or at least 50"', 'The middle between 0 and 50 is forbidden.'], ['$3x + 2y \\le 60$', 'A linear rule is always convex.'], ['$x^2 + y^2 \\le 25$', 'A disk.']] },
    { q: 'What can you do with any price, also a bad one?', opts: [['Calculate a bound that no plan can cross', 'A bad price gives a weak bound, but a true one.'], ['Find the best plan', 'Only with the right price.'], ['Nothing', 'Weak duality holds for all prices.']] },
    { q: 'Everybody answers to a price of 3. Together they use 480. What does Everett say?', opts: [['This is the best plan for a budget of 480', 'Without bowls or derivatives.'], ['This is the best plan for every budget', 'Only for what was used.'], ['Nothing, if things are whole', 'It holds for whole things, too.']] },
    { q: 'Two suppliers with standard deviations 1 and 2, independent. Which share does the first one get, in percent?', num: 80, tol: .1, hint: '1 : 1/4', why: '1 / 1.25 = 80%' },
    { q: 'How does an interior point method treat the walls?', opts: [['They push it away, less and less strongly', 'So it goes through the middle to the best corner.'], ['It walks along them', 'This is the simplex method.'], ['It breaks through and pays', 'This is the penalty method.']] }],
  handoff: ['s18', 'One price can coordinate everybody who shares a budget. In S18 you will use it where it pays the most: 500 real products share one amount of money for their safety stock, and the price decides who gets how much. Then you will ask in which city the stock should lie.'],
  figs: {
    fence(b) { figure(b, 'The fence and the hills', 'Lines: the same profit everywhere. Thick line: the whole budget is spent.'); let x = 8, B = 25; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 380, w => { const S = Math.min((w - 60) / 42, 7.8), M = 340 / S > 42 ? 42 : 340 / S, k = Math.min(S, 330 / 42), x0 = Math.max(44, (w - 42 * k) / 2), X = v => x0 + v * k, Y = v => 348 - v * k, y = B - x, lv = [100, 150, 200, 250, 300, 350], cur = ads(x, y), line = (c, col, wd, dash) => { const P = []; for (let i = 0; i <= 120; i++) { const u = 42 * (i / 120) ** 2, r = (c - 40 * root(u)) / 30; if (r < 0) { P.push([(c / 40) ** 2, 0]); break; } if (r * r <= 42) P.push([u, r * r]); } return P.length > 1 ? `<path d="M${P.map(p => X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1)).join('L')}" fill="none" stroke="var(--${col})" stroke-width="${wd}"${dash ? ' stroke-dasharray="5 4"' : ''}/>` : ''; }, gx = 20 / root(Math.max(x, .05)), gy = 15 / root(Math.max(y, .05)), n = Math.hypot(gx, gy), A = (ux, uy, col) => `<path d="M${X(x)} ${Y(y)}L${X(x) + ux * 62} ${Y(y) - uy * 62}" stroke="var(--${col})" stroke-width="4" marker-end="url(#t15a)"/>`; return `<defs><marker id="t15a" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4.500" markerHeight="4.500" orient="auto"><path d="M0 0L10 5L0 10z" fill="context-stroke"/></marker></defs>` + [0, 10, 20, 30, 40].map(v => `<text x="${X(v)}" y="366" text-anchor="middle">${v}</text>` + (v ? `<text x="${x0 - 8}" y="${Y(v) + 4}" text-anchor="end">${v}</text>` : '')).join('') + `<path d="M${x0} ${Y(42)}V${Y(0)}H${X(42)}" fill="none" stroke="var(--soft)"/><text x="${X(42)}" y="378" text-anchor="end">video</text><text x="${x0 + 4}" y="${Y(42) + 4}">search</text>` + lv.map(c => line(c, 'line', 2)).join('') + line(cur, 'teal', 2.5, 1) + `<path d="M${X(0)} ${Y(B)}L${X(B)} ${Y(0)}" stroke="var(--navy)" stroke-width="4"/>` + A(gx / n, gy / n, 'teal') + A(.7071, .7071, 'navy') + `<circle data-k="p" cx="${X(x)}" cy="${Y(y)}" r="8" fill="var(--hot)"/>`; }, 'Curved lines of equal profit and a straight line for the budget', true), go = () => { x = Math.min(B, x); draw(); const y = B - x, u = 20 / root(Math.max(x, 1e-9)), v = 15 / root(Math.max(y, 1e-9)), f = z => z > 99 ? 'very much' : fmt(z, 2), d = u - v; say.innerHTML = `Video ${fmt(x, 1)}, search ${fmt(y, 1)}: profit <b>${fmt(ads(x, y), 1)}</b> (best: ${fmt(50 * root(B), 1)}). The next million brings ${f(u)} in video and ${f(v)} in search. ${Math.abs(d) < .08 ? '<b>Both arrows point in the same direction.</b>' : d > 0 ? 'More video!' : 'More search!'}`; }; b.append(legend([['Uphill (gradient of the profit)', 'var(--teal)'], ['Gradient of the rule', 'var(--navy)']]), say); controls(b, range('Money for video', { min: 0, max: 40, step: .5, value: x, show: v => fmt(Math.min(v, B), 1) }, v => { x = v; go(); }), range('Budget', { min: 10, max: 40, value: B }, v => { B = v; go(); })); go(); },
    value(b) { figure(b, 'The profit of the best plan', 'The slope of the curve is λ. The straight line is the estimate "price times change".'); let B = 25; const say = el('<p class="say" role="status"></p>'), V = x => 50 * root(x), draw = plot(b, 280, w => { const F = frame(w, 280, [0, 100, [0, 25, 50, 75, 100], 'budget'], [0, 550, [0, 100, 200, 300, 400, 500], 'best profit'], 42), X = Array.from({ length: 101 }, (_, i) => i), l = 25 / root(B), T = X.map(x => [x, V(B) + l * (x - B)]).filter(p => p[1] >= 0 && p[1] <= 550); return F.grid + `<path d="M${T.map(p => F.X(p[0]) + ' ' + F.Y(p[1])).join('L')}" fill="none" stroke="var(--hot)" stroke-width="2" stroke-dasharray="6 4"/><path d="M${X.map(x => F.X(x) + ' ' + F.Y(V(x))).join('L')}" fill="none" stroke="var(--teal)" stroke-width="3.500"/><circle data-k="p" cx="${F.X(B)}" cy="${F.Y(V(B))}" r="8" fill="var(--hot)"/>`; }, 'A rising curve that becomes flatter, with its tangent'), go = () => { draw(); const l = 25 / root(B); say.innerHTML = `Budget ${B}: best profit ${fmt(V(B), 1)}, <b>λ = ${fmt(l, 2)}</b>. With 10 more, the estimate says +${fmt(10 * l, 1)}, the truth is +${fmt(V(B + 10) - V(B), 1)}.`; }; b.append(say); controls(b, range('Budget (million)', { min: 2, max: 90, value: B }, v => { B = v; go(); })); go(); },
    room(b) { figure(b, 'Who gives up what?', 'Pieces per order. Dim: without the rule. Bright: with the price for space.'); let V = 120, m = 'p'; const say = el('<p class="say" role="status"></p>'), host = el('<div></div>'), go = () => { const l = roomPrice(V), a = lots(0), q = m === 'p' ? lots(l) : squeeze(V), C = ['hot', 'teal', 'navy']; host.innerHTML = ROOM.map((p, i) => `<div style="display:grid;grid-template-columns:74px 1fr 46px;align-items:center;gap:10px;margin:10px 0"><span>${p[0]}</span><div style="position:relative;height:30px"><i style="position:absolute;inset:0 auto 0 0;width:${a[i] / 2}%;border-radius:8px;background:var(--${C[i]});opacity:.22"></i><i style="position:absolute;inset:0 auto 0 0;width:${q[i] / 2}%;border-radius:8px;background:var(--${C[i]})"></i></div><b>${fmt(q[i])}</b></div>`).join('') + `<div style="display:grid;grid-template-columns:74px 1fr 46px;align-items:center;gap:10px;margin:18px 0 6px"><span>Room</span><div style="display:flex;height:22px;border-radius:7px;overflow:hidden;background:var(--line);width:${V / 3}%">${q.map((x, i) => `<i style="width:${x * ROOM[i][3] / V * 100}%;background:var(--${C[i]})"></i>`).join('')}</div><b>${fmt(space(q))}</b></div>`; const e = bill(squeeze(V)), c = bill(lots(l)); say.innerHTML = `${l ? `Price of a unit of space: <b>${fmt(l, 2)}</b>.` : 'The rule sleeps, its price is 0.'} Cost a year: <b>${fmt(bill(q))}</b>. ${l ? (m === 'p' ? `With equal cuts: ${fmt(e)}, ${pc(e / c - 1, 1)} more.` : `With a price: ${fmt(c)}.`) : ''}`; }; b.append(host, say); controls(b, range('Space in the room', { min: 60, max: 280, step: 5, value: V }, v => { V = v; go(); }), seg('Method', [['p', 'A price for space'], ['s', 'Equal cuts']], 'p', v => { m = v; go(); })); go(); },
    water(b) { figure(b, 'Pour the budget', 'Each channel is a vessel. The better the channel, the deeper its floor.'); let B = 4; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 290, w => { const { l, x } = pour(B), H = 1 / l, top = .136, Y = v => 262 - v / top * 240, W = Math.min(150, (w - 40) / 3 - 10), x0 = (w - 3 * (W + 10)) / 2; return CH.map((a, i) => { const X = x0 + i * (W + 10); return `<rect x="${X}" y="${Y(1 / a)}" width="${W}" height="${262 - Y(1 / a)}" fill="var(--soft)" opacity=".5"/>` + (x[i] > 0 ? `<rect x="${X}" y="${Y(H)}" width="${W}" height="${Y(1 / a) - Y(H)}" fill="var(--teal)"/><text x="${X + W / 2}" y="${Math.min(Y(H) + 18, Y(1 / a) - 4)}" text-anchor="middle" style="fill:var(--bg)">${Y(1 / a) - Y(H) > 22 ? fmt(x[i], 1) : ''}</text>` : '') + `<text x="${X + W / 2}" y="282" text-anchor="middle">${a}·ln(1+x)</text>`; }).join('') + `<path d="M${x0 - 6} ${Y(H)}H${x0 + 3 * (W + 10) - 4}" stroke="var(--hot)" stroke-width="2.500" stroke-dasharray="6 4"/>`; }, 'Three vessels with floors of different height, filled with water to the same level', true), go = () => { draw(); const { l, x } = pour(B); say.innerHTML = `Budget ${fmt(B, 1)}: channels get <b>${x.map(v => fmt(v, 2)).join(', ')}</b>. The last million brings ${fmt(l, 1)} everywhere. ${x[2] ? '' : `The first one in channel 3 would bring 15${x[1] ? '' : ', in channel 2 40'}, so it stays dry.`}`; }; b.append(say); controls(b, range('Budget', { min: .2, max: 12, step: .2, value: B, show: v => fmt(v, 1) }, v => { B = v; go(); })); go(); },
    bowl(b) { figure(b, 'Does the line ever run below?', 'Move the two points. Green: the line lies above the curve. Red: below.'); let k = 'a', p = 15, q = 70; const FN = { a: ['A cost like in S5', x => 12 / (x / 12 + .35) + x * .32], b: ['A cost with a discount', x => x < 45 ? 8 + x * .75 : 14 + x * .42 - (x - 45) * .08], c: ['Two valleys', x => 26 + 13 * Math.sin(x / 11) + x * .06] }, say = el('<p class="say" role="status"></p>'), draw = plot(b, 280, w => { const X = v => 14 + v * (w - 28) / 100, Y = v => 262 - v * 5, f = FN[k][1], P = Array.from({ length: 201 }, (_, i) => i / 2), [a, c] = [Math.min(p, q), Math.max(p, q)], L = x => f(a) + (f(c) - f(a)) * (x - a) / Math.max(c - a, 1e-9), S = P.filter(x => x >= a && x <= c); let o = `<path d="M8 262H${w - 8}" stroke="var(--line)"/><path d="M${P.map(x => X(x).toFixed(1) + ' ' + Y(f(x)).toFixed(1)).join('L')}" fill="none" stroke="var(--navy)" stroke-width="3.500"/>`; S.slice(1).forEach((x, i) => { o += `<path d="M${X(S[i])} ${Y(L(S[i]))}L${X(x)} ${Y(L(x))}" stroke="var(--${L(x) < f(x) - .05 ? 'hot' : 'teal'})" stroke-width="4"/>`; }); return o + [a, c].map(x => `<circle cx="${X(x)}" cy="${Y(f(x))}" r="8" fill="var(--teal)"/>`).join(''); }, 'A curve with two points and the straight line between them', true), go = () => { draw(); const f = FN[k][1], [a, c] = [Math.min(p, q), Math.max(p, q)]; let bad = 0; for (let i = 1; i < 100; i++) { const x = a + (c - a) * i / 100; if (f(a) + (f(c) - f(a)) * i / 100 < f(x) - .05) bad = 1; } say.innerHTML = `${bad ? '<b>Here the line runs below the curve, so this is no bowl.</b>' : 'Here the line lies above the curve.'} ${k === 'a' ? 'Try other points: you will not find a place where it is below. This one is a bowl.' : bad ? 'One such place is enough.' : 'But one good place proves nothing. Look for a bad one.'}`; }; b.append(say); controls(b, seg('Curve', Object.entries(FN).map(([i, v]) => [i, v[0]]), k, v => { k = v; go(); }), range('First point', { min: 0, max: 100, value: p }, v => { p = v; go(); }), range('Second point', { min: 0, max: 100, value: q }, v => { q = v; go(); })); go(); },
    floor(b) { figure(b, 'Every price gives a ceiling', 'Curve: no plan can bring more than this. Line: the best plan.'); let l = 3; const D = x => 625 / x + 25 * x, say = el('<p class="say" role="status"></p>'), draw = plot(b, 280, w => { const F = frame(w, 280, [1.5, 12, [2, 4, 6, 8, 10, 12], 'price λ'], [150, 450, [150, 200, 250, 300, 350, 400, 450], 'profit'], 42), X = Array.from({ length: 106 }, (_, i) => 1.5 + i / 10).filter(x => D(x) <= 450); return F.grid + `<path d="M${F.X(1.5)} ${F.Y(250)}H${F.X(12)}" stroke="var(--navy)" stroke-width="3"/><path d="M${X.map(x => F.X(x) + ' ' + F.Y(D(x))).join('L')}" fill="none" stroke="var(--teal)" stroke-width="3.500"/><path d="M${F.X(l)} ${F.Y(250)}V${F.Y(Math.min(450, D(l)))}" stroke="var(--hot)" stroke-width="3" stroke-dasharray="5 4"/><circle data-k="p" cx="${F.X(l)}" cy="${F.Y(Math.min(450, D(l)))}" r="8" fill="var(--hot)"/>`; }, 'A valley-shaped curve that touches a horizontal line at price 5'), go = () => { draw(); const x = (20 / l) ** 2, y = (15 / l) ** 2; say.innerHTML = `Price ${fmt(l, 1)}: video wants ${fmt(x, 1)}, search ${fmt(y, 1)}, together ${fmt(x + y, 1)} of 25. No plan can bring more than <b>${fmt(D(l), 1)}</b>. ${Math.abs(l - 5) < .05 ? '<b>And there is a plan with 250. Finished.</b>' : x + y > 25 ? 'They want too much: turn the price up.' : 'They want too little: turn the price down.'}`; }; b.append(legend([['Ceiling', 'var(--teal)'], ['Best plan', 'var(--navy)']]), say); controls(b, range('Price λ', { min: 1.5, max: 12, step: .1, value: l, show: v => fmt(v, 1) }, v => { l = v; go(); })); go(); },
    inside(b) { figure(b, 'Through the middle of the room', 'The allowed plans of the workshop. The walls push less and less.'); let m = 4; const MU = i => 10 ** (5.2 - i * .3), PT = Array.from({ length: 21 }, (_, i) => inside(MU(i))), say = el('<p class="say" role="status"></p>'), draw = plot(b, 300, w => { const X = v => 40 + v * (w - 60) / 54, Y = v => 262 - v * 6.9, C = [[0, 0], [50, 0], [30, 20], [0, 30]]; return `<path d="M${C.map(p => X(p[0]) + ' ' + Y(p[1])).join('L')}Z" fill="var(--teal)" opacity=".26" stroke="var(--teal)" stroke-width="3"/>` + [0, 10, 20, 30, 40, 50].map(v => `<text x="${X(v)}" y="282" text-anchor="middle">${v}</text>`).join('') + [10, 20, 30].map(v => `<text x="32" y="${Y(v) + 4}" text-anchor="end">${v}</text>`).join('') + `<text x="${w - 8}" y="297" text-anchor="end">daypacks</text><text x="40" y="38">travel bags</text>` + `<path d="M${PT.slice(0, m + 1).map(p => X(p.x) + ' ' + Y(p.y)).join('L')}" fill="none" stroke="var(--navy)" stroke-width="2.500"/>` + PT.slice(0, m + 1).map(p => `<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="4" fill="var(--navy)"/>`).join('') + `<circle cx="${X(30)}" cy="${Y(20)}" r="6" fill="none" stroke="var(--hot)" stroke-width="2.500"/><circle data-k="p" cx="${X(PT[m].x)}" cy="${Y(PT[m].y)}" r="8" fill="var(--hot)"/>`; }, 'A polygon with a path from its middle to its best corner', true), go = () => { draw(); const p = PT[m], u = MU(m); say.innerHTML = `μ = ${u >= 10 ? fmt(u) : fmt(u, 2)}: plan (${fmt(p.x, 1)}, ${fmt(p.y, 1)}), profit <b>${fmt(p.v)}</b> of 24,000. Prices of the walls: cutting ${fmt(p.p[0])}, sewing ${fmt(p.p[1])}.${m === 20 ? ' <b>These are the shadow prices of R3.</b>' : ''}`; }; b.append(say); controls(b, range('Steps', { min: 0, max: 20, value: m }, v => { m = v; go(); })); go(); },
    mix(b) { figure(b, 'Mix the suppliers', 'Shares that make the delivery time vary as little as possible.'); const s = [1, 2, 3], C = ['teal', 'navy', 'blue'], host = el('<div></div>'), say = el('<p class="say" role="status"></p>'), go = () => { const m = mixture(s); host.innerHTML = `<div style="display:flex;height:48px;border-radius:12px;overflow:hidden">${m.w.map((x, i) => `<i style="width:${x * 100}%;background:var(--${C[i]});display:grid;place-items:center;font-style:normal;font-weight:700;color:var(--bg)">${x > .08 ? pc(x) : ''}</i>`).join('')}</div>` + [...s, m.sd].map((x, i) => `<div style="display:grid;grid-template-columns:92px 1fr 40px;align-items:center;gap:10px;margin:10px 0"><span>${i < 3 ? 'Supplier ' + (i + 1) : '<b>Mixture</b>'}</span><i style="height:14px;border-radius:7px;width:${x / 5 * 100}%;background:var(--${i < 3 ? C[i] : 'hot'})"></i><b>${fmt(x, 2)}</b></div>`).join(''); const b0 = Math.min(...s); say.innerHTML = `Standard deviation of the mixture: <b>${fmt(m.sd, 2)} days</b>, ${pc(1 - m.sd / b0)} less than the best supplier alone.`; }; b.append(host, say); controls(b, ...s.map((x, i) => range(`Supplier ${i + 1} varies by (days)`, { min: .5, max: 5, step: .1, value: x, show: v => fmt(v, 1) }, v => { s[i] = v; go(); }))); go(); } } }; }
