/* T16: eigenvalues and the singular value decomposition. 662 real products of the British online shop over 102 weeks (shop.csv of data/k6-shop-products.js, source `rt2`), with the helper rhythm.py (data/t16-rhythm.js). Depots, companies and the small tables are invented. */
{ const R = String.raw, { sum, mean } = Stat, IMP = 'import numpy as np\nimport pandas as pd\n', root = Math.sqrt,
  plain = (x, d = 0) => fmt(x, d).replace(/,/g, '').replace('−', '-'), pc = (x, d = 0) => fmt(x * 100, d) + '%',
  tab = (h, rows) => `<div class="scroll"><table>${h.some(Boolean) ? `<thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead>` : ''}<tbody>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,
  code = s => `<pre class="ex"><code>${s}</code></pre>`,
  mat = M => `\\begin{pmatrix}${M.map(r => r.map(x => plain(x, Number.isInteger(x) ? 0 : 2)).join('&')).join('\\\\')}\\end{pmatrix}`,
  vec = v => mat(v.map(x => [x])),
  /* eigenvalues of a 2 × 2 table, the larger one first */
  eig2 = ([[a, b], [c, d]]) => { const t = (a + d) / 2, q = root(Math.max(0, t * t - (a * d - b * c))); return [t + q, t - q]; },
  dotp = (a, b) => sum(a.map((x, i) => x * b[i])), norm = a => root(dotp(a, a)),
  /* the shop: products that were sold from the first quarter on, without the two closed weeks */
  OLD = (() => { let o; return () => o ??= (() => { const P = Store.files['shop.csv'].split('\n').slice(1).filter(Boolean).map(l => l.split(',')).map(r => ({ name: r[1], w: r.slice(4).map(Number) })).filter(p => p.w.findIndex(v => v > 0) < 13), weeks = Array.from({ length: 104 }, (_, i) => i + 1).filter(w => w !== 4 && w !== 56); P.forEach(p => { p.x = weeks.map(w => p.w[w - 1]); const l = p.x.map(Math.log1p), m = mean(l), s = root(mean(l.map(v => (v - m) ** 2))); p.m = m; p.s = s; p.z = l.map(v => (v - m) / s); }); return { P, weeks }; })(); })(),
  /* its directions, by the power iteration of the lesson */
  DIR = (() => { let o; return () => o ??= (() => { const { P, weeks } = OLD(), n = weeks.length, C = Array.from({ length: n }, () => new Float64Array(n)); for (const { z } of P) for (let i = 0; i < n; i++) for (let j = i; j < n; j++) C[i][j] += z[i] * z[j]; for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) C[i][j] = C[j][i]; const V = [], L = []; for (let k = 0; k < 12; k++) { let x = Float64Array.from({ length: n }, (_, i) => Math.sin(i * (k + 1.3)) + .1); for (let r = 0; r < 160; r++) { const y = new Float64Array(n); for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < n; j++) s += C[i][j] * x[j]; y[i] = s; } for (const v of V) { let s = 0; for (let i = 0; i < n; i++) s += v[i] * y[i]; for (let i = 0; i < n; i++) y[i] -= s * v[i]; } const q = root(y.reduce((a, b) => a + b * b, 0)); L[k] = q; x = y.map(v => v / q); } V.push(x); } const at = w => weeks.indexOf(w), flip = [at(50), at(98), at(58), at(39), at(55)]; flip.forEach((i, k) => { if (V[k][i] < 0) V[k] = V[k].map(v => -v); }); return { V, L, all: P.length * n, score: P.map(p => V.map(v => { let s = 0; for (let i = 0; i < n; i++) s += p.z[i] * v[i]; return s; })) }; })(); })(),
  /* share of the squares: real table, and the largest direction of a shuffled one */
  SHARE = [.0949, .0680, .0453, .0336, .0330, .0244, .0228, .0170, .0164, .0162, .0157, .0143], NOISE = [.0190, .0181, .0173, .0169, .0168, .0163, .0162, .0160, .0159, .0156, .0153, .0153], LUCK = .0191,
  /* one cell of ten hidden: typical error with k directions in the hidden cells, and in the visible ones */
  HOLES = [[0, 1.008, .999], [1, .969, .950], [2, .940, .913], [3, .926, .888], [4, .923, .868], [5, .911, .849], [6, .913, .833], [7, .911, .819], [8, .925, .808], [9, .933, .796], [10, .943, .785], [12, .962, .764], [15, .988, .735], [20, 1.047, .689]];
Lessons.t16 = { code: 'T16', title: 'Eigenvalues and SVD', cpim: null,
  lead: 'A table has 662 products and 102 weeks. How many different things does it really say? In this lesson you find the arrows that a table does not turn, prove how to split any table into layers, and let a program that knows no names discover Christmas, summer and the Easter rabbit.',
  strands: ['math', 'data', 'sc'],
  days: [
    ['Arrows that keep their way', ['pallets', 'keep', 'find', 'drill1'], 70, 'You will find the few arrows that a matrix only stretches, with pencil and paper.'],
    ['The long run', ['long', 'power', 'important', 'drill2'], 70, 'You will know what happens after a thousand weeks, and rank companies in a network as Google ranked pages.'],
    ['Tables with a mirror', ['mirror', 'square', 'risk', 'drill3'], 65, 'You will prove why symmetric tables have right angles, and find the most dangerous mixture of products.'],
    ['Any table at all', ['any', 'layers', 'hand', 'drill4'], 70, 'You will build the singular value decomposition from what you know, and calculate one by hand.'],
    ['Fewer numbers', ['best', 'proof', 'shop', 'drill5'], 65, 'You will prove that the first layers are the best short version of a table, and shorten the shop.'],
    ['What are the rhythms?', ['names', 'luck', 'holes', 'drill6'], 70, 'You will read the directions of the shop, and test with two honest methods how many are real.'],
    ['When division is dangerous', ['shaky', 'filter', 'report', 'drill7'], 60, 'You will see why some equations explode, and what ridge really does.']],
  sections: [
    { id: 'pallets', lens: 'sc', title: 'Where are the pallets?', html: R`
<p>A company has 100 blue pallets and two depots. Each week, 90% of the pallets in Hanoi stay there, and 10% travel to Hue. From Hue, 70% stay, and 30% go back. In the first week, all of them are in Hanoi. Where are they later? (Everything here is invented.)</p>
<p>You can calculate it week by week. T12 has given you the table for it:</p>
$$\begin{pmatrix} \text{Hanoi} \\ \text{Hue} \end{pmatrix}_{\text{next}} = \begin{pmatrix} 0.9 & 0.3 \\ 0.1 & 0.7 \end{pmatrix} \begin{pmatrix} \text{Hanoi} \\ \text{Hue} \end{pmatrix}$$
${tab(['Week', 0, 1, 2, 3, 4, 5, 10, 20], [['Hanoi', 100, 90, '84', '80.4', '78.2', '76.9', '75.2', '<b>75</b>'], ['Hue', 0, 10, '16', '19.6', '21.8', '23.1', '24.8', '<b>25</b>']])}
<p>They come to rest at 75 and 25. The pallets themselves do not rest, because every week some of them travel, but as many leave Hanoi as arrive. Now try to start with all pallets in Hue. You end at the same place! After twenty weeks, the system has forgotten where it began.</p>
<p>So there is one arrow, $(75, 25)$, that the matrix does <b>not</b> change. Check it: $0.9 \cdot 75 + 0.3 \cdot 25 = 75$. All other arrows are turned towards it. Something in the four numbers of the table must know this arrow from the beginning. How can we find it without waiting for 20 weeks? This lesson looks for such special arrows, first in small tables and then in a table with 662 products. They will tell you what a table does when it is used again and again, and what it is really about.</p>
<div data-run="0"></div>
<div data-ask="0"></div>` },
    { id: 'keep', lens: 'math', title: 'Turned or only stretched', html: R`
<p>In T12 you saw that a matrix moves every arrow of the plane. Most of them change their length <b>and</b> their direction, so it is hard to say what a matrix does. But nearly every matrix has a few special arrows that keep their direction. They only become longer or shorter:</p>
$$\boxed{\ A v = \lambda v, \quad v \neq 0\ }$$
<p>Such an arrow is called an [[eigenvector::An arrow that a matrix does not turn, but only makes longer or shorter]] (German "eigen": own, typical). The number $\lambda$ (lambda) is its [[eigenvalue::The number by which the matrix stretches its eigenvector. 1: unchanged. Below 1: it shrinks]]. Our 75 and 25 is one of them, with $\lambda = 1$.</p>
<p>Turn the arrow and look for the moments when both lie on one line. The pallets have two such directions between 0° and 180°. Find both, and read the length for each. Then choose the rotation, and see why the search never ends there.</p>
<div data-fig="turn"></div>
<p>If $v$ is an eigenvector, then $2v$ is one, too, and also $-v$. Only the <b>direction</b> counts. That is why we usually take the one with length 1.</p>
<p>Why are these arrows so precious? Because for them, a whole table of numbers behaves like <b>one</b> number. $A$ is complicated, but $\lambda$ is not. If we could write every arrow with the help of these few, we would never have to calculate with the table again. This is the plan.</p>
<div data-ask="1"></div>` },
    { id: 'find', lens: 'math', title: 'How to catch them', html: R`
<p>With the slider you found them by eye. How do you calculate them? The equation $Av = \lambda v$ has two unknown things, the arrow and the number. Bring everything to one side, $Av - \lambda v = 0$, so $(A - \lambda I)\,v = 0$. This is a system of equations (T13) with zeros on the right. It always has the boring solution $v = 0$. For another one, the lines must lie on top of each other, so the determinant must be zero:</p>
$$\det(A - \lambda I) = 0$$
<p>The arrow has disappeared, and only $\lambda$ is left. For the pallets:</p>
$$(0.9 - \lambda)(0.7 - \lambda) - 0.3 \cdot 0.1 = \lambda^2 - 1.6\lambda + 0.6 = 0 \ \Rightarrow\ \lambda = 1 \ \text{or}\ \lambda = 0.6$$
<p>There is a shortcut for 2 × 2. The two eigenvalues have the <b>sum</b> $a + d$ (the diagonal, called the [[trace::The sum of the diagonal of a matrix. It is the sum of all eigenvalues]]) and the <b>product</b> $\det A$. Here the sum is 1.6 and the product 0.6, so you see at once that they are 1 and 0.6.</p>
<p>Now find the arrows. For $\lambda = 1$ you get $-0.1x + 0.3y = 0$, so $x = 3y$. This is the arrow $(3, 1)$, three quarters and one quarter, so we have found the rest without waiting for a single week. For $\lambda = 0.6$ you get $0.3x + 0.3y = 0$, so the arrow is $(1, -1)$, one pallet more in Hanoi and one less in Hue. What this second arrow is good for, you will see in the next section.</p>
<p>For large tables nobody solves this equation. There is a much better way in the next part. (Some matrices, for example a rotation, have no real eigenvectors at all. Of course: they turn every arrow.)</p>
<div data-ask="2"></div>` },
    { id: 'drill1', lens: 'math', title: 'Practice: catch an arrow', html: '<div data-drills="0-4"></div>' },
    { id: 'long', lens: 'math', title: 'A thousand weeks in one line', html: R`
<p>What happens after $n$ weeks? You would have to calculate $A \cdot A \cdot A \cdots$. Now use the plan, and build the start from the two special arrows:</p>
$$\begin{pmatrix} 100 \\ 0 \end{pmatrix} = 25 \begin{pmatrix} 3 \\ 1 \end{pmatrix} + 25 \begin{pmatrix} 1 \\ -1 \end{pmatrix}$$
<p>Read the two parts. The first one is the rest, 75 and 25. The second one is the <b>mistake</b> at the beginning: 25 pallets too many in Hanoi, 25 too few in Hue. Now let the matrix work, week after week. It multiplies the first part by 1 each time, and the second one by 0.6:</p>
$$A^n \begin{pmatrix} 100 \\ 0 \end{pmatrix} = 25 \cdot 1^n \begin{pmatrix} 3 \\ 1 \end{pmatrix} + 25 \cdot 0.6^n \begin{pmatrix} 1 \\ -1 \end{pmatrix}$$
<p>A thousand weeks are now as easy as one, and everything is visible. $1^n$ stays, and $0.6^n$ dies. After 5 weeks, $25 \cdot 0.6^5 = 1.9$ pallets are missing, exactly as in the table. And you see why the start does not matter, because it only changes the number before the part that dies.</p>
<p class="key">The largest eigenvalue says where a system goes. The second one says how fast.</p>
<p>With a second eigenvalue of 0.98, the same company would need 126 weeks for what now takes 5. It has the same rest, and it would be of no use to anybody, because the world changes before it is reached. Many things in a supply chain work like this: customers who change between two brands, machines that are in repair or not, containers in ports. You will meet them again in stage 6 as Markov chains.</p>
<div data-ask="3"></div>` },
    { id: 'power', lens: 'tech', title: 'Just multiply', html: R`
<p>Read the last formula not as a result, but as a recipe. All parts with a small eigenvalue die out against the largest one. So take <b>any</b> arrow. Multiply it with the matrix, again and again. What remains points along the first eigenvector! The company has done this with its pallets, without knowing it.</p>
<p>So here is the method for tables of any size. It is called [[power iteration::Multiply any vector with the matrix again and again, and scale it to length 1. It turns to the eigenvector with the largest eigenvalue]]:</p>
${code(`x = any vector
repeat:
    x = A @ x
    x = x / length of x`)}
<p>The proof is the line above. If $x = c_1 v_1 + c_2 v_2 + \dots$, then</p>
$$A^n x = \lambda_1^n \Big( c_1 v_1 + c_2 \big(\tfrac{\lambda_2}{\lambda_1}\big)^{\!n} v_2 + \dots \Big)$$
<p>and the fraction is smaller than 1. The error shrinks by $\left|\frac{\lambda_2}{\lambda_1}\right|$ in each round. And the length by which $x$ grows in a round becomes $\lambda_1$, so you get the eigenvalue as well.</p>
<p>How many rounds does it take? Choose a ratio of 0.3, then 0.95. Before you move the slider, estimate with the formula how often you must multiply until a tenth of the error is left.</p>
<div data-fig="iterate"></div>
<p>Notice what the method needs: only products of a table with a vector. No determinant, no equation of high degree. For a sparse table with a million rows (T12), this is nothing. The next section uses it for a question that does not look like mathematics at all.</p>
<div data-run="1"></div>
<div data-ask="4"></div>` },
    { id: 'important', lens: 'sc', title: 'Who is important?', html: R`
<p>Five companies buy from each other. A bank asks which one is the most <b>important</b>. If it stops, who suffers? The simple answer is to count the customers. But a customer who is important himself should count more. So:</p>
<p class="key">A company is important if important companies buy from it.</p>
<p>This sounds like a dog that chases its tail. To know the importance of one, you need the importance of the others. But write it down. Each company divides its importance equally among its suppliers. Ships are built with pumps, motors and steel. So the shipyard gives a third of its importance to each of them:</p>
$$\text{importance of steel} = \tfrac13\,\text{ships} + \tfrac13\,\text{pumps} + \tfrac12\,\text{motors} + 1 \cdot \text{screws}$$
<p>One such line for each company, and you have $x = Mx$. The dog has caught its tail: this is an eigenvector with the eigenvalue 1! And you know how to find it. Give everybody the same importance, and let it flow along the lines until nothing changes any more.</p>
${tab(['', 'Steel', 'Pumps', 'Ships', 'Screws', 'Motors'], [['Buys from', 'pumps, ships', 'motors, screws, steel', 'pumps, motors, steel', 'steel', 'steel, screws'], ['Customers', 4, 2, 1, 2, 2], ['Importance', '<b>33.6%</b>', '22.4%', '<b>16.8%</b>', '14.0%', '13.1%']])}
<p>Before you press the slider: who should be more important, the shipyard with one customer or the maker of screws with two?</p>
<div data-fig="web"></div>
<p>The shipyard has only one customer, but it is the steel company. So it is more important than screws and motors with two customers each. No list of customers shows you this. The circle in the definition was not a mistake. It was the reason why the answer is better than a list.</p>
<p>Two students in California used this idea for pages of the web in 1998. A link was a customer. Kurt Bryan and Tanya Leise tell the mathematics in an article with the title "The &#36;25,000,000,000 eigenvector". {{blg}} That was about the value of Google when it went to the stock market in 2004.</p>
<div data-run="2"></div>
<div data-ask="5"></div>
<div data-ask="20"></div>` },
    { id: 'drill2', lens: 'math', title: 'Practice: the long run', html: '<div data-drills="5-9"></div>' },
    { id: 'mirror', lens: 'math', title: 'If the table is its own mirror', html: R`
<p>Our tables until now were not symmetric. What flows from Hanoi to Hue is not what flows back. But many tables of this course are <b>symmetric</b>: row 3, column 5 is the same as row 5, column 3. Distances, correlations, covariances (T12), the second derivatives of T14, and $X^{\mathsf T}X$ from K1. For them, everything becomes beautiful.</p>
<p>Look at the arrows of the pallets again, $(3, 1)$ and $(1, -1)$. The angle between them is nothing special. For a symmetric table it is always the same: <b>eigenvectors with different eigenvalues stand at a right angle.</b> The proof has three lines. Let $Av = \lambda v$ and $Aw = \mu w$. Calculate $v^{\mathsf T} A w$ in two ways:</p>
$$v^{\mathsf T}(Aw) = \mu\, v^{\mathsf T} w, \qquad (Av)^{\mathsf T} w = \lambda\, v^{\mathsf T} w$$
<p>Because $A$ is its own mirror, both are the same number, so $(\lambda - \mu)\, v^{\mathsf T} w = 0$. The eigenvalues are different, so $v^{\mathsf T} w = 0$. $\blacksquare$</p>
<p>And there is more (the proof needs more steps): a symmetric table with $n$ rows has always $n$ real eigenvectors, all at right angles to each other. So they are a new set of axes, turned so that the table becomes simple. Along each axis it only stretches. And you can write the table as a sum, in which each part has one direction and one weight:</p>
$$A = \lambda_1 q_1 q_1^{\mathsf T} + \lambda_2 q_2 q_2^{\mathsf T} + \dots + \lambda_n q_n q_n^{\mathsf T}$$
<p>Take the example $A = \begin{pmatrix} 5 & 2 \\ 2 & 2 \end{pmatrix}$. The sum is 7 and the product 6, so $\lambda = 6$ and $1$. The arrows are $(2, 1)$ and $(1, -2)$. Their dot product is $2 - 2 = 0$, a right angle, as promised. Keep this table, because you will use it in the next two sections.</p>
<div data-ask="6"></div>` },
    { id: 'square', lens: 'math', title: 'The hill and its two roads', html: R`
<p>What do the eigenvalues of a symmetric table <b>mean</b>? For this we need another way to use a table. A symmetric table $A$ makes a number from each arrow: $x^{\mathsf T} A x$. For our example it is $5x^2 + 4xy + 2y^2$. In T14, you had such a formula for the bend of a hill, and in T12 one for the variance of a mixture.</p>
<p>Now look at all arrows with length 1. For which one is this number largest? It is a question with a rule (T15): make $x^{\mathsf T} A x$ large, with $x^{\mathsf T} x = 1$. The recipe of Lagrange: the slope of the goal is a multiple of the slope of the rule:</p>
$$2Ax = \lambda \cdot 2x \quad\Rightarrow\quad Ax = \lambda x$$
<p><b>There it is again.</b> We did not ask for an eigenvector, but for the largest value, and the eigenvectors are the only candidates. And the value there is $x^{\mathsf T} A x = \lambda\, x^{\mathsf T} x = \lambda$. So:</p>
$$\boxed{\ \max_{\lVert x \rVert = 1} x^{\mathsf T} A x = \lambda_1, \text{ reached at } q_1\ }$$
<p>The price $\lambda$ of T15 and the eigenvalue of this lesson have the same letter, and now you know why. They are the same number.</p>
<p>And you can finish the test of T14, which we had to leave open for many variables. A flat point is a valley if <b>all</b> eigenvalues of the second derivatives are positive, because then every direction goes up. It is a top if all are negative, and a saddle if both kinds are there.</p>
<div data-ask="7"></div>` },
    { id: 'risk', lens: 'sc', title: 'The most dangerous mixture', html: R`
<p>Let us give the table a meaning. Two products share a warehouse. Their weekly demand has the variances 5 and 2, and the covariance 2 (in thousand pieces squared). It is the table $A$ from above. A mixture with the weights $x$ has the variance $x^{\mathsf T} A x$ (T12). So the question of the last section becomes a question of a manager: in which <b>direction</b> does the demand of these two move most?</p>
<p>Turn the red line until the variance along it is as large as possible, and then as small as possible:</p>
<div data-fig="ellipse"></div>
<p>The cloud of weeks is an ellipse. Its long axis is $q_1 = (2, 1)/\sqrt5$, and in this direction the variance is <b>6</b>: more than each product alone. If something happens, it happens there: product 1 goes up by 2, product 2 goes up by 1. The short axis has the variance 1. So the demand "minus one of the first, plus two of the second" is nearly constant.</p>
<p>And the sum of all variances stays the same, whichever axes you take: $5 + 2 = 6 + 1$. The trace does not care about the axes. So we have not made the movement smaller. We have <b>sorted</b> it: 86% of all movement of these two products lies in <b>one</b> direction. If you know where a week lies on this axis, you know nearly everything about it.</p>
<p>This is the whole idea of principal components: two products become nearly one number. In K7 you will use it for 4,220 customers.</p>
<div data-run="3"></div>
<div data-ask="8"></div>` },
    { id: 'drill3', lens: 'math', title: 'Practice: right angles', html: '<div data-drills="10-14"></div>' },
    { id: 'any', lens: 'math', title: 'But my table is not square', html: R`
<p>With two products, the direction is easy to see. We want it for a whole shop, with 662 products and 102 weeks. But here is a problem. This table has no eigenvectors, because it takes an arrow with 102 numbers and gives one with 662. It cannot "keep the direction", since the two arrows live in different spaces. Are all the nice things lost?</p>
<p>They are not, because there is a trick that you know from K1. $X$ is not symmetric, but $X^{\mathsf T} X$ is. It is 102 × 102, each week with each week. So it has 102 eigenvectors $v_i$ at right angles. Its eigenvalues are never negative, because $v^{\mathsf T} X^{\mathsf T} X v = \lVert Xv \rVert^2$ is a squared length. So we may call them $\sigma_i^2$.</p>
<p>But we wanted to know something about $X$, and not about $X^{\mathsf T}X$. So send these special arrows through the table itself. What are their images $Xv_i$?</p>
$$(Xv_i)^{\mathsf T}(Xv_j) = v_i^{\mathsf T}\, X^{\mathsf T}X\, v_j = \sigma_j^2\, v_i^{\mathsf T} v_j = 0 \quad (i \neq j)$$
<p><b>They stand at right angles again!</b> And each image has the length $\sigma_i$, so write $Xv_i = \sigma_i u_i$ with arrows $u_i$ of length 1.</p>
<p>Read what this says. An arrow cannot keep its direction any more, but a whole set of right-angled axes can keep its right angles. Every table, of any shape, does the same simple thing: it takes a set of right-angled axes $v_i$ (in the space of weeks), and turns them into another set of right-angled axes $u_i$ (in the space of products). On the way, it stretches each one by $\sigma_i$. Nothing else ever happens in a table.</p>
<div data-ask="9"></div>` },
    { id: 'layers', lens: 'math', title: 'A table is a stack of layers', html: R`
<p>Put these lines together, and every table splits into a sum, as the symmetric ones did:</p>
$$\boxed{\ X = \sigma_1 u_1 v_1^{\mathsf T} + \sigma_2 u_2 v_2^{\mathsf T} + \sigma_3 u_3 v_3^{\mathsf T} + \dots\ } \qquad \sigma_1 \ge \sigma_2 \ge \dots \ge 0$$
<p>This is the [[singular value decomposition::Every table is a sum of simple layers: one list for the rows, one list for the columns, and a weight. Short: SVD]], or SVD. The weights $\sigma_i$ are the [[singular values::The weights of the layers of a table, from large to small]].</p>
<p>What is one layer? A column of 662 numbers times a row of 102 numbers. In words: <b>one rhythm</b> $v$ over the weeks, and for each product <b>how strongly</b> it follows this rhythm, $u$. If all products sold with the same rhythm, one with ten times as many pieces as the other, one single layer would be the whole table. So the formula says: the shop is a choir, and each layer is one melody that some products sing loudly and others softly.</p>
<p>How many melodies are there? The number of layers with $\sigma > 0$ is the <b>rank</b>. In T13 you met a row that was the double of another one, and you saw that it "proves nothing". It adds no rank, because it only sings the same melody louder. With noise, no row is ever exactly the double. So the rank is always full, and useless. The $\sigma_i$ tell you more: which layers are <b>large</b>.</p>
<div data-ask="10"></div>` },
    { id: 'hand', lens: 'math', title: 'Once by hand', html: R`
<p>Do it once by hand, and then never again. The four steps are only what we have just derived, in the same order. Take $X = \begin{pmatrix} 3 & 0 \\ 4 & 5 \end{pmatrix}$.</p>
<p><b>Make it symmetric.</b> $X^{\mathsf T}X = \begin{pmatrix} 25 & 20 \\ 20 & 25 \end{pmatrix}$ has the sum 50 and the product $625 - 400 = 225$. So the eigenvalues are 45 and 5, and therefore $\sigma_1 = \sqrt{45} = 6.71$ and $\sigma_2 = \sqrt5 = 2.24$.</p>
<p><b>Find its arrows.</b> They are $v_1 = \frac{1}{\sqrt2}(1, 1)$ and $v_2 = \frac{1}{\sqrt2}(1, -1)$, and they stand at a right angle, as they must.</p>
<p><b>Send them through the table.</b> $Xv_1 = \frac{1}{\sqrt2}(3, 9)$, and its length is $\sqrt{45}$, as it must be. Divide by it, and you get $u_1 = \frac{1}{\sqrt{10}}(1, 3)$. In the same way, $u_2 = \frac{1}{\sqrt{10}}(3, -1)$.</p>
<p><b>Build the layers.</b> The first one is $\sigma_1 u_1 v_1^{\mathsf T} = \begin{pmatrix} 1.5 & 1.5 \\ 4.5 & 4.5 \end{pmatrix}$, and the second one is $\begin{pmatrix} 1.5 & -1.5 \\ -0.5 & 0.5 \end{pmatrix}$. Add them, and you get $\begin{pmatrix} 3 & 0 \\ 4 & 5 \end{pmatrix}$, so it works.</p>
<p>Now count the squares, because this will be our measure from here on. All four numbers give $9 + 0 + 16 + 25 = 50$, and the singular values give $45 + 5 = 50$, too. This is always so, because the layers stand at right angles, and Pythagoras (K1) adds them up. So the first layer holds $\frac{45}{50} = 90\%$ of the table.</p>
<div data-run="4"></div>
<div data-ask="11"></div>` },
    { id: 'drill4', lens: 'math', title: 'Practice: layers', html: '<div data-drills="15-19"></div>' },
    { id: 'best', lens: 'math', title: 'The best short version', html: R`
<p>If one layer holds 90%, we could keep only this one and forget the other. This is the great question. You may keep only $k$ layers, so which ones do you keep? The large ones seem best. But could another table with only $k$ rhythms, made in a completely different way, be nearer to $X$?</p>
<p>In 1936, Carl Eckart and Gale Young gave the answer in a journal for psychology. {{eky}} No other table is better:</p>
$$\min_{\text{rank } B \,\le\, k}\ \sum_{ij}(X_{ij} - B_{ij})^2 = \sigma_{k+1}^2 + \sigma_{k+2}^2 + \dots$$
<p class="key">Cut the stack after the first k layers. Nothing with k rhythms is closer to the truth, and the error is exactly what you threw away.</p>
<p>So you know the size of the loss before you start. If the squares of the first $k$ singular values are 80% of all squares, the short version explains 80%.</p>
<p>Check the two ends. With no layer at all, the error is the sum of all squares: you have said "nothing happens". With all layers, the error is zero, and you have saved no space. Every choice between them is a trade, and now you know the exact price of each step. What you do not know yet is where to stop, and this will be the question of Part 6.</p>
<div data-ask="12"></div>` },
    { id: 'proof', lens: 'math', title: 'Why nothing is better', html: R`
<p>"Nothing is better" is a strong sentence. For one layer you can prove it with what you have. Look for a rhythm $v$ of length 1 so that all rows of $X$ are as near as possible to multiples of it. For each row $x_i$ (a product), the nearest multiple is its <b>shadow</b> on $v$ (K1), with the length $x_i^{\mathsf T} v$. Pythagoras:</p>
$$\underbrace{\lVert x_i \rVert^2}_{\text{fixed}} = \underbrace{(x_i^{\mathsf T} v)^2}_{\text{shadow}} + \underbrace{\text{distance}_i^2}_{\text{error}}$$
<p>Add up all products. The left side does not depend on $v$, so the error is smallest when the shadows are <b>largest</b>:</p>
$$\max_{\lVert v \rVert = 1} \sum_i (x_i^{\mathsf T} v)^2 = \max_{\lVert v \rVert = 1} v^{\mathsf T} (X^{\mathsf T}X)\, v$$
<p>And this is the hill of Part 3. The answer is the first eigenvector of $X^{\mathsf T}X$, so $v_1$, and the value is $\sigma_1^2$. $\blacksquare$ Three lessons have come together here: the shadow of K1, the price of T15 and the arrow of this one.</p>
<p>For the second rhythm, look only at right angles to the first one, and the same argument gives $v_2$. (That $k$ steps one after the other are also the best <b>together</b> needs one more page. It is true, and it is rare: greedy ways are seldom the best, as you know from R7.)</p>
<div data-ask="13"></div>` },
    { id: 'shop', lens: 'data', title: 'Shorten the shop', html: R`
<p>Now take the real table, with 662 products that were on sale from the beginning, and 102 weeks (without the two weeks around New Year when the shop was closed). {{rt2}} These are 67,524 numbers. How many layers do we need?</p>
${tab(['Layers', 'Numbers to store', 'Share of the squares'], [[1, 765, '37%'], [2, '1,530', '51%'], [8, '6,120', '80%'], [20, '15,300', '90%'], [102, '(all)', '100%']])}
<p>Eight layers hold 80%, with a tenth of the numbers. It sounds wonderful, and in many reports the analysis ends here. But look at the name of the column: share of the <b>squares</b>. Which products have large squares? The glider with 1,000 pieces a week. Eight layers draw the glider and a few other giants nearly perfectly, and most small products not at all. Only 2% of the products are drawn well.</p>
<p>The theorem has kept its promise. It has found the best short version <b>for squares of pieces</b>, and nobody had asked whether we want this. So decide <b>before</b> what a unit is (T12, "grams, kilos and nonsense"). We want rhythms, not sizes. Take logarithms, so that factors become steps (T2). Then give each product the mean 0 and the standard deviation 1. Now each one has the same voice in the choir:</p>
<div data-fig="stack"></div>
<p>And now the picture is another one. Eight layers hold only 34%, and the rest is the noise of single weeks and products. Which number is "the" answer, 80 or 34? Both are right, because they answer different questions, and you must say which one you have asked.</p>
<div data-run="5"></div>
<div data-ask="14"></div>` },
    { id: 'drill5', lens: 'math', title: 'Practice: cut the stack', html: '<div data-drills="20-23"></div>' },
    { id: 'names', lens: 'data', title: 'It does not know what Christmas is', html: R`
<p>What are these layers? The program has seen 662 rows of numbers. No names, no dates, no families. It found directions, one after the other. We know the names of the products, so we can look at what it has found. Look at the rhythm $v$ of each, and at the products with the largest and the smallest $u$. Try to give each direction a name before you read on:</p>
<div data-fig="rhythm"></div>
<ul><li><b>Direction 1:</b> high in November and December, low in May and June. At one end stand glitter Christmas trees and hot water bottles. At the other end: a beach spade, a citronella candle against mosquitoes, an ice cream parasol. The program has discovered <b>winter and summer</b>.</li>
<li><b>Direction 2:</b> low in the first spring, highest in the last autumn. A red spotty bag and fridge magnets against new cushions and notebooks. <b>Old fashion and new fashion.</b></li>
<li><b>Direction 3:</b> high around January, low from summer to autumn. Felt rabbits, chicks, bunnies, and hearts for lovers. <b>Valentine and Easter.</b> In January? Yes: many customers of this company are shops themselves. {{rt2}} They fill their shelves early.</li></ul>
<p>Remember: nobody told it. It does not know what Christmas is. It has only noticed that some rows rise and fall together. This is what "unsupervised learning" means, and it is the subject of K7.</p>
<p>It is a fine moment, and it makes people careless. So two warnings. A direction has no sign: the program may give you summer as plus and winter as minus. And later directions are harder to name. They must be at right angles to the first ones, and real life has no right angles. If a direction has no name, do not invent one. The human mind finds a story for everything, as you saw with the random walk in K5.</p>
<div data-ask="15"></div>` },
    { id: 'luck', lens: 'data', title: 'How many are real?', html: R`
<p>102 directions came out. A computer always gives you all of them. Which ones are a rhythm, and which ones are only noise that looks like one? A name does not prove anything, since we find names for everything.</p>
<p>John Horn had a simple idea in 1965. {{hrn}} Destroy the rhythm, and look again. <b>Shuffle the weeks of each product on its own.</b> Each product keeps its good and bad weeks, but now nothing is common any more. Calculate the directions of this nonsense table. The first one still holds 1.9% of the squares, by pure luck. That is the bar that a real direction must jump over:</p>
<div data-fig="scree"></div>
<p><b>Seven</b> directions are higher than the best direction of nonsense: 9.5%, 6.8%, 4.5%, 3.4%, 3.3%, 2.4%, 2.3%. The eighth has 1.7%. You know this way of thinking from T11: compare with a world in which nothing is going on. And you can use it for many methods for which nobody has a formula. You only have to know what to shuffle.</p>
<div data-run="6"></div>
<div data-ask="16"></div>` },
    { id: 'holes', lens: 'data', title: 'Hide it, and guess', html: R`
<p>One judge is good, two are better, if they do not know each other. A second one comes from K2: can the layers say something about numbers that they have <b>not</b> seen? Hide one cell of ten, at random, 6,774 cells. Fill the holes with the first $k$ layers, and compare with the truth. (To calculate the layers with holes: fill them with 0, calculate, fill them with the result, and repeat until nothing changes.)</p>
<div data-fig="holes"></div>
<p>Between 5 and 7 layers are best. Then it becomes worse: more layers learn the noise of the visible cells. It is the same curve as in K2 and K4. Horn says 7, the hidden cells say 5 to 7. So this table of 102 weeks says about <b>six or seven different things</b>.</p>
<p>But see how small the win is: 1.01 to 0.91. In squares, the rhythms explain 18% of the ups and downs of a hidden cell. The rest, more than four fifths, belongs to single products in single weeks. Nobody will ever find a rhythm in them. This is an honest number, and good to know <b>before</b> somebody promises you a forecast with an error of 5%.</p>
<p>The same method fills holes everywhere. The most famous example: which film would this person like? A table of people and films is nearly empty, and a few layers fill it.</p>
<div data-run="7"></div>
<div data-ask="17"></div>
<div data-ask="21"></div>` },
    { id: 'drill6', lens: 'data', title: 'Practice: read the directions', html: '<div data-drills="24-27"></div>' },
    { id: 'shaky', lens: 'math', title: 'Why some equations explode', html: R`
<p>We have used the large layers. The small ones have a story of their own, and it explains two riddles from earlier lessons. In T13 you met shaky systems, where a tiny change on the right makes the solution jump. Now you can see why. Take</p>
$$\begin{pmatrix} 1 & 1 \\ 1 & 1.01 \end{pmatrix} \begin{pmatrix} x \\ y \end{pmatrix} = \begin{pmatrix} 2 \\ 2.01 \end{pmatrix} \Rightarrow (1, 1), \qquad \begin{pmatrix} 2 \\ 2.02 \end{pmatrix} \Rightarrow (0, 2)$$
<p>Half a percent on the right, and everything is different. The singular values are $\sigma_1 = 2.005$ and $\sigma_2 = 0.005$. The table stretches one direction by 2, and nearly <b>destroys</b> the other one. What is nearly destroyed is hard to get back. If you want to go back, you must divide:</p>
$$x = \frac{u_1^{\mathsf T} b}{\sigma_1}\,v_1 + \frac{u_2^{\mathsf T} b}{\sigma_2}\,v_2$$
<p>A small mistake in $b$ is divided by 0.005, so it becomes 200 times larger. The [[condition number::The largest singular value divided by the smallest. It says how much a small relative error can grow when you solve the equations]] $\frac{\sigma_1}{\sigma_n}$ is 402 here. It is the largest factor by which a <b>relative</b> mistake can grow.</p>
<p>The second riddle is from K1. In a regression, two columns that walk together have wild coefficients. It is the same thing. The direction "a little more of one, a little less of the other" has a tiny $\sigma$, because in the data it hardly ever happens. The data say almost nothing about it, and the formula divides by it. That is why the coefficients of twins jump.</p>
<div data-ask="18"></div>` },
    { id: 'filter', lens: 'math', title: 'What ridge really does', html: R`
<p>If dividing by a tiny $\sigma$ is the illness, you can guess the medicine. In K2 it was ridge: add $\lambda$ to the diagonal, $w = (X^{\mathsf T}X + \lambda I)^{-1} X^{\mathsf T} y$. It worked, but it looked like a trick. Put in the layers, and it becomes clear. $X^{\mathsf T}X$ has the eigenvalues $\sigma_i^2$. Adding $\lambda I$ keeps all arrows and adds $\lambda$ to each eigenvalue, so</p>
$$w = \sum_i \underbrace{\frac{\sigma_i^2}{\sigma_i^2 + \lambda}}_{\text{filter}} \cdot \frac{u_i^{\mathsf T} y}{\sigma_i}\, v_i$$
<p>Without ridge, the filter is 1 everywhere. With ridge, look at two directions, $\lambda = 1$:</p>
${tab(['Direction', 'σ', 'Filter σ²/(σ² + 1)', 'What it means'], [['strong', 10, '100/101 = 0.99', 'The data know this. Leave it alone.'], ['weak', .1, '0.01/1.01 = 0.01', 'The data know nothing. Forget it.']])}
<p><b>Ridge trusts each direction as much as the data support it.</b> It does not pull all coefficients in the same way, as one might think from its formula. It pulls the weak directions, exactly those in which the division is dangerous, and leaves the strong ones alone.</p>
<div data-fig="filter"></div>
<p>There is a brother with a hard hand: keep the first $k$ directions, and throw away the others. This is called principal component regression. Ridge turns the volume down slowly, this one cuts the cable. Both do the same as we did with the shop. They keep what the data really say, and distrust the rest.</p>
<div data-run="8"></div>
<div data-ask="19"></div>` },
    { id: 'report', lens: 'sc', title: 'Three letters', html: R`
<p>Three letters. In each of them, somebody has taken a correct number of this lesson and gone one step too far.</p>
<p>The marketing manager has heard about your work: "You say that our 662 products have only 7 dimensions. So can we throw 655 products away?"</p>
<div data-essay="0"></div>
<p>A colleague writes: "I kept 8 layers of our sales table, and they explain 80%. So the analysis is excellent, and we can stop here."</p>
<div data-essay="1"></div>
<p>And the head of the depots asks about the blue pallets: "After three months, 25 of 100 pallets always stand in Hue, and I need 40 there. Shall I send 15 more?"</p>
<div data-essay="2"></div>` },
    { id: 'drill7', lens: 'math', title: 'Practice: careful division', html: '<div data-drills="28-31"></div>' }],
  mine: [[R`Explain it`, R`Explain with the pallets why it does not matter after some weeks where they all started. Which of the two numbers, 1 or 0.6, tells you the end, and which one the speed?`], [R`Use it`, R`Think of a table that you know, such as friends and films or shops and weeks. Which one or two rhythms would explain most of it? Who would follow the first one strongly, and who not at all?`], [R`Doubt it`, R`A report says "8 components explain 80%". Which two questions about units and size do you ask, and how would you find out how many of the eight are more than luck?`]],
  asks: [
    { q: 'You start with 40 pallets in Hanoi and 60 in Hue. Where do they come to rest?', opts: [['75 and 25 again', 'The rest depends on the matrix, not on the start.'], ['40 and 60', 'They move every week.'], ['50 and 50', 'More of them stay in Hanoi than in Hue.']] },
    { q: 'An arrow v has λ = −1. What happens to it?', opts: [['It is turned to the other side, with the same length', 'It still lies on the same line. So it is an eigenvector.'], ['It disappears', 'This would be λ = 0.'], ['It is not an eigenvector, because it turns', 'Eigenvectors stay on their line. Backwards is allowed.']] },
    { q: 'A 2 × 2 matrix has the diagonal 4 and 3 and the determinant 10. Which eigenvalues?', opts: [['5 and 2', 'Sum 7, product 10.'], ['4 and 3', 'The product would be 12. This is only right if a zero is next to the diagonal.'], ['10 and 1', 'The sum would be 11.']] },
    { q: 'Second eigenvalue 0.5 or 0.9: which system comes to rest faster?', opts: [['0.5', 'The missing part halves each week.'], ['0.9', 'Only 10% of the missing part goes away in each week.'], ['The same, the first one decides', 'The first one says where, not how fast.']] },
    { q: 'You start the power iteration with an arrow that has no part at all of the first eigenvector. What happens on paper?', opts: [['You find the second one', 'c₁ = 0, so the first one never appears. In a computer, rounding errors usually bring it back.'], ['It never stops', 'It comes to rest, but at another arrow.'], ['You still find the first one', 'Not on paper: zero times anything stays zero.']] },
    { q: 'A company with no customers at all in the network: what is its importance?', opts: [['0', 'Nobody gives anything to it. Real rankings add a small base value for all.'], ['1/5', 'This is only the start of the iteration.'], ['It depends on its suppliers', 'Importance flows from the customers to the suppliers, not back.']] },
    { q: 'Why does this proof not work for the pallets matrix?', opts: [['It is not symmetric: 0.3 and 0.1', 'Its arrows (3, 1) and (1, −1) do not stand at a right angle: 3 − 1 = 2.'], ['Its eigenvalues are equal', 'They are 1 and 0.6.'], ['It has only two rows', 'The proof works for any size.']] },
    { q: 'The second derivatives at a flat point have the eigenvalues 3 and −0.2. What is this point?', opts: [['A saddle', 'Up in one direction, gently down in another.'], ['A valley', 'All must be positive.'], ['Nearly a valley, so a valley', 'One way down is enough to leave.']] },
    { q: 'Two products have the same variance 4 and the covariance 0. Which mixture (length 1) is the most dangerous?', opts: [['All are the same', 'Both eigenvalues are 4. The ellipse is a circle, and a circle has no long axis.'], ['Half and half', 'For this you would need a positive covariance.'], ['Only product 1', 'Variance 4, like every other direction.']] },
    { q: 'What are the eigenvalues of $X^{\\mathsf T}X$ in words?', opts: [['Squared lengths of the images of the special arrows', 'So they can never be negative.'], ['The numbers of the diagonal', 'Only their sum is the same.'], ['The weeks with the largest sales', 'A direction uses all weeks at the same time.']] },
    { q: 'All products sell in exactly the same rhythm, one twice as much as the other. How many layers with σ > 0?', opts: [['1', 'One list of weeks, and one number for each product.'], ['One for each product', 'They differ only by a factor.'], ['0', 'Then the table would be empty.']] },
    { q: 'σ = 6, 3 and 2. What share of the squares holds the first layer?', opts: [['36/49 = 73%', 'Squares first: 36, 9 and 4.'], ['6/11 = 55%', 'This adds lengths. Pythagoras adds squares.'], ['6/49 = 12%', 'You forgot to square the 6.']] },
    { q: 'You keep 3 layers, σ₄ = 4, σ₅ = 3, all others 0. What is the sum of the squared errors?', opts: [['25', '16 + 9.'], ['7', 'Add the squares, not the σ.'], ['It depends on how the 3 layers were found', 'The three first layers are the best, and their error is exactly this.']] },
    { q: 'Why is "largest shadow" the same as "smallest error"?', opts: [['The sum of both squares is fixed', 'It is the squared length of the row. What one wins, the other one loses.'], ['Both are zero at the best place', 'The error is zero only if all rows lie on one line.'], ['It is only true for tables with two columns', 'Pythagoras works in any dimension.']] },
    { q: 'Eight layers explain 80% of the pieces, but only 34% of the rhythms. What do you tell a buyer of small products?', opts: [['The 80% are about the large products. For yours, we know much less', 'The squares of a glider count a thousand times more.'], ['80%', 'He would trust a forecast that ignores him.'], ['The method has an error', 'Both numbers are correct. The unit is different.']] },
    { q: 'You run the program again, and direction 1 is now high in summer. What happened?', opts: [['Only the sign changed. It is the same direction', 'If v is an eigenvector, then −v is one, too.'], ['The shop sells summer goods now', 'The data are the same.'], ['The program has a bug', 'It may choose any of the two signs.']] },
    { q: 'Why do you shuffle each product on its own, and not all products in the same way?', opts: [['If all are shuffled in the same way, the common rhythm survives', 'Christmas would only move to another column, together for all.'], ['It is faster', 'It is even slower.'], ['So that the mean stays the same', 'It stays the same in both cases.']] },
    { q: '30 layers explain the visible cells much better than 6. Why not use 30?', opts: [['They guess the hidden cells worse than an average week', 'Error 1.18 against 1.01 with no layer at all. They learned noise.'], ['It takes too long', 'It takes less than a second.'], ['Eckart and Young forbid it', 'They only speak about the visible table.']] },
    { q: 'What can you do against a large condition number in a regression?', opts: [['Leave out one twin, use ridge, or measure where the twins differ', 'The last way is the best one: more information.'], ['Use more decimals', 'The noise in the data is much larger than any rounding.'], ['Take the largest coefficient', 'It is only the winner of a lottery.']] },
    { q: 'λ is as large as σ² of a direction. What does ridge do there?', opts: [['It keeps one half', 'σ²/(σ² + σ²) = 1/2.'], ['It removes the direction', 'Only if λ is much larger than σ².'], ['Nothing', 'Only if λ is much smaller than σ².']] },
    { q: 'What do $x = Mx$ and $Av = \\lambda v$ have in common?', opts: [['The first is the second with λ = 1', 'The importance is an eigenvector of the network.'], ['Nothing, one is about companies', 'The mathematics does not know what a company is.'], ['Both have only the solution 0', 'Then there would be no ranking and no rest.']] },
    { q: 'A direction has 1.7% of the squares, the luck bar is 1.9%. May it still be real?', opts: [['Yes, but these data cannot prove it', 'Not proved is not the same as proved wrong (T11).'], ['No, it is noise', 'You only know that noise could look like this.'], ['Yes, because the computer found it', 'It also "finds" 102 directions in nonsense.']] }],
  essays: [
    { q: 'Answer the marketing manager. What does "7 dimensions" mean, and what does it not mean?', min: 60, answer: 'Dear colleague, please do not throw anything away. "7 dimensions" does not mean 7 products. It means that we found about seven common rhythms in the sales: for example winter against summer, new fashion against old fashion, and Easter. Each of the 662 products is a mixture of them. A hot water bottle has much winter, a beach spade has much summer. No product is "a dimension", and none is superfluous for this reason. Our customers buy hot water bottles, not rhythms. There is also a limit. For a single week of a single product, these rhythms explain less than a fifth of the ups and downs. The rest belongs to the product itself. What is it good for? Planning: products with the same rhythm need space, people and money in the same weeks. If you want a shorter list of products, we need other numbers: the profit of each product, and whether customers buy it together with others. I can prepare this table for you.', points: ['Rhythms, not products', 'Each product is a mixture', 'Most of the noise is not explained', 'What to use for a shorter list instead'] },
    { q: 'Answer your colleague. What must he say about the 80%, and what should he test?', min: 50, answer: 'Dear colleague, your number is right, but let us look at what it counts. 80% of the squares of the pieces sit in few products, because a product with 1,000 pieces a week has squares that are ten thousand times larger than one with 10 pieces. Your 8 layers draw these giants very well. But I counted: only 2% of the products are drawn well. If I take logarithms and give each product the same voice, 8 layers hold only 34%. So please write next to the 80% what the unit is. And explaining a table is not the goal. More layers always explain more. I would do two tests. First, shuffle the weeks of each product and see how much the first layer of this nonsense explains. In my table this leaves 7 layers. Second, hide one cell of ten, fill it with your layers, and measure the error. The best number was between 5 and 7. If your 8 layers pass both tests for your question, then we can stop.', points: ['80% of what? Squares of large products', 'Only few products are drawn well', 'Compare with shuffled weeks', 'Test with hidden cells'] },
    { q: 'Answer the head of the depots. What happens to the 15 pallets, and what should be changed instead?', min: 50, answer: 'Dear colleague, please do not send them, it would help for a few weeks only. Each week 10% of the pallets in Hanoi go to Hue, and 30% of those in Hue go back. With these flows, 100 pallets always come to rest at 75 and 25, wherever they start. If you move 15 today, 9 of them are still "too many" in Hue after one week, 5 after two weeks, and about 1 after five weeks. You pay a truck for a short joy. If you need 40 in Hue all the time, you must change the flow, not the stock. Two ways: let fewer pallets go back, 15% a week instead of 30%, for example by collecting them in Hue every second week. Then 40 stay there. Or buy more pallets: with 160 in total, 40 are in Hue with the old flows. Please check first if the 10% and the 30% are stable during the year. I took them from your lists of the last months.', points: ['The rest does not depend on the start', '0.6 each week: gone after about five weeks', 'Change the flows (15% back) or the total (160)', 'Check the assumptions'] }],
  runs: [
    { task: 'Let the matrix work for 20 weeks. Then look for the arrow that does not change, with <code>np.linalg.eig</code>.', start: IMP + R`M = np.array([[0.9, 0.3], [0.1, 0.7]])
x = np.array([100.0, 0.0])
for week in range(1, 21):
    x =       
    if week in (1, 2, 3, 5, 10, 20):
        print(week, x.round(1))

values, arrows = np.linalg.eig(M)                       # the arrows are the columns
rest = arrows[:, 0] / arrows[:, 0].sum() * 100
print("eigenvalues", values.real.round(3), "  rest", rest.real.round(1))`, check: R`
assert abs(x[0] - 75) < .01, "The matrix goes to the left: M @ x"`, hint: '<code>M @ x</code>', answer: IMP + R`M = np.array([[0.9, 0.3], [0.1, 0.7]])
x = np.array([100.0, 0.0])
for week in range(1, 21):
    x = M @ x
    if week in (1, 2, 3, 5, 10, 20):
        print(week, x.round(1))

values, arrows = np.linalg.eig(M)                       # the arrows are the columns
rest = arrows[:, 0] / arrows[:, 0].sum() * 100
print("eigenvalues", values.real.round(3), "  rest", rest.real.round(1))`, done: 'After 20 weeks nothing moves any more. The first eigenvector says the same, without a single week of waiting.' },
    { task: 'Write the power iteration for a random symmetric table with 200 rows. Compare it with the exact result of <code>eigh</code>.', start: IMP + R`rng = np.random.default_rng(4)
B = rng.normal(size=(300, 200)) + 0.12 * np.outer(rng.normal(size=300), rng.normal(size=200))
A = B.T @ B                                              # symmetric, 200 x 200
exact, Q = np.linalg.eigh(A)                             # from small to large
x = rng.normal(size=200)
for step in range(1, 31):
    x =       
    size = np.linalg.norm(x)
    x =       
    if step in (1, 2, 5, 10, 20, 30):
        print(f"round {step:2d}:  size {size:9.3f}   angle to the exact arrow {np.degrees(np.arccos(min(1, abs(x @ Q[:, -1])))):8.4f} degrees")
print("exact:", exact[-1].round(3), "  second:", exact[-2].round(3), "  factor per round:", (exact[-2] / exact[-1]).round(3))`, check: R`
assert abs(size - exact[-1]) < 1 and abs(np.linalg.norm(x) - 1) < 1e-9, "First multiply with A, then divide by the length"`, hint: '<code>A @ x</code>, then <code>x / size</code>', answer: IMP + R`rng = np.random.default_rng(4)
B = rng.normal(size=(300, 200)) + 0.12 * np.outer(rng.normal(size=300), rng.normal(size=200))
A = B.T @ B                                              # symmetric, 200 x 200
exact, Q = np.linalg.eigh(A)                             # from small to large
x = rng.normal(size=200)
for step in range(1, 31):
    x = A @ x
    size = np.linalg.norm(x)
    x = x / size
    if step in (1, 2, 5, 10, 20, 30):
        print(f"round {step:2d}:  size {size:9.3f}   angle to the exact arrow {np.degrees(np.arccos(min(1, abs(x @ Q[:, -1])))):8.4f} degrees")
print("exact:", exact[-1].round(3), "  second:", exact[-2].round(3), "  factor per round:", (exact[-2] / exact[-1]).round(3))`, done: 'No equation was solved. Only products and one division. The angle shrinks by the same factor in each round.' },
    { task: 'Rank the five companies. <code>buys</code> says who buys from whom. Each customer divides its importance equally among its suppliers.', start: IMP + R`buys = {"ships": ["pumps", "motors", "steel"], "pumps": ["motors", "screws", "steel"],
        "motors": ["steel", "screws"], "screws": ["steel"], "steel": ["pumps", "ships"]}
names = list(buys)
M = np.zeros((5, 5))
for customer, suppliers in buys.items():
    for s in suppliers:
        M[names.index(s), names.index(customer)] =          
print(pd.DataFrame(M, names, names).round(2))

x = np.ones(5) / 5
for step in range(60):
    x = M @ x
print(pd.Series(x, names).sort_values(ascending=False).round(3).to_string())
print("customers:", dict(zip(names, (M > 0).sum(axis=1).tolist())))`, check: R`
assert np.allclose(M.sum(axis=0), 1) and abs(x[names.index("steel")] - .3364) < .001, "Each column must add up to 1"`, hint: '<code>1 / len(suppliers)</code>', answer: IMP + R`buys = {"ships": ["pumps", "motors", "steel"], "pumps": ["motors", "screws", "steel"],
        "motors": ["steel", "screws"], "screws": ["steel"], "steel": ["pumps", "ships"]}
names = list(buys)
M = np.zeros((5, 5))
for customer, suppliers in buys.items():
    for s in suppliers:
        M[names.index(s), names.index(customer)] = 1 / len(suppliers)
print(pd.DataFrame(M, names, names).round(2))

x = np.ones(5) / 5
for step in range(60):
    x = M @ x
print(pd.Series(x, names).sort_values(ascending=False).round(3).to_string())
print("customers:", dict(zip(names, (M > 0).sum(axis=1).tolist())))`, done: 'Each column adds up to 1, so nothing gets lost. That is why there is always an eigenvalue 1. And no division by the length is needed.' },
    { task: 'Two products with variances 5 and 2 and covariance 2. Draw 100,000 weeks, and find the direction with the largest variance by trying all angles. Then ask <code>eigh</code>.', start: IMP + R`C = np.array([[5.0, 2], [2, 2]])
rng = np.random.default_rng(1)
D = rng.multivariate_normal([0, 0], C, 100_000)
angles = np.radians(np.arange(0, 180))
arrows = np.c_[np.cos(angles), np.sin(angles)]           # 180 arrows of length 1
spread = np.array([(D @ a).var() for a in arrows])       # measured in the data
rule =                   
i = spread.argmax()
print(f"tried: {np.degrees(angles[i]):.0f} degrees with variance {spread[i]:.2f}")
print("largest gap between data and rule:", abs(spread - rule).max().round(3))
values, Q = np.linalg.eigh(C)
print("eigenvalues", values.round(3), "  angle", np.degrees(np.arctan2(*(Q[:, 1] * np.sign(Q[0, 1]))[::-1])).round(1))`, check: R`
assert np.shape(rule) == (180,) and abs(rule.max() - 6) < .01, "The variance of a mixture a is a @ C @ a, for each arrow a"`, hint: '<code>np.array([a @ C @ a for a in arrows])</code>', answer: IMP + R`C = np.array([[5.0, 2], [2, 2]])
rng = np.random.default_rng(1)
D = rng.multivariate_normal([0, 0], C, 100_000)
angles = np.radians(np.arange(0, 180))
arrows = np.c_[np.cos(angles), np.sin(angles)]           # 180 arrows of length 1
spread = np.array([(D @ a).var() for a in arrows])       # measured in the data
rule = np.array([a @ C @ a for a in arrows])
i = spread.argmax()
print(f"tried: {np.degrees(angles[i]):.0f} degrees with variance {spread[i]:.2f}")
print("largest gap between data and rule:", abs(spread - rule).max().round(3))
values, Q = np.linalg.eigh(C)
print("eigenvalues", values.round(3), "  angle", np.degrees(np.arctan2(*(Q[:, 1] * np.sign(Q[0, 1]))[::-1])).round(1))`, done: '180 trials give 27 degrees, one eigenvector gives 26.6. With 102 weeks instead of 2 products, trying all angles would be impossible.' },
    { task: 'Build the SVD of the small table yourself, only with <code>eigh</code> of <code>X.T @ X</code>. Then add the layers.', start: IMP + R`X = np.array([[3.0, 0], [4, 5]])
squares, V = np.linalg.eigh(X.T @ X)
order = np.argsort(-squares)                             # the largest first
squares, V = squares[order], V[:, order]
sigma =         
U =       
print("sigma", sigma.round(3))
for i in range(2):
    layer = sigma[i] * np.outer(U[:, i], V[:, i])
    print(f"layer {i + 1}\n{layer.round(2)}")
print("sum of the layers equals X:", bool(np.allclose((U * sigma) @ V.T, X)))
print("numpy says", np.linalg.svd(X)[1].round(3))`, check: R`
assert np.allclose((U * sigma) @ V.T, X) and np.allclose(U.T @ U, np.eye(2)), "sigma is the root of the eigenvalue, and U is X @ V, each column divided by its sigma"`, hint: '<code>np.sqrt(squares)</code>, then <code>X @ V / sigma</code>', answer: IMP + R`X = np.array([[3.0, 0], [4, 5]])
squares, V = np.linalg.eigh(X.T @ X)
order = np.argsort(-squares)                             # the largest first
squares, V = squares[order], V[:, order]
sigma = np.sqrt(squares)
U = X @ V / sigma
print("sigma", sigma.round(3))
for i in range(2):
    layer = sigma[i] * np.outer(U[:, i], V[:, i])
    print(f"layer {i + 1}\n{layer.round(2)}")
print("sum of the layers equals X:", bool(np.allclose((U * sigma) @ V.T, X)))
print("numpy says", np.linalg.svd(X)[1].round(3))`, done: 'The four steps from your paper. In practice, use <code>np.linalg.svd</code>. It does not need XᵀX and is more exact.' },
    { files: 1, task: 'Now the shop. How much do the first <code>k</code> layers hold? Do it for the pieces <code>X</code> and for the rhythms <code>Z</code>.', start: IMP + R`from rhythm import *

def share(T):
    s = np.linalg.svd(T, compute_uv=False)
    return                  

print("table", X.shape, "=", X.size, "numbers")
pieces, rhythm = share(X), share(Z)
for k in (1, 2, 5, 8, 20, 50, 102):
    print(f"{k:3d} layers:  pieces {pieces[k - 1]:6.1%}   rhythms {rhythm[k - 1]:6.1%}")
U, s, V = np.linalg.svd(X, full_matrices=False)
short = (U[:, :8] * s[:8]) @ V[:8]
error = ((X - short) ** 2).sum(axis=1) / (X ** 2).sum(axis=1)
print(f"products that 8 layers draw well (90% of their squares): {(error < 0.1).mean():.1%}")`, check: R`
assert abs(pieces[0] - .3748) < .001 and abs(rhythm[7] - .3390) < .001, "Add up the squares from the left, and divide by all squares"`, hint: '<code>np.cumsum(s ** 2) / (s ** 2).sum()</code>', answer: IMP + R`from rhythm import *

def share(T):
    s = np.linalg.svd(T, compute_uv=False)
    return np.cumsum(s ** 2) / (s ** 2).sum()

print("table", X.shape, "=", X.size, "numbers")
pieces, rhythm = share(X), share(Z)
for k in (1, 2, 5, 8, 20, 50, 102):
    print(f"{k:3d} layers:  pieces {pieces[k - 1]:6.1%}   rhythms {rhythm[k - 1]:6.1%}")
U, s, V = np.linalg.svd(X, full_matrices=False)
short = (U[:, :8] * s[:8]) @ V[:8]
error = ((X - short) ** 2).sum(axis=1) / (X ** 2).sum(axis=1)
print(f"products that 8 layers draw well (90% of their squares): {(error < 0.1).mean():.1%}")`, done: 'The same table, two answers. And look at the last line: 80% of all squares, but only a few products are drawn well.' },
    { files: 1, task: 'The test of Horn. Shuffle the weeks of each product on its own, and look at the first direction of this nonsense. Do it five times.', start: IMP + R`from rhythm import *

share = lambda T: np.linalg.svd(T, compute_uv=False) ** 2 / (T ** 2).sum()
real = share(Z)
rng = np.random.default_rng(0)
luck = []
for trial in range(5):
    nonsense =            
    luck.append(float(share(nonsense)[0]))
bar = max(luck)
print("first direction of nonsense:", np.round(luck, 4))
print("real directions:", real[:10].round(4))
print("above the bar:", int((real > bar).sum()))`, check: R`
assert abs(bar - .019) < .001 and (real > bar).sum() == 7, "rng.permuted with axis=1 shuffles each row on its own"`, hint: '<code>rng.permuted(Z, axis=1)</code>', answer: IMP + R`from rhythm import *

share = lambda T: np.linalg.svd(T, compute_uv=False) ** 2 / (T ** 2).sum()
real = share(Z)
rng = np.random.default_rng(0)
luck = []
for trial in range(5):
    nonsense = rng.permuted(Z, axis=1)
    luck.append(float(share(nonsense)[0]))
bar = max(luck)
print("first direction of nonsense:", np.round(luck, 4))
print("real directions:", real[:10].round(4))
print("above the bar:", int((real > bar).sum()))`, done: '<code>rng.shuffle</code> would move whole weeks, and all products would still go up and down together. Each row needs its own shuffle.' },
    { files: 1, wait: 60, task: 'Hide one cell of ten. Fill the holes with <code>k</code> layers, again and again. Which <code>k</code> guesses best?', start: IMP + R`from rhythm import *

rng = np.random.default_rng(1)
hidden = rng.random(Z.shape) < 0.1

def fill(k, rounds=25):
    T = np.where(hidden, 0, Z)                           # start: a hole is an average week
    for i in range(rounds):
        U, s, V = np.linalg.svd(T, full_matrices=False)
        short = (U[:, :k] * s[:k]) @ V[:k]
        T =              
    return short

print("cells hidden:", int(hidden.sum()))
print(f" 0 layers: {np.sqrt((Z[hidden] ** 2).mean()):.3f}")
error = {}
for k in (1, 2, 4, 6, 8, 10, 20):
    error[k] = float(np.sqrt(((fill(k) - Z)[hidden] ** 2).mean()))
    print(f"{k:2d} layers: {error[k]:.3f}")`, check: R`
assert min(error, key=error.get) in (6, 8) and .9 < min(error.values()) < .95, "In the holes comes the short version, everywhere else the truth Z"`, hint: '<code>np.where(hidden, short, Z)</code>', answer: IMP + R`from rhythm import *

rng = np.random.default_rng(1)
hidden = rng.random(Z.shape) < 0.1

def fill(k, rounds=25):
    T = np.where(hidden, 0, Z)                           # start: a hole is an average week
    for i in range(rounds):
        U, s, V = np.linalg.svd(T, full_matrices=False)
        short = (U[:, :k] * s[:k]) @ V[:k]
        T = np.where(hidden, short, Z)
    return short

print("cells hidden:", int(hidden.sum()))
print(f" 0 layers: {np.sqrt((Z[hidden] ** 2).mean()):.3f}")
error = {}
for k in (1, 2, 4, 6, 8, 10, 20):
    error[k] = float(np.sqrt(((fill(k) - Z)[hidden] ** 2).mean()))
    print(f"{k:2d} layers: {error[k]:.3f}")`, done: 'The curve goes down and up again, as in K2. More layers explain the visible cells always better. The hidden ones tell the truth.' },
    { task: 'Two columns that are almost twins. Learn the coefficients 20 times with new noise: with least squares, with ridge, and with only the strong direction.', start: IMP + R`rng = np.random.default_rng(2)
a = rng.normal(size=60)
X = np.c_[a, a + rng.normal(size=60) * 0.05]             # twins. The truth is 1 and 1
U, s, V = np.linalg.svd(X, full_matrices=False)
print("sigma", s.round(2), "  condition number", (s[0] / s[1]).round(0))

lam, W = 5, {"least squares": [], "ridge": [], "one direction": []}
for trial in range(20):
    y = X @ [1, 1] + rng.normal(size=60)
    c = U.T @ y / s                                      # how far along each direction
    W["least squares"].append(V.T @ c)
    W["ridge"].append(V.T @ (c *            ))
    W["one direction"].append(V.T @ (c * [1, 0]))
for name, w in W.items():
    print(f"{name:14s} first coefficient from {min(v[0] for v in w):6.2f} to {max(v[0] for v in w):5.2f}")
print("filter of ridge:", (s ** 2 / (s ** 2 + lam)).round(3))
print("same as the formula of K2:", bool(np.allclose(W["ridge"][-1], np.linalg.solve(X.T @ X + lam * np.eye(2), X.T @ y))))`, check: R`
assert np.allclose(W["ridge"][-1], np.linalg.solve(X.T @ X + lam * np.eye(2), X.T @ y)), "The filter is sigma squared, divided by sigma squared plus lambda"`, hint: '<code>s ** 2 / (s ** 2 + lam)</code>', answer: IMP + R`rng = np.random.default_rng(2)
a = rng.normal(size=60)
X = np.c_[a, a + rng.normal(size=60) * 0.05]             # twins. The truth is 1 and 1
U, s, V = np.linalg.svd(X, full_matrices=False)
print("sigma", s.round(2), "  condition number", (s[0] / s[1]).round(0))

lam, W = 5, {"least squares": [], "ridge": [], "one direction": []}
for trial in range(20):
    y = X @ [1, 1] + rng.normal(size=60)
    c = U.T @ y / s                                      # how far along each direction
    W["least squares"].append(V.T @ c)
    W["ridge"].append(V.T @ (c * s ** 2 / (s ** 2 + lam)))
    W["one direction"].append(V.T @ (c * [1, 0]))
for name, w in W.items():
    print(f"{name:14s} first coefficient from {min(v[0] for v in w):6.2f} to {max(v[0] for v in w):5.2f}")
print("filter of ridge:", (s ** 2 / (s ** 2 + lam)).round(3))
print("same as the formula of K2:", bool(np.allclose(W["ridge"][-1], np.linalg.solve(X.T @ X + lam * np.eye(2), X.T @ y))))`, done: 'Least squares divides by a tiny σ and jumps. Ridge closes this door almost completely, and leaves the strong direction open.' }],
  drills: [
    /* Part 1: 0-4 */
    { s: 'One week later', make: r => { const a = r.int(60, 95), b = r.int(5, 50), h = r.int(1, 19) * 10, u = r.int(1, 19) * 10, v = h * a / 100 + u * b / 100; return { q: `Depot A has ${h} pallets, depot B has ${u}. Each week, ${a}% of the pallets in A stay there, and ${b}% of those in B go to A. How many are in A after one week?`, num: v, tol: .06, hint: 'Those who stay plus those who come', steps: [`$${plain(a / 100, 2)} \\cdot ${h} + ${plain(b / 100, 2)} \\cdot ${u} = ${plain(v, 2)}$`] }; } },
    { s: 'Is it one of the special arrows?', make: r => { const x = r.pick([1, 2, 3, -1, -2]), y = r.pick([1, 2, 3, -3]), l = r.pick([-2, -1, 2, 3, 4, 5]), b = r.int(1, 4), a = l - b * y / x, c = r.int(1, 4), d = l - c * x / y; const ok = Number.isInteger(a) && Number.isInteger(d); const A = ok ? [[a, b], [c, d]] : [[l, 0], [c * y, l - c * x]]; return { q: `$A = ${mat(A)}$ and $v = ${vec([x, y])}$. $v$ is an eigenvector. What is its eigenvalue?`, num: l, tol: .001, hint: 'Calculate the first number of Av and compare it with the first number of v.', steps: [`First number of $Av$: $${A[0][0]} \\cdot (${x}) + ${A[0][1]} \\cdot (${y}) = ${A[0][0] * x + A[0][1] * y}$`, `Divided by ${fmt(x)}: $\\lambda = ${l}$`] }; } },
    { s: 'Sum and product', make: r => { const p = r.int(-4, 9), q = r.int(-4, 9), b = r.int(1, 5), a = r.int(-3, 8), d = p + q - a, c = (a * d - p * q) / b, A = Number.isInteger(c) ? [[a, b], [c, d]] : [[p, b], [0, q]], m = Math.max(p, q); return { q: `What is the larger eigenvalue of $${mat(A)}$?`, num: m, tol: .001, hint: 'Find two numbers with the sum of the diagonal and the product det A.', steps: [`Sum: $${A[0][0] + A[1][1]}$, product: $${A[0][0] * A[1][1] - A[0][1] * A[1][0]}$`, `The numbers are $${p}$ and $${q}$. The larger one: $${m}$`] }; } },
    { s: 'No nice numbers', make: r => { let A, t; do { A = [[r.int(1, 9), r.int(1, 6)], [r.int(1, 6), r.int(1, 9)]]; t = eig2(A); } while (Number.isInteger(t[0])); const S = A[0][0] + A[1][1], D = A[0][0] * A[1][1] - A[0][1] * A[1][0]; return { q: `Calculate the larger eigenvalue of $${mat(A)}$ (two decimals).`, num: t[0], tol: .011, hint: 'λ² − (sum) λ + det = 0. Use the formula for quadratic equations.', steps: [`$\\lambda^2 - ${S}\\lambda + (${D}) = 0$`, `$\\lambda = \\frac{${S}}{2} + \\sqrt{\\frac{${S}^2}{4} - (${D})} = ${plain(t[0], 3)}$`] }; } },
    { s: 'The direction', make: r => { const l = r.int(2, 9), b = r.int(1, 6), a = r.int(-3, l - 1), v = (l - a) / b, m = r.int(1, 5); return { q: `$${l}$ is an eigenvalue of a matrix with the first row $(${a}, ${b})$. The first number of its eigenvector is ${m}. What is the second one?`, num: v * m, tol: .006, hint: 'First line: a · x + b · y = λ · x', steps: [`$${a} \\cdot ${m} + ${b}y = ${l} \\cdot ${m}$`, `$y = \\frac{${(l - a) * m}}{${b}} = ${plain(v * m, 3)}$`] }; } },
    /* Part 2: 5-9 */
    { s: 'Where is the rest?', make: r => { const p = r.int(2, 40), q = r.int(2, 40), n = r.int(2, 40) * 10, v = n * q / (p + q); return { q: `A company has ${n} containers in two ports. Each week, ${p}% of those in port A go to B, and ${q}% of those in B go to A. How many are in A in the long run?`, num: v, tol: .06, hint: 'At rest, both flows are equal: p · A = q · B.', steps: [`$${p}\\,A = ${q}\\,B$, so A has the share $\\frac{${q}}{${p + q}}$`, `$${n} \\cdot \\frac{${q}}{${p + q}} = ${plain(v, 2)}$`] }; } },
    { s: 'The second eigenvalue', make: r => { const p = r.int(2, 45), q = r.int(2, 45), v = 1 - (p + q) / 100; return { q: `Each week, ${p}% go from A to B, and ${q}% go from B to A. One eigenvalue is 1. What is the other one?`, num: v, tol: .0011, hint: 'The sum of both is the sum of the diagonal.', steps: [`Diagonal: $${plain(1 - p / 100, 2)} + ${plain(1 - q / 100, 2)} = ${plain(2 - (p + q) / 100, 2)}$`, `Minus 1: $${plain(v, 2)}$`] }; } },
    { s: 'How long until calm?', make: r => { const l = r.pick([.5, .6, .7, .8, .9, .95, .98]), s = r.pick([10, 20, 50, 100]), v = Math.log(s) / -Math.log(l); return { q: `The second eigenvalue is ${l}. After how many whole weeks is the missing part smaller than one ${s}th of the start?`, num: Math.floor(v) + 1, tol: .01, hint: `${l}ⁿ < 1/${s}. Use logarithms (T2).`, steps: [`$n > \\frac{\\ln ${s}}{-\\ln ${l}} = ${plain(v, 2)}$`, `So ${Math.floor(v) + 1} weeks`] }; } },
    { s: 'One round of the iteration', make: r => { const A = [[r.int(1, 6), r.int(1, 5)], [r.int(1, 5), r.int(1, 6)]], x = [r.int(1, 3), r.int(0, 3)], y = A.map(q => dotp(q, x)), v = y[0] / norm(y); return { q: `$A = ${mat(A)}$, $x = ${vec(x)}$. Do one round: multiply, then divide by the length. What is the first number of the new $x$ (three decimals)?`, num: v, tol: .0011, hint: 'Length = root of the sum of the squares', steps: [`$Ax = (${y[0]}, ${y[1]})$`, `Length: $\\sqrt{${y[0] ** 2 + y[1] ** 2}} = ${plain(norm(y), 3)}$`, `$${y[0]} / ${plain(norm(y), 3)} = ${plain(v, 4)}$`] }; } },
    { s: 'Importance that flows', make: r => { const a = r.int(5, 40), b = r.int(5, 40), c = r.int(5, 20), k = r.int(1, 5), l = r.int(1, 5), m = r.int(1, 4), v = a / k + b / l + c / m; return { q: `Three customers buy from company S. Their importance is ${a}%, ${b}% and ${c}%. The first one has ${k} ${k === 1 ? 'supplier' : 'suppliers'} in total, the second ${l}, the third ${m}. What is the importance of S, in percent?`, num: v, tol: .06, hint: 'Each customer divides its importance equally.', steps: [`$\\frac{${a}}{${k}} + \\frac{${b}}{${l}} + \\frac{${c}}{${m}} = ${plain(v, 2)}$`] }; } },
    /* Part 3: 10-14 */
    { s: 'A right angle', make: r => { const a = r.int(1, 9), b = r.int(1, 9), c = r.int(1, 9), k = r.pick([-6, -5, -4, -3, -2, 2, 3, 4, 5]), v = -(a * b + c * k) / r.pick([1]); return { q: `Two eigenvectors of a symmetric table have different eigenvalues: $(${a}, ${c}, 1)$ and $(${b}, ${k}, z)$. What is $z$?`, num: v, tol: .001, hint: 'Their dot product is 0.', steps: [`$${a} \\cdot ${b} + ${c} \\cdot (${k}) + z = 0$`, `$z = ${v}$`] }; } },
    { s: 'The value of the hill', make: r => { const a = r.int(-4, 9), b = r.int(-5, 5), d = r.int(-4, 9), x = r.int(-3, 3), y = r.int(1, 4), v = a * x * x + 2 * b * x * y + d * y * y; return { q: `$A = ${mat([[a, b], [b, d]])}$ and $x = ${vec([x, y])}$. Calculate $x^{\\mathsf T} A x$.`, num: v, tol: .001, hint: 'a x² + 2 b x y + d y²', steps: [`$${a} \\cdot ${x * x} + 2 \\cdot (${b}) \\cdot (${x * y}) + ${d} \\cdot ${y * y} = ${v}$`] }; } },
    { s: 'The largest variance', make: r => { const a = r.int(2, 30), d = r.int(2, 30), b = r.int(1, Math.floor(root(a * d) * .95)), t = eig2([[a, b], [b, d]]); return { q: `Two products have the variances ${a} and ${d} and the covariance ${b}. What is the largest variance of any mixture with length 1? (Two decimals.)`, num: t[0], tol: .011, hint: 'The larger eigenvalue', steps: [`Sum ${a + d}, product $${a} \\cdot ${d} - ${b}^2 = ${a * d - b * b}$`, `$\\lambda = \\frac{${a + d}}{2} + \\sqrt{\\frac{${a + d}^2}{4} - ${a * d - b * b}} = ${plain(t[0], 3)}$`] }; } },
    { s: 'How much in one direction?', make: r => { const n = r.int(3, 5), L = Array.from({ length: n }, () => r.int(1, 40)).sort((a, b) => b - a), v = 100 * L[0] / sum(L); return { q: `The covariance table of ${n} products has the eigenvalues ${L.slice(0, -1).join(', ')} and ${L[n - 1]}. What percentage of all variance lies in the first direction?`, num: v, tol: .06, hint: 'Largest / sum', steps: [`$${L[0]} / ${sum(L)} = ${plain(v, 2)}\\%$`] }; } },
    { s: 'The sum stays', make: r => { const n = r.int(3, 4), D = Array.from({ length: n }, () => r.int(4, 30)), L = [...D].sort((a, b) => b - a), s = sum(D); for (let t = 0; t < 3; t++) { const i = r.int(0, n - 2), j = r.int(i + 1, n - 1), m = r.int(0, Math.max(0, Math.min(6, L[j] - 1))); L[i] += m; L[j] -= m; L.sort((a, b) => b - a); } const k = L.slice(0, -1), v = L[n - 1]; return { q: `Variances of ${n} products: ${D.slice(0, -1).join(', ')} and ${D[n - 1]}. The first eigenvalues of their covariance table are ${k.slice(0, -1).join(', ')} and ${k.at(-1)}. What is the last one?`, num: v, tol: .001, hint: 'The sum of the diagonal is the sum of the eigenvalues.', steps: [`Sum of the variances: ${s}`, `$${s} - ${k.join(' - ')} = ${v}$`] }; } },
    /* Part 4: 15-19 */
    { s: 'One number of XᵀX', make: r => { const X = Array.from({ length: 3 }, () => [r.int(-3, 6), r.int(-3, 6)]), v = sum(X.map(q => q[0] * q[1])); return { q: `$X = ${mat(X)}$. What stands in row 1, column 2 of $X^{\\mathsf T}X$?`, num: v, tol: .001, hint: 'First column times second column', steps: [`$${X.map(q => `(${q[0]}) \\cdot (${q[1]})`).join(' + ')} = ${v}$`] }; } },
    { s: 'From the square to σ', make: r => { const X = [[r.int(1, 7), r.int(0, 5)], [r.int(0, 5), r.int(1, 7)]], c = (i, j) => X[0][i] * X[0][j] + X[1][i] * X[1][j], G = [[c(0, 0), c(0, 1)], [c(1, 0), c(1, 1)]], t = eig2(G); return { q: `For a table $X$, $X^{\\mathsf T}X = ${mat(G)}$. What is the largest singular value of $X$? (Two decimals.)`, num: root(t[0]), tol: .011, hint: 'The root of the larger eigenvalue', steps: [`Sum ${G[0][0] + G[1][1]}, product ${G[0][0] * G[1][1] - G[0][1] ** 2}, so $\\lambda = ${plain(t[0], 3)}$`, `$\\sigma_1 = \\sqrt{${plain(t[0], 3)}} = ${plain(root(t[0]), 3)}$`] }; } },
    { s: 'One cell of one layer', make: r => { const s = r.int(20, 300), u = r.int(-60, 60) / 100, v = r.int(5, 60) / 100, w = s * u * v; return { q: `A layer has the weight σ = ${s}. The number of the product is u = ${fmt(u, 2)}, the number of the week is v = ${v}. What does this layer add to the cell?`, num: w, tol: .02, hint: 'σ · u · v', steps: [`$${s} \\cdot (${plain(u, 2)}) \\cdot ${v} = ${plain(w, 3)}$`] }; } },
    { s: 'All squares', make: r => { let X, T, s1, v; do { X = Array.from({ length: r.int(2, 4) }, () => [r.int(-6, 9), r.int(-6, 9)]); T = sum(X.flat().map(x => x * x)); const c = (i, j) => sum(X.map(q => q[i] * q[j])), t = eig2([[c(0, 0), c(0, 1)], [c(0, 1), c(1, 1)]]); s1 = Math.round(root(t[0]) * 100) / 100; v = root(Math.max(0, T - s1 * s1)); } while (v < 2); return { q: `$X = ${mat(X)}$ has two singular values. The first one is ${plain(s1, 2)}. What is the second one? (One decimal.)`, num: v, tol: .06, hint: 'The sum of all squared cells is σ₁² + σ₂².', steps: [`Squares of the cells: ${T}`, `$\\sigma_2 = \\sqrt{${T} - ${plain(s1, 2)}^2} = ${plain(v, 3)}$`] }; } },
    { s: 'How strongly does it follow?', make: r => { const n = 4, V = r.pick([[.5, .5, .5, .5], [.5, .5, -.5, -.5], [.1, .1, .7, .7], [.8, .4, .4, .2]]), x = Array.from({ length: n }, () => r.int(-4, 12)), v = dotp(V, x); return { q: `A rhythm over four weeks is $v = (${V.join(', ')})$. A product sold $(${x.join(', ')})$ (as differences from its usual sales). How far does it go in the direction of $v$?`, num: v, tol: .011, hint: 'The shadow: the dot product, because v has length 1.', steps: [`$${V.map((a, i) => `${a} \\cdot (${x[i]})`).join(' + ')} = ${plain(v, 2)}$`] }; } },
    /* Part 5: 20-23 */
    { s: 'Explained by k layers', make: r => { const n = r.int(4, 6), S = Array.from({ length: n }, () => r.int(1, 20)).sort((a, b) => b - a), k = r.int(1, n - 2), q = S.map(x => x * x), v = 100 * sum(q.slice(0, k)) / sum(q); return { q: `Singular values: ${S.slice(0, -1).join(', ')} and ${S[n - 1]}. What percentage of the squares ${k === 1 ? 'does the first layer' : `do the first ${k} layers`} hold?`, num: v, tol: .06, hint: 'Squares first, then add.', steps: [`Squares: ${q.join(', ')}. Sum: ${sum(q)}`, `$${sum(q.slice(0, k))} / ${sum(q)} = ${plain(v, 2)}\\%$`] }; } },
    { s: 'The typical error of a cell', make: r => { const m = r.int(10, 60), n = r.int(10, 60), S = [r.int(5, 40), r.int(4, 30), r.int(2, 20)].sort((a, b) => b - a), v = root(sum(S.map(x => x * x)) / (m * n)); return { q: `A table has ${m} rows and ${n} columns. You throw away three layers with σ = ${S[0]}, ${S[1]} and ${S[2]}. What is the typical error of a cell (root of the mean squared error, three decimals)?`, num: v, tol: .0011, hint: 'Root of (sum of the squares / number of cells)', steps: [`Sum: ${sum(S.map(x => x * x))}, cells: ${m * n}`, `$\\sqrt{${plain(sum(S.map(x => x * x)) / (m * n), 5)}} = ${plain(v, 4)}$`] }; } },
    { s: 'Numbers to store', make: r => { const m = r.int(20, 900) * 10, n = r.int(5, 40) * 10, k = r.int(1, 12), v = 100 * k * (m + n + 1) / (m * n); return { q: `A table has ${plain(m)} products and ${n} weeks. You store ${k} ${k === 1 ? 'layer' : 'layers'} (each with a list for the products, a list for the weeks and its σ). How many percent of the original numbers is this?`, num: v, tol: .011, hint: 'k · (m + n + 1) / (m · n)', steps: [`$${k} \\cdot ${m + n + 1} = ${k * (m + n + 1)}$`, `$/ ${m * n} = ${plain(v, 3)}\\%$`] }; } },
    { s: 'Shadow and error', make: r => { const x = [r.int(1, 12), r.int(-6, 12)], [a, b, c] = r.pick([[3, 4, 5], [4, 3, 5], [5, 12, 13], [8, 6, 10]]), s = (a * x[0] + b * x[1]) / c, v = x[0] ** 2 + x[1] ** 2 - s * s; return { q: `A row of the table is $(${x.join(', ')})$. The rhythm is $v = (${plain(a / c, 4).replace(/0+$/, '')}, ${plain(b / c, 4).replace(/0+$/, '')})$, with length 1. What is the squared error if you replace the row by its shadow on $v$?`, num: v, tol: .02 + .001 * v, hint: 'Squared length minus squared shadow', steps: [`Shadow: ${fmt(s, 3)}`, `$${x[0] ** 2 + x[1] ** 2} - ${plain(s * s, 3)} = ${plain(v, 3)}$`] }; } },
    /* Part 6: 24-27 */
    { s: 'How many are above the bar?', make: r => { const b = r.int(12, 40) / 10, k = r.int(1, 6), S = [...Array.from({ length: k }, () => b + r.int(1, 90) / 10), ...Array.from({ length: 7 - k }, () => Math.max(.2, b - r.int(1, 12) / 10))].sort((x, y) => y - x); return { q: `Shares of the first seven directions, in percent: ${S.map(x => plain(x, 1)).join('; ')}. The first direction of shuffled tables had at most ${plain(b, 1)}. How many directions are above the bar?`, num: k, tol: .01, hint: 'Compare each one with the bar.', steps: [`Larger than ${plain(b, 1)}: ${S.slice(0, k).map(x => plain(x, 1)).join('; ')}`, `So ${k}`] }; } },
    { s: 'The share of pure luck', make: r => { const m = r.int(10, 90) * 10, n = r.int(5, 20) * 10, v = 100 * (root(m) + root(n)) ** 2 / (m * n); return { q: `For a table of pure noise with m rows and n columns (variance 1), the first σ² is about $(\\sqrt m + \\sqrt n)^2$, and the sum of all squares is about m · n. How many percent does the first direction hold by luck, if m = ${m} and n = ${n}?`, num: v, tol: .011, hint: 'Put in the numbers.', steps: [`$(${plain(root(m), 3)} + ${plain(root(n), 3)})^2 = ${plain((root(m) + root(n)) ** 2, 2)}$`, `$/ ${m * n} = ${plain(v, 3)}\\%$`] }; } },
    { s: 'Fill the hole', make: r => { const S = [r.int(20, 90), r.int(10, 40)], u = [r.int(-20, 20) / 100, r.int(-20, 20) / 100], v = [r.int(-30, 30) / 100, r.int(-30, 30) / 100], w = S[0] * u[0] * v[0] + S[1] * u[1] * v[1]; return { q: `Two layers: σ = ${S[0]} and ${S[1]}. For this product, u = ${fmt(u[0], 2)} and ${fmt(u[1], 2)}. For this week, v = ${fmt(v[0], 2)} and ${fmt(v[1], 2)}. Which value do you put into the hole? (Two decimals.)`, num: w, tol: .011, hint: 'σ₁u₁v₁ + σ₂u₂v₂', steps: [`$${plain(S[0] * u[0] * v[0], 4)} + (${plain(S[1] * u[1] * v[1], 4)}) = ${plain(w, 4)}$`] }; } },
    { s: 'How much is explained?', make: r => { const a = r.int(80, 120) / 100, b = Math.round(a * r.int(60, 97)) / 100, v = 100 * (1 - b * b / a / a); return { q: `Typical error in the hidden cells: ${plain(a, 2)} without any layer, ${plain(b, 2)} with the best number of layers. By how many percent did the <b>squared</b> error fall?`, num: v, tol: .11, hint: '1 − (new / old)²', steps: [`$1 - \\left(\\frac{${plain(b, 2)}}{${plain(a, 2)}}\\right)^2 = ${plain(v, 2)}\\%$`] }; } },
    /* Part 7: 28-31 */
    { s: 'The condition number', make: r => { const a = r.int(20, 900) / 10, b = r.int(1, 60) / 10; return { q: `The largest singular value of a table is ${plain(Math.max(a, b), 1)}, the smallest one is ${plain(Math.min(a, b), 1)}. What is the condition number?`, num: Math.max(a, b) / Math.min(a, b), tol: .06, hint: 'Largest / smallest', steps: [`$${plain(Math.max(a, b), 1)} / ${plain(Math.min(a, b), 1)} = ${plain(Math.max(a, b) / Math.min(a, b), 2)}$`] }; } },
    { s: 'How large can the mistake become?', make: r => { const k = r.int(2, 500), e = r.pick([.1, .2, .5, 1, 2]); return { q: `A system of equations has the condition number ${k}. The numbers on the right side are wrong by ${e}%. By how many percent can the solution be wrong, in the worst case?`, num: k * e, tol: .011, hint: 'Condition number times the relative mistake', steps: [`$${k} \\cdot ${e}\\% = ${plain(k * e, 1)}\\%$`] }; } },
    { s: 'The filter of ridge', make: r => { const s = r.int(1, 120) / 10, l = r.pick([.5, 1, 2, 5, 10, 20]), v = 100 * s * s / (s * s + l); return { q: `A direction has σ = ${plain(s, 1)}. Ridge uses λ = ${l}. How many percent of this direction does ridge keep?`, num: v, tol: .06, hint: 'σ² / (σ² + λ)', steps: [`$\\frac{${plain(s * s, 2)}}{${plain(s * s + l, 2)}} = ${plain(v, 2)}\\%$`] }; } },
    { s: 'Along one direction', make: r => { const s = r.int(1, 80) / 10, c = r.int(-40, 40) / 10 || 1.5, l = r.pick([0, 1, 4, 10]), v = s * c / (s * s + l); return { q: `For one direction, σ = ${plain(s, 1)} and $u^{\\mathsf T}y = ${plain(c, 1)}$. How far do the coefficients go along this direction, ${l ? `with ridge and λ = ${l}` : 'with least squares'}? (Three decimals.)`, num: v, tol: .0011 + .0005 * Math.abs(v), hint: l ? 'Filter · uᵀy / σ = σ · uᵀy / (σ² + λ)' : 'uᵀy / σ', steps: [l ? `$\\frac{${plain(s, 1)} \\cdot (${plain(c, 1)})}{${plain(s * s, 2)} + ${l}} = ${plain(v, 4)}$` : `$${plain(c, 1)} / ${plain(s, 1)} = ${plain(v, 4)}$`] }; } }],
  quiz: [
    { q: 'What is an eigenvector?', opts: [['An arrow that the matrix only stretches', 'It stays on its line.'], ['The longest row of a matrix', 'Rows have nothing to do with it.'], ['An arrow of length 1', 'We often choose it so, but this is not the point.']] },
    { q: '$\\begin{pmatrix} 7 & 2 \\\\ 2 & 4 \\end{pmatrix}$: what is the larger eigenvalue?', num: 8, tol: .001, hint: 'Sum 11, product 24', why: '8 + 3 = 11 and 8 · 3 = 24.' },
    { q: 'What do the first and the second eigenvalue of the pallets say?', opts: [['Where the system goes, and how fast', '1 stays, 0.6 dies out.'], ['How many pallets are in each depot', 'This is in the eigenvector.'], ['The best and the second best depot', 'They are no scores.']] },
    { q: 'What does the power iteration need?', opts: [['Only products of the table with a vector', 'So it works for a million rows.'], ['The determinant', 'Nobody calculates it for large tables.'], ['A symmetric table', 'It also worked for the pallets and the companies.']] },
    { q: 'What is special about symmetric tables?', opts: [['Real eigenvectors at right angles', 'A new set of axes.'], ['All eigenvalues are positive', 'Not always: a saddle has one negative.'], ['They have no noise', 'They are only mirrors.']] },
    { q: 'Variances 10 and 6, eigenvalues 13 and … ?', num: 3, tol: .001, hint: 'The sum stays.', why: '10 + 6 = 13 + 3.' },
    { q: 'Where do the singular values of X come from?', opts: [['They are the roots of the eigenvalues of XᵀX', 'σ² is the squared length of an image.'], ['They are the largest cells of X', 'No cell is special.'], ['They are the means of the columns', 'No.']] },
    { q: 'σ = 4, 2 and 2. How many percent of the squares does the first layer hold?', num: 66.7, tol: .1, hint: '16 / 24', why: 'Squares: 16, 4, 4.' },
    { q: 'What did Eckart and Young prove?', opts: [['The first k layers are the best table with k rhythms', 'The error is the sum of the other σ².'], ['Every table has 7 dimensions', 'This was only our shop.'], ['More layers forecast better', 'The hidden cells said no.']] },
    { q: 'Why did 8 layers "explain" 80% of the pieces, but 34% of the rhythms?', opts: [['The squares of the large products rule the first number', 'The unit decides what a direction is.'], ['The logarithm destroys information', 'It only changes what counts.'], ['One of the programs was wrong', 'Both were right.']] },
    { q: 'How did you find out that 7 directions are real?', opts: [['Compared with tables whose rows were shuffled', 'Nonsense had 1.9% at best.'], ['They had nice names', 'People find names for everything.'], ['Their eigenvalues were positive', 'All eigenvalues of XᵀX are.']] },
    { q: 'σ = 3, λ = 1. How many percent of this direction does ridge keep?', num: 90, tol: .1, hint: '9 / 10', why: 'σ²/(σ² + λ).' },
    { q: 'Why do the coefficients of twins jump?', opts: [['The formula divides by a tiny σ', 'The data say nothing about the difference of the twins.'], ['The computer rounds badly', 'The noise in the data is enough.'], ['There are too many rows', 'More rows would help.']] }],
  handoff: ['k7', 'You can take a table apart into its directions, and you know how many are real. Now turn the table around: not the products, but the customers. More than 4,000 of them bought something in one year, from a student who buys once to a company that buys every week. In the next lesson you use your directions as a map (principal components), let a program look for groups on it (k-means), and learn why it always finds some, even where there are none.'],
  figs: {
    turn(b) { figure(b, 'Look for the arrows that do not turn', 'Turn the green arrow x. The red arrow is Ax.'); const M = { p: ['Pallets', [[.9, .3], [.1, .7]]], m: ['A mirror table', [[1.25, .5], [.5, .5]]], r: ['A rotation', [[.77, -.64], [.64, .77]]] }; let k = 'p', a = 70; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 330, w => { const A = M[k][1], S = Math.min(w / 2, 165) / 1.62, cx = w / 2, cy = 165, x = [Math.cos(a * Math.PI / 180), Math.sin(a * Math.PI / 180)], y = A.map(q => dotp(q, x)), P = v => `${cx + v[0] * S} ${cy - v[1] * S}`, ar = (v, c, t) => { const n = norm(v) || 1, u = [v[0] / n, v[1] / n], h = [v[0] - u[0] * .11, v[1] - u[1] * .11], q = [-u[1] * .055, u[0] * .055]; return `<path d="M${P([0, 0])}L${P(h)}" stroke="var(--${c})" stroke-width="4"/><path d="M${P(v)}L${P([h[0] + q[0], h[1] + q[1]])}L${P([h[0] - q[0], h[1] - q[1]])}Z" fill="var(--${c})"/><text x="${cx + (v[0] + u[0] * .13) * S}" y="${cy - (v[1] + u[1] * .13) * S + 5}" text-anchor="middle" font-weight="700" fill="var(--${c})">${t}</text>`; }, on = Math.abs(x[0] * y[1] - x[1] * y[0]) / (norm(y) || 1) < .012; return `<path d="M${cx - 1.6 * S} ${cy}H${cx + 1.6 * S}M${cx} 5V325" stroke="var(--line)"/><circle cx="${cx}" cy="${cy}" r="${S}" fill="none" stroke="var(--line)" stroke-dasharray="4 5"/>` + (on ? `<path d="M${P([-1.6 * x[0], -1.6 * x[1]])}L${P([1.6 * x[0], 1.6 * x[1]])}" stroke="var(--navy)" stroke-width="2" stroke-dasharray="6 5"/>` : '') + ar(y, 'hot', on ? '' : 'Ax') + ar(x, 'teal', on ? '' : 'x'); }, 'An arrow of length one and its image', true), go = () => { draw(); const A = M[k][1], x = [Math.cos(a * Math.PI / 180), Math.sin(a * Math.PI / 180)], y = A.map(q => dotp(q, x)), c = x[0] * y[1] - x[1] * y[0], g = Math.atan2(c, dotp(x, y)) * 180 / Math.PI; say.innerHTML = Math.abs(c) / norm(y) < .012 ? `<b>One line!</b> This is an eigenvector, and λ is about ${fmt(dotp(x, y), 2)}.` : `x is turned by ${fmt(Math.abs(g), 0)}° ${g > 0 ? 'to the left' : 'to the right'}, and its length becomes ${fmt(norm(y), 2)}.${k === 'r' ? ' Try all angles. This table turns every arrow.' : ''}`; }; b.append(say); controls(b, seg('Table', Object.entries(M).map(([i, m]) => [i, m[0]]), k, v => { k = v; go(); }), range('Angle of x', { min: 0, max: 180, value: a, show: v => v + '°' }, v => { a = v; go(); })); go(); },
    iterate(b) { figure(b, 'Any arrow turns to the first one', 'The start is almost at a right angle to the first eigenvector (dashed). One step is one multiplication.'); let n = 0, q = .7; const say = el('<p class="say" role="status"></p>'), D = Math.PI / 180, at = i => { const c = Math.cos(80 * D), s = Math.sin(80 * D) * q ** i; return Math.atan2(s, c) / D; }, draw = plot(b, 250, w => { const S = Math.min(w / 2 - 20, 205), cx = w / 2, cy = 232, P = (g, l) => `${cx + Math.cos((g + 30) * D) * S * l} ${cy - Math.sin((g + 30) * D) * S * l}`; return `<path d="M${cx - S} ${cy}A${S} ${S} 0 0 1 ${cx + S} ${cy}" fill="none" stroke="var(--line)"/><path d="M${cx} ${cy}L${P(0, 1.06)}" stroke="var(--navy)" stroke-width="2.5" stroke-dasharray="7 5"/>` + Array.from({ length: n + 1 }, (_, i) => `<path d="M${cx} ${cy}L${P(at(i), .97)}" stroke="var(--${i === n ? 'hot' : 'teal'})" stroke-width="${i === n ? 5 : 2.5}" opacity="${i === n ? 1 : .25 + .5 * i / (n + 1)}" stroke-linecap="round"/>`).join('') + `<circle cx="${cx}" cy="${cy}" r="4" fill="var(--ink)"/>`; }, 'Arrows that turn step by step to a dashed line', true), go = () => { draw(); say.innerHTML = `After ${n} ${n === 1 ? 'round' : 'rounds'}, the arrow is <b>${fmt(at(n), at(n) < 1 ? 2 : 1)}°</b> away. ${q === .95 ? 'With λ₂ so near to λ₁, the two arrows are hard to tell apart. It takes long.' : q === .3 ? 'A clear winner is found at once.' : ''}`; }; b.append(say); controls(b, range('Rounds', { min: 0, max: 20, value: 0 }, v => { n = v; go(); }), seg('Second eigenvalue / first', [[.3, 'λ₂/λ₁ = 0.3'], [.7, '0.7'], [.95, '0.95']], q, v => { q = +v; go(); })); go(); },
    web(b) { figure(b, 'Importance flows', 'Each customer sends its importance along the lines to its suppliers. All start with 20%.'); const N = ['Steel', 'Screws', 'Motors', 'Pumps', 'Ships'], B0 = { 4: [3, 2, 0], 3: [2, 1, 0], 2: [0, 1], 1: [0], 0: [3, 4] }; let n = 0, cut = 0; const say = el('<p class="say" role="status"></p>'), run = () => { const B = { ...B0, 0: cut ? [3] : [3, 4] }; let x = Array(5).fill(.2); for (let i = 0; i < n; i++) { const y = Array(5).fill(0); for (const c in B) for (const s of B[c]) y[s] += x[c] / B[c].length; x = y; } return { x, B }; }, draw = plot(b, 330, w => { const { x, B } = run(), cx = w / 2, cy = 172, Q = Math.min(w / 2 - 62, 215), P = N.map((_, i) => { const g = -Math.PI / 2 + i * 2 * Math.PI / 5; return [cx + Math.cos(g) * Q, cy + Math.sin(g) * 118]; }), rad = v => 10 + 62 * root(Math.max(0, v)); let o = ''; for (const c in B) for (const s of B[c]) { const [a, d] = [P[c], P[s]], L = Math.hypot(d[0] - a[0], d[1] - a[1]), u = [(d[0] - a[0]) / L, (d[1] - a[1]) / L], z = 5, e = [d[0] - u[0] * (rad(x[s]) + 5) - u[1] * z, d[1] - u[1] * (rad(x[s]) + 5) + u[0] * z], f = [a[0] - u[1] * z, a[1] + u[0] * z], W = 1 + 22 * x[c] / B[c].length; o += `<path d="M${f}L${e}" stroke="var(--teal)" stroke-width="${W}" opacity=".45"${x[c] > .01 ? ` data-go="${(L / 62).toFixed(1)},hot,1,${(2.5 + 9 * x[c] / B[c].length).toFixed(1)}"` : ''}/><path d="M${e}l${-u[0] * 11 - u[1] * (W / 2 + 4)} ${-u[1] * 11 + u[0] * (W / 2 + 4)}l${u[1] * (W + 8)} ${-u[0] * (W + 8)}Z" fill="var(--teal)"/>`; } return o + P.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="${rad(x[i])}" fill="var(--navy)"/><text x="${p[0]}" y="${p[1] + 5}" text-anchor="middle" font-weight="700" style="fill:var(--bg)">${x[i] > .02 ? pc(x[i]) : ''}</text><text x="${p[0]}" y="${p[1] + (i < 2 || i === 4 ? -rad(x[i]) - 6 : rad(x[i]) + 17)}" text-anchor="middle" font-weight="650">${N[i]}</text>`).join(''); }, 'Network of five companies', true), go = () => { draw(); const { x } = run(); say.innerHTML = `Round ${n}: ${N.map((t, i) => `${t} ${pc(x[i], 1)}`).join(', ')}. ${cut ? 'The steel company does not buy ships any more. <b>Now nobody buys them, and their importance is gone.</b> One contract, and the whole ranking moves.' : n > 9 ? '<b>Nothing moves any more: x = Mx.</b>' : ''}`; }; b.append(say); controls(b, range('Rounds', { min: 0, max: 20, value: 0 }, v => { n = v; go(); }), seg('Steel company', [[0, 'Steel buys ships'], [1, 'Steel buys none']], 0, v => { cut = +v; go(); })); go(); },
    ellipse(b) { figure(b, 'Where is the cloud long?', '400 invented weeks, as differences from the mean, in thousand pieces. Variances 5 and 2.'); let c = 2, a = 60; const G = (() => { const r = dice(7), g = () => { const u = r.int(1, 9999) / 1e4, v = r.int(0, 9999) / 1e4; return root(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }; return Array.from({ length: 400 }, () => [g(), g()]); })(), say = el('<p class="say" role="status"></p>'), D = Math.PI / 180, draw = plot(b, 330, w => { const S = Math.min(w / 2, 165) / 8, cx = w / 2, cy = 165, l1 = root(5), l2 = c / l1, l3 = root(2 - l2 * l2), t = eig2([[5, c], [c, 2]]), q = Math.abs(c) < 1e-9 ? [1, 0] : (v => v.map(x => x / norm(v)))([c, t[0] - 5]), P = (x, y) => `${cx + x * S} ${cy - y * S}`, ax = (v, l, k) => `<path d="M${P(-v[0] * 2.4 * l, -v[1] * 2.4 * l)}L${P(v[0] * 2.4 * l, v[1] * 2.4 * l)}" stroke="var(--${k})" stroke-width="4" stroke-linecap="round"/>`, u = [Math.cos(a * D), Math.sin(a * D)]; return `<path d="M${cx - 7.6 * S} ${cy}H${cx + 7.6 * S}M${cx} 6V324" stroke="var(--line)"/>` + G.map(([x, y]) => `<circle cx="${cx + l1 * x * S}" cy="${cy - (l2 * x + l3 * y) * S}" r="2.6" fill="var(--teal)" opacity=".45"/>`).join('') + ax(q, root(t[0]), 'navy') + ax([-q[1], q[0]], root(Math.max(t[1], 0)), 'blue') + `<path d="M${P(-u[0] * 7, -u[1] * 7)}L${P(u[0] * 7, u[1] * 7)}" stroke="var(--hot)" stroke-width="2.5" stroke-dasharray="7 5"/><text x="${cx + 7.5 * S}" y="${cy - 7}" text-anchor="end">product 1</text><text x="${cx + 7}" y="17">product 2</text>`; }, 'Cloud of points with its long and its short axis', true), go = () => { draw(); const t = eig2([[5, c], [c, 2]]), u = [Math.cos(a * D), Math.sin(a * D)], v = 5 * u[0] ** 2 + 2 * c * u[0] * u[1] + 2 * u[1] ** 2; say.innerHTML = `Eigenvalues <b>${fmt(t[0], 2)}</b> and <b>${fmt(t[1], 2)}</b>, together always 7. Along your red line, the variance is <b>${fmt(v, 2)}</b>. ${t[0] - v < .03 ? '<b>You found the long axis.</b>' : v - t[1] < .03 ? '<b>This is the calmest mixture.</b>' : ''}`; }; b.append(legend([['Long axis', 'var(--navy)'], ['Short axis', 'var(--blue)'], ['Your mixture', 'var(--hot)']]), say); controls(b, range('Direction of your mixture', { min: 0, max: 180, value: 60, show: v => v + '°' }, v => { a = v; go(); }), range('Covariance', { min: -3, max: 3, step: .5, value: 2, show: v => fmt(v, 1) }, v => { c = v; go(); })); go(); },
    stack(b) { figure(b, 'Build the shop from layers', 'Each line is a product, each column a week. Violet: more than usual. Red: less.'); let k = 0, m = 0; const { P } = OLD(), { V, score } = DIR(), o = P.map((_, i) => i).sort((x, y) => score[y][0] - score[x][0]), r = dice(5), any = Array.from({ length: 24 }, () => r.int(0, P.length - 1)).sort((x, y) => score[y][0] - score[x][0]), R = [[...o.slice(0, 12), ...o.slice(-12)], any], say = el('<p class="say" role="status"></p>'), cell = (i, j) => { let s = 0; for (let d = 0; d < k; d++) s += score[i][d] * V[d][j]; return s; }, draw = plot(b, (b.clientWidth || 700) < 640 ? 470 : 300, w => { const narrow = w < 640, W = narrow ? w : (w - 24) / 2, H = narrow ? 196 : 250, pic = (f, x0, y0, t) => { const cw = W / 102, ch = H / 24, path = Array(8).fill(''); R[m].forEach((i, a) => { for (let j = 0; j < 102; j++) { const v = f(i, j), c = v > 1.6 ? 0 : v > .8 ? 1 : v > .3 ? 2 : v < -1.6 ? 5 : v < -.8 ? 4 : v < -.3 ? 3 : -1; if (c >= 0) path[c] += `M${(x0 + j * cw).toFixed(1)} ${(y0 + a * ch).toFixed(1)}h${(cw + .3).toFixed(1)}v${(ch - .8).toFixed(1)}h${(-cw - .3).toFixed(1)}z`; } }); return `<text x="${x0}" y="${y0 - 8}" font-weight="650">${t}</text><rect x="${x0}" y="${y0}" width="${W}" height="${H}" fill="var(--line)" opacity=".35"/>` + path.map((d, c) => d ? `<path d="${d}" fill="var(--${c < 3 ? 'navy' : 'hot'})" opacity="${[1, .62, .28, .28, .62, 1][c]}"/>` : '').join(''); }; return pic((i, j) => P[i].z[j], 0, 24, 'The truth') + pic(cell, narrow ? 0 : W + 24, narrow ? 24 + H + 40 : 24, `${k} ${k === 1 ? 'layer' : 'layers'}`); }, 'Two pictures of 24 products over 102 weeks', true), go = () => { draw(); let a = 0, t = 0; for (const i of R[m]) for (let j = 0; j < 102; j++) { a += (P[i].z[j] - cell(i, j)) ** 2; t += P[i].z[j] ** 2; } say.innerHTML = `${k} ${k === 1 ? 'layer holds' : 'layers hold'} <b>${pc(sum(SHARE.slice(0, k)), 1)}</b> of all 662 products, and ${pc(1 - a / t, 0)} of these 24. ${m === 0 ? k ? 'The upper half is winter, the lower half is summer. These 24 follow the first direction best.' : 'Add the first layer.' : 'Chosen by a dice. Much of what you see here is noise, and no layer will ever draw it.'}`; }; b.append(say); controls(b, range('Layers', { min: 0, max: 12, value: 0 }, v => { k = v; go(); }), seg('Products', [[0, '12 winter, 12 summer'], [1, '24 by chance']], 0, v => { m = +v; go(); })); go(); },
    rhythm(b) { figure(b, 'The rhythms, found without names', 'Height: the direction v over 102 real weeks. Below: products at both ends.'); let k = 0; const { P, weeks } = OLD(), { V, score } = DIR(), T = [[4.6, 'Jan 10'], [17.4, 'Apr'], [30.4, 'Jul'], [43.6, 'Oct'], [56.7, 'Jan 11'], [69.6, 'Apr'], [82.6, 'Jul'], [95.7, 'Oct']], say = el('<div class="say" role="status"></div>'), lbl = ['Winter and summer', 'New and old fashion', 'Valentine and Easter', 'No clear name', 'No clear name'], draw = plot(b, 270, w => { const F = frame(w, 270, [0, 105, T.map(t => t[0]).filter((_, i) => w > 480 || i % 2 === 0), '', v => T.find(t => t[0] === v)[1]], [-.3, .3, [-.2, 0, .2], 'v', v => fmt(v, 1)], 42), v = V[k], bw = Math.max(1.5, (F.X(1) - F.X(0)) * .8); return F.grid + `<path d="M${F.X(0)} ${F.Y(0)}H${F.X(105)}" stroke="var(--ink)"/>` + weeks.map((q, i) => { const a = F.Y(Math.max(0, v[i])), c = F.Y(Math.min(0, v[i])); return `<rect x="${F.X(q) - bw / 2}" y="${a}" width="${bw}" height="${Math.max(.5, c - a)}" fill="var(--${v[i] > 0 ? 'navy' : 'hot'})"/>`; }).join(''); }, 'Bars of one direction over two years', true), go = () => { draw(); const o = P.map((_, i) => i).sort((x, y) => score[y][k] - score[x][k]), n = a => a.map(i => esc(P[i].name)).join(', '); say.innerHTML = `<p><b>${lbl[k]}</b>, ${pc(SHARE[k], 1)} of the squares.</p><p>High in the violet weeks: ${n(o.slice(0, 6))}.</p><p>High in the red weeks: ${n(o.slice(-6).reverse())}.</p>`; }; b.append(say); controls(b, seg('Direction', [0, 1, 2, 3, 4].map(i => [i, String(i + 1)]), 0, v => { k = +v; go(); })); go(); },
    scree(b) { figure(b, 'Above the bar of luck', 'Share of the squares for the first 12 directions, in percent.'); let m = 0; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 280, w => { const F = frame(w, 280, [0, 12, [], ''], [0, 10, [0, 2, 4, 6, 8, 10], 'percent'], 34), S = m ? NOISE : SHARE, bw = (F.X(1) - F.X(0)) * .66; return F.grid + S.map((v, i) => `<rect x="${F.X(i + .5) - bw / 2}" y="${F.Y(v * 100)}" width="${bw}" height="${F.Y(0) - F.Y(v * 100)}" rx="2" fill="var(--${m ? 'line' : v > LUCK ? 'teal' : 'blue'})"/><text x="${F.X(i + .5)}" y="${F.Y(0) + 18}" text-anchor="middle">${i + 1}</text>`).join('') + `<path d="M${F.X(0)} ${F.Y(LUCK * 100)}H${F.X(12)}" stroke="var(--hot)" stroke-width="2.5" stroke-dasharray="7 5"/>`; }, 'Bars of the first twelve directions with a line for luck', true), go = () => { draw(); say.innerHTML = m ? 'Shuffled weeks: 1.9%, 1.8%, 1.7%, … Every direction holds about the same. <b>There is no rhythm, but the computer gives you 102 directions anyway.</b>' : 'The real table: <b>seven bars are higher than the best one of the nonsense</b> (dashed line, 1.9%).'; }; b.append(say); controls(b, seg('Table', [[0, 'Real'], [1, 'Weeks shuffled']], 0, v => { m = +v; go(); })); go(); },
    holes(b) { figure(b, 'Visible cells and hidden cells', 'Typical error with more and more layers. An error of 1 is as good as "an average week".'); let i = 1; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 290, w => { const F = frame(w, 290, [0, 20, [0, 5, 10, 15, 20], 'layers'], [.6, 1.1, [.6, .7, .8, .9, 1, 1.1], 'error', v => fmt(v, 1)], 42), L = (c, k) => `<path d="M${HOLES.map(r => F.X(r[0]) + ' ' + F.Y(r[c])).join('L')}" fill="none" stroke="var(--${k})" stroke-width="3"/><circle cx="${F.X(HOLES[i][0])}" cy="${F.Y(HOLES[i][c])}" r="7" fill="var(--${k})"/>`; return F.grid + L(2, 'teal') + L(1, 'hot'); }, 'Two curves of the error against the number of layers', true), go = () => { draw(); const r = HOLES[i]; say.innerHTML = `${r[0]} ${r[0] === 1 ? 'layer' : 'layers'}: visible cells <b>${fmt(r[2], 2)}</b>, hidden cells <b>${fmt(r[1], 2)}</b>. ${r[0] >= 5 && r[0] <= 7 ? '<b>The best guess for the hidden cells.</b>' : r[1] > 1 && r[0] ? 'Worse than no layer at all. These layers have learned noise.' : r[0] > 7 ? 'The visible cells still get better. The hidden ones do not.' : ''}`; }; b.append(legend([['Visible cells', 'var(--teal)'], ['Hidden cells', 'var(--hot)']]), say); controls(b, range('Layers', { min: 0, max: HOLES.length - 1, value: i, show: v => HOLES[v][0] }, v => { i = v; go(); })); go(); },
    filter(b) { figure(b, 'How much of a direction is kept', 'Strong directions are right, weak ones are left.'); let l = 4; const say = el('<p class="say" role="status"></p>'), f = s => s * s / (s * s + l), draw = plot(b, 280, w => { const F = frame(w, 280, [0, 10, [0, 2, 4, 6, 8, 10], 'σ of the direction'], [0, 1, [0, .25, .5, .75, 1], 'kept', v => pc(v)], 48), c = root(l); return F.grid + `<path d="M${F.X(0)} ${F.Y(0)}H${F.X(c)}V${F.Y(1)}H${F.X(10)}" fill="none" stroke="var(--blue)" stroke-width="2.5" stroke-dasharray="7 5"/><path d="M${Array.from({ length: 101 }, (_, i) => F.X(i / 10) + ' ' + F.Y(i || l ? f(i / 10) || 0 : 1)).join('L')}" fill="none" stroke="var(--hot)" stroke-width="3.5"/>` + [.5, 2, 8].map(s => `<circle cx="${F.X(s)}" cy="${F.Y(f(s))}" r="7" fill="var(--navy)"/>`).join(''); }, 'Curve of the filter of ridge and a hard cut', true), go = () => { draw(); say.innerHTML = `λ = ${fmt(l, 1)}. The three points: a weak direction (σ = 0.5) keeps <b>${pc(f(.5))}</b>, a medium one (σ = 2) <b>${pc(f(2))}</b>, a strong one (σ = 8) <b>${pc(f(8))}</b>.`; }; b.append(legend([['Ridge', 'var(--hot)'], ['Hard cut at σ = √λ', 'var(--blue)']]), say); controls(b, range('λ of ridge', { min: .5, max: 30, step: .5, value: l, show: v => fmt(v, 1) }, v => { l = v; go(); })); go(); } } }; }
