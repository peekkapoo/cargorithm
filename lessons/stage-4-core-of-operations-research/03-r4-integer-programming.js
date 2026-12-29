/* R4: integer programming. The machines, projects, pairs and colors are invented. The demand of Part 4 is the one of S5. GAP: solver HiGHS, 60 and 100 projects with 5 budgets, measured on one computer. */
{ const R = String.raw, { sum } = Stat,
  plain = (x, d = 0) => fmt(x, d).replace(/,/g, '').replace('−', '-'), pc = (x, d = 0) => fmt(x * 100, d) + '%',
  tab = (h, rows) => `<div class="scroll"><table><thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,
  code = s => `<pre class="ex"><code>${s}</code></pre>`,
  /* the six projects of Part 2: money and what they bring in a year */
  PROJ = [['Saw', 30, 45], ['Forklift', 30, 29], ['Lamps', 15, 25], ['Filter', 25, 27], ['Shop page', 30, 25], ['Robot', 35, 42]], BUD = 100,
  /* best mixture if parts of projects are allowed. fix: {i: 0 or 1} */
  mix = (fix, P = PROJ, B = BUD) => { let c = B, v = 0; const x = P.map(() => 0); for (const i in fix) if (fix[i]) { c -= P[i][1]; v += P[i][2]; x[i] = 1; } if (c < 0) return null; P.map((p, i) => i).filter(i => !(i in fix)).sort((a, b) => P[b][2] / P[b][1] - P[a][2] / P[a][1]).forEach(i => { const t = Math.min(1, c / P[i][1]); x[i] = t; c -= t * P[i][1]; v += t * P[i][2]; }); return { v, x, half: x.findIndex(t => t > 1e-9 && t < 1 - 1e-9) }; },
  /* nine pairs of the kidney exchange (numbers from 1): who can get the kidney of whose friend */
  GIVE = { 1: [2, 7], 2: [1, 5, 9], 3: [], 4: [2], 5: [8], 6: [1, 4, 5], 7: [1, 2, 4], 8: [1, 4, 6], 9: [2, 4, 6] }, RING = [[1, 2], [1, 7], [2, 9], [1, 7, 2], [2, 9, 4], [5, 8, 6]],
  /* demand of S5 */
  NEED = [40, 10, 60, 30, 5, 55],
  /* the paint shop: hours of work per color and week */
  COLOR = ['White', 'Black', 'Red', 'Green'], DEM = [[30, 35, 28, 40, 32, 45, 38, 42], [18, 22, 25, 16, 28, 24, 30, 26], [12, 0, 20, 10, 15, 18, 12, 22], [6, 10, 0, 14, 8, 0, 16, 12]], HOLD = [1, 1, 1.5, 2], CAP = 110, CLEAN = 8, SETUP = 90,
  OLD = ['11111111', '11111111', '10101010', '10010010'], BEST = ['11010101', '11101010', '10101001', '10010010'],
  /* the cheapest way to use given runs: always send the next hours of demand along the cheapest free way (R5) */
  paint = y => { const W = 8, free = Array.from({ length: W }, (_, t) => CAP - CLEAN * y.reduce((a, r) => a + +r[t], 0)), D = [], lost = []; DEM.forEach((r, p) => r.forEach((q, t) => { if (q) D.push({ p, t, q }); })); const f = D.map(() => Array(W).fill(0)), runs = y.reduce((a, r) => a + sum([...r].map(Number)), 0);
    D.forEach((_, i) => { let need = D[i].q; while (need > 1e-9) { const dw = Array(W).fill(Infinity), pw = Array(W).fill(-1), dd = D.map((_, j) => j === i ? 0 : Infinity), pd = D.map(() => -1); for (let c = 1, k = 0; c && k < 60; k++) { c = 0; D.forEach((d, j) => { if (dd[j] < Infinity) for (let s = 0; s <= d.t; s++) if (+y[d.p][s]) { const v = dd[j] + HOLD[d.p] * (d.t - s); if (v < dw[s] - 1e-9) { dw[s] = v; pw[s] = j; c = 1; } } }); for (let s = 0; s < W; s++) if (dw[s] < Infinity) D.forEach((d, j) => { if (f[j][s] > 1e-9) { const v = dw[s] - HOLD[d.p] * (d.t - s); if (v < dd[j] - 1e-9) { dd[j] = v; pd[j] = s; c = 1; } } }); }
      let b = -1; for (let s = 0; s < W; s++) if (free[s] > 1e-9 && dw[s] < Infinity && (b < 0 || dw[s] < dw[b])) b = s; if (b < 0) { lost.push({ ...D[i], q: need }); break; }
      let a = Math.min(need, free[b]); for (let s = b; ;) { const j = pw[s]; if (j === i) break; s = pd[j]; a = Math.min(a, f[j][s]); } free[b] -= a; for (let s = b; ;) { const j = pw[s]; f[j][s] += a; if (j === i) break; s = pd[j]; f[j][s] -= a; } need -= a; } });
    let stock = 0; D.forEach((d, j) => f[j].forEach((q, s) => stock += q * HOLD[d.p] * (d.t - s))); return { runs, stock, cost: runs * SETUP + stock, free, lost, miss: sum(lost.map(x => x.q)) }; },
  /* seconds, best plan so far, bound, cases */
  GAP = { 60: [[.1, 2345, 2371, 0], [.3, 2345, 2371, 1], [.5, 2345, 2369, 306], [.75, 2345, 2368, 1313], [1, 2345, 2368, 2318], [1.5, 2345, 2366, 3530], [2, 2350, 2365, 5076], [2.5, 2352, 2365, 5116], [3, 2352, 2365, 6879], [4, 2354, 2354, 8761]], 100: [[.1, 3833, 3847, 0], [.5, 3833, 3846, 0], [1, 3833, 3846, 368], [1.5, 3834, 3846, 1776], [2, 3834, 3845, 3450], [2.5, 3834, 3844, 4787], [3, 3834, 3844, 6140], [4, 3834, 3844, 7695], [5, 3834, 3843, 9247], [6, 3834, 3842, 11615], [7, 3834, 3834, 13059]] };
Lessons.r4 = {
  code: 'R4', title: 'Integer programming', cpim: null,
  lead: 'Until now you could make 2.5 desks. Nobody can build 2.5 warehouses. This small change makes problems so hard that no computer can try all plans, and still they are solved every day. You will do it by hand first, then teach it to a program, and learn why two correct models of the same factory can need one second or one year.',
  strands: [],
  days: [
    ['Half a machine', ['half', 'round', 'many', 'drill1'], 60, 'You will see why rounding is no method, and why trying everything is none either.'],
    ['Divide and prove', ['branch', 'tree', 'rules', 'oil', 'drill2'], 75, 'You will solve a problem with 64 plans by asking seven questions, and prove that nothing better exists.'],
    ['The grammar of yes', ['words', 'logic', 'pairs', 'drill3'], 70, 'You will turn "only if", "at most two" and "either, or" into straight lines, and find eight kidneys for nine people.'],
    ['How big is big M?', ['trick', 'leak', 'loose', 'tight', 'drill4'], 75, 'You will write the same factory twice. One model needs 239 cases, the other one.'],
    ['Sharpen the walls', ['cut', 'hull', 'both', 'drill5'], 65, 'You will cut corners off a problem without losing a single plan.'],
    ['Four colors of paint', ['shop', 'play', 'full', 'drill6'], 75, 'You will plan a paint shop by hand, and then see how good you were.'],
    ['When it does not finish', ['gap', 'twins', 'price', 'report', 'drill7'], 70, 'You will learn what to say when the solver has a plan but no proof.']],
  sections: [
  /* ================= Part 1 ================= */
  { id: 'half', lens: 'math', title: 'Two and a half cabins', html: R`
<p>Until now a plan could contain 21.3 desks. We rounded, and nobody complained, because the third part of a desk is finished next week. In this stage we decide about warehouses, trucks and machines. There is no next week for a third of a warehouse, and there the comfortable life ends.</p>
<p>In 1957 Ralph Gomory listened to a talk at the US Navy. A model for a group of ships had a wonderful answer: it needed 1.3 aircraft carriers. Somebody said that a whole number would be nice. {{gmo}} It sounds like a small wish at the end of the work. Gomory thought about this sentence and decided to find a method for it, and in this lesson you will see that the small wish changes everything.</p>
<p>Your factory has the same problem in a smaller size. It wants to buy sanding robots and paint cabins:</p>
${tab(['', 'Robot', 'Cabin', 'You have'], [['Money (100 million VND)', 7, 5, 23], ['Space (10 m²)', 2, 4, 13], ['Saves (hours a day)', 11, 8, '']])}
<p>With $x$ robots and $y$ cabins:</p>
$$\max\; 11x + 8y \qquad 7x + 5y \le 23, \quad 2x + 4y \le 13, \quad x, y \ge 0$$
<p>You can do this with a ruler (R0). The corner is at $x = 1.5$ and $y = 2.5$, and it saves 36.5 hours a day. The owner reads your sheet and asks where he can buy half a robot.</p>
<p>So you add one more line: $x$ and $y$ must be <b>whole numbers</b>. A model with such a line is called an [[integer program::An optimization model in which some or all numbers must be whole. Short: IP, or MIP if only some of them must be whole]]. If the only values are 0 and 1, we speak of [[binary variables::Variables that are 0 or 1: no or yes]]. Nothing else in the model changes. The question is whether you can still use what you know.</p>` },
  { id: 'round', lens: 'math', title: 'Rounding is no method', html: R`
<p>The first thought is easy. We have the answer 1.5 and 2.5, so we round it. There are four ways to do this. Which one is the best? Click on the four dots around the cross, and after that look for a better plan anywhere in the picture:</p>
<div data-fig="grid"></div>
<p>Three of the four points around the corner are not allowed: there is no money or no space for them. The fourth, one robot and two cabins, saves only 27 hours. And the best plan is 3 robots and no cabin, with <b>33</b> hours. It is not even near the corner.</p>
<div data-ask="0"></div>
<p>So rounding fails in two ways. It can break your rules, and if it does not, it can give away a lot, here 6 hours a day. Why is the best plan so far away? In a linear program, the money line touches the region at a corner, and near this corner everything is nearly as good. But the dots do not know about the corner. The line has to move back until it meets <b>some</b> dot, and this dot can lie anywhere along it.</p>
<p>When may you round, then? You may if the numbers are large. For 20,418.6 screws, take 20,418. Between two dots there is only a tiny step, so the mistake is tiny. For the number of warehouses, trucks or machines, one step can be half of the plan, so never round there.</p>
<p>Still, the easy answer was not useless. The whole plans are some of the points in the region. So the best corner is at least as good as each of them:</p>
<p class="key">Forget the rule "whole", and the answer can only become better. So the easy problem gives you a <b>bound</b> for the difficult one.</p>
<p>This easy problem is called the [[relaxation::The same problem with one rule less, for example without the rule that numbers must be whole. Its value is a bound]]. Here it says: nobody will ever save more than 36.5 hours. And since 11 and 8 are whole numbers, nobody will save more than 36. You know this for sure, without having seen the best plan. Keep this thought. The wrong answer of an easy problem says something true about the difficult one, and the whole lesson is built on it.</p>
<div data-run="0"></div>` },
  { id: 'many', lens: 'math', title: 'Then try them all', html: R`
<p>With two machines there is a method that cannot fail: test all dots. Why not do this always, now that computers are so fast?</p>
<p>Let us count for decisions with yes or no. With one project there are 2 plans, with two projects 4, and each new project doubles the number, so there are $2^n$. Suppose your computer tests a billion plans in a second.</p>
${tab(['Projects', 'Plans', 'Time'], [['10', '1,024', 'nothing'], ['40', '1.1 · 10¹²', '18 minutes'], ['60', '1.2 · 10¹⁸', '37 years'], ['80', '1.2 · 10²⁴', '38 million years']])}
<p>The usual hope is that the next computer will solve it, so calculate this. If it becomes 1,000 times faster, $2^{10} \approx 1{,}000$, so you can solve problems with only 10 more projects. A company with 80 projects would need a computer that is a million times a million times faster. Doubling always wins against speed.</p>
<div data-ask="1"></div>
<p>In S13 you met the word NP-hard. It fits here as well: nobody knows a method that is always fast. And yet solvers find proved answers for thousands of yes-or-no decisions, often in seconds. This sounds like a contradiction, and the solution is that they do not look at all plans. They prove that they <b>need not look</b> at them. But how can you prove something about a plan that you have never seen? You have just done it. "Nobody will save more than 36" is a statement about all dots at once.</p>` },
  { id: 'drill1', lens: 'math', title: 'Practice: whole numbers', html: '<div data-drills="0-3"></div>' },
  /* ================= Part 2 ================= */
  { id: 'branch', lens: 'math', title: 'Ask one question', html: R`
<p>Take a problem where the number of plans hurts a little. Six projects lie on the table of the owner, and he has 100 million VND.</p>
${tab(['Project', 'Costs', 'Brings a year', 'Per million'], PROJ.map(([n, w, v]) => [n, w, v, fmt(v / w, 2)]))}
<p>Your first idea is a good one: take those that bring most per million. These are the lamps, the saw and the robot, which cost 80 and bring 112. The filter is next, but for its 25 there is not enough money. So 20 million stay in the drawer. Is 112 good?</p>
<p>You cannot say it by looking at 112. You need something to compare it with, and the easy problem gives it to you. If the owner could buy parts of a project, he would take 80% of the filter. That brings $112 + 0.8 \cdot 27 = 133.6$. So no plan can bring more than 133.6. Your 112 is somewhere below, and there is a wide space of 21.6 in which a better plan could hide.</p>
<p>How can we make this space smaller? Look at what is wrong with the easy answer. It takes 80% of the filter, and no real plan does this. In every real plan the filter is there with 0 or with 1. So divide all plans into two heaps, one <b>with</b> the filter and one <b>without</b>, and ask the easy question again in each heap.</p>
<p>With the filter, 75 million are left. Lamps, saw, and 30 of 35 parts of the robot: at most 133.0. Without the filter, we take lamps, saw, robot, and 20 of 30 parts of the forklift: at most 131.3.</p>
<p>What have we won? Each plan lies in one of the two heaps, and none lies in both, so nothing is lost. But the easy answer with its 80% lies in <b>neither</b> of them. We have thrown it out without touching any real plan. So the limit had to fall, in both heaps. You have learned something about all 64 plans, and you have not looked at a single one.</p>` },
  { id: 'tree', lens: 'math', title: 'Go on until nothing is left', html: R`
<p>Now go on. Each heap can be divided again, by the project that is cut there, and the limits fall further. So you get a tree. Do it yourself: click on a box, and it is divided. Try to need as few clicks as possible, and think about <b>which</b> box you should open next.</p>
<div data-fig="tree"></div>
<p>The best plan is saw, forklift, lamps and filter: exactly 100 million, and 126. The robot, second best per million, is not in it. It is a good project, but it does not fit with the others. This is what makes whole numbers difficult: a project is not good or bad by itself, it depends on what else is in the bag.</p>
<div data-ask="2"></div>
<p>Which box should you open next? If you always open the one with the highest limit, you need seven clicks. The reason is simple. The highest limit is the one that still allows the best surprise, so you cannot stop before you have examined it. A box with a low limit may close by itself later, when a better plan is found.</p>
<p>So seven questions replace 64 plans, and at the end you have more than a good plan. You have a <b>proof</b> that none is better. This method is called [[branch and bound::Divide the plans into parts, calculate a bound for each part, and throw away every part whose bound is not better than the best plan found so far]].</p>` },
  { id: 'rules', lens: 'math', title: 'Three reasons to close a box', html: R`
<p>In the tree you closed boxes without opening them. When exactly is this allowed? If you do it once too often, the proof is worthless. So there are three reasons, and only these:</p>
<ol><li><b>It is empty.</b> The projects that you fixed are already too expensive.</li><li><b>Its easy answer is whole.</b> Then it is the best plan of this box. Remember it, if it beats your record.</li><li><b>Its limit is not better than your record.</b> Whatever is in there, you do not need it.</li></ol>
<p>The first two are clear. The third one does nearly all the work, so look at what it needs. It compares two numbers, the <b>record</b> and the <b>limit</b>. The higher the record is and the lower the limits are, the more boxes close. So there are two ways to make a solver fast, and only two.</p>
<p>The first is to find a good plan early. This explains why the rules of thumb in S13 are more than a makeshift. They prove nothing, but they give the proof a high record to work with. The second is to make the limits low. The limits come from the relaxation, and the relaxation comes from the way you write the model. This is Part 4 and Part 5, and it is where the modeler can do most.</p>
<p>During the search you always know two numbers, the best plan so far, and the highest limit of all open boxes. The truth lies between them. The distance is the [[gap::The distance between the best plan found and the bound, mostly in percent of the plan. If it is 0, the plan is proved to be the best]]. If they meet, you are finished. And if you stop before, you still know how much you can be wrong. No rule of thumb can tell you this.</p>
<div data-ask="3"></div>
<div data-run="1"></div>` },
  { id: 'oil', lens: 'tech', title: 'Two women without a computer', html: R`
<p>Who had this idea? In the late 1950s British Petroleum planned its refineries with linear programs. Then the company wanted to decide where to put new plants, and half a plant was no answer. It paid the London School of Economics a year's salary for two researchers, Ailsa Land and Alison Doig. {{lah}}</p>
<p>They had no computer that they could use for this work. So they did it as you did it in the last figure: they divided, calculated limits and crossed out. In 1960 their paper appeared, and it says that the method lends itself to a machine. {{lnd}} Today it is inside every solver of the world, also in the one that runs in your browser.</p>
<p>Was the rest then only a question of better computers? A study in 2022 tried to separate the two. It took old programs and new ones and let them solve the same problems. In 20 years, computers became about 20 times faster. But the <b>methods</b> became about 50 times faster, together a factor of 1,000. {{koc}} A problem that needed three months in 2001 may need two hours today.</p>
<p>Remember what you calculated about speed: 1,000 times faster means only 10 more projects, if you test all plans. With branch and bound the same factor can mean much more, because a better limit does not test plans faster. It makes them unnecessary. The larger part of the gain came from people who thought about the bound. The next three parts show you how they think.</p>` },
  { id: 'drill2', lens: 'math', title: 'Practice: branch and bound', html: '<div data-drills="4-8"></div>' },
  /* ================= Part 3 ================= */
  { id: 'words', lens: 'data', title: 'What 0 and 1 can say', html: R`
<p>You have a machine now that can handle decisions with yes and no. What can you say to it? A variable that is only 0 or 1 looks poor. In fact it is the richest thing in a model, because with it you can write <b>sentences</b>. Let $y_i = 1$ mean "yes, we do $i$":</p>
${tab(['Somebody says', 'You write'], [['At most two of these four.', '$y_1 + y_2 + y_3 + y_4 \\le 2$'], ['The saw or the robot, not both.', '$y_1 + y_6 \\le 1$'], ['At least one of them.', '$y_1 + y_6 \\ge 1$'], ['The shop page only with the robot (it is the star of the film).', '$y_5 \\le y_6$'], ['Either both or none.', '$y_1 = y_2$'], ['If we do 1 and 2, then also 3.', '$y_1 + y_2 - 1 \\le y_3$'], ['If a truck drives, it costs 500 and carries at most 20.', '$x \\le 20\\,y$ and $500\\,y$ in the goal'], ['If we buy from him, then at least 100.', '$x \\ge 100\\,y$']])}
<p>You should not learn this table by heart, because the ninth sentence will always be missing. Learn to find the line. The safe way is to write down all cases. "The shop page only with the robot" has two variables, so there are four cases, and "only with" means that one of them is forbidden: $y_5 = 1$ with $y_6 = 0$. Now look for a line that this point breaks and all others keep. Try $y_5 \le y_6$. In the forbidden case it says $1 \le 0$, which is false, as it should be. In the other three it says $0 \le 0$, $0 \le 1$ and $1 \le 1$, and all are true. So this is the line.</p>
<p>The same test protects you from the most common mistake, which is to turn an arrow round. "Page only with robot" does not mean "robot only with page". The line $y_6 \le y_5$ looks nearly the same, and it forbids another case. When you read your model aloud, you will not hear the difference. When you write down the cases, you see it at once.</p>
<p>Notice also what kind of rows these are. They are straight lines, as in R1. The logic is not in the row. It comes from the fact that $y$ can only be 0 or 1, so a line can pass between the points and separate one of them from the others.</p>
<div data-ask="4"></div>
<div data-ask="5"></div>` },
  { id: 'logic', lens: 'data', title: 'One of two rules', html: R`
<p>Now a sentence that seems to be impossible. Two jobs need the same machine. Job 1 takes 3 hours, job 2 takes 4. Let $s_1$ and $s_2$ be the start times. Then <b>either</b> job 1 is first, $s_1 + 3 \le s_2$, <b>or</b> job 2 is first, $s_2 + 4 \le s_1$. But a model needs <b>all</b> its rows to be true. An "or" does not exist in it, and if you write both rows, you ask each job to be before the other.</p>
<p>What we need is a row that is sometimes a rule and sometimes nothing. A row says nothing if its right side is so large that everybody keeps it. So let a variable $y$ decide about the size of the right side:</p>
$$s_1 + 3 \le s_2 + M(1 - y) \qquad\qquad s_2 + 4 \le s_1 + M y$$
<p>With $y = 1$ the first row is the real rule. The second one says that $s_2 + 4$ is smaller than something enormous, and that is always true. With $y = 0$ it is the other way round. $M$ is only a number that is large enough, and everybody calls it [[big M::A large number that switches a rule off if a yes-or-no variable has the right value]].</p>
<p>Test it with numbers. Job 1 starts at 0 and job 2 at 3, with $y = 1$ and $M = 100$. The rows say $3 \le 3$ and $7 \le 100$, and both are true. Now start job 2 at 2, while job 1 is still running. The first row says $3 \le 2$, which is false. Perhaps $y = 0$ saves the plan? Then the second row says $6 \le 0$. So for both values of $y$ one row is broken, and the plan is refused. This is what we wanted.</p>
<p>This little trick carries half of all models in this stage: the machines of S13, open or closed warehouses (R6), trucks that arrive one after the other (R7). In Part 4 you will see its dark side.</p>
<div data-run="2"></div>` },
  { id: 'pairs', lens: 'sc', title: 'Yes, no, and a life', html: R`
<p>Before that, look at what these simple words can do when the matter is serious. In May 2014, more than 100,000 people in the United States waited for a kidney. {{adr}} Many have a friend or a wife who would give one, because a healthy person can live with one kidney. But often the blood does not fit, and then the gift is useless.</p>
<p>It is useless for this patient. But two couples can help each other. The friend of patient 1 gives to patient 7, and the friend of 7 gives to patient 1. A ring of three also works. It may not be much longer, because all operations of a ring must take place at the same moment. Otherwise somebody could change his mind after his own wife has got her kidney.</p>
<p>Here are nine couples. An arrow means that this friend can give to that patient. There are six possible rings. Choose rings that have no person in common, so that as many people as possible get a kidney. Begin with the ring that seems the most natural to you, and count how many people you can still help afterwards:</p>
<div data-fig="ring"></div>
<p>If you begin with the wrong ring, you save 5 or 6 people, while the best answer saves 8. The couples and the hospital are the same, but two or three people more or fewer are helped. No ring is wrong by itself. It is wrong because of what it takes away from the others, as with the robot in the last part.</p>
<p>How do you write it? Let $z_r = 1$ if ring $r$ is done, and let $n_r$ be the number of its patients. For each couple, at most one of its rings can be chosen:</p>
$$\max \sum_r n_r z_r \qquad \sum_{r \text{ with couple } i} z_r \le 1 \quad\text{for each couple } i$$
<p>That is the whole model. All the medicine, the blood and the rule about the length are not in it. They were used <b>before</b>, when the list of the possible rings was made. This is a very useful way to work: put the complicated rules into the list, and let the model only choose from it. Alvin Roth, who won a Nobel prize for his work on such markets, and his co-authors use models of this kind in real programs, with rings and also with long chains that begin with a stranger who gives without asking for anything. {{adr}}</p>
<div data-ask="6"></div>
<p>Remember the form of this model: a long list of ready-made plans, and a yes or no for each. You will see it again for truck routes in R7 and for enormous problems in R13, where the list is too long to write down.</p>
<div data-run="3"></div>` },
  { id: 'drill3', lens: 'data', title: 'Practice: say it with 0 and 1', html: '<div data-drills="9-14"></div>' },
  /* ================= Part 4 ================= */
  { id: 'trick', lens: 'math', title: 'The switch in a factory', html: R`
<p>Go back to the switch, because we left a question open. $M$ must be "large enough", but how large? It looks like a detail for programmers, but it decides whether you get an answer.</p>
<p>To see it clearly, take a problem whose answer you know from S5: demand for six months, 40, 10, 60, 30, 5 and 55 pieces. Each order costs 60, and a piece costs 1 for each month on the shelf. In S5 a table of Wagner and Whitin found the best plan. Now write it as a model. $x_t$ is what comes in month $t$, $S_t$ is the stock at the end, $y_t$ says if there is an order:</p>
$$\min \sum_t (60\,y_t + S_t) \qquad S_{t-1} + x_t - d_t = S_t \qquad x_t \le M y_t$$
<p>The last row is the switch. Without an order ($y_t = 0$) nothing can come. With an order, $M$ must be large enough so that it does not disturb. The whole demand is 200, and nobody would ever order more, so $M = 200$ is enough. Many people write 1,000,000. "It is only a big number," they say. "It makes no difference." For a person who may only choose $y = 0$ or $y = 1$, this is true. But a solver does not begin with 0 and 1. It begins with the relaxation, and there $y$ may be anything between them.</p>
<div data-ask="7"></div>` },
  { id: 'leak', lens: 'tech', title: 'A number that is too big', html: R`
<p>A number that is too large makes two kinds of trouble. The first is rare and shocking: the answer can be <b>wrong</b>.</p>
<p>A computer calculates with about 16 digits. So a solver must accept small mistakes, and if $y$ is closer than 0.000001 to a whole number, it counts as whole. This is reasonable, because without this rule it would refuse every plan because of a rounding mistake in the last digit. Now take $M = 10^9$ and order 60 pieces, and let an order cost 100. The solver may choose $y = 0.00000006$. Then $60 \le 10^9 \cdot 0.00000006$ is true, and for the solver $y$ is whole. And the order costs $100 \cdot 0.00000006$, which is practically nothing.</p>
${tab(['M', 'y in the answer', 'Cost of the order (should be 100)'], [['1,000', '1', '100'], ['1,000,000', '1', '100'], ['100,000,000', '0.0000006', '0.00006'], ['1,000,000,000', '0.00000006', '0.000006']])}
<p>These are real answers of our solver for one small order, with its preparation step switched off. It reports "optimal", and in its own sense it is right, since all rules are kept within the allowed mistake. The large $M$ has multiplied this tiny mistake by a billion and turned it into 60 pieces. They come through a closed door, and only somebody who looks at the plan sees it. Modelers call it trickle flow. If a plan uses a warehouse that is not open, look for a big $M$.</p>` },
  { id: 'loose', lens: 'math', title: 'A bound that says nothing', html: R`
<p>The second trouble is much more common, and nobody shows it to you: the model becomes <b>slow</b>. To understand why, ask what the relaxation does with the switch. If $y$ may be a fraction, the solver pays only for the part that it needs. The row says $x_t \le M y_t$, so $y_t = x_t / M$ is enough. For 40 pieces and $M = 200$, that is a fifth of an order. Now move $M$, and watch the bound:</p>
<div data-fig="bigm"></div>
<p>The best real plan costs 230. With $M = 1{,}000{,}000$ the relaxation says: "It costs at least 0.012." This is true, but it is worth nothing. Remember the third reason to close a box. A box closes if its limit is not better than the record. With a limit near zero, every box still promises a miracle, so none can ever be closed, and the solver must open nearly all of them. You have not made the answer wrong, but you have made the proof impossible.</p>
<p>With $M = 200$ the bound is 60, one order for the whole year. Better, but still far away. You can do more, because nobody says that $M$ must be the same in each month. In month 4 there are only $30 + 5 + 55 = 90$ pieces of demand left, so $M_4 = 90$ is enough. With the smallest $M$ for each month, the bound rises to 124.75, and it has cost you one line of thinking.</p>
<p class="key">Never write a big M. Write the smallest number that is always true, and write it for each row.</p>
<div data-ask="8"></div>` },
  { id: 'tight', lens: 'math', title: 'Say it more exactly', html: R`
<p>From 0.012 to 60 to 124.75, and the truth is 230. Can we close the rest? Not with a smaller $M$, because these are already the smallest. We need another idea, and it is worth going through it slowly, because it is the most typical idea of good modelers.</p>
<p>Ask what is wrong with the relaxation now. In month 1 it can order 40 pieces for this month and pay for 40 of 200, a fifth of an order. The switch only looks at the <b>sum</b> that comes. It does not notice that month 1 gets everything that it needs, while the door is open only a fifth. So do not only say how much comes in month $s$. Say <b>for which month</b> it is. Let $z_{st}$ be the share of the demand of month $t$ that is ordered in month $s$. Then:</p>
$$\sum_{s \le t} z_{st} = 1 \qquad\text{and}\qquad z_{st} \le y_s$$
<p>In words: the demand of each month must come from somewhere, and from month $s$ only if there is an order in $s$. If the door is open a fifth, each month can get at most a fifth of its demand through it. There is no $M$ at all, because a share is never larger than 1. The price is size. The model has 27 numbers and 27 rows, and not 18 and 12. Normally you would say that a larger model is slower. Look:</p>
${tab(['', 'Model with M = 200', 'Model with shares'], [['Bound of the relaxation', '60', '<b>230</b>'], ['Best plan', '230', '230'], ['Cases for 6 months', '16', '1'], ['8 months', '39', '1'], ['10 months', '77', '1'], ['12 months', '239', '1']])}
<p>We counted the cases with a simple program for branch and bound, as in Part 2. The first model explodes: two more months, and the number of cases doubles or triples. The second one does not need any branching, because its relaxation is already whole. This is no luck. Bárány, Van Roy and Wolsey proved in 1984 that for this problem, the model with shares has only whole corners. {{bvw}}</p>
<p>Do the two models really say the same? For whole plans, yes: every plan of one is a plan of the other. But add the rows $z_{st} \le y_s$ for all $t$, each multiplied by its demand, and you get back $x_s \le 200\,y_s$. The long version contains the short one, and the other way round it does not work, because from a sum you cannot get back its parts. So the short model has lost knowledge, exactly at the moment when somebody added the rows to make it look nicer.</p>
<div data-ask="9"></div>
<p>Two models can have exactly the same whole plans and very different relaxations. The one with the smaller region is called [[tighter::Of two correct models, the tighter one has fewer solutions that are not whole. Its bound is closer to the truth]]. This is the most important sentence of this lesson for your work: <b>the solver is given to you, but the model is yours.</b></p>
<div data-run="4"></div>` },
  { id: 'drill4', lens: 'math', title: 'Practice: big and small M', html: '<div data-drills="15-19"></div>' },
  /* ================= Part 5 ================= */
  { id: 'cut', lens: 'math', title: 'Divide, and round down', html: R`
<p>You have made a model tighter by understanding it. Can a computer also do this, <b>without</b> understanding anything? This was the idea of Gomory, a few days after the talk about the 1.3 carriers. Go back to the robots and cabins, and look at the row for the space:</p>
$$2x + 4y \le 13 \quad\Rightarrow\quad x + 2y \le 6.5$$
<p>So far this is nothing new, because we only divided by 2. Every point of the region keeps this row, also the corner with the halves. But now use the fact that the relaxation has forgotten. $x$ and $y$ are whole, so $x + 2y$ is whole. And a whole number that is at most 6.5 is at most <b>6</b>. So</p>
$$x + 2y \le 6$$
<p>This is a new row, and no whole plan breaks it. But the corner $(1.5,\ 2.5)$ does, because $1.5 + 5 = 6.5$. So the false answer is cut off. Such a row is called a [[cut::A new row that no whole plan breaks, but the present answer of the relaxation does]].</p>
<p>Look at how little was needed. You only divide and round down, and you need no knowledge about robots or space. So a computer can do this with every row, and also with sums of rows. Take the money row once and the new row twice:</p>
$$(7x + 5y) + 2(x + 2y) \le 23 + 12 \quad\Rightarrow\quad 9x + 9y \le 35 \quad\Rightarrow\quad x + y \le 3.89 \quad\Rightarrow\quad x + y \le 3$$
<p>Go through the two cuts in the figure. Watch two things: which corner disappears, and whether a dot is lost.</p>
<div data-fig="cuts"></div>
<p>No dot is lost, because we rounded something that must be whole anyway. With the second cut, the best corner is $(3, 0)$ with 33. It is whole. So it is the best plan, and you have proved it with two lines and without a tree. Branching asks "this or that?" and doubles the work. A cut asks nothing. It says something true that nobody had said before.</p>
<div data-ask="10"></div>` },
  { id: 'hull', lens: 'math', title: 'The perfect fence', html: R`
<p>Look at the last picture again. After the second cut, all corners of the region are whole. How far can this go? If you put a rubber band around all allowed dots, you get the smallest region that still contains every plan. It is called the [[convex hull::The smallest region without dents that contains all allowed points. All its corners are allowed points]], and here the two cuts have found it.</p>
<p>If you know all rows of this fence, integer programming is over. You solve one linear program, and the simplex method of R2 walks to a corner, and each corner is whole. The model with shares in Part 4 is such a perfect fence. This is why it needed only one case.</p>
<p>So why does not everybody do it? Because for most problems, nobody knows the fence, and it can need more rows than there are atoms. It cannot be otherwise. If the fence were always easy to find, an NP-hard problem would be easy. But you do not need all of it. You only need it near the best corner, as you need only the walls in the direction in which you walk. Gomory proved in 1958 that one can always go on, cut after cut, and reach the whole answer after finitely many steps. {{gmo}}</p>
<p>And some cuts you can see with your own eyes. In the project list, the saw, the robot and the forklift cost 95, and with the filter 120. So these four can never be together, $y_1 + y_2 + y_4 + y_6 \le 3$. The relaxation does not know it. It looks at the money and sees a sum. You look at the projects and see that one must stay at home. Such a row can be worth more than ten hours of computing, and often only somebody who understands the business finds it.</p>
<div data-ask="11"></div>
<div data-run="5"></div>` },
  { id: 'both', lens: 'tech', title: 'What your solver does in a second', html: R`
<p>You know two ideas now, dividing and cutting. For many years they were rivals, and the tree had won. Gomory’s cuts were thought to be beautiful and useless. Rounding mistakes added up, and progress was slow. In the 1990s people tried them again, many cuts at a time and <b>together</b> with the tree, and they became one of the strongest tools. {{crn}} The reason is clear if you remember the third rule. A cut lowers the limit, and a lower limit closes boxes. So a few cuts at the top make the whole tree below smaller.</p>
<p>Today a solver works in five steps, and you can explain each of them:</p>
<ol><li><b>Prepare.</b> It reads your model like an editor: throws out rows that say nothing, makes each $M$ smaller, fixes what is clear. (This step saved us from the open door in Part 4.)</li><li><b>Relax</b> and solve it with the simplex method.</li><li><b>Cut</b> as long as the bound moves.</li><li><b>Guess.</b> Round cleverly, look near good plans, to get a record early.</li><li><b>Branch</b>, and in each box do it all again.</li></ol>
<p>This is called [[branch and cut::Branch and bound with cuts in the boxes. The method inside modern solvers]]. Its report looks like a secret language, but try to read it from top to bottom. Which column is the promise, and which one is the record?</p>
${code('Nodes | Best bound   Best plan    Gap      Time\n    0 |     454          -          -     0.0 s   after preparing\n    0 |    1418          -          -     0.0 s   relaxation of the prepared model\n    0 |    1809       1938       6.6%     0.0 s   33 cuts, first plan by rounding\n    0 |    1825       1838       0.7%     0.0 s   45 cuts, better plan near the first one\n    1 |    1838       1838       0.0%     0.1 s   finished')}
<p>This is a real report, only shorter, and the words at the right are ours. It belongs to the paint shop of the next part. Our own model had a bound of 986. The preparation alone brought it to 1,418, and the cuts to 1,825. The first plan had 1,938, and a search near it found 1,838. Then the two numbers met, and the tree was hardly needed. Most of the work was done before the first question was asked.</p>` },
  { id: 'drill5', lens: 'math', title: 'Practice: cuts', html: '<div data-drills="20-23"></div>' },
  /* ================= Part 6 ================= */
  { id: 'shop', lens: 'sc', title: 'Eight weeks in the paint shop', html: R`
<p>Time to use all of this in one real problem. The furniture factory has one paint line and four colors. The table shows how many hours of painting each week needs:</p>
${tab(['Color', ...Array.from({ length: 8 }, (_, t) => 'W' + (t + 1)), 'An hour in stock'], COLOR.map((c, p) => [c, ...DEM[p], fmt(HOLD[p], HOLD[p] % 1 ? 1 : 0)]))}
<p>The line runs 110 hours a week. Before each color it must be cleaned. This takes 8 hours and costs 90 (thousand VND, for thinner and waste). You may paint for later weeks, but then the parts lie in the store: one hour of work costs 1, 1.5 or 2 a week.</p>
<p>You have met each half of this problem alone. In S5 you would calculate an EOQ for each color, cleaning against stock. In S11 a planner filled the weeks of a machine by feeling. What is new is that both happen at once. The four colors fight for the same 110 hours, and the cleaning itself eats a part of them. So if you paint a color more often to save stock, you may push another color out of the week. In 1989 Trigeiro, Thomas and McClain wrote about exactly this problem, with cleaning times: with one tight machine it becomes difficult even to find a plan that works. {{ttm}}</p>
<div data-ask="12"></div>` },
  { id: 'play', lens: 'sc', title: 'Your plan', html: R`
<p>Before the solver does it, do it yourself. This is not a game for fun. If you have never tried it by hand, you will not know what the answer of the solver is worth, and you will not be able to explain it to anybody.</p>
<p>You decide only one thing: in which week is each color painted? The page then finds the cheapest way to use these runs (with a method of R5). The plan at the start is the one that the factory uses today. Can you beat it? Watch the row "free" while you try.</p>
<div data-fig="board"></div>
<p>You will have met two walls. If you paint each color every week, 32 cleanings eat 256 hours, and in the last weeks 30 hours of work are missing. If you paint too seldom, the store fills, and the first week cannot hold everything. Between them there is a large space, and there every click helps at one place and hurts at another. There are $2^{32}$, or 4 billion, ways to fill this table, and you have tried perhaps twenty. Is your best one good? You cannot know it, because you have a record, but no limit.</p>
<div data-ask="13"></div>` },
  { id: 'full', lens: 'data', title: 'The model', html: R`
<p>Now write the model, and notice that you do not need anything new. It has the same rows as in Part 4, once for each color $p$, and one row for the hours of each week that binds them together:</p>
$$\min \sum_{p,t} (90\,y_{pt} + h_p S_{pt}) \qquad S_{p,t-1} + x_{pt} - d_{pt} = S_{pt} \qquad x_{pt} \le M_{pt}\, y_{pt} \qquad \sum_p (x_{pt} + 8\,y_{pt}) \le 110$$
<p>Only the last row makes the four colors one problem. Without it, you could solve four small problems and go home. (In R13 you will use just this.) For $M_{pt}$ take the smaller one of two numbers: what the line can do at most ($110 - 8 = 102$), and the demand of this color that is still to come. You know why this matters.</p>
<div data-run="6"></div>
<p>The best plan costs <b>1,838</b>, while the plan of today costs ${fmt(paint(OLD).cost)}. That is ${pc(1 - 1838 / paint(OLD).cost)} less for the same paint, the same line and the same people. It has 17 cleanings and not ${paint(OLD).runs}.</p>
${tab(['Color', ...Array.from({ length: 8 }, (_, t) => 'W' + (t + 1))], COLOR.map((c, p) => [c, ...[...BEST[p]].map(v => +v ? '●' : '')]))}
<p>Look at the pattern, because a plan that you cannot explain will not be used. In the first week everything is painted, because nothing is in stock. Then white and black take turns. They have much work, so a run is worth its cleaning, and in turns they do not meet in the same week. Red and green cost more on the shelf but have little work, so they come every two or three weeks. A person could have invented it. But he could not have known that nothing is better.</p>
<div data-ask="14"></div>
<p>And how good was our model? Its relaxation costs 986, only half of the truth. With shares as in Part 4 it costs 1,796, and that is 2% below the best plan. For four colors it does not matter, the solver needs a tenth of a second for both. For 50 colors and a year, it decides if you get an answer before lunch.</p>` },
  { id: 'drill6', lens: 'data', title: 'Practice: runs and cleaning', html: '<div data-drills="24-27"></div>' },
  /* ================= Part 7 ================= */
  { id: 'gap', lens: 'tech', title: 'Good enough, and proved', html: R`
<p>The paint shop was finished in a blink. What if the solver does <b>not</b> finish? A group of companies chooses among 60 projects. There is not one budget but five: money, engineers, space, power and time of the managers. Greedy choice brings 2,339. Then you start the solver, and it does not come back. After one second it shows a plan with 2,345 and a bound of 2,368. What do you do?</p>
<p>Move through the time, and look at both lines. Which of them does the work at the beginning, and which one at the end?</p>
<div data-fig="gap"></div>
<p>With 60 projects, the best plan is 2,354. It was found only at the end. But the plan of the first tenth of a second was already within 0.4% of it. You could not know this. What you knew was the gap: <b>at most</b> 1.1% are missing. With 100 projects it is different. The best plan is there after 1.5 seconds. The other 5.5 seconds bring nothing but the proof. This is typical: good plans come early, proofs come late, because a plan is one point and a proof must speak about all of them.</p>
<p class="key">A gap is a promise: "Whatever happens, somebody who works longer can gain at most this much."</p>
<p>So is a gap of 1% good or bad? The number alone cannot tell you. Compare it with your data. If the demand forecast is wrong by 15% (S6), a gap of 1% is nothing. You would search for the last percent in a world that does not exist. Stop, and use the evening for the forecast. If you plan an airline for a year, 1% is several airplanes, and you let it run through the weekend.</p>
<div data-ask="15"></div>
<div data-run="7"></div>` },
  { id: 'twins', lens: 'math', title: 'Twins confuse the solver', html: R`
<p>Sometimes the gap does not move at all, although the problem looks like a toy. There are five heavy boxes of 51 kg each, and a small truck carries 100 kg. How many trucks do you need? A child sees that two boxes never fit together, so you need 5.</p>
<p>The relaxation sees it differently. It calculates $5 \cdot 51 / 100 = 2.55$ trucks, so it believes that 3 could be enough. Our simple program begins to divide: box 1 in truck 1 or not, box 2 in truck 1 or not, and so on. It needs 1,495 cases to find out that 5 is right. With 4 boxes it was 204, and with 3 it was 36.</p>
<p>What does the child see that the computer does not? There are two things. First, the bound is bad, because the relaxation cuts the boxes into pieces and fills the trucks to the edge. Second, all trucks are <b>twins</b>. If you exchange truck 1 and truck 2, you get the same plan with other names. With five trucks, each plan exists in $5! = 120$ copies, and the solver has to throw out each copy separately. For the child, "one box per truck" is one thought. For the solver it is 120 different plans.</p>
<p>So tell it what the child knows. Against the bad bound, a row helps that knows more: "At most one of these boxes per truck." With it our program needs one case, and not 1,495. It is a cut from Part 5. Against the twins, an order helps: "Truck 2 is used only if truck 1 is used", $y_2 \le y_1$, and so on. This changes nothing for the company, and it removes most copies.</p>
<div data-ask="16"></div>
<p>You can now make a slow model fast in a sensible order. First look at each $M$: is it as small as possible? Then ask whether there is a model with a better relaxation. Then look for twins. Then ask yourself what you know about the business that you have not told. Only after these four questions ask for more time or a larger computer. You know from Part 1 how little a larger computer brings.</p>` },
  { id: 'price', lens: 'math', title: 'And the prices?', html: R`
<p>One thing is lost, and you should be honest about it. In R3 you learned that a model with whole numbers has no shadow prices. One more hour in week 7 may change nothing, and one more may change the whole plan. The staircase has become a cliff.</p>
<p>But the paint shop asks: "What is an hour in week 7 worth?" It is a sensible question, and "the theory does not allow it" is no answer. So here are two honest ways.</p>
<p>The first way is to <b>solve again</b> with 111 or 120 hours, and compare. This is always right, and for large changes it is the only answer. It takes a tenth of a second, so do it.</p>
<p>The second is to <b>hold the yes and no fixed</b>. Put the 17 runs of the best plan into the model as given. What is left is a linear program, and it has prices. They tell what an hour is worth <b>as long as the runs stay as they are</b>. A new hour that would allow a completely different pattern is not in this price. So say this condition aloud whenever you use it.</p>
<p>And beware of the cliff from the other side. If the demand for red changes by one hour, a new plan may have quite different runs and cost only 2 less. For the solver, 2 less is better, and it does not know that people have already prepared the paint. The people at the line will hate you, and they will be right, because this cost is real and your model has forgotten it. So planners add a cost for each change against the last plan. In S11 you did the same with a frozen zone.</p>
<div data-ask="17"></div>` },
  { id: 'report', lens: 'sc', title: 'What do you tell them?', html: R`
<p>Three people wait for you, and each of them needs another part of this lesson.</p>
<p>The <b>head of the paint shop</b> wants to know if he can trust a plan that nobody has thought out. Do not show him a model. Show him his table with dots, let him move one, and let the page tell him what it costs. After three tries he will believe you, or he will show you a rule that you forgot. Both are good results.</p>
<div data-essay="0"></div>
<p>The <b>new colleague</b> has written a model that has been running since yesterday. You look at it for a minute and see $M = 999{,}999$. He has made nothing wrong that a solver would report. So explain to him what the solver sees when it reads this number.</p>
<div data-essay="1"></div>
<p>The <b>owner</b> asks about the 60 projects. You have a plan and a gap. He does not want to know what a gap is, but whether he should wait.</p>
<div data-essay="2"></div>` },
  { id: 'drill7', lens: 'tech', title: 'Practice: stop or wait?', html: '<div data-drills="28-31"></div>' }],
  mine: [[R`Explain it`, R`Explain to somebody how you can be sure that no plan is better, although you have looked at only seven of 64. Use the budget of the owner and the sentence "at most".`], [R`Use it`, R`Choose one decision with a fixed cost from your life, such as a season ticket or a gym. Write it with a yes-or-no variable and the smallest correct M. What happens if you choose M a hundred times too large?`], [R`Doubt it`, R`The solver has run for an hour and shows a gap of 3%. A colleague wants to wait until tomorrow for the best plan. Which question about your data decides who is right?`]],
  asks: [
    { q: 'You need a whole number of trucks. The relaxation says 6.2 trucks, cost 6.2 million. What do you know for sure?', opts: [['The real cost is at least 6.2 million', 'The relaxation is never worse than the real problem.'], ['You need 6 trucks', 'With 6 trucks something may not fit.'], ['You need 7 trucks', 'Perhaps. But rounding up can also break a rule, or be too many.']] },
    { q: 'Your computer tests all plans for 30 projects in one second. How long does it need for 50?', opts: [['12 days', '20 projects more: $2^{20}$ is about a million. A million seconds are 12 days.'], ['20 seconds', 'Each project doubles the time. It does not add a second.'], ['Less than an hour', 'An hour has 3,600 seconds, that is only 12 more projects.']] },
    { q: 'In the tree, a box shows 125.7, and your record is 126. What do you do?', opts: [['Close it, although it is not solved', 'Nothing in it can be better than 125.7.'], ['Divide it, because 125.7 is not whole', 'Its best plan is at most 125.7. You already have 126.'], ['Take 125.7 as the new record', 'It is a limit, not a plan. Parts of a project are in it.']] },
    { q: 'The best plan so far brings 480. The highest limit of the open boxes is 500. What can you promise?', opts: [['At most 20 are missing, that is 4.2%', 'The best plan lies between 480 and 500.'], ['The best plan brings 490', 'It can be anywhere between.'], ['Nothing, the search is not finished', 'A bound is a promise at any moment.']] },
    { q: '"If we open Hue ($y_1$), then we must also open Vinh ($y_2$)." Which line is right?', opts: [['$y_1 \\le y_2$', 'Forbidden is only $y_1 = 1$ with $y_2 = 0$, and this line forbids exactly that.'], ['$y_1 \\ge y_2$', 'This says: Vinh only with Hue.'], ['$y_1 + y_2 = 2$', 'Then both must be open, always.']] },
    { q: '"At least 3 of the 5 suppliers, but if we take supplier 1, four." Which line is right?', opts: [['$y_1 + y_2 + y_3 + y_4 + y_5 \\ge 3 + y_1$', 'With supplier 1 the right side becomes 4.'], ['$y_2 + y_3 + y_4 + y_5 \\ge 4 y_1$', 'Then without supplier 1 there would be no rule.'], ['$y_1 + y_2 + y_3 + y_4 + y_5 \\ge 4$', 'This is too strict without supplier 1.']] },
    { q: 'Why not simply take the ring with the most people first, then the next one?', opts: [['A ring of three can block two other rings, which would help more people together', '1, 7, 2 blocks both the ring of 1 and 7 and the ring of 2, 9, 4.'], ['A large ring is dangerous', 'That is a reason to limit the length. But both rings of three are allowed.'], ['It gives the best answer, only slowly', 'It is very fast. But it saves only 6.']] },
    { q: 'What is the smallest $M$ for month 6, where 55 pieces are needed, if nothing is needed later?', opts: [['55', 'Nobody will ever order more in the last month.'], ['200', 'Correct, but too large. The relaxation could order with $y = 0.275$.'], ['0', 'Then nothing could be ordered in month 6.']] },
    { q: 'A colleague makes $M$ smaller, and the relaxation rises from 60 to 124.75. The best plan stays 230. What has he done?', opts: [['The solver has the same plans to choose from, but a better limit', 'So it can close boxes earlier.'], ['He has found a better plan', 'The best plan did not change.'], ['He has made the problem easier by forbidding some plans', 'If $M$ is at least the remaining demand, no useful plan is lost.']] },
    { q: 'Model A has 100 rows and a gap of 60% between relaxation and best plan. Model B has 2,000 rows and a gap of 1%. Which one do you try first?', opts: [['B', 'More rows make each step slower. But a bad bound multiplies the number of steps.'], ['A, because it is smaller', 'Small is not fast. The tree of A can be enormous.'], ['It does not matter, the solver finds the same plan', 'It does, if it finishes.']] },
    { q: 'Which row follows from $3x + 6y + 3z \\le 20$ for whole numbers?', opts: [['$x + 2y + z \\le 6$', '$20/3 = 6.67$, rounded down.'], ['$x + 2y + z \\le 7$', 'True, but weaker than possible.'], ['$x + y + z \\le 6$', 'Also true, but weaker, because $y$ counts only once.']] },
    { q: 'Boxes of 30, 40, 50 and 60 kg, and the truck carries 100. Which row is a correct cut?', opts: [['$y_{40} + y_{50} + y_{60} \\le 2$', 'All three together are 150. Two of them can fit: 40 and 60 are exactly 100.'], ['$y_{30} + y_{40} \\le 1$', '30 and 40 are 70. This would forbid a good plan.'], ['$y_{50} + y_{60} \\le 2$', 'It is true and says nothing. Together they are 110, so the right side can be 1.']] },
    { q: 'In week 5, all four colors run. How many hours are left for painting?', opts: [['78', '$110 - 4 \\cdot 8$'], ['110', 'Each color needs its own cleaning.'], ['102', 'This is for one color.']] },
    { q: 'You take one run of red out of your plan, and the hours of its work move two weeks earlier: 10 hours. What changes?', opts: [['You save 90 and pay 30', '$10 \\cdot 1.5 \\cdot 2 = 30$. And you win 8 hours of the line.'], ['You save 90', 'The parts now lie in the store for two weeks.'], ['You save 90 and pay 15', 'Two weeks, not one.']] },
    { q: 'Somebody asks: "Why is green painted in week 4 and not in week 3?" In week 3 there is no demand for green. What is the best answer?', opts: [['Until week 3 the green from week 1 is enough. Earlier would only fill the store', 'Exactly in time, as long as the hours are there.'], ['The computer says so', 'Then nobody will use the plan.'], ['Because week 3 is full', 'It has 20 hours left. And this is not the reason.']] },
    { q: 'A route plan costs 50,000 a day. The gap is 0.5%. One more night of computing costs nothing. The plan is used only tomorrow. What do you do?', opts: [['Stop. At most 250 can be won, and the traffic will change more than that', 'Compare the gap with what you do not know.'], ['Wait until the gap is 0', 'The trucks leave at six.'], ['Stop, because 0.5% is always small', 'For a plan that is used for years, it would not be.']] },
    { q: 'Four identical machines, 10 jobs. "Machine 1 gets job 1" is added as a rule. Is anything lost?', opts: [['No. Job 1 must run somewhere, and the machines are all the same', 'You only give a name to the machine that has job 1.'], ['Yes, the best plan may have job 1 on machine 3', 'Then call machine 3 "machine 1".'], ['Yes, because it is a new limit', 'It removes only copies.']] },
    { q: 'The best plan has 17 runs. You fix these runs, and the linear program says: an hour in week 5 is worth 2. Then you may say:', opts: [['As long as the runs stay the same, one more hour in week 5 saves 2', 'And with many more hours, solve again.'], ['Each hour in week 5 is worth 2', 'After some hours, other runs may become better.'], ['100 more hours save 200', 'The price is only valid for small changes.']] }],
  essays: [
    { q: 'The head of the paint shop says: "In your plan, black is painted in weeks 1, 2 and 3, and then every second week. That is chaos. I like a rhythm: every color every week, or every second week." Answer him in 80 to 140 words. Take him seriously.', min: 30, answer: R`<p>You are right that a rhythm has a value. People know what comes, and nobody has to look at a list. So let us look at what it costs.</p><p>Your plan of today costs ${fmt(paint(OLD).cost)} for eight weeks, mine 1,838. The difference is six cleanings: 48 hours of the line and ${6 * 90} in thinner and waste. The reason for the three runs of black at the beginning is simple. In the first two weeks the line is nearly full, and nothing is in stock. So we cannot paint ahead.</p><p>I suggest something between. Tell me which rhythm you would like, for example white and black in alternating weeks from week 4 on. I give it to the model as a rule, and it tells us the price. If it is 50, take your rhythm. If it is 400, we should talk again.</p>`, points: ['You did not say that the computer is right.', 'You named the difference in money, and in hours of the line.', 'You explained the part that looked strange.', 'You offered to put his wish into the model and to show its price.'] },
    { q: 'Write to the colleague whose model has $M = 999{,}999$ and has been running since yesterday. Explain in 60 to 120 words what is wrong and what he should do first. He is proud of his model.', min: 25, answer: R`<p>Your model is correct, and I think it can be finished in a minute. Look at the row $x_t \le 999{,}999\,y_t$. If the solver forgets that $y$ is whole, it can bring 100 pieces with $y = 0.0001$. So the fixed cost nearly disappears, and the bound is close to nothing. Then the solver can close no box, and it must look into all of them.</p><p>Two steps: First, replace the number in each row by the demand that is still to come. Then solve it once without "whole" and look at the value. The nearer it is to your best plan, the faster it will be. If that is not enough, I will show you a second way to write it, with a share for each month. It has more rows, but no M at all.</p>`, points: ['You said first what is good: the model is correct.', 'You explained the fraction of $y$ with a small number.', 'You named a clear first step: the smallest M for each row.', 'You gave him a way to measure: the value of the relaxation.'] },
    { q: 'The owner asks: "Is this the best choice of the 60 projects?" After one second you had a plan with 2,345 and a bound of 2,368. The simple list gives 2,339. Write the answer in 60 to 110 words. Do not use the words "solver", "gap" or "bound".', min: 25, answer: R`<p>It is very close to the best, and I can prove how close. This choice brings 2,345 million a year. With the same five budgets, nobody can reach more than 2,368. So at most 23 million, or 1%, are missing.</p><p>Is it worth to search longer? The computer could find a little more. But our estimates for the projects are not exact to 1%. If the numbers for the five largest projects are wrong by 10%, this moves much more. I would rather spend the next week on these five numbers and then calculate again. That takes a second.</p>`, points: ['The first sentence answers the question honestly.', 'You gave the promise: at most 23, or 1%.', 'You compared it with the quality of the input.', 'You said what you would do with the time.'] }],
  runs: [
    { task: 'Test all whole plans for robots and cabins. Fill in the test: is <code>(x, y)</code> allowed? Then compare the best plan with the rounded one.', start: R`from model import Model

m = Model("machines")
x, y = m.var("robots"), m.var("cabins")
m.add(7 * x + 5 * y <= 23, "money")
m.add(2 * x + 4 * y <= 13, "space")
m.max(11 * x + 8 * y)
m.solve()
print("with halves:", x.value, y.value, m.value)

def allowed(a, b):
    return

plans = [(11 * a + 8 * b, a, b) for a in range(10) for b in range(10) if allowed(a, b)]
print(len(plans), "whole plans, the best:", max(plans))
near = [(11 * a + 8 * b, a, b) for a in (1, 2) for b in (2, 3) if allowed(a, b)]
print("next to the corner:", near)`, check: R`
assert allowed(3, 0) and allowed(1, 2) and not allowed(2, 2) and not allowed(1, 3), "Both rules must be met: money and space."
assert max(plans) == (33, 3, 0) and near == [(27, 1, 2)]`, hint: '<code>7 * a + 5 * b &lt;= 23 and 2 * a + 4 * b &lt;= 13</code>', answer: R`from model import Model

m = Model("machines")
x, y = m.var("robots"), m.var("cabins")
m.add(7 * x + 5 * y <= 23, "money")
m.add(2 * x + 4 * y <= 13, "space")
m.max(11 * x + 8 * y)
m.solve()
print("with halves:", x.value, y.value, m.value)

def allowed(a, b):
    return 7 * a + 5 * b <= 23 and 2 * a + 4 * b <= 13

plans = [(11 * a + 8 * b, a, b) for a in range(10) for b in range(10) if allowed(a, b)]
print(len(plans), "whole plans, the best:", max(plans))
near = [(11 * a + 8 * b, a, b) for a in (1, 2) for b in (2, 3) if allowed(a, b)]
print("next to the corner:", near)`, done: 'Only 10 whole plans. For two machines this is the simplest method in the world, and a good one. For 60 decisions you would wait 37 years.', files: 1 },
    { task: 'Your own branch and bound, in 25 lines. <code>relaxed</code> fills the budget with the best projects per million and cuts the last one. Fill in two lines: when is a box closed, and what are the two new boxes? <code>heapq</code> always gives the box with the highest limit first (that is why the limits are stored with a minus).', start: R`import heapq

name = ["Saw", "Forklift", "Lamps", "Filter", "Shop page", "Robot"]
cost, value, budget = [30, 30, 15, 25, 30, 35], [45, 29, 25, 27, 25, 42], 100

def relaxed(fixed):
    """best mixture if some projects are fixed to 0 or 1: (limit, project that is cut or None, plan)"""
    left = budget - sum(cost[i] for i in fixed if fixed[i])
    if left < 0:
        return None
    limit, cut, plan = sum(value[i] for i in fixed if fixed[i]), None, [i for i in fixed if fixed[i]]
    for i in sorted((i for i in range(len(cost)) if i not in fixed), key=lambda i: -value[i] / cost[i]):
        part = min(1, left / cost[i])
        limit, left = limit + part * value[i], left - part * cost[i]
        if part == 1:
            plan.append(i)
        elif part > 1e-9:
            cut = i
    return limit, cut, plan

record, best, looked = 0, [], 0
boxes = [(-relaxed({})[0], 0, {})]
while boxes:
    minus, _, fixed = heapq.heappop(boxes)
    if                       :            # nothing in this box beats the record
        continue
    looked += 1
    limit, cut, plan = relaxed(fixed)
    if cut is None:                       # the easy answer is whole: a new record
        record, best = limit, plan
        continue
    for new in (                                      ):     # with the cut project, and without it
        r = relaxed(new)
        if r:
            heapq.heappush(boxes, (-r[0], len(boxes) + 1000 * looked, new))

print(round(record), sorted(name[i] for i in best), "after", looked, "of 64 cases")`, check: R`
assert round(record) == 126, f"You found {record}. A box is closed if -minus <= record."
assert sorted(best) == [0, 1, 2, 3]
assert looked <= 9, "You looked at too many boxes. Close a box if its limit is not better than the record."`, hint: '<code>-minus &lt;= record + 1e-9</code> and <code>{**fixed, cut: 1}, {**fixed, cut: 0}</code>. (<code>{**a, k: v}</code> is a copy of the dictionary with one more entry.)', answer: R`import heapq

name = ["Saw", "Forklift", "Lamps", "Filter", "Shop page", "Robot"]
cost, value, budget = [30, 30, 15, 25, 30, 35], [45, 29, 25, 27, 25, 42], 100

def relaxed(fixed):
    """best mixture if some projects are fixed to 0 or 1: (limit, project that is cut or None, plan)"""
    left = budget - sum(cost[i] for i in fixed if fixed[i])
    if left < 0:
        return None
    limit, cut, plan = sum(value[i] for i in fixed if fixed[i]), None, [i for i in fixed if fixed[i]]
    for i in sorted((i for i in range(len(cost)) if i not in fixed), key=lambda i: -value[i] / cost[i]):
        part = min(1, left / cost[i])
        limit, left = limit + part * value[i], left - part * cost[i]
        if part == 1:
            plan.append(i)
        elif part > 1e-9:
            cut = i
    return limit, cut, plan

record, best, looked = 0, [], 0
boxes = [(-relaxed({})[0], 0, {})]
while boxes:
    minus, _, fixed = heapq.heappop(boxes)
    if -minus <= record + 1e-9:           # nothing in this box beats the record
        continue
    looked += 1
    limit, cut, plan = relaxed(fixed)
    if cut is None:                       # the easy answer is whole: a new record
        record, best = limit, plan
        continue
    for new in ({**fixed, cut: 1}, {**fixed, cut: 0}):       # with the cut project, and without it
        r = relaxed(new)
        if r:
            heapq.heappush(boxes, (-r[0], len(boxes) + 1000 * looked, new))

print(round(record), sorted(name[i] for i in best), "after", looked, "of 64 cases")`, done: 'This is the heart of a solver that companies pay a lot of money for. Replace the three lists by 40 random projects (<code>random.randint(20, 60)</code>) and a budget of 700. A trillion plans, and your program will still answer in a moment.' },
    { files: 1, task: 'Add the wishes of the managers as rows: (1) forklift or filter, not both. (2) The shop page only with the robot. (3) If saw <b>and</b> robot are bought, then also the filter (for the dust).', start: R`from model import Model, total

cost  = {"saw": 30, "forklift": 30, "lamps": 15, "filter": 25, "page": 30, "robot": 35}
value = {"saw": 45, "forklift": 29, "lamps": 25, "filter": 27, "page": 25, "robot": 42}

def choose(wishes):
    m = Model("projects")
    y = m.vars("do", cost, high=1, whole=True)
    m.add(total(cost[p] * y[p] for p in cost) <= 100)
    if 1 in wishes: m.add(                              )
    if 2 in wishes: m.add(                              )
    if 3 in wishes: m.add(                              )
    m.max(total(value[p] * y[p] for p in cost))
    m.solve()
    return round(m.value), [p for p in cost if y[p].value > 0.5]

for w in ([], [1], [1, 2], [1, 2, 3]):
    print(w, choose(w))`, check: R`
from itertools import product
def truth(w):
    best = 0
    for v in product((0, 1), repeat=6):
        d = dict(zip(cost, v))
        if sum(cost[p] * d[p] for p in cost) > 100: continue
        if 1 in w and d["forklift"] and d["filter"]: continue
        if 2 in w and d["page"] and not d["robot"]: continue
        if 3 in w and d["saw"] and d["robot"] and not d["filter"]: continue
        best = max(best, sum(value[p] * d[p] for p in cost))
    return best
for w in ([1], [2], [3], [1, 2], [1, 3], [2, 3], [1, 2, 3]):
    assert choose(w)[0] == truth(w), f"With the wishes {w} the best value is {truth(w)}, and your model says {choose(w)[0]}."`, hint: '(1) a sum of two that is at most 1. (2) page ≤ robot. (3) saw + robot − 1 ≤ filter.', answer: R`from model import Model, total

cost  = {"saw": 30, "forklift": 30, "lamps": 15, "filter": 25, "page": 30, "robot": 35}
value = {"saw": 45, "forklift": 29, "lamps": 25, "filter": 27, "page": 25, "robot": 42}

def choose(wishes):
    m = Model("projects")
    y = m.vars("do", cost, high=1, whole=True)
    m.add(total(cost[p] * y[p] for p in cost) <= 100)
    if 1 in wishes: m.add(y["forklift"] + y["filter"] <= 1)
    if 2 in wishes: m.add(y["page"] <= y["robot"])
    if 3 in wishes: m.add(y["saw"] + y["robot"] - 1 <= y["filter"])
    m.max(total(value[p] * y[p] for p in cost))
    m.solve()
    return round(m.value), [p for p in cost if y[p].value > 0.5]

for w in ([], [1], [1, 2], [1, 2, 3]):
    print(w, choose(w))`, done: 'Each wish costs a little: 126, 122, 116, 114. The check compared your rows with a program that knows no rows at all: it tries all 64 plans and speaks normal "if" and "and". This is a very good habit. Test logical rows on a small example by brute force, before you put them into a model with 10,000 of them.' },
    { files: 1, task: 'The kidney exchange. Find all rings of two and three, then write the rule: each couple is in at most one chosen ring.', start: R`from itertools import permutations
from model import Model, total

gives = {1: [2, 7], 2: [1, 5, 9], 3: [], 4: [2], 5: [8], 6: [1, 4, 5], 7: [1, 2, 4], 8: [1, 4, 6], 9: [2, 4, 6]}

rings = [(a, b) for a, b in permutations(gives, 2) if a < b and b in gives[a] and a in gives[b]]
rings += [(a, b, c) for a, b, c in permutations(gives, 3)
          if a < b and a < c and b in gives[a] and c in gives[b] and a in gives[c]]
print(rings)

m = Model("kidneys")
z = m.vars("ring", rings, high=1, whole=True)
for person in gives:
    mine = [r for r in rings if person in r]
    if mine:
        m.add(                                  )
m.max(                                          )
m.solve()
print(m.value, [r for r in rings if z[r].value > 0.5])`, check: R`
assert m.value == 8, f"You help {m.value} people. Count the people in the rings, len(r), and use each couple at most once."
chosen = [p for r in rings if z[r].value > 0.5 for p in r]
assert len(chosen) == len(set(chosen)) == 8, "Somebody is in two rings."`, hint: '<code>total(z[r] for r in mine) &lt;= 1</code>, and the goal is <code>total(len(r) * z[r] for r in rings)</code>.', answer: R`from itertools import permutations
from model import Model, total

gives = {1: [2, 7], 2: [1, 5, 9], 3: [], 4: [2], 5: [8], 6: [1, 4, 5], 7: [1, 2, 4], 8: [1, 4, 6], 9: [2, 4, 6]}

rings = [(a, b) for a, b in permutations(gives, 2) if a < b and b in gives[a] and a in gives[b]]
rings += [(a, b, c) for a, b, c in permutations(gives, 3)
          if a < b and a < c and b in gives[a] and c in gives[b] and a in gives[c]]
print(rings)

m = Model("kidneys")
z = m.vars("ring", rings, high=1, whole=True)
for person in gives:
    mine = [r for r in rings if person in r]
    if mine:
        m.add(total(z[r] for r in mine) <= 1)
m.max(total(len(r) * z[r] for r in rings))
m.solve()
print(m.value, [r for r in rings if z[r].value > 0.5])`, done: 'Eight of nine. Couple 3 has a friend who fits nobody here. In a larger group there would be somebody. This is why it helps so much if hospitals join their lists: more couples mean many more rings.' },
    { files: 1, task: 'The two models of the order problem. The first one is ready. Write the row of the second one that connects share and order. Then compare the values <b>without</b> the rule "whole".', start: R`from model import Model, total

need, K, h = [40, 10, 60, 30, 5, 55], 60, 1
T = range(len(need))

def with_M(M):
    m = Model()
    y, x, S = m.vars("order", T, high=1, whole=True), m.vars("comes", T), m.vars("stock", T)
    for t in T:
        m.add((S[t - 1] if t else 0) + x[t] - need[t] == S[t])
        m.add(x[t] <= (M or sum(need[t:])) * y[t])         # M = 0: the demand that is still to come
    m.min(total(K * y[t] + h * S[t] for t in T))
    return m

def with_shares():
    m = Model()
    y = m.vars("order", T, high=1, whole=True)
    z = {(s, t): m.var(f"share {s} {t}") for t in T for s in range(t + 1)}
    for t in T:
        m.add(total(z[s, t] for s in range(t + 1)) == 1)
        for s in range(t + 1):
            m.add(                    )
    m.min(total(K * y[t] for t in T) + total(h * (t - s) * need[t] * z[s, t] for s, t in z))
    return m

for name, m in {"M = 1,000,000": with_M(1e6), "M = 200": with_M(200), "smallest M": with_M(0), "shares": with_shares()}.items():
    m.solve(relax=True)
    bound = m.value
    m.solve()
    print(f"{name:14} without whole {bound:7.2f}   best plan {m.value:6.1f}")`, check: R`
a = with_shares(); a.solve(relax=True)
assert abs(a.value - 230) < 1e-6, f"The relaxation should be 230, yours is {a.value}. Row: the share from month s is at most y of month s."
a.solve()
assert abs(a.value - 230) < 1e-6`, hint: '<code>z[s, t] &lt;= y[s]</code>', answer: R`from model import Model, total

need, K, h = [40, 10, 60, 30, 5, 55], 60, 1
T = range(len(need))

def with_M(M):
    m = Model()
    y, x, S = m.vars("order", T, high=1, whole=True), m.vars("comes", T), m.vars("stock", T)
    for t in T:
        m.add((S[t - 1] if t else 0) + x[t] - need[t] == S[t])
        m.add(x[t] <= (M or sum(need[t:])) * y[t])         # M = 0: the demand that is still to come
    m.min(total(K * y[t] + h * S[t] for t in T))
    return m

def with_shares():
    m = Model()
    y = m.vars("order", T, high=1, whole=True)
    z = {(s, t): m.var(f"share {s} {t}") for t in T for s in range(t + 1)}
    for t in T:
        m.add(total(z[s, t] for s in range(t + 1)) == 1)
        for s in range(t + 1):
            m.add(z[s, t] <= y[s])
    m.min(total(K * y[t] for t in T) + total(h * (t - s) * need[t] * z[s, t] for s, t in z))
    return m

for name, m in {"M = 1,000,000": with_M(1e6), "M = 200": with_M(200), "smallest M": with_M(0), "shares": with_shares()}.items():
    m.solve(relax=True)
    bound = m.value
    m.solve()
    print(f"{name:14} without whole {bound:7.2f}   best plan {m.value:6.1f}")`, done: 'Four models, one best plan, four bounds: 0.01, 60, 124.75 and 230. All of them are correct. If somebody asks you what the work of a modeler is, show him this table.' },
    { task: 'A machine for cuts. Take some rows with the weights <code>u</code>, add them, and round everything down. Fill in the two lines of <code>cut</code>. The loop then tries many weights and adds the cut that hits the present corner hardest.', start: R`import numpy as np
from itertools import product
from scipy.optimize import linprog

rows, limits = [[7, 5], [2, 4]], [23, 13]

def cut(u):
    """rows weighted with u and added, then rounded down. All variables are whole and not negative"""
    left  =
    right =
    return left, right

for step in range(8):
    r = linprog([-11, -8], rows, limits, bounds=(0, None))
    print(f"corner {r.x.round(2)}, at most {-r.fun:.2f}")
    if np.allclose(r.x, r.x.round()):
        break
    options = [cut(np.array(u) / 10) for u in product(range(10), repeat=len(rows))]
    left, right = max(options, key=lambda o: o[0] @ r.x - o[1])
    print(f"   new row: {left[0]:.0f}x + {left[1]:.0f}y <= {right:.0f}")
    rows.append(list(left)), limits.append(right)`, check: R`
l, q = cut(np.array([0, .5] + [0] * (len(rows) - 2)))
assert list(l) == [1, 2] and q == 6, "Half of the second row is x + 2y <= 6.5, rounded down 6."
assert abs(-r.fun - 33) < 1e-6 and np.allclose(r.x, [3, 0])`, hint: '<code>np.floor(u @ np.array(rows) + 1e-9)</code>, and the same with <code>limits</code>. (The small number protects you from 5.9999999.)', answer: R`import numpy as np
from itertools import product
from scipy.optimize import linprog

rows, limits = [[7, 5], [2, 4]], [23, 13]

def cut(u):
    """rows weighted with u and added, then rounded down. All variables are whole and not negative"""
    left  = np.floor(u @ np.array(rows) + 1e-9)
    right = np.floor(u @ np.array(limits) + 1e-9)
    return left, right

for step in range(8):
    r = linprog([-11, -8], rows, limits, bounds=(0, None))
    print(f"corner {r.x.round(2)}, at most {-r.fun:.2f}")
    if np.allclose(r.x, r.x.round()):
        break
    options = [cut(np.array(u) / 10) for u in product(range(10), repeat=len(rows))]
    left, right = max(options, key=lambda o: o[0] @ r.x - o[1])
    print(f"   new row: {left[0]:.0f}x + {left[1]:.0f}y <= {right:.0f}")
    rows.append(list(left)), limits.append(right)`, done: 'The machine needs four cuts where you needed two, because it always takes the hardest hit and not the cleverest one. But it needs no eyes. That is what makes it useful for 10,000 variables. (Why may you round the left side down too? Because $x$ and $y$ are not negative, so the left side only becomes smaller.)' },
    { files: 1, task: 'The paint shop. Write the smallest correct <code>M</code> and the row for the hours of a week.', start: R`from model import Model, total

need = {"white": [30, 35, 28, 40, 32, 45, 38, 42], "black": [18, 22, 25, 16, 28, 24, 30, 26],
        "red":   [12, 0, 20, 10, 15, 18, 12, 22],  "green": [6, 10, 0, 14, 8, 0, 16, 12]}
hold = {"white": 1, "black": 1, "red": 1.5, "green": 2}
hours, clean, setup, T = 110, 8, 90, range(8)

def shop(hours=110):
    m = Model("paint")
    keys = [(c, t) for c in need for t in T]
    x, S, y = m.vars("paint", keys), m.vars("stock", keys), m.vars("run", keys, high=1, whole=True)
    for c, t in keys:
        m.add((S[c, t - 1] if t else 0) + x[c, t] - need[c][t] == S[c, t])
        M =
        m.add(x[c, t] <= M * y[c, t])
    for t in T:
        m.add(                                                    , f"hours {t + 1}")
    m.min(total(setup * y[k] + hold[k[0]] * S[k] for k in keys))
    m.solve(relax=True)
    easy = m.value
    m.solve()
    return easy, m, y

easy, m, y = shop()
print(f"without whole {easy:.0f}, best plan {m.value:.0f}")
for c in need:
    print(f"{c:6}", "".join(" ●" if y[c, t].value > 0.5 else " ·" for t in T))
print("with 120 hours:", round(shop(120)[1].value))`, check: R`
assert abs(m.value - 1838) < .01, f"The best plan costs 1,838, yours {m.value}. In each week: painting plus 8 hours for each run, at most the hours."
assert abs(easy - 986) < 1, f"The relaxation is {easy:.0f} and should be 986. Take the smaller one of (hours - clean) and the demand that is still to come."`, hint: '<code>M = min(hours - clean, sum(need[c][t:]))</code> and <code>total(x[c, t] + clean * y[c, t] for c in need) &lt;= hours</code>.', answer: R`from model import Model, total

need = {"white": [30, 35, 28, 40, 32, 45, 38, 42], "black": [18, 22, 25, 16, 28, 24, 30, 26],
        "red":   [12, 0, 20, 10, 15, 18, 12, 22],  "green": [6, 10, 0, 14, 8, 0, 16, 12]}
hold = {"white": 1, "black": 1, "red": 1.5, "green": 2}
hours, clean, setup, T = 110, 8, 90, range(8)

def shop(hours=110):
    m = Model("paint")
    keys = [(c, t) for c in need for t in T]
    x, S, y = m.vars("paint", keys), m.vars("stock", keys), m.vars("run", keys, high=1, whole=True)
    for c, t in keys:
        m.add((S[c, t - 1] if t else 0) + x[c, t] - need[c][t] == S[c, t])
        M = min(hours - clean, sum(need[c][t:]))
        m.add(x[c, t] <= M * y[c, t])
    for t in T:
        m.add(total(x[c, t] + clean * y[c, t] for c in need) <= hours, f"hours {t + 1}")
    m.min(total(setup * y[k] + hold[k[0]] * S[k] for k in keys))
    m.solve(relax=True)
    easy = m.value
    m.solve()
    return easy, m, y

easy, m, y = shop()
print(f"without whole {easy:.0f}, best plan {m.value:.0f}")
for c in need:
    print(f"{c:6}", "".join(" ●" if y[c, t].value > 0.5 else " ·" for t in T))
print("with 120 hours:", round(shop(120)[1].value))`, done: '10 more hours in each of eight weeks save only 6. So the line is not too small. What costs money is the cleaning. Try <code>setup = 45</code>: with a faster cleaning, the plan paints smaller lots and the store becomes empty. This is the idea of SMED from S14, now with a number.' },
    { files: 1, wait: 45, task: 'Sixty projects, five budgets. First write the simple list: sort by value per budget and take what fits. Then let the solver work for a short time and print what it knows.', start: R`import numpy as np
from model import Model, total

r = np.random.default_rng(1)
n, k = 60, 5
use = r.integers(10, 100, (k, n))                             # what project j needs of budget i
value = use.mean(0).round() + r.integers(0, 30, n)
budget = (use.sum(1) * 0.5).astype(int)

def greedy():
    left, sum_ = budget.copy(), 0
    price = (use / budget[:, None]).sum(0)                    # how much of all budgets together
    for j in np.argsort(-value / price):
        if                            :                       # it fits into all five budgets
            left, sum_ = left - use[:, j], sum_ + value[j]
    return sum_

print("simple list:", greedy())
for seconds in (1, 3, 8):
    m = Model("projects")
    y = m.vars("do", range(n), high=1, whole=True)
    for i in range(k):
        m.add(total(int(use[i, j]) * y[j] for j in y) <= int(budget[i]))
    m.max(total(float(value[j]) * y[j] for j in y))
    m.solve(seconds=seconds)
    gap =
    print(f"{seconds} s: plan {m.value:.0f}, nobody can beat {m.bound:.0f}, gap {gap:.2%}, {m.nodes} cases, {m.status}")
    if m.status == "optimal":
        break`, check: R`
assert greedy() == 2339, "Test all five budgets: (use[:, j] <= left).all()"
assert abs(gap - (m.bound - m.value) / m.value) < 1e-9, "gap = (bound - plan) / plan"
assert m.value > 2339`, hint: '<code>(use[:, j] &lt;= left).all()</code> and <code>(m.bound - m.value) / m.value</code>.', answer: R`import numpy as np
from model import Model, total

r = np.random.default_rng(1)
n, k = 60, 5
use = r.integers(10, 100, (k, n))                             # what project j needs of budget i
value = use.mean(0).round() + r.integers(0, 30, n)
budget = (use.sum(1) * 0.5).astype(int)

def greedy():
    left, sum_ = budget.copy(), 0
    price = (use / budget[:, None]).sum(0)                    # how much of all budgets together
    for j in np.argsort(-value / price):
        if (use[:, j] <= left).all():                         # it fits into all five budgets
            left, sum_ = left - use[:, j], sum_ + value[j]
    return sum_

print("simple list:", greedy())
for seconds in (1, 3, 8):
    m = Model("projects")
    y = m.vars("do", range(n), high=1, whole=True)
    for i in range(k):
        m.add(total(int(use[i, j]) * y[j] for j in y) <= int(budget[i]))
    m.max(total(float(value[j]) * y[j] for j in y))
    m.solve(seconds=seconds)
    gap = (m.bound - m.value) / m.value
    print(f"{seconds} s: plan {m.value:.0f}, nobody can beat {m.bound:.0f}, gap {gap:.2%}, {m.nodes} cases, {m.status}")
    if m.status == "optimal":
        break`, done: 'Even the simple list is only 0.6% below the best plan. Such lists are often good. What they cannot give you is the second number, the one that tells you when to stop.' }],
  drills: [
    /* Part 1: 0-3 */
    { s: 'The best whole plan', make: r => { for (;;) { const a = r.int(3, 12), b = r.int(3, 12), R1 = [r.int(2, 8), r.int(2, 8), r.int(14, 34)], R2 = [r.int(2, 8), r.int(2, 8), r.int(14, 34)], ok = (x, y) => R1[0] * x + R1[1] * y <= R1[2] && R2[0] * x + R2[1] * y <= R2[2]; let bst = [-1]; for (let x = 0; x < 20; x++) for (let y = 0; y < 20; y++) if (ok(x, y) && a * x + b * y > bst[0]) bst = [a * x + b * y, x, y]; const d = R1[0] * R2[1] - R1[1] * R2[0], X = (R1[2] * R2[1] - R1[1] * R2[2]) / d, Y = (R1[0] * R2[2] - R1[2] * R2[0]) / d; if (!d || !(X > .5 && Y > .5) || bst[1] + bst[2] > 7) continue; return { q: `Maximize $${a}x + ${b}y$ with $${R1[0]}x + ${R1[1]}y \\le ${R1[2]}$ and $${R2[0]}x + ${R2[1]}y \\le ${R2[2]}$, $x$ and $y$ whole and not negative. What is the best value?`, num: bst[0], tol: .01, hint: 'Go through x = 0, 1, 2, ... For each x, take the largest y that both rules allow.', steps: [Array.from({ length: 20 }, (_, x) => { let y = -1; while (ok(x, y + 1)) y++; return y < 0 ? '' : `x = ${x}: y = ${y}, value ${a * x + b * y}`; }).filter(Boolean).join('; '), `Best: (${bst[1]}, ${bst[2]}) with ${bst[0]}`] }; } } },
    { s: 'Trying all of them', make: r => { const a = r.int(20, 40), k = r.int(4, 14), s = r.int(1, 9), k2 = r.int(0, 1); return { q: `Testing all plans for ${a} projects takes ${s} seconds. How many ${k2 ? 'seconds' : 'minutes'} does it take for ${a + k}?`, num: s * 2 ** k / (k2 ? 1 : 60), tol: Math.max(.05, s * 2 ** k / (k2 ? 1 : 60) * .005), hint: 'Each project doubles the time.', steps: [`$${s} \\cdot 2^{${k}} = ${fmt(s * 2 ** k).replace(/,/g, '{,}')}$ seconds`, k2 ? '' : `= ${fmt(s * 2 ** k / 60, 1)} minutes`].filter(Boolean) }; } },
    { s: 'How bad was the rounding?', make: r => { const w = r.int(2, 9), n = r.int(3, 12), f = r.int(1, w - 1), B = w * n + f, v = r.int(5, 40); return { q: `One machine costs ${w}, and you have ${B}. Each machine saves ${v} a day. How much does the relaxation promise more than the best whole plan gives?`, num: f / w * v, tol: .02, hint: 'The relaxation buys a part of a machine with the rest of the money.', steps: [`Whole: ${n} machines, ${n * v}`, `Relaxation: $${B} / ${w} = ${fmt(B / w, 2)}$ machines, ${fmt(B / w * v, 2)}`, `Difference ${fmt(f / w * v, 2)}`] }; } },
    { s: 'A simple list', make: r => { let P, B; for (;;) { P = Array.from({ length: 5 }, () => [0, r.int(2, 9) * 5, r.int(10, 60)]); B = r.int(12, 20) * 5; if (new Set(P.map(p => p[2] / p[1])).size === 5 && sum(P.map(p => p[1])) > B) break; } const o = P.map((_, i) => i).sort((a, b) => P[b][2] / P[b][1] - P[a][2] / P[a][1]); let c = B, v = 0; const T = []; o.forEach(i => { if (P[i][1] <= c) { c -= P[i][1]; v += P[i][2]; T.push(i + 1); } }); return { q: `Five projects (cost, value): ${P.map(p => `(${p[1]}, ${p[2]})`).join(', ')}. You have ${B}. Sort them by value per cost and take each one that still fits. Which value do you reach?`, num: v, tol: .01, hint: 'If one does not fit, go on with the next.', steps: [`Order: ${o.map(i => i + 1).join(', ')}`, `Taken: ${T.join(', ')}, together ${v}. Left: ${c}`] }; } },
    /* Part 2: 4-8 */
    ...[0, 1].map(k => ({ s: k ? 'The limit after a question' : 'The first limit', make: r => { let P, B, a, z, fx; for (;;) { P = Array.from({ length: 5 }, () => [0, r.int(2, 9) * 5, r.int(10, 60)]); B = r.int(12, 20) * 5; if (new Set(P.map(p => p[2] / p[1])).size < 5) continue; a = mix({}, P, B); if (a.half < 0) continue; fx = r.int(0, 1); z = mix({ [a.half]: fx }, P, B); if (z) break; } const u = k ? z : a; return { q: `Five projects (cost, value): ${P.map(p => `(${p[1]}, ${p[2]})`).join(', ')}. You have ${B}. ${k ? `The relaxation cuts project ${a.half + 1}. What is the limit of the box ${fx ? `<b>with</b>` : `<b>without</b>`} this project?` : 'What is the limit of the relaxation, if parts of projects are allowed?'}`, num: u.v, tol: .05, hint: k ? (fx ? 'Pay for this project first. Then fill the rest with the best ones per cost.' : 'Forget this project and fill the budget again.') : 'Fill the budget with the best projects per cost. The last one only partly.', steps: [`Parts: ${u.x.map((t, i) => `${i + 1}: ${fmt(t, t % 1 ? 2 : 0)}`).join(', ')}`, `Limit ${fmt(u.v, 2)}`] }; } })),
    { s: 'Which boxes stay open?', make: r => { const rec = r.int(80, 120), L = Array.from({ length: 6 }, () => rec + r.int(-12, 14) + r.int(0, 9) / 10), n = L.filter(x => Math.floor(x) > rec).length; return { q: `All values are whole numbers. Your record is ${rec} (you want as much as possible). The open boxes have the limits ${L.map(x => fmt(x, 1)).join(', ')}. How many of them must you still look at?`, num: n, tol: .01, hint: 'A limit of 100.7 means: at most 100, because the values are whole.', steps: [`Rounded down: ${L.map(x => Math.floor(x)).join(', ')}`, `Larger than ${rec}: ${n}`] }; } },
    { s: 'The gap', make: r => { const k = r.int(0, 1), p = r.int(200, 900), d = r.int(2, 60), b = k ? p + d : p - d; return { q: `You want ${k ? 'as much as possible' : 'as little cost as possible'}. The best plan so far has the value ${p}, the bound is ${b}. How large is the gap, in % of the plan?`, num: 100 * d / p, tol: .05, hint: 'Distance divided by the value of the plan.', steps: [`$\\frac{${d}}{${p}} = ${fmt(100 * d / p, 2)}\\%$`] }; } },
    { s: 'The bound of the whole tree', make: r => { const rec = r.int(50, 80), L = Array.from({ length: r.int(3, 5) }, () => rec + r.int(-6, 15) + r.int(1, 9) / 10), m = Math.max(rec, ...L); return { q: `You search the largest value. The record is ${rec}. The open boxes have the limits ${L.map(x => fmt(x, 1)).join(', ')}. What is the best promise that you can give now: "nobody can get more than ..."?`, num: m, tol: .01, hint: 'A better plan must lie in one of the open boxes.', steps: [`The highest limit of the open boxes: ${fmt(Math.max(...L), 1)}`, m === rec ? 'None is above the record, so the record is the best' : `So nobody can get more than ${fmt(m, 1)}`] }; } },
    /* Part 3: 9-14 */
    { s: 'With a fixed cost', make: r => { const K = [r.int(2, 9) * 100, r.int(2, 9) * 100], c = [r.int(5, 20), r.int(5, 20)], u = [r.int(3, 9) * 10, r.int(3, 9) * 10], D = Math.min(...u) - r.int(0, 2) * 10 + (r.int(0, 1) ? 10 : 0), A = [0, 1].map(i => D <= u[i] ? K[i] + c[i] * D : Infinity), lo = c[0] <= c[1] ? 0 : 1, x = Math.min(u[lo], D), both = K[0] + K[1] + c[lo] * x + c[1 - lo] * Math.max(0, Math.min(u[1 - lo], D - x)), v = Math.min(...A, both); return { q: `Machine 1 costs ${K[0]} if it is used, plus ${c[0]} a piece, at most ${u[0]} pieces. Machine 2: ${K[1]}, ${c[1]} a piece, at most ${u[1]} pieces. You need ${D} pieces. What is the lowest cost?`, num: v, tol: .01, hint: 'Three cases: only 1, only 2, both.', steps: [0, 1].map(i => A[i] < Infinity ? `Only ${i + 1}: $${K[i]} + ${c[i]} \\cdot ${D} = ${A[i]}$` : `Only ${i + 1}: not enough pieces`).concat(`Both: ${fmt(both)}`, `Lowest: ${fmt(v)}`) }; } },
    { s: 'The number in the switch', make: r => { const n = r.int(3, 7), k = r.int(1, n - 2), k2 = r.int(k + 1, n); return { q: `"At most ${k} of the ${n} projects. But if we hire the new engineer ($e = 1$), at most ${k2}." You write $y_1 + \\dots + y_${n} \\le ${k} + a\\,e$. What is $a$?`, num: k2 - k, tol: .01, hint: 'Put in e = 1.', steps: [`$${k} + a = ${k2}$, so $a = ${k2 - k}$`] }; } },
    { s: 'How many plans keep the wishes?', make: r => { const W = [['at most two of the four', v => sum(v) <= 2], ['1 only with 2', v => v[0] <= v[1]], ['3 or 4, not both', v => v[2] + v[3] <= 1], ['at least one of 1 and 3', v => v[0] + v[2] >= 1], ['if 2 and 3, then also 4', v => v[1] + v[2] - 1 <= v[3]], ['2 and 4 together or not at all', v => v[1] === v[3]]], p = r.pick([[0, 1], [0, 2], [1, 3], [2, 5], [3, 4], [1, 5], [0, 5], [2, 3], [1, 4], [0, 4]]), A = Array.from({ length: 16 }, (_, m) => [8, 4, 2, 1].map(b => m & b ? 1 : 0)).filter(v => p.every(i => W[i][1](v))); return { q: `Four projects, yes or no: 16 plans. Two wishes: "${W[p[0]][0]}" and "${W[p[1]][0]}". How many plans are left?`, num: A.length, tol: .01, hint: 'Write down the 16 plans from 0000 to 1111, and cross out.', steps: [A.map(v => v.join('')).join(', '), `${A.length} plans`] }; } },
    { s: 'Check the plan', make: r => { const y = Array.from({ length: 5 }, () => r.int(0, 1)), R = [['y_1 + y_2 + y_3 + y_4 + y_5 \\le 3', sum(y) <= 3], ['y_1 \\le y_4', y[0] <= y[3]], ['y_2 + y_3 \\ge 1', y[1] + y[2] >= 1], ['y_3 + y_5 \\le 1', y[2] + y[4] <= 1], ['y_1 + y_2 - 1 \\le y_5', y[0] + y[1] - 1 <= y[4]]], n = R.filter(x => !x[1]).length; return { q: `The plan is $y = (${y.join(', ')})$. How many of these rows are broken? ${R.map(x => `$${x[0]}$`).join(', ')}`, num: n, tol: .01, hint: 'Put in the numbers, row by row.', steps: [R.map((x, i) => `Row ${i + 1}: ${x[1] ? 'met' : 'broken'}`).join(', ')] }; } },
    { s: 'Rings without a common person', make: r => { let S; for (;;) { S = Array.from({ length: 5 }, () => { const k = r.int(2, 3), a = new Set(); while (a.size < k) a.add(r.int(1, 8)); return [...a].sort(); }); if (new Set(S.map(String)).size === 5) break; } let v = 0, B = []; for (let m = 0; m < 32; m++) { const T = S.filter((_, i) => m >> i & 1), A = T.flat(); if (new Set(A).size === A.length && A.length > v) { v = A.length; B = T; } } return { q: `Eight couples and five possible rings: ${S.map(a => `(${a.join(', ')})`).join(', ')}. No couple may be in two rings. How many couples can you help at most?`, num: v, tol: .01, hint: 'Begin with pairs of rings that have no number in common.', steps: [`For example ${B.map(a => `(${a.join(', ')})`).join(' and ')}: ${v} couples`] }; } },
    { s: 'Who goes first?', make: r => { const a = r.int(2, 9), b = r.int(2, 9), M = r.int(30, 60), s1 = r.int(0, 9), y = r.int(0, 1); return { q: `$s_1 + ${a} \\le s_2 + ${M}(1 - y)$ and $s_2 + ${b} \\le s_1 + ${M}y$. Job 1 starts at ${s1 + b}, and $y = ${y}$. What is the ${y ? 'earliest' : 'latest'} possible start of job 2?`, num: y ? s1 + b + a : s1, tol: .01, hint: y ? 'With y = 1 the first row is the real rule.' : 'With y = 0 the second row is the real rule.', steps: [y ? `$s_2 \\ge ${s1 + b} + ${a} = ${s1 + b + a}$` : `$s_2 + ${b} \\le ${s1 + b}$, so $s_2 \\le ${s1}$`] }; } },
    /* Part 4: 15-19 */
    { s: 'A part of an order', make: r => { const x = r.int(2, 30) * 10, M = r.pick([500, 1000, 5000, 10000, 100000]), K = r.int(2, 9) * 100; return { q: `$x \\le ${M}\\,y$ and an order costs ${K}. The relaxation brings ${x} pieces. How much does it pay for the order?`, num: K * x / M, tol: Math.max(.001, K * x / M * .01), hint: 'It takes y as small as possible.', steps: [`$y = ${x} / ${M} = ${plain(x / M, 5)}$`, `$${K} \\cdot y = ${plain(K * x / M, 3)}$`] }; } },
    { s: 'How much goes through the closed door?', make: r => { const e = r.int(7, 10), t = r.pick([5, 6]); return { q: `A solver takes $y$ as 0 if it is below $10^{-${t}}$. Your model has $x \\le 10^{${e}} y$. How many pieces can come although $y$ counts as 0?`, num: 10 ** (e - t), tol: .5, hint: 'Put the largest y into the row that still counts as 0.', steps: [`$10^{${e}} \\cdot 10^{-${t}} = ${fmt(10 ** (e - t)).replace(/,/g, '{,}')}$`] }; } },
    { s: 'The smallest M', make: r => { const d = Array.from({ length: 6 }, () => r.int(1, 9) * 10), t = r.int(1, 5), cap = r.int(6, 20) * 10, k = r.int(0, 1), rest = sum(d.slice(t)), v = k ? Math.min(cap, rest) : rest; return { q: `Demand for six months: ${d.join(', ')}. ${k ? `The machine makes at most ${cap} a month. ` : ''}What is the smallest $M$ in $x_${t + 1} \\le M y_${t + 1}$ that forbids no useful plan?`, num: v, tol: .01, hint: 'Nobody makes more in this month than is still needed' + (k ? ', and nobody can make more than the machine allows.' : '.'), steps: [`Still needed from month ${t + 1} on: ${rest}`, k ? `Smaller one of ${rest} and ${cap}: ${v}` : ''].filter(Boolean) }; } },
    { s: 'The bound with one M', make: r => { const d = Array.from({ length: 4 }, () => r.int(1, 9) * 10), D = sum(d), f = r.pick([1, 2, 5, 10]), K = r.int(3, 12) * 10; return { q: `Demand ${d.join(', ')}, an order costs ${K}, storage costs something. In all rows $M = ${D * f}$. The relaxation orders each month exactly what is needed. What does it cost?`, num: K * D / (D * f), tol: .02, hint: 'In each month it pays the part x/M of an order. Add them up.', steps: [`$${K} \\cdot \\frac{${d.join(' + ')}}{${D * f}} = ${fmt(K / f, 2)}$`] }; } },
    { s: 'How large is the long model?', make: r => { const T = r.int(5, 26), P = r.int(2, 12), k = r.int(0, 1); return { q: `Model with shares $z_{st}$, $s \\le t$, for ${P} products and ${T} weeks. How many ${k ? 'rows $z_{st} \\le y_s$ and $\\sum_s z_{st} = 1$ together' : 'shares'} does it have?`, num: P * (T * (T + 1) / 2 + (k ? T : 0)), tol: .01, hint: 'For week t there are t possible weeks s.', steps: [`Shares of one product: $\\frac{${T} \\cdot ${T + 1}}{2} = ${T * (T + 1) / 2}$`, k ? `Plus ${T} sums, times ${P}: ${fmt(P * (T * (T + 1) / 2 + T))}` : `Times ${P}: ${fmt(P * T * (T + 1) / 2)}`] }; } },
    /* Part 5: 20-23 */
    { s: 'Divide and round down', make: r => { const g = r.int(2, 6), a = [r.int(1, 4), r.int(1, 4), r.int(1, 4)], q = r.int(5, 20), b = g * q + r.int(1, g - 1); return { q: `For whole numbers: $${a.map((x, i) => `${x * g}${'xyz'[i]}`).join(' + ')} \\le ${b}$. Divide by ${g}. What is the best right side of the new row $${a.map((x, i) => `${x === 1 ? '' : x}${'xyz'[i]}`).join(' + ')} \\le \\;?$`, num: q, tol: .01, hint: 'The left side is a whole number.', steps: [`$${b} / ${g} = ${fmt(b / g, 2)}$, rounded down: ${q}`] }; } },
    { s: 'Add two rows first', make: r => { for (;;) { const s = r.int(3, 9), a = r.int(1, s - 1), b = r.int(1, s - 1), A = [a, b, r.int(5, 40)], B = [s - a, s - b, r.int(5, 40)], c = A[2] + B[2]; if (c % s === 0 || a === b) continue; return { q: `$${a === 1 ? '' : a}x + ${b === 1 ? '' : b}y \\le ${A[2]}$ and $${B[0] === 1 ? '' : B[0]}x + ${B[1] === 1 ? '' : B[1]}y \\le ${B[2]}$, whole numbers. Add both rows, divide and round down. What is the largest possible $x + y$ according to this cut?`, num: Math.floor(c / s), tol: .01, hint: 'After adding, x and y have the same number in front.', steps: [`$${s}x + ${s}y \\le ${c}$`, `$x + y \\le ${fmt(c / s, 2)}$, so ${Math.floor(c / s)}`] }; } } },
    { s: 'They do not fit together', make: r => { const w = Array.from({ length: 5 }, () => r.int(3, 9) * 5).sort((a, b) => a - b), B = r.int(10, 24) * 5; let c = B, n = 0; for (const x of w) if (x <= c) { c -= x; n++; } else break; return { q: `Five projects cost ${w.slice().sort((a, b) => (a * 7) % 11 - (b * 7) % 11).join(', ')}. You have ${B}. What is the smallest correct right side in $y_1 + y_2 + y_3 + y_4 + y_5 \\le \\;?$`, num: n, tol: .01, hint: 'How many can you buy at most? Take the cheapest ones.', steps: [`Cheapest first: ${w.join(', ')}`, `${n} of them cost ${B - c}${n < 5 ? `, the next one does not fit` : ''}`] }; } },
    { s: 'Does the cut hit?', make: r => { const a = r.int(1, 4), b = r.int(1, 4), x = r.int(1, 9) + r.int(1, 9) / 10, y = r.int(1, 9) + r.int(1, 9) / 10, v = a * x + b * y, q = Math.floor(v); return { q: `The corner of the relaxation is $(${plain(x, 1)},\\ ${plain(y, 1)})$. A new row says $${a === 1 ? '' : a}x + ${b === 1 ? '' : b}y \\le ${q}$. By how much does the corner break it?`, num: v - q, tol: .01, hint: 'Put the corner into the left side.', steps: [`Left side: ${fmt(v, 1)}`, `Minus ${q}: ${fmt(v - q, 1)}`] }; } },
    /* Part 6: 24-27 */
    { s: 'What does a row of dots cost?', make: r => { const d = Array.from({ length: 6 }, () => r.int(1, 9) * 5), h = r.int(1, 4) / 2, K = r.int(5, 12) * 10, y = [1, ...Array.from({ length: 5 }, () => r.int(0, 1))]; let last = 0, st = 0; const W = []; d.forEach((q, t) => { if (y[t]) last = t; st += (t - last) * q * h; if (t > last) W.push(`${q} · ${t - last}`); }); const n = sum(y); return { q: `Demand in six weeks: ${d.join(', ')} hours. The color runs in week ${y.map((v, t) => v ? t + 1 : 0).filter(Boolean).join(', ')}. A cleaning costs ${K}, an hour in stock ${fmt(h, 1)} a week. Hours are no problem. What does the plan cost?`, num: n * K + st, tol: .1, hint: 'Each demand is painted in the last run before it.', steps: [`${n} cleanings: ${n * K}`, W.length ? `Stock (hours · weeks): ${W.join(' + ')}, times ${fmt(h, 1)} = ${fmt(st, 1)}` : 'No stock', `Together ${fmt(n * K + st, 1)}`] }; } },
    { s: 'Two runs or one?', make: r => { const q = r.int(5, 60), h = r.int(1, 5) / 2, w = r.int(1, 3), K = r.int(6, 12) * 10; return { q: `A run paints ${q} hours. If you put it together with the run ${w} week${w > 1 ? 's' : ''} earlier, you save a cleaning for ${K}. An hour in stock costs ${fmt(h, 1)} a week. How much do you save? (Negative: you lose.)`, num: K - q * h * w, tol: .05, hint: 'All hours of this run wait longer.', steps: [`$${K} - ${q} \\cdot ${plain(h, 1)} \\cdot ${w} = ${fmt(K - q * h * w, 1)}$`] }; } },
    { s: 'How many cleanings are possible?', make: r => { const W = r.int(4, 10), H = r.int(8, 15) * 10, c = r.int(4, 10), n = r.int(W, 4 * W), D = W * H - n * c - r.int(0, c - 1); return { q: `${W} weeks with ${H} hours each. The work needs ${fmt(D)} hours, a cleaning ${c}. How many cleanings are possible at most?`, num: n, tol: .01, hint: 'What is left after the work?', steps: [`$${W} \\cdot ${H} - ${D} = ${W * H - D}$ hours`, `$${W * H - D} / ${c} = ${fmt((W * H - D) / c, 2)}$, rounded down ${n}`] }; } },
    { s: 'Is the week full?', make: r => { const H = r.int(10, 16) * 10, n = r.int(2, 6), c = r.int(4, 10), q = Array.from({ length: n }, () => r.int(8, 40)), v = H - n * c - sum(q); return { q: `A week has ${H} hours. ${n} colors run, each needs a cleaning of ${c} hours, and the painting takes ${q.join(', ')} hours. How many hours are left? (Negative: missing.)`, num: v, tol: .01, hint: 'Cleaning and painting use the same hours.', steps: [`$${H} - ${n} \\cdot ${c} - ${sum(q)} = ${v}$`] }; } },
    /* Part 7: 28-31 */
    { s: 'Wait or stop?', make: r => { const c = r.int(20, 90) * 1000, g = r.int(2, 40) / 10, t = r.int(1, 8), w = r.int(1, 9) * 100; return { q: `A plan costs ${fmt(c)}, the gap is ${fmt(g, 1)}% of it. If you wait ${t} hours, the solver may close the gap, but each hour of waiting costs ${w}. How much can you win at most by waiting? (Negative: you surely lose.)`, num: c * g / 100 - t * w, tol: 1, hint: 'In the best case, the plan becomes cheaper by the whole gap.', steps: [`Gap: ${fmt(c * g / 100)}`, `Waiting: ${fmt(t * w)}`, `Difference ${fmt(c * g / 100 - t * w)}`] }; } },
    { s: 'The twins', make: r => { const k = r.int(2, 7), p = r.int(1, 9); let v = p; for (let i = 2; i <= k; i++) v *= i; return { q: `${k} trucks are exactly the same, and in each plan all of them carry something different. There are ${p} really different plans. How many does the solver see?`, num: v, tol: .5, hint: 'In how many orders can the trucks stand?', steps: [`$${k}! = ${fmt(v / p).replace(/,/g, '{,}')}$`, p > 1 ? `Times ${p}: ${fmt(v)}` : ''].filter(Boolean) }; } },
    { s: 'How many trucks at least?', make: r => { const B = r.int(8, 14) * 10, n = r.int(4, 14), w = Math.floor(B / 2) + r.int(1, 12), k = r.int(0, 1); return { q: `${n} boxes of ${w} kg, and a truck carries ${B} kg. ${k ? 'How many trucks do you really need?' : 'Which number of trucks does the relaxation give, rounded up?'}`, num: k ? n : Math.ceil(n * w / B - 1e-9), tol: .01, hint: k ? 'Do two boxes fit together?' : 'All kilograms divided by the capacity.', steps: [k ? `$2 \\cdot ${w} = ${2 * w} > ${B}$, so one box per truck: ${n}` : `$${n} \\cdot ${w} / ${B} = ${fmt(n * w / B, 2)}$, rounded up ${Math.ceil(n * w / B - 1e-9)}`] }; } },
    { s: 'How does the time grow?', make: r => { const a = r.int(2, 9), f = r.int(2, 5), k = r.int(2, 5); return { q: `With 10 orders the solver needed ${a} seconds, with 20 orders ${a * f}, with 30 orders ${a * f * f}. If this goes on, how many seconds does it need for ${30 + 10 * k}?`, num: a * f ** (2 + k), tol: .5, hint: 'Does it add or does it multiply?', steps: [`Each step of 10 orders multiplies by ${f}`, `$${a * f * f} \\cdot ${f}^{${k}} = ${fmt(a * f ** (2 + k)).replace(/,/g, '{,}')}$`] }; } }],
  quiz: [
    { q: 'The relaxation of a problem with profit says 412.7, and all profits are whole numbers. What do you know?', opts: [['No plan earns more than 412', 'And perhaps the best plan is much lower.'], ['The best plan earns 412', 'This is only a limit.'], ['The best plan earns 413', 'More than the relaxation is impossible.']] },
    { q: 'Why is rounding the corner no safe method?', opts: [['The rounded point can break the rules, or be far worse than the best plan', 'With the robots, both happened.'], ['Because computers round wrongly', 'The method is the problem, not the machine.'], ['Because the corner is always wrong', 'The corner is correct for the easier problem.']] },
    { q: 'How many plans are there for 12 yes-or-no decisions?', num: 4096, tol: .5, hint: 'Double 12 times.', why: '$2^{12} = 4{,}096$' },
    { q: 'When may a box in the tree be closed?', opts: [['If its limit is not better than the best plan found', 'Or if it is empty, or solved with whole numbers.'], ['If its answer has halves', 'Then you must divide it.'], ['If it was looked at for a long time', 'Then you have no proof.']] },
    { q: 'Best plan 250, bound 240, and you want low cost. How large is the gap in % of the plan?', num: 4, tol: .05, hint: '10 of 250', why: '10 / 250 = 4%' },
    { q: '"The second warehouse only if the first one is open." $y_1$ first, $y_2$ second.', opts: [['$y_2 \\le y_1$', 'If $y_1 = 0$, then $y_2$ must be 0.'], ['$y_1 \\le y_2$', 'This is the opposite.'], ['$y_1 + y_2 \\le 1$', 'Then never both.']] },
    { q: 'What is wrong with $M = 1{,}000{,}000$ if 200 is enough?', opts: [['The bound becomes nearly 0, and with rounding, goods can come without paying the fixed cost', 'Slow, and sometimes wrong.'], ['The best plan changes', 'On paper it does not.'], ['The solver has no room for such a number', 'It has. But it cannot see small fractions behind it.']] },
    { q: 'Demand for the last three weeks: 20, 35, 15. What is the smallest $M$ for the first of these three weeks?', num: 70, tol: .01, hint: 'What is still needed?', why: '20 + 35 + 15' },
    { q: 'Two correct models. A has the relaxation 60, B has 230, and the best plan costs 230. What is true?', opts: [['B is tighter, and its relaxation already gives the best plan', 'It needs no tree at all.'], ['B gives better plans than A', 'Both have the same whole plans.'], ['A is better, because 60 is cheaper', 'It is a promise that nobody can keep.']] },
    { q: 'For whole numbers, $4x + 8y \\le 30$. After dividing by 4: $x + 2y \\le$ ?', num: 7, tol: .01, hint: '30/4', why: '7.5, rounded down' },
    { q: 'What does a cut take away?', opts: [['The present corner of the relaxation, but no whole plan', 'So the bound becomes better and nothing is lost.'], ['Bad whole plans', 'No whole plan is ever removed.'], ['Rows of the model', 'It adds one.']] },
    { q: 'The best plan did not change for an hour. The gap falls slowly from 1.2% to 1.1%. The forecast behind the plan is 10% wrong on average. What do you do?', opts: [['Use the plan', 'More proof does not make the forecast better.'], ['Wait until the gap is 0', 'You may wait for years.'], ['Throw it away, it is not proved', 'It is proved to be within 1.1%.']] },
    { q: 'Four trucks are the same. What does the row "truck 2 only if truck 1 is used" do?', opts: [['It removes copies of the same plan', 'The solver has less to throw away.'], ['It makes the plan more expensive', 'The names of the trucks cost nothing.'], ['It makes sure that truck 1 is full', 'It says nothing about how full it is.']] }],
  handoff: ['s16', 'You can now open and close things with a 0 and a 1. The next question is what to open. Goods must come from the factory to the customer, and on the way they stop: in a central warehouse, in a region, in a shop. S16 asks what each stop is good for, and what happens to the goods that come back.'],
  figs: {
    grid(b) { figure(b, 'Whole machines', 'Only the dots are real plans. Click on one.'); let s = [1.5, 2.5]; const ok = (x, y) => 7 * x + 5 * y <= 23 && 2 * x + 4 * y <= 13, say = el('<p class="say" role="status"></p>'), draw = plot(b, 330, w => { const f = frame(w, 330, [-.3, 4.2, [0, 1, 2, 3, 4], 'robots'], [-.3, 4.2, [0, 1, 2, 3, 4], 'cabins'], 34), v = 11 * s[0] + 8 * s[1], a = Math.min(4, v / 11), c = Math.min(4, v / 8), P = []; const y0 = v / 8, y4 = (v - 44) / 8; P.push(y0 <= 4 ? [0, y0] : [(v - 32) / 11, 4], y4 >= 0 ? [4, y4] : [v / 11, 0]); return `<path d="M${f.X(0)} ${f.Y(0)}L${f.X(0)} ${f.Y(3.25)}L${f.X(1.5)} ${f.Y(2.5)}L${f.X(23 / 7)} ${f.Y(0)}Z" fill="var(--teal)" opacity=".26"/>` + f.grid + `<path data-k="l" d="M${f.X(P[0][0])} ${f.Y(P[0][1])}L${f.X(P[1][0])} ${f.Y(P[1][1])}" stroke="var(--hot)" stroke-width="2" stroke-dasharray="6 5"/>` + Array.from({ length: 25 }, (_, i) => [i % 5, i / 5 | 0]).map(([x, y]) => `<circle cx="${f.X(x)}" cy="${f.Y(y)}" r="${ok(x, y) ? 8 : 5}" fill="var(--${ok(x, y) ? 'teal' : 'line'})" ${ok(x, y) ? '' : 'stroke="var(--soft)"'}/><circle data-p="${x},${y}" tabindex="0" role="button" aria-label="${x} robots, ${y} cabins" cx="${f.X(x)}" cy="${f.Y(y)}" r="20" fill="transparent" style="cursor:pointer"/>`).join('') + `<path d="M${f.X(1.5) - 7} ${f.Y(2.5)}h14M${f.X(1.5)} ${f.Y(2.5) - 7}v14" stroke="var(--ink)" stroke-width="2.500"/><circle data-k="s" cx="${f.X(s[0])}" cy="${f.Y(s[1])}" r="13" fill="none" stroke="var(--hot)" stroke-width="3" style="pointer-events:none"/>`; }, 'Ten allowed points in a region with four corners. The best corner is at 1.5 and 2.5'), go = () => { draw(); const [x, y] = s, n = [1, 2].includes(x) && [2, 3].includes(y); say.innerHTML = x % 1 ? 'The cross is the best corner: 1.5 robots and 2.5 cabins, 36.5 hours. The dashed line joins all points with the same value.' : ok(x, y) ? `${x} robot${x === 1 ? '' : 's'} and ${y} cabin${y === 1 ? '' : 's'} save <b>${11 * x + 8 * y}</b> hours. ${x === 3 && y === 0 ? '<b>Nothing whole is better.</b>' : n ? 'This is the only rounded point that is allowed.' : ''}` : `<b class="warn">Not allowed:</b> ${7 * x + 5 * y > 23 ? `${7 * x + 5 * y} of 23 money. ` : ''}${2 * x + 4 * y > 13 ? `${2 * x + 4 * y} of 13 space.` : ''}`; }; b.append(say); const pick = e => { const p = e.target.closest('[data-p]'); if (p) { s = p.dataset.p.split(',').map(Number); go(); } }; b.addEventListener('click', pick); b.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.closest('[data-p]')) pick(e); }); go(); },
    tree(b) { figure(b, 'Divide the plans', 'Each box shows what it can bring at most. Click on an open box to divide it by the project that is cut.'); let N, rec, clicks; const host = el('<div style="overflow-x:auto;padding:2px"></div>'), say = el('<p class="say" role="status"></p>'), start = () => { N = [{ id: 0, fix: {}, up: -1, d: 0, m: mix({}) }]; rec = 0; clicks = 0; }, state = n => !n.m ? 'empty' : n.m.half < 0 ? (n.m.v >= rec - 1e-9 ? 'best' : 'whole') : n.m.v <= rec + 1e-9 ? 'closed' : 'open',
      split = n => { clicks++; n.cut = n.m.half; [1, 0].forEach(v => { const fix = { ...n.fix, [n.cut]: v }, m = mix(fix); N.push({ id: N.length, fix, up: n.id, d: n.d + 1, m, how: (v ? 'with ' : 'without ') + PROJ[n.cut][0].toLowerCase() }); if (m && m.half < 0 && m.v > rec) rec = m.v; }); go(); },
      row = n => { const kids = N.filter(k => k.up === n.id), s = kids.length ? 'done' : state(n), c = { open: 'teal', closed: 'soft', empty: 'soft', whole: 'navy', best: 'hot', done: 'line' }[s]; return `<div style="margin-left:${n.d ? 14 : 0}px;${n.d ? 'border-left:2px solid var(--line);padding-left:10px;' : ''}"><button type="button" data-n="${n.id}" ${s === 'open' ? '' : 'disabled'} style="display:inline-flex;gap:8px;align-items:center;margin:4px 0;padding:6px 12px;border-radius:9px;border:2px solid var(--${c});background:${s === 'open' ? 'var(--bg)' : 'transparent'};color:var(--ink);font-size:15px;cursor:${s === 'open' ? 'pointer' : 'default'};white-space:nowrap;opacity:${s === 'closed' || s === 'empty' ? .6 : 1}">${n.how ? `<span>${n.how}</span>` : '<span>all plans</span>'}<b>${n.m ? (n.m.half < 0 ? '= ' : '≤ ') + fmt(n.m.v, 1) : 'too expensive'}</b>${s === 'closed' ? '<span>closed</span>' : s === 'best' ? '<span>record</span>' : s === 'whole' ? '<span>whole</span>' : ''}</button>${kids.map(row).join('')}</div>`; },
      go = () => { host.innerHTML = row(N[0]); const O = N.filter(n => !N.some(k => k.up === n.id) && state(n) === 'open'), top = Math.max(rec, ...O.map(n => n.m.v)); say.innerHTML = O.length ? `${clicks} click${clicks === 1 ? '' : 's'}. ${rec ? `Best plan so far: <b>${fmt(rec)}</b>. ` : 'No real plan yet. '}Nobody can get more than <b>${fmt(top, 1)}</b>.` : `<b>Finished after ${clicks} clicks: ${fmt(rec)} is the best, and you have proved it.</b> ${clicks > 7 ? 'It can be done with fewer. Always open the box with the highest limit.' : ''}`; }; host.addEventListener('click', e => { const x = e.target.closest('[data-n]'); if (x && !x.disabled) split(N[+x.dataset.n]); }); b.append(host, say); const again = el('<button type="button">Start again</button>'); again.onclick = () => { start(); go(); }; controls(b, again); start(); go(); },
    ring(b) { figure(b, 'Nine couples', 'Choose rings. Two rings may not share a couple.'); const on = new Set(), say = el('<p class="say" role="status"></p>'), host = el('<div style="display:flex;flex-wrap:wrap;gap:8px"></div>'), draw = plot(b, 330, w => { const cx = w / 2, cy = 165, r = Math.min(w / 2 - 30, 135), P = i => { const a = (i - 1) / 9 * 2 * Math.PI - Math.PI / 2; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; }, arrow = (i, j, hot) => { const [a, c] = P(i), [d, e] = P(j), L = Math.hypot(d - a, e - c), ux = (d - a) / L, uy = (e - c) / L, k = 4, X1 = a + ux * 18 - uy * k, Y1 = c + uy * 18 + ux * k, X2 = d - ux * 20 - uy * k, Y2 = e - uy * 20 + ux * k; return `<path d="M${X1} ${Y1}L${X2} ${Y2}M${X2 - ux * 8 - uy * 5} ${Y2 - uy * 8 + ux * 5}L${X2} ${Y2}L${X2 - ux * 8 + uy * 5} ${Y2 - uy * 8 - ux * 5}" fill="none" stroke="var(--${hot ? 'hot' : 'soft'})" stroke-width="${hot ? 3 : 1.4}" opacity="${hot ? 1 : .55}"/>`; }, H = new Set([...on].flatMap(k => RING[k].map((x, i, A) => x + '>' + A[(i + 1) % A.length]))), help = new Set([...on].flatMap(k => RING[k])); return Object.entries(GIVE).flatMap(([i, L]) => L.map(j => [+i, j])).sort((x, y) => H.has(x.join('>')) - H.has(y.join('>'))).map(([i, j]) => arrow(i, j, H.has(i + '>' + j))).join('') + Array.from({ length: 9 }, (_, k) => { const [x, y] = P(k + 1); return `<circle cx="${x}" cy="${y}" r="16" fill="var(--${help.has(k + 1) ? 'hot' : 'bg'})" stroke="var(--${help.has(k + 1) ? 'hot' : 'navy'})" stroke-width="2"/><text x="${x}" y="${y + 5}" text-anchor="middle" font-size="15" font-weight="700" style="fill:var(--${help.has(k + 1) ? 'bg' : 'ink'})">${k + 1}</text>`; }).join(''); }, 'Nine numbered couples in a circle with arrows between them'), go = () => { draw(); const A = [...on].flatMap(k => RING[k]), used = new Set(A); host.innerHTML = RING.map((g, k) => { const no = !on.has(k) && g.some(x => used.has(x)); return `<button type="button" data-r="${k}" aria-pressed="${on.has(k)}" ${no ? 'disabled' : ''} style="border:2px solid var(--${on.has(k) ? 'hot' : 'line'});${on.has(k) ? 'background:var(--hot);color:var(--bg)' : no ? 'opacity:.4' : ''}">${g.join(' → ')} →</button>`; }).join(''); say.innerHTML = `<b>${A.length}</b> people get a kidney. ${A.length === 8 ? '<b>More is not possible.</b> Nobody fits to couple 3.' : RING.every((g, k) => on.has(k) || g.some(x => used.has(x))) ? 'No other ring fits. Take one away and try again.' : ''}`; }; host.addEventListener('click', e => { const x = e.target.closest('[data-r]'); if (!x || x.disabled) return; const k = +x.dataset.r; on.has(k) ? on.delete(k) : on.add(k); go(); }); b.append(host, say); go(); },
    bigm(b) { figure(b, 'What the relaxation pays', 'Six months. The bar shows which part of an order is paid if y may be a fraction.'); let k = 0; const L = [200, 300, 500, 1000, 5000, 100000, 1000000], host = el('<div></div>'), say = el('<p class="say" role="status"></p>'), go = () => { const M = L[k]; host.innerHTML = NEED.map((d, t) => `<div style="display:grid;grid-template-columns:118px 1fr 62px;gap:10px;align-items:center;margin:8px 0;font-size:15px"><span>Month ${t + 1}: ${d}</span><span style="height:18px;border-radius:9px;background:var(--line);overflow:hidden"><u style="display:block;height:100%;width:${d / M * 100}%;background:var(--teal)"></u></span><b>${d / M < .0005 ? '0.00…' : fmt(d / M, 3)}</b></div>`).join(''); const v = 60 * 200 / M; say.innerHTML = `Bound: <b>${v < .1 ? fmt(v, 3) : fmt(v, v < 10 ? 1 : 0)}</b>. The best real plan costs 230. ${k === 0 ? 'One whole order for the year, cut into six parts.' : k > 4 ? 'The orders are nearly free.' : ''}`; }; b.append(host, say); controls(b, range('M', { min: 0, max: L.length - 1, value: 0, show: v => fmt(L[v]) }, v => { k = v; go(); })); go(); },
    cuts(b) { figure(b, 'Two cuts', 'The region of the relaxation, before and after each cut.'); let k = '0'; const S = { 0: { P: [[0, 0], [0, 3.25], [1.5, 2.5], [23 / 7, 0]], c: [1.5, 2.5], t: 'The best corner has halves: at most 36.5.' }, 1: { P: [[0, 0], [0, 3], [16 / 9, 19 / 9], [23 / 7, 0]], c: [16 / 9, 19 / 9], t: 'x + 2y ≤ 6. The old corner is gone. New limit: 36.4. That is a small step.' }, 2: { P: [[0, 0], [0, 3], [3, 0]], c: [3, 0], t: 'x + y ≤ 3. <b>All corners are whole.</b> The best one is 3 robots with 33.' } }, ok = (x, y) => 7 * x + 5 * y <= 23 && 2 * x + 4 * y <= 13, say = el('<p class="say" role="status"></p>'), draw = plot(b, 310, w => { const f = frame(w, 310, [-.3, 4.2, [0, 1, 2, 3, 4], 'robots'], [-.3, 4.2, [0, 1, 2, 3, 4], 'cabins'], 34), s = S[k]; return `<path d="M${S[0].P.map(p => f.X(p[0]) + ' ' + f.Y(p[1])).join('L')}Z" fill="var(--hot)" opacity=".26"/><path d="M${s.P.map(p => f.X(p[0]) + ' ' + f.Y(p[1])).join('L')}Z" fill="var(--bg)"/><path d="M${s.P.map(p => f.X(p[0]) + ' ' + f.Y(p[1])).join('L')}Z" fill="var(--teal)" fill-opacity=".2" stroke="var(--teal)" stroke-width="2"/>` + f.grid + Array.from({ length: 25 }, (_, i) => [i % 5, i / 5 | 0]).filter(([x, y]) => ok(x, y)).map(([x, y]) => `<circle cx="${f.X(x)}" cy="${f.Y(y)}" r="7" fill="var(--teal)"/>`).join('') + (k > 0 ? `<path d="M${f.X(0)} ${f.Y(3)}L${f.X(4)} ${f.Y(1)}" stroke="var(--navy)" stroke-width="2"/>` : '') + (k > 1 ? `<path d="M${f.X(0)} ${f.Y(3)}L${f.X(3)} ${f.Y(0)}" stroke="var(--navy)" stroke-width="3"/>` : '') + `<circle cx="${f.X(s.c[0])}" cy="${f.Y(s.c[1])}" r="12" fill="none" stroke="var(--hot)" stroke-width="3"/>`; }, 'The region becomes smaller with each cut, but all ten dots stay inside', true), go = () => { draw(); say.innerHTML = S[k].t; }; b.append(say); controls(b, seg('Cuts', [['0', 'No cut'], ['1', 'First cut'], ['2', 'Second cut']], '0', v => { k = v; go(); })); go(); },
    board(b) { figure(b, 'The paint shop', 'Click on a field: this color runs in this week, or not. The small number is the work that is needed.'); let y = OLD.map(r => [...r].map(Number)), low = Infinity; const host = el('<div style="overflow-x:auto"></div>'), say = el('<p class="say" role="status"></p>'), TONE = ['var(--foam)', 'var(--navy)', 'var(--hot)', 'var(--teal)'], go = () => { const o = paint(y.map(r => r.join(''))), missing = new Set(o.lost.map(l => l.p + '-' + l.t)); if (!o.lost.length) low = Math.min(low, o.cost); host.innerHTML = `<div style="display:grid;grid-template-columns:44px repeat(8,minmax(27px,1fr));gap:4px;min-width:290px;font-size:14px;align-items:center"><span></span>${Array.from({ length: 8 }, (_, t) => `<span style="text-align:center;color:var(--soft)">W${t + 1}</span>`).join('')}${COLOR.map((c, p) => `<span>${c}</span>` + DEM[p].map((q, t) => `<button type="button" data-c="${p},${t}" aria-pressed="${!!y[p][t]}" aria-label="${c}, week ${t + 1}" style="height:42px;padding:0;border-radius:8px;cursor:pointer;border:2px solid ${missing.has(p + '-' + t) ? 'var(--hot)' : y[p][t] ? TONE[p] : 'var(--line)'};background:${y[p][t] ? TONE[p] : 'transparent'};color:${y[p][t] ? (p ? 'var(--bg)' : '#06303f') : 'var(--soft)'};font-size:14px;font-weight:600">${q || ''}</button>`).join('')).join('')}<span style="color:var(--soft)">free</span>${o.free.map(h => `<span style="text-align:center;color:var(--${h < -1e-9 ? 'hot' : 'soft'})">${fmt(h)}</span>`).join('')}</div>`; say.innerHTML = o.lost.length ? `<b class="warn">${fmt(o.miss)} hours of work are missing</b> (red frame). ${o.runs} cleanings.` : `${o.runs} cleanings ${fmt(o.runs * SETUP)} + store ${fmt(o.stock)} = <b>${fmt(o.cost)}</b>. ${o.cost < 1838.5 ? '<b>This is the best plan of all. Nothing is cheaper.</b>' : o.cost < 1900 ? 'Very good. The best plan costs a little less.' : low < 2366 ? `Your best so far: ${fmt(low)}.` : 'This is the plan of today.'}`; }; host.addEventListener('click', e => { const x = e.target.closest('[data-c]'); if (!x) return; const [p, t] = x.dataset.c.split(',').map(Number); y[p][t] ^= 1; go(); host.querySelector(`[data-c="${p},${t}"]`).focus(); }); b.append(host, say); const bt = (n, P) => { const x = el(`<button type="button">${n}</button>`); x.onclick = () => { y = P.map(r => [...r].map(Number)); go(); }; return x; }; controls(b, bt('Plan of today', OLD), bt('Best plan', BEST), bt('Empty', ['00000000', '00000000', '00000000', '00000000'])); go(); },
    gap(b) { figure(b, 'Plan and proof', 'The lower line is the best plan so far, the upper one what nobody can beat.'); let n = 60, k = 4; const say = el('<p class="say" role="status"></p>'), sl = el('<div style="flex:1 1 260px;max-width:420px"></div>'), draw = plot(b, 290, w => { const G = GAP[n], T = n === 60 ? 5 : 8, lo = n === 60 ? 2335 : 3828, hi = n === 60 ? 2375 : 3850, f = frame(w, 290, [0, T, Array.from({ length: T + 1 }, (_, i) => i).filter(i => w > 420 || i % 2 === 0 || T < 6), 'seconds'], [lo, hi, n === 60 ? [2340, 2350, 2360, 2370] : [3830, 3835, 3840, 3845], 'value'], 48), step = j => G.map((g, i) => (i ? `H${f.X(g[0])}V${f.Y(g[j])}` : `M${f.X(g[0])} ${f.Y(g[j])}`)).join(''), g = G[k]; return f.grid + `<path d="${step(2)}" fill="none" stroke="var(--navy)" stroke-width="3"/><path d="${step(1)}" fill="none" stroke="var(--teal)" stroke-width="3"/><path data-k="v" d="M${f.X(g[0])} ${f.Y(g[1])}V${f.Y(g[2])}" stroke="var(--hot)" stroke-width="3"/>`; }, 'Two stairs that meet at the end. The upper one falls, the lower one rises'), go = () => { draw(); const [t, p, q, c] = GAP[n][k]; say.innerHTML = p === q ? `After ${fmt(t)} seconds and ${fmt(c)} cases: <b>${fmt(p)}</b>, proved.` : `After ${fmt(t, t % 1 ? 2 : 0)} s: plan <b>${fmt(p)}</b>, limit ${fmt(q)}, gap ${pc((q - p) / p, 2)}, ${fmt(c)} cases.`; }, slider = () => { sl.innerHTML = ''; sl.append(range('Time', { min: 0, max: GAP[n].length - 1, value: k, show: v => fmt(GAP[n][v][0], GAP[n][v][0] % 1 ? 2 : 0) + ' s' }, v => { k = v; go(); })); }; b.append(legend([['Best plan so far', 'var(--teal)'], ['Limit', 'var(--navy)']]), say); controls(b, seg('Projects', [['60', '60 projects'], ['100', '100 projects']], '60', v => { n = +v; k = 0; slider(); go(); }), sl); slider(); go(); } } }; }
