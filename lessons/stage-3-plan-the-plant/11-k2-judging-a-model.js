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
  FACTOR = [1, 1.5, 2, 2.35, 3, 4], COST = { 'Last week': [98.6, 94.7, 104.4, 115.1, 139.3, 183.2], 'Mean of 12 weeks': [117.7, 96.4, 88.0, 87.2, 92.2, 108.7], 'The line': [114.8, 89.6, 79.1, 77.8, 82.6, 100.1], '90 columns': [104.8, 85.4, 81.5, 83.8, 94.5, 118.8], '100 neighbors': [121.5, 99.0, 88.6, 86.2, 88.9, 102.2] },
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
<p>Which curve do you draw? A polynomial is a good choice for this experiment, because it has a single knob that makes it more complicated, the <b>degree</b>. Degree 0 is a flat line, degree 1 a sloping line, and degree 2 a parabola with one hill. Each further degree adds one coefficient, and with it the curve may turn once more. For every degree, regression (K1) finds the best coefficients, so the only decision that is left to you is the degree itself.</p>
<p>Turn the knob up slowly in the figure, and decide at which degree you would stop if this one day were all you had. Keep your answer in mind, because in a moment the other days will arrive.</p>
<div data-fig="curve"></div>
<p>At degree 17 the curve has 18 coefficients for 18 points, so it can go through every one of them, and the error is exactly 0. Now let the same curves predict the other 55 days, up to 19 April, without changing anything in them:</p>
${tab(['Degree', 'Coefficients', 'Error on 1 February', 'Error on the 55 other days'], [0, 2, 5, 9, 17].map(d => { const [a, b] = ONE(d); return [d, d + 1, fmt(a, 2), d === 2 || d === 17 ? `<b>${fmt(b, 2)}</b>` : fmt(b, 2)]; }))}
<p>The error in the table is the mean squared difference, in orders². On the day that the curves know, the error can only fall, because every new coefficient gives the curve more freedom to come closer to the points. On the other days it falls at first and then rises again. <b>The model without mistakes is the worst of all</b>, and even the flat line, which knows nothing about the hours of the day, predicts better. So the error on the known day cannot tell you which model to choose. The rest of this lesson explains why, and what you should look at instead.</p>
<div data-ask="0"></div>
<div data-run="0"></div>` },
  { id: 'words', lens: 'data', title: 'Known data, new data', html: R`
<p>The curve of degree 17 has not learned how a day in this shop usually looks. It has learned one particular Tuesday by heart, with all its accidents. Perhaps somebody drank a coffee at 10:15, and three orders came a little later than usual. For the curve this is as real as the rush at noon, and it will predict the same three late orders for every day to come.</p>
<p>To speak about this clearly, we separate two kinds of data and two kinds of failure. You will use these four words in every project from now on:</p>
<ul><li>[[training data::The data from which the model takes its coefficients]]: here, 1 February.</li><li>[[test data::Data that the model has not used in any way. They are only for judging it]]: here, the 55 other days.</li><li><b>Overfitting</b>: a very small error in training, a much larger one in the test. You met this in S6. The model learned the noise.</li><li>[[underfitting::The model is too simple. It misses a pattern that is really there, so the error is large on known and on new data]]: both errors are large. The flat line does not know that the desk is quiet at 8:30.</li></ul>
<p>It follows that a "perfect fit" deserves no praise. <b>Only the error on new data tells you how good a model is.</b> The error on the training data answers a different question, namely how well the model can remember, and remembering is not what it was built for. Notice also that you need both numbers to find out what is wrong. A large test error alone could mean either failure. Only the comparison with the training error shows which one it is.</p>
<div data-ask="1"></div>` },
  { id: 'noise', lens: 'math', title: 'Why does nonsense help?', html: R`
<p>A flexible model learns noise, as you have just seen. The next question is how much, and it has a practical side. People will show you models with a high $R^2$ and expect you to be impressed. You can only judge such a number if you know which $R^2$ a completely useless model would have reached.</p>
<p>In K1 you added columns of random numbers to a regression, and $R^2$ went up although they contained no information. The geometry of that lesson now lets us calculate by how much. Remember the picture: the prediction is the shadow of the target on the plane of the columns, and the residual stands at a right angle on this plane. The more directions the plane has, the more of the target it can catch.</p>
<p>With $n$ rows, the target is a vector with $n$ numbers. Subtracting the mean uses up one direction, so the variation that is left lives in $n - 1$ directions. A column of random numbers points in a random direction among them. Since it knows nothing about the target, no direction is more likely to be useful than another, and on average it catches an equal share of the variation, one part of $n - 1$. With $k$ such columns, the shares add up:</p>
$$\boxed{\;\text{average } R^2 \text{ of } k \text{ nonsense columns} = \frac{k}{n - 1}\;}$$
${tab(['Rows', '1 column', '5 columns', '10 columns', '15 columns'], [16, 52, 200].map(n => [n, ...[1, 5, 10, 15].map(k => pc(k / (n - 1), k / (n - 1) < .1 ? 1 : 0))]))}
<p>Look at the last number of the first row. With 16 weeks and 15 columns, $R^2$ is 100%, whatever the columns contain, because 15 directions are all that there are. In the last row the same 15 columns catch only 7.5%. So an $R^2$ means little until you know how many rows and columns stand behind it. The [[adjusted R²::R² with a punishment for every column. For nonsense columns it is 0 on average]] corrects for this. Instead of comparing the total variation, it compares the variation per free direction, and for pure nonsense its average is 0:</p>
$$R^2_{\text{adj}} = 1 - (1 - R^2)\,\frac{n - 1}{n - k - 1}$$
<p>The formula works if you use all the columns that you have tried. It fails if you first try many columns, keep the ones that look useful, and report only those. In 1983 David Freedman showed how badly this goes wrong. He filled a table with random numbers, kept the columns that looked useful, and calculated the regression again with these alone. The second model passed all the usual tests, although it was made of nothing. {{frd}} The formula could not warn him, because it did not know about the columns that had been thrown away. We will meet this trap again in Part 4.</p>
<div data-ask="2"></div>` },
  { id: 'drill1', lens: 'math', title: 'Practice: known and new', html: R`<div data-drills="0-4"></div>` },
  /* ================= Part 2 ================= */
  { id: 'spag', lens: 'data', title: 'Fifteen teams, fifteen curves', html: R`
<p>In Part 1 the nonsense columns caught noise because there were many of them. But the curve of degree 17 has no nonsense column at all. Each of its coefficients can describe a real feature of the day, and it still fails. To see why, we need a trick, since one curve alone cannot show us how much it depends on luck. Imagine that fifteen teams get the same task and the same method, and that each team receives <b>another day</b> as its training data. Whatever differs between their curves can only come from the day that they happened to get.</p>
<div data-fig="teams"></div>
<p>Look at degree 0 first and then at degree 17. In each picture, ask two separate questions. Do the teams agree with each other? And is their average close to the truth?</p>
<p>The two ends of the scale give opposite answers.</p>
<p>With <b>degree 0</b> the teams almost agree, but they are wrong together: all of them predict too many orders in the morning and too few at noon. A hundred more teams would not help, because the mistake lies in the method and not in the data. With <b>degree 17</b> it is the other way round. The average of all teams is close to the truth, so the method has no fixed mistake, but each single curve is wild. This does not comfort you, because in reality you are not the average of fifteen teams. You have one day of data, so you are one of the wild curves.</p>
<p>So a model can be wrong in two different ways. It can be too stiff to follow the truth, whatever data it gets. This fixed mistake is called [[bias::The systematic error of a method: the difference between its average prediction and the truth. T10 used the same word for an estimate]]. Or it can follow the accidents of its data too willingly, so that other data would have given another model. This is called [[variance of a model::How much the prediction changes when the model gets other training data of the same kind]]. The distinction is useful because the two need opposite cures: a stiff model must become more flexible, and a nervous one must become calmer or get more data.</p>
<div data-ask="3"></div>` },
  { id: 'split', lens: 'math', title: 'Three parts, exactly', html: R`
<p>The two ways to be wrong are more than a picture. The error splits exactly into them, plus one part that belongs to nobody. Look at a single half hour, and let $f$ be its true average number of orders. On a new day the number is $y = f + \varepsilon$, where the noise $\varepsilon$ has the mean 0 and the variance $\sigma^2$. Your model predicts $\hat y$. This prediction is random too, because it depends on the training day that you happened to get. Let $m$ be its average over all teams. Now write the error $y - \hat y$, and add and subtract $f$ and $m$ in the middle. This changes nothing, but it separates the reasons:</p>
$$y - \hat y = \underbrace{\varepsilon}_{\text{noise}} + \underbrace{(f - m)}_{\text{fixed}} + \underbrace{(m - \hat y)}_{\text{luck of the team}}$$
<p>We want the average of the square. Squaring a sum of three terms gives three squares and three mixed products, and the plan is to show that the mixed products disappear. The term $f - m$ is a fixed number, while $\varepsilon$ and $m - \hat y$ both have the average 0, so the two products with $f - m$ are 0 on average. In the third product, $\varepsilon$ belongs to the new day and $m - \hat y$ to the training day. The two days are independent, so the average of the product is the product of the averages (T5), which is again 0. Only the squares are left:</p>
$$\boxed{\;E(y - \hat y)^2 = \sigma^2 + \underbrace{(f - m)^2}_{\text{bias}^2} + \underbrace{\operatorname{Var}(\hat y)}_{\text{variance}}\;}$$
<p>Read the three parts by asking who can change them. The first one belongs to the world: even if you knew the truth $f$ exactly, single days would still differ from it, so no model can have a smaller error than $\sigma^2$. The other two depend on your choice of the model. A more flexible model follows the truth better, so its bias falls, but it follows the accidents better as well, so its variance rises. In 1992 Geman, Bienenstock and Doursat described this as the bias/variance <b>dilemma</b>, in a famous paper about neural networks. {{gem}} It is a dilemma because you cannot simply make both parts small. You have to look for the best sum.</p>
<div data-ask="4"></div>` },
  { id: 'count', lens: 'math', title: 'What does one coefficient cost?', html: R`
<p>The variance is the price that you pay for flexibility, and we can calculate it by counting directions, as we did for the nonsense columns. The noise of one day is a list of $n = 18$ numbers, each with the variance $\sigma^2$. As a vector it has the average squared length $18\sigma^2$, and since no direction is special, each direction holds $\sigma^2$ of it. A model with $p$ coefficients is a plane with $p$ directions. Its shadow <b>catches the noise in all of them</b>, which is $p\,\sigma^2$ in total. Divided among the $n$ points, this gives:</p>
$$\text{variance} = \frac{p}{n}\,\sigma^2 \qquad\text{each new coefficient costs } \frac{\sigma^2}{n}$$
<p>Notice that the formula does not ask whether a coefficient is useful. The price $\sigma^2/n$ is the same for a good column and for a senseless one. The difference is only on the other side of the bill: a useful coefficient lowers the bias by more than it costs, and a useless one lowers nothing.</p>
<p>This also explains the strange behavior of the two errors in Part 1. In training, the noise that the model has caught is missing from the residuals, so the error looks smaller than the noise really is. On a new day the caught noise is of no use, because the new day has its own accidents. There it comes back as an additional mistake. The same amount $\frac{p}{n}\sigma^2$ is subtracted once and added once:</p>
$$\text{training: } \sigma^2\left(1 - \frac{p}{n}\right) + \text{bias}^2 \qquad\qquad \text{new day: } \sigma^2\left(1 + \frac{p}{n}\right) + \text{bias}^2$$
<p>A formula with so many averages in it should be tested. In this table every one of the 56 days was the training day once, and the results were averaged:</p>
${tab(['Degree', '$p$', 'Variance, formula', 'Variance, measured', 'Training error', 'Error on a new day'], [0, 2, 5, 9, 17].map(d => [d, d + 1, fmt((d + 1) / NN * S2, 2), fmt(VAR(d, 1), 2), fmt(TRAIN(d), 2), fmt(S2 + BIAS(d) + VAR(d, 1), 2)]))}
<p>The columns "formula" and "measured" agree well, but not exactly. The formula assumes the same noise in every half hour, and in a real shop noon is less regular than the early morning. The result is still good enough for a surprising use. If the bias is small, you can estimate the error on new data without having any new data. Divide the second formula by the first, and $\sigma^2$ cancels:</p>
$$\text{error on new data} \approx \text{training error} \cdot \frac{n + p}{n - p}$$
<p>For the parabola with $n = 18$ and $p = 3$ this gives $${fmt(TRAIN(2), 2)} \cdot \frac{21}{15} = ${fmt(TRAIN(2) * 21 / 15, 2)}$, and the measured error on the other days was ${fmt(S2 + BIAS(2) + VAR(2, 1), 2)}. Akaike published this idea in 1969, and his famous criterion, the AIC, grew out of it. {{aka}} Use the estimate for a first impression. It does not replace a test, because it trusts that the bias is small, and this is exactly what you usually do not know.</p>
<div data-ask="5"></div>` },
  { id: 'sweet', lens: 'data', title: 'How complicated may it be?', html: R`
<p>Now both sides of the bill are known. Every coefficient costs the same, $\sigma^2/n$, but the first coefficients lower the bias a lot and the later ones only a little. So there must be a degree at which the next coefficient costs more than it brings, and this is the best one. In the figure you can choose how many days you have for training. Look for the lowest point, and watch where it goes when the number of days grows.</p>
<div data-fig="parts"></div>
<p>With one to five days of training, the parabola wins. With ten days or more, degree 15 wins. The shop did not become more complicated in between. <b>You can afford a more complicated model</b>, because with $k$ training days the variance is divided by $k$, while the bias stays as it is. When flexibility becomes cheaper, it pays to buy more of it.</p>
<p>Three rules follow from this. We found them with curves through a day, but nothing in the argument was special to curves, so you will meet them again with trees and with every other method of this course:</p>
<ul><li>There is no best model. There is a best model <b>for this amount of data</b>.</li><li>More data help a flexible model a lot, and a stiff model almost not at all.</li><li>You find the lowest point only with data that the model has not seen.</li></ul>
<div data-run="1"></div>` },
  { id: 'drill2', lens: 'math', title: 'Practice: bias and variance', html: R`<div data-drills="5-9"></div>` },
  /* ================= Part 3 ================= */
  { id: 'shuffle', lens: 'data', title: 'A shuffled test lies', html: R`
<p>The most important sentence of this lesson was that only the error on new data counts. It sounds simple, but it leaves one word open. What is "new"? Many tests in companies and even in published papers fail at this word, although everybody who made them was sure that the test data had never been used.</p>
<p>The most common recipe says: mix all rows, put 25% of them aside, and train on the rest. Let us follow it with the sales of 500 products in 48 weeks, 24,000 numbers in total. The task is to predict the sales of a product in a week. We work with $\ln(\text{units} + 1)$, because the products differ by a factor of 1,000 and the largest ones would otherwise decide everything. The error is the root of the mean squared error (RMSE). For comparison, the last column tests the same three models on the last 12 weeks, after training only on the weeks before:</p>
${tab(['Model', 'Test on a random quarter', 'Test on the last 12 weeks'], SPLIT.map(([n, a, b]) => [n, fmt(a, 3), `<b>${fmt(b, 3)}</b>`]))}
<p>The first column is wrong in two ways, and the second one is worse than the first.</p>
<p><b>It is too friendly.</b> After the shuffling, the model has to guess week 30 while weeks 29 and 31 are in its training data. That is not a forecast. It only fills a hole between two known numbers, which is much easier. On a real Monday morning you know last week, but nobody gives you next week.</p>
<p><b>It gives a wrong ranking.</b> The second model also knows whether a week was good for all products, because the sales of about 375 other products in the same week are in its training data. In the shuffled test this helps, so the second model looks better. But for a week that has not happened yet, no such information exists. In the honest test the advantage is therefore not just smaller. It is zero. Somebody who trusted the first column would have chosen a model for a strength that it can never use.</p>
<blockquote>The rule: the test must be as hard as real life. Whatever is unknown on the day of the decision must be unknown in the test.</blockquote>
<div data-ask="6"></div>
<div data-run="2"></div>` },
  { id: 'ahead', lens: 'sc', title: 'As far ahead as your supplier', html: R`
<p>Now apply this rule to our own test. Was it fair to test on the last 12 weeks? The model stood at the end of week 36 and had to predict everything up to week 48, twelve weeks ahead. If your supplier delivers within one week, you never need to look so far, so this test was harder than real life. A fairer test moves forward week by week, as in S6, and always predicts a fixed number of weeks ahead. For the mean of the last four weeks, the error then depends on this distance:</p>
${tab(['Weeks ahead', ...AHEAD.map(a => a[0])], [['RMSE', ...AHEAD.map(a => fmt(a[1], 3))]])}
<p>So the question "How good is your forecast?" has no answer until somebody adds "for how many weeks ahead?". The distance is not a matter of statistics. It comes from the business, and it is the time that you need to react. For goods from another continent it can be 12 weeks, and for bread it is one day.</p>
<p>The distance has a second effect that is easy to miss, because it cuts your training data as well. Suppose that you stand at the end of week $t$ and want to forecast week $t + h$. The model learns from pairs, and each pair joins what was known in some week with what happened $h$ weeks later. You may only use pairs whose result has already happened, so the last one has its result in week $t$. What this pair knew is therefore from week $t - h$. Between the last known week of the training pairs and the test there is a gap, and a program that forgets the gap has looked into the future:</p>
<div data-fig="schemes"></div>
<p>The figure also shows how many tests you can make. If the data have $T$ weeks, the first forecast is made at the end of week $a$, and you look $h$ weeks ahead, then the first tested week is $a + h$ and the last one is $T$. That makes $T - a - h + 1$ tests.</p>
<div data-ask="7"></div>` },
  { id: 'folds', lens: 'data', title: 'What will be new?', html: R`
<p>Is shuffling always wrong, then? It is wrong when the rows have an order in time and the model will be used on later rows. If they have no such order, for example the weights of boxes from one line on one day, a shuffled test is fair, and you can even use the data better. Cut the rows into $k$ parts, called folds. Train on $k - 1$ of them, test on the remaining one, and go around until every fold was the test once. This is [[cross-validation::Cut the data into k parts. Each part is the test once, while the others are the training data. The k errors are averaged]]. Its advantage is that no row is wasted: every row is tested once and used for training $k - 1$ times.</p>
<p>Time is only one of the things that can be new. So before you cut any data, ask a more general question: <b>what will be new when the model is used?</b> The test must then be new in the same way:</p>
${tab(['The model will meet', 'So the test must have', 'How to cut'], [['The next weeks of known products', 'Later weeks', 'By time, step by step'], ['New customers', 'Customers that are not in the training data', 'Whole customers, never single orders'], ['A new warehouse', 'A warehouse that is not in the training data', 'Leave one warehouse out, and go around'], ['More boxes from the same line on the same day', 'Other boxes', 'Shuffled, cross-validation']])}
<p>The second line is the one that people forget most often. If a customer has 40 orders and 30 of them are in the training data, the model does not have to understand why customers buy. It can recognize this customer by his address or his usual products and repeat his habits. The test error is small, and with the first really new customer it becomes large.</p>
<div data-ask="8"></div>` },
  { id: 'drill3', lens: 'math', title: 'Practice: cut the data', html: R`<div data-drills="10-14"></div>` },
  /* ================= Part 4 ================= */
  { id: 'leak', lens: 'sc', title: 'Too good to be true', html: R`
<p>Suppose that you have cut the test correctly. The rows are clean now, but one more thing can spoil the result, and it sits in the columns.</p>
<p>A student predicts which deliveries will be late. He cuts the test by time, as he has learned, and gets 97% right. One of his columns is "number of phone calls about this order". The column is really connected with lateness, and still the model is useless. Customers call <b>because</b> the delivery is late. The calls are a consequence of the thing that he wants to predict, and not a sign that comes before it.</p>
<p>This is called [[leakage::Information gets into the training or into the columns that will not exist at the moment of the prediction]]. In the old data the column is filled, because for old orders everything has already happened. On the morning when you need the prediction, nobody has called yet, and the column is empty. The same thing happens in many forms in a supply chain:</p>
${tab(['Column', 'Why it is a leak'], [['Weight on the invoice', 'The invoice is written after the delivery'], ['Status "closed by the claims team"', 'Exists only if something went wrong'], ['Sales of the product in this year', 'Contains the weeks that you want to predict'], ['Values filled with the mean of the column', 'The mean was calculated with the test weeks'], ['The same order twice', 'One copy is in training, the other in the test']])}
<p>It would be comfortable to think that only beginners make this mistake. Kapoor and Narayanan collected reviews from 17 fields of science and found leakage in at least 294 published papers. In their own example, the prediction of civil wars, the complex models were no better than an old, simple one after the errors had been corrected. {{lkg}} So the leaks did not only make the results look better. They also made the wrong method look like the winner.</p>
<p>To find a leak, go through all columns with one question: <b>was this number in the system at the moment of the decision?</b> The date in the row does not answer it, because it says which day the number belongs to and not when somebody wrote it down. And if a result is much better than you expected, do not celebrate yet. In practice, a leak is a more likely reason than a miracle.</p>
<div data-ask="9"></div>` },
  { id: 'screen', lens: 'data', title: 'Explain nonsense with nonsense', html: R`
<p>Some leaks cannot be seen in any column, because they come from the way you worked. The following one is the most dangerous, since every single step looks reasonable. You have 52 weeks of sales and 500 columns that could explain them: weather, prices, holidays, searches on the internet. These are too many, so you first keep the 10 columns with the highest correlation to the sales. Then you do a careful cross-validation with these 10. What could be wrong with this?</p>
<p>The best way to test a method is to give it a problem whose answer you know. So let the target and all 500 columns be <b>random numbers</b>. Nothing can be predicted here, and an honest method must report an $R^2$ of 0 or less:</p>
${tab(['What was done', '$R^2$, average of 20 tries'], [['The 10 best columns, error on the training data', '63%'], ['The 10 best columns of <b>all</b> weeks, then cross-validation', '<b>35%</b>'], ['Cross-validation, and in each round the 10 best columns of the <b>training</b> weeks', '−41%']])}
<p>The second line reports that 35% of pure nonsense can be explained. The cross-validation itself was correct, but it came too late. When you chose the 10 columns, you looked at all weeks, including the ones that were used for testing later. Among 500 random columns, some fit these weeks by chance, and you picked exactly those. The model never saw the test weeks, but you did, and your choice told it. In the third line the choice is repeated inside every round, with the training weeks only. Now $R^2$ is negative, which means worse than always predicting the mean, and for random numbers this is the honest answer.</p>
<blockquote>Everything that looks at the target belongs inside the training part: choosing columns, removing outliers, choosing logs or not.</blockquote>
<div data-ask="10"></div>
<div data-run="3"></div>` },
  { id: 'luck', lens: 'math', title: 'The best of nineteen monkeys', html: R`
<p>There is one last leak, and you cannot avoid it completely. Each time you look at the test error and then change something, you learn a little about the accidents of the test data. After 100 tries, the model that you keep is partly the one that fits these accidents best.</p>
<p>How strong is this effect? Take $m$ models that are all equally useless, and give each result a rank between 0 (the best possible luck) and 1 (the worst). For a useless model every rank is equally likely, so a single rank lies above $x$ with the probability $1 - x$. The best of the $m$ lies above $x$ only if all of them do, so $P(\text{best} > x) = (1 - x)^m$. In T9 you saw that the average of such a number is the area under this curve:</p>
$$E(\text{best}) = \int_0^1 (1 - x)^m\,dx = \frac{1}{m + 1}$$
<p>For $m = 19$ the result is $1/20$. The best of 19 useless models therefore looks, on average, like one of the best 5% of all possible results. Nobody has to cheat for this. It is enough to try 19 things and to report the best one. See for yourself with columns of noise:</p>
<div data-fig="luck"></div>
<p>You must compare models, so the solution cannot be to stop looking. The solution is to keep apart the data for choosing and the data for judging. This needs a third set:</p>
${tab(['Data', 'What for', 'How often'], [['Training', 'Find the coefficients', 'As often as you like'], ['[[validation data::Data for choosing between models and settings. They get used up slowly, because you choose with them]]', 'Choose the model, the columns, the settings', 'Often. But the winner looks better than it is'], ['Test', 'Say how good the chosen model is', '<b>Once</b>, at the end']])}
<p>Cawley and Talbot showed that this second kind of overfitting, on the validation data, is often as large as the differences between the methods that people compare. {{caw}} So when a comparison ends with a tiny lead after a long search, the winner may simply have been the luckiest.</p>
<div data-ask="11"></div>` },
  { id: 'drill4', lens: 'math', title: 'Practice: leaks and luck', html: R`<div data-drills="15-19"></div>` },
  /* ================= Part 5 ================= */
  { id: 'pull', lens: 'math', title: 'Do not believe the extremes', html: R`
<p>You can now judge a model honestly, and the next question is whether you can also make a better one. Part 2 has given you a hint. The error has a bias part and a variance part, and only their sum matters. So if the variance is the larger problem, a method that moves less could be better, even if this makes it wrong on purpose.</p>
<p>Take a simple task. You need the normal weekly sales of each of the 500 products, and you have only three weeks of data. The obvious estimate is the mean of these three weeks. It has no bias, because its errors go up as often as down. It seems that nothing could be better.</p>
<p>But something is better, and the trick is very simple: <b>pull every product a little towards the mean of all products.</b> Let $\bar x$ be the mean of the product and $M$ the mean of all products. The new estimate is $M + c\,(\bar x - M)$ with a $c$ below 1, so it keeps only a part of the distance to the common mean. Move the slider and find the best $c$. The error is measured with the 16 weeks that follow.</p>
<div data-fig="pull"></div>
<p>How far should you pull? Let the true levels of the products differ with the variance $\tau^2$ ("tau"), and let the noise in the mean of $n$ weeks have the variance $\sigma^2/n$. An estimate with the factor $c$ makes two errors. It loses the part $1 - c$ of the true difference, which is a bias. And it keeps the part $c$ of the noise, which is a variance. Since the two are independent, their squares add up:</p>
$$\text{error}(c) = (1 - c)^2\,\tau^2 + c^2\,\frac{\sigma^2}{n}$$
<p>This is a parabola in $c$ that opens upwards, so its lowest point is where the derivative is 0 (T8):</p>
$$-2(1 - c)\,\tau^2 + 2c\,\frac{\sigma^2}{n} = 0 \quad\Rightarrow\quad \boxed{\;c = \frac{\tau^2}{\tau^2 + \sigma^2/n}\;}$$
<p>The result has a clear meaning. The denominator is the variance of the differences that you see, which consists of real differences and luck. The numerator is only the real part. So $c$ answers the question "how much of what I see is real?", and you should believe the data to exactly this degree. Here $\sigma^2 = ${fmt(SHR.s2, 2)}$ and $\tau^2 = ${fmt(SHR.t2, 2)}$, so $c = ${fmt(SHR.t2, 2)}/(${fmt(SHR.t2, 2)} + ${fmt(SHR.s2 / 3, 2)}) = ${fmt(SHR.c, 2)}$. The error falls from ${fmt(SHR.err(1), 3)} to ${fmt(SHR.err(SHR.c), 3)}, for the price of one multiplication. You know this from the end of K1: a product with three wonderful weeks will probably be more normal soon. Then test the formula at its edges. With very many weeks, $\sigma^2/n$ disappears, $c$ becomes 1, and you believe the product alone. If all products were really equal, $\tau^2$ would be 0, so $c$ would be 0, and you would believe only the common mean.</p>
<div data-ask="12"></div>
<div data-run="4"></div>` },
  { id: 'ridge', lens: 'math', title: 'A price for large slopes', html: R`
<p>With 500 means there was a natural point to pull towards. A regression has slopes instead of means, but it suffers from the same problem. Least squares looks only at the residuals. If two columns are nearly the same, it may give one of them the slope +40 and its twin −39, just because this removes a tiny part of the error. On new data, such a pair of large numbers does great damage. So we pull the slopes towards 0, and we do this by adding a price for large slopes to the goal:</p>
$$\text{make small:}\quad \sum_i e_i^2 + \lambda \sum_j b_j^2$$
<p>This method is [[ridge regression::Least squares with a price on the squares of the slopes. The slopes become smaller and calmer]], published by Hoerl and Kennard in 1970. {{hkr}} The number $\lambda \ge 0$ ("lambda") sets the price. With $\lambda = 0$ you get least squares back. To find the best slopes, set the gradient to 0, as in K1. The new term has the gradient $2\lambda\beta$, so the normal equations change in only one place:</p>
$$(X^TX + \lambda I)\,\beta = X^Ty$$
<p>A small number is added on the diagonal of the matrix. What this does is easiest to see with a single column, where the matrix is just one number:</p>
$$b = \frac{\sum x_i y_i}{\sum x_i^2 + \lambda} = b_{\text{least squares}} \cdot \frac{S}{S + \lambda}, \qquad S = \sum x_i^2$$
<p>The factor $\frac{S}{S + \lambda}$ has the same form as $c$ in the last section, and it has the same meaning. If the column has given much information, $S$ is large and the slope hardly moves. If it has given little, the slope is pulled strongly towards 0.</p>
<p>The method has a second advantage: there is always exactly one solution. For any vector $z$ that is not 0, $z^T(X^TX + \lambda I)z = |Xz|^2 + \lambda|z|^2$. The first part cannot be negative and the second is positive as soon as $\lambda > 0$, so the sum is positive. The matrix therefore never sends a vector to 0, and it can be inverted (T13), even if there are more columns than rows. In the picture of T14, the cost surface becomes a real bowl with one lowest point.</p>
<p>Two things must be done right in practice. First, give all columns the same standard deviation before you start. The price depends on the size of a slope, and this size depends on the unit. A price column in dollars needs a much larger slope than the same column in VND, so it would be punished more for no reason. Second, do not punish the intercept. It describes the general level of the sales, and nobody wants to pull this level towards 0.</p>
<div data-ask="13"></div>` },
  { id: 'lambda', lens: 'data', title: 'Turn the knob', html: R`
<p>To see ridge at work, let us make a mess on purpose and then repair it. The task is to predict the sales of the next week, in logs, from the last 12 weeks. Besides these 12 columns we also use all their squares and all products of two columns, which makes 90 columns in total. And we train on a single week, which gives only 500 rows.</p>
<div data-fig="knob"></div>
<p>At $\lambda = 0$ the training error is the smallest and the test error the largest, the clear sign of overfitting. As $\lambda$ grows to 300, the test error falls from 1.364 to 1.124. Beyond that it rises again, because now everything is pulled too far, and the bias takes over. You have seen this curve in Part 2. There the degree was the knob between bias and variance, and here it is $\lambda$.</p>
<p>Now compare the result with something simpler. The plain line with 12 columns, without any ridge, has a test error of <b>${fmt(GROW[0][2], 3)}</b>. So ridge has repaired a bad idea very well, but a simple idea was still better. A repair is no reason to begin with a mess.</p>
<p>How do you find the best $\lambda$ in a real project? <b>Not with the test</b>, since choosing with the test is the leak of Part 4. Try 1, 3, 10, 30 and so on, compare the errors on the validation weeks, take the winner, and only then open the test, once. Steps of about 3 are fine enough, because the curve is flat near its lowest point.</p>
<p>Almost every method has such a knob: the number of neighbors, the depth of a tree (K4), the number of steps in gradient descent (T14). They look different, but all of them trade bias for variance, and all of them are chosen in the same way.</p>
<div data-ask="14"></div>` },
  { id: 'drill5', lens: 'math', title: 'Practice: pull back', html: R`<div data-drills="20-24"></div>` },
  /* ================= Part 6 ================= */
  { id: 'race', lens: 'data', title: 'Five models at the start', html: R`
<p>You now know all the rules of an honest comparison, so it is time to use them together. The task is to forecast the next week for 500 products, at the end of each week. Weeks 31 to 36 are for validation, and there we chose $\lambda = 1{,}000$ and 100 neighbors. Weeks 37 to 48 are the test, which gives 6,000 forecasts. In each of these weeks, every model may learn from all weeks before. Before you look at the table, write down your own ranking of the five:</p>
<ul><li><b>Last week.</b> The next week will be like this one. No coefficient at all.</li><li><b>Mean of 12.</b> The mean of the last 12 weeks.</li><li><b>The line.</b> Regression with 12 columns, one for each of the last weeks.</li><li><b>90 columns.</b> With all squares and products, and ridge.</li><li><b>[[nearest neighbors::To predict a case, find the k most similar cases in the training data and take the mean of their results]].</b> Find the 100 most similar histories of 12 weeks, of any product, and take the mean of what came next.</li></ul>
${tab(['Model', 'RMSE in the test', 'Explained share $R^2$'], [['Last week', '1.328', '49%'], ['Mean of 12', '1.164', '61%'], ['<b>The line</b>', '<b>1.092</b>', '<b>65%</b>'], ['90 columns', '1.095', '65%'], ['100 neighbors', '1.131', '63%']])}
<p>The line, the oldest real model in the race, wins. The mean of 12 weeks is a rule without any learning, and it already explains 61%, so the best model adds only four points to it. And what about a <b>single</b> neighbor instead of 100? It remembers everything, and its training error is only 0.22. (It is not 0, because some products have the same history and different results.) In the test its error is 1.545, worse than that of all others. It is the curve of degree 17 in another form.</p>
<p>It also helps to translate the winning number back. An error of 1.09 in logs is a factor of $e^{1.09} \approx 3$, so a forecast of 30 pieces often means anything between 10 and 90. This is not a failure of the line. One product in one week is mostly luck, and no model can remove $\sigma^2$.</p>
<div data-ask="15"></div>` },
  { id: 'pair', lens: 'math', title: 'Is the lead real?', html: R`
<p>The line has 1.092, and the model with 90 columns has 1.095. Would the line win again in the next 12 weeks, or was this luck? T11 has the right tool, the comparison in pairs. Both models had the same product in the same week, so take the difference of their two squared errors. A strange week makes both errors large, and in the difference most of this common noise disappears.</p>
<p>But how many observations do we have? It is tempting to say 6,000, and this would make the interval far too narrow. A holiday or a storm makes hundreds of products strange together, so the 500 differences of one week are not 500 independent facts. You saw the same thing in T10, where 740 flights were worth only 104. To be careful, take the mean difference of each week. This leaves 12 numbers:</p>
<div data-fig="weeks"></div>
<p>From these 12 numbers you calculate the mean and its standard error $s/\sqrt{12}$, and then the usual interval:</p>
${tab(['Compared with the line', 'Mean difference', '± 2 standard errors', 'What it means'], [['Mean of 12', '0.163', '0.025', 'Clearly worse, in every single week'], ['100 neighbors', '0.088', '0.014', 'Clearly worse'], ['90 columns', '0.008', '0.005', 'A little worse. But this is less than 1% of the squared error, which is 1.19']])}
<p>Economists know this method as the test of Diebold and Mariano. {{dbm}} The last line of the table deserves a second look. The interval does not contain 0, so the lead of the line is probably real. But it is less than 1% of the error, and no customer and no accountant will ever notice it. "Is it real?" and "does it matter?" are two different questions, and a good report answers both.</p>
<div data-ask="16"></div>
<div data-run="5"></div>` },
  { id: 'learn', lens: 'data', title: 'Would more data help?', html: R`
<p>The race is decided, and in most meetings the next sentence is now: "We need more data!" This may be true, but data cost money, new sensors, and months of waiting. Fortunately you can find out before you pay. Train the model with a small part of the data that you have, then with more and more, and watch how both errors move:</p>
${tab(['Weeks of training', 'Line: training', 'Line: test', '90 columns, no ridge: training', '90 columns: test'], GROW.map(([k, a, b, c, d]) => [k, fmt(a, 2), `<b>${fmt(b, 2)}</b>`, fmt(c, 2), `<b>${fmt(d, 2)}</b>`]))}
<p>For the line, training error and test error are close together after a single week, because 500 rows are plenty for 13 coefficients. There is no gap left that more rows could close. For the 90 columns the gap is wide, and it closes slowly, so this model would still profit. Such a table, or its picture, is called a [[learning curve::Training error and test error for a growing amount of training data. It shows whether more data will help]]. Together with Part 2 it becomes a guide for what to do next:</p>
${tab(['What you see', 'What is wrong', 'What helps', 'What does not help'], [['Training error small, test error much larger', 'Too much variance', 'More data, fewer columns, a larger $\\lambda$', 'A more flexible model'], ['Both large and close together', 'Too much bias, or pure noise', 'Better columns: prices, promotions, stock', 'More rows of the same kind']])}
<p>Our line belongs to the second row. It knows nothing but old sales, and if a promotion is planned for next week, no history of sales can reveal it. What this model lacks is another kind of information, not more of the same. One phone call to the marketing team is worth more here than a neural network.</p>
<div data-ask="17"></div>` },
  { id: 'drill6', lens: 'math', title: 'Practice: compare models', html: R`<div data-drills="25-28"></div>` },
  /* ================= Part 7 ================= */
  { id: 'money', lens: 'sc', title: 'From error to money', html: R`
<p>So far we have judged every model by its RMSE, and we have never asked why. Nobody pays for a small RMSE. The shop uses the forecast to order goods, and what counts is the money that good and bad orders cost. Suppose that each missing piece costs 4, and each piece that is left at the end of the week costs 1. You know from S8 what follows. The critical ratio is $4/(4 + 1) = 0.8$, so the shop should not order the forecast itself but a larger amount, one that covers the demand in 80% of the cases.</p>
<p>A simple way to do this is to multiply every forecast by the same safety factor. The table shows the cost per product and week in the 12 test weeks, for each model and for several factors:</p>
${tab(['Model', ...FACTOR.map(f => 'Factor ' + f)], Object.entries(COST).map(([n, c]) => [n, ...c.map(v => v === Math.min(...c) ? `<b>${fmt(v, 0)}</b>` : fmt(v, 0))]))}
<p>Read this table twice, because the rows and the columns tell two different stories.</p>
<p>First compare the best number of each row. When every model uses its best factor, the line costs 78 and the worst model 95, so a better forecast saves 18%. Now compare the numbers inside a row. The best model with the factor 1, which means ordering exactly the forecast, costs 115. The <b>worst</b> model with the factor 1.5 costs only 95. So a good decision with a bad forecast beats a bad decision with a good forecast. This is why the course does not end with forecasting, and why operations research comes after it.</p>
<p>One warning remains. The factor is a setting like $\lambda$, so it must be chosen on the validation weeks and not by looking for the smallest number in this table. For the line, the validation weeks said 2.35.</p>
<div data-ask="18"></div>` },
  { id: 'simple', lens: 'tech', title: 'Half a percent better, ten times the work', html: R`
<p>In practice, the 90 columns and the line are equally good. Which one should you take? David Hand, a statistician, looked at many comparisons of methods and found a pattern. Simple methods are typically almost as good as the best ones. The small lead of the complex method is often smaller than all the other things that are uncertain: the world changes, the costs are not known exactly, and the test was not quite like real life. He called the progress that such comparisons seem to show "the illusion of progress". {{hnd}}</p>
<p>The lead is small, but the price is not, and you pay it every day after the first one:</p>
${tab(['', 'The line', '100 neighbors'], [['To make a forecast, you need', '13 numbers', 'All the old data, and a search through them'], ['Why was it 40?', '"Because the last three weeks were 50, 45 and 38"', '"Because 100 other histories were similar"'], ['When a week of data is missing', 'You see it in the result', 'It finds other neighbors and says nothing'], ['A colleague can repair it', 'Yes', 'Perhaps']])}
<p>This gives you an order of work. Begin with a rule that needs no model, such as "like last week". Then try a line, and only then something more complex, and at each step ask whether the gain pays for the additional work. Stop when it does not. Never skip the first step. Without the simple rule you have nothing to compare with, and you would not even notice that your model is worse than doing nothing.</p>
<div data-ask="19"></div>` },
  { id: 'card', lens: 'sc', title: 'One honest page', html: R`
<p>In the end a model goes to people who did not build it. They cannot see your tests, your doubts and your leaks, so you must write them down. One page is enough, and it has a fixed list of lines. If you cannot fill one of them, the model is not ready:</p>
${tab(['Line', 'For our forecast'], [['Decision', 'Weekly order of 500 products, one week ahead'], ['Data', 'Sales of weeks 1 to 48, 2011. Returns not included. A week without stock looks like a week without demand (S3)'], ['Test', 'Weeks 37 to 48, step by step. Never used to choose anything'], ['Simple rule to beat', 'Mean of 12 weeks: 1.164'], ['Result', '1.092, better in 12 of 12 weeks. Cost 78 and not 87 with the same factor'], ['Checked for leaks', 'All columns are sales of finished weeks'], ['Weak points', 'New products, promotions, the weeks before Christmas'], ['Stop using it if', 'The error of 4 weeks together is higher than that of the simple rule'], ['Owner', 'A name, not a department']])}
<p>It may feel dangerous to write down the weak points of your own work, but this line is the one that makes people trust the other eight. And the line "stop using it if" begins a topic that this lesson cannot finish. The world changes, and a model that was good in the test can become bad without anybody noticing. K9 is about models that live for years.</p>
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
    { q: 'Why is the training error of the model with 1 neighbor almost 0?', opts: [['The nearest neighbor of a training row is the row itself', 'It looks up the answer. This says nothing about new rows.'], ['The products are very similar', 'Then the test error would be small too.'], ['The data have no noise', 'The test error of 1.545 says something else.']] },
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

def neighbors(X, y, Q, k):
    out = np.empty(len(Q))
    for i in range(0, len(Q), 500):
        q = Q[i:i + 500]
        d = (q ** 2).sum(1)[:, None] - 2 * q @ X.T + (X ** 2).sum(1)
        out[i:i + 500] = y[np.argpartition(d, k, axis=1)[:, :k]].mean(1)
    return out

F = {"last week": Q[:, 0], "mean of 12": Q.mean(axis=1), "line": ridge(X, y, Q, 0), "100 neighbors": neighbors(X, y, Q, 100), "1 neighbor": neighbors(X, y, Q, 1)}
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

def neighbors(X, y, Q, k):
    out = np.empty(len(Q))
    for i in range(0, len(Q), 500):
        q = Q[i:i + 500]
        d = (q ** 2).sum(1)[:, None] - 2 * q @ X.T + (X ** 2).sum(1)
        out[i:i + 500] = y[np.argpartition(d, k, axis=1)[:, :k]].mean(1)
    return out

F = {"last week": Q[:, 0], "mean of 12": Q.mean(axis=1), "line": ridge(X, y, Q, 0), "100 neighbors": neighbors(X, y, Q, 100), "1 neighbor": neighbors(X, y, Q, 1)}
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
    { s: 'The neighbors know it', make: r => { const q = r.pick([10, 20, 25, 30, 40]); return { q: `In a shuffled test, ${q}% of the weeks of a product are put aside at random. What is the chance that at least one of the two neighbors of a test week is in the training data? In percent, one decimal. (Take the two as independent.)`, num: 100 * (1 - (q / 100) ** 2), tol: .06, hint: '1 minus the chance that both are in the test.', steps: [`Both in the test: $${plain(q / 100, 2)}^2 = ${plain((q / 100) ** 2, 4)}$`, `$1 - ${plain((q / 100) ** 2, 4)} = ${plain(100 * (1 - (q / 100) ** 2), 1)}\\%$`] }; } },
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
    curve(b) { figure(b, 'The knob: how complicated?', 'Violet points: orders on 1 February. Gray points: the mean of the 55 other days.'); let k = 1; const O = MU.map((m, i) => (56 * m - DAYS[0][i]) / 55), say = el('<p class="say" role="status"></p>'), d = plot(b, 320, w => { const f = frame(w, 320, [0, 17, [1, 4, 7, 10, 13, 16], 'half hour that starts at', clock], [0, 10, [0, 2, 4, 6, 8, 10], 'orders'], 34), c = v => Math.max(-40, Math.min(50, v)), y = at(COEF[0], k, true); return f.grid + `<clipPath id="k2c"><rect x="0" y="${f.Y(10)}" width="${w}" height="${f.Y(0) - f.Y(10) + 1}"/></clipPath><path clip-path="url(#k2c)" d="${line(y.map((v, i) => [f.X((FINE[i] + 1) / 2 * 17), f.Y(c(v))]))}" fill="none" stroke="var(--teal)" stroke-width="3"/>` + O.map((m, i) => `<circle cx="${f.X(i)}" cy="${f.Y(m)}" r="4" fill="var(--soft)" opacity=".7"/>`).join('') + DAYS[0].map((m, i) => `<circle cx="${f.X(i)}" cy="${f.Y(m)}" r="5.5" fill="var(--navy)"/>`).join(''); }, 'Orders in each half hour and a polynomial through them', true), go = () => { d(); const [a, t] = ONE(k); say.innerHTML = `${k + 1} coefficient${k ? 's' : ''}. Error on this day: <b>${fmt(a, 2)}</b>. Error on the 55 other days: <b>${fmt(t, 2)}</b>. ${k === 2 ? 'This is the best degree for the other days.' : k > 13 ? 'Between the points, the curve does things that no shop has ever done.' : ''}`; }; b.append(legend([['1 February', 'var(--navy)'], ['The other days', 'var(--soft)'], ['Model', 'var(--teal)']]), say); controls(b, range('Degree', { min: 0, max: 17, step: 1, value: k }, v => { k = v; go(); })); go(); },
    teams(b) { figure(b, 'Each team has another day', 'Thin: 15 teams. Thick red: their average. Dots: the truth (mean of all days).'); let k = 0; const who = Array.from({ length: 15 }, (_, i) => Math.round(i * 55 / 14)), say = el('<p class="say" role="status"></p>'), d = plot(b, 320, w => { const f = frame(w, 320, [0, 17, [1, 4, 7, 10, 13, 16], 'half hour that starts at', clock], [0, 12, [0, 3, 6, 9, 12], 'orders'], 34), P = y => line(y.map((v, i) => [f.X(i), f.Y(Math.max(-.4, v))])), Y = who.map(i => at(COEF[i], k)); return f.grid + Y.map(y => `<path d="${P(y)}" fill="none" stroke="var(--sky)" stroke-width="1.4" opacity=".75"/>`).join('') + `<path d="${P(Y[0].map((_, i) => mean(Y.map(y => y[i]))))}" fill="none" stroke="var(--hot)" stroke-width="3.5"/>` + MU.map((m, i) => `<circle cx="${f.X(i)}" cy="${f.Y(m)}" r="5" fill="var(--navy)"/>`).join(''); }, 'Curves of 15 teams', true), T = { 0: 'The teams agree with each other, and not with the truth.', 2: 'The curves are still close together, and their average is close to the truth.', 9: 'The average is good. The single curves begin to swing.', 17: 'The average is almost right. No single team is.' }, go = () => { d(); say.innerHTML = `Bias²: <b>${fmt(BIAS(k), 2)}</b>. Variance: <b>${fmt(VAR(k, 1), 2)}</b>. ${T[k]}`; }; b.append(say); controls(b, seg('Degree', [['0', 'Degree 0'], ['2', '2'], ['9', '9'], ['17', '17']], '0', v => { k = +v; go(); })); go(); },
    parts(b) { figure(b, 'The error in three layers', 'Expected squared error on a new day, for each degree.'); let n = 1; const N = [1, 2, 3, 5, 10, 20], say = el('<p class="say" role="status"></p>'), d = plot(b, 310, w => { const f = frame(w, 310, [-.6, 17.6, [0, 2, 4, 6, 8, 10, 12, 14, 16], 'degree'], [0, 7, [0, 1, 2, 3, 4, 5, 6, 7], 'orders²'], 30), bw = (f.X(1) - f.X(0)) * .76, E = Array.from({ length: 18 }, (_, k) => [S2, BIAS(k), VAR(k, n)]), best = E.map(sum).indexOf(Math.min(...E.map(sum))); return f.grid + E.map((e, k) => { let t = 0; return e.map((v, j) => { const y0 = t; t += v; return `<rect data-k="b${k}-${j}" x="${f.X(k) - bw / 2}" y="${f.Y(t)}" width="${bw}" height="${Math.max(0, f.Y(y0) - f.Y(t))}" fill="var(--${['line', 'navy', 'hot'][j]})"/>`; }).join('') + (k === best ? `<text x="${f.X(k)}" y="${f.Y(Math.max(...E.slice(Math.max(0, k - 2), k + 3).map(sum))) - 8}" text-anchor="middle" font-size="13" font-weight="700">best</text>` : ''); }).join(''); }, 'Noise, squared bias and variance for each degree'), go = () => { d(); const T = Array.from({ length: 18 }, (_, k) => S2 + BIAS(k) + VAR(k, n)), i = T.indexOf(Math.min(...T)); say.innerHTML = `${n} day${n > 1 ? 's' : ''} of training: the best degree is <b>${i}</b>, with an error of ${fmt(T[i], 2)}. The noise alone is ${fmt(S2, 2)}.`; }; b.append(legend([['Noise', 'var(--line)'], ['Bias²', 'var(--navy)'], ['Variance', 'var(--hot)']]), say); controls(b, seg('Days of training', N.map(v => [String(v), String(v)]), '1', v => { n = +v; go(); })); go(); },
    schemes(b) { figure(b, 'Four ways to cut 24 weeks', 'Each row is one round of the test.'); let k = 's', h = 3; const say = el('<p class="say" role="status"></p>'), r = rnd(5), mix = Array.from({ length: 24 }, (_, i) => i).map(i => [r(), i]).sort((a, c) => a[0] - c[0]).map(x => x[1]), T = { s: 'Shuffled: almost every test week has known neighbors on both sides. Good for boxes, wrong for weeks.', c: 'One cut: honest, but only one round, and the last weeks are far away.', f: () => h > 1 ? `Step by step, ${h} weeks ahead. The empty weeks before the red one are the gap: at that moment nobody knows them.` : 'Step by step, 1 week ahead: always the next week. No gap.', k: 'Cross-validation with 6 folds: every week is the test once. Only if the order does not matter.' }, cell = (i, j) => k === 's' ? (mix.indexOf(j) < 6 ? 2 : 1) : k === 'c' ? (j < 18 ? 1 : 2) : k === 'k' ? (Math.floor(j / 4) === i ? 2 : 1) : j < 12 + i * Math.ceil((13 - h) / 6) ? 1 : j === 12 + i * Math.ceil((13 - h) / 6) + h - 1 ? 2 : 0, rows = () => k === 's' || k === 'c' ? 1 : k === 'k' ? 6 : Array.from({ length: 13 }, (_, i) => i).filter(i => 12 + i * Math.ceil((13 - h) / 6) + h - 1 < 24).length, d = plot(b, 226, w => { const cw = (w - 8) / 24, n = rows(), H = n === 1 ? 168 : Math.min(26, 168 / n); return Array.from({ length: n }, (_, i) => Array.from({ length: 24 }, (_, j) => `<rect x="${4 + j * cw + 1}" y="${12 + i * (H + 4)}" width="${cw - 2}" height="${H}" rx="2" fill="${['none', 'var(--sky)', 'var(--hot)'][cell(i, j)]}" stroke="var(--line)"/>`).join('')).join('') + [1, 6, 12, 18, 24].map(j => `<text x="${4 + (j - .5) * cw}" y="${12 + n * (H + 4) + 16}" text-anchor="middle" font-size="12" style="fill:var(--soft)">${j}</text>`).join(''); }, 'Training and test weeks', true), R = range('Weeks ahead', { min: 1, max: 6, step: 1, value: h }, v => { h = v; go(); }), go = () => { d(); say.textContent = typeof T[k] === 'string' ? T[k] : T[k](); R.style.display = k === 'f' ? '' : 'none'; }; b.append(legend([['Training', 'var(--sky)'], ['Test', 'var(--hot)']]), say); controls(b, seg('Method', [['s', 'Shuffled'], ['c', 'One cut'], ['f', 'Step by step'], ['k', '6 folds']], k, v => { k = v; go(); }), R); go(); },
    luck(b) { figure(b, 'Search long enough', '52 weeks of random sales. You search among columns of random numbers for the one that explains them best.'); let m = 1, seed = 3; const say = el('<p class="say" role="status"></p>'), gen = () => { const r = rnd(seed), v = () => { const a = Array.from({ length: 52 }, () => bell(r)), q = mean(a); return a.map(x => x - q); }, y = v(), sy = Math.sqrt(dot(y, y)); return { y, C: Array.from({ length: 400 }, () => { const x = v(), s = Math.sqrt(dot(x, x)); return { x, c: dot(x, y) / s / sy }; }) }; }; let D = gen(); const best = () => D.C.slice(0, m).reduce((a, c) => Math.abs(c.c) > Math.abs(a.c) ? c : a), d = plot(b, 280, w => { const f = frame(w, 280, [-3.2, 3.2, [-3, -2, -1, 0, 1, 2, 3], 'the best column so far'], [-3.2, 3.2, [-3, -2, -1, 0, 1, 2, 3], 'sales'], 34), q = best(), s = dot(q.x, D.y) / dot(q.x, q.x), cl = v => Math.max(-3.2, Math.min(3.2, v)); return f.grid + `<line x1="${f.X(-3)}" y1="${f.Y(cl(-3 * s))}" x2="${f.X(3)}" y2="${f.Y(cl(3 * s))}" stroke="var(--hot)" stroke-width="3"/>` + q.x.map((x, i) => `<circle cx="${f.X(cl(x))}" cy="${f.Y(cl(D.y[i]))}" r="4.5" fill="var(--navy)" opacity=".8"/>`).join(''); }, 'Random sales against the best random column', true), go = () => { d(); const c = best().c, t = Math.abs(c) * Math.sqrt(50 / (1 - c * c)); say.innerHTML = `Best of ${m}: correlation <b>${fmt(c, 2)}</b>. ${t > 2.01 ? `Alone, it would be "significant" at 5%. Among ${m} columns this is no surprise.` : 'Not significant.'}`; }; b.append(say); controls(b, range('Columns that you tried', { min: 1, max: 400, step: 1, value: m }, v => { m = v; go(); })); const row = el('<div class="row"></div>'), nb = el('<button type="button">New random numbers</button>'); nb.onclick = () => { seed++; D = gen(); go(); }; row.append(nb); b.append(row); go(); },
    pull(b) { figure(b, 'Pull towards the middle', 'Every point is a product. Sales levels in logs.'); let c = 1; const say = el('<p class="say" role="status"></p>'), d = plot(b, 330, w => { const f = frame(w, 330, [0, 7, [0, 1, 2, 3, 4, 5, 6, 7], 'estimate from 3 weeks'], [0, 7, [0, 1, 2, 3, 4, 5, 6, 7], 'level in the next 16 weeks'], 34); return f.grid + `<line x1="${f.X(0)}" y1="${f.Y(0)}" x2="${f.X(7)}" y2="${f.Y(7)}" stroke="var(--teal)" stroke-width="2.5"/><line x1="${f.X(SHR.m)}" x2="${f.X(SHR.m)}" y1="${f.Y(0)}" y2="${f.Y(7)}" stroke="var(--soft)" stroke-dasharray="5 5"/>` + SHR.x.map((x, i) => `<circle cx="${f.X(Math.min(7, SHR.m + c * (x - SHR.m)))}" cy="${f.Y(Math.min(7, SHR.t[i]))}" r="3" fill="var(--navy)" opacity=".45"/>`).join(''); }, 'Estimated and true sales levels of 500 products', true), go = () => { d(); say.innerHTML = `Error (RMSE): <b>${fmt(SHR.err(c), 3)}</b>. Without pulling: ${fmt(SHR.err(1), 3)}. ${c === 0 ? 'All products have the same estimate now.' : ''}`; }; b.append(legend([['Exactly right', 'var(--teal)'], ['Mean of all products (dashed)', 'var(--soft)']]), say); controls(b, range('Keep this part of the difference, c', { min: 0, max: 1, step: .01, value: c, show: v => fmt(v, 2) }, v => { c = v; go(); })); go(); },
    knob(b) { figure(b, 'Training and test, for each λ', '90 columns, 500 training rows. RMSE in logs. The dashed line is the simple model with 12 columns.'); let i = 0; const say = el('<p class="say" role="status"></p>'), n = LAMBDA.length, d = plot(b, 290, w => { const f = frame(w, 290, [-.3, n - .7, LAMBDA.map((_, j) => j), 'λ', j => LAMBDA[j][0] >= 1000 ? LAMBDA[j][0] / 1000 + 'k' : String(LAMBDA[j][0])], [.9, 1.4, [.9, 1, 1.1, 1.2, 1.3, 1.4], 'RMSE', v => fmt(v, 1)], 38), L = (q, c) => `<path d="${line(LAMBDA.map((r, j) => [f.X(j), f.Y(r[q])]))}" fill="none" stroke="var(--${c})" stroke-width="3"/><circle cx="${f.X(i)}" cy="${f.Y(LAMBDA[i][q])}" r="7" fill="var(--${c})"/>`; return f.grid + `<line x1="${f.X(-.3)}" x2="${f.X(n - .7)}" y1="${f.Y(GROW[0][2])}" y2="${f.Y(GROW[0][2])}" stroke="var(--soft)" stroke-width="2" stroke-dasharray="6 5"/>` + L(1, 'navy') + L(2, 'hot'); }, 'Training error and test error for each lambda', true), go = () => { d(); const [l, a, t] = LAMBDA[i]; say.innerHTML = `λ = ${fmt(l)}: training <b>${fmt(a, 3)}</b>, test <b>${fmt(t, 3)}</b>. ${i === 0 ? 'Plain least squares. The gap is variance.' : l === 300 ? 'The lowest test error.' : i === n - 1 ? 'Everything is pulled too far. Both errors are large: bias.' : ''}`; }; b.append(legend([['Training', 'var(--navy)'], ['Test', 'var(--hot)']]), say); controls(b, range('λ', { min: 0, max: n - 1, step: 1, value: i, show: v => fmt(LAMBDA[v][0]) }, v => { i = v; go(); })); go(); },
    weeks(b) { figure(b, 'Twelve votes', 'Squared error of the model minus that of the line, week by week. Above 0: the line was better.'); let k = 'mean'; const N = { mean: 'the mean of 12', near: '100 neighbors', many: '90 columns' }, say = el('<p class="say" role="status"></p>'), d = plot(b, 260, w => { const f = frame(w, 260, [36.3, 48.7, [37, 39, 41, 43, 45, 47], 'week'], [-.05, .25, [0, .1, .2], 'difference', v => fmt(v, 1)], 36), bw = (f.X(1) - f.X(0)) * .7, D = WEEKS[k], m = mean(D), s = Math.sqrt(sum(D.map(v => (v - m) ** 2)) / 11 / 12); return f.grid + `<rect x="${f.X(36.3)}" width="${f.X(48.7) - f.X(36.3)}" y="${f.Y(m + 2 * s)}" height="${Math.max(2, f.Y(m - 2 * s) - f.Y(m + 2 * s))}" fill="var(--hot)" opacity=".25"/>` + D.map((v, i) => `<rect x="${f.X(37 + i) - bw / 2}" y="${Math.min(f.Y(v), f.Y(0))}" width="${bw}" height="${Math.max(1, Math.abs(f.Y(v) - f.Y(0)))}" fill="var(--teal)"/>`).join('') + `<line x1="${f.X(36.3)}" x2="${f.X(48.7)}" y1="${f.Y(m)}" y2="${f.Y(m)}" stroke="var(--hot)" stroke-width="2.5"/><line x1="${f.X(36.3)}" x2="${f.X(48.7)}" y1="${f.Y(0)}" y2="${f.Y(0)}" stroke="var(--ink)"/>`; }, 'Difference of the squared errors in 12 weeks', true), go = () => { d(); const D = WEEKS[k], m = mean(D), s = Math.sqrt(sum(D.map(v => (v - m) ** 2)) / 11 / 12); say.innerHTML = `Against ${N[k]}: mean <b>${fmt(m, 3)}</b>, two standard errors ${fmt(2 * s, 3)}. The line was better in <b>${D.filter(v => v > 0).length}</b> of 12 weeks.`; }; b.append(legend([['One week', 'var(--teal)'], ['Mean ± 2 standard errors', 'var(--hot)']]), say); controls(b, seg('Compare the line with', [['mean', 'Mean of 12'], ['near', '100 neighbors'], ['many', '90 columns']], k, v => { k = v; go(); })); go(); }
  } };
}
