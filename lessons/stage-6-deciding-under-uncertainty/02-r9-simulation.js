/* R9: simulation. The warehouse (dock.py) is invented: 69 trucks from 5:00 to 14:00, 8 doors, 5 forklifts. The snack bar is real (grill.csv, source `tyl`). The numbers of the figures come from the same programs (100 days, seeds 0 to 99). */
{ const R = String.raw, { sum, mean } = Stat, IMP = 'import numpy as np\nimport pandas as pd\n', root = Math.sqrt,
  plain = (x, d = 0) => fmt(x, d).replace(/,/g, '').replace('−', '-'), pc = (x, d = 0) => fmt(x * 100, d) + '%',
  tab = (h, rows) => `<div class="scroll"><table>${h.some(Boolean) ? `<thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead>` : ''}<tbody>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,
  code = s => `<pre class="ex"><code>${s}</code></pre>`,
  /* 100 days of the warehouse: average minutes in the yard today, with a 9th door, with a 6th forklift, with papers in 5 minutes */
  DAYS = { now: [36.1, 38.8, 42.4, 36.0, 36.7, 39.0, 42.5, 38.9, 41.8, 37.5, 73.0, 42.2, 40.7, 41.1, 75.8, 34.4, 41.2, 34.9, 40.0, 47.4, 42.4, 38.2, 105.8, 37.5, 43.1, 36.3, 65.3, 35.2, 42.9, 53.5, 36.3, 38.7, 60.2, 45.1, 40.9, 59.0, 35.7, 39.8, 55.0, 48.6, 41.2, 36.2, 44.0, 42.9, 55.0, 42.6, 46.6, 37.2, 56.2, 57.0, 39.7, 37.2, 56.9, 39.2, 44.6, 52.5, 33.8, 50.9, 45.8, 37.2, 55.5, 51.4, 41.6, 56.5, 34.1, 47.1, 54.7, 38.4, 41.9, 49.8, 36.6, 40.8, 39.0, 41.4, 33.7, 34.9, 89.2, 50.6, 72.6, 56.9, 46.3, 62.0, 46.6, 38.9, 52.6, 43.2, 38.2, 46.1, 40.5, 43.7, 39.8, 35.8, 39.4, 42.0, 68.7, 41.6, 39.7, 41.9, 66.3, 35.2],
    door: [36.1, 38.1, 42.3, 35.9, 36.2, 38.3, 41.9, 38.7, 41.7, 37.0, 69.8, 41.0, 39.3, 41.1, 72.2, 34.4, 40.9, 34.8, 39.1, 47.3, 40.5, 37.5, 101.1, 37.5, 42.6, 36.2, 63.6, 35.2, 42.9, 51.0, 36.3, 38.5, 58.6, 42.7, 40.3, 57.8, 35.7, 39.0, 53.5, 46.5, 41.1, 36.0, 42.1, 42.9, 52.5, 41.5, 45.0, 37.2, 55.4, 55.7, 39.4, 37.1, 53.7, 38.2, 44.1, 50.5, 33.7, 50.3, 45.1, 37.1, 54.3, 51.3, 41.3, 53.8, 34.1, 46.7, 52.9, 38.2, 41.6, 48.4, 36.6, 40.2, 38.8, 41.2, 33.7, 34.9, 86.9, 50.2, 69.9, 56.4, 44.3, 60.9, 45.0, 38.3, 49.9, 42.5, 38.1, 44.7, 40.2, 43.1, 38.8, 35.8, 39.3, 41.8, 68.4, 41.2, 39.7, 41.8, 63.6, 34.8],
    fork: [34.6, 36.8, 39.6, 33.9, 34.9, 36.8, 40.3, 35.5, 39.7, 34.6, 59.2, 40.2, 36.4, 36.3, 62.2, 33.8, 38.0, 32.4, 36.7, 42.3, 37.4, 34.6, 80.7, 36.8, 38.7, 34.8, 55.4, 34.4, 39.6, 45.8, 33.6, 37.0, 47.2, 40.0, 38.3, 52.5, 33.8, 37.1, 46.5, 40.2, 37.2, 34.5, 40.1, 40.9, 46.0, 36.3, 41.9, 34.7, 49.1, 47.3, 38.0, 36.4, 50.1, 36.6, 38.0, 45.8, 33.1, 42.8, 39.5, 35.7, 45.8, 41.4, 38.7, 49.4, 33.8, 39.6, 45.4, 37.4, 38.8, 44.7, 34.8, 34.4, 37.7, 37.0, 32.8, 34.8, 68.9, 42.7, 53.3, 43.5, 37.6, 49.4, 42.5, 35.6, 45.2, 40.6, 37.0, 39.0, 38.2, 37.6, 38.2, 33.8, 36.7, 38.1, 54.7, 39.6, 38.5, 38.9, 58.7, 33.5],
    paper: [32.3, 32.5, 37.6, 31.7, 30.9, 32.7, 37.2, 34.5, 35.5, 32.7, 61.7, 34.6, 34.0, 37.2, 66.2, 29.7, 36.2, 30.8, 34.1, 42.2, 35.7, 32.6, 94.5, 32.1, 37.3, 31.1, 57.5, 30.3, 37.5, 45.2, 32.4, 33.5, 53.6, 38.4, 35.1, 52.7, 31.5, 33.1, 48.0, 41.5, 36.6, 31.0, 36.5, 37.8, 46.4, 36.2, 39.0, 32.4, 50.3, 51.4, 33.6, 31.6, 45.9, 32.8, 39.0, 43.3, 29.2, 45.2, 39.5, 31.6, 48.6, 46.6, 35.6, 48.0, 29.5, 41.9, 47.3, 32.8, 36.4, 43.2, 31.8, 35.2, 33.3, 36.5, 29.7, 30.0, 82.3, 44.7, 63.6, 51.0, 38.9, 56.0, 39.4, 33.0, 44.8, 36.5, 33.0, 39.5, 34.6, 37.0, 33.5, 31.7, 34.5, 35.7, 64.0, 35.7, 34.4, 36.4, 58.1, 29.9] },
  /* 6 doors, memoryless: 40 long runs of 3,000 trucks: mean, half of the careless 95% interval, half of the interval from 10 batches */
  LONG = [[10.8, 0.6, 3.4], [20.8, 1.0, 12.2], [16.4, 0.8, 7.8], [18.9, 0.9, 6.6], [13.3, 0.7, 5.8], [23.1, 1.2, 18.0], [18.2, 0.9, 6.2], [20.3, 1.0, 11.5], [11.8, 0.7, 4.6], [10.2, 0.6, 5.0], [17.9, 0.9, 11.0], [17.8, 0.9, 8.7], [24.0, 1.4, 17.1], [21.3, 1.0, 6.7], [17.2, 0.9, 9.0], [17.0, 0.8, 11.5], [16.6, 0.9, 6.8], [13.0, 0.7, 2.6], [13.6, 0.7, 4.9], [18.9, 0.9, 6.3], [34.9, 2.5, 47.1], [11.7, 0.7, 6.1], [16.5, 0.7, 5.7], [22.9, 1.2, 8.3], [15.7, 0.8, 8.6], [14.5, 0.8, 7.8], [18.7, 0.9, 7.6], [13.2, 0.8, 8.3], [16.4, 0.9, 8.7], [17.5, 0.9, 10.0], [27.9, 1.3, 12.8], [29.2, 1.5, 24.1], [18.9, 1.1, 14.2], [12.7, 0.7, 7.6], [15.1, 0.8, 5.7], [12.4, 0.7, 7.5], [15.4, 0.8, 9.9], [20.9, 1.0, 9.2], [15.2, 0.8, 6.1], [17.7, 0.9, 6.9]],
  /* average wait of truck 1, 11, 21, … if the day begins with an empty yard (8,000 runs) */
  WARM = [0.0, 2.0, 6.1, 8.9, 10.6, 11.6, 12.9, 13.5, 14.3, 15.1, 15.4, 16.0, 16.2, 16.5, 16.6, 16.8, 16.9, 17.1, 17.0, 17.2, 16.9, 17.0, 16.8, 17.0, 16.9, 17.1, 17.3, 17.4, 17.1, 17.2, 17.2, 17.4, 17.7, 17.7, 17.7, 17.7, 17.5, 17.6, 17.5, 17.4, 17.6, 17.4, 17.4, 17.6, 17.4, 17.5, 17.8, 18.1, 17.9, 18.0, 17.9, 17.8, 17.7, 17.6, 17.6, 17.6, 17.9, 18.0, 18.1, 18.2],
  /* the snack bar with 4 people: 600 times with new samples of 110 service times. Bars of 20 seconds from 40 on */
  INPUT = [1, 18, 69, 108, 116, 77, 76, 55, 28, 17, 9, 7, 4, 8, 2, 0, 0, 2, 0, 1, 0, 1, 0, 0], TRUE = 17.6,
  uni = r => (r.int(0, 999999) + .5) / 1e6, expo = r => -Math.log(uni(r)), lam = t => 3 + 10 * Math.exp(-((t - 9) ** 2) / 5.77),
  /* one day of the warehouse, event by event. Returns the trucks and the two queues after each event */
  playDay = (seed, doors, forks, papers) => { const r = dice(seed * 97 + 5), T = []; let t = 5; while ((t += expo(r) / 13) < 14) { const keep = uni(r) < lam(t) / 13, u = (expo(r) + expo(r) + expo(r) + expo(r)) * 6.25 / 60, w = expo(r) * papers / 60; if (keep) T.push({ t, u, w }); } const ev = T.map((x, i) => [x.t, 0, i]), Q = [], I = [], log = [[5, 0, 0]]; while (ev.length) { let k = 0; ev.forEach((e, i) => { if (e[0] < ev[k][0]) k = i; }); const [now, what, i] = ev.splice(k, 1)[0]; if (!what) Q.push(i); else if (what === 1) { forks++; ev.push([now + T[i].w, 2, i]); } else { doors++; T[i].end = now; } while (Q.length && doors) { const j = Q.shift(); doors--; T[j].door = now; I.push(j); } while (I.length && forks) { const j = I.shift(); forks--; T[j].start = now; ev.push([now + T[j].u, 1, j]); } log.push([now, Q.length, I.length]); } return { T, log }; };
Lessons.r9 = { code: 'R9', title: 'Simulation', cpim: null,
  lead: 'When there is no formula, let the day happen: truck after truck, on the computer, a thousand times. In this lesson you build a warehouse from random numbers. It will tell you which of three expensive ideas is worth its money. And then you will learn the harder half: when a simulation lies.',
  strands: ['math', 'sc', 'data', 'tech'],
  days: [
    ['Let it happen', ['three', 'throw', 'make', 'drill1'], 65, 'You will answer a question without a formula, with a number for the error, and make trucks with a rush hour.'],
    ['The clock jumps', ['clock', 'loop', 'known', 'drill2'], 70, 'You will play a queue by hand, event by event, and write the program that does the same.'],
    ['A warehouse in the computer', ['dock', 'guess', 'read', 'drill3'], 70, 'You will find a bottleneck that hides behind another queue.'],
    ['One run is one throw', ['eleven', 'interval', 'howmany', 'drill4'], 65, 'You will give every result an interval, and know how many days you must play.'],
    ['One very long run', ['cold', 'chain', 'batches', 'drill5'], 65, 'You will see a 95% interval that is right only 15% of the time, and repair it.'],
    ['Which plan is better?', ['same', 'streams', 'search', 'drill6'], 70, 'You will compare plans with the same trucks, and need 200 times fewer days.'],
    ['Does it tell the truth?', ['right', 'input', 'twin', 'letters', 'drill7'], 80, 'You will know the error that no computer can remove, and answer three letters.']],
  sections: [
    { id: 'three', lens: 'sc', title: 'Three parts, ten days each', html: R`
<p>A machine needs three parts from three suppliers, and all are ordered today. Each part takes <b>10 days</b> on average, sometimes 6, sometimes 17. When can you start to build? "In 10 days", says the plan. It sounds so clear that nobody checks it.</p>
<p>You could try to calculate it. But for this lesson, do something more childish, and let it happen, many times. The computer throws three delivery times, takes the largest one (because you need all three), and writes it down. Then it does this again, and again.</p>
<div data-fig="ready"></div>
<p>The average is not 10 days, but <b>14.3</b>, and after 10 days everything is there in only 18% of the cases. No supplier has broken a promise, because each one keeps his average. Why does the plan fail, then? The assembly does not wait for the average part, but for the <b>latest</b> one. And the latest of three is rarely early.</p>
$$E(\max(X_1, X_2, X_3)) \;&gt;\; \max(E(X_1), E(X_2), E(X_3))$$
<p>If you put averages into a plan, you do not get the average of the plan. You have met this trap before: it is the inequality of Jensen from T2, in work clothes. The more parts, the worse. For 20 parts, it is hopeless to do this in your head, and with holidays and strikes also on paper. For the computer, it is one more number in the program.</p>
<p>This is the offer of this lesson. In R8 we had beautiful formulas, and the snack bar has shown us how fast the real world leaves them. Here we give up the formula and keep the world. The question will be what we lose.</p>
<div data-run="0"></div>
<div data-ask="0"></div>` },
    { id: 'throw', lens: 'math', title: 'How exact is a throw?', html: R`
<p>The first loss is easy to see: throw again, and you get another number. This is the Monte Carlo method from T9. In 1946, the mathematician Stanislaw Ulam was ill and played solitaire. He wanted to know the chance to win, tried to calculate it, and gave up. Then he had a better idea: play a hundred games, and count. {{mul,eck}} Three years later the method had a name and a paper.</p>
<p>How much does the number shake? You know its error already, because it is the standard error of a mean (T5, T10). With $n$ throws and the standard deviation $s$ of one throw it is</p>
$$\text{error} = \frac{s}{\sqrt n}, \qquad\text{for a probability}\qquad \sqrt{\frac{p(1-p)}{n}}$$
<p>With 10,000 throws, the 14.3 days have an error of $4.9/100 = 0.05$, and the 18% an error of 0.4 points. For half the error, you need four times as many throws.</p>
<p>Now look at the formula and ask what is <b>not</b> in it. The error does not ask how complicated the inside is. Three suppliers or three hundred, with ships, strikes and holidays: always $s/\sqrt n$. This is the strength of simulation. Its weakness is hidden in the same place: the error says <b>nothing</b> about whether the inside is right. Keep this in mind until Part 7.</p>
<div data-ask="1"></div>` },
    { id: 'make', lens: 'tech', title: 'Trucks from random numbers', html: R`
<p>To let trucks come, we need trucks. In D1 you wrote your first loop. With one more command, it can play with chance. But a computer can only throw numbers $U$ between 0 and 1, all equally likely. How do you get from there to the real world? There are three ways, and each fits another situation:</p>
<ul><li><b>Backwards through the curve</b> (T6): a gap is $-\ln(1 - U)/\lambda$.</li>
<li><b>From your list:</b> you have 110 measured times? Take one of them by chance, and put it back. It needs no formula, and it keeps every strange long time.</li>
<li><b>From parts:</b> four random gaps in a row give a sum with less variation. This is the gamma distribution with shape 4, with $c^2 = \frac14$.</li></ul>
<p>And the rush hour? The rate $\lambda(t)$ changes all the time: 3 trucks an hour at night, 13 at nine o'clock. The first way needs one fixed $\lambda$. You might take the $\lambda$ of the moment, throw a gap, and jump. But at 5:00, with a small rate, the gap may be long, and you jump over the beginning of the rush without seeing it.</p>
<p>There is a beautiful trick with the name [[thinning::Make random arrivals with a changing rate: throw too many with the highest rate, and keep each one with the chance λ(t)/λmax]]. {{lws}} First throw <b>too many</b> trucks, 13 an hour, all day. Then ask each one at its time $t$: "Are you real?" It is real with the chance $\lambda(t)/13$, and the others disappear.</p>
<div data-fig="thin"></div>
<p>Why is this right? In a tiny moment $h$, a truck is thrown with the chance $13h$, and it stays with the chance $\frac{\lambda(t)}{13}$. Together this is $\lambda(t)\,h$, and that is exactly what we want, at every moment. $\blacksquare$</p>
<div data-run="1"></div>
<div data-ask="2"></div>` },
    { id: 'drill1', lens: 'math', title: 'Practice: throws', html: '<div data-drills="0-4"></div>' },
    { id: 'clock', lens: 'tech', title: 'Nothing happens between two events', html: R`
<p>We have arrivals and working times. Now the day must run. How do you play a day in the yard? You could ask in every second: "Is somebody coming? Is somebody finished?" That makes 32,400 questions for nine hours, and nearly always the answer is no.</p>
<p>The good idea is this: between two events, <b>nothing changes</b>. So nothing is lost if the clock jumps from one event to the next. What must the program know for such a jump? Only three things:</p>
<ul><li>the [[state::Everything that you must know to continue: who waits, who is served, which machines are free]]: who waits, and which doors are free,</li>
<li>a <b>clock</b>,</li>
<li>a <b>list of future events</b>, in the order of time: "8:12 truck C comes", "8:20 truck A is finished".</li></ul>
<p>Then repeat: take the first event from the list, set the clock, change the state, and write new events into the list. This is [[discrete-event simulation::The clock jumps from event to event. At each event the state changes, and new events are put on a list]]. Every large program for factories, ports and airports works like this.</p>
<div data-fig="tape"></div>
<p>Click through it slowly, and watch the list more than the trucks. When truck A comes, the door is free. So A starts at once, and <b>only now</b> we know when it will be finished. A new event is born. When B comes, the door is busy. B gets no event of its own. It just waits, until somebody else's event sets it free. This is the point that beginners get wrong: they want to know at the arrival of B when B will be finished. The program does not know it, and it does not need to know it yet.</p>
<div data-ask="3"></div>` },
    { id: 'loop', lens: 'tech', title: 'The loop', html: R`
<p>Now write it. The list must always give the earliest event, although new ones come in at any place. If you sort it each time, a long day becomes slow. In Python, the list of events is a [[heap::A list that gives you its smallest element at once, also while new elements come in]]. You push events in any order, and it always gives you the earliest one.</p>
${code(`events = [(time, what, who), ...]
heapq.heapify(events)
while events:
    now, what, who = heapq.heappop(events)      # the clock jumps
    if what == "arrive":  ...                   # change the state
    else:                 ...                   # a door is free again
    while queue and free:                       # start all work that can start now
        ...
        heapq.heappush(events, (now + work, "done", who))`)}
<p>Look at the last three lines. After <b>every</b> event, they ask the same question: "Can somebody start now?" Beginners write this check in two places, once for arrivals and once for departures, and forget one of them when they change something. So write it only once, after the event.</p>
<p>You see that the program is short. It has no formula, no $\rho$ and no Erlang. It only says what happens. All that we know about queues will come out of it by itself, and this is a reason to trust it, and a reason to test it.</p>
<div data-run="2"></div>
<div data-ask="4"></div>` },
    { id: 'known', lens: 'data', title: 'First test it where you know the answer', html: R`
<p>Your program prints a number. Is it right? The worst answer is: "It looks reasonable." A wrong simulation has no error message. It prints a wait of 12 minutes as calmly as one of 17.6. So before you use it for the unknown, use it for something known. There are three tests, in this order:</p>
<ol><li><b>By hand.</b> Five trucks with simple numbers, as in the picture. Print every event, and compare.</li>
<li><b>Against a formula.</b> Make the arrivals and the work memoryless, and set 6 doors. R8 says 17.6 minutes. If your program says 12, the program is wrong, not Erlang.</li>
<li><b>At the edge.</b> With 100 doors, nobody may wait. With no trucks, nothing may happen. If the work takes twice as long, the wait must grow.</li></ol>
<p>And one check that is always free: Little's law. We have proved in R8 that it needs no assumptions, so your invented world must obey it, too. Measure $L$, $\lambda$ and $W$ on their own. If $L \ne \lambda W$, trucks have got lost in your program.</p>
<p>This has the name [[verification::Does the program do what you wanted it to do?]]. It says that you have built the model right. It does <b>not</b> say that you have built the right model, because this is another question, for Part 7.</p>
<div data-ask="5"></div>` },
    { id: 'drill2', lens: 'tech', title: 'Practice: play it by hand', html: '<div data-drills="5-9"></div>' },
    { id: 'dock', lens: 'sc', title: 'The warehouse', html: R`
<p>Until now we have only repeated R8 with more work. Now build something that no formula of R8 can do. (The warehouse is invented.) From 5:00 to 14:00, about 69 trucks come, most of them around 9:00. Each truck needs</p>
<ol><li>one of <b>8 doors</b>,</li>
<li>then one of <b>5 forklifts</b>, for 25 minutes on average,</li>
<li>then <b>papers</b>, 10 minutes. The forklift is free again, but the truck still stands at the door.</li></ol>
<p>Two things here are too much for the formulas. The rate changes all the time. And a truck holds <b>one</b> resource while it waits for another one. The door is blocked, although nobody is working there. Jackson could calculate each station alone, because a truck had left the first one when it came to the second. Here it is at two places at the same time.</p>
<div data-fig="day"></div>
<p>Play some days. Some are quiet, some are terrible, and nobody has done anything wrong. In the program <code>dock.py</code> the whole day is about 30 lines. It is the loop that you have written, with two queues in place of one.</p>
<div data-ask="6"></div>` },
    { id: 'guess', lens: 'sc', title: 'The queue in the wrong place', html: R`
<p>Now use it for a decision, and look at 1,000 days. On average, a truck stays 46 minutes. It waits <b>8 minutes for a door</b>, and only <b>3 for a forklift</b>. Three people have an idea, but there is money for only one of them:</p>
<ul><li>The manager of the yard: "They wait for doors. We need a <b>9th door</b>!"</li>
<li>The team leader: "I need a <b>6th forklift</b>."</li>
<li>The office: "We could do the <b>papers</b> in 5 minutes, with a tablet at the door."</li></ul>
<p>Decide before you read on, and write down your reason! Everybody can see where the queue is.</p>
${tab(['Plan', 'Minutes in the yard', 'Waiting for a door', 'Waiting for a forklift'], [['Today', '46.2', '8.3', '2.9'], ['9th door', '45.4', '6.0', '4.3'], ['6th forklift', '40.8', '5.1', '0.7'], ['Papers in 5 minutes', '<b>40.1</b>', '5.9', '4.2']])}
<p>The door helps by less than one minute. How can this be? Look at the other two columns. The wait for a door has become shorter by 2.3 minutes, and the wait for a forklift longer by 1.4. The queue has only moved from the street to the door. The doors are full <b>because</b> trucks stand there and wait for a forklift or for papers. The long queue was at the doors, but its cause was somewhere else.</p>
<p>In S13 we said: the bottleneck is where the work piles up. Now you can see when this is wrong: when one resource holds another one. Then follow the question "What is it waiting <b>for</b>?" until you find somebody who really works.</p>
<p>And notice which idea wins. It is the one that nobody shouted about, and it needs no driver and no wall.</p>
<div data-run="3"></div>
<div data-ask="7"></div>` },
    { id: 'read', lens: 'data', title: 'What do you measure?', html: R`
<p>We have looked at "minutes in the yard", because it was the first number in the table. But was it the right one? A simulation can measure everything, so you must decide <b>before</b> you start what matters.</p>
<p>Two kinds of averages are often confused. An average <b>over trucks</b> asks: how long did they wait? Every truck counts once. An average <b>over time</b> asks: how many forklifts were busy? Every minute counts once. Here you must weight each value with how long it lasted, as with the area of R8.</p>
<p>And averages are not enough. Here are three questions that people really ask. How many trucks stay longer than 90 minutes? It is <b>6%</b>. When can the people go home? The last truck leaves at 14:23 on average, but on 9 of 100 days, it is after 15:00. And how bad is a bad day? In 100 days, the worst average is over 100 minutes.</p>
<p>No formula gives you the second and the third one. This is why simulation has not died, although there are so many beautiful formulas.</p>
<div data-ask="8"></div>` },
    { id: 'drill3', lens: 'data', title: 'Practice: read a simulation', html: '<div data-drills="10-14"></div>' },
    { id: 'eleven', lens: 'data', title: 'Day 11', html: R`
<p>All these numbers came from 1,000 days. What if you are less patient? You have programmed the warehouse and play ten days. The average minutes in the yard:</p>
${code('36.1   38.8   42.4   36.0   36.7   39.0   42.5   38.9   41.8   37.5')}
<p>This looks wonderful, because it is so regular. The mean is 39.0, so you write "39 minutes" on the slide. Just for fun, you play one more day, and it gives <b>73.0 minutes.</b></p>
<p>You look for the mistake in the program. There is none. On day 11, 81 trucks came in place of 69, many of them close together, and the queue exploded. A queue near its limit is like this: many quiet days, and a few terrible ones. The truth, over 2,000 days, is 46 minutes. Ten days did not contain any bad day, and so they told a nice story.</p>
<p class="key">One run of a simulation is one throw of a die. Nobody would throw a die once and write "3.0" on a slide.</p>
<div data-ask="9"></div>` },
    { id: 'interval', lens: 'math', title: 'Every result needs an interval', html: R`
<p>So how do you write it honestly? Here you have a luxury that no scientist in a laboratory has, because you can repeat the day as often as you like, each time with new random numbers. Each day gives <b>one</b> number $Y_i$. The days are independent, so everything from T10 is allowed:</p>
$$\bar Y \;\pm\; t_{n-1} \cdot \frac{s}{\sqrt n}$$
<p>You may object: "But inside a day, the trucks depend on each other. T10 did not allow that." This is true, but it does not matter, because we do not count trucks. The day is the unit. It is one throw, however complicated its inside is. This way has the name [[replications::Independent repetitions of the same simulation with new random numbers. Each one gives one number]].</p>
<div data-fig="runs"></div>
<p>Move the slider. With 10 days, the interval is narrow, and <b>it does not contain the truth</b>. After day 11, it jumps, and becomes honest. This is the weak point of small samples from a skewed distribution: if the bad days are missing, you do not only miss the mean, you also believe that you are exact. With 10 days, the "95%" are really about 91%. With 100 days, all is well.</p>
<div data-run="4"></div>
<div data-ask="10"></div>` },
    { id: 'howmany', lens: 'math', title: 'How many days?', html: R`
<p>Then why not always take a million days? A large model may need a minute for each one, so ask how many you need. First play 50 days, to learn $s$. Here $s = 11$ minutes. You want to be exact to $\varepsilon = 1$ minute. Solve the interval for $n$:</p>
$$n = \left(\frac{1.96\,s}{\varepsilon}\right)^2 = \left(\frac{1.96 \cdot 11}{1}\right)^2 = 465 \text{ days}$$
<p>It takes the computer one second. In a real warehouse, it would take two years.</p>
<p>This was for a mean. <b>Rare events</b> need much more. You have played 100 days, and never did more than 24 trucks wait for a door. Are 25 impossible? You cannot make an interval, because you have seen nothing. But you can turn the question round. If the chance was $p$ per day, you would see nothing in 100 days with the chance $(1-p)^{100}$, and this is 5% for $p = 0.03$. So all you can say is that it probably happens on less than 3 in 100 days. The rule of thumb is</p>
$$\text{nothing seen in } n \text{ days} \quad\Rightarrow\quad p &lt; \frac 3n \text{ (with 95\% confidence)}$$
<p>And indeed: in 1,000 days, it happens on three of them. "It never happened in our simulation" is a sentence about the length of your simulation. For a statement about something that comes once in ten years, 100 days are worth nothing.</p>
<div data-ask="11"></div>` },
    { id: 'drill4', lens: 'math', title: 'Practice: intervals', html: '<div data-drills="15-19"></div>' },
    { id: 'cold', lens: 'math', title: 'The empty beginning', html: R`
<p>The warehouse closes in the evening. A new day begins with an empty yard, in reality and in the program. But a port or a call center never closes. There you want to know the wait in the <b>long run</b>. And your simulation begins with an empty yard, which the real port never has. How long does this lie stay in the numbers?</p>
<div data-fig="warm"></div>
<p>This is the dock of R8 with 6 doors, memoryless, where we know the truth: 17.6 minutes. The first truck never waits. Truck 100 waits 15 minutes on average. Only after about 400 trucks has the system forgotten its empty beginning. If you take the average of the first 100 trucks, you find 10 minutes. The result is too nice, and more repetitions do not help. They only make the wrong number more exact.</p>
<p>The remedy is to throw away the beginning. This part is called the [[warm-up::The first part of a simulation, in which the empty beginning still has an effect. It is not counted]]. How long is it? Play many runs, draw the average of the first, second, third … truck, and look where the curve becomes flat. And if a system has a real beginning, such as our warehouse at 5:00, then keep it, because there the empty yard is a part of the truth.</p>
<div data-run="5"></div>
<div data-ask="12"></div>` },
    { id: 'chain', lens: 'math', title: 'Neighbors tell the same story', html: R`
<p>If each repetition needs its own warm-up, one very long run seems so comfortable. You play 3,000 trucks, and the beginning is thrown away only once. Take their mean and their standard deviation, $s/\sqrt{3000}$, and you have an interval of ±0.9 minutes, which looks very exact. Now test this method. Do it 300 times, and count how often the interval contains the truth. It should be 95%, but it is <b>15%</b>.</p>
<p>What went wrong? The formula with $\sqrt n$ believes in $n$ independent facts. If truck 500 waits long, truck 501 waits long, too, because it stands behind it in the same queue. The correlation between neighbors is 0.98. After 100 trucks it is still 0.2. So the second truck tells you almost nothing new. 3,000 trucks in one queue know only as much as about <b>20 independent</b> ones.</p>
<p>Can we say how much is lost? If each value depends on the one before with the correlation $\varphi$, and this fades like $\varphi, \varphi^2, \varphi^3, \dots$ (K5), the sum of all covariances is a geometric series, and one finds for large $n$:</p>
$$\text{Var}(\bar X) \approx \frac{\sigma^2}{n} \cdot \frac{1 + \varphi}{1 - \varphi} \qquad\Rightarrow\qquad n_{\text{eff}} = n\,\frac{1 - \varphi}{1 + \varphi}$$
<p>Read the factor at its ends. With $\varphi = 0$ it is 1, and we are back in T10: every truck is a new fact. The nearer $\varphi$ is to 1, the fewer facts are left, whatever the number of trucks. So "3,000 observations" says nothing, as long as you do not know how much they talk to each other. It is the warning of K8 about 20 years of one country.</p>
<p>With $\varphi = 0.98$, the factor is 99. You need 99 times more trucks than you think. (In a queue, it fades even more slowly, so it is worse.)</p>
<div data-ask="13"></div>` },
    { id: 'batches', lens: 'data', title: 'Cut the long run into pieces', html: R`
<p>Must we play 100 separate runs, and throw away the warm-up each time? There is a thrifty way. If neighbors are the problem, make the units so long that only their edges are neighbors. Take one long run, throw the beginning away once, and cut the rest into 10 long pieces, the [[batches::Long pieces of one simulation run. Their means are nearly independent, so you can make an interval from them]]. Each piece gives one mean. If the pieces are long enough, they know almost nothing about each other. Then use the interval of T10 with these 10 numbers.</p>
<div data-fig="cover"></div>
<p>The intervals become ten times as wide, and suddenly most of them are right. (Not quite 95%, because 300 trucks per piece are still a little short.) Which of the two pictures would you rather show to your boss? The narrow one looks better, and it is wrong 33 times out of 40.</p>
<p>Richard Conway described these problems, the beginning, the length and the comparison, already in 1963, when a run took a night. {{cnw}} They are the same today, and only the wrong intervals are faster.</p>
<div data-run="6"></div>
<div data-ask="14"></div>` },
    { id: 'drill5', lens: 'math', title: 'Practice: long runs', html: '<div data-drills="20-23"></div>' },
    { id: 'same', lens: 'math', title: 'The same trucks for both plans', html: R`
<p>Most people do not want to know how long a truck waits. They want to know which plan is better. Is the 9th door worth its money? You play 100 days with 8 doors and 100 days with 9. The means differ by 0.9 minutes, but each has an error of more than 1. You see nothing. By the formula, you would need many thousands of days.</p>
<p>Now comes a simple idea. Play <b>the same days</b> with both plans, with the same trucks, at the same time, with the same pallets. On day 11, both plans have a terrible day. Look only at the difference. The bad luck is in both, so it cancels:</p>
$$\text{Var}(X - Y) = \text{Var}(X) + \text{Var}(Y) - 2\,\text{Cov}(X, Y)$$
<p>With separate days, the covariance is 0. With the same days, it is large, and it is <b>subtracted</b>. This has the name [[common random numbers::Compare two plans with the same random numbers, so that luck is the same for both and cancels in the difference]]. {{gly}}</p>
<p>First compare the plans with other days. Then use the same days, and look at the width of the band. Nothing has changed in the warehouse, but the question has become sharper.</p>
<div data-fig="same"></div>
<p>For the door, the standard deviation of the difference falls from 15.1 to 1.0 minutes. The variance falls by a factor of 230. You need <b>230 times fewer days</b> for the same exactness, and it costs one line of code. (For the forklift, the factor is only 9. It changes more, so the two worlds are less alike.)</p>
<p>It is the paired test from T11, and in real life you can almost never have it. In K8, the other world was gone for ever. Nobody can live the same day twice. A simulation can.</p>
<div data-run="7"></div>
<div data-ask="15"></div>` },
    { id: 'streams', lens: 'tech', title: 'One tap for each kind of luck', html: R`
<p>It is easy to do this wrong. You set the same seed for both plans, and think you are safe. But the program draws one random number after the other: gap, work, gap, work, … With 9 doors, a truck starts earlier, and so its working time is drawn <b>before</b> another gap. From this moment on, all numbers are in the wrong place. Same seed, but different trucks! And nothing warns you. Your difference is only as shaky as before.</p>
<p>The cure: give each kind of luck its own tap.</p>
${code(`arrivals  = np.random.default_rng([seed, 0])
unloading = np.random.default_rng([seed, 1])
papers    = np.random.default_rng([seed, 2])`)}
<p>And fix the pallets of a truck when it is <b>born</b>, not when it comes to the forklift. Then truck 17 has the same load in every plan, whatever happens around it. This is how <code>dock.py</code> does it.</p>
<p>The seed has another use, known from D6: write it down, and everybody can repeat your result to the last digit. A simulation without a seed is an anecdote.</p>
<div data-ask="16"></div>` },
    { id: 'search', lens: 'sc', title: 'Search among many plans', html: R`
<p>We have compared two plans. Now put money on everything, and search. One door costs 40 euros an hour, a forklift with its driver 35, an hour of a truck in the yard 60. Which mixture is the cheapest for a day of 9 hours? Play all 20 plans from 6 to 10 doors and 4 to 7 forklifts, with the same days.</p>
${tab(['Doors', '4 forklifts', '5', '6', '7'], [[6, '8,414', '7,829', '7,968', '8,283'], [7, '8,418', '<b>7,574</b>', '<b>7,572</b>', '7,832'], ['8 (today)', '8,692', '7,710', '7,627', '7,835'], [9, '9,038', '8,004', '7,871', '8,050'], [10, '9,396', '8,349', '8,191', '8,355']])}
<p>(Euros per day, mean of 1,000 days.) The best plans have <b>one door less</b> than today. The manager of the yard wanted one more.</p>
<p>Two warnings, and you know both. Whoever looks for the best of many noisy numbers finds the luckiest one. With only 10 days, this search says "6 doors", a plan that is 250 euros too expensive, because no terrible day was among the ten. So play the winner again, with <b>new</b> days, before you announce its number (K2, K8). And look at the neighbors: 5 or 6 forklifts are equal here. Then other things may decide: with 6, a terrible day is less terrible.</p>
<div data-run="8"></div>
<div data-ask="17"></div>` },
    { id: 'drill6', lens: 'sc', title: 'Practice: compare plans', html: '<div data-drills="24-27"></div>' },
    { id: 'right', lens: 'data', title: 'The right model?', html: R`
<p>Your program has no mistakes, and you have played 10,000 days. The interval is ±0.2 minutes. Is the result true? Remember what the error in Part 1 did not ask. The result is true only if the real warehouse works like your model. Do drivers really go to the first free door? Does a forklift never break down? Do two trucks of the same company never come together?</p>
<p>This question is called [[validation::Is the model good enough for its purpose? Compare it with reality]]. Robert Sargent, who has written about it for decades, adds one thing that people forget: a model is not "valid" in general. It is good enough <b>for a certain question</b>. {{sgt}} A model without breakdowns may be good enough to compare two layouts, and useless to promise a time.</p>
<p>How do you test it? <b>Show it to people who work there.</b> Let them watch some days, and ask what looks wrong. They find in ten minutes what you do not find in ten days. <b>Feed it with the past.</b> Give it the real arrivals of March, and compare its waits with the real waits of March. And if you want to be strict, <b>show real and simulated days mixed</b>. If the team leader can tell which is which, ask him how. His answer is the next thing that you build in.</p>
<p>And if there is no data about the waits, as at our snack bar? Then say so. A simulation that was never compared with reality is an opinion with decimals.</p>
<div data-ask="18"></div>` },
    { id: 'input', lens: 'data', title: 'The error that no computer removes', html: R`
<p>Suppose now that the program is right, and also the model. There is still a hole. Go back to the real snack bar of R8, with four people at the counter. We played 400 days and got 140 seconds of waiting, ±2, which is a very exact number.</p>
<p>But where did the service times come from? They came from <b>110 measured customers</b>. If the students had measured 110 others, the mean would perhaps be 57 or 63 seconds in place of 60. Does this matter? Take the bootstrap of T10: draw a new sample of 110 from the 110, play the days again, and repeat this 600 times. How wide will the result be? Write down a guess before you press the second button.</p>
<div data-fig="input"></div>
<p>The result is between <b>78 and 299 seconds</b>. The "±2" was a joke. The queue is so near its limit at lunch that 10% more service time doubles the wait. And no computer in the world can help. More days make the violet line thinner, but not the red mountain. Only one thing helps: go there with a stopwatch, and measure 1,000 customers more.</p>
<p>This is called input uncertainty, and it is easy to forget, because the program never mentions it. Russell Barton and his colleagues have shown that intervals which should be right in 90% of the cases can be right in 20%, even with 500 measured values. {{brt}}</p>
<div data-run="9"></div>
<div data-ask="19"></div>` },
    { id: 'twin', lens: 'tech', title: 'Digital twins', html: R`
<p>You can now read a brochure. "We have a digital twin of our warehouse", it says. What does it mean? A review of the literature orders the words by one question: <b>who carries the data?</b> {{krz}}</p>
${tab(['Name', 'From the warehouse to the model', 'From the model to the warehouse'], [['Digital model', 'by hand', 'by hand'], ['Digital shadow', 'automatically', 'by hand'], ['Digital twin', 'automatically', 'automatically']])}
<p>What you have built is a digital <b>model</b>. If the scanners of the warehouse tell it every arriving truck, it becomes a <b>shadow</b>. At 9:30 it knows that 7 trucks wait. It starts from this state, plays the rest of the day 200 times, and says: "With 80%, the last truck leaves after 15:00. Call two more people." If it calls them itself, it is a <b>twin</b>. The same review found that most papers about "digital twins" describe models or shadows.</p>
<p>Notice that the inside is the same in all three. The loop with the heap does not become wiser by a new name, and all questions of this part stay open. So do not ask a seller for the colorful 3D picture. Ask how often the data comes in, and what the system decides on its own. And above all: <b>who has compared its forecasts with what really happened?</b></p>
<div data-ask="20"></div>` },
    { id: 'letters', lens: 'sc', title: 'Three letters', html: R`
<p>Three letters. One of the writers trusts his eyes too much, and two trust a number too much.</p>
<p>The manager of the yard writes: "Every morning I see trucks in front of full doors, so I need a ninth door. Why does your computer say no?"</p>
<div data-essay="0"></div>
<p>A young colleague sends his result: "I have simulated 5,000 trucks in one run. The average wait is 12.31 minutes, with a 95% interval from 12.05 to 12.57."</p>
<div data-essay="1"></div>
<p>The director has seen your simulation and is enthusiastic: "So we know now that it will be 40.8 minutes with a sixth forklift. I will promise 41 minutes to our customers."</p>
<div data-essay="2"></div>` },
    { id: 'drill7', lens: 'data', title: 'Practice: trust', html: '<div data-drills="28-31"></div>' }],
  mine: [[R`Explain it`, R`Explain why three parts that each take 10 days on average are not all there after 10 days on average. Use three friends who want to leave together.`], [R`Use it`, R`Plan a morning with four steps that can take longer than expected. Give each step three possible times, throw a die for each, and play ten mornings. When do you have to get up, if you may be late only once in ten?`], [R`Doubt it`, R`Somebody shows a result of a simulation with the interval ±0.2. Which question about the random days, and which question about the input data, does this interval not answer?`]],
  asks: [
    { q: 'Five trucks leave together, as soon as the last one is loaded. Each needs 30 minutes on average. When do they leave, on average?', opts: [['After more than 30 minutes', 'They wait for the slowest of five.'], ['After 30 minutes', 'This is the time of an average truck, not of the last one.'], ['After 150 minutes', 'Only if they are loaded one after the other.']] },
    { q: 'You want one more correct digit. How many more throws do you need?', opts: [['100 times as many', 'Ten times more exact, and the root of 100 is 10.'], ['10 times as many', 'This gives only a factor of 3.2.'], ['Twice as many', 'This makes the error 30% smaller.']] },
    { q: 'You make 13 trucks per hour and keep each one with the chance λ(t)/13. At 5:30, λ is 4.2. What happens there?', opts: [['About two of three thrown trucks disappear', 'Kept: 4.2/13 = 32%.'], ['All trucks are kept', 'Only where λ(t) reaches 13.'], ['The trucks are moved to a later time', 'Nobody is moved. They are kept or thrown away.']] },
    { q: 'Truck B arrives while the only door is busy. Which new event does it put on the list?', opts: [['None. It joins the queue', 'Nobody knows yet when it will be finished. The end of truck A will start it.'], ['"B is finished", at its arrival plus its work', 'It has not even started.'], ['"B starts", after the average wait', 'Averages have no place in an event list.']] },
    { q: 'Why does the program ask "Can somebody start now?" after every event, and not only after a departure?', opts: [['A truck that arrives at a free door must start, too', 'One check for all cases, and nothing is forgotten.'], ['To make the program slower and safer', 'It costs almost no time.'], ['Because the heap needs it', 'The heap only sorts events.']] },
    { q: 'Your program gives the right wait for memoryless arrivals and work. What do you know now?', opts: [['That the program does what you wanted, at least in this case', 'It is verified. If the real dock is memoryless is another question.'], ['That the model fits the real warehouse', 'You have compared it with a formula, not with a warehouse.'], ['Nothing', 'You know that the loop, the queue and the clock work.']] },
    { q: 'Why can we not calculate this warehouse with a Jackson network?', opts: [['A truck keeps its door while it waits for a forklift', 'In a network, it would leave the first station before it comes to the second one.'], ['There are too many trucks', 'The number does not matter for formulas.'], ['It has two stations', 'Networks can have many.']] },
    { q: 'All doors are full, and trucks wait in the street. Which question do you ask first?', opts: [['What are the trucks at the doors waiting for?', 'If they wait for something else, a door is not the bottleneck.'], ['How much does another door cost?', 'Perhaps it only moves the queue to another place.'], ['Who is responsible for the doors?', 'It does not shorten the queue.']] },
    { q: 'For 60 minutes, 2 trucks wait. Then, for 20 minutes, 8 trucks wait. What is the average queue over the time?', opts: [['3.5', '(60 · 2 + 20 · 8)/80. Long states count more.'], ['5', 'You have ignored how long each state lasted.'], ['10', 'You have added them.']] },
    { q: 'Nine of ten simulated days are quiet, and one is terrible. What do you do with the terrible one?', opts: [['Keep it. It belongs to the answer', 'The mean of the truth contains the bad days, too.'], ['Leave it out as an outlier', 'Then you calculate a world without bad luck.'], ['Play again until all days are quiet', 'This is how nice stories are made.']] },
    { q: 'What is one independent value, if you play 100 days with 69 trucks each?', opts: [['The average of one day', 'The days do not know each other. The trucks of one day do.'], ['The time of one truck', 'Trucks of the same day stand in the same queue.'], ['The whole simulation', 'Then you would have only one value and no error at all.']] },
    { q: 'In 300 simulated days, the yard was never flooded. What can you promise?', opts: [['Probably less than one day in 100', '3/300 = 1%.'], ['It will never happen', 'You have only not seen it.'], ['Less than one day in 300', 'If the chance were 1/300, you would see nothing in 37% of all tries.']] },
    { q: 'For which system should you <b>not</b> throw away the beginning?', opts: [['A shop that opens at 8:00 with no customers', 'The empty shop is real, every morning.'], ['A port that works day and night', 'It is never empty, so the empty start is false.'], ['A telephone center that is always open', 'There the beginning is an invention of your program.']] },
    { q: 'Neighboring values have the correlation 0.5. How many independent values are 3,000 of them worth?', opts: [['About 1,000', '3,000 · 0.5/1.5.'], ['1,500', 'You multiplied by 0.5 only.'], ['3,000', 'Only if they were independent.']] },
    { q: 'Why not cut 3,000 trucks into 300 batches of 10?', opts: [['Batches of 10 trucks still depend on each other', 'The interval would be too narrow again.'], ['300 numbers are too many for a formula', 'A computer does not mind.'], ['Each batch must have exactly 300 trucks', 'It must only be long, compared with the memory of the queue.']] },
    { q: 'With the same days, the difference has a small spread. Why?', opts: [['Good and bad days are the same for both plans and cancel', 'Their covariance is large, and it is subtracted.'], ['There are more trucks', 'The number is the same.'], ['Both plans have the same mean', 'Then there would be nothing to find.']] },
    { q: 'Two plans use the same seed and one common stream of random numbers. What can go wrong?', opts: [['The plans use the numbers in a different order, so truck 17 has another load', 'Give each kind of luck its own stream.'], ['The results become exactly equal', 'The plans are different, so the results are, too.'], ['Nothing, the seed is the same', 'The same numbers, but for other purposes.']] },
    { q: 'You tested 20 plans with 10 days each. The best one costs 6,752 euros. What do you do next?', opts: [['Play it again with many new days', 'It was chosen because it was low. A part of this was luck.'], ['Report 6,752 euros', 'The true value is more than 1,000 euros higher.'], ['Test 20 more plans', 'Then the lucky one will be even luckier.']] },
    { q: 'Which sentence about a model is a good one?', opts: [['"It is good enough to compare numbers of forklifts, but not to plan single trucks"', 'Validity belongs to a question.'], ['"It is valid"', 'For what?'], ['"It is exact to two decimals"', 'This is about the number of days, not about the truth.']] },
    { q: 'The interval from 10,000 simulated days is very narrow, but the service times come from 50 measurements. What helps most?', opts: [['Measure more service times', 'The error comes from the input.'], ['Play 100,000 days', 'You would only repeat the same 50 numbers more often.'], ['Use a better random generator', 'It is not the problem.']] },
    { q: 'A system gets the scanner data every minute and shows a forecast. The team leader decides what to do. What is it?', opts: [['A digital shadow', 'Data comes in automatically, but goes back by hand.'], ['A digital twin', 'It would have to act on the warehouse itself.'], ['A digital model', 'Then somebody would have to type in the data.']] }],
  essays: [
    { q: 'Answer the manager in five to seven sentences, without the word "simulation" if you can. Explain why the queue at the doors does not mean that doors are missing.', min: 70, answer: 'You are right, the trucks wait in front of the doors, 8 minutes on average. But please look at what happens behind the doors. There, trucks stand and wait for a forklift, or for their papers, and nobody is working on them. They hold the door like a guest who has finished his meal, but waits for the bill. With a ninth door, we would only have one more place to wait: the trucks would be away less than one minute earlier. A sixth forklift saves more than 5 minutes per truck, and papers in 5 minutes save 6, because both set doors free again. So I propose to start with the tablet for the papers. Let us try it for two weeks, and count every morning at 9 o’clock how many trucks at the doors are really being unloaded.', points: ['You take what he sees seriously', 'You explain that trucks hold a door while they wait', 'All three plans are compared with numbers', 'You propose a small test in reality'] },
    { q: 'What is wrong with the interval of your colleague? Tell him in a friendly way, and say exactly what he should do.', min: 60, answer: 'Your program works, and the mean is a good start. But the interval is much too narrow. The trucks of one run are not independent: if one waits long, the next one waits long, too. So 5,000 trucks know much less than 5,000 independent ones, perhaps as much as 30. Please also check if the first trucks are in your mean, because the yard was empty at the beginning. Two ways help. Either throw away the first 500 trucks, cut the rest into 10 equal pieces, and make an interval from the 10 means with t = 2.26. Or play 100 separate runs with different seeds, and use one mean per run. The interval will be perhaps ten times as wide, but then it is true.', points: ['Neighbors are correlated', 'The empty beginning is mentioned', 'A concrete recipe: batches or separate runs, with the right t', 'The tone is friendly, and the good part is named'] },
    { q: 'Write to the director: what may he promise, and what not? Name at least three things that the number 40.8 does not contain.', min: 70, answer: 'I am glad that you like the result. But 40.8 minutes is an average over many days, and not a promise for one truck. On a bad day, the average can be 60 or 80 minutes, also with six forklifts. And the number is only as good as what we have put in: the arrivals, the 25 minutes of unloading, the 10 minutes for papers. If the unloading takes a little longer than we think, the wait grows much more than a little. There are no broken forklifts and no sick drivers in it yet. What you can trust more is the comparison: the sixth forklift helps much more than a ninth door. For customers, I would promise something about the bad cases, for example "nine of ten trucks leave within 75 minutes", but only after we have compared the model with the real times of one month.', points: ['An average is not a promise for one truck or one day', 'The input numbers have errors, too', 'Something that is missing in the model', 'Comparisons are safer than single numbers', 'You offer a better promise and a test'] }],
  runs: [
    { task: 'Three parts from three suppliers, each 10 days on average. Throw 100,000 deliveries. When is everything there, on average? With which chance after 10 days? And which day can you promise with 90%?', start: IMP + R`rng = np.random.default_rng(1)
n = 100_000
days = rng.gamma(4, 10 / 4, (n, 3))                 # one row for each try, one column for each supplier
ready =         

mean, error = ready.mean(),                
print(f"each part: {days.mean():.2f} days, all three: {mean:.2f} days, error {error:.3f}")
p = (ready <= 10).mean()
print(f"everything there after 10 days: {p:.1%}, error {np.sqrt(p * (1 - p) / n):.2%}")
print(f"with 90% confidence: day {np.quantile(ready, 0.9):.1f}")
for k in (2, 5, 20):
    print(f"{k:2d} parts: {rng.gamma(4, 2.5, (n, k)).max(axis=1).mean():.1f} days")`, check: R`
assert abs(mean - 14.32) < .1 and abs(error - .01536) < .001, "The latest part of each row, and s / sqrt(n)"`, hint: '<code>days.max(axis=1)</code> and <code>ready.std(ddof=1) / np.sqrt(n)</code>', answer: IMP + R`rng = np.random.default_rng(1)
n = 100_000
days = rng.gamma(4, 10 / 4, (n, 3))                 # one row for each try, one column for each supplier
ready = days.max(axis=1)

mean, error = ready.mean(), ready.std(ddof=1) / np.sqrt(n)
print(f"each part: {days.mean():.2f} days, all three: {mean:.2f} days, error {error:.3f}")
p = (ready <= 10).mean()
print(f"everything there after 10 days: {p:.1%}, error {np.sqrt(p * (1 - p) / n):.2%}")
print(f"with 90% confidence: day {np.quantile(ready, 0.9):.1f}")
for k in (2, 5, 20):
    print(f"{k:2d} parts: {rng.gamma(4, 2.5, (n, k)).max(axis=1).mean():.1f} days")`, done: 'With 20 parts, more than 21 days, although each part needs only 10. Every large project knows this feeling.' },
    { task: 'Make the trucks of one day, from 5:00 to 14:00, with a rush at 9:00. Use thinning, and check with 2,000 days.', start: IMP + R`def rate(t):
    return 3 + 10 * np.exp(-(t - 9) ** 2 / 5.77)       # trucks per hour, never more than 13

def arrivals(rng):
    t, times = 5.0, []
    while True:
        t += rng.exponential(      )                 # too many trucks, in hours
        if t > 14:
            return times
        if rng.random() <       :
            times.append(t)

rng = np.random.default_rng(0)
days = [arrivals(rng) for day in range(2000)]
hours = np.concatenate(days)
print("trucks per day:", len(hours) / 2000)
for h in range(5, 14):
    middle = np.linspace(h, h + 1, 101)
    print(f"{h:2d}:00  made {((hours >= h) & (hours < h + 1)).sum() / 2000:5.2f}   wanted {rate(middle).mean():5.2f}")`, check: R`
assert abs(len(hours) / 2000 - 69.1) < 1, "Gaps for the highest rate, 13 per hour, and keep with rate(t) / 13"`, hint: 'A gap has the mean <code>1 / 13</code>. The chance to stay is <code>rate(t) / 13</code>.', answer: IMP + R`def rate(t):
    return 3 + 10 * np.exp(-(t - 9) ** 2 / 5.77)       # trucks per hour, never more than 13

def arrivals(rng):
    t, times = 5.0, []
    while True:
        t += rng.exponential(1 / 13)                 # too many trucks, in hours
        if t > 14:
            return times
        if rng.random() < rate(t) / 13:
            times.append(t)

rng = np.random.default_rng(0)
days = [arrivals(rng) for day in range(2000)]
hours = np.concatenate(days)
print("trucks per day:", len(hours) / 2000)
for h in range(5, 14):
    middle = np.linspace(h, h + 1, 101)
    print(f"{h:2d}:00  made {((hours >= h) & (hours < h + 1)).sum() / 2000:5.2f}   wanted {rate(middle).mean():5.2f}")`, done: 'Each hour has its right number, and inside the hour, the trucks come at random moments. You can use this for calls, orders, or people at a snack bar.' },
    { files: 1, task: 'Write the loop. One queue, <code>doors</code> doors, first come, first served. The program compares your waits with the function of R8, truck by truck, and with the formula.', start: IMP + R`import heapq
from queues import simulate, wait

def play(gaps, works, doors):
    come = np.cumsum(gaps)
    waits = np.empty(len(come))
    events = [(t, "arrive", i) for i, t in enumerate(come)]
    heapq.heapify(events)
    queue, free = [], doors
    while events:
        now, what, i =           
        if what == "arrive":
            queue.append(i)
        else:
                  
        while queue and free:                          # who can start now?
            j = queue.pop(0)
            free -= 1
            waits[j] =       
            heapq.heappush(events, (       , "done", j))
    return waits

rng = np.random.default_rng(4)
gaps, works = rng.exponential(1 / 10, 100_000), rng.exponential(1 / 2, 100_000)
mine, other = play(gaps, works, 6), simulate(gaps, works, 6)
print("largest difference between both programs:", np.abs(mine - other).max().round(9))
print(f"6 doors: {mine[1000:].mean() * 60:.1f} minutes, formula {wait(6, 10, 2) * 60:.1f}")
print(f"100 doors: {play(gaps, works, 100).max() * 60:.1f} minutes")`, check: R`
assert np.abs(mine - other).max() < 1e-9, "Take the first event, free a door after a departure, and push the end of the work"`, hint: '<code>heapq.heappop(events)</code>, <code>free += 1</code>, <code>now - come[j]</code> and <code>now + works[j]</code>', answer: IMP + R`import heapq
from queues import simulate, wait

def play(gaps, works, doors):
    come = np.cumsum(gaps)
    waits = np.empty(len(come))
    events = [(t, "arrive", i) for i, t in enumerate(come)]
    heapq.heapify(events)
    queue, free = [], doors
    while events:
        now, what, i = heapq.heappop(events)
        if what == "arrive":
            queue.append(i)
        else:
            free += 1
        while queue and free:                          # who can start now?
            j = queue.pop(0)
            free -= 1
            waits[j] = now - come[j]
            heapq.heappush(events, (now + works[j], "done", j))
    return waits

rng = np.random.default_rng(4)
gaps, works = rng.exponential(1 / 10, 100_000), rng.exponential(1 / 2, 100_000)
mine, other = play(gaps, works, 6), simulate(gaps, works, 6)
print("largest difference between both programs:", np.abs(mine - other).max().round(9))
print(f"6 doors: {mine[1000:].mean() * 60:.1f} minutes, formula {wait(6, 10, 2) * 60:.1f}")
print(f"100 doors: {play(gaps, works, 100).max() * 60:.1f} minutes")`, done: 'Two programs that work in different ways give the same 100,000 waits. And near the formula, too. This is what trust is made of.' },
    { files: 1, wait: 60, task: 'The warehouse. Play 200 days for each of the three ideas. Which one would you pay for?', start: IMP + R`from dock import play

plans = {"today": {}, "9th door": {"doors": 9}, "6th forklift": {"forklifts": 6}, "papers in 5 min": {"papers": 5}}
result = {}
for name, plan in plans.items():
    days = [play(seed,       ) for seed in range(200)]
    minutes = np.array([[60 * part.mean() for part in day[:3]] for day in days])      # yard, door, forklift
    long = np.mean([           for day in days])                            # longer than 90 minutes
    result[name] = minutes.mean(axis=0)
    yard, door, fork = result[name]
    print(f"{name:16s} {yard:5.1f} minutes in the yard (door {door:4.1f}, forklift {fork:3.1f}), over 90 minutes: {long:.1%}")`, check: R`
assert result["9th door"][0] > result["6th forklift"][0] + 3 and abs(result["today"][0] - 45.6) < 1.5, "Give the plan to play, and count the share of trucks with more than 1.5 hours"`, hint: '<code>**plan</code> gives the names in the plan to the function. The share: <code>(day[0] &gt; 1.5).mean()</code>', answer: IMP + R`from dock import play

plans = {"today": {}, "9th door": {"doors": 9}, "6th forklift": {"forklifts": 6}, "papers in 5 min": {"papers": 5}}
result = {}
for name, plan in plans.items():
    days = [play(seed, **plan) for seed in range(200)]
    minutes = np.array([[60 * part.mean() for part in day[:3]] for day in days])      # yard, door, forklift
    long = np.mean([(day[0] > 1.5).mean() for day in days])                            # longer than 90 minutes
    result[name] = minutes.mean(axis=0)
    yard, door, fork = result[name]
    print(f"{name:16s} {yard:5.1f} minutes in the yard (door {door:4.1f}, forklift {fork:3.1f}), over 90 minutes: {long:.1%}")`, done: 'The door is almost useless. Try <code>{"forklifts": 6, "papers": 5}</code> together, and <code>{"doors": 7, "papers": 5}</code>: one door <b>less</b>, and still faster than today.' },
    { files: 1, wait: 60, task: 'Days are independent, so make an interval from their means. Look what happens with 10, 11, 100 and 1,000 days.', start: IMP + R`from dock import play

day = np.array([60 * play(seed)[0].mean() for seed in range(1000)])
print("the first 12 days:", day[:12].round(1).tolist())
interval = {}
for n, t in ((10, 2.262), (11, 2.228), (100, 1.984), (1000, 1.962)):     # t of the table in T10, for n - 1
    y = day[:n]
    half =                
    interval[n] = y.mean() - half, y.mean() + half
    print(f"{n:4d} days: {y.mean():.1f} +- {half:.1f}   from {interval[n][0]:.1f} to {interval[n][1]:.1f}")
s = day[:100].std(ddof=1)
print("days for +- 1 minute:", int(np.ceil(         )))`, check: R`
assert abs(interval[10][1] - 40.76) < .1 and abs(interval[1000][0] - 45.56) < .1, "t times s divided by the root of n"`, hint: '<code>t * y.std(ddof=1) / np.sqrt(n)</code>, and <code>(1.96 * s / 1) ** 2</code>', answer: IMP + R`from dock import play

day = np.array([60 * play(seed)[0].mean() for seed in range(1000)])
print("the first 12 days:", day[:12].round(1).tolist())
interval = {}
for n, t in ((10, 2.262), (11, 2.228), (100, 1.984), (1000, 1.962)):     # t of the table in T10, for n - 1
    y = day[:n]
    half = t * y.std(ddof=1) / np.sqrt(n)
    interval[n] = y.mean() - half, y.mean() + half
    print(f"{n:4d} days: {y.mean():.1f} +- {half:.1f}   from {interval[n][0]:.1f} to {interval[n][1]:.1f}")
s = day[:100].std(ddof=1)
print("days for +- 1 minute:", int(np.ceil((1.96 * s / 1) ** 2)))`, done: 'The interval of the first ten days ends at 40.8. The truth is 46. A small sample without a bad day is wrong, and proud of it.' },
    { files: 1, wait: 60, task: 'The cold start. 6 doors, memoryless, truth 17.6 minutes. Play 2,500 runs with 600 trucks each, and draw the average wait of truck 1, 2, 3, …', start: IMP + R`from queues import simulate, wait
import matplotlib.pyplot as plt

rng = np.random.default_rng(6)
runs = np.array([simulate(rng.exponential(1 / 10, 600), rng.exponential(1 / 2, 600), 6) for r in range(2500)]) * 60
curve =                                   # one number for each place in the line
truth = 60 * wait(6, 10, 2)
print(f"truth {truth:.1f}")
print(f"mean of trucks 1 to 100:   {curve[:100].mean():.1f}")
print(f"mean of trucks 1 to 600:   {curve.mean():.1f}")
late =          
print(f"without the first 300:     {late:.1f}")

plt.figure(figsize=(6, 3))
plt.plot(curve)
plt.axhline(truth, color="black", linestyle="--")
plt.xlabel("truck")
plt.ylabel("average wait, minutes")
plt.show()`, check: R`
assert len(curve) == 600 and abs(late - 17.6) < 1.5, "Average over the runs, so over the rows"`, hint: '<code>runs.mean(axis=0)</code> and <code>curve[300:].mean()</code>', answer: IMP + R`from queues import simulate, wait
import matplotlib.pyplot as plt

rng = np.random.default_rng(6)
runs = np.array([simulate(rng.exponential(1 / 10, 600), rng.exponential(1 / 2, 600), 6) for r in range(2500)]) * 60
curve = runs.mean(axis=0)                          # one number for each place in the line
truth = 60 * wait(6, 10, 2)
print(f"truth {truth:.1f}")
print(f"mean of trucks 1 to 100:   {curve[:100].mean():.1f}")
print(f"mean of trucks 1 to 600:   {curve.mean():.1f}")
late = curve[300:].mean()
print(f"without the first 300:     {late:.1f}")

plt.figure(figsize=(6, 3))
plt.plot(curve)
plt.axhline(truth, color="black", linestyle="--")
plt.xlabel("truck")
plt.ylabel("average wait, minutes")
plt.show()`, done: 'The more runs you play, the more exactly you get the wrong number, if the cold beginning is in it.' },
    { files: 1, wait: 60, task: 'A careless interval against batches. Play 100 long runs, throw away the first 1,000 trucks, and count how often each interval contains the truth.', start: IMP + R`from queues import simulate, wait

truth = 60 * wait(6, 10, 2)
careless = batches = 0
for seed in range(100):
    rng = np.random.default_rng(seed)
    x = 60 * simulate(rng.exponential(1 / 10, 4000), rng.exponential(1 / 2, 4000), 6)[1000:]
    half = 1.96 * x.std(ddof=1) / np.sqrt(len(x))
    careless += abs(x.mean() - truth) < half

    means =                            # ten pieces in a row, one mean for each
    half = 2.262 *                     # t for 9 degrees of freedom
    batches += abs(means.mean() - truth) < half
print(f"careless interval: right in {careless} of 100 runs")
print(f"ten batches:       right in {batches} of 100 runs")
print(f"correlation with the neighbor: {np.corrcoef(x[:-1], x[1:])[0, 1]:.2f}")`, check: R`
assert careless < 40 and batches > 70, "Ten rows with 300 trucks in a row, then the interval of ten numbers"`, hint: '<code>x.reshape(10, 300).mean(axis=1)</code> and <code>means.std(ddof=1) / np.sqrt(10)</code>', answer: IMP + R`from queues import simulate, wait

truth = 60 * wait(6, 10, 2)
careless = batches = 0
for seed in range(100):
    rng = np.random.default_rng(seed)
    x = 60 * simulate(rng.exponential(1 / 10, 4000), rng.exponential(1 / 2, 4000), 6)[1000:]
    half = 1.96 * x.std(ddof=1) / np.sqrt(len(x))
    careless += abs(x.mean() - truth) < half

    means = x.reshape(10, 300).mean(axis=1)            # ten pieces in a row, one mean for each
    half = 2.262 * means.std(ddof=1) / np.sqrt(10)     # t for 9 degrees of freedom
    batches += abs(means.mean() - truth) < half
print(f"careless interval: right in {careless} of 100 runs")
print(f"ten batches:       right in {batches} of 100 runs")
print(f"correlation with the neighbor: {np.corrcoef(x[:-1], x[1:])[0, 1]:.2f}")`, done: 'Both have "95%" written on them. One is right about one time in six. Longer batches would bring the other one even nearer to 95.' },
    { files: 1, wait: 60, task: 'The same days for both plans. How much does the spread of the difference fall, for the door and for the forklift?', start: IMP + R`from dock import play

def day(seed, **plan):
    return 60 * play(seed, **plan)[0].mean()

now = np.array([day(s) for s in range(200)])
factor = {}
for name, plan in (("9th door", {"doors": 9}), ("6th forklift", {"forklifts": 6})):
    same = np.array([day(      , **plan) for s in range(200)])                # the same days
    other = np.array([day(      , **plan) for s in range(200)])        # 200 other days
    a, b = now - same, now - other
    factor[name] =               
    print(name)
    for title, d in (("same days", a), ("other days", b)):
        half = 1.97 * d.std(ddof=1) / np.sqrt(200)
        print(f"   {title:10s} {d.mean():5.2f} minutes less, 95% from {d.mean() - half:5.2f} to {d.mean() + half:5.2f}")
    print(f"   {factor[name]:.0f} times fewer days")`, check: R`
assert factor["9th door"] > 100 and factor["6th forklift"] > 4, "The seeds s for the same days, others such as s + 1000 for other days"`, hint: '<code>s</code>, then <code>s + 1000</code>. The factor is the variance with other days, divided by the one with the same days.', answer: IMP + R`from dock import play

def day(seed, **plan):
    return 60 * play(seed, **plan)[0].mean()

now = np.array([day(s) for s in range(200)])
factor = {}
for name, plan in (("9th door", {"doors": 9}), ("6th forklift", {"forklifts": 6})):
    same = np.array([day(s, **plan) for s in range(200)])                # the same days
    other = np.array([day(s + 1000, **plan) for s in range(200)])        # 200 other days
    a, b = now - same, now - other
    factor[name] = b.var(ddof=1) / a.var(ddof=1)
    print(name)
    for title, d in (("same days", a), ("other days", b)):
        half = 1.97 * d.std(ddof=1) / np.sqrt(200)
        print(f"   {title:10s} {d.mean():5.2f} minutes less, 95% from {d.mean() - half:5.2f} to {d.mean() + half:5.2f}")
    print(f"   {factor[name]:.0f} times fewer days")`, done: 'With other days, you cannot even say if the door helps at all. With the same days, it is clear: it helps, and it is not worth it.' },
    { files: 1, wait: 90, task: 'Search the cheapest day among 12 plans: door 40, forklift 35 euros an hour for 9 hours, an hour of a truck in the yard 60. First with 10 days, then with 150 <b>new</b> days.', start: IMP + R`from dock import play

def cost(seed, doors, forklifts):
    hours = play(seed, doors, forklifts)[0].sum()
    return                     

plans = [(d, f) for d in (6, 7, 8, 9) for f in (4, 5, 6)]
def table(seeds):
    return {plan: np.mean([cost(s, *plan) for s in seeds]) for plan in plans}

short, new = table(range(10)), table(        )
quick, best = min(short, key=short.get), min(new, key=new.get)
print(f"best after 10 days:   {quick} for {short[quick]:.0f} euros. On new days it costs {new[quick]:.0f}")
print(f"best after new days:  {best} for {new[best]:.0f} euros")
print("today (8, 5):", round(new[8, 5]))
for plan in sorted(new, key=new.get)[:5]:
    print(plan, round(new[plan]))`, check: R`
assert quick == (6, 5) and best[0] == 7 and abs(short[6, 5] - 6752) < 2, "Hours of all trucks times 60, plus 9 hours of doors and forklifts. New days need new seeds"`, hint: '<code>60 * hours + 9 * (40 * doors + 35 * forklifts)</code> and seeds that you have not used, such as <code>range(1000, 1150)</code>', answer: IMP + R`from dock import play

def cost(seed, doors, forklifts):
    hours = play(seed, doors, forklifts)[0].sum()
    return 60 * hours + 9 * (40 * doors + 35 * forklifts)

plans = [(d, f) for d in (6, 7, 8, 9) for f in (4, 5, 6)]
def table(seeds):
    return {plan: np.mean([cost(s, *plan) for s in seeds]) for plan in plans}

short, new = table(range(10)), table(range(1000, 1150))
quick, best = min(short, key=short.get), min(new, key=new.get)
print(f"best after 10 days:   {quick} for {short[quick]:.0f} euros. On new days it costs {new[quick]:.0f}")
print(f"best after new days:  {best} for {new[best]:.0f} euros")
print("today (8, 5):", round(new[8, 5]))
for plan in sorted(new, key=new.get)[:5]:
    print(plan, round(new[plan]))`, done: 'The winner of ten days looked 1,000 euros better than it is. And the best plan has fewer doors than today.' },
    { files: 1, wait: 60, task: 'The real snack bar, 4 people. How exact is the result? First play 100 days with the 110 measured service times. Then draw new samples of 110 (bootstrap), as if other students had measured.', start: IMP + R`from queues import simulate

come = pd.read_csv("grill.csv")["arrival"].to_numpy()
serve = pd.read_csv("serving.csv")["seconds"].to_numpy()
gaps = np.diff(come, prepend=0)
rng = np.random.default_rng(6)

def average_wait(times, days):
    return np.mean([simulate(gaps, rng.choice(times, len(gaps)), 4).mean() for _ in range(days)])

one = np.array([average_wait(serve, 1) for _ in range(100)])
half = 1.98 * one.std(ddof=1) / 10
print(f"simulation error only: {one.mean():.0f} seconds, from {one.mean() - half:.0f} to {one.mean() + half:.0f}")

worlds = np.array([average_wait(           , 3) for _ in range(150)])
low, high =                  
print(f"with the error of the 110 times: from {low:.0f} to {high:.0f} seconds")`, check: R`
assert low < 100 and high > 230, "Draw 110 from the 110 with replacement, then take the 2.5% and the 97.5% quantile"`, hint: '<code>rng.choice(serve, 110)</code> and <code>np.quantile(worlds, [0.025, 0.975])</code>', answer: IMP + R`from queues import simulate

come = pd.read_csv("grill.csv")["arrival"].to_numpy()
serve = pd.read_csv("serving.csv")["seconds"].to_numpy()
gaps = np.diff(come, prepend=0)
rng = np.random.default_rng(6)

def average_wait(times, days):
    return np.mean([simulate(gaps, rng.choice(times, len(gaps)), 4).mean() for _ in range(days)])

one = np.array([average_wait(serve, 1) for _ in range(100)])
half = 1.98 * one.std(ddof=1) / 10
print(f"simulation error only: {one.mean():.0f} seconds, from {one.mean() - half:.0f} to {one.mean() + half:.0f}")

worlds = np.array([average_wait(rng.choice(serve, 110), 3) for _ in range(150)])
low, high = np.quantile(worlds, [0.025, 0.975])
print(f"with the error of the 110 times: from {low:.0f} to {high:.0f} seconds")`, done: 'The first interval is what most reports show. The second one is what we know.' }],
  drills: [
    /* Part 1: 0-4 */
    { s: 'The error of a mean', make: r => { const s = r.int(2, 90), n = r.int(1, 400) * 100, v = s / root(n); return { q: `One throw of a simulation has a standard deviation of ${s} minutes. What is the standard error of the mean of ${plain(n)} throws, in minutes? (Three decimals.)`, num: v, tol: .0011, hint: 's / √n', steps: [`$${s} / \\sqrt{${plain(n)}} = ${s} / ${plain(root(n), 2)} = ${plain(v, 3)}$`] }; } },
    { s: 'How many throws?', make: r => { const s = r.int(2, 60), e = r.pick([.1, .2, .5, 1, 2]), v = Math.ceil((1.96 * s / e) ** 2 - 1e-9); return { q: `One throw has a standard deviation of ${s} euros. The 95% interval of the mean should be ± ${e} euros. How many throws do you need? (Use 1.96, and round up.)`, num: v, tol: 1.01, hint: '(1.96 · s / ε)²', steps: [`$1.96 \\cdot ${s} / ${e} = ${plain(1.96 * s / e, 2)}$`, `Squared and rounded up: ${plain(v)}`] }; } },
    { s: 'The error of a chance', make: r => { const p = r.int(1, 99), n = r.int(2, 400) * 50, v = 100 * root(p * (100 - p) / 1e4 / n); return { q: `In ${plain(n)} simulated days, the last truck was late on ${p}% of the days. What is the standard error of this share, in percentage points? (Two decimals.)`, num: v, tol: .011, hint: '√(p(1 − p)/n)', steps: [`$\\sqrt{${plain(p / 100, 2)} \\cdot ${plain(1 - p / 100, 2)} / ${plain(n)}} = ${plain(v / 100, 5)}$`, `So ${plain(v, 2)} points`] }; } },
    { s: 'From U to a gap', make: r => { const u = r.int(3, 97) / 100, l = r.int(2, 40), v = -60 * Math.log(1 - u) / l; return { q: `${l} trucks arrive per hour (Poisson). The computer has thrown U = ${plain(u, 2)}. How many minutes is the gap to the next truck? (Two decimals.)`, num: v, tol: .011, hint: '−ln(1 − U)/λ, in hours. Then times 60.', steps: [`$-\\ln(${plain(1 - u, 2)}) = ${plain(-Math.log(1 - u), 4)}$`, `$${plain(-Math.log(1 - u), 4)} / ${l} \\cdot 60 = ${plain(v, 2)}$ minutes`] }; } },
    { s: 'Thinning', make: r => { const m = r.int(8, 40), l = r.int(1, m - 1), h = r.int(2, 14), k = r.int(0, 1), t = r.int(1, m * h - 1), v = k ? 100 * l / m : 100 * (1 - t / (m * h)); return { q: k ? `The highest rate of a day is ${m} calls per hour. You throw calls with this rate. At a certain moment, the true rate is ${l}. With which chance, in percent, do you keep a call that is thrown at this moment? (One decimal.)` : `The highest rate of a day is ${m} calls per hour. You throw calls with this rate for ${h} hours. In truth, ${t} calls come on an average day. How many percent of the thrown calls disappear on average? (One decimal.)`, num: v, tol: .06, hint: k ? 'λ(t) / λmax' : 'How many are thrown, and how many should be left?', steps: k ? [`$${l} / ${m}$, so ${plain(v, 1)}%`] : [`Thrown: $${m} \\cdot ${h} = ${m * h}$`, `Left: ${t}. Gone: $1 - ${t}/${m * h}$, so ${plain(v, 1)}%`] }; } },
    /* Part 2: 5-9 */
    { s: 'One door by hand', make: r => { let t = 0; const A = Array.from({ length: 4 }, () => t += r.int(2, 16)), S = A.map(() => r.int(4, 20)); let f = 0; const B = A.map((a, i) => { const b = Math.max(a, f); f = b + S[i]; return b; }), v = B[3] - A[3]; return { q: `One door. Trucks A, B, C, D come at minute ${A.join(', ')}. They need ${S.join(', ')} minutes. How many minutes does truck D wait?`, num: v, tol: .001, hint: 'Start = the later one of "I have arrived" and "the door is free".', steps: [...A.map((a, i) => `${'ABCD'[i]}: start $\\max(${a}, ${i ? B[i - 1] + S[i - 1] : 0}) = ${B[i]}$, end ${B[i] + S[i]}`), `D waits $${B[3]} - ${A[3]} = ${v}$`] }; } },
    { s: 'Two doors by hand', make: r => { let t = 0; const A = Array.from({ length: 5 }, () => t += r.int(1, 8)), S = A.map(() => r.int(6, 24)), f = [0, 0], E = [], L = []; A.forEach((a, i) => { const k = f[0] <= f[1] ? 0 : 1, b = Math.max(a, f[k]); f[k] = b + S[i]; E.push(f[k]); L.push(`${'ABCDE'[i]}: first free door at ${b === a ? 'its arrival' : b}, start ${b}, end ${f[k]}`); }); const v = Math.max(...E); return { q: `Two doors with one queue. Trucks A to E come at minute ${A.join(', ')} and need ${S.join(', ')} minutes. At which minute is the last truck finished?`, num: v, tol: .001, hint: 'For each truck, take the door that is free first.', steps: [...L, `The latest end: ${v}`] }; } },
    { s: 'The average queue', make: r => { const D = Array.from({ length: 4 }, () => r.int(2, 30)), Q = D.map(() => r.int(0, 9)), T = sum(D), v = sum(D.map((d, i) => d * Q[i])) / T; return { q: `The queue had ${D.map((d, i) => `${Q[i]} trucks for ${d} minutes`).join(', then ')}. What is the average queue over the time? (Two decimals.)`, num: v, tol: .011, hint: 'Trucks times minutes, divided by all minutes', steps: [`$${D.map((d, i) => `${Q[i]} \\cdot ${d}`).join(' + ')} = ${sum(D.map((d, i) => d * Q[i]))}$`, `Divided by ${T}: ${plain(v, 2)}`] }; } },
    { s: 'The next event', make: r => { const now = r.int(20, 200), a = r.int(1, 25), e = Array.from({ length: 3 }, () => r.int(1, 30)), v = now + Math.min(a, ...e); return { q: `The clock shows minute ${now}. The next truck comes in ${a} minutes. At three doors, the work still takes ${e.join(', ')} minutes. To which minute does the clock jump?`, num: v, tol: .001, hint: 'To the earliest event', steps: [`Events at ${[a, ...e].map(x => now + x).join(', ')}`, `The earliest: ${v}`] }; } },
    { s: 'Draw from your list', make: r => { const L = Array.from({ length: 5 }, () => r.int(10, 95)), U = Array.from({ length: 3 }, () => r.int(1, 99) / 100), I = U.map(u => Math.floor(u * 5)), v = mean(I.map(i => L[i])); return { q: `Five measured times: ${L.join(', ')} seconds. Each one belongs to one fifth of the numbers between 0 and 1: the first one to 0 up to 0.2, and so on. The computer throws ${U.map(u => plain(u, 2)).join(', ')}. What is the average of the three drawn times? (One decimal. A number on a border belongs to the next time.)`, num: v, tol: .06, hint: 'Multiply U by 5 and cut off the decimals: 0 is the first time, 4 the last one.', steps: [...U.map((u, i) => `${plain(u, 2)}: time number ${I[i] + 1}, ${L[I[i]]} seconds`), `Average: ${plain(v, 1)}`] }; } },
    /* Part 3: 10-14 */
    { s: 'How busy are the forklifts?', make: r => { const n = r.int(20, 150), m = r.int(8, 40), h = r.int(6, 16), f = Math.floor(n * m / 60 / h) + r.int(1, 4), v = 100 * n * m / 60 / (f * h); return { q: `${n} trucks come per day, and a forklift works ${m} minutes for each one. There are ${f} forklifts, for ${h} hours a day. For how many percent of the time is a forklift busy? (One decimal.)`, num: v, tol: .06, hint: 'Hours of work / hours that you have', steps: [`Work: $${n} \\cdot ${m} / 60 = ${plain(n * m / 60, 2)}$ hours`, `You have: $${f} \\cdot ${h} = ${f * h}$ hours. So ${plain(v, 1)}%`] }; } },
    { s: 'What blocks the door?', make: r => { const a = r.int(1, 20), u = r.int(10, 45), p = r.int(2, 25), v = 100 * (a + p) / (a + u + p); return { q: `A truck stands at a door for three things: ${a} minutes of waiting for a forklift, ${u} minutes of unloading, and ${p} minutes of papers. For how many percent of its door time is <b>no</b> unloading going on? (One decimal.)`, num: v, tol: .06, hint: 'Waiting and papers, divided by all', steps: [`$${a} + ${p} = ${a + p}$ of ${a + u + p} minutes`, `${plain(v, 1)}%`] }; } },
    { s: 'Trucks or time?', make: r => { const n = r.int(20, 120), w = r.int(20, 90), h = r.int(6, 14), v = n * w / 60 / h; return { q: `In a simulated day of ${h} hours, ${n} trucks came and stayed ${w} minutes on average. All had left at the end. How many trucks were in the yard on average over the time? (Two decimals.)`, num: v, tol: .011, hint: 'Little: L = λW', steps: [`$\\lambda = ${n} / ${h} = ${plain(n / h, 3)}$ per hour`, `$${plain(n / h, 3)} \\cdot ${w} / 60 = ${plain(v, 2)}$`] }; } },
    { s: 'A day in euros', make: r => { const n = r.int(20, 120), w = r.int(20, 80), t = r.int(30, 90), d = r.int(3, 12), c = r.int(20, 60), h = r.int(6, 14), v = n * w / 60 * t + d * c * h; return { q: `${n} trucks stay ${w} minutes on average, and one hour of a truck costs ${t} euros. ${d} doors cost ${c} euros an hour each, for ${h} hours. What does the day cost, in euros? (Round to one euro.)`, num: v, tol: .6, hint: 'Hours of all trucks times their price, plus the doors', steps: [`Trucks: $${n} \\cdot ${w} / 60 \\cdot ${t} = ${plain(n * w / 60 * t, 1)}$`, `Doors: $${d} \\cdot ${c} \\cdot ${h} = ${d * c * h}$`, `Together: ${plain(v)}`] }; } },
    { s: 'Is the idea worth it?', make: r => { const n = r.int(30, 150), m = r.int(5, 90) / 10, t = r.int(30, 90), h = r.int(6, 14), c = r.int(15, 60), v = n * m / 60 * t - h * c; return { q: `A new machine saves ${plain(m, 1)} minutes for each of ${n} trucks a day. An hour of a truck costs ${t} euros. The machine costs ${c} euros an hour, for ${h} hours a day. What do you win or lose per day, in euros? (One decimal, negative for a loss.)`, num: v, tol: .06, hint: 'Saved truck hours times their price, minus the machine', steps: [`Saved: $${n} \\cdot ${plain(m, 1)} / 60 \\cdot ${t} = ${plain(n * m / 60 * t, 2)}$`, `Machine: $${h} \\cdot ${c} = ${h * c}$`, `Result: ${plain(v, 1)}`] }; } },
    /* Part 4: 15-19 */
    { s: 'Half of the interval', make: r => { const [n, t] = r.pick([[5, 2.78], [10, 2.26], [20, 2.09], [30, 2.05], [50, 2.01], [100, 1.98]]), s = r.int(10, 200) / 10, v = t * s / root(n); return { q: `You played ${n} days. The daily averages have a standard deviation of ${plain(s, 1)} minutes. What is the half width of the 95% interval? (t = ${plain(t, 2)}. Two decimals.)`, num: v, tol: .011, hint: 't · s / √n', steps: [`$${plain(t, 2)} \\cdot ${plain(s, 1)} / \\sqrt{${n}} = ${plain(v, 2)}$`] }; } },
    { s: 'Four days', make: r => { let Y; do { Y = Array.from({ length: 4 }, () => r.int(25, 80)); } while (new Set(Y).size < 3); const m = mean(Y), s = root(Stat.svar(Y)), v = m + 3.18 * s / 2; return { q: `Four simulated days give ${Y.join(', ')} minutes. What is the upper end of the 95% interval? (t = 3.18 for 4 values. One decimal.)`, num: v, tol: .06, hint: 'Mean + 3.18 · s / √4, with n − 1 in s', steps: [`Mean ${plain(m, 2)}, $s = ${plain(s, 3)}$`, `$${plain(m, 2)} + 3.18 \\cdot ${plain(s, 3)} / 2 = ${plain(v, 1)}$`] }; } },
    { s: 'How many days?', make: r => { const s = r.int(20, 250) / 10, e = r.pick([.2, .5, 1, 2]), v = Math.ceil((1.96 * s / e) ** 2 - 1e-9); return { q: `50 test days have a standard deviation of ${plain(s, 1)} minutes. You want a 95% interval of ± ${e} minutes. How many days do you need in total? (Use 1.96, and round up.)`, num: v, tol: 1.01, hint: 'n = (1.96 · s / ε)²', steps: [`$(1.96 \\cdot ${plain(s, 1)} / ${e})^2 = ${plain((1.96 * s / e) ** 2, 1)}$`, `Rounded up: ${plain(v)}`] }; } },
    { s: 'Nothing has happened', make: r => { const n = r.int(4, 200) * 5, v = 100 * (1 - .05 ** (1 / n)); return { q: `In ${n} independent days, the yard was never flooded. Which chance per day, in percent, would give "nothing in ${n} days" with a probability of exactly 5%? (Exact, not the rule of thumb. Two decimals.)`, num: v, tol: .011, hint: '(1 − p)ⁿ = 0.05', steps: [`$1 - p = 0.05^{1/${n}} = ${plain(.05 ** (1 / n), 5)}$`, `$p = ${plain(v / 100, 5)}$, so ${plain(v, 2)}%. The rule of thumb says ${plain(300 / n, 2)}%.`] }; } },
    { s: 'More days', make: r => { const h = r.int(10, 90) / 10, n = r.int(2, 20) * 10, k = r.pick([2, 3, 4, 5, 9, 10, 25]), v = h / root(k); return { q: `With ${n} days, the interval is ± ${plain(h, 1)} minutes. About how wide is it with ${n * k} days? (± how many minutes? The change of t does not matter. Two decimals.)`, num: v, tol: .011, hint: 'It falls with the root of the number of days.', steps: [`${k} times as many days`, `$${plain(h, 1)} / \\sqrt{${k}} = ${plain(v, 2)}$`] }; } },
    /* Part 5: 20-23 */
    { s: 'Throw away the beginning', make: r => { const B = Array.from({ length: 3 }, (_, i) => r.int(0, 6) + 3 * i), C = Array.from({ length: 4 }, () => r.int(12, 30)), v = mean(C) - mean([...B, ...C]); return { q: `The first seven hours of a simulation have the average waits ${[...B, ...C].join(', ')} minutes. The first three hours are the warm-up. By how much is the mean of all seven hours too low, compared with the mean without the warm-up? (Two decimals.)`, num: v, tol: .011, hint: 'Two means: hours 4 to 7, and hours 1 to 7', steps: [`Without the warm-up: ${plain(mean(C), 3)}`, `All: ${plain(mean([...B, ...C]), 3)}`, `Difference: ${plain(v, 2)}`] }; } },
    { s: 'What are they worth?', make: r => { const n = r.int(5, 100) * 100, p = r.int(10, 98) / 100, v = n * (1 - p) / (1 + p); return { q: `${plain(n)} values in a row. Each depends on the one before with the correlation ${plain(p, 2)}, and this fades like powers. As much as how many independent values are they worth? (One decimal.)`, num: v, tol: .06, hint: 'n · (1 − φ)/(1 + φ)', steps: [`$${plain(n)} \\cdot \\frac{${plain(1 - p, 2)}}{${plain(1 + p, 2)}} = ${plain(v, 1)}$`] }; } },
    { s: 'An interval from batches', make: r => { let Y; do { Y = Array.from({ length: 5 }, () => r.int(8, 30)); } while (new Set(Y).size < 3); const s = root(Stat.svar(Y)), v = 2.78 * s / root(5); return { q: `A long run was cut into 5 batches. Their means are ${Y.join(', ')} minutes. What is the half width of the 95% interval? (t = 2.78. Two decimals.)`, num: v, tol: .011, hint: 't · s / √5, where s comes from the five means', steps: [`$s = ${plain(s, 3)}$`, `$2.78 \\cdot ${plain(s, 3)} / \\sqrt 5 = ${plain(v, 2)}$`] }; } },
    { s: 'The true error', make: r => { const e = r.int(5, 90) / 100, p = r.int(30, 97) / 100, v = e * root((1 + p) / (1 - p)); return { q: `Somebody has calculated s/√n = ${plain(e, 2)} from one long run. But neighbors have the correlation ${plain(p, 2)}, fading like powers. How large is the standard error really? (Two decimals.)`, num: v, tol: .011, hint: 'Times the root of (1 + φ)/(1 − φ)', steps: [`$\\sqrt{${plain(1 + p, 2)} / ${plain(1 - p, 2)}} = ${plain(root((1 + p) / (1 - p)), 3)}$`, `$${plain(e, 2)} \\cdot ${plain(root((1 + p) / (1 - p)), 3)} = ${plain(v, 2)}$`] }; } },
    /* Part 6: 24-27 */
    { s: 'The same five days', make: r => { let A, B, D; do { A = Array.from({ length: 5 }, () => r.int(30, 90)); B = A.map(a => a - r.int(-2, 9)); D = A.map((a, i) => a - B[i]); } while (new Set(D).size < 3 || mean(D) === 0); const s = root(Stat.svar(D)), v = mean(D) / (s / root(5)); return { q: `Two plans on the same five days. Plan A: ${A.join(', ')} minutes. Plan B: ${B.join(', ')}. How many standard errors is the mean difference (A minus B) away from zero? (One decimal.)`, num: v, tol: .06, hint: 'First the five differences. Then their mean / (s / √5).', steps: [`Differences: ${D.join(', ')}. Mean ${plain(mean(D), 2)}, $s = ${plain(s, 3)}$`, `Standard error: $${plain(s, 3)} / \\sqrt 5 = ${plain(s / root(5), 3)}$`, `${plain(mean(D), 2)} / ${plain(s / root(5), 3)} = ${plain(v, 1)}`] }; } },
    { s: 'The spread of a difference', make: r => { const a = r.int(5, 20), b = r.int(5, 20), p = r.int(10, 99) / 100, v = root(a * a + b * b - 2 * p * a * b); return { q: `The daily result has a standard deviation of ${a} minutes with plan A and ${b} with plan B. On the same days, the two results have the correlation ${plain(p, 2)}. What is the standard deviation of the difference? (Two decimals.)`, num: v, tol: .011, hint: '√(a² + b² − 2ρab)', steps: [`$${a}^2 + ${b}^2 - 2 \\cdot ${plain(p, 2)} \\cdot ${a} \\cdot ${b} = ${plain(v * v, 2)}$`, `Root: ${plain(v, 2)}`] }; } },
    { s: 'How many days are saved?', make: r => { const s = r.int(5, 20), d = r.int(5, s * 10) / 10, v = 2 * s * s / (d * d); return { q: `Both plans have daily results with a standard deviation of ${s} minutes. On the same days, the difference has a standard deviation of only ${plain(d, 1)}. How many times fewer days do you need than with separate days? (One decimal.)`, num: v, tol: .06, hint: 'Variance with separate days (s² + s²), divided by the variance with the same days', steps: [`Separate: $${s}^2 + ${s}^2 = ${2 * s * s}$`, `Same: $${plain(d, 1)}^2 = ${plain(d * d, 2)}$`, `${2 * s * s} / ${plain(d * d, 2)} = ${plain(v, 1)}`] }; } },
    { s: 'Which plan wins?', make: r => { let C, P; do { P = Array.from({ length: 3 }, () => [r.int(5, 10), r.int(3, 7), r.int(25, 80)]); C = P.map(([d, f, h]) => 9 * (40 * d + 35 * f) + 60 * h); } while (new Set(C).size < 3); const v = Math.min(...C); return { q: `A door costs 40, a forklift 35 euros an hour, for 9 hours. An hour of a truck costs 60. Plan A: ${P[0][0]} doors, ${P[0][1]} forklifts, ${P[0][2]} truck hours. Plan B: ${P[1][0]}, ${P[1][1]}, ${P[1][2]}. Plan C: ${P[2][0]}, ${P[2][1]}, ${P[2][2]}. What does the cheapest plan cost per day, in euros?`, num: v, tol: .5, hint: '9 · (40 · doors + 35 · forklifts) + 60 · truck hours', steps: [...P.map(([d, f, h], i) => `${'ABC'[i]}: $9 \\cdot (40 \\cdot ${d} + 35 \\cdot ${f}) + 60 \\cdot ${h} = ${C[i]}$`), `The cheapest: ${v}`] }; } },
    /* Part 7: 28-31 */
    { s: 'Model against reality', make: r => { const k = r.int(20, 60), m = r.int(200, 800) / 10, x = r.int(200, 800) / 10, s = r.int(20, 150) / 10, v = (m - x) / (s / root(k)); return { q: `On ${k} real days, the average wait was ${plain(x, 1)} minutes, with a standard deviation of ${plain(s, 1)} from day to day. The model says ${plain(m, 1)} (its own error is tiny). How many standard errors is the model away from reality? (One decimal, negative if the model is lower.)`, num: v, tol: .06, hint: '(model − reality) / (s / √n)', steps: [`Standard error of reality: $${plain(s, 1)} / \\sqrt{${k}} = ${plain(s / root(k), 3)}$`, `$(${plain(m, 1)} - ${plain(x, 1)}) / ${plain(s / root(k), 3)} = ${plain(v, 1)}$`] }; } },
    { s: 'Two errors together', make: r => { const a = r.int(5, 80) / 10, b = r.int(5, 400) / 10, v = 1.96 * root(a * a + b * b); return { q: `The standard error from the number of simulated days is ${plain(a, 1)} seconds. The standard error from the measured input is ${plain(b, 1)} seconds. Both are independent. What is the half width of an honest 95% interval? (One decimal.)`, num: v, tol: .06, hint: 'Variances add. Then times 1.96.', steps: [`$\\sqrt{${plain(a, 1)}^2 + ${plain(b, 1)}^2} = ${plain(root(a * a + b * b), 3)}$`, `$\\cdot\\, 1.96 = ${plain(v, 1)}$`] }; } },
    { s: 'How much do more days help?', make: r => { const a = r.int(20, 100) / 10, b = r.int(10, 100) / 10, k = r.pick([4, 9, 25, 100]), x = root(a * a + b * b), y = root(a * a / k + b * b), v = 100 * (1 - y / x); return { q: `The simulation has an error of ${plain(a, 1)}, the measured input one of ${plain(b, 1)} (standard errors, independent). Now you play ${k} times as many days. By how many percent does the total standard error fall? (One decimal.)`, num: v, tol: .06, hint: `Only the first error becomes smaller, by the factor ${root(k)}.`, steps: [`Before: $\\sqrt{${plain(a, 1)}^2 + ${plain(b, 1)}^2} = ${plain(x, 3)}$`, `After: $\\sqrt{(${plain(a, 1)} / ${root(k)})^2 + ${plain(b, 1)}^2} = ${plain(y, 3)}$`, `Falls by ${plain(v, 1)}%`] }; } },
    { s: 'A small mistake in the input', make: r => { const m = r.int(20, 60), l = m - r.int(2, 8), k = r.int(1, 3), v = (m - l) / (m - k - l); if (m - k - l <= 0) return { q: `One window serves ${m} per hour, and ${m - 6} arrive (M/M/1). In truth, it serves only ${m - k}. By which factor is the true time in the system longer? (Two decimals.)`, num: 6 / (6 - k), tol: .011, hint: 'W = 1/(μ − λ), twice', steps: [`Model: $1/${6}$ hours. Truth: $1/${6 - k}$ hours`, `Factor $6 / ${6 - k} = ${plain(6 / (6 - k), 2)}$`] }; return { q: `One window serves ${m} per hour, and ${l} arrive (M/M/1). In truth, it serves only ${m - k}. By which factor is the true time in the system longer? (Two decimals.)`, num: v, tol: .011, hint: 'W = 1/(μ − λ), twice', steps: [`Model: $1/${m - l}$ hours. Truth: $1/${m - k - l}$ hours`, `Factor $${m - l} / ${m - k - l} = ${plain(v, 2)}$`] }; } }],
  quiz: [
    { q: 'Three parts take 10 days each on average. Why is the machine ready later than after 10 days on average?', opts: [['It waits for the latest part, and one of three is often late', 'The mean of the maximum is larger than the maximum of the means.'], ['The averages are wrong', 'They are right.'], ['Because the parts are delivered one after the other', 'They are on their way at the same time.']] },
    { q: 's = 20 minutes for one throw. How large is the standard error with 1,600 throws?', num: .5, tol: .001, hint: '20 / 40', why: 'The root of 1,600 is 40.' },
    { q: 'What does thinning do?', opts: [['It makes too many arrivals and keeps some of them, more in the rush hour', 'Keep with the chance λ(t)/λmax.'], ['It makes the queue shorter', 'It only makes random arrivals.'], ['It removes outliers from data', 'No data is cleaned here.']] },
    { q: 'What does the clock of a discrete-event simulation do?', opts: [['It jumps to the next event on the list', 'Between two events, nothing changes.'], ['It goes one second further each time', 'This would be slow, and inexact.'], ['It shows the average time', 'It shows the time of the simulated day.']] },
    { q: 'One door. Trucks come at minute 0, 5 and 9, and need 10, 8 and 3 minutes. How long does the third one wait?', num: 9, tol: .001, hint: 'The second one starts at 10 and ends at 18.', why: '18 − 9 = 9.' },
    { q: 'Trucks queue in front of the doors, and a ninth door does not help. Why?', opts: [['The trucks at the doors wait for something else', 'They hold the door while they wait for a forklift or for papers.'], ['Doors never help', 'They help if doors are the bottleneck.'], ['The simulation was too short', '1,000 days are enough.']] },
    { q: 'Which number belongs into the interval formula, if you have played 50 days with 70 trucks each?', opts: [['n = 50, one average for each day', 'The days are independent.'], ['n = 3,500, all trucks', 'Trucks of one day depend on each other.'], ['n = 70', 'This is the size of one day.']] },
    { q: 'Nothing bad has happened in 150 days. Up to which chance per day, in percent, must you still reckon with it? (Rule of thumb)', num: 2, tol: .01, hint: '3/150', why: 'Nothing seen does not mean impossible.' },
    { q: 'Your model of a port starts with an empty port. What do you do?', opts: [['Throw away the first part of the run', 'A port is never empty.'], ['Play more runs from the beginning', 'All of them have the same error.'], ['Nothing, the average repairs it', 'It does not, if the runs are short.']] },
    { q: 'Neighbors in a long run have the correlation 0.9. 1,900 values are worth how many independent ones?', num: 100, tol: .5, hint: '1,900 · 0.1/1.9', why: 'Each neighbor tells almost the same story.' },
    { q: 'What do common random numbers do?', opts: [['Both plans meet the same luck, so the difference has less noise', 'The covariance is subtracted.'], ['They make each plan better', 'They only make the comparison better.'], ['They remove all randomness', 'Each day is still random.']] },
    { q: 'What is the difference between verification and validation?', opts: [['Verification: the program is right. Validation: the model fits reality', 'You need both.'], ['There is none', 'A perfect program can describe a wrong world.'], ['Verification is for the data, validation is for the boss', 'Nice, but no.']] },
    { q: 'You have measured 110 service times and played 10,000 days. Where does most of the error come from?', opts: [['From the 110 measurements', 'More days do not help. A stopwatch does.'], ['From the number of days', 'With 10,000 days, this error is tiny.'], ['From rounding in the computer', 'Far too small to matter.']] }],
  handoff: ['t17', 'Your warehouse had a state: who waits, who works, which forklift is free. The next event depended only on this state, and not on how it came about. This is a deep idea. A machine is well, worn or broken. A customer is loyal, lazy or lost. A shelf holds 3, 2 or 1 pieces. If only today counts for tomorrow, you do not need a million throws. One small table and the matrices of T16 give you the long run exactly. The next lesson is about Markov chains.'],
  figs: {
    ready(b) { figure(b, 'When is the last part here?', 'Each part takes 10 days on average. All three must be there.'); const N = [10, 50, 200, 1000, 5000, 20000], r = dice(3), X = Array.from({ length: 20000 }, () => Math.max(...[1, 2, 3].map(() => 2.5 * (expo(r) + expo(r) + expo(r) + expo(r))))); let k = 5; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 270, w => { const F = frame(w, 270, [0, 40, [0, 10, 20, 30, 40], 'days'], [0, 1.12, [], ''], 12), H = Array(40).fill(0), x = X.slice(0, N[k]); x.forEach(v => v < 40 && H[Math.floor(v)]++); const m = Math.max(...H), bw = F.X(1) - F.X(0), a = mean(x), L = (v, t, c, y) => `<path d="M${F.X(v)} ${F.Y(0)}V${F.Y(y)}" stroke="var(--${c})" stroke-width="2.5" stroke-dasharray="6 4"/><text x="${F.X(v) + (c === 'ink' ? -6 : 6)}" y="${F.Y(y) + 4}" text-anchor="${c === 'ink' ? 'end' : 'start'}" font-weight="700">${t}</text>`; return F.grid + H.map((v, i) => `<rect x="${F.X(i) + .5}" y="${F.Y(v / m * .95)}" width="${bw - 1}" height="${F.Y(0) - F.Y(v / m * .95)}" fill="var(--${i < 10 ? 'teal' : 'hot'})"/>`).join('') + L(10, 'plan: 10', 'ink', 1.05) + L(a, fmt(a, 1), 'hot', 1.05); }, 'Bars for the day when all parts are there', true), go = () => { draw(); const x = X.slice(0, N[k]), a = mean(x), e = root(Stat.svar(x) / x.length); say.innerHTML = `${fmt(N[k])} tries: everything is there after <b>${fmt(a, k > 2 ? 2 : 1)} days</b> on average, with an error of ${fmt(e, k > 2 ? 2 : 1)}. After 10 days: only <b>${pc(x.filter(v => v <= 10).length / x.length)}</b>.`; }; b.append(say); controls(b, range('Tries', { min: 0, max: 5, value: k, show: v => fmt(N[v]) }, v => { k = v; go(); })); go(); },
    thin(b) { figure(b, 'Too many, then fewer', 'Each point is a truck that was thrown. It stays if it lies below the curve λ(t).'); let s = 1; const say = el('<p class="say" role="status"></p>'), day = () => { const r = dice(s * 31), P = []; let t = 5; while ((t += expo(r) / 13) < 14) P.push([t, uni(r) * 13]); return P; }, draw = plot(b, 290, w => { const F = frame(w, 290, [5, 14, w < 480 ? [5, 7, 9, 11, 13] : [5, 6, 7, 8, 9, 10, 11, 12, 13, 14], '', v => v + ':00'], [0, 13.5, [0, 3, 6, 9, 13], 'trucks per hour'], 34), C = Array.from({ length: 91 }, (_, i) => 5 + i / 10); return F.grid + `<path d="M${C.map(t => `${F.X(t)} ${F.Y(lam(t))}`).join('L')}" fill="none" stroke="var(--navy)" stroke-width="3"/>` + day().map(([t, y]) => y < lam(t) ? `<circle cx="${F.X(t)}" cy="${F.Y(y)}" r="4.5" fill="var(--teal)"/><path d="M${F.X(t)} ${F.Y(0) - 1}v-9" stroke="var(--teal)" stroke-width="2.5"/>` : `<circle cx="${F.X(t)}" cy="${F.Y(y)}" r="4" fill="none" stroke="var(--hot)" stroke-width="1.5" opacity=".7"/>`).join(''); }, 'Points below and above a curve', true), go = () => { draw(); const P = day(), n = P.filter(([t, y]) => y < lam(t)).length; say.innerHTML = `${P.length} trucks were thrown, evenly over the day. <b>${n}</b> stay (69 on average), most of them around 9:00. The short lines at the bottom are the arrivals of this day.`; }; b.append(legend([['Stays', 'var(--teal)'], ['Disappears', 'var(--hot)'], ['λ(t)', 'var(--navy)']]), say); const g = el('<button type="button" class="go">Throw another day</button>'); g.onclick = () => { s++; go(); }; controls(b, g); go(); },
    tape(b) { figure(b, 'Event by event', 'One door, five trucks. Click, and the clock jumps to the next event.'); const A = [5, 12, 18, 40, 47], S = [20, 10, 15, 12, 8], N = 'ABCDE'; let st; const reset = () => st = { now: 0, ev: A.map((t, i) => [t, 0, i]), q: [], busy: null, start: {}, end: {}, msg: 'The clock shows 0. The list holds the five arrivals. We know nothing else yet.' }, step = () => { if (!st.ev.length) return; st.ev.sort((x, y) => x[0] - y[0]); const [now, what, i] = st.ev.shift(), n = N[i]; st.now = now; st.msg = `<b>Minute ${now}.</b> `; if (!what) { st.q.push(i); st.msg += `${n} arrives. `; if (st.busy !== null) st.msg += `The door is busy, so ${n} waits. No new event.`; } else { st.end[i] = now; st.busy = null; st.msg += `${n} is finished. `; if (!st.q.length) st.msg += 'Nobody waits. The door is free.'; } if (st.busy === null && st.q.length) { const j = st.q.shift(); st.busy = j; st.start[j] = now; st.ev.push([now + S[j], 1, j]); st.msg += `${N[j]} starts${now > A[j] ? ` after ${now - A[j]} minutes of waiting` : ' at once'}. <b>New event: ${N[j]} is finished at ${now + S[j]}.</b>`; } if (!st.ev.length) st.msg += ' The list is empty. The day is over.'; }; reset(); const say = el('<p class="say" role="status"></p>'), draw = plot(b, 290, w => { const F = frame(w, 290, [0, 75, w < 480 ? [0, 25, 50, 75] : [0, 10, 20, 30, 40, 50, 60, 70], 'minutes'], [0, 5, [], ''], 26), h = F.Y(0) - F.Y(1), bar = (a, e, i, c) => e > a ? `<rect x="${F.X(a)}" y="${F.Y(5 - i) + 6}" width="${F.X(e) - F.X(a)}" height="${h - 12}" rx="3" fill="var(--${c})"/>` : ''; return F.grid + A.map((a, i) => { const y = F.Y(5 - i) + h / 2, s = st.start[i], e = st.end[i]; return `<text x="4" y="${y + 5}" font-weight="700">${N[i]}</text>` + (st.now >= a ? bar(a, s ?? st.now, i, 'hot') : '') + (s !== undefined ? bar(s, e ?? st.now, i, 'teal') : ''); }).join('') + st.ev.map(([t, k, i]) => `<circle cx="${F.X(t)}" cy="${F.Y(5 - i) + h / 2}" r="7" fill="${k ? 'var(--teal)' : 'var(--bg)'}" stroke="var(--${k ? 'teal' : 'ink'})" stroke-width="2"/>`).join('') + `<path d="M${F.X(st.now)} ${F.Y(5) - 4}V${F.Y(0)}" stroke="var(--navy)" stroke-width="3"/>`; }, 'Five rows with waiting and working times, and future events as circles', true), list = el('<p class="say"></p>'), go = () => { draw(); say.innerHTML = st.msg; list.innerHTML = st.ev.length ? 'List of future events: ' + [...st.ev].sort((x, y) => x[0] - y[0]).map(([t, k, i]) => `${t} ${N[i]} ${k ? 'is finished' : 'arrives'}`).join(' · ') : `Waits: ${A.map((a, i) => st.start[i] - a).join(', ')} minutes. Average ${fmt(mean(A.map((a, i) => st.start[i] - a)), 0)}.`; }; b.append(legend([['Waits', 'var(--hot)'], ['At the door', 'var(--teal)'], ['Circles: events on the list', 'var(--ink)']]), say, list); const n = el('<button type="button" class="go">Next event</button>'), z = el('<button type="button" class="go">Start again</button>'); n.onclick = () => { step(); go(); }; z.onclick = () => { reset(); go(); }; controls(b, n, z); go(); },
    day(b) { figure(b, 'Play a day', 'Trucks that wait for a door, and trucks that stand at a door and wait for a forklift.'); const P = { now: ['Today', 8, 5, 10], door: ['9th door', 9, 5, 10], fork: ['6th forklift', 8, 6, 10], paper: ['Fast papers', 8, 5, 5] }; let s = 4, k = 'now'; const say = el('<p class="say" role="status"></p>'), run = () => playDay(s, P[k][1], P[k][2], P[k][3]), draw = plot(b, 290, w => { const { log } = run(), F = frame(w, 290, [5, 16, w < 480 ? [5, 7, 9, 11, 13, 15] : [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16], '', v => v + ':00'], [0, 26, [0, 5, 10, 15, 20, 25], 'trucks'], 30), area = (f, c) => { let d = `M${F.X(5)} ${F.Y(0)}`; log.forEach((e, i) => { const x = F.X(Math.min(16, e[0])); if (i) d += `L${x} ${F.Y(Math.min(26, f(log[i - 1])))}`; d += `L${x} ${F.Y(Math.min(26, f(e)))}`; }); return `<path d="${d}L${F.X(Math.min(16, log.at(-1)[0]))} ${F.Y(0)}Z" fill="var(--${c})"/>`; }; return F.grid + area(e => e[1] + e[2], 'hot') + area(e => e[2], 'navy'); }, 'Two areas over the day', true), go = () => { draw(); const { T } = run(), m = mean(T.map(x => x.end - x.t)) * 60; say.innerHTML = `Day ${s}: ${T.length} trucks, <b>${fmt(m, 0)} minutes</b> in the yard on average. Waiting for a door: ${fmt(mean(T.map(x => x.door - x.t)) * 60, 1)}, for a forklift: ${fmt(mean(T.map(x => x.start - x.door)) * 60, 1)}. ${m > 60 ? 'A terrible day.' : m < 40 ? 'A quiet day.' : ''}`; }; b.append(legend([['Waits for a door', 'var(--hot)'], ['At a door, waits for a forklift', 'var(--navy)']]), say); controls(b, range('Day', { min: 1, max: 40, value: 4, show: v => v }, v => { s = v; go(); }), seg('Plan', Object.entries(P).map(([i, p]) => [i, p[0]]), k, v => { k = v; go(); })); go(); },
    runs(b) { figure(b, 'The interval learns', 'Average minutes in the yard, one point for each simulated day. Dashed: the truth, 46.'); let n = 10; const D = DAYS.now, tq = m => 1.96 + 2.4 / (m - 1) + 2.8 / (m - 1) ** 2 + (m === 2 ? 5.5 : 0), I = m => { const y = D.slice(0, m), a = mean(y), h = tq(m) * root(Stat.svar(y) / m); return [a, h]; }, say = el('<p class="say" role="status"></p>'), draw = plot(b, 300, w => { const F = frame(w, 300, [0, 101, [1, 20, 40, 60, 80, 100], 'day'], [20, 112, [20, 40, 60, 80, 100], 'minutes'], 34), [a, h] = I(n), Y = v => F.Y(Math.max(20, Math.min(112, v))); return F.grid + `<rect x="${F.X(0)}" y="${Y(a + h)}" width="${F.X(101) - F.X(0)}" height="${Y(a - h) - Y(a + h)}" fill="var(--teal)" opacity=".22"/><path d="M${F.X(0)} ${Y(a)}H${F.X(101)}" stroke="var(--teal)" stroke-width="2.5"/><path d="M${F.X(0)} ${F.Y(46.1)}H${F.X(101)}" stroke="var(--ink)" stroke-width="2" stroke-dasharray="7 5"/>` + D.slice(0, n).map((v, i) => `<circle cx="${F.X(i + 1)}" cy="${F.Y(v)}" r="${w < 480 ? 3 : 4}" fill="var(--${v > 65 ? 'hot' : 'navy'})"/>`).join(''); }, 'Points for days, and a band for the interval', true), go = () => { draw(); const [a, h] = I(n), ok = Math.abs(a - 46.1) <= h; say.innerHTML = `${n} days: <b>${fmt(a, 1)} ± ${fmt(h, 1)}</b>, so from ${fmt(a - h, 1)} to ${fmt(a + h, 1)}. ${ok ? 'The truth is inside.' : '<b>The truth is not inside.</b>'}`; }; b.append(legend([['One day', 'var(--navy)'], ['A terrible day', 'var(--hot)'], ['Mean and 95% interval', 'var(--teal)']]), say); controls(b, range('Days', { min: 4, max: 100, value: n, show: v => v }, v => { n = v; go(); })); go(); },
    warm(b) { figure(b, 'The yard is cold at the beginning', 'Average wait of truck 1, 11, 21, … over 8,000 runs. 6 doors, memoryless.'); let k = 0; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 280, w => { const F = frame(w, 280, [0, 600, [0, 100, 200, 300, 400, 500, 600], 'truck'], [0, 21, [0, 5, 10, 15, 20], 'minutes'], 30), m = mean(WARM.slice(k)); return F.grid + (k ? `<rect x="${F.X(0)}" y="${F.Y(21)}" width="${F.X(k * 10) - F.X(0)}" height="${F.Y(0) - F.Y(21)}" fill="var(--hot)" opacity=".14"/>` : '') + `<path d="M${F.X(0)} ${F.Y(TRUE)}H${F.X(600)}" stroke="var(--ink)" stroke-width="2" stroke-dasharray="7 5"/><path d="M${WARM.map((v, i) => `${F.X(i * 10)} ${F.Y(v)}`).join('L')}" fill="none" stroke="var(--teal)" stroke-width="3"/><path d="M${F.X(k * 10)} ${F.Y(m)}H${F.X(600)}" stroke="var(--navy)" stroke-width="3"/>`; }, 'A curve that climbs to the true wait', true), go = () => { draw(); const m = mean(WARM.slice(k)); say.innerHTML = `${k ? `Without the first ${k * 10} trucks` : 'With all 600 trucks'}, the average is <b>${fmt(m, 1)} minutes</b>. Truth: 17.6. ${TRUE - m > 1 ? 'Too nice.' : TRUE - m < .35 ? 'Good. But you have thrown away a lot of trucks.' : 'Better.'}`; }; b.append(legend([['Average wait of this truck', 'var(--teal)'], ['Average of all counted trucks', 'var(--navy)'], ['Truth', 'var(--ink)']]), say); controls(b, range('Throw away the first', { min: 0, max: 45, value: 0, show: v => fmt(v * 10) + ' trucks' }, v => { k = v; go(); })); go(); },
    cover(b) { figure(b, 'Forty intervals that say "95%"', 'Each line is one long run with 3,000 trucks. Dashed: the truth, 17.6 minutes.'); let k = 1; const say = el('<p class="say" role="status"></p>'), ok = x => Math.abs(x[0] - TRUE) <= x[k], draw = plot(b, 320, w => { const F = frame(w, 320, [0, 41, [], ''], [0, 60, [0, 10, 20, 30, 40, 50, 60], 'minutes'], 30), Y = v => F.Y(Math.max(0, Math.min(60, v))); return F.grid + `<path d="M${F.X(0)} ${F.Y(TRUE)}H${F.X(41)}" stroke="var(--ink)" stroke-width="2" stroke-dasharray="7 5"/>` + LONG.map((x, i) => `<path d="M${F.X(i + 1)} ${Y(x[0] - x[k])}V${Y(x[0] + x[k])}" stroke="var(--${ok(x) ? 'teal' : 'hot'})" stroke-width="${w < 480 ? 3 : 5}"/><circle cx="${F.X(i + 1)}" cy="${Y(x[0])}" r="${w < 480 ? 3 : 4}" fill="var(--${ok(x) ? 'teal' : 'hot'})"/>`).join(''); }, 'Forty vertical intervals around a dashed line', true), go = () => { draw(); const n = LONG.filter(ok).length; say.innerHTML = `<b>${n} of 40</b> intervals contain the truth. ${k === 1 ? 'They pretend that 3,000 trucks are 3,000 independent values.' : 'Ten batches of 300 trucks. The intervals are wide, but honest.'}`; }; b.append(legend([['Contains the truth', 'var(--teal)'], ['Misses it', 'var(--hot)']]), say); controls(b, seg('Interval', [[1, 'Careless: all trucks'], [2, 'Ten batches']], 1, v => { k = +v; go(); })); go(); },
    same(b) { figure(b, 'Minutes saved, day by day', '50 days. A bar upwards: the new plan was faster.'); const P = { door: '9th door', fork: '6th forklift', paper: 'Fast papers' }; let p = 'door', k = 0; const say = el('<p class="say" role="status"></p>'), D = () => DAYS.now.slice(0, 50).map((v, i) => v - DAYS[p][k ? i : i + 50]), draw = plot(b, 300, w => { const F = frame(w, 300, [0, 51, [], ''], [-65, 65, [-60, -40, -20, 0, 20, 40, 60], 'minutes saved'], 36), d = D(), m = mean(d), h = 2.01 * root(Stat.svar(d) / 50), bw = (F.X(1) - F.X(0)) * .72; return F.grid + `<rect x="${F.X(0)}" y="${F.Y(m + h)}" width="${F.X(51) - F.X(0)}" height="${F.Y(m - h) - F.Y(m + h)}" fill="var(--navy)" opacity=".25"/>` + d.map((v, i) => `<rect x="${F.X(i + 1) - bw / 2}" y="${F.Y(Math.max(0, Math.min(65, v)))}" width="${bw}" height="${Math.max(1, Math.abs(F.Y(Math.max(-65, Math.min(65, v))) - F.Y(0)))}" fill="var(--${v < 0 ? 'hot' : 'teal'})"/>`).join('') + `<path d="M${F.X(0)} ${F.Y(0)}H${F.X(51)}" stroke="var(--ink)"/><path d="M${F.X(0)} ${F.Y(m)}H${F.X(51)}" stroke="var(--navy)" stroke-width="2.5"/>`; }, 'Bars up and down for fifty days', true), go = () => { draw(); const d = D(), m = mean(d), h = 2.01 * root(Stat.svar(d) / 50); say.innerHTML = `${P[p]}: <b>${fmt(m, 1)} ± ${fmt(h, 1)} minutes</b> saved. ${m - h > 0 ? 'Clear: it helps.' : 'The interval contains zero. You cannot say anything.'} ${k ? 'The good and bad days are the same for both plans.' : m - h > 0 ? 'But each plan had its own good and bad days, so the interval is wide.' : 'Each plan had its own good and bad days, and they drown the effect.'}`; }; b.append(legend([['Faster with the new plan', 'var(--teal)'], ['Slower', 'var(--hot)'], ['Mean and 95% interval', 'var(--navy)']]), say); controls(b, seg('Days', [[0, 'Other days'], [1, 'The same days']], 0, v => { k = +v; go(); }), seg('Plan', Object.entries(P), p, v => { p = v; go(); })); go(); },
    input(b) { figure(b, 'Two kinds of error', 'Average wait at the real snack bar with 4 people, in seconds.'); let k = 0; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 280, w => { const F = frame(w, 280, [40, 520, [100, 200, 300, 400, 500], 'seconds'], [0, 125, [], ''], 12); return F.grid + (k ? INPUT.map((v, i) => `<rect x="${F.X(40 + 20 * i) + 1}" y="${F.Y(v)}" width="${F.X(60) - F.X(40) - 2}" height="${F.Y(0) - F.Y(v)}" fill="var(--hot)" opacity=".85"/>`).join('') + `<path d="M${F.X(78)} ${F.Y(120)}H${F.X(299)}M${F.X(78)} ${F.Y(120) - 7}v14M${F.X(299)} ${F.Y(120) - 7}v14" stroke="var(--ink)" stroke-width="2.5"/>` : '') + `<rect x="${F.X(137.8)}" y="${F.Y(112)}" width="${F.X(142.2) - F.X(137.8)}" height="${F.Y(0) - F.Y(112)}" fill="var(--navy)"/>`; }, 'A thin line and a wide mountain', true), go = () => { draw(); say.innerHTML = k ? 'Red: 600 worlds, each with another sample of 110 service times. 95% of them lie between <b>78 and 299 seconds</b>.' : 'Violet: the 95% interval from 400 simulated days with the 110 measured times: <b>140 ± 2 seconds</b>. It looks perfect.'; }; b.append(say); controls(b, seg('Show', [[0, 'Error of the simulation'], [1, 'And of the measured times']], 0, v => { k = +v; go(); })); go(); } } }; }
