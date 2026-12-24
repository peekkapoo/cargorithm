/* R0: a first linear program with two products and two limits. All numbers are invented and can be checked by hand. */
{ const R = String.raw,
  plain = (x, d = 0) => fmt(x, d).replace(/,/g, '').replace('−', '-'),
  pc = (x, d = 0) => fmt(x * 100, d) + '%',
  { sum } = Stat,
  /* The workshop. x daypacks, y travel bags. Money in thousand VND */
  PX = 400, PY = 600, CUT = 90, SEW = 100, ROWS = [[1, 3, CUT], [2, 2, SEW]],
  cross = ([a, b, c], [d, e, f]) => { const q = a * e - b * d; return Math.abs(q) < 1e-9 ? null : [(c * e - b * f) / q, (a * f - c * d) / q]; },
  /* All corners of { rows: a x + b y <= c, x, y >= 0 } */
  corners = rows => { const all = [...rows, [-1, 0, 0], [0, -1, 0]], o = []; all.forEach((r, i) => all.slice(i + 1).forEach(s => { const p = cross(r, s); if (p && all.every(([a, b, c]) => a * p[0] + b * p[1] <= c + 1e-7) && !o.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 1e-6)) o.push(p.map(v => Math.abs(v) < 1e-9 ? 0 : v)); })); const m = [0, 1].map(k => sum(o.map(p => p[k])) / o.length); return o.sort((p, q) => Math.atan2(p[1] - m[1], p[0] - m[0]) - Math.atan2(q[1] - m[1], q[0] - m[0])); },
  best = (px, py, rows) => corners(rows).map(p => [p, px * p[0] + py * p[1]]).sort((a, b) => b[1] - a[1])[0],
  WIN = best(PX, PY, ROWS), XS = WIN[0][0], YS = WIN[0][1], ZS = WIN[1],
  at = (cut, sew, px = PX, py = PY) => best(px, py, [[1, 3, cut], [2, 2, sew]]),
  DU = 100, DV = 150, OVER = 120,
  /* A random problem with whole numbers: the best plan is the crossing of both limits, and the values of the hours are known */
  puzzle = r => { for (;;) { const a = r.int(1, 3), b = r.int(1, 4), d = r.int(1, 4), e = r.int(1, 3); if (a * e - b * d === 0) continue; const x = r.int(2, 12), y = r.int(2, 12), u = r.int(1, 9), v = r.int(1, 9); return { a, b, d, e, x, y, u, v, A: a * x + b * y, B: d * x + e * y, p: u * a + v * d, q: u * b + v * e }; } },
  tell = k => `Product A needs ${k.a} h of cutting and ${k.d} h of sewing. Product B needs ${k.b} h of cutting and ${k.e} h of sewing. There are ${k.A} h of cutting and ${k.B} h of sewing.`,
  binom = (n, k) => { let v = 1; for (let i = 1; i <= k; i++) v = v * (n - k + i) / i; return v; },
  tab = (h, rows) => `<div class="scroll"><table><thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
Lessons.r0 = { code: 'R0', title: 'First optimization', cpim: null, lead: 'You have two products, two machines, and not enough hours. Which mix earns the most? This small question contains almost all ideas of operations research: a decision, a goal, limits, a proof that nothing better exists, and the price of one more hour.', strands: [],
  days: [['Two bags, two machines', ['shop', 'model', 'guess', 'drill1'], 55, 'You will translate a story into decisions, a goal and limits, and see three sensible rules fail.'],
    ['Draw all possible plans', ['half', 'region', 'slide', 'solve', 'drill2'], 60, 'You will turn every limit into a picture, and find the best plan with a ruler and two equations.'],
    ['Why is it always a corner?', ['segment', 'proof', 'special', 'many', 'drill3'], 65, 'You will prove the most useful fact about such problems, and see why it is still not enough for a computer.'],
    ['What is one more hour worth?', ['hour', 'cert', 'spare', 'range', 'drill4'], 65, 'You will calculate the value of an hour, and use it to prove that no better plan exists.'],
    ['When the numbers change', ['tilt', 'third', 'single', 'whole', 'drill5'], 65, 'You will find out how wrong a price may be before the plan changes, and whether a new product is worth its hours.'],
    ['Let the computer search', ['brute', 'size', 'trucks', 'drill6'], 60, 'You will let a program try all plans, see where this ends, and solve a problem that asks for the lowest cost.'],
    ['From the plan to the workshop', ['wages', 'line', 'full', 'mail', 'drill7'], 55, 'You will find the mistakes that make a perfect calculation useless, and write to the owner.']],
  sections: [
  /* ================= Part 1 ================= */
  { id: 'shop', lens: 'sc', title: 'A workshop on Monday morning', html: R`
<p>A small workshop makes two bags. A daypack brings ${PX} thousand VND: the selling price minus the fabric, the zippers and everything else that is paid for each bag. A travel bag brings ${PY} thousand.</p>
<p>Each bag needs time on two machines:</p>
${tab(['', 'Daypack', 'Travel bag', 'Hours per week'], [['Cutting', '1 h', '3 h', CUT], ['Sewing', '2 h', '2 h', SEW]])}
<p>Everything that is made can be sold. How many of each should the workshop make this week? Try it before you read on.</p>
<div data-fig="plan"></div>
<p>You notice two things. First, it is easy to find a plan that works, and hard to know whether it is the best one. Second, when you make more of one bag, you must make less of the other. The hours are the real problem, not the money.</p>
<div data-ask="0"></div>` },
  { id: 'model', lens: 'math', title: 'Three questions make a model', html: R`
<p>Almost every optimization model answers three questions, always in this order.</p>
<p><b>1. What can I decide?</b> The number of daypacks $x$ and the number of travel bags $y$. These are the [[decision variables::The numbers that you may choose. Everything else in the model is given]]. The price is not one of them here, and neither are the hours.</p>
<p><b>2. What do I want?</b> As much money as possible. Write it with the decisions. This is the [[objective function::What you want to make as large or as small as possible, written with the decision variables]]:</p>
$$\max\; ${PX}\,x + ${PY}\,y$$
<p><b>3. What stops me?</b> The hours. And you cannot make minus 5 bags. These are the [[constraints::The conditions that every plan must meet. Usually written with ≤, ≥ or =]]:</p>
$$\begin{aligned} x + 3y &\le ${CUT} && \text{(cutting)} \\ 2x + 2y &\le ${SEW} && \text{(sewing)} \\ x, y &\ge 0 \end{aligned}$$
<p>Check the units of the first line: 1 hour per daypack times $x$ daypacks plus 3 hours per travel bag times $y$ travel bags is hours. On the right there are hours too. If the units do not match, the model is wrong. This check costs ten seconds, and it finds most mistakes.</p>
<p>A plan that meets all limits is called [[feasible::A plan that meets every constraint. It may be good or bad, but it is possible]]. The word says nothing about its quality. Making nothing at all is feasible too.</p>
<p>All functions here are of the kind "number times $x$ plus number times $y$". No $x^2$, no $x \cdot y$, no "if". Therefore this is a [[linear program::An optimization problem in which the goal and all limits are linear. "Program" is an old word for a plan]]. "Program" has nothing to do with computers. In the 1940s, the military used the word for a plan. {{dan}}</p>
<div data-ask="1"></div><div data-ask="2"></div>
<div data-run="0"></div>` },
  { id: 'guess', lens: 'sc', title: 'Three sensible rules, three losses', html: R`
<p>How do people decide this without a model? With a rule.</p>
${tab(['Rule', 'Plan', 'Money per week'], [['"Make the bag that brings more money"', 'Travel bags only. Cutting allows 30', fmt(30 * PY)], ['"Money per hour of sewing": 200 against 300', 'Travel bags first, again 30', fmt(30 * PY)], ['"Money per hour of cutting": 400 against 200', 'Daypacks first. Sewing allows 50', fmt(50 * PX)], ['<b>The best plan</b>', `<b>${XS} daypacks and ${YS} travel bags</b>`, `<b>${fmt(ZS)}</b>`]])}
<p>Each rule sounds reasonable. The best of them loses ${pc(1 - 50 * PX / ZS)}. And two people with two good rules will argue forever.</p>
<p>What is wrong with the rules? Each one looks at a single number. After 30 travel bags, all cutting hours are gone, and 40 hours of sewing stand still. After 50 daypacks, sewing is full, and 40 hours of cutting stand still. In T1 you saw the same thing with the cheapest route: a good first step can block better steps later. You need a method that looks at both limits <b>at the same time</b>.</p>
<p>Before 1947, planners worked with such ground rules. Dantzig, who invented the general method, wrote that rules can at best serve a goal. They are not the goal itself. {{dan}} His change was to write down the goal as a function, and then to search for the best plan.</p>
<div data-ask="3"></div>` },
  { id: 'drill1', lens: 'math', title: 'Practice: from the story to the model', html: R`<div data-drills="0-4"></div>` },
  /* ================= Part 2 ================= */
  { id: 'half', lens: 'math', title: 'A limit cuts the page in two', html: R`
<p>A plan is two numbers, so it is a point: $x$ to the right, $y$ up. The plan "30 daypacks, 20 travel bags" is the point $(30, 20)$. Now every limit becomes a picture.</p>
<p>Take cutting, $x + 3y \le ${CUT}$. First draw the border, where all hours are used: $x + 3y = ${CUT}$. It is a line, so two points are enough. The easiest ones are on the axes:</p>
<ul><li>No daypacks, $x = 0$: then $3y = ${CUT}$, so $y = 30$. Point $(0, 30)$.</li><li>No travel bags, $y = 0$: then $x = 90$. Point $(90, 0)$.</li></ul>
<p>Which side is allowed? Test one point that is not on the line. The origin is the easiest: $0 + 0 \le ${CUT}$ is true. So the side with the origin is allowed. It is called a half-plane.</p>
<p>What does the slope mean? Solve for $y$: $y = 30 - \frac{1}{3}x$. If you make 3 more daypacks, you must give up 1 travel bag, as far as cutting is concerned. For sewing, $y = 50 - x$: one for one. <b>The two machines have different opinions about the exchange.</b> This is the reason why the problem is interesting.</p>
<div data-ask="4"></div>` },
  { id: 'region', lens: 'math', title: 'All plans that are possible', html: R`
<p>A plan must please both machines. So it must lie in both half-planes, and to the right of and above the axes. What is left is the [[feasible region::The set of all feasible plans. With two decisions it is an area on paper]].</p>
<div data-fig="region"></div>
<p>Look at the corners. $(0, 0)$: make nothing. $(50, 0)$: only daypacks, until sewing is full. $(0, 30)$: only travel bags, until cutting is full. And the point where the two borders cross. There, both machines are full.</p>
<p>Points inside the region leave hours unused on both machines. From each of them you can go up or to the right and earn more. So the best plan cannot lie inside. It must lie on the border. But where?</p>
<div data-ask="5"></div>` },
  { id: 'slide', lens: 'math', title: 'Push the line', html: R`
<p>Ask a simpler question: which plans bring exactly 12,000? They satisfy $${PX}x + ${PY}y = 12{,}000$. This is again a line, through $(30, 0)$ and $(0, 20)$. Which plans bring 18,000? A line through $(45, 0)$ and $(0, 30)$. It has the same slope and lies farther out.</p>
<p>All lines of equal money are parallel, because the slope does not depend on the amount: $y = \frac{z}{${PY}} - \frac{${PX}}{${PY}}x$. The slope is $-\frac{2}{3}$. It says: 3 daypacks bring as much as 2 travel bags.</p>
<p>So take a ruler with this slope, and push it away from the origin as far as possible, until it touches the region for the last time.</p>
<div data-fig="slide"></div>
<p>The last contact is a corner, the crossing of the two borders. Look why it is this one. The slope $\frac{2}{3}$ lies between the two slopes of the borders, $\frac{1}{3}$ and $1$. The money line is steeper than the cutting line and flatter than the sewing line. So it can only rest on the corner between them.</p>
<div data-ask="6"></div>` },
  { id: 'solve', lens: 'math', title: 'Two equations', html: R`
<p>The picture tells you which corner. It does not tell you the exact numbers. At this corner both machines are full, so both limits are equations:</p>
$$\begin{aligned} x + 3y &= ${CUT} \\ 2x + 2y &= ${SEW} \end{aligned}$$
<p>Make one letter disappear. Divide the second line by 2: $x + y = 50$. Subtract it from the first: $2y = 40$, so $y = ${YS}$. Then $x = 50 - 20 = ${XS}$.</p>
<p>Check: cutting $${XS} + 3 \cdot ${YS} = 90$, sewing $2 \cdot ${XS} + 2 \cdot ${YS} = 100$. Money: $${PX} \cdot ${XS} + ${PY} \cdot ${YS} = ${fmt(ZS).replace(',', '{,}')}$, that is 24 million VND a week.</p>
<div class="key"><p>The whole method: write the model, draw the borders, push the money line, and solve the two equations of the last corner.</p></div>
<p>You can also skip the pushing. Calculate the money at every corner, and take the largest: 0, ${fmt(50 * PX)}, ${fmt(ZS)} and ${fmt(30 * PY)}. This gives the same answer, if you can be sure that the best plan is a corner. So far you have only seen it in one picture. In the next part you will prove it.</p>
<div data-ask="7"></div>` },
  { id: 'drill2', lens: 'math', title: 'Practice: borders and corners', html: R`<div data-drills="4-9"></div>` },
  /* ================= Part 3 ================= */
  { id: 'segment', lens: 'math', title: 'Walk from one plan to another', html: R`
<p>Take two plans, $A = (50, 0)$ and $B = (0, 30)$. Use plan $B$ for a share $\lambda$ of the week, and plan $A$ for the rest. This gives a mixed plan $\lambda B + (1 - \lambda)A$. When $\lambda$ goes from 0 to 1, the mixed plan walks on the straight line from $A$ to $B$.</p>
<div data-fig="walk"></div>
<p>Two facts are needed.</p>
<p><b>Fact 1. If A and B are feasible, every mixed plan is feasible.</b> Look at one limit, $ax + by \le c$. Plan $A$ uses at most $c$ hours, plan $B$ too. The mixed plan uses $\lambda \cdot (\text{hours of } B) + (1 - \lambda) \cdot (\text{hours of } A) \le \lambda c + (1 - \lambda)c = c$. A region with this property is called [[convex region::A set in which the straight line between any two of its points stays inside. No holes and no dents]]. It is the brother of the convex function in T2.</p>
<p><b>Fact 2. The money of a mixed plan is the mixed money:</b></p>
$$z(\lambda) = \lambda z_B + (1 - \lambda) z_A = z_A + \lambda\,(z_B - z_A)$$
<p>As a function of $\lambda$ this is a straight line. It rises all the way, or it falls all the way, or it is flat. It can never have a hill in the middle. So <b>on any walk, one of the two ends is at least as good as every point between them</b>.</p>
<div data-ask="8"></div>` },
  { id: 'proof', lens: 'math', title: 'The proof', html: R`
<p>Suppose somebody shows you a feasible plan $P$ and says that it is the best. We will find a corner that is at least as good. (The region is closed on all sides, as in our workshop.)</p>
<p><b>Step 1. From the inside to the border.</b> Draw any straight line through $P$. It leaves the region on both sides, at two border points. $P$ lies between them. By Fact 2, one of the two ends is at least as good as $P$. Go there.</p>
<p><b>Step 2. From the border to a corner.</b> You now stand on an edge of the region. An edge is a straight piece between two corners. By Fact 2 again, one of the two corners is at least as good as the point where you stand. Go there.</p>
<p>Now you stand on a corner, and on the way the money never became less. So for every plan there is a corner that is at least as good. If you know the best corner, no plan in the whole region can beat it. $\blacksquare$</p>
<p>Look back at what the proof used: only straight lines. The goal is linear, and the limits are linear. With a price that falls when you sell more, the money along a walk would be a curve. It could have a hill in the middle, and the proof would break. This is why "linear" is more than a detail.</p>
<p>With three products the region is a body, like a cut stone, and the proof needs one more step: from the inside to a face, from the face to an edge, from the edge to a corner. With 1,000 products you cannot draw anything any more, but the same steps work.</p>
<div data-ask="9"></div>` },
  { id: 'special', lens: 'math', title: 'Three special cases', html: R`
<p><b>More than one best plan.</b> A travel bag brings ${PY}. Suppose a daypack brings ${PY} too. Then the money line has the slope $-1$, exactly like the sewing border. At the end the ruler lies on a whole edge. $(30, 20)$ and $(50, 0)$ both bring ${fmt(50 * PY)}, and all plans between them too. This is good news: you may choose by another reason, for example fewer types of zipper.</p>
<p><b>No feasible plan.</b> A customer has a contract for 35 travel bags. This needs 105 hours of cutting, and there are ${CUT}. The region is empty. The model is not broken. It has found out that your promises do not fit together. Now you can ask which one must be changed.</p>
<p><b>No limit.</b> The computer answers "unbounded": the money can grow forever. In real life this does not exist. You have forgotten a constraint, or you wrote $\ge$ where $\le$ should be.</p>
<div data-ask="10"></div>` },
  { id: 'many', lens: 'tech', title: 'Then just test all corners?', html: R`
<p>A corner is the crossing of two borders. In the workshop there are 4 borders (two machines and two axes), so there are $\binom{4}{2} = 6$ crossings. 4 of them are feasible. That is quickly done.</p>
<p>With 50 products and 30 machines, a corner needs 50 borders at the same time, chosen from 80. How many choices are there? You know the formula from T4:</p>
$$\binom{80}{50} \approx 8.9 \cdot 10^{21}$$
<p>A computer that tests a billion of them per second needs about ${fmt(binom(80, 30) / 1e9 / 3.156e7 / 1000)} thousand years. And this is a small company.</p>
<p>The way out is a clever walk. Start at any corner. Look only at the corners next to it. If one of them brings more, go there. If none does, stop. Because the region is convex and the money is linear, no hill can be hidden behind a valley: the best of the neighborhood is the best of all (T2). This is the idea of the <b>simplex method</b>. Dantzig himself first thought that it was a bad idea to run along the outside edges. {{dan}} In practice it needs surprisingly few steps. You will build it in R2.</p>
<p>Dantzig gives a famous example: 70 people for 70 jobs. There are more than $10^{100}$ ways to do it. To test them all would take longer than the age of the universe, with every computer in the world. A linear program finds the best one in a moment. {{dan}}</p>
<div data-ask="11"></div>` },
  { id: 'drill3', lens: 'math', title: 'Practice: mixed plans and corners', html: R`<div data-drills="9-12"></div>` },
  /* ================= Part 4 ================= */
  { id: 'hour', lens: 'math', title: 'Overtime for the cutting machine?', html: R`
<p>A worker offers to run the cutting machine for some more hours a week, for ${OVER} thousand an hour. Is this a good offer? Nobody can say it by feeling. Calculate it. With 91 hours of cutting, solve the two equations again:</p>
$$x + 3y = 91,\quad x + y = 50 \quad\Rightarrow\quad y = 20.5,\; x = 29.5$$
<p>The money is $${PX} \cdot 29.5 + ${PY} \cdot 20.5 = ${fmt(at(91, 100)[1]).replace(',', '{,}')}$. That is <b>${DU}</b> more than before. So one hour of cutting is worth ${DU} thousand, and the worker wants ${OVER}. Say no, politely.</p>
<p>Now the sewing machine, with 101 hours: $x + y = 50.5$, so $2y = 39.5$, $y = 19.75$ and $x = 30.75$. The money is ${fmt(at(90, 101)[1])}. One hour of sewing is worth <b>${DV}</b>. For ${OVER}, hire the worker for this machine.</p>
<p>This value is called the [[shadow price::How much the best result improves if a limit is raised by one unit. It is not a price in the market, but the value of the hour inside this plan]]. Nobody wrote it into the model. It comes out of the model. Look at what really happens with one more hour of cutting: you do not simply add something. You make half a travel bag more <b>and half a daypack less</b>. The best plan rearranges itself.</p>
<div data-fig="hour"></div>
<div data-ask="12"></div>` },
  { id: 'cert', lens: 'math', title: 'A proof that fits on one line', html: R`
<p>With the two values you can prove that ${fmt(ZS)} is the maximum, without any picture. Take the two limits. Multiply the first by ${DU} and the second by ${DV}. Both numbers are positive, so the direction of $\le$ stays (T1). Then add:</p>
$$\begin{aligned} ${DU} \cdot (x + 3y) &\le ${DU} \cdot ${CUT} = 9{,}000 \\ ${DV} \cdot (2x + 2y) &\le ${DV} \cdot ${SEW} = 15{,}000 \\ \hline 400x + 600y &\le 24{,}000 \end{aligned}$$
<p>On the left stands exactly the money of the plan. So <b>every</b> plan that respects both machines brings at most 24,000. And $(30, 20)$ brings 24,000. Finished. Nobody can do better, not even with a supercomputer.</p>
<p>This is a certificate. To find the plan may be hard work. To check it, you need two multiplications and one addition. Whenever a program gives you a "best plan", you can ask it for such numbers.</p>
<p>How do you find the two numbers? Call them $u$ for cutting and $v$ for sewing. The left side must become $${PX}x + ${PY}y$:</p>
$$\begin{aligned} u + 2v &= ${PX} && \text{(daypack)} \\ 3u + 2v &= ${PY} && \text{(travel bag)} \end{aligned} \quad\Rightarrow\quad 2u = 200,\; u = ${DU},\; v = ${DV}$$
<p>Read the lines as a story. A daypack uses 1 hour of cutting and 2 of sewing. If the hours cost $u$ and $v$, the bag costs $u + 2v$. At the right values, each bag that you make is worth <b>exactly</b> the hours that it uses. This second view of the same problem is called the dual. R3 is about it.</p>
<div data-ask="13"></div>` },
  { id: 'spare', lens: 'sc', title: 'A limit that costs nothing', html: R`
<p>The workshop also has a machine for packing: 0.5 hours for each bag, 40 hours a week. The best plan uses $0.5 \cdot 50 = 25$ of them. What is one more hour of packing worth?</p>
<p>Nothing. 15 hours are already free, and nobody uses them. In general: <b>if a limit is not fully used, its shadow price is zero.</b> And the other way round: if an hour has a positive value, the machine must be full. Otherwise you would first use what is there.</p>
<p>Only the full machines hold the workshop back. They are called [[bottleneck::A resource that limits the result. Its shadow price is positive]] machines. A plan with 20 machines typically has only a few of them. This is why a good manager asks one question again and again: what is the bottleneck this week? Money for a faster packing machine would be wasted, although it may be old and ugly.</p>
<div data-ask="14"></div>` },
  { id: 'range', lens: 'math', title: 'How long is the value true?', html: R`
<p>One hour of cutting is worth ${DU}. Are 100 more hours worth 10,000? Follow the plan while the hours $c$ for cutting grow. The two equations give:</p>
$$y = \frac{c - 50}{2} \qquad\qquad x = 50 - y = \frac{150 - c}{2}$$
<p>Both must stay at or above zero. $y \ge 0$ needs $c \ge 50$, and $x \ge 0$ needs $c \le 150$. So the value of ${DU} is true from 50 to 150 hours.</p>
${tab(['Hours of cutting', 'Best plan', 'Money', 'Value of the next hour'], [[40, at(40, 100)], [50, at(50, 100)], [90, at(90, 100)], [150, at(150, 100)], [200, at(200, 100)]].map(([c, w]) => [c, `${fmt(w[0][0])} daypacks, ${fmt(w[0][1])} travel bags`, fmt(w[1]), fmt(at(c + 1, 100)[1] - w[1])]))}
<p>Below 50 hours, cutting is so scarce that sewing stands still. Then an hour is worth 400: a whole daypack more. Above 150, cutting is no problem any more, and more of it is worth nothing.</p>
<p>Draw the best money against the hours. The curve rises, first steeply, then less, then not at all. It is concave (T5). <b>The more you have of something, the less one more is worth.</b> For a linear program this is always so, and you can see it in the figure above. So a shadow price is an answer to "one more", not to "a hundred more".</p>
<div data-ask="15"></div>
<div data-run="1"></div>` },
  { id: 'drill4', lens: 'math', title: 'Practice: the value of an hour', html: R`<div data-drills="12-17"></div>` },
  /* ================= Part 5 ================= */
  { id: 'tilt', lens: 'math', title: 'What if the price is wrong?', html: R`
<p>The ${PX} for a daypack is an estimate. The fabric may become more expensive. Must you calculate everything again each time?</p>
<p>Think of the ruler. A new price does not move the borders. It only <b>tilts</b> the money line. With the price $p$ for a daypack, its slope is $\frac{p}{${PY}}$. The corner $(30, 20)$ stays the best as long as this slope lies between the slopes of the two borders:</p>
$$\frac{1}{3} \le \frac{p}{${PY}} \le 1 \qquad\Longleftrightarrow\qquad 200 \le p \le 600$$
<div data-fig="tilt"></div>
<p>That is a very wide range. The estimate may be wrong by 50% in both directions, and the plan is still right. The <b>money</b> changes with every step, but the <b>decision</b> does not. In T2 you met the same thing with the order size: bad data, good decision.</p>
<p>But at 200 and at 600 the plan jumps, from one corner to another. This is a typical property of linear programs. For a long time nothing happens, and then everything happens at once. So before you spend a week on better data, calculate the range. If your doubt lies inside it, go home. If a border is near, this one number deserves your week.</p>
<div data-ask="16"></div>` },
  { id: 'third', lens: 'sc', title: 'A new bag wants to join', html: R`
<p>A designer brings a belt bag. It needs 2 hours of cutting and 1 hour of sewing, and it brings 330 thousand. Should you make it?</p>
<p>You do not need a new optimization. Ask what its hours are worth in the present plan:</p>
$$2 \cdot ${DU} + 1 \cdot ${DV} = 350$$
<p>To make one belt bag, you must take 2 hours and 1 hour away from the other bags. This costs 350. The belt bag brings only 330. So it would lower the result by 20 per piece. Say no, although 330 is a lot of money and nobody would lose a single dong on it.</p>
<p>From 350 on, it is welcome. This is opportunity cost again (T1), but now it has an exact number. The shadow prices are like a price list for your own hours. Every new idea can be tested with it in one line. If there are a hundred ideas on the table, this one line sorts out the bad ones before anybody has to build a new model.</p>
<div data-ask="17"></div>` },
  { id: 'single', lens: 'math', title: 'When the simple rule is right', html: R`
<p>In Part 1, the rule "money per hour" failed. But there is one case in which it is perfect: when only <b>one</b> machine is the bottleneck. Here is the proof. Let product $i$ need $a_i$ hours of this machine and bring $p_i$. If $h_i = a_i x_i$ are the hours that it gets, then</p>
$$\sum_i p_i x_i = \sum_i \frac{p_i}{a_i}\, h_i \;\le\; \Big(\max_i \frac{p_i}{a_i}\Big) \sum_i h_i \;\le\; \Big(\max_i \frac{p_i}{a_i}\Big) \cdot (\text{hours})$$
<p>Every hour brings $\frac{p_i}{a_i}$, so give all hours to the product with the largest ratio. If its demand is limited, make as much as you can sell, then take the second best, and so on. This is the famous rule of the theory of constraints: <b>money per minute of the bottleneck</b>, not money per piece.</p>
<p>An example. Three jams share one filling machine with 40 hours:</p>
${tab(['', 'Money per box', 'Minutes per box', 'Money per hour', 'Can be sold'], [['Fig', '90', '12', '450', '100'], ['Mango', '60', '5', '720', '240'], ['Lime', '50', '6', '500', '300']])}
<p>Mango first: 240 boxes need 20 hours. Then lime: the other 20 hours give 200 boxes. Fig, the jam with the most money per box, is not made at all.</p>
<p>With two bottlenecks, an hour on one machine and an hour on the other are not the same thing, and there is no single ratio any more. Then you need the shadow prices. They tell you how to add different hours together.</p>
<div data-ask="18"></div>` },
  { id: 'whole', lens: 'math', title: 'Half a bag', html: R`
<p>With 91 hours of cutting, the best plan was 29.5 daypacks and 20.5 travel bags. Nobody buys half a bag. If you make thousands of pieces, round and forget it. The error is tiny. (For a weekly plan, half a bag may even mean "finish it next Monday".)</p>
<p>With <b>small</b> numbers, rounding can go badly wrong. A van has 10 m³. Machine A needs 6 m³ and brings 13. Machine B needs 5 m³ and brings 10.</p>
${tab(['Way', 'Load', 'Brings'], [['Money per m³: A 2.17, B 2.00. So take A', '1.67 of A (impossible)', '21.7'], ['Rounded down', '1 of A, 4 m³ empty', '13'], ['The best real load', '2 of B, the van is full', '<b>20</b>']])}
<p>The best load uses only the machine that is worse in both rankings, per piece and per m³. Linhares showed that this is not a strange exception: as soon as you may only make whole products, the best mix can contain the products that every rule puts last, even with a single bottleneck. {{lin}}</p>
<p>So whole numbers change the game. The proof about corners used mixed plans, and half of a plan is not allowed any more. Such problems are much harder for a computer too. They are the subject of R6 and of the whole of stage 4.</p>
<div data-ask="19"></div>
<div data-essay="0"></div>` },
  { id: 'drill5', lens: 'math', title: 'Practice: prices, new products, bottlenecks', html: R`<div data-drills="17-22"></div>` },
  /* ================= Part 6 ================= */
  { id: 'brute', lens: 'tech', title: 'Try everything', html: R`
<p>A computer does not need a ruler. For whole numbers, the simplest program tries every plan: 0 to 50 daypacks, and for each of them 0 to 30 travel bags. That is $51 \cdot 31 = ${fmt(51 * 31)}$ plans. Two loops, one test, and one variable for the best plan so far.</p>
<div data-fig="brute"></div>
<p>This is called [[brute force::Trying every possible solution. Simple and always right, but only for small problems]]. It has three great advantages. It is easy to write. It cannot be wrong about convexity, whole numbers or strange rules. And it gives you a safe answer against which you can test a clever method. Good programmers write the stupid version first.</p>
<div data-run="2"></div>
<p>It also makes it easy to answer "what if" questions. Put the search into a function, call it with other hours, and you get the shadow prices without any algebra.</p>
<div data-run="3"></div>
<div data-ask="20"></div>` },
  { id: 'size', lens: 'tech', title: 'Where it ends', html: R`
<p>Now add products. If each product has 50 possible amounts, two products have $50^2 = 2{,}500$ plans, three have 125,000, and $n$ products have $50^n$. At a billion plans per second:</p>
${tab(['Products', 'Plans', 'Time'], [[2, '2,500', 'nothing'], [5, '312,500,000', '0.3 seconds'], [6, '1.6 · 10¹⁰', '16 seconds'], [8, '3.9 · 10¹³', '11 hours'], [10, '9.8 · 10¹⁶', '3 years'], [15, '3.1 · 10²⁵', 'nearly a billion years']])}
<p>Between 6 and 10 products lies the border between "a coffee" and "never". A computer that is 1,000 times faster moves this border by less than two products, because each product multiplies the work by 50. In T2 you learned to see this: it is exponential growth.</p>
<p>So the size of the problem kills brute force, and only structure can help. For linear problems the structure is: convex region, straight goal, best plan at a corner, walk from corner to corner. That is why people care so much whether a model is linear. It decides whether the problem with 10,000 products can be solved before lunch, or not at all.</p>
<div data-ask="21"></div>` },
  { id: 'trucks', lens: 'sc', title: 'The other direction: as cheap as possible', html: R`
<p>Many problems in a supply chain ask for the lowest cost. A customer needs at least 80 tons and 600 m³ of transport each week. You can rent two kinds of trucks:</p>
${tab(['', 'Small', 'Large', 'Needed'], [['Tons', '2', '8', 'at least 80'], ['m³', '20', '40', 'at least 600'], ['Cost per trip, thousand VND', '1,200', '3,200', '']])}
<p>The three questions again. Decide: $s$ small and $l$ large trips. Goal: as cheap as possible. Limits: enough tons, enough space.</p>
$$\min\; 1200\,s + 3200\,l \qquad\text{with}\qquad 2s + 8l \ge 80,\quad 20s + 40l \ge 600,\quad s, l \ge 0$$
<p>The picture is turned around. The allowed plans lie <b>above</b> the borders, and the region goes on forever to the upper right. That is no problem, because you push the cost line in the other direction, towards the origin.</p>
<div data-fig="trucks"></div>
<p>The corner: divide the lines by 2 and by 20. $s + 4l = 40$ and $s + 2l = 30$. So $l = 5$ and $s = 20$, for 40,000. Only small trucks or only large ones would cost 48,000.</p>
<p>The certificate works too, now with $\ge$. Multiply the tons by 200 and the space by 40, and add:</p>
$$200\,(2s + 8l) + 40\,(20s + 40l) = 1200s + 3200l \;\ge\; 200 \cdot 80 + 40 \cdot 600 = 40{,}000$$
<p>So nobody can do it for less. And the two numbers are useful for the sales team: the last ton costs 200, the last m³ costs 40. If a new customer asks for 5 more tons and 10 more m³, his freight costs you $5 \cdot 200 + 10 \cdot 40 = 1{,}400$. Below this price, you lose money on him.</p>
<div data-ask="22"></div>
<div data-run="4"></div>` },
  { id: 'drill6', lens: 'math', title: 'Practice: search and lowest cost', html: R`<div data-drills="22-25"></div>` },
  /* ================= Part 7 ================= */
  { id: 'wages', lens: 'sc', title: 'The wrong goal', html: R`
<p>A perfect calculation with a wrong goal gives a perfect wrong plan. The most frequent mistake looks very professional. The accountant says: "You forgot the wages. An hour costs ${OVER}. A daypack needs 3 hours, so it brings only $400 - 360 = 40$. A travel bag needs 5 hours, so it brings $600 - 600 = 0$."</p>
<p>With these numbers the best plan is 50 daypacks and not a single travel bag. But look at the bank account at the end of the week:</p>
${tab(['Plan', 'From the bags', 'Wages for 190 hours', 'Left'], [['30 daypacks, 20 travel bags', '24,000', '22,800', '<b>1,200</b>'], ['50 daypacks', '20,000', '22,800', '−2,800']])}
<p>The workers have a contract. They are paid for the week, whether a machine runs or not. The wages are the same in both plans, so they must not decide between them. By spreading them over the bags, the accountant has made a fixed cost look like a cost of the bag.</p>
<div class="key"><p>Put into the goal only what <b>changes</b> with the decision. Money that is spent in any case is a sunk cost (S4) for this week.</p></div>
<p>If workers can really be sent home without pay, or if you pay for overtime, then the wage does change with the plan, and it belongs into the goal. So the right question is never "what does an hour cost?", but "what will we pay less if we do not use it?".</p>
<div data-ask="23"></div>` },
  { id: 'line', lens: 'sc', title: 'What the straight lines assume', html: R`
<p>Every line in the model is a promise about the real world. Check four of them.</p>
<div class="scroll"><table class="terms"><thead><tr><th>Assumption</th><th>When it fails</th></tr></thead><tbody>
<tr><td>Proportional</td><td>Twice as many bags need twice as many hours. It fails if you must first set up the machine, or if people become faster with practice</td></tr>
<tr><td>Additive</td><td>The hours of both bags add up. It fails if changing from one bag to the other costs time</td></tr>
<tr><td>Divisible</td><td>Parts of a bag are allowed. It fails for ships, machines and other large things</td></tr>
<tr><td>Certain</td><td>All numbers are known. It almost always fails a little</td></tr></tbody></table></div>
<p>And there is a hidden fifth one: everything that is made can be sold at the same price. If the shop takes at most 15 travel bags, add the line $y \le 15$. The best plan becomes 35 daypacks and 15 travel bags for ${fmt(35 * 400 + 15 * 600)}. Now cutting has $90 - 35 - 45 = 10$ hours left, and an hour of cutting is suddenly worth nothing.</p>
<p>A model that is wrong in one of these points is not useless. Roy and colleagues built such a mix model for a plywood company in Mexico. They report that the managers became much more active in the planning, because they could try their own ideas. {{roy}} The model does not replace the discussion. It makes the discussion better.</p>
<div data-ask="24"></div>` },
  { id: 'full', lens: 'math', title: 'A plan without air', html: R`
<p>The best plan uses 100% of both machines. On paper this is perfect. What happens on Thursday, when a needle breaks?</p>
<p>Use what you know from T5 and T6. The 2 hours of sewing per bag are an average. For a single bag, the time varies with a standard deviation of half an hour, say. For 50 bags, independent of each other, the total has the average 100 and the standard deviation $0.5 \cdot \sqrt{50} = 3.5$ hours. It is a sum of many small parts, so a bell. The chance that it takes longer than the 100 hours that you have is <b>50%</b>. Every second week you will not finish.</p>
<p>So leave some air. Plan with 95 hours of sewing instead of 100. The best plan is then ${fmt(at(90, 95)[0][0], 1)} daypacks and ${fmt(at(90, 95)[0][1], 1)} travel bags, and it brings ${fmt(at(90, 95)[1])}. You give up $5 \cdot ${DV} = 750$, about 3%. In return, the plan fails only if the work takes 5 hours longer than expected. That is $z = 5 / 3.45 = 1.45$, a chance of about 7%.</p>
<p>The shadow price has told you what the safety costs. Now it is a decision and not a feeling: is a reliable delivery date worth 750 thousand a week? In S17 you will see that a full machine has an even larger problem: queues.</p>
<div data-ask="25"></div>` },
  { id: 'mail', lens: 'sc', title: 'Tell the owner', html: R`
<p>The owner did not study mathematics. She wants to know what to do on Monday, what it brings, and how sure you are. She does not want to see an inequality. A good message has five parts:</p>
<ol><li>The plan, in one sentence.</li><li>What it brings, compared with what she does today.</li><li>The bottleneck, and what one more hour there is worth.</li><li>How wrong the numbers may be before the plan changes.</li><li>What the model does not know.</li></ol>
<p>The third and the fourth point are the gift of optimization. Everybody can propose a plan. But "a sewing hour is worth ${DV}, so pay up to this for overtime" is something that nobody in the workshop knew before.</p>
<div data-essay="1"></div>
<p>You have now finished the last lesson of this stage. In project 1 you put everything together: 500 real products, a week of work, and one page for a manager.</p>` },
  { id: 'drill7', lens: 'math', title: 'Practice: from model to reality', html: R`<div data-drills="25-28"></div>` }],
  asks: [
    { q: 'You make 20 daypacks and 20 travel bags. How many hours of sewing stay free?', num: 20, tol: .01, hint: 'Each bag needs 2 hours of sewing.', why: '$100 - 2 \\cdot 40 = 20$. Cutting has $90 - 20 - 60 = 10$ hours left. So both machines still have time, and this plan is not the best one.' },
    { q: 'A shop has 200,000 dollars and chooses how much of three products to buy, so that the profit is as large as possible. What are the decision variables?', opts: [['The amounts of the three products', 'These are the numbers that the shop may choose.'], ['The 200,000 dollars', 'This is given. It is a limit.'], ['The profit', 'It is the goal. It follows from the decisions.']] },
    { q: 'A van may carry at most 3 tons. A box of type A weighs 20 kg, a box of type B 50 kg. Which limit is right?', opts: [['$20a + 50b \\le 3000$', 'Kilograms on both sides.'], ['$20a + 50b \\le 3$', 'Left kilograms, right tons. The units do not match, and the plan would contain no box at all.'], ['$a + b \\le 3000$', 'This counts boxes and not weight.']] },
    { q: 'Why does "make the bag that brings more money" fail here?', opts: [['It does not see that a travel bag uses three times as much cutting', 'The price of a bag is not only its material. It also takes hours away from others.'], ['Because the price of the travel bag is wrong', 'The numbers are right. The rule is too simple.'], ['Because the workshop should make equal numbers of both', 'This would be 22.5 of each, and it brings only 22,500.']] },
    { q: 'Sewing: $2x + 2y \\le 100$. Which point lies on its border?', opts: [['(20, 30)', '$40 + 60 = 100$. All sewing hours are used.'], ['(20, 20)', '$80$. It is allowed, but 20 hours are free.'], ['(50, 50)', '$200$. Far outside.']] },
    { q: 'What is the smallest amount of money among the four corners of the region?', num: 0, tol: .001, hint: 'One corner is very boring.', why: 'The corner $(0, 0)$: make nothing. It is feasible, but it is the worst plan.' },
    { q: 'A plan brings 21,000 with 0 daypacks. How many travel bags would this be, and is it feasible?', opts: [['35, and it is not feasible', '$35 \\cdot 600 = 21{,}000$. Cutting would need 105 hours. But other plans on the same money line are feasible, for example 30 daypacks and 15 travel bags.'], ['35, and it is feasible', 'Check cutting: $3 \\cdot 35 = 105$ hours.'], ['30, and it is feasible', '30 travel bags bring only 18,000.']] },
    { q: 'Solve: $x + 2y = 40$ and $3x + 2y = 60$. What is $y$?', num: 15, tol: .001, hint: 'Subtract the first line from the second. $y$ disappears.', why: '$2x = 20$, so $x = 10$. Then $2y = 30$ and $y = 15$.' },
    { q: 'Plan A brings 10,000 and plan B 16,000. You use A for a quarter of the week and B for the rest. What does the mixed plan bring?', num: 14500, tol: .5, hint: '$0.25 \\cdot 10{,}000 + 0.75 \\cdot 16{,}000$', why: '$2{,}500 + 12{,}000 = 14{,}500$. It lies between the two, always.' },
    { q: 'Which change would break the proof that a corner is best?', opts: [['The price of a daypack falls when you sell more of them', 'Then the money along a walk is a curve and may have its top in the middle.'], ['A third machine with 70 hours', 'One more straight border. The region has other corners, but the proof stays.'], ['Travel bags bring 900 and not 600', 'The money is still linear.']] },
    { q: 'A program says "infeasible". What do you do first?', opts: [['Look for the limits that contradict each other', 'For example a promised amount against the hours. Often one unit or one number is simply typed wrongly.'], ['Run it again with more time', 'It has already proved that there is no plan.'], ['Take the plan that breaks the fewest limits and say nothing', 'It may be a way out, but the owner must know which promise is broken.']] },
    { q: 'You stand at a corner. All neighbor corners bring less. The region is convex and the money linear. What do you know?', opts: [['This is the best plan of all', 'In such a problem, the best of the neighborhood is the best of everything.'], ['There may be a better corner far away', 'This is possible only with a region that has dents, or with curved money.'], ['You must still test all other corners', 'This is exactly what the idea saves.']] },
    { q: `Somebody sells you 10 more hours of sewing for 1,200 thousand in total. How much do you win? (An hour is worth ${DV}, and 10 hours are inside the range.)`, num: 300, tol: .5, hint: 'Value minus price.', why: '$10 \\cdot 150 - 1{,}200 = 300$ thousand a week.' },
    { q: 'For another problem somebody shows you: every feasible plan brings at most 5,000. And your plan brings 5,000. What do you know?', opts: [['Your plan is one of the best plans', 'It reaches the upper bound, so nothing can be better. Another plan may be equally good.'], ['Your plan is good, but maybe not the best', 'What should be better? It would have to bring more than 5,000.'], ['The bound must be wrong', 'A bound that is reached is the best kind of bound.']] },
    { q: 'A warehouse has 12 doors and uses 9 at the busiest time. What is one more door worth in this plan?', num: 0, tol: .001, hint: 'Is it a bottleneck?', why: 'Zero. Three doors are already free. The money is better spent at the place that is full.' },
    { q: 'The value of a cutting hour is 100 for 50 to 150 hours. You have 90 and can buy 80 more hours. What are the 80 hours worth?', num: 6000, tol: .5, hint: 'From 90 to 150 they are worth 100 each. And then?', why: '$60 \\cdot 100 = 6{,}000$. The last 20 hours are worth nothing, because cutting is not the bottleneck any more.' },
    { q: 'A daypack brings 650 and not 400. Which plan is now the best?', opts: [['50 daypacks', '650 is above 600, the upper end of the range. The ruler falls over to the next corner: $50 \\cdot 650 = 32{,}500$ against $30 \\cdot 650 + 20 \\cdot 600 = 31{,}500$.'], ['30 daypacks and 20 travel bags', 'Only up to 600.'], ['30 travel bags', 'This would be right if daypacks brought less than 200.']] },
    { q: 'Another idea: a laptop sleeve needs 0.5 hours of cutting and 0.5 hours of sewing. What must it bring at least, so that you make it? In thousand VND.', num: 125, tol: .1, hint: 'Its hours at the shadow prices 100 and 150.', why: '$0.5 \\cdot 100 + 0.5 \\cdot 150 = 125$.' },
    { q: 'One oven is the only bottleneck. Bread brings 2 in 4 minutes, cake brings 9 in 30 minutes. What do you bake first, as long as it can be sold?', opts: [['Bread', '30 per hour against 18 per hour.'], ['Cake, because it brings more per piece', 'But it blocks the oven for half an hour.'], ['Half and half', 'Every minute of cake brings less than a minute of bread.']] },
    { q: 'When is it harmless to solve without whole numbers and to round at the end?', opts: [['When the amounts are large, such as 4,812.6 boxes', 'The error is a part of one box in thousands.'], ['When you decide whether to open 0, 1 or 2 warehouses', '"0.6 of a warehouse" has no meaning, and both neighbors may be bad.'], ['Always, if you round to the nearest number', 'In the example with the van, 1.67 would become 2 of A. That is 12 m³ in 10 m³.']] },
    { q: 'What is the most important use of brute force, even when you have a better method?', opts: [['It checks the better method on small problems', 'If both give the same for 20 small examples, you can trust the clever one more.'], ['It is faster', 'Only for very small problems.'], ['It works for every size', 'It ends at about 6 to 10 products.']] },
    { q: 'Ten yes-or-no decisions have $2^{10} = 1{,}024$ combinations. How many have 20? In thousands, rounded.', num: 1049, tol: 1.1, hint: '$2^{20} = 1024 \\cdot 1024$', why: '1,048,576, so about 1,049 thousand. 50 decisions have $10^{15}$. This is a question of choosing warehouses, and you will meet it in stage 4.' },
    { q: 'A new customer has 4 tons and 10 m³ more each week, and offers 1,000 thousand for the transport. (The last ton costs 200, the last m³ costs 40.) What do you answer?', opts: [['This is too little. The transport costs you 1,200', '$4 \\cdot 200 + 10 \\cdot 40 = 1{,}200$. You would pay 200 for the honor.'], ['Yes. A small truck costs 1,200 and carries 2 tons, so there is room', 'The plan has no free room: both limits are exactly met.'], ['Yes. On average a ton costs $40{,}000 / 80 = 500$, so he pays too little, but volume is good', 'The average is not the question. What does it cost <b>more</b>?']] },
    { q: 'Rent for the building is 9 million a month. Does it belong into the goal, if you decide how many of each bag to make this week?', opts: [['No. It is the same for every plan', 'It lowers the profit, but it does not change which plan is best.'], ['Yes. Otherwise the profit is too high', 'For the report of the year, yes. For this decision it changes nothing.'], ['Yes, divided by the number of bags', 'Then the plan would depend on a division and not on the world.']] },
    { q: 'The shop takes at most 15 travel bags. What is one more hour of <b>sewing</b> worth now? (Plan: 35 daypacks and 15 travel bags, 10 hours of cutting are free.)', num: 200, tol: .5, hint: 'One more hour of sewing makes half a daypack more.', why: 'Travel bags are at their limit. One hour gives half a daypack: $0.5 \\cdot 400 = 200$. It needs half an hour of cutting, and there is enough.' },
    { q: 'How much does it cost per week to plan with 90 instead of 100 hours of sewing? In thousand VND.', num: 1500, tol: .5, hint: 'The value 150 is true from 60 to 180 hours.', why: '$10 \\cdot 150 = 1{,}500$, about 6% of the money. In return almost every week is finished in time.' }],
  essays: [
    { q: 'A friend plans her delivery vans. Her program says: "2.4 vans in the north, 1.6 in the south." She wants to round to 2 and 2. Explain in 70 to 120 words what can go wrong, and what she should do.', min: 35, answer: R`<p>Rounding is a guess, and with such small numbers it can be a bad one. In the north, 2 vans in place of 2.4 may leave a sixth of the customers without a delivery. Then the plan is not even possible. In the south, 2 vans may be a waste.</p><p>The best real plan does not have to be a neighbor of the calculated one. In our example with the van, the best load used only the machine that looked worse.</p><p>But your case is small. So do not round. Try all combinations from 0 to 5 vans in both areas. These are 36 plans, and a program needs less than a second. The result with 2.4 and 1.6 is still useful: no real plan can be better than it, so you see how close you are.</p>`, points: ['You said that a rounded plan may be impossible.', 'You said that the best whole plan may lie somewhere else.', 'You proposed to test all combinations, because there are few.', 'You explained what the calculated value is still good for: a bound.'] },
    { q: `Write to the owner of the workshop, 120 to 190 words. Today she makes 50 daypacks and no travel bags, "because sewing is the slowest". Use the five points.`, min: 60, answer: R`<p>Dear Ms. Lan,</p><p>please make 30 daypacks and 20 travel bags per week, not 50 daypacks. This brings 24 million VND in place of 20 million, with the same people and the same machines.</p><p>Today your cutting machine stands still for 40 hours a week. Travel bags use it well. With the new mix, both machines are full.</p><p>Sewing remains the more important one. One more hour of sewing is worth 150 thousand, one more hour of cutting 100 thousand. If somebody offers overtime for less than this, accept it, for sewing first.</p><p>The plan is robust. A daypack may bring anything between 200 and 600 thousand, and the mix stays the best one.</p><p>Two things I do not know. Can you really sell 20 travel bags every week? With at most 15, the best mix is 35 and 15. And both machines would be completely full, so one bad day delays the orders. I suggest that we start with 95 hours of sewing. This costs about 750 thousand a week and gives us air.</p><p>May I come on Thursday to look at the first week with you?</p>`, points: ['The first sentence says what to do.', 'You compared the money with today: 24 against 20 million.', 'You named the bottleneck and the value of an hour.', 'You said how far a number may be wrong.', 'You named what the model does not know, such as demand or bad days.', 'There is no formula in the message.'] }],
  runs: [
    { task: 'Write the model as a function. It gets a plan and returns three things: the hours of cutting, the hours of sewing, and the money. Complete the three lines.', start: R`def plan(x, y):              # x daypacks, y travel bags
    cutting = 
    sewing = 
    money = 
    return cutting, sewing, money

def feasible(x, y):
    cutting, sewing, money = plan(x, y)
    return x >= 0 and y >= 0 and cutting <= 90 and sewing <= 100

for x, y in [(0, 30), (50, 0), (22, 22), (30, 20), (30, 21)]:
    print(x, y, plan(x, y), "possible" if feasible(x, y) else "NOT possible")`, check: R`
assert plan(1, 0) == (1, 2, 400), "One daypack: 1 h of cutting, 2 h of sewing, 400 thousand."
assert plan(0, 1) == (3, 2, 600), "One travel bag: 3 h of cutting, 2 h of sewing, 600 thousand."
assert plan(30, 20)[2] == 24000 and feasible(30, 20) and not feasible(30, 21), "Check the formulas again."`, hint: '<code>cutting = x + 3 * y</code>', answer: R`def plan(x, y):              # x daypacks, y travel bags
    cutting = x + 3 * y
    sewing = 2 * x + 2 * y
    money = 400 * x + 600 * y
    return cutting, sewing, money

def feasible(x, y):
    cutting, sewing, money = plan(x, y)
    return x >= 0 and y >= 0 and cutting <= 90 and sewing <= 100

for x, y in [(0, 30), (50, 0), (22, 22), (30, 20), (30, 21)]:
    print(x, y, plan(x, y), "possible" if feasible(x, y) else "NOT possible")`, done: 'The goal and the limits are now separate from the plan. You will use the same two functions again when the computer searches.' },
    { task: 'Follow the best plan while the cutting hours change. In the range from 50 to 150, both machines are full: $x + 3y = c$ and $x + y = 50$. Write <code>y</code> and <code>x</code> with the letter <code>c</code>.', start: R`def full_plan(c):
    y = 
    x = 
    return x, y

before = None
for c in range(50, 151, 20):
    x, y = full_plan(c)
    money = 400 * x + 600 * y
    step = "" if before is None else f"  value of an hour: {(money - before) / 20:.0f}"
    print(f"{c} h: {x:.0f} daypacks, {y:.0f} travel bags, {money:.0f}{step}")
    before = money`, check: R`
assert full_plan(90) == (30, 20), "For 90 hours, the plan must be 30 and 20."
assert abs(full_plan(91)[1] - 20.5) < 1e-9, "Subtract the second equation from the first: 2y = c - 50."`, hint: '<code>y = (c - 50) / 2</code>, and x is what is left of 50.', answer: R`def full_plan(c):
    y = (c - 50) / 2
    x = 50 - y
    return x, y

before = None
for c in range(50, 151, 20):
    x, y = full_plan(c)
    money = 400 * x + 600 * y
    step = "" if before is None else f"  value of an hour: {(money - before) / 20:.0f}"
    print(f"{c} h: {x:.0f} daypacks, {y:.0f} travel bags, {money:.0f}{step}")
    before = money`, done: 'The value of an hour is 100 everywhere in this range. Try <code>full_plan(170)</code>: it gives a negative number of daypacks. The formula does not know its own limits. You must know them.' },
    { task: 'Let the computer try every plan. Complete the condition: a plan is better if it is feasible <b>and</b> brings more than the best one so far.', start: R`best_money, best_plan = -1, None
tried = 0

for x in range(0, 51):
    for y in range(0, 31):
        tried += 1
        possible = x + 3 * y <= 90 and 2 * x + 2 * y <= 100
        money = 400 * x + 600 * y
        if :
            best_money, best_plan = money, (x, y)

print("tried", tried, "plans")
print("best:", best_plan, "brings", best_money)`, check: R`
assert best_plan == (30, 20) and best_money == 24000, "The best plan should be (30, 20) with 24,000. Did you test both conditions?"
assert tried == 1581, "Do not change the loops."`, hint: '<code>possible and money > best_money</code>', answer: R`best_money, best_plan = -1, None
tried = 0

for x in range(0, 51):
    for y in range(0, 31):
        tried += 1
        possible = x + 3 * y <= 90 and 2 * x + 2 * y <= 100
        money = 400 * x + 600 * y
        if possible and money > best_money:
            best_money, best_plan = money, (x, y)

print("tried", tried, "plans")
print("best:", best_plan, "brings", best_money)`, done: 'This program finds the best whole plan for any two products. Change a price or a limit and run it again.' },
    { task: 'Put the search into a function and ask it "what if" questions. Fill in the two values: the money of one more hour, minus the money today. The hours come in steps of 2, because whole bags need it.', start: R`def best(cut, sew, price_x=400, price_y=600):
    top, plan = -1, None
    for x in range(0, 151):
        for y in range(0, 101):
            if x + 3 * y <= cut and 2 * x + 2 * y <= sew:
                money = price_x * x + price_y * y
                if money > top:
                    top, plan = money, (x, y)
    return top, plan

today, plan = best(90, 100)
print("today:", plan, today)

cutting_hour = (best(92, 100)[0] - today) / 2
sewing_hour = 
print("one hour of cutting:", cutting_hour)
print("one hour of sewing: ", sewing_hour)

for p in [150, 250, 400, 550, 650]:
    print("a daypack brings", p, "->", best(90, 100, price_x=p)[1])`, check: R`
assert cutting_hour == 100, "Do not change the line for cutting."
assert sewing_hour == 150, "Use 104 hours of sewing and divide by 4. With 102 hours, the best plan is not whole."`, hint: 'With 104 hours of sewing the plan is whole: <code>(best(90, 104)[0] - today) / 4</code>', answer: R`def best(cut, sew, price_x=400, price_y=600):
    top, plan = -1, None
    for x in range(0, 151):
        for y in range(0, 101):
            if x + 3 * y <= cut and 2 * x + 2 * y <= sew:
                money = price_x * x + price_y * y
                if money > top:
                    top, plan = money, (x, y)
    return top, plan

today, plan = best(90, 100)
print("today:", plan, today)

cutting_hour = (best(92, 100)[0] - today) / 2
sewing_hour = (best(90, 104)[0] - today) / 4
print("one hour of cutting:", cutting_hour)
print("one hour of sewing: ", sewing_hour)

for p in [150, 250, 400, 550, 650]:
    print("a daypack brings", p, "->", best(90, 100, price_x=p)[1])`, done: 'Below 200 and above 600 the plan jumps, exactly at the borders that you calculated. With 102 hours of sewing, the search finds only 24,200 and not 24,300, because half bags are not allowed.' },
    { task: 'Now the lowest cost. Find the cheapest number of small and large trips for 80 tons and 600 m³. Three things are different from before: the start value, the direction of the limits, and the direction of the comparison.', start: R`def cheapest(tons, space):
    low, plan = float("inf"), None         # infinity: every real cost is lower
    for s in range(0, 101):
        for l in range(0, 51):
            enough = 
            cost = 1200 * s + 3200 * l
            if enough and :
                low, plan = cost, (s, l)
    return low, plan

print("today:", cheapest(80, 600))
print("8 tons more:", cheapest(88, 600))
print("40 m3 more: ", cheapest(80, 640))`, check: R`
assert cheapest(80, 600) == (40000, (20, 5)), "The best plan is 20 small and 5 large trips for 40,000. Both needs must be met: at least 80 tons and at least 600 m3."
assert cheapest(88, 600)[0] == 41600, "8 more tons cost 200 each."`, hint: '<code>enough = 2 * s + 8 * l >= tons and 20 * s + 40 * l >= space</code>, and <code>cost < low</code>', answer: R`def cheapest(tons, space):
    low, plan = float("inf"), None         # infinity: every real cost is lower
    for s in range(0, 101):
        for l in range(0, 51):
            enough = 2 * s + 8 * l >= tons and 20 * s + 40 * l >= space
            cost = 1200 * s + 3200 * l
            if enough and cost < low:
                low, plan = cost, (s, l)
    return low, plan

print("today:", cheapest(80, 600))
print("8 tons more:", cheapest(88, 600))
print("40 m3 more: ", cheapest(80, 640))`, done: '8 tons cost 1,600, so 200 each. 40 m³ cost 1,600, so 40 each. The same numbers as in the certificate. Look also at the plan for 88 tons: it uses fewer small trucks than today.' }],
  drills: [
    /* Part 1: 0-3 */
    { s: 'Hours of a plan', make: r => { const k = puzzle(r), x = r.int(2, 15), y = r.int(2, 15), w = r.int(0, 1), v = w ? k.d * x + k.e * y : k.a * x + k.b * y; return { q: `Product A needs ${k.a} h of cutting and ${k.d} h of sewing. Product B needs ${k.b} h of cutting and ${k.e} h of sewing. You make ${x} of A and ${y} of B. How many hours of ${w ? 'sewing' : 'cutting'} do you need?`, num: v, tol: .01, hint: 'Hours per piece times pieces, for both products.', steps: [`$${w ? k.d : k.a} \\cdot ${x} + ${w ? k.e : k.b} \\cdot ${y} = ${v}$`] }; } },
    { s: 'How many can you make alone?', make: r => { const a = r.int(1, 5), d = r.int(1, 5), n = r.int(4, 30), extra = r.int(1, 20), f = r.int(0, 1), A = f ? a * n : a * n + a * extra, B = f ? d * n + d * extra : d * n; return { q: `Product A needs ${a} h of cutting and ${d} h of sewing. There are ${A} h of cutting and ${B} h of sewing. How many of A can you make, if you make nothing else?`, num: n, tol: .01, hint: 'Each machine gives a limit. The smaller one counts.', steps: [`Cutting allows $${A}/${a} = ${A / a}$, sewing allows $${B}/${d} = ${B / d}$`, `The smaller one: ${n}`] }; } },
    { s: 'What does a piece bring?', make: r => { const p = r.int(20, 90) * 10, m = r.int(5, 15) * 10, z = r.int(1, 8) * 5, t = r.int(1, 5) * 10, w = r.int(2, 9) * 100; return { q: `A bag sells for ${p}. Fabric costs ${m} per bag, zippers ${z}, and the shop takes ${t} for each bag sold. The rent is ${w} a week. How much does one more bag bring?`, num: p - m - z - t, tol: .01, hint: 'Subtract only what is paid for each bag.', steps: [`$${p} - ${m} - ${z} - ${t} = ${p - m - z - t}$`, 'The rent is the same, with or without this bag.'] }; } },
    { s: 'Free hours', make: r => { const k = puzzle(r), dx = r.int(0, Math.min(3, k.x - 1)), dy = r.int(1, Math.min(3, k.y - 1)), x = k.x - dx, y = k.y - dy, v = k.A - k.a * x - k.b * y; return { q: `${tell(k)} You make ${x} of A and ${y} of B. How many hours of cutting stay free?`, num: v, tol: .01, hint: 'Available hours minus used hours.', steps: [`Used: $${k.a} \\cdot ${x} + ${k.b} \\cdot ${y} = ${k.a * x + k.b * y}$`, `$${k.A} - ${k.a * x + k.b * y} = ${v}$`] }; } },
    /* Part 2: 4-8 */
    { s: 'Where the border meets the axis', make: r => { const a = r.int(2, 9), b = r.int(2, 9), n = r.int(2, 12), c = a * b * n, w = r.int(0, 1); return { q: `The limit is $${a}x + ${b}y \\le ${c}$. Where does its border meet the ${w ? '$y$-axis' : '$x$-axis'}? Give the ${w ? '$y$' : '$x$'} of this point.`, num: w ? c / b : c / a, tol: .01, hint: `On the ${w ? '$y$-axis, $x = 0$' : '$x$-axis, $y = 0$'}.`, steps: [`$${w ? b + 'y' : a + 'x'} = ${c}$, so ${c / (w ? b : a)}`] }; } },
    { s: 'Two equations', make: r => { const k = puzzle(r), w = r.int(0, 1), t = (n, l) => (n === 1 ? '' : n) + l; return { q: `Solve: $${t(k.a, 'x')} + ${t(k.b, 'y')} = ${k.A}$ and $${t(k.d, 'x')} + ${t(k.e, 'y')} = ${k.B}$. What is $${w ? 'y' : 'x'}$?`, num: w ? k.y : k.x, tol: .01, hint: 'Multiply the lines so that one letter has the same number in both. Then subtract.', steps: [`First line times ${k.d}: $${k.a * k.d}x + ${k.b * k.d}y = ${k.A * k.d}$. Second line times ${k.a}: $${k.a * k.d}x + ${k.e * k.a}y = ${k.B * k.a}$`, `Subtract: $${k.b * k.d - k.e * k.a}y = ${k.A * k.d - k.B * k.a}$, so $y = ${k.y}$`, `Then $x = ${k.x}$`] }; } },
    { s: 'The exchange on a money line', make: r => { const p = r.int(2, 9) * 50, q = r.int(2, 9) * 50, m = r.int(1, 6) * q / 50; return { q: `A brings ${p}, B brings ${q}. You make ${m} fewer of A. How many more of B must you make to earn the same? Two decimals.`, num: m * p / q, tol: .006, hint: 'The lost money, divided by what one B brings.', steps: [`$${m} \\cdot ${p} = ${m * p}$`, `$${m * p} / ${q} = ${plain(m * p / q, 2)}$`] }; } },
    { s: 'Compare the corners', make: r => { const k = puzzle(r), v = best(k.p, k.q, [[k.a, k.b, k.A], [k.d, k.e, k.B]]), c = corners([[k.a, k.b, k.A], [k.d, k.e, k.B]]); return { q: `A brings ${k.p}, B brings ${k.q}. The corners of the region are ${c.map(p => `(${p.map(z => plain(z, Number.isInteger(+z.toFixed(6)) ? 0 : 2)).join(', ')})`).join(', ')}. How much money does the best corner bring?`, num: v[1], tol: Math.max(.5, v[1] * .002), hint: 'Calculate the money at each corner.', steps: [c.map(p => plain(k.p * p[0] + k.q * p[1], 0)).join(', '), `The largest is ${plain(v[1], 0)}.`] }; } },
    { s: 'The whole method', make: r => { const k = puzzle(r); return { q: `${tell(k)} A brings ${k.p}, B brings ${k.q}. How much money does the best plan bring?`, num: k.p * k.x + k.q * k.y, tol: .5, hint: 'Here both machines are full in the best plan. Solve the two equations.', steps: [`Full machines: $${k.a}x + ${k.b}y = ${k.A}$ and $${k.d}x + ${k.e}y = ${k.B}$`, `$x = ${k.x}$, $y = ${k.y}$`, `$${k.p} \\cdot ${k.x} + ${k.q} \\cdot ${k.y} = ${k.p * k.x + k.q * k.y}$`] }; } },
    /* Part 3: 9-11 */
    { s: 'A mixed plan', make: r => { const a = [r.int(0, 20) * 2, r.int(0, 20) * 2], b = [r.int(0, 20) * 2, r.int(0, 20) * 2], l = r.pick([.25, .5, .75, .2, .4]), p = r.int(1, 9) * 100, q = r.int(1, 9) * 100, z = v => p * v[0] + q * v[1], v = l * z(b) + (1 - l) * z(a); return { q: `A brings ${p}, B brings ${q}. Plan 1 is (${a.join(', ')}), plan 2 is (${b.join(', ')}). You use plan 2 for ${pc(l)} of the week and plan 1 for the rest. How much money is this?`, num: v, tol: .5, hint: 'Mix the money of the two plans.', steps: [`Plan 1: ${z(a)}. Plan 2: ${z(b)}`, `$${l} \\cdot ${z(b)} + ${plain(1 - l, 2)} \\cdot ${z(a)} = ${plain(v, 0)}$`] }; } },
    { s: 'How many corners to test?', make: r => { const n = r.int(2, 5), m = r.int(2, 6), v = binom(n + m, n); return { q: `A problem has ${n} products and ${m} machines. All amounts must be at least 0. A corner is a place where ${n} borders meet. How many choices of ${n} borders are there?`, num: v, tol: .1, hint: `There are ${n} + ${m} borders: one for each machine and one for each "at least 0".`, steps: [`$\\binom{${n + m}}{${n}} = ${v}$`] }; } },
    { s: 'When are all plans on an edge equal?', make: r => { const a = r.int(1, 6), b = r.int(1, 6), q = r.int(2, 9) * 60, v = q * a / b; return { q: `One border of the region is $${a}x + ${b}y = ${a * b * 10}$. B brings ${q}. What must A bring, so that all plans on this edge bring the same money?`, num: v, tol: .02, hint: 'The money line must be parallel to the border: the two ratios are equal.', steps: [`$\\frac{p}{${q}} = \\frac{${a}}{${b}}$`, `$p = ${plain(v, 2)}$`] }; } },
    /* Part 4: 12-16 */
    { s: 'The value of an hour', make: r => { const k = puzzle(r), w = r.int(0, 1); return { q: `Both machines are full in the best plan. A needs ${k.a} h of cutting and ${k.d} h of sewing and brings ${k.p}. B needs ${k.b} h and ${k.e} h and brings ${k.q}. What is one more hour of ${w ? 'sewing' : 'cutting'} worth?`, num: w ? k.v : k.u, tol: .01, hint: `Find $u$ and $v$ with $${k.a}u + ${k.d}v = ${k.p}$ and $${k.b}u + ${k.e}v = ${k.q}$.`, steps: ['Each bag must be worth exactly its hours.', `$u = ${k.u}$ for cutting, $v = ${k.v}$ for sewing`] }; } },
    { s: 'An upper bound', make: r => { const k = puzzle(r); return { q: `An hour of cutting is worth ${k.u}, an hour of sewing ${k.v}. There are ${k.A} h of cutting and ${k.B} h of sewing, and both values belong to the best plan. How much money does the best plan bring?`, num: k.u * k.A + k.v * k.B, tol: .5, hint: 'Hours times their value, for both machines.', steps: [`$${k.u} \\cdot ${k.A} + ${k.v} \\cdot ${k.B} = ${k.u * k.A + k.v * k.B}$`] }; } },
    { s: 'Overtime, yes or no?', make: r => { const v = r.int(4, 30) * 10, c = r.int(4, 30) * 10, h = r.int(2, 12); return { q: `An hour on the bottleneck is worth ${v}. Overtime costs ${c} an hour, for ${h} hours, and all of them are inside the range. How much do you win? (Negative if you lose.)`, num: (v - c) * h, tol: .1, hint: 'Value minus price, times the hours.', steps: [`$(${v} - ${c}) \\cdot ${h} = ${(v - c) * h}$. ${v > c ? 'Do it.' : v < c ? 'Say no.' : 'It makes no difference.'}`] }; } },
    { s: 'A part of the hours is worth nothing', make: r => { const v = r.int(2, 20) * 10, n = r.int(40, 120), top = n + r.int(5, 40), buy = r.int(10, 80); const u = Math.min(buy, top - n); return { q: `You have ${n} hours. One more hour is worth ${v}, up to ${top} hours. After that, the machine is not a bottleneck any more. What are ${buy} more hours worth?`, num: u * v, tol: .1, hint: 'How many of them are still inside the range?', steps: [`Useful: ${u} of ${buy} hours`, `$${u} \\cdot ${v} = ${u * v}$`] }; } },
    { s: 'The end of the range', make: r => { const n = r.int(4, 40) * 5, w = r.int(0, 1), v = w ? 3 * n : n; return { q: `Both machines are full: $x + 3y = c$ and $x + y = ${n}$. The value of an hour is true as long as $x$ and $y$ are not negative. What is the ${w ? 'largest' : 'smallest'} $c$ of this range?`, num: v, tol: .1, hint: w ? 'At the upper end, $x$ becomes 0.' : 'At the lower end, $y$ becomes 0.', steps: [w ? `$x = 0$: $y = ${n}$ and $c = 3 \\cdot ${n} = ${v}$` : `$y = 0$: $x = ${n}$ and $c = ${v}$`] }; } },
    /* Part 5: 17-21 */
    { s: 'How far may a price move?', make: r => { const q = r.int(2, 9) * 120, a = r.int(1, 2), b = r.int(3, 5), d = r.int(3, 5), e = r.int(1, 3), w = r.int(0, 1), lo = q * a / b, hi = q * d / e; return { q: `The best corner is the crossing of $${a === 1 ? '' : a}x + ${b}y = \\dots$ and $${d}x + ${e === 1 ? '' : e}y = \\dots$. B brings ${q}. What is the ${w ? 'highest' : 'lowest'} amount that A may bring, so that this corner stays the best? One decimal.`, num: w ? hi : lo, tol: .06, hint: 'The ratio of the money must lie between the ratios of the two borders.', steps: [`$\\frac{${a}}{${b}} \\le \\frac{p}{${q}} \\le \\frac{${d}}{${e}}$`, `From ${plain(lo, 1)} to ${plain(hi, 1)}`] }; } },
    { s: 'Is the new product worth its hours?', make: r => { const u = r.int(2, 20) * 5, v = r.int(2, 20) * 5, a = r.int(1, 6) / 2, b = r.int(1, 6) / 2, c = a * u + b * v, p = Math.round(c * r.pick([.7, .9, 1.1, 1.3])); return { q: `An hour of cutting is worth ${u}, an hour of sewing ${v}. A new product needs ${a} h of cutting and ${b} h of sewing, and brings ${p}. How much does the first piece change the result? (Negative if it lowers it.) One decimal.`, num: p - c, tol: .06, hint: 'What it brings, minus the value of its hours.', steps: [`Hours: $${a} \\cdot ${u} + ${b} \\cdot ${v} = ${plain(c, 1)}$`, `$${p} - ${plain(c, 1)} = ${plain(p - c, 1)}$. ${p > c ? 'Make it.' : 'Do not make it.'}`] }; } },
    { s: 'Money per hour of the bottleneck', make: r => { const m = r.pick([4, 5, 6, 8, 10, 12, 15]), p = r.int(8, 90), h = r.int(1, 9) * 10, d = r.int(1, 9) * 30, n = Math.min(h * 60 / m, d); return { q: `One oven with ${h} hours is the only bottleneck. The best product needs ${m} minutes and brings ${p}. At most ${d} pieces can be sold. How much money does this product bring?`, num: n * p, tol: .5, hint: 'How many pieces are possible? Compare the time with the demand.', steps: [`Time allows $${h} \\cdot 60 / ${m} = ${h * 60 / m}$ pieces, demand ${d}`, `$${n} \\cdot ${p} = ${n * p}$${d < h * 60 / m ? '. The rest of the time goes to the second best product.' : ''}`] }; } },
    { s: 'First the best, then the second', make: r => { const m1 = r.pick([5, 6, 10]), m2 = r.pick([12, 15, 20]), h = r.int(10, 20), d = r.int(2, 6) * 60 / m1, p1 = m1 * r.int(8, 12), p2 = m2 * r.int(2, 7), left = h * 60 - d * m1, n2 = Math.floor(left / m2); return { q: `One machine has ${h} hours. Product A needs ${m1} minutes, brings ${p1}, and at most ${d} can be sold. Product B needs ${m2} minutes and brings ${p2}, without a limit on sales. How many of B do you make in the best plan? (Whole pieces.)`, num: n2, tol: .1, hint: 'Money per minute decides who is first.', steps: [`A brings ${plain(p1 / m1, 1)} per minute, B ${plain(p2 / m2, 1)}. So A first: $${d} \\cdot ${m1} = ${d * m1}$ minutes`, `Left: ${left} minutes, so ${n2} of B`] }; } },
    { s: 'Whole things only', make: r => { const c = r.int(9, 16), w1 = r.int(4, 7), w2 = r.int(2, 6), p1 = r.int(6, 20), p2 = r.int(4, 18); let top = 0, at = []; for (let i = 0; i * w1 <= c; i++) for (let j = 0; i * w1 + j * w2 <= c; j++) if (i * p1 + j * p2 > top) { top = i * p1 + j * p2; at = [i, j]; } return { q: `A van has ${c} m³. Machine A needs ${w1} m³ and brings ${p1}. Machine B needs ${w2} m³ and brings ${p2}. Only whole machines. What does the best load bring?`, num: top, tol: .01, hint: 'Try 0, 1, 2… of A, and fill the rest with B.', steps: [Array.from({ length: Math.floor(c / w1) + 1 }, (_, i) => { const j = Math.floor((c - i * w1) / w2); return `${i} of A, ${j} of B: ${i * p1 + j * p2}`; }).join('. '), `The best is ${at[0]} of A and ${at[1]} of B: ${top}`] }; } },
    /* Part 6: 22-24 */
    { s: 'How many plans?', make: r => { const a = r.int(5, 60), b = r.int(5, 60), k = r.int(0, 1), c = r.int(2, 9), v = (a + 1) * (b + 1) * (k ? c + 1 : 1); return { q: `You try every plan with 0 to ${a} of A${k ? `, 0 to ${b} of B and 0 to ${c} of C` : ` and 0 to ${b} of B`}. How many plans are this?`, num: v, tol: .1, hint: 'Zero counts too.', steps: [`$${a + 1} \\cdot ${b + 1}${k ? ` \\cdot ${c + 1}` : ''} = ${v}$`] }; } },
    { s: 'The cheapest corner', make: r => { const k = puzzle(r); return { q: `You need at least ${k.A} tons and ${k.B} m³. A small truck carries ${k.a} t and ${k.d} m³ and costs ${k.p}. A large truck carries ${k.b} t and ${k.e} m³ and costs ${k.q}. In the cheapest plan, both needs are met exactly. What does it cost?`, num: k.p * k.x + k.q * k.y, tol: .5, hint: 'Two equations: tons and m³.', steps: [`$${k.a}s + ${k.b}l = ${k.A}$ and $${k.d}s + ${k.e}l = ${k.B}$`, `$s = ${k.x}$, $l = ${k.y}$`, `$${k.p} \\cdot ${k.x} + ${k.q} \\cdot ${k.y} = ${k.p * k.x + k.q * k.y}$`] }; } },
    { s: 'What does a new customer cost?', make: r => { const u = r.int(5, 40) * 10, v = r.int(1, 12) * 5, t = r.int(1, 12), m = r.int(2, 40), c = t * u + m * v; return { q: `In your cheapest plan, the last ton costs ${u} and the last m³ costs ${v}. A new customer has ${t} t and ${m} m³ a week. From which price on do you win something?`, num: c, tol: .1, hint: 'Both limits become harder. Add both costs.', steps: [`$${t} \\cdot ${u} + ${m} \\cdot ${v} = ${c}$`] }; } },
    /* Part 7: 25-27 */
    { s: 'What belongs into the goal?', make: r => { const p = r.int(30, 90) * 10, m = r.int(5, 20) * 10, h = r.int(1, 4), w = r.int(3, 9) * 10, o = r.int(0, 1); return { q: `A bag sells for ${p} and needs material for ${m}. It takes ${h} h of work at ${w} an hour. The workers are paid ${o ? 'only for the hours that they work' : 'for the full week in any case'}. What does one more bag bring?`, num: p - m - (o ? h * w : 0), tol: .1, hint: 'Do the wages change if you make one bag more?', steps: [o ? `The wages change: $${p} - ${m} - ${h} \\cdot ${w} = ${p - m - h * w}$` : `The wages do not change: $${p} - ${m} = ${p - m}$`] }; } },
    { s: 'The price of some air', make: r => { const v = r.int(4, 30) * 10, h = r.int(8, 40) * 10, s = r.pick([3, 4, 5, 6, 8, 10]), c = v * h * s / 100; return { q: `The bottleneck has ${h} hours, and an hour is worth ${v}. You want to keep ${s}% of the hours free for surprises. What does this cost per week?`, num: c, tol: .5, hint: 'Hours that you give up, times their value.', steps: [`$${s / 100} \\cdot ${h} = ${plain(h * s / 100, 1)}$ hours`, `$${plain(h * s / 100, 1)} \\cdot ${v} = ${plain(c, 0)}$`] }; } },
    { s: 'Will the week be long enough?', make: r => { const n = r.pick([16, 25, 36, 49, 64, 100]), m = r.int(1, 4), s = r.pick([.2, .5, .8, 1]), a = r.int(2, 12), v = a / (s * Math.sqrt(n)); return { q: `You make ${n} pieces. Each needs ${m} h on average with a standard deviation of ${s} h, independent of each other. You have ${n * m + a} hours. How many standard deviations of air is this? Two decimals.`, num: v, tol: .006, hint: 'The variances add up, as in T5.', steps: [`Average: ${n * m} h. Standard deviation: $${s} \\cdot \\sqrt{${n}} = ${plain(s * Math.sqrt(n), 2)}$ h`, `$${a} / ${plain(s * Math.sqrt(n), 2)} = ${plain(v, 2)}$`] }; } }],
  quiz: [
    { q: 'What are the three questions of an optimization model, in this order?', opts: [['What can I decide? What do I want? What stops me?', 'Decision variables, goal, limits.'], ['What do I want? How long does it take? Who decides?', 'Good questions for a meeting, but not for a model.'], ['What stops me? What does it cost? Which program do I use?', 'The program comes last.']] },
    { q: 'A plan is feasible. What does this mean?', opts: [['It meets all limits', 'It says nothing about how good it is.'], ['It is the best plan', 'This would be "optimal".'], ['It uses all hours', 'Making nothing is feasible too.']] },
    { q: 'Solve: $x + y = 30$ and $x + 4y = 60$. What is $x$?', num: 20, tol: .001, hint: 'Subtract the first line from the second.', why: '$3y = 30$, so $y = 10$ and $x = 20$.' },
    { q: 'Why is a corner always among the best plans of a linear problem (with a closed region)?', opts: [['On every straight walk the money is a line, so one of the ends is at least as good as the middle', 'From the inside to the border, along the border to a corner. The money never falls.'], ['Because at a corner all machines are full', 'At $(50, 0)$ only one machine is full, and it is a corner too.'], ['Because corners are easier to calculate', 'True, but not the reason.']] },
    { q: 'An hour of milling is worth 80 up to 60 hours. You have 50. A supplier sells you 20 hours for 1,000. How much do you win or lose?', num: -200, tol: .5, hint: 'Only 10 of the 20 hours have a value.', why: '$10 \\cdot 80 = 800$, and you pay 1,000. You lose 200. If he sells you 10 hours for 500, you win 300.' },
    { q: 'What does a certificate with the two values of the hours prove?', opts: [['No feasible plan can bring more', 'It adds up the limits to an upper bound, and your plan reaches it.'], ['The data are right', 'It knows nothing about the world, only about the model.'], ['There is only one best plan', 'Several plans may reach the bound.']] },
    { q: 'The packing machine is used for 60% of its time. What is its shadow price?', num: 0, tol: .001, hint: 'Is it a bottleneck?', why: 'Zero. What is free has no value in this plan.' },
    { q: 'You are not sure whether a product brings 340 or 420. The best plan stays the same from 300 to 500. What do you do?', opts: [['Use the plan. A better estimate would not change it', 'Only the expected money changes.'], ['Wait for the exact number', 'It costs time and changes nothing.'], ['Use the average, 380, and calculate again', 'It gives the same plan.']] },
    { q: 'Hours are worth 40 (cutting) and 60 (sewing). A new product needs 3 h and 2 h. What must it bring at least?', num: 240, tol: .1, hint: 'The value of its hours.', why: '$120 + 120 = 240$.' },
    { q: 'There is one single bottleneck. Which product comes first?', opts: [['The one with the most money per hour of the bottleneck', 'And if its demand is limited, then the second best.'], ['The one with the most money per piece', 'It may block the machine for a long time.'], ['The one with the largest demand', 'Demand is only an upper limit.']] },
    { q: 'You decide how many ships to buy: the program says 1.5. What is right?', opts: [['Test whole plans, also some that are not neighbors', 'With small whole numbers, the best plan can lie far from the rounded one.'], ['Round to 2, because more is safer', 'It may be too expensive, or not allowed.'], ['Round to 1, because it is always feasible', 'If a minimum amount must be carried, 1 may be too little.']] },
    { q: 'Which cost belongs into the goal of this week\'s plan?', opts: [['The fabric for each bag', 'It is paid only for bags that you make.'], ['The rent', 'The same for each plan.'], ['The machine that was bought last year', 'Sunk.']] },
    { q: 'The best plan fills every machine to 100%. What should you tell the owner?', opts: [['Leave some free hours. The shadow price says what they cost', 'Work times vary, and a full plan fails in about half of the weeks.'], ['Perfect, nothing is wasted', 'Only if nothing ever varies.'], ['The model is wrong, because 100% is impossible', 'The model did what it was asked. It does not know about bad days.']] }],
  handoff: ['p1', 'You have solved your first optimization problems, proved the result, and put a price on an hour. R1 and R2 in stage 3 will make this method large. First comes project 1: 500 real products, everything that you have learned in this stage, and one page for a manager.'],
  figs: (() => {
    const H = 300, sc = (w, mx, my) => ({ X: v => 46 + v / mx * (w - 60), Y: v => H - 34 - v / my * (H - 50) }),
      axes = (w, mx, my, sx, sy, a = 'daypacks', c = 'travel bags') => { const { X, Y } = sc(w, mx, my); return `<path d="M46 ${Y(my)}V${Y(0)}H${X(mx)}" fill="none" stroke="var(--line)" stroke-width="2"/>` + Array.from({ length: Math.floor(mx / sx) + 1 }, (_, i) => i * sx).map((v, i, t) => i === t.length - 1 ? `<text x="${X(v) + 8}" y="${H - 12}" text-anchor="end">${a} ${v}</text>` : a && i === t.length - 2 && w < 700 ? '' : `<text x="${X(v)}" y="${H - 12}" text-anchor="middle">${v}</text>`).join('') + Array.from({ length: Math.floor(my / sy) }, (_, i) => (i + 1) * sy).map(v => `<text x="40" y="${Y(v) + 5}" text-anchor="end">${v}</text>`).join('') + `<text x="54" y="${Y(my) + 12}">${c}</text>`; },
      poly = (rows, X, Y) => corners(rows).map(p => `${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join(' '),
      /* The part of a x + b y = c inside the picture */
      cut = (a, b, c, mx, my, X, Y) => { const p = []; const add = (x, y) => { if (x > -1e-6 && x < mx + 1e-6 && y > -1e-6 && y < my + 1e-6 && !p.some(q => Math.hypot(q[0] - x, q[1] - y) < 1e-6)) p.push([x, y]); }; if (b) { add(0, c / b); add(mx, (c - a * mx) / b); } if (a) { add(c / a, 0); add((c - b * my) / a, my); } return p.length > 1 ? `M${X(p[0][0]).toFixed(1)} ${Y(p[0][1]).toFixed(1)}L${X(p[1][0]).toFixed(1)} ${Y(p[1][1]).toFixed(1)}` : 'M0 0'; },
      dot = (p, X, Y, c = 'hot', r = 8, k = 'p') => `<circle data-k="${k}" cx="${X(p[0])}" cy="${Y(p[1])}" r="${r}" fill="var(--${c})" stroke="var(--mist)" stroke-width="2"/>`, name = ([x, y], d = 0) => `${fmt(x, d)} ${x === 1 ? 'daypack' : 'daypacks'} and ${fmt(y, d)} travel ${y === 1 ? 'bag' : 'bags'}`;
    return {
    plan(b) { figure(b, 'Your plan for the week', 'Find the plan that brings the most.'); let x = 20, y = 10, top = 0; const o = el('<div></div>'), say = el('<p class="say" role="status"></p>'), go = () => { const c = x + 3 * y, s = 2 * x + 2 * y, z = PX * x + PY * y, ok = c <= CUT && s <= SEW; flow(o, hbars([['Cutting', c, c > CUT ? 'hot' : 'teal'], ['Sewing', s, s > SEW ? 'hot' : 'teal']], 170, 0, ' h')); if (ok) top = Math.max(top, z); say.innerHTML = `${ok ? `This brings <b>${fmt(z)}</b> thousand VND. Free: ${CUT - c} h of cutting and ${SEW - s} h of sewing.` : `<b>Not possible.</b> ${c > CUT ? `Cutting has only ${CUT} hours. ` : ''}${s > SEW ? `Sewing has only ${SEW} hours.` : ''}`} Your best plan so far: ${fmt(top)}.`; }; b.append(o); controls(b, range('Daypacks', { min: 0, max: 60, value: x }, v => { x = v; go(); }), range('Travel bags', { min: 0, max: 40, value: y }, v => { y = v; go(); })); b.append(say); go(); },
    region(b) { figure(b, 'From limits to a region', 'Switch the limits on and off.'); const on = { cut: true, sew: false }; const say = el('<p class="say" role="status"></p>'), draw = plot(b, H, w => { const { X, Y } = sc(w, 100, 55), rows = [...(on.cut ? [ROWS[0]] : []), ...(on.sew ? [ROWS[1]] : [])], box = [[1, 0, 100], [0, 1, 55]]; return `<polygon points="${poly([...rows, ...box], X, Y)}" fill="var(--teal)" opacity=".22"/>` + axes(w, 100, 55, 20, 10) + (on.cut ? `<path d="${cut(1, 3, CUT, 100, 55, X, Y)}" stroke="var(--navy)" stroke-width="3.5"/>` : '') + (on.sew ? `<path d="${cut(2, 2, SEW, 100, 55, X, Y)}" stroke="var(--hot)" stroke-width="3.5"/>` : '') + (rows.length === 2 ? corners(rows).map((p, i) => dot(p, X, Y, 'teal', 7, 'c' + i)).join('') : ''); }, 'Region of feasible plans', true), go = () => { draw(); say.innerHTML = on.cut && on.sew ? 'Both limits. The region has four corners: (0, 0), (50, 0), (30, 20) and (0, 30).' : on.cut ? 'Only cutting. The shaded area is a triangle, down to 90 daypacks. Now add sewing.' : on.sew ? 'Only sewing. At most 50 bags together.' : 'No limit. Everything is possible, and the money has no end.'; }, tg = (k, t) => { const x = el(`<button type="button" class="tog" aria-pressed="${on[k]}">${t}</button>`); x.onclick = () => { on[k] = !on[k]; x.setAttribute('aria-pressed', on[k]); go(); }; return x; }; b.append(legend([['Cutting is full', 'var(--navy)'], ['Sewing is full', 'var(--hot)'], ['Feasible plans', 'var(--teal)']])); controls(b, tg('cut', 'Cutting'), tg('sew', 'Sewing')); b.append(say); go(); },
    slide(b) { figure(b, 'Push the money line', 'All plans on the dashed line bring the same money.'); let z = 12000; const say = el('<p class="say" role="status"></p>'), draw = plot(b, H, w => { const { X, Y } = sc(w, 80, 45), hit = corners([...ROWS, [-PX, -PY, -z]]); const inside = hit.filter(p => Math.abs(PX * p[0] + PY * p[1] - z) < 1); return `<polygon points="${poly(ROWS, X, Y)}" fill="var(--teal)" opacity=".25"/>` + axes(w, 80, 45, 20, 10) + `<path data-k="l" d="${cut(PX, PY, z, 80, 45, X, Y)}" stroke="var(--navy)" stroke-width="2.5" stroke-dasharray="7 5"/>` + (inside.length > 1 ? `<path data-k="i" d="M${X(inside[0][0])} ${Y(inside[0][1])}L${X(inside.at(-1)[0])} ${Y(inside.at(-1)[1])}" stroke="var(--hot)" stroke-width="6" stroke-linecap="round"/>` : '') + (z === ZS ? dot(WIN[0], X, Y) : ''); }, 'Region with a line of equal money', true), go = () => { draw(); say.innerHTML = z < ZS ? `<b>${fmt(z)}</b> thousand. The red piece shows all plans that are possible and bring exactly this. Push on.` : z === ZS ? `<b>${fmt(z)}</b> thousand. Only one point is left: ${name(WIN[0])}. This is the best plan.` : `<b>${fmt(z)}</b> thousand. The line does not touch the region any more. No plan brings so much.`; }; b.append(legend([['Equal money', 'var(--navy)'], ['Possible plans on this line', 'var(--hot)']])); controls(b, range('Money, thousand VND', { min: 3000, max: 27000, step: 500, value: z, show: v => fmt(v) }, v => { z = v; go(); })); b.append(say); go(); },
    walk(b) { figure(b, 'A walk between two plans', 'Left end: plan A. Right end: plan B.'); const Q = { ab: ['50 daypacks to 30 travel bags', [50, 0], [0, 30]], edge: ['Along the edge to the best corner', [50, 0], [30, 20]], in: ['Through the inside', [0, 0], [40, 10]] }; let k = 'ab', l = 50; const say = el('<p class="say" role="status"></p>'), at_ = v => { const [, A, B] = Q[k]; return [0, 1].map(i => A[i] + (B[i] - A[i]) * v / 100); }, Z = p => PX * p[0] + PY * p[1], draw = plot(b, H, w => { const m = Math.min(w * .5, 420), { X, Y } = sc(m, 60, 40), [, A, B] = Q[k], p = at_(l), x0 = m + 34, W2 = w - x0 - 14, U = v => x0 + v / 100 * W2, V = z => H - 34 - z / 26000 * (H - 50); return `<polygon points="${poly(ROWS, X, Y)}" fill="var(--teal)" opacity=".25"/>` + axes(m, 60, 40, 20, 10, '', '') + `<path d="M${X(A[0])} ${Y(A[1])}L${X(B[0])} ${Y(B[1])}" stroke="var(--navy)" stroke-width="3"/>` + dot(A, X, Y, 'navy', 6, 'a') + dot(B, X, Y, 'navy', 6, 'b') + dot(p, X, Y) + `<text x="${X(A[0]) + 10}" y="${Y(A[1]) - 10}">A</text><text x="${X(B[0]) + 10}" y="${Y(B[1]) - 10}">B</text>` + `<path d="M${x0} 16V${H - 34}H${w - 12}" fill="none" stroke="var(--line)" stroke-width="2"/><path d="M${U(0)} ${V(Z(A))}L${U(100)} ${V(Z(B))}" stroke="var(--teal)" stroke-width="4"/>` + `<circle data-k="z" cx="${U(l)}" cy="${V(Z(p))}" r="8" fill="var(--hot)" stroke="var(--mist)" stroke-width="2"/><text x="${U(0)}" y="${H - 12}">A</text><text x="${U(100)}" y="${H - 12}" text-anchor="end">B</text><text x="${x0 + 8}" y="28">money</text>`; }, 'Walk in the region and the money on the way', true), go = () => { draw(); const p = at_(l); say.innerHTML = `${l}% of the way: ${name(p, 1)}. Money: <b>${fmt(Z(p))}</b>. At A it is ${fmt(Z(Q[k][1]))}, at B ${fmt(Z(Q[k][2]))}. Between them, never more than at the better end.`; }; controls(b, seg('Walk', Object.entries(Q).map(([i, v]) => [i, v[0]]), k, v => { k = v; go(); }), range('Share of plan B', { min: 0, max: 100, value: l, show: v => v + '%' }, v => { l = v; go(); })); b.append(say); go(); },
    hour(b) { figure(b, 'More hours, more money?', 'Best possible money for each number of hours.'); let k = 'cut', h = 90; const T = { cut: ['Cutting', 200, v => at(v, 100)], sew: ['Sewing', 240, v => at(90, v)] }, base = { cut: 90, sew: 100 }; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 260, w => { const [, m, f] = T[k], X = v => 60 + v / m * (w - 76), Y = z => 222 - z / 40000 * 204, N = Array.from({ length: 81 }, (_, i) => i / 80 * m); return [0, 10000, 20000, 30000, 40000].map(v => `<path d="M60 ${Y(v)}H${w - 12}" stroke="var(--line)"/><text x="54" y="${Y(v) + 5}" text-anchor="end">${fmt(v)}</text>`).join('') + `<path data-k="f" d="${line(N.map(v => [X(v), Y(v ? f(v)[1] : 0)]))}" fill="none" stroke="var(--teal)" stroke-width="4"/><path d="M${X(base[k])} 18V222" stroke="var(--navy)" stroke-width="2" stroke-dasharray="5 5"/><circle data-k="p" cx="${X(h)}" cy="${Y(f(h)[1])}" r="8" fill="var(--hot)" stroke="var(--mist)" stroke-width="2"/>` + [0, 50, 100, 150, 200].map(v => `<text x="${X(v)}" y="248" text-anchor="middle">${v}</text>`).join(''); }, 'Best money against the hours of one machine', true), box = el('<div class="ctl"></div>'), go = () => { draw(); const f = T[k][2], [p, z] = f(h), d = f(h + 1)[1] - z; say.innerHTML = `${T[k][0]}, ${h} hours: ${name(p, 1)}, <b>${fmt(z)}</b> thousand. The next hour is worth <b>${fmt(d)}</b>. ${h > base[k] ? `Up to here, the extra hours have brought ${fmt(z - ZS)}.` : ''}`; }, put = () => { h = base[k]; $('.rng', b)?.remove(); $('.ctl', b).append(range('Hours', { min: 10, max: T[k][1], value: h }, v => { h = v; go(); })); go(); }; b.append(legend([['Best money', 'var(--teal)'], ['Today', 'var(--navy)']])); controls(b, seg('Machine', [['cut', 'Cutting'], ['sew', 'Sewing']], k, v => { k = v; put(); })); b.append(say); put(); },
    tilt(b) { figure(b, 'The ruler tilts', 'Only the money for a daypack changes.'); let p = 400; const say = el('<p class="say" role="status"></p>'), get = () => { const c = corners(ROWS).map(q => [q, p * q[0] + PY * q[1]]), m = Math.max(...c.map(q => q[1])); return c.filter(q => m - q[1] < 1e-6); }, draw = plot(b, H, w => { const { X, Y } = sc(w, 80, 45), t = get(); return `<polygon points="${poly(ROWS, X, Y)}" fill="var(--teal)" opacity=".25"/>` + axes(w, 80, 45, 20, 10) + `<path data-k="l" d="${cut(p, PY, t[0][1], 80, 45, X, Y)}" stroke="var(--navy)" stroke-width="3" stroke-dasharray="7 5"/>` + t.map((q, i) => dot(q[0], X, Y, 'hot', 8, 'd' + i)).join(''); }, 'Region with a money line that tilts', true), go = () => { draw(); const t = get(); say.innerHTML = `A daypack brings ${p}. ${t.length > 1 ? `Two corners are equally good, ${t.map(q => name(q[0])).join(' or ')}, and all plans between them` : `Best plan: ${name(t[0][0])}`}. Money: <b>${fmt(t[0][1])}</b>.`; }; b.append(legend([['Equal money', 'var(--navy)'], ['Best corner', 'var(--hot)']])); controls(b, range('A daypack brings, thousand VND', { min: 50, max: 800, step: 10, value: p }, v => { p = v; go(); })); b.append(say); go(); },
    brute(b) { figure(b, 'Watch the search', 'Each dot is one plan. The stronger the color, the more money. Gray plans are not possible.'); let n = 0, run = 0; const NX = 51, NY = 31, all = NX * NY, say = el('<p class="say" role="status"></p>'), host = el('<canvas role="img" aria-label="Map of all plans that were tried" style="width:100%;max-width:620px;display:block"></canvas>'); b.append(host); const ok = (x, y) => x + 3 * y <= CUT && 2 * x + 2 * y <= SEW; const paint = () => { const w = Math.min(620, host.clientWidth || 600), s = w / NX, r = devicePixelRatio || 1; host.width = w * r; host.height = s * NY * r; host.style.height = s * NY + 'px'; const c = host.getContext('2d'), tone = {}, col = k => tone[k] ??= (say.style.color = `var(${k})`, getComputedStyle(say).color); ['--teal', '--line', '--hot'].forEach(col); say.style.color = ''; c.scale(r, r); c.fillStyle = col('--line'); for (let i = n; i < all; i++) { const x = Math.floor(i / NY), y = i % NY; c.beginPath(); c.arc((x + .5) * s, (NY - .5 - y) * s, Math.max(.8, s * .12), 0, 7); c.fill(); } let top = -1, win = null; for (let i = 0; i < n; i++) { const x = Math.floor(i / NY), y = i % NY, z = PX * x + PY * y, f = ok(x, y); c.globalAlpha = f ? .12 + .85 * (z / ZS) ** 2 : .55; c.fillStyle = f ? col('--teal') : col('--line'); c.fillRect(x * s + .5, (NY - 1 - y) * s + .5, Math.max(1, s - 1), Math.max(1, s - 1)); if (f && z > top) { top = z; win = [x, y]; } } c.globalAlpha = 1; if (win) { c.fillStyle = col('--hot'); c.beginPath(); c.arc((win[0] + .5) * s, (NY - .5 - win[1]) * s, Math.max(5, s * .8), 0, 7); c.fill(); } say.innerHTML = n ? `${fmt(n)} of ${fmt(all)} plans tried. Best so far: ${name(win)}, <b>${fmt(top)}</b>.${n === all ? ' Finished. Nothing was left out, so this is the best whole plan.' : ''}` : 'From left to right: 0 to 50 daypacks. From bottom to top: 0 to 30 travel bags.'; }; const go = el('<button type="button" class="go">Start the search</button>'); go.onclick = () => { cancelAnimationFrame(run); if (calm.matches) { n = all; return paint(); } n = 0; const step = () => { if (!b.isConnected) return; n = Math.min(all, n + 13); paint(); if (n < all) run = requestAnimationFrame(step); }; step(); }; controls(b, go); b.append(say); const ro = new ResizeObserver(paint); ro.observe(host); cleanup.push(() => { ro.disconnect(); cancelAnimationFrame(run); }); paint(); },
    trucks(b) { figure(b, 'As cheap as possible', 'The allowed plans lie above both borders.'); let c = 56000; const say = el('<p class="say" role="status"></p>'), need = [[-2, -8, -80], [-20, -40, -600], [1, 0, 50], [0, 1, 20]], draw = plot(b, H, w => { const { X, Y } = sc(w, 50, 20); return `<polygon points="${poly(need, X, Y)}" fill="var(--teal)" opacity=".22"/>` + axes(w, 50, 20, 10, 5, 'small trucks', 'large trucks') + `<path d="${cut(2, 8, 80, 50, 20, X, Y)}" stroke="var(--teal)" stroke-width="3"/><path d="${cut(20, 40, 600, 50, 20, X, Y)}" stroke="var(--teal)" stroke-width="3"/><path data-k="l" d="${cut(1200, 3200, c, 50, 20, X, Y)}" stroke="var(--navy)" stroke-width="3" stroke-dasharray="7 5"/>` + (c === 40000 ? dot([20, 5], X, Y) : ''); }, 'Region of truck plans with a cost line', true), go = () => { draw(); say.innerHTML = c > 40000 ? `<b>${fmt(c)}</b> thousand. Many plans cost exactly this. Push the line down.` : c === 40000 ? `<b>40,000</b> thousand. One point is left: 20 small and 5 large trucks.` : `<b>${fmt(c)}</b> thousand. The line lies below the region. For so little money, the goods cannot be carried.`; }; b.append(legend([['Equal cost', 'var(--navy)'], ['Enough tons and enough space', 'var(--teal)']])); controls(b, range('Cost, thousand VND', { min: 32000, max: 64000, step: 1000, value: c, show: v => fmt(v) }, v => { c = v; go(); })); b.append(say); go(); } }; })() }; }
