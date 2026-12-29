/* T13: systems of linear equations. The furniture factory and the trolley are invented. The economy of Chile is real (data/t13-input-output.js, source `chi`). */
{ const R = String.raw, { sum } = Stat, root = Math.sqrt,
  plain = (x, d = 0) => fmt(x, d).replace(/,/g, '').replace('−', '-'), pc = (x, d = 0) => fmt(x * 100, d) + '%', near0 = x => Math.abs(x) < 1e-9,
  dot = (a, b) => sum(a.map((x, i) => x * b[i])), vec = (M, x) => M.map(r => dot(r, x)), I = n => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => +(i === j))),
  num = v => typeof v === 'number' ? plain(v, near0(v - Math.round(v)) ? 0 : 2) : v, mat = A => `\\begin{pmatrix} ${A.map(r => r.map(num).join(' & ')).join(' \\\\ ')} \\end{pmatrix}`, col = a => mat(a.map(x => [x])),
  aug = (A, b) => `\\left(\\begin{array}{${'r'.repeat(A[0].length)}|r} ${A.map((r, i) => r.concat(b[i]).map(num).join(' & ')).join(' \\\\ ')} \\end{array}\\right)`,
  solve = (A, b) => { const n = A.length, M = A.map((r, i) => [...r, b[i]]); for (let k = 0; k < n; k++) { let p = k; for (let i = k; i < n; i++) if (Math.abs(M[i][k]) > Math.abs(M[p][k])) p = i; [M[k], M[p]] = [M[p], M[k]]; for (let i = 0; i < n; i++) if (i !== k) { const f = M[i][k] / M[k][k]; for (let j = k; j <= n; j++) M[i][j] -= f * M[k][j]; } } return M.map((r, i) => r[n] / r[i]); },
  inverse = A => { const c = I(A.length).map(e => solve(A, e)); return A.map((_, i) => c.map(q => q[i])); },
  /* Hours of the factory */
  PLAN = [[10, 20, 10], [20, 10, 10], [10, 10, 20]], HRS = [70, 80, 90],
  /* Trolley: amounts of the row item in one column item */
  IT = ['Trolley', 'Frame', 'Wheel set', 'Tray', 'Wheel', 'Tube, m', 'Bolt', 'Sheet'],
  BM = [[0, 0, 0, 0, 0, 0, 0, 0], [1, 0, 0, 0, 0, 0, 0, 0], [2, 0, 0, 0, 0, 0, 0, 0], [1, 0, 0, 0, 0, 0, 0, 0], [0, 0, 2, 0, 0, 0, 0, 0], [0, 3, .5, 0, 0, 0, 0, 0], [8, 4, 4, 6, 0, 0, 0, 0], [0, 0, 0, 1, 0, 0, 0, 0]],
  TOTAL = inverse(I(8).map((r, i) => r.map((v, j) => v - BM[i][j]))), DEM = [100, 0, 30, 0, 0, 0, 500, 0], ALL = vec(TOTAL, DEM),
  /* Chile */
  N = Chile.names, CA = Chile.Z.map(r => r.map((v, j) => v / Chile.x[j])), CL = inverse(I(12).map((r, i) => r.map((v, j) => v - CA[i][j]))), MULT = N.map((_, j) => sum(CL.map(r => r[j]))),
  rounds = (j, n) => { let v = N.map((_, i) => i === j ? 1000 : 0); const o = [v]; for (let k = 0; k < n; k++) o.push(v = vec(CA, v)); return o; }, CU = rounds(1, 8),
  cond = A => { const [[a, b], [c, d]] = A, s = a * a + b * b + c * c + d * d, D = Math.abs(a * d - b * c), q = root(Math.max(0, s * s - 4 * D * D)); return root((s + q) / (s - q)); },
  tab = (h, rows) => `<div class="scroll"><table><thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,
  NP = 'import numpy as np\n', BMPY = R`items = ["Trolley", "Frame", "Wheel set", "Tray", "Wheel", "Tube", "Bolt", "Sheet"]
B = np.zeros((8, 8))              # B[i, j]: pieces of item i that go directly into one item j
B[1, 0], B[2, 0], B[3, 0], B[6, 0] = 1, 2, 1, 8       # one trolley
B[5, 1], B[6, 1] = 3, 4                               # one frame
B[4, 2], B[5, 2], B[6, 2] = 2, 0.5, 4                 # one wheel set
B[7, 3], B[6, 3] = 1, 6                               # one tray
`;
Lessons.t13 = { code: 'T13', title: 'Systems of linear equations', cpim: null, lead: 'T12 went from the order to the parts. Now you go back: you see the totals and want to know what is behind them. You will learn the method that every solver uses, find out when an answer does not exist, and calculate what a whole country must produce so that one more ton of copper can leave the harbor.', strands: [],
  days: [['Two weeks, two unknowns', ['hours', 'lines', 'cases', 'drill1'], 60, 'You will find hidden hours from weekly totals, and see the three things that can happen when two lines meet.'],
    ['Clear one unknown after the other', ['steps', 'why', 'zero', 'drill2'], 65, 'You will learn the method behind every solver, and prove that it never changes the answer.'],
    ['No answer, or too many', ['same', 'free', 'learn', 'drill3'], 65, 'You will prove that a system has no solution, one, or infinitely many, and see what this means for your data.'],
    ['Run the machine backwards', ['undo', 'small', 'never', 'drill4'], 60, 'You will derive the inverse of a matrix, and learn why a good program almost never calculates it.'],
    ['Parts inside parts', ['tree', 'levels', 'inside', 'drill5'], 70, 'You will put a product with several levels into one equation, and solve it for every order at once.'],
    ['When everybody needs everybody', ['circle', 'rounds', 'chile', 'drill6'], 70, 'You will use real numbers of a whole country to find out who works for whom.'],
    ['A small error, a wrong decision', ['shaky', 'measure', 'report', 'drill7'], 60, 'You will see an exact calculation give a useless answer, and plan measurements that do not have this problem.']],
  sections: [
  /* ================= Part 1 ================= */
  { id: 'hours', lens: 'sc', title: 'Nobody knows how long a desk takes', html: R`
<p>The furniture factory from T12 wants to calculate its prices. How many hours of work are in a desk? The foreman shrugs, because nobody has ever measured it, and to stand beside the workers with a stopwatch would take weeks. But there are weekly reports:</p>
${tab(['', 'Desks', 'Shelves', 'Hours of work'], [['Week 1', 20, 10, 50], ['Week 2', 10, 20, 40]])}
<p>The hours per desk are in there, but they are mixed with the hours per shelf. Can we separate them? Call the hours per desk $x$ and the hours per shelf $y$. Each week gives one sentence about them:</p>
$$\begin{aligned} 20x + 10y &= 50 \\ 10x + 20y &= 40 \end{aligned}$$
<p>This is a [[system of linear equations::Several equations that must all be true at the same time, for the same unknowns]]. "Linear" means that the unknowns appear only with numbers in front of them: no squares, no products like $xy$. In the language of T12 it is one short line:</p>
$$${mat([[20, 10], [10, 20]])} ${mat([['x'], ['y']])} = ${col([50, 40])} \qquad\text{or}\qquad A\,x = b$$
<p>In T12 you knew $A$ and $x$, and calculated $b$. That is easy: multiply and add. Now you know $A$ and $b$, and look for $x$. It is the same table, read in the other direction. This is much harder, and it is the more frequent question. You nearly always see the result and look for the reason.</p>
<p>So we need a method to read the table backwards. And, as you will see, we need just as much to know when it cannot be read backwards at all.</p>
<div data-ask="0"></div>` },
  { id: 'lines', lens: 'math', title: 'Where two lines meet', html: R`
<p>Begin with a picture, because with two unknowns you can still draw one. Take only the first week. Which pairs of hours are possible? It could be $x = 2.5$ and $y = 0$, or $x = 0$ and $y = 5$, or $x = 2$ and $y = 1$. One report alone does not give an answer, but a whole line of answers. The second week has its own line. Both reports are true, so the answer must lie on <b>both</b> lines, at the point where they cross.</p>
<div data-fig="cross"></div>
<p>To find it without a picture, get rid of one unknown. In the first week, twice as many desks were made as in the second one. So take half of the first line away from the second, and the desks disappear:</p>
$$10x + 20y - \tfrac{1}{2}(20x + 10y) = 40 - \tfrac{1}{2} \cdot 50 \quad\Rightarrow\quad 15y = 15 \quad\Rightarrow\quad y = 1$$
<p>So $y = 1$. Put it into the first line, $20x + 10 = 50$, and you get $x = 2$. A desk takes 2 hours and a shelf 1. Check it with the second week: $10 \cdot 2 + 20 \cdot 1 = 40$. Always do this check. It costs five seconds, and a system of equations is one of the few things in life where you can be <b>sure</b> that your answer is right.</p>
<p>What exactly are you sure of? You are sure that the hours fit the equations. But we have assumed something here, namely that every desk takes the same time, and that nobody was sick. Part 7 returns to this.</p>
<div data-ask="1"></div>` },
  { id: 'cases', lens: 'math', title: 'Two lines that do not cross', html: R`
<p>Did we have luck with these two weeks? Two lines in a plane can do three things, and only one of them is pleasant. Use the three buttons in the figure above. For each case, do not look at the lines only. Ask what has happened in the factory.</p>
${tab(['Week 1', 'Week 2', 'The lines', 'What you know'], [['20 desks, 10 shelves: 50 h', '10 desks, 20 shelves: 40 h', 'cross once', 'One answer: 2 h and 1 h'], ['20 desks, 10 shelves: 50 h', '40 desks, 20 shelves: 100 h', 'lie on top of each other', 'Endless many answers. The second week has told you nothing new'], ['20 desks, 10 shelves: 50 h', '40 desks, 20 shelves: 110 h', 'are parallel', 'No answer. Twice the work took more than twice the time, so something else happened']])}
<p>In the second and the third case, the factory made both products in the same proportion, two desks for each shelf. Then the reports can never separate the two products, whatever the hours are. Think of two people who always go to the shop together. From the bills, you will never learn what one of them eats. It is not a problem of the calculation. The information is simply not there.</p>
<p>So a system has <b>no solution, one, or infinitely many</b>. Exactly two solutions are impossible: if two different points lie on both lines, then the lines are the same. In Part 3 you will prove this for any number of unknowns.</p>
<div data-ask="2"></div>` },
  { id: 'drill1', lens: 'math', title: 'Practice: two unknowns', html: R`<div data-drills="0-4"></div>` },
  /* ================= Part 2 ================= */
  { id: 'steps', lens: 'math', title: 'A method that always works', html: R`
<p>You can find a crossing point by eye for two unknowns. For three you would need a room full of planes, and for a thousand nobody has a picture. We need steps that a machine can repeat without understanding them. What did we do with two unknowns? We took a part of one row away from another one, and an unknown disappeared. Make a method out of this.</p>
<p>Add the cabinets, so there are three weeks and three products:</p>
${tab(['', 'Desks', 'Shelves', 'Cabinets', 'Hours'], PLAN.map((r, i) => [`Week ${i + 1}`, ...r, HRS[i]]))}
<p>Write only the numbers, with a line before the totals, and divide every row by 10:</p>
$$${aug([[1, 2, 1], [2, 1, 1], [1, 1, 2]], [7, 8, 9])}$$
<p>The plan: make the numbers below the diagonal disappear. Then the last row contains only one unknown, the row above it two, and so on. Go step by step, and say before each step what must be taken away:</p>
<div data-fig="gauss"></div>
<p>At the end the last row says $\frac{4}{3}z = 4$, so $z = 3$. The row above says $-3y - 3 = -6$, so $y = 1$. The first one says $x + 2 + 3 = 7$, so $x = 2$. A cabinet therefore takes 3 hours. This way back from the bottom to the top is called [[back substitution::Solve a triangular system from the last row to the first. Each row gives one new unknown]].</p>
<p>The whole method is called [[Gaussian elimination::Subtract multiples of rows until everything below the diagonal is zero, then solve from the bottom]]. {{hef}} The number on the diagonal that does the cleaning is the [[pivot::The number in a row with which you clear the column below it. It must not be 0]].</p>
<div data-ask="3"></div>` },
  { id: 'why', lens: 'math', title: 'Why may we do this?', html: R`
<p>We have changed the equations three times. The last system looks quite different from the first one. How do we know that its answer is the answer of the first one? We have used only steps of these three kinds:</p>
<ol><li>Swap two rows.</li><li>Multiply a row by a number that is not 0.</li><li>Add a multiple of one row to another row.</li></ol>
<p><b>Claim.</b> None of them changes the set of solutions.</p>
<p>Before you read the proof, ask what could go wrong. A solution could get lost, or a wrong one could appear. So the proof needs two halves.</p>
<p><b>Proof.</b> Let $x$ solve the old system, so all old equations are true for $x$. If you swap true sentences, they stay true. If you multiply both sides of a true equation, it stays true. If you add two true equations, you get a true one. So $x$ also solves the new system, and no solution gets <b>lost</b>. But could a new, wrong one appear? Every step can be undone by a step of the same kind: swap again, divide by the same number, or subtract the same multiple. So you can go back from the new system to the old one with the same argument. Every solution of the new system solves the old one, and none is <b>invented</b>. $\blacksquare$ {{hef}}</p>
<p>Look at the second step again, where you multiply by "a number that is not 0". Why is this condition there? If you multiply a row by 0, it says $0 = 0$. This is true, but you cannot go back, because the information is gone. So a step is allowed exactly if it can be undone. You will meet this thought again when we ask which matrices have an inverse.</p>
<div data-ask="4"></div>` },
  { id: 'zero', lens: 'tech', title: 'When the pivot is zero, and what it costs', html: R`
<p>The method clears a column with the pivot. What if the pivot is 0? Then you cannot clear anything with it. Look for a row below that has another number there, and swap. If there is none, the column stays, and you are in one of the special cases of Part 3.</p>
<p>A computer does more: it swaps even if the pivot is only <b>small</b>, and takes the largest number of the column. Remember T1: a computer stores 16 digits. If you divide by $10^{-12}$, all rounding errors become enormous. This is called pivoting, and every good program does it.</p>
<p>And how much work is it? This decides whether the method is of any use for a real factory. To clear the first column, you change $n - 1$ rows with about $n$ numbers each, so about $n^2$ multiplications. For the next column a little less. Together (this is the sum of squares, the area under $x^2$ from T9):</p>
$$n^2 + (n-1)^2 + \dots + 1 \approx \int_0^n x^2\,dx = \boxed{\frac{n^3}{3}}$$
${tab(['Unknowns', 'Multiplications', 'With one billion per second'], [['10', '330', 'at once'], ['1,000', '330 million', '0.3 seconds'], ['10,000', '330 billion', '6 minutes'], ['100,000', '330 trillion', '4 days']])}
<p>Read the table from line to line. Ten times more unknowns, a thousand times more work. This is why the optimization programs of stage 4 use every trick to avoid work with zeros (T12). The back substitution, by the way, is nearly free: about $\frac{n^2}{2}$.</p>
<div data-ask="5"></div>
<div data-run="0"></div>` },
  { id: 'drill2', lens: 'math', title: 'Practice: elimination', html: R`<div data-drills="5-9"></div>` },
  /* ================= Part 3 ================= */
  { id: 'same', lens: 'sc', title: 'The invoice that proves nothing', html: R`
<p>You have a method that always ends. But Part 1 warned you: it does not always end with one answer. With two lines, you could see the danger. With more unknowns, you cannot. So look at a case in which everything seems to be fine.</p>
<p>A carrier charges for pallets, for kilometers and for stops. You do not know his three prices, but you have four old invoices. Four equations for three unknowns, that should be more than enough.</p>
${tab(['Trip', 'Pallets', 'Kilometers', 'Stops', 'Price'], [['1', 10, 100, 1, 520], ['2', 20, 100, 1, 620], ['3', 10, 200, 2, 940], ['4', 20, 200, 2, '1,040']])}
<p>Eliminate. Row 2 minus row 1 gives $10p = 100$, so a pallet costs 10. Row 3 minus row 1 gives $100k + s = 420$. Row 4 minus row 1 minus the pallets gives $100k + s = 420$ again. After this, there is a row with only zeros:</p>
$$${aug([[1, 0, 0], [0, 100, 1], [0, 0, 0], [0, 0, 0]], [10, 420, 0, 0])}$$
<p>There are only <b>two</b> pivots. This number is called the [[rank::The number of pivots after elimination. It counts how many rows really tell something new]] of the matrix. You have four invoices, but only two pieces of information. Why? Look at the columns, and not at the rows: on each trip there was exactly one stop per 100 km. Whatever the carrier charges for a stop, he could charge it for the kilometers as well, and you would never see the difference.</p>
<p>You might want to ask for more invoices. But more of the same kind do not help, because even a million rows can have the rank 2. What helps is <b>one</b> trip that is different, for example 100 km with 3 stops.</p>
<div data-ask="6"></div>` },
  { id: 'free', lens: 'math', title: 'None, one, or infinitely many', html: R`
<p>What does a system look like that has too many answers? Is it chaos, or is there an order in it?</p>
<p>In the example you may choose $s$ freely, for example $s = 20$, and get $k = 4$, or $s = 120$ and $k = 3$. An unknown without its own pivot is called a [[free variable::An unknown without a pivot. You may choose its value, and the others follow]]. So there are many solutions. To see how they are connected, take two of them, $x$ and $x'$, of the same system $Ax = b$, and look at their difference:</p>
$$A(x - x') = Ax - Ax' = b - b = 0$$
<p>The totals have disappeared. The difference solves the system with zeros on the right, the [[homogeneous system::The same left side with zeros on the right. Its solutions are the changes that nobody can see in the totals]]. The other direction works too. If $Av = 0$, then $x + v$ is a solution, because $A(x + v) = b + 0$. Together:</p>
$$\boxed{\;\text{all solutions} = \text{one solution} + \text{all } v \text{ with } Av = 0\;}$$
<p>Now the claim of Part 1 needs only one line. If there is a second solution, there is a $v \ne 0$ with $Av = 0$. Then $2v$, $3v$ and $0.17v$ are also mapped to 0, so with two solutions there are at once infinitely many. $\blacksquare$ {{hef}}</p>
<p>For the carrier, $v = (0, 1, -100)$: one more per kilometer, 100 less per stop. Think of $v$ as an <b>invisible change</b>. It changes the prices, and no invoice notices it. In the picture of T12, the matrix has pressed the plane onto a line, and $v$ is the direction in which it was pressed. Stop here for a moment. The question "what can my data not see?" sounds like philosophy. It has an exact answer, and you can calculate it before you collect one more row.</p>
<div data-ask="7"></div>` },
  { id: 'learn', lens: 'data', title: 'What a row "0 = 5" tells you', html: R`
<p>Too many answers mean that the data say too little. What does it mean if there is <b>no</b> answer? Suppose that a trip 5 is added, with 20 pallets, 200 km, 2 stops and a price of 1,070. Trip 4 was the same and cost 1,040. The elimination ends with a row</p>
$$(0 \;\; 0 \;\; 0 \mid 30)$$
<p>This row says "zero equals 30", and no prices in the world can do this. So there is no solution. In a school book this is the end, but in a company it is the <b>beginning</b>, because the model is too simple. Perhaps there is a waiting time, a fuel surcharge or a typing error. The contradiction shows you exactly where to look, and how large the thing is that you have forgotten: 30.</p>
<p>With real data, you nearly always have more rows than unknowns, and every row has a small error. Then there is practically never an exact solution. Nobody is surprised if 50 weekly reports do not fit perfectly to three hours. What you want then are the hours that fit <b>best</b>. You already have the tool to say what "best" means: make the vector of errors $b - Ax$ as short as possible (T12). This is regression, and K1 will solve it, with a system of equations. Notice the change of the question. We do not ask any more "which $x$ is right?" but "which $x$ is least wrong?"</p>
<p>So each of the three cases of Part 1 is a message about your data:</p>
${tab(['After elimination', 'Solutions', 'What it says about your data'], [['A row $0 = c$ with $c \\ne 0$', 'None', 'The model does not explain the data. Look at this row'], ['As many pivots as unknowns', 'Exactly one', 'The data are enough'], ['Fewer pivots than unknowns', 'Infinitely many', 'The data cannot separate some causes. Collect different cases, not more of the same']])}
<div data-ask="8"></div>
<div data-run="1"></div>
<div data-essay="0"></div>` },
  { id: 'drill3', lens: 'math', title: 'Practice: rank and free variables', html: R`<div data-drills="10-14"></div>` },
  /* ================= Part 4 ================= */
  { id: 'undo', lens: 'math', title: 'A matrix that undoes a matrix', html: R`
<p>Every week the factory gets new totals, with the same table $A$. Must you eliminate again each time? For one number you would not. The equation $5x = 20$ has the solution $x = \frac{1}{5} \cdot 20$, and the number $\frac{1}{5}$ undoes the multiplication by 5, for every right side. Is there also a matrix that undoes $A$? We look for $A^{-1}$ with</p>
$$A^{-1}A = I$$
<p>If we have it, then $Ax = b$ is solved at once, for every $b$, because $x = A^{-1}Ax = A^{-1}b$. It is called the [[inverse matrix::The matrix that undoes another one: together they give the identity]].</p>
<p>When does it exist? You can answer this without any calculation, if you remember the last part. $A$ must not lose any information. If there is an invisible change $v \ne 0$ with $Av = 0$, then $v$ and 0 land at the same place, and no machine can send them back to different places. So we need: a square matrix with a pivot in every column. Then every $b$ has exactly one $x$, and the inverse exists. {{vml}} A matrix without an inverse is called [[singular::A square matrix without an inverse. It maps some vectors that are not zero to zero]]. It is the flat house from T12. And it is the thought from the proof in Part 2: only what has lost nothing can be undone.</p>
<p>One rule is worth knowing. How do you undo "first $A$, then $B$"? You take off the shoes first and then the socks, so the order turns around:</p>
$$(BA)^{-1} = A^{-1}B^{-1} \qquad\text{because}\qquad A^{-1}\underbrace{B^{-1}B}_{I}A = A^{-1}A = I$$
<div data-ask="9"></div>` },
  { id: 'small', lens: 'math', title: 'A formula for 2 × 2', html: R`
<p>How do you find it? For two unknowns we can write the inverse down once and for all. Solve the general system with letters, $ax + by = u$ and $cx + dy = v$. Multiply the first equation by $d$ and the second by $b$, and subtract. Then $y$ disappears:</p>
$$(ad - bc)\,x = du - bv \qquad\text{and in the same way}\qquad (ad - bc)\,y = av - cu$$
<p>Write both as a matrix times $(u, v)$:</p>
$$\boxed{\;\begin{pmatrix} a & b \\ c & d \end{pmatrix}^{-1} = \frac{1}{ad - bc}\begin{pmatrix} d & -b \\ -c & a \end{pmatrix}\;}$$
<p>In words: swap the diagonal, change the signs of the others, and divide by $ad - bc$. This number is called the [[determinant::For a 2 by 2 matrix: ad minus bc. The factor by which areas grow. If it is 0, there is no inverse]]. You have seen it before, because it was the factor of the area under the house in T12. If it is 0, the house is flat, the lines are parallel, and you would have to divide by 0. These are three pictures of one number.</p>
<p>For the hours of desks and shelves, $ad - bc = 400 - 100 = 300$:</p>
$$\frac{1}{300}${mat([[20, -10], [-10, 20]])}${col([50, 40])} = \frac{1}{300}${col([600, 300])} = ${col([2, 1])}$$
<p>Now look at the minus signs. Every element of $A$ was positive, because more furniture needs more hours. But the inverse has negative numbers. "One more hour in week 2 means that a desk takes $\frac{1}{30}$ hour <b>less</b>." This sounds absurd, so think it through as a detective. If week 2 (many shelves) took longer, the shelves must be the slow ones, and then the desks of week 1 must have been faster. The minus sign is this conclusion.</p>
<div data-ask="10"></div>` },
  { id: 'never', lens: 'tech', title: 'Good programs do not calculate it', html: R`
<p>On paper, $x = A^{-1}b$ looks perfect, but good programs do not use it. In a program, write</p>
<pre><code>x = np.linalg.solve(A, b)      # yes
x = np.linalg.inv(A) @ b       # no</code></pre>
<p>Both give the same answer. But the inverse is the solution for $n$ right sides at once: one for each column of $I$. It costs about three times as much work, and it is less exact. {{vml,nps}} You would calculate the answer to 1,000 questions to answer one.</p>
<p>"But I have a new $b$ every day!" Then keep the <b>elimination</b>. The expensive part, $\frac{n^3}{3}$, depends only on $A$. Programs store its steps in two triangular matrices, $L$ and $U$. Each new $b$ then costs only $n^2$, exactly as much as a multiplication by the inverse. This is called an LU factorization.</p>
<p>So when do you need the inverse itself? When you want to <b>read</b> it. Each of its columns answers a question: "What happens to all unknowns if the first total rises by one?" In the next two parts we will read an inverse, and it will tell us more than any solution.</p>
<div data-ask="11"></div>` },
  { id: 'drill4', lens: 'math', title: 'Practice: the inverse', html: R`<div data-drills="15-19"></div>` },
  /* ================= Part 5 ================= */
  { id: 'tree', lens: 'sc', title: 'A bolt is everywhere', html: R`
<p>So far the unknowns were hours and prices. Now we use the same mathematics for the question that starts every working day in a factory: how many of each part? You may think that T12 has solved this with $b = Ax$. There, a product was made directly from parts. In reality, parts have parts. A factory makes trolleys for warehouses. Choose the bolt in the figure and count along all branches before you read on.</p>
<div data-fig="bom"></div>
<p>How many bolts are in one trolley? You must walk down every branch: 8 directly, 4 in the frame, 4 in each of two wheel sets, 6 in the tray. $8 + 4 + 8 + 6 = 26$. With eight items you can do it by hand. Now imagine a washing machine with 1,500 items on seven levels, and a bolt that appears in 200 places.</p>
<p>And there are more questions at the same time. The customers do not only buy trolleys. A repair shop orders 30 single wheel sets, and 500 loose bolts are sold as spare parts. How many bolts do we need in total? For this we need a better idea than walking.</p>
<div data-ask="12"></div>` },
  { id: 'levels', lens: 'math', title: 'One equation for all items', html: R`
<p>Here is the idea: stop walking, and ask each item only about its <b>neighbors</b>. Treat all eight items alike: trolley, frame, wheel, bolt. For each item, let $x_i$ be the total amount that we must make or buy, and $d_i$ the amount that customers want directly. Let $B_{ij}$ be the pieces of item $i$ that go <b>directly</b> into one item $j$. Where can a bolt go? Only to two places:</p>
$$\text{total} = \text{sold to customers} + \text{used inside other items}$$
$$x_i = d_i + \sum_j B_{ij}\,x_j \qquad\text{for all items at once:}\qquad x = d + Bx$$
<p>The unknown $x$ stands on both sides. It looks like a mistake, and it is right: to know how many bolts you need, you must know how many wheel sets, and to know this, how many trolleys. Bring it to one side:</p>
$$x - Bx = d \quad\Rightarrow\quad (I - B)\,x = d \quad\Rightarrow\quad \boxed{\;x = (I - B)^{-1} d\;}$$
<p>A system with 8 unknowns. Vazsonyi wrote it down in the first volume of <i>Management Science</i>, and one year later he added the time. {{vz1,vz2}}</p>
<p>For $d$ = 100 trolleys, 30 wheel sets and 500 bolts:</p>
${tab(['Item', ...IT.map(x => x.replace(', m', ' (m)'))], [['Sold directly', ...DEM.map(v => fmt(v))], ['Needed in total', ...ALL.map(v => `<b>${fmt(v)}</b>`)]])}
<p>There is even no elimination to do. If you sort the items so that every part stands below everything that it goes into, $B$ has numbers only below the diagonal. Then you solve from the top: first the trolleys, then frames, wheel sets and trays, then the rest. This is exactly how an MRP program works, level by level, and the "low-level code" in SAP is nothing else than this sorting. S12 will add stock and time.</p>
<div data-ask="13"></div>
<div data-run="2"></div>` },
  { id: 'inside', lens: 'math', title: 'What the inverse knows', html: R`
<p>We have a formula with an inverse. Now we do what the last part promised, and read it. Why does it exist, and what is in it? Start with the orders and go down the levels. Customers want $d$, and for this we need the parts $Bd$. These parts need parts themselves, $B(Bd) = B^2 d$, and so on. (You saw such steps in T12, when products became parts and parts became material.) Add up all levels:</p>
$$x = d + Bd + B^2d + B^3d + \dots$$
<p>A trolley has three levels below it at most. A part of a part of a part of a part does not exist, so $B^4 = 0$ (here even $B^3 = 0$), and the sum ends. And this sum is really the inverse. Multiply out, and nearly everything cancels:</p>
$$(I - B)(I + B + B^2 + B^3) = I - B^4 = I \qquad\blacksquare$$
<p>So for every bill of materials without a circle, the inverse exists, and all its entries are 0 or positive. Column $j$ is the answer to $d$ = "one piece of item $j$":</p>
${tab(['In one', 'Trolley', 'Wheel set'], IT.map((n, i) => [n, num(TOTAL[i][0]), num(TOTAL[i][2])]))}
<p>The first column is the complete shopping list for one trolley: 26 bolts, as we have counted. It is often called the exploded bill of materials. And a <b>row</b> tells you the opposite: in which items, and how often, is a bolt hidden? If the bolt supplier has a problem, the row "bolt" is the list of all products that will stop. One matrix, and it answers both the buyer and the person who fears the next strike.</p>
<div data-ask="14"></div>` },
  { id: 'drill5', lens: 'math', title: 'Practice: parts with levels', html: R`<div data-drills="20-24"></div>` },
  /* ================= Part 6 ================= */
  { id: 'circle', lens: 'sc', title: 'The power station needs power', html: R`
<p>The proof used one fact: at some level the parts end. Is there a world in which they never end? In a trolley, a bolt never contains a trolley. But in an economy there are circles. The mine needs electricity, and the power station needs coal from the mine. The farm needs fertilizer, and the chemical factory needs people who eat bread.</p>
<p>Wassily Leontief asked in the 1930s: how much must every industry produce so that, after all of them have used each other's goods, enough is left for the people? He got the Nobel Prize for his work on it. Ask the question of the bolts again. Where can the goods of an industry go? To the people, or into other industries. So the equation is the one that you already know:</p>
$$x = d + A x \qquad\Rightarrow\qquad x = (I - A)^{-1} d$$
<p>$A_{ij}$ is now an amount of money: how much industry $j$ buys from industry $i$ for each peso of its own production. $d$ is the final demand: households, government, investment, exports. Here are real numbers from the central bank of Chile, for 2013. {{chi}} Four of the twelve industries, purchases in pesos for every 100 pesos of production:</p>
${tab(['100 pesos of ...', ...[1, 2, 3, 4].map(j => N[j])], [1, 2, 3, 4, 9].map(i => ['buy from ' + N[i].toLowerCase(), ...[1, 2, 3, 4].map(j => fmt(CA[i][j] * 100, 1))]))}
<p>Look at the diagonal. The energy sector spends ${fmt(CA[3][3] * 100)} of 100 pesos on itself: power stations, networks and gas suppliers sell to each other. The table has numbers above and below the diagonal. No sorting can put everything in order. So we cannot begin at the top any more, because there is no top.</p>
<div data-ask="15"></div>` },
  { id: 'rounds', lens: 'math', title: 'Will it ever stop?', html: R`
<p>Then does the inverse exist at all? Follow the money and see. Chile sells copper to the world. Suppose that foreign customers buy copper for 1,000 more (billion pesos), so the mines must produce 1,000 more. For this they buy goods for ${fmt(sum(CU[1]))}, such as electricity, machines and services. Those suppliers buy goods for ${fmt(sum(CU[2]))}, and so on:</p>
$$1{,}000 + ${CU.slice(1, 6).map(v => fmt(sum(v))).join(' + ')} + \dots$$
<p>The rounds never end, but they become smaller quickly. When does such a sum stay finite? In S6 you calculated $1 + r + r^2 + \dots = \frac{1}{1 - r}$ for the weights of old weeks, with a number $r$ below 1. For matrices it is the same:</p>
$$(I - A)(I + A + \dots + A^k) = I - A^{k+1}$$
<p>If $A^{k+1}$ goes to 0, then $I + A + A^2 + \dots = (I - A)^{-1}$. And it goes to 0 here for a simple reason. Every industry spends <b>less</b> than its whole income on goods of others, because it also pays wages and profits. The largest share in the table is ${fmt(Math.max(...N.map((_, j) => sum(CA.map(r => r[j])))) * 100)}%. So in each round, at most about half of the money is passed on. After ten rounds, about one thousandth is left at most. $\blacksquare$</p>
<p>This is a beautiful moment. The bolts ended because a trolley has only three levels. The pesos end because everybody keeps a part. And the same small formula describes the bolts in a trolley, the weights of a forecast and the economy of a country.</p>
<div data-ask="16"></div>` },
  { id: 'chile', lens: 'data', title: 'Who works for the copper?', html: R`
<p>Now read this inverse, too. Choose an industry whose customers buy 1,000 more, and follow the rounds. Begin with mining, and guess which industry will be in the second place at the end.</p>
<div data-fig="chile"></div>
<p><b>The total is larger than the order.</b> 1,000 more copper needs ${fmt(MULT[1] * 1000)} of production in the whole country. For 1,000 of farm products it is ${fmt(MULT[0] * 1000)}, for real estate only ${fmt(MULT[8] * 1000)}. This number is called the [[output multiplier::How much production in the whole economy is needed for one more unit of final demand. The sum of a column of the inverse]].</p>
<p><b>There are hidden suppliers.</b> A manufacturer spends ${fmt(CA[3][2] * 1000)} of 1,000 directly on energy. But his suppliers need energy as well, and their suppliers. In total it is ${fmt(CL[3][2] * 1000)}, more than twice as much. When energy becomes expensive, he looks at his own bill and says "only 3%". Half of the increase will arrive later, inside other prices.</p>
<p><b>And shocks travel the same ways.</b> Carvalho and colleagues followed the earthquake of 2011 in Japan through the network of companies. The damage reached suppliers and customers, also the indirect ones, far away from the region. They estimate that the growth of the whole country in the next year was 0.47 percentage points lower. {{car}}</p>
<p>Be careful with the word "needs". The model assumes fixed recipes: twice the copper, twice the electricity, no substitutes, no limits of capacity, no new prices. For a small change over one year this is often good enough. For a large change over ten years it is not. A multiplier makes every project look large. Ask what the people would have produced otherwise.</p>
<div data-ask="17"></div>
<div data-run="3"></div>
<div data-essay="1"></div>` },
  { id: 'drill6', lens: 'math', title: 'Practice: circles', html: R`<div data-drills="25-28"></div>` },
  /* ================= Part 7 ================= */
  { id: 'shaky', lens: 'data', title: 'One hour too many', html: R`
<p>Everything in this lesson so far had an exact answer. This is dangerous, because an exact answer looks like a true one. In Part 1 we were sure that the hours fit to the equations. Do the equations fit to the factory?</p>
<p>Another factory has two reports:</p>
${tab(['', 'Desks', 'Shelves', 'Hours'], [['Week 1', 100, 50, 250], ['Week 2', 102, 50, 254]])}
<p>The determinant is $100 \cdot 50 - 50 \cdot 102 = -100$, so there is exactly one answer, 2 hours and 1 hour. Everything seems fine. But nobody measures hours exactly. Suppose that somebody forgot one hour in week 2, and the truth was 255. That is a difference of 0.4%. How much will the answer change? Solve again:</p>
$$x = 2.5 \qquad y = 0$$
<p>A shelf takes no time at all! With 253 hours it would be 1.5 and 2. An error of 0.4% in the report has changed the answer by 100%. The computer calculates with 16 digits and shows you 2.5000000000. All of them are exact, and all of them are worthless.</p>
<div data-fig="shaky"></div>
<p>In the picture you see why. The two weeks are nearly the same mixture, so the two lines are nearly parallel. If you push one of them a little, the crossing point runs away. Rank only asks "parallel or not?", so it says that all is well. Such a system is called [[ill-conditioned::A system in which a small error in the data makes a large error in the solution]].</p>
<div data-ask="18"></div>` },
  { id: 'measure', lens: 'math', title: 'How bad can it get?', html: R`
<p>"Nearly parallel" is a feeling. Can we calculate this danger? Let the data be wrong by $\Delta b$, and the solution then by $\Delta x$. From $A\,\Delta x = \Delta b$ follows $\Delta x = A^{-1}\Delta b$. Let $\lVert A \rVert$ be the largest factor by which a matrix can stretch a vector. Then the error can grow by $\lVert A^{-1} \rVert$ at most. But an error of one hour is small in a report of 250 hours and large in one of 3, so we need the size of $b$, too:</p>
$$\lVert \Delta x \rVert \le \lVert A^{-1} \rVert \cdot \lVert \Delta b \rVert \qquad\text{and}\qquad \lVert b \rVert = \lVert Ax \rVert \le \lVert A \rVert \cdot \lVert x \rVert$$
<p>Multiply both, and divide by $\lVert b \rVert \lVert x \rVert$:</p>
$$\boxed{\;\frac{\lVert \Delta x \rVert}{\lVert x \rVert} \;\le\; \underbrace{\lVert A \rVert \cdot \lVert A^{-1} \rVert}_{\text{condition number}} \cdot \frac{\lVert \Delta b \rVert}{\lVert b \rVert}\;} \qquad\blacksquare$$
<p>The [[condition number::The largest factor by which relative errors can grow when you solve a system. 1 is perfect, thousands are dangerous]] tells you by how much a relative error can grow. {{npc}} For the good factory of Part 1 it is ${fmt(cond([[20, 10], [10, 20]]))}: an error of 1% in the hours makes at most 3% in the answer. For the bad one it is ${fmt(cond([[100, 50], [102, 50]]))}. A rule of thumb: with a condition number of $10^k$ you lose about $k$ digits. If your data have two good digits, 254 leaves you with nothing.</p>
<p>In numpy it is one word: <code>np.linalg.cond(A)</code>. Get into the habit of looking at it whenever somebody asks a matrix for causes.</p>
<div data-ask="19"></div>
<div data-run="4"></div>` },
  { id: 'report', lens: 'sc', title: 'Choose your weeks', html: R`
<p>What do you do with the bad factory? More digits do not help, a better solver does not help, and repeating the same week does not help either. The mistake is not in the calculation, so no calculation can repair it. The solution is on the other side: <b>get other data</b>.</p>
${tab(['Two weeks', 'Condition number', 'One hour of error changes a desk by'], [[[100, 50], [102, 50]], [[100, 50], [80, 60]], [[100, 50], [50, 100]], [[100, 0], [0, 100]]].map(A => { const d = A[0][0] * A[1][1] - A[0][1] * A[1][0]; return [`${A[0][0]} desks, ${A[0][1]} shelves and ${A[1][0]} desks, ${A[1][1]} shelves`, fmt(cond(A)), fmt(Math.abs(A[0][1] / d) || 1 / 100, 2) + ' h']; }))}
<p>(The last column: the error is in week 2, except in the last line, where it is in week 1.) Go down the table and look at the mixtures. A single week with many shelves is worth more than a year of normal weeks. If you may choose what to measure, choose cases that are <b>as different as possible</b>. This is the first rule of designing experiments, and you have found it with two lines and a determinant.</p>
<p>You now know more about systems of equations than how to solve them. You know what they can hide. So before you solve one with real data, ask four questions:</p>
<ol><li>Are there as many <b>different</b> cases as unknowns? (rank)</li><li>Do small errors stay small? (condition number)</li><li>Does the answer make sense? Negative hours, a shelf without work: the numbers are telling you something.</li><li>Is there something that no equation contains: a sick worker, a new machine, a holiday?</li></ol>
<p>If the first two fail, say so. "Our data cannot answer this question. With two test weeks they can." This is a better result than 2.5000000000.</p>
<div data-essay="2"></div>` },
  { id: 'drill7', lens: 'math', title: 'Practice: errors and decisions', html: R`<div data-drills="29-32"></div>` }],
  mine: [[R`Explain it`, R`Explain to a foreman why fifty weekly reports can be worthless for finding the hours of a desk, and why one unusual week helps more. Use desks and shelves and no word of mathematics.`], [R`Use it`, R`Find two things that you always buy or do together, so that you know only their sum. Which one different case would separate them? Plan it.`], [R`Doubt it`, R`A consultant shows cost prices with four decimals, calculated from last year's reports. Which two numbers do you ask for, and what do you look for in the table itself?`]],
  asks: [
    { q: 'You know the bill of materials $A$ and the parts $b$ that were taken from the shelf yesterday. What is $x$ in $Ax = b$?', opts: [['The number of products that were made yesterday', 'You read the table backwards: from the parts to the products.'], ['The number of parts per product', 'This is $A$, and you know it.'], ['The parts that are left', 'This would need the old stock.']] },
    { q: 'A box of type A and a box of type B weigh 30 kg together. Two boxes A and one box B weigh 42 kg. How heavy is a box B?', num: 18, tol: .01, hint: 'Subtract the first sentence from the second.', why: '$A = 42 - 30 = 12$, so $B = 18$. Check: $24 + 18 = 42$.' },
    { q: 'Every week the factory makes three desks for each shelf. You have 52 weekly reports. Can you find the hours per desk and per shelf?', opts: [['No. All reports give the same line, or lines that contradict each other', 'You need a week with another mixture.'], ['Yes, 52 equations are more than enough for 2 unknowns', 'They all say the same thing.'], ['Yes, but only with a computer', 'A computer cannot find information that is not there.']] },
    { q: 'After the elimination the rows say $x + y + z = 10$, $2y + z = 8$ and $4z = 8$. What is $x$?', num: 5, tol: .01, hint: 'Start with the last row.', why: '$z = 2$, $y = 3$, $x = 10 - 3 - 2 = 5$.' },
    { q: 'Somebody multiplies the second row by 0 "to make it simpler". What happens?', opts: [['An equation is lost, and wrong solutions appear', 'This step cannot be undone.'], ['Nothing, both sides stay equal', 'True, but the new system has more solutions than the old one.'], ['The system has no solution any more', 'The old solution still fits. Many others fit too.']] },
    { q: 'A system with 2,000 unknowns takes 2 seconds. How many seconds do you expect for 6,000 unknowns?', num: 54, tol: .5, hint: 'Three times as many unknowns: $3^3$.', why: '$27 \\cdot 2 = 54$ seconds.' },
    { q: 'A matrix has 500 rows and 4 columns, and elimination finds 3 pivots. What is its rank?', num: 3, tol: .01, hint: 'Count the pivots.', why: '3. One of the four unknowns can be chosen freely, although there are 500 rows.' },
    { q: 'For the carrier, one solution is $p = 10$, $k = 4$, $s = 20$. Which one is also a solution?', opts: [['$p = 10$, $k = 3.5$, $s = 70$', 'Half a unit less per km, 50 more per stop: a multiple of the invisible change.'], ['$p = 12$, $k = 4$, $s = 20$', 'The price of a pallet is fixed by the first two trips.'], ['$p = 10$, $k = 5$, $s = 20$', 'Then trip 1 would cost 620.']] },
    { q: 'You have 40 weekly reports and 3 unknown hours. Elimination ends with a row $0 = 1.7$. What do you do?', opts: [['Look for the hours that fit best, and look at the weeks with the largest errors', 'An exact fit is not to be expected with real data.'], ['Delete rows until it works', 'Then you decide yourself which data are true.'], ['Report that the products have no working hours', 'They have. The model is only not exact.']] },
    { q: 'Which of these machines has <b>no</b> inverse?', opts: [['The one that gives the total weight of an order', 'Many orders have the same weight. Nobody can go back.'], ['The one that converts kilograms to pounds, for each product', 'Divide by the same factor.'], ['The one that swaps two columns', 'Swap them again.']] },
    { q: 'What is the determinant of $\\begin{pmatrix} 6 & 4 \\\\ 3 & 2 \\end{pmatrix}$?', num: 0, tol: .001, hint: '$ad - bc$', why: '$12 - 12 = 0$. The second row is half of the first one. No inverse.' },
    { q: 'You must solve $Ax = b$ every night with the same $A$ and a new $b$. What is the best way?', opts: [['Do the elimination once, store it, and use it for each new $b$', 'Each new night costs only $n^2$.'], ['Eliminate again each night', 'It works, but it repeats the expensive part.'], ['Calculate the inverse again each night', 'This is the most expensive way.']] },
    { q: 'How many wheels are needed for 100 trolleys and 30 single wheel sets?', num: 460, tol: .01, hint: 'First the wheel sets: $200 + 30$.', why: '230 wheel sets with 2 wheels each: 460.' },
    { q: 'What does the entry $B_{\\text{bolt, trolley}} = 8$ mean?', opts: [['8 bolts go directly into a trolley, without those in its frame, wheel sets and tray', 'The total of 26 stands in the inverse.'], ['A trolley contains 8 bolts in total', 'It contains 26.'], ['8 trolleys are made from one bolt', 'Rows are parts, columns are the items that they go into.']] },
    { q: 'The supplier of tubes stops for a week. Where do you see which items are affected?', opts: [['In the row "tube" of the inverse: every item with a number above 0', 'Frame, wheel set and trolley. The tray is not affected.'], ['In the column "tube" of the inverse', 'This is what a tube consists of: only itself.'], ['In the row "tube" of $B$', 'It shows only the direct uses. The trolley would be missing.']] },
    { q: 'For each peso of its production, an industry buys goods for 0.25 from itself and nothing else. The customers want 300. How much must it produce?', num: 400, tol: .01, hint: '$x = 300 + 0.25x$', why: '$0.75x = 300$, so $x = 400$. It uses 100 of them itself.' },
    { q: 'What would happen if every industry bought goods for more than one peso for each peso that it produces?', opts: [['The rounds would grow, and no production would ever be enough', 'The economy would eat more than it makes.'], ['The multiplier would be exactly 1', 'It is 1 if nobody buys anything from others.'], ['Nothing, the inverse always exists', 'It may exist, but with negative numbers. This has no meaning here.']] },
    { q: 'The direct share of energy in a product is 3%, the total share 6%. Energy becomes 20% more expensive. By how many percent do the costs rise in the end, if everybody passes the increase on?', num: 1.2, tol: .01, hint: 'The total share counts.', why: '$0.06 \\cdot 20\\% = 1.2\\%$. The own bill shows only 0.6%.' },
    { q: 'A system has a determinant that is not 0. Can you trust the solution?', opts: [['Not yet. If the rows are nearly the same, small errors become large', 'Look at the condition number.'], ['Yes, then there is exactly one solution', 'One solution for these data. With slightly other data it may be far away.'], ['No, determinants are never exact', 'This is not the point.']] },
    { q: 'The condition number is 50, and your measurements are wrong by up to 0.2%. How wrong can the solution be, in percent?', num: 10, tol: .01, hint: 'Multiply.', why: '$50 \\cdot 0.2\\% = 10\\%$, in the worst case.' }],
  essays: [
    { q: 'A colleague wants to find out from old invoices what the carrier charges per kilometer and per stop. He has collected 300 of them. All trips have one stop per 100 km. Explain to him in 60 to 110 words why this cannot work, and what he should do. No mathematical words.', min: 35, answer: R`<p>Your 300 invoices are good, but they all tell the same story. Every longer trip also had more stops, always in the same proportion.</p><p>Imagine that the carrier charges 4 for a kilometer and 20 for a stop. Or 3 for a kilometer and 120 for a stop. For each of your trips, the bill would be exactly the same. So nobody can say from these papers which of the two is true.</p><p>What you need are a few unusual trips. A short one with four stops, or a long one without any stop between. Three such invoices will tell us more than the other 300. Perhaps the carrier can also simply give us a price for them.</p>`, points: ['You showed two different price lists that give the same bill.', 'You did not say that he needs "more data".', 'You said which kind of trip helps.', 'There is no mathematical word in the text.'] },
    { q: 'A manufacturer writes: "Energy is only 3% of our costs. The higher price does not worry us." Answer in 70 to 120 words. Use the idea of the total share, and tell him what to do in the next weeks.', min: 35, answer: R`<p>Your own energy bill is 3% of your costs, that is right. But your suppliers of steel, packaging and transport also use energy, and so do their suppliers. In a country like Chile, the total share of energy in manufactured goods is about twice the direct one.</p><p>So the first half of the increase is on your desk today. The second half will come in the next months, inside the prices of other goods.</p><p>I would do two things now. First, look at your ten largest suppliers and mark those with much energy: metal, glass, chemicals, freight. Second, ask them how long their prices are fixed. Then you know when the second wave arrives, and you can plan your own prices.</p>`, points: ['You accepted that his 3% is right.', 'You explained the hidden part in one or two sentences.', 'You gave a size for it.', 'He knows what to do on Monday.'] },
    { q: 'The owner wants to know how many hours a desk and a shelf need. The last two weeks were 100 desks with 50 shelves, and 102 desks with 50 shelves. Write to him, 80 to 130 words: why do you not give him a number yet, and which small test do you propose? Say what it costs.', min: 40, answer: R`<p>Dear Mr. Le,</p><p>I cannot give you a reliable number yet. The last two weeks were almost the same: about two desks for each shelf. If only one hour is missing in one of the reports, my result for a shelf jumps from one hour to zero.</p><p>I propose a small test. Next Tuesday we make only shelves, and on Wednesday only desks. The total for the week stays as planned, we only change the order. A person writes down the start and the end of both days.</p><p>It costs one additional change of the machines, about two hours. On Thursday I can tell you the hours for each product, and I expect them to be right within a few percent.</p>`, points: ['You explained the reason with an example, not with a formula.', 'The test separates the two products.', 'You said what the test costs.', 'You gave a date for the answer.'] }],
  runs: [
    { task: 'Write the elimination yourself. Complete two lines: the factor <code>f</code> by which the pivot row must be multiplied, and the back substitution for <code>x[k]</code>.', start: NP + R`
def solve(A, b):
    M = np.column_stack([A, b]).astype(float)        # the table with the totals on the right
    n = len(b)
    for k in range(n):
        p = k + np.argmax(abs(M[k:, k]))             # the row with the largest pivot
        M[[k, p]] = M[[p, k]]                        # swap
        for i in range(k + 1, n):
            f = 
            M[i] = M[i] - f * M[k]                   # now M[i, k] is 0
    x = np.zeros(n)
    for k in reversed(range(n)):                     # from the last row to the first
        known = M[k, k+1:n] @ x[k+1:]
        x[k] = 
    return x

A = np.array([[10, 20, 10], [20, 10, 10], [10, 10, 20]])
b = np.array([70, 80, 90])
x = solve(A, b)
print("hours:", x)
print("check:", A @ x)`, check: R`
assert np.allclose(solve(A, b), [2, 1, 3]), "f = M[i, k] / M[k, k]. And x[k] = (total - known) / pivot, with the total in M[k, n]."
_r = np.random.default_rng(3); _A = _r.normal(size=(6, 6)); _x = _r.normal(size=6)
assert np.allclose(solve(_A, _A @ _x), _x), "It works for the example but not for a system with 6 unknowns."
assert np.allclose(solve(np.array([[0., 1.], [1., 0.]]), np.array([3., 4.])), [4, 3]), "The swap must stay in the program."`, hint: '<code>f = M[i, k] / M[k, k]</code> and <code>x[k] = (M[k, n] - known) / M[k, k]</code>', answer: NP + R`
def solve(A, b):
    M = np.column_stack([A, b]).astype(float)        # the table with the totals on the right
    n = len(b)
    for k in range(n):
        p = k + np.argmax(abs(M[k:, k]))             # the row with the largest pivot
        M[[k, p]] = M[[p, k]]                        # swap
        for i in range(k + 1, n):
            f = M[i, k] / M[k, k]
            M[i] = M[i] - f * M[k]                   # now M[i, k] is 0
    x = np.zeros(n)
    for k in reversed(range(n)):                     # from the last row to the first
        known = M[k, k+1:n] @ x[k+1:]
        x[k] = (M[k, n] - known) / M[k, k]
    return x

A = np.array([[10, 20, 10], [20, 10, 10], [10, 10, 20]])
b = np.array([70, 80, 90])
x = solve(A, b)
print("hours:", x)
print("check:", A @ x)`, done: 'Fifteen lines, and you own the engine that is inside every optimization program. From now on you may use <code>np.linalg.solve</code> with a good conscience.' },
    { task: 'How much do the invoices really know? Print the rank of the four trips. Then choose the numbers of a fifth trip (<code>pallets, km, stops</code>) so that all three prices can be found.', start: NP + R`
trips = np.array([[10, 100, 1],        # pallets, kilometers, stops
                  [20, 100, 1],
                  [10, 200, 2],
                  [20, 200, 2]])
rank = np.linalg.matrix_rank(trips)
print("rank of the four trips:", rank)

fifth = [          ]
trips5 = np.vstack([trips, fifth])
rank5 = 
print("rank with the fifth trip:", rank5)`, check: R`
assert rank == 2, "Do not change the first four trips."
assert rank5 == 3, "np.linalg.matrix_rank(trips5) must be 3. The fifth trip needs another number of stops per 100 km."
assert len(fifth) == 3 and min(fifth) >= 0, "Three numbers, none of them negative."`, hint: 'For example 10 pallets, 100 km and 3 stops.', answer: NP + R`
trips = np.array([[10, 100, 1],        # pallets, kilometers, stops
                  [20, 100, 1],
                  [10, 200, 2],
                  [20, 200, 2]])
rank = np.linalg.matrix_rank(trips)
print("rank of the four trips:", rank)

fifth = [10, 100, 3]
trips5 = np.vstack([trips, fifth])
rank5 = np.linalg.matrix_rank(trips5)
print("rank with the fifth trip:", rank5)`, done: 'One unusual trip is worth more than a thousand normal ones. Try [30, 300, 3]: new numbers, and nothing learned.' },
    { task: 'Solve the trolley for the whole order. <code>x</code> is the total amount of each item. Then <code>full</code>, the complete table: how many pieces of item <code>i</code> are in one item <code>j</code>, on all levels together.', start: NP + R`
` + BMPY + R`
d = np.array([100, 0, 30, 0, 0, 0, 500, 0])           # sold to customers
I = np.eye(8)

x = np.linalg.solve(          )
full = 

for name, sold, total in zip(items, d, x):
    print(f"{name:10} sold {sold:4}   needed {total:6.0f}")
print("bolts in one trolley:", full[6, 0])`, check: R`
assert np.allclose(x, ${JSON.stringify(ALL.map(v => +v.toFixed(6)))}), "x = d + Bx, so (I - B) x = d."
assert full.shape == (8, 8) and abs(full[6, 0] - 26) < 1e-9, "Here you want to read the inverse itself: np.linalg.inv(I - B)."`, hint: '<code>np.linalg.solve(I - B, d)</code> and <code>np.linalg.inv(I - B)</code>', answer: NP + R`
` + BMPY + R`
d = np.array([100, 0, 30, 0, 0, 0, 500, 0])           # sold to customers
I = np.eye(8)

x = np.linalg.solve(I - B, d)
full = np.linalg.inv(I - B)

for name, sold, total in zip(items, d, x):
    print(f"{name:10} sold {sold:4}   needed {total:6.0f}")
print("bolts in one trolley:", full[6, 0])`, done: 'Print <code>full[6]</code>, the row of the bolt: it shows every item in which a bolt is hidden. Then print <code>full[:, 0]</code>, the shopping list of a trolley.' },
    { files: 1, task: 'The real table of Chile. <code>Z[i, j]</code> is what industry <code>i</code> sold to industry <code>j</code>, <code>x</code> the total production. Calculate the shares <code>A</code>, the inverse <code>L</code>, and the multiplier of each industry.', start: 'import numpy as np\nimport pandas as pd\n' + R`
table = pd.read_csv("economy.csv", index_col="industry")     # billion pesos, 2013
x = table["output"].to_numpy(float)
Z = table.drop(columns="output").to_numpy(float)

A =                             # purchases per peso of production of the buyer (column j)
L = 
multiplier = 

result = pd.Series(multiplier, index=table.index).sort_values(ascending=False)
print(result.round(2).to_string())

final = x - Z.sum(axis=1)       # what is left for households, government, investment, exports
print("check:", np.allclose(L @ final, x))`, check: R`
assert A.shape == (12, 12) and abs(A[0, 0] - ${plain(CA[0][0], 6)}) < 1e-4, "Divide each column by the production of the buying industry: Z / x."
assert abs(multiplier[1] - ${plain(MULT[1], 5)}) < 1e-3, "L is the inverse of I - A. The multiplier is the sum of a column: L.sum(axis=0)."`, hint: '<code>Z / x</code> divides column j by x[j]. <code>np.linalg.inv(np.eye(12) - A)</code>. <code>L.sum(axis=0)</code>.', answer: 'import numpy as np\nimport pandas as pd\n' + R`
table = pd.read_csv("economy.csv", index_col="industry")     # billion pesos, 2013
x = table["output"].to_numpy(float)
Z = table.drop(columns="output").to_numpy(float)

A = Z / x                       # purchases per peso of production of the buyer (column j)
L = np.linalg.inv(np.eye(12) - A)
multiplier = L.sum(axis=0)

result = pd.Series(multiplier, index=table.index).sort_values(ascending=False)
print(result.round(2).to_string())

final = x - Z.sum(axis=1)       # what is left for households, government, investment, exports
print("check:", np.allclose(L @ final, x))`, done: 'The check is the best line of the program: from the final demand alone, the inverse finds the production of the whole country again.' },
    { task: 'How sure is the answer? Solve the system 5,000 times, each time with small random errors in the hours (standard deviation 1 hour). <code>spread</code> should contain the standard deviation of the hours per desk and per shelf.', start: NP + R`
def spread_of(A, b, rng):
    results = []
    for _ in range(5000):
        noisy = b + rng.normal(0, 1, 2)          # one hour of error, more or less
        results.append(           )
    return np.std(results, axis=0)

rng = np.random.default_rng(1)
bad  = np.array([[100, 50], [102, 50]])
good = np.array([[100, 50], [50, 100]])
for name, A in [("bad ", bad), ("good", good)]:
    b = A @ np.array([2, 1])                     # the true hours are 2 and 1
    spread = spread_of(A, b, rng)
    print(name, " condition:", round(np.linalg.cond(A)), "  spread of desk and shelf:", spread.round(3))`, check: R`
_g = np.random.default_rng(5)
_s = spread_of(np.array([[100, 50], [102, 50]]), np.array([250, 254]), _g)
assert abs(_s[0] - 0.707) < 0.05 and abs(_s[1] - 1.43) < 0.1, "Solve the system with the noisy hours: np.linalg.solve(A, noisy)."`, hint: '<code>np.linalg.solve(A, noisy)</code>', answer: NP + R`
def spread_of(A, b, rng):
    results = []
    for _ in range(5000):
        noisy = b + rng.normal(0, 1, 2)          # one hour of error, more or less
        results.append(np.linalg.solve(A, noisy))
    return np.std(results, axis=0)

rng = np.random.default_rng(1)
bad  = np.array([[100, 50], [102, 50]])
good = np.array([[100, 50], [50, 100]])
for name, A in [("bad ", bad), ("good", good)]:
    b = A @ np.array([2, 1])                     # the true hours are 2 and 1
    spread = spread_of(A, b, rng)
    print(name, " condition:", round(np.linalg.cond(A)), "  spread of desk and shelf:", spread.round(3))`, done: 'The same error of one hour. With the bad weeks, a shelf takes 1 hour plus or minus 1.4. With the good weeks, plus or minus 0.015. This is about a hundred times better, only because the weeks are different.' }],
  drills: [
    /* Part 1: 0-4 */
    { s: 'Two boxes', make: r => { const x = r.int(3, 30), y = r.int(3, 30), a = r.int(1, 4), b = r.int(1, 4), c = r.int(1, 4), d = b * c % a === 0 && b * c / a <= 6 ? b * c / a + 1 : r.int(1, 4), k = a * d === b * c ? 1 : 0, D = d + k; return { q: `${a} × A and ${b} × B weigh ${a * x + b * y} kg. ${c} × A and ${D} × B weigh ${c * x + D * y} kg. How heavy is one A?`, num: x, tol: .01, hint: 'Remove B: multiply the rows so that B has the same number in front.', steps: [`Times ${D} and times ${b}, then subtract: $${plain(a * D - b * c)}\\,A = ${plain(D * (a * x + b * y) - b * (c * x + D * y))}$`, `$A = ${x}$ (and $B = ${y}$)`] }; } },
    { s: 'Sum and difference', make: r => { const x = r.int(20, 90), y = r.int(5, x - 5); return { q: `Two warehouses hold ${x + y} pallets together. The first one holds ${x - y} more than the second. How many are in the first?`, num: x, tol: .01, hint: 'Add the two equations.', steps: [`$2x = ${x + y} + ${x - y} = ${2 * x}$`, `$x = ${x}$`] }; } },
    { s: 'When do two offers cost the same?', make: r => { const n = r.int(4, 40) * 5, v1 = r.int(3, 9), v2 = v1 + r.int(1, 6), F2 = r.int(1, 9) * 10, F1 = F2 + n * (v2 - v1); return { q: `Carrier 1 costs ${F1} plus ${v1} per pallet. Carrier 2 costs ${F2} plus ${v2} per pallet. For how many pallets do both cost the same?`, num: n, tol: .01, hint: 'Two lines, one crossing point.', steps: [`$${F1} - ${F2} = (${v2} - ${v1})\\,n$`, `$n = ${F1 - F2}/${v2 - v1} = ${n}$`] }; } },
    { s: 'When does it have no single answer?', make: r => { const a = r.int(2, 9), b = r.int(2, 9), k = r.int(2, 6); return { q: `For which $c$ does the system $${a}x + ${b}y = 10$, $${a * k}x + c\\,y = 7$ <b>not</b> have exactly one solution?`, num: b * k, tol: .01, hint: 'The lines must be parallel.', steps: [`The first row times ${k}: $${a * k}x + ${b * k}y$`, `$c = ${b * k}$`] }; } },
    { s: 'What total would fit?', make: r => { const a = r.int(5, 30), b = r.int(5, 30), t = r.int(5, 20) * 10, k = r.int(2, 5); return { q: `Week 1: ${a} desks and ${b} shelves in ${t} hours. Week 2: ${a * k} desks and ${b * k} shelves. For which number of hours in week 2 do both reports <b>not</b> contradict each other?`, num: t * k, tol: .01, hint: 'The same mixture, more of it.', steps: [`Week 2 is ${k} times week 1`, `$${k} \\cdot ${t} = ${t * k}$ hours`] }; } },
    /* Part 2: 5-9 */
    { s: 'The factor of the first step', make: r => { const a = r.pick([2, 4, 5, 10]), c = r.int(1, 30); return { q: `The first row begins with ${a}, the second with ${c}. How many times the first row do you subtract from the second one to get a 0? Two decimals.`, num: c / a, tol: .006, hint: 'Number to clear, divided by the pivot.', steps: [`$${c}/${a} = ${plain(c / a, 2)}$`] }; } },
    { s: 'One step of the elimination', make: r => { const a = r.int(1, 4), f = r.int(2, 5), b = r.int(1, 9), t = r.int(5, 40), d = r.int(1, 30), u = r.int(5, 90), k = r.int(0, 1); return { q: `The rows are $(${a} \\;\\; ${b} \\mid ${t})$ and $(${a * f} \\;\\; ${d} \\mid ${u})$. You clear the first column. Which number stands then in the second row ${k ? 'on the right side' : 'in the second column'}?`, num: k ? u - f * t : d - f * b, tol: .01, hint: `Second row minus ${f} times the first.`, steps: [`$${k ? `${u} - ${f} \\cdot ${t}` : `${d} - ${f} \\cdot ${b}`} = ${plain(k ? u - f * t : d - f * b)}$`] }; } },
    { s: 'Back substitution', make: r => { const x = r.int(1, 9), y = r.int(1, 9), z = r.int(1, 9), a = r.int(1, 4), b = r.int(1, 4), c = r.int(1, 5), d = r.int(1, 5), e = r.int(2, 6); return { q: `$x + ${a}y + ${b}z = ${x + a * y + b * z}$, $${d}y + ${c}z = ${d * y + c * z}$, $${e}z = ${e * z}$. What is $x$?`, num: x, tol: .01, hint: 'From the bottom to the top.', steps: [`$z = ${z}$`, `$y = (${d * y + c * z} - ${c * z})/${d} = ${y}$`, `$x = ${x + a * y + b * z} - ${a * y} - ${b * z} = ${x}$`] }; } },
    { s: 'Three totals', make: r => { const x = r.int(2, 30), y = r.int(2, 30), z = r.int(2, 30), k = r.int(0, 2); return { q: `A and B together have ${x + y} pallets, B and C ${y + z}, A and C ${x + z}. How many has ${'ABC'[k]}?`, num: [x, y, z][k], tol: .01, hint: 'Add all three: every warehouse is counted twice.', steps: [`All: $${2 * (x + y + z)}/2 = ${x + y + z}$`, `$${x + y + z} - ${[y + z, x + z, x + y][k]} = ${[x, y, z][k]}$`] }; } },
    { s: 'How long will it take?', make: r => { const t = r.int(1, 12), f = r.int(2, 10), n = r.int(1, 9) * 100; return { q: `A dense system with ${n} unknowns is solved in ${t} milliseconds. How many milliseconds do you expect for ${fmt(n * f)} unknowns?`, num: t * f ** 3, tol: .5, hint: `The work grows with $n^3$. Here ${f} times as many.`, steps: [`$${f}^3 = ${f ** 3}$`, `$${f ** 3} \\cdot ${t} = ${plain(t * f ** 3)}$`] }; } },
    /* Part 3: 10-14 */
    { s: 'Count the pivots', make: r => { const a = [r.int(1, 5), r.int(1, 5), r.int(1, 5)], b = [r.int(1, 5), r.int(1, 5), r.int(1, 5)], same = [0, 1, 2].every(i => a[i] * b[0] === b[i] * a[0]), k = r.int(1, 3), m = r.int(1, 3), w = r.int(0, 1), rows = w ? [a, a.map(v => v * (k + 1)), a.map(v => v * (m + 3))] : [a, b, a.map((v, i) => k * v + m * b[i])], rk = w || same ? 1 : 2; return { q: `What is the rank of $${mat(rows)}$?`, num: rk, tol: .01, hint: 'Is a row a multiple of another one, or a mixture of two others?', steps: [rk === 1 ? 'All rows are multiples of the first one' : `The third row is $${k > 1 ? k : ''}$ times the first plus $${m > 1 ? m : ''}$ times the second`.replace('$$ times the first', 'the first').replace('$$ times the second', 'the second'), `Rank ${rk}`] }; } },
    { s: 'How many can you choose freely?', make: r => { const n = r.int(3, 12), k = r.int(1, n - 1), m = r.int(k, 400); return { q: `A system with ${m} equations and ${n} unknowns has solutions. Its rank is ${k}. How many unknowns can you choose freely?`, num: n - k, tol: .01, hint: 'Unknowns without a pivot.', steps: [`$${n} - ${k} = ${n - k}$`] }; } },
    { s: 'The other price list', make: r => { const q = r.pick([50, 100, 200]), k = r.int(3, 9), s = r.int(1, 9) * 10, d = r.int(1, 2); return { q: `On every trip there is one stop per ${q} km. The prices ${k} per km and ${s} per stop fit all invoices. The carrier says that he charges ${k - d} per km. What must a stop cost then?`, num: s + d * q, tol: .01, hint: `What ${q} km lose, one stop must gain.`, steps: [`$${s} + ${d} \\cdot ${q} = ${s + d * q}$`] }; } },
    { s: 'One solution of many', make: r => { const a = r.int(1, 5), b = r.int(2, 6), x = r.int(1, 9), y = r.int(1, 9), t = r.int(10, 20); return { q: `All pairs with $${a > 1 ? a : ''}x + ${b}y = ${a * x + b * t}$ are solutions. You choose $y = ${y}$. What is $x$? Two decimals.`, num: (a * x + b * t - b * y) / a, tol: .006, hint: 'A free variable gets a value, the other one follows.', steps: [`$${a > 1 ? a : ''}x = ${a * x + b * t} - ${b * y} = ${a * x + b * t - b * y}$`, `$x = ${plain((a * x + b * t - b * y) / a, 2)}$`] }; } },
    { s: 'How large is the contradiction?', make: r => { const p = r.int(5, 20), k = r.int(2, 6), a = r.int(5, 20), b = r.int(20, 90), a2 = r.int(5, 20), b2 = r.int(20, 90), e = r.int(1, 12) * 5; return { q: `From two trips you found: ${p} per pallet and ${k} per km. A third trip with ${a2} pallets and ${b2} km cost ${a2 * p + b2 * k + e}. How much of it can the model not explain?`, num: e, tol: .01, hint: 'Price minus prediction.', steps: [`Prediction: $${a2 * p} + ${b2 * k} = ${a2 * p + b2 * k}$`, `$${a2 * p + b2 * k + e} - ${a2 * p + b2 * k} = ${e}$`] }; } },
    /* Part 4: 15-19 */
    { s: 'Determinant', make: r => { const a = r.int(-4, 9), b = r.int(1, 9), c = r.int(-4, 9), d = r.int(1, 9); return { q: `What is the determinant of $${mat([[a, b], [c, d]])}$?`, num: a * d - b * c, tol: .01, hint: '$ad - bc$', steps: [`$${a} \\cdot ${d} - ${b} \\cdot ${c < 0 ? `(${c})` : c} = ${plain(a * d - b * c)}$`] }; } },
    { s: 'One entry of the inverse', make: r => { let a, b, c, d, D; do { a = r.int(1, 9); b = r.int(1, 9); c = r.int(1, 9); d = r.int(1, 9); D = a * d - b * c; } while (!D); const k = r.int(0, 3), v = [d, -b, -c, a][k] / D; return { q: `What stands in row ${k >> 1 ? 2 : 1}, column ${k % 2 + 1} of the inverse of $${mat([[a, b], [c, d]])}$? Three decimals.`, num: v, tol: .0006, hint: 'Swap the diagonal, change the other signs, divide by the determinant.', steps: [`Determinant: ${plain(D)}`, `$${plain([d, -b, -c, a][k])} / ${D < 0 ? `(${plain(D)})` : D} = ${plain(v, 3)}$`] }; } },
    { s: 'Solve with the inverse', make: r => { const M = [[r.int(1, 5), r.int(-3, 5)], [r.int(-3, 5), r.int(1, 5)]], b = [r.int(1, 12), r.int(1, 12)], k = r.int(0, 1); return { q: `$A^{-1} = ${mat(M)}$ and $b = ${col(b)}$. What is the ${k ? 'second' : 'first'} unknown of $Ax = b$?`, num: dot(M[k], b), tol: .01, hint: '$x = A^{-1}b$', steps: [`$${M[k][0]} \\cdot ${b[0]} + ${M[k][1] < 0 ? `(${M[k][1]})` : M[k][1]} \\cdot ${b[1]} = ${plain(dot(M[k], b))}$`] }; } },
    { s: 'Undo two machines', make: r => { const a = r.int(2, 9), b = r.int(2, 9), x = r.int(2, 30); return { q: `Machine A multiplies the first entry of a vector by ${a}. Machine B then multiplies it by ${b}. At the end the first entry is ${a * b * x}. What was it at the beginning?`, num: x, tol: .01, hint: 'First undo B, then A.', steps: [`$${a * b * x}/${b} = ${a * x}$`, `$${a * x}/${a} = ${x}$`] }; } },
    { s: 'Work with a stored elimination', make: r => { const n = r.pick([300, 600, 900, 1200, 3000]), m = r.int(2, 30); return { q: `$n = ${n}$ unknowns. The elimination costs $\\frac{n^3}{3}$ multiplications, each new right side then $n^2$. How many <b>million</b> multiplications do ${m} right sides need, if you eliminate only once?`, num: (n ** 3 / 3 + m * n * n) / 1e6, tol: .06, hint: 'One elimination, and then the cheap part for each right side.', steps: [`$${plain(n ** 3 / 3 / 1e6, 2)} + ${m} \\cdot ${plain(n * n / 1e6, 2)} = ${plain((n ** 3 / 3 + m * n * n) / 1e6, 2)}$ million`] }; } },
    /* Part 5: 20-24 */
    { s: 'Parts through two levels', make: r => { const a = r.int(1, 4), b = r.int(2, 6), c = r.int(0, 8), n = r.int(5, 40); return { q: `One cart has ${a} ${a > 1 ? 'axles' : 'axle'} and ${c} bolts of its own. Each axle has ${b} bolts. How many bolts do ${n} carts need?`, num: n * (a * b + c), tol: .01, hint: 'First all bolts of one cart, on both levels.', steps: [`One cart: $${a} \\cdot ${b} + ${c} = ${a * b + c}$`, `$${n} \\cdot ${a * b + c} = ${n * (a * b + c)}$`] }; } },
    { s: 'With spare parts', make: r => { const n = r.int(10, 90), a = r.int(2, 4), s = r.int(5, 60), b = r.int(2, 8), t = r.int(1, 9) * 10; return { q: `Customers order ${n} bikes, ${s} single wheels and ${t} spokes sets. A bike has ${a} wheels, a wheel ${b} spokes sets. How many spokes sets are needed in total?`, num: (n * a + s) * b + t, tol: .01, hint: 'First the wheels in total.', steps: [`Wheels: $${n} \\cdot ${a} + ${s} = ${n * a + s}$`, `$${n * a + s} \\cdot ${b} + ${t} = ${(n * a + s) * b + t}$`] }; } },
    { s: 'The entry of the inverse', make: r => { const a = r.int(1, 5), b = r.int(1, 5), c = r.int(1, 5), d = r.int(1, 5), e = r.int(0, 6); return { q: `Product P needs ${a} × M and ${b} × N. M needs ${c} × K, N needs ${d} × K. P also needs ${e} × K directly. Which number stands in row K, column P of $(I - B)^{-1}$?`, num: a * c + b * d + e, tol: .01, hint: 'All ways from K to P.', steps: [`$${a} \\cdot ${c} + ${b} \\cdot ${d} + ${e} = ${a * c + b * d + e}$`] }; } },
    { s: 'What must be bought?', make: r => { const n = r.int(10, 60), a = r.int(2, 6), b = r.int(2, 5), s1 = r.int(1, 9), s2 = r.int(5, 60), m = Math.max(0, n * a - s1), v = Math.max(0, m * b - s2); return { q: `You need ${n} tables. A table has ${a} legs, a leg ${b} screws. ${s1} legs and ${s2} screws are in stock. How many screws must you buy?`, num: v, tol: .01, hint: 'Use the stock of legs first. Then only the missing legs need screws.', steps: [`Legs to make: $${n * a} - ${s1} = ${m}$`, `Screws: $${m} \\cdot ${b} - ${s2} = ${v}$`] }; } },
    { s: 'Material cost through the levels', make: r => { const t = r.int(3, 12), b = r.int(1, 4), nt = r.int(2, 6), nb = r.int(2, 8), k = r.int(2, 4), own = r.int(5, 60); return { q: `A frame has ${nt} m of tube (${t} per m) and ${nb} bolts (${b} each). A trolley has ${k} frames and other parts for ${own}. What does the material of a trolley cost?`, num: k * (nt * t + nb * b) + own, tol: .01, hint: 'First the frame, then the trolley.', steps: [`Frame: $${nt * t} + ${nb * b} = ${nt * t + nb * b}$`, `$${k} \\cdot ${nt * t + nb * b} + ${own} = ${k * (nt * t + nb * b) + own}$`] }; } },
    /* Part 6: 25-28 */
    { s: 'An industry that uses its own goods', make: r => { const a = r.pick([.1, .2, .25, .4, .5]), d = r.int(2, 40) * 30; return { q: `A chemical company uses ${pc(a)} of its production itself. Customers want ${d} tons. How many tons must it produce? One decimal.`, num: d / (1 - a), tol: .06, hint: '$x = d + ax$', steps: [`$${plain(1 - a, 2)}\\,x = ${d}$`, `$x = ${plain(d / (1 - a), 1)}$`] }; } },
    { s: 'Two industries in a circle', make: r => { const a = r.pick([.1, .2, .3, .4, .5]), b = r.pick([.1, .2, .3, .4, .5]), d = r.int(1, 9) * 100, x = d / (1 - a * b), k = r.int(0, 1); return { q: `The mine buys power for ${a} per peso of its production, the power station buys coal for ${b} per peso. Customers buy coal for ${d} and no power. What must the ${k ? 'power station' : 'mine'} produce? One decimal.`, num: k ? a * x : x, tol: .06, hint: `$x = ${d} + ${b}y$ and $y = ${a}x$`, steps: [`$x = ${d} + ${plain(a * b, 2)}x$, so $x = ${plain(x, 1)}$`, ...(k ? [`$y = ${a} \\cdot ${plain(x, 1)} = ${plain(a * x, 1)}$`] : [])] }; } },
    { s: 'After some rounds', make: r => { const q = r.pick([.2, .3, .4, .5]), n = r.int(2, 4), d = 1000, v = sum(Array.from({ length: n + 1 }, (_, i) => d * q ** i)); return { q: `Customers buy for 1,000 more. In each round, every company spends ${pc(q)} of its new sales on goods of others. How much has been produced after the first order and ${n} rounds? One decimal.`, num: v, tol: .06, hint: `$1{,}000\\,(1 + ${q} + ${q}^2 + \\dots)$`, steps: [`$${Array.from({ length: n + 1 }, (_, i) => plain(d * q ** i, 1)).join(' + ')} = ${plain(v, 1)}$`, `In the end it would be ${plain(d / (1 - q), 1)}`] }; } },
    { s: 'Read a multiplier', make: r => { const c = [1 + r.int(2, 40) / 100, r.int(2, 30) / 100, r.int(2, 25) / 100, r.int(1, 20) / 100], d = r.int(1, 9) * 100; return { q: `A column of $(I - A)^{-1}$ is $(${c.map(v => v.toFixed(2)).join(', ')})$. The final demand for this industry rises by ${d}. By how much does the production of the whole economy rise?`, num: sum(c) * d, tol: .06, hint: 'The sum of the column, times the new demand.', steps: [`Multiplier: ${plain(sum(c), 2)}`, `$${plain(sum(c), 2)} \\cdot ${d} = ${plain(sum(c) * d, 1)}$`] }; } },
    /* Part 7: 29-32 */
    { s: 'How large can the error be?', make: r => { const k = r.pick([3, 8, 20, 50, 120, 300]), e = r.pick([.1, .2, .5, 1]); return { q: `The condition number is ${k}. Your data are wrong by at most ${e}%. By how many percent can the solution be wrong, at most?`, num: k * e, tol: .01, hint: 'Multiply.', steps: [`$${k} \\cdot ${e}\\% = ${plain(k * e, 1)}\\%$`] }; } },
    { s: 'One hour of error', make: r => { let a, b, c, d, D; do { a = r.int(4, 12) * 10; b = r.int(1, 9) * 10; c = r.int(1, 12) * 10; d = r.int(1, 9) * 10; D = a * d - b * c; } while (Math.abs(D) < 300); return { q: `Week 1: ${a} desks and ${b} shelves. Week 2: ${c} desks and ${d} shelves. The hours of <b>week 2</b> are wrong by 1. By how many hours does the result for a desk change? Give a positive number, three decimals.`, num: b / Math.abs(D), tol: .0006, hint: '$x = \\frac{du - bv}{ad - bc}$. How does it depend on $v$?', steps: [`$ad - bc = ${plain(D)}$`, `$${b}/${Math.abs(D)} = ${plain(b / Math.abs(D), 3)}$`] }; } },
    { s: 'Digits that are left', make: r => { const g = r.int(3, 8), k = r.int(1, g); return { q: `Your data have ${g} good digits. The condition number is about $10^${k}$. How many good digits has the solution, by the rule of thumb?`, num: g - k, tol: .01, hint: 'You lose as many digits as the condition number has zeros.', steps: [`$${g} - ${k} = ${g - k}$`] }; } },
    { s: 'Which test week is best?', make: r => { const a = r.int(4, 9) * 10, b = r.int(1, 3) * 10, W = [[a + 5, b], [Math.round(a * .7 / 5) * 5, b + 15], [10, a]], o = [0, 1, 2].map(i => W[(i + r.int(0, 0) + (a + b) / 10) % 3]), D = o.map(([c, d]) => Math.abs(a * d - b * c)), m = D.indexOf(Math.max(...D)); return { q: `Week 1 was ${a} desks and ${b} shelves. You may choose week 2: plan 1 is ${o[0].join(' and ')}, plan 2 is ${o[1].join(' and ')}, plan 3 is ${o[2].join(' and ')}. Which plan has the largest determinant (without its sign)? Write 1, 2 or 3.`, num: m + 1, tol: .01, hint: '$|ad - bc|$ for each plan.', steps: [`Determinants: ${D.map(v => plain(v)).join(', ')}`, `Plan ${m + 1}. It is the one that is most different from week 1`] }; } }],
  quiz: [
    { q: 'What does $Ax = b$ ask in words, if $A$ is a table of parts per product?', opts: [['Which production explains the parts that were used?', 'You know the total and look for the reason.'], ['Which parts does the production need?', 'This is the easy direction: calculate $Ax$.'], ['How many parts are in one product?', 'This is $A$ itself.']] },
    { q: 'Solve $2x + y = 11$ and $x + y = 7$. What is $y$?', num: 3, tol: .01, hint: 'Subtract the second from the first.', why: '$x = 4$, so $y = 3$.' },
    { q: 'How many solutions can a system of linear equations have?', opts: [['None, one, or infinitely many', 'With two solutions, every point of the line through them is one as well.'], ['As many as it has equations', 'The number of equations does not decide it.'], ['None, one, or two', 'Two are possible for quadratic equations.']] },
    { q: 'Which step is <b>not</b> allowed in the elimination?', opts: [['Multiply a row by 0', 'It cannot be undone, and an equation is lost.'], ['Swap two rows', 'Always allowed.'], ['Add 3 times one row to another', 'Allowed, because you can subtract it again.']] },
    { q: 'What is the rank of a matrix?', opts: [['The number of pivots, so the number of rows that say something new', 'A thousand rows can have the rank 2.'], ['The number of its rows', 'Rows can repeat each other.'], ['The largest number in it', 'This has nothing to do with it.']] },
    { q: 'What is an "invisible change" $v$ with $Av = 0$?', opts: [['A change of the unknowns that no total notices', 'If it exists, the data cannot give a single answer.'], ['An error of the computer', 'It is a property of the data.'], ['A row with only zeros', 'Such a row is the sign that an invisible change may exist.']] },
    { q: 'What is the determinant of $\\begin{pmatrix} 5 & 2 \\\\ 4 & 3 \\end{pmatrix}$?', num: 7, tol: .01, hint: '$ad - bc$', why: '$15 - 8 = 7$.' },
    { q: 'Why do good programs use <code>solve</code> and not <code>inv</code>?', opts: [['It is less work and more exact', 'The inverse answers $n$ questions, and you have only one.'], ['The inverse does not exist for large matrices', 'It exists, but nobody needs it.'], ['The results are different in theory', 'In theory they are equal.']] },
    { q: 'What stands behind $x = d + Bx$ for a product with several levels?', opts: [['Total need = sold directly + used inside other items', 'For every item, from the trolley to the bolt.'], ['Total need = stock + orders', 'Stock comes in S12.'], ['Total need = last week + growth', 'There is no time in this equation.']] },
    { q: 'Which part of $(I - B)^{-1}$ is the complete shopping list for one product?', opts: [['Its column', 'All items that are inside it, on all levels.'], ['Its row', 'The row says in which items it is used itself.'], ['Its diagonal', 'There you find only ones, if there is no circle.']] },
    { q: 'An industry spends 40% of its income on goods of the same kind, and nothing else on other goods. Customers want 600. How much must it produce?', num: 1000, tol: .1, hint: '$0.6x = 600$', why: '$x = 1{,}000$. The rounds are $600 + 240 + 96 + \\dots$' },
    { q: 'Two weekly reports have almost the same mixture of products. What is the danger?', opts: [['A tiny error in the hours changes the result completely', 'The lines are nearly parallel.'], ['There is no solution', 'There is exactly one, and it is worthless.'], ['The computer needs too long', 'It is done at once.']] },
    { q: 'What helps against a high condition number?', opts: [['Cases that are as different as possible', 'Change the data, not the calculation.'], ['More decimals in the program', 'The error is in the data.'], ['The same week, measured ten times', 'A little less noise, but still nearly parallel lines.']] }],
  handoff: ['s10', 'You can now go through a table in both directions, and you know when the way back does not exist. S10 puts the tables to work: a year of demand, a factory, and the question whether it should follow the demand or keep calm.'],
  figs: {
    cross(b) { figure(b, 'Two reports, two lines', 'Every point of a line fits one report. Change the reports.'); let q = [20, 10, 50, 10, 20, 40]; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 290, w => { const f = frame(w, 290, [0, 5, [0, 1, 2, 3, 4, 5], 'hours per desk'], [0, 5, [0, 1, 2, 3, 4, 5], 'hours per shelf'], 40), L = (a, c, t, k, s) => { const P = []; if (c) { for (const x of [0, 5]) { const y = (t - a * x) / c; if (y >= 0 && y <= 5) P.push([x, y]); } } if (a) for (const y of [0, 5]) { const x = (t - c * y) / a; if (x >= 0 && x <= 5 && !P.some(p => Math.hypot(p[0] - x, p[1] - y) < 1e-6)) P.push([x, y]); } if (P.length < 2) return ''; return `<path data-k="${k}" d="M${f.X(P[0][0])} ${f.Y(P[0][1])}L${f.X(P[1][0])} ${f.Y(P[1][1])}" stroke="var(--${s})" stroke-width="3"/>`; }, D = q[0] * q[4] - q[1] * q[3], x = (q[4] * q[2] - q[1] * q[5]) / D, y = (q[0] * q[5] - q[3] * q[2]) / D; return f.grid + L(q[0], q[1], q[2], 'a', 'teal') + L(q[3], q[4], q[5], 'b', 'navy') + (D && x >= -.01 && x <= 5 && y >= -.01 && y <= 5 ? `<circle data-k="p" cx="${f.X(x)}" cy="${f.Y(y)}" r="7" fill="var(--hot)"/>` : ''); }, 'Two lines in a plane of possible hours, and their crossing point'), go = () => { draw(); const D = q[0] * q[4] - q[1] * q[3]; say.innerHTML = D ? (() => { const x = (q[4] * q[2] - q[1] * q[5]) / D, y = (q[0] * q[5] - q[3] * q[2]) / D; return `One answer: a desk takes <b>${fmt(x, 2)}</b> hours, a shelf <b>${fmt(y, 2)}</b>.${x < 0 || y < 0 ? ' A negative time. These reports cannot both be right.' : ''}`; })() : Math.abs(q[2] * q[3] - q[5] * q[0]) < 1e-9 ? 'The same line twice. Every point on it is an answer.' : 'Parallel lines. No hours fit both reports.'; }, S = [['Different weeks', [20, 10, 50, 10, 20, 40]], ['Same mixture, same speed', [20, 10, 50, 40, 20, 100]], ['Same mixture, slower', [20, 10, 50, 40, 20, 130]]]; legend; b.append(legend([['week 1', 'var(--teal)'], ['week 2', 'var(--navy)']]), say); let rs; controls(b, seg('Reports', S.map(([n], i) => [String(i), n]), '0', v => { q = [...S[+v][1]]; rs.forEach((r, i) => r.set(q[[3, 4, 5][i]])); go(); }), ...(rs = [range('Week 2: desks', { min: 0, max: 40, step: 5, value: q[3] }, v => { q[3] = v; go(); }), range('Week 2: shelves', { min: 0, max: 40, step: 5, value: q[4] }, v => { q[4] = v; go(); }), range('Week 2: hours', { min: 10, max: 150, step: 5, value: q[5] }, v => { q[5] = v; go(); })])); go(); },
    gauss(b) { figure(b, 'Clear the lower corner', 'Red: the pivot. Shaded: the row that changes in this step.'); const S = [['The table at the beginning.', [[1, 2, 1, 7], [2, 1, 1, 8], [1, 1, 2, 9]], -1, 0], ['Row 2 minus 2 times row 1. The 2 becomes 0.', [[1, 2, 1, 7], [0, -3, -1, -6], [1, 1, 2, 9]], 1, 0], ['Row 3 minus row 1. The first column is clean.', [[1, 2, 1, 7], [0, -3, -1, -6], [0, -1, 1, 2]], 2, 0], ['Row 3 minus one third of row 2. The lower corner is empty.', [[1, 2, 1, 7], [0, -3, -1, -6], [0, 0, 4 / 3, 4]], 2, 1], ['From the bottom: z = 4 / (4/3) = 3.', [[1, 2, 1, 7], [0, -3, -1, -6], [0, 0, 1, 3]], 2, 2], ['Row 2: −3y − 3 = −6, so y = 1.', [[1, 2, 1, 7], [0, 1, 0, 1], [0, 0, 1, 3]], 1, 2], ['Row 1: x + 2 + 3 = 7, so x = 2.', [[1, 0, 0, 2], [0, 1, 0, 1], [0, 0, 1, 3]], 0, 1]], o = el('<div class="scroll"></div>'), say = el('<p class="say" role="status"></p>'), f = v => near0(v - 4 / 3) ? '4/3' : fmt(v), show = k => { const [t, M, r, p] = S[k]; o.innerHTML = `<table class="gauss"><thead><tr><th>x</th><th>y</th><th>z</th><th class="n">hours / 10</th></tr></thead><tbody>${M.map((q, i) => `<tr style="${i === r ? 'background:var(--okb)' : ''}">${q.map((v, j) => `<td${j === 3 ? ' class="n"' : ''}><b style="color:var(--${i === p && j === p && k < 4 ? 'hot' : v === 0 && j < 3 ? 'soft' : 'ink'})">${f(v)}</b></td>`).join('')}</tr>`).join('')}</tbody></table>`; say.textContent = t; }; b.append(o, say); const pl = player(6, show, 1900); b.append(pl); pl.set(0, false); },
    bom(b) { figure(b, 'One trolley, three levels', 'Choose a part to see where it is hidden.'); let k = 6; const T = { 0: [[1, 1], [2, 2], [3, 1], [6, 8]], 1: [[5, 3], [6, 4]], 2: [[4, 2], [5, .5], [6, 4]], 3: [[7, 1], [6, 6]] }, nm = ['Trolley', 'Frame', 'Wheel set', 'Tray', 'Wheel', 'Tube (m)', 'Bolt', 'Sheet'], o = el('<div class="bomt"></div>'), say = el('<p class="say" role="status"></p>'), node = (i, q, way, d) => { const hit = i === k, all = way * q; return `<div style="margin-left:${d * 26}px;padding:3px 0"><span style="${hit ? 'color:var(--hot);font-weight:700' : d === 0 ? 'font-weight:700' : ''}">${d ? `${fmt(q, q % 1 ? 1 : 0)} × ` : ''}${nm[i]}</span>${hit && d ? ` <span class="soft">${d > 1 ? `in ${way === 1 ? 'one' : way} ${way === 1 ? 'piece' : 'pieces'}: ${fmt(all, all % 1 ? 1 : 0)}` : 'directly'}</span>` : ''}</div>${(T[i] || []).map(([j, n]) => node(j, n, d ? all : 1, d + 1)).join('')}`; }, go = () => { o.innerHTML = node(0, 1, 1, 0); const w = []; const walk = (i, m, s) => (T[i] || []).forEach(([j, n]) => { if (j === k) w.push([s, m * n]); walk(j, m * n, s ? s + ', ' + nm[j].toLowerCase() : nm[j].toLowerCase()); }); walk(0, 1, ''); say.innerHTML = `${nm[k]}: ${w.map(([s, n]) => `${fmt(n, n % 1 ? 1 : 0)} ${s ? 'through the ' + s : 'directly'}`).join(', ')}. In one trolley: <b>${fmt(sum(w.map(x => x[1])), sum(w.map(x => x[1])) % 1 ? 1 : 0)}</b>.`; }; b.append(o, say); controls(b, seg('Part', [[6, 'Bolt'], [5, 'Tube'], [4, 'Wheel'], [7, 'Sheet']].map(([a, n]) => [String(a), n]), '6', v => { k = +v; go(); })); go(); },
    chile(b) { figure(b, 'A thousand more', 'Final demand for one industry rises by 1,000 billion pesos. Bars: additional production of each industry so far.'); let j = 1; const o = el('<div></div>'), say = el('<p class="say" role="status"></p>'), show = k => { const r = rounds(j, 10), s = N.map((_, i) => sum(r.slice(0, k + 1).map(v => v[i]))), t = sum(s), ord = N.map((_, i) => i).filter(i => i !== j).sort((a, c) => CL[c][j] - CL[a][j]), mx = Math.max(...ord.map(i => CL[i][j] * 1000)) * 1.35; flow(o, hbars(ord.slice(0, 8).map(i => [N[i], s[i], 'teal', 'c' + i]), mx)); say.innerHTML = `${k ? `After ${k} ${k > 1 ? 'rounds' : 'round'}` : 'At the beginning'}: ${N[j].toLowerCase()} itself <b>${fmt(s[j])}</b>, all industries together <b>${fmt(t)}</b>. ${k === 10 ? `In the end ${fmt(MULT[j] * 1000)}.` : `The next round adds ${fmt(sum(vec(CA, r[k])))}.`}`; }, sel = el(`<label class="filter"><span>Industry</span><select>${N.map((n, i) => `<option value="${i}"${i === j ? ' selected' : ''}>${n}</option>`).join('')}</select></label>`); b.append(sel, o, say); const pl = player(10, show, 700); b.append(pl); $('select', sel).onchange = e => { j = +e.target.value; pl.set(0, false); }; pl.set(0, false); },
    shaky(b) { figure(b, 'Push one line a little', 'The dot is the solution. Move the hours of week 2 by a few minutes.'); let e = 0, g = '0'; const S = { 0: [[100, 50], [102, 50]], 1: [[100, 50], [50, 100]] }, say = el('<p class="say" role="status"></p>'), sol = () => { const A = S[g], B = [250, 2 * A[1][0] + A[1][1] + e], D = A[0][0] * A[1][1] - A[0][1] * A[1][0]; return [(A[1][1] * B[0] - A[0][1] * B[1]) / D, (A[0][0] * B[1] - A[1][0] * B[0]) / D, B[1]]; }, draw = plot(b, 280, w => { const f = frame(w, 280, [1, 3, [1, 1.5, 2, 2.5, 3], 'hours per desk', v => fmt(v, 1)], [-1, 3, [-1, 0, 1, 2, 3], 'hours per shelf'], 40), A = S[g], [x, y, t] = sol(), L = (a, c, u, k, s) => { const P = []; for (let i = 0; i <= 80; i++) { const X0 = 1 + i / 40, Y0 = (u - a * X0) / c; if (Y0 >= -1 && Y0 <= 3) P.push([f.X(X0), f.Y(Y0)]); } return P.length > 1 ? `<path data-k="${k}" d="M${P[0].map(v => v.toFixed(1)).join(' ')}L${P.at(-1).map(v => v.toFixed(1)).join(' ')}" stroke="var(--${s})" stroke-width="3"/>` : ''; }; return f.grid + L(...A[0], 250, 'a', 'teal') + L(...A[1], t, 'b', 'navy') + `<circle data-k="p" cx="${f.X(Math.min(3, Math.max(1, x)))}" cy="${f.Y(Math.min(3, Math.max(-1, y)))}" r="7" fill="var(--hot)"/>`; }, 'Two lines and their crossing point, which moves when one line is pushed'), go = () => { draw(); const [x, y, t] = sol(); say.innerHTML = `Week 2: ${fmt(t, 1)} hours. Desk <b>${fmt(x, 2)}</b> h, shelf <b>${fmt(y, 2)}</b> h. Condition number ${fmt(cond(S[g]))}.`; }; b.append(say); controls(b, seg('Weeks', [['0', '100 + 50 and 102 + 50'], ['1', '100 + 50 and 50 + 100']], g, v => { g = v; go(); }), range('Error in week 2', { min: -2, max: 2, step: .1, value: 0, show: v => (v > 0 ? '+' : '') + fmt(v, 1) + ' h' }, v => { e = v; go(); })); go(); } } }; }
