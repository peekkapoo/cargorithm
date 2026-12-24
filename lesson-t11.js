/* T11: hypothesis tests. The packaging and the loading times are invented. The flights are real (store-t3.js, source `nyc`). Results called "simulated": 400,000 pairs of tests for the size of the effect, 20,000 tests for looking early. */
{ const R = String.raw,
  plain = (x, d = 0) => fmt(x, d).replace(/,/g, '').replace('−', '-'), pc = (x, d = 0) => fmt(x * 100, d) + '%', root = Math.sqrt, { mean, sd, sum } = Stat,
  phi = z => Math.exp(-z * z / 2) / root(2 * Math.PI),
  PHI = z => { if (z < -8) return 0; if (z > 8) return 1; let s = z, t = z; for (let i = 3; i < 200; i += 2) { t *= z * z / i; s += t; } return .5 + s * phi(z); },
  nz = r => root(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r()),
  FL = Chicago.rows.filter(r => r.delay !== null), D = FL.map(r => r.delay), ISU = FL.map(r => r.airline === 'United'), NU = ISU.filter(Boolean).length, UA = D.filter((_, i) => ISU[i]), AA = D.filter((_, i) => !ISU[i]), OBS = mean(UA) - mean(AA), TOTAL = sum(D),
  DAYS = Array.from({ length: 30 }, (_, k) => { const g = u => mean(FL.filter(r => +r.day === k + 1 && (r.airline === 'United') === u).map(r => r.delay)); return [g(false), g(true)]; }), DD = DAYS.map(([a, u]) => u - a), DM = mean(DD), DSE = sd(DD) / root(30),
  PB = .0525, SE0 = n => root(2 * PB * (1 - PB) / n), POW = (n, d) => 1 - PHI(1.96 - d / SE0(n)),
  shuffles = (n, seed) => { const r = Model.rng(seed), a = [...D], o = []; for (let j = 0; j < n; j++) { let s = 0; for (let i = 0; i < NU; i++) { const k = i + Math.floor(r() * (a.length - i)); [a[i], a[k]] = [a[k], a[i]]; s += a[i]; } o.push(s / NU - (TOTAL - s) / (a.length - NU)); } return o; },
  tab = (h, rows) => `<div class="scroll"><table><thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
Lessons.t11 = { code: 'T11', title: 'Hypothesis tests', cpim: null, lead: 'The new packaging had fewer damages last month. Is it better, or was it a lucky month? A test cannot tell you the truth. It tells you how surprised you should be. This lesson shows how to plan one, how to read it, and how people fool themselves with it.', strands: [],
  days: [['Better, or only lucky?', ['pack', 'shuffle', 'real', 'drill1'], 60, 'You will test an idea by mixing the labels, first by hand and then with 740 real flights.'],
    ['What the p-value says', ['formula', 'meaning', 'both', 'drill2'], 60, 'You will replace the mixing by a formula, and learn the sentences that you must never say.'],
    ['Two ways to be wrong', ['court', 'power', 'weak', 'drill3'], 65, 'You will calculate the chance to find an effect that is really there, and see why weak tests lie.'],
    ['How many do I need?', ['size', 'cheap', 'time', 'drill4'], 60, 'You will derive the number of cases before the test starts.'],
    ['How to fool yourself', ['twenty', 'peek', 'paths', 'drill5'], 60, 'You will see three honest-looking ways to find something in pure noise.'],
    ['A fair test', ['lot', 'pairs', 'unit', 'drill6'], 60, 'You will design a test in a warehouse, with pairs, groups and a plan on one page.'],
    ['Then decide', ['matters', 'money', 'report', 'drill7'], 60, 'You will turn a test into a decision with money, which is something else than "significant".']],
  sections: [
  /* ================= Part 1 ================= */
  { id: 'pack', lens: 'sc', title: 'Thirty broken parcels less', html: R`
<p>A web shop sends glasses and plates. Its packaging team has a new idea: a paper frame in place of plastic foam. Last month they tried it. 2,000 parcels went out in the old packaging, and 2,000 in the new one:</p>
${tab(['', 'Parcels', 'Damaged', 'Share'], [['Old', '2,000', '120', '6.0%'], ['New', '2,000', '90', '4.5%']])}
<p>"A quarter less damage!" says the team. "Order the paper frames for the whole year." The head of finance is not so sure: "Every month is different. Perhaps you were just lucky."</p>
<p>Both may be right. From T10 you know that a share from 2,000 cases has an error of its own. Even if you compared the old packaging with <b>itself</b>, you would never get 120 and 120. So the question is not "are the numbers different?" They always are. The question is: <b>is the difference larger than what luck does anyway?</b></p>
<p>We need a way to see what luck alone does. There is a wonderfully simple one.</p>
<div data-ask="0"></div>` },
  { id: 'shuffle', lens: 'math', title: 'Mix the labels', html: R`
<p>Take a smaller example. A warehouse tests a new way to load a truck. Four trucks in the old way: 52, 47, 55, 50 minutes. Four in the new way: 45, 49, 43, 46. The averages are 51 and 45.75, so the new way was <b>5.25 minutes</b> faster.</p>
<p>Now play the skeptic. "The new way changes nothing. These eight trucks would have needed the same eight times in any case. It was chance which four of them were called <i>new</i>." This assumption is the [[null hypothesis::The assumption that there is no effect at all, and that the difference comes only from chance]].</p>
<p>If the skeptic is right, then every other way to give out the labels was just as possible. How many ways are there to choose 4 of 8 trucks? $\binom{8}{4} = 70$ (T4). Write down all 70, and calculate the difference for each. The two largest are 6.25 and 5.25. All others are smaller.</p>
<p>So in only 2 of 70 cases, luck alone gives a difference as large as ours or larger: $\frac{2}{70} = 2.9\%$. If you also count the cases in which the <b>old</b> way looks 5.25 minutes better, there are 4 of 70, or 5.7%. This number is the [[p-value::The chance to see a difference at least as large as the observed one, if there is no effect at all]].</p>
<p>We needed no bell and no formula. Only the lot that had decided which truck was loaded in which way. This is called a <b>permutation test</b>.</p>
<div data-ask="1"></div>` },
  { id: 'real', lens: 'data', title: 'American against United, 740 times', html: R`
<p>In T10 you compared two airlines from New York to Chicago. {{nyc}} United was ${fmt(OBS, 1)} minutes later on average. For 740 flights nobody can write down all ways to give out the names. But you can take some thousands of them by lot.</p>
<div data-fig="perm"></div>
<p>Each new round mixes the names "United" and "American" among the 740 delays, and calculates the difference again. The hill shows what luck alone can do: mostly between −9 and +9 minutes. The real ${fmt(OBS, 0)} lies far outside. In 100,000 rounds, luck reached it once.</p>
<p>So the skeptic has a problem. If the name of the airline meant nothing, we would have seen something that happens once in 100,000 tries. That is hard to believe. We <b>reject</b> the null hypothesis.</p>
<p>Notice the logic. We have not proved that United is worse. We have shown that "the name means nothing" does not fit the data. Perhaps United flies more often in the evening, or uses another terminal. Part 6 comes back to this.</p>
<div data-ask="2"></div>
<div data-run="0"></div>` },
  { id: 'drill1', lens: 'math', title: 'Practice: mix the labels', html: R`<div data-drills="0-4"></div>` },
  /* ================= Part 2 ================= */
  { id: 'formula', lens: 'math', title: 'The hill has a formula', html: R`
<p>Look at the hill of mixed differences. It is a bell around 0, because it is made of averages (T10). If you know its width, you do not need to mix. And you know the width: it is the standard error of a difference.</p>
$$z = \frac{\text{observed difference}}{\text{standard error, if there is no effect}}$$
<p>For the parcels: if the packaging does not matter, there is only <b>one</b> share of damages for all 4,000 parcels, $\hat{p} = \frac{210}{4{,}000} = 5.25\%$. So</p>
$$SE_0 = \sqrt{\hat{p}\,(1 - \hat{p})\Big(\frac{1}{n_1} + \frac{1}{n_2}\Big)} = \sqrt{0.0525 \cdot 0.9475 \cdot \frac{2}{2{,}000}} = 0.71\%$$
<p>The difference is 1.5 points, so $z = \frac{1.5}{0.705} = 2.13$. How often is a standard normal number further from 0 than 2.13, on either side? $2 \cdot (1 - \Phi(2.13)) = 3.3\%$. This is the p-value.</p>
${tab(['$|z|$', '1.0', '1.28', '1.645', '1.96', '2.33', '2.58', '3.3'], [['p-value, both sides', '32%', '20%', '10%', '5%', '2%', '1%', '0.1%']])}
<p>By tradition, a result with $p &lt; 5\%$ is called [[statistically significant::The p-value is below a limit that was fixed before, usually 5%. It does not mean large or important]]. There is no law of nature behind the 5%. It is a habit, about a hundred years old.</p>
<div data-ask="3"></div>` },
  { id: 'meaning', lens: 'sc', title: 'What you must not say', html: R`
<p>$p = 3.3\%$. Which sentence is right?</p>
<ol><li>"The chance that the new packaging is <b>not</b> better is 3.3%."</li><li>"With 96.7%, the new packaging is better."</li><li>"If the packaging made no difference, we would see such a large difference in only 3.3% of all tests."</li></ol>
<p>Only the third. The first two turn a conditional probability around, and you know from T4 how dangerous that is. $P(\text{data} \mid \text{no effect})$ is not $P(\text{no effect} \mid \text{data})$. For the second one you would also have to know how often new packaging ideas are good at all. If only one in ten is good, a p-value of 3.3% is weak evidence. Part 3 calculates it.</p>
<p>The misuse became so common that the American Statistical Association published an official statement in 2016. It had never before taken a position on such a question of practice. Among its principles: a p-value does not measure the probability that a hypothesis is true. It does not measure the size or the importance of an effect. And decisions in business or politics should not depend only on whether p is below a limit. {{asa}}</p>
<div class="key"><p>A p-value measures how badly the data fit to "no effect". Nothing else.</p></div>
<div data-ask="4"></div>` },
  { id: 'both', lens: 'math', title: 'The interval says more', html: R`
<p>There is a better way to report the same thing. Use the confidence interval of the difference from T10, with the two separate shares:</p>
$$1.5 \pm 1.96 \cdot \sqrt{\frac{6.0 \cdot 94.0}{2{,}000} + \frac{4.5 \cdot 95.5}{2{,}000}} = 1.5 \pm 1.4 \text{ points}$$
<p>So the new packaging avoids between <b>0.1 and 2.9</b> damages per 100 parcels. Zero is not in the range. This is the same message as $p &lt; 5\%$, because both compare the difference with the same standard error.</p>
<p>But the interval says two things more. It shows the <b>size</b>: perhaps 3 points, perhaps almost nothing. And it is in the unit of the problem. Nobody can put "$p = 0.033$" into a budget. "Between 0.1 and 2.9 damages less" can be multiplied by money, and in Part 7 you will do it.</p>
<p>A second example shows the difference even better. Suppose a test of 20 parcels gives a range from −15 to +18 points, and a test of 20,000 gives −0.2 to +0.3. Both are "not significant". The first one says: we know nothing. The second one says: whatever the effect is, it is tiny. The p-value alone hides this.</p>
<div data-ask="5"></div>` },
  { id: 'drill2', lens: 'math', title: 'Practice: z and p', html: R`<div data-drills="4-8"></div>` },
  /* ================= Part 3 ================= */
  { id: 'court', lens: 'sc', title: 'The innocent and the guilty', html: R`
<p>A test is like a court. The packaging is "innocent" (it does nothing) until the evidence is strong enough. A court can make two mistakes, and so can you:</p>
${tab(['', 'In truth: no effect', 'In truth: a real effect'], [['You say "there is an effect"', '<b>False alarm</b> (type 1). Its chance is $\\alpha$, the limit that you have chosen', 'Right. Its chance is the <b>power</b>'], ['You say "no evidence"', 'Right', '<b>Missed</b> (type 2). Its chance is $\\beta = 1 - $ power']])}
<p>The first mistake is under your control. With a limit of 5%, one of 20 useless ideas passes your test. If you want fewer false alarms, take 1%. But then you miss more good ideas. With the same data, you can only move the mistakes from one box to the other.</p>
<p>Which one is worse? It depends, like the two costs in S8. A new medicine that does nothing but is sold to millions: a false alarm is terrible. A small change of a website that can be undone tomorrow: a missed improvement hurts more. The 5% are a habit, not an answer.</p>
<p>And now the box that most people forget: the [[power::The chance that a test finds an effect that is really there]]. How likely was it that our test would find anything at all?</p>
<div data-ask="6"></div>` },
  { id: 'power', lens: 'math', title: 'Calculate the power', html: R`
<p>Suppose that the new packaging really saves $\delta = 1.5$ points. Then the observed difference is a bell around 1.5, not around 0. Its width is again $SE_0 = 0.705$. We say "significant" if the difference is larger than $1.96 \cdot SE_0 = 1.38$. So the power is the part of the second bell above this limit:</p>
$$\boxed{\;\text{power} = 1 - \Phi\Big(1.96 - \frac{\delta}{SE_0}\Big)\;} = 1 - \Phi(1.96 - 2.13) = 57\%$$
<p>(We leave out the tiny chance of a significant result in the wrong direction.)</p>
<div data-fig="power"></div>
<p>57%! The team had planned a test that would miss a real improvement of a quarter in almost half of all cases. It is like tossing a coin. They were lucky, and nobody noticed. Usual is a power of at least 80%.</p>
<p>Play with the sliders. A larger effect moves the second bell to the right. More parcels make both bells narrower. Both help. What does <b>not</b> help is to hope.</p>
<div data-ask="7"></div>` },
  { id: 'weak', lens: 'data', title: 'Weak tests tell tall stories', html: R`
<p>"But if a small test finds something, it must be a strong effect!" This sounds logical, and it is wrong. Here is what happens if the true effect is 1.5 points, and you look only at the tests that became significant (400,000 simulated tests):</p>
${tab(['Parcels per group', 'Power', 'Average effect in the significant tests'], [['500', '18%', '<b>3.5 points</b>, more than twice the truth'], ['2,000', '57%', '2.0 points'], ['3,500', '80%', '1.7 points']])}
<p>In a small test, only a very large difference can pass the limit. So whoever passes has either a real effect plus good luck, or only luck. Next month, the "miracle" shrinks. This is called the [[winner's curse::Results that were selected because they were large are on average too large]]. It is the same effect as in S6, where the best of ten forecasts was worse in the next year.</p>
<p>And how many of the winners are real? Take 100 ideas, and 10 of them really work. With a power of 57% you find about 6 of these. Of the 90 useless ones, 5% pass by luck: 4.5. So of 10 "significant" ideas, <b>4 are nothing</b>. With a power of 18%, it is 7 of 10. Bayes (T4) is behind this: a positive test means little if the thing is rare.</p>
<p>And the other way round: "not significant" does not mean "no effect". With 500 parcels per group, you miss a real improvement of 1.5 points in 82% of the cases.</p>
<div data-ask="8"></div>` },
  { id: 'drill3', lens: 'math', title: 'Practice: errors and power', html: R`<div data-drills="8-12"></div>` },
  /* ================= Part 4 ================= */
  { id: 'size', lens: 'math', title: 'Before the first parcel', html: R`
<p>So decide <b>before</b> the test how many cases you need. You want two things at the same time. No effect: a false alarm in at most 5% of the cases. A real effect $\delta$: found with 80%.</p>
<p>The limit lies 1.96 standard errors above 0. And it must lie 0.84 standard errors below $\delta$, because $\Phi(0.84) = 80\%$. So the way from 0 to $\delta$ has the length</p>
$$\delta = (1.96 + 0.84)\,SE = 2.8\,SE$$
<p>For two groups with $n$ cases each, $SE = \sigma\sqrt{\frac{2}{n}}$. Solve for $n$:</p>
$$\boxed{\;n = \frac{2 \cdot 2.8^2 \cdot \sigma^2}{\delta^2} \approx \frac{16\,\sigma^2}{\delta^2} \text{ per group}\;}$$
<p>For a share, $\sigma^2 = p(1 - p)$. For the parcels: $\frac{15.7 \cdot 0.0525 \cdot 0.9475}{0.015^2} = 3{,}471$ in each group. The team had 2,000.</p>
<p>The number 16 is worth remembering. "Sixteen times the variance, divided by the square of the effect." You can calculate it in a meeting, before anybody has bought one paper frame.</p>
<p>And which $\delta$ do you put in? Not the one that you hope for. Take the <b>smallest effect that would still be interesting</b>. If a saving of 1 point pays for the frames, then a test that can only see 3 points is useless.</p>
<div data-ask="9"></div>` },
  { id: 'cheap', lens: 'math', title: 'Smaller effect, much larger test', html: R`
<p>$\delta$ is in the denominator, and squared. Half the effect needs four times the cases:</p>
${tab(['Improvement from 6% to', 'Effect', 'Parcels per group', 'Weeks, with 1,000 parcels a week'], [3, 4, 4.5, 5, 5.5].map(q => { const p = (6 + q) / 200, d = (6 - q) / 100, n = 2 * 7.849 * p * (1 - p) / d / d; return [q + '%', fmt(6 - q, 1) + ' points', fmt(n), Math.ceil(2 * n / 1000)]; }))}
<p>To see half a point, you need more than a year. So a small shop can <b>never</b> test such small things. This is not a failure of statistics. It is useful to know it before you start.</p>
<p>What can you do if you do not have so many cases? You cannot change $\delta$. But look at the other factor, $\sigma^2$. Everything that makes the cases more similar makes the test cheaper:</p>
<ul><li><b>Measure something that varies less.</b> "Damaged, yes or no" is a poor measure. "Number of broken pieces of 12" tells you more per parcel.</li><li><b>Use the past.</b> Compare each shop with its own last month, and not with other shops.</li><li><b>Compare in pairs.</b> Part 6 shows how much this brings.</li><li><b>Make the test harder.</b> Drop each parcel from 80 cm. Then many break, and the difference is visible after 50.</li></ul>
<div data-ask="10"></div>` },
  { id: 'time', lens: 'sc', title: 'Fixed in advance', html: R`
<p>Write the plan down before the start: how many cases, how long, which measure, which limit. It feels like paperwork. It is the most important step of all, because later you will not be able to resist.</p>
<p>Let the test run for <b>whole weeks</b>, even if you reach the number on a Wednesday. Mondays are different from Fridays (you saw it in S8), and half a week counts some days twice.</p>
<p>Be careful also with the first days. People work better when they are watched, and customers click on everything that is new. Some teams throw away the first week, but this must be in the plan, too, and not decided when the first week turns out badly.</p>
<p>And think of the end. What will you do if the result is not significant? "Then we test for another month" is not a plan. Part 5 shows why.</p>
<div data-ask="11"></div>
<div data-run="1"></div>` },
  { id: 'drill4', lens: 'math', title: 'Practice: the number of cases', html: R`<div data-drills="12-17"></div>` },
  /* ================= Part 5 ================= */
  { id: 'twenty', lens: 'math', title: 'Test enough, and you will find', html: R`
<p>A manager compares the new packaging with the old one for 20 different customers' cities. In Da Nang it is significantly better, $p = 3\%$! "There must be something special about Da Nang."</p>
<p>Suppose that the packaging does nothing at all. For one city, the chance of a false alarm is 5%. For 20 cities, the chance of <b>at least one</b> is (T4)</p>
$$1 - 0.95^{20} = 64\%$$
<p>So it would be strange if he had found nothing. Two repairs:</p>
<ul><li><b>Bonferroni.</b> Divide the limit by the number of tests: $\frac{5\%}{20} = 0.25\%$ for each city. The proof takes one line: the chance that at least one of 20 events happens is at most the sum of their chances, $20 \cdot 0.25\% = 5\%$. Simple, safe, and strict.</li><li><b>One question first.</b> Write down <b>before</b> the test which comparison counts. All others are ideas for the next test, no results.</li></ul>
<div data-fig="twenty"></div>
<p>The problem is not limited to tests. You met it in T5 with correlations, in S6 with forecasting methods. Whenever you look at many things and report the best one, you report luck.</p>
<div data-ask="12"></div>` },
  { id: 'peek', lens: 'data', title: 'Only a short look', html: R`
<p>The test should run until 5,000 parcels per group. But the numbers are on the screen, live. On Tuesday $p = 4\%$. "It is significant! Stop the test, we have won."</p>
<p>What is wrong? With no effect at all, $z$ moves up and down by chance. At a <b>fixed</b> moment, it is beyond 1.96 in only 5% of the cases. But you do not look at a fixed moment. You wait until it is there. We simulated 20,000 tests without any effect:</p>
${tab(['Looks during the test', '1', '2', '5', '10', '20', '50'], [['False alarms', '5%', '8%', '13%', '19%', '24%', '31%']])}
<div data-fig="peek"></div>
<p>With 50 looks, almost one of three useless ideas "wins". Johari and colleagues, who built the statistics of a large commercial platform for such tests, say that the usual p-values are wholly unreliable if users watch them and stop when they like the result. {{joh}}</p>
<p>What can you do? Do not look. Or look, but do not stop. Or, if you really must stop early (because the new packaging may hurt somebody), plan the looks before, and use a stricter limit at each one. There are methods for this, and Johari's group developed one that allows you to look at any time.</p>
<div data-ask="13"></div>` },
  { id: 'paths', lens: 'sc', title: 'The garden of small decisions', html: R`
<p>The third way is the most dangerous one, because nobody lies. The test is over, $p = 11\%$. Then somebody says:</p>
<ul><li>"The first week was strange, there was a strike. Let us leave it out." $p = 9\%$.</li><li>"Large parcels are something else. Look only at the small ones." $p = 7\%$.</li><li>"A scratch is not a real damage. Count only broken glass." $p = 4\%$. <b>Significant!</b></li></ul>
<p>Each step has a good reason. But would they have looked for reasons, if the first result had been 3%? Simmons, Nelson and Simonsohn showed with simulations how quickly a few such free decisions lead to false alarms: with four of them together, the rate rises from 5% to about 61%. {{sim}}</p>
<p>The medicine is the plan from Part 4. If "leave out weeks with a strike" is written there, then do it. If not, report the result with <b>all</b> data, and then say: "Without the first week it would be 9%. We did not plan this."</p>
<p>And you are not only the person who tests. More often you will be the person who <b>reads</b>. When a consultant shows you a surprising result, ask three questions. How many things did you test? When did you decide to stop? What did you leave out?</p>
<div data-ask="14"></div>` },
  { id: 'drill5', lens: 'math', title: 'Practice: too many tests', html: R`<div data-drills="17-21"></div>` },
  /* ================= Part 6 ================= */
  { id: 'lot', lens: 'sc', title: 'Who decides who gets what?', html: R`
<p>How were the 4,000 parcels divided? "The new packaging was used in the afternoon," says the team, "because in the morning we were still preparing it." Then the test is worth nothing. In the afternoon, another carrier picks up the parcels. If fewer are damaged, is it the paper frame or the carrier? Nobody can know. All 4,000 parcels are useless.</p>
<p>The solution is so simple that people do not believe in its power: <b>let the lot decide</b>. A coin for each parcel. Then both groups contain equally many large ones, heavy ones, afternoon ones, and also equally many of everything that you have <b>not</b> thought of. The only systematic difference is the packaging. This is called [[randomization::Chance decides which case gets which treatment, so that both groups are alike in everything else, known and unknown]].</p>
<p>It also gives the p-value its meaning. In Part 1 we said: "every other way to give out the labels was just as possible". This is true only if a lot has given them out.</p>
<p>That is the difference to our flights. Nobody drew lots about who flies with United. So the test shows that the name of the airline and the delay go together. It does not show <b>why</b>. For data without a lot you need the tools of K8.</p>
<div data-ask="15"></div>` },
  { id: 'pairs', lens: 'data', title: 'The same storm for both', html: R`
<p>You can do even better than a simple lot. The largest noise in the flight data is the day: on a stormy day, everybody is late. So do not compare all flights with all flights. Compare <b>within each day</b>:</p>
<div data-fig="pairs"></div>
<p>Each day gives one difference, United minus American. The storm is in both numbers, and it falls out. The average of the 30 differences is ${fmt(DM, 1)} minutes, with the standard deviation ${fmt(sd(DD), 1)}, so</p>
$$z = \frac{${fmt(DM, 1)}}{${fmt(sd(DD), 1)} / \sqrt{30}} = \frac{${fmt(DM, 1)}}{${fmt(DSE, 1)}} = ${fmt(DM / DSE, 1)}$$
<p>This is also more honest than the test with 740 flights, because the days are independent, and the flights of one day are not (T10). It is called a <b>paired test</b>.</p>
<p>How much does pairing bring in general? For the difference of two measurements with the correlation $\rho$, T5 gives $\text{Var}(X - Y) = 2\sigma^2(1 - \rho)$. Without pairs it is $2\sigma^2$. So you need only the share $1 - \rho$ of the cases. If the two halves of a pair have $\rho = 0.75$, a quarter is enough.</p>
<p>In a warehouse: load two trucks of the same type on the same day, one in the old way, one in the new way, and toss a coin which one is first.</p>
<div data-ask="16"></div>` },
  { id: 'unit', lens: 'data', title: 'Count what was drawn', html: R`
<p>A chain wants to test a new shelf layout. It takes 10 shops with the new layout and 10 without. After a month there are 80,000 customers. "What a huge test!"</p>
<p>What did the lot decide about? <b>Shops</b>, not customers. All customers of a shop share its street, its staff and its weather. So this is a test with 20 cases. From T10 you know the effective sample size. If the customers of one shop have the correlation $\rho$ with each other, then $m$ customers per shop are worth only</p>
$$n_{\text{eff}} = \frac{n}{1 + (m - 1)\,\rho}$$
<p>With $m = 4{,}000$ and a tiny $\rho = 0.01$: $\frac{80{,}000}{41} = 1{,}951$. The simple formula would give a standard error that is six times too small, and nearly everything would be "significant".</p>
<p>The formula comes from T5. The sum of $m$ values with the correlation $\rho$ has the variance $m\sigma^2\,(1 + (m - 1)\rho)$, and the bracket is the factor that you lose.</p>
<p>So more customers per shop hardly help. More <b>shops</b> do. And best of all: change the layout every week in every shop, with a lot for each week. Then every shop is compared with itself.</p>
<div data-ask="17"></div>
<h3>The plan on one page</h3>
<ol><li>Which decision depends on the test? What do we do in each case?</li><li>What do we change, and what do we measure? One main measure.</li><li>What does the lot decide about? Parcels, trucks, days, shops?</li><li>Which is the smallest effect that interests us? How many cases do we need?</li><li>When does it end? Who looks at the numbers before that? Best answer: nobody.</li><li>What will we leave out, and why? Written down today.</li></ol>` },
  { id: 'drill6', lens: 'math', title: 'Practice: design', html: R`<div data-drills="21-25"></div>` },
  /* ================= Part 7 ================= */
  { id: 'matters', lens: 'sc', title: 'Significant is not important', html: R`
<p>A large web shop tests a new blue for its button, with 10 million visitors in each group. 5.00% buy with the old blue, 5.03% with the new one. $z = 3.1$, $p = 0.2\%$. Highly significant! And it means three more buyers among 10,000 visitors.</p>
<p>With enough data, <b>every</b> difference becomes significant, because no two things in the world are exactly equal. So "is there an effect?" is often the wrong question. The answer is always yes. Ask: "<b>How large is it, and is it worth the effort?</b>"</p>
<p>For the large shop, three buyers among 10,000 may be worth millions, and changing a color costs nothing. Do it. For a small shop, the same effect is not worth a meeting.</p>
<p>The opposite happens too. A small test of a new route planning gives "8% less fuel, not significant, $p = 12\%$". Should you forget it? No. The best estimate is still 8%. The range may go from −2% to 18%. This is a promising idea with too few data. Test it with more trucks.</p>
${tab(['', 'Large effect', 'Small effect'], [['<b>Significant</b>', 'Good news. Do it, but expect a bit less', 'Real, but is it worth it?'], ['<b>Not significant</b>', 'Promising. Test with more cases', 'Forget it']])}
<div data-ask="18"></div>` },
  { id: 'money', lens: 'math', title: 'Now with money', html: R`
<p>Back to the paper frames. A frame costs 3 thousand VND more than the foam. A damaged parcel costs 300 thousand: a new product, a second delivery, an angry customer. So the frame pays if it avoids more than</p>
$$\frac{3}{300} = 1 \text{ damage per 100 parcels}$$
<p>This is the only limit that matters. Not 0. The test found 1.5 points, with a range from 0.1 to 2.9. Look at it with this limit:</p>
${tab(['If the truth is', 'Damage avoided per parcel', 'Minus the frame', 'With 50,000 parcels a year'], [[.1, 'the low end'], [1.5, 'the best estimate'], [2.9, 'the high end']].map(([d, n]) => [`${d} points, ${n}`, fmt(d * 3, 1) + ' thousand', fmt(d * 3 - 3, 1) + ' thousand', `<b>${fmt((d * 3 - 3) * 50)} million</b>`]))}
<p>So the result is significant, and it is still <b>not clear</b> that the frame pays! In the other direction: the expected gain is positive, 75 million. What do you do?</p>
<p>Think like in S8. What does each mistake cost? If you introduce the frames and the truth is the low end, you lose money, but only until you notice it. You keep counting damages anyway. If you do not introduce them and the truth is 1.5, you lose 75 million every year and never find out. So: introduce them, keep a small group with foam (5% of the parcels, by lot), and look again after three months.</p>
<p>A good test does not end the thinking. It gives your decision better numbers.</p>
<div data-ask="19"></div>` },
  { id: 'report', lens: 'sc', title: 'Four sentences', html: R`
<p>A report about a test needs four sentences, in this order:</p>
<ol><li><b>What we did.</b> "For four weeks, a lot decided for each of 4,000 parcels between foam and paper frame."</li><li><b>What we found, with its range.</b> "With the frame, 4.5% were damaged in place of 6.0%. The true difference is most likely between 0.1 and 2.9 points."</li><li><b>What it means in money.</b> "The frame pays from 1 point on. The best estimate is a gain of 75 million a year, but a loss is possible."</li><li><b>What we propose.</b> "We introduce it, keep 5% with foam, and check again in March."</li></ol>
<p>The words "null hypothesis", "p-value" and "significant" do not appear. Put them into the appendix, for those who want to check you. If your boss asks "but is it significant?", say: "Yes. But that only says that it is not zero. Our limit is 1 point."</p>
<div data-essay="0"></div>
<div data-essay="1"></div>` },
  { id: 'drill7', lens: 'math', title: 'Practice: decisions', html: R`<div data-drills="25-30"></div>` }],
  asks: [
    { q: 'You send 2,000 parcels in the old packaging twice, in two halves of the month. The damages are 118 and 131. What does this show?', opts: [['Luck alone can make such a difference', 'It is the same packaging. This is the measure for every comparison.'], ['The packaging got worse', 'It is the same one.'], ['Somebody has counted wrongly', 'Possible, but not necessary. Chance is enough.']] },
    { q: 'Three parcels in the old way, three in the new way. How many ways are there to give out the labels?', num: 20, tol: .01, hint: '$\\binom{6}{3}$', why: '20. So the smallest possible p-value (one side) is $1/20 = 5\\%$. With six cases, hardly anything can be shown.' },
    { q: 'In 10,000 rounds of mixing, the difference was as large as the real one or larger 230 times. What is the p-value in percent?', num: 2.3, tol: .01, hint: '$230/10{,}000$', why: '2.3%.' },
    { q: 'A difference of 12 has the standard error 5. What is $z$?', num: 2.4, tol: .01, hint: 'Divide.', why: '2.4. The p-value is below 2%.' },
    { q: 'A report says: "$p = 0.04$, so the new route is better with 96%." What is wrong?', opts: [['It confuses the chance of the data with the chance of the idea', 'And it ignores how often such ideas are good at all.'], ['Nothing', 'It is the most common mistake with p-values.'], ['It should say 4%', 'Then the same mistake is made in the other direction.']] },
    { q: 'Two tests are "not significant". Test A has the range −20 to +25, test B −0.1 to +0.2. What do you conclude?', opts: [['A says nothing, B says that the effect is tiny', 'The width of the range makes the difference.'], ['Both show that there is no effect', 'A could hide a very large one.'], ['Both must be repeated', 'B is already very exact.']] },
    { q: 'You test 200 useless ideas with a limit of 5%. How many false alarms do you expect?', num: 10, tol: .1, hint: '$200 \\cdot 0.05$', why: '10.' },
    { q: 'You raise the number of parcels, and the true effect stays. What happens to the power?', opts: [['It rises, because both bells become narrower', 'The same effect is now more standard errors away from 0.'], ['It stays, because the effect stays', 'Power depends on effect <b>and</b> error.'], ['It falls, because more parcels bring more chance', 'More cases bring less chance into an average.']] },
    { q: 'A small test found "40% fewer errors". The next test is larger. What do you expect?', opts: [['A smaller effect than 40%', 'The winner of a weak test was usually also lucky.'], ['About 40% again', 'This would be so if nobody had selected it.'], ['More than 40%', 'Luck rarely comes twice.']] },
    { q: 'Loading times have $\\sigma = 10$ minutes. You want to see a difference of 4 minutes. How many trucks per group, by the rule with 16?', num: 100, tol: .5, hint: '$\\frac{16 \\cdot 100}{16}$', why: '100 per group, so 200 trucks.' },
    { q: 'You want to find an effect that is a third as large. How many times more cases do you need?', num: 9, tol: .01, hint: 'Squared.', why: '9 times.' },
    { q: 'The test reaches its number on a Wednesday. What do you do?', opts: [['Let it run to the end of the week, as planned', 'Then every weekday counts equally often.'], ['Stop at once', 'Then Mondays and Tuesdays have more weight.'], ['Stop if the result is good', 'This is the worst answer. See Part 5.']] },
    { q: 'You make 10 comparisons and want at most 5% false alarms in total. Which limit does Bonferroni give for each one, in percent?', num: .5, tol: .001, hint: '$5\\%/10$', why: '0.5%.' },
    { q: 'Why is it wrong to stop a test as soon as it is significant?', opts: [['Because $z$ moves by chance, and if you wait long enough it often passes the limit once', 'The 5% hold only for one look at a fixed time.'], ['Because the effect becomes larger later', 'It usually becomes smaller.'], ['Because more data are always better', 'They cost time. The problem is the way of stopping.']] },
    { q: 'What is the best protection against small decisions that all go in one direction?', opts: [['A plan that was written before the data were seen', 'And a report about everything that was changed later.'], ['A limit of 1% in place of 5%', 'It helps a little. The garden is large enough for 1% as well.'], ['An honest character', 'Honest people do it all the time, without noticing it.']] },
    { q: 'The new packing machine is tested in the best warehouse, the old one in the others. The new one makes fewer errors. What do you know?', opts: [['Nothing about the machine, because the warehouses differ', 'There was no lot.'], ['The machine is better', 'Or the people in this warehouse are.'], ['The other warehouses are bad', 'This was known before.']] },
    { q: 'The two halves of a pair have the correlation 0.9. Which share of the cases do you need, compared with a test without pairs, in percent?', num: 10, tol: .1, hint: '$1 - \\rho$', why: '10%.' },
    { q: '8 drivers get a new app and 8 do not. Each drives 200 tours. What is the number of independent cases closest to?', opts: [['16', 'The lot decided about drivers. The tours of one driver belong together.'], ['3,200', 'These are tours, not independent cases.'], ['200', 'This is the number per driver.']] },
    { q: 'With 50 million customers, a difference of 0.01 points is "highly significant". What do you ask?', opts: [['What is this difference worth, and what does the change cost?', 'With so many data, everything is significant.'], ['Is $p$ really below 5%?', 'It is, but that is not interesting.'], ['Can we test more customers?', 'There is no doubt left that luck could explain.']] },
    { q: 'A new label costs 2 per parcel. A wrong delivery costs 80. How many percentage points fewer wrong deliveries are needed so that it pays?', num: 2.5, tol: .01, hint: '$2/80$', why: '2.5 points. This is the limit to compare with, not 0.' }],
  essays: [
    { q: 'Write the report about the paper frames for the managing director, 90 to 140 words, without the words "significant", "p-value" and "hypothesis". Use the numbers of Part 7.', min: 45, answer: R`<p>For four weeks we sent 4,000 parcels, half with foam and half with the new paper frame. A lot decided for each parcel. With foam, 6.0% arrived damaged, with the frame 4.5%.</p><p>Some of this difference may be luck. The frame most likely avoids between 0.1 and 2.9 damages per 100 parcels.</p><p>A frame costs 3 thousand more, and a damage costs 300 thousand. So it pays if it avoids more than 1 damage per 100. Our best estimate is 1.5, which means a gain of 75 million a year. But we cannot exclude a loss.</p><p>I propose to introduce the frame now and to keep 5% of the parcels with foam. We count the damages of both every week. In three months we will know much more, and we can go back at any time.</p>`, points: ['You described the test, including the lot.', 'You gave the result with a range.', 'You compared it with the limit of 1 point, not with 0.', 'You said openly that a loss is possible.', 'You proposed a decision that can be corrected.'] },
    { q: 'A colleague shows you: "We looked at 25 suppliers. Two of them became significantly worse this quarter. We must talk to them." Answer in 60 to 100 words.', min: 30, answer: R`<p>Thank you for looking at all 25. But if nothing had changed at any supplier, we would still expect one or two to look worse by luck alone, because we tested 25 times.</p><p>So I would not accuse anybody yet. Let us treat both as a hint. Look at the next quarter for exactly these two, or at the last two years. If they are worse again, it is no accident.</p><p>We can also ask them friendly whether something has changed. That costs nothing. And next time we should use a stricter limit when we test many suppliers at once.</p>`, points: ['You explained how many false alarms are normal.', 'You did not say that the two suppliers are fine.', 'You proposed to check the same two with new data.', 'You suggested a stricter limit for many tests.'] }],
  runs: [
    { task: 'Mix the labels of the two airlines 5,000 times. Complete the line for the difference after mixing, and the p-value for both sides.', start: R`import numpy as np
import pandas as pd

flights = pd.read_csv("chicago.csv").dropna(subset=["delay"])
delay = flights["delay"].to_numpy()
united = (flights["airline"] == "United").to_numpy()
observed = delay[united].mean() - delay[~united].mean()

rng = np.random.default_rng(1)
mixed = []
for i in range(5000):
    label = rng.permutation(united)              # the same labels in a new order
    mixed.append( )
mixed = np.array(mixed)

p =                                              # share of rounds that are at least as extreme
print(f"observed difference: {observed:.1f} minutes")
print(f"what luck does:      {mixed.std():.1f} minutes is a typical distance from 0")
print(f"largest by luck:     {np.abs(mixed).max():.1f}")
print(f"p-value:             {p}")`, check: R`
assert len(mixed) == 5000 and abs(mixed.mean()) < .4 and 4 < mixed.std() < 4.7, "Average delay where label is True, minus average delay where it is False."
assert abs(p - np.mean(np.abs(mixed) >= abs(observed))) < 1e-12, "np.mean of a comparison gives a share. Use the absolute values for both sides."`, hint: '<code>delay[label].mean() - delay[~label].mean()</code> and <code>np.mean(np.abs(mixed) >= abs(observed))</code>', answer: R`import numpy as np
import pandas as pd

flights = pd.read_csv("chicago.csv").dropna(subset=["delay"])
delay = flights["delay"].to_numpy()
united = (flights["airline"] == "United").to_numpy()
observed = delay[united].mean() - delay[~united].mean()

rng = np.random.default_rng(1)
mixed = []
for i in range(5000):
    label = rng.permutation(united)              # the same labels in a new order
    mixed.append(delay[label].mean() - delay[~label].mean())
mixed = np.array(mixed)

p = np.mean(np.abs(mixed) >= abs(observed))      # share of rounds that are at least as extreme
print(f"observed difference: {observed:.1f} minutes")
print(f"what luck does:      {mixed.std():.1f} minutes is a typical distance from 0")
print(f"largest by luck:     {np.abs(mixed).max():.1f}")
print(f"p-value:             {p}")`, done: 'Never write "p = 0". With 5,000 rounds you can only say "less than 1 in 5,000". Replace both averages by <code>np.median</code> and run it again: the method works for every number.' },
    { task: 'Check the plan by simulation. <code>power(n, new)</code> repeats the test 4,000 times with a true share of damages of 6% and <code>new</code>. Complete the standard error and the condition for "significant".', start: R`import numpy as np

rng = np.random.default_rng(4)

def power(n, new, old=0.06, rounds=4000):
    a = rng.binomial(n, old, rounds) / n         # share of damages in the old group, 4,000 times
    b = rng.binomial(n, new, rounds) / n
    both = (a + b) / 2
    error = 
    found = 
    return found.mean()

for n in (500, 1000, 2000, 3500, 5000):
    print(f"{n:5} per group: finds 6.0 -> 4.5 in {100 * power(n, 0.045):.0f}% of the tests,",
          f"false alarms {100 * power(n, 0.06):.1f}%")`, check: R`
r = power(3500, 0.045)
assert .77 < r < .84, "Error: the root of 2 * both * (1 - both) / n. Found: the distance of a and b is larger than 1.96 errors."
assert .03 < power(3500, 0.06) < .07, "Without an effect, about 5% of the tests must give a false alarm."`, hint: '<code>np.sqrt(2 * both * (1 - both) / n)</code> and <code>np.abs(a - b) > 1.96 * error</code>', answer: R`import numpy as np

rng = np.random.default_rng(4)

def power(n, new, old=0.06, rounds=4000):
    a = rng.binomial(n, old, rounds) / n         # share of damages in the old group, 4,000 times
    b = rng.binomial(n, new, rounds) / n
    both = (a + b) / 2
    error = np.sqrt(2 * both * (1 - both) / n)
    found = np.abs(a - b) > 1.96 * error
    return found.mean()

for n in (500, 1000, 2000, 3500, 5000):
    print(f"{n:5} per group: finds 6.0 -> 4.5 in {100 * power(n, 0.045):.0f}% of the tests,",
          f"false alarms {100 * power(n, 0.06):.1f}%")`, done: 'The formula said 57% for 2,000 and 80% for 3,471. A simulation like this works for every plan, also for those without a formula. Write it before the test, not after it.' }],
  drills: [
    /* Part 1: 0-3 */
    { s: 'How many ways?', make: r => { const n = r.int(4, 10), k = r.int(2, n - 2); let v = 1; for (let i = 1; i <= k; i++) v = v * (n - k + i) / i; return { q: `${n} trucks are divided by lot: ${k} are loaded in the new way, the others in the old way. How many different ways to divide them are there?`, num: Math.round(v), tol: .1, hint: `$\\binom{${n}}{${k}}$`, steps: [`$\\binom{${n}}{${k}} = ${Math.round(v)}$`] }; } },
    { s: 'Count the extreme cases', make: r => { const n = r.pick([1000, 2000, 5000, 10000]), k = r.int(1, n / 20); return { q: `After ${fmt(n)} rounds of mixing, ${k} differences were at least as large as the real one. What is the p-value in percent? Two decimals.`, num: k / n * 100, tol: .006, hint: 'Share of the rounds.', steps: [`$${k}/${n} = ${plain(k / n * 100, 2)}\\%$`] }; } },
    { s: 'The observed difference', make: r => { const a = Array.from({ length: 4 }, () => r.int(30, 70)), b = Array.from({ length: 4 }, () => r.int(25, 65)); return { q: `Old way: ${a.join(', ')} minutes. New way: ${b.join(', ')} minutes. How many minutes is the new way faster on average? (Negative: slower.) Two decimals.`, num: mean(a) - mean(b), tol: .006, hint: 'Difference of both averages.', steps: [`Old: ${plain(mean(a), 2)}, new: ${plain(mean(b), 2)}`, `Difference: ${plain(mean(a) - mean(b), 2)}`] }; } },
    { s: 'The smallest possible p', make: r => { const [n, k, c] = r.pick([[6, 3, 20], [8, 4, 70], [10, 5, 252], [12, 6, 924], [7, 3, 35], [9, 4, 126]]); return { q: `${k} of ${n} cases get the new treatment by lot. There are ${c} ways to choose them. All new cases were better than all old ones. What is the p-value for one side, in percent? Two decimals.`, num: 100 / c, tol: .006, hint: 'Only one of all ways is so extreme.', steps: [`$1/${c} = ${plain(100 / c, 2)}\\%$`] }; } },
    /* Part 2: 4-7 */
    { s: 'z for two averages', make: r => { const n = r.pick([25, 36, 50, 64, 100, 200]), a = r.int(2, 20), b = r.int(2, 20), d = r.int(1, 12), se = root((a * a + b * b) / n), v = d / se; return { q: `Two groups with ${n} cases each. The averages differ by ${d}, the standard deviations are ${a} and ${b}. What is $z$? Two decimals.`, num: v, tol: .011, hint: '$SE = \\sqrt{\\frac{s_1^2 + s_2^2}{n}}$', steps: [`$SE = \\sqrt{${a * a + b * b}/${n}} = ${plain(se, 3)}$`, `$${d}/${plain(se, 3)} = ${plain(v, 2)}$`] }; } },
    { s: 'z for two shares', make: r => { const n = r.pick([500, 1000, 2000, 4000]), p = r.int(4, 20), q = p + r.int(1, 4), m = (p + q) / 200, se = root(2 * m * (1 - m) / n) * 100, v = (q - p) / se; return { q: `${fmt(n)} cases in each group. Shares: ${q}% and ${p}%. What is $z$? Use the common share. Two decimals.`, num: v, tol: .011, hint: '$SE_0 = \\sqrt{2\\hat{p}(1 - \\hat{p})/n}$', steps: [`$\\hat{p} = ${plain(m * 100, 1)}\\%$`, `$SE_0 = ${plain(se, 3)}$ points`, `$z = ${q - p}/${plain(se, 3)} = ${plain(v, 2)}$`] }; } },
    { s: 'Read the table', make: r => { const [z, p] = r.pick([[1, 32], [1.28, 20], [1.645, 10], [1.96, 5], [2.33, 2], [2.58, 1]]), se = r.int(2, 30) / 2, d = +(z * se).toFixed(3); return { q: `A difference of ${d} has the standard error ${se}. What is the p-value for both sides, in percent? Use the table of this part.`, num: p, tol: .4, hint: 'First $z$.', steps: [`$z = ${d}/${se} = ${plain(z, 3)}$`, `Table: ${p}%`] }; } },
    { s: 'The low end', make: r => { const d = r.int(2, 40), se = r.int(1, 20) / 2, v = d - 2 * se; return { q: `The observed improvement is ${d} with the standard error ${se}. What is the lower end of the 95% range? (Two standard errors.)`, num: v, tol: .01, hint: 'Improvement minus two errors.', steps: [`$${d} - 2 \\cdot ${se} = ${v}$`, v > 0 ? '0 is not in the range.' : '0 is in the range.'] }; } },
    /* Part 3: 8-11 */
    { s: 'Power', make: r => { const [x, p] = r.pick([[1.96, 50], [2.8, 80], [3.24, 90], [2.48, 70], [2.21, 60], [1.12, 20]]), se = r.int(1, 20) / 2, d = +(x * se).toFixed(3); return { q: `The true effect is ${d}, the standard error ${se}. The limit is 1.96 standard errors. What is the power in percent? ($\\Phi(${plain(Math.abs(1.96 - x), 2)}) = ${x < 1.96 ? 100 - p : p}\\%$)`, num: p, tol: 1, hint: '$1 - \\Phi(1.96 - \\delta/SE)$', steps: [`$\\delta/SE = ${plain(x, 2)}$`, `$1.96 - ${plain(x, 2)} = ${plain(1.96 - x, 2)}$`, `Power: ${p}%`] }; } },
    { s: 'False alarms', make: r => { const n = r.int(2, 40) * 10, a = r.pick([1, 5, 10]); return { q: `${n} ideas are tested. None of them works. The limit is ${a}%. How many false alarms do you expect?`, num: n * a / 100, tol: .06, hint: 'Number times limit.', steps: [`$${n} \\cdot ${a / 100} = ${n * a / 100}$`] }; } },
    { s: 'How many winners are real?', make: r => { const g = r.pick([5, 10, 20, 30, 50]), w = r.pick([20, 50, 60, 80, 90]), a = g * w / 100, b = (100 - g) * .05, v = a / (a + b) * 100; return { q: `${g}% of all ideas really work. The tests have a power of ${w}% and a limit of 5%. Which share of the significant results is real, in percent? One decimal.`, num: v, tol: .06, hint: 'Take 100 ideas and count.', steps: [`Real and found: $${g} \\cdot ${w / 100} = ${plain(a, 2)}$`, `False alarms: $${100 - g} \\cdot 0.05 = ${plain(b, 2)}$`, `$${plain(a, 2)}/${plain(a + b, 2)} = ${plain(v, 1)}\\%$`] }; } },
    { s: 'Missed', make: r => { const n = r.int(2, 30) * 10, w = r.pick([20, 35, 57, 80, 90]); return { q: `${n} ideas with a real effect are tested, each with a power of ${w}%. How many of them do you miss, on average?`, num: n * (100 - w) / 100, tol: .06, hint: '$\\beta = 1 - $ power', steps: [`$${n} \\cdot ${plain(1 - w / 100, 2)} = ${plain(n * (100 - w) / 100, 1)}$`] }; } },
    /* Part 4: 12-16 */
    { s: 'Cases for two averages', make: r => { const s = r.int(2, 30), d = r.pick([1, 2, 4, 5, 8]); return { q: `$\\sigma = ${s}$, and you want to see a difference of ${d}. How many cases per group do you need by the rule with 16?`, num: 16 * s * s / d / d, tol: 1, hint: '$\\frac{16\\sigma^2}{\\delta^2}$', steps: [`$16 \\cdot ${s * s} / ${d * d} = ${plain(16 * s * s / d / d, 1)}$`] }; } },
    { s: 'Cases for two shares', make: r => { const p = r.pick([5, 8, 10, 20, 30, 50]), d = r.pick([1, 2, 2.5, 4, 5]), v = 16 * p * (100 - p) / d / d; return { q: `The share is about ${p}%. You want to see a change of ${d} percentage points. How many cases per group, by the rule with 16?`, num: v, tol: 1, hint: '$\\sigma^2 = p(1 - p)$', steps: [`$16 \\cdot ${p / 100} \\cdot ${plain(1 - p / 100, 2)} = ${plain(16 * p * (100 - p) / 1e4, 3)}$`, `Divided by $${plain(d / 100, 3)}^2$: ${plain(v)}`] }; } },
    { s: 'What can this test see?', make: r => { const s = r.int(2, 30), n = r.pick([16, 25, 64, 100, 400]), v = 4 * s / root(n); return { q: `You can get ${n} cases per group. $\\sigma = ${s}$. Which effect can you find with a power of 80%, by the rule with 16? Two decimals.`, num: v, tol: .011, hint: '$\\delta = \\frac{4\\sigma}{\\sqrt{n}}$', steps: [`$4 \\cdot ${s}/${root(n)} = ${plain(v, 2)}$`] }; } },
    { s: 'How many weeks?', make: r => { const n = r.int(2, 40) * 100, w = r.pick([200, 400, 500, 800, 1000]), v = Math.ceil(2 * n / w); return { q: `You need ${fmt(n)} parcels in each of two groups. The shop sends ${w} a week. How many whole weeks does the test need?`, num: v, tol: .01, hint: 'Both groups together, rounded up.', steps: [`$2 \\cdot ${n}/${w} = ${plain(2 * n / w, 2)}$`, `Rounded up: ${v}`] }; } },
    { s: 'A smaller effect', make: r => { const n = r.int(2, 40) * 50, k = r.pick([2, 3, 4, 5]); return { q: `For an effect of ${k * 2} points you need ${fmt(n)} cases per group. How many do you need for 2 points? (Take the same variance.)`, num: n * k * k, tol: 1, hint: 'The square of the factor.', steps: [`$${n} \\cdot ${k}^2 = ${n * k * k}$`] }; } },
    /* Part 5: 17-20 */
    { s: 'At least one', make: r => { const k = r.int(2, 40), a = r.pick([.01, .05, .1]), v = (1 - (1 - a) ** k) * 100; return { q: `You make ${k} independent tests, and there is no effect anywhere. The limit is ${pc(a)}. How likely is at least one false alarm, in percent? One decimal.`, num: v, tol: .06, hint: 'One minus the chance of none.', steps: [`$1 - ${1 - a}^{${k}} = ${plain(v, 1)}\\%$`] }; } },
    { s: 'Bonferroni', make: r => { const k = r.pick([2, 4, 5, 8, 10, 20, 25, 50]), a = r.pick([5, 10, 1]); return { q: `You make ${k} tests and want at most ${a}% false alarms in total. What is the limit for each test, in percent?`, num: a / k, tol: .0006, hint: 'Divide.', steps: [`$${a}\\%/${k} = ${plain(a / k, 3)}\\%$`] }; } },
    { s: 'Is it enough?', make: r => { const k = r.pick([3, 4, 5, 8, 10, 20]), n = r.int(3, 6), p = Array.from({ length: n }, () => r.pick([.1, .2, .3, .4, .5, .6, .8, .9, 1.1, 1.5, 2, 3, 4])), v = p.filter(x => x < 5 / k - 1e-9).length; return { q: `${k} tests were made. These p-values were below 5%: ${p.join('%, ')}%. How many of them pass the limit of Bonferroni for a total of 5%?`, num: v, tol: .01, hint: `Limit: $5\\%/${k}$.`, steps: [`Limit: ${plain(5 / k, 3)}%`, `Below it: ${v}`] }; } },
    { s: 'How many by luck?', make: r => { const k = r.int(10, 60), f = Math.ceil(k * .05) + r.int(0, 3); return { q: `${k} suppliers were compared with last year, with a limit of 5%. ${f} became "significantly worse or better". How many would you expect by luck alone? Two decimals.`, num: k * .05, tol: .006, hint: 'Number of tests times 5%.', steps: [`$${k} \\cdot 0.05 = ${plain(k * .05, 2)}$`] }; } },
    /* Part 6: 21-24 */
    { s: 'z from pairs', make: r => { const n = r.pick([9, 16, 25, 36, 49, 64]), s = r.int(2, 24), d = r.int(1, 12), v = d * root(n) / s; return { q: `${n} pairs. The differences have the average ${d} and the standard deviation ${s}. What is $z$? Two decimals.`, num: v, tol: .011, hint: '$\\frac{\\bar{d}}{s_d/\\sqrt{n}}$', steps: [`$SE = ${s}/${root(n)} = ${plain(s / root(n), 3)}$`, `$z = ${plain(v, 2)}$`] }; } },
    { s: 'What pairs save', make: r => { const n = r.int(2, 40) * 10, p = r.pick([.2, .5, .6, .75, .8, .9]); return { q: `Without pairs you need ${n} cases per group. The two halves of a pair have the correlation ${p}. How many pairs do you need for the same accuracy?`, num: n * (1 - p), tol: .6, hint: 'Share $1 - \\rho$.', steps: [`$${n} \\cdot ${plain(1 - p, 2)} = ${plain(n * (1 - p), 1)}$`] }; } },
    { s: 'Customers in shops', make: r => { const k = r.pick([10, 20, 40]), m = r.pick([51, 101, 201, 501]), p = r.pick([.01, .02, .05]), v = k * m / (1 + (m - 1) * p); return { q: `${k} shops with ${m} customers each. Customers of one shop have the correlation ${p}. How many independent customers is this worth? Whole number.`, num: v, tol: .6, hint: '$\\frac{n}{1 + (m - 1)\\rho}$', steps: [`$n = ${k * m}$`, `$1 + ${m - 1} \\cdot ${p} = ${plain(1 + (m - 1) * p, 2)}$`, `$${k * m}/${plain(1 + (m - 1) * p, 2)} = ${plain(v)}$`] }; } },
    { s: 'Spread of a difference', make: r => { const s = r.int(2, 30), p = r.pick([.5, .82, .68, .28, .92, .875]), v = s * root(2 * (1 - p)); return { q: `Both measurements have $\\sigma = ${s}$ and the correlation ${p}. What is the standard deviation of their difference? Two decimals.`, num: v, tol: .011, hint: '$\\sigma\\sqrt{2(1 - \\rho)}$', steps: [`$2 \\cdot ${plain(1 - p, 3)} = ${plain(2 * (1 - p), 3)}$, root ${plain(root(2 * (1 - p)), 3)}`, `Times ${s}: ${plain(v, 2)}`] }; } },
    /* Part 7: 25-29 */
    { s: 'From when does it pay?', make: r => { const c = r.int(1, 20), d = c * r.pick([10, 20, 25, 40, 50, 100]); return { q: `A new packaging costs ${c} more per parcel. A damage costs ${d}. How many damages per 100 parcels must it avoid, so that it pays?`, num: c / d * 100, tol: .01, hint: 'Extra cost divided by the cost of a damage.', steps: [`$${c}/${d} = ${plain(c / d * 100, 1)}\\%$`] }; } },
    { s: 'Gain per year', make: r => { const c = r.int(1, 10), d = r.int(5, 40) * 20, e = r.int(2, 40) / 10, n = r.int(2, 30) * 10, v = (e / 100 * d - c) * n; return { q: `The change avoids ${e} damages per 100 parcels. A damage costs ${d} thousand, the change ${c} thousand per parcel. There are ${n} thousand parcels a year. What is the gain in million? (Negative: loss.) One decimal.`, num: v, tol: .06, hint: 'Per parcel first, then times the number.', steps: [`Per parcel: $${e / 100} \\cdot ${d} - ${c} = ${plain(e / 100 * d - c, 2)}$ thousand`, `Times ${n} thousand: ${plain(v, 1)} million`] }; } },
    { s: 'Chance that it pays', make: r => { const [z, p] = r.pick([[0, 50], [.5, 69], [1, 84], [1.5, 93], [2, 98], [-.5, 31], [-1, 16]]), se = r.int(1, 10) / 10, b = r.int(5, 20) / 10, e = +(b + z * se).toFixed(3); return { q: `The estimated effect is ${plain(e, 2)} points with the standard error ${se}. It pays from ${b} points on. Read the bell around the estimate as your belief. How likely does it pay, in percent? ($\\Phi(${Math.abs(z)}) = ${z < 0 ? 100 - p : p}\\%$)`, num: p, tol: .6, hint: 'How many standard errors is the estimate above the limit?', steps: [`$(${plain(e, 2)} - ${b})/${se} = ${plain(z, 1)}$`, `Chance: ${p}%`] }; } },
    { s: 'Tiny, but significant?', make: r => { const n = r.pick([100, 400, 900, 2500, 10000]), d = r.int(1, 9) / 100, se = root(2 * .25 / (n * 1000)) * 100, v = d / se; return { q: `${fmt(n)} thousand visitors in each group. 50% buy in one group, and ${plain(50 + d, 2)}% in the other. What is $z$? ($\\sigma^2 = 0.25$) Two decimals.`, num: v, tol: .011, hint: '$SE = \\sqrt{2 \\cdot 0.25/n}$', steps: [`$SE = ${plain(se, 4)}$ points`, `$${d}/${plain(se, 4)} = ${plain(v, 2)}$`] }; } },
    { s: 'What the control group costs', make: r => { const n = r.int(2, 40) * 10, g = r.int(1, 9), s = r.pick([5, 10, 20]); return { q: `${n} thousand parcels a year get a change that brings ${g} thousand VND per parcel. You keep ${s}% without the change, as a control group. How many million VND a year does this group cost?`, num: n * g * s / 100, tol: .02, hint: 'Gain that you give up.', steps: [`$${n} \\cdot ${s / 100} = ${n * s / 100}$ thousand parcels`, `Times ${g}: ${n * g * s / 100} million`] }; } }],
  quiz: [
    { q: 'What does the null hypothesis say?', opts: [['There is no effect, and the difference is only chance', 'The view of the skeptic.'], ['The new idea is better', 'This is what you hope to show.'], ['The data are wrong', 'It says nothing about errors in the data.']] },
    { q: 'A difference of 9 has the standard error 3. What is $z$?', num: 3, tol: .01, hint: '$9/3$', why: '3. The p-value is about 0.3%.' },
    { q: 'What is a p-value?', opts: [['The chance of such a large difference, if there is no effect', 'A statement about the data, not about the idea.'], ['The chance that the idea is wrong', 'The most common mistake.'], ['The size of the effect', 'Look at the interval for this.']] },
    { q: 'What is the power of a test?', opts: [['The chance to find an effect that is really there', 'It depends on the effect, the spread and the number of cases.'], ['The chance of a false alarm', 'This is $\\alpha$.'], ['The number of cases', 'It only helps to raise the power.']] },
    { q: '$\\sigma = 6$, smallest interesting effect 2. How many cases per group by the rule with 16?', num: 144, tol: .5, hint: '$16 \\cdot 36/4$', why: '144.' },
    { q: 'A small test was significant and showed a huge effect. What do you expect from a repetition?', opts: [['A smaller effect', 'Only lucky results pass a weak test.'], ['The same effect', 'It was selected because it was large.'], ['No effect at all', 'Possible, but not necessarily.']] },
    { q: 'You make 14 tests without any effect, limit 5%. How likely is at least one false alarm, in percent? Whole number.', num: 51, tol: .6, hint: '$1 - 0.95^{14}$', why: '51%. More likely than not.' },
    { q: 'Why should you not stop a test at the first significant look?', opts: [['With many looks, chance passes the limit much more often than in 5% of the tests', 'With 50 looks it was 31%.'], ['Because it is impolite', 'It is a question of numbers.'], ['Because the p-value is always wrong', 'It is right for one planned look.']] },
    { q: 'What does the lot do in a test?', opts: [['It makes both groups alike in everything except the treatment', 'Also in things that nobody has thought of.'], ['It makes the groups equally large', 'You can have this without a lot.'], ['It makes the effect larger', 'It makes the comparison fair.']] },
    { q: 'Without pairs you need 200 cases per group. With pairs, $\\rho = 0.8$. How many pairs?', num: 40, tol: .5, hint: '$200 \\cdot 0.2$', why: '40.' },
    { q: 'Six warehouses work with a new method and six without, with 10,000 orders each. What are the cases of this test?', opts: [['The 12 warehouses', 'The lot decided about them.'], ['The 120,000 orders', 'Orders of one warehouse belong together.'], ['The two methods', 'These are the treatments.']] },
    { q: 'A result is significant. What do you ask next?', opts: [['How large is the effect, and does it pay?', 'Not zero is not enough.'], ['Nothing, the question is answered', 'Only the question "is it zero?" is answered.'], ['Can we get a smaller p-value?', 'This would not tell you more about the money.']] },
    { q: 'A change costs 4 per parcel and avoids damages of 200 each. From how many percentage points on does it pay?', num: 2, tol: .01, hint: '$4/200$', why: '2 points.' }],
  handoff: ['s9', 'You can now tell progress from luck. Back to the supply chain, and to a question that has puzzled companies for a hundred years: the customers buy almost the same every week, so why does the factory work like mad in one month and stand still in the next?'],
  figs: {
    perm(b) { figure(b, 'What luck can do', 'Difference of the averages after mixing the names of the airlines.'); let v = shuffles(300, 5), s = 6; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 270, w => { const F = frame(w, 270, [-24, 24, [-20, -10, 0, 10, 20], 'United minus American, minutes'], [0, .2, [0, .1, .2], 'share', x => pc(x)]), k = 48, c = Array(k).fill(0); v.forEach(x => { const i = Math.floor(x + 24); if (i >= 0 && i < k) c[i]++; }); return F.grid + c.map((n, i) => `<rect data-k="b${i}" x="${(F.X(i - 24) + .5).toFixed(1)}" y="${F.Y(Math.min(.2, n / v.length)).toFixed(1)}" width="${(F.X(1) - F.X(0) - 1).toFixed(1)}" height="${(F.Y(0) - F.Y(Math.min(.2, n / v.length))).toFixed(1)}" fill="var(--teal)" opacity=".7"/>`).join('') + `<path d="M${F.X(OBS)} 22V${F.Y(0)}" stroke="var(--hot)" stroke-width="3.5"/><text class="b" x="${F.X(OBS) - 8}" y="38" text-anchor="end">real: ${fmt(OBS, 1)}</text>`; }, 'Permutation distribution'), go = () => { draw(); const k = v.filter(x => Math.abs(x) >= OBS).length; say.innerHTML = `${fmt(v.length)} rounds. The largest difference by luck: <b>${fmt(Math.max(...v.map(Math.abs)), 1)}</b> minutes. As large as the real one: ${k} times.`; }, bt = (t, n, g) => { const x = el(`<button type="button"${g ? ' class="go"' : ''}>${t}</button>`); x.onclick = () => { v = v.concat(shuffles(n, s++)); go(); }; return x; }; controls(b, bt('Mix 1,000 times', 1000, 1), bt('Once', 1)); b.append(say); go(); },
    power(b) { figure(b, 'Two bells and a limit', 'Observed difference in points. Old packaging: 6% damaged.'); let n = 2000, d = 1.5; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 280, w => { const s = SE0(n) * 100, top = phi(0) / s, F = frame(w, 280, [-3, 5, [-2, -1, 0, 1, 2, 3, 4], 'observed difference in points'], [0, top * 1.1, [], '']), L = 1.96 * s, a = x => phi(x / s) / s, z = x => phi((x - d) / s) / s; return F.grid + `<path d="${F.curve(z, L, 5, 200)}L${F.X(5)} ${F.Y(0)}L${F.X(L)} ${F.Y(0)}Z" fill="var(--teal)" opacity=".45"/><path d="${F.curve(a, L, 5, 200)}L${F.X(5)} ${F.Y(0)}L${F.X(L)} ${F.Y(0)}Z" fill="var(--hot)" opacity=".6"/><path d="${F.curve(a, -3, 5, 300)}" fill="none" stroke="var(--hot)" stroke-width="3"/><path d="${F.curve(z, -3, 5, 300)}" fill="none" stroke="var(--teal)" stroke-width="3"/><path data-k="l" d="M${F.X(L)} 22V${F.Y(0)}" stroke="var(--ink)" stroke-width="2" stroke-dasharray="5 4"/>`; }, 'Distributions with and without an effect'), go = () => { draw(); say.innerHTML = `Limit: ${fmt(1.96 * SE0(n) * 100, 2)} points. The test finds this effect in <b>${pc(POW(n, d / 100))}</b> of the cases, and misses it in ${pc(1 - POW(n, d / 100))}.`; }; b.append(legend([['No effect', 'var(--hot)'], ['Real effect', 'var(--teal)']])); controls(b, range('Parcels per group', { min: 250, max: 8000, step: 250, value: n, show: v => fmt(v) }, v => { n = v; go(); }), range('True effect', { min: 0, max: 3, step: .1, value: d, show: v => fmt(v, 1) + ' points' }, v => { d = v; go(); })); b.append(say); go(); },
    twenty(b) { figure(b, 'Twenty cities, no effect', 'The p-value of each city. The packaging makes no difference anywhere.'); let s = 1, rounds = 0, hit = 0, P = []; const say = el('<p class="say" role="status"></p>'), run = () => { const r = Model.rng(s * 91 + 2); P = Array.from({ length: 20 }, () => 2 * (1 - PHI(Math.abs(nz(r))))); rounds++; hit += P.some(p => p < .05); }; run(); const draw = plot(b, 230, w => { const F = frame(w, 230, [0, 21, [1, 5, 10, 15, 20], 'city'], [0, 1, [0, .25, .5, .75, 1], 'p-value', x => pc(x)]); return F.grid + `<path d="M${F.X(0)} ${F.Y(.05)}H${F.X(21)}" stroke="var(--hot)" stroke-width="2" stroke-dasharray="6 4"/>` + P.map((p, i) => `<circle data-k="c${i}" cx="${F.X(i + 1)}" cy="${F.Y(p)}" r="${p < .05 ? 8 : 5}" fill="var(--${p < .05 ? 'hot' : 'teal'})"/>`).join(''); }, 'p-values of twenty tests'), go = () => { draw(); const k = P.filter(p => p < .05).length; say.innerHTML = `${k ? `<b>${k} "discover${k > 1 ? 'ies' : 'y'}"</b>, all of them luck.` : 'Nothing found this time.'} At least one false alarm in ${hit} of ${rounds} round${rounds > 1 ? 's' : ''}.`; }, bt = (t, n, g) => { const x = el(`<button type="button"${g ? ' class="go"' : ''}>${t}</button>`); x.onclick = () => { for (let i = 0; i < n; i++) { s++; run(); } go(); }; return x; }; controls(b, bt('Another month', 1, 1), bt('100 months', 100)); b.append(say); go(); },
    peek(b) { figure(b, 'Eight tests without any effect', 'z during the test. Red: it passed the limit at least once.'); let s = 2, T = [], tot = 0, bad = 0; const say = el('<p class="say" role="status"></p>'), run = () => { const r = Model.rng(s * 57 + 11); T = Array.from({ length: 8 }, () => { let c = 0; return Array.from({ length: 100 }, (_, i) => { c += nz(r); return c / root(i + 1); }); }); }, hit = z => z.some((v, i) => i >= 4 && i % 2 === 1 && Math.abs(v) > 1.96); run(); const draw = plot(b, 280, w => { const F = frame(w, 280, [0, 5000, [0, 1000, 2000, 3000, 4000, 5000], 'parcels per group'], [-4, 4, [-4, -2, 0, 2, 4], 'z']); return F.grid + `<rect x="${F.X(0)}" y="${F.Y(1.96)}" width="${F.X(5000) - F.X(0)}" height="${F.Y(-1.96) - F.Y(1.96)}" fill="var(--teal)" opacity=".1"/>` + T.map(z => `<path d="${line(z.map((v, i) => [F.X((i + 1) * 50), F.Y(Math.max(-4, Math.min(4, v)))]))}" fill="none" stroke="var(--${hit(z) ? 'hot' : 'soft'})" stroke-width="${hit(z) ? 2.2 : 1.3}" opacity="${hit(z) ? .95 : .6}"/>`).join(''); }, 'Running z values', true), go = () => { draw(); const k = T.filter(hit).length, e = T.filter(z => Math.abs(z[99]) > 1.96).length; tot += 8; bad += k; say.innerHTML = `<b>${k} of 8</b> were outside the band at one of 48 looks. At the planned end only ${e}. In all rounds: ${pc(bad / tot)} of ${tot}.`; }, bt = el('<button type="button" class="go">Eight new tests</button>'); bt.onclick = () => { s++; run(); go(); }; controls(b, bt); b.append(say); go(); },
    pairs(b) { figure(b, 'Thirty days, two airlines', 'Average delay per day in June 2013. Each line is one day.'); let m = 'p'; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 290, w => m === 'p' ? (() => { const F = frame(w, 290, [0, 31, [1, 10, 20, 30], 'day'], [-45, 180, [0, 50, 100, 150], 'minutes late']); return F.grid + DAYS.map(([a, u], i) => `<path d="M${F.X(i + 1)} ${F.Y(a)}V${F.Y(u)}" stroke="var(--${u > a ? 'hot' : 'teal'})" stroke-width="2.5" opacity=".55"/><circle cx="${F.X(i + 1)}" cy="${F.Y(a)}" r="4.5" fill="var(--teal)"/><circle cx="${F.X(i + 1)}" cy="${F.Y(u)}" r="4.5" fill="var(--hot)"/>`).join(''); })() : (() => { const F = frame(w, 290, [0, 31, [1, 10, 20, 30], 'day'], [-45, 180, [0, 50, 100, 150], 'United minus American']); return F.grid + DD.map((d, i) => `<rect x="${F.X(i + .65)}" y="${Math.min(F.Y(d), F.Y(0))}" width="${F.X(1) - F.X(.3)}" height="${Math.abs(F.Y(d) - F.Y(0))}" fill="var(--${d > 0 ? 'hot' : 'teal'})" opacity=".75"/>`).join('') + `<path d="M${F.X(0)} ${F.Y(DM)}H${F.X(31)}" stroke="var(--ink)" stroke-width="2" stroke-dasharray="5 4"/>`; })(), 'Daily averages of two airlines', true), go = () => { draw(); say.innerHTML = m === 'p' ? 'The days differ much more than the airlines. On the bad days, both are late.' : `United was later on <b>${DD.filter(x => x > 0).length} of 30 days</b>. Average difference ${fmt(DM, 1)} minutes, standard error ${fmt(DSE, 1)}.`; }; b.append(legend([['American', 'var(--teal)'], ['United', 'var(--hot)']])); controls(b, seg('Show', [['p', 'Both airlines'], ['d', 'Differences']], 'p', v => { m = v; go(); })); b.append(say); go(); }
  } };
}
