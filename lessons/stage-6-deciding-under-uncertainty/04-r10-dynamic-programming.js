/* R10: dynamic programming. The filter, the machine and the jackets are invented. The shelf is the one of T17. 164 real products of the online shop (shop.csv, source `rt2`) in Part 7. */
{ const R = String.raw, { sum, mean } = Stat, IMP = 'import numpy as np\nimport pandas as pd\n', root = Math.sqrt,
  plain = (x, d = 0) => fmt(x, d).replace(/,/g, '').replace('−', '-'), pc = (x, d = 0) => fmt(x * 100, d) + '%',
  tab = (h, rows) => `<div class="scroll"><table>${h.some(Boolean) ? `<thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead>` : ''}<tbody>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,
  code = s => `<pre class="ex"><code>${s}</code></pre>`,
  fact = n => n < 2 ? 1 : n * fact(n - 1), pois = (l, k) => Math.exp(-l) * l ** k / fact(k), pos = x => Math.max(0, x),
  uni = r => (r.int(0, 999999) + .5) / 1e6,
  /* the filter: weeks left 1 … N. G[n][y]: cost if you fill up to y, V[n][x], best level Y[n][x] */
  filter = (K, N = 5, top = 6, D = [.3, .4, .3]) => { const V = [Array(top + 1).fill(0)], G = [null], Y = [null]; for (let n = 1; n <= N; n++) { const g = Array.from({ length: top + 1 }, (_, y) => 4 * y + sum(D.map((p, d) => p * (pos(y - d) + 12 * pos(d - y) + V[n - 1][pos(y - d)])))), v = [], b = []; for (let x = 0; x <= top; x++) { let best = x; for (let y = x + 1; y <= top; y++) if (g[y] + K < g[best] + (best > x ? K : 0) - 1e-9) best = y; b.push(best); v.push(g[best] + (best > x ? K : 0) - 4 * x); } G.push(g); V.push(v); Y.push(b); } return { V, G, Y }; },
  /* one round of value iteration for the shelf of T17 */
  SHELF = (() => { const top = 20, P = [], L = []; for (let y = 0; y <= top; y++) { const row = Array(top + 1).fill(0); let l = 0; for (let d = 0; d < 30; d++) { const p = pois(1.5, d); row[pos(y - d)] += p; l += p * (1.5 * pos(y - d) + 25 * pos(d - y)); } P.push(row); L.push(l); } return { P, L, top }; })(),
  round = (V, K, g) => { const { P, L, top } = SHELF, G = L.map((l, y) => l + g * sum(P[y].map((p, z) => p * V[z]))), y = [], v = []; for (let x = 0; x <= top; x++) { let b = x; for (let k = x + 1; k <= top; k++) if (G[k] + K < G[b] + (b > x ? K : 0) - 1e-9) b = k; y.push(b); v.push(G[b] + (b > x ? K : 0)); } return { G, y, V: v }; },
  /* cost per day of the rule "service at wear w": s service, k broken day */
  wearCost = (w, s, k) => { const brk = x => .002 + .004 * x * x; let p = Array(11).fill(1 / 11); for (let i = 0; i < 6000; i++) { const q = Array(11).fill(0); for (let x = 0; x < 10; x++) if (x >= w) q[0] += p[x]; else { q[10] += p[x] * brk(x); q[Math.min(9, x + 1)] += p[x] * (1 - brk(x)) * .3; q[x] += p[x] * (1 - brk(x)) * .7; } q[0] += p[10] * .6; q[10] += p[10] * .4; p = q; } return [sum(p.slice(w, 10)) * s + p[10] * k, p[10], sum(p.slice(w, 10))]; },
  /* the jackets: V[days][pieces], best price A */
  PRICES = [100, 80, 60, 40], SELL = [.12, .2, .3, .42],
  JACKETS = (() => { let o; return () => o ??= (() => { const V = [Array(13).fill(0)], A = [Array(13).fill(0)]; for (let n = 1; n <= 60; n++) { const v = [0], a = [0]; for (let k = 1; k <= 12; k++) { const q = PRICES.map((p, i) => SELL[i] * (p + V[n - 1][k - 1]) + (1 - SELL[i]) * V[n - 1][k]), m = Math.max(...q); v.push(m); a.push(PRICES[q.indexOf(m)]); } V.push(v); A.push(a); } return { V, A }; })(); })(),
  /* delivery in 2 weeks, no fixed cost: best order for stock (row) and what arrives next week (column) */
  PIPE = [[3, 3, 3, 2, 1, 0, 0], [3, 3, 3, 2, 1, 0, 0], [3, 3, 2, 2, 1, 0, 0], [3, 3, 2, 1, 0, 0, 0], [3, 2, 1, 1, 0, 0, 0], [2, 1, 1, 0, 0, 0, 0], [1, 1, 0, 0, 0, 0, 0], [1, 0, 0, 0, 0, 0, 0]],
  /* Q-learning: cost per week of the rule after 1, 10, … 100,000 years, three runs */
  LEARN = [[41.04, 13.07, 17.61, 13.45, 15.17, 12.89], [37.43, 13.76, 19.30, 13.53, 13.23, 12.84], [36.64, 14.53, 13.79, 16.20, 13.07, 12.85]];
Lessons.r10 = { code: 'R10', title: 'Dynamic programming', cpim: null,
  lead: 'What you order today decides what you must order next week, and so on for the whole year. Millions of plans! The trick is to begin at the end. In this lesson you solve problems with a sequence of decisions exactly: ordering, repairing, pricing. And then 164 real products show you what a perfect rule is worth if the future has changed.',
  strands: ['math', 'sc', 'data', 'tech'],
  days: [
    ['Begin at the end', ['last', 'before', 'bellman', 'drill1'], 70, 'You will solve four weeks of ordering by hand, from the last week to the first.'],
    ['The shape of the best rule', ['valley', 'fixed', 'scarf', 'drill2'], 70, 'You will prove why the best rule is so simple: one number, or two.'],
    ['For ever', ['forever', 'rounds', 'squeeze', 'drill3'], 65, 'You will find the best rule for a problem without an end, and prove that the method always works.'],
    ['Better and better rules', ['howard', 'average', 'wear', 'drill4'], 70, 'You will need 6 rounds in place of 1,600, and know when to service a machine.'],
    ['Sell before the winter ends', ['jackets', 'worth', 'offer', 'drill5'], 65, 'You will set prices day by day, and say no to a customer for a good reason.'],
    ['The curse', ['curse', 'pipeline', 'learn', 'drill6'], 70, 'You will see where the method breaks, and what simple rules and learning machines can do there.'],
    ['One year later', ['shop', 'nextyear', 'when', 'post', 'drill7'], 85, 'You will test the best rule with 164 real products, and find out what is worth more: the rule or the forecast.']],
  sections: [
    { id: 'last', lens: 'sc', title: 'The last week', html: R`
<p>A shop sells a special filter. In four weeks, a new model will come, and the old one will be worthless. Each Monday you may order, and the goods arrive at once. A filter costs <b>4 euros</b>. Each one that is left on Sunday costs <b>1 euro</b> for the week. A customer who finds nothing costs <b>12 euros</b>. In each week, 0, 1 or 2 customers come, with 30%, 40% and 30%.</p>
<p>How many do you order today? It depends on what will happen in the next weeks. And that depends on what you will order then. And this depends on what is left from today. It looks like a circle, and you could turn in it for hours.</p>
<p>There is one place where the circle is open. Do not begin today, but in the <b>last week</b>. There is no future any more, and you know this problem, because it is the newsvendor from S8. If you fill up to $y$ pieces, the last week costs</p>
$$G_1(y) = \underbrace{4y}_{\text{buy}} + \underbrace{1 \cdot E(y - D)^+}_{\text{left over}} + \underbrace{12 \cdot E(D - y)^+}_{\text{missing}}$$
${tab(['y', '0', '1', '2', '3'], [['$G_1(y)$', '12.0', '<b>7.9</b>', '9.0', '14.0']])}
<p>So fill up to 1. (With $y = 1$: buy for 4, one piece is left with 30%, one customer is missing with 30%: $4 + 0.3 + 3.6 = 7.9$.) If 2 or 3 are already there, order nothing.</p>
<p>You could stop here and say "the last week is solved". But write down one more thing, and this is the whole secret of the lesson: <b>what does the last week cost, if you begin it with $x$ pieces?</b> What is already on the shelf, you do not have to buy: $V_1(x) = G_1(\text{best } y) - 4x$.</p>
${tab(['x', '0', '1', '2', '3', '4'], [['$V_1(x)$', '7.9', '3.9', '1.0', '2.0', '3.0']])}
<p>This little table has forgotten the customers, the demand and the order. It only says what it is <b>worth</b> to enter the last week with 0, 1 or 2 pieces. And this is all that the week before will ever need to know.</p>
<div data-ask="0"></div>` },
    { id: 'before', lens: 'math', title: 'One week earlier', html: R`
<p>Go one week back, so that two weeks are left. You fill up to $y$. This costs something this week, as before. And then, on Sunday, some pieces are left. What are they worth? Without the table, you would have to think about the next week, its customers and its orders. But now you do not have to, because <b>it is already in the table</b> $V_1$.</p>
$$G_2(y) = 4y + E(y - D)^+ + 12\,E(D - y)^+ + E\big[V_1\big((y - D)^+\big)\big]$$
<p>For $y = 2$, this week costs 9.0. Next week you begin with 2, 1 or 0 pieces, and that costs $0.3 \cdot 1.0 + 0.4 \cdot 3.9 + 0.3 \cdot 7.9 = 4.23$. Together this is 13.23. For $y = 1$ it is $7.9 + 0.3 \cdot 3.9 + 0.7 \cdot 7.9 = 14.6$. So now you fill up to <b>2</b>, because what is left can still be sold next week. In the last week, 1 was better. The numbers of the shop are the same, only the future is another one.</p>
<div data-fig="table"></div>
<p>Click through the table. Each cell needs only the column to its right. After four columns, you know the answer for today: begin with an empty shelf, fill up to 2, and the four weeks will cost 23.23 euros on average.</p>
<p>But you know much more. You do not have a plan such as "order 2, 1, 1, 0". You have a <b>rule</b>: for each week and each stock, what to do. If luck is bad, you look into another row. A fixed plan cannot do this, because it was written before the customers came.</p>
<div data-run="0"></div>
<div data-ask="1"></div>` },
    { id: 'bellman', lens: 'math', title: 'The equation of Bellman', html: R`
<p>Was this a trick for filters? Look at what we have used: a state, a decision, a cost, and chance that brings us to a new state. So write it down once for all problems. You are in a state $x$, and you choose an action $a$. It costs $c(x, a)$, and chance brings you to a new state $x'$.</p>
$$\boxed{\ V_n(x) = \min_a \Big\{ c(x, a) + E\big[V_{n-1}(x')\big] \Big\}\ }$$
<p>$V_n(x)$ is the [[value function::The lowest cost (or the highest profit) that you can expect from a state on, if you always decide in the best way from there]]: the cost of the best future, if $n$ steps are left. In words: <b>the best cost = the best mixture of the cost now and the best cost later.</b> If you only look at the first part, you are greedy. If you only look at the second part, you never do anything today.</p>
<p>Why may we use the best future without knowing how we came here? Behind it is a simple thought, the [[principle of optimality::Whatever your first decision was, the rest of an optimal plan must be optimal for the state in which you are then]]. The best way from Hanoi to Hue goes over Vinh? Then its second half must be the best way from Vinh to Hue. If there were a better one, you would take it. The past does not matter for the future, only the present state does. (You see why T17 had to come first.)</p>
<p>Richard Bellman gave this idea its name around 1950. {{bel}} How much does it save? With 50 weeks and 5 possible orders in each, there are $5^{50}$ plans, a number with 35 digits, and these are only the fixed plans. The table needs 50 columns, 20 rows and 5 trials, so only <b>5,000 small calculations.</b></p>
<p>You have used it before without the full name: Wagner and Whitin (S5) and the shortest path (R5) are the same idea, without chance.</p>
<div data-ask="2"></div>` },
    { id: 'drill1', lens: 'math', title: 'Practice: backwards', html: '<div data-drills="0-4"></div>' },
    { id: 'valley', lens: 'math', title: 'One number is enough', html: R`
<p>The table gives us a number for every week and every stock. For a real shop, this is a long list, and nobody will read it. But look at the rules that came out: "fill up to 2", "fill up to 1". There is only one number for each week. Is this luck? Look at the curves $G_n(y)$.</p>
<div data-fig="valley"></div>
<p>Each one is a valley. If $G_n$ is a valley with the lowest point at $S_n$, then the best rule is: <b>if there is less than $S_n$, fill up to $S_n$. If there is more, do nothing.</b> The reason is that on the right side of the valley, each additional piece makes it worse. This is called a [[base-stock policy::Fill up to a fixed level S whenever the stock is below it. It is optimal if an order has no fixed cost]]. So one number for each week describes the whole table.</p>
<p>But is it always a valley? In $G_n$ there is a whole future, with all its decisions. A second valley would destroy the simple rule. So we must prove that $G_n$ is convex (T8) in every week. We cannot look at infinitely many weeks. But we can go backwards here, too: prove it for the last week, and prove that each step back keeps it.</p>
<ol><li>In the last week, there is only the newsvendor. Its cost is convex (S8).</li>
<li>Suppose that $V_{n-1}$ is convex, and falls by at most 4 with each piece. Let $z = y - D$ be what is left on Sunday (negative: customers are missing). Left of zero, each step to the right saves 12. Right of zero, a piece costs 1 and saves at most 4 next week. So the slope is −12 on the left, at least −3 on the right, and it only grows: convex in $z$. A mean over all demands stays convex. So $G_n$ is a valley.</li>
<li>And then $V_n(x) = \min_{y \ge x} G_n(y) - 4x$. On the left of $S_n$, the minimum is a flat line, and from $S_n$ on, it is the right side of the valley. A flat line that turns upwards is convex. And because of the $-4x$, the slope is never below −4. So the step can be repeated.</li></ol>
<p>So convex in the last week means convex in every week before it. $\blacksquare$</p>
<p>Look at the way of the proof. It has the same shape as the method: begin at the end, and show one step. Whatever you want to know about a table of Bellman, this is how you prove it.</p>
<div data-ask="3"></div>` },
    { id: 'fixed', lens: 'sc', title: 'If each order costs money', html: R`
<p>The simple rule has a price that we have not paid. In the real world, each order needs a driver, a paper and a pallet. Now each order costs <b>6 euros more</b>, no matter how large it is. The equation changes only a little:</p>
$$V_n(x) = \min\Big\{\underbrace{G_n(x)}_{\text{do nothing}},\ \ \underbrace{6 + \min_{y &gt; x} G_n(y)}_{\text{order}}\Big\} - 4x$$
<p>The rule changes a lot. Look at the empty shelf, $x = 0$, and say what you would do in the last week, before you read the first column:</p>
${tab(['Weeks left', '1', '2', '3', '4', '5'], [['Do nothing: $G_n(0)$', '<b>12.0</b>', '24.0', '32.5', '39.9', '47.4'], ['Order: $6 + G_n(S_n)$', '13.9', '<b>20.5</b>', '<b>27.9</b>', '<b>35.4</b>', '<b>42.9</b>'], ['Fill up to', '–', '2', '3', '3', '4']])}
<p>In the last week, you order <b>nothing</b>, although the shelf is empty! The order would cost 13.90, and the angry customers only 12. And the more weeks are left, the more you order at once, to save the next trip. Without a computer, nobody would find the numbers 2, 3, 3, 4. And everybody would find it strange that the shelf is empty at the end. It is a plan, not a mistake.</p>
<div data-run="1"></div>
<div data-ask="4"></div>` },
    { id: 'scarf', lens: 'math', title: 'Two numbers: (s, S)', html: R`
<p>Is there a simple rule behind these numbers, too? With a fixed cost, you do not order for one missing piece any more. You wait until it is worth the trip. The picture shows when this is. $S$ is the bottom of the valley. An order pays only if you win more than $K$ by going there. So walk up the left wall until you are $K$ above the bottom. This place is $s$.</p>
<div data-fig="shape"></div>
<p>At $s$ or below, the bottom of the valley is more than $K$ lower, so you order, up to $S$. Above $s$, the trip is not worth $K$, and you wait.</p>
<p>Move the cost of an order in the figure. If the trip is nearly free, the band is thin, and $s$ climbs almost up to $S$: you order every week, and one number is enough again. If the trip is expensive, the band is high, and you wait until it really hurts. So the base-stock rule of the last section is only a special case, with $K = 0$.</p>
<p>This is the (s, S) rule from S7 and T17. There we have only <b>assumed</b> it. Is it really the best of all rules, also of all the complicated ones? For years nobody could prove it, because our proof from above breaks. With the fixed cost, $V_n$ is no longer convex. It has a kink, so $G_{n+1}$ can have small bumps. What if there is a second valley, behind a hill?</p>
<p>In 1960, Herbert Scarf found the right word. The curves are not convex, but [[K-convex::A curve that may have bumps, but none of them higher than the fixed cost K. It is enough to make (s, S) rules optimal]]: they may have bumps, but no bump is higher than $K$. {{igh}} And a hill lower than $K$ never makes you change the rule: to cross it, you would have to pay $K$ and win less. He showed that this property survives each step backwards, as convexity did. So (s, S) is optimal in every week. Iglehart then showed the same for the problem without an end.</p>
<div data-ask="5"></div>` },
    { id: 'drill2', lens: 'sc', title: 'Practice: rules', html: '<div data-drills="5-9"></div>' },
    { id: 'forever', lens: 'math', title: 'A shop has no last week', html: R`
<p>"The problem without an end" is the one that you really have. The filter had a last week, but a normal product has none. Our whole method began at the end. Where do you begin, if there is no end?</p>
<p>First we need a finite number. The cost of all weeks for ever is infinite, for every rule, so you cannot compare rules by it. So we say: a euro next week counts a little less than a euro today. Multiply it with $\gamma = 0.99$, in two weeks with $\gamma^2$, and so on. This is the [[discount factor::The value today of one euro that comes one step later, for example 0.99]]. You know it from the interest of T2. A cost of $c$ in every week has the value</p>
$$c + \gamma c + \gamma^2 c + \dots = \frac{c}{1 - \gamma}$$
<p>With $\gamma = 0.99$: 100 weekly costs. (An honest rate of 10% a year would give $\gamma = 0.998$ for a week. We take 0.99, because the numbers are nicer.)</p>
<p>Now something beautiful happens. Without an end, the future looks the same from every week. Next Monday, there is again "for ever" ahead. So the value function has no number of weeks any more, and stands on <b>both</b> sides:</p>
$$\boxed{\ V(x) = \min_a \big\{ c(x, a) + \gamma\, E[V(x')] \big\}\ }$$
<p>You have seen this in T17, when the time to a breakdown stood on both sides. There the unknown was one number or two, and you solved for it. Here it is a whole table, and there is a "min" in the way. How do you solve something like this?</p>
<div data-ask="6"></div>` },
    { id: 'rounds', lens: 'tech', title: 'Just begin somewhere', html: R`
<p>Try the most childish idea. Take any table, for example all zeros. Put it into the right side, and calculate the left side. Take the result, put it in again, and go on like this. This is [[value iteration::Put a guess of the value function into the right side of Bellman's equation, and take the result as the next guess, until nothing changes]].</p>
<p>It is not as childish as it looks, and it is nothing new. "All zeros" means: the world ends today. After one round, you have the best cost if one week is left. After ten rounds: if ten weeks are left. So we are back at the filter, only with a last week that moves further and further away. With $\gamma^n$, the far future becomes unimportant, and the numbers come to rest.</p>
<p>Our example is the shelf of T17: 1.5 sales a week, an order costs 30, a left-over piece 1.50, a missing one 25. Move the slider, and look at two different things, the number and the color of the points:</p>
<div data-fig="rounds"></div>
<p>The <b>rule</b> is right after only <b>6 rounds</b>, and stays there: order at 1, fill up to 9. The <b>value</b> needs more than 1,600 rounds until it is exact to a millionth. In practice you want the rule. So you can stop long before the numbers are perfect.</p>
<div data-run="2"></div>
<div data-ask="7"></div>` },
    { id: 'squeeze', lens: 'math', title: 'Why it cannot fail', html: R`
<p>It came to rest in this example, from this start. Can we trust it always? Perhaps another start leads to another table. Call one round $T$: it takes a table $V$ and gives a new table $TV$. Claim: whatever two tables $V$ and $W$ you begin with, one round brings them <b>nearer together</b>, by the factor $\gamma$.</p>
<p>Let $d$ be the largest difference between $V$ and $W$ in any state. Take a state $x$, and the action $a$ that is best for $W$. Use the same action for $V$. It is perhaps not the best one for $V$, so</p>
$$\begin{aligned} TV(x) &\le c(x, a) + \gamma\, E[V(x')] \\ &\le c(x, a) + \gamma\, E[W(x') + d] = TW(x) + \gamma d \end{aligned}$$
<p>Now change the roles of $V$ and $W$, and you get $TW(x) \le TV(x) + \gamma d$. Together:</p>
$$\max_x |TV(x) - TW(x)| \;\le\; \gamma \cdot \max_x |V(x) - W(x)| \qquad \blacksquare$$
<p>Such a $T$ is called a contraction. You have seen the same movement in T17, where the largest and the smallest number of a column were squeezed together. It follows at once: there is only <b>one</b> solution (two solutions would have to come nearer to each other, but $T$ does not move them). And you reach it from every start, with an error that falls like $\gamma^n$.</p>
<p>The proof also tells you the price. If $\gamma$ is near 1, the method is slow. For an error 1,000 times smaller, you need $\frac{\ln 1000}{-\ln 0.99} = 687$ rounds, and with $\gamma = 0.998$ even 3,451. So a patient company needs a patient computer, or a better idea.</p>
<div data-ask="8"></div>` },
    { id: 'drill3', lens: 'math', title: 'Practice: for ever', html: '<div data-drills="10-14"></div>' },
    { id: 'howard', lens: 'tech', title: 'Six rounds in place of 1,600', html: R`
<p>The better idea hides in the last figure. The rule was right after 6 rounds, and then we have polished numbers for 1,600. So in 1960, Ronald Howard proposed to improve <b>rules</b>, not numbers. Take any rule, even a silly one. Then:</p>
<ol><li><b>Judge it.</b> What does it cost for ever, from each state? With a fixed rule, there is no "min" any more. The equation $V = c + \gamma P V$ is an ordinary system of linear equations (T13), with the table $P$ of T17. Solve it at once.</li>
<li><b>Improve it.</b> In each state, ask: "If I do something else <b>today</b>, and follow the old rule from tomorrow on, is it cheaper?" If yes, change the rule there.</li></ol>
<p>Repeat until nothing changes. This is [[policy iteration::Calculate the cost of a rule exactly, improve it in every state, and repeat until no state can be improved]].</p>
<p>Start with "never order, only a little at zero", which costs 4,179 for ever. The next rounds give 3,554, 1,775, 1,635, 1,338 and <b>1,302</b>, and then nothing changes any more. So after <b>six rounds</b> the result is exact, not almost exact.</p>
<p>Why does it end, and why at the best rule? Each round gives a rule that is better than the last one, or the same. (If an action is better today, it is better every time you come to this state.) There are only finitely many rules, and none of them comes twice. It is the proof of k-means in K7. But there, the end could be a bad one. Here it cannot. When no single change in one state helps any more, the equation of Bellman holds. And we have just proved that it has only one solution. So the rule is the best one of all.</p>
<div data-run="3"></div>
<div data-ask="9"></div>` },
    { id: 'average', lens: 'math', title: 'Two methods, one answer', html: R`
<p>Now compare with what we already knew. In T17 you tried 105 rules (s, S), and (1, 9) was the best one, with 12.84 euros a week. Now you have searched among <b>all</b> rules, also strange ones like "order at 0, 3 and 7, but not at 5". With 21 stock levels, there are more than $10^{19}$. The best one is (1, 9) again. Scarf was right.</p>
<p>And the numbers? They do not seem to fit. 1,302 for ever, with $\gamma = 0.99$, is $1{,}302 \cdot 0.01 = 13.02$ per week. This is a little more than 12.84, because the shelf was empty at the beginning, and the first weeks count most. The nearer $\gamma$ is to 1, the less the beginning matters: with 0.998 it is 12.88. In the limit, you get the average cost of T17. For daily work in a warehouse, the average cost is the better goal. Discounting is important if you decide about years.</p>
<p>So you have two tools for one problem. With a simple form of the rule, try all of them with T17. Without a known form, use Bellman.</p>
<div data-ask="10"></div>` },
    { id: 'wear', lens: 'sc', title: 'When do you repair what still works?', html: R`
<p>Here is a problem where you do not know the form. A machine wears out in small steps. A sensor shows the wear from 0 (new) to 9. Each day it rises by 1 with 30%. The chance to break grows with the square: 0.2% at 0, 1.8% at 2, 6.6% at 4, 33% at 9. A broken day costs 1,000 euros, and the repair takes 1.7 days on average. A planned service costs 400 and one day. After both, the machine is new. (Invented numbers.)</p>
<p>In T17 the machine had three states, and we compared two plans. Now in each of the 10 states, you choose: run on, or stop for a service. This makes $2^{10} = 1{,}024$ rules. Bellman finds the best one, and it has a simple form again. It is a [[control limit::A rule with one number: act as soon as the state reaches this level]]: <b>service as soon as the wear is 3.</b> At wear 3, the machine breaks with about 4% a day. It still works well, and you stop it.</p>
<div data-fig="wear"></div>
<p>"Never before it breaks" costs 80 euros a day, and the limit 3 costs 47. But too much care is also expensive, because a service at wear 1 costs 94, more than no care at all. Move the prices. If a breakdown is not much worse than a service, wait longer.</p>
<p>This is what companies call condition-based maintenance. The sensor alone earns nothing, but the rule behind it does. And most dashboards show the number, but not the limit.</p>
<div data-run="4"></div>
<div data-ask="11"></div>` },
    { id: 'drill4', lens: 'sc', title: 'Practice: better rules', html: '<div data-drills="15-18"></div>' },
    { id: 'jackets', lens: 'sc', title: 'Ten jackets, forty days', html: R`
<p>Until now we have saved money, but the same equation can earn it. Ten winter jackets are left, and the season ends in 40 days. After that they are worthless, and new ones cannot be ordered. Each morning you may set one of four prices. The lower the price, the better the chance to sell one today:</p>
${tab(['Price', '100', '80', '60', '40'], [['Chance to sell one today', '12%', '20%', '30%', '42%']])}
<p>If you have only one day, take the price with the best product, so compare $80 \cdot 0.20 = 16$ with $60 \cdot 0.30 = \mathbf{18}$. But with many days, a jacket that you do <b>not</b> sell today can still be sold tomorrow. So "not sold" is not zero any more, because it has a value. With $n$ days and $k$ jackets:</p>
$$V_n(k) = \max_p \Big\{ q(p)\,\big[p + V_{n-1}(k-1)\big] + \big(1 - q(p)\big)\,V_{n-1}(k) \Big\}$$
<p>Before you look at the map: in which corner should the price be highest, and in which one lowest?</p>
<div data-fig="jackets"></div>
<p>The map shows two rules that every seller knows by feeling. With many jackets and few days, go down with the price. With few jackets and much time, stay high. Guillermo Gallego and Garrett van Ryzin have proved this in general in 1994. {{gvr}}</p>
<p>How much does it bring? The best <b>fixed</b> price is 80, and it brings 614 euros. The changing price brings <b>636</b>, only 4% more. The same paper has shown that this gap becomes small if you sell many pieces. So think first about the right price, and then about changing it.</p>
<div data-run="5"></div>
<div data-ask="12"></div>` },
    { id: 'worth', lens: 'math', title: 'What is the seventh jacket worth?', html: R`
<p>The map tells you what to do. But why is 80 right today and 60 next week? To see it, put the equation in another order. The part $V_{n-1}(k)$ does not depend on the price, so</p>
$$V_n(k) = V_{n-1}(k) + \max_p\, q(p)\,\Big(p - \underbrace{\big[V_{n-1}(k) - V_{n-1}(k-1)\big]}_{\Delta}\Big)$$
<p>$\Delta$ is the value of <b>one more</b> jacket in the storeroom. If you sell one today, you lose this future. So it is a cost, although nobody writes a bill for it. Economists call it an [[opportunity cost::What you lose because you can no longer use something in another way]]. The best price today is the one that earns most <b>above</b> $\Delta$.</p>
<p>Check it with the last day. There is no tomorrow, so $\Delta = 0$, and you take the price with the largest $q \cdot p$, 60 euros, as above. And if a jacket is worth 99 tomorrow, today's price must be 100 at least, or you give away money. So the whole map of prices follows from this one number.</p>
${tab(['Jacket number', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10'], [['$\\Delta$ with 40 days left', '99', '97', '90', '79', '66', '55', '48', '41', '34', '27']])}
<p>The first one is worth 99 euros: it will be sold for 100 almost for sure. The tenth is worth only 27, because it is probably still there at the end. You have seen such a number before: it is the shadow price of R3, now for a stock that shrinks from day to day. Airlines and hotels compare each request with such a number.</p>
<div data-ask="13"></div>` },
    { id: 'offer', lens: 'sc', title: 'Say no to a customer', html: R`
<p>Now use the row of numbers. Forty days before the end, a company calls: "We take <b>four</b> jackets, today, for 45 euros each." Your price is 80. Is this an insult or a good deal? Decide with the table, and not with your pride.</p>
<p>You would give away the jackets number 10, 9, 8 and 7. They are worth $27 + 34 + 41 + 48 = 150$ euros, and the company pays 180. So <b>accept!</b></p>
<p>"Then we take all ten, for 45 each." It is the same price, so is it the same answer? Now you would also give away the first ones. All ten are worth 636, and they pay 450, so the answer is <b>no.</b> What about five or six jackets? The table answers at once. Five cost you 205 and bring 225, while six cost 271 and bring 270. So sell at most five.</p>
<p>The same thinking works for the last space on a ship, for hotel rooms, and for the last hours of a busy workshop. A request must pay more than what the capacity is worth <b>today</b>. The number is high when time is long and capacity is small, and it falls to zero at the end. A fixed rule such as "never below 60 euros" is wrong on most days.</p>
<div data-run="6"></div>
<div data-ask="14"></div>` },
    { id: 'drill5', lens: 'sc', title: 'Practice: prices and offers', html: '<div data-drills="19-23"></div>' },
    { id: 'curse', lens: 'tech', title: 'Too many rows', html: R`
<p>The method looks as if it could solve everything. So where is the catch? Until now the state was one number. Now suppose that the delivery takes three weeks. Then the state must contain the stock, and what arrives next week and the week after (T17). With 15 levels for each, this makes $15^3 = 3{,}375$ rows, which is fine.</p>
<p>But what if two products share a truck? Then the state holds both, and there are $3{,}375^2 = 11$ million rows. With ten products there are $10^{35}$, and this is more than any computer in the world can store. Bellman himself called it the [[curse of dimensionality::Each additional number in the state multiplies the number of states, until no computer can hold the table]].</p>
${tab(['Problem', 'States'], [['One product, delivery at once', '15'], ['Delivery in 3 weeks', '3,375'], ['Two such products', '11 million'], ['Ten such products', '$1.9 \\cdot 10^{35}$']])}
<p>Ten products are not a large shop. So for nearly every real company, the exact table does not exist. What do people do? Some <b>cut the problem into pieces</b>: one product at a time, and a price for what they share (R13). Some <b>use a simple rule</b> with one or two numbers, and find the best numbers by simulation (R9). And some <b>guess the value function</b> with a formula or a neural network, and learn it from many simulated weeks.</p>
<p>The first two are used every day in companies. The third one is in the news. In the next two sections, we look at the second and at the third one.</p>
<div data-ask="15"></div>` },
    { id: 'pipeline', lens: 'sc', title: 'How good is a simple rule?', html: R`
<p>What do you lose with a simple rule? In a large problem, nobody can tell you. So test it where you still can. Take our shelf, but without a fixed cost, and with a delivery time of 2 weeks. Customers do not wait. The state is a pair: stock now, and what arrives next week. Bellman gives the best order for each pair. The simple rule says: fill up <b>stock + everything on its way</b> to 7. Compare the two tables, and guess how much the difference costs:</p>
<div data-fig="pipeline"></div>
<p>The perfect rule is more careful: it never orders more than 3 at once, because a large order cannot be corrected for two weeks. But look at the costs: 6.28 euros a week against <b>6.38</b>. The simple rule is only 1.7% more expensive! With a longer delivery time and cheaper lost sales, the gap grows: 8% with 4 weeks and 8 euros for a missing piece.</p>
<p>So a simple rule with well chosen numbers is often almost perfect, and everybody can understand it. The exact solution of the small problem has not been useless. Without it, we would not <b>know</b> that the simple rule is good.</p>
<div data-run="7"></div>
<div data-ask="16"></div>` },
    { id: 'learn', lens: 'tech', title: 'Learning from mistakes', html: R`
<p>Now comes the third way. What if you do not even know the chances? Then you cannot calculate $E[V(x')]$, but you can <b>try</b>. Keep a table $Q(x, y)$: "with $x$ on the shelf, fill up to $y$. What does this cost, now and later?" After each week, you have seen one real cost $c$ and one new state $x'$. Move the old number a little towards the new experience:</p>
$$Q(x, y) \;\leftarrow\; Q(x, y) + \alpha\,\Big[c + \gamma \min_{y'} Q(x', y') - Q(x, y)\Big]$$
<p>It looks like the exponential smoothing of S6, and it is. The bracket is the surprise: what you have seen, minus what you had expected. And in the middle stands the "min" of Bellman. In most weeks, do what looks best. In one of ten weeks, try something else, or you will never find anything better. This is [[Q-learning::Learn the value of each action in each state only from experience, without knowing the chances]], the simplest form of [[reinforcement learning::A program tries actions, sees rewards or costs, and slowly learns which action is good in which state]].</p>
<p>How many years of experience does it need for a shelf with one product? Write down a number.</p>
<div data-fig="learn"></div>
<p>It works, but look at the axis. After one year, the rule costs three times as much as the best one, and after 10 years, it is not bad. For the really best rule, it needs <b>100,000 years</b> of experience. Policy iteration needed six rounds, because it <b>knew</b> the chances.</p>
<p>So nobody lets it learn in a real shop. It learns in a simulation, and there you know the chances anyway. Where is it useful, then? Where the state is so large that no table works. In 2022, Gijsbrechts and his colleagues tested deep networks with three hard inventory problems. After a lot of tuning, they were about as good as the best known rules made by people. {{gjb}} That is remarkable, and also sobering.</p>
<div data-run="8"></div>
<div data-ask="17"></div>` },
    { id: 'drill6', lens: 'tech', title: 'Practice: large problems', html: '<div data-drills="24-27"></div>' },
    { id: 'shop', lens: 'data', title: '164 real products', html: R`
<p>All costs in this lesson were calculated in a world whose chances we knew. Now we go into the real one. Back to the British online shop of K6. {{rt2}} We take the 164 products that were sold from the beginning, 0.5 to 8 pieces a week in the first year. Each Monday the shop may order. An order costs 5 pounds, a left-over piece 2.5% of its price per week, a missing piece 40% of its price. (The sales are real, the costs are our assumption.)</p>
<p>Two rules for each product:</p>
<ul><li><b>Rule of thumb.</b> The order quantity of S5, and a safety stock of 1.65 standard deviations (S7).</li>
<li><b>Bellman.</b> Take the 52 weeks as they are: "0 pieces in 9 weeks, 1 piece in 14 weeks, …". These are the chances. No bell, no Poisson. Then policy iteration.</li></ul>
<p>First test both on the year with which they were calculated:</p>
${tab(['', 'Rule of thumb', 'Bellman'], [['First year', '19,179 pounds', '<b>16,470 pounds</b>']])}
<p><b>14% cheaper.</b> Put this on a slide, and everybody will want it. But you have learned in K2 what this number is worth: both rules have already seen the exam. And Bellman has studied every single week of it, while the rule of thumb has only looked at two numbers. Who will be hurt more when the questions change?</p>
<div data-ask="18"></div>` },
    { id: 'nextyear', lens: 'data', title: 'And then comes the next year', html: R`
<p>Open the second year. The same rules, new weeks:</p>
<div data-fig="year"></div>
<p>The advantage has fallen from 14% to <b>3%</b>, and both rules cost much more than before. What has happened? The shop has grown. These products sold twice as many pieces as in the first year, and 29% of them more than doubled. So the perfect rule was perfect <b>for last year</b>.</p>
<p>Can we repair it? Calculate the rule again every 13 weeks, with the last 52 weeks: 28,021, that is 5% below the rule of thumb. And now a dream: if somebody had told us the chances of the second year in advance, 22,686.</p>
<p>Look at the distances. From the rule of thumb to the best rule it is <b>755 pounds</b>, and from there to the best rule with the right chances it is <b>6,071 pounds</b>. So the knowledge of the future is worth eight times as much as the perfect rule.</p>
<p class="key">Dynamic programming finds the best answer to the question that you ask. If you ask about last year, you get the best answer for last year.</p>
<p>This is no argument against Bellman. It is an argument for doing both: a good forecast <b>and</b> a good rule, connected with each other. How to do it is the topic of R12 and of the project.</p>
<div data-run="9"></div>
<div data-ask="19"></div>` },
    { id: 'when', lens: 'sc', title: 'When do you need it?', html: R`
<p>You now have a strong and expensive tool. The most common mistake with it is to use it where a simple one is enough. So look first at your problem: how many decisions, is anything random, and how large is the state?</p>
${tab(['Situation', 'What to use'], [['One decision, then it is over', 'Newsvendor (S8). No Bellman needed'], ['Many steps, nothing is random', 'A linear or integer model (R1, R4), or shortest path (R5)'], ['Many steps, random, a small state', '<b>Dynamic programming</b>: exact, and fast'], ['The form of the best rule is known', 'Search its one or two numbers with T17 or R9'], ['Many steps, random, a large state', 'A simple rule, tested by simulation. Look at the exact solution of a small copy']])}
<p>And even if you never program it for a real warehouse, the way of thinking stays. Ask in each decision: <b>"What is the state? What is it worth to be in the next one?"</b> A piece on the shelf, a free door, or a customer who is awake has a value for tomorrow. Good managers feel this value, and now you can calculate it.</p>
<div data-ask="20"></div>` },
    { id: 'post', lens: 'sc', title: 'Three letters', html: R`
<p>Three letters. In each of them, a rule stands against the value of the next state.</p>
<p>The purchasing manager is angry: "Your program orders nothing for the old filter, although the shelf is empty and there is still one week to go. We have a service level of 95% in this company!"</p>
<div data-essay="0"></div>
<p>A software company writes: "Our artificial intelligence with deep reinforcement learning reduces your inventory costs by 14%. We have tested it with your own data of last year."</p>
<div data-essay="1"></div>
<p>The sales team has a rule: "No discount before the last week, because it ruins the price." You have ten jackets and 40 days. Explain what this rule costs, and in which sense it could still be right.</p>
<div data-essay="2"></div>` },
    { id: 'drill7', lens: 'data', title: 'Practice: judge a rule', html: '<div data-drills="28-31"></div>' }],
  mine: [[R`Explain it`, R`Explain why it is easier to plan four weeks from the end than from the beginning. Use a trip on which you must be at the airport at a fixed time.`], [R`Use it`, R`Choose a thing that loses its value on a certain day, such as a ticket or fresh food. What is it worth today, and what tomorrow? For which offer would you say yes now?`], [R`Doubt it`, R`A rule was 14% cheaper in the year with which it was calculated. What do you expect in the next year, and which two things would you test before you change the ordering of a whole company?`]],
  asks: [
    { q: 'In the last week, 2 pieces are already on the shelf. What do you do?', opts: [['Nothing', 'The best level is 1, and there is more than this already.'], ['Fill up to 3', 'Each additional piece makes it worse.'], ['Order one, to be safe', 'It would be worthless in a week.']] },
    { q: 'Why is it better to fill up to 2 if two weeks are left, but only to 1 in the last week?', opts: [['What is left over can still be sold next week', 'So a left-over piece is no longer lost.'], ['Because more customers come in the week before the last', 'The demand is the same in all weeks.'], ['Because the pieces are cheaper earlier', 'They always cost 4.']] },
    { q: 'The best way from A to D goes over B and C. What do you know for sure?', opts: [['B – C – D is the best way from B to D', 'Otherwise you could improve the whole way.'], ['A – B is the shortest road from A', 'Perhaps another road is shorter, but leads to a bad place.'], ['C is the nearest town to D', 'Not necessarily.']] },
    { q: 'The best level for this week is S = 6. There are 8 pieces. What does the rule say?', opts: [['Do nothing', 'You are on the right side of the valley. More makes it worse, and you cannot send pieces back.'], ['Send 2 back', 'This is not among the actions here.'], ['Order 6', 'Fill up to 6, not order 6.']] },
    { q: 'An order costs 6 euros. Going from 2 pieces to the best level saves 5 euros in the future. Do you order?', opts: [['No', 'The trip costs more than it brings.'], ['Yes, 5 euros are 5 euros', 'But they cost 6.'], ['Yes, because 2 is below the best level', 'With a fixed cost, this is not enough.']] },
    { q: 'What happens to s if the fixed cost K rises?', opts: [['s falls: you wait longer', 'The distance to the bottom must be larger before a trip pays.'], ['s rises', 'Then you would order more often, although orders are more expensive.'], ['s stays, only S changes', 'Both change.']] },
    { q: 'γ = 0.95 per month. What are 200 euros in every month worth for ever, beginning today?', opts: [['4,000 euros', '200 / 0.05.'], ['Infinitely much', 'Only with γ = 1.'], ['190 euros', 'This is only one payment, one month later.']] },
    { q: 'What does the table contain after 10 rounds, if you began with zeros?', opts: [['The best cost if the world ends in 10 weeks', 'Each round adds one week.'], ['The best cost for ever', 'It comes nearer to it.'], ['The cost of the first rule', 'In each round, the best action was chosen again.']] },
    { q: 'What does the proof say about the start of value iteration?', opts: [['It does not matter. Every start leads to the same table', 'The distance to the solution shrinks in every round.'], ['You must start with zeros', 'Zeros are only convenient.'], ['A bad start leads to a bad rule', 'It only takes some more rounds.']] },
    { q: 'What is the difference between both methods?', opts: [['Value iteration improves numbers, policy iteration improves rules', 'And each rule is judged exactly, with a linear system.'], ['Policy iteration only finds a good rule, not the best one', 'It ends only at the best one.'], ['Value iteration needs no chances', 'Both need them.']] },
    { q: 'With γ = 0.99, the shelf costs 1,302 for ever. Why is 13.02 not the same as the average cost 12.84?', opts: [['The first weeks count more, and the shelf was empty at the beginning', 'With γ near 1, the difference disappears.'], ['One of the two is wrong', 'They answer two slightly different questions.'], ['Because of rounding', 'The difference is much too large for this.']] },
    { q: 'A breakdown now costs the same as a service. What is the best limit?', opts: [['No limit: run until it breaks', 'Why should you stop a machine that still works?'], ['Service every day', 'This would only cost money.'], ['The limit stays at 3', 'It depends on the ratio of both prices.']] },
    { q: 'Only two days are left, and you still have 8 jackets. Which price?', opts: [['60', 'Almost certainly most of them stay anyway. So take the best price for one day.'], ['100', 'It is much too late to wait.'], ['Free, just to be rid of them', 'You can sell at most two.']] },
    { q: 'What is the value of one more jacket, one day before the end, if you still have 5?', opts: [['0', 'You sell at most one per day. The fifth will be left in any case.'], ['18 euros', 'This is what the first one is worth on the last day.'], ['60 euros', 'This is a price, not a value.']] },
    { q: 'A shipping company refuses a container for 700 euros, although there is still space. Can this be right?', opts: [['Yes, if the space will probably be sold for more', 'The value of the last places is above 700 today.'], ['No, empty space earns nothing', 'It is not empty yet. The ship has not left.'], ['Yes, but only on the last day', 'On the last day, 700 is better than nothing.']] },
    { q: 'A state has 4 numbers with 20 possible values each. How many rows has the table?', opts: [['160,000', '20⁴.'], ['80', 'You added. But each combination is a state of its own.'], ['24', 'No.']] },
    { q: 'Why was it useful to solve the small problem exactly?', opts: [['Now we know how far the simple rule is from the best one', 'Without the exact solution, you cannot know it.'], ['Because the shop must use the exact rule', 'It would save 1.7%, and nobody would understand it.'], ['It was not useful', 'It is the yardstick for all simple rules.']] },
    { q: 'What does Q-learning not need?', opts: [['The chances of the demand', 'It learns from what happens.'], ['A definition of the state', 'Without a state, there is no table.'], ['Many trials', 'It needs a lot of them.']] },
    { q: 'Bellman was 14% cheaper in the first year. What is wrong with this number?', opts: [['The rule was calculated with the same 52 weeks', 'It has seen the exam (K2).'], ['The costs are assumptions, so nothing can be said', 'Both rules had the same assumptions.'], ['164 products are too few', 'It is not a matter of the number.']] },
    { q: 'Where should this shop invest first?', opts: [['In better forecasts of the demand', 'Up to 6,000 pounds, against 750 for the better rule.'], ['In an even more exact optimization', 'It is already exact, for the wrong year.'], ['In neither, both are useless', 'Both help, but not equally.']] },
    { q: 'You must decide about the order for a Christmas product. It comes only once. Do you need Bellman?', opts: [['No. One decision: newsvendor', 'There is no next state.'], ['Yes, because the demand is random', 'Random is not enough. There must be several steps.'], ['Yes, Bellman is always better', 'With one step, both are the same.']] }],
  essays: [
    { q: 'Answer the purchasing manager. Explain with numbers why the empty shelf is right here, and when his 95% would be right.', min: 60, answer: 'You are right that an empty shelf looks bad. But let us calculate this one week. An order costs 6 euros for the trip, and each filter 4 euros. If we order one, the week costs 13.90 on average. If we order nothing, some customers will be disappointed, and this costs us 12.00. After Sunday, the filter is worthless, so whatever is left is waste. The service level of 95% is a good rule for products that we will still sell next month. There, a left-over piece is not lost, and one order serves many weeks. At the end of a life, the rule must change: buy larger amounts some weeks earlier, and then let the shelf run empty. I would only ask one more question: are 12 euros for a disappointed customer really enough? If he also buys other things from us, the number is higher, and then the program will order.', points: ['Both alternatives with numbers: 12.00 against 13.90', 'Left-over pieces are worthless at the end', '95% is right for products with a future', 'You question the 12 euros'] },
    { q: 'Which questions do you ask the software company? Name at least three, and say which answer would convince you.', min: 60, answer: 'First: was the program trained with the same year with which it was tested? If yes, the 14% are worth little. In our own test, a perfect rule saved 14% on the year that it knew, and only 3% in the next year. I want to see a year that the program has never seen. Second: what are the 14% compared with? With our present rule, or with a rule of thumb that nobody has adjusted? A simple rule with well chosen numbers is often within 2 to 8% of the best one. Third: which costs did you assume for missing pieces and for orders? With other prices, the result can change. And fourth: what happens if the sales double, how often is it trained again, and who sees when it goes wrong? I would be convinced by a test in which half of our products, chosen by a coin, are ordered by the program for six months, and the other half as before.', points: ['Same year for training and test?', 'Compared with what?', 'Which cost assumptions?', 'A real test with a coin', 'What if the demand changes?'] },
    { q: 'What does the rule of the sales team cost? The best rule brings 636 euros. "100 until the last week, then 60" brings 519, "80, then 60 in the last week" 621.', min: 60, answer: 'It depends on the first price. If we ask 100 euros until the last week and then 60, we earn 519 euros on average. The best rule brings 636, so the team loses 117 euros, almost a fifth. At 100 euros, too few jackets are sold in the first 33 days, and in one week we can sell at most seven. But if we begin with 80 and go down to 60 in the last week, we earn 621, almost the maximum. So the rule itself is not the problem. The wrong first price is. In one sense the team can be right: our calculation assumes that customers do not wait. If they learn that we always go down with the price, some of them will wait for it, and the sales at the high price fall. This is not in the model. So a simple promise, "80, and a sale in the last week", costs only 15 euros, and customers can understand it.', points: ['Both numbers: 117 and 15 euros', 'The reason: too few sales at 100, and little time at the end', 'Customers who learn to wait are missing in the model', 'A simple rule can be the better choice'] }],
  runs: [
    { task: 'Backwards through the weeks. Calculate the cost G for each level y, and the value V for each stock x. No fixed cost yet.', start: IMP + R`chance = [0.3, 0.4, 0.3]                              # 0, 1 or 2 customers
top = 4
V = np.zeros(top + 1)                                 # after the last week, everything is worthless
levels = []
for left in range(1, 5):                              # weeks that are left
    G = np.zeros(top + 1)
    for y in range(top + 1):                          # level after ordering
        G[y] = 4 * y
        for d, p in enumerate(chance):
            rest = max(0, y - d)
            G[y] += p * (1 * rest + 12 * max(0, d - y) +       )       # this week, and all weeks after it
    best = [x + int(G[x:].argmin()) for x in range(top + 1)]              # you can only go up
    V = np.array([          for x in range(top + 1)])          # what is there, you need not buy
    levels.append(best[0])
    print(f"{left} left: G {G.round(2)}  fill up to {best[0]}   V {V.round(2)}")`, check: R`
assert levels == [1, 2, 2, 2] and abs(V[0] - 23.23) < 1e-6, "The future is the table V of the week after it, at the stock that is left"`, hint: '<code>V[rest]</code> and <code>G[best[x]] - 4 * x</code>', answer: IMP + R`chance = [0.3, 0.4, 0.3]                              # 0, 1 or 2 customers
top = 4
V = np.zeros(top + 1)                                 # after the last week, everything is worthless
levels = []
for left in range(1, 5):                              # weeks that are left
    G = np.zeros(top + 1)
    for y in range(top + 1):                          # level after ordering
        G[y] = 4 * y
        for d, p in enumerate(chance):
            rest = max(0, y - d)
            G[y] += p * (1 * rest + 12 * max(0, d - y) + V[rest])       # this week, and all weeks after it
    best = [x + int(G[x:].argmin()) for x in range(top + 1)]              # you can only go up
    V = np.array([G[best[x]] - 4 * x for x in range(top + 1)])          # what is there, you need not buy
    levels.append(best[0])
    print(f"{left} left: G {G.round(2)}  fill up to {best[0]}   V {V.round(2)}")`, done: '20 small calculations for each week. The same loop would do a year with 52 weeks, and the program would not become longer.' },
    { task: 'Now each order costs 6 euros more. Find for each number of weeks: at which stock do you order (s), and up to which level (S)?', start: IMP + R`chance, top, K = [0.3, 0.4, 0.3], 8, 6
V = np.zeros(top + 1)
found = {}
for left in range(1, 9):
    G = np.array([4 * y + sum(p * (max(0, y - d) + 12 * max(0, d - y) + V[max(0, y - d)]) for d, p in enumerate(chance)) for y in range(top + 1)])
    new, orders = np.zeros(top + 1), []
    for x in range(top + 1):
        nothing = G[x]
        order =           if x < top else np.inf
        new[x] =           - 4 * x
        if order < nothing:
            orders.append(x)
    V = new
    found[left] = (max(orders), int(G.argmin())) if orders else None
    print(f"{left} weeks left:", "never order" if not orders else f"order at {max(orders)} or less, up to {G.argmin()}", f"  cost from an empty shelf {V[0]:.2f}")`, check: R`
assert found[1] is None and found[2] == (0, 2) and found[5] == (0, 4), "Doing nothing costs G[x]. Ordering costs K and then the best level above x"`, hint: '<code>K + G[x + 1:].min()</code>, and the smaller one of both', answer: IMP + R`chance, top, K = [0.3, 0.4, 0.3], 8, 6
V = np.zeros(top + 1)
found = {}
for left in range(1, 9):
    G = np.array([4 * y + sum(p * (max(0, y - d) + 12 * max(0, d - y) + V[max(0, y - d)]) for d, p in enumerate(chance)) for y in range(top + 1)])
    new, orders = np.zeros(top + 1), []
    for x in range(top + 1):
        nothing = G[x]
        order = K + G[x + 1:].min() if x < top else np.inf
        new[x] = min(nothing, order) - 4 * x
        if order < nothing:
            orders.append(x)
    V = new
    found[left] = (max(orders), int(G.argmin())) if orders else None
    print(f"{left} weeks left:", "never order" if not orders else f"order at {max(orders)} or less, up to {G.argmin()}", f"  cost from an empty shelf {V[0]:.2f}")`, done: 'Change K to 1 and to 20. The larger K is, the earlier the shop stops ordering, and the more it takes at once.' },
    { task: 'No last week any more. Value iteration for the shelf of T17, with a discount of 0.99. When is the rule right, and when are the numbers right?', start: IMP + R`from math import exp, factorial

p = np.array([exp(-1.5) * 1.5 ** k / factorial(k) for k in range(30)])
d, x, K, g = np.arange(30), np.arange(21), 30, 0.99
L = np.array([p @ (1.5 * np.maximum(0, y - d) + 25 * np.maximum(0, d - y)) for y in x])       # cost of a week at level y
P = np.zeros((21, 21))
for y in x:
    np.add.at(P[y], np.maximum(0, y - d), p)                                                  # where are we on Sunday?

V, rule, changed = np.zeros(21), None, 0
for n in range(1, 5000):
    G =       
    level = np.array([k + (G[k:] + K * (x[k:] > k)).argmin() for k in x])
    new = G[level] + K * (level > x)
    if rule is None or (level != rule).any():
        changed, rule = n, level
        print(f"round {n:4d}: order at {x[level > x].max()} or less, up to {level[0]}")
    gap =           
    V = new
    if gap < 1e-6:
        break
print(f"the rule was right after {changed} rounds, the numbers after {n}")
print(f"V(0) = {V[0]:.2f}, per week {V[0] * (1 - g):.2f}")`, check: R`
assert changed == 6 and 1500 < n < 1800 and abs(V[0] - 1301.75) < .01, "This week, plus the discounted mean of the old table"`, hint: '<code>L + g * P @ V</code> and <code>np.abs(new - V).max()</code>', answer: IMP + R`from math import exp, factorial

p = np.array([exp(-1.5) * 1.5 ** k / factorial(k) for k in range(30)])
d, x, K, g = np.arange(30), np.arange(21), 30, 0.99
L = np.array([p @ (1.5 * np.maximum(0, y - d) + 25 * np.maximum(0, d - y)) for y in x])       # cost of a week at level y
P = np.zeros((21, 21))
for y in x:
    np.add.at(P[y], np.maximum(0, y - d), p)                                                  # where are we on Sunday?

V, rule, changed = np.zeros(21), None, 0
for n in range(1, 5000):
    G = L + g * P @ V
    level = np.array([k + (G[k:] + K * (x[k:] > k)).argmin() for k in x])
    new = G[level] + K * (level > x)
    if rule is None or (level != rule).any():
        changed, rule = n, level
        print(f"round {n:4d}: order at {x[level > x].max()} or less, up to {level[0]}")
    gap = np.abs(new - V).max()
    V = new
    if gap < 1e-6:
        break
print(f"the rule was right after {changed} rounds, the numbers after {n}")
print(f"V(0) = {V[0]:.2f}, per week {V[0] * (1 - g):.2f}")`, done: 'If you only want to know what to do on Monday, 6 rounds are enough. The other 1,600 only polish the decimals.' },
    { files: 1, task: 'Policy iteration. Judge a rule with one linear system, then improve it in every state. Begin with a silly rule: order one piece if the shelf is empty.', start: IMP + R`from policy import table
from math import exp, factorial

p = np.array([exp(-1.5) * 1.5 ** k / factorial(k) for k in range(30)])
L, P = table(p, keep=1.5, missing=25, top=20)
x, K, g = np.arange(21), 30, 0.99

level = x.copy()
level[0] = 1
costs = []
while True:
    V = np.linalg.solve(            , L[level] + K * (level > x))      # judge
    costs.append(V[0])
    print(f"cost {V[0]:8.2f}   fill up to {level[:12].tolist()} ...")
    G = L + g * P @ V
    better = np.array([k +                   for k in x])            # improve
    if (better == level).all():
        break
    level = better
print(len(costs), "rules were judged")`, check: R`
assert len(costs) == 6 and abs(costs[-1] - 1301.75) < .01, "V = c + g P V, so (I - g P) V = c. Then the best level from k upwards, with K if you order"`, hint: '<code>np.eye(21) - g * P[level]</code>, and <code>(G[k:] + K * (x[k:] &gt; k)).argmin()</code>', answer: IMP + R`from policy import table
from math import exp, factorial

p = np.array([exp(-1.5) * 1.5 ** k / factorial(k) for k in range(30)])
L, P = table(p, keep=1.5, missing=25, top=20)
x, K, g = np.arange(21), 30, 0.99

level = x.copy()
level[0] = 1
costs = []
while True:
    V = np.linalg.solve(np.eye(21) - g * P[level], L[level] + K * (level > x))      # judge
    costs.append(V[0])
    print(f"cost {V[0]:8.2f}   fill up to {level[:12].tolist()} ...")
    G = L + g * P @ V
    better = np.array([k + (G[k:] + K * (x[k:] > k)).argmin() for k in x])            # improve
    if (better == level).all():
        break
    level = better
print(len(costs), "rules were judged")`, done: 'Look at the way: from much too little to much too much, and then to the point. Each rule is better than the one before, and the sixth one cannot be improved.' },
    { task: 'The machine with a sensor. In each state from 0 (new) to 9, choose: run on, or service. State 10 is "broken". Find the best rule by policy iteration, with the average of many years (γ = 0.9999).', start: IMP + R`wear = np.arange(10)
breaks = 0.002 + 0.004 * wear ** 2
RUN, STOP = np.zeros((11, 11)), np.zeros((11, 11))
for w in wear:
    RUN[w, 10] += breaks[w]
    RUN[w, min(9, w + 1)] += (1 - breaks[w]) * 0.3
    RUN[w, w] += (1 - breaks[w]) * 0.7
    STOP[w,       ] = 1                                     # after a service, the machine is new
RUN[10, 0], RUN[10, 10] = 0.6, 0.4                       # the repair takes some days
STOP[10] = RUN[10]
def solve(service, broken, g=0.9999):
    c_run, c_stop = np.zeros(11), np.full(11, float(service))
    c_run[10] = c_stop[10] = broken
    stop = np.zeros(11, bool)
    while True:
        P, c = np.where(stop[:, None], STOP, RUN), np.where(stop, c_stop, c_run)
        V = np.linalg.solve(np.eye(11) - g * P, c)
        new =                     
        if (new == stop).all():
            return stop[:10], V[0] * (1 - g)
        stop = new

limits = {}
for service, broken in ((400, 1000), (100, 1000), (900, 1000), (400, 5000)):
    stop, cost = solve(service, broken)
    limits[service, broken] = int(stop.argmax()) if stop.any() else None
    print(f"service {service}, broken day {broken}: service at wear {limits[service, broken]}, {cost:.1f} euros a day")`, check: R`
assert limits[400, 1000] == 3 and limits[900, 1000] > limits[100, 1000], "Stop if it is cheaper than running, now and later"`, hint: 'State 0 is new. Compare <code>c_stop + g * STOP @ V</code> with <code>c_run + g * RUN @ V</code>.', answer: IMP + R`wear = np.arange(10)
breaks = 0.002 + 0.004 * wear ** 2
RUN, STOP = np.zeros((11, 11)), np.zeros((11, 11))
for w in wear:
    RUN[w, 10] += breaks[w]
    RUN[w, min(9, w + 1)] += (1 - breaks[w]) * 0.3
    RUN[w, w] += (1 - breaks[w]) * 0.7
    STOP[w, 0] = 1                                     # after a service, the machine is new
RUN[10, 0], RUN[10, 10] = 0.6, 0.4                       # the repair takes some days
STOP[10] = RUN[10]
def solve(service, broken, g=0.9999):
    c_run, c_stop = np.zeros(11), np.full(11, float(service))
    c_run[10] = c_stop[10] = broken
    stop = np.zeros(11, bool)
    while True:
        P, c = np.where(stop[:, None], STOP, RUN), np.where(stop, c_stop, c_run)
        V = np.linalg.solve(np.eye(11) - g * P, c)
        new = c_stop + g * STOP @ V < c_run + g * RUN @ V - 1e-9
        if (new == stop).all():
            return stop[:10], V[0] * (1 - g)
        stop = new

limits = {}
for service, broken in ((400, 1000), (100, 1000), (900, 1000), (400, 5000)):
    stop, cost = solve(service, broken)
    limits[service, broken] = int(stop.argmax()) if stop.any() else None
    print(f"service {service}, broken day {broken}: service at wear {limits[service, broken]}, {cost:.1f} euros a day")`, done: 'We never told the program to look for a limit. In every case, the best of 1,024 rules has this simple form.' },
    { task: 'Ten jackets, 40 days, four prices. Fill the table from the last day to today, and compare with the best fixed price.', start: IMP + R`price, sell = np.array([100, 80, 60, 40]), np.array([0.12, 0.20, 0.30, 0.42])
days, pieces = 40, 10
V = np.zeros((days + 1, pieces + 1))
best = np.zeros((days + 1, pieces + 1), int)
for n in range(1, days + 1):
    for k in range(1, pieces + 1):
        value =                           # one number for each price
        best[n, k], V[n, k] = price[value.argmax()], value.max()
print(f"changing prices: {V[days, pieces]:.1f} euros")

fixed = {}
for i in range(4):
    W = np.zeros((days + 1, pieces + 1))
    for n in range(1, days + 1):
        for k in range(1, pieces + 1):
            W[n, k] = sell[i] * (price[i] + W[n - 1, k - 1]) + (1 - sell[i]) * W[n - 1, k]
    fixed[int(price[i])] = W[days, pieces]
print("fixed prices:   ", {p: round(float(v), 1) for p, v in fixed.items()})
print("days left   price for 1, 2, ... 10 pieces")
for n in (40, 30, 20, 10, 5, 1):
    print(f"{n:9d}  ", best[n, 1:].tolist())`, check: R`
assert abs(V[40, 10] - 636.05) < .01 and abs(fixed[80] - 614.1) < .1, "If you sell: the price and the table with one piece less. If not: the same pieces, one day less"`, hint: '<code>sell * (price + V[n - 1, k - 1]) + (1 - sell) * V[n - 1, k]</code>', answer: IMP + R`price, sell = np.array([100, 80, 60, 40]), np.array([0.12, 0.20, 0.30, 0.42])
days, pieces = 40, 10
V = np.zeros((days + 1, pieces + 1))
best = np.zeros((days + 1, pieces + 1), int)
for n in range(1, days + 1):
    for k in range(1, pieces + 1):
        value = sell * (price + V[n - 1, k - 1]) + (1 - sell) * V[n - 1, k]      # one number for each price
        best[n, k], V[n, k] = price[value.argmax()], value.max()
print(f"changing prices: {V[days, pieces]:.1f} euros")

fixed = {}
for i in range(4):
    W = np.zeros((days + 1, pieces + 1))
    for n in range(1, days + 1):
        for k in range(1, pieces + 1):
            W[n, k] = sell[i] * (price[i] + W[n - 1, k - 1]) + (1 - sell[i]) * W[n - 1, k]
    fixed[int(price[i])] = W[days, pieces]
print("fixed prices:   ", {p: round(float(v), 1) for p, v in fixed.items()})
print("days left   price for 1, 2, ... 10 pieces")
for n in (40, 30, 20, 10, 5, 1):
    print(f"{n:9d}  ", best[n, 1:].tolist())`, done: 'Read one row from left to right: more pieces, lower price. Read one column from below to above: more days, higher price.' },
    { task: 'The value of each jacket, and an answer for the company: it wants to buy m jackets today for 45 euros each. For which m do you say yes? And what if only 15 days are left?', start: IMP + R`price, sell = np.array([100, 80, 60, 40]), np.array([0.12, 0.20, 0.30, 0.42])
V = np.zeros((41, 11))
for n in range(1, 41):
    for k in range(1, 11):
        V[n, k] = (sell * (price + V[n - 1, k - 1]) + (1 - sell) * V[n - 1, k]).max()

print("value of jacket 1 to 10, 40 days left:",        .round(0).astype(int).tolist())
print("value of jacket 1 to 10, 15 days left:", np.diff(V[15]).round(0).astype(int).tolist())
largest = {}
for days in (40, 15):
    yes = []
    for m in range(1, 11):
        lost =                               # what you can no longer earn
        if 45 * m >= lost:
            yes.append(m)
    largest[days] = max(yes)
    print(f"{days} days left: say yes to {yes}")`, check: R`
assert largest == {40: 5, 15: 10}, "The value with 10 pieces minus the value with 10 - m pieces"`, hint: '<code>np.diff(V[40])</code> and <code>V[days, 10] - V[days, 10 - m]</code>', answer: IMP + R`price, sell = np.array([100, 80, 60, 40]), np.array([0.12, 0.20, 0.30, 0.42])
V = np.zeros((41, 11))
for n in range(1, 41):
    for k in range(1, 11):
        V[n, k] = (sell * (price + V[n - 1, k - 1]) + (1 - sell) * V[n - 1, k]).max()

print("value of jacket 1 to 10, 40 days left:", np.diff(V[40]).round(0).astype(int).tolist())
print("value of jacket 1 to 10, 15 days left:", np.diff(V[15]).round(0).astype(int).tolist())
largest = {}
for days in (40, 15):
    yes = []
    for m in range(1, 11):
        lost = V[days, 10] - V[days, 10 - m]                # what you can no longer earn
        if 45 * m >= lost:
            yes.append(m)
    largest[days] = max(yes)
    print(f"{days} days left: say yes to {yes}")`, done: 'The same offer, the same jackets. After 25 days, a bad deal has become a good one. A value belongs to a day.' },
    { task: 'Delivery in 2 weeks, lost sales, no fixed cost. The state is a pair: stock now, and what arrives next week. Compare the best rule with "fill up everything to 7".', start: IMP + R`from math import exp, factorial

p = np.array([exp(-1.5) * 1.5 ** k / factorial(k) for k in range(25)])
X, Q = 15, 8                                                 # stock 0 to 14, orders 0 to 7
stock, coming = np.meshgrid(np.arange(X), np.arange(Q), indexing="ij")
week = np.array([p @ (1.5 * np.maximum(0, x - np.arange(25)) + 25 * np.maximum(0, np.arange(25) - x)) for x in range(X)])

def later(V):
    """mean of V next week, for each state and each order"""
    out = np.zeros((X, Q, Q))
    for d, chance in enumerate(p):
        next_stock =                     
        out += chance * V[next_stock]                        # the order becomes the new "coming"
    return out

def average_cost(rule=None):
    V = np.zeros((X, Q))
    for n in range(400):
        choices = week[:, None, None] + later(V)
        if rule is None:
            new, order = choices.min(axis=2), choices.argmin(axis=2)
        else:
            new, order = np.take_along_axis(choices, rule[:, :, None], axis=2)[:, :, 0], rule
        step = new - V
        V = new - new[0, 0]
    return step.mean(), order

best, order = average_cost()
simple, _ = average_cost(                  )
print(f"best rule {best:.3f}, simple rule {simple:.3f} euros a week: {simple / best - 1:.1%} more")
print("best order (rows: stock 0 to 7, columns: 0 to 5 arrive next week)")
print(order[:8, :6])`, check: R`
assert abs(best - 6.280) < .005 and abs(simple - 6.384) < .005, "What is left, plus what arrives. The simple rule orders 7 minus stock minus coming, but never less than 0"`, hint: '<code>np.minimum(X - 1, np.maximum(0, stock - d) + coming)</code> and <code>np.clip(7 - stock - coming, 0, Q - 1)</code>', answer: IMP + R`from math import exp, factorial

p = np.array([exp(-1.5) * 1.5 ** k / factorial(k) for k in range(25)])
X, Q = 15, 8                                                 # stock 0 to 14, orders 0 to 7
stock, coming = np.meshgrid(np.arange(X), np.arange(Q), indexing="ij")
week = np.array([p @ (1.5 * np.maximum(0, x - np.arange(25)) + 25 * np.maximum(0, np.arange(25) - x)) for x in range(X)])

def later(V):
    """mean of V next week, for each state and each order"""
    out = np.zeros((X, Q, Q))
    for d, chance in enumerate(p):
        next_stock = np.minimum(X - 1, np.maximum(0, stock - d) + coming)
        out += chance * V[next_stock]                        # the order becomes the new "coming"
    return out

def average_cost(rule=None):
    V = np.zeros((X, Q))
    for n in range(400):
        choices = week[:, None, None] + later(V)
        if rule is None:
            new, order = choices.min(axis=2), choices.argmin(axis=2)
        else:
            new, order = np.take_along_axis(choices, rule[:, :, None], axis=2)[:, :, 0], rule
        step = new - V
        V = new - new[0, 0]
    return step.mean(), order

best, order = average_cost()
simple, _ = average_cost(np.clip(7 - stock - coming, 0, Q - 1))
print(f"best rule {best:.3f}, simple rule {simple:.3f} euros a week: {simple / best - 1:.1%} more")
print("best order (rows: stock 0 to 7, columns: 0 to 5 arrive next week)")
print(order[:8, :6])`, done: 'The best rule is a table with 120 numbers. The simple one is a single number, and costs 10 cents more per week.' },
    { task: 'Learn without knowing the chances. Q-learning for the shelf, for 4,000 years of experience. Look at the rule on the way. (It takes some seconds.)', start: IMP + R`rng = np.random.default_rng(3)
top, g, weeks = 15, 0.99, 52 * 4000
Q, seen = np.zeros((top + 1, top + 1)), np.zeros((top + 1, top + 1))
for x in range(top + 1):
    Q[x, :x] = np.inf                                        # you cannot go down
demand, lucky, dice = rng.poisson(1.5, weeks), rng.random(weeks), rng.random(weeks)

def cost(rule, weeks=40_000):
    x, total = 0, 0.0
    for d in np.random.default_rng(0).poisson(1.5, weeks).tolist():
        y = rule[x]
        z = max(0, y - d)
        total += 30 * (y > x) + 1.5 * z + 25 * max(0, d - y)
        x = z
    return total / weeks

x = 0
result = {}
for t in range(weeks):
    if lucky[t] < 0.1:
        y = x + int(dice[t] * (top - x + 1))                 # one week in ten: try something
    else:
        y = int(      )
    d = demand[t]
    z = max(0, y - d)
    c = 30 * (y > x) + 1.5 * z + 25 * max(0, d - y)
    seen[x, y] += 1
    Q[x, y] += seen[x, y] ** -0.6 * (          - Q[x, y])
    x = z
    if t + 1 in (52, 520, 5200, 52000, weeks):
        rule = Q.argmin(axis=1).tolist()
        result[(t + 1) // 52] = cost(rule)
        print(f"after {(t + 1) // 52:5d} years: {result[(t + 1) // 52]:6.2f} euros a week, levels {rule[:8]}")
print("the best rule costs 12.84")`, check: R`
assert result[1] > 16 and result[4000] < 18, "The best action so far, and the new experience: the cost now plus g times the best future"`, hint: '<code>Q[x].argmin()</code> and <code>c + g * Q[z].min()</code>', answer: IMP + R`rng = np.random.default_rng(3)
top, g, weeks = 15, 0.99, 52 * 4000
Q, seen = np.zeros((top + 1, top + 1)), np.zeros((top + 1, top + 1))
for x in range(top + 1):
    Q[x, :x] = np.inf                                        # you cannot go down
demand, lucky, dice = rng.poisson(1.5, weeks), rng.random(weeks), rng.random(weeks)

def cost(rule, weeks=40_000):
    x, total = 0, 0.0
    for d in np.random.default_rng(0).poisson(1.5, weeks).tolist():
        y = rule[x]
        z = max(0, y - d)
        total += 30 * (y > x) + 1.5 * z + 25 * max(0, d - y)
        x = z
    return total / weeks

x = 0
result = {}
for t in range(weeks):
    if lucky[t] < 0.1:
        y = x + int(dice[t] * (top - x + 1))                 # one week in ten: try something
    else:
        y = int(Q[x].argmin())
    d = demand[t]
    z = max(0, y - d)
    c = 30 * (y > x) + 1.5 * z + 25 * max(0, d - y)
    seen[x, y] += 1
    Q[x, y] += seen[x, y] ** -0.6 * (c + g * Q[z].min() - Q[x, y])
    x = z
    if t + 1 in (52, 520, 5200, 52000, weeks):
        rule = Q.argmin(axis=1).tolist()
        result[(t + 1) // 52] = cost(rule)
        print(f"after {(t + 1) // 52:5d} years: {result[(t + 1) // 52]:6.2f} euros a week, levels {rule[:8]}")
print("the best rule costs 12.84")`, done: 'It never comes to rest on a good rule in this time. In states that it rarely visits, it knows almost nothing. Change the seed, and you get another story. Policy iteration needed six rounds, but it had to know the chances.' },
    { files: 1, wait: 120, task: '164 real products. Calculate both rules with the first 52 weeks, and test them on both years.', start: IMP + R`from policy import *

price, W = slow()
order, total = 5, {"thumb, year 1": 0, "Bellman, year 1": 0, "thumb, year 2": 0, "Bellman, year 2": 0}
for p, w in zip(price, W):
    keep, missing = 0.025 * p, 0.4 * p
    year, new =        
    mean, sd = year.mean(), year.std()

    size = max(1, round(                ))                 # S5
    s = int(np.ceil(mean + 1.65 * sd))                                       # S7
    thumb = lambda x: x if x > s else s + size

    top = int(min(400, max(20, 6 * np.sqrt(2 * order * mean / keep), 2 * year.max())))
    chance =                                                    # the weeks as they were
    level = best_rule(chance, keep, missing, order, top)
    bellman = lambda x: level[x] if x <= top else x

    for name, rule in (("thumb", thumb), ("Bellman", bellman)):
        total[name + ", year 1"] += play(rule, year, keep, missing, order)
        total[name + ", year 2"] += play(rule, new, keep, missing, order)
for name, cost in total.items():
    print(f"{name:16s} {cost:7.0f} pounds")
for y in (1, 2):
    print(f"year {y}: Bellman is {1 - total[f'Bellman, year {y}'] / total[f'thumb, year {y}']:.1%} cheaper")
print("pieces sold:", W[:, :52].sum(), "and", W[:, 52:].sum())`, check: R`
assert abs(total["Bellman, year 1"] - 16470) < 2 and abs(total["Bellman, year 2"] - 28757) < 2, "Learn only from the first 52 weeks. The chances are the counts divided by 52"`, hint: '<code>w[:52], w[52:]</code>, the EOQ, and <code>np.bincount(year) / 52</code>', answer: IMP + R`from policy import *

price, W = slow()
order, total = 5, {"thumb, year 1": 0, "Bellman, year 1": 0, "thumb, year 2": 0, "Bellman, year 2": 0}
for p, w in zip(price, W):
    keep, missing = 0.025 * p, 0.4 * p
    year, new = w[:52], w[52:]
    mean, sd = year.mean(), year.std()

    size = max(1, round(np.sqrt(2 * order * mean / keep)))                 # S5
    s = int(np.ceil(mean + 1.65 * sd))                                       # S7
    thumb = lambda x: x if x > s else s + size

    top = int(min(400, max(20, 6 * np.sqrt(2 * order * mean / keep), 2 * year.max())))
    chance = np.bincount(year) / 52                                        # the weeks as they were
    level = best_rule(chance, keep, missing, order, top)
    bellman = lambda x: level[x] if x <= top else x

    for name, rule in (("thumb", thumb), ("Bellman", bellman)):
        total[name + ", year 1"] += play(rule, year, keep, missing, order)
        total[name + ", year 2"] += play(rule, new, keep, missing, order)
for name, cost in total.items():
    print(f"{name:16s} {cost:7.0f} pounds")
for y in (1, 2):
    print(f"year {y}: Bellman is {1 - total[f'Bellman, year {y}'] / total[f'thumb, year {y}']:.1%} cheaper")
print("pieces sold:", W[:, :52].sum(), "and", W[:, 52:].sum())`, done: 'From 14% to 3%. The rule has stayed the best one, but for a world that no longer exists.' }],
  drills: [
    /* Part 1: 0-4 */
    { s: 'The last week', make: r => { const a = r.int(1, 6), b = r.int(1, 9 - a), D = [a, b, 10 - a - b], c = r.int(2, 8), h = r.int(1, 3), m = r.int(9, 25), y = r.int(0, 2), v = c * y + sum(D.map((p, d) => p / 10 * (h * pos(y - d) + m * pos(d - y)))); return { q: `Last week. Demand: 0, 1 or 2 pieces with ${D.map(x => x * 10 + '%').join(', ')}. A piece costs ${c}, a left-over one ${h} more, a missing one ${m} euros. What does the week cost on average, if you begin with an empty shelf and order ${y}? (One decimal.)`, num: v, tol: .06, hint: 'Buy + left over + missing', steps: [`Buy: ${c * y}`, `Left over: $${plain(sum(D.map((p, d) => p / 10 * pos(y - d))), 1)} \\cdot ${h}$, missing: $${plain(sum(D.map((p, d) => p / 10 * pos(d - y))), 1)} \\cdot ${m}$`, `Together: ${plain(v, 1)}`] }; } },
    { s: 'One week earlier', make: r => { const a = r.int(1, 6), b = r.int(1, 9 - a), D = [a, b, 10 - a - b], V = [r.int(10, 20), r.int(5, 9), r.int(1, 4)], y = r.int(1, 2), w = r.int(3, 15), v = w + sum(D.map((p, d) => p / 10 * V[pos(y - d)])); return { q: `Demand: 0, 1 or 2 with ${D.map(x => x * 10 + '%').join(', ')}. The best future costs ${V.join(', ')} euros if 0, 1, 2 pieces are left. If you fill up to ${y}, this week costs ${w} euros. What is the cost of this week and the future together? (One decimal.)`, num: v, tol: .06, hint: 'For each demand: what is left, and what does it cost from there?', steps: [`Left: ${D.map((_, d) => pos(y - d)).join(', ')}`, `$${w} + ${D.map((p, d) => `${plain(p / 10, 1)} \\cdot ${V[pos(y - d)]}`).join(' + ')} = ${plain(v, 1)}$`] }; } },
    { s: 'The value of what is there', make: r => { const G = [r.int(20, 30), r.int(14, 19), r.int(10, 13), r.int(14, 19), r.int(20, 30)], c = r.int(2, 6), x = r.int(0, 4), v = Math.min(...G.slice(x)) - c * x; return { q: `The cost, if you fill up to 0, 1, 2, 3, 4 pieces, is ${G.join(', ')} euros (the purchase of ${c} euros per piece is inside). What is the cost from here on, if ${x} ${x === 1 ? 'piece is' : 'pieces are'} already there?`, num: v, tol: .001, hint: `You can only go up. And ${c} euros for each piece that you already have are saved.`, steps: [`Best level from ${x} on: ${x + G.slice(x).indexOf(Math.min(...G.slice(x)))}, cost ${Math.min(...G.slice(x))}`, `$${Math.min(...G.slice(x))} - ${c} \\cdot ${x} = ${v}$`] }; } },
    { s: 'How much work is it?', make: r => { const w = r.int(4, 60), s = r.int(5, 60), a = r.int(2, 12), k = r.int(0, 1), v = k ? w * s * a : w * Math.log10(a); return { q: k ? `${w} weeks, ${s} possible stock levels, ${a} possible orders in each state. How many small calculations does Bellman need?` : `${w} weeks, ${a} possible orders in each week. The number of fixed plans is 10 to the power of … ? (One decimal.)`, num: v, tol: k ? .5 : .06, hint: k ? 'One for each week, state and action' : `log₁₀(${a}^${w}) = ${w} · log₁₀(${a})`, steps: [k ? `$${w} \\cdot ${s} \\cdot ${a} = ${plain(v)}$` : `$${w} \\cdot ${plain(Math.log10(a), 4)} = ${plain(v, 1)}$`] }; } },
    { s: 'Two ways to the goal', make: r => { const A = [r.int(2, 9), r.int(2, 9)], B = [[r.int(2, 9), r.int(2, 9)], [r.int(2, 9), r.int(2, 9)]], C = [r.int(2, 9), r.int(2, 9)], V = B.map(b => Math.min(b[0] + C[0], b[1] + C[1])), v = Math.min(A[0] + V[0], A[1] + V[1]); return { q: `From the start to P1 or P2: ${A.join(' or ')} hours. From P1 to Q1 or Q2: ${B[0].join(' or ')}. From P2 to Q1 or Q2: ${B[1].join(' or ')}. From Q1 to the goal ${C[0]}, from Q2 ${C[1]} hours. How long is the shortest way?`, num: v, tol: .001, hint: 'Begin at the goal: how far is it from P1 and from P2 at best?', steps: [`From P1: $\\min(${B[0][0]} + ${C[0]}, ${B[0][1]} + ${C[1]}) = ${V[0]}$. From P2: $\\min(${B[1][0]} + ${C[0]}, ${B[1][1]} + ${C[1]}) = ${V[1]}$`, `$\\min(${A[0]} + ${V[0]}, ${A[1]} + ${V[1]}) = ${v}$`] }; } },
    /* Part 2: 5-9 */
    { s: 'Fill up', make: r => { const S = r.int(5, 40), x = r.int(0, 50), c = r.int(2, 30), v = pos(S - x) * c; return { q: `There is no fixed cost, and the best level is S = ${S}. There are ${x} pieces. A piece costs ${c} euros. What do you pay for the order today?`, num: v, tol: .001, hint: 'Fill up to S, but never send back', steps: [`Order: $\\max(0, ${S} - ${x}) = ${pos(S - x)}$`, `Times ${c}: ${v}`] }; } },
    { s: 'Is the trip worth it?', make: r => { const Gx = r.int(40, 120), GS = Gx - r.int(1, 40), K = r.int(3, 40), v = Math.min(Gx, K + GS); return { q: `If you do nothing, the future costs ${Gx} euros. At the best level it would cost ${GS}, but an order costs ${K} more. What is the lowest cost?`, num: v, tol: .001, hint: 'min(G(x), K + G(S))', steps: [`Order: $${K} + ${GS} = ${K + GS}$. Nothing: ${Gx}`, `Better: ${v === Gx && K + GS !== Gx ? 'do nothing' : 'order'}, ${v}`] }; } },
    { s: 'Find s', make: r => { const S = r.int(4, 6), b = r.int(20, 60), G = Array(S + 1).fill(b); for (let i = S - 1; i >= 0; i--) G[i] = G[i + 1] + r.int(2, 9); const K = r.int(5, G[0] - b - 1), s = G.reduce((m, g, i) => g > K + b ? i : m, -1); return { q: `G(y) for y = 0, 1, …, ${S}: ${G.join(', ')}. After that it rises again. An order costs K = ${K}. What is s, the largest stock at which you order?`, num: s, tol: .001, hint: `Order if G(x) is above K + G(S) = ${K + b}`, steps: [`Limit: $${K} + ${b} = ${K + b}$`, `The last value above it: G(${s}) = ${G[s]}. So s = ${s}`] }; } },
    { s: 'The end of a life', make: r => { const m = r.int(1, 30) / 10, b = r.int(3, 25), c = r.int(2, 12), K = r.int(2, 40), v = m * b - 0; return { q: `Last week, empty shelf. On average ${plain(m, 1)} customers come. Each one who finds nothing costs ${b} euros. How expensive may the best order be at most (with everything: trip, pieces, left-over and still missing pieces), so that it is better than ordering nothing? (One decimal.)`, num: v, tol: .06, hint: 'What does it cost to order nothing?', steps: [`Everybody is disappointed: $${plain(m, 1)} \\cdot ${b} = ${plain(v, 1)}$ euros`] }; } },
    { s: 'The newsvendor of the last week', make: r => { const h = r.int(1, 4), c = r.int(2, 10), b = c + r.int(3, 30), P = [r.int(5, 25), r.int(10, 30), r.int(10, 25), 0]; P[3] = 100 - P[0] - P[1] - P[2]; const q = (b - c) / (b + h), F = [P[0], P[0] + P[1], P[0] + P[1] + P[2], 100], v = F.findIndex(f => f / 100 >= q - 1e-12); return { q: `Last week. A piece costs ${c}, a left-over one ${h} more, a missing one ${b} euros. Demand: 0, 1, 2, 3 pieces with ${P.map(x => x + '%').join(', ')}. Up to how many pieces do you fill up?`, num: v, tol: .001, hint: 'The smallest y with P(D ≤ y) ≥ (b − c)/(b + h)', steps: [`$(${b} - ${c}) / (${b} + ${h}) = ${plain(q, 3)}$`, `P(D ≤ y): ${F.map(x => x + '%').join(', ')}. The first one that is large enough: y = ${v}`] }; } },
    /* Part 3: 10-14 */
    { s: 'For ever', make: r => { const c = r.int(5, 400), g = r.pick([.9, .95, .96, .98, .99, .995]), v = c / (1 - g); return { q: `A cost of ${c} euros in every week, beginning today. The discount factor is ${g}. What is the value of all costs together, in euros? (Round to one euro.)`, num: v, tol: .6, hint: 'c / (1 − γ)', steps: [`$${c} / ${plain(1 - g, 3)} = ${plain(v)}$`] }; } },
    { s: 'From year to week', make: r => { const i = r.int(2, 40), v = (1 + i / 100) ** (-1 / 52); return { q: `Money costs ${i}% a year. What is the discount factor for one week? (52 weeks. Five decimals.)`, num: v, tol: .000011, hint: '(1 + i)^(−1/52)', steps: [`$${plain(1 + i / 100, 2)}^{-1/52} = ${plain(v, 5)}$`] }; } },
    { s: 'How many rounds?', make: r => { const g = r.pick([.8, .9, .95, .98, .99, .998]), k = r.pick([10, 100, 1000, 10000]), v = Math.ceil(Math.log(k) / -Math.log(g) - 1e-9); return { q: `Value iteration with γ = ${g}. After how many rounds is the error guaranteed to be ${plain(k)} times smaller than at the beginning? (Whole rounds.)`, num: v, tol: 1.01, hint: 'γⁿ ≤ 1/factor', steps: [`$\\ln(${plain(k)}) / (-\\ln ${g}) = ${plain(Math.log(k) / -Math.log(g), 2)}$`, `Rounded up: ${plain(v)}`] }; } },
    { s: 'One round by hand', make: r => { const V = [r.int(10, 60), r.int(10, 60)], g = r.pick([.9, .8, .5]), a = [r.int(1, 20), r.int(1, 9) / 10], b = [r.int(1, 20), r.int(1, 9) / 10], Q = [a, b].map(([c, p]) => c + g * (p * V[0] + (1 - p) * V[1])), v = Math.min(...Q); return { q: `Two states, old values V(1) = ${V[0]}, V(2) = ${V[1]}, and γ = ${g}. In state 1 you can choose: action A costs ${a[0]} and leads to state 1 with ${pc(a[1])}, otherwise to state 2. Action B costs ${b[0]} and leads to state 1 with ${pc(b[1])}, otherwise to state 2. What is the new V(1)? (Lowest cost. Two decimals.)`, num: v, tol: .011, hint: 'For each action: cost + γ · mean of the old values', steps: Q.map((q, i) => { const [c, p] = [a, b][i]; return `${'AB'[i]}: $${c} + ${g} \\cdot (${plain(p, 1)} \\cdot ${V[0]} + ${plain(1 - p, 1)} \\cdot ${V[1]}) = ${plain(q, 2)}$`; }).concat([`The smaller one: ${plain(v, 2)}`]) }; } },
    { s: 'Nearer together', make: r => { const g = r.pick([.5, .8, .9, .95, .99]), n = r.int(1, 12), d = r.int(5, 300), v = d * g ** n; return { q: `Two tables differ by at most ${d} in every state. How large can the difference still be after ${n} ${n > 1 ? 'rounds' : 'round'} of value iteration with γ = ${g}? (Two decimals.)`, num: v, tol: .011, hint: 'Each round multiplies it with at most γ.', steps: [`$${d} \\cdot ${g}^{${n}} = ${plain(v, 2)}$`] }; } },
    /* Part 4: 15-18 */
    { s: 'Judge a rule', make: r => { const c = [r.int(0, 20), r.int(20, 90)], p = r.int(1, 5) / 10, q = r.int(2, 9) / 10, g = .9, A = [[1 - g * (1 - p), -g * p], [-g * q, 1 - g * (1 - q)]], D = A[0][0] * A[1][1] - A[0][1] * A[1][0], v = (c[0] * A[1][1] - c[1] * A[0][1]) / D; return { q: `A rule makes a chain with two states. State 1 costs ${c[0]} a day, state 2 costs ${c[1]}. From 1 to 2 with ${pc(p)}, from 2 to 1 with ${pc(q)}, otherwise you stay. γ = 0.9. What does the rule cost for ever, if you begin in state 1? (One decimal.)`, num: v, tol: .06, hint: 'Two equations: V₁ = c₁ + 0.9·(stay·V₁ + go·V₂), and the same for V₂', steps: [`$V_1 = ${c[0]} + 0.9\\,(${plain(1 - p, 1)}\\,V_1 + ${plain(p, 1)}\\,V_2)$, $V_2 = ${c[1]} + 0.9\\,(${plain(q, 1)}\\,V_1 + ${plain(1 - q, 1)}\\,V_2)$`, `$V_1 = ${plain(v, 1)}$, $V_2 = ${plain((c[1] * A[0][0] - c[0] * A[1][0]) / D, 1)}$`] }; } },
    { s: 'Run on or stop?', make: r => { const V0 = r.int(100, 300), V1 = V0 + r.int(10, 60), Vb = V1 + r.int(100, 500), p = r.int(1, 30) / 100, s = r.int(20, 200), run = p * Vb + (1 - p) * V1, stop = s + V0, v = run - stop; return { q: `The future costs ${V0} euros from a new machine, ${V1} from a worn one and ${Vb} from a broken one. A worn machine that runs today is broken tomorrow with ${pc(p)}, otherwise it is still worn. A service costs ${s}, and tomorrow the machine is new. How much does the service save, compared with running on, in euros? (One decimal, negative if it is worse.)`, num: v, tol: .06, hint: 'Cost of running on minus cost of the service', steps: [`Run on: $${plain(p, 2)} \\cdot ${Vb} + ${plain(1 - p, 2)} \\cdot ${V1} = ${plain(run, 2)}$`, `Service: $${s} + ${V0} = ${stop}$`, `Saved: ${plain(v, 1)}`] }; } },
    { s: 'Cost per day of a circle', make: r => { const n = r.int(5, 60), p = r.int(5, 60), s = r.int(1, 9) * 100, k = s + r.int(5, 40) * 100, d = r.int(2, 5), v = (p / 100 * k + (1 - p / 100) * s) / (n + p / 100 * d + (1 - p / 100)); return { q: `A circle begins with a new machine. On average it runs ${n} days. Then, with ${p}%, it is broken: ${plain(k)} euros and ${d} days of repair. Otherwise it gets a service: ${s} euros and 1 day. What does it cost per day in the long run, in euros? (Two decimals.)`, num: v, tol: .011, hint: 'Average cost of a circle / average length of a circle', steps: [`Cost: $${plain(p / 100, 2)} \\cdot ${plain(k)} + ${plain(1 - p / 100, 2)} \\cdot ${s} = ${plain(p / 100 * k + (1 - p / 100) * s, 1)}$`, `Length: $${n} + ${plain(p / 100, 2)} \\cdot ${d} + ${plain(1 - p / 100, 2)} = ${plain(n + p / 100 * d + 1 - p / 100, 2)}$ days`, `${plain(v, 2)} euros a day`] }; } },
    { s: 'How many rules are there?', make: r => { const s = r.int(3, 60), a = r.int(2, 12), v = s * Math.log10(a); return { q: `${s} states and ${a} possible actions in each of them. The number of rules is 10 to the power of … ? (One decimal.)`, num: v, tol: .06, hint: `${a} · ${a} · … , one factor for each state`, steps: [`$${s} \\cdot \\log_{10} ${a} = ${plain(v, 1)}$`] }; } },
    /* Part 5: 19-23 */
    { s: 'The best price today', make: r => { const P = [90, 70, 50], q = [r.int(5, 15), r.int(16, 30), r.int(31, 60)], d = r.int(0, 65), E = P.map((p, i) => q[i] / 100 * (p - d)), v = Math.max(...E); return { q: `One more piece in the storeroom is worth ${d} euros in the future. Prices 90, 70, 50 euros sell one piece today with ${q.map(x => x + '%').join(', ')}. How much does the best price bring today <b>above</b> the future value, on average, in euros? (Two decimals.)`, num: v, tol: .011, hint: 'chance · (price − value), for each price', steps: [`${P.map((p, i) => `${p}: ${plain(E[i], 2)}`).join('; ')}`, `The largest: ${plain(v, 2)}`] }; } },
    { s: 'The last piece, two days', make: r => { const p = r.int(4, 20) * 10, a = r.int(10, 60), p2 = p - r.int(1, 3) * 10, b = a + r.int(5, 35), V1 = Math.max(p * a, p2 * b) / 100, V2 = Math.max(a / 100 * p + (1 - a / 100) * V1, b / 100 * p2 + (1 - b / 100) * V1); return { q: `One piece, two days. Price ${p} sells it on a day with ${a}%, price ${p2} with ${b}%. After the second day it is worthless. What does it bring on average, with the best price on each day? (Two decimals.)`, num: V2, tol: .011, hint: 'First the last day. Its value is what you still have if you sell nothing on the first day.', steps: [`Last day: $\\max(${plain(p * a / 100, 2)}, ${plain(p2 * b / 100, 2)}) = ${plain(V1, 2)}$`, `First day: ${p}: ${plain(a / 100 * p + (1 - a / 100) * V1, 2)}, ${p2}: ${plain(b / 100 * p2 + (1 - b / 100) * V1, 2)}`, `The larger one: ${plain(V2, 2)}`] }; } },
    { s: 'What is one more piece worth?', make: r => { let V = [0]; let s = r.int(70, 100); for (let i = 0; i < 6; i++) { V.push(V[i] + s); s -= r.int(5, 14); } const k = r.int(2, 6), v = V[k] - V[k - 1]; return { q: `With 0, 1, 2, … 6 pieces and 20 days left, you will still earn ${V.join(', ')} euros. What is piece number ${k} worth?`, num: v, tol: .001, hint: 'The difference of two neighbors', steps: [`$${V[k]} - ${V[k - 1]} = ${v}$`] }; } },
    { s: 'An offer for many', make: r => { let V = [0]; let s = r.int(60, 100); for (let i = 0; i < 8; i++) { V.push(V[i] + s); s = Math.max(1, s - r.int(5, 15)); } const k = r.int(5, 8), m = r.int(2, 4), p = r.int(10, 80), v = p * m - (V[k] - V[k - m]); return { q: `You have ${k} pieces. With 0, 1, … 8 pieces, you would still earn ${V.join(', ')} euros. A customer wants ${m} pieces today for ${p} euros each. How much do you win with a yes, compared with a no, in euros? (Negative for a loss.)`, num: v, tol: .001, hint: 'What he pays, minus what you can no longer earn', steps: [`He pays $${m} \\cdot ${p} = ${m * p}$`, `You lose $${V[k]} - ${V[k - m]} = ${V[k] - V[k - m]}$`, `$${m * p} - ${V[k] - V[k - m]} = ${v}$`] }; } },
    { s: 'A price for ever and a changing price', make: r => { const f = r.int(300, 2000), c = f + r.int(5, Math.round(f * .12)), v = 100 * (c / f - 1); return { q: `The best fixed price brings ${f} euros on average, the best changing price ${c}. How many percent more is this? (One decimal.)`, num: v, tol: .06, hint: 'Divide by the fixed one', steps: [`$${c} / ${f} - 1 = ${plain(v / 100, 4)}$, so ${plain(v, 1)}%`] }; } },
    /* Part 6: 24-27 */
    { s: 'The number of rows', make: r => { const l = r.int(5, 30), L = r.int(2, 5), v = l ** L; return { q: `The stock can have ${l} levels, and each open order, too. The delivery takes ${L} weeks, so ${L - 1} ${L > 2 ? 'numbers are' : 'number is'} on the way in addition to the stock. How many rows has the table?`, num: v, tol: .5, hint: `${L} numbers with ${l} levels each`, steps: [`$${l}^{${L}} = ${plain(v)}$`] }; } },
    { s: 'Fill up everything', make: r => { const S = r.int(15, 60), x = r.int(0, 15), O = Array.from({ length: r.int(1, 3) }, () => r.int(0, 18)), v = pos(S - x - sum(O)); return { q: `Rule: fill up the stock and everything on its way to ${S}. In the stock: ${x}. On the way: ${O.join(' and ')}. How many do you order?`, num: v, tol: .001, hint: 'Never negative', steps: [`$${S} - ${x} - ${sum(O)} = ${S - x - sum(O)}$`, `Order: ${v}`] }; } },
    { s: 'Learn from one week', make: r => { const q = r.int(50, 400), a = r.pick([.05, .1, .2, .5]), g = .9, c = r.int(0, 60), F = Array.from({ length: 3 }, () => r.int(40, 400)), v = q + a * (c + g * Math.min(...F) - q); return { q: `Q-learning. The old number for this state and action is ${q}. The week costs ${c} euros. In the new state, the three actions have the numbers ${F.join(', ')}. γ = 0.9, α = ${a}. What is the new number? (Lowest cost is best. Two decimals.)`, num: v, tol: .011, hint: 'old + α · (cost + γ · best future − old)', steps: [`Experience: $${c} + 0.9 \\cdot ${Math.min(...F)} = ${plain(c + g * Math.min(...F), 1)}$`, `$${q} + ${a} \\cdot (${plain(c + g * Math.min(...F), 1)} - ${q}) = ${plain(v, 2)}$`] }; } },
    { s: 'How often the best action?', make: r => { const e = r.int(1, 40), n = r.int(2, 12), v = 100 - e + e / n; return { q: `In ${e}% of the weeks, the program takes one of all ${n} actions by chance (the best one is among them). Otherwise it takes the best one. In how many percent of the weeks does it take the best action? (Two decimals.)`, num: v, tol: .011, hint: 'By chance, it also hits the best one sometimes.', steps: [`$${100 - e} + ${e} / ${n} = ${plain(v, 2)}$`] }; } },
    /* Part 7: 28-31 */
    { s: 'What does a rule cost?', make: r => { const p = r.int(2, 40), K = r.int(2, 9), n = r.int(5, 26), l = r.int(20, 400), m = r.int(0, 30), v = K * n + .025 * p * l + .4 * p * m; return { q: `In one year, a rule made ${n} orders of ${K} pounds. The stock on Sunday evenings was ${l} pieces, added over all weeks. ${m} pieces were missing. The product costs ${p} pounds. A piece left over costs 2.5% of the price per week, a missing one 40%. What did the year cost, in pounds? (Two decimals.)`, num: v, tol: .011, hint: 'Orders + left over + missing', steps: [`Orders: $${n} \\cdot ${K} = ${n * K}$`, `Left over: $${l} \\cdot 0.025 \\cdot ${p} = ${plain(.025 * p * l, 2)}$, missing: $${m} \\cdot 0.4 \\cdot ${p} = ${plain(.4 * p * m, 2)}$`, `Together: ${plain(v, 2)}`] }; } },
    { s: 'What is left of the advantage?', make: r => { const a = r.int(100, 300) * 10, b = Math.round(a * r.int(75, 95) / 100), c = r.int(100, 400) * 10, d = Math.round(c * r.int(90, 104) / 100), v = 100 * ((1 - b / a) - (1 - d / c)); return { q: `Year 1 (known): old rule ${plain(a)}, new rule ${plain(b)} pounds. Year 2 (new): old rule ${plain(c)}, new rule ${plain(d)}. By how many percentage points is the advantage of the new rule smaller in year 2 than in year 1? (One decimal.)`, num: v, tol: .06, hint: 'Two savings in percent, then the difference', steps: [`Year 1: ${plain(100 * (1 - b / a), 2)}%. Year 2: ${plain(100 * (1 - d / c), 2)}%`, `Difference: ${plain(v, 1)} points`] }; } },
    { s: 'Rule or forecast?', make: r => { const o = r.int(50, 90) * 100, n = o + r.int(10, 60) * 100, t = n + r.int(2, 30) * 50, v = (n - o) / (t - n); return { q: `Rule of thumb: ${plain(t)} pounds. Best rule, calculated with old data: ${plain(n)}. Best rule, if the chances of the new year were known: ${plain(o)}. How many times as much is the knowledge worth, compared with the better rule? (One decimal.)`, num: v, tol: .06, hint: 'Second gap / first gap', steps: [`Better rule: $${plain(t)} - ${plain(n)} = ${plain(t - n)}$`, `Knowledge: $${plain(n)} - ${plain(o)} = ${plain(n - o)}$`, `${plain(v, 1)} times`] }; } },
    { s: 'Chances from a list', make: r => { const W = Array.from({ length: 10 }, () => r.pick([0, 0, 0, 1, 1, 2, 3, 5])), y = r.int(1, 3), v = mean(W.map(d => pos(d - y))); return { q: `Sales of the last ten weeks: ${W.join(', ')}. Take them as the chances. You fill up to ${y}. How many pieces are missing in a week, on average? (One decimal.)`, num: v, tol: .051, hint: 'For each of the ten weeks: max(0, sales − level)', steps: [`Missing: ${W.map(d => pos(d - y)).join(', ')}`, `Mean: ${plain(v, 1)}`] }; } }],
  quiz: [
    { q: 'Why does dynamic programming begin at the end?', opts: [['There is no future there, so the last decision is easy', 'And each earlier one then has its future ready in a table.'], ['Because the last week is the most important one', 'Not at all.'], ['Because computers count backwards faster', 'No.']] },
    { q: 'The future costs 20 with 0 pieces and 8 with 1 piece. Demand: 0 or 1, each 50%. You fill up to 1. What is the average cost of the future?', num: 14, tol: .001, hint: '½ · 8 + ½ · 20', why: 'With no customer, one piece is left.' },
    { q: 'What is the value function?', opts: [['The best cost from each state on', 'If you decide in the best way from there.'], ['The price of a product', 'No.'], ['The cost of the present week', 'Only a part of it.']] },
    { q: 'When is "fill up to S" the best rule?', opts: [['If an order has no fixed cost', 'Then the cost curve is a valley, and each step towards the bottom pays.'], ['Always', 'With a fixed cost, you also need s.'], ['Only if the demand is Poisson', 'The proof did not use this.']] },
    { q: 'G(3) = 50, the lowest point is G(9) = 41. An order costs 12. What is the lowest cost with 3 pieces?', num: 50, tol: .001, hint: 'min(50, 12 + 41)', why: 'The trip would cost more than it brings.' },
    { q: 'What did Scarf prove?', opts: [['With a fixed cost, a rule with two numbers (s, S) is optimal', 'Although the curves are no longer convex.'], ['Fixed costs do not matter', 'They change the whole rule.'], ['s and S are always equal', 'Then you would order every week.']] },
    { q: '30 euros every week for ever, with γ = 0.98. What is it worth?', num: 1500, tol: .5, hint: '30 / 0.02', why: 'The geometric series.' },
    { q: 'What does one round of value iteration do with the distance to the solution?', opts: [['It becomes at least γ times as small', 'So the method always arrives.'], ['It becomes half', 'Only with γ = 0.5.'], ['It can also grow', 'The proof excludes this.']] },
    { q: 'What are the two steps of policy iteration?', opts: [['Judge the rule exactly, then improve it in each state', 'Until nothing can be improved.'], ['Guess, then simulate', 'It needs no simulation.'], ['Order, then wait', 'Nice, but no.']] },
    { q: 'You earn 500 euros with 6 pieces and 430 with 4. Somebody offers 32 euros for each of 2 pieces. What do you win with a yes?', num: -6, tol: .001, hint: '64 − 70', why: 'Say no.' },
    { q: 'What is the curse of dimensionality?', opts: [['Each additional number in the state multiplies the rows of the table', 'Two products: squared. Ten: the tenth power.'], ['Large warehouses are difficult', 'A large one with one product is easy.'], ['Matrices must be square', 'No.']] },
    { q: 'Why is nobody happy with Q-learning in a real warehouse?', opts: [['It needs far too many real weeks and mistakes', 'It learns in simulations.'], ['It never learns anything', 'It does, but slowly.'], ['It needs the exact chances', 'It needs none.']] },
    { q: 'The best rule saves 14% on last year and 3% on the next one. What is the lesson?', opts: [['It was optimal for the old demand. The forecast matters more than the last bit of optimization', '755 pounds against 6,071.'], ['Optimization is useless', '3% are still 3%.'], ['The program has a mistake', 'It solved exactly the problem that it got.']] }],
  handoff: ['r11', 'You know now how to decide week after week. But some decisions come only once and stay for years: where to build, how large, how many trucks. You decide today, and only afterwards you see which future has come. Is the best plan for the average future a good plan? You already know enough to be suspicious. The next lesson is about optimization under uncertainty.'],
  figs: {
    table(b) { figure(b, 'Fill the table, from the end to today', 'Cost from here on. Rows: pieces on the shelf. Columns: weeks that are left.'); let K = 0, done = 0; const top = 4, N = 4, say = el('<p class="say" role="status"></p>'), D = [.3, .4, .3]; const cell = i => [Math.floor(i / (top + 1)) + 1, i % (top + 1)], draw = plot(b, 262, w => { const { V, Y } = filter(K, N, 6), L = 44, cw = (w - L) / (N + 1), rh = 36; let o = `<text x="0" y="16">pieces</text>`; for (let n = 0; n <= N; n++) o += `<text x="${L + cw * (N - n + .5)}" y="16" text-anchor="middle" font-weight="650">${n ? n + (w < 480 ? '' : n > 1 ? ' weeks left' : ' week left') : 'end'}</text>`; for (let x = 0; x <= top; x++) { o += `<text x="20" y="${50 + x * rh}" text-anchor="middle" font-weight="650">${x}</text>`; for (let n = 0; n <= N; n++) { const i = (n - 1) * (top + 1) + x, on = n === 0 || i < done, now = i === done - 1 && n > 0, X = L + cw * (N - n); o += `<rect x="${X + 2}" y="${27 + x * rh}" width="${cw - 4}" height="${rh - 4}" rx="4" fill="${now ? 'var(--hot)' : on ? 'var(--teal)' : 'none'}" stroke="var(--line)" opacity="${on ? n ? 1 : .35 : 1}"/>` + (on ? `<text x="${X + cw / 2}" y="${49 + x * rh}" text-anchor="middle" font-weight="650" style="fill:var(--${n ? 'bg' : 'ink'})">${fmt(V[n][x], w < 480 ? 1 : 2)}</text>` : ''); } } return o + `<text x="0" y="${27 + (top + 1) * rh + 26}">${done >= N * (top + 1) ? 'Today is the left column.' : 'Each cell needs only the column to its right.'}</text>`; }, 'A table that fills from right to left', true), go = () => { draw(); if (!done) { say.innerHTML = 'After the last week, everything is worthless: the column "end" is 0. Click to fill the next cell.'; return; } const [n, x] = cell(done - 1), { V, G, Y } = filter(K, N, 6), y = Y[n][x], opts = [x, x + 1, x + 2].filter(k => k <= 6).map(k => `up to ${k}: ${fmt(G[n][k] + (k > x ? K : 0), 2)}`); say.innerHTML = `<b>${n} ${n > 1 ? 'weeks' : 'week'} left, ${x} ${x === 1 ? 'piece' : 'pieces'}.</b> ${opts.join(', ')}. Best: ${y === x ? 'do nothing' : `fill up to ${y}`}. Minus ${4 * x} for the pieces that are already there: <b>${fmt(V[n][x], 2)}</b>.`; }; b.append(say); const B = (t, f) => { const x = el(`<button type="button" class="go">${t}</button>`); x.onclick = () => { f(); go(); }; return x; }; controls(b, B('Next cell', () => done = Math.min(N * (top + 1), done + 1)), B('Next week', () => done = Math.min(N * (top + 1), (Math.floor(done / (top + 1)) + 1) * (top + 1))), B('Start again', () => done = 0), seg('Order cost', [[0, 'No fixed cost'], [6, '6 euros per order']], 0, v => { K = +v; go(); })); go(); },
    valley(b) { figure(b, 'A valley in every week', 'Cost of this week and the future, if you fill up to y pieces. No fixed cost.'); let n = 1; const { G } = filter(0, 8, 8), say = el('<p class="say" role="status"></p>'), draw = plot(b, 290, w => { const g = G[n], m = Math.min(...g), S = g.indexOf(m), F = frame(w, 290, [-.3, 6.3, [0, 1, 2, 3, 4, 5, 6], 'level y after ordering'], [0, 32, [0, 10, 20, 30], 'above the bottom'], 30), h = g.map(v => v - m), P = [0, 1, 2, 3, 4, 5, 6]; return F.grid + `<path d="M${P.map(y => `${F.X(y)} ${F.Y(h[y])}`).join('L')}" fill="none" stroke="var(--teal)" stroke-width="3"/>` + P.map(y => `<circle cx="${F.X(y)}" cy="${F.Y(h[y])}" r="${y === S ? 9 : 6}" fill="var(--${y === S ? 'hot' : 'teal'})"/><text x="${F.X(y)}" y="${F.Y(h[y]) - 14}" text-anchor="middle">${fmt(g[y], 1)}</text>`).join(''); }, 'A curve with one lowest point', true), go = () => { draw(); const g = G[n], S = g.indexOf(Math.min(...g)); say.innerHTML = `${n} ${n > 1 ? 'weeks' : 'week'} left. Lowest point: <b>S = ${S}</b>, cost ${fmt(g[S], 2)}. With less than ${S}, fill up. With more, do nothing.`; }; b.append(say); controls(b, range('Weeks left', { min: 1, max: 8, value: 1, show: v => v }, v => { n = v; go(); })); go(); },
    shape(b) { figure(b, 'Where does s come from?', 'The shelf of T17: cost from here on, above the lowest point. The band has the height K.'); let K = 30; const M = {}, get = k => M[k] ??= (() => { let V = Array(21).fill(0), o; for (let i = 0; i < 700; i++) { o = round(V, k, .99); V = o.V; } return o; })(), say = el('<p class="say" role="status"></p>'), draw = plot(b, 300, w => { const { G, y } = get(K), m = Math.min(...G), S = G.indexOf(m), s = y.reduce((a, v, x) => v > x ? x : a, -1), F = frame(w, 300, [-.4, 18.4, w < 480 ? [0, 3, 6, 9, 12, 15, 18] : [0, 2, 4, 6, 8, 10, 12, 14, 16, 18], 'pieces y'], [0, 66, [0, 20, 40, 60], 'euros'], 30), P = Array.from({ length: 19 }, (_, i) => i), H = v => F.Y(Math.min(66, v - m)); return F.grid + `<rect x="${F.X(-.4)}" y="${F.Y(Math.min(66, K))}" width="${F.X(18.4) - F.X(-.4)}" height="${F.Y(0) - F.Y(Math.min(66, K))}" fill="var(--teal)" opacity=".26"/><path d="M${P.map(i => `${F.X(i)} ${H(G[i])}`).join('L')}" fill="none" stroke="var(--navy)" stroke-width="3"/>` + P.map(i => `<circle cx="${F.X(i)}" cy="${H(G[i])}" r="${i === S || i === s ? 8 : 4.5}" fill="var(--${i <= s ? 'hot' : i === S ? 'teal' : 'navy'})"/>`).join('') + `<text x="${F.X(S)}" y="${F.Y(0) - 14}" text-anchor="middle" font-weight="800">S</text>` + (s >= 0 ? `<text x="${F.X(s) + 13}" y="${H(G[s]) + 4}" font-weight="800">s</text>` : ''); }, 'A valley with a band of the height K', true), go = () => { draw(); const { G, y } = get(K), S = G.indexOf(Math.min(...G)), s = y.reduce((a, v, x) => v > x ? x : a, -1); say.innerHTML = `K = ${K} euros: order at <b>s = ${s}</b> or below, up to <b>S = ${S}</b>. ${K ? 'The red points lie above the band: there, the trip is worth its money.' : 'Without a fixed cost, s is just one below S.'}`; }; b.append(legend([['Order', 'var(--hot)'], ['Wait', 'var(--navy)'], ['Lowest point S', 'var(--teal)']]), say); controls(b, range('Cost of an order', { min: 0, max: 60, step: 5, value: 30, show: v => v + ' euros' }, v => { K = v; go(); })); go(); },
    rounds(b) { figure(b, 'The rule is faster than the number', 'Value iteration. The cost V(0) comes to rest at 1,302.'); const N = [1, 2, 3, 4, 5, 6, 8, 10, 20, 50, 100, 200, 400, 800, 1600], S = (() => { let V = Array(21).fill(0); const o = {}; for (let i = 1; i <= 1600; i++) { const q = round(V, 30, .99); V = q.V; if (N.includes(i)) o[i] = [V[0], q.y]; } return o; })(); let k = 0; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 280, w => { const F = frame(w, 280, [0, Math.log10(1600), [0, 1, 2, 3], 'rounds', v => fmt(10 ** v)], [0, 1400, [0, 400, 800, 1200], 'V(0)'], 42), X = n => F.X(Math.log10(n)); return F.grid + `<path d="M${F.X(0)} ${F.Y(1301.75)}H${F.X(Math.log10(1600))}" stroke="var(--ink)" stroke-dasharray="6 5"/><path d="M${N.map(n => `${X(n)} ${F.Y(S[n][0])}`).join('L')}" fill="none" stroke="var(--navy)" stroke-width="3"/>` + N.map((n, i) => `<circle cx="${X(n)}" cy="${F.Y(S[n][0])}" r="${i === k ? 9 : 5}" fill="var(--${n >= 6 ? 'teal' : 'hot'})"/>`).join(''); }, 'A curve that rises to a dashed line', true), go = () => { draw(); const n = N[k], [v, y] = S[n], s = y.reduce((a, q, x) => q > x ? x : a, -1); say.innerHTML = `Round ${fmt(n)}: V(0) = ${fmt(v, 1)}. Rule: order at ${s} or below, up to ${y[0]}. ${n >= 6 ? `<b>The rule is right</b>${n < 800 ? `, but the number is still ${pc(1 - v / 1301.75)} too low.` : ', and the number, too.'}` : 'The rule still changes.'}`; }; b.append(legend([['Rule not yet right', 'var(--hot)'], ['Rule right', 'var(--teal)']]), say); controls(b, range('Rounds', { min: 0, max: N.length - 1, value: 0, show: v => fmt(N[v]) }, v => { k = v; go(); })); go(); },
    wear(b) { figure(b, 'Stop in time, but not too early', 'Cost per day of the rule "service at wear w".'); let s = 400, k = 1000; const say = el('<p class="say" role="status"></p>'), C = () => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(w => wearCost(w, s, k)), draw = plot(b, 290, w => { const c = C(), m = Math.max(...c.map(x => x[0])), top = [20, 40, 60, 100, 150, 200, 300, 500].find(t => t >= m * 1.07) || 600, i = c.map(x => x[0]).indexOf(Math.min(...c.map(x => x[0]))), F = frame(w, 290, [.4, 10.6, [], ''], [0, top, [0, .25, .5, .75, 1].map(t => t * top), 'euros a day'], 40), bw = (F.X(1) - F.X(0)) * .74; return F.grid + c.map((x, j) => { const X = F.X(j + 1) - bw / 2, a = x[2] * s; return `<rect x="${X}" y="${F.Y(a)}" width="${bw}" height="${F.Y(0) - F.Y(a)}" fill="var(--teal)"/><rect x="${X}" y="${F.Y(x[0])}" width="${bw}" height="${F.Y(a) - F.Y(x[0])}" fill="var(--hot)"/><text x="${F.X(j + 1)}" y="${F.Y(x[0]) - 7}" text-anchor="middle" font-weight="${j === i ? 800 : 500}">${fmt(x[0], 0)}</text><text x="${F.X(j + 1)}" y="${F.Y(0) + 18}" text-anchor="middle" font-weight="${j === i ? 800 : 500}">${j === 9 ? 'never' : j + 1}</text>`; }).join(''); }, 'Stacked bars for ten rules', true), go = () => { draw(); const c = C(), v = c.map(x => x[0]), i = v.indexOf(Math.min(...v)); say.innerHTML = `Best: ${i === 9 ? '<b>no service at all</b>' : `<b>service at wear ${i + 1}</b>`}, ${fmt(v[i], 1)} euros a day. Then the machine is broken on ${pc(c[i][1], 1)} and in service on ${pc(c[i][2], 1)} of the days. Without any service: ${fmt(v[9], 1)} euros.`; }; b.append(legend([['Service', 'var(--teal)'], ['Broken days', 'var(--hot)']]), say); controls(b, range('Service', { min: 50, max: 1000, step: 50, value: s, show: v => v + ' euros' }, v => { s = v; go(); }), range('Broken day', { min: 500, max: 5000, step: 500, value: k, show: v => fmt(v) + ' euros' }, v => { k = v; go(); })); go(); },
    jackets(b) { figure(b, 'The best price for each day and stock', 'Rows: jackets that are left. Columns: days until the end.'); const { V, A } = JACKETS(), C = { 100: 'navy', 80: 'blue', 60: 'teal', 40: 'hot' }; let n = 40, k = 10; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 300, w => { const L = 26, cw = (w - L - 6) / 60, rh = 21; let o = ''; for (let d = 1; d <= 60; d++) for (let j = 1; j <= 12; j++) o += `<rect x="${L + (60 - d) * cw}" y="${(j - 1) * rh + 4}" width="${cw + .3}" height="${rh - 1}" fill="var(--${C[A[d][j]]})"/>`; for (let j = 1; j <= 12; j += w < 480 ? 1 : 1) o += `<text x="${L - 7}" y="${(j - 1) * rh + 19}" text-anchor="end">${j}</text>`; for (const d of [60, 50, 40, 30, 20, 10, 1]) o += `<text x="${L + (60 - d + .5) * cw}" y="${12 * rh + 22}" text-anchor="middle">${d}</text>`; return o + `<rect x="${L + (60 - n) * cw - 3}" y="${(k - 1) * rh + 1}" width="${cw + 6}" height="${rh + 5}" fill="none" stroke="var(--ink)" stroke-width="3" rx="3"/><text x="${w - 6}" y="${12 * rh + 42}" text-anchor="end">days left</text>`; }, 'A map with areas for each price', true), go = () => { draw(); const d = V[n - 1][k] - V[n - 1][k - 1]; say.innerHTML = `${n} ${n > 1 ? 'days' : 'day'}, ${k} ${k > 1 ? 'jackets' : 'jacket'}: take <b>${A[n][k]} euros</b>. All together they will bring ${fmt(V[n][k], 0)} euros on average. If you sell one today, you give away ${fmt(d, 0)} euros of the future.`; }; b.append(legend(PRICES.slice(0, 3).map(p => [p + ' euros', `var(--${C[p]})`])), say); controls(b, range('Days left', { min: 1, max: 60, value: n, show: v => v }, v => { n = v; go(); }), range('Jackets', { min: 1, max: 12, value: k, show: v => v }, v => { k = v; go(); })); go(); },
    pipeline(b) { figure(b, 'The best order for each pair', 'Rows: stock now. Columns: what arrives next week. An order arrives in two weeks.'); let k = 0; const say = el('<p class="say" role="status"></p>'), O = (x, q) => k ? pos(7 - x - q) : PIPE[x][q], draw = plot(b, 300, w => { const L = 34, cw = Math.min(70, (w - L) / 7), rh = 32; let o = ''; for (let q = 0; q < 7; q++) o += `<text x="${L + cw * (q + .5)}" y="16" text-anchor="middle" font-weight="650">${q}</text>`; for (let x = 0; x < 8; x++) { o += `<text x="14" y="${44 + x * rh}" text-anchor="middle" font-weight="650">${x}</text>`; for (let q = 0; q < 7; q++) { const v = O(x, q); o += `<rect x="${L + cw * q + 1.5}" y="${24 + x * rh}" width="${cw - 3}" height="${rh - 3}" rx="3" fill="${v ? `var(--${k ? 'hot' : 'teal'})` : 'none'}" stroke="var(--line)" opacity="${v ? Math.min(1, .5 + v / 7) : 1}"/>` + (v ? `<text x="${L + cw * (q + .5)}" y="${44 + x * rh}" text-anchor="middle" font-weight="750" style="fill:var(--bg)">${v}</text>` : `<text x="${L + cw * (q + .5)}" y="${44 + x * rh}" text-anchor="middle" opacity=".75">0</text>`); } } return o; }, 'A grid of numbers', true), go = () => { draw(); say.innerHTML = k ? 'Fill up stock + on the way to 7: <b>6.38 euros a week</b>. With an empty shelf and nothing on the way, it orders 7 at once.' : 'Bellman: <b>6.28 euros a week</b>. Never more than 3 at once. It distinguishes between a piece that is here and one that is still on its way.'; }; b.append(say); controls(b, seg('Rule', [[0, 'Bellman'], [1, 'Fill up to 7']], 0, v => { k = +v; go(); })); go(); },
    learn(b) { figure(b, 'A slow student', 'Cost per week of the learned rule. Three programs with different luck. Dashed: the best rule, 12.84.'); let k = 1; const T = [1, 10, 100, 1000, 10000, 100000], C = ['teal', 'navy', 'hot'], say = el('<p class="say" role="status"></p>'), draw = plot(b, 290, w => { const F = frame(w, 290, [0, 5, [0, 1, 2, 3, 4, 5], 'years of experience', v => fmt(10 ** v)], [10, 44, [10, 20, 30, 40], 'euros a week'], 34); return F.grid + `<path d="M${F.X(0)} ${F.Y(12.84)}H${F.X(5)}" stroke="var(--ink)" stroke-width="2" stroke-dasharray="7 5"/>` + LEARN.map((l, j) => `<path d="M${l.slice(0, k + 1).map((v, i) => `${F.X(i)} ${F.Y(v)}`).join('L')}" fill="none" stroke="var(--${C[j]})" stroke-width="2.5"/>` + l.slice(0, k + 1).map((v, i) => `<circle cx="${F.X(i)}" cy="${F.Y(v)}" r="5.5" fill="var(--${C[j]})"/>`).join('')).join(''); }, 'Three lines that fall slowly', true), go = () => { draw(); say.innerHTML = `After ${fmt(T[k])} ${T[k] > 1 ? 'years' : 'year'}: ${LEARN.map(l => `<b>${fmt(l[k], 2)}</b>`).join(', ')} euros a week. ${k === 0 ? 'Three times as expensive as the best rule.' : k < 5 ? 'Sometimes it even becomes worse again: a rare week has changed a number.' : 'Now all three have nearly found the rule (1, 9).'}`; }; b.append(say); controls(b, range('Experience', { min: 0, max: 5, value: 1, show: v => fmt(T[v]) + (v ? ' years' : ' year') }, v => { k = v; go(); })); go(); },
    year(b) { figure(b, 'Perfect for last year', 'Cost of one year for 164 real products, in pounds.'); const R = [[['Rule of thumb', 19179, 'navy'], ['Bellman', 16470, 'teal']], [['Rule of thumb', 29512, 'navy'], ['Bellman, from year 1', 28757, 'teal'], ['Bellman, new every 13 weeks', 28021, 'teal'], ['Bellman, if year 2 were known', 22686, 'hot']]]; let k = 0; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 236, w => R[k].map(([t, v, c], i) => { const y = i * 56, W = v / 30000 * (w - 70); return `<text x="0" y="${y + 14}" font-weight="650">${t}</text><rect x="0" y="${y + 21}" width="${W}" height="24" rx="3" fill="var(--${c})"/><text x="${W + 7}" y="${y + 39}" font-weight="700">${fmt(v)}</text>`; }).join(''), 'Bars for rules', true), go = () => { draw(); say.innerHTML = k ? 'New weeks: Bellman is only <b>3%</b> cheaper. The red bar shows what was missing: not a better rule, but better knowledge of the demand.' : 'The year with which both rules were calculated: Bellman is <b>14%</b> cheaper. Do not show this to anybody.'; }; b.append(say); controls(b, seg('Test', [[0, 'Year 1 (known)'], [1, 'Year 2 (new)']], 0, v => { k = +v; go(); })); go(); } } }; }
