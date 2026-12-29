/* K6: forecasting thousands of items. 1,000 real products of the British online shop, 104 weeks (data/k6-shop-products.js, source `rt2`), and trips inside Australia (source `mnt`, data from the R package tsibble). The three planners and the small sums are invented. */
{ const R = String.raw, { sum, mean } = Stat, IMP = 'import numpy as np\nimport pandas as pd\n', root = Math.sqrt,
  plain = (x, d = 0) => fmt(x, d).replace(/,/g, '').replace('−', '-'), pc = (x, d = 0) => fmt(x * 100, d) + '%',
  tab = (h, rows) => `<div class="scroll"><table>${h.some(Boolean) ? `<thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead>` : ''}<tbody>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,
  code = s => `<pre class="ex"><code>${s}</code></pre>`,
  /* the shop: [code, name, family, price, weeks] */
  MANY = (() => { let o; return () => o ??= Store.files['shop.csv'].split('\n').slice(1).filter(Boolean).map(l => l.split(',')).map(r => ({ code: r[0], name: r[1], family: r[2], price: +r[3], w: r.slice(4).map(Number) })); })(),
  /* error (WAPE) of 1,000 own models, by the strength of the pull: to zero, and to the common model */
  PULL = [[1, .797, .783], [10, .640, .632], [100, .574, .581], [1000, .689, .553], [10000, .933, .539], [100000, .993, .537]],
  /* six tests of four weeks: first unknown week, sum of smoothing, sum of the boosted trees, truth; then WAPE of both on single products */
  SIX = [['20 Jun', 119584, 120950, 115030, .575, .546], ['18 Jul', 117861, 114469, 141419, .512, .502], ['15 Aug', 131422, 129535, 122175, .543, .507], ['12 Sep', 126809, 182956, 190352, .541, .544], ['10 Oct', 165378, 184071, 185699, .525, .504], ['7 Nov', 179179, 199590, 220584, .453, .423]],
  /* error at three levels: the whole shop, 8 families, 1,000 products */
  LEVEL = { mean8: ['Mean of 8 weeks', .157, .184, .534], ses: ['Smoothing', .167, .189, .518], line: ['One line for all', .160, .184, .536], trees: ['One set of trees for all', .072, .129, .499], mix: ['Mean of smoothing and trees', .119, .145, .497] },
  /* Australia: error in percent at five levels */
  TRIPS = { alone: ['Each alone', 3.94, 5.75, 8.29, 10.82, 17.57], up: ['From the bottom', 6.21, 7.30, 8.98, 11.14, 17.57], down: ['From the top', 3.94, 7.66, 11.38, 13.84, 20.91], vari: ['Agreed, by variance', 5.36, 6.54, 8.42, 10.71, 17.32], cov: ['Agreed, with correlations', 4.57, 5.95, 8.09, 10.47, 17.22] },
  /* make a total and its parts agree: move each one by its variance */
  agree = (T, vT, P, V) => { const d = sum(P) - T, s = vT + sum(V); return { T: T + d * vT / s, P: P.map((p, i) => p - d * V[i] / s), d }; };
Lessons.k6 = { code: 'K6', title: 'Forecasting thousands of items', cpim: 3,
  lead: 'A shop has 1,000 products, and each one has a short and noisy past. You will train one single model for all of them, and see it remember Christmas while every other method sleeps. Then you will solve a problem that every company has: the forecasts of the products, the families and the whole do not add up. The answer is a shadow that you already know.',
  strands: ['data', 'math', 'sc'],
  days: [
    ['A thousand lonely models', ['lonely', 'share', 'between', 'drill1'], 60, 'You will see why 1,000 own models fail, and why one common model can be better for everybody.'],
    ['From weeks to a table', ['slide', 'known', 'size', 'drill2'], 65, 'You will turn 104 weeks of 1,000 products into 52,737 examples, without looking into the future.'],
    ['What should it learn?', ['count', 'judge', 'teach', 'drill3'], 65, 'You will find the right loss for counts, and catch the usual judge choosing the wrong winner.'],
    ['Where is the win?', ['race', 'top', 'who', 'drill4'], 60, 'You will test the model six times, and find its large win in a place where few people look.'],
    ['The numbers do not add up', ['three', 'up', 'down', 'drill5'], 60, 'You will compare two old ways to make a total and its parts fit, and prove what each one costs.'],
    ['Make them agree', ['two', 'shadow', 'trips', 'here', 'drill6'], 75, 'You will derive the best compromise between forecasts, first for three numbers and then for 421.'],
    ['Every Monday', ['monday', 'eyes', 'm5', 'report', 'drill7'], 60, 'You will plan how such a system runs, which 50 products a human should look at, and what the largest competition teaches.']],
  sections: [
    { id: 'lonely', lens: 'data', title: 'Each product for itself', html: R`
<p>You know the British online shop from S3 and S6. Now you get more of it, 1,000 products and <b>two</b> years, 104 weeks from December 2009 to December 2011. {{rt2}} Each Monday, the shop orders, and the goods need four weeks. So the question is always the same: <b>how many pieces will be sold in the next four weeks?</b></p>
<p>In K5, each series had its own model, and the clever ones lost because they had too few numbers to learn from. Perhaps we gave them too little to look at? Now you know regression with many columns (K1) and how to test it (K2). So give each product its own regression: the sales of the next four weeks from the last 1, 2, 4, 8, 13 and 26 weeks, the share of weeks with a sale, and the growth of its family. With the column of ones, there are 9 numbers. After 80 weeks, a product has about 60 examples, and they overlap. We test on the last 24 weeks, six times four weeks.</p>
${tab(['', 'WAPE'], [['Smoothing, α = 0.2 (S6)', '<b>51.8%</b>'], ['1,000 own regressions', '159%'], ['The same, with a little ridge (K2)', '80%'], ['The same, with the best ridge', '57%']])}
<p>A disaster. For 100 pieces sold, the forecasts are wrong by 159! With 9 numbers and 60 noisy examples, each model learns the accidents of its own product. The last lines of the table show what is going on. The more you hold the models back, the better they become. This is a bad sign for a method: it is at its best when it does nearly nothing. And smoothing wins, because it learns only <b>one</b> number, or none.</p>
<p>So we are stuck between two evils. A simple model cannot see the season or the family, and a rich model has too few examples. For a single product, there is no way out. But the shop does not have a single product.</p>
<div data-ask="0"></div>` },
    { id: 'share', lens: 'math', title: 'One for all', html: R`
<p>Now comes something that sounds crazy. Take <b>one</b> regression for all products together, so that a silk fan, a kitchen cabinet and a Christmas card get the same 9 numbers. Every manager will protest: "But our products are so different!" Look at the result:</p>
${tab(['', 'Numbers to learn', 'Examples for each number', 'WAPE'], [['1,000 own regressions, a little ridge', '9,000', 'about 6', '80%'], ['One regression for all, same ridge', '<b>9</b>', '<b>about 5,900</b>', '<b>54%</b>']])}
<p>From 80 to 54, with the same columns. Why does it work, although the products are really different?</p>
<p>In K2 you took an error apart: bias², plus variance, plus noise. The common model has <b>bias</b>: it is not exactly right for any product. The own models have no bias, but an enormous <b>variance</b>. With short and noisy histories, variance is the larger enemy. A rule that is a little wrong for everybody is better than a thousand rules that are right on average and wild in each case. You have seen this trade in the forest of K4.</p>
<p>And the protest of the managers rests on a misunderstanding. The model does not say the same for all products. It says the same <b>rule</b>. Each product puts in its own past, and gets its own forecast.</p>
<p>A model that learns from all series together is called a [[global model::One model, trained with the data of all series. Each series asks it with its own past]]. A model for one series is called local. Pablo Montero-Manso and Rob Hyndman studied both in 2021 and found a simple reason that needs no luck. {{mmh}} If you add products, the local way needs more and more numbers. The global way needs always the same few. So a global model can afford to be <b>more complicated</b>: with trees, many columns, a long memory. It has the data for it. What was a problem in K5, that clever methods need many examples, becomes an advantage here.</p>
<div data-run="0"></div>
<div data-ask="1"></div>` },
    { id: 'between', lens: 'math', title: 'Between me and all of us', html: R`
<p>"Everybody alone" was terrible, and "all the same" was good. Is there something between them that is even better? Give each product its own numbers, but <b>pull</b> them to the common ones. You know this from ridge (K2). There, the pull goes to zero, and here it goes to the common model:</p>
$$\min_{w_i}\ \sum_t \big(y_{it} - x_{it}^{\mathsf T} w_i\big)^2 + \lambda\,\lVert w_i - w_{\text{all}} \rVert^2$$
<p>With $\lambda = 0$ every product is alone. With an enormous $\lambda$ everybody gets the common numbers. For the simplest case, a single mean, the solution is very readable. A product with $n$ examples and the own mean $\bar y_i$ gets</p>
$$\hat y_i = \frac{n}{n + \lambda}\,\bar y_i + \frac{\lambda}{n + \lambda}\,\bar y_{\text{all}}$$
<p>It is a mixture of two opinions. With few data, you believe the family, and with many, you believe the product. This is called [[partial pooling::Each case gets its own estimate, but it is pulled towards the estimate for all. The fewer data it has, the stronger the pull]]. It is how a sensible person judges a new colleague: at first like the others of his profession, and later more and more by what he has done.</p>
<p>Pull harder and harder with the slider. One curve comes back up at the end, and the other one does not. Before you read on, find out why: to where does each of them pull?</p>
<div data-fig="pull"></div>
<p>The ridge pulls to zero, and a model with zeros says "nobody buys anything". The other one pulls to a good model, so even the strongest pull does no harm. For our shop, the stronger the pull to all, the better. The best one is nearly infinite. The products have so much noise that their "own character" cannot be seen in 60 examples. This does not say that they have none. It says that we cannot see it yet. In other companies, the best point is between.</p>
<div data-ask="2"></div>` },
    { id: 'drill1', lens: 'math', title: 'Practice: alone or together', html: '<div data-drills="0-4"></div>' },
    { id: 'slide', lens: 'tech', title: 'Slide a window over the past', html: R`
<p>A global model has the data for something richer than nine weights. K4 has shown that trees find bends and combinations by themselves. But trees know nothing about time, because they only know tables. How do you make a table from a time series without losing the order that K5 found so precious?</p>
<p>Stand at a week $t$ in the past, and look in both directions. <b>Back</b> lies all that was known at that time, and these are the columns. <b>Forward</b> lie the next four weeks, and this is the answer. So the order is not lost, because it sits inside each row. Then go one week further, and do the same. Each product gives one example for each week:</p>
<div data-fig="slide"></div>
<p>One line is dangerous, and nearly everybody makes the mistake once. Today is after week 80. Which examples may you use? The one of week 80 has no answer yet. The ones of 77, 78 and 79 also not: their four weeks are not over. <b>The last complete example is from week 76.</b> If you take the others, you teach the model with weeks that it must forecast later. That is a leak (K2), and it is a quiet one. The program does not stop, and the results look better.</p>
$$t + 4 \le \text{today}$$
<p>From week 13 to week 76, and only for products that were already on sale, this makes <b>52,737 examples</b>. Not 104 weeks. This is why a global model can use trees.</p>
<div data-run="1"></div>
<div data-ask="3"></div>` },
    { id: 'known', lens: 'data', title: 'What do you tell the model?', html: R`
<p>A row needs columns. What do you tell the model about a product and a week? We give it 15 columns, in four groups:</p>
${tab(['Group', 'Columns', 'What the model can learn'], [['Its own past', 'Sales of the last 1, 2, 4, 8, 13, 26 and 52 weeks', 'Level and trend, as smoothing does'], ['Its last year', 'The same four weeks one year ago, share of weeks with a sale', 'Its own season, and if it is a slow product'], ['The calendar', 'Week of the year', 'The season of <b>all</b> products'], ['Its relatives', 'Price, age, family, how the family grows now, and how it moved last year', 'What happens to products of this kind']])}
<p>Each group sounds sensible. This is exactly the moment to be careful, because every column sounds sensible to the person who has invented it. What does each group really bring? To find out, take some away and train again. Use two judges, the error for single products, and the error for the sum of the whole shop.</p>
${tab(['Columns', 'Single products', 'The whole shop'], [['Only the own past', '50.9%', '17.7%'], ['+ last year and calendar', '49.9%', '<b>7.2%</b>'], ['+ price and relatives', '49.9%', '7.2%']])}
<p>Read this carefully, first down the left column and then down the right one. For single products, the calendar hardly helps: one point. For the whole shop, the error falls to less than half. The same column, the same model, and two judges who disagree completely about its value. Part 4 explains this strange difference. And the relatives, for which we had such a nice reason, bring almost nothing here. Do not add columns because they sound clever. Measure.</p>
<div data-ask="4"></div>` },
    { id: 'size', lens: 'math', title: 'Large and small in one table', html: R`
<p>There is a problem that a single product never had. The glider with aircraft of the Second World War sells 1,000 pieces a week. The blue kitchen cabinet sells one in a month. In one table, 1,000 and 0.3 stand side by side. What should a tree cut there? If it asks "more than 200 last week?", it has learned something about gliders, and nothing about cabinets.</p>
<p>We want them to learn from each other. So divide everything by the usual size of the product, its <b>scale</b>. It is half from the last 8 weeks and half from the last 26, plus 0.5, so that it is never zero. Then "1.4" means the same for both, 40% more than usual, and an example of the glider can teach something about the cabinet. After the forecast, multiply back.</p>
$$x = \frac{\text{pieces per week}}{\text{scale}}, \qquad y = \frac{\text{pieces in the next four weeks}}{4 \cdot \text{scale}}, \qquad \text{forecast} = \hat y \cdot 4 \cdot \text{scale}$$
<p>This solves one problem and makes another. Now a mistake of 0.1 counts the same for both, and for the shop, 0.1 of a glider is 100 pieces. So give each example a <b>weight</b>: its scale. Then the model takes care of what costs money. You have divided to make them comparable, and you multiply to make them important again.</p>
<p>There is one more reason for the ratio. In K4 you learned that a tree cannot say more than it has seen. The ratio repairs this: a product that grows from 100 to 300 stays near 1.</p>
<p>(To be honest: in this shop, trees with raw pieces are just as good, 49.9%. Most products do not grow much. With growing products, you need the ratio.)</p>
<div data-ask="5"></div>` },
    { id: 'drill2', lens: 'data', title: 'Practice: windows and scales', html: '<div data-drills="5-9"></div>' },
    { id: 'count', lens: 'math', title: 'A loss for things that you count', html: R`
<p>The rows and columns are ready. Now say what a good answer is. Which mistake should the model make small? The usual choice, squared errors (K1), punishes a miss of 100 pieces as if it were 10,000 small ones. One Christmas order of 5,000 fans then rules the whole training. We need something calmer. But it must still aim at the mean, because K5 has shown what happens if it does not.</p>
<p>Think of K3. There, we asked which model makes the data least surprising. Do it again, with the distribution for counts, Poisson (T6). The chance of $y$ pieces, if $\mu$ are expected, is $\frac{\mu^y e^{-\mu}}{y!}$. Take minus the logarithm, and drop the part without $\mu$:</p>
$$\text{loss} = \mu - y \ln \mu$$
<p>Where is it smallest? The derivative is $1 - \frac{y}{\mu}$, and it is zero for $\mu = y$. Over many examples, it is smallest for the <b>mean</b> of all $y$. So here, too, nobody can win by lying.</p>
<p>A forecast of pieces can never be negative. In K3 a chance had two walls, and we went to the log-odds. Here there is only one wall, at zero, so the logarithm is enough. Let the trees add up there, $\mu = e^F$. Now the wish of each example (K4), against the slope for $F$:</p>
$$-\frac{\partial}{\partial F}\big(e^F - yF\big) = y - e^F = \boxed{\,y - \mu\,}$$
<p>It is <b>happened minus said</b>, for the third time. With squared error, chance and count, it is always the same wish. This is no accident. Each time we asked for the least surprising world, and each time we let the sum live in the place without walls. Only the bend is different, and here it is $\mu$. So a leaf moves by $\frac{\sum (y - \mu)}{\sum \mu}$. You could change your twelve lines of K4 in one minute.</p>
<div data-ask="6"></div>` },
    { id: 'judge', lens: 'data', title: 'The judge who chooses the wrong winner', html: R`
<p>Does this choice matter in practice, or is it only elegant? Let three models compete. They are equal, except for the loss that they learn with:</p>
${tab(['Learned with', 'WAPE', 'All forecasts together'], [['Squared error', '52.1%', '1% too low'], ['Poisson', '49.9%', '5% too low'], ['Absolute error', '<b>49.1%</b>', '<b>25% too low</b>']])}
<p>The WAPE says that you should take the absolute error, because it is the best of the three in the measure that most companies use. But if you do, your shop orders <b>a quarter too little</b>, every month.</p>
<p>You know the reason (S6, K5). The sales of a small product jump, for example 2, 0, 3, 1, 40, 0. The absolute error loves the median, 1.5, while the mean is 7.7. So if you are only judged by the absolute error, the best answer is far too low, for each product, and always in the same direction. In the sum, nothing cancels.</p>
<p>Be the forecaster yourself. First make the absolute error as small as you can. Then read how many pieces you have ordered, and how many the customers want.</p>
<div data-fig="judge"></div>
<p>Nobody has cheated here, because the model has done exactly what it was asked to do. This is the danger of learning machines. They do not misunderstand us, they take us literally.</p>
<p class="key">Never choose between forecasts with the WAPE alone. Look at the bias next to it. A low WAPE with a large bias is a trick, and not a forecast.</p>
<div data-run="2"></div>
<div data-ask="7"></div>` },
    { id: 'teach', lens: 'tech', title: 'Train it', html: R`
<p>Everything is ready: 52,737 examples, 15 columns, answers as ratios, weights, the Poisson loss, and LightGBM from K4. 300 small trees with a learning rate of 0.03. It takes a few seconds, for all 1,000 products together. A thousand ARIMA models with 190 tries each would need more.</p>
<p>Many people would begin only now, with the question of the best settings. How much is there to win? We tried 1,000 deep trees with 63 leaves, and got 50.1%. Other random numbers gave 49.8% and 49.9%. So it does not matter much. Look back at where the large steps came from. <b>One model for all</b> brought the error from 159 to 54. The right columns brought it from 18 to 7 for the whole shop. The right loss brought the orders from a quarter too low to 5%. None of these was a knob. Each of them was a thought about the problem. So think first, and turn knobs last.</p>
<div data-run="3"></div>
<div data-ask="8"></div>` },
    { id: 'drill3', lens: 'math', title: 'Practice: counts and judges', html: '<div data-drills="10-14"></div>' },
    { id: 'race', lens: 'data', title: 'Six tests', html: R`
<p>Now the test, and it must be like life. Six times, we stand at a Monday of 2011 and forecast four weeks. The model learns again each time, with all that is known at that moment.</p>
${tab(['Single products', 'WAPE', 'Bias'], [['The last four weeks again', '55.2%', '−11%'], ['Mean of 8 weeks', '53.4%', '−14%'], ['One line for all', '53.6%', '−12%'], ['Smoothing', '51.8%', '−14%'], ['One set of trees for all', '<b>49.9%</b>', '<b>−5%</b>'], ['Mean of smoothing and trees', '49.7%', '−9%']])}
<p>Trees win, with 49.9 against 51.8, and they are better in five of six tests. But honestly, is this worth the work? You learned many things in five lessons, and you win two points, or 4%, against a formula from the 1950s. Many projects are stopped here, because "artificial intelligence brings nothing."</p>
<p>Look at the sums before you agree. For each test, add up the forecasts of all 1,000 products and compare them with what the shop really sold:</p>
<div data-fig="six"></div>
<p>Look at the test that starts on 12 September. Smoothing says 127,000, because August was calm. The truth is 190,000, because the shops of England order for Christmas. Switch to the trees. They say <b>183,000</b>. They have seen one autumn before, with 1,000 products, and they remember it. Smoothing cannot remember anything. It only follows, some weeks behind.</p>
<p>So the same two sets of forecasts, which differ by 4%, tell two completely different stories about September. How is this possible?</p>
<div data-run="4"></div>
<div data-ask="9"></div>` },
    { id: 'top', lens: 'math', title: 'Why the win hides', html: R`
<p>Measure the same forecasts at three heights:</p>
<div data-fig="levels"></div>
<p>For single products, the trees are 4% better. For the whole shop, their error is <b>less than half</b>. And it is the same forecast, for nothing was calculated anew, only added up.</p>
<p>To understand it, take one error apart. Write the error of product $i$ as $e_i = b + n_i$. $n_i$ is its own noise, $b$ is a mistake that all products share: "autumn is coming, and I do not know it". For one product, $n_i$ is huge and hides $b$. Now add up $N$ products (T5):</p>
$$\text{Var}\Big(\sum_i n_i\Big) = N\sigma^2 \ \text{ grows like } N, \text{ but } \Big(\sum_i b\Big)^2 = N^2 b^2 \ \text{ grows like } N^2$$
<p>Take small numbers. Each product has its own noise of 20 and a common mistake of only 2. For one product you see nothing but noise. For 100 products, the noise of the sum is $20 \cdot \sqrt{100} = 200$, and the common mistake is $2 \cdot 100 = 200$: equally large. For 1,000 products it is 632 against 2,000. A mistake that nobody could see in a single product now rules the whole shop.</p>
<p>You have met this wave before. In S18, it was a tiny correlation that made November too large for the warehouse. In the sum, each product's own noise cancels, and the <b>common</b> mistake remains alone. The trees have hardly less noise, because nobody can forecast noise, but they have a smaller common mistake. And this is only visible from above.</p>
<p>And who stands above? It is the people who plan trucks, workers, warehouse space and money. They do not care about one silk fan, but they care about 60,000 pieces that nobody expected.</p>
<div data-ask="10"></div>` },
    { id: 'who', lens: 'data', title: 'Better for whom?', html: R`
<p>There is a third way to look at the same forecasts, and it is a little uncomfortable. Cut the 1,000 products into groups, and look at the error again:</p>
${tab(['Products', 'Smoothing', 'Trees'], [['Fewer than 5 pieces a week', '<b>88%</b>', '97%'], ['5 to 20', '<b>65%</b>', '67%'], ['20 to 100', '53%', '<b>50%</b>'], ['More than 100', '44%', '<b>40%</b>'], ['On sale for less than 13 weeks', '53%', '<b>50%</b>'], ['Christmas articles', '59%', '<b>54%</b>'], ['Lights and candles', '<b>55%</b>', '58%']])}
<p>The trees win where the money is. We told them to: the weight of each example was its size. For slow products, smoothing has the lower WAPE. But be careful: for slow products the WAPE rewards "too low", as you know. And in fact, only for 47% of the products the trees are closer than smoothing. So for most products, taken one by one, the old formula was nearer to the truth! They win when it counts.</p>
<p>Is it honest to say "4% better"? It is true, and it hides many stories. If a manager asks "is it better?", ask back: for which products, at which height, measured in what? If he is the manager of lights and candles, the answer is no.</p>
<div data-ask="11"></div>` },
    { id: 'drill4', lens: 'math', title: 'Practice: errors that cancel', html: '<div data-drills="15-18"></div>' },
    { id: 'three', lens: 'sc', title: 'Three planners, three truths', html: R`
<p>We have looked at sums from different heights. In a company, the heights are people, and each of them makes a forecast of his own. The buyer forecasts each product. The manager of the family "lights" forecasts all lights. The finance department forecasts the whole company. Three meetings later, somebody adds up (numbers invented):</p>
${tab(['', 'Forecast'], [['Finance: whole company', '<b>100</b>'], ['Lights', '45'], ['Paper', '65'], ['Lights + paper', '<b>110</b>']])}
<p>100 is not 110, so who is right? Finance orders money for 100, while the warehouse gets goods for 110. In August they notice it.</p>
<p>Forecasts that add up are called [[coherent::The forecasts of the parts add up exactly to the forecast of the whole]]. The truth is always coherent. Forecasts that were made apart from each other never are, even if each one is as good as possible. So the gap of 10 is nobody's fault, and it is still not allowed to stay.</p>
<p>The quick solution is that the strongest person wins. But look at what each one knows. Finance looks at a calm line and sees the season clearly. The buyer sees that a new lamp starts well. Both know something. If you let one of them win, you throw the knowledge of the other away. First we look at the two old ways, which do just this, and then for a better one.</p>
<div data-ask="12"></div>` },
    { id: 'up', lens: 'math', title: 'From the bottom', html: R`
<p>The first way is to forecast only the single products, and to <b>add them up</b>. This is called [[bottom-up::Forecast the smallest units and add them up]]. It is coherent by construction. Nothing is lost, each product keeps its own story, and nobody has to negotiate.</p>
<p>What does it cost? You can answer with the formula of the last part. If the errors are independent, they cancel, and the sum is excellent. But if all products share a mistake, it adds up. For our shop with smoothing, bottom-up is 16.7% wrong at the top, and with trees 7.2%. So the question is not whether the forecasts at the bottom are exact, because they never are. The question is whether they are wrong in the same direction.</p>
<p class="key">Bottom-up is good if the bottom is unbiased.</p>
<div data-run="5"></div>
<div data-ask="13"></div>` },
    { id: 'down', lens: 'math', title: 'From the top', html: R`
<p>The second way: forecast only the calm total, and <b>divide</b> it by the shares of the past. If the lamp had 2% of the last 13 weeks, it gets 2%. This is [[top-down::Forecast the total and divide it by the shares of the past]]. Many companies do it, because one good forecast for the whole is easy to make and to discuss.</p>
<p>What does it cost? Let us be generous and give this way our <b>best</b> forecast for the total, the one from the trees. Divide it by the shares of the last 13 weeks: the products are now 55.7% wrong, and not 49.9%. Worse than each simple method of S6. Shares change. In autumn, Christmas articles have much more than their share of summer.</p>
<p>And a better forecast of the total cannot help. Suppose that the total $T$ is forecast perfectly, and the share $p$ of a product really moves to $p + d$. Then its error is $d \cdot T$. It is never right, not even on average. The information is simply not there. It was lost when somebody looked only at the sum, as in R4, where the sum had forgotten which month was meant.</p>
${tab(['', 'Whole', 'Families', 'Products'], [['From the bottom (trees)', '7.2%', '<b>12.9%</b>', '<b>49.9%</b>'], ['From the top (same total)', '7.2%', '16.9%', '55.7%']])}
<div data-ask="14"></div>` },
    { id: 'drill5', lens: 'sc', title: 'Practice: up and down', html: '<div data-drills="19-22"></div>' },
    { id: 'two', lens: 'math', title: 'The best compromise', html: R`
<p>Bottom-up is bad if all share a mistake, and top-down is always bad at the bottom. Is there a way in which everybody gives a little? Back to the planners: finance 100, lights 45, paper 65. The parts are 10 too high, or the whole is 10 too low, or a bit of both. How do you divide these 10?</p>
<p>A fair judge would ask how reliable each one is. In the past, the errors had these variances: total 16, lights 4, paper 20. We look for new numbers $T, A, B$ with $T = A + B$, as near as possible to the old ones, and a step costs more if the forecast was good:</p>
$$\min\ \frac{(T - 100)^2}{16} + \frac{(A - 45)^2}{4} + \frac{(B - 65)^2}{20} \quad \text{with } A + B - T = 0$$
<p>This is a rule with an equals sign, so use a price $\mu$ (T15). The derivatives give $\frac{2(A-45)}{4} = -\mu$, $\frac{2(B-65)}{20} = -\mu$ and $\frac{2(T-100)}{16} = +\mu$. So <b>each number moves in proportion to its variance</b>. Together they must move by the 10, and the sum of all variances is 40. So</p>
$$\boxed{\ \text{each one moves by} \quad \text{gap} \cdot \frac{\text{its variance}}{\text{sum of all variances}}\ }$$
${tab(['', 'Before', 'Variance', 'Moves by', 'After'], [['Total', 100, 16, '+4', '<b>104</b>'], ['Lights', 45, 4, '−1', '<b>44</b>'], ['Paper', 65, 20, '−5', '<b>60</b>']])}
<p>Check it: $44 + 60 = 104$. The manager of lights was good in the past, so he hardly moves, while the one who has often been wrong must give more. This is called [[reconciliation::Change separate forecasts as little as possible, so that they add up. Good forecasts are changed less]].</p>
<p>Test the formula at its ends. If finance were never wrong, its variance is 0, it does not move at all, and the parts carry the whole 10. If nobody knows who is good, take equal variances, and each one moves by a third. So the usual order "fit your numbers to finance" is a special case of this formula. It is right only if finance makes no mistakes.</p>
<div data-fig="agree"></div>
<div data-ask="15"></div>` },
    { id: 'shadow', lens: 'math', title: 'It was a shadow all the time', html: R`
<p>Three numbers can be done by hand. But what about 1,000 products in 8 families? Write it with vectors (T12), and something familiar appears. All 1,009 forecasts stand in one long arrow $\hat y$. The coherent ones are not everywhere in this space. If you know the 1,000 products $b$, all others follow:</p>
$$y = S\,b$$
<p>$S$ is a table of zeros and ones: row "whole shop" has only ones, row "lights" has ones for the lights, and below stands one row for each product. For our small example:</p>
$$\begin{pmatrix} T \\ A \\ B \end{pmatrix} = \begin{pmatrix} 1 & 1 \\ 1 & 0 \\ 0 & 1 \end{pmatrix} \begin{pmatrix} A \\ B \end{pmatrix}$$
<p>So the coherent forecasts are a <b>plane</b> in space, and our $\hat y$ floats next to it. We look for the point of the plane that is nearest. You did this in K1! There, the sales floated next to the plane of all lines, and the best line was the <b>shadow</b>. Same picture, same formula. Only the distances are weighted with $W$, the variances of the errors:</p>
$$\tilde y = S\,\big(S^{\mathsf T} W^{-1} S\big)^{-1} S^{\mathsf T} W^{-1}\,\hat y$$
<p>So reconciliation is a regression. The columns are the products, the "data" are all forecasts, and the coefficients are the agreed forecasts of the products. You need no new theory for it, only the courage to see an old picture in a new place. In 2019, Shanika Wickramasuriya, George Athanasopoulos and Rob Hyndman proved that with the full covariance matrix (T12) of the errors, this is the best that you can do, if the forecasts have no bias. {{mnt}} Remember the last condition.</p>
<div data-run="6"></div>
<div data-ask="16"></div>` },
    { id: 'trips', lens: 'data', title: 'Tourists in Australia', html: R`
<p>Does it help in real life, or does it only make everybody equally unhappy? Researchers like to test this with the trips of Australians in their own country: 76 regions, 8 states and territories, 4 reasons to travel (holiday, visiting, business, other). With all sums, 421 series, 80 quarters. We forecast each one with season and smoothing, eight times one year:</p>
<div data-fig="trips"></div>
<p>Read the figure from the simplest way to the best one. <b>Each alone</b> is good, but the numbers do not add up. <b>From the bottom</b> they do, but the total is wrong by 6.2%, where the total alone has 3.9%. <b>From the top</b>, it is the other way round: 20.9% at the bottom, and not 17.6%. So each of the two old ways pays at one end, as we have seen.</p>
<p><b>Agreed, with correlations</b>, the numbers add up, and at the three lower levels they are <b>better than each forecast alone</b>. This should surprise you. We only wanted peace, and we got better forecasts. Where do they come from? The calm total sees the season clearly. The noisy regions cannot see it in their own data. By making them agree, we let the total teach them.</p>
<p>The price is small: at the top 4.6% and not 3.9%. The noisy ones pull a little at the calm one.</p>
<div data-run="7"></div>
<div data-ask="17"></div>` },
    { id: 'here', lens: 'data', title: 'And in our shop?', html: R`
<p>So let us make them agree in the shop as well. For the whole and for the families we take a separate forecast, the last 8 weeks multiplied with the growth of the same weeks last year. For the products we take the trees. What do you expect after Australia?</p>
${tab(['', 'Whole', 'Families', 'Products'], [['Separate forecasts', '13.3%', '21.6%', '49.9%'], ['Trees, from the bottom', '<b>7.2%</b>', '<b>12.9%</b>', '<b>49.9%</b>'], ['Agreed, by variance', '7.6%', '14.1%', '51.8%']])}
<p>It does <b>not</b> help, and it even makes the products worse. Is the theorem wrong? Look at the first line, at the whole. In Australia, the total was the best forecaster, so it had something to teach. Here, the sum of the trees is already better than the separate forecast at the top. The trees see the season of all products, because they have learned from all of them together. If you mix good wine with bad wine, you get less good wine.</p>
<p>So the rule: agreement is worth something if different levels <b>know different things</b>. When finance knows about a new large customer, or the family manager about a promotion, this knowledge must come in, and then this formula spreads it fairly. But it cannot make knowledge from nothing.</p>
<div data-ask="18"></div>` },
    { id: 'drill6', lens: 'math', title: 'Practice: make them agree', html: '<div data-drills="23-27"></div>' },
    { id: 'monday', lens: 'tech', title: 'Seven o\'clock in the morning', html: R`
<p>We have a good forecast for six Mondays of the past. The shop needs one for every Monday of the future. A forecast that runs once is an analysis. A forecast that runs every week is a system, and most of what can go wrong now has nothing to do with trees. This is its week:</p>
<ol><li><b>Get</b> the sales of last week. Count the rows. Is a week missing? Are there negative numbers? (D4, D6)</li>
<li><b>Make</b> the table, with the same program that made the examples. Two programs for the same columns are the most common reason for silent mistakes.</li>
<li><b>Forecast</b> 1,000 products. This takes a second.</li>
<li><b>Compare</b> with smoothing. If both are far apart, show it to a human.</li>
<li><b>Measure</b> the forecast of four weeks ago: error, bias, at three heights.</li>
<li><b>Order.</b></li></ol>
<p>Which step is the most dangerous? The second one, because it fails silently. If the columns are calculated in one way for learning and in another way on Monday, nothing stops. The forecasts are only a little worse, and nobody knows why.</p>
<p>How often must the model learn again? We trained it once in June and used it until December, with 50.2%. Trained again every four weeks, it has 49.9%. So once a month is more than enough. Checking the data every Monday is much more important than training every Monday.</p>
<p>And keep smoothing alive in the background. It has lost the race, and it is your spare wheel. If the model fails at seven o'clock, the shop still orders at eight.</p>
<div data-ask="19"></div>` },
    { id: 'eyes', lens: 'sc', title: 'Fifty products for human eyes', html: R`
<p>Step four said "show it to a human". Nobody can look at 1,000 forecasts, but everybody can look at 50. Which ones should these be?</p>
<p>Not the ones with the largest error in percent. A cabinet that sells 1 and not 0 is infinitely wrong, and nobody cares. Take <b>pieces times price</b>: where do trees and smoothing disagree by the most money? Two methods that think in different ways disagree when something unusual happens, and this is the place for a human. In the week of 7 November, 50 of the 1,000 products hold 38% of all disagreement. On top of the list:</p>
${tab(['Product', 'Smoothing', 'Trees', 'Really sold'], [['Vintage blue kitchen cabinet, 295 pounds', '0', '5', '0'], ['Paper chain kit, vintage Christmas', '1,517', '2,064', '<b>3,514</b>'], ['Hot water bottle "tea and sympathy"', '776', '1,030', '<b>1,777</b>'], ['Doormat "keep calm and come in"', '879', '979', '637']])}
<p>Look at the list like a buyer. The cabinet costs 295 pounds: do not order five because of a formula. The paper chain sold like this last year as well, and it is a cold autumn: hot water bottles! A human sees in one second what no model knows, because he knows what a hot water bottle is <b>for</b>. And you know from S6 how people should correct: seldom, with a reason, and with a record.</p>
<div data-run="8"></div>
<div data-ask="20"></div>` },
    { id: 'm5', lens: 'sc', title: 'What the largest competition teaches', html: R`
<p>We have learned from one gift shop. Is it typical? In S6 you read about the M5 competition, with 42,840 series of Walmart and 5,507 teams. The winner was 22% better than the best simple benchmark. At that time it was only a result, but now you can understand <b>how</b> it was possible. {{m5,fwt}}</p>
<p>The best teams trained few models on thousands of products together, and not one for each. These were <b>global models</b>. Most of them used <b>trees</b> with gradient boosting, mainly LightGBM. Researchers of Amazon wrote that this surprised them, because they had expected neural networks. The winner taught them with <b>a loss for counts</b>, a relative of the Poisson loss. He took the <b>mean</b> of several models that saw the data in different groups: by store, by department. And things that are known in advance, such as <b>prices and holidays</b>, were given as columns.</p>
<p>You have used all five in this lesson, except that we had no holidays. And a sixth one from the same paper: the win was large at the top and small at the bottom. For single products in single stores, it was only a few percent. You found the same with 1,000 products of a gift shop, and you can prove why.</p>
<p>Why were they 22% better, and we only 4% at the product level? They had five years, 3,049 products in ten stores, prices and holidays. And their judge looked at all 12 heights at once.</p>
<div data-ask="21"></div>` },
    { id: 'report', lens: 'sc', title: 'Three letters', html: R`
<p>You get three letters with three numbers that are correct: 4%, 49.1% and 115,000. What does each of them hide?</p>
<p>The managing director has read your report: "Only 4% better than smoothing? Then I stop the project."</p>
<div data-essay="0"></div>
<p>A colleague is proud: "I changed the loss to the absolute error. The WAPE is now 49.1%, while yours has 49.9%. So we should take my model."</p>
<div data-essay="1"></div>
<p>Finance forecasts 100,000 pieces for next month, but your products add up to 115,000. The boss says: "Make your numbers fit to finance until noon."</p>
<div data-essay="2"></div>` },
    { id: 'drill7', lens: 'sc', title: 'Practice: a Monday', html: '<div data-drills="28-31"></div>' }],
  mine: [[R`Explain it`, R`Explain why one common model for 1,000 different products can be better than 1,000 own ones, although it is not exactly right for any of them. Use the words "accidents" and "rule".`], [R`Use it`, R`Think of two people who give you different numbers for the same thing, such as the time that a trip takes. How good was each of them in the past? Divide the difference between them by the rule of this lesson.`], [R`Doubt it`, R`A new forecast is 4% better for single products. Before you say "not worth it", at which height and in which unit do you look, and what could you find there?`]],
  asks: [
    { q: 'Why does a regression for one single product fail here?', opts: [['9 numbers from about 60 noisy examples: it learns accidents', 'High variance. Smoothing has almost nothing to learn, and is safer.'], ['Regression cannot forecast', 'The same regression works well for all products together.'], ['The product has no season', 'It has, but this is not the reason.']] },
    { q: 'A global model has the same 9 numbers for all. Do all products get the same forecast?', opts: [['No. The same rule, but each product puts in its own past', 'Like one cooking recipe with different vegetables.'], ['Yes, the mean of all', 'Then it would be useless.'], ['Yes, but only within a family', 'The family is just another column.']] },
    { q: 'A new product has 2 weeks of sales, an old one has 200. Which one is pulled more to the common estimate?', opts: [['The new one', 'λ/(n + λ) is large if n is small.'], ['The old one', 'It has enough data to speak for itself.'], ['Both the same', 'The pull depends on n.']] },
    { q: 'Today is after week 90, and you forecast 4 weeks ahead. From which week is the last example that you may use?', opts: [['Week 86', '86 + 4 = 90. Its answer has just been completed.'], ['Week 90', 'Its answer is what you want to know.'], ['Week 89', 'Three of its four weeks lie in the future.']] },
    { q: 'You want to use "sales of the competitor in the same four weeks" as a column. What do you check?', opts: [['If I will know it on Monday, when I forecast', 'A column that comes too late is a leak.'], ['If it is important in the training', 'It will look very important. That is the danger.'], ['If it has large numbers', 'Trees do not care.']] },
    { q: 'Usual size 50 pieces a week. The model says the ratio 1.2 for four weeks. How many pieces?', opts: [['240', '1.2 · 4 · 50.'], ['60', 'This is one week.'], ['4.8', 'You forgot the size.']] },
    { q: 'What is the wish of an example with the Poisson loss, if 8 pieces were expected and 11 came?', opts: [['+3', 'Happened minus said, again.'], ['+3/8', 'The bend comes later, for the whole leaf.'], ['11 · ln 8', 'This is a part of the loss.']] },
    { q: 'Two forecasts: A has a WAPE of 49% and is 25% too low in sum. B has 50% and is 5% too low. Which one do you use for orders?', opts: [['B', 'One point of WAPE is nothing against a quarter of all goods.'], ['A', 'The shelves will be empty.'], ['It does not matter', 'It matters for a quarter of the sales.']] },
    { q: 'You have one free afternoon for the model. What do you do?', opts: [['Test a new column that could be known in advance, such as promotions', 'Information brings more than knobs.'], ['Try 200 combinations of the number of leaves', 'You saw it: 49.9 becomes 49.8.'], ['Change the random numbers until it is better', 'This is only luck.']] },
    { q: 'Why does smoothing miss September?', opts: [['It only knows the last weeks, and August was calm', 'It has no idea that a year has seasons.'], ['α was too small', 'With a larger α it would react faster, but still too late.'], ['The data are wrong', 'They are fine. Christmas comes every year.']] },
    { q: 'Forecasts of 400 products are each 5% too low, plus large own noise. What do you see in the sum?', opts: [['Almost exactly 5% too low', 'The noise cancels. The common mistake stays.'], ['Nothing, it cancels', 'Only the independent parts do.'], ['A huge error, 400 times 5%', 'In percent, it stays 5%.']] },
    { q: 'Only 47% of the products are forecast better by the trees. Are they worse?', opts: [['Not for the money: they are better for the large ones', 'Each product has one vote here, but not the same weight in the shop.'], ['Yes, the majority decides', 'A cabinet that sells one piece counts like a million gliders.'], ['The number must be wrong', 'It is right, and it is no contradiction.']] },
    { q: 'Why do separate forecasts not add up, even if everybody works well?', opts: [['Everybody has other information and other errors', 'Only the truth is coherent by itself.'], ['Somebody calculated wrongly', 'All sums can be right.'], ['Because of rounding', 'This would be one or two pieces.']] },
    { q: 'When is bottom-up dangerous?', opts: [['If all products share a mistake', 'It adds up without any mercy.'], ['If there are many products', 'Many products cancel their own noise. This is good.'], ['If the products are noisy but unbiased', 'Then it is at its best.']] },
    { q: 'Finance has a perfect forecast for the total. You divide it by the shares of summer. What about November?', opts: [['The Christmas articles are far too low', 'Their share has changed, and the total cannot tell you.'], ['Everything is right, because the total is right', 'The sum is right. The products are not.'], ['Only slow products are wrong', 'All products whose share moves are wrong.']] },
    { q: 'Total: variance 10. Part A: variance 90. The gap is 20. Who moves more?', opts: [['A, nine times as far', 'It was less reliable in the past.'], ['The total', 'It is the reliable one.'], ['Both 10', 'Only with equal variances.']] },
    { q: 'What is the matrix S?', opts: [['It says which products belong to which sum', 'Zeros and ones.'], ['The variances of the errors', 'This is W.'], ['The forecasts of the products', 'This is b.']] },
    { q: 'Why does the agreement make the forecasts of single regions better?', opts: [['The calm sums carry information about season and trend', 'What the noise hides in one region is visible in the sum.'], ['Because the regions are changed at random', 'They are moved by a rule.'], ['Because it has more parameters', 'It has none that are learned from the answers.']] },
    { q: 'All levels use the same trees, and the products are simply added up. What does reconciliation change?', opts: [['Nothing', 'The numbers already add up. There is no gap.'], ['It makes them better', 'There is no second opinion that could help.'], ['It makes them worse', 'It leaves them alone.']] },
    { q: 'Which part of the Monday program do you test most carefully?', opts: [['The arrival of the data', 'A missing week looks like the end of all demand.'], ['The color of the report', 'Nice, but nobody orders the wrong goods because of it.'], ['The number of trees', 'It hardly matters.']] },
    { q: 'Which product does a human look at first?', opts: [['The one where two methods disagree by the most money', 'There, attention can earn something.'], ['The one with the largest error in percent', 'It is often a product that sells one piece.'], ['The first one in the alphabet', 'Many people do it without knowing.']] },
    { q: 'What did the best teams of M5 have in common?', opts: [['Global models with trees, and means of several models', 'And columns that are known in advance.'], ['One ARIMA model for each series', 'This was one of the simple benchmarks.'], ['A secret neural network', 'Trees won most of the top places.']] }],
  essays: [
    { q: 'Answer the managing director. Where is the win, and what is it worth?', min: 60, answer: 'Dear Mr. Director, the 4% are true, but they are the smaller half of the result. They are the error for each single product, and there chance rules, for every method. Please look at the sum of all products. There, smoothing was wrong by 16.7% on average, and the new model by 7.2%, less than half. The best example is the order of 12 September. The old method said 127,000 pieces for four weeks, because August was calm. The new one said 183,000, because it remembers the last autumn. 190,000 were sold. With the old method, we would have had 63,000 pieces too few at the beginning of the best season of the year. The warehouse, the people and the trucks are planned with these sums. My proposal: we run both methods next to each other until Christmas. Every four weeks, I send you one line with the two errors for the whole shop. If the new one is not clearly better, we stop.', points: ['Says that the win is at the level of the whole shop: 7.2% against 16.7%', 'Uses the example of September with pieces', 'Proposes a cheap and fair way to decide'] },
    { q: 'Answer your colleague in a friendly way. What does the number not show?', min: 50, answer: 'Dear colleague, your number is right, and it is a good example of a trap. The WAPE is lowest if you forecast the median and not the mean. Our products jump: many weeks with 0 or 2 pieces, and sometimes 40. The median of such a product is far below the mean. So your model is a little too low for nearly every product. For one product, you do not see it. But add up all 1,000: your model says 25% less than what was really sold, mine 5% less. If the shop orders with your model, a quarter of the goods is missing. Please try this: calculate the bias next to the WAPE, and also the error for the whole shop. Then we choose the model together, before we look at the test. By the way, if somebody needs a forecast that is right in half of the cases, for example for the promise of a delivery time, yours is the right one.', points: ['Explains that the absolute error rewards the median', 'Gives the bias: 25% too low', 'Proposes a second judge instead of only criticizing'] },
    { q: 'Answer the boss before noon. What do you do with 100,000 and 115,000?', min: 60, answer: 'Dear boss, I can make the numbers fit, but not by simply cutting my 1,000 products by 13%. Both forecasts know something. Finance sees the calm line of the whole company. My products see that the Christmas articles already grow. So I looked at how wrong both were in the past. In the last twelve months, the typical error of finance was 9,000 pieces, and the one of my sum 6,000. The squares are 81 and 36. So the difference of 15,000 is divided in this proportion: finance goes up by about 10,400, and my sum goes down by about 4,600. The agreed number is about 110,400. Inside my products, those with uncertain forecasts give more than those with safe ones. You get the list at eleven. One question to finance would be worth more than all formulas: do you know something that I do not know, for example that a large customer leaves? Then we should put this into the forecast, and not only into the sum.', points: ['Does not simply cut everything by the same percentage', 'Divides the gap by the reliability of both sides', 'Asks which information is behind the other number'] }],
  runs: [
    { files: 1, wait: 60, task: 'A thousand regressions against one. The program collects the sums for each product: <code>XX</code> (9 × 9) and <code>Xy</code> (9 numbers). Solve the equations for each product, and for all together.', start: IMP + R`from many import *

cols = ["last 1", "last 2", "last 4", "last 8", "last 13", "last 26", "weeks with sales", "family grows"]
view = lambda t: np.c_[np.ones(1000), table(t)[cols].fillna(1)]
XX, Xy = np.zeros((1000, 9, 9)), np.zeros((1000, 9))
for t in range(13, 77):                                        # the last complete example after 80 weeks
    x, y, weight = view(t), answer(t) / 4 / scale(t), (first < t) * scale(t)     # large products count more
    XX += np.einsum("ni,nj,n->nij", x, x, weight)
    Xy += x * (y * weight)[:, None]

def test(w):
    F = [np.maximum(0, (view(t) * w).sum(axis=1)) * 4 * scale(t) for t in range(80, 104, 4)]
    return wape(np.array(F), np.array([answer(t) for t in range(80, 104, 4)]))

brake = (XX[:, 0, 0] / 60 + 1)[:, None, None] * np.eye(9)       # a small ridge, in the size of each product
own = np.linalg.solve(XX + brake, Xy[:, :, None])[:, :, 0]       # one line for each product
one =                                                          # the same equations, summed over all products
pulled = np.linalg.solve(XX + 1000 * brake, Xy[:, :, None] + 1000 * brake @ one[:, None])[:, :, 0]
print(f"1,000 own regressions {test(own):.1%},  one for all {test(one):.1%},  own, but pulled to the common one {test(pulled):.1%}")
print(f"smoothing {wape(np.array([smooth(t) for t in range(80, 104, 4)]), np.array([answer(t) for t in range(80, 104, 4)])):.1%}")`, check: R`
assert np.shape(one) == (9,) and test(one) < .56, "Solve with the sum of XX over the products (axis=0) and the sum of Xy"`, hint: '<code>np.linalg.solve(XX.sum(axis=0) + np.eye(9), Xy.sum(axis=0))</code>', answer: IMP + R`from many import *

cols = ["last 1", "last 2", "last 4", "last 8", "last 13", "last 26", "weeks with sales", "family grows"]
view = lambda t: np.c_[np.ones(1000), table(t)[cols].fillna(1)]
XX, Xy = np.zeros((1000, 9, 9)), np.zeros((1000, 9))
for t in range(13, 77):                                        # the last complete example after 80 weeks
    x, y, weight = view(t), answer(t) / 4 / scale(t), (first < t) * scale(t)     # large products count more
    XX += np.einsum("ni,nj,n->nij", x, x, weight)
    Xy += x * (y * weight)[:, None]

def test(w):
    F = [np.maximum(0, (view(t) * w).sum(axis=1)) * 4 * scale(t) for t in range(80, 104, 4)]
    return wape(np.array(F), np.array([answer(t) for t in range(80, 104, 4)]))

brake = (XX[:, 0, 0] / 60 + 1)[:, None, None] * np.eye(9)       # a small ridge, in the size of each product
own = np.linalg.solve(XX + brake, Xy[:, :, None])[:, :, 0]       # one line for each product
one = np.linalg.solve(XX.sum(axis=0) + np.eye(9), Xy.sum(axis=0))    # the same equations, summed over all products
pulled = np.linalg.solve(XX + 1000 * brake, Xy[:, :, None] + 1000 * brake @ one[:, None])[:, :, 0]
print(f"1,000 own regressions {test(own):.1%},  one for all {test(one):.1%},  own, but pulled to the common one {test(pulled):.1%}")
print(f"smoothing {wape(np.array([smooth(t) for t in range(80, 104, 4)]), np.array([answer(t) for t in range(80, 104, 4)])):.1%}")`, done: 'The same equations of T13, once for each product and once for the sum. The sum of the equations is the global model. (Here all six tests use the numbers of June. In the text, they were learned again each time.)' },
    { files: 1, task: 'Collect the examples. Which weeks <code>u</code> may you use, if <code>t</code> weeks are known? The first one is 13. Then look at three examples of the glider.', start: IMP + R`from many import *

def allowed(t):
    return range(13,       )                                   # the answer of week u is complete after week u + 4

t = 80
count = sum((first < u).sum() for u in allowed(t))
print("last week with an example:", max(allowed(t)), " examples:", count)

i = shop.index[shop["name"].str.contains("Glider")][0]
for u in (20, 50, max(allowed(t))):
    x = table(u).iloc[i]
    print(f"after week {u}: scale {scale(u)[i]:.0f}, last 4 weeks {x['last 4']:.2f}, same weeks last year {x['same weeks last year']:.2f}, answer {answer(u)[i] / 4 / scale(u)[i]:.2f}")`, check: R`
assert max(allowed(80)) == 76 and min(allowed(80)) == 13 and max(allowed(100)) == 96, "u + 4 must not be larger than t. Python's range stops one before its end"`, hint: '<code>range(13, t - 3)</code>', answer: IMP + R`from many import *

def allowed(t):
    return range(13, t - 3)                                    # the answer of week u is complete after week u + 4

t = 80
count = sum((first < u).sum() for u in allowed(t))
print("last week with an example:", max(allowed(t)), " examples:", count)

i = shop.index[shop["name"].str.contains("Glider")][0]
for u in (20, 50, max(allowed(t))):
    x = table(u).iloc[i]
    print(f"after week {u}: scale {scale(u)[i]:.0f}, last 4 weeks {x['last 4']:.2f}, same weeks last year {x['same weeks last year']:.2f}, answer {answer(u)[i] / 4 / scale(u)[i]:.2f}")`, done: '52,737 examples from 80 weeks. One wrong number in this line, t − 2 and not t − 3, and all your tests are too good.' },
    { task: 'Which single number is the best forecast for a product that sells 2, 0, 3, 1, 40, 0? Ask three judges. Write the Poisson loss.', start: IMP + R`
y = np.array([2, 0, 3, 1, 40, 0])
m = np.arange(0.1, 20, 0.1)[:, None]                           # all candidates

absolute = abs(y - m).mean(axis=1)
squared = ((y - m) ** 2).mean(axis=1)
poisson =

for name, loss in (("absolute", absolute), ("squared", squared), ("Poisson", poisson)):
    print(f"{name:9} best forecast {m[loss.argmin(), 0]:.1f}")
print("mean", y.mean().round(2), " median", np.median(y))`, check: R`
assert abs(m[poisson.argmin(), 0] - 7.7) < .06, "m minus y times ln(m), and the mean over the six weeks"`, hint: '<code>(m - y * np.log(m)).mean(axis=1)</code>', answer: IMP + R`
y = np.array([2, 0, 3, 1, 40, 0])
m = np.arange(0.1, 20, 0.1)[:, None]                           # all candidates

absolute = abs(y - m).mean(axis=1)
squared = ((y - m) ** 2).mean(axis=1)
poisson = (m - y * np.log(m)).mean(axis=1)

for name, loss in (("absolute", absolute), ("squared", squared), ("Poisson", poisson)):
    print(f"{name:9} best forecast {m[loss.argmin(), 0]:.1f}")
print("mean", y.mean().round(2), " median", np.median(y))`, done: 'For the absolute error, every number from 1 to 2 is equally good. But six weeks need 46 pieces, and with this judge you would order 6 to 12.' },
    { files: 1, wait: 180, task: 'Train the global model in June (after 80 weeks), and use it until December. The trees say a ratio. Turn it back into pieces. (The first start loads LightGBM, this takes a while.)', start: IMP + R`from lightgbm import LGBMRegressor
from many import *

X, y, weight = lessons(80)
print("examples and columns:", X.shape)
model = LGBMRegressor(objective="poisson", n_estimators=300, learning_rate=0.03, num_leaves=15, min_child_samples=100, colsample_bytree=0.7, verbose=-1)
model.fit(X, y, sample_weight=weight)

F, S, T = [], [], []
for t in range(80, 104, 4):
    ratio = model.predict(table(t))
    pieces =
    F.append(pieces); S.append(smooth(t)); T.append(answer(t))
    print(f"after week {t}: trees {pieces.sum():9,.0f}   smoothing {smooth(t).sum():9,.0f}   truth {answer(t).sum():9,.0f}")
F, S, T = map(np.array, (F, S, T))
print(f"single products: trees {wape(F, T):.1%}, smoothing {wape(S, T):.1%}")
print(f"the whole shop:  trees {wape(F.sum(axis=1), T.sum(axis=1)):.1%}, smoothing {wape(S.sum(axis=1), T.sum(axis=1)):.1%}")`, check: R`
assert abs(wape(F, T) - .502) < .008, f"{wape(F, T):.3f}. The ratio times 4 weeks times the scale at week t"`, hint: '<code>ratio * 4 * scale(t)</code>', answer: IMP + R`from lightgbm import LGBMRegressor
from many import *

X, y, weight = lessons(80)
print("examples and columns:", X.shape)
model = LGBMRegressor(objective="poisson", n_estimators=300, learning_rate=0.03, num_leaves=15, min_child_samples=100, colsample_bytree=0.7, verbose=-1)
model.fit(X, y, sample_weight=weight)

F, S, T = [], [], []
for t in range(80, 104, 4):
    ratio = model.predict(table(t))
    pieces = ratio * 4 * scale(t)
    F.append(pieces); S.append(smooth(t)); T.append(answer(t))
    print(f"after week {t}: trees {pieces.sum():9,.0f}   smoothing {smooth(t).sum():9,.0f}   truth {answer(t).sum():9,.0f}")
F, S, T = map(np.array, (F, S, T))
print(f"single products: trees {wape(F, T):.1%}, smoothing {wape(S, T):.1%}")
print(f"the whole shop:  trees {wape(F.sum(axis=1), T.sum(axis=1)):.1%}, smoothing {wape(S.sum(axis=1), T.sum(axis=1)):.1%}")`, done: 'Look at the line "after week 92". Trained in June, it knew in September what was coming.' },
    { files: 1, wait: 240, task: 'Now train with three different losses. For each one, calculate the <b>bias</b>: the sum of all forecasts minus the sum of the truth, as a part of the truth.', start: IMP + R`from lightgbm import LGBMRegressor
from many import *

X, y, weight = lessons(80)
weeks = range(80, 104, 4)
T = np.array([answer(t) for t in weeks])
bias = {}
for loss in ("l1", "l2", "poisson"):
    m = LGBMRegressor(objective=loss, n_estimators=300, learning_rate=0.03, num_leaves=15, min_child_samples=100, colsample_bytree=0.7, verbose=-1)
    m.fit(X, y, sample_weight=weight)
    F = np.array([np.maximum(0, m.predict(table(t))) * 4 * scale(t) for t in weeks])
    bias[loss] =
    print(f"{loss:8} WAPE {wape(F, T):.1%}   bias {bias[loss]:+.1%}   the whole shop {wape(F.sum(axis=1), T.sum(axis=1)):.1%}")`, check: R`
assert abs(bias["l1"] + .259) < .02 and abs(bias["poisson"] + .067) < .02, "(sum of F minus sum of T) divided by the sum of T"`, hint: '<code>(F - T).sum() / T.sum()</code>', answer: IMP + R`from lightgbm import LGBMRegressor
from many import *

X, y, weight = lessons(80)
weeks = range(80, 104, 4)
T = np.array([answer(t) for t in weeks])
bias = {}
for loss in ("l1", "l2", "poisson"):
    m = LGBMRegressor(objective=loss, n_estimators=300, learning_rate=0.03, num_leaves=15, min_child_samples=100, colsample_bytree=0.7, verbose=-1)
    m.fit(X, y, sample_weight=weight)
    F = np.array([np.maximum(0, m.predict(table(t))) * 4 * scale(t) for t in weeks])
    bias[loss] = (F - T).sum() / T.sum()
    print(f"{loss:8} WAPE {wape(F, T):.1%}   bias {bias[loss]:+.1%}   the whole shop {wape(F.sum(axis=1), T.sum(axis=1)):.1%}")`, done: 'l1 is the absolute error, l2 the squared one. The best WAPE and the worst shop are in the same line. (The numbers differ a little from the table, because here the model learns only once.)' },
    { files: 1, task: 'Up and down with smoothing and with the shares of the last 13 weeks. <code>down</code>: the forecast of the total, divided by the shares.', start: IMP + R`from many import *

def families(x):
    return np.bincount(number, x)

rows = []
for t in range(80, 104, 4):
    truth, up = answer(t), smooth(t)                           # up: a forecast for each product
    share = window(t - 13, t) / window(t - 13, t).sum()
    down =
    for name, f in (("from the bottom", up), ("from the top", down)):
        rows.append([name, abs(f.sum() - truth.sum()), abs(families(f) - families(truth)).sum(), abs(f - truth).sum(), truth.sum()])
r = pd.DataFrame(rows, columns=["way", "whole", "families", "products", "pieces"]).groupby("way").sum()
print((100 * r.div(r.pieces, axis=0)).round(1).iloc[:, :3])`, check: R`
assert abs(down.sum() - up.sum()) < 1e-6 and abs(down - share * up.sum()).max() < 1e-6, "The sum of all forecasts, times the share of each product"`, hint: '<code>up.sum() * share</code>', answer: IMP + R`from many import *

def families(x):
    return np.bincount(number, x)

rows = []
for t in range(80, 104, 4):
    truth, up = answer(t), smooth(t)                           # up: a forecast for each product
    share = window(t - 13, t) / window(t - 13, t).sum()
    down = up.sum() * share
    for name, f in (("from the bottom", up), ("from the top", down)):
        rows.append([name, abs(f.sum() - truth.sum()), abs(families(f) - families(truth)).sum(), abs(f - truth).sum(), truth.sum()])
r = pd.DataFrame(rows, columns=["way", "whole", "families", "products", "pieces"]).groupby("way").sum()
print((100 * r.div(r.pieces, axis=0)).round(1).iloc[:, :3])`, done: 'The same total, so the same error at the top. Below, the shares of the past are the poorer guide.' },
    { task: 'The three planners with matrices. Write the shadow formula, and compare it with the simple rule: gap times variance, divided by the sum.', start: IMP + R`
S = np.array([[1, 1],                                          # total = lights + paper
              [1, 0],
              [0, 1]])
said = np.array([100, 45, 65])
variance = np.array([16, 4, 20])
Wi = np.diag(1 / variance)                                     # the inverse of W

parts =                                                        # the agreed forecasts for lights and paper
agreed = S @ parts
print("total, lights, paper:", agreed.round(3))

gap = 45 + 65 - 100
print("by the simple rule:  ", said + gap * np.array([1, -1, -1]) * variance / variance.sum())`, check: R`
assert np.allclose(agreed, [104, 44, 60]), "Solve (S' Wi S) parts = S' Wi said"`, hint: '<code>np.linalg.solve(S.T @ Wi @ S, S.T @ Wi @ said)</code>', answer: IMP + R`
S = np.array([[1, 1],                                          # total = lights + paper
              [1, 0],
              [0, 1]])
said = np.array([100, 45, 65])
variance = np.array([16, 4, 20])
Wi = np.diag(1 / variance)                                     # the inverse of W

parts = np.linalg.solve(S.T @ Wi @ S, S.T @ Wi @ said)         # the agreed forecasts for lights and paper
agreed = S @ parts
print("total, lights, paper:", agreed.round(3))

gap = 45 + 65 - 100
print("by the simple rule:  ", said + gap * np.array([1, -1, -1]) * variance / variance.sum())`, done: 'It is the weighted regression of K1, with forecasts as data. The matrix does not care if there are 3 numbers or 1,009.' },
    { files: 1, wait: 60, task: '421 forecasts for Australia. <code>errors</code> are the past errors of each series, one quarter ahead. Give the formula the variances, and later the covariances.', start: IMP + R`from sums import *

A = S @ Y                                                      # all 421 series, 80 quarters
def agree(F, W):
    Wi = np.linalg.inv(W)
    return S @ np.linalg.solve(S.T @ Wi @ S, S.T @ Wi @ F)

rows = []
for n in range(48, 80, 4):                                     # eight tests, one year each
    F, errors = forecast(A[:, :n])
    truth, low = A[:, n:n + 4], at["single series"]
    C = np.cov(errors)
    V =                                                        # only the variances: a matrix with C's diagonal, and zeros elsewhere
    ways = {"each alone": F, "from the bottom": S @ F[low], "agreed, variances": agree(F, V), "agreed, covariances": agree(F, (C + V) / 2)}
    for name, G in ways.items():
        rows.append([name] + [abs(G[s] - truth[s]).sum() / truth[s].sum() for s in at.values()])
r = pd.DataFrame(rows, columns=["way", *at]).groupby("way", sort=False).mean()
print((100 * r).round(2).to_string())`, check: R`
assert V.shape == C.shape and np.allclose(np.diag(V), np.diag(C)) and abs(V).sum() - abs(np.diag(V)).sum() < 1e-9, "np.diag takes the diagonal out, and np.diag of a list makes a matrix again"`, hint: '<code>np.diag(np.diag(C))</code>', answer: IMP + R`from sums import *

A = S @ Y                                                      # all 421 series, 80 quarters
def agree(F, W):
    Wi = np.linalg.inv(W)
    return S @ np.linalg.solve(S.T @ Wi @ S, S.T @ Wi @ F)

rows = []
for n in range(48, 80, 4):                                     # eight tests, one year each
    F, errors = forecast(A[:, :n])
    truth, low = A[:, n:n + 4], at["single series"]
    C = np.cov(errors)
    V = np.diag(np.diag(C))                                    # only the variances: a matrix with C's diagonal, and zeros elsewhere
    ways = {"each alone": F, "from the bottom": S @ F[low], "agreed, variances": agree(F, V), "agreed, covariances": agree(F, (C + V) / 2)}
    for name, G in ways.items():
        rows.append([name] + [abs(G[s] - truth[s]).sum() / truth[s].sum() for s in at.values()])
r = pd.DataFrame(rows, columns=["way", *at]).groupby("way", sort=False).mean()
print((100 * r).round(2).to_string())`, done: '421 covariances from 44 errors cannot be measured well. So the program takes the middle between C and its diagonal. This is a pull again, as in Part 1.' },
    { files: 1, wait: 180, task: 'It is Monday, 7 November 2011. Make the list for human eyes: where do trees and smoothing disagree by the most <b>money</b>?', start: IMP + R`from lightgbm import LGBMRegressor
from many import *

t = 100
X, y, weight = lessons(t)
m = LGBMRegressor(objective="poisson", n_estimators=300, learning_rate=0.03, num_leaves=15, min_child_samples=100, colsample_bytree=0.7, verbose=-1).fit(X, y, sample_weight=weight)
shop["trees"] = m.predict(table(t)) * 4 * scale(t)
shop["smoothing"] = smooth(t)

shop["money"] =

look = shop.sort_values("money", ascending=False).head(10)
print(look[["name", "price", "smoothing", "trees", "money"]].round(0).to_string(index=False))
print("share of the first 50 of 1,000:", (shop.money.nlargest(50).sum() / shop.money.sum()).round(3))
print("\nfour weeks later:", answer(t)[look.index].astype(int).tolist())`, check: R`
assert abs(shop.money - (shop.trees - shop.smoothing).abs() * shop.price).max() < 1e-6, "The absolute difference in pieces, times the price"`, hint: '<code>(shop.trees - shop.smoothing).abs() * shop.price</code>', answer: IMP + R`from lightgbm import LGBMRegressor
from many import *

t = 100
X, y, weight = lessons(t)
m = LGBMRegressor(objective="poisson", n_estimators=300, learning_rate=0.03, num_leaves=15, min_child_samples=100, colsample_bytree=0.7, verbose=-1).fit(X, y, sample_weight=weight)
shop["trees"] = m.predict(table(t)) * 4 * scale(t)
shop["smoothing"] = smooth(t)

shop["money"] = (shop.trees - shop.smoothing).abs() * shop.price

look = shop.sort_values("money", ascending=False).head(10)
print(look[["name", "price", "smoothing", "trees", "money"]].round(0).to_string(index=False))
print("share of the first 50 of 1,000:", (shop.money.nlargest(50).sum() / shop.money.sum()).round(3))
print("\nfour weeks later:", answer(t)[look.index].astype(int).tolist())`, done: 'Ten lines that a person can read with a coffee. In most of them, common sense has something to add.' }],
  drills: [
    /* Part 1: 0-4 */
    { s: 'Examples for each number', make: r => { const p = r.int(2, 90) * 10, n = r.int(20, 150), k = r.int(3, 20); return { q: `${p} products have ${n} examples each. A regression has ${k} numbers to learn. How many times as many examples has each number in one model for all, compared with an own model for each product?`, num: p, tol: .01, hint: 'Own: examples / numbers. For all: all examples / the same numbers.', steps: [`Own: $${n} / ${k} = ${plain(n / k, 2)}$`, `For all: $${p * n} / ${k} = ${plain(p * n / k, 1)}$`, `Factor: ${p}`] }; } },
    { s: 'Pulled to the family', make: r => { const n = r.int(1, 60), l = r.int(2, 60), a = r.int(5, 200), b = r.int(5, 200), v = (n * a + l * b) / (n + l); return { q: `A product has sold ${a} pieces a week on average, in ${n} ${n === 1 ? 'week' : 'weeks'}. Similar products sell ${b}. With λ = ${l}, what is the pulled estimate?`, num: v, tol: .06, hint: 'n/(n + λ) · own mean + λ/(n + λ) · common mean', steps: [`$\\frac{${n}}{${n + l}} \\cdot ${a} + \\frac{${l}}{${n + l}} \\cdot ${b} = ${plain(v, 2)}$`] }; } },
    { s: 'When does it speak for itself?', make: r => { const l = r.int(3, 80), p = r.pick([50, 60, 70, 75, 80, 90, 95]), v = l * p / (100 - p); return { q: `λ = ${l}. After how many weeks does the own mean of a new product have a weight of at least ${p}%? (Round up.)`, num: Math.ceil(v - 1e-9), tol: .01, hint: `n / (n + λ) = ${p}%. Solve for n.`, steps: [`$n \\ge \\lambda \\cdot \\frac{${p}}{${100 - p}} = ${plain(v, 2)}$`, `So ${Math.ceil(v - 1e-9)} weeks`] }; } },
    { s: 'Alone or together?', make: r => { const s = r.int(5, 60), n = r.int(4, 100), b = r.int(1, 15), v = s * s / n - b * b; return { q: `The weekly noise of a product has the standard deviation ${s}, and it has ${n} weeks. The common estimate is off by ${b} pieces for this product (its bias), with almost no variance. By how much is the squared error of the own mean larger than the one of the common estimate? (Negative: the own mean is better.)`, num: v, tol: .06 + .001 * Math.abs(v), hint: 'Own mean: variance σ²/n. Common: bias².', steps: [`Own: $${s}^2 / ${n} = ${plain(s * s / n, 2)}$`, `Common: $${b}^2 = ${b * b}$`, `Difference: ${fmt(v, 2)}`] }; } },
    { s: 'The turning point', make: r => { const s = r.int(10, 90), b = r.int(2, 20), n = s * s / b / b; return { q: `Noise per week: standard deviation ${s}. Bias of the common estimate: ${b} pieces. From how many weeks on is the own mean at least as good? (Round up.)`, num: Math.ceil(n - 1e-9), tol: .01, hint: 'σ²/n = bias²', steps: [`$n = ${s}^2 / ${b}^2 = ${plain(n, 2)}$`, `So ${Math.ceil(n - 1e-9)} weeks`] }; } },
    /* Part 2: 5-9 */
    { s: 'How many windows?', make: r => { const t = r.int(40, 150), h = r.int(1, 13), m = r.pick([4, 8, 13, 26]); return { q: `${t} weeks are known. An example needs ${m} weeks of past, and its answer is the sum of the next ${h} ${h === 1 ? 'week' : 'weeks'}. How many examples does one product give, one for each week?`, num: t - h - m + 1, tol: .01, hint: `First example after week ${m}, last one after week t − ${h}.`, steps: [`From week ${m} to week $${t} - ${h} = ${t - h}$`, `$${t - h} - ${m} + 1 = ${t - h - m + 1}$`] }; } },
    { s: 'Products of different age', make: r => { const t = r.int(60, 120), h = r.pick([2, 4, 8]), A = [r.int(5, 60), r.int(5, 60), r.int(5, 60)], F = [0, r.int(10, 30), r.int(31, 50)], E = F.map(f => t - h - Math.max(13, f) + 1), v = sum(E.map((e, i) => e * A[i])); return { q: `After ${t} weeks: ${A[0]} products are on sale since week 0, ${A[1]} since week ${F[1]}, ${A[2]} since week ${F[2]}. Examples start at week 13, or when the product starts (that week included), and need ${h} future weeks. How many examples are there together?`, num: v, tol: .01, hint: `The last example week is ${t} − ${h}. Count for each group.`, steps: [`Last week: ${t - h}`, `Weeks per product: ${E.join(', ')}`, `$${E.map((e, i) => `${A[i]} \\cdot ${e}`).join(' + ')} = ${v}$`] }; } },
    { s: 'The usual size', make: r => { const a = r.int(8, 2000), b = r.int(26, 6000), v = (a / 8 + b / 26) / 2 + .5; return { q: `A product sold ${fmt(a)} pieces in the last 8 weeks, and ${fmt(b)} in the last 26. What is its scale, as in the lesson?`, num: v, tol: .02 + .001 * v, hint: 'Mean of the two weekly means, plus 0.5.', steps: [`Per week: ${fmt(a / 8, 2)} and ${fmt(b / 26, 2)}`, `$(${plain(a / 8, 2)} + ${plain(b / 26, 2)}) / 2 + 0.5 = ${plain(v, 2)}$`] }; } },
    { s: 'The answer as a ratio', make: r => { const s = r.int(20, 3000) / 10, Y = Array.from({ length: 4 }, () => r.int(0, Math.round(3 * s))), v = sum(Y) / 4 / s; return { q: `The scale of a product is ${fmt(s, 1)} pieces per week. In the next four weeks it sells ${Y.map(x => fmt(x)).join(' and ')}. Which ratio must the model learn?`, num: v, tol: .006, hint: 'Mean of the four weeks, divided by the scale.', steps: [`Mean: ${fmt(sum(Y) / 4, 2)}`, `$/ ${plain(s, 1)} = ${plain(v, 3)}$`] }; } },
    { s: 'Back to pieces', make: r => { const s = r.int(5, 4000) / 10, q = r.int(20, 280) / 100; return { q: `The trees say the ratio ${fmt(q, 2)} for the mean of the next four weeks. The scale is ${fmt(s, 1)} pieces per week. How many pieces are this for all four weeks?`, num: 4 * s * q, tol: .06 + .001 * s, hint: 'Ratio · 4 · scale', steps: [`$${plain(q, 2)} \\cdot 4 \\cdot ${plain(s, 1)} = ${plain(4 * s * q, 1)}$`] }; } },
    /* Part 3: 10-14 */
    { s: 'The price of a count', make: r => { const m = r.int(5, 200) / 10, y = r.int(0, 30), v = m - y * Math.log(m); return { q: `The model expects ${fmt(m, 1)} pieces, and ${y} are sold. How large is the Poisson loss $\\mu - y \\ln \\mu$?`, num: v, tol: .03, hint: 'Natural logarithm.', steps: [`$${plain(m, 1)} - ${y} \\cdot ${plain(Math.log(m), 4)} = ${plain(v, 3)}$`] }; } },
    { s: 'A leaf that counts', make: r => { const M = Array.from({ length: 4 }, () => r.int(1, 30)), Y = M.map(m => Math.max(0, m + r.int(-8, 14))), v = (sum(Y) - sum(M)) / sum(M); return { q: `In a leaf are four examples. Expected: ${M.join(', ')}. Sold: ${Y.join(', ')}. Which step does the leaf take in the logarithm, before the learning rate?`, num: v, tol: .004, hint: 'Sum of (sold − expected), divided by the sum of the expected.', steps: [`$(${sum(Y)} - ${sum(M)}) / ${sum(M)} = ${plain(v, 4)}$`] }; } },
    { s: 'What the step does', make: r => { const m = r.int(5, 300), v = r.int(-9, 20) / 10 || .5, nu = r.pick([.03, .05, .1, .2, .3]); return { q: `An example expects ${m} pieces. Its leaf says ${fmt(v, 1)} (in the logarithm), the learning rate is ${fmt(nu, 2)}. How many pieces are expected now?`, num: m * Math.exp(nu * v), tol: .02 + .001 * m, hint: 'μ · e^(ν · leaf)', steps: [`$${m} \\cdot e^{${plain(nu * v, 3)}} = ${plain(m * Math.exp(nu * v), 2)}$`] }; } },
    { s: 'What the median forgets', make: r => { const Y = Array.from({ length: 6 }, () => r.int(0, 8)); Y.push(r.int(20, 90)); const S = [...Y].sort((a, b) => a - b); return { q: `Seven weeks: ${Y.join(', ')} pieces. You forecast the median for each week. How many pieces are missing in all seven weeks together?`, num: sum(Y) - 7 * S[3], tol: .01, hint: 'Sort them, take the one in the middle, times 7. Compare with the sum.', steps: [`Sorted: ${S.join(', ')}. Median ${S[3]}`, `$${sum(Y)} - 7 \\cdot ${S[3]} = ${sum(Y) - 7 * S[3]}$`] }; } },
    { s: 'WAPE and bias', make: r => { const T = Array.from({ length: 4 }, () => r.int(10, 200)), F = T.map(t => Math.max(0, t + r.int(-60, 40))), w = r.int(0, 1), v = 100 * (w ? sum(F) - sum(T) : sum(F.map((f, i) => Math.abs(f - T[i])))) / sum(T); return { q: `Forecasts: ${F.join(', ')}. Sold: ${T.join(', ')}. How large is the ${w ? 'bias (forecast minus sold)' : 'WAPE'}, in percent?`, num: v, tol: .1, hint: w ? 'Sum of the forecasts minus sum of the sales, divided by the sales.' : 'Sum of all absolute errors, divided by the sales.', steps: [w ? `$(${sum(F)} - ${sum(T)}) / ${sum(T)} = ${plain(v, 2)}\\%$` : `$${sum(F.map((f, i) => Math.abs(f - T[i])))} / ${sum(T)} = ${plain(v, 2)}\\%$`] }; } },
    /* Part 4: 15-18 */
    { s: 'The error of a sum', make: r => { const n = r.pick([10, 25, 50, 100, 400, 1000]), b = r.int(1, 12), s = r.int(10, 90), v = root(n * n * b * b + n * s * s); return { q: `${fmt(n)} products. Each forecast is ${b} pieces too low (the common mistake), plus an own independent noise with the standard deviation ${s}. How large is the typical error (root of the mean square) of the sum?`, num: v, tol: .5 + .002 * v, hint: '√(N²b² + Nσ²)', steps: [`Common: $${n} \\cdot ${b} = ${n * b}$`, `Noise: $\\sqrt{${n}} \\cdot ${s} = ${plain(root(n) * s, 1)}$`, `Together: ${fmt(v, 1)}`] }; } },
    { s: 'From where does the common mistake rule?', make: r => { const b = r.int(1, 9), s = r.int(10, 95), v = s * s / b / b; return { q: `Each product has a common mistake of ${b} and an own noise of ${s} (standard deviation). From how many products on is the common part of the sum larger than the noise part? (Round up.)`, num: Math.ceil(v - 1e-9), tol: 1.01, hint: 'N·b = √N·σ', steps: [`$N = (${s} / ${b})^2 = ${plain(v, 2)}$`] }; } },
    { s: 'Two heights', make: r => { const T = Array.from({ length: 4 }, () => r.int(20, 200)), F = T.map(t => Math.max(1, t + r.int(-50, 50))), a = 100 * sum(F.map((f, i) => Math.abs(f - T[i]))) / sum(T), b = 100 * Math.abs(sum(F) - sum(T)) / sum(T); return { q: `Forecasts for four products: ${F.join(', ')}. Sold: ${T.join(', ')}. By how many percentage points is the error of the single products (WAPE) larger than the error of the sum?`, num: a - b, tol: .1, hint: 'Single: all absolute errors. Sum: first add, then compare.', steps: [`Single: ${fmt(a, 2)}%`, `Sum: ${fmt(b, 2)}%`, `Difference: ${fmt(a - b, 2)}`] }; } },
    { s: 'How much better?', make: r => { const a = r.int(300, 900) / 10, b = Math.round(a * r.int(40, 99)) / 100; return { q: `The old method has an error of ${fmt(a, 1)}%, the new one ${fmt(b, 2)}%. By how many percent (not points) is the new error smaller?`, num: 100 * (1 - b / a), tol: .1, hint: '1 − new / old', steps: [`$1 - ${plain(b, 2)} / ${plain(a, 1)} = ${plain(100 * (1 - b / a), 2)}\\%$`] }; } },
    /* Part 5: 19-22 */
    { s: 'The gap', make: r => { const P = Array.from({ length: r.int(3, 5) }, () => r.int(20, 300)), T = sum(P) + r.int(-80, 80); return { q: `Forecasts of the families: ${P.join(', ')}. Forecast of finance for all: ${fmt(T)}. How much more do the parts say than the whole? (Negative: less.)`, num: sum(P) - T, tol: .01, hint: 'Add the parts, subtract the whole.', steps: [`$${sum(P)} - ${T} = ${sum(P) - T}$`] }; } },
    { s: 'Divide the total', make: r => { const w = r.int(20, 400), a = r.int(1000, 9000), T = r.int(300, 4000); return { q: `In the last 13 weeks, a product sold ${w} of ${fmt(a)} pieces of the shop. The forecast for the whole shop is ${fmt(T)}. What does top-down give this product?`, num: T * w / a, tol: .06 + .001 * T * w / a, hint: 'Total · share', steps: [`$${T} \\cdot \\frac{${w}}{${a}} = ${plain(T * w / a, 2)}$`] }; } },
    { s: 'When the share moves', make: r => { const T = r.int(5, 200) * 100, p = r.int(5, 60) / 10, q = p + (r.int(-30, 90) / 10 > -p + .2 ? r.int(1, 60) / 10 : .5); return { q: `The total is forecast perfectly: ${fmt(T)} pieces. A product had ${fmt(p, 1)}% in the past and really gets ${fmt(q, 1)}%. How many pieces is top-down too low for it?`, num: T * (q - p) / 100, tol: .06 + .0005 * T, hint: 'Total · change of the share', steps: [`$${T} \\cdot ${plain((q - p) / 100, 4)} = ${plain(T * (q - p) / 100, 1)}$`] }; } },
    { s: 'Add the errors', make: r => { const E = Array.from({ length: 5 }, () => r.int(-60, 60)); return { q: `Five products have the errors ${E.map(e => fmt(e)).join(', ')} (forecast minus sold). How large is the error of bottom-up for the whole, without a sign?`, num: Math.abs(sum(E)), tol: .01, hint: 'Add with signs, then drop the sign.', steps: [`$${E.map(e => e < 0 ? `(${e})` : e).join(' + ')} = ${sum(E)}$`] }; } },
    /* Part 6: 23-27 */
    { s: 'The new total', make: r => { const P = [r.int(30, 200), r.int(30, 200)], V = [r.int(1, 40), r.int(1, 40)], T = sum(P) + (r.int(-40, 40) || 10), v = r.int(1, 40), a = agree(T, v, P, V); return { q: `Whole ${T} (variance ${v}), parts ${P[0]} (variance ${V[0]}) and ${P[1]} (variance ${V[1]}). What is the agreed whole?`, num: a.T, tol: .03, hint: 'Gap = parts − whole. The whole moves by gap · its variance / sum of all variances.', steps: [`Gap: ${fmt(a.d)}`, `$${T} + ${a.d < 0 ? `(${a.d})` : a.d} \\cdot \\frac{${v}}{${v + sum(V)}} = ${plain(a.T, 2)}$`] }; } },
    { s: 'The new part', make: r => { const P = [0, 1, 2].map(() => r.int(20, 150)), V = P.map(() => r.int(1, 30)), T = sum(P) + (r.int(-40, 40) || 12), v = r.int(1, 30), a = agree(T, v, P, V), k = r.int(0, 2); return { q: `Whole ${T} (variance ${v}). Parts: ${P.map((p, i) => `${p} (variance ${V[i]})`).join(', ')}. What is the agreed number of part ${k + 1}?`, num: a.P[k], tol: .03, hint: 'A part moves against the gap: part − gap · its variance / sum of all four variances.', steps: [`Gap: ${fmt(a.d)}, sum of the variances: ${v + sum(V)}`, `$${P[k]} - ${a.d < 0 ? `(${a.d})` : a.d} \\cdot \\frac{${V[k]}}{${v + sum(V)}} = ${plain(a.P[k], 2)}$`] }; } },
    { s: 'Who was trusted?', make: r => { const V = r.int(2, 40), v = r.int(2, 40), d = r.int(5, 60), m = d * v / (v + V); return { q: `Finance and the sum of the products were ${d} apart. After the agreement, finance has moved by ${fmt(m, 3)}. The variance of the sum of the products is ${V}. Which variance was used for finance?`, num: v, tol: .15, hint: 'moved = gap · v / (v + V). Solve for v.', steps: [`Share of finance: ${fmt(m / d, 4)}`, `$v = V \\cdot \\frac{${plain(m / d, 4)}}{${plain(1 - m / d, 4)}} = ${plain(v, 1)}$`] }; } },
    { s: 'One row of S', make: r => { const b = Array.from({ length: 6 }, () => r.int(1, 60)), z = b.map(() => r.int(0, 1)); if (!sum(z)) z[0] = 1; return { q: `Six products: b = (${b.join(', ')}). A row of the matrix S is (${z.join(', ')}). Which number does this row give?`, num: sum(b.map((v, i) => v * z[i])), tol: .01, hint: 'Add the products with a 1.', steps: [`$${b.filter((_, i) => z[i]).join(' + ')} = ${sum(b.map((v, i) => v * z[i]))}$`] }; } },
    { s: 'Better than both', make: r => { const a = r.int(2, 60), b = r.int(2, 60), v = a * b / (a + b); return { q: `Two independent forecasts for the same whole have the error variances ${a} (finance) and ${b} (sum of the products). Both are unbiased. How large is the error variance of the agreed number?`, num: v, tol: .02, hint: 'Weights b/(a+b) and a/(a+b). The variance becomes ab/(a + b).', steps: [`$\\frac{${a} \\cdot ${b}}{${a + b}} = ${plain(v, 3)}$`] }; } },
    /* Part 7: 28-31 */
    { s: 'Where should a human look?', make: r => { const L = Array.from({ length: 4 }, () => [r.int(1, 300), r.int(1, 300), r.int(5, 900) / 10]), M = L.map(([a, b, p]) => Math.abs(a - b) * p); return { q: `Smoothing, trees and price of four products: ${L.map(([a, b, p]) => `(${a}, ${b}, ${fmt(p, 1)})`).join(', ')}. How much money is the largest disagreement?`, num: Math.max(...M), tol: .1 + .001 * Math.max(...M), hint: 'Difference of the pieces, times the price, for each product.', steps: [`Money: ${M.map(v => fmt(v, 1)).join(', ')}`, `Largest: ${fmt(Math.max(...M), 1)}`] }; } },
    { s: 'What is a point worth?', make: r => { const s = r.int(5, 90) * 100, c = r.int(2, 40) / 10, a = r.int(80, 200) / 10, b = a - r.int(10, 75) / 10, v = s * (a - b) / 100 * c * 13; return { q: `A shop sells ${fmt(s)} pieces in four weeks. The error of the total falls from ${fmt(a, 1)}% to ${fmt(b, 1)}%, and each wrong piece costs ${fmt(c, 1)} dollars. How many dollars are this in a year of 13 such periods?`, num: v, tol: 1 + .002 * v, hint: 'Pieces that are no longer wrong · cost · 13', steps: [`$${s} \\cdot ${plain((a - b) / 100, 4)} = ${plain(s * (a - b) / 100, 1)}$ pieces`, `$\\cdot ${plain(c, 1)} \\cdot 13 = ${plain(v)}$`] }; } },
    { s: 'Is a week missing?', make: r => { const W = Array.from({ length: 4 }, () => r.int(40, 95) * 100), m = r.int(20, 60), v = sum(W) / 4 * m / 100; return { q: `The shop sold ${W.map(x => fmt(x)).join(' and ')} pieces in the last four weeks. The program stops if a new week has less than ${m}% of their mean. Below how many pieces does it stop?`, num: v, tol: .6, hint: 'Mean of the four, times the limit.', steps: [`Mean: ${fmt(sum(W) / 4, 1)}`, `$\\cdot ${plain(m / 100, 2)} = ${plain(v, 1)}$`] }; } },
    { s: 'The mean of two forecasts', make: r => { const t = r.int(50, 400), a = Math.max(0, t + r.int(-90, 90)), b = Math.max(0, t + r.int(-90, 90)), v = Math.abs((a + b) / 2 - t); return { q: `Smoothing says ${a}, the trees say ${b}, and ${t} are sold. How large is the absolute error of the mean of both?`, num: v, tol: .02, hint: 'First the mean, then the error.', steps: [`Mean: ${fmt((a + b) / 2, 1)}`, `Error: ${fmt(v, 1)}`] }; } }],
  quiz: [
    { q: 'Why can one common model be better than 1,000 own ones?', opts: [['It has a little bias, but far less variance', 'With short and noisy histories, variance is the larger enemy.'], ['All products are equal', 'They are not. The rule is common, the past is their own.'], ['It is faster', 'It is, but this does not make it more accurate.']] },
    { q: 'n = 15 weeks, λ = 5. How much weight has the own mean, in percent?', num: 75, tol: .1, hint: '15 / 20', why: 'The rest goes to the common mean.' },
    { q: 'You know 60 weeks and forecast 6 weeks ahead. What is the last week whose example you may use?', num: 54, tol: .01, hint: '60 − 6', why: 'Its answer has just been completed.' },
    { q: 'Why do we divide by the usual size of each product?', opts: [['So that large and small products can teach each other', '"40% more than usual" means the same for both.'], ['So that the numbers are smaller', 'Trees do not care about this.'], ['To hide the names', 'The names are not in the table.']] },
    { q: 'Expected 40, sold 52 in one leaf. Which step in the logarithm?', num: .3, tol: .001, hint: '(52 − 40) / 40', why: 'Before the learning rate.' },
    { q: 'Which judge loves forecasts that are too low?', opts: [['The absolute error, if the sales jump', 'It rewards the median, and the median forgets the large weeks.'], ['The squared error', 'It rewards the mean.'], ['The Poisson loss', 'Also the mean.']] },
    { q: '100 products, each 2 pieces too low, own noise 30. How large is the common part of the error of the sum?', num: 200, tol: .1, hint: '100 · 2', why: 'The noise part is √100 · 30 = 300. With 1,000 products, the common part rules.' },
    { q: 'Where was the win of the trees largest?', opts: [['In the sum of the whole shop', '7.2% against 16.7%.'], ['For slow products', 'There, smoothing had the lower WAPE.'], ['For each product equally', 'Only 47% of the products became better.']] },
    { q: 'What does "coherent" mean?', opts: [['The parts add up to the whole', 'The truth always does.'], ['All forecasts are equally good', 'They can add up and all be bad.'], ['All planners use the same method', 'Even then they may not add up.']] },
    { q: 'What is the weakness of top-down?', opts: [['It believes that the shares stay the same', 'In autumn they do not.'], ['The total is hard to forecast', 'The total is the easiest of all.'], ['It does not add up', 'It does, always.']] },
    { q: 'Whole 200 (variance 5), parts add up to 240 (variance 15). What is the agreed whole?', num: 210, tol: .1, hint: '200 + 40 · 5/20', why: 'Finance was more reliable, so it moves less.' },
    { q: 'What is reconciliation in the language of K1?', opts: [['A shadow on the plane of all forecasts that add up', 'A weighted regression with S as the table.'], ['A mean of all forecasts', 'Only if there is one level and equal variances.'], ['A new forecasting model', 'It learns nothing about the future. It only makes the old ones agree.']] },
    { q: 'What do you do first if the trees fail on Monday morning?', opts: [['Order with smoothing', 'The spare wheel is always ready.'], ['Wait until the problem is found', 'The goods need four weeks.'], ['Use the forecast of last Monday without looking', 'Smoothing with fresh data is better and just as easy.']] }],
  handoff: ['t16', 'You have worked with a table of 1,000 products and 104 weeks. That is 104,000 numbers. But are there really 104,000 different things to know? Most products follow a few common rhythms: Christmas, summer, a slow growth. In the next lesson you learn the most beautiful tool of linear algebra. It takes any table apart into its directions, sorts them by importance, and shows how few of them you need.'],
  figs: {
    pull(b) { figure(b, 'Alone, together, and between', '1,000 regressions with 9 numbers each, pulled more and more. Error of the next four weeks.'); let i = 0; const L = ['1', '10', '100', '1,000', '10,000', '100,000'], say = el('<p class="say" role="status"></p>'), draw = plot(b, 300, w => { const F = frame(w, 300, [0, 5, [0, 1, 2, 3, 4, 5], 'strength of the pull λ', v => w < 480 && v > 3 ? ['10k', '100k'][v - 4] : L[v]], [.4, 1, [.4, .5, .6, .7, .8, .9, 1], 'WAPE', v => pc(v)], 44), P = (k, c) => `<path d="M${PULL.map((r, j) => F.X(j) + ' ' + F.Y(r[k])).join('L')}" fill="none" stroke="var(--${c})" stroke-width="3"/><circle cx="${F.X(i)}" cy="${F.Y(PULL[i][k])}" r="7" fill="var(--${c})"/>`, H = (v, c) => `<path d="M${F.X(0)} ${F.Y(v)}H${F.X(5)}" stroke="var(--${c})" stroke-dasharray="5 5" stroke-width="2"/>`; return F.grid + H(.536, 'ink') + H(.518, 'navy') + P(1, 'hot') + P(2, 'teal'); }, 'Two curves of the error against the strength of the pull', true), go = () => { draw(); say.innerHTML = `λ = ${L[i]}. Pulled to zero: <b>${pc(PULL[i][1], 1)}</b>. Pulled to the common model: <b>${pc(PULL[i][2], 1)}</b>. ${i < 2 ? 'The own models still believe their accidents.' : i < 4 ? 'Now it matters where you pull them.' : 'Pulled to zero, they forecast nothing at all. Pulled to the others, they become the common model (53.6%).'}`; }; b.append(legend([['Pulled to zero (ridge)', 'var(--hot)'], ['Pulled to the common model', 'var(--teal)'], ['One model for all', 'var(--ink)'], ['Smoothing', 'var(--navy)']]), say); controls(b, range('Strength of the pull', { min: 0, max: 5, value: i, show: v => L[v] }, v => { i = v; go(); })); go(); },
    slide(b) { figure(b, 'One product, one week, one example', 'Real sales per week. Move the day on which you stand.'); let t = 92, k = 0; const pick = ['22910', '84077', '22114'], P = pick.map(c => MANY().find(p => p.code === c)).filter(Boolean), sm = (w, a, z) => sum(w.slice(Math.max(0, a), z)), say = el('<p class="say" role="status"></p>'), draw = plot(b, 320, w => { const p = P[k], y = p.w, top = Math.max(...y) * 1.08, tk = (() => { const s = 10 ** Math.floor(Math.log10(top / 2)), m = [1, 2, 5, 10].find(q => top / (q * s) <= 5) * s; return Array.from({ length: Math.floor(top / m) + 1 }, (_, i) => i * m); })(), F = frame(w, 320, [0, 104, [0, 26, 52, 78, 104], 'week'], [0, top, tk, 'pieces'], 52), bw = (F.X(1) - F.X(0)) * .8, z = (a, c, f, o) => a < c ? `<rect x="${F.X(Math.max(0, a))}" y="${F.Y(top)}" width="${F.X(c) - F.X(Math.max(0, a))}" height="${F.Y(0) - F.Y(top)}" fill="var(--${f})" opacity="${o}"/>` : ''; return F.grid + z(t - 26, t, 'teal', .26) + (t >= 52 ? z(t - 52, t - 48, 'blue', .3) : '') + z(t, t + 4, 'hot', .25) + y.map((v, i) => `<rect x="${F.X(i) + bw * .1}" y="${F.Y(v)}" width="${bw}" height="${F.Y(0) - F.Y(v)}" fill="var(--${i >= t && i < t + 4 ? 'hot' : i >= t ? 'line' : 'navy'})"/>`).join('') + `<path d="M${F.X(t)} ${F.Y(0)}V${F.Y(top)}" stroke="var(--ink)" stroke-width="2"/>`; }, 'Weekly sales with a window for the past and one for the next four weeks', true), go = () => { draw(); const y = P[k].w, s = (sm(y, t - 8, t) / 8 + sm(y, t - 26, t) / 26) / 2 + .5, a = sm(y, t, t + 4) / 4 / s; say.innerHTML = `${esc(P[k].name)}, after week ${t}. Usual size: ${fmt(s, 1)} pieces a week. Last four weeks: ${fmt(sm(y, t - 4, t) / 4 / s, 2)}. Same weeks last year: ${t >= 52 ? fmt(sm(y, t - 52, t - 48) / 4 / s, 2) : 'not known yet'}. <b>Answer: ${fmt(a, 2)}</b> times the usual size.`; }; b.append(legend([['Known: the last 26 weeks', 'var(--teal)'], ['Same weeks last year', 'var(--blue)'], ['Answer: the next four weeks', 'var(--hot)']]), say); controls(b, range('After week', { min: 26, max: 100, value: t }, v => { t = v; go(); }), seg('Product', P.map((p, i) => [i, ['Paper chain', 'Glider', 'Hot water bottle'][pick.indexOf(p.code)]]), 0, v => { k = +v; go(); })); go(); },
    judge(b) { figure(b, 'Three judges, one jumping product', 'Twelve weeks of sales (invented). Move the forecast, the same number for each week.'); const Y = [2, 0, 3, 1, 40, 0, 4, 1, 0, 22, 2, 5]; let m = 2; const say = el('<p class="say" role="status"></p>'), A = m => mean(Y.map(y => Math.abs(y - m))), Q = m => mean(Y.map(y => m - y * Math.log(m))), draw = plot(b, 300, w => { const F = frame(w, 300, [0, 12, [], ''], [0, 42, [0, 10, 20, 30, 40], 'pieces'], 34), bw = (F.X(1) - F.X(0)) * .6; return F.grid + Y.map((y, i) => `<rect x="${F.X(i + .5) - bw / 2}" y="${F.Y(y)}" width="${bw}" height="${F.Y(0) - F.Y(y)}" rx="2" fill="var(--navy)"/>`).join('') + `<path d="M${F.X(0)} ${F.Y(m)}H${F.X(12)}" stroke="var(--hot)" stroke-width="3"/>`; }, 'Bars of twelve weeks and a horizontal line for the forecast', true), go = () => { draw(); const a = A(m), q = Q(m); say.innerHTML = `Absolute error: <b>${fmt(a, 2)}</b> (best: ${fmt(A(2), 2)} at 2). Poisson loss: <b>${fmt(q, 2)}</b> (best: ${fmt(Q(mean(Y)), 2)} at ${fmt(mean(Y), 1)}). You order ${fmt(12 * m)} pieces, and customers want ${sum(Y)}. ${Math.abs(m - 2) < .3 ? '<b>The absolute judge is happy, and the shelf is empty.</b>' : Math.abs(m - mean(Y)) < .4 ? '<b>Right in the sum. The absolute judge complains.</b>' : ''}`; }; b.append(legend([['Sold', 'var(--navy)'], ['Your forecast', 'var(--hot)']]), say); controls(b, range('Forecast for each week', { min: .5, max: 15, step: .1, value: m, show: v => fmt(v, 1) }, v => { m = v; go(); })); go(); },
    six(b) { figure(b, 'The whole shop, four weeks at a time', 'Pieces in thousands. First day of each test, 2011.'); let k = 1; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 320, w => { const F = frame(w, 320, [0, 6, [], ''], [0, 240, [0, 50, 100, 150, 200], 'thousand pieces'], 40), g = F.X(1) - F.X(0), bw = g * .36; return F.grid + SIX.map((r, i) => { const x = F.X(i + .5), B = (v, d, c, o = 1) => `<rect x="${x + d}" y="${F.Y(v / 1000)}" width="${bw}" height="${F.Y(0) - F.Y(v / 1000)}" rx="2" fill="var(--${c})" opacity="${o}"/>`; return B(r[k], -bw - 1, k === 1 ? 'teal' : 'hot') + B(r[3], 1, 'navy') + `<text x="${x}" y="${F.Y(0) + 18}" text-anchor="middle">${r[0]}</text>`; }).join(''); }, 'Bars of forecast and truth for six tests', true), lg = el('<div></div>'), go = () => { draw(); lg.replaceChildren(legend([[k === 1 ? 'Smoothing' : 'One set of trees for all', `var(--${k === 1 ? 'teal' : 'hot'})`], ['Really sold', 'var(--navy)']])); const e = sum(SIX.map(r => Math.abs(r[k] - r[3]))) / sum(SIX.map(r => r[3])); say.innerHTML = k === 1 ? `Smoothing is wrong by <b>${pc(e, 1)}</b> on average. From 12 September on it is always too low. It follows the season, some weeks behind.` : `The trees are wrong by <b>${pc(e, 1)}</b>. On 12 September they say 183,000 pieces, after a quiet August. 190,000 were sold.`; }; b.append(lg, say); controls(b, seg('Forecast', [[1, 'Smoothing'], [2, 'Trees']], k, v => { k = +v; go(); })); go(); },
    levels(b) { figure(b, 'The same forecasts from three heights', 'Error in percent of the pieces sold. Mean of six tests.'); let k = 'trees'; const H = ['1,000 products', '8 families', 'The whole shop'], say = el('<p class="say" role="status"></p>'), lg = el('<div></div>'), draw = plot(b, 270, w => { const L = w < 480 ? 98 : 130, X = v => L + v / .6 * (w - L - 54), A = LEVEL.ses, B = LEVEL[k]; return H.map((t, i) => { const y = 8 + i * 86, a = A[3 - i], c = B[3 - i], R = (v, y, f) => `<rect x="${L}" y="${y}" width="${X(v) - L}" height="28" rx="4" fill="var(--${f})"/><text x="${X(v) + 7}" y="${y + 19}" font-weight="650">${pc(v, 1)}</text>`; return `<text x="0" y="${y + 36}">${t}</text>` + R(a, y, 'teal') + R(c, y + 31, 'hot'); }).join(''); }, 'Pairs of bars for products, families and the whole shop', true), go = () => { draw(); lg.replaceChildren(legend([['Smoothing', 'var(--teal)'], [LEVEL[k][0], 'var(--hot)']])); const A = LEVEL.ses, B = LEVEL[k], g = i => 100 * (1 - B[i] / A[i]), t = v => v >= 0 ? `${fmt(v)}% better` : `${fmt(-v)}% worse`; say.innerHTML = `${B[0]} against smoothing: <b>${t(g(3))}</b> for single products, ${t(g(2))} for families, <b>${t(g(1))}</b> for the whole shop.`; }; b.append(lg, say); controls(b, seg('Compare with', [['trees', 'Trees'], ['line', 'One line'], ['mean8', '8 weeks'], ['mix', 'Mean']], k, v => { k = v; go(); })); go(); },
    agree(b) { figure(b, 'Make them agree', 'Finance forecasts the whole, two managers forecast the parts. How much do you trust finance?'); let T = 100, A = 45, B = 65, v = 16; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 250, w => { const r = agree(T, v, [A, B], [4, 20]), L = w < 480 ? 62 : 110, X = x => L + x / 200 * (w - L - 10), row = (y, t, a, c, f) => `<text x="0" y="${y + 21}">${t}</text><rect x="${L}" y="${y}" width="${X(a) - L}" height="13" rx="3" fill="var(--${f})" opacity=".35"/><rect x="${L}" y="${y + 15}" width="${Math.max(0, X(c) - L)}" height="18" rx="3" fill="var(--${f})"/><text x="${X(Math.max(a, c)) + 7}" y="${y + 24}" font-weight="650">${fmt(a)} → ${fmt(c, 1)}</text>`; return row(12, 'Whole', T, r.T, 'navy') + row(70, 'Lights', A, r.P[0], 'teal') + row(112, 'Paper', B, r.P[1], 'hot') + `<path d="M${L} 164H${w}" stroke="var(--line)"/>` + `<text x="0" y="195">Sum</text><rect x="${L}" y="176" width="${X(A) - L}" height="13" fill="var(--teal)" opacity=".35"/><rect x="${X(A)}" y="176" width="${X(A + B) - X(A)}" height="13" fill="var(--hot)" opacity=".35"/><rect x="${L}" y="191" width="${X(r.P[0]) - L}" height="18" fill="var(--teal)"/><rect x="${X(r.P[0])}" y="191" width="${X(sum(r.P)) - X(r.P[0])}" height="18" fill="var(--hot)"/><path d="M${X(r.T)} 8V48M${X(r.T)} 168V216" stroke="var(--navy)" stroke-dasharray="4 4"/>`; }, 'Bars before and after the agreement', true), go = () => { draw(); const r = agree(T, v, [A, B], [4, 20]); say.innerHTML = `The parts say ${A + B}, finance says ${T}: a gap of ${fmt(r.d)}. Finance moves by <b>${fmt(r.T - T, 1)}</b>, lights by <b>${fmt(r.P[0] - A, 1)}</b>, paper by <b>${fmt(r.P[1] - B, 1)}</b>. ${v === 0 ? 'Finance is always right: nearly top-down.' : v >= 150 ? 'Finance is hardly trusted: nearly bottom-up.' : ''}`; }; b.append(say); controls(b, range('Variance of finance', { min: 0, max: 200, value: v }, x => { v = x; go(); }), range('Finance says', { min: 60, max: 150, value: T }, x => { T = x; go(); }), range('Paper says', { min: 20, max: 100, value: B }, x => { B = x; go(); })); go(); },
    trips(b) { figure(b, '421 forecasts for Australia', 'Error in percent, mean of eight test years.'); let k = 4; const H = ['', 'the whole country', '8 states', '32 states and purposes', '76 regions', '304 single series'], say = el('<p class="say" role="status"></p>'), draw = plot(b, 250, w => { const E = Object.values(TRIPS), L = w < 480 ? 128 : 200, M = Math.max(...E.map(r => r[k])), m = Math.min(...E.slice(1).map(r => r[k])), X = v => L + v / M * (w - L - 56); return E.map((r, i) => { const y = 6 + i * 48; return `<text x="0" y="${y + 23}">${w < 480 ? r[0].replace('Agreed, by variance', 'Agreed, variance').replace('Agreed, with correlations', 'Agreed, correl.') : r[0]}</text><rect x="${L}" y="${y}" width="${X(r[k]) - L}" height="35" rx="4" fill="var(--${!i ? 'navy' : r[k] === m ? 'hot' : 'teal'})"/><text x="${X(r[k]) + 7}" y="${y + 23}" font-weight="650">${fmt(r[k], 1)}%</text>`; }).join(''); }, 'Bars of the error for five ways to forecast', true), go = () => { draw(); const a = TRIPS.alone[k], c = TRIPS.cov[k]; say.innerHTML = `Forecasts for ${H[k]}. Each alone: ${fmt(a, 2)}%, but the numbers do not add up. Agreed with correlations: <b>${fmt(c, 2)}%</b>, ${c < a ? '<b>better, and they add up</b>' : 'a little worse, but they add up'}.`; }; b.append(say); controls(b, seg('Height', [[1, 'Country'], [2, 'States'], [3, 'With purpose'], [4, 'Regions'], [5, 'Single']], k, v => { k = +v; go(); })); go(); } } }; }
