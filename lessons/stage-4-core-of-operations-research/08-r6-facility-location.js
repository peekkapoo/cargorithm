/* R6: facility location. People: census of 2019 (data/r6-provinces.js, source `gso`). Distances: data/r5-cities-and-roads.js. Rents, freight and all plans are invented.
   A ton per 1,000 people and month: so People (millions) = thousand tons a month. Freight: 3 thousand VND per ton-km. Costs in billion VND a month. */
{ const R = String.raw, { sum } = Stat, IMP = 'import numpy as np\nimport pandas as pd\n',
  plain = (x, d = 0) => fmt(x, d).replace(/,/g, '').replace('−', '-'), pc = (x, d = 0) => fmt(x * 100, d) + '%',
  tab = (h, rows) => `<div class="scroll"><table><thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,
  code = s => `<pre class="ex"><code>${s}</code></pre>`,
  CITY = Object.keys(People), ALL = sum(Object.values(People)),
  near = (S, c) => S.reduce((a, b) => Far[b][c] < Far[a][c] ? b : a),
  /* million person-km (= thousand ton-km a month) */
  walk = (S, more = {}) => sum(CITY.map(c => People[c] * (more[c] || 1) * Far[near(S, c)][c])),
  rent = S => sum(S.map(s => Rent[s])), cost = (S, rate = 3, more) => rent(S) + rate * walk(S, more) / 1000,
  /* best plans for 1 to 10 warehouses, found with the solver */
  BEST = [['Da Nang'], ['Hanoi', 'HCMC'], ['Hanoi', 'Da Nang', 'HCMC'], ['Hanoi', 'Da Nang', 'HCMC', 'Can Tho'], ['Hanoi', 'Vinh', 'Quang Ngai', 'HCMC', 'Can Tho'], ['Hanoi', 'Thanh Hoa', 'Da Nang', 'Nha Trang', 'HCMC', 'Can Tho'], ['Hanoi', 'Thanh Hoa', 'Da Nang', 'Quy Nhon', 'Da Lat', 'HCMC', 'Can Tho'], ['Hanoi', 'Ninh Binh', 'Vinh', 'Da Nang', 'Quy Nhon', 'Da Lat', 'HCMC', 'Can Tho'], ['Son La', 'Hanoi', 'Ninh Binh', 'Vinh', 'Da Nang', 'Quy Nhon', 'Da Lat', 'HCMC', 'Can Tho'], ['Son La', 'Hanoi', 'Hai Phong', 'Ninh Binh', 'Vinh', 'Da Nang', 'Quy Nhon', 'Da Lat', 'HCMC', 'Can Tho']], KMS = BEST.map(S => walk(S)),
  GOOD = ['Ninh Binh', 'Quang Ngai', 'HCMC', 'Can Tho'], THREE = GOOD.slice(0, 3), FIVE = ['Hanoi', 'Vinh', 'Quang Ngai', 'HCMC', 'Can Tho'], SAFE = ['Hanoi', 'Thanh Hoa', 'Quang Ngai', 'HCMC', 'Can Tho'],
  without = (S, s) => cost(S.filter(x => x !== s)) + Rent[s] - cost(S), risky = (S, q) => cost(S) + q * sum(S.map(s => without(S, s))),
  /* how many people live within r km: best n places, by trying all */
  groups = n => { const o = []; const go = (i, S) => { if (S.length === n) { o.push(S); return; } for (let j = i; j < CITY.length; j++) go(j + 1, [...S, CITY[j]]); }; go(0, []); return o; }, SETS = {}, within = (S, r) => sum(CITY.filter(c => S.some(s => Far[s][c] <= r)).map(c => People[c])),
  COVER = {}, reach = (n, r) => COVER[n + '|' + r] ??= (() => { SETS[n] ??= groups(n); let b = null, v = -1; for (const S of SETS[n]) { const x = within(S, r); if (x > v + 1e-9) { v = x; b = S; } } return [v / ALL, b]; })(),
  /* the small example: rents, and the cost of serving customers 1 to 4 */
  SMALL = { A: [6, [2, 4, 9, 9]], B: [5, [8, 3, 3, 8]], C: [7, [9, 9, 4, 2]] }, small = S => sum([...S].map(s => SMALL[s][0])) + sum([0, 1, 2, 3].map(i => Math.min(...[...S].map(s => SMALL[s][1][i])))),
  comb = (n, k) => { let v = 1; for (let i = 0; i < k; i++) v = v * (n - i) / (i + 1); return Math.round(v); },
  FUTURE = [['As today', 3, {}], ['Freight +50%', 4.5, {}], ['The south grows by 40%', 3, Object.fromEntries(['HCMC', 'Vung Tau', 'Can Tho', 'Rach Gia', 'Ca Mau', 'Phan Thiet', 'Da Lat', 'Buon Ma Thuot'].map(c => [c, 1.4]))], ['Freight −30%', 2.1, {}]], /* the best plan in each future, found by trying all */ TOP = [56.3305, 68.0915, 58.6821, 45.39385];
Lessons.r6 = { code: 'R6', title: 'Where to put warehouses', cpim: null,
  lead: '96 million people, 63 provinces, and a company that wants to be close to all of them. One warehouse is too far away, ten are too expensive. You will take the census of Vietnam, find the best two, three and four places, prove that they are the best, and then learn why you should not choose the cheapest plan.',
  strands: ['math', 'sc', 'data', 'tech'],
  days: [
    ['One place for everybody', ['roads', 'hakimi', 'people', 'drill1'], 65, 'You will prove that the best place is always a city, and find a warehouse that is close to nobody.'],
    ['Two, three, five', ['greedy', 'swap', 'pmedian', 'drill2'], 75, 'You will see a sensible rule fail by a factor of two, repair it, and write the model.'],
    ['How many?', ['rents', 'flat', 'hidden', 'drill3'], 70, 'You will draw the most famous curve of network design, and add two costs that most people forget.'],
    ['A proof by offers', ['tight', 'offers', 'land', 'drill4'], 70, 'You will let customers bid for warehouses, and get a proof that fits on a card.'],
    ['Within 300 kilometers', ['cover', 'center', 'curve', 'drill5'], 65, 'You will count people and not kilometers, and draw the price of good service.'],
    ['Full, or closed', ['full', 'closed', 'backup', 'drill6'], 65, 'You will close the best warehouse for a month and find a plan that survives it.'],
    ['Ten good plans', ['ten', 'future', 'report', 'drill7'], 65, 'You will compare plans in four futures and defend a choice that is not the cheapest one.']],
  sections: [
    { id: 'roads', lens: 'sc', title: 'A decision for ten years', html: R`
<p>In R5 the mills and the warehouses were already there, and we looked for ways between them. Now you decide where they stand. This decision is different from all others in this course. An order is forgotten after a week. A plan for the paint shop is forgotten after two months. A warehouse stays for ten years: the rent, the people, the trucks, and every kilometer that a parcel will ever drive. All later plans can only make the best of it.</p>
<p>So companies pay a lot for the answer. In 1974 Arthur Geoffrion and Glenn Graves planned the network of a large food company: 14 factories, 45 possible places for warehouses, 121 regions with customers and 17 groups of products. {{gfg}} They found a plan and could prove that almost nothing better exists. You have learned all the parts that you need for this, the network of R5, the yes and no of R4 and the prices of R3. After this lesson you can build such a model yourself.</p>
<p>You have already placed one warehouse. In T14 you found the best point with ropes and weights. It lay in a forest across the border. The mathematics was right and the place was useless, because the ropes did not know any roads. This time you stay on the roads. The network is the one from R5: 25 cities and 33 roads.</p>
<div data-ask="0"></div>` },
    { id: 'hakimi', lens: 'math', title: 'Never between two cities', html: R`
<p>Before we calculate, there is a problem. Must the warehouse stand in a city? Perhaps the best place is a village somewhere on the road between Vinh and Dong Hoi. There are infinitely many points on the roads, and a computer cannot test infinitely many points.</p>
<p>It does not have to, and here is the reason. <b>Proof.</b> Take a road from A to B with length $L$, and put the warehouse $t$ km behind A. A customer $c$ can be reached in two directions, back over A, or on over B. You take the shorter one:</p>
$$d_c(t) = \min\big(t + d(A, c),\ (L - t) + d(B, c)\big)$$
<p>Look at one customer alone. If you move the warehouse away from A, the first number grows and the second one falls. The smaller of the two first goes up and then goes down, like a roof. Can you find a point on this road that is better than both ends? Move the warehouse, and watch the thin lines one by one: each goes up, goes down, or does both, but none has a valley in the middle.</p>
<div data-fig="road"></div>
<p>A roof has its lowest points at its two ends. Now add up all roofs, each with the weight of its customer. The sum of roofs bends down everywhere, so it also has its lowest point at one of its ends. So for each point on a road, A or B is at least as good. $\blacksquare$</p>
<p>Louis Hakimi showed this in 1964, for telephone exchanges. {{hkl}} It turns infinitely many places into 25. And it stays true for two, three or ten warehouses: move one of them to the better end of its road, while the others stand still, and repeat.</p>
<p>As always, ask what the proof has used. It has one hidden wish: that the cost grows <b>evenly</b> with the way. If the freight has steps, or if a customer is lost beyond 200 km, the lines are no longer roofs, and a point between two cities can win. You will meet this case in Part 5.</p>
<div data-ask="1"></div>` },
    { id: 'people', lens: 'data', title: 'Where do people live?', html: R`
<p>Now we need the weights, and the weights are people. The census of 1 April 2019 counted 96,208,984 persons in 63 provinces. {{gso}} (Since 2025 there are fewer and larger provinces. For our question the old ones are better, because they are more exact.) We give each province to the nearest of our 25 cities. So "HCMC" now means the city and seven provinces around it, together 21.4 million people. "Hanoi" has 16.8 million.</p>
<p>Say each person needs one kilogram of your goods per month. Then a million people are a thousand tons, and the work of a plan is counted in people times kilometers:</p>
$$f(S) = \sum_{c} w_c \cdot \min_{s \in S} d(s, c)$$
<p>$S$ is the set of your warehouses, and each customer goes to the nearest one. Read the formula from the inside: first each customer chooses, then we add. The choice of the customers is free of charge for us. We only choose $S$.</p>
<p>For a single warehouse, the best city is <b>Da Nang</b>. Hanoi and HCMC pull with almost the same force, and in the middle they are in balance. The average person lives 745 km away from it. In Hanoi it would be ${fmt(walk(['Hanoi']) / ALL)} km, in HCMC ${fmt(walk(['HCMC']) / ALL)}.</p>
<p>Look at this result again before you use it. Only 6% of the people live within 200 km of Da Nang. The best place for everybody is a place where almost nobody lives. Nothing is wrong with the calculation. You asked for one place that serves a country with two ends, and you got a compromise. An average hides this, as in T4, and you will see in a minute that it is more than a curious fact.</p>
<div data-run="0"></div>
<div data-ask="2"></div>` },
    { id: 'drill1', lens: 'math', title: 'Practice: one place', html: '<div data-drills="0-4"></div>' },
    { id: 'greedy', lens: 'math', title: 'A sensible rule fails', html: R`
<p>Your company has money for a second warehouse. The first one stands in Da Nang, because this is the best place. Where does the second one go? You test all 24 other cities, and HCMC is the best partner. The work falls from 71,471 to 38,996, to little more than half. So the boss is happy.</p>
<p>Then somebody asks: what if we had known from the beginning that there will be two? The best pair is <b>Hanoi and HCMC</b>, with 16,880. Less than half of your plan!</p>
<p>The rule "always add the best next one" is called greedy (S13). Each step was the best possible step, and the result is bad. Why? Da Nang is a compromise between north and south. With two warehouses nobody needs a compromise any more, because each half of the country gets its own. So Da Nang is a good answer to a question that you no longer ask. But the building is there, and nobody likes to close it.</p>
<p>This happens in real companies all the time. They grow step by step, each step is reasonable, and after ten years the network is one that nobody would build. Do it with your own hands. Begin with Da Nang and add the best next one. Then use the second button, and see which warehouse has to move.</p>
<div data-fig="pick"></div>
<p>How bad can greedy be? Cornuéjols, Fisher and Nemhauser proved in 1977 that it always reaches at least 63% of the possible <b>gain</b>. {{cfn}} It is a famous result, and it is worth something, because it holds for every map. But read what it promises. "63% of the gain" can still mean twice the cost, as you see here.</p>
<div data-ask="3"></div>` },
    { id: 'swap', lens: 'math', title: 'Try to move one', html: R`
<p>Greedy never looks back, so let us repair just this. Take the greedy plan, and try to move each warehouse to each other city. If a move helps, do it, and begin again. Stop when no single move helps. In our case one move is enough: Da Nang goes to Hanoi, and you are at 16,880.</p>
${tab(['Warehouses', 'Greedy', 'With moves', 'The best plan'], [[1, '71,471', '71,471', '71,471'], [2, '<b>38,996</b>', '16,880', '16,880'], [3, '11,734', '11,734', '11,734'], [4, '9,610', '9,610', '9,610'], [5, '8,104', '8,052', '8,052'], [6, '6,657', '6,657', '6,657']])}
<p>On this map, moves always find the best plan. Notice also where greedy fails: at two and at five, and not at three. With three places, Da Nang is right again. So a bad step can become a good one later, and you cannot see from the plan of today which one it is.</p>
<p>Is the repair a proof? No. With more cities you can stop at a plan where no <b>single</b> move helps, but two moves together would. It is a valley, but not the deepest one (T14). Then how do we know the last column? For five warehouses there are ${fmt(comb(25, 5))} plans, and the computer can try them all. For 10 places out of 63 provinces there are 128 billion. Here the clever search and the complete search both end. If you want to <b>know</b>, you need a bound, and for a bound you need a model.</p>
<div data-run="1"></div>
<div data-ask="4"></div>` },
    { id: 'pmedian', lens: 'math', title: 'The model', html: R`
<p>Which decisions are there? You open places, and you say who is served from where. So there are two kinds of variables. $y_s = 1$ if you open a warehouse in $s$, and $x_{sc} = 1$ if customer $c$ is served from $s$. The goal is</p>
$$\min \sum_{s,c} w_c\, d_{sc}\, x_{sc}$$
$$\sum_s x_{sc} = 1 \ \text{ for each } c \qquad x_{sc} \le y_s \ \text{ for each } s, c \qquad \sum_s y_s = p$$
<p>In words, everybody is served, but only from open warehouses, and there are exactly $p$ of them. This is the [[p-median problem::Open p warehouses so that the distance to all customers, weighted by their needs, is as small as possible]]. You know the rule in the middle, because it is the switch of R4.</p>
<p>It looks heavy: 25 yes-or-no decisions for the places, and 625 for the customers. But the 625 need no whole numbers. As soon as the $y$ are fixed, each customer takes the nearest open warehouse, all by himself. Nobody pushes him away, because no warehouse is ever full. So only the 25 are hard.</p>
<p>And they are less hard than you think. Switch off the whole numbers and solve. For 1 to 10 warehouses on our map, the relaxed model gives a whole plan in <b>9 of 10</b> cases. Only for six warehouses do you get half ones: 6,639, while the best true plan has 6,657. That is a gap of 0.3%. After all that you have heard about difficult whole numbers in R4, this should surprise you. In Part 4 you will see why this model is so friendly.</p>
<div data-ask="5"></div>` },
    { id: 'drill2', lens: 'math', title: 'Practice: several places', html: '<div data-drills="5-9"></div>' },
    { id: 'rents', lens: 'sc', title: 'The curve that everybody draws', html: R`
<p>We have always been told how many warehouses there are. In reality this is the first question. Every additional warehouse shortens the ways. So why not 25? Because each one costs rent, managers, computers and guards, before the first box moves. Say 6 billion VND a month for each, and 3 thousand VND for a ton and a kilometer.</p>
${tab(['Warehouses', 1, 2, 3, 4, 5, 6, 8], [['Freight', ...[0, 1, 2, 3, 4, 5, 7].map(i => fmt(KMS[i] * 3 / 1000, 1))], ['Rent', ...[1, 2, 3, 4, 5, 6, 8].map(n => n * 6)], ['<b>Together</b>', ...[1, 2, 3, 4, 5, 6, 8].map(n => `<b>${fmt(KMS[n - 1] * .003 + n * 6, 1)}</b>`)]])}
<p>The freight falls fast at the beginning and then slowly. The first new warehouse cuts the longest ways, the next ones only shorten ways that are already short. The rent grows on a straight line. So the sum must have a lowest point, and it lies at four. You know this shape from S5: one cost falls, the other one grows, and the best point lies where the next step saves exactly what it costs. The fifth warehouse saves less than 6 billion of freight, so it does not come.</p>
<div data-fig="number"></div>
<p>Move the rent up, and then the freight. In which direction does the best number go each time? If you can say it before the figure does, you have understood the curve.</p>
<div data-ask="6"></div>` },
    { id: 'flat', lens: 'sc', title: 'The bottom is flat', html: R`
<p>Now look at the numbers around the best point: 53.2, <b>52.8</b>, 54.2. With three warehouses you pay 0.7% more than with four, and with five 2.6% more. In the meeting, people will fight about "three, four or five?" for hours. It is almost no question of money.</p>
<p>But look to the left, where one warehouse costs four times as much. And look to the right, where 25 of them would cost 150 only for rent.</p>
<p class="key">The exact number is not important. The right region is very important. Inside this region, let other reasons decide.</p>
<p>Which other reasons can decide, then? You can ask how fast the customers get their goods (Part 5), what happens if a warehouse burns (Part 6), or what happens if freight becomes expensive (Part 7). A flat bottom is good news, because you get these things almost for free. The rest of this lesson lives from this.</p>
<p>The table also explains something about <b>small</b> companies. With half of the goods the freight is halved, but the rent is not. So the falling curve becomes flatter, the straight line stays, and the best number is smaller. This is why small companies share warehouses, or pay a service company that has them already. It is not weakness, because it is the same curve.</p>
<div data-ask="7"></div>` },
    { id: 'hidden', lens: 'sc', title: 'Two costs that people forget', html: R`
<p>The curve in most presentations has only these two costs, freight and rent. Two others are often forgotten, and they pull in different directions.</p>
<p>The first is <b>stock</b>. In S16 you learned that goods in many places need more safety stock than goods in one place. If $n$ warehouses are about equally large, the safety stock grows with $\sqrt n$ (T5):</p>
$$\text{stock}(n) = \text{stock}(1) \cdot \sqrt n$$
<p>If the safety stock of one central warehouse costs 7 billion a month, four of them need 14. Put this into the table: three warehouses now cost ${fmt(35.2 + 18 + 7 * Math.sqrt(3), 1)}, four cost ${fmt(28.8 + 24 + 14, 1)}. The best number falls from four to three.</p>
<p>Is $\sqrt n$ always right? It assumes that the demand of the regions is independent. If all regions rise and fall together, there was no risk to share in the first place, and splitting the stock costs nothing (S7). It also counts only the <b>safety</b> stock. So use the root as a first estimate, and calculate with your own data before you close a warehouse because of it.</p>
<p>The second is <b>the way in</b>. Goods do not grow in warehouses. If everything comes from a factory in HCMC, a warehouse in Hanoi first needs its goods from there, 1,630 km away. Does this speak against a warehouse in the north? Large trucks are cheap, say 0.6 thousand per ton-km against 3 for the small ones that deliver. So a ton to Vinh costs:</p>
${tab(['Way', 'Cost per ton, thousand VND'], [['With small trucks directly from HCMC', '3 · 1,335 = 4,005'], ['Large truck to Ninh Binh, small truck to Vinh', '0.6 · 1,535 + 3 · 200 = 1,521']])}
<p>The second way is longer, it passes Vinh and comes back, and it costs less than half. In a network with a factory, a warehouse is a place where you change from a cheap large truck to an expensive small one. The later you change, the better. So warehouses move <b>away</b> from the factory, towards the customers. This is the job "break" of S16, now with a map.</p>
<div data-run="2"></div>
<div data-ask="8"></div>` },
    { id: 'drill3', lens: 'sc', title: 'Practice: how many', html: '<div data-drills="10-13"></div>' },
    { id: 'tight', lens: 'math', title: 'Two ways to say the same thing', html: R`
<p>Four warehouses, says the curve. But which four? Until now each place had the same rent. In truth, a hall near a large city costs nearly twice as much as one in the country. A hall near HCMC costs 9 billion a month, near Hanoi 8, in Hai Phong, Da Nang and Can Tho 6, and in the other cities 5. The rule "exactly $p$" disappears, because the model can now decide the number itself, and the rent goes into the costs:</p>
$$\min \sum_s r_s\, y_s + \sum_{s,c} k_{sc}\, x_{sc}$$
<p>The books call this the [[uncapacitated facility location problem::Open warehouses with fixed costs and serve all customers, so that rent and freight together are as low as possible. No warehouse is ever full]]. The best plan: <b>Ninh Binh, Quang Ngai, HCMC and Can Tho</b> for 56.33 billion a month. Not Hanoi, but its cheaper neighbor, 95 km away. Not Da Nang, but Quang Ngai. Only in HCMC it pays the high rent, because too many people live there.</p>
<p>How do we write the switch? In R4 you learned that one rule can be written in a weak and in a tight way. Here is the best example that exists. "Only open warehouses serve" can be said like this:</p>
$$\text{weak: } \sum_c x_{sc} \le 25\, y_s \qquad\qquad \text{tight: } x_{sc} \le y_s \ \text{ for each } c$$
<p>So you write one rule per warehouse, or 25. For whole numbers both say exactly the same. Most people write the first one, because it is shorter. Now switch off the whole numbers:</p>
${tab(['', 'Rules', 'Relaxed answer', 'True answer'], [['Weak', 25, '<b>5.40</b>', '56.33'], ['Tight', 625, '<b>56.33</b>', '56.33']])}
<p>What did the weak model do? Each city opens $\frac{1}{25}$ of a warehouse and serves itself. The sum rule allows this, because $1 \le 25 \cdot \frac{1}{25}$. Its rent is almost zero, and the freight is zero. The answer is ten times too small and tells you nothing. In the tight model, a city that serves itself completely must open a <b>complete</b> warehouse, and there is no trick any more. It gives the true plan directly, without a single branch. 25 times as many rules, and the problem becomes <b>easier</b>.</p>
<div data-run="3"></div>
<div data-ask="9"></div>` },
    { id: 'offers', lens: 'math', title: 'Let the customers bid', html: R`
<p>The tight model gives exactly the true answer. When two numbers are equal that need not be equal, there should be a reason, and in R3 the reason was always a price list. Can we find one here? Take a small example with three places and four customers:</p>
${tab(['', 'Rent', 'Customer 1', 'Customer 2', 'Customer 3', 'Customer 4'], Object.entries(SMALL).map(([k, [f, c]]) => [`<b>${k}</b>`, f, ...c]))}
<p>Opening A and C costs $6 + 7 + 2 + 4 + 4 + 2 = 25$. Is there anything cheaper? You could test all seven plans. But there is a more elegant way, so listen to this.</p>
<p>Every customer writes a number on a card: "I pay so much in all, for freight and for my part of the rent." Say 7, 5, 6 and 7. Now each place looks at the cards. Customer 1 offers 7 and his way from A costs 2, so 5 remain for the rent of A. Customer 2 offers 5, the way costs 4, so 1 remains. Customers 3 and 4 are too far away. Together $5 + 1 = 6$: exactly the rent of A.</p>
${tab(['', 'What remains for the rent', 'Rent'], [['A', '5 + 1 = 6', 6], ['B', '2 + 3 = 5', 5], ['C', '2 + 5 = 7', 7]])}
<p><b>No place gets more than its rent.</b> So nobody can open a place and make a profit with these offers. This means that every plan costs at least as much as all offers together, and the offers are $7 + 5 + 6 + 7 = 25$. Our plan costs 25, so no plan is cheaper. $\blacksquare$</p>
<p>Go slowly through the step in the middle, because it carries the whole proof. Take any plan, and add up what its open places collect. Each customer goes to one open place and pays there his way and the rest. No place receives more than its rent. So the plan pays all rents and all ways, and the customers together have offered at most this much. It is the weak duality of R3, told with cards.</p>
<p>Try to find these cards yourself. All four begin with 4. Raise one after the other, and stop as soon as a place would collect more than its rent.</p>
<div data-fig="offers"></div>
<p>You have probably seen that the order matters. If one customer goes too far, he fills a place alone, and the others cannot rise any more. To find good offers, let them grow slowly, all at the same time. As soon as a place has its rent together, it opens, and its customers stop. This simple idea gives very good limits, also for large networks, and in R13 it comes back with a name.</p>
<div data-ask="10"></div>` },
    { id: 'land', lens: 'tech', title: 'The cards of a whole country', html: R`
<p>Four cards are a toy. For Vietnam the solver writes the cards, because they are the shadow prices of the rules "everybody is served". Here are some of them, in billion VND a month:</p>
${tab(['City', 'People, million', 'Offer', 'Offer per million people'], [['HCMC', 21.4, 8.44, .39], ['Hanoi', 16.8, 6.05, .36], ['Can Tho', 8.7, 4.44, .51], ['Vinh', 4.6, 3.49, .76], ['Lao Cai', 2.0, 2.31, 1.16], ['Dien Bien', .6, .98, 1.63]].map(r => [r[0], fmt(r[1], 1), fmt(r[2], 2), fmt(r[3], 2)]))}
<p>All 25 offers together are 56.33. It is a proof for the whole country: nobody can build a cheaper network with these numbers, and you can check it with a pencil.</p>
<p>The cards say even more, and the last column is worth a thought. It says what a million people cost you, in a <b>fair</b> way: their own freight and their part of the rents. A normal cost report cannot do this, because it does not know how to divide a rent among the people who use the same hall. Here nobody pays for a hall that he does not help to open.</p>
<p>A person in Dien Bien costs four times as much as a person in HCMC. Should he pay four times as much for delivery? Most companies say no, and take the same price everywhere. Then the south pays for the mountains. That can be right. A country may want it, and a company may want it, too. But it is a decision, and somebody should know the number when he makes it.</p>
<div data-run="4"></div>
<div data-ask="11"></div>` },
    { id: 'drill4', lens: 'math', title: 'Practice: offers and limits', html: '<div data-drills="14-18"></div>' },
    { id: 'cover', lens: 'sc', title: 'Close enough, or not', html: R`
<p>Until now each kilometer counted the same. For many customers that is wrong. If the parcel comes tomorrow, nobody asks if it traveled 50 or 150 km. If it comes in three days, he buys somewhere else. For an ambulance it is even clearer. So perhaps we have solved the wrong problem very well.</p>
<p>Say what the customer wants, and draw a circle: a customer is [[covered::Close enough to a warehouse to get the promised service]] if a warehouse is at most $R$ km away. The question changes. With $p$ warehouses, how many <b>people</b> can you cover?</p>
$$\max \sum_c w_c\, z_c \qquad z_c \le \sum_{s:\ d_{sc} \le R} y_s \qquad \sum_s y_s = p$$
<p>$z_c$ is 1 if $c$ is covered, and the rule in the middle allows this only if at least one open place lies in his circle. Richard Church and Charles ReVelle formulated it in 1974, for fire stations and ambulances. {{crv}}</p>
<p>Does this change the plan, or only the words? Take two warehouses. With the shortest ways they stand in Hanoi and HCMC. If you want to cover the most people within 200 km, they stand in <b>Ninh Binh and Can Tho</b>, with 74%. (Thanh Hoa is just as good as Ninh Binh.) None of them is a large city. But from Ninh Binh you reach Hanoi, Hai Phong and Thanh Hoa, and from Can Tho you reach HCMC and the whole delta. For the average, it is important to be <b>in</b> the crowd. For a circle, it is enough that the crowd is inside. So the best place is now the place <b>between</b> the large cities.</p>
<div data-ask="12"></div>` },
    { id: 'center', lens: 'math', title: 'The last person', html: R`
<p>Suppose that you cover 95% of the people. It sounds excellent, and it will look good in the report. Who are the other 5%? They are 4.8 million people, and they are always the same ones: the mountains in the northwest, the end of the delta. For the circle model they do not exist. A plan that leaves them at 201 km and one that leaves them at 900 km get the same number.</p>
<p>So there is a third question, and it asks how far away the <b>last</b> person is. Make this distance as small as possible. This is the [[p-center problem::Open p places so that the largest distance to a customer is as small as possible]].</p>
${tab(['Warehouses', 'Best plan for the last person', 'His distance', 'If you count the average'], [[2, 'Thanh Hoa and Phan Thiet', '620 km', 'Hanoi, HCMC: 780 km'], [3, 'Hanoi, Da Nang, HCMC', '450 km', 'the same plan'], [4, 'Hanoi, Dien Bien, Quang Ngai, HCMC', '395 km', '450 km']])}
<p>With four places, the fourth one goes to Dien Bien, for 0.6 million people. A shop would never do this. A state that distributes vaccines perhaps must.</p>
<p>So there are three models for one map: the average, the share within a circle, and the last person. Which one is right? None of them. They are three ideas of what is <b>good</b>, and mathematics cannot choose between them. The danger is that nobody notices the choice. Whoever writes $\min \sum$ on the board has already decided that the last person counts little. <b>You</b> make this decision when you write the model, and you should say it aloud.</p>
<div data-ask="13"></div>` },
    { id: 'curve', lens: 'data', title: 'The price of a promise', html: R`
<p>Now sales comes and wants to write on every truck: "Everywhere within 300 km." What does it cost? The best answer is not a yes or a no, and not even one number. Draw the best possible share for each number of warehouses:</p>
<div data-fig="cover"></div>
<p>With 300 km: two warehouses reach 81% of the people, three 91%, four 98%. The first ones are cheap, and each new percent becomes more expensive. This curve is the most useful picture for a meeting. Nobody can say from the gut if 95% are "worth it". But everybody can say if 7% more people are worth 5 billion a month.</p>
<p>Calculate it for them. The fourth warehouse brings 7% of the people, 6.7 million. At 5 billion rent, that is 746 VND per person and month, minus the freight that it saves. This is a sentence that a head of sales can answer, because he knows what a customer brings.</p>
<p>And be careful with circles. A person at 299 km counts fully, and one at 301 km not at all. Nobody in the world behaves like this. The circle is a simplification, and the model will use its edge if it can. So look at what happens if you change $R$ a little. If the plan jumps, it was made by the edge and not by the people. Then do not trust it too much.</p>
<div data-run="5"></div>
<div data-ask="14"></div>` },
    { id: 'drill5', lens: 'sc', title: 'Practice: coverage', html: '<div data-drills="19-23"></div>' },
    { id: 'full', lens: 'sc', title: 'If the hall is full', html: R`
<p>All our halls were infinitely large. In our best plan Ninh Binh serves 43 thousand tons a month, and Can Tho only 12. What if no hall can handle more than 25?</p>
$$\sum_c w_c\, x_{sc} \le 25\, y_s$$
<p>It is only one rule more per warehouse. The new best plan has five: Hanoi, Ninh Binh, Quy Nhon, HCMC and Can Tho, for 58.48. And something appears that we have not seen in this lesson: <b>four numbers are broken</b>. In Part 2 each customer took the nearest open place, all by himself. Now the nearest one can be full, so the city gets a part from here and a part from there.</p>
<p>Is that bad? For the freight it is not, but in real life it often is, because the customer gets two trucks, two invoices and two telephone numbers. Many companies demand [[single sourcing::Every customer is served from exactly one warehouse]], so each $x$ must be 0 or 1. Then the best plan has six warehouses and costs 58.65, only 0.3% more. But the solver works much harder, because now it must also pack the cities into the halls. This is the knapsack of R4, several times at once.</p>
<p>So the cost for the company and the cost for the computer are two different things, and a small wish can be expensive for only one of them. This suggests a way to work. First solve the model without capacities. It is easy, and it gives a limit, since a rule can only make the plan worse. Then add what you really need, one rule after the other, and look each time what it costs. At the end you can tell every department the price of its wish.</p>
<div data-ask="15"></div>` },
    { id: 'closed', lens: 'sc', title: 'If the hall is closed', html: R`
<p>There is another thing that all our models believe, namely that a warehouse works every day. In September 2024 a typhoon closed roads and halls in the north of Vietnam for days. So test the best plan. Close each of its warehouses for a month, so that the others must do its work:</p>
${tab(['Closed', 'More freight in this month, billion VND'], GOOD.map(s => [s, fmt(without(GOOD, s) + 0, 1)]))}
<p>Three of them hurt a little, but Ninh Binh is a catastrophe. The whole north, 43 million people, must be served from Quang Ngai, 800 km away. Could the model not see this? It could not, because nobody had asked it. And it is worse than an oversight. The plan is cheap <b>because</b> it has only one place in the north. So whoever asks only for the cheapest plan will usually get one without any reserve.</p>
<p>Lawrence Snyder and Mark Daskin put this into the model in 2005. {{sny}} If each warehouse is closed with probability $q$, the expected cost is about</p>
$$\text{cost of the plan} + q \sum_s \text{(additional cost if } s \text{ is closed)}$$
<p>(This holds for small $q$. Two closed at the same time are rare, and we leave them out.) With $q = 5\%$ the cheapest plan costs $56.3 + 0.05 \cdot 130.2 = 62.8$. A plan with <b>Hanoi and Thanh Hoa</b> costs 57.3 on normal days, only 1.6% more. But with closures it costs 59.7, and that is less.</p>
<p>At which $q$ do both plans cost the same? Search for it with the slider. Then ask yourself if your warehouses are safer than that.</p>
<div data-fig="close"></div>
<div data-ask="16"></div>` },
    { id: 'backup', lens: 'sc', title: 'The second nearest', html: R`
<p>What makes the second plan strong? Its warehouses are not safer, for they burn just as easily. But every large city has a <b>second</b> warehouse not far away. Hanoi and Thanh Hoa are 155 km apart, so if one closes, the other one takes over.</p>
<p>This gives you a way to judge a plan without any calculation. For each customer look at two distances: to the nearest and to the second nearest place. The first one is what you pay every day. The second one is what you pay on the bad day. A plan that only looks at the first one puts its warehouses far away from each other, because two neighbors would do the same work twice. And then nobody can help anybody.</p>
<p>It is the insurance of S15, on a map. There you paid a second supplier so that he is ready. Here you pay 0.9 billion a month for a neighbor. And as always with insurance, it looks like wasted money in every month in which nothing happens. So write down today, when everybody still remembers the storm, why you pay it.</p>
<div data-ask="17"></div>` },
    { id: 'drill6', lens: 'sc', title: 'Practice: capacity and closing', html: '<div data-drills="24-27"></div>' },
    { id: 'ten', lens: 'data', title: 'Do not bring one plan', html: R`
<p>The solver says Ninh Binh, Quang Ngai, HCMC and Can Tho. You could write this on a slide and go home, but do not do it. First ask how many other plans are almost as good:</p>
${tab(['Within', 'Number of plans'], [['1% of the best cost', 2], ['2%', 10], ['5%', 197]])}
<p>Your freight rates are rounded, your rents are guesses, and next year the numbers will be different by more than 2%. So all ten plans are equally good, as far as you can know. And they are very different, because some have three places and some five, and some have Hanoi and some Ninh Binh.</p>
<p>A beginner is disappointed, because he wanted one answer. But this is the flat bottom of Part 3 again, now with whole plans, and it is the most useful thing that the model can tell you. Now you may choose by other reasons, without paying for them: where people want to work, which hall is really free, where a port will be built, or where the boss is from.</p>
<p class="key">A model does not decide. It takes 33 million plans away from the table and leaves ten.</p>
<p>And what do the ten have in common? HCMC is in all of them, and seven have Can Tho. All have one place in the middle, and one or two in the north. <b>This</b> is your real result. What is the same in all good plans does not depend on your guesses, so you can do it at once. Rent the hall in HCMC today, and discuss the rest.</p>
<div data-ask="18"></div>` },
    { id: 'future', lens: 'data', title: 'Four futures', html: R`
<p>A warehouse stays for ten years, and nobody knows these years. One could try to forecast them. A better idea is to admit that we do not know, and to test the plans in several futures. For each future we first find the plan that would have been the best one. Then we ask how much more <b>our</b> plan costs. This difference is called [[regret::How much more a decision costs than the best one would have cost in the same future]].</p>
${tab(['Plan', ...FUTURE.map(f => f[0]), 'Worst'], [['Three: Ninh Binh, Quang Ngai, HCMC', THREE], ['Four: and Can Tho', GOOD], ['Five: Hanoi, Vinh, Quang Ngai, HCMC, Can Tho', FIVE]].map(([n, S]) => { const g = FUTURE.map(([, r, m], i) => cost(S, r, m) / TOP[i] - 1); return [n, ...g.map(x => '+' + pc(x, 1)), `<b>+${pc(Math.max(...g), 1)}</b>`]; }))}
<p>Why do we not simply compare the costs? Because in a future with expensive freight <b>every</b> plan costs more, and this is not the fault of the plan. The regret takes this out. It measures only what you could have done better.</p>
<p>Read the table by rows. Three places are perfect if freight becomes cheap, and five are almost perfect if it becomes expensive. Each of them has one future in which it is wonderful and one in which it hurts. The plan with four is never the winner by much, and never far away: its worst case is 5.7%, against 11.0% and 9.9%.</p>
<p>This is a different way to choose. Not "what is best if I am right?", but "what is good enough if I am wrong?" You do not need probabilities for it, only a list of futures. The list is the difficult part, because your own head will always produce futures that look like today. Ask people who disagree with you.</p>
<div data-fig="future"></div>
<div data-run="6"></div>
<div data-ask="19"></div>` },
    { id: 'report', lens: 'sc', title: 'The meeting', html: R`
<p>The board has 20 minutes for your plan. Three people wrote to you before the meeting. Each of them has found one true sentence and stopped there, so give them the next one.</p>
<p>The boss writes: "I read that Da Nang is the best place in Vietnam for a warehouse, because it is in the middle. We have land there. Let us begin with it and add others later."</p>
<div data-essay="0"></div>
<p>The head of finance writes: "Your own table says that four warehouses cost 56.3 billion. You suggest a plan for 57.3. Why should we pay a billion a month more?"</p>
<div data-essay="1"></div>
<p>The head of sales wants 98% of the people within 300 km, and not 91%.</p>
<div data-essay="2"></div>` },
    { id: 'drill7', lens: 'data', title: 'Practice: comparing plans', html: '<div data-drills="28-31"></div>' }],
  mine: [[R`Explain it`, R`Explain why Da Nang is the best place for one warehouse in Vietnam and a bad place for the first of two. Use the word "compromise", and an example from your own life.`], [R`Use it`, R`Choose three shops, schools or sports places that you visit. If you could open one more, where would it stand if you count the average way, and where if you count the person who lives farthest away?`], [R`Doubt it`, R`A consultant shows one plan with four warehouses and the sentence "this is the optimum, 56.33 billion". Which three questions show how much this sentence is worth?`]],
  asks: [
    { q: 'Why is the place of a warehouse harder to change than an order?', opts: [['Its cost comes at the beginning, and it decides all ways for many years', 'So it is worth testing many futures before you sign.'], ['It needs a larger computer', 'The model is small. The decision is large.'], ['The law forbids it', 'You may move. It is only expensive.']] },
    { q: 'You want the best place for a fire station: the LARGEST distance to a house should be small. Is it still enough to test only the crossings?', opts: [['No: the best point can lie in the middle of a road', 'Two villages, one road: the middle is better than both ends. The proof needs a sum of roofs, not a maximum.'], ['Yes, the proof is the same', 'The maximum of two roofs can have its lowest point where they cross.'], ['Yes, because houses stand at crossings', 'Think of one road with a village at each end.']] },
    { q: 'What does "the average person lives 745 km away" not tell you?', opts: [['That almost nobody lives near this place', 'Only 6% live within 200 km. Averages hide the shape (T3).'], ['That Da Nang is the best city', 'It is the best one for this measure.'], ['That freight costs money', 'It is only a distance.']] },
    { q: 'A chain opened in Da Nang first, then in HCMC. Now it has money for a third place. What do you look at?', opts: [['The best third place, and also what a move of Da Nang would bring and cost', 'Old decisions are free to question. The rent of the past is gone.'], ['Only the best third place', 'This is greedy. Here it even works: Hanoi, Da Nang and HCMC are the best three.'], ['The best plan for three, and nothing else', 'Moving also costs money. Compare both.']] },
    { q: 'Moving one warehouse does not help any more. What do you know?', opts: [['The plan is good, but moving two at once could still help', 'It is a valley. A model or a lower limit tells you how deep it is.'], ['The plan is the best one', 'On our map yes, but this is no proof.'], ['The program has a mistake', 'It did what it should.']] },
    { q: 'Why do the 625 variables for the customers need no whole numbers?', opts: [['Without capacities, each customer simply takes the nearest open warehouse', 'Half here and half there is never cheaper.'], ['Because customers can be divided', 'Perhaps, but there is no reason to do it.'], ['Because there are too many of them', 'Number is no reason.']] },
    { q: 'The rent rises from 6 to 8 billion per warehouse. What happens to the best number?', opts: [['It falls: with 8, three are better than four', 'The fourth one saves 6.4 billion of freight. This is less than 8.'], ['It rises', 'Expensive things are bought less.'], ['It stays, because the freight is the same', 'The last warehouse must earn its rent.']] },
    { q: 'Your model says 4 warehouses, your boss wants 3, and the curve says +0.7%. What do you do?', opts: [['Agree, and use the time for the question where they should stand', 'The difference is smaller than the errors in your data.'], ['Fight for 4, because it is the best', 'It is the best by less than you can know.'], ['Calculate again with more digits', 'The rents are guesses. More digits do not help.']] },
    { q: 'Freight in large trucks becomes as expensive as in small ones. What happens to warehouses that are far from the factory?', opts: [['Their reason disappears', 'If a ton costs the same everywhere, you can drive directly.'], ['They become more important', 'They live from the cheap way in.'], ['Nothing', 'Look at the example of Vinh: 3 · 1,535 + 3 · 200 is more than 4,005.']] },
    { q: 'In the weak model, a city opens 1/25 of a warehouse. Why is this enough to serve itself?', opts: [['The rule only says: customers served ≤ 25 · y, and 1 ≤ 25 · 1/25', 'It allows a whole customer for a small piece of rent.'], ['Because it is small', 'HCMC does it, too.'], ['Because the freight is zero', 'This is why it is cheap, not why it is allowed.']] },
    { q: 'Customer 1 changes his card from 7 to 8. What happens to the proof?', opts: [['It breaks: A would get 7, more than its rent of 6', 'The offers are 26 now, but the plan for 25 exists. So they prove nothing.'], ['It becomes better: the limit is 26', 'A limit above the true answer must be wrong.'], ['Nothing', 'Place A can make a profit now.']] },
    { q: 'All offers together are 56.33, and your plan costs 57.25. What do you know without any other calculation?', opts: [['No plan is more than 0.92 cheaper than yours', 'A limit from below and a plan from above.'], ['Your plan is the best one', 'It can be, but this does not show it.'], ['Your plan is wrong', 'It is 1.6% above the limit.']] },
    { q: 'Two warehouses, circle 200 km: Ninh Binh and Can Tho. Why not Hanoi and HCMC?', opts: [['From the places between the cities, more cities lie within the circle', 'Being close to one large city is not needed, only close enough.'], ['Because rents are lower there', 'This model knows no rents.'], ['Because the average distance is smaller', 'It is larger.']] },
    { q: 'Which model fits: "No village may wait longer than 6 hours for blood"?', opts: [['Cover everybody with as few places as possible', 'The limit is fixed, the number is the question.'], ['The smallest average', 'It forgets the far villages.'], ['The most people within a circle', 'It would leave out the last 2%.']] },
    { q: 'The circle changes from 300 to 320 km, and the best plan is a completely different one. What does it mean?', opts: [['The border of the circle decides, not the customers', 'Look at the people who live just inside and just outside.'], ['320 is better than 300', 'It is only another promise.'], ['The solver has a mistake', 'Both plans are the best ones for their circle.']] },
    { q: 'Why does a capacity make broken numbers possible?', opts: [['If the nearest hall is almost full, a city takes the last free tons there and the rest elsewhere', 'Without capacities, splitting never helps.'], ['Because 25 is not a whole number of cities', 'Cities have all sizes. The point is that the hall is full.'], ['Because the solver rounds', 'It does not.']] },
    { q: 'Which plan do you choose if a closure is almost impossible (q = 0.1%)?', opts: [['The cheap one: 56.3 + 0.001 · 130 = 56.5', 'Insurance pays only if something can happen.'], ['The safe one, always', 'It costs 0.9 billion in each month.'], ['Both cost the same then', 'The border is near q = 1.1%.']] },
    { q: 'What do you look at to see if a plan is strong?', opts: [['The distance of each customer to his second nearest warehouse', 'This is his way on the bad day.'], ['The number of warehouses', 'Five in the south help nobody in the north.'], ['The quality of the buildings', 'Good, but every building closes some day.']] },
    { q: 'Ten plans lie within 2%. What do you show the board?', opts: [['What they have in common, and two or three that differ in an interesting way', 'Then the board can decide something real.'], ['Only the cheapest', 'Then the first question is: why not Hanoi? And you have no answer.'], ['All ten with all numbers', 'Nobody can read it in 20 minutes.']] },
    { q: 'A plan has the smallest worst regret. Is it the cheapest one on average?', opts: [['Not always: it is the one that is never very wrong', 'With good probabilities you could also take the average.'], ['Yes, always', 'Regret looks only at the worst case.'], ['No, never', 'It can be both, as in our table for today.']] }],
  essays: [
    { q: 'Answer the boss in 80 to 130 words. He is right about one thing.', min: 30, answer: R`<p>You are right: if we ever have only one warehouse, Da Nang is the best place for it. But the average customer is then 745 km away, and only 6% of the people live within 200 km. We would be close to nobody.</p><p>With two warehouses, Da Nang is no longer needed. Hanoi and HCMC together cut the ways to less than a quarter. If we start with Da Nang and add HCMC later, the ways are more than twice as long as in that plan.</p><p>So I suggest to begin with HCMC. It is part of every good plan that we found. The north comes second. From the third warehouse on, our land in Da Nang becomes interesting. It costs only 1.6% more than the best plan. Please do not sell it.</p>`, points: ['You agreed first: Da Nang is the best single place.', 'You showed what the average hides.', 'You explained why the first step decides the later ones.', 'You found a use for the land.'] },
    { q: 'Answer the head of finance in 80 to 130 words. Compare the two plans on a normal month and on a bad month.', min: 30, answer: R`<p>On a normal month you are right. The cheaper plan costs 56.3 billion and ours 57.3.</p><p>But the cheaper plan has only one warehouse in the north. If it is closed for a month, by a storm or a fire, everything must come from Quang Ngai, and we pay 96 billion more for this one month. In our plan, Hanoi and Thanh Hoa help each other. The worst closure costs 14 billion.</p><p>If each warehouse is closed in one month out of twenty, our plan is 3 billion a month cheaper on average. Even with one month in ninety, both plans cost the same. So the billion is an insurance. I think it is a cheap one. How often do you think we lose a warehouse?</p>`, points: ['You confirmed his number.', 'You named one bad month in money.', 'You gave the border at which both are equal.', 'You ended with a question that he can answer.'] },
    { q: 'Answer the head of sales in 70 to 110 words. What does the step from 91% to 98% cost, and what would you ask?', min: 25, answer: R`<p>We can do it with four warehouses and not three: Can Tho, Da Lat, Hanoi and Quang Ngai. Then 98% of the people live within 300 km. The additional 7% are 6.7 million people. The fourth hall costs 5 billion a month, so about 750 VND for each of them.</p><p>Two questions. Do these people buy more if the parcel comes one day earlier? And could we promise 300 km for most provinces and two days for the rest? If you can test this in two provinces for three months, we will know if the promise is worth 5 billion.</p>`, points: ['You said that it is possible, and how.', 'You translated the cost into money per person.', 'You asked for the value and not only for the cost.', 'You suggested a small test.'] }],
  runs: [
    { task: 'One warehouse. <code>far</code> is the table of all shortest ways by road (Dijkstra has done his work). Calculate the average distance of a person for each city.', start: R`import pandas as pd

cities = pd.read_csv("cities.csv", index_col="city")          # people in millions, rent in billion VND
far = pd.read_csv("far.csv", index_col="city")
print(cities["people"].sum(), "million people")

average = {}
for s in far.index:
    average[s] =                                               # all people times their distance, divided by all people

print(pd.Series(average).sort_values().round(0).head(8))
best = min(average, key=average.get)
print("best:", best, " within 200 km:", round(cities["people"][far[best] <= 200].sum() / cities["people"].sum(), 3))`, check: R`
assert best == "Da Nang" and abs(average["Da Nang"] - 745.3) < 1, f"{average.get('Da Nang')}. (people * distance).sum() / people.sum()"`, hint: '<code>(cities["people"] * far[s]).sum() / cities["people"].sum()</code>', answer: R`import pandas as pd

cities = pd.read_csv("cities.csv", index_col="city")          # people in millions, rent in billion VND
far = pd.read_csv("far.csv", index_col="city")
print(cities["people"].sum(), "million people")

average = {}
for s in far.index:
    average[s] = (cities["people"] * far[s]).sum() / cities["people"].sum()

print(pd.Series(average).sort_values().round(0).head(8))
best = min(average, key=average.get)
print("best:", best, " within 200 km:", round(cities["people"][far[best] <= 200].sum() / cities["people"].sum(), 3))`, done: 'The next best cities are all neighbors of Da Nang. The bottom is flat here, too: Quang Ngai or Hue cost only a little more. And all of them are far from the people.' },
    { wait: 60, task: 'Greedy, moves, and the truth. One condition is missing: when is a move worth it?', start: R`import pandas as pd
from itertools import combinations

people = pd.read_csv("cities.csv", index_col="city")["people"].to_dict()
far = pd.read_csv("far.csv", index_col="city").to_dict()
C = list(people)
work = lambda plan: sum(people[c] * min(far[s][c] for s in plan) for c in C)

def greedy(p):
    plan = []
    for _ in range(p):
        plan.append(min((c for c in C if c not in plan), key=lambda c: work(plan + [c])))
    return plan

def move(plan):
    plan, better = list(plan), True
    while better:
        better = False
        for i in range(len(plan)):
            for c in C:
                new = plan[:i] + [c] + plan[i + 1:]
                if                                :
                    plan, better = new, True
    return plan

for p in (1, 2, 3, 4):
    g = greedy(p)
    m = move(g)
    best = min(combinations(C, p), key=work)
    print(p, "greedy", round(work(g)), g, "| moved", round(work(m)), "| best", round(work(best)), best)`, check: R`
assert set(move(["Da Nang", "HCMC"])) == {"Hanoi", "HCMC"}
assert round(work(move(greedy(5)))) == 8052, "A move is worth it if the new plan has less work (use a small tolerance, so that it always ends)."`, hint: '<code>work(new) &lt; work(plan) - 1e-9</code>', answer: R`import pandas as pd
from itertools import combinations

people = pd.read_csv("cities.csv", index_col="city")["people"].to_dict()
far = pd.read_csv("far.csv", index_col="city").to_dict()
C = list(people)
work = lambda plan: sum(people[c] * min(far[s][c] for s in plan) for c in C)

def greedy(p):
    plan = []
    for _ in range(p):
        plan.append(min((c for c in C if c not in plan), key=lambda c: work(plan + [c])))
    return plan

def move(plan):
    plan, better = list(plan), True
    while better:
        better = False
        for i in range(len(plan)):
            for c in C:
                new = plan[:i] + [c] + plan[i + 1:]
                if work(new) < work(plan) - 1e-9:
                    plan, better = new, True
    return plan

for p in (1, 2, 3, 4):
    g = greedy(p)
    m = move(g)
    best = min(combinations(C, p), key=work)
    print(p, "greedy", round(work(g)), g, "| moved", round(work(m)), "| best", round(work(best)), best)`, done: 'Trying all plans for four places takes a few seconds, but for ten places it would take hours. The moves need a moment for any number. This is why real programs use moves, and models only to check them.' },
    { task: 'The curve, with all four costs. The kilometers of the best plans are given. Everything comes from a factory in HCMC, and <code>way_in</code> is the average distance from there to the warehouses.', start: R`import numpy as np
import pandas as pd

n      = np.arange(1, 9)
kms    = np.array([71471, 16880, 11734, 9610, 8052, 6657, 5685, 4796])        # million person-km = thousand ton-km
tons   = 95.9                                                                 # thousand tons a month
way_in = np.array([870, 824, 833, 855, 835, 843, 842, 846])                   # km, average for a ton

def costs(rent=6, small=3, large=0.6, stock=7):
    t = pd.DataFrame({"freight out": small * kms / 1000,
                      "freight in":  large * tons * way_in / 1000,
                      "rent":        rent * n,
                      "stock":                          }, index=n)
    t["total"] = t.sum(axis=1)
    return t

print(costs().round(1))
print("only rent and small trucks:", costs(large=0, stock=0)["total"].idxmin(), " with stock:", costs(large=0)["total"].idxmin())
for rent in (3, 6, 9, 12):
    print("rent", rent, "-> best number", costs(rent=rent)["total"].idxmin())`, check: R`
t = costs()
assert abs(t["stock"][4] - 14) < 1e-9, f"{t['stock'][4]}. Four warehouses need stock * sqrt(4)."
assert costs(large=0, stock=0)["total"].idxmin() == 4 and costs(large=0)["total"].idxmin() == 3`, hint: '<code>stock * np.sqrt(n)</code>', answer: R`import numpy as np
import pandas as pd

n      = np.arange(1, 9)
kms    = np.array([71471, 16880, 11734, 9610, 8052, 6657, 5685, 4796])        # million person-km = thousand ton-km
tons   = 95.9                                                                 # thousand tons a month
way_in = np.array([870, 824, 833, 855, 835, 843, 842, 846])                   # km, average for a ton

def costs(rent=6, small=3, large=0.6, stock=7):
    t = pd.DataFrame({"freight out": small * kms / 1000,
                      "freight in":  large * tons * way_in / 1000,
                      "rent":        rent * n,
                      "stock":       stock * np.sqrt(n)}, index=n)
    t["total"] = t.sum(axis=1)
    return t

print(costs().round(1))
print("only rent and small trucks:", costs(large=0, stock=0)["total"].idxmin(), " with stock:", costs(large=0)["total"].idxmin())
for rent in (3, 6, 9, 12):
    print("rent", rent, "-> best number", costs(rent=rent)["total"].idxmin())`, done: 'The freight into the warehouses is a large number, but it hardly changes with their number. So it does not decide how many you need. In a table of costs, look at what changes, and not at what is large.' },
    { wait: 40, task: 'The model with different rents, once with weak and once with tight rules. Write the tight rule.', start: R`import pandas as pd
from model import Model, total

cities = pd.read_csv("cities.csv", index_col="city")
far = pd.read_csv("far.csv", index_col="city")
C, people, rent = list(cities.index), cities["people"], cities["rent"]

def network(tight, relax):
    m = Model("network")
    y = {s: m.var(f"open {s}", high=1, whole=True) for s in C}
    x = {(s, c): m.var(f"{s} > {c}") for s in C for c in C}
    for c in C:
        m.add(total(x[s, c] for s in C) == 1, f"serve {c}")
    for s in C:
        if tight:
            for c in C:
                m.add(                    , f"{s} open for {c}")
        else:
            m.add(total(x[s, c] for c in C) <= 25 * y[s], f"{s} open")
    m.min(total(rent[s] * y[s] for s in C) + total(3 * people[c] * far.loc[s, c] / 1000 * x[s, c] for s in C for c in C))
    m.solve(relax=relax)
    return m.value, {s: round(y[s].value, 2) for s in C if y[s].value > 1e-6}

print("weak,  relaxed", network(False, True))
print("tight, relaxed", network(True, True))
print("tight, whole  ", network(True, False))`, check: R`
v, o = network(True, True)
assert abs(v - 56.3305) < 1e-3, f"{v:.2f}. A customer can only get goods from s if s is open: x[s, c] <= y[s]."
assert set(o) == {"Ninh Binh", "Quang Ngai", "HCMC", "Can Tho"}`, hint: '<code>x[s, c] &lt;= y[s]</code>', answer: R`import pandas as pd
from model import Model, total

cities = pd.read_csv("cities.csv", index_col="city")
far = pd.read_csv("far.csv", index_col="city")
C, people, rent = list(cities.index), cities["people"], cities["rent"]

def network(tight, relax):
    m = Model("network")
    y = {s: m.var(f"open {s}", high=1, whole=True) for s in C}
    x = {(s, c): m.var(f"{s} > {c}") for s in C for c in C}
    for c in C:
        m.add(total(x[s, c] for s in C) == 1, f"serve {c}")
    for s in C:
        if tight:
            for c in C:
                m.add(x[s, c] <= y[s], f"{s} open for {c}")
        else:
            m.add(total(x[s, c] for c in C) <= 25 * y[s], f"{s} open")
    m.min(total(rent[s] * y[s] for s in C) + total(3 * people[c] * far.loc[s, c] / 1000 * x[s, c] for s in C for c in C))
    m.solve(relax=relax)
    return m.value, {s: round(y[s].value, 2) for s in C if y[s].value > 1e-6}

print("weak,  relaxed", network(False, True))
print("tight, relaxed", network(True, True))
print("tight, whole  ", network(True, False))`, done: 'The weak model opens 0.04 of a warehouse in each of the 25 cities. Remember this picture when a model of yours is slow. Often you do not need a better computer, but a better sentence.' },
    { wait: 40, task: 'The cards. Read the offers from the model. Then check the proof yourself: what remains for the rent of each place?', start: R`import pandas as pd
from model import Model, total

cities = pd.read_csv("cities.csv", index_col="city")
far = pd.read_csv("far.csv", index_col="city")
C, people, rent = list(cities.index), cities["people"], cities["rent"]
freight = {(s, c): 3 * people[c] * far.loc[s, c] / 1000 for s in C for c in C}

m = Model("network")
y = {s: m.var(f"open {s}", high=1) for s in C}
x = {k: m.var(" > ".join(k)) for k in freight}
for c in C:
    m.add(total(x[s, c] for s in C) == 1, f"serve {c}")
for s, c in freight:
    m.add(x[s, c] <= y[s], f"{s} open for {c}")
m.min(total(rent[s] * y[s] for s in C) + total(freight[k] * x[k] for k in freight))
m.solve()

offer = {c: m.price(f"serve {c}") for c in C}

def collected(s):
    """what the customers would leave for the rent of s, after paying their freight"""
    return sum(                                          for c in C)

for s in C:
    print(f"{s:14} rent {rent[s]}  collected {collected(s):5.2f} {'<- open' if y[s].value > 0.5 else ''}")
print("no place gets more than its rent:", all(collected(s) <= rent[s] + 1e-6 for s in C))
print("all offers:", round(sum(offer.values()), 4), " cost of the plan:", round(m.value, 4))`, check: R`
assert abs(collected("HCMC") - 9) < 1e-4, f"{collected('HCMC'):.2f}. Only customers whose offer is larger than their freight leave something: max(0, offer - freight)."
assert all(collected(s) <= rent[s] + 1e-6 for s in C)`, hint: '<code>max(0, offer[c] - freight[s, c])</code>', answer: R`import pandas as pd
from model import Model, total

cities = pd.read_csv("cities.csv", index_col="city")
far = pd.read_csv("far.csv", index_col="city")
C, people, rent = list(cities.index), cities["people"], cities["rent"]
freight = {(s, c): 3 * people[c] * far.loc[s, c] / 1000 for s in C for c in C}

m = Model("network")
y = {s: m.var(f"open {s}", high=1) for s in C}
x = {k: m.var(" > ".join(k)) for k in freight}
for c in C:
    m.add(total(x[s, c] for s in C) == 1, f"serve {c}")
for s, c in freight:
    m.add(x[s, c] <= y[s], f"{s} open for {c}")
m.min(total(rent[s] * y[s] for s in C) + total(freight[k] * x[k] for k in freight))
m.solve()

offer = {c: m.price(f"serve {c}") for c in C}

def collected(s):
    """what the customers would leave for the rent of s, after paying their freight"""
    return sum(max(0, offer[c] - freight[s, c]) for c in C)

for s in C:
    print(f"{s:14} rent {rent[s]}  collected {collected(s):5.2f} {'<- open' if y[s].value > 0.5 else ''}")
print("no place gets more than its rent:", all(collected(s) <= rent[s] + 1e-6 for s in C))
print("all offers:", round(sum(offer.values()), 4), " cost of the plan:", round(m.value, 4))`, done: 'Look at the places that are not open, but collect almost their rent: Da Nang, Hue and Buon Ma Thuot. They are the next best choices. If the rent in Da Nang falls by more than 0.9 billion, the plan changes. So the cards also tell you where to negotiate.' },
    { wait: 40, task: 'As many people as possible within the circle. Write the rule for a covered city.', start: R`import pandas as pd
from model import Model, total

people = pd.read_csv("cities.csv", index_col="city")["people"]
far = pd.read_csv("far.csv", index_col="city")
C = list(people.index)

def covered(p, radius):
    m = Model("cover")
    y = {s: m.var(f"open {s}", high=1, whole=True) for s in C}
    z = {c: m.var(f"covered {c}", high=1, whole=True) for c in C}
    m.add(total(y[s] for s in C) == p, "number")
    for c in C:
        m.add(z[c] <=                                             , f"cover {c}")
    m.max(total(people[c] * z[c] for c in C))
    m.solve()
    return m.value / people.sum(), [s for s in C if y[s].value > 0.5]

for radius in (100, 200, 300, 400):
    print(radius, "km:", "  ".join(f"{p}: {covered(p, radius)[0]:.0%}" for p in (1, 2, 3, 4, 5, 6)))
print(covered(2, 200)[1], covered(4, 300)[1])`, check: R`
assert abs(covered(2, 200)[0] - 0.738) < .001, f"{covered(2, 200)[0]:.3f}. A city is covered if at least one open place is close enough."
assert abs(covered(4, 300)[0] - 0.984) < .001`, hint: '<code>total(y[s] for s in C if far.loc[s, c] &lt;= radius)</code>', answer: R`import pandas as pd
from model import Model, total

people = pd.read_csv("cities.csv", index_col="city")["people"]
far = pd.read_csv("far.csv", index_col="city")
C = list(people.index)

def covered(p, radius):
    m = Model("cover")
    y = {s: m.var(f"open {s}", high=1, whole=True) for s in C}
    z = {c: m.var(f"covered {c}", high=1, whole=True) for c in C}
    m.add(total(y[s] for s in C) == p, "number")
    for c in C:
        m.add(z[c] <= total(y[s] for s in C if far.loc[s, c] <= radius), f"cover {c}")
    m.max(total(people[c] * z[c] for c in C))
    m.solve()
    return m.value / people.sum(), [s for s in C if y[s].value > 0.5]

for radius in (100, 200, 300, 400):
    print(radius, "km:", "  ".join(f"{p}: {covered(p, radius)[0]:.0%}" for p in (1, 2, 3, 4, 5, 6)))
print(covered(2, 200)[1], covered(4, 300)[1])`, done: 'Change one thing: a city counts only if <b>two</b> open places are close enough. Write <code>2 * z[c] &lt;= …</code>. Then you have a plan that keeps its promise on a bad day, too.' },
    { wait: 60, task: 'Four futures. For each one, find the best plan. Then calculate the regret of three given plans.', start: R`import pandas as pd
from model import Model, total

cities = pd.read_csv("cities.csv", index_col="city")
far = pd.read_csv("far.csv", index_col="city").to_dict()
C, people, rent = list(cities.index), cities["people"].to_dict(), cities["rent"].to_dict()
south = ["HCMC", "Vung Tau", "Can Tho", "Rach Gia", "Ca Mau", "Phan Thiet", "Da Lat", "Buon Ma Thuot"]

futures = {"today": (3, people), "freight +50%": (4.5, people), "south +40%": (3, {c: people[c] * (1.4 if c in south else 1) for c in C}), "freight -30%": (2.1, people)}
plans = {"three": ["Ninh Binh", "Quang Ngai", "HCMC"], "four": ["Ninh Binh", "Quang Ngai", "HCMC", "Can Tho"], "five": ["Hanoi", "Vinh", "Quang Ngai", "HCMC", "Can Tho"]}

def cost(plan, rate, need):
    return sum(rent[s] for s in plan) + sum(rate * need[c] * min(far[s][c] for s in plan) / 1000 for c in C)

def best(rate, need):
    m = Model("network")
    y = {s: m.var(s, high=1, whole=True) for s in C}
    x = {(s, c): m.var(f"{s} > {c}") for s in C for c in C}
    for c in C:
        m.add(total(x[s, c] for s in C) == 1, f"serve {c}")
    for s, c in x:
        m.add(x[s, c] <= y[s], f"{s} for {c}")
    m.min(total(rent[s] * y[s] for s in C) + total(rate * need[c] * far[s][c] / 1000 * x[s, c] for s, c in x))
    m.solve()
    return [s for s in C if y[s].value > 0.5]

regret = pd.DataFrame(index=plans, columns=futures, dtype=float)
for f, (rate, need) in futures.items():
    ideal = best(rate, need)
    print(f"{f:13} best: {cost(ideal, rate, need):5.1f}  {ideal}")
    for p, plan in plans.items():
        regret.loc[p, f] =                                                   # in percent of the ideal cost
regret["worst"] = regret.max(axis=1)
print(regret.round(1))`, check: R`
assert abs(regret.loc["four", "today"]) < 1e-6 and abs(regret.loc["three", "freight +50%"] - 11.0) < .1, f"{regret.loc['three', 'freight +50%']}. 100 * (cost of the plan / cost of the ideal plan - 1), both in the same future."
assert regret["worst"].idxmin() == "four"`, hint: '<code>100 * (cost(plan, rate, need) / cost(ideal, rate, need) - 1)</code>', answer: R`import pandas as pd
from model import Model, total

cities = pd.read_csv("cities.csv", index_col="city")
far = pd.read_csv("far.csv", index_col="city").to_dict()
C, people, rent = list(cities.index), cities["people"].to_dict(), cities["rent"].to_dict()
south = ["HCMC", "Vung Tau", "Can Tho", "Rach Gia", "Ca Mau", "Phan Thiet", "Da Lat", "Buon Ma Thuot"]

futures = {"today": (3, people), "freight +50%": (4.5, people), "south +40%": (3, {c: people[c] * (1.4 if c in south else 1) for c in C}), "freight -30%": (2.1, people)}
plans = {"three": ["Ninh Binh", "Quang Ngai", "HCMC"], "four": ["Ninh Binh", "Quang Ngai", "HCMC", "Can Tho"], "five": ["Hanoi", "Vinh", "Quang Ngai", "HCMC", "Can Tho"]}

def cost(plan, rate, need):
    return sum(rent[s] for s in plan) + sum(rate * need[c] * min(far[s][c] for s in plan) / 1000 for c in C)

def best(rate, need):
    m = Model("network")
    y = {s: m.var(s, high=1, whole=True) for s in C}
    x = {(s, c): m.var(f"{s} > {c}") for s in C for c in C}
    for c in C:
        m.add(total(x[s, c] for s in C) == 1, f"serve {c}")
    for s, c in x:
        m.add(x[s, c] <= y[s], f"{s} for {c}")
    m.min(total(rent[s] * y[s] for s in C) + total(rate * need[c] * far[s][c] / 1000 * x[s, c] for s, c in x))
    m.solve()
    return [s for s in C if y[s].value > 0.5]

regret = pd.DataFrame(index=plans, columns=futures, dtype=float)
for f, (rate, need) in futures.items():
    ideal = best(rate, need)
    print(f"{f:13} best: {cost(ideal, rate, need):5.1f}  {ideal}")
    for p, plan in plans.items():
        regret.loc[p, f] = 100 * (cost(plan, rate, need) / cost(ideal, rate, need) - 1)
regret["worst"] = regret.max(axis=1)
print(regret.round(1))`, done: 'Add your own plan to <code>plans</code> and your own future to <code>futures</code>. Can you find a plan whose worst regret is below 5.7%? Try Hanoi, Quang Ngai, HCMC and Can Tho, and look at where it loses.' }],
  drills: [
    /* Part 1: 0-4 */
    { s: 'One warehouse on one road', make: r => { const n = r.int(4, 6), x = [0]; while (x.length < n) x.push(x.at(-1) + r.int(2, 20) * 10); let w; do w = x.map(() => r.int(1, 15)); while (x.some((_, i) => 2 * sum(w.slice(0, i + 1)) === sum(w))); let i = 0; while (2 * sum(w.slice(0, i + 1)) < sum(w)) i++; return { q: `Cities on one road, at km ${x.join(', ')}. They need ${w.join(', ')} trucks a week. At which km does the warehouse stand best?`, num: x[i], tol: .01, hint: 'Go along the road until half of all trucks are reached.', steps: [`All trucks: ${sum(w)}, half: ${fmt(sum(w) / 2, 1)}`, `Added up: ${w.map((_, k) => sum(w.slice(0, k + 1))).join(', ')}`, `Half is reached at km ${x[i]}`] }; } },
    { s: 'The work of one place', make: r => { const n = r.int(3, 5), d = Array.from({ length: n }, (_, i) => i ? r.int(3, 60) * 10 : 0), w = d.map(() => r.int(1, 20)), a = r.int(0, 1), v = sum(d.map((x, i) => x * w[i])); return { q: `A warehouse has customers at distances ${d.join(', ')} km, with ${w.join(', ')} million people. ${a ? 'How many km is the average person away?' : 'How many million person-km is this?'}`, num: a ? v / sum(w) : v, tol: a ? .5 : .01, hint: a ? 'Weigh the distances with the people.' : 'People times distance, added up.', steps: [`$${d.map((x, i) => `${x} \\cdot ${w[i]}`).join(' + ')} = ${fmt(v)}$`, a ? `$/ ${sum(w)} = ${fmt(v / sum(w), 1)}$` : ''].filter(Boolean) }; } },
    { s: 'Which city is better?', make: r => { const K = CITY.filter(c => c !== 'Kon Tum'), a = r.pick(K), b = r.pick(K.filter(c => c !== a)), T = []; while (T.length < 3) { const c = r.pick(K); if (!T.includes(c)) T.push(c); } const f = s => sum(T.map(c => People[c] * Far[s][c])); return { q: `Three customers: ${T.map(c => `${c} (${fmt(People[c], 1)} million)`).join(', ')}. From ${a} they are ${T.map(c => Far[a][c]).join(', ')} km away, from ${b} ${T.map(c => Far[b][c]).join(', ')} km. How many million person-km does the better one of the two need?`, num: Math.min(f(a), f(b)), tol: 1, hint: 'Calculate both sums.', steps: [`${a}: ${fmt(f(a), 1)}`, `${b}: ${fmt(f(b), 1)}`] }; } },
    { s: 'A point on the road', make: r => { const L = r.int(10, 40) * 10, w1 = r.int(1, 20), w2 = r.int(1, 20), a3 = r.int(0, 30) * 10, w3 = r.int(1, 15), t = r.int(1, L / 10 - 1) * 10, f = x => w1 * x + w2 * (L - x) + w3 * (a3 + x); return { q: `A road from A to B has ${L} km. A needs ${w1} trucks, B needs ${w2}. A third customer with ${w3} trucks lives ${a3} km behind A, and can only be reached over A. How many truck-km a trip does the best place on this road need?`, num: Math.min(f(0), f(L)), tol: .01, hint: 'The best place is one of the two ends.', steps: [`In A: ${fmt(f(0))}`, `In B: ${fmt(f(L))}`, `(At km ${t}, for example, it is ${fmt(f(t))}.)`] }; } },
    { s: 'How strong must a city be?', make: r => { const w = Array.from({ length: r.int(3, 5) }, () => r.int(1, 12)); return { q: `The other cities together need ${w.join(' + ')} trucks. From how many trucks on is city X always the best place, whatever the map looks like?`, num: sum(w), tol: .01, hint: 'If X has at least half of everything, nothing can pull the warehouse away.', steps: [`The others: ${sum(w)}`, `X needs at least as many: ${sum(w)}`] }; } },
    /* Part 2: 5-9 */
    { s: 'Everybody goes to the nearest', make: r => { const n = r.int(4, 5), a = Array.from({ length: n }, () => r.int(0, 50) * 10), b = Array.from({ length: n }, () => r.int(0, 50) * 10), w = Array.from({ length: n }, () => r.int(1, 12)), v = sum(w.map((x, i) => x * Math.min(a[i], b[i]))); return { q: `Customers need ${w.join(', ')} trucks. Their distances to warehouse 1 are ${a.join(', ')} km, to warehouse 2 ${b.join(', ')} km. How many truck-km do both warehouses together need?`, num: v, tol: .01, hint: 'Take the smaller distance for each customer.', steps: [`Smaller distances: ${a.map((x, i) => Math.min(x, b[i])).join(', ')}`, `$${w.map((x, i) => `${x} \\cdot ${Math.min(a[i], b[i])}`).join(' + ')} = ${fmt(v)}$`] }; } },
    { s: 'How many plans?', make: r => { const n = r.int(8, 25), p = r.int(2, 4); return { q: `You choose ${p} places out of ${n}. How many plans are there?`, num: comb(n, p), tol: .5, hint: `$\\frac{n (n-1) \\cdots}{${p}!}$`, steps: [`$\\frac{${Array.from({ length: p }, (_, i) => n - i).join(' \\cdot ')}}{${Array.from({ length: p }, (_, i) => p - i).join(' \\cdot ')}} = ${fmt(comb(n, p)).replace(/,/g, '{,}')}$`] }; } },
    { s: 'What does one more bring?', make: r => { const n = 4, o = Array.from({ length: n }, () => r.int(5, 50) * 10), c = Array.from({ length: n }, () => r.int(1, 60) * 10), w = Array.from({ length: n }, () => r.int(1, 12)), v = sum(w.map((x, i) => x * Math.max(0, o[i] - c[i]))); return { q: `Today the customers are ${o.join(', ')} km away from their nearest warehouse, with ${w.join(', ')} trucks. From a new place they would be ${c.join(', ')} km away. How many truck-km does the new warehouse save?`, num: v, tol: .01, hint: 'Only customers who come closer change.', steps: [`Closer by: ${o.map((x, i) => Math.max(0, x - c[i])).join(', ')} km`, `$${w.map((x, i) => `${x} \\cdot ${Math.max(0, o[i] - c[i])}`).join(' + ')} = ${fmt(v)}$`] }; } },
    ...[0, 1].map(g => ({ s: g ? 'Greedy for two' : 'The best pair', make: r => { let D, w, one, P, b, k, gr; do { D = Array.from({ length: 4 }, () => Array.from({ length: 4 }, () => r.int(1, 40) * 10)); w = Array.from({ length: 4 }, () => r.int(1, 9)); const f = S => sum(w.map((x, c) => x * Math.min(...S.map(s => D[s][c])))); one = [0, 1, 2, 3].map(s => f([s])); P = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]].map(S => [f(S), S]); b = Math.min(...P.map(p => p[0])); k = one.indexOf(Math.min(...one)); gr = Math.min(...P.filter(p => p[1].includes(k)).map(p => p[0])); } while (new Set(one).size < 4); return { q: `Distances from the places A, B, C, D to four customers: A ${D[0].join(', ')}; B ${D[1].join(', ')}; C ${D[2].join(', ')}; D ${D[3].join(', ')} km. The customers need ${w.join(', ')} trucks. ${g ? 'You open the best single place first, and then the best second one. How many truck-km does this greedy plan need?' : 'How many truck-km does the best pair of places need?'}`, num: g ? gr : b, tol: .01, hint: g ? 'First the four single places.' : 'Six pairs.', steps: [g ? `Alone: ${one.map((x, i) => 'ABCD'[i] + ' ' + fmt(x)).join(', ')}. The first is ${'ABCD'[k]}` : '', `Pairs: ${P.map(p => p[1].map(i => 'ABCD'[i]).join('') + ' ' + fmt(p[0])).join(', ')}`, `${g ? 'Greedy' : 'Best'}: ${fmt(g ? gr : b)}`].filter(Boolean) }; } })),
    /* Part 3: 10-13 */
    { s: 'The best number', make: r => { const f = [r.int(80, 200)]; while (f.length < 6) f.push(Math.max(2, Math.round(f.at(-1) * r.int(50, 85) / 100))); let R; do R = r.int(3, 25); while (new Set(f.map((x, i) => x + R * (i + 1))).size < 6); const t = f.map((x, i) => x + R * (i + 1)), m = Math.min(...t); return { q: `With 1, 2, …, 6 warehouses the freight costs ${f.join(', ')} million. Each warehouse costs ${R} million rent. How many warehouses are the best?`, num: t.indexOf(m) + 1, tol: .01, hint: 'Add the rent to each number.', steps: [`Together: ${t.join(', ')}`, `Smallest: ${m} with ${t.indexOf(m) + 1}`] }; } },
    { s: 'At which rent does it change?', make: r => { const n = r.int(2, 6), a = r.int(30, 90) * 10, b = a - r.int(3, 25) * 10; return { q: `With ${n} warehouses the freight costs ${a} million, with ${n + 1} it costs ${b}. Up to which rent per warehouse (million) does the additional one pay?`, num: a - b, tol: .01, hint: 'It must save at least its rent.', steps: [`$${a} - ${b} = ${a - b}$`] }; } },
    { s: 'Stock in many places', make: r => { const n1 = r.pick([1, 4, 9]), n2 = r.pick([2, 3, 5, 6, 8, 12, 16]), s = r.int(3, 30) * 10; return { q: `With ${n1} warehouse${n1 > 1 ? 's' : ''} the safety stock costs ${s} million. How much is it with ${n2} equally large ones? (Square root rule)`, num: s * Math.sqrt(n2 / n1), tol: .5, hint: 'It grows with the square root of the number.', steps: [`$${s} \\cdot \\sqrt{${n2} / ${n1}} = ${fmt(s * Math.sqrt(n2 / n1), 1)}$`] }; } },
    { s: 'Over the warehouse, or direct?', make: r => { const a = r.int(4, 16) / 10, b = r.int(20, 40) / 10, x = r.int(20, 160) * 10, y = r.int(2, 30) * 10, z = r.int(Math.max(1, (x - y) / 10), (x + y) / 10) * 10, h = r.int(1, 9) * 50, v = Math.min(b * z, a * x + b * y + h); return { q: `Factory to warehouse: ${x} km with large trucks for ${fmt(a, 1)} thousand VND per ton-km. Warehouse to customer: ${y} km with small trucks for ${fmt(b, 1)}. The warehouse needs ${h} thousand per ton for work. Directly it is ${z} km with a small truck. What does the cheaper way cost per ton, in thousand VND?`, num: v, tol: .5, hint: 'Compare both ways.', steps: [`Direct: ${fmt(b * z)}`, `Over the warehouse: $${plain(a, 1)} \\cdot ${x} + ${plain(b, 1)} \\cdot ${y} + ${h} = ${fmt(a * x + b * y + h)}$`] }; } },
    /* Part 4: 14-18 */
    { s: 'A piece of a warehouse', make: r => { const n = r.int(10, 80), k = r.int(1, n), R = r.int(2, 20); return { q: `Weak rule: customers served ≤ ${n} · y. The rent is ${R} billion. A place serves ${k} customer${k > 1 ? 's' : ''}. How much rent does the relaxed model pay for it (billion)?`, num: k / n * R, tol: .01, hint: 'The smallest y that the rule allows.', steps: [`$y = ${k} / ${n} = ${fmt(k / n, 3)}$`, `$\\cdot ${R} = ${fmt(k / n * R, 2)}$`] }; } },
    { s: 'What is left for the rent?', make: r => { const n = r.int(3, 5), v = Array.from({ length: n }, () => r.int(3, 15)), c = Array.from({ length: n }, () => r.int(1, 15)), t = sum(v.map((x, i) => Math.max(0, x - c[i]))); return { q: `Customers offer ${v.join(', ')}. Their freight from this place costs ${c.join(', ')}. How much do they leave for its rent?`, num: t, tol: .01, hint: 'Nobody leaves a negative amount.', steps: [`${v.map((x, i) => `max(0, ${x} − ${c[i]}) = ${Math.max(0, x - c[i])}`).join(', ')}`, `Together ${t}`] }; } },
    { s: 'Is it a valid limit?', make: r => { const f = [r.int(4, 12), r.int(4, 12)], v = Array.from({ length: 3 }, () => r.int(4, 14)), c = [0, 1].map(() => Array.from({ length: 3 }, () => r.int(1, 14))), t = c.map(q => sum(v.map((x, i) => Math.max(0, x - q[i])))), ok = t.every((x, i) => x <= f[i]); return { q: `Offers ${v.join(', ')}. Place A: rent ${f[0]}, freight ${c[0].join(', ')}. Place B: rent ${f[1]}, freight ${c[1].join(', ')}. If no place collects more than its rent, the sum of the offers is a lower limit. Write this limit, or 0 if the offers are not valid.`, num: ok ? sum(v) : 0, tol: .01, hint: 'First what each place collects.', steps: [`A collects ${t[0]} (rent ${f[0]}), B collects ${t[1]} (rent ${f[1]})`, ok ? `Valid: the limit is ${sum(v)}` : 'Not valid: 0'] }; } },
    { s: 'The cheapest network', make: r => { const f = [r.int(3, 15), r.int(3, 15), r.int(3, 15)], c = [0, 1, 2].map(() => Array.from({ length: 4 }, () => r.int(1, 12))), P = [[0], [1], [2], [0, 1], [0, 2], [1, 2], [0, 1, 2]].map(S => [sum(S.map(s => f[s])) + sum([0, 1, 2, 3].map(i => Math.min(...S.map(s => c[s][i])))), S]), m = Math.min(...P.map(p => p[0])); return { q: `Rents: A ${f[0]}, B ${f[1]}, C ${f[2]}. Freight to four customers: A ${c[0].join(', ')}; B ${c[1].join(', ')}; C ${c[2].join(', ')}. What does the best network cost, with rent and freight?`, num: m, tol: .01, hint: 'There are only seven plans.', steps: [P.map(p => p[1].map(i => 'ABC'[i]).join('') + ' ' + p[0]).join(', '), `Smallest: ${m}`] }; } },
    { s: 'How large is the model?', make: r => { const n = r.int(10, 80), m = r.int(20, 400), w = r.int(0, 1); return { q: `${n} possible places, ${m} customers. How many ${w ? 'rules has the tight model (each customer is served, and one link for each pair)' : 'variables has the model (open or not, and who serves whom)'}?`, num: w ? m + n * m : n + n * m, tol: .5, hint: `${n} · ${m} pairs`, steps: [`Pairs: ${fmt(n * m)}`, `Together ${fmt(w ? m + n * m : n + n * m)}`] }; } },
    /* Part 5: 19-23 */
    { s: 'How many are covered?', make: r => { const S = [r.pick(CITY)]; while (S.length < 2) { const c = r.pick(CITY); if (!S.includes(c)) S.push(c); } const T = []; while (T.length < 5) { const c = r.pick(CITY); if (!T.includes(c)) T.push(c); } const R = r.int(2, 8) * 50, ok = T.filter(c => S.some(s => Far[s][c] <= R)), v = 100 * sum(ok.map(c => People[c])) / sum(T.map(c => People[c])); return { q: `Warehouses in ${S.join(' and ')}. Customers (million people; km from ${S[0]} / from ${S[1]}): ${T.map(c => `${c} (${fmt(People[c], 1)}; ${fmt(Far[S[0]][c])} / ${fmt(Far[S[1]][c])})`).join(', ')}. How many percent of these people live within ${R} km of a warehouse?`, num: v, tol: .2, hint: 'One of the two warehouses is enough.', steps: [`Covered: ${ok.join(', ') || 'nobody'}`, `$${plain(sum(ok.map(c => People[c])), 1)} / ${plain(sum(T.map(c => People[c])), 1)} = ${fmt(v, 1)}\\%$`] }; } },
    { s: 'As few as possible', make: r => { let S, k; do { S = Array.from({ length: 5 }, () => [1, 2, 3, 4, 5, 6].filter(() => r.int(0, 9) < 4)); k = [1, 2, 3, 4, 5].find(n => Array.from({ length: 32 }, (_, m) => m).some(m => m.toString(2).split('1').length - 1 === n && new Set(S.flatMap((s, i) => m >> i & 1 ? s : [])).size === 6)); } while (!k || k < 2 || S.some(s => !s.length)); return { q: `Place A covers the customers ${S.map((s, i) => `${i ? 'place ' + 'ABCDE'[i] + ' ' : ''}${s.join(', ')}`).join('; ')}. How many places do you need at least to cover all six customers?`, num: k, tol: .01, hint: 'Is there a customer who is covered by only one place? Then this place is fixed.', steps: [`Try ${k} place${k > 1 ? 's' : ''}: ${(() => { const m = Array.from({ length: 32 }, (_, m) => m).find(m => m.toString(2).split('1').length - 1 === k && new Set(S.flatMap((s, i) => m >> i & 1 ? s : [])).size === 6); return [0, 1, 2, 3, 4].filter(i => m >> i & 1).map(i => 'ABCDE'[i]).join(', '); })()} cover everybody`, `With ${k - 1} it is not possible`] }; } },
    { s: 'The last customer', make: r => { const n = 5, a = Array.from({ length: n }, () => r.int(1, 60) * 10), b = Array.from({ length: n }, () => r.int(1, 60) * 10), m = a.map((x, i) => Math.min(x, b[i])); return { q: `Five customers are ${a.join(', ')} km away from warehouse 1 and ${b.join(', ')} km from warehouse 2. How far away is the last customer from his nearest warehouse?`, num: Math.max(...m), tol: .01, hint: 'First the nearest one for each customer, then the largest of these.', steps: [`Nearest: ${m.join(', ')}`, `Largest: ${Math.max(...m)}`] }; } },
    { s: 'What does the next percent cost?', make: r => { const P = r.int(20, 100), a = r.int(60, 88), b = a + r.int(2, 11), c = r.int(10, 60), d = c + r.int(2, 9); return { q: `A plan for ${c} billion VND a month reaches ${a}% of ${P} million people. A plan for ${d} billion reaches ${b}%. How many VND a month does each additional person cost?`, num: (d - c) * 1e9 / ((b - a) / 100 * P * 1e6), tol: 1, hint: 'Additional money by additional people.', steps: [`People: $${plain((b - a) / 100, 2)} \\cdot ${P} = ${fmt((b - a) / 100 * P, 2)}$ million`, `$${d - c}{,}000 / ${plain((b - a) / 100 * P, 2)} = ${fmt((d - c) * 1000 / ((b - a) / 100 * P))}$`] }; } },
    { s: 'From hours to a circle', make: r => { const h = r.int(8, 24), p = r.int(1, 6), v = r.int(35, 60); return { q: `You promise ${h} hours from the order to the door. Picking and loading take ${p} hours, and a truck makes ${v} km per hour. How large is the circle, in km?`, num: (h - p) * v, tol: .01, hint: 'Only the rest of the time is for driving.', steps: [`$(${h} - ${p}) \\cdot ${v} = ${(h - p) * v}$`] }; } },
    /* Part 6: 24-27 */
    { s: 'How many halls at least?', make: r => { const w = Array.from({ length: r.int(4, 7) }, () => r.int(4, 40)), C = r.int(25, 60), f = r.int(70, 95); return { q: `Customers need ${w.join(', ')} thousand tons. A hall can handle ${C}, and you plan to use at most ${f}% of it. How many halls do you need at least?`, num: Math.ceil(sum(w) / (C * f / 100) - 1e-9), tol: .01, hint: 'All needs, divided by what a hall really takes, rounded up.', steps: [`Needs ${sum(w)}, a hall takes ${fmt(C * f / 100, 1)}`, `$${sum(w)} / ${plain(C * f / 100, 1)} = ${fmt(sum(w) / (C * f / 100), 2)}$, rounded up`] }; } },
    { s: 'The hall is full', make: r => { const C = r.int(20, 50), w = [r.int(10, 40), r.int(10, 40)], a = [r.int(1, 20) * 10, r.int(1, 20) * 10], e = [r.int(3, 30) * 10, r.int(3, 30) * 10], over = Math.max(0, w[0] + w[1] - C), o = e[0] <= e[1] ? [0, 1] : [1, 0], x = Math.min(over, w[o[0]]), y = over - x; return { q: `Two customers with ${w.join(' and ')} tons have the same nearest hall, which takes ${C} tons. Each ton that must go to another hall drives ${e.join(' or ')} km more (first or second customer). How many additional ton-km are needed at least?`, num: x * e[o[0]] + y * e[o[1]], tol: .01, hint: 'Send away the tons for which it is cheaper.', steps: [`Too much: ${over} tons`, `${x} tons of customer ${o[0] + 1}${y ? ` and ${y} of customer ${o[1] + 1}` : ''}: ${fmt(x * e[o[0]] + y * e[o[1]])}`] }; } },
    { s: 'What if it closes?', make: r => { const n = r.int(3, 4), a = Array.from({ length: n }, () => r.int(1, 25) * 10), b = a.map(x => x + r.int(1, 60) * 10), w = a.map(() => r.int(1, 15)); return { q: `A warehouse serves customers with ${w.join(', ')} trucks at ${a.join(', ')} km. Their second nearest warehouse is ${b.join(', ')} km away. The warehouse is closed today. How many truck-km more do you need?`, num: sum(w.map((x, i) => x * (b[i] - a[i]))), tol: .01, hint: 'Only the differences count.', steps: [`Differences: ${b.map((x, i) => x - a[i]).join(', ')}`, `$${w.map((x, i) => `${x} \\cdot ${b[i] - a[i]}`).join(' + ')} = ${fmt(sum(w.map((x, i) => x * (b[i] - a[i]))))}$`] }; } },
    { s: 'From which risk on?', make: r => { const a = r.int(30, 90), d = r.int(2, 30) / 10, e1 = r.int(60, 200), e2 = r.int(5, 50); return { q: `Plan 1 costs ${a} billion a month and Plan 2 costs ${fmt(a + d, 1)}. The additional costs of all closures together are ${e1} for Plan 1 and ${e2} for Plan 2 (each times q). At which q, in percent, do both cost the same?`, num: 100 * d / (e1 - e2), tol: .02, hint: `$${a} + ${e1} q = ${plain(a + d, 1)} + ${e2} q$`, steps: [`$q = ${plain(d, 1)} / (${e1} - ${e2}) = ${fmt(100 * d / (e1 - e2), 2)}\\%$`] }; } },
    /* Part 7: 28-31 */
    { s: 'The regret', make: r => { const b = r.int(300, 900) / 10, c = b * (1 + r.int(0, 150) / 1000), C = Math.round(c * 10) / 10; return { q: `In this future, the best plan would cost ${fmt(b, 1)} billion. Your plan costs ${fmt(C, 1)}. How large is your regret, in percent?`, num: 100 * (C / b - 1), tol: .06, hint: 'Your cost by the best cost, minus 1.', steps: [`$${plain(C, 1)} / ${plain(b, 1)} - 1 = ${fmt(100 * (C / b - 1), 1)}\\%$`] }; } },
    { s: 'If freight changes', make: r => { const P = [2, 3, 5].map((n, i) => [n * r.int(5, 9), [r.int(50, 70), r.int(32, 48), r.int(18, 30)][i]]), k = r.pick([-40, -30, -20, 20, 30, 50, 80, 100]), t = P.map(([a, b]) => a + b * (1 + k / 100)); return { q: `Three plans (rent + freight, billion): ${P.map(p => p.join(' + ')).join('; ')}. Freight becomes ${Math.abs(k)}% ${k > 0 ? 'more expensive' : 'cheaper'}. What does the best plan cost then?`, num: Math.min(...t), tol: .05, hint: 'Only the freight changes, not the rent.', steps: [`New: ${t.map(x => fmt(x, 1)).join(', ')}`, `Smallest: ${fmt(Math.min(...t), 1)}`] }; } },
    { s: 'The smallest worst regret', make: r => { let T, W; do { T = Array.from({ length: 3 }, () => Array.from({ length: 3 }, () => r.int(40, 90))); const b = [0, 1, 2].map(j => Math.min(...T.map(x => x[j]))); W = T.map(x => Math.max(...x.map((v, j) => v - b[j]))); } while (new Set(W).size < 3); return { q: `Costs of three plans in three futures: plan 1: ${T[0].join(', ')}; plan 2: ${T[1].join(', ')}; plan 3: ${T[2].join(', ')}. Regret here is the cost minus the best cost in the same future. How large is the worst regret of the plan that you choose, if you want it as small as possible?`, num: Math.min(...W), tol: .01, hint: 'First the best cost in each future (column).', steps: [`Best per future: ${[0, 1, 2].map(j => Math.min(...T.map(x => x[j]))).join(', ')}`, `Worst regret of the plans: ${W.join(', ')}`, `Plan ${W.indexOf(Math.min(...W)) + 1} with ${Math.min(...W)}`] }; } },
    { s: 'Is moving worth it?', make: r => { const M = r.int(20, 150), a = r.int(40, 80), b = a - r.int(2, 14) / 2; return { q: `Moving a warehouse costs ${M} billion VND once. The network costs ${a} billion a month today and ${fmt(b, 1)} after the move. After how many months is the move paid back?`, num: M / (a - b), tol: .05, hint: 'One-time cost by monthly saving.', steps: [`Saving: ${fmt(a - b, 1)} a month`, `$${M} / ${plain(a - b, 1)} = ${fmt(M / (a - b), 1)}$`] }; } }],
  quiz: [
    { q: 'Why is it enough to test the cities, and not all points on the roads?', opts: [['Along a road, the cost is a sum of roofs, and a roof is lowest at one of its ends', 'Hakimi, 1964.'], ['Because no land is free between cities', 'This may be true, but it is no proof.'], ['Because people live only in cities', 'The proof does not need this.']] },
    { q: 'The best single warehouse is in Da Nang. The best pair is Hanoi and HCMC. What do you learn?', opts: [['The best plan for two does not have to contain the best plan for one', 'So "one after the other" can go wrong.'], ['Da Nang was a wrong calculation', 'It is right for one.'], ['Two warehouses are always better', 'Only if they save their rent.']] },
    { q: 'Customers need 3, 5 and 2 trucks. Nearest distances: 100, 40, 200 km. How many truck-km?', num: 900, tol: .01, hint: '3 · 100 + …', why: '300 + 200 + 400 = 900' },
    { q: 'Freight for 2, 3, 4, 5 warehouses: 50, 35, 28, 24. The rent is 6 each. Which number is the best?', num: 4, tol: .01, hint: 'Add 12, 18, 24, 30.', why: '62, 53, 52, 54: four' },
    { q: 'What happens to the best number of warehouses if you include safety stock?', opts: [['It becomes smaller', 'Stock grows with √n, so each additional place costs more.'], ['It becomes larger', 'More places need more safety stock.'], ['It does not change', 'Only costs that do not depend on n change nothing.']] },
    { q: 'Why is the tight model better than the weak one?', opts: [['Its relaxed answer is close to the true one', 'Here even equal: 56.33, against 5.40.'], ['It has fewer rules', 'It has 25 times as many.'], ['It allows more plans', 'For whole numbers, both allow the same.']] },
    { q: 'All offers together are 40, and no place collects more than its rent. What is certain?', opts: [['Every plan costs at least 40', 'Offers are a lower limit.'], ['There is a plan for 40', 'Not always. The limit can be too low.'], ['Every plan costs at most 40', 'Bad plans can cost anything.']] },
    { q: 'Offers 9, 6, 4. Freight from place A: 5, 7, 1. How much do they leave for the rent of A?', num: 7, tol: .01, hint: 'max(0, …)', why: '4 + 0 + 3 = 7' },
    { q: 'Two warehouses should cover as many people as possible within 200 km. Where do they stand?', opts: [['Between the large cities, so that several of them lie in one circle', 'Ninh Binh and Can Tho: 74%.'], ['In the two largest cities', 'This is the plan with the shortest average way.'], ['In the middle of the country', 'Few people live there.']] },
    { q: 'What is the danger of the plan with the lowest cost on normal days?', opts: [['Its warehouses are far apart, so nobody can help if one closes', 'Ninh Binh closed: 96 billion more in one month.'], ['It has too many warehouses', 'It has few.'], ['It is never the best one', 'It is, as long as nothing happens.']] },
    { q: 'A plan costs 50 and has additional costs of 120 if you add up all single closures. With q = 5%, what is the expected cost?', num: 56, tol: .01, hint: '50 + 0.05 · 120', why: '50 + 6 = 56' },
    { q: 'Ten very different plans lie within 2% of the best one. What is this?', opts: [['Freedom: other reasons may decide, almost for free', 'Look for what they have in common.'], ['A mistake in the model', 'Flat bottoms are normal.'], ['A reason to calculate with more digits', 'Your data are not good enough for that.']] },
    { q: 'What is regret?', opts: [['The additional cost against the plan that would have been the best in this future', 'You compare within the same future.'], ['The cost of the worst future', 'A bad future is bad for all plans.'], ['The difference to today', 'Today is only one of the futures.']] }],
  handoff: ['r7', 'The warehouses stand. Every morning, trucks leave them, and each one visits twenty customers. In which order? This is the traveling salesman, the most famous hard problem of all, and R7 shows how one lives with a problem that nobody can solve quickly.'],
  figs: {
    road(b) { figure(b, 'A village between two cities', 'The warehouse moves along one road. Thin lines: three customers. Thick line: all 25 cities.'); let k = 0, t = 50; const RD = [['Da Lat', 'HCMC', 'Phan Thiet'], ['Da Nang', 'Kon Tum', 'Quang Ngai'], ['Vinh', 'Dong Hoi', 'Dong Hoi']], say = el('<p class="say" role="status"></p>'), f = (c, x) => { const [A, B] = RD[k], L = Roads.find(r => r[0] === A && r[1] === B || r[0] === B && r[1] === A)[2]; return [Math.min(x * L + Far[A][c], (1 - x) * L + Far[B][c]), L]; }, all = x => sum(CITY.map(c => People[c] * f(c, x)[0])) / ALL, draw = plot(b, 290, w => { const X = Array.from({ length: 101 }, (_, i) => i / 100), Y = X.map(all), m = Math.max(...Y), lo = Math.min(...Y), top = m + (m - lo) * .35 + 5, bot = lo - (m - lo) * .35 - 5, T = [0, 1, 2, 3].map(i => Math.round(bot + (top - bot) * i / 3)), F = frame(w, 290, [0, 1, [0, .5, 1], 'place of the warehouse', x => x === 0 ? RD[k][0] : x === 1 ? RD[k][1] : 'half'], [bot, top, T, 'km, average person'], 48); return F.grid.replace(`text-anchor="middle">${RD[k][0]}`, `text-anchor="start">${RD[k][0]}`).replace(`text-anchor="middle">${RD[k][1]}`, `text-anchor="end">${RD[k][1]}`) + [RD[k][2], 'Hanoi', 'HCMC'].map((c, i) => { const v = X.map(x => f(c, x)[0]), a = Math.min(...v), z = Math.max(...v) - a || 1; return `<path d="M${X.map((x, j) => F.X(x) + ' ' + F.Y(bot + (top - bot) * (.04 + .24 * (v[j] - a) / z + i * .05))).join('L')}" fill="none" stroke="var(--soft)" stroke-width="1.500" stroke-dasharray="${['0', '6 4', '2 3'][i]}" opacity=".7"/>`; }).join('') + `<path d="M${X.map((x, j) => F.X(x) + ' ' + F.Y(Y[j])).join('L')}" fill="none" stroke="var(--teal)" stroke-width="3.500"/><circle data-k="p" cx="${F.X(t / 100)}" cy="${F.Y(all(t / 100))}" r="9" fill="var(--hot)"/>`; }, 'A curve that bends down. Its lowest point is at one of the two ends', true), go = () => { draw(); const L = f('Hanoi', 0)[1], v = all(t / 100), e = [all(0), all(1)], g = e[0] <= e[1] ? 0 : 1; say.innerHTML = `${fmt(t / 100 * L)} km behind ${RD[k][0]}: the average person is <b>${fmt(v, 1)} km</b> away. In ${RD[k][0]} ${fmt(e[0], 1)}, in ${RD[k][1]} ${fmt(e[1], 1)}. ${v > e[g] + .05 ? `${RD[k][g]} is better.` : 'You are at the best end.'} ${k < 2 ? `The solid thin line, the roof, is ${RD[k][2]}: from there you can come from both sides.` : 'There is no second way here, so all lines are straight.'}`; }; b.append(say); controls(b, seg('Road', RD.map((r, i) => [String(i), r[0] + ' – ' + r[1]]), '0', v => { k = +v; go(); }), range('Position on the road, %', { min: 0, max: 100, value: t }, v => { t = v; go(); })); go(); },
    pick(b) { figure(b, 'Build your own network', 'Click cities to open or close a warehouse. The size of a point shows the people.'); let S = ['Da Nang', 'HCMC']; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 500, w => { const s = 470 / 13.6, x0 = Math.max(w / 2 - 3.3 * s, 12), X = c => x0 + (Cities[c][0] - 103) * s * (w < 500 ? .8 : .96), Y = c => 14 + (22.6 - Cities[c][1]) * s; return Roads.map(([a, c]) => `<path d="M${X(a)} ${Y(a)}L${X(c)} ${Y(c)}" stroke="var(--line)" stroke-width="2.500"/>`).join('') + CITY.filter(c => !S.includes(c)).map(c => { const n = near(S, c); return `<path d="M${X(c)} ${Y(c)}L${X(n)} ${Y(n)}" stroke="var(--blue)" stroke-width="${1 + Math.sqrt(People[c]) * .8}" opacity=".55"/>`; }).join('') + CITY.map(c => { const d = Cities[c][2], r = 3 + Math.sqrt(People[c]) * 1.9, up = 'ue'.includes(d); return `<g role="button" tabindex="0" data-c="${c}" aria-pressed="${S.includes(c)}" aria-label="${c}, ${People[c]} million people" style="cursor:pointer"><circle cx="${X(c)}" cy="${Y(c)}" r="14" fill="transparent"/>${S.includes(c) ? `<rect x="${X(c) - r - 1}" y="${Y(c) - r - 1}" width="${2 * r + 2}" height="${2 * r + 2}" rx="4" fill="var(--hot)"/>` : `<circle cx="${X(c)}" cy="${Y(c)}" r="${r}" fill="var(--teal)"/>`}</g>` + (S.includes(c) || People[c] > 4 ? `<text style="paint-order:stroke;stroke:var(--mist);stroke-width:4px" x="${X(c) + (d === 'l' ? -r - 5 : up || d === 'd' ? 0 : r + 5)}" y="${Y(c) + (up ? -r - 5 : d === 'd' ? r + 14 : 4)}" text-anchor="${d === 'l' ? 'end' : up || d === 'd' ? 'middle' : 'start'}" font-size="12.500">${c}</text>` : ''); }).join(''); }, 'Map of Vietnam with cities as points and lines to the nearest warehouse', true), go = () => { draw(); const v = walk(S), n = S.length, m = n <= 10 ? KMS[n - 1] : null; say.innerHTML = `${n} warehouse${n > 1 ? 's' : ''}: <b>${fmt(v)} million person-km</b>, ${fmt(v / ALL)} km for the average person.${m ? (v <= m + 2 ? ' <b>No plan with this number is better.</b>' : ` The best plan with ${n} needs ${fmt(m)}.`) : ''}`; }, hit = e => { const g = e.target.closest('[data-c]'); if (!g || (e.key && e.key !== 'Enter' && e.key !== ' ')) return; if (e.key) e.preventDefault(); const c = g.dataset.c; if (!S.includes(c)) S = [...S, c]; else if (S.length > 1) S = S.filter(x => x !== c); go(); }, bt = (t, f) => { const x = el(`<button type="button" class="go">${t}</button>`); x.onclick = f; return x; }; b.append(say); b.addEventListener('click', hit); b.addEventListener('keydown', hit); controls(b, bt('Add the best next one', () => { if (S.length > 9) return; S = [...S, CITY.filter(c => !S.includes(c)).reduce((a, c) => walk([...S, c]) < walk([...S, a]) ? c : a)]; go(); }), bt('Make the best move', () => { let o = [walk(S) - 1e-9, S]; S.forEach((s, i) => CITY.filter(c => !S.includes(c)).forEach(c => { const n = S.map((x, j) => j === i ? c : x), v = walk(n); if (v < o[0]) o = [v, n]; })); S = o[1]; go(); }), bt('Only Da Nang', () => { S = ['Da Nang']; go(); })); go(); },
    number(b) { figure(b, 'The curve of network design', 'Costs of the best plan for each number of warehouses, in billion VND a month.'); let f = 6, q = 3, st = 0; const say = el('<p class="say" role="status"></p>'), parts = n => [KMS[n - 1] * q / 1000, f * n, st * Math.sqrt(n)], draw = plot(b, 290, w => { const N = [2, 3, 4, 5, 6, 7, 8, 9, 10], T = N.map(n => sum(parts(n))), top = Math.ceil(Math.max(...T) / 20) * 20, F = frame(w, 290, [1.4, 10.6, N, 'warehouses'], [0, top, [0, top / 4, top / 2, top * 3 / 4, top], 'billion VND a month'], 44), bw = (F.X(3) - F.X(2)) * .66, m = Math.min(...T); return F.grid + N.map((n, i) => { let y = 0; return parts(n).map((v, j) => { const o = `<rect x="${F.X(n) - bw / 2}" y="${F.Y(y + v)}" width="${bw}" height="${Math.max(0, F.Y(y) - F.Y(y + v))}" fill="var(--${['teal', 'navy', 'blue'][j]})" opacity="${T[i] === m ? 1 : .55}"/>`; y += v; return o; }).join('') + (T[i] === m ? `<rect x="${F.X(n) - bw / 2 - 3}" y="${F.Y(T[i]) - 3}" width="${bw + 6}" height="${F.Y(0) - F.Y(T[i]) + 3}" rx="4" fill="none" stroke="var(--hot)" stroke-width="3"/>` : ''); }).join(''); }, 'Stacked bars for two to ten warehouses with a lowest one'), go = () => { draw(); const N = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], T = N.map(n => sum(parts(n))), m = Math.min(...T), n = T.indexOf(m) + 1; say.innerHTML = `Best: <b>${n} warehouse${n > 1 ? 's' : ''}</b> for ${fmt(m, 1)} billion. Within 3%: ${N.filter(i => T[i - 1] <= m * 1.03).join(', ')}. (One warehouse costs ${fmt(T[0], 1)} and is not in the picture.)`; }; b.append(legend([['Freight', 'var(--teal)'], ['Rent', 'var(--navy)'], ['Safety stock', 'var(--blue)']]), say); controls(b, range('Rent per warehouse (billion)', { min: 1, max: 20, value: f }, v => { f = v; go(); }), range('Freight (thousand VND per ton-km)', { min: 1, max: 8, step: .5, value: q, show: v => fmt(v, 1) }, v => { q = v; go(); }), range('Safety stock of one warehouse (billion)', { min: 0, max: 20, value: st }, v => { st = v; go(); })); go(); },
    offers(b) { figure(b, 'Four cards', 'What does each customer offer? Find offers as high as possible, so that no place collects more than its rent.'); const v = [4, 4, 4, 4], host = el('<div></div>'), say = el('<p class="say" role="status"></p>'), go = () => { const g = Object.entries(SMALL).map(([k, [f, c]]) => [k, f, v.map((x, i) => Math.max(0, x - c[i]))]); host.innerHTML = g.map(([k, f, p]) => { const s = sum(p), W = 14; return `<div style="display:flex;align-items:center;gap:12px;margin:10px 0"><b style="width:18px">${k}</b><div style="position:relative;flex:1;height:34px;border-radius:9px;background:var(--line);overflow:hidden"><div style="display:flex;height:100%">${p.map((x, i) => `<u style="width:${Math.min(100, x / W * 100)}%;flex:none;background:var(--${['teal', 'navy', 'blue', 'soft'][i]})"></u>`).join('')}</div><i style="position:absolute;left:${f / W * 100}%;top:0;bottom:0;width:4px;background:var(--hot)"></i></div><span style="min-width:74px;font-weight:700;color:var(--${s > f ? 'hot' : 'ink'})">${s} of ${f}</span></div>`; }).join(''); const bad = g.filter(([, f, p]) => sum(p) > f).map(x => x[0]), S = sum(v); say.innerHTML = bad.length ? `All offers: ${S}. But ${bad.join(' and ')} collect${bad.length > 1 ? '' : 's'} more than the rent, so this proves nothing.` : `All offers: <b>${S}</b>. No place makes a profit, so every plan costs at least ${S}. ${S === 25 ? '<b>And A with C costs exactly 25. This is the proof.</b>' : 'The plan A with C costs 25. Can you come closer?'}`; }; b.append(host, legend([['Customer 1', 'var(--teal)'], ['Customer 2', 'var(--navy)'], ['Customer 3', 'var(--blue)'], ['Customer 4', 'var(--soft)'], ['Rent', 'var(--hot)']]), say); controls(b, ...v.map((x, i) => range(`Customer ${i + 1}`, { min: 0, max: 12, value: x }, y => { v[i] = y; go(); }))); go(); },
    cover(b) { figure(b, 'How many people live close enough?', 'The best possible share for one to four warehouses. The larger the circle, the easier the promise.'); let n = 2, r = 300; const say = el('<p class="say" role="status"></p>'), RR = [50, 100, 150, 200, 250, 300, 350, 400, 450, 500, 550, 600], draw = plot(b, 290, w => { const F = frame(w, 290, [50, 600, [100, 200, 300, 400, 500, 600], 'km'], [0, 1, [0, .25, .5, .75, 1], 'share of the people', x => pc(x)], 48); return F.grid + [1, 2, 3, 4].map(k => `<path d="M${RR.map(x => F.X(x) + ' ' + F.Y(reach(k, x)[0])).join('L')}" fill="none" stroke="var(--${k === n ? 'teal' : 'soft'})" stroke-width="${k === n ? 4 : 1.8}"/><text x="${F.X(100) + 4}" y="${F.Y(reach(k, 100)[0]) - 7}" font-size="12.500">${k}</text>`).join('') + `<circle data-k="p" cx="${F.X(r)}" cy="${F.Y(reach(n, r)[0])}" r="8" fill="var(--hot)"/>`; }, 'Four rising curves'), go = () => { draw(); const [v, S] = reach(n, r); say.innerHTML = `${n} warehouse${n > 1 ? 's' : ''}, ${r} km: at most <b>${pc(v, 1)}</b> of the people, for example with ${S.join(', ')}. ${n < 4 ? `One more would bring ${pc(reach(n + 1, r)[0] - v, 1)}.` : ''}`; }; b.append(say); controls(b, seg('Warehouses', [1, 2, 3, 4].map(k => [String(k), String(k)]), String(n), v => { n = +v; go(); }), range('Within … km', { min: 50, max: 600, step: 50, value: r }, v => { r = v; go(); })); go(); },
    close(b) { figure(b, 'A bad month', 'Which plan is cheaper, if warehouses sometimes close?'); let q = 5, k = 'a', off = 0; const PL = { a: GOOD, b: SAFE }, host = el('<div></div>'), say = el('<p class="say" role="status"></p>'), go = () => { const S = PL[k], X = S.map(s => without(S, s)), mx = 100; host.innerHTML = S.map((s, i) => `<div style="display:grid;grid-template-columns:minmax(84px,120px) 1fr 52px;align-items:center;gap:10px;margin:8px 0"><span>${s}</span><div style="height:24px;border-radius:7px;background:var(--line);overflow:hidden"><u style="display:block;height:100%;width:${X[i] / mx * 100}%;background:var(--hot)"></u></div><b>+${fmt(X[i], 1)}</b></div>`).join(''); const [x, y] = [risky(GOOD, q / 100), risky(SAFE, q / 100)]; say.innerHTML = `Expected cost with ${fmt(q, 1)}% closures: cheap plan <b>${fmt(x, 1)}</b>, safe plan <b>${fmt(y, 1)}</b> billion a month. ${Math.abs(x - y) < .06 ? 'Both cost the same.' : x < y ? 'The cheap plan wins.' : 'The safe plan wins.'}`; }; b.append(host, say); controls(b, seg('More freight if closed', [['a', 'Cheap plan'], ['b', 'Safe plan']], 'a', v => { k = v; go(); }), range('Each warehouse is closed, % of the months', { min: 0, max: 10, step: .5, value: q, show: v => fmt(v, 1) }, v => { q = v; go(); })); go(); },
    future(b) { figure(b, 'Turn the future', 'Costs of three plans, in billion VND a month. The shortest bar wins.'); let q = 3, s = 0; const NM = [['Three', THREE], ['Four', GOOD], ['Five', FIVE]], host = el('<div></div>'), say = el('<p class="say" role="status"></p>'), go = () => { const g = Object.fromEntries(Object.keys(FUTURE[2][2]).map(c => [c, 1 + s / 100])), T = NM.map(([, S]) => cost(S, q, g)), R0 = NM.map(([, S]) => rent(S)), m = Math.min(...T), mx = Math.max(...T) * 1.02; host.innerHTML = NM.map(([n], i) => `<div style="display:grid;grid-template-columns:52px 1fr 54px;align-items:center;gap:10px;margin:9px 0"><span>${n}</span><div style="display:flex;height:30px;border-radius:8px;background:var(--line);overflow:hidden"><u style="width:${R0[i] / mx * 100}%;background:var(--navy)"></u><u style="width:${(T[i] - R0[i]) / mx * 100}%;background:var(--${T[i] === m ? 'hot' : 'teal'})"></u></div><b>${fmt(T[i], 1)}</b></div>`).join(''); const k = T.indexOf(m); say.innerHTML = `<b>${NM[k][0]} warehouses</b> win. ${NM.map(([n], i) => i === k ? '' : `${n}: +${pc(T[i] / m - 1, 1)}`).filter(Boolean).join(', ')}.`; }; b.append(host, legend([['Rent', 'var(--navy)'], ['Freight', 'var(--teal)'], ['Freight of the winner', 'var(--hot)']]), say); controls(b, range('Freight (thousand VND per ton-km)', { min: 1, max: 8, step: .1, value: q, show: v => fmt(v, 1) }, v => { q = v; go(); }), range('The south grows by %', { min: -40, max: 120, step: 10, value: s }, v => { s = v; go(); })); go(); } } }; }
