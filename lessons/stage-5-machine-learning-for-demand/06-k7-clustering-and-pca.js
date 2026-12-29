/* K7: principal components and k-means. 4,220 real customers of the British online shop (buyers.csv in data/k7-customers.js, source `rt2`): first year December 2009 to November 2010, and what they bought in the next twelve months. Towns, letters and small examples are invented. */
{ const R = String.raw, { sum, mean } = Stat, IMP = 'import numpy as np\nimport pandas as pd\n', root = Math.sqrt,
  plain = (x, d = 0) => fmt(x, d).replace(/,/g, '').replace('−', '-'), pc = (x, d = 0) => fmt(x * 100, d) + '%',
  tab = (h, rows) => `<div class="scroll"><table>${h.some(Boolean) ? `<thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead>` : ''}<tbody>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,
  code = s => `<pre class="ex"><code>${s}</code></pre>`,
  mat = M => `\\begin{pmatrix}${M.map(r => r.map(x => plain(x, Number.isInteger(x) ? 0 : 2)).join('&')).join('\\\\')}\\end{pmatrix}`,
  vec = v => mat(v.map(x => [x])),
  /* eigenvalues of a 2 × 2 table, the larger one first */
  eig2 = ([[a, b], [c, d]]) => { const t = (a + d) / 2, q = root(Math.max(0, t * t - (a * d - b * c))); return [t + q, t - q]; },
  dotp = (a, b) => sum(a.map((x, i) => x * b[i])), norm = a => root(dotp(a, a)),
  /* the customers as in groups.py: logarithms, each column mean 0 and standard deviation 1 */
  COL = ['value', 'orders', 'products', 'price', 'lot', 'rest'],
  BUY = (() => { let o; return () => o ??= (() => { const R = Store.files['buyers.csv'].split('\n').slice(1).filter(Boolean).map(l => l.split(',').map(Number)), X = R.map(([v, d, p, l, n, t]) => [Math.log(v), Math.log(d), Math.log(p), Math.log(v / n), Math.log(n / l), Math.log(t + 1)]), M = COL.map((_, j) => mean(X.map(x => x[j]))), S = COL.map((_, j) => root(mean(X.map(x => (x[j] - M[j]) ** 2)))), Z = X.map(x => x.map((v, j) => (v - M[j]) / S[j])); return { R, Z, S1: Z.map(z => dotp(z, LOAD[0])), S2: Z.map(z => dotp(z, LOAD[1])) }; })(); })(),
  LOAD = [[.547, .539, .494, -.072, .044, -.395], [.118, .011, -.253, -.600, .747, .049]],
  /* two steps of k-means in the plane */
  near = (P, C) => P.map(p => { let b = 0, d = 1e18; C.forEach((c, j) => { const q = (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2; if (q < d) { d = q; b = j; } }); return [b, d]; }),
  move = (P, g, C) => C.map((c, j) => { const q = P.filter((_, i) => g[i][0] === j); return q.length ? [mean(q.map(x => x[0])), mean(q.map(x => x[1]))] : c; }),
  lloyd = (P, C, n = 60) => { let g = near(P, C); for (let i = 0; i < n; i++) { const D = move(P, g, C); if (D.every((d, j) => Math.hypot(d[0] - C[j][0], d[1] - C[j][1]) < 1e-9)) break; C = D; g = near(P, C); } return { C, g, w: sum(g.map(x => x[1])) }; },
  pairs = G => G.flatMap((a, i) => G.slice(i + 1).map((b, j) => a === b ? `${i + 1}–${i + j + 2}` : '').filter(Boolean)).join(', ') || 'none',
  gauss = r => { const u = r.int(1, 99999) / 1e5, v = r.int(0, 99999) / 1e5; return root(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); },
  plusplus = (P, k, r) => { const C = [P[r.int(0, P.length - 1)]]; while (C.length < k) { const d = near(P, C).map(x => x[1]); let t = r.int(1, 99999) / 1e5 * sum(d), i = 0; while (i < d.length - 1 && (t -= d[i]) > 0) i++; C.push(P[i]); } return C; },
  /* mean squared distance per cell for k = 1 … 8: customers, a cloud without groups; an invented table with four groups, its cloud */
  GAP = { shop: [[1, 1], [.693, .714], [.590, .605], [.524, .526], [.481, .489], [.444, .455], [.417, .431], [.393, .408]], four: [[1, 1], [.708, .760], [.524, .664], [.446, .597], [.421, .560], [.398, .528], [.378, .497], [.360, .479]] },
  /* four groups of k-means: customers, median value, orders, products, price, lot, rest, share that came back, sales of the first year, center */
  FOUR = [['Regulars', 925, 3055, 8, 113, 1.80, 10.6, 11, .94, 5788298, [1.26, 1.39, .99, -.03, .17, -.96]], ['Middle', 1524, 856, 3, 51, 1.79, 8.9, 42, .70, 1557810, [.14, .05, .37, -.04, -.23, -.11]], ['Many of one thing', 635, 335, 1, 12, 1.16, 23.1, 88, .50, 488345, [-.52, -.61, -1.06, -1.06, 1.26, .44]], ['Small and long ago', 1136, 236, 1, 17, 2.36, 6.7, 151, .39, 325250, [-.92, -.85, -.70, .67, -.54, .68]]];
Lessons.k7 = { code: 'K7', title: 'Clustering and PCA', cpim: null,
  lead: 'Marketing wants "the four types of customers". A program finds them in a second. It would also find four types in a cloud of random points. In this lesson you draw 4,220 customers on one map, prove why k-means always gives an answer, and learn how to ask if the answer is true.',
  strands: ['data', 'math', 'sc'],
  days: [
    ['4,220 people on one page', ['table', 'comp', 'map', 'drill1'], 70, 'You will turn a table with six columns into a map with two axes, and give these axes names.'],
    ['What a map can hide', ['lines', 'unit', 'law', 'drill2'], 60, 'You will know what PCA is not, why the unit decides everything, and find a law in the smallest component.'],
    ['Four meeting points', ['idea', 'steps', 'inside', 'drill3'], 60, 'You will do k-means with a pencil, and know exactly what it makes small.'],
    ['It always stops', ['stops', 'stuck', 'seeds', 'drill4'], 65, 'You will prove that k-means comes to an end, and see why this end can be bad.'],
    ['How many groups?', ['elbow', 'cloud', 'halves', 'drill5'], 70, 'You will ask the question that most reports forget: are there any groups at all?'],
    ['Groups out of nothing', ['trap', 'shapes', 'drill6'], 55, 'You will produce "highly significant" groups from random numbers, and never fall into this trap again.'],
    ['Useful, even if not true', ['next', 'names', 'report', 'drill7'], 70, 'You will test groups with the next year, decide when to use them, and write three honest letters.']],
  sections: [
    { id: 'table', lens: 'sc', title: 'Six numbers for each customer', html: R`
<p>Back to the British online shop. This time we do not look at products, but at the people and companies who buy. From December 2009 to November 2010, 4,220 customers ordered something. {{rt2}} The boss has a wish that every boss has at some time: "Tell me who our customers are. Which types are there?" What do we know about each one?</p>
${tab(['Column', 'Meaning', 'Typical customer', 'Largest'], [['value', 'pounds in the year', '674', '319,471'], ['orders', 'number of orders', '2', '175'], ['products', 'different products', '38', '1,707'], ['price', 'pounds for one piece', '1.83', '70'], ['lot', 'pieces in one line of an order', '9', '4,739'], ['rest', 'days since the last order', '47', '364']])}
<p>Six columns, so each customer is a point in a space with six dimensions. Nobody can look into it. But T16 taught you how to find the most important directions of a table. So we can draw a <b>map</b>, look at the map, and see which types there are. This is the plan of the lesson, and you will find it in a thousand reports. We will follow it carefully, and at one place it will surprise us.</p>
<p>First, two decisions (T16, "Shorten the shop"). The numbers jump over many sizes, from 2 pounds to 300,000. So take <b>logarithms</b>: from 100 to 200 is the same step as from 10,000 to 20,000. And pounds, orders and days cannot be compared. So give each column the mean 0 and the <b>standard deviation 1</b>. Now "+2" means the same in each column: unusually much. These two lines look like housework. In Part 2 you will see that they decide nearly everything.</p>
<div data-ask="0"></div>` },
    { id: 'comp', lens: 'math', title: 'The main directions have a name', html: R`
<p>Take the SVD of this table $Z$ with 4,220 rows and 6 columns. The directions $v_1, v_2, \dots$ are called [[principal components::The directions of a table with the largest variance, one after the other, at right angles. Short: PCA]], and the method is called PCA. There is nothing new in it. It was born in another science, so it speaks another language, and you only need a dictionary:</p>
${tab(['Word', 'What it is', 'In T16'], [['[[loadings::The numbers of a principal component: how much of each column is in it]]', 'the six numbers of a direction: how much of each column is in it', '$v_i$'], ['[[scores::The place of a row (a customer, a product) on a principal component]]', 'the place of a customer on this direction', '$Z v_i$'], ['explained variance', 'the share of the squares', '$\\sigma_i^2 / \\sum \\sigma^2$']])}
<p>Why "variance", if T16 spoke of squares? Because the columns of $Z$ have the mean 0. Then $\frac1n Z^{\mathsf T}Z$ is the table of all correlations, and its eigenvalue $\lambda_i = \sigma_i^2/n$ is the variance of the customers along $v_i$. All six together are 6, one for each column. So an eigenvalue of 2 says: this one direction carries as much as two of the original columns.</p>
<div data-run="0"></div>
<p>The six components have the shares 46%, 25%, 13%, 11%, 4% and 0.1%. The first two hold <b>71%</b>. By the theorem of Eckart and Young, no other flat map of these customers can show more. It shows more than two thirds of what there is to see, and nearly a third is missing. Keep both halves of this sentence in mind when you look at it.</p>
<div data-ask="1"></div>` },
    { id: 'map', lens: 'data', title: 'Read the map', html: R`
<p>A map needs names on its axes. Each axis is a mixture of the six columns. To name it, look at its loadings, because the large ones count, and also their sign:</p>
${tab(['', 'value', 'orders', 'products', 'price', 'lot', 'rest'], [['Component 1', '<b>0.55</b>', '<b>0.54</b>', '<b>0.49</b>', '−0.07', '0.04', '<b>−0.39</b>'], ['Component 2', '0.12', '0.01', '−0.25', '<b>−0.60</b>', '<b>0.75</b>', '0.05']])}
<p><b>Component 1</b> is high for people who buy for a lot of money, often, many different things, and not long ago. Call it <b>size</b>. All four go together, so one number can speak for them. <b>Component 2</b> is high for people who take many pieces of one thing, at a low price for each. Call it <b>style</b>: on top, somebody who orders 200 candles for a wedding. At the bottom, somebody who picks one piece of this and one of that.</p>
<div data-fig="map"></div>
<p>Color the points by different columns, and test the names. Orders grow from left to right, and this is the first axis. The lot grows from the bottom to the top. So the names are good.</p>
<p>Now do what the boss wants, and look at the shape. How many types of customers do you see? Are there four, or three? Be honest, and forget that somebody expects a number from you. <b>I see one cloud.</b> Keep this in mind until Part 5.</p>
<div data-ask="2"></div>` },
    { id: 'drill1', lens: 'math', title: 'Practice: a place on the map', html: '<div data-drills="0-4"></div>' },
    { id: 'lines', lens: 'math', title: 'Not a regression', html: R`
<p>Before we go on, let us be sure that we understand what a component is. Two columns, value and products. The first component is a line through the cloud. But K1 also gave you a line through a cloud. Is it the same one? Switch between the three lines, and watch the thin ones:</p>
<div data-fig="lines"></div>
<p>They are different, because they answer different questions. <b>Regression</b> wants to forecast $y$ from $x$, so it makes the <b>vertical</b> distances small. Turn the question around, $x$ from $y$, and you get <b>another</b> line, because now the horizontal distances count. <b>PCA</b> has no question. No column is the answer, so no direction is special, and it makes the distances at a <b>right angle</b> to the line small. Karl Pearson described this line in 1901, with the title "On lines and planes of closest fit". {{prs}} The proof is the one of T16: the largest shadows are the smallest distances.</p>
<p>Move the correlation to its ends. At 1, all points lie on one line, and all three methods find it. Near 0, the regression from $x$ is flat, the one from $y$ stands upright, and PCA still says 1, although there is no line to find. The regression says honestly "x does not help me", but PCA cannot say this. A method without a question always gives an answer. This sentence will come back.</p>
<p>For two standardized columns with the correlation $r$, the slopes are $r$, $1/r$, and always exactly 1 for PCA. The eigenvalues are $1 + r$ and $1 - r$. With $r = 0.71$, the first component holds $\frac{1.71}{2} = 85\%$.</p>
<div data-ask="3"></div>` },
    { id: 'unit', lens: 'data', title: 'The unit decides everything', html: R`
<p>Now test the two decisions of the first section. Were they important? What happens if you forget them, and put the raw columns into the program?</p>
<div data-run="1"></div>
<p>The first component explains <b>99.96%</b>. A dream! If you had tried both ways without thinking, you would have taken this one. But look at the loadings: value 1.0000, everything else 0. "The most important direction" is the column with the largest numbers. If you write the value in pence, it becomes 99.99999%. If you write it in millions of pounds, it disappears.</p>
<p>It is even worse. One third of this variance is <b>one single customer</b> with 319,471 pounds. PCA works with squares, so it runs after the giants.</p>
<p class="key">PCA has no opinion about what is important. Your choice of units is the opinion.</p>
<p>So this choice belongs in the report: "logarithms, each column with the same weight". Is this the right opinion? It is one opinion, and a sensible one if you know nothing better. If the money is really twice as important to you as the rest, you may give it a larger weight. But then say so.</p>
<div data-ask="4"></div>` },
    { id: 'law', lens: 'math', title: 'The smallest one tells a secret', html: R`
<p>Everybody looks at the first component, but look at the last one! It holds 0.1%. So in this direction, all 4,220 customers stand almost at the same place. Most people throw it away, because nothing happens there. But think again. In a table full of accidents, why should there be a direction in which <b>nobody ever moves</b>? That is not boring, because it is a law.</p>
<div data-run="2"></div>
<p>In logarithms, the last component says</p>
$$\log(\text{value}) - \log(\text{price}) - \log(\text{lot}) - \log(\text{products}) \approx \text{the same for all}$$
<p>Without logarithms this is value = price · lot · number of lines. We have <b>calculated</b> price and lot from the value ourselves. The program did not know it, and found it again.</p>
<p>This is useful in two ways. A tiny last component is a warning before a regression: these columns are twins (T16, "Why some equations explode"). And in a factory, where 20 sensors always move together, the smallest components are an alarm. If a machine suddenly moves in a direction in which nothing ever moved, something is broken. The first components tell you what is usual, and the last ones what is forbidden.</p>
<div data-ask="5"></div>` },
    { id: 'drill2', lens: 'math', title: 'Practice: units and lines', html: '<div data-drills="5-8"></div>' },
    { id: 'idea', lens: 'sc', title: 'Where shall we meet?', html: R`
<p>The map did not show types. But perhaps our eyes are not good enough, and the map has only two of six dimensions. So let a program look for groups in all six. How would it do that?</p>
<p>Begin with a problem that you know. A company has 180 customers in a region, and wants 4 pick-up points. Each customer goes to the nearest one. Where should they be? In R6 you could choose only among given towns, and counted kilometers. Now each place is allowed, and we count <b>squared</b> distances:</p>
$$\min_{c_1, \dots, c_k}\ \sum_{i} \min_j \lVert x_i - c_j \rVert^2$$
<p>Now take the step that makes this formula so famous. It does not know that it speaks about a map. The "place" of a customer can also be his six numbers, and then the same formula finds groups in <b>any</b> table. All customers with the same nearest center $c_j$ are one [[cluster::A group of rows that lie near each other. Here: all rows with the same nearest center]]. This is called [[k-means::A method that divides rows into k groups. It makes the sum of the squared distances to the centers small]].</p>
<p>Why does it use squares? Because then the best center of a group is easy to find. It is the <b>mean</b>, as you know from T3. With normal distances it would be the median, and in the plane there is not even a formula for it.</p>
<div data-ask="6"></div>` },
    { id: 'steps', lens: 'tech', title: 'Two easy steps', html: R`
<p>The whole problem is hard, because everything depends on everything. To know the groups, you need the centers, and to know the centers, you need the groups. It is the dog with its tail from T16. But each half alone is easy, so do one after the other:</p>
<ol><li><b>Sort.</b> The centers stand still. Each point goes to its nearest center.</li>
<li><b>Move.</b> The groups stand still. Each center goes to the mean of its group.</li></ol>
<p>Repeat until nothing changes. Stuart Lloyd described this at Bell Labs in 1957, to send voices over the telephone with few numbers, but it was printed only in 1982. {{lly}} Press the button step by step, and say before each step what will happen:</p>
<div data-fig="steps"></div>
<p>By hand, with six orders of 1, 2, 3, 10, 11 and 18 pallets, and the first centers 1 and 2:</p>
${tab(['Round', 'Centers', 'Groups', 'Sum of the squares'], [[1, '1 and 2', '{1} {2, 3, 10, 11, 18}', '402'], [2, '1 and 8.8', '{1, 2, 3} {10, 11, 18}', '95.9'], [3, '2 and 13', '{1, 2, 3} {10, 11, 18}', '<b>40</b>']])}
<p>In round 4, nothing changes any more. Done. The start was terrible, both centers stood at the small orders, and still the method found the two groups in three rounds.</p>
<div data-run="3"></div>
<div data-ask="7"></div>` },
    { id: 'inside', lens: 'math', title: 'Inside and between', html: R`
<p>How good is a grouping? We want a number that says how much of the differences between customers it "explains". Take all points and their common mean $\bar x$. For each group with $n_j$ points, Pythagoras gives:</p>
$$\underbrace{\sum_i \lVert x_i - \bar x \rVert^2}_{\text{all}} = \underbrace{\sum_i \lVert x_i - c_{g(i)} \rVert^2}_{\text{inside the groups}} + \underbrace{\sum_j n_j \lVert c_j - \bar x \rVert^2}_{\text{between the groups}}$$
<p>For the six orders: the mean is 7.5, all squares are 221.5, inside is 40, so between is 181.5. The two groups explain $\frac{181.5}{221.5} = 82\%$. It is the same sum as in a regression (K1), only with groups in place of a line. If somebody tells you only the group of an order, and not its size, you know already 82% of what there is to know.</p>
<p>The left side is fixed. So "small inside" and "large between" are the same wish, and k-means does both at once. But look at what happens with each new group. The inside can only become smaller. If each customer is his own group, it is zero, and the grouping explains 100% and is worth nothing. Remember this for Part 5: <b>more groups always look better.</b></p>
<div data-ask="8"></div>` },
    { id: 'drill3', lens: 'math', title: 'Practice: sort and move', html: '<div data-drills="9-13"></div>' },
    { id: 'stops', lens: 'math', title: 'Why it must come to an end', html: R`
<p>The method runs until nothing changes. How do we know that this moment comes? Could the points jump between the groups for ever? They cannot, and the proof is short and beautiful. Look at the sum of the squares $W$.</p>
<p><b>Sort</b> never makes $W$ larger: each point changes only to a center that is nearer. <b>Move</b> never makes $W$ larger either: the mean is the best place for its group. If a group with $n$ points had its center at $c$, then moving it to the mean $m$ saves exactly $n \lVert c - m \rVert^2$. So $W$ goes down in each round, or it stays the same and we stop.</p>
<p>This is not yet enough, because a number could fall for ever, in smaller and smaller steps. So here is the second half. There are many ways to divide $n$ points into $k$ groups, but the number is <b>finite</b> (T4). And because $W$ always falls, no division can come back a second time. A finite list, in which nothing comes twice, must end. $\blacksquare$</p>
<p>This idea is worth remembering. To prove that something stops, find a number that always falls and cannot fall for ever. You have used it before: the simplex method climbs from corner to corner (R2).</p>
<div data-ask="9"></div>` },
    { id: 'stuck', lens: 'math', title: 'An end, but which one?', html: R`
<p>Read the theorem exactly. It says that k-means stops. It does <b>not</b> say that it stops at the best place. After R7 you should be suspicious. Here is a small example with four points, $(0, 0), (0, 1), (10, 0), (10, 1)$, and two groups.</p>
<p>Everybody sees the answer: left and right, with $W = 4 \cdot 0.5^2 = 1$. But start with the centers $(5, 0)$ and $(5, 1)$. The two lower points go to the first one, the two upper ones to the second. The means are $(5, 0)$ and $(5, 1)$ again. <b>Nothing changes.</b> k-means stops, with $W = 4 \cdot 5^2 = 100$. A hundred times too large, and it is satisfied.</p>
<p>Each half step was the best possible step, and the whole is bad. It is a local minimum, like the second valley in T8. To find the best division for sure is NP-hard, as for the routes of R7. {{kpp}} And the program does not tell you. Its last line looks the same in both cases.</p>
<div data-ask="10"></div>` },
    { id: 'seeds', lens: 'tech', title: 'Start well, and start often', html: R`
<p>There are two remedies, and you should always use both. The first one you know from R7: <b>start often</b>. Take 10 or 50 different starts, and keep the one with the smallest $W$.</p>
<p>The second one is to <b>start well</b>. What went wrong in most bad ends? Two first centers stood in the same group, and another group had none. So the first centers should be far apart. In 2007, David Arthur and Sergei Vassilvitskii proposed a simple rule, called [[k-means++::A good way to start k-means: each new center is a point, chosen with a chance that grows with its squared distance to the centers that are already there]]. {{kpp}} The first center is a point chosen by chance. Each next one is again a point chosen by chance, but far points have better chances: the chance grows with the <b>squared</b> distance to the nearest center that is already there. So the centers spread out, but one crazy point far away does not always win.</p>
<div data-fig="starts"></div>
<div data-run="4"></div>
<p>The run shows something strange. With eight invented groups that lie far apart, most starts end badly. With our customers, it does not matter where you start, and all results are nearly equally good. Is this good news? Think about it. If there were clear groups, a wrong start would hurt. A detective would write this down.</p>
<div data-ask="11"></div>` },
    { id: 'drill4', lens: 'math', title: 'Practice: ends and starts', html: '<div data-drills="14-18"></div>' },
    { id: 'elbow', lens: 'data', title: 'The famous elbow', html: R`
<p>We can now give the boss his groups. But how many? k-means finds $k$ groups, but you must say what $k$ is, because the method has no opinion about it. And we have seen that more groups always explain more, so the largest number does not help either.</p>
<p>Most books tell you to draw $W$ for $k = 1, 2, 3, \dots$ and to look for the "elbow", the place where the curve becomes flat. For our customers, $W$ per cell is 1.00, 0.69, 0.59, 0.52, 0.48, 0.44, 0.42, 0.39. Where is the elbow? One person says 2, the next one says 4, and the manager has already decided that it is 5.</p>
<p>The problem is not your eye. The curve <b>always</b> looks like this, also for a cloud with no groups at all. Think of a stick, which has no groups. If you cut it into $k$ equal parts, the sum of the squares falls to $\frac{1}{k^2}$, so to 100%, 25%, 11%, 6%. It is a lovely elbow at 2 or 3, although it is only a stick.</p>
<div data-ask="12"></div>` },
    { id: 'cloud', lens: 'data', title: 'Compare with nothing', html: R`
<p>So the question "how many groups?" comes too early. First ask: <b>are there any?</b> You know what to do, because T11 and T16 did the same. They compared with a world in which nothing is going on. Three statisticians from Stanford made a method out of it in 2001, the <b>gap statistic</b>. {{gap}}</p>
<ol><li>Make a cloud <b>without groups</b>, but with the same size, the same variances and the same correlations. (We use a normal distribution for it.)</li>
<li>Do k-means there, too.</li>
<li>Compare: $\text{gap}(k) = \log W_{\text{cloud}} - \log W_{\text{real}}$. If the real table has groups, its $W$ falls much faster than the one of the cloud.</li></ol>
<p>The important word is "the same correlations". Our customers lie in a long cloud, and a long cloud can be cut well even if it has no groups. The comparison must be fair, and so the empty world gets the same length.</p>
<div data-fig="elbow"></div>
<p>Look at both tables. In the invented one with four real groups, the gap jumps to 0.29 at $k = 4$, and then it stops growing. For our 4,220 customers, it stays between 0.00 and 0.04. <b>The shop has no groups of customers.</b> It has one cloud: small ones, middle ones, large ones, and all steps between them. Your eyes were right in Part 1. And now you know why the starts did not matter.</p>
<div data-run="5"></div>
<div data-ask="13"></div>` },
    { id: 'halves', lens: 'data', title: 'Ask twice', html: R`
<p>This is not what the boss wants to hear, so he will ask for a second opinion. A good one is repetition, because real things can be found twice. Divide the customers by chance into two halves, and find $k$ centers in each half. Now let both sets of centers sort <b>all</b> customers. Do they agree?</p>
<p>To measure it, take all pairs of customers. Both groupings answer for each pair: same group, or not? Count how often they agree, and subtract what chance alone would give. The result is 1 for the same groups and 0 for pure chance (the "adjusted Rand index").</p>
<div data-run="6"></div>
<p>Two groups are found again very well, with 0.95. So are they real, and was the gap wrong? Look at the next column. In the cloud <b>without</b> groups, the agreement is 0.91! The reason is simple. The cloud is longer in one direction (the size), and k-means always cuts across the long axis, in each half at the same place. So it finds the same thing twice, but the thing is only the shape of the cloud. Without the second column, we would have believed it.</p>
<p class="key">Not stable: surely not real. Stable: not yet a proof.</p>
<div data-ask="14"></div>` },
    { id: 'drill5', lens: 'data', title: 'Practice: how many?', html: '<div data-drills="19-22"></div>' },
    { id: 'trap', lens: 'data', title: '22 standard errors from nothing', html: R`
<p>An analyst has found two groups in another table. To be sure, he does the test of T11: is the mean of group A different from group B? "The difference is 22 standard errors. Highly significant!" In T11, 3 standard errors were already strong, so everybody is impressed.</p>
<p>Do the same with 400 random points:</p>
<div data-run="7"></div>
<p>Again there are 22 standard errors, in 400 of 400 trials, and they come from nothing. What went wrong? The test of T11 asks: "Two groups were made <b>without looking at x</b>. Could the difference in $x$ be luck?" But k-means has made the groups <b>by</b> $x$. It put the high ones here and the low ones there, so of course they are different. It is as if you divide children by height, and then discover with surprise that one group is taller. The formula was calculated correctly, but its condition was broken from the beginning.</p>
<p>Can he save himself with new customers? Lucy Gao, Jacob Bien and Daniela Witten have shown how bad this is, and that a second, fresh data set does <b>not</b> help if you sort it with the same centers. {{gbw}} The new ones are sorted by $x$ as well. They also found a correct test, but it is difficult. For us, a simple rule is enough. Never test groups with the columns that made them. Test them with something that they have <b>not</b> seen: another column, or the future.</p>
<div data-ask="15"></div>` },
    { id: 'shapes', lens: 'math', title: 'What k-means believes', html: R`
<p>You have now seen k-means find groups where there are none. It can also miss groups that everybody sees. Each method has a picture of the world in its head. The one of k-means: groups are <b>round balls of about the same width</b>. The border between two centers is always a straight line in the middle. If the world is different, it gives wrong answers without any warning. For each world in the figure, say first how you would divide it, and then look:</p>
<div data-fig="shapes"></div>
<p>The ring with a core has two groups that everybody sees, and k-means cuts it like a cake. Long groups are cut across. A large and a small group: the large one gives away its edge. And the last picture has no groups at all. It gives you some anyway, clean and tidy.</p>
<p>There are other methods with other pictures in their heads. <b>Hierarchical clustering</b> joins the two nearest groups again and again, and draws a tree. <b>DBSCAN</b> follows dense regions, so it finds the ring. <b>Mixture models</b> allow long groups, and give each point a probability. Will one of them save us? None of them can tell you if groups exist in reality. All of them always answer.</p>
<div data-ask="16"></div>` },
    { id: 'drill6', lens: 'data', title: 'Practice: from nothing', html: '<div data-drills="23-27"></div>' },
    { id: 'next', lens: 'data', title: 'Ask the next year', html: R`
<p>So the groups are not real. Are they useless, then? This is a different question. There is no gap between "small" and "tall" people, and still shops sell S, M and L. So we should not ask any more whether the groups are <b>true</b>, but what they are <b>good for</b>.</p>
<p>A fair judge is something that the groups have not seen. We know what these customers did in the <b>following</b> twelve months, and 64% of them came back. Can the groups tell us who?</p>
<div data-fig="slices"></div>
<p>The four groups of k-means are very different: 39%, 50%, 70% and 94% came back. So they do say something, and it would look good in a report. But compare them with something simple: sort all customers by component 1 (size), and cut the line into four equal <b>slices</b>. 34%, 55%, 75%, 92%. With the measure of K3 (how often is a returning customer ranked higher?), k-means has 0.741 and the slices have <b>0.762</b>. And the score itself, without any cut, has 0.775.</p>
<p>Why does cutting hurt? Two customers on both sides of a border are nearly twins, and the groups say that they are different. Two customers at the ends of one group are very different, and the groups say that they are the same.</p>
<p class="key">Where there are no gaps, each border throws information away. Groups are for people. Forecasts should use the numbers.</p>
<div data-run="8"></div>
<div data-ask="17"></div>` },
    { id: 'names', lens: 'sc', title: 'Four letters, not 4,220', html: R`
<p>And people need groups. Marketing cannot write 4,220 different letters, and a warehouse cannot have a rule for each customer. For this purpose, four groups are fine. They need not be natural, as long as you are able to describe them:</p>
<div data-fig="profile"></div>
<p>There are 925 regulars, 22% of all customers, and they bring 71% of the money (S3 showed you such a curve). 94% of them come back. They need a person who calls them, not a discount. The group "many of one thing" is interesting, with 23 pieces per line, cheap goods and 12 products. These may be weddings or market sellers, so offer them a price for whole boxes.</p>
<p>Companies often use only three columns for this: how long ago, how often, how much. It is called <b>RFM</b> (recency, frequency, monetary value). A team in London did it with this same shop and k-means, one year later. {{rfm}} Our component 1 is nearly the same thing: rest, orders and value have large loadings.</p>
<p>So how many groups should you make? Now this question has an answer. A group is a drawer for a <b>decision</b>. If you do the same thing for two groups, make them one. If you have three different letters, you need three groups, not the number that a curve has suggested. The number comes from what you want to do, and not from the data.</p>
<div data-ask="18"></div>
<div data-ask="19"></div>` },
    { id: 'report', lens: 'sc', title: 'Three letters', html: R`
<p>Three letters. In all of them, a method without a question has given an answer, and somebody has believed it.</p>
<p>An agency has sent a report with a price of 20,000 pounds: "Our artificial intelligence has discovered the five types of your customers. The differences are highly significant (p &lt; 0.0001)." Your boss asks what you think.</p>
<div data-essay="0"></div>
<p>The marketing team says: "If the groups are not real, we stop the project with the four letters."</p>
<div data-essay="1"></div>
<p>And a colleague is happy: "I did a PCA of our 30 supplier numbers, and the first component explains 98%! So we need only one number to judge a supplier."</p>
<div data-essay="2"></div>` },
    { id: 'drill7', lens: 'sc', title: 'Practice: groups for decisions', html: '<div data-drills="28-31"></div>' }],
  mine: [[R`Explain it`, R`Explain why k-means always finds groups, also where there are none, and how a cloud without groups helps you to notice it. Use a stick that you cut into three parts.`], [R`Use it`, R`Divide the people or places that you know into three groups for a decision. Are there gaps between the groups, or did you cut a line? What would you do differently for each group?`], [R`Doubt it`, R`An agency shows five types of customers, "highly significant". Say in two sentences why the test proves nothing, and which data could show that the types are useful.`]],
  asks: [
    { q: 'Why logarithms before anything else?', opts: [['The values cover many sizes, and squares would only see the giants', '319,471 pounds against a typical 674.'], ['Because PCA cannot use large numbers', 'It can. It just does what the squares say.'], ['To hide the names of the customers', 'There are no names in the table.']] },
    { q: 'The six eigenvalues add up to 6. One of them is 0.2. What does this say?', opts: [['This component holds less than an average column', 'An average column has the variance 1.'], ['The component is wrong', 'Small components are as correct as large ones.'], ['20% of the variance', '0.2 of 6 is 3.3%.']] },
    { q: 'Where on the map is a customer with one single order of 2,000 cheap paper straws?', opts: [['On the left, at the top', 'Small size, but many pieces in one line.'], ['On the right, at the bottom', 'This would be a large customer with small lots.'], ['In the middle', 'His lot is very unusual.']] },
    { q: 'You want to forecast the sales of a product from its price. Which line do you take?', opts: [['Regression', 'There is a question, and one column is the answer.'], ['PCA', 'It treats both columns the same.'], ['It does not matter', 'With r = 0.7, the slopes are 0.7 and 1.']] },
    { q: 'You change one column from kilometers to meters and do not standardize. What happens to PCA?', opts: [['This column gets a million times as much variance', '1,000 squared. It will be the first component.'], ['Nothing, the data are the same', 'The squares are not.'], ['The components only get another name', 'Their directions change completely.']] },
    { q: '20 sensors of a machine. Component 20 had always almost no variance. Today its score is large. What do you do?', opts: [['Look at the machine', 'A law that always held is broken.'], ['Nothing, it explains only 0.1%', 'That is exactly why a movement is remarkable.'], ['Leave out component 20', 'You would throw away the alarm.']] },
    { q: 'You minimize the sum of the normal distances, not squared, on a line. Where is the best center?', opts: [['At the median', 'You know it from the newsvendor and from K6: absolute errors love the median.'], ['At the mean', 'Only for squares.'], ['In the middle between the smallest and the largest', 'This would make the largest distance small.']] },
    { q: 'A center has no points at all after "Sort". What now?', opts: [['Put it somewhere else, for example on the point that is farthest away', 'The programs do this silently. groups.py, too.'], ['Its mean is 0', 'A mean of nothing does not exist.'], ['k-means has proved that k − 1 groups are right', 'It was only a bad start.']] },
    { q: 'You go from 4 to 5 groups. What happens to the best sum inside the groups?', opts: [['It falls, or stays the same', 'You could always put the fifth center on one point.'], ['It may rise', 'Not the best one. A bad start may give a worse result.'], ['It falls only if there are really 5 groups', 'It always falls. This is the whole problem.']] },
    { q: 'In the proof, why is it important that W falls and does not only change?', opts: [['So that no division can come back', 'Otherwise it could go round in a circle for ever.'], ['So that it becomes zero', 'It almost never does.'], ['So that the best division is found', 'This is not proved, and not true.']] },
    { q: 'How can you leave the bad end of the four points?', opts: [['Start again with other centers', 'A start with one point on the left and one on the right finds W = 1.'], ['Do more rounds', 'Nothing changes any more.'], ['Use more decimals', 'The numbers are exact already.']] },
    { q: 'Why does k-means++ not simply take the farthest point as the next center?', opts: [['One crazy point far away would always become a center', 'With chances, a group of many far points usually wins.'], ['It would be too slow', 'It would be just as fast.'], ['The farthest point does not exist', 'It does, and that is the danger.']] },
    { q: 'A stick is cut into 3 equal parts. How large is the sum of the squares inside, compared with the whole stick?', opts: [['1/9', 'Each part has a third of the length, so a ninth of the variance.'], ['1/3', 'Squares!'], ['0', 'Only if each point is its own group.']] },
    { q: 'The gap for k = 1 is always about 0. Why?', opts: [['With one group, W is only the variance, and both tables have the same', 'We made the cloud this way.'], ['One group is always wrong', 'For our shop it is the best answer.'], ['The logarithm of 1 is 0', 'True, but the reason is the equal variance.']] },
    { q: 'Two halves agree perfectly for k = 2. Which check is still missing?', opts: [['The same test with a cloud without groups', 'A long cloud is always cut at the same place.'], ['The same test with k = 3', 'It says nothing about k = 2.'], ['None', 'Stable is not the same as real.']] },
    { q: 'Groups were made with value, orders and rest. With which column may you test them?', opts: [['Whether the customer complained in the following year', 'k-means has not seen it.'], ['The value, because it is the most important', 'It made the groups.'], ['The value per order', 'It is calculated from two columns that made the groups.']] },
    { q: 'Your warehouse data have two long, thin groups next to each other. What will k-means (k = 2) probably do?', opts: [['Cut across both', 'The long direction has more variance, and that is all it sees.'], ['Find them', 'Only if they are far apart, compared with their length.'], ['Give an error message', 'It never does.']] },
    { q: 'Why is the uncut score better for the forecast than four slices of it?', opts: [['Inside a slice, it still knows who is larger', 'A slice treats its smallest and its largest customer the same.'], ['It uses more columns', 'Both use the same component.'], ['It is only luck', 'Cutting always loses information.']] },
    { q: 'Marketing has three letters, the curve says five groups. How many groups do you make?', opts: [['Three', 'A group without its own decision is only work.'], ['Five', 'Two of them would get the same letter.'], ['As many as customers', 'Then you would need 4,220 letters.']] },
    { q: '"Regulars" and "Middle" look very different in the table. Does this prove that they are real types?', opts: [['No. The table shows only that k-means has cut there', 'Next to the border, people of both groups are nearly the same.'], ['Yes, 3,055 pounds against 856', 'The method made this difference.'], ['Yes, because there are more than 900 people in each group', 'Large groups can be invented, too.']] }],
  essays: [
    { q: 'What do you write to your boss about the report of the agency? What would you ask them?', min: 70, answer: 'Dear boss, please do not pay yet. The report may be nicely made, but its two main sentences prove nothing. First: "five types were discovered". The usual method (k-means) gives five groups whenever you ask for five, even from random points. I tried it with our data. I made a cloud of invented customers without any groups, and the method divided them just as well as our real ones. Our customers form one cloud, from small to large, with no gaps. Second: "highly significant". The groups were made by looking at the purchases, and then tested with the same purchases. With random numbers I get a difference of more than 20 standard errors in this way, every time. I would ask three questions. How much better are your five groups than groups in a cloud without groups? If you divide the customers into two halves, do you find the same five types twice? And can the types tell us something that you have not used, for example who came back in the following year? In my test, a simple sorting by size did this better than groups from k-means. Groups can still be useful for our letters. But we can make them ourselves in one afternoon.', points: ['k-means always gives k groups', 'The test used the same data that made the groups', 'Ask for a comparison with a cloud, two halves, and the next year', 'Groups can still be useful, but are cheap'] },
    { q: 'Answer the marketing team. Why should they go on, and what should they change?', min: 60, answer: 'Dear colleagues, please do not stop. "Not real" only means that nature did not draw the borders. We draw them, and that is allowed. T-shirts have the sizes S, M and L, although people have all sizes. The only question is if your letters help. The groups do say something: of the small customers, about a third came back in the next year, of the regulars more than 90%. So it makes sense to write to them differently. I would change three things. First, let the letters decide the number of groups. If you have three letters, make three groups. Second, use simple borders that everybody understands, such as the number of orders and the days since the last one. They work about as well as the ones of the computer. A person who is near a border can get either letter, and that is no disaster. Third, test the letters. In each group, choose some customers by a coin who get no letter. After three months we compare. Only then do we know if the letter has changed anything.', points: ['Useful is not the same as real', 'The number of letters decides the number of groups', 'Simple borders', 'Test the letters with a random part without a letter'] },
    { q: 'Answer your happy colleague. What do you suspect behind the 98%, and what should he do next?', min: 50, answer: 'Dear colleague, 98% sounds too good, and I once made the same mistake. Please look at the loadings of your first component. I suspect that one of them is nearly 1 and all others nearly 0. Then your component is simply the column with the largest numbers, perhaps the sales in pounds, next to percentages and days. PCA works with squares, so it runs after large numbers. Please do two things: take logarithms where the values cover many sizes, and give each column the standard deviation 1. In my table with customers, the first component fell from 99.96% to 46%. And even if one component explains much, it is not a judgement. It says in which direction the suppliers differ most. This may be their size. It does not know that a late delivery is bad. If you want to judge suppliers, first decide what is important, and give it a weight. The method from S15 is made for this. PCA can help you before that: it shows which of the 30 numbers say the same thing.', points: ['Look at the loadings: probably one column with large numbers', 'Logarithms and standard deviation 1', 'Largest variance is not the same as important', 'Judging needs weights from people'] }],
  runs: [
    { files: 1, task: 'Find the principal components of the six columns, and the place of each customer on them (the scores).', start: IMP + R`from groups import *

U, s, V = np.linalg.svd(Z, full_matrices=False)
V = V * np.sign(V[:, 0])[:, None]                       # choose the sign: value counts as plus
share =            
S =       
print(pd.DataFrame(V.T.round(2), X.columns, [f"no. {i}" for i in range(1, 7)]))
print("share:", share.round(3))
print("variance of the scores:", S.var(axis=0).round(2))
print("correlation of score 1 and 2:", abs(np.corrcoef(S[:, 0], S[:, 1])[0, 1]).round(6))`, check: R`
assert abs(share[0] - .461) < .001 and S.shape == Z.shape and abs(np.corrcoef(S[:, 0], S[:, 1])[0, 1]) < 1e-6, "The share uses squares. The scores are the shadows of the rows: Z @ V.T"`, hint: '<code>s ** 2 / (s ** 2).sum()</code> and <code>Z @ V.T</code>', answer: IMP + R`from groups import *

U, s, V = np.linalg.svd(Z, full_matrices=False)
V = V * np.sign(V[:, 0])[:, None]                       # choose the sign: value counts as plus
share = s ** 2 / (s ** 2).sum()
S = Z @ V.T
print(pd.DataFrame(V.T.round(2), X.columns, [f"no. {i}" for i in range(1, 7)]))
print("share:", share.round(3))
print("variance of the scores:", S.var(axis=0).round(2))
print("correlation of score 1 and 2:", abs(np.corrcoef(S[:, 0], S[:, 1])[0, 1]).round(6))`, done: 'Two directions hold 71%. The scores have no correlation with each other: this is what right angles mean here.' },
    { files: 1, task: 'Now do it wrong. Take the raw columns, without logarithms and without standardizing. Only subtract the mean.', start: IMP + R`from groups import *

raw = pd.DataFrame({"value": b["value"], "orders": b.orders, "products": b.products,
                    "price": b["value"] / b.pieces, "lot": b.pieces / b.lines, "rest": b.rest})
R =         
s, V = np.linalg.svd(R.to_numpy(), full_matrices=False)[1:]
print(f"first component: {s[0] ** 2 / (s ** 2).sum():.2%} of the variance")
print(pd.Series(abs(V[0]).round(4), raw.columns).to_string())
top = R["value"] ** 2 / (R["value"] ** 2).sum()
print(f"one single customer: {top.max():.0%} of the variance of the value")`, check: R`
assert abs(R.mean()).max() < 1e-6 and s[0] ** 2 / (s ** 2).sum() > .999, "Subtract the mean of each column"`, hint: '<code>raw - raw.mean()</code>', answer: IMP + R`from groups import *

raw = pd.DataFrame({"value": b["value"], "orders": b.orders, "products": b.products,
                    "price": b["value"] / b.pieces, "lot": b.pieces / b.lines, "rest": b.rest})
R = raw - raw.mean()
s, V = np.linalg.svd(R.to_numpy(), full_matrices=False)[1:]
print(f"first component: {s[0] ** 2 / (s ** 2).sum():.2%} of the variance")
print(pd.Series(abs(V[0]).round(4), raw.columns).to_string())
top = R["value"] ** 2 / (R["value"] ** 2).sum()
print(f"one single customer: {top.max():.0%} of the variance of the value")`, done: '99.96% explained, and nothing understood. The first component is the column with the largest numbers, and a third of it is one single customer.' },
    { files: 1, task: 'The last component has almost no variance. Write it as a formula in the original columns.', start: IMP + R`from groups import *

V = np.linalg.svd(Z, full_matrices=False)[2]
last =                                 # from standardized columns back to logarithms
last = last / last[0]
print(pd.Series(last.round(2), X.columns).to_string())
rule = X["value"] - X["price"] - X["lot"] - np.log(b["lines"])
print("largest value of  log(value) - log(price) - log(lot) - log(lines):", abs(rule).max().round(9))`, check: R`
assert abs(last[3] + 1) < .1 and abs(last[4] + 1) < .1, "Divide the last row of V by the standard deviations"`, hint: '<code>V[-1] / X.std(ddof=0).to_numpy()</code>', answer: IMP + R`from groups import *

V = np.linalg.svd(Z, full_matrices=False)[2]
last = V[-1] / X.std(ddof=0).to_numpy()                # from standardized columns back to logarithms
last = last / last[0]
print(pd.Series(last.round(2), X.columns).to_string())
rule = X["value"] - X["price"] - X["lot"] - np.log(b["lines"])
print("largest value of  log(value) - log(price) - log(lot) - log(lines):", abs(rule).max().round(9))`, done: 'value = price · lot · lines. The table contained a law, and the smallest component found it. (The number of different products stands here for the number of lines.)' },
    { files: 1, task: 'Write the two steps of k-means: go to the nearest center, and move each center to the mean of its group.', start: IMP + R`from groups import *

rng = np.random.default_rng(3)
C = Z[rng.choice(len(Z), 4, replace=False)]              # four customers are the first centers
history = []
for r in range(60):
    d = ((Z[:, None, :] - C[None, :, :]) ** 2).sum(axis=2)     # squared distance of each customer to each center
    group =         
    history.append(float(d.min(axis=1).sum()))
    C = np.array([              for j in range(4)])
    if len(history) > 1 and history[-2] - history[-1] < 1e-9:
        break
for r in (0, 1, 2, 5, 10, len(history) - 1):
    print(f"round {r:2d}: {history[r]:9.1f}")
print("sizes", np.bincount(group).tolist(), "  best of 10 starts:", round(float(kmeans(Z, 4)[2]), 1))`, check: R`
assert all(a >= c - 1e-6 for a, c in zip(history, history[1:])) and history[-1] < 14000, "First argmin over the centers (axis=1), then the mean of the rows of each group (axis=0)"`, hint: '<code>d.argmin(axis=1)</code> and <code>Z[group == j].mean(axis=0)</code>', answer: IMP + R`from groups import *

rng = np.random.default_rng(3)
C = Z[rng.choice(len(Z), 4, replace=False)]              # four customers are the first centers
history = []
for r in range(60):
    d = ((Z[:, None, :] - C[None, :, :]) ** 2).sum(axis=2)     # squared distance of each customer to each center
    group = d.argmin(axis=1)
    history.append(float(d.min(axis=1).sum()))
    C = np.array([Z[group == j].mean(axis=0) for j in range(4)])
    if len(history) > 1 and history[-2] - history[-1] < 1e-9:
        break
for r in (0, 1, 2, 5, 10, len(history) - 1):
    print(f"round {r:2d}: {history[r]:9.1f}")
print("sizes", np.bincount(group).tolist(), "  best of 10 starts:", round(float(kmeans(Z, 4)[2]), 1))`, done: 'The sum falls in each round, and never rises. This is the proof of the lesson, in numbers.' },
    { files: 1, wait: 60, task: 'How often does one start reach the best result? Try 100 random starts and 100 starts with k-means++: first with eight invented groups that lie far apart, then with the customers.', start: IMP + R`from groups import *

rng = np.random.default_rng(0)

def run(P, C):
    for r in range(100):
        g, d = nearest(P, C)
        new = np.array([P[g == j].mean(axis=0) if (g == j).any() else P[d.argmax()] for j in range(len(C))])
        if np.allclose(new, C):
            break
        C = new
    return nearest(P, C)[1].sum() / P.size

far = np.vstack([c + rng.normal(size=(100, 6)) for c in rng.normal(size=(8, 6)) * 4])
for name, P in (("invented", far), ("customers", Z)):
    plain = np.array([run(P, P[rng.choice(len(P), 8, replace=False)]) for i in range(100)])
    plus = np.array([run(P,            ) for i in range(100)])
    best = min(plain.min(), plus.min())
    for start, w in (("random", plain), ("k-means++", plus)):
        print(f"{name:10s} {start:10s} best {w.min():.3f}   worst {w.max():.3f}   near the best (1%): {(w < best * 1.01).mean():.0%}")`, check: R`
assert len(plus) == 100 and plus.min() < .4, "Use the function spread_start of groups.py"`, hint: '<code>spread_start(P, 8, rng)</code>', answer: IMP + R`from groups import *

rng = np.random.default_rng(0)

def run(P, C):
    for r in range(100):
        g, d = nearest(P, C)
        new = np.array([P[g == j].mean(axis=0) if (g == j).any() else P[d.argmax()] for j in range(len(C))])
        if np.allclose(new, C):
            break
        C = new
    return nearest(P, C)[1].sum() / P.size

far = np.vstack([c + rng.normal(size=(100, 6)) for c in rng.normal(size=(8, 6)) * 4])
for name, P in (("invented", far), ("customers", Z)):
    plain = np.array([run(P, P[rng.choice(len(P), 8, replace=False)]) for i in range(100)])
    plus = np.array([run(P, spread_start(P, 8, rng)) for i in range(100)])
    best = min(plain.min(), plus.min())
    for start, w in (("random", plain), ("k-means++", plus)):
        print(f"{name:10s} {start:10s} best {w.min():.3f}   worst {w.max():.3f}   near the best (1%): {(w < best * 1.01).mean():.0%}")`, done: 'With real groups, a bad start is a disaster: the sum is up to four times too large. k-means++ doubles the chance of a good end. With the customers, all starts end almost equally well. This is a first hint: there is no clear answer to find.' },
    { files: 1, wait: 60, task: 'Are there real groups? Make a cloud without any groups, with the same means, variances and correlations. Compare both sums for each number of groups.', start: IMP + R`from groups import *

rng = np.random.default_rng(0)

def gap(P, name):
    print(name)
    for k in range(1, 7):
        w = kmeans(P, k, 5)[2]
        cloud = [kmeans(                    , k, 3)[2] for i in range(3)]
        print(f"  {k} groups: real {w / P.size:.3f}   cloud {np.mean(cloud) / P.size:.3f}   gap {np.log(np.mean(cloud) / w):6.3f}")
    return float(np.log(np.mean(cloud) / w))

customers = gap(Z, "4,220 customers")
centers = rng.normal(size=(4, 6)) * 1.6
invented = np.vstack([c + rng.normal(size=(500, 6)) for c in centers])
four = gap((invented - invented.mean(axis=0)) / invented.std(axis=0), "invented, with four real groups")`, check: R`
assert abs(customers) < .06 and four > .15, "Draw from a normal distribution with the mean and the covariance table of P, as many rows as P"`, hint: '<code>rng.multivariate_normal(P.mean(axis=0), np.cov(P.T), len(P))</code>', answer: IMP + R`from groups import *

rng = np.random.default_rng(0)

def gap(P, name):
    print(name)
    for k in range(1, 7):
        w = kmeans(P, k, 5)[2]
        cloud = [kmeans(rng.multivariate_normal(P.mean(axis=0), np.cov(P.T), len(P)), k, 3)[2] for i in range(3)]
        print(f"  {k} groups: real {w / P.size:.3f}   cloud {np.mean(cloud) / P.size:.3f}   gap {np.log(np.mean(cloud) / w):6.3f}")
    return float(np.log(np.mean(cloud) / w))

customers = gap(Z, "4,220 customers")
centers = rng.normal(size=(4, 6)) * 1.6
invented = np.vstack([c + rng.normal(size=(500, 6)) for c in centers])
four = gap((invented - invented.mean(axis=0)) / invented.std(axis=0), "invented, with four real groups")`, done: 'In the invented table the gap jumps until 4 groups. In the shop it stays near zero. The customers are one cloud.' },
    { files: 1, wait: 60, task: 'Second test: divide the customers into two halves, find the groups in each half, and let both answers sort all customers. Do they agree?', start: IMP + R`from groups import *

rng = np.random.default_rng(1)
cloud = rng.multivariate_normal(np.zeros(6), np.cov(Z.T), len(Z))      # no groups at all

def halves(P, k):
    mix = rng.permutation(len(P))
    one, two = mix[:len(P) // 2], mix[len(P) // 2:]
    A, B = kmeans(P[one], k, 5)[1], kmeans(P[two], k, 5)[1]            # only the centers
    return same(        , nearest(P, B)[0])

for k in range(2, 8):
    real, nothing = [np.mean([halves(P, k) for i in range(8)]) for P in (Z, cloud)]
    print(f"{k} groups: agreement for the customers {real:.2f}, for the cloud {nothing:.2f}")`, check: R`
assert 0 < real < 1 and halves(Z, 2) > .8, "Sort all rows of P with the centers A, as in the second argument"`, hint: '<code>nearest(P, A)[0]</code>', answer: IMP + R`from groups import *

rng = np.random.default_rng(1)
cloud = rng.multivariate_normal(np.zeros(6), np.cov(Z.T), len(Z))      # no groups at all

def halves(P, k):
    mix = rng.permutation(len(P))
    one, two = mix[:len(P) // 2], mix[len(P) // 2:]
    A, B = kmeans(P[one], k, 5)[1], kmeans(P[two], k, 5)[1]            # only the centers
    return same(nearest(P, A)[0], nearest(P, B)[0])

for k in range(2, 8):
    real, nothing = [np.mean([halves(P, k) for i in range(8)]) for P in (Z, cloud)]
    print(f"{k} groups: agreement for the customers {real:.2f}, for the cloud {nothing:.2f}")`, done: 'Two groups are found again and again, also in the cloud that has none! Stable is not the same as real.' },
    { task: 'A trap. 400 points without any groups. Cut them in two with k-means, and test the difference of the groups with the formula of T11.', start: IMP + R`rng = np.random.default_rng(5)

def cut(P):
    c = P[rng.choice(len(P), 2, replace=False)]
    for r in range(50):
        g = ((P[:, None] - c[None]) ** 2).sum(axis=2).argmin(axis=1)
        c = np.array([P[g == j].mean(axis=0) for j in (0, 1)])
    return g

def errors(x, g):                                       # difference of the means, in standard errors
    a, c = x[g == 0], x[g == 1]
    return abs(a.mean() - c.mean()) /                     

by_clusters, by_coin = [], []
for trial in range(400):
    P = rng.normal(size=(400, 2))                        # one round cloud
    by_clusters.append(max(errors(P[:, 0], g := cut(P)), errors(P[:, 1], g)))
    by_coin.append(errors(P[:, 0], rng.integers(0, 2, 400)))
print(f"groups by k-means: typically {np.median(by_clusters):.1f} standard errors, above 2 in {np.mean(np.array(by_clusters) > 2):.0%}")
print(f"groups by a coin:  typically {np.median(by_coin):.1f} standard errors, above 2 in {np.mean(np.array(by_coin) > 2):.0%}")`, check: R`
assert np.median(by_clusters) > 10 and .01 < np.mean(np.array(by_coin) > 2) < .12, "The root of the sum of both variances, each divided by its number"`, hint: '<code>np.sqrt(a.var() / len(a) + c.var() / len(c))</code>', answer: IMP + R`rng = np.random.default_rng(5)

def cut(P):
    c = P[rng.choice(len(P), 2, replace=False)]
    for r in range(50):
        g = ((P[:, None] - c[None]) ** 2).sum(axis=2).argmin(axis=1)
        c = np.array([P[g == j].mean(axis=0) for j in (0, 1)])
    return g

def errors(x, g):                                       # difference of the means, in standard errors
    a, c = x[g == 0], x[g == 1]
    return abs(a.mean() - c.mean()) / np.sqrt(a.var() / len(a) + c.var() / len(c))

by_clusters, by_coin = [], []
for trial in range(400):
    P = rng.normal(size=(400, 2))                        # one round cloud
    by_clusters.append(max(errors(P[:, 0], g := cut(P)), errors(P[:, 1], g)))
    by_coin.append(errors(P[:, 0], rng.integers(0, 2, 400)))
print(f"groups by k-means: typically {np.median(by_clusters):.1f} standard errors, above 2 in {np.mean(np.array(by_clusters) > 2):.0%}")
print(f"groups by a coin:  typically {np.median(by_coin):.1f} standard errors, above 2 in {np.mean(np.array(by_coin) > 2):.0%}")`, done: 'More than 20 standard errors, from nothing. You looked for a difference first, and then you tested it with the same data.' },
    { files: 1, task: 'Which division tells you more about the next year? Four groups from k-means, or four equal slices of the first component?', start: IMP + R`from groups import *

V = np.linalg.svd(Z, full_matrices=False)[2]
size = Z @ V[0] * np.sign(V[0, 0])                       # score on the first component
came = (b["next"] > 0).to_numpy()

def auc(score):                                          # K3: how often is a returning customer ranked higher?
    r = pd.Series(score).rank().to_numpy()
    return (r[came].sum() - came.sum() * (came.sum() + 1) / 2) / (came.sum() * (~came).sum())

ways = {"k-means, 4 groups": kmeans(Z, 4, 20)[0],
        "4 slices of component 1":                ,
        "4 slices of the value": pd.qcut(b["value"].rank(method="first"), 4, labels=False).to_numpy()}
result = {}
for name, g in ways.items():
    back = pd.Series(came).groupby(g).mean()             # share of each group that came back
    result[name] = auc(back[g].to_numpy())
    print(f"{name:24s} came back: {', '.join(f'{v:.0%}' for v in sorted(back))}   AUC {result[name]:.3f}")
print(f"component 1, not cut at all: AUC {auc(size):.3f}")`, check: R`
assert result["4 slices of component 1"] > .755, "pd.qcut cuts a column into parts of equal size"`, hint: '<code>pd.qcut(size, 4, labels=False)</code>', answer: IMP + R`from groups import *

V = np.linalg.svd(Z, full_matrices=False)[2]
size = Z @ V[0] * np.sign(V[0, 0])                       # score on the first component
came = (b["next"] > 0).to_numpy()

def auc(score):                                          # K3: how often is a returning customer ranked higher?
    r = pd.Series(score).rank().to_numpy()
    return (r[came].sum() - came.sum() * (came.sum() + 1) / 2) / (came.sum() * (~came).sum())

ways = {"k-means, 4 groups": kmeans(Z, 4, 20)[0],
        "4 slices of component 1": pd.qcut(size, 4, labels=False),
        "4 slices of the value": pd.qcut(b["value"].rank(method="first"), 4, labels=False).to_numpy()}
result = {}
for name, g in ways.items():
    back = pd.Series(came).groupby(g).mean()             # share of each group that came back
    result[name] = auc(back[g].to_numpy())
    print(f"{name:24s} came back: {', '.join(f'{v:.0%}' for v in sorted(back))}   AUC {result[name]:.3f}")
print(f"component 1, not cut at all: AUC {auc(size):.3f}")`, done: 'Simple slices win, and the scale without any cut is the best. Where there are no gaps, each cut throws something away.' }],
  drills: [
    /* Part 1: 0-4 */
    { s: 'From pounds to the standard scale', make: r => { const x = r.int(5, 900) * 10, m = r.int(55, 72) / 10, s = r.int(9, 16) / 10, v = (Math.log(x) - m) / s; return { q: `The logarithms of a column have the mean ${plain(m, 1)} and the standard deviation ${plain(s, 1)}. A customer has the value ${plain(x)}. What is his number in the standardized table? (Two decimals.)`, num: v, tol: .011, hint: '(ln x − mean) / standard deviation', steps: [`$\\ln ${plain(x)} = ${plain(Math.log(x), 3)}$`, `$(${plain(Math.log(x), 3)} - ${plain(m, 1)}) / ${plain(s, 1)} = ${plain(v, 3)}$`] }; } },
    { s: 'The place on a component', make: r => { const L = r.pick([[.6, .6, .53], [.7, .5, -.51], [.55, -.6, .58], [.8, .4, .45]]), z = [r.int(-25, 30) / 10, r.int(-25, 30) / 10, r.int(-25, 30) / 10], v = dotp(L, z); return { q: `A component has the loadings ${L.map(x => fmt(x, 2)).join('; ')}. A customer has the standardized numbers ${z.map(x => fmt(x, 1)).join('; ')}. What is his score? (Two decimals.)`, num: v, tol: .011, hint: 'Multiply number by number, and add.', steps: [`$${L.map((x, i) => `(${plain(x, 2)}) \\cdot (${plain(z[i], 1)})`).join(' + ')} = ${plain(v, 3)}$`] }; } },
    { s: 'How much do two axes show?', make: r => { const n = r.int(4, 9), a = r.int(20, Math.min(45, n * 7)) / 10, b = r.int(8, Math.min(18, Math.round((n - a) * 10 * .6))) / 10, v = 100 * (a + b) / n; return { q: `${n} columns, each with the variance 1. The first two eigenvalues are ${plain(a, 1)} and ${plain(b, 1)}. How many percent of the variance does a map with these two axes show?`, num: v, tol: .06, hint: `All eigenvalues together are ${n}.`, steps: [`$(${plain(a, 1)} + ${plain(b, 1)}) / ${n} = ${plain(v, 2)}\\%$`] }; } },
    { s: 'How well is a column shown?', make: r => { const a = r.int(20, 40) / 10, b = r.int(8, 16) / 10, l = r.int(5, Math.floor(100 / root(a) * .8)) / 100, m = r.int(1, Math.floor(100 * root((1 - a * l * l) / b) * .9)) / 100, v = 100 * (a * l * l + b * m * m); return { q: `The first two components have the variances ${plain(a, 1)} and ${plain(b, 1)}. A column (variance 1) has the loadings ${l} and ${m} on them. How many percent of this column does the map show?`, num: v, tol: .06, hint: 'Variance of the component · loading², for both, then add.', steps: [`$${plain(a, 1)} \\cdot ${l}^2 + ${plain(b, 1)} \\cdot ${m}^2 = ${plain(v / 100, 4)}$`, `So ${plain(v, 2)}%`] }; } },
    { s: 'Back from the map', make: r => { const s = [r.int(-40, 60) / 10, r.int(-30, 40) / 10], l = [r.int(10, 60) / 100, r.int(-70, 75) / 100], v = dotp(s, l); return { q: `A customer has the scores ${fmt(s[0], 1)} and ${fmt(s[1], 1)}. The column "orders" has the loadings ${fmt(l[0], 2)} and ${fmt(l[1], 2)}. Which standardized number of orders does the map say for him? (Two decimals.)`, num: v, tol: .011, hint: 'Two layers of T16: score · loading, added', steps: [`$(${plain(s[0], 1)}) \\cdot (${plain(l[0], 2)}) + (${plain(s[1], 1)}) \\cdot (${plain(l[1], 2)}) = ${plain(v, 3)}$`] }; } },
    /* Part 2: 5-8 */
    { s: 'Two columns, one correlation', make: r => { const c = r.pick([-1, 1]) * r.int(5, 98) / 100, v = 100 * (1 + Math.abs(c)) / 2; return { q: `Two standardized columns have the correlation ${fmt(c, 2)}. How many percent of the variance does the first component hold?`, num: v, tol: .06, hint: 'The eigenvalues are 1 + |r| and 1 − |r|.', steps: [`$(1 + ${Math.abs(c)}) / 2 = ${plain(v, 2)}\\%$`] }; } },
    { s: 'Three lines', make: r => { const c = r.int(20, 95) / 100, k = r.int(0, 2), v = [c, 1, 1 / c][k]; return { q: `Two standardized columns have the correlation ${c}. What is the slope of the line ${['of the regression that forecasts y from x', 'of the first principal component', 'that you get from the regression of x on y, drawn in the same picture'][k]}? (Two decimals.)`, num: v, tol: .011, hint: 'The three slopes are r, 1 and 1/r.', steps: [[`$r = ${c}$`, 'Both columns have the same weight, so the slope is 1.', `$1 / ${c} = ${plain(1 / c, 3)}$`][k]] }; } },
    { s: 'The power of a unit', make: r => { const a = r.int(2, 30), b = r.int(2, 30), [u, w, f] = r.pick([['meters', 'centimeters', 100], ['kilograms', 'grams', 1000], ['hours', 'minutes', 60], ['weeks', 'days', 7], ['meters', 'decimeters', 10]]), v = 100 * a * a * f * f / (a * a * f * f + b * b); return { q: `Column A is in ${u}, with the standard deviation ${a}. Column B has the standard deviation ${b}. You write A in ${w}. How many percent of the total variance does A have now?`, num: v, tol: .011, hint: `The standard deviation becomes ${f} times as large.`, steps: [`Variance of A: $(${a} \\cdot ${f})^2 = ${(a * f) ** 2}$`, `$${(a * f) ** 2} / (${(a * f) ** 2} + ${b * b}) = ${plain(v, 3)}\\%$`] }; } },
    { s: 'How far from the line?', make: r => { const [a, b, c] = r.pick([[3, 4, 5], [4, 3, 5], [5, 12, 13], [12, 5, 13], [1, 0, 1]]), x = r.int(-9, 12), y = r.int(-9, 12), v = Math.abs(a * y - b * x) / c; return { q: `A component goes through the origin in the direction $(${a}, ${b})$. How far is the point $(${x}, ${y})$ from this line, at a right angle? (Two decimals.)`, num: v, tol: .011, hint: 'Squared length minus squared shadow, then the root', steps: [`Shadow: $(${a} \\cdot (${x}) + ${b} \\cdot (${y})) / ${c} = ${plain((a * x + b * y) / c, 3)}$`, `$\\sqrt{${x * x + y * y} - ${plain(((a * x + b * y) / c) ** 2, 3)}} = ${plain(v, 3)}$`] }; } },
    /* Part 3: 9-13 */
    { s: 'To which center?', make: r => { let p, C, d; do { p = [r.int(0, 20), r.int(0, 20)]; C = Array.from({ length: 3 }, () => [r.int(0, 20), r.int(0, 20)]); d = C.map(c => (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2); } while (new Set(d).size < 3); const m = Math.min(...d); return { q: `The centers are A(${C[0].join(', ')}), B(${C[1].join(', ')}) and C(${C[2].join(', ')}). The point (${p.join(', ')}) goes to the nearest one. What is its <b>squared</b> distance to it?`, num: m, tol: .001, hint: 'Calculate all three squared distances.', steps: [`A: ${d[0]}, B: ${d[1]}, C: ${d[2]}`, `The smallest one is ${m}, so ${'ABC'[d.indexOf(m)]}.`] }; } },
    { s: 'Where does the center go?', make: r => { const n = r.int(3, 5), P = Array.from({ length: n }, () => [r.int(0, 30), r.int(0, 30)]), k = r.int(0, 1), v = mean(P.map(p => p[k])); return { q: `A group has the points ${P.map(p => `(${p.join(', ')})`).join(' ')}. What is the <b>${['first', 'second'][k]}</b> number of its new center? (Two decimals.)`, num: v, tol: .011, hint: 'The mean of this coordinate', steps: [`$(${P.map(p => p[k]).join(' + ')}) / ${n} = ${plain(v, 3)}$`] }; } },
    { s: 'One full round', make: r => { let X, c; do { X = Array.from({ length: 6 }, () => r.int(0, 40)).sort((a, b) => a - b); c = [r.int(0, 15), r.int(20, 40)]; } while (X.some(x => 2 * x === c[0] + c[1]) || !X.some(x => 2 * x > c[0] + c[1]) || !X.some(x => 2 * x < c[0] + c[1])); const A = X.filter(x => 2 * x < c[0] + c[1]), B = X.filter(x => 2 * x > c[0] + c[1]), k = r.int(0, 1), G = [A, B][k]; return { q: `Six orders: ${X.join(', ')}. The centers are ${c[0]} and ${c[1]}. Do one round (sort, then move). Where is the <b>${['lower', 'upper'][k]}</b> center now? (Two decimals.)`, num: mean(G), tol: .011, hint: `The border is in the middle: ${(c[0] + c[1]) / 2}.`, steps: [`Groups: {${A.join(', ')}} and {${B.join(', ')}}`, `Mean of {${G.join(', ')}}: ${plain(mean(G), 3)}`] }; } },
    { s: 'The sum inside', make: r => { const A = Array.from({ length: 3 }, () => r.int(0, 15)), B = Array.from({ length: 3 }, () => r.int(25, 45)), w = G => sum(G.map(x => (x - mean(G)) ** 2)), v = w(A) + w(B); return { q: `Two groups: {${A.join(', ')}} and {${B.join(', ')}}. Each center is the mean of its group. What is W, the sum of the squared distances? (Two decimals.)`, num: v, tol: .02, hint: 'Means first, then the squares', steps: [`Means: ${plain(mean(A), 3)} and ${plain(mean(B), 3)}`, `$${plain(w(A), 3)} + ${plain(w(B), 3)} = ${plain(v, 3)}$`] }; } },
    { s: 'What do the groups explain?', make: r => { const t = r.int(20, 900) * 10, w = Math.round(t * r.int(5, 90) / 100), v = 100 * (1 - w / t); return { q: `The sum of the squares around the common mean is ${plain(t)}. Inside the groups it is ${plain(w)}. How many percent do the groups explain?`, num: v, tol: .06, hint: 'Between = all − inside', steps: [`$(${plain(t)} - ${plain(w)}) / ${plain(t)} = ${plain(v, 2)}\\%$`] }; } },
    /* Part 4: 14-18 */
    { s: 'What does a move save?', make: r => { const n = r.int(3, 60), a = [r.int(0, 20), r.int(0, 20)], d = [r.int(-6, 6), r.int(1, 6)], b = [a[0] + d[0], a[1] + d[1]], v = n * (d[0] ** 2 + d[1] ** 2); return { q: `A group has ${n} points and the mean (${b.join(', ')}). Its center was at (${a.join(', ')}). By how much does W fall when the center moves to the mean?`, num: v, tol: .001, hint: 'n · squared distance between the old center and the mean', steps: [`$${n} \\cdot (${d[0] ** 2} + ${d[1] ** 2}) = ${v}$`] }; } },
    { s: 'The bad end', make: r => { const L = r.int(4, 40), h = r.int(1, 3), v = (L / h) ** 2; return { q: `Four points: (0, 0), (0, ${h}), (${L}, 0), (${L}, ${h}). The best division is left and right. k-means ends with below and above. How many times as large is its W?`, num: v, tol: .06, hint: 'Each point has the distance h/2 in the good case, L/2 in the bad one.', steps: [`Good: $4 \\cdot ${plain(h / 2, 1)}^2 = ${plain(h * h, 0)}$`, `Bad: $4 \\cdot ${plain(L / 2, 1)}^2 = ${plain(L * L, 0)}$`, `Factor: ${plain(v, 2)}`] }; } },
    { s: 'The chance of a point', make: r => { const n = r.int(3, 5), D = Array.from({ length: n }, () => r.int(1, 20)), v = 100 * D[0] ** 2 / sum(D.map(x => x * x)); return { q: `k-means++ looks for the next center. The distances of ${n} points to the nearest center are ${D.join(', ')}. What is the chance of the <b>first</b> of these points, in percent?`, num: v, tol: .06, hint: 'Its squared distance / sum of all squared distances', steps: [`Squares: ${D.map(x => x * x).join(', ')}`, `$${D[0] ** 2} / ${sum(D.map(x => x * x))} = ${plain(v, 2)}\\%$`] }; } },
    { s: 'How many starts?', make: r => { const p = r.pick([5, 8, 10, 15, 20, 25, 30, 40, 50]), q = r.pick([90, 95, 99]), v = Math.log(1 - q / 100) / Math.log(1 - p / 100); return { q: `One start finds the best division with a chance of ${p}%. How many starts do you need so that at least one of them finds it with a chance of ${q}% or more?`, num: Math.ceil(v - 1e-9), tol: .01, hint: `All of them fail: ${plain(1 - p / 100, 2)}ⁿ ≤ ${plain(1 - q / 100, 2)}`, steps: [`$n \\ge \\frac{\\ln ${plain(1 - q / 100, 2)}}{\\ln ${plain(1 - p / 100, 2)}} = ${plain(v, 2)}$`, `So ${Math.ceil(v - 1e-9)} starts`] }; } },
    { s: 'The price of joining two groups', make: r => { const a = r.int(2, 60), b = r.int(2, 60), d = r.int(1, 12), v = a * b / (a + b) * d * d; return { q: `Two groups with ${a} and ${b} points become one. Their means have the distance ${d}. By how much does W grow? (One decimal.)`, num: v, tol: .06, hint: 'n₁·n₂/(n₁ + n₂) · d²', steps: [`$\\frac{${a} \\cdot ${b}}{${a + b}} \\cdot ${d}^2 = ${plain(v, 2)}$`] }; } },
    /* Part 5: 19-22 */
    { s: 'A stick without groups', make: r => { const k = r.int(2, 12), W = r.int(5, 90) * 100, v = W / k / k; return { q: `Points lie evenly on a line, without any groups. The sum of the squares around the mean is ${plain(W)}. You cut the line into ${k} equal parts. What is W inside the parts? (One decimal.)`, num: v, tol: .06, hint: 'W falls to 1/k².', steps: [`$${plain(W)} / ${k}^2 = ${plain(v, 2)}$`] }; } },
    { s: 'The gap', make: r => { const a = r.int(200, 900), b = Math.round(a * r.int(60, 101) / 100), v = Math.log(a / b); return { q: `W of the real table: ${b}. W of the cloud without groups: ${a}. What is the gap? (Three decimals.)`, num: v, tol: .0011, hint: 'ln(cloud) − ln(real)', steps: [`$\\ln(${a} / ${b}) = ${plain(v, 4)}$`] }; } },
    { s: 'All pairs', make: r => { const A = Array.from({ length: r.int(2, 4) }, () => r.int(2, 40)), n = sum(A), v = sum(A.map(x => x * (x - 1) / 2)); return { q: `${n} customers are in groups of ${A.join(', ')}. How many pairs of customers are in the <b>same</b> group?`, num: v, tol: .001, hint: 'n(n − 1)/2 for each group', steps: [`$${A.map(x => x * (x - 1) / 2).join(' + ')} = ${v}$`] }; } },
    { s: 'Do two answers agree?', make: r => { const n = 5; let A, B; do { A = Array.from({ length: n }, () => r.int(1, 2)); B = Array.from({ length: n }, () => r.int(1, 2)); } while (new Set(A).size < 2 || new Set(B).size < 2); let c = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if ((A[i] === A[j]) === (B[i] === B[j])) c++; return { q: `Two methods sort five customers. Method A: groups ${A.join(', ')}. Method B: groups ${B.join(', ')}. For how many of the 10 pairs do they agree (both say "same group", or both say "not the same")?`, num: c, tol: .001, hint: 'The numbers of the groups do not count, only "together or not".', steps: [`Together in A: ${pairs(A)}`, `Together in B: ${pairs(B)}`, `Agreement in ${c} of 10 pairs`] }; } },
    /* Part 6: 23-27 */
    { s: 'So many standard errors', make: r => { const a = r.int(20, 90), d = r.int(1, 30), s = r.int(3, 20), t = r.int(3, 20), n = r.int(3, 40) * 10, m = r.int(3, 40) * 10, v = d / root(s * s / n + t * t / m); return { q: `Group 1: ${n} people, mean ${a + d}, standard deviation ${s}. Group 2: ${m} people, mean ${a}, standard deviation ${t}. How many standard errors is the difference? (One decimal.)`, num: v, tol: .06, hint: 'Difference / √(s₁²/n₁ + s₂²/n₂)', steps: [`Standard error: $\\sqrt{${s}^2/${n} + ${t}^2/${m}} = ${plain(root(s * s / n + t * t / m), 4)}$`, `$${d} / ${plain(root(s * s / n + t * t / m), 4)} = ${plain(v, 2)}$`] }; } },
    { s: 'Cut a normal cloud', make: r => { const s = r.int(2, 60), v = 2 * s * root(2 / Math.PI); return { q: `A column is normal, with the standard deviation ${s} and no groups. You cut it at the mean. The upper half has its mean 0.798 standard deviations above the middle, the lower half as far below. How large is the difference of the two means? (One decimal.)`, num: v, tol: .06, hint: '2 · 0.798 · σ', steps: [`$2 \\cdot 0.798 \\cdot ${s} = ${plain(v, 2)}$`] }; } },
    { s: 'Explained by nothing', make: r => { const d = r.int(1, 30), v = 100 * 2 / Math.PI / d; return { q: `A round normal cloud with ${d} ${d === 1 ? 'column' : 'columns'} has no groups. If you cut it in the middle, one column loses 63.7% of its variance. How many percent of <b>all</b> variance do the two groups "explain"?`, num: v, tol: .06, hint: 'All columns have the same variance.', steps: [`$63.7\\% / ${d} = ${plain(v, 2)}\\%$`] }; } },
    { s: 'One of many columns', make: r => { const n = r.int(3, 40), a = r.pick([1, 5, 10]), v = 100 * (1 - (1 - a / 100) ** n); return { q: `Two groups were made by a coin. You compare ${n} independent columns, each with the level ${a}%. What is the chance that at least one column looks "significant", in percent?`, num: v, tol: .06, hint: `1 − ${plain(1 - a / 100, 2)}ⁿ (T11)`, steps: [`$1 - ${plain(1 - a / 100, 2)}^{${n}} = ${plain(v, 2)}\\%$`] }; } },
    { s: 'Give a column more weight', make: r => { const x = [r.int(-20, 20) / 10, r.int(-20, 20) / 10], c = [r.int(-20, 20) / 10, r.int(-20, 20) / 10], w = r.pick([2, 3, 4]), v = (w * (x[0] - c[0])) ** 2 + (x[1] - c[1]) ** 2; return { q: `The column "value" is ${w} times as important to you, so you multiply it by ${w}. A customer has the numbers (${fmt(x[0], 1)}; ${fmt(x[1], 1)}) for value and orders, a center has (${fmt(c[0], 1)}; ${fmt(c[1], 1)}), both before this step. What is the squared distance now? (Two decimals.)`, num: v, tol: .011, hint: `The difference in the first column is ${w} times as large, its square ${w * w} times.`, steps: [`$${w * w} \\cdot ${plain((x[0] - c[0]) ** 2, 2)} + ${plain((x[1] - c[1]) ** 2, 2)} = ${plain(v, 3)}$`] }; } },
    /* Part 7: 28-31 */
    { s: 'Write to this group?', make: r => { const n = r.int(2, 40) * 50, p = r.int(1, 12), m = r.int(10, 90), c = r.int(5, 40) / 10, v = n * (p / 100 * m - c); return { q: `A letter costs ${plain(c, 1)} pounds. In this group of ${plain(n)} customers, ${p}% <b>more</b> of them order because of the letter, and each such order brings a profit of ${m} pounds. How much do you win or lose with letters to the whole group?`, num: v, tol: .6, hint: 'n · (extra share · profit − cost)', steps: [`For one customer: $${plain(p / 100, 2)} \\cdot ${m} - ${plain(c, 1)} = ${plain(p / 100 * m - c, 2)}$`, `$\\cdot ${plain(n)} = ${plain(v, 0)}$`] }; } },
    { s: 'From which share is it worth it?', make: r => { const m = r.int(10, 200), c = r.int(5, 60) / 10, v = 100 * c / m; return { q: `A letter costs ${plain(c, 1)} pounds, and an extra order brings a profit of ${m} pounds. How many percent of the customers in a group must order because of the letter, so that you do not lose money? (Two decimals.)`, num: v, tol: .011, hint: 'cost / profit', steps: [`$${plain(c, 1)} / ${m} = ${plain(v, 3)}\\%$`] }; } },
    { s: 'Better than the average?', make: r => { const n = [r.int(2, 30) * 10, r.int(2, 30) * 10, r.int(2, 30) * 10], p = [r.int(10, 40), r.int(41, 70), r.int(71, 98)], a = dotp(n, p) / sum(n), v = p[2] / a; return { q: `Three groups with ${n.join(', ')} customers. Of them, ${p[0]}%, ${p[1]}% and ${p[2]}% came back. How many times as large as the average of all customers is the share in the third group? (Two decimals.)`, num: v, tol: .011, hint: 'The average needs weights.', steps: [`Average: $${plain(a, 3)}\\%$`, `$${p[2]} / ${plain(a, 3)} = ${plain(v, 3)}$`] }; } },
    { s: 'How often is he ranked higher?', make: r => { const A = [r.int(1, 20), r.int(1, 20)], B = [r.int(1, 20), r.int(1, 20)], v = 100 * (A[1] * B[0] + .5 * (A[0] * B[0] + A[1] * B[1])) / (sum(A) * sum(B)); return { q: `Two groups, "low" and "high". Of the customers who came back, ${A[0]} were in low and ${A[1]} in high. Of the others, ${B[0]} were in low and ${B[1]} in high. Take one customer of each kind by chance. How often is the one who came back in the higher group, in percent? (A tie counts one half.)`, num: v, tol: .06, hint: 'All pairs: high against low, plus half of the ties', steps: [`Higher: $${A[1]} \\cdot ${B[0]} = ${A[1] * B[0]}$. Ties: $${A[0]} \\cdot ${B[0]} + ${A[1]} \\cdot ${B[1]} = ${A[0] * B[0] + A[1] * B[1]}$`, `$(${A[1] * B[0]} + ${plain((A[0] * B[0] + A[1] * B[1]) / 2, 1)}) / ${sum(A) * sum(B)} = ${plain(v, 2)}\\%$`] }; } }],
  quiz: [
    { q: 'What are the scores of a PCA?', opts: [['The place of each row on the components', 'For us: the place of each customer on the map.'], ['Marks for good customers', 'A component does not know what is good.'], ['The share of the variance', 'This is the explained variance.']] },
    { q: '5 standardized columns, first eigenvalue 3. How many percent does the first component hold?', num: 60, tol: .1, hint: '3 / 5', why: 'All eigenvalues together are 5.' },
    { q: 'The first component explains 99.9%. What do you suspect first?', opts: [['One column has much larger numbers than the others', 'Look at the loadings.'], ['A great discovery', 'Look at the loadings first.'], ['All customers are the same', 'Then there would be no variance.']] },
    { q: 'What is the difference between PCA and regression?', opts: [['PCA has no column that is the answer', 'It makes the distances at a right angle small.'], ['PCA is only for more than two columns', 'It works with two, and gives another line.'], ['PCA is more exact', 'It answers a different question.']] },
    { q: 'What does a component with almost no variance tell you?', opts: [['There is a law between the columns', 'Here: value = price · lot · lines.'], ['Nothing, leave it out', 'It can be the most interesting one.'], ['The data have errors', 'On the contrary: all rows obey.']] },
    { q: 'Orders 2, 4 and 12 form a group. Where is the center?', num: 6, tol: .001, hint: '18 / 3', why: 'The mean makes the sum of the squares small.' },
    { q: 'Why does k-means always stop?', opts: [['W always falls, and there are finitely many divisions', 'So no division comes twice.'], ['Because it finds the best division', 'It often does not.'], ['Because the program allows only 100 rounds', 'It would also stop without this limit.']] },
    { q: 'What is k-means++?', opts: [['A better way to choose the first centers', 'Far points have better chances.'], ['k-means with more groups', 'k stays the same.'], ['A test if the groups are real', 'It cannot tell you this.']] },
    { q: 'You double the number of groups. What happens to the best W?', opts: [['It falls, whether there are groups or not', 'So a falling curve proves nothing.'], ['It falls only if the groups are real', 'Then every table would be full of real groups.'], ['It doubles', 'It can only fall or stay.']] },
    { q: 'W is 60 for the real table and 60 for the cloud without groups. What is the gap?', num: 0, tol: .001, hint: 'ln(60/60)', why: 'No sign of any groups.' },
    { q: 'Halves of the data give the same two groups. Are they real?', opts: [['Not yet proved. Do the same with a cloud', 'A long cloud gave 0.91.'], ['Yes', 'Stable is necessary, but not enough.'], ['No', 'They may be real. You do not know yet.']] },
    { q: 'What is wrong with testing groups with the columns that made them?', opts: [['The groups were built to differ in these columns', '22 standard errors from random points.'], ['The groups are too small', 'With larger groups it becomes even worse.'], ['Nothing, if p is small enough', 'p will always be tiny.']] },
    { q: 'Of 200 customers in a group, 5% order because of a letter. Profit 40 pounds, letter 1.50 pounds each. What do you win?', num: 100, tol: .1, hint: '200 · (0.05 · 40 − 1.50)', why: '200 · 0.50 pounds.' }],
  handoff: ['k8', 'You divided customers into groups, and 94% of the regulars came back. Did they come back because of something the shop did? Or are they simply people who come back? A pattern does not tell you. The last lesson of this stage asks the most difficult question of all data work: what happens if we <b>change</b> something? You will find out what an advertisement for orange juice really brings, and learn when a comparison is worth nothing.'],
  figs: {
    map(b) { figure(b, '4,220 customers on two axes', 'Each point is a customer. Right: larger. Top: many pieces of one thing.'); let k = 1; const { R, Z, S1, S2 } = BUY(), H = [['value', 'Value', '£'], ['orders', 'Orders', ''], ['price', 'Price', '£'], ['lot', 'Lot', ''], ['back', 'Came back', '']], say = el('<p class="say" role="status"></p>'), lvl = i => k === 4 ? (R[i][6] > 0 ? 3 : 0) : (z => z < -.6 ? 0 : z < .1 ? 1 : z < .9 ? 2 : 3)(Z[i][[0, 1, 3, 4][k]]), draw = plot(b, 360, w => { const F = frame(w, 360, [-5, 7, [-4, -2, 0, 2, 4, 6], 'component 1: size'], [-5, 8.5, [-4, -2, 0, 2, 4, 6, 8], 'component 2: style'], 34), P = ['', '', '', '']; R.forEach((_, i) => { P[lvl(i)] += `M${F.X(S1[i]).toFixed(1)} ${F.Y(S2[i]).toFixed(1)}h0`; }); return F.grid + P.map((d, j) => d ? `<path d="${d}" stroke="var(--${['hot', 'soft', 'blue', 'navy'][j]})" stroke-width="${w < 480 ? 3 : 4}" stroke-linecap="round" fill="none" opacity="${[.75, .35, .5, .85][j]}"/>` : '').join(''); }, 'Cloud of customers', true), lg = el('<div></div>'), go = () => { draw(); lg.replaceChildren(legend(k === 4 ? [['Bought nothing in the next year', 'var(--hot)'], ['Bought again', 'var(--navy)']] : [['low', 'var(--hot)'], ['', 'var(--soft)'], ['', 'var(--blue)'], ['high', 'var(--navy)']].map((x, j) => [x[0] || ['', 'below average', 'above average'][j], x[1]]))); say.innerHTML = ['The value grows from left to right, and a little from the bottom to the top.', 'The orders grow almost exactly from left to right. <b>On the left edge stand the 1,423 customers with one single order.</b>', 'Expensive pieces are at the bottom, cheap ones at the top.', 'The lot grows from the bottom to the top. This is the second axis.', 'The program did not know the next year. Still, the customers who came back are mostly on the right.'][k] + ' No picture shows a gap between groups.'; }; b.append(lg, say); controls(b, seg('Color', H.map((h, i) => [i, h[1]]), k, v => { k = +v; go(); })); go(); },
    lines(b) { figure(b, 'Three lines through one cloud', '150 invented points, both columns standardized. Choose the correlation.'); let c = 6, k = 'pca'; const say = el('<p class="say" role="status"></p>'), G = (() => { const r = dice(11), A = Array.from({ length: 150 }, () => [gauss(r), gauss(r)]), st = (a) => { const m = mean(a), s = root(mean(a.map(v => (v - m) ** 2))); return a.map(v => (v - m) / s); }, x = st(A.map(a => a[0])), y0 = st(A.map(a => a[1])), q = mean(x.map((v, i) => v * y0[i])), y = st(y0.map((v, i) => v - q * x[i])); return x.map((v, i) => [v, y[i]]); })(), P = () => { const r = c / 10; return G.map(([a, e]) => [a, r * a + root(1 - r * r) * e]); }, draw = plot(b, 340, w => { const r = c / 10, S = Math.min(w / 2, 170) / 3.1, cx = w / 2, cy = 170, X = v => cx + v * S, Y = v => cy - v * S, m = { reg: r, inv: 1 / r, pca: 1 }, ln = (q, col, on) => { const t = Math.min(2.9, 2.9 / Math.abs(q)); return `<path d="M${X(-t)} ${Y(-t * q)}L${X(t)} ${Y(t * q)}" stroke="var(--${col})" stroke-width="${on ? 4 : 1.8}" opacity="${on ? 1 : .6}"/>`; }, D = P(), foot = ([x, y]) => k === 'reg' ? [x, r * x] : k === 'inv' ? [y * r, y] : [(x + y) / 2, (x + y) / 2]; return `<path d="M${cx - 3 * S} ${cy}H${cx + 3 * S}M${cx} 6V334" stroke="var(--line)"/>` + D.map(p => { const f = foot(p); return `<path d="M${X(p[0])} ${Y(p[1])}L${X(f[0])} ${Y(f[1])}" stroke="var(--soft)" stroke-width="1" opacity=".55"/>`; }).join('') + D.map(p => `<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="3" fill="var(--teal)"/>`).join('') + ln(m.reg, 'hot', k === 'reg') + ln(m.inv, 'blue', k === 'inv') + ln(1, 'navy', k === 'pca'); }, 'Cloud with three lines and the distances of one of them', true), go = () => { draw(); const r = c / 10; say.innerHTML = k === 'pca' ? `PCA: slope 1, distances at a right angle. The first component holds <b>${pc((1 + r) / 2)}</b> of the variance.` : k === 'reg' ? `Forecast y from x: slope <b>${fmt(r, 1)}</b>, vertical distances.` : `Forecast x from y: slope <b>${fmt(1 / r, 2)}</b> in this picture, horizontal distances.`; }; b.append(legend([['y from x', 'var(--hot)'], ['PCA', 'var(--navy)'], ['x from y', 'var(--blue)']]), say); controls(b, seg('Line', [['reg', 'y from x'], ['pca', 'PCA'], ['inv', 'x from y']], k, v => { k = v; go(); }), range('Correlation', { min: 2, max: 9, value: c, show: v => fmt(v / 10, 1) }, v => { c = v; go(); })); go(); },
    steps(b) { figure(b, 'Sort, move, sort, move', '180 invented customers and 4 pick-up points. Press the button, one step at a time.'); const K = ['navy', 'hot', 'teal', 'blue'], r = dice(21), P = [[22, 72], [74, 78], [30, 26], [76, 30]].flatMap(([x, y], j) => Array.from({ length: 45 }, () => [Math.max(2, Math.min(98, x + gauss(r) * 10)), Math.max(2, Math.min(98, y + gauss(r) * 9))])); let C, old, g, half, n, seed = 2; const say = el('<p class="say" role="status"></p>'), start = () => { const q = dice(seed); C = Array.from({ length: 4 }, () => [q.int(10, 90), q.int(10, 90)]); old = null; g = null; half = 0; n = 0; }; start(); const draw = plot(b, 330, w => { const X = v => 6 + v / 100 * (w - 12), Y = v => 324 - v / 100 * 318; return `<rect x="0" y="0" width="${w}" height="330" rx="10" fill="var(--line)" opacity=".25"/>` + P.map((p, i) => `<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="4" fill="var(--${g ? K[g[i][0]] : 'soft'})" opacity=".6"/>`).join('') + (old ? old.map((c, j) => `<path d="M${X(c[0])} ${Y(c[1])}L${X(C[j][0])} ${Y(C[j][1])}" stroke="var(--ink)" stroke-dasharray="4 4"/>`).join('') : '') + C.map((c, j) => `<rect x="${X(c[0]) - 9}" y="${Y(c[1]) - 9}" width="18" height="18" rx="4" fill="var(--${K[j]})" stroke="var(--bg)" stroke-width="2.5"/>`).join(''); }, 'Points and four squares for the centers', true), W = () => sum(P.map((p, i) => (p[0] - C[g[i][0]][0]) ** 2 + (p[1] - C[g[i][0]][1]) ** 2)), go = t => { draw(); say.innerHTML = t; }, step = () => { if (half === 0) { const a = near(P, C), same = g && a.every((x, i) => x[0] === g[i][0]); g = a; old = null; n++; half = 1; go(same ? `Round ${n}: nobody changes the group. <b>The end.</b> W = ${fmt(W())}.${W() > 40000 ? ' But look: this is a bad end. Try another start.' : ''}` : `Round ${n}, sort: each customer goes to the nearest point. W = <b>${fmt(W())}</b>.`); } else { old = C; C = move(P, g, C); half = 0; go(`Round ${n}, move: each point goes to the mean of its group. W = <b>${fmt(W())}</b>.`); } }, bt = el('<button type="button" class="go">Next step</button>'), nw = el('<button type="button" class="go">Other start</button>'); bt.onclick = step; nw.onclick = () => { seed++; start(); go('Four new places, chosen by chance.'); }; b.append(say); controls(b, bt, nw); go('Four places, chosen by chance. Nobody is sorted yet.'); },
    starts(b) { figure(b, 'Two hundred starts', 'Six invented groups of 30 points. Each bar: how many starts end with this W (best = 1).'); const r = dice(5), P = [[12, 15], [20, 80], [50, 48], [82, 18], [88, 84], [55, 92]].flatMap(([x, y]) => Array.from({ length: 30 }, () => [x + gauss(r) * 4.5, y + gauss(r) * 4.5])), T = [0, 1].map(m => { const q = dice(9 + m); return Array.from({ length: 200 }, () => lloyd(P, m ? plusplus(P, 6, q) : Array.from({ length: 6 }, () => P[q.int(0, 179)])).w); }), best = Math.min(...T.flat()), E = [1.01, 2, 3, 4, 5, 1e9], N = ['best', 'to 2', '2–3', '3–4', '4–5', 'over 5'], H = T.map(t => E.map((e, i) => t.filter(v => v / best <= e && (i === 0 || v / best > E[i - 1])).length)); let k = 0; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 270, w => { const F = frame(w, 270, [0, 6, [], ''], [0, 200, [0, 50, 100, 150, 200], 'starts'], 36), bw = (F.X(1) - F.X(0)) * .64; return F.grid + H[k].map((v, i) => `<rect x="${F.X(i + .5) - bw / 2}" y="${F.Y(v)}" width="${bw}" height="${F.Y(0) - F.Y(v)}" rx="3" fill="var(--${i ? 'hot' : 'teal'})"/><text x="${F.X(i + .5)}" y="${F.Y(0) + 18}" text-anchor="middle">${N[i]}</text><text x="${F.X(i + .5)}" y="${F.Y(v) - 6}" text-anchor="middle" font-weight="650">${v}</text>`).join(''); }, 'Bars for the results of 200 starts', true), go = () => { draw(); const p = H[k][0] / 200, n = Math.ceil(Math.log(.01) / Math.log(1 - p)); say.innerHTML = `${k ? 'k-means++' : 'Six points chosen by chance'}: <b>${pc(p)}</b> of the starts find the best division. To be 99% sure, you need ${n} starts. ${k ? '' : 'All others are stuck: two centers share one group, and one center must serve two.'}`; }; b.append(say); controls(b, seg('First centers', [[0, 'By chance'], [1, 'k-means++']], 0, v => { k = +v; go(); })); go(); },
    elbow(b) { figure(b, 'Real table against a cloud without groups', 'W for each cell. The cloud has the same correlations, but no groups.'); let k = 'shop', n = 4; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 300, w => { const F = frame(w, 300, [1, 8, [1, 2, 3, 4, 5, 6, 7, 8], 'groups k'], [0, 1, [0, .2, .4, .6, .8, 1], 'W', v => fmt(v, 1)], 38), D = GAP[k], L = (j, c, d) => `<path d="M${D.map((r, i) => F.X(i + 1) + ' ' + F.Y(r[j])).join('L')}" fill="none" stroke="var(--${c})" stroke-width="3"${d ? ' stroke-dasharray="7 5"' : ''}/><circle cx="${F.X(n)}" cy="${F.Y(D[n - 1][j])}" r="7" fill="var(--${c})"/>`; return F.grid + L(1, 'soft', 1) + L(0, 'hot'); }, 'Two falling curves', true), go = () => { draw(); const [a, c] = GAP[k][n - 1], g = Math.log(c / a); say.innerHTML = `${n} ${n === 1 ? 'group' : 'groups'}: real ${fmt(a, 2)}, cloud ${fmt(c, 2)}. Gap: <b>${fmt(g, 2)}</b>. ${k === 'shop' ? 'The two curves are almost the same. <b>The customers can be divided as well as nothing can be divided.</b>' : n < 4 ? 'The real curve falls faster than the cloud.' : n === 4 ? '<b>Here the gap is largest. There are four groups.</b>' : 'More groups bring no larger gap.'}`; }; b.append(legend([['Real table', 'var(--hot)'], ['Cloud without groups', 'var(--soft)']]), say); controls(b, seg('Table', [['shop', '4,220 customers'], ['four', 'Four real groups']], k, v => { k = v; go(); }), range('Groups', { min: 1, max: 8, value: n }, v => { n = v; go(); })); go(); },
    shapes(b) { figure(b, 'It always answers', 'k-means with 20 starts. You choose the world and the number of groups.'); const K = ['navy', 'hot', 'teal', 'blue', 'ink', 'soft'], r = dice(31), n01 = () => gauss(r), S = { ball: ['Balls', [[25, 30], [72, 30], [50, 75]].flatMap(c => Array.from({ length: 80 }, () => [c[0] + n01() * 7, c[1] + n01() * 7])), 'With 3 groups, it is perfect. This is the world in which it believes.'], ring: ['Ring', [...Array.from({ length: 170 }, () => { const a = r.int(0, 6283) / 1000, d = 38 + n01() * 2; return [50 + d * Math.cos(a), 50 + d * Math.sin(a)]; }), ...Array.from({ length: 70 }, () => [50 + n01() * 5, 50 + n01() * 5])], 'You see a ring and a core. k-means cuts the cake.'], long: ['Long', [0, 1].flatMap(j => Array.from({ length: 120 }, () => [r.int(40, 960) / 10, 38 + 24 * j + n01() * 3])), 'You see two long rows. With 2 groups, k-means cuts across both.'], size: ['Large, small', [...Array.from({ length: 200 }, () => [36 + n01() * 13, 50 + n01() * 13]), ...Array.from({ length: 40 }, () => [84 + n01() * 2.5, 50 + n01() * 2.5])], 'The border lies in the middle between the centers. So the small group gets a piece of the large one.'], none: ['Nothing', Array.from({ length: 240 }, () => [r.int(40, 960) / 10, r.int(40, 960) / 10]), 'Points by pure chance. The answer looks just as tidy as with the balls.'] }; let s = 'ball', k = 3; const memo = {}, sol = () => memo[s + k] ??= (() => { const q = dice(3); let z = null; for (let t = 0; t < 20; t++) { const o = lloyd(S[s][1], plusplus(S[s][1], k, q)); if (!z || o.w < z.w) z = o; } return z; })(), say = el('<p class="say" role="status"></p>'), draw = plot(b, 330, w => { const Q = Math.min(w, 330), x0 = (w - Q) / 2, X = v => x0 + v / 100 * Q, Y = v => 330 - v / 100 * 330, o = sol(); return S[s][1].map((p, i) => `<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="4" fill="var(--${K[o.g[i][0]]})" opacity=".7"/>`).join('') + o.C.map((c, j) => `<rect x="${X(c[0]) - 8}" y="${Y(c[1]) - 8}" width="16" height="16" rx="4" fill="var(--${K[j]})" stroke="var(--bg)" stroke-width="2.5"/>`).join(''); }, 'Points in colored groups', true), go = () => { draw(); const P = S[s][1], m = [mean(P.map(p => p[0])), mean(P.map(p => p[1]))], t = sum(P.map(p => (p[0] - m[0]) ** 2 + (p[1] - m[1]) ** 2)); say.innerHTML = `${k} ${k === 1 ? 'group explains' : 'groups explain'} <b>${pc(1 - sol().w / t)}</b> of the squares. ${S[s][2]}`; }; b.append(say); controls(b, seg('World', Object.entries(S).map(([i, v]) => [i, v[0]]), s, v => { s = v; go(); }), range('Groups', { min: 1, max: 6, value: k }, v => { k = v; go(); })); go(); },
    slices(b) { figure(b, 'Who came back in the next year?', 'Share of customers who bought again. All: 64%.'); const D = { km: ['k-means', [39, 50, 70, 94], .741], sl: ['Slices of size', [34, 55, 75, 92], .762], va: ['Slices of value', [38, 56, 72, 89], .732] }; let k = 'km'; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 270, w => { const F = frame(w, 270, [0, 4, [], ''], [0, 100, [0, 25, 50, 75, 100], 'percent'], 36), bw = (F.X(1) - F.X(0)) * .6; return F.grid + D[k][1].map((v, i) => `<rect x="${F.X(i + .5) - bw / 2}" y="${F.Y(v)}" width="${bw}" height="${F.Y(0) - F.Y(v)}" rx="3" fill="var(--${k === 'km' ? 'hot' : 'teal'})"/><text x="${F.X(i + .5)}" y="${F.Y(v) - 7}" text-anchor="middle" font-weight="650">${v}%</text><text x="${F.X(i + .5)}" y="${F.Y(0) + 18}" text-anchor="middle">group ${i + 1}</text>`).join('') + `<path d="M${F.X(0)} ${F.Y(64)}H${F.X(4)}" stroke="var(--ink)" stroke-dasharray="5 5"/>`; }, 'Four bars with the share that came back', true), go = () => { draw(); say.innerHTML = `${D[k][0]}: a returning customer is in the higher group in <b>${pc(D[k][2], 1)}</b> of the pairs (ties count one half). Size without any cut: 77.5%. A coin: 50%.`; }; b.append(say); controls(b, seg('Groups', Object.entries(D).map(([i, d]) => [i, d[0]]), k, v => { k = v; go(); })); go(); },
    profile(b) { figure(b, 'Four drawers', 'Center of each group. Right: more than the average customer. Left: less. (In standard deviations.)'); let k = 0; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 270, w => { const x0 = 74, X = v => x0 + (v + 1.6) / 3.2 * (w - x0 - 8); return [-1, 0, 1].map(v => `<path d="M${X(v)} 8V238" stroke="var(--${v ? 'line' : 'ink'})"/><text x="${X(v)}" y="258" text-anchor="middle">${v > 0 ? '+1' : v ? '−1' : '0'}</text>`).join('') + COL.map((c, j) => { const v = FOUR[k][10][j], y = 14 + j * 38; return `<text x="0" y="${y + 18}">${c}</text><rect x="${Math.min(X(0), X(v))}" y="${y}" width="${Math.abs(X(v) - X(0))}" height="26" rx="4" fill="var(--${v > 0 ? 'navy' : 'hot'})"/>`; }).join(''); }, 'Bars to the left and to the right for six columns', true), go = () => { draw(); const f = FOUR[k], all = sum(FOUR.map(q => q[9])); say.innerHTML = `<b>${f[0]}</b>: ${fmt(f[1])} customers (${pc(f[1] / 4220)}), ${pc(f[9] / all)} of the money. Typical: ${fmt(f[2])} pounds, ${f[3]} ${f[3] === 1 ? 'order' : 'orders'}, ${f[4]} products, ${fmt(f[6])} pieces in a line, last order ${f[7]} days ago. <b>${pc(f[8])}</b> came back.`; }; b.append(say); controls(b, seg('Group', FOUR.map((f, i) => [i, ['Regulars', 'Middle', 'One thing', 'Small'][i]]), 0, v => { k = +v; go(); })); go(); } } }; }
