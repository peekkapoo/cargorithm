/* R13: large problems. Data of earlier lessons: warehouses of R6 (People, Rent, Far: census 2019, rents and freight invented), Berlin (berlin52) and Towns (A-n32-k5) of R7. The steel bars are invented. */
{ const R = String.raw, { sum } = Stat, IMP = 'import numpy as np\nimport pandas as pd\n', root = Math.sqrt,
  plain = (x, d = 0) => fmt(x, d).replace(/,/g, '').replace('−', '-'), pc = (x, d = 0) => fmt(x * 100, d) + '%',
  tab = (h, rows) => `<div class="scroll"><table><thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,
  code = s => `<pre class="ex"><code>${s}</code></pre>`,
  /* the small example of R6: rents, and the cost of serving customers 1 to 4 */
  SMALL = { A: [6, [2, 4, 9, 9]], B: [5, [8, 3, 3, 8]], C: [7, [9, 9, 4, 2]] },
  floorAt = u => { const o = Object.entries(SMALL).map(([k, [f, c]]) => [k, sum(c.map((v, i) => Math.max(0, u[i] - v))) - f]); return { u, o, all: sum(u), win: sum(o.map(p => Math.max(0, p[1]))), f: sum(u) - sum(o.map(p => Math.max(0, p[1]))) }; },
  /* 25 cities: prices that learn */
  CITY = Object.keys(People), KM = CITY.map(s => CITY.map(c => 3 * Far[s][c] * People[c] / 1000)), RENT = CITY.map(c => Rent[c]), costOf = S => sum(S.map(s => RENT[s])) + sum(CITY.map((_, c) => Math.min(...S.map(s => KM[s][c])))),
  LEARN = (() => { let o; return () => o ??= (() => { let u = CITY.map((_, c) => KM.map(k => k[c]).sort((a, b) => a - b)[4]), th = .5, best = -1e9, ub = 1e9, st = 0; const L = []; for (let it = 1; it <= 40; it++) { const v = RENT.map((f, s) => f + sum(u.map((x, c) => Math.min(0, KM[s][c] - x)))), S = CITY.map((_, s) => s).filter(s => v[s] < 0), f = sum(u) + sum(v.map(x => Math.min(0, x))), c = S.length ? costOf(S) : 1e9; ub = Math.min(ub, c); if (f > best + 1e-6) { best = f; st = 0; } else if (++st >= 4) { th *= .6; st = 0; } L.push({ it, f, best, c, ub, S: S.map(s => CITY[s]) }); if (ub - best < .005) break; const h = u.map((x, i) => 1 - S.filter(s => KM[s][i] < x).length), q = Math.max(1, sum(h.map(x => x * x))); u = u.map((x, i) => Math.max(0, x + th * (ub - f) / q * h[i])); } return L; })(); })(),
  /* Berlin: a tree with one extra road, and a price for each place */
  BD = Berlin.map(a => Berlin.map(b => Math.round(Math.hypot(a[0] - b[0], a[1] - b[1])))),
  oneTree = pi => { const n = 52, w = (i, j) => BD[i][j] + pi[i] + pi[j], m = Array(n).fill(1e9), p = Array(n).fill(-1), inn = Array(n).fill(false), deg = Array(n).fill(0), E = []; let tot = 0; inn[0] = true; m[1] = 0; for (let k = 0; k < n - 1; k++) { let i = -1; for (let j = 1; j < n; j++) if (!inn[j] && (i < 0 || m[j] < m[i])) i = j; inn[i] = true; tot += m[i]; if (p[i] >= 0) { deg[i]++; deg[p[i]]++; E.push([p[i], i]); } for (let j = 1; j < n; j++) if (!inn[j] && w(i, j) < m[j]) { m[j] = w(i, j); p[j] = i; } } const [a, b] = [...pi.keys()].slice(1).sort((x, y) => w(0, x) - w(0, y)); tot += w(0, a) + w(0, b); deg[0] += 2; deg[a]++; deg[b]++; E.push([0, a], [0, b]); return { f: tot - 2 * sum(pi), deg, E }; },
  TREES = (() => { let o; return () => o ??= (() => { let pi = Array(52).fill(0), th = 1.5, best = 0, st = 0; const L = []; for (let k = 1; k <= 300; k++) { const t = oneTree(pi); if (t.f > best + .01) { best = t.f; st = 0; } else if (++st === 15) { th *= .7; st = 0; } L.push({ k, ...t, best, pi, bad: t.deg.filter(d => d !== 2).length }); if (!L.at(-1).bad) break; const h = t.deg.map(d => d - 2), q = sum(h.map(x => x * x)); pi = pi.map((x, i) => x + th * (7542 - t.f) / q * h[i]); } return L; })(); })(),
  /* steel bars of 60 dm */
  BAR = { W: 60, w: [25, 22, 17, 13], q: [40, 60, 75, 90] }, COLS = [[2, 0, 0, 0], [0, 2, 0, 0], [0, 0, 3, 0], [0, 0, 0, 4], [0, 2, 0, 1], [1, 0, 2, 0], [1, 1, 0, 1], [0, 0, 2, 2], [0, 1, 2, 0]],
  /* rounds: bars needed, price of each length, the pattern that is found, and its value */
  ROUNDS = [[97.5, [1 / 2, 1 / 2, 1 / 3, 1 / 4], 4, 1.25], [90, [1 / 2, 3 / 8, 1 / 3, 1 / 4], 5, 7 / 6], [83.75, [1 / 2, 3 / 8, 1 / 4, 1 / 4], 6, 1.125], [83.4375, [3 / 8, 3 / 8, 5 / 16, 1 / 4], 7, 1.125], [80.5, [.4, .4, .3, .2], null, 1]],
  used = a => sum(a.map((x, i) => x * BAR.w[i])), patterns = (W, w) => { const o = []; const go = (i, r, a) => { if (i === w.length) { if (r < Math.min(...w)) o.push(a); return; } for (let k = Math.floor(r / w[i]); k >= 0; k--) go(i + 1, r - k * w[i], [...a, k]); }; go(0, W, []); return o; }, worth = (W, w, y) => { const f = Array(W + 1).fill(0); for (let x = 1; x <= W; x++) { f[x] = f[x - 1]; w.forEach((v, i) => { if (v <= x) f[x] = Math.max(f[x], f[x - v] + y[i]); }); } return f[W]; },
  /* the boss: floors and best plans, one letter per city and one letter for all */
  BOSS = { many: [[5, 282.54], [29.12, 78.38], [45.8, 64], [53.73, 57.79], [55.77, 56.33], [56.33, 56.33]], one: [[5, 282.54], [10, 236.71], [15, 172.74], [19, 66.36], [31, 66.36], [44.87, 66.36], [46.73, 66.36], [47.66, 62.61], [48.59, 62.61], [49.42, 60.95], [50.24, 60.95], [50.71, 60.95]] },
  /* annealing for Berlin: turn a piece of the tour around */
  cool = (it, t0, t1, seed) => { const r = Model.rng(seed * 7919), n = 52, p = [...Berlin.keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } let v = sum(p.map((c, i) => BD[c][p[(i + 1) % n]])), b = v; const C = []; for (let k = 0; k < it; k++) { const T = t0 * (t1 / t0) ** (k / it); let i = Math.floor(r() * n), j = Math.floor(r() * n); if (i > j) [i, j] = [j, i]; if (k % Math.ceil(it / 150) === 0) C.push(v); if (i === j || (i === 0 && j === n - 1)) continue; const a = p[(i + n - 1) % n], e = p[(j + 1) % n], z = BD[a][p[j]] + BD[p[i]][e] - BD[a][p[i]] - BD[p[j]][e]; if (z <= 0 || r() < Math.exp(-z / T)) { v += z; for (let x = i, y = j; x < y; x++, y--) [p[x], p[y]] = [p[y], p[x]]; if (v < b) b = v; } } C.push(v); return { best: b, C }; },
  /* five trucks: ruin and recreate */
  TD = Towns.map(a => Towns.map(b => Math.round(Math.hypot(a[0] - b[0], a[1] - b[1])))), way = r => { let s = 0, p = 0; for (const c of r) { s += TD[p][c]; p = c; } return s + TD[p][0]; }, total = P => sum(P.map(way)), load = r => sum(r.map(c => Towns[c][2])),
  joined = () => { let P = Towns.slice(1).map((_, i) => [i + 1]); const L = []; for (let i = 1; i < 32; i++) for (let j = i + 1; j < 32; j++) L.push([TD[0][i] + TD[0][j] - TD[i][j], i, j]); L.sort((a, b) => b[0] - a[0]); for (const [, i, j] of L) { const a = P.find(r => r.includes(i)), b = P.find(r => r.includes(j)); if (a === b || load(a) + load(b) > 100 || ![a[0], a.at(-1)].includes(i) || ![b[0], b.at(-1)].includes(j)) continue; if (a.at(-1) !== i) a.reverse(); if (b[0] !== j) b.reverse(); P = P.filter(r => r !== a && r !== b); P.push([...a, ...b]); } return P; },
  NEAR = TD.map((r, i) => [...r.keys()].filter(j => j && j !== i).sort((a, b) => r[a] - r[b])),
  shaker = seed => { const r = Model.rng(seed * 7919); let cur = joined(), v = total(cur), best = v, plan = cur, k = 0; const C = [v]; return { get v() { return v; }, get best() { return best; }, get plan() { return plan; }, get k() { return k; }, C, go(m, T, kmax = 16) { for (let q = 0; q < m; q++) { k++; const c = 1 + Math.floor(r() * 31), out = [c, ...NEAR[c].slice(0, 1 + Math.floor(r() * (kmax - 1)))], X = new Set(out), N = cur.map(t => t.filter(x => !X.has(x))).filter(t => t.length), h = r(); if (h < .4) for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; } else if (h < .8) out.sort((a, b) => Towns[b][2] - Towns[a][2]); else out.sort((a, b) => TD[0][b] - TD[0][a]);
      for (const x of out) { let z = 1e9, bi = -1, bp = 0; N.forEach((t, i) => { if (load(t) + Towns[x][2] > 100) return; for (let p = 0; p <= t.length; p++) { if (r() < .01) continue; const a = p ? t[p - 1] : 0, b = p < t.length ? t[p] : 0, d = TD[a][x] + TD[x][b] - TD[a][b]; if (d < z) { z = d; bi = i; bp = p; } } }); bi < 0 ? N.push([x]) : N[bi].splice(bp, 0, x); }
      const w = total(N); if (w < v - T() * Math.log(1 - r() * (1 - 1e-12))) { cur = N; v = w; if (v < best) { best = v; plan = N.map(t => [...t]); } } } C.push(v); } }; };
Lessons.r13 = { code: 'R13', title: 'Solving large problems', cpim: null,
  lead: 'Your solver has worked for an hour, and the gap is still 30%. What now? There are four ideas that solve problems with millions of variables, and each of them fits on one page: put a price on the hard rule, write only the columns that you need, let a boss and his workers send letters, or break a good plan and repair it. You will use all four on real cities, steel bars and trucks.',
  strands: ['math', 'tech', 'sc'],
  days: [
    ['Floor and ceiling', ['big', 'loosen', 'price', 'drill1'], 65, 'You will put a problem between two numbers and close the gap with prices.'],
    ['Prices that learn', ['learn', 'tour', 'stay', 'drill2'], 70, 'You will let 25 prices find the best network, and turn a tree into the best tour of Berlin.'],
    ['Cut the steel', ['bars', 'patterns', 'knap', 'drill3'], 65, 'You will plan with whole cutting patterns, and let prices invent the next one.'],
    ['Only the columns you need', ['loop', 'round', 'trips', 'drill4'], 70, 'You will see how eight columns can replace millions of them, and prove it.'],
    ['A boss who gets letters', ['boss', 'letters', 'country', 'drill5'], 65, 'You will split a problem into a decision and its consequences, and solve both one after the other.'],
    ['Break it and repair it', ['heat', 'ruin', 'four', 'drill6'], 70, 'You will accept bad steps on purpose, and find the best plan for five trucks.'],
    ['Do you believe it?', ['test', 'choose', 'report', 'drill7'], 55, 'You will compare methods fairly and choose the right one for a job.']],
  sections: [
    { id: 'big', lens: 'tech', title: 'When the solver does not come back', html: R`
<p>Until now, your problems were kind. The warehouses of R6 needed a second, and the tour of R7 needed four extra rules. But the world is larger. An airline plans 5,000 flights, a paper mill cuts 40 widths from its rolls, and a parcel company has 400 stops in one city. You write the model as you have learned it, you press the button, and the solver does not come back.</p>
<p>What do you do now? The first step is to ask <b>why</b> it does not come back, because there are three different reasons. The first is too many combinations. The model fits into memory, but the tree of R4 grows and grows, and the gap stays at 30%. The second is too many columns. The good model has a variable for each possible trip or each possible pattern, and there are millions of them, so you cannot even write it down. In the third, one decision ties everything together, and without it, the problem would fall into 100 small ones. Keep these three apart, because each needs another medicine, and each has its own part in this lesson.</p>
<p>A faster computer is not on this list. You have calculated it in R4: if each new customer doubles the work, a computer that is 1,000 times as fast solves a problem with 10 more customers. You need another idea.</p>
<p>All ideas of this lesson follow one rule: <b>find the easy problem that hides inside the hard one.</b> Solve the easy one again and again, and let it teach you something each time. You know nearly all the pieces already. R3, R5, R6 and T15 gave you prices, R4 and R7 gave you bounds. This lesson puts them to work together, and it is the last theory of this stage.</p>
<div data-ask="0"></div>` },
    { id: 'loosen', lens: 'math', title: 'Between two numbers', html: R`
<p>Before we attack a problem that nobody can solve, we must be able to say how good a plan is, even if nobody knows the best one. It sounds impossible, for how can you measure the distance to a place that you do not know? You put it between two numbers.</p>
<p>The first one is the <b>ceiling</b>. Take any plan that really works. The best one cannot cost more. The second one is the <b>floor</b>. Take an easier problem, with fewer rules, and solve it completely. Fewer rules can only make it cheaper, so nothing real can cost less. Together:</p>
$$\text{floor} \le \text{best} \le \text{ceiling} \qquad\qquad \text{gap} = \frac{\text{ceiling} - \text{floor}}{\text{ceiling}}$$
<p>You know two ways to make a problem easier. In R4 you forgot that numbers must be whole. In R7 you forgot that a tour must not fall into pieces. The general name is [[relaxation::An easier problem with fewer or weaker rules. Its best value is a floor for the real problem (a ceiling, if you maximize)]].</p>
<p>A relaxation can surprise you. If its answer happens to follow <b>all</b> rules, also the forgotten ones, then it is the best plan of the real problem, and you are finished. This happened in Berlin. But often the forgotten rule is badly broken, and the floor is low. If you obey the rule, the problem is too hard, and if you forget it, the answer is too stupid. Is there something between "obey" and "forget"? There is, and you have met it in T15. It is a price.</p>
<div data-ask="1"></div>` },
    { id: 'price', lens: 'math', title: 'Do not forget the rule. Sell it.', html: R`
<p>Take the small example of R6 again, three places and four customers, because you know its answer: 25.</p>
${tab(['', 'Rent', 'Customer 1', 'Customer 2', 'Customer 3', 'Customer 4'], Object.entries(SMALL).map(([k, [f, c]]) => [`<b>${k}</b>`, f, ...c]))}
<p>What makes this problem hard? Look for the rule that ties the places together. It is "each customer is served once". If A takes customer 1, B does not need him, so B cannot decide without knowing what A does. All other rules concern only one place.</p>
<p>So take this rule away, but not for free. Customer $c$ pays the amount $u_c$ to <b>each</b> place that serves him. We collect the amounts first and pay them out to those who work. Now no place must look at the others. A place with the rent $f_s$ calculates its own profit:</p>
$$\text{profit}_s = \sum_c \max(0,\ u_c - k_{sc}) - f_s$$
<p>If the profit is positive, the place opens, and if not, it stays closed. This is an easy problem, because it needs only one line for each place. And the result is a floor:</p>
$$\boxed{\,L(u) = \sum_c u_c - \sum_s \max(0,\ \text{profit}_s)\,}$$
<p>Why is this a floor for every real plan? In a real plan, each customer is served once, so what we collect and what we pay out are the same. The money goes round in a circle, and the plan costs what it costs. But here, each place may also do whatever is best for itself. This is more freedom, so the total can only be lower. It is true for <b>every</b> $u$, even for stupid ones.</p>
<p>Look at the simplest price list, $u = 0$ for everybody. Nobody opens, nothing is collected, and the floor is 0, which is true but useless. Then look at the other lists in the table:</p>
${tab(['Prices', 'Collected', 'Profit of A, B, C', 'Floor'], [[5, 5, 5, 5], [7, 5, 6, 7], [8, 6, 6, 8], [10, 8, 8, 10]].map(u => { const f = floorAt(u); return [u.join(', '), f.all, f.o.map(p => fmt(p[1])).join(', '), `<b>${f.f}</b>`]; }))}
<p>In R6, the offers were not allowed to be too high. Now they may be, but profits are subtracted. With 10, 8, 8, 10 the places become rich, and the floor falls to 14. With low prices nobody works, and with high prices everybody works too much. The best prices lie in the middle and give 25. And opening A and C costs 25. The gap is zero.</p>
<p>This is [[Lagrangian relaxation::Take away the rule that makes a problem hard, and put a price on breaking it. For each price, the easy problem gives a floor]]. Marshall Fisher called it one of the most useful ideas of the 1970s. {{fsl}} It is the dial of T15, now with one dial for each customer.</p>
<div data-ask="2"></div>` },
    { id: 'drill1', lens: 'math', title: 'Practice: floors', html: '<div data-drills="0-4"></div>' },
    { id: 'learn', lens: 'tech', title: 'Ask the customers what went wrong', html: R`
<p>One dial you can turn by hand. For 25 cities you have 25 dials, and turning one of them changes what is right for the others. Which prices give the highest floor? We need a method, and it is beautifully simple. Set some prices, let each place decide, and then look at each <b>customer</b>. What happened to him tells you what was wrong with his price:</p>
<ul><li><b>Nobody serves him.</b> His price was too low. Raise it.</li>
<li><b>Exactly one serves him.</b> His price is right. Do nothing.</li>
<li><b>Three places serve him.</b> His price is too high. Lower it, by twice as much.</li></ul>
$$u_c \leftarrow \max\big(0,\ u_c + t \cdot (1 - \text{number of places that serve } c)\big)$$
<p>The number in brackets is how strongly the rule is broken. It is the direction in which the floor rises (from T14: the gradient). You need not calculate any derivative. The easy problem has already told you. The floor $L(u)$ has edges, so the books say [[subgradient::A direction that plays the role of the gradient where a function has an edge]]. Michael Held and Richard Karp made this method famous around 1970. {{hkp}}</p>
<p>And how large should the step $t$ be? Far from the goal it should be large, and near to it small. We do not know the goal, but we know a ceiling. So take a part $\theta$ of what is still missing, divided by the sum of the squared mistakes.</p>
$$t = \theta \cdot \frac{\text{ceiling} - \text{floor now}}{\sum_c (\text{mistake}_c)^2}$$
<p>If the floor does not rise for some rounds, make $\theta$ smaller. Now let the prices of the 25 cities of Vietnam learn. We start with the freight from the fifth nearest place. Before you move the slider: the floor starts at 11 and the real plan at 87. Which of the two will come to 56.33 first?</p>
<div data-fig="learn"></div>
<p>Look at round 10. The floor is 55.2, and we already have a plan for 56.7. So we <b>know</b> that this plan is at most 2.7% too expensive. After 19 rounds, the floor touches the ceiling at 56.33. No solver was used, only adding and comparing. The prices began as guesses, and at the end they are the cards of R6, on which each city has written its fair offer.</p>
<div data-run="0"></div>
<div data-ask="3"></div>` },
    { id: 'tour', lens: 'math', title: 'A tree learns to be a tour', html: R`
<p>Will this work only for warehouses? Now comes something that looks like magic. In R7, the cheapest tree through Berlin was a weak floor, 6,078 against a tour of 7,542. Add one more road, so that one place is on a circle. This is still easy to calculate, and the floor is 6,172.</p>
<p>What is wrong with this tree? Ask as before, which rule is broken, and by whom. In a tour, each place has exactly <b>two</b> roads. In the tree, some places have four roads, and others only one. So give each place a price $\pi_i$. Whoever uses a road from $i$ to $j$ pays $d_{ij} + \pi_i + \pi_j$.</p>
<p>For a tour, this changes nothing: each place is used twice, so every tour becomes longer by the same amount, $2\sum \pi_i$. We subtract it at the end. The order of the tours, from short to long, stays exactly the same. But for the tree it changes everything. A place with four roads was too cheap. Its price rises, and roads avoid it. A place with one road was too expensive, so its price falls, and it becomes attractive. It is the same learning as with the 25 cities: ask who has too much and who has too little, and move the price.</p>
<p>Go through the rounds slowly, and watch the large red points. They are the places that everybody wants.</p>
<div data-fig="tree"></div>
<p>After 44 rounds, each place has two roads. The cheapest tree <b>is a tour</b>. Its length is 7,542, and it is a floor for all tours. So it is the best one. Compare this with R7: no linear program, no rules, no solver. Only the greedy method for trees, 44 times. An easy problem has learned to give the answer of a hard one, because the prices told it, step by step, what it had overlooked.</p>
<p>Held and Karp wrote in 1971 that they had solved every problem that they had been given in this way, with up to 64 cities. {{hk2}} Their floor is still inside many programs for tours today.</p>
<div data-run="1"></div>
<div data-ask="4"></div>` },
    { id: 'stay', lens: 'math', title: 'If a gap remains', html: R`
<p>We were lucky twice, and you should not expect it a third time. In general, the best prices do <b>not</b> close the gap. Here is a small example. You need at least 3 tons of space. There are two trucks of 2 tons, each for 10. Without the rule, and with the price $u$ per ton, each truck asks: "Is $2u$ more than 10?"</p>
$$L(u) = 3u - 2\max(0,\ 2u - 10)$$
<p>The best price is $u = 5$, and the floor is 15. But every real plan needs both trucks and costs 20. No price can help. Below 5 nobody comes, and above 5 both come. The truth lies in a step between two prices, as with the three projects of T15.</p>
<p>What do you do with the rest? It depends on what you need. Often it is enough to <b>report it</b>: "Our plan costs 57.6, and nobody can go below 56.3." For most meetings this is more than anybody has ever offered them. If you need the proof, <b>divide</b>, and use this floor inside the tree of R4, in place of the linear program.</p>
<p>Or go back one step and <b>choose another rule to sell</b>. There are usually several. What stays inside the easy problem is solved with whole numbers. The more it contains, the better the floor. But if the easy problem is so easy that whole numbers come for free, the floor is only the same as the one of the linear program. So there is no free floor. A better one costs a harder "easy problem".</p>
<p>And always take the <b>free gift</b>. In each round, the easy problem says which places to open. Usually this is not a real plan, but it is almost one. Repair it: keep these places, and send each city to the nearest. This is how the ceiling in the figure fell from 87.2 to 56.33. A repaired plan that comes from good prices is usually very good, because the prices already know who is needed.</p>
<div data-ask="5"></div>` },
    { id: 'drill2', lens: 'math', title: 'Practice: prices', html: '<div data-drills="5-9"></div>' },
    { id: 'bars', lens: 'sc', title: 'A saw, and 265 pieces', html: R`
<p>Now take the second illness, too many columns. We need a problem in which it appears by itself. A workshop buys steel bars of 6 meters, and it must cut:</p>
${tab(['Length', '2.5 m', '2.2 m', '1.7 m', '1.3 m'], [['Pieces', ...BAR.q]])}
<p>How many bars does it need? You know what to do first: look for a floor. All pieces together are 476.5 meters long. This makes 79.4 bars, so the workshop needs at least 80.</p>
<p>The worker at the saw has an old rule: always take the longest piece that still fits. So for the first bars he cuts two pieces of 2.5 m, and 1 m remains for the scrap box. Then he takes the next bar. He needs <b>90</b> bars, so every eighth bar becomes scrap. You have seen this rule in many dresses. It takes what is good now, and the rest must be cut from what is left.</p>
<p>Try to be better. Which combinations fill a bar well? For example, $2.5 + 2.2 + 1.3 = 6.0$, and nothing is left. Or $2.5 + 1.7 + 1.7 = 5.9$.</p>
<div data-fig="saw"></div>
<p>Observe how you think while you do this. After a few bars you do not think about pieces any more. You think: "ten more of this kind". The next section makes a model out of this. And it is the same in many places: paper rolls, cables, glass, cloth, boards. If you turn it around, it is the question how many trucks or containers you need for boxes of different size.</p>
<div data-ask="6"></div>` },
    { id: 'patterns', lens: 'math', title: 'Plan with whole bars', html: R`
<p>How would you write the model? The first idea: $x_{ib}$ says how many pieces of length $i$ are cut from bar $b$. It is correct, and it is terrible. All bars are the same, so each plan exists in millions of copies with exchanged bars. In R4 you saw what such twins do to a solver.</p>
<p>The second idea is the one that your hands have found. Do not think of pieces. Think of <b>patterns</b>. A pattern is one way to cut a bar, for example (1, 1, 0, 1). For our four lengths there are only 13 patterns that leave no room for another piece. For each pattern $p$, decide how many bars $x_p$ you cut in this way:</p>
$$\min \sum_p x_p \qquad \sum_p a_{ip}\, x_p \ge q_i \ \text{ for each length } i$$
<p>$a_{ip}$ is the number of pieces of length $i$ in pattern $p$. There are only four rules. The bars have no numbers any more, so the twins are gone. And everything difficult about cutting is hidden <b>inside the columns</b>, as the medicine was hidden in the rings of R4.</p>
<p>But count again. With 20 lengths, there are 4,309 patterns, and with 40 lengths, 5.4 million. In a real mill, there are more than anybody can write down. We have a wonderful model that does not fit into the computer. Must we go back to the terrible one?</p>
<p>In 1961 Paul Gilmore and Ralph Gomory had the idea that solved it. {{ggo}} You could have it yourself, if you remember R2. A corner has at most as many positive numbers as there are rules. So in the best plan, at most four patterns are used, or forty with forty lengths. Millions of columns only stand there and wait, with a zero. <b>Why write them?</b></p>
<div data-ask="7"></div>` },
    { id: 'knap', lens: 'math', title: 'Let the prices invent a pattern', html: R`
<p>We would write them only because we do not know <b>which</b> ones we need. So begin with a few, and look for the missing ones. Start with four stupid patterns, in which each bar is cut into only one length: 2 of 2.5 m, or 2 of 2.2 m, or 3 of 1.7 m, or 4 of 1.3 m. You need $20 + 30 + 25 + 22.5 = 97.5$ bars, and this is worse than the worker.</p>
<p>But this small linear program gives you something that the worker does not have, shadow prices (R3). What is a piece worth?</p>
${tab(['Length', '2.5 m', '2.2 m', '1.7 m', '1.3 m'], [['Price in bars', '1/2', '1/2', '1/3', '1/4']])}
<p>Now a new pattern asks if it may join. It costs 1 bar, and it brings the pieces that it contains, at these prices. The pattern (0, 2, 0, 1) brings $2 \cdot \frac12 + \frac14 = 1.25$. It is worth more than it costs, so <b>take it!</b> (This is the reduced cost of R2: $1 - 1.25 = -0.25$. In R3 the designer judged her five bags in the same way.)</p>
<p>She had five ideas on a list. We have millions, and no list. How do you find the best pattern without writing them down? Do not search in a list, but <b>ask for it</b>, with a small model whose answer is a pattern:</p>
$$\max \sum_i y_i\, a_i \qquad \sum_i \text{length}_i \cdot a_i \le 60 \text{ dm}, \quad a_i \text{ whole}$$
<p>One bar, some lengths, some values: this is a <b>knapsack</b> (R4). For a bar of 60 decimeters you can solve it with a small table. How much value can you put into 1 dm, 2 dm, 3 dm …? Each answer uses the ones before.</p>
$$V(x) = \max\Big(V(x - 1),\ \max_i\ V(x - \text{length}_i) + y_i\Big)$$
<p>60 steps with 4 comparisons each, and you know the best of all patterns. For 5.4 million patterns it takes the same table with 40 comparisons. Here is the hidden easy problem of this part. It is small, and it can see all columns, because it knows how a column is <b>made</b>.</p>
<div data-ask="8"></div>` },
    { id: 'drill3', lens: 'math', title: 'Practice: patterns', html: '<div data-drills="10-14"></div>' },
    { id: 'loop', lens: 'tech', title: 'Two programs talk to each other', html: R`
<p>Now let it run. There are two programs, and they talk to each other. The <b>master</b> plans with the patterns that it has, and says what each length is worth. The <b>knapsack</b> takes these prices and looks for a pattern worth more than one bar. The new pattern becomes a column, and the master plans again.</p>
<p>Follow the talk round by round. Watch the prices: which length becomes cheaper after a good pattern for it has been found?</p>
<div data-fig="talk"></div>
<p>When does the talk end? In round 5 the best pattern in the whole world is worth exactly 1. So no pattern, written or not, can improve the plan. <b>80.5 bars is the best of the linear program with all patterns</b>, although we have seen only some of them.</p>
<p>If somebody does not believe it, there is a proof that he can check without a computer. The last prices are 0.4, 0.4, 0.3 and 0.2. No bar can be cut into pieces worth more than 1. All ordered pieces together are worth $40 \cdot 0.4 + 60 \cdot 0.4 + 75 \cdot 0.3 + 90 \cdot 0.2 = 80.5$. So you need at least 80.5 bars.</p>
<p>This is [[column generation::Solve a linear program with few columns, and use its prices to look for a new column that improves it. Stop when there is none]]. Compare it with R7. There we had too many <b>rules</b> and added only the broken ones. Here we have too many <b>variables</b> and add only the useful ones. It is the same idea, turned by 90 degrees. If you know R3, you are not surprised: the rules of one problem are the variables of its twin.</p>
<div data-run="2"></div>
<div data-ask="9"></div>` },
    { id: 'round', lens: 'sc', title: 'From 80.5 to 81', html: R`
<p>The best plan of the linear program contains half bars, and nobody can cut half a bar in a useful way. So the floor is 81. Now let the solver choose whole numbers, but only from the patterns that we have found. It needs <b>81</b> bars, so floor and ceiling are the same, and the plan is proved. The worker needed 90. We save 9 bars of 90, that is 10%, on every order like this, and the scrap falls from 63.5 to 9.5 meters.</p>
<p>It does not always end so well. We asked for patterns that are good for the <b>linear</b> program. Perhaps the best whole plan needs a pattern that the linear program never asked for. Then you have a small gap. How large can it be? If you round up each pattern, you need less than one more bar for each pattern that is used, so at most 4 more bars for 4 lengths. If the order is 80 bars, this hurts a little. If it is 8,000, nobody will notice. It is Everett's remark from T15 again: large problems forgive whole numbers.</p>
<p>If you must have the proof, divide as in R4, and look for new columns in <b>each</b> box of the tree. This is called [[branch and price::Branch and bound in which new columns are generated in every box of the tree]]. Cynthia Barnhart and her colleagues described in 1998 how to do it well. {{bjn}} Airlines plan their crews like this: one column is a trip of several days for one crew, and there are far too many of them to write down.</p>
<div data-ask="10"></div>` },
    { id: 'trips', lens: 'tech', title: 'Five bad plans contain a perfect one', html: R`
<p>Crews, rings of kidneys, steel bars: the idea is larger than one example. Try it on the five trucks of R7, where we got stuck at 827 while the best plan had 784. Let a <b>column be a whole trip</b>: who is on the truck, and how long the trip is. The rules say that each customer is on exactly one trip.</p>
$$\min \sum_t \text{km}_t\, x_t \qquad \sum_{t \text{ with customer } c} x_t = 1 \ \text{ for each customer } c$$
<p>Capacity, order, time windows, pauses: all of this is inside the trip. The model does not see it. This is why real vehicle planning often looks like this. If the union wants a new kind of pause, the model does not change, only the way in which trips are made.</p>
<p>Where do the columns come from? A clean way is column generation. But here is a trick that is easy and surprisingly strong. A quick search (you will build it in Part 6) runs five times, for a very short time each. The five results are poor:</p>
${tab(['Run', 1, 2, 3, 4, 5], [['Kilometers', 810, 868, 815, 827, 844]])}
<p>None of them is even near 784. But on its way, the search has seen 4,356 different trips, and we wrote all of them down. Now give this list to the solver: "Choose the best trips, so that everybody is visited once." After some seconds it finds <b>784</b>. The best plan in the world!</p>
<p>How can five bad plans contain a perfect one? Each of the five runs had some perfect trips and some bad ones. A plan is as bad as its worst trips, so you do not see the good ones in its number. The solver takes the good trips of all runs and puts them together. The search is good at <b>finding pieces</b>, the solver is good at <b>combining</b> them. Each does badly what the other one does well.</p>
<div data-run="3"></div>
<div data-ask="11"></div>` },
    { id: 'drill4', lens: 'math', title: 'Practice: columns', html: '<div data-drills="15-18"></div>' },
    { id: 'boss', lens: 'sc', title: 'First the big decision, then the rest', html: R`
<p>The third illness has a different shape. There is one big decision, and once it is made, the rest is easy. If you know which warehouses are open, each customer simply goes to the nearest one. If you know which machines you buy, or which ships you rent, the daily plan is only a linear program. The easy problem is not hidden at all. It is what remains <b>after</b> the decision.</p>
<p>So divide the work between two people. The <b>boss</b> decides about warehouses. He knows the rents, but he has no idea of freight. The <b>workers</b> get his decision and calculate the freight.</p>
<p>Of course the boss makes a stupid first plan. He opens only the cheapest place, B, because he believes that freight costs nothing. The workers send him the bill: 5 for the rent and 22 for freight. Now he has learned that B costs 27. And what has he learned about A, or about A and C? Nothing. With bills alone, he would have to try all plans, and for 25 cities there are 33 million.</p>
<p>What should a good worker send, so that the boss learns more? Not only a bill. He writes a <b>letter</b> that says something about <b>all</b> plans:</p>
<p><blockquote>"With B the freight is 22. If you also open A, customer 1 pays 2 and not 8. So A saves 6 at most. C also saves 6, with customer 4. More is impossible."</blockquote></p>
<div data-ask="12"></div>` },
    { id: 'letters', lens: 'math', title: 'Every letter is a rule', html: R`
<p>The letter is written in words. The boss has a model, so it must become a rule. $\theta$ is what the boss believes about the freight, and $y_A = 1$ means that A is open:</p>
$$\theta \ge 22 - 6\,y_A - 6\,y_C$$
<p>Is it true for <b>every</b> plan, or only for plans with B? If B is closed, the freight can only be higher, so the letter is still true. Test it with the plan that nobody has tried yet, A and C. It says: at least $22 - 6 - 6 = 10$. The true freight of this plan is 12. So a letter can be too low, but never too high. This is why the boss may trust every letter, and why he needs more than one.</p>
<p>In general: let $u_c$ be what customer $c$ pays in the plan of the boss. A place $s$ can save $\max(0,\ u_c - k_{sc})$ for him, and no more:</p>
$$\boxed{\,\theta \ \ge\ \sum_c u_c - \sum_s \Big(\sum_c \max(0,\ u_c - k_{sc})\Big)\, y_s\,}$$
<p>Look at this formula and at the one of Part 1. These are the same prices and the same maximum! A letter is a relaxation, with the prices that fit the plan of the boss. So the two methods, which seem to be so different, use one theorem. In Part 1 the prices looked for a floor. Here they carry news.</p>
<p>The boss puts the rule into his model and decides again:</p>
${tab(['Round', 'The boss opens', 'He believes', 'True cost', 'Letter: freight is at least'], [[1, 'B', '5', '27', '22 − 6A − 6C'], [2, 'A', '22', '30', '24 − 8B − 12C'], [3, 'C', '23', '31', '24 − 12A − 8B'], [4, 'A and C', '<b>25</b>', '<b>25</b>', '']])}
<p>What the boss believes is a <b>floor</b>: he knows only some of the rules. What he really pays is a <b>ceiling</b>. In round 4 they meet, and we are finished. Four plans were tested, and three letters excluded all others.</p>
<p>Jacques Benders worked at the Shell laboratory in Amsterdam, and published this in 1962. {{ben}} It is called [[Benders decomposition::Separate the big decision from the rest. The rest answers with rules (cuts) that tell the decision what it will cost]].</p>
<div data-ask="13"></div>` },
    { id: 'country', lens: 'data', title: 'One letter, or 25?', html: R`
<p>Four plans of seven is not very impressive. Do it for the 25 cities, with 33 million ways to open warehouses. The boss begins with one place in Vung Tau, and the workers tell him that this costs 283 billion a month.</p>
<p>There is now a choice that we did not have to think about before. All workers together can send <b>one</b> letter about the whole freight, or each city sends <b>its own</b>: "Hanoi pays 6 today. If you open Hai Phong, it saves 2 at most." The information is the same, only added up or not. Does it matter? Guess, and then change the button.</p>
<div data-fig="letters"></div>
<p>With one letter per round, the boss needs <b>45 rounds</b>. With 25 letters per round, he needs <b>6</b>. Do you remember the weak and the tight model of R6, and the model with shares of R4? It is the same lesson for the third time. A sum hides who is meant. 25 exact sentences say much more. The boss tested 6 of 33 million plans, and has a proof.</p>
<p>Arthur Geoffrion and Glenn Graves planned the network of a food company in this way in 1974. {{gfg}} Each product could be calculated on its own, once it was decided which warehouses are open and which customers they serve. So the whole model was very large, but the pieces were not.</p>
<p>In stage 6, the workers will get another job. Each of them will calculate what happens in <b>one possible future</b>. Then the boss learns to decide well although he does not know which future will come (R11).</p>
<div data-run="4"></div>
<div data-ask="14"></div>` },
    { id: 'drill5', lens: 'math', title: 'Practice: letters to the boss', html: '<div data-drills="19-22"></div>' },
    { id: 'heat', lens: 'math', title: 'Sometimes a bad step', html: R`
<p>Three illnesses, three medicines, and all of them give a floor. But not every problem needs a proof. The trucks leave at six, and a very good plan is enough. In R7 you improved a tour step by step until nothing helped any more. You were stuck in a valley. How do you come out?</p>
<p>You must go <b>up</b> for a while. But if you allow every bad step, you walk around blindly. In 1983 Scott Kirkpatrick, Daniel Gelatt and Mario Vecchi at IBM took an idea from metal. {{kgv}} If you cool hot steel quickly, its atoms freeze where they are, and it breaks easily. If you cool it slowly, they have time to find good places. So give the search a temperature $T$. A step that makes the tour shorter is always accepted. A step that makes it <b>longer</b> by $\Delta$ is accepted with the chance</p>
$$P = e^{-\Delta / T}$$
<p>At the two ends you find methods that you know. If $T$ goes to 0, no bad step is ever accepted: this is the search of R7. If $T$ is enormous, every step is accepted: this is a blind walk. Neither is good. The strength lies in the way from one to the other. At $T = 100$, a step that costs 100 more is accepted in 37% of the cases, one that costs 500 in less than 1%. At $T = 5$, almost no bad step survives. So at the beginning the search can cross mountains, and at the end it only looks for the deepest point of the valley in which it is. This is [[simulated annealing::A search that also accepts worse steps, often at the beginning and almost never at the end]].</p>
<p>We test it on Berlin, with 20 runs each. Each run starts with a random tour, and a step turns a piece of the tour around.</p>
${tab(['Steps', 'Always cold', 'Cooled from 300 to 5', 'Always hot (300)'], [['10,000', '8,280', '8,152', '15,895'], ['100,000', '8,264', '7,654', '14,760'], ['300,000', '8,264', '<b>7,543</b>', '14,434']])}
<p>Read the table line by line. The cold search is quickly finished, and more time does not help it <b>at all</b>. The hot one only walks around. And the cooled one uses its time, because with 300,000 steps, 19 of 20 runs find the best tour, 7,542. So the question is not only "how good is a method?", but also "what does it do with more time?".</p>
<div data-fig="heat"></div>
<div data-run="5"></div>
<div data-ask="15"></div>` },
    { id: 'ruin', lens: 'tech', title: 'Shake the plan', html: R`
<p>Is temperature enough for the five trucks? No, and the reason is interesting. The trucks are too full. If you want to move a customer with 20 boxes, there is no place for him, whatever the temperature is. The step is not bad, it is forbidden. In R7 we got stuck at 827 for this reason.</p>
<p>So make a large step. First <b>break</b> a part of the plan: choose a customer, and take him and his neighbors out, up to 16 of them. Now the trucks have air. Then <b>repair</b> it: put each customer back at the place where he costs least. Often the result is worse, but sometimes it is the way over the mountain.</p>
<p>Paul Shaw published this for trucks in 1998 and called it <b>large neighborhood search</b>. {{shq}} Others say "ruin and recreate". Make some hundred rounds, and watch the lower curve. It shows the plan of the moment, and not the best one.</p>
<div data-fig="shake"></div>
${tab(['Rounds', 'Accept only better plans', 'Cooled from 30 to 5', 'Accept everything'], [['1,000', '827', '814.5', '840.5'], ['5,000', '827', '787.4', '838.4'], ['20,000', '827', '<b>784</b>', '835.9']])}
<p>(This is the average of 20 runs, and each keeps the best plan that it has seen.) After 20,000 rounds, <b>all 20 runs</b> have found 784, the best plan of the world. It takes a fifth of a second. The greedy plan had 842.</p>
<p>Compare the three columns. Breaking alone is not enough: if you accept only better plans, you stay at 827. Accepting everything is worse. It is again the temperature that does it, now with a step that is large enough. And why do we take out <b>neighbors</b>? Because they can change places with each other. Taking out customers at random mostly brings everybody back to where he was. In 2020 Jan Christiaens and Greet Vanden Berghe showed how far one can go with only one good way to break and one to repair. {{chr}}</p>
<div data-ask="16"></div>` },
    { id: 'four', lens: 'sc', title: 'And 400 customers?', html: R`
<p>31 customers are only a test. Now we invent a city with 400 stops and 43 trucks. No solver will prove anything here in useful time. The savings rule gives 4,287 km at once. Then we break and repair:</p>
${tab(['Rounds', '0', '1,000', '10,000', '50,000', '200,000'], [['Kilometers', '4,287', '4,225', '4,225', '4,175', '<b>4,165</b>'], ['Less than at the start', '', '1.4%', '1.5%', '2.6%', '2.9%'], ['Computer time', '', '0.05 s', '0.3 s', '1.6 s', '8 s']])}
<p>2.9% sounds small. For 43 trucks it is more than one truck, every day. And it costs 8 seconds. But look at the shape: the first second brings half of it. After that, each percent becomes more expensive. You have seen this curve in R4, where the best plans came early and the proof came late. Here there will be no proof, so you must decide yourself when to stop.</p>
<p>What makes such a search fast? It is not the idea, but the details. Calculate only the <b>change</b> and not the whole plan, as with the four numbers of 2-opt. Keep the load of each truck in memory. Look only at near neighbors. A search that is 100 times as fast is often better than one that is twice as clever, because it can try 100 times as many ideas.</p>
<p>And be careful with names. There are methods called after ants, bees, wolves and whales. Under the fur, almost all of them do the same: change a plan, accept or reject, remember the best. Ask what they <b>do</b>, and not what they are called.</p>
<div data-ask="17"></div>` },
    { id: 'drill6', lens: 'math', title: 'Practice: heat and luck', html: '<div data-drills="23-27"></div>' },
    { id: 'test', lens: 'data', title: 'One run is no run', html: R`
<p>A method with a random part needs another kind of judgment. A colleague comes to you: "My new method found 798, the old one 815. I will install mine tomorrow." What do you ask? You have learned enough statistics to be a difficult person here.</p>
<ul><li><b>How often did you run it?</b> A method with random numbers is a die. With 1,000 rounds, our trucks gave everything from 787 to 833. One run tells you almost nothing. Take 20 or more, and compare the averages, the worst results and the spread (T11).</li>
<li><b>Did both have the same time?</b> Not the same number of steps. The same seconds, on the same computer.</li>
<li><b>On which problems?</b> If he turned the screws on these five trucks until it worked, he must test it on others. You know this from K2: never test on what you have learned from.</li>
<li><b>How far from the floor?</b> "2% better than the old method" can still be 15% too expensive. Only a floor can tell you.</li></ul>
<p>The last question is the most important one, and it is the bridge between the two halves of this lesson. A search tells you that one plan is better than another. Only a floor can tell you whether both are bad.</p>
<p>John Hooker complained in 1995 that tests of such methods are run like a sport: who is faster? {{hoo}} It would be better science to ask <b>why</b>. Our table with cold, cooled and hot is a small example of this. We changed one thing and learned what the temperature is for. This knowledge will still be useful when all our numbers are forgotten.</p>
<div data-ask="18"></div>` },
    { id: 'choose', lens: 'sc', title: 'Which tool for which job?', html: R`
<p>You have five new tools now, and the danger is that you want to use them. Do not begin with the clever method. Begin with two questions, in this order:</p>
<ol><li><b>Can the solver do it?</b> Write the model tightly (R4, R6) and give it ten minutes. Often you are finished. Also ask how good is good enough. If the demand is a forecast with an error of 20%, a gap of 1% is perfect.</li>
<li><b>What makes it hard?</b> Then look at the table.</li></ol>
${tab(['What you see', 'Idea', 'Gives a floor?', 'Example'], [['One group of rules ties easy pieces together', 'Put a price on these rules', 'Yes', 'Networks, 500 products (S18), tours'], ['Good things are whole patterns, trips, shifts', 'Column generation', 'Yes', 'Cutting, crews, trucks with many rules'], ['A big decision, then easy work', 'Letters to the boss', 'Yes', 'Warehouses, machines, uncertain futures'], ['You need a good plan every morning', 'Break and repair', '<b>No</b>', 'Trucks, shifts, orders on machines']])}
<p>The third column divides the tools into two families. The first three are built on prices, so they know how far they are from the truth. The last one is quick and blind. For a decision that you make once in ten years, you want the floor. For a plan that you make every morning at six, you want speed, and it is enough to calculate a floor once in a while, to see whether your search is still good.</p>
<p>And mix them. The best systems use search to find pieces, a solver to combine them, and prices to know when to stop. You did it yourself with the 4,356 trips.</p>
<p class="key">Find the easy problem inside the hard one. Let prices or letters carry the news between the pieces. And always know your floor.</p>
<div data-ask="19"></div>` },
    { id: 'report', lens: 'sc', title: 'Three letters', html: R`
<p>Three people have a hard problem. Before you name a method, find out which of the three illnesses it is, or whether it is an illness at all.</p>
<p>The head of production has 40 widths of paper and rolls of 12 meters. His planner needs a whole day for the cutting plan. He asks if a computer can do it, and what the first step would be.</p>
<div data-essay="0"></div>
<p>A software company says: "Our quantum-inspired bee algorithm reduces your kilometers by 12%." Your boss wants to sign.</p>
<div data-essay="1"></div>
<p>The network model with 300 possible warehouses has run all night. The solver reports a plan for 91.4 million, a floor of 88.0 million, and it goes on. The board meets at ten.</p>
<div data-essay="2"></div>` },
    { id: 'drill7', lens: 'math', title: 'Practice: believe it or not', html: '<div data-drills="28-31"></div>' }],
  mine: [[R`Explain it`, R`Explain to a friend what a floor and a ceiling are, and why somebody who knows both can stop although he does not know the best plan. Use the price of a flat or a flight as an example.`], [R`Use it`, R`Think of a large task of yours. Which single rule or decision ties all its parts together? What would happen if you put a price on it, or decided it first and let the rest follow?`], [R`Doubt it`, R`A search found 798 km, and the old plan had 815. Write down four questions about the test, and one about the floor, before you believe that the new method is better.`]],
  asks: [
    { q: 'Your model has 30 machines and takes an hour. Each new machine doubles the time. You buy a computer that is 8 times as fast. How many machines can you plan in an hour?', opts: [['33', '8 = 2 · 2 · 2, so three more.'], ['240', 'Only if the work grew in proportion.'], ['60', 'For 30 more machines, you would need a computer that is a billion times as fast.']] },
    { q: 'Your plan costs 200. A relaxation says 190. What do you know?', opts: [['The plan is at most 10 too expensive', 'The best cost lies between 190 and 200.'], ['There is a plan for 190', 'Perhaps not. The easier problem can break rules.'], ['The best plan costs 195', 'The truth can be anywhere between the two.']] },
    { q: 'You choose very high prices for the customers. What happens to the floor?', opts: [['It falls', 'All places become rich, and all profits are subtracted.'], ['It rises with the prices', 'Only as long as no place makes a profit.'], ['It is no floor any more', 'It is true for every price. But it says little.']] },
    { q: 'In one round, two warehouses serve Hue, and nobody serves Vinh. What happens to the prices?', opts: [['Hue falls, Vinh rises, by the same amount', 'One too many, one too few.'], ['Both rise', 'Then even more places would fight for Hue.'], ['Nothing, on average it is right', 'The rule is about each city and not about the average.']] },
    { q: 'Why may you change the length of the roads with prices, without changing the best tour?', opts: [['Every tour uses each place exactly twice', 'So all tours become longer by the same amount.'], ['The prices are small', 'They can be hundreds of kilometers.'], ['The best tour does change', 'Then the method would be useless. The order of the tours stays the same.']] },
    { q: 'Your best floor is 95, and your best plan costs 100. The prices do not move any more. What is true?', opts: [['The best cost lies between 95 and 100', 'The rest can be a real gap that no price closes.'], ['There must be a plan for 95', 'Think of the two trucks: floor 15, truth 20.'], ['Something in the program is wrong', 'Gaps are normal if things are whole.']] },
    { q: 'Boxes instead of steel: trucks are 12 m long, and boxes have different lengths. What is a "bar"?', opts: [['A truck', 'And a pattern is a way to load it.'], ['A box', 'The boxes are the pieces.'], ['A customer', 'He orders the pieces.']] },
    { q: 'Why is the model with patterns better than the one with pieces and bars?', opts: [['There are no identical bars that can be exchanged', 'And the difficult part, what fits together, is already solved inside each pattern.'], ['It has fewer variables', 'Usually many more.'], ['It needs no whole numbers', 'It needs them, too. But its floor is much better.']] },
    { q: 'The prices are 0.5, 0.35, 0.3 and 0.2. A pattern (1, 0, 1, 1) wants to join. What do you say?', opts: [['No, it is worth exactly 1', 'It costs one bar and brings one bar. It does not improve the plan.'], ['Yes, because it leaves little scrap', 'Only the value counts. 2.5 + 1.7 + 1.3 = 5.5 m, by the way.'], ['Yes, because it is new', 'Being new is not enough.']] },
    { q: 'When can you stop looking for new patterns?', opts: [['When the best knapsack is worth 1', 'Then no pattern in the world is worth more than it costs.'], ['When you have 100 patterns', 'The number says nothing.'], ['When the last pattern brought little', 'The next one could bring more.']] },
    { q: 'The linear program says 412.3 bars, and you have a plan for 414. How far away from the best are you?', opts: [['At most 1 bar', 'The best plan has whole bars, so it needs 413 or 414.'], ['1.7 bars', 'Bars are whole. The floor is 413.'], ['We do not know', 'The linear program with all patterns is a floor.']] },
    { q: 'What does the solver add to the five runs?', opts: [['It combines trips from different runs', 'A trip can be perfect although the rest of its plan was bad.'], ['It finds new trips', 'It can only choose from the list.'], ['It repeats the best run', 'The best run had 810, and the solver found 784.']] },
    { q: 'Which problem fits the boss and his workers?', opts: [['Which trucks to buy, and then the daily plans', 'Once the trucks are known, each day is a problem of its own.'], ['One tour through 52 places', 'There is no big decision that makes the rest easy.'], ['Cutting one kind of bar', 'Here, column generation fits.']] },
    { q: 'The boss believes that a plan costs 23, but the workers calculate 31. What is wrong?', opts: [['Nothing. He did not know all rules yet', 'He is always too optimistic, and each letter makes him more realistic.'], ['The letters are wrong', 'They are true for every plan, but not exact for each.'], ['The workers made a mistake', '23 is a floor and 31 a ceiling.']] },
    { q: 'Why do 25 letters help more than one?', opts: [['Each sentence is exact for one city', 'In a sum, savings of one city can hide what another city must pay.'], ['More text is always better', 'A letter that says nothing new only makes the model larger.'], ['They do not, but they are cheaper', '6 rounds instead of 45.']] },
    { q: 'The cold search does not get better with 30 times as many steps. Why?', opts: [['It sits in a valley, and every step out goes uphill', 'It will never take it, however long you wait.'], ['It needs even more steps', 'It has already tested all steps from where it stands.'], ['The computer is too slow', 'The hot search uses the same computer.']] },
    { q: 'Why do you take out neighbors, and not random customers?', opts: [['Neighbors can really change places with each other', 'A customer in the north rarely takes the place of one in the south.'], ['It is faster', 'Both take the same time.'], ['Random customers are always better', 'Usually each one goes back to where he was.']] },
    { q: 'Your search has 20 seconds each morning and now makes 1,000 rounds. What do you improve first?', opts: [['The speed of a round', 'Our small program makes 100,000 rounds in one second.'], ['The name of the method', 'Under the fur they are all similar.'], ['The number of trucks', 'First use the time that you have.']] },
    { q: 'Method A: 20 runs, average 790, worst 805. Method B: one run, 784. Which one do you install?', opts: [['A, and I test B with 20 runs', 'One good run can be luck. In the morning you get one run, and it must be good.'], ['B, because 784 is better', 'Would you buy a die because it showed a 6?'], ['Neither', 'You have enough for a first decision.']] },
    { q: 'A shift plan for 80 nurses, with many rules for each person. What is a good column?', opts: [['The whole month of one nurse', 'All personal rules are inside. The model only checks that each shift is filled.'], ['One nurse on one day', 'This is the ordinary model. All rules stay outside.'], ['One hospital', 'There is only one.']] }],
  essays: [
    { q: 'Answer the head of production. What will you do first, which method would you use later, and what can you promise today?', min: 70, answer: 'Yes, a computer can do this, and I would start small. This week I take the orders of ten past days and your planner’s real plans. For each day I calculate a floor: all widths together, divided by 12 meters. So we see how much waste is possible at best to avoid. Then I let the computer plan with whole patterns. With 40 widths there are millions of them, so it will invent only the useful ones: the prices of the current plan say which new pattern is worth more than a roll. This gives a plan, and also a proof how good it can be at most. I expect that it takes seconds. I cannot promise a number for the savings before I have seen the ten days. And I need your planner: he knows how many knives the machine has, which patterns it cannot cut, and how long a change takes. Without these rules, the plan is only beautiful on paper.', points: ['Compares real past plans with a floor before promising anything', 'Explains the idea of patterns that are generated when needed', 'Asks for the rules that only the planner knows'] },
    { q: 'What do you write to your boss about the bee algorithm? Which questions must the company answer before you sign?', min: 70, answer: 'I would not sign yet, but I would invite them. The name says nothing: almost all of these methods change a plan, accept or reject it, and remember the best. The number says little, too. 12% compared to what? If they compare with our dispatcher on a bad day, or with a simple rule, a free method may bring the same. I suggest a fair test. We give them 20 normal days from last month, with all rules: time windows, sizes of trucks, working hours. They have the same time that we have in the morning, ten minutes. We compare their plans with the plans that we really drove, with a simple savings rule plus improvement, and with a floor if we can calculate one. We look at the average and at the worst day. And our drivers look at five of the plans. If they are still 5% better than the free method, this is worth money, and we can calculate how much.', points: ['Asks: compared with what, on which days, with which rules', 'Proposes a fair test on own data with the same time limit', 'Compares with a simple free method and looks at the worst case'] },
    { q: 'What do you tell the board at ten? Say what you know for sure, what you recommend, and what the solver should do next.', min: 60, answer: 'We have a plan for 91.4 million a year. No plan in the world can cost less than 88.0 million. So ours is at most 3.4 million, or 3.7%, too expensive, and probably less, because floors usually rise late. I recommend that we discuss this plan today. Our forecasts for demand and freight are less exact than 3.7%, so a better solution of the model would not be a safer decision. More important: I have ten other plans that cost less than 93 million. Seven of the nine warehouses are in all of them. These seven we can decide now. For the other two, I would like to test what happens if freight becomes 30% more expensive. Meanwhile the solver continues. If you want a smaller gap, I will put a price on the rule that ties the warehouses together, or let the freight of each region send its own letter. That takes me some days.', points: ['States floor, ceiling and gap correctly', 'Compares the gap with the errors of the data', 'Separates what is the same in all good plans from what is open'] }],
  runs: [
    { task: 'Prices for 25 cities, without any solver. Write the rule by which the prices learn.', start: R`import numpy as np
import pandas as pd

cities = pd.read_csv("cities.csv", index_col="city")
far = pd.read_csv("far.csv", index_col="city")
rent = cities["rent"].values
K = 3 * far.values * cities["people"].values / 1000      # K[s, c]: freight if place s serves city c

def cost(plan):
    return rent[plan].sum() + K[plan].min(axis=0).sum()

u = np.sort(K, axis=0)[4]                                # start: the fifth cheapest way to each city
part, floor, ceiling, waiting = 0.5, -np.inf, np.inf, 0
for round_ in range(1, 41):
    profit = np.maximum(0, u - K).sum(axis=1) - rent     # each place looks only at itself
    plan = np.where(profit > 0)[0]
    L = u.sum() - profit[plan].sum()
    if len(plan):
        ceiling = min(ceiling, cost(plan))               # repair: everybody goes to the nearest open place
    if L > floor + 1e-6:
        floor, waiting = L, 0
    else:
        waiting += 1
        if waiting == 4:
            part, waiting = part * 0.6, 0
    print(f"{round_:2}: floor now {L:6.2f}, best {floor:.2f} | ceiling {ceiling:.2f} | gap {1 - floor / ceiling:.1%}")
    if ceiling - floor < 0.005:
        break
    served = (K[plan] < u).sum(axis=0)                   # how many places serve each city
    mistake =                                            # nobody: +1,  one: 0,  three: -2
    u = np.maximum(0, u + part * (ceiling - L) / max(1, (mistake ** 2).sum()) * mistake)
print(list(cities.index[plan]))`, check: R`
assert floor <= 56.331, "This is above the best cost. A floor cannot do this"
assert floor > 56.32 and round_ <= 25, f"After {round_} rounds the floor is only {floor:.2f}. Prices rise where nobody serves, and fall where several do"`, hint: '<code>1 - served</code>', answer: R`import numpy as np
import pandas as pd

cities = pd.read_csv("cities.csv", index_col="city")
far = pd.read_csv("far.csv", index_col="city")
rent = cities["rent"].values
K = 3 * far.values * cities["people"].values / 1000      # K[s, c]: freight if place s serves city c

def cost(plan):
    return rent[plan].sum() + K[plan].min(axis=0).sum()

u = np.sort(K, axis=0)[4]                                # start: the fifth cheapest way to each city
part, floor, ceiling, waiting = 0.5, -np.inf, np.inf, 0
for round_ in range(1, 41):
    profit = np.maximum(0, u - K).sum(axis=1) - rent     # each place looks only at itself
    plan = np.where(profit > 0)[0]
    L = u.sum() - profit[plan].sum()
    if len(plan):
        ceiling = min(ceiling, cost(plan))               # repair: everybody goes to the nearest open place
    if L > floor + 1e-6:
        floor, waiting = L, 0
    else:
        waiting += 1
        if waiting == 4:
            part, waiting = part * 0.6, 0
    print(f"{round_:2}: floor now {L:6.2f}, best {floor:.2f} | ceiling {ceiling:.2f} | gap {1 - floor / ceiling:.1%}")
    if ceiling - floor < 0.005:
        break
    served = (K[plan] < u).sum(axis=0)                   # how many places serve each city
    mistake = 1 - served                                 # nobody: +1,  one: 0,  three: -2
    u = np.maximum(0, u + part * (ceiling - L) / max(1, (mistake ** 2).sum()) * mistake)
print(list(cities.index[plan]))`, done: 'Nineteen rounds of adding and comparing, and a proof at the end. Try part = 2 or part = 0.05 at the beginning: too large steps jump around, too small ones sleep.' },
    { task: 'A tree becomes a tour. <code>tree(price)</code> gives the cheapest tree with one extra road. Change the prices of the places.', start: R`import numpy as np
import pandas as pd

p = pd.read_csv("berlin.csv")[["x", "y"]].values
n = len(p)
d = np.rint(np.hypot(*(p[:, None] - p[None]).transpose(2, 0, 1)))

def tree(price):
    w = d + price[:, None] + price[None]                 # roads with the prices of both ends
    cost, near, inside = np.full(n, 1e9), np.full(n, -1), np.zeros(n, bool)
    roads, total = np.zeros(n, int), 0
    inside[0], cost[1] = True, 0                         # place 0 joins at the end, with two roads
    for _ in range(n - 1):
        i = np.where(inside, 1e18, cost).argmin()        # the cheapest road to somebody new
        inside[i] = True
        total += cost[i]
        if near[i] >= 0:
            roads[i] += 1; roads[near[i]] += 1
        better = (w[i] < cost) & ~inside
        cost[better], near[better] = w[i][better], i
    a, b = [i for i in np.argsort(w[0]) if i][:2]
    roads[0] = 2; roads[a] += 1; roads[b] += 1
    return total + w[0, a] + w[0, b] - 2 * price.sum(), roads

price, part, best, waiting = np.zeros(n), 1.5, 0, 0
for round_ in range(1, 301):
    floor, roads = tree(price)
    if floor > best + 0.01: best, waiting = floor, 0
    else: waiting += 1
    if waiting == 15: part, waiting = part * 0.7, 0
    wrong = (roads != 2).sum()
    if round_ in (1, 2, 5, 10, 20, 30, 40) or wrong == 0:
        print(f"round {round_:3}: floor {floor:7.1f}, places without exactly two roads: {wrong}")
    if wrong == 0:
        print("The tree is a tour. Nothing can be shorter than", round(floor))
        break
    mistake =                                            # too many roads: positive, too few: negative
    price = price + part * (7542 - floor) / (mistake ** 2).sum() * mistake`, check: R`
assert best > 7541.9, f"The best floor is {best:.0f}. Places with more than two roads must become more expensive"
assert (roads == 2).all()`, hint: '<code>roads - 2</code>', answer: R`import numpy as np
import pandas as pd

p = pd.read_csv("berlin.csv")[["x", "y"]].values
n = len(p)
d = np.rint(np.hypot(*(p[:, None] - p[None]).transpose(2, 0, 1)))

def tree(price):
    w = d + price[:, None] + price[None]                 # roads with the prices of both ends
    cost, near, inside = np.full(n, 1e9), np.full(n, -1), np.zeros(n, bool)
    roads, total = np.zeros(n, int), 0
    inside[0], cost[1] = True, 0                         # place 0 joins at the end, with two roads
    for _ in range(n - 1):
        i = np.where(inside, 1e18, cost).argmin()        # the cheapest road to somebody new
        inside[i] = True
        total += cost[i]
        if near[i] >= 0:
            roads[i] += 1; roads[near[i]] += 1
        better = (w[i] < cost) & ~inside
        cost[better], near[better] = w[i][better], i
    a, b = [i for i in np.argsort(w[0]) if i][:2]
    roads[0] = 2; roads[a] += 1; roads[b] += 1
    return total + w[0, a] + w[0, b] - 2 * price.sum(), roads

price, part, best, waiting = np.zeros(n), 1.5, 0, 0
for round_ in range(1, 301):
    floor, roads = tree(price)
    if floor > best + 0.01: best, waiting = floor, 0
    else: waiting += 1
    if waiting == 15: part, waiting = part * 0.7, 0
    wrong = (roads != 2).sum()
    if round_ in (1, 2, 5, 10, 20, 30, 40) or wrong == 0:
        print(f"round {round_:3}: floor {floor:7.1f}, places without exactly two roads: {wrong}")
    if wrong == 0:
        print("The tree is a tour. Nothing can be shorter than", round(floor))
        break
    mistake = roads - 2                                  # too many roads: positive, too few: negative
    price = price + part * (7542 - floor) / (mistake ** 2).sum() * mistake`, done: 'The program uses 7,542 only for the size of its steps. With another good tour as the ceiling, it takes a little longer.' },
    { files: 1, task: 'Cut the steel. The master gives prices, and a table finds the best pattern. Write the question that decides if you go on.', start: R`from model import Model, total

bar, length, need = 60, [25, 22, 17, 13], [40, 60, 75, 90]          # in decimeters
L = range(len(length))
patterns = [[bar // length[i] if j == i else 0 for j in L] for i in L]      # each bar only one length

def master(whole=False):
    m = Model("bars")
    x = [m.var(f"x{p}", whole=whole) for p in range(len(patterns))]
    for i in L:
        m.add(total(a[i] * v for a, v in zip(patterns, x)) >= need[i], f"length {i}")
    m.min(total(x))
    m.solve()
    return m, x

def best_pattern(price):                                 # knapsack: value of 0, 1, ..., 60 dm
    value, last = [0] * (bar + 1), [None] * (bar + 1)
    for r in range(1, bar + 1):
        value[r] = value[r - 1]
        for i in L:
            if length[i] <= r and value[r - length[i]] + price[i] > value[r] + 1e-12:
                value[r], last[r] = value[r - length[i]] + price[i], i
    pattern, r = [0] * len(length), bar
    while r > 0:
        if last[r] is None: r -= 1
        else: pattern[last[r]] += 1; r -= length[last[r]]
    return value[bar], pattern

while True:
    m, x = master()
    price = [m.price(f"length {i}") for i in L]
    worth, new = best_pattern(price)
    print(f"{len(patterns)} patterns: {m.value:.2f} bars, prices {[round(p, 3) for p in price]}, new pattern {new} is worth {worth:.3f}")
    if                   :                               # no pattern in the world can help
        break
    patterns.append(new)

m, x = master(whole=True)
print("whole bars:", round(m.value))
for a, v in zip(patterns, x):
    if v.value > 0.5: print(f"  {round(v.value):3} times {a}, scrap {bar - sum(k * l for k, l in zip(a, length))} dm")`, check: R`
assert round(m.value) == 81, f"{m.value} bars. Stop only when the best pattern is not worth more than one bar"
assert len(patterns) == 8, f"You have {len(patterns)} patterns. A pattern costs exactly 1 bar"`, hint: '<code>worth &lt;= 1 + 1e-9</code>. The small number is for rounding errors.', answer: R`from model import Model, total

bar, length, need = 60, [25, 22, 17, 13], [40, 60, 75, 90]          # in decimeters
L = range(len(length))
patterns = [[bar // length[i] if j == i else 0 for j in L] for i in L]      # each bar only one length

def master(whole=False):
    m = Model("bars")
    x = [m.var(f"x{p}", whole=whole) for p in range(len(patterns))]
    for i in L:
        m.add(total(a[i] * v for a, v in zip(patterns, x)) >= need[i], f"length {i}")
    m.min(total(x))
    m.solve()
    return m, x

def best_pattern(price):                                 # knapsack: value of 0, 1, ..., 60 dm
    value, last = [0] * (bar + 1), [None] * (bar + 1)
    for r in range(1, bar + 1):
        value[r] = value[r - 1]
        for i in L:
            if length[i] <= r and value[r - length[i]] + price[i] > value[r] + 1e-12:
                value[r], last[r] = value[r - length[i]] + price[i], i
    pattern, r = [0] * len(length), bar
    while r > 0:
        if last[r] is None: r -= 1
        else: pattern[last[r]] += 1; r -= length[last[r]]
    return value[bar], pattern

while True:
    m, x = master()
    price = [m.price(f"length {i}") for i in L]
    worth, new = best_pattern(price)
    print(f"{len(patterns)} patterns: {m.value:.2f} bars, prices {[round(p, 3) for p in price]}, new pattern {new} is worth {worth:.3f}")
    if worth <= 1 + 1e-9:                                # no pattern in the world can help
        break
    patterns.append(new)

m, x = master(whole=True)
print("whole bars:", round(m.value))
for a, v in zip(patterns, x):
    if v.value > 0.5: print(f"  {round(v.value):3} times {a}, scrap {bar - sum(k * l for k, l in zip(a, length))} dm")`, done: '8 patterns were enough. Change the lengths and the orders: this program solves a real cutting problem.' },
    { files: 1, wait: 120, task: 'Five short runs find poor plans. Collect all trips that they have seen, and let the solver choose. Write the rule for each customer.', start: R`import math, random
import pandas as pd
from model import Model, total

t = pd.read_csv("towns.csv")
x, y, need = t["x"].tolist(), t["y"].tolist(), t["need"].tolist()
n = len(x)
d = [[round(math.hypot(x[i] - x[j], y[i] - y[j])) for j in range(n)] for i in range(n)]
near = [sorted(range(1, n), key=lambda j: d[i][j]) for i in range(n)]
km = lambda trip: sum(d[a][b] for a, b in zip([0] + trip, trip + [0]))

def repair(trips, waiting):                              # each customer goes where he costs least
    for c in waiting:
        best = (1e9, None, 0)
        for k, trip in enumerate(trips):
            if sum(need[i] for i in trip) + need[c] <= 100:
                for p, (a, b) in enumerate(zip([0] + trip, trip + [0])):
                    more = d[a][c] + d[c][b] - d[a][b]
                    if more < best[0]: best = (more, k, p)
        if best[1] is None or (len(trips) < 5 and 2 * d[0][c] < best[0]): trips.append([c])
        else: trips[best[1]].insert(best[2], c)
    return trips

seen = {}                                                # all trips: who is on it -> shortest length
def search(seed, rounds=600, hot=30, cold=5):
    r = random.Random(seed)
    trips = repair([], sorted(range(1, n), key=lambda c: -d[0][c]))
    now = best = sum(map(km, trips))
    for k in range(rounds):
        T = hot * (cold / hot) ** (k / rounds)
        gone = near[r.randrange(1, n)][:r.randint(2, 16)]                     # break
        new = [[c for c in trip if c not in gone] for trip in trips]
        if r.random() < 0.5: r.shuffle(gone)
        else: gone = sorted(gone, key=lambda c: -need[c])
        new = repair([trip for trip in new if trip], gone)                    # repair
        for trip in new:
            seen[frozenset(trip)] = min(km(trip), seen.get(frozenset(trip), 1e9))
        length = sum(map(km, new))
        if length < now - T * math.log(1 - r.random()):  # accept, sometimes also a worse plan
            trips, now = new, length
            best = min(best, now)
    return best

print("five runs:", [search(s) for s in range(1, 6)], "|", len(seen), "different trips")

m = Model("choose trips")
use = {trip: m.var(f"trip {i}", high=1, whole=True) for i, trip in enumerate(seen)}
for c in range(1, n):
    m.add(                                               , f"customer {c}")
m.min(total(seen[trip] * use[trip] for trip in seen))
m.solve()
print("the solver:", round(m.value), "km")
for trip in seen:
    if use[trip].value > 0.5: print("  ", sorted(trip), "boxes:", sum(need[c] for c in trip), "km:", seen[trip])`, check: R`
assert m.value > 783, "Shorter than the best plan of the world: is each customer visited exactly once?"
assert m.value < 784.5, f"{m.value}. Add the trips that contain customer c: together exactly 1"`, hint: '<code>total(use[trip] for trip in seen if c in trip) == 1</code>', answer: R`import math, random
import pandas as pd
from model import Model, total

t = pd.read_csv("towns.csv")
x, y, need = t["x"].tolist(), t["y"].tolist(), t["need"].tolist()
n = len(x)
d = [[round(math.hypot(x[i] - x[j], y[i] - y[j])) for j in range(n)] for i in range(n)]
near = [sorted(range(1, n), key=lambda j: d[i][j]) for i in range(n)]
km = lambda trip: sum(d[a][b] for a, b in zip([0] + trip, trip + [0]))

def repair(trips, waiting):                              # each customer goes where he costs least
    for c in waiting:
        best = (1e9, None, 0)
        for k, trip in enumerate(trips):
            if sum(need[i] for i in trip) + need[c] <= 100:
                for p, (a, b) in enumerate(zip([0] + trip, trip + [0])):
                    more = d[a][c] + d[c][b] - d[a][b]
                    if more < best[0]: best = (more, k, p)
        if best[1] is None or (len(trips) < 5 and 2 * d[0][c] < best[0]): trips.append([c])
        else: trips[best[1]].insert(best[2], c)
    return trips

seen = {}                                                # all trips: who is on it -> shortest length
def search(seed, rounds=600, hot=30, cold=5):
    r = random.Random(seed)
    trips = repair([], sorted(range(1, n), key=lambda c: -d[0][c]))
    now = best = sum(map(km, trips))
    for k in range(rounds):
        T = hot * (cold / hot) ** (k / rounds)
        gone = near[r.randrange(1, n)][:r.randint(2, 16)]                     # break
        new = [[c for c in trip if c not in gone] for trip in trips]
        if r.random() < 0.5: r.shuffle(gone)
        else: gone = sorted(gone, key=lambda c: -need[c])
        new = repair([trip for trip in new if trip], gone)                    # repair
        for trip in new:
            seen[frozenset(trip)] = min(km(trip), seen.get(frozenset(trip), 1e9))
        length = sum(map(km, new))
        if length < now - T * math.log(1 - r.random()):  # accept, sometimes also a worse plan
            trips, now = new, length
            best = min(best, now)
    return best

print("five runs:", [search(s) for s in range(1, 6)], "|", len(seen), "different trips")

m = Model("choose trips")
use = {trip: m.var(f"trip {i}", high=1, whole=True) for i, trip in enumerate(seen)}
for c in range(1, n):
    m.add(total(use[trip] for trip in seen if c in trip) == 1, f"customer {c}")
m.min(total(seen[trip] * use[trip] for trip in seen))
m.solve()
print("the solver:", round(m.value), "km")
for trip in seen:
    if use[trip].value > 0.5: print("  ", sorted(trip), "boxes:", sum(need[c] for c in trip), "km:", seen[trip])`, done: '784, from five plans that were all worse. Search and solver are a strong team.' },
    { files: 1, wait: 60, task: 'The boss and his letters. Each city writes one rule per round. Fill in how much place <code>s</code> could save for city <code>c</code>.', start: R`import pandas as pd
from model import Model, total

cities = pd.read_csv("cities.csv", index_col="city")
far = pd.read_csv("far.csv", index_col="city")
C, rent = list(cities.index), cities["rent"].to_dict()
k = {(s, c): 3 * far.loc[s, c] * cities.loc[c, "people"] / 1000 for s in C for c in C}

def solve(letters_per_round):
    boss = Model("boss")
    y = {s: boss.var("open " + s, high=1, whole=True) for s in C}
    freight = {c: boss.var("freight " + c) for c in C}                       # what he believes
    boss.add(total(y.values()) >= 1, "at least one")
    boss.min(total(rent[s] * y[s] for s in C) + total(freight.values()))
    ceiling, rounds = 1e9, 0
    while True:
        rounds += 1
        boss.solve()
        plan = [s for s in C if y[s].value > 0.5]
        pays = {c: min(k[s, c] for s in plan) for c in C}                    # the workers calculate
        ceiling = min(ceiling, sum(rent[s] for s in plan) + sum(pays.values()))
        if rounds <= 6 or rounds % 10 == 0:
            print(f"  round {rounds:2}: believes {boss.value:6.2f}, best real plan {ceiling:6.2f}, opens {plan[:5]}")
        if boss.value > ceiling - 0.005:
            return rounds, ceiling, plan
        rules = []
        for c in C:
            saves = {s: max(0,                  ) for s in C}                # at most, if s opens
            rules.append(freight[c] + total(saves[s] * y[s] for s in C) - pays[c])
        if letters_per_round == 1:
            rules = [total(rules)]                                           # one letter: the sum
        for i, rule in enumerate(rules):
            boss.add(rule >= 0, f"letter {rounds}-{i}")

print("25 letters per round"); many = solve(25); print(many)
print("one letter per round"); one = solve(1); print(one)`, check: R`
assert abs(many[1] - 56.3305) < .01 and abs(one[1] - 56.3305) < .01, f"{many[1]}: the best plan costs 56.33. s saves what the city pays now, minus the freight from s"
assert many[0] < 10 < one[0]`, hint: '<code>pays[c] - k[s, c]</code>', answer: R`import pandas as pd
from model import Model, total

cities = pd.read_csv("cities.csv", index_col="city")
far = pd.read_csv("far.csv", index_col="city")
C, rent = list(cities.index), cities["rent"].to_dict()
k = {(s, c): 3 * far.loc[s, c] * cities.loc[c, "people"] / 1000 for s in C for c in C}

def solve(letters_per_round):
    boss = Model("boss")
    y = {s: boss.var("open " + s, high=1, whole=True) for s in C}
    freight = {c: boss.var("freight " + c) for c in C}                       # what he believes
    boss.add(total(y.values()) >= 1, "at least one")
    boss.min(total(rent[s] * y[s] for s in C) + total(freight.values()))
    ceiling, rounds = 1e9, 0
    while True:
        rounds += 1
        boss.solve()
        plan = [s for s in C if y[s].value > 0.5]
        pays = {c: min(k[s, c] for s in plan) for c in C}                    # the workers calculate
        ceiling = min(ceiling, sum(rent[s] for s in plan) + sum(pays.values()))
        if rounds <= 6 or rounds % 10 == 0:
            print(f"  round {rounds:2}: believes {boss.value:6.2f}, best real plan {ceiling:6.2f}, opens {plan[:5]}")
        if boss.value > ceiling - 0.005:
            return rounds, ceiling, plan
        rules = []
        for c in C:
            saves = {s: max(0, pays[c] - k[s, c]) for s in C}                # at most, if s opens
            rules.append(freight[c] + total(saves[s] * y[s] for s in C) - pays[c])
        if letters_per_round == 1:
            rules = [total(rules)]                                           # one letter: the sum
        for i, rule in enumerate(rules):
            boss.add(rule >= 0, f"letter {rounds}-{i}")

print("25 letters per round"); many = solve(25); print(many)
print("one letter per round"); one = solve(1); print(one)`, done: 'The same plan, the same letters, once with names and once as a sum. Details are worth a lot. (The number of rounds can differ a little: the boss often has several equally good plans.)' },
    { wait: 60, task: 'Simulated annealing for Berlin. Write the condition: a shorter tour is always accepted, a longer one with the chance e^(−Δ/T).', start: R`import math, random
import pandas as pd

p = pd.read_csv("berlin.csv")[["x", "y"]].values.tolist()
n = len(p)
d = [[round(math.dist(a, b)) for b in p] for a in p]

def anneal(steps, hot, cold, seed):
    r = random.Random(seed)
    tour = list(range(n)); r.shuffle(tour)
    now = best = sum(d[tour[i - 1]][tour[i]] for i in range(n))
    for step in range(steps):
        T = hot * (cold / hot) ** (step / steps)         # cools down slowly
        i, j = sorted((int(r.random() * n), int(r.random() * n)))
        if i == j or (i == 0 and j == n - 1): continue
        a, b, c, e = tour[i - 1], tour[i], tour[j], tour[(j + 1) % n]
        more = d[a][c] + d[b][e] - d[a][b] - d[c][e]     # turn the piece from i to j around
        if more <= 0 or                             :
            tour[i:j + 1] = tour[i:j + 1][::-1]
            now += more
            best = min(best, now)
    return best

for name, hot, cold in (("cold", 0.001, 0.001), ("cooled", 300, 5), ("hot", 300, 300)):
    print(f"{name:7}", [anneal(60_000, hot, cold, seed) for seed in range(1, 6)])
long = min(anneal(200_000, 300, 5, seed) for seed in range(1, 4))
print("more time, cooled:", long)`, check: R`
assert long < 7700, f"{long}. The chance is math.exp(-more / T). Compare it with r.random()"
assert anneal(20_000, 300, 300, 1) > 10000, "At T = 300, many bad steps must be accepted"`, hint: '<code>r.random() &lt; math.exp(-more / T)</code>', answer: R`import math, random
import pandas as pd

p = pd.read_csv("berlin.csv")[["x", "y"]].values.tolist()
n = len(p)
d = [[round(math.dist(a, b)) for b in p] for a in p]

def anneal(steps, hot, cold, seed):
    r = random.Random(seed)
    tour = list(range(n)); r.shuffle(tour)
    now = best = sum(d[tour[i - 1]][tour[i]] for i in range(n))
    for step in range(steps):
        T = hot * (cold / hot) ** (step / steps)         # cools down slowly
        i, j = sorted((int(r.random() * n), int(r.random() * n)))
        if i == j or (i == 0 and j == n - 1): continue
        a, b, c, e = tour[i - 1], tour[i], tour[j], tour[(j + 1) % n]
        more = d[a][c] + d[b][e] - d[a][b] - d[c][e]     # turn the piece from i to j around
        if more <= 0 or r.random() < math.exp(-more / T):
            tour[i:j + 1] = tour[i:j + 1][::-1]
            now += more
            best = min(best, now)
    return best

for name, hot, cold in (("cold", 0.001, 0.001), ("cooled", 300, 5), ("hot", 300, 300)):
    print(f"{name:7}", [anneal(60_000, hot, cold, seed) for seed in range(1, 6)])
long = min(anneal(200_000, 300, 5, seed) for seed in range(1, 4))
print("more time, cooled:", long)`, done: 'Look at the five numbers of each line, and not only at the best one. This is what you would get on five mornings.' }],
  drills: [
    /* Part 1: 0-4 */
    { s: 'The gap', make: r => { const f = r.int(200, 900) / 10, c = f * (1 + r.int(1, 40) / 100), C = Math.round(c * 10) / 10; return { q: `The best plan that you have costs ${fmt(C, 1)}. The floor is ${fmt(f, 1)}. How large is the gap, in percent of the plan?`, num: 100 * (1 - f / C), tol: .06, hint: '(ceiling − floor) / ceiling', steps: [`$\\frac{${plain(C, 1)} - ${plain(f, 1)}}{${plain(C, 1)}} = ${plain(100 * (1 - f / C), 2)}\\%$`] }; } },
    { s: 'One place decides', make: r => { const u = [0, 1, 2, 3].map(() => r.int(3, 12)), k = [0, 1, 2, 3].map(() => r.int(1, 12)), f = r.int(2, 12), g = u.map((x, i) => Math.max(0, x - k[i])); return { q: `Four customers pay ${u.join(', ')} to each place that serves them. For this place, serving them costs ${k.join(', ')}, and its rent is ${f}. It serves only customers who bring something. How large is its profit? (Negative: it stays closed.)`, num: sum(g) - f, tol: .01, hint: 'For each customer: price minus cost, but never below 0. Then subtract the rent.', steps: [`$${g.join(' + ')} - ${f} = ${plain(sum(g) - f)}$`] }; } },
    { s: 'The floor of two places', make: r => { const u = [0, 1, 2].map(() => r.int(4, 14)), P = [0, 1].map(() => [r.int(3, 12), [0, 1, 2].map(() => r.int(1, 12))]), w = P.map(([f, k]) => sum(k.map((x, i) => Math.max(0, u[i] - x))) - f), L = sum(u) - sum(w.map(x => Math.max(0, x))); return { q: `Three customers have the prices ${u.join(', ')}. Place A: rent ${P[0][0]}, freight ${P[0][1].join(', ')}. Place B: rent ${P[1][0]}, freight ${P[1][1].join(', ')}. Which floor do these prices give?`, num: L, tol: .01, hint: 'All prices together, minus the profits of the places that make a profit.', steps: [`Prices: ${sum(u)}`, `Profits: A ${fmt(w[0])}, B ${fmt(w[1])}`, `Floor: ${sum(u)}${w.map(x => x > 0 ? ' − ' + x : '').join('')} = ${fmt(L)}`] }; } },
    { s: 'A faster computer', make: r => { const k = r.int(2, 14), n = r.int(15, 90); return { q: `Each new customer doubles the work. Today you can plan ${n} customers in an hour. How many can you plan with a computer that is ${fmt(2 ** k)} times as fast?`, num: n + k, tol: .01, hint: `How often must you double 1 to get ${fmt(2 ** k)}?`, steps: [`$2^{${k}} = ${2 ** k}$`, `$${n} + ${k} = ${n + k}$`] }; } },
    { s: 'What can you still win?', make: r => { const c = r.int(20, 95) * 10, g = r.int(1, 30); return { q: `Your plan costs ${c} thousand a month. The solver reports a gap of ${g}% (of the plan). How much can you save per <b>year</b> at most with a better plan, in thousands?`, num: c * g / 100 * 12, tol: .5, hint: 'The gap is the most that you can win per month.', steps: [`$${c} \\cdot ${plain(g / 100, 2)} = ${plain(c * g / 100, 1)}$ a month`, `$\\cdot\\ 12 = ${plain(c * g / 100 * 12, 1)}$`] }; } },
    /* Part 2: 5-9 */
    { s: 'The next price', make: r => { const u = r.int(20, 120) / 10, t = r.int(1, 15) / 10, n = r.pick([0, 0, 1, 2, 3, 4]); return { q: `The price of a city is ${fmt(u, 1)}, and ${n ? n : 'no'} place${n === 1 ? '' : 's'} serve${n === 1 ? 's' : ''} it. The step is ${fmt(t, 1)}. What is the next price? (Never below 0.)`, num: Math.max(0, u + t * (1 - n)), tol: .01, hint: 'price + step · (1 − number of places)', steps: [`$${plain(u, 1)} + ${plain(t, 1)} \\cdot (1 - ${n}) = ${plain(u + t * (1 - n), 2)}$${u + t * (1 - n) < 0 ? ', so 0' : ''}`] }; } },
    { s: 'How large is the step?', make: r => { const f = r.int(300, 800) / 10, c = f + r.int(5, 200) / 10, th = r.pick([.25, .5, 1, 1.5, 2]), M = Array.from({ length: 5 }, () => r.int(-3, 1)); if (M.every(x => !x)) M[0] = 1; const q = sum(M.map(x => x * x)); return { q: `Floor now: ${fmt(f, 1)}. Ceiling: ${fmt(c, 1)}. The part θ is ${fmt(th, 2)}. The mistakes of five customers are ${M.map(x => fmt(x)).join(', ')}. How large is the step $t$?`, num: th * (c - f) / q, tol: .006 + .003 * th * (c - f) / q, hint: 'θ · (ceiling − floor) / sum of the squared mistakes', steps: [`Squares: ${M.map(x => x * x).join(' + ')} = ${q}`, `$${plain(th, 2)} \\cdot ${plain(c - f, 1)} / ${q} = ${plain(th * (c - f) / q, 3)}$`] }; } },
    { s: 'A floor from a tree', make: r => { const P = Array.from({ length: 5 }, () => r.int(-9, 12)), t = r.int(80, 300); return { q: `Five places have the prices ${P.map(x => fmt(x)).join(', ')}. With these prices, the cheapest tree with one extra road costs ${t}. Which floor for every tour does this give?`, num: t - 2 * sum(P), tol: .01, hint: 'Each tour pays each price twice. Subtract it.', steps: [`Sum of the prices: ${fmt(sum(P))}`, `$${t} - 2 \\cdot (${sum(P)}) = ${t - 2 * sum(P)}$`] }; } },
    { s: 'A gap that stays', make: r => { const Q = r.int(3, 9), n = r.int(2, 4), f = r.int(2, 20) * 5, D = Q * (n - 1) + r.int(1, Q - 1); return { q: `You need space for ${D} tons. Trucks carry ${Q} tons each and cost ${f} each. The best floor from a price per ton is ${D} · ${f} / ${Q}. How much more does the real best plan cost than this floor?`, num: n * f - D * f / Q, tol: .06, hint: 'In reality you need whole trucks.', steps: [`Trucks: ${D} / ${Q}, rounded up: ${n}. Cost ${n * f}`, `Floor: ${fmt(D * f / Q, 2)}`, `Difference: ${fmt(n * f - D * f / Q, 2)}`] }; } },
    { s: 'Too many roads', make: r => { const p = r.int(-30, 60), t = r.int(1, 40), g = r.pick([1, 1, 3, 4, 5, 2]); return { q: `In the tree for a tour, a place with the price ${fmt(p)} has ${g} road${g > 1 ? 's' : ''}. The step is ${t}. What is its next price? (It may be negative.)`, num: p + t * (g - 2), tol: .01, hint: 'price + step · (roads − 2)', steps: [`$${p} + ${t} \\cdot (${g} - 2) = ${p + t * (g - 2)}$`] }; } },
    /* Part 3: 10-14 */
    { s: 'A floor for the saw', make: r => { const W = r.pick([60, 80, 100, 120]), w = [0, 1, 2].map(() => r.int(12, 45)), q = [0, 1, 2].map(() => r.int(4, 40) * 5), t = sum(w.map((x, i) => x * q[i])); return { q: `Bars are ${W} dm long. You need ${q.map((n, i) => `${n} pieces of ${w[i]} dm`).join(', ')}. How many bars do you need at least, if you only look at the total length? (A whole number.)`, num: Math.ceil(t / W - 1e-9), tol: .01, hint: 'Total length / length of a bar, rounded up.', steps: [`Total ${fmt(t)} dm`, `$${t} / ${W} = ${plain(t / W, 2)}$, so ${Math.ceil(t / W - 1e-9)}`] }; } },
    { s: 'Scrap', make: r => { const w = [r.int(26, 38), r.int(17, 25), r.int(8, 15)], a = [r.int(0, 1), r.int(0, 2), r.int(1, 2)], W = sum(w.map((x, i) => x * a[i])) + r.int(0, 7), n = r.int(5, 90); return { q: `Bars are ${W} dm long. A pattern cuts ${a.map((k, i) => `${k} of ${w[i]} dm`).join(', ')}. You use it ${n} times. How many <b>meters</b> of scrap do you get?`, num: n * (W - sum(w.map((x, i) => x * a[i]))) / 10, tol: .02, hint: 'Scrap per bar, times the number of bars. 10 dm = 1 m.', steps: [`Per bar: ${W} − ${sum(w.map((x, i) => x * a[i]))} = ${W - sum(w.map((x, i) => x * a[i]))} dm`, `${fmt(n * (W - sum(w.map((x, i) => x * a[i]))) / 10, 1)} m`] }; } },
    { s: 'What is a pattern worth?', make: r => { const y = [0, 1, 2, 3].map(() => r.int(10, 50) / 100), a = [r.int(0, 2), r.int(0, 2), r.int(0, 2), r.int(0, 3)]; return { q: `A piece of each length is worth ${y.map(v => fmt(v, 2)).join(', ')} bars. A new pattern gives ${a.join(', ')} pieces and costs 1 bar. How large is its reduced cost, 1 − value? (Negative: take it.)`, num: 1 - sum(a.map((x, i) => x * y[i])), tol: .006, hint: 'First the value: pieces times prices.', steps: [`Value: $${a.map((x, i) => `${x} \\cdot ${plain(y[i], 2)}`).join(' + ')} = ${plain(sum(a.map((x, i) => x * y[i])), 2)}$`, `$1 - ${plain(sum(a.map((x, i) => x * y[i])), 2)} = ${plain(1 - sum(a.map((x, i) => x * y[i])), 2)}$`] }; } },
    { s: 'Stupid patterns', make: r => { const W = r.pick([60, 80, 100, 120]), w = [0, 1, 2].map(() => r.int(11, Math.floor(W / 2) + 4)), q = [0, 1, 2].map(() => r.int(4, 40) * 5), m = w.map(x => Math.floor(W / x)); return { q: `Bars are ${W} dm long. At the beginning, each bar is cut into only one length: ${w.join(', ')} dm. You need ${q.join(', ')} pieces. How many bars does the first linear program need? (Parts of bars are allowed.)`, num: sum(q.map((n, i) => n / m[i])), tol: .02, hint: 'How many pieces of one length fit into a bar?', steps: [`Per bar: ${m.join(', ')}`, `$${q.map((n, i) => `\\frac{${n}}{${m[i]}}`).join(' + ')} = ${plain(sum(q.map((n, i) => n / m[i])), 2)}$`] }; } },
    { s: 'The best pattern', make: r => { const W = r.pick([50, 60, 70, 80]), a = r.int(18, 34), b = r.int(9, 17), ya = r.int(25, 60) / 100, yb = r.int(10, 30) / 100, L = Array.from({ length: Math.floor(W / a) + 1 }, (_, i) => [i, Math.floor((W - i * a) / b)]), v = L.map(([i, j]) => i * ya + j * yb), m = v.indexOf(Math.max(...v)); return { q: `A bar of ${W} dm. A piece of ${a} dm is worth ${fmt(ya, 2)}, a piece of ${b} dm is worth ${fmt(yb, 2)}. How much is the best pattern worth?`, num: v[m], tol: .006, hint: `Try 0, 1, 2, … pieces of ${a} dm, and fill the rest with ${b} dm.`, steps: L.map(([i, j], n) => `${i} and ${j}: ${fmt(v[n], 2)}`).concat(`The best: ${fmt(v[m], 2)}`) }; } },
    /* Part 4: 15-18 */
    { s: 'Prove it with prices', make: r => { const y = [0, 1, 2, 3].map(() => r.int(2, 10) / 20), q = [0, 1, 2, 3].map(() => r.int(3, 30) * 5), t = sum(y.map((v, i) => v * q[i])); return { q: `No pattern is worth more than 1 with the prices ${y.map(v => fmt(v, 2)).join(', ')}. The orders are ${q.join(', ')}. How many <b>whole</b> bars do you need at least?`, num: Math.ceil(t - 1e-9), tol: .01, hint: 'All pieces together are worth so many bars. Round up.', steps: [`$${y.map((v, i) => `${plain(v, 2)} \\cdot ${q[i]}`).join(' + ')} = ${plain(t, 2)}$`, `So at least ${Math.ceil(t - 1e-9)}`] }; } },
    { s: 'Rounding up', make: r => { const x = Array.from({ length: r.int(3, 5) }, () => r.int(10, 400) / 10), s = sum(x), R = sum(x.map(v => Math.ceil(v - 1e-9))); return { q: `The best plan of the linear program uses its patterns ${x.map(v => fmt(v, 1)).join(', ')} times. You round up each number. How many bars more than the floor (the whole number above the sum) do you need?`, num: R - Math.ceil(s - 1e-9), tol: .01, hint: 'Round each number up and add. Compare it with the sum, rounded up once.', steps: [`Rounded: ${x.map(v => Math.ceil(v - 1e-9)).join(' + ')} = ${R}`, `Sum ${fmt(s, 1)}, so the floor is ${Math.ceil(s - 1e-9)}`, `Difference ${R - Math.ceil(s - 1e-9)}`] }; } },
    { s: 'May this trip join?', make: r => { const y = Array.from({ length: r.int(3, 5) }, () => r.int(8, 60)), k = sum(y) + r.int(-40, 30); return { q: `Columns are trips. The solver says that serving each of the customers on a new trip is worth ${y.join(', ')} km. The trip is ${k} km long. How large is its reduced cost? (Negative: it helps.)`, num: k - sum(y), tol: .01, hint: 'Its cost minus the worth of all its customers.', steps: [`$${k} - ${sum(y)} = ${k - sum(y)}$`] }; } },
    { s: 'Is it worth it?', make: r => { const a = r.int(80, 400), s = r.int(3, 14), p = r.int(8, 60), d = r.int(180, 300); return { q: `A saw uses ${a} bars a day. A better plan saves ${s}%. A bar costs ${p} dollars, and the scrap is worth nothing. How many thousand dollars does it save in ${d} working days?`, num: a * s / 100 * p * d / 1000, tol: .06 + .003 * a * s / 100 * p * d / 1000, hint: 'Bars per day · share · price · days.', steps: [`${fmt(a * s / 100, 2)} bars a day`, `$${plain(a * s / 100, 2)} \\cdot ${p} \\cdot ${d} = ${plain(a * s / 100 * p * d)}$`, `${fmt(a * s / 100 * p * d / 1000, 1)} thousand`] }; } },
    /* Part 5: 19-22 */
    { s: 'What could a place save?', make: r => { const u = [0, 1, 2, 3].map(() => r.int(2, 14)), k = [0, 1, 2, 3].map(() => r.int(1, 14)), g = u.map((x, i) => Math.max(0, x - k[i])); return { q: `In the plan of the boss, four customers pay ${u.join(', ')} for freight. From place A they would pay ${k.join(', ')}. Which number stands in front of $y_A$ in the letter: how much can A save at most?`, num: sum(g), tol: .01, hint: 'Only customers who are cheaper from A count.', steps: [`$${g.join(' + ')} = ${sum(g)}$`] }; } },
    { s: 'What does the boss believe?', make: r => { const L = [0, 1].map(() => { const F = r.int(20, 40); return [F, r.int(2, 14), r.int(2, 14)]; }), f = [r.int(4, 12), r.int(4, 12)], v = L.map(([F, a, b]) => F - a - b), t = Math.max(0, ...v); return { q: `The boss has two letters: freight is at least ${L[0][0]} − ${L[0][1]}A − ${L[0][2]}B, and at least ${L[1][0]} − ${L[1][1]}A − ${L[1][2]}B. The rents are ${f[0]} for A and ${f[1]} for B. What does he believe that the plan "open A and B" costs?`, num: f[0] + f[1] + t, tol: .01, hint: 'Both letters are true, so the larger one counts. Then add the rents.', steps: [`Letters: ${v.join(' and ')}, so freight ≥ ${t}`, `$${f[0]} + ${f[1]} + ${t} = ${f[0] + f[1] + t}$`] }; } },
    { s: 'Two numbers that meet', make: r => { const n = 4, F = [], C = []; let f = r.int(5, 20), best = 1e9; for (let i = 0; i < n; i++) { F.push(f); C.push(r.int(60, 140)); f += r.int(3, 14); } best = Math.min(...C); return { q: `In four rounds, the boss believed ${F.join(', ')}. The true costs of his plans were ${C.join(', ')}. How large is the gap now, in percent of the best plan?`, num: 100 * (1 - F[n - 1] / best), tol: .1, hint: 'The last belief is the best floor. The cheapest plan so far is the ceiling.', steps: [`Floor ${F[n - 1]}, ceiling ${best}`, `$1 - ${F[n - 1]} / ${best} = ${plain(100 * (1 - F[n - 1] / best), 1)}\\%$`] }; } },
    { s: 'How many plans are there?', make: r => { const n = r.int(4, 22), t = r.int(3, 14); return { q: `There are ${n} places. Each one can be open or closed, but at least one must be open. The boss found the best plan after testing ${t} plans. How many plans did he <b>not</b> test?`, num: 2 ** n - 1 - t, tol: .5, hint: '2 · 2 · 2 · …, minus the plan with nothing.', steps: [`$2^{${n}} - 1 = ${2 ** n - 1}$`, `Not tested: ${fmt(2 ** n - 1 - t)}`] }; } },
    /* Part 6: 23-27 */
    { s: 'A bad step', make: r => { const T = r.int(2, 60) * 5, d = r.int(1, 60) * 5, p = 100 * Math.exp(-d / T); return { q: `The temperature is ${T}. A step makes the tour ${d} longer. With which chance is it accepted, in percent?`, num: p, tol: .1, hint: '$e^{-\\Delta / T}$', steps: [`$e^{-${d}/${T}} = e^{-${plain(d / T, 3)}} = ${plain(p, 2)}\\%$`] }; } },
    { s: 'Choose the temperature', make: r => { const d = r.int(1, 60) * 10, p = r.pick([1, 2, 5, 10, 20, 25, 30, 40, 50, 60, 80]); return { q: `At the beginning, a step that costs ${d} more should be accepted in ${p}% of the cases. Which temperature do you need?`, num: -d / Math.log(p / 100), tol: .003 * -d / Math.log(p / 100) + .05, hint: '$e^{-\\Delta/T} = p$ gives $T = -\\Delta / \\ln p$.', steps: [`$\\ln ${plain(p / 100, 2)} = ${plain(Math.log(p / 100), 4)}$`, `$T = ${d} / ${plain(-Math.log(p / 100), 4)} = ${plain(-d / Math.log(p / 100), 1)}$`] }; } },
    { s: 'Cooling', make: r => { const h = r.pick([50, 100, 200, 300, 500, 1000]), c = r.pick([1, 2, 5, 10]), f = r.pick([.1, .2, .25, .5, .6, .75, .8, .9]); return { q: `The temperature goes from ${fmt(h)} to ${c} and falls by the same factor in each step. How warm is it after ${fmt(100 * f)}% of the steps?`, num: h * (c / h) ** f, tol: .01 * h * (c / h) ** f + .02, hint: '$T = \\text{hot} \\cdot \\left(\\frac{\\text{cold}}{\\text{hot}}\\right)^{\\text{share}}$', steps: [`$${h} \\cdot \\left(\\frac{${c}}{${h}}\\right)^{${plain(f, 2)}} = ${plain(h * (c / h) ** f, 2)}$`] }; } },
    { s: 'Where does he go back?', make: r => { const P = [0, 1, 2].map(() => { const a = r.int(8, 40), b = r.int(8, 40); return [a, b, r.int(Math.abs(a - b) + 1, a + b - 1)]; }), v = P.map(([a, b, c]) => a + b - c); return { q: `A customer goes back into the plan. There are three gaps. Way from the stop before, way to the stop after, and the direct way between the two: ${P.map(p => p.join(', ')).join(' | ')}. How many more kilometers does the cheapest gap cost?`, num: Math.min(...v), tol: .01, hint: 'Two new ways, minus the old one.', steps: [`${P.map(([a, b, c]) => `${a} + ${b} − ${c} = ${a + b - c}`).join(', ')}`, `The smallest: ${Math.min(...v)}`] }; } },
    { s: 'At least once', make: r => { const p = r.int(1, 14) * 5, n = r.int(2, 9); return { q: `One run finds the best plan with the chance ${p}%. You make ${n} independent runs and take the best. With which chance do you have the best plan, in percent?`, num: 100 * (1 - (1 - p / 100) ** n), tol: .1, hint: '1 minus the chance that all runs fail.', steps: [`$1 - ${plain(1 - p / 100, 2)}^{${n}} = ${plain(100 * (1 - (1 - p / 100) ** n), 2)}\\%$`] }; } },
    /* Part 7: 28-31 */
    { s: 'How many runs?', make: r => { const p = r.int(1, 16) * 5, g = r.pick([90, 95, 99]), n = Math.ceil(Math.log(1 - g / 100) / Math.log(1 - p / 100) - 1e-9); return { q: `One run finds the best plan with the chance ${p}%. How many runs do you need, so that you find it with a chance of at least ${g}%?`, num: n, tol: .01, hint: `$${plain(1 - p / 100, 2)}^n \\le ${plain(1 - g / 100, 2)}$. Take logarithms and round up.`, steps: [`$n \\ge \\ln ${plain(1 - g / 100, 2)} / \\ln ${plain(1 - p / 100, 2)} = ${plain(Math.log(1 - g / 100) / Math.log(1 - p / 100), 2)}$`, `So ${n}`] }; } },
    { s: 'Better than what?', make: r => { const f = r.int(300, 900), b = Math.round(f * (1 + r.int(2, 12) / 100)), a = b + r.int(5, 80); return { q: `The old method gives ${a} km, the new one ${b} km. A floor says that nobody can go below ${f} km. Which share of the possible improvement (from the old plan to the floor) does the new method reach, in percent?`, num: 100 * (a - b) / (a - f), tol: .1, hint: 'What was won, divided by what can be won at most.', steps: [`$\\frac{${a} - ${b}}{${a} - ${f}} = \\frac{${a - b}}{${a - f}} = ${plain(100 * (a - b) / (a - f), 1)}\\%$`] }; } },
    { s: 'Rounds before breakfast', make: r => { const u = r.int(5, 90) * 10, m = r.int(1, 15), n = r.pick([4, 5, 8, 10, 20]); return { q: `One round takes ${u} microseconds. You have ${m} minute${m > 1 ? 's' : ''}, and you want ${n} independent runs one after the other. How many thousand rounds can each run make?`, num: m * 60e6 / u / n / 1000, tol: .06 + .003 * m * 60e6 / u / n / 1000, hint: '1 second = 1,000,000 microseconds.', steps: [`All rounds: ${fmt(m * 60e6 / u)}`, `Per run: ${fmt(m * 60e6 / u / n / 1000, 1)} thousand`] }; } },
    { s: 'Sign or not?', make: r => { const k = r.int(5, 90) * 100, s = r.int(1, 12) / 2, c = r.int(8, 30) / 10, d = r.int(250, 310), p = r.int(5, 90); return { q: `A fleet drives ${fmt(k)} km a day on ${d} days a year. A kilometer costs ${fmt(c, 1)} dollars. A program costs ${p} thousand dollars a year and is ${fmt(s, 1)}% better than a free one. How many thousand dollars do you win per year? (Negative: you lose.)`, num: k * d * c * s / 100 / 1000 - p, tol: .1 + .002 * k * d * c * s / 1e5, hint: 'Compare with the free program, and not with your plans of today.', steps: [`Kilometers saved: ${fmt(k * d * s / 100)}`, `Worth ${fmt(k * d * c * s / 1e5, 1)} thousand`, `Minus ${p}: ${fmt(k * d * c * s / 1e5 - p, 1)}`] }; } }],
  quiz: [
    { q: 'What is a relaxation?', opts: [['An easier problem with fewer rules, and its answer is a floor', 'More freedom can only make it cheaper.'], ['A plan that is almost good enough', 'This is a ceiling.'], ['A break for the solver', 'It works harder, but on something easier.']] },
    { q: 'Your plan costs 250, the floor is 240. How large is the gap in percent of the plan?', num: 4, tol: .05, hint: '(250 − 240) / 250', why: '10 / 250 = 4%' },
    { q: 'In Lagrangian relaxation, two places want to serve the same customer. What do you do with his price?', opts: [['Lower it', 'He pays too much, so too many want him.'], ['Raise it', 'Then even more places come.'], ['Set it to zero', 'Then nobody comes. Move it by a small step.']] },
    { q: 'Three customers pay 9, 6 and 7. The only place makes a profit of 4. Which floor do these prices give?', num: 18, tol: .01, hint: 'Prices minus profits', why: '22 − 4 = 18' },
    { q: 'When has a tree with prices proved the best tour?', opts: [['When each place has exactly two roads', 'Then the cheapest tree is a tour, and nothing can be shorter.'], ['When all prices are zero', 'This is only the beginning.'], ['When the floor falls', 'The floor of one round can fall. Only the best one counts.']] },
    { q: 'What does the knapsack do in the cutting problem?', opts: [['It finds the most valuable pattern for the prices of today', 'Without writing down all the others.'], ['It puts bars onto a truck', 'It fills one bar with pieces.'], ['It rounds the numbers', 'Whole numbers come at the end.']] },
    { q: 'The prices are 0.5 and 0.3. A new pattern gives one piece of the first kind and two of the second. How much is it worth?', num: 1.1, tol: .001, hint: '0.5 + 2 · 0.3', why: 'More than 1 bar: take it.' },
    { q: 'Too many rules, or too many variables. How are the two ideas related?', opts: [['They are twins: rules of one problem are variables of its dual', 'So you add rules that are broken, or columns that are useful.'], ['Not at all', 'Think of duality (R3).'], ['Both delete what is large', 'Both begin small and add only what is needed.']] },
    { q: 'What makes a good letter to the boss?', opts: [['It is true for every plan, and exact for his plan', 'So it excludes his plan if there is a better one.'], ['It contains the bill of his plan', 'The bill alone excludes only this one plan.'], ['It tells him what to open', 'The boss decides. The letter only says what it costs.']] },
    { q: 'At a temperature of 50, how often is a step accepted that costs 100 more, in percent?', num: 13.5, tol: .1, hint: '$e^{-2}$', why: 'e^(−100/50) = 0.135' },
    { q: 'Why do large steps (break and repair) help for full trucks?', opts: [['With small steps there is no room for anybody', 'First you make room, then you fill it in another way.'], ['Large steps are always better', 'If you break everything, you begin at zero each time.'], ['They need no computer', 'They need many rounds.']] },
    { q: 'What can a search like annealing not give you?', opts: [['A proof how good the plan is', 'For this, you need a floor from another method.'], ['A good plan', 'This is what it is good at.'], ['A plan in one minute', 'It gives you the best one that it has seen at any time.']] },
    { q: 'You want to compare two methods with random numbers. What is the least that you need?', opts: [['Many runs of both, with the same time, on problems that were not used for tuning', 'Then compare averages and worst results.'], ['The best run of each', 'The best run of a poor method can be lucky.'], ['The opinion of the seller', 'Ask him for the test.']] }],
  handoff: ['p4', 'You can now attack a problem that is too large for one model. Project 4 is such a problem. A company wants a new network for Vietnam: where are the warehouses, how much stock lies in them, and which trucks leave in the morning? No single model can answer this. You will divide it, solve the pieces with the tools of this stage, and defend the result.'],
  figs: {
    learn(b) { figure(b, 'Floor and ceiling meet', 'The prices of 25 cities learn. Billion VND a month.'); const L = LEARN(); let k = 0; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 300, w => { const F = frame(w, 300, [1, 19, [1, 5, 10, 15, 19], 'round'], [0, 90, [0, 20, 40, 60, 80], 'billion a month'], 38), P = (f, c, d) => `<path d="M${L.slice(0, k + 1).map(l => F.X(l.it) + ' ' + F.Y(l[f])).join('L')}" fill="none" stroke="var(--${c})" stroke-width="3"/>` + L.slice(0, k + 1).map(l => `<circle cx="${F.X(l.it)}" cy="${F.Y(l[f])}" r="${l.it === k + 1 ? 7 : 3.5}" fill="var(--${c})"/>`).join(''); return F.grid + `<path d="M${F.X(1)} ${F.Y(56.33)}H${F.X(19)}" stroke="var(--ink)" stroke-dasharray="3 4"/>` + P('ub', 'hot') + P('best', 'teal'); }, 'Two lines that meet at 56.33', true), go = () => { draw(); const l = L[k]; say.innerHTML = `Round ${l.it}: ${l.S.length} places want to open: ${l.S.join(', ')}. Floor <b>${fmt(l.best, 2)}</b>, best real plan <b>${fmt(l.ub, 2)}</b>, gap ${pc(1 - l.best / l.ub, 1)}.${k === L.length - 1 ? ' <b>Proved.</b>' : ''}`; }; b.append(legend([['Best real plan so far', 'var(--hot)'], ['Best floor so far', 'var(--teal)']]), say); controls(b, range('Rounds', { min: 1, max: L.length, value: 1 }, v => { k = v - 1; go(); })); go(); },
    tree(b) { figure(b, 'From a tree to a tour', 'Berlin. Large red points: more than two roads. Small blue points: only one.'); const L = TREES(); let k = 0; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 400, w => { const z = Math.min((w - 24) / 1750, .47), x0 = (w - 1750 * z) / 2, y = 380 / 1200, X = i => x0 + Berlin[i][0] * z, Y = i => 392 - Berlin[i][1] * y, t = L[k]; return t.E.map(([i, j]) => `<path d="M${X(i).toFixed(1)} ${Y(i).toFixed(1)}L${X(j).toFixed(1)} ${Y(j).toFixed(1)}" stroke="var(--teal)" stroke-width="2.500"/>`).join('') + Berlin.map((_, i) => { const d = t.deg[i]; return `<circle cx="${X(i).toFixed(1)}" cy="${Y(i).toFixed(1)}" r="${d > 2 ? 4 + 1.6 * (d - 2) : d < 2 ? 4.5 : 3}" fill="var(--${d > 2 ? 'hot' : d < 2 ? 'blue' : 'ink'})"/>`; }).join(''); }, '52 places joined by a tree that slowly becomes a closed tour', true), go = () => { draw(); const t = L[k]; say.innerHTML = `Round ${t.k}: floor <b>${fmt(t.f)}</b>, best so far ${fmt(t.best)}. ${t.bad ? `${t.bad} of 52 places do not have exactly two roads.` : '<b>Each place has two roads. The tree is a tour of 7,542, and nothing can be shorter.</b>'}`; }; b.append(say); controls(b, range('Rounds', { min: 1, max: L.length, value: 1 }, v => { k = v - 1; go(); })); go(); },
    saw(b) { figure(b, 'Your turn at the saw', 'Build a way to cut a bar, and cut as many as you like. Can you do it with fewer than 90 bars?'); const C = ['teal', 'navy', 'blue', 'hot']; let a = [0, 0, 0, 0], got = [0, 0, 0, 0], n = 0; const say = el('<p class="say" role="status"></p>'), host = el('<div></div>'), done = () => got.every((x, i) => x >= BAR.q[i]), go = () => { const u = used(a), left = 60 - u; host.innerHTML = `<div style="display:flex;height:46px;border-radius:9px;overflow:hidden;background:var(--line);margin:8px 0 14px">${a.flatMap((x, i) => Array.from({ length: x }, () => `<i style="width:${BAR.w[i] / .6}%;background:var(--${C[i]});border-right:2px solid var(--mist);display:grid;place-items:center;font-style:normal;font-weight:650;color:var(--bg)">${fmt(BAR.w[i] / 10, 1)}</i>`)).join('')}</div>` + BAR.w.map((x, i) => `<div style="display:grid;grid-template-columns:58px 1fr 66px;gap:10px;align-items:center;margin:7px 0"><span>${fmt(x / 10, 1)} m</span><div style="height:12px;border-radius:6px;background:var(--line);overflow:hidden"><i style="display:block;height:100%;width:${Math.min(100, got[i] / BAR.q[i] * 100)}%;background:var(--${C[i]})"></i></div><b>${got[i]}/${BAR.q[i]}</b></div>`).join(''); say.innerHTML = done() ? `<b>Finished with ${n} bars.</b> The worker needs 90. The best plan of the world needs 81.${n <= 81 ? ' You found it!' : n < 90 ? ' You are better than the worker.' : ''}` : `This bar: ${u ? `${fmt(u / 10, 1)} m used, <b>${fmt(left / 10, 1)} m scrap</b>.` : 'empty.'} Cut so far: ${n} bars.`; }, bt = (t, f, c) => { const x = el(`<button type="button" class="go">${t}</button>`); if (c) x.style.background = `var(--${c})`; x.onclick = () => { f(); go(); }; return x; }, cut = m => () => { if (!used(a)) return; for (let i = 0; i < m && !done(); i++) { n++; a.forEach((x, j) => { got[j] += x; }); } }; b.append(host, say); controls(b, ...BAR.w.map((x, i) => bt('+ ' + fmt(x / 10, 1) + ' m', () => { if (used(a) + x <= 60) a[i]++; }, C[i])), bt('Empty the bar', () => { a = [0, 0, 0, 0]; }, 'ink')); controls(b, bt('Cut 1', cut(1)), bt('Cut 10', cut(10)), bt('Start again', () => { a = [0, 0, 0, 0]; got = [0, 0, 0, 0]; n = 0; }, 'ink')); go(); },
    talk(b) { figure(b, 'The master and the knapsack', 'Above: the patterns so far. Below: what a piece is worth, and the next pattern.'); let k = 0; const C = ['teal', 'navy', 'blue', 'hot'], NM = ['2.5 m', '2.2 m', '1.7 m', '1.3 m'], say = el('<p class="say" role="status"></p>'), host = el('<div></div>'), bar = (a, nw) => `<div style="display:flex;height:22px;border-radius:6px;overflow:hidden;background:var(--line);margin:5px 0;${nw ? 'outline:3px solid var(--hot);outline-offset:2px' : ''}">${a.flatMap((x, i) => Array.from({ length: x }, () => `<i style="width:${BAR.w[i] / .6}%;background:var(--${C[i]});border-right:2px solid var(--mist)"></i>`)).join('')}</div>`, go = () => { const [v, y, nw, val] = ROUNDS[k]; host.innerHTML = COLS.slice(0, 4 + k).map(a => bar(a)).join('') + `<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:16px 0 14px">${NM.map((n, i) => `<div style="border-top:4px solid var(--${C[i]});padding-top:5px"><small>${n}</small><br><b>${fmt(y[i], 3)}</b></div>`).join('')}</div>` + (nw === null ? '' : bar(COLS[nw], 1)); say.innerHTML = `The master needs <b>${fmt(v, 2)} bars</b>. ${nw === null ? 'The best pattern in the world is worth 1.000. <b>Nobody can improve this plan.</b>' : `The knapsack found (${COLS[nw].join(', ')}): worth ${COLS[nw].map((x, i) => x ? `${x > 1 ? x + ' · ' : ''}${String(+y[i].toFixed(4))}` : '').filter(Boolean).join(' + ')} = <b>${fmt(val, 3)}</b>. More than one bar, so it joins.`}`; }; b.append(host, say); controls(b, range('Rounds', { min: 1, max: 5, value: 1 }, v => { k = v - 1; go(); })); go(); },
    letters(b) { figure(b, 'One letter or 25', 'What the boss believes, and the best real plan. Billion VND a month.'); let m = 'many'; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 300, w => { const D = BOSS[m], F = frame(w, 300, [1, 12, [1, 2, 4, 6, 8, 10, 12], 'round'], [0, 120, [0, 20, 40, 60, 80, 100, 120], 'billion a month'], 40), Q = (i, c) => { const P = D.map((d, j) => [j + 1, d[i]]).filter(p => p[1] <= 120); return `<path d="M${P.map(p => F.X(p[0]) + ' ' + F.Y(p[1])).join('L')}" fill="none" stroke="var(--${c})" stroke-width="3"/>` + P.map(p => `<circle cx="${F.X(p[0])}" cy="${F.Y(p[1])}" r="5" fill="var(--${c})"/>`).join(''); }; return F.grid + `<path d="M${F.X(1)} ${F.Y(56.33)}H${F.X(12)}" stroke="var(--ink)" stroke-dasharray="3 4"/>` + Q(1, 'hot') + Q(0, 'teal'); }, 'The belief of the boss rises towards the true cost', true), go = () => { draw(); say.innerHTML = m === 'many' ? 'Each city writes its own letter. After <b>6 rounds</b> the boss believes 56.33, and his plan costs 56.33.' : 'All cities write one letter together. After 12 rounds he believes 50.7, and his best plan costs 61.0. He will need <b>45 rounds</b>.'; }; b.append(legend([['Best real plan so far', 'var(--hot)'], ['What the boss believes', 'var(--teal)']]), say); controls(b, seg('Letters per round', [['many', '25, one per city'], ['one', '1 for all']], m, v => { m = v; go(); })); go(); },
    heat(b) { figure(b, 'Twenty mornings', 'Each point is the result of one run for Berlin. The best tour is 7,542.'); let h = 300, n = 100000, D = [], C = []; const say = el('<p class="say" role="status"></p>'), calc = () => { D = []; for (let s = 1; s <= 20; s++) { const x = cool(n, Math.max(h, .001), h > 5 ? 5 : Math.max(h, .001), s); D.push(x.best); if (s === 1) C = x.C; } D.sort((a, b) => a - b); }; calc(); const d1 = plot(b, 210, w => { const F = frame(w, 210, [0, 100, [0, 50, 100], '% of the steps'], [0, 32000, [0, 10000, 20000, 30000], 'length of the first run'], 52); return F.grid + `<path d="M${C.map((v, i) => F.X(i / (C.length - 1) * 100).toFixed(1) + ' ' + F.Y(Math.min(32000, v)).toFixed(1)).join('L')}" fill="none" stroke="var(--teal)" stroke-width="2"/>`; }, 'The length of the tour during one run', true), d2 = plot(b, 150, w => { const F = frame(w, 150, [7500, 9000, [7500, 8000, 8500, 9000], 'km', v => fmt(v)], [0, 6, [], ''], 22), seen = {}; return F.grid + `<path d="M${F.X(7542)} 20V${F.Y(0)}" stroke="var(--hot)" stroke-dasharray="4 4" stroke-width="2"/>` + D.map(v => { const x = Math.min(9000, v), q = Math.round(F.X(x) / 9); seen[q] = (seen[q] || 0) + 1; return `<circle cx="${F.X(x)}" cy="${F.Y(0) - 7 - Math.min(9, seen[q] - 1) * 8}" r="5" fill="var(--${v === 7542 ? 'hot' : 'navy'})" opacity=".85"/>`; }).join(''); }, 'The results of twenty runs on a line', true), go = () => { calc(); d1(); d2(); say.innerHTML = `Start at ${h ? 'T = ' + h : 'zero: only better steps'}, ${fmt(n)} steps: average <b>${fmt(sum(D) / 20)}</b>, worst ${fmt(D[19])}. <b>${D.filter(v => v === 7542).length} of 20</b> runs find the best tour.${D[19] > 9000 ? ' (Points at the right edge are longer than 9,000.)' : ''}`; }; b.append(say); controls(b, seg('Temperature at the beginning', [['0', 'Cold'], ['30', '30'], ['300', '300'], ['1000', '1,000']], '300', v => { h = +v; go(); }), seg('Steps', [['10000', '10,000'], ['100000', '100,000'], ['200000', '200,000']], '100000', v => { n = +v; go(); })); go(); },
    shake(b) { figure(b, 'Break and repair', 'Five trucks and 31 customers. The savings rule gives 842 km, the best plan 784.'); let mode = 'c', seed = 1, S = shaker(1); const N = 5000, say = el('<p class="say" role="status"></p>'), K = ['teal', 'blue', 'navy', 'hot', 'soft'], TMP = { c: () => 30 * (5 / 30) ** (S.k / N), b: () => 1e-9, a: () => 1e6 }, map = plot(b, 360, w => { const z = Math.min((w - 24) / 100, 5.4), x0 = (w - 100 * z) / 2, X = i => x0 + Towns[i][0] * z, Y = i => 350 - Towns[i][1] * 3.4; return S.plan.map((r, i) => `<path d="M${[0, ...r, 0].map(c => X(c) + ' ' + Y(c)).join('L')}" fill="none" stroke="var(--${K[i % 5]})" stroke-width="3" stroke-linejoin="round"/>`).join('') + Towns.map((t, i) => i ? `<circle cx="${X(i)}" cy="${Y(i)}" r="${2 + root(t[2]) * .9}" fill="var(--ink)"/>` : `<rect x="${X(0) - 8}" y="${Y(0) - 8}" width="16" height="16" rx="4" fill="var(--hot)"/>`).join(''); }, 'The best plan so far on a map', true), line = plot(b, 190, w => { const F = frame(w, 190, [0, 100, [0, 50, 100], '% of 5,000 rounds'], [780, 980, [800, 850, 900, 950], 'km now'], 40), C = S.C; return F.grid + `<path d="M${F.X(0)} ${F.Y(784)}H${F.X(100)}" stroke="var(--hot)" stroke-dasharray="4 4" stroke-width="2"/><path d="M${C.map((v, i) => F.X(i).toFixed(1) + ' ' + F.Y(Math.min(980, v)).toFixed(1)).join('L')}" fill="none" stroke="var(--teal)" stroke-width="2.200"/>`; }, 'The length of the current plan during the search', true), go = () => { map(); line(); say.innerHTML = `Seed ${seed}, ${fmt(S.k)} rounds: now ${fmt(S.v)} km, best plan <b>${fmt(S.best)} km</b>.${S.best === 784 ? ' <b>This is the best plan of the world.</b>' : S.k === N ? ' Finished. Try another run.' : ''}`; }, run = m => { for (let i = 0; i < m && S.k < N; i++) S.go(50, TMP[mode]); go(); }, bt = (t, f, c) => { const x = el(`<button type="button" class="go">${t}</button>`); if (c) x.style.background = `var(--${c})`; x.onclick = f; return x; }; b.append(say); controls(b, seg('Accept', [['c', 'Cooled'], ['b', 'Only better'], ['a', 'Everything']], mode, v => { mode = v; S = shaker(seed); go(); })); controls(b, bt('250 rounds', () => run(5)), bt('All 5,000 rounds', () => run(100)), bt('Another run', () => { seed++; S = shaker(seed); go(); }, 'ink')); go(); } } }; }
