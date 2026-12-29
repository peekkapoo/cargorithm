/* R5: network problems. The road network is in data/r5-cities-and-roads.js (places real, kilometers rounded, hours estimated). All plans are invented. */
{ const R = String.raw, { sum } = Stat, IMP = 'import numpy as np\nimport pandas as pd\n',
  plain = (x, d = 0) => fmt(x, d).replace(/,/g, '').replace('−', '-'), pc = (x, d = 0) => fmt(x * 100, d) + '%',
  tab = (h, rows) => `<div class="scroll"><table><thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,
  code = s => `<pre class="ex"><code>${s}</code></pre>`,
  /* neighbors: { city: [[city, km, hours], ...] } */
  NEAR = (() => { const o = {}; Roads.forEach(([a, b, k, h]) => { (o[a] ??= []).push([b, k, h]); (o[b] ??= []).push([a, k, h]); }); return o; })(),
  /* Dijkstra on any network N = { node: [[node, cost], ...] }, w: which column is the cost */
  dijkstra = (N, s, w = 1) => { const D = { [s]: 0 }, P = {}, done = []; for (;;) { const x = Object.keys(D).filter(k => !done.includes(k)).sort((a, b) => D[a] - D[b])[0]; if (x === undefined) return { D, P, done }; done.push(x); (N[x] || []).forEach(e => { const d = D[x] + e[w]; if (!done.includes(e[0]) && d < (D[e[0]] ?? Infinity) - 1e-9) { D[e[0]] = d; P[e[0]] = x; } }); } },
  path = (P, t) => { const o = [t]; while (P[o[0]] !== undefined) o.unshift(P[o[0]]); return o; },
  along = (p, w) => sum(p.slice(1).map((x, i) => NEAR[p[i]].find(e => e[0] === x)[w])),
  KM = s => dijkstra(NEAR, s).D,
  /* cheapest flow: arcs [from, to, cost, capacity], need: { node: surplus (+) or need (-) }. Send along the cheapest way that is left, again and again */
  cheapest = (arcs, need) => { const F = arcs.map(() => 0), b = { ...need }; let cost = 0; for (;;) { const S = Object.keys(b).filter(k => b[k] > 1e-9); if (!S.length) break; const D = Object.fromEntries(S.map(k => [k, 0])), P = {}; for (let ch = 1, n = 0; ch && n < 200; n++) { ch = 0; arcs.forEach(([u, v, c, cap = Infinity], i) => { if (D[u] !== undefined && F[i] < cap - 1e-9 && D[u] + c < (D[v] ?? Infinity) - 1e-9) { D[v] = D[u] + c; P[v] = [u, i, 1]; ch = 1; } if (D[v] !== undefined && F[i] > 1e-9 && D[v] - c < (D[u] ?? Infinity) - 1e-9) { D[u] = D[v] - c; P[u] = [v, i, -1]; ch = 1; } }); } const T = Object.keys(b).filter(k => b[k] < -1e-9 && D[k] !== undefined).sort((x, y) => D[x] - D[y])[0]; if (!T) return null; let q = -b[T], x = T; const W = []; while (P[x]) { const [u, i, s] = P[x]; W.push([i, s]); q = Math.min(q, s > 0 ? (arcs[i][3] ?? Infinity) - F[i] : F[i]); x = u; } q = Math.min(q, b[x]); W.forEach(([i, s]) => { F[i] += s * q; cost += s * q * arcs[i][2]; }); b[x] -= q; b[T] += q; } return { F, cost }; },
  /* what one more ton is worth in each place, compared with the place `from` */
  worth = (arcs, F, from) => { const D = { [from]: 0 }; for (let ch = 1; ch;) { ch = 0; arcs.forEach(([u, v, c, cap = Infinity], i) => { if (D[u] !== undefined && F[i] < cap - 1e-9 && D[u] + c < (D[v] ?? Infinity) - 1e-9) { D[v] = D[u] + c; ch = 1; } if (D[v] !== undefined && F[i] > 1e-9 && D[v] - c < (D[u] ?? Infinity) - 1e-9) { D[u] = D[v] - c; ch = 1; } }); } return D; },
  /* the largest flow = the smallest cut, by trying all groups of nodes */
  cuts = (A, s, t) => { const M = [...new Set(A.flatMap(a => [a[0], a[1]]))].filter(n => n !== s && n !== t), o = []; for (let k = 0; k < 1 << M.length; k++) { const S = new Set([s, ...M.filter((_, i) => k >> i & 1)]); o.push([sum(A.filter(a => S.has(a[0]) && !S.has(a[1])).map(a => a[2])), S]); } return o.sort((a, b) => a[0] - b[0]); },
  /* the truck: price 900, value after n years, repairs in year n (million VND) */
  VALUE = [900, 680, 520, 390, 280, 190], REPAIR = [40, 60, 95, 150, 225], keep = (n, more = 0) => 900 + more - VALUE[n] + sum(REPAIR.slice(0, n)),
  WORK = [['A', 'Find the hall', 4, ''], ['B', 'Sign and draw', 2, 'A'], ['C', 'Order racks, wait for them', 7, 'A'], ['D', 'New floor', 3, 'B'], ['E', 'Put up the racks', 2, 'CD'], ['F', 'Software', 4, 'B'], ['G', 'Hire people', 4, 'B'], ['H', 'Train them', 2, 'FG'], ['I', 'Move the goods', 1, 'EH']],
  project = W => { const e = {}, l = {}, T = Object.fromEntries(W.map(w => [w[0], w[2]])); W.forEach(([k, , t, p]) => { e[k] = Math.max(0, ...[...p].map(q => e[q])) + t; }); const L = Math.max(...Object.values(e)); W.slice().reverse().forEach(([k]) => { l[k] = Math.min(L, ...W.filter(w => w[3].includes(k)).map(w => l[w[0]] - T[w[0]])); }); return { e, l, L }; },
  MILL = { 'Hai Phong': 90, 'Da Nang': 40, HCMC: 110 }, NEED = { Hanoi: 70, Vinh: 40, 'Quy Nhon': 35, 'Buon Ma Thuot': 30, 'Can Tho': 65 }, FAR = Object.fromEntries(Object.keys(MILL).map(m => [m, KM(m)])),
  GREEDY = (() => { const s = { ...MILL }, t = { ...NEED }, x = {}; Object.keys(s).flatMap(m => Object.keys(t).map(c => [FAR[m][c], m, c])).sort((a, b) => a[0] - b[0]).forEach(([, m, c]) => { const q = Math.min(s[m], t[c]); if (q > 0) { x[m + '>' + c] = q; s[m] -= q; t[c] -= q; } }); return x; })(),
  tonkm = x => sum(Object.entries(x).map(([k, q]) => { const [m, c] = k.split('>'); return q * FAR[m][c]; })), PLAN5 = { 'Hai Phong>Hanoi': 70, 'Hai Phong>Vinh': 20, 'Da Nang>Vinh': 20, 'Da Nang>Quy Nhon': 20, 'HCMC>Quy Nhon': 15, 'HCMC>Buon Ma Thuot': 30, 'HCMC>Can Tho': 65 },
  /* cement: thousand tons a month, thousand VND per ton */
  CEMENT = { 'Ninh Binh': 120, 'Thanh Hoa': 70, HCMC: -70, Hanoi: -50, 'Da Nang': -25, 'Nha Trang': -15, 'Can Tho': -30 },
  cement = (cap, sea = 400) => { const A = [...Roads.flatMap(([a, b, k]) => [[a, b, k * .8], [b, a, k * .8]]), ['Hai Phong', 'HCMC', sea, cap], ['HCMC', 'Hai Phong', sea, cap]], r = cheapest(A, CEMENT); return { A, F: r.F, cost: r.cost, W: worth(A, r.F, 'Hanoi') }; },
  GATE = [['Port', 'West', 60], ['Port', 'East', 45], ['West', 'Ring', 40], ['West', 'Bridge', 30], ['East', 'Bridge', 25], ['East', 'Ring', 15], ['Ring', 'Factories', 45], ['Bridge', 'Factories', 50], ['Bridge', 'Ring', 15]],
  /* the map: X, Y for the cities */
  chart = (w, h = 500) => { const s = (h - 30) / 13.6, x0 = Math.max(w / 2 - 3.3 * s, 12), X = c => x0 + (Cities[c][0] - 103) * s * (w < 500 ? .8 : .96), Y = c => 14 + (22.6 - Cities[c][1]) * s; return { X, Y, label: (c, t = '') => { const d = Cities[c][2], up = 'ued'.includes(d); return `<text style="paint-order:stroke;stroke:var(--mist);stroke-width:3px" x="${(X(c) + (d === 'l' ? -9 : up ? (d === 'd' ? 0 : -6) : 9)).toFixed(1)}" y="${(Y(c) + (d === 'u' ? -9 : d === 'e' ? -23 : d === 'd' ? 17 : 4)).toFixed(1)}" text-anchor="${d === 'l' ? 'end' : d === 'd' ? 'middle' : 'start'}" font-size="12">${c === 'Buon Ma Thuot' && w < 500 ? 'B. M. Thuot' : c}${t}</text>`; }, road: (a, b, c = 'line', k = 3) => `<path d="M${X(a).toFixed(1)} ${Y(a).toFixed(1)}L${X(b).toFixed(1)} ${Y(b).toFixed(1)}" stroke="var(--${c})" stroke-width="${k}" stroke-linecap="round"/>` }; };
Lessons.r5 = { code: 'R5', title: 'Network problems', cpim: null,
  lead: 'A road map, a project, a plan for five years and a delivery to 68 cities are the same thing: points, lines, and something that moves along them. You will find the shortest way through Vietnam, send cement by road and by sea, and learn why these models are solved so fast and give whole numbers as a present.',
  strands: ['math', 'sc', 'tech'],
  days: [
    ['A map without a picture', ['lines', 'write', 'other', 'drill1'], 55, 'You will turn 33 roads into data, and count ways with a matrix.'],
    ['The shortest way', ['wave', 'proof', 'count', 'drill2'], 75, 'You will let a wave run from Hanoi to Ca Mau, prove that it is never wrong, and find out why the shortest way is not the fastest.'],
    ['Ways without roads', ['truck', 'project', 'minus', 'drill3'], 70, 'You will decide when to sell a truck, and find the four jobs that decide when a warehouse opens.'],
    ['Three mills, five cities', ['mills', 'cycle', 'prices', 'drill4'], 75, 'You will improve a plan by walking in a circle, as a Soviet planner did in 1930, and then prove that nobody can do better.'],
    ['One model for all', ['balance', 'cement', 'special', 'drill5'], 70, 'You will send cement by road and by ship, and read from the model what a ton is worth in each city.'],
    ['How much gets through?', ['through', 'cut', 'secret', 'drill6'], 60, 'You will find the narrowest place of a network, and see why a wider bridge can bring almost nothing.'],
    ['Whole numbers for free', ['free', 'lost', 'report', 'drill7'], 60, 'You will prove why these plans never contain half a truck, and see which rule destroys this gift.']],
  sections: [
    { id: 'lines', lens: 'math', title: 'What stays if you take the picture away', html: R`
<p>S16 asked how much goes from the center to each region. It did not ask on which way. In S19 the shelves left you few choices, and this made the problem easy. On a road map you have many. This lesson is about choices on a map, and it begins with an unusual step: we throw the map away.</p>
<p>Look at a map of Vietnam, with its rivers, mountains, colors and names. Which of this do you need to plan a trip? You need almost nothing, only which places are connected, and how long each road is. What is left has a simple name. A [[network::Points and connections between them. Also called a graph]] has [[nodes::The points of a network: cities, warehouses, moments in time]] and [[arcs::The connections of a network. An arc has a direction, and often a length, a cost or a capacity. Without a direction it is also called an edge]]. Ours has 25 cities and 33 roads. A road that can be used in both directions is two arcs.</p>
<p>It seems that we have lost something. In fact we have won something, because now we can count. 25 cities could have $\frac{25 \cdot 24}{2} = 300$ direct roads, and there are 33. So real networks are almost empty, and all fast methods live from this. If you count the roads at each city and add up, you get $2 \cdot 33 = 66$, because every road is counted at both ends. This is a good test for a table that somebody has typed.</p>
<p>And how many roads does a country need at least? To connect 25 cities, 24 are enough. Begin with one city, and each new road brings in one more. Such a network without any circle is a [[tree::A connected network without circles. With n nodes it has n − 1 connections, and between two nodes there is exactly one way]]. In a tree nobody has to plan anything, because there is only one way. We have 9 roads more than a tree. These nine are the reason why there is something to decide, and why there is this lesson.</p>
<div data-ask="0"></div>` },
    { id: 'write', lens: 'tech', title: 'Three ways to write it down', html: R`
<p>A computer has no eyes. So how do you give it a network? There are three ways to write it down, and each is good for another kind of work:</p>
${tab(['', 'What it looks like', 'Good for'], [['A list of roads', 'A table with from, to, km (as in D3)', 'Storing, SQL, building models'], ['A list of neighbors', '<code>{"Hue": [("Da Nang", 100), ("Dong Hoi", 165)], …}</code>', 'Walking from city to city'], ['A matrix', '25 rows, 25 columns, a 1 where there is a road', 'Calculating']])}
<p>The first two only store what we know. The third one looks like a waste, because the matrix is mostly zeros, 559 of 625. But it can do something surprising. In T12 you multiplied matrices, and you learned to ask what the product <b>means</b>. Multiply this one by itself. The entry in row <i>Hanoi</i> and column <i>Vinh</i> is</p>
$$\sum_{k} A_{\text{Hanoi},k} \cdot A_{k,\text{Vinh}}$$
<p>Look at a single term. It is 1 only if there is a road from Hanoi to $k$ <b>and</b> one from $k$ to Vinh. Otherwise it is 0. So the sum counts the cities $k$ over which one can go. $A^2$ counts the ways with exactly two roads, and $A^3$ those with three. Nobody had to look at the map. The rule "row times column" of T12 had no picture there. Here it has one: the first number is a step, the second number is the next step, and we add over all places at which one can change.</p>
<div data-run="0"></div>
<div data-ask="1"></div>` },
    { id: 'other', lens: 'sc', title: 'Networks that are not maps', html: R`
<p>If a network does not need a map, then it does not need cities either. The word "node" can mean anything between which one can go. This is the most useful thought of the whole lesson, so look at it before we calculate:</p>
${tab(['Nodes', 'Arcs', 'Question'], [['Cities', 'Roads', 'Shortest way?'], ['The first days of the years 1 to 6', '"Buy a truck here, sell it there"', 'When do I replace it?'], ['Moments in a project', 'Jobs with their weeks', 'When is it finished?'], ['Factories and cities', 'Possible deliveries', 'Who delivers whom?'], ['People and tours', '"She can drive this one"', 'Who drives what?'], ['Machines and buffers', 'Conveyor belts', 'How much gets through?']])}
<p>The second line may surprise you. The nodes are not places but <b>days</b>, and an arc is a truck that you keep from one day to another. The question "when do I replace it?" does not mention any way. Only when you draw it, you see a way from year 1 to year 6, and then you can use everything that is known about ways.</p>
<p>So the difficult part is not to solve a network. The difficult part is to <b>see</b> one. In this lesson you solve all six. Five of them turn out to be the same model, and at the end you will be able to say why.</p>
<div data-ask="2"></div>` },
    { id: 'drill1', lens: 'math', title: 'Practice: points and lines', html: '<div data-drills="0-3"></div>' },
    { id: 'wave', lens: 'math', title: 'A wave through the country', html: R`
<p>Begin with the question that everybody knows. What is the shortest way from Hanoi to HCMC? You could try all of them, and for 25 cities that works. But for the road network of a country with a million crossings it does not, and you know from R4 that no faster computer will help.</p>
<p>Here is a better picture. Every road is a dry canal, and its length is real. In Hanoi you open the water. It flows through all canals with the same speed. <b>The moment at which a city becomes wet is its shortest distance</b>, because water that takes a longer way arrives later. And the canal through which the first water came is the last piece of the shortest way. The water does not plan, it does not compare, and still it is never wrong.</p>
<p>A program does the same, without water. It only has to know which city becomes wet <b>next</b>:</p>
<ol><li>The start has the distance 0. All others have none yet.</li>
<li>Take the city with the smallest distance that is not finished. It is finished now.</li>
<li>Look at its neighbors: is the way through this city shorter than what they had? Then write down the new distance.</li>
<li>Go to step 2, until all are finished.</li></ol>
<p>Follow the wave from Nha Trang, one step at a time. Blue cities have an offer, green cities are finished. Before each step, say which city will be the next one.</p>
<div data-fig="wave"></div>
<p>Watch HCMC while you go. Da Lat is finished early, with 135 km, and it makes an offer to HCMC: $135 + 310 = 445$. But HCMC is not finished yet, only written down. A little later Phan Thiet is finished with 230, and offers $230 + 170 = 400$, so the 445 is crossed out. An offer is not a result. A city is finished only when no unfinished city is nearer.</p>
<p>Edsger Dijkstra published this in 1959, on three pages. {{dij}} He told later that he found it in twenty minutes in a café in Amsterdam, without paper. Every navigation system is a grandchild of this idea.</p>
<div data-ask="3"></div>` },
    { id: 'proof', lens: 'math', title: 'Why it is never wrong', html: R`
<p>One step in this method should worry you. In step 2 we say "finished" and never look at this city again. Isn't that brave? The program has seen only a part of the map. Perhaps a shorter way comes later, from a corner that it does not know yet.</p>
<p><b>Proof.</b> Say $x$ is the city with the smallest distance $d$ among the unfinished ones. Suppose there were a shorter way to $x$. It begins at the start, in the finished area, and ends in $x$, outside. So somewhere it leaves the finished area, to a city $y$. The piece up to $y$ is already at least $d$, because $x$ had the smallest distance of all cities outside. And the rest from $y$ to $x$ is not negative. So the whole way is at least $d$, and it is not shorter. $\blacksquare$</p>
<p>The proof is short because it asks only one thing about the unknown way: where does it leave the finished area? This is how one speaks about things that one has not seen, as in R4.</p>
<p>Now read it again and find the words that carry everything: <b>not negative</b>. As soon as an arc can have a negative length, the method can be wrong. You need only three points to see the danger. The direct arc to $x$ costs 5. The arc to $y$ costs 7, and from $y$ to $x$ it costs $-4$. The method finishes $x$ with 5, and never learns that 3 was possible. With a positive last arc, this cannot happen: 7 and something is always more than 5. A negative road sounds like a joke of mathematicians. You will meet one in Part 3, and it will be money.</p>
<p>And how much work is it? Each city is finished once, and each road is looked at twice. With a good list for "who is next" (in Python, <code>heapq</code>), a million crossings need a few seconds. Compare this with "try all ways", which would not finish for our 25 cities if they were only connected a bit better.</p>
<div data-run="1"></div>
<div data-ask="4"></div>` },
    { id: 'count', lens: 'sc', title: 'Shortest of what?', html: R`
<p>Now use it. From Hanoi to HCMC the shortest way has 1,630 km. In Da Nang it leaves the coast and goes through the highlands, over Kon Tum, Pleiku and Buon Ma Thuot. The coast road has 1,680 km. You show this to your driver, and he laughs, because he always takes the coast. Is he wrong?</p>
<p>In the mountains a truck makes 35 to 45 km per hour, on the coast 50 to 65. Give the program hours and not kilometers:</p>
${tab(['', 'Kilometers', 'Hours'], [['Over the highlands', '<b>1,630</b>', '34.6'], ['Along the coast', '1,680', '<b>29.6</b>']])}
<p>50 km less, and 5 hours more. The method is the same and the network is the same. Only one column is different, and the answer is another road. So both of you were right, and you answered two different questions. The important question is never "what is the shortest way?" but "what does one arc <b>cost</b> me?" For a truck, for example:</p>
$$\text{cost of a road} = 8 \cdot \text{km} + 120 \cdot \text{hours} + \text{toll} \qquad (\text{thousand VND})$$
<p>With these numbers the coast wins: $13{,}440 + 3{,}552 = 16{,}992$ against $13{,}040 + 4{,}152 = 17{,}192$. The difference is small. So a toll of 300 thousand on the coast would change the answer, and so would a higher price for diesel, because it makes the kilometers more important than the hours.</p>
<p>Click on other pairs of cities. For which pairs are the two ways the same, and in which part of the country do they separate? Think of the nine roads that make the difference between this network and a tree.</p>
<div data-fig="route"></div>
<p class="key">The algorithm is 60 years old and free. The value is in the numbers that you write on the arcs.</p>
<div data-ask="5"></div>` },
    { id: 'drill2', lens: 'math', title: 'Practice: shortest ways', html: '<div data-drills="4-8"></div>' },
    { id: 'truck', lens: 'sc', title: 'When do you sell the truck?', html: R`
<p>Now we use the method where there is no road. You have a contract for five years and need one truck all the time. A new one costs 900 million VND. It loses value, and the repairs grow:</p>
${tab(['After year', 1, 2, 3, 4, 5], [['You can sell it for', ...VALUE.slice(1)], ['Repairs in this year', ...REPAIR]])}
<p>Should you sell it every year? Then you pay the large loss of the first year five times. Should you keep it for five years? Then you pay for the old age. The best plan lies somewhere in between, but where? There are 16 possible plans, and with ten years there would be 512.</p>
<p>Draw six points: the beginning of year 1, of year 2, and so on, up to the end. An arc from $i$ to $j$ means <i>buy a truck at $i$, sell it at $j$</i>, and its length is what that costs. For two years this is $900 - 520 + 40 + 60 = 480$.</p>
${tab(['Keep it for', '1 year', '2 years', '3 years', '4 years', '5 years'], [['Cost', ...[1, 2, 3, 4, 5].map(n => fmt(keep(n)))]])}
<p>Why is this a network problem? Because a plan is nothing else than a chain of trucks, and each truck begins where the last one ends. So every plan is a way from the first point to the last one, and every way is a plan. The best plan is the <b>shortest way</b>: two years and then three, or the other way round, for ${fmt(480 + 705)} million. Every year a new one would cost 1,300, one for all five years 1,280. Try to beat it, and then let the price of new trucks rise:</p>
<div data-fig="truck"></div>
<p>You have seen this trick before, without its name. In S5 the plan of Wagner and Whitin decided in which weeks to order. {{wag}} An arc from week 1 to week 3 means "order now for two weeks", and its length is the order cost plus the holding cost. Their method <i>is</i> a shortest way. This is what a good abstraction does. Two problems that had nothing in common, trucks and orders, need one method and one proof.</p>
<div data-ask="6"></div>` },
    { id: 'project', lens: 'sc', title: 'The longest way decides', html: R`
<p>Time can also be the thing that we count on the arcs. You open a new warehouse. There are nine jobs, and some must wait for others:</p>
${tab(['', 'Job', 'Weeks', 'After'], WORK.map(w => [w[0], w[1], w[2], [...w[3]].join(', ') || '–']))}
<p>Together these are 29 weeks of work, but many jobs run at the same time. When can you open? For the way of a truck, the first water decides. Here it is the opposite. A job can start when <b>all</b> jobs before it are done, so it waits for the <b>last</b> one. You need the largest number and not the smallest one:</p>
$$\text{end}(j) = \text{weeks}(j) + \max_{i \text{ before } j} \text{end}(i)$$
<p>That gives 14 weeks. It is the <b>longest</b> way through the network, over A, C, E and I with $4 + 7 + 2 + 1$. It is called the [[critical path::The longest chain of jobs in a project. If one of its jobs is late, the whole project is late]]. Kelley and Walker presented the idea in 1959, for building and repairing chemical plants. {{kew}}</p>
<p>What about the other jobs? Go backwards from week 14: when must each job end at the latest? The difference is the [[slack of a job::How many weeks a job can be late without making the project late]]. The floor has 2 weeks, the software 1. The racks have 0. It is the slack of R3 again: something that is left over has no price. A week less for the floor is worth nothing.</p>
<p>In most projects everybody is nervous about the software, and nobody calls the company that delivers the racks. The network tells you whom to call. But be careful with the next step. If the racks come two weeks earlier, you do not win two weeks. Make them faster in the figure, week by week, and stop when the orange chain changes.</p>
<div data-fig="project"></div>
<p>You win only <b>one</b> week. Then another way is the longest one: A, B, F, H, I. From this moment on, money for the racks is wasted. So "critical" is not a property of a job. It is a property of the whole plan, and it moves when you change something, like the bottleneck of S13.</p>
<div data-run="2"></div>
<div data-ask="7"></div>` },
    { id: 'minus', lens: 'math', title: 'Arcs that pay you', html: R`
<p>In the proof we needed that no arc is negative. Here is an arc that is. A driver must go from A to C, and directly it costs 5. Over B he pays 7 to B, and then he finds a load to C and <b>earns</b> 4. So the way over B costs only 3. It is the way back of S20.</p>
<p>What does Dijkstra say? From A, C has the offer 5 and B has 7. The smallest is C, so C is finished with 5, and this is wrong. The program closed the door too early, because it believed that a way can only become longer.</p>
<p>The repair is simple and slower: do not finish anybody. Go through <b>all</b> arcs and improve what you can. Then again, and again, until nothing changes. How long can this take? After one round, all ways with one arc are right, after two rounds all ways with two arcs, and so on. With $n$ nodes a shortest way has at most $n - 1$ arcs, so $n - 1$ rounds are enough. This method carries the names of Bellman and Ford.</p>
<p>And if it still improves in round $n$? Then something is strange: a way with more arcs than it can need. It must visit a node twice, so there is a circle, and in this circle you earn money with each round. In a map this is a mistake in the data. In a market it is a gift that disappears in seconds. And in a delivery plan it is something wonderful: <b>a way to improve your plan</b>. That is the next part.</p>
<div data-ask="8"></div>` },
    { id: 'drill3', lens: 'math', title: 'Practice: plans as ways', html: '<div data-drills="9-13"></div>' },
    { id: 'mills', lens: 'sc', title: 'Who delivers whom?', html: R`
<p>Until now one truck looked for one way. Now many tons look for their way at the same time, and they get into each other's way. A company has three paper mills and five large cities as customers, all in tons per week. The distances are the shortest ways from Part 2.</p>
${tab(['km', ...Object.keys(NEED), 'Makes'], [...Object.keys(MILL).map(m => [`<b>${m}</b>`, ...Object.keys(NEED).map(c => fmt(FAR[m][c])), MILL[m]]), ['<b>Needs</b>', ...Object.values(NEED), 240]])}
<p>The planner has a rule: "Always use the shortest way that is still free." So Hanoi gets its paper from Hai Phong, 120 km, Can Tho from HCMC, 170 km, Quy Nhon from Da Nang, 305 km, and so on. It sounds perfect, and each of these decisions can be defended in a meeting. But at the end, Vinh still needs 15 tons, and only HCMC has some. They travel 1,335 km.</p>
<p>His plan costs ${fmt(tonkm(GREEDY))} ton-km. The best one costs ${fmt(tonkm(PLAN5))}, 12% less. In it Da Nang gives up a part of its nearest customer, so that it can help Vinh. You know the mistake from the empty crates of S16. The planner looked at what each way costs, and not at what it <b>takes away</b> from the others.</p>
<p>This is the [[transportation problem::Sources with given amounts, customers with given needs, a cost for each pair. Find the cheapest plan]]. Frank Hitchcock described it in 1941. {{hit}} As a linear program (R2) it has 15 variables and 8 rules:</p>
$$\min \sum_{i,j} c_{ij} x_{ij} \qquad \sum_j x_{ij} = s_i \qquad \sum_i x_{ij} = d_j \qquad x_{ij} \ge 0$$
<p>You could give it to a solver now. But you would get only numbers. The next two sections show how the best plan can be found and proved by hand, and this tells you much more.</p>
<div data-ask="9"></div>` },
    { id: 'cycle', lens: 'math', title: 'Improve by going in a circle', html: R`
<p>Take the plan of the planner, and change it a little. HCMC sends one ton <b>less</b> to Vinh. So Vinh needs one ton from somewhere: Da Nang sends one <b>more</b>. Now Da Nang has one ton less for Quy Nhon, and HCMC, which has one ton left, sends it there. Everybody has what he needs again. You cannot change a single number in such a table, because the sums must stay. The smallest possible change is a circle:</p>
$$\underbrace{-1{,}335}_{\text{HCMC}\to\text{Vinh}} \ \underbrace{+\,465}_{\text{Da Nang}\to\text{Vinh}} \ \underbrace{-\,305}_{\text{Da Nang}\to\text{Quy Nhon}} \ \underbrace{+\,615}_{\text{HCMC}\to\text{Quy Nhon}} = -560 \text{ km per ton}$$
<p>Do it with all 15 tons, and you save $15 \cdot 560 = 8{,}400$ ton-km. This one circle leads exactly to the best plan. The planner had seen each of the four numbers, but he had never added them.</p>
<p>In 1930, long before the computer and before linear programming, a man named A. N. Tolstoi used this idea for the Soviet railways. He had 10 factories and 68 cities. He went around the circles of the railway map, and improved the plan until no circle helped. About seventy years later Alexander Schrijver gave Tolstoi's numbers to a modern solver. The plan from 1930 was <b>the best possible one</b>. {{svr}}</p>
<p>Search for the circle yourself. Click on an empty field, read the change per ton, and only accept it if it is negative. When no field helps any more, you have finished without a solver.</p>
<div data-fig="table"></div>
<p>But is it really finished? Perhaps two circles that are bad alone are good together. No. <b>A plan is the best one exactly if no circle improves it.</b> One half is clear: if a circle improves it, it was not the best. For the other half, take your plan and a better one. Their difference sends nothing extra into any city, so it consists of circles only. If the sum of these circles is cheaper, one of them must be cheaper by itself. $\blacksquare$ So nobody has to look for clever combinations. If there is a better plan far away, there is also a small step in its direction.</p>
<div data-ask="10"></div>` },
    { id: 'prices', lens: 'math', title: 'A proof on half a page', html: R`
<p>Now Tolstoi must show his boss that no better plan exists. The boss does not want to check all circles. Is there a proof on half a page? With prices, as in R3. Invent a number for each place: what is a ton worth here, in km?</p>
${tab(['HCMC', 'Da Nang', 'Hai Phong', 'Can Tho', 'Buon Ma Thuot', 'Hanoi', 'Quy Nhon', 'Vinh'], [[0, 310, 450, 170, 350, 570, 615, 775]])}
<p>The first three are the prices at the mills. Imagine a trader who buys a ton at a mill, brings it to a city and sells it there. From Hai Phong to Hanoi he earns $570 - 450 = 120$, and the way costs him 120, so he wins nothing. From HCMC to Vinh he earns 775, but the way costs 1,335, so he loses. Check all 15 pairs: <b>he never wins</b>. He is the neighbor of R3, and these are fair prices.</p>
<p>Now let the trader take over the whole job. He buys everything at the mills and sells everything in the cities:</p>
$$\underbrace{113{,}975}_{\text{sales}} - \underbrace{52{,}900}_{\text{purchases}} = 61{,}075$$
<p>This number does not depend on the plan, because all tons are always bought and sold. And no trip brings more than it costs. So <b>every</b> plan costs at least 61,075 ton-km. Ours costs exactly this. Finished. $\blacksquare$ The boss can check it with a pencil, and he does not have to know what a circle is.</p>
<p>A good student asks where the prices come from. They look like magic, and they are not. Choose one place as zero, here HCMC. Then use the routes of the good plan, because on each of them the trader must win exactly nothing. HCMC sends to Can Tho over 170 km, so a ton in Can Tho is worth 170. HCMC sends to Quy Nhon over 615 km, so it is 615 there. Da Nang also sends to Quy Nhon, over 305 km, so a ton in Da Nang is worth $615 - 305 = 310$. Go on like this, and every place gets its number. For a bad plan the same calculation also gives prices, but then some empty route shows a profit. This route is the beginning of the next circle. So the search and the proof are one method.</p>
<p>These prices are the shadow prices of the solver. They also answer questions that nobody has asked yet. Where should the next machine stand? A ton in Hai Phong is worth 450 more than a ton in HCMC. So each ton that you make in Hai Phong instead of HCMC saves 450 ton-km.</p>
<div data-run="3"></div>
<div data-ask="11"></div>` },
    { id: 'drill4', lens: 'math', title: 'Practice: plans and circles', html: '<div data-drills="14-18"></div>' },
    { id: 'balance', lens: 'math', title: 'What goes in must come out', html: R`
<p>Our tons flew from a mill to a city, and we did not look at what lies between. Real goods do not fly. They pass other cities, change from truck to ship, and share roads with others. So let the flow live on the arcs of the network: $x_{ij}$ tons on the arc from $i$ to $j$.</p>
<p>Which rules does such a flow need? It seems that there must be many. One rule per node is enough. Goods do not appear and do not disappear, so what goes in must come out, except where something is made or used:</p>
$$\boxed{\,\underbrace{\sum_j x_{ij}}_{\text{out}} - \underbrace{\sum_j x_{ji}}_{\text{in}} = b_i\,}$$
<p>Here $b_i$ is positive where goods are made, negative where they are needed, and 0 where they only pass. Every arc has a cost $c_{ij}$ per ton, and perhaps a [[capacity of an arc::The largest flow that an arc can carry]] $u_{ij}$. The task is to find the cheapest flow with $0 \le x_{ij} \le u_{ij}$. This is the [[minimum-cost flow problem::Send goods through a network from where they are to where they are needed, as cheaply as possible, without breaking the capacities]].</p>
<p>Add up the rule over all nodes. Each arc appears twice, once as "out" and once as "in", so the left side is 0. Therefore all $b_i$ together must be 0. In real life they are not. If a mill makes more than the cities need, add a node "stays here" that takes the rest for free. If there is too little, add a source "missing" with a high price. Then the model does not say "infeasible". It tells you who will not get his goods, and what this costs.</p>
<div data-ask="12"></div>` },
    { id: 'cement', lens: 'sc', title: 'Cement goes south', html: R`
<p>Let us use it for a real question of this country, with invented numbers. Vietnam's limestone, and most of its cement plants, are in the north. A large part of the buildings are in the south. In thousand tons a month: Ninh Binh makes 120 and Thanh Hoa 70. Hanoi needs 50, Da Nang 25, Nha Trang 15, HCMC 70 and Can Tho 30.</p>
<p>By road a ton costs 0.8 thousand VND per km. A ship from Hai Phong to HCMC costs 400 thousand per ton. By road, this would be about 1,150. How much should go by sea? Of course as much as possible. The more interesting question is another one. Before you move the slider, decide: if the ships become a little larger, will cement in HCMC become cheaper?</p>
<div data-fig="flow"></div>
${tab(['The ships can carry', 'Million VND a month', 'A ton in HCMC is worth', 'In Da Nang'], [0, 40, 80, 200].map(c => { const r = cement(c); return [c, fmt(r.cost), '+' + fmt(r.W.HCMC), '+' + fmt(r.W['Da Nang'])]; }))}
<p>("Is worth" means: more than in Hanoi, in thousand VND per ton.) Now read slowly, because here is a piece of economics that most people get wrong.</p>
<p>With small ships, 40, the south gets most of its cement by truck. The price in HCMC is 1,152 higher than in Hanoi, <b>exactly as without any ship</b>. The ships save a lot of money, but not for the customer. The last ton still comes by road, and the last ton makes the price. A buyer who refuses to pay 1,152 would get nothing, because somebody else will pay it. So the profit goes to the owner of the ships, $1{,}152 - 24 - 400 = 728$ on each ton.</p>
<p>With large ships, 200, the last ton comes by sea, and the price in HCMC falls to +424. So the customer wins only when the cheap way is large enough for <b>everybody</b>. And something strange happens at the edge: Nha Trang now gets its cement from the south. It passes the city on the sea, and then comes back 400 km by road. On a map this looks stupid. In the prices it is exactly right.</p>
<div data-run="4"></div>
<div data-ask="13"></div>` },
    { id: 'special', lens: 'math', title: 'Everything is a flow', html: R`
<p>At the beginning you saw six questions that seemed to have nothing in common. Look back with the balance rule in your hand. They are special cases of one model:</p>
${tab(['Problem', 'As a cheapest flow'], [['Shortest way', 'Send one unit from the start to the end'], ['When to sell the truck', 'The same, on a network of years'], ['Transportation', 'Arcs only from mills to cities, no capacities'], ['Who drives which tour', 'Each person has 1, each tour needs 1'], ['Stock from week to week', 'An arc from this week to the next one costs the holding cost'], ['The most that gets through (next part)', 'Pay for each unit that arrives']])}
<p>Go through the lines and say each time what flows. In the first two it is a single unit, "me" or "my contract". In the fourth it is a person. In the fifth it is stock that travels through time, and this line is more useful than it looks. In S10 and S11 you planned production with stock. Now draw each week as a node, with one arc "make it" into the week and one arc "keep it" to the next week. The capacity of the machine is the capacity of an arc. The plan of a factory is a flow through time.</p>
<p>Only one of the six questions is missing here: the project. It asked for the <b>longest</b> way, and there the units do not choose. All jobs must be done. A good theory is also a clear border.</p>
<p class="key">When you recognize a network, you get three presents: methods that are very fast, a proof by prices, and whole numbers (Part 7).</p>
<div data-ask="14"></div>` },
    { id: 'drill5', lens: 'sc', title: 'Practice: flows', html: '<div data-drills="19-23"></div>' },
    { id: 'through', lens: 'sc', title: 'From the port to the factories', html: R`
<p>The last line of the table is a question of its own, because it has nothing to do with cost. After a flood some streets are closed. How many containers per hour can still go from the port to the factories? The numbers are the capacities:</p>
${tab(['From', 'To', 'Containers per hour'], GATE.map(a => [a[0], a[1], a[2]]))}
<p>Out of the port, $60 + 45 = 105$ are possible, and into the factories $45 + 50 = 95$. So 95 is a limit. Can we reach it?</p>
<p>Fill the ways one after the other. Over West and Ring 40 containers can go. Over West and Bridge there are 20 more, and then West has nothing left. Over East and Bridge there are 25, and over East and Ring 5, and then the last road from the ring is full. Together this is <b>90</b>, and no way is free any more. Is 90 the answer?</p>
<p>It looks finished, but it is not. Send 5 containers from East to the ring. The ring is full, so 5 containers from West must go away from there, to the bridge, and the bridge has room for them. Together this is 95. What did we do? We corrected an old decision. The first 40 over the ring were a good idea when we made it, but it stood in the way later.</p>
<p>To find this, a program must be able to <b>take back</b> a decision. So it adds a backward arc for everything that already flows: "from Ring back to West, up to 40". Then it searches for a way again, and it need not know that some steps are corrections. This is the idea of Ford and Fulkerson. {{ffu}} It is the circle of Part 4 again: less here, more there, and at the end everything adds up.</p>
<div data-ask="15"></div>` },
    { id: 'cut', lens: 'math', title: 'The narrowest place', html: R`
<p>Here 95 was easy to prove, because the roads into the factories allow no more. In a larger network the narrow place can be anywhere in the middle. How do you prove a maximum there?</p>
<p>Draw a line through the network, with the port on one side and the factories on the other. (In R4, a "cut" was a new row in a model. This is another cut: a line through a map.) Everything must cross this line somewhere. So no flow can be larger than the capacities that cross it, from the port side to the other side. Such a line is a [[cut::A division of the nodes into two groups, with the source in one and the target in the other. Its capacity is the sum of the arcs that lead from the first to the second group]].</p>
<p>Look for the smallest line by hand. Move one crossing to the other side, and read the new sum.</p>
<div data-fig="cut"></div>
<p>There are $2^4 = 16$ cuts here. Each of them is a limit, and the smallest one has 95, exactly the flow that we have found. This is always so, and here is the reason:</p>
<p class="key">The largest flow is as large as the smallest cut.</p>
<p><b>Proof.</b> Send as much as possible, until no way is left, not even with backward arcs. Collect all nodes that you can still reach from the port. The factories are not among them. All arcs that lead out of this group are full, because otherwise you could go on. All arcs that lead into it are empty, because otherwise you could go backwards. So the flow is exactly as large as this cut. $\blacksquare$</p>
<p>It is the strong duality of R3 again, with a picture. A flow is a plan, a cut is a bound, and when they meet, both are proved. The smallest cut is also the bottleneck of S13, but for a whole network: not one machine, but a <b>group</b> of roads.</p>
<p>So where do you build? The bridge road to the factories has 50, and the city wants to make it 70, twenty more. How much more gets through? Only <b>5</b> more containers get through, because then another cut is the smallest one, with 60, 25 and 15, together 100. Try it with the slider. As with the racks, you widen one narrow place, and the next one is already waiting.</p>
<div data-run="5"></div>
<div data-ask="16"></div>` },
    { id: 'secret', lens: 'tech', title: 'Why somebody wanted to know this', html: R`
<p>The question has a dark origin. In 1955, T. E. Harris and F. S. Ross wrote a secret report for the American air force. They drew the railway network of the Soviet Union and Eastern Europe, with a capacity on each line. They did not want to send trains, but to know where one must destroy the lines so that nothing gets through. Their answer was a line through the map with 163,000 tons, and next to it stood two words: "The bottleneck". {{svr}} Ford and Fulkerson read about the problem, and found the theorem. It is the same railway for which Tolstoi had made his plan.</p>
<p>A calculation does not know whether it is used to destroy or to protect. Today the same one protects. Which two roads must never be closed at the same time? If a storm closes the road between Dong Hoi and Hue, what still goes south? In our network the answer is: nothing. Between Vinh and Da Nang there is only one road on our list. The smallest cut has <b>one</b> arc. A look at a cut tells a government where a second road is worth more than a wider one, because a wider road is also closed by one storm.</p>
<p>In S15 you asked how many suppliers you need. Here is the same question for a map: how many arcs does the smallest cut have?</p>
<div data-ask="17"></div>` },
    { id: 'drill6', lens: 'sc', title: 'Practice: cuts', html: '<div data-drills="24-27"></div>' },
    { id: 'free', lens: 'math', title: 'Why nobody drives half a truck', html: R`
<p>In all this work, something has gone unusually well, and you may not have noticed it. In R4 you saw how expensive whole numbers are: trees with thousands of nodes, big M, cuts. Now look at the plans of this lesson. 70, 20, 20, 20, 15, 30, 65. Nobody told the solver to use whole numbers. Is it luck?</p>
<p><b>Proof that it is not.</b> Say all needs and capacities are whole numbers, and a plan has a broken number on some arc, for example 12.4. At the end of this arc, everything must add up to a whole number. So there is a <b>second</b> arc with a broken number at this node. At its other end there is a third one, and so on. The network is finite, so at some time you come back to a node where you have been: a <b>circle of broken numbers</b>.</p>
<p>Now do what you have learned in Part 4. Send a little more around this circle in one direction, or in the other. Both are allowed, because no broken number is at its limit. One direction makes the plan more expensive and the other one cheaper, or both cost the same. Take the one that is not more expensive, and go on until the first number becomes whole. Repeat. Each time at least one broken number disappears, and the cost never rises. $\blacksquare$</p>
<p class="key">A network model with whole numbers in its data always has a best plan with whole numbers.</p>
<p>And the simplex method finds such a plan by itself, because it stops only in corners (R2). A plan with a broken circle is no corner, for it lies in the middle between two others. So you can switch off <code>whole=True</code>. In the language of R4, the relaxation is already the perfect fence. Books call the reason [[total unimodularity::A property of the rules of a model. If it holds and all data are whole, every corner is whole. Network rules have it]].</p>
<p>The proof gives one more present. A corner has no circles at all, so its arcs form a tree, and you know how many arcs a tree has. For 3 mills and 5 cities it is $3 + 5 - 1 = 7$. Count the numbers in the first paragraph. With 100 mills and 1,000 customers there are 100,000 possible routes, and the best plan uses at most 1,099 of them. So a good delivery plan is always simple. If yours has 5,000 routes, it can be improved, and you know this without knowing a single distance.</p>
<div data-ask="18"></div>` },
    { id: 'lost', lens: 'tech', title: 'One more rule, and the gift is gone', html: R`
<p>Such a gift can be lost, and you should know how. There are 30 drivers and 30 tours. Each pair has a cost, and each driver takes one tour. The solver without whole numbers gives a perfect plan for 399, in which all numbers are 0 or 1.</p>
<p>Now the union has a wish: all tours together must not have more than 113 hours. It is one small rule beside sixty others. The solver says 409.3, and four numbers in the plan are broken. With whole numbers it is 416, and now it needs the tree of R4.</p>
<p>Why can one rule destroy so much? Go back to the proof and look for the step that fails. It sent something around a circle and said "everything still adds up". The new rule does not live in one node. It connects <b>all</b> arcs, and going around the circle changes the hours. So the step is not allowed any more.</p>
<p>With this test you can recognize the other cases yourself. A budget for money, hours or CO₂ over all arcs fails for the same reason. So do several goods that share the capacity of a road: a ton of rice and a ton of steel are not the same, and one balance per node is not enough. Fixed costs fail, "if we use this road at all, we pay 200", because then a small change is not a small cost. This is R6. And amounts that change on the way fail: with 2% break, or one crate that becomes 12 boxes, what arrives is not what was sent.</p>
<p>So ask early, when you begin to model: is it a pure network? If yes, it is easy, also with a million arcs. If it is <b>almost</b> one, do not give up the network. The few rules that disturb deserve a special trick. In R13 you will learn it: put a price on them and take them out.</p>
<div data-run="6"></div>
<div data-ask="19"></div>` },
    { id: 'report', lens: 'sc', title: 'Three short letters', html: R`
<p>The mathematics is done. Now three people want an answer, and none of them has read this lesson. Each of them has a sensible reason for his opinion, so do not begin with a formula. Begin with what he has seen correctly.</p>
<p>A customer has looked at the map. He writes: "Your truck from Hanoi to HCMC drives 50 km more than necessary. Does your computer not know the way?"</p>
<div data-essay="0"></div>
<p>The planner of the paper mills is angry. "I always take the shortest trip first, and each single decision is right. So how can the whole be wrong?"</p>
<div data-essay="1"></div>
<p>The city wants to spend 200 billion VND to widen the bridge road from 50 to 70 containers per hour.</p>
<div data-essay="2"></div>` },
    { id: 'drill7', lens: 'math', title: 'Practice: whole numbers', html: '<div data-drills="28-31"></div>' }],
  mine: [[R`Explain it`, R`Explain to somebody why Dijkstra's method may say "finished" and never look back. Use the picture with the water, and say which single condition the proof needs.`], [R`Use it`, R`Write down one of your own projects as jobs with "must wait for". Which chain is the longest? Which job has slack, although you worry about it most?`], [R`Doubt it`, R`A city wants to widen its worst bridge from 50 to 70 trucks per hour and expects 20 more. Which question about the whole network do you ask first, and how can the answer be 5, or even 0?`]],
  asks: [
    { q: 'A network has 40 cities and 39 roads, and you can get from every city to every other one. How many different ways lead from A to B (without using a road twice)?', opts: [['Exactly one', 'With n − 1 roads a connected network is a tree. There is no circle, so there is no choice.'], ['At least two', 'Then there would be a circle, and at least 40 roads.'], ['It depends on the lengths', 'Lengths decide which way is best, not how many ways exist.']] },
    { q: 'In the matrix of the roads, what is the entry in row Hanoi, column Hanoi of A²?', opts: [['5, the number of roads at Hanoi', 'Go to a neighbor and come back: one way for each neighbor.'], ['0, because Hanoi has no road to itself', 'That is the entry of A, not of A².'], ['1', 'There is one way for each of the five neighbors.']] },
    { q: 'You want to plan which week you order for which weeks. What are the nodes?', opts: [['The beginnings of the weeks', 'And an arc from 2 to 5 means: one order in week 2 for the weeks 2, 3 and 4.'], ['The orders', 'They are the arcs.'], ['The products', 'Each product has its own network.']] },
    { q: 'Unfinished cities with their offers: Hue 100, Quang Ngai 130, Kon Tum 290. Which one can never get a better offer?', opts: [['Hue', 'All other ways begin with at least 130.'], ['All three', 'Quang Ngai could still get one through Hue. Here it does not, but we do not know that yet.'], ['None of them', 'The smallest one is certain, because no road is negative.']] },
    { q: 'Somebody adds a new road between two cities. Can the shortest distance between Hanoi and Can Tho become longer?', opts: [['No', 'All old ways are still there. More choice never hurts, if one plan is made for all.'], ['Yes, if the new road is bad', 'Then nobody uses it.'], ['Yes, if it is very long', 'A long road is simply ignored.']] },
    { q: 'Your trucks need the cheapest way, but they must also arrive before 18:00. Can Dijkstra do that?', opts: [['Not directly: two numbers per arc need more memory per city', 'For each city you must keep several offers: cheap and late, expensive and early. This is still possible, but slower.'], ['Yes, use cost + hours', 'Then you get the best mixture, and it can still be late.'], ['Yes, use only the hours', 'Then it is the fastest way, and perhaps an expensive one.']] },
    { q: 'New trucks become 200 million more expensive from year 3 on. What happens to the best plan "two years, then three"?', opts: [['Its second arc becomes longer, so other ways may win now', 'It costs 1,385 now. One year and then four costs 1,225, because the second truck is still bought at the old price.'], ['Nothing, it was the best one', 'Best for the old numbers.'], ['It becomes cheaper', 'The second truck is bought at the beginning of year 3.']] },
    { q: 'The software (4 weeks, slack 1) takes 6 weeks. How much later do you open?', opts: [['1 week', 'It is 2 weeks late, and 1 of them was slack.'], ['2 weeks', 'One week is eaten by the slack.'], ['Not at all', 'The slack is only 1 week.']] },
    { q: 'Why is a circle in which you earn money a problem for "find the shortest way"?', opts: [['Then no shortest way exists: each round makes it shorter', 'The method would run for ever.'], ['Because circles are forbidden in a network', 'Most networks have circles.'], ['Because the computer cannot store negative numbers', 'It can.']] },
    { q: 'What was the mistake in "always the shortest way that is still free"?', opts: [['Each decision takes something away from later ones, and the rule does not look at that', 'Da Nang gave everything to Quy Nhon. Then Vinh had to buy in HCMC.'], ['The distances were wrong', 'They are the same for both plans.'], ['It began with Hanoi and not with Vinh', 'Another order can help here, but no order helps always.']] },
    { q: 'A circle has the change −560 per ton. The routes that become smaller carry 15 and 35 tons. How much do you save at most?', opts: [['8,400', 'After 15 tons the first route is empty: 15 · 560.'], ['19,600', 'This needs 35 tons, and one route has only 15.'], ['28,000', 'You cannot send 50 tons around.']] },
    { q: 'Hai Phong 450, Quy Nhon 615, distance 1,095. Should Hai Phong deliver Quy Nhon?', opts: [['No: the goods win 165 on the way, and the way costs 1,095', 'Such a route would make the plan 930 more expensive per ton.'], ['Yes, because 615 is larger than 450', 'The way costs more than the difference.'], ['You cannot know without a new calculation', 'This is exactly what the prices are for.']] },
    { q: 'A warehouse gets 80 tons and sends 65. What is its b?', opts: [['−15', 'Out minus in: 15 tons stay here, so it is a place with a need.'], ['+15', 'Then it would make goods.'], ['0', 'Only if everything goes on.']] },
    { q: 'The ships carry 40, and there is space for 41 now. How much does the whole system save per month?', opts: [['728 thousand VND for each additional ton', 'One ton less by road over the whole country.'], ['400 thousand per ton', 'This is what the ship costs.'], ['Nothing, the price in HCMC does not change', 'The price stays, but the costs fall.']] },
    { q: 'A bakery delivers from its storage, week by week, and the freezer holds 500 boxes. Where is the 500 in the network of weeks?', opts: [['As a capacity on the arcs from one week to the next', 'These arcs carry the stock.'], ['As the need of a node', 'Needs are what customers want.'], ['As a cost', 'The cost of the freezer is on the same arc, but it is another number.']] },
    { q: 'Why does the program add backward arcs?', opts: [['To take back earlier decisions', 'Backward 5 means: send 5 less forward.'], ['Because containers return empty', 'Nothing drives backwards here.'], ['To make the network larger', 'It needs them, or it stops at 90.']] },
    { q: 'You found a flow of 80 and a cut of 80. What do you know?', opts: [['Both are perfect: no larger flow, no smaller cut', 'Any flow is at most as large as any cut.'], ['Perhaps there is still a better flow', 'It must cross the cut, and only 80 can.'], ['Only that the cut is good', 'The two numbers prove each other.']] },
    { q: 'Every road has the capacity 1. The largest flow from the depot to the hospital is 3. What does it mean?', opts: [['There are 3 ways without a common road, and at least 3 roads must be closed to cut it off', 'Two sides of the same number.'], ['The hospital has 3 roads', 'It can have 5, and the narrow place is somewhere else.'], ['Only 3 trucks can drive', 'It counts ways here, not trucks.']] },
    { q: 'Needs and capacities are whole numbers, but the costs are 1.73 and 0.48. Is the best plan whole?', opts: [['Yes: only the amounts must be whole', 'The proof never looked at the costs, except to choose the direction.'], ['No, the costs must be whole, too', 'They only decide which way you go around the circle.'], ['Only with whole=True', 'You do not need it.']] },
    { q: 'You plan 400 workers to 400 shifts. New rule: each worker at most 40 hours a week, and shifts have different lengths. Is it still a pure network?', opts: [['No: shifts of 6 and 8 hours count differently in the limit of a worker', 'Going around a circle changes the hours. You need whole numbers and the methods of R4.'], ['Yes, because everything is a whole number', 'Whole data alone are not enough.'], ['Yes, because it is still a table', 'The rule must be a balance at a node, with 1 for each arc.']] }],
  essays: [
    { q: 'Answer the customer in 50 to 90 words. Friendly, with numbers, and without the word "algorithm".', min: 25, answer: R`<p>Thank you for looking so closely. You are right: over Pleiku and Buon Ma Thuot the way is 50 km shorter, 1,630 instead of 1,680. But it goes through the mountains, and a loaded truck is slow there. On the coast we need about 30 hours, over the highlands almost 35. So your goods arrive five hours earlier. The computer knows both ways. It looks for the best one in cost and time, and not for the shortest line on the map.</p>`, points: ['You said first that he is right about the kilometers.', 'You gave both numbers for both ways.', 'You told him what he wins.', 'You explained in one sentence what the computer looks for.'] },
    { q: 'Write to the planner in 80 to 130 words. Show him one circle with the real numbers, and what it saves.', min: 30, answer: R`<p>Each of your decisions is good for itself. The problem is what it leaves for the last ones. Da Nang gave all its paper to Quy Nhon, 305 km away. So there was not enough left for Vinh, and 15 tons came from HCMC, 1,335 km.</p><p>Look at this exchange. HCMC delivers 15 tons to Quy Nhon and not to Vinh. Da Nang sends these 15 tons to Vinh. Quy Nhon now pays 310 km more per ton, but Vinh saves 870. Together this is 560 km less for each ton, or 8,400 ton-km a week.</p><p>So keep your list, but do one more step at the end. Look at the longest trip and ask who could take it over. Or let the computer do it. It takes less than a second.</p>`, points: ['You did not say that he works badly.', 'You named the trip that went wrong, and why.', 'You showed the whole circle and the sum.', 'You gave him something that he can do tomorrow.'] },
    { q: 'Write to the city in 70 to 120 words: what do the 200 billion bring, and what do you suggest?', min: 28, answer: R`<p>Today 95 containers per hour can go from the port to the factories. If the bridge road is widened from 50 to 70, it will be 100, not 115. The reason is another narrow place: the road from the port to the west gate and the two roads behind the east gate can carry only 100 together.</p><p>So the first 5 containers of the wider road are useful, and the other 15 stay empty. We suggest a smaller step now: widen the bridge road to 55. If you need 105, widen it to 60 and also the road from the east gate to the bridge, from 25 to 30. Please send us the prices of both steps, and we will compare them for you.</p>`, points: ['You gave the number before and after.', 'You explained the second narrow place without the word "cut".', 'You offered a cheaper step.', 'You said what you need for the next answer.'] }],
  runs: [
    { task: 'Read the 33 roads, and build the matrix. Then count the ways with exactly two and three roads.', start: R`import numpy as np
import pandas as pd

roads = pd.read_csv("roads.csv")
cities = sorted(set(roads["from"]) | set(roads["to"]))
number = {c: i for i, c in enumerate(cities)}
print(len(cities), "cities,", len(roads), "roads")

A = np.zeros((len(cities), len(cities)), dtype=int)
for a, b in zip(roads["from"], roads["to"]):
    A[number[a], number[b]] = 1
                                                      # the way back is a road, too

degree = pd.Series(A.sum(axis=1), index=cities).sort_values(ascending=False)
print(degree.head(6))
print("all degrees together:", A.sum())

two, three = A @ A, A @ A @ A
print("Hanoi to Vinh with 2 roads:", two[number["Hanoi"], number["Vinh"]], " with 3 roads:", three[number["Hanoi"], number["Vinh"]])`, check: R`
assert (A == A.T).all(), "A road goes in both directions. The matrix must be symmetric."
assert A.sum() == 66 and A.max() == 1
assert three[number["Hanoi"], number["Vinh"]] == 1`, hint: '<code>A[number[b], number[a]] = 1</code>', answer: R`import numpy as np
import pandas as pd

roads = pd.read_csv("roads.csv")
cities = sorted(set(roads["from"]) | set(roads["to"]))
number = {c: i for i, c in enumerate(cities)}
print(len(cities), "cities,", len(roads), "roads")

A = np.zeros((len(cities), len(cities)), dtype=int)
for a, b in zip(roads["from"], roads["to"]):
    A[number[a], number[b]] = 1
    A[number[b], number[a]] = 1                       # the way back is a road, too

degree = pd.Series(A.sum(axis=1), index=cities).sort_values(ascending=False)
print(degree.head(6))
print("all degrees together:", A.sum())

two, three = A @ A, A @ A @ A
print("Hanoi to Vinh with 2 roads:", two[number["Hanoi"], number["Vinh"]], " with 3 roads:", three[number["Hanoi"], number["Vinh"]])`, done: 'Hanoi to Vinh: no way with 2 roads, one with 3. Try <code>np.trace(three) / 6</code>. It counts the triangles of the network, because each one is a way of three roads back to its start, found six times.' },
    { task: 'Write Dijkstra. The list <code>waiting</code> always gives you the smallest distance first. One line is missing: the offer to a neighbor.', start: R`import heapq
import pandas as pd

roads = pd.read_csv("roads.csv")

def neighbors(column):
    near = {}
    for a, b, cost in zip(roads["from"], roads["to"], roads[column]):
        near.setdefault(a, []).append((b, cost))
        near.setdefault(b, []).append((a, cost))
    return near

def shortest(near, start):
    done, before, waiting = {}, {}, [(0, start, None)]
    while waiting:
        distance, city, came_from = heapq.heappop(waiting)          # the smallest offer
        if city in done:
            continue                                                 # an old, worse offer
        done[city], before[city] = distance, came_from
        for other, cost in near[city]:
            if other not in done:
                heapq.heappush(waiting,                            )
    return done, before

def way(before, city):
    return [] if city is None else way(before, before[city]) + [city]

for column in ("km", "hours"):
    done, before = shortest(neighbors(column), "Hanoi")
    print(f"{column:6} {done['HCMC']:7.1f}  ", " > ".join(way(before, "HCMC")))`, check: R`
d, b = shortest(neighbors("km"), "Hanoi")
assert d["HCMC"] == 1630 and len(d) == 25, f"Hanoi to HCMC: {d.get('HCMC')}. The offer is the distance of this city plus the cost of the road."
assert abs(shortest(neighbors("hours"), "Hanoi")[0]["HCMC"] - 29.6) < .01
assert way(b, "HCMC")[-2] == "Buon Ma Thuot"`, hint: '<code>(distance + cost, other, city)</code>', answer: R`import heapq
import pandas as pd

roads = pd.read_csv("roads.csv")

def neighbors(column):
    near = {}
    for a, b, cost in zip(roads["from"], roads["to"], roads[column]):
        near.setdefault(a, []).append((b, cost))
        near.setdefault(b, []).append((a, cost))
    return near

def shortest(near, start):
    done, before, waiting = {}, {}, [(0, start, None)]
    while waiting:
        distance, city, came_from = heapq.heappop(waiting)          # the smallest offer
        if city in done:
            continue                                                 # an old, worse offer
        done[city], before[city] = distance, came_from
        for other, cost in near[city]:
            if other not in done:
                heapq.heappush(waiting, (distance + cost, other, city))
    return done, before

def way(before, city):
    return [] if city is None else way(before, before[city]) + [city]

for column in ("km", "hours"):
    done, before = shortest(neighbors(column), "Hanoi")
    print(f"{column:6} {done['HCMC']:7.1f}  ", " > ".join(way(before, "HCMC")))`, done: 'Add a third column: <code>roads["cost"] = 8 * roads["km"] + 120 * roads["hours"]</code>, and try 40 or 400 for the hour. This is how one program serves the driver, the accountant and the customer.' },
    { task: 'The project. First forwards: the earliest end of each job. Then backwards: the latest end that does not hurt.', start: R`jobs = {"A": (4, ""), "B": (2, "A"), "C": (7, "A"), "D": (3, "B"), "E": (2, "CD"),
        "F": (4, "B"), "G": (4, "B"), "H": (2, "FG"), "I": (1, "EH")}             # weeks, jobs before

def plan(jobs):
    end = {}
    for j, (weeks, before) in jobs.items():
        end[j] = weeks + max([end[b] for b in before], default=0)
    finish = max(end.values())
    latest = {}
    for j in reversed(jobs):
        after = [k for k in jobs if j in jobs[k][1]]
        latest[j] = min([                                for k in after], default=finish)
    return finish, {j: latest[j] - end[j] for j in jobs}

finish, slack = plan(jobs)
print("open after", finish, "weeks. Slack:", slack)
print("critical:", [j for j in jobs if slack[j] == 0])

for weeks in (7, 6, 5, 4):
    faster = dict(jobs, C=(weeks, "A"))
    finish, slack = plan(faster)
    print(f"racks in {weeks} weeks: open after {finish}, critical: {[j for j in jobs if slack[j] == 0]}")`, check: R`
f, s = plan(jobs)
assert f == 14 and s == {"A": 0, "B": 1, "C": 0, "D": 2, "E": 0, "F": 1, "G": 1, "H": 1, "I": 0}, f"{s}. A job must end before the next one must begin: latest end of k minus the weeks of k."`, hint: '<code>latest[k] - jobs[k][0]</code>', answer: R`jobs = {"A": (4, ""), "B": (2, "A"), "C": (7, "A"), "D": (3, "B"), "E": (2, "CD"),
        "F": (4, "B"), "G": (4, "B"), "H": (2, "FG"), "I": (1, "EH")}             # weeks, jobs before

def plan(jobs):
    end = {}
    for j, (weeks, before) in jobs.items():
        end[j] = weeks + max([end[b] for b in before], default=0)
    finish = max(end.values())
    latest = {}
    for j in reversed(jobs):
        after = [k for k in jobs if j in jobs[k][1]]
        latest[j] = min([latest[k] - jobs[k][0] for k in after], default=finish)
    return finish, {j: latest[j] - end[j] for j in jobs}

finish, slack = plan(jobs)
print("open after", finish, "weeks. Slack:", slack)
print("critical:", [j for j in jobs if slack[j] == 0])

for weeks in (7, 6, 5, 4):
    faster = dict(jobs, C=(weeks, "A"))
    finish, slack = plan(faster)
    print(f"racks in {weeks} weeks: open after {finish}, critical: {[j for j in jobs if slack[j] == 0]}")`, done: 'With 6 weeks, almost every job is critical. This is a dangerous plan: any small delay hurts. In reality the weeks are random numbers, and then the true end is later than this calculation says, because the maximum of random numbers is larger than the maximum of the averages (T9).' },
    { task: 'The three mills. Write the two groups of rules, and read the prices. Then a problem as large as Tolstoi’s, with random places.', start: R`import random, time
from model import Model, total

make = {"Hai Phong": 90, "Da Nang": 40, "HCMC": 110}
need = {"Hanoi": 70, "Vinh": 40, "Quy Nhon": 35, "Buon Ma Thuot": 30, "Can Tho": 65}
km = {"Hai Phong": (120, 325, 1095, 1310, 1830), "Da Nang": (760, 465, 305, 520, 1040), "HCMC": (1630, 1335, 615, 350, 170)}
cost = {(m, c): d for m in make for c, d in zip(need, km[m])}

def transport(make, need, cost):
    p = Model("transport")
    x = {k: p.var(f"{k[0]} > {k[1]}") for k in cost}
    for m in make:
        p.add(total(x[m, c] for c in need) <= make[m], f"from {m}")
    for c in need:
        p.add(                                      , f"to {c}")
    p.min(total(cost[k] * x[k] for k in cost))
    p.solve()
    return p, {k: x[k].value for k in x if x[k].value > 1e-9}

p, plan = transport(make, need, cost)
print(p.value, "ton-km")
for (m, c), tons in plan.items():
    print(f"  {m:10} {c:14} {tons:5.0f}")
print("worth in the cities:", {c: round(p.price(f"to {c}")) for c in need})

r = random.Random(1930)
make = {f"factory {i}": 700 for i in range(10)}
need = {f"city {j}": r.randint(20, 160) for j in range(68)}
begin = time.time()
p, plan = transport(make, need, {(m, c): r.randint(100, 3000) for m in make for c in need})
print(f"10 factories, 68 cities: {len(plan)} routes of 680 are used, {time.time() - begin:.2f} s, all whole: {all(abs(v - round(v)) < 1e-6 for v in plan.values())}")`, check: R`
q, best = transport({"a": 10, "b": 20}, {"x": 12, "y": 18}, {("a", "x"): 1, ("a", "y"): 5, ("b", "x"): 4, ("b", "y"): 2})
assert abs(q.value - 54) < 1e-6, f"A small test gives {q.value}, it should be 54. Each city gets at least what it needs."`, hint: '<code>total(x[m, c] for m in make) >= need[c]</code>', answer: R`import random, time
from model import Model, total

make = {"Hai Phong": 90, "Da Nang": 40, "HCMC": 110}
need = {"Hanoi": 70, "Vinh": 40, "Quy Nhon": 35, "Buon Ma Thuot": 30, "Can Tho": 65}
km = {"Hai Phong": (120, 325, 1095, 1310, 1830), "Da Nang": (760, 465, 305, 520, 1040), "HCMC": (1630, 1335, 615, 350, 170)}
cost = {(m, c): d for m in make for c, d in zip(need, km[m])}

def transport(make, need, cost):
    p = Model("transport")
    x = {k: p.var(f"{k[0]} > {k[1]}") for k in cost}
    for m in make:
        p.add(total(x[m, c] for c in need) <= make[m], f"from {m}")
    for c in need:
        p.add(total(x[m, c] for m in make) >= need[c], f"to {c}")
    p.min(total(cost[k] * x[k] for k in cost))
    p.solve()
    return p, {k: x[k].value for k in x if x[k].value > 1e-9}

p, plan = transport(make, need, cost)
print(p.value, "ton-km")
for (m, c), tons in plan.items():
    print(f"  {m:10} {c:14} {tons:5.0f}")
print("worth in the cities:", {c: round(p.price(f"to {c}")) for c in need})

r = random.Random(1930)
make = {f"factory {i}": 700 for i in range(10)}
need = {f"city {j}": r.randint(20, 160) for j in range(68)}
begin = time.time()
p, plan = transport(make, need, {(m, c): r.randint(100, 3000) for m in make for c in need})
print(f"10 factories, 68 cities: {len(plan)} routes of 680 are used, {time.time() - begin:.2f} s, all whole: {all(abs(v - round(v)) < 1e-6 for v in plan.values())}")`, done: 'Tolstoi needed a book chapter, you need a blink. The number of routes is at most 10 + 68 − 1 = 77, as Part 7 promises. The solver did not know that you wanted whole numbers.' },
    { task: 'Cement on real roads. Write the balance of a city: what goes out, minus what comes in, is what is made here.', start: R`import pandas as pd
from model import Model, total

roads = pd.read_csv("roads.csv")
made = {"Ninh Binh": 120, "Thanh Hoa": 70, "HCMC": -70, "Hanoi": -50, "Da Nang": -25, "Nha Trang": -15, "Can Tho": -30}

def cement(ships, sea=400):
    arcs = {}                                                    # (from, to, how): (cost, capacity)
    for a, b, km in zip(roads["from"], roads["to"], roads["km"]):
        arcs[a, b, "road"] = arcs[b, a, "road"] = (0.8 * km, None)
    arcs["Hai Phong", "HCMC", "sea"] = arcs["HCMC", "Hai Phong", "sea"] = (sea, ships)
    cities = {a for a, b, how in arcs}

    m = Model("cement")
    x = {k: m.var(" ".join(k), high=arcs[k][1]) for k in arcs}
    for c in cities:
        out  = total(x[k] for k in arcs if k[0] == c)
        into =
        m.add(out - into == made.get(c, 0), c)
    m.min(total(arcs[k][0] * x[k] for k in arcs))
    m.solve()
    worth = {c: round(m.price("Hanoi") - m.price(c)) for c in ("Da Nang", "Nha Trang", "HCMC", "Can Tho")}
    return m.value, worth, {k: x[k].value for k in arcs if x[k].value > 1e-6}

for ships in (0, 40, 80, 200):
    value, worth, flow = cement(ships)
    print(f"ships {ships:3}: {value:9,.0f}   worth more than in Hanoi: {worth}")
print(flow)`, check: R`
v, w, f = cement(40)
assert abs(v - 125720) < 1, f"{v}. Into a city: all arcs with k[1] == c."
assert w["HCMC"] == 1152
assert abs(cement(200)[0] - 84440) < 1`, hint: '<code>total(x[k] for k in arcs if k[1] == c)</code>', answer: R`import pandas as pd
from model import Model, total

roads = pd.read_csv("roads.csv")
made = {"Ninh Binh": 120, "Thanh Hoa": 70, "HCMC": -70, "Hanoi": -50, "Da Nang": -25, "Nha Trang": -15, "Can Tho": -30}

def cement(ships, sea=400):
    arcs = {}                                                    # (from, to, how): (cost, capacity)
    for a, b, km in zip(roads["from"], roads["to"], roads["km"]):
        arcs[a, b, "road"] = arcs[b, a, "road"] = (0.8 * km, None)
    arcs["Hai Phong", "HCMC", "sea"] = arcs["HCMC", "Hai Phong", "sea"] = (sea, ships)
    cities = {a for a, b, how in arcs}

    m = Model("cement")
    x = {k: m.var(" ".join(k), high=arcs[k][1]) for k in arcs}
    for c in cities:
        out  = total(x[k] for k in arcs if k[0] == c)
        into = total(x[k] for k in arcs if k[1] == c)
        m.add(out - into == made.get(c, 0), c)
    m.min(total(arcs[k][0] * x[k] for k in arcs))
    m.solve()
    worth = {c: round(m.price("Hanoi") - m.price(c)) for c in ("Da Nang", "Nha Trang", "HCMC", "Can Tho")}
    return m.value, worth, {k: x[k].value for k in arcs if x[k].value > 1e-6}

for ships in (0, 40, 80, 200):
    value, worth, flow = cement(ships)
    print(f"ships {ships:3}: {value:9,.0f}   worth more than in Hanoi: {worth}")
print(flow)`, done: 'Find the price of a ship at which nobody uses it any more: <code>cement(200, sea=1128)</code>. This is what the road costs from Hai Phong to HCMC. A competitor can take almost this price, as long as he is alone.' },
    { task: 'From the port to the factories. Let the solver find the largest flow, and read the smallest cut from the prices of the capacities.', start: R`from model import Model, total

roads = {("Port", "West"): 60, ("Port", "East"): 45, ("West", "Ring"): 40, ("West", "Bridge"): 30, ("East", "Bridge"): 25,
         ("East", "Ring"): 15, ("Ring", "Factories"): 45, ("Bridge", "Factories"): 50, ("Bridge", "Ring"): 15}

def through(roads):
    m = Model("flow")
    x = {k: m.var(" ".join(k)) for k in roads}
    for k in roads:
        m.add(x[k] <= roads[k], " ".join(k))
    for n in ("West", "East", "Ring", "Bridge"):                      # in = out, nothing stays here
        m.add(                                                                              , n)
    m.max(total(x[k] for k in roads if k[1] == "Factories"))
    m.solve()
    return m.value, [k for k in roads if m.price(" ".join(k)) > 0.5]

print(through(roads))
for wider in (55, 60, 70):
    print("bridge road with", wider, "->", through({**roads, ("Bridge", "Factories"): wider}))`, check: R`
assert abs(through(roads)[0] - 95) < 1e-6, f"{through(roads)[0]}. For each crossing: the sum of x[k] with k[1] == n equals the sum with k[0] == n."
assert abs(through({**roads, ("Bridge", "Factories"): 70})[0] - 100) < 1e-6`, hint: '<code>total(x[k] for k in roads if k[1] == n) == total(x[k] for k in roads if k[0] == n)</code>', answer: R`from model import Model, total

roads = {("Port", "West"): 60, ("Port", "East"): 45, ("West", "Ring"): 40, ("West", "Bridge"): 30, ("East", "Bridge"): 25,
         ("East", "Ring"): 15, ("Ring", "Factories"): 45, ("Bridge", "Factories"): 50, ("Bridge", "Ring"): 15}

def through(roads):
    m = Model("flow")
    x = {k: m.var(" ".join(k)) for k in roads}
    for k in roads:
        m.add(x[k] <= roads[k], " ".join(k))
    for n in ("West", "East", "Ring", "Bridge"):                      # in = out, nothing stays here
        m.add(total(x[k] for k in roads if k[1] == n) == total(x[k] for k in roads if k[0] == n), n)
    m.max(total(x[k] for k in roads if k[1] == "Factories"))
    m.solve()
    return m.value, [k for k in roads if m.price(" ".join(k)) > 0.5]

print(through(roads))
for wider in (55, 60, 70):
    print("bridge road with", wider, "->", through({**roads, ("Bridge", "Factories"): wider}))`, done: 'The roads with a price are the smallest cut. A price of 1 means: one container more here is one container more in total, as long as this cut stays the smallest one. After 55 other roads have the price.' },
    { task: '30 drivers, 30 tours. First without whole numbers. Then with the wish of the union: at most 113 hours for all together.', start: R`import random
from model import Model, total

r = random.Random(1)
N = range(30)
cost  = [[r.randint(10, 99) for j in N] for i in N]
hours = [[r.randint(1, 9) for j in N] for i in N]

def plan(limit=None, relax=True):
    m = Model("tours")
    x = {(i, j): m.var(f"{i} drives {j}", high=1, whole=True) for i in N for j in N}
    for i in N:
        m.add(total(x[i, j] for j in N) == 1, f"driver {i}")
        m.add(total(x[j, i] for j in N) == 1, f"tour {i}")
    if limit:
        m.add(                                               , "hours")
    m.min(total(cost[i][j] * x[i, j] for i, j in x))
    m.solve(relax=relax)                                              # relax=True: forget that numbers must be whole
    v = [x[k].value for k in x]
    return m.value, sum(1e-6 < a < 1 - 1e-6 for a in v), sum(hours[i][j] * x[i, j].value for i, j in x)

print("cost, broken numbers, hours")
print("free                ", plan())
print("113 hours, relaxed  ", plan(113))
print("113 hours, whole    ", plan(113, relax=False))`, check: R`
a, b, c = plan(), plan(113), plan(113, relax=False)
assert a[1] == 0 and abs(a[0] - 399) < 1e-6
assert b[1] > 0 and b[2] <= 113 + 1e-6, "The hours of all chosen pairs together: total(hours[i][j] * x[i, j] ...) <= limit"
assert abs(c[0] - 416) < 1e-6`, hint: '<code>total(hours[i][j] * x[i, j] for i, j in x) <= limit</code>', answer: R`import random
from model import Model, total

r = random.Random(1)
N = range(30)
cost  = [[r.randint(10, 99) for j in N] for i in N]
hours = [[r.randint(1, 9) for j in N] for i in N]

def plan(limit=None, relax=True):
    m = Model("tours")
    x = {(i, j): m.var(f"{i} drives {j}", high=1, whole=True) for i in N for j in N}
    for i in N:
        m.add(total(x[i, j] for j in N) == 1, f"driver {i}")
        m.add(total(x[j, i] for j in N) == 1, f"tour {i}")
    if limit:
        m.add(total(hours[i][j] * x[i, j] for i, j in x) <= limit, "hours")
    m.min(total(cost[i][j] * x[i, j] for i, j in x))
    m.solve(relax=relax)                                              # relax=True: forget that numbers must be whole
    v = [x[k].value for k in x]
    return m.value, sum(1e-6 < a < 1 - 1e-6 for a in v), sum(hours[i][j] * x[i, j].value for i, j in x)

print("cost, broken numbers, hours")
print("free                ", plan())
print("113 hours, relaxed  ", plan(113))
print("113 hours, whole    ", plan(113, relax=False))`, done: 'Only four numbers are broken, out of 900. This is typical: one extra rule breaks only a little. Good methods for large problems live from exactly that.' }],
  drills: [
    /* Part 1: 0-3 */
    { s: 'Count the roads', make: r => { const n = r.int(6, 9), d = Array.from({ length: n }, () => r.int(1, 5)); if (sum(d) % 2) d[0]++; return { q: `In a network with ${n} cities, the numbers of roads at the cities are ${d.join(', ')}. How many roads are there?`, num: sum(d) / 2, tol: .01, hint: 'Every road is counted at both ends.', steps: [`Sum: ${sum(d)}`, `Half of it: ${sum(d) / 2}`] }; } },
    { s: 'How many can you close?', make: r => { const n = r.int(8, 60), k = r.int(3, 30); return { q: `${n} cities are connected by ${n - 1 + k} roads. How many roads can be closed at most, so that you can still get from every city to every other one?`, num: k, tol: .01, hint: 'A tree is enough.', steps: [`Needed: $${n} - 1 = ${n - 1}$`, `$${n - 1 + k} - ${n - 1} = ${k}$`] }; } },
    { s: 'Ways with two roads', make: r => { const C = 'ABCDEF'.split(''), E = []; do { E.length = 0; for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) if (r.int(0, 9) < 6) E.push(C[i] + C[j]); } while (E.length < 7 || E.length > 11); const has = (a, b) => E.includes([a, b].sort().join('')), v = C.filter(k => has('A', k) && has(k, 'F')).length; return { q: `Roads: ${E.join(', ')} (all in both directions). How many ways lead from A to F with exactly two roads?`, num: v, tol: .01, hint: 'Which cities are neighbors of A and of F?', steps: [`Neighbors of A: ${C.filter(k => has('A', k)).join(', ') || 'none'}`, `Neighbors of F: ${C.filter(k => has('F', k)).join(', ') || 'none'}`, `Both: ${v}`] }; } },
    { s: 'How empty is a network?', make: r => { const n = r.int(20, 400), m = Math.round(n * r.int(11, 19) / 10); return { q: `A network has ${n} cities and ${m} roads. How many percent of all possible direct roads exist?`, num: 100 * m / (n * (n - 1) / 2), tol: .05, hint: 'Possible: n(n − 1)/2', steps: [`Possible: ${fmt(n * (n - 1) / 2)}`, `$${m} / ${plain(n * (n - 1) / 2)} = ${fmt(100 * m / (n * (n - 1) / 2), 2)}\\%$`] }; } },
    /* Part 2: 4-8 */
    { s: 'The shortest way', make: r => { const C = 'ABCDEF'.split(''), E = [['A', 'B'], ['A', 'C'], ['B', 'C'], ['B', 'D'], ['C', 'D'], ['C', 'E'], ['D', 'E'], ['D', 'F'], ['E', 'F']].map(e => [...e, r.int(2, 15)]), N = {}; E.forEach(([a, b, c]) => { (N[a] ??= []).push([b, c]); (N[b] ??= []).push([a, c]); }); const { D, P } = dijkstra(N, 'A'); return { q: `Roads in both directions: ${E.map(e => `${e[0]}${e[1]} ${e[2]}`).join(', ')}. How long is the shortest way from A to F?`, num: D.F, tol: .01, hint: 'Finish the cities in the order of their distance from A.', steps: [`Distances: ${C.map(c => `${c} ${D[c]}`).join(', ')}`, `Way: ${path(P, 'F').join(' → ')}, length ${D.F}`] }; } },
    { s: 'Which one is certain?', make: r => { const s = new Set(); while (s.size < 4) s.add(r.int(5, 40)); const [a, b, c, d] = s, x = Math.min(a, b, c), cost = r.int(1, 12); return { q: `Offers of the unfinished cities: P ${a}, Q ${b}, R ${c}, T ${d + 40}. The city with the smallest offer is finished now, and it has a road of ${cost} to T. What is the new offer of T?`, num: Math.min(d + 40, x + cost), tol: .01, hint: 'Compare the old offer with the way through the finished city.', steps: [`Finished: ${x === a ? 'P' : x === b ? 'Q' : 'R'} with ${x}`, `$\\min(${d + 40},\\ ${x} + ${cost}) = ${Math.min(d + 40, x + cost)}$`] }; } },
    { s: 'What does the arc cost?', make: r => { const k = r.int(20, 90) * 10, h1 = r.int(35, 45), k2 = Math.round(k * r.int(103, 118) / 1000) * 10, h2 = r.int(52, 65), a = r.int(6, 10), b = r.int(8, 20) * 10, t = r.int(0, 6) * 50, A = a * k + b * k / h1, B = a * k2 + b * k2 / h2 + t; return { q: `Way 1: ${k} km at ${h1} km per hour. Way 2: ${k2} km at ${h2} km per hour, toll ${t} thousand VND. A km costs ${a} thousand, an hour ${b} thousand. How much does the cheaper way cost (thousand VND)?`, num: Math.min(A, B), tol: 1, hint: 'Cost of the km, plus cost of the hours, plus toll.', steps: [`Way 1: $${a * k} + ${b} \\cdot ${plain(k / h1, 2)} = ${fmt(A)}$`, `Way 2: $${a * k2} + ${b} \\cdot ${plain(k2 / h2, 2)} + ${t} = ${fmt(B)}$`, `Cheaper: ${fmt(Math.min(A, B))}`] }; } },
    { s: 'With a stop on the way', make: r => { const K = ['Hanoi', 'Vinh', 'Hue', 'Da Nang', 'Quy Nhon', 'Nha Trang', 'HCMC', 'Can Tho', 'Pleiku', 'Da Lat'], a = r.pick(K), v = r.pick(K.filter(c => c !== a)), t = r.pick(K.filter(c => c !== a && c !== v)), D = KM(v); return { q: `From ${v} the shortest distances are: ${K.filter(c => c !== v).map(c => `${c} ${fmt(D[c])}`).join(', ')} km. A truck must go from ${a} to ${t} and pick up something in ${v}. How long is the way at least?`, num: D[a] + D[t], tol: .5, hint: 'Two shortest ways, one after the other.', steps: [`${a} – ${v}: ${fmt(D[a])}`, `${v} – ${t}: ${fmt(D[t])}`, `Together ${fmt(D[a] + D[t])}`] }; } },
    { s: 'Is the new road useful?', make: r => { const st = r.int(30, 90) * 10, a = r.int(5, 30) * 10, b = r.int(5, 30) * 10, k = r.int(3, 25) * 10, v = Math.max(0, st - a - k - b); return { q: `Today the shortest way from S to T has ${st} km. A new road from A to B has ${k} km. From S to A it is ${a} km, from B to T ${b} km (and the other direction is no use). How many km shorter does the way from S to T become?`, num: v, tol: .01, hint: 'If the new way is not shorter, nobody uses it.', steps: [`Over the new road: $${a} + ${k} + ${b} = ${a + k + b}$`, `$\\max(0,\\ ${st} - ${a + k + b}) = ${v}$`] }; } },
    /* Part 3: 9-13 */
    { s: 'When to replace', make: r => { const c1 = r.int(20, 32) * 10, c2 = c1 + r.int(14, 30) * 10, c3 = c2 + r.int(16, 36) * 10, c4 = c3 + r.int(18, 42) * 10, c = [0, c1, c2, c3, c4], f = [0], W = ['']; for (let j = 1; j < 5; j++) { f[j] = Infinity; for (let i = 0; i < j; i++) if (f[i] + c[j - i] < f[j]) { f[j] = f[i] + c[j - i]; W[j] = (W[i] ? W[i] + ' + ' : '') + (j - i); } } return { q: `A truck kept for 1, 2, 3 or 4 years costs ${c.slice(1).join(', ')} million in all. You need one for 4 years. How much does the best plan cost?`, num: f[4], tol: .01, hint: 'Best for 1 year, then for 2, for 3, for 4.', steps: [`Best for 1, 2, 3 years: ${f.slice(1, 4).join(', ')}`, `For 4 years: ${W[4]}, ${f[4]}`] }; } },
    { s: 'Orders as a way', make: r => { const d = Array.from({ length: 4 }, () => r.int(1, 9) * 10), K = r.int(4, 14) * 10, f = [0]; for (let j = 1; j < 5; j++) f[j] = Math.min(...f.slice(0, j).map((x, i) => x + K + sum(d.slice(i, j).map((q, t) => q * t)))); return { q: `Needs of four weeks: ${d.join(', ')} pieces. An order costs $${K}, and a piece costs $1 for each week in stock. How much does the best plan cost?`, num: f[4], tol: .01, hint: 'An arc from week i to week j: one order for the weeks i to j − 1.', steps: [`Best cost up to the end of week 1, 2, 3: ${f.slice(1, 4).join(', ')}`, `Up to week 4: ${f[4]}`] }; } },
    ...[0, 1].map(w => ({ s: w ? 'How late may it be?' : 'When is the project finished?', make: r => { const t = Object.fromEntries('ABCDEF'.split('').map(k => [k, r.int(2, 9)])), W = [['A', '', t.A, ''], ['B', '', t.B, ''], ['C', '', t.C, 'A'], ['D', '', t.D, 'AB'], ['E', '', t.E, 'B'], ['F', '', t.F, 'CD']], p = project(W), k = r.pick(['B', 'C', 'D', 'E']); return { q: `Jobs with weeks: A ${t.A}, B ${t.B}, C ${t.C} (after A), D ${t.D} (after A and B), E ${t.E} (after B), F ${t.F} (after C and D). ${w ? `How many weeks of slack does job ${k} have?` : 'After how many weeks is everything done?'}`, num: w ? p.l[k] - p.e[k] : p.L, tol: .01, hint: w ? 'Latest end minus earliest end.' : 'A job starts when all jobs before it are done.', steps: [`Earliest ends: ${Object.entries(p.e).map(([a, b]) => `${a} ${b}`).join(', ')}`, `Finished after ${p.L}`, w ? `Latest end of ${k}: ${p.l[k]}, slack ${p.l[k] - p.e[k]}` : ''].filter(Boolean) }; } })),
    { s: 'An arc that pays', make: r => { const ab = r.int(3, 12), ac = r.int(3, 12), bc = -r.int(1, 9), bd = r.int(4, 15), cd = r.int(2, 12), C = Math.min(ac, ab + bc), D = Math.min(ab + bd, C + cd); return { q: `One-way arcs: A→B ${ab}, A→C ${ac}, B→C −${-bc} (you earn), B→D ${bd}, C→D ${cd}. What does the cheapest way from A to D cost?`, num: D, tol: .01, hint: 'First the best cost to C, over both ways.', steps: [`To C: $\\min(${ac},\\ ${ab} - ${-bc}) = ${C}$`, `To D: $\\min(${ab + bd},\\ ${C} + ${cd}) = ${D}$`] }; } },
    /* Part 4: 14-18 */
    { s: 'Around the circle', make: r => { const c = Array.from({ length: 4 }, () => r.int(10, 95) * 10); return { q: `Costs per ton: mill 1 to city X ${c[0]}, mill 1 to city Y ${c[1]}, mill 2 to X ${c[2]}, mill 2 to Y ${c[3]}. Today mill 1 delivers X and mill 2 delivers Y. You exchange one ton: mill 1 sends it to Y and mill 2 to X. How much does the cost change? (Negative: cheaper.)`, num: c[1] + c[2] - c[0] - c[3], tol: .01, hint: 'Two routes become larger, two smaller.', steps: [`$+${c[1]} + ${c[2]} - ${c[0]} - ${c[3]} = ${c[1] + c[2] - c[0] - c[3]}$`] }; } },
    { s: 'How far around?', make: r => { const d = r.int(3, 60) * 10, a = [r.int(5, 60), r.int(5, 60)], b = [r.int(5, 60), r.int(5, 60)]; return { q: `A circle saves ${d} per ton. Routes that become smaller carry ${a.join(' and ')} tons now, routes that become larger carry ${b.join(' and ')}. How much can you save?`, num: d * Math.min(...a), tol: .01, hint: 'A route cannot carry less than nothing.', steps: [`Possible: ${Math.min(...a)} tons`, `$${Math.min(...a)} \\cdot ${d} = ${fmt(d * Math.min(...a))}$`] }; } },
    { s: 'Does a new route pay?', make: r => { const u = r.int(0, 50) * 10, v = u + r.int(5, 90) * 10, c = r.int(5, 99) * 10; return { q: `In the best plan a ton is worth ${u} at the mill and ${v} in the city. A new direct route costs ${c} per ton. How much do you save with the first ton on it? (0, if it does not help.)`, num: Math.max(0, v - u - c), tol: .01, hint: 'What the ton wins on the way, minus the way.', steps: [`It wins $${v} - ${u} = ${v - u}$`, `$\\max(0,\\ ${v - u} - ${c}) = ${Math.max(0, v - u - c)}$`] }; } },
    { s: 'Two mills, two cities', make: r => { const s = [r.int(2, 9) * 10, r.int(2, 9) * 10], T = s[0] + s[1], a = r.int(1, T / 10 - 1) * 10, d = [a, T - a], c = Array.from({ length: 4 }, () => r.int(1, 20)), lo = Math.max(0, s[0] - d[1]), hi = Math.min(s[0], d[0]), g = x => c[0] * x + c[1] * (s[0] - x) + c[2] * (d[0] - x) + c[3] * (d[1] - s[0] + x), k = c[0] - c[1] - c[2] + c[3], x = k < 0 ? hi : lo; return { q: `Mill 1 makes ${s[0]} tons and mill 2 makes ${s[1]}. City X needs ${d[0]}, city Y ${d[1]}. Costs per ton: 1→X ${c[0]}, 1→Y ${c[1]}, 2→X ${c[2]}, 2→Y ${c[3]}. What does the best plan cost?`, num: g(x), tol: .01, hint: 'Say x tons go from 1 to X. Everything else follows. Is more x better or worse?', steps: [`$x$ lies between ${lo} and ${hi}`, `One ton more on 1→X changes the cost by $${c[0]} - ${c[1]} - ${c[2]} + ${c[3]} = ${k}$, so $x = ${x}$`, `Cost ${fmt(g(x))}`] }; } },
    { s: 'The price of a city', make: r => { const u = [r.int(0, 40) * 10, r.int(0, 40) * 10], c1 = r.int(5, 60) * 10, c2 = r.int(5, 60) * 10, y = u[0] + c1, u3 = y - c2; return { q: `The best plan uses the routes A→X (cost ${c1}) and B→X (cost ${c2}). At mill A a ton is worth ${u[0]}. How much is it worth at mill B?`, num: u3, tol: .01, hint: 'On a used route, the ton wins exactly what the way costs.', steps: [`In X: $${u[0]} + ${c1} = ${y}$`, `At B: $${y} - ${c2} = ${u3}$`] }; } },
    /* Part 5: 19-23 */
    { s: 'The balance of a node', make: r => { const i = [r.int(10, 90), r.int(10, 90)], b = r.int(-8, 8) * 5, o = r.int(5, i[0] + i[1] + b > 10 ? i[0] + i[1] + b : 5); return { q: `Into a city come ${i.join(' and ')} tons. ${b > 0 ? `It makes ${b} tons itself.` : b < 0 ? `It uses ${-b} tons itself.` : 'It makes and uses nothing.'} ${o} tons leave on one road, and the rest on a second one. How much is on the second road?`, num: i[0] + i[1] + b - o, tol: .01, hint: 'Out minus in is what it makes.', steps: [`All that leaves: $${i[0]} + ${i[1]} ${b < 0 ? '-' : '+'} ${Math.abs(b)} = ${i[0] + i[1] + b}$`, `Second road: ${i[0] + i[1] + b - o}`] }; } },
    { s: 'Fill the cheapest way first', make: r => { const c = [r.int(10, 40), r.int(41, 70), r.int(71, 120)], u = [r.int(3, 20) * 5, r.int(3, 20) * 5], Q = u[0] + r.int(1, 30) * 5, x = Math.min(u[1], Q - u[0]), z = Q - u[0] - x; return { q: `${Q} tons must go from A to B. Three ways: by train ${c[0]} per ton (at most ${u[0]} tons), by ship ${c[1]} (at most ${u[1]}), by truck ${c[2]} (no limit). What does the cheapest flow cost?`, num: u[0] * c[0] + x * c[1] + z * c[2], tol: .01, hint: 'Train, then ship, then truck.', steps: [`Train ${u[0]}, ship ${x}, truck ${z}`, `$${u[0]} \\cdot ${c[0]} + ${x} \\cdot ${c[1]} + ${z} \\cdot ${c[2]} = ${fmt(u[0] * c[0] + x * c[1] + z * c[2])}$`] }; } },
    { s: 'Who earns on the narrow way?', make: r => { const t = r.int(60, 140) * 10, s = r.int(20, 55) * 10, u = r.int(2, 12) * 10, Q = u + r.int(-3, 6) * 10, full = Q > u; return { q: `${Q} tons a month go from A to B. A truck costs ${fmt(t)} per ton (no limit), a ship ${s} per ton for at most ${u} tons. The price in B is the cost of the last ton. How much more is a ton worth in B than in A?`, num: full ? t : s, tol: .01, hint: 'How does the last ton travel?', steps: [full ? `The ship is full after ${u} tons, and ${Q - u} go by truck` : `All ${Q} tons fit on the ship`, `The last ton costs ${fmt(full ? t : s)}`] }; } },
    { s: 'Empty trucks go home', make: r => { let b; do { b = [r.int(-9, 9), r.int(-9, 9), r.int(-9, 9)]; b.push(-sum(b)); } while (Math.abs(b[3]) > 15 || b.includes(0)); const k = [r.int(4, 30) * 10, r.int(4, 30) * 10, r.int(4, 30) * 10], f = [b[0], b[0] + b[1], b[0] + b[1] + b[2]], v = sum(f.map((x, i) => Math.abs(x) * k[i])); return { q: `Four cities lie on one road, ${k.join(', ')} km between them. At the end of the week the cities have too many (+) or too few (−) empty trucks: ${b.map(x => (x > 0 ? '+' : '−') + Math.abs(x)).join(', ')}. How many km do the empty trucks drive at least?`, num: v, tol: .01, hint: 'On each piece of road, everything that is too much on the left side must cross.', steps: [`Trucks on the three pieces: ${f.map(Math.abs).join(', ')}`, `$${f.map((x, i) => `${Math.abs(x)} \\cdot ${k[i]}`).join(' + ')} = ${fmt(v)}$`] }; } },
    { s: 'Too much or too little', make: r => { const m = [r.int(3, 12) * 10, r.int(3, 12) * 10], d = [r.int(2, 9) * 10, r.int(2, 9) * 10, r.int(2, 9) * 10], p = r.int(2, 9) * 10, x = Math.max(0, sum(d) - sum(m)); return { q: `Mills make ${m.join(' and ')} tons, cities need ${d.join(', ')}. Each missing ton costs ${p} thousand VND. How much does the source "missing" cost at least?`, num: x * p, tol: .01, hint: 'Needs minus production, but not below 0.', steps: [`Needs ${sum(d)}, made ${sum(m)}`, `Missing ${x} tons: ${x * p} thousand`] }; } },
    /* Part 6: 24-27 */
    ...[['The capacity of a cut', 'line'], ['How much gets through?', 'max'], ['A wider road', 'more']].map(([s, w]) => ({ s, make: r => { const A = [['S', 'A'], ['S', 'B'], ['A', 'B'], ['A', 'T'], ['B', 'T']].map(e => [...e, r.int(3, 20)]), C = cuts(A, 'S', 'T'), v = C[0][0], T = A.map(a => `${a[0]}→${a[1]} ${a[2]}`).join(', '), k = r.int(0, 3), S = [['S'], ['S', 'A'], ['S', 'B'], ['S', 'A', 'B']][k], val = Z => sum(A.filter(a => Z.includes(a[0]) && !Z.includes(a[1])).map(a => a[2])), all = [['S'], ['S', 'A'], ['S', 'B'], ['S', 'A', 'B']].map(Z => `{${Z.join(', ')}} ${val(Z)}`); if (w === 'line') return { q: `Capacities: ${T}. What is the capacity of the cut with {${S.join(', ')}} on the side of S?`, num: val(S), tol: .01, hint: 'Only arcs that lead from this group to the outside. Arcs that lead into it do not count.', steps: [A.filter(a => S.includes(a[0]) && !S.includes(a[1])).map(a => `${a[0]}→${a[1]} ${a[2]}`).join(', '), `Together ${val(S)}`] }; if (w === 'max') return { q: `Capacities (one-way): ${T}. What is the largest flow from S to T?`, num: v, tol: .01, hint: 'There are only four cuts. The smallest one is the answer.', steps: [all.join('; '), `Smallest: ${v}`] }; const i = r.int(0, 4), e = r.int(2, 10), n = cuts(A.map((a, j) => j === i ? [a[0], a[1], a[2] + e] : a), 'S', 'T')[0][0]; return { q: `Capacities (one-way): ${T}. The arc ${A[i][0]}→${A[i][1]} gets ${e} more. By how much does the largest flow from S to T grow?`, num: n - v, tol: .01, hint: 'The smallest cut before and after.', steps: [`Before: ${all.join('; ')}, so ${v}`, `After: ${n}`, `Growth ${n - v}`] }; } })),
    { s: 'One way after the other', make: r => { const a = Array.from({ length: 3 }, () => r.int(5, 40)), b = Array.from({ length: 3 }, () => r.int(5, 40)), c = r.int(20, 90), v = Math.min(c, Math.min(...a) + Math.min(...b)); return { q: `Two separate ways lead from the depot to a bridge. The roads of way 1 can carry ${a.join(', ')} trucks per hour, those of way 2 ${b.join(', ')}. The bridge itself can carry ${c}. How many trucks per hour can cross the bridge?`, num: v, tol: .01, hint: 'The narrowest road of each way. Then the bridge.', steps: [`Way 1: ${Math.min(...a)}, way 2: ${Math.min(...b)}`, `$\\min(${c},\\ ${Math.min(...a) + Math.min(...b)}) = ${v}$`] }; } },
    /* Part 7: 28-31 */
    { s: 'Until the first number is whole', make: r => { const p = () => r.int(11, 89) / 10, a = [p(), p()], b = [p(), p()].map(x => Number.isInteger(x) ? x + .3 : x); a.forEach((x, i) => { if (Number.isInteger(x)) a[i] = x + .4; }); const up = Math.min(...a.map(x => Math.ceil(x) - x), ...b.map(x => x - Math.floor(x))); return { q: `A circle of broken numbers. Two arcs with ${a.map(x => fmt(x, 1)).join(' and ')} become larger, two arcs with ${b.map(x => fmt(x, 1)).join(' and ')} become smaller, all by the same amount. By how much must you change them until the first number is whole?`, num: up, tol: .001, hint: 'How far is each number from the next whole number in its direction?', steps: [`Larger: ${a.map(x => fmt(Math.ceil(x) - x, 1)).join(', ')}`, `Smaller: ${b.map(x => fmt(x - Math.floor(x), 1)).join(', ')}`, `Smallest: ${fmt(up, 1)}`] }; } },
    { s: 'Three drivers, three tours', make: r => { const c = Array.from({ length: 3 }, () => Array.from({ length: 3 }, () => r.int(10, 60))), P = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]], v = P.map(p => sum(p.map((j, i) => c[i][j]))), m = Math.min(...v); return { q: `Costs of driver 1 for the tours X, Y, Z: ${c[0].join(', ')}. Driver 2: ${c[1].join(', ')}. Driver 3: ${c[2].join(', ')}. Each takes one tour. What does the best plan cost?`, num: m, tol: .01, hint: 'There are only 6 plans.', steps: [`The six plans: ${v.join(', ')}`, `Smallest: ${m}`] }; } },
    { s: 'How many routes are used?', make: r => { const m = r.int(3, 40), n = r.int(20, 900); return { q: `${m} factories deliver ${n} customers. A corner of the transportation model uses at most how many routes?`, num: m + n - 1, tol: .01, hint: 'The used routes form a tree.', steps: [`Nodes: $${m} + ${n} = ${m + n}$`, `A tree has one arc less: ${m + n - 1} of ${fmt(m * n)} possible ones`] }; } },
    { s: 'What does the extra rule cost?', make: r => { const a = r.int(300, 900), b = a + r.int(20, 90) / 10, c = Math.ceil(b) + r.int(0, 9); return { q: `A plan for drivers costs ${a} without the rule of the union. With the rule, the relaxed model says ${fmt(b, 1)}, and the best whole plan costs ${c}. How many percent more does the company pay because of the rule?`, num: 100 * (c / a - 1), tol: .02, hint: 'Compare the two plans that somebody can really drive.', steps: [`$${c} / ${a} - 1 = ${fmt(100 * (c / a - 1), 2)}\\%$`, `(The relaxed ${fmt(b, 1)} is only a lower limit.)`] }; } }],
  quiz: [
    { q: 'What makes a connected network a tree?', opts: [['It has no circle, so there is exactly one way between two nodes', 'With n nodes it has n − 1 arcs.'], ['All arcs have the same length', 'Lengths are free.'], ['Each node has two arcs', 'That would be a circle or a line.']] },
    { q: 'When is a city finished in the method of Dijkstra?', opts: [['When it has the smallest offer of all unfinished cities', 'No other way can be shorter, because no arc is negative.'], ['When it gets its first offer', 'A better one can come later.'], ['When all its neighbors are finished', 'It is finished before that.']] },
    { q: 'Offers: A 12, B 9, C 15. B is finished now, and it has a road of 4 to C. What is the new offer of C?', num: 13, tol: .01, hint: '9 + 4', why: 'min(15, 13) = 13' },
    { q: 'What must be true for the arcs, so that Dijkstra is always right?', opts: [['No negative costs', 'With them, a longer first piece can win later.'], ['Whole numbers', 'Any positive number works.'], ['Costs in kilometers', 'Hours or money work, too.']] },
    { q: 'Which way decides how long a project takes?', opts: [['The longest one', 'All jobs must be done, so the slowest chain counts.'], ['The shortest one', 'This is the right question for a truck.'], ['The one with the most jobs', 'Weeks count, not the number of jobs.']] },
    { q: 'A job ends in week 9 at the earliest and may end in week 12. It takes 5 weeks more than planned. How many weeks later is the project finished?', num: 2, tol: .01, hint: 'Slack 3', why: '5 − 3 = 2' },
    { q: 'When is a transport plan the best one?', opts: [['If no circle of changes makes it cheaper', 'Tolstoi used this in 1930.'], ['If every customer gets goods from the nearest mill', 'The mill may not have enough.'], ['If all routes are used', 'A best plan uses only a few.']] },
    { q: 'A ton is worth 200 at the mill and 650 in the city. The way costs 500. What do you know?', opts: [['This route stays empty in the best plan', 'The ton would win 450 and pay 500.'], ['This route is used', 'On a used route both are equal.'], ['The plan is not the best one', 'Only a route that costs less than 450 would show this.']] },
    { q: 'The ships are full, and trucks carry the rest at 1,000 per ton. The ship costs 400. By how much is a ton in the south more expensive than in the north?', opts: [['1,000', 'The last ton makes the price.'], ['400', 'Only if there is still room on the ships.'], ['700', 'Prices are not made by averages.']] },
    { q: 'Arcs from S: 30 and 25. Arcs into T: 20 and 28. What is the largest flow at most?', num: 48, tol: .01, hint: 'Two cuts', why: 'min(55, 48) = 48' },
    { q: 'You widen the narrowest road by 20, but only 5 more trucks get through. Why?', opts: [['Now another cut is the smallest one', 'Bottlenecks move.'], ['The drivers do not know the road yet', 'The model has no drivers.'], ['The program found the wrong cut', 'It was the smallest one before.']] },
    { q: 'What makes the best plan of a network model whole?', opts: [['Whole needs and whole capacities', 'A circle of broken numbers can always be removed.'], ['Whole costs', 'They may be broken.'], ['The option whole=True', 'You can leave it out.']] },
    { q: 'Which extra rule destroys the gift of whole numbers?', opts: [['"All tours together at most 113 hours"', 'It connects all arcs and is no balance at a node.'], ['"At most 40 tons on this road"', 'This is a capacity, and part of the model.'], ['"This city makes 10 tons more"', 'It only changes one b.']] }],
  handoff: ['r6', 'All mills in this lesson were already there. But who decided that one should stand in Da Nang? R6 asks where to put a warehouse and how many you need. Opening one costs money before the first box moves, so the gift of whole numbers is gone, and you will need everything from R4 and R5 together.'],
  figs: {
    wave(b) { figure(b, 'The water arrives', 'Green cities are finished. Blue cities have an offer. The numbers are distances from the start.'); let s = 'Nha Trang', w = 1, k = 5; const say = el('<p class="say" role="status"></p>'), run = () => { const D = { [s]: 0 }, P = {}, done = []; let last = null, fresh = []; for (let i = 0; i <= k; i++) { const x = Object.keys(D).filter(c => !done.includes(c)).sort((a, c) => D[a] - D[c])[0]; if (!x) break; done.push(x); last = x; fresh = []; NEAR[x].forEach(e => { const d = D[x] + e[w]; if (!done.includes(e[0]) && d < (D[e[0]] ?? Infinity) - 1e-9) { fresh.push([e[0], d, D[e[0]]]); D[e[0]] = d; P[e[0]] = x; } }); } return { D, P, done, last, fresh }; }, u = () => w === 1 ? 'km' : 'hours', f = v => fmt(v, w - 1), draw = plot(b, 500, W => { const m = chart(W), { D, P, done, last } = run(); return Roads.map(r => m.road(r[0], r[1])).join('') + Object.entries(P).map(([c, p]) => m.road(c, p, done.includes(c) ? 'teal' : 'blue', done.includes(c) ? 4 : 2.5)).join('') + Object.keys(Cities).map(c => { return `<circle cx="${m.X(c)}" cy="${m.Y(c)}" r="${c === last ? 7.5 : 5}" fill="var(--${c === last ? 'hot' : done.includes(c) ? 'teal' : D[c] !== undefined ? 'blue' : 'line'})"/>` + (D[c] !== undefined ? m.label(c, ' ' + f(D[c])) : ''); }).join(''); }, 'The road network of Vietnam with 25 cities. The finished area grows from the start', true), go = () => { draw(); const { D, done, last, fresh } = run(), open = Object.keys(D).filter(c => !done.includes(c)).sort((a, c) => D[a] - D[c]); say.innerHTML = `<b>${last}</b> is finished with ${f(D[last])} ${u()}. ${fresh.length ? 'New offers: ' + fresh.map(([c, d, o]) => `${c} ${f(d)}${o !== undefined ? ` (before: ${f(o)})` : ''}`).join(', ') + '.' : 'No new offers.'} ${open.length ? `Next: ${open[0]}.` : 'All cities are finished.'}`; }; b.append(say); controls(b, seg('Start', [['Nha Trang', 'Nha Trang'], ['Hanoi', 'Hanoi'], ['HCMC', 'HCMC']], s, v => { s = v; go(); }), seg('Count', [['1', 'Kilometers'], ['2', 'Hours']], '1', v => { w = +v; go(); }), range('Step', { min: 0, max: 24, value: k, show: v => v + 1 }, v => { k = v; go(); })); go(); },
    route(b) { figure(b, 'Shortest and fastest', 'Click two cities. Blue: fewest kilometers. Red: fewest hours. Two trucks start together and drive at the speed of each road.'); let S = ['Hanoi', 'HCMC']; const say = el('<p class="say" role="status"></p>'), two = () => [1, 2].map(w => path(dijkstra(NEAR, S[0], w).P, S[1])), draw = plot(b, 500, W => { const m = chart(W), [p, q] = S.length > 1 ? two() : [[], []], L = (a, c, k) => a.slice(1).map((x, i) => m.road(a[i], x, c, k)).join(''); const tp = along(p, 2), tq = along(q, 2), top = Math.max(tp, tq) * 1.12, ride_ = (a, t, c) => a.length > 1 ? `<path d="M${a.map(x => m.X(x).toFixed(1) + ' ' + m.Y(x).toFixed(1)).join('L')}" fill="none" stroke="none" data-go="${(1.5 + top / 5).toFixed(1)},${c},1,6.5,${(t / top).toFixed(3)}"/>` : ''; return Roads.map(r => m.road(r[0], r[1])).join('') + L(p, 'blue', 9) + L(q, 'hot', 4) + ride_(p, tp, 'blue') + ride_(q, tq, 'hot') + Object.keys(Cities).map(c => m.label(c)).join('') + Object.keys(Cities).map(c => `<g role="button" tabindex="0" data-c="${c}" aria-label="${c}" style="cursor:pointer"><circle cx="${m.X(c)}" cy="${m.Y(c)}" r="13" fill="transparent"/><circle cx="${m.X(c)}" cy="${m.Y(c)}" r="${S.includes(c) ? 8 : 5}" fill="var(--${S.includes(c) ? 'ink' : 'teal'})"/></g>`).join(''); }, 'Map with two ways between two cities', true), go = () => { draw(); if (S.length < 2) { say.innerHTML = `From <b>${S[0]}</b> to …? Click the second city.`; return; } const [p, q] = two(), t = x => `${fmt(along(x, 1))} km, ${fmt(along(x, 2), 1)} hours`; say.innerHTML = p.join() === q.join() ? `${S.join(' – ')}: ${t(p)}. The shortest way is also the fastest: over ${p.slice(1, -1).join(', ') || 'no other city'}.` : `${S.join(' – ')}. Shortest: <b>${t(p)}</b>, over ${p.slice(1, -1).filter(x => !q.includes(x)).join(', ')}. Fastest: <b>${t(q)}</b>, over ${q.slice(1, -1).filter(x => !p.includes(x)).join(', ')}.`; }, hit = e => { const g = e.target.closest('[data-c]'); if (!g || (e.key && e.key !== 'Enter' && e.key !== ' ')) return; if (e.key) e.preventDefault(); const c = g.dataset.c; S = S.length > 1 ? [c] : S[0] === c ? S : [...S, c]; go(); }; b.append(legend([['Fewest kilometers', 'var(--blue)'], ['Fewest hours', 'var(--hot)']]), say); b.addEventListener('click', hit); b.addEventListener('keydown', hit); go(); },
    truck(b) { figure(b, 'Five years, one truck at a time', 'Each arc is one truck, from buying to selling. Choose when you sell.'); let cut = new Set([2]), more = 0; const say = el('<p class="say" role="status"></p>'), len = (i, j) => keep(j - i, i >= 2 ? more : 0), cost = P => sum(P.slice(1).map((j, i) => len(P[i], j))), best = () => { let o = null; for (let k = 0; k < 16; k++) { const P = [0, ...[1, 2, 3, 4].filter(i => k >> (i - 1) & 1), 5], c = cost(P); if (!o || c < o[0]) o = [c, P]; } return o; }, now = () => [0, ...[...cut].sort(), 5], draw = plot(b, 230, W => { const X = i => 24 + i * (W - 48) / 5, P = now(), arc = (i, j, c, k, up) => `<path d="M${X(i)} 170Q${(X(i) + X(j)) / 2} ${170 - up} ${X(j)} 170" fill="none" stroke="var(--${c})" stroke-width="${k}"/>`; let o = ''; for (let i = 0; i < 5; i++) for (let j = i + 1; j < 6; j++) o += arc(i, j, 'line', 1.5, 62 * (j - i)); P.slice(1).forEach((j, n) => { const i = P[n]; o += arc(i, j, 'teal', 5, 62 * (j - i)) + `<text x="${(X(i) + X(j)) / 2}" y="${170 - 31 * (j - i) - 8}" text-anchor="middle" font-weight="700">${fmt(len(i, j))}</text>`; }); return o + [0, 1, 2, 3, 4, 5].map(i => `<circle cx="${X(i)}" cy="170" r="${P.includes(i) ? 8 : 5}" fill="var(--${P.includes(i) ? 'navy' : 'soft'})"/><text x="${X(i)}" y="200" text-anchor="middle" font-size="12.500">${i ? 'year ' + i : 'start'}</text>`).join(''); }, 'Six points in time and arcs between them. The chosen arcs are thick', true), pick = el(`<div class="seg" role="group" aria-label="Sell and buy a new one after">${[1, 2, 3, 4].map(i => `<button type="button" data-k="${i}" aria-pressed="${cut.has(i)}">Sell after ${i}</button>`).join('')}</div>`), go = () => { draw(); $$('button', pick).forEach(x => x.setAttribute('aria-pressed', cut.has(+x.dataset.k))); const c = cost(now()), [m, P] = best(); say.innerHTML = `Your plan costs <b>${fmt(c)} million</b>. ${c === m ? 'No other plan is cheaper.' : `The shortest way costs ${fmt(m)}: ${P.slice(1).map((j, i) => j - P[i]).join(' + ')} years.`}`; }; pick.onclick = e => { const x = e.target.closest('button'); if (!x) return; const k = +x.dataset.k; cut.has(k) ? cut.delete(k) : cut.add(k); go(); }; b.append(say); controls(b, pick, range('New trucks cost more from year 3 on (million)', { min: 0, max: 300, step: 20, value: 0, show: v => '+' + v }, v => { more = v; go(); })); go(); },
    project(b) { figure(b, 'Which job decides?', 'Red jobs are critical. The thin line shows the slack.'); let c = 7, f = 4; const say = el('<p class="say" role="status"></p>'), W = () => WORK.map(w => w[0] === 'C' ? [...w.slice(0, 2), c, w[3]] : w[0] === 'F' ? [...w.slice(0, 2), f, w[3]] : w), draw = plot(b, 300, w => { const J = W(), p = project(J), x0 = w < 500 ? 28 : 190, X = v => x0 + v * (w - x0 - 14) / 19; return [0, 5, 10, 15].map(v => `<path d="M${X(v)} 8V262" stroke="var(--line)"/><text x="${X(v)}" y="284" text-anchor="middle">${v}</text>`).join('') + J.map(([k, n, t], i) => { const y = 12 + i * 28, e = p.e[k], l = p.l[k], hot = l === e; return `<text x="${x0 - 8}" y="${y + 15}" text-anchor="end" font-size="13">${w < 500 ? k : n}</text><rect x="${X(e - t)}" y="${y}" width="${X(e) - X(e - t)}" height="20" rx="5" fill="var(--${hot ? 'hot' : 'teal'})"/>` + (hot ? '' : `<path d="M${X(e)} ${y + 10}H${X(l)}" stroke="var(--teal)" stroke-width="3" stroke-dasharray="3 4"/>`); }).join('') + `<text x="${w - 12}" y="298" text-anchor="end">weeks</text>`; }, 'Bars for nine jobs over time', true), go = () => { draw(); const J = W(), p = project(J), n = J.filter(([k]) => p.e[k] === p.l[k]).map(w => w[0]); say.innerHTML = `Open after <b>${p.L} weeks</b>. Critical: ${n.join(', ')}. ${n.length > 5 ? 'Two chains are critical now, so one of them alone is not worth speeding up.' : ''}`; }; b.append(say); controls(b, range('C: racks, weeks', { min: 3, max: 11, value: c }, v => { c = v; go(); }), range('F: software, weeks', { min: 2, max: 9, value: f }, v => { f = v; go(); })); go(); },
    table(b) { figure(b, 'Walk in a circle', 'This is the plan of the planner, in tons. Click an empty field. You see the circle and what it changes.'); const M = Object.keys(MILL), C = Object.keys(NEED), key = (m, c) => m + '>' + c; let x, basis, cyc = null, enter = null; const host = el('<div class="scroll"></div>'), say = el('<p class="say" role="status"></p>'), reset = () => { x = { ...GREEDY }; basis = new Set(Object.keys(GREEDY)); cyc = enter = null; }, circle = (m, c) => { const A = {}; basis.forEach(k => { const [p, q] = k.split('>'); (A['m' + p] ??= []).push('c' + q); (A['c' + q] ??= []).push('m' + p); }); const P = { ['c' + c]: null }, Q = ['c' + c]; for (const u of Q) (A[u] || []).forEach(v => { if (!(v in P)) { P[v] = u; Q.push(v); } }); const o = [[key(m, c), 1]]; let u = 'm' + m, s = -1; if (!(u in P)) return null; while (P[u] !== null) { const v = P[u]; o.push([u[0] === 'm' ? key(u.slice(1), v.slice(1)) : key(v.slice(1), u.slice(1)), s]); s = -s; u = v; } return o; }, d = k => { const [m, c] = k.split('>'); return FAR[m][c]; }, view = () => { host.innerHTML = `<table><thead><tr><th></th>${C.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${M.map(m => `<tr><th scope="row">${m}</th>${C.map(c => { const k = key(m, c), s = cyc?.find(e => e[0] === k)?.[1], v = x[k] || 0; return `<td style="padding:4px"><button type="button" data-k="${k}" ${basis.has(k) ? 'disabled' : ''} aria-label="${m} to ${c}, ${v} tons" style="display:block;width:100%;min-width:66px;white-space:nowrap;padding:4px;min-height:48px;border-radius:9px;color:inherit;opacity:1;cursor:${basis.has(k) ? 'default' : 'pointer'};background:${s ? `color-mix(in srgb,var(--${s > 0 ? 'teal' : 'hot'}) 26%,transparent)` : 'transparent'};border:2px solid ${s ? `var(--${s > 0 ? 'teal' : 'hot'})` : 'var(--line)'}"><b>${basis.has(k) ? v : s ? '0' : '·'}</b>${s ? (s > 0 ? ' +' : ' −') : ''}<br><small>${fmt(d(k))}</small></button></td>`; }).join('')}</tr>`).join('')}</tbody></table>`; const now = `The plan costs <b>${fmt(tonkm(Object.fromEntries(Object.entries(x).filter(e => e[1]))))} ton-km</b>.`; if (!cyc) { say.innerHTML = now + (tonkm(x) === 61075 ? ' This is the best one: no circle helps.' : ''); move.disabled = true; return; } const g = sum(cyc.map(([k, s]) => s * d(k))), q = Math.min(...cyc.filter(e => e[1] < 0).map(e => x[e[0]] || 0)); say.innerHTML = `${now} This circle: ${cyc.map(([k, s]) => (s > 0 ? '+' : '−') + fmt(d(k))).join(' ')} = <b>${fmt(g)} per ton</b>, for at most ${q} tons.`; move.disabled = false; }, move = el('<button type="button" class="go">Move as much as possible</button>'), back = el('<button type="button" class="go">Start again</button>'); host.onclick = e => { const t = e.target.closest('[data-k]'); if (!t || t.disabled) return; const [m, c] = t.dataset.k.split('>'); enter = t.dataset.k; cyc = circle(m, c); view(); }; move.onclick = () => { if (!cyc) return; const minus = cyc.filter(e => e[1] < 0), q = Math.min(...minus.map(e => x[e[0]] || 0)), out = minus.find(e => (x[e[0]] || 0) === q)[0]; cyc.forEach(([k, s]) => { x[k] = (x[k] || 0) + s * q; }); basis.delete(out); delete x[out]; basis.add(enter); cyc = enter = null; view(); }; back.onclick = () => { reset(); view(); }; reset(); cyc = circle('HCMC', 'Quy Nhon'); enter = 'HCMC>Quy Nhon'; b.append(host, say); controls(b, move, back); view(); },
    flow(b) { figure(b, 'Cement in Vietnam', 'The thicker a line, the more tons. At the cities: what a ton is worth more than in Hanoi, in thousand VND.'); let cap = 40, sea = 400; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 500, W => { const m = chart(W), r = cement(cap, sea), U = {}, show = ['Hai Phong', 'Da Nang', 'Nha Trang', 'HCMC', 'Can Tho']; let ship = 0; r.A.forEach(([a, c], i) => { if (i >= Roads.length * 2) ship += r.F[i]; else U[[a, c].sort().join('|')] = (U[[a, c].sort().join('|')] || 0) + r.F[i]; }); const [x1, y1, x2, y2] = [m.X('Hai Phong'), m.Y('Hai Phong'), m.X('HCMC'), m.Y('HCMC')], bow = m.X('Quy Nhon') + (W < 500 ? 24 : 110); return Roads.map(q => m.road(q[0], q[1], 'line', 2)).join('') + Object.entries(U).filter(e => e[1] > .01).map(([k, v]) => m.road(...k.split('|'), 'teal', 1.5 + v / 9)).join('') + r.A.map(([a, c], i) => i < Roads.length * 2 && r.F[i] > .01 ? `<path d="M${m.X(a).toFixed(1)} ${m.Y(a).toFixed(1)}L${m.X(c).toFixed(1)} ${m.Y(c).toFixed(1)}" stroke="none" data-go="${(Math.hypot(m.X(a) - m.X(c), m.Y(a) - m.Y(c)) / 26 + .6).toFixed(1)},navy,1,${(2.2 + Math.min(3, r.F[i] / 40)).toFixed(1)}"/>` : '').join('') + (ship ? `<path d="${r.F.at(-2) >= r.F.at(-1) ? `M${x1} ${y1}C${bow + 10} ${y1 + 80} ${bow + 40} ${y2 - 40} ${x2} ${y2}` : `M${x2} ${y2}C${bow + 40} ${y2 - 40} ${bow + 10} ${y1 + 80} ${x1} ${y1}`}" fill="none" stroke="none" data-go="9,hot,${Math.max(1, Math.round(ship / 15))},5"/>` : '') + `<path d="M${x1} ${y1}C${bow + 10} ${y1 + 80} ${bow + 40} ${y2 - 40} ${x2} ${y2}" fill="none" stroke="var(--${ship ? 'hot' : 'line'})" stroke-width="${1.5 + ship / 9}"${ship ? '' : ' stroke-dasharray="4 5"'}/>` + Object.keys(CEMENT).concat('Hai Phong').map(c => { const v = CEMENT[c] || 0; return `<circle cx="${m.X(c)}" cy="${m.Y(c)}" r="${4 + Math.sqrt(Math.abs(v)) * .7}" fill="var(--${v > 0 ? 'navy' : v < 0 ? 'blue' : 'soft'})"/>`; }).join('') + Object.keys(CEMENT).concat('Hai Phong').map(c => { const s = c === 'Hai Phong' ? 1 : -1; return `<text style="paint-order:stroke;stroke:var(--mist);stroke-width:4px" x="${m.X(c) + 14 * s}" y="${m.Y(c) + (c === 'Can Tho' ? 16 : c === 'Da Nang' ? 14 : 4)}" text-anchor="${s > 0 ? 'start' : 'end'}" font-size="12">${c}${show.includes(c) ? ` <tspan font-weight="700">+${fmt(r.W[c])}</tspan>` : ''}</text>`; }).join(''); }, 'Map with the flow of cement on roads and by ship', true), go = () => { draw(); const r = cement(cap, sea), ship = r.F.at(-2) + r.F.at(-1), gain = r.W.HCMC - r.W['Hai Phong'] - sea; say.innerHTML = `By sea: <b>${fmt(ship)}</b> thousand tons. All together ${fmt(r.cost / 1000, 1)} billion VND a month. A ton in HCMC is worth <b>+${fmt(r.W.HCMC)}</b>. ${ship >= cap - .01 && cap && gain > 0 ? `The ships are full, and each ton on them earns ${fmt(gain)}.` : cap ? 'There is still room on the ships, so they earn nothing extra.' : 'No ship drives.'}`; }; b.append(legend([['By road', 'var(--teal)'], ['By sea', 'var(--hot)'], ['Makes cement', 'var(--navy)'], ['Needs cement', 'var(--blue)']]), say); controls(b, range('The ships can carry (thousand tons)', { min: 0, max: 150, step: 10, value: cap }, v => { cap = v; go(); }), range('A ton by ship costs (thousand VND)', { min: 200, max: 1300, step: 50, value: sea }, v => { sea = v; go(); })); go(); },
    cut(b) { figure(b, 'Draw the line', 'Click a crossing to put it on the other side of the line. Red roads lead across it.'); let S = new Set(['Port']), wide = 50; const AT = { Port: [.08, .5], West: [.34, .2], East: [.34, .8], Ring: [.66, .2], Bridge: [.66, .8], Factories: [.92, .5] }, say = el('<p class="say" role="status"></p>'), A = () => GATE.map(a => a[0] === 'Bridge' && a[1] === 'Factories' ? [a[0], a[1], wide] : a), draw = plot(b, 300, w => { const P = n => [26 + AT[n][0] * (w - 52), 20 + AT[n][1] * 250], over = a => S.has(a[0]) && !S.has(a[1]); return `<defs><marker id="r5a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="context-stroke"/></marker></defs>` + A().map(a => { const [x1, y1] = P(a[0]), [x2, y2] = P(a[1]), L = Math.hypot(x2 - x1, y2 - y1), e = 22, u = [(x2 - x1) / L, (y2 - y1) / L], t = a[0] === 'East' && a[1] === 'Ring' ? .28 : a[0] === 'West' && a[1] === 'Bridge' ? .28 : .5, mx = x1 + (x2 - x1) * t, my = y1 + (y2 - y1) * t, h = over(a); return `<path d="M${x1 + u[0] * e} ${y1 + u[1] * e}L${x2 - u[0] * e} ${y2 - u[1] * e}" stroke="var(--${h ? 'hot' : 'soft'})" stroke-width="${h ? 4.5 : 2.5}" marker-end="url(#r5a)"/><rect x="${mx - 15}" y="${my - 11}" width="30" height="21" rx="6" fill="var(--bg)"/><text x="${mx}" y="${my + 5}" text-anchor="middle" font-weight="700">${a[2]}</text>`; }).join('') + Object.keys(AT).map(n => { const [x, y] = P(n), fix = n === 'Port' || n === 'Factories'; return `<g ${fix ? '' : `role="button" tabindex="0" data-n="${n}" style="cursor:pointer"`} aria-label="${n}"><circle cx="${x}" cy="${y}" r="20" fill="var(--${S.has(n) ? 'navy' : 'teal'})"/><text x="${x}" y="${y + (AT[n][1] < .4 ? -27 : 37)}" text-anchor="middle">${n}</text></g>`; }).join(''); }, 'Six nodes with roads from the port to the factories', true), go = () => { draw(); const c = sum(A().filter(a => S.has(a[0]) && !S.has(a[1])).map(a => a[2])), m = cuts(A(), 'Port', 'Factories')[0][0]; say.innerHTML = `This line has <b>${c}</b>. ${c === m ? `It is the smallest one, so at most <b>${m} containers per hour</b> get through, and so many really can.` : 'There is a line with less.'}`; }, hit = e => { const g = e.target.closest('[data-n]'); if (!g || (e.key && e.key !== 'Enter' && e.key !== ' ')) return; if (e.key) e.preventDefault(); const n = g.dataset.n; S.has(n) ? S.delete(n) : S.add(n); go(); }; b.append(legend([['Side of the port', 'var(--navy)'], ['Side of the factories', 'var(--teal)'], ['Crosses the line', 'var(--hot)']]), say); b.addEventListener('click', hit); b.addEventListener('keydown', hit); controls(b, range('Road from the bridge to the factories', { min: 30, max: 80, step: 5, value: wide }, v => { wide = v; go(); })); go(); } } }; }
