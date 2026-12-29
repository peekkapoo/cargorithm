/* R1: building an optimization model. The factory and its costs are the case of S10. The orders per hour in Part 6 are real (data/t6-arrivals.js, source `ret`). Results of whole-number models (PLAN, SCEN, PEAK) were calculated with HiGHS and are checked again by the programs of the lesson. */
{ const R = String.raw, { sum, mean } = Stat,
  plain = (x, d = 0) => fmt(x, d).replace(/,/g, '').replace('−', '-'), pc = (x, d = 0) => fmt(x * 100, d) + '%', m1 = v => fmt(v, 1),
  tab = (h, rows) => `<div class="scroll"><table><thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,
  MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], D = [3200, 2400, 3200, 3680, 4000, 4800, 6080, 6400, 4800, 3680, 3200, 2560],
  play = (W, O = W.map(() => 0), learn = 0) => { let s = 800, w = 20; const I = []; let h = 0, f = 0; W.forEach((v, t) => { s += 160 * v + O[t] - D[t] - learn * Math.max(0, v - w); I.push(s); h += Math.max(0, v - w); f += Math.max(0, w - v); w = v; }); const total = sum(W) * 12.8 + sum(O) * .12 + h * 8 + f * 12 + sum(I) * .012; return { I, h, f, total, over: total - 3840 }; },
  at = o => MON.map((_, t) => o[t] || 0), TWO = [20, 20, 20, 30, 30, 30, 30, 30, 30, 20, 20, 20], BEST = [20, 20, 20, 20, 30, 30, 30, 30, 30, 23, 21, 20], BO = at({ 7: 960 }), pB = play(BEST, BO), pT = play(TWO), LPV = 4198.16,
  SCEN = [['The model as it is', BEST, BO], ['No overtime', [20, 20, 20, 26, 30, 30, 30, 30, 30, 23, 21, 20], at({})], ['At most 3 hired in a month', [20, 20, 20, 23, 26, 29, 30, 30, 30, 23, 21, 20], at({ 6: 80, 7: 1200 })], ['At most 2 leave in a month', [20, 20, 20, 27, 27, 27, 27, 27, 25, 23, 21, 20], at({ 6: 680, 7: 1080, 8: 800 })], ['At most 1 leaves in a month', [20, 20, 24, 26, 26, 26, 26, 25, 24, 23, 22, 21], at({ 5: 40, 6: 1040, 7: 1000, 8: 960 })], ['Nobody is dismissed', [20, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24], at({ 5: 960, 6: 960, 7: 960, 8: 960 })], ['New people give 40 hours less in the first month', [20, 20, 20, 21, 30, 30, 30, 30, 30, 23, 21, 20], at({ 7: 1200 }), 40]].map(([n, W, O, l = 0]) => ({ n, W, O, ...play(W, O, l) })),
  PEAK = [[BEST, BO], [[19, 19, 19, 19, 30, 30, 30, 30, 30, 23, 21, 20], at({ 6: 400, 7: 1200 })], [[18, 18, 18, 20, 30, 30, 30, 30, 30, 23, 21, 20], at({ 6: 720, 7: 1200 })], [[17, 17, 17, 22, 25, 31, 31, 31, 30, 23, 21, 20], at({ 6: 1160, 7: 1240 })]].map(([W, O]) => play(W, O)),
  MC = [36, 48, 60, 72, 84, 96, 108, 120, 117, 80, 36.5, 48.5],
  HRS = Array.from({ length: 11 }, (_, i) => 8 + i), Q90 = HRS.map(h => Stat.q(Arrive.hour(h), .9)), AVG = HRS.map(h => mean(Arrive.hour(h))), NEED = Q90.map(v => Math.ceil(v / 2 - 1e-9)),
  MOD = 'from model import Model, total\n',
  CASE = R`D = [3200, 2400, 3200, 3680, 4000, 4800, 6080, 6400, 4800, 3680, 3200, 2560]
T = range(12)
`,
  YEAR = R`m = Model("one year")
W = m.vars("workers", T, whole=True)
H = m.vars("hired", T)
F = m.vars("dismissed", T)
O = m.vars("overtime", T)
S = m.vars("stock", T)
`;
Lessons.r1 = { code: 'R1', title: 'Building an optimization model', cpim: null, lead: 'In S10 you made a plan by hand, and somebody had a better one. Now you will be that somebody. A computer can find the best of a hundred million billion plans in a moment, but it does not understand a word of your problem. You must tell it what can be decided, what is good and what is forbidden, without one gap. That is a craft, and this lesson teaches it.', strands: ['tech'],
  days: [['From sentences to formulas', ['order', 'sentence', 'reverse', 'unit', 'drill1'], 65, 'You will translate everyday sentences into limits, and avoid a mistake that more than a third of 150 calculus students made.'],
    ['Let the machine search', ['shape', 'solver', 'answer', 'drill2'], 65, 'You will give a small model to a real solver, and read everything that it tells you.'],
    ['A year on one line', ['time', 'balance', 'whole', 'count', 'drill3'], 70, 'You will write the plan of S10 as a model with five kinds of decisions and three rules.'],
    ['The best plan', ['solve', 'why', 'price', 'integer', 'drill4'], 75, 'You will solve it, understand why the answer looks as it does, and find out what an hour costs in August.'],
    ['Write it as people speak', ['layer', 'rules', 'flat', 'drill5'], 70, 'You will build the model in a language that others can read, and calculate the price of being decent.'],
    ['Tricks that keep it straight', ['bend', 'worst', 'soft', 'shift', 'drill6'], 75, 'You will turn maxima, wishes and rising prices into straight lines, and plan the shifts of a real shop.'],
    ['When the answer is strange', ['empty', 'forgot', 'trust', 'report', 'drill7'], 70, 'You will find the two rules that fight each other, test a model before you believe it, and explain it to somebody who will not read it.']],
  sections: [
  /* ================= Part 1 ================= */
  { id: 'order', lens: 'sc', title: 'A Monday with four voices', html: R`
<p>In S10 you fought for a good plan, and a bar told you that a better one exists. You could not find it, because the good changes come in groups. Today you learn to describe a problem so exactly that a machine can search for you. We begin with a small one.</p>
<p>It is Monday in the furniture factory, and you want to plan the week. Four people tell you what they know:</p>
<ul><li><b>Production</b>: "We have 25 people this week, so 1,000 hours. A desk takes 2 hours, a shelf 1, a cabinet 3."</li><li><b>Purchasing</b>: "1,900 boards have arrived. You know the parts list: 2 for a desk, 4 for a shelf, 5 for a cabinet."</li><li><b>Sales</b>: "A hotel has ordered 30 cabinets. We signed it. Everything else that you make, I can sell."</li><li><b>Finance</b>: "After the material, a desk brings 2,157 thousand VND, a shelf 1,248, a cabinet 2,555."</li></ul>
<p>From R0 you know the three questions. What can I decide? What do I want? What stops me? There is a fourth one, and professionals ask it first: <b>which numbers are given</b>, and by whom? Write these numbers in a list of their own, with a unit and a name. When the plan looks strange on Thursday, you will want to know who said "1,900". Try to sort the four sentences yourself before you look at the table.</p>
${tab(['Question', 'Answer', 'Words'], [['Given', 'Hours, boards, contract, margins', 'Data, parameters'], ['Decide', 'Desks $d$, shelves $s$, cabinets $k$ this week', 'Variables'], ['Want', '$\\max\\; 2157d + 1248s + 2555k$', 'Objective'], ['Limits', '$2d + s + 3k \\le 1000$<br>$2d + 4s + 5k \\le 1900$<br>$k \\ge 30$, and $d, s \\ge 0$', 'Constraints']])}
<p>In R0 you had two decisions, and a ruler was enough. Now there are three, soon there will be sixty. So this lesson is not about how to find the best plan. The computer does it. It is about the step before: turning what people say into a model that means the same. If this step is wrong, the computer finds the perfect answer to another question.</p>
<div data-ask="0"></div>` },
  { id: 'sentence', lens: 'math', title: 'A small dictionary', html: R`
<p>The table above was easy, because the four people spoke nearly in formulas. Most people do not. How do their sentences become formulas? You do not need inspiration for this, but a dictionary and some practice.</p>
<p>Most limits in companies come in about eight forms. Learn to hear them.</p>
${tab(['Somebody says', 'You write', 'Think of'], [['"We have only 1,000 hours."', '$2d + s + 3k \\le 1000$', 'At most: $\\le$'], ['"The hotel gets 30 cabinets."', '$k \\ge 30$', 'At least: $\\ge$. (Is exactly 30 meant, or may you make more?)'], ['"All shelves of the old stock must go: 60 pieces."', '$s = 60$', 'Exactly: $=$'], ['"For each desk we also need a chair."', '$h \\ge d$', 'Chairs $h$. More chairs than desks are fine'], ['"Twice as many shelves as desks."', '$s = 2d$', 'Test it with numbers!'], ['"At least 30% of the pieces must be desks."', '$d \\ge 0.3\\,(d + s + k)$', 'A share of a total'], ['"Not more than 50 pieces of difference between desks and shelves."', '$d - s \\le 50$ and $s - d \\le 50$', 'A distance needs two rules'], ['"What comes in must go out."', 'in $=$ out', 'A balance. The most important form of all']])}
<p>Look at the sixth line. As a fraction it would be $\frac{d}{d + s + k} \ge 0.3$. This is not linear, because decisions stand under the line. Multiply by the total, which is positive, and it becomes linear (T1). Then put everything on one side, $0.7d - 0.3s - 0.3k \ge 0$, and it is an ordinary row of numbers.</p>
<p>And look at the word "gets" in the second line. Does it mean at least, or exactly? People do not speak in $\ge$ and $=$. Asking is part of the job. In general, $\ge$ is safer than $=$, because it leaves more freedom. If more cabinets are bad, the solver will not make more.</p>
<div data-ask="1"></div>` },
  { id: 'reverse', lens: 'math', title: 'Six times as many students', html: R`
<p>The dictionary looks harmless. One line in it has made better people than us stumble, and it is the shortest one.</p>
<p>"There are six times as many students as professors at this university. Write this as an equation with $S$ and $P$." Do it before you read on.</p>
<p>In a famous study, 150 students of calculus, most of them future engineers, got this question. 37% were wrong, and most of them wrote $6S = P$. {{cle}} They followed the order of the words: six, students, professors. But put in numbers. With 10 professors there are 60 students, and $6 \cdot 60 = 10$ is false. The right equation is $S = 6P$.</p>
<p>This is not a mistake of stupid people. The eye reads from left to right, and it wants to write from left to right. The letter $S$ then becomes a word, "students", although it should be a number. In a model with two hundred rows, such a row does not look wrong. The computer accepts it, and the plan contains far too many or far too few.</p>
<p>Choose the three sentences in the figure, and look for an example that catches the wrong formula. Not every example does. With 0 desks and 0 shelves, both formulas look right.</p>
<div data-fig="trans"></div>
<p>The protection is always the same, and it takes ten seconds: <b>invent a small example that is true, and put it into your formula. Then one that is false.</b> The first must fit, and the second must not. Take "twice as many shelves as desks", with 10 desks and 20 shelves. With $s = 2d$ you get 20 = 20, which fits. With $2s = d$ you get 40 = 10, so this formula is wrong.</p>
<div data-ask="2"></div>` },
  { id: 'unit', lens: 'math', title: 'Every row has a unit', html: R`
<p>A small example tests the logic of a row, but it does not find every mistake. The most expensive ones are often only a wrong unit.</p>
<p>Your example may fit perfectly, because you have made the same mistake in it. So there is a second test, and you know it from R0: units. In each row, all parts must have the same unit, also the right side.</p>
<p>Take the storage cost of S10, which is 12 thousand VND per hour of work and month, and the wage, which is 12.8 million VND per person and month. If you write $12.8\,W + 12\,S$, you have added millions and thousands. The model will believe that storing one hour of work costs as much as a worker, and it will never store anything. So choose <b>one</b> unit for money at the beginning, write it at the top, and convert everything before it enters the model: $12.8\,W + 0.012\,S$.</p>
<p>The same with time. "The machine makes 12 pieces per hour" is not hours per piece. In a row of hours you need $\frac{1}{12}$ hour for each piece. And "2% scrap" means: for 100 good pieces you must start $\frac{100}{0.98} = 102.04$, and not 102.</p>
<p>So there are three tests for each row: read it aloud, check the units, put in a small example. Write the unit as a comment behind the row. This habit saves more time than any clever algorithm in this course.</p>
<div data-ask="3"></div>` },
  { id: 'drill1', lens: 'math', title: 'Practice: translate', html: R`<div data-drills="0-4"></div>` },
  /* ================= Part 2 ================= */
  { id: 'shape', lens: 'math', title: 'The form that the machine wants', html: R`
<p>You have a list of sentences that are now formulas. A computer cannot read a list of ideas. It wants a table, and you know this table already.</p>
<p>It is the table of T12, and with it you can write the whole week in three lines. Put the decisions into a vector $x = (d, s, k)$. (Now you see why the cabinets got the letter $k$: $c$ is needed.) The margins are a vector $c$, the use of hours and boards is a matrix $A$, the limits are a vector $b$:</p>
$$\max\; c^T x \quad\text{with}\quad A x \le b,\; x \ge l \qquad c = \begin{pmatrix} 2157 \\ 1248 \\ 2555 \end{pmatrix},\; A = \begin{pmatrix} 2 & 1 & 3 \\ 2 & 4 & 5 \end{pmatrix},\; b = \begin{pmatrix} 1000 \\ 1900 \end{pmatrix},\; l = \begin{pmatrix} 0 \\ 0 \\ 30 \end{pmatrix}$$
<p>Each <b>row</b> of $A$ is one limit. Each <b>column</b> is one decision: everything that one desk uses. That is all. Every linear model in the world, from a bakery to an airline, is such a $c$, $A$ and $b$. The airline only has many more rows. This is why one program can solve all of them. It never learns that the numbers were desks.</p>
<p>Most programs accept only one form, and you must turn your model until it fits. There are three little tricks:</p>
<ul><li>The program only looks for the <b>smallest</b> value? Then turn the sign: the largest profit is the smallest negative profit. $\max c^T x = -\min(-c^T x)$.</li><li>It only knows $\le$? Multiply the row by −1: $k \ge 30$ becomes $-k \le -30$ (T1: the sign turns).</li><li>A row with $=$? Two rows, $\le$ and $\ge$. But usually there is a special place for them.</li></ul>
<div data-ask="4"></div>` },
  { id: 'solver', lens: 'tech', title: 'Call the solver', html: R`
<p>A program that finds the best plan of such a model is called a [[solver::A program that takes c, A and b and finds the best x, with a proof that nothing is better]]. There are expensive ones and free ones. We use HiGHS from the University of Edinburgh, one of the best free solvers. {{hgh}} It is built into the Python library scipy, and it also runs here on this page, inside your browser. The first time, it needs a moment to load.</p>
<div data-run="0"></div>
<p>The answer comes at once: 315 desks, 280 shelves and 30 cabinets, for ${fmt(1105545)} thousand VND. Test it with your hands, as you would test the work of a new colleague. The hours are $2 \cdot 315 + 280 + 3 \cdot 30 = 1000$, and the boards are $2 \cdot 315 + 4 \cdot 280 + 5 \cdot 30 = 1900$. So both are completely used. That fits with R0, where the best plan lies in a corner. With three decisions, three limits hold it: hours, boards, and the contract. Count this always, because there should be as many limits that hold as decisions. If there are fewer, there is some freedom left, and other plans are equally good.</p>
<div data-ask="5"></div>` },
  { id: 'answer', lens: 'math', title: 'It tells you more than the plan', html: R`
<p>You have the plan, and you could close the program now. Then you would leave the best part behind.</p>
<p>Read four things, always in this order, because each one is only worth something if the one before is in order.</p>
<p><b>1. The status.</b> "Optimal" means that the best plan is found and proved. "Infeasible" means that no plan meets all limits. "Unbounded" means that the profit can grow forever, so a limit is missing. If you print <code>x</code> without looking at the status, one day you will send an empty plan to the workshop.</p>
<p><b>2. The value</b> of the objective. Does the order of magnitude make sense? The week has a thousand hours, and an hour of work brings about a thousand thousand VND, so the value is plausible.</p>
<p><b>3. What is left</b> in each limit, the [[slack::The part of a limit that the plan does not use. If it is 0, the limit holds the plan]]. Here it is 0 for the hours and the boards.</p>
<p><b>4. The shadow prices.</b> You know them from R0, where they told you what one more unit of a limit is worth. Here they are:</p>
${tab(['Limit', 'Shadow price', 'In words'], [['Hours', '1,022', 'One more hour of work brings 1,022 thousand VND'], ['Boards', '56.5', 'One more board brings 56.5 thousand VND'], ['Contract', '−793.5', 'One cabinet more in the contract <b>costs</b> 793.5']])}
<p>The third line is worth a meeting. Each cabinet for the hotel takes 3 hours and 5 boards. In this week, they are worth $3 \cdot 1022 + 5 \cdot 56.5 = 3{,}348.5$, but the cabinet brings only 2,555. So the contract of 30 cabinets costs the factory $30 \cdot 793.5 = 23{,}805$ thousand VND, compared with a week without it. Perhaps the hotel is worth it, but now somebody knows the price.</p>
<p>And what about overtime? An hour costs 120 and brings 1,022. Nobody had asked this question, but the solver has answered it.</p>
<div data-ask="6"></div>` },
  { id: 'drill2', lens: 'math', title: 'Practice: read the machine', html: R`<div data-drills="5-9"></div>` },
  /* ================= Part 3 ================= */
  { id: 'time', lens: 'sc', title: 'Twelve months are not one large month', html: R`
<p>The week was a warm-up, small enough to check by hand. The question of this lesson is the year.</p>
<p>Go back to the year of S10. The demand for twelve months is ${fmt(sum(D))} hours together. There are 20 people today, and 800 hours in stock. What is different from the week?</p>
<p>You could think of the year as one large week with 48,000 hours. But this week would build the desks for August in December. You could also think of twelve separate weeks. That does not work either. The months hang together: what you do in May changes what is possible in August. In twelve small models, nobody would ever build stock, because in its own month it only costs money. So all months must be in <b>one</b> model, and something must connect them.</p>
<p>First the decisions. In each month $t$ you decide five things:</p>
${tab(['Variable', 'Meaning', 'Unit', 'Cost, million VND'], [['$W_t$', 'Workers in month $t$', 'people', '12.8'], ['$H_t$', 'Hired at the beginning of the month', 'people', '8'], ['$F_t$', 'Dismissed at the beginning of the month', 'people', '12'], ['$O_t$', 'Overtime', 'hours', '0.12'], ['$S_t$', 'Stock at the end of the month', 'hours', '0.012']])}
<p>"But the stock is no decision", you may say, "it is a result." That is true, and it is still a variable. If you know the workers and the overtime, the stock follows. But the formula for the stock in December would contain all numbers since January. It is much easier to give each stock its own letter and to add a row that says how it is connected. This is a general rule: <b>be generous with variables</b>. A variable costs nothing. A complicated formula costs you an evening.</p>
<div data-ask="7"></div>` },
  { id: 'balance', lens: 'math', title: 'Two bathtubs', html: R`
<p>You have five letters for each month, and nothing holds them together yet. The connection between the months is always the same idea, and you know it from every bathtub: what was there + what comes in − what goes out = what is there now. For the finished work:</p>
$$S_{t-1} + 160\,W_t + O_t - D_t = S_t \qquad (S_0 = 800)$$
<p>And for the people:</p>
$$W_{t-1} + H_t - F_t = W_t \qquad (W_0 = 20)$$
<p>Such a row is called a [[balance equation::What was there plus what comes in minus what goes out is what is there now]]. If you have it, you have half of the model. Stock, people, money, pallets, trucks at a depot: the form never changes. You will meet it again in S11, S12, S16, R5 and R10.</p>
<p>Test the first row with January: $800 + 160 \cdot 20 + 0 - 3{,}200 = 800$. The stock is the same as before, and this is what S10 found.</p>
<p>Three more rules are missing:</p>
$$O_t \le 40\,W_t \qquad\qquad S_{12} \ge 800 \qquad\qquad \text{all variables} \ge 0$$
<p>Look at the first one. On the right side stands a decision, not a number. That is allowed, because you can bring it to the left, $O_t - 40W_t \le 0$, and it is an ordinary row. And do not forget the innocent rule at the end, $S_t \ge 0$, which says that nobody waits. Without it, the solver would deliver desks in August that do not exist, and "store" minus 5,000 hours, for a negative cost.</p>
<div data-ask="8"></div>` },
  { id: 'whole', lens: 'math', title: 'The model on one page', html: R`
$$\boxed{\begin{aligned} \min \quad & \sum_{t=1}^{12} \big(12.8\,W_t + 8\,H_t + 12\,F_t + 0.12\,O_t + 0.012\,S_t\big) \\ \text{with} \quad & W_t = W_{t-1} + H_t - F_t && t = 1, \dots, 12 \\ & S_t = S_{t-1} + 160\,W_t + O_t - D_t && t = 1, \dots, 12 \\ & O_t \le 40\,W_t && t = 1, \dots, 12 \\ & S_{12} \ge 800, \quad W_0 = 20, \quad S_0 = 800 \\ & W_t, H_t, F_t, O_t, S_t \ge 0 \end{aligned}}$$
<p>Read it aloud once. It is the whole of S10: four levers, two balances, one legal limit, one safety stock. Hanssmann and Hess published such a model in 1960, as an answer to the paint factory with its squares. {{hah}}</p>
<p>Now test the model like a referee. Is something missing? One thing looks dangerous, because nothing forbids to hire 5 people <b>and</b> to dismiss 5 in the same month. Must you add "either $H_t$ or $F_t$ is 0"? Suppose that a plan has $H_t = 7$ and $F_t = 5$. Then $H_t = 2$ and $F_t = 0$ gives the same number of workers, and it is $5 \cdot 8 + 5 \cdot 12 = 100$ million cheaper. So such a plan can never be the best one, and the goal does the work of the rule. $\blacksquare$</p>
<p>Whenever you want to add a rule, ask first: would the best plan break it at all? A rule that nobody wants to break only makes the model longer. But be careful: the argument needs that both cost money. If dismissals were free, the solver could do silly things, and it would even be right.</p>
<div data-ask="9"></div>` },
  { id: 'count', lens: 'data', title: 'What does it look like inside?', html: R`
<p>Will such a model still work for a real company? This depends on its size, and also on something that you can see better than calculate.</p>
<p>Count. There are 5 variables for each of 12 months, so 60 columns. There are 12 rows for the people, 12 for the stock, 12 for the overtime and 1 for the end, so 37 rows. So $A$ has $37 \cdot 60 = 2{,}220$ places. How many are not zero?</p>
<p>Choose some rows in the figure, and say which sentence each of them is.</p>
<div data-fig="matrix"></div>
<p>Only 119, or 5%. Each row speaks only about one month and its neighbor. The two diagonals side by side are the connection: the stock of March is in the row of March and in the row of April. This staircase is the typical picture of planning over time.</p>
<p>It is good news. A plan for 500 products, 52 weeks and 10 machines has perhaps 80,000 columns, and a table of billions of places. But nearly all are empty, and a good solver stores and touches only the others, as you saw in T12. That is why such models can be solved in seconds on a normal computer.</p>
<div data-ask="10"></div>` },
  { id: 'drill3', lens: 'math', title: 'Practice: months and balances', html: R`<div data-drills="10-14"></div>` },
  /* ================= Part 4 ================= */
  { id: 'solve', lens: 'tech', title: 'Fill the table', html: R`
<p>The model is ready, and for the first time somebody will tell you how good your own plan was. The solver wants $c$, $A$ and $b$. Nobody types 2,220 numbers. A program fills the table, row by row, in a loop over the months. The only difficulty is to know the column of each variable. Give every kind of variable a block of 12 columns: $W$ gets 0 to 11, $H$ 12 to 23, and so on. Then $S$ of month $t$ stands in column $48 + t$.</p>
<div data-run="1"></div>
<p>The best plan costs ${fmt(LPV, 2)} million VND, and your plan with two seasons in S10 cost ${fmt(pT.total, 2)}. And now you know something that you could never know by hand: <b>there is no better plan</b>, not one of $10^{17}$. This is the difference between a good rule and an optimization.</p>
<p>And yet the difference is only ${fmt(pT.total - LPV, 1)} million, or ${pc(pT.total / LPV - 1, 1)}. This looks disappointing, but the wages of 3,840 are in both plans. In the part that you can really influence, ${m1(pT.over)} against ${m1(LPV - 3840)}, the difference is ${pc(1 - (LPV - 3840) / pT.over)}. In R0 you learned to divide by the right number. Here it changes 1.3% into something worth talking about.</p>
<div data-ask="11"></div>` },
  { id: 'why', lens: 'sc', title: 'Do not believe it. Understand it', html: R`
<p>A plan that nobody understands will not be used, and rightly so. Geoffrion, who planned distribution networks for large companies, wrote a sentence in 1976 that every modeler knows: "The purpose of mathematical programming is insight, not numbers." {{gef}} So ask why the plan looks like this.</p>
<p>Switch between your plan and the plan of the solver. Try to give a reason for each difference before you read mine.</p>
<div data-fig="plan"></div>
<p>With the rules of thumb from S10 you can explain nearly everything.</p>
<p>Why ten new people in May, and not in April? From May on, work for August lies in the warehouse for at most 3 months. You calculated: up to 3 months early is cheaper than overtime, 4 months is not. Why do they stay five months? A contract pays from four months on. Why are there ${fmt(960)} hours of overtime in August? The peak that remains is one month long, and for one month, overtime is the cheapest way.</p>
<p>The stock is 0 in August, September and October, because every hour that lies there after the peak only costs money. And 23, 21, 20 people in autumn: the demand goes down step by step, and nobody will be needed again soon.</p>
<p>The solver has never heard of these rules. It has only compared numbers, but it has used all of them <b>at the same time</b>, in the right months. You made a plan with one idea, and it made a plan with five.</p>
<p>If you find a line in a solution that you cannot explain, you have found either a mistake in the model or something new about your company. Both are worth the time.</p>
<div data-ask="12"></div>` },
  { id: 'price', lens: 'math', title: 'What does an hour cost in August?', html: R`
<p>The plan is only one half of the answer. You remember from the small week that the solver also knows prices. There, a price told you what an hour is worth in this week. In a year, there are twelve different ones.</p>
<p>Sales has a new customer. He would take 100 desks, 200 hours of work. In which month do you offer him the best price? Read the shadow prices of the 12 stock rows: what does the whole plan cost more, if the demand of this month grows by one hour?</p>
${tab(['', ...MON.slice(0, 6)], [['Thousand VND per hour', ...MC.slice(0, 6).map(v => fmt(v, v % 1 ? 1 : 0))]])}
${tab(['', ...MON.slice(6)], [['Thousand VND per hour', ...MC.slice(6).map(v => fmt(v, v % 1 ? 1 : 0))]])}
<p>This is one of the most beautiful tables in the whole subject. In August an hour costs 120: it can only come from overtime. In July 108, in June 96: always 12 less for each month earlier, the price of storing. This is nothing else than your break-even from S10, but the solver has found out by itself in which months it is valid. In January an hour costs 36, less than half of the wage. Why? Because people are already there who have not enough to do.</p>
<p>So a desk for January carries 72 thousand of work, and a desk for August 240. The accountant puts 160 on both, all year. If sales gives a 5% discount in January to move orders out of August, the accountant sees a loss. The table sees that ${fmt((120 - 36) * 2)} thousand are saved for each desk. This is what S&OP means by "translate into money". R3 will explain where these prices come from.</p>
<p>As always with shadow prices: they are valid for a small change. After some hundred hours the plan changes its form, and the prices, too.</p>
<div data-ask="13"></div>` },
  { id: 'integer', lens: 'math', title: 'Half a worker', html: R`
<p>In November and December, the solver employs 20.5 people. Nobody can do that. Is the model wrong? It has done what we said, because nobody has told it that people are whole. Tell it that $W_t$ must be a whole number. In the solver this is one more argument, <code>integrality</code>. The method behind it is completely different, and R4 is about it.</p>
<p>The new best plan has the people ${BEST.join(', ')} and costs <b>${fmt(pB.total, 2)}</b>. This is ${fmt(pB.total - LPV, 2)} million more than with half people. It can never be less: every plan with whole people is also a plan for the first model. So the first result was a <b>lower bound</b>: whatever you do, it will never be cheaper than ${fmt(LPV, 2)}.</p>
<p>This gives you a very practical method. Solve the simple model without whole numbers. Then round it by hand, so that all limits are met. If your rounded plan costs 1% more than the bound, it is at most 1% away from the best one, and perhaps closer. Often you can stop there. In our case even the plan with two seasons can now get a certificate: at most ${pc(pT.total / LPV - 1, 1)} above the best.</p>
<p>When may you simply round? If the numbers are large, such as 4,000 pieces, you always may. If they are small, such as 3 trucks or 1 new warehouse, you never may.</p>
<div data-ask="14"></div>` },
  { id: 'drill4', lens: 'math', title: 'Practice: understand a solution', html: R`<div data-drills="15-19"></div>` },
  /* ================= Part 5 ================= */
  { id: 'layer', lens: 'tech', title: 'A program that you can read', html: R`
<p>You can build and read a model now. But a model lives longer than one afternoon, and other people will have to change it.</p>
<p>The program of Part 4 works, but read it again after a month. What was column 48? If somebody wants a new rule on Friday, you must find the right columns, and a wrong one gives no error, only a wrong plan. So nobody writes large models like this. People use a [[modeling language::A tool in which you write variables, goal and rules almost as on paper. It builds c, A and b for the solver]], such as PuLP, Pyomo, or the ones of the commercial solvers, and they all look very similar. For this course there is a small one with the name <code>model</code>, about 200 lines long. You may read it: <code>print(open("model.py").read())</code>.</p>
<pre><code>m = Model("week")
desks  = m.var("desks")                    # from 0 to infinity
hotel  = m.var("cabinets", low=30)
m.add(2 * desks + 3 * hotel &lt;= 1000, "hours")
m.max(2157 * desks + 2555 * hotel)
print(m.solve(), m.value, desks.value, m.price("hours"))</code></pre>
<p>Three habits that make a model readable:</p>
<ul><li><b>Data at the top</b>, the model below, the report at the end. Next year only the data change.</li><li><b>Names</b> for everything, also for the rules. "hours" and not "rule 1".</li><li><b>Each rule in its own line</b>, in the same order as on paper. Somebody with the formula in his hand must be able to check line by line.</li></ul>
<div data-run="2"></div>` },
  { id: 'rules', lens: 'sc', title: 'The price of a wish', html: R`
<p>Why this care for readable lines? Because now the model becomes a machine for questions, and each question is one line. Personnel says: "We cannot train ten people in one month. Three at most." So you add one new line, <code>m.add(H[t] &lt;= 3)</code>, and solve again. The new plan costs ${m1(SCEN[2].over - SCEN[0].over)} million more. That is the price of this wish, and nobody has to argue about whether it is "possible".</p>
<p>Now play the personnel office. Choose one additional rule after the other, and guess its price first.</p>
<div data-fig="scen"></div>
${tab(['Additional rule', 'Above the work itself', 'Price of the rule'], SCEN.map((s, i) => [s.n, m1(s.over), i ? m1(s.over - SCEN[0].over) : '']))}
<p>Look at the wishes about people. In our best plan, ten people leave in autumn. If at most two may leave in a month, it costs ${m1(SCEN[3].over - SCEN[0].over)} million. If nobody is ever dismissed, it costs ${m1(SCEN[5].over - SCEN[0].over)}. In a company with ${fmt(4205)} million of cost, this is ${pc((SCEN[5].over - SCEN[0].over) / 4205, 1)}. But in any factory some people go by themselves, perhaps one or two a month. Then a plan in which nobody is sent away costs only between ${pc((SCEN[3].over - SCEN[0].over) / 4205, 1)} and ${pc((SCEN[4].over - SCEN[0].over) / 4205, 1)} more, <b>if</b> you make it in January and not in September.</p>
<p>The model does not decide what is right. It takes away the excuse "we cannot afford it", or it shows that the excuse is true. This is a large part of the work of an operations researcher.</p>
<p>And the order of the prices teaches something as well. "No overtime at all" costs only ${m1(SCEN[1].over - SCEN[0].over)}. So overtime is not important in this factory. If you have only one day to improve something, do not spend it on overtime.</p>
<div data-ask="15"></div>` },
  { id: 'flat', lens: 'math', title: 'The top is flat', html: R`
<p>All these rules made the plan more expensive, but some of them only very little. Is there a reason for this?</p>
<p>Finance wants less stock. The peak of the best plan is ${fmt(1920)} hours, in May and June. How much does it cost to lower it? Here is a trick that experienced modelers use all the time: <b>let the goal and a limit change places</b>. {{brs}} So far: the lowest cost, whatever the stock. Now: the lowest peak, if the cost may be at most a little higher than the best.</p>
${tab(['The plan may cost', 'Lowest possible peak', 'Real cost of this plan'], [['the minimum', PEAK[0]], ['0.2% more', PEAK[1]], ['0.5% more', PEAK[2]], ['1% more', PEAK[3]]].map(([n, p]) => [n, fmt(Math.max(...p.I)) + ' hours', fmt(p.total, 1)]))}
<p>For less than half a percent, the peak falls to a <b>half</b>. The mathematics is the same as with the EOQ in S5: around the best point, the cost is flat. There are many plans that are nearly equally good, and they can be very different from each other. The solver shows you only one of them, and it is silent about the others.</p>
<p>So the exact optimum is not the most useful result. The most useful result is the bound: you know what is possible, and then you have some freedom, half a percent, to buy other good things with it: less stock, fewer dismissals, a plan that looks like the one from last month. If you only show "the optimal plan", you give this freedom away.</p>
<div data-ask="16"></div>
<div data-essay="0"></div>` },
  { id: 'drill5', lens: 'math', title: 'Practice: the price of a rule', html: R`<div data-drills="20-23"></div>` },
  /* ================= Part 6 ================= */
  { id: 'bend', lens: 'math', title: 'A line with a corner', html: R`
<p>Our model had straight lines everywhere. You may think that this is a serious limit for the whole method. It is, and it is smaller than you think. This part shows how much of the crooked world you can still describe.</p>
<p>The solver accepts only straight lines, but the world has corners. Think of overtime. The first 40 hours of a person cost 120, and the next 20 (Sundays) cost 160, so the cost curve has a corner. Cut it into two pieces, with one variable for each:</p>
$$O = A + B,\quad 0 \le A \le 40W,\quad 0 \le B \le 20W,\quad \text{cost } 0.12A + 0.16B$$
<p>Must you say "first use up $A$, then $B$"? You do not have to. $A$ is cheaper, so the solver takes it first by itself, and the goal does the work again.</p>
<p>Now the opposite. A supplier gives a discount: the first 1,000 boards cost 60, all further ones 50. The same trick, $A \le 1000$ and $B$ without a limit. What will the solver do? It buys only $B$, 200 boards for 50 each, and laughs. The discount was meant for those who had bought the first 1,000. The goal now works <b>against</b> the rule.</p>
<p>The border between the two cases is the word <b>convex</b> (T8). If each further unit costs more than the one before, the curve bends upwards, and pieces work alone. If each further unit gets cheaper, as with discounts, fixed costs and set-ups, you need a yes-or-no decision: "Did we buy the first 1,000?" This is a whole number, and the model becomes much harder (R4). So before you write a cost, ask: does the next one cost more, or less?</p>
<p>The same trick has been in our model from the beginning. The cost of changing the number of people, 8 up and 12 down, is a curve with a corner at 0. $H$ and $F$ are its two pieces. Any absolute value $|x|$ can be written like this: $x = u - v$ with $u, v \ge 0$, and $u + v$ in the cost.</p>
<div data-ask="17"></div>` },
  { id: 'worst', lens: 'math', title: 'As small as possible, for the worst case', html: R`
<p>A corner was the first crooked thing. Here is a second one. Sometimes you do not care about the sum but about the <b>worst</b> one, such as the highest stock of the year, the latest order, or the region with the longest delivery time. How do you write $\min \max(S_1, \dots, S_{12})$ with straight lines?</p>
<p>Invent one more variable $M$, and say that it is at least as large as all of them:</p>
$$\min M \quad\text{with}\quad S_t \le M \text{ for all } t$$
<p>$M$ is pressed down by the goal until it touches the largest stock. Then it cannot go any further. So at the end $M$ <b>is</b> the maximum, although no row says so. The table in Part 5 was made in this way.</p>
<p>It works for "make the largest as small as possible" and for "make the smallest as large as possible". It does not work the other way round: for "make the largest as large as possible", the solver would send $M$ to infinity. Again it is a question of convexity. And again the picture helps: a rope under tension finds its place alone, a rope that nobody pulls does not.</p>
<p>Be careful with such a goal. The solver now looks only at the worst month, so all others may be anything. In practice you combine both, the cost plus a small price for the maximum.</p>
<div data-ask="18"></div>` },
  { id: 'soft', lens: 'sc', title: 'Rules and wishes', html: R`
<p>The third crooked thing is not in the mathematics but in the language. "We never deliver late." Is this a rule? Ask what happens if a machine burns down in August. Then you deliver late, call the customers, and give a discount. So it was a <b>wish with a high price</b>. A law, the size of a building, the number of hours in a day: these are rules.</p>
<p>Write a wish as a [[soft constraint::A limit that may be broken for a price. A variable measures by how much it is broken, and it costs money in the goal]]. A variable $L_t \ge 0$ measures the hours that are late, and it goes into the balance and into the goal:</p>
$$S_t - L_t = S_{t-1} - L_{t-1} + 160W_t + O_t - D_t \qquad\qquad \text{cost} + 0.06\,L_t$$
<p>With a price of 60 thousand VND per hour and month, the solver delays 160 hours in October, about 80 desks for one month, and saves 4 million. You see at once whether it is worth talking about. (It is not.)</p>
<p>Brown and Rosenthal, with several decades of real projects, give the same advice: make limits elastic, with a price. {{brs}} There are two reasons. A plan with a small break and a price is useful, and the message "infeasible" is not. And the price forces somebody to say how much a wish is really worth. If a manager answers "infinitely much" to every question, the model has no solution, and neither has the company.</p>
<div data-ask="19"></div>` },
  { id: 'shift', lens: 'data', title: 'Another story, the same machine', html: R`
<p>You have learned to model with desks. Is it an art for furniture factories? Take something quite different, with real numbers. A British online shop received these orders in the spring of 2011. {{ret}} You know them from T6. One person picks and packs 2 orders an hour. On most days it is quiet in the morning and busy at noon. You want enough people for 9 of 10 days, so take the 90% quantile of the orders in each hour, and divide by 2:</p>
${tab(['Hour', ...HRS.map(h => h)], [['Orders, mean', ...AVG.map(v => fmt(v, 1))], ['Orders, 90%', ...Q90.map(v => fmt(v, 1))], ['People', ...NEED]])}
<p>Together these are ${sum(NEED)} hours of work. But people do not come for one hour. A shift is 8 hours, and it can start at 8, 9, 10 or 11. How many people start when? Try it yourself first.</p>
<div data-fig="shift"></div>
<p>Now the model. The decisions are $x_8, x_9, x_{10}, x_{11}$, the people who start at these hours. For each hour, all who are there must be enough. At 12 o'clock everybody is there, so $x_8 + x_9 + x_{10} + x_{11} \ge ${NEED[4]}$. At 9 there are only two groups, so $x_8 + x_9 \ge ${NEED[1]}$. The goal is to use as few hours as possible. Dantzig proposed exactly this model in 1954, as a comment on a paper about toll booths at the tunnels of New York. {{dn5}} It is still the core of most programs for shift planning.</p>
<p>The best solution needs 7 shifts, 56 hours, for ${sum(NEED)} hours of work. If you also allow short shifts of 4 hours that cost 15% more per hour, it needs the cost of 52.6 hours. The solver takes only one of them.</p>
<p>Look at what has happened here. There is no stock, no month, no money. And still you saw it at once: decisions, a goal, one row for each hour. This is the reason why it is worth learning to model. A good model is a sentence in a language, and the solver understands everything that you can say in this language.</p>
<div data-ask="20"></div>
<div data-run="3"></div>` },
  { id: 'drill6', lens: 'math', title: 'Practice: tricks', html: R`<div data-drills="24-28"></div>` },
  /* ================= Part 7 ================= */
  { id: 'empty', lens: 'math', title: 'Two rules fight each other', html: R`
<p>Everything so far went well. In your own work, the first answer will usually be a strange one. There are two kinds: no answer at all, or an answer that is too good. Begin with the first kind.</p>
<p>On Thursday the model says "infeasible". It has forty rows, and no plan can meet all of them. The solver does not say which ones are wrong, because no single one is wrong. They only do not fit <b>together</b>. How do you find them?</p>
<p>Method 1: remove rules one after the other. Take a rule out and solve again. If the model is still infeasible, this rule was not needed for the fight, so leave it out. If it is now feasible, the rule is a part of the fight, so put it back. When you have tested all of them once, only a small group is left that cannot live together, and every one of them is needed for the fight. It is called an [[irreducible infeasible set::A small group of rules that cannot all be true, but if you take away any one of them, the others can. Short: IIS]], and this way to find it is a deletion filter. {{chk}} Professional solvers do it with one command.</p>
<p>Go through the steps in the figure. Before each step, guess whether the rule belongs to the fight.</p>
<div data-fig="fight"></div>
<p>Method 2: make all rules soft, with the same price, and solve. The solver then breaks as little as possible, and you see where it hurts. This works also if there are several fights at once.</p>
<p>An infeasible model is not a failure. It is often the most valuable message of the whole project: "The contract for 420 cabinets, the holidays in February and the rule about overtime do not fit together." The company would have found that out in March, with angry customers. Now it is January.</p>
<div data-ask="21"></div>` },
  { id: 'forgot', lens: 'sc', title: 'Too good to be true', html: R`
<p>The second kind of strange answer is more dangerous, because it does not look like a problem. It looks like success. If a result is too good, something is missing in the model, and the form of the result often tells you what:</p>
${tab(['What you see', 'What is probably missing'], [['The stock at the end of the year is 0', 'The world ends in December, says the model. It sells everything, because nobody told it about January. In our case this "saves" 27.5 million'], ['Production of 40,000 desks, unbounded', 'A limit on what can be sold'], ['The cost is negative', 'A sign. Often in a balance: something is created out of nothing'], ['Nothing is produced at all', 'You minimize the cost and forgot that customers want something'], ['Everything comes from one supplier, in one day', 'A capacity, or a cost that rises with the amount'], ['1,000 people for one hour', 'A rule about shifts, or about the size of the building']])}
<p>Brown and Rosenthal recommend to put a limit on <b>every</b> variable, even if it seems unnecessary. Can we have more than 60 workers? We cannot, because there are 60 places in the canteen, so write this limit down. In the solution, look whether any variable stands at such a limit. If one does, something is wrong. {{brs}}</p>
<p>And build a model like a house, not like a cake. Begin with one product and two months, solve it, and check it by hand. Then add the third month, and then the overtime. After each step, make one small test. If something breaks, you know which brick it was. People who write 200 lines first and press the button then spend the rest of the week searching.</p>
<div data-ask="22"></div>
<div data-run="4"></div>` },
  { id: 'trust', lens: 'data', title: 'Five tests before you show it', html: R`
<p>The model gives a sensible plan now. Do you dare to show it? A bridge is tested before the first truck drives over it. For a model there are five loads. The first one is the heaviest, and it is the one that people most often leave out:</p>
<ol><li><b>Judge it with another program.</b> Put the plan of the solver into the function <code>cost</code> of S10. If both give the same cost and the same stock, the model means what you meant. This is the strongest test of all, and it takes a minute.</li><li><b>Let it judge an old plan.</b> Fix the variables at what the company really did last year. Is it infeasible? Then a rule in your model is stricter than reality, or a rule was broken last year. Both are interesting.</li><li><b>Extreme numbers.</b> No demand: is the cost only the wages of the people who are there? Free storage: does it become a level plan? Free hiring: a chase plan? You know the answers from S10.</li><li><b>Change the data a little.</b> All costs plus or minus 20%, one after the other. If the plan stays similar, good. If it jumps, tell the owner on which number it depends.</li><li><b>Change only what must change.</b> If you solve again next month, small changes in the data can turn the plan upside down, for a gain of 0.1%. The workshop will hate you. Add a price for differences from the last plan. {{brs}} It is an absolute value, and you know how to write it.</li></ol>
<p>The same authors warn about the shadow prices, too. They are exact, but only for a tiny change in one number. If the owner asks "what if the demand is 10% higher?", do not multiply. Solve it again with the new demand. {{brs}} It takes a second. (The answer: ${fmt(4614.9, 1)} million, 33 people in summer.)</p>
<div data-ask="23"></div>` },
  { id: 'report', lens: 'sc', title: 'Say it without the word "constraint"', html: R`
<p>All your tests have convinced <b>you</b>. The owner will not read your model, but he must trust it anyway. What helps him?</p>
<ul><li>Show the plan in the form that he already uses: the same table as last year, the same units.</li><li>Explain it with two or three <b>reasons</b>, not with the method: "The ten people come in May, because everything that we build earlier lies too long."</li><li>Show what one of his own rules costs. Then he sees that the model listens to him.</li><li>Say where the model knows nothing. "It does not know that Mr. Binh retires in June."</li><li>Offer a choice between two good plans.</li></ul>
<p>Compare this with the first morning of the lesson. Four people told you four different things. The model has not replaced any of them. It has made their sentences precise enough to live together in one plan.</p>
<div data-essay="1"></div>
<div data-essay="2"></div>` },
  { id: 'drill7', lens: 'math', title: 'Practice: find the mistake', html: R`<div data-drills="29-32"></div>` }],
  mine: [[R`Explain it`, R`Explain to a friend what a model for planning is, with the shifts of a small café as the example. He should be able to name the decisions, the goal and the limits himself at the end.`], [R`Use it`, R`Write down one week of your own life as a model: what you decide, what you want, and three limits. Turn each limit into a formula and test it with one true and one false example.`], [R`Doubt it`, R`Someone shows you "the optimal plan" with a cost that is 0.3% below the plan of last year. Which questions would you ask about the model, and what would you do with the freedom that lies in this 0.3%?`]],
  asks: [
    { q: 'Which of these is <b>data</b> in the model of the week, and not a decision?', opts: [['The number of boards that have arrived', 'Somebody else has decided it already.'], ['The number of desks', 'This is what you choose.'], ['The number of unused hours', 'It follows from your decision.']] },
    { q: 'How do you write "at most 20% of the pieces may be cabinets", with $d$, $s$, $k$?', opts: [['$k \\le 0.2\\,(d + s + k)$', 'The share refers to all pieces, also to the cabinets themselves.'], ['$k \\le 0.2\\,(d + s)$', 'This is 20% of the others. With 100 others you could make 20 cabinets, and these are only 16.7% of all.'], ['$0.2k \\le d + s + k$', 'This is always true and forbids nothing.']] },
    { q: '"Each table needs 4 chairs." $t$ tables, $c$ chairs, at least enough. Which row is right?', opts: [['$c \\ge 4t$', 'Test: 10 tables, 40 chairs. $40 \\ge 40$.'], ['$4c \\ge t$', 'Test: 10 tables and 3 chairs would be allowed.'], ['$t \\ge 4c$', 'Test: 10 tables and 40 chairs would be forbidden.']] },
    { q: 'A machine paints 15 doors per hour. How many hours are used by 120 doors? This number stands in the row "hours".', num: 8, tol: .01, hint: 'One door needs $\\frac{1}{15}$ hour.', why: '$\\frac{120}{15} = 8$. In the row stands $\\frac{1}{15}x$, not $15x$.' },
    { q: 'A solver only minimizes and only knows $\\le$. How do you give it $\\max 5x$ with $x \\ge 3$ and $x \\le 10$?', opts: [['$\\min -5x$ with $-x \\le -3$ and $x \\le 10$', 'Both signs are turned. The answer is $x = 10$, with the value −50.'], ['$\\min 5x$ with $-x \\le -3$ and $x \\le 10$', 'This would give $x = 3$.'], ['$\\min -5x$ with $x \\le -3$ and $x \\le 10$', 'Now $x$ must be negative.']] },
    { q: 'The solver says 315 desks, 280 shelves, 30 cabinets. How many boards would be used by 300 desks, 280 shelves and 40 cabinets?', num: 1920, tol: .5, hint: '$2d + 4s + 5k$', why: '$600 + 1{,}120 + 200 = 1{,}920$. That is 20 more than there are.' },
    { q: 'A supplier offers additional boards for 60 thousand VND each, more than the normal price that is already in the margins. A board has the shadow price 56.5. What do you do?', opts: [['Do not buy', 'One more board brings only 56.5.'], ['Buy as many as possible', 'You lose 3.5 with each one.'], ['Buy one', 'Also the first one costs more than it brings.']] },
    { q: 'Why is the stock a variable, although nobody "decides" it directly?', opts: [['It makes the rows short: each row speaks only about one month', 'Without it, December would contain all months of the year.'], ['Because the solver needs at least five variables', 'It does not.'], ['Because the stock is unknown', 'It follows exactly from the other numbers.']] },
    { q: 'The stock at the end of March is 900. In April 25 people work 160 hours each, with 200 hours of overtime. The demand is 4,300. What is the stock at the end of April?', num: 800, tol: .5, hint: 'Before + in − out.', why: '$900 + 4{,}000 + 200 - 4{,}300 = 800$.' },
    { q: 'Why does the best plan never hire and dismiss in the same month?', opts: [['Fewer of both gives the same number of workers for less money', 'The goal does the work, and no rule is needed.'], ['Because the law forbids it', 'The model knows nothing about it.'], ['Because the solver is tested for it', 'It does not know what the variables mean.']] },
    { q: 'How many variables has the model for 52 weeks?', num: 260, tol: .5, hint: '5 for each period.', why: '$5 \\cdot 52 = 260$. The number of places in the table grows with the square, the number of filled places does not.' },
    { q: 'The solver finds 4,198.16. A colleague says: "With some work, I can find 4,150." What do you answer?', opts: [['Then your plan breaks one of the rules, or our models are different', 'The solver has proved that nothing below 4,198.16 meets all rules.'], ['Great, let us use it', 'First look which rule it breaks.'], ['The solver sometimes misses the best plan', 'For a linear model it does not, apart from tiny rounding errors.']] },
    { q: 'Overtime becomes much more expensive. What do you expect in the plan?', opts: [['People come earlier or more people come, and the peak is covered from stock', 'In our case six people come in April already.'], ['Nothing changes', 'The plan uses 960 hours of overtime.'], ['More dismissals in summer', 'The factory needs hours there.']] },
    { q: 'A desk needs 2 hours. How much more expensive is it, in thousand VND, to make one more desk for August than one more for February?', num: 144, tol: .5, hint: 'Take the two prices from the table: 120 and 48.', why: '$2 \\cdot (120 - 48) = 144$.' },
    { q: 'The best plan with half people costs 500. You round it by hand to a plan that costs 508 and meets all limits. How far can it be from the best plan with whole people, at most, in percent?', num: 1.6, tol: .01, hint: 'The best plan with whole people costs at least 500.', why: '$508/500 - 1 = 1.6\\%$. It can also be the best one already.' },
    { q: 'A new rule is added to a model with a minimum. What can happen to the best cost?', opts: [['It stays the same or rises', 'With one more rule, some plans are forbidden, and no new ones appear.'], ['It can fall', 'Every plan that is allowed now was allowed before.'], ['It always rises', 'If the old best plan meets the new rule, nothing changes.']] },
    { q: 'What does it mean that "the top is flat"?', opts: [['There are very different plans that cost nearly the same', 'So you can buy other advantages for very little money.'], ['All plans cost the same', 'Chase and level cost much more.'], ['The solver has stopped too early', 'It has found the best one.']] },
    { q: 'A carrier takes 8 per km for the first 100 km and 6 for each further km. You cut the distance into $A \\le 100$ and $B$. Does it work without a yes-or-no decision, if you minimize?', opts: [['No, the solver would use the cheap kilometers first', 'Falling prices bend the curve the wrong way.'], ['Yes, as with overtime', 'Overtime becomes more expensive, not cheaper.'], ['Yes, if $B$ has a limit, too', 'The solver would still begin with $B$.']] },
    { q: 'You want the smallest delivery of three trucks to be as large as possible. How?', opts: [['$\\max M$ with $M \\le x_1$, $M \\le x_2$, $M \\le x_3$', 'The goal pulls $M$ up, until it hits the smallest one.'], ['$\\max M$ with $M \\ge x_1$, $M \\ge x_2$, $M \\ge x_3$', 'Then nothing holds $M$, and it goes to infinity.'], ['$\\max x_1 + x_2 + x_3$', 'This makes the sum large. One truck can stay empty.']] },
    { q: 'Which of these is a real rule and not a wish?', opts: [['A truck may carry at most 24 tons', 'Physics and the law.'], ['We deliver every order within 24 hours', 'If a truck breaks down, it will not be true. So it has a price.'], ['We do not work on Sundays', 'It may be a strong wish. But ask what happens in an emergency.']] },
    { q: 'In the shift model, who is working at 16 o\'clock (from 16 to 17)? Shifts of 8 hours start at 8, 9, 10, 11.', opts: [['Those who started at 9, 10 or 11', 'The first group leaves at 16.'], ['All four groups', 'The first group has worked from 8 to 16.'], ['Only those who started at 10 or 11', 'The group of 9 works until 17.']] },
    { q: 'You take a rule out of an infeasible model. It is still infeasible. What do you know?', opts: [['The fight happens without this rule', 'So you can leave it out while you search.'], ['This rule is the reason', 'Then the model would be feasible now.'], ['Nothing', 'You know that the others alone already fight.']] },
    { q: 'A model for one year always ends with an empty warehouse. What is the best repair?', opts: [['A rule for the stock at the end, or a longer horizon', 'Then the next year exists for the model.'], ['A higher storage cost', 'This makes it worse.'], ['Delete December', 'Then the world ends in November.']] },
    { q: 'You set the storage cost to 0. Which plan do you expect?', opts: [['A level plan with few changes', 'Then stock is free, and only changes and overtime cost money.'], ['A chase plan', 'This is the result of free hiring and dismissal.'], ['The same plan', 'The storage cost was 127 of the 365 million.']] }],
  essays: [
    { q: 'You have two plans. Plan A is the cheapest. Plan B costs 0.4% more, needs half the stock and only 9 more people in summer. Which one do you recommend to the owner, and how do you explain it? 60 to 110 words.', min: 34, answer: R`<p>I recommend plan B. It costs about 18 million VND more than the cheapest plan, on a total of 4,205 million.</p><p>For this we get two things. The highest stock falls from 1,920 to 960 hours, so we have about 190 million less in the warehouse in May, and we do not need additional space. And if the summer is weaker than expected, we have fewer desks that nobody wants.</p><p>The difference of 0.4% is much smaller than the error of our demand forecast. The cheapest plan is only the cheapest if the forecast is exactly right.</p>`, points: ['You named one plan clearly.', 'You compared the additional cost with something: the total, or the forecast error.', 'You said what one gets for it, in money, space or risk.', 'You did not hide that A is cheaper.'] },
    { q: 'The production manager says: "I have done this for 20 years. Your computer has never seen a workshop." Answer in 60 to 110 words. Take him seriously, and suggest a test in which both of you can learn something.', min: 34, answer: R`<p>You are right, it has not. It only knows what we tell it, and I am sure that something is missing.</p><p>May I propose a test? You write down your plan for next year, as you would make it. I put it into the same calculation. If the program says that your plan is not possible, then one of my rules is wrong, and you can tell me which one. If your plan is possible, we compare the costs line by line.</p><p>Last week, for example, the program wanted ten new people in one month. You would have told me at once that nobody can train them. Now this is a rule.</p>`, points: ['You agreed with what is true in his sentence.', 'You asked for his plan and used it as a test for the model.', 'You said that a difference can also mean a mistake in the model.', 'You gave an example in which his knowledge improved the model.'] },
    { q: 'Explain the plan to the owner in 90 to 150 words, without the words "model", "constraint", "variable" and "optimal". Say why ten people come in May, why there is overtime in August, and what the plan does not know.', min: 48, answer: R`<p>We start the year with our 20 people. In January and February there is a little less to do, so they build some stock.</p><p>In May ten people join us for five months. If they came earlier, their desks would lie in the warehouse for too long before August. If they came later, we would have to pay for much more overtime.</p><p>August stays a problem. The peak is so short that new contracts do not pay. So everybody works about 32 hours more in this month, inside the limit of the law.</p><p>In October we go back to 23, and at the end of the year to 20.</p><p>The plan costs 56 million less than two fixed seasons. It does not know how good the new people will be, and it believes that our forecast is right. So I would like to look at it again in April, before we sign.</p>`, points: ['The order follows the year, not the method.', 'You gave a reason for May and a reason for the overtime.', 'You used one number for the money and compared it with something.', 'You named at least one thing that the plan does not know.', 'The four words do not appear.'] }],
  runs: [
    { task: 'The week of the factory. <code>linprog</code> looks for the <b>smallest</b> value of <code>c @ x</code>, with <code>A_ub @ x <= b_ub</code> and limits for each variable in <code>bounds</code>. Complete the three gaps. The first run loads the solver and takes a moment.', start: R`import numpy as np
from scipy.optimize import linprog

#              desk  shelf  cabinet
c = np.array([2157,  1248,   2555])       # thousand VND per piece
A = np.array([[  2,     1,      3],       # hours
              [  2,     4,      5]])      # boards
b = np.array([1000, 1900])

r = linprog(        , A_ub=A, b_ub=b, bounds=[(0, None), (0, None), (        )])

print(r.message)
print("plan:", r.x)
profit = 
print("profit:", profit)
print("left over:", r.slack)
print("one more hour or board brings:", -r.ineqlin.marginals)`, check: R`
assert r.status == 0, "The solver did not find a plan."
assert abs(r.x[2] - 30) < 1e-6, "The hotel gets at least 30 cabinets: the third pair in bounds is (30, None)."
assert abs(r.x[0] - 315) < 1e-6, "The solver looks for the smallest value. To get the largest profit, give it -c."
assert abs(profit - 1105545) < 1e-3, "The solver has minimized -c @ x. The profit is c @ r.x, or -r.fun."`, hint: 'Minimize <code>-c</code>. The cabinets go from 30 to <code>None</code>. The profit is <code>-r.fun</code>.', answer: R`import numpy as np
from scipy.optimize import linprog

#              desk  shelf  cabinet
c = np.array([2157,  1248,   2555])       # thousand VND per piece
A = np.array([[  2,     1,      3],       # hours
              [  2,     4,      5]])      # boards
b = np.array([1000, 1900])

r = linprog(-c, A_ub=A, b_ub=b, bounds=[(0, None), (0, None), (30, None)])

print(r.message)
print("plan:", r.x)
profit = -r.fun
print("profit:", profit)
print("left over:", r.slack)
print("one more hour or board brings:", -r.ineqlin.marginals)`, done: 'This was a real solver, the same one that companies use. Change the 1000 hours to 1001 and look at the profit: it grows by exactly 1,022.' },
    { task: 'The year of S10. The table is filled in a loop over the months. The rows of the people are done. Write the two missing entries in the row of the stock: <code>stock now - stock before - 160 * workers - overtime = -demand</code>.', start: R`import numpy as np
from scipy.optimize import linprog

D = np.array([3200, 2400, 3200, 3680, 4000, 4800, 6080, 6400, 4800, 3680, 3200, 2560])
n = 12
W, H, F, O, S = 0, 12, 24, 36, 48             # first column of each kind
c = np.repeat([12.8, 8, 12, 0.12, 0.012], n)

E, e = np.zeros((24, 60)), np.zeros(24)       # rows with =
for t in range(n):
    E[t, W+t], E[t, H+t], E[t, F+t] = 1, -1, 1          # people
    if t > 0: E[t, W+t-1] = -1
    else:     e[t] = 20
    E[n+t, S+t] = 1                                     # stock
    E[n+t, W+t] = 
    E[n+t, O+t] = 
    if t > 0: E[n+t, S+t-1] = -1
    e[n+t] = -D[t] + (800 if t == 0 else 0)

A = np.zeros((12, 60))                        # overtime <= 40 * workers
for t in range(n):
    A[t, O+t], A[t, W+t] = 1, -40

bounds = [(0, None)] * 59 + [(800, None)]     # the last stock
r = linprog(c, A_ub=A, b_ub=np.zeros(12), A_eq=E, b_eq=e, bounds=bounds)

print(r.message)
print("cost:", round(r.fun, 2))
for name, k in [("workers", W), ("overtime", O), ("stock", S)]:
    print(f"{name:9}", np.round(r.x[k:k+12], 1))
print("entries that are not 0:", (E != 0).sum() + (A != 0).sum() + 1)`, check: R`
assert E[12, 0] == -160 and E[12, 36] == -1, "Workers bring 160 hours each, overtime 1. Both stand on the left side with a minus."
assert abs(r.fun - 4198.16) < 0.01, "The best cost is 4198.16."`, hint: 'Bring everything except the demand to the left: −160 and −1.', answer: R`import numpy as np
from scipy.optimize import linprog

D = np.array([3200, 2400, 3200, 3680, 4000, 4800, 6080, 6400, 4800, 3680, 3200, 2560])
n = 12
W, H, F, O, S = 0, 12, 24, 36, 48             # first column of each kind
c = np.repeat([12.8, 8, 12, 0.12, 0.012], n)

E, e = np.zeros((24, 60)), np.zeros(24)       # rows with =
for t in range(n):
    E[t, W+t], E[t, H+t], E[t, F+t] = 1, -1, 1          # people
    if t > 0: E[t, W+t-1] = -1
    else:     e[t] = 20
    E[n+t, S+t] = 1                                     # stock
    E[n+t, W+t] = -160
    E[n+t, O+t] = -1
    if t > 0: E[n+t, S+t-1] = -1
    e[n+t] = -D[t] + (800 if t == 0 else 0)

A = np.zeros((12, 60))                        # overtime <= 40 * workers
for t in range(n):
    A[t, O+t], A[t, W+t] = 1, -40

bounds = [(0, None)] * 59 + [(800, None)]     # the last stock
r = linprog(c, A_ub=A, b_ub=np.zeros(12), A_eq=E, b_eq=e, bounds=bounds)

print(r.message)
print("cost:", round(r.fun, 2))
for name, k in [("workers", W), ("overtime", O), ("stock", S)]:
    print(f"{name:9}", np.round(r.x[k:k+12], 1))
print("entries that are not 0:", (E != 0).sum() + (A != 0).sum() + 1)`, done: 'Sixty decisions, solved before you lifted your finger from the button. The hard part was the sign of 160.' },
    { files: 1, task: 'The same year in the modeling language, now with whole people. Write the balance of the stock and the rule for the overtime. Then add <b>one wish of your own</b> in the marked place and look at its price.', start: MOD + CASE + '\n' + YEAR + R`
for t in T:
    people_before = W[t-1] if t > 0 else 20
    stock_before  = S[t-1] if t > 0 else 800
    m.add(W[t] == people_before + H[t] - F[t], f"people {t}")
    m.add(                                   , f"stock {t}")
    m.add(                                   , f"overtime {t}")
    # your own wish here, for example  m.add(H[t] <= 3)
m.add(S[11] >= 800, "end")

m.min(total(12.8 * W[t] + 8 * H[t] + 12 * F[t] + 0.12 * O[t] + 0.012 * S[t] for t in T))
print(m.solve(), round(m.value, 2), " more than the best plan:", round(m.value - 4205.12, 2))
print("workers: ", [round(W[t].value) for t in T])
print("overtime:", [round(O[t].value) for t in T])
print("stock:   ", [round(S[t].value) for t in T])`, check: R`
assert m.status == "optimal", "The model has no plan. Is your wish too strong?"
assert m.value > 4205.11, "The plan is too cheap. Is a rule missing? Both m.add need a rule with == or <=."
s = 800
for t in T:
    s += 160 * W[t].value + O[t].value - D[t]
    assert abs(s - S[t].value) < 1e-3, f"In month {t + 1} the stock is not what was there + production - demand."
    assert O[t].value <= 40 * W[t].value + 1e-3, f"In month {t + 1} there is more overtime than 40 hours per person."`, hint: '<code>S[t] == stock_before + 160 * W[t] + O[t] - D[t]</code> and <code>O[t] <= 40 * W[t]</code>.', answer: MOD + CASE + '\n' + YEAR + R`
for t in T:
    people_before = W[t-1] if t > 0 else 20
    stock_before  = S[t-1] if t > 0 else 800
    m.add(W[t] == people_before + H[t] - F[t], f"people {t}")
    m.add(S[t] == stock_before + 160 * W[t] + O[t] - D[t], f"stock {t}")
    m.add(O[t] <= 40 * W[t], f"overtime {t}")
    # your own wish here, for example  m.add(H[t] <= 3)
m.add(S[11] >= 800, "end")

m.min(total(12.8 * W[t] + 8 * H[t] + 12 * F[t] + 0.12 * O[t] + 0.012 * S[t] for t in T))
print(m.solve(), round(m.value, 2), " more than the best plan:", round(m.value - 4205.12, 2))
print("workers: ", [round(W[t].value) for t in T])
print("overtime:", [round(O[t].value) for t in T])
print("stock:   ", [round(S[t].value) for t in T])`, done: 'Compare it with the boxed model in Part 3. Line by line, it is the same text. Your check has followed the stock by hand and agrees with the solver.' },
    { files: 1, task: 'The shifts of the real shop. <code>need</code> is calculated from the orders. Write the rule for each hour: all shifts in which somebody works at this hour must together be enough.', start: 'import pandas as pd\nimport numpy as np\n' + MOD + R`
a = pd.read_csv("arrivals.csv")                      # day, minute of the day
a["hour"] = a["minute"] // 60
per_day = a.pivot_table(index="day", columns="hour", values="minute", aggfunc="count", fill_value=0)
need = {h: int(np.ceil(per_day[h].quantile(0.9) / 2)) for h in range(8, 19)}
print("need:", need, " hours of work:", sum(need.values()))

shifts = [(s, 8) for s in range(8, 12)] + [(s, 4) for s in range(8, 16)]   # (start, length)
cost = {8: 8, 4: 4 * 1.15}

m = Model("shifts")
x = m.vars("people", shifts, whole=True)
for h in need:
    m.add(total(x[s, n] for s, n in shifts if               ) >= need[h], f"{h} o'clock")
m.min(total(cost[n] * x[s, n] for s, n in shifts))
print(m.solve(), round(m.value, 2))
for s, n in shifts:
    if x[s, n].value > 0:
        print(f"{x[s, n].value:.0f} people from {s} to {s + n}")`, check: R`
assert m.status == "optimal", "No plan found."
for h in need:
    there = sum(x[s, n].value for s, n in shifts if s <= h < s + n)
    assert there >= need[h] - 1e-6, f"At {h} o'clock {there:.0f} people are there, and {need[h]} are needed. When does a shift contain the hour h?"
assert abs(m.value - 52.6) < 1e-6, "The best plan costs 52.6."`, hint: 'A shift from <code>s</code> to <code>s + n</code> contains the hour <code>h</code>, if <code>s <= h < s + n</code>.', answer: 'import pandas as pd\nimport numpy as np\n' + MOD + R`
a = pd.read_csv("arrivals.csv")                      # day, minute of the day
a["hour"] = a["minute"] // 60
per_day = a.pivot_table(index="day", columns="hour", values="minute", aggfunc="count", fill_value=0)
need = {h: int(np.ceil(per_day[h].quantile(0.9) / 2)) for h in range(8, 19)}
print("need:", need, " hours of work:", sum(need.values()))

shifts = [(s, 8) for s in range(8, 12)] + [(s, 4) for s in range(8, 16)]   # (start, length)
cost = {8: 8, 4: 4 * 1.15}

m = Model("shifts")
x = m.vars("people", shifts, whole=True)
for h in need:
    m.add(total(x[s, n] for s, n in shifts if s <= h < s + n) >= need[h], f"{h} o'clock")
m.min(total(cost[n] * x[s, n] for s, n in shifts))
print(m.solve(), round(m.value, 2))
for s, n in shifts:
    if x[s, n].value > 0:
        print(f"{x[s, n].value:.0f} people from {s} to {s + n}")`, done: 'From 3,146 real orders to a shift plan in twenty lines. The first half is data work, the second half is one sentence in mathematics.' },
    { files: 1, task: 'This model has two mistakes. The cost is wrong, and the plan throws finished work away. Find both, repair them, and get the right cost of the simple model without whole numbers, 4198.16. The printed table helps: look at the stock and at the workers.', start: MOD + CASE + '\n' + YEAR.replace(', whole=True', '') + R`
for t in T:
    people_before = W[t-1] if t > 0 else 20
    stock_before  = S[t-1] if t > 0 else 800
    m.add(W[t] == people_before + H[t] - F[t])
    m.add(S[t] <= stock_before + 160 * W[t] + O[t] - D[t])
    m.add(O[t] <= 40 * W[t])
m.add(S[11] >= 800)
m.min(total(12.8 * W[t] + 8 * H[t] + 12 * F[t] + 0.12 * O[t] + 12 * S[t] for t in T))

print(m.solve(), round(m.value, 2))
stock = 800
for t in T:
    stock += 160 * W[t].value + O[t].value - D[t]
    print(f"month {t+1:2}  workers {W[t].value:6.1f}  overtime {O[t].value:6.0f}  stock in the model {S[t].value:6.0f}  real stock {stock:6.0f}")`, check: R`
assert abs(m.value - 4198.16) < 0.01, "Not yet. Mistake 1: what does <= allow in the balance of the stock? Mistake 2: compare the units in the goal."
assert sum(q.sign == "==" for q in m.rules) == 24, "The cost is right now. But one mistake is still there: <= in the balance of the stock allows work to disappear."`, hint: 'With <code><=</code>, finished work may disappear. And 12 thousand is 0.012 million.', answer: MOD + CASE + '\n' + YEAR.replace(', whole=True', '') + R`
for t in T:
    people_before = W[t-1] if t > 0 else 20
    stock_before  = S[t-1] if t > 0 else 800
    m.add(W[t] == people_before + H[t] - F[t])
    m.add(S[t] == stock_before + 160 * W[t] + O[t] - D[t])
    m.add(O[t] <= 40 * W[t])
m.add(S[11] >= 800)
m.min(total(12.8 * W[t] + 8 * H[t] + 12 * F[t] + 0.12 * O[t] + 0.012 * S[t] for t in T))

print(m.solve(), round(m.value, 2))
stock = 800
for t in T:
    stock += 160 * W[t].value + O[t].value - D[t]
    print(f"month {t+1:2}  workers {W[t].value:6.1f}  overtime {O[t].value:6.0f}  stock in the model {S[t].value:6.0f}  real stock {stock:6.0f}")`, done: 'The program had no error message, only a strange answer. The column "real stock" found the mistake with <code><=</code>: a second calculation next to the model. With the right storage price this mistake does not change the result at all. It would have waited quietly for the year in which storing becomes expensive.' }],
  drills: [
    /* Part 1: 0-4 */
    { s: 'Put a plan into the rows', make: r => { const a = [r.int(1, 5), r.int(1, 5), r.int(1, 6)], x = [r.int(5, 60), r.int(5, 60), r.int(5, 60)], u = sum(a.map((v, i) => v * x[i])), b = u + r.int(-30, 60); return { q: `The row is $${a[0]}x + ${a[1]}y + ${a[2]}z \\le ${b}$. The plan is $x = ${x[0]}$, $y = ${x[1]}$, $z = ${x[2]}$. How much is left? (Negative, if the limit is broken.)`, num: b - u, tol: .01, hint: 'Right side minus left side.', steps: [`Left: $${a.map((v, i) => `${v} \\cdot ${x[i]}`).join(' + ')} = ${u}$`, `$${b} - ${u} = ${plain(b - u)}$`] }; } },
    { s: 'A share as a row', make: r => { const p = r.pick([.1, .2, .25, .3, .4, .6]), y = r.int(2, 30) * 10; return { q: `At least ${pc(p)} of all pieces must be desks. You make ${y} other pieces. What is the smallest number of desks, as a whole number?`, num: Math.ceil(p * y / (1 - p) - 1e-9), tol: .01, hint: `$d \\ge ${p}\\,(d + ${y})$`, steps: [`$${plain(1 - p, 2)}\\,d \\ge ${plain(p * y, 2)}$`, `$d \\ge ${plain(p * y / (1 - p), 2)}$, so ${Math.ceil(p * y / (1 - p) - 1e-9)}`] }; } },
    { s: 'Which formula is right?', make: r => { const n = r.int(2, 9), [a, b] = r.pick([['boxes', 'pallets'], ['wheels', 'carts'], ['bottles', 'crates'], ['drivers', 'trucks'], ['screws', 'shelves']]), k = r.int(0, 1), x = r.int(3, 20); return { q: `"There are ${n} times as many ${a} as ${b}." Formula 1: ${k ? `$${n}a = b$` : `$a = ${n}b$`}. Formula 2: ${k ? `$a = ${n}b$` : `$${n}a = b$`}. ($a$: ${a}, $b$: ${b}.) Take the right formula. How many ${a} belong to ${x} ${b}?`, num: n * x, tol: .01, hint: `Which are more, ${a} or ${b}?`, steps: [`Formula ${k ? 2 : 1} is right: $a = ${n}b$`, `$${n} \\cdot ${x} = ${n * x}$`] }; } },
    { s: 'Pieces per hour in a row of hours', make: r => { const p = r.pick([4, 5, 6, 8, 10, 12, 15, 20]), q = r.pick([3, 4, 5, 6, 10, 12]), x = r.int(2, 20) * p, y = r.int(2, 20) * q; return { q: `A machine makes ${p} doors or ${q} tops per hour. How many hours do ${x} doors and ${y} tops need?`, num: x / p + y / q, tol: .01, hint: 'Hours per piece are 1 divided by pieces per hour.', steps: [`$\\frac{${x}}{${p}} + \\frac{${y}}{${q}} = ${x / p} + ${y / q} = ${x / p + y / q}$`] }; } },
    { s: 'Start more than you need', make: r => { const f = r.int(2, 15), n = r.int(5, 60) * 20; return { q: `${f}% of the pieces are scrap. ${fmt(n)} good pieces are needed. How many must be started? One decimal.`, num: n / (1 - f / 100), tol: .06, hint: `Only ${100 - f}% of the started pieces are good.`, steps: [`$${plain(1 - f / 100, 2)}\\,x = ${n}$`, `$x = ${plain(n / (1 - f / 100), 1)}$. Not ${plain(n * (1 + f / 100), 1)}`] }; } },
    /* Part 2: 5-9 */
    { s: 'The value of the goal', make: r => { const c = [r.int(5, 40) * 10, r.int(5, 40) * 10, r.int(5, 40) * 10], x = [r.int(0, 50), r.int(0, 50), r.int(1, 50)]; return { q: `$\\max\\; ${c[0]}x + ${c[1]}y + ${c[2]}z$. The solver minimizes and gets the coefficients with a minus. The plan is $(${x.join(', ')})$. Which value does the solver print?`, num: -sum(c.map((v, i) => v * x[i])), tol: .01, hint: 'It prints the smallest value of the turned goal.', steps: [`Profit: ${sum(c.map((v, i) => v * x[i]))}`, `The solver prints ${plain(-sum(c.map((v, i) => v * x[i])))}`] }; } },
    { s: 'What does the additional hour bring?', make: r => { const u = r.int(20, 200), p = r.int(20, 200), h = r.int(2, 30); return { q: `The shadow price of the hours is ${u}. You can buy ${h} hours for ${p} each, and the price stays valid for so many. How much does your result improve by the best decision? (Not buying is also a decision.)`, num: Math.max(0, h * (u - p)), tol: .01, hint: 'Compare the price with the value.', steps: [`Per hour: $${u} - ${p} = ${plain(u - p)}$`, u > p ? `$${h} \\cdot ${u - p} = ${h * (u - p)}$` : 'Do not buy: 0'] }; } },
    { s: 'Is the new product welcome?', make: r => { const u = r.int(5, 40), v = r.int(2, 30), a = r.int(1, 6), b = r.int(1, 6), p = a * u + b * v + r.int(-20, 20); return { q: `Shadow prices: ${u} for an hour, ${v} for a board. A new product needs ${a} ${a > 1 ? 'hours' : 'hour'} and ${b} ${b > 1 ? 'boards' : 'board'} and brings ${p}. How much does the result change with the first piece? (Negative, if it becomes worse.)`, num: p - a * u - b * v, tol: .01, hint: 'What it brings, minus the value of what it uses.', steps: [`Used: $${a} \\cdot ${u} + ${b} \\cdot ${v} = ${a * u + b * v}$`, `$${p} - ${a * u + b * v} = ${plain(p - a * u - b * v)}$`] }; } },
    { s: 'Two full limits', make: r => { let a, b, c, d; do { a = r.int(1, 6); b = r.int(1, 6); c = r.int(1, 6); d = r.int(1, 6); } while (a * d - b * c === 0); const x = r.int(5, 60), y = r.int(5, 60); return { q: `The solver says that both limits are completely used: $${a}x + ${b}y = ${a * x + b * y}$ and $${c}x + ${d}y = ${c * x + d * y}$. What is $x$?`, num: x, tol: .01, hint: 'Two equations, two unknowns (T13).', steps: [`$x = \\frac{${d} \\cdot ${a * x + b * y} - ${b} \\cdot ${c * x + d * y}}{${a} \\cdot ${d} - ${b} \\cdot ${c}} = \\frac{${plain(d * (a * x + b * y) - b * (c * x + d * y))}}{${plain(a * d - b * c)}} = ${x}$`] }; } },
    { s: 'The price of a contract', make: r => { const u = r.int(50, 200), v = r.int(5, 40), a = r.int(2, 6), b = r.int(1, 6), l = r.int(10, 150), n = r.int(5, 60); return { q: `A contract forces you to make ${n} pieces. One piece needs ${a} hours (worth ${u} each) and ${b} ${b > 1 ? 'boards' : 'board'} (worth ${v}). It brings ${a * u + b * v - l}. How much does the contract cost you in total, compared with a week without it? (The values stay the same.)`, num: n * l, tol: .01, hint: 'First the loss per piece.', steps: [`Per piece: $${a} \\cdot ${u} + ${b} \\cdot ${v} - ${a * u + b * v - l} = ${l}$`, `$${n} \\cdot ${l} = ${n * l}$`] }; } },
    /* Part 3: 10-14 */
    { s: 'One step of the balance', make: r => { const s = r.int(0, 20) * 50, w = r.int(10, 40), o = r.int(0, 10) * 40, d = 160 * w + o + s - r.int(0, 20) * 50, k = r.int(0, 1), e = s + 160 * w + o - d; return k ? { q: `Stock before ${s}, ${w} workers with 160 hours each, overtime ${o}, demand ${fmt(d)}. What is the stock at the end?`, num: e, tol: .01, hint: 'Before + in − out.', steps: [`$${s} + ${160 * w} + ${o} - ${d} = ${e}$`] } : { q: `Stock before ${s}, ${w} workers with 160 hours each, demand ${fmt(d)}. At the end ${e} should be there. How many hours of overtime are needed?`, num: o, tol: .01, hint: 'Solve the balance for the overtime.', steps: [`$O = ${e} - ${s} - ${160 * w} + ${d} = ${o}$`] }; } },
    { s: 'Count variables and rows', make: r => { const n = r.int(4, 52), p = r.int(1, 6), k = r.int(0, 1); return { q: `A model has ${p} ${p > 1 ? 'products' : 'product'} and ${n} weeks. For each product and week: production and stock. For each week: overtime. Rows: one balance for each product and week, and one capacity row for each week. How many ${k ? 'rows' : 'variables'} are there?`, num: k ? p * n + n : 2 * p * n + n, tol: .01, hint: k ? 'Balances and capacities.' : 'Two for each product and week, and one for each week.', steps: [k ? `$${p} \\cdot ${n} + ${n} = ${p * n + n}$` : `$2 \\cdot ${p} \\cdot ${n} + ${n} = ${2 * p * n + n}$`] }; } },
    { s: 'How full is the table?', make: r => { const m = r.int(2, 30) * 10, n = r.int(2, 40) * 10, k = r.int(2, 5); return { q: `A table has ${m} rows and ${n} columns. In each row ${k} entries are not zero. How many percent of the places are filled? Two decimals.`, num: k / n * 100, tol: .006, hint: 'The number of rows does not matter.', steps: [`$${m} \\cdot ${k} / (${m} \\cdot ${n}) = ${k}/${n} = ${plain(k / n * 100, 2)}\\%$`] }; } },
    { s: 'The cost of a plan', make: r => { const w = r.int(10, 30), h = r.int(0, 6), f = h ? 0 : r.int(0, 5), o = r.int(0, 8) * 40, s = r.int(0, 30) * 50, c = 12.8 * w + 8 * h + 12 * f + .12 * o + .012 * s; return { q: `One month: ${w} workers, ${h} hired, ${f} dismissed, ${o} hours of overtime, ${fmt(s)} hours in stock. Costs in million VND: 12.8; 8; 12; 0.12; 0.012. What does the month cost? One decimal.`, num: c, tol: .06, hint: 'A dot product with five places.', steps: [`$${plain(12.8 * w, 1)} + ${8 * h} + ${12 * f} + ${plain(.12 * o, 1)} + ${plain(.012 * s, 1)} = ${plain(c, 1)}$`] }; } },
    { s: 'Clean up a silly plan', make: r => { const h = r.int(3, 15), f = r.int(1, h - 1), a = r.int(4, 12), b = r.int(5, 20); return { q: `A plan hires ${h} and dismisses ${f} people in the same month. Hiring costs ${a}, dismissal ${b}. How much does it save to do the same change of the number of people without this nonsense?`, num: f * (a + b), tol: .01, hint: `You only need to hire ${h - f}.`, steps: [`$${f}$ fewer hired and $${f}$ fewer dismissed`, `$${f} \\cdot (${a} + ${b}) = ${f * (a + b)}$`] }; } },
    /* Part 4: 15-19 */
    { s: 'A price list for the months', make: r => { const o = r.int(90, 160), h = r.int(4, 20), k = r.int(1, 5), e = r.int(2, 9); return { q: `In August one more hour is made with overtime and costs ${o}. An hour in stock costs ${h} a month, and there is stock in all months before August. What do ${e} hours of additional demand cost, ${k} ${k > 1 ? 'months' : 'month'} before August?`, num: e * (o - k * h), tol: .01, hint: `Each month earlier: ${h} less per hour.`, steps: [`Per hour: $${o} - ${k} \\cdot ${h} = ${o - k * h}$`, `$${e} \\cdot ${o - k * h} = ${e * (o - k * h)}$`] }; } },
    { s: 'How large may the discount be?', make: r => { const a = r.int(80, 130), b = r.int(20, 70), h = r.int(1, 5), p = r.int(8, 40) * 100; return { q: `One more hour costs ${a} in August and ${b} in January (thousand VND). A piece needs ${h} ${h > 1 ? 'hours' : 'hour'} and sells for ${fmt(p)}. How large may a discount be, in percent of the price, if it moves an order from August to January without a loss? One decimal.`, num: h * (a - b) / p * 100, tol: .06, hint: 'What does the factory save with one piece?', steps: [`Saved: $${h} \\cdot (${a} - ${b}) = ${h * (a - b)}$`, `$${h * (a - b)}/${p} = ${plain(h * (a - b) / p * 100, 1)}\\%$`] }; } },
    { s: 'How far from the best?', make: r => { const b = r.int(200, 900), c = Math.round(b * (1 + r.int(1, 60) / 1000) * 10) / 10; return { q: `The solver without whole numbers says ${b}. Your rounded plan costs ${plain(c, 1)} and meets all rules. By how many percent is it above the best whole plan, <b>at most</b>? Two decimals.`, num: (c / b - 1) * 100, tol: .006, hint: 'The best whole plan costs at least as much as the plan with fractions.', steps: [`$${plain(c, 1)}/${b} - 1 = ${plain((c / b - 1) * 100, 2)}\\%$`] }; } },
    { s: 'Bound and plan', make: r => { const l = r.int(300, 800), g = r.int(1, 9), w = l + g, h = w + r.int(1, 30); return { q: `Best plan with fractions: ${l}. Best whole plan: ${w}. A plan by hand: ${h}. How many percent of the gap between the hand plan and the bound comes only from the whole numbers? One decimal.`, num: g / (h - l) * 100, tol: .06, hint: 'The whole gap goes from the bound to the hand plan.', steps: [`Gap: ${h - l}. Because of whole numbers: ${g}`, `$${g}/${h - l} = ${plain(g / (h - l) * 100, 1)}\\%$`] }; } },
    { s: 'What can be influenced?', make: r => { const f = r.int(20, 60) * 100, a = r.int(20, 60) * 10, b = Math.round(a * r.int(60, 95) / 100); return { q: `Two plans cost ${fmt(f + a)} and ${fmt(f + b)}. Of this, ${fmt(f)} are fixed in both. By how many percent is the second one cheaper in the part that can be influenced? One decimal.`, num: (1 - b / a) * 100, tol: .06, hint: 'Take the fixed part away first.', steps: [`${a} against ${b}`, `$1 - ${b}/${a} = ${plain((1 - b / a) * 100, 1)}\\%$`] }; } },
    /* Part 5: 20-23 */
    { s: 'The price of a rule', make: r => { const f = r.int(20, 60) * 100, a = r.int(20, 60) * 10, d = r.int(1, 30) * 5; return { q: `Without a new rule the best plan costs ${fmt(f + a)} million, with it ${fmt(f + a + d)}. What does the rule cost, in percent of the total? Two decimals.`, num: d / (f + a) * 100, tol: .006, hint: 'Difference divided by the plan without the rule.', steps: [`$${d}/${f + a} = ${plain(d / (f + a) * 100, 2)}\\%$`] }; } },
    { s: 'The budget for something better', make: r => { const b = r.int(200, 900) * 10, p = r.pick([.2, .3, .5, 1, 1.5, 2]); return { q: `The best plan costs ${fmt(b)}. You are allowed to be ${p}% above it, in order to have less stock. What stands on the right side of the new row "cost $\\le$ ..."?`, num: b * (1 + p / 100), tol: .06, hint: 'The best cost plus the allowed share.', steps: [`$${b} \\cdot ${plain(1 + p / 100, 3)} = ${plain(b * (1 + p / 100), 2)}$`] }; } },
    { s: 'Money for less stock', make: r => { const a = r.int(15, 40) * 100, b = Math.round(a * r.int(40, 80) / 100 / 10) * 10, v = r.int(10, 30) * 10, c = r.int(5, 60); return { q: `A second plan costs ${c} million more and has a peak of ${fmt(b)} hours, not ${fmt(a)}. One hour in stock binds ${v} thousand VND. How many <b>million</b> VND less are bound at the peak? One decimal.`, num: (a - b) * v / 1000, tol: .06, hint: 'Hours times value. Then thousand to million.', steps: [`$(${a} - ${b}) \\cdot ${v} = ${(a - b) * v}$ thousand`, `= ${plain((a - b) * v / 1000, 1)} million, for ${c} million of cost`] }; } },
    { s: 'What if one new rule is not used?', make: r => { const h = Array.from({ length: 6 }, () => r.int(0, 9)), l = r.int(3, 9); return { q: `The best plan hires ${h.join(', ')} people in six months. A new rule says: at most ${l} in a month. In how many months does the old plan break the rule? (If it is 0, the rule costs nothing.)`, num: h.filter(v => v > l).length, tol: .01, hint: `Count the months with more than ${l}.`, steps: [`More than ${l}: ${h.filter(v => v > l).join(', ') || 'none'}`, `${h.filter(v => v > l).length}`] }; } },
    /* Part 6: 24-28 */
    { s: 'A cost with a corner', make: r => { const a = r.int(5, 20) * 10, p = r.int(4, 12), q = p + r.int(2, 9), x = r.int(3, 40) * 10; return { q: `The first ${a} hours of overtime cost ${p} each, all further ones ${q}. What do ${x} hours cost?`, num: Math.min(a, x) * p + Math.max(0, x - a) * q, tol: .01, hint: 'Two pieces.', steps: [`$${Math.min(a, x)} \\cdot ${p} + ${Math.max(0, x - a)} \\cdot ${q} = ${Math.min(a, x) * p + Math.max(0, x - a) * q}$`] }; } },
    { s: 'The trick with the discount', make: r => { const a = r.int(5, 20) * 10, q = r.int(4, 12), p = q + r.int(1, 6), x = r.int(5, 40) * 10; return { q: `The first ${a} boards cost ${p}, all further ones ${q}. You write $x = A + B$ with $0 \\le A \\le ${a}$ and $B \\ge 0$, and minimize $${p}A + ${q}B$. You need ${x} boards. By how much is the cost in the model <b>lower</b> than the real bill?`, num: Math.min(a, x) * p + Math.max(0, x - a) * q - x * q, tol: .01, hint: 'What does the solver buy? Only the cheap ones.', steps: [`Model: $${x} \\cdot ${q} = ${x * q}$`, `Real: $${Math.min(a, x)} \\cdot ${p} + ${Math.max(0, x - a)} \\cdot ${q} = ${Math.min(a, x) * p + Math.max(0, x - a) * q}$`, `Difference: ${Math.min(a, x) * p + Math.max(0, x - a) * q - x * q}`] }; } },
    { s: 'The best worst case', make: r => { const k = r.int(2, 5), n = r.int(5, 40) * k, f = Array.from({ length: k }, () => r.int(0, 20)), t = (n + sum(f)) / k, ok = f.every(v => v <= t); const v = ok ? t : (() => { const s = [...f].sort((x, y) => x - y); let best = Infinity; for (let i = 1; i <= k; i++) { const z = (n + sum(s.slice(0, i))) / i; if (i === k || z <= s[i]) { best = Math.max(z, s[i - 1]); break; } } return Math.max(best, Math.max(...f)); })(); return { q: `${n} hours of work are spread over ${k} machines, in any pieces. The machines already have ${f.join(', ')} hours. What is the smallest possible value of $M$, the hours of the fullest machine? One decimal.`, num: v, tol: .06, hint: 'Best: all machines are equally full, if this is possible.', steps: [`$(${n} + ${sum(f)})/${k} = ${plain(t, 1)}$`, ok ? 'No machine has more already, so this is possible' : `But one machine already has ${Math.max(...f)}`, `$M = ${plain(v, 1)}$`] }; } },
    { s: 'Late, or overtime?', make: r => { const h = r.int(5, 40) * 10, o = r.int(30, 80), p = r.int(10, 60), k = r.int(1, 3); return { q: `${h} hours are missing in August. Overtime costs ${o} more per hour than normal work. If you deliver late, the penalty is ${p} per hour and month, and the work can be done in normal time ${k} ${k > 1 ? 'months' : 'month'} later. What does the cheaper way cost?`, num: h * Math.min(o, p * k), tol: .01, hint: 'Compare per hour.', steps: [`Overtime: ${o} per hour. Late: $${p} \\cdot ${k} = ${p * k}$ per hour`, `$${h} \\cdot ${Math.min(o, p * k)} = ${h * Math.min(o, p * k)}$`] }; } },
    { s: 'Who is there at this hour?', make: r => { const x = Array.from({ length: 5 }, () => r.int(0, 6)), l = r.int(3, 6), h = r.int(0, 8), v = sum(x.filter((_, i) => i <= h && h < i + l)); return { q: `Shifts of ${l} hours start at 8, 9, 10, 11 and 12, with ${x.join(', ')} people. How many people work in the hour from ${8 + h} to ${9 + h}?`, num: v, tol: .01, hint: `Everybody who started in the last ${l} hours, this hour included.`, steps: [`Starts that count: ${x.map((_, i) => i).filter(i => i <= h && h < i + l).map(i => 8 + i).join(', ') || 'none'}`, `Together ${v}`] }; } },
    /* Part 7: 29-32 */
    { s: 'By how much do the rules miss each other?', make: r => { const a = r.int(1, 5), b = r.int(1, 5), x = r.int(20, 80), y = r.int(20, 80), m = r.int(5, 60); return { q: `$${a > 1 ? a : ''}x + ${b > 1 ? b : ''}y \\le ${a * x + b * y - m}$, $x \\ge ${x}$, $y \\ge ${y}$. No plan is possible. How much must the right side of the first row grow at least?`, num: m, tol: .01, hint: 'Take the smallest allowed $x$ and $y$.', steps: [`Left at least: $${a * x} + ${b * y} = ${a * x + b * y}$`, `$${a * x + b * y} - ${a * x + b * y - m} = ${m}$`] }; } },
    { s: 'Which rule is not in the fight?', make: r => { const lo = r.int(30, 60), hi = lo - r.int(3, 20), o = r.int(0, 2), free = [`$y \\le ${r.int(50, 90)}$`, `$x \\ge ${lo}$`, `$x \\le ${hi}$`], q = [[0, 1, 2], [1, 0, 2], [1, 2, 0]][o]; return { q: `Rule 1: ${free[q[0]]}. Rule 2: ${free[q[1]]}. Rule 3: ${free[q[2]]}. Together they are infeasible. Which rule can you delete without changing this? Write 1, 2 or 3.`, num: q.indexOf(0) + 1, tol: .01, hint: 'Which two contradict each other?', steps: [`$x \\ge ${lo}$ and $x \\le ${hi}$ cannot both be true`, `Rule ${q.indexOf(0) + 1} says something about $y$ only`] }; } },
    { s: 'Find the error in the cost', make: r => { const s = r.int(5, 40) * 100, c = r.int(5, 30), t = r.int(20, 60) * 100; return { q: `The total should be in million VND. Wages: ${fmt(t)} million. Storage: ${fmt(s)} hours at ${c} <b>thousand</b> each. Somebody has added $${t} + ${s} \\cdot ${c}$. What is the right total in million VND? One decimal.`, num: t + s * c / 1000, tol: .06, hint: 'Thousand to million: divide by 1,000.', steps: [`Storage: $${s} \\cdot ${c}/1000 = ${plain(s * c / 1000, 1)}$ million`, `$${t} + ${plain(s * c / 1000, 1)} = ${plain(t + s * c / 1000, 1)}$`] }; } },
    { s: 'A second calculation', make: r => { const s0 = r.int(1, 9) * 100, p = Array.from({ length: 3 }, () => r.int(10, 40) * 100), e = [r.int(0, 6) * 100, r.int(0, 6) * 100, r.int(5, 9) * 100], d = []; let s = s0; p.forEach((v, i) => { d.push(s + v - e[i]); s = e[i]; }); const g = r.int(1, 5) * 100; return { q: `Stock at the beginning ${s0}. Production ${p.join(', ')}. Demand ${d.join(', ')}. The solver says that the stock after month 3 is ${e[2] - g}. How many hours have disappeared? (A sign for $\\le$ in a balance.)`, num: g, tol: .01, hint: 'Calculate the stock after three months yourself.', steps: [`$${s0} + ${sum(p)} - ${sum(d)} = ${e[2]}$`, `$${e[2]} - ${e[2] - g} = ${g}$`] }; } }],
  quiz: [
    { q: 'What are the four parts of every optimization model?', opts: [['Data, decisions, goal, limits', 'And each number of the data has a name, a unit and somebody who said it.'], ['Rows, columns, numbers, zeros', 'This is only how the computer stores it.'], ['Costs, prices, wages, stock', 'These are examples of data.']] },
    { q: '"Three times as many small boxes as large ones." $s$ small, $l$ large. What is right?', opts: [['$s = 3l$', 'Test: 10 large, 30 small.'], ['$3s = l$', 'This is the mistake of the students and professors.'], ['$s \\ge l$', 'It is true, but it says much less.']] },
    { q: 'How do you make "at least 40% desks" linear?', opts: [['$d \\ge 0.4 \\cdot \\text{total}$', 'Multiply by the total, which is positive.'], ['$\\frac{d}{\\text{total}} \\ge 0.4$', 'A decision stands under the line. The solver cannot use it.'], ['$d \\ge 40$', 'This is a number, not a share.']] },
    { q: 'A solver answers "unbounded". What does it mean in practice?', opts: [['A limit is missing or has the wrong sign', 'In reality nobody can earn infinitely much.'], ['The best plan has been found', 'This is "optimal".'], ['The rules contradict each other', 'This is "infeasible".']] },
    { q: 'Stock before 300, production 2,000, stock after 450. What was the demand?', num: 1850, tol: .5, hint: 'Before + in − out = after.', why: '$300 + 2{,}000 - 450 = 1{,}850$.' },
    { q: 'Why is the table of a planning model nearly empty?', opts: [['Each row speaks only about one month and its neighbor', 'So the work of the solver grows much more slowly than the size of the table.'], ['Because most costs are 0', 'The costs are not in this table.'], ['Because the model is too simple', 'Large real models are even emptier.']] },
    { q: 'In August the shadow price of an hour is 120, in July 108. Why the difference of 12?', opts: [['An hour made in July must be stored for one month', 'This is exactly the storage cost.'], ['Overtime is cheaper in July', 'It costs the same.'], ['The demand is lower in July', 'This is true, but it does not give 12.']] },
    { q: 'The model without whole numbers has the best cost 900. What do you know about the best whole plan?', opts: [['It costs 900 or more', 'Every whole plan is also a plan for the first model.'], ['It costs 900 or less', 'Additional rules never make a minimum better.'], ['It costs exactly 900', 'Only if the first plan was whole already.']] },
    { q: 'What do you do with half a percent of freedom above the best cost?', opts: [['Buy other advantages with it, such as less stock or calmer work', 'Around the optimum the cost is flat.'], ['Nothing, only the best plan is right', 'Then you give the freedom away.'], ['Save it for next year', 'It is not money that you have.']] },
    { q: 'For which cost do pieces with their own variables work without yes-or-no decisions, when you minimize?', opts: [['Each further unit costs more than the one before', 'The goal then uses the pieces in the right order.'], ['Each further unit costs less', 'The solver would take the cheap ones first and cheat.'], ['A fixed cost for the first unit', 'This needs a whole number.']] },
    { q: 'How do you write "make the longest delivery time as short as possible"?', opts: [['$\\min M$, and $M \\ge$ each delivery time', 'The goal presses $M$ down onto the longest one.'], ['$\\min M$, and $M \\le$ each delivery time', 'Then $M$ would simply fall to 0.'], ['$\\min$ of the sum of all times', 'This makes the average short.']] },
    { q: 'What is an irreducible infeasible set?', opts: [['A small group of rules that fight each other, and all of them are needed for the fight', 'If you take one away, the others get along.'], ['All rules of an infeasible model', 'Most of them usually have nothing to do with it.'], ['The rule that was written last', 'It may be, but only by chance.']] },
    { q: 'What is the strongest single test of a solution?', opts: [['Calculate cost and stock of the plan with a second, independent program', 'If both agree, the model means what you think.'], ['Solve the same model again', 'It will make the same mistake again.'], ['Look whether the numbers are round', 'This says nothing.']] }],
  handoff: ['r2', 'You can now say what you want in the language of the solver. R2 opens the machine and looks inside: how does it walk from corner to corner, how does it know when to stop, and what does it do with the row that has the smallest quotient?'],
  figs: {
    trans(b) { figure(b, 'Test it with numbers', 'Choose a sentence and an example. A formula is right only if it says yes to true examples and no to false ones.'); const Q = [['Twice as many shelves as desks', 'desks', 'shelves', (d, s) => s === 2 * d, [['s = 2d', (d, s) => s === 2 * d], ['2s = d', (d, s) => 2 * s === d]], [10, 20]], ['For each table at least 4 chairs', 'tables', 'chairs', (d, s) => s >= 4 * d, [['c ≥ 4t', (d, s) => s >= 4 * d], ['4c ≥ t', (d, s) => 4 * s >= d]], [5, 12]], ['At least 30% of the pieces are desks', 'desks', 'other pieces', (d, s) => d + s === 0 || d >= .3 * (d + s) - 1e-9, [['d ≥ 0.3 (d + o)', (d, s) => d >= .3 * (d + s) - 1e-9], ['d ≥ 0.3 o', (d, s) => d >= .3 * s - 1e-9]], [7, 20]]]; let k = 0, x = 10, y = 20; const o = el('<div></div>'), say = el('<p class="say" role="status"></p>'), box = el('<div></div>'), go = () => { const q = Q[k], t = q[3](x, y); o.innerHTML = `<p style="font-size:18px"><b>"${q[0]}."</b></p><table><tbody><tr><td>The sentence, for ${x} ${q[1]} and ${y} ${q[2]}</td><td class="n"><b>${t ? 'true' : 'false'}</b></td></tr>${q[4].map(([n, f]) => `<tr><td>${n}</td><td class="n"><b style="color:var(--${f(x, y) === t ? 'teal' : 'hot'})">${f(x, y) ? 'yes' : 'no'}</b></td></tr>`).join('')}</tbody></table>`; const w = q[4].filter(([, f]) => f(x, y) !== t).map(([n]) => n); say.innerHTML = w.length ? `This example catches the wrong formula: <b>${w.join(', ')}</b>.` : 'Both formulas give the same answer here. This example cannot tell them apart. Try another one.'; }, mk = () => { box.innerHTML = ''; [x, y] = Q[k][5]; controls(box, range(Q[k][1], { min: 0, max: 40, value: x }, v => { x = v; go(); }), range(Q[k][2], { min: 0, max: 80, value: y }, v => { y = v; go(); })); go(); }; b.append(o, say); controls(b, seg('Sentence', [['0', 'Twice'], ['1', 'At least 4'], ['2', '30%']], '0', v => { k = +v; mk(); })); b.append(box); mk(); },
    matrix(b) { figure(b, 'The whole year as a table', '37 rows, 60 columns. Each dot is a number that is not 0. Choose a row and read it.'); let q = 14; const KIND = ['workers', 'hired', 'dismissed', 'overtime', 'stock'], COL = ['teal', 'blue', 'hot', 'navy', 'nob'], E = []; for (let t = 0; t < 12; t++) E.push([[t, 1], [12 + t, -1], [24 + t, 1], ...(t ? [[t - 1, -1]] : [])]); for (let t = 0; t < 12; t++) E.push([[48 + t, 1], [t, -160], [36 + t, -1], ...(t ? [[47 + t, -1]] : [])]); for (let t = 0; t < 12; t++) E.push([[36 + t, 1], [t, -40]]); E.push([[59, 1]]); const C = ['var(--teal)', 'var(--blue)', 'var(--hot)', 'var(--navy)', 'var(--soft)'], say = el('<p class="say" role="status"></p>'), draw = plot(b, 300, w => { const s = Math.min(14, (w - 8) / 60), h = 270 / 37; let g = ''; for (let k = 0; k <= 5; k++) g += `<line x1="${4 + k * 12 * s}" x2="${4 + k * 12 * s}" y1="6" y2="${6 + 37 * h}" stroke="var(--line)"/>`; [0, 12, 24, 36, 37].forEach(r => { g += `<line x1="4" x2="${4 + 60 * s}" y1="${6 + r * h}" y2="${6 + r * h}" stroke="var(--line)"/>`; }); g += `<rect data-k="r" x="4" y="${6 + q * h}" width="${60 * s}" height="${h}" fill="var(--okb)" opacity=".9"/>`; E.forEach((R, i) => R.forEach(([c]) => { g += `<circle cx="${(4 + (c + .5) * s).toFixed(1)}" cy="${(6 + (i + .5) * h).toFixed(1)}" r="${Math.min(3.2, s * .42).toFixed(1)}" fill="${C[Math.floor(c / 12)]}"/>`; })); return g; }, 'The positions of all numbers in the table of the model'), go = () => { draw(); const t = q % 12, M = MON[t], P = t ? MON[t - 1] : 'December'; say.innerHTML = `Row ${q + 1}. ` + (q < 12 ? `People in ${M}: workers − hired + dismissed − workers in ${P} = 0${t ? '' : ' (they are 20, so the right side is 20)'}.` : q < 24 ? `Stock in ${M}: stock − 160 · workers − overtime − stock in ${P} = −${fmt(D[t])}${t ? '' : ' + 800'}.` : q < 36 ? `Overtime in ${M}: overtime − 40 · workers ≤ 0.` : 'The stock at the end of December ≥ 800.'); }; b.append(legend(KIND.map((n, i) => [n, C[i]])), say); controls(b, range('Row', { min: 1, max: 37, value: q + 1 }, v => { q = v - 1; go(); })); go(); },
    plan(b) { figure(b, 'Your plan and the best one', 'Above: hours of demand and production. Below: stock.'); let k = 'best'; const P = { two: [TWO, at({}), pT], best: [BEST, BO, pB] }, say = el('<p class="say" role="status"></p>'), tk = MON.map((_, i) => i + .5), nm = v => MON[Math.floor(v)], top = plot(b, 260, w => { const f = frame(w, 260, [0, 12, tk, '', nm], [0, 7000, [0, 2000, 4000, 6000], 'hours'], 46), [W, O] = P[k], bw = (f.X(1) - f.X(0)) * .62; return f.grid + D.map((d, i) => `<rect x="${f.X(i + .5) - bw / 2}" width="${bw}" y="${f.Y(d)}" height="${f.Y(0) - f.Y(d)}" fill="var(--navy)" opacity=".28"/>`).join('') + W.map((v, i) => `<rect data-k="w${i}" x="${f.X(i)}" width="${f.X(1) - f.X(0)}" y="${f.Y(160 * v) - 2}" height="4" fill="var(--teal)"/>` + (O[i] ? `<rect x="${f.X(i)}" width="${f.X(1) - f.X(0)}" y="${f.Y(160 * v + O[i])}" height="${f.Y(160 * v) - f.Y(160 * v + O[i])}" fill="var(--hot)" opacity=".45"/>` : '')).join(''); }, 'Demand and production per month'), low = plot(b, 150, w => { const f = frame(w, 150, [0, 12, tk, '', () => ''], [0, 4000, [0, 2000, 4000], 'stock'], 46), bw = (f.X(1) - f.X(0)) * .62; return f.grid + P[k][2].I.map((v, i) => `<rect data-k="s${i}" x="${f.X(i + .5) - bw / 2}" width="${bw}" y="${f.Y(v)}" height="${Math.max(0, f.Y(0) - f.Y(v))}" fill="var(--teal)" opacity=".6"/>`).join(''); }, 'Stock at the end of each month'), go = () => { top(); low(); const p = P[k][2]; say.innerHTML = `Above the work itself: <b>${m1(p.over)}</b> million. ${p.h} hired, ${p.f} dismissed, ${fmt(sum(P[k][1]))} hours of overtime, ${m1(sum(p.I) * .012)} million for stock.`; }; b.append(legend([['demand', 'var(--navy)'], ['normal time', 'var(--teal)'], ['overtime', 'var(--hot)']]), say); controls(b, seg('Plan', [['two', 'Two seasons, by hand'], ['best', 'The solver']], k, v => { k = v; go(); })); go(); },
    scen(b) { figure(b, 'Ask the model', 'Choose an additional rule. The gray line is the best plan without it.'); let k = 0; const say = el('<p class="say" role="status"></p>'), bar = el('<div></div>'), tk = MON.map((_, i) => i + .5), sel = el(`<label class="filter"><span>Rule</span><select>${SCEN.map((s, i) => `<option value="${i}">${s.n}</option>`).join('')}</select></label>`), draw = plot(b, 240, w => { const f = frame(w, 240, [0, 12, tk, '', v => MON[Math.floor(v)]], [15, 33, [15, 20, 25, 30], 'workers'], 40), st = W => 'M' + W.map((v, i) => `${f.X(i).toFixed(1)} ${f.Y(v).toFixed(1)}H${f.X(i + 1).toFixed(1)}`).join('V').replace(/V([\d.]+) ([\d.]+)H/g, 'V$2H'); return f.grid + `<path d="${st(BEST)}" fill="none" stroke="var(--soft)" stroke-width="2" stroke-dasharray="4 4"/><path data-k="p" d="${st(SCEN[k].W)}" fill="none" stroke="var(--teal)" stroke-width="3"/>` + SCEN[k].O.map((o, i) => o ? `<text x="${f.X(i + .5)}" y="${f.Y(SCEN[k].W[i]) - 8}" text-anchor="middle" fill="var(--hot)" font-size="12">+${fmt(o)} h</text>` : '').join(''); }, 'Workers per month under the chosen rule'), go = () => { draw(); const s = SCEN[k]; flow(bar, hbars([['This plan', s.over, 'teal', 'a'], ['Without the rule', SCEN[0].over, 'navy', 'b']], 560, 1)); say.innerHTML = k ? `This rule costs <b>${m1(s.over - SCEN[0].over)}</b> million, ${pc((s.over - SCEN[0].over) / SCEN[0].total, 1)} of everything. ${s.h} hired, ${s.f} dismissed.` : `${s.h} hired, ${s.f} dismissed, 960 hours of overtime.`; }; b.append(sel, bar, say); $('select', sel).onchange = e => { k = +e.target.value; go(); }; go(); },
    shift(b) { figure(b, 'Who starts when?', 'Bars: people needed. Line: people who are there. Move the sliders until nobody is missing.'); const x = [2, 2, 1, 1], say = el('<p class="say" role="status"></p>'), there = h => sum(x.filter((_, i) => 8 + i <= h && h < 16 + i)), draw = plot(b, 240, w => { const f = frame(w, 240, [8, 19, HRS.map(h => h + .5), '', v => String(Math.floor(v))], [0, 10, [0, 2, 4, 6, 8, 10], 'people'], 36), bw = (f.X(9) - f.X(8)) * .66; return f.grid + HRS.map((h, i) => `<rect data-k="n${h}" x="${f.X(h + .5) - bw / 2}" width="${bw}" y="${f.Y(NEED[i])}" height="${f.Y(0) - f.Y(NEED[i])}" fill="var(--${there(h) < NEED[i] ? 'hot' : 'navy'})" opacity=".55"/>`).join('') + `<path data-k="t" d="M${f.X(8)} ${f.Y(there(8))}${HRS.map(h => `V${f.Y(there(h))}H${f.X(h + 1)}`).join('')}" fill="none" stroke="var(--teal)" stroke-width="3"/>`; }, 'People needed and people present per hour'), go = () => { draw(); const m = HRS.filter((h, i) => there(h) < NEED[i]), t = sum(x) * 8; say.innerHTML = m.length ? `Too few people at ${m.join(', ')} o'clock. ${sum(x)} shifts, ${t} hours.` : `Nobody is missing. <b>${sum(x)} shifts, ${t} hours.</b>${t === 56 ? ' It cannot be done with fewer: at 12 seven people are needed.' : ' Can you do it with fewer?'}`; }; b.append(legend([['needed', 'var(--navy)'], ['there', 'var(--teal)']]), say); controls(b, ...x.map((v, i) => range(`Start at ${8 + i}`, { min: 0, max: 7, value: v }, n => { x[i] = n; go(); }))); go(); },
    fight(b) { figure(b, 'Find the rules that fight', 'Five rules, no plan. Take out one after the other.'); const RU = [['Hours: 2d + s + 3k ≤ 1000', 'the 1,000 hours'], ['Boards: 2d + 4s + 5k ≤ 2300', 'the boards'], ['The hotel gets 30 cabinets: k ≥ 30', 'the hotel'], ['As many shelves as desks: s ≥ d', 'the shelves'], ['The school gets 330 desks: d ≥ 330', 'the school']], ok = S => { const d = S.includes(4) ? 330 : 0, s = S.includes(3) ? d : 0, k = S.includes(2) ? 30 : 0; return (!S.includes(0) || 2 * d + s + 3 * k <= 1000) && (!S.includes(1) || 2 * d + 4 * s + 5 * k <= 2300); }, ST = [{ on: [0, 1, 2, 3, 4], t: 'All five rules together: no plan is possible.' }]; let S = [0, 1, 2, 3, 4]; for (let i = 0; i < 5; i++) { const q = S.filter(v => v !== i), f = ok(q); ST.push({ on: q, out: i, t: f ? `Without ${RU[i][1]} there is a plan. So this rule is part of the fight. Put it back.` : `Without ${RU[i][1]} it is still impossible. This rule has nothing to do with the fight. Leave it out.` }); if (!f) S = q; } ST.push({ on: S, end: 1, t: `These ${['', 'one', 'two', 'three', 'four', 'five'][S.length]} rules cannot live together: 330 desks and 330 shelves need 990 hours, and the cabinets 90 more. Somebody must give up something.` }); const o = el('<div></div>'), say = el('<p class="say" role="status"></p>'); b.append(o, say); const pl = player(ST.length - 1, k => { const s = ST[k]; o.innerHTML = RU.map(([n], i) => `<p style="padding:7px 12px;border-radius:8px;margin:5px 0;background:var(--${s.end && s.on.includes(i) ? 'nob' : 'bg'});opacity:${s.on.includes(i) ? 1 : .38};${s.out === i ? 'text-decoration:line-through' : ''}">${n}</p>`).join(''); say.textContent = s.t; }, 2200); b.append(pl); pl.set(0, false); } } }; }
