/* K4: trees and boosting. The same 24,000 real flights as K3 (data/k3-flights.js, source `nyc`), with the helper trees.py (data/k4-trees.js). Costs, the twelve flights, the machine and the growing product are invented. */
{ const R = String.raw, { sum } = Stat, IMP = 'import numpy as np\nimport pandas as pd\n', root = Math.sqrt,
  plain = (x, d = 0) => fmt(x, d).replace(/,/g, '').replace('−', '-'), pc = (x, d = 0) => fmt(x * 100, d) + '%',
  tab = (h, rows) => `<div class="scroll"><table>${h.some(Boolean) ? `<thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead>` : ''}<tbody>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,
  code = s => `<pre class="ex"><code>${s}</code></pre>`,
  sig = z => 1 / (1 + Math.exp(-z)), lodds = p => Math.log(p / (1 - p)), gini = p => 2 * p * (1 - p),
  /* twelve invented flights: hour, late yesterday in %, late */
  TWELVE = [[6, 5, 0], [8, 30, 0], [9, 10, 0], [10, 45, 1], [11, 15, 0], [13, 20, 0], [14, 5, 0], [16, 35, 1], [17, 10, 0], [18, 40, 1], [19, 5, 0], [20, 25, 1]],
  mixOf = (L, j, c) => { const a = L.filter(r => r[j] <= c), b = L.filter(r => r[j] > c), g = s => s.length ? gini(sum(s.map(r => r[2])) / s.length) : 0; return { a, b, ga: g(a), gb: g(b), g: (a.length * g(a) + b.length * g(b)) / L.length }; },
  /* real flights: hour, late yesterday, late */
  READ = (() => { let o; return () => o ??= (() => { const L = Store.files['departures.csv'].split('\n').slice(1).filter(Boolean).map(l => l.split(',')).map(r => [+r[0], +r[2], +r[11], +r[13]]), d = dice(5), learn = L.filter(r => r[0] <= 273).map(r => r.slice(1)), test = L.filter(r => r[0] > 273).map(r => r.slice(1)), few = []; for (const i of Array.from({ length: 900 }, () => d.int(0, learn.length - 1))) few.push(learn[i]); return { few, test }; })(); })(),
  /* a small tree: questions "column j at most c?" that make the groups as pure as possible */
  grow = (L, depth, least = 1, cols = [0, 1], y = 2) => { const n = L.length, s = sum(L.map(r => r[y])), m = s / n, node = { n, s, p: m }; if (!depth || n < 2 * least || L.every(r => r[y] === L[0][y])) return node; let best = null; for (const j of cols) { const o = [...L].sort((a, b) => a[j] - b[j]); let t = 0; for (let i = 0; i < n - 1; i++) { t += o[i][y]; if (o[i][j] === o[i + 1][j] || i + 1 < least || n - i - 1 < least) continue; const g = t * t / (i + 1) + (s - t) * (s - t) / (n - i - 1); if (!best || g > best.g + 1e-9) best = { g, j, c: (o[i][j] + o[i + 1][j]) / 2 }; } } if (!best || best.g <= s * s / n + 1e-9) return node; const { j, c } = best; return Object.assign(node, { j, c, a: grow(L.filter(r => r[j] <= c), depth - 1, least, cols, y), b: grow(L.filter(r => r[j] > c), depth - 1, least, cols, y) }); },
  walk = (t, x) => { while (t.a) t = x[t.j] <= t.c ? t.a : t.b; return t.p; }, leaves = t => t.a ? leaves(t.a) + leaves(t.b) : 1,
  /* sixty invented days: degrees, ice cream sold */
  TRUE = x => 20 + 60 / (1 + Math.exp(-(x - 20) / 2.2)), ICE = (() => { const g = dice(11), bell = () => sum(Array.from({ length: 12 }, () => g.int(0, 1000) / 1000)) - 6; return Array.from({ length: 60 }, (_, i) => { const x = 5 + i * .5 + g.int(0, 40) / 100; return [x, TRUE(x) + 9 * bell()]; }); })(),
  grid = Array.from({ length: 121 }, (_, i) => 5 + i / 4), far = f => root(sum(grid.map((x, i) => (f[i] - TRUE(x)) ** 2)) / grid.length),
  /* dollars per flight, month by month: learned from all months before. Simple model, boosting, forest, mean of the first two */
  RACE = [['Apr', 60.98, 59.28, 55.88, 58.49], ['May', 45.58, 45.88, 51.05, 46.24], ['Jun', 49.56, 55.71, 50.35, 50.77], ['Jul', 52.06, 51.04, 53.32, 50.72], ['Aug', 44.45, 44.89, 47.53, 44.77], ['Sep', 35.48, 32.19, 35.45, 34.33], ['Oct', 38.33, 36.33, 36.56, 36.40], ['Nov', 39.07, 39.82, 41, 40.05], ['Dec', 49.87, 53.13, 50.93, 50.08]],
  /* one column moved for 3,000 flights, mean chance of the boosted trees */
  MOVE = { hour: ['planned hour', [[5, .084], [6, .084], [7, .084], [8, .097], [9, .107], [10, .127], [11, .138], [12, .171], [13, .18], [14, .203], [15, .249], [16, .286], [17, .299], [18, .298], [19, .297], [20, .298], [21, .298], [22, .298]], [0, 6, 12, 18, 24]], before: ['late flights yesterday, %', [[0, .06], [4, .127], [8, .13], [12, .18], [16, .212], [20, .216], [24, .215], [28, .219], [32, .232], [36, .239], [40, .239], [44, .243], [48, .287], [52, .289], [56, .299], [60, .304]], [0, 20, 40, 60]], sight: ['how far you can see, km', [[1, .393], [2, .337], [3, .326], [4, .29], [5, .269], [6, .267], [7, .267], [8, .268], [9, .268], [10, .268], [11, .265], [12, .265], [13, .256], [14, .244], [15, .244], [16, .184]], [0, 4, 8, 12, 16]], dew: ['dew point, °C', [[-20, .139], [-17, .148], [-14, .148], [-11, .146], [-8, .156], [-5, .154], [-2, .178], [1, .17], [4, .161], [7, .161], [10, .181], [13, .196], [16, .224], [19, .272], [22, .317], [25, .316]], [-20, -10, 0, 10, 20]] },
  LATER = [.074, .083, .093, .105, .117, .131, .145, .162, .179, .197, .217, .239, .261, .285, .31, .336, .363, .391], SIMPLE = h => { const i = Math.min(16, Math.floor(h - 5)); return LATER[i] + (LATER[i + 1] - LATER[i]) * (h - 5 - i); }, /* the same curve for the logistic model of K3 */
  /* three real flights and what each group of columns adds to the log-odds (TreeSHAP of LightGBM) */
  BASE = -1.72, WHO = [['14 December, 20:00, JFK, snow and wind', [['Rain, snow, sight', 1.78], ['Warm or wet air', .94], ['Wind', .69], ['Hour', .68], ['Airline, airport, distance', .19], ['Yesterday', -.26], ['Saturday', -.3]], 'It was late.'], ['17 November, 16:00, Newark, thick fog', [['Rain, snow, sight', 1.64], ['Hour', 1.01], ['Airline, airport, distance', .52], ['Warm or wet air', .27], ['Sunday', -.09], ['Wind', -.13], ['Yesterday', -.42]], 'It was late.'], ['30 November, 13:00, Newark, clear sky', [['Hour', .01], ['Warm or wet air', .01], ['Wind', -.12], ['Rain, snow, sight', -.14], ['Saturday', -.19], ['Airline, airport, distance', -.43], ['Yesterday', -1.16]], 'It was on time.']],
  /* a small game for the fair share: chance of being late in %, if only these facts are known */
  GAME = { '': 19, E: 29, R: 40, Y: 28, ER: 62, EY: 39, RY: 50, ERY: 75 };
Lessons.k4 = { code: 'K4', title: 'Trees and boosting', cpim: null,
  lead: 'One tree of questions is a poor forecaster. Five hundred of them are the most used tool for tables in the world. You will build all of it yourself: the best question, the forest, and the trees that learn from mistakes. Then you let them compete with the ten lines of K3, on the same flights. The result will surprise you, and a small mistake in the test would have hidden it.',
  strands: ['data', 'math', 'sc'],
  days: [
    ['Twenty questions', ['doctor', 'mix', 'cuts', 'drill1'], 65, 'You will turn twelve flights into a tree by hand, and find the best question with one short formula.'],
    ['How deep?', ['deep', 'shaky', 'drill2'], 55, 'You will watch a tree learn 18,000 flights by heart, and see why a small change of the data changes everything.'],
    ['Many poor judges', ['mean', 'bag', 'forest', 'drill3'], 70, 'You will prove how much the mean of many trees can win, and what limits it.'],
    ['Learn from the mistakes', ['left', 'compass', 'brake', 'fast', 'drill4'], 75, 'You will build gradient boosting in twelve lines, and stop it at the right time.'],
    ['The competition', ['rules', 'race', 'trap', 'both', 'drill5'], 65, 'You will let three models compete month by month, and find out who wins, and who only seemed to win.'],
    ['Open the box', ['shuffle', 'move', 'fair', 'why', 'drill6'], 70, 'You will ask a model of 184 trees three questions: what counts, how, and why this flight?'],
    ['What a tree cannot do', ['good', 'grown', 'choose', 'report', 'drill7'], 60, 'You will know when to take trees, when never, and how to tell others.']],
  sections: [
    { id: 'doctor', lens: 'sc', title: 'Ask like a doctor', html: R`
<p>In K3 the model multiplied each fact by a weight and added everything up. Does anybody really think like this? A doctor does not multiply your temperature by 0.7 and add your age. She asks: "Do you have a fever? No? Does it hurt when you move?" Each answer decides what she asks next, and after three or four questions she knows enough.</p>
<p>The planner of the courier company works in the same way. She never learned about odds, but for years she has used this rule:</p>
${tab(['Her questions', ''], [['Was yesterday a bad day at this airport?', 'No: do nothing.'], ['Yes. Does the flight leave after nine?', 'No: do nothing. Yes: <b>plan B.</b>']])}
<p>This is a [[decision tree::A model that asks one question after the other. Each answer leads to the next question, and at the end stands a forecast]]. The questions are its branches, and the ends are called [[leaves::The ends of a decision tree. All cases in one leaf get the same forecast]]. All flights in one leaf get the same forecast, which is the share of late flights that came there in the past.</p>
<p>It looks more primitive than our formula. But notice what her rule can do and our model of K3 could not. "After nine" counts <b>only if</b> yesterday was bad. The logistic model gives each hour the same weight, whatever else is true. If one column changes what another one means, this is called an [[interaction::The effect of one column depends on the value of another]]. In a formula, somebody must think of it and write it down. A tree gets interactions as a present, because the second question is only asked after the first one was answered.</p>
<p>So a tree is another way of thinking, and not only another formula. Two questions follow. Who chose the planner's questions, and could a program find better ones? And if a program may ask as many questions as it likes, will it know when to stop?</p>
<div data-ask="0"></div>` },
    { id: 'mix', lens: 'math', title: 'How mixed is a group?', html: R`
<p>Begin with the first one. To find the best question, we must say what a good question is. Take twelve flights (invented, so that you can count):</p>
${tab(['Hour', ...TWELVE.map(r => r[0])], [['Late yesterday, %', ...TWELVE.map(r => r[1])], ['Late?', ...TWELVE.map(r => r[2] ? '<b>yes</b>' : 'no')]])}
<p>A question divides them into two groups. It is a good question if afterwards you know more. When do you know more? If each group is as <b>pure</b> as possible: nearly all late, or nearly all on time. So we need a number for "mixed".</p>
<p>Here is a simple way to get one. Put your hand into a group and take two flights, one after the other, with putting back. What is the chance that they are <b>different</b>, one late and one not? If the share of late flights is $p$, it is $p(1-p) + (1-p)p$:</p>
$$G = 2p(1-p)$$
<p>This number is called the [[Gini impurity::The chance that two random members of a group are different. It is 0 for a pure group, and at most 0.5 for two kinds]]. A pure group has 0. Half and half has 0.5, the worst. And you have met $p(1-p)$ twice already: it is the variance of a yes or no (T5), and the slope of the S curve (K3). It is all the same thing: how much do we still not know?</p>
<p>Now calculate one question by hand. Of all twelve flights, 4 are late, so $p = \frac13$ and $G = 2 \cdot \frac13 \cdot \frac23 = 0.444$. Ask <b>"hour at most 15?"</b> Seven say yes, and one of them was late, so $2 \cdot \frac17 \cdot \frac67 = 0.245$. Five say no, and three of them were late, so $2 \cdot \frac35 \cdot \frac25 = 0.48$. The two groups have different sizes, so take the weighted mean:</p>
$$\frac{7 \cdot 0.245 + 5 \cdot 0.48}{12} = 0.343$$
<p>The question has lowered the mix from 0.444 to 0.343. The difference, 0.102, is called the <b>gain</b>. It is not very much, because the group on the right is still nearly half and half. Can you find a better question? Do not forget the second column.</p>
<div data-fig="cut"></div>
<div data-ask="1"></div>` },
    { id: 'cuts', lens: 'tech', title: 'Try them all', html: R`
<p>You have tried some cuts by hand and looked at a number. How does a program find the best question? It is not clever. It does what you did, but it tries <b>all of them</b>.</p>
<p>This sounds like the mistake of R4, but here it is cheap. Sort the flights by one column. A cut only makes sense between two different values, so 18 different hours give 17 possible cuts. Go from left to right, move one flight after the other from the right group to the left, and count the late ones. So each new cut needs one addition, and not a new count of 18,000 flights. Do the same for each column. Take the winner. Then do it again inside each of the two groups, and so on.</p>
<p>This idea is from 1984, from the book "Classification and Regression Trees" by Breiman, Friedman, Olshen and Stone. For our real flights, these are the best cuts of the best columns:</p>
${tab(['Question', 'Gain'], [['Hour at most 14?', '<b>0.0128</b>'], ['Any rain?', '0.0097'], ['At most 13.5% late yesterday?', '0.0076'], ['Can you see at most 15.3 km?', '0.0062'], ['Dew point at most 16.5°?', '0.0059'], ['Airline EV?', '0.0027']])}
<p>So the first question is about the hour. Of 10,163 flights until 14:59, 12% were late. Of 7,827 later ones, 29%. Then the tree asks each half something <b>else</b>: the early flights about rain, the late ones about the sight. After three questions it has found a dark corner: flights after 15:00, in haze, with wet air. Of these 648 flights, <b>65%</b> were late. Nobody has told the program that these three things belong together. A sum of weights would have needed this hint.</p>
<p>The method is <b>greedy</b>: it takes the best question now, and never thinks two steps ahead. You know from R7 that greedy ways are fast and good, but seldom the best. To find the best tree of all is a very hard problem of the kind that you met in R4. We will not try it, because you will see soon that the best single tree is not what we want.</p>
<div data-run="0"></div>
<div data-ask="2"></div>` },
    { id: 'drill1', lens: 'math', title: 'Practice: mix and gain', html: '<div data-drills="0-4"></div>' },
    { id: 'deep', lens: 'data', title: 'A tree that knows everything', html: R`
<p>Now the second question. When should the tree stop asking? Every further question makes the groups purer, so on the flights that it knows, the tree only gets better. It could go on until each leaf is pure, and then it is never wrong. Let us see what this is worth:</p>
${tab(['Questions in a row', 'Leaves', 'Log loss, flights it learned from', 'Log loss, new flights', 'AUC, new flights'], [[1, 2, '0.473', '0.416', '0.60'], [3, 8, '0.441', '0.396', '0.66'], [5, 32, '0.419', '<b>0.391</b>', '0.69'], [6, 62, '0.408', '0.399', '<b>0.70</b>'], [8, 200, '0.379', '0.531', '0.69'], [10, 499, '0.337', '0.934', '0.63'], ['no limit', '3,462', '<b>0.000</b>', '3.487', '0.58']])}
<p>(The new flights are the autumn, which was calmer. So compare the numbers in one column, and not across.)</p>
<p>Read the third column from top to bottom: better and better, until the tree is perfect. It has learned 18,000 flights by heart. Now read the fourth. After five questions it turns, and then it goes up like a rocket. You know this picture from K2: overfitting. But why is the end so terrible, much worse than saying the average? A tree of 3,462 leaves says "0%" or "100%" for each flight. It is very often wrong, and you know what K3 charges for a wrong "impossible".</p>
<p>What does it look like when a tree learns by heart? In the figure, a tree sees only two columns, and 900 real flights. Each color is one leaf. Let it grow, and look at the smallest boxes:</p>
<div data-fig="plane"></div>
<p>At depth 2 the picture tells a story. At depth 12 it draws a small box around single flights, and those boxes are not knowledge but memory. And from inside, the tree cannot tell the difference, because for it both lower the mix.</p>
<div data-run="1"></div>
<div data-ask="3"></div>` },
    { id: 'shaky', lens: 'data', title: 'Pull one thread', html: R`
<p>So we stop at five questions. The AUC is 0.69, while the model of K3 had 0.738. So even the best tree is a <b>poor</b> judge. Why? It has two weaknesses, and it is worth separating them, because only one of them can be repaired easily.</p>
<p>First, it is <b>coarse</b>. At 14:59 the chance is 12%, and at 15:00 it is 29%, although nothing in the world changes at 15:00. The tree draws stairs where there is a hill.</p>
<p>Second, it is <b>shaky</b>. Take another sample of the same flights, and the first cut moves from 14.5 to 13.5. So other flights arrive in each half, there another question wins, and below it everything is different. One small change at the top, and you get another tree. In a regression, small changes of the data give small changes of the line. A tree is a chain of decisions, and an early one decides about all that follow.</p>
<p>Statisticians call this a high variance (K2). If we stop early, the tree is less shaky, but coarse. If we let it grow, it is fine and very shaky. It seems that we must choose. But look at the deep tree once more. It is right <b>on average</b>, and each single tree is far away from the average, in its own direction.</p>
<p>Read this sentence again. The trees are right on average, but each one is wrong in its own direction. Do you have an idea?</p>
<div data-ask="4"></div>` },
    { id: 'drill2', lens: 'data', title: 'Practice: leaves', html: '<div data-drills="5-8"></div>' },
    { id: 'mean', lens: 'math', title: 'What a mean can do, and what it cannot', html: R`
<p>Ask many trees and take the mean. If their mistakes go in different directions, they should cancel. How much does this help? You can prove it, and the proof also shows where the help ends.</p>
<p>Let each of $B$ trees have the variance $\sigma^2$ around the right answer. If they were <b>independent</b>, the variance of the mean would be $\sigma^2/B$ (T5): with 100 trees, one hundredth. But they are not. All of them have learned from the same flights, so they make similar mistakes. Let the correlation of two trees be $\rho$. Then the covariance of two trees is $\rho\sigma^2$. Now add up (T12). In the sum of $B$ trees there are $B$ variances and $B(B-1)$ covariances:</p>
$$\text{Var}\Big(\frac1B\sum_b T_b\Big) = \frac{1}{B^2}\Big(B\sigma^2 + B(B-1)\,\rho\sigma^2\Big) = \boxed{\ \rho\,\sigma^2 + \frac{1-\rho}{B}\,\sigma^2\ }$$
<p>Check the formula at its two ends. With $\rho = 0$ only the second part is left, $\sigma^2/B$: independent judges, as in T5. With $\rho = 1$ the second part is zero, and $\sigma^2$ stays: a hundred copies of the same judge are one judge.</p>
<p>Now look at the two parts. The second one goes to zero with more trees. <b>The first one stays forever.</b> With $\rho = 0.5$, a million trees still have half of the variance of one. You know this formula: it is risk pooling (S18). Ten warehouses help little if it rains everywhere on the same day. What all judges have in common cannot be averaged away.</p>
<div data-fig="crowd"></div>
<p>So the formula gives us a plan with two steps. Take more trees, until the second part is gone. This is easy, it costs only time. And make the trees <b>more different</b>, so that $\rho$ becomes small. This is the difficult part, and the next two sections are about it.</p>
<div data-run="2"></div>
<div data-ask="5"></div>` },
    { id: 'bag', lens: 'data', title: 'Where do you get a hundred data sets?', html: R`
<p>For different trees we need different data. But we have only one data set, and nobody can fly the year 2013 again. You have solved this problem already, in T10: draw from the data <b>with putting back</b>. Then some flights come twice, and some never.</p>
<p>Leo Breiman did this with trees in 1996: draw a new sample for each tree, let each tree grow, and take the mean. He called it [[bagging::Bootstrap aggregating: draw many samples from the data with putting back, train a model on each one, and take the mean]]. And he said when it works: when the model is <b>shaky</b>. {{bgg}} This is a strange sentence at first. A weakness has become a condition for success. But the formula explains it. For a stable model like a regression, all samples give nearly the same line, and the mean of a hundred equal lines is the same line. Only judges who disagree can correct each other.</p>
<p>Add the trees one by one in the figure. How many do you need before the line stops being nervous?</p>
<div data-fig="calm"></div>
<p>Each single tree in the picture is deep and learns its days by heart. We do not cut them back any more. The mean takes away the nervousness, and what is left is fine and calm. So we did not have to choose after all.</p>
<p>There is a small present in addition. How many flights does a tree <b>not</b> see? One draw misses a certain flight with the chance $1 - \frac1n$, so all $n$ draws miss it with</p>
$$\Big(1 - \frac1n\Big)^n \to e^{-1} = 36.8\%$$
<p>So each flight is new for more than a third of the trees. Ask only those trees about it, and you have a test for free. This is called [[out-of-bag::Test each case only with the trees that did not see it while learning]]. It is practical, but remember it well: in Part 5 you will see that this free test can lie.</p>
<div data-ask="6"></div>` },
    { id: 'forest', lens: 'data', title: 'Make them disagree', html: R`
<p>Now make $\rho$ smaller. Different samples help, but not enough. All bagged trees see all columns, so nearly all of them begin with the hour, and they look like brothers. How do you make brothers more different?</p>
<p>Breiman's answer of 2001 sounds crazy: <b>do not let them see everything.</b> At each question, draw a few columns at random, and only these may be asked about. Sometimes the hour is not among them, and the tree must begin with the rain. So we forbid the best question on purpose! Each single tree becomes a little worse. But the correlation falls, and the mean becomes better. This is the [[random forest::Many trees on random samples of the data, each question chosen among a few random columns. The forecast is the mean]]. {{rfo}}</p>
${tab(['300 trees', 'How similar are two trees?', 'AUC of one tree', 'AUC of the forest', 'Dollars per flight'], [['All 20 columns allowed', '0.47', '0.66', '0.734', '42.98'], ['4 random columns for each question', '<b>0.41</b>', '0.65', '<b>0.737</b>', '<b>42.70</b>']])}
<p>(The second column is a rough measure: the correlation of the chances that two trees give to the test flights. Each leaf has at least 20 flights.) Read the table from left to right, and you see the trade: less similar, a little worse alone, better together.</p>
<p>And how many trees? Here is the bill of the forest while it grows:</p>
${tab(['Trees', 1, 2, 5, 10, 25, 50, 100, 300], [['Dollars per flight', '48.46', '46.04', '43.77', '43.20', '42.97', '42.63', '42.30', '42.70']])}
<p>The first ten trees do nearly all of the work, just as the formula says. More trees never overfit, they only cost time. This is unlike everything that you have seen in K2, and the reason is that a new tree does not make the model more complicated. It only makes the mean more exact. (From 100 to 300 the bill even rises by 40 cents. This is noise.)</p>
<p>The bill goes from 51 dollars for a tree to 42.70 for a forest, by nothing but chance and a mean. It is a wonderful idea. But the model of K3 had 42.58. Keep this number in mind.</p>
<div data-run="3"></div>
<div data-ask="7"></div>` },
    { id: 'drill3', lens: 'math', title: 'Practice: the power of the mean', html: '<div data-drills="9-14"></div>' },
    { id: 'left', lens: 'data', title: 'The next one repairs the last one', html: R`
<p>In a forest, all trees work at the same time, and nobody listens to the others. If a kind of flight is difficult, all of them have trouble with it, and the mean has it, too. So here is another idea. Let them work <b>one after the other</b>. Each new tree looks only at what is still wrong.</p>
<p>Take a shop that sells ice cream. We want the sales from the temperature. Begin with the stupidest forecast, which is always the mean. Look at the errors: the forecast is too high on cold days and too low on hot ones. Now train a very small tree <b>on the errors</b>, with two leaves, and add it. The forecast is better, and there are new, smaller errors. Train the next small tree on those, and so on, again and again:</p>
$$F_{\text{new}}(x) = F_{\text{old}}(x) + \nu \cdot \text{tree on the errors}(x)$$
<p>This is [[boosting::Small models trained one after the other. Each one learns the errors that the sum of the earlier ones still makes]]. Compare it with the forest. There, deep and shaky trees were made calm by a mean. Here, tiny and stupid trees become clever by a <b>sum</b>. The number $\nu$, called the [[learning rate::How much of each new tree is added. Small steps need more trees, and usually forecast better]], says how much of each correction you take. Play with it, and first go slowly, tree by tree:</p>
<div data-fig="steps"></div>
<p>After three trees you see rough stairs. After fifty, a curve. After three hundred with a rate of 1, it follows the noise of single days. So this method can learn too much, and the forest could not. Keep this in mind for the section after the next one.</p>
<div data-ask="8"></div>` },
    { id: 'compass', lens: 'math', title: 'It is only gradient descent', html: R`
<p>For ice cream, "error" is clear: true minus forecast. But we forecast chances. A flight was late, and we said 20%. What is the "error" that the next tree should learn? Jerome Friedman found the answer in 2001, and it explains why boosting works for any problem. {{gbm}}</p>
<p>Think of the forecast in a new way. We have 18,000 flights, and for each one we may choose a number $F_i$, its log-odds. The loss is then a function of 18,000 variables. In which direction does it fall fastest? T14 says: against the slope. And we know the slope from K3:</p>
$$-\frac{\partial\,\text{loss}_i}{\partial F_i} = y_i - p_i$$
<p>In words this is <b>happened minus said</b>, so this is the "error" of a chance. (With squared errors, the same calculation gives exactly true minus forecast, so the ice cream was a special case.) A late flight with $p = 0.2$ says: "push me up by 0.8!" A flight on time says: "push me down by 0.2."</p>
<p>Why not simply do what each flight says? Then we would only learn the flights by heart, and know nothing about tomorrow. A new flight has no wish yet. So a small tree looks at the 18,000 wishes and finds <b>groups</b> of flights with similar wishes. In each leaf, all flights go up or down together. A new flight falls into a leaf, too, and so it profits from the wishes of the others. How far should a leaf go? One step of Newton (T14), slope divided by bend:</p>
$$\boxed{\ \text{leaf} = \frac{\sum (y_i - p_i)}{\sum p_i (1 - p_i)}\ }$$
<p>Test the formula. If the chances in a leaf are right on average, the wishes add up to zero, and the leaf does nothing. If the flights are all very uncertain, the bend is large, and the step is careful. And if the model is already very sure and still wrong, the bend is small and the step is large.</p>
<p>Take an example. In a leaf are 100 flights, all with $p = 0.2$, and 45 were really late. The sum of the wishes is $45 - 20 = 25$, and the bend is $100 \cdot 0.16 = 16$. So the leaf wants to add $\frac{25}{16} = 1.56$ to the log-odds. With $\nu = 0.1$, we add 0.156, and the chance goes from 20% to 22.6%.</p>
<p>That is all. It is the gradient descent of T14, but each step is a tree. The whole program has twelve lines, and you complete it now. With 100 trees, it costs 42.08 dollars per flight. LightGBM, written by a team of Microsoft, costs 42.14.</p>
<div data-run="4"></div>
<div data-ask="9"></div>` },
    { id: 'brake', lens: 'data', title: 'When to stop', html: R`
<p>A forest never overfits with more trees. Boosting <b>does</b>, and now you know why. Each tree repairs what is left, and in the end only noise is left. The method does not notice it, because noise also has wishes. So boosting needs a brake, and it needs somebody who says stop.</p>
<p>Who can do this? The test may not, and you learned in K2 why. So take a part of the learning data. Train with January to July, and watch the loss in August and September. Stop where it is lowest. This is called [[early stopping::Add trees while the loss on data outside the training falls. Stop when it begins to rise]].</p>
${tab(['Learning rate', 'Best number of trees', 'Log loss there', 'After 600 trees'], [['0.3', 20, '0.3444', '0.4404'], ['0.1', 107, '0.3421', '0.3658'], ['0.03', 356, '<b>0.3402</b>', '0.3439']])}
<p>Compare the lines. A small rate needs more trees, forecasts a little better, and forgives you if you stop too late. It is the same advice as in T14: small steps are slow and safe. With 0.3 and 600 trees, the loss on its own flights is a wonderful 0.145, and on new ones it is worse than saying the average.</p>
<p>There are more brakes: small trees (8 to 31 leaves), at least 50 flights in each leaf, a random part of the columns. You could turn these knobs for weeks, and many people do. The rate and the number of trees do most of the work. And each knob that you turn is a question to the same August and September, so after many questions, you begin to learn these two months by heart. We choose: rate 0.05, 15 leaves, and early stopping says 184 trees.</p>
<div data-run="5"></div>
<div data-ask="10"></div>` },
    { id: 'fast', lens: 'tech', title: 'Why it is so fast', html: R`
<p>Your twelve lines need some seconds, but a company has 300 million rows. How can LightGBM (2017) and its brothers XGBoost and CatBoost be so fast with the same idea? Ask where the time goes. Nearly all of it goes into the search for the best cut.</p>
<p>So the largest gain comes from <b>bins</b>. Put each column into 255 boxes once at the beginning. Then a cut is only searched between boxes, so there are 254 cuts, and not millions. Is this not less exact? It is, a little. But a cut at 14.6 or at 14.7 hardly matters, because a hundred other trees will cut near it.</p>
<p>The next two save work where nothing can be learned. LightGBM <b>grows where it helps</b>: it does not make all branches equally deep, but always divides the leaf with the largest gain. And it <b>looks at the mistakes</b>. Flights that the model already knows well have small wishes, so it keeps all large ones and only a sample of the small ones. The last one saves space. Columns that are almost never used together, such as our dummies for airlines, <b>share one box</b>.</p>
<p>In the paper, the authors report up to 20 times the speed of a normal program, with almost the same quality. {{lgb}} One more present: a missing value is no problem. The tree tries both sides and sends the empty ones where they fit better. For the dirty tables of D4, this is worth a lot.</p>
<div data-ask="11"></div>` },
    { id: 'drill4', lens: 'math', title: 'Practice: small steps', html: '<div data-drills="15-19"></div>' },
    { id: 'rules', lens: 'data', title: 'A fair fight', html: R`
<p>Three models, one job. The simple one of K3 with 27 columns, the forest, and the boosted trees. Who is the best? You will read such comparisons every week, and most of them are unfair, often without bad will. The author has worked for a month on his own model and for an hour on the others. So write down the rules <b>before</b> you see a result, as with the weights of S15:</p>
<ul><li>All get the same flights and the same information.</li>
<li>All settings are chosen with the learning data. The test is opened once.</li>
<li>The judge is the one that counts in the end: dollars per flight, with the cut at 15%.</li>
<li>Time goes forward. Learn from the past, test with the future.</li>
<li>If the difference is smaller than its error, it is a draw. And in a draw, the simple one wins.</li></ul>
<p>Look at the last rule, because it is the one that people forget. Why should the simple one win a draw? A model must be explained, repaired and watched for years. This costs something every month, and it stands in no table of results.</p>
<p>What do you bet? Write it down now, with a number for the dollars.</p>
<div data-ask="12"></div>` },
    { id: 'race', lens: 'data', title: 'The result', html: R`
${tab(['October to December', 'AUC', 'Log loss', 'Dollars per flight'], [['Always "on time"', '0.500', '', '58.97'], ['One tree, five questions', '0.695', '0.391', '44.89'], ['Simple model of K3', '<b>0.738</b>', '0.373', '42.58'], ['Forest, 300 trees', '0.737', '0.370', '42.70'], ['Boosting, 184 trees', '0.731', '<b>0.369</b>', '<b>42.24</b>']])}
<p>Three hundred trees, bins, wishes and Newton, and it is a <b>draw</b>. Boosting saves 0.34 dollars per flight more than the simple model. Draw whole days again, as in K3: 95% of the results lie between −1.34 and +2.00. We cannot even say who is better.</p>
<p>Was it an unlucky autumn? One test is like one throw of a coin. So repeat the fight for nine months, and for each month, learn from everything before it:</p>
<div data-fig="race"></div>
<p>Boosting wins four months, and the simple model wins five. Over all nine months the simple model costs 46.22 dollars, and boosting 46.56. David Hand (K3) would smile. {{hnt}}</p>
<p>Do not be disappointed. Ask why, because the answer tells you when to expect a victory. The late flights are mostly decided by things that nobody knows on the evening before. No model can find what is not in the columns. And what <b>can</b> be known, more or less adds up: later is worse, wetter is worse, a bad yesterday is worse. For this, a sum is a good tool. The dark corner that the tree found is real, but the sum is also high there. There was not much left for the trees to find.</p>
<div data-run="6"></div>
<div data-ask="13"></div>` },
    { id: 'trap', lens: 'data', title: 'How the nephew won', html: R`
<p>The nephew of the head of the company calls. "I do not understand you. On my computer, boosting wins by far!" He is not lying. This is his test: he <b>mixed</b> all 24,000 flights, took three quarters to learn and one quarter to test. That is what most courses teach, and what many programs do if you do not say anything. No flight is in both parts. So where is the mistake?</p>
<p>We repeated his test eight times, and then a second one, in which <b>whole days</b> are mixed, so that a day is completely in one part or the other:</p>
${tab(['Mean of 8 tests', 'AUC, simple', 'AUC, boosting', 'Boosting saves'], [['Flights mixed', '0.758', '<b>0.781</b>', '<b>1.53</b> dollars'], ['Whole days mixed', '0.755', '0.764', '0.45 dollars'], ['The future (October to December)', '0.738', '0.731', '0.34 dollars']])}
<p>Two thirds of the victory disappear if you only keep the days together. What happened? On 8 March there was snow, and 54 of 68 flights were late. If flights are mixed, about 51 of them are in the learning part and 17 in the test. A little above zero degrees, strong wind, a certain share of late flights yesterday: with a few cuts, a tree has found <b>this day</b>. It has not learned that snow is bad. It has learned that 8 March was bad. The test asks about 8 March, and the tree remembers.</p>
<p>This is a leak (K2), and a cruel one, because it does not help all models equally. The simple model cannot learn single days by heart, so it wins nothing. In K3 you learned that a leak makes numbers too good. Here is something worse. <b>A wrong test does not only show numbers that are too good. It chooses the wrong winner.</b></p>
<p>And what about the free out-of-bag test? It takes single flights out of the bag, and not days. For our forest it promises an AUC of 0.785, but in the autumn it was 0.737. So it was a present with the same mistake inside.</p>
<p class="key">Cut the test as the future will cut it: new days, new customers, new products. Never mix what belongs together.</p>
<div data-ask="14"></div>` },
    { id: 'both', lens: 'math', title: 'Ask both', html: R`
<p>So nobody has won. Must we now throw one of them away? If two models are equally good but <b>different</b>, you know the answer since Part 3. Take the mean!</p>
<p>It only helps if they make different mistakes. The chances of the simple model and of boosting have a correlation of 0.79. That is high, but it is not 1. The mean of the two chances:</p>
${tab(['', 'AUC', 'Log loss', 'October to December', 'All nine months'], [['Simple model', '0.738', '0.373', '42.58', '46.22'], ['Boosting', '0.731', '0.369', '42.24', '46.56'], ['The mean of both', '<b>0.746</b>', '<b>0.365</b>', '<b>41.71</b>', '<b>45.82</b>']])}
<p>One line of code, and it is better than both in every column. This is a very old result in forecasting, and you will meet it again in K5 and K6: a simple mean of a few good and <b>different</b> forecasts is hard to beat. The forest used it with 300 poor judges of one kind. Here two good judges of different kinds are enough.</p>
<p>Is it worth it? You win 0.40 dollars per flight, compared with the simple model. With 66 flights a day, this is 26 dollars a day. And for this, somebody must take care of two models. So this is not a question of mathematics any more.</p>
<div data-ask="15"></div>` },
    { id: 'drill5', lens: 'data', title: 'Practice: who won?', html: '<div data-drills="20-23"></div>' },
    { id: 'shuffle', lens: 'data', title: 'Which columns count?', html: R`
<p>Suppose that you install the trees. Tomorrow somebody will ask what they do. The simple model fits on one page. Nobody can read 184 trees. So do as with a person whom you do not understand: ask good questions and watch the answers. We need three questions, and they go from the whole model to a single flight.</p>
<p><b>Question 1: what do you need?</b> Take the test flights. Shuffle one column, for example the hour, so that each flight gets the hour of another one, and leave everything else as it is. Now the column is worthless, but it still looks normal. How much worse does the model become?</p>
${tab(['Shuffled', 'The AUC falls by'], [['Hour', '<b>0.086</b>'], ['Late flights yesterday', '0.029'], ['How far you can see', '0.022'], ['Airline (all 9 columns together)', '0.021'], ['Dew point', '0.015'], ['Rain', '0.012'], ['Wind', '0.007'], ['Temperature', '0.004'], ['Day of the week', '0.002'], ['Distance', '0.001']])}
<p>This is called [[permutation importance::Shuffle one column in the test data and measure how much worse the model becomes]], and Leo Breiman used it for his forests. Always do it with <b>new</b> flights, because with the old ones, a column that only served for learning by heart looks important.</p>
<p>And read it with care. The five weather columns lose 0.004 to 0.022, together 0.061 if you add them up. But shuffle all five <b>at the same time</b>, and the AUC falls by 0.074. Where does the rest come from? If only one is gone, the others help out: haze often comes with rain and wet air. So columns that say similar things can hide each other. In the worst case, each of them looks useless, and together they are the most important ones. If you are not sure, shuffle the whole group.</p>
<div data-run="7"></div>
<div data-ask="16"></div>` },
    { id: 'move', lens: 'data', title: 'How does it count?', html: R`
<p>Now we know that the hour counts. We do not know how. <b>Question 2: what happens if I move it?</b> Take 3,000 flights. Set the hour to 5 for <b>all</b> of them, and write down the mean chance. Then to 6, to 7 … Before you look, draw the curve that the simple model of K3 would give. Where could the trees disagree with it?</p>
<div data-fig="move"></div>
<p>This curve is called [[partial dependence::Set one column to the same value for all cases and take the mean forecast. Repeat this for many values]]. Look at the hour. The trees found something that the simple model could not say: after 17:00, the chance does not rise any more. The simple model believes that each hour is worse than the last, until midnight. It must believe this, because it has only one weight for the hour.</p>
<p>Now look at the sight. Almost nothing happens between 5 and 12 kilometers. Then there is a step at 16. Is there something magic about 16 kilometers? The number 16.1 in the data does not mean "16.1 kilometers". It means "10 miles or more": the instrument does not count further. So the tree has discovered the difference between a clear day and all others, and you have discovered something about your data.</p>
<p>This is a good way to find mistakes, too. If the chance falls when the wind becomes stronger, ask why before you trust the model. You can even forbid it: LightGBM accepts the rule "this column may only push upwards". For the hour and for yesterday, this rule makes our model a little <b>better</b> in the autumn. What you know is also data.</p>
<div data-ask="17"></div>` },
    { id: 'fair', lens: 'math', title: 'Why this flight?', html: R`
<p>Both answers speak about all flights together. But a customer calls about one. "You took 60 dollars more for a plan B. Why?" The model said 75%, and normal is 19%. <b>Question 3: why this one?</b> Which fact is guilty of the 56 points, the evening, the rain, or yesterday?</p>
<p>It seems easy: take one fact away and look how much is lost. Try it. Suppose that we know what the model says if only some of the facts are known:</p>
${tab(['Known', 'nothing', 'evening', 'rain', 'yesterday', 'evening, rain', 'evening, yesterday', 'rain, yesterday', 'all'], [['Chance', ...['', 'E', 'R', 'Y', 'ER', 'EY', 'RY', 'ERY'].map(k => GAME[k] + '%')]])}
<p>If the evening comes first, it adds 10 points. If it comes last, when rain and yesterday are already known, it adds 25. Both numbers are correct, and they do not agree, because the facts work together. The order decides, and no order is the right one. So Lloyd Shapley, who won a Nobel Prize, gave a fair answer in 1953: <b>take all orders, and the mean.</b> There are six:</p>
${tab(['Order', 'Evening', 'Rain', 'Yesterday'], [['ERY', '10', '33', '13'], ['EYR', '10', '36', '10'], ['REY', '22', '21', '13'], ['RYE', '25', '21', '10'], ['YER', '11', '36', '9'], ['YRE', '25', '22', '9'], ['<b>Mean</b>', '<b>17.2</b>', '<b>28.2</b>', '<b>10.7</b>']])}
<p>Add them, and $17.2 + 28.2 + 10.7 = 56$, so nothing is lost and nothing is left. These numbers are called [[Shapley values::A fair division of a result among those who made it: the mean of what each one adds, over all orders]]. He had invented them for people who share a profit, and here three facts share a guilt.</p>
<p>With 20 columns there are $20!$ orders, more than two billion billion. But Scott Lundberg and his colleagues found a fast and exact way for trees. {{shp}} It is built into LightGBM: <code>predict(…, pred_contrib=True)</code>. The sum is made for the log-odds, and not for the chance, because there things add up (K3). Read the picture from top to bottom, from the average flight to this one:</p>
<div data-fig="guilty"></div>
<div data-run="8"></div>
<div data-ask="18"></div>` },
    { id: 'why', lens: 'sc', title: 'What an explanation is not', html: R`
<p>Such pictures are convincing, and that is their danger. Somebody sees a long red bar beside "yesterday" and wants to do something about yesterday. But the pictures explain the <b>model</b>, and not the world.</p>
<p>"Airline EV adds 0.5." If you book another airline, does the chance fall by this amount? Perhaps not. EV flies the short routes that are cancelled first. It is a sign, and not a cause, as smoke is a sign of fire, and nobody puts out a fire by blowing the smoke away. "Yesterday was good, minus 1.16." Nobody can make a yesterday good. And if two columns move together, they divide the guilt between them, and how they do it depends on small things in the trees.</p>
<p>So what are explanations good for? To find mistakes, as with the 16 kilometers. To help the planner decide if she should trust the number today. And to talk with a customer. Do not use them to decide what to <b>change</b>. For this you need another kind of question: "what happens if I do it?" This is K8, the last lesson of this stage.</p>
<div data-ask="19"></div>` },
    { id: 'drill6', lens: 'math', title: 'Practice: ask the model', html: '<div data-drills="24-28"></div>' },
    { id: 'good', lens: 'data', title: 'When the trees win', html: R`
<p>After the draw you could think that trees are not worth the work. That would be the wrong lesson from one data set. Look at a machine that breaks down more often when it is too cold <b>or</b> too hot (invented):</p>
${tab(['1,000 new days', 'AUC'], [['Logistic regression with the temperature', '0.52'], ['Tree with two questions in a row', '<b>0.75</b>'], ['Logistic regression with "distance from 19 degrees"', '<b>0.76</b>']])}
<p>A line cannot go down and up. It is as good as a coin, although the temperature decides nearly everything. The tree finds the two cuts at 8 and 30 degrees by itself. But the third line shows where the real difference lies: the simple model is just as good, <b>if somebody gives it the right column</b>. A tree looks for the shape. With a line, you must know it.</p>
<p>So we can now say when trees win: where there are many columns, bends, steps and interactions that nobody knows, and enough data to find them. A large study of 2022 compared them on 45 data sets with about 10,000 rows. Trees were better than neural networks, and much faster. {{grn}} And in the M5 competition, with more than 30,000 sales series of Walmart, the best teams worked with LightGBM. {{m5}} You will build this in K6, and there it will win.</p>
<p>A good trick for daily work follows from this. Let the trees run once, even if you want a simple model. Look at the curves. Then give the simple model the column that they found. If it reaches the trees, keep it. You have used the trees as an explorer and not as a judge.</p>
<div data-ask="20"></div>` },
    { id: 'grown', lens: 'sc', title: 'A tree has never seen tomorrow', html: R`
<p>There is one thing that no tree can do, and in a supply chain it is serious. A leaf says the mean of the past cases that came there. So no forecast can ever be <b>higher than the highest mean</b> that it has seen. What does this do to a product that grows?</p>
<p>A product grows by 10 pieces a month. We teach a tree with 36 months and ask about the next 12. Draw the forecast in your head before you look:</p>
<div data-fig="roof"></div>
<p>The tree says 547, again and again, twelve times the same. It asks "month after 33?" and all future months give the same answer. On average it is 77 pieces wrong, nearly always too low. The simple line is 12 pieces wrong. (The program below throws its own dice and gets 567 for its roof. The roof is there every time.) Will a forest repair this? No. A forest and boosting have the same roof, because they are sums of leaves.</p>
<p>Demand grows, prices grow, there are new customers. The medicine is simple, and winners of forecasting competitions use it: do not ask the tree for the <b>level</b>. Ask for something that does not grow. "How much more than last month?" or "which part of the mean of the last four weeks?" Then multiply back. The tree does what it can do, find patterns, and a line of arithmetic does what the tree cannot.</p>
<div data-run="9"></div>
<div data-ask="21"></div>` },
    { id: 'choose', lens: 'tech', title: 'Which one do you take?', html: R`
<p>Put everything together. Each line of this table is one part of the lesson:</p>
${tab(['', 'Line or logistic', 'Forest', 'Boosting'], [['Few data (below about 1,000)', '<b>yes</b>', 'careful', 'careful'], ['Many bends and interactions', 'you must build them', '<b>yes</b>', '<b>yes</b>'], ['Work with settings', 'almost none', 'almost none', 'some, and early stopping'], ['Can go beyond the data', 'yes, for good or bad', 'no', 'no'], ['One page for the boss', '<b>yes</b>', 'no', 'no'], ['Honest chances', 'usually', 'check them', 'check them']])}
<p>But a table of properties does not tell you how to begin on Monday. This is the order of work that saves the most time:</p>
<ol><li>The stupid rule: always the mean, or the same as last week.</li><li>The simple model. Now you know how much there is to win.</li><li>A forest with standard settings. Ten minutes. Is it much better? Then there is a shape that you did not see.</li><li>Boosting with early stopping, if the money is worth it.</li><li>The mean of the good ones.</li></ol>
<p>Why begin with a stupid rule, if you know that it will lose? Because each step tells you what the next one is worth. The distance between step 1 and step 2 is what the data can say at all. The distance between step 2 and step 3 is what you have not understood yet. Whoever begins with step 4 never learns that step 2 was enough.</p>
<div data-ask="22"></div>` },
    { id: 'report', lens: 'sc', title: 'Three letters', html: R`
<p>Three letters. In all three, somebody has seen a number and trusts it too much or too little.</p>
<p>The nephew writes to the head of the company: "Boosting wins, AUC 0.78 against 0.76, and it saves 1.50 dollars more per flight. Install my model."</p>
<div data-essay="0"></div>
<p>The planner has the new system since Monday. She writes: "On Saturday evening it said 88% for a flight to Boston, and I do not know why. I will not spend 60 dollars because a machine says so."</p>
<div data-essay="1"></div>
<p>The head of the company has read both and asks you: "So which one do we install, the simple one, his, or both? And when do we ask again?"</p>
<div data-essay="2"></div>` },
    { id: 'drill7', lens: 'sc', title: 'Practice: the last questions', html: '<div data-drills="29-31"></div>' }],
  mine: [[R`Explain it`, R`Explain why a hundred poor judges can be better together than one good one, and why a hundred copies of the same judge are not. Use a group of friends who guess the weight of a bag.`], [R`Use it`, R`Write down how you decide something that you do often, as a tree with at most three questions. Which question separates best, and is there one that you ask only because of habit?`], [R`Doubt it`, R`Somebody shows that boosting beats the simple model by far. Which question about the cut between learning and test can change the winner, and how would you test it?`]],
  asks: [
    { q: 'Rain only matters after three in the afternoon. Which model sees this without help?', opts: [['The tree', 'Inside the branch "after three" it can ask about rain. In the other branch it does not.'], ['The logistic model of K3', 'It gives rain the same weight at all hours, unless you build a column "rain and evening".'], ['Neither of them', 'The tree does it all the time.']] },
    { q: 'A group has 10 late and 10 punctual flights. Another one has 2 late and 18 punctual. Which one has the higher Gini?', opts: [['The first: 0.5 against 0.18', 'Half and half is the largest mix.'], ['The second, because it is not balanced', 'It is nearly pure: 2 · 0.1 · 0.9 = 0.18.'], ['They are equal, both have 20 flights', 'The size does not count, only the shares.']] },
    { q: 'You measure the distance in miles and not in kilometers. What happens to the tree?', opts: [['Nothing: the cut has another number, but the same flights on each side', 'A tree only uses the order of the values. Units, logarithms, squares of positive numbers: all the same to it.'], ['All cuts become worse', 'The groups are the same.'], ['It needs 1.6 times as many leaves', 'The number of leaves does not change.']] },
    { q: 'A colleague says proudly: "My tree makes no mistake on 18,000 flights." What do you answer?', opts: [['And on flights that it has not seen?', 'A table also makes no mistake. It is no forecast.'], ['Congratulations', 'This tree has an AUC of 0.58 for new flights.'], ['Then you need more columns', 'It has already learned too much.']] },
    { q: 'What is the problem of a deep tree?', opts: [['It changes completely if the data change a little', 'High variance: right on average, wrong each time.'], ['It is always wrong in the same direction', 'This would be the problem of a tree that is too small.'], ['It is too slow', 'A question takes nanoseconds.']] },
    { q: 'Two trees have the correlation 0.4. How much of the variance of one tree is left with infinitely many trees?', opts: [['40%', 'The first part, ρσ², never disappears.'], ['0%', 'Only if they were independent.'], ['60%', 'This is the part that disappears.']] },
    { q: 'You bag a linear regression with 100 samples. What do you win?', opts: [['Almost nothing', 'The lines are nearly equal. The mean of equal things is the same thing.'], ['As much as with trees', 'Trees win because they are shaky.'], ['The variance falls to 1%', 'The 100 lines have a correlation near 1.']] },
    { q: 'Why does it help to forbid the best column sometimes?', opts: [['The trees become more different, and their mean becomes better', 'Each tree loses a little. The crowd wins more.'], ['The best column is usually wrong', 'It is right, but all trees say the same.'], ['It saves time, and that is all', 'It also saves time.']] },
    { q: 'What does the fifth tree of a boosting model learn from?', opts: [['From what the first four together still get wrong', 'So the trees cannot be trained at the same time.'], ['From a new random sample, like in a forest', 'This is bagging.'], ['From the mistakes of the fourth tree alone', 'The sum of all counts.']] },
    { q: 'A leaf has 50 flights with p = 0.1 each. 5 were late. What does the leaf add?', opts: [['Nothing', '5 were expected, 5 came. The wishes cancel.'], ['It pushes them up', 'The sum of (happened − said) is zero.'], ['It pushes them down', 'It would, if fewer than 5 were late.']] },
    { q: 'Your boosting model has 184 trees. Someone wants 1,000, "to be safe". What happens?', opts: [['It learns the noise, and new flights become worse', 'More trees are safe in a forest, not in boosting.'], ['Nothing, more trees never hurt', 'This is true for forests.'], ['It becomes slowly better', 'It did until about tree 184.']] },
    { q: 'Why do 255 boxes instead of all values hardly hurt?', opts: [['A cut at 14.5 or at 14.6 separates almost the same flights', 'And there are hundreds of trees with other cuts.'], ['Because computers can only count to 255', 'One byte is practical, but this is the reason for the number, not for the quality.'], ['Because the trees do not use most columns', 'They do, but coarse cuts are enough.']] },
    { q: 'You try 40 settings and report the one with the best result on the test. What is wrong?', opts: [['The test helped to choose, so its number is too good', 'The winner of 40 is also the luckiest of 40 (K2).'], ['Nothing, this is how it is done', 'Many do it. It is still wrong.'], ['40 are too few', 'More settings make it worse.']] },
    { q: 'Boosting saves 0.34 dollars more, and the range goes from −1.34 to +2.00. What do you say?', opts: [['We do not know which one is better', 'The range contains zero. In a draw, the simple one wins.'], ['Boosting is better by 0.34', 'This is one draw from a wide range.'], ['Boosting is worse', 'We do not know this either.']] },
    { q: 'You forecast which customers will not pay. Each customer has about 20 bills. How do you cut the test?', opts: [['Whole customers, and the later time', 'Otherwise the model recognizes the customer.'], ['Bills at random', 'Then 15 bills of the same customer are in the learning part.'], ['The first 20% of the alphabet, by bill number', 'Not better than random, unless the customers stay together.']] },
    { q: 'When does the mean of two models help most?', opts: [['If both are good and make different mistakes', 'Low correlation, as in the formula of Part 3.'], ['If one is good and one is bad', 'Then the bad one pulls the good one down.'], ['If they are nearly the same', 'Then you get the same again.']] },
    { q: 'Two columns say nearly the same. You shuffle one of them, and the AUC hardly falls. Is it useless?', opts: [['You cannot say. Shuffle both together', 'The other one took over its work.'], ['Yes, throw both away', 'Together they may be the most important ones.'], ['Yes, throw it away', 'Perhaps you may. But not because it knows nothing.']] },
    { q: 'What does the curve for the hour show, if it is flat after 17:00?', opts: [['For the model, 18:00 and 21:00 are equally dangerous', 'And the simple model cannot say this.'], ['There are no flights after 17:00', 'There are thousands.'], ['After 17:00, no flight is late', 'It is flat at 30%, and this is high.']] },
    { q: 'What do all Shapley values of one flight add up to?', opts: [['Its forecast minus the average forecast', 'This makes the division fair and complete.'], ['Always 1', 'They are not shares. They can be negative.'], ['Zero', 'Only if this flight is exactly average.']] },
    { q: 'The model says "yesterday was bad" adds much. Should we make yesterday better?', opts: [['The question makes no sense. It is a sign that helps to forecast', 'A forecast needs signs. A change needs causes.'], ['Yes, this is the strongest lever', 'You cannot pull it, and it may not be a cause.'], ['The model is wrong', 'It is a good forecast. It is just not an instruction.']] },
    { q: 'Your boosted trees are much better than the simple model. What is the best next step?', opts: [['Look for the shape that they found', 'Perhaps one new column brings the simple model up to them.'], ['Install them at once', 'Perhaps later. First check the test, as in Part 5.'], ['Ignore it', 'There is something to learn here.']] },
    { q: 'A forest must forecast the demand of a product that doubles each year. What do you give it to learn?', opts: [['The growth from month to month', 'It does not leave the range that the forest has seen.'], ['The demand itself, and more trees', 'A thousand trees have the same roof.'], ['The number of the month as a column', 'All future months land in the last leaf.']] },
    { q: 'What do you do first with a new problem?', opts: [['The stupid rule, and then the simple model', 'Without them, you do not know if the clever one is good.'], ['Boosting with 40 settings', 'And with what do you compare it?'], ['A neural network', 'For tables, trees are usually the better clever choice.']] }],
  essays: [
    { q: 'Answer the nephew in a friendly way. Why does his number not count, and which test would you both accept?', min: 60, answer: 'Dear nephew, I have repeated your test, and I get the same numbers as you. So there is no mistake in your program. But look at how the flights were cut. You mixed them, so most flights of 8 March, when it snowed, are in the learning part, and the rest are in the test. The trees recognize the day by its weather. In December they cannot do this, because they have never seen these days. If I keep whole days together, two thirds of your lead are gone. If I test with the future, your model saves 0.34 dollars per flight, with a range from −1.34 to +2.00. That is a draw. I propose a test that we fix together before we look: each month, both models learn from all earlier months and forecast the next one. The judge is dollars per flight. I did it for nine months: you won four, I won five. And the mean of both models was better than each of us. So your work is useful.', points: ['Explains that flights of the same day are in both parts, and why trees use this and the simple model does not', 'Proposes a test with future time, or whole days, fixed before anybody looks', 'Stays friendly and says what is good about his model'] },
    { q: 'Answer the planner. Why 88%? What may she decide herself?', min: 60, answer: 'Dear colleague, your question is right, and you should always ask it. Normally a flight has a chance of about 15%. For this one, the model found three strong signs. Snow and poor sight count most. Then the wet air a little below zero, and the wind of 35 km/h. It is also late in the evening, when delays of the whole day come together. Two things spoke for the flight: it was a Saturday, and the day before was good. They were too weak. On average, waiting would cost 0.88 times 400, so 352 dollars, and plan B costs 60. In this case the flight was really late. But one case proves nothing. In your new list, you see the three strongest reasons for each flight. If you know something that the model cannot know, for example that the runway is already open again, then decide yourself and write down why. After three months we compare your decisions with those of the model, and both of us will learn.', points: ['Names the two or three strongest reasons in normal words', 'Compares the chance with the money: 352 against 60 dollars', 'Lets her decide against the model, and makes a record of it'] },
    { q: 'Which model do you install? Decide, give numbers, and say when you will ask again.', min: 70, answer: 'We install the simple model. In the autumn, all three were equal: 42.58 dollars per flight for the simple one, 42.24 for boosting, and the difference is smaller than its error. Over nine months the simple one was even a little better, 46.22 against 46.56. The mean of both would save 0.40 dollars more per flight, about 9,600 dollars a year with 66 flights a day. For this we would need two programs, two people who understand them, and more time when something breaks. This is not worth it today. But the second model will run quietly next to the first one, without deciding anything. Each month, we compare the bills. We ask again in six months, or earlier in two cases: if the simple model says a chance that is wrong by more than five points for two months in a row, or if we get new columns, for example where the airplane was before. Then there could be shapes that only trees can find.', points: ['Decides clearly, and gives dollars on future data as the reason', 'Counts the work of a second model, and not only its quality', 'Says when and by which number the decision will be checked again'] }],
  runs: [
    { files: 1, task: 'Find the best cut for the hour, among all 17. <code>left</code> and <code>late_left</code> are the number of flights and of late flights up to each hour. Write the weighted mix of the two groups.', start: IMP + R`
d = pd.read_csv("departures.csv")
d = d[d.date <= 273]                                          # January to September
gini = lambda p: 2 * p * (1 - p)

t = d.groupby("hour").late.agg(["size", "sum"]).cumsum()[:-1]  # one line for each cut
left, late_left = t["size"], t["sum"]
right, late_right = len(d) - left, d.late.sum() - late_left

mix =

gain = gini(d.late.mean()) - mix
print(pd.DataFrame({"left": left, "share left": late_left / left, "share right": late_right / right, "gain": gain}).round(4))
print("best cut after hour", gain.idxmax())`, check: R`
assert abs(gain.max() - .012756) < .00002 and gain.idxmax() == 14, "Weight the Gini of each group with its size, and divide by all flights"`, hint: '<code>(left * gini(late_left / left) + right * gini(late_right / right)) / len(d)</code>', answer: IMP + R`
d = pd.read_csv("departures.csv")
d = d[d.date <= 273]                                          # January to September
gini = lambda p: 2 * p * (1 - p)

t = d.groupby("hour").late.agg(["size", "sum"]).cumsum()[:-1]  # one line for each cut
left, late_left = t["size"], t["sum"]
right, late_right = len(d) - left, d.late.sum() - late_left

mix = (left * gini(late_left / left) + right * gini(late_right / right)) / len(d)

gain = gini(d.late.mean()) - mix
print(pd.DataFrame({"left": left, "share left": late_left / left, "share right": late_right / right, "gain": gain}).round(4))
print("best cut after hour", gain.idxmax())`, done: 'A few additions for each cut, and no count from the beginning. The gain is almost the same for 13 and 14. This is why the tree is shaky.' },
    { files: 1, wait: 120, task: 'Let a tree grow, and watch both losses. (The first start loads scikit-learn, this takes a while.) Then print the first questions of a small tree. <code>new</code>: the log loss for the test flights.', start: IMP + R`from sklearn.tree import DecisionTreeClassifier, export_text
from trees import load, table, log_loss, auc

learn, test = load()
X, Z = table(learn), table(test)
for depth in (1, 2, 3, 4, 5, 6, 8, 10, None):
    m = DecisionTreeClassifier(max_depth=depth, random_state=0).fit(X, learn.late)
    p = m.predict_proba(Z)[:, 1]
    old = log_loss(learn.late, m.predict_proba(X)[:, 1])
    new =
    print(f"depth {depth}: {m.get_n_leaves():5} leaves, old flights {old:.3f}, new flights {new:.3f}, AUC {auc(test.late, p):.3f}")

small = DecisionTreeClassifier(max_depth=3).fit(X, learn.late)
print(export_text(small, feature_names=list(X.columns), show_weights=True, decimals=1))`, check: R`
assert abs(new - 3.487) < .08 and abs(log_loss(test.late, small.predict_proba(Z)[:, 1]) - .3962) < .002, "Compare p with test.late"`, hint: '<code>log_loss(test.late, p)</code>', answer: IMP + R`from sklearn.tree import DecisionTreeClassifier, export_text
from trees import load, table, log_loss, auc

learn, test = load()
X, Z = table(learn), table(test)
for depth in (1, 2, 3, 4, 5, 6, 8, 10, None):
    m = DecisionTreeClassifier(max_depth=depth, random_state=0).fit(X, learn.late)
    p = m.predict_proba(Z)[:, 1]
    old = log_loss(learn.late, m.predict_proba(X)[:, 1])
    new = log_loss(test.late, p)
    print(f"depth {depth}: {m.get_n_leaves():5} leaves, old flights {old:.3f}, new flights {new:.3f}, AUC {auc(test.late, p):.3f}")

small = DecisionTreeClassifier(max_depth=3).fit(X, learn.late)
print(export_text(small, feature_names=list(X.columns), show_weights=True, decimals=1))`, done: 'Each leaf shows two numbers: how many were on time, and how many late. Look for the darkest corner: 229 on time, 419 late.' },
    { task: 'Test the formula with invented judges. Each one has the variance 1, and two of them always have the correlation <code>rho</code>. Write the formula for the variance of the mean of <code>B</code> judges.', start: R`import numpy as np
rng = np.random.default_rng(0)

def tried(rho, B, times=40_000):                       # a common mistake for all, and an own one for each
    common = rng.normal(size=(times, 1)) * np.sqrt(rho)
    own = rng.normal(size=(times, B)) * np.sqrt(1 - rho)
    return (common + own).mean(axis=1).var()

def formula(rho, B):
    return

for rho in (0, 0.2, 0.5, 0.9):
    print(rho, [(B, round(float(tried(rho, B)), 3), round(formula(rho, B), 3)) for B in (1, 5, 25, 100)])`, check: R`
assert abs(formula(.5, 100) - .505) < 1e-9 and abs(formula(0, 25) - .04) < 1e-9, "rho stays. The rest is divided by B"`, hint: '<code>rho + (1 - rho) / B</code>', answer: R`import numpy as np
rng = np.random.default_rng(0)

def tried(rho, B, times=40_000):                       # a common mistake for all, and an own one for each
    common = rng.normal(size=(times, 1)) * np.sqrt(rho)
    own = rng.normal(size=(times, B)) * np.sqrt(1 - rho)
    return (common + own).mean(axis=1).var()

def formula(rho, B):
    return rho + (1 - rho) / B

for rho in (0, 0.2, 0.5, 0.9):
    print(rho, [(B, round(float(tried(rho, B)), 3), round(formula(rho, B), 3)) for B in (1, 5, 25, 100)])`, done: 'With 0.9, a hundred judges are hardly better than one. First look for different judges, and then for more.' },
    { files: 1, wait: 120, task: 'Build a forest by hand. For each tree, draw as many flights as there are, <b>with putting back</b>. scikit-learn may only grow the single trees.', start: IMP + R`from sklearn.tree import DecisionTreeClassifier
from trees import load, table, auc, bill

learn, test = load()
X, y, Z = table(learn).values, learn.late.values, table(test).values
rng = np.random.default_rng(0)

total, never = 0, []
for b in range(1, 101):
    rows =                                                      # numbers of flights, drawn with putting back
    tree = DecisionTreeClassifier(min_samples_leaf=20, max_features=4, random_state=b).fit(X[rows], y[rows])
    total = total + tree.predict_proba(Z)[:, 1]
    never.append(1 - len(set(rows)) / len(y))
    if b in (1, 2, 5, 10, 25, 50, 100):
        print(f"{b:3} trees: AUC {auc(test.late, total / b):.3f}, {bill(total / b, test.late):.2f} dollars per flight")
print("share of flights that a tree never saw:", round(np.mean(never), 4))`, check: R`
assert len(rows) == len(y) and abs(np.mean(never) - .3679) < .003, "Draw len(y) whole numbers below len(y)"
assert auc(test.late, total / 100) > .72`, hint: '<code>rng.integers(0, len(y), len(y))</code>', answer: IMP + R`from sklearn.tree import DecisionTreeClassifier
from trees import load, table, auc, bill

learn, test = load()
X, y, Z = table(learn).values, learn.late.values, table(test).values
rng = np.random.default_rng(0)

total, never = 0, []
for b in range(1, 101):
    rows = rng.integers(0, len(y), len(y))                      # numbers of flights, drawn with putting back
    tree = DecisionTreeClassifier(min_samples_leaf=20, max_features=4, random_state=b).fit(X[rows], y[rows])
    total = total + tree.predict_proba(Z)[:, 1]
    never.append(1 - len(set(rows)) / len(y))
    if b in (1, 2, 5, 10, 25, 50, 100):
        print(f"{b:3} trees: AUC {auc(test.late, total / b):.3f}, {bill(total / b, test.late):.2f} dollars per flight")
print("share of flights that a tree never saw:", round(np.mean(never), 4))`, done: 'Your own forest is as good as the famous one. (The numbers differ a little from the table: your trees drew other flights.)' },
    { files: 1, wait: 180, task: 'Boosting in twelve lines. <code>F</code> are the log-odds of all flights. Write the wish of each flight, and the step for each leaf: the sum of the wishes, divided by the sum of p(1 − p). <code>np.bincount(leaf, x)</code> adds up x for each leaf.', start: IMP + R`from sklearn.tree import DecisionTreeRegressor
from trees import load, table, auc, bill

learn, test = load()
X, y, Z = table(learn).values, learn.late.values, table(test).values
start = np.log(y.mean() / (1 - y.mean()))
F, G = np.full(len(y), start), np.full(len(Z), start)          # old flights, new flights

for k in range(1, 101):
    p = 1 / (1 + np.exp(-F))
    wish =
    tree = DecisionTreeRegressor(max_leaf_nodes=8, min_samples_leaf=50).fit(X, wish)
    leaf = tree.apply(X)                                       # in which leaf is each flight?
    step =
    F += 0.1 * step[leaf]
    G += 0.1 * step[tree.apply(Z)]
    if k in (1, 10, 50, 100):
        q = 1 / (1 + np.exp(-G))
        print(f"{k:3} trees: AUC {auc(test.late, q):.3f}, {bill(q, test.late):.2f} dollars per flight")`, check: R`
assert abs(bill(q, test.late) - 42.08) < .35, f"{bill(q, test.late):.2f}. The wish is y - p. The step is a sum divided by a sum, for each leaf"`, hint: '<code>wish = y - p</code>, and <code>step = np.bincount(leaf, wish) / np.maximum(np.bincount(leaf, p * (1 - p)), 1e-9)</code>', answer: IMP + R`from sklearn.tree import DecisionTreeRegressor
from trees import load, table, auc, bill

learn, test = load()
X, y, Z = table(learn).values, learn.late.values, table(test).values
start = np.log(y.mean() / (1 - y.mean()))
F, G = np.full(len(y), start), np.full(len(Z), start)          # old flights, new flights

for k in range(1, 101):
    p = 1 / (1 + np.exp(-F))
    wish = y - p
    tree = DecisionTreeRegressor(max_leaf_nodes=8, min_samples_leaf=50).fit(X, wish)
    leaf = tree.apply(X)                                       # in which leaf is each flight?
    step = np.bincount(leaf, wish) / np.maximum(np.bincount(leaf, p * (1 - p)), 1e-9)
    F += 0.1 * step[leaf]
    G += 0.1 * step[tree.apply(Z)]
    if k in (1, 10, 50, 100):
        q = 1 / (1 + np.exp(-G))
        print(f"{k:3} trees: AUC {auc(test.late, q):.3f}, {bill(q, test.late):.2f} dollars per flight")`, done: 'This is the algorithm that wins competitions. You derived each line: the wish in K3, the step in T14, the tree in Part 1.' },
    { files: 1, wait: 180, task: 'Now the real tool, with early stopping. Learn from January to July, watch August and September. At which tree is the loss lowest?', start: IMP + R`from lightgbm import LGBMClassifier
from trees import load, table

learn, test = load()
old, watch = learn[learn.date <= 212], learn[learn.date > 212]
for rate in (0.3, 0.1, 0.05):
    m = LGBMClassifier(n_estimators=600, learning_rate=rate, num_leaves=15, min_child_samples=50, verbose=-1)
    m.fit(table(old), old.late, eval_set=[(table(watch), watch.late)], eval_metric="logloss")
    loss = np.array(list(m.evals_result_.values())[0]["binary_logloss"])      # after 1, 2, 3 ... trees
    best =
    print(f"rate {rate}: best after {best} trees, loss {loss.min():.4f}. After 600 trees {loss[-1]:.4f}")`, check: R`
assert abs(best - 184) < 45, f"{best}. The position of the smallest loss, plus 1"`, hint: '<code>loss.argmin() + 1</code>', answer: IMP + R`from lightgbm import LGBMClassifier
from trees import load, table

learn, test = load()
old, watch = learn[learn.date <= 212], learn[learn.date > 212]
for rate in (0.3, 0.1, 0.05):
    m = LGBMClassifier(n_estimators=600, learning_rate=rate, num_leaves=15, min_child_samples=50, verbose=-1)
    m.fit(table(old), old.late, eval_set=[(table(watch), watch.late)], eval_metric="logloss")
    loss = np.array(list(m.evals_result_.values())[0]["binary_logloss"])      # after 1, 2, 3 ... trees
    best = loss.argmin() + 1
    print(f"rate {rate}: best after {best} trees, loss {loss.min():.4f}. After 600 trees {loss[-1]:.4f}")`, done: 'Now you have the settings, and the autumn is still untouched. This is how it should be.' },
    { files: 1, wait: 240, task: 'The race. For each month, both models learn from all days before it. Add a third one: the mean of the two chances.', start: IMP + R`import lightgbm
from trees import load, simple, boost, bill

d = pd.concat(load())
end = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334, 365]
rows = []
for m in range(3, 12):
    past = d[d.date <= end[m]]
    month = d[(d.date > end[m]) & (d.date <= end[m + 1])]
    p, q = simple(past, month), boost(past, month)
    both =
    rows.append([m + 1, len(month)] + [bill(x, month.late) for x in (p, q, both)])
t = pd.DataFrame(rows, columns=["month", "flights", "simple", "boosting", "both"])
print(t.round(2).to_string(index=False))
result = (t[["simple", "boosting", "both"]].mul(t.flights, axis=0)).sum() / t.flights.sum()
print(result.round(2).to_dict(), " boosting wins", (t.boosting < t.simple).sum(), "of 9")`, check: R`
assert abs(result["both"] - 45.82) < .35 and abs(result["simple"] - 46.22) < .02, "The mean of p and q"`, hint: '<code>(p + q) / 2</code>', answer: IMP + R`import lightgbm
from trees import load, simple, boost, bill

d = pd.concat(load())
end = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334, 365]
rows = []
for m in range(3, 12):
    past = d[d.date <= end[m]]
    month = d[(d.date > end[m]) & (d.date <= end[m + 1])]
    p, q = simple(past, month), boost(past, month)
    both = (p + q) / 2
    rows.append([m + 1, len(month)] + [bill(x, month.late) for x in (p, q, both)])
t = pd.DataFrame(rows, columns=["month", "flights", "simple", "boosting", "both"])
print(t.round(2).to_string(index=False))
result = (t[["simple", "boosting", "both"]].mul(t.flights, axis=0)).sum() / t.flights.sum()
print(result.round(2).to_dict(), " boosting wins", (t.boosting < t.simple).sum(), "of 9")`, done: 'Nine honest tests, and the most boring idea wins: the mean.' },
    { files: 1, wait: 180, task: 'Which columns does the model need? Shuffle them one after the other in the <b>test</b> flights. How much of the AUC is lost?', start: IMP + R`from lightgbm import LGBMClassifier
from trees import load, table, auc, AIRLINES

learn, test = load()
Z = table(test)
m = LGBMClassifier(n_estimators=184, learning_rate=0.05, num_leaves=15, min_child_samples=50, verbose=-1).fit(table(learn), learn.late)
full = auc(test.late, m.predict_proba(Z)[:, 1])

def lost(names, times=5):
    falls = []
    for seed in range(times):
        order = np.random.default_rng(seed).permutation(len(Z))
        W = Z.copy()
        W[names] =                                              # the same columns, in a random order
        falls.append(full - auc(test.late, m.predict_proba(W)[:, 1]))
    return np.mean(falls)

groups = {n: [n] for n in ("hour", "before", "sight", "dew", "rain", "wind", "temp", "weekday", "miles")}
groups |= {"airline": list(AIRLINES), "temp and dew": ["temp", "dew"], "all weather": ["temp", "dew", "rain", "wind", "sight"]}
loss = pd.Series({k: lost(v) for k, v in groups.items()}).sort_values(ascending=False)
print("AUC with everything", round(full, 4))
print(loss.round(4).to_string())`, check: R`
assert abs(loss["hour"] - .086) < .012 and loss["miles"] < .006, "Take the values of the same columns in the order of order"`, hint: '<code>Z[names].values[order]</code>', answer: IMP + R`from lightgbm import LGBMClassifier
from trees import load, table, auc, AIRLINES

learn, test = load()
Z = table(test)
m = LGBMClassifier(n_estimators=184, learning_rate=0.05, num_leaves=15, min_child_samples=50, verbose=-1).fit(table(learn), learn.late)
full = auc(test.late, m.predict_proba(Z)[:, 1])

def lost(names, times=5):
    falls = []
    for seed in range(times):
        order = np.random.default_rng(seed).permutation(len(Z))
        W = Z.copy()
        W[names] = Z[names].values[order]                       # the same columns, in a random order
        falls.append(full - auc(test.late, m.predict_proba(W)[:, 1]))
    return np.mean(falls)

groups = {n: [n] for n in ("hour", "before", "sight", "dew", "rain", "wind", "temp", "weekday", "miles")}
groups |= {"airline": list(AIRLINES), "temp and dew": ["temp", "dew"], "all weather": ["temp", "dew", "rain", "wind", "sight"]}
loss = pd.Series({k: lost(v) for k, v in groups.items()}).sort_values(ascending=False)
print("AUC with everything", round(full, 4))
print(loss.round(4).to_string())`, done: 'Single weather columns look small. Shuffle the whole weather, and you see how much it is worth together. Always ask about groups, too.' },
    { files: 1, wait: 180, task: 'The fair share, from its definition. <code>game</code> says the chance if only some facts are known. Go through all orders. Then compare with LightGBM: do its shares add up to the forecast?', start: IMP + R`from itertools import permutations
from lightgbm import LGBMClassifier
from trees import load, table

game = {"": 19, "E": 29, "R": 40, "Y": 28, "ER": 62, "EY": 39, "RY": 50, "ERY": 75}
share = dict.fromkeys("ERY", 0)
for order in permutations("ERY"):
    known = ""
    for who in order:
        more = "".join(sorted(known + who))
        share[who] +=                                           # what does this one add, divided by the 6 orders?
        known = more
print({k: round(v, 2) for k, v in share.items()}, " together", round(sum(share.values()), 2))

learn, test = load()
m = LGBMClassifier(n_estimators=184, learning_rate=0.05, num_leaves=15, min_child_samples=50, verbose=-1).fit(table(learn), learn.late)
Z = table(test)
parts = m.predict_proba(Z, pred_contrib=True)                  # one number per column, and the start as the last one
i = np.argmax(m.predict_proba(Z)[:, 1])                        # the flight with the highest chance
print(pd.Series(parts[i], index=[*Z.columns, "start"]).round(2).sort_values(key=abs, ascending=False).head(8).to_string())
print("sum", parts[i].sum().round(3), "-> chance", (1 / (1 + np.exp(-parts[i].sum()))).round(3), " forecast", m.predict_proba(Z)[i, 1].round(3))`, check: R`
assert abs(share["R"] - 28.1667) < .01 and abs(sum(share.values()) - 56) < 1e-6, "game[more] minus game[known], divided by 6"`, hint: '<code>(game[more] - game[known]) / 6</code>', answer: IMP + R`from itertools import permutations
from lightgbm import LGBMClassifier
from trees import load, table

game = {"": 19, "E": 29, "R": 40, "Y": 28, "ER": 62, "EY": 39, "RY": 50, "ERY": 75}
share = dict.fromkeys("ERY", 0)
for order in permutations("ERY"):
    known = ""
    for who in order:
        more = "".join(sorted(known + who))
        share[who] += (game[more] - game[known]) / 6            # what does this one add, divided by the 6 orders?
        known = more
print({k: round(v, 2) for k, v in share.items()}, " together", round(sum(share.values()), 2))

learn, test = load()
m = LGBMClassifier(n_estimators=184, learning_rate=0.05, num_leaves=15, min_child_samples=50, verbose=-1).fit(table(learn), learn.late)
Z = table(test)
parts = m.predict_proba(Z, pred_contrib=True)                  # one number per column, and the start as the last one
i = np.argmax(m.predict_proba(Z)[:, 1])                        # the flight with the highest chance
print(pd.Series(parts[i], index=[*Z.columns, "start"]).round(2).sort_values(key=abs, ascending=False).head(8).to_string())
print("sum", parts[i].sum().round(3), "-> chance", (1 / (1 + np.exp(-parts[i].sum()))).round(3), " forecast", m.predict_proba(Z)[i, 1].round(3))`, done: 'Two very different ways, one property: the parts add up, and nothing is left.' },
    { wait: 120, task: 'A product grows by 10 pieces a month. Let a tree forecast the <b>level</b>, and then the <b>growth</b>. For the second one, add up the forecast growth, beginning with the last known month.', start: R`import numpy as np
from sklearn.tree import DecisionTreeRegressor
rng = np.random.default_rng(1)
month = np.arange(1, 49)
sales = 200 + 10 * month + rng.normal(0, 15, 48)
past, future = month <= 36, month > 36
X = month[:, None]                                             # one column: the number of the month
truth = sales[future]

level = DecisionTreeRegressor(min_samples_leaf=3).fit(X[past], sales[past]).predict(X[future])
print("level: ", level[:4].round(), " mean error", abs(level - truth).mean().round(1))

growth = np.diff(sales[past])                                  # 35 steps from month to month
step = DecisionTreeRegressor(max_leaf_nodes=2, min_samples_leaf=12).fit(X[past][1:], growth).predict(X[future])
better =
print("growth:", better[:4].round(), " mean error", abs(better - truth).mean().round(1))`, check: R`
assert len(better) == 12 and abs(better[0] - sales[past][-1] - step[0]) < 1e-6 and abs(better[-1] - sales[past][-1] - step.sum()) < 1e-6, "The last known sales plus the sum of all steps until each month"`, hint: '<code>sales[past][-1] + step.cumsum()</code>', answer: R`import numpy as np
from sklearn.tree import DecisionTreeRegressor
rng = np.random.default_rng(1)
month = np.arange(1, 49)
sales = 200 + 10 * month + rng.normal(0, 15, 48)
past, future = month <= 36, month > 36
X = month[:, None]                                             # one column: the number of the month
truth = sales[future]

level = DecisionTreeRegressor(min_samples_leaf=3).fit(X[past], sales[past]).predict(X[future])
print("level: ", level[:4].round(), " mean error", abs(level - truth).mean().round(1))

growth = np.diff(sales[past])                                  # 35 steps from month to month
step = DecisionTreeRegressor(max_leaf_nodes=2, min_samples_leaf=12).fit(X[past][1:], growth).predict(X[future])
better = sales[past][-1] + step.cumsum()
print("growth:", better[:4].round(), " mean error", abs(better - truth).mean().round(1))`, done: 'The same tree, another question. What you ask is more important than which model you ask.' }],
  drills: [
    /* Part 1: 0-4 */
    { s: 'How mixed?', make: r => { const n = r.int(8, 90), k = r.int(1, n - 1), p = k / n; return { q: `${k} of ${n} parcels in a group are late. How large is the Gini impurity?`, num: gini(p), tol: .004, hint: '2 · p · (1 − p)', steps: [`$p = ${plain(p, 4)}$`, `$2 \\cdot ${plain(p, 4)} \\cdot ${plain(1 - p, 4)} = ${plain(gini(p), 4)}$`] }; } },
    { s: 'Two groups', make: r => { const a = r.int(4, 60), b = r.int(4, 60), x = r.int(0, a), y = r.int(0, b), g = (a * gini(x / a) + b * gini(y / b)) / (a + b); return { q: `A question makes two groups. Left: ${a} orders, ${x} of them late. Right: ${b} orders, ${y} late. How large is the weighted mean of the two Gini impurities?`, num: g, tol: .004, hint: 'Weight each Gini with the size of its group.', steps: [`Left: ${fmt(gini(x / a), 4)}, right: ${fmt(gini(y / b), 4)}`, `$(${a} \\cdot ${plain(gini(x / a), 4)} + ${b} \\cdot ${plain(gini(y / b), 4)}) / ${a + b} = ${plain(g, 4)}$`] }; } },
    { s: 'The gain of a question', make: r => { const a = r.int(5, 50) * 2, b = r.int(5, 50) * 2, x = r.int(0, a / 2), y = r.int(b / 2, b), P = (x + y) / (a + b), g = gini(P) - (a * gini(x / a) + b * gini(y / b)) / (a + b); return { q: `Before: ${a + b} machines, ${x + y} of them broken. "Older than five years?" No: ${a} machines, ${x} broken. Yes: ${b} machines, ${y} broken. How large is the gain?`, num: g, tol: .004, hint: 'Gini before, minus the weighted mean after.', steps: [`Before: ${fmt(gini(P), 4)}`, `After: ${fmt(gini(P) - g, 4)}`, `Gain: ${fmt(g, 4)}`] }; } },
    { s: 'Walk down a tree', make: r => { const L = [r.int(3, 15), r.int(16, 35), r.int(20, 45), r.int(46, 80)], h = r.int(6, 22), b = r.int(2, 60), s = r.int(1, 16), H = r.pick([13, 14, 15]), B = r.int(20, 35), S = r.int(6, 12), k = h <= H ? (b <= B ? 0 : 1) : (s > S ? 2 : 3); return { q: `A tree asks: "Hour at most ${H}?" If yes: "At most ${B}% late yesterday?" (yes: ${L[0]}%, no: ${L[1]}%). If the first answer is no: "Can you see more than ${S} km?" (yes: ${L[2]}%, no: ${L[3]}%). A flight at ${h} o'clock, ${b}% late yesterday, ${s} km to see. What does the tree say, in percent?`, num: L[k], tol: .01, hint: 'Only two questions are asked. One of the numbers is not needed.', steps: [`${h} is ${h <= H ? 'at most' : 'more than'} ${H}`, k < 2 ? `${b}% is ${b <= B ? 'at most' : 'more than'} ${B}%: ${L[k]}%` : `${s} km is ${s > S ? 'more than' : 'at most'} ${S} km: ${L[k]}%`] }; } },
    { s: 'How many questions must be tried?', make: r => { const C = [0, 1, 2].map(() => r.int(2, 90)), d = r.int(1, 12), n = sum(C) - 3 + d; return { q: `A table has three number columns with ${C.join(', ')} different values, and ${d} ${d === 1 ? 'column' : 'columns'} with only 0 or 1. How many different cuts are possible for the first question?`, num: n, tol: .01, hint: 'k different values have k − 1 gaps. A column with 0 and 1 has one.', steps: [`$${C.map(c => c - 1).join(' + ')} + ${d} = ${n}$`] }; } },
    /* Part 2: 5-8 */
    { s: 'How large is a leaf?', make: r => { const d = r.int(3, 12), n = r.int(5, 200) * 1000; return { q: `A tree learns from ${fmt(n)} rows and asks ${d} questions in each branch. How many rows are in a leaf on average, if all leaves exist?`, num: n / 2 ** d, tol: .06 + .002 * n / 2 ** d, hint: 'Each question doubles the number of leaves.', steps: [`$2^{${d}} = ${2 ** d}$ leaves`, `$${n} / ${2 ** d} = ${plain(n / 2 ** d, 2)}$`] }; } },
    { s: 'The fine for a leaf', make: r => { const n = r.int(20, 90), k = r.int(1, n - 1), m = r.int(10, 60), j = r.int(0, m), p = k / n, v = -(j * Math.log(p) + (m - j) * Math.log(1 - p)) / m; return { q: `In a leaf were ${n} old flights, ${k} of them late. Now ${m} new flights arrive there, and ${j} are late. How large is their mean log loss?`, num: v, tol: .006, hint: 'The leaf says p = late / all of the old ones. Then ln(p) for the late ones and ln(1 − p) for the others.', steps: [`$p = ${plain(p, 4)}$`, `$-(${j} \\cdot ${plain(Math.log(p), 4)} + ${m - j} \\cdot ${plain(Math.log(1 - p), 4)}) / ${m} = ${plain(v, 3)}$`] }; } },
    { s: 'Is this leaf real or luck?', make: r => { const n = r.pick([4, 9, 16, 25, 36, 49, 64, 100, 144]), p = r.int(5, 95) / 100, s = root(p * (1 - p) / n) * 100; return { q: `The true share of late flights in a corner is ${fmt(p * 100)}%. A leaf there has ${n} flights. How large is the standard error of the share that the leaf shows, in percentage points?`, num: s, tol: .06, hint: 'T10: √(p(1 − p) / n)', steps: [`$\\sqrt{${plain(p, 2)} \\cdot ${plain(1 - p, 2)} / ${n}} = ${plain(s / 100, 4)}$, so ${fmt(s, 2)} points`] }; } },
    { s: 'The best cut of six', make: r => { const X = []; while (X.length < 6) { const v = r.int(1, 30); if (!X.includes(v)) X.push(v); } X.sort((a, b) => a - b); let Y; do { Y = X.map(() => r.int(0, 1)); } while (sum(Y) < 2 || sum(Y) > 4); const L = X.map((x, i) => [x, Y[i], Y[i]]), G = X.slice(0, 5).map((x, i) => mixOf(L, 0, (x + X[i + 1]) / 2).g), m = Math.min(...G); return { q: `Six machines are ${X.join(', ')} years old. Broken (1 = yes): ${Y.join(', ')}. How small can the weighted Gini become with one cut by age?`, num: m, tol: .004, hint: 'Try all five cuts. Good cuts have pure groups.', steps: [`Cuts from left to right: ${G.map(g => fmt(g, 3)).join(', ')}`, `Smallest: ${fmt(m, 3)}`] }; } },
    /* Part 3: 9-14 */
    { s: 'The mean of many judges', make: r => { const B = r.pick([2, 3, 4, 5, 10, 20, 50, 100, 200]), q = r.int(0, 18) * 5 / 100, s = r.int(2, 30); return { q: `${B} trees each have the variance ${s}, and two of them have the correlation ${fmt(q, 2)}. How large is the variance of their mean?`, num: q * s + (1 - q) * s / B, tol: .006 + .002 * s, hint: 'ρσ² + (1 − ρ)σ²/B', steps: [`$${plain(q, 2)} \\cdot ${s} + ${plain(1 - q, 2)} \\cdot ${s} / ${B} = ${plain(q * s + (1 - q) * s / B, 3)}$`] }; } },
    { s: 'How many trees are enough?', make: r => { const q = r.int(1, 9) / 10, e = r.pick([.1, .05, .02, .01]), B = (1 - q) / q / e; return { q: `Two trees have the correlation ${fmt(q, 1)}. From how many trees on is the variance of the mean at most ${fmt(e * 100)}% above its lower limit ρσ²? (Round up.)`, num: Math.ceil(B - 1e-9), tol: 1.01, hint: '(1 − ρ)/B must be at most this share of ρ.', steps: [`$B \\ge \\frac{${plain(1 - q, 1)}}{${plain(q, 1)} \\cdot ${e}} = ${plain(B, 2)}$`, `So ${fmt(Math.ceil(B - 1e-9))}`] }; } },
    { s: 'Never drawn', make: r => { const n = r.pick([2, 3, 4, 5, 6, 8, 10, 15, 20]), k = r.int(1, 3); return { q: `From ${n} flights you draw ${k * n} times, with putting back. What is the chance that a certain flight is never drawn, in percent?`, num: 100 * (1 - 1 / n) ** (k * n), tol: .1, hint: '(1 − 1/n) for each draw.', steps: [`$(1 - \\frac{1}{${n}})^{${k * n}} = ${plain(100 * (1 - 1 / n) ** (k * n), 2)}\\%$`] }; } },
    { s: 'Ask only those who never saw it', make: r => { const P = Array.from({ length: 6 }, () => r.int(2, 95)); let S; do { S = P.map(() => r.int(0, 2) ? 1 : 0); } while (sum(S) === 6 || sum(S) < 2); const w = P.filter((_, i) => !S[i]); return { q: `Six trees give a flight the chances ${P.join('%, ')}%. Was the flight in the sample of the tree? ${S.map(v => v ? 'yes' : 'no').join(', ')}. What is the out-of-bag forecast, in percent?`, num: sum(w) / w.length, tol: .06, hint: 'Only the trees with "no".', steps: [`$(${w.join(' + ')}) / ${w.length} = ${plain(sum(w) / w.length, 2)}$`] }; } },
    { s: 'Different or many?', make: r => { const a = r.int(50, 90) / 100, b = a - r.int(10, 40) / 100, s = r.int(5, 20), t = s + r.int(0, 6), B = r.pick([50, 100, 200, 500]), f = (q, v) => q * v + (1 - q) * v / B; return { q: `Forest A: each tree has the variance ${s}, correlation ${fmt(a, 2)}. Forest B: each tree is a little worse, variance ${t}, but the correlation is ${fmt(b, 2)}. Both have ${B} trees. By how much is the variance of the mean of A larger than that of B? (Negative if B is larger.)`, num: f(a, s) - f(b, t), tol: .03, hint: 'The same formula, twice.', steps: [`A: ${fmt(f(a, s), 3)}, B: ${fmt(f(b, t), 3)}`, `Difference: ${fmt(f(a, s) - f(b, t), 3)}`] }; } },
    { s: 'What must the correlation be?', make: r => { const s = r.int(5, 40), q = r.int(5, 80) / 100, v = q * s; return { q: `Each tree has the variance ${s}. With very many trees, the variance of the mean stays at ${fmt(v, 2)}. How large is the correlation of two trees?`, num: +v.toFixed(2) / s, tol: .004, hint: 'With very many trees only ρσ² is left.', steps: [`$${plain(v, 2)} / ${s} = ${plain(v / s, 3)}$`] }; } },
    /* Part 4: 15-19 */
    { s: 'One round of boosting', make: r => { const Y = [0, 1, 2, 3].map(() => r.int(10, 90)), F = r.int(20, 70), nu = r.pick([.1, .2, .3, .5]), m = (Y[2] + Y[3]) / 2 - F, a = F + nu * m; return { q: `The forecast is ${F} for four days. True sales: ${Y.join(', ')}. The next small tree puts day 1 and 2 in one leaf, day 3 and 4 in the other. The learning rate is ${fmt(nu, 1)}. What is the new forecast for day 4?`, num: a, tol: .02, hint: 'The leaf says the mean error of its days. Add only a part of it.', steps: [`Errors of day 3 and 4: ${fmt(Y[2] - F)} and ${fmt(Y[3] - F)}, mean ${fmt(m, 1)}`, `$${F} + ${plain(nu, 1)} \\cdot ${m < 0 ? `(${plain(m, 1)})` : plain(m, 1)} = ${plain(a, 2)}$`] }; } },
    { s: 'What is left after k steps?', make: r => { const E = r.int(20, 200), nu = r.pick([.05, .1, .2, .3, .5]), k = r.int(2, 30); return { q: `A leaf always finds the whole error of its days, but you only add ${fmt(nu * 100)}% of it. At the beginning the error is ${E}. How large is it after ${k} rounds?`, num: E * (1 - nu) ** k, tol: .02 + .002 * E * (1 - nu) ** k, hint: 'In each round, the part 1 − ν stays.', steps: [`$${E} \\cdot ${plain(1 - nu, 2)}^{${k}} = ${plain(E * (1 - nu) ** k, 3)}$`] }; } },
    { s: 'The step of a leaf', make: r => { const n = r.int(10, 200), p = r.int(5, 60) / 100, k = r.int(0, Math.min(n, Math.round(n * p * 2) + 2)), v = (k - n * p) / (n * p * (1 - p)); return { q: `In a leaf are ${n} flights, all with the chance ${fmt(p * 100)}%. ${k} were late. Which number does the leaf add to the log-odds, before the learning rate?`, num: v, tol: .01, hint: 'Σ(y − p) / Σp(1 − p)', steps: [`Wishes: $${k} - ${plain(n * p, 2)} = ${plain(k - n * p, 2)}$`, `Bend: $${n} \\cdot ${plain(p * (1 - p), 4)} = ${plain(n * p * (1 - p), 2)}$`, `$${plain(v, 3)}$`] }; } },
    { s: 'From the step to the chance', make: r => { const p = r.int(5, 80), v = r.int(-20, 30) / 10 || .4, nu = r.pick([.1, .2, .3]), q = sig(lodds(p / 100) + nu * v); return { q: `A flight has the chance ${p}%. Its leaf says ${fmt(v, 1)}, and the learning rate is ${fmt(nu, 1)}. What is the new chance, in percent?`, num: 100 * q, tol: .08, hint: 'Add ν · leaf to the log-odds, then the S curve.', steps: [`Log-odds: $${plain(lodds(p / 100), 3)} + ${plain(nu * v, 2)} = ${plain(lodds(p / 100) + nu * v, 3)}$`, `Chance: ${fmt(100 * q, 2)}%`] }; } },
    { s: 'Where to stop', make: r => { const n = 8, b = r.int(2, 6), L = Array.from({ length: n }, (_, i) => 400 + Math.abs(i - b) * r.int(3, 9) * (i < b ? 3 : 1) + (i === b ? 0 : r.int(1, 4))), k = r.pick([10, 20, 25, 50]), i = L.indexOf(Math.min(...L)); return { q: `The log loss on watched data after ${k}, ${2 * k}, ${3 * k} … trees: ${L.map(v => fmt(v / 1000, 3)).join(', ')}. With how many trees do you stop?`, num: (i + 1) * k, tol: .01, hint: 'The smallest number, and its place.', steps: [`Smallest: ${fmt(L[i] / 1000, 3)}, in place ${i + 1}`, `$${i + 1} \\cdot ${k} = ${(i + 1) * k}$`] }; } },
    /* Part 5: 20-23 */
    { s: 'Is it worth it?', make: r => { const f = r.int(20, 300), d = r.int(5, 200) / 100, c = r.int(5, 60); return { q: `A new model saves ${fmt(d, 2)} dollars per parcel, with ${f} parcels a day on 360 days. It needs one person for ${c} hours a month, at 50 dollars an hour. How much is left in a year, in dollars? (It can be negative.)`, num: f * d * 360 - c * 600, tol: 1 + .001 * f * d * 360, hint: 'Saving of a year, minus 12 months of work.', steps: [`$${f} \\cdot ${plain(d, 2)} \\cdot 360 = ${plain(f * d * 360)}$`, `$12 \\cdot ${c} \\cdot 50 = ${c * 600}$`, `Left: ${fmt(f * d * 360 - c * 600)}`] }; } },
    { s: 'Could it be a coin?', make: r => { const n = r.int(5, 12), k = r.int(Math.ceil(n / 2) + 1, n), C = (a, b) => { let v = 1; for (let i = 0; i < b; i++) v = v * (a - i) / (i + 1); return v; }, p = sum(Array.from({ length: n - k + 1 }, (_, i) => C(n, k + i))) / 2 ** n; return { q: `Model A was better than B in ${k} of ${n} months. If both were equally good, how likely would it be that A wins ${k} or more months, in percent?`, num: 100 * p, tol: .1, hint: 'Binomial with 50% (T6). Add up all cases from this one on.', steps: [`$(${Array.from({ length: n - k + 1 }, (_, i) => fmt(C(n, k + i))).join(' + ').replace(/,/g, '')}) / ${2 ** n} = ${plain(100 * p, 2)}\\%$`] }; } },
    { s: 'Weighted months', make: r => { const N = [0, 1, 2].map(() => r.int(5, 40) * 50), D = N.map(() => r.int(300, 700) / 10), v = sum(N.map((n, i) => n * D[i])) / sum(N); return { q: `Dollars per flight in three months: ${D.map(x => fmt(x, 1)).join(', ')}. Number of flights: ${N.map(x => fmt(x)).join(' and ')}. How many dollars per flight over all three months?`, num: v, tol: .03, hint: 'A month with more flights counts more.', steps: [`$${N.map((n, i) => `${n} \\cdot ${plain(D[i], 1)}`).join(' + ')} = ${plain(sum(N.map((n, i) => n * D[i])))}$`, `$/ ${sum(N)} = ${plain(v, 2)}$`] }; } },
    { s: 'The mean of two models', make: r => { const s = r.int(10, 60) / 10, t = r.int(10, 60) / 10, q = r.int(0, 9) / 10, v = (s * s + t * t + 2 * q * s * t) / 4; return { q: `The errors of two forecasts have the standard deviations ${fmt(s, 1)} and ${fmt(t, 1)}, and the correlation ${fmt(q, 1)}. What is the standard deviation of the error of their mean?`, num: root(v), tol: .02, hint: 'Variance of a sum: σ₁² + σ₂² + 2ρσ₁σ₂. The mean is half of the sum.', steps: [`$(${plain(s * s, 2)} + ${plain(t * t, 2)} + 2 \\cdot ${plain(q, 1)} \\cdot ${plain(s, 1)} \\cdot ${plain(t, 1)}) / 4 = ${plain(v, 3)}$`, `Root: ${fmt(root(v), 3)}`] }; } },
    /* Part 6: 24-28 */
    { s: 'What was lost?', make: r => { const A = r.int(700, 900), L = Array.from({ length: 5 }, () => A - r.int(-3, 120)); return { q: `The AUC of a model is ${fmt(A / 1000, 3)}. You shuffle one column five times and get ${L.map(v => fmt(v / 1000, 3)).join(', ')}. How large is the permutation importance?`, num: A / 1000 - sum(L) / 5000, tol: .0011, hint: 'AUC with everything, minus the mean of the five.', steps: [`Mean: ${fmt(sum(L) / 5000, 4)}`, `${fmt(A / 1000, 3)} − ${fmt(sum(L) / 5000, 4)} = ${fmt(A / 1000 - sum(L) / 5000, 4)}`] }; } },
    { s: 'One point of the curve', make: r => { const P = Array.from({ length: 5 }, () => r.int(3, 60)), q = r.int(4, 18), k = P.map(() => r.int(4, 22)); return { q: `Five flights leave at ${k.join(', ')} o'clock. You set the hour to ${q} for all of them, and the model says ${P.join('%, ')}%. Which value has the partial dependence curve at ${q} o'clock, in percent?`, num: sum(P) / 5, tol: .03, hint: 'The mean of the forecasts. The real hours are not needed.', steps: [`$(${P.join(' + ')}) / 5 = ${plain(sum(P) / 5, 2)}$`] }; } },
    { s: 'A fair share for two', make: r => { const z = r.int(5, 25), a = z + r.int(2, 25), b = z + r.int(2, 25), c = a + b - z + r.int(-5, 25), v = ((a - z) + (c - b)) / 2; return { q: `The model says ${z}% if nothing is known, ${a}% if only the rain is known, ${b}% if only the hour is known, and ${c}% with both. How many points is the Shapley value of the rain?`, num: v, tol: .02, hint: 'Rain first: what does it add? Rain last: what does it add? The mean.', steps: [`First: ${a} − ${z} = ${a - z}`, `Last: ${c} − ${b} = ${c - b}`, `Mean: ${fmt(v, 1)}`] }; } },
    { s: 'A fair share for three', make: r => { const z = r.int(5, 20), A = z + r.int(3, 20), B = z + r.int(3, 20), C = z + r.int(3, 20), AB = Math.max(A, B) + r.int(3, 20), AC = Math.max(A, C) + r.int(3, 20), BC = Math.max(B, C) + r.int(3, 20), T = Math.max(AB, AC, BC) + r.int(2, 15), v = (2 * (A - z) + (AB - B) + (AC - C) + 2 * (T - BC)) / 6; return { q: `Chances in percent, if only these facts are known. Nothing: ${z}, A: ${A}, B: ${B}, C: ${C}, A and B: ${AB}, A and C: ${AC}, B and C: ${BC}, all: ${T}. How large is the Shapley value of A?`, num: v, tol: .02, hint: 'Six orders: A is first in two, after B in one, after C in one, last in two.', steps: [`First: ${A - z} (twice), after B: ${AB - B}, after C: ${AC - C}, last: ${T - BC} (twice)`, `Sum / 6 = ${fmt(v, 3)}`] }; } },
    { s: 'Add the reasons', make: r => { const b = -r.int(10, 25) / 10, P = Array.from({ length: 4 }, () => r.int(-12, 18) / 10), z = b + sum(P); return { q: `The start is ${fmt(b, 1)} (in log-odds). Four columns add ${P.map(v => fmt(v, 1)).join(', ')}. What chance does the model give, in percent?`, num: 100 * sig(z), tol: .1, hint: 'Add everything, then the S curve.', steps: [`Sum: ${fmt(z, 1)}`, `Chance: ${fmt(100 * sig(z), 2)}%`] }; } },
    /* Part 7: 29-31 */
    { s: 'The roof', make: r => { const a = r.int(50, 300), g = r.int(3, 20), n = r.pick([12, 24, 36]), l = r.pick([2, 3, 4, 6]), k = r.int(1, 12), leaf = a + g * (n - (l - 1) / 2), t = a + g * (n + k); return { q: `Sales in month t are exactly ${a} + ${g}t. A tree has learned months 1 to ${n}, and its last leaf holds the last ${l} months. How much too low is its forecast for month ${n + k}?`, num: t - leaf, tol: .02, hint: 'The leaf says the mean of its months, for all of the future.', steps: [`Leaf: ${fmt(leaf, 1)}`, `Truth: ${fmt(t)}`, `Difference: ${fmt(t - leaf, 1)}`] }; } },
    { s: 'Forecast the ratio', make: r => { const W = Array.from({ length: 4 }, () => r.int(80, 400)), q = r.int(80, 135) / 100; return { q: `The last four weeks: ${W.join(', ')} pieces. A tree says: next week will be ${fmt(q, 2)} times the mean of the last four weeks. How many pieces does it forecast?`, num: sum(W) / 4 * q, tol: .6, hint: 'Mean, times the ratio.', steps: [`Mean: ${fmt(sum(W) / 4, 2)}`, `$\\cdot ${plain(q, 2)} = ${plain(sum(W) / 4 * q, 2)}$`] }; } },
    { s: 'Too cold or too hot', make: r => { const a = r.int(5, 12), b = r.int(26, 34), p = r.int(2, 10), q = r.int(25, 60), N = [r.int(5, 40), r.int(60, 200), r.int(5, 40)], D = r.int(5, 40) * 100, v = (N[0] * q + N[1] * p + N[2] * q) / 100; return { q: `Below ${a} and above ${b} degrees, a machine breaks with the chance ${q}% per day, otherwise ${p}%. Next year has ${N[0]} days below ${a}, ${N[2]} above ${b}, and ${N[1]} between them. Each breakdown costs ${fmt(D)} dollars. What do you expect to pay, in dollars?`, num: v * D, tol: 1 + .001 * v * D, hint: 'Days times chance, for each leaf. Then times the cost.', steps: [`$${N[0]} \\cdot ${plain(q / 100, 2)} + ${N[1]} \\cdot ${plain(p / 100, 2)} + ${N[2]} \\cdot ${plain(q / 100, 2)} = ${plain(v, 2)}$ breakdowns`, `$\\cdot ${D} = ${plain(v * D)}$`] }; } }],
  quiz: [
    { q: 'What does each leaf of a tree say?', opts: [['The mean of the past cases that arrived there', 'So all cases in one leaf get the same forecast.'], ['The most recent case', 'All cases count equally.'], ['A line through its cases', 'This would be another kind of tree.']] },
    { q: 'A group has 30% late flights. How large is the Gini impurity?', num: .42, tol: .001, hint: '2 · 0.3 · 0.7', why: 'The chance that two random flights are different.' },
    { q: 'How do you see that a tree is too deep?', opts: [['The loss on old data still falls, and on new data it rises', 'It learns single flights by heart.'], ['The loss on old data rises', 'It can never rise there.'], ['It needs more than ten columns', 'The number of columns says nothing.']] },
    { q: 'Each tree has the variance 10, two trees have the correlation 0.3. What is left with infinitely many trees?', num: 3, tol: .001, hint: 'ρσ²', why: 'Common mistakes do not disappear.' },
    { q: 'What is random in a random forest?', opts: [['The rows that each tree sees, and the columns that each question may use', 'Both make the trees different.'], ['The answers in the leaves', 'They are means.'], ['The order of the trees', 'The order does not matter there.']] },
    { q: 'Which share of the rows does a tree miss, if it draws as many as there are, with putting back? In percent.', num: 36.8, tol: .15, hint: '1/e', why: 'These trees can test the row.' },
    { q: 'What does the next tree in gradient boosting learn, if the answer is a yes or no?', opts: [['y − p, happened minus said', 'The slope of the log loss, with a minus.'], ['y, the answer itself', 'Only the very first one would.'], ['p, the last chance', 'What is already said does not need to be learned.']] },
    { q: 'A leaf: 200 flights with p = 0.25, 60 late. Which step, before the learning rate?', num: .2667, tol: .003, hint: '(60 − 50) / (200 · 0.25 · 0.75)', why: 'Ten more than expected, divided by 37.5.' },
    { q: 'More trees than needed. Who suffers?', opts: [['Boosting', 'It goes on to learn the noise. So it needs early stopping.'], ['The forest', 'Its mean only becomes calmer.'], ['Both', 'The forest does not.']] },
    { q: 'Why did boosting win clearly when all flights were mixed?', opts: [['It recognized the days that were also in the learning data', 'Two thirds of the lead disappeared with whole days.'], ['It is really much better', 'With the future as the test, it is a draw.'], ['The simple model had a program error', 'It had the same quality as always.']] },
    { q: 'What do you shuffle for the permutation importance?', opts: [['One column of the test data', 'The model stays as it is.'], ['One column of the learning data, and then train again', 'This is another method, and much slower.'], ['The rows of the whole table', 'Then nothing changes.']] },
    { q: 'The start is −1.7. The reasons add up to +2.4. What is the chance, in percent?', num: 66.8, tol: .3, hint: '1 / (1 + e^(−0.7))', why: 'Log-odds of 0.7.' },
    { q: 'Sales grow each year. What does a forest forecast for the year after next?', opts: [['About the level of the last months that it saw', 'No leaf is higher than the past. Let it forecast growth or ratios.'], ['The growing line', 'A leaf has no slope.'], ['Zero', 'It says a mean that it knows.']] }],
  handoff: ['k5', 'You have the strongest general tools for tables. But a time series is a special table. Its rows have an order, there is a season, there is a trend, and many products sell nothing in most weeks. For this there are methods that know about time from the beginning. In the next lesson you build three famous ones by hand: Holt-Winters, ARIMA, and the method of Croston for products that sleep. Then they compete, as fairly as here.'],
  figs: {
    cut(b) { figure(b, 'Find the best question', 'Twelve flights. Move the cut, and make both sides as pure as you can.'); let j = 0, c = [15, 28]; const say = el('<p class="say" role="status"></p>'), host = el('<div></div>'), draw = plot(b, 300, w => { const F = frame(w, 300, [4, 22, [5, 10, 15, 20], 'hour'], [0, 50, [0, 10, 20, 30, 40, 50], 'late yesterday', v => v + '%'], 44), m = mixOf(TWELVE, j, c[j]), rc = (x0, y0, x1, y1, p) => `<rect x="${F.X(x0)}" y="${F.Y(y1)}" width="${F.X(x1) - F.X(x0)}" height="${F.Y(y0) - F.Y(y1)}" fill="var(--hot)" opacity="${.04 + .34 * p}"/>`, sh = L => L.length ? sum(L.map(r => r[2])) / L.length : 0; return F.grid + (j ? rc(4, 0, 22, c[1], sh(m.a)) + rc(4, c[1], 22, 50, sh(m.b)) + `<path d="M${F.X(4)} ${F.Y(c[1])}H${F.X(22)}" stroke="var(--ink)" stroke-width="2.500"/>` : rc(4, 0, c[0], 50, sh(m.a)) + rc(c[0], 0, 22, 50, sh(m.b)) + `<path d="M${F.X(c[0])} ${F.Y(0)}V${F.Y(50)}" stroke="var(--ink)" stroke-width="2.500"/>`) + TWELVE.map(r => `<circle cx="${F.X(r[0])}" cy="${F.Y(r[1])}" r="8" fill="var(--${r[2] ? 'hot' : 'navy'})"/>`).join(''); }, 'Twelve flights by hour and by yesterday, divided by one cut', true), go = () => { draw(); const m = mixOf(TWELVE, j, c[j]), t = L => `${sum(L.map(r => r[2]))} of ${L.length} late`; say.innerHTML = `${j ? 'Below' : 'Left'}: ${t(m.a)}, G = ${fmt(m.ga, 3)}. ${j ? 'Above' : 'Right'}: ${t(m.b)}, G = ${fmt(m.gb, 3)}. Mix after the question: <b>${fmt(m.g, 3)}</b>, gain ${fmt(gini(1 / 3) - m.g, 3)}.${m.g < .134 ? ' <b>No question is better.</b>' : ''}`; }, sl = [range('Hour at most', { min: 5, max: 20, value: 15 }, v => { c[0] = v + .5; go(); }), range('Late yesterday at most', { min: 0, max: 45, value: 28, show: v => v + '%' }, v => { c[1] = v + .5; go(); })], show = () => { sl[0].hidden = j === 1; sl[1].hidden = j === 0; }; c = [15.5, 28.5]; b.append(legend([['Late', 'var(--hot)'], ['On time', 'var(--navy)']]), say, host); controls(b, seg('Ask about', [[0, 'The hour'], [1, 'Yesterday']], 0, v => { j = +v; show(); go(); }), ...sl); show(); go(); },
    plane(b) { figure(b, 'A tree grows', '900 real flights. The redder a box, the higher the chance that its flights are late.'); const { few, test } = READ(); let k = 2, T = grow(few, k); const say = el('<p class="say" role="status"></p>'), loss = L => { let s = 0; for (const r of L) { const p = Math.min(.999999, Math.max(.000001, walk(T, r))); s -= Math.log(r[2] ? p : 1 - p); } return s / L.length; }, draw = plot(b, 340, w => { const F = frame(w, 340, [5, 23, [5, 10, 15, 20], 'hour'], [0, 85, [0, 20, 40, 60, 80], 'late yesterday', v => v + '%'], 44); let o = ''; const box = (t, x0, x1, y0, y1) => { if (t.a) { if (t.j === 0) { box(t.a, x0, t.c + .5, y0, y1); box(t.b, t.c + .5, x1, y0, y1); } else { box(t.a, x0, x1, y0, t.c); box(t.b, x0, x1, t.c, y1); } return; } o += `<rect x="${F.X(x0).toFixed(1)}" y="${F.Y(y1).toFixed(1)}" width="${(F.X(x1) - F.X(x0)).toFixed(1)}" height="${(F.Y(y0) - F.Y(y1)).toFixed(1)}" fill="var(--hot)" fill-opacity="${(.03 + .6 * t.p).toFixed(2)}" stroke="var(--ink)" stroke-opacity=".35"/>`; }; box(T, 5, 23, 0, 85); return F.grid + o + few.map((r, i) => `<circle cx="${F.X(r[0] + .15 + (i * 37 % 70) / 100).toFixed(1)}" cy="${F.Y(r[1]).toFixed(1)}" r="1.800" fill="var(--${r[2] ? 'hot' : 'navy'})"/>`).join(''); }, 'The plane of hour and yesterday, cut into boxes by a decision tree', true), go = () => { T = grow(few, k); draw(); const o = loss(few), n = loss(test); say.innerHTML = `${k} ${k === 1 ? 'question' : 'questions'} in a row, <b>${leaves(T)} leaves</b>. Log loss on these 900 flights: <b>${fmt(o, 3)}</b>. On 6,010 new ones: <b>${fmt(n, 3)}</b>. ${k <= 1 ? 'Still too simple?' : n < .42 ? 'A useful tree.' : n < .8 ? 'It begins to learn by heart.' : 'It has learned by heart, and is worse than a coin (0.693).'}`; }; b.append(legend([['Late', 'var(--hot)'], ['On time', 'var(--navy)']]), say); controls(b, range('Questions in a row', { min: 1, max: 12, value: k }, v => { k = v; go(); })); go(); },
    crowd(b) { figure(b, 'How far can a mean go?', 'Variance of the mean, compared with one single tree.'); let q = .5, B = 10; const say = el('<p class="say" role="status"></p>'), f = (q, B) => q + (1 - q) / B, draw = plot(b, 300, w => { const F = frame(w, 300, [1, 60, [1, 10, 20, 30, 40, 50, 60], 'number of trees'], [0, 1, [0, .25, .5, .75, 1], 'variance left', v => pc(v)], 48), P = q => Array.from({ length: 60 }, (_, i) => F.X(i + 1).toFixed(1) + ' ' + F.Y(f(q, i + 1)).toFixed(1)).join('L'); return F.grid + `<rect x="${F.X(1)}" y="${F.Y(q)}" width="${F.X(60) - F.X(1)}" height="${F.Y(0) - F.Y(q)}" fill="var(--hot)" opacity=".26"/><path d="M${F.X(1)} ${F.Y(q)}H${F.X(60)}" stroke="var(--hot)" stroke-dasharray="5 5" stroke-width="2"/><path d="M${P(q)}" fill="none" stroke="var(--teal)" stroke-width="3"/><circle cx="${F.X(B)}" cy="${F.Y(f(q, B))}" r="8" fill="var(--teal)"/>`; }, 'A curve that falls quickly and then stays above a floor', true), go = () => { draw(); say.innerHTML = `${B} ${B === 1 ? 'tree' : 'trees'}: <b>${pc(f(q, B))}</b> of the variance is left. ${pc(q)} can never disappear. ${B > 1 ? `The next ${B} trees would only remove ${fmt((f(q, B) - f(q, 2 * B)) * 100, 1)} points.` : ''}`; }; b.append(legend([['Mean of the trees', 'var(--teal)'], ['Common mistakes', 'var(--hot)']]), say); controls(b, range('Correlation of two trees', { min: 0, max: .95, step: .05, value: q, show: v => fmt(v, 2) }, v => { q = v; go(); }), range('Trees', { min: 1, max: 60, value: B }, v => { B = v; go(); })); go(); },
    calm(b) { figure(b, 'From one nervous tree to a calm crowd', 'Sixty days of ice cream. Each tree learns from its own sample of the days, until each leaf holds one or two days.'); const T = [], g = dice(21); let B = 1; const tree = i => { while (T.length <= i) T.push(grid.map((t => x => walk(t, [x]))(grow(Array.from({ length: 60 }, () => ICE[g.int(0, 59)]), 12, 1, [0], 1)))); return T[i]; }, mean = B => { const o = Array(grid.length).fill(0); for (let i = 0; i < B; i++) tree(i).forEach((v, k) => { o[k] += v / B; }); return o; }, one = root(sum(Array.from({ length: 40 }, (_, i) => far(tree(i)) ** 2)) / 40), say = el('<p class="say" role="status"></p>'), draw = plot(b, 320, w => { const F = frame(w, 320, [5, 35, [5, 15, 25, 35], 'degrees'], [0, 110, [0, 25, 50, 75, 100], 'ice cream sold'], 40), L = f => 'M' + grid.map((x, i) => F.X(x).toFixed(1) + ' ' + F.Y(f[i]).toFixed(1)).join('L'); return F.grid + ICE.map(([x, y]) => `<circle cx="${F.X(x)}" cy="${F.Y(y)}" r="3" fill="var(--navy)" opacity=".55"/>`).join('') + (B > 1 ? Array.from({ length: Math.min(B, 6) }, (_, i) => `<path d="${L(tree(i))}" fill="none" stroke="var(--blue)" stroke-width="1" opacity=".35"/>`).join('') : '') + `<path d="${L(grid.map(TRUE))}" fill="none" stroke="var(--ink)" stroke-dasharray="4 5"/><path d="${L(mean(B))}" fill="none" stroke="var(--hot)" stroke-width="3"/>`; }, 'The mean of many step curves becomes a smooth curve', true), go = () => { draw(); say.innerHTML = `${B === 1 ? 'One tree' : `The mean of <b>${B}</b> trees`}: on average <b>${fmt(far(mean(B)), 1)}</b> pieces away from the truth. ${B === 1 ? '' : `One tree alone: ${fmt(one, 1)}.`}`; }; b.append(legend([['Mean of the trees', 'var(--hot)'], ['The first six trees', 'var(--blue)'], ['The truth', 'var(--ink)']]), say); controls(b, range('Trees', { min: 1, max: 100, value: 1 }, v => { B = v; go(); })); go(); },
    steps(b) { figure(b, 'Repair, repair, repair', 'Each round, one tree with two leaves learns the errors that are left.'); let nu = .3, k = 1; const cache = {}, run = nu => cache[nu] ??= (() => { const m = sum(ICE.map(r => r[1])) / 60; let F = ICE.map(() => m), G = grid.map(() => m); const H = [[F, G]]; for (let i = 0; i < 300; i++) { const t = grow(ICE.map((r, j) => [r[0], r[1] - F[j]]), 1, 3, [0], 1); F = F.map((v, j) => v + nu * walk(t, ICE[j])); G = G.map((v, j) => v + nu * walk(t, [grid[j]])); H.push([F, G]); } return H; })(), say = el('<p class="say" role="status"></p>'), draw = plot(b, 320, w => { const F = frame(w, 320, [5, 35, [5, 15, 25, 35], 'degrees'], [0, 110, [0, 25, 50, 75, 100], 'ice cream sold'], 40), [f, g] = run(nu)[k], L = f => 'M' + grid.map((x, i) => F.X(x).toFixed(1) + ' ' + F.Y(f[i]).toFixed(1)).join('L'); return F.grid + ICE.map(([x, y], i) => `<path d="M${F.X(x)} ${F.Y(y)}V${F.Y(f[i])}" stroke="var(--blue)" opacity=".4"/><circle cx="${F.X(x)}" cy="${F.Y(y)}" r="3" fill="var(--navy)"/>`).join('') + `<path d="${L(grid.map(TRUE))}" fill="none" stroke="var(--ink)" stroke-dasharray="4 5"/><path d="${L(g)}" fill="none" stroke="var(--hot)" stroke-width="3"/>`; }, 'A step curve that comes closer to the points with each round', true), go = () => { draw(); const H = run(nu), e = H.map(h => far(h[1])), m = e.indexOf(Math.min(...e)), [f] = H[k]; say.innerHTML = `After ${k} ${k === 1 ? 'tree' : 'trees'}: ${fmt(root(sum(f.map((v, i) => (v - ICE[i][1]) ** 2)) / 60), 1)} pieces away from the points, <b>${fmt(e[k], 1)}</b> away from the truth. ${k < m * .7 ? 'Go on.' : k > m * 1.6 ? `<b>Too many.</b> It was best after ${m} (${fmt(e[m], 1)}).` : `<b>Good place to stop.</b> The best is ${m} (${fmt(e[m], 1)}).`}`; }; b.append(legend([['Sum of all trees', 'var(--hot)'], ['Errors that are left', 'var(--blue)'], ['The truth', 'var(--ink)']]), say); controls(b, range('Trees', { min: 0, max: 300, value: 1 }, v => { k = v; go(); }), seg('Learning rate', [[1, '1'], [.3, '0.3'], [.05, '0.05']], nu, v => { nu = +v; go(); })); go(); },
    race(b) { figure(b, 'Nine honest tests', 'Dollars per flight. For each month, the models learned from all months before it.'); let k = 2; const N = ['', 'Simple', 'Boosting', 'Forest', 'Simple and boosting'], C = ['', 'teal', 'hot', 'blue', 'navy'], AVG = [0, 46.22, 46.56, 46.95, 45.82], say = el('<p class="say" role="status"></p>'), lg = el('<div></div>'), draw = plot(b, 320, w => { const F = frame(w, 320, [0, 9, [], ''], [0, 65, [0, 20, 40, 60], 'dollars per flight'], 40), bw = (F.X(1) - F.X(0)) * .34; return F.grid + RACE.map((r, i) => { const x = F.X(i + .5), bar = (v, d, c, on) => `<rect x="${x + d}" y="${F.Y(v)}" width="${bw}" height="${F.Y(0) - F.Y(v)}" rx="2" fill="var(--${c})" opacity="${on ? 1 : .42}"/>`; return bar(r[1], -bw - 1, C[1], r[1] <= r[k]) + bar(r[k], 1, C[k], r[k] < r[1]) + `<text x="${x}" y="${F.Y(0) + 18}" text-anchor="middle">${r[0]}</text>`; }).join(''); }, 'Bars for nine months and two models, nearly equal', true), go = () => { draw(); lg.replaceChildren(legend([[N[1], 'var(--teal)'], [N[k], `var(--${C[k]})`]])); const w = RACE.filter(r => r[k] < r[1]).length; say.innerHTML = `${N[k]} ${k === 4 ? 'together win' : 'wins'} <b>${w}</b> of 9 months against the simple model. All flights: ${fmt(AVG[1], 2)} dollars for the simple model, <b>${fmt(AVG[k], 2)}</b> for ${k === 4 ? 'the mean of both' : N[k].toLowerCase()}.`; }; b.append(lg, say); controls(b, seg('Against the simple model', [[2, 'Boosting'], [3, 'Forest'], [4, 'Mean of both']], k, v => { k = +v; go(); })); go(); },
    move(b) { figure(b, 'Move one column for all', 'Mean chance of 3,000 flights, if all of them get the same value.'); let k = 'hour'; const say = el('<p class="say" role="status"></p>'), S = { hour: 'The chance rises from 8% to 30%, and stops at 17:00. The dashed line is the simple model: it rises until midnight.', before: 'The largest step is between "no late flight yesterday" and "a few". A second one comes at almost 50%.', sight: 'Thick fog is the worst. Then almost nothing changes until 15 km. The step at the end: a really clear day.', dew: 'Dry or cool: no difference. Above 15 degrees the air is warm and wet, and thunderstorms grow.' }, draw = plot(b, 310, w => { const [n, P, X] = MOVE[k], F = frame(w, 310, [Math.min(X[0], P[0][0]), Math.max(X[X.length - 1], P[P.length - 1][0]), X, n], [0, .5, [0, .1, .2, .3, .4, .5], 'chance of being late', v => pc(v)], 44); let d = '', y0 = null; P.forEach(([x, y], i) => { d += (i ? 'L' : 'M') + F.X(x).toFixed(1) + ' ' + F.Y(y).toFixed(1); }); const s = k === 'hour' ? 'M' + Array.from({ length: 35 }, (_, i) => 5 + i / 2).map(h => F.X(h).toFixed(1) + ' ' + F.Y(SIMPLE(h)).toFixed(1)).join('L') : ''; return F.grid + (s ? `<path d="${s}" fill="none" stroke="var(--teal)" stroke-width="2" stroke-dasharray="6 5"/>` : '') + `<path d="${d}" fill="none" stroke="var(--hot)" stroke-width="3"/>` + P.map(([x, y]) => `<circle cx="${F.X(x)}" cy="${F.Y(y)}" r="3.500" fill="var(--hot)"/>`).join(''); }, 'Partial dependence of the boosted trees for one column', true), go = () => { draw(); say.innerHTML = S[k]; }; b.append(say); controls(b, seg('Column', [['hour', 'Hour'], ['before', 'Yesterday'], ['sight', 'Sight'], ['dew', 'Dew point']], k, v => { k = v; go(); })); go(); },
    guilty(b) { figure(b, 'Three flights, three stories', 'What each group of columns adds to the log-odds.'); let k = 0; const v2 = v => (v > 0 ? '+' : '') + fmt(v, 2), say = el('<p class="say" role="status"></p>'), draw = plot(b, 340, w => { const [, P] = WHO[k], n = P.length + 2, h = 300 / n, L = w < 480 ? 100 : 170, X = v => L + (v + 3.7) / 6.4 * (w - L - 44), rows = [['Every flight', 0, BASE]]; let z = BASE; for (const [t, v] of P) { rows.push([t, z, z + v]); z += v; } rows.push(['This flight', 0, z]); const cut = t => w < 480 && t.length > 17 ? t.replace('Airline, airport, distance', 'Airline and route') : t; return `<path d="M${X(0)} 4V${n * h + 8}" stroke="var(--ink)" stroke-dasharray="3 4"/><text x="${X(0)}" y="${n * h + 24}" text-anchor="middle">50%</text>` + rows.map(([t, a, c], i) => { const end = !i || i === n - 1, lo = Math.min(a, c), hi = Math.max(a, c), y = 6 + i * h; return `<text x="0" y="${y + h * .58}" ${end ? 'font-weight="700"' : ''}>${cut(t)}</text><rect x="${X(lo)}" y="${y + 3}" width="${Math.max(2, X(hi) - X(lo))}" height="${h - 9}" rx="3" fill="var(--${end ? 'navy' : c > a ? 'hot' : 'teal'})"/>` + (end ? '' : `<text x="${c > a ? X(hi) + 5 : X(lo) - 5}" y="${y + h * .58}" text-anchor="${c > a ? 'start' : 'end'}">${v2(c - a)}</text>`); }).join(''); }, 'Bars that lead from the average flight to this flight', true), go = () => { draw(); const [t, P, e] = WHO[k], z = BASE + sum(P.map(p => p[1])); say.innerHTML = `${t}. From ${pc(sig(BASE))} (the start) to <b>${pc(sig(z))}</b>. ${e}`; }; b.append(legend([['Pushes up', 'var(--hot)'], ['Pushes down', 'var(--teal)']]), say); controls(b, seg('Flight', [[0, 'Snow'], [1, 'Fog'], [2, 'Clear sky']], 0, v => { k = +v; go(); })); go(); },
    roof(b) { figure(b, 'The roof', 'A product grows by 10 pieces a month. The tree learned 36 months.'); let l = 3; const g = dice(4), S = Array.from({ length: 48 }, (_, i) => 210 + 10 * i + g.int(-22, 22)), say = el('<p class="say" role="status"></p>'), fit = () => { const T = grow(S.slice(0, 36).map((v, i) => [i + 1, v]), 9, l, [0], 1); return S.map((_, i) => walk(T, [i + 1])); }, ln = i => { const n = 36, mx = 18.5, my = sum(S.slice(0, n)) / n, b1 = sum(S.slice(0, n).map((v, j) => (j + 1 - mx) * (v - my))) / sum(Array.from({ length: n }, (_, j) => (j + 1 - mx) ** 2)); return my + b1 * (i + 1 - mx); }, draw = plot(b, 310, w => { const F = frame(w, 310, [0, 48, [0, 12, 24, 36, 48], 'month'], [150, 750, [200, 300, 400, 500, 600, 700], 'pieces'], 42), T = fit(); return F.grid + `<rect x="${F.X(36.5)}" y="${F.Y(750)}" width="${F.X(48) - F.X(36.5)}" height="${F.Y(150) - F.Y(750)}" fill="var(--line)" opacity=".5"/><text x="${F.X(37)}" y="${F.Y(170)}">future</text>` + S.map((v, i) => `<circle cx="${F.X(i + 1)}" cy="${F.Y(v)}" r="3" fill="var(--navy)" opacity="${i < 36 ? 1 : .45}"/>`).join('') + `<path d="M${T.map((v, i) => F.X(i + .5) + ' ' + F.Y(v) + 'L' + F.X(Math.min(48, i + 1.5)) + ' ' + F.Y(v)).join('L')}" fill="none" stroke="var(--hot)" stroke-width="3"/><path d="M${F.X(1)} ${F.Y(ln(0))}L${F.X(48)} ${F.Y(ln(47))}" stroke="var(--teal)" stroke-width="2" stroke-dasharray="6 5"/>`; }, 'Growing sales, a tree that becomes a flat roof, and a line', true), go = () => { draw(); const T = fit(), e = f => sum(S.slice(36).map((v, i) => Math.abs(v - f(36 + i)))) / 12; say.innerHTML = `The tree says <b>${fmt(T[40])}</b> for every future month, and is ${fmt(e(i => T[i]))} pieces wrong on average. The line: ${fmt(e(ln))}. Smaller leaves lift the roof a little, but it stays a roof.`; }; b.append(legend([['Tree', 'var(--hot)'], ['Line', 'var(--teal)'], ['Sales', 'var(--navy)']]), say); controls(b, range('Months in a leaf, at least', { min: 1, max: 12, value: l }, v => { l = v; go(); })); go(); } } }; }
