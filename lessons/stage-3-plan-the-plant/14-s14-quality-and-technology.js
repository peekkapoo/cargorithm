/* S14: quality and technology. Real data: diameters of piston rings (data/s14-piston-rings.js, source `mon`). The desk legs, the glue experiment, the shift of the saw and the camera are invented examples. */
{ const R = String.raw, { sum, mean } = Stat,
  tab = (h, rows) => `<div class="scroll"><table><thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,
  plain = (x, d = 0) => fmt(x, d).replace(/,/g, '').replace('−', '-'), pc = (x, d = 0) => fmt(x * 100, d) + '%',
  /* Standard normal: area to the left */
  cdf = z => 1 - tail(z), tail = z => { if (z < 0) return 1 - tail(-z); const d = Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI); if (z > 2.5) { let c = z; for (let k = 60; k > 0; k--) c = z + k / c; return d / c; } const t = 1 / (1 + .2316419 * z); return d * t * (.31938153 + t * (-.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429)))); },
  D2 = { 2: 1.128, 3: 1.693, 4: 2.059, 5: 2.326, 10: 3.078 },
  MEANS = Rings.map(mean), SPAN = Rings.map(s => Math.max(...s) - Math.min(...s)), CL = mean(MEANS.slice(0, 25)), RB = mean(SPAN.slice(0, 25)), SD = RB / D2[5], SE = SD / Math.sqrt(5), Z = MEANS.map(m => (m - CL) / SE),
  /* Chance that a sample of n falls outside the 3-sigma limits after a shift of d standard deviations of a single part; the average run length is 1 / p */
  out = (d, n) => tail(3 - d * Math.sqrt(n)) + tail(3 + d * Math.sqrt(n)), arl = (d, n) => 1 / out(d, n),
  cusum = (z, k) => { let c = 0; return z.map(v => c = Math.max(0, c + v - k)); }, CUS = cusum(Z, .5),
  ppm = (m, s, lo, hi) => 1e6 * (tail((hi - m) / s) + tail((m - lo) / s)), cp = (s, lo, hi) => (hi - lo) / 6 / s, cpk = (m, s, lo, hi) => Math.min(hi - m, m - lo) / 3 / s,
  LATEM = mean(MEANS.slice(34)),
  /* Glue: temperature, pressure, time at a low (-1) and a high (1) level; strength in kg */
  GLUE = [[-1, -1, -1, 56], [1, -1, -1, 57], [-1, 1, -1, 53], [1, 1, -1, 72], [-1, -1, 1, 56], [1, -1, 1, 59], [-1, 1, 1, 55], [1, 1, 1, 73]], eff = f => mean(GLUE.filter(g => f(g) > 0).map(g => g[3])) - mean(GLUE.filter(g => f(g) < 0).map(g => g[3])),
  RD = 'import numpy as np\nimport pandas as pd\nX = pd.read_csv("rings.csv")["diameter"].to_numpy().reshape(40, 5)   # 40 samples of 5 rings\n';
Lessons.s14 = { code: 'S14', title: 'Quality and technology', cpim: 9, lead: 'A machine makes thousands of parts a day, and no two are the same. When is a difference normal, and when is something broken? In this lesson you stand next to the machine. You build an alarm that is neither nervous nor deaf, find out if the process is good enough for the customer, test the gauge, and find the best settings with eight experiments. At the end, you look at the software that plans and controls a factory, and at what it can and cannot do.', strands: ['sc'],
  days: [['Listen to the machine', ['ring', 'five', 'chart', 'drill1'], 65, 'You will build a control chart from 125 real measurements, and see a process go wrong.'],
    ['How fast does it wake you?', ['alarm', 'small', 'tamper', 'drill2'], 70, 'You will calculate how long a mistake stays unseen, and why too much care makes things worse.'],
    ['Good enough for the customer?', ['limits', 'cpk', 'sixsig', 'loss', 'drill3'], 70, 'You will compare a process with its tolerance, and calculate the number of bad parts per million.'],
    ['Can you trust the gauge?', ['gauge', 'camera', 'drill4'], 55, 'You will separate the noise of the parts from the noise of the measuring.'],
    ['Make it better', ['waste', 'chainq', 'doe', 'drill5'], 75, 'You will cut a waiting time from 250 to 54 minutes, and find a strong glue that one-by-one tests miss.'],
    ['What does the machine really do?', ['oee', 'repair', 'drill6'], 55, 'You will find the hours that a machine loses, and decide when to repair before it breaks.'],
    ['The software of a factory', ['pyramid', 'erp', 'buy', 'drill7'], 60, 'You will know what ERP, APS and MES do, what research says about their use, and what to ask before you buy.']],
  sections: [
  /* ================= Part 1 ================= */
  { id: 'ring', lens: 'sc', title: 'No two rings are the same', html: R`
<p>S13 gave every order its place and its hour. All these plans had one silent sentence in them: what the machine makes is good. In this lesson we test the sentence. We begin with real measurements.</p>
<p>A piston ring sits in the engine of a car and keeps the oil where it belongs. Its inside diameter should be 74 mm. A machine presses thousands of them. Every so often, a worker takes five rings and measures them. These are the first three samples, in mm: {{mon}}</p>
${tab(['Sample', 'Ring 1', 'Ring 2', 'Ring 3', 'Ring 4', 'Ring 5', 'Mean', 'Range'], [0, 1, 2].map(i => [i + 1, ...Rings[i].map(v => fmt(v, 3)), `<b>${fmt(MEANS[i], 4)}</b>`, fmt(SPAN[i], 3)]))}
<p>No ring is exactly 74. The steel is a little different, the temperature changes, and the machine shakes. There are hundreds of small reasons, and nobody can say which one made which ring. This is [[common cause variation::The result of many small reasons that are always there. It belongs to the process, and only a change of the process can make it smaller]].</p>
<p>And then there are days when the tool is worn, or a new worker has turned the wrong screw. This is a [[special cause::One reason that is not always there, such as a broken tool. It can be found and removed]]. Walter Shewhart had this idea in the 1920s, in a telephone factory. The two kinds need two different answers. For a special cause: stop, find it, remove it, today. For common causes: do not run around. Improve the process as a whole.</p>
<p>In D7 you made a chart for the orders of a shop, with one number per week. A machine gives you more: you can take <b>several parts at the same moment</b>. This is a great help.</p>
<div data-ask="0"></div>` },
  { id: 'five', lens: 'math', title: 'Why five rings?', html: R`
<p>The five rings of one sample were made within a minute, with the same steel and the same tool. The differences <b>inside</b> the sample show only the common causes. The differences <b>between</b> the samples also show what changed during the day. So the inside tells us how large the outside may be.</p>
<p>Step 1: the noise. Take the mean of the 25 ranges, $\bar R = ${fmt(RB, 5)}$ mm. How does a range become a standard deviation? For five normal values, the range is on average 2.326 standard deviations. (For two values it is 1.128, which you derived in D7.)</p>
${tab(['Parts in a sample, $n$', ...Object.keys(D2)], [['Mean range in $\\sigma$, called $d_2$', ...Object.values(D2).map(v => fmt(v, 3))]])}
$$\hat\sigma = \frac{\bar R}{d_2} = \frac{${fmt(RB, 5)}}{2.326} = ${fmt(SD, 5)} \text{ mm}$$
<p>Test the number with your eyes. The first three samples have ranges between about 0.02 and 0.04 mm. That is two to four times 0.01, as it should be for five values.</p>
<p>Step 2: the limits for the <b>mean</b> of five. T10 says that a mean of $n$ values has the standard deviation $\sigma/\sqrt n$. Three of them in both directions:</p>
$$\boxed{\;\text{limits} = \bar{\bar x} \pm 3\,\frac{\hat\sigma}{\sqrt n}\;} \;=\; ${fmt(CL, 4)} \pm 3 \cdot \frac{${fmt(SD, 5)}}{\sqrt 5} \;=\; ${fmt(CL - 3 * SE, 4)} \text{ and } ${fmt(CL + 3 * SE, 4)}$$
<p>Why not simply the standard deviation of all 125 rings? If the machine had moved during these days, this number would contain the movement. The limits would be wide, and the chart would call a moving machine normal. How you choose the sample decides what you can see. Never put rings from two machines into one sample.</p>
<div data-ask="1"></div>` },
  { id: 'chart', lens: 'data', title: 'Samples 26 to 40', html: R`
<p>The first 25 samples come from a quiet time, and they taught us what is normal. From now on we only compare. Here is the whole [[control chart::Values over time with a centre line and two limits that were calculated from a quiet time. A point outside is a signal to look for a special cause]] with the next 15 samples:</p>
<div data-fig="rings"></div>
<p>Go through the new samples one after the other in the figure, and say at which point you would stop the machine. Decide before you read on.</p>
<p>Sample 37 is outside. The machine did not break suddenly. Look at the last ten points: they climb. A tool that wears out looks like this. The rings are still fine for the customer, as you will see in part 3. This is the beauty of it: <b>the chart speaks before there is a bad ring.</b></p>
<p>There is a second chart, for the ranges. It watches if the rings of one sample become more different from each other. The machine can be right on average and still shake more and more. For five parts, the upper limit is $2.114\,\bar R = ${fmt(2.114 * RB, 3)}$ mm. The largest range here is ${fmt(Math.max(...SPAN), 3)} mm, so the noise has not changed. Only the centre moved.</p>
<p>Always look at the range chart first. If the noise is not stable, the limits of the means make no sense, because they were made from it.</p>
<div data-ask="2"></div>
<div data-run="0"></div>` },
  { id: 'drill1', lens: 'math', title: 'Practice: limits', html: R`<div data-drills="0-4"></div>` },
  /* ================= Part 2 ================= */
  { id: 'alarm', lens: 'math', title: 'How long does a mistake live?', html: R`
<p>The chart rang at sample 37, and the tool had begun to wear out some samples earlier. Is this fast or slow? An alarm can be wrong in two ways (T11). It can ring without a reason. Or it can stay silent while something is broken. For a chart, the best question is: <b>how many samples does it take on average until the alarm rings?</b></p>
<p>If each sample is outside with the probability $p$, independently, the waiting time is geometric. In T6 you saw that its mean is $1/p$. This number is called the [[average run length::The mean number of samples until a chart gives a signal. It should be long if all is well, and short if something has changed]] (ARL).</p>
<p><b>All is well.</b> For normal values, $p = 0.0027$. So a false alarm comes every $1/0.0027 = 370$ samples on average. With a sample every hour, that is one in about two weeks of day and night work.</p>
<p><b>The centre has moved</b> by $\delta$ standard deviations of a single part. The mean of $n$ parts is $\sqrt n$ times more exact, so in its own units the shift is $\delta\sqrt n$. The upper limit is no longer 3 away, but only $3 - \delta\sqrt n$:</p>
$$p = P(Z > 3 - \delta\sqrt n) + P(Z < -3 - \delta\sqrt n), \qquad ARL = \frac1p$$
<div data-fig="run"></div>
<p>With single parts, a shift of one $\sigma$ lives for 44 samples, and with five parts for 4.5. Is it better to take 5 parts every hour, or 10 parts every two hours? The work is the same. For large shifts, take small samples often, and for small shifts, take large ones. But calculate it, and do not guess.</p>
<div data-ask="3"></div>
<div data-run="1"></div>` },
  { id: 'small', lens: 'math', title: 'Remember a little', html: R`
<p>Can we be faster for small shifts without measuring more? The chart has a weakness, because it looks only at the newest point and forgets all others. Ten points in a row can each be a little too high, and there is no alarm, although a human sees it at once.</p>
<p>In 1954, E. S. Page had a simple idea: <b>add up</b> what goes beyond the normal. {{pag}} Write each mean as $z$, the number of its standard deviations from the centre. Then calculate</p>
$$C_i = \max\big(0,\; C_{i-1} + z_i - k\big)$$
<p>Each point gives its $z$ minus an allowance $k$, usually 0.5. In normal times $z - k$ is negative on average, so $C$ falls back to 0 again and again. If the centre has moved up, $C$ climbs, step by step. When it is higher than $h$ (usually 4 or 5), ring the bell. This is the [[CUSUM::Cumulative sum: a chart that adds up the differences from the target, minus an allowance. It sees small lasting shifts early]]. A second sum watches the other direction.</p>
${tab(['Sample', ...[32, 33, 34, 35, 36, 37, 38].map(i => i)], [['$z$', ...[32, 33, 34, 35, 36, 37, 38].map(i => fmt(Z[i - 1], 2))], ['$C$', ...[32, 33, 34, 35, 36, 37, 38].map(i => CUS[i - 1] > 4 ? `<b>${fmt(CUS[i - 1], 2)}</b>` : fmt(CUS[i - 1], 2))]])}
<p>For the rings, the sum with $h = 4$ rings the bell at sample 35, two samples before the usual chart. But compare fairly. With $h = 4.77$, the CUSUM has the same number of false alarms as the usual chart, one in 370:</p>
${tab(['Shift of the mean (in its own σ)', '0', '0.5', '1', '2', '3'], [['Usual chart, 3σ', '370', '155', '44', '6.3', '<b>2.0</b>'], ['CUSUM, $k = 0.5$, $h = 4.77$', '370', '<b>35</b>', '<b>10</b>', '<b>3.8</b>', '2.5']])}
<p>For small shifts it is four times as fast. For very large ones, the simple chart wins. Many factories use both. (Does the recursion remind you of something? In S17, the waiting time of a customer follows the same formula. A queue also adds up what is too much, and never falls below 0.)</p>
<div data-ask="4"></div>
<div data-run="2"></div>` },
  { id: 'tamper', lens: 'math', title: 'The worker who cares too much', html: R`
<p>After so much talk about missed alarms, you may want to react to everything. Here is what happens then. A careful worker measures each part. It is 0.02 mm too large, so he turns the machine 0.02 mm down. The next one is 0.01 too small, so he turns it 0.01 up. It looks like good work, but what does it do?</p>
<p>The machine was right. Each part has only its noise $e_i$, with the variance $\sigma^2$. After part $i-1$, the worker has moved the machine by $-e_{i-1}$, so the next part is</p>
$$x_i = e_i - e_{i-1} \qquad\Rightarrow\qquad \operatorname{Var}(x_i) = \sigma^2 + \sigma^2 = 2\sigma^2$$
<p>The variance <b>doubles</b>, and the standard deviation becomes 41% larger, because he carries the noise of the last part into the next one. W. Edwards Deming showed this in his courses with a funnel and marbles, and called it "tampering".</p>
<p>You know the same thing from other lessons: the planner who changes the forecast after each week (S6), the orders that swing more and more (S9), the manager who asks about every red arrow (D7). <b>Do not answer to noise.</b> The chart tells you when it is allowed to touch the screw.</p>
<div data-ask="5"></div>
<div data-essay="0"></div>` },
  { id: 'drill2', lens: 'math', title: 'Practice: alarms', html: R`<div data-drills="5-9"></div>` },
  /* ================= Part 3 ================= */
  { id: 'limits', lens: 'sc', title: 'The voice of the machine, the voice of the customer', html: R`
<p>Until now, nobody asked the customer. The limits of the chart came from the machine itself, while the customer has other limits, the [[tolerance::The range that a part must have to be accepted, written on the drawing. It comes from the customer or the designer]]. For the rings it is 74.000 ± 0.050 mm, so from 73.950 to 74.050. {{mon}}</p>
${tab(['', 'Control limits', 'Tolerance'], [['Where do they come from?', 'From the data of the process', 'From the drawing'], ['What do they judge?', 'Has something <b>changed</b>?', 'Is this part <b>good</b>?'], ['For what?', 'Means of samples', 'Single parts'], ['For the rings', `${fmt(CL - 3 * SE, 3)} to ${fmt(CL + 3 * SE, 3)}`, '73.950 to 74.050']])}
<p>Never draw the tolerance into the chart of the means. A mean of 74.040 looks fine, but some of its five rings may be above 74.050.</p>
<p>All four combinations exist. A process can be stable and good. It can be stable and bad: it makes 8% scrap every day, very reliably. No alarm will help here, you need another machine. It can be unstable and still good, like our rings after sample 37: a warning at the right time. And it can be unstable and bad. Then first make it stable.</p>
<div data-ask="6"></div>` },
  { id: 'cpk', lens: 'math', title: 'How many times does it fit?', html: R`
<p>"Stable and good" needs a number, or two people will argue about it. A stable process with a normal distribution needs about $6\sigma$ of space: three to the left, three to the right. How often does this fit into the tolerance?</p>
$$C_p = \frac{\text{upper} - \text{lower}}{6\sigma} = \frac{0.100}{6 \cdot ${fmt(SD, 5)}} = ${fmt(cp(SD, 73.95, 74.05), 2)}$$
<p>This asks if the machine <b>could</b> do it. It does not ask where the centre is. A car can fit into the garage and still hit the wall. So measure from the centre to the nearer wall:</p>
$$C_{pk} = \frac{\min(\text{upper} - \mu,\; \mu - \text{lower})}{3\sigma} = ${fmt(cpk(CL, SD, 73.95, 74.05), 2)}$$
<div data-fig="fit"></div>
<p>The two numbers together tell you what to do. If $C_{pk}$ is much smaller than $C_p$, the centre is wrong, so turn the screw. That is cheap. If $C_p$ itself is small, the noise is too large, and that is expensive to repair. {{kan}}</p>
<p>For the last samples, 35 to 40, the centre is at ${fmt(LATEM, 4)}. So $C_{pk}$ has fallen to ${fmt(cpk(LATEM, SD, 73.95, 74.05), 2)}, from less than 1 bad ring in a million to about ${fmt(ppm(LATEM, SD, 73.95, 74.05), 0)}. The chart gave the alarm when there was probably not one bad ring in the box.</p>
<p>Three warnings. The index makes no sense if the process is not stable, because then there is no single $\sigma$. It assumes the normal distribution, and nobody has seen the far tails. And it is an estimate: from 125 rings, the standard error is about 0.11. A supplier who proves "1.34" with 30 parts has proved very little.</p>
<div data-ask="7"></div>
<div data-run="3"></div>` },
  { id: 'sixsig', lens: 'math', title: 'Why "Six Sigma"?', html: R`
<p>A $C_p$ of 1 means that the process just fits. The nearest wall is three standard deviations away. In the 1980s, the company Motorola asked for more: the wall should be not 3 but <b>six</b> standard deviations away from the centre. This means $C_p = 2$. If you calculate the bad parts for a perfect centre, you get 0.002 per million. But the famous number is 3.4 per million. Why?</p>
<p>The engineers knew that no process stays in its centre for years. They allowed a slow drift of 1.5σ. The nearer wall is then $6 - 1.5 = 4.5$ standard deviations away, and $P(Z > 4.5) = 3.4$ per million.</p>
${tab(['Wall at', '$C_p$', 'Bad per million, centred', 'Bad per million, 1.5σ drift'], [3, 4, 5, 6].map(k => [k + 'σ', fmt(k / 3, 2), fmt(2e6 * tail(k), k > 5 ? 3 : k > 4 ? 2 : 0), fmt(1e6 * tail(k - 1.5), k > 5 ? 1 : 0)]))}
<p>The 1.5 is not a law of nature. It is a rule of thumb. Researchers criticize it, and the data for it were thin. Take the message and not the decimals: leave space for the drift.</p>
<p>Today, [[Six Sigma::A method to improve processes with trained project leaders, clear financial goals, and five steps: define, measure, analyze, improve, control]] is more than this number. It is a way to organize improvement: trained leaders, a goal in money, and the same five steps in each project: define, measure, analyze, improve, control. Roger Schroeder and his colleagues looked at what is new in it. Most tools are old. New is the strict organization around them. {{sch6}}</p>
<div data-ask="8"></div>` },
  { id: 'loss', lens: 'math', title: 'Is 74.049 good and 74.051 bad?', html: R`
<p>All our numbers count good parts and bad parts, as if there were a line between them. A ring with 74.049 mm passes, and one with 74.051 is scrap, although for the engine they are the same. The Japanese engineer Genichi Taguchi said that the damage does not begin at the wall. It grows with the distance from the target $T$, first slowly and then faster. The simplest curve that does this is a parabola: $\text{loss} = k\,(x - T)^2$.</p>
<p>What does this cost on average? You have done this calculation in K2, with another name:</p>
$$E\big[k\,(x - T)^2\big] = k\,\big(\sigma^2 + (\mu - T)^2\big)$$
<p>Variance plus squared bias. So there are exactly two ways to be cheaper: come closer to the target, or shake less. A factory that makes everything "just inside the tolerance" pays for it later: in assembly, where nothing fits easily, and in complaints.</p>
<div data-ask="9"></div>` },
  { id: 'drill3', lens: 'math', title: 'Practice: does it fit?', html: R`<div data-drills="10-14"></div>` },
  /* ================= Part 4 ================= */
  { id: 'gauge', lens: 'math', title: 'Measure the measuring', html: R`
<p>All numbers of the last three parts came from a gauge, and we have believed every one of them. Why?</p>
<p>Mai measures the same desk leg three times and gets 719.99, 719.97 and 719.98 mm. The leg has not changed. So part of the variation that we see does not come from the legs at all. It comes from the <b>gauge</b>, the instrument, and the hand that holds it.</p>
<p>What you write down is the true length plus an error. If both are independent, the variances add (T5):</p>
$$\sigma^2_{\text{seen}} = \sigma^2_{\text{part}} + \sigma^2_{\text{gauge}}$$
<p>To separate them, take ten legs and measure each one three times, in a mixed order, so that nobody remembers the last value. The differences between the three values of <b>the same</b> leg show the gauge. The differences between the ten means show the legs, plus a rest of the gauge: a mean of three still contains a third of $\sigma^2_{\text{gauge}}$. So take this away:</p>
$$\sigma^2_{\text{part}} = \operatorname{Var}(\text{means}) - \frac{\sigma^2_{\text{gauge}}}{3}$$
<p>This is the same step as in K2, when you took the noise out of the differences between products. In our example, the gauge has a standard deviation of 0.0077 mm and the legs one of 0.0173 mm. Compared with all that we see, the gauge has 41%. The usual rule: below 10% is good, 10 to 30% is acceptable for some uses, above 30% is not. Buy a better gauge before you buy a better saw.</p>
<p>What does a bad gauge do? It makes the process look worse than it is, so $C_p$ is too small. It throws away good parts near the wall, and lets bad ones pass. And in the chart, it hides small changes behind its own noise.</p>
<div data-ask="10"></div>
<div data-run="4"></div>` },
  { id: 'camera', lens: 'tech', title: 'The camera that sees everything', html: R`
<p>A company sells you a camera with artificial intelligence. It looks at every table top and finds scratches. "It finds 95% of the bad ones, and it is wrong in only 2% of the good ones." Your factory makes 0.5% bad table tops. The camera says "scratch". How likely is it that there is one?</p>
<p>Take 10,000 table tops and count, as in T5:</p>
${tab(['', 'Camera: scratch', 'Camera: fine', 'Together'], [['Really bad', '47.5', '2.5', '50'], ['Really good', '199', '9,751', '9,950'], ['Together', '<b>246.5</b>', '9,753.5', '10,000']])}
$$P(\text{bad} \mid \text{alarm}) = \frac{47.5}{246.5} = 19\%$$
<p>Four of five alarms are false. The camera is not bad. But bad table tops are <b>rare</b>, so there are many more good ones that can be wrong. If a person looks at each alarm, he now looks at 247 table tops instead of 10,000, and finds 47 of the 50. That is a very good use. If a robot throws away each alarm, you lose 199 good table tops, and that is a bad use.</p>
<p>So before you buy a "smart" inspection, ask three questions. How rare is the problem? What does a false alarm cost, and what does a missed one cost? And who decides after the alarm? The same questions are right for software that promises to know when a machine will break.</p>
<div data-ask="11"></div>` },
  { id: 'drill4', lens: 'math', title: 'Practice: gauges and cameras', html: R`<div data-drills="15-18"></div>` },
  /* ================= Part 5 ================= */
  { id: 'waste', lens: 'sc', title: 'Four hours for five minutes', html: R`
<p>You can see mistakes now, and you can measure them. Now to the more pleasant part: making things better. The largest reserve in most factories is not in the machines.</p>
<p>A desk top needs five steps of one minute each: saw, edge, drill, clean, pack. It is carried in stacks of 50. A stack moves on when all 50 are finished. How long does a desk top need for its five minutes of work?</p>
$$\text{in stacks of } b:\; \text{steps} \cdot b \cdot t = 5 \cdot 50 \cdot 1 = 250 \text{ minutes}$$
<p>It waits for its 49 brothers, five times. Now put the five machines next to each other and hand over each piece at once. The first one is ready after 5 minutes, and then one comes each minute:</p>
$$\text{one by one}:\; (\text{steps} + b - 1) \cdot t = (5 + 50 - 1) \cdot 1 = 54 \text{ minutes}$$
<div data-fig="flow"></div>
<p>Nobody works faster, and only the waiting is gone. There is also a second gift. If the saw is set wrong, you notice it after 5 pieces and not after 250.</p>
<p>This way of looking is called [[lean::A way to run a company: see what the customer pays for, and remove everything else, above all waiting, stock, transport and mistakes]]. It comes from Toyota (S13). You follow one product through the factory with a watch, and write down each minute: does the customer pay for it, or not? Usually more than 95% of the time is waiting. The Japanese word for waste is <i>muda</i>, and the classic list has seven kinds: too much production, waiting, transport, unnecessary steps, stock, unnecessary movement, mistakes.</p>
<p>Does it work? Rachna Shah and Peter Ward compared the factories of a large American survey. The lean practices came in four groups that belong together: just-in-time, quality, maintenance, and the training of people. After they had taken out the industry, the size and the age of the factory, these groups explained about 23% of the differences in performance. {{shw}} That is a lot, and it is not everything. And remember K1: good factories may be good at many things at the same time.</p>
<div data-ask="12"></div>` },
  { id: 'chainq', lens: 'math', title: 'Twelve good steps', html: R`
<p>Small lots show a mistake earlier. But how many mistakes are there to show? A desk goes through twelve steps, and each one works in 97% of the cases without a mistake. That sounds fine, but the desk must survive all of them:</p>
$$0.97^{12} = 69\%$$
<p>Almost every third desk was repaired somewhere on its way. In the report of the last step you see only "97% good". The product over all steps is called the [[rolled throughput yield::The chance that a product goes through all steps without a mistake or a repair: the product of all step yields]]. It shows the hidden factory, the people and hours that only repair.</p>
<p>A mistake becomes more expensive with each step. A wrong hole costs one board at the saw, a whole desk at the end, and a truck, an angry customer and a bad review after that. So check early, and best of all, make the mistake impossible: a holder into which the board fits in only one direction. This is called <i>poka-yoke</i>.</p>
<p>Where do you begin? Count the mistakes by kind, and sort them. In most factories, two or three kinds make most of the damage, so it is the ABC analysis again (S2). But sort by <b>cost</b> and not by number.</p>
<div data-ask="13"></div>` },
  { id: 'doe', lens: 'math', title: 'Eight experiments', html: R`
<p>Waiting and mistakes can be seen and counted. Sometimes nobody knows what to change, and you must ask the process itself. The glue of the desks is too weak: it breaks at 56 kg. You can change the temperature, the pressure and the time. What would you do? Most people change one thing at a time:</p>
${tab(['', 'Strength'], [['Everything as today', '56'], ['Temperature higher', '57'], ['Pressure higher', '53'], ['Time longer', '56']])}
<p>The result: temperature brings almost nothing, pressure makes it worse, time does nothing. "We have tried everything." Now try <b>all combinations</b> of low and high, $2^3 = 8$ experiments.</p>
<p>Click through the corners of the cube, and look for the best one. Which two settings must come together?</p>
<div data-fig="cube"></div>
<p>With a high temperature <b>and</b> a high pressure, the glue holds 72 kg. If you change one at a time, you cannot see it, because the pressure helps only when it is warm. This is an [[interaction::The effect of one setting depends on another one. Together they do something that the single effects do not show]].</p>
<p>How do you calculate the effects? The effect of the temperature is the mean of the four warm experiments minus the mean of the four cold ones:</p>
$$\frac{57 + 72 + 59 + 73}{4} - \frac{56 + 53 + 56 + 55}{4} = ${fmt(eff(g => g[0]), 2)} \text{ kg}$$
<p>Notice: <b>all eight</b> experiments work for this number. And all eight work for the pressure too, and for the time. One at a time, each comparison uses only two experiments. The reason is geometry (T12). Write low as −1 and high as +1. Then the three columns are at right angles to each other, so no effect disturbs another one. In K1, price and advertisement always came together, and you could not separate them. Here you <b>choose</b> the columns, and you choose them well.</p>
<p>The interaction gets a column of its own: multiply the two columns. Where temperature and pressure are both low or both high, it is +1. Its effect is ${fmt(eff(g => g[0] * g[1]), 2)} kg.</p>
<p>Two rules from T11: do the eight experiments in a random order, so that the warm afternoon does not look like an effect. And repeat some of them, so that you know the noise.</p>
<div data-ask="14"></div>
<div data-run="5"></div>` },
  { id: 'drill5', lens: 'math', title: 'Practice: flow, yield, effects', html: R`<div data-drills="19-23"></div>` },
  /* ================= Part 6 ================= */
  { id: 'oee', lens: 'sc', title: 'Where did the shift go?', html: R`
<p>We have improved the parts and the way between the machines. But what about the machine itself? The saw is the bottleneck (S13). A shift has 480 minutes, with a planned break of 30. The saw was broken for 35 minutes and was changed over for 25. A cut takes 0.5 minutes. At the end there are 620 legs, and 30 of them are scrap. Is this good?</p>
<p>Three questions, one after the other:</p>
${tab(['Question', 'Calculation', 'Result'], [['Was it running? <b>Availability</b>', '(450 − 60) / 450', '86.7%'], ['Was it fast? <b>Performance</b>', '620 · 0.5 / 390', '79.5%'], ['Was it right? <b>Quality</b>', '590 / 620', '95.2%'], ['[[OEE::Overall equipment effectiveness: the part of the planned time in which a machine made good parts at full speed. Availability times performance times quality]]', '0.867 · 0.795 · 0.952', '<b>65.6%</b>']])}
<div data-fig="shift"></div>
<p>The three factors look clever, but multiply them and almost everything cancels:</p>
$$\frac{390}{450} \cdot \frac{620 \cdot 0.5}{390} \cdot \frac{590}{620} = \frac{590 \cdot 0.5}{450}$$
<p>So the OEE is simply <b>the time that the good parts needed, divided by the planned time</b>. Use this short form to check the long one. The long form has another task: it tells you where to look. Here, the largest loss is speed. Nobody had noticed it, because a slow machine makes no noise. The idea comes from Seiichi Nakajima, who described it in 1988 as part of a whole maintenance program. {{nak}}</p>
<p>Two warnings. A high OEE on a machine that is <b>not</b> the bottleneck only means more stock (S13). And the number can be made nice: fewer changeovers give a better OEE, and longer waiting times for everybody.</p>
<div data-ask="15"></div>` },
  { id: 'repair', lens: 'math', title: 'Before it breaks', html: R`
<p>The first of the three questions was: was it running? This one deserves a calculation of its own. A machine runs on average 96 hours until it breaks (the mean time between failures, MTBF), and the repair takes 4 hours on average (the mean time to repair, MTTR). In the long run it is ready for</p>
$$\text{availability} = \frac{MTBF}{MTBF + MTTR} = \frac{96}{100} = 96\%$$
<p>So you have two ways, and the second one is often cheaper: break less often, or <b>repair faster</b>. A spare motor on the shelf and a clear instruction can cut four hours to one.</p>
<p>Should you change a part before it breaks? It depends on how it dies, and T6 showed two kinds. If it breaks by accident, with a constant risk (exponential), then an old part is as good as a new one, so changing it early is only expensive. If it wears out, the risk grows with the age, and then a planned change can pay.</p>
<p>Say the tool costs 100 to change in the evening, and 1,000 if it breaks in the shift. You change it after $T$ days, or when it breaks. With $F(T)$, the chance that it breaks before $T$, the cost of one life is $100\,(1 - F) + 1000\,F$. Divide by the mean length of a life and look for the smallest cost per day. It is the same balance as in S5: too early wastes tools, too late wastes shifts.</p>
<div data-fig="change"></div>
<p>Today, sensors measure heat and shaking, and a model says: "this bearing has about ten days". You know from the camera what to ask about such a sentence.</p>
<div data-ask="16"></div>` },
  { id: 'drill6', lens: 'math', title: 'Practice: machines', html: R`<div data-drills="24-27"></div>` },
  /* ================= Part 7 ================= */
  { id: 'pyramid', lens: 'tech', title: 'Four floors of software', html: R`
<p>In S10 to S13 you made plans: families for a year, products for weeks, parts by day, orders by hour. In a factory, each of these plans lives in a system. They are different because their clocks are different:</p>
${tab(['System', 'Its clock', 'What it knows', 'A question for it', 'Lesson'], [['<b>ERP</b>', 'days', 'Orders, stock, bills of materials, prices, money', '"What did we promise, and what do we have?"', 'S11, S12'], ['<b>APS</b>', 'days to hours', 'Capacity, sequence, alternatives', '"What is the best plan that is really possible?"', 'S10, S13, R2'], ['<b>MES</b>', 'minutes', 'Which order is on which machine now, who made what from which material', '"Where is order 5512? Which batch of steel was it?"', 'S13'], ['<b>Machine control</b>', 'thousandths of a second', 'Position, speed, temperature', '"Stop, the door is open."', '']])}
<p>[[ERP::Enterprise resource planning: one database for the orders, stock, purchases, production and accounts of a company]] is the memory of the company. If somebody books goods in the warehouse, the accountant sees it at once. Its planning is usually the MRP of S12, with fixed lead times and without a real view of the capacity.</p>
<p>[[APS::Advanced planning and scheduling: software that plans material and capacity together, often with optimization models]] was made to fill this hole. It takes the data of the ERP into fast memory, and looks at material and capacity <b>together</b>. Inside you would find old friends: linear programming, integer variables, and rules of thumb for the sequence. You have built small versions of it in S10, S12 and S13.</p>
<p>[[MES::Manufacturing execution system: software on the shop floor that tells each machine what to do now, and writes down what was really made]] knows what is really happening. Its most important gift is the way back: this desk, this day, this batch of glue. If the glue was bad, you call back 40 desks and not 4,000.</p>
<div data-ask="17"></div>` },
  { id: 'erp', lens: 'sc', title: 'Does it pay?', html: R`
<p>Such systems can cost a company a lot of money and years of work. What do they bring? Kevin Hendricks, Vinod Singhal and Jeff Stratman followed the shares and the profits of American companies after they had announced a new system: {{hss}}</p>
${tab(['System', 'Companies', 'Profitability', 'Share price'], [['ERP', '186', 'Some improvement, more for the early ones', 'No improvement'], ['Supply chain planning', '140', 'Improvement', 'Improvement'], ['Customer management', '80', 'No improvement found', 'No improvement found']])}
<p>The result is not "software is useless". Without a common memory, a large company cannot be run at all today. But a system alone does not make you better than others who bought the same one. And the planning systems, which <b>decide</b> and do not only remember, showed the clearer gain.</p>
<p>Why do so many projects bring less than was promised? Often for one boring reason: the data. Say each line of a bill of materials is right with 98%. A desk with 30 lines has a completely right list with</p>
$$0.98^{30} = 55\%$$
<p>So the MRP orders something wrong for almost every second product, very quickly and very exactly. The same is true for stock numbers and lead times. A planning system is a machine that turns data into orders. It does not make bad data better. It makes them faster.</p>
<div data-ask="18"></div>` },
  { id: 'buy', lens: 'sc', title: 'Six questions before you sign', html: R`
<p>You may sit in the room when your company chooses such a system. These questions cost nothing:</p>
<ol><li><b>Which decision will be better, and what is it worth in a year?</b> If nobody can say it, stop here.</li><li><b>Are our data good enough?</b> Take 30 products, and compare the bill of materials, the stock and the lead time with reality.</li><li><b>Does it show one of our real weeks?</b> Not their demo. Give them your orders of last March, and compare their plan with what you did.</li><li><b>What happens if a planner changes the plan?</b> He will. A system that makes this hard will be replaced by Excel after three weeks.</li><li><b>Can it explain itself?</b> "Why is this order late?" needs an answer that a person can check (R1).</li><li><b>What does the simplest solution bring?</b> A clean list and a rule on one page are sometimes 80% of the gain. Compare with this, not with chaos.</li></ol>
<p>And change the work <b>before</b> you buy the software. If an approval needs seven signatures, the new system will make seven electronic signatures.</p>
<p>Here is your place, by the way. Between the people who know the factory and the people who know the software, there are few who understand both, and who can check a promise with numbers. This is what you are learning.</p>
<div data-essay="1"></div>
<div data-essay="2"></div>
<div data-ask="19"></div>` },
  { id: 'drill7', lens: 'math', title: 'Practice: systems and data', html: R`<div data-drills="28-31"></div>` }],
  mine: [[R`Explain it`, R`Explain to a careful worker why he makes the parts worse when he corrects the machine after each single part. Use two numbers that are only noise.`], [R`Use it`, R`Choose a number that you see every day, such as your travel time. Which reasons are always there, and which would be a special one? Say when you would react, and when you would do nothing.`], [R`Doubt it`, R`A supplier shows a capability of 1.34 from 30 parts and a camera that "finds 95% of all faults". Which question do you ask about each of the two numbers?`]],
  asks: [
    { q: 'Which one is a special cause?', opts: [['A new batch of steel is harder than all others before', 'One reason, not always there. You can find it and talk to the supplier.'], ['The rings differ by a few thousandths from each other', 'Always there, with hundreds of small reasons.'], ['The room is a little warmer at noon, every day', 'This is a part of the normal process. If it matters, change the process.']] },
    { q: 'The mean range of samples of <b>two</b> parts is 0.0564 mm. What is σ in mm?', num: .05, tol: .0002, hint: 'For two parts, $d_2 = 1.128$.', why: '$0.0564/1.128 = 0.050$' },
    { q: 'The means are all inside, but one range is above its limit. What does it say?', opts: [['The rings of this sample were more different than usual', 'The noise has grown. Perhaps the holder is loose.'], ['The centre has moved', 'This would show in the means.'], ['Nothing, only the means count', 'The limits of the means were made from the ranges. So the ranges come first.']] },
    { q: 'Each sample gives a signal with the probability 0.2. How many samples does it take on average until the first signal?', num: 5, tol: .01, hint: '$1/p$', why: 'The mean of the geometric distribution (T6).' },
    { q: '$C = 1.2$, the next value is $z = 1.8$, and $k = 0.5$. What is the new $C$?', num: 2.5, tol: .001, hint: '$1.2 + 1.8 - 0.5$', why: '2.5. If it were negative, it would be 0.' },
    { q: 'A worker corrects the machine after each part by the full error. The noise has the variance 4. What is the variance of the parts now?', num: 8, tol: .01, hint: '$\\operatorname{Var}(e_i - e_{i-1})$', why: 'Two independent noises: 4 + 4.' },
    { q: 'A machine makes 8% scrap every day. The chart has been quiet for months. What do you do?', opts: [['Change the process: another machine, material or method', 'Nothing special happens here. The scrap is a part of the normal process.'], ['Look for the special cause of today', 'There is none. You would find a reason that is not one.'], ['Make the control limits tighter', 'Then you get false alarms, and still 8% scrap.']] },
    { q: '$C_p = 1.8$ and $C_{pk} = 0.6$. What is the cheapest step?', opts: [['Move the centre', 'The machine is exact enough. It aims at the wrong place.'], ['Buy a more exact machine', 'The noise is not the problem. $C_p$ is high.'], ['Sort out the bad parts', 'You would pay for this every day.']] },
    { q: 'The nearer wall is 4 standard deviations away, and the centre drifts by 1.5σ towards it. How many standard deviations are left?', num: 2.5, tol: .001, hint: '4 − 1.5', why: 'About 6,200 bad parts per million.' },
    { q: 'The target is 100, the mean 103, the standard deviation 4. What is the mean of $(x - T)^2$?', num: 25, tol: .01, hint: 'Variance + squared bias.', why: '$16 + 9 = 25$' },
    { q: 'All that you see has the variance 0.0100. The gauge has 0.0036. What is the <b>standard deviation</b> of the parts?', num: .08, tol: .0005, hint: 'Take the variances away from each other, then the root.', why: '$\\sqrt{0.0064} = 0.08$' },
    { q: 'The factory gets better. Now only 0.1% of the table tops are bad. The camera stays the same. What happens to $P(\\text{bad} \\mid \\text{alarm})$?', opts: [['It falls', 'Fewer real problems, and the same number of false alarms: about 5% instead of 19%.'], ['It rises', 'The quality rises, but there are fewer bad ones to find.'], ['It stays at 19%', 'It depends on how rare the bad ones are.']] },
    { q: 'Four steps of 2 minutes each, stacks of 20. How many minutes until the stack is finished, if each stack moves as a whole?', num: 160, tol: .01, hint: 'steps · b · t', why: '4 · 20 · 2 = 160. One by one, it would be (4 + 19) · 2 = 46.' },
    { q: 'Five steps, each with 90% right. What is the rolled yield in percent? Whole number.', num: 59, tol: .6, hint: '$0.9^5$', why: '59%. No single step looks so bad.' },
    { q: 'Cold and dry 10, warm and dry 12, cold and wet 14, warm and wet 24. Is there an interaction?', opts: [['Yes. Warm brings +2 when it is dry, and +10 when it is wet', 'The effect of one setting depends on the other one.'], ['No, both are good', 'Without an interaction, warm and wet would be 16.'], ['You cannot see it from four numbers', 'You can, if the noise is small.']] },
    { q: 'A machine made 400 good parts in 420 planned minutes. A part needs 0.7 minutes at full speed. What is the OEE in percent? One decimal.', num: 66.7, tol: .06, hint: '400 · 0.7 / 420', why: '280/420. You need no other number.' },
    { q: 'A lamp dies by accident. Its risk is the same every day, also after five years. Should you change it early?', opts: [['No. An old lamp is as good as a new one', 'With an exponential life, the lamp does not remember its age.'], ['Yes, after half of its mean life', 'You would throw away good lamps and have the same number of failures.'], ['Yes, if it is cheap', 'Also cheap things should not be thrown away for nothing.']] },
    { q: 'A customer finds bad glue in one desk. Which system helps to find all other desks with this glue?', opts: [['MES', 'It has written down which batch went into which desk.'], ['APS', 'It plans what will be made, not what was used.'], ['Machine control', 'It knows only the present second.']] },
    { q: 'Each line of a bill of materials is right with 99%. How likely is a list with 70 lines completely right? In percent, whole number.', num: 49, tol: .6, hint: '$0.99^{70}$', why: '49%. This is why serious companies ask for 99.9%.' },
    { q: 'A supplier shows a beautiful demo of his planning system. What is the best next step?', opts: [['Give him the orders of one of your bad weeks', 'Then you compare his plan with what really happened.'], ['Ask for a second demo', 'It will be beautiful too.'], ['Ask for the price', 'First you need to know what it is worth.']] }],
  essays: [
    { q: 'Night shift, 2:40. The mean of the last sample is outside the limits. The worker writes: "All rings are inside the tolerance, so I keep the machine running. OK?" Answer him in 60 to 120 words. Say what he should do now, in which order, and why the tolerance does not help here.', min: 30, answer: R`<p>Thank you for writing. You are right, the rings are still good. That is lucky for us: we have time to find the reason before there is scrap.</p><p>The chart says that <b>something has changed</b>, and not that the parts are bad. Please do this now: 1. Measure five more rings, to be sure that it was not a wrong measurement. 2. If they are high too, stop the machine and look at the tool. It has run for a long time. 3. Put the rings since the last good sample into a separate box, with a note. 4. Write down what you found and when.</p><p>Please do not turn the screw before you know the reason. Then the next shift would search for two problems.</p>`, points: ['You explained the difference between "changed" and "bad".', 'You gave steps in a clear order.', 'You thought of the parts since the last good sample.', 'You asked him not to adjust before the reason is known.'] },
    { q: 'Your boss comes back from a trade fair: "We will buy an AI camera for the paint shop. It finds 98% of all mistakes!" About 0.4% of your parts have a mistake. Write to him in 80 to 140 words with your questions and one calculation (assume that 3% of the good parts give a false alarm).', min: 40, answer: R`<p>This could help us, and I would like to test it. Before we order, I need one more number: how often does it call a <b>good</b> part bad?</p><p>Say it is 3%. Of 10,000 parts, 40 have a mistake, and the camera finds 39 of them. But it also stops 299 good ones. So if it rings, the part is bad in only 39 of 338 cases, about 12%. If we throw all of them away, we lose more than we save. If Lan looks at the 338 parts again, she needs an hour, and not the whole day as now. Then it is a very good idea.</p><p>Can we ask for a test with 2,000 of our own parts, with 50 bad ones that we know? After that we can calculate what it saves in a year.</p>`, points: ['You asked for the false alarms.', 'You calculated how many alarms are real (about 12%).', 'You said for which use it is good and for which it is not.', 'You proposed a test with your own parts.'] },
    { q: 'In four weeks, your company will start its new ERP. You compared 30 bills of materials with reality: 11 had at least one mistake. The project manager wants to keep the date. Write a recommendation in 90 to 150 words.', min: 45, answer: R`<p>I recommend that we start with one product family in four weeks, and with the others only when their data are right.</p><p>We compared 30 bills of materials with real products. In 11 of them, at least one line was wrong. If we start with these data, the system will order wrong material for more than a third of our products from the first night on. The old Excel had the same mistakes, but Mrs Hoa corrected them by hand. The new system will not call her.</p><p>For the family "small desks", 14 lists must be checked. Two people need four days. We measure again with a new sample of 30 lines and start when at least 29 are right. For each later family we do the same, about one every two weeks.</p><p>We lose about two months. A wrong start would cost us more, and also the trust of the planners.</p>`, points: ['The recommendation stands at the beginning.', 'You used the 11 of 30 and said what it means every day.', 'You offered a way that keeps a part of the date.', 'You named a measurable condition for the start.'] }],
  runs: [
    { task: 'The control chart. Calculate σ from the ranges of the first 25 samples, and the two limits for the means. The program then lists all samples outside.', start: RD + R`means = X.mean(axis=1)
ranges = X.max(axis=1) - X.min(axis=1)
quiet = slice(0, 25)                                     # samples 1 to 25

centre = means[quiet].mean()
sigma =                                                  # d2 = 2.326 for five parts
low = 
high = 
print(f"sigma {sigma:.5f}   limits {low:.4f} to {high:.4f}")

outside = [i + 1 for i, m in enumerate(means) if not low <= m <= high]
print("means outside:", outside)
print("ranges outside:", [i + 1 for i, r in enumerate(ranges) if r > 2.114 * ranges[quiet].mean()])

# the mistake that many people make: sigma from all rings of the whole time
s_all = X.std(ddof=1)
print(f"sigma from everything: {s_all:.5f}, outside:", [i + 1 for i, m in enumerate(means) if abs(m - X.mean()) > 3 * s_all / 5 ** 0.5])`, check: R`
assert abs(sigma - 0.009785) < 1e-5, "ranges[quiet].mean() / 2.326"
assert abs(low - 73.98805) < 1e-4 and abs(high - 74.0143) < 1e-4, "centre -+ 3 * sigma / 5 ** 0.5"
assert outside == [37, 38, 39]`, hint: '<code>ranges[quiet].mean() / 2.326</code>, then <code>centre - 3 * sigma / 5 ** 0.5</code>', answer: RD + R`means = X.mean(axis=1)
ranges = X.max(axis=1) - X.min(axis=1)
quiet = slice(0, 25)                                     # samples 1 to 25

centre = means[quiet].mean()
sigma = ranges[quiet].mean() / 2.326                     # d2 = 2.326 for five parts
low = centre - 3 * sigma / 5 ** 0.5
high = centre + 3 * sigma / 5 ** 0.5
print(f"sigma {sigma:.5f}   limits {low:.4f} to {high:.4f}")

outside = [i + 1 for i, m in enumerate(means) if not low <= m <= high]
print("means outside:", outside)
print("ranges outside:", [i + 1 for i, r in enumerate(ranges) if r > 2.114 * ranges[quiet].mean()])

# the mistake that many people make: sigma from all rings of the whole time
s_all = X.std(ddof=1)
print(f"sigma from everything: {s_all:.5f}, outside:", [i + 1 for i, m in enumerate(means) if abs(m - X.mean()) > 3 * s_all / 5 ** 0.5])`, done: 'With σ from all rings, the limits become wider and the centre moves up. Sample 37 is no longer seen. The disturbance has hidden itself.' },
    { task: 'How fast is the alarm? Complete the probability that a sample is outside after a shift of d standard deviations, and check the formula with a simulation.', start: R`import numpy as np
from math import erf, sqrt

def Phi(z):                                              # area to the left of z
    return 0.5 * (1 + erf(z / sqrt(2)))

def p_out(d, n):
    return 

def arl(d, n):
    return 1 / p_out(d, n)

print("shift     n=1     n=5    n=10")
for d in [0, 0.5, 1, 1.5, 2]:
    print(f"{d:4}  " + "".join(f"{arl(d, n):8.1f}" for n in [1, 5, 10]))

# simulation: 20,000 times, count the samples until the first one outside
rng = np.random.default_rng(3)
d, n = 1, 5
z = rng.normal(d * sqrt(n), 1, size=(20000, 200))
first = (np.abs(z) > 3).argmax(axis=1) + 1
print(f"formula {arl(d, n):.2f}   simulation {first.mean():.2f}   longest wait {first.max()}")`, check: R`
assert abs(arl(0, 5) - 370.4) < 0.2, "both sides: 1 - Phi(3 - d*sqrt(n)) + Phi(-3 - d*sqrt(n))"
assert abs(arl(1, 5) - 4.50) < 0.02 and abs(arl(1, 1) - 43.9) < 0.1`, hint: '<code>1 - Phi(3 - d * sqrt(n)) + Phi(-3 - d * sqrt(n))</code>', answer: R`import numpy as np
from math import erf, sqrt

def Phi(z):                                              # area to the left of z
    return 0.5 * (1 + erf(z / sqrt(2)))

def p_out(d, n):
    return 1 - Phi(3 - d * sqrt(n)) + Phi(-3 - d * sqrt(n))

def arl(d, n):
    return 1 / p_out(d, n)

print("shift     n=1     n=5    n=10")
for d in [0, 0.5, 1, 1.5, 2]:
    print(f"{d:4}  " + "".join(f"{arl(d, n):8.1f}" for n in [1, 5, 10]))

# simulation: 20,000 times, count the samples until the first one outside
rng = np.random.default_rng(3)
d, n = 1, 5
z = rng.normal(d * sqrt(n), 1, size=(20000, 200))
first = (np.abs(z) > 3).argmax(axis=1) + 1
print(f"formula {arl(d, n):.2f}   simulation {first.mean():.2f}   longest wait {first.max()}")`, done: 'The mean wait is 4.5 samples, but in some cases it was more than 30. An average run length is an average.' },
    { task: 'A CUSUM for the rings. Complete the two recursions: one for shifts up, one for shifts down. When does it ring the bell with h = 4, and when with h = 5?', start: RD + R`means = X.mean(axis=1)
centre, sigma = means[:25].mean(), (X.max(1) - X.min(1))[:25].mean() / 2.326
z = (means - centre) / (sigma / 5 ** 0.5)

def cusum(z, k=0.5):
    up, down, U, D = 0, 0, [], []
    for v in z:
        up = 
        down = 
        U.append(up); D.append(down)
    return np.array(U), np.array(D)

U, D = cusum(z)
for h in [4, 5]:
    hit = np.flatnonzero((U > h) | (D > h))
    print(f"h = {h}: first signal at sample {hit[0] + 1}")
print("usual chart: first signal at sample", np.flatnonzero(np.abs(z) > 3)[0] + 1)
print("U, samples 30 to 40:", U[29:].round(1))`, check: R`
a, b = cusum(np.array([1.0, 2.0, -3.0, -2.0]))
assert np.allclose(a, [0.5, 2.0, 0, 0]), "up = max(0, up + v - k)"
assert np.allclose(b, [0, 0, 2.5, 4.0]), "down = max(0, down - v - k)"`, hint: '<code>max(0, up + v - k)</code> and <code>max(0, down - v - k)</code>', answer: RD + R`means = X.mean(axis=1)
centre, sigma = means[:25].mean(), (X.max(1) - X.min(1))[:25].mean() / 2.326
z = (means - centre) / (sigma / 5 ** 0.5)

def cusum(z, k=0.5):
    up, down, U, D = 0, 0, [], []
    for v in z:
        up = max(0, up + v - k)
        down = max(0, down - v - k)
        U.append(up); D.append(down)
    return np.array(U), np.array(D)

U, D = cusum(z)
for h in [4, 5]:
    hit = np.flatnonzero((U > h) | (D > h))
    print(f"h = {h}: first signal at sample {hit[0] + 1}")
print("usual chart: first signal at sample", np.flatnonzero(np.abs(z) > 3)[0] + 1)
print("U, samples 30 to 40:", U[29:].round(1))`, done: 'With h = 4 the bell rings two samples earlier, but it would also ring more often without a reason. There is no free alarm.' },
    { task: 'Is the process good enough, and how sure are you? Complete Cp and Cpk. The program then draws 125 rings again and again with replacement (T10) and shows how much Cpk moves.', start: RD + R`low, high = 73.95, 74.05
quiet = X[:25]

def capability(S):                                       # S: samples of five
    centre = S.mean()
    sigma = (S.max(axis=1) - S.min(axis=1)).mean() / 2.326
    cp = 
    cpk = 
    return cp, cpk

cp, cpk = capability(quiet)
print(f"Cp {cp:.2f}   Cpk {cpk:.2f}")
print("samples 35 to 40: Cpk %.2f" % capability(X[34:])[1])

rng = np.random.default_rng(1)
again = [capability(quiet[rng.integers(0, 25, 25)])[1] for _ in range(4000)]
print("95%% of the repetitions: %.2f to %.2f" % tuple(np.quantile(again, [0.025, 0.975])))`, check: R`
assert abs(cp - 1.703) < 0.003, "(high - low) / (6 * sigma)"
assert abs(cpk - 1.663) < 0.003, "min(high - centre, centre - low) / (3 * sigma)"`, hint: '<code>(high - low) / (6 * sigma)</code> and <code>min(high - centre, centre - low) / (3 * sigma)</code>', answer: RD + R`low, high = 73.95, 74.05
quiet = X[:25]

def capability(S):                                       # S: samples of five
    centre = S.mean()
    sigma = (S.max(axis=1) - S.min(axis=1)).mean() / 2.326
    cp = (high - low) / (6 * sigma)
    cpk = min(high - centre, centre - low) / (3 * sigma)
    return cp, cpk

cp, cpk = capability(quiet)
print(f"Cp {cp:.2f}   Cpk {cpk:.2f}")
print("samples 35 to 40: Cpk %.2f" % capability(X[34:])[1])

rng = np.random.default_rng(1)
again = [capability(quiet[rng.integers(0, 25, 25)])[1] for _ in range(4000)]
print("95%% of the repetitions: %.2f to %.2f" % tuple(np.quantile(again, [0.025, 0.975])))`, done: 'The last six samples give 1.02 here, and 1.20 in the text. The text used the σ of the quiet time, this program the σ of these 30 rings. So few rings say little. Even with 125 rings, the index is known only to about ±0.2. If a contract asks for 1.33, a measured 1.40 is no proof.' },
    { task: 'Ten desk legs, each measured three times. Separate the noise of the gauge from the differences between the legs. Complete the two variances.', start: R`import numpy as np
L = np.array([[719.99, 719.97, 719.98], [719.99, 719.98, 719.96], [719.99, 719.98, 719.99], [720.00, 720.00, 720.01],
              [720.02, 720.02, 720.03], [720.01, 719.99, 720.00], [719.98, 719.99, 719.98], [719.98, 719.98, 719.98],
              [720.01, 720.01, 720.01], [720.02, 720.03, 720.02]])      # one row for each leg

gauge =                                                  # mean of the 10 variances inside the rows (ddof=1)
part =                                                   # variance of the 10 row means (ddof=1), minus gauge / 3
print(f"gauge: sd {gauge ** 0.5:.4f} mm    legs: sd {part ** 0.5:.4f} mm")

seen = gauge + part
print(f"the gauge has {(gauge / seen) ** 0.5:.0%} of what we see (as standard deviations)")

tolerance = 0.12                                         # 720.00 +- 0.06
print(f"Cp that we see: {tolerance / 6 / seen ** 0.5:.2f}    Cp of the legs themselves: {tolerance / 6 / part ** 0.5:.2f}")`, check: R`
assert abs(gauge - 6.0e-5) < 1e-6, "L.var(axis=1, ddof=1).mean()"
assert abs(part - 3.0099e-4) < 2e-6, "L.mean(axis=1).var(ddof=1) - gauge / 3"`, hint: '<code>L.var(axis=1, ddof=1).mean()</code> and <code>L.mean(axis=1).var(ddof=1) - gauge / 3</code>', answer: R`import numpy as np
L = np.array([[719.99, 719.97, 719.98], [719.99, 719.98, 719.96], [719.99, 719.98, 719.99], [720.00, 720.00, 720.01],
              [720.02, 720.02, 720.03], [720.01, 719.99, 720.00], [719.98, 719.99, 719.98], [719.98, 719.98, 719.98],
              [720.01, 720.01, 720.01], [720.02, 720.03, 720.02]])      # one row for each leg

gauge = L.var(axis=1, ddof=1).mean()                     # mean of the 10 variances inside the rows (ddof=1)
part = L.mean(axis=1).var(ddof=1) - gauge / 3            # variance of the 10 row means (ddof=1), minus gauge / 3
print(f"gauge: sd {gauge ** 0.5:.4f} mm    legs: sd {part ** 0.5:.4f} mm")

seen = gauge + part
print(f"the gauge has {(gauge / seen) ** 0.5:.0%} of what we see (as standard deviations)")

tolerance = 0.12                                         # 720.00 +- 0.06
print(f"Cp that we see: {tolerance / 6 / seen ** 0.5:.2f}    Cp of the legs themselves: {tolerance / 6 / part ** 0.5:.2f}")`, done: 'The legs are better than they look. With a better gauge, the measured Cp would rise from 1.05 towards 1.15, and nobody would have touched the saw.' },
    { task: 'The eight glue experiments. Build the column of the interaction, and calculate all effects with one line of matrix algebra: for each column, the mean at +1 minus the mean at −1.', start: R`import numpy as np
T = np.array([-1, 1, -1, 1, -1, 1, -1, 1])               # temperature
P = np.array([-1, -1, 1, 1, -1, -1, 1, 1])               # pressure
H = np.array([-1, -1, -1, -1, 1, 1, 1, 1])               # time
y = np.array([56, 57, 53, 72, 56, 59, 55, 73])           # strength in kg

TP =                                                     # interaction of temperature and pressure
X = np.column_stack([T, P, H, TP])
print("columns at right angles:\n", X.T @ X)

effects =                                                # four numbers
for name, e in zip(["temperature", "pressure", "time", "temp x pressure"], effects):
    print(f"{name:16} {e:6.2f}")

best = y.mean() + (effects[0] + effects[1] + effects[3]) / 2
print("prediction for warm and high pressure:", best, "  measured:", y[(T > 0) & (P > 0)].mean())`, check: R`
assert np.allclose(TP, [1, -1, -1, 1, 1, -1, -1, 1]), "T * P"
assert np.allclose(effects, [10.25, 6.25, 1.25, 8.25]), "X.T @ y / 4: four values at +1, four at -1"`, hint: '<code>T * P</code>. And <code>X.T @ y</code> adds the four values at +1 and takes away the four at −1. Divide by 4.', answer: R`import numpy as np
T = np.array([-1, 1, -1, 1, -1, 1, -1, 1])               # temperature
P = np.array([-1, -1, 1, 1, -1, -1, 1, 1])               # pressure
H = np.array([-1, -1, -1, -1, 1, 1, 1, 1])               # time
y = np.array([56, 57, 53, 72, 56, 59, 55, 73])           # strength in kg

TP = T * P                                               # interaction of temperature and pressure
X = np.column_stack([T, P, H, TP])
print("columns at right angles:\n", X.T @ X)

effects = X.T @ y / 4                                    # four numbers
for name, e in zip(["temperature", "pressure", "time", "temp x pressure"], effects):
    print(f"{name:16} {e:6.2f}")

best = y.mean() + (effects[0] + effects[1] + effects[3]) / 2
print("prediction for warm and high pressure:", best, "  measured:", y[(T > 0) & (P > 0)].mean())`, done: 'X\'X has zeros outside the diagonal. So the normal equations of K1 fall apart into four small divisions. Good planning before the experiment replaces difficult mathematics after it.' }],
  drills: [
    /* Part 1: 0-4 */
    { s: 'Mean and range', make: r => { const b = r.int(40, 60), x = Array.from({ length: 5 }, () => b + r.int(-9, 9) / 10), w = r.pick([0, 1]); return { q: `One sample: ${x.map(v => plain(v, 1)).join(', ')} mm. What is its ${w ? 'range' : 'mean'}? ${w ? 'One decimal.' : 'Two decimals.'}`, num: w ? Math.max(...x) - Math.min(...x) : mean(x), tol: .006, hint: w ? 'The largest minus the smallest.' : 'Add up, divide by 5.', steps: [w ? `$${plain(Math.max(...x), 1)} - ${plain(Math.min(...x), 1)} = ${plain(Math.max(...x) - Math.min(...x), 1)}$` : `$${plain(sum(x), 1)}/5 = ${plain(mean(x), 2)}$`] }; } },
    { s: 'From ranges to σ', make: r => { const n = r.pick([2, 3, 4, 5]), R = r.int(20, 400) / 100; return { q: `Samples of ${n} parts have a mean range of ${plain(R, 2)} mm. For ${n} parts, $d_2 = ${plain(D2[n], 3)}$. What is σ? Three decimals.`, num: R / D2[n], tol: .0006, hint: 'Divide by $d_2$.', steps: [`$${plain(R, 2)}/${plain(D2[n], 3)} = ${plain(R / D2[n], 3)}$ mm`] }; } },
    { s: 'The upper limit', make: r => { const n = r.pick([4, 9, 16, 25]), c = r.int(50, 200), s = r.int(2, 30) / 10, v = c + 3 * s / Math.sqrt(n); return { q: `The centre is ${c} mm, σ of a single part is ${plain(s, 1)} mm, and each sample has ${n} parts. What is the upper control limit for the means? Two decimals.`, num: v, tol: .006, hint: `$\\sqrt{${n}} = ${Math.sqrt(n)}$`, steps: [`$${c} + 3 \\cdot ${plain(s, 1)}/${Math.sqrt(n)} = ${plain(v, 2)}$`] }; } },
    { s: 'How many are outside?', make: r => { const c = r.int(30, 80), u = r.int(3, 8), x = Array.from({ length: 10 }, () => c + r.int(-10, 10)), n = x.filter(v => Math.abs(v - c) > u).length; return { q: `Limits: ${c - u} and ${c + u}. Means of ten samples: ${x.join(', ')}. How many are outside?`, num: n, tol: .01, hint: 'A value exactly on the limit is still inside.', steps: [`Outside: ${x.filter(v => Math.abs(v - c) > u).join(', ') || 'none'}`, `Number: ${n}`] }; } },
    { s: 'How many standard deviations?', make: r => { const n = r.pick([4, 9, 16]), c = r.int(50, 150), s = r.int(2, 12) / 2, x = c + r.int(-30, 30) / 10, z = (x - c) / (s / Math.sqrt(n)); return { q: `The centre is ${c}, σ of a single part is ${plain(s, 1)}. The mean of ${n} parts is ${plain(x, 1)}. How many of its own standard deviations is it away from the centre? With the sign, two decimals.`, num: z, tol: .006, hint: 'A mean of $n$ parts has the standard deviation $\\sigma/\\sqrt n$.', steps: [`$\\sigma/\\sqrt{${n}} = ${plain(s / Math.sqrt(n), 3)}$`, `$${plain(x - c, 1)}/${plain(s / Math.sqrt(n), 3)} = ${plain(z, 2)}$`] }; } },
    /* Part 2: 5-9 */
    { s: 'Wait for the alarm', make: r => { const p = r.int(2, 60), m = r.pick([15, 20, 30, 60]); return { q: `After a change, each sample gives a signal with ${p}%. A sample is taken every ${m} minutes. After how many <b>minutes</b> does the alarm come on average? One decimal.`, num: 100 / p * m, tol: .06, hint: 'First the mean number of samples.', steps: [`$1/${p / 100} = ${plain(100 / p, 2)}$ samples`, `$${plain(100 / p, 3)} \\cdot ${m} = ${plain(100 / p * m, 1)}$ minutes`] }; } },
    { s: 'Not seen five times', make: r => { const p = r.int(10, 60), n = r.int(2, 8); return { q: `After a change, each sample gives a signal with ${p}%, independently. How likely is the change <b>not</b> seen in ${n} samples? In percent, one decimal.`, num: 100 * (1 - p / 100) ** n, tol: .06, hint: 'All of them must miss it.', steps: [`$${plain(1 - p / 100, 2)}^{${n}} = ${plain(100 * (1 - p / 100) ** n, 1)}\\%$`] }; } },
    { s: 'What is left of the three?', make: r => { const n = r.pick([4, 9, 16]), d = r.int(1, 7) / 10; return { q: `The centre moves up by ${d}σ (of a single part). The samples have ${n} parts, and the limit is 3 standard deviations of the mean. How many standard deviations of the mean are left between the new centre and the upper limit? One decimal.`, num: 3 - d * Math.sqrt(n), tol: .01, hint: 'In units of the mean, the shift is $\\delta\\sqrt n$.', steps: [`$3 - ${d} \\cdot ${Math.sqrt(n)} = ${plain(3 - d * Math.sqrt(n), 1)}$`] }; } },
    { s: 'CUSUM by hand', make: r => { const z = Array.from({ length: 5 }, () => r.int(-12, 25) / 10), C = cusum(z, .5); return { q: `The values $z$ are ${z.map(v => plain(v, 1)).join(', ')}. The sum starts at 0, and $k = 0.5$. What is $C$ after the fifth value? One decimal.`, num: C[4], tol: .01, hint: '$C = \\max(0,\\ C + z - 0.5)$, five times.', steps: [`$C$: ${C.map(v => plain(v, 1)).join(', ')}`] }; } },
    { s: 'Too much care', make: r => { const s = r.int(2, 30) / 10; return { q: `The noise of a stable machine has the standard deviation ${plain(s, 1)}. A worker corrects it after each part by the full error. What is the standard deviation of the parts now? Two decimals.`, num: s * Math.SQRT2, tol: .006, hint: 'The variance doubles.', steps: [`$${plain(s, 1)} \\cdot \\sqrt2 = ${plain(s * Math.SQRT2, 2)}$`] }; } },
    /* Part 3: 10-14 */
    { s: 'Cp', make: r => { const t = r.int(2, 30) / 10, s = r.int(8, 40) / 100; return { q: `The tolerance is ±${plain(t, 1)} mm, σ is ${plain(s, 2)} mm. What is $C_p$? Two decimals.`, num: t / 3 / s, tol: .006, hint: 'The whole width is two times that number.', steps: [`$${plain(2 * t, 1)}/(6 \\cdot ${plain(s, 2)}) = ${plain(t / 3 / s, 2)}$`] }; } },
    { s: 'Cpk', make: r => { const T = r.int(20, 90), t = r.int(5, 30) / 10, s = r.int(10, 60) / 100, m = T + r.int(-Math.floor(t * 8), Math.floor(t * 8)) / 10, v = cpk(m, s, T - t, T + t); return { q: `Tolerance ${plain(T - t, 1)} to ${plain(T + t, 1)} mm, centre ${plain(m, 1)} mm, σ ${plain(s, 2)} mm. What is $C_{pk}$? Two decimals.`, num: v, tol: .006, hint: 'Take the nearer wall.', steps: [`Distances: ${plain(m - T + t, 1)} and ${plain(T + t - m, 1)}`, `$${plain(Math.min(m - T + t, T + t - m), 1)}/(3 \\cdot ${plain(s, 2)}) = ${plain(v, 2)}$`] }; } },
    { s: 'How exact must the machine be?', make: r => { const t = r.int(5, 60) / 10, c = r.pick([1, 1.33, 1.5, 1.67, 2]); return { q: `The tolerance is ±${plain(t, 1)} mm, and the customer asks for $C_p = ${c}$. How large may σ be at most? Three decimals.`, num: t / 3 / c, tol: .0006, hint: '$\\sigma = \\text{width}/(6\\,C_p)$', steps: [`$${plain(2 * t, 1)}/(6 \\cdot ${c}) = ${plain(t / 3 / c, 3)}$ mm`] }; } },
    { s: 'Bad parts a year', make: r => { const p = r.int(5, 900), n = r.int(1, 40) * 10; return { q: `A process makes ${p} bad parts per million. The factory makes ${n},000 parts a year. How many bad ones do you expect? One decimal.`, num: p * n / 1000, tol: .06, hint: 'Divide by a million, multiply by the parts.', steps: [`$${p} \\cdot ${n * 1000}/1{,}000{,}000 = ${plain(p * n / 1000, 1)}$`] }; } },
    { s: 'Taguchi\'s loss', make: r => { const k = r.int(2, 20), T = r.int(20, 80), m = T + r.int(-4, 4), s = r.int(1, 5); return { q: `The loss of a part is $${k}\\,(x - T)^2$ with the target $T = ${T}$. The process has the mean ${m} and the standard deviation ${s}. What is the mean loss per part?`, num: k * (s * s + (m - T) ** 2), tol: .01, hint: '$k(\\sigma^2 + (\\mu - T)^2)$', steps: [`$${k} \\cdot (${s * s} + ${(m - T) ** 2}) = ${k * (s * s + (m - T) ** 2)}$`] }; } },
    /* Part 4: 15-18 */
    { s: 'Take the gauge away', make: r => { const p = r.int(3, 30), g = r.int(1, 12), v = Math.sqrt(p * p + g * g); return { q: `The measured values have the standard deviation ${plain(v, 2)}, and the gauge alone has ${g}. What is the standard deviation of the parts? One decimal.`, num: Math.sqrt(Math.round(v * 100) ** 2 / 1e4 - g * g), tol: .06, hint: 'Variances add, standard deviations do not.', steps: [`$${plain(v, 2)}^2 - ${g}^2 = ${plain(Math.round(v * 100) ** 2 / 1e4 - g * g, 1)}$`, `Root: ${plain(Math.sqrt(Math.round(v * 100) ** 2 / 1e4 - g * g), 1)}`] }; } },
    { s: 'The share of the gauge', make: r => { const p = r.int(5, 40), g = r.int(1, 25), v = 100 * g / Math.hypot(p, g); return { q: `Parts: standard deviation ${p}. Gauge: ${g}. How many percent of the standard deviation that you see is the gauge? One decimal.`, num: v, tol: .06, hint: 'First what you see: $\\sqrt{\\text{part}^2 + \\text{gauge}^2}$.', steps: [`Seen: ${plain(Math.hypot(p, g), 2)}`, `$${g}/${plain(Math.hypot(p, g), 2)} = ${plain(v, 1)}\\%$, ${v < 10 ? 'good' : v < 30 ? 'acceptable for some uses' : 'too much'}`] }; } },
    { s: 'Is the alarm right?', make: r => { const b = r.pick([.2, .5, 1, 2, 4]), s = r.int(80, 99), f = r.int(1, 8), v = 100 * b * s / (b * s + (100 - b) * f); return { q: `${b}% of the parts are bad. A camera finds ${s}% of them, and it calls ${f}% of the good ones bad. The camera rings. How likely is the part bad? In percent, one decimal.`, num: v, tol: .06, hint: 'Take 10,000 parts and count.', steps: [`Real alarms: $10{,}000 \\cdot ${b / 100} \\cdot ${s / 100} = ${plain(b * s, 1)}$`, `False ones: $10{,}000 \\cdot ${plain(1 - b / 100, 3)} \\cdot ${f / 100} = ${plain((100 - b) * f, 1)}$`, `${plain(v, 1)}%`] }; } },
    { s: 'Measure several times', make: r => { const g = r.int(4, 40), n = r.pick([4, 9, 16, 25]); return { q: `A gauge has the standard deviation ${g} µm. You measure the same part ${n} times and take the mean. What is the standard deviation of this mean? One decimal.`, num: g / Math.sqrt(n), tol: .06, hint: 'T10: divide by the root.', steps: [`$${g}/${Math.sqrt(n)} = ${plain(g / Math.sqrt(n), 1)}$ µm`] }; } },
    /* Part 5: 19-23 */
    { s: 'Stack or one by one', make: r => { const k = r.int(3, 8), b = r.int(5, 60), t = r.int(1, 4), w = r.pick([0, 1]); return { q: `${k} steps, ${t} minute${t > 1 ? 's' : ''} each, an order of ${b} pieces. How many minutes until the whole order is finished, if ${w ? 'each piece is handed over at once' : 'the pieces move only as a full stack'}?`, num: w ? (k + b - 1) * t : k * b * t, tol: .01, hint: w ? 'The first piece needs all steps. Then one comes after each step time.' : 'Every step works on the whole stack.', steps: [w ? `$(${k} + ${b} - 1) \\cdot ${t} = ${(k + b - 1) * t}$` : `$${k} \\cdot ${b} \\cdot ${t} = ${k * b * t}$`] }; } },
    { s: 'Rolled yield', make: r => { const p = Array.from({ length: 4 }, () => r.int(85, 99)), v = 100 * p.reduce((a, b) => a * b / 100, 1); return { q: `Four steps work without a mistake in ${p.join('%, ')}% of the cases. How many percent of the products go through all of them without a repair? One decimal.`, num: v, tol: .06, hint: 'Multiply.', steps: [`$${p.map(x => plain(x / 100, 2)).join(' \\cdot ')} = ${plain(v, 1)}\\%$`] }; } },
    { s: 'The effect of a setting', make: r => { const y = Array.from({ length: 4 }, () => r.int(20, 80)), w = r.pick([0, 1]), v = w ? (y[2] + y[3] - y[0] - y[1]) / 2 : (y[1] + y[3] - y[0] - y[2]) / 2; return { q: `Four experiments. Cold and slow: ${y[0]}. Warm and slow: ${y[1]}. Cold and fast: ${y[2]}. Warm and fast: ${y[3]}. What is the effect of the ${w ? 'speed (fast minus slow)' : 'temperature (warm minus cold)'}? One decimal.`, num: v, tol: .01, hint: 'Mean of two minus mean of the other two.', steps: [w ? `$(${y[2]} + ${y[3]})/2 - (${y[0]} + ${y[1]})/2 = ${plain(v, 1)}$` : `$(${y[1]} + ${y[3]})/2 - (${y[0]} + ${y[2]})/2 = ${plain(v, 1)}$`] }; } },
    { s: 'The interaction', make: r => { const y = Array.from({ length: 4 }, () => r.int(20, 80)), v = (y[0] + y[3] - y[1] - y[2]) / 2; return { q: `Cold and slow: ${y[0]}. Warm and slow: ${y[1]}. Cold and fast: ${y[2]}. Warm and fast: ${y[3]}. What is the interaction effect? (Mean of the two "equal" cases, low-low and high-high, minus the mean of the two others.) One decimal.`, num: v, tol: .01, hint: 'The column is the product of the two columns with −1 and +1.', steps: [`$(${y[0]} + ${y[3]})/2 - (${y[1]} + ${y[2]})/2 = ${plain(v, 1)}$`] }; } },
    { s: 'Where does it cost most?', make: r => { const n = Array.from({ length: 4 }, () => r.int(3, 90)), c = Array.from({ length: 4 }, () => r.int(2, 60)), v = n.map((x, i) => x * c[i]), T = sum(v), m = Math.max(...v); return { q: `Mistakes last month (number, cost of each): scratch ${n[0]}, ${c[0]}; wrong hole ${n[1]}, ${c[1]}; missing screw ${n[2]}, ${c[2]}; broken edge ${n[3]}, ${c[3]}. How many percent of the whole cost does the <b>most expensive kind</b> make? One decimal.`, num: 100 * m / T, tol: .06, hint: 'Number times cost for each kind.', steps: [`Costs: ${v.join(', ')}, together ${T}`, `$${m}/${T} = ${plain(100 * m / T, 1)}\\%$`] }; } },
    /* Part 6: 24-27 */
    { s: 'OEE, the short way', make: r => { const t = r.pick([.2, .4, .5, .8, 1, 1.5]), P = r.int(40, 47) * 10, g = Math.floor(P / t * r.int(45, 90) / 100); return { q: `Planned time: ${P} minutes. A part needs ${t} minutes at full speed. At the end there are ${g} good parts. What is the OEE? In percent, one decimal.`, num: 100 * g * t / P, tol: .06, hint: 'Time that the good parts needed, divided by the planned time.', steps: [`$${g} \\cdot ${t} = ${plain(g * t, 1)}$ minutes`, `$${plain(g * t, 1)}/${P} = ${plain(100 * g * t / P, 1)}\\%$`] }; } },
    { s: 'One factor of three', make: r => { const P = r.int(40, 47) * 10, s = r.int(20, 110), t = r.pick([.5, 1]), n = Math.floor((P - s) / t * r.int(70, 95) / 100), b = r.int(5, 40), w = r.int(0, 2), v = [100 * (P - s) / P, 100 * n * t / (P - s), 100 * (n - b) / n][w]; return { q: `Planned: ${P} minutes. The machine stood still for ${s} minutes. It made ${n} parts, ${b} of them bad. A part needs ${t} minute${t === 1 ? '' : 's'} at full speed. What is the <b>${['availability', 'performance', 'quality'][w]}</b>? In percent, one decimal.`, num: v, tol: .06, hint: ['Running time / planned time.', 'Parts · time per part / running time.', 'Good parts / all parts.'][w], steps: [[`$${P - s}/${P}$`, `$${n} \\cdot ${t}/${P - s}$`, `$${n - b}/${n}$`][w] + ` $= ${plain(v, 1)}\\%$`] }; } },
    { s: 'Ready to work', make: r => { const f = r.int(20, 300), m = r.int(1, 12); return { q: `A machine runs ${f} hours on average until it breaks, and a repair takes ${m} hour${m > 1 ? 's' : ''} on average. How many percent of the time is it ready? One decimal.`, num: 100 * f / (f + m), tol: .06, hint: 'MTBF / (MTBF + MTTR)', steps: [`$${f}/${f + m} = ${plain(100 * f / (f + m), 1)}\\%$`] }; } },
    { s: 'Change early or wait?', make: r => { const a = r.int(5, 30) * 10, b = a * r.int(4, 12), F = r.int(5, 50), L = r.int(12, 40); return { q: `You change a tool after a fixed time. In ${F}% of the cases it breaks before that. A planned change costs ${a}, a failure ${b}. On average, a tool is in use for ${L} days. What does the tool cost per day? One decimal.`, num: (a * (100 - F) + b * F) / 100 / L, tol: .06, hint: 'Mean cost of one tool, divided by its mean life.', steps: [`$${plain(1 - F / 100, 2)} \\cdot ${a} + ${plain(F / 100, 2)} \\cdot ${b} = ${plain((a * (100 - F) + b * F) / 100, 1)}$`, `Divided by ${L}: ${plain((a * (100 - F) + b * F) / 100 / L, 1)}`] }; } },
    /* Part 7: 28-31 */
    { s: 'A completely right list', make: r => { const p = r.pick([95, 97, 98, 99, 99.5]), n = r.int(5, 60); return { q: `Each line of a bill of materials is right with ${p}%. A product has ${n} lines. How likely is the whole list right? In percent, one decimal.`, num: 100 * (p / 100) ** n, tol: .06, hint: 'All lines must be right.', steps: [`$${plain(p / 100, 3)}^{${n}} = ${plain(100 * (p / 100) ** n, 1)}\\%$`] }; } },
    { s: 'How right must a line be?', make: r => { const n = r.int(10, 80), g = r.pick([80, 90, 95]), v = 100 * (g / 100) ** (1 / n); return { q: `A product has ${n} lines. The whole list shall be right with ${g}%. How right must each line be? In percent, two decimals.`, num: v, tol: .006, hint: `The ${n}th root.`, steps: [`$${plain(g / 100, 2)}^{1/${n}} = ${plain(v, 2)}\\%$`] }; } },
    { s: 'Pay back', make: r => { const c = r.int(8, 60) * 10, y = r.int(5, 20), s = r.int(6, 40) * 10 + y; return { q: `A planning system costs ${c},000 dollars at the start and ${y},000 a year. It saves ${s},000 dollars a year. After how many years is it paid back? Two decimals.`, num: c / (s - y), tol: .006, hint: 'First the net saving of a year.', steps: [`$${s} - ${y} = ${s - y}$ thousand a year`, `$${c}/${s - y} = ${plain(c / (s - y), 2)}$ years`] }; } },
    { s: 'Call back', make: r => { const d = r.int(20, 120), h = r.int(6, 16), b = r.int(2, 5), t = r.int(20, 90); return { q: `The factory makes ${d} desks an hour, ${h} hours a day. One batch of glue lasts ${b} hours. A bad batch is found after ${t} days. With a system that knows the batch of each desk, you call back only these desks. Without it, all desks since then. How many <b>fewer</b> desks must you call back with the system?`, num: d * h * t - d * b, tol: .01, hint: 'All desks of the time, minus those of one batch.', steps: [`All: $${d} \\cdot ${h} \\cdot ${t} = ${d * h * t}$`, `One batch: $${d} \\cdot ${b} = ${d * b}$`, `Fewer: ${d * h * t - d * b}`] }; } }],
  quiz: [
    { q: 'A point is inside the control limits, but some parts of the sample are outside the tolerance. What does this mean?', opts: [['The process is stable, but not good enough', 'Nothing has changed. The machine is always like this.'], ['The chart is wrong', 'The chart answers another question.'], ['The tolerance is wrong', 'Perhaps, but ask the customer first.']] },
    { q: 'Samples of 5 parts have a mean range of 4.652 mm. What is σ in mm?', num: 2, tol: .005, hint: '$d_2 = 2.326$', why: '4.652/2.326 = 2' },
    { q: 'Why do you take several parts at the same moment?', opts: [['Their differences show only the noise that is always there', 'So the inside of the sample tells how far the means may move.'], ['To save time', 'It needs more time than one part.'], ['Because the law asks for it', 'No, statistics does.']] },
    { q: 'After a shift, a sample is outside with 25%. A sample is taken every 30 minutes. How many minutes until the alarm, on average?', num: 120, tol: .1, hint: '4 samples', why: '$1/0.25 = 4$, times 30.' },
    { q: 'Which chart finds a small, lasting shift faster?', opts: [['CUSUM', 'It adds up small differences and does not forget them.'], ['The usual chart with 3σ', 'It looks only at the newest point.'], ['Both are equal', 'For a shift of one σ of the mean, it is 10 samples against 44.']] },
    { q: 'A worker corrects the stable machine after each part. What happens to the variance?', opts: [['It doubles', 'The noise of the last part comes into the next one.'], ['It becomes smaller', 'This is what he hopes.'], ['It stays the same', 'Only if he does nothing.']] },
    { q: 'Tolerance 40 to 52, centre 48, σ = 1. What is $C_{pk}$? Two decimals.', num: 1.33, tol: .006, hint: 'The nearer wall is 4 away.', why: '$4/3 = 1.33$, while $C_p = 2$.' },
    { q: '1% of the parts are bad. A camera finds all of them, and calls 4% of the good ones bad. How likely is a part bad if it rings? In percent, whole number.', num: 20, tol: .6, hint: '100 of 10,000, and 396 false alarms.', why: '$100/496 = 20\\%$' },
    { q: 'Three steps of 1 minute, 100 pieces. How many minutes do you save if the pieces go one by one and not as a stack?', num: 198, tol: .1, hint: '300 against 102', why: '$3 \\cdot 100 - (3 + 99)$' },
    { q: 'You changed one setting at a time, and nothing helped. What can you have missed?', opts: [['An interaction', 'Two settings may help only together. Try the combinations.'], ['Nothing, all was tested', 'Only the corners next to today\'s point were tested.'], ['The noise', 'It is there, but it is not the main problem of this method.']] },
    { q: 'A machine has an OEE of 90%, but it is not the bottleneck, and the stock behind it grows. What is right?', opts: [['It makes too much', 'A good number for the machine, a bad one for the factory.'], ['It is the best machine of the factory', 'For whom does it work so hard?'], ['The OEE is calculated wrongly', 'It can be right and still not useful.']] },
    { q: 'What does an APS do that a normal MRP does not?', opts: [['It looks at material and capacity at the same time', 'And often with an optimization model inside.'], ['It stores the orders', 'The ERP does this.'], ['It controls the machines', 'This is done far below, in milliseconds.']] },
    { q: 'What did Hendricks, Singhal and Stratman find for ERP systems?', opts: [['Some gain in profitability, none in the share price', 'A common memory is needed, but it does not make you better than the others.'], ['Large gains everywhere', 'This stands in the brochures.'], ['Losses for almost all companies', 'No, the profitability became a little better.']] }],
  handoff: ['p3', 'You have all pieces now: forecasts, stock, plans, capacity, models, and data that you can trust. Project 3 puts them together. A factory needs a plan for the next twelve weeks. First you make it by hand, as a planner does. Then you let an optimization model do it. And then comes the most important part: you explain the difference to a manager who does not believe in computers.'],
  figs: {
    rings(b) { figure(b, '40 samples of piston rings', 'Means of five rings. The limits come from samples 1 to 25.'); let k = 'm'; const say = el('<p class="say" role="status"></p>'), T = { m: ['Means', 'Samples 37, 38 and 39 are above the upper limit. The way up began before: look at 34 to 40.'], r: ['Ranges', 'All ranges are below their upper limit. The machine does not shake more than before.'], c: ['CUSUM', 'The sum was quiet for 34 samples. At sample 35 it crosses 4, two samples before the chart of the means.'] }, d = plot(b, 320, w => { const V = k === 'm' ? MEANS.map(v => (v - 74) * 1000) : k === 'r' ? SPAN.map(v => v * 1000) : CUS, [lo, hi, tk, u] = k === 'm' ? [-22, 32, [-20, -10, 0, 10, 20, 30], 'µm above 74 mm'] : k === 'r' ? [0, 55, [0, 10, 20, 30, 40, 50], 'µm'] : [0, 18, [0, 4, 8, 12, 16], 'C'], f = frame(w, 320, [0, 41, [1, 5, 10, 15, 20, 25, 30, 35, 40], 'sample'], [lo, hi, tk, u], 36), L = k === 'm' ? [(CL - 3 * SE - 74) * 1000, (CL + 3 * SE - 74) * 1000] : k === 'r' ? [2.114 * RB * 1000] : [4], c0 = k === 'm' ? (CL - 74) * 1000 : k === 'r' ? RB * 1000 : null, bad = v => k === 'm' ? v < L[0] || v > L[1] : v > L[0]; return f.grid + `<rect x="${f.X(0)}" width="${f.X(25.5) - f.X(0)}" y="${f.Y(hi)}" height="${f.Y(lo) - f.Y(hi)}" fill="var(--sky)" opacity=".26"/>` + (c0 !== null ? `<line x1="${f.X(0)}" x2="${f.X(41)}" y1="${f.Y(c0)}" y2="${f.Y(c0)}" stroke="var(--teal)" stroke-width="1.5"/>` : '') + L.map(v => `<line x1="${f.X(0)}" x2="${f.X(41)}" y1="${f.Y(v)}" y2="${f.Y(v)}" stroke="var(--hot)" stroke-width="2" stroke-dasharray="6 5"/>`).join('') + `<path d="${line(V.map((v, i) => [f.X(i + 1), f.Y(v)]))}" fill="none" stroke="var(--navy)" stroke-width="1.6" opacity=".6"/>` + V.map((v, i) => `<circle cx="${f.X(i + 1)}" cy="${f.Y(v)}" r="${bad(v) ? 6 : 4}" fill="var(--${bad(v) ? 'hot' : 'navy'})"/>`).join(''); }, 'Control chart of piston rings', true), go = () => { d(); say.textContent = T[k][1]; }; b.append(legend([['One sample', 'var(--navy)'], ['Limit', 'var(--hot)'], ['Quiet time (blue area)', 'var(--sky)']]), say); controls(b, seg('Chart', [['m', 'Means'], ['r', 'Ranges'], ['c', 'CUSUM (part 2)']], k, v => { k = v; go(); })); go(); },
    run(b) { figure(b, 'Three limits, one shift', 'The curve is the mean of n parts after the shift. Red: the part of the samples that rings the bell.'); let s = 1, n = 5; const say = el('<p class="say" role="status"></p>'), d = plot(b, 250, w => { const f = frame(w, 250, [-5, 10, [-3, 0, 3, 6, 9], 'standard deviations of the mean'], [0, .42, [], ''], 14), m = s * Math.sqrt(n), pts = Array.from({ length: 301 }, (_, i) => -5 + i * .05), g = x => Math.exp(-((x - m) ** 2) / 2) / 2.5066, area = P => P.length ? `<path d="${line(P.map(x => [f.X(x), f.Y(g(x))]))}L${f.X(P.at(-1))} ${f.Y(0)}L${f.X(P[0])} ${f.Y(0)}Z" fill="var(--hot)" opacity=".55"/>` : ''; return f.grid + area(pts.filter(x => x >= 3)) + area(pts.filter(x => x <= -3)) + `<path d="${line(pts.map(x => [f.X(x), f.Y(Math.exp(-x * x / 2) / 2.5066)]))}" fill="none" stroke="var(--soft)" stroke-dasharray="4 4"/><path d="${line(pts.map(x => [f.X(x), f.Y(g(x))]))}" fill="none" stroke="var(--navy)" stroke-width="2.5"/>` + [-3, 3].map(v => `<line x1="${f.X(v)}" x2="${f.X(v)}" y1="${f.Y(0)}" y2="${f.Y(.42)}" stroke="var(--hot)" stroke-width="2" stroke-dasharray="6 5"/>`).join(''); }, 'Distribution of the sample mean after a shift', true), go = () => { d(); const p = out(s, n); say.innerHTML = `Shift ${fmt(s, 1)}σ, samples of ${n}: each sample rings with <b>${fmt(p * 100, p < .01 ? 2 : 1)}%</b>. On average the alarm comes after <b>${fmt(1 / p, 1 / p < 10 ? 1 : 0)}</b> sample${1 / p < 1.05 ? '' : 's'}${s ? '' : '. Nothing has changed, so this is a false alarm'}.`; }; b.append(say); controls(b, range('Shift in σ of one part', { min: 0, max: 3, step: .1, value: s, show: v => fmt(v, 1) }, v => { s = v; go(); }), range('Parts in a sample', { min: 1, max: 12, step: 1, value: n }, v => { n = v; go(); })); go(); },
    fit(b) { figure(b, 'Does it fit?', 'Single rings and the tolerance. Move the centre and the noise.'); let m = 1.2, s = 9.8; const say = el('<p class="say" role="status"></p>'), d = plot(b, 270, w => { const f = frame(w, 270, [-85, 85, [-50, -25, 0, 25, 50], 'µm from 74 mm'], [0, 1.08, [], ''], 14), g = x => Math.exp(-(((x - m) / s) ** 2) / 2), P = Array.from({ length: 341 }, (_, i) => -85 + i * .5), A = (Q, c, o) => Q.length ? `<path d="${line(Q.map(x => [f.X(x), f.Y(g(x))]))}L${f.X(Q.at(-1))} ${f.Y(0)}L${f.X(Q[0])} ${f.Y(0)}Z" fill="var(--${c})" opacity="${o}"/>` : ''; return f.grid + A(P.filter(x => Math.abs(x) <= 50), 'teal', .3) + A(P.filter(x => x >= 50), 'hot', .8) + A(P.filter(x => x <= -50), 'hot', .8) + `<path d="${line(P.map(x => [f.X(x), f.Y(g(x))]))}" fill="none" stroke="var(--teal)" stroke-width="2.5"/>` + [-50, 50].map(v => `<line x1="${f.X(v)}" x2="${f.X(v)}" y1="${f.Y(0)}" y2="${f.Y(1.08)}" stroke="var(--hot)" stroke-width="3"/>`).join('') + `<line x1="${f.X(m)}" x2="${f.X(m)}" y1="${f.Y(0)}" y2="${f.Y(1)}" stroke="var(--navy)" stroke-dasharray="4 4"/><path d="M${f.X(m - 3 * s)} ${f.Y(1.04)}H${f.X(m + 3 * s)}" stroke="var(--navy)" stroke-width="2.5"/><text x="${f.X(m) + 6}" y="${f.Y(1.04) - 7}" font-size="13">6σ</text>`; }, 'Distribution of the rings between the walls of the tolerance', true), go = () => { d(); const a = 100 / 6 / s, k = Math.min(50 - m, m + 50) / 3 / s, p = ppm(m, s, -50, 50); say.innerHTML = `C<sub>p</sub> = <b>${fmt(a, 2)}</b>, C<sub>pk</sub> = <b>${fmt(k, 2)}</b>. Bad rings per million: <b>${fmt(p, p < 10 ? 1 : 0)}</b>. ${a - k > .25 && k < 1.33 ? 'The machine could do better. Move the centre.' : a < 1.33 ? 'The noise is too large.' : 'It fits, with some space on both sides.'}`; }; b.append(say); controls(b, range('Centre, µm from the target', { min: -45, max: 45, step: .2, value: m, show: v => fmt(v, 1) }, v => { m = v; go(); }), range('Noise σ, µm', { min: 5, max: 25, step: .2, value: s, show: v => fmt(v, 1) }, v => { s = v; go(); })); const row = el('<div class="row"></div>'), x = el('<button type="button">Samples 35 to 40</button>'); x.onclick = () => { m = Math.round((LATEM - 74) * 5000) / 5; s = 9.8; const R = $$('input[type=range]', b); [m, s].forEach((v, i) => { R[i].value = v; R[i].dispatchEvent(new Event('input')); }); }; row.append(x); b.append(row); go(); },
    flow(b) { figure(b, 'Fifty desk tops, five machines', 'Each line is one desk top. Coloured: a machine works on it. Grey: it waits.'); let q = 50; const n = 50, k = 5, say = el('<p class="say" role="status"></p>'), sched = () => { const S = Array.from({ length: n }, () => []), free = Array(k).fill(0), ready = Array(n).fill(0); for (let m = 0; m < k; m++) for (let a = 0; a < n; a += q) { const e = Math.min(n, a + q), s0 = Math.max(free[m], ready[a]); let t = s0; for (let i = a; i < e; i++) { S[i][m] = t; t += 1; } free[m] = t; for (let i = a; i < e; i++) ready[i] = t; } return [S, free[k - 1]]; }, d = plot(b, 300, w => { const [S] = sched(), f = frame(w, 300, [0, 255, [0, 50, 100, 150, 200, 250], 'minutes'], [0, 50, [], ''], 12), h = (f.Y(0) - f.Y(50)) / n; return f.grid + S.map((r, i) => { const y = f.Y(50) + i * h, x1 = Math.max(...r) + 1; return `<rect x="${f.X(0)}" width="${f.X(x1) - f.X(0)}" y="${y}" height="${h * .8}" fill="var(--line)"/>` + r.map((t, m) => `<rect x="${f.X(t)}" width="${Math.max(1.4, f.X(1) - f.X(0))}" y="${y}" height="${h * .8}" fill="var(--${['navy', 'teal', 'sky', 'hot', 'ink'][m]})"/>`).join(''); }).join(''); }, 'Time line of 50 desk tops', true), go = () => { d(); const [S, e] = sched(), first = Math.max(...S[q - 1 < n ? 0 : 0]) + 1, w1 = q === 1 ? first : S[0][4] + q; say.innerHTML = `${q === 1 ? 'One by one' : `Stacks of ${q}`}: all 50 are finished after <b>${e} minutes</b>. The first ${q === 1 ? 'one' : 'stack'} leaves after ${Math.min(w1, e)}. Work on each piece: 5 minutes, so ${fmt(500 / (e), 0)}% of the time.`; }; b.append(say); controls(b, seg('Move in stacks of', [['50', '50'], ['25', '25'], ['10', '10'], ['5', '5'], ['1', '1']], '50', v => { q = +v; go(); })); go(); },
    cube(b) { figure(b, 'Three settings, eight corners', 'Strength of the glue in kg. Choose what to compare.'); let k = 'T'; const N = { T: ['temperature', g => g[0]], P: ['pressure', g => g[1]], H: ['time', g => g[2]], TP: ['temperature × pressure', g => g[0] * g[1]] }, say = el('<p class="say" role="status"></p>'), d = plot(b, 320, w => { const u = Math.min(190, w * .42), x0 = (w - u * 1.45) / 2, X = g => x0 + (g[0] + 1) / 2 * u + (g[2] + 1) / 2 * u * .45, Y = g => 268 - (g[1] + 1) / 2 * u * .88 - (g[2] + 1) / 2 * u * .32, E = []; GLUE.forEach((g, i) => GLUE.forEach((h, j) => { if (j > i && Math.abs(g[0] - h[0]) + Math.abs(g[1] - h[1]) + Math.abs(g[2] - h[2]) === 2) E.push([g, h]); })); return E.map(([g, h]) => `<line x1="${X(g)}" y1="${Y(g)}" x2="${X(h)}" y2="${Y(h)}" stroke="var(--line)" stroke-width="2"/>`).join('') + GLUE.map(g => { const on = N[k][1](g) > 0; return `<circle cx="${X(g)}" cy="${Y(g)}" r="21" fill="var(--${on ? 'hot' : 'navy'})"/><text x="${X(g)}" y="${Y(g) + 5}" text-anchor="middle" font-size="15" font-weight="700" style="fill:var(--bg)">${g[3]}</text>`; }).join('') + `<text x="${x0 + u / 2}" y="312" text-anchor="middle" font-size="13">warmer →</text><text x="${x0 - 30}" y="${268 - u * .44}" text-anchor="middle" font-size="13" transform="rotate(-90 ${x0 - 30} ${268 - u * .44})">more pressure →</text><text x="${x0 + u * 1.28 + 22}" y="${268 - u * .08 + 12}" text-anchor="start" font-size="13">longer ↗</text>`; }, 'Cube with the results of eight experiments', true), go = () => { d(); const [n, f] = N[k], hi = mean(GLUE.filter(g => f(g) > 0).map(g => g[3])), lo = mean(GLUE.filter(g => f(g) < 0).map(g => g[3])); say.innerHTML = `${n[0].toUpperCase() + n.slice(1)}: mean of red ${fmt(hi, 2)}, mean of violet ${fmt(lo, 2)}. Effect <b>${fmt(hi - lo, 2)} kg</b>.${k === 'TP' ? ' Red: both low or both high.' : ''}`; }; b.append(say); controls(b, seg('Compare', [['T', 'Temperature'], ['P', 'Pressure'], ['H', 'Time'], ['TP', 'Interaction']], k, v => { k = v; go(); })); go(); },
    shift(b) { figure(b, 'A shift of the saw', '450 planned minutes. What was lost on the way?'); let st = 60, sp = 1.6, sc = 30; const say = el('<p class="say" role="status"></p>'), P = 450, t = .5, calc = () => { const run = P - st, n = Math.floor(run / (t * sp)), g = Math.max(0, n - sc); return { run, n, g, A: run / P, B: n * t / run, Q: n ? g / n : 0 }; }, host = el('<div></div>'), go = () => { const c = calc(), rows = [['Planned', P], ['Running', c.run], ['At full speed it would need', c.n * t], ['Good parts at full speed', c.g * t]]; host.innerHTML = rows.map(([n, v], i) => `<div class="hbar"><span>${n}</span><i style="width:${v / P * 100}%;${i === 3 ? 'background:var(--teal)' : ''}"></i><b>${fmt(v, 0)} min</b></div>`).join(''); say.innerHTML = `${fmt(c.n)} parts, ${fmt(c.g)} good. ${pc(c.A, 1)} · ${pc(c.B, 1)} · ${pc(c.Q, 1)} = <b>OEE ${pc(c.A * c.B * c.Q, 1)}</b>. The largest loss: <b>${[['standing still', st], ['slow running', c.run - c.n * t], ['bad parts', (c.n - c.g) * t]].sort((x, y) => y[1] - x[1])[0][0]}</b>.`; }; b.append(host, say); controls(b, range('Standing still, minutes', { min: 0, max: 200, step: 5, value: st }, v => { st = v; go(); }), range('Minutes for a cut (0.5 is possible)', { min: .5, max: 1, step: .001, value: .629, show: v => fmt(v, 2) }, v => { sp = v / t; go(); }), range('Bad parts', { min: 0, max: 150, step: 5, value: sc }, v => { sc = v; go(); })); sp = .629 / t; go(); },
    change(b) { figure(b, 'When do you change the tool?', 'Cost per day if you change after T days. Mean life 30 days, planned change 100, failure 1,000.'); let k = 3; const say = el('<p class="say" role="status"></p>'), G = { 1: 1, 2: .886227, 3: .892980, 5: .918169 }, rate = (T, k) => { const L = 30 / G[k], S = x => Math.exp(-((x / L) ** k)), h = T / 200; let a = 0; for (let i = 0; i < 200; i++) a += (S(i * h) + S((i + 1) * h)) / 2 * h; return (100 * S(T) + 1000 * (1 - S(T))) / a; }, d = plot(b, 290, w => { const f = frame(w, 290, [0, 62, [0, 10, 20, 30, 40, 50, 60], 'days T'], [0, 60, [0, 20, 40, 60], 'cost per day'], 34), P = Array.from({ length: 119 }, (_, i) => 2 + i * .5).map(T => [T, rate(T, k)]), m = P.reduce((a, p) => p[1] < a[1] ? p : a); return f.grid + `<line x1="${f.X(0)}" x2="${f.X(62)}" y1="${f.Y(1000 / 30)}" y2="${f.Y(1000 / 30)}" stroke="var(--soft)" stroke-dasharray="5 5"/><path d="${line(P.filter(p => p[1] <= 60).map(p => [f.X(p[0]), f.Y(p[1])]))}" fill="none" stroke="var(--teal)" stroke-width="3"/>` + (k > 1 ? `<circle cx="${f.X(m[0])}" cy="${f.Y(m[1])}" r="7" fill="var(--hot)"/>` : ''); }, 'Cost per day against the time of the planned change', true), go = () => { d(); const P = Array.from({ length: 117 }, (_, i) => 2 + i * .5).map(T => [T, rate(T, k)]), m = P.reduce((a, p) => p[1] < a[1] ? p : a); say.innerHTML = k > 1 ? `Best: change after <b>${fmt(m[0], 1)} days</b>, ${fmt(m[1], 1)} per day. Waiting for the failure costs ${fmt(1000 / 30, 1)} (dashed).` : 'It breaks by accident: every planned change makes it more expensive. <b>Wait for the failure</b>, and be ready to repair fast.'; }; b.append(say); controls(b, seg('How does it die?', [['1', 'By accident'], ['2', 'Wears a little'], ['3', 'Wears out'], ['5', 'Like a clock']], '3', v => { k = +v; go(); })); go(); }
  } };
}
