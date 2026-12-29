/* R12: from forecast to decision. 1,000 real products of an online shop (source `rt2`), the costs are ours. All forecasts were trained with LightGBM only on the weeks before each Monday. The bridge is invented. */
{ const R = String.raw, { sum, mean } = Stat, IMP = 'import numpy as np\nimport pandas as pd\n', root = Math.sqrt,
  plain = (x, d = 0) => fmt(x, d).replace(/,/g, '').replace('−', '-'), pc = (x, d = 0) => fmt(x * 100, d) + '%',
  tab = (h, rows) => `<div class="scroll"><table>${h.some(Boolean) ? `<thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead>` : ''}<tbody>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,
  code = s => `<pre class="ex"><code>${s}</code></pre>`,
  pos = x => Math.max(0, x),
  /* plan, error in pieces (WAPE), bill in pounds a year. Test: four Mondays, weeks 89 to 104 */
  RACE = [['Last 4 weeks again', .542, 673506], ['Smoothing', .510, 669260], ['Trees: average', .496, 567047], ['Trees: middle', .471, 621003], ['Smoothing + 30%', .561, 566042], ['Trees: 80% quantile', .674, 479024]],
  /* 220 products: sales before (per 4 weeks), sales in the next 4 weeks. Lines a + b x for each level */
  FANP = '0,5;32.9,61;1.8,0;5.5,0;3.4,0;6.2,5;21.5,22;27.4,13;9.8,0;26.5,36;8,1;30.2,2;12.6,39;7.4,1;1.5,2;12,17;0.3,6;0.6,0;16.9,12;18.8,15;7.4,6;9.5,3;1.5,0;13.5,4;2.2,0;35.4,2;39.7,58;0,0;12.9,13;21.8,70;0.9,24;26.8,5;3.1,4;44.6,12;32.6,10;2.5,0;7.1,7;20,15;6.5,2;45.2,37;1.8,1;12.3,14;4.9,0;0.9,4;24,6;0,0;2.5,6;44,29;40.3,35;6.5,1;0.6,2;19.1,7;0,0;6.5,38;54.2,60;36.3,111;28.3,3;27.4,42;10.8,26;13.2,0;11.4,14;8.3,14;7.1,27;43.1,33;2.2,0;2.2,0;9.5,0;32.9,26;0.6,1;18.5,10;17.8,6;4.3,0;0,0;19.1,15;51.7,33;0.9,6;15.4,1;6.5,9;23.4,38;34.2,34;0,1;15.1,9;12,60;43.4,38;49.2,34;1.2,3;10.2,23;2.8,4;33.5,30;17.5,26;0,12;25.8,25;32.6,37;40.6,0;4.6,61;3.4,1;44.9,16;0.9,2;13.8,8;1.2,2;4.3,0;15.4,1;20.3,0;15.7,6;0.9,0;8,1;1.8,5;32.6,137;7.1,4;1.5,0;6.2,0;0.9,0;24,12;51.7,12;0,0;22.5,14;5.5,1;0.3,4;32,68;7.7,1;37.5,57;21.2,42;53.8,22;14.2,12;21.5,62;3.7,5;7.4,7;19.7,1;0.3,14;25.2,19;12.9,0;35.7,83;0.9,15;46.2,10;0.9,1;5.8,5;3.7,11;10.2,2;5.8,0;51.7,72;10.2,2;23.1,47;19.4,15;4.9,13;19.7,97;0.6,0;30.8,0;3.7,6;1.5,11;6.8,4;17.2,27;10.8,2;37.5,37;19.1,0;44,65;4,0;4.6,4;3.1,7;0.6,2;2.2,7;1.5,2;39.1,31;24,29;22.8,2;0.3,2;3.7,0;15.7,0;5.5,5;8.6,2;1.5,83;11.4,1;45.5,45;20.9,17;3.4,3;4.6,7;10.5,3;3.4,1;23.7,0;48,37;35.4,32;5.2,4;7.7,72;48,21;1.8,6;12,22;8,5;10.8,49;7.1,10;3.7,2;31.4,72;0.9,1;0.9,0;51.4,55;32.6,28;12,1;44.3,80;0,1;6.8,5;11.4,25;0.3,0;15.4,6;1.8,9;0,25;1.2,0;55.1,67;0,16;1.2,12;9.2,3;40.9,30;6.5,8;5.2,4;0.6,2;54.8,82;0.6,2;42.2,31;4.9,4;21.2,16;26.5,15;46.8,37;28,12',
  FANL = {"0.1": [-0.32, 0.09], "0.2": [-0.61, 0.28], "0.3": [-0.52, 0.45], "0.4": [-0.22, 0.72], "0.5": [0.28, 0.78], "0.6": [1.0, 0.85], "0.7": [1.67, 1.08], "0.8": [4.07, 1.36], "0.9": [13.55, 1.45]},
  /* share of the products with enough, on the test Mondays, for the promised level */
  CAL = { all: [[.2, .20], [.35, .35], [.5, .50], [.65, .64], [.8, .78], [.9, .89]], Christmas: [[0.2, 0.09], [0.35, 0.2], [0.5, 0.36], [0.65, 0.5], [0.8, 0.69], [0.9, 0.81]], Kitchen: [[0.2, 0.21], [0.35, 0.36], [0.5, 0.51], [0.65, 0.67], [0.8, 0.81], [0.9, 0.9]], Light: [[0.2, 0.19], [0.35, 0.31], [0.5, 0.43], [0.65, 0.56], [0.8, 0.73], [0.9, 0.88]] },
  /* three products on 10 October 2011: levels 20, 35, 50, 65, 80, 90%, then the real sales */
  CURVE = [['Red bowl', [169, 229, 283, 331, 428, 521], 293], ['Christmas gift bag', [125, 259, 383, 418, 544, 544], 339], ['Jumbo bag', [711, 1005, 1233, 1453, 1576, 1949], 891]],
  /* price of money, money for one Monday, bill of a year */
  PURSE = [[0, 258398, 560014], [.05, 224594, 563067], [.1, 200918, 584612], [.15, 181771, 615460], [.2, 164603, 655876], [.25, 149815, 703545], [.3, 135046, 761672], [.35, 120422, 829389], [.4, 105942, 905918], [.45, 91397, 991750], [.5, 74873, 1100937], [.55, 53695, 1258680], [.6, 30683, 1445643]],
  /* 250 days: ships, minutes on the harbor road (bridge.csv) */
  DAYS = () => Store.files['bridge.csv'].trim().split('\n').slice(1).map(l => l.split(',').map(Number));
Lessons.r12 = { code: 'R12', title: 'From forecast to decision', cpim: 6,
  lead: 'A company improves its forecast, and the shelves do not get better. How is this possible? In this lesson you order 1,000 real products of an online shop. You will see a forecast with a smaller error that costs 142,000 pounds a year more. Then you teach the model what a mistake costs, share a small budget between all products, and learn when a better forecast is worth nothing.',
  strands: ['math', 'data', 'sc'],
  days: [
    ['The best forecast makes the worst order', ['small', 'race', 'question', 'drill1'], 60, 'You will know why the smallest error is not the smallest bill.'],
    ['A loss with two slopes', ['pinball', 'proof', 'judges', 'drill2'], 70, 'You will be able to prove that this loss leads to the quantile, and choose the right judge for a question.'],
    ['Lines and neighbors', ['line', 'lines', 'near', 'drill3'], 70, 'You will fit a line for a quantile with a linear model, and make an order without any model at all.'],
    ['Trees that aim high', ['aim', 'ladder', 'honest', 'drill4'], 70, 'You will train trees with the new loss, and know which step on the way saves how much money.'],
    ['Each product has its own price', ['prices', 'curve', 'holes', 'drill5'], 70, 'You will give each product its own level, and check if the promise holds for every group.'],
    ['Not enough money', ['money', 'cut', 'flat', 'drill6'], 65, 'You will share one budget between 1,000 products with one number.'],
    ['Right decision, wrong number', ['bridge', 'regret', 'chain', 'answers', 'drill7'], 85, 'You will see a bad forecast that decides almost perfectly, and write three letters.']],
  sections: [
    { id: 'small', lens: 'sc', title: 'Four weeks, three orders', html: R`
<p>You can forecast (S6, K5, K6), and you can decide (S8, R10, R11). In most companies, two different people do this, in two different rooms. One makes the forecast as exact as possible. The other one takes it and orders. It sounds reasonable. This lesson is about what gets lost on the way between the rooms.</p>
<p>Take a small example first. A product sells 10, 20, 30 or 100 pieces in a month, and all four are equally likely. A missing piece costs <b>4 pounds</b> of lost margin, and a piece too many <b>1 pound</b>. How many do you order? Ask two people. The first one is a forecaster, and he wants a small error. The second one pays the bill.</p>
${tab(['Order', 'Average error in pieces', 'Average bill in pounds'], [['25 (the median)', '<b>25</b>', '85'], ['40 (the average)', '30', '75'], ['100 (the 80% quantile)', '60', '<b>60</b>']])}
<p>Calculate the first row yourself. The errors are 15, 5, 5 and 75, on average 25. The bill is $1 \cdot 15 + 1 \cdot 5 + 4 \cdot 5 + 4 \cdot 75 = 340$, and divided by 4 it is 85.</p>
<p>Now look at the order of the plans. For the forecaster, 25 is the best number and 100 the worst. For the buyer it is <b>exactly the other way round</b>. Nobody has made a mistake. They answer different questions. And if the forecaster becomes better at his own question, the buyer does not profit from it.</p>
<p>You know the number of the buyer from S8: the quantile $\frac{4}{4 + 1} = 80\%$. What is new in this lesson? There, the demand of tomorrow had a known distribution. Here, every Monday is different, every product is different, and we have a machine that learns. The question is what we should let it learn.</p>
<div data-run="0"></div>
<div data-ask="0"></div>` },
    { id: 'race', lens: 'data', title: 'The same with 1,000 products', html: R`
<p>Four numbers are easy to arrange so that they surprise you. Does it also happen with real ones? Back to the online shop of K6. {{rt2}} Every fourth Monday, it orders 1,000 products for the next four weeks. A missing piece costs 40% of its price, a piece too many 10% (storage and money). The sales are real, the costs are ours. We judge four Mondays from August to November 2011, and calculate the bill for a year.</p>
<p>Six candidates are in the race:</p>
<ul><li>last four weeks again,</li>
<li>exponential smoothing for each product (S6),</li>
<li>trees that forecast the <b>average</b> (K6),</li>
<li>trees that forecast the <b>middle</b>, the 50% quantile,</li>
<li>smoothing, and 30% on top,</li>
<li>trees that forecast the <b>80% quantile</b>. (You will train them yourself in Part 4.)</li></ul>
<p>You see their errors first. Write down who will win in pounds, and then change the judge:</p>
<div data-fig="race"></div>
<p>The winner in pieces is the forecast of the middle, with an error of 47%. Its orders cost 621,000 pounds a year. The candidate with the <b>worst</b> error, 67%, makes the <b>best</b> orders: 479,000. The simple smoothing with 30% on top beats the most exact forecast by 55,000 pounds.</p>
<p>So whoever chooses the model by its error chooses the wrong one here. The difference is 142,000 pounds a year. And he would never find out, because in his report everything looks right.</p>
<div data-run="1"></div>
<div data-ask="1"></div>` },
    { id: 'question', lens: 'sc', title: 'One number, many questions', html: R`
<p>Is the error a bad measure, then? It is not, but it answers a question that nobody in the shop had asked. "What will the demand be?" has no good answer in <b>one</b> number, because the true answer is a whole distribution. If somebody wants one number, you must ask back: <b>What for?</b></p>
${tab(['Question', 'The right number'], [['How much money will we earn with 1,000 products?', 'the average, because averages can be added'], ['How many pieces do I put on the shelf?', 'a high quantile, given by the two prices'], ['Is the truck large enough?', 'a very high quantile of the <b>sum</b>, not the sum of the quantiles'], ['Do we need a second shift?', 'the chance that the demand is above the capacity'], ['What do I write on the slide?', 'the average, <b>and</b> how wrong it usually is']])}
<p>Look at the third row, because it is often calculated wrongly. If each of 1,000 products gets a truck space for its very good week, the truck is far too large. Their good weeks do not all come together (S7).</p>
<p>In many companies, one number travels through all departments. Sales makes it a little higher, finance a little lower, and purchasing adds "something for safety". Everybody repairs it for his own question, and nobody writes down how. This is why people in the planning meeting (S10) often talk past each other.</p>
<p class="key">First the decision, then the question, then the forecast. Not the other way round.</p>
<div data-ask="2"></div>` },
    { id: 'drill1', lens: 'sc', title: 'Practice: errors and bills', html: '<div data-drills="0-4"></div>' },
    { id: 'pinball', lens: 'math', title: 'A loss that knows the prices', html: R`
<p>We want a machine that answers the question of the buyer. A machine learns by making a loss small. The squared error treats too much and too little in the same way. So a machine with this loss <b>cannot</b> know that an empty shelf is worse. Give it a loss that does. Let $y$ be the demand and $x$ the forecast:</p>
$$L_\tau(y, x) = \begin{cases} \tau\,(y - x) & \text{if } y \ge x \quad \text{(too little)} \\ (1 - \tau)\,(x - y) & \text{if } y < x \quad \text{(too much)} \end{cases}$$
<p>This is the [[pinball loss::Two straight lines with different slopes: too little costs τ for each piece, too much 1 − τ. Its best forecast is the τ quantile]], because its picture looks like the way of a ball. With $\tau = 0.8$, a missing piece costs 0.8, a piece too many 0.2. That is <b>4 to 1</b>, exactly as in our example.</p>
<p>And it is more than similar. Suppose that a missing piece costs $u$ and a piece too many $o$, and take $\tau = \frac{u}{u + o}$. Then</p>
$$\text{bill} = (u + o) \cdot L_\tau(y, x)$$
<p>Check it: too little costs $(u + o) \cdot \frac{u}{u + o} = u$ for each piece. ✓ <b>The loss of the model is the bill of the shop</b>, in another currency. If the model makes its loss small, it saves pounds. The two rooms have become one.</p>
<p>And if both mistakes cost the same? Then $\tau = 0.5$, both slopes are equal, and the loss is half of the absolute error. So the old judge of S6 is not wrong. He is this loss for a shop in which an empty shelf and a full one hurt equally. Do you know such a shop?</p>
<div data-fig="slopes"></div>
<div data-ask="3"></div>` },
    { id: 'proof', lens: 'math', title: 'Why the best forecast is a quantile', html: R`
<p>In the picture, you have pushed $x$ until the curve was lowest. Where was it? Not at the average of the dots, and not in their middle. Let us find out where it must be, always.</p>
<p>Take many demands $y_1, \dots, y_n$ and one forecast $x$ for all of them. Push $x$ up by one small step $\varepsilon$. For each demand <b>above</b> $x$, you miss a little less, so the loss falls by $\tau\varepsilon$. For each demand <b>below</b> $x$, you have a little more too much, so the loss rises by $(1 - \tau)\varepsilon$. Let $b$ be the share of the demands below $x$. Then the slope of the average loss is</p>
$$(1 - \tau)\,b - \tau\,(1 - b) = b - \tau$$
<p>All other terms cancel. If fewer than the share $\tau$ lie below $x$, the slope is negative, so go up. If more lie below, go down. The lowest point is where $b$ passes $\tau$, and that is the <b>$\tau$ quantile</b>. $\blacksquare$ It is the newsvendor of S8, found again by a machine that has never heard of him.</p>
<p>Notice what is missing in the formula: <b>how far</b> away the points are. It only counts how many are above and below. Move the largest demand from 100 to 10,000. The best $x$ does not move. This makes the quantile robust against one crazy week. And it is also a weakness, as you will see with the trees.</p>
<div data-run="2"></div>
<div data-ask="4"></div>` },
    { id: 'judges', lens: 'math', title: 'Every judge has a favorite', html: R`
<p>The proof has shown a pattern that is larger than this one loss. A loss looks like a judge who comes after the forecast. In truth he stands before it. For each loss, there is one number that it wants to hear:</p>
${tab(['Loss', 'Best forecast', 'For 10, 20, 30, 100'], [['Squared error', 'average', '40'], ['Absolute error', 'middle (median)', 'every number from 20 to 30'], ['Pinball with τ = 0.8', '80% quantile', '100'], ['Error in percent of the demand', '<b>much too low</b>', '10 to 20']])}
<p>The last row is dangerous, and it is popular. If you forecast 100 and 10 come, the error is 900%. If you forecast 10 and 100 come, it is only 90%. So the forecaster learns to say small numbers. He does not cheat, he only does what he is paid for. The shelf is empty, and his report looks fine.</p>
<p>Tilmann Gneiting has turned this into a rule. {{gne}} Either you tell the forecaster <b>which loss</b> will judge him. Or you tell him <b>which number</b> you want (the average, a quantile), and then use a loss that rewards exactly this number. To ask for "a forecast" and choose a judge afterwards makes no sense.</p>
<div data-run="3"></div>
<div data-ask="5"></div>` },
    { id: 'drill2', lens: 'math', title: 'Practice: the pinball loss', html: '<div data-drills="5-9"></div>' },
    { id: 'line', lens: 'math', title: 'A line with 80% below it', html: R`
<p>Until now, one number for all cases. But we know something about each case: the sales of the last weeks. So the quantile must depend on them. In K1 you drew a line through the <b>middle</b> of a cloud. Now draw one with 80% of the points below it. Roger Koenker and Gilbert Bassett called this [[quantile regression::A regression that fits a chosen quantile, not the average. It makes the pinball loss of the errors small]] in 1978. {{koe}}</p>
<div data-fig="fan"></div>
<p>Each point is a product on one Monday: what it sold before (to the right), and what it sold in the next four weeks (up). Move the level. The lines open like a <b>fan</b>. For small products, the 20% and the 80% line are near to each other. For large ones they are far apart. A line for the average, and then "30 pieces on top for everybody", cannot describe this.</p>
<p>And how do you find the line? A pinball loss has corners, so there is no formula as in K1. But you know this trick from R11. Split each error into a part above and a part below, $y_i - x_i = u_i - v_i$ with $u_i, v_i \ge 0$:</p>
$$\min \sum_i \tau\, u_i + (1 - \tau)\, v_i \qquad \text{with} \qquad a + b\,z_i + u_i - v_i = y_i$$
<p>It is a <b>linear model</b>, so if you can solve R2, you can do quantile regression. The simplex method also tells you something nice: the best line goes exactly through as many points as it has coefficients, here two. And of 220 points, 175 lie below the 80% line, while 80% of 220 is 176. It is the slope argument from before, only that the line now has two numbers to choose.</p>
<div data-ask="6"></div>` },
    { id: 'lines', lens: 'data', title: 'Four numbers and a price', html: R`
<p>Now for the shop. For each product we use only four things: 1, the sales of the last 4 weeks, of the last 13 weeks (for four weeks), and of the same weeks one year ago. We teach the line with cases from the past: 3,681 products on four earlier Mondays. The weight of a case is its <b>price</b>, because a missing lamp hurts more than a missing pencil. So the line makes the real bill small, in pounds.</p>
<p>It must fight against the best tool of K6, 150 trees that know 15 facts, and that have learned the average. Who wins?</p>
${tab(['Plan', 'Taught with', 'Bill, pounds a year'], [['Line for the average', 'squared error', '709,000'], ['Trees for the average', '150 trees and 15 facts', '567,000'], ['<b>Line for 80%</b>', 'pinball loss and prices', '<b>541,000</b>']])}
<p>A straight line with four numbers beats the trees, because it was asked the right question. Compare it with its twin in the first row, too: the same line, the same data, only another loss. That is worth 168,000 pounds.</p>
<p>The coefficients tell you what it has learned: $4.5 + 0.77 \cdot \text{last 4} + 0.34 \cdot \text{last 13} + 0.14 \cdot \text{last year}$. Together the three weights make 1.25. So it puts a quarter on top, and 4 pieces for everybody, although nobody has told it to do this.</p>
<p>Gah-Yi Ban and Cynthia Rudin studied exactly this step: from the facts directly to the order, without a forecast in between. {{br19}}</p>
<div data-run="4"></div>
<div data-ask="7"></div>` },
    { id: 'near', lens: 'data', title: 'Ask the neighbors', html: R`
<p>A line is one way to use the past. There is another one without any line and without any loss, and it leads us back to R11. There, the past weeks were our futures, each with the same chance. But for the red bowl on this Monday, not all of the past is equally interesting. A week in which something similar was growing in a similar season says more. So:</p>
<ol><li>Find the 100 cases of the past that look <b>most similar</b> to the red bowl today: similar growth, similar season, similar size.</li>
<li>Look at what really happened to them in the next four weeks (as a multiple of their usual sales).</li>
<li>These are 100 futures. Take the order that is best for them: here, their 80% quantile.</li></ol>
<p>Dimitris Bertsimas and Nathan Kallus described this for all problems with a decision. {{bkl}} The machine learning only chooses the <b>weights of the past cases</b>. Then the optimization of R11 does the rest. It also works for problems without a formula like the quantile: for trucks, teams and halls.</p>
<p>How many neighbors should you ask? Think of the two ends first, one neighbor and all of them.</p>
${tab(['Neighbors', '1', '5', '20', '100', '500', '2,000'], [['Bill, 1,000 pounds a year', '896', '643', '566', '<b>550</b>', '545', '558']])}
<p>With one neighbor, you copy the luck of one other product. With 2,000, you ask everybody, and the word "similar" loses its meaning. It is the same balance as in K2. Between 100 and 500 it hardly matters.</p>
<div data-run="5"></div>
<div data-ask="8"></div>` },
    { id: 'drill3', lens: 'math', title: 'Practice: lines and neighbors', html: '<div data-drills="10-13"></div>' },
    { id: 'aim', lens: 'tech', title: 'Trees learn from slopes', html: R`
<p>The line knew only four facts, and still it won. What if the trees get the right question, too? Boosting (K4) asks after each round: in which direction must each forecast move? The answer is the slope of the loss. For the squared error, the slope is the error itself: large errors shout loudly. For the pinball loss there are only two answers:</p>
$$\text{too low: } -\tau \qquad\qquad \text{too high: } 1 - \tau$$
<p>It says only "up" or "down", and not a word about how far. This is the weakness that we have found in the proof. So how large should the step be? LightGBM helps itself in two stages. First it builds the tree with these slopes. Then it goes into each leaf again, looks at the errors in it, and takes their <b>$\tau$ quantile</b> as the value of the leaf. This is the proof from Part 2, once for each leaf.</p>
<p>You write one word: <code>objective="quantile"</code>, and <code>alpha=0.8</code>. All the rest stays as in K6. But two warnings, because this one word changes more than you see.</p>
<p>The first is about <b>the scale</b>. Our trees learn the ratio "sales divided by usual sales", so that large and small products fit into one table (K6). For the average, we gave more weight to large products. With the pinball loss, very different weights make the trees of LightGBM run away. We tried it, and the forecasts exploded. So here every case has the same weight.</p>
<p>The second is about <b>few examples above</b>. For the 80% quantile, one fifth of the examples show the way, but for 99% it is one in a hundred. So high quantiles need much more data.</p>
<div data-run="6"></div>
<div data-ask="9"></div>` },
    { id: 'ladder', lens: 'sc', title: 'Which step saves how much?', html: R`
<p>These trees are the winner of the race. But we changed two things at once: a better forecast (trees) and a better question (80%). Which one was important? If you do not know it, you do not know where to spend your next month. Let us go step by step. The number "30% on top" or "40% on top" was chosen on the seven Mondays before the test.</p>
<p>Before you click, bet: which of the three steps saves most, and which one least?</p>
<div data-fig="ladder"></div>
<p><b>The right question is worth 103,000 pounds.</b> And it costs nothing, because you only multiply the old forecast by 1.3, which is one line in the program. <b>The better forecast is worth another 73,000.</b> So a good forecast is not useless! Both steps together bring the bill from 669,000 to 493,000.</p>
<p>Is this only the order in which we have climbed down? Begin with the forecast: the trees for the average, without any factor, cost 567,000, as you have seen. Then they save 102,000, and the factor the rest. So both are worth about the same, and neither can replace the other. But one of them needs a model, and the other one a multiplication. Begin with the multiplication.</p>
<p><b>To learn everything in one step brings 14,000 more.</b> It sounds the most modern, and it brings the least.</p>
<p>Four scientists and a German bakery chain compared the same levels one after the other. {{h19}} There, too, the better forecast brought much more than the learning in one step.</p>
<p>Is 14,000 real, or luck? Draw 1,000 products with replacement, again and again (T10): the difference lies between 4,000 and 26,000. It is probably real for these four Mondays. But they are only four, and all of them in autumn.</p>
<div data-run="7"></div>
<div data-ask="10"></div>` },
    { id: 'honest', lens: 'data', title: 'Do 80% really mean 80%?', html: R`
<p>A model says: "With this order, you have enough for 80 of 100 products." Somebody will order for half a million pounds because of this sentence. How do you check it? You cannot check it for one product. If the shelf was empty, this may be one of the 20 cases. But you can count over all of them. If 80% are promised, about 800 of 1,000 products must have enough. A model whose promises come true is [[calibrated::If a model says 80%, it happens in about 80 of 100 cases. Checked by counting over many forecasts]].</p>
<div data-fig="calib"></div>
<p>Over all products, the model promised 80% and reached 78%, and it promised 50% and reached 50%, which is very good. Our rule "average times 1.4" also reaches 79%. So both are honest. Why is the pinball model still better?</p>
<p>Because "honest" is not enough. If you order for each product the 80% quantile of <b>all</b> products together, you are honest, too, but useless. Gneiting, Balabdaoui and Raftery say that you should be as <b>sharp</b> as possible, but only if you are calibrated. {{gbr}} Sharp means that the difference between the low and the high quantile is small. So be honest first, and then narrow.</p>
<p>The pinball loss rewards both at the same time. This is why it is a good judge, not only a good teacher.</p>
<div data-ask="11"></div>` },
    { id: 'drill4', lens: 'data', title: 'Practice: leaves, ladders, promises', html: '<div data-drills="14-18"></div>' },
    { id: 'prices', lens: 'sc', title: 'A bag in January, a Christmas tree in January', html: R`
<p>We have fought for the right question, and we have asked it only once. So far, a piece too many cost 10% of its price, for every product. This is not realistic. A paper bag that is left over will be sold next month. A Christmas ornament that is left over in January waits for eleven months, or is sold for half the price. Let us use three groups:</p>
${tab(['Group', 'Products', 'A piece too many costs', 'Best level'], [['Sold all year: paper, bags, kitchen, light', '481', '5% of the price', '0.40 / 0.45 = <b>89%</b>'], ['Fashion: decoration, toys, garden', '452', '20%', '0.40 / 0.60 = <b>67%</b>'], ['Christmas', '67', '60%', '0.40 / 1.00 = <b>40%</b>']])}
<p>Read the last line again. For a Christmas article, the best order is now <b>below</b> the middle! It is better to sell out in 6 of 10 cases than to keep the rest until next winter. This feels wrong, because "we want to be able to deliver" is a good sentence for bags. But for Christmas trees it is an expensive one.</p>
<p>One rule for all ("average times 1.3", the best factor of the Mondays before) costs 606,000 pounds a year with these prices. If each product gets its own level: <b>560,000</b>. This is 8% less, with the same trees and the same data. No new model. Only the right question for each product.</p>
<div data-ask="12"></div>` },
    { id: 'curve', lens: 'tech', title: 'Keep the whole curve', html: R`
<p>But now you have three groups, and tomorrow somebody changes a price. Must you train a new model for each level? To answer every question, do not keep one number for a product. Keep the <b>curve</b>: the forecast for the levels 20%, 35%, 50%, 65%, 80% and 90%. Between them, draw a straight line. Then a change of the price needs no new training. You only read at another place.</p>
<div data-fig="curve"></div>
<p>Compare two products. The gift bag for Christmas has the higher middle: 383 pieces, the red bowl 283. Which one do you order more of? The bag is ordered at 40%, and the bowl at 89%. So the bag gets <b>300</b> pieces, and the bowl <b>511</b>. The product that will probably sell more gets less. And the width is different for each product, and it changes every Monday. This is the information that a single number throws away.</p>
<p>One small repair is necessary. We trained six models that do not know each other. Sometimes, the 80% model says 50 and the 90% model says 48. This is impossible: a higher level can never need less. In our tests, it happens for about 1% of the neighboring pairs. It is called <b>crossing</b>, and the repair is simple: never go down. Take the maximum of all lower levels.</p>
<div data-ask="13"></div>` },
    { id: 'holes', lens: 'data', title: 'Honest on average, wrong for Christmas', html: R`
<p>"80% promised, 78% reached." The director is happy. But we have just seen that the products are not all alike. So count for each family alone:</p>
${tab(['Family', 'Paper', 'Decoration', 'Garden', 'Kitchen', 'Bags', 'Christmas', 'Light', 'Toys'], [['Reached at 80%', '80%', '77%', '82%', '81%', '81%', '<b>69%</b>', '73%', '82%']])}
<p>For Christmas articles, the promise fails: only 69%. Why? The model has seen exactly <b>one</b> Christmas in its life. This is far too little to know how different two Christmases can be. The average over all products hides the hole, because Christmas has only 67 of 1,000 products.</p>
<p>This can happen in every large system. A promise that is true for all together can be false for the group that matters. So always check it in groups: by family, by size, by season, by Monday. The four Mondays reached 79%, 81%, 80% and 72%. The last one was in November, when everything grew faster than ever.</p>
<p>What do you do with a hole that you cannot close with data? You tell people. "For Christmas articles, the model is too brave. Please look at the 20 most expensive ones yourself." This is no weakness of the project, but a part of it.</p>
<div data-run="8"></div>
<div data-ask="14"></div>` },
    { id: 'drill5', lens: 'data', title: 'Practice: levels and curves', html: '<div data-drills="19-22"></div>' },
    { id: 'money', lens: 'math', title: 'One purse for all products', html: R`
<p>Each product has its best order now, and nobody has asked who pays. The orders of one Monday cost 258,000 pounds on average, if we pay 60% of the sales price for each piece. Now the bank says: "You get less." Suddenly, the 1,000 products are connected. A pound for the lamps is missing for the bags.</p>
<p>You know the tool from T15 and S18: give the money a <b>price</b>. Imagine that each pound that you spend today costs $\lambda$ additional pounds. Then one more piece of a product with purchase price $c$, missing cost $u$ and left-over cost $o$ is worth it if</p>
$$u \cdot P(D > x) \;>\; o \cdot P(D \le x) + \lambda c$$
<p>On the left is what the piece saves if it is needed. On the right is what it costs if it is not needed, and the price of the money that it blocks. Solve it for the level:</p>
$$\boxed{\ P(D \le x) = \frac{u - \lambda c}{u + o}\ }$$
<p>For $\lambda = 0$ it is the old rule. If $\lambda$ rises, <b>all</b> levels fall, but not by the same step: for a product with a large $u + o$, by less. Now turn the price up until the orders fit into the purse. One number for 1,000 products.</p>
<p>What happens if the money becomes very expensive? As soon as $\lambda c \ge u$, the level is zero or below, and this product gets nothing. Not because it is bad, but because its pound earns more somewhere else. You have seen the same in T15, when the third channel stayed dry.</p>
<div data-fig="budget"></div>
<p>Because we kept the curves, this takes a few milliseconds. No training, no solver with 1,000 variables.</p>
<div data-ask="15"></div>` },
    { id: 'cut', lens: 'sc', title: 'How companies really save', html: R`
<p>Is this price only a toy for mathematicians? A buyer without it has to help himself, too. The purse has only 60% of the money on every Monday. Here are four ways to live with it. Which of the last three sounds most reasonable to you?</p>
${tab(['Rule', 'Bill, pounds a year'], [['(No limit)', '560,000'], ['One price λ for the money', '<b>688,000</b>'], ['Cut every order by 40%', '715,000'], ['First the products with the most money, until the purse is empty', '988,000'], ['First the cheap products, until the purse is empty', '1,012,000']])}
<p>"First come, first served" is a disaster: 300,000 pounds more. Some products get everything, others nothing at all. And the first pieces of a product are always the most valuable ones, because they are almost surely sold. Whoever fills one shelf completely takes these first pieces away from many others.</p>
<p>But look at the second rule. The simple cut by 40% is only 4% worse. So if you have no curves and no time, it is not stupid, and honest mathematics also says this.</p>
<p>And the price itself is a message. On the four Mondays, $\lambda$ was between 0.21 and 0.25. This means: <b>one more pound in the purse saves 21 to 25 pence</b> within four weeks. If the bank asks for 1% interest a month, take the money. You know this sentence from R3: the shadow price tells you what to negotiate about.</p>
<div data-run="9"></div>
<div data-ask="16"></div>` },
    { id: 'flat', lens: 'math', title: 'The first pounds are free', html: R`
<p>Sometimes you do not need to fight for the money. Go back to the picture and move $\lambda$ from 0 to 0.05. The orders fall from 258,000 to 225,000 pounds, and that is <b>13% less money</b>. But the bill rises only from 560,000 to 563,000, by <b>half a percent</b>.</p>
<p>Why is this almost free? At the best point, the slope is zero (T8). A small step away from it costs almost nothing. The last pieces of each order were nearly worthless: they cost in storage almost as much as they save.</p>
<p>So if somebody says "Your model wants too much stock", do not defend each piece. Offer him 10% less, because it costs you almost nothing. But then the curve becomes steep. The next 33,000 pounds cost 25,000 a year, and after that it gets worse and worse. So show the whole curve, and let him choose the point. (You did the same with the fear in R11.)</p>
<div data-ask="17"></div>` },
    { id: 'drill6', lens: 'math', title: 'Practice: a price for money', html: '<div data-drills="23-26"></div>' },
    { id: 'bridge', lens: 'sc', title: 'The bridge', html: R`
<p>For orders, we could put the prices into the loss, and all was well. What about decisions that are not a quantity? Every morning, a truck chooses between two roads. The ring road always takes <b>45 minutes</b>. The harbor road crosses a bridge that opens for ships. You know in advance how many ships want to pass: from 0 to 10. And you have a list of 250 past days. (The days are invented.)</p>
<p>The data scientist fits a line (K1), $\text{minutes} = 27.5 + 2.95 \cdot \text{ships}$, and it explains 59% of the variance. The rule is to take the harbor road if the line says less than 45, so up to 5 ships.</p>
<p>Move the line down slowly. Watch two numbers at the same time: the error of the forecast, and the days on the wrong road.</p>
<div data-fig="bridge"></div>
<p>Look at the points. Up to <b>7</b> ships, the harbor road takes about 35 minutes. Then the bridge stays open, and it takes 61. On days with 6 or 7 ships, the line says "ring road", and this is wrong. It happens on <b>49 of 250 days</b>.</p>
<p>Now move the line down, by only 3.5 minutes. As a forecast, it becomes <b>worse</b>: the average error rises from 6.6 to 7.2 minutes. But it now crosses the 45 minutes between 7 and 8 ships. The truck takes the wrong road on only <b>one</b> day. The average trip falls from 39.6 to 37.9 minutes. The truck does not care whether the line is right at 2 ships. It only cares on which side of 45 it is.</p>
<div data-ask="18"></div>` },
    { id: 'regret', lens: 'math', title: 'Judge the decision', html: R`
<p>So the best line for the truck is not the best line. Adam Elmachtoub and Paul Grigas made a method of this: "Smart predict, then optimize". {{elg}} Their loss does not ask how far the forecast is from the truth. It asks what the <b>decision</b> has cost that you made because of it:</p>
$$\text{loss}(\hat c, c) = \text{cost of the choice made with } \hat c \;-\; \text{cost of the best choice for } c$$
<p>It is the regret of R6, used as a teacher. An error of 20 minutes that leads to the same road costs <b>nothing</b>. An error of 2 minutes that leads to the wrong road costs all of the difference.</p>
<p>There is one difficulty. If you move the line by a tiny step, the decisions usually do not change at all, and then suddenly one of them jumps. So this loss is flat, with steps. Its slope is zero almost everywhere, and boosting learns nothing from it. Their paper builds a smooth substitute, with the help of duality (R3). For our line with two numbers, you can simply try all positions.</p>
<p>And what about our orders? For the newsvendor, the loss of the decision <b>is</b> the pinball loss, times a constant. So we were lucky, because it has slopes everywhere.</p>
<p>When do you need this? If the model is <b>too simple</b> for the truth, as our line. Then it must be wrong somewhere, and you tell it where this is allowed. Trees with 250 days would find the step at 8 ships, and be right in both senses. A model that knows the truth makes every judge happy.</p>
<div data-run="10"></div>
<div data-ask="19"></div>` },
    { id: 'chain', lens: 'sc', title: 'What is a better forecast worth?', html: R`
<p>We began with two rooms. You have now seen what it is worth to open the door between them. So before you start to improve a forecast, go through this list. It begins at the end, with the decision, as Bellman did:</p>
<ol><li><b>Which decision will change?</b> If nobody does anything differently, the worth is zero. (R11: the places were fixed for a year.)</li>
<li><b>What does a mistake cost,</b> in both directions? Ask for the two prices. An estimate is enough: from 4 : 1 to 5 : 1, the level only moves from 80% to 83%.</li>
<li><b>What does the simple rule cost?</b> The old forecast with a good factor. Often it takes half of the win.</li>
<li><b>Test in pounds</b>, on weeks that the model has never seen, with the real decision rule.</li>
<li><b>Who is hurt?</b> Check the promise in groups.</li>
<li><b>What is it worth to go on?</b> In our shop: from 493,000 to 479,000. Is this more than your salary for these months?</li></ol>
<p>And do not forget the other levers. In S7, a shorter delivery time brought more than the same money in stock. In project 5, telephone calls to half of the large customers saved 49,000 pounds a year, almost as much as the trees. A forecast tells you what you do not know. Sometimes it is cheaper to <b>ask the customer</b>.</p>
<p class="key">A forecast has no value of its own. It gets its value from the decision that it changes.</p>
<div data-ask="20"></div>` },
    { id: 'answers', lens: 'sc', title: 'Three letters', html: R`
<p>Three letters. Each writer is proud of a number, and each number belongs to another question.</p>
<p>The head of planning looks at your new model: "Its error is 67%, and the old one had 51%. And you want us to use it? Every consultant will laugh at us."</p>
<div data-essay="0"></div>
<p>The head of finance: "On Monday there is only 60% of the money. I have told the buyers to order the most important products first, until it is gone."</p>
<div data-essay="1"></div>
<p>A colleague says: "Our rule 'average times 1.4' is so primitive. Give me three months, and I will replace it by a model that learns the order directly. It costs 14,000 pounds a year less, and I have tested it." What do you answer?</p>
<div data-essay="2"></div>` },
    { id: 'drill7', lens: 'sc', title: 'Practice: decisions', html: '<div data-drills="27-31"></div>' }],
  mine: [[R`Explain it`, R`Explain with four numbers, 10, 20, 30 and 100, why the forecaster and the buyer want different answers, and why nobody is wrong.`], [R`Use it`, R`Choose something that you must estimate in advance, such as the time to the airport. What does too little cost, and what too much? Which share of the days should your plan be enough, and is it so today?`], [R`Doubt it`, R`A model says "80% reached 78%". Which groups do you count alone before you believe it, and what do you do with a group for which the promise fails?`]],
  asks: [
    { q: 'The buyer orders 100 although the average is 40. Is he a pessimist?', opts: [['No. A missing piece costs four times as much as one too many', 'His number answers the question of the prices.'], ['Yes, he should trust the forecast', 'The forecast answers another question.'], ['Yes, because 100 comes only in one of four months', 'And in this month 60 missing pieces cost 240 pounds.']] },
    { q: 'Why did the forecast of the middle win in pieces and lose in pounds?', opts: [['It has too little in one half of the cases, and too little is expensive here', 'It was made to be in the middle.'], ['Its trees are worse', 'They are the same trees.'], ['The error in pieces was calculated wrongly', 'It is right, and it measures something else.']] },
    { q: 'You need the space of a warehouse that is large enough in 95% of the weeks. What do you do?', opts: [['Forecast the 95% quantile of the sum of all products', 'The peaks of the products do not come together.'], ['Add up the 95% quantiles of all products', 'Much too large (S17).'], ['Add up the averages', 'Too small in every second week.']] },
    { q: 'A missing piece costs 9 pounds, a piece too many 3. Which τ?', opts: [['0.75', '9/(9 + 3).'], ['0.9', 'The left-over cost belongs into the denominator, too.'], ['0.33', 'This is 3/9.']] },
    { q: 'For τ = 0.8, 70% of the demands lie below your x. What do you do?', opts: [['Go up. The slope is 0.7 − 0.8 = −0.1', 'The loss still falls.'], ['Go down', 'Then even fewer lie below.'], ['Stay, it is almost right', 'It still pays to go up.']] },
    { q: 'A company pays its forecasters a bonus for a small error in percent. What will happen?', opts: [['The forecasts become too low', 'Too high can cost 900%, too low never more than 100%.'], ['The forecasts become too high', 'This would be expensive for the bonus.'], ['They become better in every way', 'Only for this judge.']] },
    { q: 'Of 1,000 points, how many lie below the best 90% line, about?', opts: [['900', 'The share below is the level, except for the few points on the line.'], ['100', 'These are above.'], ['It depends on the slope of the line', 'For each cloud, it is about 900.']] },
    { q: 'Why did we use the price as the weight of a case?', opts: [['Then the loss that the line makes small is the bill in pounds', 'A missing lamp counts more than a missing pencil.'], ['Expensive products are easier to forecast', 'Not in general.'], ['The solver needs weights', 'It works without them, too.']] },
    { q: 'What are the 100 neighbors in the language of R11?', opts: [['The futures, chosen for this product on this Monday', 'Each one with the chance 1/100.'], ['The first stage', 'This is the order.'], ['The cuts', 'There are none here.']] },
    { q: 'What does a tree learn from the slope of the pinball loss?', opts: [['Only if the forecast must go up or down', 'The size of the step comes from the quantile in the leaf.'], ['How large the error is', 'This would be the squared error.'], ['The price of the product', 'It is only inside τ.']] },
    { q: 'You have one afternoon. What do you do first in a company that orders the average forecast?', opts: [['Find the factor for the old forecast, with the two prices', 'The first step of the ladder, and the largest one.'], ['Train a new model with the pinball loss', 'It brings the least, and takes the longest.'], ['Collect more data', 'Later.']] },
    { q: 'A model orders the same 80% quantile for every product, a pencil or a lamp. 80% of the products have enough. What is it?', opts: [['Calibrated, but not sharp', 'Its promise is true, and its orders are useless.'], ['Sharp, but not calibrated', 'It is the other way round.'], ['A good model', 'It has not looked at the products at all.']] },
    { q: 'Christmas trees cost 60% of their price if they are left over, and 40% are lost if one is missing. Where is the best order?', opts: [['Below the middle, at the 40% quantile', 'Too much is more expensive than too little.'], ['At the 60% quantile', 'It is 0.4/(0.4 + 0.6).'], ['High, because Christmas comes only once', 'This is exactly why it must be low.']] },
    { q: 'The purchase price of a product rises, and so does its left-over cost. What must you do with six stored levels?', opts: [['Calculate the new level and read the curve there', 'No training.'], ['Train all models again', 'The demand has not changed.'], ['Order 10% less', 'How much less depends on the width of the curve.']] },
    { q: '"The model is calibrated: 78% reached, 80% promised." What do you ask?', opts: [['In which groups did you check it?', 'An average can hide a hole of 69%.'], ['Why not 80.0%?', '2 points are small.'], ['How many trees does it have?', 'This does not help you.']] },
    { q: 'The money becomes tight. Whose level falls most?', opts: [['That of products with a low sum u + o, compared with their purchase price', 'The step is λc/(u + o).'], ['All by the same number of points', 'Only if c/(u + o) is the same.'], ['That of the most expensive products', 'The price alone decides nothing. It is in all three costs.']] },
    { q: 'λ is 0.25 on this Monday and 0.21 on the next one. What does this tell you?', opts: [['Money is a little more valuable on the first Monday. Move some of it there, if you can', 'With one purse for all Mondays, both would be the same.'], ['The model is wrong on one of them', 'The demand is different.'], ['On the second Monday, the products are cheaper', 'We know nothing about this.']] },
    { q: 'Why could the shop save 13% of its orders for almost nothing?', opts: [['Near the best point, the curve is flat', 'The last pieces brought almost nothing.'], ['The forecasts were too high', 'They were nearly right.'], ['The left-over cost was forgotten', 'It is inside the bill.']] },
    { q: 'The new line is worse as a forecast and better for the truck. When must you not use it?', opts: [['To tell the customer when the truck arrives', 'This is another question. It needs another number.'], ['On days with many ships', 'There it decides correctly.'], ['It can be used for everything', 'It is 3.5 minutes too low on average.']] },
    { q: 'Forecasts for two suppliers: 100 and 120 euros. In truth 150 and 160. How large is the loss of the decision?', opts: [['0', 'You take the first one, and it is the cheaper one.'], ['50', 'This is the error of the forecast.'], ['10', 'This is the distance of the two true prices.']] },
    { q: 'What is the first question before you improve a forecast?', opts: [['Which decision will change?', 'Without another decision, the worth is zero.'], ['Which algorithm is the newest?', 'It comes much later.'], ['How large is the error?', 'It only becomes interesting with the prices of a mistake.']] }],
  essays: [
    { q: 'Answer the head of planning. Explain it without formulas.', min: 60, answer: 'You are right, as a forecast of the demand, the new number is worse. But it is no forecast of the demand. It is an answer to another question: how many pieces must be on the shelf, if a missing piece costs us four times as much as one too many? For this, the number must be higher than what we expect. In four of five cases something is left over, and this is what we want, because it is cheap. If you measure such a number with the usual error, it looks bad. So let us measure it with money. On the last four Mondays, which the model had never seen, the old orders would have cost 669,000 pounds, calculated for a year, and the new ones 479,000. For the budget and for the slide, we still use the forecast of the average. I suggest that we give both numbers different names: "expected sales" and "order quantity". Then nobody will laugh.', points: ['The number answers another question', 'Too little is more expensive than too much, so it must be high', 'Compared in pounds, on unseen weeks', 'The average is still needed for other purposes', 'Two names for two numbers'] },
    { q: 'What do you propose to the head of finance? Say what his rule costs, what your rule does, and what one more pound is worth.', min: 60, answer: 'We can live with 60% of the money, but not with this rule. If the most important products get everything first, about half of the money goes into last pieces that we probably do not need, and other products get nothing at all. On four test Mondays, this would have cost 988,000 pounds a year, in place of 560,000 without a limit. If every product gets a little less, it is only 688,000. Our program finds one price for the money and lowers all levels until the sum fits. If the program is not ready on Monday, simply cut every order by 40%. This is almost as good, 715,000. And one more number for your talk with the bank: at this limit, one additional pound saves us 21 to 25 pence within four weeks. If the credit costs less than this, and it does, we should borrow. By the way, the first 13% are almost free. If 87% of the money would be possible, we would hardly feel it.', points: ['Never fill one product and leave the others empty', '988,000 against 688,000', 'A simple rule for Monday: cut all by the same share', 'The shadow price: 21 to 25 pence for each pound', 'The first 13% cost almost nothing'] },
    { q: 'Would you start this project? Compare it with what else could be done in three months.', min: 60, answer: 'I believe your number, and I like the idea. But let us calculate. 14,000 pounds a year is less than three months of your work cost the company, so it pays for itself after a year at the earliest. And the number is not certain: it comes from four Mondays in one autumn, and if we draw other products, it lies between 4,000 and 26,000. A new model also needs care every month, and more people who understand it. The primitive rule can be explained in one sentence. In the same three months, there are larger things to win. Different levels for bags, fashion and Christmas articles save 46,000 pounds with the forecasts that we already have. And calls to our largest customers saved about 49,000 in our last project. So I propose: first the levels, then the calls. We let your model run beside the rule, for free, on each Monday. If it wins for half a year, we switch.', points: ['14,000 against the cost of three months', 'The uncertainty: 4,000 to 26,000, four Mondays', 'Care and explanation cost something, too', 'Larger levers first: levels for each group, calls', 'Let it run beside the rule and measure'] }],
  runs: [
    { task: 'The small example. Which order has the smallest average error, and which one the smallest bill?', start: IMP + R`demand = np.array([10, 20, 30, 100])
missing, left = 4, 1

def error(x):
    return             

def bill(x):
    return (missing * np.maximum(demand - x, 0) + left *             ).mean()

for x in (25, 40, 60, 80, 100):
    print(f"order {x:3d}: error {error(x):5.1f} pieces, bill {bill(x):5.1f} pounds")
best = min(range(121), key=bill)
print("smallest bill:", best, "quantile:", np.quantile(demand, missing / (missing + left), method="higher"))`, check: R`
assert error(25) == 25 and bill(25) == 85 and best == 100, "The error counts both sides equally. The bill needs what is left over: x minus the demand, if this is positive"`, hint: '<code>np.abs(demand - x).mean()</code> and <code>np.maximum(x - demand, 0)</code>', answer: IMP + R`demand = np.array([10, 20, 30, 100])
missing, left = 4, 1

def error(x):
    return np.abs(demand - x).mean()

def bill(x):
    return (missing * np.maximum(demand - x, 0) + left * np.maximum(x - demand, 0)).mean()

for x in (25, 40, 60, 80, 100):
    print(f"order {x:3d}: error {error(x):5.1f} pieces, bill {bill(x):5.1f} pounds")
best = min(range(121), key=bill)
print("smallest bill:", best, "quantile:", np.quantile(demand, missing / (missing + left), method="higher"))`, done: 'The order of the plans is exactly reversed. Change <code>missing</code> to 1, and both people agree.' },
    { files: 1, task: 'The race of the six candidates. Write both judges: the error in pieces (WAPE) and the bill in pounds.', start: IMP + R`from many import *

price = shop["price"].to_numpy()
trees = pd.read_csv("quantiles.csv")                       # forecasts, made only with the weeks before each Monday
mondays = [88, 92, 96, 100]
plans = {"last 4 weeks": lambda t: window(t - 4, t), "smoothing": smooth, "smoothing + 30%": lambda t: 1.3 * smooth(t),
         "trees, average": lambda t: trees[f"mean_{t}"].to_numpy(), "trees, middle": lambda t: trees[f"q50_{t}"].to_numpy(),
         "trees, 80%": lambda t: trees[f"q80_{t}"].to_numpy()}
result = {}
for name, plan in plans.items():
    wrong = sold = pounds = 0
    for t in mondays:
        d, x = answer(t), plan(t)
        wrong += np.abs(d - x).sum()
        sold += d.sum()
        pounds += (                    ).sum()
    result[name] = wrong / sold, pounds * 13 / 4               # 13 periods of four weeks are one year
    print(f"{name:16s} error {result[name][0]:.1%}   bill {result[name][1]:8,.0f}")
print("smallest error:", min(result, key=lambda k: result[k][0]))
print("smallest bill: ",                    )`, check: R`
assert abs(result["trees, 80%"][1] - 479024) < 500 and abs(result["trees, middle"][1] - 621003) < 500, "40% of the price for each missing piece, 10% for each piece too many"`, hint: '<code>0.4 * price * np.maximum(d - x, 0) + 0.1 * price * np.maximum(x - d, 0)</code>. In the last line, sort by the second number.', answer: IMP + R`from many import *

price = shop["price"].to_numpy()
trees = pd.read_csv("quantiles.csv")                       # forecasts, made only with the weeks before each Monday
mondays = [88, 92, 96, 100]
plans = {"last 4 weeks": lambda t: window(t - 4, t), "smoothing": smooth, "smoothing + 30%": lambda t: 1.3 * smooth(t),
         "trees, average": lambda t: trees[f"mean_{t}"].to_numpy(), "trees, middle": lambda t: trees[f"q50_{t}"].to_numpy(),
         "trees, 80%": lambda t: trees[f"q80_{t}"].to_numpy()}
result = {}
for name, plan in plans.items():
    wrong = sold = pounds = 0
    for t in mondays:
        d, x = answer(t), plan(t)
        wrong += np.abs(d - x).sum()
        sold += d.sum()
        pounds += (0.4 * price * np.maximum(d - x, 0) + 0.1 * price * np.maximum(x - d, 0)).sum()
    result[name] = wrong / sold, pounds * 13 / 4               # 13 periods of four weeks are one year
    print(f"{name:16s} error {result[name][0]:.1%}   bill {result[name][1]:8,.0f}")
print("smallest error:", min(result, key=lambda k: result[k][0]))
print("smallest bill: ", min(result, key=lambda k: result[k][1]))`, done: 'The winner in pieces loses 142,000 pounds a year against the plan with the largest error.' },
    { files: 1, task: 'Test the proof with a real product. Try every order from 0 to 400, and compare the best one with the quantile. Then make the best week ten times larger.', start: IMP + R`from many import *

i = int(np.argmax(shop["name"] == "Red Retrospot Bowl"))
y = np.array([answer(t)[i] for t in range(0, 101, 4)])          # 26 periods of four weeks

def pinball(y, x, tau):
    return np.where(y >= x,       ,          ).mean()

def best(y, tau):
    return min(range(1001), key=lambda x: pinball(y, x, tau))

for tau in (0.2, 0.5, 0.8, 0.9):
    x = best(y, tau)
    print(f"tau {tau}: best order {x}, share of the periods below {np.mean(y < x):.2f}, at or below {np.mean(y <= x):.2f}")
crazy = y.copy()
crazy[y.argmax()] *= 10
print("largest period", int(y.max()), "->", int(crazy.max()), " best order for 80%:", best(y, 0.8), "->", best(crazy, 0.8), " average:", round(y.mean()), "->", round(crazy.mean()))`, check: R`
assert best(y, .8) == np.quantile(y, .8, method="inverted_cdf") and best(crazy, .8) == best(y, .8), "Too little costs tau for each piece, too much 1 - tau"`, hint: '<code>tau * (y - x)</code> and <code>(1 - tau) * (x - y)</code>', answer: IMP + R`from many import *

i = int(np.argmax(shop["name"] == "Red Retrospot Bowl"))
y = np.array([answer(t)[i] for t in range(0, 101, 4)])          # 26 periods of four weeks

def pinball(y, x, tau):
    return np.where(y >= x, tau * (y - x), (1 - tau) * (x - y)).mean()

def best(y, tau):
    return min(range(1001), key=lambda x: pinball(y, x, tau))

for tau in (0.2, 0.5, 0.8, 0.9):
    x = best(y, tau)
    print(f"tau {tau}: best order {x}, share of the periods below {np.mean(y < x):.2f}, at or below {np.mean(y <= x):.2f}")
crazy = y.copy()
crazy[y.argmax()] *= 10
print("largest period", int(y.max()), "->", int(crazy.max()), " best order for 80%:", best(y, 0.8), "->", best(crazy, 0.8), " average:", round(y.mean()), "->", round(crazy.mean()))`, done: 'The share crosses τ exactly at the best order. The crazy period moves the average, but not the quantile.' },
    { task: 'Four judges, one list of demands with a long tail. Find the favorite number of each judge.', start: IMP + R`rng = np.random.default_rng(4)
y = np.ceil(rng.lognormal(3, 0.9, 4000))                         # many small demands, a few very large ones
judges = {"squared":  lambda x: ((y - x) ** 2).mean(),
          "absolute": lambda x: np.abs(y - x).mean(),
          "pinball":  lambda x: np.where(y >= x, 0.8 * (y - x), 0.2 * (x - y)).mean(),
          "percent":  lambda x:              }
favorite = {}
for name, judge in judges.items():
    favorite[name] =               
    print(f"{name:9s} likes {favorite[name]:3d}")
print("average", round(y.mean(), 1), " median", np.median(y), " 80% quantile", np.quantile(y, 0.8))`, check: R`
assert favorite["percent"] < 15 < favorite["absolute"] < favorite["squared"] < favorite["pinball"], "The error divided by the demand. Then try all numbers from 1 to 199"`, hint: '<code>(np.abs(y - x) / y).mean()</code> and <code>min(range(1, 200), key=judge)</code>', answer: IMP + R`rng = np.random.default_rng(4)
y = np.ceil(rng.lognormal(3, 0.9, 4000))                         # many small demands, a few very large ones
judges = {"squared":  lambda x: ((y - x) ** 2).mean(),
          "absolute": lambda x: np.abs(y - x).mean(),
          "pinball":  lambda x: np.where(y >= x, 0.8 * (y - x), 0.2 * (x - y)).mean(),
          "percent":  lambda x: (np.abs(y - x) / y).mean()}
favorite = {}
for name, judge in judges.items():
    favorite[name] = min(range(1, 200), key=judge)
    print(f"{name:9s} likes {favorite[name]:3d}")
print("average", round(y.mean(), 1), " median", np.median(y), " 80% quantile", np.quantile(y, 0.8))`, done: 'The judge who counts in percent likes a number that is far below the middle. Never pay a bonus for it.' },
    { files: 1, wait: 90, task: 'Fit a line for the 80% quantile with the linear solver. Four numbers about each product, and its price as the weight. (<code>linprog</code> wants the model as matrices: first the coefficients, then all u, then all v.)', start: IMP + R`from decide import *
from scipy.optimize import linprog
from scipy.sparse import csr_matrix, eye, hstack

def facts(t):
    return np.c_[np.ones(1000), window(t - 4, t), window(t - 13, t) * 4 / 13, window(t - 52, t - 48)]

past = [56, 64, 72, 80]                                         # Mondays whose four weeks are over
X = np.concatenate([facts(t)[first < t] for t in past])
y = np.concatenate([answer(t)[first < t] for t in past])
w = np.concatenate([price[first < t] for t in past])
n, k, tau = len(y), X.shape[1], 0.8

goal = np.r_[np.zeros(k),       ,       ]           # u: too little, v: too much
A = hstack([csr_matrix(X), eye(n), -eye(n)])                     # X b + u - v = y
b = linprog(goal, A_eq=A, b_eq=y, bounds=[(None, None)] * k + [(0, None)] * (2 * n)).x[:k]
print("line for 80%:", b.round(2), " share of the old cases below, weighted with the price:", np.average(X @ b >= y, weights=w).round(3))

root = np.sqrt(w)
middle = np.linalg.lstsq(X * root[:, None], y * root, rcond=None)[0]        # K1: the line for the average
high, mean = bill(lambda t: np.maximum(0, facts(t) @ b)), bill(lambda t: np.maximum(0, facts(t) @ middle))
print(f"bill: line for the average {mean:,.0f}, line for 80% {high:,.0f}, trees for the average {bill(average):,.0f}")`, check: R`
assert abs(high - 540542) < 3000 and b[1] > .7, "u is what is missing: it costs tau. v is what is too much: 1 - tau. Both times the price"`, hint: '<code>tau * w</code> and <code>(1 - tau) * w</code>', answer: IMP + R`from decide import *
from scipy.optimize import linprog
from scipy.sparse import csr_matrix, eye, hstack

def facts(t):
    return np.c_[np.ones(1000), window(t - 4, t), window(t - 13, t) * 4 / 13, window(t - 52, t - 48)]

past = [56, 64, 72, 80]                                         # Mondays whose four weeks are over
X = np.concatenate([facts(t)[first < t] for t in past])
y = np.concatenate([answer(t)[first < t] for t in past])
w = np.concatenate([price[first < t] for t in past])
n, k, tau = len(y), X.shape[1], 0.8

goal = np.r_[np.zeros(k), tau * w, (1 - tau) * w]           # u: too little, v: too much
A = hstack([csr_matrix(X), eye(n), -eye(n)])                     # X b + u - v = y
b = linprog(goal, A_eq=A, b_eq=y, bounds=[(None, None)] * k + [(0, None)] * (2 * n)).x[:k]
print("line for 80%:", b.round(2), " share of the old cases below, weighted with the price:", np.average(X @ b >= y, weights=w).round(3))

root = np.sqrt(w)
middle = np.linalg.lstsq(X * root[:, None], y * root, rcond=None)[0]        # K1: the line for the average
high, mean = bill(lambda t: np.maximum(0, facts(t) @ b)), bill(lambda t: np.maximum(0, facts(t) @ middle))
print(f"bill: line for the average {mean:,.0f}, line for 80% {high:,.0f}, trees for the average {bill(average):,.0f}")`, done: 'One linear model with 7,366 variables, and a line that beats 150 trees with the wrong question.' },
    { files: 1, wait: 60, task: 'Order without a model. For each product, find the most similar cases of the past, and take the 80% quantile of what happened to them.', start: IMP + R`from decide import *
from scipy.spatial import cKDTree

def looks(t):
    """four numbers that describe a product on Monday t: growth, season, size"""
    s = scale(t)
    return np.c_[np.log(window(t - 4, t) / 4 / s + 0.3), np.log(window(t - 13, t) / 13 / s + 0.3),
                 np.log(window(t - 52, t - 48) / 4 / s + 0.3), 0.3 * np.log(s)]

def neighbors(t, k):
    past = range(52, t - 3, 4)                                       # the four weeks after these Mondays are over
    X = np.concatenate([looks(u)[first < u] for u in past])
    result = np.concatenate([(answer(u) / scale(u))[first < u] for u in past])    # as a multiple of the usual week
    near = cKDTree(X).query(looks(t), k)[1].reshape(1000, k)         # numbers of the k nearest cases
    return scale(t) *                    

bills = {}
for k in (1, 5, 20, 100, 500, 2000):
    bills[k] = bill(lambda t:         )
    print(f"{k:4d} neighbors: {bills[k]:9,.0f} pounds a year")`, check: R`
assert abs(bills[100] - 550293) < 2500 and bills[1] > 850000, "The 80% quantile over the neighbors of each product: axis=1"`, hint: '<code>np.quantile(result[near], 0.8, axis=1)</code> and <code>neighbors(t, k)</code>', answer: IMP + R`from decide import *
from scipy.spatial import cKDTree

def looks(t):
    """four numbers that describe a product on Monday t: growth, season, size"""
    s = scale(t)
    return np.c_[np.log(window(t - 4, t) / 4 / s + 0.3), np.log(window(t - 13, t) / 13 / s + 0.3),
                 np.log(window(t - 52, t - 48) / 4 / s + 0.3), 0.3 * np.log(s)]

def neighbors(t, k):
    past = range(52, t - 3, 4)                                       # the four weeks after these Mondays are over
    X = np.concatenate([looks(u)[first < u] for u in past])
    result = np.concatenate([(answer(u) / scale(u))[first < u] for u in past])    # as a multiple of the usual week
    near = cKDTree(X).query(looks(t), k)[1].reshape(1000, k)         # numbers of the k nearest cases
    return scale(t) * np.quantile(result[near], 0.8, axis=1)

bills = {}
for k in (1, 5, 20, 100, 500, 2000):
    bills[k] = bill(lambda t: neighbors(t, k))
    print(f"{k:4d} neighbors: {bills[k]:9,.0f} pounds a year")`, done: 'No training at all, and 17,000 pounds a year better than the trees for the average.' },
    { files: 1, wait: 240, task: 'Train the trees yourself, for Monday 88 (August 2011). Two models: one for the average, one for the 80% quantile. (The first start loads LightGBM, this takes a while.)', start: IMP + R`from decide import *
from lightgbm import LGBMRegressor

t = 88
X, y, weight = lessons(t)                                             # all examples that are complete on this Monday
small = dict(n_estimators=150, learning_rate=0.05, num_leaves=15, min_child_samples=100, verbose=-1)
mean = LGBMRegressor(objective="poisson", **small).fit(X, y, sample_weight=weight)
high = LGBMRegressor(               , **small).fit(X, y)       # no weights here

pieces = 4 * scale(t)                                                 # the trees say a ratio to the usual sales
plan = {"average": mean.predict(table(t)) * pieces, "80% quantile": np.maximum(0, high.predict(table(t)) * pieces)}
share = {}
for name, x in plan.items():
    share[name] =            
    print(f"{name:13s} {x.sum():8,.0f} pieces, enough for {share[name]:.1%} of the products, bill {bill(lambda _: x, [t]):9,.0f}")
print("really sold:", int(answer(t).sum()))`, check: R`
assert share["80% quantile"] > .76 and share["average"] < .72, "Two words for LightGBM: the objective and alpha. Then count the products whose sales are not above the plan"`, hint: '<code>objective="quantile", alpha=0.8</code> and <code>(answer(t) &lt;= x).mean()</code>', answer: IMP + R`from decide import *
from lightgbm import LGBMRegressor

t = 88
X, y, weight = lessons(t)                                             # all examples that are complete on this Monday
small = dict(n_estimators=150, learning_rate=0.05, num_leaves=15, min_child_samples=100, verbose=-1)
mean = LGBMRegressor(objective="poisson", **small).fit(X, y, sample_weight=weight)
high = LGBMRegressor(objective="quantile", alpha=0.8, **small).fit(X, y)       # no weights here

pieces = 4 * scale(t)                                                 # the trees say a ratio to the usual sales
plan = {"average": mean.predict(table(t)) * pieces, "80% quantile": np.maximum(0, high.predict(table(t)) * pieces)}
share = {}
for name, x in plan.items():
    share[name] = (answer(t) <= x).mean()
    print(f"{name:13s} {x.sum():8,.0f} pieces, enough for {share[name]:.1%} of the products, bill {bill(lambda _: x, [t]):9,.0f}")
print("really sold:", int(answer(t).sum()))`, done: 'The model for the average has enough for two thirds of the products, not for half of them. Large sales pull an average up.' },
    { files: 1, task: 'The ladder. Choose the factors on the seven Mondays before the test, then test them. At the end: is the last step real?', start: IMP + R`from decide import *

def factor(plan):
    """the factor from 1.0 to 1.9 with the smallest bill on the Mondays before the test"""
    return min(np.arange(10, 20) / 10, key=lambda f: bill(lambda t: f * plan(t),       ))

a, b = factor(smooth), factor(average)
steps = {"smoothing": smooth, f"smoothing x {a}": lambda t: a * smooth(t),
         f"trees x {b}": lambda t: b * average(t), "trees, learned at 80%": lambda t: quantile(t, 0.8)}
result = {name: bill(plan,       ) for name, plan in steps.items()}
for name, pounds in result.items():
    print(f"{name:22s} {pounds:8,.0f}")

def each(plan):                                                    # the bill of each product
    return sum(MISSING * np.maximum(answer(t) - plan(t), 0) + LEFT * np.maximum(plan(t) - answer(t), 0) for t in TEST) * 13 / 4

difference = each(steps[f"trees x {b}"]) - each(steps["trees, learned at 80%"])
rng = np.random.default_rng(0)
again = [                  for _ in range(4000)]      # draw 1,000 products with replacement
print(f"last step: {difference.sum():,.0f} pounds, 95% of the samples between {np.quantile(again, .025):,.0f} and {np.quantile(again, .975):,.0f}")`, check: R`
assert abs(a - 1.3) < .01 and abs(b - 1.4) < .01 and abs(np.quantile(again, .025) - 4400) < 1500, "Choose with DEV, judge with TEST. Then rng.choice(difference, 1000)"`, hint: '<code>DEV</code>, <code>TEST</code> and <code>rng.choice(difference, 1000).sum()</code>', answer: IMP + R`from decide import *

def factor(plan):
    """the factor from 1.0 to 1.9 with the smallest bill on the Mondays before the test"""
    return min(np.arange(10, 20) / 10, key=lambda f: bill(lambda t: f * plan(t), DEV))

a, b = factor(smooth), factor(average)
steps = {"smoothing": smooth, f"smoothing x {a}": lambda t: a * smooth(t),
         f"trees x {b}": lambda t: b * average(t), "trees, learned at 80%": lambda t: quantile(t, 0.8)}
result = {name: bill(plan, TEST) for name, plan in steps.items()}
for name, pounds in result.items():
    print(f"{name:22s} {pounds:8,.0f}")

def each(plan):                                                    # the bill of each product
    return sum(MISSING * np.maximum(answer(t) - plan(t), 0) + LEFT * np.maximum(plan(t) - answer(t), 0) for t in TEST) * 13 / 4

difference = each(steps[f"trees x {b}"]) - each(steps["trees, learned at 80%"])
rng = np.random.default_rng(0)
again = [rng.choice(difference, 1000).sum() for _ in range(4000)]      # draw 1,000 products with replacement
print(f"last step: {difference.sum():,.0f} pounds, 95% of the samples between {np.quantile(again, .025):,.0f} and {np.quantile(again, .975):,.0f}")`, done: 'The largest step is the cheapest one: a factor. The most modern step is the smallest one.' },
    { files: 1, task: 'Three groups with different left-over costs. Give each product its own level, then check the promise of 80% for each family.', start: IMP + R`from decide import *

group = np.select([np.isin(family, ["Paper", "Bags", "Kitchen", "Light"]), family == "Christmas"], [0.05, 0.60], 0.20)
left = group * price
level =              
print("levels:", sorted(set(level.round(2).tolist())))

best = min(np.arange(10, 20) / 10, key=lambda f: bill(lambda t: f * average(t), DEV, MISSING, left))
one = bill(lambda t: best * average(t), TEST, MISSING, left)
own = bill(lambda t:          , TEST, MISSING, left)
print(f"average x {best} for all: {one:,.0f}   own level: {own:,.0f}   saved {1 - own / one:.1%}")

reached = {}
for f in names:
    mine = family == f
    reached[f] = np.mean([                     for t in TEST])
    print(f"{f:11s} {mine.sum():3d} products, promised 80%, reached {reached[f]:.0%}")`, check: R`
assert abs(own - 560014) < 500 and abs(reached["Christmas"] - .69) < .01, "The level is missing / (missing + left). For the promise, count only the products of the family"`, hint: '<code>MISSING / (MISSING + left)</code>, <code>quantile(t, level)</code> and <code>(answer(t) &lt;= quantile(t, 0.8))[mine].mean()</code>', answer: IMP + R`from decide import *

group = np.select([np.isin(family, ["Paper", "Bags", "Kitchen", "Light"]), family == "Christmas"], [0.05, 0.60], 0.20)
left = group * price
level = MISSING / (MISSING + left)
print("levels:", sorted(set(level.round(2).tolist())))

best = min(np.arange(10, 20) / 10, key=lambda f: bill(lambda t: f * average(t), DEV, MISSING, left))
one = bill(lambda t: best * average(t), TEST, MISSING, left)
own = bill(lambda t: quantile(t, level), TEST, MISSING, left)
print(f"average x {best} for all: {one:,.0f}   own level: {own:,.0f}   saved {1 - own / one:.1%}")

reached = {}
for f in names:
    mine = family == f
    reached[f] = np.mean([(answer(t) <= quantile(t, 0.8))[mine].mean() for t in TEST])
    print(f"{f:11s} {mine.sum():3d} products, promised 80%, reached {reached[f]:.0%}")`, done: '8% saved without any new model. And a hole at Christmas that the average had hidden.' },
    { files: 1, wait: 60, task: 'The purse has only 60% of the money on each Monday. Find the price λ by cutting an interval into halves, and compare with three other rules.', start: IMP + R`from decide import *

group = np.select([np.isin(family, ["Paper", "Bags", "Kitchen", "Light"]), family == "Christmas"], [0.05, 0.60], 0.20)
left, buy = group * price, 0.6 * price

def order(t, lam):
    return quantile(t, np.maximum(0,                     ))

def with_price(t, purse):
    low, high = 0.0, 0.667
    for _ in range(30):
        lam = (low + high) / 2
        if                  :
            low = lam                                             # still too expensive: a higher price
        else:
            high = lam
    prices.append(round(high, 3))
    return order(t, high)

def in_line(t, purse, line):
    """each product gets everything, one after the other, until the money is gone"""
    x, queue = order(t, 0), np.argsort(line)
    paid = np.cumsum((buy * x)[queue]) <= purse
    return np.where(np.isin(np.arange(1000), queue[paid]), x, 0)

prices, share = [], 0.6
purse = {t: share * (buy * order(t, 0)).sum() for t in TEST}
rules = {"one price": lambda t: with_price(t, purse[t]), "all cut by 40%": lambda t: share * order(t, 0),
         "most money first": lambda t: in_line(t, purse[t], -buy * order(t, 0)), "cheap first": lambda t: in_line(t, purse[t], price)}
result = {name: bill(rule, TEST, MISSING, left) for name, rule in rules.items()}
for name, pounds in result.items():
    print(f"{name:17s} {pounds:9,.0f}")
print("price of one pound on the four Mondays:", [float(p) for p in prices])`, check: R`
assert abs(result["one price"] - 687788) < 800 and .2 < min(prices) < .22, "The boxed formula, with buy as c. If the orders cost more than the purse, the price must rise"`, hint: '<code>(MISSING - lam * buy) / (MISSING + left)</code> and <code>(buy * order(t, lam)).sum() &gt; purse</code>', answer: IMP + R`from decide import *

group = np.select([np.isin(family, ["Paper", "Bags", "Kitchen", "Light"]), family == "Christmas"], [0.05, 0.60], 0.20)
left, buy = group * price, 0.6 * price

def order(t, lam):
    return quantile(t, np.maximum(0, (MISSING - lam * buy) / (MISSING + left)))

def with_price(t, purse):
    low, high = 0.0, 0.667
    for _ in range(30):
        lam = (low + high) / 2
        if (buy * order(t, lam)).sum() > purse:
            low = lam                                             # still too expensive: a higher price
        else:
            high = lam
    prices.append(round(high, 3))
    return order(t, high)

def in_line(t, purse, line):
    """each product gets everything, one after the other, until the money is gone"""
    x, queue = order(t, 0), np.argsort(line)
    paid = np.cumsum((buy * x)[queue]) <= purse
    return np.where(np.isin(np.arange(1000), queue[paid]), x, 0)

prices, share = [], 0.6
purse = {t: share * (buy * order(t, 0)).sum() for t in TEST}
rules = {"one price": lambda t: with_price(t, purse[t]), "all cut by 40%": lambda t: share * order(t, 0),
         "most money first": lambda t: in_line(t, purse[t], -buy * order(t, 0)), "cheap first": lambda t: in_line(t, purse[t], price)}
result = {name: bill(rule, TEST, MISSING, left) for name, rule in rules.items()}
for name, pounds in result.items():
    print(f"{name:17s} {pounds:9,.0f}")
print("price of one pound on the four Mondays:", [float(p) for p in prices])`, done: 'One number shares the money between 1,000 products. And the four prices tell you on which Monday a pound is worth most.' },
    { files: 1, task: 'The bridge. Fit the line, count the wrong roads, then teach it with the loss of the decision: move it up and down, and keep the best position.', start: IMP + R`days = pd.read_csv("bridge.csv")                                    # ships, minutes on the harbor road
ships, harbor, RING = days.ships.to_numpy(), days.harbor.to_numpy(), 45
slope, start = np.polyfit(ships, harbor, 1)

def judge(line):
    """error of the forecast, average trip, number of days on the wrong road"""
    take = line < RING
    trip = np.where(take, harbor, RING)
    return np.abs(harbor - line).mean(), trip.mean(), int((                ).sum())

line = start + slope * ships
print(f"line {start:.1f} + {slope:.2f} ships: error {judge(line)[0]:.1f}, trip {judge(line)[1]:.2f}, wrong road on {judge(line)[2]} days")
moves = sorted(np.arange(-15, 15.1, 0.5), key=abs)                  # small moves first
best = min(moves, key=lambda m:          )
print(f"moved by {best}: error {judge(line + best)[0]:.1f}, trip {judge(line + best)[1]:.2f}, wrong road on {judge(line + best)[2]} days")
print("somebody who knows everything:", np.minimum(harbor, RING).mean().round(2))`, check: R`
assert judge(line)[2] == 49 and judge(line + best)[2] == 1, "Wrong is each day whose trip takes longer than the faster road. Choose the move with the shortest average trip"`, hint: '<code>trip &gt; np.minimum(harbor, RING)</code> and <code>judge(line + m)[1]</code>', answer: IMP + R`days = pd.read_csv("bridge.csv")                                    # ships, minutes on the harbor road
ships, harbor, RING = days.ships.to_numpy(), days.harbor.to_numpy(), 45
slope, start = np.polyfit(ships, harbor, 1)

def judge(line):
    """error of the forecast, average trip, number of days on the wrong road"""
    take = line < RING
    trip = np.where(take, harbor, RING)
    return np.abs(harbor - line).mean(), trip.mean(), int((trip > np.minimum(harbor, RING)).sum())

line = start + slope * ships
print(f"line {start:.1f} + {slope:.2f} ships: error {judge(line)[0]:.1f}, trip {judge(line)[1]:.2f}, wrong road on {judge(line)[2]} days")
moves = sorted(np.arange(-15, 15.1, 0.5), key=abs)                  # small moves first
best = min(moves, key=lambda m: judge(line + m)[1])
print(f"moved by {best}: error {judge(line + best)[0]:.1f}, trip {judge(line + best)[1]:.2f}, wrong road on {judge(line + best)[2]} days")
print("somebody who knows everything:", np.minimum(harbor, RING).mean().round(2))`, done: 'A worse forecast, and 1.7 minutes less on every trip. Each move that leads to the same roads has the same loss: this is why slopes do not help here.' }],
  drills: [
    /* Part 1: 0-4 */
    { s: 'The bill of an order', make: r => { const u = r.int(2, 9), o = r.int(1, 5), x = r.int(5, 60), D = Array.from({ length: 4 }, () => r.int(0, 90)), v = mean(D.map(d => u * pos(d - x) + o * pos(x - d))); return { q: `Demand in four months: ${D.join(', ')}. You always order ${x}. A missing piece costs ${u} pounds, a piece too many ${o}. What is the average bill? (Two decimals.)`, num: v, tol: .011, hint: 'Each month alone, then the average', steps: [`Bills: ${D.map(d => u * pos(d - x) + o * pos(x - d)).join(', ')}`, `Average: ${plain(v, 2)}`] }; } },
    { s: 'Error in percent of all sales', make: r => { const D = Array.from({ length: 4 }, () => r.int(5, 90)), F = D.map(d => Math.max(0, d + r.int(-30, 30))), v = 100 * sum(D.map((d, i) => Math.abs(d - F[i]))) / sum(D); return { q: `Sales: ${D.join(', ')}. Forecasts: ${F.join(', ')}. What is the WAPE: all absolute errors, divided by all sales, in percent? (One decimal.)`, num: v, tol: .06, hint: 'Σ|error| / Σ sales', steps: [`Errors: ${D.map((d, i) => Math.abs(d - F[i])).join(', ')}, together ${sum(D.map((d, i) => Math.abs(d - F[i])))}`, `Divided by ${sum(D)}: ${plain(v, 1)}%`] }; } },
    { s: 'Two forecasters, one bill', make: r => { const u = r.int(3, 9), o = r.int(1, 2), D = Array.from({ length: 3 }, () => r.int(20, 80)), A = D.map(d => d - r.int(1, 12)), B = D.map(d => d + r.int(5, 25)), f = F => sum(D.map((d, i) => u * pos(d - F[i]) + o * pos(F[i] - d))), v = f(A) - f(B); return { q: `Demand: ${D.join(', ')}. Anna ordered ${A.join(', ')}. Ben ordered ${B.join(', ')}. A missing piece costs ${u} pounds, a piece too many ${o}. How many pounds more does Anna pay than Ben, for all three together? (Negative if she pays less.)`, num: v, tol: .001, hint: 'Anna always has too little, Ben always too much.', steps: [`Anna: $${u} \\cdot ${sum(D) - sum(A)} = ${f(A)}$`, `Ben: $${o} \\cdot ${sum(B) - sum(D)} = ${f(B)}$. Difference ${v}`] }; } },
    { s: 'Which level?', make: r => { const u = r.int(5, 60), o = r.int(2, 60), v = 100 * u / (u + o); return { q: `A missing piece costs ${u}% of the price, a piece too many ${o}%. Which quantile is the best order, in percent? (One decimal.)`, num: v, tol: .06, hint: 'u / (u + o)', steps: [`$${u} / (${u} + ${o}) = ${plain(v / 100, 4)}$, so ${plain(v, 1)}%`] }; } },
    { s: 'For a whole year', make: r => { const n = r.int(2, 12), k = r.pick([1, 2, 4]), S = r.int(20, 900) * 1000, v = S / (n * k) * 52; return { q: `A test over ${n} periods of ${k} ${k > 1 ? 'weeks' : 'week'} each cost ${plain(S)} pounds together. How many pounds is this for a year with 52 weeks?`, num: v, tol: 1, hint: 'Cost per week · 52', steps: [`$${S} / ${n * k} \\cdot 52 = ${plain(v)}$`] }; } },
    /* Part 2: 5-9 */
    { s: 'Pinball by hand', make: r => { const t = r.pick([.1, .2, .3, .7, .75, .8, .9, .95]), y = r.int(5, 200), x = r.int(5, 200), v = y >= x ? t * (y - x) : (1 - t) * (x - y); return { q: `The forecast is ${x}, the demand ${y}. What is the pinball loss for τ = ${t}? (Two decimals.)`, num: v, tol: .011, hint: 'Too little: τ. Too much: 1 − τ', steps: [y >= x ? `Too little by ${y - x}: $${t} \\cdot ${y - x} = ${plain(v, 2)}$` : `Too much by ${x - y}: $${plain(1 - t, 2)} \\cdot ${x - y} = ${plain(v, 2)}$`] }; } },
    { s: 'Which way?', make: r => { const t = r.int(1, 19) * 5, n = r.int(20, 200), b = r.int(1, n - 1), v = b / n - t / 100; return { q: `${n} past demands, ${b} of them lie below your forecast, and none exactly on it. What is the slope of the average pinball loss for τ = ${plain(t / 100, 2)}? (Three decimals. Negative means: go up.)`, num: v, tol: .0011, hint: 'share below − τ', steps: [`$${b}/${n} - ${plain(t / 100, 2)} = ${plain(v, 3)}$`, v < 0 ? 'Negative: a higher forecast is better' : 'Not negative: do not go higher'] }; } },
    { s: 'From loss to pounds', make: r => { const u = r.int(2, 30), o = r.int(1, 10), L = r.int(10, 400) / 10, v = (u + o) * L; return { q: `A missing piece costs ${u} pounds, a piece too many ${o}. With the right τ, a model has an average pinball loss of ${plain(L, 1)}. What is the average bill in pounds? (One decimal.)`, num: v, tol: .06, hint: '(u + o) · loss', steps: [`$(${u} + ${o}) \\cdot ${plain(L, 1)} = ${plain(v, 1)}$`] }; } },
    { s: 'The favorite number', make: r => { const Y = Array.from({ length: 9 }, () => r.int(1, 150)).sort((a, b) => a - b), t = r.pick([.2, .3, .5, .7, .8, .9]), k = Math.ceil(t * 9), v = Y[k - 1]; return { q: `Demands, sorted: ${Y.join(', ')}. Which forecast has the smallest sum of pinball losses for τ = ${t}?`, num: v, tol: .001, hint: `Number ⌈${t} · 9⌉ in the list`, steps: [`$${t} \\cdot 9 = ${plain(t * 9, 1)}$, so number ${k}: ${v}`] }; } },
    { s: 'The percent judge', make: r => { const a = r.int(5, 30), b = a * r.int(3, 9), x = r.int(a, b), v = 100 * (Math.abs(a - x) / a + Math.abs(b - x) / b) / 2; return { q: `The demand is ${a} or ${b}, with the same chance. You forecast ${x}. What is the average error in percent of the demand? (One decimal.)`, num: v, tol: .06, hint: 'Each error divided by its own demand', steps: [`${plain(100 * Math.abs(a - x) / a, 2)}% and ${plain(100 * Math.abs(b - x) / b, 2)}%`, `Average: ${plain(v, 1)}%. With ${a}, it would be ${plain(100 * (b - a) / b / 2, 1)}%`] }; } },
    /* Part 3: 10-13 */
    { s: 'Read the line', make: r => { const a = r.int(10, 90) / 10, b = r.int(20, 95) / 100, c = r.int(5, 50) / 100, x = r.int(5, 200), z = r.int(5, 200), v = a + b * x + c * z; return { q: `The line for 80%: ${plain(a, 1)} + ${plain(b, 2)} · (last 4 weeks) + ${plain(c, 2)} · (same weeks last year). A product sold ${x} in the last 4 weeks and ${z} in the same weeks last year. How much do you order? (One decimal.)`, num: v, tol: .06, hint: 'Put the numbers in', steps: [`$${plain(a, 1)} + ${plain(b, 2)} \\cdot ${x} + ${plain(c, 2)} \\cdot ${z} = ${plain(v, 1)}$`] }; } },
    { s: 'How large is the model?', make: r => { const n = r.int(50, 5000), k = r.int(2, 20), v = k + 2 * n; return { q: `Quantile regression as a linear model: ${plain(n)} cases, ${k} coefficients. How many variables does it have, with u and v for each case?`, num: v, tol: .001, hint: 'coefficients + 2 · cases', steps: [`$${k} + 2 \\cdot ${n} = ${plain(v)}$`] }; } },
    { s: 'Points above the line', make: r => { const n = r.int(4, 80) * 50, t = r.pick([10, 20, 60, 75, 80, 90, 95]), v = n * (100 - t) / 100; return { q: `A quantile line for ${t}% was fitted to ${plain(n)} cases. About how many of them lie above it?`, num: v, tol: .6, hint: '(1 − level) · cases', steps: [`$${plain(1 - t / 100, 2)} \\cdot ${n} = ${plain(v, 1)}$`] }; } },
    { s: 'What happened to the neighbors?', make: r => { const Y = Array.from({ length: 10 }, () => r.int(5, 80) / 10), s = r.int(2, 60), t = r.pick([.7, .8, .9]), S = [...Y].sort((a, b) => a - b), v = s * S[Math.round(t * 10) - 1]; return { q: `Ten similar cases sold this multiple of their usual week in the next four weeks: ${Y.map(y => plain(y, 1)).join('; ')}. Your product usually sells ${s} a week. How much do you order for the ${Math.round(t * 100)}% quantile, value number ${Math.round(t * 10)} of the sorted list? (One decimal.)`, num: v, tol: .06, hint: 'Sort, take the value, multiply with the usual week', steps: [`Sorted: ${S.map(y => plain(y, 1)).join('; ')}`, `$${plain(S[Math.round(t * 10) - 1], 1)} \\cdot ${s} = ${plain(v, 1)}$`] }; } },
    /* Part 4: 14-18 */
    { s: 'Slopes in a leaf', make: r => { const t = r.pick([.6, .7, .8, .9]), a = r.int(2, 60), b = r.int(2, 60), v = -t * a + (1 - t) * b; return { q: `In a leaf, ${a} forecasts are too low and ${b} are too high. What is the sum of the slopes of the pinball loss for τ = ${t}? (One decimal. Too low: −τ, too high: 1 − τ.)`, num: v, tol: .06, hint: '−τ · (too low) + (1 − τ) · (too high)', steps: [`$-${t} \\cdot ${a} + ${plain(1 - t, 1)} \\cdot ${b} = ${plain(v, 1)}$`, v < 0 ? 'Negative: the leaf must go up' : v > 0 ? 'Positive: the leaf must go down' : 'Zero: the leaf stays'] }; } },
    { s: 'The value of a leaf', make: r => { const E = Array.from({ length: 5 }, () => r.int(-40, 60)), t = r.pick([.4, .6, .8]), k = Math.round(t * 5), S = [...E].sort((a, b) => a - b), e = r.pick([.05, .1, .2]), f = r.int(20, 90), v = f + e * S[k - 1]; return { q: `Five errors (demand − forecast) in a leaf: ${E.join(', ')}. The value of the leaf is their ${Math.round(t * 100)}% quantile, number ${k} of the sorted list. The learning rate is ${e}. A product in this leaf had the forecast ${f}. What is its new forecast? (Two decimals.)`, num: v, tol: .011, hint: 'forecast + rate · value of the leaf', steps: [`Sorted: ${S.join(', ')}. Value: ${S[k - 1]}`, `$${f} + ${e} \\cdot ${S[k - 1] < 0 ? `(${S[k - 1]})` : S[k - 1]} = ${plain(v, 2)}$`] }; } },
    { s: 'Is the promise true?', make: r => { const n = r.int(2, 20) * 50, t = r.pick([60, 75, 80, 90, 95]), m = Math.max(0, Math.round(n * (1 - t / 100)) + r.int(-Math.round(n * .04), Math.round(n * .1))), v = 100 * (n - m) / n - t; return { q: `A model promises enough for ${t}% of the products. For ${m} of ${plain(n)} products, it was not enough. How many percentage points is the reached share above the promise? (One decimal, negative if below.)`, num: v, tol: .06, hint: 'Reached − promised', steps: [`Reached: ${plain(100 * (n - m) / n, 2)}%`, `Difference: ${plain(v, 1)} points`] }; } },
    { s: 'The ladder', make: r => { const a = r.int(500, 900) * 1000, b = a - r.int(60, 200) * 1000, c = b - r.int(20, 100) * 1000, d = c - r.int(2, 30) * 1000, k = r.int(0, 2), N = ['the factor', 'the better forecast', 'the learning in one step'][k], s = [a - b, b - c, c - d][k], v = 100 * s / (a - d); return { q: `Bills for a year: today ${plain(a)}, with a good factor ${plain(b)}, with a better forecast and a factor ${plain(c)}, learned in one step ${plain(d)}. Which part of the whole saving comes from ${N}, in percent? (One decimal.)`, num: v, tol: .06, hint: 'Its step / all steps', steps: [`Step: ${plain(s)}. All: ${plain(a - d)}`, `${plain(v, 1)}%`] }; } },
    { s: 'Choose the factor', make: r => { const u = r.int(3, 6), D = Array.from({ length: 5 }, () => r.int(5, 40)), F = D.map(() => r.int(1, 4) * 5), K = [1, 1.2, 1.4, 1.6], f = k => sum(D.map((d, i) => u * pos(d - k * F[i]) + pos(k * F[i] - d))), v = Math.min(...K.map(f)); return { q: `Five products. Forecasts: ${F.join(', ')}. Demand: ${D.join(', ')}. A missing piece costs ${u}, a piece too many 1. Try the factors 1, 1.2, 1.4 and 1.6. How large is the smallest bill for all five together? (One decimal.)`, num: v, tol: .06, hint: 'Four bills, take the smallest', steps: [K.map(k => `Factor ${k}: ${plain(f(k), 1)}`).join('. '), `Smallest: ${plain(v, 1)}`] }; } },
    /* Part 5: 19-22 */
    { s: 'Read between two levels', make: r => { const L = [20, 35, 50, 65, 80, 90], q0 = r.int(5, 50), Q = L.reduce((a, _, i) => [...a, i ? a[i - 1] + r.int(4, 60) : q0], []), i = r.int(0, 4), l = r.int(L[i] + 1, L[i + 1] - 1), v = Q[i] + (l - L[i]) / (L[i + 1] - L[i]) * (Q[i + 1] - Q[i]); return { q: `The curve of a product: ${L.map((x, j) => `${x}%: ${Q[j]}`).join(', ')}. Its best level is ${l}%. How much do you order, with a straight line between the levels? (One decimal.)`, num: v, tol: .06, hint: `Between ${L[i]}% and ${L[i + 1]}%`, steps: [`Part of the way: $(${l} - ${L[i]}) / (${L[i + 1]} - ${L[i]}) = ${plain((l - L[i]) / (L[i + 1] - L[i]), 4)}$`, `$${Q[i]} + ${plain((l - L[i]) / (L[i + 1] - L[i]), 4)} \\cdot ${Q[i + 1] - Q[i]} = ${plain(v, 1)}$`] }; } },
    { s: 'Never go down', make: r => { let q = r.int(5, 30); const Q = Array.from({ length: 6 }, () => q = Math.max(1, q + r.int(-12, 30))), M = Q.reduce((a, x) => [...a, Math.max(x, a.at(-1) ?? 0)], []), v = sum(M); return { q: `Six models say for the levels 20%, 35%, 50%, 65%, 80%, 90%: ${Q.join(', ')}. Repair the crossings: each level gets at least the value of the levels before. What is the sum of the six repaired values?`, num: v, tol: .001, hint: 'The maximum of all values until here', steps: [`Repaired: ${M.join(', ')}`, `Sum: ${v}`] }; } },
    { s: 'Left over at the end', make: r => { const p = r.int(4, 60), m = r.int(30, 60), s = r.int(10, 90), v = 100 * m / (m + s); return { q: `A Christmas product has a price of ${p} pounds. If a piece is missing, ${m}% of the price is lost. After Christmas, each piece that is left over costs ${s}% of the price. In how many percent of the cases will the best order be too small? (One decimal.)`, num: 100 - v, tol: .06, hint: 'The best level is u/(u + o). Too small: the rest.', steps: [`Level: $${m}/(${m} + ${s})$, so ${plain(v, 1)}%`, `Too small in ${plain(100 - v, 1)}%. The price of ${p} pounds does not matter`] }; } },
    { s: 'The hole in the average', make: r => { const n = r.int(3, 12) * 10, N = r.int(3, 10) * 100, a = r.int(78, 90), b = r.int(45, 75), v = (a * (N - n) + b * n) / N; return { q: `${N} products, ${n} of them for Christmas. The promise is reached for ${b}% of the Christmas products and for ${a}% of the others. What is the share over all products, in percent? (One decimal.)`, num: v, tol: .06, hint: 'Weight with the number of products', steps: [`$(${a} \\cdot ${N - n} + ${b} \\cdot ${n}) / ${N} = ${plain(v, 1)}$`, `The hole of ${a - b} points moves the average by only ${plain(a - v, 1)}`] }; } },
    /* Part 6: 23-26 */
    { s: 'The level with a price for money', make: r => { const p = r.int(4, 40) * 5, u = r.int(30, 50), o = r.int(5, 40), c = 100 - u, l = r.int(1, 6) * 5, v = 100 * (u - l / 100 * c) / (u + o); return { q: `A product with a price of ${p} pounds. Missing: ${u}% of the price. Too many: ${o}%. We buy it for ${c}%. The money has the price λ = ${plain(l / 100, 2)}. What is the best level, in percent? (One decimal.)`, num: v, tol: .06, hint: '(u − λc) / (u + o)', steps: [`$(${u} - ${plain(l / 100, 2)} \\cdot ${c}) / (${u} + ${o}) = ${plain(v / 100, 4)}$`, `So ${plain(v, 1)}%. Without λ: ${plain(100 * u / (u + o), 1)}%`] }; } },
    { s: 'What is one more pound worth?', make: r => { const u = r.int(5, 20), o = r.int(1, 6), c = r.int(6, 30), P = r.int(20, 80), v = (u * (100 - P) / 100 - o * P / 100) / c; return { q: `A product costs ${c} pounds to buy. Missing costs ${u}, too many ${o}. With the present order, the demand is covered with ${P}%. How many pounds does one more pound in this product save? (Three decimals, negative if it loses money.)`, num: v, tol: .0011, hint: '(u · P(too little) − o · P(enough)) / c', steps: [`One more piece: $${u} \\cdot ${plain(1 - P / 100, 2)} - ${o} \\cdot ${plain(P / 100, 2)} = ${plain(v * c, 2)}$`, `Per pound: $${plain(v * c, 2)} / ${c} = ${plain(v, 3)}$`] }; } },
    { s: 'All cut by the same share', make: r => { const X = Array.from({ length: 3 }, () => r.int(5, 60) * 2), C = X.map(() => r.int(2, 30)), s = r.int(4, 9) * 10, S = sum(X.map((x, i) => x * C[i])), j = r.int(0, 2), B = S * s / 100, v = X[j] * s / 100; return { q: `Three products. Orders: ${X.join(', ')} pieces. Prices when we buy: ${C.join(', ')} pounds. The purse has ${plain(B, 1)} pounds. Cut all orders by the same share. How many pieces are left of product ${j + 1}? (One decimal.)`, num: v, tol: .06, hint: 'Purse / sum of all orders', steps: [`All orders: ${plain(S)} pounds. Share: ${plain(B, 1)}/${plain(S)} = ${s}%`, `$${X[j]} \\cdot ${plain(s / 100, 1)} = ${plain(v, 1)}$`] }; } },
    { s: 'Nearly free', make: r => { const m = r.int(100, 400) * 1000, a = r.int(5, 25), b = r.int(300, 900) * 1000, e = r.int(1, 60) / 10, v = b * e / 100 / (m * a / 100 * 13); return { q: `A shop orders for ${plain(m)} pounds, 13 times a year. If it orders ${a}% less, its yearly bill for missing and left-over pieces rises from ${plain(b)} by ${plain(e, 1)}%. How many pence does each pound that it does not spend cost? (Two decimals.)`, num: 100 * v, tol: .011, hint: 'Additional bill of the year / money saved in 13 orders', steps: [`Additional: ${plain(b * e / 100)}. Not spent: $13 \\cdot ${plain(m * a / 100)} = ${plain(13 * m * a / 100)}$`, `${plain(v, 5)} pounds, so ${plain(100 * v, 2)} pence`] }; } },
    /* Part 7: 27-31 */
    { s: 'The loss of a decision', make: r => { const T = Array.from({ length: 3 }, () => r.int(30, 90)), F = T.map(t => t + r.int(-25, 25)), i = F.indexOf(Math.min(...F)), v = T[i] - Math.min(...T); return { q: `Three roads. Forecast: ${F.join(', ')} minutes. Truth: ${T.join(', ')} minutes. You take the road with the best forecast (if two are equal, the first). How large is the loss of the decision, in minutes?`, num: v, tol: .001, hint: 'Truth of the chosen road − best truth', steps: [`Chosen: road ${i + 1}, in truth ${T[i]} minutes`, `Best: ${Math.min(...T)}. Loss ${v}`] }; } },
    { s: 'Where does the line cross?', make: r => { const a = r.int(150, 350) / 10, b = r.int(15, 45) / 10, R0 = r.int(38, 60), m = r.int(-8, 0), v = (R0 - a - m) / b; return { q: `The forecast for the harbor road: ${plain(a, 1)} + ${plain(b, 1)} · ships. It was moved by ${m} minutes. The ring road takes ${R0}. At how many ships are both roads equal in the forecast? (Two decimals.)`, num: v, tol: .011, hint: 'a + move + b · x = ring', steps: [`$x = (${R0} - ${plain(a, 1)} ${m ? `+ ${-m}` : ''}) / ${plain(b, 1)} = ${plain(v, 2)}$`] }; } },
    { s: 'Days on the wrong road', make: r => { const s = r.int(4, 7), t = r.int(s + 1, 10), N = Array.from({ length: 11 }, () => r.int(8, 30)), v = sum(N.slice(s, t)), j = r.int(3, 12); return { q: `Numbers of days with 0, 1, …, 10 ships: ${N.join(', ')}. The line sends the truck to the ring road from ${s} ships on. In truth, the harbor road is ${j} minutes faster until ${t - 1} ships. How many minutes are lost on all these days together?`, num: v * j, tol: .001, hint: `Days with ${s} to ${t - 1} ships`, steps: [`Wrong days: ${N.slice(s, t).join(' + ')} = ${v}`, `$${v} \\cdot ${j} = ${v * j}$ minutes`] }; } },
    { s: 'Does the project pay?', make: r => { const a = r.int(300, 900) * 1000, p = r.int(5, 80) / 10, c = r.int(4, 80) * 1000, m = r.int(0, 8) * 500, w = a * p / 100 - m, ok = w > 500; return ok ? { q: `A new model lowers a bill of ${plain(a)} pounds a year by ${plain(p, 1)}%. It costs ${plain(c)} pounds once, and ${plain(m)} a year for care. After how many years has it paid for itself? (Two decimals.)`, num: c / w, tol: .011, hint: 'Price / (saving − care)', steps: [`Saving: ${plain(a * p / 100)}. After care: ${plain(w)} a year`, `$${c} / ${plain(w)} = ${plain(c / w, 2)}$`] } : { q: `A new model lowers a bill of ${plain(a)} pounds a year by ${plain(p, 1)}%. How many pounds is this?`, num: a * p / 100, tol: .6, hint: 'Bill · percent', steps: [`${plain(a * p / 100)}`] }; } },
    { s: 'How wrong may the prices be?', make: r => { const u = r.int(20, 60), o = r.int(5, 20), k = r.pick([.5, 1.5, 2]), v = 100 * (k * u / (k * u + o) - u / (u + o)); return { q: `You believe that a missing piece costs ${u} and a piece too many ${o}. In truth, a missing piece costs ${k} times as much as you believe. By how many percentage points does the best level change? (One decimal, negative if it falls.)`, num: v, tol: .06, hint: 'Two levels', steps: [`Believed: ${plain(100 * u / (u + o), 2)}%. True: ${plain(100 * k * u / (k * u + o), 2)}%`, `Change: ${plain(v, 1)} points`] }; } }],
  quiz: [
    { q: 'Why can the forecast with the smallest error lead to the largest bill?', opts: [['The error treats too much and too little in the same way, the bill does not', 'Here 4 to 1.'], ['Because the error is always calculated wrongly', 'It is right, for another question.'], ['This is not possible', 'You saw it with 1,000 products.']] },
    { q: 'Forecast 50, demand 80. Pinball loss for τ = 0.9?', num: 27, tol: .001, hint: 'Too little by 30', why: '0.9 · 30.' },
    { q: 'What is the slope of the average pinball loss?', opts: [['Share of the demands below x, minus τ', 'It is zero at the quantile.'], ['The average error', 'This is the squared error.'], ['Always τ', 'Only if all demands lie above x.']] },
    { q: 'Which judge likes forecasts that are too low?', opts: [['The error in percent of the demand', 'Too low costs 100% at most.'], ['The squared error', 'It likes the average.'], ['The pinball loss with τ = 0.8', 'It likes a high number.']] },
    { q: 'What does a quantile regression with τ = 0.9 give you?', opts: [['A line with about 90% of the cases below it', 'For each value of x, a high forecast.'], ['A line that explains 90% of the variance', 'This would be R².'], ['A line that is right in 90% of the cases', 'A line is almost never exactly right.']] },
    { q: 'Missing costs 6, too many costs 2. The curve says 65%: 40 pieces, 80%: 58 pieces. What do you order at the best level?', num: 52, tol: .01, hint: 'Level 75%, two thirds of the way', why: '40 + 10/15 · 18.' },
    { q: 'Which step saved most in the shop?', opts: [['To multiply the old forecast by a good factor', '103,000 pounds, with one line.'], ['To train trees with the pinball loss', '14,000.'], ['To replace smoothing by trees', '73,000.']] },
    { q: 'A model is calibrated. What does this mean?', opts: [['If it says 80%, it happens in about 80% of the cases', 'Count over many forecasts.'], ['It has the smallest error', 'Not necessarily.'], ['It is right for every group', 'It can still have holes, as for Christmas.']] },
    { q: 'Of 400 products, 96 did not have enough. The promise was 80%. How many percent were reached?', num: 76, tol: .01, hint: '304 of 400', why: '4 points below the promise.' },
    { q: 'What does λ = 0.2 mean?', opts: [['One more pound of money today saves 20 pence of future costs', 'The shadow price of the purse.'], ['All orders are cut by 20%', 'The levels fall, each by its own step.'], ['20% of the products get nothing', 'This would be the bad rule.']] },
    { q: 'Missing 40, too many 10, purchase price 60, λ = 0.25. What is the best level in percent?', num: 50, tol: .01, hint: '(40 − 15)/50', why: 'Without the limit, it would be 80%.' },
    { q: 'When does "judge the decision" help more than "judge the error"?', opts: [['If the model is too simple, and only some errors change the decision', 'As the line at the bridge.'], ['If the model is perfect', 'Then all judges agree.'], ['Always, for every use of the forecast', 'The moved line is bad for a delivery time.']] },
    { q: 'A forecast becomes 10% better, but the order stays the same. What is this worth?', opts: [['Nothing', 'The value comes from the changed decision.'], ['10% of the bill', 'The bill does not change.'], ['It depends on the loss function', 'Without another decision, no loss in pounds changes.']] }],
  handoff: ['p6', 'You now have all parts of this stage: queues, simulation, a rule for every state, plans for many futures, and orders from a forecast. In the project, you put them together. You build a complete ordering rule for the shop, with delivery times and a warehouse, let it run through a year week by week, and compare it with two other rules. And you must tell the director how sure you are.'],
  figs: {
    race(b) { figure(b, 'Two judges, one race', 'Six plans for 1,000 products on four Mondays.'); let k = 0; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 300, w => { const j = k + 1, L = [...RACE].sort((a, c) => a[j] - c[j]), max = k ? 700000 : .7, X = v => v / max * (w - 78); return L.map((r, i) => { const y = i * 49, u = Math.max(0, X(r[j])); return `<text x="0" y="${y + 13}" font-weight="650">${i + 1}. ${r[0]}</text><rect x="0" y="${y + 19}" width="${u}" height="20" rx="3" fill="var(--${r[0].includes('80%') ? 'hot' : r[0].includes('middle') ? 'navy' : 'teal'})"/><text x="${u + 7}" y="${y + 34}" font-weight="700">${k ? fmt(r[2] / 1000, 0) + 'k' : pc(r[1])}</text>`; }).join(''); }, 'Six bars, sorted from the best to the worst', true), go = () => { draw(); say.innerHTML = k ? 'Judge 2 counts pounds a year. <b>The plan with the largest error wins.</b> The forecast of the middle falls to place 4.' : 'Judge 1 counts pieces. The forecast of the middle wins, and the 80% plan is the last one.'; }; b.append(say); controls(b, seg('Judge', [[0, 'Error in pieces'], [1, 'Bill in pounds']], 0, v => { k = +v; go(); })); go(); },
    slopes(b) { figure(b, 'Look for the lowest point', 'Ten demands (dots). The curve is the average pinball loss of a forecast x.'); const Y = [8, 14, 19, 24, 29, 37, 44, 58, 77, 112]; let t = .8, x = 40, far = false; const D = () => far ? [...Y.slice(0, 9), 190] : Y, L = v => mean(D().map(y => y >= v ? t * (y - v) : (1 - t) * (v - y))), say = el('<p class="say" role="status"></p>'), draw = plot(b, 300, w => { const top = Math.ceil(Math.max(L(0), L(200)) / 20) * 20, F = frame(w, 300, [0, 200, [0, 50, 100, 150, 200], 'forecast x'], [0, top, [0, .25, .5, .75, 1].map(q => q * top), 'loss'], 40), P = Array.from({ length: 201 }, (_, i) => `${F.X(i)} ${F.Y(L(i))}`); return F.grid + `<path d="M${P.join('L')}" fill="none" stroke="var(--teal)" stroke-width="3"/>` + D().map(y => `<circle cx="${F.X(y)}" cy="${F.Y(0) - 8}" r="5.5" fill="var(--${y < x ? 'navy' : 'hot'})"/>`).join('') + `<path d="M${F.X(x)} ${F.Y(0)}V${F.Y(L(x))}" stroke="var(--ink)" stroke-width="1.5" stroke-dasharray="4 4"/><circle cx="${F.X(x)}" cy="${F.Y(L(x))}" r="8" fill="var(--ink)"/>`; }, 'A bowl with corners', true), go = () => { draw(); const n = D().filter(y => y < x).length, m = D().filter(y => y <= x).length, s = n / 10 - t, ok = n / 10 <= t + 1e-9 && m / 10 >= t - 1e-9; say.innerHTML = `${n} of 10 lie below x = ${x}. ${ok ? `<b>This is the lowest point</b>: the ${pc(t)} quantile.` : m / 10 < t ? `Slope to the right: ${fmt(m / 10, 1)} − ${fmt(t, 1)} = ${fmt(m / 10 - t, 1)}. <b>Go up.</b>` : `Slope to the left: ${fmt(n / 10, 1)} − ${fmt(t, 1)} = ${fmt(s, 1)}. <b>Go down.</b>`}`; }, far_ = el('<button type="button" class="go">Move the largest demand to 190</button>'); far_.onclick = () => { far = !far; far_.textContent = far ? 'Move it back to 112' : 'Move the largest demand to 190'; go(); }; b.append(legend([['Below x', 'var(--navy)'], ['Above x', 'var(--hot)']]), say); controls(b, range('Forecast x', { min: 0, max: 200, value: 40, show: v => v }, v => { x = v; go(); }), range('τ', { min: 1, max: 9, value: 8, show: v => fmt(v / 10, 1) }, v => { t = v / 10; go(); }), far_); go(); },
    fan(b) { figure(b, 'The fan', '220 products on one Monday in July 2011. The line has the chosen share of the points below it.'); const P = FANP.split(';').map(s => s.split(',').map(Number)); let q = 8, all = false; const say = el('<p class="say" role="status"></p>'), Lq = k => FANL[fmt(k / 10, 1)], draw = plot(b, 340, w => { const F = frame(w, 340, [0, 60, [0, 20, 40, 60], 'sold before, per 4 weeks'], [0, 150, [0, 50, 100, 150], 'sold in the next 4 weeks'], 40), [a, s] = Lq(q), ln = ([a, s], c, u) => { const x0 = Math.max(0, -a / s); return `<path d="M${F.X(x0)} ${F.Y(a + s * x0)}L${F.X(60)} ${F.Y(a + s * 60)}" stroke="var(--${c})" stroke-width="${u}"/>`; }; return F.grid + P.map(([x, y]) => `<circle cx="${F.X(x)}" cy="${F.Y(y)}" r="3.6" fill="var(--${y <= a + s * x + 1e-6 ? 'teal' : 'hot'})" opacity=".8"/>`).join('') + (all ? [1, 2, 3, 4, 5, 6, 7, 8, 9].map(k => ln(Lq(k), 'navy', 1.3)).join('') : '') + ln([a, s], 'ink', 3.2); }, 'A cloud of points and a line', true), go = () => { draw(); const [a, s] = Lq(q), n = P.filter(([x, y]) => y <= a + s * x + .05).length; say.innerHTML = `Level ${q * 10}%: order = ${fmt(a, 1)} + ${fmt(s, 2)} · sold before. <b>${n} of 220</b> points lie on or below the line. A product that sold 10 gets ${fmt(Math.max(0, a + s * 10), 0)}, one that sold 50 gets ${fmt(a + s * 50, 0)}.`; }, bt = el('<button type="button" class="go">Show all lines</button>'); bt.onclick = () => { all = !all; bt.textContent = all ? 'Show one line' : 'Show all lines'; go(); }; b.append(legend([['On or below the line', 'var(--teal)'], ['Above', 'var(--hot)']]), say); controls(b, range('Level', { min: 1, max: 9, value: 8, show: v => v * 10 + '%' }, v => { q = v; go(); }), bt); go(); },
    ladder(b) { figure(b, 'Three steps down', 'Bill in thousand pounds a year, four test Mondays.'); let k = 0; const S = [['Smoothing', 669.3, 'Today. The forecast of the average is the order.'], ['× 1.3', 566.0, 'Step 1, the right question: 30% on top of the same forecast. Saves <b>103,000</b>.'], ['Trees × 1.4', 493.4, 'Step 2, a better forecast, with its own factor. Saves another <b>73,000</b>.'], ['Learned at 80%', 479.0, 'Step 3, everything in one step with the pinball loss. Saves another <b>14,000</b>.']], say = el('<p class="say" role="status"></p>'), draw = plot(b, 290, w => { const F = frame(w, 290, [0, 4, [], ''], [0, 800, [0, 200, 400, 600], 'thousand pounds'], 42), g = F.X(1) - F.X(0), bw = g * .7; return F.grid + S.slice(0, k + 1).map((s, i) => `<rect x="${F.X(i + .5) - bw / 2}" y="${F.Y(s[1])}" width="${bw}" height="${F.Y(0) - F.Y(s[1])}" fill="var(--${i === k ? 'teal' : 'navy'})"/>${i ? `<rect x="${F.X(i + .5) - bw / 2}" y="${F.Y(S[i - 1][1])}" width="${bw}" height="${F.Y(s[1]) - F.Y(S[i - 1][1])}" fill="none" stroke="var(--hot)" stroke-width="1.5" stroke-dasharray="4 3"/>` : ''}<text x="${F.X(i + .5)}" y="${F.Y(i ? S[i - 1][1] : s[1]) - 7}" text-anchor="middle" font-weight="700">${fmt(s[1], 0)}</text><text x="${F.X(i + .5)}" y="${F.Y(0) + 17}" text-anchor="middle">${w < 480 ? ['today', '× 1.3', 'trees', '80%'][i] : s[0]}</text>`).join(''); }, 'Bars that become lower', true), go = () => { draw(); say.innerHTML = S[k][2]; }; b.append(legend([['Saved in this step', 'var(--hot)']]), say); controls(b, range('Step', { min: 0, max: 3, value: 0, show: v => v }, v => { k = v; go(); })); go(); },
    calib(b) { figure(b, 'Promised and reached', 'Share of the products with enough stock, four test Mondays. On the gray line, every promise is true.'); let k = 'all'; const N = { all: 'All 1,000 products', Kitchen: 'Kitchen (240 products)', Light: 'Light (77 products)', Christmas: 'Christmas (67 products)' }, T = { all: 'Every promise is almost true. At most 2 points are missing.', Kitchen: 'Very exact.', Light: 'At 65% and 80%, too little: 9 and 7 points are missing.', Christmas: '<b>Every promise is broken.</b> At 80%, only 69% are reached. The model has seen only one Christmas.' }, say = el('<p class="say" role="status"></p>'), draw = plot(b, 320, w => { const tk = [0, .2, .4, .6, .8, 1], F = frame(w, 320, [0, 1, tk, 'promised', v => pc(v)], [0, 1, tk, 'reached', v => pc(v)], 46), P = CAL[k].map(p => [F.X(p[0]), F.Y(p[1])]); return F.grid + `<path d="M${F.X(0)} ${F.Y(0)}L${F.X(1)} ${F.Y(1)}" stroke="var(--soft)" stroke-width="2" stroke-dasharray="6 5"/><path d="M${P.map(p => p.join(' ')).join('L')}" fill="none" stroke="var(--${k === 'Christmas' ? 'hot' : 'teal'})" stroke-width="3"/>` + P.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="6" fill="var(--${k === 'Christmas' ? 'hot' : 'teal'})"/><text x="${p[0] + 9}" y="${p[1] + 15}" font-weight="650">${pc(CAL[k][i][1])}</text>`).join(''); }, 'Six points near a diagonal line', true), go = () => { draw(); say.innerHTML = `${N[k]}. ${T[k]}`; }; b.append(say); controls(b, seg('Group', [['all', 'All'], ['Kitchen', 'Kitchen'], ['Light', 'Light'], ['Christmas', 'Christmas']], 'all', v => { k = v; go(); })); go(); },
    curve(b) { figure(b, 'Read the order from the curve', 'Forecast on 10 October 2011 for the next four weeks. Missing costs 40% of the price.'); const G = [.2, .35, .5, .65, .8, .9]; let i = 0, o = 5; const say = el('<p class="say" role="status"></p>'), at = (Q, l) => { if (l >= .9) return Q[5]; if (l <= .2) return Q[0] * l / .2; const j = G.findIndex(g => g >= l); return Q[j - 1] + (l - G[j - 1]) / (G[j] - G[j - 1]) * (Q[j] - Q[j - 1]); }, draw = plot(b, 300, w => { const [, Q, d] = CURVE[i], top = i === 2 ? 2000 : 600, tk = [0, .25, .5, .75, 1].map(q => q * top), F = frame(w, 300, [0, 1, [0, .2, .4, .6, .8, 1], 'level', v => pc(v)], [0, top, tk, 'pieces'], 46), l = 40 / (40 + o), x = at(Q, l); return F.grid + `<path d="M${[[0, 0], ...G.map((g, j) => [g, Q[j]])].map(p => `${F.X(p[0])} ${F.Y(p[1])}`).join('L')}" fill="none" stroke="var(--teal)" stroke-width="3"/>` + G.map((g, j) => `<circle cx="${F.X(g)}" cy="${F.Y(Q[j])}" r="5" fill="var(--teal)"/>`).join('') + `<path d="M${F.X(0)} ${F.Y(d)}H${F.X(1)}" stroke="var(--navy)" stroke-width="2" stroke-dasharray="6 5"/><path d="M${F.X(l)} ${F.Y(0)}V${F.Y(x)}H${F.X(0)}" fill="none" stroke="var(--hot)" stroke-width="2.5"/><circle cx="${F.X(l)}" cy="${F.Y(x)}" r="8" fill="var(--hot)"/>`; }, 'A rising curve', true), go = () => { draw(); const [n, Q, d] = CURVE[i], l = 40 / (40 + o), x = Math.round(at(Q, l)); say.innerHTML = `${n}: a piece too many costs ${o}% of the price, so the level is 40/(40 + ${o}) = ${pc(l)}. <b>Order ${fmt(x, 0)}.</b> Really sold: ${fmt(d, 0)}, so ${x >= d ? `${fmt(x - d, 0)} were left over` : `${fmt(d - x, 0)} were missing`}.${l > .9 ? ' Above 90%, we have no model and stay at the last point.' : ''}`; }; b.append(legend([['Curve of the model', 'var(--teal)'], ['Your order', 'var(--hot)'], ['Really sold', 'var(--navy)']]), say); controls(b, seg('Product', [[0, 'Red bowl'], [1, 'Gift bag'], [2, 'Jumbo bag']], 0, v => { i = +v; go(); }), range('A piece too many costs', { min: 2, max: 120, value: 5, show: v => v + '%' }, v => { o = v; go(); })); go(); },
    budget(b) { figure(b, 'One price for the money', 'Turn λ up, and all levels fall together. Money for one Monday, bill for a year.'); let k = 0; const T = [['Sold all year', .05, 'teal'], ['Fashion', .2, 'navy'], ['Christmas', .6, 'hot']], say = el('<p class="say" role="status"></p>'), draw = plot(b, 330, w => { const l = PURSE[k][0], X = v => v * (w - 50), Y = 128, F = frame(w, 330, [0, 270, [0, 50, 100, 150, 200, 250], w < 480 ? 'money, thousand pounds' : 'money for one Monday, thousand pounds'], [400, 1500, [500, 1000, 1500], 'bill, thousand pounds'], 48), sq = y => 158 + (y - F.Y(1500)) * (F.Y(400) - 158) / (F.Y(400) - F.Y(1500)); return T.map(([n, o, c], i) => { const v = Math.max(0, (.4 - .6 * l) / (.4 + o)); return `<text x="0" y="${i * 42 + 11}">${n}</text><rect x="0" y="${i * 42 + 16}" width="${X(1)}" height="16" rx="3" fill="var(--line)" opacity=".6"/><rect x="0" y="${i * 42 + 16}" width="${X(v)}" height="16" rx="3" fill="var(--${c})"/><text x="${X(1) + 6}" y="${i * 42 + 29}" font-weight="700">${pc(v)}</text>`; }).join('') + [500, 1000, 1500].map(v => `<path d="M48 ${sq(F.Y(v))}H${w}" stroke="var(--line)"/><text x="42" y="${sq(F.Y(v)) + 4}" text-anchor="end">${fmt(v)}</text>`).join('') + [0, 50, 100, 150, 200, 250].map(v => `<text x="${F.X(v)}" y="${F.Y(400) + 17}" text-anchor="middle">${v}</text>`).join('') + `<text x="${w}" y="${F.Y(400) + 33}" text-anchor="end">${w < 480 ? 'money, thousand pounds' : 'money for one Monday, thousand pounds'}</text><path d="M${PURSE.map(p => `${F.X(p[1] / 1000)} ${sq(F.Y(p[2] / 1000))}`).join('L')}" fill="none" stroke="var(--ink)" stroke-width="2.5"/>` + PURSE.map((p, i) => `<circle cx="${F.X(p[1] / 1000)}" cy="${sq(F.Y(p[2] / 1000))}" r="${i === k ? 9 : 4}" fill="var(--${i === k ? 'hot' : 'ink'})"/>`).join(''); }, 'Three bars for the levels, and a curve of the bill', true), go = () => { draw(); const [l, m, c] = PURSE[k]; say.innerHTML = `λ = ${fmt(l, 2)}: the orders of a Monday cost <b>${fmt(m, 0)}</b> pounds, the bill of a year is <b>${fmt(c, 0)}</b>. ${k ? `That is ${pc(1 - m / 258398)} less money and ${pc(c / 560014 - 1, 1)} more bill.` : 'No limit: each product has its own best level.'}`; }; b.append(say, el('<p class="say">The bars are the levels of the three groups. The curve is the bill for each amount of money.</p>')); controls(b, range('Price of money λ', { min: 0, max: 12, value: 0, show: v => fmt(v * .05, 2) }, v => { k = v; go(); })); go(); },
    bridge(b) { figure(b, 'Move the line', '250 mornings. The truck takes the harbor road if the line lies below 45 minutes.'); const P = DAYS(), n = P.length, mx = mean(P.map(p => p[0])), my = mean(P.map(p => p[1])), s = sum(P.map(p => (p[0] - mx) * (p[1] - my))) / sum(P.map(p => (p[0] - mx) ** 2)), a = my - s * mx; let m = 0; const say = el('<p class="say" role="status"></p>'), jit = i => ((i * 7919) % 100 / 100 - .5) * .6, take = x => a + m + s * x < 45, bad = p => (take(p[0]) ? p[1] : 45) > Math.min(p[1], 45), draw = plot(b, 330, w => { const F = frame(w, 330, [-.5, 10.5, [0, 2, 4, 6, 8, 10], 'ships'], [20, 75, [20, 30, 45, 60, 75], 'minutes'], 38), y = x => a + m + s * x, x0 = Math.max(-.5, (20 - a - m) / s), xc = (45 - a - m) / s; return F.grid + P.map((p, i) => `<circle cx="${F.X(p[0] + jit(i))}" cy="${F.Y(p[1])}" r="3.4" fill="var(--${bad(p) ? 'hot' : 'teal'})" opacity=".75"/>`).join('') + `<path d="M${F.X(-.5)} ${F.Y(45)}H${F.X(10.5)}" stroke="var(--navy)" stroke-width="2.5" stroke-dasharray="7 5"/><path d="M${F.X(x0)} ${F.Y(y(x0))}L${F.X(10.5)} ${F.Y(y(10.5))}" stroke="var(--ink)" stroke-width="3"/>` + (xc > -.5 && xc < 10.5 ? `<circle cx="${F.X(xc)}" cy="${F.Y(45)}" r="8" fill="var(--ink)"/>` : ''); }, 'Points, a rising line and a horizontal line', true), go = () => { draw(); const e = mean(P.map(p => Math.abs(p[1] - a - m - s * p[0]))), t = mean(P.map(p => take(p[0]) ? p[1] : 45)), k = P.filter(bad).length, last = [...Array(11).keys()].filter(take).at(-1); say.innerHTML = `Moved by ${fmt(m, 1)} minutes. Harbor road ${last === undefined ? 'never' : `up to ${last} ships`}. Error of the forecast <b>${fmt(e, 1)}</b>, average trip <b>${fmt(t, 1)}</b>, wrong road on <b>${k} day${k === 1 ? '' : 's'}</b>.${k <= 1 ? ' Almost perfect decisions, with a worse forecast.' : ''}`; }; b.append(legend([['Right road', 'var(--teal)'], ['Wrong road', 'var(--hot)'], ['Ring road, 45 minutes', 'var(--navy)'], ['Forecast for the harbor road', 'var(--ink)']]), say); controls(b, range('Move the line', { min: -20, max: 10, value: 0, show: v => fmt(v / 2, 1) + ' min' }, v => { m = v / 2; go(); })); go(); } } }; }
