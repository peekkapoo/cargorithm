/* K1: linear regression. The juice data (58 stores, 16 weeks, source `dff`) and the weekly sales of the shop (source `ret`) are real, both in data/s3-demand.js. */
{ const R = String.raw, { sum, mean } = Stat,
  plain = (x, d = 0) => fmt(x, d).replace(/,/g, '').replace('−', '-'), pc = (x, d = 0) => fmt(x * 100, d) + '%', sg = (x, d = 0) => (x < 0 ? '- ' : '+ ') + plain(Math.abs(x), d), big = x => plain(x).replace(/\B(?=(\d{3})+$)/g, '{,}'),
  tab = (h, rows) => `<div class="scroll"><table><thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,
  /* Least squares: columns X (array of rows), target y. Solves the normal equations and returns coefficients, standard errors, residuals, R² */
  solveM = (A, B) => { const n = A.length, M = A.map((r, i) => [...r, ...B[i]]); for (let c = 0; c < n; c++) { let p = c; for (let i = c; i < n; i++) if (Math.abs(M[i][c]) > Math.abs(M[p][c])) p = i; [M[c], M[p]] = [M[p], M[c]]; for (let i = 0; i < n; i++) if (i !== c) { const f = M[i][c] / M[c][c]; for (let j = c; j < M[i].length; j++) M[i][j] -= f * M[c][j]; } } return M.map((r, i) => r.slice(n).map(v => v / r[i])); },
  ols = (X, y) => { const k = X[0].length, n = X.length, A = Array.from({ length: k }, (_, i) => Array.from({ length: k }, (_, j) => sum(X.map(r => r[i] * r[j])))), I = A.map((_, i) => A.map((_, j) => +(i === j))), V = solveM(A, I), c = Array.from({ length: k }, (_, i) => sum(X.map((r, q) => r[i] * y[q]))), b = V.map(r => sum(r.map((v, i) => v * c[i]))), e = y.map((v, q) => v - sum(X[q].map((x, i) => x * b[i]))), m = mean(y), sse = sum(e.map(v => v * v)), s = n > k ? Math.sqrt(sse / (n - k)) : 0; return { b, e, s, sse, se: V.map((r, i) => s * Math.sqrt(r[i])), r2: 1 - sse / sum(y.map(v => (v - m) ** 2)) }; },
  J = Real.juice.filter(x => x.brand === 5).sort((a, b) => a.week - b.week), P = J.map(x => x.price), Q = J.map(x => x.cartons), LP = P.map(Math.log), LQ = Q.map(Math.log), AD = J.map(x => +x.ad),
  LIN = ols(P.map(p => [1, p]), Q), LOG = ols(LP.map(p => [1, p]), LQ), WITH = ols(LP.map((p, i) => [1, p, AD[i]]), LQ), DELTA = ols(LP.map(p => [1, p]), AD), LEV = LP.map(p => 1 / 16 + (p - mean(LP)) ** 2 / sum(LP.map(v => (v - mean(LP)) ** 2))),
  ALLJ = Real.juice, BR = [...new Set(ALLJ.map(x => x.brand))], yy = ALLJ.map(x => Math.log(x.cartons)), dum = x => BR.map(b => +(x.brand === b)),
  MIX = ols(ALLJ.map(x => [1, Math.log(x.price)]), yy), FIX = ols(ALLJ.map(x => [...dum(x), Math.log(x.price)]), yy), FIXAD = ols(ALLJ.map(x => [...dum(x), Math.log(x.price), +x.ad]), yy), last = (m, k = 1) => [m.b[m.b.length - k], m.se[m.se.length - k]], T14Q = 2.145,
  TOY = [[2, 9], [3, 7], [4, 4], [5, 4]],
  /* Weeks of 200 products, each compared with the average of the product */
  PAIRS = Real.products.map(p => ({ w: p.weeks, m: mean(p.weeks) })).filter(p => p.m >= 20).flatMap(p => p.w.slice(0, -1).map((v, t) => [v / p.m, p.w[t + 1] / p.m])), NEXT = ols(PAIRS.map(p => [1, p[0]]), PAIRS.map(p => p[1])), BIN = [[0, .25], [.25, .75], [.75, 1.25], [1.25, 2], [2, 3], [3, 99]].map(([a, b]) => { const k = PAIRS.filter(p => p[0] >= a && p[0] < b); return [a, b, k.length, mean(k.map(p => p[0])), mean(k.map(p => p[1]))]; }),
  rnd = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; },
  RD = 'import numpy as np\nimport pandas as pd\njuice = pd.read_csv("juice.csv")\nmm = juice[juice["brand"] == 5].sort_values("week")        # Minute Maid, 16 weeks\n',
  /* Drag with a finger or the mouse inside the drawing of a figure */
  drag = (b, on) => { const h = $('svg', b).parentNode; let held = false; const go = e => { const r = $('svg', b).getBoundingClientRect(); on(e.clientX - r.left, e.clientY - r.top); }; h.style.touchAction = 'none'; h.onpointerdown = e => { held = true; h.setPointerCapture(e.pointerId); go(e); e.preventDefault(); }; h.onpointermove = e => { if (held) go(e); }; h.onpointerup = h.onpointercancel = () => { held = false; }; },
  NP = 'import numpy as np\n';
Lessons.k1 = { code: 'K1', title: 'Linear regression', cpim: null, lead: 'How many more cartons do we sell if the price falls by 10%? You have sixteen weeks of real data, and the points do not lie on a line. Regression finds the line that fits best, and it does the same with ten or a thousand columns. It is more than 200 years old, it needs only the mathematics that you already have, and it is still the first model that every data scientist tries. This lesson derives it twice, and then spends most of its time on the ways in which it can fool you.', strands: ['data'],
  days: [['Sixteen points and a line', ['cloud', 'square', 'solve', 'drill1'], 65, 'You will decide what "fits best" means, and derive the line with two derivatives.'],
    ['The shadow of the data', ['shadow', 'normal', 'tool', 'drill2'], 65, 'You will see the same line as a right angle in sixteen dimensions, and get a formula for any number of columns.'],
    ['One more column', ['ad', 'hold', 'left', 'drill3'], 70, 'You will watch a price effect shrink from −5.4 to −1.6, and prove with a formula where the rest went.'],
    ['Curves, groups and logs', ['logs', 'back', 'groups', 'drill4'], 65, 'You will use the same machine for curves, for yes-or-no columns, and for eleven brands at once.'],
    ['Look at what is left over', ['look', 'power', 'time', 'drill5'], 60, 'You will read residuals like a doctor reads an X-ray.'],
    ['How sure are you?', ['sure', 'share', 'twins', 'drill6'], 70, 'You will derive the uncertainty of a slope, and learn when R² lies.'],
    ['What a line cannot say', ['cause', 'again', 'report', 'drill7'], 65, 'You will separate "goes together" from "causes", and explain why the best product of the week is worse next week.']],
  sections: [
  /* ================= Part 1 ================= */
  { id: 'cloud', lens: 'data', title: 'Sixteen weeks of orange juice', html: R`
<p>In T14 the demand of the two desks was given: 10 fewer pieces for each unit of price. Where do such numbers come from? Nobody can look them up, so they must be learned from data. This lesson shows how it is done, and also how easily you learn the wrong thing.</p>
<p>You know these numbers from S3: one juice, Minute Maid, in 58 stores in Chicago, during 16 weeks. {{dff}} Each point is a week.</p>
<div data-fig="fit"></div>
<p>In ten of the weeks the price was 2.99. In five weeks there was a large price cut with an advertisement. The manager asks a simple question: "What do we sell at 2.50?" There was no such week.</p>
<p>There are weeks at higher and at lower prices around it, so there must be something to say. But we need a rule that connects price and sales. The simplest one is a line, $\hat q = a + bp$. The hat on the $q$ means "predicted". No line goes through all points, so for each week something is left over:</p>
$$e_i = q_i - (a + b p_i)$$
<p>This is called the [[residual::What the model did not explain: the true value minus the predicted one]]. Drag the two sliders and try to find a good line by eye. Then ask yourself: what exactly have you tried to make small?</p>
<div data-ask="0"></div>` },
  { id: 'square', lens: 'math', title: 'What does "best" mean?', html: R`
<p>Every line gives sixteen residuals. To compare two lines, you must turn sixteen numbers into one. Here are three ideas for this:</p>
${tab(['Make small', 'What happens'], [['The sum of the residuals', 'Useless. +5,000 and −5,000 cancel. Even a horizontal line through the mean has the sum 0'], ['The sum of the absolute values', 'Sensible. One wild week does not disturb it much. But it has corners, and there is no formula'], ['The sum of the <b>squares</b>', 'Smooth, one bowl, a simple formula. But an error of 10,000 counts a hundred times as much as an error of 1,000']])}
<p>You met this choice in T3. The absolute values lead to the median, the squares to the mean. A line by squares is a <b>moving mean</b>: for each price, it wants to predict the average sales. A line by absolute values predicts the median.</p>
<p>The method of squares was published by Legendre in 1805, for the orbits of comets. Four years later Gauss wrote that he had used it since 1795, and the two never became friends. {{stl}} Both liked it for the same reason that you will like it in a minute: <b>it can be solved.</b> It is called [[least squares::Choose the line for which the sum of the squared residuals is as small as possible]].</p>
<div data-ask="1"></div>` },
  { id: 'solve', lens: 'math', title: 'Two slopes, two equations', html: R`
<p>The word "solved" is a promise, so let us see if it is kept. The sum of squares is a function of two variables, $a$ and $b$, because the data are fixed numbers:</p>
$$S(a, b) = \sum_i (q_i - a - b p_i)^2$$
<p>T14 tells you what to do. Set both partial derivatives to 0. By the chain rule they are</p>
$$\frac{\partial S}{\partial a} = -2\sum_i e_i = 0 \qquad\qquad \frac{\partial S}{\partial b} = -2\sum_i p_i e_i = 0$$
<p>Read them as sentences. The first one says that <b>the residuals add up to zero.</b> Divide it by $n$, and you get $\bar q = a + b\bar p$, so the line goes through the middle of the cloud, and $a = \bar q - b\bar p$. Put this into the second one and solve it for $b$:</p>
$$\boxed{\;b = \frac{\sum (p_i - \bar p)(q_i - \bar q)}{\sum (p_i - \bar p)^2} = \frac{\text{covariance}}{\text{variance of } p} \qquad a = \bar q - b\,\bar p\;}$$
<p>Is it the lowest point and not a saddle? $S$ is a sum of squares, so it is a bowl. (The test of T14 gives $4n\sum(p_i - \bar p)^2 > 0$.) $\blacksquare$</p>
<p>Do it once by hand, with four points: $(2, 9), (3, 7), (4, 4), (5, 4)$. The means are 3.5 and 6. The top is $(-1.5)(3) + (-0.5)(1) + (0.5)(-2) + (1.5)(-2) = -9$, and the bottom is $2.25 + 0.25 + 0.25 + 2.25 = 5$. So $b = -1.8$ and $a = 6 + 1.8 \cdot 3.5 = 12.3$.</p>
<p>For the juice the computer finds $\hat q = ${big(LIN.b[0])} ${sg(LIN.b[1]).replace(/(\d)(\d{3})$/, '$1{,}$2')}\,p$. One dollar more costs about 31,000 cartons. At 2.50 we expect ${fmt(LIN.b[0] + LIN.b[1] * 2.5)} cartons. Test it with the regular price: at 2.99 the line expects about ${fmt(LIN.b[0] + LIN.b[1] * 2.99)}, and this is roughly what the ten normal weeks show.</p>
<div data-ask="2"></div>
<div data-run="0"></div>` },
  { id: 'drill1', lens: 'math', title: 'Practice: lines by hand', html: R`<div data-drills="0-4"></div>` },
  /* ================= Part 2 ================= */
  { id: 'shadow', lens: 'math', title: 'The same line, without any derivative', html: R`
<p>Two derivatives, two equations, finished. Why look at it a second time? Because the first way hides something that you will need for models with a hundred columns.</p>
<p>Now forget the picture with the points. Look at the data as <b>columns</b> (T12). The sales are one arrow $y$ with 16 numbers, an arrow in a space with 16 dimensions. The prices are another arrow $p$, and there is an arrow of sixteen ones, $\mathbf 1$.</p>
<p>A prediction $a\mathbf 1 + b p$ is a mixture of two arrows. All possible mixtures together form a plane in this space (T12). Our $y$ does not lie in the plane, because no line fits perfectly. The sum of squares is $|y - \hat y|^2$, the squared <b>distance</b> from the tip of $y$ to a point of the plane. So the question "which line fits best?" becomes:</p>
<p><b>Which point of the plane is closest to $y$?</b></p>
<p>You know the answer from standing in front of a wall: drop straight down. The closest point is the one below, where the connection stands at a right angle on the plane. It is the shadow of $y$ when the sun is directly above.</p>
<p>Move $b$ in the figure until the red line is as short as possible. Then read the dot product.</p>
<div data-fig="shadow"></div>
<p>The proof is Pythagoras. Let $\hat y$ be the point with the right angle, and $z$ any other point of the plane. Then $y$, $\hat y$, $z$ form a triangle with a right angle at $\hat y$, and</p>
$$|y - z|^2 = |y - \hat y|^2 + |\hat y - z|^2 \ge |y - \hat y|^2 \qquad\blacksquare$$
<p>No derivative, no second derivative, and it works in any number of dimensions.</p>
<div data-ask="3"></div>` },
  { id: 'normal', lens: 'math', title: 'One formula for a thousand columns', html: R`
<p>A picture is no program. But a right angle can be calculated, since T12. "Right angle on the plane" means: at a right angle to every arrow that lies in it. So the dot product of the residual $e = y - \hat y$ with each column is 0. Write the columns side by side as a matrix $X$, and the coefficients as a vector $\beta$. Then $\hat y = X\beta$, and all dot products at once are</p>
$$X^T(y - X\beta) = 0 \quad\Rightarrow\quad \boxed{\;X^T X\,\beta = X^T y\;}$$
<p>These are the [[normal equations::The system of equations for the least-squares coefficients. "Normal" is an old word for "at a right angle"]]. For two columns they are exactly the two equations of Part 1, because the dot product with $\mathbf 1$ is $\sum e_i = 0$, and the dot product with $p$ is $\sum p_i e_i = 0$. So the two ways meet.</p>
<p>This way also brings a gift, because nothing in the calculation knows how many columns $X$ has. Add the temperature, the price of the competitor, or the day of the week, and the formula stays the same. So a regression with 100 columns is a system of 100 linear equations (T13).</p>
<p>When does it have exactly one solution? It has one when no column is a mixture of the others (T13: full rank). If you take the price in dollars <b>and</b> the price in dong, the plane is still the same plane, but there are infinitely many ways to describe the same point. So the shadow is unique, but the coefficients are not.</p>
<div data-ask="4"></div>` },
  { id: 'tool', lens: 'tech', title: 'Let NumPy do it', html: R`
<p>You could write <code>np.linalg.solve(X.T @ X, X.T @ y)</code>. It is correct, but a careful programmer does not do it. The condition number of $X^TX$ is the <b>square</b> of that of $X$ (T13): what was shaky becomes very shaky. Better:</p>
<pre><code>beta, *_ = np.linalg.lstsq(X, y, rcond=None)</code></pre>
<p>It finds the shadow without calculating $X^TX$. {{nps}} And it does not crash if two columns are the same. The matrix $X$ needs a column of ones, or the line must go through zero. This is the most common beginner's mistake:</p>
<pre><code>X = np.column_stack([np.ones(16), price])</code></pre>
<p>In companies people use <code>statsmodels</code> or <code>scikit-learn</code>. They calculate the same shadow, and print a table around it. After Part 6 you will understand every number in this table.</p>
<div data-ask="5"></div>
<div data-run="1"></div>` },
  { id: 'drill2', lens: 'math', title: 'Practice: shadows and equations', html: R`<div data-drills="5-9"></div>` },
  /* ================= Part 3 ================= */
  { id: 'ad', lens: 'data', title: 'A surprise', html: R`
<p>The machine works. Now use it, and be careful, because it will answer any question that you ask, also a wrong one.</p>
<p>A price is better seen in percent than in dollars (T7). So take logarithms of both sides, $\ln q = \alpha + \beta \ln p$. Then $\beta$ is the elasticity, and Part 4 will say more about it. The result for the 16 weeks is</p>
$$\ln \hat q = ${plain(LOG.b[0], 2)} ${sg(LOG.b[1], 2)}\,\ln p$$
<p>If the price falls by 1%, sales grow by 5.4%. That is a very strong effect. The marketing manager is excited and wants to cut the price by 10%.</p>
<p>Before you read on, go back to the first picture. What else was different in the cheap weeks? The juice was <b>also in the newspaper</b>. Which of the two has moved the cartons? To find out, add a second column, which is 1 if there was an advertisement and 0 if not:</p>
$$\ln \hat q = ${plain(WITH.b[0], 2)} ${sg(WITH.b[1], 2)}\,\ln p ${sg(WITH.b[2], 2)}\,\text{ad}$$
<p>Read it again. The elasticity is not −5.4 but −1.6, and the advertisement multiplies the sales by $e^{1.36} = ${fmt(Math.exp(WITH.b[2]), 1)}$. So a price cut of 10% <b>without</b> the newspaper would bring about 18% more cartons, not 77%.</p>
<div data-fig="ad"></div>
<p>The data are the same, and both models are calculated correctly. Still, one additional column has turned a gold mine into a loss. If you remember only one thing from this lesson, take this one.</p>
<div data-ask="6"></div>` },
  { id: 'hold', lens: 'math', title: 'What does "all else equal" mean?', html: R`
<p>In a model with several columns, a coefficient answers this question: by how much does the prediction change if <b>this</b> column grows by 1 and <b>all others stay the same</b>? It is a partial derivative (T14).</p>
<p>How can the computer know this, if in the data nothing ever stayed the same? There is a beautiful way to see it. First let the advertisement explain the price as well as it can. Something is left: the part of the price that has nothing to do with the advertisement. Do the same with the sales. Then draw one line through these two leftovers:</p>
$$\text{slope of (rest of } \ln q) \text{ on (rest of } \ln p) = ${plain(WITH.b[1], 2)}$$
<p>It is exactly the same number as in the large model, always. So a regression with many columns compares weeks after it has <b>removed</b> everything that the other columns can explain.</p>
<p>This also shows the weak side. If the advertisement explains nearly the whole price, then hardly anything is left over for the comparison. In our data the price stood at 2.99 in all but one of the weeks without advertisement. The −1.6 rests on a few small differences. Part 6 will put a number on this doubt.</p>
<div data-ask="7"></div>` },
  { id: 'left', lens: 'math', title: 'Where did the rest go?', html: R`
<p>The slope went from −5.40 to −1.57. Where are the other 3.83? They can be calculated. Let the true connection be $y = \alpha + \beta x + \gamma z$, and you forget $z$. Your short model must then explain $z$ with $x$, as well as it can, so $z \approx c + \delta x$. Put it in:</p>
$$y = \alpha + \beta x + \gamma(c + \delta x) + \dots = \dots + (\beta + \gamma\delta)\,x$$
$$\boxed{\;b_{\text{short}} = \beta + \gamma \cdot \delta\;}$$
<p>Now take our numbers. The effect of the advertisement is $\gamma = ${plain(WITH.b[2], 3)}$. The slope of "ad" on $\ln p$ is $\delta = ${plain(DELTA.b[1], 3)}$, and it is negative because cheap weeks have advertisements. So</p>
$$${plain(WITH.b[1], 3)} + ${plain(WITH.b[2], 3)} \cdot (${plain(DELTA.b[1], 3)}) = ${plain(WITH.b[1] + WITH.b[2] * DELTA.b[1], 3)}$$
<p>Exactly the short slope. This error is called [[omitted variable bias::The error in a coefficient when a variable is missing that influences the result and moves together with the column]]. It needs <b>two</b> things at once: the forgotten variable must influence the sales ($\gamma \ne 0$), and it must move together with the price ($\delta \ne 0$). If one of them is 0, you may forget it in peace.</p>
<p>The formula is also useful if you have <b>no</b> data about $z$. You can still say the direction. "In hot weeks people drink more juice, and in hot weeks we raise the price. So $\gamma > 0$ and $\delta > 0$, and our price effect looks weaker than it is." This is how professionals argue in a meeting. Often the direction is all that you need for a decision.</p>
<div data-ask="8"></div>
<div data-run="2"></div>` },
  { id: 'drill3', lens: 'math', title: 'Practice: more columns', html: R`<div data-drills="10-14"></div>` },
  /* ================= Part 4 ================= */
  { id: 'logs', lens: 'math', title: 'Linear in what?', html: R`
<p>We have used logarithms without asking for permission. Is this still a linear regression? "Linear" sounds as if only straight lines were possible, but the word refers to the <b>coefficients</b>, not to the data. You may put any column into $X$, such as $p^2$, $\ln p$, $\frac{1}{p}$ or "is it December?", because the shadow does not care how you made the column.</p>
${tab(['Model', 'Meaning of the slope'], [['$q = a + bp$', 'One dollar more: $b$ cartons more or less'], ['$\\ln q = a + bp$', 'One dollar more: about $100 \\cdot b$ percent (for small $b$)'], ['$\\ln q = a + b\\ln p$', '1% more: $b$ percent. The elasticity (T7)'], ['$q = a + bp + cp^2$', 'A curve with a top or a bottom'], ['$q = a + b\\sin\\frac{2\\pi t}{52} + c\\cos\\frac{2\\pi t}{52}$', 'A smooth season of one year']])}
<p>Which one is right for the juice? Ask for a price at the border, 3.30 dollars. The line says ${fmt(LIN.b[0] + LIN.b[1] * 3.3)} cartons, less than nothing. The model with logs says ${fmt(Math.exp(LOG.b[0] + LOG.b[1] * Math.log(3.3)))}. It can never become negative. For amounts, prices and money, logs are usually the better first try, because effects there are mostly in percent, and large values also have large errors.</p>
<div data-ask="9"></div>` },
  { id: 'back', lens: 'math', title: 'The way back is not free', html: R`
<p>Logs are comfortable on the way into the model, but on the way out there is a trap. The model predicts $\ln q$, and you want $q$. So take $e^{\text{prediction}}$. At 2.50 this gives ${fmt(Math.exp(LOG.b[0] + LOG.b[1] * Math.log(2.5)))}. But is this the <b>average</b> that we expect?</p>
<p>It is not. Take two weeks with 100 and 10,000 cartons. The mean of the logs belongs to $\sqrt{100 \cdot 10{,}000} = 1{,}000$, but the true mean is 5,050. The exponential of an average is always below the average of the exponentials. (T5 called this the flaw of averages. In T6, for the log-normal distribution, $e^\mu$ is the median, not the mean.)</p>
<p>A simple repair comes from Duan. {{dua}} Calculate $e^{e_i}$ for all residuals, take the average, and multiply the prediction by it. Here the average is ${fmt(mean(LOG.e.map(Math.exp)), 3)}, so the prediction becomes ${pc(mean(LOG.e.map(Math.exp)) - 1)} larger.</p>
<p>Do you need it? If you want a typical week, no. If you add up 52 weeks for a contract with the supplier, yes. Otherwise you order 9% too little, all year long, and nobody finds the reason.</p>
<div data-ask="10"></div>` },
  { id: 'groups', lens: 'data', title: 'Eleven brands at once', html: R`
<p>Sixteen weeks are few. But the file has eleven brands, so it has 176 rows, and it is tempting to use them all. The first try, one line through all points, says that the elasticity is ${fmt(last(MIX)[0], 2)}. Does the price suddenly hardly matter?</p>
<p>Think about who is in the cloud. Tropicana is expensive <b>and</b> popular, while the cheap brands are cheap <b>and</b> weak. If you compare Tropicana with a no-name juice, you do not see what happens when a price changes. You see that people like Tropicana. So this is a forgotten variable again, and here it is the brand.</p>
<p>So give each brand its own starting level. Make eleven columns, each with a 1 for its own brand and 0 elsewhere. Such a column is called a [[dummy variable::A column with 1 and 0 that says whether a row belongs to a group]]. The price keeps one common slope. Now each brand is compared only <b>with itself</b>:</p>
${tab(['Model with 176 rows', 'Elasticity', 'Standard error'], [['One line for all', fmt(last(MIX)[0], 2), fmt(last(MIX)[1], 2)], ['Each brand has its own level', fmt(last(FIX)[0], 2), fmt(last(FIX)[1], 2)], ['And a column for the advertisement', `<b>${fmt(last(FIXAD, 2)[0], 2)}</b>`, fmt(last(FIXAD, 2)[1], 2)]])}
<p>The last line is our best answer today. With eleven brands there are enough cheap weeks without an advertisement and expensive weeks with one, so the two effects can be separated. The advertisement alone multiplies the sales by $e^{${plain(last(FIXAD)[0], 2)}} = ${fmt(Math.exp(last(FIXAD)[0]), 1)}$.</p>
<p>A warning about the columns: if you use all eleven dummies, leave out the column of ones. The eleven add up to it, and the rank breaks (Part 2). Or keep the ones and leave out one brand. Then every coefficient says "compared with this brand".</p>
<p>One more thought. Over many published studies, the average price elasticity of a brand is about −2.6 (T7). {{bij}} We measured a short-term effect: people who buy juice this week and not next week, or this brand and not the other one. A <b>permanent</b> lower price would probably bring much less.</p>
<div data-ask="11"></div>
<div data-run="3"></div>` },
  { id: 'drill4', lens: 'math', title: 'Practice: logs and dummies', html: R`<div data-drills="15-18"></div>` },
  /* ================= Part 5 ================= */
  { id: 'look', lens: 'data', title: 'An X-ray of the model', html: R`
<p>You have a model that you like. This is the most dangerous moment of the whole work. A doctor who likes his first diagnosis does not look at the X-ray any more.</p>
<p>The coefficients are only the part that the model has understood. What it has <b>not</b> understood is in the residuals. If the model is good, they look like noise: no pattern, whatever you draw on the horizontal axis. So always make one picture: prediction on the horizontal axis, residual on the vertical one. Go through the five pictures and name the problem before you read the table.</p>
<div data-fig="look"></div>
${tab(['You see', 'It means', 'Try'], [['A cloud without a shape', 'Good', ''], ['A smile or a frown', 'The true connection is a curve', 'Logs, or a square'], ['A trumpet: small errors left, large ones right', 'Large values have large errors', 'Logs of the target'], ['Two clouds', 'A group is missing', 'A dummy variable'], ['One lonely point', 'A mistake, or the most interesting day of the year', 'Go and ask']])}
<p>In D4 you saw data sets with the same mean, spread and correlation that look completely different. {{mat}} They also have the same regression line. Without a picture, nobody would notice.</p>
<p>And what about our juice? In the model with the advertisement, two weeks stand out, week 46 and week 56. The price was normal, there was no advertisement, and the stores sold about twice as much as predicted. In both weeks something happened that is not in the file. We do not know what it was, and an honest report mentions this.</p>
<div data-ask="12"></div>` },
  { id: 'power', lens: 'math', title: 'Some points pull harder', html: R`
<p>The lonely point deserves a closer look. Sometimes one point decides the whole line. When? Imagine a board on a support in the middle, the mean of $x$. A person who sits near the support can jump, and the board does not tilt. A person at the end moves it with one finger. The points of a regression do the same. How strongly a point can pull is its [[leverage::How far a point is from the center in the direction of the columns. A point with high leverage can turn the line alone]]:</p>
$$h_i = \frac{1}{n} + \frac{(x_i - \bar x)^2}{\sum_j (x_j - \bar x)^2}$$
<div data-fig="lever"></div>
<p>All $h_i$ together add up to the number of coefficients, here 2. So the average is $2/16 = 0.125$. In our data the two weeks at 1.99 dollars have ${fmt(LEV[6], 2)} each. These two weeks carry more than half of all information about the slope. All ten weeks at 2.99 together have ${fmt(.0905 * 10, 1)}.</p>
<p>A high leverage is not an error. A price that you have tried only twice is valuable information. But you should know on whose shoulders your result stands. The test takes one line of code: leave out one week after the other, and calculate again. Here the slope moves between −5.63 and −5.27. No single week can turn the result around. That is good news.</p>
<div data-ask="13"></div>` },
  { id: 'time', lens: 'data', title: 'The order of the weeks', html: R`
<p>The X-ray has shown the residuals against the prediction. Data over time have one more trap, and this picture does not show it. Draw the residuals in the order of the weeks. If a positive one is usually followed by a positive one, then something slow is missing: a trend, a season, a competitor who closed. The weeks are then not independent, and sixteen weeks do not contain the information of sixteen weeks (T10: 740 flights that were only 104).</p>
<p>A quick test: the correlation of each residual with the one before. Between −0.4 and +0.4 is normal for 16 weeks. (The rule from T10: about $\pm\frac{2}{\sqrt n}$, a little less here.) For our juice it is −0.14. Nothing to see.</p>
<p>The worst case is two series that both simply grow. The number of pharmacies in Ho Chi Minh City and the number of electric cars in Norway would probably show a wonderful $R^2$. Both have a trend, and any two trends fit each other. The cure is to compare <b>changes</b> and not levels: does one grow faster in the months in which the other one grows faster?</p>
<div data-ask="14"></div>` },
  { id: 'drill5', lens: 'math', title: 'Practice: residuals and leverage', html: R`<div data-drills="19-22"></div>` },
  /* ================= Part 6 ================= */
  { id: 'sure', lens: 'math', title: 'The slope is only an estimate', html: R`
<p>The model has passed all pictures. Then somebody asks: "You say −5.4. Is it not −4, or −7?" Another sixteen weeks would give another slope. How different would it be? In T10 you derived the standard error of a mean. Here is the one of a slope, and it takes four lines.</p>
<p>Let the truth be $y_i = \alpha + \beta x_i + \varepsilon_i$ with independent errors of the standard deviation $\sigma$. The slope is a weighted sum of the $y_i$:</p>
$$b = \sum_i w_i y_i \qquad w_i = \frac{x_i - \bar x}{S_{xx}} \qquad S_{xx} = \sum_j (x_j - \bar x)^2$$
<p>The variance of a weighted sum of independent numbers is the sum of the squared weights times $\sigma^2$ (T5):</p>
$$\text{Var}(b) = \sigma^2 \sum_i w_i^2 = \sigma^2\,\frac{S_{xx}}{S_{xx}^2} = \frac{\sigma^2}{S_{xx}} \quad\Rightarrow\quad \boxed{\;SE(b) = \frac{\sigma}{\sqrt{S_{xx}}}\;} \qquad\blacksquare$$
<p>Estimate $\sigma$ from the residuals, with $s = \sqrt{\frac{\sum e_i^2}{n - 2}}$. Two coefficients were fitted, so you divide by $n - 2$.</p>
<p>Now read the formula. Your slope becomes better if the noise is small, and if <b>the prices are spread out</b>. A store that always asks 2.99 will never learn its elasticity, even in a hundred years. This is an instruction for managers: if you want to learn, you must change something.</p>
<p>For the short model: $SE = ${fmt(LOG.se[1], 2)}$. With 14 degrees of freedom, the 95% interval is $-5.40 \pm 2.14 \cdot 0.70$, so from ${fmt(LOG.b[1] - 2.145 * LOG.se[1], 1)} to ${fmt(LOG.b[1] + 2.145 * LOG.se[1], 1)}. The bootstrap of T10 gives nearly the same: −7.0 to −4.6. But remember Part 3: the interval knows only about chance. It does <b>not</b> know that the advertisement is missing. A small standard error around a wrong number is still a wrong number.</p>
<div data-ask="15"></div>` },
  { id: 'share', lens: 'math', title: 'R² and its tricks', html: R`
<p>How much of the up and down has the model explained? Because of the right angle, Pythagoras is true once more. All sums run over the 16 weeks:</p>
$$\underbrace{\sum (y_i - \bar y)^2}_{\text{all variation}} = \underbrace{\sum (\hat y_i - \bar y)^2}_{\text{explained}} + \underbrace{\sum e_i^2}_{\text{left over}} \qquad\qquad \boxed{\;R^2 = 1 - \frac{\sum e_i^2}{\sum (y_i - \bar y)^2}\;}$$
<p>With one column, it is the squared correlation of T5. Our models have ${fmt(LOG.r2, 2)} and ${fmt(WITH.r2, 2)}. Everybody loves this number, because it is one number and it looks like a school grade. It is not one, for three reasons.</p>
<p><b>It never falls when you add a column.</b> The reason is that a larger plane is never farther away. Take the juice model and add ten columns of pure random numbers, and $R^2$ rises from 0.81 to 0.96. With 14 columns it is 1.00. The model has learned nothing. It has only become free enough to touch every point. (K2 is about this.)</p>
<p><b>A high one does not mean "right".</b> The short model has 0.81, and its slope is more than three times too large. And <b>a low one does not mean "useless".</b> A model that explains 5% of the daily sales of a shop can still tell you exactly what a price change brings, if it has 100,000 rows.</p>
<p>So use it to compare two models with the same target and the same rows, and for nothing else.</p>
<div data-ask="16"></div>` },
  { id: 'twins', lens: 'math', title: 'Two columns that always walk together', html: R`
<p>Now the doubt from Part 3 gets its number. In the model with the advertisement, the elasticity is $${plain(WITH.b[1], 2)}$ with a standard error of <b>${fmt(WITH.se[1], 2)}</b>. The interval goes from ${fmt(WITH.b[1] - 2.16 * WITH.se[1], 1)} to ${fmt(WITH.b[1] + 2.16 * WITH.se[1], 1).replace(/^/, '+')}. From "very strong" to "even the wrong sign". The model fits better than the short one, and it knows less about the price!</p>
<p>The reason is the angle between the two columns. Price and advertisement have a correlation of −0.90. If you look for the shadow on a plane that is made of two nearly parallel arrows, the shadow itself is stable. But how to divide it between the two arrows is nearly arbitrary. This is called [[collinearity::Two or more columns carry nearly the same information. Their common effect is clear, their single effects are not]]. With $r$ as the correlation between the two columns, the variance of each slope grows by the factor</p>
$$\frac{1}{1 - r^2} = \frac{1}{1 - 0.90^2} = 5.3$$
<p>(Real programs call it VIF.) This is the canyon of T14 and the shaky system of T13, now as statistics.</p>
<p>What can you do? <b>Not</b> drop a column to get a nice small error. Then you are back at the wrong −5.4. Three honest ways: more data in which the two are not twins (we took ten more brands, and the standard error fell from 1.21 to 0.29). An experiment: cut the price without a newspaper in half of the stores. Or say openly that only the common effect is known.</p>
<div data-ask="17"></div>
<div data-run="4"></div>` },
  { id: 'drill6', lens: 'math', title: 'Practice: uncertainty', html: R`<div data-drills="23-27"></div>` },
  /* ================= Part 7 ================= */
  { id: 'cause', lens: 'sc', title: 'Goes together, or causes?', html: R`
<p>Everything so far was calculation. The last part is about words, and most mistakes with regressions are made there.</p>
<p>A regression describes how the columns move <b>together in your data</b>. Whether one causes the other is a question that no formula can answer. For each result, go through four explanations before you believe the first one:</p>
${tab(['Possibility', 'Example'], [['$x$ causes $y$', 'The lower price brings customers'], ['$y$ causes $x$', 'Cities with more police have more crime. The police go where crime is'], ['Something else causes both', 'The advertisement: with it the price falls, and the sales rise'], ['The choice of the data', 'You study only the products that still exist. The failed ones are not in the file']])}
<p>In supply chains the second one is everywhere. Products with a high safety stock have more stockouts. So does safety stock cause stockouts? No, planners give more stock to the difficult products. If a computer learns from such data, it will recommend to lower the stock.</p>
<p>For a <b>prediction</b> you do not need the cause. If umbrellas are sold, you may predict wet streets. For a <b>decision</b> you do: selling umbrellas does not make it rain. So first ask what the model is for. A forecast for next week, with normal prices and normal advertisements, may use the short model. The question "what happens if I cut the price?" may not. The surest way is an experiment (T11). If this is not possible, K8 has some clever ways.</p>
<div data-ask="18"></div>` },
  { id: 'again', lens: 'data', title: 'After the best week comes a worse one', html: R`
<p>There is one more explanation, and it needs no cause at all. It hides in the name of the method. The word "regression" means "going back". Galton used it in 1886. He had measured parents and their grown-up children. Very tall parents had tall children, but on average not <b>as</b> tall as themselves. {{gal}} He first thought that this was a law of biology. It is a law of arithmetic, and it is at work in your company every Monday. In 1933 an economist wrote a thick book which showed that successful companies become average with time. A statistician, Harold Hotelling, explained in a review that the numbers had to look like this, for purely arithmetic reasons. {{hot}}</p>
<p>Take 200 products of the real shop. {{ret}} Divide each week by the average of the product, so 1 is a normal week. Then sort the weeks and look at what happened in the week <b>after</b>:</p>
${tab(['Sales this week (1 = normal)', 'Weeks', 'Average this week', 'Average next week'], BIN.map(([a, b, n, x, y]) => [b > 50 ? `more than ${a}` : `${fmt(a, 2)} to ${fmt(b, 2)}`, fmt(n), fmt(x, 2), `<b>${fmt(y, 2)}</b>`]))}
<div data-fig="again"></div>
<p>After a week with 5.4 times the normal sales comes one with 1.9 times. After a terrible week comes a much better one. The regression line has a slope of only ${fmt(NEXT.b[1], 2)}. Nobody did anything. A record week is partly a good product and partly luck, and luck does not come twice.</p>
<p>Now imagine a manager who does not know this. He praises the team after a record week, and the next week is worse. He shouts after a bad week, and the next one is better. He learns from his "data" that shouting works and praise is dangerous. The same happens with consultants, who are called in the worst month, and with a new forecast method that is tried on the products with the largest errors.</p>
<p><b>Whoever chooses extreme cases will see an improvement without doing anything.</b> The protection is a second group: leave half of the bad cases alone, by chance, and compare (T11).</p>
<div data-ask="19"></div>
<div data-run="5"></div>` },
  { id: 'report', lens: 'sc', title: 'What do you tell the manager?', html: R`
<p>Back to the first question: what do we sell at 2.50? You now have three answers.</p>
${tab(['Model', 'With advertisement', 'Without'], [['Line, price only', fmt(LIN.b[0] + LIN.b[1] * 2.5), 'the same'], ['Logs, price only', fmt(Math.exp(LOG.b[0] + LOG.b[1] * Math.log(2.5))), 'the same'], ['Logs, price and advertisement', fmt(Math.exp(WITH.b[0] + WITH.b[1] * Math.log(2.5) + WITH.b[2])), fmt(Math.exp(WITH.b[0] + WITH.b[1] * Math.log(2.5)))]])}
<p>The difference between the two columns of the last row is the real content of this lesson. "It depends on whether it is in the newspaper" is a better answer than any single number.</p>
<p>A good report about a regression has five parts. It says what was asked. It says which data were used, how many rows they have, and what is not in them. It gives the effect, in words that a person can imagine, with its interval. It says what the model does not explain. And it says what one should <b>do</b> to know more. The number $R^2$ is not among the five.</p>
<p>There is one more limit: never predict far outside of your data. Our prices go from 1.99 to 2.99, so nobody knows what happens at 1.00. The formula will give you a number without hesitation, because it always does.</p>
<div data-ask="20"></div>
<div data-essay="0"></div>
<div data-essay="1"></div>
<div data-essay="2"></div>` },
  { id: 'drill7', lens: 'math', title: 'Practice: reading results', html: R`<div data-drills="28-31"></div>` }],
  mine: [[R`Explain it`, R`Explain to a marketing manager why the same data first say "5.4%" and then "1.6%", although both calculations are correct. Use the newspaper and no formula.`], [R`Use it`, R`Take a claim about yourself of the form "when I do X, Y gets better". Name a third thing that moves together with X and also influences Y. In which direction does it push your belief?`], [R`Doubt it`, R`A report shows a coefficient with a very small error and a high R². Which three questions can neither of these two numbers answer?`]],
  asks: [
    { q: 'The line predicts 20,000 cartons, and 23,500 were sold. What is the residual?', num: 3500, tol: .5, hint: 'True minus predicted.', why: 'Positive: more was sold than the line says.' },
    { q: 'One week has a typing error: 280,000 cartons and not 28,000. Which line suffers more?', opts: [['The line by squares', 'The error counts with its square. It pulls the line with all its force.'], ['The line by absolute values', 'It behaves like the median. One wild point can do little.'], ['Both the same', 'This would be true only without wild points.']] },
    { q: 'Three points: $(1, 2), (2, 4), (3, 3)$. What is the slope of the best line?', num: .5, tol: .001, hint: 'Means 2 and 3. Top: $(-1)(-1) + 0 + (1)(0)$. Bottom: 2.', why: '$1/2 = 0.5$, and $a = 3 - 0.5 \\cdot 2 = 2$.' },
    { q: 'What stands at a right angle on the plane of the columns?', opts: [['The vector of the residuals', 'It is the shortest way from the data to the plane.'], ['The vector of the sales', 'Then the prediction would be 0.'], ['The vector of the coefficients', 'It is not even in the same space.']] },
    { q: 'You put the weight in kilograms and in tons into $X$. What happens?', opts: [['The predictions are fine, but the two coefficients are not unique', 'One column is a multiple of the other. The rank is too low.'], ['The model becomes more exact', 'The second column brings nothing new.'], ['The predictions become wrong', 'The shadow is still the same.']] },
    { q: 'You forgot the column of ones. What does your line do?', opts: [['It is forced to go through zero', 'At $x = 0$ it predicts 0, whether this makes sense or not.'], ['It is horizontal', 'This would be the model with only the ones.'], ['Nothing changes', 'Only if $a$ is 0 by chance.']] },
    { q: 'What has made the price effect fall from −5.4 to −1.6?', opts: [['The model now knows that the cheap weeks were also in the newspaper', 'Before, the price got the credit for both.'], ['A mistake in the first calculation', 'Both calculations are correct.'], ['New data', 'The same 16 weeks.']] },
    { q: 'Model: $\\hat q = 500 - 20\\,\\text{price} + 80\\,\\text{ad}$. The price rises by 3, and there is no advertisement any more. By how much does the prediction change?', num: -140, tol: .01, hint: 'Both effects together.', why: '$-60 - 80 = -140$.' },
    { q: 'The true price effect is −2. You forgot the season with an effect of +3, and its slope on the price is 0.5. Which slope does your short model find?', num: -.5, tol: .001, hint: '$\\beta + \\gamma\\delta$', why: '$-2 + 3 \\cdot 0.5 = -0.5$. The price looks almost harmless.' },
    { q: 'In $\\ln q = 9 - 2\\ln p$, the price rises by 5%. What happens to the sales, approximately?', opts: [['They fall by about 10%', '−2 is the elasticity: 2 times 5%.'], ['They fall by 2 pieces', 'This would be a model without logs.'], ['They fall by 2%', 'This is for 1% more.']] },
    { q: 'The model predicts $\\ln q = 6.9$, and $e^{6.9} \\approx 1{,}000$. What is 1,000?', opts: [['A typical week, close to the median', 'Half of the weeks lie above it. The average is higher.'], ['The average', 'The average is higher, because large values pull it up.'], ['The largest value', 'It is somewhere in the middle.']] },
    { q: 'Why did the elasticity in the data of all brands look so small at first?', opts: [['Expensive brands also sell well, for other reasons than their price', 'Between the brands, the price is not the cause.'], ['Because 176 rows are too few', 'It is the comparison that was wrong.'], ['Because the logs were missing', 'They were there.']] },
    { q: 'The residuals make a smile: positive, negative, positive. What do you do?', opts: [['Add a curve, for example the square of the column', 'The line cuts through a bent connection.'], ['Take more data', 'You would only see the smile more clearly.'], ['Delete the points at the ends', 'They are right. The line is wrong.']] },
    { q: 'Where does a point pull the line most?', opts: [['Far out, away from the mean of $x$', 'As on a seesaw.'], ['In the middle', 'There it can only lift the whole line a little.'], ['Everywhere the same', 'The force depends on the distance from the center.']] },
    { q: 'Two companies have grown for 20 years. The regression of one on the other has $R^2 = 0.97$. What have you learned?', opts: [['That both have a trend', 'Compare the yearly changes. Probably nothing is left.'], ['That one drives the other', 'Any two growing series look like this.'], ['That your model is excellent', 'It would be just as excellent with the number of storks.']] },
    { q: 'The noise is $\\sigma = 12$ and $S_{xx} = 36$. What is the standard error of the slope?', num: 2, tol: .001, hint: '$\\sigma/\\sqrt{S_{xx}}$', why: '$12/6 = 2$. With prices spread out twice as wide it would be 1.' },
    { q: 'You add a column with the numbers of last week\'s lottery. What happens to $R^2$?', opts: [['It rises a little, or stays', 'A larger plane is never farther away.'], ['It falls', 'It can never fall in the data that were used.'], ['It becomes 0', 'The other columns are still there.']] },
    { q: 'Two columns have a correlation of 0.95. By which factor does the variance of their slopes grow? One decimal.', num: 10.3, tol: .06, hint: '$\\frac{1}{1 - 0.95^2}$', why: '$1/0.0975 = 10.3$. The standard error grows by the root, 3.2.' },
    { q: 'Shops with more cameras have more theft. The regression is clear. What is the best next question?', opts: [['Do we put cameras where people steal?', 'Then the theft causes the cameras.'], ['How do we remove the cameras quickly?', 'This would be a decision based on the wrong direction.'], ['Is $R^2$ above 0.8?', 'This says nothing about the cause.']] },
    { q: 'You give extra training to the 20 slowest pickers. Next month they are faster. Did the training help?', opts: [['We do not know without a second group that got no training', 'The slowest month is partly bad luck, and that passes by itself.'], ['Yes', 'They would probably have become faster in any case.'], ['No', 'Perhaps it did. We cannot see it.']] },
    { q: 'What belongs into a report about a regression?', opts: [['The effect with its interval, and what is not in the data', 'This is what a decision needs.'], ['$R^2$ with four decimals', 'It does not help anybody to decide.'], ['The formula of the normal equations', 'Offer it to those who ask.']] }],
  essays: [
    { q: 'The marketing manager has a slide: "Our juice has an elasticity of −5.4. A price cut of 10% brings 77% more cartons." Write to him in 80 to 140 words, friendly and clear: what is wrong, and what you suggest.', min: 40, answer: R`<p>The number on your slide is calculated correctly, but it mixes two things. In our cheap weeks the juice was also in the newspaper. So the −5.4 is the effect of a low price <b>and</b> an advertisement together.</p><p>If I separate the two, using all eleven brands, the price alone has an effect of about −4.3, and the advertisement multiplies the sales by 1.8. For Minute Maid alone, 16 weeks are too few to say it exactly.</p><p>Before we cut the price, I suggest a test: for three weeks, half of our stores get the lower price without a newspaper. After that we will know what the price does. Can I show you a plan on Wednesday?</p>`, points: ['You said that the calculation itself was right.', 'You explained that price and advertisement came together.', 'You gave a better number and its limits.', 'You suggested a test and not only a criticism.'] },
    { q: 'Your forecast team tried a new method on the 30 products with the worst forecasts. "The error fell by 40%!" Write 70 to 120 words to the head of the team: why you are careful, and how to test it fairly.', min: 35, answer: R`<p>Congratulations on the work. Before we celebrate, I would like to rule out one thing. You chose the 30 products with the largest errors. A part of such an error is always bad luck, and luck does not repeat. So their errors would have fallen in the next month even with the old method.</p><p>We can find out easily. Take the 60 worst products, choose 30 of them by chance for the new method, and leave the other 30 with the old one. After two months we compare the two groups.</p><p>If the new method is really better, we will see it, and then I will help you to roll it out.</p>`, points: ['You named the effect in simple words: a part of an extreme value is luck.', 'You did not say that the method is bad.', 'You described a fair test with a second group chosen by chance.', 'You offered help for the case that it works.'] },
    { q: 'Write the report for the manager: "What do we sell at 2.50?" 90 to 150 words. Give two numbers, say what decides between them, name what is not in the data, and one next step.', min: 45, answer: R`<p>You asked how many cartons of Minute Maid we would sell at 2.50. It depends on the newspaper. Without an advertisement I expect about 6,200 cartons a week in the 58 stores, with an advertisement about 24,000.</p><p>The numbers come from 16 weeks with prices between 1.99 and 2.99. We never tried 2.50, and the low prices nearly always came together with an advertisement. So the first number is quite uncertain: it could easily be half or twice as much. The prices of the other juices are not in the calculation.</p><p>My suggestion: we try 2.50 without an advertisement in 20 stores for two weeks. Then you will have a real answer, and the test costs us very little.</p>`, points: ['You gave two numbers and said what makes the difference.', 'You named the range of prices in the data.', 'You said how uncertain it is, in words.', 'You ended with one concrete step.'] }],
  runs: [
    { task: 'The line by hand. Complete the slope (covariance divided by variance) and the intercept. Then compare with NumPy, and look at the residuals.', start: RD + R`p = mm["price"].to_numpy()
q = mm["cartons"].to_numpy(float)

b = 
a = 
print(f"by hand: {a:,.0f} {b:+,.0f} p")
print("NumPy:  ", np.polyfit(p, q, 1).round())

e = q - (a + b * p)
print("sum of the residuals:        ", round(e.sum(), 6))
print("dot product with the prices: ", round((e * p).sum(), 6))
for week, price, sold, rest in zip(mm["week"], p, q, e):
    print(f"week {week}: {price:.2f}  sold {sold:7,.0f}  residual {rest:+8,.0f}")`, check: R`
assert abs(b + 31264.6) < 1, "b = ((p - p.mean()) * (q - q.mean())).sum() / ((p - p.mean())**2).sum()"
assert abs(a - 98220.7) < 1, "a = q.mean() - b * p.mean()"`, hint: '<code>((p - p.mean()) * (q - q.mean())).sum() / ((p - p.mean())**2).sum()</code>', answer: RD + R`p = mm["price"].to_numpy()
q = mm["cartons"].to_numpy(float)

b = ((p - p.mean()) * (q - q.mean())).sum() / ((p - p.mean())**2).sum()
a = q.mean() - b * p.mean()
print(f"by hand: {a:,.0f} {b:+,.0f} p")
print("NumPy:  ", np.polyfit(p, q, 1).round())

e = q - (a + b * p)
print("sum of the residuals:        ", round(e.sum(), 6))
print("dot product with the prices: ", round((e * p).sum(), 6))
for week, price, sold, rest in zip(mm["week"], p, q, e):
    print(f"week {week}: {price:.2f}  sold {sold:7,.0f}  residual {rest:+8,.0f}")`, done: 'Both zeros are the two right angles. Whenever you fit a line, you can test it with them.' },
    { task: 'Your own regression function for any number of columns. It should return the coefficients, their standard errors and R². The variance of the coefficients is s² times the inverse of X-transposed-X. Complete the coefficients and s².', start: RD + R`
def regression(X, y):
    n, k = X.shape
    beta =                                               # the shadow, without the inverse
    e = y - X @ beta
    s2 =                                                 # n rows, k coefficients
    se = np.sqrt(np.diag(s2 * np.linalg.inv(X.T @ X)))
    r2 = 1 - e @ e / ((y - y.mean()) ** 2).sum()
    return beta, se, r2

def show(names, X, y):
    beta, se, r2 = regression(X, y)
    for name, b, s in zip(names, beta, se):
        print(f"   {name:10} {b:7.3f}   +- {s:.3f}")
    print(f"   R2 = {r2:.3f}")

one = np.ones(16)
lp, lq = np.log(mm["price"].to_numpy()), np.log(mm["cartons"].to_numpy())
ad = mm["ad"].to_numpy(float)
print("price only")
show(["one", "ln price"], np.column_stack([one, lp]), lq)
print("price and advertisement")
show(["one", "ln price", "ad"], np.column_stack([one, lp, ad]), lq)`, check: R`
beta, se, r2 = regression(np.column_stack([one, lp, ad]), lq)
assert np.allclose(beta, [10.166, -1.569, 1.357], atol=0.002), "np.linalg.lstsq(X, y, rcond=None)[0]"
assert np.allclose(se, [1.317, 1.211, 0.387], atol=0.002), "s2 = e @ e / (n - k)"`, hint: '<code>np.linalg.lstsq(X, y, rcond=None)[0]</code> and <code>e @ e / (n - k)</code>', answer: RD + R`
def regression(X, y):
    n, k = X.shape
    beta = np.linalg.lstsq(X, y, rcond=None)[0]          # the shadow, without the inverse
    e = y - X @ beta
    s2 = e @ e / (n - k)                                 # n rows, k coefficients
    se = np.sqrt(np.diag(s2 * np.linalg.inv(X.T @ X)))
    r2 = 1 - e @ e / ((y - y.mean()) ** 2).sum()
    return beta, se, r2

def show(names, X, y):
    beta, se, r2 = regression(X, y)
    for name, b, s in zip(names, beta, se):
        print(f"   {name:10} {b:7.3f}   +- {s:.3f}")
    print(f"   R2 = {r2:.3f}")

one = np.ones(16)
lp, lq = np.log(mm["price"].to_numpy()), np.log(mm["cartons"].to_numpy())
ad = mm["ad"].to_numpy(float)
print("price only")
show(["one", "ln price"], np.column_stack([one, lp]), lq)
print("price and advertisement")
show(["one", "ln price", "ad"], np.column_stack([one, lp, ad]), lq)`, done: 'Ten lines, and you have the table that every statistics program prints. Look at the ± of the price in both models.' },
    { task: 'Test the two sentences of Part 3 with numbers. First the formula for the forgotten variable. Then the method of the leftovers: remove the advertisement from both, and draw a line through what is left.', start: RD + R`
def fit(y, *columns):
    X = np.column_stack([np.ones(len(y)), *columns])
    beta = np.linalg.lstsq(X, y, rcond=None)[0]
    return beta, y - X @ beta                            # coefficients and residuals

lp, lq = np.log(mm["price"].to_numpy()), np.log(mm["cartons"].to_numpy())
ad = mm["ad"].to_numpy(float)

short = fit(lq, lp)[0][1]
_, beta, gamma = fit(lq, lp, ad)[0]
delta = fit(ad, lp)[0][1]                                # how "ad" moves with the price
print("short slope:             ", round(short, 4))
print("beta + gamma * delta:    ", round(                    , 4))

rest_of_sales = fit(lq, ad)[1]
rest_of_price = 
print("slope of the leftovers:  ", round(fit(rest_of_sales, rest_of_price)[0][1], 4))
print("slope in the large model:", round(beta, 4))
print("what is left of the price:", rest_of_price.round(3))`, check: R`
assert np.allclose(rest_of_price, fit(lp, ad)[1]), "The residuals of the price after the advertisement: fit(lp, ad)[1]"
assert abs(short - (beta + gamma * delta)) < 1e-9`, hint: '<code>beta + gamma * delta</code> and <code>fit(lp, ad)[1]</code>', answer: RD + R`
def fit(y, *columns):
    X = np.column_stack([np.ones(len(y)), *columns])
    beta = np.linalg.lstsq(X, y, rcond=None)[0]
    return beta, y - X @ beta                            # coefficients and residuals

lp, lq = np.log(mm["price"].to_numpy()), np.log(mm["cartons"].to_numpy())
ad = mm["ad"].to_numpy(float)

short = fit(lq, lp)[0][1]
_, beta, gamma = fit(lq, lp, ad)[0]
delta = fit(ad, lp)[0][1]                                # how "ad" moves with the price
print("short slope:             ", round(short, 4))
print("beta + gamma * delta:    ", round(beta + gamma * delta, 4))

rest_of_sales = fit(lq, ad)[1]
rest_of_price = fit(lp, ad)[1]
print("slope of the leftovers:  ", round(fit(rest_of_sales, rest_of_price)[0][1], 4))
print("slope in the large model:", round(beta, 4))
print("what is left of the price:", rest_of_price.round(3))`, done: 'Look at the last line. Ten of sixteen numbers are the same. Only a handful of weeks can tell the price and the advertisement apart.' },
    { task: 'All eleven brands. Make the dummy columns with pandas, and compare three models. Which column is missing in the second one?', start: 'import numpy as np\nimport pandas as pd\njuice = pd.read_csv("juice.csv")\n' + R`
y = np.log(juice["cartons"].to_numpy())
lp = np.log(juice["price"].to_numpy())
ad = juice["ad"].to_numpy(float)
one = np.ones(len(juice))
brands =                                         .to_numpy(float)      # one column for each brand

def slope(X, column):
    beta = np.linalg.lstsq(X, y, rcond=None)[0]
    e = y - X @ beta
    V = e @ e / (len(y) - X.shape[1]) * np.linalg.inv(X.T @ X)
    return beta[column], V[column, column] ** 0.5

print("rows, brands:", brands.shape)
print("one line for all:     %.2f +- %.2f" % slope(np.column_stack([one, lp]), 1))
print("level for each brand: %.2f +- %.2f" % slope(np.column_stack([brands, lp]), 11))
X = np.column_stack([brands, lp, ad])
print("and advertisement:    %.2f +- %.2f" % slope(X, 11))
print("effect of the ad:     times %.2f" % np.exp(slope(X, 12)[0]))
print("rank with a column of ones:", np.linalg.matrix_rank(np.column_stack([one, brands])), "of 12 columns")`, check: R`
assert brands.shape == (176, 11), 'pd.get_dummies(juice["brand"])'
assert abs(slope(np.column_stack([brands, lp, ad]), 11)[0] + 4.305) < 0.01`, hint: '<code>pd.get_dummies(juice["brand"])</code>', answer: 'import numpy as np\nimport pandas as pd\njuice = pd.read_csv("juice.csv")\n' + R`
y = np.log(juice["cartons"].to_numpy())
lp = np.log(juice["price"].to_numpy())
ad = juice["ad"].to_numpy(float)
one = np.ones(len(juice))
brands = pd.get_dummies(juice["brand"]).to_numpy(float)                # one column for each brand

def slope(X, column):
    beta = np.linalg.lstsq(X, y, rcond=None)[0]
    e = y - X @ beta
    V = e @ e / (len(y) - X.shape[1]) * np.linalg.inv(X.T @ X)
    return beta[column], V[column, column] ** 0.5

print("rows, brands:", brands.shape)
print("one line for all:     %.2f +- %.2f" % slope(np.column_stack([one, lp]), 1))
print("level for each brand: %.2f +- %.2f" % slope(np.column_stack([brands, lp]), 11))
X = np.column_stack([brands, lp, ad])
print("and advertisement:    %.2f +- %.2f" % slope(X, 11))
print("effect of the ad:     times %.2f" % np.exp(slope(X, 12)[0]))
print("rank with a column of ones:", np.linalg.matrix_rank(np.column_stack([one, brands])), "of 12 columns")`, done: 'Three models, three elasticities: −1.5, −5.5, −4.3. The data did not change. The question that was asked did.' },
    { task: 'Two experiments. First add columns of random numbers and watch R². Then let two columns become twins and watch the standard error. Complete the second column: it should have the correlation r with the first one.', start: NP + R`
rng = np.random.default_rng(0)

def fit(X, y):
    beta = np.linalg.lstsq(X, y, rcond=None)[0]
    e = y - X @ beta
    return beta, 1 - e @ e / ((y - y.mean()) ** 2).sum()

n = 16
x = rng.normal(size=n)
y = 2 * x + rng.normal(size=n)
noise = rng.normal(size=(n, 14))
for k in [0, 2, 5, 10, 14]:
    X = np.column_stack([np.ones(n), x, noise[:, :k]])
    print(f"{k:2} random columns: R2 = {fit(X, y)[1]:.3f}")

print("correlation   spread of the first slope")
def spread(r, times=2000, n=50):
    slopes = []
    for _ in range(times):
        x1 = rng.normal(size=n)
        x2 = r * x1 +                     * rng.normal(size=n)      # variance 1, correlation r
        y = 1 * x1 + 1 * x2 + rng.normal(size=n)
        slopes.append(fit(np.column_stack([np.ones(n), x1, x2]), y)[0][1])
    return np.std(slopes)

base = spread(0)
for r in [0, 0.5, 0.9, 0.95, 0.99]:
    print(f"   {r:4}      {spread(r):.3f}     formula {base / np.sqrt(1 - r**2):.3f}")`, check: R`
assert abs(spread(0.9, 1000) / base - 2.29) < 0.25, "x2 = r * x1 + sqrt(1 - r**2) * noise. Then its variance is r² + (1 - r²) = 1."`, hint: '<code>np.sqrt(1 - r**2)</code>', answer: NP + R`
rng = np.random.default_rng(0)

def fit(X, y):
    beta = np.linalg.lstsq(X, y, rcond=None)[0]
    e = y - X @ beta
    return beta, 1 - e @ e / ((y - y.mean()) ** 2).sum()

n = 16
x = rng.normal(size=n)
y = 2 * x + rng.normal(size=n)
noise = rng.normal(size=(n, 14))
for k in [0, 2, 5, 10, 14]:
    X = np.column_stack([np.ones(n), x, noise[:, :k]])
    print(f"{k:2} random columns: R2 = {fit(X, y)[1]:.3f}")

print("correlation   spread of the first slope")
def spread(r, times=2000, n=50):
    slopes = []
    for _ in range(times):
        x1 = rng.normal(size=n)
        x2 = r * x1 + np.sqrt(1 - r**2)   * rng.normal(size=n)      # variance 1, correlation r
        y = 1 * x1 + 1 * x2 + rng.normal(size=n)
        slopes.append(fit(np.column_stack([np.ones(n), x1, x2]), y)[0][1])
    return np.std(slopes)

base = spread(0)
for r in [0, 0.5, 0.9, 0.95, 0.99]:
    print(f"   {r:4}      {spread(r):.3f}     formula {base / np.sqrt(1 - r**2):.3f}")`, done: 'With 14 random columns the model is "perfect". And at a correlation of 0.99, each slope is seven times as uncertain, although nothing else has changed.' },
    { task: 'After the best week comes a worse one. For each of 200 products, divide the sales by the average of the product. Complete the pairs "this week" and "next week". Then play the manager who scolds after bad weeks.', start: 'import numpy as np\nimport pandas as pd\n' + R`
weekly = pd.read_csv("weekly.csv")
W = weekly.pivot_table(index="code", columns="week", values="units", aggfunc="sum", fill_value=0).to_numpy(float)
W = W[W.mean(axis=1) >= 20]
ratio = W / W.mean(axis=1, keepdims=True)
now  = ratio[:, :-1].ravel()
then =              .ravel()

print("this week        weeks   average now   average next week")
for low, high in [(0, 0.25), (0.25, 0.75), (0.75, 1.25), (1.25, 2), (2, 3), (3, 99)]:
    k = (now >= low) & (now < high)
    print(f"{low:5} to {high:5} {k.sum():8} {now[k].mean():11.2f} {then[k].mean():14.2f}")
print("slope:", np.polyfit(now, then, 1)[0].round(3))

bad, good = now < 0.5, now > 2
print("after scolding (bad week), better next week:", f"{(then[bad] > now[bad]).mean():.0%}")
print("after praise (great week), worse next week: ", f"{(then[good] < now[good]).mean():.0%}")`, check: R`
assert then.shape == now.shape and abs(np.polyfit(now, then, 1)[0] - 0.167) < 0.005, "The next week is one column to the right: ratio[:, 1:]"`, hint: '<code>ratio[:, 1:]</code>', answer: 'import numpy as np\nimport pandas as pd\n' + R`
weekly = pd.read_csv("weekly.csv")
W = weekly.pivot_table(index="code", columns="week", values="units", aggfunc="sum", fill_value=0).to_numpy(float)
W = W[W.mean(axis=1) >= 20]
ratio = W / W.mean(axis=1, keepdims=True)
now  = ratio[:, :-1].ravel()
then = ratio[:, 1:].ravel()

print("this week        weeks   average now   average next week")
for low, high in [(0, 0.25), (0.25, 0.75), (0.75, 1.25), (1.25, 2), (2, 3), (3, 99)]:
    k = (now >= low) & (now < high)
    print(f"{low:5} to {high:5} {k.sum():8} {now[k].mean():11.2f} {then[k].mean():14.2f}")
print("slope:", np.polyfit(now, then, 1)[0].round(3))

bad, good = now < 0.5, now > 2
print("after scolding (bad week), better next week:", f"{(then[bad] > now[bad]).mean():.0%}")
print("after praise (great week), worse next week: ", f"{(then[good] < now[good]).mean():.0%}")`, done: 'The manager is now sure that shouting works. The products have not heard a word of it.' }],
  drills: [
    /* Part 1: 0-4 */
    { s: 'A residual', make: r => { const a = r.int(20, 200), b = r.int(-9, 9) || 3, x = r.int(1, 12), y = a + b * x + r.int(-20, 20); return { q: `Model: $\\hat y = ${a} ${sg(b)}x$. For $x = ${x}$, the true value is ${y}. What is the residual?`, num: y - a - b * x, tol: .01, hint: 'True minus predicted.', steps: [`Predicted: $${a} ${sg(b * x)} = ${a + b * x}$`, `$${y} - ${a + b * x} = ${plain(y - a - b * x)}$`] }; } },
    { s: 'The slope by hand', make: r => { const x = [1, 2, 3, 4], y = x.map(() => r.int(1, 12)), m = mean(y), t = sum(x.map((v, i) => (v - 2.5) * (y[i] - m))); return { q: `Four points: ${x.map((v, i) => `(${v}, ${y[i]})`).join(', ')}. What is the slope of the least-squares line? Two decimals.`, num: t / 5, tol: .006, hint: 'Mean of $x$: 2.5. Bottom: 5.', steps: [`Top: $${x.map((v, i) => `(${plain(v - 2.5, 1)})(${plain(y[i] - m, 2)})`).join(' + ')} = ${plain(t, 2)}$`, `$${plain(t, 2)}/5 = ${plain(t / 5, 2)}$`] }; } },
    { s: 'The intercept', make: r => { const xm = r.int(2, 30), ym = r.int(20, 300), b = r.int(-40, 40) / 10 || 1; return { q: `The mean of $x$ is ${xm}, the mean of $y$ is ${ym}, and the slope is ${plain(b, 1)}. What is the intercept $a$? One decimal.`, num: ym - b * xm, tol: .06, hint: 'The line goes through the means.', steps: [`$${ym} - (${plain(b, 1)}) \\cdot ${xm} = ${plain(ym - b * xm, 1)}$`] }; } },
    { s: 'From covariance to slope', make: r => { const sx = r.int(1, 12), sy = r.int(2, 40), c = r.int(-9, 9) / 10 || .5; return { q: `The standard deviation of $x$ is ${sx}, that of $y$ is ${sy}, and the correlation is ${plain(c, 1)}. What is the slope of $y$ on $x$? Two decimals.`, num: c * sy / sx, tol: .006, hint: 'Covariance divided by variance: $r \\cdot \\frac{s_y}{s_x}$.', steps: [`$${plain(c, 1)} \\cdot \\frac{${sy}}{${sx}} = ${plain(c * sy / sx, 2)}$`] }; } },
    { s: 'Compare two lines', make: r => { const x = [1, 2, 3], y = [r.int(1, 9), r.int(1, 9), r.int(1, 9)], a = r.int(0, 5), b = r.int(-1, 3), s = sum(x.map((v, i) => (y[i] - a - b * v) ** 2)); return { q: `Points: ${x.map((v, i) => `(${v}, ${y[i]})`).join(', ')}. What is the sum of the squared residuals for the line $\\hat y = ${a} ${sg(b)}x$?`, num: s, tol: .01, hint: 'Three residuals, square each one, add.', steps: [`Residuals: ${x.map((v, i) => y[i] - a - b * v).join(', ')}`, `Squares together: ${s}`] }; } },
    /* Part 2: 5-9 */
    { s: 'A shadow on one arrow', make: r => { let x, y, d; do { x = [r.int(-3, 4), r.int(-3, 4), r.int(1, 4)]; y = [r.int(-9, 9), r.int(-9, 9), r.int(-9, 9)]; d = sum(x.map(v => v * v)); } while (d < 3); const t = sum(x.map((v, i) => v * y[i])); return { q: `$y = (${y.join(', ')})$, one column $x = (${x.join(', ')})$, no intercept. What is the coefficient $b$ of the shadow $bx$? Two decimals.`, num: t / d, tol: .006, hint: '$b = \\frac{x \\cdot y}{x \\cdot x}$', steps: [`$x \\cdot y = ${t}$, $x \\cdot x = ${d}$`, `$${t}/${d} = ${plain(t / d, 2)}$`] }; } },
    { s: 'Is it a right angle?', make: r => { const x = [r.int(1, 5), r.int(1, 5), r.int(1, 5)], e = [r.int(-5, 5), r.int(-5, 5), r.int(-5, 5)]; return { q: `A column is $(${x.join(', ')})$, the residuals are $(${e.join(', ')})$. What is the dot product? (0 would mean: this is the best fit for this column.)`, num: sum(x.map((v, i) => v * e[i])), tol: .01, hint: 'Multiply pairwise and add.', steps: [`$${x.map((v, i) => `${v} \\cdot (${e[i]})`).join(' + ')} = ${sum(x.map((v, i) => v * e[i]))}$`] }; } },
    { s: 'An entry of the normal equations', make: r => { const x = Array.from({ length: 4 }, () => r.int(1, 9)), y = Array.from({ length: 4 }, () => r.int(1, 9)), k = r.int(0, 2); return { q: `$X$ has a column of ones and the column $x = (${x.join(', ')})$. $y = (${y.join(', ')})$. ${['What is the entry of $X^TX$ in the second row and second column?', 'What is the second entry of $X^Ty$?', 'What is the entry of $X^TX$ in the first row and second column?'][k]}`, num: [sum(x.map(v => v * v)), sum(x.map((v, i) => v * y[i])), sum(x)][k], tol: .01, hint: ['The dot product of $x$ with itself.', 'The dot product of $x$ and $y$.', 'The dot product of the ones with $x$.'][k], steps: [[`$${x.map(v => v + '^2').join(' + ')} = ${sum(x.map(v => v * v))}$`, `$${x.map((v, i) => `${v} \\cdot ${y[i]}`).join(' + ')} = ${sum(x.map((v, i) => v * y[i]))}$`, `$${x.join(' + ')} = ${sum(x)}$`][k]] }; } },
    { s: 'Solve the normal equations', make: r => { const n = r.int(4, 9), b = r.int(-4, 5) || 2, a = r.int(1, 30), sx = r.int(2, 6) * n, sxx = sx * sx / n + r.int(2, 9) * n, k = r.int(0, 1); return { q: `$\\begin{pmatrix} ${n} & ${sx} \\\\ ${sx} & ${plain(sxx)} \\end{pmatrix}\\begin{pmatrix} a \\\\ b \\end{pmatrix} = \\begin{pmatrix} ${n * a + sx * b} \\\\ ${plain(sx * a + sxx * b)} \\end{pmatrix}$. What is $${k ? 'b' : 'a'}$?`, num: k ? b : a, tol: .01, hint: 'Elimination (T13).', steps: [`$a = ${a}$, $b = ${b}$`, `Test: $${n} \\cdot ${a} + ${sx} \\cdot (${b}) = ${n * a + sx * b}$`] }; } },
    { s: 'Pythagoras for data', make: r => { const e = r.int(5, 90) * 10, x = r.int(5, 90) * 10, k = r.int(0, 1); return { q: k ? `The total variation $\\sum(y - \\bar y)^2$ is ${e + x}, and $\\sum e^2$ is ${e}. How large is the explained part?` : `The explained part is ${x}, and $\\sum e^2$ is ${e}. How large is the total variation $\\sum(y - \\bar y)^2$?`, num: k ? x : e + x, tol: .01, hint: 'Total = explained + left over.', steps: [k ? `$${e + x} - ${e} = ${x}$` : `$${x} + ${e} = ${e + x}$`] }; } },
    /* Part 3: 10-14 */
    { s: 'Predict with several columns', make: r => { const a = r.int(50, 500), b = -r.int(1, 20), c = r.int(10, 90), p = r.int(2, 15), k = r.int(0, 1), t = r.int(20, 38), d = r.int(1, 6); return { q: `$\\hat q = ${a} ${sg(b)}\\,\\text{price} + ${c}\\,\\text{ad} + ${d}\\,\\text{temperature}$. Price ${p}, ${k ? 'with' : 'without'} an advertisement, ${t} degrees. What is the prediction?`, num: a + b * p + c * k + d * t, tol: .01, hint: 'ad is 1 or 0.', steps: [`$${a} ${sg(b * p)} + ${c * k} + ${d * t} = ${a + b * p + c * k + d * t}$`] }; } },
    { s: 'All else equal', make: r => { const b = -r.int(2, 30), c = r.int(20, 200), d = r.int(1, 6); return { q: `$\\hat q = 900 ${sg(b)}\\,\\text{price} + ${c}\\,\\text{ad}$. The price falls by ${d}, and an advertisement starts. By how much does the prediction change?`, num: -b * d + c, tol: .01, hint: 'Add both effects.', steps: [`$${-b} \\cdot ${d} + ${c} = ${-b * d + c}$`] }; } },
    { s: 'The forgotten variable', make: r => { const b = r.int(-50, 50) / 10, g = r.int(-40, 40) / 10 || 2, d = r.int(-20, 20) / 10 || 1; return { q: `True effect of $x$: ${plain(b, 1)}. Forgotten: $z$ with the effect ${plain(g, 1)}. The slope of $z$ on $x$ is ${plain(d, 1)}. Which slope does the model without $z$ find? Two decimals.`, num: b + g * d, tol: .006, hint: '$\\beta + \\gamma\\delta$', steps: [`$${plain(b, 1)} + (${plain(g, 1)})(${plain(d, 1)}) = ${plain(b + g * d, 2)}$`] }; } },
    { s: 'In which direction is it wrong?', make: r => { const g = r.pick([-1, 1]), d = r.pick([-1, 0, 1]), v = g * d; return { q: `You forget a variable $z$. More $z$ means ${g > 0 ? 'more' : 'fewer'} sales. When $x$ is high, $z$ is ${d > 0 ? 'usually high, too' : d < 0 ? 'usually low' : 'as often high as low'}. Is the slope of $x$ in your model too high (1), too low (2), or right on average (3)?`, num: v > 0 ? 1 : v < 0 ? 2 : 3, tol: .01, hint: 'The sign of $\\gamma\\delta$.', steps: [`$\\gamma ${g > 0 ? '>' : '<'} 0$, $\\delta ${d > 0 ? '>' : d < 0 ? '<' : '='} 0$`, v ? `The product is ${v > 0 ? 'positive: too high (1)' : 'negative: too low (2)'}` : 'The product is 0: right on average (3)'] }; } },
    { s: 'Work backward to the true effect', make: r => { const b = r.int(-50, 20) / 10, g = r.int(5, 30) / 10, d = -r.int(5, 30) / 10, s = b + g * d; return { q: `Your short model finds the slope ${plain(s, 2)}. You know from a test that an advertisement has the effect ${plain(g, 1)}, and the slope of "ad" on $x$ is ${plain(d, 1)}. What is the true effect of $x$? Two decimals.`, num: b, tol: .006, hint: 'Solve $b_{short} = \\beta + \\gamma\\delta$ for $\\beta$.', steps: [`$${plain(s, 2)} - (${plain(g, 1)})(${plain(d, 1)}) = ${plain(b, 2)}$`] }; } },
    /* Part 4: 15-18 */
    { s: 'A change in percent', make: r => { const b = -r.int(5, 60) / 10, c = r.pick([-20, -15, -10, -5, 5, 10, 20]); return { q: `$\\ln q = 8 ${sg(b, 1)}\\,\\ln p$. The price changes by ${c > 0 ? '+' : ''}${plain(c)}%. By how many percent do the sales change, exactly? One decimal.`, num: ((1 + c / 100) ** b - 1) * 100, tol: .06, hint: 'The factor is $(1 + \\text{change})^{b}$.', steps: [`$${plain(1 + c / 100, 2)}^{${plain(b, 1)}} = ${plain((1 + c / 100) ** b, 4)}$`, `$${plain(((1 + c / 100) ** b - 1) * 100, 1)}\\%$`] }; } },
    { s: 'What does a dummy do in a log model?', make: r => { const c = r.int(-8, 16) / 10 || .3; return { q: `In a model for $\\ln q$, the column "weekend" has the coefficient ${plain(c, 1)}. By which factor are the sales multiplied at the weekend? Two decimals.`, num: Math.exp(c), tol: .006, hint: '$e^{\\text{coefficient}}$', steps: [`$e^{${plain(c, 1)}} = ${plain(Math.exp(c), 2)}$`] }; } },
    { s: 'Back from the logs', make: r => { const m = r.int(40, 90) / 10, d = r.int(102, 135) / 100; return { q: `The model predicts $\\ln q = ${plain(m, 1)}$. The average of $e^{\\text{residual}}$ is ${plain(d, 2)}. What is the predicted <b>average</b> of $q$? Round to a whole number.`, num: Math.exp(m) * d, tol: Math.max(.6, Math.exp(m) * d * .002), hint: '$e^{\\text{prediction}}$ times the average.', steps: [`$e^{${plain(m, 1)}} = ${plain(Math.exp(m), 1)}$`, `$${plain(Math.exp(m), 1)} \\cdot ${plain(d, 2)} = ${plain(Math.exp(m) * d)}$`] }; } },
    { s: 'How many columns?', make: r => { const b = r.int(3, 20), w = r.pick([4, 7, 12]), n = r.int(1, 4); return { q: `A model has a column of ones, dummies for ${b} brands and for ${w} ${{ 4: 'seasons', 7: 'days of the week', 12: 'months' }[w]}, and ${n} normal ${n > 1 ? 'columns' : 'column'}. From each group you leave out one dummy, so that the rank is full. How many coefficients does the model have?`, num: 1 + b - 1 + w - 1 + n, tol: .01, hint: 'Each group has one column less.', steps: [`$1 + ${b - 1} + ${w - 1} + ${n} = ${b + w - 1 + n}$`] }; } },
    /* Part 5: 19-22 */
    { s: 'Leverage', make: r => { const n = r.int(5, 40), s = r.int(20, 400), d = Math.min(r.int(0, 12), Math.floor(Math.sqrt(s * .9))); return { q: `${n} points, $\\sum(x - \\bar x)^2 = ${s}$. One point is ${d} away from the mean of $x$. What is its leverage? Three decimals.`, num: 1 / n + d * d / s, tol: .0006, hint: '$\\frac{1}{n} + \\frac{(x_i - \\bar x)^2}{S_{xx}}$', steps: [`$\\frac{1}{${n}} + \\frac{${d * d}}{${s}} = ${plain(1 / n + d * d / s, 3)}$`] }; } },
    { s: 'A new point moves the line', make: r => { const n = r.int(4, 12), h = r.int(1, 8) / 10, e = r.int(2, 40); return { q: `A point has the leverage ${plain(h, 1)}. You raise its $y$ by ${e}. By how much does the prediction <b>at this point</b> rise? One decimal.`, num: h * e, tol: .06, hint: 'This is what the leverage means: the share of the change that the line follows.', steps: [`$${plain(h, 1)} \\cdot ${e} = ${plain(h * e, 1)}$`] }; } },
    { s: 'Which picture is it?', make: r => { const L = [['+8, +2, −5, −7, −4, +1, +9', 1, 'high at both ends: a curve'], ['−1, +1, −3, +4, −9, +12, −15', 2, 'they grow from left to right: a trumpet'], ['+1, −2, 0, +2, +31, −1, −2', 3, 'one lonely point'], ['−6, +3, +5, +7, +5, +1, −8', 1, 'low at both ends: a curve'], ['+1, −1, +2, −4, +7, −11, +14', 2, 'they grow from left to right: a trumpet'], ['0, −3, +2, −1, +1, −29, +2', 3, 'one lonely point']], v = r.pick(L); return { q: `Residuals, sorted by the prediction: ${v[0]}. What do you see? Write 1 for a curve, 2 for a trumpet, 3 for a lonely point.`, num: v[1], tol: .01, hint: 'Look at the signs and at the sizes from left to right.', steps: [`The numbers: ${v[2]} (${v[1]})`] }; } },
    { s: 'Neighbors in time', make: r => { const e = Array.from({ length: 5 }, () => r.int(-5, 5)); if (!sum(e.map(v => v * v))) e[0] = 3; const t = sum(e.slice(1).map((v, i) => v * e[i])), b = sum(e.map(v => v * v)); return { q: `Residuals in the order of the weeks: ${e.join(', ')}. Divide the sum of the products of neighbors by the sum of the squares. What is this correlation with the week before? Two decimals.`, num: t / b, tol: .006, hint: 'Four products above, five squares below.', steps: [`Products: ${t}, squares: ${b}`, `$${t}/${b} = ${plain(t / b, 2)}$`] }; } },
    /* Part 6: 23-27 */
    { s: 'The noise', make: r => { const n = r.int(8, 60), k = r.int(2, 5), s = r.int(2, 30), v = s * s * (n - k); return { q: `${n} rows, ${k} coefficients, $\\sum e^2 = ${v}$. What is $s$, the estimate of the noise?`, num: s, tol: .01, hint: 'Divide by rows minus coefficients, then the root.', steps: [`$${v}/(${n} - ${k}) = ${s * s}$`, `$\\sqrt{${s * s}} = ${s}$`] }; } },
    { s: 'Standard error of a slope', make: r => { const s = r.int(2, 60), q = r.int(3, 30), x = q * q; return { q: `The noise is $s = ${s}$, and $\\sum(x - \\bar x)^2 = ${x}$. What is the standard error of the slope? Two decimals.`, num: s / q, tol: .006, hint: '$s/\\sqrt{S_{xx}}$', steps: [`$${s}/${q} = ${plain(s / q, 2)}$`] }; } },
    { s: 'The interval', make: r => { const b = r.int(-60, 60) / 10, s = r.int(2, 25) / 10, t = 2, k = r.int(0, 1); return { q: `A slope is ${plain(b, 1)} with a standard error of ${plain(s, 1)}. What is the ${k ? 'upper' : 'lower'} end of the 95% interval? (Take 2 standard errors.)`, num: b + (k ? 2 : -2) * s, tol: .01, hint: 'Slope plus or minus two standard errors.', steps: [`$${plain(b, 1)} ${k ? '+' : '-'} 2 \\cdot ${plain(s, 1)} = ${plain(b + (k ? 2 : -2) * s, 1)}$`] }; } },
    { s: 'R²', make: r => { const t = r.int(20, 900) * 10, e = Math.round(t * r.int(3, 95) / 100); return { q: `$\\sum(y - \\bar y)^2 = ${t}$ and $\\sum e^2 = ${e}$. What is $R^2$? Three decimals.`, num: 1 - e / t, tol: .0006, hint: 'One minus the share that is left over.', steps: [`$1 - ${e}/${t} = ${plain(1 - e / t, 3)}$`] }; } },
    { s: 'The price of twins', make: r => { const c = r.pick([.3, .5, .6, .7, .8, .9, .95, .98, .99]), s = r.int(1, 30) / 10; return { q: `Without a connection between two columns, the standard error would be ${plain(s, 1)}. Now their correlation is ${plain(c, 2)}. How large is it? Two decimals.`, num: s / Math.sqrt(1 - c * c), tol: .006, hint: 'Divide by $\\sqrt{1 - r^2}$.', steps: [`$\\sqrt{1 - ${plain(c, 2)}^2} = ${plain(Math.sqrt(1 - c * c), 4)}$`, `$${plain(s, 1)}/${plain(Math.sqrt(1 - c * c), 4)} = ${plain(s / Math.sqrt(1 - c * c), 2)}$`] }; } },
    /* Part 7: 28-31 */
    { s: 'What do you expect next week?', make: r => { const c = r.int(1, 8) / 10, m = r.int(5, 40) * 10, x = m + r.int(-9, 20) * 10; return { q: `A product sells ${m} a week on average. This week it was ${x}. The regression of next week on this week has the slope ${plain(c, 1)}. What do you expect next week?`, num: m + c * (x - m), tol: .06, hint: 'Only a part of the distance from the average remains.', steps: [`Distance: ${plain(x - m)}`, `$${m} + ${plain(c, 1)} \\cdot (${plain(x - m)}) = ${plain(m + c * (x - m), 1)}$`] }; } },
    { s: 'How much of the success is real?', make: r => { const b = r.int(30, 90), t = b - r.int(8, 25), c = b - r.int(2, 7), k = b; return { q: `The worst products had an error of ${b}. After the new method it is ${t}. A second group, chosen by chance from the same products, kept the old method and went to ${c}. How large is the real effect of the new method?`, num: c - t, tol: .01, hint: 'Compare the two groups at the end, not before and after.', steps: [`Without the method: ${b} → ${c}. With it: ${b} → ${t}`, `$${c} - ${t} = ${c - t}$`] }; } },
    { s: 'Inside or outside of the data?', make: r => { const a = r.int(2, 20) * 10, b = a + r.int(3, 20) * 10, i = r.int(5, 60), s = r.int(-9, 9) / 10 || .5, x = r.pick([a - 40, b + 50, Math.round((a + b) / 2)]), ins = x >= a && x <= b; return { q: `$\\hat y = ${i} ${sg(s, 1)}x$, found with data from $x = ${a}$ to ${b}. If $x = ${x}$ lies inside of the data, write the prediction. If not, write 0. One decimal.`, num: ins ? i + s * x : 0, tol: .06, hint: 'First look at the range.', steps: [ins ? `Inside: $${i} ${sg(s, 1)} \\cdot ${x} = ${plain(i + s * x, 1)}$` : `${x} is outside of ${a} to ${b}: 0`] }; } },
    { s: 'From the slope to money', make: r => { const b = r.int(20, 400), s = Math.round(b * r.int(5, 40) / 100), d = r.int(1, 5), m = r.int(2, 30); return { q: `One more minute of waiting costs ${b} customers a month, with a standard error of ${s}. You can save ${d} ${d > 1 ? 'minutes' : 'minute'}. A customer brings ${m} thousand VND. What is the careful estimate of the gain, in thousand VND? (Use the slope minus 2 standard errors.)`, num: Math.max(0, b - 2 * s) * d * m, tol: .5, hint: 'Take the lower end of the interval.', steps: [`Lower end: $${b} - 2 \\cdot ${s} = ${b - 2 * s}$`, `$${b - 2 * s} \\cdot ${d} \\cdot ${m} = ${plain((b - 2 * s) * d * m)}$`] }; } }],
  quiz: [
    { q: 'What does least squares make as small as possible?', opts: [['The sum of the squared differences between true and predicted values', 'Measured in the direction of $y$.'], ['The number of points that are not on the line', 'Usually this is all of them.'], ['The sum of the differences', 'It is 0 for every line through the means.']] },
    { q: 'Points $(0, 1), (1, 3), (2, 5)$. What is the slope?', num: 2, tol: .001, hint: 'They lie on a line.', why: '$y = 1 + 2x$ goes through all three. The residuals are 0.' },
    { q: 'Why is the prediction called a shadow?', opts: [['It is the point of the plane straight below the data', 'The residual stands at a right angle on the plane.'], ['Because it is not exact', 'It is not exact, but this is not the reason for the picture.'], ['Because it is always smaller', 'Single values can be larger than the true ones.']] },
    { q: 'What do the normal equations $X^TX\\beta = X^Ty$ say?', opts: [['The residuals are at a right angle to every column', 'One equation for each column.'], ['The errors have a normal distribution', 'The word "normal" has another meaning here.'], ['The columns are at a right angle to each other', 'They usually are not.']] },
    { q: 'A forgotten variable makes your slope wrong. When?', opts: [['If it influences $y$ and also moves together with your column', 'Both conditions are necessary: $\\gamma\\delta \\ne 0$.'], ['Always', 'Only if both conditions are true.'], ['If it has large numbers', 'The unit does not matter.']] },
    { q: 'True effect −3, effect of the forgotten variable 2, its slope on your column −1. Which slope do you find?', num: -5, tol: .001, hint: '$-3 + 2 \\cdot (-1)$', why: 'The effect looks stronger than it is, as with the juice.' },
    { q: 'What does a coefficient of −2 mean in $\\ln q = a - 2\\ln p$?', opts: [['1% more price, about 2% fewer sales', 'It is the elasticity.'], ['One dollar more, two pieces fewer', 'This is the model without logs.'], ['One dollar more, 2% fewer', 'This would need $p$ and not $\\ln p$.']] },
    { q: 'You compare many brands with one line and find almost no price effect. What was forgotten?', opts: [['The level of each brand', 'Compare each brand with itself, with a dummy for each one.'], ['The logs', 'They help, but they are not the reason.'], ['The advertisement', 'This is the second step. The brands are the larger mistake.']] },
    { q: 'How do you make the standard error of a slope smaller, if the noise stays the same?', opts: [['Spread the values of $x$, or take more rows', 'Both make $S_{xx}$ larger.'], ['Take more columns', 'This often makes it larger.'], ['Take the logs of $x$', 'This changes the question.']] },
    { q: '$\\sum(y - \\bar y)^2 = 400$, $\\sum e^2 = 100$. What is $R^2$?', num: .75, tol: .001, hint: '$1 - 100/400$', why: 'Three quarters of the variation are explained.' },
    { q: 'Two columns are almost the same. What is still reliable?', opts: [['The prediction', 'Their common effect is clear. Only the division between the two is not.'], ['Each single coefficient', 'They can jump with every new row.'], ['Nothing', 'For a forecast the model can be very good.']] },
    { q: 'A record week is followed by a normal one. What is the simplest explanation?', opts: [['A part of the record was luck, and luck does not repeat', 'Regression to the mean.'], ['The customers are full', 'Perhaps, but you do not need this explanation.'], ['The team has become lazy', 'This is the mistake of the manager who shouts.']] },
    { q: 'You want to know what happens if you lower the price. Which data are the best?', opts: [['An experiment in which chance decides who gets the lower price', 'Then nothing else moves together with it.'], ['As many years of old data as possible', 'More rows do not repair a forgotten reason.'], ['The data with the highest $R^2$', 'This says nothing about causes.']] }],
  handoff: ['k2', 'With 14 columns of random numbers, the model became "perfect". So a perfect fit is worth nothing? How do you know whether a model is good before you use it? K2 puts models on trial, with weeks that they have never seen.'],
  figs: {
    fit(b) { figure(b, 'Find the line', 'Sixteen weeks. The squares are the squared residuals. Make their total area small.'); let m = 12, s = -10, sq = true; const mx = mean(P), say = el('<p class="say" role="status"></p>'), S = () => sum(P.map((p, i) => (Q[i] / 1000 - m - s * (p - mx)) ** 2)), S0 = LIN.sse / 1e6, d = plot(b, 320, w => { const f = frame(w, 320, [1.8, 3.2, [2, 2.25, 2.5, 2.75, 3], 'price, dollars', v => fmt(v, 2)], [-6, 46, [0, 10, 20, 30, 40], 'thousand cartons'], 40), h = p => m + s * (p - mx), cl = v => Math.max(-6, Math.min(46, v)), k = f.Y(0) - f.Y(1); return f.grid + (sq ? P.map((p, i) => { const q = Q[i] / 1000, y = h(p), a = Math.abs(q - y) * k, x = f.X(p), t = f.Y(Math.max(q, y)); return `<rect x="${p > 2.6 ? x - a : x}" y="${t}" width="${a}" height="${a}" fill="var(--hot)" opacity=".18" stroke="var(--hot)" stroke-opacity=".5"/>`; }).join('') : '') + `<line x1="${f.X(1.8)}" y1="${f.Y(cl(h(1.8)))}" x2="${f.X(3.2)}" y2="${f.Y(cl(h(3.2)))}" stroke="var(--teal)" stroke-width="3"/>` + P.map((p, i) => `<circle cx="${f.X(p)}" cy="${f.Y(Q[i] / 1000)}" r="5" fill="var(--navy)"/>`).join(''); }, 'Price and cartons of 16 weeks with a line', true), go = () => { d(); const v = S(); say.innerHTML = `Sum of squares: <b>${fmt(v, 0)}</b>. ${v < S0 * 1.005 ? '<b>This is the best line.</b>' : `The best line has ${fmt(S0, 0)}.`} At 2.50 this line predicts ${fmt((m + s * (2.5 - mx)) * 1000, 0)} cartons.`; }; b.append(say); const A = range('Height in the middle, thousand', { min: 0, max: 25, step: .1, value: m, show: v => fmt(v, 1) }, v => { m = v; go(); }), B = range('Slope, thousand per dollar', { min: -50, max: 10, step: .5, value: s, show: v => fmt(v, 1) }, v => { s = v; go(); }), best = el('<button type="button">Show the best line</button>'); best.onclick = () => { m = mean(Q) / 1000; s = LIN.b[1] / 1000; A.set(m); B.set(s); go(); }; controls(b, A, B, seg('Squares', [['y', 'With squares'], ['n', 'Without']], 'y', v => { sq = v === 'y'; go(); })); const row = el('<div class="row"></div>'); row.append(best); b.append(row); go(); },
    shadow(b) { figure(b, 'The closest point', 'The arrow y does not lie on the line of the column x. Which multiple b·x is closest?'); let t = .4; const x = [5, 1.4], y = [2.6, 4], bb = (x[0] * y[0] + x[1] * y[1]) / (x[0] ** 2 + x[1] ** 2), say = el('<p class="say" role="status"></p>'), d = plot(b, 270, w => { const k = Math.min(52, (w - 40) / 6.4), ox = (w - 6 * k) / 2, X = v => ox + v * k, Y = v => 250 - v * k, z = [t * x[0], t * x[1]], ar = (p, c, n, wd = 3) => { const a = Math.atan2(Y(p[1]) - Y(0), X(p[0]) - X(0)), q = [X(p[0]), Y(p[1])]; return `<line x1="${X(0)}" y1="${Y(0)}" x2="${q[0]}" y2="${q[1]}" stroke="var(--${c})" stroke-width="${wd}"/><path d="M${q[0]} ${q[1]}L${q[0] - 12 * Math.cos(a - .35)} ${q[1] - 12 * Math.sin(a - .35)}L${q[0] - 12 * Math.cos(a + .35)} ${q[1] - 12 * Math.sin(a + .35)}Z" fill="var(--${c})"/>` + (n ? `<text x="${q[0] + 8}" y="${q[1] - 6}" font-size="15" font-weight="700">${n}</text>` : ''); }, u = [x[0] / Math.hypot(...x), x[1] / Math.hypot(...x)], v = [-u[1], u[0]], q = .28, near = Math.abs(t - bb) < .006; return `<line x1="${X(-.3 * x[0] / 5)}" y1="${Y(-.3 * x[1] / 5)}" x2="${X(6)}" y2="${Y(6 * x[1] / x[0])}" stroke="var(--line)" stroke-width="2"/>` + ar(y, 'navy', 'y') + (t > .03 ? ar(z, 'teal', '', 5) : '') + `<line x1="${X(z[0])}" y1="${Y(z[1])}" x2="${X(y[0])}" y2="${Y(y[1])}" stroke="var(--hot)" stroke-width="3" stroke-dasharray="6 4"/>` + (near ? `<path d="M${X(z[0] + u[0] * q)} ${Y(z[1] + u[1] * q)}L${X(z[0] + (u[0] + v[0]) * q)} ${Y(z[1] + (u[1] + v[1]) * q)}L${X(z[0] + v[0] * q)} ${Y(z[1] + v[1] * q)}" fill="none" stroke="var(--hot)" stroke-width="2"/>` : '') + `<text x="${X(5.6)}" y="${Y(5.6 * x[1] / x[0]) + 22}" font-size="15">x</text>`; }, 'An arrow, its shadow on a line, and the residual', true), go = () => { d(); const z = [t * x[0], t * x[1]], e = [y[0] - z[0], y[1] - z[1]], dot = e[0] * x[0] + e[1] * x[1]; say.innerHTML = `b = ${fmt(t, 2)}. Length of the residual: <b>${fmt(Math.hypot(...e), 2)}</b>. Dot product with x: ${fmt(dot, 1)}. ${Math.abs(t - bb) < .006 ? '<b>A right angle. No other point is closer.</b>' : ''}`; }; b.append(legend([['y, the data', 'var(--navy)'], ['b·x, the prediction', 'var(--teal)'], ['Residual', 'var(--hot)']]), say); controls(b, range('b', { min: 0, max: 1.1, step: .01, value: t, show: v => fmt(v, 2) }, v => { t = v; go(); })); go(); },
    ad(b) { figure(b, 'One line or two?', 'Both axes in logs. Red: weeks with an advertisement.'); let k = 's'; const say = el('<p class="say" role="status"></p>'), d = plot(b, 300, w => { const f = frame(w, 300, [Math.log(1.9), Math.log(3.15), [2, 2.25, 2.5, 2.75, 3].map(Math.log), 'price, dollars', v => fmt(Math.exp(v), 2)], [Math.log(2800), Math.log(56000), [3000, 6000, 12000, 24000, 48000].map(Math.log), 'cartons', v => fmt(Math.exp(v), 0)], 54), x0 = Math.log(1.95), x1 = Math.log(3.08), L = (a, s, c) => `<line x1="${f.X(x0)}" y1="${f.Y(a + s * x0)}" x2="${f.X(x1)}" y2="${f.Y(a + s * x1)}" stroke="var(--${c})" stroke-width="3"/>`; return f.grid + (k === 's' ? L(LOG.b[0], LOG.b[1], 'navy') : L(WITH.b[0], WITH.b[1], 'teal') + L(WITH.b[0] + WITH.b[2], WITH.b[1], 'hot')) + LP.map((p, i) => `<circle cx="${f.X(p)}" cy="${f.Y(LQ[i])}" r="5.5" fill="var(--${AD[i] ? 'hot' : 'teal'})" stroke="var(--bg)"/>`).join(''); }, 'Price and cartons in logs, with and without advertisement', true), go = () => { d(); say.innerHTML = k === 's' ? `One line: elasticity <b>${fmt(LOG.b[1], 1)}</b>. It must climb from the green points to the red ones, and calls all of this "price".` : `Two parallel lines: elasticity <b>${fmt(WITH.b[1], 1)}</b>. The jump between them is the advertisement: times ${fmt(Math.exp(WITH.b[2]), 1)}.`; }; b.append(legend([['No advertisement', 'var(--teal)'], ['Advertisement', 'var(--hot)']]), say); controls(b, seg('Model', [['s', 'Price only'], ['w', 'Price and advertisement']], k, v => { k = v; go(); })); go(); },
    look(b) { figure(b, 'Five residual pictures', 'What is wrong with each model?'); let k = 'a'; const T = { a: ['No pattern. The model has understood what there is to understand.'], b: ['A smile: the line cuts through a curve. Try a square or logs.'], c: ['A trumpet: large predictions have large errors. Take the logs of the target.'], d: ['Two clouds: a group is hidden in the data. Look for a dummy variable.'], e: ['One lonely point. Without it, the others would look perfectly quiet. Go and ask what happened.'] }, say = el('<p class="say" role="status"></p>'), D = j => { const r = rnd(11), nz = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r()), o = []; for (let i = 0; i < 70; i++) { const x = r() * 10, n = nz(); o.push([x, j === 'a' ? n : j === 'b' ? ((x - 5) ** 2 / 4.2 - 2) + n * .55 : j === 'c' ? n * (.15 + x * .24) : j === 'd' ? (i % 3 ? -.95 : 1.9) + n * .42 : n * .42]); } if (j === 'e') o.push([7.4, 3.9]); return o; }, d = plot(b, 230, w => { const f = frame(w, 230, [0, 10, [0, 2, 4, 6, 8, 10], 'prediction'], [-4.5, 4.5, [-4, -2, 0, 2, 4], 'residual'], 34); return f.grid + `<line x1="${f.X(0)}" x2="${f.X(10)}" y1="${f.Y(0)}" y2="${f.Y(0)}" stroke="var(--navy)" stroke-width="2"/>` + D(k).map((p, i) => `<circle data-k="p${i}" cx="${f.X(p[0])}" cy="${f.Y(Math.max(-4.5, Math.min(4.5, p[1])))}" r="4" fill="var(--${k === 'e' && i === 70 ? 'hot' : 'teal'})" opacity=".75"/>`).join(''); }, 'Residuals against predictions'), go = () => { d(); say.textContent = T[k][0]; }; b.append(say); controls(b, seg('Picture', [['a', 'A'], ['b', 'B'], ['c', 'C'], ['d', 'D'], ['e', 'E']], k, v => { k = v; go(); })); go(); },
    lever(b) { figure(b, 'The board', 'Move the red point. The dashed line is the fit without it.'); let x = 9, y = 2; const r0 = rnd(4), pts = Array.from({ length: 12 }, (_, i) => [2 + i * .32, 2.2 + i * .28 + (r0() - .5) * 1.5]), say = el('<p class="say" role="status"></p>'), fitl = p => ols(p.map(q => [1, q[0]]), p.map(q => q[1])), B0 = fitl(pts); let F; const d = plot(b, 270, w => { const f = F = frame(w, 270, [0, 10, [0, 2, 4, 6, 8, 10], 'x'], [0, 10, [0, 2, 4, 6, 8, 10], 'y'], 30), m = fitl([...pts, [x, y]]), L = (q, c, e) => { const Yv = v => q.b[0] + q.b[1] * v, a = 0, z = 10; return `<line x1="${f.X(a)}" y1="${f.Y(Math.max(0, Math.min(10, Yv(a))))}" x2="${f.X(z)}" y2="${f.Y(Math.max(0, Math.min(10, Yv(z))))}" stroke="var(--${c})" stroke-width="2.5"${e}/>`; }; return f.grid + L(B0, 'soft', ' stroke-dasharray="6 5"') + L(m, 'teal', '') + pts.map(p => `<circle cx="${f.X(p[0])}" cy="${f.Y(p[1])}" r="5" fill="var(--navy)"/>`).join('') + `<circle cx="${f.X(x)}" cy="${f.Y(y)}" r="9" fill="var(--hot)" style="cursor:grab"/>`; }, 'A regression line with one movable point', true), go = () => { d(); const X = [...pts.map(p => p[0]), x], m = mean(X), h = 1 / 13 + (x - m) ** 2 / sum(X.map(v => (v - m) ** 2)), q = fitl([...pts, [x, y]]); say.innerHTML = `Leverage of the red point: <b>${fmt(h, 2)}</b> (average 0.15). Slope with it: <b>${fmt(q.b[1], 2)}</b>, without it: ${fmt(B0.b[1], 2)}.`; }; b.append(say); const sx = range('Position x', { min: 0, max: 10, step: .1, value: x, show: v => fmt(v, 1) }, v => { x = v; go(); }), sy = range('Height y', { min: 0, max: 10, step: .1, value: y, show: v => fmt(v, 1) }, v => { y = v; go(); }); controls(b, sx, sy); drag(b, (px, py) => { const lin = (A, v) => (v - A(0)) / (A(10) - A(0)) * 10, c = v => Math.max(0, Math.min(10, Math.round(v * 10) / 10)); x = c(lin(F.X, px)); y = c(lin(F.Y, py)); sx.set(x); sy.set(y); go(); }); go(); },
    again(b) { figure(b, 'Going back to normal', '9,400 pairs of weeks. Dashed: "next week is like this week". Green: what really happens.'); let x = 3; const say = el('<p class="say" role="status"></p>'), S = PAIRS.filter((p, i) => i % 13 === 0 && p[0] < 6 && p[1] < 6), d = plot(b, 300, w => { const f = frame(w, 300, [0, 6, [0, 1, 2, 3, 4, 5, 6], 'this week (1 = normal)'], [0, 6, [0, 1, 2, 3, 4, 5, 6], 'next week'], 30), h = NEXT.b[0] + NEXT.b[1] * x; return f.grid + S.map(p => `<circle cx="${f.X(p[0])}" cy="${f.Y(p[1])}" r="2.6" fill="var(--navy)" opacity=".28"/>`).join('') + `<line x1="${f.X(0)}" y1="${f.Y(0)}" x2="${f.X(6)}" y2="${f.Y(6)}" stroke="var(--soft)" stroke-width="2" stroke-dasharray="6 5"/><line x1="${f.X(0)}" y1="${f.Y(NEXT.b[0])}" x2="${f.X(6)}" y2="${f.Y(NEXT.b[0] + 6 * NEXT.b[1])}" stroke="var(--teal)" stroke-width="3"/>` + `<path d="M${f.X(x)} ${f.Y(x)}V${f.Y(h)}" stroke="var(--hot)" stroke-width="3"/><circle cx="${f.X(x)}" cy="${f.Y(x)}" r="6" fill="var(--soft)"/><circle cx="${f.X(x)}" cy="${f.Y(h)}" r="7" fill="var(--hot)"/>`; }, 'Sales of one week and of the next week', true), go = () => { d(); say.innerHTML = `This week <b>${fmt(x, 1)}</b> times the normal sales. Next week on average <b>${fmt(NEXT.b[0] + NEXT.b[1] * x, 1)}</b>.`; }; b.append(say); controls(b, range('This week', { min: 0, max: 6, step: .1, value: x, show: v => fmt(v, 1) }, v => { x = v; go(); })); go(); }
  } };
}
