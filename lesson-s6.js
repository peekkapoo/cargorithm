/* S6: forecasts and their errors. All results are calculated here from 500 real products, 48 weeks (source `ret`, store-s3.js). Learning weeks 1 to 24, test weeks 25 to 48, always one week ahead. */
{ const R = String.raw,
  plain = (x, d = 0) => fmt(x, d).replace(/,/g, '').replace('−', '-'), pc = (x, d = 0) => fmt(x * 100, d) + '%',
  { sum, mean, q: quant } = Stat, abs = Math.abs, root = Math.sqrt, S = 24, N = 48,
  P = Real.products, Y = P.map(p => p.weeks), by = c => P.find(p => p.code === c), A3 = by('22629'), B3 = by('22086'), C3 = by('20662'),
  /* Each method gets the past and gives the next value. path(y, f) is the list of all one-step forecasts, the last one is for week 49 */
  ses = (y, a) => { let l = mean(y.slice(0, 4)); const o = []; for (const v of y) { o.push(l); l += a * (v - l); } o.push(l); return o; },
  holt = (y, a, b, f = 1) => { let l = mean(y.slice(0, 4)), g = 0; const o = []; for (const v of y) { const h = l + f * g; o.push(h); const n = h + a * (v - h); g = f * g + b * (n - l - f * g); l = n; } o.push(l + f * g); return o; },
  past = g => y => [...y, 0].map((_, t) => t ? g(y.slice(0, t)) : NaN), med = a => { const s = [...a].sort((x, z) => x - z), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; },
  M = { naive: ['Last week again', y => [NaN, ...y]], mean: ['Average of all weeks', past(mean)], ma: ['Average of the last 8 weeks', past(h => mean(h.slice(-8)))], s1: ['Smoothing, α = 0.1', y => ses(y, .1)], s2: ['Smoothing, α = 0.2', y => ses(y, .2)], s5: ['Smoothing, α = 0.5', y => ses(y, .5)], holt: ['Smoothing with a trend', y => holt(y, .2, .1)], damp: ['The same, trend fades out', y => holt(y, .2, .1, .9)], median: ['Median of all weeks', past(med)], zero: ['Always zero', y => [...y, 0].map(() => 0)] },
  D1 = Y.map(y => mean(y.slice(1, S).map((v, i) => abs(v - y[i])))), SA = sum(Y.map(y => sum(y.slice(S)))),
  score = F => { let e = 0, b = 0; const m = Y.map((y, i) => { let s = 0; for (let t = S; t < N; t++) { const d = y[t] - F[i][t]; s += abs(d); b += d; } e += s; return s / (N - S) / D1[i]; }); return { w: e / SA, b: b / SA, m: med(m), each: m }; },
  F = Object.fromEntries(Object.entries(M).map(([k, [, f]]) => [k, Y.map(f)])), Z = Object.fromEntries(Object.entries(F).map(([k, f]) => [k, score(f)])),
  /* the best α of each product in the learning weeks */
  GRID = Array.from({ length: 50 }, (_, i) => (i + 1) / 50), OWN = Y.map(y => { let m = Infinity, w = .2; for (const a of GRID) { const f = ses(y, a); let s = 0; for (let t = 4; t < S; t++) s += (y[t] - f[t]) ** 2; if (s < m) { m = s; w = a; } } return w; }), ZO = score(Y.map((y, i) => ses(y, OWN[i]))), ZM = score(Y.map((_, i) => F.ma[i].map((v, t) => (v + F.holt[i][t]) / 2))),
  week = t => Y.reduce((a, y) => a + y[t], 0), TOT = (() => { let e = 0; for (let t = S; t < N; t++) e += abs(Y.reduce((a, y, i) => a + y[t] - F.s2[i][t], 0)); return e / SA; })(),
  FOUR = (() => { let e = 0, d = 0; Y.forEach((y, i) => { for (let t = S; t <= N - 4; t++) { const a = y[t] + y[t + 1] + y[t + 2] + y[t + 3]; e += abs(a - 4 * F.s2[i][t]); d += a; } }); return e / d; })(),
  BEAT = mean(Y.map((_, i) => Z.s2.each[i] < Z.naive.each[i] ? 1 : 0)),
  tab = (h, rows) => `<div class="scroll"><table><thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`, sh = (x, d = 0) => x > .005 ? pc(x, d) + ' too low' : x < -.005 ? pc(-x, d) + ' too high' : 'none';
Lessons.s6 = { code: 'S6', title: 'Forecasting and forecast error', cpim: 3, lead: 'Every forecast is wrong. The question is how wrong, in which direction, and whether a free method would have done as well. You will build the methods that companies really use, and let them race on 500 real products.', strands: [],
  days: [['What comes next week?', ['next', 'use', 'free', 'drill1'], 55, 'You will learn what a forecast must say, and meet two free forecasts that every other method has to beat.'],
    ['Measure the mistake', ['count', 'percent', 'scale', 'cheat', 'drill2'], 70, 'You will calculate five measures, and see how a popular one rewards a forecast that is far too low.'],
    ['Learn from each mistake', ['smooth', 'weights', 'alpha', 'drill3'], 65, 'You will build exponential smoothing, prove what it does with old data, and choose its speed.'],
    ['When demand grows or swings', ['lag', 'trend', 'season', 'drill4'], 65, 'You will prove why smoothing runs behind a trend, add a trend and a season, and see how both can hurt.'],
    ['A fair race', ['fair', 'race', 'tune', 'drill5'], 65, 'You will test ten methods on 500 products, and discover why the winner of last year is a bad guide.'],
    ['Simple, complex, human', ['m5', 'combine', 'people', 'drill6'], 60, 'You will see what thousands of teams found out, prove why averages of forecasts are strong, and when to correct a computer.'],
    ['From the forecast to the order', ['lead', 'level', 'watch', 'report', 'drill7'], 65, 'You will calculate the error over a lead time, watch a forecast like a machine, and write a report.']],
  sections: [
  /* ================= Part 1 ================= */
  { id: 'next', lens: 'data', title: 'Three products, one question', html: R`
<p>Here are three real products of the British online shop. {{ret}} You see 24 weeks. How many will be ordered in week 25? Look at all three, and write your numbers down before you continue.</p>
<div data-fig="three"></div>
<p>You probably did something sensible without a formula. For the lunch box, you took a middle value of the last weeks. For the purse, you hesitated between 0 and 1. For the paper chain, you saw almost nothing, and you had no reason to expect more. (Switch to 48 weeks and look at what came.)</p>
<p>Three products, three problems. The first one jumps around a level. The second one is mostly zero. The third one is Christmas decoration, and nothing in these 24 numbers tells you so. The word "Christmas" in its name is worth more than any formula. Keep this in mind for the whole lesson: <b>a method sees only the numbers. You also know what the product is.</b></p>
<div data-ask="0"></div>` },
  { id: 'use', lens: 'sc', title: 'A forecast for what?', html: R`
<p>"What is your forecast for the lunch box?" This question has no answer yet. A forecast needs four details, and the decision gives them to you.</p>
${tab(['Detail', 'Question', 'Example: the order for the lunch box'], [['What exactly?', 'Which product, which place, pieces or money?', 'Pieces, all customers together'], ['Which period?', 'One day, one week, a month?', 'The weeks that the order must cover'], ['How far ahead?', 'When must you decide?', 'The supplier needs 5 weeks. So we decide today about weeks 6 to 9'], ['Which number?', 'The average, or a safe value?', 'The average first. The safe value is built from its error (S7)']])}
<p>The third line is called the [[forecast horizon::How far ahead the forecast looks. At least the lead time of the decision that uses it]]. Many companies report how good their forecast for <b>next week</b> is, while their orders depend on the forecast for <b>two months</b> later. This is like testing a car by looking at its color.</p>
<p>Two rules follow from S3. Forecast the <b>demand</b>, not the sales, if the shelf was empty. And do not forecast what you can calculate: the wheels follow from the plan for the carts.</p>
<div data-ask="1"></div>` },
  { id: 'free', lens: 'math', title: 'Two forecasts for free', html: R`
<p>Let $y_t$ be the demand of week $t$, and $\hat{y}_{t+1}$ the forecast for the next week. The hat means "forecast". Two methods cost nothing:</p>
<ul><li>[[Naive forecast::The last value is the forecast for the next one. Every method must beat it]]: next week will be like this week, $\hat{y}_{t+1} = y_t$.</li><li><b>Average of everything</b>: $\hat{y}_{t+1} = \frac{1}{t}(y_1 + \dots + y_t)$.</li></ul>
<p>They are the two ends of a scale. The first one forgets everything except yesterday. The second one never forgets anything. Which one is better? This depends on the world. Look at two extreme worlds.</p>
<p><b>A calm world.</b> Demand jumps around a fixed level: $y_t = \mu + \varepsilon_t$, with independent errors of variance $\sigma^2$. The naive forecast misses by $y_{t+1} - y_t = \varepsilon_{t+1} - \varepsilon_t$. By T5, the variances of independent numbers add up:</p>
$$\text{naive: } 2\sigma^2 \qquad\qquad \text{average of } n \text{ weeks: } \sigma^2\Big(1 + \frac{1}{n}\Big)$$
<p>With 24 weeks, the average has almost only the unavoidable $\sigma^2$. The naive forecast has twice as much, because it treats the noise of this week as news.</p>
<p><b>A wandering world.</b> Each week starts where the last one ended: $y_{t+1} = y_t + \varepsilon_{t+1}$. Share prices behave more or less like this. Now nothing beats the naive forecast. The average of 24 weeks tells you where the price was long ago.</p>
<p>Real demand lies between the two. All methods of this lesson try to find the right place on this scale: <b>how much of the past should I forget?</b></p>
<div data-ask="2"></div><div data-ask="3"></div>` },
  { id: 'drill1', lens: 'math', title: 'Practice: first forecasts', html: R`<div data-drills="0-4"></div>` },
  /* ================= Part 2 ================= */
  { id: 'count', lens: 'math', title: 'Which way, and how far?', html: R`
<p>The error of a week is $e_t = y_t - \hat{y}_t$, demand minus forecast. Positive means: the forecast was too low. Take four weeks:</p>
${tab(['Week', 'Demand', 'Forecast', 'Error', 'Size', 'Square'], [[1, 120, 100], [2, 90, 100], [3, 130, 110], [4, 100, 110]].map(([w, a, f]) => [w, a, f, (a > f ? '+' : '') + fmt(a - f), abs(a - f), (a - f) ** 2]))}
<p>Three averages answer three questions:</p>
<ul><li>[[Bias::The average error, demand minus forecast. Far from 0: the forecast leans to one side]]: $\frac{20 - 10 + 20 - 10}{4} = +5$. <b>Which way</b> do we miss? Here we are 5 too low on average.</li><li>[[MAE::Mean absolute error: the average size of the errors, without their sign]]: $\frac{20 + 10 + 20 + 10}{4} = 15$. <b>How far</b> do we miss in a normal week?</li><li>[[RMSE::Root mean squared error: the root of the average square. Large misses count more]]: $\sqrt{\frac{400 + 100 + 400 + 100}{4}} = 15.8$. The same question, but one large miss counts more than several small ones.</li></ul>
<p>The bias is the most important one, and it is forgotten most often. Errors that go in both directions partly cancel out over the weeks, and safety stock can handle them. A bias does not cancel out. If you are 5 too low each week, you are 260 too low after a year. No safety stock survives this. So look at the bias first. It is also the easiest one to repair.</p>
<p>A large bias has often a human reason. Sales people give high forecasts, to be sure that enough goods are there. Or low ones, so that they can beat their target. The numbers tell you this without a single unpleasant question.</p>
<div data-ask="4"></div>` },
  { id: 'percent', lens: 'math', title: 'The trouble with percentages', html: R`
<p>Managers like percentages. So many reports use the [[MAPE::Mean absolute percentage error: the average of error size divided by demand. Fails when demand is small or zero]]: divide each error by the demand of its week, and take the average. It looks natural, and it has three faults. {{hk06}}</p>
<p><b>Zero.</b> If nothing is sold in a week, you divide by 0. The purse has ${C3.weeks.filter(v => !v).length} weeks without a sale.</p>
<p><b>Small weeks rule.</b> A demand of 2 and a forecast of 6 is an error of 200%. A demand of 1,000 and a forecast of 700 is only 30%. But the second one costs you 300 lost customers.</p>
<p><b>It prefers low forecasts.</b> If you forecast too little, the error can never be more than 100%. If you forecast too much, there is no limit. So somebody whose bonus depends on the MAPE will forecast low.</p>
<div data-fig="mape"></div>
<p>There is an easy way out. First add up, then divide:</p>
$$\text{WAPE} = \frac{\sum |y_t - \hat{y}_t|}{\sum y_t}$$
<p>The [[WAPE::Weighted absolute percentage error: all errors added up, divided by all demand. The share of the demand that was forecast wrongly]] is still a percentage, and it can be explained in one sentence: "For each 100 pieces sold, we were wrong by 65." Zeros are no problem, as long as something was sold at all. Large products count more, which is usually right for the money. We will use it for the race in Part 5.</p>
<div data-ask="5"></div>` },
  { id: 'scale', lens: 'math', title: 'Good compared with what?', html: R`
<p>Is a WAPE of 65% good or bad? For electricity it would be a disaster. For small gifts, ordered by a few dozen shops, it is normal. The number alone says nothing. You need a comparison, and the best one is the free method on the same data.</p>
<p>Hyndman and Koehler made a measure from this idea. {{hk06}} Divide your MAE by the MAE that the naive forecast had <b>in the learning weeks</b>:</p>
$$\text{MASE} = \frac{\text{MAE of your method in the test weeks}}{\text{MAE of the naive forecast in the learning weeks}}$$
<p>The [[MASE::Mean absolute scaled error: your average error, divided by the average error of the naive forecast in the learning period]] has no unit, so you can compare lunch boxes with pallets of cement. Below 1 means: smaller errors than "last week again" used to have.</p>
<p>Two warnings. The denominator comes from the past. If a product was asleep in the learning weeks and wakes up later, like the paper chain, the MASE explodes: it is ${fmt(Z.s2.each[P.indexOf(B3)], 0)} there. So for many products, look at the <b>median</b> of the MASE and not at the mean (T3). And "below 1" does not mean good. It means better than a method that costs nothing.</p>
<div data-ask="6"></div>` },
  { id: 'cheat', lens: 'data', title: 'How to win with a forecast that is far too low', html: R`
<p>Now a strange experiment. For each of the 500 products, use the <b>median</b> of all past weeks as the forecast. Compare it with exponential smoothing, which you will build in the next part.</p>
${tab(['Forecast', 'Median MASE', 'WAPE', 'Bias, share of the demand'], ['median', 's2', 'zero'].map(k => [M[k][0], fmt(Z[k].m, 2), pc(Z[k].w), sh(Z[k].b)]))}
<p>By the MASE, the median wins clearly. But look at the last column. Its forecasts are together ${pc(Z.median.b)} too low! If the shop ordered this amount, half of its customers would go home without goods.</p>
<p>How can the "best" forecast be so wrong? You proved the reason in T3. The number with the smallest <b>absolute</b> error is the median. The number with the smallest <b>squared</b> error is the mean. Many of these products sell little in most weeks, and much in a few. For them the median is far below the mean. In the extreme case, if more than half of the weeks are zero, the MAE says that the best forecast is 0: never order anything. Kolassa showed that MAE, MASE and WAPE are therefore not suited for products with small counts. {{kol}}</p>
<div class="key"><p>A measure is a wish. If you say "smallest MAE", you get the median. If you want the average demand, say "smallest squared error", and always look at the bias too.</p></div>
<p>This is more than mathematics. Every number that is used to judge people or programs changes what they do. Before you introduce one, ask: "How would I win with a stupid forecast?"</p>
<div data-ask="7"></div>
<div data-run="0"></div>` },
  { id: 'drill2', lens: 'math', title: 'Practice: measures', html: R`<div data-drills="4-9"></div>` },
  /* ================= Part 3 ================= */
  { id: 'smooth', lens: 'math', title: 'Believe a part of the surprise', html: R`
<p>Your forecast for this week was 100, and 130 came. What do you say for next week? If you say 130 again, you believe that the whole surprise is news. If you say 100, you believe that it was pure luck. The truth is probably between. So move a part of the way:</p>
$$\hat{y}_{t+1} = \hat{y}_t + \alpha\,(y_t - \hat{y}_t) \qquad 0 \le \alpha \le 1$$
<p>With $\alpha = 0.2$: $100 + 0.2 \cdot 30 = 106$. You believe a fifth of the surprise. This is [[exponential smoothing::A forecast that moves by a fixed share of the last error. Old weeks lose weight step by step]]. It was developed around 1950 for the American navy, among other things for spare parts, when computers had almost no memory. It is still one of the most used methods in the world. {{g06}} Each product needs only one stored number.</p>
<div data-fig="smooth"></div>
<p>Sort the brackets, and you see the same formula from another side:</p>
$$\hat{y}_{t+1} = \alpha\,y_t + (1 - \alpha)\,\hat{y}_t$$
<p>A mixture of the new number and the old opinion. At $\alpha = 1$ it is the naive forecast. Near $\alpha = 0$ it hardly learns at all. So with one single slider you can move between the two ends of Part 1.</p>
<div data-ask="8"></div>` },
  { id: 'weights', lens: 'math', title: 'Where did the old weeks go?', html: R`
<p>The method stores only one number. Has it forgotten the past? Put the formula into itself:</p>
$$\begin{aligned} \hat{y}_{t+1} &= \alpha y_t + (1-\alpha)\hat{y}_t \\ &= \alpha y_t + (1-\alpha)\big(\alpha y_{t-1} + (1-\alpha)\hat{y}_{t-1}\big) \\ &= \alpha y_t + \alpha(1-\alpha)\,y_{t-1} + \alpha(1-\alpha)^2\,y_{t-2} + \dots \end{aligned}$$
<p>So the forecast is a weighted average of <b>all</b> weeks. The newest one gets the weight $\alpha$, and each older one gets $(1 - \alpha)$ times the weight of its neighbor. With $\alpha = 0.2$: 20%, 16%, 12.8%, 10.2% and so on. This is an exponential decay (T7), and it gave the method its name.</p>
<p><b>Do the weights add up to 1?</b> Let $r = 1 - \alpha$ and $W = 1 + r + r^2 + \dots$. Multiply by $r$: $rW = r + r^2 + \dots = W - 1$. So $W = \frac{1}{1 - r} = \frac{1}{\alpha}$. The sum of all weights is $\alpha \cdot \frac{1}{\alpha} = 1$. $\blacksquare$ It is a true average.</p>
<p><b>How old are the data that it uses?</b> The value of $k$ weeks ago has the weight $\alpha(1-\alpha)^k$. The average age is $\frac{1 - \alpha}{\alpha}$ weeks. With $\alpha = 0.2$ this is 4 weeks, with $\alpha = 0.05$ it is 19 weeks. This number is a good feeling for the slider: "my forecast describes the world of four weeks ago".</p>
<div data-ask="9"></div>` },
  { id: 'alpha', lens: 'math', title: 'How fast should it learn?', html: R`
<p>A large $\alpha$ reacts quickly to real changes. It also runs after every accident. How much? Take the calm world, with a fixed level and the variance $\sigma^2$. The forecast is a sum of independent weeks with the weights $w_k = \alpha r^k$. By T5, the variance of the forecast is $\sigma^2 \sum w_k^2$:</p>
$$\sum_k \alpha^2 r^{2k} = \frac{\alpha^2}{1 - r^2} = \frac{\alpha^2}{(1 - r)(1 + r)} = \frac{\alpha^2}{\alpha(2 - \alpha)} = \boxed{\frac{\alpha}{2 - \alpha}}$$
<p>So even if nothing ever changes, your forecast trembles. The error of the next week has the variance $\sigma^2\big(1 + \frac{\alpha}{2 - \alpha}\big)$.</p>
${tab(['$\\alpha$', 'Average age of the data', 'Trembles like an average of', 'Error above the unavoidable'], [.05, .1, .2, .3, .5, 1].map(a => [a, fmt((1 - a) / a, 1) + ' weeks', fmt((2 - a) / a) + (a === 1 ? ' week' : ' weeks'), pc(root(1 + a / (2 - a)) - 1)]))}
<p>(The third column: an average of $n$ weeks has the variance $\frac{\sigma^2}{n}$, so $n = \frac{2 - \alpha}{\alpha}$.)</p>
<p>At $\alpha = 0.2$ the price of being ready for change is an error that is 5% larger in calm times. At 0.5 it is 15%, and at 1 it is 41%. That is why values between 0.05 and 0.3 are usual for normal demand. If your data ask for 0.8, do not be proud of your fast method. Probably the demand has a trend or a season that the method does not know. That is the next part.</p>
<div data-ask="10"></div><div data-ask="11"></div>` },
  { id: 'drill3', lens: 'math', title: 'Practice: smoothing', html: R`<div data-drills="9-13"></div>` },
  /* ================= Part 4 ================= */
  { id: 'lag', lens: 'math', title: 'Always one step behind', html: R`
<p>A product grows by $b = 10$ pieces every week, exactly, without any noise. What does smoothing do? It moves by a share of the last error. After a while the error stays the same each week, let us call it $e$. Then the forecast grows by $\alpha e$ each week. To keep the distance, it must grow as fast as the demand:</p>
$$\alpha\,e = b \qquad\Rightarrow\qquad e = \frac{b}{\alpha}$$
<p>With $\alpha = 0.2$: $e = \frac{10}{0.2} = 50$ pieces too low, every single week, forever. A larger $\alpha$ makes the distance smaller, but then the forecast trembles. <b>So this method has a bias as soon as there is a trend.</b> It is like a dog that runs to the place where the rabbit was.</p>
<p>In our data you can see it. The shop grew in the second half of the year. With $\alpha = 0.1$ all forecasts together are ${pc(Z.s1.b)} too low, with 0.2 it is ${pc(Z.s2.b)}, with 0.5 it is ${pc(Z.s5.b)}. Exactly this order is what the formula predicts.</p>
<div data-ask="12"></div>` },
  { id: 'trend', lens: 'math', title: 'Give it a second number', html: R`
<p>The repair is simple: do not only store the level $\ell$, but also the growth per week $g$. Both learn from the error:</p>
$$\begin{aligned} \hat{y}_{t+1} &= \ell_t + g_t \\ \ell_t &= \hat{y}_t + \alpha\,e_t \\ g_t &= g_{t-1} + \beta\,(\ell_t - \ell_{t-1} - g_{t-1}) \end{aligned}$$
<p>This is [[Holt's method::Exponential smoothing with a level and a trend. Both learn from each error]], also called double smoothing. For steady growth it has no lag any more. For a forecast of $h$ weeks ahead, it says $\ell_t + h\,g_t$: a straight line into the future.</p>
<div data-fig="trend"></div>
<p>And here lies the danger. Nothing grows in a straight line forever. A trend that was measured in five good weeks and is drawn 30 weeks into the future gives absurd numbers. Therefore, practice uses a [[damped trend::A trend that becomes weaker with each week of the forecast. Protects against wild long-term forecasts]]: each week, the trend is multiplied by a number such as 0.9. So the line bends and becomes flat. In reviews of many studies, the damped version is the one that is hard to beat. {{g06}}</p>
<p>In our race the trend version has a WAPE of ${pc(Z.holt.w, 1)}, with the fading trend ${pc(Z.damp.w, 1)}, and plain smoothing ${pc(Z.s2.w, 1)}. So the trend made things <b>worse</b>, although the shop was growing. For a single product, the noise is much larger than the growth. The method then believes that three lucky weeks are a trend.</p>
<div data-ask="13"></div>` },
  { id: 'season', lens: 'data', title: 'The same every year', html: R`
<p>Paper chains, ice cream, school bags. Their demand depends on the date. For this you need at least one full year of data, better three, and our shop has only 48 weeks. But you should know the idea.</p>
<p>Calculate a [[seasonal factor::How much a month or a weekday lies above or below the average. 1.2 means 20% more than usual]] for each month: the average of this month divided by the average of all months. If December normally has 1.8 times the usual demand, its factor is 1.8. Then work in three steps:</p>
<ol><li><b>Take the season out:</b> divide each month by its factor.</li><li><b>Forecast the rest</b> with smoothing. Now a high December is no longer a surprise.</li><li><b>Put the season back:</b> multiply the forecast by the factor of the month.</li></ol>
<p>An example. November brought 260, and its factor is 1.3. Without the season that is 200. The old level was 180, so with $\alpha = 0.2$ the new level is $180 + 0.2 \cdot 20 = 184$. December has the factor 1.8, so the forecast is $184 \cdot 1.8 = 331$.</p>
<p>For a single slow product, the factors are mostly noise. Take them from the whole product group: all Christmas articles have a similar shape, and together they are calm (T5). This is a general trick. <b>What one product cannot tell you, its family can.</b></p>
<p>And for the first Christmas of a new product? Ask what a similar product did last year, or ask the buyer. A formula without data is only a guess that looks serious.</p>
<div data-ask="14"></div>` },
  { id: 'drill4', lens: 'math', title: 'Practice: trend and season', html: R`<div data-drills="13-18"></div>` },
  /* ================= Part 5 ================= */
  { id: 'fair', lens: 'data', title: 'Never test on what you have learned', html: R`
<p>A student who knows the questions before the exam gets a good grade. The grade says nothing. It is the same with a forecast. If you choose $\alpha$ so that it fits the last 48 weeks best, and then report the error of these 48 weeks, you have cheated yourself.</p>
<p>So divide the time, not by lot, but by the calendar:</p>
<ul><li><b>Learning weeks</b>, here 1 to 24. Here you may do everything: choose methods, choose $\alpha$, look at pictures.</li><li><b>Test weeks</b>, here 25 to 48. They are used once, at the end.</li></ul>
<p>In the test weeks we go forward step by step, as in real life. Standing at the end of week 24, forecast week 25. Then week 25 becomes known. Now forecast week 26, and so on. This is a [[rolling test::Go through the test period step by step. Each forecast uses only the weeks that were already known at that moment]]. Each product gives 24 forecasts, and 500 products give 12,000.</p>
<p>Three mistakes happen even to professionals:</p>
<ul><li><b>Data from the future.</b> A factor for December that was calculated with this December. The error looks wonderful.</li><li><b>The wrong horizon.</b> You test one week ahead, and use the method for eight weeks ahead.</li><li><b>One test week.</b> With a single week, the winner is the luckiest method (T4).</li></ul>
<div data-ask="15"></div>` },
  { id: 'race', lens: 'data', title: 'Ten methods, 12,000 forecasts', html: R`
<p>All ten methods get the same data. The WAPE says how many of 100 pieces were forecast wrongly.</p>
<div data-fig="race"></div>
<p>What do you see?</p>
<ul><li><b>The free method loses.</b> "Last week again" is wrong by ${fmt(Z.naive.w * 100)} of 100, smoothing with 0.2 by ${fmt(Z.s2.w * 100)}. Smoothing is better for ${pc(BEAT)} of the products.</li><li><b>The good methods are close together.</b> Between smoothing with 0.1, with 0.2, the average of 8 weeks and the fading trend lies only about one point.</li><li><b>Even the best one is bad.</b> 65 of 100 is a lot. It is not the fault of the method. A few shops that order or do not order cannot be predicted.</li><li><b>All of them are too low</b>, because the shop grew. "Always the average of all weeks" is the worst of the serious ones: ${pc(Z.mean.b)} too low.</li></ul>
<p>So for these products, the choice of the formula is not the great question. What helps more? To know about promotions and large orders, to repair the bias, and to be prepared for the error. This is not a sad result. It tells you where <b>not</b> to spend your time.</p>
<div data-ask="16"></div>
<div data-run="1"></div>` },
  { id: 'tune', lens: 'data', title: 'The best speed for each product?', html: R`
<p>One speed for all 500 products, that must be stupid. Surely each product has its own best $\alpha$. So we calculate it from the learning weeks, for each product alone. Some get 0.02, others 1.0. In the learning weeks, this is of course better. And in the test weeks?</p>
${tab(['', 'WAPE in the test weeks'], [['One $\\alpha = 0.2$ for all', `<b>${pc(Z.s2.w, 1)}</b>`], ['The best $\\alpha$ of the learning weeks for each product', `<b>${pc(ZO.w, 1)}</b>`]])}
<p>The hard work made it <b>worse</b>. Why? With 20 noisy weeks, you cannot see which speed is right. The "best" one is the one that by luck fits this noise. In the next 24 weeks, the noise is another one. This is called [[overfitting::A method learns the noise of its data. It looks excellent on known data and is worse on new data]], and it is the most important danger in all of data science. K2 is about it.</p>
<p>The same happens if you choose the best <b>method</b> for each product. We tried it with five methods. The winner of the learning weeks was the winner again in only 31% of the products. A blind choice would give 20%.</p>
<div class="key"><p>Many weak products: use one robust setting for all of them. Only products with much data have earned their own.</p></div>
<div data-ask="17"></div>` },
  { id: 'drill5', lens: 'math', title: 'Practice: tests', html: R`<div data-drills="18-22"></div>` },
  /* ================= Part 6 ================= */
  { id: 'm5', lens: 'tech', title: 'What 5,507 teams found out', html: R`
<p>Is all this old-fashioned? What about machine learning? In 2020, 5,507 teams tried to forecast the sales of Walmart: 42,840 series, from single products in single stores up to the whole company. The competition is called M5. {{m5}}</p>
<p>Two results belong together.</p>
<ul><li>More than half of the teams did <b>not</b> beat the naive forecast.</li><li>The winner was 22.4% better than the best simple benchmark, which was a version of exponential smoothing. The winning method used trees that learn from thousands of products at the same time (K4 and K5).</li></ul>
<p>So complex methods can be much better, in the hands of people who know what they do, with a lot of data, with prices and promotions as input. In the hands of the majority they were worse than a method that costs nothing. And the gains were smallest for single products in single stores, where the noise rules. {{m5}}</p>
<p>Two years before, in the M4 competition, the picture was similar. Of the 17 most accurate methods, 12 were combinations. Six pure machine learning methods took part, and none of them beat a simple average of three smoothing methods. {{m4}}</p>
<p>What do you learn for your first job? Start with the free method. Add smoothing. Measure. Then, and only then, try something complex, and pay for it only if it wins on new data by more than it costs.</p>
<div data-ask="18"></div>` },
  { id: 'combine', lens: 'math', title: 'Two opinions are better than one', html: R`
<p>Two methods, two different forecasts. Which one do you take? Take the average of both. It sounds like cowardice, but there is a proof.</p>
<p>Let both have the error variance $\sigma^2$, and let the errors have the correlation $\rho$. The error of the average is the average of the errors. By T5:</p>
$$\text{Var}\Big(\frac{e_1 + e_2}{2}\Big) = \frac{\sigma^2 + \sigma^2 + 2\rho\sigma^2}{4} = \sigma^2 \cdot \frac{1 + \rho}{2} \;\le\; \sigma^2$$
<p>The average is never worse than its two parts, and it is better whenever they do not make exactly the same mistakes. With $\rho = 0.6$ the standard deviation falls by 11%. For free.</p>
<p>Now the honest part. For our products, the errors of the trend method and of plain smoothing have a correlation of 0.99. Both use the same 24 numbers in almost the same way. So their average brings nearly nothing: ${pc(ZM.w, 1)} for the mixture of the 8-week average and the trend method, while the two alone have ${pc(Z.ma.w, 1)} and ${pc(Z.holt.w, 1)}. <b>Averages help if the opinions are different.</b> A formula and a sales person who knows the customers are two really different opinions.</p>
<p>And even if the two are not equally good, the average has a great advantage: you do not have to know which one is better. As you saw in the last part, nobody knows it.</p>
<div data-ask="19"></div>` },
  { id: 'people', lens: 'sc', title: 'May you correct the computer?', html: R`
<p>In most companies a program calculates the forecast, and then a planner changes it. "I have a feeling that it should be higher." Does this help? Fildes, Goodwin, Lawrence and Nikolopoulos collected more than 60,000 forecasts from four companies. {{fil}}</p>
${tab(['Kind of change', 'What happened'], [['Large changes', 'Usually better. The planner knew something, for example a promotion'], ['Small changes', 'Often worse. The planner only wanted to do something'], ['Changes upward', 'Helped much less than changes downward. Hope is not information'], ['Changes downward', 'Helped more. Probably people lower a forecast only when they have a good reason']])}
<p>So here are rules for a planning team:</p>
<ol><li>Change a forecast only if you know a <b>fact</b> that the computer does not know: a promotion, a new customer, a closed shop, Christmas.</li><li>Write the fact down, in one line. "Feeling" is not a fact.</li><li>Leave small changes alone. Below 10%, go and drink a coffee.</li><li>Measure both: the forecast of the computer and the changed one. After six months you know whose changes help.</li></ol>
<p>The fourth rule has a name, [[forecast value added::Compare the error before and after each step of the forecasting process. A step that does not make the error smaller is a waste of time]]. Compare the free method, the program, and the final forecast after all meetings. In some companies the meetings make it worse. Then the best improvement is to cancel the meeting.</p>
<div data-ask="20"></div>` },
  { id: 'drill6', lens: 'math', title: 'Practice: combine and correct', html: R`<div data-drills="22-26"></div>` },
  /* ================= Part 7 ================= */
  { id: 'lead', lens: 'math', title: 'Four weeks are not four times one week', html: R`
<p>Your supplier needs four weeks. So you need the total demand of the next four weeks. The forecast is easy: four times the level. How large is its error?</p>
<p>The first idea comes from T5. Four independent weeks: the standard deviation grows by $\sqrt{4} = 2$. But this forgets something. Your <b>level</b> is wrong too, and the same wrong level is used four times. In each week you miss in the same direction. This part does not cancel out.</p>
<p>In the calm world you can calculate it. The weeks themselves give $L\sigma^2$. The error of the level has the variance $\frac{\alpha}{2 - \alpha}\sigma^2$ (Part 3), and it is multiplied by $L$, so its variance by $L^2$:</p>
$$\text{Var} = \sigma^2\Big(L + L^2\,\frac{\alpha}{2 - \alpha}\Big)$$
<p>For $\alpha = 0.2$, the error of one week is $\sigma\sqrt{1 + 0.111} = 1.05\sigma$, and the error of four weeks is $\sigma\sqrt{4 + 16 \cdot 0.111} = 2.40\sigma$. The ratio is $\frac{2.40}{1.05} = 2.28$, and not 2.</p>
<p>And in reality? We measured both errors for each of the 500 products. The median ratio is <b>2.43</b>. So even a little more than the formula, because real levels also move. Somebody who builds his safety stock with $\sqrt{4}$ has almost a fifth too little. Remember this number. S7 needs it.</p>
<div class="key"><p>Measure the error of the forecast over the lead time itself: compare the sum of four weeks with four times the forecast. Then you need no formula at all.</p></div>
<div data-ask="21"></div>` },
  { id: 'level', lens: 'sc', title: 'The larger, the easier', html: R`
<p>The same forecasts, looked at from three distances:</p>
${tab(['We compare', 'WAPE'], [['Each product in each week', pc(Z.s2.w)], ['Each product, four weeks together', pc(FOUR)], ['All 500 products together, each week', pc(TOT)]])}
<p>For a single product the shop is wrong by 65 of 100 pieces. For all together it is wrong by 15. The errors of different products cancel out, as in T5. So a forecast for the whole warehouse, for the staff or the number of trucks, can be quite good, even if you know nothing about tomorrow's paper chains.</p>
<p>This is useful in three ways:</p>
<ul><li><b>Decide on the right level.</b> The number of workers depends on the total. Do not build it from 500 bad single forecasts and add safety to each one.</li><li><b>Borrow strength.</b> Forecast the group, where a trend is visible, and divide it by the shares of the products.</li><li><b>Wait before you divide.</b> Keep goods in a central place, and decide late where they go. This is the postponement of S1.</li></ul>
<p>And a warning for reports: a manager who shows "85% accuracy" probably shows the total. Ask on which level the goods are ordered.</p>
<div data-ask="22"></div>` },
  { id: 'watch', lens: 'tech', title: 'An alarm for 500 forecasts', html: R`
<p>Nobody can look at 500 curves every week. So let the computer look, and call you if something is strange. The most useful signal is a bias: many errors in the same direction.</p>
<p>Add up all errors with their signs, and divide by the MAE. This is the [[tracking signal::Sum of all errors, divided by the MAE. If it is far from 0, the forecast leans to one side]]:</p>
$$TS = \frac{\sum e_t}{\text{MAE}}$$
<p>For a healthy forecast, plus and minus cancel out, and the value stays near 0. If it goes beyond about $\pm 4$ to 6, something has changed. Example: the last six errors were $+12, +8, -5, +15, +9, +11$. The sum is 50, the MAE is $\frac{60}{6} = 10$, so $TS = 5$. Look at this product.</p>
<p>The limits are a decision between two mistakes, as in T4. A narrow limit calls you too often, and after some weeks nobody listens. A wide limit calls you too late. With 500 products, choose it so that you get about as many alarms per week as you can really look at.</p>
<p>What do you do after an alarm? Not simply raise $\alpha$. First ask <b>why</b>: a new customer, a competitor who has gone, a wrong unit in the data, a promotion that nobody entered. The formula is the last thing to change.</p>
<div data-ask="23"></div>` },
  { id: 'report', lens: 'sc', title: 'One page about the forecast', html: R`
<p>A good report about forecasts answers five questions:</p>
<ol><li><b>Compared with free:</b> are we better than "last week again", and by how much?</li><li><b>Which way:</b> is there a bias?</li><li><b>On the level and horizon of the decision:</b> not next week, if we order for two months.</li><li><b>Where does it hurt:</b> the ten products with the most expensive errors.</li><li><b>What we do now:</b> one or two actions, with names.</li></ol>
<p>What does not belong into it: a table with six measures, three decimals, and no conclusion.</p>
<p>And be careful with targets. "Reach 80% accuracy" sounds clear. But the best possible value depends on the product. For bread it may be 95%, for paper chains 35%. A target that nobody can reach teaches people to play with the numbers. A better target is: "better than the free method, and without a bias".</p>
<div data-essay="0"></div>
<div data-essay="1"></div>` },
  { id: 'drill7', lens: 'math', title: 'Practice: use the forecast', html: R`<div data-drills="26-31"></div>` }],
  asks: [
    { q: 'You see 24 weeks with almost no sales of "Paper Chain Kit 50\'s Christmas". It is June. What do you do?', opts: [['Ask how similar products sold last autumn', 'The numbers say nothing, but the name does. Other products of the group have a history.'], ['Forecast zero, because the data say so', 'In December this product sold more than 1,500 a week.'], ['Use a more complex method', 'No method can find a season in data without one.']] },
    { q: 'A supplier needs 8 weeks. You order once a week. For which week must your forecast be good?', opts: [['For the week about 8 to 9 weeks ahead', 'This is the earliest week that today\'s order can influence.'], ['For next week', 'Nothing that you order today arrives next week.'], ['For the average of the last 8 weeks', 'This is the past. It is useful as an input, not as a target.']] },
    { q: 'In a calm world with $\\sigma = 10$, how large is the standard deviation of the error of the naive forecast? One decimal.', num: 14.1, tol: .06, hint: '$\\sqrt{2\\sigma^2}$', why: '$10\\sqrt{2} = 14.1$. The average of many weeks has about 10.' },
    { q: 'The demand of a product makes a jump: from 100 a week to 200 a week, and stays there. Which free method is better after the jump?', opts: [['The naive forecast', 'After one week it knows the new level. The average of all weeks needs months.'], ['The average of all weeks', 'It still remembers the old world, and stays far too low.'], ['Both are equally good', 'Compare them five weeks after the jump: 200 against something like 120.']] },
    { q: 'Errors (demand minus forecast): $+6, +2, -4, +8$. What is the bias?', num: 3, tol: .01, hint: 'Average with the signs.', why: '$12 / 4 = 3$. The forecast is 3 too low on average. The MAE is $20/4 = 5$.' },
    { q: 'Three weeks: demand 10, 200, 90. Forecast 20, 180, 90. What is the WAPE in percent?', num: 10, tol: .05, hint: 'Sum of the error sizes divided by the sum of the demand.', why: '$(10 + 20 + 0)/300 = 10\\%$. The MAPE would be $(100 + 10 + 0)/3 = 36.7\\%$, because of one small week.' },
    { q: 'Your method has an MAE of 18 in the test weeks. The naive forecast had 24 in the learning weeks. What is the MASE?', num: .75, tol: .005, hint: 'Yours on top.', why: '$18/24 = 0.75$.' },
    { q: 'A product sells nothing in 60% of the weeks, and 10 in the others. Which forecast has the smallest MAE?', num: 0, tol: .01, hint: 'The median of the weeks.', why: '0. The MAE is then 4. With the average, 4, the MAE is $0.6 \\cdot 4 + 0.4 \\cdot 6 = 4.8$. By the MAE, the useless forecast wins.' },
    { q: 'The forecast was 80, the demand 95. $\\alpha = 0.2$. What is the next forecast?', num: 83, tol: .01, hint: '$80 + 0.2 \\cdot 15$', why: '$80 + 3 = 83$.' },
    { q: '$\\alpha = 0.3$. Which weight does the demand of three weeks ago get, if this week has the weight 0.3, last week 0.21? Three decimals.', num: .103, tol: .0011, hint: 'This week, last week, two weeks ago, three weeks ago: multiply by 0.7 each time.', why: '$0.3 \\cdot 0.7^3 = 0.103$.' },
    { q: 'With $\\alpha = 0.1$, how old are the data on average, in weeks?', num: 9, tol: .01, hint: '$\\frac{1 - \\alpha}{\\alpha}$', why: '$0.9/0.1 = 9$. This forecast describes the world of two months ago.' },
    { q: 'You raise $\\alpha$ from 0.1 to 0.5 for a product whose level never changes. What happens?', opts: [['The forecasts become worse, because they run after the noise', 'The variance of the forecast rises from 0.05 to 0.33 of $\\sigma^2$.'], ['They become better, because they use newer data', 'Newer is better only if something has changed.'], ['Nothing', 'It would be so if there were no noise.']] },
    { q: 'Demand grows by 6 a week. $\\alpha = 0.3$. By how many pieces is smoothing too low in the long run?', num: 20, tol: .05, hint: '$b/\\alpha$', why: '$6/0.3 = 20$.' },
    { q: 'Why did the trend make the forecasts of our 500 products worse?', opts: [['The noise of a single product is much larger than its growth', 'Lucky weeks look like a trend.'], ['Because the shop did not grow', 'It did. All methods were too low.'], ['Because Holt\'s method is wrong', 'It is right for products with a clear trend and little noise.']] },
    { q: 'August has the factor 0.8. In August you sold 120. What is the demand without the season?', num: 150, tol: .1, hint: 'Divide by the factor.', why: '$120/0.8 = 150$. So August was in truth a good month.' },
    { q: 'Somebody tests a method on the weeks 25 to 48. He used the average of all 48 weeks to scale the data. What is wrong?', opts: [['The average contains the test weeks, so information from the future leaks in', 'In week 25 nobody could know it.'], ['Nothing, because it is only an average', 'In a growing shop this average knows that the shop will grow.'], ['He should test on the weeks 1 to 24', 'Then he would test on what he has learned.']] },
    { q: 'The best four methods lie within one percentage point. Which one do you take for the company?', opts: [['The simplest one that people understand', 'The difference is smaller than the luck of the test.'], ['The one with the lowest number', 'In the next half year another one may be first.'], ['The most complex one', 'It has more ways to go wrong.']] },
    { q: 'You try 50 values of $\\alpha$ on 20 weeks and take the best one. Why is its error in these weeks too beautiful?', opts: [['The winner fits the noise of these weeks by luck', 'New weeks have new noise.'], ['Because 50 values are too few', 'With more values the luck would be even larger.'], ['Because smoothing does not work with 20 weeks', 'It works. Only the choice of $\\alpha$ is uncertain.']] },
    { q: 'A company offers you a machine learning forecast. It is 8% better than your present method. What do you ask first?', opts: [['How does it compare with simple smoothing, on new weeks, on our level and horizon?', 'Perhaps your present method is worse than a free one.'], ['How many layers does the network have?', 'The number of layers does not fill a shelf.'], ['Can it reach 20%?', 'Any percentage can be reached on old data.']] },
    { q: 'Two forecasts have the same error variance and the correlation 0. By how many percent is the standard deviation of their average smaller?', num: 29.3, tol: .4, hint: '$\\sqrt{(1 + \\rho)/2}$', why: '$\\sqrt{0.5} = 0.707$, so 29.3% smaller.' },
    { q: 'The computer says 1,000. You have "a good feeling" and want 1,040. What should you do?', opts: [['Leave the 1,000', 'Small changes without a fact made forecasts worse in most cases.'], ['Change it to 1,040', 'What do you know that the computer does not know?'], ['Change it to 1,200, because large changes help', 'They help when there is a fact behind them.']] },
    { q: 'Why is the error over four weeks larger than twice the error of one week?', opts: [['The error of the level is the same in all four weeks and does not cancel out', 'Only the weekly noise follows the root.'], ['Because four weeks have more demand', 'More demand alone would give the factor 2 for independent weeks.'], ['Because the formula of T5 is wrong', 'It is right for independent errors. These are not independent.']] },
    { q: 'You need to know how many people to call for next week\'s work in the warehouse. What do you forecast?', opts: [['The total work of the warehouse', 'The errors of the products cancel out: 15% in place of 65%.'], ['Each product, then add safety to each one and add up', 'You would call far too many people.'], ['The best-selling product, and multiply', 'It may behave differently from the rest.']] },
    { q: 'The last five errors were $+10, +14, +6, +12, +8$. What is the tracking signal?', num: 5, tol: .01, hint: 'Sum divided by the average size.', why: 'Sum 50, MAE 10. All errors go in one direction, so the signal is as large as possible for five weeks: 5.' }],
  essays: [
    { q: 'Write to the head of sales, 100 to 150 words. In the last six months, her team raised the computer\'s forecast 400 times. The final forecast had a WAPE of 38%, the computer alone 34%. The final forecast was 11% too high. What do you propose? Stay friendly.', min: 45, answer: R`<p>Dear Ms. Pham,</p><p>your team knows our customers better than any program. I would like to use this knowledge in a better way.</p><p>I compared six months. The computer alone was wrong by 34 of 100 pieces, the final forecast by 38. The final numbers were 11% too high on average, so we now have stock that we do not need.</p><p>I do not think that the changes are bad in general. Some of them were very good, for example those for promotions. My guess is that many small changes come from optimism, not from news.</p><p>Could we try three things until June? We change a forecast only if we know a fact, such as a promotion or a new customer. We write this fact in one line. And changes below 10% we leave out.</p><p>In June we look at the numbers together. May I show you the ten best changes of your team on Thursday?</p>`, points: ['You started with respect for the knowledge of the team.', 'You gave the comparison: 34 against 38, and the bias of 11%.', 'You did not blame a person.', 'You proposed a clear rule: a fact, one line, no small changes.', 'You proposed to measure again.'] },
    { q: 'Explain to a friend without mathematics, in 70 to 110 words, why a simple method can beat a clever one.', min: 35, answer: R`<p>Imagine that you want to learn how a street dog behaves, and you watch him for one afternoon. A simple friend says: "He sleeps most of the time." A clever friend writes a rule for every move: "At 14:07 he scratches his left ear."</p><p>For this afternoon the clever rules are perfect. For tomorrow they are useless, because most moves were accidents. The simple sentence is still true.</p><p>A clever method learns everything in its data, also the accidents. If you have only few data, there are many accidents and little pattern. Then the simple method wins. With very many dogs and years, the clever friend has a chance.</p>`, points: ['You used a picture from daily life.', 'You explained that data contain accidents.', 'You said that the clever method learns the accidents too.', 'You said when the clever method can win: with much data.'] }],
  runs: [
    { task: 'Calculate the measures. <code>error</code> is demand minus forecast. Complete <code>mae</code> and <code>wape</code>.', start: R`import numpy as np

demand = np.array([120, 90, 130, 100, 0, 160])
forecast = np.array([100, 100, 110, 110, 105, 85])

error = demand - forecast
bias = error.mean()
mae = 
rmse = np.sqrt((error ** 2).mean())
wape = 

print("bias", round(bias, 1))
print("MAE ", round(mae, 1))
print("RMSE", round(rmse, 1))
print("WAPE", round(100 * wape, 1), "%")`, check: R`
assert abs(mae - 40) < 1e-9, "MAE: first the size of each error, then the average."
assert abs(wape - 0.4) < 1e-9, "WAPE: the sum of the error sizes, divided by the sum of the demand."`, hint: '<code>np.abs(error).mean()</code> and <code>np.abs(error).sum() / demand.sum()</code>', answer: R`import numpy as np

demand = np.array([120, 90, 130, 100, 0, 160])
forecast = np.array([100, 100, 110, 110, 105, 85])

error = demand - forecast
bias = error.mean()
mae = np.abs(error).mean()
rmse = np.sqrt((error ** 2).mean())
wape = np.abs(error).sum() / demand.sum()

print("bias", round(bias, 1))
print("MAE ", round(mae, 1))
print("RMSE", round(rmse, 1))
print("WAPE", round(100 * wape, 1), "%")`, done: 'The bias is almost 0, although two weeks were missed by a lot. And there is a week with demand 0: the MAPE could not be calculated at all.' },
    { task: 'Let two methods race on the 500 real products. Complete the line of exponential smoothing: the level moves by the share <code>alpha</code> of the error.', start: R`import pandas as pd
import numpy as np

sales = pd.read_csv("weekly.csv")                       # code, week, units
table = sales.pivot(index="code", columns="week", values="units").reindex(columns=range(1, 49)).fillna(0)
Y = table.to_numpy()                                    # 500 products, 48 weeks

def smoothing(Y, alpha):
    level = Y[:, :4].mean(axis=1)                       # start: average of 4 weeks
    out = np.empty_like(Y)
    for t in range(Y.shape[1]):
        out[:, t] = level                               # forecast before we see week t
        level = 
    return out

def naive(Y):
    return np.column_stack([Y[:, 0], Y[:, :-1]])

def wape(F, first=24):                                  # only the test weeks
    return np.abs(Y[:, first:] - F[:, first:]).sum() / Y[:, first:].sum()

print("naive         ", round(100 * wape(naive(Y)), 1))
for a in [0.05, 0.1, 0.2, 0.3, 0.5]:
    print("smoothing", a, "", round(100 * wape(smoothing(Y, a)), 1))`, check: R`
assert abs(wape(smoothing(Y, 1.0)) - wape(naive(Y))) < 1e-9, "With alpha = 1, smoothing must be the naive forecast."
assert abs(wape(smoothing(Y, 0.2)) - 0.6544) < 0.001, "level + alpha * (demand - level), for all products at once: Y[:, t]."`, hint: '<code>level + alpha * (Y[:, t] - level)</code>', answer: R`import pandas as pd
import numpy as np

sales = pd.read_csv("weekly.csv")                       # code, week, units
table = sales.pivot(index="code", columns="week", values="units").reindex(columns=range(1, 49)).fillna(0)
Y = table.to_numpy()                                    # 500 products, 48 weeks

def smoothing(Y, alpha):
    level = Y[:, :4].mean(axis=1)                       # start: average of 4 weeks
    out = np.empty_like(Y)
    for t in range(Y.shape[1]):
        out[:, t] = level                               # forecast before we see week t
        level = level + alpha * (Y[:, t] - level)
    return out

def naive(Y):
    return np.column_stack([Y[:, 0], Y[:, :-1]])

def wape(F, first=24):                                  # only the test weeks
    return np.abs(Y[:, first:] - F[:, first:]).sum() / Y[:, first:].sum()

print("naive         ", round(100 * wape(naive(Y)), 1))
for a in [0.05, 0.1, 0.2, 0.3, 0.5]:
    print("smoothing", a, "", round(100 * wape(smoothing(Y, a)), 1))`, done: '500 products in one line of code: numpy moves all levels at once. The valley is flat again. Between 0.1 and 0.3 the choice of $\\alpha$ hardly matters.' }],
  drills: [
    /* Part 1: 0-3 */
    { s: 'Free forecasts', make: r => { const a = Array.from({ length: 4 }, () => r.int(4, 40) * 5), w = r.int(0, 1); return { q: `The last four weeks were ${a.join(', ')}. What does ${w ? 'the average of the four weeks' : 'the naive forecast'} say for the next week?`, num: w ? mean(a) : a[3], tol: .01, hint: w ? 'Add and divide by 4.' : 'Last week again.', steps: [w ? `$${sum(a)} / 4 = ${mean(a)}$` : `The last value: ${a[3]}`] }; } },
    { s: 'Moving average', make: r => { const a = Array.from({ length: 6 }, () => r.int(10, 60)), n = r.int(2, 4), b = a.slice(-n); return { q: `Demand of six weeks, oldest first: ${a.join(', ')}. What is the average of the last ${n} weeks? Two decimals.`, num: mean(b), tol: .011, hint: `Only the last ${n} values.`, steps: [`$(${b.join(' + ')}) / ${n} = ${plain(mean(b), 2)}$`] }; } },
    { s: 'Which weeks does the order cover?', make: r => { const L = r.int(2, 9), c = r.int(1, 5), m = r.int(4, 30) * 5; return { q: `You order today. The goods arrive in ${L} weeks and must last ${c} ${c > 1 ? 'weeks' : 'week'}. You expect ${m} pieces per week. How many pieces will be sold until the goods of this order are used up?`, num: (L + c) * m, tol: .1, hint: 'The time until arrival, plus the time that they last.', steps: [`$${L} + ${c} = ${L + c}$ weeks`, `$${L + c} \\cdot ${m} = ${(L + c) * m}$`] }; } },
    { s: 'Error of a free forecast', make: r => { const s = r.int(4, 40), w = r.int(0, 1), n = r.pick([4, 9, 16, 25]); return { q: `A calm product has $\\sigma = ${s}$. How large is the standard deviation of the error of ${w ? `the average of ${n} weeks` : 'the naive forecast'}? One decimal.`, num: w ? s * root(1 + 1 / n) : s * Math.SQRT2, tol: .06, hint: w ? '$\\sigma\\sqrt{1 + 1/n}$' : '$\\sigma\\sqrt{2}$', steps: [w ? `$${s} \\cdot \\sqrt{1 + 1/${n}} = ${plain(s * root(1 + 1 / n), 1)}$` : `$${s} \\cdot 1.414 = ${plain(s * Math.SQRT2, 1)}$`] }; } },
    /* Part 2: 4-8 */
    { s: 'Bias or MAE', make: r => { const e = Array.from({ length: 4 }, () => (r.int(0, 2) ? 1 : -1) * r.int(1, 20)), w = r.int(0, 1), v = w ? mean(e.map(abs)) : mean(e); return { q: `Errors, demand minus forecast: ${e.map(x => (x > 0 ? '+' : '') + fmt(x)).join(', ')}. What is the ${w ? 'MAE' : 'bias'}?`, num: v, tol: .01, hint: w ? 'Without signs.' : 'With signs.', steps: [`Sum ${plain(v * 4)}, divided by 4: ${plain(v, 2)}`] }; } },
    { s: 'WAPE', make: r => { const y = [r.int(2, 20) * 10, r.int(2, 20) * 10, r.int(2, 20) * 10], e = y.map(v => (r.int(0, 1) ? 1 : -1) * r.int(0, 4) * 5), f = y.map((v, i) => v - e[i]), v = sum(e.map(abs)) / sum(y) * 100; return { q: `Demand ${y.join(', ')}. Forecast ${f.join(', ')}. What is the WAPE in percent? One decimal.`, num: v, tol: .06, hint: 'First add up, then divide.', steps: [`Errors: $${e.map(abs).join(' + ')} = ${sum(e.map(abs))}$`, `$${sum(e.map(abs))} / ${sum(y)} = ${plain(v, 1)}\\%$`] }; } },
    { s: 'MASE', make: r => { const a = r.int(4, 40), b = r.int(6, 40); return { q: `In the test weeks your MAE is ${a}. The naive forecast had an MAE of ${b} in the learning weeks. What is the MASE? Two decimals.`, num: a / b, tol: .0061, hint: 'Yours divided by the naive one.', steps: [`$${a} / ${b} = ${plain(a / b, 2)}$. ${a < b ? 'Better than the free method used to be.' : a > b ? 'Worse than the free method used to be.' : 'The same.'}`] }; } },
    { s: 'RMSE', make: r => { const t = r.pick([[3, 4, 0, 0], [6, 8, 0, 0], [1, 1, 1, 1], [2, 4, 4, 0], [2, 2, 2, 2], [1, 3, 1, 5], [5, 5, 1, 7], [1, 5, 5, 7], [2, 6, 6, 8], [4, 4, 2, 0], [10, 2, 6, 2], [9, 1, 3, 3]]), m = r.int(1, 4), e = t.map(x => x * m), v = root(mean(e.map(x => x * x))); return { q: `Four error sizes: ${e.join(', ')}. What is the RMSE? Two decimals.`, num: v, tol: .006, hint: 'Square, average, root.', steps: [`Squares: ${e.map(x => x * x).join(', ')}, average ${plain(mean(e.map(x => x * x)), 2)}`, `Root: ${plain(v, 2)}`] }; } },
    { s: 'What a bias does in a year', make: r => { const b = r.int(2, 30), c = r.int(2, 20); return { q: `A forecast is ${b} pieces too high every week, and the order follows the forecast. Nobody corrects it. How many pieces too many are there after 26 weeks, and what are they worth, if a piece costs ${c}? Give the value.`, num: 26 * b * c, tol: .5, hint: 'A bias adds up.', steps: [`$26 \\cdot ${b} = ${26 * b}$ pieces`, `$${26 * b} \\cdot ${c} = ${26 * b * c}$`] }; } },
    /* Part 3: 9-12 */
    { s: 'One step of smoothing', make: r => { const f = r.int(10, 90) * 5, e = (r.int(0, 1) ? 1 : -1) * r.int(1, 12) * 10, a = r.pick([.1, .2, .3, .4]); return { q: `The forecast was ${f}, the demand ${f + e}. $\\alpha = ${a}$. What is the next forecast?`, num: f + a * e, tol: .01, hint: 'Forecast plus a share of the error.', steps: [`Error: ${plain(e)}`, `$${f} + ${a} \\cdot (${plain(e)}) = ${plain(f + a * e, 1)}$`] }; } },
    { s: 'Two steps of smoothing', make: r => { const f = r.int(4, 30) * 10, a = r.pick([.1, .2, .5]), x = r.int(4, 30) * 10, y = r.int(4, 30) * 10, g = f + a * (x - f), h = g + a * (y - g); return { q: `The forecast for week 1 was ${f}. The demand was ${x} in week 1 and ${y} in week 2. $\\alpha = ${a}$. What is the forecast for week 3? One decimal.`, num: h, tol: .06, hint: 'First the forecast for week 2.', steps: [`Week 2: $${f} + ${a} \\cdot (${x - f}) = ${plain(g, 2)}$`, `Week 3: $${plain(g, 2)} + ${a} \\cdot (${plain(y - g, 2)}) = ${plain(h, 1)}$`] }; } },
    { s: 'Weight of an old week', make: r => { const a = r.pick([.1, .2, .3, .4, .5]), k = r.int(1, 5), v = a * (1 - a) ** k * 100; return { q: `$\\alpha = ${a}$. The newest week has the weight ${pc(a)}. Which weight in percent has the week that lies ${k} ${k > 1 ? 'weeks' : 'week'} before it? One decimal.`, num: v, tol: .06, hint: '$\\alpha(1 - \\alpha)^k$', steps: [`$${a} \\cdot ${plain(1 - a, 1)}^${k} = ${plain(v, 1)}\\%$`] }; } },
    { s: 'Age of the data', make: r => { const w = r.int(0, 1), a = r.pick([.04, .05, .1, .125, .2, .25, .4, .5]); return { q: w ? `You want smoothing that uses data which are ${plain((1 - a) / a, 1)} weeks old on average. Which $\\alpha$ do you need?` : `$\\alpha = ${a}$. How many weeks old are the data on average?`, num: w ? a : (1 - a) / a, tol: w ? .002 : .02, hint: w ? '$\\alpha = \\frac{1}{1 + \\text{age}}$' : '$\\frac{1 - \\alpha}{\\alpha}$', steps: [w ? `$\\frac{1}{1 + ${plain((1 - a) / a, 1)}} = ${a}$` : `$\\frac{${plain(1 - a, 3)}}{${a}} = ${plain((1 - a) / a, 1)}$`] }; } },
    /* Part 4: 13-17 */
    { s: 'Lag behind a trend', make: r => { const b = r.int(1, 20), a = r.pick([.1, .2, .25, .4, .5]); return { q: `Demand grows by ${b} per week. Smoothing uses $\\alpha = ${a}$. By how many pieces is it too low in the long run?`, num: b / a, tol: .05, hint: '$b / \\alpha$', steps: [`$${b} / ${a} = ${plain(b / a)}$`] }; } },
    { s: 'A line into the future', make: r => { const l = r.int(5, 40) * 10, g = r.int(-9, 12) || 3, h = r.int(2, 8); return { q: `Holt's method has the level ${l} and the trend ${plain(g)} per week. What is the forecast ${h} weeks ahead?`, num: l + g * h, tol: .01, hint: 'Level plus weeks times trend.', steps: [`$${l} + ${h} \\cdot (${plain(g)}) = ${l + g * h}$`] }; } },
    { s: 'Take the season out', make: r => { const s = r.pick([.5, .6, .8, 1.2, 1.25, 1.5, 1.8, 2]), b = r.int(3, 30) * 20; return { q: `A month has the factor ${s}. You sold ${plain(b * s)} pieces. What is the demand without the season?`, num: b, tol: .1, hint: 'Divide by the factor.', steps: [`$${plain(b * s)} / ${s} = ${b}$`] }; } },
    { s: 'All three steps', make: r => { const l = r.int(8, 40) * 10, f1 = r.pick([.8, .5, 1.25, 1.5]), d = r.int(-6, 9) * 10 || 20, a = r.pick([.1, .2]), f2 = r.pick([.6, 1.1, 1.4, 2]), n = l + a * d; return { q: `The old level is ${l}. This month has the factor ${f1} and brought ${plain((l + d) * f1, 1)}. $\\alpha = ${a}$. Next month has the factor ${f2}. What is the forecast for next month? One decimal.`, num: n * f2, tol: .06, hint: 'Out, smooth, back.', steps: [`Without the season: ${l + d}`, `New level: $${l} + ${a} \\cdot (${d}) = ${plain(n)}$`, `$${plain(n)} \\cdot ${f2} = ${plain(n * f2, 1)}$`] }; } },
    { s: 'Find a seasonal factor', make: r => { const m = r.int(5, 30) * 20, f = r.pick([.6, .75, .9, 1.1, 1.3, 1.45, 1.8]); return { q: `Over three years, an average month brings ${m} pieces. An average December brings ${plain(m * f)}. What is the factor of December? Two decimals.`, num: f, tol: .006, hint: 'December divided by the average month.', steps: [`$${plain(m * f)} / ${m} = ${f}$`] }; } },
    /* Part 5: 18-21 */
    { s: 'How many forecasts are tested?', make: r => { const n = r.int(3, 40) * 10, t = r.int(20, 60), s = r.int(8, t - 6), h = r.int(1, 4); return { q: `${n} products have ${t} weeks of data. The first ${s} weeks are for learning. The test goes forward week by week. Each forecast looks ${h} ${h > 1 ? 'weeks' : 'week'} ahead, and the week that it speaks about must lie in the data. The first forecast is made at the end of week ${s}. How many forecasts are there?`, num: n * (t - s - h + 1), tol: .01, hint: `The last forecast is made at the end of week ${t - h}.`, steps: [`Per product: from week ${s} to week ${t - h}, that is ${t - s - h + 1}`, `$${n} \\cdot ${t - s - h + 1} = ${n * (t - s - h + 1)}$`] }; } },
    { s: 'Better than free?', make: r => { const a = r.int(40, 90), b = a - r.int(-6, 25); return { q: `The naive forecast has a WAPE of ${a}%, your method ${b}%. By how many percent are your errors smaller? One decimal. (Negative: larger.)`, num: (1 - b / a) * 100, tol: .06, hint: 'Compare with the naive one.', steps: [`$1 - ${b}/${a} = ${plain((1 - b / a) * 100, 1)}\\%$`] }; } },
    { s: 'The luck of the winner', make: r => { const n = r.int(3, 16), p = 100 / n; return { q: `${n} methods are equally good in truth. You test them on a few weeks, and one of them wins. What is the chance in percent that the same one wins again in the next test? One decimal.`, num: p, tol: .06, hint: 'All have the same chance.', steps: [`$1/${n} = ${plain(p, 1)}\\%$`] }; } },
    { s: 'Mean or median?', make: r => { const z = r.int(5, 8), v = r.int(2, 30) * 10, w = r.int(0, 1), m = v * (10 - z) / 10; return { q: `In ${z} of 10 weeks a product sells ${z === 5 ? '0 (in one of them, 0 too)' : '0'}, in the others ${v}. Which forecast has the smallest ${w ? '<b>squared</b>' : '<b>absolute</b>'} error?`.replace(' (in one of them, 0 too)', ''), num: w ? m : 0, tol: z === 5 && !w ? v : .01, hint: w ? 'The mean.' : 'The median.', steps: [w ? `$${v} \\cdot ${10 - z}/10 = ${m}$` : z === 5 ? `Half of the weeks are 0. Every value from 0 to ${v} gives the same error, also 0.` : 'More than half of the weeks are 0, so the median is 0.'] }; } },
    /* Part 6: 22-25 */
    { s: 'Average of two forecasts', make: r => { const y = r.int(10, 40) * 10, a = r.int(-9, 9) * 5 || 10, b = r.int(-9, 9) * 5 || -15; return { q: `Forecast A says ${y + a}, forecast B says ${y + b}. The demand is ${y}. How large is the error of their average, without the sign?`, num: abs((a + b) / 2), tol: .01, hint: 'First the average, then the error.', steps: [`Average: $${(2 * y + a + b) / 2}$`, `$|${y} - ${(2 * y + a + b) / 2}| = ${abs((a + b) / 2)}$`] }; } },
    { s: 'What a combination brings', make: r => { const p = r.pick([-.2, 0, .2, .28, .4, .5, .62, .7, .8, .9]), s = r.int(2, 20) * 5; return { q: `Two forecasts have errors with the standard deviation ${s} and the correlation ${plain(p, Number.isInteger(p * 10) ? 1 : 2)}. What is the standard deviation of the error of their average? One decimal.`, num: s * root((1 + p) / 2), tol: .06, hint: '$\\sigma\\sqrt{\\frac{1 + \\rho}{2}}$', steps: [`$${s} \\cdot \\sqrt{${plain((1 + p) / 2, 2)}} = ${plain(s * root((1 + p) / 2), 1)}$`] }; } },
    { s: 'Forecast value added', make: r => { const a = r.int(40, 70), b = a - r.int(2, 15), c = b + r.int(-6, 7); return { q: `WAPE of the free method: ${a}%. Of the computer: ${b}%. After the meeting: ${c}%. How many percentage points does the meeting bring? (Positive: it makes the error smaller.)`, num: b - c, tol: .01, hint: 'Compare with the step before.', steps: [`$${b} - ${c} = ${plain(b - c)}$`, b > c ? 'The meeting helps.' : b < c ? 'The meeting makes it worse.' : 'The meeting changes nothing.'] }; } },
    { s: 'Was the change good?', make: r => { const c = r.int(10, 50) * 10, y = c + r.int(-9, 9) * 10, f = c + (r.int(1, 9) * 10), v = abs(y - c) - abs(y - f); return { q: `The computer says ${c}. The planner changes it to ${f}. The demand is ${y}. By how much did the change make the error smaller? (Negative: larger.)`, num: v, tol: .01, hint: 'Error before minus error after, both without sign.', steps: [`Before: ${abs(y - c)}. After: ${abs(y - f)}.`, `$${abs(y - c)} - ${abs(y - f)} = ${v}$`] }; } },
    /* Part 7: 26-30 */
    { s: 'Tracking signal', make: r => { const e = Array.from({ length: 5 }, () => (r.int(0, 3) ? 1 : -1) * r.int(1, 12)), m = mean(e.map(abs)); return { q: `The last five errors: ${e.map(x => (x > 0 ? '+' : '') + fmt(x)).join(', ')}. What is the tracking signal? Two decimals.`, num: sum(e) / m, tol: .011, hint: 'Sum with signs, divided by the MAE.', steps: [`Sum: ${sum(e)}. MAE: ${plain(m, 1)}`, `$${sum(e)} / ${plain(m, 1)} = ${plain(sum(e) / m, 2)}$`] }; } },
    { s: 'Error over the lead time', make: r => { const s = r.int(2, 20) * 5, L = r.int(2, 9), a = r.pick([.1, .2, .3]), k = a / (2 - a), v = s * root(L + L * L * k); return { q: `A calm product has $\\sigma = ${s}$ per week. You use $\\alpha = ${a}$, so $\\frac{\\alpha}{2 - \\alpha} = ${plain(k, 4)}$. How large is the standard deviation of the error over ${L} weeks? Whole number.`, num: v, tol: .8, hint: '$\\sigma\\sqrt{L + L^2 \\cdot \\frac{\\alpha}{2-\\alpha}}$', steps: [`$${L} + ${L * L} \\cdot ${plain(k, 4)} = ${plain(L + L * L * k, 2)}$`, `$${s} \\cdot \\sqrt{${plain(L + L * L * k, 2)}} = ${plain(v)}$`] }; } },
    { s: 'Divide a total', make: r => { const t = r.int(10, 60) * 100, p = r.pick([5, 8, 10, 12, 15, 20, 25]); return { q: `The forecast for a product group is ${fmt(t)}. One product usually has a share of ${p}%. What is its forecast?`, num: t * p / 100, tol: .1, hint: 'Share times total.', steps: [`$${p / 100} \\cdot ${t} = ${t * p / 100}$`] }; } },
    { s: 'Errors that cancel out', make: r => { const n = r.pick([4, 9, 16, 25, 100]), m = r.int(4, 30) * 10, s = r.int(3, 9) * 10; return { q: `${n} independent products each sell ${m} a week on average, with an error of $\\sigma = ${plain(m * s / 100)}$, that is ${s}%. How large is the error of the total, in percent of the total? One decimal.`, num: s / root(n), tol: .06, hint: 'The error grows with $\\sqrt{n}$, the total with $n$.', steps: [`$${s}\\% / \\sqrt{${n}} = ${plain(s / root(n), 1)}\\%$`] }; } },
    { s: 'How many alarms?', make: r => { const n = r.int(4, 40) * 50, p = r.pick([.5, 1, 2, 4]); return { q: `You watch ${fmt(n)} forecasts. Even a healthy forecast gives a false alarm in ${p}% of the weeks. How many false alarms do you get per week?`, num: n * p / 100, tol: .01, hint: 'Number times chance.', steps: [`$${n} \\cdot ${p / 100} = ${plain(n * p / 100, 1)}$`, 'Can you look at so many? If not, make the limit wider.'] }; } }],
  quiz: [
    { q: 'Which comparison does every forecast need?', opts: [['With a free method on the same weeks', 'Otherwise "15% error" means nothing.'], ['With the forecast of last year', 'Last year may have been easier.'], ['With the target of the management', 'A target is a wish, not a measure.']] },
    { q: 'Errors: $+20, -4, +16, +8$ (demand minus forecast). What is the bias?', num: 10, tol: .01, hint: 'With signs.', why: '$40/4 = 10$ too low. Look at this forecast.' },
    { q: 'Why does the MAE like forecasts that are too low for slow products?', opts: [['The best number for the absolute error is the median, and it lies below the mean', 'With many zeros, it is 0.'], ['Because small numbers have small errors', 'The error is counted against the demand, not against the forecast.'], ['Because of rounding', 'Rounding plays no role.']] },
    { q: 'Forecast 200, demand 260, $\\alpha = 0.3$. What is the next forecast?', num: 218, tol: .01, hint: '$200 + 0.3 \\cdot 60$', why: '218.' },
    { q: 'Smoothing with $\\alpha = 0.1$ is always too low for a product. What is the most likely reason?', opts: [['The demand has a trend', 'The lag is $b/\\alpha$.'], ['$\\alpha$ is too large', 'A larger $\\alpha$ makes the lag smaller.'], ['The product has too much noise', 'Noise goes in both directions.']] },
    { q: 'July has the factor 0.7 and brought 140. The old level was 180, $\\alpha = 0.2$. August has the factor 0.75. What is the forecast for August?', num: 138, tol: .1, hint: '$140/0.7 = 200$', why: 'New level $180 + 0.2 \\cdot 20 = 184$. $184 \\cdot 0.75 = 138$.' },
    { q: 'You choose the best of 20 methods on old data. What do you expect on new data?', opts: [['A larger error than on the old data', 'The winner had good luck too.'], ['The same error', 'Only if the choice had no luck in it.'], ['A smaller error', 'Why should it?']] },
    { q: 'What did the M5 competition show?', opts: [['The best teams were much better than smoothing, but more than half were worse than the naive forecast', 'Complex methods are strong in good hands.'], ['Machine learning is always better', 'Not in most hands.'], ['Machine learning is useless', 'The winner was 22% better than the best benchmark.']] },
    { q: 'Two equally good forecasts with the error correlation 0.28. Their average has which standard deviation, in percent of the old one?', num: 80, tol: .3, hint: '$\\sqrt{0.64}$', why: '$\\sqrt{(1 + 0.28)/2} = 0.8$.' },
    { q: 'Which change of a computer forecast should be allowed?', opts: [['"+40%, because the product will be in the newspaper in week 12"', 'A fact that the computer does not know.'], ['"+3%, to be on the safe side"', 'Small, upward, without a fact. For safety there is safety stock.'], ['"+15%, because the boss is optimistic"', 'Hope is not information.']] },
    { q: 'For one week the error has the standard deviation 10. Which value is realistic for four weeks?', opts: [['About 24', 'The wrong level is the same in all four weeks. In our data the factor was 2.4.'], ['20', 'This would need independent errors.'], ['10', 'More weeks, more uncertainty.']] },
    { q: 'A tracking signal stands at −7. What does it mean?', opts: [['The forecast is too high for some time', 'Demand minus forecast is negative again and again.'], ['The forecast is too low', 'Then the sign would be plus.'], ['The errors are small', 'The signal says nothing about the size. It shows the direction.']] },
    { q: 'What is a fair target for a forecasting team?', opts: [['Better than the free method, and without a bias', 'It can be reached for bread and for paper chains.'], ['80% accuracy for each product', 'For some products it is too easy, for others impossible.'], ['Zero errors', 'Then the team would have to know the future.']] }],
  handoff: ['t9', 'You can now forecast, and you know how wrong you will be. The next two lessons give you the mathematics to work with this error: areas under curves, and conclusions from samples. Then S7 turns the error into safety stock.'],
  figs: {
    three(b) { figure(b, 'What comes next?', 'Pieces ordered per week.'); let k = 'a', n = 24; const G = { a: A3, c: C3, b: B3 }, nm = { a: 'Spaceboy lunch box', c: 'First class holiday purse', b: 'Paper chain kit 50\'s Christmas' }; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 260, w => { const y = G[k].weeks.slice(0, n), m = Math.max(5, ...y), st = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000].find(s => m / s <= 5), Fr = frame(w, 260, [1, n + 1, n === 24 ? [1, 5, 10, 15, 20, 25] : [1, 10, 20, 30, 40, 48], 'week'], [0, m * 1.1, Array.from({ length: Math.floor(m / st) + 1 }, (_, i) => i * st), 'pieces']); return Fr.grid + `<path d="${line(y.map((v, i) => [Fr.X(i + 1), Fr.Y(v)]))}" fill="none" stroke="var(--teal)" stroke-width="3" stroke-linejoin="round"/>` + y.map((v, i) => `<circle cx="${Fr.X(i + 1).toFixed(1)}" cy="${Fr.Y(v).toFixed(1)}" r="3.5" fill="var(--teal)"/>`).join('') + (n === 24 ? `<path d="M${Fr.X(25)} 22V220" stroke="var(--hot)" stroke-width="2" stroke-dasharray="5 4"/>` : ''); }, 'Weekly orders', true), go = () => { draw(); const y = G[k].weeks; say.innerHTML = `<b>${nm[k]}.</b> ` + (n === 24 ? `Average of 24 weeks: ${fmt(mean(y.slice(0, 24)), 1)}. Last week: ${y[23]}. What do you expect for week 25?` : `Week 25 brought <b>${y[24]}</b>. Average of the weeks 25 to 48: <b>${fmt(mean(y.slice(24)), 1)}</b>, after ${fmt(mean(y.slice(0, 24)), 1)} before.`); }; controls(b, seg('Product', [['a', 'Lunch box'], ['c', 'Purse'], ['b', 'Paper chain']], k, v => { k = v; go(); }), seg('Weeks', [['24', '24 weeks'], ['48', '48 weeks']], '24', v => { n = +v; go(); })); b.append(say); go(); },
    mape(b) { figure(b, 'The same miss, two percentages', 'You forecast 50 pieces. Move the demand.'); let y = 90; const o = el('<div></div>'), say = el('<p class="say" role="status"></p>'), go = () => { const e = abs(y - 50); flow(o, hbars([['Miss in pieces', e, 'teal'], ['Miss in percent of the demand', Math.min(400, e / y * 100), 'hot']], 420)); say.innerHTML = `Demand ${y}, forecast 50. You miss by ${e} pieces, that is <b>${pc(e / y)}</b>. ${y > 50 ? 'Too low: the percentage can never reach 100.' : y < 50 ? 'Too high: with a small demand, the percentage explodes.' : 'A perfect week.'}`; }; b.append(o); controls(b, range('Demand', { min: 10, max: 90, step: 5, value: y }, v => { y = v; go(); })); b.append(say); go(); },
    smooth(b) { figure(b, 'How much of the surprise do you believe?', 'Lunch box, 48 real weeks. The line is the forecast for each week, made one week before.'); let a = .2; const y = A3.weeks, say = el('<p class="say" role="status"></p>'), draw = plot(b, 290, w => { const Fr = frame(w, 290, [1, 49, [1, 10, 20, 30, 40, 48], 'week'], [0, 850, [0, 200, 400, 600, 800], 'pieces']), f = ses(y, a); return Fr.grid + y.map((v, i) => `<circle cx="${Fr.X(i + 1).toFixed(1)}" cy="${Fr.Y(v).toFixed(1)}" r="4" fill="var(--teal)" opacity=".6"/>`).join('') + `<path data-k="f" d="${line(f.map((v, i) => [Fr.X(i + 1), Fr.Y(v)]))}" fill="none" stroke="var(--hot)" stroke-width="3" stroke-linejoin="round"/>`; }, 'Demand and smoothed forecast'), go = () => { draw(); const f = ses(y, a), t = y.slice(S); say.innerHTML = `α = <b>${fmt(a, 2)}</b>. The data are ${fmt((1 - a) / a, 1)} weeks old on average. In the weeks 25 to 48 it is wrong by <b>${fmt(sum(t.map((v, i) => abs(v - f[S + i]))) / sum(t) * 100)}</b> of 100 pieces. ${a > .6 ? 'It runs after every jump.' : a < .08 ? 'It hardly moves.' : ''}`; }; b.append(legend([['Demand', 'var(--teal)'], ['Forecast', 'var(--hot)']])); controls(b, range('α', { min: .02, max: 1, step: .02, value: a, show: v => fmt(v, 2) }, v => { a = v; go(); })); b.append(say); go(); },
    trend(b) { figure(b, 'A line into the unknown', 'Paper chain kit. The method stands in the chosen week and looks 8 weeks ahead.'); let t0 = 40, m = 'holt'; const y = B3.weeks, say = el('<p class="say" role="status"></p>'); const st = (n, f) => { let l = mean(y.slice(0, 4)), g = 0; for (const v of y.slice(0, n)) { const h = l + f * g, q = h + .5 * (v - h); g = f * g + .3 * (q - l - f * g); l = q; } return [l, g]; }, ahead = () => { const f = m === 'damp' ? .8 : 1, [l, g] = m === 'ses' ? [ses(y.slice(0, t0), .5).at(-1), 0] : st(t0, f); let c = 0; return Array.from({ length: 8 }, (_, i) => { c += f ** (i + 1); return Math.max(0, l + g * c); }); }, draw = plot(b, 300, w => { const Fr = frame(w, 300, [20, 52, [20, 25, 30, 35, 40, 45, 50], 'week'], [0, 3200, [0, 1000, 2000, 3000], 'pieces']), h = ahead(); return Fr.grid + `<path d="M${Fr.X(t0)} 22V260" stroke="var(--navy)" stroke-dasharray="4 4"/><path d="${line(y.slice(19).map((v, i) => [Fr.X(20 + i), Fr.Y(v)]))}" fill="none" stroke="var(--teal)" stroke-width="3" stroke-linejoin="round"/><path data-k="h" d="${line(h.map((v, i) => [Fr.X(Math.min(52, t0 + 1 + i)), Fr.Y(Math.min(3200, v))]))}" fill="none" stroke="var(--hot)" stroke-width="4"/>`; }, 'Forecast eight weeks ahead'), go = () => { draw(); const h = ahead(), r = y.slice(t0, t0 + 8), k = r.length; say.innerHTML = `Standing in week ${t0}. For the next ${k} known weeks it expects ${fmt(sum(h.slice(0, k)))}, and <b>${fmt(sum(r))}</b> came.`; }; b.append(legend([['Demand', 'var(--teal)'], ['Forecast', 'var(--hot)']])); controls(b, seg('Method', [['ses', 'Level only'], ['holt', 'With a trend'], ['damp', 'Trend fades out']], m, v => { m = v; go(); }), range('Today is week', { min: 24, max: 44, value: t0 }, v => { t0 = v; go(); })); b.append(say); go(); },
    race(b) { figure(b, 'The result', 'Weeks 25 to 48 of 500 products. Shorter is better.'); let k = 'w'; const o = el('<div></div>'), say = el('<p class="say" role="status"></p>'), go = () => { const v = Object.keys(M).map(x => [x, k === 'w' ? Z[x].w * 100 : k === 'b' ? Z[x].b * 100 : Z[x].m]).sort((a, c) => a[1] - c[1]), mx = Math.max(...v.map(x => x[1])); flow(o, hbars(v.map(([x, s], i) => [M[x][0], Math.max(0, s), i ? 'teal' : 'hot', x]), mx * 1.15, k === 'm' ? 2 : 1, k === 'm' ? '' : '%')); say.innerHTML = { w: 'Of 100 pieces, how many were forecast wrongly? Smoothing with 0.2 wins, but the first five are close together.', b: 'How much too low were all forecasts together? The naive forecast has almost no bias, because it forgets the past.', m: 'Median MASE. Here the median wins, the forecast that is 47% too low. Choose your measure with care.' }[k]; }; controls(b, seg('Measure', [['w', 'WAPE'], ['b', 'Too low by'], ['m', 'MASE']], k, v => { k = v; go(); })); b.append(o, say); go(); }
  } };
}
