/* T17: Markov chains. The machine, the customers of the web shop, the shelf and the forklifts are invented. The crackers are real: 3,292 purchases of 136 households (crackers.txt, source `jvc`). */
{ const R = String.raw, { sum, mean } = Stat, IMP = 'import numpy as np\nimport pandas as pd\n', root = Math.sqrt,
  plain = (x, d = 0) => fmt(x, d).replace(/,/g, '').replace('−', '-'), pc = (x, d = 0) => fmt(x * 100, d) + '%',
  tab = (h, rows) => `<div class="scroll"><table>${h.some(Boolean) ? `<thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead>` : ''}<tbody>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,
  code = s => `<pre class="ex"><code>${s}</code></pre>`,
  mat = M => `\\begin{pmatrix}${M.map(r => r.map(x => plain(x, Number.isInteger(x) ? 0 : 2)).join('&')).join('\\\\')}\\end{pmatrix}`,
  /* one step: shares times table */
  step = (p, P) => P[0].map((_, j) => sum(p.map((x, i) => x * P[i][j]))),
  longRun = P => { let p = P.map(() => 1 / P.length); for (let k = 0; k < 4000; k++) p = step(p, P); return p; },
  uni = r => (r.int(0, 999999) + .5) / 1e6,
  MACHINE = [[.92, .07, .01], [0, .8, .2], [.6, 0, .4]],
  CLIENT = [[.7, .25, .05], [.2, .5, .3], [0, 0, 1]],
  fact = n => n < 2 ? 1 : n * fact(n - 1), pois = (l, k) => Math.exp(-l) * l ** k / fact(k),
  /* the shelf: order up to S if s or fewer are left. Returns the table and the cost of each state */
  shelf = (s, S, l = 1.5) => { const T = [], c = []; for (let x = 0; x <= S; x++) { const y = x <= s ? S : x, row = Array(S + 1).fill(0); let k = x <= s ? 30 : 0; for (let d = 0; d < 30; d++) { const p = pois(l, d), z = Math.max(0, y - d); row[z] += p; k += p * (1.5 * z + 25 * Math.max(0, d - y)); } T.push(row); c.push(k); } return { T, c }; },
  /* n machines, c mechanics: shares of the time with 0, 1, … broken */
  crew = (N, c, f, m) => { const q = [1]; for (let n = 1; n <= N; n++) q.push(q[n - 1] * (N - n + 1) * f / (Math.min(n, c) * m)); const s = sum(q); return q.map(x => x / s); },
  /* the same brand again, 1 … 12 purchases later: real households, and what the chain says (Nabisco, private label) */
  AGAIN = { N: [[.842, .831, .841, .842, .852, .852, .853, .856, .849, .8547, .841, .865], [.842, .745, .682, .640, .611, .591, .576, .566, .558, .553, .549, .546], .538], P: [[.805, .803, .787, .793, .788, .780, .784, .788, .781, .795, .799, .802], [.805, .669, .573, .503, .453, .417, .391, .372, .358, .348, .341, .336], .321] };
Lessons.t17 = { code: 'T17', title: 'Markov chains', cpim: null,
  lead: 'A machine is good, worn or broken. Tomorrow depends only on today. This one sentence is enough to know, without any simulation, how much of the next ten years it will be broken. And then 136 real households buy crackers, and show what happens when the sentence is wrong.',
  strands: ['math', 'sc', 'data'],
  days: [
    ['Only today counts', ['machine', 'table', 'poem', 'drill1'], 65, 'You will write a machine, a customer or a text as one table, and look several days ahead.'],
    ['The long run', ['forget', 'balance', 'speed', 'drill2'], 70, 'You will calculate the share of each state for ever, and how fast the beginning is forgotten.'],
    ['When does the long run exist?', ['traps', 'swing', 'shrink', 'drill3'], 60, 'You will know the two things that can go wrong, and prove that nothing else can.'],
    ['How long until …?', ['first', 'ends', 'worth', 'drill4'], 70, 'You will calculate the time to the next breakdown, and what a customer is worth.'],
    ['The shelf is a chain, too', ['shelf', 'price', 'best', 'drill5'], 65, 'You will find the best ordering rule by calculation, without a single simulated week.'],
    ['136 households', ['crackers', 'ten', 'who', 'drill6'], 75, 'You will test a chain with real purchases, and catch it in a big mistake.'],
    ['Rates and decisions', ['rates', 'crew', 'service', 'mail', 'drill7'], 80, 'You will connect chains with queues, decide about mechanics and service, and write three letters.']],
  sections: [
    { id: 'machine', lens: 'sc', title: 'Good, worn, broken', html: R`
<p>A packing machine has three states. When it is <b>good</b>, it stays good until tomorrow with 92%. With 7% it becomes worn, with 1% it breaks at once. When it is <b>worn</b>, it still works, but it breaks with 20%. Nothing heals by itself. When it is <b>broken</b>, the mechanic is there, and the machine is good again tomorrow with 60%. (All numbers are invented.)</p>
<div data-fig="walk"></div>
<p>Let some days pass. Sometimes there is no trouble for weeks, and sometimes it is broken three times in a month. The manager asks a simple question: <b>"For how many percent of the time will it be broken, over the years?"</b> Try to say it from the three sentences above. It is neither 1% nor 20%, and it is no mean of them, because all states play into each other.</p>
<p>You could simulate it (R9). But here is a shorter way, and it gives the exact answer. This machine has a special property: tomorrow depends <b>only on today</b>. It does not matter how old it is, or how often it was broken last year. All that counts is the state in which it is now.</p>
<p>A process like this is called a [[Markov chain::A process that jumps between states. The chances for the next state depend only on the present state, not on the way there]]. You have met one already. The staircase of R8 was one, and the pallets of T16, too. In this lesson we look at the idea itself. It is not a law of nature. It is a simplification, and in Part 6 it will fail before your eyes. But if you choose the states well, it is often good enough, and then a pencil can replace a thousand simulated years.</p>
<div data-ask="0"></div>` },
    { id: 'table', lens: 'math', title: 'Everything in one table', html: R`
<p>Three sentences are hard to calculate with. Write the chances into a table. The row says where you are today, the column where you are tomorrow:</p>
$$P = \begin{pmatrix} 0.92 & 0.07 & 0.01 \\ 0 & 0.80 & 0.20 \\ 0.60 & 0 & 0.40 \end{pmatrix} \begin{matrix} \text{good} \\ \text{worn} \\ \text{broken} \end{matrix}$$
<p>Each row has the sum 1, because the machine must be somewhere tomorrow. This is a [[transition matrix::A table with the chances to go from each state (row) to each state (column) in one step. Each row has the sum 1]].</p>
<p>The table knows tomorrow. What about the day <b>after</b> tomorrow? From good to broken in two days there are three ways, over each of the three states. Multiply along each way, and add the ways (T4):</p>
$$\underbrace{0.92 \cdot 0.01}_{\text{over good}} + \underbrace{0.07 \cdot 0.20}_{\text{over worn}} + \underbrace{0.01 \cdot 0.40}_{\text{over broken}} = 0.027$$
<p>Look at what you have just done with your pencil. Row times column! This is the product of matrices from T12. Here you see why the product was defined in this strange way: it goes through all the ways in between. So the table for two days is $P^2$, and for $n$ days</p>
$$\boxed{\ P(\text{from } i \text{ to } j \text{ in } n \text{ days}) = \left(P^n\right)_{ij}\ }$$
<p>And if you have 100 machines, 80 good, 15 worn and 5 broken? Write the shares as a <b>row</b>, $p = (0.80, 0.15, 0.05)$. Tomorrow it is $pP$, and in $n$ days $pP^n$. One table, and you can look as far ahead as you like.</p>
<div data-run="0"></div>
<div data-ask="1"></div>` },
    { id: 'poem', lens: 'data', title: 'It began with a poem', html: R`
<p>In our example, the chances were given. Where do they come from in reality? You count. The first person who did this was Andrei Markov himself. In 1913, he took the first 20,000 letters of Pushkin's novel in verse "Eugene Onegin", and marked each one by hand, as a vowel or a consonant. {{hay}}</p>
${tab(['', 'then a vowel', 'then a consonant', 'Chance of a vowel'], [['after a vowel', '1,104', '7,534', '<b>12.8%</b>'], ['after a consonant', '7,535', '3,827', '<b>66.3%</b>']])}
<p>43% of all letters are vowels. If letters were independent like dice, each row would say 43%. They are not: after a vowel, a consonant is likely. Why would a mathematician do such boring work? Markov wanted to show that the laws of large numbers also work for things that depend on each other. A colleague had said that this was impossible. By the way, he had made the first language model. Today's programs that write texts still do the same thing, only with a much larger "today".</p>
<p>The estimate is as simple as it can be: <b>count each pair, and divide by the sum of the row.</b> And its error? You may be tempted to say "20,000 letters, so it is exact". But each row is a sample of its own. If you have seen a state only 20 times, its row is uncertain, no matter how long the whole list is (T10). In a list of a good machine, this is the row that you need most: what happens after "broken".</p>
<div data-run="1"></div>
<div data-ask="2"></div>` },
    { id: 'drill1', lens: 'math', title: 'Practice: tables', html: '<div data-drills="0-4"></div>' },
    { id: 'forget', lens: 'math', title: 'The machine forgets', html: R`
<p>Back to the manager and his years. We can look far ahead now, so let us do it. Take three machines. One is good today, one is worn, one is broken. How likely is each of them broken in $n$ days? Look at the last column of $P, P^2, P^3, \dots$ What do you expect after a month: will the machine that is broken today still be the worst?</p>
<div data-fig="forget"></div>
<p>At the beginning, the three curves are very different. After 20 days, they lie on top of each other, at <b>9.0%</b>. The table $P^{20}$ has three equal rows:</p>
$$P^{20} \approx \begin{pmatrix} 0.674 & 0.236 & 0.090 \\ 0.674 & 0.236 & 0.090 \\ 0.674 & 0.236 & 0.090 \end{pmatrix}$$
<p>Read this slowly. The rows are the starts, and they are equal. In 20 days, it does not matter any more how the machine is <b>today</b>. The chance to be broken is 9%, whatever you see now. The chain has forgotten its beginning, as the simulation in R9 has forgotten the empty yard.</p>
<p>This is the answer for the manager. In the long run, the machine is broken 9% of the time: about 33 days a year. And it is also a warning about forecasts. For tomorrow, the state of today is worth much. For next month, it is worth nothing, and the best forecast is the long-run share.</p>
<div data-ask="3"></div>` },
    { id: 'balance', lens: 'math', title: 'One equation for the long run', html: R`
<p>We found 9% by multiplying a table 20 times. This is a little like finding the top of a hill by walking until you are tired. Is there a direct way? Call the long-run shares $\pi$ (the Greek p). What do we know about them? If they do not change any more, then one more day changes nothing:</p>
$$\boxed{\ \pi = \pi P, \qquad \textstyle\sum \pi_i = 1\ }$$
<p>This is the [[stationary distribution::Shares of the states that do not change from one step to the next: π = πP]]. The machine itself does not rest, it jumps every few days. Only the shares rest, as with the pallets in T16. Write the equation for "worn" and for "broken", and read them as a <b>balance</b>: what flows in is what flows out.</p>
$$\begin{aligned} \text{worn:} && 0.07\,\pi_G &= 0.20\,\pi_W &&\Rightarrow \pi_W = 0.35\,\pi_G \\ \text{broken:} && 0.01\,\pi_G + 0.20\,\pi_W &= 0.60\,\pi_B &&\Rightarrow \pi_B = 0.1333\,\pi_G \end{aligned}$$
<p>The sum must be 1, so $\pi_G\,(1 + 0.35 + 0.1333) = 1$. This gives $\pi_G = 0.674$, $\pi_W = 0.236$ and $\pi_B = 0.090$, and you needed only a pencil.</p>
<p>And what does the balance for "good" say? It gives nothing new, because if all other states are in balance, the last one must be, too. So with $n$ states, $n - 1$ balances are enough, and the sum 1 is the last equation. In a program, replace one equation by the sum, and let <code>np.linalg.solve</code> do the rest (T13).</p>
<p>You know this idea from R8: there, the queue went up as often as down. A queue is a Markov chain, too, and "as often up as down" was its balance.</p>
<div data-run="2"></div>
<div data-ask="4"></div>` },
    { id: 'speed', lens: 'math', title: 'How fast is it forgotten?', html: R`
<p>The long run is 9%. But how long is it until the long run? For our machine, 20 days were enough. Look at $\pi P = 1 \cdot \pi$ with the eyes of T16. $\pi$ is an <b>eigenvector</b> of the table (from the left), with the eigenvalue 1. Every transition matrix has this eigenvalue, because all its rows have the sum 1.</p>
<p>And what are the other eigenvalues? For our machine, they are 0.685 and 0.435. Now use the plan of T16. You may write each start as $\pi$ plus a rest, and in each step the rest is multiplied with these numbers. So after $n$ days, what is left of the beginning is about $0.685^n$:</p>
${tab(['Days', '1', '5', '10', '20', '30'], [['$0.685^n$', '0.685', '0.151', '0.023', '0.0005', '0.00001']])}
<p>So <b>the second eigenvalue is the memory of the chain</b>. 0.685 means: after one week, 7% of the beginning is left. For the pallets in T16, it was 0.6. If it is 0.99, the chain needs months. This also tells you how long the warm-up of a simulation must be, and how much neighbors have in common.</p>
<p>With two states you can see everything in one line. If you leave state 1 with the chance $a$, and state 2 with the chance $b$:</p>
$$\pi = \left(\frac{b}{a + b},\ \frac{a}{a + b}\right), \qquad \lambda_2 = 1 - a - b$$
<p>This small formula knows all kinds of memory. If $a + b = 1$, then $\lambda_2 = 0$, and everything is forgotten after one step: both rows of the table are equal, and today says nothing about tomorrow. If $a$ and $b$ are tiny, $\lambda_2$ is close to 1, and the state holds for a long time. If both are 1, then $\lambda_2 = -1$: the chain jumps to and fro, for ever, and forgets nothing. You will meet this case in the next part.</p>
<div data-run="3"></div>
<div data-ask="5"></div>` },
    { id: 'drill2', lens: 'math', title: 'Practice: the long run', html: '<div data-drills="5-9"></div>' },
    { id: 'traps', lens: 'math', title: 'Problem 1: doors that open only one way', html: R`
<p>We have spoken as if every chain had <b>one</b> long run. This is a claim, and we must test it. Two things can go wrong. The first one: a part of the states that you can enter, but never leave.</p>
<p>A container goes to port A or to port B, and then it travels between the depots of this port for ever. Where will it be in the long run? It depends on the first day! There are two long runs, one for each side. The equation $\pi = \pi P$ still has solutions, but too many of them. A program would give you one of them and say nothing about the others.</p>
<p>Or a customer leaves for ever. The state "gone" has the row $(0, 0, 1)$, so in the long run, everybody is gone. That is true, but it is not useful. The interesting questions are others: how long does it take, and what happens before? This is Part 4.</p>
<p>So the first condition is: <b>from every state you can come to every other state</b>, perhaps in several steps. Such a chain is called [[irreducible::From every state, every other state can be reached, perhaps in several steps]]. Draw the arrows, and check with your finger. For our machine: good → worn → broken → good. A circle through all states is always enough.</p>
<div data-ask="6"></div>` },
    { id: 'swing', lens: 'math', title: 'Problem 2: the pendulum', html: R`
<p>Is a circle enough for everything? Here is one, the smallest that exists. A truck drives from Hanoi to Hai Phong on one day, and back on the next. On Monday it is in Hanoi. Where is it in 1,000 days? You know it exactly. It is in Hanoi, because 1,000 is even. So this chain never forgets. It swings.</p>
<div data-fig="swing"></div>
<p>The shares of <b>time</b> still exist, half here and half there. And $\pi = (\frac12, \frac12)$ solves the equation. But $P^n$ does not come to rest. Such a chain is [[periodic::You can come back to a state only after 2, 4, 6 … steps (or 3, 6, 9 …). Then the chances for a certain day never come to rest]].</p>
<p>Now move the slider a little: with 5% the truck stays where it is for a day. How long will the swinging last? After some weeks, nobody can say any more where it is. One lazy day is enough to mix even and odd. A single state with a loop to itself makes the whole chain forget. Real life has nearly always such loops, so you will seldom meet this second problem. But it is good to know why.</p>
<div data-ask="7"></div>` },
    { id: 'shrink', lens: 'math', title: 'And nothing else can go wrong', html: R`
<p>Two things can go wrong. Is there perhaps a third one that we have not thought of? Only a proof can tell us, and here it is, almost as Markov did it. Suppose that all entries of the table are at least $\varepsilon &gt; 0$: from everywhere to everywhere in one step.</p>
<p>Look at <b>one column</b> of $P^n$, for example "broken in $n$ days". It has one number for each start. Let $M_n$ be the largest of them and $m_n$ the smallest. "The chain forgets its start" means that all these numbers become equal. So we want to show that $M_n$ and $m_n$ meet.</p>
<p>Take one more day <b>at the beginning</b>, $P^{n+1} = P \cdot P^n$. So each new number is a weighted mean of the old numbers in this column, with a row of $P$ as the weights. A mean is never outside, so the largest can only fall and the smallest can only rise. But how much do they move? Every weight is at least $\varepsilon$. So even the largest mean must give at least the weight $\varepsilon$ to the smallest number $m_n$, and at most $1 - \varepsilon$ to the rest, which is not above $M_n$:</p>
$$M_{n+1} \le \varepsilon\, m_n + (1 - \varepsilon)\, M_n, \qquad m_{n+1} \ge \varepsilon\, M_n + (1 - \varepsilon)\, m_n$$
<p>Subtract the second line from the first one:</p>
$$M_{n+1} - m_{n+1} \;\le\; (1 - 2\varepsilon)\,(M_n - m_n)$$
<p>The gap shrinks by a fixed factor each day, so it goes to 0. And because the largest number can only fall and the smallest can only rise, both go to the <b>same</b> number, whatever the start. This number is $\pi_j$. $\blacksquare$</p>
<div data-fig="shrink"></div>
<p>You will object: our machine has zeros in its table. But $P^2$ has none. Then use the proof for $P^2$, in steps of two days. If some power of the table has no zero, the long run exists. And this is exactly the case if the chain is irreducible and not periodic. So there is no third problem.</p>
<div data-ask="8"></div>` },
    { id: 'drill3', lens: 'math', title: 'Practice: existence', html: '<div data-drills="10-14"></div>' },
    { id: 'first', lens: 'math', title: 'How long until it breaks?', html: R`
<p>Shares are one kind of answer. The people at the machine ask another one: "It is good today. How long do we have?" So they want to know how many days it takes, on average, until it is broken for the first time. Call this $m_G$, and from a worn machine $m_W$. You could follow all possible ways, but there are infinitely many. Instead, think only <b>one day ahead</b>. One day passes for sure. Then you are somewhere, and you wait from there:</p>
$$\begin{aligned} m_W &= 1 + 0.80\, m_W &&\Rightarrow m_W = 5 \\ m_G &= 1 + 0.92\, m_G + 0.07\, m_W &&\Rightarrow m_G = \frac{1.35}{0.08} = 16.9 \end{aligned}$$
<p>(If it breaks tomorrow, nothing is added.) About 17 days for a good machine, 5 for a worn one. Look at the trick once more. The unknown number stands on both sides, and just this makes it possible to calculate it. "Take one step, then use the same unknown again" is the key to the next lesson, too.</p>
<div data-fig="first"></div>
<p>An average hides a lot. A good machine breaks within one week with 24%, but it also runs for more than 40 days with 6%.</p>
<p>Now comes a free check, and it connects the two kinds of answers. From "broken" back to "broken" it takes $1 + 0.60 \cdot 16.875 = 11.125$ days on average. And $1/11.125 = 0.0899$, which is $\pi_B$! It is no accident, because a state that comes back every 11.1 days is there in one of 11.1 days.</p>
$$\pi_j = \frac{1}{\text{average time from } j \text{ back to } j}$$
<div data-run="4"></div>
<div data-ask="9"></div>` },
    { id: 'ends', lens: 'math', title: 'Chains with an end', html: R`
<p>We come back to the first problem of Part 3, the states that nobody leaves. A web shop looks at its customers each month. <b>Active</b> means that he has bought something this month, <b>asleep</b> that he has not. And some are <b>gone</b> for ever.</p>
$$P = \begin{pmatrix} 0.70 & 0.25 & 0.05 \\ 0.20 & 0.50 & 0.30 \\ 0 & 0 & 1 \end{pmatrix} \begin{matrix} \text{active} \\ \text{asleep} \\ \text{gone} \end{matrix}$$
<p>"Gone" is an [[absorbing state::A state that is never left, such as "sold", "gone" or "paid"]]. The long run is boring, because all are gone. But the shop lives from what happens <b>before</b>. How many months will a customer be active, before he is gone?</p>
<p>Cut the last state off, and keep the part $Q$ with the states that are still alive. He is there now (1), perhaps next month ($Q$), perhaps in two months ($Q^2$). Add it all up. It is a geometric series, but with tables:</p>
$$N = I + Q + Q^2 + \dots = (I - Q)^{-1} = \begin{pmatrix} 0.30 & -0.25 \\ -0.20 & 0.50 \end{pmatrix}^{-1} = \begin{pmatrix} 5 & 2.5 \\ 2 & 3 \end{pmatrix}$$
<p>(Multiply $N(I - Q)$ and nearly everything cancels, as in T2.) This is called the [[fundamental matrix::N = (I − Q)⁻¹. It says how many steps the chain spends in each state before it is absorbed]]. Read the first row: a customer who is active today will be active for <b>5 months</b> in total and asleep for 2.5. After 7.5 months he is gone.</p>
<p>Compare it with a naive answer. "He stays active with 70%, so he is active for $\frac{1}{0.3} = 3.3$ months." This is only his first visit. Some sleepers wake up again, and the table has counted them, too.</p>
<div data-fig="ends"></div>
<div data-ask="10"></div>` },
    { id: 'worth', lens: 'sc', title: 'What is a sleeping customer worth?', html: R`
<p>Months become money. In each active month, a customer brings 20 euros of margin. So an active customer is worth $5 \cdot 20 = 100$ euros, and a sleeping one $2 \cdot 20 = 40$. This is the [[customer lifetime value::The margin that a customer will still bring until he is gone, on average]], calculated with one small table.</p>
<p>Now you can price decisions. Waking up a customer turns 40 into 100, so it is worth <b>60 euros</b>. So a coupon for 10 euros pays, if it wakes at least one of six sleepers <b>who would not wake up by themselves</b>. (You remember K8: 20% of them come back anyway. Without a coin, you will count them as your success.)</p>
<p>And what is the best place to improve? Suppose you can change one number of the table by 5 points. Would you rather keep active customers awake, or wake up more sleepers? If fewer active customers fall asleep (0.25 → 0.20, the rest stays active), a customer is worth 118 in place of 100. If more sleepers wake up (0.20 → 0.25, fewer sleep on), he is worth 107.</p>
<p>Keeping is better than winning back, in this shop. The words "in this shop" are important: it is a result of these numbers, and not a wisdom for all shops. But you can test each arrow with one line of code. The arrow with the largest effect deserves your attention.</p>
<div data-run="5"></div>
<div data-ask="11"></div>` },
    { id: 'drill4', lens: 'sc', title: 'Practice: times and values', html: '<div data-drills="15-19"></div>' },
    { id: 'shelf', lens: 'sc', title: 'The stock on Sunday evening', html: R`
<p>Machines and customers were easy, because their states had names. Now a place where you would not look for a chain. A spare part is sold about 1.5 times a week (Poisson). Every Sunday evening you count the shelf. The rule: if <b>s = 1</b> or fewer pieces are left, order so many that <b>S = 4</b> are there on Monday morning. (S7 called this an (s, S) rule. Here the delivery comes overnight.) If there are more, do nothing.</p>
<p>The stock on Sunday is a Markov chain! If you know how many are there tonight, then the rule and the demand of the next week decide the rest, and the past does not help. So write the table. Begin with 2 pieces, for which nothing is ordered. No sale (22%) leaves 2, one sale (33%) leaves 1, and two <b>or more</b> (44%) leave 0.</p>
${tab(['Tonight', 'Next Sunday 0', '1', '2', '3', '4'], [['0 or 1 (order up to 4)', '0.07', '0.13', '0.25', '0.33', '0.22'], ['2', '0.44', '0.33', '0.22', '0', '0'], ['3', '0.19', '0.25', '0.33', '0.22', '0'], ['4', '0.07', '0.13', '0.25', '0.33', '0.22']])}
<p>Two rows are equal. Do you see why? With 0, with 1 and with 4 pieces tonight, the week begins with 4.</p>
<p>The long run is $\pi = (0.19,\ 0.21,\ 0.26,\ 0.22,\ 0.12)$. So in 40% of the weeks you order, and on 19% of the Sundays the shelf is empty.</p>
<p>You see here what a good <b>state</b> is: everything from the past that still matters for the future, and nothing else. If the delivery took two weeks, the stock alone would not be enough. You would have to know what is on its way, and the state would be a pair. So "is it a Markov chain?" is often the wrong question. Ask: "What must I write down, so that it becomes one?"</p>
<div data-ask="12"></div>` },
    { id: 'price', lens: 'math', title: 'From shares to money', html: R`
<p>The manager does not want shares, he wants euros. Each state has a price for the next week. An order costs 30 euros. Each piece that is left on Sunday costs 1.50 for space, money and risk. A customer who finds nothing costs 25.</p>
<p>For the state $x$, after ordering you have $y$ pieces ($y = 4$ if $x \le 1$, otherwise $y = x$). So</p>
$$c(x) = 30 \cdot [x \le 1] + 1.5 \cdot E\big((y - D)^+\big) + 25 \cdot E\big((D - y)^+\big)$$
<p>Read it from left to right: the order, if there is one, the pieces that are left, and the customers who go home without anything. And the average cost per week in the long run is simply</p>
$$\boxed{\ \bar c = \sum_x \pi_x\, c(x)\ }$$
<p>For (1, 4) this is <b>17.46 euros</b> a week. No simulation, no error bar, no warm-up. All the trouble of R9 is gone, because the average over time is the average over the states, weighted with $\pi$. (This is the law of large numbers for chains, the thing that Markov wanted to prove.)</p>
<div data-ask="13"></div>` },
    { id: 'best', lens: 'data', title: 'Try all rules', html: R`
<p>Is 17.46 much or little? We can only say it if we know the other rules. One rule takes a fraction of a millisecond. So calculate all pairs $s &lt; S$ up to 20, and take the cheapest one.</p>
<p>Try to beat the rule (1, 4) with your own hands before you read on. Change only one of the two numbers at a time. Which one is the more dangerous to get wrong?</p>
<div data-fig="stock"></div>
<p>With 1.5 sales a week, the best rule is <b>(1, 9)</b>: wait until one piece is left, then fill up to 9. It costs 12.84 euros a week, a quarter less than (1, 4). Large orders are good here, because an order costs as much as 20 weeks of one piece.</p>
<p>Move the sliders, and feel the shape: S may be 8, 9 or 10, and you hardly notice it. But with s = 0 you pay for it, and with s = 4 too. It is the flat bottom of S5 again, this time with random demand.</p>
<p>In 1991, Yu-Sheng Zheng and Awi Federgruen found a method that finds the best pair almost without trying. {{zhf}} Finding the best rule takes only 2.4 times as long as calculating one. For one product, you do not need it. For 100,000 products each night, you do.</p>
<div data-run="6"></div>
<div data-ask="14"></div>` },
    { id: 'drill5', lens: 'sc', title: 'Practice: the shelf', html: '<div data-drills="20-23"></div>' },
    { id: 'crackers', lens: 'data', title: 'Which crackers next time?', html: R`
<p>All our chains until now were invented, and so they obeyed us. Now take real data, a panel of 136 American households, with 3,292 purchases of crackers, in the order of time. {{jvc}} There are four brands: Nabisco, the private label of the shop, Sunshine and Keebler. One household looks like this: <code>NPPPPPNNNPNNNP</code>.</p>
<p>Do what Markov did with the poem. Count the pairs, but never from the last purchase of one household to the first of the next one:</p>
${tab(['Now', 'then Nabisco', 'Private', 'Sunshine', 'Keebler'], [['Nabisco', '<b>84%</b>', '8%', '4%', '4%'], ['Private label', '12%', '<b>81%</b>', '4%', '3%'], ['Sunshine', '35%', '19%', '<b>39%</b>', '7%'], ['Keebler', '30%', '11%', '9%', '<b>50%</b>']])}
<p>What a table for a manager! "84% of our customers stay with us. Sunshine loses 35% to Nabisco." In 1962, two researchers proposed to study brand loyalty in exactly this way. {{hlp}}</p>
<p>Is the chain a good model? Calculate its long run and compare. The long run of this table is 54%, 32%, 7% and 7%, and the real shares are 54%, 31%, 7% and 7%. It fits perfectly!</p>
<p>Do not write this into a report. It <b>must</b> fit. If you count pairs in a long list, each state is left as often as it is entered. So the balance is already in the data. Any list of purchases would pass this test, even one from a machine that remembers ten steps. This agreement proves nothing. A test needs a question that you did not use for counting.</p>
<div data-run="7"></div>
<div data-ask="15"></div>` },
    { id: 'ten', lens: 'data', title: 'Ten purchases later', html: R`
<p>Here is such a question. A household buys Nabisco today. With which chance is it Nabisco again, <b>ten purchases later</b>? The chain must give a clear answer, because it forgets. With $P^{10}$, almost nothing is left of today, and it says 55%. And what do the households do?</p>
<div data-fig="ten"></div>
<p>They stay with <b>85%.</b> The real line does not fall at all, because after one purchase it is 84%, after five 85%, and after ten 85%. So the households do not forget. The chain is not a little wrong, it is wrong completely.</p>
<p>Make a second test. How many households buy <b>only one brand</b> during the whole time? The chain says 3%, but in reality it is 21%.</p>
<p>So always check a chain two steps ahead: count the pairs with a distance of 2, and compare them with $P^2$. It takes only one line. Here it gives 83% against 74%, and this would have been enough to become suspicious.</p>
<div data-ask="16"></div>` },
    { id: 'who', lens: 'data', title: 'No memory, only different people', html: R`
<p>A model that fails so clearly wants to tell us something. What is behind this? Perhaps people become more and more loyal with each package, and the memory is longer than one step. Test it. Take each household, and <b>shuffle its purchases</b> like cards. Now the order is destroyed, so any memory from one purchase to the next is gone. Only one thing is left, and that is what this household likes.</p>
<p>Count the pairs again. If the loyalty came from the last package, the 84% must now fall. But they fall only to <b>83%</b>.</p>
<p>So nearly nothing of the "loyalty" comes from the last purchase. The households are simply <b>different</b>. In half of them, one brand has more than 90% of all purchases. If you know that somebody has just bought Nabisco, you have learned who he is, not what the last package has done to him. Ronald Frank warned of this mistake already in 1962. {{frk}}</p>
<p>Is this important? It is very important. A manager who believes the table gives a coupon to a private-label buyer. He thinks: "If she buys Nabisco <b>once</b>, she stays with 84%." The shuffle says that she comes back to her own brand next time. It is the lesson of K8 again. The table shows who goes together with what, and he reads it as what follows from what.</p>
<p>To be fair: there is a small real memory (77.3% of all purchases repeat the last brand, and 75.4% after the shuffle). Newer work with better methods also finds such a remainder. {{dbh}} But it is 2 points, not 84.</p>
<p class="key">If you mix different people in one table, the mixture looks as if it had a memory. First ask "who is it?", then "what did he do last time?"</p>
<div data-run="8"></div>
<div data-ask="17"></div>` },
    { id: 'drill6', lens: 'data', title: 'Practice: real sequences', html: '<div data-drills="24-27"></div>' },
    { id: 'rates', lens: 'math', title: 'When every moment counts', html: R`
<p>We return to machines, where a chain is a good model. Until now, we looked once a day. But a forklift can break at 10:14, and a repair can end at 11:40. Must we look every minute? Then use <b>rates</b> in place of chances, as in R8. It breaks with the rate $f = 0.1$ per day (once in 10 days), and it is repaired with the rate $r = 1$ per day. In a tiny moment $h$, the chances are $fh$ and $rh$, so the table is</p>
$$P_h = \begin{pmatrix} 1 - fh & fh \\ rh & 1 - rh \end{pmatrix}, \qquad \pi = \left(\frac{r}{f + r},\ \frac{f}{f + r}\right)$$
<p>The $h$ cancels! It does not matter how often you look. So we may let the steps become as small as we like. This is a Markov chain in [[continuous time::A chain that can jump at any moment. It has rates per hour in place of chances per step]]. The balance is the same: <b>rate out of a state = rate into it</b>. The time in each state is exponential, because only the exponential does not remember (T6).</p>
<p>$\frac{0.1}{1.1} = 9.1\%$ of the time it is broken. In S17 the same number had another name: $1 - A$, one minus the availability. And the staircase of R8 is a chain of this kind with infinitely many states. You have worked with it all the time, without its name.</p>
<div data-ask="18"></div>` },
    { id: 'crew', lens: 'sc', title: 'Twelve forklifts, how many mechanics?', html: R`
<p>Now 12 forklifts, each with $f = 0.1$ and $r = 1$. If there were a mechanic for each one, $12 \cdot 0.091 = 1.1$ would be broken on average. That is little more than one, so one mechanic should nearly be enough? But if two are broken, one of them waits, and while it waits, the next one may break.</p>
<p>The state is the number $n$ of broken forklifts. Up: $12 - n$ are still running, each breaks with the rate $f$. Down: the mechanics work, at most $c$ at the same time. It is a staircase, so the line between two steps is crossed as often up as down:</p>
$$(12 - n + 1)\,f\;\pi_{n-1} = \min(n, c)\,r\;\pi_n$$
<div data-fig="crew"></div>
<p>With one mechanic, <b>3.2</b> forklifts are down on average, three times as many as the pure repair needs, and with two it is 1.3. A rented forklift costs 120 euros a day, and a mechanic 200. So $3.2 \cdot 120 + 200 = 584$ stands against $1.34 \cdot 120 + 400 = 561$ euros. Two are cheaper, but only just. The second one works only half of the day. Give him other work that can wait, and the decision is clear.</p>
<p>A difference from R8: the "customers" are few. If many forklifts are broken, fewer are left that can break. So this queue can never run away.</p>
<div data-run="9"></div>
<div data-ask="19"></div>` },
    { id: 'service', lens: 'sc', title: 'Change the table!', html: R`
<p>At the end, back to the packing machine. It is broken 9% of the time, and a broken day costs 1,000 euros. That is 90 euros a day, on average. Until now we have only <b>watched</b>. The table was given, and we calculated what follows from it. The head of maintenance does not want to watch: "When it is <b>worn</b>, we do not wait. We stop it for one day, and give it a service. Then it is good again." Such a day costs 400 euros.</p>
<p>What does a decision do to a chain? It changes the rows. The row "worn" becomes $(1, 0, 0)$. Then the balance says $\pi_W = 0.07\,\pi_G$ and $\pi_B = \frac{0.01}{0.60}\,\pi_G = 0.0167\,\pi_G$, so $\pi = (0.920,\ 0.064,\ 0.015)$.</p>
${tab(['', 'Run until it breaks', 'Service when worn'], [['Broken', '9.0% of the days', '1.5%'], ['In service', '0', '6.4%'], ['Days without production', '9.0%', '8.0%'], ['Cost per day', '90 euros', '<b>41 euros</b>']])}
<p>The number of lost days is almost the same! If you count only them, the service looks useless. But a planned day is cheaper than an unplanned one. This is the whole idea of preventive maintenance.</p>
<p>And now the question behind it. Two states, two possible actions: you can compare all plans by hand. But what about 50 states, and 10 actions in each? This makes $10^{50}$ plans. You need a method that finds the best one without trying them all. It exists, and it is the next lesson.</p>
<div data-ask="20"></div>` },
    { id: 'mail', lens: 'sc', title: 'Three letters', html: R`
<p>Three letters. Ask in each of them what the state is, and what it really remembers.</p>
<p>The director of a machine shop writes: "Our machine was good this morning. So the chance that it is broken in three weeks must be much smaller than for the other one, which was broken this morning. Why do you plan the same reserve for both?"</p>
<div data-essay="0"></div>
<p>The brand manager of Nabisco has your table and is happy: "84% of our buyers come back. So each new buyer that we win with a coupon is worth 84% of a loyal one, and we should send a million coupons!"</p>
<div data-essay="1"></div>
<p>A colleague models the stock of a product with a delivery time of three weeks. He uses only the stock on the shelf as the state, and wonders why his results do not fit to reality.</p>
<div data-essay="2"></div>` },
    { id: 'drill7', lens: 'sc', title: 'Practice: rates and plans', html: '<div data-drills="28-31"></div>' }],
  mine: [[R`Explain it`, R`Explain why the state of a machine today does not matter in three weeks, although it matters very much tomorrow. Use the word "forget" and the three curves that come together.`], [R`Use it`, R`Describe one of your habits as a chain with three states, for example your energy from day to day. Guess the table. What is the long run, and which single arrow would you like to change?`], [R`Doubt it`, R`A table says that 84% of the buyers stay with the brand. How do you find out if the last purchase made them loyal, or if they were different people from the beginning? Name one test that needs only a shuffle.`]],
  asks: [
    { q: 'Which of these is <b>not</b> a good state for a Markov chain?', opts: [['"Sunny", if the weather of tomorrow also depends on the season', 'Then the season belongs into the state, too.'], ['"3 pieces on the shelf", if the demand of each week is independent', 'Everything that matters is in this number.'], ['"Worn", if a worn machine breaks with 20%, no matter how long it has been worn', 'The past does not help.']] },
    { q: 'What does the entry in row 2, column 1 of P³ say?', opts: [['The chance to be in state 1 in three steps, if you are in state 2 today', 'All ways over all states between are added.'], ['The chance to be in state 2 in three steps, from state 1', 'Rows are today, columns are later.'], ['The chance to go from 2 to 1 three times in a row', 'It counts all ways, not only this one.']] },
    { q: 'You have a list of 50,000 days of a machine. "Broken" appears only 25 times. Which row of the table is uncertain?', opts: [['The row "broken"', 'It was estimated from 25 values, however long the list is.'], ['No row, 50,000 is large', 'What counts is the number of visits to each state.'], ['All rows are equally uncertain', 'The row "good" has thousands of values.']] },
    { q: 'In the long run, the machine is broken 9% of the time. It is good today. What is the chance that it is broken tomorrow?', opts: [['1%', 'Tomorrow is not the long run. The first row says 1%.'], ['9%', 'This is true for a day far away.'], ['0%', 'It can break at once, with 1%.']] },
    { q: 'What does the balance of a state say?', opts: [['As many go in as go out, in the long run', 'Otherwise its share would still grow or shrink.'], ['All states have the same share', 'Only in very special tables.'], ['Nobody moves any more', 'The machines still move every day. Only the shares are constant.']] },
    { q: 'Chain A has the second eigenvalue 0.5, chain B 0.98. What is the difference?', opts: [['B remembers its beginning much longer', '0.98⁵⁰ is still 36%. 0.5⁵⁰ is nothing.'], ['B has larger shares', 'This number says nothing about the shares.'], ['A never comes to rest', 'It comes to rest after a few steps.']] },
    { q: 'A customer can be "new", "active" and "gone". Nobody comes back from "gone". What is the long run?', opts: [['Everybody is gone', 'True, but the interesting question is what happens before.'], ['One third in each state', 'There is no reason for this.'], ['It depends on the first state', 'All of them end in the same trap.']] },
    { q: 'A chain can come back to its start after 3, 5 or 8 steps. Is it periodic?', opts: [['No', '3 and 5 have no common divisor except 1.'], ['Yes, with the period 3', '5 is not a multiple of 3.'], ['Yes, because it comes back', 'Every good chain comes back.']] },
    { q: 'What is the idea of the proof?', opts: [['Each step mixes the rows a little, so they become more equal by a fixed factor', 'The gap between the largest and the smallest number of a column shrinks.'], ['The table is multiplied until the computer rounds', 'This would not be a proof.'], ['The rows are equal from the beginning', 'Then there would be no memory at all.']] },
    { q: 'A state has the long-run share 0.02. How long does it take from one visit to the next, on average?', opts: [['50 steps', '1/0.02.'], ['2 steps', 'Then its share would be one half.'], ['You need the whole table', 'The share alone is enough.']] },
    { q: 'N has the entry 2.5 in the row "active" and the column "asleep". What does it say?', opts: [['Who is active now will be asleep for 2.5 months in total, before he is gone', 'Perhaps in one piece, perhaps in several.'], ['After 2.5 months he falls asleep', 'It is a sum of times, not a date.'], ['He falls asleep 2.5 times', 'It counts months, not how often he falls asleep.']] },
    { q: 'You send coupons to 1,000 sleepers, and 230 wake up. How many did you wake?', opts: [['About 30, if 20% wake up by themselves', 'Only a group without a coupon could tell you for sure.'], ['230', '200 of them would have come anyway.'], ['Nobody', 'There were 30 more than usual.']] },
    { q: 'The delivery now takes one week. What is the state on Sunday evening?', opts: [['The stock, and what is ordered but not yet here', 'Both matter for next week.'], ['Only the stock', 'Then you forget the truck that is on its way.'], ['The sales of the last ten weeks', 'If the demand is independent, they do not help.']] },
    { q: 'Why does the cost of a rule need no error bar here?', opts: [['It is calculated exactly from the table, not from random weeks', 'Of course, the demand rate of 1.5 is still an estimate.'], ['Because 25 euros is a round number', 'This has nothing to do with it.'], ['The simulation was very long', 'There was no simulation.']] },
    { q: 'An order now costs only 5 euros. What happens to the best rule?', opts: [['S becomes smaller: order more often, and less', 'The same trade as in the EOQ.'], ['S becomes larger', 'Large orders are good if an order is expensive.'], ['Nothing changes', 'The order cost is one of three prices.']] },
    { q: 'The long run of the counted table fits the real shares. Is this a good test of the chain?', opts: [['No. It always fits, because each state is left as often as it is entered', 'You need a question that was not used for counting.'], ['Yes, the numbers are very near', 'They would be near for any list.'], ['Yes, but only with more than 1,000 purchases', 'More data does not repair the logic.']] },
    { q: 'You suspect that a chain is wrong. What is the quickest test?', opts: [['Count pairs with a distance of 2 and compare them with P²', 'One line of code.'], ['Calculate the long run', 'It fits always.'], ['Look if all rows have the sum 1', 'This is only a test of your program.']] },
    { q: 'After shuffling, "Nabisco after Nabisco" falls from 84% to 83%. What do you learn?', opts: [['Most of it is who the household is, not what it bought last time', 'The order hardly matters.'], ['Shuffling does not work', 'It worked: the order is destroyed.'], ['Households have a very good memory', 'Then the shuffle would have changed a lot.']] },
    { q: 'A machine breaks once in 20 days and is repaired in 2 days, on average. For how much of the time is it broken?', opts: [['9.1%', '2/(20 + 2).'], ['10%', 'You forgot that the repair also takes time.'], ['5%', 'This would be 1/20, without the length of the repair.']] },
    { q: 'Why can the queue of broken forklifts not grow for ever?', opts: [['There are only 12, and broken ones cannot break again', 'The more are broken, the fewer new ones come.'], ['One mechanic is always enough', 'With one, 3.2 are down on average.'], ['The repairs become faster', 'The mechanic works at the same speed.']] },
    { q: 'What does a decision do to a Markov chain?', opts: [['It changes the row of the state in which you decide', 'Then the long run changes, and the cost.'], ['It changes the state directly', 'Only the chances for the next step.'], ['It changes all rows', 'Only where you do something else than before.']] }],
  essays: [
    { q: 'Explain to the director, without a formula, why the reserve for both machines is the same in three weeks. Say also when he would be right.', min: 60, answer: 'For tomorrow, you are right: the good machine will probably run, and the broken one is still broken with 40%. But every day mixes the two stories. The good machine gets worn, and the broken one is repaired. After three weeks, both have gone through several of these circles, and the state of this morning does not help any more. Both are broken with about 9%. So for the plan of tomorrow and of this week, please look at the machines. For the plan in three weeks, only the average counts. It would be different if we had two different machines, for example an old and a new one. Then the difference would stay, but this would be the type of the machine, not its state this morning.', points: ['Tomorrow the difference is real', 'Each day mixes, and after some weeks nothing is left', 'The number 9% (or "the average")', 'When he would be right: a lasting difference between the machines'] },
    { q: 'What is wrong with the calculation of the brand manager? What would you test before he prints a million coupons?', min: 70, answer: 'The 84% are correct, but they describe the people who buy Nabisco today, not the effect of a purchase. Most of them like Nabisco anyway. In half of the households, one brand has more than 90% of all purchases. If we shuffle the purchases of each household, so that no memory is left, Nabisco still follows Nabisco with 83%. So a buyer of the private label who takes our coupon will most probably go back to her own brand. She is a visitor, not a new loyal customer. The real memory in these data is about 2 points. Before we print a million coupons, let us send 20,000, chosen by a coin, and compare with 20,000 households without one. We should count what they buy in the three months after the coupon, not in the week of the coupon.', points: ['84% describes who buys, not what a purchase does', 'The shuffle test or the ten purchases later', 'New buyers will mostly go back', 'An experiment with a coin, and a long enough time'] },
    { q: 'What is missing in his state? Describe a better one, and say what it costs.', min: 50, answer: 'With a delivery time of three weeks, the shelf alone does not tell us what will happen next week. It makes a big difference if 20 pieces are on their way or none. The past matters, and so the stock on the shelf is not a Markov chain. The state must contain everything that still matters: the stock now, and the orders that will arrive in one, two and three weeks. If each of these numbers can be 0 to 20, this makes 21 · 21 · 21 · 21, almost 200,000 states in place of 21. Sometimes there is a shortcut: if all customers wait for missing pieces, it is enough to know the sum of the stock and all orders on the way, the inventory position.', points: ['Orders on the way belong into the state', 'Why: the past must not help any more, if you know the state', 'The number of states explodes', 'The shortcut with the inventory position is a bonus'] }],
  runs: [
    { task: 'Look ahead. What is the table for 2, 7 and 30 days? And how many of 100 machines are broken in one week, if today 80 are good, 15 worn and 5 broken?', start: IMP + R`P = np.array([[0.92, 0.07, 0.01],      # from good
              [0.00, 0.80, 0.20],      # from worn
              [0.60, 0.00, 0.40]])     # from broken
power = np.linalg.matrix_power
print("rows have the sum", P.sum(axis=1))
print("good to broken in 2 days:", round(      , 4))
for n in (2, 7, 30):
    print(f"P^{n}:")
    print(power(P, n).round(3))
today = np.array([80, 15, 5])
week =          
print("machines in one week:", week.round(1))`, check: R`
assert abs((P @ P)[0, 2] - .0272) < 1e-6 and abs(week.sum() - 100) < 1e-9 and abs(week[2] - 9.7) < 1.5, "Rows are today, so the shares stand on the left side of the table"`, hint: '<code>(P @ P)[0, 2]</code> and <code>today @ power(P, 7)</code>', answer: IMP + R`P = np.array([[0.92, 0.07, 0.01],      # from good
              [0.00, 0.80, 0.20],      # from worn
              [0.60, 0.00, 0.40]])     # from broken
power = np.linalg.matrix_power
print("rows have the sum", P.sum(axis=1))
print("good to broken in 2 days:", round((P @ P)[0, 2], 4))
for n in (2, 7, 30):
    print(f"P^{n}:")
    print(power(P, n).round(3))
today = np.array([80, 15, 5])
week = today @ power(P, 7)
print("machines in one week:", week.round(1))`, done: 'In the table for 30 days, all rows are the same. It does not matter any more how the day began.' },
    { task: 'Do what Markov did, with an English text: the poem that is hidden in Python itself. Count what follows a vowel and what follows a consonant.', start: IMP + R`import io, contextlib
with contextlib.redirect_stdout(io.StringIO()):
    import this                                         # it prints its text when it is loaded
text = "".join(this.d.get(x, x) for x in this.s).lower()     # each letter was moved by 13 places
letters = [x for x in text if x.isalpha()]
vowel = np.array([x in "aeiou" for x in letters]).astype(int)
print("".join(letters[:60]), "...", len(letters), "letters")
print(f"share of vowels: {vowel.mean():.1%}")

C = np.zeros((2, 2))
for a, b in zip(          ):              # each letter and the next one
    C[a, b] += 1
P =                 
print("after a consonant, a vowel:", f"{P[0, 1]:.1%}")
print("after a vowel, a vowel:    ", f"{P[1, 1]:.1%}")`, check: R`
assert abs(P.sum(axis=1) - 1).max() < 1e-9 and P[0, 1] > P[1, 1] + .2, "Pairs of neighbors, then divide each row by its sum"`, hint: '<code>vowel[:-1], vowel[1:]</code> and <code>C / C.sum(axis=1, keepdims=True)</code>', answer: IMP + R`import io, contextlib
with contextlib.redirect_stdout(io.StringIO()):
    import this                                         # it prints its text when it is loaded
text = "".join(this.d.get(x, x) for x in this.s).lower()     # each letter was moved by 13 places
letters = [x for x in text if x.isalpha()]
vowel = np.array([x in "aeiou" for x in letters]).astype(int)
print("".join(letters[:60]), "...", len(letters), "letters")
print(f"share of vowels: {vowel.mean():.1%}")

C = np.zeros((2, 2))
for a, b in zip(vowel[:-1], vowel[1:]):              # each letter and the next one
    C[a, b] += 1
P = C / C.sum(axis=1, keepdims=True)
print("after a consonant, a vowel:", f"{P[0, 1]:.1%}")
print("after a vowel, a vowel:    ", f"{P[1, 1]:.1%}")`, done: 'The same pattern as in Russian, only weaker. English likes "ea" and "ou", and also "th" and "st". From this small table alone, you could tell the two languages apart.' },
    { task: 'The long run in one line. Replace one of the equations π = πP by "the sum is 1", and solve. Compare with P to the power of 100.', start: IMP + R`def long_run(P):
    n = len(P)
    A =                                      # each row of A is one balance
    A[-1] = 1                                           # the last balance is superfluous: use the sum
    right = np.zeros(n)
    right[-1] = 1
    return np.linalg.solve(A, right)

P = np.array([[0.92, 0.07, 0.01], [0, 0.80, 0.20], [0.60, 0, 0.40]])
pi = long_run(P)
print("good, worn, broken:", pi.round(4))
print("one more day:      ",       )
print("P^100, first row:  ", np.linalg.matrix_power(P, 100)[0].round(4))
print(f"days per year without the machine: {365 * pi[2]:.0f}")`, check: R`
assert np.allclose(pi, [.6741573, .23595506, .08988764]) and np.allclose(pi @ P, pi), "pi (I - P) = 0. As a system with unknowns in a column, you need the transposed table"`, hint: '<code>(np.eye(n) - P).T</code> and <code>pi @ P</code>', answer: IMP + R`def long_run(P):
    n = len(P)
    A = (np.eye(n) - P).T                             # each row of A is one balance
    A[-1] = 1                                           # the last balance is superfluous: use the sum
    right = np.zeros(n)
    right[-1] = 1
    return np.linalg.solve(A, right)

P = np.array([[0.92, 0.07, 0.01], [0, 0.80, 0.20], [0.60, 0, 0.40]])
pi = long_run(P)
print("good, worn, broken:", pi.round(4))
print("one more day:      ", pi @ P)
print("P^100, first row:  ", np.linalg.matrix_power(P, 100)[0].round(4))
print(f"days per year without the machine: {365 * pi[2]:.0f}")`, done: 'Three states or 3,000: the program stays the same. You will use this function for the shelf, for the crackers and for the next lesson.' },
    { task: 'How fast is the beginning forgotten? Compare the eigenvalues with the real gap between the best and the worst start.', start: IMP + R`P = np.array([[0.92, 0.07, 0.01], [0, 0.80, 0.20], [0.60, 0, 0.40]])
values = np.sort(np.abs(np.linalg.eigvals(P)))[::-1]
second =       
print("eigenvalues:", values.round(3))

old = None
for n in range(0, 21, 4):
    column = np.linalg.matrix_power(P, n)[:, 2]        # broken in n days, for each start
    gap =              
    print(f"{n:2d} days: gap {gap:.5f}", "" if old is None else f"  factor per day {(gap / old) ** (1 / 4):.3f}")
    old = gap
days =               
print(f"after {days:.0f} days, 1% of the beginning is left")`, check: R`
assert abs(second - .6849) < .001 and abs(days - 12.17) < .1, "The second largest eigenvalue. Then solve second ** days = 0.01"`, hint: '<code>values[1]</code>, the largest minus the smallest number of the column, and <code>np.log(0.01) / np.log(second)</code>', answer: IMP + R`P = np.array([[0.92, 0.07, 0.01], [0, 0.80, 0.20], [0.60, 0, 0.40]])
values = np.sort(np.abs(np.linalg.eigvals(P)))[::-1]
second = values[1]
print("eigenvalues:", values.round(3))

old = None
for n in range(0, 21, 4):
    column = np.linalg.matrix_power(P, n)[:, 2]        # broken in n days, for each start
    gap = column.max() - column.min()
    print(f"{n:2d} days: gap {gap:.5f}", "" if old is None else f"  factor per day {(gap / old) ** (1 / 4):.3f}")
    old = gap
days = np.log(0.01) / np.log(second)
print(f"after {days:.0f} days, 1% of the beginning is left")`, done: 'The factor per day comes nearer and nearer to the second eigenvalue. No simulation could show you this so clearly.' },
    { task: 'How long until the machine is broken? Solve the equations "one day, then again". Check with 20,000 machines.', start: IMP + R`P = np.array([[0.92, 0.07, 0.01], [0, 0.80, 0.20], [0.60, 0, 0.40]])
Q = P[:2, :2]                                           # only good and worn: not yet broken
m =                     
back =                                      # broken, one day, and perhaps the long way
print(f"from good {m[0]:.2f} days, from worn {m[1]:.2f} days")
print(f"from broken back to broken {back:.3f} days, and 1 / {back:.3f} = {1 / back:.4f}")

rng = np.random.default_rng(1)
state, days = np.zeros(20_000, int), np.zeros(20_000)
while (state < 2).any():
    alive = state < 2
    days[alive] += 1
    u = rng.random(alive.sum())
    state[alive] = (u[:, None] > P[state[alive]].cumsum(axis=1)).sum(axis=1)
print(f"20,000 machines: {days.mean():.2f} days, {(days <= 7).mean():.0%} within a week, {(days > 40).mean():.0%} after more than 40 days")`, check: R`
assert abs(m[0] - 16.875) < 1e-6 and abs(back - 11.125) < 1e-6, "m = 1 + Q m, so (I - Q) m = 1"`, hint: '<code>np.linalg.solve(np.eye(2) - Q, np.ones(2))</code>. Back: one day, plus P[2, 0] times the time from good.', answer: IMP + R`P = np.array([[0.92, 0.07, 0.01], [0, 0.80, 0.20], [0.60, 0, 0.40]])
Q = P[:2, :2]                                           # only good and worn: not yet broken
m = np.linalg.solve(np.eye(2) - Q, np.ones(2))
back = 1 + P[2, 0] * m[0]                            # broken, one day, and perhaps the long way
print(f"from good {m[0]:.2f} days, from worn {m[1]:.2f} days")
print(f"from broken back to broken {back:.3f} days, and 1 / {back:.3f} = {1 / back:.4f}")

rng = np.random.default_rng(1)
state, days = np.zeros(20_000, int), np.zeros(20_000)
while (state < 2).any():
    alive = state < 2
    days[alive] += 1
    u = rng.random(alive.sum())
    state[alive] = (u[:, None] > P[state[alive]].cumsum(axis=1)).sum(axis=1)
print(f"20,000 machines: {days.mean():.2f} days, {(days <= 7).mean():.0%} within a week, {(days > 40).mean():.0%} after more than 40 days")`, done: 'Three ways, one answer. And 1/11.125 is the long-run share of "broken".' },
    { task: 'The value of a customer: 20 euros of margin in each active month. Then change each arrow by 5 points, and find out which change is worth most.', start: IMP + R`Q = np.array([[0.70, 0.25],                            # active: active, asleep. The rest, 5%, is gone
              [0.20, 0.50]])                           # asleep

def value(Q, margin=20):
    N =                                # months in each state before he is gone
    return margin *                                 # only active months bring money

print("months:", np.linalg.inv(np.eye(2) - Q).round(2).tolist())
print(f"active {value(Q)[0]:.0f} euros, asleep {value(Q)[1]:.0f} euros")
worth = {}
for name, change in (("fewer fall asleep, they stay active", [[0.05, -0.05], [0, 0]]),
                     ("more sleepers wake up", [[0, 0], [0.05, -0.05]]),
                     ("fewer active ones leave, they stay", [[0.05, 0], [0, 0]]),
                     ("fewer sleepers leave, they sleep on", [[0, 0], [0, 0.05]])):
    worth[name] = value(Q + np.array(change))[0]
    print(f"{name:36s} {worth[name]:6.1f} euros")`, check: R`
assert abs(value(Q)[0] - 100) < 1e-9 and abs(worth["more sleepers wake up"] - 107.3) < .1, "The inverse of I - Q. The first column holds the active months"`, hint: '<code>np.linalg.inv(np.eye(2) - Q)</code> and <code>N[:, 0]</code>', answer: IMP + R`Q = np.array([[0.70, 0.25],                            # active: active, asleep. The rest, 5%, is gone
              [0.20, 0.50]])                           # asleep

def value(Q, margin=20):
    N = np.linalg.inv(np.eye(2) - Q)                 # months in each state before he is gone
    return margin * N[:, 0]                          # only active months bring money

print("months:", np.linalg.inv(np.eye(2) - Q).round(2).tolist())
print(f"active {value(Q)[0]:.0f} euros, asleep {value(Q)[1]:.0f} euros")
worth = {}
for name, change in (("fewer fall asleep, they stay active", [[0.05, -0.05], [0, 0]]),
                     ("more sleepers wake up", [[0, 0], [0.05, -0.05]]),
                     ("fewer active ones leave, they stay", [[0.05, 0], [0, 0]]),
                     ("fewer sleepers leave, they sleep on", [[0, 0], [0, 0.05]])):
    worth[name] = value(Q + np.array(change))[0]
    print(f"{name:36s} {worth[name]:6.1f} euros")`, done: 'If active customers do not leave, it is worth most. The four arrows are the same 5 points wide, and their effects are between 6 and 33 euros.' },
    { task: 'The shelf. For a rule (s, S), build the table and the costs, find the long run, and calculate the cost per week. Then try all rules.', start: IMP + R`from math import exp, factorial

chance = [exp(-1.5) * 1.5 ** d / factorial(d) for d in range(30)]        # demand of one week

def long_run(P):
    A = (np.eye(len(P)) - P).T
    A[-1] = 1
    return np.linalg.solve(A, np.eye(len(P))[-1])

def cost(s, S, order=30, keep=1.5, missing=25):
    P, c = np.zeros((S + 1, S + 1)), np.zeros(S + 1)
    for x in range(S + 1):                                               # stock on Sunday evening
        y =                                                   # stock on Monday morning
        c[x] = order * (x <= s)
        for d, p in enumerate(chance):
            P[x,       ] += p
            c[x] += p * (keep * max(0, y - d) + missing * max(0, d - y))
    return        

print(f"(1, 4): {cost(1, 4):.2f} euros a week")
rules = {(s, S): cost(s, S) for S in range(1, 16) for s in range(S)}
best = sorted(rules, key=rules.get)[:5]
for rule in best:
    print(rule, round(rules[rule], 2))`, check: R`
assert best[0] == (1, 9) and abs(cost(1, 4) - 17.4577) < .001, "Order up to S if x is at most s. Next Sunday max(0, y - d) are left. The cost is pi times c"`, hint: '<code>S if x &lt;= s else x</code>, <code>max(0, y - d)</code>, <code>long_run(P) @ c</code>', answer: IMP + R`from math import exp, factorial

chance = [exp(-1.5) * 1.5 ** d / factorial(d) for d in range(30)]        # demand of one week

def long_run(P):
    A = (np.eye(len(P)) - P).T
    A[-1] = 1
    return np.linalg.solve(A, np.eye(len(P))[-1])

def cost(s, S, order=30, keep=1.5, missing=25):
    P, c = np.zeros((S + 1, S + 1)), np.zeros(S + 1)
    for x in range(S + 1):                                               # stock on Sunday evening
        y = S if x <= s else x                                         # stock on Monday morning
        c[x] = order * (x <= s)
        for d, p in enumerate(chance):
            P[x, max(0, y - d)] += p
            c[x] += p * (keep * max(0, y - d) + missing * max(0, d - y))
    return long_run(P) @ c

print(f"(1, 4): {cost(1, 4):.2f} euros a week")
rules = {(s, S): cost(s, S) for S in range(1, 16) for s in range(S)}
best = sorted(rules, key=rules.get)[:5]
for rule in best:
    print(rule, round(rules[rule], 2))`, done: '105 rules, each one exact, in a moment. Change <code>order=5</code> or <code>missing=200</code>, and see how the best rule moves.' },
    { files: 1, task: 'The real crackers. Count the pairs inside each household, make the table, and test it with two questions that you did not use: two purchases later, and ten.', start: IMP + R`from chains import *

lines = households()
print(len(lines), "households,", sum(map(len, lines)), "purchases. The third one:", "".join(BRANDS[i] for i in lines[2]))
P =          
print(P.round(2))
print("long run:   ", long_run(P).round(3))
print("real shares:", (np.bincount(np.concatenate(lines)) / 3292).round(3))
later = {}
for lag in (1, 2, 5, 10):
    chain, real = np.linalg.matrix_power(P, lag),            
    later[lag] = chain[0, 0], real[0, 0]
    print(f"Nabisco again after {lag:2d} purchases: chain {chain[0, 0]:.0%}, real {real[0, 0]:.0%}")`, check: R`
assert abs(later[10][0] - .553) < .005 and abs(later[10][1] - .855) < .005, "count gives the pairs, also with a distance (lag). rows divides by the sums"`, hint: '<code>rows(count(lines))</code> and <code>rows(count(lines, lag))</code>', answer: IMP + R`from chains import *

lines = households()
print(len(lines), "households,", sum(map(len, lines)), "purchases. The third one:", "".join(BRANDS[i] for i in lines[2]))
P = rows(count(lines))
print(P.round(2))
print("long run:   ", long_run(P).round(3))
print("real shares:", (np.bincount(np.concatenate(lines)) / 3292).round(3))
later = {}
for lag in (1, 2, 5, 10):
    chain, real = np.linalg.matrix_power(P, lag), rows(count(lines, lag))
    later[lag] = chain[0, 0], real[0, 0]
    print(f"Nabisco again after {lag:2d} purchases: chain {chain[0, 0]:.0%}, real {real[0, 0]:.0%}")`, done: 'The long run fits perfectly, and the forecast for ten purchases is wrong by 30 points. A test must be able to fail.' },
    { files: 1, task: 'Memory, or different people? Shuffle the purchases of each household 200 times, and look how often a purchase repeats the last brand.', start: IMP + R`from chains import *

lines = households()
rng = np.random.default_rng(0)

def repeats(lines):
    same = sum((x[1:] == x[:-1]).sum() for x in lines)
    return same / sum(len(x) - 1 for x in lines)

real = repeats(lines)
shuffled = np.array([repeats([          for x in lines]) for trial in range(200)])
print(f"repeats the last brand: real {real:.1%}, shuffled {shuffled.mean():.1%} (standard deviation {shuffled.std():.2%})")
distance =                     
print(f"distance: {distance:.1f} standard deviations")

one_brand = np.mean([len(set(x)) == 1 for x in lines])
top = np.array([np.bincount(x).max() / len(x) for x in lines])
print(f"households with one brand only: {one_brand:.0%}, with more than 90% of one brand: {(top > 0.9).mean():.0%}")`, check: R`
assert abs(shuffled.mean() - .754) < .005 and 3 < distance < 7, "Shuffle inside each household, not over all of them"`, hint: '<code>rng.permutation(x)</code>, and (real − mean) / standard deviation', answer: IMP + R`from chains import *

lines = households()
rng = np.random.default_rng(0)

def repeats(lines):
    same = sum((x[1:] == x[:-1]).sum() for x in lines)
    return same / sum(len(x) - 1 for x in lines)

real = repeats(lines)
shuffled = np.array([repeats([rng.permutation(x) for x in lines]) for trial in range(200)])
print(f"repeats the last brand: real {real:.1%}, shuffled {shuffled.mean():.1%} (standard deviation {shuffled.std():.2%})")
distance = (real - shuffled.mean()) / shuffled.std()
print(f"distance: {distance:.1f} standard deviations")

one_brand = np.mean([len(set(x)) == 1 for x in lines])
top = np.array([np.bincount(x).max() / len(x) for x in lines])
print(f"households with one brand only: {one_brand:.0%}, with more than 90% of one brand: {(top > 0.9).mean():.0%}")`, done: 'There <b>is</b> a memory: almost 5 standard deviations, so it is not luck. And it is 2 points small. Significant and small, both are true (T11).' },
    { task: 'The mechanics. 12 forklifts, each breaks once in 10 days, a repair takes one day. How many mechanics are cheapest: a broken forklift costs 120 euros a day, a mechanic 200?', start: IMP + R`def shares(N, c, f, r):
    q = [1.0]
    for n in range(1, N + 1):
        up =                                  # rate from n - 1 to n broken ones
        down =                                 # rate from n to n - 1
        q.append(q[-1] * up / down)
    return np.array(q) / sum(q)

cost = {}
for c in (1, 2, 3):
    q = shares(12, c, 0.1, 1)
    broken = (np.arange(13) * q).sum()
    busy = (np.minimum(np.arange(13), c) * q).sum() / c
    cost[c] = 120 * broken + 200 * c
    print(f"{c} mechanics: {broken:.2f} broken on average, busy {busy:.0%}, all forklifts run {q[0]:.0%} of the time, {cost[c]:.0f} euros a day")`, check: R`
assert abs(cost[1] - 583.7) < .2 and abs(cost[2] - 560.6) < .2, "Only the running ones can break, and at most c are repaired at the same time"`, hint: '<code>(N - n + 1) * f</code> and <code>min(n, c) * r</code>', answer: IMP + R`def shares(N, c, f, r):
    q = [1.0]
    for n in range(1, N + 1):
        up = (N - n + 1) * f                          # rate from n - 1 to n broken ones
        down = min(n, c) * r                          # rate from n to n - 1
        q.append(q[-1] * up / down)
    return np.array(q) / sum(q)

cost = {}
for c in (1, 2, 3):
    q = shares(12, c, 0.1, 1)
    broken = (np.arange(13) * q).sum()
    busy = (np.minimum(np.arange(13), c) * q).sum() / c
    cost[c] = 120 * broken + 200 * c
    print(f"{c} mechanics: {broken:.2f} broken on average, busy {busy:.0%}, all forklifts run {q[0]:.0%} of the time, {cost[c]:.0f} euros a day")`, done: 'Try 30 forklifts. How many mechanics now? With the square root rule of R8, you can guess it first.' }],
  drills: [
    /* Part 1: 0-4 */
    { s: 'Two steps ahead', make: r => { const row = () => { const a = r.int(1, 8), b = r.int(1, 9 - a); return [a, b, 10 - a - b].map(x => x / 10); }, P = [row(), row(), row()], i = r.int(0, 2), j = r.int(0, 2), v = sum(P[i].map((x, k) => x * P[k][j])); return { q: `$P = ${mat(P.map(x => x.map(y => +y.toFixed(1))))}$. What is the chance to go from state ${i + 1} to state ${j + 1} in <b>two</b> steps? (Two decimals.)`, num: v, tol: .0051, hint: `Row ${i + 1} times column ${j + 1}`, steps: [`$${P[i].map((x, k) => `${plain(x, 1)} \\cdot ${plain(P[k][j], 1)}`).join(' + ')} = ${plain(v, 2)}$`] }; } },
    { s: 'Count and divide', make: r => { const C = Array.from({ length: 3 }, () => r.int(1, 90)), i = r.int(0, 2), v = 100 * C[i] / sum(C); return { q: `After a purchase of brand A came: brand A ${C[0]} times, B ${C[1]} times, C ${C[2]} times. What is the estimated chance, in percent, that ${['A', 'B', 'C'][i]} comes after A? (One decimal.)`, num: v, tol: .06, hint: 'Divide by the sum of the row', steps: [`$${C[i]} / ${sum(C)}$, so ${plain(v, 1)}%`] }; } },
    { s: 'One hundred machines tomorrow', make: r => { const a = r.int(2, 20), b = r.int(20, 90), n = r.int(5, 60) * 10, w = r.int(1, n / 10 - 1) * 10, v = w * (100 - a) / 100 + (n - w) * b / 100; return { q: `${n} machines: ${w} are working today, ${n - w} are broken. A working one breaks until tomorrow with ${a}%. A broken one is repaired until tomorrow with ${b}%. How many work tomorrow, on average? (One decimal.)`, num: v, tol: .06, hint: 'Those that stay, plus those that are repaired', steps: [`$${w} \\cdot ${plain(1 - a / 100, 2)} + ${n - w} \\cdot ${plain(b / 100, 2)} = ${plain(v, 1)}$`] }; } },
    { s: 'How long in one state?', make: r => { const p = r.int(30, 98), k = r.int(0, 1), n = r.int(2, 12), v = k ? 1 / (1 - p / 100) : 100 * (p / 100) ** n; return { q: k ? `A chain stays in its state with ${p}% in each step. How many steps does it spend there in a row, on average, with the first one? (Two decimals.)` : `A chain stays in its state with ${p}% in each step. With which chance, in percent, is it there for the next ${n} steps without a break? (One decimal.)`, num: v, tol: k ? .011 : .06, hint: k ? 'Geometric (T6): 1 / chance to leave' : 'Multiply', steps: k ? [`$1 / ${plain(1 - p / 100, 2)} = ${plain(v, 2)}$`] : [`$${plain(p / 100, 2)}^{${n}} = ${plain(v / 100, 4)}$, so ${plain(v, 1)}%`] }; } },
    { s: 'A whole path', make: r => { const row = () => { const a = r.int(1, 9); return [a, 10 - a].map(x => x / 10); }, P = [row(), row()], W = [r.int(0, 1), r.int(0, 1), r.int(0, 1), r.int(0, 1)], v = 100 * P[W[0]][W[1]] * P[W[1]][W[2]] * P[W[2]][W[3]], N = 'AB'; return { q: `From A to A: ${pc(P[0][0])}, from A to B: ${pc(P[0][1])}, from B to A: ${pc(P[1][0])}, from B to B: ${pc(P[1][1])}. Today: ${N[W[0]]}. With which chance, in percent, are the next three states exactly ${W.slice(1).map(x => N[x]).join(', ')}? (One decimal.)`, num: v, tol: .06, hint: 'One factor for each arrow', steps: [`$${[0, 1, 2].map(i => plain(P[W[i]][W[i + 1]], 1)).join(' \\cdot ')} = ${plain(v / 100, 4)}$, so ${plain(v, 1)}%`] }; } },
    /* Part 2: 5-9 */
    { s: 'The long run of two states', make: r => { const a = r.int(1, 60), b = r.int(1, 60), v = 100 * a / (a + b); return { q: `A working machine breaks until tomorrow with ${a}%. A broken one works again tomorrow with ${b}%. For how many percent of the days is it broken in the long run? (One decimal.)`, num: v, tol: .06, hint: 'a / (a + b)', steps: [`Balance: $${plain(a / 100, 2)}\\,\\pi_W = ${plain(b / 100, 2)}\\,\\pi_B$`, `$${a} / (${a} + ${b})$, so ${plain(v, 1)}%`] }; } },
    { s: 'Good, worn, broken', make: r => { const a = r.int(2, 20), b = r.int(5, 40), c = r.int(20, 90), x = a / b, y = a / c, v = 100 * y / (1 + x + y); return { q: `Good becomes worn with ${a}% a day. Worn becomes broken with ${b}%. Broken becomes good with ${c}%. There are no other ways. For how many percent of the days is the machine broken in the long run? (One decimal.)`, num: v, tol: .06, hint: 'The same flow goes through all three arrows. Express worn and broken by good.', steps: [`Worn: $${a}/${b} = ${plain(x, 3)}$ times good`, `Broken: $${a}/${c} = ${plain(y, 3)}$ times good`, `$${plain(y, 3)} / ${plain(1 + x + y, 3)}$, so ${plain(v, 1)}%`] }; } },
    { s: 'Money in the long run', make: r => { const A = r.int(30, 80), B = r.int(5, 95 - A), S = [A, B, 100 - A - B], C = [r.int(0, 50), r.int(50, 400), r.int(400, 2000)], v = sum(S.map((s, i) => s / 100 * C[i])); return { q: `In the long run, a machine is good on ${S[0]}% of the days, worn on ${S[1]}% and broken on ${S[2]}%. These days cost ${C.join(', ')} euros. What does an average day cost, in euros? (One decimal.)`, num: v, tol: .06, hint: 'Σ π · cost', steps: [`$${S.map((s, i) => `${plain(s / 100, 2)} \\cdot ${C[i]}`).join(' + ')} = ${plain(v, 1)}$`] }; } },
    { s: 'The memory of two states', make: r => { const a = r.int(2, 45), b = r.int(2, 45), n = r.int(2, 12), l = 1 - (a + b) / 100, v = 100 * l ** n; return { q: `You leave state 1 with ${a}% and state 2 with ${b}% in each step. How many percent of the difference between the two starts are left after ${n} steps? (One decimal.)`, num: v, tol: .06, hint: 'The second eigenvalue is 1 − a − b.', steps: [`$\\lambda = 1 - ${plain(a / 100, 2)} - ${plain(b / 100, 2)} = ${plain(l, 2)}$`, `$${plain(l, 2)}^{${n}} = ${plain(v / 100, 4)}$, so ${plain(v, 1)}%`] }; } },
    { s: 'When is it forgotten?', make: r => { const l = r.int(30, 98) / 100, e = r.pick([1, 2, 5, 10]), v = Math.ceil(Math.log(e / 100) / Math.log(l) - 1e-9); return { q: `The second eigenvalue of a chain is ${plain(l, 2)}. After how many steps is the rest of the beginning, λⁿ, at most ${e}%? (Whole steps.)`, num: v, tol: .001, hint: 'n = ln(rest) / ln(λ), rounded up', steps: [`$\\ln(${plain(e / 100, 2)}) / \\ln(${plain(l, 2)}) = ${plain(Math.log(e / 100) / Math.log(l), 2)}$`, `Rounded up: ${v}`] }; } },
    /* Part 3: 10-14 */
    { s: 'On the way to the long run', make: r => { const a = r.int(5, 45) / 100, b = r.int(5, 45) / 100, n = r.int(1, 8), s = r.int(0, 1), p = a / (a + b), v = 100 * (p + (s ? 1 - p : -p) * (1 - a - b) ** n); return { q: `A working machine breaks with ${pc(a)} a day, a broken one is repaired with ${pc(b)} a day. Today it is ${s ? 'broken' : 'working'}. With which chance, in percent, is it broken in ${n} ${n > 1 ? 'days' : 'day'}? (One decimal.)`, num: v, tol: .06, hint: 'Long run + (start − long run) · (1 − a − b)ⁿ', steps: [`Long run: $${plain(p, 4)}$`, `$${plain(p, 4)} ${s ? '+' : '-'} ${plain(s ? 1 - p : p, 4)} \\cdot ${plain(1 - a - b, 2)}^{${n}} = ${plain(v / 100, 4)}$, so ${plain(v, 1)}%`] }; } },
    { s: 'The bound of the proof', make: r => { const e = r.int(2, 20) / 100, n = r.int(2, 30), v = 100 * (1 - 2 * e) ** n; return { q: `All entries of a table are at least ${plain(e, 2)}. At the beginning, the gap between the largest and the smallest number of a column is 1. How large can it still be after ${n} steps, at most, in percent? (Two decimals.)`, num: v, tol: .011, hint: 'Each step multiplies the gap with at most 1 − 2ε.', steps: [`$1 - 2 \\cdot ${plain(e, 2)} = ${plain(1 - 2 * e, 2)}$`, `$${plain(1 - 2 * e, 2)}^{${n}} = ${plain((1 - 2 * e) ** n, 6)}$, so ${plain(v, 2)}%`] }; } },
    { s: 'Two traps', make: r => { const p = r.int(10, 90), a = r.int(5, 80), b = r.int(5, 80), v = p * a / 100 + (100 - p) * b / 100; return { q: `A container goes to region A with ${p}% and to region B with ${100 - p}%, and never leaves this region again. In region A, it is in repair for ${a}% of the time in the long run, in region B for ${b}%. With which chance, in percent, is a container in repair on a day far in the future? (One decimal.)`, num: v, tol: .06, hint: 'Weight the two long runs with the chances of the first day.', steps: [`$${plain(p / 100, 2)} \\cdot ${a} + ${plain(1 - p / 100, 2)} \\cdot ${b} = ${plain(v, 1)}$`] }; } },
    { s: 'Always in the same circle', make: r => { const A = [r.int(1, 9), r.int(2, 30), r.int(1, 9), r.int(1, 12)], v = 100 * A[1] / sum(A); return { q: `A tank truck always runs through the same circle: loading ${A[0]} hours, driving ${A[1]} hours, unloading ${A[2]} hours, cleaning ${A[3]} hours, and again from the beginning. For how many percent of the time is it driving? (One decimal.)`, num: v, tol: .06, hint: 'A periodic chain still has shares of the time.', steps: [`One circle: ${sum(A)} hours`, `$${A[1]} / ${sum(A)}$, so ${plain(v, 1)}%`] }; } },
    { s: 'A lazy pendulum', make: r => { const s = r.int(1, 30), n = r.int(1, 6) * 2 + r.int(0, 1), l = 2 * s / 100 - 1, v = 100 * (.5 + .5 * l ** n); return { q: `A truck changes between two towns every day. But with ${s}% it stays where it is for a day. Today it is in town A. With which chance, in percent, is it in town A in ${n} days? (One decimal.)`, num: v, tol: .06, hint: '½ + ½ · (2s − 1)ⁿ, because the second eigenvalue is 1 − 2(1 − s)', steps: [`$\\lambda = 1 - 2 \\cdot ${plain(1 - s / 100, 2)} = ${plain(l, 2)}$`, `$0.5 + 0.5 \\cdot (${plain(l, 2)})^{${n}} = ${plain(v / 100, 4)}$, so ${plain(v, 1)}%`] }; } },
    /* Part 4: 15-19 */
    { s: 'Time to the breakdown', make: r => { const a = r.int(2, 20), d = r.int(1, 5), b = r.int(5, 50), w = 100 / b, v = (1 + a / 100 * w) / ((a + d) / 100); return { q: `Each day, a good machine becomes worn with ${a}% and breaks with ${d}%. A worn one breaks with ${b}%. (No repair before.) How many days does it take on average until a good machine is broken? (Two decimals.)`, num: v, tol: .011, hint: 'First worn: 1/b. Then m = 1 + stay · m + worn · m_W', steps: [`From worn: $1 / ${plain(b / 100, 2)} = ${plain(w, 3)}$ days`, `$${plain((a + d) / 100, 2)}\\, m = 1 + ${plain(a / 100, 2)} \\cdot ${plain(w, 3)}$`, `$m = ${plain(v, 2)}$ days`] }; } },
    { s: 'From one breakdown to the next', make: r => { const p = r.int(5, 400) / 10, v = 100 / p; return { q: `In the long run, a machine is broken on ${plain(p, 1)}% of the days. How many days lie between a broken day and the next broken day, on average? (Two decimals. The day after counts as 1.)`, num: v, tol: .011, hint: '1 / π', steps: [`$1 / ${plain(p / 100, 3)} = ${plain(v, 2)}$`] }; } },
    { s: 'What is a customer worth?', make: r => { const a = r.int(50, 85), b = r.int(5, 95 - a), c = r.int(5, 40), d = r.int(20, 90 - c), m = r.int(5, 60), D = (1 - a / 100) * (1 - d / 100) - b * c / 1e4, v = m * (1 - d / 100) / D; return { q: `Each month, an active customer stays active with ${a}%, falls asleep with ${b}%, and is gone for ever otherwise. A sleeping one becomes active with ${c}%, sleeps on with ${d}%, and is gone otherwise. An active month brings ${m} euros. What is an active customer worth, in euros? (One decimal.)`, num: v, tol: .06, hint: 'Active months = (1 − d) / ((1 − a)(1 − d) − b·c). Or two equations.', steps: [`$(1 - a)(1 - d) - bc = ${plain(1 - a / 100, 2)} \\cdot ${plain(1 - d / 100, 2)} - ${plain(b / 100, 2)} \\cdot ${plain(c / 100, 2)} = ${plain(D, 4)}$`, `Active months: $${plain(1 - d / 100, 2)} / ${plain(D, 4)} = ${plain((1 - d / 100) / D, 3)}$`, `Times ${m}: ${plain(v, 1)} euros`] }; } },
    { s: 'Which end?', make: r => { const s = r.int(10, 60), g = r.int(20, 95 - s), l = 100 - s - g, v = 100 * g / (g + l); return { q: `A parcel at the customs: each day, it stays there with ${s}%, it is released with ${g}%, and it is sent back with ${l}%. With which chance, in percent, is it released in the end? (One decimal.)`, num: v, tol: .06, hint: 'The days on which nothing happens do not count.', steps: [`$${g} / (${g} + ${l})$, so ${plain(v, 1)}%`] }; } },
    { s: 'Is the coupon worth it?', make: r => { const A = r.int(60, 200), S = r.int(10, A - 20), k = r.int(2, 25), w = r.int(5, 40), b = r.int(0, w - 1), v = (w - b) / 100 * (A - S) - k; return { q: `An active customer is worth ${A} euros, a sleeping one ${S}. A coupon costs ${k} euros for each letter. With it, ${w}% of the sleepers wake up, without it ${b}%. What does one letter win or lose, in euros? (Two decimals, negative for a loss.)`, num: v, tol: .011, hint: 'Only the additional ones count (K8).', steps: [`Additional: $${w} - ${b} = ${w - b}$ points`, `$${plain((w - b) / 100, 2)} \\cdot (${A} - ${S}) - ${k} = ${plain(v, 2)}$`] }; } },
    /* Part 5: 20-23 */
    { s: 'The shelf next Sunday', make: r => { const D = [r.int(1, 4), r.int(2, 5), r.int(1, 3)], q = [...D, 10 - sum(D)].map(x => x * 10), S = r.int(3, 5), s = r.int(0, 1), x = r.int(0, S), y = x <= s ? S : x, z = r.int(Math.max(0, y - 3), y), v = z === 0 ? sum(q.filter((_, d) => d >= y)) : q[y - z]; return q[3] < 0 ? { q: `A shelf holds 2 pieces. The demand of a week is 0 with 30%, 1 with 40%, 2 or more with 30%. With which chance, in percent, is it empty next Sunday?`, num: 30, tol: .01, hint: 'Two or more', steps: ['Empty if at least 2 are wanted: 30%'] } : { q: `Weekly demand: 0 with ${q[0]}%, 1 with ${q[1]}%, 2 with ${q[2]}%, 3 with ${q[3]}%. Rule: if ${s} or fewer pieces are left on Sunday, order up to ${S} for Monday. Tonight there are ${x}. With which chance, in percent, are there ${z} next Sunday?`, num: v, tol: .01, hint: 'First: how many are there on Monday?', steps: [`Monday: ${y}`, z ? `${y - z} must be sold: ${v}%` : `At least ${y} must be wanted: ${v}%`] }; } },
    { s: 'Missing pieces', make: r => { const y = r.int(1, 2), D = [r.int(1, 3), r.int(1, 3), r.int(1, 3)], q = [...D, 10 - sum(D)].map(x => x * 10), v = sum(q.map((p, d) => p / 100 * Math.max(0, d - y))), k = r.int(10, 90); return { q: `On Monday, ${y} ${y > 1 ? 'pieces are' : 'piece is'} on the shelf. Demand: 0 with ${q[0]}%, 1 with ${q[1]}%, 2 with ${q[2]}%, 3 with ${q[3]}%. A customer who finds nothing costs ${k} euros. What do the missing pieces of this week cost, on average, in euros? (One decimal.)`, num: v * k, tol: .06, hint: 'E(D − y)⁺ times the price', steps: [`Missing on average: ${q.map((p, d) => d > y ? `${plain(p / 100, 1)} · ${d - y}` : '').filter(Boolean).join(' + ')} = ${plain(v, 2)}`, `Times ${k}: ${plain(v * k, 1)}`] }; } },
    { s: 'How often do you order?', make: r => { const A = [r.int(5, 30), r.int(5, 30), r.int(10, 30)], q = [...A, 100 - sum(A)], s = r.int(0, 2), k = r.int(10, 80), t = sum(q.slice(0, s + 1)), v = t / 100 * k * 52; return { q: `In the long run, the shelf holds 0, 1, 2 or 3 pieces on Sunday evening with the shares ${q.map(x => x + '%').join(', ')}. You order if ${s} or fewer are left. One order costs ${k} euros. What do the orders cost in a year of 52 weeks, in euros? (Round to one euro.)`, num: v, tol: .6, hint: 'Share of the weeks with an order, times 52, times the price', steps: [`Share: ${t}%`, `$${plain(t / 100, 2)} \\cdot 52 \\cdot ${k} = ${plain(v)}$`] }; } },
    { s: 'The empty shelf', make: r => { const l = r.int(5, 40) / 10, y = r.int(1, 4), p = Array.from({ length: y }, (_, d) => pois(l, d)), v = 100 * (1 - sum(p)); return { q: `On Monday, ${y} ${y > 1 ? 'pieces are' : 'piece is'} on the shelf. The demand of the week is Poisson with the mean ${plain(l, 1)}. With which chance, in percent, is the shelf empty on Sunday? (One decimal.)`, num: v, tol: .06, hint: `Empty if the demand is ${y} or more`, steps: [`Chance of less than ${y}: ${p.map(x => plain(x, 4)).join(' + ')} = ${plain(sum(p), 4)}`, `The rest: ${plain(v, 1)}%`] }; } },
    /* Part 6: 24-27 */
    { s: 'Only one brand', make: r => { const p = r.int(70, 98), n = r.int(5, 25), v = 100 * (p / 100) ** (n - 1); return { q: `A chain says: who has bought brand A buys it again with ${p}%. With which chance, in percent, does a household buy A in all of its ${n} purchases, if the first one was A? (One decimal.)`, num: v, tol: .06, hint: `${n - 1} arrows from A to A`, steps: [`$${plain(p / 100, 2)}^{${n - 1}} = ${plain(v / 100, 4)}$, so ${plain(v, 1)}%`] }; } },
    { s: 'Two kinds of people', make: r => { const w = r.int(1, 9) * 10, p = r.int(60, 99), q = r.int(1, 40), v = 100 * (w * p * p + (100 - w) * q * q) / (w * p + (100 - w) * q) / 100; return { q: `${w}% of all households buy brand A in ${p}% of their purchases, the others in ${q}%. Nobody has a memory: each purchase is independent. All buy equally often. You count all pairs in one table. How often does A follow A, in percent? (One decimal.)`, num: v, tol: .06, hint: 'Among the purchases of A, most come from the fans. Weight both groups with their share of the A purchases.', steps: [`Purchases of A, for each 100: fans $${plain(w / 100, 1)} \\cdot ${p} = ${plain(w * p / 100, 2)}$, others $${plain(1 - w / 100, 1)} \\cdot ${q} = ${plain((100 - w) * q / 100, 2)}$`, `$\\frac{${plain(w * p / 100, 2)} \\cdot ${p} + ${plain((100 - w) * q / 100, 2)} \\cdot ${q}}{${plain((w * p + (100 - w) * q) / 100, 2)}} = ${plain(v, 1)}$%`] }; } },
    { s: 'The test with distance 2', make: r => { const a = r.int(60, 95), b = r.int(5, 40), t = r.int(a - 5, 97), v = t - (a * a + (100 - a) * b) / 100; return { q: `Two brands. A follows A with ${a}%, and A follows B with ${b}%. In the data, the purchase after the next one is A again with ${t}%, if the present one is A. By how many points is this more than the chain says? (Two decimals, negative if it is less.)`, num: v, tol: .011, hint: 'The chain: A → A → A, plus A → B → A', steps: [`Chain: $${plain(a / 100, 2)}^2 + ${plain(1 - a / 100, 2)} \\cdot ${plain(b / 100, 2)} = ${plain((a * a + (100 - a) * b) / 1e4, 4)}$`, `$${t} - ${plain((a * a + (100 - a) * b) / 100, 2)} = ${plain(v, 2)}$`] }; } },
    { s: 'Real memory in standard deviations', make: r => { const m = r.int(400, 850) / 10, s = r.int(20, 120) / 100, d = r.int(-20, 90) / 10, x = m + d, v = d / s; return { q: `In ${plain(x, 1)}% of the purchases, the last brand is repeated. After 500 shuffles, the mean is ${plain(m, 1)}%, with a standard deviation of ${plain(s, 2)} points. How many standard deviations is reality away from "no memory"? (One decimal.)`, num: v, tol: .06, hint: '(real − mean) / standard deviation', steps: [`$(${plain(x, 1)} - ${plain(m, 1)}) / ${plain(s, 2)} = ${plain(v, 1)}$`] }; } },
    /* Part 7: 28-31 */
    { s: 'Broken for how long?', make: r => { const a = r.int(5, 120), b = r.int(1, 20), v = 100 * b / (a + b); return { q: `A forklift runs ${a} days on average, then the repair takes ${b} ${b > 1 ? 'days' : 'day'} on average. For how many percent of the time is it broken? (One decimal.)`, num: v, tol: .06, hint: 'Rates 1/a and 1/b, or simply one circle', steps: [`$${b} / (${a} + ${b})$, so ${plain(v, 1)}%`] }; } },
    { s: 'All forklifts run', make: r => { const n = r.int(3, 20), p = r.int(1, 25), k = r.int(0, 1), v = 100 * (k ? n * (p / 100) * (1 - p / 100) ** (n - 1) : (1 - p / 100) ** n); return { q: `${n} forklifts, and for each one there is a mechanic at once. Each forklift is broken for ${p}% of the time, independent of the others. For how many percent of the time ${k ? 'is <b>exactly one</b> broken' : 'do <b>all</b> of them run'}? (One decimal.)`, num: v, tol: .06, hint: 'Binomial (T6)', steps: [k ? `$${n} \\cdot ${plain(p / 100, 2)} \\cdot ${plain(1 - p / 100, 2)}^{${n - 1}} = ${plain(v / 100, 4)}$, so ${plain(v, 1)}%` : `$${plain(1 - p / 100, 2)}^{${n}} = ${plain(v / 100, 4)}$, so ${plain(v, 1)}%`] }; } },
    { s: 'One step of the crew', make: r => { const N = r.int(4, 30), c = r.int(1, 3), n = r.int(1, 5) > N ? 1 : r.int(1, Math.min(5, N)), f = r.int(2, 30) / 100, m = r.int(1, 4), p = r.int(20, 300) / 1000, v = p * (N - n + 1) * f / (Math.min(n, c) * m); return { q: `${N} forklifts. A running one breaks with the rate ${plain(f, 2)} per day. ${c} ${c > 1 ? 'mechanics repair' : 'mechanic repairs'} ${m} per day${c > 1 ? ' each' : ''}. The share of the time with ${n - 1} broken ones is ${plain(p, 3)}. What is the share with ${n} broken? (Four decimals.)`, num: v, tol: .00011, hint: 'Rate up from n − 1, divided by the rate down from n', steps: [`Up: $${N - n + 1} \\cdot ${plain(f, 2)} = ${plain((N - n + 1) * f, 2)}$`, `Down: $${Math.min(n, c)} \\cdot ${m} = ${Math.min(n, c) * m}$`, `$${plain(p, 3)} \\cdot ${plain((N - n + 1) * f, 2)} / ${Math.min(n, c) * m} = ${plain(v, 4)}$`] }; } },
    { s: 'Service or not?', make: r => { const a = r.int(2, 20), c = r.int(30, 95), b = r.int(10, 50), K = r.int(5, 30) * 100, s = r.int(1, 9) * 50, run = K * (a / c) / (1 + a / b + a / c), ser = s * (a / 100) / (1 + a / 100), v = run - ser; return { q: `Good becomes worn with ${a}% a day, worn breaks with ${b}%, broken is good again with ${c}%. A broken day costs ${plain(K)} euros. New plan: a worn machine gets one day of service for ${s} euros and is good again. How much cheaper is the new plan per day in the long run, in euros? (One decimal, negative if it is more expensive.)`, num: v, tol: .06, hint: 'Two chains. New plan: only good and service.', steps: [`Old: broken $\\frac{${a}/${c}}{1 + ${a}/${b} + ${a}/${c}} = ${plain((a / c) / (1 + a / b + a / c), 4)}$, so ${plain(run, 2)} euros`, `New: service $\\frac{${plain(a / 100, 2)}}{${plain(1 + a / 100, 2)}} = ${plain(a / (100 + a), 4)}$, so ${plain(ser, 2)} euros`, `Difference: ${plain(v, 1)}`] }; } }],
  quiz: [
    { q: 'What makes a process a Markov chain?', opts: [['The next state depends only on the present one', 'The way there does not matter.'], ['It has only a few states', 'It may have millions.'], ['All states are equally likely', 'They rarely are.']] },
    { q: 'P = [[0.9, 0.1], [0.4, 0.6]]. What is the chance from state 1 to state 2 in two steps, in percent?', num: 15, tol: .01, hint: '0.9 · 0.1 + 0.1 · 0.6', why: 'Two ways: stay and go, or go and stay.' },
    { q: 'What does π = πP mean?', opts: [['One more step does not change the shares', 'As many go in as go out, in each state.'], ['Nothing moves any more', 'Single machines still change their state.'], ['P is the unit matrix', 'It holds for nearly every P.']] },
    { q: 'A machine breaks with 4% a day and is repaired with 36% a day. For how many percent of the days is it broken?', num: 10, tol: .01, hint: '4 / (4 + 36)', why: 'a / (a + b).' },
    { q: 'What does the second eigenvalue tell you?', opts: [['How fast the chain forgets its beginning', 'After n steps, about λⁿ is left.'], ['The share of the second state', 'This is π.'], ['The number of states', 'No.']] },
    { q: 'When is there exactly one long run that every start approaches?', opts: [['If every state can be reached from every other one, and the chain does not swing', 'Irreducible and not periodic.'], ['Always', 'Think of two traps, or of the pendulum.'], ['Only if no entry of the table is zero', 'This is enough, but not necessary.']] },
    { q: 'From "worn", a machine breaks with 12.5% a day. How many days until then, on average?', num: 8, tol: .01, hint: '1 / 0.125', why: 'Geometric.' },
    { q: 'What does (I − Q)⁻¹ contain?', opts: [['The average number of steps in each state before the end', 'One row for each start.'], ['The chances for the next step', 'This is Q itself.'], ['The long-run shares', 'In the long run, all are absorbed.']] },
    { q: 'What must be in a state?', opts: [['Everything from the past that still matters for the future', 'And nothing more, if you want small tables.'], ['The complete history', 'Then the table would be endless.'], ['Only what can be measured easily', 'Then the chain may be wrong.']] },
    { q: 'You estimate a table by counting, and its long run fits the data. What have you shown?', opts: [['Nothing. It fits always', 'Test it with pairs at a larger distance.'], ['That the chain is right', 'The crackers fitted, too.'], ['That there is enough data', 'It would also fit with 20 purchases.']] },
    { q: 'Half of the households buy A always, the other half never. Nobody changes. How often does A follow A in the common table, in percent?', num: 100, tol: .01, hint: 'Who buys A?', why: 'It looks like perfect loyalty after a purchase, but it is only who they are.' },
    { q: 'What did the shuffle of the crackers show?', opts: [['Most of the "loyalty" is that households are different', '84% before, 83% after it.'], ['Households buy at random', 'Each household has clear favorites.'], ['The data was wrong', 'It was the model.']] },
    { q: 'Why does a second mechanic help so much with 12 forklifts?', opts: [['With one, broken forklifts wait for each other', '3.2 are down, and only 0.9 of them are being repaired.'], ['Two mechanics repair one forklift in half the time', 'In our model, each works on his own forklift.'], ['Forklifts then break less often', 'Their rate does not change.']] }],
  handoff: ['r10', 'You compared two plans for the machine: run on, or give it a service. With two plans, this is easy. But a real problem has hundreds of states and a choice in each of them, and what you do today changes what you can do tomorrow. In the 1950s, Richard Bellman found a method that looks at the last day first and goes backwards. It finds the best of millions of plans without trying them. This is dynamic programming.'],
  figs: {
    walk(b) { figure(b, 'A machine lives', 'Green: good. Blue: worn. Red: broken. The bars show the shares of all days until now.'); const r = dice(5), C = ['teal', 'blue', 'hot'], N = ['good', 'worn', 'broken']; let D = [0]; const say = el('<p class="say" role="status"></p>'), day = () => { const u = uni(r), p = MACHINE[D.at(-1)]; D.push(u < p[0] ? 0 : u < p[0] + p[1] ? 1 : 2); }, draw = plot(b, 330, w => { const cx = w / 2, dx = Math.min(w / 2 - 50, 200), P = [[cx - dx, 74], [cx + dx, 74], [cx, 170]], s = D.at(-1), A = (a, c, t, lx, ly, bend = 0) => { const L = Math.hypot(c[0] - a[0], c[1] - a[1]), u = [(c[0] - a[0]) / L, (c[1] - a[1]) / L], p = [a[0] + u[0] * 34, a[1] + u[1] * 34], q = [c[0] - u[0] * 38, c[1] - u[1] * 38], n = [-u[1], u[0]]; return `<path d="M${p[0] + n[0] * bend} ${p[1] + n[1] * bend}L${q[0] + n[0] * bend} ${q[1] + n[1] * bend}" stroke="var(--ink)" stroke-width="2"/><path d="M${q[0] + n[0] * bend + u[0] * 6} ${q[1] + n[1] * bend + u[1] * 6}l${-u[0] * 12 - u[1] * 6} ${-u[1] * 12 + u[0] * 6}l${u[1] * 12} ${-u[0] * 12}Z" fill="var(--ink)"/><text x="${lx}" y="${ly}" text-anchor="middle">${t}</text>`; }, last = D.slice(-Math.floor((w - 20) / 9)), sh = [0, 1, 2].map(k => D.filter(x => x === k).length / D.length), bw = w - 90; return A(P[0], P[1], '7%', cx, 62) + A(P[0], P[2], '1%', cx - dx * .72, 146, 7) + A(P[2], P[0], '60%', cx - dx * .28, 116, 7) + A(P[1], P[2], '20%', cx + dx * .66, 142) + P.map(([x, y], k) => `<circle cx="${x}" cy="${y}" r="30" fill="var(--${C[k]})" opacity="${s === k ? 1 : .32}"/>${s === k ? `<circle cx="${x}" cy="${y}" r="35" data-k="now" fill="none" stroke="var(--${C[k]})" stroke-width="3"/>` : ''}<text x="${x}" y="${k === 2 ? y + 52 : y - 42}" text-anchor="middle" font-weight="700">${N[k]}</text><text x="${x}" y="${y + 5}" text-anchor="middle" style="fill:var(--${s === k ? 'bg' : 'ink'})" font-weight="700">${['92%', '80%', '40%'][k]}</text>`).join('') + last.map((k, i) => `<rect x="${10 + i * 9}" y="238" width="8" height="18" fill="var(--${C[k]})"/>`).join('') + [0, 1, 2].map(k => `<text x="0" y="${280 + k * 20}">${N[k]}</text><rect x="52" y="${269 + k * 20}" width="${Math.max(1, sh[k] * bw * .8)}" height="13" fill="var(--${C[k]})"/><text x="${58 + sh[k] * bw * .8}" y="${280 + k * 20}">${pc(sh[k], 1)}</text>`).join(''); }, 'Three circles with arrows, and a strip of days', true), go = () => { draw(); say.innerHTML = `Day ${fmt(D.length)}: the machine is <b>${N[D.at(-1)]}</b>. Until now it was broken on ${D.filter(x => x === 2).length} days. ${D.length > 900 ? 'The shares hardly move any more.' : ''}`; }; b.append(say); const B = (t, n) => { const x = el(`<button type="button" class="go">${t}</button>`); x.onclick = () => { for (let i = 0; i < n; i++) day(); go(); }; return x; }; controls(b, B('1 day', 1), B('30 days', 30), B('1,000 days', 1000)); go(); },
    forget(b) { figure(b, 'Three beginnings, one end', 'The chance to be broken in n days, if the machine is good, worn or broken today.'); let n = 1; const S = [['Good today', 'teal'], ['Worn today', 'blue'], ['Broken today', 'hot']], G = S.map((_, i) => { let p = [0, 0, 0]; p[i] = 1; const o = [p[2]]; for (let k = 0; k < 30; k++) { p = step(p, MACHINE); o.push(p[2]); } return o; }), say = el('<p class="say" role="status"></p>'), draw = plot(b, 290, w => { const F = frame(w, 290, [0, 30, [0, 5, 10, 15, 20, 25, 30], 'days'], [0, 1, [0, .2, .4, .6, .8, 1], '', v => pc(v)], 40); return F.grid + `<path d="M${F.X(0)} ${F.Y(.0899)}H${F.X(30)}" stroke="var(--ink)" stroke-dasharray="6 5"/>` + G.map((g, i) => `<path d="M${g.map((v, k) => `${F.X(k)} ${F.Y(v)}`).join('L')}" fill="none" stroke="var(--${S[i][1]})" stroke-width="3"/><circle cx="${F.X(n)}" cy="${F.Y(g[n])}" r="6" fill="var(--${S[i][1]})"/>`).join('') + `<path d="M${F.X(n)} ${F.Y(0)}V${F.Y(1)}" stroke="var(--ink)" stroke-dasharray="3 4" opacity=".6"/>`; }, 'Three curves that meet', true), go = () => { draw(); say.innerHTML = `In ${n} ${n === 1 ? 'day' : 'days'}: broken with ${G.map((g, i) => `<b>${pc(g[n], 1)}</b> (${S[i][0].toLowerCase()})`).join(', ')}. ${n > 17 ? 'The beginning is forgotten.' : ''}`; }; b.append(legend(S.map(([t, c]) => [t, `var(--${c})`])), say); controls(b, range('Days', { min: 0, max: 30, value: 1, show: v => v }, v => { n = v; go(); })); go(); },
    swing(b) { figure(b, 'A pendulum that gets lazy', 'The chance that the truck is in Hanoi. On day 0 it is there for sure.'); let s = 0; const say = el('<p class="say" role="status"></p>'), V = () => { const o = [1]; for (let k = 0; k < 40; k++) o.push(o[k] * s / 100 + (1 - o[k]) * (1 - s / 100)); return o; }, draw = plot(b, 260, w => { const F = frame(w, 260, [0, 40, [0, 10, 20, 30, 40], 'days'], [0, 1, [0, .25, .5, .75, 1], '', v => pc(v)], 40), v = V(); return F.grid + `<path d="M${F.X(0)} ${F.Y(.5)}H${F.X(40)}" stroke="var(--ink)" stroke-dasharray="6 5"/><path d="M${v.map((y, k) => `${F.X(k)} ${F.Y(y)}`).join('L')}" fill="none" stroke="var(--teal)" stroke-width="2"/>` + v.map((y, k) => `<circle cx="${F.X(k)}" cy="${F.Y(y)}" r="${w < 480 ? 3 : 4.5}" fill="var(--${k % 2 ? 'hot' : 'navy'})"/>`).join(''); }, 'Points that jump up and down', true), go = () => { draw(); const v = V(); say.innerHTML = s ? `With ${s}% the truck stays for a day. The second eigenvalue is ${fmt(2 * s / 100 - 1, 2)}. After 40 days, the chance is <b>${pc(v[40], 1)}</b>.` : 'The truck changes every day. The second eigenvalue is −1, and nothing is ever forgotten.'; }; b.append(legend([['Even days', 'var(--navy)'], ['Odd days', 'var(--hot)']]), say); controls(b, range('Stays for a day', { min: 0, max: 50, value: 0, show: v => v + '%' }, v => { s = v; go(); })); go(); },
    shrink(b) { figure(b, 'The largest falls, the smallest rises', 'One column of Pⁿ: broken in n days. Every entry of this table is at least 5%.'); const P = [[.85, .10, .05], [.05, .75, .20], [.60, .05, .35]], R = (() => { let p = [0, 1, 2].map(i => [0, 1, 2].map(j => +(i === j))); const o = []; for (let k = 0; k <= 16; k++) { const c = p.map(x => x[2]); o.push([Math.max(...c), Math.min(...c)]); p = p.map(x => step(x, P)); } return o; })(); let n = 1; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 270, w => { const F = frame(w, 270, [0, 16, [0, 4, 8, 12, 16], 'days'], [0, 1, [0, .2, .4, .6, .8, 1], '', v => pc(v)], 40); return F.grid + `<path d="M${R.map((x, k) => `${F.X(k)} ${F.Y(x[0])}`).join('L')}L${R.map((x, k) => `${F.X(k)} ${F.Y(x[1])}`).reverse().join('L')}Z" fill="var(--teal)" opacity=".2"/>` + [[0, 'hot'], [1, 'navy']].map(([j, c]) => `<path d="M${R.map((x, k) => `${F.X(k)} ${F.Y(x[j])}`).join('L')}" fill="none" stroke="var(--${c})" stroke-width="3"/>`).join('') + `<path d="M${F.X(n)} ${F.Y(R[n][0])}V${F.Y(R[n][1])}" stroke="var(--ink)" stroke-width="4"/>`; }, 'Two curves that close like scissors', true), go = () => { draw(); const g = R[n][0] - R[n][1]; say.innerHTML = `Day ${n}: largest ${pc(R[n][0], 1)}, smallest ${pc(R[n][1], 1)}, gap <b>${pc(g, 1)}</b>. The proof promises at most 0.9<sup>${n}</sup> = ${pc(.9 ** n, 1)}. ${n ? 'In reality it is much faster.' : ''}`; }; b.append(legend([['Largest number', 'var(--hot)'], ['Smallest number', 'var(--navy)']]), say); controls(b, range('Days', { min: 0, max: 16, value: 1, show: v => v }, v => { n = v; go(); })); go(); },
    first(b) { figure(b, 'The first breakdown', 'Share of the machines that break for the first time on day 1, 2, 3, …'); let s = 0; const G = [0, 1].map(i => { let p = [0, 0]; p[i] = 1; const o = []; for (let k = 0; k < 400; k++) { o.push(p[0] * .01 + p[1] * .2); p = [p[0] * .92, p[0] * .07 + p[1] * .8]; } return o; }), say = el('<p class="say" role="status"></p>'), draw = plot(b, 270, w => { const m = [16.875, 5][s], F = frame(w, 270, [0, 60, [0, 10, 20, 30, 40, 50, 60], 'days'], s ? [0, .22, [0, .05, .1, .15, .2], '', v => pc(v)] : [0, .055, [0, .01, .02, .03, .04, .05], '', v => pc(v)], 40), bw = F.X(1) - F.X(0); return F.grid + G[s].slice(0, 60).map((v, k) => `<rect x="${F.X(k + .5)}" y="${F.Y(v)}" width="${bw * .85}" height="${F.Y(0) - F.Y(v)}" fill="var(--teal)"/>`).join('') + `<path d="M${F.X(m)} ${F.Y(0)}V${F.Y(s ? .21 : .052)}" stroke="var(--hot)" stroke-width="2.5" stroke-dasharray="6 4"/><text x="${F.X(m) + 7}" y="${F.Y(s ? .21 : .052) + 12}" font-weight="700">average ${fmt(m, 1)}</text>`; }, 'Bars that rise and fall with a long tail', true), go = () => { draw(); const c = n => sum(G[s].slice(0, n)); say.innerHTML = `${s ? 'Worn' : 'Good'} today: broken within 7 days with <b>${pc(c(7))}</b>, half of them after ${G[s].findIndex((_, k) => c(k + 1) >= .5) + 1} days. After 40 days, ${pc(1 - c(40), 1)} still run without a breakdown.`; }; b.append(say); controls(b, seg('Today', [[0, 'Good today'], [1, 'Worn today']], 0, v => { s = +v; go(); })); go(); },
    ends(b) { figure(b, 'One hundred customers', 'All are active today. Where are they in n months?'); let n = 3, k = 0; const Q = [CLIENT, [[.75, .20, .05], [.2, .5, .3], [0, 0, 1]], [[.7, .25, .05], [.25, .45, .3], [0, 0, 1]]], say = el('<p class="say" role="status"></p>'), H = () => { let p = [1, 0, 0]; const o = [p]; for (let i = 0; i < 300; i++) o.push(p = step(p, Q[k])); return o; }, draw = plot(b, 280, w => { const F = frame(w, 280, [0, 24, [0, 6, 12, 18, 24], 'months'], [0, 1, [0, .25, .5, .75, 1], '', v => fmt(100 * v)], 34), h = H().slice(0, 25), A = (lo, hi, c) => `<path d="M${h.map((p, i) => `${F.X(i)} ${F.Y(hi(p))}`).join('L')}L${h.map((p, i) => `${F.X(i)} ${F.Y(lo(p))}`).reverse().join('L')}Z" fill="var(--${c})"/>`; return A(() => 0, p => p[0], 'teal') + A(p => p[0], p => p[0] + p[1], 'blue') + F.grid + `<path d="M${F.X(n)} ${F.Y(0)}V${F.Y(1)}" stroke="var(--ink)" stroke-width="2"/>`; }, 'Two areas that become smaller', true), go = () => { draw(); const h = H(), p = h[n]; say.innerHTML = `After ${n} months: ${fmt(100 * p[0])} active, ${fmt(100 * p[1])} asleep, <b>${fmt(100 * p[2])} gone</b>. The whole green area: ${fmt(sum(h.map(x => x[0])), 2)} active months for each customer, times 20 euros = <b>${fmt(20 * sum(h.map(x => x[0])), 0)} euros</b>.`; }; b.append(legend([['Active', 'var(--teal)'], ['Asleep', 'var(--blue)']]), say); controls(b, range('Months', { min: 0, max: 24, value: 3, show: v => v }, v => { n = v; go(); }), seg('Change', [[0, 'Today'], [1, 'Fewer fall asleep'], [2, 'More wake up']], 0, v => { k = +v; go(); })); go(); },
    stock(b) { figure(b, 'The long run of a shelf', 'Share of the Sundays with 0, 1, 2, … pieces left, before the order.'); let want = 1, s = 1, S = 4; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 270, w => { const { T } = shelf(s, S), p = longRun(T), m = Math.max(...p), top = Math.ceil(m * 10) / 10, F = frame(w, 270, [-.5, 14.5, w < 480 ? [0, 3, 6, 9, 12] : [0, 2, 4, 6, 8, 10, 12, 14], 'pieces on Sunday evening'], [0, top, [0, .1, .2, .3, .4, .5, .6].filter(x => x <= top + 1e-9), '', v => pc(v)], 40), bw = (F.X(1) - F.X(0)) * .8; return F.grid + p.map((v, i) => `<rect x="${F.X(i) - bw / 2}" y="${F.Y(v)}" width="${bw}" height="${F.Y(0) - F.Y(v)}" rx="2" fill="var(--${i <= s ? 'hot' : 'teal'})"/>`).join(''); }, 'Bars for the stock', true), go = () => { s = Math.min(want, S - 1); draw(); const { T, c } = shelf(s, S), p = longRun(T), k = sum(p.map((x, i) => x * c[i])); say.innerHTML = `${want >= S ? 's must be smaller than S. ' : ''}Rule (${s}, ${S}): you order in ${pc(sum(p.slice(0, s + 1)))} of the weeks, the shelf is empty on ${pc(p[0])} of the Sundays. Cost: <b>${fmt(k, 2)} euros a week</b>. ${k < 12.85 ? 'This is the best rule.' : k < 13.3 ? 'Very near to the best one (12.84).' : `The best rule costs 12.84.`}`; }; b.append(legend([['Here you order', 'var(--hot)'], ['Here you do nothing', 'var(--teal)']]), say); controls(b, range('s: order if so many are left', { min: 0, max: 6, value: 1, show: v => v }, v => { want = v; go(); }), range('S: fill up to', { min: 2, max: 14, value: 4, show: v => v }, v => { S = v; go(); })); go(); },
    ten(b) { figure(b, 'The households do not forget', 'The same brand again, 1 to 12 purchases later. 136 real households.'); let k = 'N'; const N = { N: 'Nabisco', P: 'Private label' }, say = el('<p class="say" role="status"></p>'), draw = plot(b, 290, w => { const [a, c, m] = AGAIN[k], F = frame(w, 290, [0, 12.5, [1, 2, 4, 6, 8, 10, 12], 'purchases later'], [0, 1, [0, .2, .4, .6, .8, 1], '', v => pc(v)], 40), L = (v, col, d) => `<path d="M${v.map((y, i) => `${F.X(i + 1)} ${F.Y(y)}`).join('L')}" fill="none" stroke="var(--${col})" stroke-width="3"${d ? ' stroke-dasharray="7 5"' : ''}/>` + v.map((y, i) => `<circle cx="${F.X(i + 1)}" cy="${F.Y(y)}" r="5" fill="var(--${col})"/>`).join(''); return F.grid + `<path d="M${F.X(0)} ${F.Y(m)}H${F.X(12.5)}" stroke="var(--ink)" stroke-dasharray="3 4"/><text x="${F.X(12.4)}" y="${F.Y(m) + 18}" text-anchor="end">share of the brand</text>` + L(c, 'hot', 1) + L(a, 'teal'); }, 'A flat line above a falling one', true), go = () => { draw(); const [a, c] = AGAIN[k]; say.innerHTML = `${N[k]} today. Ten purchases later, it is ${N[k]} again in <b>${pc(a[9])}</b> of the cases. The chain promised ${pc(c[9])}.`; }; b.append(legend([['Real households', 'var(--teal)'], ['What the chain says: Pⁿ', 'var(--hot)']]), say); controls(b, seg('Brand', Object.entries(N), k, v => { k = v; go(); })); go(); },
    crew(b) { figure(b, 'How many are broken?', '12 forklifts. Share of the time with 0, 1, 2, … broken ones. A repair takes one day.'); let c = 1, d = 10; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 280, w => { const p = crew(12, c, 1 / d, 1), m = Math.ceil(Math.max(...p) * 10) / 10, F = frame(w, 280, [-.5, 12.5, [0, 2, 4, 6, 8, 10, 12], 'broken forklifts'], [0, m, [0, .1, .2, .3, .4, .5, .6, .7, .8].filter(x => x <= m + 1e-9), '', v => pc(v)], 40), bw = (F.X(1) - F.X(0)) * .8; return F.grid + p.map((v, n) => `<rect x="${F.X(n) - bw / 2}" y="${F.Y(v)}" width="${bw}" height="${F.Y(0) - F.Y(v)}" rx="2" fill="var(--${n > c ? 'hot' : 'teal'})"/>`).join(''); }, 'Bars for the number of broken forklifts', true), go = () => { draw(); const p = crew(12, c, 1 / d, 1), L = sum(p.map((v, n) => n * v)); say.innerHTML = `${c} ${c > 1 ? 'mechanics' : 'mechanic'}: on average <b>${fmt(L, 1)}</b> forklifts are down. Cost: ${fmt(L, 2)} · 120 + ${c} · 200 = <b>${fmt(120 * L + 200 * c, 0)} euros a day</b>.`; }; b.append(legend([['Nobody waits', 'var(--teal)'], ['A broken forklift waits for a mechanic', 'var(--hot)']]), say); controls(b, seg('Mechanics', [[1, '1 mechanic'], [2, '2 mechanics'], [3, '3 mechanics']], 1, v => { c = +v; go(); }), range('Runs without a breakdown', { min: 4, max: 40, value: 10, show: v => v + ' days' }, v => { d = v; go(); })); go(); } } }; }
