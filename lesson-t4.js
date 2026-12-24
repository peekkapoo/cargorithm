/* T4: basic probability. Data: real flights (store-t3.js), otherwise small worlds that can be counted. Python is known from D1 and D2. */
{ const R = String.raw,
  { rows: FL } = Chicago,
  { sum } = Stat,
  plain = (x, d = 0) => fmt(x, d).replace(/,/g, '').replace('−', '-'),
  pc = (x, d = 0) => fmt(x * 100, d) + '%',
  bad = r => r.delay === null || r.delay > 60,
  cnt = f => FL.filter(f).length,
  N = FL.length,
  E_ = r => r.hour >= 17,
  LE = cnt(r => bad(r) && E_(r)),
  LD = cnt(r => bad(r) && !E_(r)),
  EV = cnt(E_),
  LA = LE + LD,
  C_ = (n, k) => { if (k < 0 || k > n) return 0; let v = 1; for (let i = 1; i <= k; i++) v = v * (n - k + i) / i; return Math.round(v); },
  IMP = `import pandas as pd\n\nflights = pd.read_csv("chicago.csv")\n`,
  post = (p, h, f) => p * h / (p * h + (1 - p) * f),
  PB = LA / FL.length,
  NEXT = (() => { const t = [0, 0, 0, 0]; FL.forEach((r, i) => { const p = FL[i - 1]; if (p && p.day === r.day) t[(bad(p) ? 0 : 2) + (bad(r) ? 0 : 1)]++; }); return t; })(),
  acc = (N, d, n) => { let v = 1; for (let i = 0; i < n; i++) v *= Math.max(0, N - d - i) / (N - i); return v; },
  need = (N, d, g) => { let n = 1; while (1 - acc(N, d, n) < g) n++; return n; },
  S0 = { s: .04, a: .8, b: .02 },
  marg = ({ s, a, b }) => s * a + (1 - s) * b,
  both = ({ s, a, b }) => s * a * a + (1 - s) * b * b,
  WK = 50,
  STOP = 40,
  loss = p => WK * STOP * p,
  NEAR = 20,
  FAR = 45,
  PF = .08,
  LR = .95 / .04,
  o1 = 1 / 99,
  od = (k, o = o1) => { const v = o * LR ** k; return v / (1 + v); };
Lessons.t4 = { code: 'T4', title: 'Basic probability', cpim: null, lead: 'An alarm rings, a supplier fails, a flight is late. You cannot know it in advance. But you can say how likely it is, change your mind correctly when news arrives, and find out from which chance on it is right to act.', strands: [],
  days: [['Counting what can happen', ['pallet', 'chance', 'count', 'union', 'drill1'], 60, 'You will find the chance that an inspection misses two damaged boxes, first by trying and then by counting.'],
    ['When you know something more', ['given', 'times', 'indep', 'chain', 'drill2'], 65, 'You will see how one piece of information changes a probability, and when it changes nothing.'],
    ['How many boxes must you open?', ['lot', 'curve', 'layer', 'drill4'], 60, 'You will derive the formula behind acceptance sampling, and see why "check 10%" is a bad rule.'],
    ['The alarm rings', ['total', 'bayes', 'formula', 'code', 'limits', 'drill3'], 75, 'You will answer the question that people get wrong most often: the alarm rings, so is the box really damaged?'],
    ['When should you act?', ['odds', 'again', 'act', 'drill6'], 55, 'You will combine several pieces of evidence, and derive from which probability on you should act.'],
    ['Two suppliers, one storm', ['multiply', 'common', 'proofdata', 'secondsource', 'drill5'], 60, 'You will find out what a backup is worth when both can fail for the same reason.'],
    ['Few data', ['zero', 'points', 'rank', 'prior', 'drill7'], 60, 'You will judge a new supplier after a few deliveries, without being fooled by small numbers.']],
  sections: [
  /* ================= Part 1: Counting what can happen ================= */
  { id: 'pallet', lens: 'sc', title: 'Two bad boxes in ten', html: R`
<p>A pallet has 10 boxes. Two of them are damaged, but from the outside you cannot see it. The inspector has time to open two boxes, chosen at random. If both are fine, the pallet is accepted.</p>
<p>What is the chance that he accepts the pallet and misses the problem? Write down a guess before you go on. Then let him do it many times.</p>
<div data-fig="draws"></div>
<p>After ten tries the share jumps around. After some hundreds it becomes calm, near 62%. So this inspection misses the damage more often than it finds it. Most people guess far too low.</p>
<p>This is one meaning of the word [[probability::A number from 0 to 1 that says how likely an event is. In the long run, it is the share of cases in which the event happens]]: <b>the share of cases in the long run</b>. {{obs}} But you do not want to open pallets for hundreds of days. Today you will find the same number by counting, exactly and in two lines.</p>
<div data-ask="0"></div>` },
  { id: 'chance', lens: 'math', title: 'Outcomes and events', html: R`
<p>Three words are enough to begin.</p>
<div class="scroll"><table class="terms"><tbody>
<tr><td>Outcome</td><td>One complete result of the experiment. Here: the two boxes that were opened, for example box 3 and box 8</td></tr>
<tr><td>Sample space</td><td>The set of all possible outcomes. In letters: $\Omega$ (omega)</td></tr>
<tr><td>Event</td><td>A set of outcomes that you are interested in. Here: all pairs without a damaged box. In letters: $A$, $B$, …</td></tr></tbody></table></div>
<p>If all outcomes are equally likely, a probability is a share of a count. You know the notation from T1: $|A|$ is the size of the set $A$.</p>
$$P(A) = \frac{|A|}{|\Omega|}$$
<p>Three facts follow at once. A probability is never below 0 and never above 1. The whole sample space has the probability 1. And what is not in $A$ is in the [[complement::All outcomes that do not belong to the event. Written as "not A"]] "not $A$":</p>
$$P(\text{not } A) = 1 - P(A)$$
<p>This last rule looks trivial, and it saves more work than any other. When you hear "at least one", think of the opposite, "none".</p>
<p><b>Careful with "equally likely".</b> A flight is late or not late. These are two outcomes, but the chance is not 50%. Boxes chosen at random are equally likely. Business events usually are not, and then you need data.</p>
<div data-ask="1"></div>` },
  { id: 'count', lens: 'math', title: 'Count without a list', html: R`
<p>How many pairs can the inspector open? Choose the first box: 10 ways. For each of them, choose the second: 9 ways. This is the [[multiplication principle::If a first choice has m ways and each of them leaves n ways for the second choice, there are m times n ways together]]. Together there are $10 \times 9 = 90$ ways.</p>
<p>But "first 3, then 8" and "first 8, then 3" are the same two boxes. Each pair was counted twice, so there are $90/2 = 45$ pairs.</p>
<p>In general, choose $k$ things from $n$ when the order does not matter. With the order there are $n(n-1)\cdots(n-k+1)$ ways. The same $k$ things can be arranged in $k! = k(k-1)\cdots 1$ orders ("k factorial"). So divide:</p>
$$\binom{n}{k} = \frac{n(n-1)\cdots(n-k+1)}{k!} \qquad\qquad \binom{10}{2} = \frac{10 \cdot 9}{2 \cdot 1} = 45$$
<p>Say "n choose k". Now finish the pallet. There are 8 good boxes, so $\binom{8}{2} = 28$ pairs contain no damaged box:</p>
$$P(\text{both good}) = \frac{28}{45} = 62.2\%$$
<p>These numbers grow very fast. A driver with 10 stops can visit them in $10! = 3{,}628{,}800$ orders. With 20 stops there are more than $2 \times 10^{18}$. A computer that tests a billion orders per second needs 77 years. This is why vehicle routing (R7) needs better ideas than trying everything.</p>
<div data-ask="2"></div>` },
  { id: 'union', lens: 'math', title: 'This or that', html: R`
<p>Of 200 deliveries, 30 were late, 20 were damaged, and 8 were late <b>and</b> damaged. What is the chance that a delivery had a problem, late or damaged?</p>
<p>If you add 30 and 20, you count the 8 twice. So take them away once:</p>
$$P(A \cup B) = P(A) + P(B) - P(A \cap B) = \frac{30 + 20 - 8}{200} = 21\%$$
<p>$A \cup B$ is "A or B or both". $A \cap B$ is "A and B". Draw it as a table, and every question becomes a look at the right cell:</p>
<div class="scroll"><table><thead><tr><th></th><th>Damaged</th><th>Not damaged</th><th>Sum</th></tr></thead><tbody><tr><td>Late</td><td>8</td><td>22</td><td>30</td></tr><tr><td>On time</td><td>12</td><td>158</td><td>170</td></tr><tr><td>Sum</td><td>20</td><td>180</td><td>200</td></tr></tbody></table></div>
<p>Check with the complement: only the 158 deliveries had no problem, so $1 - 158/200 = 21\%$.</p>
<p>If two events can never happen together, they are [[mutually exclusive::Two events that cannot both happen. Their probabilities may simply be added]]. Then the last part is zero, and you may simply add.</p>
<div data-ask="3"></div>` },
  { id: 'drill1', lens: 'math', title: 'Practice: counting', html: R`<div data-drills="0-5"></div>` },
  /* ================= Part 2: When you know something more ================= */
  { id: 'given', lens: 'data', title: 'What if it is evening?', html: R`
<p>A pallet with ten boxes can be counted. Most events in business cannot, so you count what has happened. Back to the ${N} flights from New York to Chicago in June 2013. {{nyc}} Call a flight <b>bad</b> if it arrived more than 60 minutes late, or never arrived. That happened to ${LA} flights, so the chance is ${LA}/${N} = ${pc(LA / N)}.</p>
<p>Now you learn that your parcel is on a flight that leaves at 17:00 or later. Is it still ${pc(LA / N)}?</p>
<div data-fig="given"></div>
<p>New information makes the world smaller. All other flights leave the table, and you count only inside the row "evening". This is a [[conditional probability::The probability of an event when you already know that another event has happened]], written with a vertical line. Say "the probability of bad, <b>given</b> evening":</p>
$$P(\text{bad} \mid \text{evening}) = \frac{${LE}}{${EV}} = ${plain(LE / EV * 100, 0)}\%$$
<p>Divide the top and the bottom by all ${N} flights, and you have the general definition:</p>
$$P(A \mid B) = \frac{P(A \cap B)}{P(B)}$$
<p>Read the line with care. $P(\text{bad} \mid \text{evening})$ asks: of the evening flights, how many are bad? $P(\text{evening} \mid \text{bad})$ asks: of the bad flights, how many leave in the evening? That is ${LE}/${LA} = ${pc(LE / LA)}. <b>The same cell on top, but another row or column below.</b></p>
<div data-ask="4"></div>` },
  { id: 'times', lens: 'math', title: 'One after the other', html: R`
<p>Multiply the definition by $P(B)$, and you get a rule for "both":</p>
$$P(A \cap B) = P(B) \cdot P(A \mid B)$$
<p>Use it for the pallet. The first box is good in 8 of 10 cases. If it was good, 9 boxes are left, and 7 of them are good:</p>
$$P(\text{both good}) = \frac{8}{10} \cdot \frac{7}{9} = \frac{56}{90} = 62.2\%$$
<p>The same answer as with counting, and now you can continue the chain for a third and a fourth box:</p>
$$P(\text{four good}) = \frac{8}{10} \cdot \frac{7}{9} \cdot \frac{6}{8} \cdot \frac{5}{7} = \frac{1}{3}$$
<p>So even with four open boxes, one bad pallet in three is accepted. Part 3 goes on from here.</p>
<p>A [[tree::A picture of steps one after the other. Along a path you multiply, over different paths you add]] shows such steps. <b>Along a path, multiply. Over different paths, add.</b></p>
<div data-ask="5"></div>` },
  { id: 'indep', lens: 'math', title: 'When knowing it changes nothing', html: R`
<p>Two events are [[independent::Knowing that one event happened does not change the probability of the other]] if knowing one does not change the probability of the other: $P(A \mid B) = P(A)$. Then the rule for "both" becomes very simple:</p>
$$P(A \cap B) = P(A) \cdot P(B)$$
<p>In S2 you used this for complete orders. If each line of an order is in stock with 98%, <b>independent of the others</b>, then ten lines are all in stock with $0.98^{10} = 82\%$.</p>
<p>Combine it with the complement, and you get the most useful line of this part. The chance that something happens <b>at least once</b> in $n$ independent tries is</p>
$$1 - (1 - p)^n$$
<p>A container is lost with a chance of 1 in 1,000. That sounds safe. If you ship 700 containers a year, the chance to lose at least one is $1 - 0.999^{700} = 50\%$. Rare things happen to those who try often.</p>
<div class="key"><p><b>Independence is an assumption, and you have to defend it.</b> For the flights it is false. If one flight is bad, the next flight of the same day is bad with 47%, and not with 18%. Part 6 shows what this does to a company with two suppliers.</p></div>
<div data-ask="6"></div>` },
  { id: 'chain', lens: 'sc', title: 'Chains and backups', html: R`
<p>There are only two basic ways to connect things that can fail.</p>
<p><b>In a row.</b> A product passes a supplier, a port and a warehouse, and <b>all</b> must work. Multiply the chances that they work: $0.95 \times 0.97 \times 0.98 = 90.3\%$. A chain is always weaker than its weakest link.</p>
<p><b>Side by side.</b> You have two suppliers, and <b>one</b> is enough. The system fails only if both fail. Multiply the chances that they fail: $0.05 \times 0.05 = 0.25\%$, so it works with 99.75%.</p>
<div data-fig="chain"></div>
<p>Try it. Three more steps in a row hurt more than you expect. One backup helps more than you expect. But look at the small print: both formulas are true only if the parts fail <b>independently</b>.</p>
<div data-ask="7"></div>` },
  { id: 'drill2', lens: 'math', title: 'Practice: two events', html: R`<div data-drills="5-12"></div>` },
  /* ================= Part 3: How many boxes must you open? ================= */
  { id: 'lot', lens: 'math', title: 'The chance to miss it', html: R`
<p>You can now solve the problem of the inspector for every size. A delivery has $N$ boxes, and $d$ of them are damaged. You open $n$ boxes at random, and accept the delivery if all of them are good. What is the chance that you accept?</p>
<p>There are two ways, and you know both. Count: all choices of $n$ good boxes, divided by all choices. Or multiply along the path: the first box is good, then the second, and so on.</p>
$$P(\text{accept}) = \frac{\binom{N - d}{n}}{\binom{N}{n}} = \frac{N - d}{N} \cdot \frac{N - d - 1}{N - 1} \cdots \frac{N - d - n + 1}{N - n + 1}$$
<p>Both are equal: write out the two "n choose k", and the $n!$ cancels. The product is better for a computer, because the factorials would be gigantic.</p>
<p><b>A simpler version.</b> If the delivery is large and you open only a few boxes, each factor is almost $1 - \frac{d}{N}$. With the share of damaged boxes $p = \frac{d}{N}$:</p>
$$P(\text{accept}) \approx (1 - p)^n$$
<p>This is the formula of independent tries from Part 2. Every real factor is a little smaller, because each good box that you take leaves fewer good ones behind. So the approximation is always a little too large, and you are on the safe side. For $N = 1000$, $d = 50$ and $n = 20$ the exact value is ${pc(acc(1000, 50, 20), 1)}, and the approximation says ${pc(.95 ** 20, 1)}.</p>
<div data-ask="12"></div>` },
  { id: 'curve', lens: 'sc', title: 'Why "check 10%" is a bad rule', html: R`
<p>Many companies say: open 10% of the boxes. It sounds fair. Look at two deliveries, both with 4% damaged boxes.</p>
<div class="scroll"><table><thead><tr><th>Delivery</th><th>Damaged</th><th>You open 10%</th><th>Accepted by mistake</th></tr></thead><tbody><tr><td>50 boxes</td><td>2</td><td>5</td><td>${pc(acc(50, 2, 5))}</td></tr><tr><td>1,000 boxes</td><td>40</td><td>100</td><td>${pc(acc(1000, 40, 100), 1)}</td></tr></tbody></table></div>
<p>The same rule and the same quality, but the small delivery passes almost always, and the large one almost never. Now open 50 boxes of each delivery, whatever its size is, and look at the curve.</p>
<div data-fig="oc"></div>
<p>The size of the delivery hardly matters, as long as it is much larger than the sample. <b>What protects you is the number of boxes that you open, and not the percentage.</b> A cook tastes one spoon of soup, whether the pot is small or large, if the soup is well mixed.</p>
<h3>How many do you need?</h3>
<p>You want to find at least one damaged box with a chance of 95%, if 5% are damaged. Solve $(1 - 0.05)^n \le 0.05$ with the logarithm from T2:</p>
$$n \ge \frac{\ln 0.05}{\ln 0.95} = 58.4 \quad\Rightarrow\quad 59 \text{ boxes}$$
<p>Notice what this plan does <b>not</b> promise. If only 1% are damaged, the 59 boxes miss it with 55%. No sample can prove that a delivery is perfect. You choose which quality you want to catch, and how sure you want to be.</p>
<div data-ask="13"></div>` },
  { id: 'layer', lens: 'tech', title: 'When the soup is not mixed', html: R`
<p>All of this needs one thing: each box has the same chance to be chosen. In a real warehouse, the inspector opens the boxes that he can reach.</p>
<p>Take 1,000 boxes on 20 pallets of 50. Water has damaged 50 boxes. Compare two stories: the damage is spread at random, or one whole pallet stood in the rain. And compare three ways to choose 20 boxes. Think about each case before you run the program.</p>
<div data-run="2"></div>
<ul><li><b>20 boxes at random</b> from everywhere: you miss the damage with about 36%, in both stories. Random choice does not care how the damage is spread.</li>
<li><b>20 boxes from one pallet</b>: if the damage is on one pallet, you miss it with 95%. You have opened 20 boxes, but you have asked only one question. This is the thunderstorm from T3 again.</li>
<li><b>One box from each pallet</b>: if one whole pallet is wet, you find it <b>always</b>. If the damage is spread, this plan is as good as the random one.</li></ul>
<p>So the third plan is never worse, and sometimes perfect. It uses what you know about the world: boxes on the same pallet share the same fate. This is called [[stratified sampling::Divide everything into groups first, then take some from each group]].</p>
<div data-essay="0"></div>` },
  { id: 'drill4', lens: 'math', title: 'Practice: inspection', html: R`<div data-drills="12-14"></div>` },
  /* ================= Part 4: The alarm rings ================= */
  { id: 'total', lens: 'math', title: 'Add over all the ways', html: R`
<p>So far you went from the cause to the result: so many damaged boxes, so what will the inspector find? Now go the other way, from the result back to the cause. The first step is to collect all the ways that lead to a result. A factory buys the same part from three suppliers. How many of all parts are faulty?</p>
<div class="scroll"><table><thead><tr><th>Supplier</th><th>Share of the parts</th><th>Faulty</th><th>Both together</th></tr></thead><tbody><tr><td>A</td><td>50%</td><td>1%</td><td>$0.5 \times 0.01 = 0.5\%$</td></tr><tr><td>B</td><td>30%</td><td>2%</td><td>$0.3 \times 0.02 = 0.6\%$</td></tr><tr><td>C</td><td>20%</td><td>6%</td><td>$0.2 \times 0.06 = 1.2\%$</td></tr><tr><td><b>All</b></td><td>100%</td><td></td><td><b>2.3%</b></td></tr></tbody></table></div>
<p>Each part comes from exactly one supplier. So multiply along each path and add over the paths. This is the [[law of total probability::Split an event over all possible cases, multiply along each case, and add]]:</p>
$$P(F) = \sum_i P(S_i) \cdot P(F \mid S_i)$$
<p>It is a weighted average of the rates, like the late flights of the two airlines in D2. The weights are the shares $P(S_i)$, and they add up to 1.</p>
<p>Now a faulty part lies on your table. Which supplier made it? Look at the last column. Of the 2.3% faulty parts, 1.2% come from C. So the chance is $1.2/2.3 = 52\%$. Supplier C makes only a fifth of the parts, and more than half of the faulty ones. You have just used the most famous formula of probability without knowing its name.</p>
<div data-ask="8"></div>` },
  { id: 'bayes', lens: 'sc', title: 'The alarm rings', html: R`
<p>A camera checks every box on a belt. <b>1% of the boxes are damaged.</b> The camera is good: it gives an alarm for 95% of the damaged boxes. For a good box, it gives a false alarm in only 4% of the cases.</p>
<p>The alarm rings. What is the chance that this box is really damaged? Write down your guess.</p>
<div data-fig="camera"></div>
<p>Count 1,000 boxes. 10 are damaged, and about 9.5 of them give an alarm. 990 are good, and 4% of them, about 40, give an alarm too. So the alarm rings about 49 times, and only 9.5 of these boxes are damaged:</p>
$$\frac{9.5}{9.5 + 39.6} = 19\%$$
<p>Four of five alarms are false, although the camera is right in 96% of all cases. The reason is the [[base rate::How common something is before you know anything about the single case]]. Good boxes are so common that even a small share of them is a large number.</p>
<p>If you guessed 95%, you are in good company. In a famous experiment, students solved 16% of such problems when they saw percentages, and 46% when they saw numbers of cases. {{gig}} So here is the best advice of this lesson: <b>do not calculate with percentages, count 1,000 cases.</b></p>
<div data-ask="9"></div>` },
  { id: 'formula', lens: 'math', title: "Bayes' formula", html: R`
<p>Now in letters. Write the rule for "both" in two ways:</p>
$$P(D) \cdot P(A \mid D) = P(D \cap A) = P(A) \cdot P(D \mid A)$$
<p>Divide by $P(A)$. This turns the condition around:</p>
$$\boxed{\; P(D \mid A) = \frac{P(D) \cdot P(A \mid D)}{P(A)} \;}$$
<p>and the bottom comes from the law of total probability: $P(A) = P(D)P(A \mid D) + P(\text{not } D)P(A \mid \text{not } D)$.</p>
<div class="scroll"><table class="work"><tbody><tr><td>[[prior::What you believe before the new information]] $P(D)$</td><td>What you know before the alarm: 1%</td></tr><tr><td>Likelihood $P(A \mid D)$</td><td>How well the alarm fits a damaged box: 95%</td></tr><tr><td>[[posterior::What you should believe after the new information]] $P(D \mid A)$</td><td>What you should believe after the alarm: 19%</td></tr></tbody></table></div>
<p>The alarm did not make you sure. But it moved you from 1% to 19%. The box is now 19 times more suspicious than before, and that is worth a second look. <b>Evidence does not replace what you knew. It changes it.</b></p>
<div data-ask="10"></div>` },
  { id: 'code', lens: 'tech', title: 'Two ways to check yourself', html: R`
<p>If you are not sure about a probability, let the computer try it 100,000 times. This is called [[simulation::Let a computer play a random process many times and count what happens]], and it will be a whole lesson later (R9).</p>
<div data-run="0"></div>
<p>With real data, a conditional probability is a filter from lesson D2 and then a mean.</p>
<div data-run="1"></div>` },
  { id: 'limits', lens: 'math', title: 'Five mistakes that cost money', html: R`
<div class="scroll"><table><thead><tr><th>Mistake</th><th>Why it is wrong</th></tr></thead><tbody>
<tr><td>"95% of damaged boxes give an alarm, so 95% of alarms are damaged boxes."</td><td>$P(A \mid D)$ is not $P(D \mid A)$. The base rate stands between them</td></tr>
<tr><td>"We had three late trucks in a row. The next one will be on time."</td><td>If they are independent, the past does not matter. If they are not, more delay is likelier</td></tr>
<tr><td>"The two events never happen together, so they are independent."</td><td>The opposite is true. If one happens, the other is impossible. This is the strongest dependence</td></tr>
<tr><td>"The chance is 2% per trip, so in 50 trips it is 100%."</td><td>$1 - 0.98^{50} = 64\%$. Probabilities of repeated tries do not add up</td></tr>
<tr><td>"It did not happen, so the 90% was wrong."</td><td>One case proves nothing. Collect all cases in which you said 90%, and look whether it happened in about 9 of 10</td></tr></tbody></table></div>
<div data-ask="11"></div>` },
  { id: 'drill3', lens: 'math', title: 'Practice: from the alarm to the cause', html: R`<div data-drills="14-19"></div>` },
  /* ================= Part 5: When should you act? ================= */
  { id: 'odds', lens: 'math', title: 'Bayes in one multiplication', html: R`
<p>The camera of Part 4 leaves you with 19%. What do you do now? You need two things: a fast way to add more evidence, and a rule for acting. There is a form of Bayes' formula that you can use in your head. Write it once for "damaged" and once for "good", and divide the two lines. $P(A)$ cancels:</p>
$$\frac{P(D \mid A)}{P(\text{not } D \mid A)} = \frac{P(D)}{P(\text{not } D)} \times \frac{P(A \mid D)}{P(A \mid \text{not } D)}$$
<p>A ratio such as $P(D)/P(\text{not } D)$ is called [[odds::The chance that something is true divided by the chance that it is not. Odds of 1 to 99 mean a probability of 1%]]. The last fraction is the [[likelihood ratio::How many times more often the signal appears if the thing is true than if it is not true]]. So:</p>
$$\text{odds after} = \text{odds before} \times \text{likelihood ratio}$$
<p>For the camera: the odds before are 1 to 99. The alarm comes 95% against 4%, so the ratio is $95/4 = ${plain(LR, 2)}$. The odds after are</p>
$$\frac{1}{99} \times ${plain(LR, 2)} = ${plain(o1 * LR, 2)} \qquad\Rightarrow\qquad P = \frac{${plain(o1 * LR, 2)}}{1 + ${plain(o1 * LR, 2)}} = ${plain(od(1) * 100, 0)}\%$$
<p>The two factors have two different owners. The odds before come from your business: how common is the damage? The ratio comes from the camera: how good is it? A supplier of cameras can promise you a ratio. <b>He cannot promise you how many alarms are right</b>, because that depends on your boxes.</p>
<div data-ask="18"></div>` },
  { id: 'again', lens: 'math', title: 'More evidence, and false friends', html: R`
<p>A second camera of another type looks at the same box, and it gives an alarm too. Take the odds after the first alarm as the new odds before, and multiply again:</p>
<div data-fig="ladder"></div>
<p>With the same quality, the second alarm lifts the chance from ${pc(od(1))} to ${pc(od(2))}, and a third one to ${pc(od(3), 1)}. The order does not matter, because a product does not care about the order of its factors.</p>
<p><b>Where it breaks.</b> You may multiply only if the second camera makes its mistakes independently of the first, once you know the state of the box. Suppose you simply take a second photo with the <b>same</b> camera. If the false alarm came from a printed line that looks like a crack, the line is still there. Say the second photo repeats a false alarm in 80% of the cases, and a right alarm in 99%. Then the second ratio is not ${plain(LR, 1)} but $0.99/0.80 = 1.24$, and the chance rises only from ${pc(od(1))} to ${pc(od(1, o1 * .99 / .8))}.</p>
<div class="key"><p>Before you count a second piece of evidence, ask: <b>could it be wrong for the same reason as the first?</b> Two news sites that copy from the same agency are one source.</p></div>
<div data-ask="19"></div>` },
  { id: 'act', lens: 'sc', title: 'From which probability on should you act?', html: R`
<p>After one alarm, the box is damaged with ${pc(od(1))}. Should you take it off the belt and check it? "Only if it is more than 50%" is a common answer, and it is wrong. It depends on the price of the two mistakes.</p>
<p>Let $c$ be the cost of acting when the box is good, and $m$ the cost of doing nothing when it is damaged. With the chance $P$, acting costs $(1 - P)\,c$ on average, and doing nothing costs $P\,m$. Act if</p>
$$(1 - P)\,c < P\,m \quad\Longleftrightarrow\quad P > \frac{c}{c + m}$$
<p>This [[threshold::The probability from which on acting is cheaper than doing nothing: c divided by c plus m]] is the same fraction as in T3, where it told you how much milk to order. Both times two mistakes with different prices compete.</p>
<div class="scroll"><table><thead><tr><th>Action</th><th>c</th><th>m</th><th>Act from</th><th>After one alarm (${pc(od(1))})</th></tr></thead><tbody><tr><td>Take the box off and look inside</td><td>2</td><td>50</td><td>${pc(2 / 52, 1)}</td><td>Do it</td></tr><tr><td>Send the whole pallet back</td><td>150</td><td>50</td><td>${pc(150 / 200)}</td><td>No. After the second camera, yes</td></tr><tr><td>Stop the line</td><td>5,000</td><td>50</td><td>${pc(5000 / 5050)}</td><td>No. Not even after two alarms</td></tr></tbody></table></div>
<p>So one and the same alarm is enough for a small action and not for a large one. It is right to open the box, even though four of five boxes turn out to be fine. The people at the belt will say "this camera is always wrong". Explain the table to them, or they will switch it off.</p>
<div data-run="4"></div>
<div data-essay="2"></div>` },
  { id: 'drill6', lens: 'math', title: 'Practice: evidence and action', html: R`<div data-drills="19-21"></div>` },
  /* ================= Part 6: Two suppliers, one storm ================= */
  { id: 'multiply', lens: 'sc', title: 'A calculation that everybody believes', html: R`
<p>In Part 2, a backup looked like a miracle: two suppliers with 95% each gave 99.75%. The small print said "if they fail independently". Now read the small print. Your factory needs one part. In a normal week the supplier fails with a chance of about 5%. Then the factory stands still, and that costs ${STOP} thousand dollars. With ${WK} weeks a year, this happens two or three times a year.</p>
<p>You find a second supplier in the same city. He also fails in about 5% of the weeks. Now you stand still only if both fail. The presentation for the board says:</p>
$$0.05 \times 0.05 = 0.25\% \qquad \text{"once in eight years"}$$
<p>The multiplication is only allowed if the two fail independently. Is there a reason why both could fail in the same week? They are in the same city. The same storm floods both. They use the same port, the same power station, perhaps even the same maker of raw material.</p>
<p>A backup with the same weakness is not a backup. Now let us calculate how much it is really worth.</p>
<div data-ask="14"></div>` },
  { id: 'common', lens: 'math', title: 'A common cause', html: R`
<p>Build the smallest possible model. In a share $s$ of all weeks there is a storm. In a storm week, each supplier fails with the chance $a$. In a normal week, with the chance $b$. <b>Once you know the weather</b>, the two are independent.</p>
<p>The last sentence is called [[conditional independence::Two events are independent once you know a third fact, such as the weather, although they are not independent without it]]. The law of total probability, with the two cases storm and no storm, gives</p>
$$P(\text{one fails}) = s\,a + (1 - s)\,b \qquad\quad P(\text{both fail}) = s\,a^2 + (1 - s)\,b^2$$
<p>Take a storm in 4% of the weeks, $a = 80\%$ and $b = 2\%$:</p>
<div class="scroll"><table class="work"><tbody><tr><td>One supplier fails</td><td>$0.04 \times 0.8 + 0.96 \times 0.02 = ${plain(marg(S0) * 100, 1)}\%$</td></tr><tr><td>Both, if you multiply</td><td>$0.0512^2 = ${plain(marg(S0) ** 2 * 100, 2)}\%$</td></tr><tr><td>Both, in truth</td><td>$0.04 \times 0.64 + 0.96 \times 0.0004 = ${plain(both(S0) * 100, 2)}\%$</td></tr></tbody></table></div>
<p>The truth is <b>${fmt(both(S0) / marg(S0) ** 2, 0)} times</b> as high as in the presentation. Not once in eight years, but more than once a year.</p>
<div data-fig="storm"></div>
<p><b>Is it always worse?</b> Yes. Compare the two formulas: $s\,a^2 + (1 - s)\,b^2$ is the mean of the squares, and $\big(s\,a + (1 - s)\,b\big)^2$ is the square of the mean. In T3 you proved that the first is never smaller. The difference is a variance: how much the risk changes from week to week. <b>Every common cause makes a backup worth less than the multiplication says.</b></p>
<div data-ask="15"></div>` },
  { id: 'proofdata', lens: 'data', title: 'Can you see it in data?', html: R`
<p>Real evidence is easy to find. Take the flights to Chicago and look at two flights of the same day, one directly after the other. Is a bad flight (more than 60 minutes late, or never arrived) independent of the flight before it?</p>
<div data-run="3"></div>
<p>If the flight before was fine, the next one is bad with ${pc(NEXT[2] / (NEXT[2] + NEXT[3]))}. If the flight before was bad, it is <b>${pc(NEXT[0] / (NEXT[0] + NEXT[1]))}</b>. Sending two parcels on two flights of the same evening is safer than one, but far less than $${plain(PB, 2)}^2$ suggests.</p>
<p>This test costs one line, and you can do it for your suppliers: list the weeks in which A was late, and look how often B was late in the <b>same</b> weeks. Compare it with the usual rate of B.</p>
<p><b>But small numbers lie.</b> With two suppliers and 50 weeks, you see perhaps two or three failures of each. No common failure in 50 weeks proves nothing. Then you must think, and not count: draw a map, and ask both suppliers where they buy.</p>
<div data-ask="16"></div>` },
  { id: 'secondsource', lens: 'sc', title: 'Which backup should you buy?', html: R`
<p>Three options. Costs are in thousand dollars a year. The loss per year is ${WK} weeks × ${STOP} × the chance that nobody delivers.</p>
<div class="scroll"><table><thead><tr><th>Option</th><th>Contract</th><th>Nobody delivers</th><th>Loss per year</th><th>Together</th></tr></thead><tbody>
<tr><td>No backup</td><td>0</td><td>${pc(marg(S0), 2)}</td><td>${fmt(loss(marg(S0)), 1)}</td><td>${fmt(loss(marg(S0)), 1)}</td></tr>
<tr><td>Same city, as in the presentation</td><td>${NEAR}</td><td>${pc(marg(S0) ** 2, 2)}</td><td>${fmt(loss(marg(S0) ** 2), 1)}</td><td>${fmt(NEAR + loss(marg(S0) ** 2), 1)}</td></tr>
<tr><td>Same city, in truth</td><td>${NEAR}</td><td>${pc(both(S0), 2)}</td><td>${fmt(loss(both(S0)), 1)}</td><td>${fmt(NEAR + loss(both(S0)), 1)}</td></tr>
<tr><td>Another country, fails with ${pc(PF)}, no common cause</td><td>${FAR}</td><td>${pc(marg(S0) * PF, 2)}</td><td>${fmt(loss(marg(S0) * PF), 1)}</td><td><b>${fmt(FAR + loss(marg(S0) * PF), 1)}</b></td></tr></tbody></table></div>
<p>With the wrong calculation, the supplier in the same city wins clearly. With the right one, the supplier in the other country wins, although he is <b>less reliable</b> and costs more than twice as much. One wrong assumption has turned the decision around.</p>
<p>How sure is this? The result depends on numbers that nobody knows well: how often does a storm come, and how hard does it hit? Try it: with a storm in only 1% of the weeks, the near supplier is better again.</p>
<div data-ask="17"></div>
<div data-essay="1"></div>` },
  { id: 'drill5', lens: 'math', title: 'Practice: common causes', html: R`<div data-drills="21-23"></div>` },
  /* ================= Part 7: Few data ================= */
  { id: 'zero', lens: 'math', title: 'No failure in twenty deliveries', html: R`
<p>In every example so far, somebody gave you the probability. In real life you must estimate it, often from very few cases. A new supplier has delivered 20 times, and he was never late. Is his rate of late deliveries 0%?</p>
<p>Ask the question the other way round. If the true rate were $p$, how likely would 20 good deliveries be? $(1 - p)^{20}$. For $p = 5\%$ this is 36%, which is quite normal. For $p = 20\%$ it is 1%, hard to believe. Take 5% as the border of what you still believe:</p>
$$(1 - p)^{20} = 0.05 \quad\Longrightarrow\quad p = 1 - 0.05^{1/20} = ${plain((1 - .05 ** (1 / 20)) * 100, 1)}\%$$
<p>So after 20 good deliveries, the rate may still be as high as 14%. There is a quick rule, known as the [[rule of three::After n tries without a failure, the true failure rate may still be as high as about 3 divided by n]]: after $n$ tries without a failure, the rate may be up to about $\frac{3}{n}$. {{hlh}} It comes from the logarithm: $\ln(1 - p) \approx -p$ for small $p$, and $\ln 0.05 = -3.0$, so $-np \approx -3$. Here it gives $3/20 = 15\%$.</p>
<p>To believe in "less than 1% late", you need about 300 deliveries without a single failure. This is why nobody can prove a very small risk by experience alone.</p>
<div data-ask="20"></div>` },
  { id: 'points', lens: 'math', title: 'What will the next delivery do?', html: R`
<p>You have seen $s$ good deliveries in $n$. What is the chance that the next one is good? The share $\frac{s}{n}$ gives 100% after a single good delivery. That is too brave. There is a better answer, with a beautiful proof.</p>
<p><b>The assumption.</b> You know nothing about the supplier. His true rate could be any number from 0 to 1, all equally likely. So throw a point at random on a line from 0 to 1, and call it the [[marker::Here: the random point that stands for the unknown true rate]].</p>
<p><b>A delivery</b> with this rate is another random point on the same line: it is good if it falls to the left of the marker. This has exactly the right probability, because the part on the left has the length of the rate.</p>
<div data-fig="points"></div>
<p><b>Now count.</b> You have thrown $n + 1$ random points, the marker and $n$ deliveries. They cut the line into $n + 2$ pieces. The next delivery is one more random point. No point is special, so it falls into each of the $n + 2$ pieces with the same chance. Which pieces mean "good"? Those on the left of the marker. There are $s$ points on the left of it, so there are $s + 1$ such pieces:</p>
$$\boxed{\; P(\text{next one is good}) = \frac{s + 1}{n + 2} \;}$$
<p>This is Laplace's rule. After 1 of 1 it says $\frac{2}{3}$ and not 100%. After 20 of 20 it says $\frac{21}{22} = 95.5\%$. After 0 of 0 it says $\frac{1}{2}$: you know nothing. And with many data, it is almost the simple share. You can read it as "add one imaginary good and one imaginary bad delivery".</p>
<p>The computer finds the same with Bayes' formula, for 101 possible rates at once:</p>
<div data-run="5"></div>
<div data-ask="21"></div>` },
  { id: 'rank', lens: 'data', title: 'The best and the worst are always small', html: R`
<p>A company sorts 40 suppliers by their share of good deliveries. The best ones get a prize, the worst ones get a letter. Here is an experiment: all 40 suppliers have <b>exactly the same</b> true rate, 90%. They differ only in the number of deliveries.</p>
<div data-fig="rank"></div>
<p>The top of the list and the bottom of the list are full of suppliers with few deliveries. With 4 deliveries, 100% is easy, and 50% can happen too. With 300 deliveries, everybody is near 90%. The prize goes to luck, and so does the letter.</p>
<p>Switch to Laplace's rule. The small ones move to the middle, because we know little about them. The list becomes calm. In this experiment that is the truth: there is no difference to find.</p>
<div data-ask="22"></div>` },
  { id: 'prior', lens: 'sc', title: 'You do know something', html: R`
<p>Laplace's rule starts with "I know nothing, a rate of 10% is as likely as a rate of 95%". But you have worked with suppliers for years. Nobody delivers only 10% on time. Most are near 90%.</p>
<p>Put this into the imaginary deliveries. Instead of 1 good and 1 bad, start with 18 good and 2 bad. That has the rate 90% and the weight of 20 deliveries:</p>
$$P(\text{next one is good}) = \frac{s + 18}{n + 20}$$
<div class="scroll"><table><thead><tr><th>Supplier</th><th>Good</th><th>Simple share</th><th>Laplace</th><th>With experience</th></tr></thead><tbody>${[[9, 10], [88, 100], [2, 2], [1, 4]].map(([s, n], i) => `<tr><td>${'ABCD'[i]}</td><td>${s} of ${n}</td><td>${pc(s / n)}</td><td>${pc((s + 1) / (n + 2), 1)}</td><td>${pc((s + 18) / (n + 20), 1)}</td></tr>`).join('')}</tbody></table></div>
<p>Is A (9 of 10) better than B (88 of 100)? The simple share says yes. Laplace says no. With experience, A is ahead by a little more than one point. An honest answer is: <b>the data cannot decide it</b>. For B you know the rate quite well. For A you know almost nothing yet.</p>
<p><b>The weak point.</b> The number 20 is your choice. With 200 imaginary deliveries, a new supplier could never convince you of anything. So say openly which start you use, and test another one. If the decision does not change, nobody needs to argue about it.</p>
<p>This way of thinking has the name [[shrinkage::Pull an estimate from few data toward the general average. The fewer the data, the stronger the pull]]. You will use it in K6, where thousands of products with short histories learn from each other.</p>
<div data-essay="3"></div>` },
  { id: 'drill7', lens: 'math', title: 'Practice: few data', html: R`<div data-drills="23-25"></div>` }],
  asks: [
    { q: 'Somebody opens two of the ten boxes 20 times and never finds a damaged one. Is this possible, if two boxes are damaged each time?', opts: [['Possible, but very unlikely', 'Each time the chance is 62%. Twenty times in a row: $0.622^{20}$, less than 1 in 10,000. You should doubt that the boxes are chosen at random.'], ['Impossible', 'Each single try can miss the damage. So can twenty tries.'], ['Quite normal, because 62% is more than half', 'More than half for <b>one</b> try. Twenty in a row is something else.']] },
    { q: 'Which of these has outcomes that are equally likely?', opts: [['A computer picks one of 500 customers for a call, with a random number', 'Each customer has the chance 1/500, because the method makes it so.'], ['A new product is a success or a failure', 'Two outcomes, but nobody says that they have the same chance.'], ['A truck arrives before 8, between 8 and 9, or after 9', 'Three outcomes, and one of them is far more common.']] },
    { q: 'A planner wants to test 3 of 12 warehouses. In how many ways can he choose them?', num: 220, tol: .1, hint: '$\\binom{12}{3}$: three factors on top, $3!$ below.', why: '$\\frac{12 \\cdot 11 \\cdot 10}{6} = 220$.' },
    { q: 'In a warehouse, 12% of the orders contain a mistake in the products and 7% have a wrong address. 3% have both. What is the chance that an order is completely right? In percent.', num: 84, tol: .05, hint: 'First "mistake or wrong address", then the complement.', why: '$12 + 7 - 3 = 16\\%$ have at least one problem, so 84% have none.' },
    { q: `Of the ${N} flights, ${EV} left in the evening and ${LA} were bad. ${LE} were both. What is the chance that a flight that is <b>not</b> in the evening is bad? In percent, one decimal.`, num: LD / (N - EV) * 100, tol: .06, hint: `The world is now smaller: ${N} − ${EV} flights.`, why: `$${LD}/${N - EV} = ${plain(LD / (N - EV) * 100, 1)}\\%$. In the evening it is more than twice as high.` },
    { q: 'A drawer has 5 good and 3 empty batteries. You take two at random, without putting the first back. What is the chance that both are good? Three decimals.', num: 5 / 8 * 4 / 7, tol: .0006, hint: 'After the first good one, 4 good batteries are left among 7.', why: '$\\frac{5}{8} \\cdot \\frac{4}{7} = \\frac{20}{56} = 0.357$.' },
    { q: 'A picker takes the wrong product in 0.5% of the lines, independent of each other. An order has 40 lines. What is the chance of at least one mistake? In percent, one decimal.', num: (1 - .995 ** 40) * 100, tol: .06, hint: '$1 - (1 - p)^n$', why: `$1 - 0.995^{40} = ${plain((1 - .995 ** 40) * 100, 1)}\\%$. A rate of 99.5% per line still spoils every sixth large order.` },
    { q: 'A process has 6 steps in a row. Each works with 99%. You may add one backup machine to one step. By how many percentage points does the whole process improve, about?', opts: [['About 1 point', 'From $0.99^6 = 94.1\\%$ to $0.99^5 \\times 0.9999 = 95.1\\%$. The other five steps still limit you.'], ['About 6 points', 'Only if all six steps had a backup.'], ['It does not matter, because 99% is already good', 'Six times 99% is only 94%.']] },
    { q: 'Shift 1 packs 60% of the orders with 2% mistakes. Shift 2 packs 40% with 5% mistakes. An order has a mistake. What is the chance that shift 2 packed it? In percent, one decimal.', num: 2 / 3.2 * 100, tol: .06, hint: 'Both together: $0.6 \\times 2\\%$ and $0.4 \\times 5\\%$.', why: '$\\frac{2.0}{1.2 + 2.0} = 62.5\\%$.' },
    { q: 'The same camera is used in a repair shop, where 30% of the boxes are damaged. The alarm rings. What is the chance that the box is damaged? In percent, one decimal.', num: post(.3, .95, .04) * 100, tol: .06, hint: 'Count 1,000 boxes: 300 damaged, 700 good.', why: `$\\frac{285}{285 + 28} = ${plain(post(.3, .95, .04) * 100, 1)}\\%$. The same camera and the same alarm, but another base rate.` },
    { q: 'What must be true so that an alarm changes nothing, $P(D \\mid A) = P(D)$?', opts: [['The alarm rings equally often for damaged and for good boxes', 'Then the alarm and the damage are independent, and the alarm is only noise.'], ['The base rate is very small', 'A small base rate gives a small posterior, but it still changes: here from 1% to 19%.'], ['The alarm never rings for good boxes', 'Then every alarm is right. It changes everything.']] },
    { q: 'A weather service says "70% chance of a storm", and there is no storm. How do you judge the service?', opts: [['Look at all days with "70%" and count the storms', 'If it stormed on about 70% of these days, the service is good.'], ['It was wrong, because 70% is more than half', 'It also said that there is a 30% chance of no storm.'], ['You can never judge it', 'Not from one day. From many days you can.']] },
    { q: 'A delivery of 20 boxes has 3 damaged ones. You open 4 at random. What is the chance that you accept it by mistake? In percent, one decimal.', num: acc(20, 3, 4) * 100, tol: .06, hint: '$\\frac{17}{20} \\cdot \\frac{16}{19} \\cdot \\frac{15}{18} \\cdot \\frac{14}{17}$', why: `The product is ${plain(acc(20, 3, 4), 4)}. The approximation $0.85^4 = 52.2\\%$ is too large here, because 4 of 20 is not a small part.` },
    { q: 'You want to find a damage of 2% with a chance of 90%. How many boxes must you open, if the delivery is very large?', num: Math.ceil(Math.log(.1) / Math.log(.98)), tol: .1, hint: '$0.98^n \\le 0.1$', why: `$n \\ge \\ln 0.1 / \\ln 0.98 = ${plain(Math.log(.1) / Math.log(.98), 1)}$, so ${Math.ceil(Math.log(.1) / Math.log(.98))} boxes.` },
    { q: 'Which pair is closest to independent?', opts: [['A supplier in Vietnam with his own power, and a supplier in Mexico with another raw material', 'No common place, port, power or material. A world crisis could still hit both.'], ['Two suppliers in one industrial park', 'One flood, one power cut, one strike at the port.'], ['Two trading companies that buy from the same factory', 'If the factory stops, both stop.']] },
    { q: 'A storm comes in 10% of the weeks. In a storm each supplier fails with 50%, otherwise never. What is the chance that both fail in a week? In percent, two decimals.', num: 2.5, tol: .011, hint: '$s\\,a^2 + (1 - s)\\,b^2$ with $b = 0$.', why: '$0.1 \\times 0.25 = 2.5\\%$. One supplier fails with 5%, so the multiplication would say 0.25%. The truth is ten times as high.' },
    { q: 'In 100 weeks, supplier A was late 10 times and supplier B 20 times. In 6 weeks both were late. How often would you expect both, if they were independent?', num: 2, tol: .05, hint: '$P(A) \\cdot P(B)$, times 100 weeks.', why: '$0.1 \\times 0.2 \\times 100 = 2$. You see 6. If A is late, B is late with 60% and not with 20%. Look for the common cause.' },
    { q: `With a storm in only 1% of the weeks ($a = 80\\%$, $b = 2\\%$), one supplier fails with 2.78%, and both in the same city with 0.68%. What does the option "same city" cost per year, contract and loss together? In thousand dollars, one decimal.`, num: NEAR + loss(both({ s: .01, a: .8, b: .02 })), tol: .15, hint: `${NEAR} + ${WK} × ${STOP} × 0.0068`, why: `$${NEAR} + ${WK * STOP} \\times 0.0068 = ${plain(NEAR + loss(both({ s: .01, a: .8, b: .02 })), 1)}$. The other country costs $${FAR} + ${WK * STOP} \\times 0.0278 \\times ${PF} = ${plain(FAR + loss(marg({ s: .01, a: .8, b: .02 }) * PF), 1)}$. Now the near one wins.` },
    { q: 'The odds before a test are 1 to 4. The likelihood ratio of a positive test is 12. What is the probability after a positive test? In percent.', num: 75, tol: .05, hint: 'Odds after: $\\frac{1}{4} \\times 12 = 3$. Then $P = \\frac{\\text{odds}}{1 + \\text{odds}}$.', why: 'Odds of 3 to 1 are $3/4 = 75\\%$.' },
    { q: 'The first camera gives an alarm, the second one (same quality, independent) gives <b>no</b> alarm. What is the chance that the box is damaged? In percent, two decimals.', num: (() => { const o = o1 * LR * .05 / .96; return o / (1 + o) * 100; })(), tol: .011, hint: 'The ratio of "no alarm" is $\\frac{0.05}{0.96}$.', why: `$${plain(o1 * LR, 4)} \\times 0.0521 = ${plain(o1 * LR * .05 / .96, 5)}$. This is almost the 1% from the start. Silence is evidence too.` },
    { q: 'A supplier of car brakes has made 600 parts without a fault. How high could the true rate of faults still be, by the rule of three? In percent, one decimal.', num: .5, tol: .01, hint: '$3/n$', why: '$3/600 = 0.5\\%$. For a car maker with a million brakes, that would be 5,000 faulty ones. Experience alone is not enough here.' },
    { q: 'A new carrier was on time in 7 of 8 deliveries. What does Laplace\'s rule say about the next one? In percent.', num: 80, tol: .05, hint: '$\\frac{s + 1}{n + 2}$', why: '$8/10 = 80\\%$. The simple share, 87.5%, is a little too brave.' },
    { q: 'A chain compares its 500 shops. The 10 shops with the highest share of theft are all small. The manager wants to send guards to small shops. What do you say?', opts: [['Look at the 10 shops with the lowest share too. They are probably also small', 'Small numbers jump in both directions. This alone does not show that small shops are worse.'], ['He is right, the data are clear', 'Extreme values come from small groups, even if all shops are the same.'], ['Remove all small shops from the list', 'Then you will never find a small shop with a real problem. Pull their values toward the average instead.']] }],
  essays: [
    { q: 'The head of the warehouse says: "We check 20 boxes of each delivery. That is a good sample, so we take them from the first pallet, it saves half an hour." Answer in 70 to 130 words. Propose something that he can really do.', min: 45, answer: R`<p>Twenty boxes are a reasonable number, but only if they come from different places. Boxes on one pallet were packed together, stood together and got wet together. If one of our 20 pallets is damaged, a check of the first pallet misses it in 19 of 20 cases, although we opened 20 boxes.</p><p>My proposal: take one box from each pallet. It is the same number of boxes. If a whole pallet is damaged, we find it every time. If single boxes are damaged here and there, the check is as good as before.</p><p>I know that it takes longer, because the pallets must be reachable. So let us do it while the truck is unloaded: when a pallet comes off, one box is put aside. If this is still too slow, 10 boxes from 10 pallets are better than 20 from one.</p>`, points: ['The number 20 is fine, the choice is the problem', 'Why boxes on one pallet are not independent', 'One box from each pallet, with the effect', 'Something practical that saves time'] },
    { q: 'Write to the board in 90 to 150 words. They have seen the slide with "0.25%, once in eight years" and want to sign the contract with the supplier in the same city.', min: 55, answer: R`<p>Please do not sign yet. The 0.25% on the slide is true only if the two suppliers never fail for the same reason. Both are in the same city and use the same port. A storm that stops one will probably stop the other.</p><p>With a storm in two weeks of the year, both would fail together in about 2.6% of the weeks. This is more than once a year, not once in eight years. The contract would still help us, but less than we thought: about 72 thousand dollars a year, with the losses.</p><p>The supplier abroad is more expensive and a little less reliable. But he does not share our storm. With him we would pay about 53 thousand.</p><p>My numbers for the storm are estimates. If storms are much rarer, the near supplier is the better choice. I would like two weeks to check the weather records of the port and to ask both suppliers where they buy their material.</p>`, points: ['The multiplication needs independence', 'A concrete common cause', 'The three costs, or at least two of them', 'Which estimate could turn the decision around', 'A next step'] },
    { q: 'The team at the belt complains: "The camera is wrong four times out of five. Switch it off." Answer in 70 to 130 words, so that they keep it on.', min: 45, answer: R`<p>You are right about the four of five. This is normal, and we expected it. Only one box in 100 is damaged. Even a good camera makes some mistakes with the 99 good ones, and these mistakes are more than the real cases.</p><p>But look at the prices. When you open a good box for nothing, we lose about 2 dollars. When a damaged box reaches the customer, we lose about 50. So a check pays off as soon as one alarm in 26 is right. The camera is right in one of five. Each alarm saves us money on average, even if the box is fine.</p><p>What we can improve is the number of false alarms. Please write down for two weeks what the camera saw when the box was fine. If it is always the same printed line, we can teach it.</p>`, points: ['The complaint is taken seriously and confirmed', 'The base rate, in simple words', 'The two costs and the border of about 4%', 'A way to reduce the false alarms'] },
    { q: 'You must choose one of two carriers for a contract of one year. A: 9 of 10 on time. B: 88 of 100 on time. A is 3% cheaper. Write 80 to 140 words: what do you do?', min: 50, answer: R`<p>The two shares, 90% and 88%, look almost the same, but they are not equally certain. B has shown his 88% over 100 deliveries. For A we have only ten. One more late delivery would turn his 90% into 82%.</p><p>If I include what we know about carriers in general, both are close to 90%, and the data do not show which one is better. So the difference in quality should not decide.</p><p>What can decide is the price and the risk. I would not give a contract for a full year to A after ten deliveries. I propose to give him 30% of the shipments for three months. Then we have about 50 more deliveries. If he stays near 90%, he gets a larger part, because he is cheaper. B stays as our main carrier until then, and we do not depend on one company.</p>`, points: ['9 of 10 is much less certain than 88 of 100', 'An estimate that includes few data or experience', 'The price is part of the decision', 'A way to collect data before the large contract', 'A clear decision'] }],
  runs: [
    { task: 'The program opens 2 of 10 boxes many times. Set <code>missed</code> to the share of tries in which no damaged box was found. Compare it with 28/45.', start: R`import numpy as np

rng = np.random.default_rng(7)
boxes = np.array([1, 1, 0, 0, 0, 0, 0, 0, 0, 0])   # 1 = damaged
tries = 20000

found = np.array([rng.choice(boxes, 2, replace=False).sum() for _ in range(tries)])
print(found[:10])

missed = 
print(missed, 28 / 45)`, check: R`
assert abs(missed - 28/45) < .02, "found holds the number of damaged boxes in each try. In which share of the tries is it 0?"`, hint: '<code>(found == 0).mean()</code>', answer: R`import numpy as np

rng = np.random.default_rng(7)
boxes = np.array([1, 1, 0, 0, 0, 0, 0, 0, 0, 0])   # 1 = damaged
tries = 20000

found = np.array([rng.choice(boxes, 2, replace=False).sum() for _ in range(tries)])
print(found[:10])

missed = (found == 0).mean()
print(missed, 28 / 45)`, done: 'The simulation is never exact. With 100 times more tries, the error becomes about 10 times smaller. Lesson T10 explains why.' },
    { files: 1, task: 'A flight is bad if it is more than 60 minutes late or has no delay in the file. Set <code>p_bad</code>, <code>p_bad_evening</code> (given 17:00 or later) and <code>p_evening_bad</code> (evening, given bad).', start: IMP + R`bad = (flights["delay"] > 60) | flights["delay"].isna()
evening = flights["hour"] >= 17

p_bad = bad.mean()
p_bad_evening = 
p_evening_bad = 

print(round(p_bad, 3), round(p_bad_evening, 3), round(p_evening_bad, 3))
# Bayes: both sides should be equal
print(p_evening_bad * p_bad, p_bad_evening * evening.mean())`, check: R`
assert abs(p_bad_evening - ${LE / EV}) < .0005, "First keep only the evening flights, then take the mean: bad[evening].mean()"
assert abs(p_evening_bad - ${LE / LA}) < .0005, "The other way round: keep only the bad flights, and take the mean of evening."`, hint: '<code>bad[evening].mean()</code>. The square brackets are the vertical line in $P(\\text{bad} \\mid \\text{evening})$.', answer: IMP + R`bad = (flights["delay"] > 60) | flights["delay"].isna()
evening = flights["hour"] >= 17

p_bad = bad.mean()
p_bad_evening = bad[evening].mean()
p_evening_bad = evening[bad].mean()

print(round(p_bad, 3), round(p_bad_evening, 3), round(p_evening_bad, 3))
# Bayes: both sides should be equal
print(p_evening_bad * p_bad, p_bad_evening * evening.mean())`, done: 'A filter is a condition, and the mean of True and False is a probability. With these two ideas you can estimate any conditional probability from a table.' },
    { task: '1,000 boxes on 20 pallets, 50 are damaged. Complete <code>accept(N, d, n)</code>, the chance that all <code>n</code> opened boxes are good. Then compare the three plans.', start: R`import numpy as np

def accept(N, d, n):
    p = 1
    for i in range(n):
        p = p * 
    return p

print("random boxes      ", round(accept(1000, 50, 20), 3))
print("simple version    ", round(0.95 ** 20, 3))
print("one wet pallet, 20 boxes from one pallet:", 19 / 20)

# damage spread at random, one box from each pallet
rng = np.random.default_rng(3)
missed = 0
for _ in range(5000):
    boxes = rng.permutation([1] * 50 + [0] * 950).reshape(20, 50)
    missed += boxes[:, 0].sum() == 0
print("spread, one box from each pallet:        ", missed / 5000)`, check: R`
assert abs(accept(10, 2, 2) - 28/45) < 1e-9, "accept(10, 2, 2) should be 28/45, as in Part 1. In step i, N - d - i good boxes are left among N - i."
assert abs(accept(1000, 50, 20) - ${acc(1000, 50, 20)}) < 1e-6, "Look at the case with 1,000 boxes."`, hint: '<code>p = p * (N - d - i) / (N - i)</code>', answer: R`import numpy as np

def accept(N, d, n):
    p = 1
    for i in range(n):
        p = p * (N - d - i) / (N - i)
    return p

print("random boxes      ", round(accept(1000, 50, 20), 3))
print("simple version    ", round(0.95 ** 20, 3))
print("one wet pallet, 20 boxes from one pallet:", 19 / 20)

# damage spread at random, one box from each pallet
rng = np.random.default_rng(3)
missed = 0
for _ in range(5000):
    boxes = rng.permutation([1] * 50 + [0] * 950).reshape(20, 50)
    missed += boxes[:, 0].sum() == 0
print("spread, one box from each pallet:        ", missed / 5000)`, done: 'Change the program for the wet pallet: which line must change, so that all 50 damaged boxes stand in one row? Then <code>missed</code> becomes 0.' },
    { files: 1, task: 'Set <code>after_bad</code> to the chance that a flight is bad, given that the flight before it on the same day was bad. Set <code>after_good</code> to the same, given that it was good.', start: IMP + R`flights["bad"] = (flights["delay"] > 60) | flights["delay"].isna()

# shift(1) takes the value of the row before, inside the same day
flights["before"] = flights.groupby("day")["bad"].shift(1)
pairs = flights.dropna(subset=["before"])
print(len(pairs), "pairs")

after_bad = 
after_good = 
print(round(flights["bad"].mean(), 3), round(after_bad, 3), round(after_good, 3))`, check: R`
assert abs(after_bad - ${NEXT[0] / (NEXT[0] + NEXT[1])}) < .0005, "Keep the pairs with before == True, then take the mean of the column bad."
assert abs(after_good - ${NEXT[2] / (NEXT[2] + NEXT[3])}) < .0005, "The same with before == False."`, hint: '<code>pairs[pairs["before"] == True]["bad"].mean()</code>', answer: IMP + R`flights["bad"] = (flights["delay"] > 60) | flights["delay"].isna()

# shift(1) takes the value of the row before, inside the same day
flights["before"] = flights.groupby("day")["bad"].shift(1)
pairs = flights.dropna(subset=["before"])
print(len(pairs), "pairs")

after_bad = pairs[pairs["before"] == True]["bad"].mean()
after_good = pairs[pairs["before"] == False]["bad"].mean()
print(round(flights["bad"].mean(), 3), round(after_bad, 3), round(after_good, 3))`, done: 'If the flights were independent, all three numbers would be almost equal. The day is the common cause.' },
    { task: 'Write <code>update(p, hit, false)</code>: the probability after an alarm. <code>p</code> is the probability before, <code>hit</code> the chance of an alarm if damaged, <code>false</code> the chance of an alarm if good. The program then decides what to do.', start: R`def update(p, hit, false):
    odds = p / (1 - p)
    odds = 
    return 

actions = [("open the box", 2), ("send the pallet back", 150), ("stop the line", 5000)]
miss = 50

p = 0.01
for alarm in range(1, 5):
    p = update(p, 0.95, 0.04)
    todo = [name for name, c in actions if p > c / (c + miss)]
    print("alarm", alarm, "p =", round(p, 4), todo)`, check: R`
assert abs(update(0.5, 0.8, 0.2) - 0.8) < 1e-9, "update(0.5, 0.8, 0.2) should be 0.8. Multiply the odds by hit / false, then go back: odds / (1 + odds)."
assert abs(update(0.01, 0.95, 0.04) - ${od(1)}) < 1e-6, "Check the camera of the lesson."`, hint: '<code>odds = odds * hit / false</code> and <code>return odds / (1 + odds)</code>', answer: R`def update(p, hit, false):
    odds = p / (1 - p)
    odds = odds * hit / false
    return odds / (1 + odds)

actions = [("open the box", 2), ("send the pallet back", 150), ("stop the line", 5000)]
miss = 50

p = 0.01
for alarm in range(1, 5):
    p = update(p, 0.95, 0.04)
    todo = [name for name, c in actions if p > c / (c + miss)]
    print("alarm", alarm, "p =", round(p, 4), todo)`, done: 'This little function is the heart of many spam filters and warning systems. Its weak point is always the same: they treat pieces of evidence as independent that are not.' },
    { task: 'Take 101 possible rates from 0 to 1, all equally likely. A supplier was good in 9 of 10 deliveries. Calculate the probability of each rate after these data (<code>after</code>), and the chance that the next delivery is good (<code>next_good</code>).', start: R`import numpy as np

rates = np.linspace(0, 1, 101)
before = np.ones(101) / 101
s, n = 9, 10

likelihood = rates ** s * (1 - rates) ** (n - s)
after = before * likelihood
after = after / 

next_good = 
print(round(next_good, 4), "Laplace:", round((s + 1) / (n + 2), 4))
print("most likely rate:", rates[after.argmax()])
print("chance that the rate is below 0.8:", round(after[rates < 0.8].sum(), 3))`, check: R`
assert abs(after.sum() - 1) < 1e-9, "The probabilities must add up to 1. Divide by their sum."
assert abs(next_good - 10/12) < .001, "Law of total probability: for each rate, its probability times the rate. Then add."`, hint: '<code>after / after.sum()</code> and <code>(after * rates).sum()</code>', answer: R`import numpy as np

rates = np.linspace(0, 1, 101)
before = np.ones(101) / 101
s, n = 9, 10

likelihood = rates ** s * (1 - rates) ** (n - s)
after = before * likelihood
after = after / after.sum()

next_good = (after * rates).sum()
print(round(next_good, 4), "Laplace:", round((s + 1) / (n + 2), 4))
print("most likely rate:", rates[after.argmax()])
print("chance that the rate is below 0.8:", round(after[rates < 0.8].sum(), 3))`, done: 'The most likely rate is 0.9, but there is still a large chance that the supplier is below 0.8. Try s = 88 and n = 100: this chance almost disappears.' }],
  drills: [
    { s: 'Choose k from n', make: r => { const n = r.int(6, 15), k = r.int(2, 4), v = C_(n, k), t = Array.from({ length: k }, (_, i) => n - i); return { q: `In how many ways can you choose ${k} of ${n} suppliers for a visit? The order does not matter.`, num: v, tol: .1, hint: `${k} factors on top, starting at ${n}. Below: ${k}!`, steps: [`$\\frac{${t.join(' \\cdot ')}}{${k}!} = \\frac{${t.reduce((a, b) => a * b)}}{${[1, 1, 2, 6, 24][k]}} = ${v}$`] }; } },
    { s: 'No bad box found', make: r => { const n = r.int(8, 20), d = r.int(1, 4), k = r.int(2, 3), v = C_(n - d, k) / C_(n, k) * 100; return { q: `${d} of ${n} boxes ${d > 1 ? 'are' : 'is'} damaged. You open ${k} at random. What is the chance that all of them are good? Percent, one decimal.`, num: v, tol: .06, hint: 'Good choices divided by all choices.', steps: [`Good: $\\binom{${n - d}}{${k}} = ${C_(n - d, k)}$. All: $\\binom{${n}}{${k}} = ${C_(n, k)}$`, `$${C_(n - d, k)}/${C_(n, k)} = ${plain(v, 1)}\\%$`] }; } },
    { s: 'This or that', make: r => { const both = r.int(1, 6), a = both + r.int(2, 15), b = both + r.int(2, 15), k = r.int(0, 1), v = a + b - both; return { q: `${a}% of the orders are late, ${b}% are incomplete, and ${both}% are both. What is the chance that an order ${k ? 'has no problem at all' : 'is late or incomplete'}? In percent.`, num: k ? 100 - v : v, tol: .05, hint: 'Do not count the orders with both problems twice.', steps: [`$${a} + ${b} - ${both} = ${v}\\%$ have a problem.`].concat(k ? `$100 - ${v} = ${100 - v}\\%$` : []) }; } },
    { s: 'Number of possible codes', make: r => { const l = r.int(1, 2), d = r.int(2, 4), k = r.int(0, 1), v = 26 ** l * (k ? Array.from({ length: d }, (_, i) => 10 - i).reduce((a, b) => a * b) : 10 ** d); return { q: `A shelf code has ${l} ${l > 1 ? 'letters' : 'letter'} (A to Z) and then ${d} digits. ${k ? 'No digit may appear twice.' : 'Digits may repeat.'} How many codes are possible?`, num: v, tol: .1, hint: 'Multiply the number of choices for each place.', steps: [`Letters: $26${l > 1 ? '^2' : ''} = ${26 ** l}$. Digits: $${k ? Array.from({ length: d }, (_, i) => 10 - i).join(' \\cdot ') : `10^${d}`} = ${v / 26 ** l}$`, `$${26 ** l} \\times ${v / 26 ** l} = ${v}$`] }; } },
    { s: 'Read a table', make: r => { const a = r.int(5, 40), b = r.int(20, 90), c = r.int(5, 40), d = r.int(60, 200), n = a + b + c + d, k = r.int(0, 2), [q_, num, den] = [['is late', a + b, n], ['is late or damaged', a + b + c, n], ['is neither late nor damaged', d, n]][k]; return { q: `Deliveries: ${a} late and damaged, ${b} late only, ${c} damaged only, ${d} without a problem. What is the chance that a delivery ${q_}? Percent, one decimal.`, num: num / den * 100, tol: .06, hint: `There are ${n} deliveries in total.`, steps: [`Fitting cases: ${num}`, `$${num}/${n} = ${plain(num / den * 100, 1)}\\%$`] }; } },
    { s: 'Given', make: r => { const a = r.int(5, 40), b = r.int(20, 90), c = r.int(5, 40), d = r.int(60, 200), k = r.int(0, 1); return { q: `Deliveries: ${a} late and damaged, ${b} late only, ${c} damaged only, ${d} without a problem. ${k ? 'A delivery is damaged. What is the chance that it was late?' : 'A delivery is late. What is the chance that it is damaged?'} Percent, one decimal.`, num: k ? a / (a + c) * 100 : a / (a + b) * 100, tol: .06, hint: k ? 'Count only the damaged ones.' : 'Count only the late ones.', steps: [`${k ? 'Damaged' : 'Late'}: ${k ? a + c : a + b}. Both: ${a}`, `$${a}/${k ? a + c : a + b} = ${plain(k ? a / (a + c) * 100 : a / (a + b) * 100, 1)}\\%$`] }; } },
    { s: 'At least once', make: r => { const p = r.pick([.5, 1, 2, 3, 4, 5]), n = r.int(10, 80), v = (1 - (1 - p / 100) ** n) * 100; return { q: `A parcel is lost with a chance of ${p}%, independent of the others. You send ${n}. What is the chance that at least one is lost? Percent, one decimal.`, num: v, tol: .06, hint: 'The opposite is: none is lost.', steps: [`None: $${plain(1 - p / 100, 3)}^{${n}} = ${plain(1 - v / 100, 4)}$`, `$1 - ${plain(1 - v / 100, 4)} = ${plain(v, 1)}\\%$`] }; } },
    { s: 'How many tries?', make: r => { const p = r.pick([1, 2, 4, 5, 8, 10]), g = r.pick([50, 80, 90, 95]), v = Math.ceil(Math.log(1 - g / 100) / Math.log(1 - p / 100) - 1e-9); return { q: `A fault appears in ${p}% of the units, independent of each other. How many units must you test, so that you find at least one fault with a chance of at least ${g}%?`, num: v, tol: .1, hint: `$${plain(1 - p / 100, 2)}^n \\le ${plain(1 - g / 100, 2)}$. Use the logarithm from T2. The sign turns.`, steps: [`$n \\ge \\ln ${plain(1 - g / 100, 2)} / \\ln ${plain(1 - p / 100, 2)} = ${plain(Math.log(1 - g / 100) / Math.log(1 - p / 100), 2)}$`, `So ${v} units.`] }; } },
    { s: 'In a row, side by side', make: r => { const a = r.int(80, 98), b = r.int(80, 98), c = r.int(85, 99), v = (1 - (1 - a / 100) * (1 - b / 100)) * c; return { q: `Two suppliers deliver on time with ${a}% and ${b}%. One of them is enough. After that, one transport works with ${c}%. All are independent. What is the chance that the goods arrive on time? Percent, one decimal.`, num: v, tol: .06, hint: 'First the two suppliers side by side, then the transport in a row.', steps: [`Both suppliers fail: $${plain(1 - a / 100, 2)} \\times ${plain(1 - b / 100, 2)} = ${plain((1 - a / 100) * (1 - b / 100), 4)}$`, `$(1 - ${plain((1 - a / 100) * (1 - b / 100), 4)}) \\times ${plain(c / 100, 2)} = ${plain(v, 1)}\\%$`] }; } },
    { s: 'Are they independent?', make: r => { const a = r.int(2, 6) * 10, b = r.int(2, 6) * 10, both = r.pick([a * b / 100, a * b / 100 + 4, a * b / 100 - 3]), v = both - a * b / 100; return { q: `${a}% of the orders are from the web, ${b}% are urgent, and ${plain(both, 0)}% are both. How many percentage points is "both" above the value that you would expect if the two were independent? Negative if below.`, num: v, tol: .05, hint: `Independent means $P(A \\cap B) = P(A) \\cdot P(B)$.`, steps: [`Expected: $${plain(a / 100, 1)} \\times ${plain(b / 100, 1)} = ${plain(a * b / 100)}\\%$`, `$${plain(both)} - ${plain(a * b / 100)} = ${plain(v)}$${v ? '' : '. They are independent.'}`] }; } },
    { s: 'Order with weak products', make: r => { const a = r.int(3, 8), b = r.int(1, 3), x = r.int(97, 99), y = r.int(85, 94), v = (x / 100) ** a * (y / 100) ** b * 100; return { q: `An order has ${a} lines with an availability of ${x}% each and ${b} ${b > 1 ? 'lines' : 'line'} with ${y}%. All are independent. What is the chance that something is missing? Percent, one decimal.`, num: 100 - v, tol: .06, hint: 'First the chance that everything is there.', steps: [`Complete: $${plain(x / 100, 2)}^${a} \\times ${plain(y / 100, 2)}^${b} = ${plain(v / 100, 4)}$`, `$1 - ${plain(v / 100, 4)} = ${plain(100 - v, 1)}\\%$`] }; } },
    { s: 'Backup with a switch', make: r => { const a = r.int(85, 97), b = r.int(80, 95), s = r.int(85, 99), v = a + (100 - a) * s / 100 * b / 100; return { q: `The main supplier delivers with ${a}%. If he fails, somebody notices it in time with ${s}%, and then the second supplier delivers with ${b}%. What is the chance that you get the goods? Percent, one decimal.`, num: v, tol: .06, hint: 'Two paths: the main one works, or it fails <b>and</b> it is noticed <b>and</b> the second one works.', steps: [`Second path: $${plain(1 - a / 100, 2)} \\times ${plain(s / 100, 2)} \\times ${plain(b / 100, 2)} = ${plain((1 - a / 100) * s * b / 1e4, 4)}$`, `$${plain(a / 100, 2)} + ${plain((1 - a / 100) * s * b / 1e4, 4)} = ${plain(v, 1)}\\%$`] }; } },
    { s: 'Accept by mistake', make: r => { const N = r.int(20, 60), d = r.int(2, 5), n = r.int(3, 6), v = acc(N, d, n) * 100; return { q: `A delivery of ${N} boxes has ${d} damaged ones. You open ${n} at random. What is the chance that you find <b>at least one</b> of them? Percent, one decimal.`, num: 100 - v, tol: .06, hint: `Multiply ${n} fractions, starting with $\\frac{${N - d}}{${N}}$. Then the complement.`, steps: [`$${Array.from({ length: n }, (_, i) => `\\frac{${N - d - i}}{${N - i}}`).join(' \\cdot ')} = ${plain(v / 100, 4)}$`, `$1 - ${plain(v / 100, 4)} = ${plain(100 - v, 1)}\\%$`] }; } },
    { s: 'Two plans, one wet pallet', make: r => { const P = r.int(8, 30), k = r.int(3, P - 2), v = (P - k) / P * 100; return { q: `A delivery has ${P} pallets. One whole pallet is damaged, and you do not know which. You open one box on each of ${k} different pallets, chosen at random. What is the chance that you <b>miss</b> the damage? Percent, one decimal.`, num: v, tol: .06, hint: 'You miss it if the damaged pallet is not among those that you look at.', steps: [`${P - k} of ${P} pallets are not checked.`, `$${P - k}/${P} = ${plain(v, 1)}\\%$`] }; } },
    { s: 'Total probability', make: r => { const a = r.int(2, 6) * 10, b = r.int(1, 3) * 10, c = 100 - a - b, x = r.int(1, 4), y = r.int(2, 7), z = r.int(3, 12), v = (a * x + b * y + c * z) / 100; return { q: `Three suppliers send ${a}%, ${b}% and ${c}% of the parts. Their fault rates are ${x}%, ${y}% and ${z}%. What is the fault rate of all parts? Percent, two decimals.`, num: v, tol: .011, hint: 'Multiply along each path, then add.', steps: [`$${plain(a / 100, 1)} \\times ${x} + ${plain(b / 100, 1)} \\times ${y} + ${plain(c / 100, 1)} \\times ${z} = ${plain(v, 2)}\\%$`] }; } },
    { s: 'Who made it?', make: r => { const a = r.int(3, 8) * 10, x = r.int(1, 5), y = r.int(3, 12), v = (100 - a) * y / (a * x + (100 - a) * y) * 100; return { q: `Machine 1 makes ${a}% of the parts with ${x}% faults, machine 2 makes the rest with ${y}% faults. A part is faulty. What is the chance that machine 2 made it? Percent, one decimal.`, num: v, tol: .06, hint: 'Faulty parts from machine 2, divided by all faulty parts.', steps: [`Of 10,000 parts: $${a * 100} \\times ${plain(x / 100, 2)} = ${a * x}$ and $${(100 - a) * 100} \\times ${plain(y / 100, 2)} = ${(100 - a) * y}$ faulty ones`, `$${(100 - a) * y}/${a * x + (100 - a) * y} = ${plain(v, 1)}\\%$`] }; } },
    { s: 'After the alarm', make: r => { const p = r.pick([1, 2, 5, 10, 20]), h = r.pick([80, 85, 90, 95, 99]), f = r.pick([1, 2, 5, 8, 10]), v = post(p / 100, h / 100, f / 100) * 100; return { q: `${p}% of the boxes are damaged. A scanner gives an alarm for ${h}% of the damaged boxes and for ${f}% of the good ones. The alarm rings. What is the chance that the box is damaged? Percent, one decimal.`, num: v, tol: .06, hint: `Count 10,000 boxes: ${p * 100} are damaged.`, steps: [`Damaged with alarm: $${p * 100} \\times ${plain(h / 100, 2)} = ${p * h}$`, `Good with alarm: $${(100 - p) * 100} \\times ${plain(f / 100, 2)} = ${(100 - p) * f}$`, `$${p * h}/${p * h + (100 - p) * f} = ${plain(v, 1)}\\%$`] }; } },
    { s: 'After no alarm', make: r => { const p = r.pick([2, 5, 10, 20, 30]), h = r.pick([70, 80, 90, 95]), f = r.pick([2, 5, 10]), v = p * (100 - h) / (p * (100 - h) + (100 - p) * (100 - f)) * 100; return { q: `${p}% of the boxes are damaged. A scanner gives an alarm for ${h}% of the damaged boxes and for ${f}% of the good ones. There is <b>no</b> alarm. What is the chance that the box is damaged after all? Percent, two decimals.`, num: v, tol: .011, hint: `Damaged boxes without an alarm: ${100 - h}% of them.`, steps: [`Of 10,000 boxes, damaged without alarm: $${p * 100} \\times ${plain(1 - h / 100, 2)} = ${p * (100 - h)}$`, `Good without alarm: $${(100 - p) * 100} \\times ${plain(1 - f / 100, 2)} = ${(100 - p) * (100 - f)}$`, `$${p * (100 - h)}/${p * (100 - h) + (100 - p) * (100 - f)} = ${plain(v, 2)}\\%$`] }; } },
    { s: 'How many alarms are false?', make: r => { const n = r.int(5, 40) * 100, p = r.pick([1, 2, 4, 5]), h = r.pick([80, 90, 95]), f = r.pick([1, 2, 3, 5]), c = r.int(2, 9), v = n * ((p * h) + (100 - p) * f) / 1e4 * c, w = n * (100 - p) * f / 1e4 * c; return { q: `${fmt(n)} boxes pass a scanner each day. ${p}% are damaged. It gives an alarm for ${h}% of the damaged and ${f}% of the good ones. Each alarm needs a check of ${c} minutes. How many minutes a day are spent on <b>false</b> alarms? One decimal.`, num: w, tol: .06, hint: 'Only the good boxes with an alarm.', steps: [`Good boxes: $${n} \\times ${plain(1 - p / 100, 2)} = ${plain(n * (100 - p) / 100)}$`, `False alarms: $${plain(n * (100 - p) / 100)} \\times ${plain(f / 100, 2)} = ${plain(w / c, 2)}$`, `$${plain(w / c, 2)} \\times ${c} = ${plain(w, 1)}$ minutes`] }; } },
    { s: 'Odds and two signals', make: r => { const p = r.pick([1, 2, 5, 10, 20]), a = r.int(3, 20), b = r.int(2, 12), o = p / (100 - p) * a * b, v = o / (1 + o) * 100; return { q: `Before any signal, a machine has a problem with ${p}%. Two independent signals appear. Their likelihood ratios are ${a} and ${b}. What is the probability of a problem now? Percent, one decimal.`, num: v, tol: .06, hint: 'Odds before, times both ratios. Then back to a probability.', steps: [`Odds before: $${p}/${100 - p} = ${plain(p / (100 - p), 4)}$`, `Odds after: $${plain(p / (100 - p), 4)} \\times ${a} \\times ${b} = ${plain(o, 3)}$`, `$${plain(o, 3)}/(1 + ${plain(o, 3)}) = ${plain(v, 1)}\\%$`] }; } },
    { s: 'Act or wait?', make: r => { const c = r.int(1, 40) * 5, m = r.int(2, 80) * 10, k = r.int(0, 1), v = c / (c + m) * 100, P = r.int(3, 60); return k ? { q: `The chance of a damage is ${P}%. Acting for nothing costs ${c}. Doing nothing when there is a damage costs ${m}. How much does the <b>cheaper</b> choice cost on average? One decimal.`, num: Math.min((100 - P) * c, P * m) / 100, tol: .06, hint: 'Acting: $(1 - P)\\,c$. Doing nothing: $P\\,m$.', steps: [`Acting: $${plain(1 - P / 100, 2)} \\times ${c} = ${plain((100 - P) * c / 100, 1)}$`, `Doing nothing: $${plain(P / 100, 2)} \\times ${m} = ${plain(P * m / 100, 1)}$`, `The cheaper one: ${plain(Math.min((100 - P) * c, P * m) / 100, 1)}`] } : { q: `Acting for nothing costs ${c}. Doing nothing when there is a damage costs ${m}. From which probability of a damage on should you act? Percent, one decimal.`, num: v, tol: .06, hint: '$\\frac{c}{c + m}$', steps: [`$${c}/(${c} + ${m}) = ${plain(v, 1)}\\%$`] }; } },
    { s: 'Both fail, with a common cause', make: r => { const s = r.int(2, 12), a = r.int(5, 9) * 10, b = r.int(1, 5), M_ = { s: s / 100, a: a / 100, b: b / 100 }, k = r.int(0, 1), v = k ? both(M_) / marg(M_) ** 2 : both(M_) * 100; return { q: `In ${s}% of the weeks a port is closed. Then each of two suppliers fails with ${a}%, otherwise with ${b}%. Once you know the state of the port, they are independent. ${k ? 'How many times as high is the chance that both fail, compared with the simple multiplication? One decimal.' : 'What is the chance that both fail in the same week? Percent, two decimals.'}`, num: v, tol: k ? .06 : .011, hint: '$s\\,a^2 + (1 - s)\\,b^2$', steps: [`Both: $${plain(s / 100, 2)} \\times ${plain(a / 100, 1)}^2 + ${plain(1 - s / 100, 2)} \\times ${plain(b / 100, 2)}^2 = ${plain(both(M_), 5)}$${k ? '' : `, so ${plain(v, 2)}%`}`].concat(k ? [`One: $${plain(s / 100, 2)} \\times ${plain(a / 100, 1)} + ${plain(1 - s / 100, 2)} \\times ${plain(b / 100, 2)} = ${plain(marg(M_), 4)}$`, `$${plain(both(M_), 5)} / ${plain(marg(M_), 4)}^2 = ${plain(v, 1)}$`] : []) }; } },
    { s: 'Was it the storm?', make: r => { const s = r.int(2, 15), a = r.int(5, 9) * 10, b = r.int(2, 8), k = r.int(1, 2), x = s * (a / 100) ** k, y = (100 - s) * (b / 100) ** k, v = x / (x + y) * 100; return { q: `A storm comes in ${s}% of the weeks. A supplier fails with ${a}% in a storm and with ${b}% otherwise. This week ${k > 1 ? 'both of your suppliers have failed (they are independent once you know the weather)' : 'he has failed'}. What is the chance that there was a storm? Percent, one decimal.`, num: v, tol: .06, hint: k > 1 ? 'Two failures: square both chances. Then Bayes.' : 'Bayes, with 100 weeks.', steps: [`Storm and failure: $${s} \\times ${plain(a / 100, 1)}${k > 1 ? '^2' : ''} = ${plain(x, 4)}$ of 100 weeks`, `No storm and failure: $${100 - s} \\times ${plain(b / 100, 2)}${k > 1 ? '^2' : ''} = ${plain(y, 4)}$`, `$${plain(x, 4)}/${plain(x + y, 4)} = ${plain(v, 1)}\\%$`] }; } },
    { s: 'No failure so far', make: r => { const k = r.int(0, 1), n = r.int(8, 80), p = r.pick([1, 2, 3, 4, 5, 10]), v = k ? (1 - .05 ** (1 / n)) * 100 : Math.ceil(Math.log(.05) / Math.log(1 - p / 100) - 1e-9); return k ? { q: `${n} deliveries, none was late. Which rate of late deliveries would still give such a result with a chance of 5%? Percent, one decimal. Use the exact formula.`, num: v, tol: .06, hint: `$(1 - p)^{${n}} = 0.05$`, steps: [`$1 - p = 0.05^{1/${n}} = ${plain(.05 ** (1 / n), 4)}$`, `$p = ${plain(v, 1)}\\%$ (rule of three: ${plain(300 / n, 1)}%)`] } : { q: `How many deliveries without a single failure do you need, so that a failure rate of ${p}% would give such a result with a chance of at most 5%?`, num: v, tol: .1, hint: `$${plain(1 - p / 100, 2)}^n \\le 0.05$`, steps: [`$n \\ge \\ln 0.05 / \\ln ${plain(1 - p / 100, 2)} = ${plain(Math.log(.05) / Math.log(1 - p / 100), 1)}$`, `So ${v}. The rule of three gives ${plain(300 / p)}.`] }; } },
    { s: 'An estimate from few data', make: r => { const n = r.int(3, 40), s = r.int(Math.ceil(n * .5), n), k = r.int(0, 1), g = r.int(8, 19), v = k ? (s + g) / (n + 20) * 100 : (s + 1) / (n + 2) * 100; return { q: `A carrier was on time in ${s} of ${n} deliveries. ${k ? `From experience you start with 20 imaginary deliveries, ${g} of them on time.` : "Use Laplace's rule."} What is the estimate for the next delivery? Percent, one decimal.`, num: v, tol: .06, hint: k ? 'Add the imaginary deliveries to the real ones.' : '$\\frac{s + 1}{n + 2}$', steps: [k ? `$(${s} + ${g})/(${n} + 20) = ${s + g}/${n + 20} = ${plain(v, 1)}\\%$` : `$(${s} + 1)/(${n} + 2) = ${s + 1}/${n + 2} = ${plain(v, 1)}\\%$`] }; } }],
  quiz: [
    { q: 'How many different pairs can you choose from 8 warehouses?', num: 28, tol: .1, hint: '$\\frac{8 \\cdot 7}{2}$', why: '$56/2 = 28$. The pair A, B is the same as B, A.' },
    { q: '3 of 12 boxes are damaged. You open 2 at random. What is the chance that you find <b>at least one</b> damaged box? In percent, one decimal.', num: (1 - 36 / 66) * 100, tol: .06, hint: 'First the opposite: both are good.', why: '$1 - \\frac{9}{12} \\cdot \\frac{8}{11} = 1 - 0.545 = 45.5\\%$.' },
    { q: 'Each of 5 steps in a row works with 98%, independent of the others. What is the chance that the whole process works? In percent, one decimal.', num: .98 ** 5 * 100, tol: .06, hint: 'All five must work.', why: `$0.98^5 = ${plain(.98 ** 5 * 100, 1)}\\%$.` },
    { q: '40% of the orders are express. 10% of all orders are late, and 6% of all orders are express and late. What is the chance that an express order is late? In percent.', num: 15, tol: .05, hint: 'The world is now only the express orders.', why: '$6/40 = 15\\%$. More than the average of 10%, so the two are not independent.' },
    { q: '"Of our 50 complaints, 40 came from customers in the city. So city customers complain more." What is missing?', opts: [['How many customers live in the city at all', 'If 80% of the customers live there, 40 of 50 is exactly normal. The question needs $P(\\text{complaint} \\mid \\text{city})$, not the other direction.'], ['The reasons for the complaints', 'Interesting, but the comparison is wrong before that.'], ['Nothing. 40 is much more than 10', 'It compares $P(\\text{city} \\mid \\text{complaint})$. That is the wrong direction.']] },
    { q: '2% of the pallets have a wrong label. A scanner finds 90% of them and gives a false alarm for 3% of the correct ones. The alarm rings. What is the chance that the label is wrong? In percent, one decimal.', num: post(.02, .9, .03) * 100, tol: .06, hint: 'Count 1,000 pallets: 20 wrong and 980 correct.', why: `$\\frac{18}{18 + 29.4} = ${plain(post(.02, .9, .03) * 100, 1)}\\%$.` },
    { q: 'Two suppliers fail with 10% each. When is the chance that both fail at the same time equal to 1%?', opts: [['Only if their failures are independent', 'Then you may multiply. If they share a port or a raw material, it is more.'], ['Always, because $0.1 \\times 0.1 = 0.01$', 'This multiplication <b>is</b> the assumption of independence.'], ['Never', 'It is right if knowing one failure tells you nothing about the other.']] },
    { q: 'What is the chance to lose at least one of 200 parcels, if each is lost with 0.5%, independent of the others? In percent, one decimal.', num: (1 - .995 ** 200) * 100, tol: .06, hint: '$1 - (1 - p)^n$', why: `$1 - 0.995^{200} = ${plain((1 - .995 ** 200) * 100, 1)}\\%$, and not 100%.` },
    { q: 'From lesson T3: 80% of the deliveries take at most 5 days. You write this with a quantile. Which sentence is right?', opts: [['5 days is the 0.8-quantile, and $P(\\text{more than 5 days}) = 0.2$', 'A quantile turns a probability into a value. The complement gives the rest.'], ['5 days is the mean, and 80% is the standard deviation', 'Neither of the two is known here.'], ['5 days is the 0.2-quantile', 'Then only 20% would be that fast.']] },
    { q: 'Two deliveries have 3% damaged boxes. One has 200 boxes, the other 5,000. You open 40 boxes of each, chosen at random. For which one is it more likely that you find a damaged box?', opts: [['Almost the same for both', 'The number of boxes that you open protects you, not the share of the delivery.'], ['Clearly the small one, because 40 is 20% of it', 'It is a little more likely there, but the difference is small.'], ['Clearly the large one, because it has more damaged boxes', 'It also has more good ones. The share is the same.']] },
    { q: 'Before a test, the odds of a fault are 1 to 9. The test is positive, with a likelihood ratio of 18. Acting for nothing costs 100, a missed fault costs 300. What do you do?', opts: [['Act: the chance is now 67%, and the border is 25%', 'Odds after: $18/9 = 2$, so $2/3$. The border is $100/(100 + 300)$.'], ['Wait: before the test the chance was only 10%', 'The test has changed the odds from 1/9 to 2.'], ['Wait: 67% is not certain', 'You never need certainty. You need a chance above the border.']] },
    { q: 'A port closes in 5% of the weeks. Then each of two suppliers fails with 60%, otherwise never. What is the chance that both fail in the same week? In percent, one decimal.', num: 1.8, tol: .01, hint: '$s\\,a^2$, because without a closed port nobody fails.', why: '$0.05 \\times 0.36 = 1.8\\%$. The simple multiplication says $0.03^2 = 0.09\\%$.' },
    { q: 'A new carrier was on time in 4 of 4 deliveries. What does Laplace\'s rule say about the next one? In percent, one decimal.', num: 500 / 6, tol: .06, hint: '$\\frac{s + 1}{n + 2}$', why: '$5/6 = 83.3\\%$. Four deliveries are not enough to believe in 100%.' }],
  handoff: ['s3', 'You can now say how likely something is, and change your mind correctly when news arrives. The next lesson, S3, uses both T3 and T4 on real customers: what they wanted, what they cost, and who is served first. Later, T5 joins the two: a number that depends on chance, with its own mean and its own variance.'],
  figs: {
    draws(b) { figure(b, 'Open two boxes, many times', 'Two of the ten boxes are damaged. Each try shuffles them.'); let n = 0, miss = 0, last = null, hist = [], r = Model.rng(11); const top_ = el('<div class="tenbox" aria-hidden="true"></div>'), say = el('<p class="say" role="status"></p>'), draw = plot(b, 200, w => { const m = Math.max(50, n), X = v => 44 + v / m * (w - 58), Y = v => 168 - v * 152, st = Math.max(1, Math.floor(hist.length / 300)); return [0, .5, 1].map(v => `<path d="M44 ${Y(v)}H${w - 12}" stroke="var(--line)"/><text x="38" y="${Y(v) + 5}" text-anchor="end">${v * 100}%</text>`).join('') + (n > 60 ? `<path d="M44 ${Y(28 / 45)}H${w - 12}" stroke="var(--hot)" stroke-width="2" stroke-dasharray="5 4"/>` : '') + (n ? `<path d="${line(hist.map((v, i) => [X(i + 1), Y(v)]).filter((_, i) => i % st === 0 || i === hist.length - 1))}" fill="none" stroke="var(--teal)" stroke-width="3"/>` : '') + `<text x="44" y="192">0 tries</text><text x="${w - 12}" y="192" text-anchor="end">${fmt(m)}</text>`; }, 'Share of tries that missed the damage'); $('.plot', b).before(top_);
      const one = () => { const a = Array.from({ length: 10 }, (_, i) => i), pick = () => a.splice(Math.floor(r() * a.length), 1)[0], d = [pick(), pick()], a2 = Array.from({ length: 10 }, (_, i) => i), p2 = () => a2.splice(Math.floor(r() * a2.length), 1)[0], o = [p2(), p2()], hit = o.some(x => d.includes(x)); n++; miss += !hit; hist.push(miss / n); last = { d, o, hit }; }, show = () => { top_.innerHTML = Array.from({ length: 10 }, (_, i) => `<i class="${last?.o.includes(i) ? last.d.includes(i) ? 'bad' : 'ok' : ''}"></i>`).join(''); draw(); say.innerHTML = n ? `${fmt(n)} ${n === 1 ? 'try' : 'tries'}. The damage was missed in <b>${fmt(miss / n * 100, 1)}%</b> of them.` : 'Nothing opened yet.'; }, bt = (t, k) => { const x = el(`<button type="button"${k === 1 ? ' class="go"' : ''}>${t}</button>`); x.onclick = () => { for (let i = 0; i < k; i++) one(); show(); }; return x; }; controls(b, bt('Open two boxes', 1), bt('100 times', 100), bt('1,000 times', 1000)); b.append(say); show(); },
    given(b) { figure(b, `${N} flights in a table`, 'Bad: more than 60 minutes late, or never arrived. Choose what you already know.'); let k = 'none'; const o = el('<div class="scroll condt"></div>'), say = el('<p class="say" role="status"></p>'), V = { none: ['Nothing', () => 1, LA, N, 'P(bad)'], ev: ['It is an evening flight', (i) => i === 0, LE, EV, 'P(bad | evening)'], day: ['It leaves before 17:00', i => i === 1, LD, N - EV, 'P(bad | before 17:00)'], bad: ['It was bad', (i, j) => j === 0, LE, LA, 'P(evening | bad)'] }, T = [['17:00 or later', LE, EV - LE], ['Before 17:00', LD, N - EV - LD]], go = () => { const f = V[k][1]; o.innerHTML = `<table><thead><tr><th></th><th>Bad</th><th>Not bad</th></tr></thead><tbody>${T.map((t, i) => `<tr><th>${t[0]}</th>${[1, 2].map(j => `<td class="${f(i, j - 1) ? 'in' : 'out'}">${t[j]}</td>`).join('')}</tr>`).join('')}</tbody></table>`; say.innerHTML = `${V[k][4]} = ${V[k][2]} / ${V[k][3]} = <b>${pc(V[k][2] / V[k][3])}</b>`; }; b.append(o); controls(b, seg('You know', Object.entries(V).map(([i, v]) => [i, v[0]]), k, v => { k = v; go(); })); b.append(say); go(); },
    chain(b) { figure(b, 'In a row, or side by side', 'Each part works with the same chance, independent of the others.'); let n = 3, p = 95, k = 1; const say = el('<p class="say"></p>'), draw = plot(b, 150, w => { const cw = (w - 20) / n, bw = Math.min(70, cw - 14), h = k > 2 ? 26 : 34; return Array.from({ length: n }, (_, i) => { const x = 10 + i * cw + cw / 2; return `${i ? `<path d="M${x - cw + bw / 2} 70H${x - bw / 2}" stroke="var(--line)" stroke-width="4"/>` : ''}${Array.from({ length: k }, (_, j) => `<rect data-k="p${i}-${j}" x="${x - bw / 2}" y="${70 - k * (h + 5) / 2 + j * (h + 5)}" width="${bw}" height="${h}" rx="8" fill="${j ? 'var(--navy)' : 'var(--teal)'}"/>`).join('')}`; }).join(''); }, 'Parts in a row, with backups'), go = () => { draw(); const one = 1 - (1 - p / 100) ** k, v = one ** n; say.innerHTML = `Each step works with ${fmt(one * 100, k > 1 ? 2 : 0)}%. All ${n} steps: <b>${fmt(v * 100, 1)}%</b>. Out of 1,000 orders, ${fmt((1 - v) * 1000)} fail.`; }; controls(b, range('Steps in a row', { min: 1, max: 10, value: n }, v => { n = v; go(); }), range('One part works, percent', { min: 80, max: 99, value: p }, v => { p = v; go(); }), seg('Parts per step', [[1, 'No backup'], [2, 'One backup'], [3, 'Two backups']], k, v => { k = +v; go(); })); b.append(say); go(); },
    camera(b) { figure(b, '1,000 boxes', 'Every square is one box. The alarm rings for the filled ones.'); let p = 1, h = 95, f = 4; const g = el('<div class="thou" aria-hidden="true"></div>'), say = el('<p class="say" role="status"></p>'), go = () => { const D = Math.round(p * 10), a = Math.round(D * h / 100), z = Math.round((1000 - D) * f / 100), P = post(p / 100, h / 100, f / 100); g.innerHTML = Array.from({ length: 1000 }, (_, i) => `<i class="${i < a ? 'da' : i < D ? 'dn' : i < D + z ? 'ga' : ''}"></i>`).join(''); say.innerHTML = `${D} damaged boxes, ${a} with an alarm. ${1000 - D} good boxes, ${z} with an alarm. <b>After an alarm, the box is damaged with ${pc(P)}.</b>`; }; b.append(g, legend([['Damaged, alarm', 'var(--hot)'], ['Damaged, no alarm', 'var(--ink)'], ['Good, false alarm', 'var(--teal)'], ['Good, no alarm', 'var(--line)']])); controls(b, range('Damaged boxes, percent', { min: 1, max: 40, value: p }, v => { p = v; go(); }), range('Alarm if damaged, percent', { min: 50, max: 100, value: h }, v => { h = v; go(); }), range('Alarm if good, percent', { min: 0, max: 20, value: f }, v => { f = v; go(); })); b.append(say); go(); },
    oc(b) { figure(b, 'Chance to accept the delivery', 'It depends on how many boxes are damaged.'); let n = 50, p = 4; const Ns = [[1000, 'navy'], [200, 'teal']], say = el('<p class="say"></p>'), at = (N, q) => acc(N, Math.round(N * q / 100), Math.min(n, N)), draw = plot(b, 260, w => { const X = v => 44 + v / 15 * (w - 58), Y = v => 222 - v * 204; return [0, .25, .5, .75, 1].map(v => `<path d="M44 ${Y(v)}H${w - 12}" stroke="var(--line)"/><text x="38" y="${Y(v) + 5}" text-anchor="end">${v * 100}%</text>`).join('') + Ns.map(([N, c]) => `<path data-k="${c}" d="${line(Array.from({ length: 31 }, (_, i) => [X(i / 2), Y(at(N, i / 2))]))}" fill="none" stroke="var(--${c})" stroke-width="3.5"/>`).join('') + `<path data-k="v" d="M${X(p)} 10V222" stroke="var(--hot)" stroke-width="2" stroke-dasharray="5 4"/><circle data-k="c" cx="${X(p)}" cy="${Y(at(1000, p))}" r="8" fill="var(--hot)"/>${[0, 5, 10, 15].map(v => `<text x="${X(v)}" y="246" text-anchor="${v === 15 ? 'end' : 'middle'}">${v}%</text>`).join('')}`; }, 'Chance to accept against the share of damaged boxes'); b.append(legend([['Delivery of 1,000', 'var(--navy)'], ['Delivery of 200', 'var(--teal)']])); const go = () => { draw(); say.innerHTML = `Open ${n} boxes, ${p}% are damaged: the delivery of 1,000 is accepted with <b>${pc(at(1000, p), 1)}</b>, the delivery of 200 with ${pc(at(200, p), 1)}.`; }; controls(b, range('Boxes that you open', { min: 5, max: 100, step: 5, value: n }, v => { n = v; go(); }), range('Damaged, percent', { min: 0, max: 15, value: p }, v => { p = v; go(); })); b.append(say); go(); },
    storm(b) { figure(b, 'Both suppliers fail in the same week', 'Compare the simple multiplication with the truth.'); const m = { s: 4, a: 80, b: 2 }; const o = el('<div></div>'), say = el('<p class="say"></p>'), go = () => { const M_ = { s: m.s / 100, a: m.a / 100, b: m.b / 100 }, one = marg(M_), t = both(M_), x = one ** 2; flow(o, hbars([['One supplier fails', one * 100, 'teal'], ['Both, multiplied', x * 100, 'teal'], ['Both, in truth', t * 100, 'hot']], Math.max(one * 115, 1), 2, '%')); say.innerHTML = x > 0 ? `The truth is <b>${fmt(t / x, 1)} times</b> the simple result. With ${WK} weeks, both fail ${t * WK >= 1 ? `${fmt(t * WK, 1)} times a year` : t > 0 ? `about once in ${fmt(1 / (t * WK), 0)} years` : 'never'}.` : 'Nobody ever fails here.'; }; b.append(o); controls(b, range('Weeks with a storm, percent', { min: 0, max: 20, value: m.s }, v => { m.s = v; go(); }), range('Fails in a storm, percent', { min: 0, max: 100, step: 5, value: m.a }, v => { m.a = v; go(); }), range('Fails in a normal week, percent', { min: 0, max: 10, value: m.b }, v => { m.b = v; go(); })); b.append(say); go(); },
    ladder(b) { figure(b, 'From the first doubt to certainty', 'Each alarm multiplies the odds.'); let p = 1, f = 4; const o = el('<div></div>'), say = el('<p class="say"></p>'), go = () => { const r = 95 / f, v = [0, 1, 2, 3].map(k => { const x = p / (100 - p) * r ** k; return x / (1 + x); }); flow(o, hbars(v.map((x, i) => [i ? `After alarm ${i}` : 'Before', x * 100, i ? 'hot' : 'teal']), 112, 1, '%')); say.innerHTML = `Each alarm multiplies the odds by 95/${f} = <b>${fmt(r, 1)}</b>, if the alarms are independent.`; }; b.append(o); controls(b, range('Damaged before, percent', { min: 1, max: 30, value: p }, v => { p = v; go(); }), range('Alarm if good, percent', { min: 1, max: 40, value: f }, v => { f = v; go(); })); b.append(say); go(); },
    points(b) { figure(b, 'Random points on a line', 'The marker is the unknown rate. A delivery is good if it falls to the left of it.'); let n = 5, seed = 4; const say = el('<p class="say"></p>'), pts = () => { const r = Model.rng(seed); return { m: .08 + .84 * r(), d: Array.from({ length: n }, r) }; }, draw = plot(b, 150, w => { const { m, d } = pts(), X = v => 12 + v * (w - 24), c = [0, ...d, m, 1].sort((x, y) => x - y); return c.slice(1).map((v, i) => `<path data-k="s${i}" d="M${X(c[i]) + 1.5} 70H${Math.max(X(c[i]) + 2, X(v) - 1.5)}" stroke="var(--${v <= m ? 'teal' : 'line'})" stroke-width="12"/>`).join('') + d.map((v, i) => `<circle data-k="d${i}" cx="${X(v)}" cy="70" r="8" fill="var(--${v < m ? 'navy' : 'hot'})"/>`).join('') + `<path data-k="m" d="M${X(m)} 50V90" stroke="var(--ink)" stroke-width="4"/><text class="b" x="${X(m)}" y="38" text-anchor="${m > .85 ? 'end' : m < .15 ? 'start' : 'middle'}">marker</text><text x="12" y="128">0</text><text x="${w - 12}" y="128" text-anchor="end">1</text>`; }, 'Random points and a marker'); b.append(legend([['Good delivery', 'var(--navy)'], ['Late delivery', 'var(--hot)'], ['Pieces that mean "good"', 'var(--teal)']])); const go = () => { draw(); const { m, d } = pts(), s = d.filter(v => v < m).length; say.innerHTML = `${n} deliveries, ${s} good. ${n + 2} pieces, ${s + 1} of them on the left: the next one is good with <b>${s + 1}/${n + 2} = ${pc((s + 1) / (n + 2))}</b>.`; }, x = el('<button type="button" class="go">Throw new points</button>'); x.onclick = () => { seed++; go(); }; controls(b, range('Deliveries', { min: 0, max: 15, value: n }, v => { n = v; go(); }), x); b.append(say); go(); },
    rank(b) { figure(b, '40 suppliers, all with the same true rate of 90%', 'Each dot is one supplier. The five best and the five worst are marked.'); let k = 'raw', seed = 6; const say = el('<p class="say"></p>'), data = () => { const r = Model.rng(seed); return Array.from({ length: 40 }, (_, i) => { const n = Math.round(4 * 75 ** (i / 39)); let s = 0; for (let j = 0; j < n; j++) s += r() < .9; return { i, n, s, v: k === 'raw' ? s / n : (s + 18) / (n + 20) }; }); }, draw = plot(b, 260, w => { const D = data(), o = [...D].sort((x, y) => x.v - y.v || x.n - y.n), lo = new Set(o.slice(0, 5).map(x => x.i)), hi = new Set([...D].sort((x, y) => y.v - x.v || x.n - y.n).slice(0, 5).map(x => x.i)), X = n => 48 + Math.log(n / 4) / Math.log(75) * (w - 66), Y = v => 218 - (Math.max(.2, v) - .2) / .82 * 204; return [.2, .4, .6, .8, .9, 1].map(v => `<path d="M44 ${Y(v)}H${w - 10}" stroke="var(--line)"/><text x="38" y="${Y(v) + 5}" text-anchor="end">${Math.round(v * 100)}%</text>`).join('') + `<path d="M44 ${Y(.9)}H${w - 10}" stroke="var(--ink)" stroke-width="2" stroke-dasharray="5 4"/>` + D.map(x => `<circle data-k="s${x.i}" cx="${X(x.n)}" cy="${Y(x.v)}" r="6.5" fill="var(--${lo.has(x.i) ? 'hot' : hi.has(x.i) ? 'navy' : 'teal'})" opacity="${lo.has(x.i) || hi.has(x.i) ? 1 : .45}"/>`).join('') + [4, 10, 30, 100, 300].map(n => `<text x="${X(n)}" y="244" text-anchor="${n === 300 ? 'end' : 'middle'}">${n}</text>`).join(''); }, 'Rate of good deliveries against number of deliveries'); b.append(legend([['Five best', 'var(--navy)'], ['Five worst', 'var(--hot)']])); const go = () => { draw(); const D = data(), v = D.map(x => x.v), top = [...D].sort((x, y) => y.v - x.v || x.n - y.n).slice(0, 5), low = [...D].sort((x, y) => x.v - y.v || x.n - y.n).slice(0, 5); say.innerHTML = `From left to right: number of deliveries. The values go from ${pc(Math.min(...v))} to ${pc(Math.max(...v))}. The five best have ${top.map(x => x.n).sort((x, y) => x - y).join(', ')} deliveries, the five worst ${low.map(x => x.n).sort((x, y) => x - y).join(', ')}.`; }, x = el('<button type="button">New year, new luck</button>'); x.onclick = () => { seed++; go(); }; controls(b, seg('Estimate', [['raw', 'Simple share'], ['adj', 'With 20 imaginary deliveries']], k, v => { k = v; go(); }), x); b.append(say); go(); } } }; }
