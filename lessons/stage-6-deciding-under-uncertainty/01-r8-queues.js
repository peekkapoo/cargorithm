/* R8: queues with several servers. The dock (10 trucks an hour, half an hour of work, doors for 40 euros an hour, a waiting truck for 60) is invented. One real day of a snack bar with 1,434 customers is in data/r8-snack-bar.js (source `tyl`). */
{ const R = String.raw, { sum, mean } = Stat, IMP = 'import numpy as np\nimport pandas as pd\n', root = Math.sqrt,
  plain = (x, d = 0) => fmt(x, d).replace(/,/g, '').replace('−', '-'), pc = (x, d = 0) => fmt(x * 100, d) + '%',
  tab = (h, rows) => `<div class="scroll"><table>${h.some(Boolean) ? `<thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead>` : ''}<tbody>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,
  code = s => `<pre class="ex"><code>${s}</code></pre>`,
  /* Erlang: chance to be refused (B), chance to wait (C), average wait */
  erlB = (c, a) => { let b = 1; for (let k = 1; k <= c; k++) b = a * b / (k + a * b); return b; },
  erlC = (c, a) => { const b = erlB(c, a); return b / (1 - a / c * (1 - b)); },
  wq = (c, l, m) => erlC(c, l / m) / (c * m - l),
  /* probabilities of 0 … K trucks with c doors and at most K places */
  probs = (c, K, a) => { const p = [1]; for (let n = 1; n <= K; n++) p.push(p[n - 1] * a / Math.min(n, c)); const s = sum(p); return p.map(x => x / s); },
  /* the real day: arrivals in seconds after 7:30, and 110 measured service times */
  DAY = (() => { let o; return () => o ??= { t: Store.files['grill.csv'].trim().split('\n').slice(1).map(Number), s: Store.files['serving.csv'].trim().split('\n').slice(1).map(Number) }; })(),
  serve = (t, s, c, r) => { const free = Array(c).fill(0); return t.map(x => { let k = 0; for (let i = 1; i < c; i++) if (free[i] < free[k]) k = i; const b = Math.max(x, free[k]); free[k] = b + s[r.int(0, s.length - 1)]; return b - x; }); };
Lessons.r8 = { code: 'R8', title: 'Queues', cpim: null,
  lead: 'Ten trucks arrive in an hour, and each one needs a door for half an hour. So you need five doors. With five doors, the queue grows for ever. With six, a truck waits 18 minutes. With seven, 5. In this lesson you prove these numbers, and learn the rule that telephone companies have used for a hundred years.',
  strands: ['math', 'sc', 'data'],
  days: [
    ['Rush hour at the dock', ['dock', 'little', 'random', 'drill1'], 65, 'You will know the smallest number of doors, and prove a law that holds for every queue in the world.'],
    ['Up and down one step', ['steps', 'one', 'see', 'drill2'], 70, 'You will write the balance of a queue, and derive its whole behavior from one line.'],
    ['Several doors', ['several', 'recipe', 'pool', 'drill3'], 70, 'You will derive the formula of Erlang, and calculate it for 300 doors without a single overflow.'],
    ['How many are enough?', ['cost', 'promise', 'root', 'drill4'], 70, 'You will choose the number of doors by money and by promise, and know a rule for the back of an envelope.'],
    ['When the yard is full', ['full', 'away', 'drill5'], 55, 'You will calculate with trucks that are sent away, and see why "no queue" can be bad news.'],
    ['Door after door', ['behind', 'network', 'where', 'drill6'], 70, 'You will put queues together to a network, and find out where a minute is cheapest.'],
    ['One real day', ['form', 'rush', 'grill', 'report', 'drill7'], 85, 'You will see a formula fail by a factor of 40, understand why, and write three honest letters.']],
  sections: [
    { id: 'dock', lens: 'sc', title: 'Five doors are not enough', html: R`
<p>A food warehouse has a rush hour from 6:00 to 10:00. On average $\lambda = 10$ trucks arrive per hour. To unload one takes half an hour on average, so one door serves $\mu = 2$ trucks per hour. (Both numbers are invented. The day in Part 7 is real.) How many doors does the warehouse need?</p>
<p>Begin with the work, and forget the waiting for a moment. Ten trucks an hour bring $10 \cdot \frac12 = 5$ hours of work into each hour:</p>
$$a = \frac{\lambda}{\mu} = 5$$
<p>This number is called the [[offered load::Work that arrives per hour, in hours. It says how many servers are busy on average]]. It is measured in erlangs, after the Danish engineer Agner Krarup Erlang. He worked for the telephone company of Copenhagen, and wanted to know how many lines a town needs. {{orh}} On average, five doors are busy. With $c$ doors, each one is busy for the share $\rho = \frac{a}{c}$ of the time.</p>
<p>So are five doors enough? For the work alone, they are exactly enough, because $\rho$ would be 100%. But in S17 you saw what this means. Each minute in which a door stands empty is lost for ever, so the queue grows without an end. The work does not come evenly, so five doors can only do it if a truck is always waiting. Therefore the question is not "how many for the work?", but <b>"how many more?"</b></p>
${tab(['Doors', 'Busy', 'A truck waits (average)'], [[5, '100%', 'longer and longer'], [6, '83%', '<b>17.6 minutes</b>'], [7, '71%', '4.9 minutes'], [8, '63%', '1.7 minutes'], [10, '50%', '13 seconds']])}
<p>Read the table twice, because it is strange. The sixth door brings the wait from "endless" to 17.6 minutes. The seventh brings it to little more than a quarter of that. The tenth brings seconds. If a door were simply a door, each one should bring about the same. So behind this table there must be a law, and it is not a straight line. S17 gave you a feeling for it. In this lesson you will derive it, line by line, and at the end you will know for which docks it is true, and for which it lies.</p>
<div data-ask="0"></div>` },
    { id: 'little', lens: 'math', title: 'A law without any assumption', html: R`
<p>We begin with a law that holds always. You know Little's law from S2: the number of trucks in the yard is the rate times the time, $L = \lambda W$. There we believed it. Now we prove it, with one picture.</p>
<div data-fig="area"></div>
<p>Each truck is a strip, from its arrival to its departure. Look at the colored <b>area</b>. What is it, and in which unit? It is trucks times hours. Calculate it in two ways.</p>
<p><b>By columns:</b> in each minute, count the trucks. The area is the average number $L$, times the length $T$ of the day. <b>By rows:</b> each truck is one strip, and its length is the time that this truck stays. With $n$ trucks, the area is $n$ times the average time $W$. But it is one and the same area:</p>
$$L \cdot T = n \cdot W \quad\Rightarrow\quad L = \frac{n}{T}\,W = \boxed{\lambda W} \qquad \blacksquare$$
<p>(The day begins and ends with an empty yard, so that no strip is cut.) This is the whole proof. Now look for the assumptions. We used no Poisson, no order and no number of doors, and nobody asked who is served first. So the law holds for every place with a door, for a yard, a shelf or a hospital. {{ltl}}</p>
<p>And you may choose what "the place" is. Take only the queue: $L_q = \lambda W_q$. Take only the doors: a truck stays there for $\frac1\mu$, so the number of busy doors is $\lambda \cdot \frac1\mu = a$. That is where the 5 comes from. We will use this trick in nearly every section: if you know how <b>many</b>, you know how <b>long</b>.</p>
<div data-run="0"></div>
<div data-ask="1"></div>` },
    { id: 'random', lens: 'math', title: 'As random as possible', html: R`
<p>Little connects two unknown numbers, but he tells us neither of them. For the rest we need to know <b>how</b> the trucks come. If they came exactly every six minutes, and each took exactly half an hour, nobody would ever wait. So the queue is made by chance, and we need a model of chance.</p>
<p>The easiest world is the most random one. You know it from T6. In each tiny moment $h$, a truck comes with the chance $\lambda h$, whatever happened before. So the gaps are exponential, and the counts are Poisson. For trucks from many different companies that know nothing of each other, this is not a bad picture.</p>
<p>Take the same for the work: a busy door finishes in the next moment $h$ with the chance $\mu h$, no matter how long it has been busy. This is a strange assumption. You will say: "Unloading is not like this!" You are right, and we will repair it in Part 7. But look first at the gift that we get for it. The future now depends only on <b>how many trucks are here</b>. Not on the time of their arrival, not on how long they have been standing at the door. The whole history of the morning fits into one number.</p>
<p>In the books, this world has the short name <b>M/M/c</b>: M for "memoryless" arrivals, M for memoryless work, $c$ for the number of doors.</p>
<div data-ask="2"></div>` },
    { id: 'drill1', lens: 'sc', title: 'Practice: load and Little', html: '<div data-drills="0-4"></div>' },
    { id: 'steps', lens: 'math', title: 'As often up as down', html: R`
<p>So let us follow this one number. Let $n$ be the number of trucks in the yard, waiting or at a door. In one moment it can only change by one: up, if a truck comes (rate $\lambda$), or down, if one is finished. How fast does it go down? With $n$ trucks and $c$ doors, $\min(n, c)$ doors are working. So the rate down is $\mu_n = \min(n, c) \cdot \mu$.</p>
<p>Think of a staircase. The queue walks up and down, by chance, for days. It is hopeless to say where it will be at 9:17. But we can ask in which share of the time it stands on each step. Look at the line between step $n - 1$ and step $n$. Whoever goes up over this line must come down before he can go up again. So in a long time, he crosses it <b>as often upwards as downwards</b>.</p>
<p>How often does he go up? He must be on step $n-1$, and then a truck must come. How often does he go down? He must be on step $n$, and then a door must finish. Let $p_n$ be the share of the time with $n$ trucks. Then both must be equal:</p>
$$\boxed{\ \lambda\, p_{n-1} = \mu_n\, p_n\ } \quad\Rightarrow\quad p_n = p_{n-1} \cdot \frac{\lambda}{\mu_n}$$
<p>That is all. One line, and everything in this lesson follows from it. Start with any number for $p_0$, multiply step by step, and at the end divide by the sum, so that all shares together are 1.</p>
<p>Now read the factor $\frac{\lambda}{\mu_n}$. As long as it is larger than 1, the next step is <b>more</b> probable than the last one. When it falls below 1, the shares become smaller. For 10 trucks an hour and 6 doors, where will the top of the hill be?</p>
<div data-fig="stairs"></div>
<div data-run="1"></div>
<div data-ask="3"></div>` },
    { id: 'one', lens: 'math', title: 'One door', html: R`
<p>Take the simplest staircase first. With one door, each step has the same factor $\rho = \frac{\lambda}{\mu}$, so $p_n = \rho^n p_0$. The sum of all is a geometric series (T2): $p_0 (1 + \rho + \rho^2 + \dots) = \frac{p_0}{1 - \rho} = 1$. It has a value only if $\rho &lt; 1$. Otherwise there is no rest, and the queue runs away. So the mathematics finds by itself what we said about the five doors.</p>
$$p_n = (1 - \rho)\,\rho^n, \qquad L = \sum n\,p_n = \frac{\rho}{1 - \rho}, \qquad W = \frac{L}{\lambda} = \boxed{\frac{1}{\mu - \lambda}}$$
<p>The last step is Little's law. Read the result aloud: the time in the system is one divided by <b>what the door could do more</b>. Not what it does, not how fast it is, only the difference. A ticket window serves 30 people an hour, and 24 come. Then a person stays $\frac{1}{30 - 24}$ hour, 10 minutes, although his ticket takes only 2.</p>
<p>Test it. If nobody else comes, $\lambda \to 0$, a person stays $\frac1\mu$: only his own ticket. If $\lambda$ comes close to $\mu$, the number below the line goes to zero, and the time grows without a limit. Between these two ends, the formula never becomes gentle. It only looks gentle as long as you are far from the wall.</p>
<p>And what about the whole distribution? One can show (with the sums of T6) that the time in the system is exponential, too, with the rate $\mu - \lambda$. So $P(T &gt; t) = e^{-(\mu - \lambda) t}$. At the window, $e^{-6 \cdot 0.5} = 5\%$ stay longer than half an hour. So the average is 10 minutes, but one person in twenty is there for half an hour. Ask him about the average.</p>
<div data-ask="4"></div>` },
    { id: 'see', lens: 'math', title: 'What does the driver see?', html: R`
<p>There is a small hole in what we have done, and it is easy to miss. $p_n$ is a share of <b>time</b>. But a driver does not ask the clock. He asks what he finds when he arrives. Is this the same?</p>
<p>It is not always the same. Think of a doctor with appointments at 9:00, 9:30 and 10:00. Each patient needs 25 minutes, so the doctor is busy 83% of the time. But every patient finds the room <b>empty</b>. The clock and the patients see two different worlds.</p>
<p>For Poisson arrivals, it <b>is</b> the same. A truck comes in the next moment with the chance $\lambda h$, whatever the yard looks like. So the arrivals choose their moments like a blind man who throws darts at the time axis. If the yard is full for 10% of the time, 10% of the darts hit a full yard. This is known by a tasty name: PASTA, "Poisson arrivals see time averages". {{wlf}}</p>
<p>We need it for the next step, because "all doors are busy for 58.8% of the time" shall mean "58.8% of the trucks must wait". But it is also a warning. If your trucks have appointments, they do not see the average. They see something better.</p>
<div data-ask="5"></div>` },
    { id: 'drill2', lens: 'math', title: 'Practice: up and down', html: '<div data-drills="5-9"></div>' },
    { id: 'several', lens: 'math', title: 'The formula of Erlang', html: R`
<p>Now take $c$ doors. We do not need anything new, only the staircase. For the first $c$ steps, the factor becomes smaller and smaller, because more doors are working: $\frac{a}{1}, \frac{a}{2}, \frac{a}{3}, \dots$ So</p>
$$p_n = \frac{a^n}{n!}\,p_0 \quad (n \le c), \qquad\text{and then}\qquad p_n = \rho^{\,n - c}\, p_c \quad (n \ge c)$$
<p>From step $c$ on, all doors work, and each step has the same factor $\rho = \frac ac$. It is again the staircase with one door! Once every door is busy, $c$ doors behave like one door that is $c$ times as fast.</p>
<p>A truck must wait if it finds all doors busy, so if $n \ge c$. Add up this part, which is a geometric series, $C = p_c\,(1 + \rho + \rho^2 + \dots) = \frac{p_c}{1 - \rho}$. This is the famous <b>Erlang C</b>, the chance to wait. For our dock with 6 doors, it is 58.8%.</p>
<p>And how long does it wait? First count the trucks in the queue, and then use Little. In the queue are $L_q = \sum_{k} k\,\rho^k p_c = \frac{\rho}{(1-\rho)^2} p_c = C\,\frac{\rho}{1 - \rho}$ trucks. Divide by $\lambda$, and use $\rho = \frac{\lambda}{c\mu}$:</p>
$$\boxed{\ W_q = \frac{C}{c\mu - \lambda}\ }$$
<p>Again: divided by what the doors could do more. The chance that you must wait, times the wait behind one fast door. $\frac{0.588}{12 - 10} = 0.294$ hours, <b>17.6 minutes</b>. This is the number of the first table, and now you know why the seventh door brings so much. It changes both parts. The number below the line doubles, from 2 to 4, and at the same time fewer trucks must wait at all.</p>
<div data-ask="6"></div>` },
    { id: 'recipe', lens: 'tech', title: 'Do not calculate 300!', html: R`
<p>Now you want to calculate it, and there is a nasty surprise. For $C$, you need $\frac{a^c}{c!}$. For a call center with 300 people, $300!$ has 615 digits, so every program breaks. It is not a question of a better computer, because both numbers are monstrous, and only their quotient is small. The remedy is old and beautiful. Never build the monsters, but go <b>door by door</b>.</p>
<p>First take a world without a queue: if all $k$ doors are busy, the truck drives away. Let $B_k$ be the chance for this. The staircase has only $k$ steps, and $B_k = p_k$. Compare $k$ doors with $k - 1$ doors: there is one step more, with the factor $\frac ak$. A short calculation gives</p>
$$B_0 = 1, \qquad B_k = \frac{a\,B_{k-1}}{k + a\,B_{k-1}}$$
<p>This is <b>Erlang B</b>. All numbers stay between 0 and 1, so nothing can overflow. And the step from B to C needs only one line:</p>
$$C = \frac{B_c}{1 - \rho\,(1 - B_c)}$$
<p>Do it by hand for $a = 5$. You get $B_1 = \frac{5}{6} = 0.833$ and $B_2 = \frac{5 \cdot 0.833}{2 + 4.167} = 0.676$, then 0.530, 0.398, 0.285, and finally $B_6 = 0.192$. So $C = \frac{0.192}{1 - 0.833 \cdot 0.808} = 0.588$.</p>
<p>How can you be sure that such a formula is right? A good check for many doors is one door. Take $c = 1$, so $a = \rho$ and $B_1 = \frac{\rho}{1 + \rho}$. Put this into the last line, and you get $C = \rho$. With one door, a truck waits exactly if the door is busy. The large formula contains the small one.</p>
<div data-run="2"></div>
<div data-ask="7"></div>` },
    { id: 'pool', lens: 'sc', title: 'One queue for all: the proof', html: R`
<p>In S17 we promised a proof that with one common queue for two docks, the wait is less than half. There it was an observation, and now it needs only two lines. For $c = 2$, $a = 2\rho$. The staircase gives $p_1 = 2\rho\,p_0$, $p_2 = 2\rho^2 p_0$, and so on. The sum gives $p_0 = \frac{1 - \rho}{1 + \rho}$, and</p>
$$C = \frac{2\rho^2}{1 + \rho}, \qquad W_q = \frac{C}{2\mu(1 - \rho)} = \frac{\rho^2}{1 - \rho^2} \cdot \frac1\mu \qquad \blacksquare$$
<p>With two separate queues it is $\frac{\rho}{1 - \rho} \cdot \frac1\mu$. The ratio is $\frac{\rho}{1 + \rho}$, always less than one half. You also see the reason in the picture of the two queues. With separate queues, one door may stand idle while trucks wait at the other. With one queue, this can never happen.</p>
<p>If two doors together are so much better than two alone, what about twenty? Read the four curves at 80%:</p>
<div data-fig="scale"></div>
<p>A truck at a single door waits 4 times its unloading time. With 20 doors and one queue, 0.06 times. <b>Large systems may be busier and still be faster.</b> A large call center can be busy for 90% of the time and still answer in seconds. A village post office cannot. So "our utilization must be 90%" is a sensible goal for one of them, and a stupid one for the other.</p>
<p>There is one surprise. What is better, two doors, or one door that is twice as fast? It is the fast door! Waiting in the queue is longer there, but the work itself takes half the time. With $\rho = 0.8$, two doors need 2.8 units in total, and one fast door 2.5. The reason is that with only one truck in the yard, the fast door uses all its power, while of the two slow ones, one stands idle.</p>
<div data-ask="8"></div>` },
    { id: 'drill3', lens: 'math', title: 'Practice: several doors', html: '<div data-drills="10-14"></div>' },
    { id: 'cost', lens: 'sc', title: 'Doors for money', html: R`
<p>We can calculate the wait for each number of doors. But this does not say how many to open. More doors are always better for the trucks, so we need something on the other side. An open door with its team costs 40 euros an hour. A waiting truck with its driver costs 60. The average number of waiting trucks is $L_q = \lambda W_q$. So the bill per hour:</p>
$$40 \cdot c + 60 \cdot L_q(c)$$
<p>One part rises, the other one falls, as with the order size of S5. Guess the shape before you look: will it be a valley with two equal sides?</p>
<div data-fig="bill"></div>
<p>Six doors cost 416, <b>seven 329</b>, eight 337 and nine 366. So open seven. But another sentence is more useful: between seven and eight, the bill is almost flat, and <b>below seven, it explodes.</b> On one side there is a gentle hill, and on the other side a wall. And $\lambda$ is only an estimate! If you are not sure about it, take eight.</p>
<p>And who pays? If the trucks belong to a carrier, their waiting time is not on your bill. Then your own calculation says "six", and the whole chain pays 88 euros an hour more. The same quarrel as in S15. Many contracts have a clause for it: after one free hour, the warehouse pays for each hour of waiting. Now you know what this clause does. It puts the second part of the formula back on the bill of the one who decides.</p>
<div data-run="3"></div>
<div data-ask="9"></div>` },
    { id: 'promise', lens: 'sc', title: 'An average is no promise', html: R`
<p>The carrier has read your plan and is not happy. "4.9 minutes on average" does not help a driver who stood there for forty. He does not want an average, but a promise: "At most 5% of my trucks wait longer than 15 minutes."</p>
<p>So we need the whole distribution of the wait, and we have it already. A truck that must wait stands behind a staircase with the rate $c\mu - \lambda$, and this staircase is the one of a single door. So its wait is exponential:</p>
$$P(\text{wait} &gt; t) = C \cdot e^{-(c\mu - \lambda)\,t}$$
<p>Two parts again: must I wait at all, and if so, for longer than $t$? Try the numbers of doors, and look for the first one that keeps the promise:</p>
<div data-fig="promise"></div>
<p>For 7 doors this is $0.324 \cdot e^{-4 \cdot 0.25} = 11.9\%$, and for 8 it is 3.7%. So this promise costs the eighth door, and that is 8 euros an hour more than the cheapest plan, which is cheap. Now you can say the price of a promise, before somebody signs it.</p>
<div data-ask="10"></div>` },
    { id: 'root', lens: 'math', title: 'The square root rule', html: R`
<p>You will not always have a computer with you, when somebody asks "how many people do we need?". You need one rule for your head. Suppose you want that about 20% of the customers must wait. How many doors do you need for different loads? Look at the third column, and try to find its law before you look at the fourth:</p>
${tab(['Load a', 'Doors for "20% wait"', 'Extra doors', 'Extra / √a', 'Busy'], [[5, 8, 3, '1.3', '63%'], [20, 26, 6, '1.3', '77%'], [80, 90, 10, '1.1', '89%'], [320, 340, 20, '1.1', '94%']])}
<p>The extra doors grow, but slowly: with the <b>square root</b> of the load. If the load becomes four times as large, you need only twice as many extra doors.</p>
$$\boxed{\ c \approx a + \beta\sqrt a\ }$$
<p>Why the root? The number of busy doors, if there were always enough of them, is Poisson with the mean $a$. Its standard deviation is $\sqrt a$ (T6). So $\beta$ says how many standard deviations of air you leave. It is the safety stock of S7, only with doors in place of pieces! There, you put pieces on the shelf against a bad week. Here, you open doors against a bad hour. And it is the same reason for which large systems are cheaper: chance grows only with the root.</p>
<p>Shlomo Halfin and Ward Whitt gave the exact theory in 1981. {{hfw}} $\beta = 1$ is a good start. $\beta = 0.5$ is thrifty: about half of the customers wait, but not long, if the system is large.</p>
<div data-run="4"></div>
<div data-ask="11"></div>` },
    { id: 'drill4', lens: 'sc', title: 'Practice: how many?', html: '<div data-drills="15-19"></div>' },
    { id: 'full', lens: 'sc', title: 'Eight places in the yard', html: R`
<p>Until now, the queue could be endless, but a real yard has walls. Our warehouse has 6 doors and 4 more places. When 10 trucks are there, the guard sends the next one away. It comes back tomorrow, or never.</p>
<p>Do we need a new theory? We do not, because only the staircase becomes shorter. It ends at $K = 10$, and the shares must add up to 1 on these steps. By PASTA, the share of trucks that are sent away is $p_K$.</p>
<p>The manager wants a larger yard. What will become better, and what worse?</p>
<div data-fig="yard"></div>
<p>With 10 places, 6.2% are sent away, and the others wait 4.8 minutes. With 20 places, 0.8% are lost, but the wait is 13.7 minutes. A larger yard does not serve anybody faster. It only makes <b>more people wait instead of leaving</b>. This may be what you want, but you should know that you have bought it.</p>
<p>There are two traps, if you calculate it yourself. First, use Little's law only with the trucks that came in, $\lambda (1 - p_K)$. Second, $\rho$ may now be larger than 1, because the yard cannot run away. The walls hold it.</p>
<div data-run="5"></div>
<div data-ask="12"></div>` },
    { id: 'away', lens: 'sc', title: 'A short queue as a bad sign', html: R`
<p>Look at the last picture from the other side. The wait was short, <b>because</b> trucks were sent away. "Our waiting time has fallen from 14 to 5 minutes!" is good news in a report. Perhaps the guard has sent more trucks away. Perhaps the drivers look over the fence, see a long queue, and drive on to the competitor. People who do not come in are in <b>no statistics</b>.</p>
<p>So a queue needs two numbers, always: how long do they wait, <b>and</b> how many did we lose? (It is the "sold is not wanted" of Project 5.) A telephone line with an average wait of 20 seconds may be excellent, or it may be so bad that everybody hangs up after 20 seconds. One number cannot tell you which.</p>
<p>And what if more trucks come than the doors can do, 13 an hour with 6 doors? Then the yard is always full, whatever its size. With 10 places, 17% are lost. With 40 places, still 8%, and everybody waits two hours. The share of lost trucks can never fall to zero, because the doors do 12 trucks an hour and 13 come. <b>Against too little capacity, no parking place helps.</b></p>
<div data-ask="13"></div>` },
    { id: 'drill5', lens: 'math', title: 'Practice: a small yard', html: '<div data-drills="20-23"></div>' },
    { id: 'behind', lens: 'math', title: 'What comes out at the back', html: R`
<p>A truck does not only need a door. First comes the <b>gate</b> (2 minutes at one window), then a <b>door</b> (30 minutes, 7 doors), and then the <b>office</b> for the papers (4 minutes, one clerk). These are three queues, one after the other. We can calculate each of them, <b>if</b> its arrivals are Poisson. For the gate, this is so. But the output of the gate is the input of the doors. Is this output still Poisson? If not, our formulas are useless there.</p>
<p>It looks bad. While the window is busy, trucks leave every 2 minutes, and when it is idle, nobody leaves. This is not chance, it has a pattern. And still, in 1956, Paul Burke proved a small miracle: <b>the output of an M/M/c queue is a Poisson stream with the same rate λ.</b> {{bke}}</p>
<p>There is an idea of a proof that takes one minute. Film the queue, and play the film <b>backwards</b>. Now trucks walk in where they walked out before. Look at the staircase: upwards and downwards it is crossed equally often on each line, $\lambda p_{n-1} = \mu_n p_n$. So nobody can say if the film runs forwards or backwards. But in the backward film, the arrivals are the old departures. If both films look the same, the departures must look like arrivals: Poisson, with the rate $\lambda$. $\blacksquare$</p>
<p>The one line from Part 2 has helped us again. And there is a second gift: what has left until now tells nothing about how many are still inside.</p>
<div data-ask="14"></div>` },
    { id: 'network', lens: 'math', title: 'A network of queues', html: R`
<p>So a chain of queues is easy. But real ways have loops. In the office, 10% of the papers have a mistake. The driver corrects them, and stands in the queue again. How many trucks does the clerk see per hour? Not 10, and not 11 either, because some of the corrected papers are wrong again. Write down for each station: what comes from outside, plus what comes from the others.</p>
$$\lambda_{\text{office}} = \lambda_{\text{doors}} + 0.1\,\lambda_{\text{office}} \quad\Rightarrow\quad \lambda_{\text{office}} = \frac{10}{0.9} = 11.1$$
<p>For many stations, this is a system of equations (T13). With a table $P$ that says which part goes where, it is $\lambda = \gamma + P^{\mathsf T} \lambda$, and this has the same form as the parts lists of S12.</p>
<p>With a loop, Burke's film does not help any more, and the stream into the office is not Poisson. But in 1957, James Jackson proved the next miracle: if everything is memoryless, you may calculate <b>each station alone</b>, as if the others did not exist, with its own $\lambda_i$. {{jck}} Even if there are loops.</p>
${tab(['Station', 'Trucks per hour', 'Busy', 'Minutes per visit', 'Visits', 'Minutes per truck'], [['Gate', 10, '33%', '3.0', 1, '3.0'], ['7 doors', 10, '71%', '34.9', 1, '34.9'], ['Office', '11.1', '74%', '15.4', '1.11', '<b>17.1</b>'], ['Together', '', '', '', '', '<b>55.0</b>']])}
<div data-run="6"></div>
<div data-ask="15"></div>` },
    { id: 'where', lens: 'sc', title: 'Where is a minute cheapest?', html: R`
<p>Now use the table. Everybody in the warehouse talks about the doors, because they are large, loud and expensive. But the work in the office takes only 4 minutes, and a truck loses <b>17</b> there.</p>
<p>There is money for one improvement: an eighth door, a second clerk, or an end to the mistakes in the papers. Guess the order first: which one saves most, and which one saves most per euro? Then try the three:</p>
<div data-fig="net"></div>
<p>An eighth door saves 3.2 minutes, for 40 euros an hour. A second clerk saves 12.0 minutes, for perhaps 25 euros an hour. The clerk is cheaper <b>and</b> four times as good. And no more mistakes in the papers: 5.1 minutes, almost for free, with a checklist at the gate. Without the calculation, the money would have gone to the door, because everybody can see it.</p>
<p>This is the sum of S13 and S17: look where the <b>time</b> is lost, not where the work is. A small, cheap station with one person, busy at 74%, can hold up a whole warehouse. And notice how the mistakes hurt twice: they bring more work, and they push the office nearer to 100%, where every percent is expensive.</p>
<div data-ask="16"></div>` },
    { id: 'drill6', lens: 'math', title: 'Practice: networks', html: '<div data-drills="24-27"></div>' },
    { id: 'form', lens: 'math', title: 'Work with a memory', html: R`
<p>Now we pay our debts. In Part 1 we made two assumptions to get the staircase. The first one was work without memory. But real unloading times are not exponential. Are all our numbers wrong?</p>
<p>In S17, Kingman showed for one door that the wait depends on the variation of the gaps and of the work, $\frac{c_a^2 + c_s^2}{2}$. {{kin}} For memoryless work, both are 1, and the factor is 1. So our formula is the middle, and the factor says how far you are from it. For several doors, nobody has an exact formula. But the same correction works well:</p>
$$W_q \approx \frac{c_a^2 + c_s^2}{2} \cdot W_q^{M/M/c}$$
<p>We can check it by simulation, with four kinds of work that all have the same mean:</p>
${tab(['Unloading time (mean 30 minutes, 6 doors)', '$c_s^2$', 'Formula', 'Simulated'], [['always the same', '0', '8.8', '9.2'], ['like the real times of a snack bar', '0.29', '11.4', '11.7'], ['memoryless', '1', '17.6', '17.8'], ['a few take very long', '4', '44.1', '47.1']])}
<p>So the calculation with Erlang C is careful if your work is more regular than "memoryless", and most work is. But look at the last line. The mean is the same, but the wait is nearly three times as long. One truck in twenty that needs six hours can ruin the whole morning, so give it its own door.</p>
<div data-run="7"></div>
<div data-ask="17"></div>` },
    { id: 'rush', lens: 'data', title: 'The rush comes, and the queue comes later', html: R`
<p>The second debt is more expensive. All formulas speak about the <b>rest</b>, after a long time with the same $\lambda$. But a dock has a rush hour. At 7:00, 8 trucks an hour, at 9:00, 13. There is no long time with the same $\lambda$. The staircase is still right, but now we must follow it step by step through the morning.</p>
<p>The arrivals have their peak at 9:00. When will the queue be longest? Decide before you look at the red hill:</p>
<div data-fig="rush"></div>
<p>Two things surprise people. For some time, more trucks may come than the doors can do. The formula says "infinite". The reality says "a queue that grows, and is worked off later". And the longest queue is <b>not</b> at the peak of the arrivals. As long as more trucks come than go, the queue grows, also when the arrivals are already falling. So its top comes later, when everybody thinks that the worst is over. If you plan the lunch break by the arrivals, you plan it into the longest queue.</p>
<p>Linda Green, Peter Kolesar and Ward Whitt have collected what to do. {{gkw}} If the work is short (minutes, as at a telephone), use the formula for each half hour alone. If the work is as long as the rush itself, calculate step by step, as in the picture, or simulate.</p>
<div data-ask="18"></div>` },
    { id: 'grill', lens: 'data', title: '1,434 hungry people', html: R`
<p>These trucks were invented, so now take real people. On one day in 2005, students of the University of Richmond wrote down every arrival at the snack bar of their campus, from 7:30 to 21:00, <b>1,434 people</b> in all. And they measured 110 service times, which took 60 seconds on average. {{tyl}} Now we can put our whole theory on trial.</p>
<p>106 people an hour come, and one person at the counter serves 60 an hour, so the load is $a = 1.76$. Take four people at the counter. The formula says that the average wait is <b>3 seconds</b>, which is wonderful. Now let the 1,434 real arrivals come, one after the other:</p>
<div data-fig="grill"></div>
<div data-run="8"></div>
<p>With four people, the real wait is about <b>140 seconds</b>. The formula is wrong by a factor of more than 40! It is not a small mistake that a correction could repair. Look at the arrivals, and you see two reasons. At 12:20, after the lectures, 52 people come within five minutes. And they come in <b>groups</b>: 29% of all gaps are 2 seconds or shorter. With memoryless arrivals, it would be 6%, or 11% if the rate may change every half hour.</p>
<p>So is the theory worthless? It is not, for every line of the proof is still true. The formula has answered another question: "What if the 1,434 people came evenly over the day, each one alone?" Nobody had asked this. The mistake was made before the calculation, when we wrote "106 people an hour" for a day that had no such hour.</p>
<p class="key">Before you use a formula for queues, draw the arrivals over the day. One picture is worth more than the third decimal.</p>
<div data-ask="19"></div>` },
    { id: 'report', lens: 'sc', title: 'Three letters', html: R`
<p>Three letters. In each of them, somebody has seen one number of a queue and taken it for the whole queue.</p>
<p>The finance manager writes: "Our six doors are busy only 83% of the time. Please close one, and then we have a good utilization."</p>
<div data-essay="0"></div>
<p>The yard manager wants to build 10 more parking places for 200,000 euros, "because trucks have to be sent away".</p>
<div data-essay="1"></div>
<p>A consultant has calculated for the snack bar: "1,434 customers in 13.5 hours at 60 seconds. With two people at the counter you are at 88%, so two are enough."</p>
<div data-essay="2"></div>` },
    { id: 'drill7', lens: 'sc', title: 'Practice: careful with formulas', html: '<div data-drills="28-31"></div>' }],
  mine: [[R`Explain it`, R`Explain to a manager why a team that is busy 83% of the time may already have a long queue, and why the last 10% are so expensive. Use a supermarket and no formula.`], [R`Use it`, R`Watch a queue for ten minutes, in a shop or at a counter. Count the people who arrive, and measure how long they stay. Does Little's law fit to the number of people that you see?`], [R`Doubt it`, R`A formula promises an average wait of 3 seconds with four people. Which two things about the arrivals do you ask before you believe it, and which simple picture shows both?`]],
  asks: [
    { q: 'Twelve trucks an hour, 20 minutes of work for each. What is the smallest number of doors with which the queue does not grow for ever?', opts: [['5', 'The load is 12 · ⅓ = 4. With exactly 4 doors there is no free minute, so you need one more.'], ['4', 'Four doors are busy all the time. Every lost minute is lost for ever.'], ['12', 'Then each truck would have a door of its own, but this is not necessary.']] },
    { q: 'In the yard are 8 trucks on average, and 4 arrive per hour. How long does a truck stay?', opts: [['2 hours', 'W = L/λ = 8/4. You do not need to know anything about doors or random numbers.'], ['Half an hour', 'You have divided the wrong way round.'], ['You need the number of doors', 'Little’s law never asks for it.']] },
    { q: 'Work is memoryless with a mean of 30 minutes. A truck has been at the door for 25 minutes. How long will it still take, on average?', opts: [['30 minutes', 'Memoryless: the past does not help. This is strange, and we will repair it later.'], ['5 minutes', 'This would be right if all trucks needed exactly 30 minutes.'], ['55 minutes', 'You added the past.']] },
    { q: 'Why is λ·p(n−1) = μ(n)·p(n)?', opts: [['The queue crosses the line between two steps as often upwards as downwards', 'After each way up, there must be a way down before the next way up.'], ['Because arrivals and departures are equally fast', 'The doors can be much faster than the arrivals.'], ['Because all states are equally likely', 'They are not. This equation says how they differ.']] },
    { q: 'A window serves 30 an hour, and 27 come. Now 28.5 come, only 5% more. What happens to the time in the system?', opts: [['It doubles', '1/3 hour becomes 1/1.5 hour. What counts is the free capacity, and it was cut into half.'], ['5% more', 'This would be a straight line. A queue is not one.'], ['Nothing, the window is still fast enough', 'It is fast enough, but the wait depends on the gap.']] },
    { q: 'Trucks arrive exactly every 30 minutes, and each needs exactly 24 minutes. The one door is busy 80% of the time. How many trucks find it busy?', opts: [['None', 'They do not come at random moments. PASTA does not hold.'], ['80%', 'Only if they come like darts thrown by a blind man.'], ['20%', 'This is the share of the time in which it is free.']] },
    { q: 'What is the difference between C and ρ?', opts: [['C: all doors are busy. ρ: a given door is busy', 'With 6 doors, each one is busy 83% of the time, but all of them together only 59%.'], ['There is none', 'Only with one single door.'], ['C is a time, and ρ is a share', 'Both are shares.']] },
    { q: 'For 5 erlangs, B with 6 doors is 0.192. What is B with 7 doors?', opts: [['5 · 0.192 / (7 + 5 · 0.192) = 0.12', 'One step of the recipe.'], ['0.192 / 7', 'The recipe has a sum below the line.'], ['You must start again with p₀', 'This is what the recipe saves you.']] },
    { q: 'Two teams at two separate queues become two teams at one queue. Which number does <b>not</b> change?', opts: [['How busy they are', 'The work is the same, and so are the people. Only the wait falls.'], ['The average wait', 'It falls by more than half.'], ['The chance to wait', 'It falls, too: a truck waits only if both are busy.']] },
    { q: 'You are not sure if 10 or 11 trucks come per hour. Which mistake is more expensive?', opts: [['One door too few', 'On the left side, the bill rises like a wall. On the right side, like a gentle hill.'], ['One door too many', 'It costs at most 40 euros, and brings some shorter waits.'], ['Both are the same', 'Look at the curve again: it is not symmetric.']] },
    { q: 'With 7 doors, the average wait is 5 minutes. Can some trucks wait for half an hour?', opts: [['Yes, about 4%', '0.324 · e^(−4 · 0.5) = 0.044. An average hides them.'], ['No, 5 minutes is the average', 'Two thirds do not wait at all. The rest pays for it.'], ['Only if a door breaks down', 'Random arrivals are enough.']] },
    { q: 'A call center has a load of 100 and works well with 110 people. Now the load is 400. How many people for about the same service?', opts: [['About 420', 'Four times the load, twice the extra people: 400 + 2 · 10.'], ['440', 'The same percentage would be more than necessary.'], ['410', 'The random ups and downs grow, too, but only with the root.']] },
    { q: 'The yard gets 10 more parking places. What happens?', opts: [['Fewer trucks are sent away, and the others wait longer', 'The doors are as fast as before.'], ['Everybody waits less', 'A parking place does not unload a truck.'], ['The doors work faster', 'They are busy a little more often, but not faster.']] },
    { q: 'The average wait fell from 14 to 5 minutes. What do you ask first?', opts: [['How many trucks did we lose or send away, then and now?', 'A short queue can mean that people gave up.'], ['Who gets the bonus?', 'Perhaps nobody.'], ['Can we get to 2 minutes?', 'First find out if anything has become better.']] },
    { q: 'The doors are busy 71% of the time. At which rate do trucks leave the doors, over a long time?', opts: [['10 an hour, the same as the arrivals', 'What comes in must go out. The doors could do 14, but there are not so many trucks.'], ['14 an hour', 'This is the most that they can do.'], ['7 an hour', 'You have mixed up the share and the rate.']] },
    { q: 'What do you need to know to calculate one station in a Jackson network?', opts: [['Only its own arrivals per hour, its number of servers and its speed', 'Each station behaves as if it were alone.'], ['The queues at all other stations at the same moment', 'This is the miracle: you do not need them.'], ['A simulation of the whole network', 'Not as long as everything is memoryless.']] },
    { q: 'The doors take 35 minutes and the office 17. Where do you invest first?', opts: [['Where a minute less costs the least: the office', '12 minutes for one clerk, against 3 minutes for one door.'], ['At the doors, because they take longer', '30 of the 35 minutes are real work. Another door does not make them shorter.'], ['At both equally', 'Then you pay a lot for a few minutes.']] },
    { q: 'All trucks now need exactly 30 minutes. What happens to the wait, compared with memoryless work?', opts: [['It is about half as long', '(1 + 0)/2. The arrivals are still random, so something is left.'], ['It is zero', 'Trucks still come in groups by chance.'], ['Nothing, the average is the same', 'For a queue, the variation is as important as the average.']] },
    { q: 'The most trucks come at 9:00. When is the queue longest?', opts: [['After 10:00', 'As long as more come than leave, the queue grows. It is longest when the arrivals fall below the capacity, or a little later.'], ['At 9:00', 'At that moment it is still growing.'], ['Before 9:00', 'Then the wave has not come yet.']] },
    { q: 'Why was the formula wrong at the snack bar?', opts: [['The students came in waves and in groups, not evenly and alone', 'The formula needs a constant λ and independent arrivals.'], ['The service times were measured badly', 'We used the same times for both numbers.'], ['1,434 people are too few for statistics', 'It is not a matter of the number.']] }],
  essays: [
    { q: 'Answer the finance manager in five to seven sentences. Use the numbers of the lesson, and make a better proposal than his.', min: 70, answer: 'You are right that a door stands empty 17% of the time. But these free minutes are what keeps the queue short. Ten trucks an hour bring five hours of work into each hour. With five doors there would be no reserve at all, and the queue would grow every hour. Already with six doors, a truck waits 18 minutes on average, and more than half of all trucks have to wait. One door more costs 40 euros an hour, and saves about 128 euros of waiting time, because the average number of waiting trucks falls from 2.9 to 0.8. So my proposal is the opposite: open a seventh door from 6:00 to 10:00. If we want fewer door hours, let us close doors in the afternoon, when only a few trucks come, or spread the arrivals with appointments.', points: ['You say why 100% is impossible, not only "bad"', 'The wait and the number of waiting trucks are in the answer', 'You compare money with money: 40 euros against the waiting trucks', 'You take his wish seriously and offer another way to save'] },
    { q: 'What do you answer to the yard manager? Say what the parking places will change, and what they will not change.', min: 60, answer: 'With 10 places in the yard (6 at the doors), we send 6% of the trucks away, and the others wait 5 minutes. With 20 places we would lose less than 1%, but the wait grows to 14 minutes. So the places turn lost trucks into waiting trucks. They do not unload a single truck faster. If each lost truck costs us much more than an hour of waiting, this can be right. But first I would look at a seventh door in the rush hours. It costs about 40 euros an hour, it shortens the wait, and it also reduces the number of trucks that we send away. And I would count for two weeks at which hours we send trucks away. If more trucks come than the doors can do, no yard is large enough.', points: ['More places: fewer lost, longer waits', 'Places do not add capacity', 'You compare them with a door', 'You ask for a number that nobody has yet: when are trucks sent away?'] },
    { q: 'What is right in the calculation of the consultant, and what is dangerous? What would you do before you decide?', min: 60, answer: 'The average is right: 106 people an hour, one minute each, so 1.8 people are busy on average. But the students do not come evenly. Between 12:00 and 13:30, they come in waves after the lectures: 52 people in five minutes. In these minutes, two people serve ten, and the queue grows to dozens. With two people at the counter, the average wait of the day would be more than an hour. In reality, most students would leave, and the numbers of the next day would look like "less demand". I would count the arrivals in blocks of five or ten minutes on several days, and let these real arrivals run through a small simulation. Then I would plan more people for the lunch hours, and perhaps two in the evening.', points: ['The average load of 1.8 is right', 'The rush after the lectures and the groups are named', 'You know that lost customers will be invisible later', 'A plan with different numbers of people at different hours'] }],
  runs: [
    { files: 1, task: 'Little’s law with numbers. Let 1,000 trucks come, and measure both sides separately: the time average of the number of trucks, and rate times time. Do not use the law to calculate one from the other!', start: IMP + R`from queues import *

rng = np.random.default_rng(8)
gaps, works = rng.exponential(1 / 10, 1000), rng.gamma(4, 0.5 / 4, 1000)      # hours. The work is NOT memoryless
come = np.cumsum(gaps)
leave = come + simulate(gaps, works, 6) + works
T = leave.max()

# walk through all events in the order of time: +1 for a truck that comes, -1 for one that leaves
events = sorted([(t, +1) for t in come] + [(t, -1) for t in leave])
area = number = last = 0
for t, change in events:
    area +=          
    number, last = number + change, t
L = area / T
print(f"L, by columns: {L:.4f} trucks")
rate, W = 1000 / T,           
print(f"lambda * W, by rows: {rate:.4f} * {W:.4f} = {rate * W:.4f} trucks")`, check: R`
assert abs(L - rate * W) < 1e-6 and L > 4, "The area grows by the number of trucks times the time since the last event"`, hint: '<code>number * (t - last)</code>, and the mean of <code>leave - come</code>', answer: IMP + R`from queues import *

rng = np.random.default_rng(8)
gaps, works = rng.exponential(1 / 10, 1000), rng.gamma(4, 0.5 / 4, 1000)      # hours. The work is NOT memoryless
come = np.cumsum(gaps)
leave = come + simulate(gaps, works, 6) + works
T = leave.max()

# walk through all events in the order of time: +1 for a truck that comes, -1 for one that leaves
events = sorted([(t, +1) for t in come] + [(t, -1) for t in leave])
area = number = last = 0
for t, change in events:
    area += number * (t - last)
    number, last = number + change, t
L = area / T
print(f"L, by columns: {L:.4f} trucks")
rate, W = 1000 / T, (leave - come).mean()
print(f"lambda * W, by rows: {rate:.4f} * {W:.4f} = {rate * W:.4f} trucks")`, done: 'Equal to the last digit, and not only "on average". It is the same area, counted twice.' },
    { task: 'The staircase. Calculate the shares p<sub>n</sub> for 6 doors, 10 arrivals an hour and 2 trucks per door and hour. Go up to 200 trucks, this is far enough.', start: IMP + R`lam, mu, c = 10, 2, 6
p = [1.0]
for n in range(1, 201):
    p.append(               )
p = np.array(p)
p =       
n = np.arange(201)
print("share of the time with 0 ... 9 trucks:", p[:10].round(3).tolist())
print(f"mean number of trucks:  {(n * p).sum():.2f}")
print(f"busy doors on average:  {(np.minimum(n, c) * p).sum():.2f}")
print(f"all doors are busy:     {p[c:].sum():.1%}")`, check: R`
assert abs(p.sum() - 1) < 1e-9 and abs(p[6:].sum() - .5875) < .001, "Multiply by lam / (min(n, c) * mu), and divide by the sum at the end"`, hint: '<code>p[-1] * lam / (min(n, c) * mu)</code>, then <code>p / p.sum()</code>', answer: IMP + R`lam, mu, c = 10, 2, 6
p = [1.0]
for n in range(1, 201):
    p.append(p[-1] * lam / (min(n, c) * mu))
p = np.array(p)
p = p / p.sum()
n = np.arange(201)
print("share of the time with 0 ... 9 trucks:", p[:10].round(3).tolist())
print(f"mean number of trucks:  {(n * p).sum():.2f}")
print(f"busy doors on average:  {(np.minimum(n, c) * p).sum():.2f}")
print(f"all doors are busy:     {p[c:].sum():.1%}")`, done: 'The average number of busy doors is exactly 5, the load. And there is the 58.8%, without any formula by Erlang.' },
    { task: 'Write the recipe of Erlang. It must also work for 300 people, where <code>300!</code> breaks everything.', start: IMP + R`def erlang_c(c, a):
    b = 1.0
    for k in range(1, c + 1):
        b =          
    return             

for c, a in ((6, 5), (7, 5), (30, 25), (300, 285)):
    print(f"{c:3d} servers, load {a:3d}, busy {a / c:.0%}: {erlang_c(c, a):.1%} must wait")
try:
    print(285.0 ** 300)
except OverflowError as problem:
    print("with powers and factorials:", problem)`, check: R`
assert abs(erlang_c(6, 5) - .5875) < .001 and abs(erlang_c(300, 285) - .278) < .01, "First B door by door, then C from the last B"`, hint: '<code>a * b / (k + a * b)</code> and <code>b / (1 - a / c * (1 - b))</code>', answer: IMP + R`def erlang_c(c, a):
    b = 1.0
    for k in range(1, c + 1):
        b = a * b / (k + a * b)
    return b / (1 - a / c * (1 - b))

for c, a in ((6, 5), (7, 5), (30, 25), (300, 285)):
    print(f"{c:3d} servers, load {a:3d}, busy {a / c:.0%}: {erlang_c(c, a):.1%} must wait")
try:
    print(285.0 ** 300)
except OverflowError as problem:
    print("with powers and factorials:", problem)`, done: '300 people who are busy 95% of the time, and only a good quarter of the calls must wait. No small team can do this.' },
    { files: 1, task: 'The bill for different numbers of doors. A door costs 40 euros an hour. How does the best number change if a waiting truck costs 20, 60, 200 or 1,000 euros?', start: IMP + R`from queues import *

lam, mu, door = 10, 2, 40
def bill(c, truck):
    return                     

best = {}
for truck in (20, 60, 200, 1000):
    costs = {c: bill(c, truck) for c in range(6, 16)}
    best[truck] =             
    print(f"truck {truck:4d} euros: best {best[truck]} doors,", "  ".join(f"{c}: {v:.0f}" for c, v in list(costs.items())[:6]))`, check: R`
assert best == {20: 7, 60: 7, 200: 8, 1000: 10} and abs(bill(6, 60) - 416.25) < .1, "Doors times 40, plus the average number of waiting trucks times their price"`, hint: '<code>door * c + truck * lam * wait(c, lam, mu)</code>, and <code>min(costs, key=costs.get)</code>', answer: IMP + R`from queues import *

lam, mu, door = 10, 2, 40
def bill(c, truck):
    return door * c + truck * lam * wait(c, lam, mu)

best = {}
for truck in (20, 60, 200, 1000):
    costs = {c: bill(c, truck) for c in range(6, 16)}
    best[truck] = min(costs, key=costs.get)
    print(f"truck {truck:4d} euros: best {best[truck]} doors,", "  ".join(f"{c}: {v:.0f}" for c, v in list(costs.items())[:6]))`, done: 'The price of waiting becomes 50 times as high, and the answer moves only by a few doors. So you do not need to know this price exactly. A rough one is enough.' },
    { files: 1, task: 'Test the square root rule. For which load does c = a + √a (rounded up) keep the chance to wait at about the same height?', start: IMP + R`from queues import *

chance = {}
for a in (1, 4, 16, 64, 256, 1024):
    c = int(np.ceil(       ))
    chance[a] = erlang_c(c, a)
    seconds = wait(c, a, 1) * 180                    # one service takes 3 minutes
    print(f"load {a:4d}: {c:4d} people, busy {a / c:.0%}, must wait {chance[a]:.1%}, average wait {seconds:5.1f} seconds")`, check: R`
assert abs(chance[1] - 1/3) < .001 and abs(chance[1024] - .2264) < .01, "The load plus its square root"`, hint: '<code>a + np.sqrt(a)</code>', answer: IMP + R`from queues import *

chance = {}
for a in (1, 4, 16, 64, 256, 1024):
    c = int(np.ceil(a + np.sqrt(a)))
    chance[a] = erlang_c(c, a)
    seconds = wait(c, a, 1) * 180                    # one service takes 3 minutes
    print(f"load {a:4d}: {c:4d} people, busy {a / c:.0%}, must wait {chance[a]:.1%}, average wait {seconds:5.1f} seconds")`, done: 'From 1 to 1,024, the chance to wait stays between 22% and 33%. The people are busy for 50% in the small team, and for 97% in the large one. And look at the last column: four times the load, half the wait.' },
    { task: 'The yard with walls: 6 doors, and at most K trucks inside. How many are sent away, and how long do the others wait? Be careful with Little’s law.', start: IMP + R`lam, mu, c = 10, 2, 6
result = {}
for K in (6, 8, 10, 15, 20, 40):
    p = [1.0]
    for n in range(1, K + 1):
        p.append(p[-1] * lam / (min(n, c) * mu))
    p = np.array(p) / sum(p)
    lost =       
    queue = sum((n - c) * p[n] for n in range(c, K + 1))
    minutes = 60 * queue / (        )
    result[K] = lost, minutes
    print(f"{K:2d} places: {lost:5.1%} sent away = {lam * lost:.2f} trucks an hour, the others wait {minutes:4.1f} minutes")`, check: R`
assert abs(result[10][0] - .0618) < .001 and abs(result[20][1] - 13.7) < .1, "Lost is the share of the time with a full yard. Only the others come in."`, hint: 'The last share <code>p[-1]</code>, and the rate of those who come in: <code>lam * (1 - lost)</code>', answer: IMP + R`lam, mu, c = 10, 2, 6
result = {}
for K in (6, 8, 10, 15, 20, 40):
    p = [1.0]
    for n in range(1, K + 1):
        p.append(p[-1] * lam / (min(n, c) * mu))
    p = np.array(p) / sum(p)
    lost = p[-1]
    queue = sum((n - c) * p[n] for n in range(c, K + 1))
    minutes = 60 * queue / (lam * (1 - lost))
    result[K] = lost, minutes
    print(f"{K:2d} places: {lost:5.1%} sent away = {lam * lost:.2f} trucks an hour, the others wait {minutes:4.1f} minutes")`, done: 'The last line is nearly the endless yard: 17 minutes. Compare the first and the last line. "Nobody waits" and "nobody is sent away" are the two ends of the same rope.' },
    { files: 1, task: 'The network: gate, doors, office, and 10% of the papers go back to the office. Solve the system for the arrivals, then calculate each station alone.', start: IMP + R`from queues import *

names = ["gate", "doors", "office"]
outside = np.array([10, 0, 0])
P = np.array([[0, 1, 0],                              # from the gate, all go to the doors
              [0, 0, 1],                              # from the doors, all go to the office
              [0, 0, 0.1]])                           # from the office, 10% go to the office again
servers, speed = [1, 7, 1], [30, 2, 15]               # speed: trucks per hour for one server

lam = np.linalg.solve(       , outside)
total = 0
for i in range(3):
    visit = wait(servers[i], lam[i], speed[i]) + 1 / speed[i]
    share = lam[i] * visit                            # Little: trucks at this station
    total += share
    print(f"{names[i]:6s}: {lam[i]:5.2f} an hour, busy {lam[i] / servers[i] / speed[i]:.0%}, {60 * visit:4.1f} minutes per visit, {share:.2f} trucks here")
minutes =        
print(f"all together {total:.2f} trucks, so {minutes:.1f} minutes per truck (Little once more)")`, check: R`
assert abs(minutes - 55.0) < .05 and abs(lam[2] - 11.111) < .01, "lambda = outside + P.T lambda, and at the end W = L / 10"`, hint: '<code>np.eye(3) - P.T</code>. At the end: all trucks in the warehouse, divided by 10 per hour, in minutes.', answer: IMP + R`from queues import *

names = ["gate", "doors", "office"]
outside = np.array([10, 0, 0])
P = np.array([[0, 1, 0],                              # from the gate, all go to the doors
              [0, 0, 1],                              # from the doors, all go to the office
              [0, 0, 0.1]])                           # from the office, 10% go to the office again
servers, speed = [1, 7, 1], [30, 2, 15]               # speed: trucks per hour for one server

lam = np.linalg.solve(np.eye(3) - P.T, outside)
total = 0
for i in range(3):
    visit = wait(servers[i], lam[i], speed[i]) + 1 / speed[i]
    share = lam[i] * visit                            # Little: trucks at this station
    total += share
    print(f"{names[i]:6s}: {lam[i]:5.2f} an hour, busy {lam[i] / servers[i] / speed[i]:.0%}, {60 * visit:4.1f} minutes per visit, {share:.2f} trucks here")
minutes = 60 * total / 10
print(f"all together {total:.2f} trucks, so {minutes:.1f} minutes per truck (Little once more)")`, done: 'Little’s law works for the whole warehouse, too. Change the servers to <code>[1, 7, 2]</code> and then to <code>[1, 8, 1]</code>. Which one would you pay for?' },
    { files: 1, task: 'How wrong is "memoryless"? Simulate 6 doors with four kinds of work, all with a mean of half an hour. Compare with Erlang C, corrected by the variation.', start: IMP + R`from queues import *

rng = np.random.default_rng(3)
n = 60_000
gaps = rng.exponential(1 / 10, n)
kinds = {"always 30 minutes": np.full(n, 0.5),
         "a little random":   rng.gamma(4, 0.5 / 4, n),
         "memoryless":        rng.exponential(0.5, n),
         "10% take long":     np.where(rng.random(n) < 0.1, rng.exponential(2.5, n), rng.exponential(0.2778, n))}
table = {}
for name, works in kinds.items():
    cv2 = works.var() / works.mean() ** 2
    formula =                      * 60
    real = simulate(gaps, works, 6).mean() * 60
    table[name] = formula, real
    print(f"{name:18s} variation {cv2:4.2f}   formula {formula:5.1f}   simulated {real:5.1f} minutes")`, check: R`
assert abs(table["always 30 minutes"][0] - 8.8) < .1 and table["10% take long"][0] > 25, "The factor is (arrivals 1 + work cv2) / 2, times the wait of Erlang"`, hint: '<code>(1 + cv2) / 2 * wait(6, 10, 1 / works.mean())</code>', answer: IMP + R`from queues import *

rng = np.random.default_rng(3)
n = 60_000
gaps = rng.exponential(1 / 10, n)
kinds = {"always 30 minutes": np.full(n, 0.5),
         "a little random":   rng.gamma(4, 0.5 / 4, n),
         "memoryless":        rng.exponential(0.5, n),
         "10% take long":     np.where(rng.random(n) < 0.1, rng.exponential(2.5, n), rng.exponential(0.2778, n))}
table = {}
for name, works in kinds.items():
    cv2 = works.var() / works.mean() ** 2
    formula = (1 + cv2) / 2 * wait(6, 10, 1 / works.mean()) * 60
    real = simulate(gaps, works, 6).mean() * 60
    table[name] = formula, real
    print(f"{name:18s} variation {cv2:4.2f}   formula {formula:5.1f}   simulated {real:5.1f} minutes")`, done: 'The correction is not a proof, but it is very useful. And look at the last line: the same average work, but every tenth truck takes long. More than twice the wait of a "normal" day.' },
    { files: 1, task: 'The real day at the snack bar. For 2 to 6 people at the counter: what does Erlang say for the whole day, and what happens to the 1,434 real arrivals? The service times are drawn from the 110 measured ones.', start: IMP + R`from queues import *

come = pd.read_csv("grill.csv")["arrival"].to_numpy()          # seconds after 7:30
serve = pd.read_csv("serving.csv")["seconds"].to_numpy()
rng = np.random.default_rng(5)
rate, speed = len(come) / (13.5 * 3600), 1 / serve.mean()
gaps = np.diff(come, prepend=0)
print(f"{rate * 3600:.0f} people an hour, load {rate / speed:.2f}, gaps of 2 seconds or less: {(gaps <= 2).mean():.0%}")

lunch = (come >= 4.5 * 3600) & (come < 6 * 3600)              # 12:00 to 13:30
answer = {}
for c in range(2, 7):
    waits = np.mean([simulate(gaps,               , c) for day in range(20)], axis=0)
    answer[c] =           , waits.mean()
    print(f"{c} people: formula {answer[c][0]:6.1f} s,  real arrivals {waits.mean():7.1f} s,  from 12:00 to 13:30 {waits[lunch].mean():7.1f} s")`, check: R`
assert abs(answer[4][0] - 3.2) < .2 and 100 < answer[4][1] < 190, "Draw one measured service time for each customer, and use the wait of queues.py"`, hint: '<code>rng.choice(serve, len(come))</code> and <code>wait(c, rate, speed)</code>', answer: IMP + R`from queues import *

come = pd.read_csv("grill.csv")["arrival"].to_numpy()          # seconds after 7:30
serve = pd.read_csv("serving.csv")["seconds"].to_numpy()
rng = np.random.default_rng(5)
rate, speed = len(come) / (13.5 * 3600), 1 / serve.mean()
gaps = np.diff(come, prepend=0)
print(f"{rate * 3600:.0f} people an hour, load {rate / speed:.2f}, gaps of 2 seconds or less: {(gaps <= 2).mean():.0%}")

lunch = (come >= 4.5 * 3600) & (come < 6 * 3600)              # 12:00 to 13:30
answer = {}
for c in range(2, 7):
    waits = np.mean([simulate(gaps, rng.choice(serve, len(come)), c) for day in range(20)], axis=0)
    answer[c] = wait(c, rate, speed), waits.mean()
    print(f"{c} people: formula {answer[c][0]:6.1f} s,  real arrivals {waits.mean():7.1f} s,  from 12:00 to 13:30 {waits[lunch].mean():7.1f} s")`, done: 'Even with six people, the wait at lunch is far from the formula. A formula for an even day cannot see a wave. The next lesson shows how to trust a simulation like this one, and how not to.' }],
  drills: [
    /* Part 1: 0-4 */
    { s: 'The offered load', make: r => { const l = r.int(3, 60), m = r.int(2, 90), v = l * m / 60; return { q: `${l} trucks arrive per hour. Each one needs ${m} minutes at a door. What is the load, in erlangs? (Two decimals.)`, num: v, tol: .011, hint: 'Arrivals per hour, times hours of work', steps: [`$${l} \\cdot \\frac{${m}}{60} = ${plain(v, 2)}$`] }; } },
    { s: 'The smallest number that can work', make: r => { const l = r.int(3, 60), m = r.int(4, 90), a = l * m / 60, v = Math.floor(a + 1e-9) + 1; return { q: `${l} calls come in per hour, and a call takes ${m} minutes. How many people do you need <b>at least</b>, so that the queue does not grow for ever?`, num: v, tol: .001, hint: 'More than the load. Exactly the load is not enough.', steps: [`Load: $${l} \\cdot \\frac{${m}}{60} = ${plain(a, 2)}$`, `The next whole number <b>above</b> it: ${v}`] }; } },
    { s: "Little's law, three ways", make: r => { const l = r.int(4, 80), w = r.int(3, 120), L = l * w / 60, k = r.int(0, 2), q = [`${l} trucks come per hour, and a truck stays ${w} minutes. How many trucks are in the yard on average? (Two decimals.)`, `On average, ${plain(L, 2)} trucks are in the yard, and ${l} come per hour. How many minutes does a truck stay? (One decimal.)`, `On average, ${plain(L, 2)} trucks are in the yard, and a truck stays ${w} minutes. How many trucks come per hour? (One decimal.)`][k], v = [L, Math.round(L * 100) / 100 / l * 60, Math.round(L * 100) / 100 / w * 60][k]; return { q, num: v, tol: k ? .06 : .011, hint: 'L = λW, with the time in hours', steps: [[`$${l} \\cdot \\frac{${w}}{60} = ${plain(v, 2)}$`], [`$W = L / \\lambda = ${plain(L, 2)} / ${l} = ${plain(v / 60, 4)}$ hours`, `In minutes: ${plain(v, 1)}`], [`$\\lambda = L / W = ${plain(L, 2)} / ${plain(w / 60, 4)} = ${plain(v, 1)}$`]][k].slice() }; } },
    { s: 'How busy is one door?', make: r => { const m = r.int(10, 60), l = r.int(4, 30), a = l * m / 60, c = Math.floor(a) + r.int(1, 4), v = 100 * a / c; return { q: `${l} trucks per hour, ${m} minutes of work each, ${c} doors. For how many percent of the time is one door busy? (One decimal.)`, num: v, tol: .06, hint: 'ρ = a / c', steps: [`$a = ${l} \\cdot \\frac{${m}}{60} = ${plain(a, 2)}$`, `$\\rho = ${plain(a, 2)} / ${c}$, so ${plain(v, 1)}%`] }; } },
    { s: 'Queue plus doors', make: r => { const l = r.int(4, 40), m = r.int(10, 60), w = r.int(1, 40), v = l * (m + w) / 60; return { q: `${l} trucks per hour. A truck waits ${w} minutes in the queue, then it stands ${m} minutes at a door. How many trucks are in the whole yard on average? (Two decimals.)`, num: v, tol: .011, hint: "Little's law for the whole yard: waiting time plus work", steps: [`Time in the yard: $${w} + ${m} = ${w + m}$ minutes`, `$L = ${l} \\cdot \\frac{${w + m}}{60} = ${plain(v, 2)}$`] }; } },
    /* Part 2: 5-9 */
    { s: 'One step on the staircase', make: r => { const l = r.int(3, 20), m = r.int(1, 6), c = r.int(2, 8), n = r.int(1, 12), p = r.int(20, 200) / 1000, v = p * l / (Math.min(n, c) * m); return { q: `${l} arrivals per hour, ${c} doors, and one door serves ${m} per hour. The share of the time with ${n - 1} trucks is ${plain(p, 3)}. What is the share with ${n} trucks? (Four decimals.)`, num: v, tol: .00011, hint: 'As often up as down: λ·p(n−1) = min(n, c)·μ·p(n)', steps: [`With ${n} trucks, ${Math.min(n, c)} doors work: rate down $${Math.min(n, c)} \\cdot ${m} = ${Math.min(n, c) * m}$`, `$${plain(p, 3)} \\cdot \\frac{${l}}{${Math.min(n, c) * m}} = ${plain(v, 4)}$`] }; } },
    { s: 'Time at one window', make: r => { const m = r.int(8, 80), l = r.int(Math.ceil(m * .4), m - 1), v = 60 / (m - l); return { q: `One window (M/M/1) serves ${m} people per hour, and ${l} arrive. How many minutes does a person spend there, with the service? (One decimal.)`, num: v, tol: .06, hint: 'W = 1/(μ − λ)', steps: [`$\\frac{1}{${m} - ${l}}$ hours $= \\frac{60}{${m - l}} = ${plain(v, 1)}$ minutes`] }; } },
    { s: 'Exactly n people', make: r => { const p = r.int(20, 90), n = r.int(0, 5), v = 100 * (1 - p / 100) * (p / 100) ** n; return { q: `One window (M/M/1) is busy for ${p}% of the time. For how many percent of the time are exactly ${n} people there (with the one at the window)? (One decimal.)`, num: v, tol: .06, hint: 'pₙ = (1 − ρ)·ρⁿ', steps: [`$(1 - ${plain(p / 100, 2)}) \\cdot ${plain(p / 100, 2)}^{${n}} = ${plain(v / 100, 4)}$`, `So ${plain(v, 1)}%`] }; } },
    { s: 'Longer than t', make: r => { const m = r.int(8, 60), l = m - r.int(1, 7), t = r.int(5, 60), v = 100 * Math.exp(-(m - l) * t / 60); return { q: `One window (M/M/1) serves ${m} per hour, and ${l} arrive. How many percent of the people stay longer than ${t} minutes? (One decimal.)`, num: v, tol: .06, hint: 'P(T > t) = e^(−(μ − λ)t), with t in hours', steps: [`$e^{-(${m} - ${l}) \\cdot ${t}/60} = e^{-${plain((m - l) * t / 60, 3)}} = ${plain(v / 100, 4)}$`, `So ${plain(v, 1)}%`] }; } },
    { s: 'How fast must it be?', make: r => { const l = r.int(5, 90), w = r.int(2, 40), v = l + 60 / w; return { q: `${l} people arrive per hour at one window (M/M/1). On average, they should stay ${w} minutes, with the service. How many people per hour must the window be able to serve? (One decimal.)`, num: v, tol: .06, hint: 'Turn W = 1/(μ − λ) around', steps: [`$\\mu - \\lambda = 1/W = 60/${w} = ${plain(60 / w, 2)}$`, `$\\mu = ${l} + ${plain(60 / w, 2)} = ${plain(v, 1)}$`] }; } },
    /* Part 3: 10-14 */
    { s: 'Erlang B, door by door', make: r => { const c = r.int(2, 4), a = r.int(5, 60) / 10, B = [1]; for (let k = 1; k <= c; k++) B.push(a * B[k - 1] / (k + a * B[k - 1])); return { q: `The load is ${plain(a, 1)} erlangs, and there is no queue: who finds all doors busy drives away. With ${c} doors, how many percent drive away? (One decimal.)`, num: 100 * B[c], tol: .06, hint: 'Start with B = 1. Then for k = 1, 2, …: aB / (k + aB)', steps: B.slice(1).map((x, i) => `$B_${i + 1} = \\frac{${plain(a, 1)} \\cdot ${plain(B[i], 4)}}{${i + 1} + ${plain(a, 1)} \\cdot ${plain(B[i], 4)}} = ${plain(x, 4)}$`) }; } },
    { s: 'From B to C', make: r => { const c = r.int(2, 30), p = r.int(40, 95), b = r.int(2, 60), v = 100 * (b / 100) / (1 - p / 100 * (1 - b / 100)); return { q: `Each of ${c} doors is busy for ${p}% of the time, and Erlang B is ${b}%. How many percent of the trucks must wait, if they stay in a queue? (One decimal.)`, num: v, tol: .06, hint: 'C = B / (1 − ρ(1 − B)). The number of doors is already inside B.', steps: [`$C = \\frac{${plain(b / 100, 2)}}{1 - ${plain(p / 100, 2)} \\cdot ${plain(1 - b / 100, 2)}} = ${plain(v / 100, 4)}$`, `So ${plain(v, 1)}%`] }; } },
    { s: 'The average wait', make: r => { const m = r.int(1, 12), c = r.int(2, 15), l = r.int(Math.ceil(c * m * .5), c * m - 1), C = r.int(5, 90), v = 60 * C / 100 / (c * m - l); return { q: `${c} doors, each serves ${m} per hour, and ${l} trucks arrive per hour. ${C}% must wait. What is the average wait of <b>all</b> trucks, in minutes? (One decimal.)`, num: v, tol: .06, hint: 'W = C / (cμ − λ)', steps: [`Free capacity: $${c} \\cdot ${m} - ${l} = ${c * m - l}$ per hour`, `$\\frac{${plain(C / 100, 2)}}{${c * m - l}} \\cdot 60 = ${plain(v, 1)}$ minutes`] }; } },
    { s: 'One queue in place of two', make: r => { const p = r.int(30, 95) / 100, s = r.int(2, 60), x = p / (1 - p) * s, y = p * p / (1 - p * p) * s, v = x - y; return { q: `Two docks with a queue each. Each dock is busy for ${plain(100 * p)}% of the time, and unloading takes ${s} minutes. Now both get one common queue. By how many minutes does the average wait fall? (Everything is memoryless. One decimal.)`, num: v, tol: .06, hint: 'Before: ρ/(1 − ρ) times the work. After: ρ²/(1 − ρ²) times the work.', steps: [`Before: $\\frac{${plain(p, 2)}}{${plain(1 - p, 2)}} \\cdot ${s} = ${plain(x, 2)}$`, `After: $\\frac{${plain(p * p, 4)}}{${plain(1 - p * p, 4)}} \\cdot ${s} = ${plain(y, 2)}$`, `Difference: ${plain(v, 1)} minutes`] }; } },
    { s: 'Two slow or one fast?', make: r => { const p = r.int(30, 95) / 100, s = r.int(4, 60), two = s + p * p / (1 - p * p) * s, one = s / 2 / (1 - p), v = two - one; return { q: `Plan A: two doors, one queue, ${s} minutes per truck. Plan B: one door that needs only ${plain(s / 2, 1)} minutes. In both plans, the doors are busy for ${plain(100 * p)}% of the time. By how many minutes is a truck finished earlier with plan B? (Waiting and work, memoryless. One decimal.)`, num: v, tol: .06, hint: 'A: work + ρ²/(1 − ρ²)·work. B: work/(1 − ρ) with the short work.', steps: [`A: $${s} + \\frac{${plain(p * p, 4)}}{${plain(1 - p * p, 4)}} \\cdot ${s} = ${plain(two, 2)}$`, `B: $\\frac{${plain(s / 2, 1)}}{${plain(1 - p, 2)}} = ${plain(one, 2)}$`, `Difference: ${plain(v, 1)} minutes`] }; } },
    /* Part 4: 15-19 */
    { s: 'The bill of one hour', make: r => { const c = r.int(3, 12), d = r.int(15, 60), t = r.int(20, 90), l = r.int(5, 30), w = r.int(1, 40), v = c * d + t * l * w / 60; return { q: `${c} doors for ${d} euros an hour each. ${l} trucks arrive per hour and wait ${w} minutes on average. An hour of waiting costs ${t} euros per truck. What does one hour cost in total, in euros? (One decimal.)`, num: v, tol: .06, hint: 'Doors, plus the average number of waiting trucks (Little) times its price', steps: [`Doors: $${c} \\cdot ${d} = ${c * d}$`, `Waiting trucks: $${l} \\cdot \\frac{${w}}{60} = ${plain(l * w / 60, 3)}$`, `$${c * d} + ${plain(l * w / 60, 3)} \\cdot ${t} = ${plain(v, 1)}$`] }; } },
    { s: 'The price of a promise', make: r => { const m = r.int(1, 8), c = r.int(2, 12), g = r.int(1, Math.min(8, c * m - 1)), l = c * m - g, C = r.int(10, 80), t = r.int(5, 45), v = C * Math.exp(-g * t / 60); return { q: `${c} doors, each serves ${m} trucks per hour, ${l} arrive per hour. ${C}% must wait. How many percent of all trucks wait longer than ${t} minutes? (One decimal.)`, num: v, tol: .06, hint: 'C · e^(−(cμ − λ)t), with t in hours', steps: [`$${c} \\cdot ${m} - ${l} = ${g}$ per hour`, `$${plain(C / 100, 2)} \\cdot e^{-${g} \\cdot ${t}/60} = ${plain(v / 100, 4)}$, so ${plain(v, 1)}%`] }; } },
    { s: 'The square root rule', make: r => { const a = r.int(5, 900), b = r.pick([.5, 1, 1.5, 2]), v = Math.ceil(a + b * root(a) - 1e-9); return { q: `The load is ${a} erlangs. How many people do you plan with the square root rule and β = ${b}? (Round up.)`, num: v, tol: .001, hint: 'a + β√a', steps: [`$${a} + ${b} \\cdot \\sqrt{${a}} = ${plain(a + b * root(a), 2)}$`, `Rounded up: ${v}`] }; } },
    { s: 'The team grows', make: r => { const k = r.pick([4, 9, 16, 25]), a = r.int(4, 60), e = r.int(2, 14), v = k * a + e * root(k); return { q: `A team of ${a + e} people serves a load of ${a} erlangs well. Now the load becomes ${k} times as large. How many people do you need for about the same chance to wait?`, num: v, tol: .001, hint: 'The extra people grow only with the root.', steps: [`Extra people today: $${a + e} - ${a} = ${e}$`, `New load $${k * a}$, new extra: $${e} \\cdot \\sqrt{${k}} = ${e * root(k)}$`, `Together: ${v}`] }; } },
    { s: 'When does one more door pay?', make: r => { const x = r.int(50, 600) / 100, y = r.int(5, Math.round(x * 60)) / 100, d = r.int(15, 80), v = d / (x - y); return { q: `With one more door, the average number of waiting trucks falls from ${plain(x, 2)} to ${plain(y, 2)}. The door costs ${d} euros an hour. From which price of one waiting hour of a truck is it worth it, in euros? (Two decimals.)`, num: v, tol: .011, hint: 'Price of the door / trucks that no longer wait', steps: [`$${plain(x, 2)} - ${plain(y, 2)} = ${plain(x - y, 2)}$ trucks less`, `$${d} / ${plain(x - y, 2)} = ${plain(v, 2)}$`] }; } },
    /* Part 5: 20-23 */
    { s: 'One door and a small yard', make: r => { const l = r.int(2, 12), m = r.int(2, 12), K = r.int(2, 4), x = l / m, S = Array.from({ length: K + 1 }, (_, i) => x ** i), v = 100 * x ** K / sum(S); return { q: `One door serves ${m} trucks per hour, and ${l} arrive (memoryless). Only ${K} trucks fit into the yard, with the one at the door. How many percent are sent away? (One decimal.)`, num: v, tol: .06, hint: `The staircase has only the steps 0 to ${K}. Divide the last share by the sum.`, steps: [`Factor per step: $${l}/${m} = ${plain(x, 4)}$`, `Shares before dividing: ${S.map(s => plain(s, 4)).join('; ')}. Sum: ${plain(sum(S), 4)}`, `${plain(S[K], 4)} / ${plain(sum(S), 4)}, so ${plain(v, 1)}%`] }; } },
    { s: 'What do lost trucks cost?', make: r => { const l = r.int(4, 30), h = r.int(4, 16), p = r.int(5, 250) / 10, e = r.int(20, 300), v = l * h * p / 100 * e; return { q: `${l} trucks arrive per hour, ${h} hours a day. The yard is full for ${plain(p, 1)}% of the time. A truck that is sent away costs ${e} euros. What does this cost per day, in euros? (Round to one euro.)`, num: v, tol: .6, hint: 'PASTA: the share of the time is also the share of the trucks', steps: [`$${l} \\cdot ${h} = ${l * h}$ trucks a day`, `Sent away: $${l * h} \\cdot ${plain(p / 100, 3)} = ${plain(l * h * p / 100, 2)}$`, `$\\cdot\\, ${e} = ${plain(v)}$ euros`] }; } },
    { s: 'Little with walls', make: r => { const l = r.int(4, 40), p = r.int(1, 40), L = r.int(10, 200) / 10, v = 60 * L / (l * (1 - p / 100)); return { q: `${l} trucks arrive per hour, but ${p}% are sent away. On average, ${plain(L, 1)} trucks are in the yard. How many minutes does a truck stay that came in? (One decimal.)`, num: v, tol: .06, hint: 'Use only the rate of the trucks that came in.', steps: [`Come in: $${l} \\cdot ${plain(1 - p / 100, 2)} = ${plain(l * (1 - p / 100), 2)}$ per hour`, `$${plain(L, 1)} / ${plain(l * (1 - p / 100), 2)} \\cdot 60 = ${plain(v, 1)}$ minutes`] }; } },
    { s: 'Lost, whatever the yard', make: r => { const c = r.int(1, 8), m = r.int(2, 10), l = c * m + r.int(1, 15), v = 100 * (1 - c * m / l); return { q: `${c} ${c > 1 ? 'doors serve' : 'door serves'} ${m} trucks per hour${c > 1 ? ' each' : ''}, but ${l} arrive per hour, all day. How many percent are lost <b>at least</b>, even with a huge yard? (One decimal.)`, num: v, tol: .06, hint: 'More than the full capacity cannot leave through the doors.', steps: [`At most $${c} \\cdot ${m} = ${c * m}$ of ${l} can be served`, `$1 - ${c * m}/${l}$, so ${plain(v, 1)}%`] }; } },
    /* Part 6: 24-27 */
    { s: 'Back to the queue', make: r => { const l = r.int(3, 60), p = r.int(2, 45), v = l / (1 - p / 100); return { q: `${l} orders per hour go to a packing table. ${p}% have a mistake and go back to the same queue, perhaps several times. How many orders per hour does the table see? (Two decimals.)`, num: v, tol: .011, hint: 'x = λ + p·x', steps: [`$x = ${l} + ${plain(p / 100, 2)}\\,x$`, `$x = ${l} / ${plain(1 - p / 100, 2)} = ${plain(v, 2)}$`] }; } },
    { s: 'Two windows in a row', make: r => { const l = r.int(4, 30), a = l + r.int(1, 15), b = l + r.int(1, 15), v = 60 / (a - l) + 60 / (b - l); return { q: `${l} drivers per hour go first to window A (serves ${a} per hour), then to window B (serves ${b} per hour). All is memoryless, one person at each window. How many minutes does it take altogether? (One decimal.)`, num: v, tol: .06, hint: 'Burke: the second window sees the same Poisson stream. So 1/(μ − λ) for each one.', steps: [`A: $60/(${a} - ${l}) = ${plain(60 / (a - l), 2)}$`, `B: $60/(${b} - ${l}) = ${plain(60 / (b - l), 2)}$`, `Together: ${plain(v, 1)}`] }; } },
    { s: 'Who sees how many?', make: r => { const x = r.int(5, 60), y = r.int(0, 30), p = r.int(1, 9) * 10, q = r.int(1, 9) * 10, v = x * p / 100 + (y + x * (1 - p / 100)) * q / 100; return { q: `${x} trucks per hour come to station A from outside. ${p}% of them go on to station C, the others go to station B. At B, ${y} more trucks per hour come from outside. From B, ${q}% go on to C, and the others leave. How many trucks per hour does C see? (Two decimals.)`, num: v, tol: .011, hint: 'First find all arrivals at B.', steps: [`B: $${y} + ${x} \\cdot ${plain(1 - p / 100, 1)} = ${plain(y + x * (1 - p / 100), 1)}$`, `C: $${x} \\cdot ${plain(p / 100, 1)} + ${plain(y + x * (1 - p / 100), 1)} \\cdot ${plain(q / 100, 1)} = ${plain(v, 2)}$`] }; } },
    { s: 'The whole way', make: r => { const l = r.int(4, 40), A = Array.from({ length: 3 }, () => r.int(3, 90) / 10), v = 60 * sum(A) / l; return { q: `${l} trucks arrive per hour. On average, ${plain(A[0], 1)} are at the gate, ${plain(A[1], 1)} at the doors and ${plain(A[2], 1)} at the office. How many minutes does a truck need for the whole way? (One decimal.)`, num: v, tol: .06, hint: "Little's law for the whole warehouse", steps: [`Together: ${plain(sum(A), 1)} trucks`, `$${plain(sum(A), 1)} / ${l} \\cdot 60 = ${plain(v, 1)}$ minutes`] }; } },
    /* Part 7: 28-31 */
    { s: 'Correct the formula', make: r => { const w = r.int(10, 600) / 10, a = r.int(0, 25) / 10, s = r.int(0, 40) / 10, v = w * (a + s) / 2; return { q: `Erlang C gives an average wait of ${plain(w, 1)} minutes. But the squared variation is ${plain(a, 1)} for the gaps and ${plain(s, 1)} for the work. What is a better guess, in minutes? (One decimal.)`, num: v, tol: .06, hint: 'Times the mean of both numbers', steps: [`$${plain(w, 1)} \\cdot \\frac{${plain(a, 1)} + ${plain(s, 1)}}{2} = ${plain(v, 1)}$`] }; } },
    { s: 'The wave comes in', make: r => { const c = r.int(5, 40), l = c + r.int(1, 20), h = r.int(2, 12) / 4, q = r.int(0, 10), v = q + (l - c) * h; return { q: `At the beginning of the rush, ${q} trucks are waiting. Then ${l} trucks arrive per hour for ${plain(h, 2)} hours, but only ${c} per hour can be served. How long is the queue at the end of the rush, without any random ups and downs? (Two decimals.)`, num: v, tol: .011, hint: 'What comes too much per hour, times the hours', steps: [`Too many: $${l} - ${c} = ${l - c}$ per hour`, `$${q} + ${l - c} \\cdot ${plain(h, 2)} = ${plain(v, 2)}$`] }; } },
    { s: 'And how long until it is gone?', make: r => { const q = r.int(4, 80), c = r.int(8, 40), l = r.int(1, c - 1), v = 60 * q / (c - l); return { q: `The rush is over, but ${q} trucks are still waiting. From now on, ${l} arrive per hour, and ${c} can be served. After how many minutes is the queue gone? (No random ups and downs. One decimal.)`, num: v, tol: .06, hint: 'The queue shrinks only by the difference.', steps: [`It shrinks by $${c} - ${l} = ${c - l}$ per hour`, `$${q} / ${c - l} \\cdot 60 = ${plain(v, 1)}$ minutes`] }; } },
    { s: 'Variation from a stopwatch', make: r => { const x = Array.from({ length: 5 }, () => r.int(5, 90)), m = mean(x), v = Stat.pvar(x) / m / m; return { q: `You measured five services: ${x.join(', ')} seconds. What is their squared variation c² = variance / mean²? (Divide by 5 in the variance. Two decimals.)`, num: v, tol: .011, hint: 'First the mean, then the mean squared distance, then divide by the mean squared', steps: [`Mean: ${plain(m, 1)}`, `Variance: ${plain(Stat.pvar(x), 2)}`, `$${plain(Stat.pvar(x), 2)} / ${plain(m * m, 2)} = ${plain(v, 3)}$`] }; } }],
  quiz: [
    { q: 'The load is 7.2 erlangs. What does this mean?', opts: [['On average, 7.2 servers are busy', 'If there are enough of them.'], ['7.2 trucks arrive per hour', 'This would be λ.'], ['7.2 trucks wait', 'The load says nothing about the queue.']] },
    { q: '30 trucks an hour, 14 minutes of work each. The smallest number of doors that can work?', num: 8, tol: .001, hint: '30 · 14/60 = 7', why: 'With 7 doors, there is no free minute, and the queue grows for ever.' },
    { q: "What must you assume for Little's law?", opts: [['Only that the system does not grow for ever', 'No Poisson, no order, no number of servers.'], ['Poisson arrivals', 'Not necessary.'], ['One server and one queue', 'It works for a whole warehouse.']] },
    { q: 'Why do Poisson arrivals see the average state of the queue?', opts: [['Their moments do not depend on the state', 'Like darts, thrown blind.'], ['Because the queue is short', 'It holds for long queues, too.'], ['Because of Little’s law', 'This is another law.']] },
    { q: 'One window (M/M/1) serves 20 an hour, and 17 come. Average time there, in minutes?', num: 20, tol: .01, hint: '60 / (20 − 17)', why: 'The service takes 3 minutes. The other 17 are waiting.' },
    { q: 'What does the formula C/(cμ − λ) teach you?', opts: [['The wait depends on the free capacity, not on the capacity', 'From 1 free truck per hour to 2: half the wait.'], ['Twice the doors, half the wait', 'It falls much faster than that.'], ['The wait grows in a straight line with λ', 'It explodes near cμ.']] },
    { q: 'Load 100, 110 people. The load grows to 900. How many people, with the square root rule?', num: 930, tol: .5, hint: '10 extra people · 3', why: 'Nine times the load, three times the extra people.' },
    { q: 'Which system has the shorter wait at 85%?', opts: [['20 servers with one queue', 'Large systems smooth the ups and downs.'], ['2 servers with one queue', 'Both are often busy at the same time.'], ['Both are the same, 85% is 85%', 'The number of servers matters a lot.']] },
    { q: 'The yard has more places now. What becomes worse?', opts: [['The average wait of those who come in', 'Fewer are sent away, and more of them wait.'], ['The number of lost trucks', 'It falls.'], ['The speed of the doors', 'It stays the same.']] },
    { q: 'What does the theorem of Burke say?', opts: [['What leaves an M/M/c queue is again a Poisson stream', 'So you can put queues in a row and calculate each one alone.'], ['The output is faster than the input', 'In the long run, both are equal.'], ['A queue must have at least two servers', 'There is no such rule.']] },
    { q: '12 trucks an hour, and 20% come back to the same queue. How many does the station see per hour?', num: 15, tol: .01, hint: '12 / 0.8', why: '12 new ones and 3 that come again.' },
    { q: 'When is the queue longest on a day with a rush hour?', opts: [['After the peak of the arrivals', 'It grows as long as more come than leave.'], ['Exactly at the peak', 'At this moment it is still growing.'], ['Before the peak', 'The formula would be too careful, not reality.']] },
    { q: 'At the snack bar, the formula said 3 seconds, and the real arrivals gave more than two minutes. What was wrong?', opts: [['The assumption of an even day with single, independent guests', 'Waves after the lectures, and groups of friends.'], ['Little’s law', 'It always holds.'], ['The average service time', 'It was the same in both calculations.']] }],
  handoff: ['r9', 'You have formulas for queues, and you have seen one of them fail. The real day had waves, groups and a long tail, and no formula knows them all. At the end, you did something else: you let the customers come, one after the other, and looked at the clock. This is simulation. It can answer nearly every question, and it can lie to you without a red face. The next lesson shows how to build it, and how to trust it.'],
  figs: {
    area(b) { figure(b, 'One area, counted twice', 'Eight trucks on one morning (invented). The colored area is the same in both pictures.'); const A = [[0, 3], [1, 5], [2, 4], [4, 8], [5, 7], [6, 11], [7, 9], [9, 12]], T = 12, S = sum(A.map(x => x[1] - x[0])), C = ['teal', 'navy', 'blue', 'hot']; let k = 'rows'; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 290, w => { const F = frame(w, 290, [0, T, [0, 2, 4, 6, 8, 10, 12], 'hours'], k === 'rows' ? [0, 8, [], ''] : [0, 8, [0, 1, 2, 3, 4], 'trucks'], 34), h = F.Y(0) - F.Y(1); let o = F.grid; if (k === 'rows') o += A.map(([a, d], i) => `<rect x="${F.X(a)}" y="${F.Y(8 - i) + 2}" width="${F.X(d) - F.X(a)}" height="${h - 4}" rx="3" fill="var(--${C[i % 4]})"/><text x="${(F.X(a) + F.X(d)) / 2}" y="${F.Y(8 - i) + h / 2 + 5}" text-anchor="middle" font-weight="700" style="fill:var(--bg)">${d - a}</text>`).join(''); else for (let t = 0; t < T; t++) { let n = 0; A.forEach(([a, d], i) => { if (a <= t && t < d) { o += `<rect x="${F.X(t)}" y="${F.Y(n + 1) + 1}" width="${F.X(1) - F.X(0) + .5}" height="${h - 2}" fill="var(--${C[i % 4]})"/>`; n++; } }); o += `<text x="${F.X(t + .5)}" y="${F.Y(n) - 7}" text-anchor="middle" font-weight="700">${n}</text>`; } return o; }, 'Strips for eight trucks', true), go = () => { draw(); say.innerHTML = k === 'rows' ? `By rows: 8 trucks, together <b>${S} truck hours</b>. One truck stays W = ${S}/8 = ${fmt(S / 8, 2)} hours. Rate: 8 trucks in 12 hours. So λW = ${fmt(8 / T, 3)} · ${fmt(S / 8, 2)} = <b>${fmt(S / T, 2)}</b>.` : `By columns: the numbers add up to <b>${S} truck hours</b>, too. Divided by 12 hours, L = <b>${fmt(S / T, 2)}</b> trucks on average.`; }; b.append(say); controls(b, seg('Count', [['rows', 'By rows (trucks)'], ['cols', 'By columns (hours)']], k, v => { k = v; go(); })); go(); },
    stairs(b) { figure(b, 'How many trucks are here?', 'Share of the time with 0, 1, 2, … trucks in the yard. One door serves 2 trucks per hour.'); let l = 10, c = 6; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 280, w => { const p = probs(c, 400, l / 2), m = Math.max(.15, ...p), top = Math.ceil(m * 20) / 20, F = frame(w, 280, [-.5, 20.5, w < 480 ? [0, 5, 10, 15, 20] : [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20], 'trucks in the yard'], [0, top, [0, .05, .1, .15, .2, .25, .3, .4, .5].filter(x => x <= top), '', v => pc(v)], 40), bw = (F.X(1) - F.X(0)) * .8; return F.grid + p.slice(0, 21).map((v, n) => `<rect x="${F.X(n) - bw / 2}" y="${F.Y(v)}" width="${bw}" height="${F.Y(0) - F.Y(v)}" rx="2" fill="var(--${n >= c ? 'hot' : 'teal'})"/>`).join(''); }, 'Bars for the number of trucks', true), go = () => { const ok = l < 2 * c; say.innerHTML = ok ? `Each door is busy for ${pc(l / 2 / c)} of the time. All doors are busy for <b>${pc(erlC(c, l / 2), 1)}</b> of the time, and on average <b>${fmt(l * wq(c, l, 2), 1)}</b> trucks wait.` : ''; draw(); }; b.append(legend([['A door is free', 'var(--teal)'], ['All doors are busy: the next truck waits', 'var(--hot)']]), say); controls(b, range('Trucks per hour', { min: 2, max: 11, value: l, show: v => v }, v => { l = v; go(); }), range('Doors', { min: 6, max: 12, value: c, show: v => v }, v => { c = v; go(); })); go(); },
    scale(b) { figure(b, 'Large systems wait less', 'Average wait, in multiples of the unloading time. One common queue.'); let p = .8; const S = [[1, 'hot'], [2, 'navy'], [5, 'blue'], [20, 'teal']], W = (c, x) => wq(c, x * c, 1), say = el('<p class="say" role="status"></p>'), draw = plot(b, 300, w => { const F = frame(w, 300, [0, 1, [0, .2, .4, .6, .8, 1], 'busy', v => pc(v)], [0, 6, [0, 1, 2, 3, 4, 5, 6], 'times the work'], 34); return F.grid + S.map(([c, col]) => { const P = []; for (let x = .01; x < .995; x += .005) { const y = W(c, x); if (y > 6) break; P.push(`${F.X(x)} ${F.Y(y)}`); } return `<path d="M${P.join('L')}" fill="none" stroke="var(--${col})" stroke-width="3"/>` + (W(c, p) <= 6 ? `<circle cx="${F.X(p)}" cy="${F.Y(W(c, p))}" r="6" fill="var(--${col})"/>` : ''); }).join('') + `<path d="M${F.X(p)} ${F.Y(0)}V${F.Y(6)}" stroke="var(--ink)" stroke-dasharray="4 4"/>`; }, 'Four curves that rise near 100 percent', true), go = () => { draw(); say.innerHTML = `Busy for ${pc(p)} of the time: with 1 door, a truck waits <b>${fmt(W(1, p), 1)}</b> times its work. With 2 doors ${fmt(W(2, p), 2)}, with 5 doors ${fmt(W(5, p), 2)}, with 20 doors <b>${fmt(W(20, p), 2)}</b>.`; }; b.append(legend(S.map(([c, col]) => [c + (c > 1 ? ' doors' : ' door'), `var(--${col})`])), say); controls(b, range('Busy', { min: 30, max: 97, value: 80, show: v => v + '%' }, v => { p = v / 100; go(); })); go(); },
    bill(b) { figure(b, 'A wall on the left, a hill on the right', 'Euros per hour. 10 trucks an hour, half an hour of work. A door costs 40.'); let t = 60; const N = [6, 7, 8, 9, 10, 11], say = el('<p class="say" role="status"></p>'), B = c => t * 10 * wq(c, 10, 2), draw = plot(b, 300, w => { const F = frame(w, 300, [5.4, 11.6, [], ''], [0, 900, [0, 200, 400, 600, 800], 'euros'], 40), bw = (F.X(1) - F.X(0)) * .66, best = N.reduce((x, c) => 40 * c + B(c) < 40 * x + B(x) ? c : x, 6); return F.grid + N.map(c => { const y = Math.min(900, 40 * c + B(c)), x = F.X(c) - bw / 2; return `<rect x="${x}" y="${F.Y(40 * c)}" width="${bw}" height="${F.Y(0) - F.Y(40 * c)}" fill="var(--teal)"/><rect x="${x}" y="${F.Y(y)}" width="${bw}" height="${F.Y(40 * c) - F.Y(y)}" fill="var(--hot)"/><text x="${F.X(c)}" y="${F.Y(y) - 7}" text-anchor="middle" font-weight="${c === best ? 800 : 500}">${40 * c + B(c) > 900 ? '↑ ' : ''}${fmt(40 * c + B(c), 0)}</text><text x="${F.X(c)}" y="${F.Y(0) + 18}" text-anchor="middle" font-weight="${c === best ? 800 : 500}">${c}${w < 480 ? '' : ' doors'}</text>`; }).join(''); }, 'Stacked bars for six to eleven doors', true), go = () => { draw(); const C = N.map(c => 40 * c + B(c)), i = C.indexOf(Math.min(...C)); say.innerHTML = `Best: <b>${N[i]} doors</b> for ${fmt(C[i], 0)} euros an hour. ${i ? `One door less costs ${fmt(C[i - 1] - C[i], 0)} more, one door too many ${C[i + 1] - C[i] < C[i - 1] - C[i] ? 'only ' : ''}${fmt(C[i + 1] - C[i], 0)} more.` : `With 7 doors it would be ${fmt(C[1] - C[0], 0)} more. Waiting is so cheap that you do not mind it.`}`; }; b.append(legend([['Doors', 'var(--teal)'], ['Waiting trucks', 'var(--hot)']]), say); controls(b, range('One waiting hour of a truck', { min: 0, max: 200, step: 10, value: t, show: v => v + ' euros' }, v => { t = v; go(); })); go(); },
    promise(b) { figure(b, 'How many wait longer than …?', 'Share of all trucks. The promise: at most 5% longer than 15 minutes.'); let c = 7; const say = el('<p class="say" role="status"></p>'), P = (k, t) => erlC(k, 5) * Math.exp(-(2 * k - 10) * t / 60), draw = plot(b, 290, w => { const F = frame(w, 290, [0, 60, [0, 15, 30, 45, 60], 'minutes'], [0, .6, [0, .1, .2, .3, .4, .5, .6], '', v => pc(v)], 40), L = (k, on) => { const q = []; for (let t = 0; t <= 60; t++) q.push(`${F.X(t)} ${F.Y(P(k, t))}`); return `<path d="M${q.join('L')}" fill="none" stroke="var(--${on ? 'teal' : 'line'})" stroke-width="${on ? 4 : 2}"/>`; }; return F.grid + `<rect x="${F.X(15)}" y="${F.Y(.6)}" width="${F.X(60) - F.X(15)}" height="${F.Y(.05) - F.Y(.6)}" fill="var(--hot)" opacity=".26"/>` + [6, 7, 8, 9].filter(k => k !== c).map(k => L(k)).join('') + L(c, 1) + `<circle cx="${F.X(15)}" cy="${F.Y(P(c, 15))}" r="7" fill="var(--${P(c, 15) > .05 ? 'hot' : 'navy'})"/><text x="${F.X(58)}" y="${F.Y(.6) + 22}" text-anchor="end">promise broken</text>`; }, 'Falling curves for the share of trucks that still wait', true), go = () => { draw(); say.innerHTML = `${c} doors: <b>${pc(P(c, 0), 1)}</b> of the trucks must wait, and <b>${pc(P(c, 15), 1)}</b> wait longer than 15 minutes. ${P(c, 15) > .05 ? 'The promise is broken.' : 'You can sign this promise.'}`; }; b.append(say); controls(b, seg('Doors', [6, 7, 8, 9].map(k => [k, k + ' doors']), c, v => { c = +v; go(); })); go(); },
    yard(b) { figure(b, 'Two ends of one rope', '6 doors, 10 trucks an hour. How many places does the yard need?'); let K = 10; const D = Array.from({ length: 35 }, (_, i) => { const k = i + 6, p = probs(6, k, 5), q = sum(p.map((x, n) => Math.max(0, n - 6) * x)); return [k, p[k], 60 * q / (10 * (1 - p[k]))]; }), say = el('<p class="say" role="status"></p>'), draw = plot(b, 340, w => { const Y = (v, m, y) => y + 110 - v / m * 110, X = k => 44 + (k - 6) / 34 * (w - 60), pane = (j, m, y, t, col, f) => `<text x="0" y="${y - 12}" font-weight="650">${t}</text>` + [0, .5, 1].map(s => `<path d="M44 ${Y(s * m, m, y)}H${w - 8}" stroke="var(--line)"/><text x="38" y="${Y(s * m, m, y) + 4}" text-anchor="end">${f(s * m)}</text>`).join('') + `<path d="M${D.map(d => `${X(d[0])} ${Y(d[j], m, y)}`).join('L')}" fill="none" stroke="var(--${col})" stroke-width="3"/><circle cx="${X(K)}" cy="${Y(D[K - 6][j], m, y)}" r="7" fill="var(--${col})"/>`; return pane(1, .2, 26, 'Sent away', 'hot', v => pc(v)) + pane(2, 20, 186, 'Average wait of the others, in minutes', 'teal', v => fmt(v)) + `<path d="M${X(K)} 26V136M${X(K)} 186V296" stroke="var(--ink)" stroke-dasharray="4 4"/>` + [6, 10, 20, 30, 40].map(k => `<text x="${X(k)}" y="316" text-anchor="middle">${k}</text>`).join('') + `<text x="${w - 8}" y="336" text-anchor="end">places in the yard, with the doors</text>`; }, 'A falling and a rising curve', true), go = () => { draw(); const d = D[K - 6]; say.innerHTML = `${K} places: <b>${pc(d[1], 1)}</b> of the trucks are sent away, the others wait <b>${fmt(d[2], 1)} minutes</b>. ${K === 6 ? 'No queue at all, and every fifth truck is lost.' : K > 25 ? 'Nobody is sent away. Everybody pays with time.' : ''}`; }; b.append(say); controls(b, range('Places', { min: 6, max: 40, value: K, show: v => v }, v => { K = v; go(); })); go(); },
    net(b) { figure(b, 'Where does the time go?', 'Minutes per truck: work and waiting at the three stations.'); const O = { now: ['Today', 7, 1, .1], door: ['8th door', 8, 1, .1], clerk: ['2nd clerk', 7, 2, .1], none: ['No mistakes', 7, 1, 0] }, V = k => { const [, d, s, p] = O[k], l = 10 / (1 - p), v = 1 / (1 - p); return [['Gate', 2, 60 * wq(1, 10, 30)], ['Doors', 30, 60 * wq(d, 10, 2)], ['Office', 4 * v, 60 * wq(s, l, 15) * v]]; }, tot = k => sum(V(k).map(x => x[1] + x[2])); let k = 'now'; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 210, w => { const L = 62, X = v => L + v / 42 * (w - L - 10); return V(k).map(([n, a, q], i) => { const y = 12 + i * 60; return `<text x="0" y="${y + 25}" font-weight="650">${n}</text><rect x="${L}" y="${y}" width="${X(a) - L}" height="38" fill="var(--teal)"/><rect x="${X(a)}" y="${y}" width="${X(a + q) - X(a)}" height="38" fill="var(--hot)"/><text x="${X(a + q) + 7}" y="${y + 25}" font-weight="700">${fmt(a + q, 1)}</text>`; }).join('') + `<path d="M${L} 4V186" stroke="var(--ink)"/>`; }, 'Three bars with work and waiting', true), go = () => { draw(); const d = tot('now') - tot(k); say.innerHTML = `Together <b>${fmt(tot(k), 1)} minutes</b> per truck. ${k === 'now' ? 'At the doors, almost all is work. In the office, almost all is waiting.' : `That is <b>${fmt(d, 1)} minutes less</b> than today.`}`; }; b.append(legend([['Work', 'var(--teal)'], ['Waiting', 'var(--hot)']]), say); controls(b, seg('Change', Object.entries(O).map(([i, o]) => [i, o[0]]), k, v => { k = v; go(); })); go(); },
    rush(b) { figure(b, 'The wave and its shadow', 'Trucks per hour, and the average number of waiting trucks. The peak of the arrivals is at 9:00.'); const lam = t => 3 + 10 * Math.exp(-((t - 9) ** 2) / 5.77), M = {}, calc = c => M[c] ??= (() => { let p = Array(91).fill(0); p[0] = 1; const o = [], h = .005; for (let s = 0; s <= 1800; s++) { const t = 5 + s * h, l = lam(t); if (s % 20 === 0) o.push([t, sum(p.map((x, n) => Math.max(0, n - c) * x))]); const q = p.slice(); for (let n = 0; n <= 90; n++) q[n] += h * (-((n < 90 ? l : 0) + Math.min(n, c) * 2) * p[n] + (n ? l * p[n - 1] : 0) + (n < 90 ? Math.min(n + 1, c) * 2 * p[n + 1] : 0)); p = q; } return o; })(); let c = 6; const clock = t => Math.floor(t) + ':' + String(Math.round(t % 1 * 60)).padStart(2, '0'), say = el('<p class="say" role="status"></p>'), draw = plot(b, 310, w => { const F = frame(w, 310, [5, 14, w < 480 ? [5, 7, 9, 11, 13] : [5, 6, 7, 8, 9, 10, 11, 12, 13, 14], '', v => v + ':00'], [0, 17, [0, 4, 8, 12, 16], 'trucks'], 34), D = calc(c), m = D.reduce((x, d) => d[1] > x[1] ? d : x), T = D.map(d => d[0]); return F.grid + `<path d="M${F.X(5)} ${F.Y(2 * c)}H${F.X(14)}" stroke="var(--ink)" stroke-width="2" stroke-dasharray="7 5"/><path d="M${T.map(t => `${F.X(t)} ${F.Y(lam(t))}`).join('L')}" fill="none" stroke="var(--teal)" stroke-width="3.5"/><path d="M${F.X(5)} ${F.Y(0)}L${D.map(d => `${F.X(d[0])} ${F.Y(d[1])}`).join('L')}L${F.X(14)} ${F.Y(0)}Z" fill="var(--hot)" opacity=".85"/><path d="M${F.X(9)} ${F.Y(13)}V${F.Y(0)}" stroke="var(--teal)" stroke-dasharray="3 4"/><path d="M${F.X(m[0])} ${F.Y(m[1])}V${F.Y(0)}" stroke="var(--ink)" stroke-dasharray="3 4"/>`; }, 'A wave of arrivals and a later wave of waiting trucks', true), go = () => { draw(); const m = calc(c).reduce((x, d) => d[1] > x[1] ? d : x); say.innerHTML = `${c} doors can do ${2 * c} trucks an hour. The queue is longest at <b>${clock(m[0])}</b>, with ${fmt(m[1], 1)} trucks on average. ${c === 6 ? 'From 8:15 to 9:45 more trucks come than the doors can do.' : c === 7 ? 'The arrivals never reach the capacity, and still there is a queue.' : 'Two more doors for a few hours, and the shadow is nearly gone.'}`; }; b.append(legend([['Arrivals per hour', 'var(--teal)'], ['Waiting trucks', 'var(--hot)'], ['What the doors can do', 'var(--ink)']]), say); controls(b, seg('Doors', [6, 7, 8].map(k => [k, k + ' doors']), c, v => { c = +v; go(); })); go(); },
    grill(b) { figure(b, 'A day at the snack bar', 'Real arrivals of 1,434 people in 2005. Above: people in 5 minutes. Below: average wait.'); const { t, s } = DAY(), N = Array(162).fill(0), r = dice(21), M = {}, W = c => M[c] ??= (() => { const a = t.map(() => 0); for (let k = 0; k < 20; k++) serve(t, s, c, r).forEach((x, i) => a[i] += x / 20); const o = Array(54).fill(0), n = Array(54).fill(0); t.forEach((x, i) => { const j = Math.min(53, Math.floor(x / 900)); o[j] += a[i]; n[j]++; }); return { all: mean(a), by: o.map((x, i) => n[i] ? x / n[i] / 60 : 0) }; })(); t.forEach(x => N[Math.min(161, Math.floor(x / 300))]++); let c = 4; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 340, w => { const X = h => 36 + (h - 7.5) / 13.5 * (w - 44), top = { 3: 60, 4: 12, 5: 12, 6: 12 }[c], A = (v, m, y, H) => y + H - v / m * H, by = W(c).by; return [0, 25, 50].map(v => `<path d="M36 ${A(v, 55, 14, 120)}H${w - 8}" stroke="var(--line)"/><text x="30" y="${A(v, 55, 14, 120) + 4}" text-anchor="end">${v}</text>`).join('') + N.map((v, i) => `<rect x="${X(7.5 + i / 12)}" y="${A(v, 55, 14, 120)}" width="${Math.max(1.2, (w - 44) / 162 - .7)}" height="${v / 55 * 120}" fill="var(--teal)"/>`).join('') + [0, top / 2, top].map(v => `<path d="M36 ${A(v, top, 170, 120)}H${w - 8}" stroke="var(--line)"/><text x="30" y="${A(v, top, 170, 120) + 4}" text-anchor="end">${v}</text>`).join('') + by.map((v, i) => `<rect x="${X(7.5 + i / 4)}" y="${A(v, top, 170, 120)}" width="${(w - 44) / 54 - 1}" height="${v / top * 120}" fill="var(--hot)"/>`).join('') + (w < 480 ? [8, 12, 16, 20] : [8, 10, 12, 14, 16, 18, 20]).map(h => `<text x="${X(h)}" y="310" text-anchor="middle">${h}:00</text>`).join(''); }, 'Two rows of bars over one day', true), go = () => { draw(); const f = wq(c, 1434 / 13.5, 3600 / mean(s)) * 3600, x = W(c).all; say.innerHTML = `${c} people at the counter. Formula for the whole day: <b>${fmt(f, 1)} seconds</b>. With the real arrivals: <b>${fmt(x, 0)} seconds</b> on average, and ${fmt(Math.max(...W(c).by), 1)} minutes in the worst quarter of an hour.`; }; b.append(legend([['People in 5 minutes', 'var(--teal)'], ['Average wait, in minutes', 'var(--hot)']]), say); controls(b, seg('At the counter', [3, 4, 5, 6].map(k => [k, k + ' people']), c, v => { c = +v; go(); })); go(); } } }; }
