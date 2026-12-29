/* K3: classification. 24,000 real flights (data/k3-flights.js, source `nyc`). Learn: day 1 to 273, test: day 274 to 365. The parcels and their costs are invented. */
{ const R = String.raw, { sum } = Stat, IMP = 'import numpy as np\nimport pandas as pd\n', root = Math.sqrt,
  plain = (x, d = 0) => fmt(x, d).replace(/,/g, '').replace('−', '-'), pc = (x, d = 0) => fmt(x * 100, d) + '%',
  tab = (h, rows) => `<div class="scroll"><table>${h.some(Boolean) ? `<thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead>` : ''}<tbody>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,
  code = s => `<pre class="ex"><code>${s}</code></pre>`,
  sig = z => 1 / (1 + Math.exp(-z)), lodds = p => Math.log(p / (1 - p)),
  HOURS = [[5, .053, 94], [6, .082, 1438], [7, .078, 1200], [8, .101, 1431], [9, .103, 1120], [10, .124, 904], [11, .131, 832], [12, .166, 928], [13, .177, 1093], [14, .199, 1123], [15, .245, 1299], [16, .272, 1226], [17, .3, 1342], [18, .271, 1190], [19, .315, 1149], [20, .283, 896], [21, .336, 595], [22, .346, 130]],
  ONE = [-3.1605, .12472],
  /* the model with 27 columns, learned from January to September */
  W = [-2.5627, .1383, .9137, .0378, .2831, .3689, .2537, .7178, -.5591, -.0463, .0007, -.2931, .239, .4651, .8613, .6211, .0617, -.0655, .2581, .7917, .2262, -.3725, -.0085, .0765, -.2304, -.7897, -.2512],
  AIR = ['AA', 'B6', 'EV', 'MQ', 'UA', 'US', 'WN', '9E', 'other'],
  score = f => W[0] + W[1] * (f.hour - 12) + W[2] * (f.rain > 0) + W[3] * f.rain / 10 + W[4] * f.wind / 10 + W[5] * (f.sight < 5) + W[6] * f.before / 10 + W[7] * f.dew / 10 + W[8] * f.temp / 10 + W[9] * f.miles / 1000 + (f.airport === 'EWR' ? W[10] : f.airport === 'JFK' ? W[11] : 0) + (AIR.includes(f.carrier) ? W[12 + AIR.indexOf(f.carrier)] : 0) + (f.weekday > 1 ? W[19 + f.weekday] : 0),
  /* the test flights: [chance, late] */
  TEST = (() => { let o; return () => o ??= Store.files['departures.csv'].split('\n').slice(1).map(l => l.split(',')).filter(r => +r[0] > 273).map(r => [sig(score({ weekday: +r[1], hour: +r[2], airport: r[3], carrier: r[4], miles: +r[5], temp: +r[6], dew: +r[7], wind: +r[8], sight: +r[9], rain: +r[10], before: +r[11] })), +r[13]]); })(),
  four = t => { const o = [0, 0, 0, 0]; for (const [p, y] of TEST()) o[(p > t ? 0 : 2) + (y ? 0 : 1)]++; return o; }, /* caught, false alarm, missed, rightly quiet */
  bill = (t, A = 60, B = 400) => { const [a, b, c] = four(t); return (A * (a + b) + B * c) / TEST().length; },
  auc = () => { const s = [...TEST()].sort((a, b) => a[0] - b[0]); let r = 0, n = 0; s.forEach(([, y], i) => { if (y) { r += i + 1; n++; } }); return (r - n * (n + 1) / 2) / (n * (s.length - n)); },
  EIGHT = [[6, 0], [8, 0], [10, 0], [12, 1], [14, 0], [16, 1], [18, 0], [20, 1]];
Lessons.k3 = { code: 'K3', title: 'Classification', cpim: null,
  lead: 'Which of tomorrow\'s flights will be late? Nobody can answer yes or no. But you can answer "24%", and that is enough to decide. You will build a model for 24,000 real flights from the coin of T4, teach it with one line of calculus, and learn why a model that is wrong more often than a simple rule can still save 28% of the money.',
  strands: ['data', 'math', 'sc'],
  days: [
    ['Yes, no, or 18%', ['tomorrow', 'share', 'line', 'drill1'], 65, 'You will see why "always on time" has 85% right answers and is useless, and why a straight line cannot give chances.'],
    ['A line that bends', ['odds', 'squash', 'read', 'drill2'], 70, 'You will turn any number into a chance, and read what a coefficient says.'],
    ['Learn from coins', ['likely', 'loss', 'learn', 'traps', 'drill3'], 75, 'You will find the best curve from one idea: which chances make the past least surprising?'],
    ['Eighteen thousand flights', ['columns', 'table', 'leak', 'drill4'], 70, 'You will teach a model with 27 columns, and catch a column that knows too much.'],
    ['Two ways to be good', ['pairs', 'honest', 'drill5'], 65, 'You will test two different things: does the model put flights in the right order, and are its chances true?'],
    ['Where do you cut?', ['cut', 'four', 'few', 'balance', 'drill6'], 75, 'You will prove where the cut belongs, and leave a popular mistake to others.'],
    ['Does it last?', ['autumn', 'sure', 'card', 'report', 'drill7'], 65, 'You will see the model meet a new season, and give the saving with an honest range.']],
  sections: [
    { id: 'tomorrow', lens: 'sc', title: 'The parcel must be there at nine', html: R`
<p>A courier company in New York sends urgent machine parts. A factory in Chicago stands still, a part flies tonight or tomorrow morning, and somebody waits at the airport. The company does not own airplanes. It books space on normal passenger flights.</p>
<p>Sometimes a flight is late, or it never starts. Then the factory waits, and the company pays <b>400 dollars</b> of damages. There is a way out: on the evening before, it can reserve a <b>plan B</b>, a seat for a person who carries the part on another flight. This costs <b>60 dollars</b>, and then the part always arrives in time.</p>
<p>So for each flight there is one question on the evening before: plan B, yes or no? Until now, a forecast was a number, such as 240 pieces in S6 or 1.79 dollars in K1. If the number was a little wrong, the plan was a little wrong. Here the answer is one of two words, and "a little wrong" does not exist. This is called [[classification::Predict to which of a few groups something belongs, for example late or on time]]. It is everywhere in a supply chain. Will this customer pay? Is this part broken? Will this supplier deliver?</p>
<p>Notice that there are two problems in the story, and people like to mix them. One is about the world: will the flight be late? The other one is about money: what should we do? The first five parts of this lesson answer the first question, and only then we come to the second.</p>
<p>We use 24,000 real flights, chosen at random from all flights that left the three airports of New York in 2013. {{nyc}} "Late" means: more than 30 minutes late at the end, or cancelled.</p>
<div data-ask="0"></div>` },
    { id: 'share', lens: 'data', title: 'Right in 85% of the cases', html: R`
<p>First, cut the data as in K2. We learn from January to September (17,990 flights) and test with October to December (6,010 flights). The cut follows the calendar, without shuffling, because in real life you also learn from the past and work in the future.</p>
<p>Before you build anything, look for the simplest rule that a lazy person would use. In the test, 886 flights were late, and this is 14.7%. So here is a very simple "model": <b>always say "on time"</b>. It is right in 85.3% of the cases. Many projects would be proud of this number. Would you buy it?</p>
<p>It has never found a single late flight. It costs $0.147 \cdot 400 = 59$ dollars per flight, exactly as much as doing nothing, because it <b>is</b> doing nothing. The share of right answers is called [[accuracy::The share of all answers that are right. If one group is rare, it says almost nothing]], and when one of the two groups is rare, it is a bad judge. It counts all mistakes as equal, and nearly all of its points come from the easy cases. Remember the test for a rare illness in T4: there, too, almost everybody was healthy.</p>
<p>So the answer "yes" or "no" is too rough. Is there something in the data that tells us more? Look at the planned hour. Before you look, guess: is a flight in the morning or in the evening safer?</p>
<div data-fig="hours"></div>
<p>In the morning at six, 8 of 100 flights are late. At nine in the evening it is 34 of 100. An airplane flies several times a day, and it takes its delay with it. So the hour does not tell us yes or no. Even at nine in the evening, most flights are on time. It tells us a <b>chance</b>. And a chance is exactly what we need, because it can be compared with money later.</p>
<div data-run="0"></div>
<div data-ask="1"></div>` },
    { id: 'line', lens: 'math', title: 'The line does not know that 0 and 1 are walls', html: R`
<p>How do we get a chance for each flight? You know a tool that seems to fit: write 1 for late, 0 for on time, and draw a regression line (K1). The mean of zeros and ones is a share, so the line gives chances:</p>
$$\hat p = -0.048 + 0.0185 \cdot \text{hour}$$
<p>At 15:00 it says 23%, which is not bad, because the bar in the figure is at 24.5%. But at 2 in the night, the line says −1%. With more columns it gets worse, because rain, wind and evening together can give 110%.</p>
<p>You could cut these numbers off at 0 and 1. But this would only hide the reason. A line rises by the same amount everywhere, and a chance does not work like this. From 50% to 60% is a small step. From 95% to 105% is impossible. And from 0.1% to 10.1% is a revolution: something that never happened now happens every week. The same ten points mean something different at each place, because a chance has <b>walls</b>.</p>
<p>So we need a curve that is almost a line in the middle, and that becomes flat near the walls. In the figure above, switch to "S curve". One could draw such a curve in many ways. In the next part we do not choose one because it looks nice. We look for a place where a straight line is allowed, and the curve will come out by itself.</p>
<div data-ask="2"></div>` },
    { id: 'drill1', lens: 'data', title: 'Practice: shares', html: '<div data-drills="0-3"></div>' },
    { id: 'odds', lens: 'math', title: 'How a bookmaker counts', html: R`
<p>The walls belong to the way in which we write a chance. Perhaps there is another way to write it. People who bet on horses do not say "25%". They say "3 to 1 against". For each time that it happens, there are three times that it does not. This number is called the [[odds::The chance that something happens, divided by the chance that it does not. 25% are odds of 1/3]]:</p>
$$\text{odds} = \frac{p}{1 - p}$$
${tab(['Chance p', '1%', '10%', '25%', '50%', '75%', '90%', '99%'], [['Odds', '1/99', '1/9', '1/3', '1', '3', '9', '99'], ['ln(odds)', ...[.01, .1, .25, .5, .75, .9, .99].map(p => fmt(lodds(p), 2))]])}
<p>What have we won? Look at the first line of the table. The upper wall has disappeared, because odds can be as large as you like. The lower wall is still there, because they are never below 0. But for a number that is always positive, you know a tool, the logarithm (T2). Look at the last line. Now there are <b>no walls</b> at all. And it is beautifully symmetric, because 25% and 75% are $-1.10$ and $+1.10$, so "late" and "on time" are treated in the same way.</p>
<p>This number, $\ln \frac{p}{1-p}$, is called the [[log-odds::The logarithm of the odds. It can be any number: 0 means 50%, positive means more likely than not]], or the <b>logit</b>. Joseph Berkson gave it this name in 1944, in an article about the effect of poisons. {{brk}}</p>
<p>And this is the whole idea of the lesson: <b>if chances have walls and log-odds have none, draw the line there.</b> A line can rise there as far as it likes, and it never meets anything.</p>
<div data-ask="3"></div>` },
    { id: 'squash', lens: 'math', title: 'The way back', html: R`
<p>But nobody wants a forecast in log-odds, so we need the way back. We say that the log-odds are a line, $\ln \frac{p}{1 - p} = z$ with $z = b + wx$. Solve this for $p$:</p>
$$\frac{p}{1-p} = e^z \ \Rightarrow\ p = e^z - p\,e^z \ \Rightarrow\ p\,(1 + e^z) = e^z \ \Rightarrow\ \boxed{\,p = \frac{1}{1 + e^{-z}} = \sigma(z)\,}$$
<p>This is the [[logistic function::The S curve 1/(1 + e^(−z)). It turns any number into a chance between 0 and 1]], often called the sigmoid. Here is the S curve, and we did not have to invent it. Test it at its ends. If $z$ is very large, $e^{-z}$ is nearly 0 and $p$ is nearly 1. If $z$ is very negative, the bottom is enormous and $p$ is nearly 0. And $z = 0$ gives one half. You can put any number in, and you always get a chance.</p>
<p>For the hour, the best curve is $z = -3.16 + 0.125 \cdot \text{hour}$ (you will find it yourself in Part 3). Try to lay the curve on the points by hand. First find the slope with $w$, then move the whole curve with $b$. You will see that the two sliders disturb each other. Keep your best pair, and compare it with the numbers above.</p>
<div data-fig="squash"></div>
<p>How steep is the curve? Its derivative (T7) is one of the nicest in mathematics:</p>
$$\sigma'(z) = \sigma(z)\,(1 - \sigma(z)) = p(1 - p)$$
<p>(Write $\sigma = (1 + e^{-z})^{-1}$. The chain rule gives $\frac{e^{-z}}{(1 + e^{-z})^2}$, and this is $\frac{1}{1+e^{-z}} \cdot \frac{e^{-z}}{1 + e^{-z}} = p \cdot (1 - p)$.) It is largest at 50%, where it is $\frac14$, and it goes to zero at both walls. You also know $p(1-p)$ already, because it is the variance of a single yes or no (T5). So the formula says something sensible. Where we are least sure, new information moves the chance most. If somebody is already nearly certain, one more argument changes little.</p>
<div data-ask="4"></div>` },
    { id: 'read', lens: 'math', title: 'What does 0.125 mean?', html: R`
<p>A model that you cannot read is hard to defend. In K1, a coefficient said: "one more, and the answer rises by so much". What does 0.125 say here? The same sentence is only true for the log-odds, and nobody thinks in log-odds. But look at the odds. One hour later, $z$ rises by $w$, so</p>
$$\text{odds}_{\text{new}} = e^{z + w} = e^z \cdot e^w = \text{odds} \cdot e^{w}$$
<p><b>One step more multiplies the odds by $e^w$.</b> With $w = 0.125$, this is 1.13. Each hour later, the odds of being late are 13% higher, in the morning and in the evening. This factor is called the [[odds ratio::The number by which the odds are multiplied if one column rises by 1. It is e to the power of the coefficient]].</p>
<p>For the chance itself, there is no such simple sentence, because the curve is steep in the middle and flat at the ends. But there is a quick rule. The slope is $w \cdot p(1-p)$, and this is never more than $\frac{w}{4}$. So divide the coefficient by 4: one hour later adds <b>at most</b> 3.1 percentage points. In the evening ($p = 0.3$) it is $0.125 \cdot 0.21 = 2.6$ points, in the morning ($p = 0.08$) only 0.9.</p>
<p>Be careful with one mistake that you will read in many newspapers. "The odds double" does not mean "the chance doubles". From 1% to 2% it is almost the same. But if a chance of 50% has its odds doubled, it becomes 67%, and not 100%. If somebody shows you an odds ratio, always ask: from which chance do we start?</p>
<div data-ask="5"></div>` },
    { id: 'drill2', lens: 'math', title: 'Practice: odds and curves', html: '<div data-drills="4-8"></div>' },
    { id: 'likely', lens: 'math', title: 'Which curve makes the past least surprising?', html: R`
<p>We know the form of the curve. Which $b$ and $w$ are the best? For K1 we took the line with the smallest squared errors. This fitted to numbers with a bell-shaped error. A flight that is late or on time has no such error, so we need another judge. Let us look for one that belongs to coins.</p>
<p>Take only eight flights, two hours apart:</p>
${tab(['Hour', ...EIGHT.map(e => e[0])], [['Late?', ...EIGHT.map(e => e[1] ? '<b>yes</b>' : 'no')]])}
<p>A curve says for each flight a chance $p_i$. Imagine that each flight throws its own bent coin (T4). How likely is it that exactly this happens: no, no, no, yes, no, yes, no, yes? The coins are independent, so multiply. For a late flight take $p_i$, for the others $1 - p_i$:</p>
$$L = (1 - p_1)(1 - p_2)(1 - p_3)\,p_4\,(1 - p_5)\,p_6\,(1 - p_7)\,p_8$$
<p>This is the [[likelihood::How likely are the data that we have really seen, if the model were true]]. Now turn the question around. The data are fixed, because they have happened. The curve is what we may choose. <b>Which curve makes the data most likely?</b> In other words: in which world would the past be the least surprising? Ronald Fisher called this the maximum likelihood, and it is the most important idea of statistics after the mean.</p>
<div data-fig="coins"></div>
<p>Try it before you read on. A curve that is too steep is very sure, and pays a high price at 14:00 and 18:00, where the flights did not do what it expected. A flat one is never surprised, but it has learned nothing. The best one lies between them, and it is a compromise between courage and care.</p>
<div data-ask="6"></div>` },
    { id: 'loss', lens: 'math', title: 'The price of a surprise', html: R`
<p>With 18,000 flights, the product has 18,000 factors below 1. No computer can hold such a small number. Take the logarithm, and the product becomes a sum (T2). Put a minus in front, so that small is good, and divide by the number of flights:</p>
$$\text{log loss} = -\frac1n \sum_i \Big[\, y_i \ln p_i + (1 - y_i)\ln(1 - p_i) \,\Big]$$
<p>($y_i$ is 1 or 0, so only one of the two parts is alive.) It looks like a formula for computers. In fact it is easy to understand. Read it as a list of fines:</p>
${tab(['You said', '1%', '10%', '30%', '50%', '90%', '99%'], [['… and it was late', ...[.01, .1, .3, .5, .9, .99].map(p => fmt(-Math.log(p), 2))], ['… and it was on time', ...[.01, .1, .3, .5, .9, .99].map(p => fmt(-Math.log(1 - p), 2))]])}
<p>Who says "1%" and is wrong pays 4.61. Who says 50% always pays 0.69. And who says "impossible" and is wrong pays <b>infinitely much</b>. This is the right education for a forecaster. Be as sure as you can, but never surer than you should be.</p>
<p>But will a clever forecaster perhaps get a better score if he does not say what he believes, but something a little more careful, or a little bolder? With many scores this is possible, but here it is not. Suppose that something happens with the chance $q$, and you say $p$. On average you pay $-q \ln p - (1 - q) \ln(1 - p)$. The derivative is $-\frac{q}{p} + \frac{1-q}{1-p}$, and it is zero exactly for $p = q$. So <b>nobody can win by lying.</b> A judge with this property is called [[proper::A score that is best on average if you say the chance that you really believe]]. We have found our judge by asking for the least surprising world, and he turns out to be honest as well.</p>
<div data-ask="7"></div>` },
    { id: 'learn', lens: 'math', title: 'One line of calculus', html: R`
<p>Now find the best $b$ and $w$. For K1 there was a formula. Here there is none, because the unknown numbers sit inside an exponential. But we have a hill and a compass (T14). We only need the derivative, and it hides a surprise.</p>
<p>Take the loss of one flight. Begin with the derivative for $z$, with the chain rule and $\sigma' = p(1-p)$. For a late flight ($y = 1$) it is</p>
$$\frac{d}{dz}\big(-\ln p\big) = -\frac{1}{p} \cdot p(1-p) = -(1 - p) = p - 1$$
<p>For the others ($y = 0$) it is $\ \frac{d}{dz}(-\ln(1-p)) = \frac{1}{1-p} \cdot p(1-p) = p$. Both are the same formula, $p - y$, because the logarithm and the exponential have canceled each other. For a coefficient $w_j$, multiply with its column:</p>
$$\boxed{\ \frac{\partial\,\text{loss}}{\partial w_j} = \frac1n\sum_i (p_i - y_i)\,x_{ij}\ }$$
<p><b>Said minus happened, times the column.</b> This is exactly the formula of K1! There, $p$ was a line, and here it is a curve. Everything else is the same. What does it tell us at the best point, where all these sums are zero? For the column of ones it means that <b>the mean of all chances is exactly the share of late flights</b>. For the column "rain" it means that among all flights with rain, the model is right on average. So the model is honest about each column that it knows, and says nothing about those that it does not know.</p>
<p>Can we be stuck in a wrong valley, as in R7? No. The loss is a bowl (T15): its second derivative is $\frac1n \sum p_i(1-p_i)x_{ij}x_{ik}$, a matrix that never bends down. So there is only one valley, and no other starting point gives another answer. Newton's method (T14) divides the slope by this bend and needs five steps for 18,000 flights.</p>
<div data-run="1"></div>
<div data-ask="8"></div>` },
    { id: 'traps', lens: 'math', title: 'When the data are too clean', html: R`
<p>A bowl has one valley, but there is a case in which it has no bottom. Suppose that all flights before 15:00 were on time and all later ones were late, without a single exception. What is the best curve? A steep one. And a steeper one is even better, because it is surer and still never wrong. $w$ grows and grows, and the loss goes to zero, but it never arrives. The computer reports $w = 38.4$ with an error of 12,000, or it does not stop.</p>
<p>This is called <b>perfect separation</b>. It sounds like a success, and it is a sign that the data are too small for the question. With 18,000 flights and one column it does not happen. With 40 suppliers and 10 columns it happens often, because with so many columns, some combination will separate them by chance.</p>
<p>The medicine is ridge (K2): add a small price $\lambda \sum w_j^2$ for large coefficients. Then being surer costs something, and the bowl has a bottom again. (scikit-learn does this by default, even if you do not ask. Look for the letter <code>C</code>: it is $\frac1\lambda$.)</p>
<p>And if you find perfect separation in <b>large</b> data, do not celebrate, because then it is no chance. Probably a column knows the answer already. We come to this in the next part.</p>
<div data-ask="9"></div>` },
    { id: 'drill3', lens: 'math', title: 'Practice: surprise and slope', html: '<div data-drills="9-13"></div>' },
    { id: 'columns', lens: 'data', title: 'What do you know on the evening before?', html: R`
<p>One column, the hour, was enough to understand the method. Now build a real model. The first temptation is to put in everything that is in the file. Resist, and ask of each column when somebody could have known it. The plan B must be booked on the evening before. So we may use only what is known then:</p>
<ul><li><b>The plan:</b> hour, day of the week, airport, airline, distance.</li>
<li><b>The weather at the planned hour:</b> rain, wind, how far you can see, temperature, and the dew point (warm and wet air makes thunderstorms).</li>
<li><b>How was today?</b> The share of late flights at this airport on the day before. Storms and tired crews often stay for more than one day.</li></ul>
<p>Be honest about the second point. We use the weather that was <b>measured</b> at this hour. In real life you only have a forecast of it. So our results will be a little too good. Write this down now, before you forget it, and before a good number makes you want to forget it.</p>
<p>Make one column for each of them. For airlines and days use dummies, as in K1. With the column of ones, there are 27.</p>
<div data-run="2"></div>
<div data-ask="10"></div>` },
    { id: 'table', lens: 'data', title: 'Read the table', html: R`
<p>Some of the 27 coefficients, and what they do to the odds:</p>
${tab(['Column', 'w', 'Odds times'], [['One hour later', .138, 1.15], ['Rain, yes or no', .914, 2.49], ['10 km/h more wind', .283, 1.33], ['Fog: less than 5 km to see', .369, 1.45], ['10 points more late flights yesterday', .254, 1.29], ['Dew point 10° higher', .718, 2.05], ['Temperature 10° higher', -.559, .57], ['Airline EV, and not DL', .861, 2.37], ['Saturday, and not Monday', -.790, .45]].map(r => [r[0], fmt(r[1], 2), `<b>${fmt(r[2], 2)}</b>`]))}
<p>Rain multiplies the odds by 2.5, all else equal. Is this "true"? It is the effect in this model, if everything else stays as it is. But when it rains, nothing else stays as it is. Rain also comes with fog, wind and wet air, and each of them has its own line. If you want to know what a rainy <b>day</b> does, add them.</p>
<p>Now find two lines that look strange together. Warm air helps, but a high dew point hurts. They nearly always rise together (their correlation is 0.88), so read them as a pair: what counts is <b>wet</b> air compared with its temperature. A single line of such a table can say the opposite of what you see at the airport. Never cut one line out and make a story of it (K1).</p>
<p>And look at airline EV. Its odds are 2.4 times those of DL. Is it "bad"? It flies small airplanes for others, on short routes, into airports where storms close the runways. The model knows none of this. So it says where to be careful, and not who is guilty. Try your own flight:</p>
<div data-fig="ask"></div>
<div data-ask="11"></div>` },
    { id: 'leak', lens: 'sc', title: 'A column that knows too much', html: R`
<p>There is one more column in the file: <code>left</code>, the delay at the start, in minutes. Add it, and the model becomes wonderful. In a test that you will learn in the next part, it jumps from 0.74 to <b>0.95</b> (1.0 is perfect). You have found the best column of all. Will you show it to your boss?</p>
<p>Of course a flight that starts an hour late arrives late. But on the evening before, nobody knows this number. The model would work only on a day on which we do not need it any more. In K2 this was called a <b>leak</b>. Here it is easy to see. In a company with 300 columns it is not. The table with "customers who did not pay" has a column "number of letters from the lawyer". The table with "broken machines" has "hours of repair". Nobody has put them there to deceive you. They were written later, into the same row.</p>
<p>So ask two questions about each column: <b>When</b> was this value written? And could it be a <b>consequence</b> of what I want to predict? And remember the feeling that you had when you read 0.95. If a model is too good, do not look for a prize, but look for the leak.</p>
<div data-run="3"></div>
<div data-ask="12"></div>` },
    { id: 'drill4', lens: 'data', title: 'Practice: use the model', html: '<div data-drills="14-17"></div>' },
    { id: 'pairs', lens: 'math', title: 'Does it put them in the right order?', html: R`
<p>The model gives each test flight a chance. How good is it? We already know that accuracy is a bad judge. A chance can be good in two different ways, and we need a test for each. The first way: it puts the flights in the right <b>order</b>.</p>
<p>Take one flight that was late and one that was on time, at random, and look at the two chances. Did the model give the late one the higher number? With a coin, the answer is yes in 50% of the cases, and with a perfect model always. For our model it is <b>73.8%</b>. This number is called the AUC:</p>
$$\text{AUC} = P\big(\text{chance of a late flight} > \text{chance of an on-time flight}\big)$$
<p>This number is called AUC, the area under the [[ROC curve::Move the cut from 1 to 0 and draw: which share of the late ones do we catch, and which share of the others gets a false alarm]]. How can an area be the chance of winning such a game? Sort all flights, the most dangerous first, and walk through the list. Each late flight is one step up, each on-time flight one step to the right. The area below the curve then counts the pairs in which the late one came first. James Hanley and Barbara McNeil showed in 1982 that this is exact. {{hmn}} With only the hour as a column, the AUC is 0.635. The weather and yesterday bring the rest.</p>
<div data-fig="roc"></div>
<p>Move the cut and watch the point, and the number that does not move. The AUC judges the whole list, before anybody has decided where to cut.</p>
<div data-run="4"></div>
<p>So what does it <b>not</b> see? Divide all chances by 10, and the order stays the same. The AUC does not change, but "plan B if more than 15%" now never buys anything. A model can have a perfect order and be useless for our decision.</p>
<div data-ask="13"></div>` },
    { id: 'honest', lens: 'data', title: 'When it says 30%, is it 30%?', html: R`
<p>So we need the second test: are the numbers themselves <b>true</b>? But what does it mean that "30%" is true, if a flight is either late or not? For a single flight it means nothing. Collect all flights for which the model said about 30%. If the model is honest, about 30% of them were late. Sort the 6,010 test flights by their chance, cut them into ten groups, and compare. Before you look: is our model too brave or too careful?</p>
<div data-fig="calib"></div>
<p>This is called [[calibration::Among all cases with a chance of about 30%, about 30% really happen]]. Our model does it well for small chances. For the higher ones it says too much: 23% where 17% were late, 51% where 43% were late. On average it says 17.2%, and the truth was 14.7%. On the data from which it learned, this could not happen, as you have proved in Part 3. Here it can, because autumn was better than the first nine months. You will see more of this in Part 7.</p>
<div data-run="5"></div>
<p>We have two different qualities, and you need to know which one you want. Suppose you have <b>five</b> people and want to call the five most difficult customers. Then only the <b>order</b> counts, and the AUC is the right judge. But if you compare a chance with <b>money</b>, the number itself must be true, and you need calibration.</p>
<p>The log loss tests both at the same time. It is 0.373 for our model, 0.413 with only the hour, and 0.426 if you always say the average of the first nine months. The differences look small. The next part translates them into dollars.</p>
<div data-ask="14"></div>` },
    { id: 'drill5', lens: 'math', title: 'Practice: order and honesty', html: '<div data-drills="18-22"></div>' },
    { id: 'cut', lens: 'math', title: 'Not at 50%', html: R`
<p>Now the second question of the first page, the decision. A flight has a chance $p$ of being late. With plan B you pay 60 dollars, whatever happens. Without it, you pay 400 dollars with the chance $p$, so on average $400\,p$. Plan B is better if $60 < 400\,p$, so if $p > 0.15$. In general, with the cost $A$ of acting and the damage $D$ that it prevents:</p>
$$\boxed{\ \text{act if } \ p > \frac{A}{D}\ }$$
<p>Read the rule at its ends. If acting costs nothing, $A = 0$, you always act. If acting costs as much as the damage, $A = D$, you act only when you are certain. If it costs more, you never act, and you do not need a model at all. So the money alone tells you whether a project like this can be worth anything, before anybody has collected data.</p>
<p>You know this calculation. It is the newsvendor of S8, for a single yes or no. And more general, if a false alarm costs $C_{FP}$ and a missed one $C_{FN}$, both compared with the right decision, the cut is $\frac{C_{FP}}{C_{FP} + C_{FN}}$. (Here: a false alarm costs 60, a missed late flight $400 - 60 = 340$. And $\frac{60}{60 + 340} = 0.15$.) Charles Elkan collected these rules in 2001. {{elk}}</p>
<p>Look at what is <b>not</b> in the formula: the model. The cut comes only from the money, and the chance comes only from the data. This is why we kept the two questions apart. Most programs mix them. They cut at <b>50%</b> if you do not say anything, and this is right only if both mistakes cost the same. How often is this true in your life?</p>
<div data-ask="15"></div>` },
    { id: 'four', lens: 'data', title: 'Wrong more often, and much cheaper', html: R`
<p>What does the cut do to the 6,010 flights? For each cut there are four kinds of flights. The table of these four is called the [[confusion matrix::A table with four numbers: caught, false alarm, missed, rightly quiet]]:</p>
${tab(['Cut at 15%', 'Was late', 'Was on time'], [['Plan B', '<b>626</b> caught', '1,906 false alarms'], ['No plan B', '260 missed', '3,218 rightly quiet']])}
<p>Two shares have names. Of the late flights, we catch $\frac{626}{886} = 71\%$. This is the [[recall::Of all cases that really happened, which share did the model catch]]. Of our alarms, $\frac{626}{2532} = 25\%$ are right. This is the [[precision::Of all alarms, which share was right]]. So three of four plans B were not needed. It looks like a waste, and in a meeting somebody will say so. Is he right? Do not decide this by feeling, but calculate:</p>
<div data-fig="money"></div>
${tab(['', 'Right answers', 'Dollars per flight'], [['Always "on time": never a plan B', '85.3%', '58.97'], ['Always plan B', '14.7%', '60.00'], ['Model, cut at 50%', '85.1%', '53.54'], ['Model, cut at 15%', '<b>64.0%</b>', '<b>42.58</b>']])}
<p>Read the last line twice. The best decision is <b>wrong in 36% of the cases</b>, and it saves 16.40 dollars per flight, 28% of all costs. The most "accurate" rule in the table is the one that does nothing. How can being wrong so often be good? Because the mistakes have different prices. One missed late flight costs as much as nearly six false alarms, so it is sensible to make five of them to avoid one. If a colleague shows you accuracy, ask him for dollars.</p>
<p>Move the slider and look for the cheapest cut. In this test, a cut at 20% would have been even a little cheaper, 41.42. Should we take it? We may not choose it now, because we would learn it from the test, and then the test is no test any more (K2). But notice how flat the curve is around the bottom. A cut that is a little wrong costs little. Then change what a late part costs, and see how far the bottom moves.</p>
<div data-run="6"></div>
<div data-ask="16"></div>` },
    { id: 'few', lens: 'sc', title: 'Only ten people', html: R`
<p>The rule "above 15%" assumes that you can buy as many plans B as you like. What if the company has only ten people for plan B each day, and about 66 flights? Then the cut does not come from money but from the list: take the ten flights with the highest chance. Now it is the order that counts, and not the exact number.</p>
<p>In our test, 26% of these ten are late. At random, it would be 15%. So with 15% of the flights, you catch 27% of the late ones. The factor $\frac{26}{15} = 1.8$ is called the <b>lift</b>. It is a good number for a meeting, because everybody understands "nearly twice as good as choosing blindly".</p>
<p>And what is an eleventh person worth? You know the answer from T15 and S18: a limit has a price. The eleventh flight on the list has a chance of perhaps 22%. A plan B for it saves $0.22 \cdot 400 - 60 = 28$ dollars. So the shadow price of a person is 28 dollars on a normal day. On a day with a storm, when 40 flights have more than 50%, it is much higher. This is a good argument for people on call. The model for chances has become a part of a plan, and this is the reason why this lesson stands in a course about supply chains.</p>
<div data-ask="17"></div>` },
    { id: 'balance', lens: 'data', title: 'A popular mistake', html: R`
<p>Now that you know where the cut comes from, you can judge an advice that you will read in many courses: "Late flights are rare, so the data are <b>unbalanced</b>. Repair this: copy the rare cases, or throw away the frequent ones, until both are 50%." Many programs have a switch for it, and it sounds like good care. But what does it do?</p>
${tab(['', 'AUC', 'Mean chance (truth 14.7%)', 'Cost with the cut at 15%'], [['Model as it is', '0.738', '17.2%', '<b>42.58</b>'], ['Trained on "balanced" data', '0.738', '<b>40.5%</b>', '55.63']])}
<p>The order is the same. Nothing was learned, because copying a flight does not bring any new information. But the chances are now lies: the model says 40% where 15% are late, because it has seen a world in which every second flight is late. (Exactly: if the true share is $\pi$, balancing multiplies all odds by $\frac{1 - \pi}{\pi}$. Divide by this number, and you are back.) With the cut at 15%, it buys a plan B for 90% of all flights.</p>
<p>Why do so many people like the switch? Because they cut at 50%. With honest chances, such a cut catches nearly nothing. Balancing moves the chances up until 50% begins to work. So it repairs one mistake with another one. Researchers tested this carefully in 2022, with logistic regression and three such methods. The models were not better at telling cases apart, and their chances were much too high. {{gbh}} Their conclusion: unequal groups are not a problem in themselves.</p>
<p class="key">Do not change the data to get more alarms. Change the cut.</p>
<div data-run="7"></div>
<div data-ask="18"></div>` },
    { id: 'drill6', lens: 'sc', title: 'Practice: cuts and costs', html: '<div data-drills="23-27"></div>' },
    { id: 'autumn', lens: 'data', title: 'The model meets the autumn', html: R`
<p>We have tested the model on three months together. Look at them one by one:</p>
${tab(['', 'October', 'November', 'December'], [['The model says', '14.9%', '14.2%', '22.7%'], ['Really late', '<b>10.5%</b>', '<b>10.5%</b>', '<b>23.7%</b>'], ['AUC', '0.71', '0.67', '0.74']])}
<p>October and November were calm, so the model expected more trouble than came. In December it was right again. The world has moved a little away from the data that the model had learned from. This is called [[drift::The world changes, so a model that was true becomes slowly wrong]].</p>
<p>You want to repair it, of course. Here is an idea that sounds clever. At the end of October, correct the model. It says 14.9%, and the truth was 10.5%, so lower all log-odds by 0.44. Then October is perfect. And November and December? The corrected model costs 45.18 dollars per flight, and the old one 44.85. The log loss is worse, too. So <b>the correction made it worse</b>, because December came.</p>
<p>What do you learn? Not "never correct". We had one month and treated it as a law. Was October the beginning of a new world, or only a calm month? From inside October, nobody can know it. It is the question of S6, whether a change is a signal or noise. The better answer is a model that has learned from several years, so that it has seen more than one December. And until then, watch it every month, as in S6 and D7.</p>
<div data-ask="19"></div>` },
    { id: 'sure', lens: 'math', title: '6,010 flights are only 91 days', html: R`
<p>We save 16.40 dollars per flight. How sure is this number? With 6,010 flights, T10 gives a standard error of 1.47, so with 95% the truth is between 13.5 and 19.3. This looks very good, but it is <b>wrong</b>.</p>
<p>The formula believes that the flights are independent. They are not. If a snowstorm comes, 40 flights are late <b>together</b>. This is one event and not 40. In truth we have seen 91 days, and some of them were bad. A large table with many rows can be a small table with many copies.</p>
<p>So let the days be the coins. Draw 91 days at random with putting back (T10), calculate the saving, and repeat this 4,000 times:</p>
$$95\% \text{ of the results lie between } \mathbf{7.90} \text{ and } \mathbf{25.80} \text{ dollars}$$
<p>The range is three times as wide. The saving is still clearly positive, so the decision does not change. But "about 16, and somewhere between 8 and 26" is another sentence than "16.40", and it is the one that you can defend next year. The same is true for the coefficients. By the usual formula, the error of "rain" is 0.09, and by days 0.14. For each day of the week it is 0.08 and 0.18.</p>
<div data-run="8"></div>
<div data-ask="20"></div>` },
    { id: 'card', lens: 'tech', title: 'Should it be more clever?', html: R`
<p>Logistic regression is old, and today there are forests, boosting and neural networks. You will meet the first two in K4, with the same flights. Before you do, ask how much you can expect.</p>
<p>David Hand wrote an article with a good title in 2006: "Classifier technology and the illusion of progress". {{hnt}} He argues that in real problems the simple methods often reach most of what is possible, and that the last percent of the clever ones disappears in things that no test shows: the world drifts, the costs are not known exactly, and "late" is defined a little differently next year. You have just seen two of these three with your own data.</p>
<p>So begin with this model. You can write it on one page, you can check each number, and if it is wrong, you can see why. Then let the clever ones try to beat it. They now have a real opponent, and not the lazy rule of the first page.</p>
<p>And write the card (K2): what it predicts, from which data, what it must not be used for, how good it was, and who watches it. Write also the two weak points that you have found yourself, the measured weather and the single year.</p>
<div data-ask="21"></div>` },
    { id: 'report', lens: 'sc', title: 'Three people ask', html: R`
<p>Three people ask, and each question belongs to one part of the lesson. Look for the word in each letter that is used in another meaning than yours.</p>
<p>The head of the courier company looks at your table: "Your model has 64% right answers, but my nephew has written one with 85%."</p>
<div data-essay="0"></div>
<p>The software team wants to use the model next year for flights from Atlanta, too. "An airport is an airport."</p>
<div data-essay="1"></div>
<p>The manager of the airline EV has seen the list of coefficients and is angry.</p>
<div data-essay="2"></div>` },
    { id: 'drill7', lens: 'data', title: 'Practice: trust', html: '<div data-drills="28-31"></div>' }],
  mine: [[R`Explain it`, R`Explain to a friend why a model with 64% right answers can be worth more than one with 85%. Use the words "false alarm" and "missed", and a price for each.`], [R`Use it`, R`Take a yes-or-no decision that you make often, such as taking an umbrella. What does acting cost, and what damage does it prevent? From which chance on should you act, and what do you do in fact?`], [R`Doubt it`, R`A colleague shows a model with an AUC of 0.95. Name two questions about its columns, and one about its test, that you ask before you say anything nice.`]],
  asks: [
    { q: 'Plan B costs 60 dollars and a late part costs 400. A flight is late with the chance 10%. What do you do?', opts: [['No plan B: on average I pay 40', '10% of 400 is less than 60.'], ['Plan B, to be safe', 'Safe, and 20 dollars too expensive on average. With 66 flights a day, this is 1,320 dollars.'], ['It depends on the weather', 'The weather is already in the 10%.']] },
    { q: 'A factory makes 1,000 lamps, and 3 are broken. A test says "good" for every lamp. How large is its accuracy?', opts: [['99.7%', 'And it has never found anything. Accuracy is blind for rare things.'], ['0%', 'It is right about 997 lamps.'], ['0.3%', 'This is the share of broken lamps.']] },
    { q: 'For which chance is a straight line a good friend?', opts: [['Between about 20% and 80%', 'There the S curve is almost straight.'], ['Below 5%', 'There the line soon says less than zero.'], ['For all', 'Walls at 0 and 1 make it wrong at the ends.']] },
    { q: 'The odds are 4. What is the chance?', opts: [['80%', '4 times yes for each no: 4 of 5.'], ['25%', 'These are odds of 1/3.'], ['40%', 'These would be odds of 2/3.']] },
    { q: 'z rises from 0 to 1, and then from 4 to 5. When does the chance rise more?', opts: [['From 0 to 1', 'From 50% to 73%. Later only from 98.2% to 99.3%.'], ['From 4 to 5', 'There, the curve is already near its wall.'], ['Both times the same', 'This is true for the log-odds, and not for the chance.']] },
    { q: 'Rain has the odds ratio 2.5. A flight had the chance 10% without rain. And now?', opts: [['22%', 'Odds 1/9 become 2.5/9 = 0.28. And 0.28 / 1.28 = 22%.'], ['25%', 'You multiplied the chance. Multiply the odds.'], ['12.5%', 'You added 2.5 points.']] },
    { q: 'In the likelihood, why do you write 1 − p for a flight that was on time?', opts: [['Because "on time" had the chance 1 − p', 'We ask for the chance of what really happened.'], ['Because on time is the opposite', 'Yes, but the reason is that its chance counts.'], ['To punish the model', 'The product punishes by itself.']] },
    { q: 'A colleague says 0% for a flight, and it is late. What is his log loss for the whole year?', opts: [['Infinite', 'One "impossible" that happens destroys everything.'], ['4.61', 'This is the fine for 1%.'], ['It is only one flight of thousands', 'An infinite number divided by thousands is infinite.']] },
    { q: 'The mean of all chances is 22%, but 18% were late, on the same data that the model learned from. What does this tell you?', opts: [['The search was not finished, or the column of ones is missing', 'At the best point, both are equal. This is a good test for your program.'], ['Nothing, this is normal', 'On new data it is normal. On its own data it is impossible at the best point.'], ['There is a leak', 'A leak makes a model too good, and not wrong on average.']] },
    { q: '40 suppliers, 12 columns, and the program reports a coefficient of 214. What is the most likely reason?', opts: [['The groups are perfectly separated', 'With 12 columns you can separate 40 points almost always. Use ridge, and fewer columns.'], ['This column is very important', 'It may even be nonsense (K2).'], ['The program is broken', 'It does what you asked. The bowl has no bottom.']] },
    { q: 'Which column may you use on the evening before?', opts: [['The share of late flights today', 'It is known in the evening.'], ['The delay at the start of the flight', 'This happens tomorrow.'], ['The number of passengers who missed their next flight', 'This is a consequence.']] },
    { q: 'Saturday has the odds ratio 0.45, compared with Monday. Does the calendar make airplanes fast?', opts: [['No. On Saturdays there are fewer flights, so the sky is less full', 'The day stands for something else that is not in the table.'], ['Yes, exactly', 'If you moved Monday\'s traffic to Saturday, Saturday would be late.'], ['It is chance', 'The error is 0.18, and the coefficient −0.79. This is not chance.']] },
    { q: 'A model for "customer will leave" is almost perfect. The best column is "last login". What do you check first?', opts: [['When it was written, compared with the day when the customer left', 'If the table was made today, those who left have old logins, of course.'], ['If the color of the chart is right', 'First the leak.'], ['Nothing, I install it', 'Next month it will be useless.']] },
    { q: 'All chances of a model are exactly half of the truth. What does the AUC say?', opts: [['Nothing about this mistake', 'The order is right, so the AUC is as good as before.'], ['It is halved', 'Only pairs count.'], ['It becomes 0.5', 'This would mean that the order is random.']] },
    { q: 'You want to call the 20 customers who will most likely not pay. Which quality do you need?', opts: [['A good order (AUC)', 'You take the first 20 of the list, whatever the numbers say.'], ['True chances (calibration)', 'You need them if you compare them with money.'], ['High accuracy', 'The rule "all will pay" has it.']] },
    { q: 'The damage falls from 400 to 120 dollars, and plan B still costs 60. Where is the cut now?', opts: [['At 50%', '60 / 120.'], ['Still at 15%', 'The cut depends on the costs, and on nothing else.'], ['At 30%', 'Divide the cost by the damage.']] },
    { q: 'Someone wants to raise the precision of 25%. What happens if you move the cut from 15% to 50%?', opts: [['Precision rises to 49%, and we pay 11 dollars more per flight', 'We miss 768 of 886 late flights.'], ['Everything becomes better', 'Not the recall, and not the bill.'], ['Nothing changes', 'Fewer alarms, and more of them right.']] },
    { q: 'Ten people for plan B, and today only six flights have a chance above 15%. What do the other four people do?', opts: [['Something else', 'For the other flights, plan B costs more than it saves.'], ['Take the next four flights', 'You would pay 60 to avoid less than 60.'], ['Go home forever', 'Tomorrow a storm may come.']] },
    { q: 'You trained on data with 50% late flights, but in reality 15% are late. What is broken?', opts: [['The chances', 'The order is almost the same, but 40% now means 15%.'], ['The order', 'The AUC did not change.'], ['Nothing', 'Try to use the cut at 15%.']] },
    { q: 'Why did the correction with October make the model worse?', opts: [['October was calm, and December was not', 'One month is one draw. The model learned a mood, and not a rule.'], ['Corrections are always bad', 'With more months it could have helped.'], ['The formula was wrong', 'October itself was perfect after it.']] },
    { q: 'You have 10,000 orders from 12 suppliers and want to know if a new contract helps. How many independent coins do you have, more or less?', opts: [['12', 'If a supplier is bad, all of his orders are bad together.'], ['10,000', 'Orders of one supplier are not independent.'], ['120,000', 'Data do not multiply by looking at them twice.']] },
    { q: 'When should you replace the simple model by a clever one?', opts: [['If it saves clearly more money on new data, and somebody can take care of it', 'Both parts are important.'], ['Always, clever is better', 'Hand calls this an illusion of progress.'], ['Never', 'In K4 you will let them compete.']] }],
  essays: [
    { q: 'Answer the head of the company. Why is 64% better than 85%, and what should he ask the nephew?', min: 60, answer: 'The 85% are easy to reach: if you always say "on time", you are right in 85% of the cases, because only 15% of the flights are late. But then you never reserve a plan B, and you pay 59 dollars per flight, as today. My model sounds the alarm much more often. Three of four alarms are not needed, so it has fewer right answers. But a needless plan B costs 60 dollars and a missed late flight 400. In the test with 6,010 flights from October to December, it costs 42.60 dollars per flight. That is 28% less. I am sure that it is less, but not exactly how much: between 8 and 26 dollars per flight. Please ask your nephew two questions: how many of the late flights does his model find, and what does it cost in dollars, on flights that it has not seen before?', points: ['Explains that 85% is the share of flights on time, so it needs no model', 'Compares the two kinds of mistakes in money', 'Asks for the cost on new data and not for the accuracy'] },
    { q: 'What do you answer to the software team? What can be used again in Atlanta, and what must be new?', min: 60, answer: 'The method can move, the numbers cannot. The model has learned that EWR, JFK and LGA are in New York, that certain airlines fly there, and that a dew point of 20 degrees means trouble in New York. In Atlanta it is warm and wet for half of the year. The model has never seen this. It will give chances for Atlanta, and nobody will see that they are nonsense, because they look exactly like the others. So take the list of columns, the program and the test, and learn again with one or two years of flights from Atlanta. Then compare it with a simple rule that only uses the hour. The costs of 60 and 400 dollars must be checked, too: perhaps there are more flights to Chicago from there, and plan B is cheaper. If there are no data yet, start with the shares by hour, and collect.', points: ['Separates the method from the learned numbers', 'Names a concrete difference, for example climate or airlines', 'Demands a test on local data against a simple rule'] },
    { q: 'Write a short and fair answer to the manager of EV. What does his odds ratio of 2.4 mean, and what does it not mean?', min: 60, answer: 'Dear manager, thank you for your letter. The number 2.4 says: in the first nine months of 2013, flights of your airline had 2.4 times the odds of being more than 30 minutes late or cancelled, compared with DL, at the same hour, with the same weather, distance and airport. It does not say why. You fly small airplanes on short routes for larger airlines. We have heard that short flights are cancelled first when a runway closes. If this is so, the decision is not yours, and it is not in our table. So the number is a warning for our planning, and not a judgment about your work. We do not publish it, and we do not choose airlines by it. If you can tell us which of your flights are cancelled by order of others, we will add a column, and the 2.4 will probably become smaller.', points: ['Says exactly what is compared, and that other columns are held equal', 'Names a possible reason outside the table: prediction is not blame', 'Offers a better column instead of defending the number'] }],
  runs: [
    { files: 1, task: 'Load the flights and cut them by time. <code>right</code> is the share of right answers if you always say "on time" in the test. Then <code>share</code>: the share of late flights for each hour, from the data to learn.', start: IMP + R`
d = pd.read_csv("departures.csv")                      # 24,000 real flights of 2013. late is 1 or 0
learn, test = d[d.date <= 273], d[d.date > 273]
print(len(learn), len(test), " late in the test:", test.late.sum())

right =
share =

print(f"always on time: {right:.1%} right answers, {400 * test.late.mean():.2f} dollars per flight")
print(share.round(3).to_dict())`, check: R`
assert abs(right - 0.85258) < .0005, "The share of flights in the test that were not late"
assert abs(share[21] - .336) < .002 and len(share) == 18, "Group the flights to learn by hour, and take the mean of late"`, hint: '<code>1 - test.late.mean()</code> and <code>learn.groupby("hour").late.mean()</code>', answer: IMP + R`
d = pd.read_csv("departures.csv")                      # 24,000 real flights of 2013. late is 1 or 0
learn, test = d[d.date <= 273], d[d.date > 273]
print(len(learn), len(test), " late in the test:", test.late.sum())

right = 1 - test.late.mean()
share = learn.groupby("hour").late.mean()

print(f"always on time: {right:.1%} right answers, {400 * test.late.mean():.2f} dollars per flight")
print(share.round(3).to_dict())`, done: 'From 5% at five in the morning to 35% at ten in the evening. One column, and already a story.' },
    { files: 1, task: 'Teach the S curve with one column, the hour. Write the slope of the loss: said minus happened, times the column, as a mean over all flights. Newton does the rest.', start: IMP + R`
d = pd.read_csv("departures.csv")
learn = d[d.date <= 273]
X = np.column_stack([np.ones(len(learn)), learn.hour])     # a column of ones, and the hour
y = learn.late.values

w = np.zeros(2)
for step in range(8):
    p = 1 / (1 + np.exp(-X @ w))
    loss = -np.mean(y * np.log(p) + (1 - y) * np.log(1 - p))
    slope =
    bend = (X * (p * (1 - p))[:, None]).T @ X / len(y)
    print(step, w.round(4), " log loss", round(loss, 5), " largest slope", abs(slope).max().round(7))
    w = w - np.linalg.solve(bend, slope)

chance = lambda hour: 1 / (1 + np.exp(-(w[0] + w[1] * hour)))
print({h: round(float(chance(h)), 3) for h in (6, 12, 18, 21)}, " mean chance", p.mean().round(4), " share of late flights", y.mean().round(4))`, check: R`
assert abs(w[0] + 3.1605) < .002 and abs(w[1] - .12472) < .0002, f"w = {w}. The slope is X.T @ (p - y) / len(y)"`, hint: '<code>X.T @ (p - y) / len(y)</code>', answer: IMP + R`
d = pd.read_csv("departures.csv")
learn = d[d.date <= 273]
X = np.column_stack([np.ones(len(learn)), learn.hour])     # a column of ones, and the hour
y = learn.late.values

w = np.zeros(2)
for step in range(8):
    p = 1 / (1 + np.exp(-X @ w))
    loss = -np.mean(y * np.log(p) + (1 - y) * np.log(1 - p))
    slope = X.T @ (p - y) / len(y)
    bend = (X * (p * (1 - p))[:, None]).T @ X / len(y)
    print(step, w.round(4), " log loss", round(loss, 5), " largest slope", abs(slope).max().round(7))
    w = w - np.linalg.solve(bend, slope)

chance = lambda hour: 1 / (1 + np.exp(-(w[0] + w[1] * hour)))
print({h: round(float(chance(h)), 3) for h in (6, 12, 18, 21)}, " mean chance", p.mean().round(4), " share of late flights", y.mean().round(4))`, done: 'Six steps, and the slope is zero. The mean chance is exactly the share of late flights, as the calculation promised. The first loss, 0.693, is ln 2: the price of saying 50% for everything.' },
    { files: 1, task: 'All columns. The helpers of this lesson are in <code>late.py</code>. <code>times</code>: by which factor does each column multiply the odds?', start: IMP + R`from late import load, columns, fit

learn, test = load()
X = columns(learn)
w = fit(X, learn.late)

times =

print(pd.DataFrame({"w": w.round(3), "odds times": np.round(times, 2)}, index=X.columns).to_string())`, check: R`
assert len(times) == 27 and abs(np.asarray(times)[2] - 2.494) < .01, "e to the power of each coefficient"`, hint: '<code>np.exp(w)</code>', answer: IMP + R`from late import load, columns, fit

learn, test = load()
X = columns(learn)
w = fit(X, learn.late)

times = np.exp(w)

print(pd.DataFrame({"w": w.round(3), "odds times": np.round(times, 2)}, index=X.columns).to_string())`, done: 'Open the helpers with <code>print(open("late.py").read())</code>. There is nothing in them that you have not derived.' },
    { files: 1, wait: 120, task: 'The same with scikit-learn, the usual tool. (The first start loads it, this takes a while.) Then add the forbidden column <code>left</code>, and compare. <code>predict_proba</code> gives two columns: on time, late. A very large <code>C</code> switches ridge off.', start: IMP + R`from sklearn.linear_model import LogisticRegression
from sklearn.metrics import roc_auc_score
from late import load, columns

learn, test = load()
model = LogisticRegression(C=1e6, max_iter=2000).fit(columns(learn), learn.late)
p =                                                        # the chance of being late, for the test
print("AUC", round(roc_auc_score(test.late, p), 3))

def cheat(d):                                              # with the delay at the start, which nobody knows in the evening
    return columns(d).assign(left=d.left.fillna(300).clip(-30, 300) / 60)

spy = LogisticRegression(C=1e6, max_iter=2000).fit(cheat(learn), learn.late)
print("with the leak", round(roc_auc_score(test.late, spy.predict_proba(cheat(test))[:, 1]), 3))`, check: R`
assert np.ndim(p) == 1 and abs(roc_auc_score(test.late, p) - .738) < .003, "Take the second column: [:, 1]"`, hint: '<code>model.predict_proba(columns(test))[:, 1]</code>', answer: IMP + R`from sklearn.linear_model import LogisticRegression
from sklearn.metrics import roc_auc_score
from late import load, columns

learn, test = load()
model = LogisticRegression(C=1e6, max_iter=2000).fit(columns(learn), learn.late)
p = model.predict_proba(columns(test))[:, 1]               # the chance of being late, for the test
print("AUC", round(roc_auc_score(test.late, p), 3))

def cheat(d):                                              # with the delay at the start, which nobody knows in the evening
    return columns(d).assign(left=d.left.fillna(300).clip(-30, 300) / 60)

spy = LogisticRegression(C=1e6, max_iter=2000).fit(cheat(learn), learn.late)
print("with the leak", round(roc_auc_score(test.late, spy.predict_proba(cheat(test))[:, 1]), 3))`, done: 'Your own program of ten lines and the famous library agree. And 0.95 is not a success. It is a warning.' },
    { files: 1, task: 'The AUC from its meaning. Draw 200,000 pairs: a late flight and one that was on time. In which share of the pairs does the late one have the higher chance?', start: IMP + R`from late import load, columns, fit, chance

learn, test = load()
p = chance(columns(test), fit(columns(learn), learn.late))
late, fine = p[test.late == 1], p[test.late == 0]

rng = np.random.default_rng(1)
a = rng.choice(late, 200_000)
b = rng.choice(fine, 200_000)
won =
print("share of pairs in the right order:", round(won, 4))

rank = pd.Series(p).rank().values                          # the exact way: ranks instead of pairs
n1, n0 = len(late), len(fine)
exact = (rank[test.late.values == 1].sum() - n1 * (n1 + 1) / 2) / (n1 * n0)
print("exact, all", f"{n1 * n0:,}", "pairs:", round(exact, 4))`, check: R`
assert abs(won - .738) < .006, f"{won}. Compare a with b, and take the mean"`, hint: '<code>(a > b).mean()</code>', answer: IMP + R`from late import load, columns, fit, chance

learn, test = load()
p = chance(columns(test), fit(columns(learn), learn.late))
late, fine = p[test.late == 1], p[test.late == 0]

rng = np.random.default_rng(1)
a = rng.choice(late, 200_000)
b = rng.choice(fine, 200_000)
won = (a > b).mean()
print("share of pairs in the right order:", round(won, 4))

rank = pd.Series(p).rank().values                          # the exact way: ranks instead of pairs
n1, n0 = len(late), len(fine)
exact = (rank[test.late.values == 1].sum() - n1 * (n1 + 1) / 2) / (n1 * n0)
print("exact, all", f"{n1 * n0:,}", "pairs:", round(exact, 4))`, done: 'Two ways, one number. If somebody shows you an AUC, think of two flights and a question: who is later?' },
    { files: 1, task: 'Is 30% really 30%? Sort the test flights into ten groups by their chance. For each group, compare the mean chance with the share of late flights.', start: IMP + R`from late import load, columns, fit, chance

learn, test = load()
p = chance(columns(test), fit(columns(learn), learn.late))
t = pd.DataFrame({"p": p, "late": test.late.values})
t["group"] = pd.qcut(t.p, 10, labels=False)

table =

print(table.round(3))
print("all together: says", t.p.mean().round(3), " truth", t.late.mean().round(3))`, check: R`
assert table.shape[0] == 10 and abs(table["p"].iloc[-1] - .507) < .003 and abs(table["late"].iloc[-1] - .434) < .003, "Group by the column group, and take the mean of p and late"`, hint: '<code>t.groupby("group")[["p", "late"]].mean()</code>', answer: IMP + R`from late import load, columns, fit, chance

learn, test = load()
p = chance(columns(test), fit(columns(learn), learn.late))
t = pd.DataFrame({"p": p, "late": test.late.values})
t["group"] = pd.qcut(t.p, 10, labels=False)

table = t.groupby("group")[["p", "late"]].mean()

print(table.round(3))
print("all together: says", t.p.mean().round(3), " truth", t.late.mean().round(3))`, done: 'From 3% to 51%: the model separates good and bad evenings well. In the upper half it is too worried.' },
    { files: 1, task: 'Decide, and pay. Write <code>act</code>: for which flights do you buy plan B? Then look at the bill for several cuts.', start: IMP + R`from late import load, columns, fit, chance

learn, test = load()
p = chance(columns(test), fit(columns(learn), learn.late))
late = test.late.values
plan_b, damage = 60, 400

def bill(cut):
    act =
    dollars = np.where(act, plan_b, damage * late).mean()
    return dollars, (act == late).mean(), late[act].mean() if act.any() else 0, act[late == 1].mean()

print("best cut by the rule:", plan_b / damage)
for cut in (0, 0.05, 0.10, 0.15, 0.20, 0.30, 0.50, 1):
    d, right, precision, recall = bill(cut)
    print(f"cut {cut:4.0%}: {d:6.2f} dollars per flight, {right:.0%} right, precision {precision:.0%}, recall {recall:.0%}")`, check: R`
assert abs(bill(.15)[0] - 42.58) < .05, f"{bill(.15)[0]:.2f}. Buy plan B if the chance is above the cut"`, hint: '<code>p > cut</code>', answer: IMP + R`from late import load, columns, fit, chance

learn, test = load()
p = chance(columns(test), fit(columns(learn), learn.late))
late = test.late.values
plan_b, damage = 60, 400

def bill(cut):
    act = p > cut
    dollars = np.where(act, plan_b, damage * late).mean()
    return dollars, (act == late).mean(), late[act].mean() if act.any() else 0, act[late == 1].mean()

print("best cut by the rule:", plan_b / damage)
for cut in (0, 0.05, 0.10, 0.15, 0.20, 0.30, 0.50, 1):
    d, right, precision, recall = bill(cut)
    print(f"cut {cut:4.0%}: {d:6.2f} dollars per flight, {right:.0%} right, precision {precision:.0%}, recall {recall:.0%}")`, done: 'The bill is flat between 12% and 25%. So you do not need exact costs. But 50% is far outside.' },
    { files: 1, wait: 120, task: 'Try the popular "repair" for rare cases: <code>class_weight="balanced"</code>. Compare the AUC, the mean chance and the bill with the cut at 15%.', start: IMP + R`from sklearn.linear_model import LogisticRegression
from sklearn.metrics import roc_auc_score
from late import load, columns, bill

learn, test = load()
rows = {}
for name, weight in (("as it is", None), ("balanced", "balanced")):
    m = LogisticRegression(C=1e6, max_iter=2000, class_weight=weight).fit(columns(learn), learn.late)
    p = m.predict_proba(columns(test))[:, 1]
    rows[name] = {"AUC": roc_auc_score(test.late, p), "mean chance":         , "bill": bill(p, test.late)}
print(pd.DataFrame(rows).T.round(3), "\ntruth:", test.late.mean().round(3))`, check: R`
assert abs(rows["balanced"]["mean chance"] - .405) < .005 and abs(rows["balanced"]["bill"] - 55.63) < .5, "The mean of p"`, hint: '<code>p.mean()</code>', answer: IMP + R`from sklearn.linear_model import LogisticRegression
from sklearn.metrics import roc_auc_score
from late import load, columns, bill

learn, test = load()
rows = {}
for name, weight in (("as it is", None), ("balanced", "balanced")):
    m = LogisticRegression(C=1e6, max_iter=2000, class_weight=weight).fit(columns(learn), learn.late)
    p = m.predict_proba(columns(test))[:, 1]
    rows[name] = {"AUC": roc_auc_score(test.late, p), "mean chance": p.mean(), "bill": bill(p, test.late)}
print(pd.DataFrame(rows).T.round(3), "\ntruth:", test.late.mean().round(3))`, done: 'The same order, but chances that nobody can use. 13 dollars per flight for one word in the program.' },
    { files: 1, wait: 60, task: 'How sure is the saving? Draw whole <b>days</b> with putting back. Each day has a sum of dollars saved and a number of flights.', start: IMP + R`from late import load, columns, fit, chance

learn, test = load()
p = chance(columns(test), fit(columns(learn), learn.late))
saved = 400 * test.late.values - np.where(p > 0.15, 60, 400 * test.late.values)       # dollars, for each flight
print(f"{saved.mean():.2f} dollars per flight. As if all flights were independent: +- {1.96 * saved.std() / np.sqrt(len(saved)):.2f}")

days = pd.DataFrame({"date": test.date.values, "saved": saved}).groupby("date").saved.agg(["sum", "size"]).values
rng = np.random.default_rng(0)
results = []
for _ in range(4000):
    pick =                                                 # the numbers of len(days) days, drawn with putting back
    results.append(days[pick, 0].sum() / days[pick, 1].sum())
low, high = np.percentile(results, [2.5, 97.5])
print(f"{len(days)} days: 95% of the results between {low:.2f} and {high:.2f}")`, check: R`
assert 6.5 < low < 9.5 and 24 < high < 28, f"{low:.2f} to {high:.2f}. Draw len(days) whole numbers below len(days)"`, hint: '<code>rng.integers(0, len(days), len(days))</code>', answer: IMP + R`from late import load, columns, fit, chance

learn, test = load()
p = chance(columns(test), fit(columns(learn), learn.late))
saved = 400 * test.late.values - np.where(p > 0.15, 60, 400 * test.late.values)       # dollars, for each flight
print(f"{saved.mean():.2f} dollars per flight. As if all flights were independent: +- {1.96 * saved.std() / np.sqrt(len(saved)):.2f}")

days = pd.DataFrame({"date": test.date.values, "saved": saved}).groupby("date").saved.agg(["sum", "size"]).values
rng = np.random.default_rng(0)
results = []
for _ in range(4000):
    pick = rng.integers(0, len(days), len(days))           # the numbers of len(days) days, drawn with putting back
    results.append(days[pick, 0].sum() / days[pick, 1].sum())
low, high = np.percentile(results, [2.5, 97.5])
print(f"{len(days)} days: 95% of the results between {low:.2f} and {high:.2f}")`, done: 'Always ask: what is the coin? Here it is the day.' }],
  drills: [
    /* Part 1: 0-3 */
    { s: 'The lazy rule', make: r => { const n = r.int(4, 60) * 100, k = Math.round(n * r.int(1, 25) / 100); return { q: `${fmt(n)} deliveries, and ${fmt(k)} of them were late. A rule always says "on time". What is its accuracy, in percent?`, num: 100 * (1 - k / n), tol: .06, hint: 'It is right for all deliveries that were on time.', steps: [`$1 - \\frac{${k}}{${n}} = ${plain(100 * (1 - k / n), 2)}\\%$`] }; } },
    { s: 'What do the mistakes cost?', make: r => { const n = r.int(2, 40) * 100, k = r.int(3, 30), d = r.int(10, 90) * 10; return { q: `${k}% of ${fmt(n)} parcels are late, and each late one costs ${fmt(d)} dollars. How much does a parcel cost on average, if you do nothing?`, num: k / 100 * d, tol: .05, hint: 'The number of parcels does not matter here.', steps: [`$${plain(k / 100, 2)} \\cdot ${d} = ${plain(k / 100 * d, 1)}$`] }; } },
    { s: 'A line for chances', make: r => { const a = -r.int(20, 90) / 1000, b = r.int(12, 45) / 1000, h = r.int(0, 23), p = a + b * h; return { q: `A line says $\\hat p = ${plain(a, 3)} + ${plain(b, 3)} \\cdot \\text{hour}$. What does it say at ${h} o'clock, in percent? (Also if the answer makes no sense.)`, num: 100 * p, tol: .06, hint: 'Put the hour in. The result can be below 0 or above 100.', steps: [`$${plain(a, 3)} + ${plain(b, 3)} \\cdot ${h} = ${plain(p, 3)}$, so ${fmt(100 * p, 1)}%${p < 0 ? '. This is impossible for a chance' : ''}`] }; } },
    { s: 'Join two groups', make: r => { const a = r.int(2, 30) * 10, b = r.int(2, 30) * 10, p = r.int(3, 20), q = r.int(21, 60), t = (a * p + b * q) / (a + b); return { q: `In the morning, ${p}% of ${a} flights are late, in the evening ${q}% of ${b}. How many percent of all flights are late?`, num: t, tol: .06, hint: 'Count the late flights. Do not take the mean of the two percentages.', steps: [`Late: $${plain(a * p / 100, 1)} + ${plain(b * q / 100, 1)} = ${plain((a * p + b * q) / 100, 1)}$`, `$/ ${a + b} = ${plain(t, 2)}\\%$`] }; } },
    /* Part 2: 4-8 */
    { s: 'Chance and odds', make: r => { const w = r.int(0, 1), p = r.int(2, 97) / 100, o = r.int(1, 80) / 10; return w ? { q: `The odds that a supplier is late are ${fmt(o, 1)}. What is the chance, in percent?`, num: 100 * o / (1 + o), tol: .1, hint: 'p = odds / (1 + odds)', steps: [`$\\frac{${plain(o, 1)}}{${plain(1 + o, 1)}} = ${plain(100 * o / (1 + o), 2)}\\%$`] } : { q: `The chance that a customer pays late is ${fmt(p * 100)}%. What are the odds?`, num: p / (1 - p), tol: .006 + .003 * p / (1 - p), hint: 'p / (1 − p)', steps: [`$\\frac{${plain(p, 2)}}{${plain(1 - p, 2)}} = ${plain(p / (1 - p), 3)}$`] }; } },
    { s: 'Out of the S curve', make: r => { const z = r.int(-45, 45) / 10; return { q: `A model gives $z = ${plain(z, 1)}$. Which chance is this, in percent?`, num: 100 * sig(z), tol: .1, hint: '$\\frac{1}{1 + e^{-z}}$', steps: [`$e^{${plain(-z, 1)}} = ${plain(Math.exp(-z), 4)}$`, `$\\frac{1}{${plain(1 + Math.exp(-z), 4)}} = ${plain(100 * sig(z), 2)}\\%$`] }; } },
    { s: 'An odds ratio at work', make: r => { const p = r.int(3, 60), k = r.int(4, 45) / 10, o = p / (100 - p) * k; return { q: `Without rain, a delivery is late with the chance ${p}%. Rain multiplies the odds by ${fmt(k, 1)}. What is the chance with rain, in percent?`, num: 100 * o / (1 + o), tol: .12, hint: 'Chance to odds, multiply, and back.', steps: [`Odds without rain: ${fmt(p / (100 - p), 4)}`, `With rain: ${fmt(o, 4)}`, `Chance: ${fmt(100 * o / (1 + o), 2)}%`] }; } },
    { s: 'How steep is it here?', make: r => { const w = r.int(5, 120) / 100, p = r.int(3, 97); return { q: `A coefficient is ${fmt(w, 2)}, and the chance is now ${p}%. By how many percentage points does it rise per unit, approximately (slope of the curve)?`, num: 100 * w * p / 100 * (1 - p / 100), tol: .06, hint: '$w \\cdot p\\,(1 - p)$', steps: [`$${plain(w, 2)} \\cdot ${plain(p / 100, 2)} \\cdot ${plain(1 - p / 100, 2)} = ${plain(w * p / 100 * (1 - p / 100), 4)}$, so ${fmt(100 * w * p / 100 * (1 - p / 100), 2)} points`] }; } },
    { s: 'From the hour to the chance', make: r => { const b = -r.int(20, 45) / 10, w = r.int(5, 25) / 100, h = r.int(5, 23), z = b + w * h; return { q: `$z = ${plain(b, 1)} + ${plain(w, 2)} \\cdot \\text{hour}$. What is the chance of a late flight at ${h} o'clock, in percent?`, num: 100 * sig(z), tol: .1, hint: 'First z, then the S curve.', steps: [`$z = ${plain(z, 2)}$`, `$\\frac{1}{1 + e^{${plain(-z, 2)}}} = ${plain(100 * sig(z), 2)}\\%$`] }; } },
    /* Part 3: 9-13 */
    { s: 'How likely is this week?', make: r => { const P = [0, 1, 2, 3].map(() => r.int(1, 9) / 10), Y = P.map(() => r.int(0, 1)), L = P.reduce((a, p, i) => a * (Y[i] ? p : 1 - p), 1); return { q: `A model says the chances ${P.map(p => fmt(p, 1)).join(', ')} for four flights. What happened: ${Y.map(y => y ? 'late' : 'on time').join(', ')}. How large is the likelihood?`, num: L, tol: .0006, hint: 'For a late flight take p, for the others 1 − p. Multiply.', steps: [`$${P.map((p, i) => plain(Y[i] ? p : 1 - p, 1)).join(' \\cdot ')} = ${plain(L, 5)}$`] }; } },
    { s: 'One fine', make: r => { const p = r.int(1, 99), y = r.int(0, 1), v = -Math.log(y ? p / 100 : 1 - p / 100); return { q: `You said ${p}%, and the flight was ${y ? 'late' : 'on time'}. How large is the log loss for this flight?`, num: v, tol: .006, hint: y ? '−ln(p)' : '−ln(1 − p)', steps: [`$-\\ln ${plain(y ? p / 100 : 1 - p / 100, 2)} = ${plain(v, 3)}$`] }; } },
    { s: 'Two forecasters', make: r => { const y = [0, 1, 2].map(() => r.int(0, 1)), A = y.map(() => r.int(5, 95)), l = A.map((p, i) => -Math.log(y[i] ? p / 100 : 1 - p / 100)); return { q: `Three flights: ${y.map(v => v ? 'late' : 'on time').join(', ')}. A forecaster said ${A.join('%, ')}%. What is his mean log loss?`, num: sum(l) / 3, tol: .006, hint: 'Three fines, and their mean.', steps: [`Fines: ${l.map(v => fmt(v, 3)).join(', ')}`, `Mean: ${fmt(sum(l) / 3, 3)}`] }; } },
    { s: 'Said minus happened', make: r => { const P = [0, 1, 2, 3].map(() => r.int(1, 9) / 10), Y = P.map(() => r.int(0, 1)), X = P.map(() => r.int(-3, 6)), g = sum(P.map((p, i) => (p - Y[i]) * X[i])) / 4; return { q: `Four flights. Chances: ${P.map(p => fmt(p, 1)).join(', ')}. Happened (1 = late): ${Y.join(', ')}. A column has the values ${X.map(x => fmt(x)).join(', ')}. How large is the slope of the mean log loss for the coefficient of this column?`, num: g, tol: .006, hint: 'The mean of (p − y) · x.', steps: [P.map((p, i) => `$${plain(p - Y[i], 1)} \\cdot ${X[i] < 0 ? `(${X[i]})` : X[i]} = ${plain((p - Y[i]) * X[i], 1)}$`).join(', '), `Sum / 4 = ${fmt(g, 3)}`] }; } },
    { s: 'The price of a lie', make: r => { const q = r.int(1, 9) / 10; let p = r.int(1, 9) / 10; if (p === q) p = q > .5 ? q - .2 : q + .2; const L = (a, b) => -a * Math.log(b) - (1 - a) * Math.log(1 - b), v = L(q, p) - L(q, q); return { q: `Something happens with the chance ${fmt(q * 100)}%. You always say ${fmt(p * 100)}%. How much more log loss do you pay on average than somebody who says the truth?`, num: v, tol: .006, hint: 'Average loss: −q·ln(p) − (1 − q)·ln(1 − p). Once with your p, once with p = q.', steps: [`Yours: ${fmt(L(q, p), 4)}`, `Truth: ${fmt(L(q, q), 4)}`, `Difference: ${fmt(v, 4)}`] }; } },
    /* Part 4: 14-17 */
    { s: 'Add up a table', make: r => { const b = -r.int(20, 32) / 10, w = [r.int(8, 20) / 100, r.int(5, 12) / 10, r.int(15, 40) / 100], h = r.int(6, 22), rain = r.int(0, 1), wind = r.int(0, 5), z = b + w[0] * (h - 12) + w[1] * rain + w[2] * wind; return { q: `A model: start ${fmt(b, 1)}, each hour after 12: ${fmt(w[0], 2)}, rain: ${fmt(w[1], 1)}, each 10 km/h of wind: ${fmt(w[2], 2)}. A flight at ${h} o'clock, ${rain ? 'rain' : 'no rain'}, ${wind * 10} km/h of wind. What is its chance of being late, in percent?`, num: 100 * sig(z), tol: .12, hint: 'Before 12, the hours count negative. Add everything, then the S curve.', steps: [`$z = ${plain(b, 1)} + ${plain(w[0], 2)} \\cdot ${h - 12 < 0 ? `(${h - 12})` : h - 12} + ${rain ? plain(w[1], 1) : 0} + ${plain(w[2], 2)} \\cdot ${wind} = ${plain(z, 2)}$`, `Chance: ${fmt(100 * sig(z), 2)}%`] }; } },
    { s: 'Several factors', make: r => { const p = r.int(3, 25), k = [r.int(11, 28) / 10, r.int(11, 20) / 10, r.int(4, 9) / 10], o = p / (100 - p) * k[0] * k[1] * k[2]; return { q: `A delivery has the chance ${p}% of being late. Now three things change, with the odds ratios ${k.map(v => fmt(v, 1)).join(', ')}. What is the new chance, in percent?`, num: 100 * o / (1 + o), tol: .12, hint: 'Odds ratios are multiplied with each other.', steps: [`Odds: $${plain(p / (100 - p), 4)} \\cdot ${k.map(v => plain(v, 1)).join(' \\cdot ')} = ${plain(o, 4)}$`, `Chance: ${fmt(100 * o / (1 + o), 2)}%`] }; } },
    { s: 'Balance at the best point', make: r => { const n = r.int(4, 6), Y = Array.from({ length: n }, () => r.int(0, 1)), k = sum(Y); const P = Array.from({ length: n - 1 }, () => r.int(1, 9)); let last = k * 10 - sum(P); let i = 0; while (last < 1 || last > 9) { const j = i++ % (n - 1); if (last < 1 && P[j] > 1) { P[j]--; last++; } else if (last > 9 && P[j] < 9) { P[j]++; last--; } if (i > 200) break; } if (last < 1 || last > 9) { return { q: 'A model with a column of ones has learned from 10 flights, and 3 were late. What is the mean of its 10 chances?', num: .3, tol: .001, hint: 'At the best point: said = happened, on average.', steps: ['$3 / 10 = 0.3$'] }; } return { q: `A logistic regression with a column of ones has learned from ${n} flights, ${k} of them were late. It gives the first ${n - 1} the chances ${P.map(v => fmt(v / 10, 1)).join(', ')}. Which chance does the last one have?`, num: last / 10, tol: .001, hint: 'At the best point, the sum of all chances is the number of late flights.', steps: [`$${k} - ${plain(sum(P) / 10, 1)} = ${plain(last / 10, 1)}$`] }; } },
    { s: 'How long until the odds double?', make: r => { const w = r.int(4, 90) / 100, k = r.pick([2, 3, 5, 10]); return { q: `The coefficient of "years of the machine" is ${fmt(w, 2)}. After how many years have the odds of a breakdown been multiplied by ${k}?`, num: Math.log(k) / w, tol: .01 + .003 * Math.log(k) / w, hint: `$e^{w t} = ${k}$`, steps: [`$t = \\ln ${k} / ${plain(w, 2)} = ${plain(Math.log(k) / w, 3)}$`] }; } },
    /* Part 5: 18-22 */
    { s: 'AUC by hand', make: r => { const all = []; while (all.length < 7) { const v = r.int(3, 97); if (!all.includes(v)) all.push(v); } const L = all.slice(0, 3), F = all.slice(3), w = sum(L.map(a => F.filter(b => a > b).length)); return { q: `Three late flights had the chances ${L.join('%, ')}%, and four flights on time had ${F.join('%, ')}%. How large is the AUC? (A number between 0 and 1)`, num: w / 12, tol: .006, hint: 'There are 3 · 4 = 12 pairs. In how many does the late flight have the higher chance?', steps: [L.map(a => `${a}%: ${F.filter(b => a > b).length} of 4`).join(', '), `${w} / 12 = ${fmt(w / 12, 3)}`] }; } },
    { s: 'Is the model honest?', make: r => { const n = r.int(5, 60) * 10, p = r.int(5, 70), k = Math.max(0, Math.round(n * p / 100) + r.int(-9, 9)); return { q: `A model gives ${n} parcels a chance of about ${p}% to be late. ${k} of them were late. How many more late parcels did the model expect than really came? (Negative: it expected too few.)`, num: n * p / 100 - k, tol: .06, hint: 'Expected: number times chance.', steps: [`$${n} \\cdot ${plain(p / 100, 2)} - ${k} = ${plain(n * p / 100 - k, 1)}$`] }; } },
    { s: 'A point on the ROC curve', make: r => { const a = r.int(20, 90) * 2, b = r.int(100, 500) * 2, t = r.int(5, a - 5), f = r.int(5, b - 5), w = r.int(0, 1); return { q: `${a} machines broke, ${b} did not. A model gave an alarm for ${t} of those that broke, and for ${f} of the others. How large is ${w ? 'the share of false alarms among the machines that did not break' : 'the recall'}, in percent?`, num: 100 * (w ? f / b : t / a), tol: .06, hint: w ? 'False alarms / all that did not break.' : 'Alarms among the broken ones / all broken ones.', steps: [`$${w ? f : t} / ${w ? b : a} = ${plain(100 * (w ? f / b : t / a), 2)}\\%$`] }; } },
    { s: 'What does a halved chance do?', make: r => { const L = [0, 1].map(() => r.int(20, 90)), F = [0, 1, 2].map(() => r.int(5, 85)), k = r.pick([2, 4, 5, 10]), cut = r.int(5, 30); const n = [...L, ...F].filter(v => v / k > cut).length; return { q: `Five flights have the chances ${[...L, ...F].join('%, ')}%. By mistake, a program divides all of them by ${k}. The AUC stays the same. But for how many flights is the number still above the cut of ${cut}%?`, num: n, tol: .01, hint: 'Divide each one, and compare.', steps: [[...L, ...F].map(v => fmt(v / k, 1) + '%').join(', '), `Above ${cut}%: ${n}`] }; } },
    { s: 'Move all log-odds', make: r => { const p = r.int(5, 80), d = r.pick([-1, -.8, -.6, -.5, -.4, .3, .4, .5, .7, 1]), z = lodds(p / 100) + d; return { q: `To correct a model, you add ${fmt(d, 1)} to all log-odds. A flight had the chance ${p}%. What is its new chance, in percent?`, num: 100 * sig(z), tol: .12, hint: 'ln(p / (1 − p)), add, and back. Or multiply the odds by $e^{d}$.', steps: [`Log-odds: ${fmt(lodds(p / 100), 3)}, new: ${fmt(z, 3)}`, `Chance: ${fmt(100 * sig(z), 2)}%`] }; } },
    /* Part 6: 23-27 */
    { s: 'Where is the cut?', make: r => { const D = r.int(10, 90) * 10, A = r.int(2, Math.floor(D / 12)) * 10; return { q: `To check a machine costs ${A} dollars. If it breaks without a check, it costs ${D} dollars. From which chance of a breakdown should you check, in percent?`, num: 100 * A / D, tol: .1, hint: 'Cost of acting / damage that it prevents.', steps: [`$${A} / ${D} = ${plain(100 * A / D, 2)}\\%$`] }; } },
    { s: 'The bill of four numbers', make: r => { const t = r.int(20, 200), f = r.int(50, 900), m = r.int(5, 150), q = r.int(500, 4000), A = r.int(2, 12) * 10, D = r.int(20, 90) * 10; return { q: `Caught: ${t}, false alarms: ${f}, missed: ${m}, rightly quiet: ${fmt(q)}. Each alarm costs ${A} dollars, each missed case ${D}. What is the whole bill, in dollars?`, num: A * (t + f) + D * m, tol: 1, hint: 'You pay for every alarm, right or wrong.', steps: [`$${A} \\cdot (${t} + ${f}) + ${D} \\cdot ${m} = ${A * (t + f) + D * m}$`] }; } },
    { s: 'Precision', make: r => { const t = r.int(10, 300), f = r.int(20, 900), m = r.int(5, 200), w = r.int(0, 1); return { q: `Caught: ${t}, false alarms: ${f}, missed: ${m}. How large is the ${w ? 'recall' : 'precision'}, in percent?`, num: 100 * (w ? t / (t + m) : t / (t + f)), tol: .06, hint: w ? 'Of all that really happened: how many caught?' : 'Of all alarms: how many right?', steps: [`$\\frac{${t}}{${t} + ${w ? m : f}} = ${plain(100 * (w ? t / (t + m) : t / (t + f)), 2)}\\%$`] }; } },
    { s: 'Lift', make: r => { const n = r.int(20, 90) * 10, k = r.int(5, 25), s = r.int(2, 8) * 5, late = Math.round(n * k / 100), top = Math.round(n * s / 100), c = Math.min(top, late, Math.round(top * k / 100 * r.int(13, 32) / 10)); return { q: `${n} customers, ${late} of them pay late. You call the ${top} customers at the top of your list, and ${c} of them would have paid late. How large is the lift?`, num: c / top / (late / n), tol: .02, hint: 'Share among the called ones / share among all.', steps: [`Called: ${fmt(100 * c / top, 2)}%, all: ${fmt(100 * late / n, 2)}%`, `Lift: ${fmt(c / top / (late / n), 3)}`] }; } },
    { s: 'Undo the balancing', make: r => { const s = r.int(2, 30), q = r.int(10, 90), o = q / (100 - q) * s / (100 - s); return { q: `In reality ${s}% of the orders are late. A model was trained on data with 50% late orders, and it says ${q}%. What is the honest chance, in percent?`, num: 100 * o / (1 + o), tol: .12, hint: 'Balancing multiplied the odds by (1 − π) / π. Divide them by it.', steps: [`Odds of the model: ${fmt(q / (100 - q), 4)}`, `$\\cdot \\frac{${s}}{${100 - s}} = ${plain(o, 4)}$`, `Chance: ${fmt(100 * o / (1 + o), 2)}%`] }; } },
    /* Part 7: 28-31 */
    { s: 'A range from days', make: r => { const n = r.pick([25, 36, 49, 64, 81, 100, 144]), m = r.int(40, 300) / 10, s = r.int(50, 600) / 10; return { q: `On ${n} days, a model saved ${fmt(m, 1)} dollars per parcel on average. The daily values have a standard deviation of ${fmt(s, 1)}. What is the lower end of the 95% range, mean − 1.96 · standard error?`, num: m - 1.96 * s / root(n), tol: .06, hint: 'The days are the coins, not the parcels.', steps: [`Standard error: $${plain(s, 1)} / \\sqrt{${n}} = ${plain(s / root(n), 3)}$`, `$${plain(m, 1)} - 1.96 \\cdot ${plain(s / root(n), 3)} = ${plain(m - 1.96 * s / root(n), 2)}$`] }; } },
    { s: 'A year of savings', make: r => { const f = r.int(10, 200), d = r.int(250, 365), s = r.int(20, 250) / 10, c = r.int(5, 80); return { q: `A model saves ${fmt(s, 1)} dollars per flight, for ${f} flights a day on ${d} days. To run it costs ${c} thousand dollars a year. How many thousand dollars are left?`, num: f * d * s / 1000 - c, tol: .06 + .001 * f * d * s / 1000, hint: 'Flights · days · dollars, minus the cost.', steps: [`$${f} \\cdot ${d} \\cdot ${plain(s, 1)} = ${plain(f * d * s)}$`, `${fmt(f * d * s / 1000, 1)} − ${c} = ${fmt(f * d * s / 1000 - c, 1)}`] }; } },
    { s: 'An alarm for drift', make: r => { const n = r.int(4, 40) * 50, p = r.int(8, 35), k = Math.round(n * (p + r.int(-8, 9)) / 100), se = root(n * p / 100 * (1 - p / 100)); return { q: `This month a model gave ${fmt(n)} deliveries a mean chance of ${p}%. ${k} were late. How many standard deviations is this away from what the model expected (as if all were independent)? Negative: fewer.`, num: (k - n * p / 100) / se, tol: .03, hint: 'Binomial (T6): expected n·p, standard deviation √(n·p·(1 − p)).', steps: [`Expected ${fmt(n * p / 100, 1)}, standard deviation ${fmt(se, 2)}`, `$(${k} - ${plain(n * p / 100, 1)}) / ${plain(se, 2)} = ${plain((k - n * p / 100) / se, 2)}$`] }; } },
    { s: 'How many coins do you really have?', make: r => { const n = r.int(10, 90) * 100, k = r.int(15, 60) / 10; return { q: `With ${fmt(n)} parcels, the formula for independent data gives a certain range. If you draw whole days, the range is ${fmt(k, 1)} times as wide. How many independent parcels would give the wide range?`, num: n / (k * k), tol: .6 + .002 * n / k / k, hint: 'The width falls with the root of the number. So divide by the square.', steps: [`$${n} / ${plain(k, 1)}^2 = ${plain(n / k / k, 1)}$`] }; } }],
  quiz: [
    { q: 'Why is accuracy a bad judge for late flights?', opts: [['The rule "always on time" has 85% and is useless', 'If one group is rare, doing nothing is right most of the time.'], ['It is difficult to calculate', 'It is the easiest of all.'], ['It is always below 50%', 'It is often very high. This is the trap.']] },
    { q: 'The chance is 20%. What are the odds?', num: .25, tol: .001, hint: '0.2 / 0.8', why: 'One late flight for four that are not.' },
    { q: 'What is a straight line in logistic regression?', opts: [['The log-odds', 'They have no walls.'], ['The chance', 'It follows an S curve.'], ['The odds', 'They grow like e to the power of z.']] },
    { q: 'A coefficient is 0.7. By which number are the odds multiplied for one unit more?', num: 2.014, tol: .01, hint: 'e to the power of 0.7', why: 'About twice.' },
    { q: 'What does maximum likelihood look for?', opts: [['The curve that makes the data that we saw most likely', 'The data are fixed, the curve moves.'], ['The curve that is most likely true', 'This would need a chance for each curve before we look.'], ['The curve with the best accuracy', 'It never counts right and wrong.']] },
    { q: 'You said 5%, and it happened. How large is the log loss?', num: 2.996, tol: .01, hint: '−ln(0.05)', why: 'Three. For 50% you would have paid 0.69.' },
    { q: 'What is the slope of the log loss for a coefficient?', opts: [['The mean of (said − happened) · column', 'The same as in linear regression.'], ['The mean of the chances', 'The column is missing.'], ['It has no formula', 'It has a very short one.']] },
    { q: 'You find a model with an AUC of 0.97 for a problem that experts call hard. What do you do first?', opts: [['Look for a column that was written after the event', 'A leak is the most likely reason.'], ['Tell everybody', 'Wait until you have checked the time of each column.'], ['Train it for longer', 'It is already too good.']] },
    { q: 'What does an AUC of 0.74 say?', opts: [['In 74% of all pairs, the late one had the higher chance', 'Only the order counts.'], ['74% of the answers are right', 'This would be accuracy.'], ['74% of the late flights are found', 'This would be recall, and it depends on the cut.']] },
    { q: 'Acting costs 30, the damage is 240. Where is the cut, in percent?', num: 12.5, tol: .05, hint: '30 / 240', why: 'Below it, waiting is cheaper on average.' },
    { q: 'Only 3% of the parts are broken. What do you do with the data before you train?', opts: [['Nothing. I choose the cut by the costs', 'Balancing would only destroy the chances.'], ['I copy the broken ones until both groups are equal', 'The order stays the same, and 3% becomes a much larger number.'], ['I throw away most of the good ones', 'You lose data and honest chances.']] },
    { q: 'When do you need true chances, and not only a good order?', opts: [['When you compare them with costs', 'The cut A/D is a chance.'], ['When you call the first ten on a list', 'The order is enough.'], ['Always', 'It is nice, but not always needed.']] },
    { q: 'Why is the honest range for the saving three times as wide as the simple one?', opts: [['Flights of one day are late together', 'So there are 91 days, and not 6,010 flights.'], ['The model is bad', 'The width does not come from the model.'], ['4,000 repetitions are too few', 'More repetitions make the result smoother, and not narrower.']] }],
  handoff: ['k4', 'Your model adds up columns. Each hour counts the same, in sun and in fog. But perhaps the evening is only dangerous when it rains. A straight sum cannot see this unless you tell it. In the next lesson you build a model that asks questions, like a doctor: "Is it after four? Was yesterday bad?" One such tree is a poor judge. Five hundred of them are the strongest tool that exists for tables. Or not? You will let them compete with your ten lines from this lesson, on the same flights.'],
  figs: {
    hours(b) { figure(b, 'How many are late?', 'Real flights from January to September, by the planned hour.'); let m = 'n'; const N = sum(HOURS.map(h => h[2])), mx = sum(HOURS.map(h => h[0] * h[2])) / N, my = sum(HOURS.map(h => h[1] * h[2])) / N, sl = sum(HOURS.map(h => h[2] * (h[0] - mx) * (h[1] - my))) / sum(HOURS.map(h => h[2] * (h[0] - mx) ** 2)), ln = h => my + sl * (h - mx), cv = h => sig(ONE[0] + ONE[1] * h), say = el('<p class="say" role="status"></p>'), draw = plot(b, 300, w => { const F = frame(w, 300, [0, 24, [0, 6, 12, 18, 24], 'planned hour'], [-.1, .45, [0, .1, .2, .3, .4], 'late flights', v => pc(v)], 44), bw = (F.X(1) - F.X(0)) * .74, f = m === 'l' ? ln : cv; return F.grid + HOURS.map(([h, p]) => `<rect x="${F.X(h) - bw / 2}" y="${F.Y(p)}" width="${bw}" height="${F.Y(0) - F.Y(p)}" rx="2" fill="var(--teal)" opacity=".75"/>`).join('') + `<path d="M${F.X(0)} ${F.Y(0)}H${F.X(24)}" stroke="var(--ink)"/>` + (m === 'n' ? '' : `<path d="M${Array.from({ length: 97 }, (_, i) => F.X(i / 4).toFixed(1) + ' ' + F.Y(f(i / 4)).toFixed(1)).join('L')}" fill="none" stroke="var(--hot)" stroke-width="3"/>`); }, 'Share of late flights by hour, from 5% in the morning to 35% at night', true), go = () => { draw(); say.innerHTML = m === 'n' ? 'Each bar is the share of flights that were more than 30 minutes late, or cancelled.' : m === 'l' ? `The best straight line says <b>${pc(ln(0), 1)}</b> at midnight. No chance is below zero.` : `The S curve says ${pc(cv(0), 1)} at midnight, ${pc(cv(12))} at noon and ${pc(cv(23))} at 23:00. It can never leave the range from 0 to 100%.`; }; b.append(say); controls(b, seg('Draw', [['n', 'Only the data'], ['l', 'Straight line'], ['s', 'S curve']], m, v => { m = v; go(); })); go(); },
    squash(b) { figure(b, 'Bend a line', 'Move b and w, and watch the chance for each hour. Can you hit the points?'); let B = -1, W1 = .05; const say = el('<p class="say" role="status"></p>'), f = h => sig(B + W1 * h), draw = plot(b, 300, w => { const F = frame(w, 300, [0, 24, [0, 6, 12, 18, 24], 'planned hour'], [0, 1, [0, .25, .5, .75, 1], 'chance of being late', v => pc(v)], 48); return F.grid + `<path d="M${Array.from({ length: 121 }, (_, i) => F.X(i / 5).toFixed(1) + ' ' + F.Y(f(i / 5)).toFixed(1)).join('L')}" fill="none" stroke="var(--hot)" stroke-width="3"/>` + HOURS.map(([h, p]) => `<circle cx="${F.X(h)}" cy="${F.Y(p)}" r="4" fill="var(--teal)"/>`).join(''); }, 'An S curve that moves with two sliders, and the real shares for each hour', true), go = () => { draw(); const e = sum(HOURS.map(([h, p, n]) => n * (p - f(h)) ** 2)) / sum(HOURS.map(h => h[2])), d = root(e); say.innerHTML = `At noon z = ${fmt(B + 12 * W1, 2)}, so the odds are ${fmt(Math.exp(B + 12 * W1), 2)} and the chance is <b>${pc(f(12), 1)}</b>. Each hour multiplies the odds by <b>${fmt(Math.exp(W1), 2)}</b>. The curve misses the points by ${fmt(d * 100, 1)} percentage points. ${d < .03 ? '<b>Very good.</b>' : ''}`; }; b.append(legend([['Your curve', 'var(--hot)'], ['Real share of late flights', 'var(--teal)']]), say); controls(b, range('b, the start', { min: -6, max: 3, step: .1, value: B, show: v => fmt(v, 1) }, v => { B = v; go(); }), range('w, for each hour', { min: -.3, max: .8, step: .01, value: W1, show: v => fmt(v, 2) }, v => { W1 = v; go(); })); go(); },
    coins(b) { figure(b, 'The least surprising curve', 'Eight flights: up means late. The long red bars are surprises.'); let mid = 13, st = 0; const say = el('<p class="say" role="status"></p>'), f = h => sig(st * (h - mid)), ch = (h, y) => y ? f(h) : 1 - f(h), draw = plot(b, 310, w => { const F = frame(w, 310, [4, 22, [6, 8, 10, 12, 14, 16, 18, 20], 'planned hour'], [0, 1, [0, .5, 1], 'chance of being late', v => pc(v)], 48); return F.grid + EIGHT.map(([h, y]) => `<path d="M${F.X(h)} ${F.Y(y)}V${F.Y(f(h))}" stroke="var(--hot)" stroke-width="7" opacity=".45"/>`).join('') + `<path d="M${Array.from({ length: 91 }, (_, i) => F.X(4 + i / 5).toFixed(1) + ' ' + F.Y(f(4 + i / 5)).toFixed(1)).join('L')}" fill="none" stroke="var(--teal)" stroke-width="3"/>` + EIGHT.map(([h, y]) => `<circle cx="${F.X(h)}" cy="${F.Y(y)}" r="7" fill="var(--${y ? 'hot' : 'navy'})"/>`).join(''); }, 'Eight flights at the top or bottom, and an S curve between them', true), go = () => { draw(); const L = EIGHT.reduce((a, [h, y]) => a * ch(h, y), 1), l = -Math.log(L); say.innerHTML = `Likelihood: <b>${fmt(L, 5)}</b>, about one in ${fmt(1 / L)}. Sum of the eight fines: <b>${fmt(l, 2)}</b>. ${l < 4.18 ? '<b>You found it.</b> No S curve is better.' : l < 5.29 ? 'Better than the same chance for all flights (5.29).' : 'The same chance of 3/8 for all flights would cost only 5.29.'}`; }; b.append(legend([['Late', 'var(--hot)'], ['On time', 'var(--navy)'], ['The chance that you say', 'var(--teal)']]), say); controls(b, range('How steep', { min: -.5, max: 2, step: .01, value: st, show: v => fmt(v, 2) }, v => { st = v; go(); }), range('50% at hour', { min: 6, max: 22, step: .1, value: mid, show: v => fmt(v, 1) }, v => { mid = v; go(); })); go(); },
    ask(b) { figure(b, 'Ask the model', 'Your flight tomorrow. The numbers are the 27 coefficients of the table.'); const S = { hour: 18, wind: 20, before: 10, dew: 10, temp: 15, rain: 0, sight: 10, miles: 740, weekday: 1, airport: 'LGA', carrier: 'DL' }, host = el('<div aria-hidden="true"></div>'), say = el('<p class="say" role="status"></p>'), go = () => { const p = sig(score(S)); host.innerHTML = `<div style="position:relative;height:26px;border-radius:13px;background:var(--line);margin:26px 0 42px"><i style="position:absolute;left:0;top:0;bottom:0;width:${p * 100}%;border-radius:13px;background:var(--${p > .15 ? 'hot' : 'teal'})"></i><i style="position:absolute;left:15%;top:-8px;bottom:-8px;width:2px;background:var(--ink)"></i><span style="position:absolute;left:15%;top:32px;transform:translateX(-50%);font-size:13px;white-space:nowrap">plan B from 15%</span></div>`; say.innerHTML = `Chance of being late: <b>${pc(p, 1)}</b>. Waiting costs ${fmt(400 * p)} dollars on average, plan B costs 60. So: <b>${p > .15 ? 'plan B' : 'wait'}</b>.`; }; b.append(host, say); controls(b, range('Planned hour', { min: 5, max: 23, value: 18 }, v => { S.hour = v; go(); }), range('Late yesterday', { min: 0, max: 60, step: 5, value: 10, show: v => v + '%' }, v => { S.before = v; go(); }), range('Dew point', { min: -20, max: 24, value: 10, show: v => fmt(v) + ' °C' }, v => { S.dew = v; S.temp = v + 5; go(); }), range('Wind', { min: 0, max: 60, step: 5, value: 20, show: v => v + ' km/h' }, v => { S.wind = v; go(); })); controls(b, seg('Rain', [[0, 'Dry'], [2, 'Rain']], 0, v => { S.rain = +v; go(); }), seg('From', [['LGA', 'LGA'], ['EWR', 'EWR'], ['JFK', 'JFK']], 'LGA', v => { S.airport = v; go(); }), seg('Airline', [['DL', 'DL'], ['UA', 'UA'], ['EV', 'EV']], 'DL', v => { S.carrier = v; go(); }), seg('Day', [[1, 'Mon'], [6, 'Sat']], 1, v => { S.weekday = +v; go(); })); go(); },
    roc(b) { figure(b, 'Move the cut', 'The 6,010 flights of the test. Each point of the curve is one cut.'); let t = .15; const s = [...TEST()].sort((x, y) => y[0] - x[0]), P = sum(s.map(x => x[1])), N = s.length - P, C = [[0, 0]], A = auc(); let u = 0, v = 0; s.forEach(([, y], i) => { y ? u++ : v++; if (i % 40 === 39 || i === s.length - 1) C.push([v / N, u / P]); }); const say = el('<p class="say" role="status"></p>'), draw = plot(b, 340, w => { const F = frame(w, 340, [0, 1, [0, .25, .5, .75, 1], 'false alarms among the flights on time', x => pc(x)], [0, 1, [0, .25, .5, .75, 1], 'late flights that we catch', x => pc(x)], 48), [a, f] = four(t); return F.grid + `<path d="M${C.map(c => F.X(c[0]).toFixed(1) + ' ' + F.Y(c[1]).toFixed(1)).join('L')}L${F.X(1)} ${F.Y(0)}Z" fill="var(--teal)" opacity=".26"/><path d="M${F.X(0)} ${F.Y(0)}L${F.X(1)} ${F.Y(1)}" stroke="var(--ink)" stroke-dasharray="4 5"/><path d="M${C.map(c => F.X(c[0]).toFixed(1) + ' ' + F.Y(c[1]).toFixed(1)).join('L')}" fill="none" stroke="var(--teal)" stroke-width="3"/><circle cx="${F.X(f / N)}" cy="${F.Y(a / P)}" r="8" fill="var(--hot)"/>`; }, 'The ROC curve of the model, above the diagonal line of pure luck', true), go = () => { draw(); const [a, f] = four(t); say.innerHTML = `Alarm from ${pc(t)}: we catch <b>${pc(a / P)}</b> of the late flights, and ${pc(f / N)} of the others get a false alarm. The colored area is always the same: <b>${fmt(A, 3)}</b>.`; }; b.append(legend([['The model', 'var(--teal)'], ['Only luck: area 0.5', 'var(--ink)'], ['Your cut', 'var(--hot)']]), say); controls(b, range('Cut', { min: .01, max: .8, step: .01, value: t, show: x => pc(x) }, x => { t = x; go(); })); go(); },
    calib(b) { figure(b, 'What it says, and what happens', 'Ten groups with 601 flights each, sorted by their chance.'); let k = 9, d = 0; const sh = v => sig(lodds(v) + d), G = () => { const s = [...TEST()].sort((x, y) => x[0] - y[0]), n = s.length / 10; return Array.from({ length: 10 }, (_, i) => { const g = s.slice(i * n, (i + 1) * n); return [sum(g.map(x => sh(x[0]))) / n, sum(g.map(x => x[1])) / n]; }); }; let Q = G(); const say = el('<p class="say" role="status"></p>'), draw = plot(b, 340, w => { const F = frame(w, 340, [0, .6, [0, .2, .4, .6], 'chance that the model says', x => pc(x)], [0, .6, [0, .2, .4, .6], 'share that was late', x => pc(x)], 48); return F.grid + `<path d="M${F.X(0)} ${F.Y(0)}L${F.X(.6)} ${F.Y(.6)}" stroke="var(--ink)" stroke-dasharray="4 5"/><path d="M${Q.map(q => F.X(q[0]).toFixed(1) + ' ' + F.Y(q[1]).toFixed(1)).join('L')}" fill="none" stroke="var(--teal)" stroke-width="2"/>` + Q.map((q, i) => `<circle cx="${F.X(q[0])}" cy="${F.Y(q[1])}" r="${i === k ? 9 : 5}" fill="var(--${i === k ? 'hot' : 'teal'})"/>`).join(''); }, 'Ten groups of flights near the diagonal line of perfect honesty', true), go = () => { Q = G(); draw(); const q = Q[k]; say.innerHTML = `Group ${k + 1}: the model says <b>${pc(q[0], 1)}</b>, and <b>${pc(q[1], 1)}</b> were late. All flights: it says ${pc(sum(Q.map(x => x[0])) / 10, 1)}, the truth is ${pc(sum(Q.map(x => x[1])) / 10, 1)}. The AUC is always ${fmt(auc(), 3)}.`; }; b.append(legend([['The model', 'var(--teal)'], ['Perfectly honest', 'var(--ink)']]), say); controls(b, range('Group', { min: 1, max: 10, value: 10 }, v => { k = v - 1; go(); }), range('Add to all log-odds', { min: -1, max: 1, step: .05, value: 0, show: v => fmt(v, 2) }, v => { d = v; go(); })); go(); },
    money(b) { figure(b, 'Where is it cheapest?', 'Dollars per flight in the test, for each cut.'); let D = 400, t = .5; const say = el('<p class="say" role="status"></p>'), T = Array.from({ length: 81 }, (_, i) => i / 100), draw = plot(b, 320, w => { const v = T.map(x => bill(x, 60, D)), top = Math.max(...v, 60) * 1.12, st = top > 150 ? 50 : top > 60 ? 20 : 10, F = frame(w, 320, [0, .8, [0, .2, .4, .6, .8], 'plan B from this chance', x => pc(x)], [0, top, Array.from({ length: Math.floor(top / st) + 1 }, (_, i) => i * st), 'dollars per flight'], 44), c = Math.min(.8, 60 / D); return F.grid + `<path d="M${F.X(c)} ${F.Y(0)}V${F.Y(top)}" stroke="var(--ink)" stroke-dasharray="4 5"/><path d="M${T.map((x, i) => F.X(x).toFixed(1) + ' ' + F.Y(v[i]).toFixed(1)).join('L')}" fill="none" stroke="var(--teal)" stroke-width="3"/><circle cx="${F.X(t)}" cy="${F.Y(bill(t, 60, D))}" r="8" fill="var(--hot)"/>`; }, 'The cost curve for all cuts, lowest near the cost of plan B divided by the damage', true), go = () => { draw(); const [a, f, m, q] = four(t), n = TEST().length; say.innerHTML = `Cut at ${pc(t)}: ${fmt(a)} caught, ${fmt(f)} false alarms, ${fmt(m)} missed. <b>${pc((a + q) / n)}</b> right answers, <b>${fmt(bill(t, 60, D), 2)}</b> dollars per flight. The rule says 60/${fmt(D)} = ${pc(60 / D)}, and this costs ${fmt(bill(60 / D, 60, D), 2)}.`; }; b.append(legend([['The bill', 'var(--teal)'], ['The rule: cost / damage', 'var(--ink)'], ['Your cut', 'var(--hot)']]), say); controls(b, range('Your cut', { min: 0, max: .8, step: .01, value: t, show: x => pc(x) }, x => { t = x; go(); }), range('A late part costs', { min: 100, max: 1200, step: 50, value: D, show: x => fmt(x) + ' dollars' }, x => { D = x; go(); })); go(); } } }; }
