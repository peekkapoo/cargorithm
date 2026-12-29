/* R7: routing. Test problems in data/r7-tours.js. Small examples are invented. */
{ const R = String.raw, { sum } = Stat, IMP = 'import numpy as np\nimport pandas as pd\n', root = Math.sqrt,
  plain = (x, d = 0) => fmt(x, d).replace(/,/g, '').replace('−', '-'), pc = (x, d = 0) => fmt(x * 100, d) + '%',
  tab = (h, rows) => `<div class="scroll"><table><thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,
  code = s => `<pre class="ex"><code>${s}</code></pre>`,
  /* distances: whole numbers, as in the test collections (whole = 1), or exact */
  table = (P, whole = 1) => P.map(a => P.map(b => { const d = Math.hypot(a[0] - b[0], a[1] - b[1]); return whole ? Math.floor(d + .5) : d; })),
  long = (t, D) => sum(t.map((x, i) => D[t[(i || t.length) - 1]][x])),
  nearest = (s, D) => { const t = [s], left = new Set(D.map((_, i) => i)); left.delete(s); while (left.size) { const a = t.at(-1); let b = -1; left.forEach(j => { if (b < 0 || D[a][j] < D[a][b]) b = j; }); t.push(b); left.delete(b); } return t; },
  /* the best single exchange of two roads: [gain, i, j] */
  flip = (t, D) => { const n = t.length; let b = [1e-9]; for (let i = 0; i < n - 1; i++) for (let j = i + 2; j < (i ? n : n - 1); j++) { const g = D[t[i]][t[i + 1]] + D[t[j]][t[(j + 1) % n]] - D[t[i]][t[j]] - D[t[i + 1]][t[(j + 1) % n]]; if (g > b[0]) b = [g, i, j]; } return b.length > 1 ? b : null; },
  turn = (t, i, j) => [...t.slice(0, i + 1), ...t.slice(i + 1, j + 1).reverse(), ...t.slice(j + 1)],
  /* the best move of 1 to 3 neighbors to another place */
  shift = (t, D) => { const n = t.length; let b = [1e-9]; for (let k = 1; k < 4; k++) for (let i = 0; i < n; i++) { const S = Array.from({ length: k }, (_, q) => t[(i + q) % n]), rest = t.filter(x => !S.includes(x)), a = t[(i || n) - 1], c = t[(i + k) % n], rem = D[a][S[0]] + D[S.at(-1)][c] - D[a][c]; for (let p = 0; p < rest.length; p++) { const u = rest[(p || rest.length) - 1], v = rest[p]; [S, S.slice().reverse()].forEach(q => { const g = rem - (D[u][q[0]] + D[q.at(-1)][v] - D[u][v]); if (g > b[0]) b = [g, [...rest.slice(0, p), ...q, ...rest.slice(p)]]; }); } } return b.length > 1 ? b : null; },
  polish = (t, D) => { for (;;) { const f = flip(t, D); if (f) { t = turn(t, f[1], f[2]); continue; } const s = shift(t, D); if (!s) return t; t = s[1]; } },
  shortest = (D, k = 8) => { let b = null; for (let s = 0; s < Math.min(k, D.length); s++) { const t = polish(nearest(s, D), D); if (!b || long(t, D) < long(b, D) - 1e-9) b = t; } return b; },
  BD = table(Berlin), TD = table(Towns),
  /* routes without the depot 0 */
  trip = (r, D) => D[0][r[0]] + sum(r.slice(1).map((x, i) => D[r[i]][x])) + D[r.at(-1)][0],
  /* savings of Clarke and Wright: returns the routes after each merge */
  savings = (D, q, cap) => { const n = D.length, S = [], out = []; for (let i = 1; i < n; i++) for (let j = i + 1; j < n; j++) S.push([D[0][i] + D[0][j] - D[i][j], i, j]); S.sort((a, b) => b[0] - a[0] || a[1] - b[1] || a[2] - b[2]); let T = Array.from({ length: n - 1 }, (_, i) => [i + 1]); out.push([T, null]); S.forEach(([s, i, j]) => { let a = T.find(r => r.includes(i)), b = T.find(r => r.includes(j)); if (a === b || s <= 0 || sum([...a, ...b].map(x => q[x])) > cap || ![a[0], a.at(-1)].includes(i) || ![b[0], b.at(-1)].includes(j)) return; const rest = T.filter(r => r !== a && r !== b); if (a.at(-1) !== i) a = a.slice().reverse(); if (b[0] !== j) b = b.slice().reverse(); T = [...rest, [...a, ...b]]; out.push([T, [s, i, j]]); }); return out; },
  SAVE = savings(TD, Towns.map(t => t[2]), 100), fleet = T => sum(T.map(r => trip(r, TD))),
  orders = a => a.length < 2 ? [a] : a.flatMap((x, i) => orders([...a.slice(0, i), ...a.slice(i + 1)]).map(o => [x, ...o])),
  /* one morning: [name, x, y, opens, closes], minutes after 8:00. One unit = one minute of driving. 10 minutes at each door */
  MORNING = [['Depot', 30, 24, 0, 240], ['Bakery', 12, 10, 0, 45], ['School', 52, 34, 60, 100], ['Hospital', 20, 40, 30, 170], ['Office', 48, 8, 0, 150], ['Café', 34, 46, 120, 200]], MD = MORNING.map(a => MORNING.map(b => Math.round(Math.hypot(a[1] - b[1], a[2] - b[2])))),
  /* follow an order: for each stop [stop, arrival, start, late] */
  clock = (r, D = MD, W = MORNING.map(m => [m[3], m[4]]), serve = 10) => { let t = 0, p = 0; const o = r.map(i => { const a = t + D[p][i], s = Math.max(a, W[i][0]), l = Math.max(0, s - W[i][1]); t = s + serve; p = i; return [i, a, s, l]; }); return { o, back: t + D[p][0], late: sum(o.map(x => x[3])), wait: sum(o.map(x => x[2] - x[1])), drive: trip(r, D) }; },
  ALLM = orders([1, 2, 3, 4, 5]).map(r => [r, clock(r)]), SHORTM = ALLM.reduce((a, b) => b[1].drive < a[1].drive ? b : a), GOODM = ALLM.filter(x => !x[1].late).reduce((a, b) => b[1].drive < a[1].drive || b[1].drive === a[1].drive && b[1].back < a[1].back ? b : a),
  hour = t => { const m = Math.round(t); return `${8 + Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; },
  /* km per parcel: area A (km2), N parcels a day, C per truck, r km to the area, w time windows a day */
  perParcel = (N, A = 400, C = 120, r = 12, w = 1) => 2 * r / C + .57 * root(A * w / N);
Lessons.r7 = { code: 'R7', title: 'Vehicle routing', cpim: null,
  lead: 'Twenty customers, one truck, and more possible orders than seconds since the beginning of the world. You will still find the best tour through 52 places in Berlin, and prove it with four sentences. Then you get five trucks, opening hours, and a driver who knows better.',
  strands: ['math', 'sc', 'tech'],
  days: [
    ['In which order?', ['truck', 'nearest', 'try', 'drill1'], 60, 'You will count tours, plan one by hand, and find out how far a simple rule is from the best.'],
    ['Untie the knots', ['cross', 'shift', 'valley', 'drill2'], 65, 'You will prove that crossing roads are always wrong, and repair a tour step by step.'],
    ['Is it the best one?', ['limits', 'pieces', 'four', 'drill3'], 75, 'You will solve a problem with 10⁶⁵ tours exactly, by adding only four rules to a small model.'],
    ['More than one truck', ['saving', 'merge', 'gap', 'drill4'], 70, 'You will derive the most used rule of routing, and turn 31 trips into 5.'],
    ['Opening hours', ['clock', 'insert', 'windows', 'drill5'], 70, 'You will drive through a morning with five customers, where only 1 of 120 orders is on time.'],
    ['Without a map', ['root', 'fleet', 'density', 'drill6'], 65, 'You will predict the length of a tour with a square root, and see what free delivery windows really cost.'],
    ['The driver', ['orion', 'knows', 'report', 'drill7'], 55, 'You will calculate what a system for 55,000 drivers brings, and why good plans are ignored.']],
  sections: [
    { id: 'truck', lens: 'sc', title: 'Every morning at six', html: R`
<p>The warehouses of R6 stand for ten years. The tours of this lesson live for one day. Each morning the orders are new, and at six o'clock somebody must say which truck drives where, and in which order. A mistake in R6 is expensive once. A mistake here is small, and it is repeated every morning.</p>
<p>This step is called the last mile, and it is the expensive one. On the way from the port, a truck carries 20 tons to one place. On the last mile, it stops 100 times and gives away 2 kg each time. You know from S20 what this means: the trip costs, and not the ton, and here a trip is divided among very small things.</p>
<p>Begin with one truck. It leaves the depot, visits all customers once and comes back. Which order is the shortest? This is the [[traveling salesman problem::Find the shortest tour that visits every place once and returns to the start]]. A child can understand it, and still it is the most studied problem of the whole field. Why is it difficult? Count the tours. The first customer can be any of $n$, the second any of the other $n - 1$, and so on. Each tour can be driven in two directions, so half of them are the same:</p>
$$\frac{n!}{2} \qquad n = 5:\ 60 \qquad n = 10:\ 1{,}814{,}400 \qquad n = 20:\ 1.2 \cdot 10^{18}$$
<p>With a million tours per second, 20 customers need 38,000 years. A normal truck has more than 20. In R4 each new decision doubled the work. Here the twentieth customer multiplies it by 20. So trying is hopeless, and the lesson has three tasks: to find a good tour quickly, to know how good it is, and at the end to ask whether the shortest tour is really what we want.</p>
<div data-ask="0"></div>` },
    { id: 'nearest', lens: 'tech', title: 'Always to the nearest', html: R`
<p>What would you do as a driver, without any mathematics? You would look around and go to the nearest customer that is still open, and then do the same again. This rule is called [[nearest neighbor::Build a tour by always going to the nearest place that was not visited yet]]. Is it good?</p>
<p>To answer this, we must compare it with something. So take a famous problem, 52 places in Berlin, from a collection that researchers have used since 1991. {{rei}} Everybody in the world works on the same numbers, so everybody can compare. The best tour is known, and it has the length <b>7,542</b>.</p>
${tab(['Tour', 'Length', 'Longer than the best'], [['A random order', '29,800', '+295%'], ['Nearest neighbor, from place 0', '8,980', '+19%'], ['Nearest neighbor, from the worst place', '10,298', '+37%'], ['Nearest neighbor, from the best place', '8,181', '+8%']])}
<p>The rule is much better than chance. But look at the last three lines. It is the same rule and the same city, and the result lies between 8% and 37%. Click on different places to begin there, and watch especially the last roads of each tour.</p>
<div data-fig="tour"></div>
<p>At the beginning the rule finds wonderful short ways. But it leaves some places behind, because something else was a little nearer. At the end it must collect them with long trips. You know this from the paper mills of R5 and from the second warehouse of R6. A greedy rule looks at what a step costs, and never at what it leaves for later. It pays at the end.</p>
<div data-run="0"></div>` },
    { id: 'try', lens: 'math', title: 'You against the computer', html: R`
<p>Before you learn better methods, try it yourself. This is not only a pause. You will understand the methods much better if you have felt what is difficult. Click the points in the order of your tour, and observe your own eyes: what do you look at?</p>
<div data-fig="hand"></div>
<p>Most people are surprisingly good at this. With 12 points they are often within 5% of the best tour. And they do not use the rule of the nearest neighbor. Our eyes see the <b>outside</b> of the cloud first, and they do not like crossings. We feel that something is wrong before we can say what. Remember this for Part 7: a driver with a map in his head is a strong competitor for your program.</p>
<p>But with 100 points nobody can do it any more. And people cannot do it with trucks, weights and opening hours at the same time, every morning, in ten minutes. So it would be good to teach the computer what our eyes know. Let us begin with the crossings.</p>
<div data-ask="1"></div>` },
    { id: 'drill1', lens: 'math', title: 'Practice: tours', html: '<div data-drills="0-3"></div>' },
    { id: 'cross', lens: 'math', title: 'Crossing roads are always wrong', html: R`
<p>Your eyes do not like a tour in which two roads cross. Are they right, or is it only not beautiful? Take such a tour. One road leads from $a$ to $b$, a later one from $c$ to $d$, and they meet in a point $x$.</p>
<p><b>Proof that this can be shorter.</b> Drive from $a$ to $c$ and from $b$ to $d$ instead. The straight way from $a$ to $c$ is at most as long as the way over $x$. The same holds for $b$ to $d$:</p>
$$|ac| + |bd| \ \le\ \big(|ax| + |xc|\big) + \big(|bx| + |xd|\big) = \big(|ax| + |xb|\big) + \big(|cx| + |xd|\big) = |ab| + |cd|$$
<p>So the new tour is not longer, and in fact shorter. $\blacksquare$ Your eyes were right, always, in every city, as long as distances are straight lines. The best tour never crosses itself.</p>
<p>Look at what has happened to the tour. Only the piece between $b$ and $c$ is now driven in the other direction. And this gives us more than a rule about beauty, because it gives a <b>method</b>. Take any two roads of the tour, whether they cross or not, cut them, and connect the ends in the other way. If the tour is shorter, keep it. Repeat until nothing helps. It is called [[2-opt::Improve a tour: take out two roads, turn around the piece between them, and keep the change if it is shorter]], and G. A. Croes described it in 1958. {{cro}}</p>
$$\text{gain} = d(a, b) + d(c, d) - d(a, c) - d(b, d)$$
<p>Four numbers, and nothing else in the tour matters. This is why the method is so fast. We need not calculate a new tour, only the difference. For 52 places there are about 1,300 pairs, and a computer tests them in less than a millisecond. In Berlin it goes from 8,980 to <b>7,842</b> in 11 steps. Now we are 4% above the best tour.</p>
<div data-run="1"></div>
<div data-ask="2"></div>` },
    { id: 'shift', lens: 'tech', title: 'Move a stop', html: R`
<p>No crossing is left. Is the tour the best one now? Not yet. Go back to the figure and untie all knots. Some places still look wrong, although nothing crosses. A single customer lies beside another street, and the truck makes a small detour for him at the wrong time of the day. Take him out, and put him between two others:</p>
$$\text{gain} = \underbrace{d(p, u) + d(u, n) - d(p, n)}_{\text{saved here}} - \underbrace{\big(d(i, u) + d(u, j) - d(i, j)\big)}_{\text{paid there}}$$
<p>Do the same with two or three neighbors together. In Berlin this brings 7,749, which is 2.7% above the best tour.</p>
<p>Now we have two kinds of small changes, and it is worth seeing what they have in common. Such small changes are called <b>moves</b>, and all tours that you can reach with one move are the [[neighborhood::All plans that can be reached from a plan with one small change]] of a tour. The method is always the same: look at all neighbors, go to a better one, and stop when there is none. You have done it in R5, where a move was a circle in a table, and in R6, where it was a warehouse that changes its city. Only the word "small" is your decision. More kinds of moves find better tours and need more time. The best programs for the traveling salesman use moves with five or more roads at once, and they are usually less than 1% away from the best tour, even with 100,000 places.</p>
<div data-ask="3"></div>` },
    { id: 'valley', lens: 'math', title: 'Stuck in a valley', html: R`
<p>At 7,749 no single move helps. In R5 this was the end, and we had a proof: if no circle helps, the plan is the best. Here it is not the same, and the difference is important. There is a better tour, but we cannot reach it with one step. You know the picture from T14. We stand at the lowest point of a valley, but there are deeper valleys behind the mountains. The mills of R5 had only one valley, and the salesman has very many.</p>
<p>The simplest way out is to begin again somewhere else. Berlin has 52 places, so nearest neighbor gives 52 different tours. Improve each one:</p>
${tab(['Method', 'Best of 52 starts'], [['Only nearest neighbor', '8,181'], ['And 2-opt', '7,657'], ['And moving stops', '<b>7,542</b>']])}
<p>The best tour of the world, found by a program of 30 lines in a tenth of a second. Most of the 52 starts end somewhere above 7,700, but some of them land in the right valley. Look at the table from top to bottom. The first line needs luck. The second and the third make the valleys wider, so less luck is enough.</p>
<p>In R13 you will learn cleverer ways out: to accept bad steps sometimes, or to shake the tour a little and not completely. But there is a question that no shaking can answer. We found 7,542. How do we <b>know</b> that nobody can find 7,500? We have looked at some thousand tours of $10^{65}$. The word "best" in our table is borrowed from somebody else. The next part earns it.</p>
<div data-ask="4"></div>` },
    { id: 'drill2', lens: 'math', title: 'Practice: improving', html: '<div data-drills="4-8"></div>' },
    { id: 'limits', lens: 'math', title: 'A floor under the tour', html: R`
<p>To judge a tour, you need a number that <b>every</b> tour must exceed, also those that you have never seen. In R4 such a number came from an easier problem. What is an easier problem than a tour?</p>
<p>Take a tour and remove one road. What is left connects all places. So the tour is longer than the cheapest way to <b>connect</b> all places, without the wish to drive around. This is the [[minimum spanning tree::The cheapest set of connections that joins all places. It has no circles]], and it is easy to find, because you always add the shortest road that connects something new. (This is a greedy rule that is never wrong, and such rules are rare.) For Berlin it has the length 6,078.</p>
<p>Test the tree with four places at the corners of a square with side 1. The cheapest tree has three sides, 3. The best tour has all four, 4. So the floor is right, but it is 25% too low. You see why: a tour must come home, and the tree does not know it. It ends in many places from which a truck would have to drive back.</p>
<p>So use what the tree forgets. In a tour, each place has one road in and one road out, and they cost at least as much as its two shortest roads. Add this over all places and divide by two, because each road is counted at both ends. This is another floor, and it forgets something else: whether the roads hang together.</p>
<p>The truth lies between 6,078 and 7,542. This is a proof, but a weak one, because our tour could still be 24% too long. So we need a higher floor, and the two floors give an idea. One knows "connected", and the other one knows "two roads". A good model should know both.</p>
<div data-ask="5"></div>` },
    { id: 'pieces', lens: 'math', title: 'A model that forgets something', html: R`
<p>Write a linear program, and begin with "two roads". For each pair of places, $x_{ij}$ says if this road is in the tour, and 52 places have 1,326 pairs. Each place needs two roads:</p>
$$\min \sum_{i < j} d_{ij}\,x_{ij} \qquad \sum_{j} x_{ij} = 2 \ \text{ for each place } i \qquad 0 \le x_{ij} \le 1$$
<p>The solver now chooses all roads <b>together</b>, and not separately for each place. It says 7,163, and this is already a much better floor. But look at the picture of the answer. What would the driver say?</p>
<div data-fig="pieces"></div>
<p>It is not one tour. It is four separate pieces! Each place has its two roads, and the model is happy. Nobody told it that the truck cannot jump from one piece to the next. A model is not stupid when it does this. It has used every freedom that we have left open.</p>
<p>So close it. For any group $S$ of places: if the roads inside $S$ form a closed round, there are $|S|$ of them. Forbid this:</p>
$$\sum_{i, j \in S} x_{ij} \le |S| - 1$$
<p>This rule is called [[subtour elimination::A rule that forbids a closed round inside a group of places]], and it is correct for every tour. So can we write it down for each group, and be finished? Count first. 52 places have $2^{52}$ groups, and that is 4.5 million billion rules. We have a perfect model that nobody can write down.</p>
<div data-ask="6"></div>` },
    { id: 'four', lens: 'tech', title: 'Four rules are enough', html: R`
<p>Here is the idea that changed operations research. In 1954 George Dantzig, Ray Fulkerson and Selmer Johnson had a map with 49 cities of the United States. {{dfj}} They did not write down all rules. They solved the model <b>without</b> them, looked at the picture, and added only the rules that were broken. Then they solved it again. They did it by hand, and they proved that their tour was the shortest.</p>
<p>Do the same for Berlin. The first answer has four pieces. Forbid these four, and solve again. Press the second button in the last figure. The new answer is one closed tour, all numbers are 0 or 1, and its length is <b>7,542</b>. The model with four rules is a floor for all tours, and this floor is as high as our tour. So the tour is the best of $10^{65}$. The whole proof consists of 52 simple rules and four sentences.</p>
<p>A good student does not believe this so quickly. We have left out more than four million billion rules. May one do this and then speak of a proof? Yes, and the direction is what matters. A model with fewer rules allows <b>more</b> plans, so its best value can only be lower or equal (R4). If its answer happens to keep all the rules that we left out, it is a real tour. And no real tour can be shorter than the best one of a larger collection. The missing rules would not have changed anything.</p>
<p class="key">You do not need all rules. You need the ones that hurt.</p>
<p>It does not always go so well. Usually you need several rounds, some broken numbers stay, and then the tree of R4 must help. But with this idea, researchers have solved problems with tens of thousands of places exactly. And you have met it already: the cuts in R4 were the same trick. In R13 we turn it around, and leave out <b>variables</b> until somebody needs them.</p>
<div data-run="2"></div>
<div data-ask="7"></div>` },
    { id: 'drill3', lens: 'math', title: 'Practice: floors and rules', html: '<div data-drills="9-13"></div>' },
    { id: 'saving', lens: 'math', title: 'What do two customers save together?', html: R`
<p>One truck is not enough. Each truck carries 100 boxes, and the customers need 410. Now two questions are mixed: <b>who</b> goes on which truck, and in <b>which order</b>. If you knew the first, the second would be a small salesman for each truck. If you knew the second, the first would be easy, too. But each depends on the other. George Dantzig and John Ramser first wrote it down in 1959, for trucks that bring gasoline to filling stations. {{dra}} It is the [[vehicle routing problem::Serve all customers from a depot with several trucks of limited size, with as few kilometers as possible]].</p>
<p>How do you begin? You begin with a stupid plan that is allowed: every customer gets his own truck, which drives out and back. Then ask for the smallest improvement. Join two customers $i$ and $j$ into one trip. What do you save?</p>
$$\underbrace{2d_{0i} + 2d_{0j}}_{\text{two trips}} - \underbrace{(d_{0i} + d_{ij} + d_{j0})}_{\text{one trip}} = \boxed{\,s_{ij} = d_{0i} + d_{0j} - d_{ij}\,}$$
<p>One way home and one way out disappear, and the road between the two is new. Read what the formula wants. The saving is large if both are <b>far from the depot and close to each other</b>. This is what every dispatcher knows by feeling: first put together the far customers in the same corner. A nearest neighbor that begins at the depot does the opposite. It first takes the near ones, and the far ones are left for the end.</p>
<p>Test the formula at its ends. If both customers live in the same house, $d_{ij} = 0$, and you save one complete trip. If they lie on opposite sides of the depot, then $d_{ij} = d_{0i} + d_{0j}$, and you save nothing: the truck passes the depot anyway. It is never negative as long as the direct way is not longer than a detour.</p>
<div data-ask="8"></div>` },
    { id: 'merge', lens: 'tech', title: 'Join, join, join', html: R`
<p>A formula for two customers is not yet a plan for 31. G. Clarke worked at a cooperative in Manchester, and in 1964 he and J. W. Wright turned this formula into a rule that is still inside many programs: {{clw}}</p>
<ol><li>Calculate the saving for each pair, and sort them. The largest comes first.</li>
<li>Go down the list. Join the two trips if the pair is on different trips, if both customers are at an <b>end</b> of their trip (next to the depot), and if the load still fits.</li></ol>
<p>The conditions in the second step look technical. Why must both customers be at an end of their trip? Because the formula has counted that a way to the depot disappears. A customer in the middle has no way to the depot, so there is nothing to save.</p>
<p>Our problem is again a famous one, with 31 customers. {{aug}} The stupid plan has 3,744 km. After 26 joins there are five trips, and <b>842</b> km. Go forward join by join. The first ones are far away from the depot. When do the savings become small, and which customers are left at the end?</p>
<div data-fig="save"></div>
<div data-run="3"></div>
<div data-ask="9"></div>` },
    { id: 'gap', lens: 'math', title: 'The last seven percent', html: R`
<p>The best plan is known, and it has 784. So the savings rule is 7.4% too long. Where does it lose? Look at the last joins in the figure. One trip has only 38 boxes, because the last customers did not fit anywhere. And a join is never taken back. So it is much cleverer than the nearest neighbor, but it is still a greedy rule.</p>
<p>So do what you did in Part 2, and improve it with moves. Inside a trip you know them already: untie crossings, move a stop. Now there are new ones <b>between</b> two trips. Give a customer to the other truck, or exchange two. Or cut two trips and connect the front of one with the end of the other. All of them ask the same question as before: does a small change help?</p>
<p>This brings 827. Then no single move helps, and we are still 5.5% away, while in Berlin we came much nearer. Why is it so hard with only five trucks? The trucks are too full to change one customer at a time, because with 410 of 500 boxes there is little air. Many good moves are forbidden, because the box does not fit. This is the general experience: <b>the fuller the trucks, the harder the problem.</b> It is a knapsack (R4) and a salesman at the same time.</p>
<p>Better methods come in R13. In practice a gap of 5% is often fine, and you know how to judge it (R4): compare it with your data. What you know about the traffic of tomorrow morning is worse than that.</p>
<div data-ask="10"></div>` },
    { id: 'drill4', lens: 'sc', title: 'Practice: many trucks', html: '<div data-drills="14-18"></div>' },
    { id: 'clock', lens: 'sc', title: 'The baker closes at 8:45', html: R`
<p>Until now a tour had a length. Now it also has a clock, and this changes more than you expect. Five customers, 10 minutes of work at each door, and the truck leaves at 8:00:</p>
${tab(['Customer', 'Open'], MORNING.slice(1).map(m => [m[0], `${hour(m[3])} to ${hour(m[4])}`]))}
<p>Follow a tour with two numbers per stop, when you arrive and when you may begin. If you come too early, you wait. If you come too late, somebody is angry:</p>
$$\text{start}_j = \max\big(\text{open}_j,\ \text{start}_i + \text{work}_i + d_{ij}\big) \qquad \text{start}_j \le \text{close}_j$$
<p>The maximum is the same as in the critical path of R5: you begin when the last of two things is ready. Try to find a good order yourself before you press the second button. Begin with the customer who closes first, and see why this alone is not enough.</p>
<div data-fig="clock"></div>
<p>The shortest tour takes ${SHORTM[1].drive} minutes of driving: ${SHORTM[0].map(i => MORNING[i][0]).join(', ')}. But it comes to the school 52 minutes too late, and to the office 38. Of all 120 orders, only <b>one</b> is on time: ${GOODM[0].map(i => MORNING[i][0]).join(', ')}, with ${GOODM[1].drive} minutes. That is ${pc(GOODM[1].drive / SHORTM[1].drive - 1)} more driving, and on the map it looks crazy.</p>
<p>So do not laugh at a tour that goes back and forth, and do not believe your eyes any more. They see distances, but they do not see opening hours. Ask for these hours first.</p>
<div data-ask="11"></div>` },
    { id: 'insert', lens: 'tech', title: 'Where does he fit in?', html: R`
<p>Do our methods still work with a clock? Think of 2-opt. It turns a piece of the tour around, so all customers in this piece get another time, and almost always one of them is closed. The savings rule has similar problems. So we need a move that disturbs the others as little as possible.</p>
<p>So another idea works better: begin with an empty tour, and <b>insert</b> one customer after the other. For each customer $u$, test all places between two stops $i$ and $j$:</p>
$$\text{additional way} = d_{iu} + d_{uj} - d_{ij}$$
<p>But first test if everybody after him is still on time. If you delay the first stop by 10 minutes, all later stops move, until a pause swallows the delay. So a pause in a tour is not only lost time. It is a safety stock of minutes. If no place works, open a new truck.</p>
<p>Marius Solomon compared such rules in 1987, and he built the test problems that everybody uses today. {{smn}} Take the first 25 customers of his first problem. Our simple program inserts them in the order of the file and gets three trucks with 191.3 km. This is exactly the best plan that is known.</p>
<p>Do not be too proud. When a simple rule finds the best plan, look at the problem before you praise the rule. Here the customers lie in three clear groups, and the opening hours fit to them. Solomon also made problems with random places. There, simple insertion is often 20% too long. <b>Always ask what the test problem looks like</b>, especially when somebody wants to sell you a program.</p>
<div data-run="4"></div>
<div data-ask="12"></div>` },
    { id: 'windows', lens: 'sc', title: 'A promise is expensive', html: R`
<p>We have taken the opening hours as a fact, like the distances. Are they? Every opening hour is a wall in your tour. A few of them do no harm. Many of them, and short ones, decide everything. The planner then has no choice left, and the trucks drive through the city three times a day.</p>
<p>So before you optimize, look at where the walls come from. Some are real: a school, a market, a road that is closed for trucks from 7 to 9. Some are only old: "They wanted it before 10, in 2015." And some are gifts from sales: "Between 14:00 and 14:30, of course, no problem." In the computer, all three look the same. The best algorithm in the world will respect a wall that nobody needs any more, and it will do so perfectly.</p>
<p>A window that nobody needs costs you money every day. The cheapest optimization is often a telephone call: "Would 9 to 12 also be possible?" You have learned to question the $M$ in a model and the rows of a model. The data deserve the same question. In Part 6 you will calculate what such a gift costs.</p>
<div data-ask="13"></div>` },
    { id: 'drill5', lens: 'sc', title: 'Practice: the clock', html: '<div data-drills="19-23"></div>' },
    { id: 'root', lens: 'math', title: 'How long is a tour that nobody has planned?', html: R`
<p>Now leave the morning, and think about next year. How many trucks do you need for 40,000 customers whose addresses you do not know? You cannot calculate tours without addresses, so it seems that nothing can be said. But let us try.</p>
<p>$n$ customers are spread over an area $A$, so each one has a small region for himself, of size $A / n$. The next customer is about as far away as this region is <b>wide</b>, and the side of a square is the root of its area, $\sqrt{A / n}$. A tour has $n$ such steps, so its length is</p>
$$L \approx k \cdot n \cdot \sqrt{\frac{A}{n}} = k\,\sqrt{n A}$$
<p>This is only a rough picture. In 1959 Jillian Beardwood, John Halton and John Hammersley proved that it is right. For large $n$, the best tour through random points really grows like $\sqrt{nA}$. {{bhh}} The number $k$ comes from simulations: about 0.7124. With few customers the border of the area counts, too, and $k$ is a bit larger:</p>
${tab(['Customers', 10, 20, 40, 80, 'very many'], [['k', '0.92', '0.86', '0.83', '0.81', '0.71']])}
<p>What does the root say? Four times as many customers make the tour only <b>twice</b> as long. So the way per customer is halved. This is the most important sentence about delivery. Before you go on, test it: read the length for 20 customers, predict the one for 80, and look.</p>
<div data-fig="root"></div>
<div data-run="5"></div>
<div data-ask="14"></div>` },
    { id: 'fleet', lens: 'sc', title: 'A formula for a whole fleet', html: R`
<p>One tour through 40,000 customers does not exist. With several trucks there are two parts, and they behave quite differently. Each truck drives to its region and back: $2r$, where $r$ is the average distance from the depot. This is a fixed cost, as in S20. And then it drives from door to door, by the rule of the root. Carlos Daganzo put both together in 1984: {{dag}}</p>
$$\boxed{\,L \approx 2r\,\frac{N}{C} + 0.57\,\sqrt{N A}\,}$$
<p>There are $N$ customers and $C$ customers per truck, so $N/C$ trucks. The second part has a smaller number than 0.71, because the trucks go out and come back on different ways, and serve customers on both.</p>
<p>Can such a simple formula be of any use? Test it on the problem of Part 4, where we know the truth. The 31 customers are 60.4 km away from the depot on average, and they need 4.1 full trucks. The area is $97 \cdot 95$. So the formula gives</p>
$$2 \cdot 60.4 \cdot 4.1 + 0.57\,\sqrt{31 \cdot 9{,}215} = 495 + 305 = 800$$
<p>The best plan has 784, so the formula is 2% off, although it knows <b>no address</b>. Our program with all addresses was 5.5% off.</p>
<p>And it does something that the program cannot do. It tells you what to work on. Here the way out and back is the larger part. So larger trucks would help, or a warehouse that is closer. In a city with 5,000 parcels, it is the other part, and larger trucks bring nearly nothing. A program gives you a plan. A formula gives you a reason.</p>
<div data-ask="15"></div>` },
    { id: 'density', lens: 'sc', title: 'Why the second parcel is cheaper', html: R`
<p>Use the formula to understand a whole industry. Divide it by $N$, and you have the way per parcel:</p>
$$\frac{L}{N} = \frac{2r}{C} + 0.57\,\sqrt{\frac{A}{N}}$$
<p>(In T9, "density" described how close together the chance lies. Here it is people on a map.) $N / A$ is the [[density::Customers per square kilometer]]. Take a city of 400 km², a depot 12 km away, and 120 parcels per truck:</p>
${tab(['Parcels a day', 500, '2,000', '8,000'], [['km per parcel', ...[500, 2000, 8000].map(n => fmt(perParcel(n), 2))]])}
<p>Look at the ends of the formula. With more and more parcels the second part disappears, and only the way to the city and back is left, here $24 / 120 = 0.2$ km. No planning gets below this. With very few parcels the second part is everything, and each house is a small journey.</p>
<p>The company with 8,000 parcels needs less than half of the way per parcel. The small one can plan as cleverly as it wants, and save 5% with this lesson. It will never win against density. This is why parcel companies fight for every customer in a street where they already stop, why they give discounts to large shops, and why there are few of them.</p>
<p>Now you can also calculate the price of a promise. Sales offers "choose your time": four windows a day, 8 to 11, 11 to 14, and so on. Then in each window only a quarter of the customers can be visited, over the <b>whole</b> city again. The density falls to a quarter, and the way from door to door doubles. 2,000 parcels with four windows cost ${fmt(perParcel(2000, 400, 120, 12, 4), 2)} km each: exactly as much as 500 parcels without windows. With one friendly sentence, sales has made the company four times smaller.</p>
<div data-fig="dense"></div>
<p>This does not mean "never". It means: ask a price for it. Or give a discount to customers who take the time at which you are in their street anyway. Then the promise works for the density and not against it.</p>
<div data-run="6"></div>
<div data-ask="16"></div>` },
    { id: 'drill6', lens: 'math', title: 'Practice: formulas for tours', html: '<div data-drills="24-27"></div>' },
    { id: 'orion', lens: 'tech', title: '55,000 drivers', html: R`
<p>How much is all this worth in reality? UPS spent more than ten years on a system named ORION. Every day it gives each of its 55,000 drivers in the United States an order for his stops. It cost more than 295 million dollars. The company expects to save 300 to 400 million dollars <b>per year</b>, and 100,000 tons of CO₂. {{ups}}</p>
<p>How can it be so much? Do not only admire the number, but divide it. 350 million by 55,000 drivers and 250 days is 25 dollars per driver and day. That is a few miles and perhaps half an hour, so it is a small number, multiplied by a very large one. If you have ten trucks, the same clever system would save 250 dollars a day, and it would never pay for ten years of work. So what is right for UPS need not be right for you.</p>
<p>And the algorithm was only one part. The company also had to change how managers and drivers work, so that people would accept the tours. Without this, the best algorithm is a very expensive piece of paper. They also gave the system a strange wish: today's tour should look <b>similar</b> to yesterday's. A solver does not understand this, since for it each morning is new. But a driver who knows his route is faster than a driver with a tour that is one mile shorter. So the shorter tour is longer, and the wish belongs into the model.</p>
<div data-ask="17"></div>` },
    { id: 'knows', lens: 'sc', title: 'What the driver knows', html: R`
<p>You show a driver the best tour. He looks at it for three seconds and says no. You have a proof, and he has a feeling. Before you argue, ask why. He may say: "There I must turn left over six lanes." Then you learn that your matrix has distances, and not minutes. Or he says: "In this street there is no parking after 9." Or: "The guard of this building is only nice in the morning." Or: "If I load it in this order, the first parcel is behind the last one."</p>
<p>Each of these sentences is <b>data</b> that you did not have. Your proof was right for your model, and he is speaking about the street. So write it into the model: as a cost, a window, a rule. After some months the tours become better, and the driver stops saying no.</p>
<p>There are also bad reasons: "I have always done it this way." How can you tell them apart? Not by the tone of the voice. Measure how much time the tours really take, for some weeks, and compare. If his tour is faster than yours, you have something to learn. If it is slower, you have something to show him.</p>
<p>And be fair with the work. A model that only counts kilometers gives one driver 90 stops and another 150, because it does not know that there are people in the trucks. Then the second one will leave. So add a rule that no tour is longer than 1.1 times the average. It costs perhaps 1% and saves people.</p>
<div data-ask="18"></div>` },
    { id: 'report', lens: 'sc', title: 'Three letters', html: R`
<p>You can find a tour, prove that it is good, and guess its length without a map. Now comes the part that no program does for you. Three letters lie on the table.</p>
<p>Old Mr. Hung has driven the tour for 15 years. The new tour is 8 km shorter, but he does not follow it.</p>
<div data-essay="0"></div>
<p>The head of sales wants to offer a free choice of a two-hour window (five windows a day) to all 2,000 customers of the city. Today there are no windows. You can put a number on this wish.</p>
<div data-essay="1"></div>
<p>A software company promises: "Our artificial intelligence always finds the shortest tours, for any number of trucks." Your boss wants to buy it. You know now which word in this sentence cannot be true.</p>
<div data-essay="2"></div>` },
    { id: 'drill7', lens: 'sc', title: 'Practice: money and time', html: '<div data-drills="28-31"></div>' }],
  mine: [[R`Explain it`, R`Explain to a child why a tour in which two roads cross can always be made shorter. Draw the crossing, and use only the sentence "the direct way is never longer than a detour".`], [R`Use it`, R`Plan your next round of errands with three or more stops. Write down the order that you would take by feeling. Then test one exchange of two roads, and one move of a stop. Did anything become shorter?`], [R`Doubt it`, R`Software promises tours that are 10% shorter. Ask for the comparison: shorter than what, on which test problems, and measured in kilometers or in hours at the door?`]],
  asks: [
    { q: 'A program tests a million tours per second. For 10 customers it needs 2 seconds. How long for 11?', opts: [['20 seconds', '11 times as many tours.'], ['2.2 seconds', 'The number does not grow by 10%, but by a factor of 11.'], ['4 seconds', 'Doubling would be nice. Factorials are worse.']] },
    { q: 'Why do people find good tours by eye?', opts: [['They see the shape and avoid crossings', 'This is what 2-opt does, step by step.'], ['They calculate all distances', 'Nobody does this.'], ['They know the best tour', 'They are a few percent away, and they do not know it.']] },
    { q: 'Distances are now driving minutes in a city with one-way streets. What is the problem with 2-opt?', opts: [['The piece in the middle is driven backwards, and this can take longer', 'The four numbers are not enough any more. You must add up the piece again.'], ['Nothing', 'It is only true if both directions cost the same.'], ['There are no crossings in cities', 'There are, but the proof with straight lines is gone.']] },
    { q: 'Moving stop u saves 30 km here and costs 25 km there. What do you do?', opts: [['Do it: 5 km less', 'The tour is one step better. Then look again.'], ['Wait for a better move', 'You can look for the best one, but 5 is a gain.'], ['Do not do it, because 25 is much', 'Only the difference counts.']] },
    { q: 'A program found the same tour from 200 different starts. Is it the best one?', opts: [['Probably, but this is no proof', 'A proof needs a floor from below.'], ['Yes, 200 times is enough', 'All 200 could end in the same wrong valley.'], ['No, never', 'It may well be the best.']] },
    { q: 'The floor is 950 and your tour has 1,000 km. What may you say?', opts: [['"We are at most 5.3% too long"', '1,000 / 950 − 1. Perhaps we are already perfect.'], ['"We are 5% too long"', 'You only know that it is not more.'], ['"The best tour has 950 km"', 'Perhaps no tour is so short.']] },
    { q: 'Why does the model with two roads per place give several pieces?', opts: [['Small closed rounds are short, and no rule forbids them', 'Every single place is satisfied. The mistake is only visible from far away.'], ['Because the solver makes rounding errors', 'It solves exactly what you wrote.'], ['Because Berlin was divided', 'Nice, but the pieces come from the model.']] },
    { q: 'You leave out most of the rules. Why is the answer still a proof?', opts: [['Fewer rules can only make the answer cheaper, so it is a floor', 'And if the answer keeps all rules anyway, it is the best tour.'], ['Because the other rules are wrong', 'They are right, but nobody breaks them.'], ['It is no proof', 'It is one, because the answer is a real tour.']] },
    { q: 'Customer A and B: both 40 km from the depot. When is the saving the largest?', opts: [['If they are neighbors: 80 km', '40 + 40 − 0.'], ['If they lie on opposite sides', 'Then d = 80, and the saving is 0.'], ['It is always 40', 'It depends on the road between them.']] },
    { q: 'Why must both customers be at an end of their trips?', opts: [['Only there is a road to the depot that can disappear', 'In the middle of a trip, there is no way home to save.'], ['Because the truck is empty there', 'Loads are checked separately.'], ['It makes the program faster', 'It is a question of what you save.']] },
    { q: 'You need 4.1 trucks at least, and you have 5. What would help most?', opts: [['A little air: five trucks have 18% free space, and with 4.9 needed there would be almost none', 'Full trucks leave no freedom for good tours.'], ['A faster computer', 'It helps a little.'], ['Customers with more boxes', 'They make packing harder.']] },
    { q: 'The truck reaches the café at 9:30. It opens at 10:00. What is the time after the visit (10 minutes)?', opts: [['10:10', 'It waits 30 minutes.'], ['9:40', 'The door is closed.'], ['10:40', 'The waiting is not added twice.']] },
    { q: 'You insert a stop early in the tour, and it delays the truck by 12 minutes. Later there is a pause of 20 minutes. What happens after the pause?', opts: [['Nothing changes', 'The pause becomes 8 minutes, and all later stops stay the same.'], ['Everybody is 12 minutes later', 'Only up to the pause.'], ['The tour becomes impossible', 'Only if somebody before the pause closes.']] },
    { q: 'A customer has had "before 10:00" in his file for eight years. What is the first step?', opts: [['Call him', 'Perhaps he does not need it any more. This costs nothing.'], ['Keep it, he is an old customer', 'He may not even know about it.'], ['Delete it', 'If it was real, you lose a customer.']] },
    { q: 'You win customers in the same city: from 400 to 900. How much longer is the tour?', opts: [['1.5 times', '√(900/400). The way per customer falls by a third.'], ['2.25 times', 'This is how the number of customers grows.'], ['Just as long', 'More stops need more way, but less than you think.']] },
    { q: 'Where would a second depot help most?', opts: [['Where the part 2r·N/C is large: far customers, few per truck', 'It halves r. The way from door to door stays.'], ['Where the density is high', 'There the other part is already small.'], ['Everywhere in the same way', 'Look at which part is larger.']] },
    { q: 'Which offer to customers makes your tours shorter?', opts: [['"Tomorrow you get it for free, because we are in your street"', 'It makes the density higher.'], ['"Choose any 30 minutes"', 'It destroys the density.'], ['"We come twice a day"', 'Half of the customers per tour, each time over the whole city.']] },
    { q: 'Why should today’s tour look like yesterday’s?', opts: [['The driver knows doors, dogs and parking places, and this saves more than a mile', 'Knowledge is part of the cost.'], ['Because the computer is slow', 'It is fast enough for new tours.'], ['Because customers never change', 'They change every day, but the streets do not.']] },
    { q: 'Your tours are 5% shorter on paper, but just as long in reality. Where do you look first?', opts: [['At the data: driving times, minutes at the door, rules that nobody wrote down', 'The model optimizes what you gave it.'], ['At the algorithm', 'The last percent of the algorithm is smaller than this mistake.'], ['At the drivers, who are lazy', 'First listen to them. They have the data.']] }],
  essays: [
    { q: 'Talk to Mr. Hung. Write what you would say, in 60 to 100 words. You want to learn something, and you also want to test the new tour.', min: 25, answer: R`<p>Mr. Hung, the computer says that this tour is 8 km shorter. But the computer has never driven it, and you have, for 15 years. Can you show me the places where the plan is wrong? Perhaps there is a turn or a door that we do not know. I will write everything down and change the plan. Then I would like to try something: you drive your tour for one week and the corrected new one for another week, and we compare the hours. If yours is faster, we keep it and I will teach it to the computer.</p>`, points: ['You began with respect for what he knows.', 'You asked for concrete places, not for an opinion.', 'You suggested a fair test, in hours and not in km.', 'You accepted before the test that he can win.'] },
    { q: 'Answer the head of sales in 90 to 140 words. Use the formula: today 0.45 km per parcel, with five windows 0.77. What do you suggest?', min: 35, answer: R`<p>We can do it, but it is expensive. Today we visit all customers of a street in one tour and drive 0.45 km per parcel. With five windows, each tour finds only a fifth of the customers, but over the same city. Then we need 0.77 km per parcel, 69% more. For 2,000 parcels that is 630 km more every day, and several more drivers.</p><p>I have two other ideas. First: we choose the window and tell the customer the evening before, "between 9 and 11". Most people do not want to choose. They want to know. Second: we offer the free choice for a price, or we give a discount if they take the time at which we are in their street.</p><p>Can we test both in two districts for a month?</p>`, points: ['You explained the reason in one sentence: the same city for a fifth of the customers.', 'You gave a number per parcel and per day.', 'You found out what the customer really wants.', 'You offered something that sales can sell.'] },
    { q: 'Write to your boss in 80 to 130 words. What is wrong with the promise, and what would you ask the company?', min: 30, answer: R`<p>"Always the shortest" is a promise that nobody can keep. For one truck one can often prove it, also with many stops. For several full trucks with opening hours, even problems with some hundred customers are still open. A good program is honest and says: "usually within 2%".</p><p>I would not ask about intelligence, but about three things. First: how does it do on the public test problems, and in how many minutes? Second: can it work with our rules, such as opening hours, truck sizes and the working time of drivers? Third: may we test it for two weeks with our orders from last month, against our tours of today?</p><p>If it saves 5% in this test, it is worth the money, even if nobody can prove that it is perfect.</p>`, points: ['You explained what can be proved and what cannot.', 'You asked for public test problems.', 'You asked for your own rules and your own data.', 'You said when you would buy it.'] }],
  runs: [
    { task: 'Nearest neighbor for the 52 places in Berlin. Distances are rounded to whole numbers, as in the collection.', start: R`import pandas as pd

b = pd.read_csv("berlin.csv")
P = list(zip(b["x"], b["y"]))
n = len(P)
D = [[int(((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2) ** 0.5 + 0.5) for q in P] for p in P]

def length(tour):
    return sum(D[tour[i - 1]][tour[i]] for i in range(len(tour)))        # i - 1 = -1 is the last place: the way home

def nearest(start):
    tour, left = [start], set(range(n)) - {start}
    while left:
        here = tour[-1]
        go =                                                             # the place in left with the smallest D[here][...]
        tour.append(go)
        left.remove(go)
    return tour

lengths = [length(nearest(s)) for s in range(n)]
print("from place 0:", lengths[0])
print("best start:", min(lengths), " worst:", max(lengths), " mean:", round(sum(lengths) / n))
print("above the best tour (7542):", f"{lengths[0] / 7542 - 1:.0%}")`, check: R`
t = nearest(0)
assert sorted(t) == list(range(52)), "Each place exactly once."
assert length(t) == 8980, f"{length(t)}. min(left, key=...) with the distance from here."`, hint: '<code>min(left, key=lambda j: D[here][j])</code>', answer: R`import pandas as pd

b = pd.read_csv("berlin.csv")
P = list(zip(b["x"], b["y"]))
n = len(P)
D = [[int(((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2) ** 0.5 + 0.5) for q in P] for p in P]

def length(tour):
    return sum(D[tour[i - 1]][tour[i]] for i in range(len(tour)))        # i - 1 = -1 is the last place: the way home

def nearest(start):
    tour, left = [start], set(range(n)) - {start}
    while left:
        here = tour[-1]
        go = min(left, key=lambda j: D[here][j])                         # the place in left with the smallest D[here][...]
        tour.append(go)
        left.remove(go)
    return tour

lengths = [length(nearest(s)) for s in range(n)]
print("from place 0:", lengths[0])
print("best start:", min(lengths), " worst:", max(lengths), " mean:", round(sum(lengths) / n))
print("above the best tour (7542):", f"{lengths[0] / 7542 - 1:.0%}")`, done: 'The start changes the tour by more than 2,000. If a simple rule depends so much on chance, use the chance: try all starts and keep the best one. It costs a moment.' },
    { task: '2-opt. Four distances decide about each exchange. Write the gain.', start: R`import pandas as pd

b = pd.read_csv("berlin.csv")
P = list(zip(b["x"], b["y"]))
n = len(P)
D = [[int(((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2) ** 0.5 + 0.5) for q in P] for p in P]
length = lambda t: sum(D[t[i - 1]][t[i]] for i in range(n))

def nearest(start):
    tour, left = [start], set(range(n)) - {start}
    while left:
        tour.append(min(left, key=lambda j: D[tour[-1]][j]))
        left.remove(tour[-1])
    return tour

def two_opt(t):
    t, steps = list(t), 0
    while True:
        best, move = 0, None
        for i in range(n - 1):
            for j in range(i + 2, n if i else n - 1):
                a, b, c, d = t[i], t[i + 1], t[j], t[(j + 1) % n]         # the roads a-b and c-d
                gain =                                                    # they become a-c and b-d
                if gain > best:
                    best, move = gain, (i, j)
        if not move:
            return t, steps
        i, j = move
        t[i + 1:j + 1] = reversed(t[i + 1:j + 1])                         # turn the piece in the middle around
        steps += 1

t = nearest(0)
new, steps = two_opt(t)
print(length(t), "->", length(new), "in", steps, "steps")
print("best of all 52 starts:", min(length(two_opt(nearest(s))[0]) for s in range(n)))`, check: R`
u, k = two_opt(nearest(0))
assert length(u) == 7842, f"{length(u)}. Old roads minus new roads: D[a][b] + D[c][d] - D[a][c] - D[b][d]"`, hint: '<code>D[a][b] + D[c][d] - D[a][c] - D[b][d]</code>', answer: R`import pandas as pd

b = pd.read_csv("berlin.csv")
P = list(zip(b["x"], b["y"]))
n = len(P)
D = [[int(((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2) ** 0.5 + 0.5) for q in P] for p in P]
length = lambda t: sum(D[t[i - 1]][t[i]] for i in range(n))

def nearest(start):
    tour, left = [start], set(range(n)) - {start}
    while left:
        tour.append(min(left, key=lambda j: D[tour[-1]][j]))
        left.remove(tour[-1])
    return tour

def two_opt(t):
    t, steps = list(t), 0
    while True:
        best, move = 0, None
        for i in range(n - 1):
            for j in range(i + 2, n if i else n - 1):
                a, b, c, d = t[i], t[i + 1], t[j], t[(j + 1) % n]         # the roads a-b and c-d
                gain = D[a][b] + D[c][d] - D[a][c] - D[b][d]              # they become a-c and b-d
                if gain > best:
                    best, move = gain, (i, j)
        if not move:
            return t, steps
        i, j = move
        t[i + 1:j + 1] = reversed(t[i + 1:j + 1])                         # turn the piece in the middle around
        steps += 1

t = nearest(0)
new, steps = two_opt(t)
print(length(t), "->", length(new), "in", steps, "steps")
print("best of all 52 starts:", min(length(two_opt(nearest(s))[0]) for s in range(n)))`, done: 'With all starts you reach 7,657, only 1.5% above the best. Now write a second function that moves single stops, and use both until neither helps. Then you will find 7,542.' },
    { wait: 40, task: 'The proof. Solve the model, look at the pieces, forbid them, solve again. Write the rule that forbids a piece.', start: R`import pandas as pd
from model import Model, total

b = pd.read_csv("berlin.csv")
P = list(zip(b["x"], b["y"]))
n = len(P)
D = [[int(((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2) ** 0.5 + 0.5) for q in P] for p in P]
roads = [(i, j) for i in range(n) for j in range(i + 1, n)]

m = Model("berlin")
x = {r: m.var(f"{r[0]}-{r[1]}", high=1) for r in roads}                   # not even whole=True!
for i in range(n):
    m.add(total(x[r] for r in roads if i in r) == 2, f"place {i}")
m.min(total(D[i][j] * x[i, j] for i, j in roads))

def pieces():
    near = {i: [] for i in range(n)}
    for i, j in roads:
        if x[i, j].value > 1e-6:
            near[i].append(j)
            near[j].append(i)
    left, found = set(range(n)), []
    while left:
        piece = [left.pop()]
        for i in piece:
            for j in near[i]:
                if j in left:
                    left.remove(j)
                    piece.append(j)
        found.append(set(piece))
    return found

rules = 0
for step in range(1, 10):
    m.solve()
    found = pieces()
    broken = sum(1e-6 < x[r].value < 1 - 1e-6 for r in roads)
    print(f"round {step}: {m.value:7.1f}   {len(found)} pieces {[len(p) for p in found]}, {broken} broken numbers")
    if len(found) == 1:
        break
    for p in found:
        rules += 1
        m.add(                                                             , f"no round {rules}")
print("additional rules:", rules, "of", f"{2 ** n:.1e}")`, check: R`
assert len(pieces()) == 1 and abs(m.value - 7542) < 1e-4, f"{m.value}, {len(pieces())} pieces. Roads with both ends in p: at most len(p) - 1."`, hint: '<code>total(x[i, j] for i, j in roads if i in p and j in p) &lt;= len(p) - 1</code>', answer: R`import pandas as pd
from model import Model, total

b = pd.read_csv("berlin.csv")
P = list(zip(b["x"], b["y"]))
n = len(P)
D = [[int(((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2) ** 0.5 + 0.5) for q in P] for p in P]
roads = [(i, j) for i in range(n) for j in range(i + 1, n)]

m = Model("berlin")
x = {r: m.var(f"{r[0]}-{r[1]}", high=1) for r in roads}                   # not even whole=True!
for i in range(n):
    m.add(total(x[r] for r in roads if i in r) == 2, f"place {i}")
m.min(total(D[i][j] * x[i, j] for i, j in roads))

def pieces():
    near = {i: [] for i in range(n)}
    for i, j in roads:
        if x[i, j].value > 1e-6:
            near[i].append(j)
            near[j].append(i)
    left, found = set(range(n)), []
    while left:
        piece = [left.pop()]
        for i in piece:
            for j in near[i]:
                if j in left:
                    left.remove(j)
                    piece.append(j)
        found.append(set(piece))
    return found

rules = 0
for step in range(1, 10):
    m.solve()
    found = pieces()
    broken = sum(1e-6 < x[r].value < 1 - 1e-6 for r in roads)
    print(f"round {step}: {m.value:7.1f}   {len(found)} pieces {[len(p) for p in found]}, {broken} broken numbers")
    if len(found) == 1:
        break
    for p in found:
        rules += 1
        m.add(total(x[i, j] for i, j in roads if i in p and j in p) <= len(p) - 1, f"no round {rules}")
print("additional rules:", rules, "of", f"{2 ** n:.1e}")`, done: 'Two rounds, four rules, no whole numbers needed. This is a lucky problem. If you try it with random points, you will often see broken numbers at the end, and then you need <code>whole=True</code> or cleverer rules. But the floor is almost always very close, usually within 1%.' },
    { task: 'The savings rule for 31 customers. Write the saving of a pair.', start: R`import pandas as pd

t = pd.read_csv("towns.csv")                                              # place 0 is the depot
P, need = list(zip(t["x"], t["y"])), list(t["need"])
n, CAP = len(P), 100
D = [[int(((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2) ** 0.5 + 0.5) for q in P] for p in P]

def km(trips):
    return sum(D[0][r[0]] + sum(D[a][b] for a, b in zip(r, r[1:])) + D[r[-1]][0] for r in trips)

saving = lambda i, j:                                                     # two trips minus one trip

trips = [[i] for i in range(1, n)]
print(len(trips), "trips", km(trips), "km")
pairs = sorted(((saving(i, j), i, j) for i in range(1, n) for j in range(i + 1, n)), key=lambda s: (-s[0], s[1], s[2]))
for s, i, j in pairs:
    a = next(r for r in trips if i in r)
    b = next(r for r in trips if j in r)
    if a is b or i not in (a[0], a[-1]) or j not in (b[0], b[-1]) or sum(need[c] for c in a + b) > CAP:
        continue
    trips = [r for r in trips if r is not a and r is not b]
    trips.append((a if a[-1] == i else a[::-1]) + (b if b[0] == j else b[::-1]))

for r in trips:
    print(sum(need[c] for c in r), "boxes", r)
print(len(trips), "trips", km(trips), "km. The best plan has 784:", f"+{km(trips) / 784 - 1:.1%}")`, check: R`
assert saving(1, 2) == D[0][1] + D[0][2] - D[1][2], "s = d(0, i) + d(0, j) - d(i, j)"
assert len(trips) == 5 and km(trips) == 842, f"{len(trips)} trips, {km(trips)} km"`, hint: '<code>D[0][i] + D[0][j] - D[i][j]</code>', answer: R`import pandas as pd

t = pd.read_csv("towns.csv")                                              # place 0 is the depot
P, need = list(zip(t["x"], t["y"])), list(t["need"])
n, CAP = len(P), 100
D = [[int(((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2) ** 0.5 + 0.5) for q in P] for p in P]

def km(trips):
    return sum(D[0][r[0]] + sum(D[a][b] for a, b in zip(r, r[1:])) + D[r[-1]][0] for r in trips)

saving = lambda i, j: D[0][i] + D[0][j] - D[i][j]                         # two trips minus one trip

trips = [[i] for i in range(1, n)]
print(len(trips), "trips", km(trips), "km")
pairs = sorted(((saving(i, j), i, j) for i in range(1, n) for j in range(i + 1, n)), key=lambda s: (-s[0], s[1], s[2]))
for s, i, j in pairs:
    a = next(r for r in trips if i in r)
    b = next(r for r in trips if j in r)
    if a is b or i not in (a[0], a[-1]) or j not in (b[0], b[-1]) or sum(need[c] for c in a + b) > CAP:
        continue
    trips = [r for r in trips if r is not a and r is not b]
    trips.append((a if a[-1] == i else a[::-1]) + (b if b[0] == j else b[::-1]))

for r in trips:
    print(sum(need[c] for c in r), "boxes", r)
print(len(trips), "trips", km(trips), "km. The best plan has 784:", f"+{km(trips) / 784 - 1:.1%}")`, done: 'Try <code>D[0][i] + D[0][j] - 1.2 * D[i][j]</code>. The factor changes how round or how long the trips become. Real programs test twenty factors and keep the best plan. One line, and often 2% less.' },
    { task: 'The clock. <code>follow</code> drives through a tour and returns the kilometers, or None if somebody closes before you arrive. Then customers are inserted one by one. Distances have one decimal, as Solomon wants it.', start: R`import pandas as pd

t = pd.read_csv("clock.csv")
P = list(zip(t["x"], t["y"]))
need, opens, closes, work = (list(t[c]) for c in ("need", "open", "close", "service"))
D = [[int(10 * ((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2) ** 0.5) / 10 for q in P] for p in P]

def follow(tour):
    if sum(need[c] for c in tour) > 200:
        return None
    clock, here, km = 0, 0, 0
    for c in tour + [0]:
        start =                                                  # you arrive, and perhaps you wait
        if start > closes[c]:
            return None
        km += D[here][c]
        clock, here = start + work[c], c
    return km

tours = []
for c in range(1, len(P)):
    options = [(2 * D[0][c], None, [c])]                         # a truck of his own
    for k, old in enumerate(tours):
        for i in range(len(old) + 1):
            new = old[:i] + [c] + old[i:]
            if follow(new) is not None:
                options.append((follow(new) - follow(old), k, new))
    extra, k, new = min(options, key=lambda o: o[0])
    if k is None:
        tours.append(new)
    else:
        tours[k] = new

for r in tours:
    print(round(follow(r), 1), r)
print(len(tours), "trucks,", round(sum(follow(r) for r in tours), 1), "km")`, check: R`
assert follow([1]) is not None and follow([1, 3]) is None, "Place 3 closes long before place 1 opens. start = max(opens[c], clock + D[here][c])"
assert len(tours) == 3 and abs(sum(follow(r) for r in tours) - 191.3) < .01`, hint: '<code>max(opens[c], clock + D[here][c])</code>', answer: R`import pandas as pd

t = pd.read_csv("clock.csv")
P = list(zip(t["x"], t["y"]))
need, opens, closes, work = (list(t[c]) for c in ("need", "open", "close", "service"))
D = [[int(10 * ((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2) ** 0.5) / 10 for q in P] for p in P]

def follow(tour):
    if sum(need[c] for c in tour) > 200:
        return None
    clock, here, km = 0, 0, 0
    for c in tour + [0]:
        start = max(opens[c], clock + D[here][c])                # you arrive, and perhaps you wait
        if start > closes[c]:
            return None
        km += D[here][c]
        clock, here = start + work[c], c
    return km

tours = []
for c in range(1, len(P)):
    options = [(2 * D[0][c], None, [c])]                         # a truck of his own
    for k, old in enumerate(tours):
        for i in range(len(old) + 1):
            new = old[:i] + [c] + old[i:]
            if follow(new) is not None:
                options.append((follow(new) - follow(old), k, new))
    extra, k, new = min(options, key=lambda o: o[0])
    if k is None:
        tours.append(new)
    else:
        tours[k] = new

for r in tours:
    print(round(follow(r), 1), r)
print(len(tours), "trucks,", round(sum(follow(r) for r in tours), 1), "km")`, done: 'Make the windows shorter and look at what happens: <code>closes = [o + (c - o) // 4 for o, c in zip(opens, closes)]</code> before the function, but keep <code>closes[0] = 1236</code> for the depot. And make them open all day: then you see how much these promises cost.' },
    { wait: 60, task: 'The square root law. Random towns of 100 km², tours with nearest neighbor and 2-opt. What is <code>k</code> in $L = k \\sqrt{nA}$?', start: R`import random

def tour_length(P):
    n = len(P)
    D = [[((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2) ** 0.5 for q in P] for p in P]
    t, left = [0], set(range(1, n))
    while left:
        t.append(min(left, key=lambda j: D[t[-1]][j]))
        left.remove(t[-1])
    better = True
    while better:
        better = False
        for i in range(n - 1):
            for j in range(i + 2, n if i else n - 1):
                a, b, c, d = t[i], t[i + 1], t[j], t[(j + 1) % n]
                if D[a][c] + D[b][d] < D[a][b] + D[c][d] - 1e-9:
                    t[i + 1:j + 1] = reversed(t[i + 1:j + 1])
                    better = True
    return sum(D[t[i - 1]][t[i]] for i in range(n))

r = random.Random(7)
AREA = 100
def mean_length(n, towns=20):
    return sum(tour_length([(10 * r.random(), 10 * r.random()) for _ in range(n)]) for _ in range(towns)) / towns

def k(n, L):
    return

for n in (10, 20, 40, 80):
    L = mean_length(n)
    print(f"{n:3} customers: {L:5.1f} km,  {L / n:.2f} km per customer,  k = {k(n, L):.2f}")`, check: R`
assert abs(k(25, 50) - 1) < 1e-9, "k = L / sqrt(n * A)"`, hint: '<code>L / (n * AREA) ** 0.5</code>', answer: R`import random

def tour_length(P):
    n = len(P)
    D = [[((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2) ** 0.5 for q in P] for p in P]
    t, left = [0], set(range(1, n))
    while left:
        t.append(min(left, key=lambda j: D[t[-1]][j]))
        left.remove(t[-1])
    better = True
    while better:
        better = False
        for i in range(n - 1):
            for j in range(i + 2, n if i else n - 1):
                a, b, c, d = t[i], t[i + 1], t[j], t[(j + 1) % n]
                if D[a][c] + D[b][d] < D[a][b] + D[c][d] - 1e-9:
                    t[i + 1:j + 1] = reversed(t[i + 1:j + 1])
                    better = True
    return sum(D[t[i - 1]][t[i]] for i in range(n))

r = random.Random(7)
AREA = 100
def mean_length(n, towns=20):
    return sum(tour_length([(10 * r.random(), 10 * r.random()) for _ in range(n)]) for _ in range(towns)) / towns

def k(n, L):
    return L / (n * AREA) ** 0.5

for n in (10, 20, 40, 80):
    L = mean_length(n)
    print(f"{n:3} customers: {L:5.1f} km,  {L / n:.2f} km per customer,  k = {k(n, L):.2f}")`, done: 'Your numbers are a little larger than the table in the text, because 2-opt alone is some percent too long. For planning this is even better: your drivers do not drive perfect tours either.' },
    { task: 'What do free time windows cost? Write the way per parcel. The depot is <code>r</code> km away, <code>w</code> windows share the parcels of a day.', start: R`import pandas as pd

def km_per_parcel(N, w=1, A=400, C=120, r=12):
    """N parcels a day, w windows, area A km2, C parcels per truck, depot r km away"""
    return

def cost_per_parcel(N, w=1, per_km=9, per_hour=70, speed=20, door=3):
    """thousand VND. door: minutes per stop"""
    km = km_per_parcel(N, w)
    return per_km * km + per_hour * (km / speed + door / 60)

table = pd.DataFrame({w: [cost_per_parcel(N, w) for N in (500, 1000, 2000, 4000, 8000)] for w in (1, 2, 4, 8)}, index=[500, 1000, 2000, 4000, 8000])
print("cost per parcel, thousand VND (columns: windows a day)")
print(table.round(1))
print("km per parcel, 2,000 parcels:", [round(km_per_parcel(2000, w), 2) for w in (1, 2, 4, 5, 8)])`, check: R`
assert abs(km_per_parcel(2000) - 0.4549) < .001, f"{km_per_parcel(2000)}. 2 r / C + 0.57 sqrt(A w / N)"
assert abs(km_per_parcel(2000, 4) - km_per_parcel(500, 1)) < 1e-9`, hint: '<code>2 * r / C + 0.57 * (A * w / N) ** 0.5</code>', answer: R`import pandas as pd

def km_per_parcel(N, w=1, A=400, C=120, r=12):
    """N parcels a day, w windows, area A km2, C parcels per truck, depot r km away"""
    return 2 * r / C + 0.57 * (A * w / N) ** 0.5

def cost_per_parcel(N, w=1, per_km=9, per_hour=70, speed=20, door=3):
    """thousand VND. door: minutes per stop"""
    km = km_per_parcel(N, w)
    return per_km * km + per_hour * (km / speed + door / 60)

table = pd.DataFrame({w: [cost_per_parcel(N, w) for N in (500, 1000, 2000, 4000, 8000)] for w in (1, 2, 4, 8)}, index=[500, 1000, 2000, 4000, 8000])
print("cost per parcel, thousand VND (columns: windows a day)")
print(table.round(1))
print("km per parcel, 2,000 parcels:", [round(km_per_parcel(2000, w), 2) for w in (1, 2, 4, 5, 8)])`, done: 'Read the table along the diagonal: twice as many windows and twice as many parcels cost the same. And look at the 3 minutes at the door. In a dense city they are a large part of the cost. A parcel box at the corner of the street can save more than the best algorithm.' }],
  drills: [
    /* Part 1: 0-3 */
    { s: 'How many tours?', make: r => { const n = r.int(3, 10), t = r.int(0, 1), f = k => k < 2 ? 1 : k * f(k - 1); return { q: `A truck starts at the depot, visits ${n} customers and comes back. ${t ? `It always goes to customer 1 first. How many different orders are there for the others?` : 'How many different tours are there, if the direction does not matter?'}`, num: t ? f(n - 1) : f(n) / 2, tol: .01, hint: t ? `${n - 1} customers in any order.` : 'All orders, divided by two.', steps: [t ? `$${n - 1}! = ${f(n - 1)}$` : `$${n}! / 2 = ${f(n) / 2}$`] }; } },
    ...[['The length of a tour', 0], ['Always to the nearest', 1], ['The best tour for four', 2]].map(([s, w]) => ({ s, make: r => { const n = w === 2 ? 4 : 5, N = 'DABCE'.slice(0, n).split(''); let M; do { M = N.map(() => N.map(() => 0)); for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) M[i][j] = M[j][i] = r.int(3, 40); } while (w === 1 && N.some((_, i) => new Set(M[i]).size < n)); const T = `Distances: ${N.flatMap((a, i) => N.slice(i + 1).map((b, j) => `${a}${b} ${M[i][i + 1 + j]}`)).join(', ')}.`, L = t => long(t, M), name = t => [...t, 0].map(i => N[i]).join('–'); if (w === 0) { const p = r.pick(orders([1, 2, 3, 4])), t = [0, ...p]; return { q: `${T} How long is the tour ${name(t)}?`, num: L(t), tol: .01, hint: 'Do not forget the way home.', steps: [`$${t.map((x, i) => M[x][t[(i + 1) % n]]).join(' + ')} = ${L(t)}$`] }; } if (w === 1) { const t = nearest(0, M); return { q: `${T} Start in D and always go to the nearest open place. How long is the tour, with the way home?`, num: L(t), tol: .01, hint: 'Write down the order first.', steps: [`Order: ${name(t)}`, `$${t.map((x, i) => M[x][t[(i + 1) % n]]).join(' + ')} = ${L(t)}$`] }; } const A = [[0, 1, 2, 3], [0, 1, 3, 2], [0, 2, 1, 3]]; return { q: `${T} How long is the shortest tour through all four places?`, num: Math.min(...A.map(L)), tol: .01, hint: 'There are only three tours.', steps: A.map(t => `${name(t)}: ${L(t)}`) }; } })),
    /* Part 2: 4-8 */
    { s: 'Untie a knot', make: r => { const v = Array.from({ length: 4 }, () => r.int(5, 60)); return { q: `A tour uses the roads a–b (${v[0]} km) and c–d (${v[1]} km). You exchange them for a–c (${v[2]} km) and b–d (${v[3]} km). How many km do you win? (Negative: you lose.)`, num: v[0] + v[1] - v[2] - v[3], tol: .01, hint: 'Old roads minus new roads.', steps: [`$${v[0]} + ${v[1]} - ${v[2]} - ${v[3]} = ${v[0] + v[1] - v[2] - v[3]}$`] }; } },
    { s: 'Move one stop', make: r => { const pu = r.int(5, 40), un = r.int(5, 40), pn = r.int(Math.abs(pu - un) + 1, pu + un), iu = r.int(5, 40), uj = r.int(5, 40), ij = r.int(Math.abs(iu - uj) + 1, iu + uj), g = pu + un - pn - (iu + uj - ij); return { q: `Stop u lies between p and n: p–u ${pu}, u–n ${un}, p–n ${pn} km. You put it between i and j: i–u ${iu}, u–j ${uj}, i–j ${ij} km. How many km shorter does the tour become? (Negative: longer.)`, num: g, tol: .01, hint: 'Saved here minus paid there.', steps: [`Saved: $${pu} + ${un} - ${pn} = ${pu + un - pn}$`, `Paid: $${iu} + ${uj} - ${ij} = ${iu + uj - ij}$`, `Together ${g}`] }; } },
    { s: 'How far above the best?', make: r => { const b = r.int(400, 9000), t = Math.round(b * (1 + r.int(5, 300) / 1000)); return { q: `The best tour is known: ${fmt(b)}. Your tour has ${fmt(t)}. How many percent is it longer?`, num: 100 * (t / b - 1), tol: .06, hint: 'Divide by the best one.', steps: [`$${t} / ${b} - 1 = ${fmt(100 * (t / b - 1), 1)}\\%$`] }; } },
    { s: 'How many exchanges are there?', make: r => { const n = r.int(6, 120); return { q: `A tour has ${n} places, so ${n} roads. An exchange (2-opt) needs two roads that are not neighbors. How many pairs are there?`, num: n * (n - 3) / 2, tol: .01, hint: `Each road has ${n - 3} partners. Each pair is counted twice.`, steps: [`$${n} \\cdot ${n - 3} / 2 = ${fmt(n * (n - 3) / 2)}$`] }; } },
    { s: 'A crossing on paper', make: r => { const T = r.pick([[3, 4], [6, 8], [5, 12], [8, 15], [9, 12], [12, 16], [15, 20], [7, 24], [20, 21], [10, 24], [18, 24], [16, 30]]), [w, h] = r.int(0, 1) ? T : T.slice().reverse(), d = Math.hypot(w, h); return { q: `Four places are the corners of a rectangle, ${w} km wide and ${h} km high. A tour uses two sides of ${w} km and both diagonals. How many km shorter is the tour around the rectangle?`, num: 2 * d - 2 * h, tol: .01, hint: 'The diagonals become the two other sides.', steps: [`Diagonal: $\\sqrt{${w}^2 + ${h}^2} = ${d}$`, `$2 \\cdot ${d} - 2 \\cdot ${h} = ${2 * d - 2 * h}$`] }; } },
    /* Part 3: 9-13 */
    ...[['The cheapest tree', 0], ['Two roads per place', 1]].map(([s, w]) => ({ s, make: r => { const N = 'ABCDE'.split(''), M = N.map(() => N.map(() => 0)); for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) M[i][j] = M[j][i] = r.int(2, 40); const T = N.flatMap((a, i) => N.slice(i + 1).map((b, j) => `${a}${b} ${M[i][i + 1 + j]}`)).join(', '); if (w) { const two = N.map((_, i) => M[i].filter((_, j) => j !== i).sort((a, b) => a - b).slice(0, 2)); return { q: `Distances: ${T}. Calculate the lower limit "two shortest roads per place, all together, divided by two".`, num: sum(two.flat()) / 2, tol: .01, hint: 'For each place, take its two shortest roads.', steps: [two.map((p, i) => `${N[i]}: ${p.join(' + ')}`).join(', '), `$${sum(two.flat())} / 2 = ${fmt(sum(two.flat()) / 2, 1)}$`] }; } const I = [0], E = []; while (I.length < 5) { let b = null; I.forEach(i => N.forEach((_, j) => { if (!I.includes(j) && (!b || M[i][j] < M[b[0]][b[1]])) b = [i, j]; })); E.push(b); I.push(b[1]); } const v = sum(E.map(([i, j]) => M[i][j])); return { q: `Distances: ${T}. How long is the cheapest tree that connects all five places?`, num: v, tol: .01, hint: 'Start in A and always add the shortest road to a new place.', steps: [E.map(([i, j]) => `${N[i]}${N[j]} ${M[i][j]}`).join(', '), `Together ${v}`] }; } })),
    { s: 'What do you know for sure?', make: r => { const f = r.int(300, 8000), t = Math.round(f * (1 + r.int(2, 250) / 1000)); return { q: `A lower limit is ${fmt(f)}, and your tour has ${fmt(t)}. At most how many percent is your tour longer than the best one?`, num: 100 * (t / f - 1), tol: .06, hint: 'The best tour is at least as long as the limit.', steps: [`$${t} / ${f} - 1 = ${fmt(100 * (t / f - 1), 1)}\\%$`] }; } },
    { s: 'Is the rule broken?', make: r => { const k = r.int(3, 7), v = Array.from({ length: r.int(k - 1, k + 1) }, () => r.pick([1, 1, 1, .5])), s = sum(v); return { q: `In a group of ${k} places, the roads inside have the values ${v.map(x => fmt(x, x % 1 ? 1 : 0)).join(', ')}. The rule says: at most (number of places − 1). By how much is it broken? (0, if it holds.)`, num: Math.max(0, s - (k - 1)), tol: .01, hint: `The limit is ${k - 1}.`, steps: [`Sum: ${fmt(s, s % 1 ? 1 : 0)}`, `$\\max(0,\\ ${plain(s, 1)} - ${k - 1}) = ${fmt(Math.max(0, s - k + 1), 1)}$`] }; } },
    { s: 'How large is the model?', make: r => { const n = r.int(10, 300), w = r.int(0, 1); return { q: `${n} places. ${w ? 'How many variables has the model with one number for each pair of places?' : 'How many numbers are 1 in the answer, if it is one closed tour?'}`, num: w ? n * (n - 1) / 2 : n, tol: .01, hint: w ? 'Pairs: n(n − 1)/2' : 'A closed tour has as many roads as places.', steps: [w ? `$${n} \\cdot ${n - 1} / 2 = ${fmt(n * (n - 1) / 2)}$` : `${n}`] }; } },
    /* Part 4: 14-18 */
    { s: 'The saving of a pair', make: r => { const a = r.int(5, 80), b = r.int(5, 80), d = r.int(Math.abs(a - b), a + b); return { q: `Customer i is ${a} km from the depot, customer j ${b} km. Between them are ${d} km. How many km do you save if one truck visits both?`, num: a + b - d, tol: .01, hint: '$d_{0i} + d_{0j} - d_{ij}$', steps: [`$${a} + ${b} - ${d} = ${a + b - d}$`] }; } },
    { s: 'After three joins', make: r => { const d = Array.from({ length: 4 }, () => r.int(10, 60)), e = [0, 1, 2].map(i => r.int(Math.abs(d[i] - d[i + 1]) + 1, d[i] + d[i + 1])), all = 2 * sum(d), t = d[0] + sum(e) + d[3]; return { q: `Four customers are ${d.join(', ')} km from the depot. The roads 1–2, 2–3, 3–4 have ${e.join(', ')} km. First each customer has his own truck. Then one truck drives 1–2–3–4. How many km are saved in all?`, num: all - t, tol: .01, hint: 'Three savings, or before minus after.', steps: [`Before: ${all}`, `After: $${d[0]} + ${e.join(' + ')} + ${d[3]} = ${t}$`, `Saved: ${all - t}`] }; } },
    { s: 'How many trucks at least?', make: r => { const q = Array.from({ length: r.int(6, 10) }, () => r.int(5, 45)), C = r.int(50, 100); return { q: `Customers need ${q.join(', ')} boxes. A truck carries ${C}. How many trucks do you need at least, if you only look at the sum?`, num: Math.ceil(sum(q) / C), tol: .01, hint: 'Round up.', steps: [`Sum ${sum(q)}`, `$${sum(q)} / ${C} = ${fmt(sum(q) / C, 2)}$, so ${Math.ceil(sum(q) / C)}`] }; } },
    { s: 'May they be joined?', make: r => { const A = [r.int(1, 9), r.int(11, 19), r.int(21, 29)], B = [r.int(31, 39), r.int(41, 49)], qa = r.int(20, 70), qb = r.int(20, 70), i = r.pick(A), j = r.pick(B), s = r.int(5, 60), ok = i !== A[1] && qa + qb <= 100; return { q: `Trip 1 visits ${A.join(', ')} in this order (${qa} boxes), trip 2 visits ${B.join(', ')} (${qb} boxes). A truck carries 100. The next pair on the list is ${i} and ${j}, with a saving of ${s}. How many km does the rule save now? (0, if the join is not allowed.)`, num: ok ? s : 0, tol: .01, hint: 'Are both at an end of their trip? Does the load fit?', steps: [i === A[1] ? `${i} is in the middle of its trip` : 'Both are at an end', `Load: ${qa + qb}`, ok ? `Allowed: ${s}` : 'Not allowed: 0'] }; } },
    { s: 'The best plan for three', make: r => { const d = [r.int(10, 50), r.int(10, 50), r.int(10, 50)], e = [[0, 1], [0, 2], [1, 2]].map(([i, j]) => r.int(Math.abs(d[i] - d[j]) + 1, d[i] + d[j])), q = [r.int(20, 60), r.int(20, 60), r.int(20, 60)], P = [['each alone', 2 * sum(d), 1]]; [[0, 1, 2], [0, 2, 1], [1, 2, 0]].forEach(([i, j, k], x) => P.push([`${i + 1} with ${j + 1}, ${k + 1} alone`, d[i] + e[x] + d[j] + 2 * d[k], q[i] + q[j] <= 100])); const all = Math.min(d[0] + e[0] + e[2] + d[2], d[0] + e[1] + e[2] + d[1], d[1] + e[0] + e[1] + d[2]); P.push(['all three', all, sum(q) <= 100]); const v = Math.min(...P.filter(p => p[2]).map(p => p[1])); return { q: `Three customers, ${d.join(', ')} km from the depot. Between them: 1–2 ${e[0]}, 1–3 ${e[1]}, 2–3 ${e[2]} km. They need ${q.join(', ')} boxes, and a truck carries 100. How many km does the best plan have?`, num: v, tol: .01, hint: 'Alone, in pairs, or all three. Which ones fit?', steps: [P.map(p => `${p[0]}: ${p[2] ? p[1] : 'does not fit'}`).join('; '), `Best: ${v}`] }; } },
    /* Part 5: 19-23 */
    ...[['When does he arrive?', 0], ['How long does he wait?', 1]].map(([s, w]) => ({ s, make: r => { const n = 4, d = Array.from({ length: n }, () => r.int(5, 40)), o = Array.from({ length: n }, (_, i) => r.int(0, 3) ? r.int(i * 25, i * 45 + 20) : 0), k = r.pick([5, 10, 15]); let t = 0, wait = 0, a = 0; const L = d.map((x, i) => { a = t + x; const z = Math.max(a, o[i]); wait += z - a; t = z + k; return `stop ${i + 1}: arrives ${a}, starts ${z}`; }); return { q: `A truck leaves at minute 0. The ways to the next stop take ${d.join(', ')} minutes. The stops open at minute ${o.join(', ')}. Each visit takes ${k} minutes. ${w ? 'How many minutes does the truck wait in all?' : 'At which minute does the work at the last stop begin?'}`, num: w ? wait : t - k, tol: .01, hint: 'start = max(opens, arrival)', steps: [L.join('; '), w ? `Waiting: ${wait}` : `Last start: ${t - k}`] }; } })),
    { s: 'How late may he leave?', make: r => { const d = Array.from({ length: 3 }, () => r.int(5, 35)), k = r.pick([5, 10, 15]), a = [d[0], d[0] + k + d[1], d[0] + k + d[1] + k + d[2]], c = a.map(x => x + r.int(5, 60)), v = Math.min(...c.map((x, i) => x - a[i])); return { q: `Ways ${d.join(', ')} minutes, ${k} minutes per visit, all stops are open from the beginning. They close at minute ${c.join(', ')} (the visit must begin before). If the truck leaves at minute 0, it is always on time. At which minute can it leave at the latest?`, num: v, tol: .01, hint: 'For each stop: closing time minus arrival.', steps: [`Arrivals: ${a.join(', ')}`, `Air: ${c.map((x, i) => x - a[i]).join(', ')}`, `Smallest: ${v}`] }; } },
    { s: 'The cheapest place', make: r => { const n = 4, h = Array.from({ length: n }, () => r.int(8, 40)), u = Array.from({ length: n }, () => r.int(5, 40)), N = ['D', 'A', 'B', 'C'], e = h.map((x, i) => u[i] + u[(i + 1) % n] - x); return { q: `A tour D–A–B–C–D has the roads ${h.map((x, i) => `${N[i]}${N[(i + 1) % n]} ${x}`).join(', ')} km. A new customer U is ${u.map((x, i) => `${x} km from ${N[i]}`).join(', ')}. How many km longer does the tour become, if you insert him at the best place?`, num: Math.min(...e), tol: .01, hint: 'For each road: way to U, way from U, minus the road.', steps: [e.map((x, i) => `${N[i]}${N[(i + 1) % n]}: ${u[i]} + ${u[(i + 1) % n]} − ${h[i]} = ${x}`).join('; '), `Smallest: ${Math.min(...e)}`] }; } },
    { s: 'How many stops in a day?', make: r => { const H = r.int(6, 9), out = r.int(10, 40), w = r.int(3, 9), k = r.int(2, 8); return { q: `A driver works ${H} hours. The way to the area and back takes ${out} minutes each. From door to door he needs ${w} minutes, and each visit takes ${k}. How many stops can he do? (${w} minutes also before the first one.)`, num: Math.floor((H * 60 - 2 * out) / (w + k)), tol: .01, hint: 'What is left after the way out and back?', steps: [`Left: $${H * 60} - ${2 * out} = ${H * 60 - 2 * out}$ minutes`, `$/ ${w + k} = ${fmt((H * 60 - 2 * out) / (w + k), 2)}$, rounded down`] }; } },
    /* Part 6: 24-27 */
    { s: 'A tour without a map', make: r => { const n = r.int(20, 90), A = r.int(20, 600), k = r.pick([.8, .85]); return { q: `${n} customers in an area of ${A} km². Estimate the length of the tour with $L = ${plain(k, 2)}\\sqrt{nA}$ (km).`, num: k * root(n * A), tol: .2, hint: 'Multiply, take the root, multiply.', steps: [`$\\sqrt{${n} \\cdot ${A}} = ${fmt(root(n * A), 1)}$`, `$\\cdot ${plain(k, 2)} = ${fmt(k * root(n * A), 1)}$`] }; } },
    { s: 'The kilometers of a fleet', make: r => { const N = r.int(5, 60) * 100, C = r.int(50, 160), d = r.int(5, 40), A = r.int(50, 900); return { q: `${fmt(N)} parcels a day, ${C} per truck, the area of ${A} km² is ${d} km away. How many km does the fleet drive, with $2r\\frac{N}{C} + 0.57\\sqrt{NA}$?`, num: 2 * d * N / C + .57 * root(N * A), tol: 2, hint: 'Two parts: out and back, and from door to door.', steps: [`Out and back: ${fmt(2 * d * N / C)}`, `Door to door: ${fmt(.57 * root(N * A))}`, `Together ${fmt(2 * d * N / C + .57 * root(N * A))}`] }; } },
    { s: 'If you win customers', make: r => { const f = r.pick([1.44, 1.69, 2, 2.25, 3, 4, 6.25, 9]), k = r.int(3, 20) * 10, w = r.int(0, 1); return { q: `The way from door to door is ${k / 100} km per parcel. The number of parcels in the same area becomes ${plain(f, 2)} times as large. ${w ? 'How many percent shorter is this way per parcel?' : 'How long is it now per parcel (km)?'}`, num: w ? 100 * (1 - 1 / root(f)) : k / 100 / root(f), tol: w ? .2 : .005, hint: `Divide by $\\sqrt{${plain(f, 2)}}$.`, steps: [`$\\sqrt{${plain(f, 2)}} = ${fmt(root(f), 3)}$`, w ? `$1 - 1 / ${plain(root(f), 3)} = ${fmt(100 * (1 - 1 / root(f)), 1)}\\%$` : `${fmt(k / 100 / root(f), 3)} km`] }; } },
    { s: 'The price of windows', make: r => { const o = r.int(5, 40) / 100, l = r.int(10, 60) / 100, w = r.int(2, 8); return { q: `Per parcel: ${fmt(o, 2)} km out and back, ${fmt(l, 2)} km from door to door. Now ${w} time windows share the parcels of a day equally. How many km per parcel are needed?`, num: o + l * root(w), tol: .01, hint: `Only the second part grows, by $\\sqrt{${w}}$.`, steps: [`$${plain(o, 2)} + ${plain(l, 2)} \\cdot ${plain(root(w), 3)} = ${fmt(o + l * root(w), 2)}$`] }; } },
    /* Part 7: 28-31 */
    { s: 'A small number, many times', make: r => { const D = r.int(20, 900), k = r.int(5, 60) / 10, d = r.int(24, 30) * 10, c = r.int(6, 15); return { q: `${D} drivers save ${fmt(k, 1)} km a day each, on ${d} days a year. A km costs ${c} thousand VND. How many million VND is this per year?`, num: D * k * d * c / 1000, tol: D * k * d * c / 1e6, hint: 'Multiply everything.', steps: [`Km a year: ${fmt(D * k * d)}`, `$\\cdot ${c} = ${fmt(D * k * d * c / 1000)}$ million`] }; } },
    { s: 'What does a parcel cost?', make: r => { const km = r.int(40, 150), h = r.int(6, 10), ck = r.int(6, 12), ch = r.int(5, 11) * 10, n = r.int(60, 180); return { q: `A tour has ${km} km and takes ${h} hours. A km costs ${ck} thousand VND, an hour ${ch} thousand. The truck delivers ${n} parcels. What does one parcel cost, in thousand VND?`, num: (km * ck + h * ch) / n, tol: .05, hint: 'All costs of the tour, divided by the parcels.', steps: [`$${km} \\cdot ${ck} + ${h} \\cdot ${ch} = ${fmt(km * ck + h * ch)}$`, `$/ ${n} = ${fmt((km * ck + h * ch) / n, 2)}$`] }; } },
    { s: 'Whose tour is better?', make: r => { const k1 = r.int(60, 100), k2 = k1 + r.int(3, 15), h1 = r.int(75, 95) / 10, h2 = Math.round((h1 - r.int(-3, 8) / 10) * 10) / 10, ck = r.int(6, 12), ch = r.int(6, 12) * 10, a = k1 * ck + h1 * ch, b = k2 * ck + h2 * ch; return { q: `The tour of the computer has ${k1} km and takes ${fmt(h1, 1)} hours. The tour of the driver has ${k2} km and takes ${fmt(h2, 1)} hours. A km costs ${ck} thousand VND, an hour ${ch}. How much cheaper is the tour of the driver, in thousand VND? (Negative: more expensive.)`, num: a - b, tol: .5, hint: 'Kilometers and hours together.', steps: [`Computer: ${fmt(a)}`, `Driver: ${fmt(b)}`, `Difference ${fmt(a - b)}`] }; } },
    { s: 'How many more stops?', make: r => { const n = r.int(80, 150), w = r.int(18, 40) / 10, k = r.int(15, 40) / 10, s = r.int(1, Math.floor(w * 5)) / 10, T = n * (w + k); return { q: `A driver does ${n} stops, with ${fmt(w, 1)} minutes of driving and ${fmt(k, 1)} minutes at the door for each. A better plan saves ${fmt(s, 1)} minutes of driving per stop. How many more stops fit into the same time (whole number)?`, num: Math.floor(T / (w + k - s) + 1e-9) - n, tol: .01, hint: 'All minutes, divided by the new time per stop.', steps: [`Minutes: ${fmt(T, 1)}`, `$/ ${plain(w + k - s, 1)} = ${fmt(T / (w + k - s), 1)}$`, `${Math.floor(T / (w + k - s) + 1e-9) - n} more`] }; } }],
  quiz: [
    { q: 'Why does nobody test all tours for 30 customers?', opts: [['There are 10³² of them', 'Every new customer multiplies the number.'], ['It is forbidden by the solver', 'It would be allowed. It takes too long.'], ['The best tour is already known', 'For your customers of today, it is not.']] },
    { q: 'What is the weakness of "always to the nearest"?', opts: [['Places that were left behind must be collected at the end', 'The last roads are long.'], ['It needs too much time', 'It is one of the fastest rules.'], ['It visits places twice', 'Each place once.']] },
    { q: 'Roads a–b 30 and c–d 25 become a–c 18 and b–d 22. How many km do you win?', num: 15, tol: .01, hint: '30 + 25 − …', why: '55 − 40 = 15' },
    { q: 'What does it mean if 2-opt finds nothing any more?', opts: [['No single exchange helps, but a better tour can exist', 'A valley.'], ['The tour is the best one', 'In Berlin it was still 4% too long.'], ['The program must start again from zero', 'You can also use other moves.']] },
    { q: 'What do you need to prove that a tour is the best one?', opts: [['A lower limit that is as high as the tour', 'For Berlin: a model with four additional rules.'], ['A second program with the same answer', 'Both can be stuck.'], ['A tour without crossings', 'Many tours have none.']] },
    { q: 'How did Dantzig, Fulkerson and Johnson handle the millions of rules?', opts: [['They added only the ones that the last answer had broken', 'A few were enough.'], ['They wrote down all of them', 'Nobody can.'], ['They left them all out', 'Then the answer falls into pieces.']] },
    { q: 'Two customers, 40 and 35 km from the depot, 10 km apart. What is the saving?', num: 65, tol: .01, hint: '40 + 35 − 10', why: '65 km' },
    { q: 'Which pairs are at the top of the savings list?', opts: [['Far from the depot and close to each other', 'They save almost a whole trip.'], ['Close to the depot', 'There is little to save.'], ['On opposite sides of the depot', 'The saving is almost zero.']] },
    { q: 'A stop opens at minute 60. The truck arrives at minute 45, and the visit takes 10. When does the truck leave?', num: 70, tol: .01, hint: 'max', why: 'max(60, 45) + 10 = 70' },
    { q: 'The customers in the same city become four times as many. How many times as long is the tour?', num: 2, tol: .01, hint: '√4', why: 'And the way per customer is halved.' },
    { q: 'Why are free time windows so expensive?', opts: [['Each window has only a part of the customers, but the same city', 'The density falls.'], ['The drivers must look at the clock', 'This costs little.'], ['The parcels become heavier', 'They do not.']] },
    { q: 'Why did UPS want tours that look like yesterday?', opts: [['Drivers who know their route are faster', 'Knowledge is worth more than a mile.'], ['The computer could not calculate new ones', 'It does it every day.'], ['The customers asked for it', 'They do not see the tour.']] },
    { q: 'A driver does not follow the plan. What do you do first?', opts: [['Ask him why, and write it down as data', 'Often the model does not know something.'], ['Force him with GPS', 'Then you learn nothing.'], ['Give up the plan', 'Test it first.']] }],
  handoff: ['t15', 'You have used prices as proofs in R3, R5, R6, and now a model that begins with too few rules. Behind all of them stands one idea: a rule has a price, and at the best point everything is in balance. T15 shows this idea for curves and not only for straight lines, and it carries the name of Lagrange.'],
  figs: {
    tour(b) { figure(b, '52 places in Berlin', 'Click a place to begin there. Red: what the last step has changed.'); let t = nearest(0, BD), mark = [], note = 'Nearest neighbor from place 0.'; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 380, w => { const k = Math.min((w - 24) / 1740, 356 / 1175), x0 = (w - 1740 * k) / 2, ky = Math.min(k * 1.4, 356 / 1175), y0 = 190 + 588 * ky, X = p => x0 + p[0] * k, Y = p => y0 - p[1] * ky, L = (a, c, m) => `<path d="M${X(Berlin[a]).toFixed(1)} ${Y(Berlin[a]).toFixed(1)}L${X(Berlin[c]).toFixed(1)} ${Y(Berlin[c]).toFixed(1)}" stroke="var(--${m ? 'hot' : 'teal'})" stroke-width="${m ? 4 : 2.2}" stroke-linecap="round"/>`, hot = (a, c) => mark.some(m => m[0] === a && m[1] === c || m[0] === c && m[1] === a); return t.map((a, i) => { const c = t[(i + 1) % t.length]; return L(a, c, hot(a, c)); }).join('') + Berlin.map((p, i) => `<g role="button" tabindex="0" data-p="${i}" aria-label="Start at place ${i}" style="cursor:pointer"><circle cx="${X(p)}" cy="${Y(p)}" r="9" fill="transparent"/><circle cx="${X(p)}" cy="${Y(p)}" r="${i === t[0] ? 6 : 3.6}" fill="var(--${i === t[0] ? 'hot' : 'navy'})"/></g>`).join(''); }, 'Points and a closed tour', true), go = () => { draw(); const v = long(t, BD); say.innerHTML = `${note} Length <b>${fmt(v)}</b>, ${v === 7542 ? '<b>the best tour.</b>' : `${pc(v / 7542 - 1, 1)} longer than the best one.`}`; }, set = (n, tx) => { const old = new Set(t.map((a, i) => [a, t[(i + 1) % t.length]].sort((x, y) => x - y).join())); mark = n.map((a, i) => [a, n[(i + 1) % n.length]]).filter(e => !old.has(e.slice().sort((x, y) => x - y).join())); t = n; note = tx; go(); }, bt = (s, f) => { const x = el(`<button type="button" class="go">${s}</button>`); x.onclick = f; return x; }, hit = e => { const g = e.target.closest('[data-p]'); if (!g || (e.key && e.key !== 'Enter' && e.key !== ' ')) return; if (e.key) e.preventDefault(); mark = []; t = nearest(+g.dataset.p, BD); note = `Nearest neighbor from place ${g.dataset.p}.`; go(); }; b.append(say); b.addEventListener('click', hit); b.addEventListener('keydown', hit); controls(b, bt('Untie one knot', () => { const f = flip(t, BD); f ? set(turn(t, f[1], f[2]), `Two roads exchanged, ${fmt(f[0])} shorter.`) : (mark = [], note = 'No exchange of two roads helps any more. Try to move a stop.', go()); }), bt('Move stops', () => { const f = shift(t, BD); f ? set(f[1], `One to three neighbors moved, ${fmt(f[0])} shorter.`) : (mark = [], note = 'No move helps. Try another start.', go()); }), bt('Until nothing helps', () => set(polish(t, BD), 'All steps at once.')), bt('The best tour', () => set(BerlinBest.slice(), 'The best tour of the world.'))); go(); },
    hand(b) { figure(b, 'Your tour', 'Start at the red depot and click all points. The way home is added at the end.'); let s = 3, P, D, best, t; const say = el('<p class="say" role="status"></p>'), fresh = () => { const g = Model.rng(s * 7919); P = [[50, 50]]; while (P.length < 13) { const p = [6 + g() * 88, 6 + g() * 88]; if (P.every(q => Math.hypot(q[0] - p[0], q[1] - p[1]) > 11)) P.push(p); } D = table(P, 0); best = shortest(D, 13); t = [0]; }; fresh(); const draw = plot(b, 340, w => { const k = Math.min(w - 30, 560) / 100, x0 = (w - 100 * k) / 2, X = p => x0 + p[0] * k, Y = p => 10 + p[1] * 3.2, done = t.length === P.length, path = (q, c, wd) => `<path d="M${q.map(i => X(P[i]).toFixed(1) + ' ' + Y(P[i]).toFixed(1)).join('L')}" fill="none" stroke="var(--${c})" stroke-width="${wd}" stroke-linejoin="round"/>`; return (done ? path([...best, best[0]], 'blue', 8) : '') + path(done ? [...t, 0] : t, 'teal', 3) + P.map((p, i) => `<g ${t.includes(i) ? '' : 'role="button" tabindex="0" style="cursor:pointer"'} data-p="${i}" aria-label="Place ${i}"><circle cx="${X(p)}" cy="${Y(p)}" r="15" fill="transparent"/><circle cx="${X(p)}" cy="${Y(p)}" r="${i ? 7 : 10}" fill="var(--${i ? t.includes(i) ? 'teal' : 'navy' : 'hot'})"/></g>`).join(''); }, 'Thirteen points. You connect them with clicks', true), go = () => { draw(); const v = long(t, D), m = long(best, D); say.innerHTML = t.length < P.length ? `${P.length - t.length} places are open.` : `Your tour: <b>${fmt(v, 1)}</b>. The computer: ${fmt(m, 1)} (blue). ${v < m + .01 ? '<b>You found the best tour!</b>' : `You are ${pc(v / m - 1, 1)} above it.`}`; }, hit = e => { const g = e.target.closest('[data-p]'); if (!g || (e.key && e.key !== 'Enter' && e.key !== ' ')) return; if (e.key) e.preventDefault(); const i = +g.dataset.p; if (!t.includes(i)) { t.push(i); go(); } }, bt = (x, f) => { const y = el(`<button type="button" class="go">${x}</button>`); y.onclick = f; return y; }; b.append(say); b.addEventListener('click', hit); b.addEventListener('keydown', hit); controls(b, bt('One step back', () => { if (t.length > 1) t.pop(); go(); }), bt('Again', () => { t = [0]; go(); }), bt('New places', () => { s++; fresh(); go(); })); go(); },
    pieces(b) { figure(b, 'Two rounds with the solver', 'First without any rule about pieces, then with four of them.'); let k = 0; const say = el('<p class="say" role="status"></p>'), G = (() => { const N = Berlin.map(() => []); BerlinLoose.forEach(([i, j]) => { N[i].push(j); N[j].push(i); }); const c = Array(52).fill(-1); let q = 0; for (let s = 0; s < 52; s++) { if (c[s] >= 0) continue; const Q = [s]; c[s] = q; for (const u of Q) N[u].forEach(v => { if (c[v] < 0) { c[v] = q; Q.push(v); } }); q++; } return c; })(), C = ['teal', 'hot', 'blue', 'navy'], draw = plot(b, 380, w => { const z = Math.min((w - 24) / 1740, 356 / 1175), x0 = (w - 1740 * z) / 2, zy = Math.min(z * 1.4, 356 / 1175), y0 = 190 + 588 * zy, X = p => x0 + p[0] * z, Y = p => y0 - p[1] * zy, E = k ? BerlinBest.map((a, i) => [a, BerlinBest[(i + 1) % 52], 1]) : BerlinLoose; return E.map(([i, j, v]) => `<path d="M${X(Berlin[i])} ${Y(Berlin[i])}L${X(Berlin[j])} ${Y(Berlin[j])}" stroke="var(--${k ? 'teal' : C[G[i]]})" stroke-width="3"${v < 1 ? ' stroke-dasharray="4 5"' : ''}/>`).join('') + Berlin.map((p, i) => `<circle cx="${X(p)}" cy="${Y(p)}" r="4" fill="var(--${k ? 'teal' : C[G[i]]})"/>`).join(''); }, 'Points in Berlin, connected in four pieces or in one tour', true), go = () => { draw(); say.innerHTML = k ? 'Four rules more: <b>7,542</b>. One closed tour, all numbers are 0 or 1. Nothing can be shorter.' : `Only "two roads per place": 7,163. ${new Set(G).size} pieces with ${[0, 1, 2, 3].map(i => G.filter(x => x === i).length).join(', ')} places. The dashed roads have the value ½.`; }; b.append(say); controls(b, seg('Model', [['0', 'Two roads per place'], ['1', 'And four rules']], '0', v => { k = +v; go(); })); go(); },
    save(b) { figure(b, 'From 31 trips to 5', 'Each step joins the two trips with the largest saving. Red: the new road.'); let k = 6, bst = 0; const say = el('<p class="say" role="status"></p>'), C = ['teal', 'blue', 'navy', 'hot', 'soft'], draw = plot(b, 380, w => { const z = Math.min((w - 24) / 100, 5.6), x0 = (w - 100 * z) / 2, X = i => x0 + Towns[i][0] * z, Y = i => 370 - Towns[i][1] * 3.65, T = bst ? TownsBest : SAVE[k][0], m = bst ? null : SAVE[k][1]; return T.map((r, i) => `<path d="M${[0, ...r, 0].map(c => X(c) + ' ' + Y(c)).join('L')}" fill="none" stroke="var(--${bst || k === SAVE.length - 1 ? C[i % 5] : 'teal'})" stroke-width="${r.length > 1 ? 3 : 1.2}" stroke-linejoin="round" opacity="${r.length > 1 ? 1 : .45}"${r.length > 1 ? ` data-go="${(3 + r.length * .8).toFixed(1)},ink,1,4.5"` : ''}/>`).join('') + (m && k < SAVE.length - 1 ? `<path d="M${X(m[1])} ${Y(m[1])}L${X(m[2])} ${Y(m[2])}" stroke="var(--hot)" stroke-width="5" stroke-linecap="round"/>` : '') + Towns.map((t, i) => i ? `<circle cx="${X(i)}" cy="${Y(i)}" r="${2 + root(t[2]) * .9}" fill="var(--ink)"/>` : `<rect x="${X(0) - 8}" y="${Y(0) - 8}" width="16" height="16" rx="4" fill="var(--hot)"/>`).join(''); }, 'A depot and 31 customers with trips', true), go = () => { draw(); if (bst) { say.innerHTML = `The best plan: 5 trips, <b>${fmt(fleet(TownsBest))} km</b>. Loads: ${TownsBest.map(r => sum(r.map(c => Towns[c][2]))).join(', ')} of 100.`; return; } const [T, m] = SAVE[k]; say.innerHTML = `${m ? `Join ${m[1]} and ${m[2]}: saves ${m[0]} km. ` : ''}<b>${T.length} trips, ${fmt(fleet(T))} km.</b>${k === SAVE.length - 1 ? ` Loads: ${T.map(r => sum(r.map(c => Towns[c][2]))).join(', ')} of 100.` : ''}`; }; b.append(say); controls(b, seg('Plan', [['0', 'Savings, step by step'], ['1', 'The best plan']], '0', v => { bst = +v; go(); }), range('Joins', { min: 0, max: SAVE.length - 1, value: k }, v => { k = v; go(); })); go(); },
    clock(b) { figure(b, 'A morning with a clock', 'Click the customers in your order. Dashed: driving, blue: waiting, green: work, red: too late.'); let t = SHORTM[0].slice(); const say = el('<p class="say" role="status"></p>'), rest = () => [1, 2, 3, 4, 5].filter(i => !t.includes(i)), draw = plot(b, 250, w => { const x0 = w < 500 ? 62 : 84, X = m => x0 + Math.min(m, 260) * (w - x0 - 12) / 260, c = t.length ? clock(t) : { o: [] }, at = Object.fromEntries(c.o.map(o => [o[0], o])); return [0, 60, 120, 180, 240].map(m => `<path d="M${X(m)} 6V214" stroke="var(--line)"/><text x="${X(m)}" y="234" text-anchor="middle">${hour(m)}</text>`).join('') + [1, 2, 3, 4, 5].map((i, n) => { const y = 10 + n * 41, m = MORNING[i], o = at[i]; return `<text x="${x0 - 8}" y="${y + 21}" text-anchor="end">${m[0]}</text><rect x="${X(m[3])}" y="${y + 4}" width="${X(m[4]) - X(m[3])}" height="26" rx="7" fill="var(--line)"/>` + (o ? (o[2] > o[1] ? `<rect x="${X(o[1])}" y="${y + 12}" width="${X(o[2]) - X(o[1])}" height="10" fill="var(--blue)"/>` : '') + `<rect x="${X(o[2])}" y="${y}" width="${X(o[2] + 10) - X(o[2])}" height="34" rx="4" fill="var(--${o[3] ? 'hot' : 'teal'})"/>` : ''); }).join('') + c.o.slice(1).map((o, n) => { const p = c.o[n], y = i => 10 + (i - 1) * 41 + 17; return `<path d="M${X(p[2] + 10)} ${y(p[0])}L${X(o[1])} ${y(o[0])}" stroke="var(--soft)" stroke-width="1.500" stroke-dasharray="4 4"/>`; }).join(''); }, 'Five rows with opening hours and the visits of the truck', true), pick = el(`<div class="seg" role="group" aria-label="Next customer">${[1, 2, 3, 4, 5].map(i => `<button type="button" data-k="${i}">${MORNING[i][0]}</button>`).join('')}</div>`), go = () => { draw(); $$('button', pick).forEach(x => { const n = t.indexOf(+x.dataset.k); x.setAttribute('aria-pressed', n >= 0); x.textContent = (n >= 0 ? n + 1 + '. ' : '') + MORNING[+x.dataset.k][0]; }); if (rest().length) { say.innerHTML = `${rest().length} customers are open.`; return; } const c = clock(t); say.innerHTML = `${c.drive} minutes of driving, ${c.wait} of waiting, back at ${hour(c.back)}. ${c.late ? `<b>${c.o.filter(o => o[3]).length} customers get their goods too late</b>, ${c.late} minutes in all.` : '<b>Everybody is on time.</b> This is the only order that works.'}`; }; pick.onclick = e => { const x = e.target.closest('button'); if (!x) return; const k = +x.dataset.k; if (!rest().length) t = []; if (!t.includes(k)) t.push(k); go(); }; const show = (s, r) => { const x = el(`<button type="button" class="go">${s}</button>`); x.onclick = () => { t = r.slice(); go(); }; return x; }; b.append(say); controls(b, pick, show('Shortest tour', SHORTM[0]), show('On time', GOODM[0])); go(); },
    root(b) { figure(b, 'Guess the length', 'Random customers in a town of 10 · 10 km. The curve is 0.71·√(nA)·(1 + 0.9/√n).'); let n = 20, s = 1; const say = el('<p class="say" role="status"></p>'), seen = [], F = m => .7124 * root(m * 100) * (1 + .9 / root(m)), mk = () => { const g = Model.rng(s * 7919 + n), P = Array.from({ length: n }, () => [g() * 10, g() * 10]), D = table(P, 0), t = shortest(D, 3); return [P, t, long(t, D)]; }; let now = mk(); const draw = plot(b, 300, w => { const [P, t] = now, z = Math.min(26, (w * .42 - 10) / 10), X = p => 8 + p[0] * z, Y = p => 20 + p[1] * z, W = w - 10 * z - 30, x0 = 10 * z + 66, fx = m => x0 + (m - 5) * (w - x0 - 14) / 75, fy = v => 262 - v * 3; return `<rect x="4" y="16" width="${10 * z + 8}" height="${10 * z + 8}" rx="10" fill="var(--line)" opacity=".5"/><path d="M${t.map(i => X(P[i]).toFixed(1) + ' ' + Y(P[i]).toFixed(1)).join('L')}Z" fill="none" stroke="var(--teal)" stroke-width="2.200"/>` + P.map(p => `<circle cx="${X(p)}" cy="${Y(p)}" r="3.200" fill="var(--navy)"/>`).join('') + [0, 25, 50, 75].map(v => `<path d="M${x0} ${fy(v)}H${w - 12}" stroke="var(--line)"/><text x="${x0 - 6}" y="${fy(v) + 4}" text-anchor="end">${v}</text>`).join('') + [20, 40, 80].map(v => `<text x="${fx(v)}" y="282" text-anchor="middle">${v}</text>`).join('') + `<text x="${x0}" y="22">km</text>` + `<path d="M${Array.from({ length: 76 }, (_, i) => fx(i + 5) + ' ' + fy(F(i + 5))).join('L')}" fill="none" stroke="var(--navy)" stroke-width="2.500"/>` + seen.map(([m, v]) => `<circle cx="${fx(m)}" cy="${fy(v)}" r="4" fill="var(--teal)" opacity=".5"/>`).join('') + `<circle data-k="p" cx="${fx(n)}" cy="${fy(now[2])}" r="7" fill="var(--hot)"/>`; }, 'A town with a tour, and a curve of tour lengths', true), go = () => { now = mk(); seen.push([n, now[2]]); if (seen.length > 40) seen.shift(); draw(); const v = now[2]; say.innerHTML = `${n} customers: the tour has <b>${fmt(v, 1)} km</b>, the formula says ${fmt(F(n), 1)} (${Math.abs(v / F(n) - 1) < .005 ? 'almost exact' : `${pc(Math.abs(v / F(n) - 1))} too ${v > F(n) ? 'short' : 'long'}`}). Per customer: ${fmt(v / n, 2)} km.`; }; b.append(say); const x = el('<button type="button" class="go">Another town</button>'); x.onclick = () => { s++; go(); }; controls(b, range('Customers', { min: 5, max: 80, value: n }, v => { n = v; go(); }), x); go(); },
    dense(b) { figure(b, 'Kilometers per parcel', 'A city of 400 km², 120 parcels per truck. The part on top is the way from door to door.'); let N = 2000, w = 1, r = 12; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 280, W => { const NN = [500, 1000, 2000, 4000, 8000], top = 1.6, F = frame(W, 280, [0, 8400, [500, 2000, 4000, 6000, 8000], 'parcels a day', v => fmt(v)], [0, top, [0, .4, .8, 1.2, 1.6], 'km per parcel', v => fmt(v, 1)], 42), X = Array.from({ length: 81 }, (_, i) => 200 + i * 100), P = f => 'M' + X.filter(x => f(x) <= top).map(x => F.X(x) + ' ' + F.Y(f(x))).join('L'), base = 2 * r / 120; return F.grid + `<rect x="${F.X(200)}" y="${F.Y(base)}" width="${F.X(8200) - F.X(200)}" height="${F.Y(0) - F.Y(base)}" fill="var(--navy)" opacity=".25"/><path d="${P(x => perParcel(x, 400, 120, r, 1))}" fill="none" stroke="var(--soft)" stroke-width="2" stroke-dasharray="5 4"/><path d="${P(x => perParcel(x, 400, 120, r, w))}" fill="none" stroke="var(--teal)" stroke-width="3.500"/><circle data-k="p" cx="${F.X(N)}" cy="${F.Y(Math.min(top, perParcel(N, 400, 120, r, w)))}" r="8" fill="var(--hot)"/>`; }, 'Falling curves over the number of parcels'), go = () => { draw(); const v = perParcel(N, 400, 120, r, w), o = perParcel(N, 400, 120, r, 1); say.innerHTML = `${fmt(N)} parcels, ${w} window${w > 1 ? 's' : ''}: <b>${fmt(v, 2)} km</b> per parcel, ${fmt(v * N)} km a day.${w > 1 ? ` Without windows ${fmt(o, 2)}: the choice costs ${pc(v / o - 1)}.` : ''}`; }; b.append(legend([['With windows', 'var(--teal)'], ['Without', 'var(--soft)'], ['Out and back', 'var(--navy)']]), say); controls(b, range('Parcels a day', { min: 300, max: 8000, step: 100, value: N, show: v => fmt(v) }, v => { N = v; go(); }), range('Time windows a day', { min: 1, max: 8, value: w }, v => { w = v; go(); }), range('Depot to the city (km)', { min: 0, max: 40, value: r }, v => { r = v; go(); })); go(); } } }; }
