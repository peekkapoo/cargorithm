/* K5: advanced forecasting. 531 real monthly series of the M3 competition (data/k5-m3-series.js, source `m3c`), sales of a plastics maker (data/s10-plastics-sales.js, source `fma`), 252 slow products of the British shop (data/s3-demand.js, source `ret`). The repair shop and the pump are invented. */
{ const R = String.raw, { sum, mean } = Stat, IMP = 'import numpy as np\nimport pandas as pd\n', root = Math.sqrt,
  plain = (x, d = 0) => fmt(x, d).replace(/,/g, '').replace('−', '-'), pc = (x, d = 0) => fmt(x * 100, d) + '%',
  tab = (h, rows) => `<div class="scroll"><table>${h.some(Boolean) ? `<thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead>` : ''}<tbody>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,
  code = s => `<pre class="ex"><code>${s}</code></pre>`,
  acf = (y, K = 14) => { const m = mean(y), v = sum(y.map(x => (x - m) ** 2)); return Array.from({ length: K }, (_, k) => sum(y.slice(k + 1).map((x, i) => (x - m) * (y[i] - m))) / v); },
  diff = (y, k = 1) => y.slice(k).map((v, i) => v - y[i]),
  /* a bell from uniform numbers */
  bells = (seed, n) => { const g = dice(seed); return Array.from({ length: n }, () => sum(Array.from({ length: 12 }, () => g.int(0, 10000) / 10000)) - 6); },
  /* Holt-Winters for one series, season as a factor */
  wheel = (y, a, b, g, H = 12) => { let l = mean(y.slice(0, 12)), t = (mean(y.slice(12, 24)) - l) / 12; const s = y.slice(0, 12).map(v => v / l), path = []; let e2 = 0; for (let i = 12; i < y.length; i++) { const p = l + t, f = p * s[i - 12], e = y[i] - f; path.push(f); e2 += e * e; const n = a * y[i] / s[i - 12] + (1 - a) * p; t = b * (n - l) + (1 - b) * t; s.push(g * y[i] / n + (1 - g) * s[i - 12]); l = n; } return { path, in: root(e2 / path.length), out: Array.from({ length: H }, (_, h) => (l + (h + 1) * t) * s[y.length - 12 + h % 12]), l, t }; },
  /* factors of the season for one series: ratio to the centered mean of 12 months */
  factors = y => { const n = y.length, r = Array.from({ length: 12 }, () => []); for (let t = 6; t < n - 6; t++) { const m = (y[t - 6] / 2 + sum(y.slice(t - 5, t + 6)) + y[t + 6] / 2) / 12; r[((t - n) % 12 + 12) % 12].push(y[t] / m); } const f = r.map(mean), m = mean(f); return f.map(v => v / m); },
  ses1 = y => { let best; for (let a = .05; a < .99; a += .05) { let l = mean(y.slice(0, 6)), s = 0; y.forEach((v, t) => { const e = v - l; if (t > 5) s += e * e; l += a * e; }); if (!best || s < best.s) best = { s, a, l }; } best.sd = root(best.s / (y.length - 6)); return best; },
  SHIP = (() => { let o; return () => o ??= Store.files['shipments.csv'].split('\n').slice(1).filter(Boolean).map(l => l.split(',')).map(r => ({ id: r[0], kind: r[1], y: r.slice(2).map(Number) })); })(),
  /* Croston and smoothing for one product, start values given */
  slow = (y, a, z0, p0) => { let l = z0 / p0, z = z0, p = p0, q = 1; const S = [], C = []; for (const v of y) { S.push(l); C.push(z / p); l += a * (v - l); if (v > 0) { z += a * (v - z); p += a * (q - p); q = 1; } else q++; } return { S, C }; },
  /* results of data/k5-m3-series.js / series.py: error (MASE) by test year and by kind */
  RACE = { same: ['Same month last year', .985, .983, .958, .785, 1.103], simple: ['Season and smoothing', .845, .868, .856, .610, .983], theta: ['Theta', .844, .874, .856, .607, .984], winters: ['Holt-Winters', .883, .920, .906, .631, 1.032], airline: ['ARIMA, airline model', .876, .936, .917, .636, 1.018], four: ['Mean of the last four', .830, .865, .833, .596, .968] },
  /* after a week with a sale, and after a week without one: what each method said, and what came. 252 slow products, 23 weeks */
  CLUMP = { ses: ['Smoothing', 14.92, 4.21], cro: ['Croston', 12.78, 5.87], sba: ['Croston, corrected', 11.5, 5.28] }, CAME = [18.57, 4.77],
  /* 531 series: best α · 20, and minus the echo of the changes · 100 */
  DOTS = '7:62 4:72 6:42 2:35 2:37 5:41 7:49 4:46 4:53 3:42 3:60 4:34 5:49 2:49 4:57 5:56 7:55 2:32 5:52 3:50 4:60 6:47 4:42 3:58 3:61 5:54 1:35 3:54 5:34 3:49 3:47 5:51 14:25 6:22 2:54 9:53 7:44 3:54 8:48 5:37 2:54 6:34 3:62 7:43 3:58 4:50 1:46 3:55 4:48 3:49 6:40 4:26 4:48 4:53 5:50 4:48 4:45 3:49 5:45 6:45 5:57 1:57 4:60 6:52 4:36 5:52 3:44 3:50 3:64 4:44 1:44 5:40 2:43 5:15 4:53 4:43 1:61 3:56 3:55 5:45 3:43 1:43 4:48 5:54 7:62 6:53 7:58 3:54 7:33 6:47 6:47 4:57 5:42 6:35 6:34 6:46 5:53 4:55 5:55 5:28 5:51 5:57 2:47 4:52 5:43 5:47 6:60 5:60 4:61 3:45 5:46 3:42 4:30 1:51 1:45 1:55 5:50 3:42 3:45 4:47 4:45 3:52 3:41 2:38 4:58 6:52 4:24 4:43 4:59 12:27 3:29 6:46 8:57 4:59 5:56 4:38 2:50 4:53 3:47 8:24 5:62 2:14 1:63 4:57 3:50 1:46 9:21 4:49 3:47 5:43 9:50 6:48 4:47 4:43 4:51 7:30 6:40 2:45 6:45 1:44 9:35 4:34 4:49 1:61 6:49 5:35 5:49 5:47 5:54 7:44 7:47 2:48 7:35 5:60 7:53 4:52 3:50 4:62 2:57 2:56 1:43 5:44 3:53 5:41 4:49 4:44 6:44 6:51 3:49 4:49 2:61 2:45 5:57 2:37 8:52 4:50 3:54 6:33 7:31 16:7 6:50 19:-27 17:13 19:-7 19:2 13:45 10:45 2:54 4:65 9:45 9:50 9:36 13:15 5:39 14:35 19:-46 10:19 19:-6 10:45 13:36 4:64 8:43 12:32 9:36 5:49 16:17 11:30 4:51 4:53 3:28 3:58 1:51 9:43 7:50 3:32 5:30 5:52 10:37 11:30 13:25 1:47 6:56 7:32 6:50 7:50 7:51 8:38 10:37 11:45 9:26 10:31 11:42 7:21 19:2 15:39 19:4 3:42 6:28 13:23 11:24 9:36 17:11 11:42 11:44 19:-29 2:53 8:29 6:44 4:30 17:17 15:23 7:36 15:23 13:25 7:44 6:52 8:33 9:31 6:31 5:25 10:38 19:-2 19:-20 6:48 4:50 6:18 9:29 9:20 11:23 14:19 14:17 9:49 9:49 15:47 12:42 9:44 9:45 15:44 14:25 19:-30 19:-28 5:42 8:35 10:33 14:33 13:40 15:22 12:27 10:45 15:20 12:26 16:16 14:24 19:-31 15:10 19:3 17:10 15:25 17:6 16:11 19:3 15:13 3:51 3:44 12:30 14:29 11:31 18:26 12:44 15:21 5:23 6:33 12:37 8:45 12:31 6:51 9:49 5:43 14:14 17:18 18:27 14:34 7:43 2:59 7:40 9:44 6:39 11:35 14:34 16:13 5:57 3:50 3:50 9:57 8:54 12:41 5:44 14:13 11:22 5:23 19:-30 11:48 8:23 4:44 9:39 10:63 9:30 8:36 18:13 9:42 9:45 8:47 19:-17 6:44 4:56 4:53 10:27 8:21 16:16 19:-24 19:-19 19:-60 19:-64 6:44 16:18 17:4 9:30 12:36 13:35 12:34 13:16 5:48 7:42 4:58 19:3 19:4 17:13 15:15 19:-40 19:-5 12:28 6:31 7:13 17:17 5:54 14:24 19:-18 8:47 7:49 16:18 16:18 1:44 19:-37 17:12 7:42 19:-35 7:33 4:37 2:56 10:23 2:57 11:24 3:54 8:28 19:-63 16:15 8:35 19:-12 13:19 13:20 15:14 11:35 14:22 19:11 19:11 8:28 8:26 9:28 11:36 19:-11 6:56 19:-34 18:12 19:-22 11:39 7:39 5:42 4:26 9:30 19:7 5:57 5:49 1:21 4:27 11:29 2:58 5:54 11:27 10:55 3:57 8:42 7:54 11:37 11:28 14:15 18:11 19:-29 11:21 6:50 19:2 17:15 15:25 12:35 15:12 13:31 15:12 10:43 9:43 19:-2 15:27 14:27 10:45 19:-13 6:54 5:55 3:51 10:33 16:14 13:48 11:39 9:37 8:37 8:41 6:42 16:21 19:-28 17:22 6:40 10:36 19:-3 6:19 7:44 19:-7 19:8 12:39 8:57 8:45 8:38 9:37 8:42 19:-59 2:39 3:38 5:46 5:49 19:-8 2:33 13:21 11:48 8:53 5:50 2:37 12:46 7:60 4:52 5:43 3:50 4:50 9:55 6:60 5:41'.split(' ').map(x => x.split(':').map(Number)).map(([a, r]) => [a / 20, -r / 100]);
Lessons.k5 = { code: 'K5', title: 'Advanced forecasting', cpim: 3,
  lead: 'Holt-Winters, ARIMA and Croston: three names that you find in every planning system. You will build all three with your own hands, and see that two of them are the same idea in different clothes. Then 531 real series decide which one deserves its place, and you will learn how much to trust the range around a forecast.',
  strands: ['math', 'data', 'sc'],
  days: [
    ['A table with a memory', ['order', 'echo', 'quiet', 'drill1'], 60, 'You will measure how much last month knows about this one, and see when a forecast has nothing left to learn.'],
    ['Level, trend, season', ['parts', 'three', 'tune', 'drill2'], 75, 'You will take a real sales curve apart, and build the method of Holt and Winters that puts it together again.'],
    ['Yesterday pulls today', ['pull', 'forget', 'drunk', 'shock', 'drill3'], 70, 'You will prove how fast a system forgets a shock, and why some never do.'],
    ['ARIMA without fear', ['change', 'same', 'proof', 'airline', 'drill4'], 75, 'You will prove that exponential smoothing is an ARIMA model, find the proof in 531 real series, and build the famous airline model.'],
    ['How sure are you?', ['wide', 'fan', 'honest', 'drill5'], 60, 'You will derive how the range grows with the time, and find out that 95% is not 95%.'],
    ['Products that sleep', ['sleep', 'croston', 'jensen', 'clump', 'zero', 'drill6'], 75, 'You will build the method of Croston, repair its error, and test the one assumption that everybody forgets.'],
    ['The race', ['start', 'result', 'groups', 'report', 'drill7'], 60, 'You will let five methods compete on 531 series, and decide what a company should really use.']],
  sections: [
    { id: 'order', lens: 'data', title: 'Shuffle it, and it is gone', html: R`
<p>In K4, a table had rows, and it did not matter in which order they came. You could shuffle 18,000 flights, and the trees learned the same. Now look at a <b>time series</b>, the monthly sales of a maker of plastics, five years long. You know them from S10. {{fma}} Shuffle the months. The mean stays the same, and the spread, too. But what is useful is destroyed, because nobody could say any more whether next August will be good. In a time series, the <b>order</b> is the information.</p>
<p>This changes our tools in two ways. We need new ones that look at the order. And we must be careful with the old ones. Nearly all formulas of T10 and K1 believe that the rows are independent. Here they are not. You could see this as a problem. In fact it is a present: if this month did not depend on the last one, the past could tell us nothing, and there would be no forecast at all.</p>
<p>In S6 you already met smoothing, a trend, and a season. There you used them like recipes. This lesson asks three questions that a cook does not ask. Why do these formulas work? When do they fail? And what is behind the three names that every planning system offers you in a list, Holt-Winters, ARIMA and Croston?</p>
<div data-ask="0"></div>` },
    { id: 'echo', lens: 'math', title: 'Does the past have an echo?', html: R`
<p>If the order carries information, we should be able to measure how much. How much does last month know about this one? Put the sales next to themselves, moved by one month: January next to February, February next to March. Now you have two columns, and you can calculate their correlation (K1). It is <b>0.87</b>. A high month is usually followed by a high month.</p>
<p>Do the same with a distance of 2, 3, 4 … months. The numbers are called the [[autocorrelation::The correlation of a series with itself, moved by k steps]] at lag $k$:</p>
$$r_k = \frac{\sum_{t=k+1}^{n} (y_t - \bar y)(y_{t-k} - \bar y)}{\sum_{t=1}^{n} (y_t - \bar y)^2}$$
<p>It is the formula of the correlation, only with the same series twice. Take a small example of five weeks: 4, 6, 8, 6, 6. The mean is 6, so the distances are −2, 0, 2, 0, 0. Below the line stands $4 + 0 + 4 + 0 + 0 = 8$. Above it, for lag 1, stands $0 \cdot (-2) + 2 \cdot 0 + 0 \cdot 2 + 0 \cdot 0 = 0$, so $r_1 = 0$. For lag 2 it is $2 \cdot (-2) + 0 + 0 = -4$, so $r_2 = -0.5$.</p>
<p>Look at the figure for the sales first. Then switch to the changes and to the noise, and say what each picture would tell you if you did not know the series.</p>
<div data-fig="echo"></div>
<p>The picture of our plastics tells the whole story. At lag 6 the bar is negative: half a year after a high month comes a low one. At lag 12 it is high again (0.68). Here is a season, and you can read its length from the picture. So an echo is more than a number. It is a portrait of the memory.</p>
<div data-run="0"></div>
<div data-ask="1"></div>` },
    { id: 'quiet', lens: 'math', title: 'When nothing is left', html: R`
<p>What does a series look like that <b>cannot</b> be forecast? Throw a coin each week, and no lag has an echo. Such a series is called [[white noise::A series without any memory. All autocorrelations are zero, apart from chance]]. It sounds like the most boring series in the world, but it will be the most useful one of this lesson.</p>
<p>First comes a warning. Even with coins, the bars are not exactly zero. By chance alone, an $r_k$ from $n$ values has a standard error of about $\frac{1}{\sqrt n}$. So with 60 months, everything between −0.26 and +0.26 may be luck, because $\pm \frac{2}{\sqrt{60}}$ is the band in the figure. (And if you look at 14 bars, about one of 20 leaves the band by chance. You know this from T11.)</p>
<p>Now the use. How can you know whether a forecasting method has learned everything? You cannot look at the size of its errors, because perhaps the series is simply wild. Look at the <b>errors</b> as a series of their own, and calculate <b>their</b> autocorrelations. If all bars are inside the band, the errors are noise. The method has taken out everything that the past knows, and you can stop. If the bar at lag 1 is high, a mistake upwards is followed by another one, so the method learns too slowly. If the bar at lag 12 is high, it has not understood the season. So the picture does not only say that something is wrong. It says what.</p>
<p class="key">A good forecast does not have small errors. It has errors without an echo.</p>
<p>(The first is luck, the second is skill. A series of pure noise has large errors for everybody.)</p>
<div data-ask="2"></div>` },
    { id: 'drill1', lens: 'math', title: 'Practice: echoes', html: '<div data-drills="0-4"></div>' },
    { id: 'parts', lens: 'data', title: 'Take the curve apart', html: R`
<p>Now build something that understands the plastics. A planner looks at the curve and says: "It grows, and in summer we sell more." So she sees three things: a <b>level</b>, a <b>trend</b>, and a <b>season</b>. But the file contains only one number per month, their mixture. How do you take apart what you only see together?</p>
<p>One trick does it. Take the mean of <b>twelve</b> months. Each month of the year is in it exactly once, so the season disappears, whatever it looks like, and level and trend remain. (Twelve is an even number, so the middle lies between two months. Therefore take the mean of two neighbors, with half of the first and half of the 13th month.)</p>
<p>Now divide each month by this calm line. A ratio of 1.24 says: this August was 24% above its surroundings. One August can be an accident. Take the mean of all Augusts, and you have the [[seasonal factor::How much a month is above or below the calm line, as a mean over the years. 1.24 means 24% above]]:</p>
${tab(['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], [[.779, .704, .770, .908, 1.039, 1.142, 1.176, 1.244, 1.244, 1.193, .982, .821].map(v => fmt(v, 2))])}
<p>(From the first four years.) So the maker sells 77% more in August than in February.</p>
<p>Why did we divide, and not subtract? Because the swing grows with the sales. In year 1, August was 519 tons above February, in year 4 it was 694. A company that sells twice as much has a summer that is twice as large. If the swing stays the same, subtract. For most sales, dividing is right.</p>
<div data-run="1"></div>
<div data-ask="3"></div>` },
    { id: 'three', lens: 'math', title: 'Three numbers that learn', html: R`
<p>The table of factors has a weakness. It treats the first year like the last one. But fashions change, and so do seasons. You have solved this problem for the level already. In S6, smoothing trusted the new values more than the old ones. Charles Holt and Peter Winters had the natural idea. Holt extended smoothing in 1957, and Winters tested it on real sales in 1960. {{wnt}} Let <b>all three</b> parts learn, each at its own speed. The form is always the same: new = a part of the news + the rest of the old opinion.</p>
$$\begin{aligned} \ell_t &= \alpha\,\frac{y_t}{s_{t-12}} + (1-\alpha)(\ell_{t-1} + g_{t-1}) \\ g_t &= \beta\,(\ell_t - \ell_{t-1}) + (1-\beta)\,g_{t-1} \\ s_t &= \gamma\,\frac{y_t}{\ell_t} + (1-\gamma)\,s_{t-12} \end{aligned}$$
<p>It looks difficult only because there are three lines at once. For each line ask two questions: what is the news, and what is the old opinion?</p>
<ul><li><b>Level:</b> the news is the sale <b>without</b> its season. The old opinion is the last level plus the growth.</li>
<li><b>Growth:</b> the news is how much the level has just moved.</li>
<li><b>Season:</b> the news is how far this month was from the level. The old opinion is the factor of the same month <b>last year</b>.</li></ul>
<p>Look at why each line needs the others. To see the level, you must first take the season out. To see the season, you must know the level. So they help each other forward, month by month. And the forecast for $h$ months ahead is $(\ell_t + h\,g_t)\cdot s$, with the last factor of that month.</p>
<p>Do one step by hand, and the formulas become harmless. The level was 1,200, the growth 10, and the factor of July 1.15. So we forecast $1{,}210 \cdot 1.15 = 1{,}391.5$. July brings 1,449, more than we expected. With $\alpha = 0.5$, $\beta = 0.1$ and $\gamma = 0.2$ the three numbers become:</p>
<ul><li>Level: $0.5 \cdot \frac{1449}{1.15} + 0.5 \cdot 1210 = 630 + 605 = 1{,}235$</li>
<li>Growth: $0.1 \cdot 35 + 0.9 \cdot 10 = 12.5$</li>
<li>Factor: $0.2 \cdot \frac{1449}{1235} + 0.8 \cdot 1.15 = 0.235 + 0.92 = 1.155$</li></ul>
<p>The good July was divided among three explanations: a higher level, a little more growth, and a stronger July. The method does not know which one is true. The three numbers say how much it believes each of them.</p>
<div data-ask="4"></div>` },
    { id: 'tune', lens: 'data', title: 'The best fit, the worst forecast', html: R`
<p>Which $\alpha$, $\beta$ and $\gamma$ are the best? Let a computer try, as in S6: choose the three numbers with the smallest errors one month ahead. For the first four years of our plastics, it finds $\alpha = 0.79$, $\beta = 0.03$, $\gamma = 0.99$. The typical error is only 40 tons, 3% of the sales. Wonderful! Would you sign a plan for the next year with it?</p>
<p>Forecast the fifth year, all twelve months at once:</p>
<div data-fig="wheel"></div>
<p>The error is <b>244 tons</b>. The free rule "the same month as last year" has 161. How can a method that is only 3% wrong lose against no method at all?</p>
<p>It was asked another question. It learned to be right <b>one</b> month ahead. With $\alpha = 0.79$ it jumps after the last value. That is good for tomorrow, and dangerous for next August. And it jumped at a bad moment. In the last months of year 4, sales were strong, so the level went up. In year 5 the growth ended, and nobody could know this. The season has the same weakness. $\gamma = 0.99$ means that only the last year counts, so the method believes each accident of that year.</p>
<p>So this is overfitting (K2) with only three numbers, and you need not have 3,000 leaves for it. The repairs follow from the reason. Choose the numbers by the errors at the <b>distance that you need</b> (12 months, not 1), keep $\beta$ and $\gamma$ small, and let the trend fade (S6). Try it in the figure. Can you beat 161?</p>
<p>But be careful, because this is <b>one</b> product and <b>one</b> year, so it is an anecdote. If you turn the knobs until year 5 is right, you have only learned year 5. In Part 7, 531 series will tell us what is usual.</p>
<div data-run="2"></div>
<div data-ask="5"></div>` },
    { id: 'drill2', lens: 'math', title: 'Practice: level, trend, season', html: '<div data-drills="5-10"></div>' },
    { id: 'pull', lens: 'math', title: 'A spring that pulls back', html: R`
<p>Holt and Winters asked: what does a sales curve <b>look like</b>? Another group of people asked something else: what kind of machine <b>produces</b> such a curve? This is a deeper question. If you know the machine, the best forecast follows by itself, and you know also when it cannot work.</p>
<p>So let us build machines, and begin with the simplest one that has a memory. A repair shop has 40 devices waiting on a normal day (invented). If there are more today, there will probably be more tomorrow, but not quite as many. People work a little faster:</p>
$$y_t - 40 = \varphi\,(y_{t-1} - 40) + e_t$$
<p>$e_t$ is the surprise of the day, white noise. $\varphi$ (phi) says which part of yesterday's distance is still there today. With $\varphi = 0.8$: yesterday 60, so 20 too many. Today we expect 16 too many, so 56. It is a spring. The further you pull it away from 40, the more strongly it pulls back.</p>
<p>This is the [[AR(1) model::Today is a part of yesterday's distance from the mean, plus a new surprise]]. AR means "autoregressive", a regression on itself, and this is meant literally. Write the column "yesterday" next to the column "today", and use K1. The slope is $\varphi$.</p>
<p>Move $\varphi$ from 0 to nearly 1, and look at two things: how long the shop stays away from 40, and how wide the red range becomes.</p>
<div data-fig="pull"></div>
<div data-ask="6"></div>` },
    { id: 'forget', lens: 'math', title: 'How fast does it forget?', html: R`
<p>You have seen that a large $\varphi$ makes the shop slow. How slow is it exactly? Today the shop has 60 devices. What do we expect in $h$ days? Each day, the part $\varphi$ of the distance remains, so after $h$ days, $\varphi^h$ remains:</p>
$$\hat y_{t+h} = 40 + \varphi^h\,(y_t - 40)$$
<p>With $\varphi = 0.8$ this gives 56, 52.8, 50.2 … and after three weeks nearly 40. <b>The forecast returns to the mean.</b> So for a far future, the present does not count any more. And the autocorrelation follows the same law, $r_k = \varphi^k$. (Multiply the machine by $y_{t-k} - 40$ and take the mean. The surprise is new, so its mean with the past is zero, and $r_k = \varphi \cdot r_{k-1}$ remains.)</p>
<p>And how much does the number of devices swing? Each day brings new surprises, and each day a part of the old ones is forgotten. The machine is in balance if the variance today is the same as yesterday. Call it $V$. The surprise is independent of yesterday, so variances add (T5):</p>
$$V = \varphi^2 V + \sigma^2 \ \Rightarrow\ \boxed{\,V = \frac{\sigma^2}{1 - \varphi^2}\,}$$
<p>The formula knows its limits. With $\varphi = 0$ there is no memory, and $V = \sigma^2$, so the swing is only the surprise of the day. The nearer $\varphi$ comes to 1, the smaller the number below the line, and the larger the swing. With $\varphi = 0.8$, $V = \frac{\sigma^2}{0.36}$, so the swing (standard deviation) is 1.67 times as large as the daily surprise. With 0.95 it is 3.2 times.</p>
<p>Think about what this means for a manager. A shop that forgets slowly has long good times and long bad times, <b>without any reason</b>. The machine is the same all the time, and the surprises are small. People then look for reasons, and always find some.</p>
<div data-run="3"></div>
<div data-ask="7"></div>` },
    { id: 'drunk', lens: 'math', title: 'And if it never forgets?', html: R`
<p>What happens with $\varphi = 1$? The formula says $V = \frac{\sigma^2}{0}$. When a formula breaks, something has changed in the world that it describes. Here there is no spring any more, so nothing is forgotten. Today is yesterday plus a surprise:</p>
$$y_t = y_{t-1} + e_t$$
<p>This is the [[random walk::Today is yesterday plus a surprise. There is no mean to which it returns]]. Each surprise stays forever, so after $h$ steps the variance is $h\,\sigma^2$, without a limit. The best forecast for next month and for next year is the same, the last value. So the naive forecast of S6 is not lazy. For a random walk, it is <b>perfect</b>.</p>
<p>Such a series tells stories. It rises for months, it falls for months, and you see trends that do not exist. Set $\varphi = 1$ in the figure above and press "Another one" a few times. Try to explain one of the curves to yourself, "here the new manager came", and you will notice how easy it is.</p>
<p>So there is a border between two worlds. A series whose mean and spread stay the same over time is called [[stationary::Mean, spread and autocorrelations do not change over time]]. With $|\varphi| < 1$ it is stationary, with $\varphi = 1$ it is not. This word stands in every book, and here is the reason. The formulas of AR models rest on a balance, and a random walk has none. Sales that grow are not stationary either. In the next part we repair this with one subtraction.</p>
<div data-ask="8"></div>` },
    { id: 'shock', lens: 'math', title: 'A memory of one step', html: R`
<p>In the first machine, a surprise fades slowly. There is a second simple machine, in which it disappears at once. A customer orders 100 pieces for May. By mistake, a part of the order arrives already in April. So April is too high and May too low, and in June everything is forgotten. The surprise of one month has an effect on the next, and <b>only</b> on the next:</p>
$$y_t = \mu + e_t - \theta\,e_{t-1}$$
<p>This is the [[MA(1) model::Today is a surprise plus a part of the last surprise. The memory is exactly one step long]]. (MA for "moving average", a bad name.) How does it look in the picture of echoes? $y_t$ and $y_{t-1}$ share the surprise $e_{t-1}$, once with the factor $-\theta$, once with 1. So their covariance is $-\theta\sigma^2$, and the variance is $(1 + \theta^2)\sigma^2$. Two months that lie further apart share nothing:</p>
$$r_1 = \frac{-\theta}{1 + \theta^2}, \qquad r_2 = r_3 = \dots = 0$$
<p>Now you can recognize the two machines by their echo, without opening them. AR: the bars become smaller and smaller, $\varphi, \varphi^2, \varphi^3$. MA: one bar, and then nothing. This is what the picture of Part 1 is really for.</p>
<p>Notice something strange. $r_1$ can never be below $-0.5$, because $\frac{\theta}{1+\theta^2}$ has its maximum at $\theta = 1$ (T8). It looks like a small curiosity, but remember this number, because it will come back twice.</p>
<div data-ask="9"></div>` },
    { id: 'drill3', lens: 'math', title: 'Practice: two machines', html: '<div data-drills="11-16"></div>' },
    { id: 'change', lens: 'math', title: 'Do not ask how much. Ask how much more.', html: R`
<p>Our machines need a balance, but sales grow. The way out is to ask another question. The sales are not stationary, but their <b>changes</b> often are. So take the differences, $w_t = y_t - y_{t-1}$. A line becomes a constant, and a random walk becomes white noise. This is called [[differencing::Replace each value by its change from the one before. A trend becomes a constant]]. In K4 you used the same trick for the trees that could not look above their roof.</p>
<p>And what about the season? Subtract the same month of last year, $y_t - y_{t-12}$. You can also do both, one after the other.</p>
<p>Now you can read the famous name. In 1970, George Box and Gwilym Jenkins put everything together, the spring, the difference and the short shock:</p>
${tab(['Letters', 'Number', 'What it says'], [['AR', 'p', 'How many past values pull?'], ['I', 'd', 'How often did you take differences?'], ['MA', 'q', 'How many past surprises count?']])}
<p>So ARIMA(1,0,0) is our repair shop, and ARIMA(0,1,0) is the random walk. That is all the magic of the name.</p>
<p>If differences are so good, why not take more of them? Because each one makes the noise larger. If you take the difference of pure noise, the variance doubles, and you get $r_1 = -0.5$ exactly (it is an MA(1) with $\theta = 1$). Here is the number for the first time. A bar near $-0.5$ at lag 1 is a warning: one difference too many. You have taken a trend out that was not there.</p>
<div data-ask="10"></div>` },
    { id: 'same', lens: 'math', title: 'Two enemies are the same person', html: R`
<p>For decades, there were two camps. Practical people used exponential smoothing. Statisticians used ARIMA and laughed about smoothing: "a recipe without a theory". Now watch what happens if you take one of the machines and only ask for its best forecast.</p>
<p>Take ARIMA(0,1,1): one difference, one past surprise.</p>
$$y_t - y_{t-1} = e_t - \theta\,e_{t-1}$$
<p>What do we know at time $t$ about the next value? We know $y_t$ and the last surprise $e_t = y_t - \hat y_t$, and the new surprise has the mean 0. So</p>
$$\hat y_{t+1} = y_t - \theta\,e_t = y_t - \theta\,(y_t - \hat y_t) = (1-\theta)\,y_t + \theta\,\hat y_t$$
<p>Now write $\alpha = 1 - \theta$:</p>
$$\boxed{\ \hat y_{t+1} = \alpha\,y_t + (1-\alpha)\,\hat y_t\ } \quad\blacksquare$$
<p><b>This is exponential smoothing</b>, letter by letter. John Muth showed in 1960 for which kind of process it is the best possible forecast: a level that walks at random, seen through noise. {{mth}} So the recipe had a theory all the time, and the two camps had fought about the same formula.</p>
<p>The two ends are old friends. With $\theta = 0$ we get $\alpha = 1$: the last value is the forecast, and the series is a random walk. With $\theta$ near 1, $\alpha$ is near 0: the level hardly moves, and the forecast is nearly the mean of everything. So the best $\alpha$ is not a matter of taste. It measures <b>how much of a jump stays</b>. If you choose $\alpha = 0.3$, you say: of each surprise, 30% are news and 70% are noise.</p>
<p>And there is a present. The proof tells us how the <b>changes</b> of such a series must look. They are an MA(1), so $r_1 = \frac{-(1-\alpha)}{1 + (1-\alpha)^2}$, and all other bars are zero. This is something that one can check.</p>
<div data-ask="11"></div>` },
    { id: 'proof', lens: 'data', title: 'Is it true out there?', html: R`
<p>A proof about a machine is always true for the machine. But are there such machines in the world? A formula is a promise, so let us see if real companies keep it.</p>
<p>At the end of the 1990s, Spyros Makridakis and Michèle Hibon collected 3,003 real series for a large competition, the M3. {{m3c}} We take the 531 monthly ones from companies and industries that are at least seven years long: 197 are shipments of single companies, 334 are whole industries.</p>
<p>For each series, take the season out. Then do two things that know nothing of each other. First let smoothing find its best $\alpha$, by trying which one makes the smallest errors. Then take the changes from month to month and calculate $r_1$. The first is a search for a forecast, the second is only a correlation. There is no reason why they should have anything to do with each other, except our proof. If it is true for the world, the points lie on the curve:</p>
<div data-fig="promise"></div>
${tab(['Best α', 'Series', 'r₁, measured', 'r₁, by the formula'], [['up to 0.2', 155, '−0.48', '−0.49'], ['0.2 to 0.4', 166, '−0.44', '−0.47'], ['0.4 to 0.6', 88, '−0.37', '−0.39'], ['above 0.6', 122, '−0.07', '−0.16']])}
<p>They do, except at the right end, where some series have a real trend and our machine has none. In 94% of all series, the changes have a <b>negative</b> echo: after a jump up comes a step down. That is the noise, going back. And here is the number for the second time: most points lie near $-0.5$, where nearly the whole jump is noise. So this explains the success of smoothing. Many demand series in the world <b>are</b> a slowly walking level, seen through noise.</p>
<div data-run="4"></div>
<div data-ask="12"></div>` },
    { id: 'airline', lens: 'math', title: 'The airline model', html: R`
<p>Our machine has no season yet. With a season you need two steps. First look at the changes from month to month, then at the difference from the same change last year. Take logarithms before, because the swing grows with the sales (T2). Box and Jenkins used this for the number of airline passengers, and so it has its name: the [[airline model::ARIMA(0,1,1)(0,1,1) with 12 months: one difference for the month, one for the year, and one past surprise for each]].</p>
$$w_t = (z_t - z_{t-1}) - (z_{t-12} - z_{t-13}), \quad z = \ln y$$
$$w_t = e_t - \theta\,e_{t-1} - \Theta\,e_{t-12} + \theta\Theta\,e_{t-13}$$
<p>It looks terrible, and with the last section you can see through it. It is only two smoothings, one inside the other: one from month to month, one from year to year. Two numbers, $\theta$ and $\Theta$ (capital theta), do the whole work. How do you find them? Turn the second line around, and you get the surprises one after the other, for any $\theta$ and $\Theta$:</p>
$$e_t = w_t + \theta\,e_{t-1} + \Theta\,e_{t-12} - \theta\Theta\,e_{t-13}$$
<p>Try 190 pairs, and take the one with the smallest sum of squares. You need no library for this.</p>
<p>For four years of plastics, this gives $\theta = 0.2$ and $\Theta = 0.5$, a typical error of 3.3%, and no echo in the errors, because all twelve bars lie between −0.13 and +0.11. By our test of Part 1, the model is <b>perfect</b>. But its forecast for the fifth year is 211 tons wrong, worse than "same as last year". Is the test wrong, then? It is not. It says that nothing more can be learned from the <b>past</b>, but it cannot say that the future will be like the past. So perfect errors behind you and a wrong forecast before you are possible at the same time, because the world changed.</p>
<p>Which model should you try first for a new series? There are automatic searches, and they all follow one idea of K2, a price for each additional number. You will find it as AIC, $n \ln(\text{mean squared error}) + 2 \cdot (\text{number of parameters})$, and the smallest value wins.</p>
<div data-run="5"></div>
<div data-ask="13"></div>` },
    { id: 'drill4', lens: 'math', title: 'Practice: differences and surprises', html: '<div data-drills="17-20"></div>' },
    { id: 'wide', lens: 'math', title: 'A forecast without a range is half a forecast', html: R`
<p>"We will sell 1,400 tons in August." Good. But S7 taught you that the warehouse does not need the 1,400. It needs to know how <b>wrong</b> the 1,400 may be. Until now we could only measure it afterwards. A machine can tell us before, because we know where its surprises go.</p>
<p>Take smoothing, in its new clothes. One month ahead, only one surprise is unknown, so the variance is $\sigma^2$. Two months ahead, there are two. The first one moves the level by $\alpha e_{t+1}$, and this stays. The second one comes on top:</p>
$$y_{t+2} - \hat y_{t+2} = \alpha\,e_{t+1} + e_{t+2}$$
<p>And $h$ months ahead, there are $h - 1$ surprises that moved the level, and the last one. They are independent, so variances add:</p>
$$\boxed{\ \text{Var}_h = \sigma^2\,\big(1 + (h-1)\,\alpha^2\big)\ }$$
<p>With $\alpha = 0.3$ and $h = 12$: $1 + 11 \cdot 0.09 = 1.99$, so the range is 1.41 times as wide as for next month. With $\alpha = 1$ (random walk) it is $\sqrt{12} = 3.5$ times. With $\alpha = 0$ nothing ever moves the level, and the range is always the same. <b>The more your method believes the last value, the less it knows about next year.</b> This is the price of being quick.</p>
<p>For 95%, take 1.96 standard deviations on both sides (T6). The result is a fan. (Do you see the connection to S6? There, the error over a lead time was not simply $\sqrt{L}$ times as large. Now you know why.)</p>
<div data-ask="14"></div>` },
    { id: 'fan', lens: 'data', title: 'Now count', html: R`
<p>A range is a promise again: "in 95 of 100 cases, the truth is inside". Most people print this sentence and never look back. We have 531 series and 12 months, so we can count 6,372 cases. What do you expect, more than 95%, or fewer? Look at some of them:</p>
<div data-fig="fan"></div>
<p>Over all series, <b>90%</b> are inside, and not 95%. It sounds nearly right, but look at the other side. 10% are outside, twice as many as promised. If you forget that the range grows, it becomes much worse, and after 12 months only 73% are inside.</p>
<p>Now think of the warehouse. Somebody reads "95%" and plans for 1 shortage in 20, but he gets 1 in 10. He will not blame the bell curve. He will blame you.</p>
<div data-ask="15"></div>` },
    { id: 'honest', lens: 'data', title: 'Why too narrow, and how to repair it', html: R`
<p>Is this bad luck with our 531 series? It is not. Nearly every method gives ranges that are too narrow, and the reasons are always the same. Our formula has counted the surprises of the machine. What has it forgotten?</p>
<p>It believes that the model is <b>true</b>. It does not count the chance that the world changes its rules, as it did in year 5. It believes that $\alpha$, the season and $\sigma$ are known exactly, but they are estimates from a few years. And it believes in the bell curve, while real surprises have thicker ends (T6): a strike, a new competitor, a pandemic. All three mistakes go in the same direction. Each one makes the range too narrow, and none makes it too wide.</p>
<p>You could try to put all three into a better formula. The repair is simpler, and it only needs honesty. Go back one year and do as if you did not know it. Forecast it, and measure for each series and month: how many standard deviations was the truth away? Then take the number that 95% of the cases did not exceed. For our data it is not 1.96, but <b>2.59</b>. Use this number for the next year. Now <b>95.2%</b> are inside. The promise is true.</p>
<p class="key">Do not calculate how wrong you should be. Measure how wrong you were, at the same distance.</p>
<p>The idea works for every method, also for one that you do not understand, because it looks only at what the method said and what came.</p>
<div data-run="6"></div>
<div data-ask="16"></div>` },
    { id: 'drill5', lens: 'math', title: 'Practice: ranges', html: '<div data-drills="21-24"></div>' },
    { id: 'sleep', lens: 'sc', title: 'Zero, zero, zero, twelve', html: R`
<p>Until now, something was sold every month. But remember the map of S3: 252 of the 500 products of the British shop sell nothing in most weeks, or with wild jumps. In a warehouse for spare parts, it is often 80%. What do our methods do with zeros?</p>
<p>A pump (invented) is ordered by chance in one of four weeks, and then always 10 pieces, so on average 2.5 per week. What does smoothing with $\alpha = 0.2$ say? In the weeks without an order, it falls slowly: 2.5, 2.0, 1.6, 1.3 … Then an order of 10 comes, and it jumps to $0.2 \cdot 10 + 0.8 \cdot 1.3 = 3.0$. On average, it is right. So where is the problem?</p>
<p>Ask when you <b>use</b> the forecast. Not in a quiet week, because then you do nothing. You use it when the stock has just become smaller, so directly <b>after an order</b>. And exactly then, smoothing is always too high. The expected value after an order is</p>
$$\alpha \cdot 10 + (1 - \alpha) \cdot 2.5 = 2 + 2 = 4.0$$
<p>That is 60% too much, each time when you order. A warehouse full of pumps, and a method that is "right on average". It is the same trap as with the center of S16: an average over all weeks is no answer for the weeks that count.</p>
<div data-fig="sleep"></div>
<div data-ask="17"></div>` },
    { id: 'croston', lens: 'math', title: 'Two questions, two smoothers', html: R`
<p>Smoothing puts two different things into one number, and a zero disturbs both. In 1972, J. D. Croston suggested to keep them apart, just as S3 did with ADI and CV². <b>How much, if somebody buys? And how long until the next one?</b> Smooth both, but <b>only in weeks with an order</b>, and in all other weeks change nothing:</p>
$$\hat z \leftarrow \hat z + \alpha\,(y - \hat z), \qquad \hat p \leftarrow \hat p + \alpha\,(q - \hat p), \qquad \hat y = \frac{\hat z}{\hat p}$$
<p>$\hat z$ is the size of an order, $\hat p$ the distance between two orders, and $q$ the number of weeks since the last one. For the pump: $\hat z = 10$, $\hat p$ near 4, so the forecast stays near 2.5, also directly after an order. The saw in the figure is gone.</p>
<p>Take an example with $\hat z = 10$, $\hat p = 4$ and $\alpha = 0.2$. After 6 weeks an order of 15 comes. Then $\hat z = 10 + 0.2 \cdot 5 = 11$ and $\hat p = 4 + 0.2 \cdot 2 = 4.4$, so the forecast is $\frac{11}{4.4} = 2.5$ per week. A larger order and a longer wait have canceled each other, and this is sensible.</p>
<p>You will find [[Croston's method::Smooth the size of an order and the distance between two orders apart from each other, only when an order comes. The forecast is size divided by distance]] in SAP and in nearly every program for spare parts. {{tsb}} It is clever, it has a clear reason, and it is used everywhere. So it must be right. The next two sections test this sentence, first with mathematics and then with data.</p>
<div data-ask="18"></div>` },
    { id: 'jensen', lens: 'math', title: 'The mean of a fraction', html: R`
<p>Thirty years later, somebody looked closely. Aris Syntetos and John Boylan showed in 2001 that the method is <b>always a little too high</b>. {{syb}} The mistake is a jewel of mathematics.</p>
<p>$\hat z$ is right on average, and $\hat p$ is right on average, too, with 4. So one would think that $\frac{10}{\hat p}$ is also right on average, with 2.5. But it is <b>not</b>. Suppose that $\hat p$ is 3 half of the time and 5 half of the time. The mean of $\frac{10}{3} = 3.33$ and $\frac{10}{5} = 2$ is 2.67, and not 2.5. The curve $\frac1p$ bends upwards (T8), so a swing to the left brings more than a swing to the right takes away. This is Jensen's inequality. The mean of a fraction is not the fraction of the means.</p>
<p>How large is the mistake? Take the curve near $p$, up to the second derivative (T8): $\frac1{\hat p} \approx \frac1p - \frac{\hat p - p}{p^2} + \frac{(\hat p - p)^2}{p^3}$. In the mean, the middle part disappears, and the last one becomes $\frac{\text{Var}(\hat p)}{p^3}$. The distance between two orders has the variance $p(p-1)$ if each week has the same chance, and smoothing leaves the part $\frac{\alpha}{2-\alpha}$ of a variance. Together:</p>
$$\text{too high by} \approx \frac{\alpha}{2-\alpha}\cdot\frac{z\,(p-1)}{p^2}$$
<p>The formula also says when there is no mistake. If something is ordered every week, $p = 1$, and the part $(p - 1)$ is zero. Then Croston is ordinary smoothing. The longer the pauses and the larger $\alpha$, the more the swings of $\hat p$ count.</p>
<p>For the pump with $\alpha = 0.2$ this is $\frac{0.2}{1.8} \cdot \frac{10 \cdot 3}{16} = 0.21$, so Croston says 2.71. (In a simulation of 4,000 pumps it was 2.706.) Syntetos and Boylan repair it with a simple factor. They multiply by $1 - \frac{\alpha}{2}$, and now it is 2.44, a little too low, but closer. {{sya}}</p>
<div data-run="7"></div>
<div data-ask="19"></div>` },
    { id: 'clump', lens: 'data', title: 'The assumption that nobody checks', html: R`
<p>The mathematics is repaired. Now real products: the 252 slow ones of the British shop, 24 weeks to start, 23 weeks to test. We ask Croston's question: how good is the forecast directly after a sale? By everything that we have said, smoothing should be too high.</p>
<div data-fig="clump"></div>
<p>The result is a surprise. After a week with a sale, smoothing says 14.9 pieces, and Croston 12.8. But really <b>18.6</b> came. After a week without a sale, it was 4.8. So smoothing was not too high. It was too <b>low</b>, and Croston was even lower!</p>
<p>When a proved result fails, one of its conditions is broken. Look back at the small print: "if each week has the same chance". Croston believes that the orders come independently, like coins. Test it. In this shop, a week with a sale follows with a chance of <b>61%</b> after a sale, and with 38% after a quiet week. If you shuffle the weeks of each product, it is 54% and 44%. (These are not equal either, because some products simply sell more often.) So sales come in <b>clumps</b>. Christmas candles sell in November, and then not at all. A gift is in fashion, and then it is not.</p>
<p>For clumps, the "stupid" jump of smoothing after a sale is just right. A sale is news. For real spare parts, where machines break independently, Croston's idea is right. There a sale is no news at all. <b>The best method depends on the reason for the zeros.</b> And you can test the reason with one line of code, before you choose.</p>
<div data-run="8"></div>
<div data-ask="20"></div>` },
    { id: 'zero', lens: 'data', title: 'The champion who sells nothing', html: R`
<p>How would you have noticed all this without looking so closely? By comparing the methods in a table, of course. Do it as in S6, by the WAPE: how many of 100 pieces were forecast wrongly?</p>
${tab(['252 slow products', 'WAPE', 'Bias'], [['Always zero', '<b>100%</b>', '−100%'], ['Smoothing, α = 0.2', '94.6%', '−18%'], ['Croston, α = 0.1', '104.3%', '−32%'], ['Croston, α = 0.2', '98.2%', '−20%'], ['Corrected, α = 0.2', '96.3%', '−28%']])}
<p>The forecast "nobody will ever buy anything" is better than Croston with $\alpha = 0.1$! If you had trusted this table, you would have thrown away all your work and ordered nothing. You know the reason from S6: the absolute error rewards the <b>median</b>. If a product sells in fewer than half of the weeks, its median is zero. This is true for 42% of these products. The judge is not broken. He judges something that you do not want.</p>
<p>So never use WAPE or MAE for products that sleep. Look at the bias. Use squared errors, which reward the mean. Or best: ask what you really need. For stock you do not need <b>one</b> number. You need the chance that 1, 2, 3 pieces are ordered during the lead time. For slow parts, this is the Poisson distribution of S18, and the forecast only brings its mean.</p>
<p>And one last case: a product that <b>dies</b>. Croston only learns when an order comes. If nobody ever orders again, he never learns it, and the forecast stays at 2.5 forever. Teunter, Syntetos and Babai therefore smooth the <b>chance</b> of an order in every week, also in the quiet ones. {{tsb}} Then the forecast goes to zero, and an alarm can ask: shall we still keep it?</p>
<div data-ask="21"></div>` },
    { id: 'drill6', lens: 'math', title: 'Practice: slow products', html: '<div data-drills="25-28"></div>' },
    { id: 'start', lens: 'data', title: 'Five at the start', html: R`
<p>You have built everything that stands in the list of a planning system. Which one should you choose? One product in one year could not tell us. Now take the 531 series, and five methods. All of them get 72 months and must forecast the next 12 at once:</p>
<ul><li><b>Same month last year.</b> Free.</li>
<li><b>Season and smoothing.</b> Take the season out with the table of factors, smooth, put it back. S6 in ten lines.</li>
<li><b>Theta.</b> The same, plus <b>half</b> of the slope of a straight line. This method won the M3 competition, and nobody understood why, until Hyndman and Billah showed in 2003 that it is only smoothing with a small drift. {{hbl}}</li>
<li><b>Holt-Winters</b> with a fading trend, 600 combinations of its four numbers for each series.</li>
<li><b>ARIMA</b>, the airline model, 190 combinations.</li></ul>
<p>The judge is the mean error, divided by the error of "same month last year" in the past. This is the MASE of S6 with a yearly step. Below 1 is better than the free method was. And we do it three times, with three different test years, because K4 has shown how much one test is worth.</p>
<p>You have seen that Holt-Winters contains smoothing as a special case, and that the airline model understands more than both. So more knowledge stands at the bottom of the list. What do you bet?</p>
<div data-ask="22"></div>` },
    { id: 'result', lens: 'data', title: 'The result', html: R`
<p>Look at year 1, then at year 2 and year 3. Which method is never the best and never bad?</p>
<div data-fig="race"></div>
<p>The old story again. The two <b>simplest</b> serious methods win: season and smoothing, and theta. Holt-Winters and ARIMA are more clever, and 4 to 8% worse. How can a method lose against its own special case? It could always choose the simple version, but it must <b>find out</b> from 60 or 72 numbers that this is the best one. While it searches, it learns noise. And the difference is real: over 531 series, smoothing is 0.038 better than Holt-Winters, with a standard error of 0.012. In the M3 competition with 3,003 series, the organizers came to the same conclusion in the year 2000: methods that are statistically more complex are not necessarily more accurate. {{m3c}}</p>
<p>But look at the last line. The mean of the four is <b>better than each of them</b>, in all three years. In the last one, it beats smoothing for 61% of the series. So the clever methods are not useless. They make <b>other</b> mistakes, and this is all that a mean needs (K4).</p>
<p>And what about choosing the best method for each series, the one that won last year? It sounds more intelligent than a mean. Its error is 0.887, worse than always taking the simple one (0.845). You know this from S6: last year's winner was mostly lucky. Only for 19% of the series, the winner of last year wins again. With five methods, pure luck would give 20%.</p>
<div data-run="9"></div>
<div data-ask="23"></div>` },
    { id: 'groups', lens: 'sc', title: 'One method for each kind of product?', html: R`
<p>Perhaps the best method depends on the kind of product? This was the hope of S3, so go back to its four groups. The table shows weekly sales of 500 products, one week ahead, all with $\alpha = 0.2$. The measure is WAPE, and for the two sleepy groups you know now how careful you must be with it:</p>
${tab(['Group', 'Products', 'Last week again', 'Smoothing', 'Croston', 'Corrected'], [['Smooth', 31, '58%', '45%', '45%', '45%'], ['Erratic', 217, '81%', '66%', '67%', '65%'], ['Intermittent', 46, '114%', '97%', '100%', '98%'], ['Lumpy', 206, '106%', '95%', '98%', '96%']])}
<p>Read it along the rows, and then down the columns. Along a row, the last three numbers are nearly the same. Down a column, they are very different. This is the most important table of the lesson. A better formula wins one or two points. The <b>kind of product</b> decides about fifty.</p>
<p>So are the groups useless, if they do not change the formula? On the contrary, they tell you where your <b>time</b> should go:</p>
${tab(['Group', 'What to do'], [['Smooth', 'Season and smoothing, or the mean of a few methods. Automatic.'], ['Erratic', 'The same formula. Your time goes into the <b>reasons</b>: promotions, large customers (S3).'], ['Intermittent', 'First test for clumps. Independent: Croston, corrected. And plan the stock with the Poisson distribution (S18).'], ['Lumpy', 'No formula helps. Ask the customer, or make to order.']])}
<p>A formula can only find what the past knows. For the smooth products this is a lot, so let the formula work and go away. For the lumpy ones it is nearly nothing. There, one telephone call to the largest customer knows more than all the methods of this lesson.</p>
<div data-ask="24"></div>` },
    { id: 'report', lens: 'sc', title: 'Three letters', html: R`
<p>Three letters. Each of them uses a word of this lesson, and none of them uses it as you do now.</p>
<p>A software company writes to your boss: "Our new system uses ARIMA with artificial intelligence. It chooses the best of 40 models for each of your 531 products, while your simple smoothing is from the 1950s. The price is 60,000 dollars a year."</p>
<div data-essay="0"></div>
<p>The head of the warehouse is angry: "You promised 95%, and I planned with it. In 60 of 531 cases last month, the demand was outside of your range!"</p>
<div data-essay="1"></div>
<p>The manager of spare parts asks: "Our system offers 'Croston' in a list, and everybody says it is made for slow parts. Shall I switch it on for all 8,000 of them?"</p>
<div data-essay="2"></div>` },
    { id: 'drill7', lens: 'data', title: 'Practice: the race', html: '<div data-drills="29-31"></div>' }],
  mine: [[R`Explain it`, R`Explain why a good forecast is not one with small errors, but one whose errors have no echo. Use the coins and one planner who always reacts too late.`], [R`Use it`, R`Take a number about yourself that you can write down for some weeks, such as sleep or steps. Does a high day follow a high day? Would you forecast tomorrow with the last value, with the mean, or with something between?`], [R`Doubt it`, R`A program offers a forecast with a range of 95%. How can you check this promise with the data of last year, and what do you do if only 85% were inside?`]],
  asks: [
    { q: 'You shuffle the 60 months of a sales series. What stays the same?', opts: [['Mean and standard deviation', 'They do not know the order.'], ['The trend', 'It is gone. A trend is an order.'], ['The forecast for next month', 'Smoothing gives other weights to other months now.']] },
    { q: 'A series has a strong season of 12 months. What do you expect at lag 6?', opts: [['A negative bar', 'Half a year after the peak comes the valley.'], ['A bar near 1', 'This would be lag 12.'], ['Zero', 'Only if there were no season.']] },
    { q: 'The errors of your forecast have the autocorrelation 0.5 at lag 1, with 100 values. What do you do?', opts: [['Improve the method: it learns too slowly', 'The band is ±0.2. After an error upwards comes another one. This is information that you do not use.'], ['Nothing, all forecasts have errors', 'But good errors have no echo.'], ['Take a wider range', 'First take the information, then the range.']] },
    { q: 'Why do you take the mean of exactly 12 months to remove a season?', opts: [['Each month of the year is in it once', 'So highs and lows are always complete.'], ['12 is a large number', 'With 11 or 13, the season stays partly inside.'], ['Because a year has four quarters', 'With quarters you would take 4.']] },
    { q: 'In Holt-Winters, the season is learned with γ = 0. What does this mean?', opts: [['The factors of the first year stay forever', 'No news is accepted.'], ['There is no season', 'There is one, but it is frozen.'], ['Only the last year counts', 'This would be γ = 1.']] },
    { q: 'A method has the smallest error one month ahead. You need a plan for 12 months. What do you check?', opts: [['The errors 12 months ahead, on years that were not used', 'Choose with the distance at which you will use it.'], ['Nothing, the best is the best', 'It was the best in another job.'], ['If its formula is modern', 'This does not matter.']] },
    { q: 'φ = 0.6. Yesterday was 50 above the mean. What do you expect for today, above the mean?', opts: [['30', '0.6 · 50.'], ['50', 'This would be a random walk.'], ['0', 'This would be white noise.']] },
    { q: 'A shop has φ = 0.95. For three months it is much worse than normal. What is the first explanation?', opts: [['Perhaps nothing special. Such a system has long bad times by chance', 'Its swing is 3.2 times the daily surprise, and it forgets slowly.'], ['The new manager is bad', 'Maybe. But first ask how often this happens without any reason.'], ['The data are wrong', 'They look exactly as this machine makes them.']] },
    { q: 'What is the best forecast for a random walk, one year ahead?', opts: [['The last value', 'All surprises until today stay, and the future ones have the mean 0.'], ['The mean of all values', 'It has no mean to which it returns.'], ['The line through the last months', 'The line is an illusion.']] },
    { q: 'A picture of echoes shows one bar of −0.4, and then nothing. Which machine is it?', opts: [['MA(1)', 'A memory of exactly one step.'], ['AR(1)', 'There, the bars become smaller step by step: −0.4, +0.16, −0.06.'], ['A random walk', 'Its bars are all high, and fall very slowly.']] },
    { q: 'After one more difference, the variance rises, and r₁ is −0.52. What happened?', opts: [['You have taken one difference too many', 'Differences of noise have r₁ = −0.5.'], ['You need another difference', 'It becomes worse with each one.'], ['The series is perfect now', 'You made an echo that was not there.']] },
    { q: 'Smoothing with α = 0.3 is the best forecast for which ARIMA(0,1,1)?', opts: [['θ = 0.7', 'α = 1 − θ.'], ['θ = 0.3', 'This is α = 0.7.'], ['It has nothing to do with ARIMA', 'You have just proved it.']] },
    { q: 'For a series, smoothing chooses α = 1. What do you expect for r₁ of the changes?', opts: [['About zero', 'θ = 0: the series is a random walk, and its changes are noise.'], ['About −0.5', 'This belongs to α near 0.'], ['About +1', 'Then the changes would be nearly constant.']] },
    { q: 'The errors of the airline model have no echo at all. Is its forecast for next year good?', opts: [['Nobody knows. It has used the past well, that is all', 'If the growth ends, no past can tell you.'], ['Yes, certainly', 'For the plastics, it was worse than the free rule.'], ['No, errors must have an echo', 'It is good that they have none.']] },
    { q: 'Two methods, α = 0.1 and α = 0.8, have the same error next month. Which one has the narrower range in a year?', opts: [['α = 0.1', '1 + 11 · 0.01 against 1 + 11 · 0.64.'], ['α = 0.8', 'It moves with each surprise, so it can be anywhere in a year.'], ['Both the same', 'Only for the next month.']] },
    { q: 'A software says "95%". In the past, 85% of the truths were inside. What do you tell the warehouse?', opts: [['That this range is really an 85% range', 'Count beats formula.'], ['That it is 95%, because the software says so', 'It is a promise that was not kept.'], ['That the data were wrong', 'The data are the judge.']] },
    { q: 'Why do you measure the factor 2.59 one year back, and not on the same year?', opts: [['Otherwise the answer would be known already', 'The factor must work for a year that it has not seen.'], ['Because old data are better', 'Usually they are a little worse.'], ['It does not matter', 'On the same year you always reach exactly 95%, and learn nothing.']] },
    { q: 'Smoothing is right on average for the pump. Why is it still a problem?', opts: [['It is too high exactly when you use it', 'After an order, you look at the stock and buy.'], ['It is not right on average', 'It is.'], ['It is too slow to calculate', 'One multiplication.']] },
    { q: 'What does Croston do in a week without an order?', opts: [['Nothing, only the counter q goes up', 'Size and distance learn only when an order comes.'], ['It lowers the forecast', 'This is what smoothing does.'], ['It sets the forecast to zero', 'Then nobody would have stock.']] },
    { q: 'p̂ is 2 or 6, each half of the time. What is the mean of 12/p̂?', opts: [['4', '(6 + 2) / 2. And 12/4 would be 3.'], ['3', 'This is 12 divided by the mean of p̂.'], ['8', 'You added 6 and 2.']] },
    { q: 'Which products come in clumps?', opts: [['Calendars for the new year', 'All sales are together in a few weeks.'], ['Fuses for 5,000 machines that break independently', 'Here each week has nearly the same chance.'], ['Toilet paper in a normal year', 'It sells every week.']] },
    { q: 'A colleague has a new method for slow parts with a WAPE of 99%. The old one has 104%. What do you ask?', opts: [['What does it forecast? And what is the bias?', 'Perhaps it only says "almost zero".'], ['Nothing, 99 is less than 104', 'Zero has 100, and is useless.'], ['If it uses ARIMA', 'The name does not matter.']] },
    { q: 'How does theta differ from "season and smoothing"?', opts: [['It adds half of the slope of a straight line', 'A trend, but a careful one.'], ['It uses a neural network', 'It is older than most of them.'], ['It has no season', 'It takes the season out in the same way.']] },
    { q: 'Holt-Winters and ARIMA lose against smoothing. Why keep them?', opts: [['In a mean, their different mistakes cancel', 'The mean of four is better than the best one.'], ['Because they look better in a report', 'Honest, but no reason.'], ['Do not keep them', 'You would lose the best result of the race.']] },
    { q: 'You have one day for the forecasts of 500 products. How do you use it?', opts: [['Find out why the 20 largest erratic products jump', 'The kind of product decides much more than the formula.'], ['Try ten more formulas', 'It brings one or two points.'], ['Change all forecasts a little by hand', 'You saw in S6 how this ends.']] }],
  essays: [
    { q: 'Answer the software company for your boss. Which numbers do you have, and which test do you offer them?', min: 60, answer: 'Dear Sir or Madam, thank you for your offer. We have tested exactly this question with 531 monthly series. An ARIMA model with 190 combinations for each series had an error of 0.876, compared with the same month last year. Our simple smoothing had 0.845, so ARIMA was 4% worse. Choosing the best method of the last year for each series was also worse, 0.887. The winner of last year won again in only 19% of the cases. The more models you try, the more luck you choose. The only thing that beats our smoothing is the mean of four methods, with 0.830, and this costs us one line of code. We are still curious. Please take our data until last December, and send us forecasts for the next twelve months. We will compare them with the real sales, by the same rule for you and for us. If you are clearly better, and if the saving in stock is higher than 60,000 dollars a year, we will talk again.', points: ['Gives results from new data, and not opinions about old or modern', 'Explains why choosing the best of many models picks luck', 'Offers a fair test with future data, and names the price as the limit'] },
    { q: 'Answer the head of the warehouse. What went wrong, and what do you change?', min: 60, answer: 'You are right, and I am sorry. I promised that 5% of the products would be outside of the range, so about 27 of 531. It was 60, more than twice as many. The reason is in the formula. It assumes that the model is true and that surprises follow a bell curve. In real life, customers leave, prices change, and very large orders come more often than the bell curve allows. I should have tested the promise before I gave it to you. This is what I change: I go back one year, forecast the known year, and measure how wide the range must be so that 95% of the truths are really inside. The factor is 2.6 and not 2. In my test with the following year, 95% were inside. For you it means that the safety stock for the same promise becomes about 30% larger. If this is too expensive, we should talk about which products really need 95%. And from now on, I will send you every month the share that was outside.', points: ['Admits the mistake and compares promise and result with numbers', 'Says why formulas give ranges that are too narrow', 'Changes the method, and says what the honest range costs'] },
    { q: 'Answer the manager of spare parts. What must be tested before Croston is switched on?', min: 60, answer: 'Do not switch it on for all of them yet. Croston is made for one special case: each week has the same small chance of an order, independent of the last week. Then it is better than smoothing, because it does not jump after each order. This is probable for parts that break by chance in many machines. But some of your parts are ordered in groups: for a yearly repair, for one project, or because one customer orders for three months at once. For those, the time of the orders is not a coin. Here is a simple test. For each part, count how often an order follows directly after a week with an order, and how often after a quiet week. If both shares are nearly the same, take Croston, with the correction of Syntetos and Boylan, because the original is too high. If orders come in clumps, ask for the reason, and plan with it. And please do not judge the result by the average error. For slow parts, a forecast of zero looks best there. Judge it by stock and by missing parts.', points: ['Names the assumption: the same chance each week, independent', 'Describes a test with the company\'s own data', 'Warns of the average error as a judge, or mentions the correction'] }],
  runs: [
    { task: 'Calculate the echo of the sales of plastics for the lags 1 to 14. Then look at the changes from month to month.', files: 1, start: IMP + R`
y = pd.read_csv("plastics.csv").sales.to_numpy(float)

def echo(y, k):
    d = y - y.mean()
    return

print("band: +-", round(2 / np.sqrt(len(y)), 2))
print("sales:  ", np.round([echo(y, k) for k in range(1, 15)], 2))
print("changes:", np.round([echo(np.diff(y), k) for k in range(1, 15)], 2))`, check: R`
assert abs(echo(y, 1) - .8666) < .005 and abs(echo(y, 12) - .68) < .01, "Multiply each value with the one k steps before, add up, and divide by the sum of all squares"
assert abs(echo(np.array([4., 6, 8, 6, 6]), 2) + .5) < 1e-9`, hint: '<code>(d[k:] * d[:-k]).sum() / (d * d).sum()</code>', answer: IMP + R`
y = pd.read_csv("plastics.csv").sales.to_numpy(float)

def echo(y, k):
    d = y - y.mean()
    return (d[k:] * d[:-k]).sum() / (d * d).sum()

print("band: +-", round(2 / np.sqrt(len(y)), 2))
print("sales:  ", np.round([echo(y, k) for k in range(1, 15)], 2))
print("changes:", np.round([echo(np.diff(y), k) for k in range(1, 15)], 2))`, done: 'The season is in both rows: negative at 6, positive at 12. It does not disappear by taking the changes from month to month.' },
    { task: 'Take the season out of the first four years. <code>calm</code>: the mean of 12 months around each month (half of the first, 11 whole ones, half of the last).', files: 1, start: IMP + R`
y = pd.read_csv("plastics.csv").sales.to_numpy(float)[:48]

calm = np.full(48, np.nan)
for t in range(6, 42):
    calm[t] =

ratio = y / calm
factor = np.array([np.nanmean(ratio[m::12]) for m in range(12)])       # the mean for each month of the year
factor = factor / factor.mean()
print("factors:", factor.round(3))
print("without season:", (y / np.tile(factor, 4)).round()[-12:])`, check: R`
assert abs(factor[7] - 1.244) < .002 and abs(factor[1] - .704) < .002, "Half of y[t-6], y[t-5] to y[t+5], half of y[t+6], divided by 12"`, hint: '<code>(y[t-6] / 2 + y[t-5:t+6].sum() + y[t+6] / 2) / 12</code>', answer: IMP + R`
y = pd.read_csv("plastics.csv").sales.to_numpy(float)[:48]

calm = np.full(48, np.nan)
for t in range(6, 42):
    calm[t] = (y[t-6] / 2 + y[t-5:t+6].sum() + y[t+6] / 2) / 12

ratio = y / calm
factor = np.array([np.nanmean(ratio[m::12]) for m in range(12)])       # the mean for each month of the year
factor = factor / factor.mean()
print("factors:", factor.round(3))
print("without season:", (y / np.tile(factor, 4)).round()[-12:])`, done: 'Look at the last line. Without the season, the fourth year rises from about 1,200 to more than 1,400. December was very strong, and now you see it.' },
    { task: 'Holt-Winters. Write the three lines. Then the computer looks for the best three numbers, one month ahead, and we test the fifth year.', files: 1, start: IMP + R`from scipy.optimize import minimize
y = pd.read_csv("plastics.csv").sales.to_numpy(float)
past, future = y[:48], y[48:]

def holt_winters(y, a, b, c, H=12):
    level = y[:12].mean()
    growth = (y[12:24].mean() - level) / 12
    s = list(y[:12] / level)                                 # one factor for each month, s[t - 12] is last year
    errors = []
    for t in range(12, len(y)):
        errors.append(y[t] - (level + growth) * s[t - 12])
        new =
        growth =
        s.append(                                           )
        level = new
    return np.array(errors), np.array([(level + h * growth) * s[len(y) - 13 + h] for h in range(1, H + 1)])

best = minimize(lambda p: (holt_winters(past, *p)[0] ** 2).sum(), (0.7, 0.05, 0.3), bounds=[(0.01, 0.99)] * 3).x
errors, year5 = holt_winters(past, *best)
print("alpha, beta, gamma:", best.round(2))
print(f"one month ahead {np.sqrt((errors ** 2).mean()):.0f} tons,  fifth year {abs(year5 - future).mean():.0f} tons")
print(f"same month as last year: {abs(past[-12:] - future).mean():.0f} tons")`, check: R`
e, f = holt_winters(past, .5, .1, .2)
assert abs(np.sqrt((errors ** 2).mean()) - 40) < 1.5, "Level: a * y[t] / s[t-12] + (1 - a) * (level + growth). Growth: b * (new - level) + ... Season: c * y[t] / new + ..."
assert abs(abs(year5 - future).mean() - 244) < 12`, hint: '<code>new = a * y[t] / s[t - 12] + (1 - a) * (level + growth)</code><br><code>growth = b * (new - level) + (1 - b) * growth</code><br><code>c * y[t] / new + (1 - c) * s[t - 12]</code>', answer: IMP + R`from scipy.optimize import minimize
y = pd.read_csv("plastics.csv").sales.to_numpy(float)
past, future = y[:48], y[48:]

def holt_winters(y, a, b, c, H=12):
    level = y[:12].mean()
    growth = (y[12:24].mean() - level) / 12
    s = list(y[:12] / level)                                 # one factor for each month, s[t - 12] is last year
    errors = []
    for t in range(12, len(y)):
        errors.append(y[t] - (level + growth) * s[t - 12])
        new = a * y[t] / s[t - 12] + (1 - a) * (level + growth)
        growth = b * (new - level) + (1 - b) * growth
        s.append(c * y[t] / new + (1 - c) * s[t - 12])
        level = new
    return np.array(errors), np.array([(level + h * growth) * s[len(y) - 13 + h] for h in range(1, H + 1)])

best = minimize(lambda p: (holt_winters(past, *p)[0] ** 2).sum(), (0.7, 0.05, 0.3), bounds=[(0.01, 0.99)] * 3).x
errors, year5 = holt_winters(past, *best)
print("alpha, beta, gamma:", best.round(2))
print(f"one month ahead {np.sqrt((errors ** 2).mean()):.0f} tons,  fifth year {abs(year5 - future).mean():.0f} tons")
print(f"same month as last year: {abs(past[-12:] - future).mean():.0f} tons")`, done: 'Forty tons in the past, 244 in the future. Try 0.2, 0.05, 0.1 by hand. The past becomes worse, and the fifth year better.' },
    { task: 'A repair shop with φ = 0.8. Find φ again from the data: the slope of "today" on "yesterday". Then forecast 10 days.', start: IMP + R`
rng = np.random.default_rng(3)
y = np.empty(400)
y[0] = 40
for t in range(1, 400):
    y[t] = 40 + 0.8 * (y[t - 1] - 40) + rng.normal(0, 5)

d = y - y.mean()
phi =
surprise = np.std(d[1:] - phi * d[:-1])
print("phi", round(phi, 3), " surprise", round(surprise, 2))
print("swing: measured", y.std().round(2), " by the formula", (surprise / np.sqrt(1 - phi ** 2)).round(2))
print("today", y[-1].round(1), " next 10 days", (y.mean() + phi ** np.arange(1, 11) * d[-1]).round(1))`, check: R`
assert abs(phi - (d[1:] * d[:-1]).sum() / (d[:-1] ** 2).sum()) < .01, "The slope without an intercept: sum of x times y, divided by the sum of x squared"`, hint: '<code>(d[1:] * d[:-1]).sum() / (d[:-1] ** 2).sum()</code>', answer: IMP + R`
rng = np.random.default_rng(3)
y = np.empty(400)
y[0] = 40
for t in range(1, 400):
    y[t] = 40 + 0.8 * (y[t - 1] - 40) + rng.normal(0, 5)

d = y - y.mean()
phi = (d[1:] * d[:-1]).sum() / (d[:-1] ** 2).sum()
surprise = np.std(d[1:] - phi * d[:-1])
print("phi", round(phi, 3), " surprise", round(surprise, 2))
print("swing: measured", y.std().round(2), " by the formula", (surprise / np.sqrt(1 - phi ** 2)).round(2))
print("today", y[-1].round(1), " next 10 days", (y.mean() + phi ** np.arange(1, 11) * d[-1]).round(1))`, done: 'A regression on itself, with the formula of K1. And the forecast returns to the mean, step by step.' },
    { files: 1, task: 'The proof, tested on 531 real series. <code>theory</code>: which echo at lag 1 must the changes have, if smoothing with this α is the right model?', start: IMP + R`from series import load, season, smooth

Y, kind = load()
X = Y[:, :72]
D = X / season(X)[:, (np.arange(72) - 72) % 12]               # without season
_, alpha, _ = smooth(D)                                      # the best alpha of each series

c = np.diff(D, axis=1)
c = c - c.mean(axis=1, keepdims=True)
r1 = (c[:, 1:] * c[:, :-1]).sum(axis=1) / (c * c).sum(axis=1)

theta = 1 - alpha
theory =

t = pd.DataFrame({"alpha": pd.cut(alpha, [0, 0.21, 0.41, 0.61, 1]), "measured": r1, "theory": theory})
print(t.groupby("alpha", observed=True).agg(series=("measured", "size"), measured=("measured", "mean"), theory=("theory", "mean")).round(2))
print("negative echo:", (r1 < 0).mean().round(3), " correlation of the two:", np.corrcoef(r1, theory)[0, 1].round(2))`, check: R`
assert np.allclose(theory, -(1 - alpha) / (1 + (1 - alpha) ** 2)), "The echo of an MA(1): minus theta, divided by 1 plus theta squared"`, hint: '<code>-theta / (1 + theta ** 2)</code>', answer: IMP + R`from series import load, season, smooth

Y, kind = load()
X = Y[:, :72]
D = X / season(X)[:, (np.arange(72) - 72) % 12]               # without season
_, alpha, _ = smooth(D)                                      # the best alpha of each series

c = np.diff(D, axis=1)
c = c - c.mean(axis=1, keepdims=True)
r1 = (c[:, 1:] * c[:, :-1]).sum(axis=1) / (c * c).sum(axis=1)

theta = 1 - alpha
theory = -theta / (1 + theta ** 2)

t = pd.DataFrame({"alpha": pd.cut(alpha, [0, 0.21, 0.41, 0.61, 1]), "measured": r1, "theory": theory})
print(t.groupby("alpha", observed=True).agg(series=("measured", "size"), measured=("measured", "mean"), theory=("theory", "mean")).round(2))
print("negative echo:", (r1 < 0).mean().round(3), " correlation of the two:", np.corrcoef(r1, theory)[0, 1].round(2))`, done: 'Two calculations that know nothing of each other, on data from hundreds of companies, and they agree. This is a good moment in the life of a formula.' },
    { files: 1, task: 'The airline model for four years of plastics. Turn the formula around, and write the surprise of each month. Then the program tries 190 pairs.', start: IMP + R`
y = pd.read_csv("plastics.csv").sales.to_numpy(float)
z = np.log(y[:48])
w = np.diff(z)
w = w[12:] - w[:-12]                                          # the change, compared with the change one year before

def surprises(a, b):
    e = np.zeros(len(w) + 13)                                 # 13 zeros, then the surprises
    for t in range(13, len(e)):
        e[t] = w[t - 13]
    return e

_, a, b = min(((surprises(a, b)[13:] ** 2).sum(), a, b) for a in np.arange(-0.9, 1, 0.1) for b in np.arange(0, 1, 0.1))
e = surprises(a, b)
print(f"theta {a:.1f}, THETA {b:.1f}, typical error {np.sqrt((e[13:] ** 2).mean()):.1%}")

for h in range(12):                                           # future surprises are 0
    e = np.append(e, 0)
    z = np.append(z, z[-1] + z[-12] - z[-13] - a * e[-2] - b * e[-13] + a * b * e[-14])
year5 = np.exp(z[-12:])
print("forecast", year5.round(), "\nerror in the fifth year:", abs(year5 - y[48:]).mean().round(), "tons")`, check: R`
assert abs(a - .2) < .01 and abs(b - .5) < .01, f"theta {a:.1f}, THETA {b:.1f}. Add a times the last surprise, b times the one 12 months ago, and subtract a * b times the one 13 months ago"`, hint: '<code>w[t - 13] + a * e[t - 1] + b * e[t - 12] - a * b * e[t - 13]</code>', answer: IMP + R`
y = pd.read_csv("plastics.csv").sales.to_numpy(float)
z = np.log(y[:48])
w = np.diff(z)
w = w[12:] - w[:-12]                                          # the change, compared with the change one year before

def surprises(a, b):
    e = np.zeros(len(w) + 13)                                 # 13 zeros, then the surprises
    for t in range(13, len(e)):
        e[t] = w[t - 13] + a * e[t - 1] + b * e[t - 12] - a * b * e[t - 13]
    return e

_, a, b = min(((surprises(a, b)[13:] ** 2).sum(), a, b) for a in np.arange(-0.9, 1, 0.1) for b in np.arange(0, 1, 0.1))
e = surprises(a, b)
print(f"theta {a:.1f}, THETA {b:.1f}, typical error {np.sqrt((e[13:] ** 2).mean()):.1%}")

for h in range(12):                                           # future surprises are 0
    e = np.append(e, 0)
    z = np.append(z, z[-1] + z[-12] - z[-13] - a * e[-2] - b * e[-13] + a * b * e[-14])
year5 = np.exp(z[-12:])
print("forecast", year5.round(), "\nerror in the fifth year:", abs(year5 - y[48:]).mean().round(), "tons")`, done: 'You have written an ARIMA model with one line of thinking. In a library it is a function with 30 options.' },
    { files: 1, task: 'Are 95% really 95%? Write the standard deviation for h = 1 … 12 months ahead. Then measure the honest factor one year back.', start: IMP + R`from series import load, season, smooth

Y, kind = load()
h = np.arange(1, 13)

def look(X, truth):
    """how many standard deviations was the truth away? one number for each series and month"""
    f, n = season(X), X.shape[1]
    level, alpha, sigma = smooth(X / f[:, (np.arange(n) - n) % 12])
    a, s = alpha[:, None], sigma[:, None]
    width =
    return abs(truth - level[:, None] * f) / (width * f)

now = look(Y[:, :72], Y[:, 72:])
print("inside 1.96:", (now <= 1.96).mean().round(3))
factor = np.quantile(look(Y[:, :60], Y[:, 60:72]), 0.95)
print("honest factor from the year before:", factor.round(2), " inside now:", (now <= factor).mean().round(3))`, check: R`
assert abs((now <= 1.96).mean() - .904) < .003, f"{(now <= 1.96).mean():.3f}. The variance is sigma squared times 1 + (h - 1) alpha squared"`, hint: '<code>s * np.sqrt(1 + (h - 1) * a ** 2)</code>', answer: IMP + R`from series import load, season, smooth

Y, kind = load()
h = np.arange(1, 13)

def look(X, truth):
    """how many standard deviations was the truth away? one number for each series and month"""
    f, n = season(X), X.shape[1]
    level, alpha, sigma = smooth(X / f[:, (np.arange(n) - n) % 12])
    a, s = alpha[:, None], sigma[:, None]
    width = s * np.sqrt(1 + (h - 1) * a ** 2)
    return abs(truth - level[:, None] * f) / (width * f)

now = look(Y[:, :72], Y[:, 72:])
print("inside 1.96:", (now <= 1.96).mean().round(3))
factor = np.quantile(look(Y[:, :60], Y[:, 60:72]), 0.95)
print("honest factor from the year before:", factor.round(2), " inside now:", (now <= factor).mean().round(3))`, done: '2.59, and the promise is kept. This little trick works for every method, also for the trees of K4, and you will use it again in stage 6.' },
    { task: 'Croston for 2,000 pumps at once. Write the two lines that learn, and only in weeks with an order. How high is the forecast on average? The truth is 2.5.', start: IMP + R`
rng = np.random.default_rng(0)
orders = np.where(rng.random((2000, 500)) < 0.25, 10, 0)       # 10 pieces, in one of four weeks

for a in (0.1, 0.2, 0.3):
    size, gap, wait = np.full(2000, 10.0), np.full(2000, 4.0), np.ones(2000)
    level, said, after, smoothing = np.full(2000, 2.5), [], [], []
    for t in range(500):
        y = orders[:, t]
        some = y > 0                                          # True for the pumps with an order this week
        size =
        gap =
        wait = np.where(some, 1, wait + 1)
        level = level + a * (y - level)
        if t >= 100:
            said.append((size / gap).mean())
            after.append((size / gap)[some].mean())
            smoothing.append(level[some].mean())
    print(f"alpha {a}: Croston {np.mean(said):.3f}, corrected {np.mean(said) * (1 - a / 2):.3f}. After an order: Croston {np.mean(after):.2f}, smoothing {np.mean(smoothing):.2f}")`, check: R`
assert abs(np.mean(said) - 2.826) < .03, f"{np.mean(said):.3f}. np.where(some, new value, old value)"
assert np.allclose(size, 10)`, hint: '<code>np.where(some, size + a * (y - size), size)</code> and <code>np.where(some, gap + a * (wait - gap), gap)</code>', answer: IMP + R`
rng = np.random.default_rng(0)
orders = np.where(rng.random((2000, 500)) < 0.25, 10, 0)       # 10 pieces, in one of four weeks

for a in (0.1, 0.2, 0.3):
    size, gap, wait = np.full(2000, 10.0), np.full(2000, 4.0), np.ones(2000)
    level, said, after, smoothing = np.full(2000, 2.5), [], [], []
    for t in range(500):
        y = orders[:, t]
        some = y > 0                                          # True for the pumps with an order this week
        size = np.where(some, size + a * (y - size), size)
        gap = np.where(some, gap + a * (wait - gap), gap)
        wait = np.where(some, 1, wait + 1)
        level = level + a * (y - level)
        if t >= 100:
            said.append((size / gap).mean())
            after.append((size / gap)[some].mean())
            smoothing.append(level[some].mean())
    print(f"alpha {a}: Croston {np.mean(said):.3f}, corrected {np.mean(said) * (1 - a / 2):.3f}. After an order: Croston {np.mean(after):.2f}, smoothing {np.mean(smoothing):.2f}")`, done: 'The formula says 2.60, 2.71 and 2.83. After an order, smoothing is far too high. For pumps, Croston is right.' },
    { files: 1, task: 'And the real shop? Take all products that sell in fewer than 76% of the weeks. How often does a sale follow a sale, and how often a quiet week?', start: IMP + R`
w = pd.read_csv("weekly.csv")
W = w.pivot(index="code", columns="week", values="units").reindex(columns=range(1, 49)).fillna(0).to_numpy()
slow = W[48 / (W > 0).sum(axis=1) >= 1.32]                     # the two sleepy groups of S3
sold = slow > 0

def follow(sold):
    today, tomorrow = sold[:, :-1], sold[:, 1:]
    after_sale =
    after_quiet =
    return after_sale, after_quiet

print(len(slow), "products")
print("real order:     after a sale %.3f, after a quiet week %.3f" % follow(sold))
rng = np.random.default_rng(0)
mixed = np.array([rng.permutation(x) for x in sold])
print("weeks shuffled: after a sale %.3f, after a quiet week %.3f" % follow(mixed))`, check: R`
assert abs(follow(sold)[0] - .605) < .003 and abs(follow(sold)[1] - .377) < .003, "Take tomorrow where today is True, and the mean. Then where it is not"`, hint: '<code>tomorrow[today].mean()</code> and <code>tomorrow[~today].mean()</code>', answer: IMP + R`
w = pd.read_csv("weekly.csv")
W = w.pivot(index="code", columns="week", values="units").reindex(columns=range(1, 49)).fillna(0).to_numpy()
slow = W[48 / (W > 0).sum(axis=1) >= 1.32]                     # the two sleepy groups of S3
sold = slow > 0

def follow(sold):
    today, tomorrow = sold[:, :-1], sold[:, 1:]
    after_sale = tomorrow[today].mean()
    after_quiet = tomorrow[~today].mean()
    return after_sale, after_quiet

print(len(slow), "products")
print("real order:     after a sale %.3f, after a quiet week %.3f" % follow(sold))
rng = np.random.default_rng(0)
mixed = np.array([rng.permutation(x) for x in sold])
print("weeks shuffled: after a sale %.3f, after a quiet week %.3f" % follow(mixed))`, done: 'The difference between the two lines is the clump. Five lines of code, and you know if Croston fits.' },
    { files: 1, wait: 60, task: 'The race of 531 series, for three test years. Add the mean of the four serious methods.', start: IMP + R`from series import load, same, simple, theta, winters, airline, error

Y, kind = load()
rows = {}
for end in (48, 60, 72):
    X, truth = Y[:, :end], Y[:, end:end + 12]
    F = {f.__name__: f(X) for f in (same, simple, theta, winters, airline)}
    F["mean of four"] =
    rows[f"months {end + 1} to {end + 12}"] = {name: error(f, truth, X).mean() for name, f in F.items()}
print(pd.DataFrame(rows).round(3))`, check: R`
assert abs(rows["months 73 to 84"]["mean of four"] - .830) < .003, "Add simple, theta, winters and airline, and divide by 4"`, hint: '<code>(F["simple"] + F["theta"] + F["winters"] + F["airline"]) / 4</code>', answer: IMP + R`from series import load, same, simple, theta, winters, airline, error

Y, kind = load()
rows = {}
for end in (48, 60, 72):
    X, truth = Y[:, :end], Y[:, end:end + 12]
    F = {f.__name__: f(X) for f in (same, simple, theta, winters, airline)}
    F["mean of four"] = (F["simple"] + F["theta"] + F["winters"] + F["airline"]) / 4
    rows[f"months {end + 1} to {end + 12}"] = {name: error(f, truth, X).mean() for name, f in F.items()}
print(pd.DataFrame(rows).round(3))`, done: 'More than a thousand models for each series, tested in a second, because each method works on all series at once. Look into the helpers: print(open("series.py").read()).' }],
  drills: [
    /* Part 1: 0-4 */
    { s: 'An echo by hand', make: r => { let y; do { y = Array.from({ length: 5 }, () => r.int(1, 12)); } while (new Set(y).size < 3); const k = r.int(1, 2), v = acf(y, 2)[k - 1], m = mean(y), d = y.map(x => x - m); return { q: `Five weeks: ${y.join(', ')}. How large is the autocorrelation at lag ${k}?`, num: v, tol: .006, hint: 'Distances from the mean. Multiply each with the one k weeks before, add, and divide by the sum of all squares.', steps: [`Mean ${fmt(m, 1)}, distances ${d.map(x => fmt(x, 1)).join(', ')}`, `Sum of squares: ${fmt(sum(d.map(x => x * x)), 2)}`, `$r_${k} = ${plain(v, 3)}$`] }; } },
    { s: 'Is it only luck?', make: r => { const n = r.int(16, 200), k = r.int(5, 9), h = 2 / root(n), B = Array.from({ length: k }, () => { let v; do { v = r.int(-45, 45) / 100; } while (Math.abs(Math.abs(v) - h) < .006); return v; }), c = B.filter(v => Math.abs(v) > h).length; return { q: `The errors of a forecast for ${n} weeks have these echoes: ${B.map(v => fmt(v, 2)).join(', ')}. How many are outside of the band ±2/√n?`, num: c, tol: .01, hint: 'Calculate the band first.', steps: [`$2 / \\sqrt{${n}} = ${plain(h, 3)}$`, `Outside: ${c}`] }; } },
    { s: 'False alarms', make: r => { const p = r.int(5, 200), k = r.pick([10, 12, 14, 20, 24]); return { q: `You check ${p} forecasts, each with ${k} echoes and a band of 95%. All errors are pure noise. How many bars do you expect outside of the band?`, num: p * k * .05, tol: .06, hint: '5% of all bars.', steps: [`$${p} \\cdot ${k} \\cdot 0.05 = ${plain(p * k * .05, 1)}$`] }; } },
    { s: 'What the last error tells you', make: r => { const f = r.int(80, 400), q = r.int(-6, 7) / 10 || .3, e = r.int(-40, 40) || 12; return { q: `Your method forecasts ${f} for next week. Its last error was ${fmt(e)} (truth minus forecast), and the errors have the autocorrelation ${fmt(q, 1)} at lag 1. What is the better forecast?`, num: f + q * e, tol: .06, hint: 'Expected next error: r₁ · last error. Add it.', steps: [`$${f} + ${q < 0 ? `(${plain(q, 1)})` : plain(q, 1)} \\cdot ${e < 0 ? `(${e})` : e} = ${plain(f + q * e, 1)}$`] }; } },
    { s: 'How many values for a narrow band?', make: r => { const b = r.pick([.05, .08, .1, .12, .15, .2, .25, .3, .4]), k = r.int(1, 9); return { q: `You want to see echoes that are larger than ${fmt(b, 2)}. How many values do you need, so that the band ±2/√n is not wider than this? (Then multiply by ${k}, because you check ${k} ${k === 1 ? 'product' : 'products'}.)`, num: Math.ceil(4 / b / b - 1e-9) * k, tol: k + .01, hint: 'n = (2 / band)²', steps: [`$(2 / ${b})^2 = ${plain(4 / b / b, 2)}$, rounded up ${Math.ceil(4 / b / b - 1e-9)}`, `$\\cdot ${k} = ${Math.ceil(4 / b / b - 1e-9) * k}$`] }; } },
    /* Part 2: 5-10 */
    { s: 'A calm line for quarters', make: r => { const y = Array.from({ length: 5 }, () => r.int(40, 200)), v = (y[0] / 2 + y[1] + y[2] + y[3] + y[4] / 2) / 4; return { q: `Sales in five quarters: ${y.join(', ')}. What is the centered mean of 4 quarters at the third one?`, num: v, tol: .03, hint: 'Half of the first, three whole ones, half of the last. Divided by 4.', steps: [`$(${plain(y[0] / 2, 1)} + ${y[1]} + ${y[2]} + ${y[3]} + ${plain(y[4] / 2, 1)}) / 4 = ${plain(v, 2)}$`] }; } },
    { s: 'From ratios to a factor', make: r => { const R4 = [0, 1, 2, 3].map(() => r.int(60, 150) / 100), k = r.int(0, 3), m = mean(R4); return { q: `The mean ratios of the four quarters are ${R4.map(v => fmt(v, 2)).join(', ')}. The factors must have the mean 1. How large is the factor of quarter ${k + 1}?`, num: R4[k] / m, tol: .004, hint: 'Divide each ratio by the mean of the four.', steps: [`Mean: ${fmt(m, 4)}`, `$${plain(R4[k], 2)} / ${plain(m, 4)} = ${plain(R4[k] / m, 3)}$`] }; } },
    { s: 'The new level', make: r => { const l = r.int(50, 400) * 2, g = r.int(-10, 20), s = r.int(60, 160) / 100, a = r.pick([.1, .2, .3, .4, .5]), y = Math.round((l + g) * s * r.int(80, 125) / 100), n = a * y / s + (1 - a) * (l + g); return { q: `Holt-Winters: level ${l}, growth ${fmt(g)}, factor of this month ${fmt(s, 2)}, α = ${fmt(a, 1)}. ${fmt(y)} pieces are sold. What is the new level?`, num: n, tol: .06, hint: 'α · sales without season + (1 − α) · (level + growth)', steps: [`Without season: $${y} / ${plain(s, 2)} = ${plain(y / s, 2)}$`, `$${plain(a, 1)} \\cdot ${plain(y / s, 2)} + ${plain(1 - a, 1)} \\cdot ${l + g} = ${plain(n, 2)}$`] }; } },
    { s: 'The new growth', make: r => { const l = r.int(100, 900), n = l + r.int(-60, 90), g = r.int(-10, 25), b = r.pick([.05, .1, .2, .3]), v = b * (n - l) + (1 - b) * g; return { q: `The level went from ${l} to ${n}. The old growth was ${fmt(g)} per month, β = ${fmt(b, 2)}. What is the new growth?`, num: v, tol: .02, hint: 'β · (new level − old level) + (1 − β) · old growth', steps: [`$${plain(b, 2)} \\cdot ${n - l < 0 ? `(${n - l})` : n - l} + ${plain(1 - b, 2)} \\cdot ${g < 0 ? `(${g})` : g} = ${plain(v, 2)}$`] }; } },
    { s: 'The new factor', make: r => { const l = r.int(80, 900), s = r.int(60, 160) / 100, y = Math.round(l * s * r.int(80, 125) / 100), c = r.pick([.05, .1, .2, .3, .5]), v = c * y / l + (1 - c) * s; return { q: `This month sold ${fmt(y)}, and the new level is ${l}. The factor of the same month last year was ${fmt(s, 2)}, γ = ${fmt(c, 2)}. What is the new factor?`, num: v, tol: .004, hint: 'γ · sales / level + (1 − γ) · old factor', steps: [`$${plain(c, 2)} \\cdot ${plain(y / l, 4)} + ${plain(1 - c, 2)} \\cdot ${plain(s, 2)} = ${plain(v, 4)}$`] }; } },
    { s: 'Some months ahead', make: r => { const l = r.int(100, 900), g = r.int(-8, 20), s = r.int(60, 160) / 100, h = r.int(2, 12), v = (l + h * g) * s; return { q: `Level ${l}, growth ${fmt(g)} per month. What does Holt-Winters forecast for ${h} months ahead, if that month has the factor ${fmt(s, 2)}?`, num: v, tol: .06, hint: '(level + h · growth) · factor', steps: [`$(${l} + ${h} \\cdot ${g < 0 ? `(${g})` : g}) \\cdot ${plain(s, 2)} = ${plain(v, 2)}$`] }; } },
    /* Part 3: 11-16 */
    { s: 'What remains of yesterday?', make: r => { const m = r.int(10, 200), f = r.int(-8, 9) / 10 || .5, y = m + (r.int(-40, 60) || 10); return { q: `A stock has the mean ${m} and φ = ${fmt(f, 1)}. Today it is ${y}. What do you expect for tomorrow?`, num: m + f * (y - m), tol: .02, hint: 'Mean + φ · distance of today.', steps: [`$${m} + ${f < 0 ? `(${plain(f, 1)})` : plain(f, 1)} \\cdot ${y - m < 0 ? `(${y - m})` : y - m} = ${plain(m + f * (y - m), 1)}$`] }; } },
    { s: 'Back to the mean', make: r => { const m = r.int(20, 200), f = r.int(50, 97) / 100, y = m + r.int(10, 90), h = r.int(2, 12), v = m + f ** h * (y - m); return { q: `Mean ${m}, φ = ${fmt(f, 2)}, today ${y}. What do you expect in ${h} days?`, num: v, tol: .06, hint: 'φ to the power of h remains.', steps: [`$${plain(f, 2)}^{${h}} = ${plain(f ** h, 4)}$`, `$${m} + ${plain(f ** h, 4)} \\cdot ${y - m} = ${plain(v, 2)}$`] }; } },
    { s: 'How far does it swing?', make: r => { const s = r.int(2, 30), f = r.int(10, 97) / 100, v = s / root(1 - f * f); return { q: `The daily surprise has the standard deviation ${s}, and φ = ${fmt(f, 2)}. How large is the standard deviation of the series itself?`, num: v, tol: .02 + .001 * v, hint: 'V = σ² / (1 − φ²), then the root.', steps: [`$${s} / \\sqrt{1 - ${plain(f * f, 4)}} = ${plain(v, 2)}$`] }; } },
    { s: 'How long is it remembered?', make: r => { const f = r.int(50, 98) / 100, q = r.pick([.5, .25, .1, .05]), h = Math.ceil(Math.log(q) / Math.log(f) - 1e-9); return { q: `φ = ${fmt(f, 2)}. After how many whole days is at most ${fmt(q * 100)}% of a shock left?`, num: h, tol: .01, hint: `φ to the power of h at most ${q}. Take logarithms, and round up.`, steps: [`$\\ln ${q} / \\ln ${plain(f, 2)} = ${plain(Math.log(q) / Math.log(f), 2)}$`, `So ${h} days`] }; } },
    { s: 'A walk without a home', make: r => { const s = r.int(2, 40), h = r.int(2, 52), y = r.int(200, 900); return { q: `A price is a random walk. Today it is ${y}, and the weekly surprise has the standard deviation ${s}. What is the upper end of the 95% range in ${h} weeks (1.96 standard deviations)?`, num: y + 1.96 * s * root(h), tol: .1 + .001 * s * root(h), hint: 'The variance grows with h, so the standard deviation with √h.', steps: [`$${s} \\cdot \\sqrt{${h}} = ${plain(s * root(h), 2)}$`, `$${y} + 1.96 \\cdot ${plain(s * root(h), 2)} = ${plain(y + 1.96 * s * root(h), 1)}$`] }; } },
    { s: 'The echo of an MA(1)', make: r => { const t = r.int(-9, 10) / 10 || .5, v = -t / (1 + t * t); return { q: `$y_t = \\mu + e_t - \\theta\\,e_{t-1}$ with θ = ${fmt(t, 1)}. How large is $r_1$?`, num: v, tol: .004, hint: '−θ / (1 + θ²)', steps: [`$${plain(-t, 1)} / ${plain(1 + t * t, 2)} = ${plain(v, 3)}$`] }; } },
    /* Part 4: 17-20 */
    { s: 'Smoothing in the clothes of ARIMA', make: r => { const f = r.int(80, 400), y = f + (r.int(-50, 60) || 20), t = r.int(1, 9) / 10; return { q: `ARIMA(0,1,1) with θ = ${fmt(t, 1)}. The forecast for this month was ${f}, and ${y} came. What is the forecast for next month?`, num: (1 - t) * y + t * f, tol: .02, hint: 'α = 1 − θ. Or: y − θ · surprise.', steps: [`Surprise: ${fmt(y - f)}`, `$${y} - ${plain(t, 1)} \\cdot ${y - f < 0 ? `(${y - f})` : y - f} = ${plain((1 - t) * y + t * f, 1)}$`] }; } },
    { s: 'What the changes reveal', make: r => { const a = r.int(5, 95) / 100, t = 1 - a, v = -t / (1 + t * t); return { q: `For a product, smoothing with α = ${fmt(a, 2)} is the right model. Which autocorrelation at lag 1 do you expect for its changes from week to week?`, num: v, tol: .004, hint: 'θ = 1 − α, then −θ / (1 + θ²).', steps: [`$\\theta = ${plain(t, 2)}$`, `$${plain(-t, 2)} / ${plain(1 + t * t, 4)} = ${plain(v, 3)}$`] }; } },
    { s: 'A difference of differences', make: r => { const a = r.int(80, 300), b = a + r.int(-40, 60), c = a + r.int(-30, 80), d = c + r.int(-50, 80); return { q: `May last year: ${a}, June last year: ${b}. May this year: ${c}, June this year: ${d}. What does the airline model look at: the change this year, minus the change last year?`, num: d - c - (b - a), tol: .01, hint: '(June − May) this year, minus (June − May) last year.', steps: [`$(${d} - ${c}) - (${b} - ${a}) = ${d - c - b + a}$`] }; } },
    { s: 'A price for each parameter', make: r => { const n = r.int(36, 150), k = r.int(1, 3), m = k + r.int(1, 4), s = r.int(40, 200), t = Math.round(s * r.int(86, 99)) / 100, v = n * Math.log(s) + 2 * k - n * Math.log(t) - 2 * m; return { q: `${n} months. Model A: ${k} ${k === 1 ? 'parameter' : 'parameters'}, mean squared error ${s}. Model B: ${m} parameters, mean squared error ${fmt(t, 2)}. How large is AIC(A) − AIC(B)? (Positive: B is better.)`, num: v, tol: .06, hint: 'AIC = n · ln(MSE) + 2 · parameters', steps: [`A: $${n} \\cdot \\ln ${s} + ${2 * k} = ${plain(n * Math.log(s) + 2 * k, 2)}$`, `B: $${n} \\cdot \\ln ${plain(t, 2)} + ${2 * m} = ${plain(n * Math.log(t) + 2 * m, 2)}$`, `Difference: ${fmt(v, 2)}`] }; } },
    /* Part 5: 21-24 */
    { s: 'The range grows', make: r => { const s = r.int(5, 80), a = r.int(1, 19) / 20, h = r.int(2, 12), v = s * root(1 + (h - 1) * a * a); return { q: `Smoothing with α = ${fmt(a, 2)}. One month ahead, the error has the standard deviation ${s}. How large is it ${h} months ahead?`, num: v, tol: .02 + .001 * v, hint: 'σ · √(1 + (h − 1)α²)', steps: [`$${s} \\cdot \\sqrt{1 + ${h - 1} \\cdot ${plain(a * a, 4)}} = ${plain(v, 2)}$`] }; } },
    { s: 'The lower end', make: r => { const f = r.int(200, 900), s = r.int(5, 50), a = r.int(1, 12) / 20, h = r.int(2, 12), z = r.pick([1.28, 1.64, 1.96, 2.59]), w = s * root(1 + (h - 1) * a * a); return { q: `The forecast is ${f} for every month, σ = ${s}, α = ${fmt(a, 2)}. What is the lower end of the range ${h} months ahead, with ${fmt(z, 2)} standard deviations?`, num: f - z * w, tol: .1, hint: 'First the standard deviation for h months.', steps: [`Standard deviation: ${fmt(w, 2)}`, `$${f} - ${plain(z, 2)} \\cdot ${plain(w, 2)} = ${plain(f - z * w, 1)}$`] }; } },
    { s: 'Was the promise kept?', make: r => { const n = r.int(10, 90) * 10, p = r.pick([80, 90, 95]), k = Math.round(n * (100 - p) / 100 * r.int(12, 30) / 10); return { q: `A program gives ${p}% ranges for ${n} products. ${k} truths were outside. How many more than promised is this?`, num: k - n * (100 - p) / 100, tol: .06, hint: 'Promised outside: 100% minus the promise.', steps: [`Promised: $${n} \\cdot ${plain((100 - p) / 100, 2)} = ${plain(n * (100 - p) / 100, 1)}$`, `${k} − ${fmt(n * (100 - p) / 100, 1)} = ${fmt(k - n * (100 - p) / 100, 1)}`] }; } },
    { s: 'An honest factor', make: r => { const D = Array.from({ length: 10 }, () => r.int(1, 39) / 10), S = [...D].sort((a, b) => a - b), k = r.pick([7, 8, 9]), s = r.int(10, 60); return { q: `Last year, the truth was so many standard deviations away from the forecast: ${D.map(v => fmt(v, 1)).join(', ')}. You take the smallest of these numbers that covers ${k} of the 10 cases. This year σ = ${s}. How wide is the range on one side?`, num: S[k - 1] * s, tol: .05, hint: `Sort the ten numbers. Take number ${k}.`, steps: [`Sorted: ${S.map(v => fmt(v, 1)).join(', ')}`, `Number ${k}: ${fmt(S[k - 1], 1)}`, `$${plain(S[k - 1], 1)} \\cdot ${s} = ${plain(S[k - 1] * s, 1)}$`] }; } },
    /* Part 6: 25-28 */
    { s: 'One step of Croston', make: r => { const z = r.int(4, 60), p = r.int(15, 80) / 10, a = r.pick([.1, .2, .3]), y = r.int(1, 90), q = r.int(1, 14), Z = z + a * (y - z), P = p + a * (q - p); return { q: `Size ${z}, distance ${fmt(p, 1)} weeks, α = ${fmt(a, 1)}. After ${q} ${q === 1 ? 'week' : 'weeks'} an order of ${y} comes. What is the new forecast per week?`, num: Z / P, tol: .01 + .002 * Z / P, hint: 'Smooth both numbers, then divide.', steps: [`Size: ${fmt(Z, 2)}, distance: ${fmt(P, 2)}`, `$${plain(Z, 2)} / ${plain(P, 2)} = ${plain(Z / P, 3)}$`] }; } },
    { s: 'After the order', make: r => { const z = r.int(2, 40), n = r.int(2, 12), a = r.int(1, 6) / 20, m = z / n, v = a * z + (1 - a) * m; return { q: `A part is ordered in one of ${n} weeks, always ${z} pieces. Smoothing uses α = ${fmt(a, 2)}. By how many percent is its forecast too high on average, directly after an order?`, num: 100 * (v / m - 1), tol: .2, hint: 'Expected value after an order: α · size + (1 − α) · mean. Compare it with the mean.', steps: [`Mean: ${fmt(m, 3)}, after an order: ${fmt(v, 3)}`, `$${plain(v, 3)} / ${plain(m, 3)} - 1 = ${plain(100 * (v / m - 1), 1)}\\%$`] }; } },
    { s: 'How much too high is Croston?', make: r => { const z = r.int(2, 60), p = r.int(2, 12), a = r.pick([.05, .1, .15, .2, .3]), v = a / (2 - a) * z * (p - 1) / p ** 2; return { q: `Orders of ${z} pieces, on average every ${p} weeks, independent. Croston uses α = ${fmt(a, 2)}. By how many pieces per week is it too high, by the formula?`, num: v, tol: .003 + .003 * v, hint: 'α/(2 − α) · z(p − 1)/p²', steps: [`$\\frac{${plain(a, 2)}}{${plain(2 - a, 2)}} \\cdot \\frac{${z} \\cdot ${p - 1}}{${p * p}} = ${plain(v, 4)}$`] }; } },
    { s: 'The mean of a fraction', make: r => { const z = r.int(6, 90), a = r.int(2, 6), b = a + r.int(1, 8), v = (z / a + z / b) / 2 - z / ((a + b) / 2); return { q: `The estimated distance is ${a} or ${b} weeks, each half of the time. The size is ${z}. By how much is the mean of size/distance larger than size/(mean distance)?`, num: v, tol: .006 + .002 * v, hint: 'Calculate both, and subtract.', steps: [`Mean of the fractions: ${fmt((z / a + z / b) / 2, 3)}`, `Fraction with the mean: ${fmt(z / ((a + b) / 2), 3)}`, `Difference: ${fmt(v, 3)}`] }; } },
    /* Part 7: 29-31 */
    { s: 'Compared with last year', make: r => { const P = Array.from({ length: 4 }, () => r.int(60, 200)), Q = P.map(v => v + (r.int(-30, 40) || 9)), T = Q.map(v => v + r.int(-30, 40)), F = T.map(v => v + r.int(-30, 30)), e = mean(T.map((v, i) => Math.abs(v - F[i]))), b = mean(Q.map((v, i) => Math.abs(v - P[i]))); return { q: `Quarters of year 1: ${P.join(', ')}. Year 2: ${Q.join(', ')}. For year 3 you forecast ${F.join(', ')}, and ${T.join(', ')} came. How large is the MASE with a yearly step?`, num: e / b, tol: .006, hint: 'Mean error of year 3, divided by the mean difference between year 2 and year 1.', steps: [`Mean error: ${fmt(e, 2)}`, `Same quarter last year: ${fmt(b, 2)}`, `${fmt(e / b, 3)}`] }; } },
    { s: 'Theta', make: r => { const l = r.int(100, 900), g = r.int(-12, 30) || 6, s = r.int(60, 160) / 100, h = r.int(1, 12), v = (l + h * g / 2) * s; return { q: `Smoothing gives the level ${l}. A straight line through the data rises by ${fmt(g)} per month. The month has the factor ${fmt(s, 2)}. What does theta forecast ${h} ${h === 1 ? 'month' : 'months'} ahead?`, num: v, tol: .06, hint: 'Only half of the slope. (level + h · slope/2) · factor', steps: [`$(${l} + ${h} \\cdot ${g < 0 ? `(${plain(g / 2, 1)})` : plain(g / 2, 1)}) \\cdot ${plain(s, 2)} = ${plain(v, 2)}$`] }; } },
    { s: 'Is the lead real?', make: r => { const n = r.pick([100, 144, 225, 400, 531]), d = r.int(5, 60) / 1000, s = r.int(10, 60) / 100, v = d / (s / root(n)); return { q: `Over ${n} series, method A is better than B by ${fmt(d, 3)} on average. The differences have the standard deviation ${fmt(s, 2)}. How many standard errors is the lead?`, num: v, tol: .02, hint: 'Standard error = standard deviation / √n', steps: [`$${plain(s, 2)} / \\sqrt{${n}} = ${plain(s / root(n), 4)}$`, `$${plain(d, 3)} / ${plain(s / root(n), 4)} = ${plain(v, 2)}$`] }; } }],
  quiz: [
    { q: 'What does an autocorrelation of 0.7 at lag 12 of monthly sales tell you?', opts: [['There is a yearly season', 'A high month was usually high last year, too.'], ['The sales grow by 70% a year', 'It says nothing about growth.'], ['The forecast is right in 70% of the cases', 'It is a correlation, and not a share.']] },
    { q: '100 values of pure noise. How wide is the band for the echoes, plus or minus?', num: .2, tol: .001, hint: '2 / √100', why: 'Everything inside may be luck.' },
    { q: 'When is a method finished?', opts: [['When its errors have no echo', 'Then the past has nothing more to say.'], ['When its errors are zero', 'Then it has learned the noise by heart.'], ['When it has three parameters', 'The number does not matter.']] },
    { q: 'Level 500, growth 4, factor 1.2. What is the forecast for 5 months ahead?', num: 624, tol: .1, hint: '(500 + 5 · 4) · 1.2', why: 'First the level of that month, then the season.' },
    { q: 'Mean 80, φ = 0.5, today 120. What do you expect in 3 days?', num: 85, tol: .01, hint: '80 + 0.5³ · 40', why: 'An eighth of the distance is left.' },
    { q: 'What happens at φ = 1?', opts: [['The series has no home any more: a random walk', 'Each surprise stays forever.'], ['The series is constant', 'It moves with each surprise.'], ['The series is white noise', 'This is φ = 0.']] },
    { q: 'Exponential smoothing with α = 0.2 is the same as …', opts: [['ARIMA(0,1,1) with θ = 0.8', 'α = 1 − θ.'], ['ARIMA(1,0,0) with φ = 0.2', 'This one returns to a mean. Smoothing does not.'], ['a random walk', 'This is α = 1.']] },
    { q: 'The changes of a product have r₁ = −0.48. What do you do?', opts: [['Smooth with a small α', 'Nearly −0.5: most of each jump is noise.'], ['Take the last value as the forecast', 'This is right if r₁ is near 0.'], ['Take one more difference', 'You already have a lot of noise.']] },
    { q: 'σ = 20, α = 0.5. How large is the standard deviation 5 months ahead?', num: 28.28, tol: .05, hint: '20 · √(1 + 4 · 0.25)', why: 'The root of 2, times 20.' },
    { q: 'Why are the ranges of programs usually too narrow?', opts: [['They believe that the model is true and never changes', 'And they do not count estimation errors and thick ends.'], ['They use too many data', 'More data would not make them false.'], ['95% is always wrong', 'You can measure an honest factor.']] },
    { q: 'What does Croston smooth?', opts: [['The size of the orders and the distance between them', 'Each on its own, only when an order comes.'], ['The sales of each week', 'This is normal smoothing.'], ['The error of the last forecast', 'All smoothing learns from errors, but this is not the idea of Croston.']] },
    { q: 'When is Croston the wrong choice?', opts: [['When sales come in clumps', 'Then a sale really tells you that more will follow soon.'], ['When there are many zeros', 'It was made for this.'], ['When the orders are large', 'The size is no problem.']] },
    { q: 'What won the race over 531 series?', opts: [['The mean of four methods', 'Better than each of the four, in all three years.'], ['ARIMA', 'It was behind smoothing in all three years.'], ['The winner of last year, for each series', 'Worse than always taking the simple one.']] }],
  handoff: ['k6', 'You have forecast each series alone. Product 17 knows nothing of product 18. But a new product has no past, and a slow one has nearly none. Perhaps the others know something? In the next lesson, one single model learns from all products together. It brings back the trees of K4, and this time they must show what they can do. And you will meet a question that every company has: the forecasts of the products do not add up to the forecast of the whole. Who is right?'],
  figs: {
    echo(b) { figure(b, 'Pictures of a memory', 'Autocorrelation at the lags 1 to 24. Everything in the gray band may be luck.'); const N60 = bells(8, 60), S = { sales: ['Sales', Plastic, 'The waves show a season: negative at 6 and 18, positive at 12 and 24.'], change: ['Changes', diff(Plastic), 'The changes from month to month have the same season. It did not disappear.'], both: ['Without season and growth', diff(diff(Plastic.map(Math.log)), 12), 'Changes of the logarithms, compared with one year before. Nearly nothing is left. The past has said what it knows.'], coin: ['Noise', N60, 'Sixty random numbers. Even here the bars are not zero. This is what luck looks like.'] }; let k = 'sales'; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 300, w => { const y = S[k][1], A = acf(y, 24), F = frame(w, 300, [0, 25, [1, 6, 12, 18, 24], 'months back'], [-1, 1, [-1, -.5, 0, .5, 1], 'autocorrelation', v => fmt(v, 1)], 40), h = 2 / root(y.length), bw = Math.max(4, (F.X(1) - F.X(0)) * .6); return F.grid + `<rect x="${F.X(0)}" y="${F.Y(h)}" width="${F.X(25) - F.X(0)}" height="${F.Y(-h) - F.Y(h)}" fill="var(--ink)" opacity=".26"/><path d="M${F.X(0)} ${F.Y(0)}H${F.X(25)}" stroke="var(--ink)"/>` + A.map((v, i) => `<rect x="${F.X(i + 1) - bw / 2}" y="${Math.min(F.Y(v), F.Y(0))}" width="${bw}" height="${Math.abs(F.Y(v) - F.Y(0))}" fill="var(--${Math.abs(v) > h ? 'hot' : 'teal'})"/>`).join(''); }, 'Bars of the autocorrelation for 24 lags', true), go = () => { draw(); const y = S[k][1], A = acf(y, 24), h = 2 / root(y.length), c = A.filter(v => Math.abs(v) > h).length; say.innerHTML = `${S[k][2]} <b>${c}</b> of 24 bars ${c === 1 ? 'is' : 'are'} outside of the band ±${fmt(h, 2)}.`; }; b.append(legend([['Outside of the band', 'var(--hot)'], ['Inside', 'var(--teal)']]), say); controls(b, seg('Series', Object.entries(S).map(([i, s]) => [i, s[0]]), k, v => { k = v; go(); })); go(); },
    wheel(b) { figure(b, 'Three knobs', 'Four years to learn, the fifth year to forecast. Can you be better than "the same as last year" (161 tons)?'); let A = .79, B = .03, C = .99; const past = Plastic.slice(0, 48), fut = Plastic.slice(48), say = el('<p class="say" role="status"></p>'), draw = plot(b, 320, w => { const F = frame(w, 320, [0, 60, [0, 12, 24, 36, 48, 60], 'month'], [400, 2200, [500, 1000, 1500, 2000], 'tons'], 44), H = wheel(past, A, B, C), P = (L, i0) => 'M' + L.map((v, i) => F.X(i0 + i + 1).toFixed(1) + ' ' + F.Y(Math.max(400, Math.min(2200, v))).toFixed(1)).join('L'); return F.grid + `<rect x="${F.X(48.5)}" y="${F.Y(2200)}" width="${F.X(60) - F.X(48.5)}" height="${F.Y(400) - F.Y(2200)}" fill="var(--line)" opacity=".5"/><path d="${P(past, 0)}" fill="none" stroke="var(--navy)" stroke-width="2"/><path d="${P(fut, 48)}" fill="none" stroke="var(--navy)" stroke-width="2" stroke-dasharray="3 4"/><path d="${P(H.path, 12)}" fill="none" stroke="var(--teal)" stroke-width="1.500"/><path d="${P(H.out, 48)}" fill="none" stroke="var(--hot)" stroke-width="3"/>`; }, 'Sales of plastics for five years and the forecast of Holt-Winters', true), go = () => { draw(); const H = wheel(past, A, B, C), e = mean(fut.map((v, i) => Math.abs(v - H.out[i]))); say.innerHTML = `One month ahead, the typical error is <b>${fmt(H.in)}</b> tons. In the whole fifth year: <b>${fmt(e)}</b> tons wrong on average. ${e < 100 ? '<b>Very good. But you knew the answer.</b>' : e < 161 ? 'Better than the free rule.' : 'The free rule is better.'}`; }; b.append(legend([['Sales', 'var(--navy)'], ['One month ahead', 'var(--teal)'], ['Fifth year, forecast at once', 'var(--hot)']]), say); controls(b, range('α, level', { min: 0, max: 1, step: .01, value: A, show: v => fmt(v, 2) }, v => { A = v; go(); }), range('β, growth', { min: 0, max: .5, step: .01, value: B, show: v => fmt(v, 2) }, v => { B = v; go(); }), range('γ, season', { min: 0, max: 1, step: .01, value: C, show: v => fmt(v, 2) }, v => { C = v; go(); })); go(); },
    pull(b) { figure(b, 'A shop with a memory', '100 days, and the forecast for the next 30. Mean 40, daily surprise 5.'); let f = .8, seed = 4; const run = () => { const e = bells(seed, 160); let d = 0; const y = []; e.forEach((v, i) => { d = f * d + 5 * v; if (i >= 60) y.push(40 + d); }); if (f === 1) { const s = y[0]; return y.map(v => v - s + 40); } return y; }, say = el('<p class="say" role="status"></p>'), draw = plot(b, 320, w => { const y = run(), L = y[99], F = frame(w, 320, [0, 130, [0, 25, 50, 75, 100, 125], 'day'], [-20, 100, [0, 20, 40, 60, 80, 100], 'devices waiting'], 40), c = v => Math.max(-20, Math.min(100, v)), H = Array.from({ length: 31 }, (_, h) => { const m = 40 + f ** h * (L - 40), s = 5 * root(f === 1 ? h : (1 - f ** (2 * h)) / (1 - f * f)); return [100 + h, m, 1.96 * s]; }); return F.grid + `<path d="M${H.map(([x, m, s]) => F.X(x) + ' ' + F.Y(c(m + s))).join('L')}L${[...H].reverse().map(([x, m, s]) => F.X(x) + ' ' + F.Y(c(m - s))).join('L')}Z" fill="var(--hot)" opacity=".26"/><path d="M${F.X(0)} ${F.Y(40)}H${F.X(130)}" stroke="var(--ink)" stroke-dasharray="4 5"/><path d="M${y.map((v, i) => F.X(i + 1).toFixed(1) + ' ' + F.Y(c(v)).toFixed(1)).join('L')}" fill="none" stroke="var(--teal)" stroke-width="2"/><path d="M${H.map(([x, m]) => F.X(x) + ' ' + F.Y(c(m))).join('L')}" fill="none" stroke="var(--hot)" stroke-width="3"/>`; }, 'A series that is pulled back to its mean, and its forecast with a range', true), go = () => { draw(); say.innerHTML = f === 1 ? '<b>Random walk.</b> The forecast stays where the last value was, and the range never stops growing.' : f === 0 ? '<b>White noise.</b> Yesterday says nothing. The forecast is the mean at once.' : `After one day ${pc(f)} of a shock is left, after a week ${pc(f ** 7)}. The swing is ${fmt(1 / root(1 - f * f), 2)} times the daily surprise.`; }, bt = el('<button type="button" class="go">Another one</button>'); bt.onclick = () => { seed++; go(); }; b.append(legend([['Devices', 'var(--teal)'], ['Forecast, 95%', 'var(--hot)'], ['Mean', 'var(--ink)']]), say); controls(b, range('φ', { min: 0, max: 1, step: .05, value: f, show: v => fmt(v, 2) }, v => { f = v; go(); }), bt); go(); },
    promise(b) { figure(b, 'The formula and the world', 'Each point is one real series. Left to right: the best α. Bottom to top: the echo of its changes.'); let k = 'dots'; const say = el('<p class="say" role="status"></p>'), th = a => -(1 - a) / (1 + (1 - a) ** 2), j = (i) => ((i * 53) % 37 - 18) / 900, draw = plot(b, 330, w => { const F = frame(w, 330, [0, 1, [0, .2, .4, .6, .8, 1], 'best α of the smoothing', v => fmt(v, 1)], [-.8, .4, [-.75, -.5, -.25, 0, .25], 'r₁ of the changes', v => fmt(v, 2)], 46), G = {}; DOTS.forEach(([a, r]) => (G[a] ??= []).push(r)); return F.grid + `<path d="M${F.X(0)} ${F.Y(0)}H${F.X(1)}" stroke="var(--ink)" stroke-opacity=".5"/>` + (k === 'dots' ? DOTS.map(([a, r], i) => `<circle cx="${F.X(a + j(i)).toFixed(1)}" cy="${F.Y(Math.max(-.79, Math.min(.39, r))).toFixed(1)}" r="2.600" fill="var(--teal)" opacity=".55"/>`).join('') : Object.entries(G).map(([a, L]) => `<circle cx="${F.X(+a)}" cy="${F.Y(mean(L))}" r="${(2.5 + root(L.length)).toFixed(1)}" fill="var(--teal)" opacity=".8"/>`).join('')) + `<path d="M${Array.from({ length: 51 }, (_, i) => F.X(i / 50).toFixed(1) + ' ' + F.Y(th(i / 50)).toFixed(1)).join('L')}" fill="none" stroke="var(--hot)" stroke-width="3"/>`; }, 'Points of 531 series around the curve of the formula', true), go = () => { draw(); say.innerHTML = k === 'dots' ? 'Single series are noisy: an echo from 71 changes has a standard error of about 0.1. But look where they are.' : 'The mean for each α. Large points: many series. Nothing was fitted to the curve. It came from the proof.'; }; b.append(legend([['Real series', 'var(--teal)'], ['The formula: −(1−α) / (1+(1−α)²)', 'var(--hot)']]), say); controls(b, seg('Show', [['dots', '531 series'], ['mean', 'Mean for each α']], k, v => { k = v; go(); })); go(); },
    fan(b) { figure(b, 'Is the truth inside?', 'Real series from the M3 competition. Forecast of 12 months at once, and what really came.'); let i = 40, z = 1.96; const J = (() => { let o; return i => (o ??= {})[i] ??= (() => { const { y, id, kind } = SHIP()[i], X = y.slice(0, 72), f = factors(X), s = ses1(X.map((v, t) => v / f[(t - 72 + 72) % 12])); return { y, id, kind, F: f.map((v, h) => [s.l * v, s.sd * v * root(1 + h * s.a ** 2)]), a: s.a }; })(); })(), tk = (lo, hi) => { const s = 10 ** Math.floor(Math.log10((hi - lo) / 2)), m = [1, 2, 5, 10].find(k => (hi - lo) / (k * s) <= 5) * s, o = []; for (let v = Math.ceil(lo / m) * m; v <= hi; v += m) o.push(v); return o; }, say = el('<p class="say" role="status"></p>'), draw = plot(b, 320, w => { const { y, F: P } = J(i), a = y.slice(36), lo = Math.min(...a, ...P.map(p => p[0] - z * p[1])), hi = Math.max(...a, ...P.map(p => p[0] + z * p[1])), pad = (hi - lo) * .06, F = frame(w, 320, [36, 84, [36, 48, 60, 72, 84], 'month'], [lo - pad, hi + pad, tk(lo, hi), 'units'], 56); return F.grid + `<path d="M${P.map((p, h) => F.X(73 + h) + ' ' + F.Y(p[0] + z * p[1])).join('L')}L${P.map((p, h) => F.X(73 + h) + ' ' + F.Y(p[0] - z * p[1])).reverse().join('L')}Z" fill="var(--hot)" opacity=".26"/><path d="M${y.slice(36, 72).map((v, k) => F.X(37 + k) + ' ' + F.Y(v)).join('L')}" fill="none" stroke="var(--navy)" stroke-width="2"/><path d="M${P.map((p, h) => F.X(73 + h) + ' ' + F.Y(p[0])).join('L')}" fill="none" stroke="var(--hot)" stroke-width="2.500"/>` + y.slice(72).map((v, h) => `<circle cx="${F.X(73 + h)}" cy="${F.Y(v)}" r="4.500" fill="var(--${Math.abs(v - P[h][0]) > z * P[h][1] ? 'hot' : 'navy'})"/>`).join(''); }, 'Sales, a forecast with a fan, and the true values', true), go = () => { draw(); const { y, F: P, id, kind, a } = J(i), c = y.slice(72).filter((v, h) => Math.abs(v - P[h][0]) <= z * P[h][1]).length; say.innerHTML = `Series ${id}, ${kind === 'company' ? 'shipments of one company' : 'a whole industry'}, α = ${fmt(a, 2)}. <b>${c} of 12</b> months are inside. Over all 531 series: ${z < 2 ? '<b>90%</b>, and not 95%.' : '<b>95.2%</b>. The factor 2.59 was measured one year before.'}`; }; b.append(legend([['Truth', 'var(--navy)'], ['Forecast and range', 'var(--hot)']]), say); controls(b, range('Series', { min: 1, max: 531, value: i + 1 }, v => { i = v - 1; go(); }), seg('Range', [[1.96, '95% by the formula'], [2.59, 'Honest factor']], z, v => { z = +v; go(); })); go(); },
    sleep(b) { figure(b, 'The saw and the calm line', '60 weeks of a pump: 10 pieces, by chance in one of four weeks. Truth: 2.5 per week.'); let a = .2, seed = 6; const say = el('<p class="say" role="status"></p>'), data = () => { const g = dice(seed); return Array.from({ length: 60 }, () => g.int(1, 4) === 1 ? 10 : 0); }, draw = plot(b, 310, w => { const y = data(), { S, C } = slow(y, a, 10, 4), F = frame(w, 310, [0, 61, [0, 10, 20, 30, 40, 50, 60], 'week'], [0, 8, [0, 2, 4, 6, 8], 'forecast for the next week'], 34), P = L => 'M' + L.map((v, i) => F.X(i + .5) + ' ' + F.Y(Math.min(8, v)) + 'H' + F.X(i + 1.5)).join('L').replace(/H([\d.]+)L[\d.]+ ([\d.]+)/g, 'H$1V$2'); return F.grid + y.map((v, i) => v ? `<path d="M${F.X(i + 1)} ${F.Y(0)}V${F.Y(.7)}" stroke="var(--navy)" stroke-width="4"/>` : '').join('') + `<path d="M${F.X(0)} ${F.Y(2.5)}H${F.X(61)}" stroke="var(--ink)" stroke-dasharray="4 5"/><path d="${P(S)}" fill="none" stroke="var(--hot)" stroke-width="2"/><path d="${P(C)}" fill="none" stroke="var(--teal)" stroke-width="3"/>`; }, 'Smoothing jumps after each order, Croston stays calm', true), go = () => { draw(); let s = 0, c = 0, n = 0; for (let k = 0; k < 400; k++) { const g = dice(1000 + k), y = Array.from({ length: 60 }, () => g.int(1, 4) === 1 ? 10 : 0), { S, C } = slow(y, a, 10, 4); for (let t = 21; t < 60; t++) if (y[t - 1]) { s += S[t]; c += C[t]; n++; } } say.innerHTML = `Directly after an order (mean of 400 pumps): smoothing says <b>${fmt(s / n, 2)}</b>, Croston <b>${fmt(c / n, 2)}</b>. The truth is 2.50.`; }, bt = el('<button type="button" class="go">Another pump</button>'); bt.onclick = () => { seed++; go(); }; b.append(legend([['An order', 'var(--navy)'], ['Smoothing', 'var(--hot)'], ['Croston', 'var(--teal)'], ['Truth', 'var(--ink)']]), say); controls(b, range('α', { min: .05, max: .5, step: .05, value: a, show: v => fmt(v, 2) }, v => { a = v; go(); }), bt); go(); },
    clump(b) { figure(b, 'What was said, and what came', '252 slow products of a real shop, pieces for the next week, α = 0.2.'); let k = 'ses'; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 290, w => { const F = frame(w, 290, [0, 2, [], ''], [0, 20, [0, 5, 10, 15, 20], 'pieces'], 34), bw = Math.min(90, (F.X(1) - F.X(0)) * .3), M = CLUMP[k]; return F.grid + [['after a week with a sale', M[1], CAME[0]], ['after a quiet week', M[2], CAME[1]]].map(([t, s, c], i) => { const x = F.X(i + .5), B = (v, d, f) => `<rect x="${x + d}" y="${F.Y(v)}" width="${bw}" height="${F.Y(0) - F.Y(v)}" rx="3" fill="var(--${f})"/><text x="${x + d + bw / 2}" y="${F.Y(v) - 7}" text-anchor="middle" font-weight="650">${fmt(v, 1)}</text>`; return B(s, -bw - 3, 'teal') + B(c, 3, 'navy') + `<text x="${x}" y="${F.Y(0) + 19}" text-anchor="middle">${t}</text>`; }).join(''); }, 'Forecast and truth after a sale and after a quiet week', true), go = () => { draw(); const M = CLUMP[k]; say.innerHTML = `${M[0]} is ${fmt(100 * (1 - M[1] / CAME[0]))}% too low after a sale, and ${M[2] > CAME[1] ? `${fmt(100 * (M[2] / CAME[1] - 1))}% too high` : `${fmt(100 * (1 - M[2] / CAME[1]))}% too low`} after a quiet week. ${k === 'ses' ? 'It reacts, and here this is right.' : 'It hardly sees the difference between hot and quiet times.'}`; }; b.append(legend([['The forecast said', 'var(--teal)'], ['Really came', 'var(--navy)']]), say); controls(b, seg('Method', [['ses', 'Smoothing'], ['cro', 'Croston'], ['sba', 'Corrected']], k, v => { k = v; go(); })); go(); },
    race(b) { figure(b, 'Six forecasts for 531 series', 'Mean error, compared with "same month last year" in the past. Short is good.'); let k = 1; const T = { 1: 'the third test year', 2: 'the second test year', 3: 'the first test year', 4: '197 single companies, third year', 5: '334 whole industries, third year' }, say = el('<p class="say" role="status"></p>'), draw = plot(b, 290, w => { const E = Object.values(RACE), L = w < 480 ? 142 : 200, X = v => L + v / 1.15 * (w - L - 50), m = Math.min(...E.map(r => r[k])); return E.map((r, i) => { const y = 8 + i * 46; return `<text x="0" y="${y + 22}">${w < 480 ? r[0].replace('ARIMA, airline model', 'ARIMA').replace('Same month last year', 'Same as last year') : r[0]}</text><rect x="${L}" y="${y}" width="${X(r[k]) - L}" height="33" rx="4" fill="var(--${r[k] === m ? 'hot' : i ? 'teal' : 'navy'})"/><text x="${X(r[k]) + 7}" y="${y + 22}" font-weight="650">${fmt(r[k], 3)}</text>`; }).join(''); }, 'Bars of the errors of six methods', true), go = () => { draw(); const E = Object.values(RACE).slice(1, 5), g = Math.min(...E.map(r => r[k])); say.innerHTML = `Test on ${T[k]}. The best single method: <b>${E.find(r => r[k] === g)[0]}</b> (${fmt(g, 3)}). The mean of four: <b>${fmt(RACE.four[k], 3)}</b>.${k === 4 ? ' Single companies win more by a good forecast: last year is a poor guide for them.' : ''}`; }; b.append(say); controls(b, seg('Test', [[3, 'Year 1'], [2, 'Year 2'], [1, 'Year 3'], [4, 'Companies'], [5, 'Industries']], k, v => { k = +v; go(); })); go(); } } }; }
