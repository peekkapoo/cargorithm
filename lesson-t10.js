/* T10: from a sample to a conclusion. The truth is known here: 740 real flights from New York to Chicago in June 2013 (source `nyc`, store-t3.js). The shares in the table "how often is the interval right" come from 40,000 random samples of each size, drawn from these flights. */
{ const R = String.raw,
  plain = (x, d = 0) => fmt(x, d).replace(/,/g, '').replace('−', '-'), pc = (x, d = 0) => fmt(x * 100, d) + '%', root = Math.sqrt,
  { mean, sd, q: quant, sum } = Stat, L = Chicago.late, N = L.length, MU = mean(L), SG = root(mean(L.map(x => (x - MU) ** 2))), SKEW = mean(L.map(x => ((x - MU) / SG) ** 3)), LATE = L.filter(x => x > 15).length / N,
  pick = (n, seed) => { const r = Model.rng(seed); return L.map(x => [r(), x]).sort((a, b) => a[0] - b[0]).slice(0, n).map(x => x[1]); },
  A = pick(50, 6), AM = mean(A), AS = sd(A), SE = AS / root(50), T50 = 2.01, LO = AM - T50 * SE, HI = AM + T50 * SE, AL = A.filter(x => x > 15).length,
  boot = (a, f, B = 3000, seed = 99) => { const r = Model.rng(seed), n = a.length; return Array.from({ length: B }, () => f(a.map(() => a[Math.floor(r() * n)]))); }, BM = boot(A, mean), BD = boot(A, a => quant(a, .5)), ci = b => [quant(b, .025), quant(b, .975)],
  airline = k => Chicago.rows.filter(r => r.airline === k && r.delay !== null).map(r => r.delay), UA = airline('United'), AA = airline('American'),
  hist = (v, a, z, k) => { const c = Array(k).fill(0), w = (z - a) / k; v.forEach(x => { const i = Math.floor((x - a) / w); if (i >= 0 && i < k) c[i]++; }); return c.map(x => x / v.length); },
  bars = (F, c, a, w, col, o = .55) => c.map((h, i) => `<rect data-k="b${i}" x="${(F.X(a + i * w) + .5).toFixed(1)}" y="${F.Y(h).toFixed(1)}" width="${Math.max(.5, F.X(a + w) - F.X(a) - 1).toFixed(1)}" height="${(F.Y(0) - F.Y(h)).toFixed(1)}" fill="var(--${col})" opacity="${o}"/>`).join(''),
  tab = (h, rows) => `<div class="scroll"><table><thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
Lessons.t10 = { code: 'T10', title: 'From a sample to a conclusion', cpim: null, lead: 'You measured 50 deliveries. What do you know about all the others? This lesson puts an honest range around every number that comes from a sample, shows where the famous formulas fail, and answers the most practical question of all: how much must I measure?', strands: [],
  days: [['Fifty of 740', ['fifty', 'luck', 'right', 'drill1'], 60, 'You will draw samples from real flights, and see how far a result can be from the truth by luck alone.'],
    ['How large is the luck?', ['error', 'estimate', 'finite', 'drill2'], 60, 'You will derive the standard error, and learn why twice the accuracy costs four times the work.'],
    ['Why a bell, again?', ['shape', 'skew', 'enough', 'drill3'], 60, 'You will prove how fast the crooked shape of single values disappears in an average.'],
    ['A range with a promise', ['range', 'often', 'means', 'drill4'], 65, 'You will build a confidence interval, test its promise on real data, and avoid the mistake that most readers make.'],
    ['Shares and differences', ['share', 'compare', 'overlap', 'drill5'], 60, 'You will put ranges around a percentage and around the difference of two groups.'],
    ['Pull yourself up', ['boot', 'median', 'fails', 'drill6'], 60, 'You will let the computer replace the formula, for any number that you can calculate.'],
    ['How much must I measure?', ['plan', 'days', 'big', 'say', 'drill7'], 65, 'You will plan a measurement, and meet two traps that make 740 values worth only 104.']],
  sections: [
  /* ================= Part 1 ================= */
  { id: 'fifty', lens: 'sc', title: 'The boss wants a number until Friday', html: R`
<p>Your company sends parcels by plane from New York to Chicago. "How late are these flights on average?" asks the boss. You have no access to the data of the airlines. You can look at old flights by hand, one after the other. After 50 flights your eyes hurt, and you stop.</p>
<p>The average of your 50 flights is <b>+${fmt(AM, 1)} minutes</b>. You write "${fmt(AM, 1)}" into the report. The boss asks: "Is this sure?"</p>
<p>In this lesson we are in a lucky position. We know the truth. In June 2013, ${N} of these flights arrived, and we have all of them. {{nyc}} Their average is <b>+${fmt(MU, 1)}</b>. All ${N} together are the [[population::All cases that you want to know something about]]. Your 50 are the [[sample::The cases that you have really measured]].</p>
<p>So you were wrong by ${fmt(AM - MU, 1)} minutes, although you made no mistake at all. You did not calculate wrongly. You just had this sample and not another one. In real life, you never see the ${fmt(MU, 1)}. You see only your 50 flights, and you must judge from them alone how far you may be off. This sounds impossible. It is possible, and that is one of the great ideas of statistics.</p>
<div data-ask="0"></div>` },
  { id: 'luck', lens: 'data', title: 'A thousand Fridays', html: R`
<p>Let us repeat the week a thousand times. Each time, other 50 flights by lot, and their average.</p>
<div data-fig="many"></div>
<p>Two pictures lie on top of each other. The wide one shows single flights: from 50 minutes too early to several hours too late. The narrow one shows <b>averages</b> of samples. They are much closer together, and they lie around the truth.</p>
<p>Change the number of flights. With 10 flights, the averages are all over the place. With 200, almost all of them are close to ${fmt(MU, 0)}. This narrow picture is called the [[sampling distribution::How a result, such as an average, would vary if you repeated the whole measurement many times]]. It is the key to everything that follows. It shows not how flights vary, but how <b>your result</b> varies.</p>
<p>You will never draw it in practice, because you have only one sample. But you can calculate it.</p>
<div data-ask="1"></div>` },
  { id: 'right', lens: 'math', title: 'Wrong each time, right on average', html: R`
<p>Where is the middle of the narrow picture? Exactly at the truth. Here is the proof. Let $X_1, \dots, X_n$ be the values of your sample. Each one is drawn by lot, so each one has the average $\mu$. By T5, averages add up, always:</p>
$$E(\bar{X}) = E\Big(\frac{X_1 + \dots + X_n}{n}\Big) = \frac{\mu + \dots + \mu}{n} = \mu$$
<p>Such a method is called [[unbiased::Right on average over many repetitions. A single result can still be far off]]. It does not say that your ${fmt(AM, 1)} is right. It says that the method has no tendency to be too high or too low.</p>
<p>The proof used one small word: <b>by lot</b>. Every flight had the same chance to be chosen. What if you simply take the first 50 flights of the list? Then you have only the first two days of June. Or 50 flights of your favorite airline. Or the 50 parcels about which customers complained. Then $E(X_i)$ is not $\mu$, and no formula in this lesson can help you.</p>
<p>In companies, samples are hardly ever drawn by lot. People take what is easy to reach: the top layer of the pallet, the morning, the friendly customer. In D4 you met the same problem with missing values. Before you calculate anything, ask: "Could every case have been in this sample?"</p>
<div data-ask="2"></div>` },
  { id: 'drill1', lens: 'math', title: 'Practice: samples', html: R`<div data-drills="0-3"></div>` },
  /* ================= Part 2 ================= */
  { id: 'error', lens: 'math', title: 'The root in the denominator', html: R`
<p>How wide is the narrow picture? You need two rules of T5: for independent numbers, variances add up. And a factor leaves the variance with its square.</p>
$$\text{Var}(\bar{X}) = \text{Var}\Big(\frac{1}{n}\sum X_i\Big) = \frac{1}{n^2} \cdot n\sigma^2 = \frac{\sigma^2}{n} \qquad\Rightarrow\qquad \boxed{\;\sigma_{\bar{X}} = \frac{\sigma}{\sqrt{n}}\;}$$
<p>This number has a name of its own, the [[standard error::The standard deviation of a result. For an average: the spread of the single values, divided by the root of their number]]. The word "error" does not mean a mistake. It means: this is how far a result usually lies from the truth, by luck.</p>
<p>For the flights, $\sigma = ${fmt(SG, 1)}$ minutes:</p>
${tab(['Flights in the sample', 'Standard error', 'Measured in 40,000 samples'], [[10, 17.7], [25, 11.1], [50, 8.0], [100, 5.6], [200, 3.9], [400, 2.8]].map(([n, m]) => [n, `$${fmt(SG, 1)} / \\sqrt{${n}} = ${fmt(SG / root(n), 1)}$`, fmt(m, 1)]))}
<p>The formula fits perfectly. Now read the first column again. From 50 to 200 flights, four times the work, the error is only halved. From 100 to 400, again. <b>Twice the accuracy costs four times the effort.</b> This is the most important sentence for everybody who plans measurements.</p>
<p>Do not mix up two numbers. $\sigma = 56$ says how different single flights are. It does not become smaller if you measure more. The standard error says how uncertain your <b>average</b> is. A customer who sends one parcel cares about the 56. The boss who plans the year cares about the 7.9.</p>
<div data-ask="3"></div>` },
  { id: 'estimate', lens: 'math', title: 'Borrow the σ from the sample', html: R`
<p>There is a gap. The formula needs $\sigma$, the spread of all flights. You do not know it. You only have your 50 values. So take their standard deviation $s$ (with $n - 1$, from T3) and hope that it is close:</p>
$$SE = \frac{s}{\sqrt{n}} = \frac{${fmt(AS, 1)}}{\sqrt{50}} = ${fmt(SE, 1)} \text{ minutes}$$
<p>This is the wonderful thing. From one single sample you learn two facts: the average, and <b>how much this average can be trusted</b>. The spread inside your sample tells you how much another sample would differ. You do not have to repeat the week a thousand times.</p>
<p>And in our case? You were wrong by ${fmt(AM - MU, 1)} minutes, and the standard error is ${fmt(SE, 1)}. So your mistake was completely normal luck.</p>
<p>In the report, write both numbers: "${fmt(AM, 0)} minutes, with a standard error of ${fmt(SE, 0)}". A number without its error is like a price without its currency.</p>
<div data-ask="4"></div>
<div data-run="0"></div>` },
  { id: 'finite', lens: 'math', title: 'Does the size of the world matter?', html: R`
<p>You look at 50 of ${N} flights. Your friend looks at 50 of 7 million flights in the whole country. Whose average is less certain, if the spread is the same?</p>
<p>Most people say: the friend's, because he has seen a much smaller share. Look at the formula. There is no population size in it. Only $\sigma$ and $n$. Both are equally uncertain. A cook tastes one spoon of soup, whether the pot has 2 liters or 200. What counts is that he has <b>stirred</b> well.</p>
<p>Only if the sample is a large part of the whole, you know more than the formula says. If you look at all ${N}, the error is 0. The correction is a factor:</p>
$$SE = \frac{s}{\sqrt{n}} \cdot \sqrt{1 - \frac{n}{N}}$$
<p>For 50 of ${N} the factor is $\sqrt{1 - 0.068} = 0.97$. Below 10% you may forget it. For 300 of 500 boxes it is 0.63, and forgetting it means that you measure too much. You need this when you count stock (S4) or check a delivery.</p>
<div data-ask="5"></div>` },
  { id: 'drill2', lens: 'math', title: 'Practice: standard errors', html: R`<div data-drills="3-7"></div>` },
  /* ================= Part 3 ================= */
  { id: 'shape', lens: 'data', title: 'Single flights are crooked, averages are not', html: R`
<p>You know now where the averages lie and how wide they spread. One thing is missing: their shape. You need it, because you want to say things like "in 95% of the cases".</p>
<p>The delays of single flights have a terrible shape: a hill near −15 and a tail that goes to 300 and more. How should you calculate with it? Look again at the averages:</p>
<div data-fig="clt"></div>
<p>With 1 flight you see the real shape. With 5 the hill becomes rounder. With 50 it is almost a bell, and with 200 you cannot see a difference any more. This is the central limit theorem, which you met in T6 for sums. An average is a sum divided by $n$, so the same is true here:</p>
<div class="key"><p>For large $n$, the average of independent values is almost normal, with the average $\mu$ and the standard deviation $\frac{\sigma}{\sqrt{n}}$, whatever the shape of the single values.</p></div>
<p>This is why the normal distribution appears so often in statistics. Not because the world is normal. The world is crooked. But <b>averages</b> of it are nearly normal, and most of our questions are about averages. {{obs}}</p>
<div data-ask="6"></div>` },
  { id: 'skew', lens: 'math', title: 'How fast does the tail disappear?', html: R`
<p>The complete proof is beyond this course. But an important part of it you can do yourself: that the averages become symmetric, and how fast.</p>
<p>Measure how crooked a distribution is with the third power of the distance, in standard units. This is the [[skewness::How crooked a distribution is: the average of the third power of the distance from the mean, in standard deviations. 0 for symmetric shapes]] $\gamma = E\big((X - \mu)^3\big) / \sigma^3$. A tail on the right gives a positive number, because a third power keeps the sign. For our flights, $\gamma = ${fmt(SKEW, 2)}$.</p>
<p>Now take a sum of $n$ independent values, each measured from its mean, so $E(Y_i) = 0$. Open the third power of the sum. There are three kinds of terms:</p>
<ul><li>$Y_i^3$: there are $n$ of them. Each has the average $\gamma\sigma^3$.</li><li>$Y_i^2 Y_j$: independent, so the average is $E(Y_i^2) \cdot E(Y_j) = 0$.</li><li>$Y_i Y_j Y_k$: the average is $0 \cdot 0 \cdot 0 = 0$.</li></ul>
<p>So the third power of the sum has the average $n\gamma\sigma^3$. The standard deviation of the sum is $\sqrt{n}\,\sigma$. Divide:</p>
$$\gamma_{\text{sum}} = \frac{n\,\gamma\,\sigma^3}{(\sqrt{n}\,\sigma)^3} = \boxed{\frac{\gamma}{\sqrt{n}}} \qquad\blacksquare$$
<p>And dividing the sum by $n$ does not change it. So the crookedness falls with the root of $n$, like the error itself. For 50 flights it should be $\frac{${fmt(SKEW, 2)}}{\sqrt{50}} = ${fmt(SKEW / root(50), 2)}$. In 40,000 samples we measured 0.37. The formula is right.</p>
<div data-ask="7"></div>` },
  { id: 'enough', lens: 'sc', title: 'Is 30 enough?', html: R`
<p>In many books you read: "From 30 values on, the average is normal." This sentence is wrong as a general rule, and now you can see why. It depends on $\gamma$.</p>
${tab(['Data', 'Skewness of single values', 'Skewness of the average of 30'], [['Weight of filled bags', 'about 0', '0. Even 5 values are enough'], ['Waiting times, exponential', '2', '0.37'], ['Our flights', fmt(SKEW, 1), fmt(SKEW / root(30), 2)], ['Order values of a wholesaler', 'for example 10', '1.8. Still very crooked']])}
<p>For many purposes 0.4 is fine. But the errors sit in the tails, and there we want to be exact. Hesterberg tested the usual methods with skewed data. His summary: 30 is not enough, for exact results think of 5,000. {{hes}}</p>
<p>You do not need to be so strict for every report. But look at your data first. If one value of the sample is responsible for a large part of the sum, no theorem protects you. Then the next sample may have two such values, or none.</p>
<p>What can you do with very crooked data? Use the median (Part 6), take logarithms (T6), or treat the few large cases separately (D4). And say it in the report.</p>
<div data-ask="8"></div>` },
  { id: 'drill3', lens: 'math', title: 'Practice: shapes of averages', html: R`<div data-drills="7-11"></div>` },
  /* ================= Part 4 ================= */
  { id: 'range', lens: 'math', title: 'Turn the sentence around', html: R`
<p>The average $\bar{X}$ is almost normal, around $\mu$. From T6 you know: in 95% of the cases, it lies within 1.96 standard errors of $\mu$. Now comes a small trick. If I am within 16 meters of you, then you are within 16 meters of me. So in 95% of the cases, <b>$\mu$ lies within 1.96 standard errors of $\bar{X}$</b>:</p>
$$\bar{X} \pm 1.96 \cdot \frac{s}{\sqrt{n}}$$
<p>This is the 95% [[confidence interval::A range around the result of a sample. The method catches the true value in, for example, 95 of 100 repetitions]]. For your sample: $${fmt(AM, 1)} \pm 1.96 \cdot ${fmt(SE, 1)}$, so from ${fmt(AM - 1.96 * SE, 0)} to ${fmt(AM + 1.96 * SE, 0)} minutes.</p>
<p>One repair. The $s$ comes from the sample too, and in a small sample it is uncertain. So the range must be a little wider. Use a number $t$ in place of 1.96, from the t distribution:</p>
${tab(['Size of the sample', '5', '10', '25', '50', '100', 'very large'], [['$t$ for 95%', '2.78', '2.26', '2.06', '2.01', '1.98', '1.96']])}
<p>From 30 values on, simply take 2. That is good enough for a meeting: <b>result plus or minus two standard errors</b>. With 2.01 your range is ${fmt(LO, 0)} to ${fmt(HI, 0)}. The truth, ${fmt(MU, 1)}, lies inside.</p>
<p>Look at the range with the eyes of the boss. It contains 0. So from 50 flights you cannot even say whether the flights are late or early on average! This is not a weakness of the method. It is the honest state of your knowledge.</p>
<div data-ask="9"></div>` },
  { id: 'often', lens: 'data', title: 'Is the promise kept?', html: R`
<p>95% is a promise. We can test it, because we know the truth. Draw samples, build a range for each, and count how many catch ${fmt(MU, 1)}.</p>
<div data-fig="catch"></div>
<p>With 40,000 samples of each size, the result is clear:</p>
${tab(['Size of the sample', 'The 95% range catches the truth in'], [['10', '86%'], ['25', '90%'], ['50', '93%'], ['100', '94%'], ['400', '94.6%']])}
<p>The promise is broken for small samples, and it is broken in one direction: nearly always the range lies too <b>low</b>. Why? The few very late flights carry a large part of the average. A small sample often contains none of them. Then its average is too low, <b>and</b> its $s$ is too small, so the range is too short as well. Two mistakes that help each other.</p>
<p>This is typical for our field. Delays, order sizes, damages: they all have a long tail on the right. For such data, a small sample is not only uncertain. It is too optimistic. Remember it when somebody shows you ten deliveries and says: "No problem at all."</p>
<div data-ask="10"></div>` },
  { id: 'means', lens: 'sc', title: 'What the 95% does not mean', html: R`
<p>Your range is ${fmt(LO, 0)} to ${fmt(HI, 0)}. Which of these sentences is true?</p>
<ol><li>"95% of the flights are between ${fmt(LO, 0)} and ${fmt(HI, 0)} minutes late."</li><li>"The true average lies in this range with 95% probability."</li><li>"If we repeat the measurement, the new average lies in this range with 95%."</li></ol>
<p>None of them. Hoekstra and colleagues gave six such sentences to 120 researchers and 442 students. All six were false. On average, both groups marked more than three as true, and the researchers were hardly better than the students. {{hok}}</p>
<p><b>Number 1</b> mixes up single flights and the average. In truth only ${pc(L.filter(x => x >= LO && x <= HI).length / N)} of the flights are in this range. <b>Number 3</b> forgets that the second sample has its own luck.</p>
<p><b>Number 2</b> is the most tempting one. The true average is a fixed number, ${fmt(MU, 1)}. It is in the range, or it is not. What has the 95% is the <b>method</b>: of 100 ranges that you build in your life, about 95 catch the truth. You just never know which ones. It is like a machine that packs 95 of 100 boxes correctly. The box in your hand is right or wrong. The 95% belongs to the machine.</p>
<p>In a meeting, say it like this: "With this method, the average is most likely between ${fmt(LO, 0)} and ${fmt(HI, 0)} minutes. In about 1 of 20 cases, such a range misses the truth." This is short, honest, and nobody has to study statistics to understand it.</p>
<div data-ask="11"></div>` },
  { id: 'drill4', lens: 'math', title: 'Practice: intervals', html: R`<div data-drills="11-15"></div>` },
  /* ================= Part 5 ================= */
  { id: 'share', lens: 'math', title: 'How many are late?', html: R`
<p>Another question: which <b>share</b> of the flights is more than 15 minutes late? In your sample it is ${AL} of 50, so ${pc(AL / 50)}. The truth is ${pc(LATE)}.</p>
<p>A share is an average too, the average of numbers that are 0 or 1. In D4 you derived the variance of such an indicator: $p(1 - p)$. So nothing new is needed:</p>
$$SE = \sqrt{\frac{\hat{p}\,(1 - \hat{p})}{n}} = \sqrt{\frac{0.32 \cdot 0.68}{50}} = 6.6\%$$
<p>The range is $32\% \pm 13\%$, from 19% to 45%. With 50 cases you do not know much about a share.</p>
<p>How large can the error be in the worst case? $p(1 - p)$ is a hill with its top at $p = \frac{1}{2}$, where it is $\frac{1}{4}$ (T8). So the two standard errors are never more than</p>
$$2 \cdot \sqrt{\frac{1}{4n}} = \boxed{\frac{1}{\sqrt{n}}}$$
<p>This is the best rule of thumb in statistics. 100 cases: plus or minus 10 points. 400 cases: 5 points. 1,000 people in a survey: 3 points. 10,000: 1 point. You can calculate it in your head while somebody else is still speaking.</p>
<p>If the share is close to 0 or 1, be careful. "0 of 50 boxes were damaged" gives $SE = 0$, and this is nonsense. Then use the rule of three from T4: with 0 of $n$ cases, the true share may be as high as $\frac{3}{n}$, here 6%.</p>
<div data-ask="12"></div><div data-ask="13"></div>` },
  { id: 'compare', lens: 'math', title: 'Which airline is better?', html: R`
<p>In our ${N} flights there are two airlines. American: ${AA.length} flights, +${fmt(mean(AA), 1)} minutes on average, $s = ${fmt(sd(AA), 0)}$. United: ${UA.length} flights, +${fmt(mean(UA), 1)} minutes, $s = ${fmt(sd(UA), 0)}$. The difference is ${fmt(mean(UA) - mean(AA), 0)} minutes. Could this be luck?</p>
<p>Suppose that these flights are a sample of many months. What is the standard error of a <b>difference</b>? By T5, the variance of $X - Y$ is the <b>sum</b> of the variances, if both are independent:</p>
$$SE = \sqrt{\frac{s_1^2}{n_1} + \frac{s_2^2}{n_2}} = \sqrt{\frac{${fmt(sd(AA), 0)}^2}{${AA.length}} + \frac{${fmt(sd(UA), 0)}^2}{${UA.length}}} = ${fmt(root(sd(AA) ** 2 / AA.length + sd(UA) ** 2 / UA.length), 1)} \text{ minutes}$$
<p>So the difference is $${fmt(mean(UA) - mean(AA), 0)} \pm ${fmt(2 * root(sd(AA) ** 2 / AA.length + sd(UA) ** 2 / UA.length), 0)}$ minutes. The range is far from 0. By this calculation, it is not luck.</p>
<p>Where does most of the error come from? United gives $\frac{${fmt(sd(UA), 0)}^2}{${UA.length}} = ${fmt(sd(UA) ** 2 / UA.length, 1)}$, American only ${fmt(sd(AA) ** 2 / AA.length, 1)}. So if you can measure more, measure more flights of United. The weaker group decides about the error of the comparison. This is why two groups of the same size are usually the best plan.</p>
<p>Is United worse, then? Careful. Perhaps it flies more often in the evening, when all planes are late. A difference that is not luck can still have another reason. That is a question for K8. And in Part 7 you will find an even larger problem in this calculation.</p>
<div data-ask="14"></div>` },
  { id: 'overlap', lens: 'sc', title: 'The mistake with the two bars', html: R`
<p>In a presentation you see two bars with their ranges. Supplier A: 82% on time, 75% to 89%. Supplier B: 91%, 85% to 97%. The ranges overlap. "So there is no difference," says somebody. Is he right?</p>
<p>No. He has compared the ranges, and not calculated the difference. Do it. The half widths are 7 and 6. The half width of the difference is <b>not</b> $7 + 6 = 13$. The squares add up:</p>
$$\sqrt{7^2 + 6^2} = 9.2 \qquad\Rightarrow\qquad 9 \pm 9.2$$
<p>The range is −0.2 to 18.2. It just touches 0. So the truth is in the middle: there is probably a difference, but we are not quite sure. The overlap looked much worse than it is, because bad luck on both sides at the same time, in opposite directions, is rare.</p>
<p>Two rules for reading such charts:</p>
<ul><li>If the ranges do <b>not</b> overlap, the difference is real (as far as luck is concerned).</li><li>If they overlap, you do not know it yet. Calculate the range of the difference.</li></ul>
<p>And "we are not sure that there is a difference" is not the same as "there is no difference". With 10 deliveries of each supplier, almost every range contains 0. This proves only that 10 is too few.</p>
<div data-ask="15"></div>` },
  { id: 'drill5', lens: 'math', title: 'Practice: shares and differences', html: R`<div data-drills="15-20"></div>` },
  /* ================= Part 6 ================= */
  { id: 'boot', lens: 'tech', title: 'Use the sample as a small world', html: R`
<p>All formulas so far were for averages. What is the standard error of a median? Of a 90% quantile? Of the ratio of two costs? There are formulas for some of them, and they are ugly. There is a way without any formula.</p>
<p>The idea sounds like a trick. You would like to draw many samples from the population, but you have only one. This sample is your best picture of the population. So <b>pretend that the sample is the population</b>, and draw new samples from it: 50 values, <b>with putting back</b>, so that some flights appear twice and others not at all. Calculate your number for each. After some thousand repetitions you see how much it varies.</p>
<p>This is the [[bootstrap::Draw many new samples from your own sample, with putting back. The variation of the result shows how uncertain it is]]. The name comes from the story of a man who pulls himself out of a swamp by his own boots.</p>
<div data-fig="boot"></div>
<p>For a 95% range, sort all results and cut off 2.5% on each side. For the average of your 50 flights this gives ${ci(BM).map(v => fmt(v, 0)).join(' to ')}. The formula gave ${fmt(LO, 0)} to ${fmt(HI, 0)}. Almost the same, and no theorem was needed.</p>
<p>Notice what the bootstrap does <b>not</b> do. It does not create new information. The middle of its results is your sample average, with all its luck. It only shows how large the luck is.</p>
<div data-ask="16"></div>
<div data-run="1"></div>` },
  { id: 'median', lens: 'data', title: 'Now for the median', html: R`
<p>The customer does not care about the average. He asks: "What does a normal flight do?" That is the median. In your sample it is ${fmt(quant(A, .5), 0)}. How sure is this?</p>
<p>Change one word in the program, <code>mean</code> to <code>median</code>, and run it again. The range is ${ci(BD).map(v => fmt(v, 0)).join(' to ')} minutes. The true median is ${fmt(quant(L, .5), 0)}, and it lies inside.</p>
<p>So with the same 50 flights you can ask any question that you can calculate:</p>
<ul><li>the 90% quantile of the delay, for a promise to the customer,</li><li>the difference between two medians,</li><li>the cost per parcel, a ratio of two averages,</li><li>the best order size, calculated from 50 weeks of demand. How much would it change with other 50 weeks?</li></ul>
<p>The last one is the most interesting. A decision that comes from data is also uncertain. If the bootstrap says "the best order lies between 180 and 420", then you know that you should not fight about 250 or 260. And you know from T8 that near the best point, the difference costs little anyway.</p>
<div data-ask="17"></div>` },
  { id: 'fails', lens: 'tech', title: 'When the boots break', html: R`
<p>The bootstrap knows only your sample. What is not in the sample does not exist for it. So it fails in four cases.</p>
<ul><li><b>The largest value.</b> "What is the longest delay that can happen?" No new sample can contain a value above the largest one that you have seen.</li><li><b>Far quantiles.</b> A 99% quantile from 50 values depends on the last one or two values. The range looks exact and means nothing.</li><li><b>Very small samples.</b> With 10 values, its ranges are even a bit too short, shorter than those of the t formula. For small samples the t range is better, for large and crooked samples the bootstrap. {{hes}}</li><li><b>Values that belong together.</b> If ten flights of one day all wait for the same storm, you may not draw them one by one. Draw whole <b>days</b>.</li></ul>
<p>And of course it does not repair a bad sample. If you took only flights before 9 o'clock, the bootstrap will tell you very exactly how uncertain the average of the <b>morning</b> flights is.</p>
<div class="key"><p>A range measures only the luck of the draw. It never measures the mistakes in the plan.</p></div>
<div data-ask="18"></div>` },
  { id: 'drill6', lens: 'math', title: 'Practice: resampling', html: R`<div data-drills="20-23"></div>` },
  /* ================= Part 7 ================= */
  { id: 'plan', lens: 'math', title: 'Before you measure', html: R`
<p>Turn the formula around. How exact must the result be? Call the half width $d$. From $d = 2\frac{\sigma}{\sqrt{n}}$ follows</p>
$$\boxed{\;n = \Big(\frac{2\sigma}{d}\Big)^2\;} \qquad\qquad \text{for a share, at most} \quad n = \frac{1}{d^2}$$
<p>The flights: $\sigma \approx 57$ from your first sample. For $\pm 10$ minutes: $\left(\frac{114}{10}\right)^2 = 130$ flights. For $\pm 5$: 520. For $\pm 1$: 13,000. Now you can talk with the boss about something real. "Plus or minus 10 costs me two days. Plus or minus 5 costs eight days. What do you need it for?"</p>
<p>The last question is the best one. If the average delay decides between a buffer of 1 hour and 3 hours, then $\pm 10$ minutes is more than enough. In T8 you learned: near the best point, small errors cost almost nothing. <b>Measure until the answer cannot change the decision any more.</b> Then stop.</p>
<p>Where does $\sigma$ come from, before you have measured? From old data, from a small test of 20 cases, or from a guess: the range between the usual smallest and largest value, divided by 4.</p>
<div data-ask="19"></div>` },
  { id: 'days', lens: 'data', title: '740 flights that are only 104', html: R`
<p>Now to the problem that I promised. Take all ${N} flights as a sample of the summers of several years. The formula says: $SE = \frac{56}{\sqrt{740}} = 2.1$ minutes. So the average is $8 \pm 4$. That looks very exact.</p>
<p>But the formula needs <b>independent</b> values. In T3 you saw that all flights of a stormy day are late together. On 26 June the average delay was 89 minutes, on 9 June it was −27. Within a day, the flights tell you nearly the same thing again and again.</p>
<p>So do not count flights. Count days. There are 30. Use the bootstrap with whole days: draw 30 days with putting back, and take all their flights. We did it 20,000 times:</p>
${tab(['Way', 'Standard error', '95% range'], [['Flights one by one', '2.1 minutes', '4 to 12'], ['Whole days', '<b>5.5 minutes</b>', '−2 to 19']])}
<p>The honest error is 2.7 times larger. The ${N} flights have only as much information as <b>104 independent ones</b>, because $740 / 2.7^2 \approx 104$. This is the [[effective sample size::How many independent values would give the same accuracy. Smaller than the number of rows if the values belong together in groups]].</p>
<p>You will meet this everywhere: 1,000 boxes from 10 pallets, 5,000 orders of 40 customers, 48 weeks of one product. The computer sees many rows and gives you a tiny error. Ask before each calculation: <b>what was drawn independently?</b> Count that.</p>
<div data-ask="20"></div>` },
  { id: 'big', lens: 'data', title: 'Two million answers, as good as 400', html: R`
<p>"We do not need all this. We have big data." Millions of rows make the standard error almost 0. Then only one thing is left: the mistake in the choice of the cases. And this one does not become smaller with $n$.</p>
<p>Meng calculated an example from large internet surveys. 2.3 million people had answered. But the decision to answer was not made by lot, and it was connected very weakly with the answer itself. The result was as good as that of <b>400</b> people who are chosen by lot. {{men2}} He calls it the big data paradox: the more data, the surer we are, and the surer we miss the truth.</p>
<p>In a supply chain it looks like this:</p>
<ul><li>You have 3 million delivery times. But only deliveries with a scan at the door are in the table, and the driver does not scan when he is late.</li><li>You have all orders of two years. But customers who found an empty shelf did not order.</li><li>You have the ratings of 50,000 customers. The angry ones and the happy ones wrote. The others did not.</li></ul>
<p>So a small sample by lot can be worth more than a mountain of data that happened to be there. If you have a mountain, take 200 cases by lot, check them by hand, and compare. If both agree, trust the mountain.</p>
<div data-ask="21"></div>` },
  { id: 'say', lens: 'sc', title: 'The report for Friday', html: R`
<p>Write it so that the boss can decide:</p>
<ol><li><b>The result with its range,</b> in his unit. "About 14 minutes late on average, most likely between −3 and 30."</li><li><b>What was measured, and how it was chosen.</b> "50 flights by lot, all of June."</li><li><b>What it means for the decision.</b> "A buffer of one hour covers both ends of this range."</li><li><b>What the range does not contain.</b> "Only one month. In winter there may be snow."</li><li><b>What more would cost, and whether it is worth it.</b> "Four times as many flights would halve the uncertainty. For this decision we do not need it."</li></ol>
<p>And do not write ${fmt(AM, 2)}. With an error of 8 minutes, the digits after the point are noise. Round a result to the first digit of its error.</p>
<div data-essay="0"></div>
<div data-essay="1"></div>` },
  { id: 'drill7', lens: 'math', title: 'Practice: plan and judge', html: R`<div data-drills="23-28"></div>` }],
  asks: [
    { q: 'You check 60 of 5,000 pallets and find that 57 are correct. What is the population?', opts: [['The 5,000 pallets', 'You want to know something about all of them.'], ['The 60 pallets', 'This is the sample.'], ['The 57 correct pallets', 'This is a result of the sample.']] },
    { q: 'You take samples of 200 flights in place of 50. What happens to the picture of the averages?', opts: [['It becomes narrower, around the same middle', 'More flights, less luck. The truth does not move.'], ['It moves closer to 0', 'The middle stays at the true average.'], ['It becomes wider, because there are more values', 'The single flights are as different as before. Their averages are closer together.']] },
    { q: 'You want to know how satisfied your customers are. You ask the first 100 who call the service line on Monday. What is the problem?', opts: [['People who call have a reason, often a complaint. They are not chosen by lot', 'The average of this method is not the average of all customers.'], ['100 is too few', 'Even 10,000 callers would have the same problem.'], ['Monday has fewer calls', 'The number is not the point. The choice is.']] },
    { q: 'With 64 deliveries, the standard error is 3 hours. How many deliveries do you need for 1.5 hours?', num: 256, tol: .5, hint: 'Half the error, four times the number.', why: '$64 \\cdot 4 = 256$.' },
    { q: '100 parcels have an average weight of 4.2 kg with $s = 1.5$ kg. What is the standard error of the average, in kg?', num: .15, tol: .002, hint: '$s/\\sqrt{n}$', why: '$1.5/10 = 0.15$ kg.' },
    { q: 'Two samples of 400 cases, one from a city with 50,000 people, one from a country with 100 million. The spread is the same. Which average is more exact?', opts: [['Both are equally exact', 'Only $n$ and $\\sigma$ count, as long as the sample is a small part.'], ['The one from the city', '0.8% or 0.0004% of the whole: both are tiny.'], ['The one from the country', 'Its population is larger, but this does not help.']] },
    { q: 'Order values are extremely crooked. What is almost normal?', opts: [['The average of many independent orders', 'This is the theorem.'], ['The single order values, if you have enough of them', 'More data show the crooked shape more clearly. They do not change it.'], ['Nothing', 'Averages become normal, sooner or later.']] },
    { q: 'Single values have the skewness 2. What is the skewness of the average of 100 independent values?', num: .2, tol: .002, hint: '$\\gamma/\\sqrt{n}$', why: '$2/10 = 0.2$.' },
    { q: 'In a sample of 40 orders, one order makes 60% of the total value. What do you do before you calculate a range?', opts: [['Look at this order, and treat it separately', 'One single case decides the average. No theorem helps here.'], ['Nothing, because 40 is more than 30', 'The rule of 30 is no law of nature.'], ['Delete it', 'Only with a reason that has nothing to do with the result (D4).']] },
    { q: 'A sample of 25 has the average 80 and $s = 10$. With $t = 2.06$, what is the upper end of the 95% range? One decimal.', num: 84.1, tol: .06, hint: '$80 + 2.06 \\cdot \\frac{10}{5}$', why: '$80 + 4.12 = 84.1$.' },
    { q: 'You measured ten deliveries of a new carrier, and all of them were nearly in time. What do you know from this lesson?', opts: [['Rare, very late deliveries are probably not in the sample, so the picture is too good', 'For data with a tail on the right, small samples are too optimistic.'], ['The carrier is reliable', 'Wait for the first accident on the motorway.'], ['Nothing at all', 'You know that he is not late most of the time.']] },
    { q: 'What does "95%" describe?', opts: [['How often the method catches the truth, if you use it many times', 'The promise belongs to the method and not to one range.'], ['The share of the data inside the range', 'With many data the range becomes tiny, and hardly any data are inside.'], ['The chance that the boss accepts the result', 'This depends on other things.']] },
    { q: 'In a survey, 2,500 customers are asked. How exact is a share at worst, in percentage points (plus or minus)?', num: 2, tol: .05, hint: '$1/\\sqrt{n}$', why: '$1/50 = 2\\%$.' },
    { q: 'You checked 150 boxes, and none was damaged. How high may the true share be, in percent?', num: 2, tol: .05, hint: 'The rule of three.', why: '$3/150 = 2\\%$. "No damage found" does not mean "no damage".' },
    { q: 'Two averages have the standard errors 3 and 4. What is the standard error of their difference?', num: 5, tol: .01, hint: 'Squares add up.', why: '$\\sqrt{9 + 16} = 5$.' },
    { q: 'Two ranges overlap a little. What do you conclude?', opts: [['Nothing yet. Calculate the range of the difference', 'It is narrower than the sum of both half widths.'], ['There is no difference', 'The overlap does not say this.'], ['There is a difference', 'This would be clear only without an overlap.']] },
    { q: 'Why do you put each flight back before you draw the next one?', opts: [['Otherwise every new sample would contain the same 50 flights', 'Then the average would never change.'], ['To save computer memory', 'It makes no difference for the memory.'], ['Because flights can fly again', 'A nice thought. But the reason is the first one.']] },
    { q: 'The bootstrap range for the best order size is 180 to 420. What does the manager learn?', opts: [['The data do not allow a more exact statement, so 250 is as good as 260', 'And the valley is flat anyway.'], ['The calculation is wrong', 'It is honest. The data are few.'], ['He should order 300, the middle', 'The best estimate is the one from the original data. The range says how sure it is.']] },
    { q: 'You want to know how long the longest delay of the next ten years will be. You bootstrap the largest value of 50 flights. What do you get?', opts: [['Never more than the largest delay that you have seen', 'The bootstrap cannot invent larger values.'], ['A good estimate', 'Ten years contain many storms that are not in 50 flights.'], ['Always the average', 'The bootstrap repeats what you calculate, here the largest value.']] },
    { q: 'A loading time has $\\sigma = 12$ minutes. How many trucks must you measure for a range of plus or minus 2 minutes?', num: 144, tol: .5, hint: '$(2\\sigma/d)^2$', why: '$(24/2)^2 = 144$.' },
    { q: 'You measure the weight of 2,000 bags, 100 from each of 20 production lots. Within a lot, all bags are almost equal. How many independent pieces of information do you have?', opts: [['About 20', 'Each lot tells you one thing, a hundred times.'], ['2,000', 'The computer thinks so.'], ['100', 'This is the number of bags per lot.']] },
    { q: 'Which data are worth more for the question "how often are we late"?', opts: [['300 deliveries, drawn by lot, checked by phone', 'The error is about 5 points, and you know it.'], ['2 million scans, in which late drivers often forget to scan', 'The error is unknown and does not shrink with more scans.'], ['The opinion of the head of transport', 'Interesting, but he hears mostly about the bad cases.']] }],
  essays: [
    { q: 'Write the report for Friday, 90 to 140 words. Sample: 50 flights by lot from June. Average 14 minutes late, range −3 to 30. 32% more than 15 minutes late, range 19% to 45%. The question of the boss: should the truck in Chicago wait 1 hour after the planned arrival?', min: 45, answer: R`<p>The flights arrive about 14 minutes late on average. With 50 measured flights, the true value is most likely between −3 and 30 minutes. In every case, one hour is more than the average delay.</p><p>But the average does not decide this question. What counts is how often a plane is more than an hour late. In my sample this was rare, but 50 flights are too few to say it exactly.</p><p>I propose that the truck waits one hour, and that we write down every arrival in July. After 200 flights we know the share of lost connections to about 5 points.</p><p>Please note that I looked only at June. In winter the delays may be longer. Two more days of work would halve the uncertainty of the average, but it would not change my proposal.</p>`, points: ['The result comes first, with its range.', 'You noticed that the average does not answer the question about the truck.', 'You said how the sample was chosen and that it is only June.', 'You proposed a decision and a next measurement.', 'You did not use the word "significant" or any formula.'] },
    { q: 'A colleague says: "We have 1.2 million scans, so our 93% on time is exact to the last digit." Answer in 70 to 110 words.', min: 35, answer: R`<p>With 1.2 million scans, luck plays no role any more. You are right about that. But luck was never the largest problem.</p><p>The question is which deliveries are in the table. What happens if a driver is late and does not scan? What about parcels that were lost? If only 4% of the deliveries are missing, and most of them were late, the true value could be below 90%.</p><p>More data of the same kind do not help. Let us take 200 orders by lot, call the customers and ask. This costs one day. If we get about 93%, I will believe the table with pleasure.</p>`, points: ['You agreed that luck is no problem with so many data.', 'You asked which cases are missing, and why.', 'You showed with numbers that a few missing cases can change the result.', 'You proposed a small sample by lot as a check.'] }],
  runs: [
    { task: 'Take a sample of 50 flights, and calculate its average, its standard error and the 95% range. Complete the two lines. (<code>flights["delay"].dropna()</code> are the 740 flights that arrived.)', start: R`import pandas as pd
import numpy as np

flights = pd.read_csv("chicago.csv")
delay = flights["delay"].dropna()
truth = delay.mean()

sample = delay.sample(50, random_state=3)     # by lot. Change the 3 for another sample

average = sample.mean()
error = 
low, high = 

print("average", round(average, 1), " standard error", round(error, 1))
print("range  ", round(low, 1), "to", round(high, 1))
print("truth  ", round(truth, 1), "caught" if low <= truth <= high else "MISSED")`, check: R`
assert abs(error - sample.std() / np.sqrt(50)) < 1e-9, "The standard deviation of the sample, divided by the root of its size."
assert abs((low + high) / 2 - average) < 1e-9 and 3.9 < (high - low) / error < 4.1, "Two standard errors to each side of the average."`, hint: '<code>sample.std() / np.sqrt(50)</code>, then <code>average - 2 * error, average + 2 * error</code>', answer: R`import pandas as pd
import numpy as np

flights = pd.read_csv("chicago.csv")
delay = flights["delay"].dropna()
truth = delay.mean()

sample = delay.sample(50, random_state=3)     # by lot. Change the 3 for another sample

average = sample.mean()
error = sample.std() / np.sqrt(50)
low, high = average - 2 * error, average + 2 * error

print("average", round(average, 1), " standard error", round(error, 1))
print("range  ", round(low, 1), "to", round(high, 1))
print("truth  ", round(truth, 1), "caught" if low <= truth <= high else "MISSED")`, done: 'Run it with the numbers 1 to 20 for <code>random_state</code>. About one or two of the ranges miss the truth. In real life you would not notice it.' },
    { task: 'Build the bootstrap. Each round draws a new sample from your sample, of the same size and with putting back. Complete the line for <code>new</code>.', start: R`import pandas as pd
import numpy as np

delay = pd.read_csv("chicago.csv")["delay"].dropna().to_numpy()
rng = np.random.default_rng(1)
sample = rng.choice(delay, 50, replace=False)       # all that you know

def bootstrap(values, number, rounds=5000):
    results = []
    for i in range(rounds):
        new = 
        results.append(number(new))
    return np.percentile(results, [2.5, 97.5])

for name, number in [("mean", np.mean), ("median", np.median)]:
    low, high = bootstrap(sample, number)
    print(f"{name:7} sample {number(sample):6.1f}   range {low:6.1f} to {high:6.1f}   truth {number(delay):6.1f}")`, check: R`
import inspect
rng = np.random.default_rng(5)
a, b = bootstrap(np.array([0.0, 10.0]), np.mean, 2000)
assert a == 0 and b == 10, "Draw with putting back: replace=True. From [0, 10] you must sometimes get [0, 0] and sometimes [10, 10]."
c, d = bootstrap(np.arange(100.0), np.mean, 1000)
assert 9 < d - c < 14, "Each new sample must have the same size as the old one: len(values)."`, hint: '<code>rng.choice(values, len(values), replace=True)</code>', answer: R`import pandas as pd
import numpy as np

delay = pd.read_csv("chicago.csv")["delay"].dropna().to_numpy()
rng = np.random.default_rng(1)
sample = rng.choice(delay, 50, replace=False)       # all that you know

def bootstrap(values, number, rounds=5000):
    results = []
    for i in range(rounds):
        new = rng.choice(values, len(values), replace=True)
        results.append(number(new))
    return np.percentile(results, [2.5, 97.5])

for name, number in [("mean", np.mean), ("median", np.median)]:
    low, high = bootstrap(sample, number)
    print(f"{name:7} sample {number(sample):6.1f}   range {low:6.1f} to {high:6.1f}   truth {number(delay):6.1f}")`, done: 'The function gets another function as an input. So it works for every number that you can calculate. Try <code>lambda x: np.percentile(x, 90)</code>, the delay that 90% of the flights do not exceed.' }],
  drills: [
    /* Part 1: 0-2 */
    { s: 'Population or sample?', make: r => { const N = r.int(10, 90) * 100, n = r.int(3, 20) * 10, k = r.int(1, n / 5); return { q: `A warehouse has ${fmt(N)} boxes. You open ${n} of them by lot, and ${k} have a wrong content. How many wrong boxes do you expect in the whole warehouse?`, num: N * k / n, tol: .6, hint: 'The share of the sample, times the population.', steps: [`Share: $${k}/${n} = ${plain(k / n * 100, 1)}\\%$`, `$${plain(N)} \\cdot ${k}/${n} = ${plain(N * k / n)}$`] }; } },
    { s: 'The mistake of a sample', make: r => { const m = r.int(20, 90), a = Array.from({ length: 4 }, () => m + r.int(-15, 15)); return { q: `The true average is ${m}. Your sample is ${a.join(', ')}. By how much is its average wrong? (Positive: too high.)`, num: mean(a) - m, tol: .01, hint: 'Sample average minus truth.', steps: [`Sample average: $${sum(a)}/4 = ${mean(a)}$`, `$${mean(a)} - ${m} = ${plain(mean(a) - m, 2)}$`] }; } },
    { s: 'How many of all repetitions?', make: r => { const n = r.int(2, 40) * 50, p = r.pick([1, 5, 10]); return { q: `You build ${100 - p}% ranges for ${fmt(n)} products. The method works as promised. About how many of the ranges miss the truth?`, num: n * p / 100, tol: .6, hint: `${p}% of them.`, steps: [`$${n} \\cdot ${p / 100} = ${n * p / 100}$`] }; } },
    /* Part 2: 3-6 */
    { s: 'Standard error', make: r => { const n = r.pick([4, 9, 16, 25, 36, 49, 64, 81, 100, 144, 400]), s = r.int(2, 60); return { q: `${n} values have the standard deviation ${s}. What is the standard error of their average? Two decimals.`, num: s / root(n), tol: .006, hint: '$s/\\sqrt{n}$', steps: [`$${s} / ${root(n)} = ${plain(s / root(n), 2)}$`] }; } },
    { s: 'More accuracy, more work', make: r => { const n = r.int(2, 30) * 10, k = r.pick([2, 3, 4, 5, 10]); return { q: `With ${n} measurements the standard error is ${k * 2}. How many do you need for a standard error of 2?`, num: n * k * k, tol: .5, hint: `${k} times as exact.`, steps: [`$${n} \\cdot ${k}^2 = ${n * k * k}$`] }; } },
    { s: 'Back to the spread', make: r => { const n = r.pick([9, 16, 25, 36, 49, 64, 100]), e = r.int(1, 12) / 2; return { q: `A report says: "average of ${n} deliveries, standard error ${e} hours". What is the standard deviation of single deliveries, in hours?`, num: e * root(n), tol: .01, hint: 'Error times the root of $n$.', steps: [`$${e} \\cdot ${root(n)} = ${e * root(n)}$`] }; } },
    { s: 'A large part of the whole', make: r => { const f = r.pick([.19, .36, .51, .64, .75, .84, .91]), N = r.int(2, 9) * 100, e = r.int(2, 30), c = root(1 - f); return { q: `You check ${plain(N * f)} of ${N} pallets. Without the correction, the standard error is ${e}. What is it with the correction? Two decimals.`, num: e * c, tol: .011, hint: '$\\sqrt{1 - n/N}$', steps: [`$\\sqrt{1 - ${f}} = ${plain(c, 1)}$`, `$${e} \\cdot ${plain(c, 1)} = ${plain(e * c, 2)}$`] }; } },
    /* Part 3: 7-10 */
    { s: 'Skewness of an average', make: r => { const g = r.int(2, 24) / 2, n = r.pick([4, 9, 16, 25, 36, 64, 100, 400]); return { q: `Single values have the skewness ${g}. What is the skewness of the average of ${n} independent values? Two decimals.`, num: g / root(n), tol: .006, hint: '$\\gamma/\\sqrt{n}$', steps: [`$${g} / ${root(n)} = ${plain(g / root(n), 2)}$`] }; } },
    { s: 'How many until it is nearly symmetric?', make: r => { const g = r.int(1, 10), t = r.pick([.1, .2, .5]); return { q: `Single values have the skewness ${g}. How many values do you need, so that the skewness of the average is ${t}?`, num: (g / t) ** 2, tol: .6, hint: '$n = (\\gamma/\\text{target})^2$', steps: [`$(${g}/${t})^2 = ${plain(g / t)}^2 = ${plain((g / t) ** 2)}$`] }; } },
    { s: 'Chance for an average', make: r => { const m = r.int(10, 40) * 10, s = r.int(2, 12) * 10, n = r.pick([25, 36, 64, 100]), [z, p] = r.pick([[1, 15.9], [1.5, 6.7], [2, 2.3], [-1, 84.1], [.5, 30.9]]), x = m + z * s / root(n); return { q: `Order values have the average ${m} and the standard deviation ${s}. What is the chance in percent that the average of ${n} orders is above ${plain(x, 2)}? ($\\Phi(${Math.abs(z)}) = ${plain(z > 0 ? 100 - p : p, 1)}\\%$)`, num: p, tol: .11, hint: 'First the standard error, then $z$.', steps: [`$SE = ${s}/${root(n)} = ${plain(s / root(n), 2)}$`, `$z = ${z}$`, `Above: ${p}%`] }; } },
    { s: 'One order, or the average?', make: r => { const s = r.int(3, 30) * 4, n = r.pick([4, 16, 64, 100]), w = r.int(0, 1); return { q: `The delays of single deliveries have $\\sigma = ${s}$ minutes. You have the average of ${n} deliveries. ${w ? 'How large is the usual deviation of the <b>next single delivery</b> from the true average?' : 'How large is the usual deviation of <b>your average</b> from the true average?'}`, num: w ? s : s / root(n), tol: .01, hint: w ? 'A single delivery does not become calmer because you have measured others.' : 'The standard error.', steps: [w ? `$\\sigma = ${s}$` : `$${s}/${root(n)} = ${s / root(n)}$`] }; } },
    /* Part 4: 11-14 */
    { s: 'A 95% range', make: r => { const m = r.int(20, 200), s = r.int(2, 30) * 2, n = r.pick([36, 49, 64, 100, 144, 400]), u = r.int(0, 1), v = m + (u ? 2 : -2) * s / root(n); return { q: `${n} measurements: average ${m}, standard deviation ${s}. What is the ${u ? 'upper' : 'lower'} end of the 95% range? (Use 2 standard errors.) Two decimals.`, num: v, tol: .011, hint: 'Average plus or minus two standard errors.', steps: [`$SE = ${s}/${root(n)} = ${plain(s / root(n), 3)}$`, `$${m} ${u ? '+' : '-'} 2 \\cdot ${plain(s / root(n), 3)} = ${plain(v, 2)}$`] }; } },
    { s: 'A small sample', make: r => { const [n, t] = r.pick([[5, 2.78], [10, 2.26], [25, 2.06]]), s = r.int(2, 20), h = t * s / root(n); return { q: `${n} measurements have the standard deviation ${s}. $t = ${t}$. How large is the half width of the 95% range? One decimal.`, num: h, tol: .06, hint: '$t \\cdot s/\\sqrt{n}$', steps: [`$${t} \\cdot ${s} / ${plain(root(n), 3)} = ${plain(h, 1)}$`] }; } },
    { s: 'Read a range', make: r => { const a = r.int(10, 80), h = r.int(1, 12) * 2; return { q: `A report says: "95% range from ${a - h} to ${a + h}, made with two standard errors". What is the standard error?`, num: h / 2, tol: .01, hint: 'The whole width is four standard errors.', steps: [`Width: ${2 * h}`, `$${2 * h}/4 = ${h / 2}$`] }; } },
    { s: 'Another promise', make: r => { const [p, z] = r.pick([[80, 1.28], [90, 1.645], [99, 2.58]]), e = r.int(2, 40) / 2, m = r.int(50, 300); return { q: `The average is ${m}, the standard error ${e}. How large is the half width of a ${p}% range? ($z = ${z}$) Two decimals.`, num: z * e, tol: .011, hint: '$z$ times the standard error.', steps: [`$${z} \\cdot ${e} = ${plain(z * e, 2)}$`, p < 95 ? 'Narrower than for 95%, but wrong more often.' : 'Wider than for 95%, and wrong less often.'] }; } },
    /* Part 5: 15-19 */
    { s: 'Error of a share', make: r => { const p = r.pick([.1, .2, .3, .4, .5, .6, .8, .9]), n = r.pick([50, 100, 200, 400, 900]), v = root(p * (1 - p) / n) * 100; return { q: `In a sample of ${n} orders, ${pc(p)} were late. What is the standard error of this share, in percentage points? One decimal.`, num: v, tol: .06, hint: '$\\sqrt{p(1-p)/n}$', steps: [`$\\sqrt{${p} \\cdot ${plain(1 - p, 1)} / ${n}} = ${plain(v, 1)}\\%$`] }; } },
    { s: 'The rule of thumb', make: r => { const n = r.pick([25, 64, 100, 400, 625, 1600, 2500, 10000]); return { q: `A survey asks ${fmt(n)} customers by lot. How many percentage points is a share exact at worst (plus or minus)?`, num: 100 / root(n), tol: .02, hint: '$1/\\sqrt{n}$', steps: [`$1/${root(n)} = ${plain(100 / root(n), 2)}\\%$`] }; } },
    { s: 'Nothing found', make: r => { const n = r.pick([20, 30, 50, 60, 75, 100, 150, 200, 300, 500, 600]); return { q: `You checked ${n} parcels by lot. None was damaged. Up to which share of damaged parcels must you still reckon with, in percent?`, num: 300 / n, tol: .02, hint: 'The rule of three: $3/n$.', steps: [`$3/${n} = ${plain(300 / n, 1)}\\%$`] }; } },
    { s: 'Error of a difference', make: r => { const [a, b, c] = r.pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [9, 12, 15], [7, 24, 25], [12, 16, 20]]), d = r.pick([1, 2, 10]), k = r.int(0, 1); return { q: `Two independent averages have the standard errors ${(k ? a : b) / d} and ${(k ? b : a) / d}. What is the standard error of their difference?`, num: c / d, tol: .006, hint: 'Squares add up.', steps: [`$\\sqrt{${plain((a / d) ** 2, 2)} + ${plain((b / d) ** 2, 2)}} = ${c / d}$`] }; } },
    { s: 'Is 0 in the range?', make: r => { const a = r.int(20, 80), d = r.int(2, 20), h1 = r.int(2, 12), h2 = r.int(2, 12), h = root(h1 * h1 + h2 * h2); return { q: `Carrier A: ${a} hours, plus or minus ${h1}. Carrier B: ${a + d} hours, plus or minus ${h2}. What is the lower end of the range for the difference B − A? One decimal.`, num: d - h, tol: .06, hint: 'The half widths add up as squares.', steps: [`$\\sqrt{${h1}^2 + ${h2}^2} = ${plain(h, 1)}$`, `$${d} - ${plain(h, 1)} = ${plain(d - h, 1)}$`, d - h > 0 ? 'Above 0: B is slower, as far as luck is concerned.' : 'Below 0: we are not sure.'] }; } },
    /* Part 6: 20-22 */
    { s: 'A value that is never drawn', make: r => { const n = r.pick([5, 10, 20, 50, 100]), v = (1 - 1 / n) ** n * 100; return { q: `A sample has ${n} values. You draw a new sample of ${n} values with putting back. What is the chance in percent that one certain value does <b>not</b> appear in it? One decimal.`, num: v, tol: .06, hint: `Each draw misses it with $1 - 1/${n}$.`, steps: [`$${plain(1 - 1 / n, 2)}^{${n}} = ${plain(v, 1)}\\%$`, 'For large samples this is about 37%, that is $e^{-1}$.'] }; } },
    { s: 'Cut off the ends', make: r => { const B = r.pick([200, 400, 1000, 2000, 4000, 10000]), p = r.pick([80, 90, 95]); return { q: `You have ${fmt(B)} bootstrap results, sorted. For a ${p}% range, how many do you cut off at each end?`, num: B * (100 - p) / 200, tol: .6, hint: `${(100 - p) / 2}% at each end.`, steps: [`$${B} \\cdot ${plain((100 - p) / 200, 3)} = ${B * (100 - p) / 200}$`] }; } },
    { s: 'What do you draw?', make: r => { const d = r.int(8, 40), k = r.int(5, 60); return { q: `You have ${d * k} measurements: ${k} parcels from each of ${d} trucks. The parcels of one truck arrive together. The bootstrap should draw whole trucks. How many trucks do you draw in each round?`, num: d, tol: .01, hint: 'As many as there are.', steps: [`There are ${d} trucks, so draw ${d} with putting back, and take all parcels of each.`] }; } },
    /* Part 7: 23-27 */
    { s: 'How many measurements?', make: r => { const s = r.int(2, 30) * 5, d = r.pick([1, 2, 5, 10]); return { q: `The standard deviation is about ${s}. The average should be exact to plus or minus ${d} (95%, two standard errors). How many measurements do you need?`, num: (2 * s / d) ** 2, tol: 1, hint: '$(2\\sigma/d)^2$', steps: [`$(${2 * s}/${d})^2 = ${plain(2 * s / d, 1)}^2 = ${plain((2 * s / d) ** 2)}$`] }; } },
    { s: 'How many for a share?', make: r => { const d = r.pick([1, 2, 2.5, 4, 5, 10, 12.5, 20]); return { q: `A share should be exact to plus or minus ${d} percentage points, also in the worst case. How many cases do you need?`, num: (100 / d) ** 2, tol: 1, hint: '$1/d^2$ with $d$ as a decimal number.', steps: [`$1/${plain(d / 100, 3)}^2 = ${plain((100 / d) ** 2)}$`] }; } },
    { s: 'Independent pieces of information', make: r => { const n = r.int(3, 40) * 100, k = r.pick([1.5, 2, 2.5, 3, 4, 5]); return { q: `${fmt(n)} rows belong together in groups. The honest standard error is ${k} times as large as the one from the simple formula. How many independent values are the rows worth?`, num: n / k / k, tol: .6, hint: 'Divide by the square of the factor.', steps: [`$${n} / ${k}^2 = ${plain(n / k / k)}$`] }; } },
    { s: 'First guess of the spread', make: r => { const a = r.int(5, 40), w = r.int(2, 20) * 4; return { q: `Loading a truck usually takes between ${a} and ${a + w} minutes. You have no data. What is a rough guess for the standard deviation?`, num: w / 4, tol: .01, hint: 'Usual range divided by 4.', steps: [`$${w}/4 = ${w / 4}$`] }; } },
    { s: 'A hole in big data', make: r => { const m = r.int(2, 10), p = r.int(85, 97), l = r.pick([0, 10, 20, 50]), v = (100 - m) / 100 * p + m / 100 * l; return { q: `In the table, ${p}% of the deliveries are on time. ${m}% of all deliveries are missing in the table. Of these, only ${l}% were on time. What is the true share on time, in percent? One decimal.`, num: v, tol: .06, hint: 'Weighted average of both parts.', steps: [`$${(100 - m) / 100} \\cdot ${p} + ${m / 100} \\cdot ${l} = ${plain(v, 1)}\\%$`] }; } }],
  quiz: [
    { q: 'What is the standard error of an average?', opts: [['How far the average of a sample usually lies from the truth, by luck', '$s/\\sqrt{n}$'], ['The spread of the single values', 'This is $s$ itself.'], ['A mistake in the measurement', 'It has nothing to do with mistakes.']] },
    { q: '144 values with $s = 30$. What is the standard error?', num: 2.5, tol: .01, hint: '$30/12$', why: '2.5.' },
    { q: 'You need an average that is three times as exact. How many times more must you measure?', num: 9, tol: .01, hint: 'The square.', why: '$3^2 = 9$.' },
    { q: 'Why is the average of crooked data nearly normal, if the sample is large?', opts: [['The skewness falls with $1/\\sqrt{n}$, and the luck of many independent values mixes', 'The central limit theorem.'], ['Because large samples contain no extreme values', 'They contain more of them.'], ['Because all data become normal with time', 'Single values keep their shape.']] },
    { q: 'Average 250, $s = 40$, $n = 100$. What is the lower end of the 95% range?', num: 242, tol: .2, hint: '$250 - 2 \\cdot 4$', why: '242.' },
    { q: 'A 95% range for the average delay is 4 to 12 minutes. Which sentence is right?', opts: [['The method that made this range catches the true average in about 95 of 100 uses', 'The promise belongs to the method.'], ['95% of the flights are 4 to 12 minutes late', 'Single flights spread much more.'], ['With 95%, the next sample has an average between 4 and 12', 'The next sample has its own luck.']] },
    { q: 'You ask 400 customers by lot. How exact is a share at worst, in percentage points?', num: 5, tol: .05, hint: '$1/\\sqrt{400}$', why: '5 points.' },
    { q: '18 minutes difference between two carriers, with a standard error of 6. What do you say?', opts: [['The difference is most likely between 6 and 30 minutes, so it is hardly luck', '$18 \\pm 12$ does not contain 0.'], ['The difference is exactly 18', 'It is uncertain.'], ['Nothing can be said', 'The range is clearly above 0.']] },
    { q: 'How do you get a range for a median without a formula?', opts: [['Draw new samples from the sample, with putting back, and look at how the median varies', 'The bootstrap.'], ['Use the formula for the average', 'The median has another error.'], ['It is not possible', 'It takes five lines of Python.']] },
    { q: 'You have 3,000 orders from 25 customers. What is the danger?', opts: [['The simple formula gives a much too small error, because orders of one customer belong together', 'You have about 25 independent pieces of information, not 3,000.'], ['There are too many orders', 'More is not a problem.'], ['25 customers are too few for any statement', 'You can say something, but with a larger range.']] },
    { q: '$\\sigma$ is about 20. You need plus or minus 4 (two standard errors). How many measurements?', num: 100, tol: .5, hint: '$(40/4)^2$', why: '100.' },
    { q: 'When should you stop measuring?', opts: [['When no value in the range would change the decision', 'More exactness has no value then.'], ['When the standard error is below 1', 'One what? It depends on the decision.'], ['Never, more data are always better', 'They cost time, and the decision waits.']] },
    { q: 'A table has 5 million rows. What can still be wrong?', opts: [['The rows that are missing, and the reason why they are missing', 'This error does not shrink with more rows.'], ['The luck of the draw', 'With so many rows it is almost 0.'], ['Nothing', 'Two million answers were as good as 400.']] }],
  handoff: ['s17', 'You can now say how sure you are. T11 will use the same ideas to decide between two options. First comes a lesson about the other side of variability: what it does to a factory, a dock or an office that is almost full.'],
  figs: {
    many(b) { figure(b, 'Single flights and averages of samples', 'Minutes late. 1,000 samples by lot from 740 real flights.'); let n = 50, s = 1; const say = el('<p class="say" role="status"></p>'), one = hist(L, -60, 200, 52), run = () => { const r = Model.rng(s * 131 + n); return Array.from({ length: 1000 }, () => { let t = 0; for (let i = 0; i < n; i++) t += L[Math.floor(r() * N)]; return t / n; }); }; let v = run(); const draw = plot(b, 290, w => { const F = frame(w, 290, [-60, 200, [-50, 0, 50, 100, 150, 200], 'minutes late'], [0, .5, [0, .1, .2, .3, .4, .5], 'share', x => pc(x)]); return F.grid + bars(F, one, -60, 5, 'teal', .35) + bars(F, hist(v, -60, 200, 52).map(x => Math.min(.5, x)), -60, 5, 'hot', .75).replace(/b(\d+)"/g, 'm$1"') + `<path d="M${F.X(MU)} 22V250" stroke="var(--navy)" stroke-width="2.5" stroke-dasharray="5 4"/>`; }, 'Distribution of flights and of sample averages'), go = () => { draw(); const near = v.filter(x => Math.abs(x - MU) <= 10).length; say.innerHTML = `Samples of ${n}. The averages have a standard deviation of <b>${fmt(sd(v), 1)}</b> minutes, single flights ${fmt(SG, 0)}. ${near} of 1,000 samples are at most 10 minutes from the truth.`; }, bt = el('<button type="button" class="go">Another 1,000 samples</button>'); bt.onclick = () => { s++; v = run(); go(); }; b.append(legend([['Single flights', 'var(--teal)'], ['Averages of samples', 'var(--hot)'], ['Truth', 'var(--navy)']])); controls(b, seg('Flights per sample', [10, 25, 50, 100, 200].map(x => [x, x])  , 50, x => { n = +x; v = run(); go(); }), bt); b.append(say); go(); },
    clt(b) { figure(b, 'From crooked to round', 'Averages of n flights, in standard errors from the truth. The line is the bell curve.'); let n = 1; const cache = {}, get = k => cache[k] ??= (() => { const r = Model.rng(7 + k); return Array.from({ length: k === 1 ? 740 : 6000 }, (_, j) => { let t = 0; if (k === 1) t = L[j]; else for (let i = 0; i < k; i++) t += L[Math.floor(r() * N)]; return (t / k - MU) / (SG / root(k)); }); })(), say = el('<p class="say" role="status"></p>'), draw = plot(b, 280, w => { const F = frame(w, 280, [-3.5, 4.5, [-3, -2, -1, 0, 1, 2, 3, 4], 'standard errors from the truth', x => fmt(x)], [0, 1.1, [0, .4, .8], 'density', x => fmt(x, 1)]); return F.grid + bars(F, hist(get(n), -3.5, 4.5, 32).map(x => Math.min(1.1, x / .25)), -3.5, .25, 'teal', .6) + `<path d="${F.curve(z => Math.exp(-z * z / 2) / root(2 * Math.PI))}" fill="none" stroke="var(--hot)" stroke-width="3"/>`; }, 'Shape of sample averages against the bell'), go = () => { draw(); const v = get(n), a = v.filter(z => z < -1.96).length / v.length, z = v.filter(x => x > 1.96).length / v.length; say.innerHTML = `Averages of ${n}. Skewness: <b>${fmt(SKEW / root(n), 2)}</b>. Below −1.96: ${pc(a, 1)}, above +1.96: ${pc(z, 1)}. The bell has 2.5% on each side.`; }; controls(b, seg('Flights per average', [1, 5, 20, 50, 200].map(x => [x, x]), 1, x => { n = +x; go(); })); b.append(say); go(); },
    catch(b) { figure(b, 'Twenty ranges', 'Each line is the 95% range of one sample. The dashed line is the truth.'); let n = 10, s = 1, hit = 0, all = 0, R20 = []; const T = { 10: 2.26, 25: 2.06, 50: 2.01, 200: 1.97 }, say = el('<p class="say" role="status"></p>'), run = () => { const r = Model.rng(s * 53 + n); R20 = Array.from({ length: 20 }, () => { const a = Array.from({ length: n }, () => L[Math.floor(r() * N)]), m = mean(a), h = T[n] * sd(a) / root(n); return [m - h, m + h, m]; }); all += 20; hit += R20.filter(([a, z]) => a <= MU && z >= MU).length; }, draw = plot(b, 320, w => { const F = frame(w, 320, [-60, 120, [-50, 0, 50, 100], 'average delay in minutes'], [0, 21, [], '']), c = v => Math.max(-60, Math.min(120, v)); return F.grid + `<path d="M${F.X(MU)} 22V280" stroke="var(--navy)" stroke-width="2.5" stroke-dasharray="5 4"/>` + R20.map(([a, z, m], i) => { const ok = a <= MU && z >= MU, y = F.Y(20 - i); return `<path data-k="r${i}" d="M${F.X(c(a)).toFixed(1)} ${y.toFixed(1)}H${F.X(c(z)).toFixed(1)}" stroke="var(--${ok ? 'teal' : 'hot'})" stroke-width="${ok ? 3 : 5}"/><circle data-k="c${i}" cx="${F.X(c(m)).toFixed(1)}" cy="${y.toFixed(1)}" r="4" fill="var(--${ok ? 'teal' : 'hot'})"/>`; }).join(''); }, 'Twenty confidence intervals', true), go = () => { draw(); const k = R20.filter(([a, z]) => a <= MU && z >= MU).length, lo = R20.filter(([, z]) => z < MU).length; say.innerHTML = `${k} of 20 catch the truth. ${k < 20 ? `${lo} ${lo === 1 ? 'lies' : 'lie'} completely below it.` : ''} In all rounds with ${n} flights: <b>${pc(hit / all, 0)}</b> of ${all}.`; }, bt = el('<button type="button" class="go">20 new samples</button>'); bt.onclick = () => { s++; run(); go(); }; controls(b, seg('Flights per sample', [10, 25, 50, 200].map(x => [x, x]), 10, x => { n = +x; hit = all = 0; run(); go(); }), bt); b.append(say); run(); go(); },
    boot(b) { figure(b, 'Samples from your sample', 'Top: your 50 flights. Large dots were drawn several times, pale ones not at all. Bottom: the averages of the new samples.'); let v = [], s = 1; const r = Model.rng(17), h = el('<div></div>'), say = el('<p class="say" role="status"></p>'); let last = A.map(() => 1); const top = plot(h, 130, w => { const F = frame(w, 130, [-60, 260, [-50, 0, 50, 100, 150, 200, 250], ''], [0, 6, [], 'your 50 flights']), seen = {}; return A.map((x, i) => { const k = Math.round(x / 6), y = seen[k] = (seen[k] || 0) + 1; return `<circle cx="${F.X(Math.min(258, x)).toFixed(1)}" cy="${(F.Y(0) - 8 - (y - 1) * 11).toFixed(1)}" r="${last[i] ? 3 + last[i] * 1.5 : 3}" fill="var(--teal)" opacity="${last[i] ? .85 : .2}"/>`; }).join('') + F.grid; }, 'The sample', true), low = plot(h, 220, w => { const F = frame(w, 220, [-20, 60, [-20, 0, 20, 40, 60], 'average in minutes'], [0, .3, [0, .1, .2, .3], 'share', x => pc(x)]); return F.grid + (v.length ? bars(F, hist(v, -20, 60, 32).map(x => Math.min(.3, x)), -20, 2.5, 'hot', .7) : '') + `<path d="M${F.X(AM)} 22V180" stroke="var(--teal)" stroke-width="2.5"/>` + (v.length > 99 ? ci(v).map(q => `<path d="M${F.X(q)} 22V180" stroke="var(--navy)" stroke-width="2" stroke-dasharray="5 4"/>`).join('') : ''); }, 'Bootstrap averages', true), add = k => { for (let j = 0; j < k; j++) { last = A.map(() => 0); let t = 0; for (let i = 0; i < 50; i++) { const g = Math.floor(r() * 50); last[g]++; t += A[g]; } v.push(t / 50); } go(); }, go = () => { top(); low(); say.innerHTML = v.length ? `${fmt(v.length)} new ${v.length > 1 ? 'samples' : 'sample'}. The last one has the average ${fmt(v.at(-1), 1)} and left out ${last.filter(x => !x).length} of your flights. ${v.length > 99 ? `95% of all averages lie between <b>${ci(v).map(x => fmt(x, 0)).join('</b> and <b>')}</b>.` : ''}` : `Your sample has the average ${fmt(AM, 1)}. Draw a new sample from it.`; }, bt = (t, k, g) => { const x = el(`<button type="button"${g ? ' class="go"' : ''}>${t}</button>`); x.onclick = () => add(k); return x; }; b.append(h); controls(b, bt('One new sample', 1, 1), bt('100', 100), bt('2,000', 2000)); b.append(say); go(); }
  } };
}
