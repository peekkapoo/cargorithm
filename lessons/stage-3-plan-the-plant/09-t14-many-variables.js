/* T14: derivatives in many variables. The two desks with their prices and the weekly trucks of the warehouse are invented. The positions of the cities are rounded map coordinates. */
{ const R = String.raw, { sum, mean } = Stat,
  plain = (x, d = 0) => fmt(x, d).replace(/,/g, '').replace('−', '-'), pc = (x, d = 0) => fmt(x * 100, d) + '%', sg = (x, d = 0) => (x < 0 ? '- ' : '+ ') + plain(Math.abs(x), d),
  tab = (h, rows) => `<div class="scroll"><table><thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,
  /* Two desks, prices x and y in 100,000 VND, pieces a week */
  Q1 = (x, y) => 180 - 10 * x + 3 * y, Q2 = (x, y) => 110 - 5 * y + 3 * x, G = (x, y) => (x - 10) * Q1(x, y) + (y - 20) * Q2(x, y), GX = (x, y) => 220 - 20 * x + 6 * y, GY = (x, y) => 180 + 6 * x - 10 * y,
  ALONE = [343 / 19.1, 21 + .3 * 343 / 19.1],
  /* gradient steps on the bowl a x²/2 + b y²/2 */
  walk = (a, b, s, p = [10, 3], n = 30) => { const o = [p]; for (let i = 0; i < n; i++) { const [x, y] = o[o.length - 1]; o.push([x - s * a * x, y - s * b * y]); } return o; },
  /* Seven cities: km east and north of a corner in the southwest, trucks a week */
  CITY = [['Hanoi', 21.03, 105.85, 8], ['Hai Phong', 20.86, 106.68, 3], ['Vinh', 18.67, 105.69, 2], ['Da Nang', 16.05, 108.2, 4], ['Nha Trang', 12.24, 109.19, 3], ['Ho Chi Minh City', 10.82, 106.63, 12], ['Can Tho', 10.03, 105.78, 4]].map(([n, la, lo, w]) => ({ n, x: Math.round((lo - 105) * 107), y: Math.round((la - 10) * 110.6), w })),
  far = (p, C = CITY) => sum(C.map(c => c.w * Math.hypot(p[0] - c.x, p[1] - c.y))), GRAV = (C => { const W = sum(C.map(c => c.w)); return [sum(C.map(c => c.w * c.x)) / W, sum(C.map(c => c.w * c.y)) / W]; })(CITY),
  pull = (p, C = CITY) => C.reduce((g, c) => { const d = Math.hypot(p[0] - c.x, p[1] - c.y) || 1e-9; return [g[0] + c.w * (p[0] - c.x) / d, g[1] + c.w * (p[1] - c.y) / d]; }, [0, 0]),
  weis = (p, C = CITY, n = 1) => { for (let i = 0; i < n; i++) { let a = 0, b = 0, s = 0; C.forEach(c => { const k = c.w / Math.max(1e-9, Math.hypot(p[0] - c.x, p[1] - c.y)); a += k * c.x; b += k * c.y; s += k; }); p = [a / s, b / s]; } return p; }, SPOT = weis(GRAV, CITY, 2000),
  rng3 = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; },
  /* One contour line of f at the height v, as a path: look at each small square and connect the points where f crosses v */
  iso = (f, x0, x1, y0, y1, v, T, n = 48) => { const V = [], X = i => x0 + (x1 - x0) * i / n, Y = j => y0 + (y1 - y0) * j / n; for (let i = 0; i <= n; i++) V.push(Array.from({ length: n + 1 }, (_, j) => f(X(i), Y(j)) - v)); let s = ''; const at = (i, j, k, l) => { const a = V[i][j], b = V[k][l], t = a / (a - b); return `${T.X(X(i) + t * (X(k) - X(i))).toFixed(1)} ${T.Y(Y(j) + t * (Y(l) - Y(j))).toFixed(1)}`; };
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], p = []; for (let e = 0; e < 4; e++) { const [a, b] = c[e], [k, l] = c[(e + 1) % 4]; if (V[a][b] > 0 !== V[k][l] > 0) p.push(at(a, b, k, l)); } for (let q = 0; q + 1 < p.length; q += 2) s += `M${p[q]}L${p[q + 1]}`; } return s; },
  /* Drag with a finger or the mouse inside the drawing of a figure */
  drag = (b, on) => { const h = $('svg', b).parentNode; let held = false; const go = e => { const r = $('svg', b).getBoundingClientRect(); on(e.clientX - r.left, e.clientY - r.top); }; h.style.touchAction = 'none'; h.onpointerdown = e => { held = true; h.setPointerCapture(e.pointerId); go(e); e.preventDefault(); }; h.onpointermove = e => { if (held) go(e); }; h.onpointerup = h.onpointercancel = () => { held = false; }; },
  NP = 'import numpy as np\n';
Lessons.t14 = { code: 'T14', title: 'Derivatives in many variables', cpim: null, lead: 'A factory sells two desks. If you change the price of one, the other one also sells more or less. So "the best price" does not exist. There is only a best pair. T8 found the best value of one number. Now the decision is a point on a map, and you need a compass. The same compass finds the place for a warehouse, draws a line through data, and trains every large model of artificial intelligence.', strands: [],
  days: [['Two knobs', ['two', 'knob', 'tangent', 'drill1'], 60, 'You will read a map of profits, turn one knob at a time, and predict what happens if you turn both.'],
    ['The arrow uphill', ['arrow', 'steep', 'contour', 'drill2'], 60, 'You will collect all slopes in one vector, and prove that it points in the best direction.'],
    ['Flat in all directions', ['flat', 'rivals', 'cap', 'drill3'], 65, 'You will find the best pair of prices, and see what it costs if two managers do not talk.'],
    ['Bowl, hill or saddle', ['bend', 'saddle', 'proof', 'drill4'], 70, 'You will write down the bend in all directions, and prove a test for the top.'],
    ['A walk in the fog', ['fog', 'stride', 'canyon', 'drill5'], 70, 'You will let the computer walk, choose its step, and understand why it zigzags.'],
    ['Faster, or with less data', ['newton', 'crowd', 'engine', 'drill6'], 70, 'You will meet the three ideas behind modern learning programs, and recognize two of them.'],
    ['Where does the warehouse go?', ['house', 'ropes', 'report', 'drill7'], 65, 'You will place a warehouse between seven cities with ropes and weights.']],
  sections: [
  /* ================= Part 1 ================= */
  { id: 'two', lens: 'sc', title: 'A map of profits', html: R`
<p>In T7 and T8 you had one decision at a time: one price, one speed, one order size. A company never decides about one number alone. What happens to the whole method when two decisions touch each other?</p>
<p>The furniture factory sells a small desk and a large one. Let $x$ and $y$ be their prices in units of 100,000 VND. The small desk costs 10 units to make, the large one 20. After some tests, the factory believes that it sells per week</p>
$$\begin{aligned} \text{small:} &\quad 180 - 10x + 3y \\ \text{large:} &\quad 110 - 5y + 3x \end{aligned}$$
<p>Look at the signs. If the small desk becomes more expensive, 10 fewer small ones are sold, but 3 <b>more</b> large ones, because some customers change over. The two products are neighbors in the head of the customer. The profit of a week is</p>
$$G(x, y) = (x - 10)(180 - 10x + 3y) + (y - 20)(110 - 5y + 3x)$$
<p>Today the prices are 15 and 25. The factory sells ${Q1(15, 25)} small and ${Q2(15, 25)} large desks and earns $5 \cdot 105 + 5 \cdot 30 = ${G(15, 25)}$.</p>
<p>With one variable you could draw a curve. With two, you need a landscape: every pair $(x, y)$ is a place on the ground, and $G$ is the height there. On paper you draw it like a hiking map. Each line connects all places with the same height. It is called a [[contour line::All points at which a function has the same value, like a line of equal height on a hiking map]].</p>
<div data-fig="hill"></div>
<p>Drag the point. When you follow a contour line, both prices change and the profit stays the same. Then look for the way that climbs as fast as possible. You will prove in Part 2 what your hand has found.</p>
<div data-ask="0"></div>` },
  { id: 'knob', lens: 'math', title: 'Turn one knob, hold the other', html: R`
<p>A landscape has a slope in every direction, and this is too much at once. Begin with one direction. How fast does the profit change if only $x$ moves? Hold $y$ fixed, as if it were a number like 7. Then $G$ is an ordinary function of $x$, and you know everything from T7. This slope is called a [[partial derivative::The slope of a function if only one variable moves and all others stand still]], and it is written with a round d:</p>
$$\frac{\partial G}{\partial x} = 220 - 20x + 6y \qquad\qquad \frac{\partial G}{\partial y} = 180 + 6x - 10y$$
<p>Derive the first one yourself. The product rule for the small desk gives $1 \cdot (180 - 10x + 3y) + (x - 10)(-10) = 280 - 20x + 3y$. The second product also contains an $x$, and it gives $(y - 20) \cdot 3 = 3y - 60$. Together this is $220 - 20x + 6y$.</p>
<p>That second piece is easy to forget, and it is the interesting one. It says: a higher price for the small desk sends customers to the large desk, and there each of them brings $y - 20$.</p>
<p>At today's prices, $\frac{\partial G}{\partial x} = 220 - 300 + 150 = ${GX(15, 25)}$ and $\frac{\partial G}{\partial y} = 180 + 90 - 250 = ${GY(15, 25)}$. Both slopes are positive, so both desks are too cheap. But one more unit for the small desk brings 3.5 times as much as one for the large desk.</p>
<div data-ask="1"></div>` },
  { id: 'tangent', lens: 'math', title: 'Turn both a little', html: R`
<p>Turning one knob is easy now. But nobody forces you to turn only one.</p>
<p>What happens if $x$ goes up by $h$ and $y$ by $k$ at the same time? For small steps, you may simply add the two effects:</p>
$$\boxed{\;G(x + h,\, y + k) \approx G(x, y) + \frac{\partial G}{\partial x}\,h + \frac{\partial G}{\partial y}\,k\;}$$
<p>Why is this allowed? Go in two steps. First you move along $x$, and the change is about $\frac{\partial G}{\partial x} h$. Then you move along $y$. The slope for this second step is measured at $x + h$ and not at $x$, but if $h$ is small, it is nearly the same. The error is of the size $h \cdot k$, a small number times a small number. With one variable, a smooth curve looked like a line under the microscope. With two variables, a smooth landscape looks like a flat, tilted table.</p>
<p>Test it. If you raise both prices by 1, the prediction is $675 + 70 + 20 = 765$, and the truth is $G(16, 26) = ${G(16, 26)}$. For a step of 0.1 the prediction is 684, and the truth is ${fmt(G(15.1, 25.1), 2)}. So a ten times smaller step makes a hundred times smaller error, as in T7.</p>
<div data-ask="2"></div>
<div data-run="0"></div>` },
  { id: 'drill1', lens: 'math', title: 'Practice: one knob at a time', html: R`<div data-drills="0-4"></div>` },
  /* ================= Part 2 ================= */
  { id: 'arrow', lens: 'math', title: 'All slopes in one list', html: R`
<p>We have learned to predict every small step from two numbers, 70 and 20. They always appear together, so give them one name. Put them into a vector:</p>
$$\nabla G = \begin{pmatrix} \partial G/\partial x \\ \partial G/\partial y \end{pmatrix} = \begin{pmatrix} 70 \\ 20 \end{pmatrix}$$
<p>This is the [[gradient::The vector of all partial derivatives. It points in the direction in which the function grows fastest]], and the sign $\nabla$ is called "nabla". With 500 prices, the gradient has 500 numbers, but nothing else changes.</p>
<p>Now the formula of Part 1 becomes a dot product (T12). Let $s = (h, k)$ be the step:</p>
$$G(p + s) \approx G(p) + \nabla G \cdot s$$
<p>One line for any number of variables. You will see it again in many books on machine learning.</p>
<p>The gradient is an arrow on the <b>ground</b>, on the map of the prices. It does not point up into the air. It says in which direction you should walk. Its length says how steep it is there: here $\sqrt{70^2 + 20^2} = ${fmt(Math.hypot(70, 20), 1)}$ units of profit for one unit of way.</p>
<div data-ask="3"></div>` },
  { id: 'steep', lens: 'math', title: 'Why is it the best direction?', html: R`
<p>You stand at (15, 25) and may walk exactly one unit, in any direction you like. Which direction gives the most? Let $u$ be an arrow of length 1. The profit changes by $\nabla G \cdot u$. In T12 you found what a dot product is, namely length times length times the cosine of the angle:</p>
$$\nabla G \cdot u = |\nabla G| \cdot \underbrace{|u|}_{1} \cdot \cos\theta$$
<p>The cosine is never larger than 1, and it is 1 only for the angle 0. So the change is largest if $u$ points <b>exactly in the direction of the gradient</b>, and then it is $|\nabla G|$. $\blacksquare$ (This is the inequality of Cauchy and Schwarz from T12, put to work.)</p>
<p>Turn the green arrow in the figure, and look for four special directions: the best one, the worst one, and two in which nothing happens.</p>
<div data-fig="compass"></div>
<p>For free you get two more facts. In the opposite direction, at 180°, the function falls fastest. And at 90° the cosine is 0: <b>nothing changes</b>.</p>
<p>Think about the word "fastest" for a moment. It depends on what "one unit" means. Here one unit of $x$ and one unit of $y$ are both 100,000 VND, so the comparison is fair. If $y$ were counted in dollars and $x$ in dong, the arrow would point somewhere else. The gradient is not a fact of nature. It depends on your units, and this will hurt us in Part 5.</p>
<div data-ask="4"></div>` },
  { id: 'contour', lens: 'math', title: 'The arrow and the line', html: R`
<p>The arrow and the lines of the map were two separate pictures, and the fact about 90° connects them. Walk along a contour line. The height stays the same, so the change is 0. If your direction is $u$, then $\nabla G \cdot u = 0$, and a dot product of 0 means a right angle. So:</p>
<p><b>The gradient always stands at a right angle on the contour line.</b> $\blacksquare$</p>
<p>Look at the first picture again and check it with your eyes. It is also the reason why water in the mountains crosses the lines of a map at right angles.</p>
<p>Now a question with money in it. The sales department wants to lower the price of the large desk by 1, as a present for a customer. How must the small price change, so that the profit stays the same? Along the contour line $70h + 20k = 0$ with $k = -1$:</p>
$$h = \frac{20}{70} = 0.29$$
<p>Add 29,000 VND to each small desk, and nobody will notice anything in the profit. Such an exchange rate between two decisions is $\frac{\partial G/\partial y}{\partial G/\partial x}$. Economists use it all the time. (For small steps only: it is a tangent.)</p>
<div data-ask="5"></div>` },
  { id: 'drill2', lens: 'math', title: 'Practice: arrows', html: R`<div data-drills="5-9"></div>` },
  /* ================= Part 3 ================= */
  { id: 'flat', lens: 'math', title: 'The top of the hill', html: R`
<p>You can climb now. Where does the climbing end?</p>
<p>At the top the ground is flat (T8). If any partial derivative were not 0, you could turn this one knob a little and get higher. So at the best point <b>all</b> of them must be 0:</p>
$$\boxed{\;\nabla G = 0\;}$$
<p>Two unknowns, two equations. And because our profit is a quadratic function, the equations are lines:</p>
$$\begin{aligned} 20x - 6y &= 220 \\ -6x + 10y &= 180 \end{aligned}$$
<p>This is a system from T13, and elimination gives $x = 20$ and $y = 30$. So the prices are 2 million and 3 million. The factory then sells ${Q1(20, 30)} small and ${Q2(20, 30)} large desks and earns ${G(20, 30)} instead of 675, which is a third more.</p>
<p>Check it in the first equation: $400 - 180 = 220$. Then compare with today's prices, 15 and 25. Both were too low, exactly as the two positive slopes said.</p>
<p>Notice how the lessons fit together. The derivative turned "find the best" into "solve equations". For quadratic functions, the equations are linear, and T13 solves them, even for 1,000 variables.</p>
<div data-ask="6"></div>` },
  { id: 'rivals', lens: 'sc', title: 'Two managers, one factory', html: R`
<p>We have found the top because one person has decided both prices. In a company, this is often not so. Suppose that Mr. An is responsible for the small desk and Ms. Binh for the large one, and that each of them is paid by the profit of the own product. What happens?</p>
<p>Mr. An looks only at $(x - 10)(180 - 10x + 3y)$. He sets his own slope to 0 and gets $x = \frac{280 + 3y}{20}$. Ms. Binh does the same and gets $y = \frac{210 + 3x}{10}$. Each one reacts to the other, and after some rounds they arrive at a point where nobody wants to move:</p>
${tab(['', 'Small desk', 'Large desk', 'Profit of the factory'], [['Each manager alone', fmt(ALONE[0], 1), fmt(ALONE[1], 1), fmt(G(...ALONE))], ['Both together', '20', '30', '900']])}
<p>Both are too cheap, and the factory loses ${pc(1 - G(...ALONE) / 900)}. Why does this happen? If Mr. An raises his price, some customers go over to the large desk. For the factory this is good, but for him they are lost. So he keeps the price low, and Ms. Binh does the same to him. They compete with each other inside one house.</p>
<p>This is S12 in other clothes: two departments, two perfect plans, and a worse whole. The piece that each manager forgets is exactly the second piece of the derivative in Part 1. In S9 it was the order of the neighbor, in S12 the shelf of the welder. The cure is also the same. Either one person decides both prices, or each manager gets credit for the customers whom he sends to the other.</p>
<div data-ask="7"></div>
<div data-run="1"></div>` },
  { id: 'cap', lens: 'sc', title: 'When there is a fence', html: R`
<p>A large chain says: the large desk may not cost more than 26, or we stop buying it. The top of the hill at $(20, 30)$ is now behind a fence. What is the best allowed point?</p>
<p>The hill rises toward the fence, so the best point lies <b>on</b> the fence: $y = 26$. (If it were inside, it would have to be flat there, and the only flat point is outside.) On the fence only $x$ is free:</p>
$$\frac{\partial G}{\partial x} = 220 - 20x + 6 \cdot 26 = 0 \quad\Rightarrow\quad x = 18.8$$
<p>The small desk also becomes cheaper, from 20 to 18.8, although nobody has forbidden anything about it. Whoever only cuts the forbidden price and leaves the other at 20 earns ${fmt(G(20, 26), 1)}. With 18.8 it is ${fmt(G(18.8, 26), 1)}. <b>A limit on one decision changes all the others.</b></p>
<p>The other slope is not 0 on the fence, because $\frac{\partial G}{\partial y} = 180 + 6 \cdot 18.8 - 260 = ${fmt(GY(18.8, 26), 1)}$. This is what one more unit of allowed price would be worth. You know this number since R0, where it was called a shadow price. In T15 you will handle any fence with one method.</p>
<div data-ask="8"></div>` },
  { id: 'drill3', lens: 'math', title: 'Practice: flat points', html: R`<div data-drills="10-14"></div>` },
  /* ================= Part 4 ================= */
  { id: 'bend', lens: 'math', title: 'The bend needs a matrix', html: R`
<p>We found a flat point and called it the top. Were we allowed to do this? T8 has taught you to be careful with flat places.</p>
<p>Flat is not enough. In T8 you looked at the second derivative to decide between bowl and hill. With two variables there are four second derivatives, because you can differentiate each slope by each variable. Put them into a table:</p>
$$H = \begin{pmatrix} \dfrac{\partial^2 G}{\partial x^2} & \dfrac{\partial^2 G}{\partial x \partial y} \\[2ex] \dfrac{\partial^2 G}{\partial y \partial x} & \dfrac{\partial^2 G}{\partial y^2} \end{pmatrix} = \begin{pmatrix} -20 & 6 \\ 6 & -10 \end{pmatrix}$$
<p>This is the [[Hessian matrix::The table of all second derivatives. It describes how a function bends in every direction]]. The numbers on the diagonal are the bends along the two axes. The 6 says how the slope in $x$ changes when $y$ moves. For smooth functions it does not matter which variable comes first, so the matrix is symmetric.</p>
<p>With it, the prediction gets its second part, as in T7:</p>
$$\boxed{\;f(p + s) \approx f(p) + \nabla f \cdot s + \tfrac{1}{2}\, s^T H s\;}$$
<p>Test it at (15, 25) with the step $s = (1, 1)$. First $Hs = (-14, -4)$, then $s \cdot Hs = -18$, and half of it is $-9$. So the prediction is $675 + 90 - 9 = 756$, and the truth was 756. For a quadratic function the formula is not an approximation. It is exact.</p>
<p>This is Taylor's formula for many variables. A first look sees a tilted table, and a second look sees how the table bends.</p>
<div data-ask="9"></div>` },
  { id: 'saddle', lens: 'math', title: 'A flat place that is no top', html: R`
<p>What can this table tell us that two single bends could not? With one variable there were a top, a bottom, and rare cases like $x^3$. With two variables there is a new shape, and it is not rare. Think of a pass between two mountains. If you come from the valley, the pass is the highest point of your way. If you walk from peak to peak, it is the lowest. The ground is flat, and it is neither a top nor a bottom. It is called a [[saddle point::A flat point from which the function rises in some directions and falls in others]].</p>
<p>The simplest one is $f(x, y) = x^2 - y^2$, which is a bowl in one direction and a hill in the other. A more dangerous one is $f = x^2 + y^2 - 3xy$. Along both axes it is a bowl, so whoever tests only the two knobs, one at a time, is satisfied. But go diagonally, with $x = y$, and $f = 2x^2 - 3x^2 = -x^2$. It falls!</p>
<p>Set the connection $b$ to 0 in the figure, and then raise it slowly. The bends $a$ and $c$ do not change. At which value does the bowl break?</p>
<div data-fig="shape"></div>
<p>So "I have tried each knob, and nothing gets better" is <b>not</b> a proof for the best point. Two changes that are bad alone can be good together. In a company this happens every day: a higher price alone loses customers, better quality alone loses money, and both together win.</p>
<div data-ask="10"></div>` },
  { id: 'proof', lens: 'math', title: 'A test for two variables', html: R`
<p>So we need a test that looks in <b>all</b> directions, and not only along the axes. At a flat point, the sign of $s^T H s$ decides everything. With $H = \begin{pmatrix} a & b \\ b & c \end{pmatrix}$ and the step $(h, k)$ it is $a h^2 + 2bhk + c k^2$. When is this positive for every step? Complete the square (T1):</p>
$$a h^2 + 2bhk + ck^2 = a\Big(h + \frac{b}{a}k\Big)^2 + \frac{ac - b^2}{a}\,k^2$$
<p>Check it by multiplying out. Both squares are never negative, so only the two numbers in front of them matter. Now you can read the answer:</p>
<p>If $a > 0$ and $ac - b^2 > 0$, both parts are positive: a <b>bowl</b>, so a lowest point. If $a < 0$ and $ac - b^2 > 0$, both parts are negative: a <b>hill</b>, so a highest point. And if $ac - b^2 < 0$, one part is positive and one negative. You can choose the step so that only one of them is left: a <b>saddle</b>. $\blacksquare$</p>
<p>The number $ac - b^2$ is the determinant from T13. It must be positive, which means $b^2 < ac$: <b>the connection between the two variables must be weaker than their own bends.</b></p>
<p>For our desks, $-20 < 0$ and $200 - 36 = 164 > 0$, so it is a hill. And because $H$ is the same everywhere, there is only one top. (T8 has shown for one variable that if a function bends like a bowl everywhere, a flat point is the lowest of all. The same proof works here, along every straight line.)</p>
<p>What if customers changed over much more easily, with an 8 in place of the 3? Then $H$ has $16$ beside the diagonal, and $200 - 256 < 0$. The model says: raise both prices together, forever, and the profit grows without end. This is nonsense, of course. It tells you that the <b>model</b> is wrong for such prices, not that you will be rich. A second derivative is also a test for your model.</p>
<div data-ask="11"></div>` },
  { id: 'drill4', lens: 'math', title: 'Practice: bends in two directions', html: R`<div data-drills="15-19"></div>` },
  /* ================= Part 5 ================= */
  { id: 'fog', lens: 'tech', title: 'No formula, but a compass', html: R`
<p>For our desks, "flat" gave two lines, and we could solve them. For most real functions, nobody can solve $\nabla f = 0$. But you can calculate the gradient where you stand. So do what a hiker does in the fog: feel the ground, make a step downhill, feel again.</p>
$$\boxed{\;p_{\text{new}} = p - \alpha\, \nabla f(p)\;}$$
<p>(For a top, walk uphill with a plus.) The number $\alpha$ is the [[step size::How far you go along the gradient in each step. In machine learning it is called the learning rate]]. The method is [[gradient descent::Go a small step against the gradient, and repeat. It finds a lowest point without solving equations]]. Cauchy described it in 1847, on three pages, when he was looking for a way to solve large systems of equations for the orbits of planets. {{lem}}</p>
<p>For our desks, start at (15, 25) and use $\alpha = 0.05$:</p>
${(() => { let x = 15, y = 25; const o = []; for (let i = 0; i <= 5; i++) { o.push([i, fmt(x, 2), fmt(y, 2), fmt(G(x, y), 1)]); const a = GX(x, y), b = GY(x, y); x += .05 * a; y += .05 * b; } for (let i = 6; i <= 20; i++) { const a = GX(x, y), b = GY(x, y); x += .05 * a; y += .05 * b; } o.push([21, fmt(x, 2), fmt(y, 2), fmt(G(x, y), 1)]); return tab(['Step', 'Small', 'Large', 'Profit'], o); })()}
<p>No equation was solved. The program only asked "where is up?" a few times. This works for two prices, and it works for the billions of numbers inside a language model.</p>
<div data-ask="12"></div>` },
  { id: 'stride', lens: 'math', title: 'How long should a step be?', html: R`
<p>We took $\alpha = 0.05$ and did not say why. How long should a step be? Take the simplest bowl, $f(x) = \frac{L}{2}x^2$. Its slope is $Lx$, and $L$ is its bend. One step gives</p>
$$x_{\text{new}} = x - \alpha L x = (1 - \alpha L)\,x$$
<p>Each step multiplies the error by the same number. So everything depends on $1 - \alpha L$:</p>
${tab(['$\\alpha L$', 'Factor', 'What you see'], [['0.1', '0.9', 'Slow, but safe'], ['1', '0', 'Perfect: one step'], ['1.8', '−0.8', 'It jumps from side to side and comes closer'], ['2', '−1', 'It jumps forever'], ['2.5', '−1.5', 'Each jump is larger. It explodes']])}
<p>The border is $|1 - \alpha L| < 1$, which means</p>
$$\boxed{\;0 < \alpha < \frac{2}{L}\;} \qquad\blacksquare$$
<p>So the step must fit the bend. In a sharp valley, make small steps. In a flat one, large ones. When somebody tells you that the "training has exploded", his $\alpha$ was larger than $2/L$.</p>
<div data-ask="13"></div>` },
  { id: 'canyon', lens: 'math', title: 'The narrow valley', html: R`
<p>Now take two variables with different bends, $f(x, y) = \frac{1}{2}(x^2 + 25y^2)$. In $y$ the valley is steep, and in $x$ it is nearly flat. Each direction has its own factor, $1 - \alpha$ for $x$ and $1 - 25\alpha$ for $y$, but there is only <b>one</b> $\alpha$. The steep direction demands $\alpha < \frac{2}{25} = 0.08$, or it explodes. And with such a small step, the flat direction crawls, because its factor is 0.92 or more.</p>
<p>Try it in the figure before you calculate. Look for the step size that brings the walk closest to the middle, and then make the valley steeper.</p>
<div data-fig="canyon"></div>
<p>The best compromise makes both factors equally large: $1 - \alpha = 25\alpha - 1$, so $\alpha = \frac{2}{26}$ and the factor is $\frac{24}{26} = 0.923$. To make the error 100 times smaller, you need ${Math.ceil(Math.log(.01) / Math.log(24 / 26))} steps. In general, with the ratio $\kappa$ of the largest and the smallest bend, the factor is</p>
$$\frac{\kappa - 1}{\kappa + 1}$$
<p>This ratio is the condition number that you met in T13, where it told you how shaky a solution is. Here it tells you how long you must walk.</p>
<p>And now the good news. The canyon looks like a property of the problem. Often it is only a question of <b>units</b>. If $x$ is a price in dong and $y$ is a share between 0 and 1, the bends differ by a factor of a million. Measure each variable in its own standard deviations (T3), and the canyon becomes a bowl. This one line of code saves more time than any clever method. This is why everybody who trains a model scales the data first.</p>
<div data-ask="14"></div>
<div data-run="2"></div>` },
  { id: 'drill5', lens: 'math', title: 'Practice: steps', html: R`<div data-drills="20-23"></div>` },
  /* ================= Part 6 ================= */
  { id: 'newton', lens: 'math', title: 'Use the bend, too', html: R`
<p>The compass alone needs many steps, because it knows only the slope. You know more. In Part 4 you have written down how the hill bends.</p>
<p>In T8 Newton's method was $h = -\frac{f'}{f''}$: go to the lowest point of the bowl that you see. With many variables you cannot divide by a matrix, but you can solve a system (T13):</p>
$$\boxed{\;H s = -\nabla f\;} \qquad p_{\text{new}} = p + s$$
<p>For the desks at (15, 25), $\begin{pmatrix} -20 & 6 \\ 6 & -10 \end{pmatrix} s = \begin{pmatrix} -70 \\ -20 \end{pmatrix}$ gives $s = (5, 5)$, so the new point is $(20, 30)$. This is the top, in <b>one</b> step, because the hill is exactly quadratic. For other functions the method needs perhaps five steps, in any canyon, and the units do not matter at all.</p>
<p>Why does not everybody use it? Count the work. With $n$ variables, the gradient has $n$ numbers and the matrix $n^2$, and solving the system costs about $\frac{n^3}{3}$ steps.</p>
${tab(['Variables', 'Numbers in the gradient', 'Numbers in the matrix'], [['10', '10', '100'], ['1,000', '1,000', '1 million'], ['1 billion', '1 billion', '1,000,000,000,000,000,000']])}
<p>So the rule of thumb: up to some thousand variables, Newton or one of its relatives wins, and your solver uses it inside. For the giant models, only the gradient is left.</p>
<div data-ask="15"></div>` },
  { id: 'crowd', lens: 'data', title: 'Ask only a few', html: R`
<p>Newton is stopped by the number of variables. There is a second kind of size, the number of rows, and it hurts even the simple gradient.</p>
<p>Often the function is an average over data. "How wrong is my forecast?" is the average error over 10 million orders. One gradient then needs all 10 million rows, and this for one single step!</p>
<p>In T10 you learned that a sample of 400 gives nearly the same answer. So take a few random rows, calculate the gradient only for them, and make the step. Then take others. This is called [[stochastic gradient descent::Gradient descent in which each step uses only a small random sample of the data. Short: SGD]]. The arrow is a little wrong each time, but it is right on average.</p>
<p>Look at the smallest example. You want the number $m$ with the smallest average of $\frac{1}{2}(m - y_i)^2$, and you know the answer already, because it is the mean (T3). The gradient for a single row is $m - y_i$. So one step with one row is</p>
$$m_{\text{new}} = m + \alpha\,(y_i - m)$$
<p>Do you recognize it? With $\alpha = \frac{1}{k}$ in step $k$ it is the exact mean of the first $k$ numbers. With a constant $\alpha$ it is <b>exponential smoothing</b>, the forecast of S6! What you used there as a simple recipe is stochastic gradient descent for the squared error. It never stops moving, and this is good, because the demand also never stops moving.</p>
<div data-fig="crowd"></div>
<p>The price of the small sample is noise. Near the goal, the point trembles, and the size of the trembling depends on $\alpha$. So people start with large steps and make them smaller.</p>
<div data-ask="16"></div>
<div data-run="3"></div>` },
  { id: 'engine', lens: 'tech', title: 'A million slopes for the price of two', html: R`
<p>There is a last practical question. A model has a million numbers. Do we have to turn a million knobs, one after the other, to get the gradient? With the method of small steps from T7 we would, and that means a million calculations of the whole model. But there is a far better way, and it is only the chain rule, done in the right order.</p>
<p>Take a small chain. A price $x = 3$ gives a demand $q = 50 - 4x$, the demand gives an error $e = q - 40$, and the error costs $c = e^2$. Go <b>forward</b> and write down all values: $q = 38$, $e = -2$, $c = 4$. Then go <b>backward</b> and ask at each station: "how much does the end change if I change?"</p>
$$\frac{\partial c}{\partial e} = 2e = -4 \qquad \frac{\partial c}{\partial q} = -4 \cdot 1 = -4 \qquad \frac{\partial c}{\partial x} = -4 \cdot (-4) = 16$$
<p>Each station needs only the answer of the station behind it and its own small slope. If a million numbers feed into the chain, one walk forward and one walk backward give all million slopes. The whole gradient costs only a few times as much as the function itself.</p>
<p>In T12 you saw that prices run backward through a parts list: the cost of a bolt flows up into all products. This is the same calculation with the transposed matrix. In machine learning it is called [[backpropagation::Calculate all partial derivatives of a long calculation by walking backward through it with the chain rule]]. A short paper by Rumelhart, Hinton and Williams made it famous in 1986. {{rhw}} All the large models of today are trained with these three ideas: the gradient, small samples, and the walk backward.</p>
<div data-ask="17"></div>` },
  { id: 'drill6', lens: 'math', title: 'Practice: faster methods', html: R`<div data-drills="24-27"></div>` },
  /* ================= Part 7 ================= */
  { id: 'house', lens: 'sc', title: 'Seven cities', html: R`
<p>You have all tools now. Use them for a question in which a mistake stands in concrete for twenty years.</p>
<p>A company wants one central warehouse in Vietnam. These trucks leave it every week:</p>
${tab(['City', 'km east', 'km north', 'Trucks per week'], CITY.map(c => [c.n, c.x, fmt(c.y), c.w]))}
<p>(The positions are measured in a straight line from a corner in the southwest.) Where should it stand, so that the trucks drive as few kilometers as possible? With $w_i$ trucks to the point $a_i$:</p>
$$f(p) = \sum_i w_i\,|p - a_i|$$
<p>Many textbooks, and many consultants, calculate the center of gravity: the weighted average of all positions. Here this is (${fmt(GRAV[0])}, ${fmt(GRAV[1])}), with ${fmt(far(GRAV))} km a week. Look it up on a map: the point lies in the south of Laos. Never mind the border for a moment. Is it the best point?</p>
<p>The center of gravity makes the sum of the <b>squared</b> distances as small as possible. You know this from T3: the mean belongs to squares, the median to distances. And a truck driver is not paid for squared kilometers. So we need another point, a kind of median on the map.</p>
<div data-ask="18"></div>` },
  { id: 'ropes', lens: 'math', title: 'Ropes and weights', html: R`
<p>Take the gradient. How does the distance $d = |p - a|$ change if you move $p$? If you walk straight away from $a$, it grows by 1 per step, and if you walk sideways, it does not change. So its gradient is an arrow of length 1 that points away from $a$. (Or calculate it, $\frac{\partial}{\partial x}\sqrt{x^2 + y^2} = \frac{x}{d}$, and you get the same thing.) Therefore</p>
$$\nabla f = \sum_i w_i \cdot \frac{p - a_i}{|p - a_i|}$$
<p>Now you can build the answer out of wood. Drill seven holes into a table at the places of the cities. Put a rope through each hole and hang the number of trucks on it as a weight. Tie all ropes together in one knot, and let it go. Each city pulls the knot with its weight, <b>with the same force from far away as from close by</b>. The knot stops where all forces cancel, that is where $\nabla f = 0$.</p>
<p>Drag the warehouse in the figure. The arrow shows the force that is left, so let go when it disappears.</p>
<div data-fig="ropes"></div>
<p>The best point is (${fmt(SPOT[0])}, ${fmt(SPOT[1])}) with ${fmt(far(SPOT))} km. The center of gravity costs ${pc(far(GRAV) / far(SPOT) - 1, 1)} more. A method for this problem was published in 1937 by a Hungarian mathematician who was 16 years old when he found it: Endre Weiszfeld. {{wei,bks}} Later he changed his name. You have met him already: as Andrew Vazsonyi he wrote the matrix equation for parts lists in T13.</p>
<p>His step is a weighted average again, but the weights are $\frac{w_i}{\text{distance}}$. Calculate the average, move there, calculate the new distances, repeat. It is gradient descent with a very clever step size.</p>
<div data-ask="19"></div>
<div data-run="4"></div>` },
  { id: 'report', lens: 'sc', title: 'The point across the border', html: R`
<p>You go to the boss and say: "The best place is 204 km east and 329 km north." He looks at the map, and the point lies in Cambodia. What do you do now?</p>
<p>Look at the bottom of the bowl. In T8 you learned that it is flat there, and that small errors cost almost nothing. If the warehouse stands in Ho Chi Minh City, the trucks drive ${fmt(far([174, 91]))} km. That is only <b>${pc(far([174, 91]) / far(SPOT) - 1, 1)}</b> more than at the perfect point, although it is 240 km away from it. And there you find people, roads and a port. In Da Nang it would be ${pc(far([342, 669]) / far(SPOT) - 1, 1)} more, and in Hanoi ${pc(far([91, 1220]) / far(SPOT) - 1)}.</p>
<p>When does the city itself become the exact answer? The other ropes pull a knot in Ho Chi Minh City with a force of ${fmt(Math.hypot(...pull([174, 91], CITY.filter(c => c.w !== 12))), 1)}. As soon as the city has more trucks than this, nothing can pull the knot out of the hole. There the function has a sharp tip and no gradient (T7: a corner). The program must test the cities separately.</p>
<p>So a good answer has three parts: the best point, <b>how flat it is around it</b>, and which practical places lie in the flat part. The first part comes from the gradient, the second from the bend. The third comes from a person with a map. In R6 you will choose among given places, with rents and several warehouses.</p>
<p>Take one more look at the way of this lesson. A gradient that is zero gives equations. A gradient that is not zero gives a direction. And the next lesson, K1, asks for the line that fits best through a cloud of points. It has two unknowns, an average of squares, and a bowl. You can solve it already.</p>
<div data-ask="20"></div>
<div data-essay="0"></div>
<div data-essay="1"></div>
<div data-essay="2"></div>` },
  { id: 'drill7', lens: 'math', title: 'Practice: places on a map', html: R`<div data-drills="28-31"></div>` }],
  mine: [[R`Explain it`, R`Explain to a hiker with a map why the steepest way up always crosses the lines of equal height at a right angle. Then say what the map and the height are for a shop with two prices.`], [R`Use it`, R`Find two decisions of yours that belong together, such as the time for sleep and for study. Would changing each one alone make things worse, and both together better? Describe the saddle.`], [R`Doubt it`, R`"We tested every setting one after the other, and nothing gets better, so this is the best one." What is wrong with this sentence, and which cheap test would you propose?`]],
  asks: [
    { q: 'What does it mean if you walk along a contour line?', opts: [['The prices change, the profit does not', 'All points on the line have the same height.'], ['The profit grows', 'Then you would leave the line.'], ['Only one price changes', 'On a curved line, usually both change.']] },
    { q: '$f(x, y) = 3x^2 + 2xy$. What is $\\frac{\\partial f}{\\partial x}$ at the point $(1, 4)$?', num: 14, tol: .01, hint: '$6x + 2y$. Treat $y$ like a number.', why: '$6 \\cdot 1 + 2 \\cdot 4 = 14$.' },
    { q: 'At a point, $\\frac{\\partial f}{\\partial x} = 5$ and $\\frac{\\partial f}{\\partial y} = -2$. $x$ grows by 0.2 and $y$ by 0.1. By how much does $f$ change, approximately?', num: .8, tol: .001, hint: 'Add both effects.', why: '$5 \\cdot 0.2 - 2 \\cdot 0.1 = 0.8$.' },
    { q: 'The gradient is $(6, 8)$. How steep is it in the steepest direction?', num: 10, tol: .01, hint: 'The length of the vector.', why: '$\\sqrt{36 + 64} = 10$ per unit of way.' },
    { q: 'You walk at an angle of 60° to the gradient. The gradient has the length 10. How much do you gain per unit of way?', num: 5, tol: .01, hint: '$\\cos 60° = 0.5$', why: 'Half of the best possible gain.' },
    { q: 'Why does the gradient stand at a right angle on the contour line?', opts: [['Along the line nothing changes, so the dot product with this direction is 0', 'And 0 means 90°.'], ['Because contour lines are circles', 'They can have any shape.'], ['It is only so at the top', 'At the top the gradient is 0 and has no direction.']] },
    { q: 'What turns "find the best point" into "solve equations"?', opts: [['At the best point all partial derivatives are 0', 'One equation for each variable.'], ['The Hessian matrix', 'It tests the point afterwards.'], ['The contour lines', 'They show the way, but they are no equations.']] },
    { q: 'Why are the prices of the two managers too low?', opts: [['Neither of them sees the customers that he sends to the other', 'This profit appears in the other report.'], ['They have calculated wrongly', 'Each one is right for the own product.'], ['Their costs are too high', 'The costs are the same in both cases.']] },
    { q: 'The large desk may cost 26 at most. Why does the price of the small desk also change?', opts: [['The slope in $x$ contains $y$: the two decisions are connected', 'If the 6 in the matrix were 0, nothing would change.'], ['Because the customer demands it', 'He spoke only about the large desk.'], ['To earn the same profit as before', 'This is not possible behind the fence.']] },
    { q: '$H = \\begin{pmatrix} 4 & 1 \\\\ 1 & 2 \\end{pmatrix}$ and the step $s = (1, 2)$. What is $\\frac{1}{2} s^T H s$?', num: 8, tol: .01, hint: '$Hs = (6, 5)$. Then the dot product with $s$.', why: '$6 + 10 = 16$, half of it is 8.' },
    { q: 'You have tried a little more and a little less of each price, one at a time. Nothing is better. Is this the best point?', opts: [['Not necessarily. A step in both at the same time could help', 'A saddle looks like this if you test only along the axes.'], ['Yes', 'Only if the two variables are not connected.'], ['No, never', 'It may well be the best one. You need the test with the matrix.']] },
    { q: '$H = \\begin{pmatrix} 5 & 4 \\\\ 4 & 3 \\end{pmatrix}$. What is the flat point?', opts: [['A saddle', '$5 \\cdot 3 - 16 = -1$, negative.'], ['A lowest point', 'The numbers on the diagonal are positive, but the connection is too strong.'], ['A highest point', 'Then the first number would be negative.']] },
    { q: '$f(x, y) = x^2 + 2y^2$, start at $(4, 1)$, $\\alpha = 0.1$. What is $x$ after one step of gradient descent?', num: 3.2, tol: .001, hint: 'The gradient is $(2x, 4y) = (8, 4)$.', why: '$4 - 0.1 \\cdot 8 = 3.2$, and $y = 1 - 0.4 = 0.6$.' },
    { q: 'The bend is $L = 8$. What is the largest step size at which gradient descent does not explode?', num: .25, tol: .001, hint: '$2/L$', why: 'Below 0.25 it converges. The fastest is $1/8$.' },
    { q: 'What helps most against a narrow valley?', opts: [['Measure all variables in comparable units', 'Then the bends become similar, and one step size fits all.'], ['A larger step', 'Then it explodes in the steep direction.'], ['More steps', 'It helps, but you pay for every one of them.']] },
    { q: 'Why does nobody train a model with a billion numbers by Newton\'s method?', opts: [['The matrix would have a billion times a billion entries', 'No computer can store it.'], ['It finds the wrong point', 'Near a good point it is excellent.'], ['It needs too many steps', 'It needs very few steps. Each one is too expensive.']] },
    { q: 'What is exponential smoothing, in the language of this lesson?', opts: [['Gradient descent with one row at a time and a constant step', 'The error is $(m - y)^2/2$.'], ['Newton\'s method', 'Then one step would be enough.'], ['A saddle point', 'It has only one variable, so there is no saddle.']] },
    { q: '$c = e^2$, $e = q - 10$, $q = 2x$. $x = 7$. What is $\\frac{\\partial c}{\\partial x}$?', num: 16, tol: .01, hint: 'Forward: $q = 14$, $e = 4$. Backward: $2e$, times 1, times 2.', why: '$8 \\cdot 1 \\cdot 2 = 16$.' },
    { q: 'Which distances does the center of gravity make as small as possible?', opts: [['The squared ones', 'So far cities count too much.'], ['The normal ones', 'For these you need the knot.'], ['The longest one', 'This is another problem, for example for ambulances.']] },
    { q: 'Hanoi moves 500 km farther to the north, in the same direction from the knot. What happens to the knot?', opts: [['Nothing', 'The force of a rope does not depend on its length, only on the weight.'], ['It moves to the north', 'The center of gravity would move. The knot does not.'], ['It moves to the south', 'Nobody pulls more to the south than before.']] },
    { q: 'What does the boss need besides the best point?', opts: [['How much worse the places around it are', 'The flat part of the bowl is where he can choose.'], ['The number of steps of the program', 'Only you care about this.'], ['The proof', 'Offer it. But first tell him about the flat part.']] }],
  essays: [
    { q: 'Mr. An and Ms. Binh each defend the price of the own desk. Write to both, 80 to 140 words: why the factory earns 7% less than possible, and what you suggest. Nobody should feel guilty.', min: 40, answer: R`<p>Dear Mr. An, dear Ms. Binh, both of your prices are right for your own product. I have checked them. But the two desks share their customers. If the small desk becomes more expensive, some people buy the large one, and the other way round. In your own reports, these people are lost. For the factory they are not.</p><p>If we set both prices together, 2 million and 3 million instead of 1.8 and 2.6, we sell fewer desks, but we earn about 7% more in total.</p><p>I would like to try this for eight weeks. For this time I suggest that both of you are measured by the common profit of both desks. Shall we meet on Thursday and look at the numbers?</p>`, points: ['You said that both have calculated correctly.', 'You explained the shared customers in simple words.', 'You named both prices and the gain.', 'You changed the way they are measured, not only the price.'] },
    { q: 'A colleague trains a model. After ten steps the numbers become gigantic, and the program prints "nan". He asks you for help. Write 60 to 120 words: what probably happened, and two things to try, in order.', min: 32, answer: R`<p>Your steps are probably too long. If the step size is larger than 2 divided by the bend, every jump lands farther away than the one before, and the numbers explode.</p><p>First look at your data. If one column has values around 1,000,000 and another one around 0.1, the valley is very narrow. Subtract the mean from each column and divide by its standard deviation. This alone often solves the problem.</p><p>If not, divide the step size by 10 and look at the error of the first 20 steps. It should fall every time. If it falls very slowly, multiply by 3 again.</p>`, points: ['You named the step size as the reason.', 'You explained it with a picture, not only with a formula.', 'You suggested scaling the data first.', 'You gave a concrete number to try and a way to check it.'] },
    { q: 'Write to the boss about the warehouse, 80 to 140 words. Include the best point, why you do not recommend it, your recommendation with its price in percent, and one thing that your calculation does not contain.', min: 40, answer: R`<p>With our 36 trucks a week, the shortest total way starts from a point about 240 km north of Ho Chi Minh City, on the other side of the border. The trucks would drive 17,600 km a week.</p><p>I do not recommend to build there. Around this point, the total hardly changes. In Ho Chi Minh City it would be 18,000 km, only 2.3% more, and there we have a port, roads and workers. In Da Nang it would be 6.2% more, in Hanoi 41%.</p><p>So I recommend Ho Chi Minh City. My calculation uses straight lines and not roads, and it does not contain rents or the time to Hanoi. If customers in the north need the goods within a day, we should think about two warehouses.</p>`, points: ['You gave the best point and its kilometers.', 'You explained that the area around it is flat.', 'Your recommendation has a price in percent.', 'You named at least one thing that is missing.'] }],
  runs: [
    { task: 'A gradient without a formula. Move each variable a little to both sides and divide, as in T7. Then compare it with the formulas of the two desks. Every careful programmer does this test.', start: NP + R`
def profit(p):
    x, y = p
    return (x - 10) * (180 - 10*x + 3*y) + (y - 20) * (110 - 5*y + 3*x)

def gradient(f, p, h=1e-5):
    p = np.array(p, float)
    g = np.zeros(len(p))
    for i in range(len(p)):
        step = np.zeros(len(p))
        step[i] = h                      # only knob i
        g[i] = 
    return g

p = np.array([15, 25])
g = gradient(profit, p)
print("measured:", g.round(4))
print("formula: ", 220 - 20*p[0] + 6*p[1], 180 + 6*p[0] - 10*p[1])
for s in [1, 0.1, 0.01]:
    step = np.array([s, s])
    print(f"step {s:5}: predicted {profit(p) + g @ step:9.4f}, true {profit(p + step):9.4f}")`, check: R`
assert np.allclose(gradient(profit, [15, 25]), [70, 20], atol=1e-3), "(f(p + step) - f(p - step)) / (2 * h)"
assert np.allclose(gradient(lambda p: p[0] * p[1] * p[2], [2, 3, 4]), [12, 8, 6], atol=1e-3)`, hint: '<code>(f(p + step) - f(p - step)) / (2 * h)</code>', answer: NP + R`
def profit(p):
    x, y = p
    return (x - 10) * (180 - 10*x + 3*y) + (y - 20) * (110 - 5*y + 3*x)

def gradient(f, p, h=1e-5):
    p = np.array(p, float)
    g = np.zeros(len(p))
    for i in range(len(p)):
        step = np.zeros(len(p))
        step[i] = h                      # only knob i
        g[i] = (f(p + step) - f(p - step)) / (2 * h)
    return g

p = np.array([15, 25])
g = gradient(profit, p)
print("measured:", g.round(4))
print("formula: ", 220 - 20*p[0] + 6*p[1], 180 + 6*p[0] - 10*p[1])
for s in [1, 0.1, 0.01]:
    step = np.array([s, s])
    print(f"step {s:5}: predicted {profit(p) + g @ step:9.4f}, true {profit(p + step):9.4f}")`, done: 'The function works for any number of variables. Keep it. Whenever you derive a gradient by hand, let this function check you.' },
    { task: 'First let the two managers answer each other, ten times. Then solve the system for both prices together. Fill in the matrix and the right side from the two lines 20x − 6y = 220 and −6x + 10y = 180.', start: NP + R`
def profit(x, y):
    return (x - 10) * (180 - 10*x + 3*y) + (y - 20) * (110 - 5*y + 3*x)

x, y = 15, 25
for week in range(10):
    x = (280 + 3*y) / 20          # Mr. An: best answer to y
    y = (210 + 3*x) / 10          # Ms. Binh: best answer to x
    if week < 3 or week == 9:
        print(f"week {week + 1:2}: {x:6.2f} {y:6.2f}   profit {profit(x, y):6.1f}")

A = np.array(                        )
b = np.array(          )
best = np.linalg.solve(A, b)
print("together:", best, " profit", profit(*best))
H = -A
print("a < 0 and determinant > 0:", H[0, 0] < 0, round(np.linalg.det(H)) > 0)`, check: R`
assert np.allclose(best, [20, 30]), "A = [[20, -6], [-6, 10]] and b = [220, 180]"
assert abs(profit(x, y) - 837.3) < 0.1`, hint: '<code>[[20, -6], [-6, 10]]</code> and <code>[220, 180]</code>', answer: NP + R`
def profit(x, y):
    return (x - 10) * (180 - 10*x + 3*y) + (y - 20) * (110 - 5*y + 3*x)

x, y = 15, 25
for week in range(10):
    x = (280 + 3*y) / 20          # Mr. An: best answer to y
    y = (210 + 3*x) / 10          # Ms. Binh: best answer to x
    if week < 3 or week == 9:
        print(f"week {week + 1:2}: {x:6.2f} {y:6.2f}   profit {profit(x, y):6.1f}")

A = np.array([[20, -6], [-6, 10]])
b = np.array([220, 180])
best = np.linalg.solve(A, b)
print("together:", best, " profit", profit(*best))
H = -A
print("a < 0 and determinant > 0:", H[0, 0] < 0, round(np.linalg.det(H)) > 0)`, done: 'After three weeks the managers have found their peace, 7% below what is possible. Nobody made a mistake, and nobody will ever notice it, unless somebody calculates both together.' },
    { task: 'The canyon. Write the step of gradient descent. Then count the steps for different step sizes, before and after scaling.', start: NP + R`
def descend(bends, start, alpha, limit=5000):
    """f = sum(bends * p**2) / 2. How many steps until 1% of the distance is left?"""
    p = np.array(start, float)
    goal = np.linalg.norm(p) / 100
    for step in range(1, limit + 1):
        gradient = bends * p
        p = 
        if np.linalg.norm(p) < goal:
            return step
        if np.linalg.norm(p) > 1e9:
            return "explodes"
    return "too slow"

canyon = np.array([1, 25])
for alpha in [0.01, 0.04, 2 / 26, 0.08, 0.09]:
    print(f"canyon, alpha {alpha:.3f}: {descend(canyon, [10, 10], alpha)}")

print("extreme: a price in dong and a share between 0 and 1")
extreme = np.array([1e-6, 1])
print("   before scaling:", descend(extreme, [10, 10], 1.9))
print("   after scaling: ", descend(np.array([1, 1]), [10, 10], 0.9))`, check: R`
assert descend(canyon, [10, 10], 0.09) == "explodes", "The step goes against the gradient: p - alpha * gradient"
assert 50 < descend(canyon, [10, 10], 2 / 26) < 62
assert descend(np.array([1, 1]), [10, 10], 0.9) == 2`, hint: '<code>p - alpha * gradient</code>', answer: NP + R`
def descend(bends, start, alpha, limit=5000):
    """f = sum(bends * p**2) / 2. How many steps until 1% of the distance is left?"""
    p = np.array(start, float)
    goal = np.linalg.norm(p) / 100
    for step in range(1, limit + 1):
        gradient = bends * p
        p = p - alpha * gradient
        if np.linalg.norm(p) < goal:
            return step
        if np.linalg.norm(p) > 1e9:
            return "explodes"
    return "too slow"

canyon = np.array([1, 25])
for alpha in [0.01, 0.04, 2 / 26, 0.08, 0.09]:
    print(f"canyon, alpha {alpha:.3f}: {descend(canyon, [10, 10], alpha)}")

print("extreme: a price in dong and a share between 0 and 1")
extreme = np.array([1e-6, 1])
print("   before scaling:", descend(extreme, [10, 10], 1.9))
print("   after scaling: ", descend(np.array([1, 1]), [10, 10], 0.9))`, done: 'At 0.08 it is exactly on the border: it jumps forever between the two walls. A difference of 0.003 in the step size decides between "good" and "never".' },
    { task: '100,000 orders, and a line with two numbers. One method uses all rows for each step, the other one 20 random rows. Complete the gradient for a set of rows. Both may read the same number of rows in total.', start: NP + R`
rng = np.random.default_rng(3)
n = 100_000
x = rng.normal(0, 1, n)                            # already scaled
y = 200 + 30 * x + rng.normal(0, 40, n)            # the truth: 200 and 30
truth = np.array([y.mean() - np.cov(x, y)[0, 1] / x.var(ddof=1) * x.mean(),
                  np.cov(x, y)[0, 1] / x.var(ddof=1)])           # the exact best line

def gradient(p, rows):
    """gradient of the average of (a + b x - y)^2 / 2 over these rows"""
    error = p[0] + p[1] * x[rows] - y[rows]
    return np.array([error.mean(),              ])

def distance(p):
    return np.linalg.norm(p - truth)

p = np.zeros(2)
for step in range(1, 6):                           # 5 steps with all rows: 500,000 rows
    p = p - 0.5 * gradient(p, slice(None))
    print(f"all rows,  read {step * n:7,}: distance {distance(p):8.3f}")

p = np.zeros(2)
for step in range(1, 25_001):                      # 25,000 steps with 20 rows: 500,000 rows
    rows = rng.integers(0, n, 20)
    p = p - 1 / (2 + 0.5 * step) ** 0.8 * gradient(p, rows)
    if step in (50, 500, 5000, 25_000):
        print(f"20 rows,   read {step * 20:7,}: distance {distance(p):8.3f}")`, check: R`
assert np.allclose(gradient(np.zeros(2), slice(None)), [-y.mean(), -(x * y).mean()]), "The slope for b is the average of error * x[rows]"
assert distance(p) < 1.5`, hint: '<code>(error * x[rows]).mean()</code>', answer: NP + R`
rng = np.random.default_rng(3)
n = 100_000
x = rng.normal(0, 1, n)                            # already scaled
y = 200 + 30 * x + rng.normal(0, 40, n)            # the truth: 200 and 30
truth = np.array([y.mean() - np.cov(x, y)[0, 1] / x.var(ddof=1) * x.mean(),
                  np.cov(x, y)[0, 1] / x.var(ddof=1)])           # the exact best line

def gradient(p, rows):
    """gradient of the average of (a + b x - y)^2 / 2 over these rows"""
    error = p[0] + p[1] * x[rows] - y[rows]
    return np.array([error.mean(), (error * x[rows]).mean()])

def distance(p):
    return np.linalg.norm(p - truth)

p = np.zeros(2)
for step in range(1, 6):                           # 5 steps with all rows: 500,000 rows
    p = p - 0.5 * gradient(p, slice(None))
    print(f"all rows,  read {step * n:7,}: distance {distance(p):8.3f}")

p = np.zeros(2)
for step in range(1, 25_001):                      # 25,000 steps with 20 rows: 500,000 rows
    rows = rng.integers(0, n, 20)
    p = p - 1 / (2 + 0.5 * step) ** 0.8 * gradient(p, rows)
    if step in (50, 500, 5000, 25_000):
        print(f"20 rows,   read {step * 20:7,}: distance {distance(p):8.3f}")`, done: 'The full gradient has not made its second step when the small samples are already close. This is why nobody waits for all the data.' },
    { task: 'The warehouse. Complete Weiszfeld\'s step: the average of the cities with the weights trucks / distance. Then find out how many trucks Ho Chi Minh City needs to become the best place itself.', start: NP + R`
names  = ["Hanoi", "Hai Phong", "Vinh", "Da Nang", "Nha Trang", "Ho Chi Minh City", "Can Tho"]
place  = np.array(${JSON.stringify(CITY.map(c => [c.x, c.y]))})        # km east, km north
trucks = np.array(${JSON.stringify(CITY.map(c => c.w))})

def total(p, w=trucks):
    return (w * np.linalg.norm(place - p, axis=1)).sum()

def best(w=trucks):
    p = np.average(place, axis=0, weights=w)       # start at the center of gravity
    for _ in range(3000):
        d = np.maximum(np.linalg.norm(place - p, axis=1), 1e-9)
        p = 
    return p

g, p = np.average(place, axis=0, weights=trucks), best()
print("center of gravity:", g.round(), round(total(g)))
print("best point:       ", p.round(), round(total(p)))
for name, a in zip(names, place):
    print(f"   {name:17} {total(a) / total(p) - 1:6.1%} more")

print("trucks in Ho Chi Minh City -> how far is the best point from it?")
for w in [12, 14, 15, 16, 18]:
    new = trucks.copy()
    new[5] = w
    print(f"   {w}: {np.linalg.norm(best(new) - place[5]):5.0f} km")`, check: R`
assert np.allclose(best(), [203.6, 328.7], atol=1), "np.average(place, axis=0, weights=trucks / d), with w for the trucks"
new = trucks.copy(); new[5] = 18
assert np.linalg.norm(best(new) - place[5]) < 1, "Use w and not trucks inside of best."`, hint: '<code>np.average(place, axis=0, weights=w / d)</code>', answer: NP + R`
names  = ["Hanoi", "Hai Phong", "Vinh", "Da Nang", "Nha Trang", "Ho Chi Minh City", "Can Tho"]
place  = np.array(${JSON.stringify(CITY.map(c => [c.x, c.y]))})        # km east, km north
trucks = np.array(${JSON.stringify(CITY.map(c => c.w))})

def total(p, w=trucks):
    return (w * np.linalg.norm(place - p, axis=1)).sum()

def best(w=trucks):
    p = np.average(place, axis=0, weights=w)       # start at the center of gravity
    for _ in range(3000):
        d = np.maximum(np.linalg.norm(place - p, axis=1), 1e-9)
        p = np.average(place, axis=0, weights=w / d)
    return p

g, p = np.average(place, axis=0, weights=trucks), best()
print("center of gravity:", g.round(), round(total(g)))
print("best point:       ", p.round(), round(total(p)))
for name, a in zip(names, place):
    print(f"   {name:17} {total(a) / total(p) - 1:6.1%} more")

print("trucks in Ho Chi Minh City -> how far is the best point from it?")
for w in [12, 14, 15, 16, 18]:
    new = trucks.copy()
    new[5] = w
    print(f"   {w}: {np.linalg.norm(best(new) - place[5]):5.0f} km")`, done: 'With 16 trucks the point sits in the city and stays there. The others pull with a force of 15.5, as calculated.' }],
  drills: [
    /* Part 1: 0-4 */
    { s: 'A partial derivative', make: r => { const a = r.int(1, 9), b = r.int(-9, 9) || 2, c = r.int(1, 9), x = r.int(-5, 5), y = r.int(-5, 5), k = r.int(0, 1), v = k ? 2 * a * x + b * y : b * x + 2 * c * y; return { q: `$f(x, y) = ${a}x^2 ${sg(b)}xy + ${c}y^2$. What is $\\frac{\\partial f}{\\partial ${k ? 'x' : 'y'}}$ at the point $(${x}, ${y})$?`, num: v, tol: .01, hint: `Treat $${k ? 'y' : 'x'}$ like a number.`, steps: [`$\\frac{\\partial f}{\\partial ${k ? 'x' : 'y'}} = ${k ? `${2 * a}x ${sg(b)}y` : `${b}x + ${2 * c}y`}$`, `At the point: ${plain(v)}`] }; } },
    { s: 'Powers of two variables', make: r => { const a = r.int(1, 6), m = r.int(2, 4), n = r.int(1, 3), x = r.int(1, 4), y = r.int(1, 4), v = a * m * x ** (m - 1) * y ** n; return { q: `$f(x, y) = ${a}\\,x^{${m}}\\,y^{${n}}$. What is $\\frac{\\partial f}{\\partial x}$ at the point $(${x}, ${y})$?`, num: v, tol: .01, hint: '$y$ stays as it is.', steps: [`$\\frac{\\partial f}{\\partial x} = ${a * m}\\,x^{${m - 1}}\\,y^{${n}}$`, `$${a * m} \\cdot ${x ** (m - 1)} \\cdot ${y ** n} = ${v}$`] }; } },
    { s: 'The forgotten piece', make: r => { const c = r.int(2, 9), b = r.int(2, 9), d = r.int(1, b), e = r.int(5, 20), k = r.int(1, 9); return { q: `If the price of product A rises by 1, ${b} fewer A and ${d} more B are sold. Now ${e * 10} A are sold with a profit of ${c} each, and each B brings ${k}. By how much does the total profit change per unit of price?`, num: e * 10 - b * c + d * k, tol: .01, hint: 'Three effects: more money per piece, fewer pieces of A, more pieces of B.', steps: [`$${e * 10} - ${b} \\cdot ${c} + ${d} \\cdot ${k}$`, `$= ${plain(e * 10 - b * c + d * k)}$`] }; } },
    { s: 'Turn both knobs', make: r => { const a = r.int(-20, 20) || 3, b = r.int(-20, 20) || 5, h = r.int(-5, 5) / 10, k = r.int(-5, 5) / 10, f = r.int(10, 200); return { q: `$f = ${f}$, $\\frac{\\partial f}{\\partial x} = ${a}$, $\\frac{\\partial f}{\\partial y} = ${b}$. $x$ changes by ${plain(h, 1)}, $y$ by ${plain(k, 1)}. What is $f$ now, approximately?`, num: f + a * h + b * k, tol: .006, hint: 'Old value plus both effects.', steps: [`$${f} + (${a})(${plain(h, 1)}) + (${b})(${plain(k, 1)})$`, `$= ${plain(f + a * h + b * k, 1)}$`] }; } },
    { s: 'How wrong is the prediction?', make: r => { const a = r.int(1, 6), b = r.int(1, 6), x = r.int(1, 6), y = r.int(1, 6), h = r.pick([.1, .2, .5, 1]), k = r.pick([.1, .2, .5, 1]); const f = (u, v) => a * u * u + b * u * v, p = f(x, y) + (2 * a * x + b * y) * h + b * x * k, q = f(x + h, y + k); return { q: `$f(x, y) = ${a}x^2 + ${b}xy$ at the point $(${x}, ${y})$. $x$ grows by ${plain(h, 1)} and $y$ by ${plain(k, 1)}. By how much does the true value differ from the prediction with the two slopes? (True minus predicted.)`, num: q - p, tol: .006, hint: 'Predict, calculate exactly, subtract.', steps: [`Predicted: $${f(x, y)} + ${2 * a * x + b * y} \\cdot ${plain(h, 1)} + ${b * x} \\cdot ${plain(k, 1)} = ${plain(p, 2)}$`, `True: ${plain(q, 2)}. Difference: ${plain(q - p, 2)}`] }; } },
    /* Part 2: 5-9 */
    { s: 'The length of the gradient', make: r => { const [p, q, l] = r.pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [7, 24, 25], [9, 12, 15]]), a = r.int(1, 4), s = r.pick([1, -1]), t = r.pick([1, -1]); return { q: `The gradient is $(${s * p * a}, ${t * q * a})$. How much does the function grow per unit of way in the best direction?`, num: l * a, tol: .01, hint: 'The length of the vector.', steps: [`$\\sqrt{${(p * a) ** 2} + ${(q * a) ** 2}} = ${l * a}$`] }; } },
    { s: 'Growth in a given direction', make: r => { const a = r.int(-15, 15), b = r.int(-15, 15), [u, v] = r.pick([[.6, .8], [.8, .6], [-.6, .8], [.6, -.8], [0, 1], [1, 0], [-1, 0]]); return { q: `The gradient is $(${a}, ${b})$. You walk in the direction $(${plain(u, 1)}, ${plain(v, 1)})$, which has the length 1. How fast does the function grow? (Negative means: it falls.)`, num: a * u + b * v, tol: .006, hint: 'A dot product.', steps: [`$(${a})(${plain(u, 1)}) + (${b})(${plain(v, 1)}) = ${plain(a * u + b * v, 1)}$`] }; } },
    { s: 'With the angle', make: r => { const l = r.int(2, 40), t = r.pick([0, 60, 90, 120, 180]), c = { 0: 1, 60: .5, 90: 0, 120: -.5, 180: -1 }[t]; return { q: `The gradient has the length ${l}. You walk at an angle of ${t}° to it. How much does the function change per unit of way?`, num: l * c, tol: .01, hint: 'Length times cosine.', steps: [`$\\cos ${t}° = ${plain(c, 1)}$`, `$${l} \\cdot (${plain(c, 1)}) = ${plain(l * c, 1)}$`] }; } },
    { s: 'Stay on the contour line', make: r => { const a = r.int(2, 40), b = r.int(2, 40), k = r.pick([-3, -2, -1, 1, 2, 3]); return { q: `The slopes are $\\frac{\\partial f}{\\partial x} = ${a}$ and $\\frac{\\partial f}{\\partial y} = ${b}$. $y$ changes by ${k}. By how much must $x$ change so that $f$ stays the same? Two decimals.`, num: -b * k / a, tol: .006, hint: 'Both effects together must be 0.', steps: [`$${a}h ${sg(b * k)} = 0$`, `$h = ${plain(-b * k / a, 2)}$`] }; } },
    { s: 'The gradient of a sum of squares', make: r => { const a = [r.int(1, 5), r.int(1, 5), r.int(1, 5)], p = [r.int(-4, 4), r.int(-4, 4), r.int(-4, 4)], i = r.int(0, 2); return { q: `$f = ${a[0]}x_1^2 + ${a[1]}x_2^2 + ${a[2]}x_3^2$ at the point $(${p.join(', ')})$. What is number ${i + 1} of the gradient?`, num: 2 * a[i] * p[i], tol: .01, hint: 'Only one of the three terms contains this variable.', steps: [`$2 \\cdot ${a[i]} \\cdot x_${i + 1} = ${2 * a[i]} \\cdot (${p[i]}) = ${2 * a[i] * p[i]}$`] }; } },
    /* Part 3: 10-14 */
    { s: 'The flat point', make: r => { const x = r.int(-6, 9), y = r.int(-6, 9), a = r.int(1, 4), c = r.int(1, 4), b = r.int(-1, 1), k = r.int(0, 1), d = -(2 * a * x + b * y), e = -(b * x + 2 * c * y); return { q: `$f = ${a}x^2 ${b ? sg(b) + 'xy ' : ''}+ ${c}y^2 ${sg(d)}x ${sg(e)}y$. The flat point is $(x, y)$. What is $${k ? 'x' : 'y'}$?`, num: k ? x : y, tol: .01, hint: 'Two slopes, two equations.', steps: [`$${2 * a}x ${b ? sg(b) + 'y ' : ''}${sg(d)} = 0$ and $${b ? b + 'x + ' : ''}${2 * c}y ${sg(e)} = 0$`, `$x = ${x}$, $y = ${y}$`] }; } },
    { s: 'Best answer of one manager', make: r => { const c = r.int(5, 20), b = r.int(2, 10), d = r.int(1, 4), y = r.int(20, 40), a = b * (r.int(5, 20) * 2 + c) - d * y; return { q: `Mr. An sells $${a} - ${b}x + ${d}y$ pieces at the price $x$. A piece costs ${c}. The other price is $y = ${y}$. Which $x$ gives the largest profit <b>for him</b>? One decimal.`, num: (a + d * y + b * c) / (2 * b), tol: .06, hint: `His profit is $(x - ${c})(${a + d * y} - ${b}x)$.`, steps: [`Slope: $${a + d * y} + ${b * c} - ${2 * b}x = 0$`, `$x = ${plain((a + d * y + b * c) / (2 * b), 1)}$`] }; } },
    { s: 'Two prices together', make: r => { const x = r.int(12, 30), y = r.int(12, 30), p = r.int(4, 10), q = r.int(4, 10), d = r.int(1, 3), k = r.int(0, 1), u = 2 * p * x - 2 * d * y, v = 2 * q * y - 2 * d * x; return { q: `At the best pair of prices: $${2 * p}x - ${2 * d}y = ${u}$ and $-${2 * d}x + ${2 * q}y = ${plain(v)}$. What is $${k ? 'x' : 'y'}$?`, num: k ? x : y, tol: .01, hint: 'Elimination (T13).', steps: [`Determinant: $${2 * p} \\cdot ${2 * q} - ${2 * d}^2 = ${4 * p * q - 4 * d * d}$`, `$x = ${x}$, $y = ${y}$`] }; } },
    { s: 'The best point on a fence', make: r => { const a = r.int(2, 10), x = r.int(5, 25), b = r.int(1, 6), m = r.int(5, 30), c = 2 * a * x - b * m; return { q: `$\\frac{\\partial G}{\\partial x} = ${c} - ${2 * a}x + ${b}y$. The best point lies on the fence $y = ${m}$. What is the best $x$?`, num: x, tol: .01, hint: 'Put in $y$, then set the slope to 0.', steps: [`$${c} + ${b * m} = ${2 * a}x$`, `$x = ${x}$`] }; } },
    { s: 'How much is lost?', make: r => { const b = r.int(200, 2000), a = Math.round(b * r.int(80, 99) / 100); return { q: `Two managers alone earn ${a}, together ${b} would be possible. How many percent of the possible profit are lost? One decimal.`, num: (1 - a / b) * 100, tol: .06, hint: 'Compare with what is possible.', steps: [`$1 - ${a}/${b} = ${plain((1 - a / b) * 100, 1)}\\%$`] }; } },
    /* Part 4: 15-19 */
    { s: 'The mixed derivative', make: r => { const a = r.int(1, 6), b = r.int(1, 6), x = r.int(1, 5), y = r.int(1, 5); return { q: `$f(x, y) = ${a}x^2y + ${b}xy^2$. What is $\\frac{\\partial^2 f}{\\partial x\\,\\partial y}$ at the point $(${x}, ${y})$?`, num: 2 * a * x + 2 * b * y, tol: .01, hint: 'First by $x$, then by $y$.', steps: [`By $x$: $${2 * a}xy + ${b}y^2$. Then by $y$: $${2 * a}x + ${2 * b}y$`, `$= ${2 * a * x + 2 * b * y}$`] }; } },
    { s: 'Bowl, hill or saddle', make: r => { let a, b, c; do { a = r.int(-9, 9); c = r.int(-9, 9); b = r.int(-9, 9); } while (!a || !c || a * c === b * b); const d = a * c - b * b, v = d < 0 ? 3 : a > 0 ? 1 : 2; return { q: `At a flat point, $H = \\begin{pmatrix} ${a} & ${b} \\\\ ${b} & ${c} \\end{pmatrix}$. Write 1 for a lowest point, 2 for a highest point, 3 for a saddle.`, num: v, tol: .01, hint: 'First the determinant, then the sign of the first number.', steps: [`$${a} \\cdot (${c}) - (${b})^2 = ${plain(d)}$`, v === 3 ? 'Negative: saddle (3)' : `Positive, and $${a} ${a > 0 ? '>' : '<'} 0$: ${a > 0 ? 'lowest point (1)' : 'highest point (2)'}`] }; } },
    { s: 'The bend along a step', make: r => { const a = r.int(-6, 9), b = r.int(-6, 6), c = r.int(-6, 9), h = r.int(-3, 3), k = r.int(-3, 3) || 1, v = a * h * h + 2 * b * h * k + c * k * k; return { q: `$H = \\begin{pmatrix} ${a} & ${b} \\\\ ${b} & ${c} \\end{pmatrix}$, $s = (${h}, ${k})$. What is $s^T H s$?`, num: v, tol: .01, hint: 'First $Hs$, then the dot product with $s$.', steps: [`$Hs = (${a * h + b * k}, ${b * h + c * k})$`, `$(${h})(${a * h + b * k}) + (${k})(${b * h + c * k}) = ${plain(v)}$`] }; } },
    { s: 'Predict with slope and bend', make: r => { const f = r.int(20, 300), g = [r.int(-20, 20), r.int(-20, 20)], a = r.int(-6, 6), b = r.int(-4, 4), c = r.int(-6, 6), h = r.pick([1, 2, -1]), k = r.pick([1, 2, -1]), l = g[0] * h + g[1] * k, q = (a * h * h + 2 * b * h * k + c * k * k) / 2; return { q: `$f = ${f}$, $\\nabla f = (${g.join(', ')})$, $H = \\begin{pmatrix} ${a} & ${b} \\\\ ${b} & ${c} \\end{pmatrix}$. Predict $f$ after the step $(${h}, ${k})$ with slope and bend.`, num: f + l + q, tol: .01, hint: 'Value, plus slope part, plus half of the bend part.', steps: [`Slope: ${plain(l)}. Bend: $\\frac{1}{2} \\cdot ${plain(2 * q)} = ${plain(q, 1)}$`, `$${f} ${sg(l)} ${sg(q, 1)} = ${plain(f + l + q, 1)}$`] }; } },
    { s: 'How strong may the connection be?', make: r => { const p = r.int(1, 18), q = r.int(1, 80); return { q: `$f = ${p}x^2 + bxy + ${q}y^2$. For which positive $b$ does the lowest point turn into a saddle? (The border.) Two decimals.`, num: 2 * Math.sqrt(p * q), tol: .006, hint: '$H$ has $2 \\cdot ' + p + '$ and $2 \\cdot ' + q + '$ on the diagonal, and $b$ beside it.', steps: [`$${2 * p} \\cdot ${2 * q} - b^2 = 0$`, `$b = \\sqrt{${4 * p * q}} = ${plain(2 * Math.sqrt(p * q), 2)}$`] }; } },
    /* Part 5: 20-23 */
    { s: 'One step downhill', make: r => { const a = r.int(1, 6), b = r.int(1, 6), x = r.int(-9, 9), y = r.int(-9, 9), s = r.pick([.05, .1, .2]), k = r.int(0, 1), v = k ? x - s * 2 * a * x : y - s * 2 * b * y; return { q: `$f = ${a}x^2 + ${b}y^2$, start at $(${x}, ${y})$, step size ${plain(s, 2)}. What is $${k ? 'x' : 'y'}$ after one step of gradient descent?`, num: v, tol: .006, hint: 'Old value minus step size times slope.', steps: [`Slope: ${plain(k ? 2 * a * x : 2 * b * y)}`, `$${k ? x : y} - ${plain(s, 2)} \\cdot (${plain(k ? 2 * a * x : 2 * b * y)}) = ${plain(v, 2)}$`] }; } },
    { s: 'The factor per step', make: r => { const L = r.int(1, 20), t = r.int(1, 28) / 10, a = t / L, n = r.int(2, 4); return { q: `$f = \\frac{${L}}{2}x^2$, step size $\\alpha = ${plain(t, 1)}/${L}$. By which number is $x$ multiplied after ${n} steps? Three decimals.`, num: (1 - t) ** n, tol: .0006, hint: 'One step: $1 - \\alpha L$.', steps: [`$1 - ${plain(t, 1)} = ${plain(1 - t, 1)}$`, `$(${plain(1 - t, 1)})^{${n}} = ${plain((1 - t) ** n, 3)}$`] }; } },
    { s: 'The largest safe step', make: r => { const a = [r.int(1, 20), r.int(1, 60), r.int(1, 40)], m = Math.max(...a); return { q: `A bowl has the bends ${a.join(', ')} along its three axes. Below which step size does gradient descent not explode? Three decimals.`, num: 2 / m, tol: .0006, hint: 'The steepest direction decides.', steps: [`$2/${m} = ${plain(2 / m, 3)}$`] }; } },
    { s: 'How many steps in the canyon?', make: r => { const k = r.pick([3, 4, 9, 16, 25, 49, 100]), q = (k - 1) / (k + 1), e = r.pick([10, 100, 1000]), n = Math.ceil(Math.log(1 / e) / Math.log(q)); return { q: `The largest bend is ${k} times the smallest one. With the best step size, the error shrinks by the factor $\\frac{\\kappa - 1}{\\kappa + 1}$ per step. After how many steps is it ${fmt(e)} times smaller?`, num: n, tol: .01, hint: 'Logarithms (T2), and round up.', steps: [`Factor: $${k - 1}/${k + 1} = ${plain(q, 4)}$`, `$\\frac{\\ln(1/${e})}{\\ln ${plain(q, 4)}} = ${plain(Math.log(1 / e) / Math.log(q), 2)}$, so ${n}`] }; } },
    /* Part 6: 24-27 */
    { s: 'Newton in one variable each', make: r => { const g = [r.int(-30, 30) || 4, r.int(-30, 30) || 6], a = r.pick([2, 4, 5, 10]), c = r.pick([2, 4, 5, 10]), x = r.int(-5, 9), k = r.int(0, 1); return { q: `$\\nabla f = (${g.join(', ')})$ and $H = \\begin{pmatrix} ${a} & 0 \\\\ 0 & ${c} \\end{pmatrix}$. The point has ${k ? '$x$' : '$y$'} = ${x}. What is ${k ? '$x$' : '$y$'} after one step of Newton? One decimal.`, num: x - (k ? g[0] / a : g[1] / c), tol: .06, hint: 'Without a connection, each variable is alone: minus slope divided by bend.', steps: [`$${x} - \\frac{${k ? g[0] : g[1]}}{${k ? a : c}} = ${plain(x - (k ? g[0] / a : g[1] / c), 1)}$`] }; } },
    { s: 'How many numbers?', make: r => { const n = r.pick([20, 50, 100, 200, 500, 1000, 2000]); return { q: `A model has ${fmt(n)} variables. The Hessian matrix is symmetric, so it is enough to store the diagonal and the upper half. How many numbers are this?`, num: n * (n + 1) / 2, tol: .5, hint: '$\\frac{n(n+1)}{2}$', steps: [`$\\frac{${n} \\cdot ${n + 1}}{2} = ${plain(n * (n + 1) / 2)}$`] }; } },
    { s: 'A step with one row', make: r => { const m = r.int(20, 200), y = r.int(20, 200), a = r.pick([.05, .1, .2, .3, .5]); return { q: `The estimate is ${m}. A new row says ${y}. What is the estimate after one step with $\\alpha = ${plain(a, 2)}$ and the error $\\frac{1}{2}(m - y)^2$? One decimal.`, num: m + a * (y - m), tol: .06, hint: 'Exponential smoothing.', steps: [`$${m} + ${plain(a, 2)} \\cdot (${y} - ${m}) = ${plain(m + a * (y - m), 1)}$`] }; } },
    { s: 'Walk backward', make: r => { const x = r.int(1, 9), a = r.int(2, 6), b = r.int(1, 30), t = r.int(1, 40), q = a * x + b, e = q - t; return { q: `$q = ${a}x + ${b}$, $e = q - ${t}$, $c = e^2$. $x = ${x}$. What is $\\frac{\\partial c}{\\partial x}$?`, num: 2 * e * a, tol: .01, hint: 'First forward: $q$, $e$. Then backward: $2e$, times 1, times the slope of $q$.', steps: [`$q = ${q}$, $e = ${plain(e)}$`, `$2 \\cdot (${plain(e)}) \\cdot ${a} = ${plain(2 * e * a)}$`] }; } },
    /* Part 7: 28-31 */
    { s: 'Center of gravity', make: r => { const w = [r.int(1, 9), r.int(1, 9), r.int(1, 9)], x = [r.int(0, 40) * 10, r.int(0, 40) * 10, r.int(0, 40) * 10]; return { q: `Three customers at ${x.join(', ')} km along a road get ${w.join(', ')} trucks. Where is the center of gravity? One decimal.`, num: sum(w.map((v, i) => v * x[i])) / sum(w), tol: .06, hint: 'Weighted average.', steps: [`$(${w.map((v, i) => `${v} \\cdot ${x[i]}`).join(' + ')})/${sum(w)} = ${plain(sum(w.map((v, i) => v * x[i])) / sum(w), 1)}$`] }; } },
    { s: 'The best place on a road', make: r => { let w, x; do { w = [r.int(1, 9), r.int(1, 9), r.int(1, 9), r.int(1, 9)]; x = [0, 1, 2, 3].map(() => r.int(0, 50) * 10).sort((a, b) => a - b); } while (new Set(x).size < 4 || [1, 2, 3].some(k => 2 * sum(w.slice(0, k)) === sum(w))); let c = 0, i = 0; while ((c += w[i]) * 2 < sum(w)) i++; return { q: `Four customers at ${x.join(', ')} km along a road get ${w.join(', ')} trucks a week. Where should the warehouse stand, so that the trucks drive the fewest kilometers?`, num: x[i], tol: .01, hint: 'The weighted median: where half of all trucks are reached.', steps: [`All trucks: ${sum(w)}, half: ${plain(sum(w) / 2, 1)}`, `Added from the left: ${w.map((_, k) => sum(w.slice(0, k + 1))).join(', ')}. So at ${x[i]} km`] }; } },
    { s: 'The pull of a city', make: r => { const [a, b, d] = r.pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17]]), s = r.pick([10, 20]), w = r.int(1, 12), k = r.int(0, 1); return { q: `The warehouse is ${a * s} km east and ${b * s} km north of a city with ${w} trucks. The gradient of the kilometers has ${k ? 'an east' : 'a north'} part. How large is the part of this city? Two decimals.`, num: w * (k ? a : b) / d, tol: .006, hint: 'Trucks times (difference divided by distance).', steps: [`Distance: ${d * s} km`, `$${w} \\cdot ${(k ? a : b) * s}/${d * s} = ${plain(w * (k ? a : b) / d, 2)}$`] }; } },
    { s: 'Is the city itself the best place?', make: r => { const n = r.int(-9, 9), e = r.int(-9, 9), f = Math.hypot(n, e), w = r.int(1, 14); return { q: `At a city with ${w} trucks, all other cities together pull with the force $(${e}, ${n})$. Is the city itself the best place? Write the force that is left after the city has held the knot (0, if it stays). Two decimals.`, num: Math.max(0, f - w), tol: .006, hint: 'Compare the length of the force with the trucks of the city.', steps: [`Length: $\\sqrt{${e * e} + ${n * n}} = ${plain(f, 2)}$`, f > w ? `$${plain(f, 2)} - ${w} = ${plain(f - w, 2)}$. The knot moves away` : `Not more than ${w}: the knot stays, 0`] }; } }],
  quiz: [
    { q: 'What is a partial derivative?', opts: [['The slope if one variable moves and the others stand still', 'All rules of T7 are still true.'], ['A part of the profit', 'It is a slope.'], ['An approximation of the derivative', 'It is exact.']] },
    { q: '$f(x, y) = 5x^2 - 3xy$. What is $\\frac{\\partial f}{\\partial y}$ at $(2, 1)$?', num: -6, tol: .01, hint: '$x$ is like a number.', why: '$-3x = -6$. The first term does not contain $y$.' },
    { q: 'In which direction does a function fall fastest?', opts: [['Against the gradient', 'At 180°, where the cosine is −1.'], ['Along the contour line', 'There it does not change.'], ['Along the axis with the steepest slope', 'Only if the other slope is 0.']] },
    { q: 'The gradient is $(3, -4)$. How much does the function grow if you go one unit in its direction?', num: 5, tol: .01, hint: 'Length of the vector.', why: '$\\sqrt{9 + 16} = 5$.' },
    { q: 'Two products share their customers. Each manager maximizes the own profit. What happens to the prices?', opts: [['They are too low for the company', 'Nobody counts the customers who go over to the other product.'], ['They are too high', 'This would be so if the products needed each other, like a printer and its ink.'], ['They are the best ones', 'Only if the products had nothing to do with each other.']] },
    { q: '$H = \\begin{pmatrix} 3 & 2 \\\\ 2 & 4 \\end{pmatrix}$ at a flat point. What is it?', opts: [['A lowest point', '$12 - 4 > 0$ and $3 > 0$.'], ['A saddle', 'Then the determinant would be negative.'], ['A highest point', 'Then the first number would be negative.']] },
    { q: 'Why is it not enough to test each variable alone?', opts: [['A step in two variables together can be better, although each step alone is worse', 'As on a saddle.'], ['It takes too long', 'It is even faster. But it can be wrong.'], ['It is enough', 'Only without a connection between the variables.']] },
    { q: 'What happens if the step size is much too large?', opts: [['The numbers grow without end', 'Each jump lands farther away than the last one.'], ['It becomes slow', 'This is the sign of a step that is too small.'], ['It finds a better point', 'It does not find any point.']] },
    { q: 'Largest bend 50, smallest bend 2. What is the best constant step size $\\frac{2}{L + l}$? Three decimals.', num: 2 / 52, tol: .0006, hint: 'Add both bends.', why: '$2/52 = 0.038$. The factor is then $48/52 = 0.92$ per step.' },
    { q: 'What do you do before you start gradient descent on data?', opts: [['Bring all columns to a similar size', 'Then the valley is round.'], ['Sort the rows', 'It makes small samples even worse.'], ['Calculate the Hessian matrix', 'For large models this is impossible.']] },
    { q: 'Why does a small random sample of rows work?', opts: [['Its gradient is right on average, and each step is very cheap', 'Many rough steps beat a few perfect ones.'], ['It is exact', 'It is noisy. Near the goal it trembles.'], ['The other rows are not important', 'They will have their turn.']] },
    { q: 'What does the walk backward give you?', opts: [['All partial derivatives for a few times the price of one calculation', 'This is why models with billions of numbers can be trained.'], ['The best point', 'It gives only the direction for the next step.'], ['The second derivatives', 'Only the first ones.']] },
    { q: 'A far customer moves twice as far away, in the same direction. What happens to the point with the fewest truck kilometers?', opts: [['It stays', 'The force of a rope depends on the weight, not on the length.'], ['It moves half the way', 'This would be the center of gravity.'], ['It moves away from him', 'Nothing has changed in the forces.']] }],
  handoff: ['k1', 'You have a compass for any number of variables. K1 uses it on the most common question in data science: how do sales depend on the price, if we have only sixteen weeks of real data? The answer has a slope, a shadow, and a surprise.'],
  figs: {
    hill(b) { figure(b, 'The map of the two prices', 'Drag the point, or use the sliders. The arrow is the gradient.'); let x = 15, y = 25; const X0 = 11, X1 = 29, Y0 = 19, Y1 = 41, say = el('<p class="say" role="status"></p>'), LV = [300, 500, 650, 750, 825, 870, 893]; let F; const d = plot(b, 420, w => { const u = Math.min(17, (w - 50) / 18), ox = Math.max(40, (w - 18 * u) / 2), f = F = { X: v => ox + (v - X0) * u, Y: v => 385 - (v - Y0) * u }; f.grid = `<rect x="${f.X(X0)}" y="${f.Y(Y1)}" width="${18 * u}" height="${22 * u}" fill="none" stroke="var(--line)"/>` + [12, 16, 20, 24, 28].map(v => `<text x="${f.X(v)}" y="403" text-anchor="middle" font-size="13">${v}</text>`).join('') + [20, 25, 30, 35, 40].map(v => `<text x="${ox - 8}" y="${f.Y(v) + 4}" text-anchor="end" font-size="13">${v}</text><line x1="${f.X(X0)}" x2="${f.X(X1)}" y1="${f.Y(v)}" y2="${f.Y(v)}" stroke="var(--line)"/>`).join('') + `<text x="${f.X(X1)}" y="418" text-anchor="end" font-size="13">small desk</text><text x="${ox}" y="${f.Y(Y1) - 5}" font-size="13">large desk</text>`; const g = [GX(x, y), GY(x, y)], k = .06, p = [f.X(x), f.Y(y)], q = [f.X(x + g[0] * k), f.Y(y + g[1] * k)], a = Math.atan2(q[1] - p[1], q[0] - p[0]), far = Math.hypot(q[0] - p[0], q[1] - p[1]) > 6; return f.grid + LV.map((v, i) => `<path d="${iso(G, X0, X1, Y0, Y1, v, f)}" fill="none" stroke="var(--teal)" stroke-width="1.5" opacity="${.35 + i * .09}"/>`).join('') + `<path d="${iso(G, X0, X1, Y0, Y1, G(x, y), f)}" fill="none" stroke="var(--navy)" stroke-width="2" stroke-dasharray="5 4"/>` + `<circle cx="${f.X(20)}" cy="${f.Y(30)}" r="4" fill="var(--teal)"/>` + (far ? `<line x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}" stroke="var(--hot)" stroke-width="3"/><path d="M${q[0]} ${q[1]}L${q[0] - 11 * Math.cos(a - .4)} ${q[1] - 11 * Math.sin(a - .4)}L${q[0] - 11 * Math.cos(a + .4)} ${q[1] - 11 * Math.sin(a + .4)}Z" fill="var(--hot)"/>` : '') + `<circle cx="${p[0]}" cy="${p[1]}" r="9" fill="var(--hot)" style="cursor:grab"/>`; }, 'Contour lines of the profit for two prices', true), go = () => { d(); say.innerHTML = `Profit <b>${fmt(G(x, y), 0)}</b>. Slopes: ${fmt(GX(x, y), 0)} and ${fmt(GY(x, y), 0)}. ${Math.abs(GX(x, y)) + Math.abs(GY(x, y)) < 6 ? '<b>Flat: you are at the top.</b>' : ''}`; }; b.append(legend([['Lines of equal profit', 'var(--teal)'], ['The line of your point', 'var(--navy)'], ['Gradient', 'var(--hot)']]), say); const sx = range('Small desk', { min: 12, max: 28, step: .5, value: x, show: v => fmt(v, 1) }, v => { x = v; go(); }), sy = range('Large desk', { min: 20, max: 40, step: .5, value: y, show: v => fmt(v, 1) }, v => { y = v; go(); }); controls(b, sx, sy); drag(b, (px, py) => { const lin = (A, lo, hi, v) => lo + (v - A(lo)) / (A(hi) - A(lo)) * (hi - lo); x = Math.min(28, Math.max(12, Math.round(lin(F.X, X0, X1, px) * 2) / 2)); y = Math.min(40, Math.max(20, Math.round(lin(F.Y, Y0, Y1, py) * 2) / 2)); sx.set(x); sy.set(y); go(); }); go(); },
    compass(b) { figure(b, 'One unit of way', 'You stand at (15, 25). Turn the direction and look at the gain.'); let t = 90; const g = Math.hypot(70, 20), a0 = Math.atan2(20, 70) * 180 / Math.PI, say = el('<p class="say" role="status"></p>'), d = plot(b, 250, w => { const L = Math.min(230, w * .44), cx = L / 2 + 4, cy = 122, r = Math.min(92, L / 2 - 14), P = (deg, k = 1) => [cx + r * k * Math.cos(deg * Math.PI / 180), cy - r * k * Math.sin(deg * Math.PI / 180)], f0 = L + 44, X = v => f0 + v / 360 * (w - f0 - 8), Y = v => cy - v / g * 88; let s = ''; for (let v = 0; v <= 360; v += 4) s += `${v ? 'L' : 'M'}${X(v).toFixed(1)} ${Y(g * Math.cos((v - a0) * Math.PI / 180)).toFixed(1)}`; const p = P(t), q = P(a0), c = P(a0 + 90, 1.12), e = P(a0 - 90, 1.12), v = g * Math.cos((t - a0) * Math.PI / 180); return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="var(--line)" stroke-width="2"/><line x1="${c[0]}" y1="${c[1]}" x2="${e[0]}" y2="${e[1]}" stroke="var(--navy)" stroke-dasharray="5 4"/><line x1="${cx}" y1="${cy}" x2="${q[0]}" y2="${q[1]}" stroke="var(--hot)" stroke-width="3"/><line x1="${cx}" y1="${cy}" x2="${p[0]}" y2="${p[1]}" stroke="var(--teal)" stroke-width="4"/><circle cx="${p[0]}" cy="${p[1]}" r="6" fill="var(--teal)"/>` + `<line x1="${f0}" x2="${w - 8}" y1="${cy}" y2="${cy}" stroke="var(--line)"/><text x="${f0 - 6}" y="${Y(g) + 4}" text-anchor="end" font-size="13">${fmt(g, 0)}</text><text x="${f0 - 6}" y="${cy + 4}" text-anchor="end" font-size="13">0</text><text x="${f0 - 6}" y="${Y(-g) + 4}" text-anchor="end" font-size="13">−${fmt(g, 0)}</text>` + [0, 90, 180, 270, 360].filter(v => w > 500 || v % 180 === 0).map(v => `<text x="${X(v)}" y="${cy + 112}" text-anchor="middle" font-size="13">${v}°</text>`).join('') + `<path d="${s}" fill="none" stroke="var(--navy)" stroke-width="2"/><circle cx="${X(t)}" cy="${Y(v)}" r="7" fill="var(--teal)"/>`; }, 'The gain per unit of way for each direction', true), go = () => { d(); const v = g * Math.cos((t - a0) * Math.PI / 180), u = [Math.cos(t * Math.PI / 180), Math.sin(t * Math.PI / 180)]; say.innerHTML = `Direction (${fmt(u[0], 2)}, ${fmt(u[1], 2)}): the profit changes by <b>${fmt(v, 1)}</b> per unit. ${Math.abs(t - 16) < 1.5 ? 'This is the direction of the gradient. Nothing is better.' : Math.abs(v) < 1.5 ? 'You walk along the contour line.' : ''}`; }; b.append(legend([['Your direction', 'var(--teal)'], ['Gradient', 'var(--hot)'], ['Contour line', 'var(--navy)']]), say); controls(b, range('Direction', { min: 0, max: 360, step: 1, value: t, show: v => v + '°' }, v => { t = v; go(); })); go(); },
    shape(b) { figure(b, 'Three shapes', 'f = a x² / 2 + b x y + c y² / 2. Solid lines are above the middle, dashed lines below it.'); let a = 2, m = 0, c = 2; const say = el('<p class="say" role="status"></p>'), f = (x, y) => a * x * x / 2 + m * x * y + c * y * y / 2, d = plot(b, 280, w => { const s = Math.min(270, w - 8), ox = (w - s) / 2, T = { X: v => ox + (v + 3) / 6 * s, Y: v => 5 + (3 - v) / 6 * s }; let g = `<rect x="${ox}" y="5" width="${s}" height="${s}" fill="none" stroke="var(--line)"/><line x1="${T.X(-3)}" x2="${T.X(3)}" y1="${T.Y(0)}" y2="${T.Y(0)}" stroke="var(--line)"/><line x1="${T.X(0)}" x2="${T.X(0)}" y1="${T.Y(-3)}" y2="${T.Y(3)}" stroke="var(--line)"/>`; [.5, 1.5, 3, 5, 8, 12].forEach((v, i) => { g += `<path d="${iso(f, -3, 3, -3, 3, v, T)}" fill="none" stroke="var(--teal)" stroke-width="2" opacity="${1 - i * .11}"/><path d="${iso(f, -3, 3, -3, 3, -v, T)}" fill="none" stroke="var(--hot)" stroke-width="2" stroke-dasharray="5 4" opacity="${1 - i * .11}"/>`; }); return g + `<circle cx="${T.X(0)}" cy="${T.Y(0)}" r="5" fill="var(--navy)"/>`; }, 'Contour lines of a quadratic function', true), go = () => { d(); const D = a * c - m * m; say.innerHTML = `a·c − b² = <b>${fmt(D, 2)}</b>. ${D > .001 ? a > 0 ? 'A <b>bowl</b>: the middle is the lowest point.' : 'A <b>hill</b>: the middle is the highest point.' : D < -.001 ? 'A <b>saddle</b>: up in some directions, down in others.' : 'Exactly on the border: along one line the function is flat.'}`; }; b.append(legend([['Above', 'var(--teal)'], ['Below', 'var(--hot)']]), say); controls(b, range('a', { min: -3, max: 3, step: .5, value: a, show: v => fmt(v, 1) }, v => { a = v; go(); }), range('b (connection)', { min: -3, max: 3, step: .5, value: m, show: v => fmt(v, 1) }, v => { m = v; go(); }), range('c', { min: -3, max: 3, step: .5, value: c, show: v => fmt(v, 1) }, v => { c = v; go(); })); go(); },
    canyon(b) { figure(b, 'Walk down the valley', 'Thirty steps from the red point. Change the step size and the shape of the valley.'); let k = 25, s = .07; const say = el('<p class="say" role="status"></p>'), d = plot(b, 230, w => { const T = { X: v => w / 2 + v / 11 * (w / 2 - 6), Y: v => 115 - v / 4.6 * 108 }, W = walk(1, k, s), f = (x, y) => (x * x + k * y * y) / 2, cl = v => Math.max(-4.6, Math.min(4.6, v)); return [2, 10, 25, 50, 90, 150].map((v, i) => `<path d="${iso(f, -11, 11, -4.6, 4.6, v * (k > 6 ? 1 : .6), T, 70)}" fill="none" stroke="var(--teal)" stroke-width="1.5" opacity="${.8 - i * .09}"/>`).join('') + `<path d="${line(W.map(p => [T.X(p[0]), T.Y(cl(p[1]))]))}" fill="none" stroke="var(--navy)" stroke-width="2"/>` + W.map((p, i) => `<circle cx="${T.X(p[0])}" cy="${T.Y(cl(p[1]))}" r="${i ? 3 : 7}" fill="var(--${i ? 'navy' : 'hot'})"/>`).join('') + `<circle cx="${T.X(0)}" cy="${T.Y(0)}" r="4" fill="var(--teal)"/>`; }, 'Path of gradient descent in a narrow valley', true), go = () => { d(); const p = walk(1, k, s)[30], r = Math.hypot(...p) / Math.hypot(10, 3); say.innerHTML = s * k > 2.0001 ? '<b>It explodes.</b> The step is larger than 2 divided by the steepest bend.' : Math.abs(s * k - 2) < .001 ? 'Exactly on the border: it jumps forever.' : `After 30 steps <b>${pc(r, 1)}</b> of the distance is left. Factors per step: ${fmt(1 - s, 2)} along the valley, ${fmt(1 - s * k, 2)} across it.`; }; b.append(say); controls(b, range('Step size', { min: .005, max: .1, step: .005, value: s, show: v => fmt(v, 3) }, v => { s = v; go(); }), range('Steepness across', { min: 1, max: 40, value: k }, v => { k = v; go(); })); go(); },
    crowd(b) { figure(b, 'All rows, or only one', 'The goal is the mean of 400 numbers, 100. Each step of the path reads a single row.'); let a = .1; const r = rng3(7), nz = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r()), Yv = Array.from({ length: 400 }, () => 100 + 25 * nz()), m0 = mean(Yv), D = Yv.map(v => v - m0 + 100), say = el('<p class="say" role="status"></p>'), path = () => { let m = 40; return [m, ...D.map((v, i) => m += (a === 'k' ? 1 / (i + 1) : a) * (v - m))]; }, d = plot(b, 230, w => { const f = frame(w, 230, [0, 400, [0, 100, 200, 300, 400], 'rows read'], [30, 150, [40, 60, 80, 100, 120, 140], 'estimate'], 40), p = path(); return f.grid + `<line x1="${f.X(0)}" x2="${f.X(400)}" y1="${f.Y(100)}" y2="${f.Y(100)}" stroke="var(--teal)" stroke-width="2" stroke-dasharray="5 4"/><path d="${line(p.map((v, i) => [f.X(i), f.Y(Math.max(30, Math.min(150, v)))]))}" fill="none" stroke="var(--navy)" stroke-width="2"/><path d="M${f.X(0)} ${f.Y(40)}H${f.X(400)}V${f.Y(100)}" fill="none" stroke="var(--hot)" stroke-width="2"/>`; }, 'Two ways to the mean', true), go = () => { d(); const p = path().slice(200), e = Math.sqrt(mean(p.map(v => (v - 100) ** 2))); say.innerHTML = `In the second half, the estimate is wrong by <b>${fmt(e, 1)}</b> on average. ${a === 'k' ? 'With steps 1/k, the path is the exact mean of all rows so far.' : a > .2 ? 'Large steps: quickly there, but it never becomes quiet.' : a < .03 ? 'Small steps: quiet, but slow.' : ''}`; }; b.append(legend([['One row per step', 'var(--navy)'], ['All rows per step', 'var(--hot)'], ['Goal', 'var(--teal)']]), say); controls(b, seg('Step size', [['.02', '0.02'], ['.1', '0.1'], ['.4', '0.4'], ['k', '1/k']], '.1', v => { a = v === 'k' ? 'k' : +v; go(); })); go(); },
    ropes(b) { figure(b, 'Seven ropes', 'Drag the warehouse. The dashed lines are the ropes, the arrow is the force that is left.'); let p = [330, 900], hc = 12; const say = el('<p class="say" role="status"></p>'), C = () => CITY.map(c => c.n.startsWith('Ho') ? { ...c, w: hc } : c); let T; const d = plot(b, 420, w => { const s = 400 / 1300, ox = Math.max(4, (w - 640 * s - 120) / 2); T = { X: v => ox + 26 + v * s, Y: v => 412 - (v + 30) * s, x: v => (v - ox - 26) / s, y: v => (412 - v) / s - 30 }; const c = C(), g = pull(p, c), L = Math.hypot(...g), q = [p[0] - g[0] * 9, p[1] - g[1] * 9], a = Math.atan2(T.Y(q[1]) - T.Y(p[1]), T.X(q[0]) - T.X(p[0])), o = weis(GRAV, c, 400); return c.map(v => `<line x1="${T.X(p[0])}" y1="${T.Y(p[1])}" x2="${T.X(v.x)}" y2="${T.Y(v.y)}" stroke="var(--line)" stroke-width="${1 + v.w / 4}" stroke-dasharray="4 4"/>`).join('') + c.map(v => `<circle cx="${T.X(v.x)}" cy="${T.Y(v.y)}" r="${4 + v.w * .75}" fill="var(--navy)" opacity=".85"/><text x="${T.X(v.x) + (v.x < 100 && v.n !== 'Can Tho' && v.n !== 'Vinh' ? -9 - v.w * .75 : 9 + v.w * .75)}" y="${T.Y(v.y) + 4}" text-anchor="${v.x < 100 && v.n !== 'Can Tho' && v.n !== 'Vinh' ? 'end' : 'start'}" font-size="13">${v.n} ${v.w}</text>`).join('') + `<circle cx="${T.X(o[0])}" cy="${T.Y(o[1])}" r="7" fill="none" stroke="var(--teal)" stroke-width="3"/>` + (L > .6 ? `<line x1="${T.X(p[0])}" y1="${T.Y(p[1])}" x2="${T.X(q[0])}" y2="${T.Y(q[1])}" stroke="var(--hot)" stroke-width="3"/><path d="M${T.X(q[0])} ${T.Y(q[1])}L${T.X(q[0]) - 11 * Math.cos(a - .4)} ${T.Y(q[1]) - 11 * Math.sin(a - .4)}L${T.X(q[0]) - 11 * Math.cos(a + .4)} ${T.Y(q[1]) - 11 * Math.sin(a + .4)}Z" fill="var(--hot)"/>` : '') + `<rect x="${T.X(p[0]) - 9}" y="${T.Y(p[1]) - 9}" width="18" height="18" rx="4" fill="var(--hot)" style="cursor:grab"/>`; }, 'A warehouse between seven cities of Vietnam', true), go = () => { d(); const c = C(), o = weis(GRAV, c, 400), v = far(p, c), m = far(o, c); say.innerHTML = `<b>${fmt(v)}</b> km a week, ${v / m - 1 < .0005 ? '<b>the best point</b>.' : `<b>${pc(v / m - 1, 1)}</b> more than at the best point.`} ${(() => { const h = c.find(q => Math.hypot(q.x - p[0], q.y - p[1]) < .5), F = Math.hypot(...pull(p, h ? c.filter(q => q !== h) : c)); return h ? `The others pull with ${fmt(F, 1)}, ${h.n} holds with ${h.w}.` : `Force that is left: ${fmt(F, 1)}.`; })()}`; }; b.append(legend([['Cities and trucks', 'var(--navy)'], ['Warehouse', 'var(--hot)'], ['Best point', 'var(--teal)']]), say); const sg2 = seg('Place', [['g', 'Center of gravity'], ['c', 'Ho Chi Minh City'], ['b', 'Best point']], '', v => { p = v === 'g' ? ((c, W) => [sum(c.map(q => q.w * q.x)) / W, sum(c.map(q => q.w * q.y)) / W])(C(), sum(C().map(q => q.w))) : v === 'c' ? [174, 91] : weis(GRAV, C(), 400); go(); }), one = el('<button type="button">One step along the force</button>'); one.onclick = () => { p = weis(p, C(), 1); go(); }; controls(b, sg2, range('Trucks to Ho Chi Minh City', { min: 1, max: 24, value: hc }, v => { hc = v; go(); })); const row = el('<div class="row"></div>'); row.append(one); b.append(row); drag(b, (x, y) => { p = [Math.max(-40, Math.min(560, T.x(x))), Math.max(-20, Math.min(1290, T.y(y)))]; go(); }); go(); }
  } };
  /* 1x is written x, and y^1 is written y */
  const tidy = s => s.replace(/(?<![\d.])1(?=(\\,)?[xy])/g, '').replace(/\^\{1\}/g, '');
  Lessons.t14.drills.forEach(d => { const make = d.make; d.make = r => { const o = make(r); o.q = tidy(o.q); o.steps = o.steps.map(tidy); return o; }; });
}
