/* T3: descriptive statistics. Data: real flights from New York to Chicago (store-t3.js) and the store. Python and pandas are known from D1 and D2. */
{ const R = String.raw,
  { rows: FL, late: LT } = Chicago,
  { mean, sd, q, sum, sorted, pvar, psd } = Stat,
  plain = (x, d = 0) => fmt(x, d).replace(/,/g, '').replace('−', '-'),
  pc = (x, d = 0) => fmt(x * 100, d) + '%',
  CALM = [19, 21, 20, 18, 22, 20, 21, 19, 20, 20],
  WILD = [5, 42, 12, 31, 8, 55, 3, 20, 14, 10],
  share = f => LT.filter(f).length / LT.length,
  ASK = Store.products.map(p => ({ p, a: Store.one(p.sku).map(x => x.asked) })).map(x => ({ ...x, m: mean(x.a), s: sd(x.a) })).map(x => ({ ...x, cv: x.s / x.m })).sort((a, b) => a.cv - b.cv),
  PARTS = [['Before 9:00', h => h < 9], ['9:00 to 12:59', h => h > 8 && h < 13], ['13:00 to 16:59', h => h > 12 && h < 17], ['17:00 and later', h => h > 16]].map(([n, f]) => [n, FL.filter(r => f(r.hour) && r.delay !== null).map(r => r.delay)]),
  IQR = q(LT, .75) - q(LT, .25),
  FENCE = q(LT, .75) + 1.5 * IQR,
  IMP = `import pandas as pd\n\nflights = pd.read_csv("chicago.csv")\n`,
  HOURS = [6, 7, 9, 18, 19],
  some = (r, n, a, b) => Array.from({ length: n }, () => r.int(a, b)),
  { ss } = Stat,
  plus = x => Math.max(0, x),
  OK = FL.filter(r => r.delay !== null),
  SMALL = [2, 3, 4, 6, 20],
  MILK = Store.one('M01').map(x => x.asked),
  uneven = (a, h, b) => { const K = v => sum(a.map(x => h * plus(v - x) + b * plus(x - v))); let best = 0; for (let v = 0; v <= 60; v++) if (K(v) < K(best) - 1e-9) best = v; return { K, best }; },
  MB = uneven(MILK, 1, 4),
  parts = (rows, key) => { const g = {}; rows.forEach(r => (g[key(r)] ??= []).push(r.delay)); return Object.values(g); },
  between = gs => { const all = gs.flat(), m = mean(all); return sum(gs.map(g => g.length * (mean(g) - m) ** 2)) / ss(all); },
  SH = { airline: between(parts(OK, r => r.airline)), hour: between(parts(OK, r => r.hour)), day: between(parts(OK, r => r.day)) },
  DAYM = parts(OK, r => r.day).map(mean),
  MIXM = (() => { const r = Model.rng(5), a = OK.map(x => [x.delay, r()]).sort((x, y) => x[1] - y[1]).map(x => x[0]); let i = 0; return parts(OK, x => x.day).map(g => mean(a.slice(i, i += g.length))); })(),
  POS = sorted(LT.map(plus)).reverse(),
  top = p => sum(POS.slice(0, Math.round(POS.length * p))) / sum(POS),
  lateOf = f => FL.filter(f).map(r => r.delay ?? Infinity),
  EVE = lateOf(r => r.hour >= 17),
  MOR = lateOf(r => r.hour < 11),
  M = 300,
  bcost = (a, B, miss = M) => B + miss * a.filter(x => x > B).length / a.length,
  bbest = (a, miss = M) => { let k = 0; for (let B = 0; B <= 300; B++) if (bcost(a, B, miss) < bcost(a, k, miss) - 1e-9) k = B; return k; },
  BE = bbest(EVE),
  BM = bbest(MOR),
  inf = (a, p) => sorted(a)[Math.ceil(p * a.length - 1e-9) - 1],
  POP = [2, 4, 9],
  NINE = POP.flatMap(a => POP.map(b => [a, b]));
Lessons.t3 = { code: 'T3', title: 'Descriptive statistics', cpim: null, lead: 'You have 787 numbers and a manager who wants one. This lesson shows which one to choose, why it is the best one, what it hides, and what to say beside it. At the end you turn real delays into a decision with a price.', strands: [],
  days: [['The middle', ['same', 'shape', 'centre', 'whichone', 'drill1'], 65, 'You will look at a set of numbers as a picture, and choose between the mean and the median for a reason.'],
    ['The spread', ['deviation', 'short', 'shift', 'cv', 'drill2'], 65, 'You will measure how far the days lie from the average, and compare a calm product with a wild one.'],
    ['Percentiles and promises', ['quantile', 'box', 'code', 'limits', 'drill3'], 65, 'You will turn data into a promise such as "9 of 10 arrive within 76 minutes", and compute it in pandas.'],
    ['The best single number', ['squares', 'absolute', 'uneven', 'trycode', 'drill4'], 60, 'You will prove which number is the best summary, and see that the answer depends on what a mistake costs.'],
    ['Why divide by n − 1?', ['sample', 'pairs', 'ddof', 'depend', 'drill5'], 55, 'You will prove the most mysterious formula of statistics with nine small samples, and learn when it does not help.'],
    ['Where does the spread come from?', ['split', 'share', 'chance', 'drill6'], 55, 'You will cut a variance into two parts, and find out what really makes a flight late.'],
    ['How long must the buffer be?', ['tail', 'gone', 'buffer', 'drill7'], 55, 'You will turn 787 real flights, some of them canceled, into a decision with a price.']],
  sections: [
  /* ================= Part 1: The middle ================= */
  { id: 'same', lens: 'sc', title: 'Two products with the same average', html: R`
<p>A shop sells two kinds of batteries. Over the last ten days, customers asked for 20 packs a day of each kind, on average. You deliver the same amount every morning. Should you deliver the same amount of both?</p>
<div data-fig="two"></div>
<p>Set the delivery to 22. For the calm product that is enough on every single day. For the wild product, 22 is far too little on three days and far too much on most others. The average is the same, and the business is completely different.</p>
<p>So one number is not enough. To describe data you need at least three things: where the <b>middle</b> is, how wide the <b>spread</b> is, and what <b>shape</b> the numbers have. The first three parts take one question each, and the picture comes first.</p>
<div data-ask="0"></div>` },
  { id: 'shape', lens: 'data', title: 'Draw it first', html: R`
<p>Now real data. In June 2013 there were ${FL.length} flights on the timetable from New York (LaGuardia) to Chicago (O'Hare). {{nyc}} Passenger planes also carry parcels and other air cargo. For each flight we know how many minutes late it arrived. A negative number means early. ${FL.length - LT.length} flights never arrived in Chicago: they were canceled or sent to another airport. We leave them out for now and come back to them in Part 7.</p>
<p>Nobody can read ${LT.length} numbers. So make groups of equal width, called [[bins::Groups of equal width, for example from 0 to 10 minutes and from 10 to 20 minutes]], and count how many flights fall into each. The picture is a [[histogram::A picture of one list of numbers. Each bar shows how many values fall into one bin]].</p>
<div data-fig="hist"></div>
<p>Change the width of the bins. With 60 minutes, you lose the shape. With 2 minutes, you see noise. There is no perfect width. Try several, and choose the one that shows the shape and not the accidents.</p>
<p>What do you see? Most flights arrive a little <b>early</b>. A few arrive hours late. A plane can be at most about 50 minutes early, but there is no limit on the other side. So the picture has a long [[tail::The part of a histogram far away from the middle, with few values]] on the right. We say the data are [[skewed::Not symmetric. One side of the histogram has a longer tail than the other]] to the right. Lead times, delays, order sizes and repair times almost always look like this.</p>
<div data-ask="1"></div>` },
  { id: 'centre', lens: 'math', title: 'Mean and median', html: R`
<p>Two numbers compete to be "the middle".</p>
<div class="scroll"><table class="work"><tbody><tr><td>[[mean::The sum of all values divided by their number]]</td><td>$\bar{x} = \dfrac{1}{n} \sum_{i=1}^{n} x_i$</td></tr><tr><td>median</td><td>Sort the values. Take the one in the middle. With an even number of values, take the mean of the two in the middle.</td></tr></tbody></table></div>
<p>Think of a plank with a weight at each value. The mean is the point where the plank is in balance. In letters: the distances on the left and on the right add up to the same amount, so all deviations together are zero.</p>
$$\sum_{i=1}^{n} (x_i - \bar{x}) = \sum x_i - n\bar{x} = n\bar{x} - n\bar{x} = 0$$
<p>The first step uses a rule from T1: a constant that is added $n$ times gives $n\bar{x}$. The second step is the definition of the mean, read backwards: $\sum x_i = n\bar{x}$.</p>
<div data-fig="balance"></div>
<p>Move the last value far to the right. The mean follows it. The median does not move at all, because it only counts how many values are on each side. One wrong entry in a file, such as 2,400 instead of 24, can ruin a mean. It cannot ruin a median.</p>
<div data-ask="2"></div>` },
  { id: 'whichone', lens: 'sc', title: 'Which one do you need?', html: R`
<p>For the flights to Chicago, the mean delay is <b>+${fmt(mean(LT), 0)} minutes</b> and the median is <b>${fmt(q(LT, .5), 0)} minutes</b>. One says "late", the other says "early". Both are correct. They answer different questions.</p>
<div class="scroll"><table><thead><tr><th>Question</th><th>Use</th><th>Why</th></tr></thead><tbody>
<tr><td>What does a typical flight do?</td><td>Median</td><td>Half of the flights are better, half are worse</td></tr>
<tr><td>How many minutes of delay does the company pay for in a month?</td><td>Mean</td><td>Mean × number of flights = total. A median cannot give a total</td></tr>
<tr><td>How many boxes will we need in 30 days?</td><td>Mean</td><td>Again a total: $n\bar{x} = \sum x_i$</td></tr>
<tr><td>What did a customer normally wait?</td><td>Median</td><td>A few terrible cases do not change it</td></tr>
<tr><td>What can we promise?</td><td>Neither</td><td>Half of all flights are later than the median. You need Part 3</td></tr></tbody></table></div>
<p>When the two are far apart, that is a message in itself. It says: the data are skewed, look at the tail. ${pc(share(x => x <= 0))} of the flights arrived on time or early. The mean is positive only because of the few that were hours late.</p>
<p>A third candidate is the [[mode::The value that appears most often]], the most frequent value. It is useful for things without an order, such as the size of shoes that is sold most.</p>
<div data-ask="3"></div>` },
  { id: 'drill1', lens: 'math', title: 'Practice: the middle', html: R`<p>Do the first two on paper. You remember a formula much better after you have used it with your own hand.</p><div data-drills="0-6"></div>` },
  /* ================= Part 2: The spread ================= */
  { id: 'deviation', lens: 'math', title: 'How to measure a spread', html: R`
<p>The middle is only the first question. The calm and the wild product of Part 1 had the same mean, so you need a second number that tells them apart. The simplest idea is the [[range::The largest value minus the smallest value]]: largest minus smallest. It uses only two values, and exactly the two strangest ones. We want a number that listens to all of them.</p>
<p>The average distance from the mean? You have just proved that it is always zero, because plus and minus cancel. So remove the sign. The usual way is to <b>square</b> each deviation. The mean of the squares is the [[variance::The mean of the squared deviations from the mean. Its unit is the square of the unit of the data]]:</p>
$$\sigma^2 = \frac{1}{n} \sum_{i=1}^{n} (x_i - \bar{x})^2$$
<p>Here it is step by step, for the demand 4, 7, 3, 6, 10 with the mean 6.</p>
<div class="scroll"><table><thead><tr><th>$x_i$</th><th>4</th><th>7</th><th>3</th><th>6</th><th>10</th><th>Sum</th></tr></thead><tbody><tr><td>$x_i - \bar{x}$</td><td>−2</td><td>1</td><td>−3</td><td>0</td><td>4</td><td>0</td></tr><tr><td>$(x_i - \bar{x})^2$</td><td>4</td><td>1</td><td>9</td><td>0</td><td>16</td><td>30</td></tr></tbody></table></div>
<p>The variance is $30/5 = 6$. But 6 what? The data are boxes, so the squares are "square boxes". Nobody can imagine that. Take the root to come back to boxes. This is the [[standard deviation::The square root of the variance. A typical distance from the mean, in the unit of the data]]:</p>
$$\sigma = \sqrt{\sigma^2} = \sqrt{6} = 2.45 \text{ boxes}$$
<p>Read it as "a normal day is about two and a half boxes away from the average".</p>
<div class="key"><p><b>Two versions.</b> If your numbers are only a <b>sample</b>, and you want to know the spread of everything behind it, divide by $n - 1$ and write $s^2$. {{obs}} Here $s^2 = 30/4 = 7.5$ and $s = 2.74$. pandas and Excel's STDEV do this. Part 5 proves why. For more than 100 values, the difference is below one percent.</p></div>
<div data-ask="4"></div>` },
  { id: 'short', lens: 'math', title: 'A shorter way to calculate', html: R`
<p>Open the bracket, and use the rules for sums from T1:</p>
$$\begin{aligned} \sum (x_i - \bar{x})^2 &= \sum x_i^2 - 2\bar{x} \sum x_i + n\bar{x}^2 \\ &= \sum x_i^2 - 2n\bar{x}^2 + n\bar{x}^2 \\ &= \sum x_i^2 - n\bar{x}^2 \end{aligned}$$
<p>Divide by $n$, and you get a sentence that is easy to remember:</p>
$$\sigma^2 = \text{mean of the squares} - \text{square of the mean}$$
<p>Check it with the five numbers. The squares are 16, 49, 9, 36 and 100. Their mean is 42. The square of the mean is 36. So $\sigma^2 = 42 - 36 = 6$, as before.</p>
<p>This form is more than a trick. A warehouse system can keep just three numbers for each product: $n$, $\sum x$ and $\sum x^2$. Each new day changes them by one addition. It never has to read the old days again, and it always knows the mean and the standard deviation.</p>
<p>It also gives a fact for free. A variance is never negative, so <b>the mean of the squares is never smaller than the square of the mean</b>. This is the convexity of $x^2$ from T2, now for any number of values.</p>
<div data-ask="5"></div>` },
  { id: 'shift', lens: 'math', title: 'Change the unit, change the zero', html: R`
<p>A colleague measures delays in hours, not in minutes. Another one counts from a planned time that is 10 minutes later. What happens to the mean and to the standard deviation?</p>
<p>Both cases have the form $y_i = a + b x_i$. For the mean, T1 gave you the answer: $\bar{y} = a + b\bar{x}$. For the spread, look at one deviation:</p>
$$y_i - \bar{y} = (a + b x_i) - (a + b\bar{x}) = b\,(x_i - \bar{x})$$
<p>The $a$ is gone. Square it, and take the mean:</p>
$$\sigma_y^2 = b^2 \sigma_x^2 \qquad\qquad \sigma_y = |b|\, \sigma_x$$
<ul><li><b>Shifting</b> all values does not change the spread. If every truck needs 20 minutes more, the average is worse, but the uncertainty is the same.</li><li><b>Stretching</b> all values stretches the standard deviation by the same factor, and the variance by the square of it.</li></ul>
<p>With both ideas you can put any data on one common scale. Subtract the mean, then divide by the standard deviation. The result is called a [[z-score::The number of standard deviations between a value and the mean: z = (x − mean) / standard deviation]]:</p>
$$z_i = \frac{x_i - \bar{x}}{\sigma}$$
<p>It has the mean 0 and the standard deviation 1, whatever the unit was. A $z$ of 3 means "three standard deviations above normal". This works for boxes, minutes and money, so you can compare them.</p>
<div data-ask="6"></div>` },
  { id: 'cv', lens: 'sc', title: 'Which product is hard to plan?', html: R`
<p>In the store of S2, demand for noodles has a standard deviation of ${fmt(ASK.find(x => x.p.sku === 'N01').s, 1)} packs a day. For shampoo it is ${fmt(ASK.find(x => x.p.sku === 'S01').s, 1)} bottles. Are noodles harder to plan? No. They also sell ${fmt(ASK.find(x => x.p.sku === 'N01').m)} a day, and shampoo sells ${fmt(ASK.find(x => x.p.sku === 'S01').m, 1)}. Compare the spread with the size. This is the [[coefficient of variation::Standard deviation divided by the mean. It has no unit, so products of different size can be compared]]:</p>
$$CV = \frac{\sigma}{\bar{x}}$$
<div data-fig="cvs"></div>
<p>The order turns around. Slow products have the largest $CV$, and this is true in almost every company. Few customers buy them, so one more or one fewer matters a lot.</p>
<p>Many companies use this for an [[XYZ analysis::Groups products by how regular their demand is. X is steady, Y moves, Z is irregular]]. X products are steady, and a simple rule can order them. Z products are irregular, and somebody must watch them. The limits, for example 0.3 and 0.6, are a choice of the company and not a law.</p>
<p><b>Two warnings.</b> The $CV$ has no meaning if the mean can be close to zero or negative: for the delays of the flights it would be ${fmt(sd(LT) / mean(LT), 1)}, a number that says nothing. And it depends on the period. The same product has a smaller $CV$ per week than per day, because good and bad days partly cancel.</p>
<div data-ask="7"></div>` },
  { id: 'drill2', lens: 'math', title: 'Practice: the spread', html: R`<div data-drills="6-13"></div>` },
  /* ================= Part 3: Percentiles and promises ================= */
  { id: 'quantile', lens: 'sc', title: 'What can you promise?', html: R`
<p>Mean and standard deviation describe the past. A customer wants a promise about his case. He waits in Chicago for a parcel on one of these flights. "On average 8 minutes late" does not help him. He wants to know: how late can it be, in all but a few cases? This is a question about a [[quantile::The value below which a given share of the data lies. The 0.9-quantile has 90% of the data below it]].</p>
<p>The <b>0.9-quantile</b>, or 90th [[percentile::A quantile with the share written in percent. The 90th percentile is the 0.9-quantile]], is the value that 90% of the data do not exceed. For our flights it is ${fmt(q(LT, .9), 0)} minutes. The median is simply the 0.5-quantile.</p>
<div data-fig="promise"></div>
<p>Move the promise. The curve is steep at first and flat later. From 80% to 90% you must add ${fmt(q(LT, .9) - q(LT, .8), 0)} minutes. From 90% to 95% you must add another ${fmt(q(LT, .95) - q(LT, .9), 0)}. <b>Each further percent of safety costs more than the one before.</b> Remember this shape. It returns in every lesson about safety stock.</p>
<h3>How to calculate it</h3>
<p>Sort the values and count the positions from 0 to $n - 1$. The quantile for the share $p$ stands at the position $h = (n - 1)\,p$. If $h$ is between two positions, go the same part of the way between the two values.</p>
<p>Example: 2, 3, 5, 9, 14 and $p = 0.9$. Then $h = 4 \times 0.9 = 3.6$. Position 3 holds 9, position 4 holds 14. So the quantile is $9 + 0.6 \times (14 - 9) = 12$.</p>
<p>This is what pandas and the Excel function PERCENTILE.INC do. Other programs use other rules. Two statisticians counted nine of them and asked for one standard. {{hyf}} With 700 values you will not notice. With 7 values, two correct programs can give two different answers.</p>
<div data-ask="8"></div>` },
  { id: 'box', lens: 'data', title: 'Five numbers in one picture', html: R`
<p>The 0.25-, 0.5- and 0.75-quantiles cut the data into four equal parts. They are called the [[quartiles::The 0.25-, 0.5- and 0.75-quantiles: Q1, the median and Q3]] $Q_1$, median and $Q_3$. The distance $Q_3 - Q_1$ is the [[interquartile range::The distance between the first and the third quartile. The middle half of the data lies in it. Short: IQR]], short IQR. Half of all values lie inside it. Like the median, it does not care about a few extreme values.</p>
<p>A [[box plot::A box from the first to the third quartile with a line at the median, and two lines to the rest of the data]] shows all of this at once. It is small, so you can put several next to each other.</p>
<div data-fig="boxes"></div>
<p>Now the data tell a story. Late in the day, the boxes are longer and the tail is heavier. One likely reason: the same plane and the same crew fly several times a day, so a delay from the morning travels on into the evening. If your parcel is urgent, the time on the timetable matters.</p>
<h3>The rule for outliers</h3>
<p>A common rule marks everything above $Q_3 + 1.5 \times IQR$ or below $Q_1 - 1.5 \times IQR$ as an [[outlier::A value far away from the rest. It may be a mistake, or the most important value of all]]. Here the upper limit is ${fmt(q(LT, .75), 0)} + 1.5 × ${fmt(IQR, 0)} = ${fmt(FENCE, 0)} minutes, and ${LT.filter(x => x > FENCE).length} flights are above it.</p>
<p>Are they mistakes? No. They are thunderstorms. <b>An outlier is a question and not a mistake.</b> Delete it only if you know that the number is wrong. These ${LT.filter(x => x > FENCE).length} flights are the ones that cost the most money.</p>
<div data-ask="9"></div>` },
  { id: 'code', lens: 'tech', title: 'The same in pandas', html: R`
<p>All of this is one line each. First run the program and compare the numbers with the ones in the text. Then finish the task.</p>
<div data-run="0"></div>
<p>The second task compares the two airlines. You need <code>groupby</code> from lesson D2. The function <code>agg</code> takes several summaries at once.</p>
<div data-run="1"></div>` },
  { id: 'limits', lens: 'data', title: 'What a summary hides', html: R`
<p>Three data sets. Each has 20 values, the mean 50 and the standard deviation 15.</p>
<div data-fig="twins"></div>
<ul><li><b>Two hills.</b> If the shop sells 35 on normal days and 65 at the weekend, the mean of 50 describes no day at all. Split the data first, then summarize.</li>
<li><b>Order in time.</b> Take the numbers 1, 2, 3, …, 28 in this order, or mixed. The mean, the standard deviation and the histogram are the same. But the first one is growth, and the second one is noise. Always draw data with a date as a line over time.</li>
<li><b>What is not in the file.</b> Our ${fmt(LT.length)} flights are the ones that arrived. The ${FL.length - LT.length} canceled ones have no delay, so every summary looks better than the truth. A sales file has the same hole: it does not show what customers wanted when the shelf was empty.</li></ul>
<div class="key"><p>A habit for every new file: how many rows, how many are empty, one histogram, one line over time. Only then a mean.</p></div>
<div data-ask="10"></div>` },
  { id: 'drill3', lens: 'math', title: 'Practice: percentiles', html: R`<div data-drills="13-16"></div>` },
  /* ================= Part 4: The best single number ================= */
  { id: 'squares', lens: 'math', title: 'The mean is the best answer to one question', html: R`
<p>You now know the mean, the median and the quantiles. Which one is <b>best</b>? That question needs a judge. You must describe a list of numbers by a single number $a$. How bad is a choice? Take the error of each value, $x_i - a$, square it and add. Which $a$ gives the smallest total?</p>
<p>Add and subtract the mean inside the bracket:</p>
$$\begin{aligned} \sum (x_i - a)^2 &= \sum \big( (x_i - \bar{x}) + (\bar{x} - a) \big)^2 \\ &= \sum (x_i - \bar{x})^2 + 2(\bar{x} - a) \underbrace{\sum (x_i - \bar{x})}_{=\,0} + n(\bar{x} - a)^2 \end{aligned}$$
<p>The middle part is zero, because all deviations from the mean add up to zero. What remains is one of the most useful equations of this course:</p>
$$\boxed{\; \sum (x_i - a)^2 = \sum (x_i - \bar{x})^2 + n(\bar{x} - a)^2 \;}$$
<p>The first part does not depend on your choice. It is the noise in the data, and nobody can remove it. The second part is your own mistake, and it is zero only for $a = \bar{x}$. So <b>the mean is the best number if errors count by their square</b>. No derivative was needed.</p>
<p>Divide by $n$ and read it again: total error = variance + (distance from the mean)². A forecast has exactly the same two enemies, noise and [[bias::A systematic error: the forecast is too high or too low on average]]. You will meet this equation again in S6 and K2.</p>
<div data-ask="11"></div>` },
  { id: 'absolute', lens: 'math', title: 'Another question, another best answer', html: R`
<p>Why should errors count by their square? An error of 10 boxes is then 100 times as bad as an error of 1 box. In many businesses it is only 10 times as bad. Then add the <b>distances</b>, $\sum |x_i - a|$.</p>
<p>You have solved this problem already. In lesson T1 the shops were on a road, and the depot with the smallest total distance was at the median. Replace the shops by values, and the proof is the same: one step to the right brings you closer to every value on the right and farther from every value on the left. You stop when both sides have the same number of values.</p>
<div data-fig="loss"></div>
<p>So mean or median is not a question of taste. <b>Decide first what an error costs. The best summary follows.</b></p>
<div class="scroll"><table><thead><tr><th>Error costs</th><th>Best single number</th></tr></thead><tbody><tr><td>Its square</td><td>Mean</td></tr><tr><td>Its size</td><td>Median</td></tr><tr><td>More on one side than on the other</td><td>A quantile. This is the next section</td></tr></tbody></table></div>
<div data-ask="12"></div>` },
  { id: 'uneven', lens: 'sc', title: 'When one side hurts more', html: R`
<p>A store orders $Q$ cartons of milk each day. A carton too many costs $h$, because it is thrown away. A carton too few costs $b$, because the profit is lost. In T1 you wrote the cost of a day as $h(Q - D)^+ + b(D - Q)^+$, and saw that the best $Q$ is one of the demands. But which one?</p>
<p>Use the same step argument. Raise $Q$ by one carton. On every day with $D \le Q$, one more carton is wasted: $+h$. On every other day, one more customer is happy: $-b$. Let $F$ be the share of the days with $D \le Q$. The change of the cost per day is</p>
$$h F - b(1 - F)$$
<p>As long as this is negative, go on. Stop when it reaches zero:</p>
$$hF = b - bF \quad\Longleftrightarrow\quad F = \frac{b}{b + h}$$
<p>So the best order is the <b>quantile of the demand for the share $\frac{b}{b + h}$</b>. If a missing carton costs 4 times as much as a wasted one, the share is $\frac{4}{5} = 0.8$. Order so much that it is enough on 80% of the days.</p>
<p>Check the special case $b = h$: the share is $\frac{1}{2}$, and that is the median. The result of the last section was only one point on a longer line.</p>
<div data-fig="uneven"></div>
<p>You have just derived the most famous rule for perishable goods, the [[critical ratio::The share of the days on which the order should be enough: cost of one missing unit divided by the sum of the costs of a missing and a wasted unit]]. Lesson S8 builds on it.</p>
<div data-ask="13"></div>` },
  { id: 'trycode', lens: 'tech', title: 'Let the computer check the proof', html: R`
<p>A proof can contain a mistake, and a program can contain one too. If both agree, trust them more. Compare the formula with a search over all possible orders.</p>
<div data-run="2"></div>
<h3>What the rule does not know</h3>
<ul><li>It describes the past 28 days. If demand grows, yesterday's quantile is too low.</li><li>Weekends and working days are mixed. Two separate quantiles would be better than one.</li><li>It needs the demand, including the customers who found an empty shelf. If you use sales instead, the quantile is too low, you order too little, and the next sales are lower again. The error feeds itself.</li></ul>
<div data-essay="0"></div>` },
  { id: 'drill4', lens: 'math', title: 'Practice: the best number', html: R`<div data-drills="16-18"></div>` },
  /* ================= Part 5: Why divide by n − 1? ================= */
  { id: 'sample', lens: 'math', title: 'Nine small samples', html: R`
<p>In Part 2, a small remark was left without a proof: divide by $n - 1$ if your numbers are only a sample. Here is the proof. Usually you do not see everything. You measure 30 boxes to learn about 10,000. The full set is the [[population::Everything that you want to know something about]], and what you measured is the [[sample::The part of the population that you have measured]]. The mean of the sample is a fair guess for the mean of the population. Is the variance of the sample a fair guess for the variance of the population?</p>
<p>Test it with a population so small that you can see everything: the three numbers <b>2, 4 and 9</b>. The mean is 5, and the variance is $\sigma^2 = (9 + 1 + 16)/3 = 8.67$.</p>
<p>Now draw two numbers, and put the first one back before you draw the second. There are only $3 \times 3 = 9$ possible samples. Here are all of them.</p>
<div data-fig="nine"></div>
<p>The average over all nine samples is only 4.33 if you divide by $n = 2$. That is <b>exactly half</b> of the truth. If you divide by $n - 1 = 1$, the average is 8.67, exactly right. This is not luck. It works for every population and every $n$.</p>
<p>Why is the first version too small? A sample measures the distances from <b>its own</b> mean. And you know from Part 4 that the sum of the squares is smallest exactly there. Measured from the true mean, it would be larger. The sample always flatters itself.</p>
<div data-ask="14"></div>` },
  { id: 'pairs', lens: 'math', title: 'The proof', html: R`
<p>The idea is to describe the variance without a mean, by comparing the values with each other in pairs.</p>
<p><b>Step 1.</b> Add the squared differences of all pairs, first with a double sum in which every pair appears twice:</p>
$$\sum_{i} \sum_{j} (x_i - x_j)^2 = \sum_i \sum_j \big( x_i^2 - 2x_i x_j + x_j^2 \big) = 2n \sum x_i^2 - 2 \Big( \sum x_i \Big)^2$$
<p>With $\sum x_i = n\bar{x}$ this is $2n \big( \sum x_i^2 - n\bar{x}^2 \big)$. The bracket is the shortcut from Part 2. Half of the double sum counts each pair once, so</p>
$$\sum_{\text{pairs}} (x_i - x_j)^2 = n \sum (x_i - \bar{x})^2 \qquad\qquad (1)$$
<p><b>Step 2.</b> Use (1) for the population itself, with $N$ members. The average of $(a - b)^2$ over all $N^2$ ways to draw two members is</p>
$$\frac{2N \cdot N\sigma^2}{N^2} = 2\sigma^2 \qquad\qquad (2)$$
<p><b>Step 3.</b> A sample of $n$ values has $\frac{n(n-1)}{2}$ pairs. Averaged over all possible samples, each pair contributes $2\sigma^2$ by (2). So the average of the left side of (1) is $\frac{n(n-1)}{2} \cdot 2\sigma^2 = n(n-1)\sigma^2$. Divide (1) by $n$:</p>
$$\text{average of } \sum (x_i - \bar{x})^2 = (n - 1)\,\sigma^2$$
<p>So you must divide by $n - 1$, and not by $n$, to be right on average. That is all. In one sentence: <b>$n$ values contain only $n - 1$ free differences</b>, because the deviations add up to zero, and the last one follows from the others.</p>
<div data-ask="15"></div>` },
  { id: 'ddof', lens: 'tech', title: 'Two libraries, two answers', html: R`
<p>This little detail causes real confusion at work. pandas divides by $n - 1$ by default. numpy divides by $n$. {{pds}} The name of the switch is <code>ddof</code>, and the divisor is $n - \text{ddof}$. Two colleagues can use the same data and the same function name, and get different results.</p>
<div data-run="3"></div>
<div class="scroll"><table><thead><tr><th>Values in the sample</th><th>2</th><th>5</th><th>10</th><th>30</th><th>100</th><th>740</th></tr></thead><tbody><tr><td>Standard deviation with $n - 1$ is larger by</td>${[2, 5, 10, 30, 100, 740].map(n => `<td>${pc(Math.sqrt(n / (n - 1)) - 1, 1)}</td>`).join('')}</tr></tbody></table></div>
<p>For the last ten orders of a slow product, 5% more or less in $s$ means 5% more or less safety stock. For 740 flights it does not matter. Choose one version, write down which one, and do not lose sleep over it.</p>
<p>One honest remark: $s^2$ is right on average, but its root $s$ is still a little too small on average, because the root is a hill and not a bowl. That is Jensen's inequality from T2 again.</p>` },
  { id: 'depend', lens: 'data', title: 'When n lies', html: R`
<p>The proof used one assumption: every draw is independent of the others, and each member has the same chance. Look at what happens when this is wrong.</p>
<p>You want to know the mean delay of the month, but you have no time. You take <b>all flights of one day</b>, about 25 values. That sounds like a good sample. Compare the 30 days of June with 30 random groups of the same size, mixed from the whole month.</p>
<div data-fig="days"></div>
<p>The means of the random groups are close together, with a standard deviation of ${fmt(sd(MIXM), 0)} minutes. The means of the real days have a standard deviation of <b>${fmt(sd(DAYM), 0)}</b> minutes, from ${fmt(Math.min(...DAYM), 0)} to +${fmt(Math.max(...DAYM), 0)}. On a day with a thunderstorm, all planes are late together. The 25 flights of one day do not bring 25 separate pieces of information. They bring one or two.</p>
<div class="key"><p><b>Count the independent pieces of information, not the rows.</b> Fifty boxes from one pallet, 200 answers from one shop, 1,000 measurements in one hour: the file is long, but it knows little.</p></div>
<p>No formula with $n - 1$ repairs this. Only a better sample does: a few flights from many days.</p>
<div data-essay="1"></div>` },
  { id: 'drill5', lens: 'math', title: 'Practice: samples', html: R`<div data-drills="18-20"></div>` },
  /* ================= Part 6: Where does the spread come from? ================= */
  { id: 'split', lens: 'math', title: 'Within groups, between groups', html: R`
<p>Delays are very different from flight to flight. Is it the airline? The hour? The day? To answer, cut the variance into two parts.</p>
<p>Put the values into groups. Group $g$ has $n_g$ values with the mean $\bar{x}_g$. Take the equation from Part 4, use it <b>inside</b> one group, and choose the total mean $\bar{x}$ for $a$:</p>
$$\sum_{i \in g} (x_i - \bar{x})^2 = \sum_{i \in g} (x_i - \bar{x}_g)^2 + n_g(\bar{x}_g - \bar{x})^2$$
<p>Add this over all groups:</p>
$$\underbrace{\sum_i (x_i - \bar{x})^2}_{\text{total}} = \underbrace{\sum_g \sum_{i \in g} (x_i - \bar{x}_g)^2}_{\text{within the groups}} + \underbrace{\sum_g n_g(\bar{x}_g - \bar{x})^2}_{\text{between the groups}}$$
<p>There is no rest and no approximation. The part "between" is what you can explain if you know the group. The part "within" is what remains unknown even then. The share</p>
$$R^2 = \frac{\text{between}}{\text{total}}$$
<p>goes from 0 (the groups do not matter) to 1 (the group tells you everything). You will see the same letter in K1, regression.</p>
<div class="scroll"><table class="work"><thead><tr><th>Example</th><th></th></tr></thead><tbody><tr><td>North: 4, 6. South: 10, 16</td><td>Means 5 and 13, total mean 9</td></tr><tr><td>Total</td><td>$25 + 9 + 1 + 49 = 84$</td></tr><tr><td>Within</td><td>$(1 + 1) + (9 + 9) = 20$</td></tr><tr><td>Between</td><td>$2 \times 4^2 + 2 \times 4^2 = 64$</td></tr><tr><td>Check</td><td>$20 + 64 = 84$, and $R^2 = 64/84 = 76\%$</td></tr></tbody></table></div>
<div data-ask="16"></div>` },
  { id: 'share', lens: 'data', title: 'What makes a flight late?', html: R`
<p>Now use it for the ${OK.length} flights that arrived.</p>
<div data-fig="split"></div>
<p>The airline explains only ${pc(SH.airline)} of the variance, the hour of departure ${pc(SH.hour)}, and the day ${pc(SH.day)}. So the question "which airline is better?" is the one that people ask most, and it matters least here. The day is ten times as important.</p>
<p><b>But can you use it?</b> You know the airline and the hour when you book. You do not know the thunderstorm of next Tuesday. So a manager can use the ${pc(SH.hour)}, and not the ${pc(SH.day)}. "Explains much" and "helps me to decide" are two different things.</p>
<div class="key"><p>Ask two questions about every factor. How much of the spread does it explain? And do I know it <b>before</b> I have to decide?</p></div>
<div data-ask="17"></div>` },
  { id: 'chance', lens: 'tech', title: 'A test with nonsense groups', html: R`
<p>Here is a trap. Give each flight a random number from 1 to 30, and use these numbers as groups. They mean nothing. How much of the variance will they "explain"?</p>
<div data-run="4"></div>
<p>It is not zero. With $k$ groups of pure nonsense and $n$ values, you get about $\frac{k - 1}{n - 1}$ on average, here $29/739 = 4\%$. A single try can give 3% or 5%. With 740 groups, one for each flight, you would "explain" 100%. <b>More groups always explain more, even when they are nonsense.</b></p>
<p>So compare. The 30 days explain ${pc(SH.day)}, and nonsense with 30 groups explains 4%: the days are real. The 2 airlines explain ${fmt(SH.airline * 100, 1)}%, and nonsense with 2 groups explains $1/739 = 0.1\%$: this is small, but probably real too. In T11 you will learn how to say "probably" with a number, and in K2 this trap gets its name, overfitting.</p>
<div data-essay="2"></div>` },
  { id: 'drill6', lens: 'math', title: 'Practice: groups', html: R`<div data-drills="20-22"></div>` },
  /* ================= Part 7: How long must the buffer be? ================= */
  { id: 'tail', lens: 'data', title: 'A few flights make most of the trouble', html: R`
<p>One last time the flights to Chicago, and now you have to decide something. Sort the ${LT.length} flights from the latest to the earliest, and add up the minutes of delay. Early arrivals count as zero.</p>
<div data-fig="tail"></div>
<p>The worst 10% of the flights cause <b>${pc(top(.1))}</b> of all late minutes. The better half causes none. This is a [[concentration curve::Sort from large to small, then draw the share of the total against the share of the items. Also called a Lorenz or Pareto curve]], and you will use it in S4 to sort products into A, B and C.</p>
<p>It changes what you should do. If every flight were a little late, you would improve the normal process. Here the normal process is fine. You need a plan for the bad day: a second route, a late truck, a call to the customer. A project that makes each flight 2 minutes faster would hardly be noticed.</p>
<div data-ask="18"></div>` },
  { id: 'gone', lens: 'data', title: 'The 47 flights that never arrived', html: R`
<p>${FL.length - LT.length} of the ${FL.length} flights have no delay in the file. What is the delay of a canceled flight? For the parcel, it is as bad as it can be. Call it $\infty$.</p>
<p>A mean cannot handle this. One infinite value makes it infinite. If you leave the flights out, you pretend that they never existed. But a <b>quantile</b> only needs the order, and you know the order: these flights stand at the very end of the line.</p>
<div class="scroll"><table><thead><tr><th>Quantile</th><th>Only arrived flights</th><th>All ${FL.length} flights</th></tr></thead><tbody>${[.5, .8, .9, .95].map(p => `<tr><td>${p}</td><td>${fmt(inf(LT, p))} min</td><td>${isFinite(inf(lateOf(() => 1), p)) ? fmt(inf(lateOf(() => 1), p)) + ' min' : 'never'}</td></tr>`).join('')}</tbody></table></div>
<p class="soft">In this table, a quantile is the smallest value that covers at least this share, without going between two values.</p>
<p>The median does not care. The 0.9-quantile grows from ${inf(LT, .9)} to ${inf(lateOf(() => 1), .9)} minutes. And no buffer in the world gives you 95%, because ${pc((FL.length - LT.length) / FL.length, 1)} of the flights never came. If your contract says 95%, this route cannot do it alone.</p>
<p>Data that are cut off at one end are called [[censored::You know that the value is above some limit, but not how large it is]]. Open orders are the same: a delivery that is 20 days late today has a delay of "at least 20". Sales on a day with an empty shelf are the same too: demand was "at least 14".</p>
<div data-run="5"></div>` },
  { id: 'buffer', lens: 'sc', title: 'The decision', html: R`
<p>A parcel must catch a truck in Chicago. You plan the truck $B$ minutes after the scheduled arrival. Each minute of buffer costs 1 dollar for the waiting truck and driver. If the plane is later than $B$, or never comes, a special trip costs ${M} dollars. With $S(B)$ for the share of flights that are later than $B$, the average cost of a day is</p>
$$K(B) = B + ${M} \cdot S(B)$$
<p>A longer buffer costs more every day, but it saves special trips. The first part is a line, and the second part falls. You have seen such a valley in T2. But $S(B)$ comes from real data, so there is no formula. Look for the bottom.</p>
<div data-fig="buffer"></div>
<p>For flights from 17:00 on, the best buffer is ${BE} minutes, and the day costs ${fmt(bcost(EVE, BE), 0)} dollars. For flights before 11:00 it is ${BM} minutes and only ${fmt(bcost(MOR, BM), 0)} dollars.</p>
<p>Notice two things. First, <b>the best buffer does not make everybody happy</b>. In the evening, ${pc(EVE.filter(x => x > BE).length / EVE.length)} of the flights still miss the truck, and it would be wrong to pay for more. Second, the choice of the flight saves more than the best buffer does.</p>
<p><b>Before you sign.</b> These are ${EVE.length} evening flights from one month, June 2013, and the flights of a day are not independent. June has thunderstorms, January has snow. The difference between morning and evening is large and has a clear reason, so trust it. The number ${BE} is less certain. Between 40 and 80 minutes, the cost is at most 10% higher.</p>
<div data-ask="19"></div>
<div data-essay="3"></div>` },
  { id: 'drill7', lens: 'math', title: 'Practice: tails and buffers', html: R`<div data-drills="22-24"></div>` }],
  asks: [
    { q: 'Look at the wild product: 5, 42, 12, 31, 8, 55, 3, 20, 14, 10. You deliver 22 each day, and what is left over is thrown away. How many packs are missing in total over the ten days?', num: sum(WILD.map(x => Math.max(0, x - 22))), tol: .1, hint: 'Only three days ask for more than 22. Add $(D - 22)^+$, as in lesson T1.', why: '$20 + 9 + 33 = 62$. On average you deliver more than customers ask for, and 62 packs are still missing.' },
    { q: 'A warehouse draws a histogram of the time from order to delivery. Which shape do you expect?', opts: [['A long tail on the right', 'A delivery cannot be faster than zero days, but it can be very late.'], ['A long tail on the left', 'This would need many deliveries that are far faster than normal.'], ['The same on both sides', 'Then a delivery would be 5 days too early as often as 5 days too late.']] },
    { q: 'Delivery times in days: 2, 3, 3, 4, 28. Somebody finds out that the 28 is a typing mistake for 8. What happens?', opts: [['The mean falls by 4, and the median stays at 3', 'The sum falls by 20, and $20/5 = 4$. The middle value is still 3.'], ['Both fall', 'The median only looks at the middle of the sorted list.'], ['The median falls, and the mean stays', 'The mean uses every value. It must change.']] },
    { q: 'A company paid for 400 repairs. The median cost is 90, the mean is 160. How much did it pay in total?', num: 64000, tol: 1, hint: 'Which of the two can give you a total?', why: '$400 \\times 160 = 64{,}000$. The median says that a normal repair costs 90. A few expensive ones lift the mean.' },
    { q: 'Demand on four days: 8, 12, 10, 14. What is the variance $\\sigma^2$? Divide by $n$.', num: 5, tol: .01, hint: 'The mean is 11. The deviations are −3, 1, −1 and 3.', why: '$(9 + 1 + 1 + 9)/4 = 5$, so $\\sigma = 2.24$.' },
    { q: 'A system has saved $n = 10$, $\\sum x = 200$ and $\\sum x^2 = 4{,}250$. What is the standard deviation $\\sigma$?', num: 5, tol: .01, hint: 'Mean of the squares minus square of the mean. Then the root.', why: '$425 - 20^2 = 25$, and $\\sqrt{25} = 5$.' },
    { q: 'Delivery times have the mean 48 hours and the standard deviation 12 hours. You report in days. What is the <b>variance</b> in days²?', num: .25, tol: .001, hint: 'First the standard deviation in days. Then the square.', why: '12 hours are 0.5 days, and $0.5^2 = 0.25$. The variance changes by $(1/24)^2$, not by $1/24$.' },
    { q: 'Product A sells 200 a day with a standard deviation of 40. Product B sells 6 a day with a standard deviation of 3. For which one do you need more safety, compared with its size?', opts: [['B, because its CV is 0.5 and the CV of A is 0.2', 'A typical day of B is half of the mean away from the mean.'], ['A, because 40 is more than 3', 'In units, yes. Compared with its size, A is the calm one.'], ['Both the same', 'Divide each standard deviation by its mean.']] },
    { q: 'Sorted lead times in days: 3, 4, 4, 5, 6, 7, 9, 10, 12, 20, 25. What is the 0.8-quantile, by the rule above?', num: 12, tol: .01, hint: 'There are 11 values, so $h = 10 \\times 0.8 = 8$. The first value has the position 0.', why: 'Position 8 holds 12. Exactly 8 of the 11 values are smaller, and 2 are larger.' },
    { q: 'A file of order sizes has $Q_1 = 20$, $Q_3 = 60$ and one order of 900. What should you do?', opts: [['Find out what happened before you decide anything', 'Perhaps a typing mistake. Perhaps your best customer. The rule only tells you where to look.'], ['Delete it, because it is above $60 + 1.5 \\times 40 = 120$', 'The limit is right, but it does not say that the number is wrong.'], ['Keep it, because all data must stay as they are', 'If it is a mistake for 90, every mean that you calculate will be wrong.']] },
    { q: 'A manager reads: "Average delivery time fell from 4.2 to 3.1 days." The file contains only deliveries that have arrived. What should you check first?', opts: [['How many orders are still open', 'If the slowest orders have not arrived yet, they are not in the file, and the mean looks better.'], ['Whether the mean was calculated with $n$ or $n - 1$', 'This matters for the variance. A mean always divides by $n$.'], ['Whether the median fell as well', 'Useful, but the median would have the same hole.']] },
    { q: 'Ten days have the mean 30 and the variance 25 (divided by $n$). You forecast 34 for each day. What is the mean of the squared errors?', num: 41, tol: .01, hint: 'Variance + (distance from the mean)².', why: '$25 + (34 - 30)^2 = 41$. Even the perfect constant forecast, 30, would have 25.' },
    { q: 'A repair team drives to one customer per day. A day costs exactly as much as the minutes in the truck. You must announce one planned number of minutes, and each minute of difference costs the same. Which number do you announce?', opts: [['The median of the driving times', 'The cost grows with the size of the error, the same on both sides.'], ['The mean of the driving times', 'It is best if errors count by their square.'], ['The longest driving time', 'Then nearly every day has a large difference.']] },
    { q: 'A missing cake costs 12 (lost profit). A cake that is left over costs 3. On which share of the days should the cakes be enough? In percent.', num: 80, tol: .1, hint: '$\\frac{b}{b + h}$', why: '$12/15 = 80\\%$. So order the 0.8-quantile of the demand.' },
    { q: 'Take the sample (2, 9). What is its variance if you divide by $n - 1$?', num: 24.5, tol: .01, hint: 'The mean is 5.5, and both deviations have the size 3.5.', why: '$2 \\times 3.5^2 / 1 = 24.5$. A single sample can be far from the truth, 8.67. Only the average over all samples is right.' },
    { q: 'Three values have the squared differences $(x_1 - x_2)^2 = 4$, $(x_1 - x_3)^2 = 25$ and $(x_2 - x_3)^2 = 9$. What is $s^2$, with $n - 1$?', num: 38 / 3 / 2, tol: .01, hint: 'Formula (1): the sum over the pairs is $n \\sum (x_i - \\bar{x})^2$.', why: '$38/3 = 12.67$, and $12.67/2 = 6.33$. Check with 0, 2, 5: the mean is 2.33.' },
    { q: 'Store A: 4 days with the mean 10. Store B: 6 days with the mean 20. The total mean is 16. How large is the part "between the groups"?', num: 240, tol: .1, hint: '$\\sum n_g (\\bar{x}_g - \\bar{x})^2$', why: '$4 \\times 6^2 + 6 \\times 4^2 = 144 + 96 = 240$.' },
    { q: 'For the demand of a shop, the day of the week explains 40% of the variance, and rain explains 15%. You order two days ahead. What do you use?', opts: [['The day of the week, and the rain only as good as the weather forecast', 'You know the weekday for sure. Of the rain you know only a forecast.'], ['Only the rain, because it surprises you', 'It explains less, and you do not know it yet.'], ['Both fully, because together they explain 55%', 'The shares only add up if the two have nothing to do with each other. And the rain is not known.']] },
    { q: 'What does the curve look like if all flights are late by the same number of minutes?', opts: [['A straight line from 0 to 100%', '10% of the flights cause 10% of the delay, and so on.'], ['It jumps to 100% at once', 'That would be one single flight with all the delay.'], ['It is flat at 0', 'Then nobody would be late.']] },
    { q: `Flights before 11:00 cost ${fmt(bcost(MOR, BM), 0)} dollars per day, flights from 17:00 on ${fmt(bcost(EVE, BE), 0)}. For the morning flight, the parcel must stay one night in a warehouse at the airport. How much may this night cost at most? Whole dollars.`, num: Math.round(bcost(EVE, BE)) - Math.round(bcost(MOR, BM)), tol: 1, hint: 'Compare both options with their best buffer.', why: `$${fmt(bcost(EVE, BE), 0)} - ${fmt(bcost(MOR, BM), 0)} = ${Math.round(bcost(EVE, BE)) - Math.round(bcost(MOR, BM))}$ dollars. If the parcel is not ready on the evening before, the option does not exist at all.` }],
  essays: [
    { q: 'A bakery always orders the average demand of the last weeks. A missing bread costs 2 in profit, a bread left over costs 0.5. The owner says: "The average is fair, sometimes too much, sometimes too little." Explain in 70 to 130 words why this is expensive, and what to do.', min: 45, answer: R`<p>The average would be a good choice if both mistakes cost about the same. They do not. A missing bread costs four times as much as a bread left over. So it pays to have too much more often than too little.</p><p>How often? The bread should be enough on 2 / 2.5 = 80% of the days. Take the demand of the last weeks, sort it, and look for the value that is not exceeded on 8 of 10 days. Order this amount.</p><p>There will be more bread left over than today, and the owner will not like to see it. But the lost customers of today are invisible, and they cost more. One warning: we must use what customers asked for and not what we sold. On days when the shelf was empty, we have to estimate it.</p>`, points: ['The two mistakes have different prices', 'The share 80%, with the calculation', 'The 0.8-quantile, explained in simple words', 'Demand is not the same as sales'] },
    { q: 'A supplier writes: "We tested 500 bottles, all from the production of last Monday. The weight has a standard deviation of only 1 gram. The large sample proves our quality." Answer the supplier in 70 to 130 words.', min: 45, answer: R`<p>Thank you for the test. It shows that the production of last Monday was very even. It does not show how your production is over the year.</p><p>The 500 bottles were made by the same machine, on the same day, with the same material and the same team. If the machine was set 5 grams too low on that day, all 500 bottles would be wrong together, and the standard deviation would still be 1 gram. For our question, the test is closer to one observation than to 500.</p><p>Please send us a smaller test with a wider view: 5 bottles from each of 30 different days, with the day, the machine and the shift. That is only 150 bottles. Then we can see how much the days differ from each other, and this is what our customers will feel.</p>`, points: ['What the test does show', 'The bottles are not independent, with a reason', 'What the standard deviation cannot show: a mistake that all bottles share', 'A better plan: fewer bottles from more days'] },
    { q: `Your manager has read: "American has a mean delay of ${fmt(mean(OK.filter(r => r.airline === 'American').map(r => r.delay)), 0)} minutes, United has ${fmt(mean(OK.filter(r => r.airline === 'United').map(r => r.delay)), 0)}. Let us move all cargo to American." Answer in 80 to 140 words. Use the shares that you have calculated.`, min: 50, answer: R`<p>The difference is there, but it is not the lever that we are looking for. The airline explains only 3% of the differences between flights. The hour of departure explains 8%, and the day, mostly the weather, 29%.</p><p>We cannot choose the weather, but we can choose the hour. Flights before 11:00 are late much less often than flights in the evening, with either airline. So I would first move urgent cargo to the morning.</p><p>Before we leave United, I would like to check two things. Do the airlines fly at different hours? If United flies more in the evening, a part of the difference is only the timetable. And what does it cost to depend on a single airline? If American has a problem, we would have no second option. The data are from one month only, so I would also look at a winter month.</p>`, points: ['The airline explains little, with the number', 'The hour is known in advance and explains more', 'The two airlines may fly at different hours', 'A disadvantage of having only one airline, or the limits of one month'] },
    { q: 'Write a recommendation to the head of transport in 90 to 150 words: which flight, which buffer, what it costs, and what could make you wrong.', min: 55, answer: R`<p>I recommend that urgent parcels to Chicago fly before 11:00, with the truck ready at the scheduled arrival. A day then costs about ${fmt(bcost(MOR, BM), 0)} dollars for waiting and special trips. The evening flight costs about ${fmt(bcost(EVE, BE), 0)} dollars, even with its best buffer of about ${BE} minutes. So the morning is better as long as the extra night in New York costs less than about ${Math.round(bcost(EVE, BE)) - Math.round(bcost(MOR, BM))} dollars.</p><p>About one parcel in five will still miss the truck in the morning. That is planned. More buffer would cost more than it saves.</p><p>What could make me wrong: I used one summer month from 2013. Winter may be different. I assumed ${M} dollars for a special trip. If a late parcel stops a factory, it costs much more, and the buffer must be longer. I suggest that we start with one customer, write down every arrival for eight weeks, and then calculate again.</p>`, points: ['A clear choice with flight and buffer', 'The cost of both options', 'The highest price for the night in the warehouse', 'It says openly that some parcels will be late', 'At least two reasons for doubt, and a next step'] }],
  runs: [
    { files: 1, task: 'Run it first. Then set <code>within15</code> to the share of the arrived flights that were at most 15 minutes late, and <code>promise</code> to the delay that 80% of the arrived flights do not exceed.', start: IMP + R`print(flights.head(3))
print(len(flights), "rows,", flights["delay"].isna().sum(), "without a delay")

delay = flights["delay"].dropna()
print("mean  ", round(delay.mean(), 1))
print("median", delay.median())
print("std   ", round(delay.std(), 1))

within15 = 
promise = 
print(within15, promise)`, check: R`
assert abs(within15 - ${share(x => x <= 15)}) < .001, "Compare the column with 15. This gives True and False. The mean of True and False is a share. Use delay, without the empty cells."
assert abs(promise - ${q(LT, .8)}) < .01, "Use the quantile function with 0.8."`, hint: '<code>(delay <= 15).mean()</code> and <code>delay.quantile(0.8)</code>', answer: IMP + R`print(flights.head(3))
print(len(flights), "rows,", flights["delay"].isna().sum(), "without a delay")

delay = flights["delay"].dropna()
print("mean  ", round(delay.mean(), 1))
print("median", delay.median())
print("std   ", round(delay.std(), 1))

within15 = (delay <= 15).mean()
promise = delay.quantile(0.8)
print(within15, promise)`, done: 'pandas leaves out empty cells without a warning. That is convenient, and it is also how the canceled flights disappear from your report.' },
    { files: 1, task: 'Make a table <code>t</code> with one row per airline and the columns <code>flights</code> (all rows), <code>median</code>, <code>q90</code> (0.9-quantile) and <code>missing</code> (the share of flights without a delay).', start: IMP + R`g = flights.groupby("airline")["delay"]
t = pd.DataFrame({
    "flights": g.size(),
    "median": g.median(),

})
print(t.round(3))`, check: R`
assert "q90" in t.columns and "missing" in t.columns, "The table needs the columns q90 and missing."
assert abs(t.loc["United", "q90"] - ${q(FL.filter(r => r.airline === 'United' && r.delay !== null).map(r => r.delay), .9)}) < .01, "q90: g.quantile(0.9)"
assert abs(t.loc["United", "missing"] - ${FL.filter(r => r.airline === 'United' && r.delay === null).length / FL.filter(r => r.airline === 'United').length}) < .0005, "missing: size() counts all rows, count() counts only filled cells. The share is 1 - count / size."
assert len(t) == 2, "There should be two rows."`, hint: '<code>"q90": g.quantile(0.9)</code> and <code>"missing": 1 - g.count() / g.size()</code>', answer: IMP + R`g = flights.groupby("airline")["delay"]
t = pd.DataFrame({
    "flights": g.size(),
    "median": g.median(),
    "q90": g.quantile(0.9),
    "missing": 1 - g.count() / g.size(),
})
print(t.round(3))`, done: 'United looks worse in every column. Before you change the airline, remember lesson D2: perhaps the two fly at different hours, or on different days. Part 6 goes on from here.' },
    { files: 1, task: `Milk: a carton left over costs <code>h = 1</code>, a missing one <code>b = 4</code>. Write <code>cost(Q)</code>, the mean cost per day over the 28 days. Then find the best whole number <code>best</code> from 0 to 40.`, start: R`import pandas as pd

daily = pd.read_csv("daily.csv")
asked = daily[daily["sku"] == "M01"]["asked"]
h, b = 1, 4

def cost(Q):
    over = (Q - asked).clip(lower=0)
    miss = 
    return 

best = min(range(41), key=cost)
print("best order   ", best, "cost", round(cost(best), 2))
print("order the mean", round(asked.mean()), "cost", round(cost(round(asked.mean())), 2))
print("0.8-quantile ", asked.quantile(0.8))`, check: R`
assert abs(cost(10) - ${plain(MB.K(10) / 28, 6)}) < .001, "cost(10) should be ${plain(MB.K(10) / 28, 2)}. Missing units: (asked - Q).clip(lower=0). Then the mean of h * over + b * miss."
assert cost(best) <= min(cost(q) for q in range(41)) + 1e-9, "best should have the lowest cost of all."`, hint: '<code>miss = (asked - Q).clip(lower=0)</code> and <code>return (h * over + b * miss).mean()</code>', answer: R`import pandas as pd

daily = pd.read_csv("daily.csv")
asked = daily[daily["sku"] == "M01"]["asked"]
h, b = 1, 4

def cost(Q):
    over = (Q - asked).clip(lower=0)
    miss = (asked - Q).clip(lower=0)
    return (h * over + b * miss).mean()

best = min(range(41), key=cost)
print("best order   ", best, "cost", round(cost(best), 2))
print("order the mean", round(asked.mean()), "cost", round(cost(round(asked.mean())), 2))
print("0.8-quantile ", asked.quantile(0.8))`, done: 'The search and the quantile agree. <code>clip(lower=0)</code> is the $(x)^+$ of lesson T1.' },
    { task: 'The population is 2, 4, 9. Calculate the variance of all nine samples of size 2 in both ways, and set <code>with_n</code> and <code>with_n1</code> to the two averages.', start: R`import numpy as np

population = [2, 4, 9]
samples = [(a, b) for a in population for b in population]
print(len(samples), samples)

with_n = np.mean([np.var(s) for s in samples])
with_n1 = 

print(np.var(population), with_n, with_n1)`, check: R`
assert abs(with_n - 13/3) < 1e-6, "Leave with_n as it is."
assert abs(with_n1 - 26/3) < 1e-6, "np.var(s, ddof=1) divides by n - 1."`, hint: 'The same line, but with <code>np.var(s, ddof=1)</code>.', answer: R`import numpy as np

population = [2, 4, 9]
samples = [(a, b) for a in population for b in population]
print(len(samples), samples)

with_n = np.mean([np.var(s) for s in samples])
with_n1 = np.mean([np.var(s, ddof=1) for s in samples])

print(np.var(population), with_n, with_n1)`, done: 'Change the population to any numbers you like. The last value always equals the first. That is what "right on average" means.' },
    { files: 1, task: 'Write <code>explained(groups)</code>: the part between the groups divided by the total. Then look at the nonsense groups.', start: IMP + R`import numpy as np

d = flights.dropna(subset=["delay"]).copy()
mean = d["delay"].mean()
total = ((d["delay"] - mean) ** 2).sum()

def explained(groups):
    g = d.groupby(groups)["delay"]
    between = 
    return between / total

rng = np.random.default_rng(1)
d["nonsense"] = rng.integers(1, 31, len(d))

for column in ["airline", "hour", "day", "nonsense"]:
    print(column, round(explained(column), 3))`, check: R`
assert abs(explained("day") - ${SH.day.toFixed(8)}) < .0005, "For each group: size times (group mean - mean) squared. Then add: (g.size() * (g.mean() - mean) ** 2).sum()"
assert abs(explained("airline") - ${SH.airline.toFixed(8)}) < .0005, "The function should work for every column."`, hint: '<code>(g.size() * (g.mean() - mean) ** 2).sum()</code>', answer: IMP + R`import numpy as np

d = flights.dropna(subset=["delay"]).copy()
mean = d["delay"].mean()
total = ((d["delay"] - mean) ** 2).sum()

def explained(groups):
    g = d.groupby(groups)["delay"]
    between = (g.size() * (g.mean() - mean) ** 2).sum()
    return between / total

rng = np.random.default_rng(1)
d["nonsense"] = rng.integers(1, 31, len(d))

for column in ["airline", "hour", "day", "nonsense"]:
    print(column, round(explained(column), 3))`, done: 'Change the seed from 1 to 2, 3, 4. The nonsense explains a few percent every time. Then try 300 groups in place of 30.' },
    { files: 1, task: 'Give the missing flights the delay infinity. Set <code>keeps</code> to the share of <b>all</b> flights that are at most 60 minutes late, and <code>need90</code> to the smallest delay that covers at least 90% of all flights.', start: IMP + R`import numpy as np

all_delays = flights["delay"].fillna(np.inf)
keeps = 

ordered = sorted(all_delays)
n = len(ordered)
position = int(np.ceil(0.9 * n)) - 1     # positions start at 0
need90 = 

print(round(keeps, 3), need90)`, check: R`
assert abs(keeps - ${FL.filter(r => r.delay !== null && r.delay <= 60).length / FL.length}) < .0005, "Compare all_delays with 60 and take the mean. Infinity is not <= 60, so the missing flights count as late."
assert need90 == ${inf(lateOf(() => 1), .9)}, "Take the value of ordered at this position."`, hint: '<code>(all_delays <= 60).mean()</code> and <code>ordered[position]</code>', answer: IMP + R`import numpy as np

all_delays = flights["delay"].fillna(np.inf)
keeps = (all_delays <= 60).mean()

ordered = sorted(all_delays)
n = len(ordered)
position = int(np.ceil(0.9 * n)) - 1     # positions start at 0
need90 = ordered[position]

print(round(keeps, 3), need90)`, done: `Without the missing flights you would have promised ${inf(LT, .9)} minutes. One line of code, <code>dropna()</code>, was worth ${inf(lateOf(() => 1), .9) - inf(LT, .9)} minutes.` }],
  drills: [
    { s: 'Mean from groups', make: r => { const a = r.int(5, 30), b = r.int(5, 30), n = r.int(2, 9), m = r.int(10, 40), v = (n * a + m * b) / (n + m); return { q: `On ${n} weekend days a shop sold ${a} units a day on average. On ${m} working days it sold ${b} a day. What is the mean per day over all days? Two decimals.`, num: v, tol: .011, hint: 'Go back to the totals. The two means do not count the same.', steps: [`Totals: $${n} \\times ${a} = ${n * a}$ and $${m} \\times ${b} = ${m * b}$`, `$${n * a + m * b} / ${n + m} = ${plain(v, 2)}$`] }; } },
    { s: 'Median', make: r => { const n = r.pick([6, 7, 8, 9]), a = some(r, n, 2, 60), v = q(a, .5), s = sorted(a); return { q: `What is the median of ${a.join(', ')}?`, num: v, tol: .01, hint: n % 2 ? 'Sort first. Then take the value in the middle.' : 'Sort first. With an even number, take the mean of the two values in the middle.', steps: [`Sorted: ${s.join(', ')}`, n % 2 ? `The middle one is ${v}.` : `$(${s[n / 2 - 1]} + ${s[n / 2]})/2 = ${plain(v, 1)}$`] }; } },
    { s: 'The missing value', make: r => { const n = r.int(4, 6), m = r.int(10, 40), a = some(r, n - 1, m - 8, m + 8), v = n * m - sum(a); return { q: `The mean of ${n} numbers is ${m}. ${n - 1} of them are ${a.join(', ')}. What is the last one?`, num: v, tol: .01, hint: 'The mean gives you the sum of all numbers.', steps: [`Sum of all: $${n} \\times ${m} = ${n * m}$`, `Sum of the known ones: ${sum(a)}`, `$${n * m} - ${sum(a)} = ${plain(v)}$`] }; } },
    { s: 'One more day', make: r => { const n = r.int(9, 40), m = r.int(10, 60), x = m + r.int(5, 60) * r.pick([-1, 1]), y = Math.max(0, x), v = (n * m + y) / (n + 1); return { q: `Over ${n} days the mean demand is ${m}. On the next day it is ${y}. What is the new mean? Two decimals.`, num: v, tol: .011, hint: `The new mean moves by $\\frac{1}{${n + 1}}$ of the way to the new value.`, steps: [`$(${n} \\times ${m} + ${y}) / ${n + 1} = ${n * m + y} / ${n + 1}$`, `$= ${plain(v, 2)}$`] }; } },
    { s: 'A wrong entry', make: r => { const n = r.int(8, 25), t = r.int(12, 48), w = t * 10, m = r.int(60, 90), v = m - (w - t) / n; return { q: `The mean of ${n} values is ${m}. Then you find a typing mistake: one ${t} was entered as ${w}. What is the correct mean? Two decimals.`, num: v, tol: .011, hint: 'By how much is the sum too large?', steps: [`The sum is too large by $${w} - ${t} = ${w - t}$.`, `The mean is too large by $${w - t}/${n} = ${plain((w - t) / n, 3)}$.`, `$${m} - ${plain((w - t) / n, 3)} = ${plain(v, 2)}$`] }; } },
    { s: 'Two warehouses, one mean', make: r => { const a = r.int(2, 6), b = r.int(7, 15), t = r.int(1, 4), n = r.int(4, 20) * 10, goal = a + (b - a) * t / 5, v = n * (goal - a) / (b - goal); return { q: `Warehouse A sends ${n} parcels a day and needs ${a} days on average. Warehouse B needs ${b} days on average. How many parcels a day may B send at most, if the mean of all parcels should be ${plain(goal, 1)} days? One decimal.`, num: v, tol: .06, hint: `Let $x$ be the parcels of B: $(${n} \\times ${a} + ${b}x)/(${n} + x) = ${plain(goal, 1)}$.`, steps: [`$${n * a} + ${b}x = ${plain(goal * n, 1)} + ${plain(goal, 1)}x$`, `$${plain(b - goal, 1)}x = ${plain(goal * n - n * a, 1)}$`, `$x = ${plain(v, 1)}$`] }; } },
    { s: 'Variance by hand', make: r => { const n = r.pick([4, 5]), m = r.int(8, 30); let a; do { a = some(r, n - 1, -5, 5); a.push(-sum(a)); } while (Math.abs(a[n - 1]) > 9 || a.every(x => !x)); const b = a.map(x => x + m), v = sum(a.map(x => x * x)) / n; return { q: `What is the variance $\\sigma^2$ of ${b.join(', ')}? Divide by $n$. Two decimals.`, num: v, tol: .011, hint: 'Mean, deviations, squares, mean of the squares.', steps: [`Mean: ${m}`, `Deviations: ${a.join(', ')}`, `Squares: ${a.map(x => x * x).join(', ')}`, `$${sum(a.map(x => x * x))}/${n} = ${plain(v, 2)}$`] }; } },
    { s: 'From three saved numbers', make: r => { const n = r.int(8, 60), m = r.int(8, 50), s = r.int(2, Math.floor(m * .7)), S = n * m, Q = n * (m * m + s * s), k = r.int(0, 1), v = k ? Math.sqrt(n * s * s / (n - 1)) : s; return { q: `A system saved $n = ${n}$, $\\sum x = ${S}$ and $\\sum x^2 = ${Q}$. What is the ${k ? 'sample standard deviation $s$ (divide by $n - 1$)' : 'standard deviation $\\sigma$ (divide by $n$)'}? Two decimals.`, num: v, tol: .011, hint: '$\\sum (x_i - \\bar{x})^2 = \\sum x_i^2 - n\\bar{x}^2$', steps: [`Mean: $${S}/${n} = ${m}$`, `$${Q} - ${n} \\times ${m}^2 = ${n * s * s}$`, `$\\sqrt{${n * s * s}/${k ? n - 1 : n}} = ${plain(v, 2)}$`] }; } },
    { s: 'A new unit', make: r => { const m = r.int(10, 60), s = r.int(2, 9), a = r.int(20, 200), b = r.int(3, 25), k = r.int(0, 2); return { q: `Orders per day have the mean ${m} and the standard deviation ${s}. The cost of a day is $${a} + ${b}x$ for $x$ orders. What is the ${['mean', 'standard deviation', 'variance'][k]} of the cost?`, num: [a + b * m, b * s, (b * s) ** 2][k], tol: .1, hint: ['$\\bar{y} = a + b\\bar{x}$', 'The fixed part does not change the spread.', 'First the standard deviation, then the square.'][k], steps: [[`$${a} + ${b} \\times ${m} = ${a + b * m}$`], [`$${b} \\times ${s} = ${b * s}$`], [`Standard deviation: $${b} \\times ${s} = ${b * s}$`, `$${b * s}^2 = ${(b * s) ** 2}$`]][k] }; } },
    { s: 'z-score', make: r => { const m = r.int(30, 90), s = r.int(3, 15), z = r.pick([-2.5, -2, -1.5, 1.5, 2, 2.5, 3]), k = r.int(0, 1), x = m + z * s; return k ? { q: `Demand has the mean ${m} and the standard deviation ${s}. Which demand has the z-score ${plain(z, 1)}? One decimal.`, num: x, tol: .06, hint: '$x = \\bar{x} + z\\sigma$', steps: [`$${m} + (${plain(z, 1)}) \\times ${s} = ${plain(x, 1)}$`] } : { q: `Demand has the mean ${m} and the standard deviation ${s}. Today it is ${plain(x, x % 1 ? 1 : 0)}. What is the z-score? One decimal.`, num: z, tol: .06, hint: '$z = (x - \\bar{x})/\\sigma$', steps: [`$(${plain(x, x % 1 ? 1 : 0)} - ${m})/${s} = ${plain(z, 1)}$`] }; } },
    { s: 'Coefficient of variation', make: r => { const m = r.int(4, 80), c = r.int(15, 95) / 100, s = +(m * c).toFixed(1), d = r.int(5, 25), k = r.int(0, 1), v = k ? s / (m + d) : s / m; return { q: `A product sells ${m} a day with a standard deviation of ${plain(s, 1)}.${k ? ` A new contract adds exactly ${d} units every day.` : ''} What is the ${k ? 'new ' : ''}coefficient of variation? Two decimals.`, num: v, tol: .0051, hint: k ? 'Shifting changes the mean, but not the standard deviation.' : 'Standard deviation divided by the mean.', steps: k ? [`New mean: ${m + d}. The standard deviation stays ${plain(s, 1)}.`, `$${plain(s, 1)}/${m + d} = ${plain(v, 2)}$`] : [`$${plain(s, 1)}/${m} = ${plain(v, 2)}$`] }; } },
    { s: 'From days to the cost of a month', make: r => { const m = r.int(20, 90), c = r.int(10, 40) / 100, s = +(m * c).toFixed(1), F = r.int(5, 30) * 10, u = r.int(2, 9), k = r.int(0, 1), my = F + u * m, v = k ? u * s / my : 30 * my; return { q: `Orders per day have the mean ${m} and the standard deviation ${plain(s, 1)}. A day costs ${F} plus ${u} per order. ${k ? 'What is the coefficient of variation of the daily cost? Three decimals.' : 'What do 30 days cost on average?'}`, num: v, tol: k ? .0006 : .5, hint: k ? 'Mean and standard deviation of the cost first. The fixed part has no spread.' : 'The mean of a day times 30.', steps: k ? [`Mean cost: $${F} + ${u} \\times ${m} = ${my}$`, `Standard deviation: $${u} \\times ${plain(s, 1)} = ${plain(u * s, 1)}$`, `$${plain(u * s, 1)}/${my} = ${plain(v, 3)}$`] : [`Mean cost: $${F} + ${u} \\times ${m} = ${my}$`, `$30 \\times ${my} = ${v}$`] }; } },
    { s: 'Update a standard deviation', make: r => { const n = r.int(4, 12), m = r.int(8, 25), s = r.int(2, 6), x = m + r.int(2, 14), S = n * m + x, Q = n * (m * m + s * s) + x * x, v = Math.sqrt(Q / (n + 1) - (S / (n + 1)) ** 2); return { q: `${n} days have the mean ${m} and the standard deviation $\\sigma = ${s}$ (divided by $n$). One more day has the value ${x}. What is $\\sigma$ of all ${n + 1} days? Two decimals.`, num: v, tol: .011, hint: '$\\sum x^2 = n(\\sigma^2 + \\bar{x}^2)$. Then add the new value to both sums.', steps: [`Old sums: $\\sum x = ${n * m}$, $\\sum x^2 = ${n} \\times (${s * s} + ${m * m}) = ${n * (m * m + s * s)}$`, `New sums: ${S} and ${Q}`, `$\\sigma^2 = ${Q}/${n + 1} - (${S}/${n + 1})^2 = ${plain(v * v, 4)}$`, `$\\sigma = ${plain(v, 2)}$`] }; } },
    { s: 'Quantile by hand', make: r => { const n = r.pick([6, 9, 11, 12]), a = some(r, n, 1, 60), p = r.pick([.25, .75, .8, .9]), s = sorted(a), h = (n - 1) * p, i = Math.floor(h + 1e-9), v = q(a, p); return { q: `What is the ${p}-quantile of ${a.join(', ')}? Use the rule $h = (n - 1)\\,p$. Two decimals.`, num: v, tol: .011, hint: 'Sort. Count the positions from 0. Go the last part of the way between two values.', steps: [`Sorted: ${s.join(', ')}`, `$h = ${n - 1} \\times ${p} = ${plain(h, 2)}$`, h - i > 1e-9 ? `$${s[i]} + ${plain(h - i, 2)} \\times (${s[i + 1]} - ${s[i]}) = ${plain(v, 2)}$` : `Position ${i} holds ${plain(v, 2)}.`] }; } },
    { s: 'The limit for outliers', make: r => { const a = r.int(5, 60), d = r.int(4, 40), k = r.int(0, 1), v = k ? a + d + 1.5 * d : a - 1.5 * d; return { q: `The quartiles are $Q_1 = ${a}$ and $Q_3 = ${a + d}$. What is the ${k ? 'upper' : 'lower'} limit of the 1.5 × IQR rule?`, num: v, tol: .01, hint: k ? '$Q_3 + 1.5 \\times IQR$' : '$Q_1 - 1.5 \\times IQR$. It may be negative.', steps: [`$IQR = ${a + d} - ${a} = ${d}$`, k ? `$${a + d} + 1.5 \\times ${d} = ${plain(v, 1)}$` : `$${a} - 1.5 \\times ${d} = ${plain(v, 1)}$`] }; } },
    { s: 'How often is the promise kept?', make: r => { const n = r.pick([10, 12, 15, 20]), a = some(r, n, 1, 14), T = r.int(5, 11), k = a.filter(x => x <= T).length; return { q: `Delivery times in days: ${a.join(', ')}. The promise is "within ${T} days". In how many percent of the cases was it kept? One decimal.`, num: k / n * 100, tol: .06, hint: `Count the values that are ${T} or less.`, steps: [`${k} of ${n} are ${T} or less.`, `$${k}/${n} = ${plain(k / n * 100, 1)}\\%$`] }; } },
    { s: 'Noise and bias', make: r => { const m = r.int(20, 80), s = r.int(2, 12), d = r.int(2, 12) * r.pick([-1, 1]), k = r.int(0, 1), v = s * s + d * d; return k ? { q: `The demand has the standard deviation ${s}. A constant forecast has a mean squared error of ${v} and is too ${d > 0 ? 'high' : 'low'} on average. By how much?`, num: Math.abs(d), tol: .01, hint: 'Mean squared error = variance + bias².', steps: [`$${v} - ${s}^2 = ${d * d}$`, `$\\sqrt{${d * d}} = ${Math.abs(d)}$`] } : { q: `The demand has the mean ${m} and the standard deviation ${s} (divided by $n$). Somebody forecasts ${m + d} every day. What is the mean of the squared errors?`, num: v, tol: .1, hint: 'Variance + (distance from the mean)².', steps: [`$${s}^2 + ${Math.abs(d)}^2 = ${s * s} + ${d * d} = ${v}$`] }; } },
    { s: 'Best order for uneven costs', make: r => { const h = r.int(1, 5), b = h * r.pick([1, 1.5, 4, 9]), F = b / (b + h), n = 10, a = sorted(some(r, n, 5, 60)), i = Math.ceil(F * n - 1e-9) - 1, K = v => sum(a.map(x => h * plus(v - x) + b * plus(x - v))), v = a[i]; return { q: `Demand on ten days, sorted: ${a.join(', ')}. A unit left over costs ${h}, a missing unit costs ${plain(b, b % 1 ? 1 : 0)}. What is the smallest order that is enough on at least the best share of the days?`, num: v, tol: .1, hint: `The best share is $\\frac{b}{b + h}$. Count from the left.`, steps: [`$${plain(b, b % 1 ? 1 : 0)}/(${plain(b, b % 1 ? 1 : 0)} + ${h}) = ${plain(F, 2)}$`, `${plain(F * n)} of 10 days: the value number ${i + 1} is ${v}.`] }; } },
    { s: 'From n to n − 1', make: r => { const n = r.int(4, 20), S = r.int(20, 400), k = r.int(0, 1), p = S / n, t = S / (n - 1); return k ? { q: `numpy says that the variance of ${n} values is ${plain(p, 4)} (divided by $n$). What does pandas say? Two decimals.`, num: t, tol: .011, hint: `Multiply by $\\frac{n}{n - 1}$.`, steps: [`$${plain(p, 4)} \\times ${n}/${n - 1} = ${plain(t, 2)}$`] } : { q: `For ${n} values, $\\sum (x_i - \\bar{x})^2 = ${S}$. What is the sample standard deviation $s$? Two decimals.`, num: Math.sqrt(t), tol: .011, hint: 'Divide by $n - 1$, then take the root.', steps: [`$${S}/${n - 1} = ${plain(t, 4)}$`, `$\\sqrt{${plain(t, 4)}} = ${plain(Math.sqrt(t), 2)}$`] }; } },
    { s: 'Variance from pairs', make: r => { const a = some(r, 4, 1, 15), p = []; for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) p.push((a[i] - a[j]) ** 2); const S = sum(p), v = S / 12; return { q: `Four values have the squared differences ${p.join(', ')} for their six pairs. What is $s^2$ (with $n - 1$)? Two decimals.`, num: v, tol: .011, hint: 'The sum over the pairs is $n \\sum (x_i - \\bar{x})^2$.', steps: [`Sum over the pairs: ${S}`, `$\\sum (x_i - \\bar{x})^2 = ${S}/4 = ${plain(S / 4, 2)}$`, `$s^2 = ${plain(S / 4, 2)}/3 = ${plain(v, 2)}$`] }; } },
    { s: 'Join two reports', make: r => { const n = r.int(4, 20), m = r.int(4, 20), a = r.int(10, 40), b = a + r.int(3, 20), s = r.int(1, 8), t = r.int(1, 8), M_ = (n * a + m * b) / (n + m), v = (n * s * s + m * t * t + n * (a - M_) ** 2 + m * (b - M_) ** 2) / (n + m); return { q: `Store 1: ${n} days, mean ${a}, standard deviation ${s}. Store 2: ${m} days, mean ${b}, standard deviation ${t}. (Both divided by $n$.) What is the <b>variance</b> of all ${n + m} days together? Two decimals.`, num: v, tol: .02, hint: 'Within: $\\sum n_g \\sigma_g^2$. Between: $\\sum n_g (\\bar{x}_g - \\bar{x})^2$. Add, and divide by all days.', steps: [`Total mean: $${n * a + m * b}/${n + m} = ${plain(M_, 4)}$`, `Within: $${n} \\times ${s * s} + ${m} \\times ${t * t} = ${n * s * s + m * t * t}$`, `Between: ${plain(n * (a - M_) ** 2 + m * (b - M_) ** 2, 3)}`, `$(${n * s * s + m * t * t} + ${plain(n * (a - M_) ** 2 + m * (b - M_) ** 2, 3)})/${n + m} = ${plain(v, 2)}$`] }; } },
    { s: 'Share explained by groups', make: r => { const a = some(r, 3, 2, 15), b = some(r, 3, 12, 30), all = [...a, ...b], mt = mean(all), W = ss(a) + ss(b), T = ss(all), v = (1 - W / T) * 100; return { q: `Group 1: ${a.join(', ')}. Group 2: ${b.join(', ')}. Which share of the variance lies between the groups? Percent, one decimal.`, num: v, tol: .11, hint: 'Total sum of squares, and the sum of squares inside each group.', steps: [`Means: ${plain(mean(a), 3)} and ${plain(mean(b), 3)}, total ${plain(mt, 3)}`, `Within: $${plain(ss(a), 2)} + ${plain(ss(b), 2)} = ${plain(W, 2)}$`, `Total: ${plain(T, 2)}`, `$1 - ${plain(W, 2)}/${plain(T, 2)} = ${plain(v, 1)}\\%$`] }; } },
    { s: 'How much do the worst ones cause?', make: r => { const a = sorted([...some(r, 6, 0, 10), ...some(r, 2, 8, 30), ...some(r, 2, 30, 120)]).reverse(), k = r.int(1, 3), S = sum(a), v = sum(a.slice(0, k)) / S * 100; return { q: `Ten deliveries were late by ${a.join(', ')} minutes. Which share of all late minutes comes from the worst ${k * 10}%? Percent, one decimal.`, num: v, tol: .06, hint: `The worst ${k * 10}% ${k > 1 ? `are ${k} deliveries` : 'is one delivery'}.`, steps: [`All minutes: ${S}`, `The worst: ${a.slice(0, k).join(' + ')} = ${sum(a.slice(0, k))}`, `$${sum(a.slice(0, k))}/${S} = ${plain(v, 1)}\\%$`] }; } },
    { s: 'Compare two buffers', make: r => { const n = 20, a = sorted([...some(r, 12, -10, 10), ...some(r, 5, 11, 45), ...some(r, 3, 46, 160)]), M_ = r.pick([200, 300, 400, 500]), x = r.int(1, 3) * 10, y = r.int(4, 8) * 10, K = B => B + M_ * a.filter(d => d > B).length / n, u = K(x), w = K(y); return { q: `Delays of ${n} flights, sorted: ${a.join(', ')}. One minute of buffer costs 1, a missed truck costs ${M_}. What does a day cost on average with the <b>better</b> of the two buffers ${x} and ${y}?`, num: Math.min(u, w), tol: .1, hint: `For each buffer: the buffer plus ${M_} times the share of flights that are later.`, steps: [`Buffer ${x}: ${a.filter(d => d > x).length} of ${n} are later, $${x} + ${M_} \\times ${plain(a.filter(d => d > x).length / n, 2)} = ${plain(u)}$`, `Buffer ${y}: ${a.filter(d => d > y).length} of ${n} are later, $${y} + ${M_} \\times ${plain(a.filter(d => d > y).length / n, 2)} = ${plain(w)}$`, `The better one costs ${plain(Math.min(u, w))}.`] }; } }],
  quiz: [
    { q: 'The mean delivery time is 6 days and the median is 3 days. What follows?', opts: [['A few deliveries are very slow', 'They pull the mean up. The median does not feel them.'], ['A few deliveries are very fast', 'They would pull the mean down, below the median.'], ['One of the two is wrong', 'Both can be right. They answer different questions.']] },
    { q: 'Demand is 5, 9, 4, 6. What is the standard deviation $\\sigma$? Divide by $n$. Two decimals.', num: Math.sqrt(3.5), tol: .011, hint: 'The mean is 6. The deviations are −1, 3, −2 and 0.', why: '$\\sqrt{(1 + 9 + 4 + 0)/4} = \\sqrt{3.5} = 1.87$.' },
    { q: 'All trucks arrive 30 minutes later than before, because of a road repair. What changes?', opts: [['The mean, but not the standard deviation', 'Shifting all values moves the middle and leaves the distances.'], ['Both', 'Look at one deviation: $(x + 30) - (\\bar{x} + 30)$.'], ['The standard deviation, but not the mean', 'It is the other way round.']] },
    { q: 'A product sells 40 a day with a standard deviation of 10. The price is 5, and a day has a fixed cost of 60. Profit is $5x - 60$. What is the coefficient of variation of the daily profit? Two decimals.', num: 50 / 140, tol: .0051, hint: 'Mean and standard deviation of the profit first.', why: 'Mean $200 - 60 = 140$, standard deviation 50, so $50/140 = 0.36$. The $CV$ of the demand was 0.25. The fixed cost makes the profit shakier.' },
    { q: 'You want to promise a delivery time and keep the promise in 19 of 20 cases. Which number do you need?', opts: [['The 0.95-quantile', '19 of 20 is 95%.'], ['The mean plus one standard deviation', 'This keeps no fixed share. It depends on the shape of the data.'], ['The 0.05-quantile', 'Only 1 of 20 deliveries is that fast.'], ['The median', 'It is kept in 10 of 20 cases.']] },
    { q: 'Sorted: 4, 6, 7, 11, 15, 21. What is the 0.75-quantile with $h = (n - 1)\\,p$?', num: 14, tol: .01, hint: '$h = 5 \\times 0.75 = 3.75$. Position 3 holds 11.', why: '$11 + 0.75 \\times (15 - 11) = 14$.' },
    { q: 'A data set has the mean 50, but no value between 45 and 55. How is this possible?', opts: [['The data have two groups, for example working days and weekends', 'Split them first. The mean of both describes neither.'], ['It is not possible. The mean must be one of the values', 'The mean of 0 and 100 is 50.'], ['The standard deviation must be zero', 'Then all values would be 50.']] },
    { q: 'Store 1 has 10 days with the mean 30. Store 2 has 30 days with the mean 50. What is the mean of all 40 days?', num: 45, tol: .01, hint: 'Total 300 and total 1,500.', why: '$1800/40 = 45$, not 40.' },
    { q: 'From lesson T2: which statement is always true?', opts: [['The mean of the squares is at least the square of the mean', '$x^2$ is convex. The difference is the variance, and that is never negative.'], ['The square of the mean is at least the mean of the squares', 'Try 0 and 2: the squares have the mean 2, and the square of the mean is 1.'], ['Both are equal', 'Only if all values are the same.']] },
    { q: 'A missing sandwich costs 6, a sandwich left over costs 2. You have the demand of the last 60 days. How many should you make?', opts: [['The 0.75-quantile of the demand', '$6/(6 + 2) = 0.75$. The sandwiches should be enough on three of four days.'], ['The mean of the demand', 'The mean would be right if errors counted by their square, the same on both sides.'], ['The 0.25-quantile of the demand', 'This would be right if a sandwich left over were the expensive mistake.']] },
    { q: 'A calculation shows: the variance within the groups is 60, the variance between the groups is 20 (both as a mean over all values). Which share do the groups explain, in percent?', num: 25, tol: .01, hint: 'Between, divided by the total.', why: '$20/(60 + 20) = 25\\%$.' },
    { q: 'You measure 200 parcels, all from the same truck. Why may this tell you little about parcels in general?', opts: [['They share the same day, driver and road, so they are not independent', 'You have many rows and only one or two pieces of information.'], ['200 is too few for any statement', '200 parcels from 200 trucks would be a very good sample.'], ['You must divide by $n - 1$ and not by $n$', 'With 200 values this changes almost nothing. It cannot repair a bad sample.']] }],
  handoff: ['t4', 'You can now describe what has happened. The next question is what may happen: how likely is it that the next flight is late, that two of ten boxes are damaged, or that an alarm is false? That is probability.'],
  figs: {
    two(b) { figure(b, 'Ten days, two products', 'Each bar is the demand of one day. Both products have the mean 20.'); let d = 22; const say = el('<p class="say" role="status"></p>'), half = (w, x0, a, name) => { const k = (w / 2 - 14) / 10, Y = v => 176 - v / 58 * 146; return `<text class="b" x="${x0}" y="16">${name}</text>${a.map((v, i) => `<rect x="${x0 + i * k}" y="${Y(Math.min(v, d))}" width="${k - 3}" height="${176 - Y(Math.min(v, d))}" rx="3" fill="var(--teal)" data-k="${name}${i}"/>${v > d ? `<rect x="${x0 + i * k}" y="${Y(v)}" width="${k - 3}" height="${Y(d) - Y(v)}" rx="3" fill="var(--hot)" data-k="${name}m${i}"/>` : ''}<text x="${x0 + i * k + k / 2 - 1.5}" y="194" text-anchor="middle"${k < 22 ? ' style="font-size:11px"' : ''}>${v}</text>`).join('')}<path data-k="${name}l" d="M${x0} ${Y(d)}H${x0 + 10 * k - 3}" stroke="var(--ink)" stroke-width="2" stroke-dasharray="5 4"/>`; }, draw = plot(b, 200, w => half(w, 0, CALM, 'Calm') + half(w, w / 2 + 12, WILD, 'Wild'), 'Demand of two products on ten days'); b.append(legend([['Served', 'var(--teal)'], ['Missing', 'var(--hot)']])); const miss = a => sum(a.map(x => Math.max(0, x - d))), over = a => sum(a.map(x => Math.max(0, d - x))), go = () => { draw(); say.innerHTML = `Deliver ${d} every day. Calm: ${miss(CALM)} missing, ${over(CALM)} left over. <b>Wild: ${miss(WILD)} missing, ${over(WILD)} left over.</b>`; }; controls(b, range('Delivery per day', { min: 10, max: 56, value: d }, v => { d = v; go(); })); b.append(say); go(); },
    hist(b) { figure(b, `${LT.length} flights from New York to Chicago, June 2013`, 'Minutes late on arrival. Flights above 240 minutes are counted in the last bar.'); let k = 10; const say = el('<p class="say"></p>'), draw = plot(b, 260, w => { const lo = -60, hi = 260, X = v => 34 + (v - lo) / (hi - lo) * (w - 44), n = Math.ceil((hi - lo) / k), c = Array(n).fill(0); LT.forEach(v => c[Math.min(n - 1, Math.floor((Math.min(v, 245) - lo) / k))]++); const top = Math.max(...c), Y = v => 222 - v / top * 200; return c.map((v, i) => v ? `<rect x="${X(lo + i * k) + .5}" y="${Y(v)}" width="${Math.max(1, X(Math.min(hi, lo + (i + 1) * k)) - X(lo + i * k) - 1)}" height="${222 - Y(v)}" fill="var(--teal)"/>` : '').join('') + [[q(LT, .5), 'median', 'var(--navy)', 'end', -6], [mean(LT), 'mean', 'var(--hot)', 'start', 6]].map(([v, t, col, an, dx]) => `<path d="M${X(v)} 4V222" stroke="${col}" stroke-width="2.5"/><text class="b" x="${X(v) + dx}" y="16" text-anchor="${an}">${t} ${fmt(v)}</text>`).join('') + `<path d="M34 222H${w - 10}" stroke="var(--line)"/>` + [-60, 0, 60, 120, 180, 240].map(v => `<text x="${X(v)}" y="244" text-anchor="middle">${v}</text>`).join(''); }, 'Histogram of arrival delays'); const go = () => { draw(); say.textContent = k <= 4 ? 'Too narrow. You see accidents, not the shape.' : k >= 40 ? 'Too wide. The early flights and the flights on time are in one bar.' : 'The peak is left of zero, and a long tail goes to the right.'; }; controls(b, seg('Bin width in minutes', [2, 5, 10, 20, 40, 60].map(v => [v, String(v)]), k, v => { k = +v; go(); })); b.append(say); go(); },
    balance(b) { figure(b, 'Where is the balance?', 'Seven values on a plank. Move the last one.'); let x = 14; const base = [4, 5, 7, 8, 9, 11], say = el('<p class="say"></p>'), draw = plot(b, 170, w => { const X = v => 14 + v / 60 * (w - 28), a = [...base, x], m = mean(a), md = q(a, .5); return `<path d="M${X(0)} 92H${X(60)}" stroke="var(--ink)" stroke-width="5" stroke-linecap="round"/>${base.map(v => `<circle cx="${X(v)}" cy="78" r="${Math.min(9, w / 75)}" fill="var(--teal)"/>`).join('')}<circle data-k="x" cx="${X(x)}" cy="78" r="${Math.min(9, w / 75)}" fill="var(--hot)"/><path data-k="m" d="M${X(m)} 96l12 22h-24z" fill="var(--navy)"/><text class="b" data-k="mt" x="${X(m)}" y="138" text-anchor="${m > 9 ? 'start' : 'middle'}">mean ${fmt(m, 1)}</text><path data-k="d" d="M${X(md)} 60V36" stroke="var(--blue)" stroke-width="3"/><text class="b" x="${X(md)}" y="28" text-anchor="middle">median ${md}</text>${[0, 20, 40, 60].map(v => `<text x="${X(v)}" y="164" text-anchor="${v ? v === 60 ? 'end' : 'middle' : 'start'}">${v}</text>`).join('')}`; }, 'Plank with weights, mean and median'), go = () => { draw(); const a = [...base, x], m = mean(a), l = sum(a.filter(v => v < m).map(v => m - v)); say.innerHTML = `Distances on the left of the mean: ${fmt(l, 1)}. On the right: ${fmt(l, 1)}. The median ${x >= 8 ? 'has not moved' : 'moves only when a value passes it'}.`; }; controls(b, range('Last value', { min: 0, max: 60, value: x }, v => { x = v; go(); })); b.append(say); go(); },
    cvs(b) { figure(b, 'Eight products of the store', '28 days of demand.'); let k = 's'; const o = el('<div></div>'), go = () => flow(o, hbars([...ASK].sort((x, y) => y[k] - x[k]).map(x => [x.p.name, x[k], k === 'cv' ? 'hot' : 'teal', x.p.sku]), Math.max(...ASK.map(x => x[k])) * 1.12, k === 'cv' ? 2 : 1, '')); b.append(o); controls(b, seg('Sort by', [['s', 'Standard deviation'], ['cv', 'Coefficient of variation']], k, v => { k = v; go(); })); go(); },
    promise(b) { figure(b, 'Share of flights that keep the promise', 'Real flights. The curve counts how many are at most this late.'); let t = 30; const say = el('<p class="say"></p>'), S = sorted(LT), at = v => LT.filter(x => x <= v).length / LT.length, draw = plot(b, 260, w => { const X = v => 44 + (v + 60) / 300 * (w - 56), Y = v => 222 - v * 206, pts = Array.from({ length: 101 }, (_, i) => -60 + i * 3).map(v => [X(v), Y(at(v))]); return [0, .25, .5, .75, 1].map(v => `<path d="M44 ${Y(v)}H${w - 12}" stroke="var(--line)"/><text x="38" y="${Y(v) + 5}" text-anchor="end">${v * 100}%</text>`).join('') + `<path d="${line(pts)}" fill="none" stroke="var(--teal)" stroke-width="4"/><path data-k="v" d="M${X(t)} 222V${Y(at(t))}H44" fill="none" stroke="var(--hot)" stroke-width="2" stroke-dasharray="5 4"/><circle data-k="c" cx="${X(t)}" cy="${Y(at(t))}" r="8" fill="var(--hot)"/>` + [-60, 0, 60, 120, 180, 240].map(v => `<text x="${X(v)}" y="246" text-anchor="middle">${v}</text>`).join(''); }, 'Share of flights at most this late'), go = () => { draw(); const p = at(t); say.innerHTML = `Promise "at most ${t} minutes late": kept by <b>${fmt(p * 100, 1)}%</b>. ${Math.round((1 - p) * 100)} of 100 customers are disappointed.`; }; controls(b, range('Promise in minutes', { min: -30, max: 240, value: t }, v => { t = v; go(); })); b.append(say); go(); },
    boxes(b) { figure(b, 'Delay by time of departure', 'Box: the middle half. White line: median. Thin line: from the 5th to the 95th percentile.'); plot(b, 250, w => { const X = v => 8 + (v + 50) / 240 * (w - 20); return `<path d="M${X(0)} 6V218" stroke="var(--line)" stroke-width="2"/>` + PARTS.map(([n, a], i) => { const y = 32 + i * 50, z = p => X(q(a, p)); return `<text x="0" y="${y - 10}">${n}, ${a.length} flights</text><path d="M${z(.05)} ${y + 9}H${z(.95)}" stroke="var(--teal)" stroke-width="2.5"/><rect x="${z(.25)}" y="${y}" width="${z(.75) - z(.25)}" height="18" rx="4" fill="var(--teal)"/><path d="M${z(.5)} ${y}v18" stroke="var(--bg)" stroke-width="3"/>`; }).join('') + [-30, 0, 60, 120, 180].map(v => `<text x="${X(v)}" y="238" text-anchor="middle">${v}</text>`).join(''); }, 'Box plots of delay for four parts of the day')(); b.append(el(`<div class="scroll"><table class="mini"><thead><tr><th>Departure</th><th>Q1</th><th>Median</th><th>Q3</th><th>95th</th></tr></thead><tbody>${PARTS.map(([n, a]) => `<tr><td>${n}</td>${[.25, .5, .75, .95].map(p => `<td>${fmt(q(a, p))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`)); },
    twins(b) { figure(b, 'Same mean, same standard deviation', '20 values in each set.'); const z = a => { const m = mean(a), s = psd(a); return a.map(x => 50 + 15 * (x - m) / s); }, D = { even: ['One hill', z([-2.1, -1.5, -1.15, -.9, -.7, -.5, -.33, -.2, -.1, 0, 0, .1, .2, .33, .5, .7, .9, 1.15, 1.5, 2.1])], two: ['Two hills', z([-1.3, -1.2, -1.1, -1.05, -1, -1, -.95, -.9, -.8, -.7, .7, .8, .9, .95, 1, 1, 1.05, 1.1, 1.2, 1.3])], tail: ['A long tail', z([0, .1, .15, .2, .25, .3, .35, .4, .5, .6, .7, .8, .9, 1, 1.2, 1.5, 1.9, 2.4, 3.2, 4.6])] }; let k = 'even'; const say = el('<p class="say"></p>'), draw = plot(b, 150, w => { const X = v => 10 + v / 115 * (w - 20), n = {}; return `<path d="M10 112H${w - 10}" stroke="var(--line)" stroke-width="2"/>${sorted(D[k][1]).map((v, i) => { const c = Math.round(v / 5), y = n[c] = (n[c] || 0) + 1; return `<circle data-k="p${i}" cx="${X(v)}" cy="${112 - y * 16 + 6}" r="7" fill="var(--teal)"/>`; }).join('')}<path d="M${X(50)} 8V118" stroke="var(--hot)" stroke-width="2"/>${[0, 50, 100].map(v => `<text x="${X(v)}" y="138" text-anchor="${v ? 'middle' : 'start'}">${v}</text>`).join('')}`; }, 'Dots of three data sets'), go = () => { draw(); const a = D[k][1]; say.innerHTML = `Mean ${fmt(mean(a), 1)}, standard deviation ${fmt(psd(a), 1)}, <b>median ${fmt(q(a, .5), 1)}, 0.9-quantile ${fmt(q(a, .9), 1)}.</b>`; }; controls(b, seg('Data', Object.entries(D).map(([i, v]) => [i, v[0]]), k, v => { k = v; go(); })); b.append(say); go(); },
    loss(b) { figure(b, 'Two ways to count errors', 'Values: 2, 3, 4, 6 and 20. Move your single number a.'); let a = 9; const say = el('<p class="say"></p>'), sq = v => sum(SMALL.map(x => (x - v) ** 2)), ab = v => sum(SMALL.map(x => Math.abs(x - v))), draw = plot(b, 260, w => { const X = v => 14 + v / 22 * (w - 28), Y1 = v => 190 - (v - 200) / 1100 * 170, Y2 = v => 190 - (v - 15) / 80 * 170, r = Array.from({ length: 89 }, (_, i) => i / 4); return `<path d="${line(r.filter(v => sq(v) < 1300).map(v => [X(v), Y1(sq(v))]))}" fill="none" stroke="var(--navy)" stroke-width="3.5"/><path d="${line(r.map(v => [X(v), Y2(ab(v))]))}" fill="none" stroke="var(--teal)" stroke-width="3.5"/><path data-k="v" d="M${X(a)} 8V212" stroke="var(--hot)" stroke-width="2" stroke-dasharray="5 4"/><circle data-k="s" cx="${X(a)}" cy="${Y1(sq(a))}" r="7" fill="var(--navy)"/><circle data-k="t" cx="${X(a)}" cy="${Y2(ab(a))}" r="7" fill="var(--teal)"/>${SMALL.map(v => `<circle cx="${X(v)}" cy="222" r="6" fill="var(--ink)"/><text x="${X(v)}" y="248" text-anchor="middle">${v}</text>`).join('')}`; }, 'Sum of squared errors and sum of distances'); b.append(legend([['Sum of squares', 'var(--navy)'], ['Sum of distances', 'var(--teal)']])); const go = () => { draw(); say.innerHTML = `a = ${a}: squares ${fmt(sq(a))}, distances ${fmt(ab(a))}. ${a === 7 ? '<b>The mean: the squares are lowest here.</b>' : a === 4 ? '<b>The median: the distances are lowest here.</b>' : ''}`; }; controls(b, range('Your number a', { min: 0, max: 20, value: a }, v => { a = v; go(); })); b.append(say); go(); },
    uneven(b) { figure(b, 'Milk: how much to order?', '28 days of demand. The curve is the mean cost per day.'); let h = 1, c = 4; const say = el('<p class="say"></p>'), draw = plot(b, 260, w => { const u = uneven(MILK, h, c), X = v => 40 + v / 28 * (w - 54), top = u.K(0) / 28, Y = v => 208 - v / top * 190, n = {}; return [0, .5, 1].map(f => `<path d="M40 ${Y(top * f)}H${w - 10}" stroke="var(--line)"/><text x="34" y="${Y(top * f) + 5}" text-anchor="end">${fmt(top * f)}</text>`).join('') + `<path data-k="c" d="${line(Array.from({ length: 29 }, (_, v) => [X(v), Y(u.K(v) / 28)]))}" fill="none" stroke="var(--teal)" stroke-width="4"/><circle data-k="b" cx="${X(u.best)}" cy="${Y(u.K(u.best) / 28)}" r="9" fill="var(--hot)"/>${[0, 5, 10, 15, 20, 25].map(v => `<text x="${X(v)}" y="236" text-anchor="middle">${v}</text>`).join('')}${MILK.map(v => { n[v] = (n[v] || 0) + 1; return `<circle cx="${X(v)}" cy="${212 - n[v] * 7}" r="2.6" fill="var(--ink)" opacity=".55"/>`; }).join('')}`; }, 'Mean cost against the order size'), go = () => { draw(); const u = uneven(MILK, h, c), F = c / (c + h); say.innerHTML = `Best order: <b>${u.best}</b>. The best share is ${c}/${c + h} = ${pc(F)}, and ${u.best} cartons are enough on ${MILK.filter(x => x <= u.best).length} of 28 days (${pc(MILK.filter(x => x <= u.best).length / 28)}).`; }; controls(b, range('One carton left over costs h', { min: 1, max: 9, value: h }, v => { h = v; go(); }), range('One missing carton costs b', { min: 1, max: 9, value: c }, v => { c = v; go(); })); b.append(say); go(); },
    nine(b) { figure(b, 'All nine samples of two', 'Population: 2, 4 and 9. True variance: 8.67.'); let k = 0; const o = el('<div class="scroll"></div>'), say = el('<p class="say"></p>'), go = () => { const v = NINE.map(s => ss(s) / (2 - k)); o.innerHTML = `<table class="mini"><thead><tr><th>First number</th>${POP.map(p => `<th>then ${p}</th>`).join('')}</tr></thead><tbody>${POP.map((p, i) => `<tr><td>${p}</td>${POP.map((_, j) => `<td>${fmt(v[i * 3 + j], v[i * 3 + j] % 1 ? 2 : 0)}</td>`).join('')}</tr>`).join('')}</tbody></table>`; say.innerHTML = `Sum ${fmt(sum(v), 0)}, divided by 9 samples: <b>${fmt(mean(v), 2)}</b>. ${k ? 'Exactly the true variance.' : 'Only half of the true variance.'}`; }; b.append(o); controls(b, seg('Divide by', [[0, 'Divide by n = 2'], [1, 'Divide by n − 1 = 1']], k, v => { k = +v; go(); })); b.append(say); go(); },
    days(b) { figure(b, 'Thirty groups, two ways to choose them', 'Each dot is the mean delay of one group of flights.'); let k = 'real'; const say = el('<p class="say"></p>'), draw = plot(b, 190, w => { const a = k === 'real' ? DAYM : MIXM, X = v => 14 + (v + 35) / 135 * (w - 28), n = {}; return `<path d="M${X(-35)} 150H${X(100)}" stroke="var(--line)" stroke-width="2"/><path d="M${X(mean(LT))} 14V158" stroke="var(--hot)" stroke-width="2"/><text class="b" x="${X(mean(LT)) + 6}" y="20">month: ${fmt(mean(LT))}</text>${a.map((v, i) => { const c = Math.round(v / 5); n[c] = (n[c] || 0) + 1; return `<circle data-k="g${i}" cx="${X(c * 5)}" cy="${152 - n[c] * (k === 'real' ? 15 : 12)}" r="${k === 'real' ? 6.5 : 5.5}" fill="var(--teal)"/>`; }).join('')}${[-30, 0, 30, 60, 90].map(v => `<text x="${X(v)}" y="180" text-anchor="middle">${v}</text>`).join('')}`; }, 'Means of thirty groups of flights'), go = () => { draw(); const a = k === 'real' ? DAYM : MIXM; say.innerHTML = `The means lie between ${fmt(Math.min(...a))} and ${fmt(Math.max(...a))}. Their standard deviation is <b>${fmt(sd(a), 0)} minutes</b>.`; }; controls(b, seg('Groups', [['real', 'All flights of one day'], ['mix', 'Mixed from all days']], k, v => { k = v; go(); })); b.append(say); go(); },
    split(b) { figure(b, 'Which share of the variance lies between the groups?', 'The rest is different from flight to flight inside the same group.'); b.append(el(`<div>${hbars([['2 airlines', SH.airline * 100, 'teal'], [`${parts(OK, r => r.hour).length} hours of departure`, SH.hour * 100, 'teal'], ['30 days', SH.day * 100, 'hot']], 100, 0, '%')}</div>`), el('<p class="say">The full width is 100%. Even if you know the day, 71% of the variance remains.</p>')); },
    tail(b) { figure(b, 'Who causes the late minutes?', 'Flights sorted from the latest to the earliest.'); let k = 10; const say = el('<p class="say"></p>'), draw = plot(b, 260, w => { const X = v => 44 + v / 100 * (w - 58), Y = v => 222 - v * 204; return [0, .25, .5, .75, 1].map(v => `<path d="M44 ${Y(v)}H${w - 12}" stroke="var(--line)"/><text x="38" y="${Y(v) + 5}" text-anchor="end">${v * 100}%</text>`).join('') + `<path d="M${X(0)} ${Y(0)}L${X(100)} ${Y(1)}" stroke="var(--soft)" stroke-width="1.5" stroke-dasharray="5 5"/><path d="${line(Array.from({ length: 101 }, (_, i) => [X(i), Y(top(i / 100))]))}" fill="none" stroke="var(--teal)" stroke-width="4"/><path data-k="v" d="M${X(k)} 222V${Y(top(k / 100))}H44" fill="none" stroke="var(--hot)" stroke-width="2" stroke-dasharray="5 4"/><circle data-k="c" cx="${X(k)}" cy="${Y(top(k / 100))}" r="8" fill="var(--hot)"/>${[0, 25, 50, 75, 100].map(v => `<text x="${X(v)}" y="246" text-anchor="${v === 100 ? 'end' : 'middle'}">${v}%</text>`).join('')}`; }, 'Share of late minutes against share of flights'), go = () => { draw(); say.innerHTML = `The worst ${k}% of the flights cause <b>${pc(top(k / 100))}</b> of all late minutes.`; }; controls(b, range('Share of flights, percent', { min: 0, max: 100, value: k }, v => { k = v; go(); })); b.append(say); go(); },
    buffer(b) { figure(b, 'Waiting or a special trip?', 'Average cost of a day in dollars. Canceled flights count as missed.'); let B = 20, miss = M, k = 'eve'; const D = { eve: ['17:00 and later', EVE], mor: ['Before 11:00', MOR] }, say = el('<p class="say"></p>'), draw = plot(b, 270, w => { const X = v => 44 + v / 180 * (w - 58), hi = Math.max(bcost(EVE, 0, miss), bcost(MOR, 0, miss), 200), Y = v => 226 - v / hi * 208, r = Array.from({ length: 91 }, (_, i) => i * 2), t = hi > 400 ? 200 : 100; return Array.from({ length: Math.floor(hi / t) + 1 }, (_, i) => i * t).map(v => `<path d="M44 ${Y(v)}H${w - 12}" stroke="var(--line)"/><text x="38" y="${Y(v) + 5}" text-anchor="end">${v}</text>`).join('') + ['eve', 'mor'].map(i => `<path data-k="${i}" d="${line(r.map(v => [X(v), Y(bcost(D[i][1], v, miss))]))}" fill="none" stroke="var(--${i === 'eve' ? 'navy' : 'teal'})" stroke-width="${i === k ? 4 : 2}" opacity="${i === k ? 1 : .5}"/>`).join('') + `<circle data-k="d" cx="${X(B)}" cy="${Y(bcost(D[k][1], B, miss))}" r="9" fill="var(--hot)"/>${[0, 45, 90, 135, 180].map(v => `<text x="${X(v)}" y="250" text-anchor="middle">${v}</text>`).join('')}`; }, 'Cost against buffer for morning and evening flights'); b.append(legend([['17:00 and later', 'var(--navy)'], ['Before 11:00', 'var(--teal)']])); const go = () => { draw(); const a = D[k][1], z = bbest(a, miss); say.innerHTML = `Buffer ${B}: ${pc(a.filter(x => x > B).length / a.length)} of the flights miss the truck, <b>${fmt(bcost(a, B, miss))} dollars</b> a day. Best buffer: ${z} minutes, ${fmt(bcost(a, z, miss))} dollars.`; }; controls(b, seg('Flights', [['eve', '17:00 and later'], ['mor', 'Before 11:00']], k, v => { k = v; go(); }), range('Buffer in minutes', { min: 0, max: 180, value: B }, v => { B = v; go(); }), range('A special trip costs', { min: 100, max: 900, step: 100, value: miss }, v => { miss = v; go(); })); b.append(say); go(); } } }; }
