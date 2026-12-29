/* S17: variability and waiting. The workshop and the presses are invented. Results called "measured" come from long simulations (60 million orders; for the limit on orders 20 million events). The delays by hour are the real flights of data/t3-flights.js (source `nyc`). */
{ const R = String.raw,
  plain = (x, d = 0) => fmt(x, d).replace(/,/g, '').replace('−', '-'), pc = (x, d = 0) => fmt(x * 100, d) + '%', root = Math.sqrt,
  { mean, q: quant } = Stat,
  WQ = (r, ca, cs, t = 1) => (ca + cs) / 2 * r / (1 - r) * t,
  /* Chance to wait with s stations and random gaps and times (Erlang), then the average wait in units of t */
  POOL = (s, r) => { const a = s * r; let b = 1; for (let i = 1; i <= s; i++) b = a * b / (i + a * b); const c = b / (1 - r * (1 - b)); return c / (s * (1 - r)); },
  HOURS = (() => { const g = {}; Chicago.rows.forEach(r => { if (r.delay !== null) (g[r.hour] ??= []).push(r.delay); }); return Object.entries(g).map(([h, v]) => [+h, mean(v), v.length]).sort((a, b) => a[0] - b[0]); })(),
  part = (a, z) => { const v = Chicago.rows.filter(r => r.delay !== null && r.hour >= a && r.hour <= z).map(r => r.delay); return mean(v); },
  ex = (r, m) => -m * Math.log(1 - r()), nz = r => root(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r()), ln = (r, m, c2) => { const v = Math.log(1 + c2); return m * Math.exp(nz(r) * root(v) - v / 2); },
  TH = (w, n = 4) => w / (w + n - 1),
  tab = (h, rows) => `<div class="scroll"><table><thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
Lessons.s17 = { code: 'S17', title: 'Variability and waiting', cpim: 7, lead: 'A workshop is busy all day, everybody works hard, and every order is late. This is not bad luck and not laziness. It follows from two numbers, and you can prove it. Then you can choose what to do.', strands: [],
  days: [['Busy and late', ['late', 'lead', 'percent', 'flights', 'drill1'], 60, 'You will see where ten days in a workshop go, although the work takes four hours.'],
    ['A proof with one square', ['balance', 'square', 'read', 'drill2'], 60, 'You will prove how irregular flows create waiting, with nothing but averages.'],
    ['What makes a machine irregular?', ['stops', 'random', 'setup', 'drill3'], 65, 'You will calculate the effect of breakdowns and setups, and see why one long stop is worse than ten short ones.'],
    ['The wave runs down the line', ['out', 'order', 'cure', 'drill4'], 65, 'You will derive how one station passes its unrest on to the next, and test it in a simulation.'],
    ['You always pay for it', ['three', 'price', 'pool', 'drill5'], 60, 'You will choose between stock, time and free capacity, and learn why one queue is better than two.'],
    ['Too much work in the shop', ['push', 'ideal', 'real', 'limit', 'drill6'], 65, 'You will derive how much work a line needs, and why more of it only makes it slower.'],
    ['The plan for the workshop', ['promise', 'measure', 'first', 'report', 'drill7'], 60, 'You will promise a date that you can keep, and decide what to repair first.']],
  sections: [
  /* ================= Part 1 ================= */
  { id: 'late', lens: 'sc', title: 'Four hours of work, ten days', html: R`
<p>A workshop makes metal frames to order. Each order goes through four stations: cutting, welding, painting, packing. At each station it needs one hour on average. So there are four hours of work in an order. The workshop gets 0.95 orders per hour, and every station is busy 95% of the time. The owner is proud: "No machine stands still." But his customers are angry. An order takes <b>ten working days</b>.</p>
<p>How can four hours become ten days? The owner has looked for a guilty person. He told the workers to hurry. He puts red stickers on urgent orders. Now half of all orders have a red sticker. Nothing helps, because he looks at the wrong thing. He looks at the machines, and from there everything seems perfect. Look at one <b>order</b> instead, and follow it through the building.</p>
<p>Before you go on, write down your own explanation in one sentence. At the end of the lesson, compare.</p>
<div data-ask="0"></div>` },
  { id: 'lead', lens: 'math', title: 'Where the ten days go', html: R`
<p>What does the order do all day? In S2 you derived the waiting time in front of a dock. If gaps and times are completely random ($c_a = c_s = 1$), a job waits on average $\frac{\rho}{1 - \rho}\,t$. Add its own time $t$:</p>
$$W = \frac{\rho}{1 - \rho}\,t + t = \frac{t}{1 - \rho}$$
<p>For one station with $\rho = 0.95$ and $t = 1$ this is $\frac{1}{0.05} = 20$ hours. There are four stations, so 80 hours, or ten days of eight hours. (May we use the same formula for each station of the line? In this special case yes. Part 4 explains why.)</p>
<p>The puzzle is solved. The order is worked on for 4 of 80 hours. It waits 95% of the time. And by Little's law there are $0.95 \cdot 80 = 76$ orders in the building. You see them everywhere, on the floor, between the machines, in the yard. Nobody is guilty. The formula predicts exactly this workshop.</p>
<p>Now you also understand why "hurry up" does not help. If everybody saves 10% of the hour in which he works on an order, 3.6 hours in place of 4 are spent on it. (If the stations really become faster, their utilization falls too, and this helps a lot. But then it is the free time that helps, and not the hurry.) The 76 hours are the problem. And red stickers only change <b>who</b> waits. Every order that jumps the queue pushes all others back.</p>
<div data-ask="1"></div>` },
  { id: 'percent', lens: 'math', title: 'The price of one more percent', html: R`
<p>A sales person brings another customer. The utilization would rise from 95% to 96%. "It is only one percent!" How much longer will all orders take? Guess first. Most people guess one percent.</p>
<p>Ask the derivative (T7). With $f(\rho) = \frac{1}{1 - \rho}$ and the chain rule,</p>
$$f'(\rho) = \frac{1}{(1 - \rho)^2}$$
${tab(['Busy', 'Total time per station', 'One more percent adds about', 'Orders in the building'], [.5, .7, .8, .85, .9, .95, .98].map(r => [pc(r), fmt(1 / (1 - r), 1) + ' hours', fmt(.01 / (1 - r) ** 2 * 60) + ' minutes', fmt(4 * r / (1 - r))]))}
<p>At 50%, one more percent costs 2 minutes. At 95%, it costs 4 hours, and more exactly 5, because the curve bends upwards. For four stations that is 20 hours, or 2.5 days for <b>every</b> order. The sales person has sold one percent more and made all customers wait a quarter longer. The same percent has a price of 2 minutes in one company and 5 hours in another. So nobody can say what a percent costs without knowing where you stand on this curve.</p>
<div data-fig="curve"></div>
<p>Move the slider from 95% down to 85%. The time falls from 20 hours to 6.7. So a little free capacity is not waste. It is what makes an order fast. Then change the variability with the buttons. The calm curve stays low much longer. This second lever is the subject of the next two parts.</p>
<div data-ask="2"></div>` },
  { id: 'flights', lens: 'data', title: 'You can see it at an airport', html: R`
<p>Is this only a story about a workshop? The same thing happens in a system that you know. These are the real flights from New York to Chicago from T3 and T10. {{nyc}} The bars show the average delay for each hour of the day in which the flight was planned to start. Which pattern do you expect?</p>
<div data-fig="day"></div>
<p>Before 10:00 the flights arrive ${fmt(-part(0, 9), 0)} minutes <b>early</b> on average. From 17:00 on they are ${fmt(part(17, 24), 0)} minutes late. The planes are the same, and so is the distance. What is different is what has happened before. A plane that lands late starts late again, and it takes the delay of the morning into the evening. During the night there is free capacity, the system becomes empty, and the next morning starts with zero.</p>
<p>That is one part of the story. There is another one: summer storms often come in the afternoon. These data cannot say how much each part contributes. Say so, if somebody asks.</p>
<p>What can you use from this? In a busy system without breaks, a delay does not disappear. It needs a <b>gap</b> to disappear in. A dock schedule that is full from 6:00 to 22:00 has no place where a delay of 6:30 can die. Put empty slots into the plan, for example one before the noon break. They look like waste on paper, and they are the night of your schedule.</p>
<div data-ask="3"></div>` },
  { id: 'drill1', lens: 'math', title: 'Practice: busy stations', html: R`<div data-drills="0-5"></div>` },
  /* ================= Part 2 ================= */
  { id: 'balance', lens: 'math', title: 'Two orders, one after the other', html: R`
<p>In S2 you derived the queue for one special case, with a lot of random counting. The general formula, with any variability, you had to believe. A formula that decides about machines and overtime should not rest on belief. Now we prove the heart of it, for <b>any</b> shape of gaps and times. We need only averages and one trick.</p>
<p>Look at one station and two orders that follow each other. Four numbers:</p>
<ul><li>$W$: how long the first order waits.</li><li>$S$: how long its work takes. Average $t$.</li><li>$A$: the time between the two arrivals. Average $a$.</li><li>$W'$: how long the second order waits.</li></ul>
<p>The first order is finished $W + S$ after it came. The second one comes $A$ after the first one. If $W + S$ is larger than $A$, the second one waits for the difference. If it is smaller, the station has been empty for a moment. Call this empty time $I$ (idle). In both cases:</p>
$$W' - I = W + S - A$$
<p>And one more fact: $W'$ and $I$ are never both positive. Either the order waits for the station, or the station waits for the order. So $W' \cdot I = 0$, always. Keep this small equation in mind. It looks harmless, and it carries the whole proof.</p>
<p>Now take averages. In the long run all orders look alike, so the average of $W'$ is the average of $W$. They cancel, and $E(I) = a - t$. For the workshop, $a = 1/0.95 = 1.053$ hours, so each station has on average <b>3 minutes</b> of free time per order. Everything that goes wrong must fit into these 3 minutes.</p>
<div data-ask="4"></div>` },
  { id: 'square', lens: 'math', title: 'Now square both sides', html: R`
<p>The averages have told us something about the empty time, and nothing about the wait. $W$ fell out. What can you do when an unknown disappears from your equation? Look for another equation. Use the squares. Write $X = S - A$. It has the average $-(a - t)$.</p>
$$(W' - I)^2 = (W + X)^2$$
<p>On the left, the mixed term $2W'I$ is 0. That is the trick. So $W'^2 + I^2 = W^2 + 2WX + X^2$. Take averages. The squares of $W'$ and $W$ cancel again. And $W$ and $X$ are independent, because the wait of the first order depends only on the past:</p>
$$E(I^2) = -2\,E(W)\,(a - t) + E(X^2)$$
<p>This time $W$ has survived. Solve for it. Both squares are "variance plus average squared" (T3), and both averages have the same size $a - t$. So these parts cancel, and with $\text{Var}(X) = \sigma_a^2 + \sigma_s^2$:</p>
$$E(W) = \frac{\sigma_a^2 + \sigma_s^2 - \text{Var}(I)}{2\,(a - t)} \;\le\; \boxed{\frac{\sigma_a^2 + \sigma_s^2}{2\,(a - t)}} \qquad\blacksquare$$
<p>Kingman found this bound around 1960, and he also proved that it is nearly exact when the station is very busy. {{kin}} For our station: $\sigma_a = 1.053$ and $\sigma_s = 1$, so $W \le \frac{1.108 + 1}{2 \cdot 0.0526} = 20.0$ hours. The true value is 19.</p>
<p>Look back at what we used: no bell, no Poisson, no exponential. We needed only that the gaps and times are independent, and that the station can do the work at all, $t &lt; a$. So the result holds for docks, for doctors and for data packets.</p>
<div data-ask="5"></div>` },
  { id: 'read', lens: 'sc', title: 'Read the formula aloud', html: R`
<p>A formula that you have proved deserves to be read slowly. On top there is only variability. Below there is only free time. Now look for what is <b>not</b> there: the speed of the workers, their motivation, the number of red stickers.</p>
<p>Test the edges. <b>If nothing varies, nobody waits.</b> With $\sigma_a = \sigma_s = 0$ the bound is 0, even at 99% utilization. This is why a well-organized assembly line can be almost full: every step takes the same time, and nothing comes by surprise. So the owner's dream of full machines is possible, but only for a perfect clock. <b>If anything varies, a full station has endless queues.</b> With $t \to a$ the denominator goes to 0. No station in the real world can be 100% busy <b>and</b> have a finite queue.</p>
<p>Then look at the plus sign on top. <b>Gaps and work count the same.</b> An hour of standard deviation in the arrivals hurts as much as an hour in the work. So a customer who orders in large lumps costs you as much as a bad machine. The machine appears in the maintenance report. The customer does not.</p>
<p>In practice people use the form from S2, with the squared coefficients of variation. It is a little lower than the bound, and closer to the truth:</p>
$$W_q \approx \frac{c_a^2 + c_s^2}{2} \cdot \frac{\rho}{1 - \rho} \cdot t$$
<p>Three factors: <b>variability, utilization, time</b>. Learn it by heart. It is the most useful formula for everybody who plans capacity.</p>
<div data-ask="6"></div>` },
  { id: 'drill2', lens: 'math', title: 'Practice: the waiting formula', html: R`<div data-drills="5-9"></div>` },
  /* ================= Part 3 ================= */
  { id: 'stops', lens: 'sc', title: 'Two presses with the same number', html: R`
<p>The formula says that $c_s^2$ matters. Where does it come from? You could measure it with a stopwatch. But to improve something, you must know its source. Take the most common one. Two presses do the same job, 20 minutes per order. Both break down sometimes. <b>Press A</b> runs 10 hours on average, then it stands still for 1 hour. <b>Press B</b> runs 100 hours on average, then it stands still for 10 hours. The maintenance report shows one number for each, the [[availability::Share of time in which a machine could work: average running time, divided by running time plus repair time]]:</p>
$$A = \frac{\text{running}}{\text{running} + \text{repair}} = \frac{10}{11} = \frac{100}{110} = 91\%$$
<p>"Both are equal," says the report. The people who work behind Press B do not agree. Who is right? Watch both for a while. The red parts are repairs. Look at some other 200 hours too.</p>
<div data-fig="stops"></div>
<p>With Press A, a stop costs an hour, and a small stock behind the press covers it. With Press B, everything is fine for two weeks, and then for more than a day nothing comes. Meanwhile the orders pile up in front of the press. The average is the same, and the average is what the report shows. You know from T3 that this is not enough.</p>
<div data-ask="7"></div>` },
  { id: 'random', lens: 'math', title: 'Put the breakdowns into the time', html: R`
<p>How can we put this difference into a number? From the view of the order, a breakdown is simply a longer working time. The order does not care why it takes longer. So calculate the average and the variance of this [[effective time::The time that an order blocks a station, including breakdowns and setups that happen to it]]. Let $t_0 = 20$ minutes be the pure work, $m_f$ the average running time between stops, and $m_r$ the average repair.</p>
<p>How many stops happen during one order? By T6 a Poisson number with the average $t_0/m_f$. Each costs $m_r$. So</p>
$$t_e = t_0 + \frac{t_0}{m_f}\,m_r = t_0\,\frac{m_f + m_r}{m_f} = \frac{t_0}{A}$$
<p>For both presses: $20/0.909 = 22$ minutes. So the report was right about the average. Now the variance. For a sum with a Poisson number of terms it is "average number, times the average <b>square</b> of a term" (T6). With $E(\text{repair}^2) = m_r^2(1 + c_r^2)$:</p>
$$\sigma_e^2 = \frac{\sigma_0^2}{A^2} + \frac{t_0}{m_f}\, m_r^2\,(1 + c_r^2)$$
<p>Divide by $t_e^2$, and use $A\,\frac{m_r}{m_f} = 1 - A$:</p>
$$\boxed{\;c_e^2 = c_0^2 + (1 + c_r^2)\,A\,(1 - A)\,\frac{m_r}{t_0}\;}$$
<p>$A$ is the same for both presses. But the last factor is the <b>length</b> of a repair, measured in orders. It is 3 for Press A and 30 for Press B. With $c_0 = 0.2$ and random repair times ($c_r = 1$):</p>
${tab(['', 'Press A', 'Press B'], [['Average time per order', '22 minutes', '22 minutes'], ['$c_e^2$', '$0.04 + 2 \\cdot 0.0826 \\cdot 3 = 0.54$', '$0.04 + 2 \\cdot 0.0826 \\cdot 30 = 5.0$'], ['Wait at 85% busy, random arrivals', fmt(WQ(.85, 1, .536, 22)) + ' minutes', fmt(WQ(.85, 1, 4.999, 22)) + ' minutes'], ['Measured in a simulation', '96 minutes', '374 minutes']])}
<p>The same work, the same availability, and four times the waiting. The people behind Press B were right, and now you can prove it. So ask in the next meeting not only "how often is it available?" but "<b>how long is one stop?</b>" A technician in the building, a spare motor on the shelf, a second machine for emergencies: they make long stops short.</p>
<div data-ask="8"></div>` },
  { id: 'setup', lens: 'math', title: 'And the setups', html: R`
<p>A breakdown comes from nature. Another kind of stop comes from your own plan. After $N_s$ orders the press needs $t_s$ minutes for the new tool. If you spread it over all orders, each one has the chance $\frac{1}{N_s}$ to be hit. By the rule for an indicator (D4):</p>
$$t_e = t_0 + \frac{t_s}{N_s} \qquad\qquad \sigma_e^2 = \sigma_0^2 + t_s^2 \cdot \frac{1}{N_s}\Big(1 - \frac{1}{N_s}\Big)$$
<p>Compare two ways to run the same press, with 20 minutes of work and $\sigma_0 = 4$:</p>
${tab(['Setup', 'Every', '$t_e$', '$\\sigma_e^2$', '$c_e^2$'], [[60, 10], [12, 2]].map(([s, n]) => { const t = 20 + s / n, v = 16 + s * s / n * (1 - 1 / n); return [s + ' minutes', n + ' orders', fmt(t) + ' minutes', `$16 + ${fmt(v - 16)} = ${fmt(v)}$`, fmt(v / t / t, 2)]; }))}
<p>Both lose 6 minutes per order. An accountant sees no difference. But the long setup makes the press six times as irregular. This is the second reason why short setups are so valuable, next to the smaller lots of S5. In S5 you calculated the stock. Here you see the waiting time.</p>
<p>And there is a third effect. If the station works in lots of 10, the next station gets 10 orders at once and then nothing. For it, <b>your lot is a wave</b>. This leads us from one station to the whole line.</p>
<div data-ask="9"></div>
<div data-run="0"></div>` },
  { id: 'drill3', lens: 'math', title: 'Practice: stops and setups', html: R`<div data-drills="9-14"></div>` },
  /* ================= Part 4 ================= */
  { id: 'out', lens: 'math', title: 'What comes out at the other end?', html: R`
<p>The orders that leave welding are the orders that arrive at painting. So the variability of one station becomes the problem of the next one. How irregular are the gaps between two finished orders?</p>
<p>Think of the two extremes first. If the station is always busy, finished orders come one working time apart. Then the output is as irregular as the <b>work</b>. If the station is almost always empty, each order goes through at once. Then the output is as irregular as the <b>arrivals</b>. In between it must be a mixture. We know the answer at both ends before we calculate, and this will be our test.</p>
<p>The gap between two finished orders is the empty time $I$ plus the next working time $S$. They are independent, so $\text{Var}(D) = \text{Var}(I) + \sigma_s^2$. And $\text{Var}(I)$ is already in our proof in Part 2. There we threw it away, because we wanted a bound. Now we need it. Solve the exact formula for it:</p>
$$\text{Var}(D) = \sigma_a^2 + 2\sigma_s^2 - 2W(a - t)$$
<p>Divide by $a^2$. Remember $t = \rho a$ and $a - t = (1 - \rho)a$, and put in the waiting formula for $W$. Then $\frac{2W(a - t)}{a^2} = \rho^2(c_a^2 + c_s^2)$, and</p>
$$c_d^2 = c_a^2 + 2\rho^2 c_s^2 - \rho^2(c_a^2 + c_s^2) \quad\Rightarrow\quad \boxed{\;c_d^2 = (1 - \rho^2)\,c_a^2 + \rho^2\,c_s^2\;}$$
<p>A weighted average, exactly as we expected, and both ends fit. The weight is $\rho^2$. For $\rho = 0.9$, 81% of the output is made by the station itself, and 19% comes through from before. Programs for whole networks of queues, such as the one that Whitt described at Bell Laboratories, are built on relations of this kind. {{whi}}</p>
<p>And if everything is completely random, $c_a = c_s = 1$, then also $c_d = 1$. This is why we could use the same formula for all four stations in Part 1.</p>
<div data-ask="10"></div>` },
  { id: 'order', lens: 'data', title: 'The calm machine first, or last?', html: R`
<p>Put the formula to work on a question that surprises most engineers. Two stations stand in a line. Both need 54 minutes on average, and an order comes every 60 minutes at random. So both are 90% busy. One is regular ($c_s = 0.2$), the other one very irregular ($c_s = 1.5$). You may choose which one comes first. Does it matter? Decide, and then try both.</p>
<div data-fig="line"></div>
<p>The formula says yes:</p>
${tab(['', 'Irregular first', 'Regular first'], (() => { const a = WQ(.9, 1, 2.25, 54), d = .19 + .81 * 2.25, b = WQ(.9, d, .04, 54), c = WQ(.9, 1, .04, 54), e = .19 + .81 * .04, f = WQ(.9, e, 2.25, 54); return [['Wait at the first station', fmt(a) + ' minutes', fmt(c) + ' minutes'], ['Output of the first station, $c_d^2$', fmt(d, 2), fmt(e, 2)], ['Wait at the second station', fmt(b) + ' minutes', fmt(f) + ' minutes'], ['<b>Together</b>', `<b>${fmt(a + b)} minutes</b>`, `<b>${fmt(c + f)} minutes</b>`], ['Measured in a simulation', '1,237 minutes', '948 minutes']]; })())}
<p>The same machines, the same orders, and five hours of difference per order. The regular station does nothing wrong, and it has a long queue if the irregular one stands before it. The formula is not exact: 4% too high in the first case, 10% too low in the second. The reason is that finished orders are not independent of each other. But it points in the right direction.</p>
<p>So unrest at the <b>beginning</b> of a line is the worst kind, because everybody behind it suffers. You usually cannot change the order of cutting and welding. But you can choose where to start improving. Between two equally irregular stations, calm the earlier one.</p>
<div data-ask="11"></div>` },
  { id: 'cure', lens: 'sc', title: 'The irregular things that people do', html: R`
<p>Then who is at the very beginning of the line? Not a machine. It is the planner's desk. Most of the variability in a company comes from decisions, and people are proud of some of them.</p>
<p><b>Orders are released in lumps.</b> The planner prints all orders of the week on Monday morning. So $c_a$ is large, on purpose. <b>Month-end.</b> Sales people get their bonus on the 31st, so half of the orders come in the last week. <b>One truck a week.</b> Transport is cheap, and the warehouse stands still for four days. <b>Everything urgent.</b> A red sticker stops a running job and needs an extra setup. And <b>large lots</b>, as you have just seen. Behind each of them stands a reasonable local wish: less work with printing, a clear target, a cheap truck. None of them has the waiting time of the others in its calculation.</p>
<p>These are good news. Nature makes machines break. But nobody forces you to print all orders on Monday. If the planner releases them one by one, $c_a^2$ falls from 4 or more to nearly 0, on the same day and for no money.</p>
<p>Schmenner and Swink put it into a law for factories: the more random variability a process has, the less productive it is. They called their whole theory "swift, even flow". {{swi}} The two words name both factors of the waiting formula: short times and little variation.</p>
<div data-ask="12"></div>
<div data-run="1"></div>` },
  { id: 'drill4', lens: 'math', title: 'Practice: from station to station', html: R`<div data-drills="14-18"></div>` },
  /* ================= Part 5 ================= */
  { id: 'three', lens: 'sc', title: 'Stock, time or capacity', html: R`
<p>Suppose that you have removed what you can. Some variability remains, because customers are free people and machines break. Demand varies, and so does supply. They never fit exactly. What happens then? There are only three possibilities. The goods wait for the customer: a buffer of <b>stock</b>. The customer waits for the goods: a buffer of <b>time</b>. Or machines and people wait for the customer: a buffer of <b>capacity</b>.</p>
<p>A fourth one does not exist. If you have variability, you <b>will</b> have a mixture of these three, whether you have planned it or not. The only choice is which one. {{hop}} Look at how different businesses have chosen, and ask each time what would happen with another choice:</p>
${tab(['Business', 'Main buffer', 'Why'], [['Supermarket', 'Stock', 'The customer waits not even one minute, and rice does not spoil'], ['Fire station', 'Capacity', 'You cannot store a rescue, and nobody may wait'], ['Shipyard, tailor', 'Time', 'Each piece is different, and the customer accepts it'], ['Hospital', 'Capacity for emergencies, time for a new knee', 'Two kinds of customers, two buffers'], ['Our workshop', 'Time, by accident', 'Nobody has decided it. It is what is left if you save the other two']])}
<p>The last line is the important one. The owner cut the stock ("dead money") and the free capacity ("machines must run"). Each decision looked like good management. So the variability went into the only buffer that was left: the patience of his customers.</p>
<div class="key"><p>Whoever saves two buffers without reducing the variability has chosen the third one.</p></div>
<div data-ask="13"></div>` },
  { id: 'price', lens: 'math', title: 'How much does a day cost?', html: R`
<p>So we should choose, and a choice needs prices. Compare the three for the workshop. The aim: an order should take 3 days in place of 10.</p>
<p><b>Capacity.</b> With overtime the stations can do 12% more. Then the utilization is $0.95/1.12 = 0.848$, and an hour of work becomes 0.893 hours. The total time is $4 \cdot \frac{0.893}{1 - 0.848} = 23.5$ hours, so <b>2.9 days</b>. The price: 12% more wages for four stations.</p>
<p><b>Less variability.</b> Which $V = \frac{c_a^2 + c_s^2}{2}$ do we need at 95%? Each station may take 6 hours, 1 for work and 5 for waiting: $19V = 5$, so $V = 0.26$. Now it is 1. This means: a quarter of the unrest. It needs regular releases, short repairs and short setups. It costs work for months, but then it is cheap forever.</p>
<p><b>Stock.</b> Some frames are the same for many customers. Make these in advance. Then 60% of the orders can leave the same day, and only the special ones go through the shop. The price: money on the shelf, and the risk that nobody wants them (S7 and S8).</p>
<p>In practice you do all three, and the order matters. First remove the variability that you make yourself, because everything after it becomes cheaper. Then buy a little free capacity at the bottleneck. Then hold stock where products are standard.</p>
<div data-ask="14"></div>` },
  { id: 'pool', lens: 'math', title: 'One queue for all', html: R`
<p>There is a trick that makes all buffers smaller at once. A warehouse has two docks. Each has its own queue, and trucks are given to a dock when they arrive. Sometimes four trucks wait at dock 1, while dock 2 is empty. That is absurd, and it happens every day.</p>
<p>Now make <b>one</b> queue for both docks. The next truck goes to the first free dock. For completely random gaps and times, one can prove that the wait for two docks is</p>
$$W_q = \frac{\rho^2}{1 - \rho^2}\,t \qquad \text{in place of} \qquad \frac{\rho}{1 - \rho}\,t$$
<p>At 80% that is $\frac{0.64}{0.36} = 1.8$ in place of 4 times the unloading time. Divide the two formulas: the ratio is $\frac{\rho}{1 + \rho}$. So it is always <b>less than half</b>, and this costs no money, only a different sign in the yard. Look in the figure at what a third and a fourth dock add.</p>
<div data-fig="pool"></div>
<p>The first step brings the most. This is [[pooling::Serve several flows from one common buffer or one common team. High and low demand balance each other]]. You know the reason from T5: if you add independent streams, the spread grows only with the root. The same idea makes one large warehouse need less safety stock than four small ones (S7), and one team that can weld <b>and</b> paint is better than two specialists.</p>
<p>If it is so good, why does not everybody do it? Because it has a price. Distances grow. People must learn more. And the group must really be able to do everything. A frozen truck cannot use a dry dock. Since the second dock brings most of the gain, you rarely have to pool everything.</p>
<div data-ask="15"></div>` },
  { id: 'drill5', lens: 'math', title: 'Practice: buffers and pooling', html: R`<div data-drills="18-22"></div>` },
  /* ================= Part 6 ================= */
  { id: 'push', lens: 'sc', title: 'The circle of being late', html: R`
<p>Now return to the workshop and watch what happens on a normal Monday. Orders are late. What does a planner do? The most natural thing: he starts the next orders <b>earlier</b>. "If it takes ten days, I must release it eleven days before."</p>
<p>So more orders enter the shop, but not more orders leave it, because the machines are already full. By Little's law, more orders inside at the same output means more time. Next month an order takes twelve days. The planner releases thirteen days before. And so on.</p>
<p>Nobody has done anything stupid. Each step looked right. But the circle ends with a hall full of half-finished frames, and nobody finds anything.</p>
<p>Where is the mistake in his thinking? He treats the ten days like a fact of nature. They are not. They are the <b>result</b> of how many orders he lets in. You have proved this in S2: $W = L/\lambda$. If the output $\lambda$ is given by the bottleneck, then he who decides $L$ decides $W$. So turn the question around. Not "when must I start?" but "<b>how many orders do I need in the shop?</b>"</p>
<div data-ask="16"></div>` },
  { id: 'ideal', lens: 'math', title: 'The perfect line', html: R`
<p>Begin with a world in which nothing varies. Four stations, exactly one hour each. Keep a fixed number $w$ of orders in the shop: as soon as one leaves, the next one enters.</p>
<p>With $w = 1$, one order leaves every 4 hours. With $w = 2$, two in 4 hours. With $w = 4$, each station has exactly one order, all work all the time, and one order leaves every hour. This is the maximum. With $w = 5$ one order must wait, and nothing is gained.</p>
<p>Two numbers describe the line: the rate of the bottleneck $r_b$, here 1 per hour, and the pure working time $T_0$, here 4 hours. The smallest amount of work that keeps the bottleneck busy is the [[critical WIP::The amount of work in process with which a line without variability reaches full output at the shortest time: bottleneck rate times pure working time]]:</p>
$$W_0 = r_b \cdot T_0 = 1 \cdot 4 = 4 \text{ orders}$$
<p>This is Little's law once more, for a line without waiting. Notice how small it is. The real workshop holds 76. But the real workshop also varies, and so the comparison is not fair yet.</p>
<div data-ask="17"></div>` },
  { id: 'real', lens: 'math', title: 'The random line', html: R`
<p>Now the times are completely random ($c_s = 1$), again with $w$ orders in the shop. When an order arrives at a station, how many are already there? The other $w - 1$ orders are spread over 4 equal stations, so on average $\frac{w - 1}{4}$. (That an arriving order sees exactly this average is a theorem. We accept it here.) It waits for them and is then served itself:</p>
$$T = 4 \cdot \Big(1 + \frac{w - 1}{4}\Big) \cdot t = (w + 3)\,t$$
<p>With Little's law the output is $\frac{w}{T}$. For a line with the critical WIP $W_0$:</p>
$$\boxed{\;\text{output} = \frac{w}{w + W_0 - 1}\cdot r_b\;}$$
<p>Check it: with $w = 1$ the output is $\frac{1}{W_0}$ of the maximum, one order in four hours, as in the perfect line. With one order alone, there is nobody to wait for. Then increase the orders in the figure, and look at both charts at the same time.</p>
<div data-fig="wip"></div>
<p>The first orders bring a lot of output. After about 20 orders the output hardly rises any more, but the time rises with every order, exactly one hour each. With 12 orders the line reaches 80%. With 27 it is 90%, and with 57 it is 95%. The last 5% cost more orders than everything before.</p>
<p>The real workshop lies between the perfect line and this one, if it is a decent one. Measure your output, your WIP and your time, and mark the point. If it is <b>below</b> the random line, something is really wrong: usually large lots, long breakdowns, or everybody waits for the same person.</p>
<div data-ask="18"></div>` },
  { id: 'limit', lens: 'sc', title: 'A fixed number of cards', html: R`
<p>So put a limit on the shop. Print, for example, 57 cards. Each order needs a card to enter. When it leaves, the card goes back to the door and lets the next one in. This is what "pull" means at its core, say Hopp and Spearman: not a Japanese word, not a certain kind of card, but a <b>limit on the work inside</b>. {{hop}}</p>
<p>Compare both ways at the same output of 0.95 orders per hour:</p>
${tab(['', 'Release when the order comes', 'Limit of 57 cards'], [['Orders in the shop', '76 on average, sometimes 150', '57, always'], ['Time in the shop', '80 hours', '60 hours'], ['What is random?', 'The number of orders inside', 'The output of a single day']])}
<p>Why does the limit need fewer orders? With free release, the shop is sometimes nearly empty and sometimes flooded. The limit cuts off both ends.</p>
<p>A critical student says now: "This is a trick. The orders wait in front of the door and not in the hall." She is partly right. If customers order more than usual, orders wait outside. For the customer, the total time does not fall by a full 25%. So what is won? An order at the door is only a sheet of paper. It can still be changed, cancelled or overtaken. No metal has been cut. You can see the queue, and you can tell the customer the truth at once. And if the queue at the door grows, you know early that you need overtime.</p>
<p>How many cards? Start with what you have. Take away a few each week. If the output falls, stop, and ask which problem has now become visible.</p>
<div data-ask="19"></div>` },
  { id: 'drill6', lens: 'math', title: 'Practice: work in process', html: R`<div data-drills="22-27"></div>` },
  /* ================= Part 7 ================= */
  { id: 'promise', lens: 'math', title: 'Ten days on average is not ten days', html: R`
<p>The customers do not see your cards. They see a date. The owner writes "delivery in 10 days" on his website, because 10 is the average. How often will he keep this promise? Only a little more than half of the time.</p>
<p>For one busy random station, the total time (wait plus work) is again exponential, with the average $W$. One can prove this. So from T6: the chance to take longer than $x$ is $e^{-x/W}$. For a promise that holds in 95% of the cases:</p>
$$e^{-x/W} = 0.05 \quad\Rightarrow\quad x = W \ln 20 = 3.0 \cdot W$$
<p>Three times the average, for one station! For four stations in a row it is better, because high and low values balance (T5). The 95% value is then 1.94 times the average: <b>19 days</b>. So with 10 days on average, the owner must promise 19.</p>
<p>And if he brings the utilization down to 85%? The average falls to 3.3 days and the promise to 6.5. The promise falls by <b>more than two weeks</b>. The customer never sees your average. He sees your promise, and this is where less variability and a little free capacity pay twice: they make the time shorter, and they make it more certain.</p>
<div data-ask="20"></div>` },
  { id: 'measure', lens: 'data', title: 'Measure it, but carefully', html: R`
<p>To use all this in a real company, you need numbers for each station: the average time between arrivals, the average working time, and both variances. A list with "arrived, started, finished" is enough. It is also full of traps.</p>
<p><b>Waiting hides inside the work.</b> "Started 9:00, finished 14:00" may contain two hours of looking for the drawing. For the order it is all effective time. But write down the reasons, because they are your list of improvements. <b>Breaks and nights</b> are not work. An order that starts at 16:30 and ends at 9:00 did not take 16 hours. Count working time.</p>
<p>The third trap is the worst: <b>too few long stops</b>. A breakdown of 10 hours may not have happened during your two weeks. Then your $c_e^2$ is much too small. You know this problem from T10: small samples of crooked data are too optimistic.</p>
<p>And <b>people are not machines</b>. Kc and Terwiesch looked at hospitals. When there is more to do, people work <b>faster</b>, up to a point. After a long time of overload they become slower, and in heart surgery early discharge went together with slightly more deaths. {{kct}} So $t$ depends on $\rho$, and the formula does not know it.</p>
<p>The formula is for the long run, too. In S2 you saw that a dock that starts empty every morning never reaches the full queue. Use it to <b>compare</b> plans and to find the largest problem. For exact numbers, simulate.</p>
<div data-ask="21"></div>` },
  { id: 'first', lens: 'sc', title: 'What do we repair first?', html: R`
<p>Now decide. Welding is the worst station of the workshop. The welding machine is busy 95% of the time, with $c_a^2 = 1.6$ (the planner releases in lumps) and $c_e^2 = 2.4$ (long repairs). An order waits there</p>
$$\frac{1.6 + 2.4}{2} \cdot 19 \cdot 1 = 38 \text{ hours}$$
<p>Three proposals are on the table. Which one would you choose, if you could have only one? Which one first, if you could have all?</p>
${tab(['Proposal', 'What changes', 'Wait in hours', 'Cost'], [['Release orders one by one', '$c_a^2$ from 1.6 to 0.4', fmt(WQ(.95, .4, 2.4), 1), 'Almost nothing'], ['Spare parts and a trained person in the building', '$c_e^2$ from 2.4 to 0.6', fmt(WQ(.95, 1.6, .6), 1), 'Small'], ['Overtime of 5% at welding', '$\\rho$ from 0.95 to 0.905', fmt(WQ(.95 / 1.05, 1.6, 2.4, 1 / 1.05), 1), '5% more wages for one station'], ['<b>All three</b>', '', '<b>' + fmt(WQ(.95 / 1.05, .4, .6, 1 / 1.05), 1) + '</b>', '']])}
<p>Overtime alone brings the most, and it is the only one that costs real money every month. But look at the last line. The factors <b>multiply</b>. From 38 hours to less than 5, with three small steps. No new machine, and nobody has to hurry.</p>
<p>Notice also where the overtime goes: only to welding. Extra hours at packing would not change the wait at welding at all. Capacity belongs to the bottleneck (R0).</p>
<div data-ask="22"></div>` },
  { id: 'report', lens: 'sc', title: 'Explain it to the owner', html: R`
<p>The hardest part is not the calculation. It is the sentence "Your machines should stand still sometimes." To the owner it sounds like waste. If he does not believe you, your proof is worth nothing to the workshop. Three ways to explain it, for three kinds of people:</p>
<ul><li><b>The road.</b> A motorway that is 100% full of cars is not used well. It is a parking lot.</li><li><b>The order.</b> "Follow one frame. It is worked on for 4 hours and waits for 76. We do not have a speed problem, we have a waiting problem."</li><li><b>The money.</b> "76 orders lie in the hall. Each has material for 2 million VND. That is 152 million that we have paid and not yet sold."</li></ul>
<p>Then propose a test and not a revolution: one station, four weeks, one number that everybody can see. And compare your own explanation from the beginning. Did you look at the machines, or at the order?</p>
<div data-essay="0"></div>
<div data-essay="1"></div>` },
  { id: 'drill7', lens: 'math', title: 'Practice: promises and proposals', html: R`<div data-drills="27-32"></div>` }],
  mine: [[R`Explain it`, R`Explain to the proud owner, in five sentences, why his orders take ten days although all machines work and nobody is lazy. He has never heard the word "variance".`], [R`Use it`, R`Look at your own week as a workshop. How busy is it in percent, what arrives in lumps, and where do you have gaps in which a delay can disappear? Change one thing and say which factor of the formula it touches.`], [R`Doubt it`, R`The waiting formula says that hurrying does not help. In which situation would it help after all, and what would the measurements in a hospital add to this?`]],
  asks: [
    { q: 'An order needs 4 hours of work and takes 80 working hours. Which share of the time is it worked on, in percent?', num: 5, tol: .01, hint: '$4/80$', why: '5%. The rest is waiting.' },
    { q: 'The owner puts red stickers on 20% of the orders, and they may go first everywhere. What happens to the average time of all orders?', opts: [['It stays about the same. The others wait longer', 'Another order of the queue does not create capacity. Each interruption even costs some.'], ['It falls by 20%', 'Only the red ones become faster.'], ['It falls, because urgent work is done faster', 'The work takes the same time.']] },
    { q: 'A station with $t = 10$ minutes goes from 80% to 90% busy. By how many minutes does the total time (random case) grow?', num: 50, tol: .1, hint: '$t/(1 - \\rho)$ for both.', why: 'From $10/0.2 = 50$ to $10/0.1 = 100$ minutes.' },
    { q: 'Why are flights in the evening later than in the morning?', opts: [['Delays are carried from flight to flight, and there may be more storms in the afternoon', 'Both are possible. The data do not separate them.'], ['Pilots are tired', 'The table does not say anything about it.'], ['The distance is longer in the evening', 'Chicago does not move.']] },
    { q: 'Orders come every 50 minutes on average, and the work takes 46. How many minutes of free time does the station have per order?', num: 4, tol: .01, hint: '$a - t$', why: 'Whatever the shapes are, the average idle time per order is $a - t$.' },
    { q: 'Which step made the proof work?', opts: [['$W\'$ and $I$ are never both positive, so their product is 0', 'Without it, a mixed term would stay on the left.'], ['The arrivals are Poisson', 'We did not need any shape.'], ['The station is never empty', 'Then the queue would grow without end.']] },
    { q: 'A robot line runs at 98% with $c_a = c_s = 0.05$. How long does a part wait, in units of its working time? Two decimals.', num: .12, tol: .006, hint: '$0.0025 \\cdot 49$', why: '$\\frac{0.0025 + 0.0025}{2} \\cdot \\frac{0.98}{0.02} = 0.12$. Almost no wait at 98%, because nothing varies.' },
    { q: 'A machine runs 45 hours on average and is then repaired for 5. What is its availability in percent?', num: 90, tol: .01, hint: '$45/50$', why: '90%. It says nothing about the length of one stop, unless you ask.' },
    { q: 'You can either halve the number of breakdowns, or halve the length of each repair. Both raise the availability to the same value. Which one reduces the waiting more?', opts: [['Halve the length of each repair', 'In $c_e^2$ the repair time $m_r$ appears once more. Shorter stops are also less irregular.'], ['Halve the number of breakdowns', 'It gives the same capacity, but each stop is as long as before.'], ['Both are the same', 'Only for the average time.']] },
    { q: 'A setup takes 30 minutes after every 5 orders. How many minutes does it add to the average order?', num: 6, tol: .01, hint: '$t_s/N_s$', why: '$30/5 = 6$. And a variance of $900 \\cdot 0.2 \\cdot 0.8 = 144$.' },
    { q: 'A station is 50% busy. How large is the weight of its own working times in the output, in percent?', num: 25, tol: .01, hint: '$\\rho^2$', why: '$0.5^2 = 25\\%$. The output looks mostly like the arrivals.' },
    { q: 'Cutting and packing are equally irregular and equally busy. Where do you start?', opts: [['Cutting, because its unrest goes on to all stations behind it', 'Packing is the last one and disturbs only itself.'], ['Packing, because it is closest to the customer', 'It sounds right, but the wave starts earlier.'], ['It does not matter', 'The order made five hours of difference above.']] },
    { q: 'Which kind of variability can you remove tomorrow, for free?', opts: [['The release of a whole week of orders on Monday morning', 'It is a habit, not a law of nature.'], ['The breakdowns of the press', 'This needs parts, training and time.'], ['The different sizes of the customers\' orders', 'You can influence them, but not until tomorrow.']] },
    { q: 'A coffee bar has five people behind the counter, and often two of them have nothing to do. Which buffer is this?', opts: [['Capacity', 'They wait, so that the guest does not have to.'], ['Stock', 'Coffee in advance would be cold.'], ['Time', 'This would be a line of guests.']] },
    { q: 'At 90% busy, which variability $V = (c_a^2 + c_s^2)/2$ gives a wait of 3 working times? Two decimals.', num: .33, tol: .005, hint: '$9V = 3$', why: '$V = 1/3$.' },
    { q: 'Two docks at 90%, random gaps and times, $t = 30$ minutes. How long do trucks wait with one common queue? Whole minutes.', num: 128, tol: 1, hint: '$\\frac{0.81}{0.19} \\cdot 30$', why: '127.9 minutes. With separate queues it would be $9 \\cdot 30 = 270$.' },
    { q: 'The lead time has grown from 10 to 12 days. What should the planner <b>not</b> do?', opts: [['Release all orders two days earlier', 'Then more orders are inside, and the lead time grows again.'], ['Stop new releases until some orders have left', 'This brings the time down.'], ['Look for the bottleneck', 'Always a good idea.']] },
    { q: 'A line has a bottleneck of 6 orders per hour, and the pure working time is 2.5 hours. What is the critical WIP?', num: 15, tol: .01, hint: '$r_b \\cdot T_0$', why: '15 orders. With less, the bottleneck sometimes has nothing to do, even if nothing varies.' },
    { q: 'A random line has $W_0 = 10$. With how many orders does it reach 90% of the full output?', num: 81, tol: .5, hint: '$\\frac{w}{w + 9} = 0.9$', why: '$w = 0.9w + 8.1$, so $w = 81$.' },
    { q: 'What is the biggest advantage of orders that wait at the door and not in the shop?', opts: [['They can still be changed, cancelled or sorted, and no material has been used', 'And the shop stays fast and clear.'], ['They do not count', 'For the customer they do.'], ['They need no planning', 'Somebody must decide what goes in next.']] },
    { q: 'Why does the total time of four stations need only 1.94 times the average for 95%, while one station needs 3 times?', opts: [['A sum of independent times varies less, compared with its average', 'The coefficient of variation is $1/\\sqrt{4}$ (T5).'], ['Four stations work faster', 'The average is larger, not smaller.'], ['The formula for one station is wrong', 'Both are right.']] },
    { q: 'You measured a machine for two weeks, and there was no breakdown. The technician says that there is a long one about every three months. What do you do?', opts: [['Add it with the formula of Part 3, using his numbers', 'Otherwise the most important part of the variability is missing.'], ['Use only the measured data', 'They are exact, and wrong.'], ['Wait three months', 'You can start with an estimate now and correct it later.']] },
    { q: 'Variability is halved and the utilization factor $\\rho/(1 - \\rho)$ falls from 19 to 9.5. How many percent of the old wait are left?', num: 25, tol: .1, hint: 'The factors multiply.', why: '$\\frac{1}{2} \\cdot \\frac{1}{2} = 25\\%$.' }],
  essays: [
    { q: 'Write to the owner of the workshop, 90 to 140 words. He wants to buy a second painting machine for 900 million VND, because "everything is late". Welding is 95% busy, painting 80%. Do not use a formula.', min: 45, answer: R`<p>Dear Mr. Long, before we buy the machine, please walk through the hall with me and follow one order. It is worked on for 4 hours and waits for 76. Most of this waiting is in front of welding, not in front of painting.</p><p>A second painting machine would not help an order that is still waiting to be welded.</p><p>I propose three things that cost little. We release orders one by one, not all on Monday. We keep the two parts that broke last year on our shelf. And welding works one more hour on three evenings a week.</p><p>By my estimate, the wait at welding falls from almost five days to less than one. Let us try it for four weeks and count the days per order on a board that everybody can see. If it does not work, we talk about machines again.</p>`, points: ['You said clearly that painting is not the bottleneck.', 'You used the picture of one order that waits.', 'You proposed at least one step that costs almost nothing.', 'You gave an expected result with a number.', 'You proposed a test with an end date.'] },
    { q: 'The production manager gets a bonus for "machine utilization above 92%". Explain in 70 to 110 words what will happen and what you would measure instead.', min: 35, answer: R`<p>He will do what we pay him for. He will keep every machine busy, also those that are not the bottleneck. They will make parts that nobody needs yet. The hall fills up, orders wait longer, and we promise later dates.</p><p>At 92% and more, each extra percent costs days.</p><p>I would measure three things: the share of orders that leave on the promised day, the number of orders in the hall, and the output of the bottleneck. A machine that waits is no problem, if it is not the bottleneck. I would still show the utilization, but as information and without money behind it.</p>`, points: ['You described how people react to the bonus.', 'You explained why busy machines make orders slow.', 'You separated the bottleneck from all other machines.', 'You proposed measures that the customer can feel.'] }],
  runs: [
    { task: 'Build a press with breakdowns, and measure its effective time. The press breaks down only while it works. Complete the line that adds a repair, and the line for <code>c2</code>, the variance divided by the square of the average.', start: R`import numpy as np

rng = np.random.default_rng(1)

def order_time(work, runs, repair):
    """Minutes that one order blocks the press. runs, repair: averages in minutes."""
    total = work
    next_stop = rng.exponential(runs)            # working minutes until the next breakdown
    while next_stop < work:
        total +=                                 # a random repair with the average "repair"
        next_stop += rng.exponential(runs)
    return total

for name, runs, repair in [("A", 600, 60), ("B", 6000, 600)]:
    t = np.array([order_time(20, runs, repair) for i in range(200_000)])
    c2 = 
    wait = (1 + c2) / 2 * 0.85 / 0.15 * t.mean()
    print(f"Press {name}: average {t.mean():.1f} min, c2 = {c2:.2f}, longest {t.max():.0f} min, wait {wait:.0f} min")`, check: R`
rng = np.random.default_rng(3)
x = np.array([order_time(20, 600, 60) for i in range(60_000)])
assert 21.5 < x.mean() < 22.6, "Each repair is random with the average repair: rng.exponential(repair)."
assert x.std() > 5, "The repairs must be random, not always the same."
assert abs(c2 - t.var() / t.mean() ** 2) < 1e-9, "Variance divided by the average squared."`, hint: '<code>rng.exponential(repair)</code> and <code>t.var() / t.mean() ** 2</code>', answer: R`import numpy as np

rng = np.random.default_rng(1)

def order_time(work, runs, repair):
    """Minutes that one order blocks the press. runs, repair: averages in minutes."""
    total = work
    next_stop = rng.exponential(runs)            # working minutes until the next breakdown
    while next_stop < work:
        total += rng.exponential(repair)         # a random repair with the average "repair"
        next_stop += rng.exponential(runs)
    return total

for name, runs, repair in [("A", 600, 60), ("B", 6000, 600)]:
    t = np.array([order_time(20, runs, repair) for i in range(200_000)])
    c2 = t.var() / t.mean() ** 2
    wait = (1 + c2) / 2 * 0.85 / 0.15 * t.mean()
    print(f"Press {name}: average {t.mean():.1f} min, c2 = {c2:.2f}, longest {t.max():.0f} min, wait {wait:.0f} min")`, done: 'The formula without the 0.04 for the pure work gives 0.50 and 4.96. Look how much the result for Press B still moves with another start number, although you simulated 200,000 orders. Rare, long stops are hard to measure.' },
    { task: 'Two stations in a line. The program gives you the time when each order leaves station 1. Calculate when it leaves station 2: it can start when it has left station 1 <b>and</b> the order before it has left station 2.', start: R`import numpy as np

rng = np.random.default_rng(2)
N = 300_000

def times(mean, c):                       # random times with a given average and c
    v = np.log(1 + c * c)
    return mean * np.exp(rng.normal(-v / 2, np.sqrt(v), N))

def line(c1, c2):
    arrive = np.cumsum(rng.exponential(60, N))
    work1, work2 = times(54, c1), times(54, c2)
    out1 = out2 = 0
    wait = 0
    for a, x, y in zip(arrive, work1, work2):
        start1 = max(a, out1)
        out1 = start1 + x
        start2 = 
        out2 = start2 + y
        wait += (start1 - a) + (start2 - out1)
    return wait / N

print("irregular first:", round(line(1.5, 0.2)), "minutes of waiting")
print("regular first:  ", round(line(0.2, 1.5)), "minutes of waiting")`, check: R`
rng = np.random.default_rng(8)
a = line(0.01, 0.01)
assert 200 < a < 300, "The order starts at station 2 at the later one of two moments: out1 and the old out2."
b = line(1.5, 0.2)
assert b > a, "An irregular first station must create more waiting."`, hint: '<code>max(out1, out2)</code>', answer: R`import numpy as np

rng = np.random.default_rng(2)
N = 300_000

def times(mean, c):                       # random times with a given average and c
    v = np.log(1 + c * c)
    return mean * np.exp(rng.normal(-v / 2, np.sqrt(v), N))

def line(c1, c2):
    arrive = np.cumsum(rng.exponential(60, N))
    work1, work2 = times(54, c1), times(54, c2)
    out1 = out2 = 0
    wait = 0
    for a, x, y in zip(arrive, work1, work2):
        start1 = max(a, out1)
        out1 = start1 + x
        start2 = max(out1, out2)
        out2 = start2 + y
        wait += (start1 - a) + (start2 - out1)
    return wait / N

print("irregular first:", round(line(1.5, 0.2)), "minutes of waiting")
print("regular first:  ", round(line(0.2, 1.5)), "minutes of waiting")`, done: 'With 60 million orders the results are 1,237 and 948 minutes. Your 300,000 orders give something near. Now try <code>line(0.2, 0.2)</code>: if both are calm, almost only the random arrivals are left.' }],
  drills: [
    /* Part 1: 0-4 */
    { s: 'Total time in a line', make: r => { const k = r.int(2, 6), t = r.pick([5, 10, 12, 15, 20, 30, 60]), p = r.pick([.5, .6, .75, .8, .9, .95]); return { q: `A line has ${k} stations. Each needs ${t} minutes per order and is ${pc(p)} busy. Gaps and times are completely random. How many minutes does an order spend in the line on average?`, num: k * t / (1 - p), tol: .1, hint: '$t/(1 - \\rho)$ for each station.', steps: [`One station: $${t}/${plain(1 - p, 2)} = ${plain(t / (1 - p), 1)}$`, `$${k} \\cdot ${plain(t / (1 - p), 1)} = ${plain(k * t / (1 - p), 1)}$`] }; } },
    { s: 'Share of waiting', make: r => { const w = r.int(1, 12), T = w * r.pick([4, 5, 8, 10, 20, 25]); return { q: `An order needs ${w} hours of work and spends ${T} hours in the building. Which share of the time does it wait, in percent?`, num: (1 - w / T) * 100, tol: .06, hint: 'Total minus work, divided by total.', steps: [`$1 - ${w}/${T} = ${plain((1 - w / T) * 100, 1)}\\%$`] }; } },
    { s: 'Orders in the building', make: r => { const l = r.int(2, 30) / 2, W = r.int(4, 60); return { q: `${l} orders arrive per hour, and each stays ${W} hours on average. How many orders are in the building?`, num: l * W, tol: .1, hint: 'Little\'s law.', steps: [`$${l} \\cdot ${W} = ${l * W}$`] }; } },
    { s: 'One more percent', make: r => { const t = r.pick([10, 20, 30, 60]), p = r.pick([.5, .6, .75, .8, .9, .95]), v = .01 * t / (1 - p) ** 2; return { q: `A random station with $t = ${t}$ minutes is ${pc(p)} busy. By about how many minutes does the total time grow with one more percentage point? Use the derivative. Two decimals.`, num: v, tol: .011, hint: '$\\frac{t}{(1 - \\rho)^2} \\cdot 0.01$', steps: [`$(1 - ${p})^2 = ${plain((1 - p) ** 2, 4)}$`, `$0.01 \\cdot ${t}/${plain((1 - p) ** 2, 4)} = ${plain(v, 2)}$`] }; } },
    { s: 'How busy may it be?', make: r => { const t = r.int(1, 12) * 5, k = r.pick([2, 2.5, 4, 5, 8, 10, 20]); return { q: `A random station needs ${t} minutes per order. The total time should be ${t * k} minutes. How busy may the station be, in percent?`, num: (1 - 1 / k) * 100, tol: .1, hint: '$t/(1 - \\rho) = W$, solve for $\\rho$.', steps: [`$1 - \\rho = ${t}/${t * k} = ${1 / k}$`, `$\\rho = ${plain((1 - 1 / k) * 100, 1)}\\%$`] }; } },
    /* Part 2: 5-8 */
    { s: 'Free minutes', make: r => { const l = r.pick([2, 3, 4, 5, 6, 10, 12]), a = 60 / l, f = r.pick([1, 2, 3, 4]); return { q: `${l} orders arrive per hour. Each needs ${a - f} minutes. How many minutes is the station free per order, on average?`, num: f, tol: .01, hint: 'Gap minus work.', steps: [`Gap: $60/${l} = ${a}$ minutes`, `$${a} - ${a - f} = ${f}$`] }; } },
    { s: 'The bound', make: r => { const a = r.int(4, 40), f = r.pick([1, 2, 4, 5]), t = Math.max(1, a - f), sa = r.int(1, 20), ss = r.int(1, 20), v = (sa * sa + ss * ss) / 2 / (a - t); return { q: `Gaps: average ${a}, standard deviation ${sa} minutes. Work: average ${t}, standard deviation ${ss}. What is Kingman's upper bound for the average wait, in minutes? Two decimals.`, num: v, tol: .011, hint: '$\\frac{\\sigma_a^2 + \\sigma_s^2}{2(a - t)}$', steps: [`$${sa * sa} + ${ss * ss} = ${sa * sa + ss * ss}$`, `$${sa * sa + ss * ss} / (2 \\cdot ${a - t}) = ${plain(v, 2)}$`] }; } },
    { s: 'The waiting formula', make: r => { const ca = r.int(0, 8) / 4, cs = r.int(1, 8) / 4, p = r.pick([.5, .75, .8, .9, .95]), t = r.pick([4, 10, 12, 20, 30, 60]), v = WQ(p, ca, cs, t); return { q: `A station is ${pc(p)} busy. $c_a^2 = ${ca}$, $c_s^2 = ${cs}$, $t = ${t}$ minutes. How long does an order wait on average? One decimal.`, num: v, tol: .06, hint: 'Variability, times utilization, times time.', steps: [`$\\frac{${ca} + ${cs}}{2} = ${(ca + cs) / 2}$`, `$\\frac{${p}}{${plain(1 - p, 2)}} = ${plain(p / (1 - p), 2)}$`, `Product with ${t}: ${plain(v, 1)}`] }; } },
    { s: 'From c to c²', make: r => { const m = r.int(2, 40), c = r.pick([.1, .2, .25, .5, .75, 1, 1.5, 2]); return { q: `A working time has the average ${m} minutes and the standard deviation ${plain(m * c, 2)}. What is $c_s^2$? Four decimals.`, num: c * c, tol: .0006, hint: 'Divide, then square.', steps: [`$c_s = ${plain(m * c, 2)}/${m} = ${c}$`, `$c_s^2 = ${plain(c * c, 4)}$`] }; } },
    /* Part 3: 9-13 */
    { s: 'Availability', make: r => { const a = r.pick([.8, .9, .95, .96, .98, .75]), m = r.int(1, 12), f = m * a / (1 - a); return { q: `A machine runs ${plain(f, 1)} hours on average between two stops. A stop takes ${m} hours. What is the availability in percent?`, num: a * 100, tol: .1, hint: 'Running time divided by both together.', steps: [`$${plain(f, 1)} / ${plain(f + m, 1)} = ${plain(a * 100, 1)}\\%$`] }; } },
    { s: 'Effective time', make: r => { const a = r.pick([.8, .9, .75, .95, .6]), t = r.int(2, 60); return { q: `The pure work takes ${t} minutes. The machine is available ${pc(a)} of the time. What is the effective time per order in minutes? Two decimals.`, num: t / a, tol: .011, hint: '$t_0/A$', steps: [`$${t}/${a} = ${plain(t / a, 2)}$`] }; } },
    { s: 'Irregular through breakdowns', make: r => { const a = r.pick([.8, .9, .95]), t = r.pick([5, 10, 20, 30]), k = r.pick([1, 2, 3, 6, 10, 20]), c0 = r.pick([.04, .1, .25]), v = c0 + 2 * a * (1 - a) * k; return { q: `Pure work ${t} minutes with $c_0^2 = ${c0}$. Availability ${pc(a)}. A repair takes ${t * k} minutes on average and is completely random ($c_r = 1$). What is $c_e^2$? Two decimals.`, num: v, tol: .006, hint: '$c_0^2 + 2A(1 - A)\\frac{m_r}{t_0}$', steps: [`$2 \\cdot ${a} \\cdot ${plain(1 - a, 2)} = ${plain(2 * a * (1 - a), 3)}$`, `$${plain(2 * a * (1 - a), 3)} \\cdot ${k} = ${plain(v - c0, 3)}$`, `$${c0} + ${plain(v - c0, 3)} = ${plain(v, 2)}$`] }; } },
    { s: 'Time with setups', make: r => { const t = r.int(4, 40), n = r.pick([2, 4, 5, 10, 20]), s = n * r.int(1, 8); return { q: `An order needs ${t} minutes. After every ${n} orders there is a setup of ${s} minutes. What is the average effective time per order?`, num: t + s / n, tol: .01, hint: 'Spread the setup over the orders.', steps: [`$${t} + ${s}/${n} = ${t + s / n}$`] }; } },
    { s: 'Variance of a setup', make: r => { const n = r.pick([2, 4, 5, 10, 20]), s = r.int(1, 12) * 10, v0 = r.pick([0, 4, 9, 16, 25]), v = v0 + s * s / n * (1 - 1 / n); return { q: `The pure work has the variance ${v0}. After every ${n} orders there is a setup of ${s} minutes. What is the variance of the effective time?`, num: v, tol: .1, hint: '$t_s^2 \\cdot \\frac{1}{N_s}\\left(1 - \\frac{1}{N_s}\\right)$', steps: [`$${s}^2 \\cdot ${1 / n} \\cdot ${plain(1 - 1 / n, 2)} = ${plain(v - v0, 1)}$`, `$${v0} + ${plain(v - v0, 1)} = ${plain(v, 1)}$`] }; } },
    /* Part 4: 14-17 */
    { s: 'Unrest that goes on', make: r => { const p = r.pick([.5, .6, .8, .9]), ca = r.int(0, 8) / 4, cs = r.int(0, 10) / 4, v = (1 - p * p) * ca + p * p * cs; return { q: `A station is ${pc(p)} busy. $c_a^2 = ${ca}$, $c_s^2 = ${cs}$. How irregular is its output, $c_d^2$? Two decimals.`, num: v, tol: .006, hint: 'Weights $1 - \\rho^2$ and $\\rho^2$.', steps: [`$\\rho^2 = ${plain(p * p, 2)}$`, `$${plain(1 - p * p, 2)} \\cdot ${ca} + ${plain(p * p, 2)} \\cdot ${cs} = ${plain(v, 2)}$`] }; } },
    { s: 'The second station', make: r => { const p = r.pick([.5, .8, .9]), c1 = r.pick([0, 1, 2, 3]), c2 = r.pick([0, .5, 1, 2]), t = r.pick([10, 20, 30]), d = (1 - p * p) + p * p * c1, v = WQ(p, d, c2, t); return { q: `Two stations, both ${pc(p)} busy with $t = ${t}$ minutes. Orders arrive completely at random. Station 1 has $c_s^2 = ${c1}$, station 2 has $c_s^2 = ${c2}$. How long is the wait at station 2? One decimal.`, num: v, tol: .11, hint: 'First $c_d^2$ of station 1. It is $c_a^2$ of station 2.', steps: [`$c_d^2 = ${plain(1 - p * p, 2)} + ${plain(p * p, 2)} \\cdot ${c1} = ${plain(d, 2)}$`, `$\\frac{${plain(d, 2)} + ${c2}}{2} \\cdot ${plain(p / (1 - p), 2)} \\cdot ${t} = ${plain(v, 1)}$`] }; } },
    { s: 'Gaps in a list', make: r => { const m = r.int(3, 12) * 2, d = r.int(1, m - 1); return { q: `The gaps between trucks are alternately ${m - d} and ${m + d} minutes. What is $c_a^2$? Three decimals.`, num: d * d / m / m, tol: .0006, hint: 'The average distance squared, divided by the average squared.', steps: [`Average ${m}, variance $${d}^2 = ${d * d}$`, `$${d * d}/${m * m} = ${plain(d * d / m / m, 3)}$`] }; } },
    { s: 'Orders in lumps', make: r => { const n = r.pick([2, 3, 4, 5, 8, 10, 20]); return { q: `A planner releases ${n} orders at once, always after the same time. So of ${n} gaps, ${n - 1} are 0 and one is long. What is $c_a^2$?`, num: n - 1, tol: .01, hint: `Take the average gap as 1. Then the long gap is ${n}.`, steps: [`Average of the squares: $${n}^2/${n} = ${n}$`, `Variance: $${n} - 1^2 = ${n - 1}$`, `$c_a^2 = ${n - 1}$`] }; } },
    /* Part 5: 18-21 */
    { s: 'Two docks, one queue', make: r => { const p = r.pick([.5, .6, .7, .75, .8, .9]), t = r.int(1, 12) * 5, v = p * p / (1 - p * p) * t; return { q: `Two docks share one queue. Each is ${pc(p)} busy, unloading takes ${t} minutes, and everything is completely random. How long does a truck wait? One decimal.`, num: v, tol: .06, hint: '$\\frac{\\rho^2}{1 - \\rho^2}\\,t$', steps: [`$\\rho^2 = ${plain(p * p, 4)}$`, `$\\frac{${plain(p * p, 4)}}{${plain(1 - p * p, 4)}} \\cdot ${t} = ${plain(v, 1)}$`] }; } },
    { s: 'What pooling saves', make: r => { const p = r.pick([.5, .6, .8, .9, .95, .75]), v = (1 - p / (1 + p)) * 100; return { q: `Two docks with separate queues get one common queue. Both are ${pc(p)} busy (random case). By how many percent does the wait fall? One decimal.`, num: v, tol: .06, hint: 'The new wait is $\\frac{\\rho}{1 + \\rho}$ of the old one.', steps: [`$${p}/${plain(1 + p, 2)} = ${plain(p / (1 + p) * 100, 1)}\\%$ are left`, `Saved: ${plain(v, 1)}%`] }; } },
    { s: 'More capacity', make: r => { const p = r.pick([.9, .95, .96]), k = r.pick([5, 10, 20, 25]), v = p / (1 + k / 100) * 100; return { q: `A station is ${pc(p)} busy. With overtime it can do ${k}% more. How busy is it then, in percent? One decimal.`, num: v, tol: .06, hint: 'Divide by the growth factor.', steps: [`$${p}/${1 + k / 100} = ${plain(v, 1)}\\%$`] }; } },
    { s: 'How calm must it become?', make: r => { const p = r.pick([.8, .9, .95]), w = r.int(1, 8); return { q: `A station is ${pc(p)} busy. The wait should be ${w} working times. How large may $V = (c_a^2 + c_s^2)/2$ be? Three decimals.`, num: w * (1 - p) / p, tol: .002, hint: '$V = w \\cdot \\frac{1 - \\rho}{\\rho}$', steps: [`$\\frac{\\rho}{1 - \\rho} = ${plain(p / (1 - p), 1)}$`, `$${w}/${plain(p / (1 - p), 1)} = ${plain(w * (1 - p) / p, 3)}$`] }; } },
    /* Part 6: 22-26 */
    { s: 'Critical WIP', make: r => { const b = r.int(2, 20), T = r.int(2, 16) / 2; return { q: `The bottleneck makes ${b} pieces per hour. The pure working time of a piece is ${T} hours. What is the critical WIP?`, num: b * T, tol: .01, hint: '$r_b \\cdot T_0$', steps: [`$${b} \\cdot ${T} = ${b * T}$`] }; } },
    { s: 'The perfect line', make: r => { const b = r.int(2, 20), T = r.int(1, 8), w = r.int(1, 2 * b * T), v = Math.min(b, w / T); return { q: `A line without variability: bottleneck ${b} per hour, pure working time ${T} hours. There are always ${w} pieces inside. How many leave per hour? Two decimals.`, num: v, tol: .006, hint: 'The smaller one of $w/T_0$ and $r_b$.', steps: [`$${w}/${T} = ${plain(w / T, 2)}$, and at most ${b}`, `Output: ${plain(v, 2)}`] }; } },
    { s: 'The random line', make: r => { const W0 = r.int(3, 20), w = r.int(2, 80), b = r.pick([1, 2, 5, 10]), v = w / (w + W0 - 1) * b; return { q: `A random line has the critical WIP ${W0} and a bottleneck of ${b} per hour. There are always ${w} pieces inside. How many leave per hour? Two decimals.`, num: v, tol: .006, hint: '$\\frac{w}{w + W_0 - 1}\\,r_b$', steps: [`$${w}/${w + W0 - 1} = ${plain(w / (w + W0 - 1), 3)}$`, `Times ${b}: ${plain(v, 2)}`] }; } },
    { s: 'Time in the line', make: r => { const W0 = r.int(3, 20), w = r.int(2, 80), b = r.pick([1, 2, 4, 5, 10]); return { q: `A random line has $W_0 = ${W0}$ and $r_b = ${b}$ per hour. There are always ${w} pieces inside. How many hours does a piece stay?`, num: (w + W0 - 1) / b, tol: .01, hint: 'Little: $w$ divided by the output.', steps: [`$T = \\frac{w + W_0 - 1}{r_b} = \\frac{${w + W0 - 1}}{${b}} = ${plain((w + W0 - 1) / b, 2)}$`] }; } },
    { s: 'How many cards?', make: r => { const W0 = r.int(3, 21), u = r.pick([.5, .8, .9, .95]), v = u * (W0 - 1) / (1 - u); return { q: `A random line with $W_0 = ${W0}$ should reach ${pc(u)} of the full output. How many cards does it need?`, num: v, tol: .1, hint: 'Solve $\\frac{w}{w + W_0 - 1} = u$ for $w$.', steps: [`$w = \\frac{u\\,(W_0 - 1)}{1 - u} = \\frac{${u} \\cdot ${W0 - 1}}{${plain(1 - u, 2)}} = ${plain(v, 1)}$`] }; } },
    /* Part 7: 27-31 */
    { s: 'A promise for one station', make: r => { const W = r.int(2, 40), [p, k] = r.pick([[90, 2.303], [95, 2.996], [99, 4.605], [80, 1.609]]); return { q: `The total time at one random station is ${W} hours on average. Which time can you promise for ${p}% of the orders? ($\\ln ${100 / (100 - p)} = ${k}$) One decimal.`, num: W * k, tol: .06, hint: 'Average times the logarithm.', steps: [`$${W} \\cdot ${k} = ${plain(W * k, 1)}$ hours`] }; } },
    { s: 'Later than promised', make: r => { const W = r.int(2, 20), k = r.pick([1, 2, 3, .5]), v = Math.exp(-k) * 100; return { q: `The total time at a random station is ${W} hours on average. You promise ${W * k} hours. Which share of the orders is late, in percent? One decimal.`, num: v, tol: .06, hint: '$e^{-x/W}$', steps: [`$e^{-${k}} = ${plain(v, 1)}\\%$`] }; } },
    { s: 'Two improvements at once', make: r => { const a = r.pick([.95, .9]), b = r.pick([.8, .75, .5]), v = r.pick([.5, .25, .4]), k = v * (b / (1 - b)) / (a / (1 - a)); return { q: `The variability falls to ${pc(v)} of the old value, and the utilization from ${pc(a)} to ${pc(b)}. The working time stays. How many percent of the old wait are left? One decimal.`, num: k * 100, tol: .06, hint: 'Compare $\\rho/(1 - \\rho)$ before and after.', steps: [`Before: ${plain(a / (1 - a), 1)}, after: ${plain(b / (1 - b), 1)}`, `$${v} \\cdot ${plain(b / (1 - b), 1)}/${plain(a / (1 - a), 1)} = ${plain(k * 100, 1)}\\%$`] }; } },
    { s: 'Money in the hall', make: r => { const n = r.int(2, 30) * 5, m = r.int(1, 9), z = r.int(1, 4) * 5; return { q: `${n} orders lie in the hall. Each contains material for ${m} million VND. How many million VND do you free if you take ${z}% of them out?`, num: n * m * z / 100, tol: .02, hint: 'Orders, times value, times share.', steps: [`$${n} \\cdot ${m} \\cdot ${z / 100} = ${plain(n * m * z / 100, 2)}$`] }; } },
    { s: 'Working time or calendar time?', make: r => { const d = r.int(1, 4), h1 = r.int(1, 4), h2 = r.int(1, 7); return { q: `A shop works from 8:00 to 16:00 without a break. An order starts ${h1} hour${h1 > 1 ? 's' : ''} before closing time and is finished ${d === 1 ? 'on the next day' : `${d} days later`} at ${8 + h2}:00. How many working hours did it take?`, num: h1 + (d - 1) * 8 + h2, tol: .01, hint: 'Count only the hours in which the shop is open.', steps: [`$${h1} + ${(d - 1) * 8} + ${h2} = ${h1 + (d - 1) * 8 + h2}$`] }; } }],
  quiz: [
    { q: 'Why does an order take ten days in a workshop, if the work takes four hours?', opts: [['It waits in front of busy stations with irregular times', 'Variability times utilization times time.'], ['The workers are slow', 'Faster hands change only the four hours.'], ['There are too few machines everywhere', 'Only the bottleneck needs capacity.']] },
    { q: 'A random station with $t = 6$ minutes is 90% busy. What is the total time in minutes?', num: 60, tol: .1, hint: '$6/0.1$', why: '60 minutes, 54 of them waiting.' },
    { q: 'What is on top of Kingman\'s bound, and what is below?', opts: [['On top the variances of gaps and work, below twice the free time per order', 'Unrest divided by air.'], ['On top the speed, below the number of workers', 'Neither appears.'], ['On top the utilization, below the variance', 'It is the other way round.']] },
    { q: '$c_a^2 = 1$, $c_s^2 = 0.5$, 80% busy, $t = 10$ minutes. How long is the average wait?', num: 30, tol: .1, hint: '$0.75 \\cdot 4 \\cdot 10$', why: '30 minutes.' },
    { q: 'Two machines have the same availability. Which one creates less waiting?', opts: [['The one with short and frequent stops', 'The length of one stop enters $c_e^2$.'], ['The one with rare and long stops', 'Everything piles up during a long stop.'], ['Both create the same', 'Only the average time is the same.']] },
    { q: '$\\rho = 0.6$, $c_a^2 = 1$, $c_s^2 = 0$. What is $c_d^2$?', num: .64, tol: .006, hint: '$(1 - 0.36) \\cdot 1$', why: 'The regular station calms the flow, but at 60% most of the unrest comes through.' },
    { q: 'Where does variability do the most harm in a line?', opts: [['At the beginning', 'It disturbs every station behind it.'], ['At the end', 'There it disturbs only one station.'], ['In the middle', 'Worse than the end, better than the beginning.']] },
    { q: 'What are the three buffers against variability?', opts: [['Stock, time, capacity', 'You will have a mixture of them, planned or not.'], ['Money, people, machines', 'These are resources.'], ['Forecast, plan, control', 'They can reduce the need for buffers, but they are no buffers.']] },
    { q: 'Two docks at 50%, one common queue, $t = 30$. How long is the wait in minutes (random case)?', num: 10, tol: .1, hint: '$\\frac{0.25}{0.75} \\cdot 30$', why: '10 minutes in place of 30.' },
    { q: 'Orders are late, so the planner releases earlier. What happens?', opts: [['More orders inside, the same output, longer times', 'Little\'s law closes the circle.'], ['Orders arrive earlier at the customer', 'The bottleneck does not work faster.'], ['Nothing', 'The hall fills up.']] },
    { q: 'A random line has $W_0 = 5$. There are 36 orders inside. Which share of the full output does it reach, in percent?', num: 90, tol: .1, hint: '$36/40$', why: '90%.' },
    { q: 'What makes a system a pull system?', opts: [['The amount of work inside is limited', 'A new order enters only when another one leaves.'], ['The use of cards', 'Cards are one way to do it.'], ['Production starts only after a customer order', 'This can still flood the shop.']] },
    { q: 'The average delivery time is 10 days. Which date do you promise?', opts: [['A date that covers, for example, 95% of the orders, clearly more than 10 days', 'The distribution decides, not the average.'], ['10 days', 'Then about half of the customers are disappointed.'], ['8 days, to put pressure on the workshop', 'Pressure does not change $\\rho$ or $c$.']] }],
  handoff: ['s7', 'You know now where variability comes from and what it costs in time. The next lesson pays for it with another buffer: safety stock.'],
  figs: {
    curve(b) { figure(b, 'Time against utilization', 'Total time at one station with one hour of work.'); let p = 95, V = 1; const say = el('<p class="say" role="status"></p>'), f = v => x => 1 + v * x / (100 - x), draw = plot(b, 280, w => { const F = frame(w, 280, [0, 100, [0, 20, 40, 60, 80, 100], 'busy', x => x + '%'], [0, 25, [0, 5, 10, 15, 20, 25], 'hours']); return F.grid + [.25, 1, 2].map(v => `<path data-k="c${v}" d="${F.curve(f(v), 0, 99.5, 300)}" fill="none" stroke="var(--${v === V ? 'teal' : 'line'})" stroke-width="${v === V ? 4 : 2}"/>`).join('') + `<path data-k="v" d="M${F.X(p)} ${F.Y(0)}V${F.Y(Math.min(25, f(V)(p)))}" stroke="var(--hot)" stroke-width="2.5" stroke-dasharray="5 4"/><circle data-k="p" cx="${F.X(p)}" cy="${F.Y(Math.min(25, f(V)(p)))}" r="8" fill="var(--hot)"/>`; }, 'Total time as a function of utilization'), go = () => { draw(); const T = f(V)(p); say.innerHTML = `${p}% busy: <b>${fmt(T, 1)} hours</b> at this station, 1 of them is work. Four stations: ${fmt(4 * T / 8, 1)} days. ${p < 99 ? `With ${p + 1}%: ${fmt(4 * f(V)(p + 1) / 8, 1)} days.` : ''}`; }; controls(b, range('Busy', { min: 10, max: 98, step: 1, value: p, show: v => v + '%' }, v => { p = v; go(); }), seg('Variability', [[.25, 'calm, 0.25'], [1, 'random, 1'], [2, 'wild, 2']], 1, v => { V = +v; go(); })); b.append(say); go(); },
    day(b) { figure(b, 'Delay by hour of the day', 'Flights from New York to Chicago, June 2013. Average minutes late on arrival.'); let sel = 18; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 260, w => { const F = frame(w, 260, [5.5, 21.5, [6, 9, 12, 15, 18, 21], 'planned start, hour'], [-20, 40, [-20, 0, 20, 40], 'minutes late']); return F.grid + HOURS.map(([h, m]) => `<rect data-k="h${h}" x="${F.X(h - .4)}" y="${Math.min(F.Y(m), F.Y(0))}" width="${F.X(h + .4) - F.X(h - .4)}" height="${Math.abs(F.Y(m) - F.Y(0))}" fill="var(--${m > 0 ? 'hot' : 'teal'})" opacity="${h === sel ? 1 : .55}"/>`).join('') + `<path d="M${F.X(5.5)} ${F.Y(0)}H${F.X(21.5)}" stroke="var(--ink)" stroke-width="1.5"/>`; }, 'Average delay per hour'), go = () => { draw(); const x = HOURS.find(v => v[0] === sel); say.innerHTML = `${sel}:00 to ${sel}:59: ${x[2]} flights, on average <b>${fmt(Math.abs(x[1]), 0)} minutes ${x[1] > 0 ? 'late' : 'early'}</b>.`; }; controls(b, range('Hour', { min: 6, max: 21, step: 1, value: sel, show: v => v + ':00' }, v => { sel = v; go(); })); b.append(say); go(); },
    stops(b) { figure(b, 'Two presses, 200 hours', 'Green: working. Red: standing still for a repair.'); let s = 10; const say = el('<p class="say" role="status"></p>'), run = (f, m, seed) => { const r = Model.rng(seed), o = []; let t = 0; while (t < 200) { const a = ex(r, f), z = ex(r, m); o.push([t + a, Math.min(200, t + a + z)]); t += a + z; } return o.filter(x => x[0] < 200); }; let D = [run(10, 1, s * 17), run(100, 10, s * 31 + 4)]; const draw = plot(b, 190, w => { const F = frame(w, 190, [0, 200, [0, 50, 100, 150, 200], 'hours'], [0, 2, [], '']); return D.map((v, i) => { const y = i ? 98 : 38; return `<text x="8" y="${y + 20}" font-size="14" fill="var(--ink)">${i ? 'B' : 'A'}</text><rect x="${F.X(0)}" y="${y}" width="${F.X(200) - F.X(0)}" height="30" fill="var(--teal)" opacity=".55"/>` + v.map(([a, z]) => `<rect x="${F.X(a).toFixed(1)}" y="${y}" width="${Math.max(1, F.X(z) - F.X(a)).toFixed(1)}" height="30" fill="var(--hot)"/>`).join(''); }).join('') + F.grid; }, 'Stops of two presses', true), go = () => { D = [run(10, 1, s * 17), run(100, 10, s * 31 + 4)]; draw(); say.innerHTML = D.map((v, i) => { const l = v.map(([a, z]) => z - a), t = l.reduce((a, c) => a + c, 0); return `Press ${i ? 'B' : 'A'}: ${v.length} stop${v.length === 1 ? '' : 's'}, ${fmt(t, 0)} hours${v.length ? `, the longest <b>${fmt(Math.max(...l), 1)} hours</b>` : ''}.`; }).join(' '); }, bt = el('<button type="button" class="go">Another 200 hours</button>'); bt.onclick = () => { s++; go(); }; controls(b, bt); b.append(say); go(); },
    line(b) { figure(b, 'Two stations in a line', 'Average wait in minutes, simulated with 60,000 orders. Both stations are 90% busy.'); let first = 'w', s = 1; const box = el('<div></div>'), say = el('<p class="say" role="status"></p>'), run = () => { const r = Model.rng(s * 71 + 9), c = first === 'w' ? [2.25, .04] : [.04, 2.25]; let a = 0, d1 = 0, d2 = 0, w1 = 0, w2 = 0; const n = 60000; for (let i = 0; i < n; i++) { a += ex(r, 60); let q = Math.max(a, d1); w1 += q - a; d1 = q + ln(r, 54, c[0]); q = Math.max(d1, d2); w2 += q - d1; d2 = q + ln(r, 54, c[1]); } return [w1 / n, w2 / n]; }, go = () => { const [x, y] = run(), n = first === 'w' ? ['irregular', 'regular'] : ['regular', 'irregular']; box.innerHTML = hbars([[`Station 1, ${n[0]}`, x, '', 'a'], [`Station 2, ${n[1]}`, y, '', 'b'], ['Together', x + y, 'hot', 'c']], 1700); say.innerHTML = `The orders wait <b>${fmt((x + y) / 60, 1)} hours</b> in total, for ${fmt(108 / 60, 1)} hours of work. ${first === 'w' ? 'The regular station has a long queue too, although it does nothing wrong.' : 'The first queue is short, and the second station gets a calm flow.'}`; }, bt = el('<button type="button" class="go">New random orders</button>'); bt.onclick = () => { s++; go(); }; controls(b, seg('First station', [['w', 'irregular'], ['c', 'regular']], 'w', v => { first = v; go(); }), bt); b.append(box, say); go(); },
    pool(b) { figure(b, 'One queue for several docks', 'Average wait in minutes. Unloading takes 30 minutes, everything is completely random.'); let p = 80; const box = el('<div></div>'), say = el('<p class="say" role="status"></p>'), go = () => { const v = [1, 2, 3, 4, 6].map(s => POOL(s, p / 100) * 30); box.innerHTML = hbars([1, 2, 3, 4, 6].map((s, i) => [s === 1 ? 'Each dock alone' : `${s} docks together`, v[i], i ? '' : 'hot', 's' + s]), Math.max(...v, 1), 0); say.innerHTML = `At ${p}% busy, two docks with one queue wait <b>${fmt(v[1], 0)}</b> minutes in place of ${fmt(v[0], 0)}. The first step brings the most.`; }; controls(b, range('Busy', { min: 40, max: 96, step: 2, value: p, show: v => v + '%' }, v => { p = v; go(); })); b.append(box, say); go(); },
    wip(b) { figure(b, 'Output and time of a line', 'Four stations with one hour each, and a fixed number of orders inside.'); let k = 20; const h = el('<div></div>'), say = el('<p class="say" role="status"></p>'), a = plot(h, 220, w => { const F = frame(w, 220, [0, 80, [0, 20, 40, 60, 80], 'orders in the shop'], [0, 1, [0, .5, 1], 'orders per hour', x => fmt(x, 1)]); return F.grid + `<path d="${F.curve(x => Math.min(1, x / 4), 0, 80, 320)}" fill="none" stroke="var(--navy)" stroke-width="2" stroke-dasharray="6 4"/><path d="${F.curve(x => x / (x + 3))}" fill="none" stroke="var(--teal)" stroke-width="4"/><circle data-k="p" cx="${F.X(k)}" cy="${F.Y(TH(k))}" r="8" fill="var(--hot)"/>`; }, 'Output against work in process'), z = plot(h, 220, w => { const F = frame(w, 220, [0, 80, [0, 20, 40, 60, 80], 'orders in the shop'], [0, 85, [0, 20, 40, 60, 80], 'hours in the shop']); return F.grid + `<path d="${F.curve(x => Math.max(4, x), 0, 80, 320)}" fill="none" stroke="var(--navy)" stroke-width="2" stroke-dasharray="6 4"/><path d="${F.curve(x => x + 3, 1)}" fill="none" stroke="var(--teal)" stroke-width="4"/><circle data-k="p" cx="${F.X(k)}" cy="${F.Y(k + 3)}" r="8" fill="var(--hot)"/>`; }, 'Time against work in process'), go = () => { a(); z(); say.innerHTML = `${k} order${k > 1 ? 's' : ''} inside: output <b>${fmt(TH(k), 2)}</b> per hour, time <b>${k + 3} hours</b>. One more order brings ${fmt((TH(k + 1) - TH(k)) * 100, 1)} percentage points and costs one more hour for all.`; }; b.append(h, legend([['Random line', 'var(--teal)'], ['Perfect line', 'var(--navy)']])); controls(b, range('Orders inside', { min: 1, max: 80, step: 1, value: k }, v => { k = v; go(); })); b.append(say); go(); }
  } };
}
