/* K2: judging a model. Real data: order arrivals of 56 days (data/t6-arrivals.js) and the weekly sales of 500 products (data/s3-demand.js), source `ret`.
   The constants RACE, LAMBDA, GROW, SPLIT, AHEAD, COST and SCREEN were calculated once with numpy; the programs of the lesson give most of them again. */
{ const R = String.raw, { sum, mean } = Stat,
  plain = (x, d = 0) => fmt(x, d).replace(/,/g, '').replace('−', '-'), pc = (x, d = 0) => fmt(x * 100, d) + '%', dot = (a, b) => sum(a.map((v, i) => v * b[i])),
  tab = (h, rows) => `<div class="scroll"><table><thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,
  rnd = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }, bell = r => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r()),
  /* Orders in each half hour from 8:30 to 17:30: one row for each of the 56 days */
  NN = 18, DAYS = Arrive.days.map(d => Array.from({ length: NN }, (_, k) => d.at.filter(m => m >= 510 + 30 * k && m < 540 + 30 * k).length)), MU = DAYS[0].map((_, k) => mean(DAYS.map(d => d[k]))), S2 = mean(MU.map((m, k) => mean(DAYS.map(d => (d[k] - m) ** 2)))),
  XS = Array.from({ length: NN }, (_, i) => -1 + 2 * i / (NN - 1)), FINE = Array.from({ length: 205 }, (_, i) => -1 + 2 * i / 204),
  /* 18 polynomials at right angles on the 18 points (Gram-Schmidt, twice), with their values on a fine grid for the drawing */
  BASE = (() => { const Q = []; for (let d = 0; d < NN; d++) { let a = d ? XS.map((x, i) => x * Q[d - 1].a[i]) : XS.map(() => 1), f = d ? FINE.map((x, i) => x * Q[d - 1].f[i]) : FINE.map(() => 1); for (let twice = 0; twice < 2; twice++) for (const q of Q) { const c = dot(a, q.a); a = a.map((v, i) => v - c * q.a[i]); f = f.map((v, i) => v - c * q.f[i]); } const n = Math.sqrt(dot(a, a)); Q.push({ a: a.map(v => v / n), f: f.map(v => v / n) }); } return Q; })(),
  coef = y => BASE.map(q => dot(q.a, y)), at = (c, d, f) => (f ? FINE : XS).map((_, i) => sum(BASE.slice(0, d + 1).map((q, j) => c[j] * q[f ? 'f' : 'a'][i]))),
  COEF = DAYS.map(coef), CMU = coef(MU), mse = (a, b) => mean(a.map((v, i) => (v - b[i]) ** 2)),
  VARJ = BASE.map((_, j) => { const m = CMU[j]; return mean(COEF.map(c => (c[j] - m) ** 2)); }), BIAS = d => sum(CMU.slice(d + 1).map(v => v * v)) / NN, VAR = (d, n) => sum(VARJ.slice(0, d + 1)) / NN / n, TRAIN = d => mean(COEF.map(c => sum(c.slice(d + 1).map(v => v * v)) / NN)),
  ONE = d => { const f = at(COEF[0], d); return [mse(DAYS[0], f), mean(DAYS.slice(1).map(y => mse(y, f)))]; },
  clock = k => { const m = 510 + 30 * k; return Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0'); },
  /* Weekly sales in logs, and the shrinking experiment: weeks 25 to 27 as the sample, weeks 28 to 43 as the truth */
  LOGS = Real.products.map(p => p.weeks.map(v => Math.log1p(v || 0))), SHR = (() => { const a = LOGS.map(w => w.slice(24, 27)), x = a.map(mean), t = LOGS.map(w => mean(w.slice(27, 43))), m = mean(x), s2 = mean(a.map((v, i) => sum(v.map(u => (u - x[i]) ** 2)) / 2)), v = sum(x.map(u => (u - m) ** 2)) / 499, t2 = v - s2 / 3, c = t2 / (t2 + s2 / 3), err = c => Math.sqrt(mean(x.map((u, i) => (m + c * (u - m) - t[i]) ** 2))); return { x, t, m, s2, t2, c, err }; })(),
  SPLIT = [['The mean of the product', 1.211, 1.468], ['The mean of the product + the mean of the week', 1.186, 1.468], ['The mean of the 4 nearest known weeks', 1.113, 1.321]], AHEAD = [[1, 1.117], [2, 1.166], [4, 1.251], [8, 1.376], [12, 1.496]],
  LAMBDA = [[0, .952, 1.364], [1, .955, 1.306], [10, .993, 1.185], [30, 1.033, 1.148], [100, 1.078, 1.128], [300, 1.115, 1.124], [1000, 1.162, 1.140], [3000, 1.207, 1.171], [10000, 1.264, 1.226]],
  GROW = [[1, 1.120, 1.108, .952, 1.364], [2, 1.114, 1.097, 1.018, 1.234], [4, 1.138, 1.096, 1.092, 1.169], [8, 1.129, 1.098, 1.105, 1.139], [16, 1.104, 1.098, 1.090, 1.125], [24, 1.110, 1.100, 1.101, 1.114]],
  /* Squared error (logs) of each model in the 12 test weeks minus that of the line */
  WEEKS = { mean: [.160, .135, .192, .156, .238, .175, .130, .162, .069, .189, .145, .202], near: [.089, .101, .104, .118, .121, .087, .055, .109, .051, .088, .067, .068], many: [.022, .012, .017, .009, .018, .004, .001, .004, .007, -.001, -.006, .004] },
  FACTOR = [1, 1.5, 2, 2.35, 3, 4], COST = { 'Last week': [98.6, 94.7, 104.4, 115.1, 139.3, 183.2], 'Mean of 12 weeks': [117.7, 96.4, 88.0, 87.2, 92.2, 108.7], 'The line': [114.8, 89.6, 79.1, 77.8, 82.6, 100.1], '90 columns': [104.8, 85.4, 81.5, 83.8, 94.5, 118.8], '100 neighbours': [121.5, 99.0, 88.6, 86.2, 88.9, 102.2] },
  RD = 'import numpy as np\nimport pandas as pd\n', WK = RD + 'w = pd.read_csv("weekly.csv")\nW = w.pivot(index="code", columns="week", values="units").reindex(columns=range(1, 49)).fillna(0).to_numpy()\nL = np.log1p(W)                                          # 500 products, 48 weeks, in logs\n',
  DAY = RD + R`a = pd.read_csv("arrivals.csv")
slot = (a["minute"] - 510) // 30                         # half hours since 8:30
a = a[(slot >= 0) & (slot < 18)].assign(slot=slot)
Y = a.pivot_table(index="day", columns="slot", values="minute", aggfunc="count", fill_value=0).to_numpy()   # 56 days, 18 half hours
x = np.linspace(-1, 1, 18)
`;
Lessons.k2 = { code: 'K2', title: 'Judging a model', cpim: null, lead: 'A model can make no mistake at all on the data that you show it, and be useless on the next day. So how do you know if a model is good? In this lesson you build a trial. You will learn why a model fails in two different ways, how to test it as in real life, which small mistakes make every test lie, and how five models compare on the same 6,000 real forecasts. This lesson has no fashionable method. It decides whether you can trust any of them.', strands: ['data'],
  days: [['The model without mistakes', ['perfect', 'words', 'noise', 'drill1'], 60, 'You will draw a perfect curve through a day, and watch it fail on 55 other days.'],
    ['Two ways to be wrong', ['spag', 'split', 'count', 'sweet', 'drill2'], 75, 'You will split an error into noise, bias and variance, and calculate what each new coefficient costs.'],
    ['Test as in real life', ['shuffle', 'ahead', 'folds', 'drill3'], 60, 'You will see a shuffled test lie, and design tests that look like Monday morning.'],
    ['The future in the table', ['leak', 'screen', 'luck', 'drill4'], 65, 'You will find information that should not be there, and explain 35% of pure nonsense.'],
    ['Better if it is a little wrong', ['pull', 'ridge', 'lambda', 'drill5'], 70, 'You will derive how far to pull an estimate back, and rescue a model with 90 columns.'],
    ['Five models, one job', ['race', 'pair', 'learn', 'drill6'], 65, 'You will run a fair race, and decide whether a small lead is real.'],
    ['Is it worth it?', ['money', 'simple', 'card', 'drill7'], 60, 'You will turn errors into costs, and write one honest page about a model.']],
  sections: [
  /* ================= Part 1 ================= */
  { id: 'perfect', lens: 'data', title: 'One day, one perfect curve', html: R`
<p>K1 ended with a warning: a model can touch every point and still know nothing. In this lesson we take the warning seriously. How do you recognize such a model, and how complicated may a model be? We begin with the most tempting result that exists, an error of zero.</p>
<p>The manager of the order desk wants to know how many orders arrive in each half hour, to have enough people there. You get the data of one day: 1 February 2011, ${sum(DAYS[0])} orders between 8:30 and 17:30. {{ret}} You draw a curve through the 18 numbers and give it to him.</p>
<p>Which curve? Take a polynomial. It has a knob, the <b>degree</b>. Degree 0 is a flat line, 1 is a line, 2 is a parabola with one hill. Each step gives one coefficient more, and the curve may turn once more. Regression (K1) finds the best coefficients for each degree.</p>
<p>Turn the knob up slowly in the figure. Say at which degree you would stop, if you had only this one day.</p>
<div data-fig="curve"></div>
<p>With 18 coefficients for 18 points, the curve hits every point. The error is exactly 0. Then come the other 55 days, up to 19 April:</p>
${tab(['Degree', 'Coefficients', 'Error on 1 February', 'Error on the 55 other days'], [0, 2, 5, 9, 17].map(d => { const [a, b] = ONE(d); return [d, d + 1, fmt(a, 2), d === 2 || d === 17 ? `<b>${fmt(b, 2)}</b>` : fmt(b, 2)]; }))}
<p>The error is the mean squared difference, in orders². The first column always goes down. The second one goes down, and then up again. <b>The model without mistakes is the worst of all.</b> Even the flat line is better.</p>
<div data-ask="0"></div>
<div data-run="0"></div>` },
  { id: 'words', lens: 'data', title: 'Known data, new data', html: R`
<p>The curve of degree 17 has not learned how a day in the shop looks. It has learned this one Tuesday by heart, with every accident: somebody had a coffee at 10:15, so three orders came later.</p>
<p>We need words for this, because you will speak about it every day from now on. There are two kinds of data and two kinds of failure:</p>
<ul><li>[[training data::The data from which the model takes its coefficients]]: here, 1 February.</li><li>[[test data::Data that the model has not used in any way. They are only for judging it]]: here, the 55 other days.</li><li><b>Overfitting</b>: a very small error in training, a much larger one in the test. You met this in S6. The model learned the noise.</li><li>[[underfitting::The model is too simple. It misses a pattern that is really there, so the error is large on known and on new data]]: both errors are large. The flat line does not know that the desk is quiet at 8:30.</li></ul>
<p>So one sentence replaces all the praise for a "perfect fit": <b>only the error on new data counts.</b> The error on the training data answers another question: how well can the model remember?</p>
<div data-ask="1"></div>` },
  { id: 'noise', lens: 'math', title: 'Why does nonsense help?', html: R`
<p>We have seen that a flexible model learns noise. Can we say how much? This matters, because otherwise you will be impressed by any $R^2$.</p>
<p>In K1, columns of random numbers made $R^2$ go up. Now you can calculate by how much. Remember the picture: the prediction is a shadow on the plane of the columns, and the residual stands at a right angle on this plane.</p>
<p>You have $n$ rows. Take away the mean, and the target lives in $n - 1$ directions. A column of random numbers points in a random direction. There is no reason why one direction should catch more than another one. So each nonsense column catches, on average, one of these $n - 1$ equal parts of the variation:</p>
$$\boxed{\;\text{average } R^2 \text{ of } k \text{ nonsense columns} = \frac{k}{n - 1}\;}$$
${tab(['Rows', '1 column', '5 columns', '10 columns', '15 columns'], [16, 52, 200].map(n => [n, ...[1, 5, 10, 15].map(k => pc(k / (n - 1), k / (n - 1) < .1 ? 1 : 0))]))}
<p>With 16 weeks and 15 columns, $R^2$ is 100%, whatever the columns contain. The [[adjusted R²::R² with a punishment for every column. For nonsense columns it is 0 on average]] corrects for this. It compares variances per free direction:</p>
$$R^2_{\text{adj}} = 1 - (1 - R^2)\,\frac{n - 1}{n - k - 1}$$
<p>But a formula cannot protect you from yourself. In 1983, David Freedman filled a table with random numbers, kept the columns that looked useful, and calculated again. The second model looked good in all the usual tests. It was made of nothing. {{frd}}</p>
<div data-ask="2"></div>` },
  { id: 'drill1', lens: 'math', title: 'Practice: known and new', html: R`<div data-drills="0-4"></div>` },
  /* ================= Part 2 ================= */
  { id: 'spag', lens: 'data', title: 'Fifteen teams, fifteen curves', html: R`
<p>The nonsense columns caught noise because there were many of them. The curve of degree 17 has nothing but useful columns, and it fails, too. Why does a complicated model fail? A trick helps you to see it: imagine that not one team, but fifteen teams get this task. Each one gets <b>another day</b> as its training data. Everything else is the same.</p>
<div data-fig="teams"></div>
<p>Look at degree 0 first, and then at 17. In each picture, ask two questions. Do the teams agree with each other? And are they right on average?</p>
<p>You find opposite answers at the two ends.</p>
<p>With <b>degree 0</b>, the teams almost agree. And they are all wrong in the same places: too high in the morning, too low at noon. More teams would not help. With <b>degree 17</b>, the teams are right <b>on average</b>. But each single curve is wild. And you are not the average of fifteen teams. You are one of them.</p>
<p>So there are two ways to be wrong. A model can be too stiff to see the truth. This is called [[bias::The systematic error of a method: the difference between its average prediction and the truth. T10 used the same word for an estimate]]. Or it can move too much with the accidents of its data. This is called [[variance of a model::How much the prediction changes when the model gets other training data of the same kind]].</p>
<div data-ask="3"></div>` },
  { id: 'split', lens: 'math', title: 'Three parts, exactly', html: R`
<p>This is more than a picture. The error splits into exactly these parts. Look at one half hour. The true average is $f$. On a new day, the number of orders is $y = f + \varepsilon$. The noise $\varepsilon$ has the mean 0 and the variance $\sigma^2$. Your model says $\hat y$. This depends on the training data, so it is random too. Its average over all teams is $m$. Now add and take away $f$ and $m$:</p>
$$y - \hat y = \underbrace{\varepsilon}_{\text{noise}} + \underbrace{(f - m)}_{\text{fixed}} + \underbrace{(m - \hat y)}_{\text{luck of the team}}$$
<p>Square it and take the average. There are three squares and three mixed terms. All mixed terms are 0: $\varepsilon$ and $m - \hat y$ both have the average 0, and the new day knows nothing about the training day, so they are independent (T5). What stays:</p>
$$\boxed{\;E(y - \hat y)^2 = \sigma^2 + \underbrace{(f - m)^2}_{\text{bias}^2} + \underbrace{\operatorname{Var}(\hat y)}_{\text{variance}}\;}$$
<p>The first part belongs to the world. No model can remove it. The other two belong to you, and usually one goes up when the other goes down. In 1992, Geman, Bienenstock and Doursat called this the bias/variance <b>dilemma</b>, in a famous paper about neural networks. {{gem}}</p>
<div data-ask="4"></div>` },
  { id: 'count', lens: 'math', title: 'What does one coefficient cost?', html: R`
<p>The variance is the price of flexibility. How high is it? Count directions again. The noise of a day is a list of $n = 18$ numbers. Each has the variance $\sigma^2$. So on average, the noise has the squared length $18\sigma^2$, with $\sigma^2$ in every direction. A model with $p$ coefficients is a plane with $p$ directions, and its shadow <b>catches the noise in all of them</b>. Per point:</p>
$$\text{variance} = \frac{p}{n}\,\sigma^2 \qquad\text{each new coefficient costs } \frac{\sigma^2}{n}$$
<p>It does not matter if the coefficient is useful. You always pay. A useful one brings back more, because the bias falls.</p>
<p>In training, the noise that the model caught has disappeared from the residuals. On a new day, it comes back as an error:</p>
$$\text{training: } \sigma^2\left(1 - \frac{p}{n}\right) + \text{bias}^2 \qquad\qquad \text{new day: } \sigma^2\left(1 + \frac{p}{n}\right) + \text{bias}^2$$
<p>Does this work with real orders? Here every one of the 56 days was the training day once:</p>
${tab(['Degree', '$p$', 'Variance, formula', 'Variance, measured', 'Training error', 'Error on a new day'], [0, 2, 5, 9, 17].map(d => [d, d + 1, fmt((d + 1) / NN * S2, 2), fmt(VAR(d, 1), 2), fmt(TRAIN(d), 2), fmt(S2 + BIAS(d) + VAR(d, 1), 2)]))}
<p>The real noise is not the same in every half hour, so the formula is not exact. But it is close. If the bias is small, you can even guess the error on new data without having any. Divide the two formulas:</p>
$$\text{error on new data} \approx \text{training error} \cdot \frac{n + p}{n - p}$$
<p>For the parabola: $${fmt(TRAIN(2), 2)} \cdot \frac{21}{15} = ${fmt(TRAIN(2) * 21 / 15, 2)}$. Measured: ${fmt(S2 + BIAS(2) + VAR(2, 1), 2)}. Akaike published this idea in 1969, and his famous criterion, the AIC, grew out of it. {{aka}}</p>
<div data-ask="5"></div>` },
  { id: 'sweet', lens: 'data', title: 'How complicated may it be?', html: R`
<p>Each coefficient costs the same, and the first ones bring more than the later ones. So there must be a point where the next one does not pay any more. Choose how many days you have for training, and look for the lowest point.</p>
<div data-fig="parts"></div>
<p>With one to five days, the parabola wins. With ten days or more, degree 15 wins. The shop did not become more complicated. <b>You can afford more.</b> With $k$ training days, the variance is divided by $k$, and the bias stays as it is.</p>
<p>Three rules follow, and they are not only true for curves through a day. You will meet them again with trees and with every other method of this course:</p>
<ul><li>There is no best model. There is a best model <b>for this amount of data</b>.</li><li>More data help a flexible model a lot, and a stiff model almost not at all.</li><li>You find the lowest point only with data that the model has not seen.</li></ul>
<div data-run="1"></div>` },
  { id: 'drill2', lens: 'math', title: 'Practice: bias and variance', html: R`<div data-drills="5-9"></div>` },
  /* ================= Part 3 ================= */
  { id: 'shuffle', lens: 'data', title: 'A shuffled test lies', html: R`
<p>The most important sentence of this lesson is short: only the error on new data counts. But what is "new"? Nearly everybody believes that he knows, and many are wrong.</p>
<p>The most common recipe for a test: mix all rows, put 25% aside, train on the rest. Let us do it with 500 products in 48 weeks, 24,000 numbers. The task: predict the sales of a product in a week. We work with $\ln(\text{units} + 1)$, because the products differ by a factor of 1,000. The error is the root of the mean squared error (RMSE).</p>
${tab(['Model', 'Test on a random quarter', 'Test on the last 12 weeks'], SPLIT.map(([n, a, b]) => [n, fmt(a, 3), `<b>${fmt(b, 3)}</b>`]))}
<p>Two things are wrong with the first column.</p>
<p><b>It is too friendly.</b> In a shuffled test, the model must guess week 30, and it knows weeks 29 and 31. This is not a forecast. It is filling a hole. On Monday morning, nobody gives you next week.</p>
<p><b>It gives a wrong ranking.</b> The second model knows if a week was good for all products, because 375 other products of that week are in its training data. This seems to help. But for a week that has not happened, it knows nothing. In the honest test, the advantage is not smaller. It is zero.</p>
<blockquote>The rule: the test must be as hard as real life. Whatever is unknown on the day of the decision must be unknown in the test.</blockquote>
<div data-ask="6"></div>
<div data-run="2"></div>` },
  { id: 'ahead', lens: 'sc', title: 'As far ahead as your supplier', html: R`
<p>Now apply the rule to our own test. Was the test on the last 12 weeks fair? It asks for week 48 on the last day of week 36. If your supplier needs one week, this is too hard. Step forward week by week, as in S6, and the error of the four-week mean depends on the distance:</p>
${tab(['Weeks ahead', ...AHEAD.map(a => a[0])], [['RMSE', ...AHEAD.map(a => fmt(a[1], 3))]])}
<p>So "How good is your forecast?" has no answer without "How far ahead?". The distance comes from the business: it is the time until you can react. For goods from another continent it can be 12 weeks.</p>
<p>The distance also cuts your training data. You stand at the end of week $t$ and forecast week $t + h$. Your training rows are pairs: what was known, and what happened $h$ weeks later. The last pair that you may use has its result in week $t$. So what it knew is from week $t - h$. Between the last known week of the training and the test there is a gap:</p>
<div data-fig="schemes"></div>
<p>If the data have $T$ weeks, the first forecast is made at the end of week $a$, and you look $h$ weeks ahead, then you get $T - a - h + 1$ tests.</p>
<div data-ask="7"></div>` },
  { id: 'folds', lens: 'data', title: 'What will be new?', html: R`
<p>Is shuffling always wrong, then? No. If the rows have no order in time, the shuffled test is fine, and you can use the data better. Cut the rows into $k$ parts, called folds. Train on $k - 1$ of them, test on the last one, and go around until every fold was the test once. This is [[cross-validation::Cut the data into k parts. Each part is the test once, while the others are the training data. The k errors are averaged]]. Every row is tested once, and used for training $k - 1$ times.</p>
<p>In general, ask one question before you cut: <b>what will be new when the model is used?</b></p>
${tab(['The model will meet', 'So the test must have', 'How to cut'], [['The next weeks of known products', 'Later weeks', 'By time, step by step'], ['New customers', 'Customers that are not in the training data', 'Whole customers, never single orders'], ['A new warehouse', 'A warehouse that is not in the training data', 'Leave one warehouse out, and go around'], ['More boxes from the same line on the same day', 'Other boxes', 'Shuffled, cross-validation']])}
<p>The second line is the one that people forget. If a customer has 40 orders and 30 of them are in the training data, the model does not need to understand anything. It recognizes the customer.</p>
<div data-ask="8"></div>` },
  { id: 'drill3', lens: 'math', title: 'Practice: cut the data', html: R`<div data-drills="10-14"></div>` },
  /* ================= Part 4 ================= */
  { id: 'leak', lens: 'sc', title: 'Too good to be true', html: R`
<p>Suppose that your test is cut correctly. One more thing can spoil it, and it sits in the columns and not in the rows.</p>
<p>A student predicts which deliveries will be late. He gets 97% right on test data, cut by time, everything correct. One of his columns is "number of phone calls about this order". Customers call <b>because</b> the delivery is late.</p>
<p>This is [[leakage::Information gets into the training or into the columns that will not exist at the moment of the prediction]]. The column is in the table today, but on the morning when you need the prediction, it is empty. Typical cases in a supply chain:</p>
${tab(['Column', 'Why it is a leak'], [['Weight on the invoice', 'The invoice is written after the delivery'], ['Status "closed by the claims team"', 'Exists only if something went wrong'], ['Sales of the product in this year', 'Contains the weeks that you want to predict'], ['Values filled with the mean of the column', 'The mean was calculated with the test weeks'], ['The same order twice', 'One copy is in training, the other in the test']])}
<p>This is not a beginner's mistake. Kapoor and Narayanan collected reviews from 17 fields of science and found leakage in at least 294 published papers. In their own example, the prediction of civil wars, the complex models were no better than an old, simple one after the errors were corrected. {{lkg}}</p>
<p>Go through all columns with one question: <b>was this number in the system at the moment of the decision?</b> Not "for which day is it", but "when was it written". And if a result is much better than you expected, do not celebrate. Look for the leak.</p>
<div data-ask="9"></div>` },
  { id: 'screen', lens: 'data', title: 'Explain nonsense with nonsense', html: R`
<p>Some leaks are invisible in the columns. Here is the most dangerous one. You have 52 weeks of sales, and 500 columns that could explain them: weather, prices, holidays, searches on the internet. Too many. So you first take the 10 columns with the highest correlation. Then you do a clean cross-validation with these 10. What can go wrong?</p>
<p>Let us try it with a target and 500 columns that are <b>all random numbers</b>. The truth is that nothing can be predicted, and the honest $R^2$ is 0 or less.</p>
${tab(['What was done', '$R^2$, average of 20 tries'], [['The 10 best columns, error on the training data', '63%'], ['The 10 best columns of <b>all</b> weeks, then cross-validation', '<b>35%</b>'], ['Cross-validation, and in each round the 10 best columns of the <b>training</b> weeks', '−41%']])}
<p>In the second line, the test weeks had already helped to choose the columns. The model never saw them, but you did, and you told it. A negative $R^2$ means: worse than always saying the mean. That is the honest answer.</p>
<blockquote>Everything that looks at the target belongs inside the training part: choosing columns, removing outliers, choosing logs or not.</blockquote>
<div data-ask="10"></div>
<div data-run="3"></div>` },
  { id: 'luck', lens: 'math', title: 'The best of nineteen monkeys', html: R`
<p>There is a last leak, and you cannot avoid it completely. Each time you look at the test and change something, you learn a little about the test. After 100 tries, you have chosen the model that fits the accidents of the test.</p>
<p>How strong is this? Take $m$ models that are all equally bad. Give each one a rank between 0 (the best possible luck) and 1 (the worst). For a useless model, every rank is equally likely. The best of the $m$ is above $x$ only if all of them are, so $P(\text{best} > x) = (1 - x)^m$. In T9 you saw that the average is the area under this curve:</p>
$$E(\text{best}) = \int_0^1 (1 - x)^m\,dx = \frac{1}{m + 1}$$
<p>The best of 19 useless models is, on average, among the top 5%. Nobody has to cheat for this. Try it with columns of noise:</p>
<div data-fig="luck"></div>
<p>The answer is a third set of data:</p>
${tab(['Data', 'What for', 'How often'], [['Training', 'Find the coefficients', 'As often as you like'], ['[[validation data::Data for choosing between models and settings. They get used up slowly, because you choose with them]]', 'Choose the model, the columns, the settings', 'Often. But the winner looks better than it is'], ['Test', 'Say how good the chosen model is', '<b>Once</b>, at the end']])}
<p>Cawley and Talbot showed that this second kind of overfitting is often as large as the differences between the methods that people compare. {{caw}} So the prize in many competitions goes to luck.</p>
<div data-ask="11"></div>` },
  { id: 'drill4', lens: 'math', title: 'Practice: leaks and luck', html: R`<div data-drills="15-19"></div>` },
  /* ================= Part 5 ================= */
  { id: 'pull', lens: 'math', title: 'Do not believe the extremes', html: R`
<p>You can judge a model honestly now. Can you also make a better one? Part 2 has given you a hint. If the variance is the problem, then a method that moves less could be better, even if it is wrong on purpose.</p>
<p>You need the normal sales level of each of the 500 products, and you have only three weeks. The obvious estimate is the mean of these three weeks. It has no bias. Can you do better?</p>
<p>Yes, and with a very simple trick: <b>pull every product a little towards the mean of all products.</b> Let $\bar x$ be the mean of the product, and $M$ the mean of all products. The new estimate is $M + c\,(\bar x - M)$ with a $c$ below 1. Move the slider. The error is measured with the 16 weeks after that.</p>
<div data-fig="pull"></div>
<p>How far? Let the true levels differ between the products with the variance $\tau^2$ ("tau"). The noise in the mean of $n$ weeks has the variance $\sigma^2/n$. If you pull with $c$, you make two errors. You move the true level by the part $1 - c$, which gives a bias. And you keep the part $c$ of the noise:</p>
$$\text{error}(c) = (1 - c)^2\,\tau^2 + c^2\,\frac{\sigma^2}{n}$$
<p>A parabola in $c$. T8: derivative 0.</p>
$$-2(1 - c)\,\tau^2 + 2c\,\frac{\sigma^2}{n} = 0 \quad\Rightarrow\quad \boxed{\;c = \frac{\tau^2}{\tau^2 + \sigma^2/n}\;}$$
<p>Read it: how much of the differences that you see is real? Here $\sigma^2 = ${fmt(SHR.s2, 2)}$ and $\tau^2 = ${fmt(SHR.t2, 2)}$, so $c = ${fmt(SHR.t2, 2)}/(${fmt(SHR.t2, 2)} + ${fmt(SHR.s2 / 3, 2)}) = ${fmt(SHR.c, 2)}$. The error falls from ${fmt(SHR.err(1), 3)} to ${fmt(SHR.err(SHR.c), 3)}, for one multiplication. It is the end of K1 again: a product with three wonderful weeks will be more normal soon. Now test the edges. With very many weeks, $\sigma^2/n$ disappears, $c$ becomes 1, and you believe the product. If all products were equal, $\tau^2 = 0$, then $c = 0$, and you believe only the mean of all.</p>
<div data-ask="12"></div>
<div data-run="4"></div>` },
  { id: 'ridge', lens: 'math', title: 'A price for large slopes', html: R`
<p>For 500 means, we could pull each one with the same hand. A regression has slopes and not means. The same idea works there, too. Least squares looks only at the residuals. It will take a slope of +40 for one column and −39 for its twin if this removes a little error. So put a price on large slopes:</p>
$$\text{make small:}\quad \sum_i e_i^2 + \lambda \sum_j b_j^2$$
<p>This is [[ridge regression::Least squares with a price on the squares of the slopes. The slopes become smaller and calmer]], published by Hoerl and Kennard in 1970. {{hkr}} The number $\lambda \ge 0$ ("lambda") is the price. Set the gradient to 0, as in K1. The new term has the gradient $2\lambda\beta$, so:</p>
$$(X^TX + \lambda I)\,\beta = X^Ty$$
<p>The only change is a small number added on the diagonal. With one column, you see what it does:</p>
$$b = \frac{\sum x_i y_i}{\sum x_i^2 + \lambda} = b_{\text{least squares}} \cdot \frac{S}{S + \lambda}, \qquad S = \sum x_i^2$$
<p>This is the factor $c$ again: the slope is pulled towards 0. If the data say a lot ($S$ is large), it moves little. If they say little, it moves a lot.</p>
<p>And it always has a solution. For any vector $z$ that is not 0, $z^T(X^TX + \lambda I)z = |Xz|^2 + \lambda|z|^2 > 0$. So the matrix cannot send a vector to 0, and it can be inverted, even with more columns than rows. (Such a matrix makes a bowl, T14.)</p>
<p>Two rules of the craft. First give all columns the same standard deviation. Else a price in dollars is punished less than the same price in VND. And do not punish the intercept: nobody wants to pull the sales towards 0.</p>
<div data-ask="13"></div>` },
  { id: 'lambda', lens: 'data', title: 'Turn the knob', html: R`
<p>Let us make a mess and repair it. The task: next week's sales, in logs, from the last 12 weeks. From these 12 columns we also make all squares and all products of two columns: 90 columns. And we train on a single week, 500 rows.</p>
<div data-fig="knob"></div>
<p>At $\lambda = 0$, the training error is the smallest and the test error the largest. With $\lambda = 300$, the test error falls from 1.364 to 1.124. Then it rises again: now everything is pulled too far. This is the picture of the bias and the variance once more, and $\lambda$ is the knob, as the degree was before.</p>
<p>The plain line with 12 columns has a test error of <b>${fmt(GROW[0][2], 3)}</b>. So ridge repaired a bad idea, but a simple idea was still better.</p>
<p>How do you find the best $\lambda$? <b>Not with the test.</b> Try 1, 3, 10, 30, … on validation weeks, take the winner, and open the test once. A step of 3 is fine, because the curve is flat near its lowest point.</p>
<p>Almost every method has such a knob: the number of neighbours, the depth of a tree (K4), the steps of the gradient descent (T14). They all do the same: they trade bias for variance.</p>
<div data-ask="14"></div>` },
  { id: 'drill5', lens: 'math', title: 'Practice: pull back', html: R`<div data-drills="20-24"></div>` },
  /* ================= Part 6 ================= */
  { id: 'race', lens: 'data', title: 'Five models at the start', html: R`
<p>You have all rules for an honest comparison, so it is time for one. The task: at the end of each week, forecast the next week for 500 products. Weeks 31 to 36 are for validation: there we chose $\lambda = 1{,}000$ and 100 neighbours. Weeks 37 to 48 are the test, 6,000 forecasts. Each week, every model may learn from all weeks before.</p>
<ul><li><b>Last week.</b> The next week will be like this one. No coefficient at all.</li><li><b>Mean of 12.</b> The mean of the last 12 weeks.</li><li><b>The line.</b> Regression with 12 columns, one for each of the last weeks.</li><li><b>90 columns.</b> With all squares and products, and ridge.</li><li><b>[[nearest neighbours::To predict a case, find the k most similar cases in the training data and take the mean of their results]].</b> Find the 100 most similar histories of 12 weeks, of any product, and take the mean of what came next.</li></ul>
${tab(['Model', 'RMSE in the test', 'Explained share $R^2$'], [['Last week', '1.328', '49%'], ['Mean of 12', '1.164', '61%'], ['<b>The line</b>', '<b>1.092</b>', '<b>65%</b>'], ['90 columns', '1.095', '65%'], ['100 neighbours', '1.131', '63%']])}
<p>The oldest real model wins. And what about a <b>single</b> neighbour? It remembers everything: its training error is 0.22 (not 0, because some products have the same history and different results). In the test it has 1.545, worse than all others. Never trust a good memory.</p>
<p>Do not forget how hard this is. An error of 1.09 in logs is a factor of $e^{1.09} \approx 3$. One product in one week is mostly luck. No model can remove $\sigma^2$.</p>
<div data-ask="15"></div>` },
  { id: 'pair', lens: 'math', title: 'Is the lead real?', html: R`
<p>1.092 against 1.095. Would the line win again in the next 12 weeks? T11 has the tool: compare in pairs. Both models had the same product and the same week, so take the difference of their squared errors. Most of the noise hits both and disappears.</p>
<p>But how many observations are these? Not 6,000. A strange week makes hundreds of products strange together. You saw this in T10: 740 flights were worth only 104. So take the mean of each week. You have 12 numbers:</p>
<div data-fig="weeks"></div>
<p>The mean difference and its standard error, $s/\sqrt{12}$, give the usual interval:</p>
${tab(['Compared with the line', 'Mean difference', '± 2 standard errors', 'What it means'], [['Mean of 12', '0.163', '0.025', 'Clearly worse, in every single week'], ['100 neighbours', '0.088', '0.014', 'Clearly worse'], ['90 columns', '0.008', '0.005', 'A little worse. But this is less than 1% of the squared error, which is 1.19']])}
<p>Economists know this as the test of Diebold and Mariano. {{dbm}} Look at the last line. The difference is probably real, and it is <b>too small to matter</b>. "Significant" and "important" are two questions.</p>
<div data-ask="16"></div>
<div data-run="5"></div>` },
  { id: 'learn', lens: 'data', title: 'Would more data help?', html: R`
<p>The race is decided. Everybody in the room will now say the same thing: "We need more data!" Do we? This question costs money: more data, more sensors, more months of waiting. You can answer it before you pay. Train with a part of the data, then with more, and look at both errors:</p>
${tab(['Weeks of training', 'Line: training', 'Line: test', '90 columns, no ridge: training', '90 columns: test'], GROW.map(([k, a, b, c, d]) => [k, fmt(a, 2), `<b>${fmt(b, 2)}</b>`, fmt(c, 2), `<b>${fmt(d, 2)}</b>`]))}
<p>For the line, the two errors were close after a single week (500 rows, 13 coefficients). More data bring nothing. For the 90 columns there is a gap, and it closes slowly. This table (or its picture) is called a [[learning curve::Training error and test error for a growing amount of training data. It shows whether more data will help]]. It tells you what to do:</p>
${tab(['What you see', 'What is wrong', 'What helps', 'What does not help'], [['Training error small, test error much larger', 'Too much variance', 'More data, fewer columns, a larger $\\lambda$', 'A more flexible model'], ['Both large and close together', 'Too much bias, or pure noise', 'Better columns: prices, promotions, stock', 'More rows of the same kind']])}
<p>Our line is in the second row. It knows only old sales. If a promotion is planned for next week, no history of sales can tell you. One phone call to the marketing team is worth more than a neural network.</p>
<div data-ask="17"></div>` },
  { id: 'drill6', lens: 'math', title: 'Practice: compare models', html: R`<div data-drills="25-28"></div>` },
  /* ================= Part 7 ================= */
  { id: 'money', lens: 'sc', title: 'From error to money', html: R`
<p>We have judged everything by the RMSE, and we have not asked why. Nobody pays you for a small RMSE. The shop orders goods with your forecast. Say each missing piece costs 4, and each piece that is left at the end of the week costs 1. You know from S8 what follows: do not order the forecast. Order more, up to a point where the demand stays below in 80% of the cases.</p>
<p>A simple way: multiply every forecast by the same safety factor. This is the cost per product and week in the 12 test weeks:</p>
${tab(['Model', ...FACTOR.map(f => 'Factor ' + f)], Object.entries(COST).map(([n, c]) => [n, ...c.map(v => v === Math.min(...c) ? `<b>${fmt(v, 0)}</b>` : fmt(v, 0))]))}
<p>Read the table twice, once along the rows and once along the columns.</p>
<p>Take the best number of each row. With good factors, the line costs 78 and the worst model 95. A better forecast saves 18%. Now look down the columns. The best model with the factor 1 costs 115. The <b>worst</b> model with the factor 1.5 costs 95. A good decision with a bad forecast beats a bad decision with a good forecast.</p>
<p>The factor is a setting, so it must be chosen on the validation weeks too. For the line, these weeks said 2.35.</p>
<div data-ask="18"></div>` },
  { id: 'simple', lens: 'tech', title: 'Half a percent better, ten times the work', html: R`
<p>The 90 columns and the line are equally good. Which one do you take? David Hand, a statistician, looked at many comparisons of methods. Simple methods are typically almost as good as the best ones, and the small lead of the complex method is often smaller than other uncertainties: the world changes, the costs are not known exactly, the test was not quite like real life. He called it "the illusion of progress". {{hnd}}</p>
<p>A complex model costs more every day after the first one:</p>
${tab(['', 'The line', '100 neighbours'], [['To make a forecast, you need', '13 numbers', 'All the old data, and a search through them'], ['Why was it 40?', '"Because the last three weeks were 50, 45 and 38"', '"Because 100 other histories were similar"'], ['When a week of data is missing', 'You see it in the result', 'It finds other neighbours and says nothing'], ['A colleague can repair it', 'Yes', 'Perhaps']])}
<p>So go from simple to complex, and make each step pay: first a rule without a model ("last week"), then a line, then more. Stop when the next step does not pay for its work. If you skip the first step, you will not even notice that your model is worse than doing nothing.</p>
<div data-ask="19"></div>` },
  { id: 'card', lens: 'sc', title: 'One honest page', html: R`
<p>A model goes to people who did not build it. Give them one page. If you cannot fill a line, the model is not ready.</p>
${tab(['Line', 'For our forecast'], [['Decision', 'Weekly order of 500 products, one week ahead'], ['Data', 'Sales of weeks 1 to 48, 2011. Returns not included. A week without stock looks like a week without demand (S3)'], ['Test', 'Weeks 37 to 48, step by step. Never used to choose anything'], ['Simple rule to beat', 'Mean of 12 weeks: 1.164'], ['Result', '1.092, better in 12 of 12 weeks. Cost 78 and not 87 with the same factor'], ['Checked for leaks', 'All columns are sales of finished weeks'], ['Weak points', 'New products, promotions, the weeks before Christmas'], ['Stop using it if', 'The error of 4 weeks together is higher than that of the simple rule'], ['Owner', 'A name, not a department']])}
<p>The line "weak points" makes people trust you. And "stop using it if" is the beginning of K9, where models live for years.</p>
<div data-essay="0"></div>
<div data-essay="1"></div>
<div data-essay="2"></div>
<div data-ask="20"></div>` },
  { id: 'drill7', lens: 'math', title: 'Practice: costs and decisions', html: R`<div data-drills="29-31"></div>` }],
  mine: [[R`Explain it`, R`Explain with a student who learns the answers of last year's exam by heart why a model without mistakes can be the worst one. What is the new exam in your example, and what would a fair test look like?`], [R`Use it`, R`Your grade in one exam, the sales of one week, the time of one trip: choose such a single result and pull it towards the normal value. How far do you go, and what would make you go less far?`], [R`Doubt it`, R`A colleague reports 97% correct predictions. Write down the first three things that you look for, and say why the size of the number makes you more suspicious and not less.`]],
  asks: [
    { q: 'Which model would you use to plan the next day?', opts: [['The parabola, degree 2', 'It has the smallest error on days that it has not seen.'], ['Degree 17, because its error is 0', 'This 0 is about yesterday. On the other days it is the worst.'], ['Degree 9, as a compromise', 'Half of a mistake is still a mistake. Look at the last column of the table.']] },
    { q: 'Training error 40, test error 42. The simple rule "like last week" has 25. What is wrong?', opts: [['Underfitting: the model misses something real', 'Both errors are large and close together. A simple rule shows that more is possible.'], ['Overfitting', 'Then the training error would be much smaller than the test error.'], ['Nothing, both errors are nearly equal', 'Equal is not the same as good.']] },
    { q: 'You have 41 weeks, and a colleague adds 8 columns that are pure nonsense. How large is $R^2$ on average, in percent?', num: 20, tol: .1, hint: '$k/(n - 1)$', why: '$8/40 = 20\\%$. So an $R^2$ of 20% is no news here.' },
    { q: 'Fifteen teams train the same method on different days. All curves are nearly the same, and all are far from the truth. What do you see?', opts: [['High bias, low variance', 'The method is stiff. More data will not help.'], ['Low bias, high variance', 'Then the curves would be different from each other.'], ['Noise', 'Noise belongs to the days, not to the curves.']] },
    { q: 'At one point the truth is 10, and the noise has the variance 4. The predictions of the method have the mean 8 and the variance 3. What is the expected squared error on a new observation?', num: 11, tol: .01, hint: 'Noise + bias² + variance.', why: '$4 + (10 - 8)^2 + 3 = 11$' },
    { q: 'A model has $p = 10$ coefficients and $n = 50$ rows. The training error (mean square) is 80. The bias is small. What error do you expect on new data?', num: 120, tol: .1, hint: '$\\cdot \\frac{n + p}{n - p}$', why: '$80 \\cdot 60/40 = 120$. Half as much again.' },
    { q: 'A colleague predicts the temperature of a truck for each minute. He tests on a random 20% of the minutes: almost no error. Why?', opts: [['The minutes before and after each test minute are in the training data', 'The model only fills small holes. For the next trip, it must do something else.'], ['The model is excellent', 'Perhaps. But this test cannot show it.'], ['20% is too small', 'With thousands of minutes, 20% is a lot.']] },
    { q: 'You have 48 weeks. The first forecast is made at the end of week 30, for 4 weeks ahead. How many tests do you get?', num: 15, tol: .01, hint: '$T - a - h + 1$', why: 'You forecast weeks 34 to 48. These are 15.' },
    { q: 'A model shall predict how much a <b>new</b> customer will buy. How do you make the test?', opts: [['Put all rows of some customers aside', 'In the test, the model must meet strangers, as in real life.'], ['Put 20% of all orders aside', 'Then most customers are known, and the model recognizes them.'], ['Put the last order of each customer aside', 'Again, every customer is known.']] },
    { q: 'You predict on Monday which parts will be missing on Friday. Which column is a leak?', opts: [['"Number of express deliveries this week"', 'Express deliveries are ordered because parts are missing. On Monday the week is still empty.'], ['"Stock on Monday morning"', 'You know it on Monday morning.'], ['"Late deliveries of this supplier last year"', 'It is old and written down.']] },
    { q: 'In which order is the work correct?', opts: [['Cut the data, choose the columns with the training part, test', 'The test part has no influence on anything.'], ['Choose the columns, cut the data, test', 'The test weeks helped to choose.'], ['Cut the data, choose the columns with all rows, test', 'The cut came first, but nobody respected it.']] },
    { q: 'You compare 9 models that are all equally good on a validation set. On average, where does the winner stand among all possible results of such a model? (In percent from the top.)', num: 10, tol: .01, hint: '$1/(m + 1)$', why: '$1/10$: the winner looks like one of the best 10%, by luck alone.' },
    { q: 'The noise is large, and you have only one week per product. What happens to $c$?', opts: [['It is small: believe the mean of all products more', 'If $\\sigma^2/n$ is large, most of the differences that you see are luck.'], ['It is near 1', 'This is so when you have a lot of data or little noise.'], ['It is negative', 'Both variances are positive, so $c$ lies between 0 and 1.']] },
    { q: 'One column with $\\sum x_i y_i = 60$ and $\\sum x_i^2 = 20$. What is the ridge slope for $\\lambda = 10$?', num: 2, tol: .001, hint: '$60/(20 + 10)$', why: 'Least squares gives 3. Ridge pulls it to 2, with the factor $20/30$.' },
    { q: 'What happens for a very, very large $\\lambda$?', opts: [['All slopes go to 0, and the model always says the mean', 'High bias, no variance. It is the flat line of part 1.'], ['The model fits the training data perfectly', 'This is the other end, $\\lambda = 0$ with many columns.'], ['The slopes become very large', 'Large slopes are now extremely expensive.']] },
    { q: 'Why is the training error of the model with 1 neighbour almost 0?', opts: [['The nearest neighbour of a training row is the row itself', 'It looks up the answer. This says nothing about new rows.'], ['The products are very similar', 'Then the test error would be small too.'], ['The data have no noise', 'The test error of 1.545 says something else.']] },
    { q: 'Model A has a smaller error than B in 6,000 forecasts of 500 products in 12 weeks. How many independent observations do you use for the standard error, to be careful?', num: 12, tol: .01, hint: 'What makes many products strange at the same time?', why: 'The weeks. All products of one week share holidays, weather and campaigns.' },
    { q: 'Your model has a training error of 1.10 and a test error of 1.12. The boss offers to buy ten more years of the same data. What do you say?', opts: [['Better buy other columns, for example planned promotions', 'The two errors are close. More rows of the same kind cannot help much.'], ['Yes, more data always help', 'They reduce the variance. Here there is almost none.'], ['Take a more complex model first', 'Possible, but we have seen it: the columns are the limit.']] },
    { q: 'The forecast says 100 pieces. A missing piece costs 4, a left one costs 1. What do you order?', opts: [['More than 100', 'Missing is more expensive. Go up until the demand stays below in 4 of 5 cases.'], ['100', 'This would be right only if both mistakes cost the same.'], ['Less than 100', 'Then the expensive mistake happens more often.']] },
    { q: 'A complex model is better than the line by 0.3%, and this is statistically certain. What do you do?', opts: [['Compare the gain in money with the work for years', 'Certain is not the same as important.'], ['Take it, it is proven to be better', 'Proven, but perhaps not worth its price.'], ['Test again until it is not significant', 'You would only collect accidents.']] },
    { q: 'Which line on the page protects the company best in two years?', opts: [['"Stop using it if …" with an owner', 'The world changes, and a model never says "I do not know this any more".'], ['The name of the algorithm', 'Interesting for colleagues, but it does not start an alarm.'], ['The training error', 'It was never an answer to an important question.']] }],
  essays: [
    { q: 'A software company shows a slide: "Our AI predicts your sales with 98% accuracy, tested on your own data of the last three years." You may send five questions before the next meeting. Write them, each with one sentence that explains why you ask. 90 to 150 words.', min: 50, answer: R`<p><b>1. How did you cut the data?</b> If the test weeks were mixed into the training weeks, the model only had to fill holes.</p><p><b>2. How far ahead do you predict?</b> We must order 8 weeks before. A result for tomorrow does not help us.</p><p><b>3. What does "98% accuracy" mean, and for which level?</b> The total of the company is easy. We need single products in single shops.</p><p><b>4. What is the result of "the same as last year" with the same measure?</b> Without a simple rule beside it, no number means anything.</p><p><b>5. How many models did you try, and when did you open the test data?</b> If you looked at the test many times, the best result is partly luck.</p><p>Could you also run your model on the next eight weeks, before we know the sales ourselves?</p>`, points: ['You asked how the test data were chosen in time.', 'You asked about the distance (how far ahead).', 'You asked for a comparison with a simple rule.', 'You asked about the measure or the level (total or single product).', 'You asked about the number of tries.'] },
    { q: 'Your company has 3 years of orders from 400 customers. Two models are planned: (a) next month\'s orders of known customers, (b) first-year sales of new customers. Describe the test for each one in 90 to 150 words. Say what is training, validation and test.', min: 50, answer: R`<p><b>(a) Known customers, next month.</b> The unknown thing is time. I use the first 24 months for training. In months 25 to 30, I go forward month by month and choose the model and its settings. Months 31 to 36 stay closed. At the end I test the chosen model there once, again step by step, always one month ahead. Beside it stands the simple rule "like the last three months".</p><p><b>(b) New customers.</b> The unknown thing is the customer. I cut by customers, never by orders: 280 for training, 60 for validation, 60 for the test, with all their orders. I use only what we know on the first day: country, industry, size, first order. The first-year sales of a test customer may appear nowhere else. If the business has changed over the years, I take the customers who came last for the test.</p>`, points: ['For (a), you cut by time and went step by step.', 'For (b), you put whole customers aside.', 'You kept validation and test apart, and opened the test once.', 'You named which information is known at the moment of the prediction.'] },
    { q: 'Your manager wants the model with 90 columns, "because it is AI". The test: line 1.092, 90 columns 1.095, mean of 12 weeks 1.164. Costs per product and week: 78, 82, 87. Write 80 to 130 words with a clear recommendation.', min: 40, answer: R`<p>I recommend the line. In 12 weeks that no model had seen, it was better than our present rule in every single week. It lowers the cost from 87 to 78 for each product and week, about 10%.</p><p>The larger model was not better. Its error was even a little higher, and it costs 82. It would also be harder to explain to the planners and harder to repair.</p><p>I would not stop there. Both models know only old sales, and they have reached their limit. The next step that can bring money is new information: planned promotions and price changes. If you agree, I will ask the marketing team for the calendar of the last year and show you in four weeks what it brings. If the larger model wins then, we take it.</p>`, points: ['You gave a clear recommendation in the first lines.', 'You used costs and not only the RMSE.', 'You compared with the rule that is used today.', 'You were fair to the larger model and said when you would change your mind.'] }],
  runs: [
    { task: 'The same trial in Python. Complete the prediction on the training day and the two errors: for the first day, and for all other days.', start: DAY + R`train, others = Y[0], Y[1:]
print("orders on the first day:", train)

test = {}
for degree in range(0, 18):
    X = np.polynomial.legendre.legvander(x, degree)      # one column for each power, in a calm form
    beta = np.linalg.lstsq(X, train, rcond=None)[0]
    curve =                                              # the 18 predictions
    known = ((train - curve) ** 2).mean()
    test[degree] =                                       # the same with the 55 other days
    print(f"degree {degree:2}: known day {known:5.2f}   other days {test[degree]:5.2f}")
best = min(test, key=test.get)
print("best degree on the other days:", best)`, check: R`
assert np.allclose(curve, train, atol=1e-6), "curve = X @ beta"
assert abs(test[2] - 4.741) < 0.005 and abs(test[17] - 5.910) < 0.005, "((others - curve) ** 2).mean()"
assert best == 2`, hint: '<code>X @ beta</code> and <code>((others - curve) ** 2).mean()</code>. NumPy takes the curve away from every row (T12).', answer: DAY + R`train, others = Y[0], Y[1:]
print("orders on the first day:", train)

test = {}
for degree in range(0, 18):
    X = np.polynomial.legendre.legvander(x, degree)      # one column for each power, in a calm form
    beta = np.linalg.lstsq(X, train, rcond=None)[0]
    curve = X @ beta                                     # the 18 predictions
    known = ((train - curve) ** 2).mean()
    test[degree] = ((others - curve) ** 2).mean()        # the same with the 55 other days
    print(f"degree {degree:2}: known day {known:5.2f}   other days {test[degree]:5.2f}")
best = min(test, key=test.get)
print("best degree on the other days:", best)`, done: 'Change <code>Y[0]</code> and <code>Y[1:]</code>: take the first 20 days together for training (the target is then <code>Y[:20].mean(axis=0)</code>). A higher degree wins.' },
    { task: 'Measure bias and variance yourself. 1,000 teams, each gets some random days as training data. Complete the squared bias and the variance of the 1,000 curves, each as the mean over the 18 half hours.', start: DAY + R`truth = Y.mean(axis=0)                                   # we play that the 56 days are the whole world
noise = Y.var(axis=0).mean()
rng = np.random.default_rng(1)

def experiment(degree, days, teams=1000):
    X = np.polynomial.legendre.legvander(x, degree)
    shadow = X @ np.linalg.pinv(X)                       # turns any day into its curve
    curves = np.array([shadow @ Y[rng.integers(0, 56, days)].mean(axis=0) for _ in range(teams)])
    bias2 = 
    variance = 
    return bias2, variance

print(f"noise {noise:.2f}")
for days in [1, 5, 20]:
    print(f"\n{days} days of training     bias2  variance  formula  total error")
    for degree in [0, 2, 9, 15, 17]:
        b, v = experiment(degree, days)
        print(f"   degree {degree:2}          {b:8.2f} {v:9.2f} {(degree + 1) / 18 * noise / days:8.2f} {noise + b + v:12.2f}")`, check: R`
b, v = experiment(2, 1, 4000)
assert abs(b - 0.277) < 0.04, "((curves.mean(axis=0) - truth) ** 2).mean()"
assert abs(v - 0.627) < 0.06, "curves.var(axis=0).mean()"`, hint: '<code>((curves.mean(axis=0) - truth) ** 2).mean()</code> and <code>curves.var(axis=0).mean()</code>', answer: DAY + R`truth = Y.mean(axis=0)                                   # we play that the 56 days are the whole world
noise = Y.var(axis=0).mean()
rng = np.random.default_rng(1)

def experiment(degree, days, teams=1000):
    X = np.polynomial.legendre.legvander(x, degree)
    shadow = X @ np.linalg.pinv(X)                       # turns any day into its curve
    curves = np.array([shadow @ Y[rng.integers(0, 56, days)].mean(axis=0) for _ in range(teams)])
    bias2 = ((curves.mean(axis=0) - truth) ** 2).mean()
    variance = curves.var(axis=0).mean()
    return bias2, variance

print(f"noise {noise:.2f}")
for days in [1, 5, 20]:
    print(f"\n{days} days of training     bias2  variance  formula  total error")
    for degree in [0, 2, 9, 15, 17]:
        b, v = experiment(degree, days)
        print(f"   degree {degree:2}          {b:8.2f} {v:9.2f} {(degree + 1) / 18 * noise / days:8.2f} {noise + b + v:12.2f}")`, done: 'The bias does not care about the number of days. The variance falls with it. This is the whole story of "more data".' },
    { task: 'Two tests for the same three models. <code>known</code> is a table of True and False: which cells the model may see. Write the honest one: only the first 36 weeks are known.', start: WK + R`rng = np.random.default_rng(3)

def trial(known, name):
    T = np.where(known, L, np.nan)
    product = np.nanmean(T, axis=1, keepdims=True)
    seen = known.any(axis=0)
    week = np.zeros((1, 48))
    week[0, seen] = np.nanmean((T - product)[:, seen], axis=0)       # 0 for a week that nobody has seen
    near = np.zeros_like(L)
    order = np.argsort(np.abs(np.arange(48)[:, None] - np.arange(48)), axis=1, kind="stable")
    for t in range(48):
        k = known[:, order[t]]
        first = k & (np.cumsum(k, axis=1) <= 4)                      # the 4 nearest weeks that are known
        near[:, t] = (L[:, order[t]] * first).sum(axis=1) / first.sum(axis=1)
    rmse = lambda F: np.sqrt(((F - L)[~known] ** 2).mean())
    result = [rmse(product + 0 * L), rmse(product + week), rmse(near)]
    print(f"{name:22} product {result[0]:.3f}   product + week {result[1]:.3f}   4 nearest weeks {result[2]:.3f}")
    return result

shuffled = rng.random(L.shape) > 0.25
trial(shuffled, "random quarter")

honest = np.zeros(L.shape, dtype=bool)

a = trial(honest, "the last 12 weeks")`, check: R`
assert honest[:, :36].all() and not honest[:, 36:].any(), "honest[:, :36] = True"
assert abs(a[0] - 1.468) < 0.002 and abs(a[2] - 1.321) < 0.002`, hint: '<code>honest[:, :36] = True</code>', answer: WK + R`rng = np.random.default_rng(3)

def trial(known, name):
    T = np.where(known, L, np.nan)
    product = np.nanmean(T, axis=1, keepdims=True)
    seen = known.any(axis=0)
    week = np.zeros((1, 48))
    week[0, seen] = np.nanmean((T - product)[:, seen], axis=0)       # 0 for a week that nobody has seen
    near = np.zeros_like(L)
    order = np.argsort(np.abs(np.arange(48)[:, None] - np.arange(48)), axis=1, kind="stable")
    for t in range(48):
        k = known[:, order[t]]
        first = k & (np.cumsum(k, axis=1) <= 4)                      # the 4 nearest weeks that are known
        near[:, t] = (L[:, order[t]] * first).sum(axis=1) / first.sum(axis=1)
    rmse = lambda F: np.sqrt(((F - L)[~known] ** 2).mean())
    result = [rmse(product + 0 * L), rmse(product + week), rmse(near)]
    print(f"{name:22} product {result[0]:.3f}   product + week {result[1]:.3f}   4 nearest weeks {result[2]:.3f}")
    return result

shuffled = rng.random(L.shape) > 0.25
trial(shuffled, "random quarter")

honest = np.zeros(L.shape, dtype=bool)
honest[:, :36] = True
a = trial(honest, "the last 12 weeks")`, done: 'In the honest test, the first two numbers are equal to the last digit. The model with the weeks has learned nothing that it can use.' },
    { task: 'The trap with 500 columns of noise. The function <code>wrong</code> chooses the columns once, with all weeks. Repair it in <code>right</code>: choose inside each round, with the training weeks only.', start: RD + R`rng = np.random.default_rng(7)
fold = np.arange(52) % 5                                 # five folds

def best_ten(X, y):
    r = (X - X.mean(0)).T @ (y - y.mean()) / X.std(0)    # proportional to the correlation
    return np.argsort(-abs(r))[:10]

def predict(X, y, new):
    A = np.column_stack([np.ones(len(X)), X])
    return np.column_stack([np.ones(len(new)), new]) @ np.linalg.lstsq(A, y, rcond=None)[0]

def r2(y, f):
    return 1 - ((y - f) ** 2).sum() / ((y - y.mean()) ** 2).sum()

def wrong(X, y):
    cols = best_ten(X, y)                                # all 52 weeks!
    f = np.zeros(52)
    for k in range(5):
        train, test = fold != k, fold == k
        f[test] = predict(X[train][:, cols], y[train], X[test][:, cols])
    return r2(y, f)

def right(X, y):
    f = np.zeros(52)
    for k in range(5):
        train, test = fold != k, fold == k
        cols = 
        f[test] = predict(X[train][:, cols], y[train], X[test][:, cols])
    return r2(y, f)

W, G = [], []
for i in range(40):
    X, y = rng.normal(size=(52, 500)), rng.normal(size=52)           # nothing depends on anything
    W.append(wrong(X, y)); G.append(right(X, y))
print(f"chosen with all weeks:      R2 = {np.mean(W):.2f}")
print(f"chosen inside each round:   R2 = {np.mean(G):.2f}")`, check: R`
assert abs(np.mean(G) + 0.42) < 0.2, "best_ten(X[train], y[train])"
assert np.mean(W) > 0.2`, hint: '<code>best_ten(X[train], y[train])</code>', answer: RD + R`rng = np.random.default_rng(7)
fold = np.arange(52) % 5                                 # five folds

def best_ten(X, y):
    r = (X - X.mean(0)).T @ (y - y.mean()) / X.std(0)    # proportional to the correlation
    return np.argsort(-abs(r))[:10]

def predict(X, y, new):
    A = np.column_stack([np.ones(len(X)), X])
    return np.column_stack([np.ones(len(new)), new]) @ np.linalg.lstsq(A, y, rcond=None)[0]

def r2(y, f):
    return 1 - ((y - f) ** 2).sum() / ((y - y.mean()) ** 2).sum()

def wrong(X, y):
    cols = best_ten(X, y)                                # all 52 weeks!
    f = np.zeros(52)
    for k in range(5):
        train, test = fold != k, fold == k
        f[test] = predict(X[train][:, cols], y[train], X[test][:, cols])
    return r2(y, f)

def right(X, y):
    f = np.zeros(52)
    for k in range(5):
        train, test = fold != k, fold == k
        cols = best_ten(X[train], y[train])
        f[test] = predict(X[train][:, cols], y[train], X[test][:, cols])
    return r2(y, f)

W, G = [], []
for i in range(40):
    X, y = rng.normal(size=(52, 500)), rng.normal(size=52)           # nothing depends on anything
    W.append(wrong(X, y)); G.append(right(X, y))
print(f"chosen with all weeks:      R2 = {np.mean(W):.2f}")
print(f"chosen inside each round:   R2 = {np.mean(G):.2f}")`, done: 'One line in the wrong place, and nonsense "explains" a third of the variation. (Other random numbers give a little more or less, but always the same story.) If you ever read a great result with many columns and few rows, ask where this line was.' },
    { task: 'Pull 500 products towards their common mean. Weeks 25 to 27 are the sample, weeks 28 to 43 tell the truth. Complete τ² (the variance of the means, without their noise) and the factor c.', start: WK + R`sample, later = L[:, 24:27], L[:, 27:43]
n = 3
level = sample.mean(axis=1)
truth = later.mean(axis=1)
M = level.mean()

s2 = sample.var(axis=1, ddof=1).mean()                   # noise of one week
tau2 = 
c = 
print(f"s2 = {s2:.2f}   tau2 = {tau2:.2f}   c = {c:.2f}")

def error(c):
    return np.sqrt(((M + c * (level - M) - truth) ** 2).mean())

for name, v in [("each product alone", 1), ("pulled with c", c), ("all products the same", 0)]:
    print(f"{name:24} error {error(v):.3f}")
grid = np.linspace(0, 1, 101)
print("best c, seen afterwards:", grid[np.argmin([error(v) for v in grid])].round(2))`, check: R`
assert abs(tau2 - 2.04) < 0.01, "level.var(ddof=1) - s2 / n"
assert abs(c - 0.865) < 0.002, "tau2 / (tau2 + s2 / n)"`, hint: 'The variance of the means contains both: <code>level.var(ddof=1) = τ² + s2 / n</code>.', answer: WK + R`sample, later = L[:, 24:27], L[:, 27:43]
n = 3
level = sample.mean(axis=1)
truth = later.mean(axis=1)
M = level.mean()

s2 = sample.var(axis=1, ddof=1).mean()                   # noise of one week
tau2 = level.var(ddof=1) - s2 / n
c = tau2 / (tau2 + s2 / n)
print(f"s2 = {s2:.2f}   tau2 = {tau2:.2f}   c = {c:.2f}")

def error(c):
    return np.sqrt(((M + c * (level - M) - truth) ** 2).mean())

for name, v in [("each product alone", 1), ("pulled with c", c), ("all products the same", 0)]:
    print(f"{name:24} error {error(v):.3f}")
grid = np.linspace(0, 1, 101)
print("best c, seen afterwards:", grid[np.argmin([error(v) for v in grid])].round(2))`, done: 'The formula used only the three weeks, and it came close to the best value that you could know only afterwards. That value is a little smaller, because the levels themselves also move over time.' },
    { task: 'The race. For speed, every model learns only once, from weeks 13 to 36, and is tested on weeks 37 to 48. Write the ridge solution (β for standardized columns), then judge the line against the simple mean in pairs, week by week.', start: WK + R`def rows(weeks, lags=12):                                # 12 columns: last week, the week before, …
    X = np.vstack([np.column_stack([L[:, t - 1 - k] for k in range(lags)]) for t in weeks])
    return X, np.concatenate([L[:, t] for t in weeks])

X, y = rows(range(12, 36))
Q, z = rows(range(36, 48))

def ridge(X, y, Q, lam):
    m, s = X.mean(0), X.std(0)
    Z = (X - m) / s
    beta =                                               # (Z'Z + lam I) beta = Z'(y - mean)
    return (Q - m) / s @ beta + y.mean()

def neighbours(X, y, Q, k):
    out = np.empty(len(Q))
    for i in range(0, len(Q), 500):
        q = Q[i:i + 500]
        d = (q ** 2).sum(1)[:, None] - 2 * q @ X.T + (X ** 2).sum(1)
        out[i:i + 500] = y[np.argpartition(d, k, axis=1)[:, :k]].mean(1)
    return out

F = {"last week": Q[:, 0], "mean of 12": Q.mean(axis=1), "line": ridge(X, y, Q, 0), "100 neighbours": neighbours(X, y, Q, 100), "1 neighbour": neighbours(X, y, Q, 1)}
for name, f in F.items():
    print(f"{name:15} RMSE {np.sqrt(((f - z) ** 2).mean()):.3f}")

d = (F["mean of 12"] - z) ** 2 - (F["line"] - z) ** 2
by_week = d.reshape(12, 500).mean(axis=1)                # one number for each week
se = 
print(f"mean of 12 minus line: {by_week.mean():.3f} +- {2 * se:.3f}, better in {(by_week > 0).sum()} of 12 weeks")`, check: R`
assert abs(np.sqrt(((F["line"] - z) ** 2).mean()) - 1.100) < 0.002, "np.linalg.solve(Z.T @ Z + lam * np.eye(Z.shape[1]), Z.T @ (y - y.mean()))"
assert abs(se - by_week.std(ddof=1) / 12 ** 0.5) < 1e-9, "by_week.std(ddof=1) / np.sqrt(12)"`, hint: '<code>np.linalg.solve(Z.T @ Z + lam * np.eye(Z.shape[1]), Z.T @ (y - y.mean()))</code>. The standard error is the standard deviation of the 12 numbers divided by √12.', answer: WK + R`def rows(weeks, lags=12):                                # 12 columns: last week, the week before, …
    X = np.vstack([np.column_stack([L[:, t - 1 - k] for k in range(lags)]) for t in weeks])
    return X, np.concatenate([L[:, t] for t in weeks])

X, y = rows(range(12, 36))
Q, z = rows(range(36, 48))

def ridge(X, y, Q, lam):
    m, s = X.mean(0), X.std(0)
    Z = (X - m) / s
    beta = np.linalg.solve(Z.T @ Z + lam * np.eye(Z.shape[1]), Z.T @ (y - y.mean()))
    return (Q - m) / s @ beta + y.mean()

def neighbours(X, y, Q, k):
    out = np.empty(len(Q))
    for i in range(0, len(Q), 500):
        q = Q[i:i + 500]
        d = (q ** 2).sum(1)[:, None] - 2 * q @ X.T + (X ** 2).sum(1)
        out[i:i + 500] = y[np.argpartition(d, k, axis=1)[:, :k]].mean(1)
    return out

F = {"last week": Q[:, 0], "mean of 12": Q.mean(axis=1), "line": ridge(X, y, Q, 0), "100 neighbours": neighbours(X, y, Q, 100), "1 neighbour": neighbours(X, y, Q, 1)}
for name, f in F.items():
    print(f"{name:15} RMSE {np.sqrt(((f - z) ** 2).mean()):.3f}")

d = (F["mean of 12"] - z) ** 2 - (F["line"] - z) ** 2
by_week = d.reshape(12, 500).mean(axis=1)                # one number for each week
se = by_week.std(ddof=1) / np.sqrt(12)
print(f"mean of 12 minus line: {by_week.mean():.3f} +- {2 * se:.3f}, better in {(by_week > 0).sum()} of 12 weeks")`, done: 'With one training, the line has 1.100. In the lesson it learns again every week and reaches 1.092. Try your own idea now: more lags, or λ = 1000 with the squares of the columns. But remember that you are using up the test.' }],
  drills: [
    /* Part 1: 0-4 */
    { s: 'Test error by hand', make: r => { const a = r.int(5, 40), b = r.int(1, 9), x = [r.int(1, 4), r.int(5, 8), r.int(9, 12)], y = x.map(v => a + b * v + r.int(-6, 6)), e = x.map((v, i) => y[i] - a - b * v); return { q: `The model says $\\hat y = ${a} + ${b}x$. The test data: ${x.map((v, i) => `(${v}, ${y[i]})`).join(', ')}. What is the mean squared error? One decimal.`, num: sum(e.map(v => v * v)) / 3, tol: .06, hint: 'Three differences, square them, divide by 3.', steps: [`Differences: ${e.join(', ')}`, `$(${e.map(v => v * v).join(' + ')})/3 = ${plain(sum(e.map(v => v * v)) / 3, 1)}$`] }; } },
    { s: 'R² from nothing', make: r => { const n = r.pick([21, 26, 41, 51, 53, 81, 101]), k = r.int(2, 15); return { q: `You explain ${n} weeks with ${k} columns of random numbers (and an intercept). How large is $R^2$ on average? In percent, one decimal.`, num: 100 * k / (n - 1), tol: .06, hint: '$k/(n - 1)$', steps: [`$${k}/${n - 1} = ${plain(100 * k / (n - 1), 1)}\\%$`] }; } },
    { s: 'Adjusted R²', make: r => { const n = r.pick([21, 31, 41, 53, 61]), k = r.int(3, 12), q = r.int(30, 90) / 100, v = 1 - (1 - q) * (n - 1) / (n - k - 1); return { q: `${n} weeks, ${k} columns, $R^2 = ${q}$. What is the adjusted $R^2$? Two decimals.`, num: v, tol: .006, hint: '$1 - (1 - R^2)\\frac{n - 1}{n - k - 1}$', steps: [`$1 - ${plain(1 - q, 2)} \\cdot \\frac{${n - 1}}{${n - k - 1}} = ${plain(v, 2)}$`] }; } },
    { s: 'How much worse on new data?', make: r => { const a = r.int(20, 90), b = Math.round(a * (1 + r.int(5, 120) / 100)); return { q: `The RMSE is ${a} units on the training data and ${b} units on the test data. By how many percent is the test error larger? Whole percent.`, num: 100 * (b / a - 1), tol: .6, hint: 'Divide, then take 1 away.', steps: [`$${b}/${a} - 1 = ${plain(100 * (b / a - 1), 0)}\\%$`] }; } },
    { s: 'Count the columns', make: r => { const k = r.int(3, 20); return { q: `You have ${k} columns. You add all squares, and all products of two different columns. How many columns do you have now?`, num: 2 * k + k * (k - 1) / 2, tol: .01, hint: `${k} old ones, ${k} squares, and the number of pairs (T4).`, steps: [`Pairs: $${k} \\cdot ${k - 1}/2 = ${k * (k - 1) / 2}$`, `$${k} + ${k} + ${k * (k - 1) / 2} = ${2 * k + k * (k - 1) / 2}$`] }; } },
    /* Part 2: 5-9 */
    { s: 'Bias of a method', make: r => { const f = r.int(20, 60), p = Array.from({ length: 5 }, () => f + r.int(-12, 6)), m = mean(p); return { q: `The truth is ${f}. Five teams used the same method with different data and predicted ${p.join(', ')}. What is the squared bias? One decimal.`, num: (m - f) ** 2, tol: .06, hint: 'First the mean of the five predictions.', steps: [`Mean: ${plain(m, 1)}`, `$(${plain(m, 1)} - ${f})^2 = ${plain((m - f) ** 2, 1)}$`] }; } },
    { s: 'Variance of a method', make: r => { const f = r.int(20, 60), p = Array.from({ length: 4 }, () => f + r.int(-8, 8)), m = mean(p), v = mean(p.map(x => (x - m) ** 2)); return { q: `Four teams used the same method with different data and predicted ${p.join(', ')}. What is the variance of the predictions? Divide by 4. One decimal.`, num: v, tol: .06, hint: 'Mean squared distance from their own mean, not from the truth.', steps: [`Mean: ${plain(m, 2)}`, `Variance: ${plain(v, 1)}`] }; } },
    { s: 'Add the three parts', make: r => { const f = r.int(30, 90), m = f + r.pick([-6, -5, -4, -3, 3, 4, 5, 6]), s = r.int(2, 9), v = r.int(1, 20); return { q: `The truth is ${f}. The method predicts ${m} on average, and its predictions have the variance ${v}. The noise has the <b>standard deviation</b> ${s}. What is the expected squared error on a new observation?`, num: s * s + (m - f) ** 2 + v, tol: .01, hint: 'Square the standard deviation first.', steps: [`Noise: $${s}^2 = ${s * s}$, bias²: $${(m - f) ** 2}$`, `$${s * s} + ${(m - f) ** 2} + ${v} = ${s * s + (m - f) ** 2 + v}$`] }; } },
    { s: 'The price of the coefficients', make: r => { const n = r.pick([20, 40, 50, 80, 100]), p = r.int(2, 15), s2 = r.int(10, 90) * 10; return { q: `A regression has ${p} coefficients (with the intercept) and ${n} rows. The noise has the variance ${s2}. How much variance do the coefficients add to a prediction on average? One decimal.`, num: p / n * s2, tol: .06, hint: '$\\frac{p}{n}\\sigma^2$', steps: [`$\\frac{${p}}{${n}} \\cdot ${s2} = ${plain(p / n * s2, 1)}$`] }; } },
    { s: 'From training to new data', make: r => { const n = r.pick([20, 30, 40, 50, 60]), p = r.int(2, 9), e = r.int(20, 200); return { q: `A model with ${p} coefficients has a mean squared error of ${e} on its ${n} training rows. The bias is small. What do you expect on new data? One decimal.`, num: e * (n + p) / (n - p), tol: .06, hint: '$\\cdot\\frac{n + p}{n - p}$', steps: [`$${e} \\cdot \\frac{${n + p}}{${n - p}} = ${plain(e * (n + p) / (n - p), 1)}$`] }; } },
    /* Part 3: 10-14 */
    { s: 'How many tests?', make: r => { const T = r.pick([52, 78, 104]), a = r.int(24, 40), h = r.int(1, 8); return { q: `You have ${T} weeks. The first forecast is made at the end of week ${a}, always ${h} week${h > 1 ? 's' : ''} ahead. How many tests do you get if you go forward week by week?`, num: T - a - h + 1, tol: .01, hint: 'The first forecast week is $a + h$, the last one is $T$.', steps: [`Weeks ${a + h} to ${T}`, `$${T} - ${a + h} + 1 = ${T - a - h + 1}$`] }; } },
    { s: 'The last allowed row', make: r => { const t = r.int(30, 90), h = r.int(2, 9); return { q: `It is the end of week ${t}. You train a model that predicts sales ${h} weeks ahead. Each training row has "what was known at the end of week $s$" and "sales in week $s + ${h}$". What is the largest $s$ that you may use?`, num: t - h, tol: .01, hint: 'The result of the row must already have happened.', steps: [`$s + ${h} \\le ${t}$`, `$s = ${t - h}$`] }; } },
    { s: 'Folds', make: r => { const k = r.pick([4, 5, 10]), n = k * r.int(12, 60); return { q: `${n} rows, cross-validation with ${k} folds. How many rows does each training have?`, num: n - n / k, tol: .01, hint: 'One fold stays outside.', steps: [`One fold: $${n}/${k} = ${n / k}$`, `$${n} - ${n / k} = ${n - n / k}$`] }; } },
    { s: 'The neighbours know it', make: r => { const q = r.pick([10, 20, 25, 30, 40]); return { q: `In a shuffled test, ${q}% of the weeks of a product are put aside at random. What is the chance that at least one of the two neighbours of a test week is in the training data? In percent, one decimal. (Take the two as independent.)`, num: 100 * (1 - (q / 100) ** 2), tol: .06, hint: '1 minus the chance that both are in the test.', steps: [`Both in the test: $${plain(q / 100, 2)}^2 = ${plain((q / 100) ** 2, 4)}$`, `$1 - ${plain((q / 100) ** 2, 4)} = ${plain(100 * (1 - (q / 100) ** 2), 1)}\\%$`] }; } },
    { s: 'Step by step: the mean error', make: r => { const e = Array.from({ length: 4 }, () => r.int(-9, 9)); return { q: `A step-by-step test gave the errors ${e.map(v => plain(v)).join(', ')}. What is the RMSE? Two decimals.`, num: Math.sqrt(mean(e.map(v => v * v))), tol: .006, hint: 'Square, mean, root.', steps: [`Mean square: $(${e.map(v => v * v).join(' + ')})/4 = ${plain(mean(e.map(v => v * v)), 2)}$`, `Root: ${plain(Math.sqrt(mean(e.map(v => v * v))), 2)}`] }; } },
    /* Part 4: 15-19 */
    { s: 'The lucky winner', make: r => { const m = r.pick([4, 9, 15, 19, 24, 49, 99]); return { q: `${m} models are all equally good. Each result has a random rank between 0 (best) and 1. What is the expected rank of the best one? Three decimals.`, num: 1 / (m + 1), tol: .0006, hint: '$\\int_0^1 (1 - x)^m dx$', steps: [`$1/(${m} + 1) = ${plain(1 / (m + 1), 3)}$`] }; } },
    { s: 'Nonsense that looks good', make: r => { const m = r.pick([20, 50, 100, 200, 400]), a = r.pick([1, 5, 10]); return { q: `You test ${m} columns of random numbers. A column "looks good" if its p-value is below ${a}%. How many will look good on average?`, num: m * a / 100, tol: .01, hint: 'T11: under pure chance, the p-value is below 5% in 5% of the cases.', steps: [`$${m} \\cdot ${a / 100} = ${plain(m * a / 100, 1)}$`] }; } },
    { s: 'At least one hit', make: r => { const m = r.int(5, 40), a = r.pick([1, 2, 5, 10]), v = 1 - (1 - a / 100) ** m; return { q: `A useless model has a chance of ${a}% to look excellent in a test. You try ${m} independent useless models. How likely is it that at least one looks excellent? In percent, whole number.`, num: 100 * v, tol: .6, hint: '1 minus the chance that none does.', steps: [`$1 - ${plain(1 - a / 100, 2)}^{${m}} = ${plain(100 * v, 0)}\\%$`] }; } },
    { s: 'Choose, then test', make: r => { const v = [0, 1, 2].map(() => r.int(400, 600) / 10), t = v.map(x => Math.round((x + r.int(5, 60) / 10) * 10) / 10), i = v.indexOf(Math.min(...v)); if (new Set(v).size < 3) v[(i + 1) % 3] = v[i] + 1.7; return { q: `Three models. Validation errors: A ${plain(v[0], 1)}, B ${plain(v[1], 1)}, C ${plain(v[2], 1)}. Test errors: A ${plain(t[0], 1)}, B ${plain(t[1], 1)}, C ${plain(t[2], 1)}. Which error do you report for your chosen model?`, num: t[i], tol: .01, hint: 'The validation chooses. The test only reports.', steps: [`Smallest validation error: ${'ABC'[i]}`, `Its test error: ${plain(t[i], 1)}, also if another one would be smaller`] }; } },
    { s: 'What was known?', make: r => { const d = r.int(10, 20), rec = [r.int(1, 5), r.int(6, 9), r.int(d, d + 5), r.int(d + 6, 28)], val = rec.map(() => r.int(20, 90)); return { q: `On day ${d}, in the morning, you predict. Four numbers were written into the system on the days ${rec.join(', ')} (always in the evening). Their values are ${val.join(', ')}. What is the sum of the values that you may use?`, num: sum(val.filter((_, i) => rec[i] < d)), tol: .01, hint: `Only what was written before the morning of day ${d}.`, steps: [`Allowed days: ${rec.filter(x => x < d).join(', ')}`, `Sum: ${sum(val.filter((_, i) => rec[i] < d))}`] }; } },
    /* Part 5: 20-24 */
    { s: 'How far to pull', make: r => { const t = r.int(2, 40), s = r.int(10, 120), n = r.int(2, 8), c = t / (t + s / n); return { q: `The true levels of the products have the variance $\\tau^2 = ${t}$. One week has the noise $\\sigma^2 = ${s}$. You have ${n} weeks per product. What is the best $c$? Two decimals.`, num: c, tol: .006, hint: '$\\tau^2/(\\tau^2 + \\sigma^2/n)$', steps: [`$\\sigma^2/n = ${plain(s / n, 2)}$`, `$${t}/(${t} + ${plain(s / n, 2)}) = ${plain(c, 2)}$`] }; } },
    { s: 'The pulled estimate', make: r => { const M = r.int(40, 80), x = M + r.pick([-30, -20, -12, 15, 25, 40]), c = r.int(20, 90) / 100; return { q: `The mean of all products is ${M}. This product had ${x} on average. With $c = ${c}$, what is the pulled estimate? One decimal.`, num: M + c * (x - M), tol: .06, hint: '$M + c(\\bar x - M)$', steps: [`Difference: ${plain(x - M)}`, `$${M} + ${c} \\cdot (${plain(x - M)}) = ${plain(M + c * (x - M), 1)}$`] }; } },
    { s: 'A ridge slope', make: r => { const S = r.int(5, 60), xy = r.int(10, 200), l = r.int(1, 40); return { q: `One column, all means are 0. $\\sum x_i y_i = ${xy}$, $\\sum x_i^2 = ${S}$, $\\lambda = ${l}$. What is the ridge slope? Two decimals.`, num: xy / (S + l), tol: .006, hint: 'λ is added below.', steps: [`$${xy}/(${S} + ${l}) = ${plain(xy / (S + l), 2)}$`] }; } },
    { s: 'The error of a pulled estimate', make: r => { const t = r.int(2, 20), v = r.int(2, 30), c = r.pick([.2, .4, .5, .6, .8]), e = (1 - c) ** 2 * t + c * c * v; return { q: `$\\tau^2 = ${t}$, and the noise of the mean is $\\sigma^2/n = ${v}$. You pull with $c = ${c}$. What is the expected squared error? Two decimals.`, num: e, tol: .006, hint: '$(1 - c)^2\\tau^2 + c^2\\sigma^2/n$', steps: [`$${plain((1 - c) ** 2, 2)} \\cdot ${t} + ${plain(c * c, 2)} \\cdot ${v} = ${plain(e, 2)}$`] }; } },
    { s: 'What ridge looks at', make: r => { const l = r.int(1, 9), A = [r.int(20, 60), r.int(3, 6), r.int(3, 6)], B = [A[0] + r.int(5, 60), r.int(0, 2), r.int(0, 2)], f = M => M[0] + l * (M[1] ** 2 + M[2] ** 2); if (f(A) === f(B)) B[0] += 3; return { q: `$\\lambda = ${l}$. Solution A has the squared residuals ${A[0]} and the slopes ${A[1]} and ${A[2]}. Solution B has ${B[0]} and the slopes ${B[1]} and ${B[2]}. What is the smaller total (residuals plus price)?`, num: Math.min(f(A), f(B)), tol: .01, hint: 'Residuals + λ · (sum of the squared slopes), for both.', steps: [`A: $${A[0]} + ${l} \\cdot ${A[1] ** 2 + A[2] ** 2} = ${f(A)}$`, `B: $${B[0]} + ${l} \\cdot ${B[1] ** 2 + B[2] ** 2} = ${f(B)}$`] }; } },
    /* Part 6: 25-28 */
    { s: 'Compare in pairs', make: r => { const a = Array.from({ length: 5 }, () => r.int(20, 60)), d = a.map(() => r.int(-3, 9)), m = mean(d), s = Math.sqrt(sum(d.map(v => (v - m) ** 2)) / 4), se = s / Math.sqrt(5); return { q: `Squared errors of model A in five weeks: ${a.map((v, i) => v + d[i]).join(', ')}. Of model B in the same weeks: ${a.join(', ')}. What is the standard error of the mean difference? Divide by $n - 1$ in the variance. Two decimals.`, num: se, tol: .006, hint: 'First five differences. Then $s/\\sqrt5$.', steps: [`Differences: ${d.map(v => plain(v)).join(', ')}, mean ${plain(m, 1)}`, `$s = ${plain(s, 3)}$, $s/\\sqrt5 = ${plain(se, 2)}$`] }; } },
    { s: 'The lower end', make: r => { const m = r.int(10, 90) / 10, s = r.int(10, 80) / 10, n = r.pick([9, 16, 25, 36]); return { q: `The mean difference of the errors in ${n} weeks is ${plain(m, 1)}, with a standard deviation of ${plain(s, 1)}. What is the lower end of the interval "mean minus 2 standard errors"? Two decimals.`, num: m - 2 * s / Math.sqrt(n), tol: .006, hint: `The standard error is ${plain(s, 1)}/${Math.sqrt(n)}.`, steps: [`$${plain(m, 1)} - 2 \\cdot ${plain(s / Math.sqrt(n), 3)} = ${plain(m - 2 * s / Math.sqrt(n), 2)}$`, m - 2 * s / Math.sqrt(n) > 0 ? 'Above 0: the lead is probably real' : 'Below 0: it could be luck'] }; } },
    { s: 'Better than the simple rule', make: r => { const b = r.int(40, 120), a = Math.round(b * r.int(60, 98) / 100); return { q: `The simple rule has a mean squared error of ${b}, your model ${a}. By how many percent is your model better? One decimal.`, num: 100 * (1 - a / b), tol: .06, hint: '$1 - $ model / simple rule', steps: [`$1 - ${a}/${b} = ${plain(100 * (1 - a / b), 1)}\\%$`] }; } },
    { s: 'Two opinions', make: r => { const y = r.int(40, 90), e = r.pick([4, 6, 8, 10, 12]), f = -r.pick([2, 4, 6, 8]), a = y + e, b = y + f; return { q: `Model A says ${a}, model B says ${b}. The truth turns out to be ${y}. What is the squared error of the average of both forecasts?`, num: ((a + b) / 2 - y) ** 2, tol: .01, hint: 'First the average, then the error.', steps: [`Average: ${plain((a + b) / 2, 1)}`, `$(${plain((a + b) / 2, 1)} - ${y})^2 = ${plain(((a + b) / 2 - y) ** 2, 1)}$. Alone: ${e * e} and ${f * f}`] }; } },
    /* Part 7: 29-31 */
    { s: 'Cost of the orders', make: r => { const cu = r.int(3, 9), co = r.int(1, 2), o = [0, 1, 2].map(() => r.int(20, 60)), d = o.map(v => Math.max(1, v + r.int(-15, 15))), c = o.map((v, i) => Math.max(0, d[i] - v) * cu + Math.max(0, v - d[i]) * co); return { q: `A missing piece costs ${cu}, a left piece ${co}. You ordered ${o.join(', ')} of three products. The demand was ${d.join(', ')}. What is the total cost?`, num: sum(c), tol: .01, hint: 'For each product: is something missing, or is something left?', steps: [`Costs: ${c.join(' + ')}`, `$${sum(c)}$`] }; } },
    { s: 'When is it paid back?', make: r => { const n = r.pick([200, 300, 500, 800]), g = r.int(2, 12) / 10, c = r.int(5, 40) * 1000, w = r.int(1, 3) * 10; return { q: `A better model saves ${plain(g, 1)} dollars per product and week, for ${n} products. Building it costs ${fmt(c)} dollars, and running it costs ${w} dollars a week. After how many weeks is it paid back? One decimal.`, num: c / (n * g - w), tol: .06, hint: 'First the net saving of one week.', steps: [`$${n} \\cdot ${plain(g, 1)} - ${w} = ${plain(n * g - w, 0)}$ dollars a week`, `$${plain(c)}/${plain(n * g - w, 0)} = ${plain(c / (n * g - w), 1)}$ weeks`] }; } },
    { s: 'An error in logs', make: r => { const e = r.int(10, 130) / 100; return { q: `A model of $\\ln(\\text{sales})$ has a typical error of ${plain(e, 2)}. By which factor is a forecast typically too high or too low? Two decimals.`, num: Math.exp(e), tol: .006, hint: 'T2: $e^x$ brings you back from the logs.', steps: [`$e^{${plain(e, 2)}} = ${plain(Math.exp(e), 2)}$`] }; } }],
  quiz: [
    { q: 'A model has a training error of 0. What do you know about its next prediction?', opts: [['Nothing', 'With enough coefficients, every model reaches 0. Even with columns of noise.'], ['It will be nearly perfect', 'The curve of degree 17 had an error of 0 too.'], ['It will be bad', 'Also not certain. You need new data to know.']] },
    { q: 'You explain 31 months with 6 columns of random numbers. What is the average $R^2$ in percent?', num: 20, tol: .01, hint: '$k/(n - 1)$', why: '$6/30 = 20\\%$' },
    { q: 'Which part of the error can no model remove?', opts: [['The noise', 'It belongs to the world. A new day has new accidents.'], ['The bias', 'A more flexible model has less of it.'], ['The variance', 'More data or a simpler model reduce it.']] },
    { q: 'Truth 50, average prediction 47, variance of the predictions 6, noise variance 25. What is the expected squared error?', num: 40, tol: .01, hint: 'Three parts.', why: '$25 + 9 + 6 = 40$' },
    { q: 'You get ten times more data. What happens to the best degree of the curve?', opts: [['It goes up', 'The variance falls, so you can afford more coefficients.'], ['It goes down', 'More data never force you to be simpler.'], ['It stays', 'The truth stays. But what you can see of it changes.']] },
    { q: 'You forecast 6 weeks ahead. It is the end of week 80. What is the last week whose sales may be the <b>result</b> in a training row?', num: 80, tol: .01, hint: 'What has already happened?', why: 'Week 80 is known. The columns of this row then come from week 74 or earlier.' },
    { q: 'Every patient has 20 X-ray pictures. The pictures are shuffled into training and test. What is wrong?', opts: [['The same patients are in both parts', 'The model can recognize the patient. Cut by patients.'], ['20 is too few', 'The number is not the problem.'], ['Pictures cannot be used for training', 'They can.']] },
    { q: 'When do you choose the 10 best columns?', opts: [['Inside each round, with the training part only', 'Everything that looks at the target belongs there.'], ['Before the cross-validation, to save time', 'It saves time and produces an $R^2$ of 35% from noise.'], ['After the test', 'Then the test was for another model.']] },
    { q: 'You try 24 equally good settings on the validation data. On average, the winner looks like one of the best … percent.', num: 4, tol: .01, hint: '$1/(m + 1)$', why: '$1/25 = 4\\%$, by luck. This is why you need a test set that nobody has used.' },
    { q: 'What does ridge regression pay for smaller variance?', opts: [['A little bias', 'All slopes are pulled towards 0, also the true ones.'], ['More columns', 'It works with the same columns.'], ['Nothing, it is better in every way', 'With a $\\lambda$ that is too large, it becomes very wrong.']] },
    { q: '$\\sum xy = 90$, $\\sum x^2 = 25$, $\\lambda = 5$. What is the ridge slope?', num: 3, tol: .001, hint: '$90/(25 + 5)$', why: 'Least squares would give 3.6.' },
    { q: 'Training error 0.40, test error 1.30. What helps?', opts: [['More data or a simpler model', 'The gap is variance.'], ['A more flexible model', 'It would remember even more.'], ['Report 0.40', 'Please do not.']] },
    { q: 'The best model with a bad order rule cost 115. The worst model with a good order rule cost 95. What do you learn?', opts: [['Look at the decision, not only at the forecast', 'The forecast is one part. The rule that uses it is the other one.'], ['Forecasts do not matter', 'With good rules, the better forecast still saved 18%.'], ['The RMSE was calculated wrongly', 'It was right. It just does not know what mistakes cost.']] }],
  handoff: ['d5', 'All five models began with a clean table: one row for each product and week, also for the weeks without a sale. Who makes this table, every Monday, from thousands of order lines? D5 shows how SQL does it: with functions that look through a window at the rows around, and with a pipeline that you can start again without fear.'],
  figs: {
    curve(b) { figure(b, 'The knob: how complicated?', 'Violet points: orders on 1 February. Grey points: the mean of the 55 other days.'); let k = 1; const O = MU.map((m, i) => (56 * m - DAYS[0][i]) / 55), say = el('<p class="say" role="status"></p>'), d = plot(b, 320, w => { const f = frame(w, 320, [0, 17, [1, 4, 7, 10, 13, 16], 'half hour that starts at', clock], [0, 10, [0, 2, 4, 6, 8, 10], 'orders'], 34), c = v => Math.max(-40, Math.min(50, v)), y = at(COEF[0], k, true); return f.grid + `<clipPath id="k2c"><rect x="0" y="${f.Y(10)}" width="${w}" height="${f.Y(0) - f.Y(10) + 1}"/></clipPath><path clip-path="url(#k2c)" d="${line(y.map((v, i) => [f.X((FINE[i] + 1) / 2 * 17), f.Y(c(v))]))}" fill="none" stroke="var(--teal)" stroke-width="3"/>` + O.map((m, i) => `<circle cx="${f.X(i)}" cy="${f.Y(m)}" r="4" fill="var(--soft)" opacity=".7"/>`).join('') + DAYS[0].map((m, i) => `<circle cx="${f.X(i)}" cy="${f.Y(m)}" r="5.5" fill="var(--navy)"/>`).join(''); }, 'Orders in each half hour and a polynomial through them', true), go = () => { d(); const [a, t] = ONE(k); say.innerHTML = `${k + 1} coefficient${k ? 's' : ''}. Error on this day: <b>${fmt(a, 2)}</b>. Error on the 55 other days: <b>${fmt(t, 2)}</b>. ${k === 2 ? 'This is the best degree for the other days.' : k > 13 ? 'Between the points, the curve does things that no shop has ever done.' : ''}`; }; b.append(legend([['1 February', 'var(--navy)'], ['The other days', 'var(--soft)'], ['Model', 'var(--teal)']]), say); controls(b, range('Degree', { min: 0, max: 17, step: 1, value: k }, v => { k = v; go(); })); go(); },
    teams(b) { figure(b, 'Each team has another day', 'Thin: 15 teams. Thick red: their average. Dots: the truth (mean of all days).'); let k = 0; const who = Array.from({ length: 15 }, (_, i) => Math.round(i * 55 / 14)), say = el('<p class="say" role="status"></p>'), d = plot(b, 320, w => { const f = frame(w, 320, [0, 17, [1, 4, 7, 10, 13, 16], 'half hour that starts at', clock], [0, 12, [0, 3, 6, 9, 12], 'orders'], 34), P = y => line(y.map((v, i) => [f.X(i), f.Y(Math.max(-.4, v))])), Y = who.map(i => at(COEF[i], k)); return f.grid + Y.map(y => `<path d="${P(y)}" fill="none" stroke="var(--sky)" stroke-width="1.4" opacity=".75"/>`).join('') + `<path d="${P(Y[0].map((_, i) => mean(Y.map(y => y[i]))))}" fill="none" stroke="var(--hot)" stroke-width="3.5"/>` + MU.map((m, i) => `<circle cx="${f.X(i)}" cy="${f.Y(m)}" r="5" fill="var(--navy)"/>`).join(''); }, 'Curves of 15 teams', true), T = { 0: 'The teams agree with each other, and not with the truth.', 2: 'The curves are still close together, and their average is close to the truth.', 9: 'The average is good. The single curves begin to swing.', 17: 'The average is almost right. No single team is.' }, go = () => { d(); say.innerHTML = `Bias²: <b>${fmt(BIAS(k), 2)}</b>. Variance: <b>${fmt(VAR(k, 1), 2)}</b>. ${T[k]}`; }; b.append(say); controls(b, seg('Degree', [['0', 'Degree 0'], ['2', '2'], ['9', '9'], ['17', '17']], '0', v => { k = +v; go(); })); go(); },
    parts(b) { figure(b, 'The error in three layers', 'Expected squared error on a new day, for each degree.'); let n = 1; const N = [1, 2, 3, 5, 10, 20], say = el('<p class="say" role="status"></p>'), d = plot(b, 310, w => { const f = frame(w, 310, [-.6, 17.6, [0, 2, 4, 6, 8, 10, 12, 14, 16], 'degree'], [0, 7, [0, 1, 2, 3, 4, 5, 6, 7], 'orders²'], 30), bw = (f.X(1) - f.X(0)) * .76, E = Array.from({ length: 18 }, (_, k) => [S2, BIAS(k), VAR(k, n)]), best = E.map(sum).indexOf(Math.min(...E.map(sum))); return f.grid + E.map((e, k) => { let t = 0; return e.map((v, j) => { const y0 = t; t += v; return `<rect data-k="b${k}-${j}" x="${f.X(k) - bw / 2}" y="${f.Y(t)}" width="${bw}" height="${Math.max(0, f.Y(y0) - f.Y(t))}" fill="var(--${['line', 'navy', 'hot'][j]})"/>`; }).join('') + (k === best ? `<text x="${f.X(k)}" y="${f.Y(Math.max(...E.slice(Math.max(0, k - 2), k + 3).map(sum))) - 8}" text-anchor="middle" font-size="13" font-weight="700">best</text>` : ''); }).join(''); }, 'Noise, squared bias and variance for each degree'), go = () => { d(); const T = Array.from({ length: 18 }, (_, k) => S2 + BIAS(k) + VAR(k, n)), i = T.indexOf(Math.min(...T)); say.innerHTML = `${n} day${n > 1 ? 's' : ''} of training: the best degree is <b>${i}</b>, with an error of ${fmt(T[i], 2)}. The noise alone is ${fmt(S2, 2)}.`; }; b.append(legend([['Noise', 'var(--line)'], ['Bias²', 'var(--navy)'], ['Variance', 'var(--hot)']]), say); controls(b, seg('Days of training', N.map(v => [String(v), String(v)]), '1', v => { n = +v; go(); })); go(); },
    schemes(b) { figure(b, 'Four ways to cut 24 weeks', 'Each row is one round of the test.'); let k = 's', h = 3; const say = el('<p class="say" role="status"></p>'), r = rnd(5), mix = Array.from({ length: 24 }, (_, i) => i).map(i => [r(), i]).sort((a, c) => a[0] - c[0]).map(x => x[1]), T = { s: 'Shuffled: almost every test week has known neighbours on both sides. Good for boxes, wrong for weeks.', c: 'One cut: honest, but only one round, and the last weeks are far away.', f: () => h > 1 ? `Step by step, ${h} weeks ahead. The empty weeks before the red one are the gap: at that moment nobody knows them.` : 'Step by step, 1 week ahead: always the next week. No gap.', k: 'Cross-validation with 6 folds: every week is the test once. Only if the order does not matter.' }, cell = (i, j) => k === 's' ? (mix.indexOf(j) < 6 ? 2 : 1) : k === 'c' ? (j < 18 ? 1 : 2) : k === 'k' ? (Math.floor(j / 4) === i ? 2 : 1) : j < 12 + i * Math.ceil((13 - h) / 6) ? 1 : j === 12 + i * Math.ceil((13 - h) / 6) + h - 1 ? 2 : 0, rows = () => k === 's' || k === 'c' ? 1 : k === 'k' ? 6 : Array.from({ length: 13 }, (_, i) => i).filter(i => 12 + i * Math.ceil((13 - h) / 6) + h - 1 < 24).length, d = plot(b, 226, w => { const cw = (w - 8) / 24, n = rows(), H = n === 1 ? 168 : Math.min(26, 168 / n); return Array.from({ length: n }, (_, i) => Array.from({ length: 24 }, (_, j) => `<rect x="${4 + j * cw + 1}" y="${12 + i * (H + 4)}" width="${cw - 2}" height="${H}" rx="2" fill="${['none', 'var(--sky)', 'var(--hot)'][cell(i, j)]}" stroke="var(--line)"/>`).join('')).join('') + [1, 6, 12, 18, 24].map(j => `<text x="${4 + (j - .5) * cw}" y="${12 + n * (H + 4) + 16}" text-anchor="middle" font-size="12" style="fill:var(--soft)">${j}</text>`).join(''); }, 'Training and test weeks', true), R = range('Weeks ahead', { min: 1, max: 6, step: 1, value: h }, v => { h = v; go(); }), go = () => { d(); say.textContent = typeof T[k] === 'string' ? T[k] : T[k](); R.style.display = k === 'f' ? '' : 'none'; }; b.append(legend([['Training', 'var(--sky)'], ['Test', 'var(--hot)']]), say); controls(b, seg('Method', [['s', 'Shuffled'], ['c', 'One cut'], ['f', 'Step by step'], ['k', '6 folds']], k, v => { k = v; go(); }), R); go(); },
    luck(b) { figure(b, 'Search long enough', '52 weeks of random sales. You search among columns of random numbers for the one that explains them best.'); let m = 1, seed = 3; const say = el('<p class="say" role="status"></p>'), gen = () => { const r = rnd(seed), v = () => { const a = Array.from({ length: 52 }, () => bell(r)), q = mean(a); return a.map(x => x - q); }, y = v(), sy = Math.sqrt(dot(y, y)); return { y, C: Array.from({ length: 400 }, () => { const x = v(), s = Math.sqrt(dot(x, x)); return { x, c: dot(x, y) / s / sy }; }) }; }; let D = gen(); const best = () => D.C.slice(0, m).reduce((a, c) => Math.abs(c.c) > Math.abs(a.c) ? c : a), d = plot(b, 280, w => { const f = frame(w, 280, [-3.2, 3.2, [-3, -2, -1, 0, 1, 2, 3], 'the best column so far'], [-3.2, 3.2, [-3, -2, -1, 0, 1, 2, 3], 'sales'], 34), q = best(), s = dot(q.x, D.y) / dot(q.x, q.x), cl = v => Math.max(-3.2, Math.min(3.2, v)); return f.grid + `<line x1="${f.X(-3)}" y1="${f.Y(cl(-3 * s))}" x2="${f.X(3)}" y2="${f.Y(cl(3 * s))}" stroke="var(--hot)" stroke-width="3"/>` + q.x.map((x, i) => `<circle cx="${f.X(cl(x))}" cy="${f.Y(cl(D.y[i]))}" r="4.5" fill="var(--navy)" opacity=".8"/>`).join(''); }, 'Random sales against the best random column', true), go = () => { d(); const c = best().c, t = Math.abs(c) * Math.sqrt(50 / (1 - c * c)); say.innerHTML = `Best of ${m}: correlation <b>${fmt(c, 2)}</b>. ${t > 2.01 ? `Alone, it would be "significant" at 5%. Among ${m} columns this is no surprise.` : 'Not significant.'}`; }; b.append(say); controls(b, range('Columns that you tried', { min: 1, max: 400, step: 1, value: m }, v => { m = v; go(); })); const row = el('<div class="row"></div>'), nb = el('<button type="button">New random numbers</button>'); nb.onclick = () => { seed++; D = gen(); go(); }; row.append(nb); b.append(row); go(); },
    pull(b) { figure(b, 'Pull towards the middle', 'Every point is a product. Sales levels in logs.'); let c = 1; const say = el('<p class="say" role="status"></p>'), d = plot(b, 330, w => { const f = frame(w, 330, [0, 7, [0, 1, 2, 3, 4, 5, 6, 7], 'estimate from 3 weeks'], [0, 7, [0, 1, 2, 3, 4, 5, 6, 7], 'level in the next 16 weeks'], 34); return f.grid + `<line x1="${f.X(0)}" y1="${f.Y(0)}" x2="${f.X(7)}" y2="${f.Y(7)}" stroke="var(--teal)" stroke-width="2.5"/><line x1="${f.X(SHR.m)}" x2="${f.X(SHR.m)}" y1="${f.Y(0)}" y2="${f.Y(7)}" stroke="var(--soft)" stroke-dasharray="5 5"/>` + SHR.x.map((x, i) => `<circle cx="${f.X(Math.min(7, SHR.m + c * (x - SHR.m)))}" cy="${f.Y(Math.min(7, SHR.t[i]))}" r="3" fill="var(--navy)" opacity=".45"/>`).join(''); }, 'Estimated and true sales levels of 500 products', true), go = () => { d(); say.innerHTML = `Error (RMSE): <b>${fmt(SHR.err(c), 3)}</b>. Without pulling: ${fmt(SHR.err(1), 3)}. ${c === 0 ? 'All products have the same estimate now.' : ''}`; }; b.append(legend([['Exactly right', 'var(--teal)'], ['Mean of all products (dashed)', 'var(--soft)']]), say); controls(b, range('Keep this part of the difference, c', { min: 0, max: 1, step: .01, value: c, show: v => fmt(v, 2) }, v => { c = v; go(); })); go(); },
    knob(b) { figure(b, 'Training and test, for each λ', '90 columns, 500 training rows. RMSE in logs. The dashed line is the simple model with 12 columns.'); let i = 0; const say = el('<p class="say" role="status"></p>'), n = LAMBDA.length, d = plot(b, 290, w => { const f = frame(w, 290, [-.3, n - .7, LAMBDA.map((_, j) => j), 'λ', j => LAMBDA[j][0] >= 1000 ? LAMBDA[j][0] / 1000 + 'k' : String(LAMBDA[j][0])], [.9, 1.4, [.9, 1, 1.1, 1.2, 1.3, 1.4], 'RMSE', v => fmt(v, 1)], 38), L = (q, c) => `<path d="${line(LAMBDA.map((r, j) => [f.X(j), f.Y(r[q])]))}" fill="none" stroke="var(--${c})" stroke-width="3"/><circle cx="${f.X(i)}" cy="${f.Y(LAMBDA[i][q])}" r="7" fill="var(--${c})"/>`; return f.grid + `<line x1="${f.X(-.3)}" x2="${f.X(n - .7)}" y1="${f.Y(GROW[0][2])}" y2="${f.Y(GROW[0][2])}" stroke="var(--soft)" stroke-width="2" stroke-dasharray="6 5"/>` + L(1, 'navy') + L(2, 'hot'); }, 'Training error and test error for each lambda', true), go = () => { d(); const [l, a, t] = LAMBDA[i]; say.innerHTML = `λ = ${fmt(l)}: training <b>${fmt(a, 3)}</b>, test <b>${fmt(t, 3)}</b>. ${i === 0 ? 'Plain least squares. The gap is variance.' : l === 300 ? 'The lowest test error.' : i === n - 1 ? 'Everything is pulled too far. Both errors are large: bias.' : ''}`; }; b.append(legend([['Training', 'var(--navy)'], ['Test', 'var(--hot)']]), say); controls(b, range('λ', { min: 0, max: n - 1, step: 1, value: i, show: v => fmt(LAMBDA[v][0]) }, v => { i = v; go(); })); go(); },
    weeks(b) { figure(b, 'Twelve votes', 'Squared error of the model minus that of the line, week by week. Above 0: the line was better.'); let k = 'mean'; const N = { mean: 'the mean of 12', near: '100 neighbours', many: '90 columns' }, say = el('<p class="say" role="status"></p>'), d = plot(b, 260, w => { const f = frame(w, 260, [36.3, 48.7, [37, 39, 41, 43, 45, 47], 'week'], [-.05, .25, [0, .1, .2], 'difference', v => fmt(v, 1)], 36), bw = (f.X(1) - f.X(0)) * .7, D = WEEKS[k], m = mean(D), s = Math.sqrt(sum(D.map(v => (v - m) ** 2)) / 11 / 12); return f.grid + `<rect x="${f.X(36.3)}" width="${f.X(48.7) - f.X(36.3)}" y="${f.Y(m + 2 * s)}" height="${Math.max(2, f.Y(m - 2 * s) - f.Y(m + 2 * s))}" fill="var(--hot)" opacity=".25"/>` + D.map((v, i) => `<rect x="${f.X(37 + i) - bw / 2}" y="${Math.min(f.Y(v), f.Y(0))}" width="${bw}" height="${Math.max(1, Math.abs(f.Y(v) - f.Y(0)))}" fill="var(--teal)"/>`).join('') + `<line x1="${f.X(36.3)}" x2="${f.X(48.7)}" y1="${f.Y(m)}" y2="${f.Y(m)}" stroke="var(--hot)" stroke-width="2.5"/><line x1="${f.X(36.3)}" x2="${f.X(48.7)}" y1="${f.Y(0)}" y2="${f.Y(0)}" stroke="var(--ink)"/>`; }, 'Difference of the squared errors in 12 weeks', true), go = () => { d(); const D = WEEKS[k], m = mean(D), s = Math.sqrt(sum(D.map(v => (v - m) ** 2)) / 11 / 12); say.innerHTML = `Against ${N[k]}: mean <b>${fmt(m, 3)}</b>, two standard errors ${fmt(2 * s, 3)}. The line was better in <b>${D.filter(v => v > 0).length}</b> of 12 weeks.`; }; b.append(legend([['One week', 'var(--teal)'], ['Mean ± 2 standard errors', 'var(--hot)']]), say); controls(b, seg('Compare the line with', [['mean', 'Mean of 12'], ['near', '100 neighbours'], ['many', '90 columns']], k, v => { k = v; go(); })); go(); }
  } };
}
