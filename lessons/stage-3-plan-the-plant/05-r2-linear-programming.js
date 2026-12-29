/* R2: linear programming and the simplex method. The two bags are the example of R0, the three jams are invented. The 77 foods are real (data/r2-diet.js, source `sti`). */
{ const R = String.raw, { sum, mean } = Stat,
  plain = (x, d = 0) => fmt(x, d).replace(/,/g, '').replace('−', '-'), pc = (x, d = 0) => fmt(x * 100, d) + '%',
  tab = (h, rows) => `<div class="scroll"><table><thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,
  /* Fractions, so that a hand calculation can be shown exactly */
  gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a), Q = (n, d = 1) => { const g = gcd(n, d) || 1, s = d < 0 ? -1 : 1; return [s * n / g, s * d / g]; }, add = (a, b) => Q(a[0] * b[1] + b[0] * a[1], a[1] * b[1]), mul = (a, b) => Q(a[0] * b[0], a[1] * b[1]), neg = a => [-a[0], a[1]], inv = a => Q(a[1], a[0]), val = a => a[0] / a[1],
  tx = (a, first = false) => (a[1] === 1 ? `${Math.abs(a[0])}` : `\\tfrac{${Math.abs(a[0])}}{${a[1]}}`),
  /* A dictionary: every basic variable = constant + sum of coefficient times nonbasic variable */
  first = (A, b, c, X, S) => ({ N: [...X], B: [...S], rows: A.map((r, i) => ({ k: Q(b[i]), a: r.map(v => Q(-v)) })), z: { k: Q(0), a: c.map(v => Q(v)) } }),
  pick = (D, rule = 'large') => { let j = -1, m = 0; D.z.a.forEach((v, i) => { if (val(v) > m + 1e-12) { if (rule === 'small' && j >= 0) return; m = rule === 'small' ? 0 : val(v); j = i; } }); if (j < 0) return null; const ratio = D.rows.map(r => val(r.a[j]) < 0 ? mul(r.k, inv(neg(r.a[j]))) : null); let i = -1; ratio.forEach((q, k) => { if (q && (i < 0 || val(q) < val(ratio[i]) - 1e-12)) i = k; }); return { j, i, ratio }; },
  swap = (D, i, j) => { const r = D.rows[i], p = inv(r.a[j]), nr = { k: neg(mul(r.k, p)), a: r.a.map((v, h) => h === j ? p : neg(mul(v, p))) }, put = q => ({ k: add(q.k, mul(q.a[j], nr.k)), a: q.a.map((v, h) => h === j ? mul(q.a[j], nr.a[j]) : add(v, mul(q.a[j], nr.a[h]))) }); const N = [...D.N], B = [...D.B]; [N[j], B[i]] = [B[i], N[j]]; return { N, B, rows: D.rows.map((q, h) => h === i ? nr : put(q)), z: put(D.z) }; },
  walk = (D, rule) => { const out = [{ D }]; for (let k = 0; k < 20; k++) { const p = pick(out.at(-1).D, rule); if (!p) break; Object.assign(out.at(-1), p); if (p.i < 0) break; out.push({ D: swap(out.at(-1).D, p.i, p.j) }); } return out; },
  side = (r, N) => { let s = r.k[0] ? (r.k[0] < 0 ? '-' : '') + tx(r.k) : ''; r.a.forEach((v, h) => { if (!v[0]) return; const one = Math.abs(v[0]) === v[1]; s += (v[0] < 0 ? ' - ' : s ? ' + ' : '') + (one ? '' : tx(v)) + N[h]; }); return s || '0'; },
  show = (D, z = 'z') => `\\begin{aligned} ${D.rows.map((r, i) => `${D.B[i]} &= ${side(r, D.N)}`).join(' \\\\ ')} \\\\ \\hline ${z} &= ${side(D.z, D.N)} \\end{aligned}`,
  BAGS = first([[1, 3], [2, 2]], [90, 100], [400, 600], ['x', 'y'], ['s', 't']), W1 = walk(BAGS), JAM = first([[0, 1, 2], [2, 2, 0], [1, 1, 1]], [6, 16, 10], [4, 5, 3], ['a', 'b', 'c'], ['s', 't', 'u']), W3 = walk(JAM),
  /* The foods */
  FOOD = Store.files['foods.csv'].trim().split('\n').slice(1).map(l => { const q = l.split(','); return { n: q[0], u: q[1], p: +q[2], v: q.slice(3).map(Number) }; }), NUT = ['Calories', 'Protein', 'Calcium', 'Iron', 'Vitamin A', 'Vitamin B1', 'Vitamin B2', 'Niacin', 'Vitamin C'], MINI = [3, 70, .8, 12, 5, 1.8, 2.7, 18, 75],
  /* Cheapest mixture of some foods: the simplex method on the prices of the nutrients (9 prices, one row for each food). Returns null if the foods can never be enough */
  cheap = F => { const m = F.length, n = 9, T = F.map((f, i) => [...f.v, ...F.map((_, k) => +(k === i)), 1]); T.push([...MINI.map(v => -v), ...F.map(() => 0), 0]); const B = F.map((_, i) => n + i); for (let k = 0; k < 500; k++) { let j = -1, w = -1e-9; for (let h = 0; h < n + m; h++) if (T[m][h] < w) { w = T[m][h]; j = h; } if (j < 0) { return { cost: T[m][n + m], x: F.map((_, i) => T[m][n + i]), price: MINI.map((_, h) => { const i = B.indexOf(h); return i < 0 ? 0 : T[i][n + m]; }), steps: k }; } let i = -1, r = Infinity; for (let h = 0; h < m; h++) if (T[h][j] > 1e-9 && T[h][n + m] / T[h][j] < r) { r = T[h][n + m] / T[h][j]; i = h; } if (i < 0) return null; const p = T[i][j]; T[i] = T[i].map(v => v / p); T.forEach((q, h) => { if (h !== i && q[j]) { const f = q[j]; T[h] = q.map((v, g) => v - f * T[i][g]); } }); B[i] = j; } return null; },
  low = n => n[0] === 'V' ? n.replace('V', 'v') : n.toLowerCase(), OPT = cheap(FOOD), YEAR = 365.25, EAT = FOOD.map((f, i) => ({ f, x: OPT.x[i] })).filter(q => q.x > 1e-9).sort((a, b) => b.x - a.x),
  NP = 'import numpy as np\n',
  PIVOT = R`def pivot(T, i, j):
    """make column j to 0 0 .. 1 .. 0, with the 1 in row i"""
    T[i] = T[i] / T[i, j]
    for h in range(len(T)):
        if h != i:
            T[h] = T[h] - T[h, j] * T[i]
`,
  SIMPLEX = PIVOT + R`
def simplex(A, b, c):
    """max c x with A x <= b, x >= 0, all b >= 0. Returns x, value, number of steps"""
    m, n = A.shape
    T = np.zeros((m + 1, n + m + 1))
    T[:m, :n], T[:m, n:n+m], T[:m, -1], T[m, :n] = A, np.eye(m), b, -c
    basis = list(range(n, n + m))
    steps = 0
    while T[m, :-1].min() < -1e-9:
        j = T[m, :-1].argmin()                      # the largest gain
        ratio = [T[i, -1] / T[i, j] if T[i, j] > 1e-9 else np.inf for i in range(m)]
        i = int(np.argmin(ratio))                   # the first row that is full
        if ratio[i] == np.inf:
            raise ValueError("unbounded")
        pivot(T, i, j)
        basis[i] = j
        steps += 1
    x = np.zeros(n + m)
    x[basis] = T[:m, -1]
    return x[:n], T[m, -1], steps
`;
Lessons.r2 = { code: 'R2', title: 'Linear programming', cpim: null, lead: 'A solver finds the best of more plans than there are atoms in the universe, and it needs a few dozen steps. How is that possible? In this lesson you open the machine. You will do its work by hand, write it in twenty lines of Python, make it fail, and then use it on the problem that made it famous: how cheaply could a person live in 1939?', strands: ['tech'],
  days: [['Corners without a picture', ['left', 'zeros', 'neighbor', 'drill1'], 60, 'You will describe a corner by the things that are zero, so that it works in any number of dimensions.'],
    ['One step', ['start', 'ratio', 'exchange', 'drill2'], 70, 'You will take the first step of the simplex method, and know why it cannot leave the region.'],
    ['Until nothing is better', ['stop', 'jam', 'code', 'drill3'], 75, 'You will finish the walk, find the shadow prices for free, and write the method yourself.'],
    ['When the walk gets stuck', ['nowhere', 'endless', 'tie', 'drill4'], 65, 'You will see how the method notices that there is no plan, no limit, or no progress.'],
    ['How long is the walk?', ['cube', 'practice', 'inside', 'drill5'], 70, 'You will build a trap in which the method visits every corner, and measure how it behaves in normal life.'],
    ['The cost of living', ['stigler', 'clerks', 'taste', 'drill6'], 70, 'You will solve a famous problem with 77 foods and find out what a wrong zero in the data can do.'],
    ['How far can you trust it?', ['drag', 'ties', 'digits', 'report', 'drill7'], 70, 'You will see how far the data may move before the plan changes, and what "optimal" means in a computer.']],
  sections: [
  /* ================= Part 1 ================= */
  { id: 'left', lens: 'math', title: 'Give the rest a name', html: R`
<p>In R1 you gave the solver a model, and it gave you the best plan with a proof. You have to believe a machine with your eyes closed, and an engineer should not like this. In this lesson you open it. At the end you will have written a small solver yourself, and you will know when it can fail.</p>
<p>You know the workshop with the two bags from R0. $x$ daypacks, $y$ travel bags:</p>
$$\max\; 400x + 600y \qquad x + 3y \le 90, \quad 2x + 2y \le 100, \quad x, y \ge 0$$
<p>With a ruler you found the best corner, (30, 20). But a ruler does not work with sixty decisions. We need a way to talk about corners <b>without a picture</b>. It begins with a small trick. In T13 you learned to solve equations, but our limits are inequalities. An inequality is unpleasant to calculate with. So give the unused hours a name: $s$ on the cutting machine, $t$ on the sewing machine.</p>
$$\begin{aligned} x + 3y + s &= 90 \\ 2x + 2y + t &= 100 \end{aligned} \qquad x, y, s, t \ge 0$$
<p>$s$ and $t$ are called [[slack variables::What is left of a limit. They turn an inequality into an equation]]. You met them in R1 as "what is left". Now they are variables like the others. All inequalities have disappeared, except the simplest ones of all: nothing may be negative.</p>
<p>Now look at the corners of R0 again. In each corner, <b>two</b> of the four numbers are zero:</p>
${tab(['Corner', '$x$', '$y$', '$s$', '$t$', 'What is zero'], [['Make nothing', 0, 0, 90, 100, '$x, y$'], ['Only travel bags', 0, 30, 0, 40, '$x, s$'], ['The best plan', 30, 20, 0, 0, '$s, t$'], ['Only daypacks', 50, 0, 40, 0, '$y, t$']])}
<p>This is no accident. A corner is the crossing of two borders, and on a border something is zero, either a bag that is not made, or hours that are not left. So "where am I?" and "what is zero?" are the same question, and the second one needs no picture.</p>
<div data-ask="0"></div>` },
  { id: 'zeros', lens: 'math', title: 'Choose what is zero', html: R`
<p>So here is a corner in the language of T13. There are 2 equations and 4 unknowns. Set 2 unknowns to zero. Then 2 equations with 2 unknowns are left, and you can solve them.</p>
<p>The unknowns that are zero are called [[nonbasic variables::The variables that are set to 0 in a corner]], the others [[basic variables::The variables that are calculated from the equations when the others are 0. There are as many as rows]]. The list of the basic ones is the [[basis::The list of the basic variables. It says which corner you are talking about]].</p>
<p>Choose all six pairs in the figure. Before you click, say which point it will be, and whether the plan is allowed.</p>
<div data-fig="corner"></div>
<p>There are $\binom{4}{2} = 6$ ways to choose the two zeros, and all six are crossings of borders. But two of them have a negative number, so they lie outside the region, where one limit is broken. The other four are the corners.</p>
<p>And now forget the picture. A model with 37 rows and 60 decisions gets 37 slack variables, so it has 97 unknowns and 37 equations. Set 60 of them to zero, and solve for the other 37. If nothing is negative, you stand in a corner of a body in 60 dimensions. Nobody can see it. But it is only a list of 37 names, and a system of equations that you can solve since T13.</p>
<p>The theorem of R0 now says: <b>if there is a best plan, there is a best plan with at most as many positive numbers as rows</b>. The reason is that the best plan is a corner, and in a corner only the basic variables can be positive. This alone is a useful sentence. A factory with 500 products and 12 machines, and no other limits, has a best plan with at most 12 products!</p>
<div data-ask="1"></div>` },
  { id: 'neighbor', lens: 'math', title: 'What is a neighbor?', html: R`
<p>In R0 the idea was: walk from corner to corner, always to a better neighbor. In the picture you see the neighbors. In the list, a neighbor is even simpler: <b>two corners are neighbors if their lists of zeros differ in one name.</b></p>
<p>From "make nothing" ($x, y$ are zero) to "only travel bags" ($x, s$ are zero): $y$ left the list, $s$ came in. You walk along the border $x = 0$, because $x$ stays zero all the way. To the best plan ($s, t$ are zero) you need two exchanges.</p>
<p>So one step of the walk is an <b>exchange of two names</b>. One variable that was zero may grow. Another one that was positive falls to zero. Everything else in this lesson answers two questions: which one may grow, and which one falls to zero?</p>
<p>Dantzig had the idea in 1947, and at first he did not trust it. He thought that such a walk along the edges would be hopelessly long. {{dan}} We will come back to this fear in Part 5. It was right, and wrong.</p>
<div data-ask="2"></div>` },
  { id: 'drill1', lens: 'math', title: 'Practice: slack and basis', html: R`<div data-drills="0-4"></div>` },
  /* ================= Part 2 ================= */
  { id: 'start', lens: 'math', title: 'Stand in a corner and look around', html: R`
<p>Now the walk begins. You need a place to stand, and a view from there.</p>
<p>Start where it is easy, and make nothing, so that $x$ and $y$ are zero. Write everything else with their help:</p>
$$${show(W1[0].D)}$$
<p>We call this a [[dictionary::The basic variables and the goal, written with the nonbasic ones. It describes everything as seen from one corner]]: it translates everything into the language of the present corner. Read it like this. If $x = y = 0$, the constants tell you where you are: $s = 90$, $t = 100$, and the money $z$ is 0. The coefficients tell you what happens if you move.</p>
<p>Look at the last line. If $x$ grows by 1, the money grows by 400, and if $y$ grows by 1, it grows by 600. Both are better than standing still. The usual rule takes the one with the largest number, here $y$. It is only a rule of thumb, but it is a reasonable one. (In Part 5 we will punish it.) We say that $y$ <b>enters</b> the basis.</p>
<div data-ask="3"></div>` },
  { id: 'ratio', lens: 'math', title: 'How far can you go?', html: R`
<p>You want to go in the direction of $y$, because every step brings 600. So why not go on forever? Let $y$ grow, and keep $x = 0$. The first two lines say what happens to the free hours:</p>
$$s = 90 - 3y \ge 0 \;\Rightarrow\; y \le 30 \qquad\qquad t = 100 - 2y \ge 0 \;\Rightarrow\; y \le 50$$
<p>At $y = 30$ the cutting machine is full, because $s$ reaches zero first. If you went on to 50, you would need 60 hours of cutting that do not exist. So stop at 30, which is the next corner. We say that $s$ <b>leaves</b> the basis.</p>
<p>This is the [[ratio test::Divide each constant by how fast its variable falls. The smallest quotient says how far you can go and which variable becomes zero]]. For every line in which the entering variable has a minus sign, divide the constant by the coefficient. The smallest quotient wins. Lines with a plus sign do not limit you, because there something grows when $y$ grows, and it can never become negative.</p>
<p>Notice what it gives you for free. You never have to test whether the new corner is allowed. You stop exactly before the first rule would be broken. <b>If you start inside, you stay inside.</b></p>
<div data-ask="4"></div>` },
  { id: 'exchange', lens: 'math', title: 'Translate into the new language', html: R`
<p>You stand in the new corner. But your dictionary still describes the world from the old one. Its last line says "a daypack brings 400", and this was true when all machines were empty.</p>
<p>In the new corner, $x$ and $s$ are zero. So write everything with $x$ and $s$. Take the line of $s$ and solve it for $y$ (T1):</p>
$$s = 90 - x - 3y \quad\Rightarrow\quad y = 30 - \tfrac{1}{3}x - \tfrac{1}{3}s$$
<p>Put this into the other lines, wherever $y$ stands:</p>
$$t = 100 - 2x - 2\big(30 - \tfrac13 x - \tfrac13 s\big) = 40 - \tfrac43 x + \tfrac23 s$$
$$z = 400x + 600\big(30 - \tfrac13 x - \tfrac13 s\big) = 18{,}000 + 200x - 200s$$
<p>The new dictionary:</p>
$$${show(W1[1].D)}$$
<p>Check it as you would check any translation. With $x = s = 0$ it says $y = 30$, $t = 40$ and 18,000, and the table of the first section says the same.</p>
<p>Now compare the two steps with something that you know. This is one step of the [[simplex method::Walk from corner to corner. In each step one variable enters the basis and one leaves it, until nothing gets better]]. The work is exactly the elimination of T13: one pivot, and the column is cleaned in all other rows. That is why T13 came first.</p>
<p>Read the new last line. You have 18,000, and a daypack still brings 200 more. Why only 200 and not 400? Because each daypack now takes away an hour of cutting, and so a third of a travel bag, which is worth 200. The dictionary has calculated the opportunity cost for you. The coefficient of $s$ is −200, so it would be stupid to leave cutting hours unused.</p>
<div data-ask="5"></div>
<div data-run="0"></div>` },
  { id: 'drill2', lens: 'math', title: 'Practice: one step', html: R`<div data-drills="5-9"></div>` },
  /* ================= Part 3 ================= */
  { id: 'stop', lens: 'math', title: 'The end, with a proof', html: R`
<p>One more step is needed. $x$ enters, with 200. For the ratios, the line of $y$ gives $30 : \frac13 = 90$, and the line of $t$ gives $40 : \frac43 = 30$. So $t$ leaves, and $x$ becomes 30. The new dictionary is</p>
$$${show(W1[2].D)}$$
<p>30 daypacks, 20 travel bags, 24,000. And now look at the last line:</p>
$$z = 24{,}000 - 100s - 150t$$
<p>Both coefficients are negative, so nothing gets better any more. But we have only looked at the neighbors. Perhaps there is a better corner far away, behind a worse one? There is not. The line speaks about <b>all</b> plans, and the proof is short. The line was made from the equations of the model by allowed steps, so it is true for every plan. In every plan $s$ and $t$ are at least 0, so $z \le 24{,}000$ in every plan. $\blacksquare$</p>
<p>Look at the two numbers, 100 and 150. You know them. They are the shadow prices of R0, the value of one more hour of cutting and of sewing. There you found them with two equations. Here they stand in the last line, as a gift. If one hour of cutting must stay unused, you lose 100. If you get one more, you win 100. And the certificate of R0, "100 times the first limit plus 150 times the second", is this same line.</p>
<p>So the method gives you three things at once: the plan, the proof, and the prices.</p>
<div data-fig="walk"></div>
<div data-ask="6"></div>` },
  { id: 'jam', lens: 'math', title: 'Now without a picture', html: R`
<p>The workshop was a rehearsal, and you could always look at the picture when you were in doubt. Now you cannot.</p>
<p>Three jams, three machines. $a$, $b$, $c$ hundred jars, and the money in million VND:</p>
$$\max\; 4a + 5b + 3c \qquad b + 2c \le 6, \quad 2a + 2b \le 16, \quad a + b + c \le 10$$
<p>The region is a body in space, but we will not draw it. We only need four dictionaries:</p>
${W3.map((q, k) => `<p><b>${k ? `After step ${k}` : 'Start'}.</b> ${q.i === undefined ? 'All coefficients in the last line are at most 0. Finished.' : `$${q.D.N[q.j]}$ enters (${tx(q.D.z.a[q.j])} is the largest). Quotients: ${q.ratio.map((r, i) => r ? `$${q.D.B[i]}$: ${fmt(val(r), r[1] > 1 ? 1 : 0)}` : `$${q.D.B[i]}$: no limit`).join(', ')}. So $${q.D.B[q.i]}$ leaves.`}</p>$$${show(q.D)}$$`).join('')}
<p>600 jars of $a$, 200 of $b$ and 200 of $c$, for 40 million. All three machines are full. There are $\binom{6}{3} = 20$ ways to choose the zeros, and you have looked at 4.</p>
<p>Do it once completely by hand, with paper, and compare after each step. It takes 20 minutes. It is the kind of work that you do once in your life, and afterwards you are never afraid of a solver again.</p>
<div data-ask="7"></div>` },
  { id: 'code', lens: 'tech', title: 'Twenty lines', html: R`
<p>You have done the same three things again and again: choose a column, choose a row, clean. When a person repeats himself like this, it is time for a program.</p>
<p>For a program, a dictionary is a table of numbers. It is convenient to bring everything to the left side, so that the signs of the coefficients turn: $s = 90 - x - 3y$ becomes $x + 3y + s = 90$. This form is called a <b>tableau</b>, and most old textbooks calculate with it. The last row holds the goal with a minus sign. The rules are the same: the most negative number in the last row enters, the smallest quotient leaves, one pivot.</p>
<div data-run="1"></div>
<p>Real solvers do the same steps in a cleverer way. They do not change the whole table. They store only the basis, solve the two small systems of equations that a step needs, and use that most numbers are zero. This is called the revised simplex method, and it is what HiGHS does. {{hgh}} But every idea is in your twenty lines.</p>
<div data-ask="8"></div>` },
  { id: 'drill3', lens: 'math', title: 'Practice: read a dictionary', html: R`<div data-drills="10-14"></div>` },
  /* ================= Part 4 ================= */
  { id: 'nowhere', lens: 'math', title: 'What if zero is not allowed?', html: R`
<p>Our two examples were polite. They had an easy first corner, a best plan, and progress in every step. A solver that is used by strangers meets all kinds of models. What can go wrong? The first problem comes even before the first step.</p>
<p>We started with "make nothing". But what if this is not a possible plan? "At least 20 daypacks" means $x \ge 20$, and at $x = 0$ the slack is $-20$. So the easy corner lies outside.</p>
<p>The trick is beautiful, because it uses the method to start itself. Forget the money for a moment. Allow the rule to be broken, and measure by how much: $x + r \ge 20$, with $r \ge 0$. Now "make nothing" is possible with $r = 20$. Then optimize a new goal: <b>make $r$ as small as possible</b>. You know how to do that, because you stand in a corner, and you walk.</p>
<p>When the walk is over, there are two possibilities. If $r$ reaches 0, you have found a corner that respects all rules. Throw $r$ away, take the real goal, and continue from here. If the best $r$ is larger than 0, there is no plan at all. The model is infeasible, and you have the proof. The number $r$ even tells you by how much the rules miss each other.</p>
<p>These are the two phases of the simplex method. You have already seen the idea in R1, as soft limits: break a rule, but as little as possible. So "infeasible" is not a crash of the program. It is the result of an optimization.</p>
<div data-ask="9"></div>` },
  { id: 'endless', lens: 'math', title: 'No line says stop', html: R`
<p>The second problem is the opposite one. The start is easy, and there is no end.</p>
<p>In some dictionary a variable may enter, and there is no minus sign in its column:</p>
$$\begin{aligned} s &= 10 + 2x - y \\ t &= 6 + x - 3y \\ \hline z &= 40 + 5x - 2y \end{aligned}$$
<p>$x$ brings 5 for each unit. How far can it go? $s = 10 + 2x$ grows, and $t = 6 + x$ grows, so nobody stops it. With $x = 1{,}000$ you have 5,040, and so on. The model is unbounded, and again you have the proof in your hand: a direction in which all rules are met and the money grows forever.</p>
<p>In practice, look at this direction. It tells you which limit you have forgotten: "more and more of product $x$" usually means that nobody has written down how much of it can be sold.</p>
<div data-ask="10"></div>` },
  { id: 'tie', lens: 'math', title: 'A step without a step', html: R`
<p>The third problem is the strangest one. The method walks, and it does not move. Sometimes the smallest quotient is 0. A basic variable is already zero, by chance, because three borders meet in one point. Then the entering variable cannot grow at all. You exchange two names, but you stay at the same place, and the money does not change. Such a corner is called [[degenerate corner::A corner in which more than the necessary number of borders meet. A basic variable is 0 there]].</p>
<p>Is this dangerous? The proof that the method ends goes like this: there are finitely many corners, the money rises with each step, so no corner comes back. If the money does <b>not</b> rise, this proof breaks. And indeed, in 1955 Beale built an example in which the method walks in a circle: after six steps the same dictionary comes back, and so on forever. {{hmk}}</p>
<p>There is a simple cure. Bland showed in 1977 that the circle is impossible with this rule: number all variables, and whenever you have a choice, take the one with the <b>smallest number</b>, both for entering and for leaving. {{bld}} The rule is slower, so solvers use other tricks, such as changing the data by a tiny amount so that no three borders meet exactly.</p>
<p>Real planning models are full of such ties. A demand of 0 in one month, two trucks of the same size, five products with the same margin. So "the solver makes a thousand steps and the value does not move" is normal, and it goes on after a while.</p>
<div data-ask="11"></div>
<div data-essay="0"></div>` },
  { id: 'drill4', lens: 'math', title: 'Practice: special cases', html: R`<div data-drills="15-19"></div>` },
  /* ================= Part 5 ================= */
  { id: 'cube', lens: 'math', title: 'A trap', html: R`
<p>We know now that the method always ends, if the rule is careful. But will you live to see it? Dantzig had doubts.</p>
<p>Was he right to be afraid? How many corners can the walk visit? In 1972 Klee and Minty built a trap. {{kle}} Take a cube, which has $2^3 = 8$ corners. Now push its sides a little out of shape, so that a path exists that goes through <b>all</b> corners and always slightly upwards. The method follows the largest coefficient, and so it walks into the trap:</p>
$$\max\; 100x_1 + 10x_2 + x_3 \qquad \begin{aligned} x_1 &\le 1 \\ 20x_1 + x_2 &\le 100 \\ 200x_1 + 20x_2 + x_3 &\le 10{,}000 \end{aligned}$$
<p>Follow the walk step by step. At the start, the best corner is only one step away. Watch where the rule of the largest coefficient sends you.</p>
<div data-fig="cube"></div>
<p>7 steps for a cube, and in $n$ dimensions $2^n - 1$. With 50 decisions, this is a million times a billion steps. The program of Part 3 would run for years, and in the end it would announce a best plan that anybody can see: $x_n = 100^{n-1}$, and all others zero.</p>
<p>So the simplex method is exponential in the worst case. In the language of T2: the bad kind of growth. In theory, it should be useless.</p>
<div data-ask="12"></div>` },
  { id: 'practice', lens: 'data', title: 'And in real life', html: R`
<p>A method that may need more steps than there are atoms, and that companies use every night: one of these two statements must be misleading. We can find out by measuring.</p>
<p>Before you read the table, guess: how many steps for 80 limits and 160 products, with more corners than atoms in the universe? We take the program from Part 3, on random models with $m$ limits and $2m$ products:</p>
${tab(['Limits', 'Products', 'Corners (rough upper limit)', 'Steps on average', 'Most steps in 20 tries'], [['5', '10', '3,003', '2.7', '8'], ['10', '20', '3 · 10⁷', '7.9', '14'], ['20', '40', '4 · 10¹⁵', '22', '49'], ['40', '80', '1 · 10³²', '46', '67'], ['80', '160', '1 · 10⁶⁵', '102', '183']])}
<p>The number of corners explodes. The number of steps grows about as fast as the number of rows: a little more than $m$. This is what people have seen with real models since the 1950s. A walk along the edges is short, although there are more corners than atoms.</p>
<p>For decades nobody could explain the difference between the trap and real life. In 2001 Spielman and Teng found a convincing reason. {{spi}} Take any model, also the worst trap, and shake all its numbers a little, as if they had been measured. The expected number of steps is then small (it grows only like a power of the size). So the traps are like a pencil that stands on its tip: they exist, but the smallest wind destroys them. And real data always have some wind.</p>
<p>There is a lesson in this for the rest of the course. "Bad in the worst case" and "bad in practice" are different statements, and you need both of them. Measure the second one yourself:</p>
<div data-run="2"></div>
<div data-ask="13"></div>` },
  { id: 'inside', lens: 'tech', title: 'Through the middle, and a million times faster', html: R`
<p>The walk is short in practice, and still it goes around the whole body. Must you walk along the outside? In 1979 Khachiyan proved that linear programs can be solved in a number of steps that never explodes, but his method was slow in practice. In 1984 Karmarkar found one that was fast as well. {{kar}} It goes <b>through the inside</b> of the region, on a curve that keeps away from the walls and ends at the best corner. The news was on the front page of the New York Times. Today every good solver has both. For one very large model the inner path is often faster. If you change a small thing and solve again, the simplex method is better, because it can start from the old corner and needs only a few steps.</p>
<p>How much has all this work brought? Bixby, who built solvers for most of his life, kept a planning model with 401,640 rows and solved it with many versions of his software, always on the same computer. {{bix}} The first version of 1988 needs about 30 days. The version of 1997, one and a half hours. The version of 2003, <b>59 seconds</b>. A factor of 43,500, only by better mathematics. The computers became faster in these years too, and this comes on top.</p>
<p>This changes what is a sensible question. A planner of 1988 could ask once a month. You can ask for each rule and each scenario, as you did in R1.</p>
<div data-ask="14"></div>` },
  { id: 'drill5', lens: 'math', title: 'Practice: count the steps', html: R`<div data-drills="20-23"></div>` },
  /* ================= Part 6 ================= */
  { id: 'stigler', lens: 'data', title: 'What does a person need?', html: R`
<p>The machine is open now, and you know how it works, when it stops and how long it takes. Give it a problem with a history.</p>
<p>In 1945 the economist George Stigler asked a simple question: how much does it cost to stay alive? {{sti}} He took a list of 77 foods with their prices of 1939. For each of them he wrote down how many calories, how much protein, calcium, iron and five vitamins <b>one dollar</b> of it brings. And he took the daily minimum for a man, as the scientists of that time saw it.</p>
${tab(['One dollar buys', ...NUT.slice(0, 5)], ['Wheat Flour (Enriched)', 'Milk', 'Cabbage', 'Liver (Beef)', 'Navy Beans (Dried)'].map(n => { const f = FOOD.find(q => q.n === n); return [f.n, ...f.v.slice(0, 5).map((v, i) => fmt(v, i === 0 || i === 2 ? 1 : 0))]; }).concat([['<b>Needed per day</b>', ...MINI.slice(0, 5).map((v, i) => `<b>${fmt(v, i === 2 ? 1 : 0)}</b>`)]]))}
<p>(Calories in thousands, protein in grams, calcium in grams, iron in milligrams, vitamin A in thousand units.) Now the model. $x_j$ is the number of dollars per day for food $j$. The goal: as few dollars as possible. For each of the 9 nutrients one row: together at least the minimum.</p>
$$\min \sum_{j=1}^{77} x_j \qquad\text{with}\qquad \sum_{j=1}^{77} a_{ij}\,x_j \ge b_i \quad (i = 1, \dots, 9), \qquad x_j \ge 0$$
<p>In 1945 there was no method for this. Stigler wrote that there seemed to be no direct way to find the minimum. He threw out foods that were clearly worse than others, tried combinations of the rest, and found a diet for 39.93 dollars a year. He did not know how far it was from the best one.</p>
<p>One remark before we continue. It is a mathematical question, and not advice. The list of needs is 80 years old, it covers only nine nutrients, and nobody would like to eat like this. But it has the same form as the mixture of animal feed, of steel, of gasoline or of coffee, and there it is used every day.</p>
<div data-ask="15"></div>` },
  { id: 'clerks', lens: 'data', title: 'Nine people, 120 days', html: R`
<p>In the autumn of 1947, the new simplex method needed a test. Nine clerks with mechanical desk calculators solved Stigler's problem, and it took about 120 working days. {{dan90}} The result was 39.69 dollars. Stigler's guess was only 24 cents too high, a very good piece of intuition.</p>
<p>You need about a second:</p>
<div data-run="3"></div>
${tab(['Food', 'Dollars per year', 'Amount per year'], EAT.map(({ f, x }) => [f.n, fmt(x * YEAR, 2), `${fmt(x * YEAR * 100 / f.p, 0)} × ${f.u}`]))}
<p>Together this is ${fmt(OPT.cost * YEAR, 2)} dollars, with only ${EAT.length} of 77 foods. Now you know why: there are 9 rows, so there are at most 9 positive numbers. Here even ${9 - EAT.length} of the slack variables are positive, because there is more than enough ${NUT.filter((_, i) => !OPT.price[i]).map(low).join(', ').replace(/, ([^,]*)$/, ' and $1')}. So five foods remain for the five rows that are tight.</p>
<p>The shadow prices tell what one more unit of a nutrient would cost. For iron: zero. This diet has five times the iron that is needed, so nobody has to look for it.</p>
<div data-fig="diet"></div>
<div data-ask="16"></div>` },
  { id: 'taste', lens: 'sc', title: 'Five hundred gallons of vinegar', html: R`
<p>In the early 1950s Dantzig wanted to use the method for his own table. He took more than 500 foods and a computer, and because the cheapest diet is not very nice, he changed the goal: make people feel full. He measured it by the weight of a food minus its water. Then he asked the computer for his menu. {{dan90}}</p>
<p>The first answer contained 500 gallons of vinegar. In the data, the water content of vinegar was 0. So for the computer, vinegar was the perfect food. One wrong zero in a table of thousands of numbers. He took vinegar off the list.</p>
<p>The second answer was 200 bouillon cubes a day. Nobody had said that so much salt is not possible, so he wrote an <b>upper limit</b> of 3. This, he says, is how upper limits for variables came into linear programming. The third answer was two pounds of bran a day, which needed another limit. Then came molasses.</p>
<p>The story is funny, and it is the most useful page of this lesson, because the same three things happen in every project.</p>
<p><b>The solver searches for mistakes in your data.</b> Among 500 foods it finds the only one with a wrong number, because the wrong number makes it look like a miracle. A person who chooses by hand would never have noticed it. So if a solution contains something extreme, check this line of the data first.</p>
<p><b>Rules that everybody knows are not in the model.</b> Nobody tells you about the salt, because it is obvious. And so <b>you need several rounds.</b> Show the solution to somebody who knows the matter. He laughs, and says why, and then you write down the next rule. When nobody laughs any more, you are finished.</p>
<div data-ask="17"></div>
<div data-essay="1"></div>` },
  { id: 'drill6', lens: 'math', title: 'Practice: mixtures', html: R`<div data-drills="24-28"></div>` },
  /* ================= Part 7 ================= */
  { id: 'drag', lens: 'math', title: 'Pull at the borders', html: R`
<p>The vinegar was a wrong number that everybody could see. Most wrong numbers in your data are small and invisible.</p>
<p>Your data are never exact, so you must ask how much they may change before the <b>plan</b> changes. You can feel the answer with your hands. Pull the borders of the region, and turn the money line.</p>
<div data-fig="region"></div>
<p>You have probably felt that two kinds of changes behave quite differently.</p>
<p><b>If a price changes</b>, the region stays, and only the money line turns. The best corner stays the same for a long time, and then it jumps to a neighbor. In the last line of the dictionary: as long as no coefficient becomes positive, nothing changes.</p>
<p><b>If a limit changes</b>, the corner moves with the border. The numbers of the plan change at once, but the list of the basic variables stays the same for a while: still both bags, still both machines full. In the dictionary: as long as no constant becomes negative.</p>
<p>For our workshop with $c$ hours of cutting, the constants are $x = 30 - \frac{1}{2}(c - 90)$ and $y = 20 + \frac{1}{2}(c - 90)$. Where do the $\frac12$ come from? From the last dictionary, the column of $s$, with turned signs. Both stay at least 0 for $50 \le c \le 150$. You found this range in R0 by hand. Now it stands in the table, for every limit and every price.</p>
<p>A solver can print these ranges. But remember the advice from R1: they are valid if <b>one</b> number changes, while in real life ten numbers change at once. Then solve again.</p>
<div data-ask="18"></div>
<div data-run="4"></div>` },
  { id: 'ties', lens: 'math', title: 'More than one winner', html: R`
<p>Suppose that a daypack brings 600, like the travel bag. The last dictionary then ends with</p>

$$z = 30{,}000 + 0 \cdot s - 300t$$
<p>A zero in the last line. Letting $s$ grow does not bring anything, and it does not cost anything. So you can walk to the neighbor and have the same money: (50, 0) in place of (30, 20). Test it: 50 daypacks bring 30,000, and 30 daypacks with 20 travel bags bring $18{,}000 + 12{,}000$, the same. And all mixtures between them are just as good (R0).</p>
<p>This is very common, and solvers do not tell you. They show the corner where they happened to stop. Two different solvers, or the same one after an update, can show two different "optimal" plans. Your boss sees two plans and thinks that one of them must be wrong. Look for zeros in the last line, the [[reduced cost::How much the goal changes if one unit of a variable that is 0 is forced into the plan. The coefficient in the last line of the dictionary]] of the variables. If you find one, there is a choice, and you can make it with a second goal: among all best plans, take the one with the least stock, or the one that is most similar to last month.</p>
<div data-ask="19"></div>` },
  { id: 'digits', lens: 'tech', title: 'What "optimal" means in a computer', html: R`
<p>We have spoken of "zero" and "negative" as if a computer could see the difference. But it calculates with about 16 digits, and after a thousand steps small errors have collected (T13). So a solver works with tolerances. HiGHS accepts a rule as met if it is broken by less than 0.0000001. Usually you never notice this. You notice it if your model has very different sizes, such as a budget of 80,000,000,000 in one row and a share of 0.00002 in another. Then 0.0000001 can be a lot.</p>
<p>Three simple rules avoid nearly all trouble:</p>
<ul><li>Choose units so that most numbers lie between 0.001 and 10,000. Million VND and not VND.</li><li>Do not write "infinity" as 999,999,999. If there is no limit, leave the limit out. If you need a large number, take the smallest one that is surely enough.</li><li>Never test a result with <code>==</code>. A stock of 0.00000003 is zero. Round it before you print it, and before you decide something with it.</li></ul>
<p>And one more thing for your reports: 21.3333333 desks is not more exact than 21. The demand in your model is a forecast with an error of 10%. The solver has calculated a wrong number very precisely.</p>
<div data-ask="20"></div>` },
  { id: 'report', lens: 'sc', title: 'Explain the machine', html: R`
<p>You will not have to explain dictionaries to a manager. But sooner or later somebody asks: "How can you be sure that there is nothing better? Have you tried everything?" The honest answer is no, and it is a good answer.</p>
<p>Look back at your whole walk. You never compared all corners, and you did not have to. The last line of the dictionary spoke about all plans at once. Try to say this in words that a manager understands.</p>
<div data-essay="2"></div>` },
  { id: 'drill7', lens: 'math', title: 'Practice: how far?', html: R`<div data-drills="29-32"></div>` }],
  mine: [[R`Explain it`, R`Explain to a friend how somebody can know that he stands on the highest point without having visited every other one. Use the workshop with two bags and the sentence about unused hours.`], [R`Use it`, R`Take the model of your own week from R1, or a small one with two decisions. Do the first step of the simplex method by hand: which decision enters, how far can it grow, and what becomes zero?`], [R`Doubt it`, R`A solver gives you a plan with one extreme number, such as 500 gallons of vinegar. Write down, in order, what you check before you change anything in the model.`]],
  asks: [
    { q: 'In the plan 20 daypacks and 10 travel bags, how large is $s$, the unused time of the cutting machine?', num: 40, tol: .01, hint: '$s = 90 - x - 3y$', why: '$90 - 20 - 30 = 40$ hours.' },
    { q: 'A model has 6 limits and 40 products, and all numbers are at least 0. How many different products does a best corner contain at most?', num: 6, tol: .01, hint: 'As many basic variables as rows.', why: 'There are 6 basic variables. Some of them can even be slack variables, so 6 is the maximum.' },
    { q: 'In corner A, $x$, $t$ and $u$ are zero. In corner B, $x$, $t$ and $y$ are zero. What happens on the way from A to B?', opts: [['$u$ grows, and $y$ falls to zero', '$x$ and $t$ stay zero all the way.'], ['$x$ grows, and $t$ falls to zero', 'Both are zero in A and in B.'], ['$y$ grows, and $u$ falls to zero', 'It is the other way round.']] },
    { q: 'The last line of a dictionary is $z = 120 + 3x - 5s + 8y$. Which variables would improve the plan if they grew?', opts: [['$x$ and $y$', 'Their coefficients are positive.'], ['Only $y$', '$y$ has the largest coefficient, but $x$ helps as well.'], ['$s$', 'With each unit of $s$ you lose 5.']] },
    { q: '$s = 60 - 4y$, $t = 30 + 2y$, $u = 50 - 5y$. $y$ enters. How large does it become?', num: 10, tol: .01, hint: '60/4 and 50/5. The line with a plus does not limit.', why: 'The quotients are 15 and 10. At 10, $u$ is zero and leaves the basis.' },
    { q: 'After the first step, why does a daypack bring only 200 and not 400?', opts: [['It takes cutting time away from the travel bags', 'One hour is a third of a travel bag, worth 200.'], ['The price has fallen', 'The price is the same.'], ['It needs two hours of sewing', 'The sewing machine still has free hours here.']] },
    { q: 'The last line is $z = 500 - 2s - 3x$. A colleague finds a plan with $z = 510$. What do you say?', opts: [['It must break a limit', 'With all numbers at least 0, $z$ is at most 500.'], ['The method has stopped too early', 'The line is true for all plans.'], ['It could be a corner that is not a neighbor', 'The proof does not speak about neighbors at all.']] },
    { q: 'In the last dictionary of the jams, all three slack variables are zero. What does that mean?', opts: [['All three machines are completely used', 'And each of them has a shadow price that is not zero here.'], ['The plan is not allowed', 'It is allowed. Nothing is left, that is all.'], ['There are other best plans', 'You would see a zero in the last line.']] },
    { q: 'In a tableau, the goal stands in the last row with a minus sign. When does the program stop?', opts: [['When no number in this row is negative', 'Then no variable brings anything any more.'], ['When all numbers in this row are negative', 'At the beginning they usually are.'], ['When the right side is zero', 'The right side holds the plan.']] },
    { q: 'Phase one ends with $r = 7$ as the smallest possible value. What do you know?', opts: [['No plan can meet all rules, and at least 7 units are missing', 'This is a proof, because the solver has minimized $r$.'], ['The plan costs 7', '$r$ measures how much a rule is broken, not money.'], ['You must choose another starting corner', 'The result does not depend on the start.']] },
    { q: 'How do you see in a dictionary that the profit can grow forever?', opts: [['A variable with a positive coefficient in the last line has no minus sign in any other line', 'Nothing falls when it grows.'], ['The last line has only positive coefficients', 'The ratio test can still stop each of them.'], ['A constant is zero', 'This is a degenerate corner.']] },
    { q: 'What happens in a step in which the smallest quotient is 0?', opts: [['Two names are exchanged, and plan and money stay the same', 'You describe the same point with another list.'], ['The method stops', 'It continues with the new dictionary.'], ['The money falls', 'It can never fall.']] },
    { q: 'How many steps does the trap need in 10 dimensions?', num: 1023, tol: .01, hint: '$2^{10} - 1$', why: '$1{,}024 - 1$: all corners, one after the other.' },
    { q: 'What did Spielman and Teng show?', opts: [['The slow examples disappear if you change the data by a tiny random amount', 'So it is very unlikely to meet one in practice.'], ['The simplex method is always fast', 'The trap of Klee and Minty is still true.'], ['Random models are the hardest ones', 'They are the easy ones.']] },
    { q: 'You solve the same model every hour with slightly new demand. Which method is a good choice?', opts: [['The simplex method, started from the last corner', 'A few exchanges are enough.'], ['The inner path, from the beginning', 'It cannot use the old solution well.'], ['Testing all corners', 'There are too many.']] },
    { q: 'What is $a_{ij}$ in the diet model?', opts: [['The amount of nutrient $i$ that one dollar of food $j$ brings', 'So $a_{ij}x_j$ is what you get from this food.'], ['The price of food $j$', 'It is hidden in "one dollar of it".'], ['The need of nutrient $i$', 'This is $b_i$.']] },
    { q: 'Why has iron the shadow price 0 in the cheapest diet?', opts: [['There is more than enough of it already', 'One more milligram as a requirement changes nothing.'], ['Iron is not important', 'It is important, but it comes for free with the beans and the flour.'], ['Iron is not in the model', 'It has a row of its own.']] },
    { q: 'A solution says: "Buy 40 tons of screws from supplier 7." All others get nothing. What do you check first?', opts: [['The price and the unit of supplier 7 in the data', 'Perhaps it is the price of 1,000 screws in place of one, or a missing zero.'], ['Whether the solver works', 'It usually does.'], ['Whether supplier 7 has a warehouse', 'This is a good question for later.']] },
    { q: 'You raise the price of a product a little. The solver shows the same plan, but more money. Why?', opts: [['The best corner is still the same', 'Only the money line has turned a little.'], ['The solver has ignored the change', 'The money has changed.'], ['The product is not in the plan', 'Then the money would not change either.']] },
    { q: 'The last line is $z = 90 - 4s + 0 \\cdot x - 2t$. What does the zero tell you?', opts: [['There may be other best plans with $x > 0$', 'You can go there without losing money.'], ['$x$ is not allowed', 'It is just 0 at the moment.'], ['There is no best plan', 'There may be many.']] },
    { q: 'A solver reports a stock of −0.00000004. What do you do?', opts: [['Treat it as 0 and round before you go on', 'It is inside the tolerance.'], ['Report an error in the model', 'It is a rounding error of the computer.'], ['Order 0.00000004 pieces', 'No comment.']] }],
  essays: [
    { q: 'Describe the simplex method to a friend who likes hiking but no mathematics. 70 to 120 words. Say where he starts, how he chooses the way, when he stops, and why this works although he sees only a few meters.', min: 38, answer: R`<p>Imagine a huge cut stone with flat sides, and you stand on one of its corners in thick fog. You want to go to the highest point.</p><p>From your corner, some edges lead away. You feel with your foot which of them go up. You take the one that seems steepest and follow it to the next corner. There you feel again. When no edge goes up any more, you stop.</p><p>Why is this the highest point of the whole stone and not only of the neighborhood? Because the stone has no holes and no valleys. If there were a higher point somewhere, the straight way to it would go up from where you stand, and one of your edges would go up as well.</p>`, points: ['You used corners and edges, not formulas.', 'You said how the next edge is chosen.', 'You said when he stops.', 'You gave the reason: no valleys, so the best of the neighborhood is the best of all.'] },
    { q: 'You have made a model for the feed of 2,000 pigs or for the mixture of a cleaning product, as you like. The first solution contains one ingredient in an extreme amount. Write to the expert, 60 to 110 words: show what the computer says, and ask him the questions that help you most.', min: 34, answer: R`<p>Hi Lan, the computer has made its first proposal for the cleaner. Please do not mix it! It wants 70% citric acid, because this is the cheapest ingredient that dissolves lime.</p><p>I am sure that you are smiling now. Could you tell me why it is not possible? Is there a highest amount for the acid, for the skin, for the bottles, or because it does not dissolve? If you give me a number, I will write it down as a rule.</p><p>And please have a look at the price in my list, 0.8 dollars per kilogram. Is this the right unit? The computer likes nothing more than my mistakes.</p>`, points: ['You presented the result as a question, not as a recommendation.', 'You asked for a limit as a number and for its reason.', 'You asked him to check the data of exactly this ingredient.', 'The tone invites him to laugh and to help.'] },
    { q: 'A manager asks: "There are millions of possible plans. How can you know that this one is the best? Did you try them all?" Answer in 60 to 110 words, without technical words.', min: 34, answer: R`<p>No, nobody can try them all. We use something better: a proof.</p><p>Together with the plan, the computer gives us a value for each hour of our machines and for each board. With these values we can check any other plan. Every product uses hours and boards, and for each product they are worth at least as much as the product brings. So no other plan can bring more than all our hours and boards are worth together, and that is exactly what this plan brings.</p><p>You can check it with a pocket calculator, it is half a page. What the proof does not say is whether our forecast is right.</p>`, points: ['You said no, honestly.', 'You explained that there is a proof that does not need all plans.', 'You connected it with the value of hours or material.', 'You named what the proof does not cover: the data.'] }],
  runs: [
    { task: 'The heart of the method is one exchange. The table holds the workshop: rows for cutting, sewing and the goal, columns $x, y, s, t$ and the right side. Complete <code>pivot</code>: divide the row, then clean the column in all other rows. Then make the two steps of the lesson.', start: NP + R`
def pivot(T, i, j):
    """make column j to 0 0 .. 1 .. 0, with the 1 in row i"""
    T[i] = 
    for h in range(len(T)):
        if h != i:
            T[h] = 

np.set_printoptions(suppress=True)
#               x     y  s  t   right side
T = np.array([[ 1,    3, 1, 0,  90],
              [ 2,    2, 0, 1, 100],
              [-400, -600, 0, 0,  0]], float)

pivot(T, 0, 1)            # y enters, row 0 (cutting) is full first
print(T.round(2), "\n")
pivot(T, 1, 0)            # x enters, row 1
print(T.round(2))`, check: R`
assert T.shape == (3, 5) and abs(T[2, 4] - 24000) < 1e-6, "The corner on the lower right is the money: 24000 at the end. Subtract from row h the row i, times the number T[h, j]."
assert np.allclose(T[:2, 4], [20, 30]), "The right side is the plan: y = 20 and x = 30."
assert np.allclose(T[2, 2:4], [100, 150]), "The last row must show the prices 100 and 150."`, hint: '<code>T[i] / T[i, j]</code>, and <code>T[h] - T[h, j] * T[i]</code>.', answer: NP + PIVOT + R`
np.set_printoptions(suppress=True)
#               x     y  s  t   right side
T = np.array([[ 1,    3, 1, 0,  90],
              [ 2,    2, 0, 1, 100],
              [-400, -600, 0, 0,  0]], float)

pivot(T, 0, 1)            # y enters, row 0 (cutting) is full first
print(T.round(2), "\n")
pivot(T, 1, 0)            # x enters, row 1
print(T.round(2))`, done: 'It is the elimination of T13, only with a choice of the pivot that follows the money. In the last row stand 100 and 150, the prices of the hours.' },
    { task: 'The whole method. Two lines are missing: which column enters, and the quotients. Test it with the bags and the jams. Then with a model of your own.', start: NP + SIMPLEX.replace('j = T[m, :-1].argmin()                      # the largest gain', 'j =                                         # the most negative number in the last row').replace('ratio = [T[i, -1] / T[i, j] if T[i, j] > 1e-9 else np.inf for i in range(m)]', 'ratio = [                   if T[i, j] > 1e-9 else np.inf for i in range(m)]') + R`
bags = simplex(np.array([[1, 3], [2, 2]]), np.array([90, 100]), np.array([400, 600]))
jams = simplex(np.array([[0, 1, 2], [2, 2, 0], [1, 1, 1]]), np.array([6, 16, 10]), np.array([4, 5, 3]))
print(bags)
print(jams)`, check: R`
assert np.allclose(bags[0], [30, 20]) and bags[2] == 2, "The bags need 2 steps and end at (30, 20)."
assert np.allclose(jams[0], [6, 2, 2]) and jams[2] == 3, "The jams need 3 steps and end at (6, 2, 2)."
from scipy.optimize import linprog
rng = np.random.default_rng(7)
for _ in range(20):
    A, b, c = rng.integers(1, 9, (4, 6)), rng.integers(10, 99, 4), rng.integers(1, 20, 6)
    assert abs(simplex(A, b, c)[1] + linprog(-c, A_ub=A, b_ub=b).fun) < 1e-6, "On a random model your method and the solver do not agree."`, hint: '<code>T[m, :-1].argmin()</code>, and right side divided by the entry: <code>T[i, -1] / T[i, j]</code>.', answer: NP + SIMPLEX + R`
bags = simplex(np.array([[1, 3], [2, 2]]), np.array([90, 100]), np.array([400, 600]))
jams = simplex(np.array([[0, 1, 2], [2, 2, 0], [1, 1, 1]]), np.array([6, 16, 10]), np.array([4, 5, 3]))
print(bags)
print(jams)`, done: 'The check has compared your program with HiGHS on 20 random models. They agree each time. You have written a solver.' },
    { task: 'Measure the walk. The trap of Klee and Minty is ready. Write the random model: <code>A</code> with <code>m</code> rows and <code>2m</code> columns of numbers from 1 to 19, <code>b</code> from 100 to 999, <code>c</code> from 10 to 99. Then compare both tables.', start: NP + SIMPLEX + R`
def trap(n):
    A = np.array([[2 * 10**(i - j) if j < i else int(i == j) for j in range(n)] for i in range(n)], float)
    return A, np.array([100.0**i for i in range(n)]), np.array([10.0**(n - 1 - j) for j in range(n)])

rng = np.random.default_rng(1)
def normal(m):
    A = 
    b = 
    c = 
    return A, b, c

print("trap:    size  steps")
for n in [2, 4, 6, 8]:
    print(f"        {n:5} {simplex(*trap(n))[2]:6}")
print("normal:  size  average  most")
for m in [5, 10, 20, 40]:
    steps = [simplex(*normal(m))[2] for _ in range(20)]
    print(f"        {m:5} {np.mean(steps):8.1f} {max(steps):5}")`, check: R`
A, b, c = normal(6)
assert A.shape == (6, 12) and b.shape == (6,) and c.shape == (12,), "A has m rows and 2m columns. b has m numbers, c has 2m."
assert A.min() >= 1 and A.max() <= 19 and b.min() >= 100 and c.min() >= 10, "rng.integers(low, high, shape): the upper end is not included."`, hint: '<code>rng.integers(1, 20, (m, 2 * m))</code>', answer: NP + SIMPLEX + R`
def trap(n):
    A = np.array([[2 * 10**(i - j) if j < i else int(i == j) for j in range(n)] for i in range(n)], float)
    return A, np.array([100.0**i for i in range(n)]), np.array([10.0**(n - 1 - j) for j in range(n)])

rng = np.random.default_rng(1)
def normal(m):
    A = rng.integers(1, 20, (m, 2 * m))
    b = rng.integers(100, 1000, m)
    c = rng.integers(10, 100, 2 * m)
    return A, b, c

print("trap:    size  steps")
for n in [2, 4, 6, 8]:
    print(f"        {n:5} {simplex(*trap(n))[2]:6}")
print("normal:  size  average  most")
for m in [5, 10, 20, 40]:
    steps = [simplex(*normal(m))[2] for _ in range(20)]
    print(f"        {m:5} {np.mean(steps):8.1f} {max(steps):5}")`, done: 'The trap doubles with each new dimension. The normal models hardly notice their size. (Here every product uses every machine. The models in the text have more empty places, and need a few more steps.)' },
    { files: 1, task: 'The diet of 1939. Give the model to the solver: smallest cost, and at least the need of each nutrient. The solver knows only <code><=</code>, so turn the signs. Then read the five foods and the prices of the nutrients.', start: R`import numpy as np
import pandas as pd
from scipy.optimize import linprog

foods = pd.read_csv("foods.csv").set_index("food")
nutrients = ["calories", "protein", "calcium", "iron", "vitA", "B1", "B2", "niacin", "vitC"]
need = np.array([3, 70, 0.8, 12, 5, 1.8, 2.7, 18, 75])
A = foods[nutrients].to_numpy().T               # 9 rows, 77 columns: what one dollar brings

r = linprog(np.ones(77), A_ub=   , b_ub=   )

per_year = pd.Series(r.x * 365.25, foods.index)
print(per_year[per_year > 0].round(2))
print("dollars a year:", round(r.fun * 365.25, 2))
print()
got = A @ r.x / need
price = -r.ineqlin.marginals * 100              # cents for one more unit
for n, g, p in zip(nutrients, got, price):
    print(f"{n:9} {g:5.2f} x the need    {p:6.3f} cents")`, check: R`
assert r.status == 0, "No solution found. Need: A @ x >= need. With turned signs: -A @ x <= -need."
assert abs(r.fun * 365.25 - 39.69) < 0.01, "The best diet costs 39.69 dollars a year."`, hint: '<code>A_ub=-A, b_ub=-need</code>', answer: R`import numpy as np
import pandas as pd
from scipy.optimize import linprog

foods = pd.read_csv("foods.csv").set_index("food")
nutrients = ["calories", "protein", "calcium", "iron", "vitA", "B1", "B2", "niacin", "vitC"]
need = np.array([3, 70, 0.8, 12, 5, 1.8, 2.7, 18, 75])
A = foods[nutrients].to_numpy().T               # 9 rows, 77 columns: what one dollar brings

r = linprog(np.ones(77), A_ub=-A, b_ub=-need)

per_year = pd.Series(r.x * 365.25, foods.index)
print(per_year[per_year > 0].round(2))
print("dollars a year:", round(r.fun * 365.25, 2))
print()
got = A @ r.x / need
price = -r.ineqlin.marginals * 100              # cents for one more unit
for n, g, p in zip(nutrients, got, price):
    print(f"{n:9} {g:5.2f} x the need    {p:6.3f} cents")`, done: '39.69 dollars, the same number that nine clerks found in 1947 after 120 working days. Your computer needed a few thousandths of a second.' },
    { task: 'How far can the hours of the cutting machine move? Solve the workshop again for many values of <code>hours</code>, and print the plan, the money and the value of the next hour. Where does the list of the two bags change?', start: NP + R`from scipy.optimize import linprog

def workshop(hours):
    r = linprog([-400, -600], A_ub=[[1, 3], [2, 2]], b_ub=[hours, 100])
    return r.x, -r.fun

print("hours   daypacks  travel bags     money   next hour")
for hours in range(30, 181, 15):
    x, money = workshop(hours)
    more = 
    print(f"{hours:5} {x[0]:10.1f} {x[1]:12.1f} {money:9.0f} {more:11.0f}")`, check: R`
assert more == 0 or abs(more) < 1e-6, "At 180 hours one more hour brings nothing."
x, money = workshop(90)
assert abs(workshop(91)[1] - money - 100) < 1e-6
import builtins
assert "400" in out and "100" in out, "The value of the next hour is workshop(hours + 1)[1] - money."`, hint: '<code>workshop(hours + 1)[1] - money</code>', answer: NP + R`from scipy.optimize import linprog

def workshop(hours):
    r = linprog([-400, -600], A_ub=[[1, 3], [2, 2]], b_ub=[hours, 100])
    return r.x, -r.fun

print("hours   daypacks  travel bags     money   next hour")
for hours in range(30, 181, 15):
    x, money = workshop(hours)
    more = workshop(hours + 1)[1] - money
    print(f"{hours:5} {x[0]:10.1f} {x[1]:12.1f} {money:9.0f} {more:11.0f}")`, done: 'Below 50 hours only daypacks, above 150 only travel bags, between them both. The value of an hour falls in steps: 400, 100, 0. This is a stair, and each stair is one basis.' }],
  drills: [
    /* Part 1: 0-4 */
    { s: 'What is left?', make: r => { const a = [r.int(1, 6), r.int(1, 6), r.int(1, 6)], x = [r.int(0, 30), r.int(0, 30), r.int(0, 30)], u = sum(a.map((v, i) => v * x[i])), s = r.int(0, 80); return { q: `The limit is $${a[0]}x + ${a[1]}y + ${a[2]}z + s = ${u + s}$. The plan is $(${x.join(', ')})$. How large is the slack $s$?`, num: s, tol: .01, hint: 'Solve the equation for $s$.', steps: [`$${u + s} - ${a.map((v, i) => `${v} \\cdot ${x[i]}`).join(' - ')} = ${s}$`] }; } },
    { s: 'Count the possible bases', make: r => { const m = r.int(2, 5), n = r.int(2, 5), C = (a, b) => { let v = 1; for (let i = 1; i <= b; i++) v = v * (a - b + i) / i; return Math.round(v); }; return { q: `A model has ${m} limits and ${n} products. In how many ways can you choose the variables that are zero?`, num: C(m + n, n), tol: .01, hint: `${m + n} unknowns with the slack variables. Choose ${n} of them.`, steps: [`$\\binom{${m + n}}{${n}} = ${C(m + n, n)}$`] }; } },
    { s: 'Find the corner', make: r => { const x = r.int(1, 12), y = r.int(1, 12); let a, b, c, d; do { a = r.int(1, 4); b = r.int(1, 4); c = r.int(1, 4); d = r.int(1, 4); } while (a * d === b * c); return { q: `$${a}x + ${b}y + s = ${a * x + b * y}$ and $${c}x + ${d}y + t = ${c * x + d * y}$. Set $s = t = 0$. What is $y$?`.replace(/\$1([xy])/g, '$$$1').replace(/ 1([xy])/g, ' $1'), num: y, tol: .01, hint: 'Two equations with two unknowns.', steps: [`$y = \\frac{${a} \\cdot ${c * x + d * y} - ${c} \\cdot ${a * x + b * y}}{${a} \\cdot ${d} - ${b} \\cdot ${c}} = ${y}$`, `Then $x = ${x}$`] }; } },
    { s: 'At most how many products?', make: r => { const m = r.int(3, 20), n = r.int(30, 900), d = r.int(0, 3); return { q: `A factory has ${n} products and ${m} machines. In addition there ${d === 1 ? 'is' : 'are'} ${d} ${d === 1 ? 'other limit' : 'other limits'}. How many products are made at most in a best corner?`, num: Math.min(m + d, n), tol: .01, hint: 'One basic variable for each row.', steps: [`Rows: $${m} + ${d} = ${m + d}$`, `At most ${Math.min(m + d, n)} positive numbers`] }; } },
    { s: 'Is this crossing allowed?', make: r => { const a = r.int(1, 4), b = r.int(1, 4), c = r.int(1, 4), d = r.int(1, 4), p = r.int(2, 9) * a * c, q = r.int(2, 9) * a * c, k = r.int(0, 1); const x = k ? p / a : q / c, s = k ? q - c * x : p - a * x; return { q: `$${a}x + ${b}y + s = ${p}$ and $${c}x + ${d}y + t = ${q}$. Set $y = 0$ and $${k ? 's' : 't'} = 0$. How large is $${k ? 't' : 's'}$? (If it is negative, the point is outside.)`.replace(/\$1([xy])/g, '$$$1').replace(/ 1([xy])/g, ' $1'), num: s, tol: .01, hint: 'First calculate $x$ from the equation without a slack.', steps: [`$x = ${plain(x, x % 1 ? 2 : 0)}$`, `$${k ? 't' : 's'} = ${k ? q : p} - ${k ? c : a} \\cdot ${plain(x, x % 1 ? 2 : 0)} = ${plain(s, s % 1 ? 2 : 0)}$`] }; } },
    /* Part 2: 5-9 */
    { s: 'Who enters?', make: r => { const n = ['x', 'y', 's', 't'], c = []; while (c.length < 4) { const v = r.int(-9, 12); if (v && !c.includes(v)) c.push(v); } if (Math.max(...c) < 0) c[2] = 5; const j = c.indexOf(Math.max(...c)); return { q: `The last line is $z = ${r.int(1, 9) * 100}${c.map((v, i) => ` ${v < 0 ? '-' : '+'} ${Math.abs(v) === 1 ? '' : Math.abs(v)}${n[i]}`).join('')}$. By how much does the money grow for each unit of the variable that enters by the usual rule?`, num: c[j], tol: .01, hint: 'The largest positive coefficient.', steps: [`$${n[j]}$ enters, with $${c[j]}$ per unit`] }; } },
    { s: 'The smallest quotient', make: r => { const a = [r.int(1, 6), r.int(1, 6), r.int(1, 6)], b = a.map(v => v * r.int(2, 20)), k = r.int(0, 2), o = r.int(1, 6), L = ['s', 't', 'u'], q = b.map((v, i) => v / a[i]), sg = [1, 1, 1]; sg[k] = -1; const ok = [0, 1, 2].filter(i => i !== k), m = Math.min(...ok.map(i => q[i])); return { q: `$x$ enters. ${L.map((l, i) => `$${l} = ${b[i]} ${sg[i] > 0 ? '-' : '+'} ${a[i] === 1 ? '' : a[i]}x$`).join(', ')}. How large does $x$ become?`, num: m, tol: .01, hint: 'A line with a plus does not limit.', steps: [`Quotients: ${ok.map(i => `$${b[i]}/${a[i]} = ${q[i]}$`).join(', ')}. $${L[k]}$ grows`, `$x = ${m}$`] }; } },
    { s: 'The money after the step', make: r => { const z = r.int(0, 9) * 100, c = r.int(2, 30), x = r.int(2, 25); return { q: `$z = ${z} + ${c}x - ${r.int(1, 9)}s$. The variable $x$ enters and grows to ${x}. What is $z$ after the step?`, num: z + c * x, tol: .01, hint: '$s$ stays zero.', steps: [`$${z} + ${c} \\cdot ${x} = ${z + c * x}$`] }; } },
    { s: 'Solve for the new one', make: r => { const a = r.int(2, 6), b = a * r.int(2, 15), c = a * r.int(1, 5), k = r.int(0, 1); return { q: `$s = ${b} - ${c}x - ${a}y$. $y$ enters, $s$ leaves. Write the line for $y$. ${k ? 'What is its constant?' : 'What is the coefficient of $x$ in it? (With its sign.)'}`, num: k ? b / a : -c / a, tol: .01, hint: `Solve for $y$: divide by ${a}.`, steps: [`$${a}y = ${b} - ${c}x - s$`, `$y = ${b / a} - ${c / a === 1 ? '' : c / a}x - \\frac{1}{${a}}s$. ${k ? `The constant is ${b / a}` : `The coefficient of $x$ is ${plain(-c / a)}`}`] }; } },
    { s: 'The new coefficient in the goal', make: r => { const a = r.int(2, 5), p = r.int(2, 12) * a, c = r.int(5, 40), e = r.int(1, 5); return { q: `$z = ${c}x + ${p}y$, and $y = ${r.int(3, 20)} - ${e === 1 ? '' : `\\frac{${e}}{${a}}`}${e === 1 ? `\\frac{1}{${a}}` : ''}x - \\frac{1}{${a}}s$. Put $y$ into $z$. What is the new coefficient of $x$?`, num: c - p * e / a, tol: .01, hint: 'The old coefficient, minus what $x$ takes away from $y$.', steps: [`$${c} - ${p} \\cdot \\frac{${e}}{${a}} = ${plain(c - p * e / a, (p * e / a) % 1 ? 2 : 0)}$`] }; } },
    /* Part 3: 10-14 */
    { s: 'Is it finished?', make: r => { const c = Array.from({ length: 4 }, () => r.int(-9, 4) || -1), n = ['x', 's', 't', 'u'], k = c.filter(v => v > 0).length; return { q: `$z = ${r.int(2, 90) * 10}${c.map((v, i) => ` ${v < 0 ? '-' : '+'} ${Math.abs(v) === 1 ? '' : Math.abs(v)}${n[i]}`).join('')}$. How many variables could still improve the plan? (0 means: finished.)`, num: k, tol: .01, hint: 'Count the positive coefficients.', steps: [k ? `Positive: ${n.filter((_, i) => c[i] > 0).map(v => `$${v}$`).join(', ')}` : 'All are negative: this is the best plan', `${k}`] }; } },
    { s: 'Read the shadow price', make: r => { const u = r.int(2, 30), v = r.int(2, 30), z = r.int(10, 99) * 10, h = r.int(2, 9), k = r.int(0, 1); return { q: `The last dictionary ends with $z = ${z} - ${u}s - ${v}t$. $s$ is the slack of the hours, $t$ of the boards. What is the result with ${h} more ${k ? 'boards' : 'hours'}, if the basis stays the same?`, num: z + h * (k ? v : u), tol: .01, hint: 'The coefficient of the slack is the value of one more unit.', steps: [`$${z} + ${h} \\cdot ${k ? v : u} = ${z + h * (k ? v : u)}$`] }; } },
    { s: 'One complete small model', make: r => { for (;;) { const A = [[r.int(1, 4), r.int(1, 4)], [r.int(1, 4), r.int(1, 4)]], b = [r.int(6, 30), r.int(6, 30)], c = [r.int(2, 12), r.int(2, 12)]; let best = 0; const P = [[0, 0], [b[0] / A[0][0], 0], [b[1] / A[1][0], 0], [0, b[0] / A[0][1]], [0, b[1] / A[1][1]]], d = A[0][0] * A[1][1] - A[0][1] * A[1][0]; if (!d) continue; P.push([(b[0] * A[1][1] - A[0][1] * b[1]) / d, (A[0][0] * b[1] - A[1][0] * b[0]) / d]); let w; P.forEach(p => { if (p[0] >= -1e-9 && p[1] >= -1e-9 && A.every((q, i) => q[0] * p[0] + q[1] * p[1] <= b[i] + 1e-9) && c[0] * p[0] + c[1] * p[1] > best + 1e-9) { best = c[0] * p[0] + c[1] * p[1]; w = p; } }); if (!w || w[0] < .01 || w[1] < .01) continue; const t = v => v === 1 ? '' : v; return { q: `$\\max\\; ${c[0]}x + ${c[1]}y$ with $${t(A[0][0])}x + ${t(A[0][1])}y \\le ${b[0]}$, $${t(A[1][0])}x + ${t(A[1][1])}y \\le ${b[1]}$, $x, y \\ge 0$. What is the best value? Two decimals.`, num: best, tol: .006, hint: 'Two steps with dictionaries, or test the corners.', steps: [`Both limits are full: $x = ${plain(w[0], 3)}$, $y = ${plain(w[1], 3)}$`, `$z = ${plain(best, 2)}$`] }; } } },
    { s: 'The number of the program', make: r => { const p = r.int(2, 9), a = r.int(-9, 9), b = r.int(-9, 9), c = p * r.int(1, 6); return { q: `In a tableau, the pivot row (already divided) has the entry ${c / p} in one column. Another row has ${a} in the pivot column and ${b} in that column. What stands there after the pivot step?`, num: b - a * c / p, tol: .01, hint: 'Entry minus (number in the pivot column) times (entry of the pivot row).', steps: [`$${b} - ${a < 0 ? `(${a})` : a} \\cdot ${c / p} = ${plain(b - a * c / p)}$`] }; } },
    { s: 'Two prices prove it', make: r => { const u = r.int(1, 9), v = r.int(1, 9), a = r.int(1, 5), b = r.int(1, 5), c = r.int(1, 5), d = r.int(1, 5), p = r.int(10, 90), q = r.int(10, 90); return { q: `$${a > 1 ? a : ''}x + ${b > 1 ? b : ''}y \\le ${p}$ and $${c > 1 ? c : ''}x + ${d > 1 ? d : ''}y \\le ${q}$. The goal is $\\max\\; ${a * u + c * v}x + ${b * u + d * v}y$. Multiply the limits by ${u} and ${v} and add them. Which upper limit for the goal do you get?`, num: u * p + v * q, tol: .01, hint: 'The left side becomes exactly the goal.', steps: [`Check: $${u} \\cdot ${a} + ${v} \\cdot ${c} = ${a * u + c * v}$`, `$${u} \\cdot ${p} + ${v} \\cdot ${q} = ${u * p + v * q}$`] }; } },
    /* Part 4: 15-19 */
    { s: 'By how much is a rule missed?', make: r => { const a = r.int(1, 5), m = r.int(4, 20), need = m * a + r.int(1, 60); return { q: `$${a > 1 ? a : ''}x \\ge ${need}$ and $x \\le ${m}$. Phase one uses $${a > 1 ? a : ''}x + r \\ge ${need}$ and minimizes $r$. What is the smallest $r$?`, num: need - a * m, tol: .01, hint: 'Make $x$ as large as possible.', steps: [`$${a} \\cdot ${m} = ${a * m}$`, `$r = ${need} - ${a * m} = ${need - a * m}$. Infeasible`] }; } },
    { s: 'No limit, or one?', make: r => { const a = r.int(-4, 4) || 1, b = r.int(-4, 4) || -1, p = r.int(1, 12) * 12, q = r.int(1, 12) * 12, L = [[p, a], [q, b]].filter(v => v[1] < 0).map(v => v[0] / -v[1]); return { q: `$x$ enters. $s = ${p} ${a < 0 ? '-' : '+'} ${Math.abs(a) === 1 ? '' : Math.abs(a)}x$ and $t = ${q} ${b < 0 ? '-' : '+'} ${Math.abs(b) === 1 ? '' : Math.abs(b)}x$. How far can $x$ grow? Write −1, if there is no limit.`, num: L.length ? Math.min(...L) : -1, tol: .01, hint: 'Only lines with a minus stop $x$.', steps: [L.length ? `Quotients: ${L.map(v => plain(v)).join(', ')}` : 'Nothing falls when $x$ grows: unbounded', `${L.length ? plain(Math.min(...L)) : '−1'}`] }; } },
    { s: 'How much can you earn on the way?', make: r => { const z = r.int(1, 30) * 10, c = r.int(2, 15), x = r.int(1, 90) * 10; return { q: `A dictionary is unbounded: $z = ${z} + ${c}x$, and nothing stops $x$. For which $x$ do you reach a money of ${fmt(z + c * x)}?`, num: x, tol: .01, hint: 'Solve for $x$.', steps: [`$${c}x = ${z + c * x} - ${z}$`, `$x = ${x}$`] }; } },
    { s: 'Smallest number first', make: r => { const c = [0, 0, 0, 0, 0].map(() => r.int(-9, 9) || 2); if (Math.max(...c) < 0) c[3] = 4; const j = c.findIndex(v => v > 0) + 1; return { q: `$z = 50${c.map((v, i) => ` ${v < 0 ? '-' : '+'} ${Math.abs(v)}x_${i + 1}`).join('')}$. Which variable enters by the rule of Bland? Write its number.`, num: j, tol: .01, hint: 'The first one with a positive coefficient, not the largest.', steps: [`Positive: ${c.map((v, i) => v > 0 ? `$x_${i + 1}$` : '').filter(Boolean).join(', ')}`, `The smallest number: ${j}`] }; } },
    { s: 'Does the money move?', make: r => { const c = r.int(2, 20), a = r.int(1, 5), b = r.int(1, 5), p = r.int(0, 2) * a * r.int(1, 4), q = b * r.int(1, 9); return { q: `$s = ${p ? p + ' ' : ''}- ${a > 1 ? a : ''}x$, $t = ${q} - ${b > 1 ? b : ''}x$, $z = 80 + ${c}x$. $x$ enters. By how much does $z$ grow in this step?`, num: c * Math.min(p / a, q / b), tol: .01, hint: 'If a constant is 0, the step has the length 0.', steps: [`Quotients: ${p / a} and ${q / b}`, `$${c} \\cdot ${Math.min(p / a, q / b)} = ${c * Math.min(p / a, q / b)}$`] }; } },
    /* Part 5: 20-23 */
    { s: 'Steps in the trap', make: r => { const n = r.int(3, 14), k = r.int(0, 1), v = r.pick([1, 10, 100]); return k ? { q: `The trap in ${n} dimensions needs $2^{${n}} - 1$ steps. A clerk needs ${v} ${v > 1 ? 'minutes' : 'minute'} for a step. How many <b>hours</b> does he work? One decimal.`, num: (2 ** n - 1) * v / 60, tol: .06, hint: 'Steps times minutes, divided by 60.', steps: [`$2^{${n}} - 1 = ${2 ** n - 1}$`, `$${2 ** n - 1} \\cdot ${v}/60 = ${plain((2 ** n - 1) * v / 60, 1)}$`] } : { q: `How many steps does the trap of Klee and Minty need in ${n} dimensions?`, num: 2 ** n - 1, tol: .01, hint: 'All corners except the first.', steps: [`$2^{${n}} - 1 = ${2 ** n - 1}$`] }; } },
    { s: 'A faster method', make: r => { const d = r.int(2, 60), f = r.pick([100, 500, 2000, 10000, 40000]); return { q: `A model needs ${d} days. A new method is ${fmt(f)} times faster. How many <b>minutes</b> does it need now? Two decimals.`, num: d * 1440 / f, tol: .006, hint: 'A day has 1,440 minutes.', steps: [`$${d} \\cdot 1440 / ${f} = ${plain(d * 1440 / f, 2)}$`] }; } },
    { s: 'Steps for a larger model', make: r => { const m = r.int(2, 9) * 100, s = Math.round(m * r.int(10, 25) / 10), f = r.int(2, 10); return { q: `A planning model with ${fmt(m)} rows needs ${fmt(s)} steps. The number of steps grows in proportion to the rows. How many steps do you expect with ${fmt(m * f)} rows?`, num: s * f, tol: .5, hint: `${f} times as many rows.`, steps: [`$${f} \\cdot ${s} = ${s * f}$`] }; } },
    { s: 'Start from the old corner', make: r => { const a = r.int(20, 90) * 10, w = r.int(2, 20), n = r.int(10, 60), t = r.pick([2, 5, 10]); return { q: `Solving from the beginning needs ${a} steps, from the last corner ${w}. A step takes ${t} milliseconds. You solve ${n} scenarios. How many seconds do you save if only the first one starts from the beginning?`, num: (n - 1) * (a - w) * t / 1000, tol: .06, hint: 'The first scenario saves nothing.', steps: [`Saved steps: $${n - 1} \\cdot (${a} - ${w}) = ${(n - 1) * (a - w)}$`, `$\\cdot ${t}/1000 = ${plain((n - 1) * (a - w) * t / 1000, 2)}$ seconds`.replace('$\\cdot', `$${(n - 1) * (a - w)} \\cdot`)] }; } },
    /* Part 6: 24-28 */
    { s: 'What does the mixture contain?', make: r => { const a = r.int(5, 60), b = r.int(5, 60), x = r.int(1, 19) * 5; return { q: `Feed A has ${a}% protein, feed B ${b}%. The mixture is ${x}% A and the rest B. How many percent protein does it have? Two decimals.`, num: (a * x + b * (100 - x)) / 100, tol: .006, hint: 'A weighted mean.', steps: [`$${plain(x / 100, 2)} \\cdot ${a} + ${plain(1 - x / 100, 2)} \\cdot ${b} = ${plain((a * x + b * (100 - x)) / 100, 2)}$`] }; } },
    { s: 'The cheapest mixture of two', make: r => { const a = r.int(30, 60), b = r.int(5, 25), t = r.int(b + 1, a - 1), p = r.int(20, 60), q = r.int(5, 18), x = (t - b) / (a - b); return { q: `Feed A: ${a}% protein, price ${p}. Feed B: ${b}% protein, price ${q}. You need at least ${t}% protein. What does the cheapest mixture cost per unit? Two decimals.`, num: x * p + (1 - x) * q, tol: .006, hint: 'As little A as possible, so exactly the needed protein.', steps: [`Share of A: $\\frac{${t} - ${b}}{${a} - ${b}} = ${plain(x, 4)}$`, `$${plain(x, 4)} \\cdot ${p} + ${plain(1 - x, 4)} \\cdot ${q} = ${plain(x * p + (1 - x) * q, 2)}$`] }; } },
    { s: 'What does one dollar buy?', make: r => { const f = r.pick(FOOD.filter(q => q.v[1] >= 40 && q.v[3] >= 20)), k = r.pick([1, 3]), d = r.int(2, 9); return { q: `${f.n}: one unit (${f.u}) costs ${plain(f.p, f.p % 1 ? 1 : 0)} cents. One dollar of it brings ${plain(f.v[k], f.v[k] % 1 ? 1 : 0)} ${['thousand calories', 'grams of protein', '', 'milligrams of iron'][k]}. How much do ${d} units bring? One decimal.`, num: f.v[k] * f.p * d / 100, tol: .06, hint: 'First: how many dollars are that?', steps: [`$${d} \\cdot ${plain(f.p, f.p % 1 ? 1 : 0)} = ${plain(d * f.p, 1)}$ cents`, `$${plain(d * f.p / 100, 3)} \\cdot ${plain(f.v[k], f.v[k] % 1 ? 1 : 0)} = ${plain(f.v[k] * f.p * d / 100, 1)}$`] }; } },
    { s: 'Is this food too expensive?', make: r => { const u = [r.int(1, 9), r.int(1, 9), r.int(1, 9)], a = [r.int(0, 8), r.int(0, 8), r.int(1, 8)], v = sum(u.map((x, i) => x * a[i])), p = Math.max(1, v + r.int(-12, 25)); return { q: `In the cheapest mixture, one unit of the nutrients 1, 2, 3 is worth ${u.join(', ')} cents. A new food brings ${a.join(', ')} units of them for ${p} cents. By how many cents is its price above the value of what it brings? (Negative: it should enter the mixture.)`, num: p - v, tol: .01, hint: 'Value = dot product of prices and contents.', steps: [`Value: $${u.map((x, i) => `${x} \\cdot ${a[i]}`).join(' + ')} = ${v}$`, `$${p} - ${v} = ${plain(p - v)}$${p < v ? ': it enters' : ''}`] }; } },
    { s: 'A wrong unit', make: r => { const p = r.int(2, 90) * 10, k = r.pick([12, 100, 144, 1000]), n = r.int(2, 30) * 100; return { q: `A price list says ${p} for a box with ${fmt(k)} pieces. In the model stands ${p} per piece. The model needs ${fmt(n)} pieces. By what factor is this cost too high?`, num: k, tol: .01, hint: 'Compare the price for one piece.', steps: [`Right: $${p}/${k}$ per piece`, `Wrong / right = ${k}, for every amount`] }; } },
    /* Part 7: 29-32 */
    { s: 'How far may the limit move?', make: r => { const x = r.int(4, 40), y = r.int(4, 40), a = r.int(1, 4), b = r.int(1, 4), k = r.int(0, 1); return { q: `If a limit grows by $d$, the plan is $x = ${x} - ${a > 1 ? a : ''}d$ and $y = ${y} + ${b > 1 ? b : ''}d$. ${k ? 'By how much may the limit <b>grow</b>' : 'By how much may the limit <b>fall</b>'} until the basis changes? Two decimals.`, num: k ? x / a : y / b, tol: .006, hint: 'Both must stay at least 0.', steps: [k ? `$${x} - ${a}d \\ge 0$: $d \\le ${plain(x / a, 2)}$` : `$${y} + ${b}d \\ge 0$: $d \\ge -${plain(y / b, 2)}$`] }; } },
    { s: 'How far may the price fall?', make: r => { const c = r.int(20, 60), u = r.int(2, 9), v = r.int(1, 5); return { q: `A product brings ${c}. If the price falls by $p$, the last line is $z = \\dots - (${u} - ${v > 1 ? v : ''}p)\\,s - \\dots$. Down to which money per piece does the plan stay the same? Two decimals.`, num: c - u / v, tol: .006, hint: 'The coefficient of $s$ must not become positive: $u - vp \\ge 0$.', steps: [`$p \\le ${u}/${v} = ${plain(u / v, 2)}$`, `$${c} - ${plain(u / v, 2)} = ${plain(c - u / v, 2)}$`] }; } },
    { s: 'The cost of a forced product', make: r => { const z = r.int(50, 300) * 10, d = r.int(2, 40), n = r.int(2, 30); return { q: `The best result is ${fmt(z)}. Product K is not made, and its reduced cost is −${d}: $z = ${z} - ${d}k - \\dots$. A customer insists on ${n} pieces of K. What is the result then, if the basis stays the same?`, num: z - n * d, tol: .01, hint: 'Each piece costs the reduced cost.', steps: [`$${z} - ${n} \\cdot ${d} = ${z - n * d}$`] }; } },
    { s: 'Choose good units', make: r => { const b = r.int(1, 90) * 1e9, k = r.pick([[1e6, 'million VND'], [1e3, 'thousand VND'], [1e9, 'billion VND']]); return { q: `A budget of ${fmt(b)} VND stands in a model. You change the unit of all money to ${k[1]}. Which number stands there now?`, num: b / k[0], tol: .01, hint: `Divide by ${fmt(k[0])}.`, steps: [`$${plain(b)} / ${plain(k[0])} = ${plain(b / k[0])}$`] }; } }],
  quiz: [
    { q: 'What is a slack variable?', opts: [['What is left of a limit', 'It turns $\\le$ into $=$.'], ['A product that is not made', 'This is a nonbasic variable.'], ['An error in the data', 'It is an ordinary number, at least 0.']] },
    { q: 'How do you recognize a corner without a picture?', opts: [['As many variables are 0 as there are decisions, and nothing is negative', 'The others follow from the equations.'], ['All variables are 0', 'Only the corner "make nothing" is like this.'], ['All limits are full', 'This is one possible corner.']] },
    { q: '$s = 24 - 4x$, $t = 35 - 5x$. $x$ enters. How large does it become?', num: 6, tol: .01, hint: '24/4 and 35/5', why: 'The quotients are 6 and 7. The smaller one wins, $s$ leaves.' },
    { q: 'Why does the ratio test take the <b>smallest</b> quotient?', opts: [['There the first variable becomes 0. One step more and it would be negative', 'So you never leave the region.'], ['Because the smallest step is the cheapest', 'It is not about cost.'], ['Because the numbers are easier', 'It would be a nice reason.']] },
    { q: 'When does the simplex method stop?', opts: [['When no coefficient in the last line is positive', 'And this is a proof for all plans.'], ['When all corners have been visited', 'It usually sees only a few.'], ['After as many steps as there are rows', 'This is only a typical number.']] },
    { q: 'The last line is $z = 800 - 12s - 7t$. What is one more unit of the first limit worth?', num: 12, tol: .01, hint: 'The coefficient of its slack.', why: 'The shadow price is 12.' },
    { q: 'What is phase one for?', opts: [['To find a first corner, or to prove that there is none', 'It minimizes how much the rules are broken.'], ['To round the numbers', 'Rounding comes at the end.'], ['To find the best corner', 'This is phase two.']] },
    { q: 'What can go wrong in a degenerate corner?', opts: [['The method may exchange names without moving, and in rare cases walk in a circle', 'The rule of the smallest number prevents it.'], ['The plan becomes infeasible', 'The ratio test still protects you.'], ['The money falls', 'It stays the same.']] },
    { q: 'What did Klee and Minty show?', opts: [['There are models in which the method visits every corner', 'The number of steps can grow like $2^n$.'], ['The method is always slow', 'In practice it is fast.'], ['The method can give a wrong answer', 'It is slow in the trap, but right.']] },
    { q: 'What is the difference between the inner path and the simplex method?', opts: [['One goes through the inside of the region, the other along the edges', 'Good solvers have both.'], ['One gives a best plan, the other only a good one', 'Both find the best value.'], ['One is only for small models', 'The inner path is especially good for large ones.']] },
    { q: 'Why does the best diet contain only 5 of 77 foods?', opts: [['There are 9 rows, so at most 9 positive numbers. Four of them are slacks', 'Four nutrients are more than enough.'], ['The others are too expensive in general', 'Some are cheap, but what they bring is already there.'], ['The computer has stopped too early', 'It has proved that nothing is cheaper.']] },
    { q: 'What was the reason for the 500 gallons of vinegar?', opts: [['A wrong zero in the data', 'Solvers find such errors with great certainty.'], ['An error in the method', 'The method did exactly what it was told.'], ['A very low price', 'The goal was not the price.']] },
    { q: 'A price changes a little. What usually happens to the best plan?', opts: [['Nothing, until it suddenly jumps to another corner', 'The money changes at once, the plan does not.'], ['It moves a little', 'This happens if a limit changes.'], ['It becomes infeasible', 'Prices never decide what is possible.']] }],
  handoff: ['s11', 'You know now how a solver thinks. S11 goes back to the factory. The plan for the year says 6,080 hours in July. But what does the workshop make in the second week, and what do you say to a customer who wants 80 desks on the 12th?'],
  figs: {
    corner(b) { figure(b, 'Two zeros make a point', 'Choose which two of the four numbers are zero.'); let k = 'xy'; const PT = { xy: [0, 0], xs: [0, 30], xt: [0, 50], ys: [90, 0], yt: [50, 0], st: [30, 20] }, say = el('<p class="say" role="status"></p>'), S = p => 90 - p[0] - 3 * p[1], T = p => 100 - 2 * p[0] - 2 * p[1], draw = plot(b, 290, w => { const f = frame(w, 290, [0, 100, [0, 25, 50, 75, 100], 'daypacks x'], [0, 55, [0, 10, 20, 30, 40, 50], 'travel bags y'], 40), L = (a, c, z, on) => `<line x1="${f.X(a[0])}" y1="${f.Y(a[1])}" x2="${f.X(c[0])}" y2="${f.Y(c[1])}" stroke="var(--${on ? 'hot' : z})" stroke-width="${on ? 4 : 2}"/>`; return f.grid + `<path d="M${[[0, 0], [50, 0], [30, 20], [0, 30]].map(p => f.X(p[0]) + ' ' + f.Y(p[1])).join('L')}Z" fill="var(--teal)" opacity=".18"/>` + L([0, 30], [90, 0], 'navy', k.includes('s')) + L([0, 50], [50, 0], 'blue', k.includes('t')) + L([0, 0], [0, 55], 'soft', k.includes('x')) + L([0, 0], [100, 0], 'soft', k.includes('y')) + Object.entries(PT).map(([n, p]) => `<circle cx="${f.X(p[0])}" cy="${f.Y(p[1])}" r="4" fill="var(--soft)"/>`).join('') + `<circle data-k="p" cx="${f.X(PT[k][0])}" cy="${f.Y(PT[k][1])}" r="8" fill="var(--hot)"/>`; }, 'The region of the workshop and the crossing of the two chosen borders'), go = () => { draw(); const p = PT[k], v = [p[0], p[1], S(p), T(p)], bad = v.some(q => q < 0); say.innerHTML = `$x$ = ${v[0]}, $y$ = ${v[1]}, $s$ = ${fmt(v[2])}, $t$ = ${fmt(v[3])}. `.replace(/\$/g, '') + (bad ? '<b>Outside</b>: one number is negative, so a limit is broken.' : `<b>A corner</b>, for ${fmt(400 * p[0] + 600 * p[1])}.`); }; b.append(say); controls(b, seg('Zero', [['xy', 'x, y'], ['xs', 'x, s'], ['xt', 'x, t'], ['ys', 'y, s'], ['yt', 'y, t'], ['st', 's, t']], k, v => { k = v; go(); })); go(); },
    walk(b) { figure(b, 'The walk', 'Above the picture, below what the method sees. It never needs the picture.'); let rule = 'y', W = W1; const alt = (() => { const D2 = swap(BAGS, 1, 0); return [{ D: BAGS, j: 0, i: 1 }, ...walk(D2)]; })(), say = el('<p class="say" role="status"></p>'), o = el('<div></div>'), host = el('<div></div>'), at = D => ['x', 'y'].map(n => { const i = D.B.indexOf(n); return i < 0 ? 0 : val(D.rows[i].k); }); let k = 0; b.append(host); const draw = plot(host, 270, w => { const f = frame(w, 270, [0, 60, [0, 10, 20, 30, 40, 50, 60], 'daypacks'], [0, 40, [0, 10, 20, 30, 40], 'travel bags'], 38), P = W.slice(0, k + 1).map(q => at(q.D)); return f.grid + `<path d="M${[[0, 0], [50, 0], [30, 20], [0, 30]].map(p => f.X(p[0]) + ' ' + f.Y(p[1])).join('L')}Z" fill="var(--teal)" opacity=".18"/>` + (P.length > 1 ? `<path data-k="w" d="${line(P.map(p => [f.X(p[0]), f.Y(p[1])]))}" fill="none" stroke="var(--hot)" stroke-width="4"/>` : '') + `<circle data-k="p" cx="${f.X(P.at(-1)[0])}" cy="${f.Y(P.at(-1)[1])}" r="8" fill="var(--hot)"/>`; }, 'The path of the method along the edges of the region'); const box = el('<div></div>'), sh = q => { k = q; draw(); const s = W[k], N = { x: 'daypacks', y: 'travel bags', s: 'free cutting hours', t: 'free sewing hours' }; o.innerHTML = tex(show(s.D), true); say.innerHTML = s.i === undefined ? `<b>${fmt(val(s.D.z.k))}</b>. Every coefficient in the last line is negative. Finished.` : `<b>${fmt(val(s.D.z.k))}</b>. ${N[s.D.N[s.j]][0].toUpperCase() + N[s.D.N[s.j]].slice(1)} enter, until there are no more ${N[s.D.B[s.i]]}.`; }, mk = () => { box.innerHTML = ''; const pl = player(W.length - 1, sh, 1900); box.append(pl); pl.set(0, false); }; b.append(o, say, box); controls(b, seg('First step', [['y', 'Travel bags first'], ['x', 'Daypacks first']], 'y', v => { W = v === 'y' ? W1 : alt; mk(); })); mk(); },
    cube(b) { figure(b, 'All eight corners', 'The trap in three dimensions, drawn as an ordinary cube. The number is the value of the goal.'); const A = [[1, 0, 0], [20, 1, 0], [200, 20, 1]], D = first(A, [1, 100, 10000], [100, 10, 1], ['x', 'y', 'v'], ['s', 't', 'u']), W = walk(D), on = W.map(q => ['s', 't', 'u'].map(n => +q.D.N.includes(n))), val3 = W.map(q => val(q.D.z.k)), say = el('<p class="say" role="status"></p>'); let k = 0; const draw = plot(b, 280, w => { const s = 130, ox = w / 2 - 95, oy = 230, P = ([x, y, z]) => [ox + x * s + z * 62, oy - y * s - z * 48], C = [0, 1].flatMap(x => [0, 1].flatMap(y => [0, 1].map(z => [x, y, z]))), E = []; C.forEach((a, i) => C.forEach((c, j) => { if (i < j && a.filter((v, h) => v !== c[h]).length === 1) E.push([a, c]); })); return E.map(([a, c]) => `<path d="M${P(a).join(' ')}L${P(c).join(' ')}" stroke="var(--line)" stroke-width="2"/>`).join('') + (k ? `<path data-k="w" d="${line(on.slice(0, k + 1).map(P))}" fill="none" stroke="var(--hot)" stroke-width="4" stroke-linejoin="round"/>` : '') + C.map(c => { const i = on.findIndex(q => q.join() === c.join()), p = P(c); return `<circle cx="${p[0]}" cy="${p[1]}" r="${i === k ? 9 : 5}" fill="var(--${i === k ? 'hot' : i < k ? 'teal' : 'soft'})"/>` + (i <= k ? `<text x="${p[0] + (c[0] ? 12 : -12)}" y="${p[1] - 9}" text-anchor="${c[0] ? 'start' : 'end'}" fill="var(--ink)" font-size="13">${fmt(val3[i])}</text>` : ''); }).join(''); }, 'A path that visits all corners of a cube', true), sh = q => { k = q; draw(); say.innerHTML = q ? `Step ${q}: the value is <b>${fmt(val3[q])}</b>.${q === 7 ? ' All corners visited. The best one was a neighbor of the start.' : ''}` : 'Start at "nothing".'; }; b.append(say); const pl = player(7, sh, 900); b.append(pl); pl.set(0, false); },
    diet(b) { figure(b, 'Allow only some foods', 'Click a food to allow or forbid it. The computer mixes the cheapest diet from what is left. Prices of 1939, and no advice for today.'); const names = ['Wheat Flour (Enriched)', 'Corn Meal', 'Rolled Oats', 'Rice', 'Potatoes', 'Milk', 'Evaporated Milk (can)', 'Cheese (Cheddar)', 'Eggs', 'Liver (Beef)', 'Pork Loin Roast', 'Salmon pink (can)', 'Cabbage', 'Spinach', 'Carrots', 'Sweet Potatoes', 'Oranges', 'Apples', 'Navy Beans (Dried)', 'Peanut Butter'], L = names.map(n => FOOD.find(f => f.n === n)), on = new Set(names), row = el('<div class="row" style="flex-wrap:wrap;gap:6px"></div>'), o = el('<div style="margin-top:16px"></div>'), say = el('<p class="say" role="status"></p>'), go = () => { $$('button', row).forEach(q => { const y = on.has(q.dataset.n); q.setAttribute('aria-pressed', y); q.style.opacity = y ? 1 : .42; q.style.textDecoration = y ? '' : 'line-through'; }); const F = L.filter(f => on.has(f.n)), r = F.length ? cheap(F) : null; if (!r) { o.innerHTML = ''; const miss = NUT.filter((_, i) => !F.some(f => f.v[i] > 0)); say.innerHTML = `Impossible. ${miss.length ? `Nothing here contains ${miss.map(low).join(', ')}.` : ''}`; return; } const E = F.map((f, i) => [f, r.x[i] * YEAR]).filter(q => q[1] > .005).sort((x, y) => y[1] - x[1]); flow(o, hbars(E.map(([f, v]) => [f.n, v, 'teal', f.n]), Math.max(40, r.cost * YEAR), 2, ' $')); const t = r.price.map((p, i) => [p, i]).filter(q => q[0] > 1e-9).map(q => low(NUT[q[1]])); say.innerHTML = `<b>${fmt(r.cost * YEAR, 2)} dollars a year.</b> The tight rows: ${t.join(', ')}. ${r.steps} steps.`; }; names.forEach(n => { const q = el(`<button type="button" data-n="${n}" style="padding:6px 11px;min-height:36px;font-size:14px">${n.replace(' (Enriched)', '').replace(' (can)', '').replace(' (Dried)', '').replace(' (Cheddar)', '').replace(' (Beef)', '')}</button>`); q.onclick = () => { on.has(n) ? on.delete(n) : on.add(n); go(); }; row.append(q); }); b.append(row, o, say); go(); },
    region(b) { figure(b, 'Pull at the borders', 'Drag the round handles, or use the sliders. The dot is always the best plan.'); let c = 90, s = 100, p = 400, W, H, F0, held = null; const say = el('<p class="say" role="status"></p>'), solve = () => { let best = [-1]; const P = [[0, 0], [0, c / 3], [0, s / 2], [c, 0], [s / 2, 0], [(3 * s / 2 - c) / 2, (c - s / 2) / 2]]; P.forEach(q => { if (q[0] >= -1e-9 && q[1] >= -1e-9 && q[0] + 3 * q[1] <= c + 1e-9 && 2 * q[0] + 2 * q[1] <= s + 1e-9) { const z = p * q[0] + 600 * q[1]; if (z > best[0] + 1e-6) best = [z, q]; } }); return best; }, poly = () => { const X = s / 2, m = [(3 * s / 2 - c) / 2, (c - s / 2) / 2]; return [[0, 0], [Math.min(c, X), 0], ...(m[0] > 0 && m[1] > 0 ? [m] : []), [0, Math.min(c / 3, X)]]; }, host = el('<div style="touch-action:pan-y;cursor:grab"></div>'); b.append(host); const draw = plot(host, 320, w => { const f = frame(w, 320, [0, 100, [0, 20, 40, 60, 80, 100], 'daypacks'], [0, 62, [0, 20, 40, 60], 'travel bags'], 38), [z, q] = solve(), y0 = z / 600, L = (a, d, col) => `<line x1="${f.X(a[0])}" y1="${f.Y(a[1])}" x2="${f.X(d[0])}" y2="${f.Y(d[1])}" stroke="var(--${col})" stroke-width="3"/>`; W = w; F0 = f; const xe = Math.min(100, z / p), ye = (z - p * xe) / 600, xs = y0 > 62 ? (z - 600 * 62) / p : 0, ys = Math.min(62, y0); return f.grid + `<path d="M${poly().map(t => f.X(t[0]) + ' ' + f.Y(t[1])).join('L')}Z" fill="var(--teal)" opacity=".2"/>` + L([0, c / 3], [Math.min(100, c), c > 100 ? (c - 100) / 3 : 0], 'navy') + L([0, s / 2], [s / 2, 0], 'blue') + `<line x1="${f.X(xs)}" y1="${f.Y(ys)}" x2="${f.X(xe)}" y2="${f.Y(ye)}" stroke="var(--hot)" stroke-dasharray="6 5" stroke-width="2"/>` + `<circle cx="${f.X(0)}" cy="${f.Y(c / 3)}" r="9" fill="var(--bg)" stroke="var(--navy)" stroke-width="3"/><circle cx="${f.X(s / 2)}" cy="${f.Y(0)}" r="9" fill="var(--bg)" stroke="var(--blue)" stroke-width="3"/><circle cx="${f.X(q[0])}" cy="${f.Y(q[1])}" r="8" fill="var(--hot)"/>`; }, 'The feasible region with two movable borders and a money line', true), go = () => { draw(); const [z, q] = solve(), B = [q[0] > 1e-6 && 'daypacks', q[1] > 1e-6 && 'travel bags', c - q[0] - 3 * q[1] > 1e-6 && 'free cutting hours', s - 2 * q[0] - 2 * q[1] > 1e-6 && 'free sewing hours'].filter(Boolean); say.innerHTML = `${fmt(q[0], 1)} daypacks, ${fmt(q[1], 1)} travel bags, <b>${fmt(z)}</b>. Basis: ${B.join(' and ')}.`; }; const pos = e => { const r = $('svg', host).getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }; host.onpointerdown = e => { const [x, y] = pos(e), d1 = Math.hypot(x - F0.X(0), y - F0.Y(c / 3)), d2 = Math.hypot(x - F0.X(s / 2), y - F0.Y(0)); if (Math.min(d1, d2) > 34) return; held = d1 < d2 ? 'c' : 's'; host.setPointerCapture(e.pointerId); e.preventDefault(); }; host.onpointermove = e => { if (!held) return; const [x, y] = pos(e); if (held === 'c') { const v = (F0.Y(0) - y) / (F0.Y(0) - F0.Y(1)); c = Math.round(Math.max(30, Math.min(180, v * 3))); R1.set(c); } else { const v = (x - F0.X(0)) / (F0.X(1) - F0.X(0)); s = Math.round(Math.max(40, Math.min(120, v * 2)) / 2) * 2; R2.set(s); } go(); }; host.onpointerup = host.onpointercancel = () => { held = null; }; const R1 = range('Hours of cutting', { min: 30, max: 180, value: c }, v => { c = v; go(); }), R2 = range('Hours of sewing', { min: 40, max: 120, step: 2, value: s }, v => { s = v; go(); }), R3 = range('Money per daypack', { min: 100, max: 800, step: 10, value: p }, v => { p = v; go(); }); b.append(legend([['cutting', 'var(--navy)'], ['sewing', 'var(--blue)'], ['equal money', 'var(--hot)']]), say); controls(b, R1, R2, R3); go(); } } }; }
