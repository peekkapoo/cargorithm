/* S19: warehousing. The orders are real (data/s19-picking.js, source `ret`), the hall is invented: 8 aisles, 30 places on each side, 31 m from the front to the back, 4 m from aisle to aisle, the desk at the front left.
   TOUR_: meters per order if several orders are picked in one tour (the last 400 orders, aisle by aisle, shortest way), calculated with hall.py. */
{ const R = String.raw, { sum } = Stat, IMP = 'import numpy as np\nimport pandas as pd\n',
  plain = (x, d = 0) => fmt(x, d).replace(/,/g, '').replace('−', '-'), pc = (x, d = 0) => fmt(x * 100, d) + '%',
  tab = (h, rows) => `<div class="scroll"><table><thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,
  code = s => `<pre class="ex"><code>${s}</code></pre>`,
  NA = 8, LEN = 31, STEP = 4,
  PLACES = Array.from({ length: NA * 60 }, (_, i) => [i / 60 | 0, (i % 60 >> 1) + 1]), mix = (() => { let s = 7; const r = () => (s = (s * 48271) % 2147483647) / 2147483647, a = PLACES.slice(); for (let i = a.length - 1; i; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; })(),
  PLAN = { chance: mix, near: PLACES.slice().sort((p, q) => p[0] * STEP + p[1] - q[0] * STEP - q[1] || p[0] - q[0]), aisle: PLACES.slice().sort((p, q) => p[0] - q[0] || p[1] - q[1]) },
  /* meters to visit in each aisle */
  stops = L => { const t = Array.from({ length: NA }, () => new Set()); L.forEach(([a, y]) => t[a].add(y)); return t.map(s => [...s].sort((x, y) => x - y)); },
  hole = y => { const p = [0, ...y, LEN]; let g = 0, k = 0; for (let i = 1; i < p.length; i++) if (p[i] - p[i - 1] > g) { g = p[i] - p[i - 1]; k = i; } return { g, from: p[k - 1], to: p[k] }; },
  /* a way = for each aisle pieces [from, to, times], for each step to the next aisle [times at the back, times at the front] */
  meters = w => sum(w.v.map(P => sum(P.map(([a, b, n]) => (b - a) * n)))) + STEP * sum(w.h.map(([b, f]) => b + f)),
  ways = { back: t => { const last = t.reduce((m, y, a) => y.length ? a : m, 0); return { v: t.map(y => y.length ? [[0, y.at(-1), 2]] : []), h: Array.from({ length: NA - 1 }, (_, a) => a < last ? [0, 2] : [0, 0]) }; },
    s: t => { const U = t.map((y, a) => y.length ? a : -1).filter(a => a >= 0), last = U.at(-1) ?? 0, odd = U.length % 2; return { v: t.map((y, a) => !y.length ? [] : a === last && odd ? [[0, y.at(-1), 2]] : [[0, LEN, 1]]), h: Array.from({ length: NA - 1 }, (_, a) => a >= last ? [0, 0] : U.filter(u => u <= a).length % 2 ? [1, 1] : [0, 2]) }; },
    gap: t => { const U = t.map((y, a) => y.length ? a : -1).filter(a => a >= 0); if (U.length < 2) return ways.back(t); const f = U[0], l = U.at(-1); return { v: t.map((y, a) => { if (!y.length) return []; if (a === f || a === l) return [[0, LEN, 1]]; const g = hole(y); return [[0, g.from, 2], [g.to, LEN, 2]].filter(p => p[1] > p[0]); }), h: Array.from({ length: NA - 1 }, (_, a) => a >= l ? [0, 0] : a < f ? [0, 2] : [1, 1]) }; },
    best: t => { const IN = { UU1: ['EE1', 'UU1', 'UU1', 'UU1'], E01: ['UU1', 'E01', 'EE2', 'EE2'], '0E1': ['UU1', 'EE2', '0E1', 'EE2'], EE1: ['UU1', 'EE1', 'EE1', 'EE1'], EE2: ['UU1', 'EE2', 'EE2', 'EE2'] }, ON = { UU1: [['UU1', 1, 1]], E01: [['E01', 2, 0], ['EE2', 2, 2], ['001', 0, 0]], '0E1': [['0E1', 0, 2], ['EE2', 2, 2], ['001', 0, 0]], EE1: [['E01', 2, 0], ['0E1', 0, 2], ['EE1', 2, 2], ['001', 0, 0]], EE2: [['EE2', 2, 2]], '001': [['001', 0, 0]] };
      let B = { '0E1': { d: 0, v: [], h: [] } }; const put = (N, k, d, v, h) => { if (!N[k] || d < N[k].d) N[k] = { d, v, h }; };
      for (let a = 0; a < NA; a++) { const y = t[a]; let N = {}; if (y.length) { const g = hole(y), O = [[[0, LEN, 1]], [[y[0], LEN, 2]], [[0, y.at(-1), 2]], [[0, g.from, 2], [g.to, LEN, 2]].filter(p => p[1] > p[0])]; for (const k in B) (IN[k] || []).forEach((to, i) => put(N, to, B[k].d + sum(O[i].map(([p, q, n]) => (q - p) * n)), [...B[k].v, O[i]], B[k].h)); } else for (const k in B) put(N, k, B[k].d, [...B[k].v, []], B[k].h); B = N; if (a < NA - 1) { N = {}; for (const k in B) ON[k].forEach(([to, b, f]) => put(N, to, B[k].d + STEP * (b + f), B[k].v, [...B[k].h, [b, f]])); B = N; } }
      return ['0E1', 'EE1', '001', 'E01'].map(k => B[k]).filter(Boolean).reduce((x, y) => y.d < x.d ? y : x); } },
  length = (o, plan, way) => meters(ways[way](stops(o.map(p => PLAN[plan][p])))), MEAN = {}, meanWay = (plan, way) => MEAN[plan + way] ??= sum(PickOrders.map(o => length(o, plan, way))) / PickOrders.length, LINES = sum(PickOrders.map(o => o.length)),
  TOUR_ = [[1, 162.5, 162.5], [2, 111.6, 97.1], [3, 86.5, 71.5], [4, 69.4, 57.9], [6, 49.3, 42.5], [8, 37.7, 33.8]],
  /* seconds for one line: walking at 1.2 m/s, picking, other work */
  perLine = (m, pick = 12, other = 4) => m / 1.2 + pick + other,
  /* orders per product: how often each of the 480 was picked */
  PICKS = (() => { const c = Array(480).fill(0); PickOrders.forEach(o => o.forEach(p => c[p]++)); return c; })(),
  crane = b => 1 + b * b / 3, crane2 = b => 4 / 3 + b * b / 2 - b ** 3 / 30;
Lessons.s19 = {
  code: 'S19', title: 'Warehousing and material handling', cpim: 8,
  lead: 'A person who collects orders in a warehouse walks up to 15 km a day, and nobody pays for walking. You will take 1,802 real orders, put 480 products on shelves, and shorten the way by almost three quarters, without anybody walking faster. Then you decide if robots should do the rest.',
  strands: [],
  days: [
    ['Fifteen kilometers a day', ['gate', 'clock', 'speed', 'drill1'], 60, 'You will see where the hours of a warehouse go, and turn meters into orders per hour.'],
    ['Where does it lie?', ['share', 'cube', 'real', 'drill2'], 75, 'You will prove which product belongs next to the desk, and test it with real orders.'],
    ['Which way round?', ['ways', 'proof', 'compare', 'drill3'], 75, 'You will walk through the hall in four ways, and learn why this problem is easy although it looks impossible.'],
    ['Several orders at once', ['tour', 'zones', 'waitfor', 'drill4'], 65, 'You will put orders together so that four of them need less than half of the way.'],
    ['A small shop in front', ['front', 'root', 'drill5'], 55, 'You will share out expensive space with a rule that has a square root in it.'],
    ['Machines that move', ['crane', 'robots', 'payback', 'drill6'], 70, 'You will derive how long a crane needs, and why the same robot pays in Germany and not in Vietnam.'],
    ['People', ['errors', 'body', 'report', 'drill7'], 55, 'You will calculate what one mistake in 300 does to an order, and propose a plan for a real hall.']],
  sections: [
  /* ================= Part 1 ================= */
  { id: 'gate', lens: 'sc', title: 'Behind the gate', html: R`
<p>S16 asked why goods stop. Now you stand in the place where they stop. From outside, a warehouse looks quiet. But inside, it does four things all day long, and each of them begins with a question:</p>
${tab(['Step', 'What happens', 'The question'], [['<b>Receive</b>', 'Unload, count, check', 'Is it what we ordered?'], ['<b>Put away</b>', 'Bring it to a place, and tell the computer where', 'Which place?'], ['<b>Pick</b>', 'Collect the lines of an order', 'Which way?'], ['<b>Pack and ship</b>', 'Check, pack, load', 'Is it complete, and in time?']])}
<p>Between the second and the third step the goods only lie there. This looks like doing nothing. But the choice of the place, made in a few seconds by a tired person on Monday, decides how far somebody must walk three weeks later, and perhaps two hundred times. So the four steps are not separate. A mistake in one of them is paid in another one, by another person, and nobody sees the connection. This is why a warehouse needs a plan and not only good workers.</p>
<p>In S4 you saw the extreme case, when the computer does not know the place: the lamp exists, and nobody can find it. A product in the wrong place is worse than a missing one. The missing one can be ordered.</p>
<p>And look at the air. A normal forklift needs an aisle of 3 m between two racks with pallets of 1.2 m. So of each 5.4 m of floor only 2.4 m carry goods. More than half of an ordinary warehouse is road. People say that they rent a hall for their goods. In truth they rent it for the way <b>to</b> their goods, and this way will be the main person in this lesson.</p>` },
  { id: 'clock', lens: 'sc', title: 'Where do the hours go?', html: R`
<p>If you want to improve something, first find out where the time goes. In S17 we followed an order through a factory. Here follow a person. Collecting the orders, called [[order picking::Take the products of a customer order from their places. In most warehouses the work that costs most]], is the expensive part. In a review of the research, René de Koster, Tho Le-Duc and Kees Jan Roodbergen estimate it at up to 55% of all costs of a warehouse. {{ddr}} And about half of the time of a picker is not picking. It is <b>walking</b>.</p>
<p>So a quarter of the money of a warehouse is spent on people who walk with empty hands from one shelf to another. The customer does not pay for this. If the way were half as long, he would not notice any difference in his parcel.</p>
<p>This makes walking a very special kind of cost. If you ask people to pick faster, the parcel gets worse. If you buy cheaper boxes, the parcel gets worse. If you take away a walk, nothing gets worse for anybody, and the person is less tired in the evening. And no other step can be improved so cheaply: with a pencil and a list.</p>
<div data-ask="0"></div>` },
  { id: 'speed', lens: 'data', title: 'From meters to orders', html: R`
<p>How much is a meter worth? Before we fight for meters, we should know the price. A person with a cart walks 1.2 m per second. To take a product from the shelf, he needs about 12 seconds, and 4 more for reading and scanning. With $m$ meters of way per line:</p>
$$\text{seconds per line} = \frac{m}{1.2} + 12 + 4$$
<p>Look at the form: one part that you can change, and one part that stays. Pull the way down to its smallest value, and watch which color is left. How many lines an hour does he make then?</p>
<div data-fig="speed"></div>
<p>With 20 m per line, he makes 110 lines an hour. Halve the way, and it is 148, <b>34% more</b> without any hurry. If you ask him to work faster at the shelf instead, 10% faster hands bring 4%, and more mistakes. But there is a floor: with no way at all, 16 seconds remain, and nobody can make more than 225 lines an hour. Notice where the gains lie. In lines per hour, the first meters that you save bring little, the last ones a lot, because the same second is a larger part of a short time than of a long one.</p>
<p>From now on, this lesson has one aim: fewer meters per line. There are four levers, and we will pull one after the other. The <b>place</b> decides where the meters begin. The <b>way</b> decides how many of them are really walked. The <b>group</b> decides for how many orders they are walked. And the <b>machine</b> decides who walks them. We take them in this order, because this is also the order of their prices.</p>
<div data-ask="1"></div>` },
  { id: 'drill1', lens: 'data', title: 'Practice: meters and minutes', html: '<div data-drills="0-3"></div>' },
  /* ================= Part 2 ================= */
  { id: 'share', lens: 'math', title: 'A place of its own?', html: R`
<p>The first lever is the place. The simplest rule is that every product has its own place, for ever, with a label. People like it, because they learn it by heart. What does it cost?</p>
<p>The place must be large enough for the day on which the delivery comes. On all other days it is half empty. In S5 you saw the stock of a product as a saw: full, falling, empty, full again. So on average only half of the place is used. With 480 products, you pay for 480 places, and 240 of them are air.</p>
<p>The other rule: whoever comes takes <b>any</b> free place, and the computer remembers where. Then the full weeks of one product meet the empty weeks of another. How many places do you need now? If each product has a lot of 1 (a full place) and stands at a random moment of its saw, its stock has the mean $\frac12$ and the variance $\frac{1}{12}$ (T9). For all 480 together (T5):</p>
$$\text{mean } 240, \qquad \text{standard deviation } \sqrt{480/12} = 6.3$$
<p>With 99% safety that is $240 + 2.33 \cdot 6.3 = 255$ places and not 480. Nearly half of the hall is free, and nobody has sold anything. It is risk pooling again, now for shelves. The method is called [[shared storage::Any product can go to any free place. The computer remembers where. It needs much less space than fixed places]].</p>
<p>When does it fail? Ask what the calculation rests on. It rests on the word "random". If all 480 deliveries arrive on the same Monday, all places are full on the same day, so the variances do not cancel, and you need 480 places again. So shared storage and evenly spread deliveries belong together. The purchasing department decides how much space the hall saves, and it probably does not know this.</p>
<p>Why, then, does anybody still use fixed places? Because space is not the only thing that we want. We want few meters. A product that is picked 100 times a day should always lie near the desk, even if its place is sometimes half empty. So good halls mix both: a small zone with fixed places in front (Part 5), and shared storage behind it. The question of the next section is who may sit in front.</p>
<div data-ask="2"></div>` },
  { id: 'cube', lens: 'math', title: 'Who sits in the first row?', html: R`
<p>Take the smallest hall that shows the problem. Four products, 48 places in a row. The first place is 1 m from the desk, the last one 48 m. Each trip goes to one of the places of the product and back.</p>
${tab(['Product', 'Trips a day', 'Places', 'Trips per place'], [['Water', 90, 30, '3.0'], ['Paper', 40, 10, '4.0'], ['Batteries', 20, 2, '10.0'], ['Lamps', 12, 6, '2.0']])}
<p>Who comes first? Nearly everybody answers: "Water, of course. It is our bestseller." Let us calculate. Water on places 1 to 30 is 15.5 m away on average, so it needs $90 \cdot 2 \cdot 15.5 = 2{,}790$ m a day. Then come paper, batteries and lamps, and together this makes <b>8,382 m</b>.</p>
<p>Now batteries first, then paper, water and lamps: $60 + 600 + 4{,}950 + 1{,}092 = $ <b>6,702 m</b>. That is 20% less, and a product with 20 trips a day has beaten one with 90. How can this be? Water is popular, but it takes 30 of the best places. Each single one of them is used only 3 times a day. We are not giving places to products. We are giving products to <b>places</b>, and a good place should be used as often as possible.</p>
<p><b>Proof.</b> Take two neighboring places, the nearer one with a product of 3 trips per place, the other one with 10. Exchange them. The 10 trips become 2 m shorter each, and the 3 trips 2 m longer, so you win $2 \cdot (10 - 3) = 14$ m a day. So as long as a place with fewer trips lies in front of one with more trips, the plan can be improved. Therefore the best plan is sorted by <b>trips per place</b>. $\blacksquare$</p>
<p>You have seen this proof in S3, S13 and S16: exchange two neighbors, and look who wins. Heskett wrote this rule down in 1963 and called it the [[cube-per-order index::The space of a product divided by its number of trips. Products with a low index belong next to the desk]]. {{hsk}} It is the same number turned upside down, space per trip, so the smallest one comes first. After more than sixty years it is still the best first step in most warehouses.</p>
<div data-ask="3"></div>
<div data-run="0"></div>` },
  { id: 'real', lens: 'data', title: 'Real orders, invented shelves', html: R`
<p>A proof about four products is safe. Will it also help in a real hall? You know the British shop. {{ret}} Take the 480 products that its customers abroad ordered most often, and all orders that contain them: 1,802 orders with 26,663 lines, 14.8 per order. The orders are real. The hall we invent, because the shop has not told us how it looks: 8 aisles, each with 30 places on the left and 30 on the right, so there are exactly 480. The desk is at the front left.</p>
<p>By our rule, the popular products should lie near the desk. There is also another idea: fill the hall aisle by aisle, so that the first aisle has the 60 most popular products. Which of the two should be better? Decide, and then switch between the three plans. Do not look only at the number of meters. Look at how many aisles have dark places.</p>
<div data-fig="hall"></div>
<p>If the products lie anywhere, an order needs ${fmt(meanWay('chance', 's'))} m with the usual way of walking (Part 3 explains it). With the popular products near the desk, it is ${fmt(meanWay('near', 's'))} m. Aisle by aisle, it is ${fmt(meanWay('aisle', 's'))} m, ${pc(1 - meanWay('aisle', 's') / meanWay('chance', 's'))} less.</p>
<p>So the rule that we have <b>proved</b> is not the winner. Was the proof wrong? No. Go back and read what it assumed: each trip goes to <b>one</b> place and back. A real order has 15 lines, and a tour through seven aisles is long wherever the bestsellers lie in them. For orders with many lines, the distance from the desk hardly matters. It counts how many <b>aisles</b> you must enter. This is worth more than the rule itself. A theorem travels with its conditions, and if you take only its last sentence to your hall, you may do the wrong thing with a clear conscience.</p>
<div data-ask="4"></div>
<p>There is a price for the winner, too. The first aisle now has ${pc(sum(PICKS.slice(0, 60)) / LINES)} of all picks. If ten people work here at the same time, they stand in each other's way, and our calculation knows only one person. So large halls do not put all bestsellers into one aisle. They spread them over the first places of several aisles.</p>` },
  { id: 'drill2', lens: 'math', title: 'Practice: places', html: '<div data-drills="4-8"></div>' },
  /* ================= Part 3 ================= */
  { id: 'ways', lens: 'sc', title: 'Four ways through the hall', html: R`
<p>The second lever is the way. The places are fixed now, and the list of an order shows twelve products in five aisles. Which way do you walk?</p>
<p>Choose one order in the figure, and draw the shortest way with your finger before you click on it. You will notice that it is not easy to see. Then compare the four ways.</p>
<div data-fig="route"></div>
<p>Each of them has its own logic. <b>In and back</b> goes into each aisle from the front, takes what it needs and comes back. It is easy, and it walks most meters twice. The <b>S-shape</b> walks through each aisle that has something, one up, the next down. Most warehouses do it, because nobody must think and nobody meets anybody. But for a single product at the front, it walks through the whole aisle. The <b>largest gap</b> walks around the outside. It enters each middle aisle from both ends, only as far as it needs, and leaves out the largest empty piece. And <b>the shortest way</b> is the one that the computer calculates.</p>
<p>Look for the waste in each of them. "In and back" is bad for products at the far end. The S-shape is bad for aisles with one product. The third one asks a better question than the first two. It does not ask "how do I get through this aisle?", but "which piece of this aisle can I leave out?".</p>
<div data-ask="5"></div>` },
  { id: 'proof', lens: 'math', title: 'Easy, although it looks impossible', html: R`
<p>How does the computer find the shortest way? This should worry you. "Visit these 15 places on the shortest way, and come back." It is the most famous difficult problem of operations research, the traveling salesman. For the desk and 15 places there are more than 600 billion tours. You will meet it in R7, and there is no method that is always fast.</p>
<p>But in a warehouse it is easy. Ratliff and Rosenthal showed it in 1983. {{rar}} The reason is something so simple that one overlooks it: you cannot walk through the shelves. So there are very few sensible things that you can do in an aisle:</p>
<ol><li>walk through it completely,</li><li>come from the back and return,</li><li>come from the front and return,</li><li>come from both ends and leave out the largest gap.</li></ol>
<p>Everything else would walk some piece without need. Now go through the hall from left to right, aisle by aisle. When you have planned the first four aisles, what must you know about them to plan the rest? Not the whole way. The aisles on the right do not care where exactly you turned in aisle 2. They only need to know <b>how it ends</b> at the border: are there one or two lines at the back and at the front, and do they already hang together? There are only seven such patterns. For each pattern keep the shortest way, and forget all others, because a longer way with the same ending can never win later.</p>
<p>This is the idea of dynamic programming, which you know from S5: "The past matters only through one small fact." There the fact was the month of the last order. Here it is a pattern at the border. For each aisle there are 7 patterns and 4 possibilities. For 8 aisles, that is some hundred small calculations and not 600 billion tours. We compared the method with a complete search for 400 random orders. It never missed the best way.</p>
<p class="key">A problem can be hard in general and easy in your case. Before you use a large solver, look for the structure: the shelves, the tree, the single road.</p>
<p>So when somebody says "this problem is NP-hard", he speaks about the worst case of a whole family. He has not looked at your hall.</p>
<div data-ask="6"></div>` },
  { id: 'compare', lens: 'data', title: 'What does it bring?', html: R`
<p>You have two levers now, with three plans for the places and four ways. Do they help each other, or do they save the same meters twice? Here are all 1,802 orders, in meters per order:</p>
${tab(['', 'In and back', 'S-shape', 'Largest gap', 'Shortest'], [['Anywhere', 'chance'], ['Popular near the desk', 'near'], ['Popular aisle by aisle', 'aisle']].map(([n, p]) => [n, ...['back', 's', 'gap', 'best'].map(w => fmt(meanWay(p, w)))]))}
<p>Read the table first down one column, then along one row. Down a column you see what the places bring, along a row what the way brings. Both levers together lead from ${fmt(meanWay('chance', 's'))} to ${fmt(meanWay('aisle', 'best'))} m, ${pc(1 - meanWay('aisle', 'best') / meanWay('chance', 's'))} less. The simple rule "largest gap" brings a large part of it, and people can remember it.</p>
<p>Should you then use the shortest way? It is ${pc(1 - meanWay('aisle', 'best') / meanWay('aisle', 's'))} shorter than the S-shape, and the computer finds it in no time. But the ways look strange: up to the middle, back, two aisles further, in from the back. People do not trust them, and take "their" way. A plan that nobody follows saves nothing. If a screen leads them from place to place, it works, because they need not remember anything. With a printed list, use a rule that needs one sentence. The best method is the one that is best <b>after</b> people have used it.</p>
<div data-ask="7"></div>
<div data-run="1"></div>` },
  { id: 'drill3', lens: 'data', title: 'Practice: ways', html: '<div data-drills="9-13"></div>' },
  /* ================= Part 4 ================= */
  { id: 'tour', lens: 'data', title: 'Take four lists with you', html: R`
<p>Better places and better ways have limits. One tour still ends at the desk with one order, and tomorrow somebody walks through the same aisles for the next one. Here comes the third lever. If two orders need the same candle holder, why walk twice? Give the picker a cart with several boxes and several lists. This is called [[batching::Pick several orders in one tour]].</p>
<p>You know this idea. It is the full truck of S20. The tour is a cost that is nearly fixed, and more orders share it. So what do you expect for the curve, and how many orders should be on the cart?</p>
<div data-fig="batch"></div>
<p>With four orders at once, the way per order falls from 162 to 69 m. (These are the last 400 orders, with the best places and the shortest way.) And if you choose the orders cleverly, it falls to 58.</p>
<p>What does "cleverly" mean? As with the sofas and tiles, some orders fit together and others do not. Two orders fit if they need the same aisles. So take 40 waiting orders, and begin with the largest one. Then add the order that makes the tour only a little longer, compared with what it would cost alone, and go on until the cart is full. This is a greedy rule (S13). It is not the best possible, but it is easy to program, and it saves 17% of the way against "in the order of arrival".</p>
<p>Now look back. All levers together bring the way from ${fmt(meanWay('chance', 's'))} m at the beginning to 58, and that is one quarter. Nobody has run, and nobody has bought anything except carts.</p>
<div data-ask="8"></div>
<div data-run="2"></div>` },
  { id: 'zones', lens: 'sc', title: 'Or stay where you are', html: R`
<p>Batching lets one person walk for several orders. There is an opposite idea. Each person stays in a few aisles and picks only there, for all orders. This is a [[zone::A part of the hall in which one person picks. The order is put together from several zones]]. The long ways disappear, because nobody ever crosses the hall. But now the order is in pieces, and somebody must put it together. This can be done in two ways, and each has its own weakness.</p>
<p>The box can go from zone to zone on a belt, <b>one after the other</b>. Then nothing must be sorted, but a box needs time until it has passed all zones, and the slowest zone decides the speed of all (S13). Or every zone picks its part <b>at the same time</b>, and somebody puts the parts together at the end. This is fast. But the last part decides when the order is complete, and the sorting is additional work.</p>
<p>Zones help if the hall is large and has many orders. They also have a problem that you know from S17: today zone A is full, and zone C is waiting. With fixed zones you have several small teams in place of one large one, so you have lost the pooling. Work must be shared out every day, not once a year. Some companies let people pass their box to the next person whenever he comes back for new work. Then nobody has a fixed border. The zones move by themselves, and the fast ones do more.</p>
<div data-ask="9"></div>` },
  { id: 'waitfor', lens: 'math', title: 'The price of waiting for others', html: R`
<p>More orders on the cart mean less way, so why not take 20? The curve still falls at eight. If you see only this curve, you will always want one more order. So ask what grows on the other side. There are three things.</p>
<p>The first is <b>sorting</b>. Each product must go into the right box, and this costs perhaps 2 seconds per line, as soon as there are two orders. The second is <b>waiting</b>. If 20 orders arrive per hour, the first of four must wait for three others, and that takes $\frac{3}{20}$ of an hour, 9 minutes. The last one does not wait at all, so on average, an order waits $\frac{k - 1}{2\lambda}$. The third is <b>mistakes</b>. With eight boxes in front of you, the ninth hour of the day becomes dangerous. This one is in no table, so remember it when you read the next one.</p>
${tab(['Orders on the cart', 'Meters per order', 'Walking, seconds', 'Sorting', 'Together', 'Mean waiting at 20 orders an hour'], TOUR_.map(([k, , m]) => [k, fmt(m), fmt(m / 1.2), k > 1 ? '30' : '0', fmt(m / 1.2 + (k > 1 ? 30 : 0)), fmt((k - 1) / 40 * 60, 1) + ' min']))}
<p>From one to four you save 57 seconds per order. From four to eight only 20 more, and the waiting doubles. This is the shape of all these problems: the gain becomes smaller with each step, and the cost does not. Most halls stop at four to six, and the reason is often the size of the cart.</p>
<p>And there is a clock at the gate. The parcel truck leaves at 18:00. So many warehouses work in [[waves::Groups of orders that are released together, so that they are finished just before their truck leaves]]: all orders for the 18:00 truck are released at 16:00. This gives many orders to choose from, so they fit together well. It also gives a rush at 17:30 and a quiet hour after it. You know such rushes from S9. They are not made by the customers but by the plan. Some companies have given up waves for this reason and release each order when somebody is free.</p>
<div data-ask="10"></div>` },
  { id: 'drill4', lens: 'math', title: 'Practice: carts and zones', html: '<div data-drills="14-17"></div>' },
  /* ================= Part 5 ================= */
  { id: 'front', lens: 'sc', title: 'A shop inside the warehouse', html: R`
<p>Let us go back to the first lever with a new difficulty. Until now each product had one place. But large halls have pallets up to 10 m high. Nobody wants to pick single pens there. So they build a small zone in front, on the ground, with a little of each product: the [[forward pick area::A small, compact zone near the desk with a little of every fast product. It is refilled from the large storage behind it]]. Behind it lies the large rest. The pickers walk only through the small zone. At night somebody refills it.</p>
<p>It is a shop inside the warehouse, and it has the problem of every shop. The smaller it is, the shorter the ways. But a small zone is empty after two hours, and each refill costs a trip with a forklift. So its space, say 100 m³, is the most expensive space in the building. How much of it does each product get?</p>
<p>Ask people, and you hear two answers. "The same for all, that is fair." Or: "Enough for one week for each, that is sensible," so a product that sells ten times as much gets ten times the space. The two groups will argue for a long time, because their rules are really very different. Which one is better? Write down your answer before you go on.</p>
<div data-ask="11"></div>` },
  { id: 'root', lens: 'math', title: 'The square root again', html: R`
<p>Write down what we want, which is few refills. Product $i$ needs $f_i$ m³ a year, and it gets the space $v_i$. So it must be refilled $f_i / v_i$ times a year. For all products together:</p>
$$\min \sum_i \frac{f_i}{v_i} \qquad\text{with}\qquad \sum_i v_i = V$$
<p>What does a bit more space for product $i$ save? The derivative (T7) says $\frac{f_i}{v_i^2}$. Now use the argument of S16. If this number is larger for product 1 than for product 2, move some space from 2 to 1, and you win. So in the best plan it is the same for all:</p>
$$\frac{f_i}{v_i^2} = \text{the same for all} \quad\Rightarrow\quad \boxed{\,v_i = V\,\frac{\sqrt{f_i}}{\sum_j \sqrt{f_j}}\,}$$
<p>The space grows with the <b>square root</b> of the flow. A product that sells 100 times as much gets 10 times the space. Hackman and Rosenblatt found this rule in 1990. {{hkm}}</p>
<p>Why the root, and not something simpler? Two forces pull. Space for a fast product saves many refills, so it should get more. But each additional m³ saves less than the one before: from 1 to 2 m³ the refills fall by half, from 10 to 11 only by a tenth. So it should not get everything. The root is the point at which these two forces are in balance. You saw the same in the EOQ (S5), where a cost that falls like $1/Q$ also met a limit.</p>
<p>Now find the two popular rules in the figure, and compare their numbers of refills:</p>
<div data-fig="root"></div>
<p>"The same for all" and "one week for each" need exactly the same number of refills! It is not an accident of the example. With $F = \sum f_i$ and $n$ products: the same space $V/n$ for all gives $\sum \frac{f_i}{V/n} = \frac{nF}{V}$. And the same time for all, $v_i = V f_i / F$, gives $\frac{F}{V}$ for each product, together $\frac{nF}{V}$. Two people can fight for years about which rule is better. Both are equally bad. The first one gives the fast product too little, the second one gives it too much, and the truth lies between them, at the root. When two sensible people cannot agree, ask whether both of them are answering the wrong question.</p>
<div data-ask="12"></div>
<div data-run="3"></div>` },
  { id: 'drill5', lens: 'math', title: 'Practice: the front zone', html: '<div data-drills="18-20"></div>' },
  /* ================= Part 6 ================= */
  { id: 'crane', lens: 'math', title: 'A crane that moves in two directions', html: R`
<p>The fourth lever is the machine. If nobody has to walk, the hall may look quite different. It can be 40 m high, without people and without light. Between two walls of pallets runs a crane. How long does one trip take? The planner needs this number before the hall is built, because it decides how many cranes he must buy.</p>
<p>The crane drives and lifts <b>at the same time</b>. So a trip needs the longer one of the two times, not the sum. Choose the unit of time so that the crane needs 1 for the full length. For the full height it needs $b \le 1$. A pallet lies at a random place: the driving time is $x$, random between 0 and 1, the lifting time $y$, random between 0 and $b$. How long is $\max(x, y)$ on average?</p>
<p>A maximum is unpleasant, but the question "is it at most $t$?" is easy, because then <b>both</b> times are at most $t$, and the two chances are multiplied (T4). For $t \le b$ this gives $t \cdot \frac{t}{b}$. For $t$ between $b$ and 1 it is $t$, because the lifting is finished in any case. The mean is the area above this curve (T9):</p>
$$E = \int_0^1 (1 - P(t))\,dt = 1 - \frac{b^2}{3} - \frac{1 - b^2}{2} = \frac12 + \frac{b^2}{6}$$
<p>There and back:</p>
$$\boxed{\,T_1 = 1 + \frac{b^2}{3}\,}$$
<p>Test both ends. With $b = 0$ the lifting takes no time, and the crane drives half the length on average, there and back, so the time is 1, which is correct. With $b = 1$, both movements are equally slow, and the trip needs $\frac43$. This is a third more, although each movement alone still has the mean $\frac12$. The reason is that the slower one of the two always decides, as in S17.</p>
<div data-fig="crane"></div>
<p>Look at the picture of a double trip. If the crane brings a pallet in and takes another one out on the same trip, the way is longer, but it does two jobs. Bozer and White derived in 1984: $T_2 = \frac43 + \frac{b^2}{2} - \frac{b^3}{30}$. {{baw}} For $b = 1$ this is 1.8, and two single trips need 2.67. So 33% are saved, only by the order of the jobs. It is the empty way back of S20, now inside a building. The machine is new, and its largest waste is an old one.</p>
<div data-ask="13"></div>
<div data-run="4"></div>` },
  { id: 'robots', lens: 'tech', title: 'If the shelf comes to you', html: R`
<p>The crane replaced the forklift. In 2006 a company named Kiva had a more radical idea. Until now a person walked to the shelf. Why does the shelf not walk to the person? Small flat robots drive under a shelf, lift it and carry it to a person, who stands still. He takes one thing, the shelf goes away, the next one is already waiting. Its founders reported that people pick two times as much or more, and that a large hall may need 500 robots. {{wur}} Amazon bought the company in 2012, and today such robots work all over the world.</p>
<p>What changes in our formula? The $m$ becomes 0 for the person, and we arrive at the floor of Part 1. The meters have not disappeared, because the robots walk them. And now many new questions seem to appear. Take them one by one, and you will see that you know all of them.</p>
<p>How many robots do you need? If they drive 300 times an hour for 4 minutes, Little says that 20 are on their way. Where does a shelf go back to? It does not go to its old place. A popular shelf comes back near the desk, so the hall sorts itself, every hour, by the rule of Part 2. Which products should share a shelf? They should be those that are ordered together, because then one trip serves two lines, as with the cart in Part 4. And what if two robots meet? They need a traffic system, and too many of them make the hall slower (S17).</p>
<p>So the machines are new, but each question about them is an old one. This should give you some calm when the next machine arrives, which you do not know yet.</p>
<div data-ask="14"></div>` },
  { id: 'payback', lens: 'sc', title: 'The same robot, two countries', html: R`
<p>Should your hall buy robots? Do not ask if they are modern. Calculate. A line takes 26 seconds by hand (12 m of way) and 10 seconds with robots. A system costs 30 billion VND, about 1.2 million euros, and lives for five years with 300 working days. It is a fixed cost, so the question has the usual form: from how many lines a day on does it pay?</p>
${tab(['', 'Vietnam', 'Germany'], [['An hour of work', '60 thousand VND', '24 euros'], ['16 seconds saved per line', '0.27 thousand VND', '0.107 euros'], ['The system per day', '20 million VND', '800 euros'], ['<b>It pays from</b>', '<b>75,000 lines a day</b>', '<b>7,500 lines a day</b>']])}
<div data-fig="robot"></div>
<p>The same machine, the same work, and a factor of 10 between the two answers. It comes only from the price of an hour. The robot sells hours, and in one country they are worth ten times as much as in the other. This is why you see so many robots in Europe and Japan, and why a good storage plan and a cart are often the better investment in Vietnam. Until the wages rise, or until people cannot be found. Move the price of an hour in the figure, and you see at which wage the answer changes for your hall.</p>
<p>There are three mistakes that this calculation does not show, and all three are common. The first is to <b>automate before you improve</b>. If the way by hand is 58 m per order and not 162, the robot saves much less. Whoever automates a bad process pays for it twice. The second is to forget that <b>the fixed part does not sleep</b>. If your volume falls by half, people can do other work. The robots cost the same. They are the truck of S20, with wheels inside the building. And the third is to buy <b>for the peak</b>. Let robots do what comes every day, and people the days before Christmas. This is the base and the surge of S20.</p>
<div data-ask="15"></div>
<div data-run="5"></div>` },
  { id: 'drill6', lens: 'math', title: 'Practice: cranes and robots', html: '<div data-drills="21-25"></div>' },
  /* ================= Part 7 ================= */
  { id: 'errors', lens: 'math', title: 'One mistake in 300', html: R`
<p>We have made the picker fast, but is he also right? He takes the wrong thing once in 300 lines. That sounds excellent. But the customer does not receive a line. He receives an order, and an order has 14.8 lines. The chance that it is completely right is</p>
$$\left(1 - \frac{1}{300}\right)^{14.8} = 95.2\%$$
<p>One customer in 21 opens a box with a mistake. (It is the rule of S2 and S12: many good parts make a mediocre whole.) And a mistake is expensive: a call, a return (S16), a second parcel, a customer who does not come back. If this costs 15 euros, each <b>line</b> carries 5 cents for mistakes. In Germany that is about a third of what the picking itself costs.</p>
<p>Why not check every order a second time? Calculate it. A second look costs time for <b>all</b> 300 lines and finds one mistake. If checking a line takes 3 seconds, this is 15 minutes of work for each mistake found. In Germany that is 6 euros, less than the 15 euros of a mistake, so it pays. In Vietnam it costs 15 thousand VND, and the answer depends on what a disappointed customer costs you there.</p>
<p>But a check only finds a mistake. It is better if it does not happen, and for this you must know why it happens. Usually the reason is not the person. Black pens, 0.5 mm, lie next to black pens, 0.7 mm: this is a trap that you have built yourself. So the cheapest help is a better place, with similar products far from each other. Next, make each place easy to read, with large numbers, and let people read the last two digits aloud, or scan them. More expensive, but very safe, is to weigh the finished box, because the computer knows what it should weigh.</p>
<p>And before you buy anything, count the mistakes per <b>place</b> and not per person. You will probably find a few places that make a large part of the mistakes. Then you know where the first ideas are needed, and nobody feels accused.</p>
<div data-ask="16"></div>` },
  { id: 'body', lens: 'sc', title: 'A shelf has a good height', html: R`
<p>All formulas of this lesson treat a place as a distance. For a person, it is also a <b>height</b>. What lies between knee and shoulder can be taken in one movement. For the lowest shelf you must bend down, for the highest one you need a step. It costs seconds, and after 1,000 times a day it costs a back. Our model has forgotten this, and the worker feels it every evening.</p>
<p>Can we bring it into the model? Easily. A good height is a scarce place, just like a place near the desk. So give it to the products with the most picks per place, heavy things to the middle, light and slow ones to the top. This is the rule of Part 2, only in the third dimension. And put the heaviest products at the beginning of the tour, so that they are at the bottom of the box.</p>
<p>But there are things that you cannot bring in, because you do not know them. The people who walk there know which door is blocked at 10 o'clock and which shelf shakes. No data set has this. So talk to them, and do it before you show them a plan. The best project in many halls begins with a day on which the planner picks orders himself, 15 km, with a cart.</p>
<div data-ask="17"></div>` },
  { id: 'report', lens: 'sc', title: 'A plan for the hall', html: R`
<p>You have pulled four levers, and you know what each of them brings and costs. Now three people need an answer.</p>
<p>The manager of the gift shop has read your results and wants a plan: what first, what second, and what it brings. Today everything lies anywhere, one order per tour, S-shape. The order of your steps should follow from the order of their prices.</p>
<div data-essay="0"></div>
<p>A salesman has visited the owner of a warehouse near Hanoi, with 9,000 lines a day. He says that robots pay for themselves in about four years. In Germany, this was true for a customer with the same volume. He has not lied.</p>
<div data-essay="1"></div>
<p>One of the oldest workers does not want the new places. "For 12 years I have known where everything is. Now I must search again." He is right about the first weeks, and his knowledge is worth something.</p>
<div data-essay="2"></div>` },
  { id: 'drill7', lens: 'sc', title: 'Practice: mistakes and plans', html: '<div data-drills="26-31"></div>' }],
  mine: [[R`Explain it`, R`Explain to somebody at home why the bestseller does not automatically belong next to the door. Use a kitchen cupboard, and the words "trips per place".`], [R`Use it`, R`Look at your desk or your kitchen. Which three things do you take most often, how much space do they need, and are they in the first row? Move one, and count your steps for a day.`], [R`Doubt it`, R`A salesman shows that a robot system paid for itself in four years at a customer in Germany. Which two numbers must you change before the calculation is true for you, and which improvement would you make first?`]],
  asks: [
    { q: 'A picker needs 40 s per line: 20 s walking, 12 s picking, 8 s other work. What do you improve first?', opts: [['The walking', 'It is the largest part, and nobody pays for it.'], ['The picking, because it is his real job', 'This is the only part that the customer needs.'], ['All three by 10%', 'It costs three projects and brings 10%.']] },
    { q: 'The way per line falls from 12 m to 6 m. The time per line was 26 s. How long is it now?', opts: [['21 s', '6 m less are 5 s less.'], ['13 s', 'Only the walking is halved, and not the picking.'], ['20 s', 'Meters are not seconds: 1.2 m per second.']] },
    { q: 'For which hall is shared storage the least useful?', opts: [['For a hall in which all products arrive on the same day', 'Then all saws are full at the same moment, and nothing is balanced.'], ['For a hall with 5,000 products', 'The more products, the better the balance.'], ['For a hall with a good computer system', 'Without one it does not work at all.']] },
    { q: 'Product A: 60 trips a day, 20 places. Product B: 12 trips, 2 places. Who gets the better places?', opts: [['B: 6 trips per place against 3', 'B needs only two of the good places.'], ['A, because it is picked five times as often', 'But it needs ten times the space.'], ['Both the same', 'As long as two neighbors differ, exchange them.']] },
    { q: 'Your orders have only one line each. Which plan is better now?', opts: [['Popular products near the desk', 'With one line, the tour goes to one place and back. Then only its distance counts.'], ['Popular products aisle by aisle', 'This helped because long orders enter many aisles.'], ['It does not matter', 'For single trips the proof of the last section holds exactly.']] },
    { q: 'An aisle is 31 m long. You need something at 4 m and at 27 m. What do you do in this aisle if you walk around the outside?', opts: [['Come from the front to 4 m, and later from the back to 27 m', '$2 \\cdot 4 + 2 \\cdot 4 = 16$ m, and the gap of 23 m is left out.'], ['Walk through it', '31 m. It is often still good, because you must change the side anyway.'], ['Go in from the front to 27 m and back', '54 m']] },
    { q: 'Why is it enough to remember seven patterns and not the whole way?', opts: [['The rest of the hall only sees how the ways end at the border', 'What happened in the first aisles cannot be changed any more, and it does not disturb the next ones.'], ['Because there are only seven aisles', 'The number of patterns is the same for 50 aisles.'], ['Because the other ways are forbidden', 'They are allowed, but they are longer.']] },
    { q: 'The pickers follow a printed list. Which rule do you choose?', opts: [['Largest gap, or the S-shape', 'One sentence is enough, and nobody gets lost.'], ['The shortest way', 'Good for a screen, confusing on paper.'], ['Everybody as he likes', 'Then you will never know what a better plan brings.']] },
    { q: 'Why does the way per order fall if two orders are picked together?', opts: [['Many aisles are needed by both, and they are entered only once', 'The way to the desk and back is also shared.'], ['The picker walks faster', 'He walks more slowly, the cart is heavier.'], ['The second order is always smaller', 'It can be larger.']] },
    { q: 'In a hall with zones that work one after the other, zone 2 always has a pile of boxes in front of it. What do you do?', opts: [['Give zone 2 fewer products, or a second person', 'It is the bottleneck, and it decides the speed of all.'], ['Let zone 1 work faster', 'Then the pile grows.'], ['Build a longer belt between them', 'It hides the pile.']] },
    { q: '12 orders arrive per hour, and you wait for a cart with 4 orders. How long does the first order wait?', opts: [['15 minutes', 'Three more orders, every 5 minutes one.'], ['20 minutes', 'It does not wait for itself.'], ['7.5 minutes', 'This is the average of all four.']] },
    { q: 'Give each product space for one week. What happens to a pen that sells 50 times as much as another one?', opts: [['It gets 50 times the space, and both are refilled once a week', 'Fair in time, but not the best.'], ['It is refilled more often', 'Both are refilled every week.'], ['It gets the same space', 'That was the other rule.']] },
    { q: 'Product A flows 9 times as fast as product B. With the square root rule, how often is A refilled compared with B?', opts: [['3 times as often', '9 times the flow, 3 times the space.'], ['9 times as often', 'This would be the rule "the same space for all".'], ['Just as often', 'This would be the rule "one week for each".']] },
    { q: 'Crane: driving to the pallet takes 40 s, lifting 25 s. How long does the way there take?', opts: [['40 s', 'Both happen at the same time. The longer one decides.'], ['65 s', 'Only if it could not do both at once.'], ['32.5 s', 'It cannot arrive before the driving is finished.']] },
    { q: 'What decides how many robots you need?', opts: [['How many trips per hour, and how long a trip lasts', 'Little’s law.'], ['How many products are in the hall', 'This decides the number of shelves.'], ['How many people work there', 'They only set the rhythm.']] },
    { q: 'A hall with 9,000 lines a day in Vietnam buys the system for 30 billion. What happens?', opts: [['It saves 2.4 million a day and costs 20 million', 'It pays only from 75,000 lines on.'], ['It pays, because it paid in Germany', 'There an hour costs ten times as much.'], ['It breaks even after ten years', 'The savings never reach even the yearly part of the price.']] },
    { q: 'Mistakes: 1 in 200 lines. Which orders suffer most?', opts: [['The large ones', 'With 50 lines, more than one in five has a mistake.'], ['The small ones', 'With one line, only one in 200.'], ['All in the same way', 'Per line yes, per order no.']] },
    { q: 'Where do you put a box of 14 kg that is picked twice a day?', opts: [['In the middle height, although it is slow', 'For heavy things the back decides, not the seconds.'], ['On the top, because it is slow', 'Fourteen kilos above the head, twice a day.'], ['On the floor, because it is heavy', 'Then somebody lifts it from the floor every time.']] }],
  essays: [
    { q: 'Write the plan for the manager of the gift shop (110 to 170 words). Three steps in a sensible order, with numbers from this lesson, and what each one costs him.', min: 45, answer: R`<p>Today an order needs about 225 m of way. We can bring this below 60 m in three steps.</p><p><b>First, this month: new places.</b> The 60 products that are ordered most often move into the first aisle, the next 60 into the second one, and so on. This costs two weekends and brings the way to about 205 m. It also makes the next steps better.</p><p><b>Second: four orders on one cart.</b> We need carts with four boxes and a list that joins four orders. This is the largest step. The way falls to about 70 m per order, and to 58 if the computer chooses which orders fit together. Each order waits some minutes longer.</p><p><b>Third: a better way.</b> With screens on the carts, the computer leads people through the hall. This saves the last 15%. It costs the most, so it comes last.</p><p>I would not think about robots before the second step is done. Please give me one day with your people. They will know what I have forgotten.</p>`, points: ['You began with a number that he can check today.', 'You put cheap and fast steps first.', 'You named a cost for each step.', 'You asked the people who work there.'] },
    { q: 'Write to the owner near Hanoi in 80 to 130 words. 9,000 lines a day, 60,000 VND per hour. The robots cost 30 billion VND and save 16 seconds per line. In Germany it paid after four years. Why is it different here, and what do you suggest?', min: 30, answer: R`<p>The salesman is not lying. In Germany it was true. But there, an hour of work costs ten times as much as here, and the robots save only hours.</p><p>Let us calculate with your numbers. 9,000 lines a day times 16 seconds are 40 hours. At 60,000 VND, that is 2.4 million a day, or about 720 million a year. The system costs 30 billion. It would need more than 40 years.</p><p>The same 16 seconds can be found for much less money. Put the fast products together, pick four orders in one tour, and buy good carts and scanners. Ask me again about robots if you have 50,000 lines a day, or if you cannot find people any more.</p>`, points: ['You did not attack the salesman.', 'You made the difference clear: the price of an hour.', 'You calculated with his own numbers.', 'You offered something that he can do now, and said when the answer would change.'] },
    { q: 'Answer the worker in 60 to 110 words. He has been there for 12 years, and he is right that he will be slower for some weeks.', min: 25, answer: R`<p>You are right. For some weeks, you will search more than today, and I will not count your speed in this time. Nobody knows this hall as well as you do.</p><p>But look at your way. Today you walk about 225 m for one order, and most of it is empty. With the new places and the carts it will be less than 100. That is some kilometers less every day, and your knees will notice it.</p><p>I need your help. Which products should not lie side by side? Which ones are too heavy for the top? Please go through the plan with me on Thursday before we print a single label.</p>`, points: ['You agreed with what is true.', 'You protected him while he learns.', 'You showed what he wins, in his own work and not in money.', 'You asked for his knowledge before the decision.'] }],
  runs: [
    { task: 'Sort the four products by trips per place, and calculate the meters per day. <code>walk</code> puts the products into the row in the given order.', start: R`products = {"water": (90, 30), "paper": (40, 10), "batteries": (20, 2), "lamps": (12, 6)}      # trips a day, places

def walk(order):
    """places 1, 2, 3, ... are 1, 2, 3, ... m away. Each trip goes to a random place of the product and back"""
    first, meters = 1, 0
    for p in order:
        trips, places = products[p]
        mean =                                        # mean distance of the places first ... first + places - 1
        meters += trips * 2 * mean
        first += places
    return meters

popular = sorted(products, key=lambda p: -products[p][0])
index   = sorted(products, key=                                 )
print("most trips first     ", popular, walk(popular))
print("most trips per place ", index, walk(index))

from itertools import permutations
print("best of all 24 orders", min(walk(o) for o in permutations(products)))`, check: R`
assert walk(["water", "paper", "batteries", "lamps"]) == 8382, f"{walk(['water', 'paper', 'batteries', 'lamps'])}. The mean of first and last place: first + (places - 1) / 2."
assert index[0] == "batteries" and walk(index) == 6702, "Sort by trips / places, the largest first (with a minus)."`, hint: '<code>first + (places - 1) / 2</code> and <code>lambda p: -products[p][0] / products[p][1]</code>.', answer: R`products = {"water": (90, 30), "paper": (40, 10), "batteries": (20, 2), "lamps": (12, 6)}      # trips a day, places

def walk(order):
    """places 1, 2, 3, ... are 1, 2, 3, ... m away. Each trip goes to a random place of the product and back"""
    first, meters = 1, 0
    for p in order:
        trips, places = products[p]
        mean = first + (places - 1) / 2               # mean distance of the places first ... first + places - 1
        meters += trips * 2 * mean
        first += places
    return meters

popular = sorted(products, key=lambda p: -products[p][0])
index   = sorted(products, key=lambda p: -products[p][0] / products[p][1])
print("most trips first     ", popular, walk(popular))
print("most trips per place ", index, walk(index))

from itertools import permutations
print("best of all 24 orders", min(walk(o) for o in permutations(products)))`, done: 'The rule finds the best of all 24 orders without trying them. With 480 products there would be more orders than atoms in the universe, and the rule would still need one sort.' },
    { files: 1, wait: 40, task: 'All real orders. <code>hall.py</code> has the four ways. Build the third storage plan: aisle by aisle, and in each aisle from the front to the back. Product 0 is the most popular one.', start: R`import pandas as pd, random
from hall import there_and_back, s_shape, largest_gap, shortest

orders = pd.read_csv("picks.csv").groupby("order")["product"].apply(list)
print(len(orders), "orders,", orders.map(len).sum(), "lines")

places = [(a, y) for a in range(8) for y in range(1, 31) for side in (0, 1)]     # (aisle, meter), 480 places
anywhere = places[:]
random.Random(7).shuffle(anywhere)
near  = sorted(places, key=lambda p: 4 * p[0] + p[1])                           # distance from the desk
aisle = sorted(places, key=                          )                          # aisle by aisle

for name, plan in {"anywhere": anywhere, "near the desk": near, "aisle by aisle": aisle}.items():
    tours = [[plan[p] for p in o] for o in orders]
    print(f"{name:15}", *(f"{way.__name__} {sum(map(way, tours)) / len(tours):5.0f}" for way in (there_and_back, s_shape, largest_gap, shortest)))`, check: R`
assert aisle[0][0] == 0 and aisle[59][0] == 0 and aisle[60][0] == 1 and aisle[0][1] == 1, "Sort by the aisle first, then by the meter."
v = sum(shortest([aisle[p] for p in o]) for o in orders) / len(orders)
assert abs(v - ${plain(171.3, 1)}) < .2, v`, hint: '<code>lambda p: (p[0], p[1])</code>. Python compares the aisle first, and the meter only if the aisles are equal.', answer: R`import pandas as pd, random
from hall import there_and_back, s_shape, largest_gap, shortest

orders = pd.read_csv("picks.csv").groupby("order")["product"].apply(list)
print(len(orders), "orders,", orders.map(len).sum(), "lines")

places = [(a, y) for a in range(8) for y in range(1, 31) for side in (0, 1)]     # (aisle, meter), 480 places
anywhere = places[:]
random.Random(7).shuffle(anywhere)
near  = sorted(places, key=lambda p: 4 * p[0] + p[1])                           # distance from the desk
aisle = sorted(places, key=lambda p: (p[0], p[1]))                              # aisle by aisle

for name, plan in {"anywhere": anywhere, "near the desk": near, "aisle by aisle": aisle}.items():
    tours = [[plan[p] for p in o] for o in orders]
    print(f"{name:15}", *(f"{way.__name__} {sum(map(way, tours)) / len(tours):5.0f}" for way in (there_and_back, s_shape, largest_gap, shortest)))`, done: 'Now take only the small orders: <code>orders = orders[orders.map(len) &lt;= 3]</code>. Then "near the desk" wins. So the right plan depends on the shape of your orders, and this shape is in your data, not in a book.' },
    { files: 1, wait: 60, task: 'Clever carts. Take 200 waiting orders. A cart begins with the largest one. Then add the order whose <b>additional</b> way is smallest compared with its own way alone.', start: R`import pandas as pd
from hall import shortest

orders = pd.read_csv("picks.csv").groupby("order")["product"].apply(list).tolist()[-200:]
places = sorted(((a, y) for a in range(8) for y in range(1, 31) for side in (0, 1)))
way = lambda cart: shortest([places[p] for o in cart for p in o])
alone = {id(o): way([o]) for o in orders}

def arrival(k):
    return [orders[i:i + k] for i in range(0, len(orders), k)]

def clever(k, window=40):
    carts = []
    for i in range(0, len(orders), window):
        waiting = sorted(orders[i:i + window], key=len, reverse=True)
        while waiting:
            cart = [waiting.pop(0)]
            while len(cart) < k and waiting:
                now = way(cart)
                extra = [                                              for o in waiting]
                cart.append(waiting.pop(extra.index(min(extra))))
            carts.append(cart)
    return carts

for k in (1, 2, 4):
    a, b = (sum(map(way, c)) / len(orders) for c in (arrival(k), clever(k)))
    print(f"{k} on the cart: {a:5.1f} m per order as they come, {b:5.1f} clever")`, check: R`
c = clever(4)
assert sum(map(len, c)) == len(orders)
a, b = (sum(map(way, c)) / len(orders) for c in (arrival(4), clever(4)))
assert b < a * .88, f"{a:.1f} and {b:.1f}. Way of the cart with o, minus the way now, minus the way of o alone."`, hint: '<code>way(cart + [o]) - now - alone[id(o)]</code>', answer: R`import pandas as pd
from hall import shortest

orders = pd.read_csv("picks.csv").groupby("order")["product"].apply(list).tolist()[-200:]
places = sorted(((a, y) for a in range(8) for y in range(1, 31) for side in (0, 1)))
way = lambda cart: shortest([places[p] for o in cart for p in o])
alone = {id(o): way([o]) for o in orders}

def arrival(k):
    return [orders[i:i + k] for i in range(0, len(orders), k)]

def clever(k, window=40):
    carts = []
    for i in range(0, len(orders), window):
        waiting = sorted(orders[i:i + window], key=len, reverse=True)
        while waiting:
            cart = [waiting.pop(0)]
            while len(cart) < k and waiting:
                now = way(cart)
                extra = [way(cart + [o]) - now - alone[id(o)] for o in waiting]
                cart.append(waiting.pop(extra.index(min(extra))))
            carts.append(cart)
    return carts

for k in (1, 2, 4):
    a, b = (sum(map(way, c)) / len(orders) for c in (arrival(k), clever(k)))
    print(f"{k} on the cart: {a:5.1f} m per order as they come, {b:5.1f} clever")`, done: 'Try <code>window = 10</code> and <code>window = 100</code>. The more orders are waiting, the better they fit together. So a little patience in front of the hall saves steps inside. In R7 you will meet the same idea of "saving by joining" with trucks.' },
    { task: 'The front zone. 100 m³ for the products of the real shop (here with the flows of the ten classes). Compare three rules: the same space, the same time, the square root.', start: R`import numpy as np

flow = np.array([4000, 2200, 1300, 800, 500, 320, 200, 130, 80, 40.0])        # m3 a year
V = 100

refills = lambda v: (flow / v).sum()                                          # trips with the forklift per year

same_space = np.full(10, V / 10)
same_time  = V * flow / flow.sum()
root       =

for name, v in {"same space": same_space, "same time": same_time, "square root": root}.items():
    print(f"{name:12} {refills(v):6.0f} refills   space {v.round(1)}")
print("one m3 more saves", (flow / root ** 2).round(2))`, check: R`
assert abs(root.sum() - 100) < 1e-9, f"The spaces must add up to 100, yours are {root.sum():.1f}."
assert abs(refills(root) - np.sqrt(flow).sum() ** 2 / V) < 1e-6
assert abs(refills(same_space) - refills(same_time)) < 1e-6`, hint: '<code>V * np.sqrt(flow) / np.sqrt(flow).sum()</code>', answer: R`import numpy as np

flow = np.array([4000, 2200, 1300, 800, 500, 320, 200, 130, 80, 40.0])        # m3 a year
V = 100

refills = lambda v: (flow / v).sum()                                          # trips with the forklift per year

same_space = np.full(10, V / 10)
same_time  = V * flow / flow.sum()
root       = V * np.sqrt(flow) / np.sqrt(flow).sum()

for name, v in {"same space": same_space, "same time": same_time, "square root": root}.items():
    print(f"{name:12} {refills(v):6.0f} refills   space {v.round(1)}")
print("one m3 more saves", (flow / root ** 2).round(2))`, done: 'Two rules with the same bad number, and one that needs a quarter less. The last line is the proof: one more m³ saves the same for each product. As soon as these numbers differ, somebody has space that another one needs more.' },
    { task: 'Test the crane formulas with a million random pallets. The time of a trip is the longer one of driving and lifting.', start: R`import numpy as np
r = np.random.default_rng(1)

def crane(b, n=1000000):
    x1, x2 = r.random(n), r.random(n)                    # driving: place of the pallet that goes in, and of the one that goes out
    y1, y2 = b * r.random(n), b * r.random(n)            # lifting
    single = 2 * np.maximum(x1, y1)
    double =                                             # to the first place, on to the second one, and home
    return single.mean(), double.mean()

for b in (0.25, 0.5, 0.75, 1):
    s, d = crane(b)
    print(f"b = {b:4}:  single {s:.3f} (formula {1 + b * b / 3:.3f})   double {d:.3f} (formula {4 / 3 + b * b / 2 - b ** 3 / 30:.3f})   saved {1 - d / (2 * s):.0%}")`, check: R`
s, d = crane(1.0, 400000)
assert abs(s - 4 / 3) < .01 and abs(d - 1.8) < .01, f"{d:.3f}. Three trips: max(x1, y1), then max(|x1 - x2|, |y1 - y2|), then max(x2, y2)."`, hint: '<code>np.maximum(x1, y1) + np.maximum(abs(x1 - x2), abs(y1 - y2)) + np.maximum(x2, y2)</code>', answer: R`import numpy as np
r = np.random.default_rng(1)

def crane(b, n=1000000):
    x1, x2 = r.random(n), r.random(n)                    # driving: place of the pallet that goes in, and of the one that goes out
    y1, y2 = b * r.random(n), b * r.random(n)            # lifting
    single = 2 * np.maximum(x1, y1)
    double = np.maximum(x1, y1) + np.maximum(abs(x1 - x2), abs(y1 - y2)) + np.maximum(x2, y2)
    return single.mean(), double.mean()

for b in (0.25, 0.5, 0.75, 1):
    s, d = crane(b)
    print(f"b = {b:4}:  single {s:.3f} (formula {1 + b * b / 3:.3f})   double {d:.3f} (formula {4 / 3 + b * b / 2 - b ** 3 / 30:.3f})   saved {1 - d / (2 * s):.0%}")`, done: 'The formulas are exact, and about a third is saved in all shapes. A crane that always finds a second job on its way back does the work of one and a half cranes. A crane costs as much as a house, so this is a good sentence for a meeting.' },
    { task: 'Robots or people? Write the cost per day of each way, and find the number of lines at which both are equal. Then test how the answer moves.', start: R`def by_hand(lines, wage, seconds=26):
    """cost per day. wage: per hour"""
    return

def with_robots(lines, wage, price, seconds=10, years=5, days=300):
    return

def border(wage, price):
    """lines per day at which both cost the same"""
    low, high = 0, 10 ** 7
    for _ in range(60):
        middle = (low + high) / 2
        if by_hand(middle, wage) < with_robots(middle, wage, price):
            low = middle
        else:
            high = middle
    return low

print("Vietnam (thousand VND):", round(border(60, 30_000_000)), "lines a day")
print("Germany (euros):       ", round(border(24, 1_200_000)))
for wage in (60, 120, 240, 480):
    print(f"   an hour for {wage} thousand VND: from {border(wage, 30_000_000):8,.0f} lines a day")`, check: R`
assert abs(by_hand(3600, 60) - 26 * 60) < 1e-6, "Hours = lines * seconds / 3600, times the wage."
assert abs(with_robots(0, 60, 30_000_000) - 20000) < 1e-6, "The price of the system, divided by years and days, plus the wage for the rest of the work."
assert abs(border(60, 30_000_000) - 75000) < 5 and abs(border(24, 1_200_000) - 7500) < 1`, hint: '<code>lines * seconds / 3600 * wage</code>, and with robots <code>price / years / days + lines * seconds / 3600 * wage</code>.', answer: R`def by_hand(lines, wage, seconds=26):
    """cost per day. wage: per hour"""
    return lines * seconds / 3600 * wage

def with_robots(lines, wage, price, seconds=10, years=5, days=300):
    return price / years / days + lines * seconds / 3600 * wage

def border(wage, price):
    """lines per day at which both cost the same"""
    low, high = 0, 10 ** 7
    for _ in range(60):
        middle = (low + high) / 2
        if by_hand(middle, wage) < with_robots(middle, wage, price):
            low = middle
        else:
            high = middle
    return low

print("Vietnam (thousand VND):", round(border(60, 30_000_000)), "lines a day")
print("Germany (euros):       ", round(border(24, 1_200_000)))
for wage in (60, 120, 240, 480):
    print(f"   an hour for {wage} thousand VND: from {border(wage, 30_000_000):8,.0f} lines a day")`, done: 'Now give the people a better process first: <code>by_hand</code> with 20 seconds. The border jumps from 75,000 to 120,000. A good plan with paper and carts is the strongest competitor of a robot.' }],
  drills: [
    /* Part 1: 0-3 */
    { s: 'Lines per hour', make: r => { const m = r.int(4, 40), p = r.int(8, 16), o = r.int(2, 8), v = 3600 / (m / 1.2 + p + o); return { q: `A picker walks 1.2 m per second and has ${m} m of way per line. He needs ${p} s to take the product and ${o} s for other work. How many lines does he pick per hour?`, num: v, tol: .5, hint: 'First the seconds for one line.', steps: [`$${m} / 1.2 + ${p} + ${o} = ${fmt(m / 1.2 + p + o, 1)}$ s`, `$3600 / ${plain(m / 1.2 + p + o, 1)} = ${fmt(v)}$`] }; } },
    { s: 'How far does he walk?', make: r => { const h = r.int(5, 8), m = r.int(8, 30), l = r.int(8, 18) * 10; return { q: `A picker makes ${l} lines an hour, with ${m} m of way per line, for ${h} hours. How many km does he walk?`, num: h * m * l / 1000, tol: .02, hint: 'Lines of the day times meters.', steps: [`$${h} \\cdot ${l} = ${h * l}$ lines`, `$\\cdot ${m} = ${fmt(h * m * l).replace(/,/g, '{,}')}$ m = ${fmt(h * m * l / 1000, 1)} km`] }; } },
    { s: 'What does a shorter way bring?', make: r => { const m = r.int(12, 36), k = r.int(2, 6) * 10, a = m / 1.2 + 16, b = m * (1 - k / 100) / 1.2 + 16; return { q: `Seconds per line = way / 1.2 + 16. The way falls from ${m} m by ${k}%. How many percent more lines per hour are possible?`, num: 100 * (a / b - 1), tol: .2, hint: 'Lines per hour are 3600 divided by the seconds. Compare before and after.', steps: [`Before ${fmt(a, 1)} s, after ${fmt(b, 1)} s`, `$${plain(a, 1)} / ${plain(b, 1)} - 1 = ${fmt(100 * (a / b - 1), 1)}\\%$`] }; } },
    { s: 'How many people today?', make: r => { const l = r.int(20, 160) * 100, s = r.int(18, 45), h = r.int(6, 8); return { q: `${fmt(l)} lines must be picked. One line takes ${s} s. A person works ${h} hours at the shelves. How many people do you need (whole number)?`, num: Math.ceil(l * s / 3600 / h - 1e-9), tol: .01, hint: 'All hours, divided by the hours of one person, rounded up.', steps: [`$${l} \\cdot ${s} / 3600 = ${fmt(l * s / 3600, 1)}$ hours`, `$/ ${h} = ${fmt(l * s / 3600 / h, 2)}$, so ${Math.ceil(l * s / 3600 / h - 1e-9)}`] }; } },
    /* Part 2: 4-8 */
    { s: 'How many places with shared storage?', make: r => { const n = r.pick([48, 108, 192, 300, 432, 768, 1200]), z = r.pick([1.645, 2.33]); return { q: `${n} products, each needs one place when it is full. Their stocks fall evenly and are at random moments. (Mean ½, variance 1/12 for each.) How many places does shared storage need with $z = ${plain(z, z === 2.33 ? 2 : 3)}$?`, num: n / 2 + z * Math.sqrt(n / 12), tol: .5, hint: 'Mean n/2, standard deviation √(n/12).', steps: [`Mean ${n / 2}, standard deviation $\\sqrt{${n}/12} = ${fmt(Math.sqrt(n / 12), 2)}$`, `$${n / 2} + ${plain(z, 3)} \\cdot ${plain(Math.sqrt(n / 12), 2)} = ${fmt(n / 2 + z * Math.sqrt(n / 12), 1)}$`] }; } },
    { s: 'Who sits in front?', make: r => { let P; do P = Array.from({ length: 4 }, () => [r.int(4, 60), r.int(1, 15)]); while (new Set(P.map(p => p[0] / p[1])).size < 4); const o = P.map((_, i) => i).sort((a, b) => P[b][0] / P[b][1] - P[a][0] / P[a][1]), k = r.int(1, 3); return { q: `Four products (trips a day, places): ${P.map((p, i) => `${i + 1}: (${p.join(', ')})`).join('; ')}. Which product comes ${['first', 'second', 'third'][k - 1]} in the row from the desk?`, num: o[k - 1] + 1, tol: .01, hint: 'Trips per place, the largest first.', steps: [P.map((p, i) => `${i + 1}: ${fmt(p[0] / p[1], 2)}`).join(', '), `Order: ${o.map(i => i + 1).join(', ')}`] }; } },
    { s: 'Meters of a row', make: r => { const P = [[r.int(5, 60), r.int(1, 12)], [r.int(5, 60), r.int(1, 12)]], a = 1 + (P[0][1] - 1) / 2, b = P[0][1] + 1 + (P[1][1] - 1) / 2, v = 2 * (P[0][0] * a + P[1][0] * b); return { q: `Place 1 is 1 m from the desk, place 2 is 2 m, and so on. Product A has the first ${P[0][1]} place${P[0][1] > 1 ? 's' : ''} and ${P[0][0]} trips a day, product B the next ${P[1][1]} and ${P[1][0]} trips. Each trip goes to a random place of the product and back. How many meters a day?`, num: v, tol: .5, hint: 'Mean distance of each product, times 2, times trips.', steps: [`Mean distances: ${fmt(a, 1)} m and ${fmt(b, 1)} m`, `$2 \\cdot (${P[0][0]} \\cdot ${plain(a, 1)} + ${P[1][0]} \\cdot ${plain(b, 1)}) = ${fmt(v)}$`] }; } },
    { s: 'Exchange two places', make: r => { const a = r.int(1, 20), b = r.int(1, 20), d = r.int(1, 30), f = r.int(20, 25) * 10; return { q: `Two places are ${d} m apart. In the nearer one lies a product with ${a} trips a day, in the farther one a product with ${b}. You exchange them. How many meters a year (${f} days) do you save? (Negative: it becomes worse.)`, num: 2 * d * (b - a) * f, tol: .5, hint: 'There and back, so 2 times the distance.', steps: [`$2 \\cdot ${d} \\cdot (${b} - ${a}) = ${2 * d * (b - a)}$ m a day`, `$\\cdot ${f} = ${fmt(2 * d * (b - a) * f)}$`] }; } },
    { s: 'How much of the hall is road?', make: r => { const a = r.int(16, 40) / 10, t = r.pick([.8, 1, 1.2]), k = r.int(1, 2); return { q: `An aisle is ${fmt(a, 1)} m wide. On each side stand ${k === 1 ? 'pallets' : 'two pallets one behind the other'} with a depth of ${fmt(t, 1)} m each. How many percent of the floor carry goods?`, num: 100 * 2 * k * t / (a + 2 * k * t), tol: .2, hint: 'Goods divided by goods and aisle.', steps: [`Goods: ${fmt(2 * k * t, 1)} m, together ${fmt(a + 2 * k * t, 1)} m`, `${fmt(100 * 2 * k * t / (a + 2 * k * t), 1)}%`] }; } },
    /* Part 3: 9-13 */
    ...[['back', 'in and back (each aisle from the front)', 'For each aisle twice the way to the farthest place, plus the way along the front to the last aisle and back.'], ['s', 'S-shape', 'Whole aisles. If the number of aisles is odd, the last one is entered and left from the front.'], ['gap', 'largest gap', 'First and last aisle completely. In the middle aisles twice the aisle without the largest gap.']].map(([w, n, h]) => ({ s: `The way: ${n.split(' (')[0]}`, make: r => { const U = []; while (U.length < r.int(3, 4)) { const a = r.int(0, 6); if (!U.includes(a)) U.push(a); } U.sort((x, y) => x - y); const t = Array.from({ length: NA }, () => []); U.forEach(a => { const s = new Set([r.int(1, 30)]); if (r.int(0, 1)) s.add(r.int(1, 30)); t[a] = [...s].sort((x, y) => x - y); }); const W = ways[w](t), v = meters(W); return { q: `Aisles are 31 m long and 4 m apart, the desk is at the front of aisle 0. You need: ${U.map(a => `aisle ${a}: ${t[a].map(y => y + ' m').join(', ')}`).join('; ')}. How long is the way with the rule "${n}"?`, num: v, tol: .01, hint: h, steps: [`Along the aisles: ${U.map(a => sum(W.v[a].map(([p, q, k]) => (q - p) * k))).join(' + ')} = ${sum(W.v.flat().map(([p, q, k]) => (q - p) * k))} m`, `Between the aisles: $2 \\cdot 4 \\cdot ${U.at(-1)} = ${8 * U.at(-1)}$ m`, `Together ${v} m`] }; } })),
    { s: 'The best way in one aisle', make: r => { const L = r.pick([31, 41, 51]), s = new Set(); while (s.size < 3) s.add(r.int(1, L - 1)); const y = [...s].sort((a, b) => a - b), p = [0, ...y, L], g = Math.max(...p.slice(1).map((x, i) => x - p[i])), v = 2 * (L - g); return { q: `An aisle is ${L} m long. You need places at ${y.join(', ')} m. You may enter from both ends, but you do not walk through. How many meters do you walk in this aisle at least?`, num: v, tol: .01, hint: 'Leave out the largest gap. The ends of the aisle also count.', steps: [`Gaps: ${p.slice(1).map((x, i) => x - p[i]).join(', ')}`, `$2 \\cdot (${L} - ${g}) = ${v}$`] }; } },
    { s: 'What does the better way bring?', make: r => { const a = r.int(120, 260), k = r.int(8, 35), n = r.int(2, 30) * 100, w = r.int(5, 12) * 10; return { q: `${fmt(n)} orders a day, ${a} m each, walking at 1.2 m per second. An hour costs ${w} thousand VND. A better way is ${k}% shorter. How many thousand VND a day does it save?`, num: n * a * k / 100 / 1.2 / 3600 * w, tol: 1, hint: 'Meters saved, then hours, then money.', steps: [`Saved: ${fmt(n * a * k / 100)} m`, `$/ 1.2 / 3600 = ${fmt(n * a * k / 100 / 4320, 1)}$ hours`, `$\\cdot ${w} = ${fmt(n * a * k / 100 / 4320 * w)}$`] }; } },
    /* Part 4: 14-17 */
    { s: 'Waiting for a full cart', make: r => { const k = r.int(2, 10), l = r.int(5, 60), j = r.int(0, 1); return { q: `${l} orders arrive per hour. A cart takes ${k} orders. How many minutes does ${j ? 'an order wait on average' : 'the first order wait'} until the cart is full?`, num: (k - 1) / l * 60 / (j ? 2 : 1), tol: .05, hint: j ? 'The first waits longest, the last not at all.' : `It waits for ${k - 1} more.`, steps: [`First: $${k - 1} / ${l} \\cdot 60 = ${fmt((k - 1) / l * 60, 1)}$ min`, j ? `Average: half of it, ${fmt((k - 1) / l * 30, 1)}` : ''].filter(Boolean) }; } },
    { s: 'Seconds per order on a cart', make: r => { const a = r.int(120, 220), k = r.int(3, 6), b = Math.round(a * r.int(35, 55) / 100), n = r.int(5, 18), s = r.int(1, 4), v = (a - b) / 1.2 - n * s; return { q: `Alone, an order needs ${a} m of way. With ${k} orders on the cart it is ${b} m per order, but each of its ${n} lines needs ${s} s for sorting. How many seconds per order do you save? (1.2 m per second)`, num: v, tol: .5, hint: 'Walking saved minus sorting.', steps: [`Walking: $(${a} - ${b}) / 1.2 = ${fmt((a - b) / 1.2, 1)}$ s`, `Sorting: ${n * s} s`, `Saved: ${fmt(v, 1)} s`] }; } },
    { s: 'The slowest zone', make: r => { const n = r.int(3, 5), t = Array.from({ length: n }, () => r.int(20, 70)), m = Math.max(...t), j = r.int(0, 1), B = sum(t) / (n * m); return { q: `A box passes ${n} zones, one after the other. They need ${t.join(', ')} seconds for an average box. ${j ? 'How many boxes per hour are possible at most?' : 'How many percent of their time do the people work on average, if the line runs as fast as possible?'}`, num: j ? 3600 / m : 100 * B, tol: .3, hint: 'The slowest zone sets the rhythm.', steps: [`Rhythm: ${m} s`, j ? `$3600 / ${m} = ${fmt(3600 / m, 1)}$` : `$\\frac{${sum(t)}}{${n} \\cdot ${m}} = ${fmt(100 * B, 1)}\\%$`] }; } },
    { s: 'When must the wave begin?', make: r => { const l = r.int(10, 80) * 100, p = r.int(5, 40), v = r.int(9, 16) * 10; return { q: `${fmt(l)} lines must be picked for the evening truck. ${p} people pick ${v} lines an hour each. Packing takes 45 minutes after the last pick. How many hours before the truck leaves must the wave begin?`, num: l / (p * v) + .75, tol: .02, hint: 'Picking time plus packing time.', steps: [`$${l} / (${p} \\cdot ${v}) = ${fmt(l / (p * v), 2)}$ hours`, `Plus 0.75: ${fmt(l / (p * v) + .75, 2)}`] }; } },
    /* Part 5: 18-20 */
    { s: 'Space by the square root', make: r => { const q = r.pick([[1, 4], [1, 9], [4, 9], [1, 16], [4, 25], [9, 16], [1, 4, 9], [1, 1, 4], [4, 4, 16], [1, 9, 16]]), k = r.int(2, 9) * 10, f = q.map(x => x * k), V = r.int(3, 20) * 10, i = r.int(0, q.length - 1), S = sum(q.map(Math.sqrt)); return { q: `Flows: ${f.join(', ')} m³ a year. The front zone has ${V} m³. How much does product ${i + 1} get, if the number of refills should be as small as possible?`, num: V * Math.sqrt(q[i]) / S, tol: .05, hint: 'Space in proportion to the square root of the flow.', steps: [`Roots: in the ratio ${q.map(Math.sqrt).join(' : ')}`, `$${V} \\cdot \\frac{${Math.sqrt(q[i])}}{${S}} = ${fmt(V * Math.sqrt(q[i]) / S, 1)}$`] }; } },
    { s: 'How many refills?', make: r => { const f = Array.from({ length: 3 }, () => r.int(2, 60) * 10), V = r.int(2, 9) * 6, j = r.int(0, 1), S = sum(f.map(Math.sqrt)); return { q: `Three products with flows ${f.join(', ')} m³ a year share ${V} m³. How many refills a year are needed with the ${j ? 'square root rule' : 'same space for all'}?`, num: j ? S * S / V : 3 * sum(f) / V, tol: .3, hint: j ? '$\\left(\\sum \\sqrt{f_i}\\right)^2 / V$' : 'Each product: flow divided by space.', steps: [j ? `Sum of the roots: ${fmt(S, 2)}` : `Space for each: ${fmt(V / 3, 1)}`, j ? `$${plain(S, 2)}^2 / ${V} = ${fmt(S * S / V, 1)}$` : `$${sum(f)} / ${plain(V / 3, 1)} = ${fmt(3 * sum(f) / V, 1)}$`] }; } },
    { s: 'What does one more m³ save?', make: r => { const f = r.int(2, 90) * 20, v = r.int(4, 30); return { q: `A product flows with ${fmt(f)} m³ a year and has ${v} m³ in the front zone. How many refills a year does one more m³ save, exactly (before minus after)?`, num: f / v - f / (v + 1), tol: .02, hint: '$f / v - f / (v + 1)$', steps: [`Before: ${fmt(f / v, 2)}, after: ${fmt(f / (v + 1), 2)}`, `Saved: ${fmt(f / v - f / (v + 1), 2)} (the derivative says ${fmt(f / v / v, 2)})`] }; } },
    /* Part 6: 21-25 */
    { s: 'One trip of the crane', make: r => { const L = r.int(30, 120), v = r.int(20, 40) / 10, H = r.int(10, 38), u = r.int(5, 12) / 10, x = r.int(5, L), y = r.int(1, H); return { q: `A crane drives ${fmt(v, 1)} m per second and lifts ${fmt(u, 1)} m per second at the same time. How many seconds does it need to a place that is ${x} m away and ${y} m high?`, num: Math.max(x / v, y / u), tol: .05, hint: 'The longer one of the two times.', steps: [`Driving: ${fmt(x / v, 1)} s, lifting: ${fmt(y / u, 1)} s`, `${fmt(Math.max(x / v, y / u), 1)} s`] }; } },
    { s: 'The average trip', make: r => { const T = r.int(20, 60), k = r.int(3, 10) / 10, j = r.int(0, 1), v = T * (j ? crane2(k) : crane(k)); return { q: `A crane needs ${T} s for the full length and ${fmt(T * k, 1)} s for the full height. How long is an average ${j ? 'double trip (one pallet in, one out)' : 'single trip, there and back'}?`, num: v, tol: .1, hint: j ? `$b = ${plain(k, 1)}$, $T_2 = \\frac43 + \\frac{b^2}{2} - \\frac{b^3}{30}$` : `$b = ${plain(k, 1)}$, $T_1 = 1 + \\frac{b^2}{3}$`, steps: [`${j ? '$T_2$' : '$T_1$'} = ${fmt(v / T, 3)}`, `Times ${T}: ${fmt(v, 1)} s`] }; } },
    { s: 'How many robots?', make: r => { const l = r.int(10, 90) * 10, t = r.int(15, 60) / 10, p = r.int(11, 25) / 10; return { q: `${l} lines an hour are picked at the stations. A shelf serves ${fmt(p, 1)} lines per visit on average, and a trip of a robot takes ${fmt(t, 1)} minutes. How many robots are on their way on average?`, num: l / p * t / 60, tol: .1, hint: 'Trips per hour, then Little’s law.', steps: [`Trips: $${l} / ${plain(p, 1)} = ${fmt(l / p, 1)}$ per hour`, `$\\cdot ${plain(t, 1)} / 60 = ${fmt(l / p * t / 60, 1)}$`] }; } },
    { s: 'From how many lines on does it pay?', make: r => { const P = r.int(5, 60) * 1e9 / 1e3, y = r.int(4, 8), w = r.int(5, 30) * 10, s = r.int(8, 22), v = P / y / 300 / (s / 3600 * w); return { q: `A system costs ${fmt(P / 1e6)} billion VND, lives for ${y} years with 300 days, and saves ${s} seconds per line. An hour of work costs ${w} thousand VND. From how many lines a day on does it pay?`, num: v, tol: v * .005, hint: 'Cost per day, divided by the saving per line.', steps: [`Per day: ${fmt(P / y / 300)} thousand VND`, `Per line: $${s} / 3600 \\cdot ${w} = ${fmt(s / 3600 * w, 3)}$ thousand`, `${fmt(v)} lines`] }; } },
    { s: 'If the volume falls', make: r => { const f = r.int(5, 40), a = r.int(20, 50) / 100, b = r.int(5, 18) / 100, l = r.int(20, 200) * 1000, k = r.int(3, 7) * 10, L = l * (1 - k / 100), v = f * 1000 + b * L - a * L; return { q: `Robots cost ${f} million VND a day plus ${fmt(b, 2)} thousand per line. By hand a line costs ${fmt(a, 2)} thousand. You planned ${fmt(l)} lines a day, but only ${fmt(L)} come. How much more do the robots cost per day, in thousand VND? (Negative: less.)`, num: v, tol: 1, hint: 'The fixed part stays.', steps: [`Robots: $${f * 1000} + ${plain(b, 2)} \\cdot ${plain(L)} = ${fmt(f * 1000 + b * L)}$`, `By hand: ${fmt(a * L)}`, `Difference ${fmt(v)}`] }; } },
    /* Part 7: 26-31 */
    { s: 'Orders without a mistake', make: r => { const n = r.int(2, 40), e = r.pick([100, 150, 200, 300, 500, 1000]); return { q: `One line in ${fmt(e)} is wrong. How many percent of the orders with ${n} lines are completely right?`, num: 100 * (1 - 1 / e) ** n, tol: .1, hint: 'All lines must be right.', steps: [`$${plain(1 - 1 / e, 4)}^{${n}} = ${fmt(100 * (1 - 1 / e) ** n, 1)}\\%$`] }; } },
    { s: 'How good must a line be?', make: r => { const n = r.int(3, 30), g = r.pick([95, 98, 99, 99.5]); return { q: `${fmt(g, g % 1 ? 1 : 0)}% of the orders with ${n} lines shall be completely right. At most one line in how many may be wrong?`, num: 1 / (1 - (g / 100) ** (1 / n)), tol: Math.max(1, .005 / (1 - (g / 100) ** (1 / n))), hint: `The ${n}th root of ${plain(g / 100, 3)}.`, steps: [`Right per line: $${plain(g / 100, 3)}^{1/${n}} = ${plain((g / 100) ** (1 / n), 6)}$`, `Wrong: 1 in ${fmt(1 / (1 - (g / 100) ** (1 / n)))}`] }; } },
    { s: 'What do mistakes cost?', make: r => { const l = r.int(10, 200) * 100, e = r.pick([150, 200, 250, 300, 500]), c = r.int(8, 40) * 10; return { q: `${fmt(l)} lines a day, one in ${e} is wrong, and each mistake costs ${c} thousand VND. How many million VND a month (25 days) is this?`, num: l / e * c * 25 / 1000, tol: .5, hint: 'Mistakes per day first.', steps: [`Mistakes a day: ${fmt(l / e, 1)}`, `$\\cdot ${c} \\cdot 25 = ${fmt(l / e * c * 25)}$ thousand = ${fmt(l / e * c * 25 / 1000, 1)} million`] }; } },
    { s: 'A second look?', make: r => { const e = r.pick([100, 150, 200, 300]), f = r.int(5, 9) * 10, c = r.int(10, 40) * 10, k = r.int(1, 9) / 10, v = f / 100 / e * c - k; return { q: `One line in ${e} is wrong, a mistake costs ${c} thousand VND. A scanner finds ${f}% of the mistakes and costs ${fmt(k, 1)} thousand per line. How much do you win per line? (Negative: you lose.)`, num: v, tol: .01, hint: 'Avoided mistakes times cost, minus the scanner.', steps: [`Avoided: $\\frac{${plain(f / 100, 1)}}{${e}} \\cdot ${c} = ${fmt(f / 100 / e * c, 2)}$`, `Minus ${fmt(k, 1)}: ${fmt(v, 2)}`] }; } },
    { s: 'Two levers, one after the other', make: r => { const m = r.int(150, 280), a = r.int(8, 25), b = r.int(30, 65); return { q: `An order needs ${m} m of way. Better places save ${a}% of it, and carts save ${b}% of what is left. How many meters remain?`, num: m * (1 - a / 100) * (1 - b / 100), tol: .2, hint: 'Do not add the percentages.', steps: [`$${m} \\cdot ${plain(1 - a / 100, 2)} \\cdot ${plain(1 - b / 100, 2)} = ${fmt(m * (1 - a / 100) * (1 - b / 100), 1)}$`] }; } },
    { s: 'Is moving everything worth it?', make: r => { const n = r.int(20, 60) * 10, h = r.int(8, 25), w = r.int(5, 10) * 10, s = r.int(2, 20); return { q: `${n} products get new places. Moving one takes ${h} minutes, and an hour costs ${w} thousand VND. After that, ${s} hours of walking are saved every day. After how many days is the work paid back?`, num: n * h / 60 / s, tol: .05, hint: 'Hours against hours. The wage cancels.', steps: [`Moving: $${n} \\cdot ${h} / 60 = ${fmt(n * h / 60, 1)}$ hours`, `$/ ${s} = ${fmt(n * h / 60 / s, 1)}$ days`] }; } }],
  quiz: [
    { q: 'What takes most of the time of a person who picks orders in an ordinary warehouse?', opts: [['Walking', 'About half of the time.'], ['Taking products from the shelves', 'This is the part that the customer needs.'], ['Packing', 'It is a step of its own.']] },
    { q: 'Seconds per line = way / 1.2 + 16. The way is 24 m. How many lines per hour?', num: 100, tol: .5, hint: '24 / 1.2 = 20', why: '3600 / 36 = 100' },
    { q: 'Why does shared storage need less space?', opts: [['Full weeks of one product meet empty weeks of another', 'Risk pooling, for shelves.'], ['The products become smaller', 'Only their stock is balanced.'], ['The aisles can be narrower', 'They stay as they are.']] },
    { q: 'Product A: 40 trips, 20 places. B: 18 trips, 3 places. C: 10 trips, 2 places. Who sits next to the desk?', opts: [['B', '6 trips per place, against 5 and 2.'], ['A', 'Most trips, but it needs 20 good places.'], ['C', '5 trips per place, it is second.']] },
    { q: 'Why is the shortest tour through a warehouse easy to calculate, although the traveling salesman is hard?', opts: [['The shelves leave only a few sensible moves in each aisle', 'So one can go from aisle to aisle and remember seven patterns.'], ['A warehouse has fewer places than a country', 'With 50 aisles it would still be easy.'], ['Computers are fast enough to try all tours', 'For 15 places there are 600 billion.']] },
    { q: 'An aisle of 40 m. You need places at 6 m and 32 m, from both ends, without walking through. How many meters?', num: 28, tol: .01, hint: 'Leave out the gap of 26 m.', why: '2 · (40 − 26) = 28' },
    { q: 'What does picking four orders in one tour cost?', opts: [['Sorting, and waiting until four orders are there', 'And it saves more than half of the way.'], ['Nothing', 'Look at the first order in the queue.'], ['More meters per order', 'Fewer.']] },
    { q: 'Product A flows 25 times as fast as B. How many times as much space should it get in the front zone?', num: 5, tol: .01, hint: 'The square root', why: '√25 = 5' },
    { q: '"The same space for all" and "the same time for all": which one needs fewer refills?', opts: [['Both need the same number', 'And the square root rule needs fewer than both.'], ['The same time for all', 'It sounds more clever, but it is not.'], ['The same space for all', 'It is simpler, but not better.']] },
    { q: 'A crane drives and lifts at the same time. The place needs 30 s of driving and 45 s of lifting. How long is the way there, in seconds?', num: 45, tol: .01, hint: 'max', why: 'The longer time decides.' },
    { q: 'Why do robots pay earlier in Germany than in Vietnam?', opts: [['They save hours, and an hour costs about ten times as much', 'The machine costs the same everywhere.'], ['German halls are larger', 'At the same size, the answer is still different.'], ['The robots are faster there', 'They are the same robots.']] },
    { q: 'One line in 100 is wrong. About how many percent of the orders with 20 lines have at least one mistake?', num: 18.2, tol: .5, hint: '1 − 0.99^20', why: '0.99^20 = 81.8%' },
    { q: 'You want to improve a hall. What comes first?', opts: [['Better places and carts, then perhaps machines', 'Whoever automates a bad process pays twice.'], ['Robots, because they save the most', 'They save the most of what is badly organized.'], ['A larger hall', 'Then the ways become longer.']] }],
  handoff: ['r5', 'You found the shortest way through a hall, because the shelves left you few choices. Roads leave more. R5 looks at maps: points, lines between them, and goods that flow along the lines. You will find the shortest way in a whole country, and learn why some models give whole numbers for free.'],
  figs: {
    speed(b) { figure(b, 'What is a meter worth?', 'The time for one line, and what a person makes in an hour.'); let m = 20, p = 12; const host = el('<div></div>'), say = el('<p class="say" role="status"></p>'), go = () => { const w = m / 1.2, t = w + p + 4, W = 60; host.innerHTML = `<div style="display:flex;height:42px;border-radius:10px;overflow:hidden;background:var(--line)"><u style="width:${w / W * 100}%;background:var(--hot)"></u><u style="width:${p / W * 100}%;background:var(--teal)"></u><u style="width:${4 / W * 100}%;background:var(--navy)"></u></div>`; say.innerHTML = `One line: ${fmt(t, 1)} s, ${pc(w / t)} of it on foot. <b>${fmt(3600 / t)} lines an hour</b>, and ${fmt(3600 / t * m * 7 / 1000, 1)} km in a day of 7 hours.`; }; b.append(host, legend([['Walking', 'var(--hot)'], ['Taking', 'var(--teal)'], ['Reading, scanning', 'var(--navy)']]), say); controls(b, range('Meters per line', { min: 0, max: 40, value: m }, v => { m = v; go(); }), range('Seconds to take it', { min: 5, max: 20, value: p }, v => { p = v; go(); })); go(); },
    hall(b) { figure(b, 'The hall from above', 'The brighter a place, the more often it was needed in 1,802 real orders. The desk is at the bottom left.'); let plan = 'chance'; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 330, w => { const x0 = 30, cw = Math.min(110, (w - x0 - 10) / NA), aw = cw * .3, y = m => 290 - m * 8.6, at = Array(480).fill(0), key = {}; PLACES.forEach((p, i) => (key[p] ??= []).push(i)); const used = {}; PLAN[plan].forEach((p, k) => { const q = used[p] = (used[p] ?? -1) + 1; at[key[p][q]] = PICKS[k]; }); const mx = Math.sqrt(304); return PLACES.map(([a, m], i) => { const side = i % 2, X = x0 + a * cw + (side ? cw * .5 + aw / 2 : cw * .5 - aw / 2 - cw * .3); return `<rect x="${X.toFixed(1)}" y="${(y(m) - 4).toFixed(1)}" width="${(cw * .3).toFixed(1)}" height="7.600" rx="1.500" fill="var(--teal)" opacity="${(.08 + .92 * (Math.sqrt(at[i]) - 5) / (mx - 5)).toFixed(2)}"/>`; }).join('') + Array.from({ length: NA }, (_, a) => `<text x="${x0 + a * cw + cw / 2}" y="318" text-anchor="middle" font-size="12.500" style="fill:var(--soft)">${a}</text>`).join('') + `<rect x="4" y="280" width="20" height="20" rx="5" fill="var(--hot)"/>`; }, 'Eight aisles with 60 places each. The dark places move to the desk or into the first aisles', true), go = () => { draw(); say.innerHTML = `Mean way per order: <b>${fmt(meanWay(plan, 's'))} m</b> with the S-shape, ${fmt(meanWay(plan, 'best'))} m on the shortest way.`; }; b.append(say); controls(b, seg('Storage plan', [['chance', 'Anywhere'], ['near', 'Near the desk'], ['aisle', 'Aisle by aisle']], 'chance', v => { plan = v; go(); })); go(); },
    route(b) { figure(b, 'Walk through a real order', 'Thick lines: walked twice. The desk is at the bottom left.'); const POOL = PickOrders.map((o, i) => [o, i]).filter(([o]) => o.length >= 6 && o.length <= 14).map(x => x[1]); let k = 5, way = 's'; const say = el('<p class="say" role="status"></p>'), N = { back: 'In and back', s: 'S-shape', gap: 'Largest gap', best: 'Shortest' }, cur = () => stops(PickOrders[POOL[k * 37 % POOL.length]].map(p => PLAN.near[p])), draw = plot(b, 330, w => { const x0 = 34, cw = Math.min(110, (w - x0 - 24) / (NA - 1)), X = a => x0 + a * cw, Y = m => 296 - m * 8.8, t = cur(), W = ways[way](t); let o = ''; for (let a = 0; a < NA; a++) o += `<path d="M${X(a)} ${Y(0)}V${Y(LEN)}" stroke="var(--line)" stroke-width="13"/>`; o += `<path d="M${X(0)} ${Y(0)}H${X(NA - 1)}M${X(0)} ${Y(LEN)}H${X(NA - 1)}" stroke="var(--line)" stroke-width="9"/>`; const L = (d, n) => `<path d="${d}" stroke="var(--${n > 1 ? 'navy' : 'teal'})" stroke-width="${n > 1 ? 6 : 3.5}" fill="none" stroke-linecap="round"/>`; W.v.forEach((P, a) => P.forEach(([p, q, n]) => { o += L(`M${X(a)} ${Y(p)}V${Y(q)}`, n); })); W.h.forEach(([bk, fr], a) => { if (bk) o += L(`M${X(a)} ${Y(LEN)}H${X(a + 1)}`, bk); if (fr) o += L(`M${X(a)} ${Y(0)}H${X(a + 1)}`, fr); }); t.forEach((ys, a) => ys.forEach(y => { o += `<circle cx="${X(a)}" cy="${Y(y)}" r="6" fill="var(--hot)" stroke="var(--bg)" stroke-width="1.500"/>`; })); return o + `<rect x="${X(0) - 11}" y="${Y(0) + 6}" width="22" height="16" rx="5" fill="var(--ink)"/>`; }, 'A hall with eight aisles, the places of an order and the way of the picker', true), go = () => { draw(); const t = cur(), D = Object.keys(N).map(x => [x, meters(ways[x](t))]), n = sum(t.map(y => y.length)); say.innerHTML = `${n} places in ${t.filter(y => y.length).length} aisles. ${D.map(([x, d]) => x === way ? `<b>${N[x]} ${d} m</b>` : `${N[x]} ${d}`).join(', ')}.`; }; b.append(say); controls(b, seg('Way', Object.entries(N), 's', v => { way = v; go(); }), (() => { const x = el('<button type="button" class="go">Another order</button>'); x.onclick = () => { k++; go(); }; return x; })()); go(); },
    batch(b) { figure(b, 'How many lists on the cart?', 'Meters of way per order. The clever rule chooses orders that fit together.'); let i = 3; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 270, w => { const f = frame(w, 270, [.6, 8.4, [1, 2, 3, 4, 6, 8], 'orders in one tour'], [0, 180, [0, 50, 100, 150], 'm per order'], 40), p = (j, c) => `<path d="M${TOUR_.map(t => f.X(t[0]) + ' ' + f.Y(t[j])).join('L')}" fill="none" stroke="var(--${c})" stroke-width="3"/>` + TOUR_.map(t => `<circle cx="${f.X(t[0])}" cy="${f.Y(t[j])}" r="4" fill="var(--${c})"/>`).join(''); return f.grid + p(1, 'navy') + p(2, 'teal') + `<path data-k="v" d="M${f.X(TOUR_[i][0])} ${f.Y(TOUR_[i][1])}V${f.Y(TOUR_[i][2])}" stroke="var(--hot)" stroke-width="5" stroke-linecap="round"/>`; }, 'Two falling curves. The clever one lies below'), go = () => { draw(); const [n, a, c] = TOUR_[i]; say.innerHTML = n === 1 ? 'One order per tour: 162 m.' : `${n} orders: ${fmt(a, 1)} m per order as they come, <b>${fmt(c, 1)} m</b> with the clever rule. That is ${pc(1 - c / 162.5)} less than one by one.`; }; b.append(legend([['As they come', 'var(--navy)'], ['Clever', 'var(--teal)']]), say); controls(b, range('Orders in one tour', { min: 0, max: 5, value: i, show: v => TOUR_[v][0] }, v => { i = v; go(); })); go(); },
    root(b) { figure(b, 'Two products, 100 m³', 'The first product flows faster. How much of the space does it get?'); let q = 9, v = 50; const say = el('<p class="say" role="status"></p>'), F = () => [q * 400, 400], draw = plot(b, 270, w => { const [a, c] = F(), g = x => a / x + c / (100 - x), top = Math.ceil(g(50) * 2.2 / 20) * 20, f = frame(w, 270, [0, 100, [0, 25, 50, 75, 100], 'm³ for the fast product'], [0, top, [0, top / 4, top / 2, top * 3 / 4, top], 'refills a year', x => fmt(x)], 44), X = Array.from({ length: 98 }, (_, i) => i + 1).filter(x => g(x) <= top), r = 100 * Math.sqrt(q) / (Math.sqrt(q) + 1), t = 100 * q / (q + 1); return f.grid + `<path d="M${X.map(x => f.X(x) + ' ' + f.Y(g(x))).join('L')}" fill="none" stroke="var(--teal)" stroke-width="3"/>` + [[50, 'navy'], [t, 'navy'], [r, 'hot']].map(([x, k]) => g(x) <= top ? `<circle cx="${f.X(x)}" cy="${f.Y(g(x))}" r="5" fill="var(--${k})"/>` : '').join('') + `<circle data-k="p" cx="${f.X(v)}" cy="${f.Y(Math.min(top, g(v)))}" r="9" fill="none" stroke="var(--ink)" stroke-width="3"/>`; }, 'A curve with its lowest point between the same space and the same time'), go = () => { draw(); const [a, c] = F(), g = x => a / x + c / (100 - x), r = 100 * Math.sqrt(q) / (Math.sqrt(q) + 1); say.innerHTML = `${v} and ${100 - v} m³: <b>${fmt(g(v), 1)} refills</b> a year. The same space: ${fmt(g(50), 1)}. The same time: ${fmt(g(100 * q / (q + 1)), 1)}. Square root (${fmt(r)} m³): <b>${fmt(g(r), 1)}</b>.`; }; b.append(legend([['Same space, same time', 'var(--navy)'], ['Square root', 'var(--hot)']]), say); controls(b, range('Space for the fast product', { min: 5, max: 97, value: v }, x => { v = x; go(); }), range('It flows so many times faster', { min: 1, max: 25, value: q }, x => { q = x; go(); })); go(); },
    crane(b) { figure(b, 'Drive and lift at the same time', 'One random double trip. The line shows the way, the numbers compare 2,000 trips with the formula.'); let h = 6, s = 3; const say = el('<p class="say" role="status"></p>'), rnd = () => { const g = Model.rng(s * 7919); return [g(), g(), g(), g()]; }, draw = plot(b, 240, w => { const H = h / 10, x0 = 26, W = w - 46, hh = 60 + 130 * H, Y = 214, P = rnd(), A = [x0 + P[0] * W, Y - P[1] * hh], B = [x0 + P[2] * W, Y - P[3] * hh]; return `<rect x="${x0}" y="${Y - hh}" width="${W}" height="${hh}" rx="6" fill="var(--line)" opacity=".7"/>` + Array.from({ length: 11 }, (_, i) => `<path d="M${x0 + i * W / 10} ${Y - hh}V${Y}" stroke="var(--bg)" stroke-width="2"/>`).join('') + `<path d="M${x0} ${Y}L${A}L${B}Z" fill="none" stroke="var(--teal)" stroke-width="3" stroke-linejoin="round"/><circle cx="${A[0]}" cy="${A[1]}" r="8" fill="var(--navy)"/><circle cx="${B[0]}" cy="${B[1]}" r="8" fill="var(--hot)"/><rect x="${x0 - 10}" y="${Y - 8}" width="20" height="16" rx="4" fill="var(--ink)"/>`; }, 'A wall of shelves with two places and a triangle as the way of the crane', true), go = () => { draw(); const H = h / 10, g = Model.rng(11), m = Math.max, [x1, y1, x2, y2] = rnd(), one = 2 * m(x1, H * y1) + 2 * m(x2, H * y2), two = m(x1, H * y1) + m(Math.abs(x1 - x2), H * Math.abs(y1 - y2)) + m(x2, H * y2); let a = 0, c = 0; for (let i = 0; i < 2000; i++) { const p = [g(), H * g(), g(), H * g()]; a += 2 * m(p[0], p[1]); c += m(p[0], p[1]) + m(Math.abs(p[0] - p[2]), Math.abs(p[1] - p[3])) + m(p[2], p[3]); } say.innerHTML = `This pair: ${fmt(one, 2)} with two single trips, <b>${fmt(two, 2)}</b> with one double trip. On average: single ${fmt(a / 2000, 2)} (formula ${fmt(crane(H), 2)}), double ${fmt(c / 2000, 2)} (formula ${fmt(crane2(H), 2)}).`; }; b.append(legend([['Pallet in', 'var(--navy)'], ['Pallet out', 'var(--hot)']]), say); controls(b, range('b: time for the height, compared with the length', { min: 1, max: 10, value: h, show: v => fmt(v / 10, 1) }, v => { h = v; go(); }), (() => { const x = el('<button type="button" class="go">Another pair</button>'); x.onclick = () => { s++; go(); }; return x; })()); go(); },
    robot(b) { figure(b, 'From how many lines on?', 'Cost per line, by hand and with robots, in thousand VND. The system costs 20 million VND a day in both cases.'); let l = 30, w = 60; const say = el('<p class="say" role="status"></p>'), H = () => 26 / 3600 * w, Q = x => 20000 / (x * 1000) + 10 / 3600 * w, draw = plot(b, 280, W => { const top = Math.max(1, Math.ceil(H() * 2.4 * 2) / 2), f = frame(W, 280, [0, 150, [0, 50, 100, 150], 'thousand lines a day'], [0, top, [0, top / 4, top / 2, top * 3 / 4, top], 'thousand VND per line', v => fmt(v, 2)], 48), X = Array.from({ length: 299 }, (_, i) => 1 + i / 2).filter(x => Q(x) <= top); return f.grid + `<path d="M${f.X(0)} ${f.Y(H())}H${f.X(150)}" stroke="var(--navy)" stroke-width="3"/><path d="M${X.map(x => f.X(x) + ' ' + f.Y(Q(x))).join('L')}" fill="none" stroke="var(--teal)" stroke-width="3"/><path data-k="v" d="M${f.X(l)} ${f.Y(0)}V${f.Y(top)}" stroke="var(--hot)" stroke-width="2" stroke-dasharray="5 4"/>`; }, 'A flat line for people and a falling curve for robots'), go = () => { draw(); const x = 20000 / (16 / 3600 * w); say.innerHTML = `An hour for ${fmt(w)} thousand VND: robots pay from <b>${fmt(x)}</b> lines a day. With ${fmt(l * 1000)} lines: by hand ${fmt(H(), 2)}, robots ${fmt(Q(l), 2)} per line. ${Q(l) < H() ? '<b>Robots win.</b>' : '<b>People win.</b>'}`; }; b.append(legend([['By hand', 'var(--navy)'], ['Robots', 'var(--teal)']]), say); controls(b, range('Thousand lines a day', { min: 2, max: 150, value: l }, v => { l = v; go(); }), range('An hour costs (thousand VND)', { min: 40, max: 700, step: 20, value: w }, v => { w = v; go(); })); go(); } } }; }
