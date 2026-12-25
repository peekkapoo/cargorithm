/* R3: duality and sensitivity. The workshop is the example of R0, the jams of R2, the furniture year of S10 and R1. All invented. The 77 foods are real (store-r2.js, source `sti`).
   STEPS: what one more hour of work in August costs in the year of S10 if the hall has 30 places, solved with HiGHS in steps of 10 hours. */
{ const R = String.raw, { sum, mean } = Stat,
  plain = (x, d = 0) => fmt(x, d).replace(/,/g, '').replace('−', '-'), pc = (x, d = 0) => fmt(x * 100, d) + '%',
  tab = (h, rows) => `<div class="scroll"><table><thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,
  code = s => `<pre class="ex"><code>${s}</code></pre>`, NP = 'import numpy as np\n',
  /* from this number of extra August hours on, one more hour costs so much (thousand VND) */
  STEPS = [[-3000, 92.5], [-2720, 100.5], [-2030, 108], [-1820, 119.25], [-960, 120], [240, 128], [1840, 132], [3040, 140], [4640, 144], [5840, 152], [7440, 156], [8640, 164], [10240, 168], [11440, 180], [12640, 192], [13840, 204]], END = 15040, BASE = 4198.16,
  priceAt = k => STEPS.filter(s => s[0] <= k).at(-1)[1], costAt = k => { let c = BASE; const part = (lo, hi) => STEPS.reduce((a, [s, p], i) => { const e = i + 1 < STEPS.length ? STEPS[i + 1][0] : END; return a + Math.max(0, Math.min(hi, e) - Math.max(lo, s)) * p; }, 0) / 1000; return k >= 0 ? c + part(0, k) : c - part(k, 0); },
  /* prices of the nutrients that one dollar buys, from the dual of the diet. Per unit and day, in dollars */
  PILL = [['Calories', 3, '1,000 kcal', .00876515], ['Calcium', .8, 'g', .03173771], ['Vitamin A', 5, '1,000 IU', .00040023], ['Vitamin B2', 2.7, 'mg', .01635803], ['Vitamin C', 75, 'mg', .00014412]], YEAR = 365.25,
  /* a small model of two bags: money of a plan, bill of an offer */
  plan = (x, y) => 400 * x + 600 * y, offer = (a, b) => 90 * a + 100 * b, fits = (x, y) => x + 3 * y <= 90 && 2 * x + 2 * y <= 100, fair = (a, b) => a + 2 * b >= 400 && 3 * a + 2 * b >= 600,
  /* best money with c hours of cutting */
  best = c => c <= 0 ? 0 : c <= 50 ? 400 * c : c <= 150 ? 20000 + 100 * (c - 50) : 30000, slope = c => c < 50 ? 400 : c < 150 ? 100 : 0;
Lessons.r3 = { code: 'R3', title: 'Duality and sensitivity', cpim: null, lead: 'Behind every plan stands a second problem, which nobody has asked for. In it, nobody makes anything. Somebody only looks for fair prices. Both problems have the same answer, and this small wonder tells you what one more hour is worth, proves that a plan cannot be beaten, and shows two departments why they argue.', strands: ['math', 'sc', 'data'],
  days: [
    ['Somebody wants to buy your hours', ['neighbor', 'ruler', 'same', 'drill1'], 60, 'You will look at your workshop with the eyes of a buyer, and find the second problem behind the first.'],
    ['Write the mirror', ['turn', 'signs', 'pill', 'drill2'], 70, 'You will write down the mirror of any linear program, and buy a whole diet as pills.'],
    ['A proof in one line', ['weak', 'strong', 'impossible', 'guard', 'drill3'], 75, 'You will prove that a plan is the best one, or that no plan exists, and catch a smuggler with the same theorem.'],
    ['What is left over costs nothing', ['slack', 'solve', 'judge', 'drill4'], 65, 'You will find a plan from prices alone, and test the plan of a colleague without a solver.'],
    ['One more, and one more', ['stairs', 'bend', 'august', 'both', 'drill5'], 75, 'You will see how the price of an hour climbs, and prove that it can never fall when things get tighter.'],
    ['Prices at work', ['new', 'tug', 'buy', 'drill6'], 70, 'You will judge a new product in a minute, and let two departments share a machine without a meeting.'],
    ['Read the report', ['together', 'whole', 'report', 'drill7'], 65, 'You will know when a price is a promise, when it is only a limit, and when it does not exist.']],
  sections: [
  /* ================= Part 1 ================= */
  { id: 'neighbor', lens: 'sc', title: 'An offer from next door', html: R`
<p>You have met the same numbers three times: in R0 as the value of one more hour, in R1 as a price in the report of the solver, in R2 as a gift in the last line. Each time they were right, and nobody has said why. In this lesson you find out where they come from. It needs a small change of view. You stop asking what you can make, and you ask what your hours are worth.</p>
<p>You know the workshop with the two bags. 90 hours of cutting, 100 hours of sewing. A daypack brings 400, a travel bag 600 (thousand VND). In R0 and R2 you found the best plan: 30 daypacks and 20 travel bags, 24,000.</p>
<p>On Monday the neighbor comes in. He has a large order and not enough machines. "I do not want your bags," he says. "I want your hours. Rent me the whole workshop for this week. What do you want for one hour of cutting, and for one hour of sewing?"</p>
<p>Do not think about your costs. Think about what you <b>lose</b> if you say yes. One daypack needs 1 hour of cutting and 2 hours of sewing, and it brings 400. So these three hours together must bring at least 400, or you would rather make the daypack. Call the prices $a$ and $b$:</p>
$$a + 2b \ge 400$$
<p>And for the travel bag, with 3 hours of cutting and 2 hours of sewing:</p>
$$3a + 2b \ge 600$$
<p>These are your rules. If one of them is broken, you say no, because you have something better to do with these hours. If both are met, you do not lose anything by renting out.</p>
<div data-ask="0"></div>
<p>The neighbor thinks from the other side. He must pay for all 90 and all 100 hours, and he wants to pay as little as possible:</p>
$$\min\; 90a + 100b \qquad a + 2b \ge 400, \quad 3a + 2b \ge 600, \quad a, b \ge 0$$
<p>This is a linear program. It has the same six numbers of the table and the same four numbers around it as yours. But it is another question, and another person asks it.</p>` },
  { id: 'ruler', lens: 'math', title: 'Solve it with a ruler', html: R`
<p>Two unknowns, so take the picture of R0. This time the allowed region lies <b>above</b> the lines, and the money line should be as low as possible. Move the offer:</p>
<div data-fig="dual"></div>
<p>The best corner is where both rules are just met. Subtract the first from the second: $2a = 200$, so $a = 100$, and then $b = 150$. The neighbor pays</p>
$$90 \cdot 100 + 100 \cdot 150 = 24{,}000$$
<p>Exactly the money of your best plan. Not nearly. Exactly.</p>
<p>And look at the two prices. 100 for an hour of cutting, 150 for an hour of sewing. You have seen these numbers before: in R0, when you gave the workshop one more hour, and in R2, in the last line of the last dictionary. They were called shadow prices. Now you know what they are: <b>the prices at which you do not care whether you work or rent out</b>.</p>
<div data-ask="1"></div>` },
  { id: 'same', lens: 'math', title: 'Two people, one number', html: R`
<p>Is it an accident? Play both people at the same time. You choose a plan, he chooses an offer. Both must follow their rules.</p>
<div data-fig="gap"></div>
<p>Whatever you try, his bill is never below your money. If one of them moves in the right direction, the gap becomes smaller. When it is zero, both have reached the end, and nobody has to check anything else.</p>
<p>The second problem is called the [[dual::The mirror of a linear program. It looks for the prices of the limits. Its best value is the same as that of the original]], and the first one the [[primal::The original linear program, when you speak about it together with its dual]]. This lesson shows why the gap must close, and what you can do with it. It is much more than a nice picture. Solvers use the dual to know when they may stop. Economists use it to explain prices. And in stage 4, nearly every method for large problems is a trick with the dual.</p>
<div data-run="0"></div>` },
  { id: 'drill1', lens: 'math', title: 'Practice: fair prices', html: R`<div data-drills="0-3"></div>` },
  /* ================= Part 2 ================= */
  { id: 'turn', lens: 'math', title: 'Turn the table on its side', html: R`
<p>Put both problems side by side as tables. The rows of the first are the columns of the second:</p>
${tab(['', 'Daypack', 'Travel bag', 'Hours'], [['Cutting', '1', '3', '<b>90</b>'], ['Sewing', '2', '2', '<b>100</b>'], ['Money', '<b>400</b>', '<b>600</b>', '']])}
<p>Read the table <b>across</b>, and you get your limits: $x + 3y \le 90$. Read it <b>down</b>, and you get his rules: $a + 2b \ge 400$. The hours on the right side of your problem are the prices in his goal, and your money is the right side of his rules.</p>
<p>With the matrices of T12, two lines are enough:</p>
$$\max\; c^\top x \quad Ax \le b,\; x \ge 0 \qquad\longleftrightarrow\qquad \min\; b^\top y \quad A^\top y \ge c,\; y \ge 0$$
<p>Go through this slowly. Each <b>limit</b> of the primal becomes a <b>variable</b> of the dual, because a limit needs a price. Each <b>variable</b> of the primal becomes a <b>rule</b> of the dual, because no activity may be worth more than its ingredients. And since the other person sits on the other side of the table, the largest becomes the smallest, $\le$ becomes $\ge$, and the table is turned.</p>
<p>If you make 5 products with 200 limits, the dual has 200 unknowns and 5 rules. Sometimes the mirror is much easier to solve than the original, and a solver may choose which one it takes.</p>
<p>Units help you to see if you have turned it correctly. $y$ must be "money per hour", because $b^\top y$ is hours times something, and the result is money.</p>
<div data-ask="2"></div>` },
  { id: 'signs', lens: 'math', title: 'What if a limit points the other way?', html: R`
<p>Real models have all kinds of rows. You do not have to learn a table by heart. Ask one question: <b>if this limit is relaxed, does my goal get better or worse?</b></p>
${tab(['In a problem with max', 'Price', 'Why'], [['$\\le$ : at most 90 hours', '$y \\ge 0$', 'One more hour can only help'], ['$\\ge$ : at least 30 cabinets', '$y \\le 0$', 'One more forced cabinet can only hurt'], ['$=$ : exactly 500', '$y$ free', 'More can help or hurt. Nobody knows before'], ['a variable that may be negative', 'rule with $=$', 'You can go in both directions, so its value must fit exactly']])}
<p>Take the week of the furniture factory from R1, with the 30 cabinets for the hotel:</p>
$$\max\; 2157x + 1248y + 2555z \qquad 2x + y + 3z \le 1000, \quad 2x + 4y + 5z \le 1900, \quad z \ge 30$$
<p>Three limits, so three prices: $h$ for an hour, $w$ for a board, $k \le 0$ for the promise to the hotel. Its dual:</p>
$$\min\; 1000h + 1900w + 30k \qquad \begin{aligned} 2h + 2w &\ge 2157 \\ h + 4w &\ge 1248 \\ 3h + 5w + k &\ge 2555 \end{aligned}$$
<p>Desks and shelves are made, so the first two rules are met exactly (you will see why in Part 4): $h = 1022$ and $w = 56.5$. The ingredients of a cabinet are worth $3 \cdot 1022 + 5 \cdot 56.5 = 3{,}348.5$, and it brings only 2,555. So $k = -793.5$. <b>Each cabinet for the hotel costs you 793,500 VND</b>, although it has a price and a profit in every report. This is what the dual can see and an accountant cannot.</p>
<div data-ask="3"></div>
<div data-run="1"></div>` },
  { id: 'pill', lens: 'sc', title: 'The man with the pills', html: R`
<p>The mirror always tells a story. In R2 you found the cheapest food for a year: 39.69 dollars in the prices of 1939. Now look at the diet from the other side.</p>
<p>A man sells pills. One kind with 1,000 calories, one with calcium, one with vitamin C, and so on, nine kinds. He may choose the prices. But his customers can also go to the market. For each of the 77 foods they compare: "For one dollar of beans I get so much of this and that. What would I pay for the same as pills?" If the pills are more expensive than the beans, they buy the beans. So he has 77 rules, one for each food, and he wants to earn as much as possible from a person who needs the daily minimum.</p>
$$\max\; \sum_k n_k\, p_k \qquad \sum_k v_{fk}\, p_k \le 1 \;\text{ for each food } f, \quad p \ge 0$$
<div data-run="2"></div>
${tab(['Pill', 'Needed per day', 'Price per unit, cents', 'A year, dollars'], PILL.map(([n, a, u, p]) => [n, `${fmt(a, a % 1 ? 1 : 0)} ${u.replace('1,000 kcal', '× 1,000 kcal').replace('1,000 IU', '× 1,000 IU')}`, fmt(p * 100, 3), fmt(a * p * YEAR, 2)]))}
<p>He earns ${fmt(sum(PILL.map(q => q[1] * q[3])) * YEAR, 2)} dollars a year. The same number again. And the other four pills, protein, iron, vitamin B1 and niacin, he must give away <b>for nothing</b>. Why? Who eats enough beans and flour for the calories has more than enough protein already. Nobody pays for something of which he has too much.</p>
<p>So the dual tells you which needs really make the diet expensive. In 1939, the most expensive one was vitamin B2, a substance that most people had never heard of.</p>
<div data-ask="4"></div>
<div data-ask="5"></div>` },
  { id: 'drill2', lens: 'math', title: 'Practice: write the dual', html: R`<div data-drills="4-8"></div>` },
  /* ================= Part 3 ================= */
  { id: 'weak', lens: 'math', title: 'Why the bill can never be smaller', html: R`
<p>You have now seen three pairs of problems with the same value: bags, furniture and food. Three examples are no proof. Perhaps the fourth one is different.</p>
<p>Take any plan $x$ that keeps your limits, and any offer $y$ that is fair. Compare the money of the plan with the bill, and put the used hours in between:</p>
$$\underbrace{c^\top x}_{\text{your money}} \;\le\; \underbrace{(A^\top y)^\top x}_{\text{ingredients of the plan at his prices}} \;=\; \underbrace{y^\top (A x)}_{\text{used hours at his prices}} \;\le\; \underbrace{y^\top b}_{\text{his bill}}$$
<ul><li>The first step: each product is worth at most its ingredients, because the offer is fair, and $x \ge 0$.</li><li>The middle: it is the same sum, added first by product and then by hour (T12).</li><li>The last step: you use at most the hours that are there, and prices are not negative. $\blacksquare$</li></ul>
<p>This is called [[weak duality::Every plan of the primal is worth at most as much as every fair price list of the dual]]. The proof is one line, and it is one of the most useful lines in this course. It turns prices into a <b>certificate</b>:</p>
<p class="key">If somebody shows you a plan and a price list with the same value, the plan is the best one. You do not have to trust him, his solver or his computer. You only have to add.</p>
<p>And if the values differ by 3%, the plan is at most 3% away from the best one. This is where the "bound" of project 3 came from.</p>
<div data-ask="6"></div>
<div data-ask="7"></div>` },
  { id: 'strong', lens: 'math', title: 'Why the gap always closes', html: R`
<p>Weak duality says that the two numbers cannot cross. It does not say that they meet. For this you need the simplex method. Look again at the last dictionary of R2:</p>
$$z = 24{,}000 - 100\,s - 150\,t$$
<p>$s$ and $t$ are the free hours of cutting and sewing. Take the numbers in front of them, with the sign turned: $a = 100$, $b = 150$. Now put $s = 90 - x - 3y$ and $t = 100 - 2x - 2y$ into this line, and sort by $x$ and $y$:</p>
$$z = \underbrace{24{,}000 - 90a - 100b}_{\text{must be } 0} + \underbrace{(a + 2b)}_{\text{must be } 400} x + \underbrace{(3a + 2b)}_{\text{must be } 600} y$$
<p>But $z$ is $400x + 600y$, for all $x$ and $y$. So the constant must be zero, and this says $90a + 100b = 24{,}000$. The bill is equal to the money.</p>
<p>Does it always work? Let the last dictionary be $z = v - \sum_i y_i s_i - \sum_j d_j x_j$. The simplex method stops only when no coefficient is positive, so all $y_i \ge 0$ and all $d_j \ge 0$. Put in $s = b - Ax$ and compare with $z = c^\top x$:</p>
$$v = y^\top b \qquad\text{and}\qquad A^\top y - d = c$$
<p>The first says that the bill is equal to the money. The second says $A^\top y \ge c$, because $d \ge 0$: the prices are fair. And R2 has proved that the method always ends if you choose with Bland's rule. $\blacksquare$</p>
<p>This is [[strong duality::If a linear program has a best plan, its dual has one, too, and both have the same value]]. The simplex method solves both problems in one walk. It looks for a plan, and when it is finished, the prices lie on the table as well.</p>
<p>The history of this theorem is one afternoon. On 3 October 1947 the young George Dantzig visited John von Neumann in Princeton and began to explain his problem slowly. Von Neumann, impatient, asked him to come to the point. Dantzig wrote it on the blackboard in less than a minute. "Oh, that!" said von Neumann, and then he talked for an hour and a half about the theory of a problem that he had never seen before. He had just finished a book about games and guessed that both were the same thing. That day Dantzig heard the word duality for the first time. {{dan82}}</p>
<div data-ask="8"></div>` },
  { id: 'impossible', lens: 'math', title: 'Prove that something is impossible', html: R`
<p>In R1 two rules fought each other, and the solver said "infeasible". Must you believe it? With a plan you can check. But how do you check that there is <b>no</b> plan? You cannot try them all.</p>
<p>Take prices again. Somebody wants $x, y \ge 0$ with</p>
$$x + 2y \le 10 \qquad 3x + y \le 12 \qquad x + y \ge 8$$
<p>Multiply the first rule by 2, the second by 1, and add: $5x + 5y \le 32$. So $x + y \le 6.4$. But the third rule wants at least 8. Finished. Three small numbers, 2, 1 and 5, are a complete proof that nobody will ever find such a plan.</p>
<p>The theorem behind it is older than the computer. Farkas proved it in 1902: for each system of linear rules, <b>exactly one</b> of two things exists. Either a plan, or a set of weights that adds the rules to nonsense like $0 \ge 1$. {{far}} There is no third case, no "perhaps". It follows from strong duality: ask for the plan that breaks the rules as little as possible (R2). If the best one still breaks them, the prices of this problem are the weights.</p>
<p>So when a solver says "infeasible", ask it for the weights. They name the rules that fight, and how strongly. All other rules have the weight 0, and you can forget them.</p>
<div data-ask="9"></div>` },
  { id: 'guard', lens: 'math', title: 'Catch the smuggler', html: R`
<p>Now von Neumann's guess. A customs officer has two roads and one team. Every night a smuggler takes one of them. By the harbor road he can carry goods for 8, by the mountain road for 4 (thousand dollars). If the team stands there, he loses everything and earns 0.</p>
${tab(['The smuggler earns', 'Team at the harbor', 'Team in the mountains'], [['He takes the harbor road', '0', '8'], ['He takes the mountain road', '4', '0']])}
<p>If the team always stands at the harbor, he will take the mountains. If it changes every second night, he will notice. The officer must <b>throw dice</b>. With which probability $p$ should the team be at the harbor?</p>
<p>Before you calculate, move the slider and look for the point at which it does not matter any more which road he takes.</p>
<div data-fig="guard"></div>
<p>The smuggler sees your habit and chooses the better road. So you choose $p$ so that the better road is as bad as possible: $8(1-p) = 4p$, so $p = \frac23$. He earns $\frac83$ on average, on both roads.</p>
<p>And now his side. He also throws dice, and takes the harbor with probability $q$. He earns at least the smaller of $4(1 - q)$ and $8q$. He wants it to be large: $q = \frac13$, and he is sure of $\frac83$. <b>The same number.</b> The officer can hold him down to it, and he can be sure of it. Neither can do better.</p>
<p>Both questions are linear programs, and each is the dual of the other. For two players, this is von Neumann's theorem about games from 1928. {{neu}} The most valuable road is used less often than you think, because everybody knows that it is watched. Companies use the same idea when they decide which containers, invoices or suppliers they check.</p>
<div data-ask="10"></div>
<div data-run="3"></div>` },
  { id: 'drill3', lens: 'math', title: 'Practice: bounds and proofs', html: R`<div data-drills="9-13"></div>` },
  /* ================= Part 4 ================= */
  { id: 'slack', lens: 'math', title: 'Too much of it, and it is free', html: R`
<p>Look once more at the one-line proof. If both values are equal, there is no room for the two signs $\le$. Both steps must be equal signs. What does this mean?</p>
<p>The last step was $y^\top(Ax) \le y^\top b$. The difference is a sum: price times free hours, for each limit. No part of it is negative. If the sum is zero, <b>each part</b> is zero:</p>
$$y_i \cdot (b - Ax)_i = 0 \qquad\text{for each limit } i$$
<p>And from the first step in the same way:</p>
$$x_j \cdot (A^\top y - c)_j = 0 \qquad\text{for each product } j$$
<p>In words, and these two sentences are worth more than the formulas:</p>
<ul><li><b>If something is left over, its price is zero.</b> If it has a price, nothing is left.</li><li><b>If you make a product, it earns exactly the value of its ingredients.</b> If it earns less, you do not make it.</li></ul>
<p>Mathematicians call it [[complementary slackness::In a best plan, each limit has free room or a price, but not both. The same for each product and its loss]]. You have met both sentences long before this lesson. The free protein of the pill man was the first. The two exact rules of the desks and shelves were the second.</p>
<p>Also the other direction is true: a plan and a price list that keep all rules and both sentences are the best ones. So these conditions are a complete test.</p>
<div data-ask="11"></div>` },
  { id: 'solve', lens: 'math', title: 'From prices to a plan', html: R`
<p>The three jams of R2: $a$, $b$, $c$ hundred jars, money in million VND.</p>
$$\max\; 4a + 5b + 3c \qquad b + 2c \le 6, \quad 2a + 2b \le 16, \quad a + b + c \le 10$$
<p>Somebody tells you only the prices of the three machines: 1, 1.5 and 1. Can you find the plan?</p>
<p>All three prices are positive, so nothing is left over. Three equations:</p>
$$b + 2c = 6 \qquad 2a + 2b = 16 \qquad a + b + c = 10$$
<p>From the second, $a + b = 8$. Then the third says $c = 2$, the first $b = 2$, and so $a = 6$. The money is $24 + 10 + 6 = 40$. The bill is $6 \cdot 1 + 16 \cdot 1.5 + 10 \cdot 1 = 40$. Equal, so this is the best plan. No simplex method, no computer: a system of equations (T13).</p>
<p>In large companies this is a daily trick. Yesterday's prices are nearly right today. If you know which machines are full, the hard part of the problem is done.</p>
<div data-run="4"></div>` },
  { id: 'judge', lens: 'sc', title: 'Test a plan of somebody else', html: R`
<p>A colleague shows you a plan for the jams: $a = 4$, $b = 4$, $c = 1$. "The best one," he says. Its money is $16 + 20 + 3 = 39$. You have a pencil and two minutes.</p>
<ol><li>Which limits are full? $b + 2c = 6$: full. $2a + 2b = 16$: full. $a + b + c = 9$, and there is room for 10: <b>free</b>. So the third price must be 0.</li><li>All three jams are made, so three rules must be met exactly: $2y_2 + y_3 = 4$, $\;y_1 + 2y_2 + y_3 = 5$, $\;2y_1 + y_3 = 3$.</li><li>With $y_3 = 0$: $y_2 = 2$, then $y_1 = 1$. But the last rule says $2y_1 = 3$. Impossible.</li></ol>
<p>No price list fits to this plan. So it is not the best one, and you have proved it without knowing a better plan. If you say this in a friendly way, you have saved the company a million.</p>
<p>Turned around, it also works. If the prices exist and are fair, you can sign the plan.</p>
<div data-ask="12"></div>
<div data-essay="0"></div>` },
  { id: 'drill4', lens: 'math', title: 'Practice: free or tight?', html: R`<div data-drills="14-17"></div>` },
  /* ================= Part 5 ================= */
  { id: 'stairs', lens: 'math', title: 'How long is the price valid?', html: R`
<p>All prices so far were prices for the <b>next</b> hour. A manager never buys one hour.</p>
<p>One more hour of cutting brings 100. Then 1,000 more hours bring 100,000? Of course not. At some point you have more cutting than you can sew. Change the hours of cutting and watch both pictures:</p>
<div data-fig="stairs"></div>
<p>The first picture shows the best money for each number of hours. It is made of straight pieces, and it bends only downwards. The second one shows the price of the next hour. It is a staircase that goes down: 400, then 100, then 0.</p>
<p>Each step has its reason. Below 50 hours, cutting is the only bottleneck, so every hour makes a daypack. Between 50 and 150, both machines are full. Now one more hour of cutting can only change half a daypack into half a travel bag, and this brings 100. Above 150, sewing alone is full, and more cutting is worth nothing.</p>
<p>So a shadow price is the <b>slope</b> of this curve (T7), and it is valid until the next bend. The report of a solver shows these ends as "allowable increase" and "allowable decrease".</p>
<div data-ask="13"></div>` },
  { id: 'bend', lens: 'math', title: 'Why the stairs only go down', html: R`
<p>The first hours go to the best use, the next ones to the second best. This feels right. But is it always true, for 500 machines? Here duality gives a very short proof.</p>
<p>The money with the hours $b$ is the smallest bill: $z(b) = \min_y\; b^\top y$ over all fair price lists $y$. The fair price lists do not depend on $b$! And by R2, it is enough to look at the corners of this region, $y^1, y^2, \dots, y^K$. So</p>
$$z(b) = \min\{\, b^\top y^1,\; b^\top y^2,\; \dots,\; b^\top y^K \,\}$$
<p>Each of them is a straight line in $b$. The smallest of several straight lines bends only downwards. $\blacksquare$ In our workshop the lines are $400c$, $100c + 15{,}000$ and $30{,}000$, one for each corner of the neighbor.</p>
<p>With the word of T8, $z$ is [[concave::A curve that bends downwards, like a hill. Every straight line between two of its points lies below it or on it]]. The economist calls it "decreasing returns", and he sees it as a law of nature. Here it follows from adding and multiplying. In the same way you can show: if a <b>price</b> of a product rises, the money grows along a curve that bends <b>upwards</b>, because it is the largest of many lines, one for each plan.</p>
<p>For a problem with a minimum everything is turned: the cost of a tighter wish climbs, and it climbs faster and faster.</p>
<div data-ask="14"></div>` },
  { id: 'august', lens: 'sc', title: 'The stairs of August', html: R`
<p>Back to the furniture year. In R1 an hour in August cost 120 thousand VND. A new customer asks: "How much for 3,000 more hours of work in August? And for 10,000?" The hall has 30 places, so there can never be more than 30 people. We solved the year for each number of extra hours:</p>
<div data-fig="august"></div>
<p>From today on, the price climbs in 12 steps, and you can explain each of them. There are only two ways to get one more hour in August:</p>
<ul><li><b>Overtime</b> costs 120 per hour, plus 12 for each month that the hour waits in a finished desk. August 120, July 132, June 144, and so on until January: 204.</li><li><b>Hire somebody one month earlier.</b> His hour costs 80 (wages of 12.8 million for 160 hours), plus 12 for each month. April: 80 + 48 = 128. March 140, February 152, January 164.</li></ul>
<p>The solver takes them in the order of their price, like a good buyer. After ${fmt(END)} more hours, all months are full, and the next hour does not exist for any money. The model has no plan.</p>
<p>So never answer "120 per hour" to a large customer. The first 240 hours cost 120. 3,000 hours cost ${fmt(costAt(3000) - BASE)} million together, ${fmt((costAt(3000) - BASE) / 3)} thousand per hour. 10,000 hours cost ${fmt((costAt(10000) - BASE) / 10)} per hour, and the last ones ${fmt(priceAt(10000))}.</p>
<div data-run="5"></div>
<div data-ask="15"></div>` },
  { id: 'both', lens: 'math', title: 'A corner with two prices', html: R`
<p>What is the price exactly at a bend? Give the workshop a third machine for the zips: a daypack needs 4 minutes, a travel bag 2, and there are 160 minutes. The best plan is still (30, 20), and now all three limits are full: $30 + 60 = 90$, $60 + 40 = 100$, $120 + 40 = 160$.</p>
${tab(['Hours of cutting', 'Best money', 'Step'], [['89', '23,840', ''], ['90', '24,000', '+160'], ['91', '24,100', '+100']])}
<p>Take an hour away, and you lose 160. Add one, and you gain 100. Both are right. There is not one price here, but one for each direction. The corner is degenerate (R2): three borders meet in one point.</p>
<p>A solver shows only one price list, the one where it happened to stop. In a real model, nearly every best plan has such corners. So the rule for practice: <b>before you decide something with a shadow price, solve twice more</b>, with a little more and with a little less. It takes two seconds.</p>
<div data-ask="16"></div>` },
  { id: 'drill5', lens: 'math', title: 'Practice: up the stairs', html: R`<div data-drills="18-22"></div>` },
  /* ================= Part 6 ================= */
  { id: 'new', lens: 'sc', title: 'A new product in one minute', html: R`
<p>You understand the prices now. What are they good for on a Tuesday? For small questions that come every day, and for which nobody wants to solve a large model.</p>
<p>The designer has five ideas. For each she knows the hours and the money. Must you solve the model five times? No. You have prices for the ingredients:</p>
${tab(['Idea', 'Cutting', 'Sewing', 'Brings', 'Ingredients at 100 and 150', ''], [['Laptop sleeve', '1', '1', '230', '250', 'no'], ['Gym bag', '2', '1', '390', '350', '<b>+40</b>'], ['Rolltop', '2', '3', '640', '650', 'no'], ['Tote bag', '0.5', '0.5', '140', '125', '<b>+15</b>'], ['Duffel', '4', '3', '820', '850', 'no']])}
<p>The laptop sleeve brings 230. That is money. But its two hours are worth 250 in the bags that you would have to give up. The rolltop has the second largest price of all ideas, and it is a loss. Only the gym bag and the tote bag can improve the plan.</p>
<p>The number "brings minus ingredients" is the [[reduced cost::How much the goal changes if one unit of a variable that is 0 is forced into the plan]] of R2. A positive one means: let it in. Which of the two ideas is better? Per bag it is the gym bag. But a tote needs less of everything. The prices only say that both are worth a try. Now solve again.</p>
<p>This little calculation has a great future. In R13 there will be models with a billion possible products, for example all ways to cut a roll of paper. Nobody can write them down. But with the prices you can <b>search</b> for the best one. The method is called column generation.</p>
<div data-run="6"></div>
<div data-ask="17"></div>` },
  { id: 'tug', lens: 'sc', title: 'Two departments, one machine', html: R`
<p>A company has one press with 100 hours. Two departments want it. Each of them knows its own business and does not like to talk about it.</p>
${tab(['', 'First hours', 'Then', 'After that'], [['Department A', '40 hours, 25 per hour', '30 hours, 14 per hour', '0'], ['Department B', '50 hours, 20 per hour', '40 hours, 10 per hour', '0']])}
<p>Together they want 160. The head office could collect all numbers and build one large model. Or it can do something elegant: set a <b>price</b> for an hour, and let everybody decide alone. Is the machine too full? Raise the price. Is it empty? Lower it.</p>
<p>Play the head office. You see only the two bars and no reason for them. Find a price at which the machine is just full.</p>
<div data-fig="tug"></div>
<p>At a price between 10 and 14 they want 120 hours. Above 14, only 90. At exactly 14, department A does not care about its last 30 hours, and with 10 of them the machine is full. So 14 is the shadow price of the press in the large model. The head office has found it without knowing a single secret of the departments.</p>
<p>This is the idea of Dantzig and Wolfe from 1960: a large problem falls into small ones, and a few prices hold them together. {{dwo}} Economists see a market in it.</p>
<p>But look carefully, there is a catch. At 14, A is happy with 40 hours, with 50 and with 70. The price alone does not tell it to take 50. In linear models, the right price brings everybody to a point where he does not care, and then somebody must still say the number. So real companies need both: a price that makes people honest, and a plan that says who gets the last hours.</p>
<div data-ask="18"></div>` },
  { id: 'buy', lens: 'sc', title: 'Make it, buy it, or wait', html: R`
<p>Shadow prices also decide about offers from outside. The sewing hours in our workshop are worth 150. Three offers lie on the table:</p>
<p>A woman in the next street sews for 120 per hour. The answer is <b>yes</b>, as long as the price of 150 is valid. For how long is that? Up to 180 hours of sewing (you can find it like the 150 for cutting), so take at most 80 hours from her.</p>
<p>The second offer is a used sewing machine for 9,000, with 100 more hours a week. The first 80 hours bring $80 \cdot 150 = 12{,}000$ a week, the rest nothing. So it is paid after one week, but only if you find people for it.</p>
<p>The third is a customer who wants a repair, 3 hours of sewing for 400. In the bags, your 3 hours are worth 450. So <b>no</b>, except if you like the customer.</p>
<p>Now compare with the accountant. He knows that an hour of sewing costs 60 in wages. With his number the repair looks like a gain of 220, and the offer for 120 looks expensive. He is not stupid. His number answers another question: what did the hour cost us? The shadow price says: <b>what could the hour do for us?</b></p>
<p>For a decision about scarce things, only the second one counts. And for things that are not scarce, the price is 0, whatever the invoice says.</p>
<div data-ask="19"></div>
<div data-essay="1"></div>` },
  { id: 'drill6', lens: 'math', title: 'Practice: use the prices', html: R`<div data-drills="23-27"></div>` },
  /* ================= Part 7 ================= */
  { id: 'together', lens: 'math', title: 'When everything changes at once', html: R`
<p>The report says: cutting 100, sewing 150. Next week there will be 10 more hours of cutting and 20 fewer hours of sewing. Is the money $24{,}000 + 1{,}000 - 3{,}000 = 22{,}000$?</p>
<p>Perhaps. But one thing is sure, for changes of <b>any</b> size and in all numbers at once: it is <b>at most</b> 22,000. The old prices are still fair, because the products have not changed. Weak duality works with every fair price list, so</p>
$$z(b + \Delta) \;\le\; y^\top (b + \Delta) = z(b) + y^\top \Delta$$
<p>This is stronger than it looks. The old report gives you a limit for every future. "Even in the best case, 500 more hours of cutting bring at most 50,000." Often this is enough to end a discussion about an investment.</p>
<p>For a problem with a minimum it is the other way: the cost will be <b>at least</b> what the prices say. Our 3,000 hours in August cost at least 360 million. In truth it was ${fmt(costAt(3000) - BASE)}.</p>
<div data-ask="20"></div>` },
  { id: 'whole', lens: 'math', title: 'No prices for whole things', html: R`
<p>In R1 you told the solver that people must be whole numbers, and the prices disappeared. This is not a missing feature. Look at a truck with room for 10 tons and three machines of 4 tons, each worth 100. Two of them fit: 200.</p>
<p>With one more ton of room, there are still two machines, so this ton is worth 0. With two more tons, there are three machines, and the two tons together are worth 100. The first ton alone is worth nothing, and still the second one needs it.</p>
<p>The value is a staircase with <b>steps</b>, and not a line with bends. At most places the slope is 0, and at some it jumps. "What is one more ton worth?" has no good answer. "What are two more tons worth?" has one, but you must solve again.</p>
<p>In practice, people solve the model without the rule "whole", read the prices there, and use them as a hint. If the numbers are large, the hint is good. If you decide about one warehouse, throw the prices away. R4 will show what lives in the gap between the two models.</p>
<div data-ask="21"></div>` },
  { id: 'report', lens: 'sc', title: 'Say it to somebody who decides', html: R`
<p>Nobody in the meeting wants to hear "dual variable". But everybody understands these sentences:</p>
${tab(['In the report', 'In the meeting'], [['Price of sewing: 150, valid up to 180 hours', '"Each extra hour of sewing brings 150. After 80 more hours it brings nothing."'], ['Price of the storage limit: 0', '"More storage does not help us. We do not even use what we have."'], ['Price of the rule "30 cabinets": −793.5', '"The hotel costs us 794 per cabinet. Is the friendship worth it?"'], ['Reduced cost of the duffel: −30', '"The duffel would have to bring 850. At 820 every single one is a loss."'], ['Bound: 24,300, plan: 24,000', '"This plan is at most 1.3% away from perfect. I would stop here."']])}
<p>Before you say one of these sentences, ask yourself four questions:</p>
<ol><li><b>Which unit?</b> Per hour, per piece, per month? And in a model with a minimum, is a positive price good or bad?</li><li><b>How far is it valid?</b> One hour, or a thousand?</li><li><b>Is the corner degenerate?</b> Solve twice more, a little up and a little down.</li><li><b>What is not in the model?</b> The hour of sewing is worth 150 only if the bag is really sold.</li></ol>
<div data-essay="2"></div>` },
  { id: 'drill7', lens: 'math', title: 'Practice: read the report', html: R`<div data-drills="28-31"></div>` }],
  mine: [[R`Explain it`, R`Explain to a friend why something that is left over has the price zero, with an example from a kitchen or a wardrobe. Then explain the other sentence: what is made earns exactly the value of its ingredients.`], [R`Use it`, R`Your free hours this week are limited. What is the best thing that you could do with one more hour, and what is it worth to you? Use this price to judge the next request that somebody makes.`], [R`Doubt it`, R`A report says that one more hour of a machine is worth 150. The boss multiplies by 1,000 and wants to buy a second machine. Which two calculations do you make first, and what can you say for sure without any of them?`]],
  asks: [
    { q: 'The neighbor offers 120 for an hour of cutting and 130 for an hour of sewing. What do you do?', opts: [['You say no: the three hours of a daypack would bring only 380', '$120 + 2 \\cdot 130 = 380 < 400$. The travel bag would be fine: 620.'], ['You say yes: the travel bag is paid well', 'It is, but you would rather keep some hours for daypacks.'], ['You need to know your costs first', 'The 400 and the 600 already are the money after the material.']] },
    { q: 'He offers 100 and 150, exactly the best prices. What is true for you?', opts: [['You get the same money, whether you work or rent out', 'This is the meaning of a shadow price.'], ['Renting out is better, because you do not have to work', 'Perhaps for you as a person. The model does not count this.'], ['You lose the value of the 24,000', 'You receive exactly these 24,000 from him.']] },
    { q: 'A model with max has 12 products and 7 limits. What does its dual look like?', opts: [['7 prices and 12 rules', 'One price per limit, one rule per product.'], ['12 prices and 7 rules', 'The other way round. Products become rules.'], ['19 prices and no rules', 'The slack variables do not get prices of their own.']] },
    { q: 'The price of the rule "at least 30 cabinets" is −793.5. The hotel now wants 32. What happens to the profit?', opts: [['It falls by 1,587', 'Two more forced cabinets, each costs 793.5.'], ['It rises by 1,587', 'The sign says that a stronger rule hurts.'], ['Nothing, cabinets have a profit of 2,555 each', 'They use hours and boards that bring more in desks and shelves.']] },
    { q: 'The pill with vitamin B2 costs 1.636 cents per mg. The need rises from 2.7 to 2.8 mg a day. What does the diet cost more in a year?', opts: [['About 60 cents', '$0.1 \\cdot 1.636 \\cdot 365.25 = 59.8$ cents. The pill price is the shadow price of the need.'], ['Nothing, the food contains enough', 'Then the pill would be free.'], ['About 16 dollars', 'This is the price of the whole need, not of the change.']] },
    { q: 'Why is the pill with protein free, although protein is so important?', opts: [['The cheapest diet contains more protein than needed anyway', 'A price shows what is scarce, not what is important.'], ['The body does not need it', 'It needs 70 g a day. But you get this without trying.'], ['Protein was cheap in 1939', 'What counts is that it comes for free with the calories.']] },
    { q: 'Someone has a plan for 24,000 and says that 25,000 must be possible. What do you show him?', opts: [['The price list 100 and 150', 'It is fair, and the bill is 24,000. So no plan brings more.'], ['The report of the solver', 'He can doubt the solver. He cannot doubt an addition.'], ['Ten other plans that are all worse', 'Perhaps the eleventh is better.']] },
    { q: 'You have a plan with 5,000, and a fair price list with the bill 5,200. What do you know?', opts: [['The best value lies between 5,000 and 5,200', 'So your plan is at most 4% below the best one.'], ['The plan is not the best one', 'Perhaps it is, and the price list is not the best one.'], ['The price list is wrong', 'A larger bill is allowed. It only says less.']] },
    { q: 'Where do you find the dual prices in the last dictionary?', opts: [['In the last line, in front of the slack variables, with the sign turned', '$z = 24{,}000 - 100s - 150t$.'], ['In the column of constants', 'There you find the plan.'], ['Nowhere, you must solve the dual separately', 'The simplex method delivers both.']] },
    { q: 'The solver says "infeasible" for a model with 800 rules. What helps you most?', opts: [['The few rules whose weights are not zero', 'Together they already contain the contradiction. The other rules are innocent.'], ['A faster computer', 'The answer is a proof. It will not change.'], ['The last plan that it has tried', 'It breaks some rules, but these need not be the reason.']] },
    { q: 'The harbor becomes more valuable: the smuggler now earns 12 there. What does the officer do, and what does the smuggler do?', opts: [['The team is at the harbor more often, and the smuggler uses it less often', '$12(1-p) = 4p$ gives $p = \\frac34$. And $4(1-q) = 12q$ gives $q = \\frac14$.'], ['Both go to the harbor more often', 'It feels right for the smuggler, but he knows that he is expected there.'], ['The smuggler always takes the harbor', 'Then the team would always be there.']] },
    { q: 'A machine has 12 free hours in the best plan. What is one more hour of this machine worth?', opts: [['Nothing', 'There is already more than you can use.'], ['As much as the hours that you use', 'These hours have a value, but you have too many of them.'], ['It depends on the wage', 'The wage is what you pay. The question was what you get.']] },
    { q: 'In the plan of the colleague, one limit had free room. How did this help you?', opts: [['Its price must be 0, so there was one unknown less', 'Then two equations were enough to find a contradiction.'], ['It proves at once that the plan is bad', 'Many best plans have free room somewhere.'], ['It showed that he can make more of $c$', 'You did not have to look for a better plan at all.']] },
    { q: 'Cutting has 140 hours. A machine with 40 more hours costs 3,000 a week. Is it worth it?', opts: [['No, only the first 10 hours bring 100 each', 'At 150 hours the price falls to 0. So it brings 1,000.'], ['Yes, 40 · 100 = 4,000', 'The price of 100 is not valid for so many hours.'], ['Yes, more is always better', 'After 150 hours of cutting, sewing is the bottleneck.']] },
    { q: 'Which sentence is proved by "the smallest of several straight lines"?', opts: [['The next hour is never worth more than the last one', 'The curve bends only downwards, so its slope can only fall.'], ['The best plan is always a corner', 'True, but this comes from R0 and R2.'], ['Prices are never negative', 'This follows from the form of the limit, not from the curve.']] },
    { q: 'The August hour number 5,000 costs 144. Where does it come from?', opts: [['Overtime in June, and two months in stock', '$120 + 2 \\cdot 12 = 144$.'], ['A person who is hired in March', 'This hour costs $80 + 5 \\cdot 12 = 140$ and is already used.'], ['Overtime in August', 'It costs 120 and was the first to be used up.']] },
    { q: 'A report says "price 160" for cutting. You want to buy 10 hours. What do you do first?', opts: [['Solve again with 10 more hours', 'At a corner with two prices, 160 can be the price of losing an hour.'], ['Buy, if the hour costs less than 160', 'In our example each new hour brings only 100.'], ['Ask for the wages', 'They say what an hour costs, not what it brings.']] },
    { q: 'A new bag needs 1 hour of cutting and 3 hours of sewing and brings 560. Prices: 100 and 150. What now?', opts: [['Put it into the model: 560 is more than 550', 'It earns 10 more than its ingredients. How many to make is another question.'], ['Reject it: it needs too much sewing', 'Its sewing is already in the 550.'], ['Make only this bag', 'The prices change as soon as you make many of them.']] },
    { q: 'The head office sets the price 14, and department A asks: "Shall we take 40, 50 or 70 hours?" Why does the price not tell them?', opts: [['The last 30 hours bring exactly 14, so A does not care', 'In linear models this is normal at the right price. Somebody must still name the number.'], ['The price is wrong', 'It is the only price at which the machine can be exactly full.'], ['A has not understood its own numbers', 'A has understood them very well.']] },
    { q: 'An hour of storage work costs 50 in wages, and the shadow price of the storage hours is 0. Somebody offers to rent 5 hours of the storage team for 20 each. What is right?', opts: [['Accept. The team has free hours, so you lose nothing', 'The wages are paid in any case.'], ['Reject, 20 is less than 50', 'The 50 are gone, with or without the offer.'], ['Accept only at 50 or more', 'Then you would earn nothing with hours that lie around.']] },
    { q: 'Prices: 100 and 150, value 24,000. Next month cutting falls by 30 hours and sewing rises by 50. What can you say without a computer?', opts: [['The money will be at most 28,500', '$24{,}000 - 3{,}000 + 7{,}500$. The old prices are still fair, so this is a limit.'], ['The money will be exactly 28,500', 'Only if the same machines stay full. For large changes, it can be less.'], ['Nothing at all', 'Weak duality is valid for changes of any size.']] },
    { q: 'A truck model with whole boxes gives no shadow price. What do you do if the manager asks for the value of 2 more tons?', opts: [['Solve the model again with 2 more tons', 'It takes a few seconds, and the answer is exact.'], ['Take the price from the model without whole numbers', 'As a rough hint. For a few large boxes it can be far off.'], ['Say that there is no answer', 'There is one for each question. Only the slope does not exist.']] }],
  essays: [
    { q: 'A colleague from the sales department does not believe that 24,000 is the best possible result for the workshop. Convince him in 60 to 110 words. You may use the two prices, but no formula and no word like "dual".', min: 30, answer: R`<p>Let us give every hour a value: 100 for cutting and 150 for sewing. With these values, a daypack uses hours worth 400, and it brings 400. A travel bag uses hours worth 600, and it brings 600. So no bag brings more than the hours that it uses.</p><p>In a week we have 90 hours of cutting and 100 of sewing. Together they are worth 9,000 and 15,000, so 24,000. Whatever we make, we cannot use more hours than these. So we cannot earn more than 24,000. And we already have a plan that reaches this number. If we want more, we need more hours or another bag.</p>`, points: ['You showed that no product brings more than its hours are worth.', 'You added the value of all hours.', 'You said that the plan already reaches this limit.', 'He can check everything with a pocket calculator.'] },
    { q: 'The accountant writes: "One hour of sewing costs us 60. The external sewer wants 120. We refuse." Answer him in 70 to 120 words.', min: 30, answer: R`<p>Your 60 is right. It is what we pay for an hour of our own people. But the question today is another one: what do we lose if this hour is missing?</p><p>Our sewing machines are full. With one more hour we can turn a part of the travel bags into daypacks and earn 150 more. So we would pay 120 and get 150. The 60 are paid in any case, whatever we decide.</p><p>This is true for about 80 hours a week. After that, cutting is the bottleneck, and more sewing brings nothing. So I suggest that we buy 60 hours for one month and look at the result together.</p>`, points: ['You agreed that 60 is the correct cost.', 'You explained the difference between what an hour costs and what it brings.', 'You named the limit of 80 hours.', 'You ended with a small and safe next step.'] },
    { q: 'Write three sentences for a manager about one line of a report: "Limit: storage in August, 1,200 pallets. Price: 45 thousand VND per pallet and month. Valid from 1,050 to 1,310 pallets." Then add one question that you would ask before you rent more space. 50 to 100 words.', min: 25, answer: R`<p>Our storage is full in August, and it costs us money. Each additional place would save us 45 thousand VND in this month, because we could make more goods in the quiet months before. This is true for about 110 more places. After that, another limit stops us.</p><p>So if somebody offers us 100 places for less than 45 thousand each, we should take them for August, but not for the whole year.</p><p>My question: does the offer include the way there and back? The model does not know that pallets in another building must be moved twice.</p>`, points: ['You named the unit: per place and month.', 'You named the range (110 more places).', 'You said that the price is valid in August and not all year.', 'Your question is about something that is not in the model.'] }],
  runs: [
    { files: 1, task: 'Both people at once. The plan of the workshop is there. Write the problem of the neighbor: two prices, two rules, the smallest bill.', start: R`from model import Model

# you: a plan
me = Model("plan")
x, y = me.var("daypacks"), me.var("travel bags")
me.add(x + 3 * y <= 90, "cutting")
me.add(2 * x + 2 * y <= 100, "sewing")
me.max(400 * x + 600 * y)
me.solve()
print("plan ", x.value, y.value, " money", me.value)

# he: an offer
he = Model("offer")
a, b = he.var("cutting hour"), he.var("sewing hour")
he.add(                      , "daypack")
he.add(                      , "travel bag")
he.min(                      )
he.solve()
print("offer", a.value, b.value, " bill ", he.value)
print("prices that the solver found for you:", me.price("cutting"), me.price("sewing"))
print("prices that the solver found for him:", he.price("daypack"), he.price("travel bag"))`, check: R`
assert he.status == "optimal", "The offer has no best value. Look at the direction of the rules: at least."
assert abs(a.value - 100) < 1e-6 and abs(b.value - 150) < 1e-6, "A daypack needs 1 hour of cutting and 2 of sewing and brings 400."
assert abs(he.value - me.value) < 1e-6`, hint: '<code>a + 2 * b >= 400</code>, <code>3 * a + 2 * b >= 600</code>, and he pays for 90 and 100 hours.', answer: R`from model import Model

# you: a plan
me = Model("plan")
x, y = me.var("daypacks"), me.var("travel bags")
me.add(x + 3 * y <= 90, "cutting")
me.add(2 * x + 2 * y <= 100, "sewing")
me.max(400 * x + 600 * y)
me.solve()
print("plan ", x.value, y.value, " money", me.value)

# he: an offer
he = Model("offer")
a, b = he.var("cutting hour"), he.var("sewing hour")
he.add(a + 2 * b >= 400, "daypack")
he.add(3 * a + 2 * b >= 600, "travel bag")
he.min(90 * a + 100 * b)
he.solve()
print("offer", a.value, b.value, " bill ", he.value)
print("prices that the solver found for you:", me.price("cutting"), me.price("sewing"))
print("prices that the solver found for him:", he.price("daypack"), he.price("travel bag"))`, done: 'Look at the last two lines. Your shadow prices are his offer, and his shadow prices are your plan. The mirror of the mirror is the original.' },
    { files: 1, task: 'Write a function <code>dual(A, b, c)</code> for <code>max c·x, Ax ≤ b, x ≥ 0</code>. It returns the best value of the dual. Then the program tests it on 200 random problems.', start: R`import numpy as np
from scipy.optimize import linprog

def primal(A, b, c):
    return -linprog(-c, A_ub=A, b_ub=b).fun            # linprog looks for the smallest value

def dual(A, b, c):
    # min b·y   with   A^T y >= c,   y >= 0.   linprog knows only <=
    return linprog(     , A_ub=      , b_ub=      ).fun

rng = np.random.default_rng(1)
worst = 0
for _ in range(200):
    m, n = rng.integers(2, 9, 2)
    A, b, c = rng.integers(1, 9, (m, n)), rng.integers(10, 99, m), rng.integers(1, 30, n)
    worst = max(worst, abs(primal(A, b, c) - dual(A, b, c)))
print("largest gap in 200 problems:", worst)`, check: R`
A, b, c = np.array([[1, 3], [2, 2]]), np.array([90, 100]), np.array([400, 600])
assert abs(dual(A, b, c) - 24000) < 1e-6, "For the workshop, the dual should be 24000."
assert worst < 1e-6, "Some problems have a gap. Is the table turned (A.T)?"`, hint: 'Turn the signs of the rules: <code>A_ub=-A.T</code>, <code>b_ub=-c</code>. The goal is <code>b</code>.', answer: R`import numpy as np
from scipy.optimize import linprog

def primal(A, b, c):
    return -linprog(-c, A_ub=A, b_ub=b).fun            # linprog looks for the smallest value

def dual(A, b, c):
    # min b·y   with   A^T y >= c,   y >= 0.   linprog knows only <=
    return linprog(b, A_ub=-A.T, b_ub=-c).fun

rng = np.random.default_rng(1)
worst = 0
for _ in range(200):
    m, n = rng.integers(2, 9, 2)
    A, b, c = rng.integers(1, 9, (m, n)), rng.integers(10, 99, m), rng.integers(1, 30, n)
    worst = max(worst, abs(primal(A, b, c) - dual(A, b, c)))
print("largest gap in 200 problems:", worst)`, done: 'No gap in 200 problems. This is not a proof, but it is a good reason to look for one. You find it in the next part.' },
    { files: 1, task: 'Solve the problem of the pill man with the 77 foods of 1939. <code>gives</code> has one row per food: what one dollar buys. <code>need</code> is the daily need.', start: R`import numpy as np
import pandas as pd
from model import Model, total

foods = pd.read_csv("foods.csv")
pills = list(foods.columns[3:])                                  # nine nutrients
gives = foods[pills].to_numpy()
need = dict(zip(pills, [3, 70, 0.8, 12, 5, 1.8, 2.7, 18, 75]))

m = Model("pills")
price = m.vars("price", pills)
for f in range(len(foods)):
    m.add(                                                       , foods.food[f])
m.max(                                                           )
m.solve()

print("he earns", round(m.value * 365.25, 2), "dollars a year")
for k in pills:
    print(f"  {k:9} {100 * price[k].value:8.4f} cents")
print("foods that are exactly worth their dollar:")
for f in range(len(foods)):
    if m.price(foods.food[f]) > 1e-9:
        print(f"  {foods.food[f]:24} {365.25 * m.price(foods.food[f]):6.2f} dollars a year")`, check: R`
assert m.status == "optimal", "He could earn without limit. Is there a rule for each food?"
assert abs(m.value * 365.25 - 39.689) < 0.01, "The pills for one dollar of food may cost at most 1."`, hint: 'The rule for food f: <code>total(gives[f, j] * price[k] for j, k in enumerate(pills)) &lt;= 1</code>. The goal: <code>total(need[k] * price[k] for k in pills)</code>.', answer: R`import numpy as np
import pandas as pd
from model import Model, total

foods = pd.read_csv("foods.csv")
pills = list(foods.columns[3:])                                  # nine nutrients
gives = foods[pills].to_numpy()
need = dict(zip(pills, [3, 70, 0.8, 12, 5, 1.8, 2.7, 18, 75]))

m = Model("pills")
price = m.vars("price", pills)
for f in range(len(foods)):
    m.add(total(gives[f, j] * price[k] for j, k in enumerate(pills)) <= 1, foods.food[f])
m.max(total(need[k] * price[k] for k in pills))
m.solve()

print("he earns", round(m.value * 365.25, 2), "dollars a year")
for k in pills:
    print(f"  {k:9} {100 * price[k].value:8.4f} cents")
print("foods that are exactly worth their dollar:")
for f in range(len(foods)):
    if m.price(foods.food[f]) > 1e-9:
        print(f"  {foods.food[f]:24} {365.25 * m.price(foods.food[f]):6.2f} dollars a year")`, done: '39.69 dollars. And the last lines are the diet of R2: the shadow prices of his rules are the foods that you should buy. You have solved the diet without ever asking what to eat.' },
    { files: 1, task: 'The officer has a more difficult border: four roads and one team. If the team is on another road, the smuggler earns the value of his road. Find the probabilities <code>p</code> that keep his best road as low as possible.', start: R`from model import Model, total

value = {"harbor": 8, "mountain": 4, "bridge": 6, "tunnel": 1}

m = Model("officer")
p = m.vars("team at", value, high=1)
worst = m.var("he earns at most")                    # the value of his best road
m.add(total(p[r] for r in value) == 1)
for r in value:
    m.add(                                           , r)
m.min(worst)
m.solve()
print("he earns", round(worst.value, 3))
for r in value:
    print(f"  {r:9} team {p[r].value:6.1%}   smuggler {abs(m.price(r)):6.1%}")`, check: R`
assert m.status == "optimal"
assert abs(worst.value - 2 / (1/8 + 1/4 + 1/6)) < 1e-6, "On road r he earns value[r] * (1 - p[r]). This must be at most worst."`, hint: '<code>value[r] * (1 - p[r]) &lt;= worst</code>', answer: R`from model import Model, total

value = {"harbor": 8, "mountain": 4, "bridge": 6, "tunnel": 1}

m = Model("officer")
p = m.vars("team at", value, high=1)
worst = m.var("he earns at most")                    # the value of his best road
m.add(total(p[r] for r in value) == 1)
for r in value:
    m.add(value[r] * (1 - p[r]) <= worst, r)
m.min(worst)
m.solve()
print("he earns", round(worst.value, 3))
for r in value:
    print(f"  {r:9} team {p[r].value:6.1%}   smuggler {abs(m.price(r)):6.1%}")`, done: 'The shadow prices of the four rules are the dice of the smuggler. The tunnel is worth so little that nobody watches it, and he does not use it either. The team is most often at the harbor, and he is there least often of the three.' },
    { task: 'The prices of the three jam machines are 1, 1.5 and 1, all positive. So all three limits are full. Find the plan with a system of equations, without a solver, and test it: same value, no negative number, prices fair.', start: R`import numpy as np

A = np.array([[0, 1, 2],
              [2, 2, 0],
              [1, 1, 1]])
b = np.array([6, 16, 10])
c = np.array([4, 5, 3])
y = np.array([1, 1.5, 1])

plan =
fair =                          # True if no jam is worth more than its ingredients
gap =                           # bill minus money
print(plan, fair, gap)`, check: R`
assert np.allclose(plan, [6, 2, 2]), "All limits are full: A @ plan = b. Solve this system (T13)."
assert bool(fair) is True, "Ingredients of the jams: A.T @ y. Compare them with c, for all jams."
assert abs(gap) < 1e-9`, hint: '<code>np.linalg.solve(A, b)</code>, <code>(A.T @ y >= c - 1e-9).all()</code>, <code>b @ y - c @ plan</code>.', answer: R`import numpy as np

A = np.array([[0, 1, 2],
              [2, 2, 0],
              [1, 1, 1]])
b = np.array([6, 16, 10])
c = np.array([4, 5, 3])
y = np.array([1, 1.5, 1])

plan = np.linalg.solve(A, b)
fair = (A.T @ y >= c - 1e-9).all()     # True if no jam is worth more than its ingredients
gap = b @ y - c @ plan                 # bill minus money
print(plan, fair, gap)`, done: 'A plan, fair prices, no gap. This is a complete proof that the plan is the best one, in four lines.' },
    { files: 1, task: 'Climb the stairs of August. The function <code>year(extra)</code> solves the year with some extra hours of demand in August and at most 30 people. Fill <code>cost</code> and <code>price</code> for each number of extra hours.', start: R`from model import Model, total

D = [3200, 2400, 3200, 3680, 4000, 4800, 6080, 6400, 4800, 3680, 3200, 2560]
T = range(12)

def year(extra):
    m = Model("year")
    W, H, F = m.vars("workers", T, high=30), m.vars("hired", T), m.vars("dismissed", T)
    O, S = m.vars("overtime", T), m.vars("stock", T)
    for t in T:
        need = D[t] + (extra if t == 7 else 0)
        m.add(W[t] == (W[t-1] if t else 20) + H[t] - F[t])
        m.add(S[t] == (S[t-1] if t else 800) + 160 * W[t] + O[t] - need, f"stock {t}")
        m.add(O[t] <= 40 * W[t])
    m.add(S[11] >= 800)
    m.min(total(12800 * W[t] + 8000 * H[t] + 12000 * F[t] + 120 * O[t] + 12 * S[t] for t in T))
    m.solve()
    return m

cost, price = {}, {}
base = year(0).value
for extra in (0, 1000, 3000, 6000, 10000, 15000, 16000):
    m = year(extra)
    if m.status != "optimal":
        print(extra, m.status)
        continue
    cost[extra] =                      # how much more than without the customer, in thousand VND
    price[extra] =                     # what the next hour in August costs
    print(f"{extra:6}  together {cost[extra]:9,.0f}   next hour {price[extra]:5.0f}")`, check: R`
assert set(cost) == {0, 1000, 3000, 6000, 10000, 15000}, "16,000 hours are impossible, all others have a plan."
assert abs(cost[3000] - ${plain((costAt(3000) - BASE) * 1000)}) < 60, "The value of the model minus base."
assert abs(abs(price[6000]) - 152) < .5, "The price of the August stock row: m.price('stock 7'). The sign depends on how the row is written."
assert price[6000] > 0, "An hour costs something, so show it as a positive number."`, hint: '<code>m.value - base</code> and <code>abs(m.price("stock 7"))</code>.', answer: R`from model import Model, total

D = [3200, 2400, 3200, 3680, 4000, 4800, 6080, 6400, 4800, 3680, 3200, 2560]
T = range(12)

def year(extra):
    m = Model("year")
    W, H, F = m.vars("workers", T, high=30), m.vars("hired", T), m.vars("dismissed", T)
    O, S = m.vars("overtime", T), m.vars("stock", T)
    for t in T:
        need = D[t] + (extra if t == 7 else 0)
        m.add(W[t] == (W[t-1] if t else 20) + H[t] - F[t])
        m.add(S[t] == (S[t-1] if t else 800) + 160 * W[t] + O[t] - need, f"stock {t}")
        m.add(O[t] <= 40 * W[t])
    m.add(S[11] >= 800)
    m.min(total(12800 * W[t] + 8000 * H[t] + 12000 * F[t] + 120 * O[t] + 12 * S[t] for t in T))
    m.solve()
    return m

cost, price = {}, {}
base = year(0).value
for extra in (0, 1000, 3000, 6000, 10000, 15000, 16000):
    m = year(extra)
    if m.status != "optimal":
        print(extra, m.status)
        continue
    cost[extra] = m.value - base                       # how much more than without the customer, in thousand VND
    price[extra] = abs(m.price("stock 7"))             # what the next hour in August costs
    print(f"{extra:6}  together {cost[extra]:9,.0f}   next hour {price[extra]:5.0f}")`, done: 'The next hour costs 120, 128, 132, 152, 164 and 204, and then it cannot be bought at all. Sales can now answer the customer on the telephone.' },
    { files: 1, task: 'Five ideas of the designer. First calculate <code>gain</code> for each: what it brings minus the value of its hours at the prices 100 and 150. Then the program lets the good ones in and solves again.', start: R`from model import Model, total

bags  = {"daypack": (1, 2, 400), "travel bag": (3, 2, 600)}             # cutting, sewing, money
ideas = {"laptop sleeve": (1, 1, 230), "gym bag": (2, 1, 390), "rolltop": (2, 3, 640),
         "tote bag": (0.5, 0.5, 140), "duffel": (4, 3, 820)}

gain = {}
for name, (cut, sew, money) in ideas.items():
    gain[name] =
    print(f"{name:14} {gain[name]:+6.0f}")

def solve(products):
    m = Model()
    x = m.vars("make", products)
    m.add(total(products[p][0] * x[p] for p in products) <= 90, "cutting")
    m.add(total(products[p][1] * x[p] for p in products) <= 100, "sewing")
    m.max(total(products[p][2] * x[p] for p in products))
    m.solve()
    return m.value, {p: round(x[p].value, 1) for p in products if x[p].value > 1e-6}

good = {p: ideas[p] for p in ideas if gain[p] > 0}
print("today:        ", solve(bags))
print("with the good:", solve({**bags, **good}))
print("with all five:", solve({**bags, **ideas}))`, check: R`
assert set(gain) == set(ideas)
assert abs(gain["gym bag"] - 40) < 1e-6 and abs(gain["duffel"] + 30) < 1e-6, "money - 100 * cut - 150 * sew"
assert abs(solve({**bags, **good})[0] - solve({**bags, **ideas})[0]) < 1e-6`, hint: '<code>money - 100 * cut - 150 * sew</code>', answer: R`from model import Model, total

bags  = {"daypack": (1, 2, 400), "travel bag": (3, 2, 600)}             # cutting, sewing, money
ideas = {"laptop sleeve": (1, 1, 230), "gym bag": (2, 1, 390), "rolltop": (2, 3, 640),
         "tote bag": (0.5, 0.5, 140), "duffel": (4, 3, 820)}

gain = {}
for name, (cut, sew, money) in ideas.items():
    gain[name] = money - 100 * cut - 150 * sew
    print(f"{name:14} {gain[name]:+6.0f}")

def solve(products):
    m = Model()
    x = m.vars("make", products)
    m.add(total(products[p][0] * x[p] for p in products) <= 90, "cutting")
    m.add(total(products[p][1] * x[p] for p in products) <= 100, "sewing")
    m.max(total(products[p][2] * x[p] for p in products))
    m.solve()
    return m.value, {p: round(x[p].value, 1) for p in products if x[p].value > 1e-6}

good = {p: ideas[p] for p in ideas if gain[p] > 0}
print("today:        ", solve(bags))
print("with the good:", solve({**bags, **good}))
print("with all five:", solve({**bags, **ideas}))`, done: 'The tote bag wins with the smaller gain: 160 of them and 10 daypacks bring 26,400. The gym bag is not made at all. With the tote bag in the plan, the prices become 160 and 120, and the hours of a gym bag are now worth 440. So a positive gain only opens the door. Who may stay is decided afterwards.' }],
  drills: [
    /* Part 1: 0-3 */
    { s: 'What must the hours bring?', make: r => { const p = r.int(1, 5), q = r.int(1, 5), a = r.int(4, 20) * 10, b = r.int(4, 20) * 10; return { q: `A product needs ${p} h of cutting and ${q} h of sewing. Somebody offers ${a} per hour of cutting and ${b} per hour of sewing. What do you get for the hours of one product?`, num: p * a + q * b, tol: .01, hint: 'Hours times price, added.', steps: [`$${p} \\cdot ${a} + ${q} \\cdot ${b} = ${p * a + q * b}$`] }; } },
    { s: 'The bill of an offer', make: r => { const h = [r.int(4, 15) * 10, r.int(4, 15) * 10, r.int(4, 15) * 10], p = [r.int(0, 12) * 5, r.int(1, 12) * 5, r.int(1, 12) * 5], v = sum(h.map((x, i) => x * p[i])); return { q: `Three machines have ${h.join(', ')} hours. Their prices are ${p.join(', ')}. What does the whole workshop cost?`, num: v, tol: .01, hint: 'The goal of the dual: $b^\\top y$.', steps: [`$${h.map((x, i) => `${x} \\cdot ${p[i]}`).join(' + ')} = ${fmt(v).replace(/,/g, '{,}')}$`] }; } },
    { s: 'The lowest fair price', make: r => { const p = r.int(1, 4), q = r.int(1, 4), a = r.int(4, 15) * 10, m = p * a + q * r.int(4, 20) * 10; return { q: `A product needs ${p} h of machine A and ${q} h of machine B and brings ${m}. The price of machine A is ${a}. What must an hour of B bring at least, so that the offer is fair?`, num: (m - p * a) / q, tol: .01, hint: 'What is left of the money after the hours of A?', steps: [`$${m} - ${p} \\cdot ${a} = ${m - p * a}$`, `Divided by ${q}: ${fmt((m - p * a) / q, (m - p * a) / q % 1 ? 2 : 0)}`] }; } },
    { s: 'Two fair rules, met exactly', make: r => { let p, q, s, t; do { p = r.int(1, 4); q = r.int(1, 4); s = r.int(1, 4); t = r.int(1, 4); } while (p * t === q * s); const a = r.int(2, 20) * 10, b = r.int(2, 20) * 10; return { q: `Product 1 needs ${p} h of A and ${q} h of B and brings ${p * a + q * b}. Product 2 needs ${s} h of A and ${t} h of B and brings ${s * a + t * b}. At which price of A are both rules met exactly?`, num: a, tol: .01, hint: 'Two equations, two unknown prices.', steps: [`$${p}a + ${q}b = ${p * a + q * b}$ and $${s}a + ${t}b = ${s * a + t * b}$`, `$a = ${a}$, $b = ${b}$`] }; } },
    /* Part 2: 4-8 */
    { s: 'The size of the mirror', make: r => { const m = r.int(3, 60), n = r.int(3, 90), k = r.int(0, 1); return { q: `A model has ${n} products and ${m} limits. How many ${k ? 'rules' : 'unknown prices'} does its dual have?`, num: k ? n : m, tol: .01, hint: 'One price per limit, one rule per product.', steps: [k ? `One rule for each product: ${n}` : `One price for each limit: ${m}`] }; } },
    { s: 'A number in the mirror', make: r => { const A = [0, 1].map(() => [r.int(1, 9), r.int(1, 9), r.int(1, 9)]), j = r.int(0, 2), i = r.int(0, 1); return { q: `The limits are $${A[0][0]}x_1 + ${A[0][1]}x_2 + ${A[0][2]}x_3 \\le 90$ and $${A[1][0]}x_1 + ${A[1][1]}x_2 + ${A[1][2]}x_3 \\le 70$. In the dual, there is one rule for $x_${j + 1}$. Which number stands in front of $y_${i + 1}$ in this rule?`, num: A[i][j], tol: .01, hint: `Read column ${j + 1} of the table downwards.`, steps: [`Column ${j + 1}: ${A[0][j]} and ${A[1][j]}`, `In front of $y_${i + 1}$: ${A[i][j]}`] }; } },
    { s: 'Which sign has the price?', make: r => { const Q = [['max', 'at most 80 hours', 1], ['max', 'at least 20 cabinets', -1], ['min', 'at least 70 g of protein', 1], ['min', 'at most 30 people', -1], ['max', 'at most 500 kg of steel', 1], ['min', 'at least 300 deliveries', 1], ['max', 'at least 5 pieces of each color', -1], ['min', 'at most 40 hours of overtime', -1]], k = r.int(0, 7), [g, l, s] = Q[k], w = r.int(2, 9); return { q: `A model looks for the ${g === 'max' ? 'largest profit' : 'smallest cost'}. The limit "${l}" is full. If its number grows by 1, the goal changes by ${w} in size. Write the change with its sign.`, num: s * w, tol: .01, hint: g === 'max' ? 'More room raises the profit. A stronger demand lowers it.' : 'A stronger demand raises the cost. More room lowers it.', steps: [s > 0 ? `The number grows, and the ${g === 'max' ? 'profit' : 'cost'} grows: +${w}` : `The number grows, and the ${g === 'max' ? 'profit' : 'cost'} falls: −${w}`] }; } },
    { s: 'The cost of a promise', make: r => { const h = r.int(3, 12) * 10, w = r.int(1, 8) * 5, a = r.int(2, 5), b = r.int(2, 6), loss = r.int(2, 20) * 5, n = r.int(5, 30); return { q: `An hour is worth ${h}, a board ${w}. A cabinet needs ${a} hours and ${b} boards and brings ${a * h + b * w - loss}. You have promised ${n} cabinets. What does the whole promise cost you?`, num: n * loss, tol: .01, hint: 'Ingredients minus money, for each cabinet.', steps: [`Ingredients: $${a} \\cdot ${h} + ${b} \\cdot ${w} = ${a * h + b * w}$`, `Loss per cabinet: ${loss}`, `${n} cabinets: ${n * loss}`] }; } },
    { s: 'The price of a pill', make: r => { const e = r.int(2, 9), p = r.int(2, 9), a = r.int(2, 9), n = r.int(20, 90); return { q: `A pill with 1 mg costs ${p} cents. The daily need rises from ${n} to ${n + e} mg for ${a} days. By how many cents do the cheapest costs rise? (The price stays valid.)`, num: e * p * a, tol: .01, hint: 'The pill price is the shadow price of the need.', steps: [`$${e} \\cdot ${p} \\cdot ${a} = ${e * p * a}$ cents`] }; } },
    /* Part 3: 9-13 */
    { s: 'How far is the best plan?', make: r => { const v = r.int(10, 45) * 200, g = r.int(1, 12) * v / 200; return { q: `A plan brings ${fmt(v)}. A fair price list has the bill ${fmt(v + g)}. By how many percent of the plan could the best plan be better at most?`, num: g / v * 100, tol: .02, hint: 'The bill is a limit for every plan.', steps: [`$\\frac{${plain(v + g)} - ${v}}{${v}} = ${fmt(g / v * 100, 1)}\\%$`] }; } },
    { s: 'A bound from two weights', make: r => { const A = [[r.int(1, 4), r.int(1, 4)], [r.int(1, 4), r.int(1, 4)]], w = [r.int(1, 3), r.int(1, 3)], b = [r.int(5, 20), r.int(5, 20)], c = [0, 1].map(j => A[0][j] * w[0] + A[1][j] * w[1]), v = w[0] * b[0] + w[1] * b[1]; return { q: `$${A[0][0]}x + ${A[0][1]}y \\le ${b[0]}$ and $${A[1][0]}x + ${A[1][1]}y \\le ${b[1]}$. Multiply the first by ${w[0]}, the second by ${w[1]}, and add. Which limit for $${c[0]}x + ${c[1]}y$ do you get?`.replace(/\$1x/g, '$x').replace(/ 1y/g, ' y'), num: v, tol: .01, hint: 'Add the right sides with the same weights.', steps: [`$${w[0]} \\cdot ${b[0]} + ${w[1]} \\cdot ${b[1]} = ${v}$`] }; } },
    { s: 'Read the last line', make: r => { const y = [r.int(1, 15) * 10, r.int(1, 15) * 10, r.int(1, 15) * 10], b = [r.int(3, 12) * 10, r.int(3, 12) * 10, r.int(3, 12) * 10], v = sum(y.map((p, i) => p * b[i])), k = r.int(0, 2); return { q: `The last line of the dictionary is $z = ${plain(v)} - ${y[0]}s_1 - ${y[1]}s_2 - ${y[2]}s_3$. The limits are $b_1 = ${k === 0 ? '?' : b[0]}$, $b_2 = ${k === 1 ? '?' : b[1]}$, $b_3 = ${k === 2 ? '?' : b[2]}$. All products are made. Which number is hidden?`, num: b[k], tol: .01, hint: 'The constant is the bill: prices times limits.', steps: [`$${v} = ${y.map((p, i) => `${p} \\cdot ${i === k ? '?' : b[i]}`).join(' + ')}$`, `$${y[k] * b[k]} / ${y[k]} = ${b[k]}$`] }; } },
    { s: 'Weights that prove it', make: r => { const p = r.int(2, 6), q = r.int(2, 6), k = p + q, s = r.int(2, 9) * k, lim = s, need = r.int(1, 9); const b1 = r.int(3, 9) * p, b2 = r.int(3, 9) * q; return { q: `$${p}x + ${q}y \\le ${b1 + need}$ and $${q}x + ${p}y \\le ${b2 + need}$. Add both. How large can $x + y$ be at most, according to this?`, num: (b1 + b2 + 2 * need) / k, tol: .02, hint: `The sum has ${k} in front of both.`, steps: [`$${k}x + ${k}y \\le ${b1 + b2 + 2 * need}$`, `$x + y \\le ${fmt((b1 + b2 + 2 * need) / k, 2)}$`] }; } },
    { s: 'Where does the team stand?', make: r => { const a = r.int(2, 12), b = r.int(2, 12); return { q: `Road A is worth ${a} to the smuggler, road B ${b}. If the team is on his road, he earns 0. With how many percent should the team be on road A?`, num: 100 * a / (a + b), tol: .1, hint: `Both roads must be worth the same: $${a}(1 - p) = ${b}p$.`, steps: [`$p = \\frac{${a}}{${a} + ${b}} = ${fmt(a / (a + b) * 100, 1)}\\%$`] }; } },
    /* Part 4: 14-17 */
    { s: 'Free or full?', make: r => { const a = [r.int(1, 5), r.int(1, 5)], x = [r.int(2, 20), r.int(2, 20)], u = a[0] * x[0] + a[1] * x[1], free = r.int(0, 1) * r.int(1, 15), p = r.int(2, 30); return { q: `The best plan is $x = ${x[0]}$, $y = ${x[1]}$. A limit says $${a[0]}x + ${a[1]}y \\le ${u + free}$. A report claims that its shadow price is ${p}. Write the price if it is possible. If it cannot be right, write 0.`, num: free ? 0 : p, tol: .01, hint: 'Is there free room?', steps: [`Used: ${u} of ${u + free}`, free ? 'There is room left, so the price must be 0.' : 'The limit is full, so a price is possible.'] }; } },
    { s: 'From prices to the plan', make: r => { let A; do { A = [[r.int(1, 4), r.int(1, 4)], [r.int(1, 4), r.int(1, 4)]]; } while (A[0][0] * A[1][1] === A[0][1] * A[1][0]); const x = [r.int(1, 20), r.int(1, 20)], b = A.map(q => q[0] * x[0] + q[1] * x[1]); return { q: `Both machines have a positive price. Their limits: $${A[0][0]}x + ${A[0][1]}y \\le ${b[0]}$ and $${A[1][0]}x + ${A[1][1]}y \\le ${b[1]}$. How large is $x$ in the best plan?`.replace(/\$1x/g, '$x').replace(/ 1y/g, ' y'), num: x[0], tol: .01, hint: 'A positive price means that nothing is left over. Two equations.', steps: [`Both limits are full.`, `$x = ${x[0]}$, $y = ${x[1]}$`] }; } },
    { s: 'What does it lose?', make: r => { const y = [r.int(2, 15) * 10, r.int(2, 15) * 10], a = [r.int(1, 5), r.int(1, 5)], l = r.int(1, 12) * 5; return { q: `Prices: ${y[0]} and ${y[1]}. A product needs ${a[0]} and ${a[1]} hours and brings ${a[0] * y[0] + a[1] * y[1] - l}. It is not in the best plan. By how much must its money rise at least, so that it may come in?`, num: l, tol: .01, hint: 'Value of the ingredients minus money.', steps: [`$${a[0]} \\cdot ${y[0]} + ${a[1]} \\cdot ${y[1]} = ${a[0] * y[0] + a[1] * y[1]}$`, `Missing: ${l}`] }; } },
    { s: 'The price that must be zero', make: r => { const y1 = r.int(2, 20) * 5, y2 = r.int(2, 20) * 5, a = r.int(1, 4), b = r.int(1, 4), c = r.int(1, 4), k = r.int(1, 4); return { q: `Three machines. In the plan, machine 3 has free hours. Product 1 is made and needs ${a} h of machine 1, ${b} h of machine 2 and ${c} h of machine 3. It brings ${a * y1 + b * y2}. The price of machine 2 is ${y2}. What is the price of machine 1?`, num: y1, tol: .01, hint: 'Machine 3 has the price 0, and a product that is made earns exactly its ingredients.', steps: [`$${a}y_1 + ${b} \\cdot ${y2} + ${c} \\cdot 0 = ${a * y1 + b * y2}$`, `$y_1 = ${y1}$`] }; } },
    /* Part 5: 18-22 */
    { s: 'Over the bend', make: r => { const p1 = r.int(6, 20) * 10, p2 = r.int(1, 5) * 10, L = r.int(3, 12) * 10, d = L + r.int(1, 10) * 10; return { q: `One more hour is worth ${p1} for the next ${L} hours, and ${p2} after that. What are ${d} more hours worth together?`, num: p1 * L + p2 * (d - L), tol: .01, hint: 'Two pieces with two prices.', steps: [`$${L} \\cdot ${p1} = ${fmt(p1 * L).replace(/,/g, '{,}')}$`, `$${d - L} \\cdot ${p2} = ${fmt(p2 * (d - L)).replace(/,/g, '{,}')}$`, `Together ${fmt(p1 * L + p2 * (d - L))}`] }; } },
    { s: 'The smallest line', make: r => { const L = [[r.int(30, 50) * 10, 0], [r.int(8, 20) * 10, r.int(5, 15) * 1000], [0, r.int(25, 40) * 1000]], c = r.int(2, 25) * 10, v = L.map(([m, k]) => m * c + k); return { q: `Three fair price lists give the bills $${L[0][0]}c$, $${L[1][0]}c + ${plain(L[1][1])}$ and $${plain(L[2][1])}$ for $c$ hours. How much money is possible with $c = ${c}$?`, num: Math.min(...v), tol: .01, hint: 'The best money is the smallest of the bills.', steps: [`The three bills: ${v.map(q => fmt(q)).join(', ')}`, `The smallest: ${fmt(Math.min(...v))}`] }; } },
    { s: 'An hour from another month', make: r => { const w = r.int(6, 12) * 10, ot = Math.round(w * 1.5), h = r.int(4, 15), k = r.int(1, 6), q = r.int(0, 1); return { q: `An hour in normal time costs ${w}, in overtime ${ot}. Storing the work of one hour costs ${h} a month. What does an hour in ${q ? 'overtime' : 'normal time'} cost that is worked ${k} month${k > 1 ? 's' : ''} before it is needed?`, num: (q ? ot : w) + k * h, tol: .01, hint: 'Work plus storage for each month.', steps: [`$${q ? ot : w} + ${k} \\cdot ${h} = ${(q ? ot : w) + k * h}$`] }; } },
    { s: 'The stairs of August', make: r => { const d = r.int(3, 26) * 500, c = Math.round((costAt(d) - BASE) * 1000), S_ = STEPS.filter(s => s[0] >= 240 && s[0] < d); return { q: `In the furniture year the next hour in August costs 120 up to 240 extra hours${S_.map((s, i) => `, then ${s[1]} up to ${fmt(i + 1 < S_.length ? S_[i + 1][0] : d)}`).join('')}. What do ${fmt(d)} extra hours cost together, in million VND?`, num: c / 1000, tol: .06, hint: 'Hours times price for each step. Then divide by 1,000.', steps: [`$240 \\cdot 120 = 28{,}800$`, ...S_.map((s, i) => { const e = i + 1 < S_.length ? S_[i + 1][0] : d; return `$${e - s[0]} \\cdot ${s[1]} = ${fmt((e - s[0]) * s[1]).replace(/,/g, '{,}')}$`; }), `Together ${fmt(c)} thousand, or ${fmt(c / 1000, 1)} million`] }; } },
    { s: 'Up or down?', make: r => { const v = r.int(20, 60) * 1000, up = r.int(4, 12) * 10, dn = up + r.int(1, 8) * 10, k = r.int(0, 1), d = r.int(2, 9); return { q: `With 89, 90 and 91 hours the best money is ${fmt(v - dn)}, ${fmt(v)} and ${fmt(v + up)}. The prices are valid for at least 10 hours in each direction. How much does the money change if you ${k ? `get ${d} more hours` : `lose ${d} hours`}? (With its sign.)`, num: k ? d * up : -d * dn, tol: .01, hint: 'This corner has two prices.', steps: [k ? `Upwards the price is ${up}` : `Downwards the price is ${dn}`, `${k ? '+' : '−'}${fmt(d * (k ? up : dn))}`] }; } },
    /* Part 6: 23-27 */
    { s: 'Is the idea good?', make: r => { const y = [r.int(4, 16) * 10, r.int(4, 16) * 10], a = [r.int(1, 5), r.int(1, 5)], g = r.pick([-3, -2, -1, 1, 2, 3]) * r.int(2, 9), m = a[0] * y[0] + a[1] * y[1] + g; return { q: `An hour of cutting is worth ${y[0]}, an hour of sewing ${y[1]}. A new bag needs ${a[0]} and ${a[1]} hours and brings ${m}. How much does the first bag of this kind change your money?`, num: g, tol: .01, hint: 'Money minus the value of its hours.', steps: [`$${m} - (${a[0]} \\cdot ${y[0]} + ${a[1]} \\cdot ${y[1]}) = ${g}$`, g > 0 ? 'Put it into the model.' : 'Leave it out.'] }; } },
    { s: 'How much do they want?', make: r => { const A = [[r.int(3, 6) * 10, r.int(18, 30)], [r.int(2, 5) * 10, r.int(6, 12)]], B = [[r.int(3, 6) * 10, r.int(13, 17)], [r.int(2, 5) * 10, r.int(2, 5)]], p = r.int(3, 28), all = [...A, ...B], q = p + .5, w = sum(all.filter(x => x[1] > q).map(x => x[0])); return { q: `Department A earns ${A[0][1]} per hour with its first ${A[0][0]} hours and ${A[1][1]} with the next ${A[1][0]}. Department B earns ${B[0][1]} with its first ${B[0][0]} hours and ${B[1][1]} with the next ${B[1][0]}. The machine costs ${fmt(q, 1)} per hour. How many hours do they want together?`, num: w, tol: .01, hint: 'Each block that earns more than the price is wanted.', steps: [`More than ${fmt(q, 1)}: ${all.filter(x => x[1] > q).map(x => `${x[0]} h at ${x[1]}`).join(', ') || 'nothing'}`, `Together ${w} hours`] }; } },
    { s: 'The price that fills the machine', make: r => { const L = [[r.int(3, 6) * 10, r.int(24, 30)], [r.int(3, 6) * 10, r.int(17, 22)], [r.int(3, 6) * 10, r.int(10, 15)], [r.int(3, 6) * 10, r.int(3, 8)]], k = r.int(1, 3), cap = sum(L.slice(0, k).map(x => x[0])) + r.int(1, L[k][0] / 10 - 1) * 10; return { q: `Four kinds of work want a machine: ${L.map(x => `${x[0]} h at ${x[1]}`).join(', ')} per hour. The machine has ${cap} hours. What is the shadow price of one hour?`, num: L[k][1], tol: .01, hint: 'Fill the machine with the best work first. Which work gets only a part?', steps: [`Full: ${L.slice(0, k).map(x => x[1]).join(', ')}. Together ${sum(L.slice(0, k).map(x => x[0]))} h`, `The work at ${L[k][1]} gets only a part. One more hour goes to it.`] }; } },
    { s: 'Buy hours from outside', make: r => { const p = r.int(10, 25) * 10, o = p - r.int(1, 8) * 10, L = r.int(3, 12) * 10, d = r.int(0, 1) ? L - 10 : L + r.int(1, 6) * 10, u = Math.min(d, L); return { q: `An hour is worth ${p}, valid for ${L} more hours, then 0. Somebody offers ${d} hours at ${o} each. You buy only as many as make sense. How much do you gain?`, num: u * (p - o), tol: .01, hint: 'Not more hours than the price is valid for.', steps: [`You buy ${u} hours`, `$${u} \\cdot (${p} - ${o}) = ${fmt(u * (p - o)).replace(/,/g, '{,}')}$`] }; } },
    { s: 'Cost and value', make: r => { const w = r.int(4, 9) * 10, y = r.int(0, 1) * r.int(10, 20) * 10, h = r.int(2, 6), m = h * r.int(6, 22) * 10; return { q: `An hour costs ${w} in wages (paid in any case). Its shadow price is ${y}. A small job needs ${h} hours and brings ${m}. How much better or worse is the company if it takes the job?`, num: m - h * y, tol: .01, hint: 'The wages are paid in any case. What could the hours do for you?', steps: [`Lost value: $${h} \\cdot ${y} = ${h * y}$`, `$${m} - ${h * y} = ${m - h * y}$`] }; } },
    /* Part 7: 28-31 */
    { s: 'A limit for the future', make: r => { const y = [r.int(4, 15) * 10, r.int(4, 15) * 10], v = r.int(20, 60) * 1000, d = [r.int(-5, 8) * 10, r.int(-5, 8) * 10]; return { q: `Today: value ${fmt(v)}, prices ${y[0]} and ${y[1]}. The first limit changes by ${fmt(d[0])}, the second by ${fmt(d[1])}. How large can the new value be at most, according to the old prices?`, num: v + y[0] * d[0] + y[1] * d[1], tol: .01, hint: 'The old prices are still fair. Their bill is a limit.', steps: [`$${plain(v)} + ${y[0]} \\cdot (${d[0]}) + ${y[1]} \\cdot (${d[1]}) = ${fmt(v + y[0] * d[0] + y[1] * d[1]).replace(/,/g, '{,}').replace('−', '-')}$`] }; } },
    { s: 'At least this expensive', make: r => { const y = r.int(40, 160), v = r.int(20, 60) * 100, d = r.int(5, 40) * 100; return { q: `The cheapest plan costs ${fmt(v)} million. One more hour of demand costs ${y} thousand. A customer wants ${fmt(d)} more hours. What will the new plan cost at least, in million?`, num: v + y * d / 1000, tol: .06, hint: 'In a problem with a minimum the old prices give a lower limit.', steps: [`$${fmt(d).replace(/,/g, '{,}')} \\cdot ${y} = ${fmt(y * d).replace(/,/g, '{,}')}$ thousand, or ${fmt(y * d / 1000, 1)} million`, `At least ${fmt(v + y * d / 1000, 1)}`] }; } },
    { s: 'Whole boxes', make: r => { const w = r.int(3, 7), k = r.int(2, 6), rest = r.int(0, w - 1), cap = w * k + rest, e = r.int(1, 8), v = r.int(5, 20) * 10; return { q: `A box weighs ${w} tons and is worth ${v}. A truck carries ${cap} tons. How much more value can it carry with ${e} more ton${e > 1 ? 's' : ''}?`, num: (Math.floor((cap + e) / w) - k) * v, tol: .01, hint: 'Count whole boxes before and after.', steps: [`Before: ${k} boxes`, `After: ${Math.floor((cap + e) / w)} boxes`, `${fmt((Math.floor((cap + e) / w) - k) * v)} more`] }; } },
    { s: 'How good is the plan?', make: r => { const m = r.int(0, 1), v = r.int(3, 9) * 1000, g = r.int(2, 30) * v / 1000; return { q: m ? `A cost plan: ${fmt(v)}. The solver has proved that nothing is below ${fmt(v - g, 0)}. How many percent more expensive than the best plan can it be at most?` : `A profit plan: ${fmt(v)}. The bound is ${fmt(v + g, 0)}. How many percent more can the best plan bring at most?`, num: 100 * g / (m ? v - g : v), tol: .05, hint: m ? 'Compare with the lower bound.' : 'Compare with your plan.', steps: [`$\\frac{${plain(g)}}{${plain(m ? v - g : v)}} = ${fmt(100 * g / (m ? v - g : v), 2)}\\%$`] }; } }],
  quiz: [
    { q: 'What does the neighbor look for in the dual problem?', opts: [['The lowest prices for the hours at which you do not lose anything', 'The hours of each product must bring at least what the product brings.'], ['The best plan for your workshop with his products', 'He does not want to make bags.'], ['The hours that you do not use this week', 'He pays for all hours.']] },
    { q: 'A machine has 60 hours at a price of 50, another one 40 hours at a price of 80. Both prices are fair. Above which number can no plan go?', num: 6200, tol: .5, hint: 'The bill of a fair price list is a limit.', why: '$60 \\cdot 50 + 40 \\cdot 80 = 6{,}200$' },
    { q: 'What does weak duality say?', opts: [['Every plan brings at most as much as any fair price list costs', 'It holds for every pair, so it can be used as a proof.'], ['The best plan brings less than the best price list costs', 'They are equal. This is strong duality.'], ['Only small changes of the limits have a price', 'This is about sensitivity.']] },
    { q: 'You find a plan and a fair price list with the same value. What follows?', opts: [['Both are the best ones', 'No plan can be above any fair price list.'], ['One of them must be wrong', 'At the end the gap always closes.'], ['The plan is good, but there may be a better one', 'A better plan would bring more than a fair price list costs.']] },
    { q: 'A limit has 7 free hours in the best plan. What is its shadow price?', num: 0, tol: .001, hint: 'Free room or a price, but not both.', why: 'One more hour would only be one more free hour.' },
    { q: 'A product is made in the best plan. What do you know about its ingredients?', opts: [['At the shadow prices, they are worth exactly what the product brings', 'If they were worth less, you would make more of it.'], ['At the shadow prices, they are worth less than the product brings', 'Then the plan could still be improved.'], ['At the wages, they are worth exactly what the product brings', 'The wages do not appear in the dual.']] },
    { q: 'You buy more and more hours for one machine. How does the value of the next hour change?', opts: [['It stays the same for a while and then falls in steps', 'The money is the smallest of several straight lines.'], ['It falls a little with each hour', 'In a linear model the slope changes only at the bends.'], ['It rises, because the machine is used better', 'The best uses come first.']] },
    { q: 'With 50 hours the best money is 9,000, with 51 hours 9,080, with 49 hours 8,850. What do you lose if one hour is taken away?', num: 150, tol: .01, hint: 'This corner has two prices.', why: '9,000 − 8,850 = 150. One more hour would bring only 80.' },
    { q: 'A new product brings more than its ingredients are worth at the shadow prices. What does this prove?', opts: [['The present plan can be improved with this product', 'After that the prices change, and it may leave again.'], ['The product will be a part of the best plan', 'The gym bag had the largest gain and was not made.'], ['The product should replace all others', 'The limits decide how many are made.']] },
    { q: 'An hour costs 60 in wages, its shadow price is 150. You can buy 10 hours for 120 each, and the price is valid for 80 more hours. How much do you gain?', num: 300, tol: .01, hint: 'What does the hour bring, and what do you pay for it?', why: '$10 \\cdot (150 - 120) = 300$. The 60 are paid in any case.' },
    { q: 'All limits change at once, by large amounts. What are the old shadow prices still good for?', opts: [['They give a limit that the new value cannot pass', 'The old price list is still fair, so weak duality holds.'], ['Nothing, they are valid only for one small change', 'As an exact number, yes. As a limit they are always valid.'], ['They give the exact new value', 'Only if the same limits stay full.']] },
    { q: 'Why does a model with whole numbers give no shadow prices?', opts: [['Its value rises in jumps, so there is no useful slope', 'Between the jumps the slope is 0.'], ['The solver has not enough time to calculate them', 'There is nothing to calculate.'], ['Whole numbers cannot be multiplied with prices', 'They can. But the gap between plan and prices need not close.']] },
    { q: 'Two departments get a price for a common machine. Why is the price alone sometimes not enough?', opts: [['At the right price, somebody does not care how much he takes', 'The last block of work earns exactly the price.'], ['Departments never tell the truth about their work', 'With a price they do not have to tell anything.'], ['A price can only be used for things that you can buy', 'It works for every scarce thing, also inside a company.']] }],
  handoff: ['s15', 'You can now say what an hour, a kilo or a place in the warehouse is worth to you. This is the best preparation for the next conversation: with people who want to sell you something. S15 goes to the suppliers. One is cheap and late, one is expensive and close, and one of them will stop delivering some day.'],
  figs: {
    dual(b) { figure(b, 'The offer of the neighbor', 'He chooses two prices. The two lines are your rules: above them you say yes. The dashed line joins all offers with the same bill.'); let a = 160, c = 140; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 330, w => { const f = frame(w, 330, [0, 420, [0, 100, 200, 300, 400], 'price of an hour of cutting'], [0, 320, [0, 100, 200, 300], 'sewing'], 44), B = offer(a, c), P = [[0, 300], [100, 150], [400, 0], [420, 0], [420, 320], [0, 320]], cut = (m) => { const pts = []; const y0 = m / 100, x0 = m / 90; if (y0 <= 320) pts.push([0, y0]); else pts.push([(m - 32000) / 90, 320]); if (x0 <= 420) pts.push([x0, 0]); else pts.push([420, (m - 37800) / 100]); return pts; }, q = cut(B); return `<path d="M${P.map(([x, y]) => f.X(x) + ' ' + f.Y(y)).join('L')}Z" fill="var(--teal)" opacity=".16"/>` + f.grid + `<path d="M${f.X(0)} ${f.Y(200)}L${f.X(400)} ${f.Y(0)}" stroke="var(--navy)" stroke-width="2.500"/><path d="M${f.X(0)} ${f.Y(300)}L${f.X(200)} ${f.Y(0)}" stroke="var(--blue)" stroke-width="2.500"/><path data-k="m" d="M${q.map(([x, y]) => f.X(x) + ' ' + f.Y(y)).join('L')}" stroke="var(--ink)" stroke-width="1.500" stroke-dasharray="5 4"/><circle data-k="p" cx="${f.X(a)}" cy="${f.Y(c)}" r="8" fill="var(--${fair(a, c) ? 'teal' : 'hot'})"/>`; }, 'The region of fair offers above two lines, with its best corner at 100 and 150'), go = () => { draw(); const d = a + 2 * c, t = 3 * a + 2 * c; say.innerHTML = `Daypack ${fmt(d)} of 400${d < 400 ? ' <b class="warn">too little</b>' : ''}, travel bag ${fmt(t)} of 600${t < 600 ? ' <b class="warn">too little</b>' : ''}. His bill: <b>${fmt(offer(a, c))}</b>. ${!fair(a, c) ? 'You say no.' : offer(a, c) <= 24000 ? '<b>The cheapest fair offer.</b>' : 'You say yes, but he can pay less.'}`; }; b.append(legend([['Rule of the daypack', 'var(--navy)'], ['Rule of the travel bag', 'var(--blue)'], ['Same bill', 'var(--ink)']]), say); controls(b, range('Hour of cutting', { min: 0, max: 400, step: 10, value: a }, v => { a = v; go(); }), range('Hour of sewing', { min: 0, max: 300, step: 10, value: c }, v => { c = v; go(); })); go(); },
    gap(b) { figure(b, 'Your money and his bill', 'You move the plan, he moves the prices. The gap between them is the distance to the best plan.'); let x = 20, y = 10, a = 200, c = 150; const host = el('<div></div>'), say = el('<p class="say" role="status"></p>'), go = () => { const okx = fits(x, y), oka = fair(a, c), p = plan(x, y), o = offer(a, c), W = 60000, bar = (n, v, col, ok) => `<div class="hbar" style="display:grid;grid-template-columns:110px 1fr 74px;gap:10px;align-items:center;margin:8px 0;opacity:${ok ? 1 : .45}"><span>${n}</span><span style="background:var(--line);border-radius:9px;overflow:hidden"><u style="display:block;height:18px;width:${Math.min(100, v / W * 100)}%;background:var(--${col})"></u></span><b>${fmt(v)}</b></div>`; host.innerHTML = bar('Your money', p, 'teal', okx) + bar('His bill', o, 'hot', oka); say.innerHTML = !okx ? '<b class="warn">Your plan needs too many hours.</b>' : !oka ? '<b class="warn">His prices are not fair. You would rather make bags.</b>' : o - p === 0 ? '<b>The gap is closed. Both have reached the end.</b>' : `Gap: <b>${fmt(o - p)}</b>. The best value lies somewhere between ${fmt(p)} and ${fmt(o)}.`; }; b.append(host, say); controls(b, range('Daypacks', { min: 0, max: 50, value: x }, v => { x = v; go(); }), range('Travel bags', { min: 0, max: 30, value: y }, v => { y = v; go(); }), range('Price of cutting', { min: 0, max: 400, step: 10, value: a }, v => { a = v; go(); }), range('Price of sewing', { min: 0, max: 300, step: 10, value: c }, v => { c = v; go(); })); go(); },
    guard(b) { figure(b, 'Where does the team stand?', 'Up: what the smuggler earns on average. He sees your habit and takes the better road.'); let p = 40; const H = q => 8 * (1 - q / 100), M = q => 4 * q / 100, say = el('<p class="say" role="status"></p>'), draw = plot(b, 260, w => { const f = frame(w, 260, [0, 100, [0, 25, 50, 75, 100], 'team at the harbor, % of the nights'], [0, 8, [0, 2, 4, 6, 8], 'he earns'], 40); return f.grid + `<path d="M${f.X(0)} ${f.Y(8)}L${f.X(200 / 3)} ${f.Y(8 / 3)}L${f.X(100)} ${f.Y(4)}" stroke="var(--hot)" stroke-width="9" opacity=".25" fill="none"/><path d="M${f.X(0)} ${f.Y(8)}L${f.X(100)} ${f.Y(0)}" stroke="var(--navy)" stroke-width="2.500"/><path d="M${f.X(0)} ${f.Y(0)}L${f.X(100)} ${f.Y(4)}" stroke="var(--teal)" stroke-width="2.500"/><path data-k="v" d="M${f.X(p)} ${f.Y(0)}V${f.Y(8)}" stroke="var(--ink)" stroke-dasharray="4 4"/><circle data-k="p" cx="${f.X(p)}" cy="${f.Y(Math.max(H(p), M(p)))}" r="7" fill="var(--hot)"/>`; }, 'Two lines that cross at two thirds. The upper one is what the smuggler takes'), go = () => { draw(); const h = H(p), m = M(p), d = Math.abs(h - m) < .13; say.innerHTML = `Harbor ${fmt(h, 2)}, mountains ${fmt(m, 2)}. ${d ? `<b>He does not care which road he takes: about ${fmt(8 / 3, 2)}.</b>` : `He takes the ${h > m ? 'harbor' : 'mountains'} and earns <b>${fmt(Math.max(h, m), 2)}</b>.`}`; }; b.append(legend([['Harbor road', 'var(--navy)'], ['Mountain road', 'var(--teal)'], ['What he can get', 'var(--hot)']]), say); controls(b, range('Team at the harbor, %', { min: 0, max: 100, value: p }, v => { p = v; go(); })); go(); },
    stairs(b) { figure(b, 'The money and its slope', 'First: the best money for each number of cutting hours. Second: what the next hour brings.'); let c = 90; const say = el('<p class="say" role="status"></p>'), two = el('<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:6px 20px"></div>'), one = el('<div></div>'), sec = el('<div></div>'); two.append(one, sec); b.append(two);
      const A = plot(one, 250, w => { const f = frame(w, 250, [0, 200, [0, 50, 100, 150, 200], 'hours of cutting'], [0, 32000, [0, 10000, 20000, 30000], 'money', v => v ? fmt(v / 1000) + 'k' : '0'], 40); return f.grid + `<path d="M${[0, 50, 150, 200].map(x => f.X(x) + ' ' + f.Y(best(x))).join('L')}" fill="none" stroke="var(--teal)" stroke-width="3"/><circle data-k="a" cx="${f.X(c)}" cy="${f.Y(best(c))}" r="7" fill="var(--hot)"/>`; }, 'A curve with bends at 50 and 150 hours'),
        B = plot(sec, 250, w => { const g = frame(w, 250, [0, 200, [0, 50, 100, 150, 200], 'hours of cutting'], [0, 450, [0, 100, 200, 300, 400], 'the next hour brings'], 40); return g.grid + `<path d="M${g.X(0)} ${g.Y(400)}H${g.X(50)}V${g.Y(100)}H${g.X(150)}V${g.Y(0)}H${g.X(200)}" fill="none" stroke="var(--navy)" stroke-width="3"/><circle data-k="b" cx="${g.X(c)}" cy="${g.Y(slope(c))}" r="7" fill="var(--hot)"/>`; }, 'A staircase 400, 100, 0', true),
        go = () => { A(); B(); say.innerHTML = `${fmt(c)} hours of cutting: <b>${fmt(best(c))}</b>. The next hour brings <b>${fmt(slope(c))}</b>. ${c < 50 ? 'Only daypacks. Cutting is the bottleneck.' : c < 150 ? 'Both machines are full.' : 'Only sewing is full. There is more cutting than you can use.'}`; }; b.append(say); controls(b, range('Hours of cutting', { min: 0, max: 200, value: c }, v => { c = v; go(); })); go(); },
    august(b) { figure(b, 'What does the next hour in August cost?', 'More demand in August, from left to right. The height is the price of the next hour, the area is what all of them cost together.'); let k = 3000; const S0 = STEPS.filter(s => s[0] > 0), P = [[0, 120], ...S0], WHY = { 120: 'overtime in August', 128: 'a person who comes in April', 132: 'overtime in July', 140: 'a person who comes in March', 144: 'overtime in June', 152: 'a person who comes in February', 156: 'overtime in May', 164: 'a person who comes in January', 168: 'overtime in April', 180: 'overtime in March', 192: 'overtime in February', 204: 'overtime in January' }, say = el('<p class="say" role="status"></p>'), draw = plot(b, 290, w => { const f = frame(w, 290, [0, 16000, w > 500 ? [0, 4000, 8000, 12000, 16000] : [0, 8000, 16000], 'extra hours in August'], [0, 220, [0, 50, 100, 150, 200], 'thousand VND'], 44), step = hi => { let d = `M${f.X(0)} ${f.Y(120)}`; P.forEach(([x, p], i) => { const e = Math.min(hi, i + 1 < P.length ? P[i + 1][0] : END); if (x < hi) d += `L${f.X(x)} ${f.Y(p)}L${f.X(e)} ${f.Y(p)}`; }); return d; }; return f.grid + `<path data-k="f" d="${step(Math.min(k, END))}L${f.X(Math.min(k, END))} ${f.Y(0)}L${f.X(0)} ${f.Y(0)}Z" fill="var(--teal)" opacity=".22"/><path d="${step(END)}V${f.Y(218)}" fill="none" stroke="var(--navy)" stroke-width="3"/><circle data-k="p" cx="${f.X(k)}" cy="${f.Y(k > END ? 214 : priceAt(k))}" r="7" fill="var(--hot)"/>`; }, 'A staircase from 120 to 204 that ends at 15,040 hours', true), go = () => { draw(); if (k > END) { say.innerHTML = `<b class="warn">${fmt(k)} extra hours are impossible.</b> All months are full with 30 people and all their overtime.`; return; } const c = costAt(k) - BASE; say.innerHTML = `${fmt(k)} extra hours cost <b>${fmt(c, 1)} million</b> together${k ? `, on average ${fmt(c * 1000 / k, 0)} per hour` : ''}. The next hour costs <b>${fmt(priceAt(k))}</b>: ${WHY[priceAt(k)]}.`; }; b.append(say); controls(b, range('Extra hours in August', { min: 0, max: 16000, step: 200, value: k, show: v => fmt(v) }, v => { k = v; go(); })); go(); },
    tug(b) { figure(b, 'A price for the press', 'The head office sets one price. Each department takes the hours that earn more.'); let p = 8; const A = [[40, 25], [30, 14]], B = [[50, 20], [40, 10]], take = L => { let lo = 0, hi = 0, m = 0; L.forEach(([h, v]) => { if (v > p) { lo += h; hi += h; } else if (v === p) hi += h; }); return [lo, hi]; }, host = el('<div></div>'), say = el('<p class="say" role="status"></p>'), go = () => { const a = take(A), c = take(B), lo = a[0] + c[0], hi = a[1] + c[1], row = (n, [l, h], col, max) => `<div style="display:grid;grid-template-columns:74px 1fr 92px;gap:10px;align-items:center;margin:8px 0;font-size:15px"><span>${n}</span><span style="position:relative;height:20px;background:var(--line);border-radius:9px;overflow:hidden"><u style="position:absolute;inset:0 auto 0 0;width:${h / 160 * 100}%;background:var(--${col});opacity:.35"></u><u style="position:absolute;inset:0 auto 0 0;width:${l / 160 * 100}%;background:var(--${col})"></u>${max ? `<u style="position:absolute;top:0;bottom:0;left:${100 / 160 * 100}%;width:3px;background:var(--ink)"></u>` : ''}</span><b>${l === h ? l : l + ' to ' + h} h</b></div>`; host.innerHTML = row('A', a, 'navy') + row('B', c, 'teal') + row('Together', [lo, hi], 'hot', 1); say.innerHTML = lo > 100 ? `They want ${lo} hours, and there are 100. <b>Raise the price.</b>` : hi < 100 ? `They want only ${hi} of 100 hours. <b>Lower the price.</b>` : `<b>${p} is the right price.</b> Somebody does not care about ${hi - lo} hours. Tell him to take ${100 - lo}, and the press is full.`; }; b.append(host, say); controls(b, range('Price of an hour', { min: 0, max: 30, value: p }, v => { p = v; go(); })); go(); } } }; }
