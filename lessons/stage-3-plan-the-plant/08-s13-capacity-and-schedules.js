/* S13: capacity and schedules. The furniture factory is invented and can be checked by hand. The workshop with six orders and six machines in Part 5 is a famous test problem of 1963, taken from the literature (see `cap`). */
{ const R = String.raw, { sum, mean } = Stat,
  plain = (x, d = 0) => fmt(x, d).replace(/,/g, '').replace('−', '-'), pc = (x, d = 0) => fmt(x * 100, d) + '%',
  tab = (h, rows) => `<div class="scroll"><table><thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,
  WK = [1, 2, 3, 4, 5, 6, 7, 8], LEGS = [0, 0, 1900, 0, 2000, 0, 2000, 0], HL = .12, CAP = 160,
  /* Six orders for the paint shop: name, hours, due hour */
  SIX = [['Hotel', 5, 9], ['School', 9, 18], ['Café', 7, 11], ['Spare part', 1, 20], ['Sample', 2, 26], ['Shop', 6, 23]],
  one = (o, J = SIX) => { let t = 0; const r = o.map(j => { const s = t; t += J[j][1]; return { j, s, c: t, late: t - J[j][2] }; }); return { r, mean: mean(r.map(x => x.c)), max: Math.max(...r.map(x => x.late)), n: r.filter(x => x.late > 0).length, tard: sum(r.map(x => Math.max(0, x.late))) }; },
  by = f => [0, 1, 2, 3, 4, 5].sort((a, b) => f(a) - f(b)), FCFS = [0, 1, 2, 3, 4, 5], SPT = by(j => SIX[j][1]), EDD = by(j => SIX[j][2]), MOORE = [0, 1, 3, 5, 4, 2],
  perms = n => { const out = [], go = (a, r) => { if (!r.length) { out.push(a); return; } r.forEach((v, i) => go([...a, v], [...r.slice(0, i), ...r.slice(i + 1)])); }; go([], Array.from({ length: n }, (_, i) => i)); return out; },
  TARD = perms(6).reduce((b, o) => { const v = one(o); return v.tard < b.tard ? { ...v, o } : b; }, { tard: Infinity }),
  /* Eight orders on two machines: cutting, painting */
  TWO = [[8, 2], [7, 9], [1, 4], [5, 4], [3, 2], [7, 8], [4, 1], [2, 7]],
  flowshop = (o, J = TWO) => { let a = 0, b = 0; const r = o.map(j => { const s1 = a; a += J[j][0]; const s2 = Math.max(a, b), idle = s2 - b; b = s2 + J[j][1]; return { j, s1, e1: a, s2, e2: b, idle }; }); return { r, end: b, idle: sum(r.map(x => x.idle)) }; },
  johnson = J => { const n = J.map((_, i) => i); return [...n.filter(j => J[j][0] <= J[j][1]).sort((x, y) => J[x][0] - J[y][0]), ...n.filter(j => J[j][0] > J[j][1]).sort((x, y) => J[y][1] - J[x][1])]; },
  JO = johnson(TWO), SPT2 = [0, 1, 2, 3, 4, 5, 6, 7].sort((a, b) => sum(TWO[a]) - sum(TWO[b])), NUM = a => a.map(j => j + 1).join(', '),
  /* Six orders, six machines: [machine, hours] in the order of the work */
  F6 = [[[2, 1], [0, 3], [1, 6], [3, 7], [5, 3], [4, 6]], [[1, 8], [2, 5], [4, 10], [5, 10], [0, 10], [3, 4]], [[2, 5], [3, 4], [5, 8], [0, 9], [1, 1], [4, 7]], [[1, 5], [0, 5], [2, 5], [3, 3], [4, 8], [5, 9]], [[2, 9], [1, 3], [4, 5], [5, 4], [0, 3], [3, 1]], [[1, 3], [3, 3], [5, 9], [0, 10], [4, 4], [2, 1]]],
  BESTSEQ = [[0, 3, 2, 5, 1, 4], [1, 3, 5, 0, 4, 2], [0, 2, 1, 4, 3, 5], [2, 5, 3, 0, 1, 4], [1, 4, 3, 5, 2, 0], [2, 5, 1, 4, 0, 3]],
  dispatch = key => { const n = F6.length, nx = F6.map(() => 0), rd = F6.map(() => 0), mf = {}, out = []; while (nx.some((v, j) => v < F6[j].length)) { const c = F6.map((J, j) => nx[j] < J.length ? [Math.max(rd[j], mf[J[nx[j]][0]] || 0), j] : null).filter(Boolean), t = Math.min(...c.map(v => v[0])), j = c.filter(v => v[0] === t).map(v => v[1]).sort((a, b) => key(a, nx[a]) - key(b, nx[b]) || a - b)[0], [q, p] = F6[j][nx[j]]; out.push({ j, q, s: t, e: t + p }); rd[j] = mf[q] = t + p; nx[j]++; } return out; },
  fromSeq = seq => { const at = seq.map(() => 0), nx = F6.map(() => 0), rd = F6.map(() => 0), mf = seq.map(() => 0), out = []; while (out.length < 36) for (let q = 0; q < 6; q++) { const j = seq[q][at[q]]; if (j === undefined || F6[j][nx[j]][0] !== q) continue; const s = Math.max(rd[j], mf[q]), e = s + F6[j][nx[j]][1]; out.push({ j, q, s, e }); rd[j] = mf[q] = e; nx[j]++; at[q]++; } return out; },
  span = o => Math.max(...o.map(v => v.e)), rest = (j, k) => sum(F6[j].slice(k).map(v => v[1])),
  SHOP = { a: ['First number first', dispatch(j => j)], s: ['Shortest step first', dispatch((j, k) => F6[j][k][1])], w: ['Most work left first', dispatch((j, k) => -rest(j, k))], b: ['Best plan', fromSeq(BESTSEQ)] },
  /* Mixed sequences: the next piece is the one that keeps the counts closest to the straight line */
  mixed = d => { const N = sum(d), c = d.map(() => 0), o = []; for (let k = 1; k <= N; k++) { let b = -1, v = Infinity; d.forEach((n, x) => { if (c[x] >= n) return; const g = sum(d.map((m, i) => (k * m / N - c[i] - (i === x ? 1 : 0)) ** 2)); if (g < v - 1e-12) { v = g; b = x; } }); c[b]++; o.push(b); } return o; },
  away = (o, d) => { const N = sum(d), c = d.map(() => 0); let m = 0; o.forEach((x, i) => { c[x]++; d.forEach((n, j) => { m = Math.max(m, Math.abs((i + 1) * n / N - c[j])); }); }); return m; },
  DAY = [4, 6], BLOCK = [0, 0, 0, 0, 1, 1, 1, 1, 1, 1], MIX = mixed(DAY), THREE = mixed([4, 2, 1]), LET = o => o.map(x => 'ABC'[x]).join(' '),
  rnd = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; },
  /* Kanban: a box is used about every 48 minutes, and an empty box comes back full after about 4 hours */
  kanban = (n, seed = 3, H = 2000) => { const r = rnd(seed), ex = m => -m * Math.log(1 - r()); let full = n, t = 0, next = .4 + ex(.4), wait = 0, area = 0; const back = [], path = [[0, n]], holes = []; while (t < H) { const b = back.length ? Math.min(...back) : Infinity, e = Math.min(next, b); area += full * (e - t); t = e; if (b <= next) { back.splice(back.indexOf(b), 1); full++; } else if (full > 0) { full--; back.push(t + 3 + 2 * r()); next = t + .4 + ex(.4); } else { const w = b - t; wait += w; next = b; if (t < 60) holes.push([t, Math.min(60, b)]); } if (t < 60) path.push([t, full]); } return { stop: wait / H, avg: area / H, path, holes }; },
  SIM = [['First come, first served', 8.66, .353, 56], ['Shortest work first', 3.71, .105, 483], ['Earliest due date first', 8.17, .289, 47], ['Shortest first, but who has waited 40 hours goes to the front', 4.63, .144, 56]];
Lessons.s13 = { code: 'S13', title: 'Capacity and shop-floor schedules', cpim: 7, lead: 'MRP has ordered 240 hours of welding for a week that has 160. Now you go down into the workshop. How many hours are there really? Which order runs first? Some of these questions have a perfect answer that fits into one sentence, and you will prove it. Others have beaten mathematicians for 26 years. A good planner knows which is which.', strands: ['tech'],
  days: [['How many hours are there?', ['load', 'real', 'move', 'drill1'], 60, 'You will turn a material plan into hours, find out what a department can really do, and make the plan fit.'],
    ['Six orders, one machine', ['order', 'short', 'weight', 'drill2'], 70, 'You will prove which order gives the shortest waiting time, in five lines.'],
    ['Promises', ['due', 'few', 'which', 'drill3'], 65, 'You will minimize the worst delay and the number of late orders, and see why you cannot have both.'],
    ['Two machines', ['gantt', 'johnson', 'proof', 'drill4'], 70, 'You will schedule eight orders on two machines and prove that no plan of 40,320 is better.'],
    ['The whole workshop', ['shop', 'years', 'solve', 'drill5'], 70, 'You will meet a small problem with a long history, and solve it with a model of 40 lines.'],
    ['Cards instead of plans', ['cards', 'mix', 'fits', 'drill6'], 70, 'You will calculate the number of cards for a line that controls itself, and level a day.'],
    ['Ten o\'clock in the morning', ['random', 'bottle', 'report', 'drill7'], 65, 'You will test the rules when nothing goes as planned, and decide where to look first.']],
  sections: [
  /* ================= Part 1 ================= */
  { id: 'load', lens: 'sc', title: 'Turn pieces into hours', html: R`
<p>S12 ended with an impossible plan. The welding shop has 160 hours a week, and a leg needs 0.12 hours.</p>
${tab(['Week', ...WK], [['Legs', ...LEGS.map(v => v ? fmt(v) : '')], ['Hours', ...LEGS.map(v => v ? fmt(v * HL) : '')], ['Free (+) or missing (−)', ...LEGS.map(v => { const d = CAP - v * HL; return d < 0 ? `<b>${fmt(d)}</b>` : '+' + fmt(d); })]])}
<p>This table is called [[capacity requirements planning::The hours that the planned orders need in each department and week. Short: CRP]]. It is a matrix product again (T12): hours per piece times pieces per week. In S11 you did the same roughly, for the finished desks. Now you do it for every order of every part, after MRP. The rough check is for the promise. The exact one is for the work.</p>
<p>Look at the sum. ${fmt(sum(LEGS) * HL)} hours are needed in the weeks 1 to 7, and ${fmt(7 * CAP)} are there. So the problem is not the amount. The problem is that hours, unlike legs, cannot be stored. An hour in which nobody welds in week 4 is gone.</p>
<div data-ask="0"></div>` },
  { id: 'real', lens: 'data', title: 'The number on the paper', html: R`
<p>Before you repair the plan, ask whether the 160 is true. If this number is wrong, all other work is for nothing.</p>
<p>Where do the 160 hours come from? There are 5 welding places and a week of 40 hours, and that makes 200. Then reality begins.</p>
<p>Some of the time nobody works at the place, because of cleaning, meetings, repairs or a missing part. Of 200 hours, 176 are used, so the <b>utilization</b> is 88%. And in these 176 hours, work for only 160 standard hours is finished, because some legs take longer than the standard says. So the <b>efficiency</b> is 91%.</p>
$$5 \cdot 40 \cdot 0.88 \cdot 0.91 = ${fmt(200 * .88 * .91, 0)} \text{ hours}$$
<p>And there is a simpler way that needs no percentages. What has the department finished in the last eight weeks, on average? This is the <b>demonstrated capacity</b> of S11. If both numbers are far apart, believe the second one.</p>
<p>There is one more thing to keep in mind. S17 has shown that a department with 100% load has endless queues. If the work arrives irregularly, plan 85 to 90% of the 160 hours, not 160. The free hours are not lazy. They are the reason why the lead time is one week and not three.</p>
<div data-ask="1"></div>` },
  { id: 'move', lens: 'sc', title: 'Five ways to find 80 hours', html: R`
<p>In week 5, 240 hours are needed and 160 are there. What can you do?</p>
<p>Which one would you try first? A good planner has an order for these answers, from the cheap ones to the expensive ones, and he begins at the top:</p>
<ol><li><b>Earlier.</b> Weld a part of the legs in week 4, which is empty. This costs only a week of storage.</li>
<li><b>Longer.</b> Saturday work. Quick, expensive, and it cannot go on for months.</li>
<li><b>Elsewhere.</b> Send 667 legs to another company. You lose the profit and some control of the quality.</li>
<li><b>Less.</b> Do the desks of week 7 really have to be 500? This is a question for the master schedule.</li>
<li><b>Better.</b> A new clamp saves a minute per leg. This is slow, but it is the only way that stays.</li></ol>
<p>Move legs in the figure until as many weeks as possible fit. Then ask what the figure has not told you.</p>
<div data-fig="load"></div>
<p>With 667 legs one week earlier, week 5 fits, and the same works for week 7. But what about week 3? There, 228 hours are needed. In week 2 there is a problem that the hours do not show, because the tube for these legs arrives only in week 3. On the shelf are 200 m, enough for 266 legs or 32 hours. So ${fmt(228 - 32 - 160)} hours remain, and only the ways 2, 3 and 4 are left.</p>
<p>This is the real difficulty of planning: <b>material and hours must fit at the same time.</b> Whoever plans the material first and the hours later goes in circles. In R1 you learned to put both into one model. For three departments and eight weeks, this is still easy.</p>
<div data-ask="2"></div>` },
  { id: 'drill1', lens: 'math', title: 'Practice: hours and loads', html: R`<div data-drills="0-4"></div>` },
  /* ================= Part 2 ================= */
  { id: 'order', lens: 'sc', title: 'Monday, 7 o\'clock, the paint shop', html: R`
<p>The week fits now. But "in this week" is not an answer for the person who stands at the machine. He asks which order comes first. In front of the only paint line, six orders are waiting. They arrived in this sequence:</p>
${tab(['Order', 'Hours of work', 'Promised at hour'], SIX.map(x => [x[0], x[1], x[2]]))}
<p>Together they need 30 hours. Whatever you do, the last one will be finished at hour 30. So does the sequence matter at all? Try it:</p>
<div data-fig="six"></div>
<p>The sequence does not change the <b>total</b>, but it changes <b>who waits</b>. In the sequence of arrival, the spare part needs one hour of work and waits 21 hours for it. The average order is finished after ${fmt(one(FCFS).mean, 1)} hours.</p>
<div data-ask="3"></div>` },
  { id: 'short', lens: 'math', title: 'Short things first: a proof', html: R`
<p>Which sequence gives the smallest average time? You have a feeling that the short ones should go first. But feelings are cheap, so here is a proof that you can use for half of the problems in this lesson.</p>
<p>Take any sequence. Assume that somewhere a longer order $i$ stands directly before a shorter one $j$, so $p_i > p_j$. Let $t$ be the time when $i$ starts. Now swap only these two, and compare when they are finished:</p>
${tab(['', 'First is finished', 'Second is finished', 'Sum'], [['$i$ before $j$', '$t + p_i$', '$t + p_i + p_j$', '$2t + 2p_i + p_j$'], ['$j$ before $i$', '$t + p_j$', '$t + p_j + p_i$', '$2t + 2p_j + p_i$']])}
<p>All orders before and after them do not notice anything. The sum has changed by</p>
$$(2p_i + p_j) - (2p_j + p_i) = p_i - p_j > 0$$
<p>So the swap makes the plan better. Therefore a sequence in which a longer order stands directly before a shorter one can never be the best. Only one kind of sequence has no such pair: sorted from short to long. $\blacksquare$</p>
<p>This rule is called [[shortest processing time::Do the shortest work first. It gives the smallest average time in the shop. Short: SPT]]. Smith proved it in 1956, in a paper of eight pages. {{smi}} Test it on the smallest case, two orders with 9 hours and 1 hour. If the long one goes first, they are finished at 9 and 10. If the short one goes first, they are finished at 1 and 10. The last one does not notice anything, and the first one wins 8 hours. For our six orders it gives</p>
$$\text{average time: } ${fmt(one(FCFS).mean, 1)} \to ${fmt(one(SPT).mean, 1)} \text{ hours}$$
<p>One third less, without any new machine. And by Little's law (S2), a shorter average time means less work in the shop at the same output. The rule that is good for the average customer is also good for the floor space.</p>
<p>Remember how the proof works, because you will need it twice more: <b>look at two neighbors, swap them, and ask who gains.</b> It is called an exchange argument.</p>
<div data-ask="4"></div>
<div data-run="0"></div>` },
  { id: 'weight', lens: 'math', title: 'When some orders are more important', html: R`
<p>The rule has treated the spare part and the hotel as equals, but not all customers are equal. Give each order a weight $w$, for example the money that a waiting hour costs. We want the smallest sum of $w \cdot C$, where $C$ is the time when the order is finished. Swap two neighbors again:</p>
<p>If $j$ goes before $i$, then $i$ is finished $p_j$ later, which costs $w_i p_j$. And $j$ is finished $p_i$ earlier, which saves $w_j p_i$. The swap is worth it if</p>
$$w_j\,p_i > w_i\,p_j \quad\Leftrightarrow\quad \boxed{\;\frac{w_j}{p_j} > \frac{w_i}{p_i}\;}$$
<p>So sort by <b>weight per hour</b>, the largest first. Three orders: 6 hours with weight 12, 2 hours with weight 6, 5 hours with weight 5. The ratios are 2, 3 and 1. The second one goes first, then the first, then the third. Test the edges. If all weights are equal, the rule becomes "shortest first". If all orders take the same time, it becomes "most important first". So our first rule was only a special case.</p>
<p>You have met this number before. In R0 the van took the boxes with the highest profit per kilogram, and a scarce machine should make the product with the highest profit <b>per hour of the bottleneck</b>. It is one idea: if something is scarce, divide by it.</p>
<div data-ask="5"></div>` },
  { id: 'drill2', lens: 'math', title: 'Practice: sequences', html: R`<div data-drills="5-9"></div>` },
  /* ================= Part 3 ================= */
  { id: 'due', lens: 'math', title: 'Nobody should wait too long', html: R`
<p>"Short things first" has a victim. The school has the longest order, so it is always last. It gets its shelves at hour 30, and they were promised for hour 18. The average is wonderful, and the director is on the phone.</p>
<p>So take another goal. The [[lateness::The time when an order is finished minus the time that was promised. Negative means too early]] of an order is $L = C - d$. We want the <b>largest</b> lateness to be as small as possible. Swap two neighbors once more. Let $i$ stand directly before $j$, although $j$ is promised earlier, so $d_j < d_i$. Together they are finished at time $T$.</p>
<p>Who gains, and who loses? Before the swap, $j$ is second and has the lateness $T - d_j$. After the swap, $i$ is second. Its lateness is $T - d_i$, and this is <b>smaller</b> than $T - d_j$, because $d_i$ is larger. And $j$ is now finished earlier than before.</p>
<p>So after the swap, both are below the old worst value. The largest lateness has not become worse. Repeat this until no such pair is left, and you arrive at the sequence that is sorted by due date. It is at least as good as any other. $\blacksquare$</p>
<p>This is the rule [[earliest due date::Do first what was promised first. It makes the largest lateness as small as possible. Short: EDD]], usually credited to Jackson, 1955. It does not even look at how long the work takes.</p>
<div data-ask="6"></div>` },
  { id: 'few', lens: 'math', title: 'As few angry customers as possible', html: R`
<p>We have a proof, so we should be satisfied. But look at what it has brought. Sorted by due date, the worst delay is only ${one(EDD).max} hours, but ${one(EDD).n} of 6 orders are late. Everybody waits a little. With "short things first" only ${one(SPT).n} were late, but one of them by ${one(SPT).max} hours.</p>
<p>What is the smallest number of late orders? Moore published a method for this in 1968. {{moo}} Its short form, which everybody uses today, comes from Hodgson:</p>
<ol><li>Sort by due date and add the orders one after the other.</li>
<li>When an order would be late, remove the <b>longest</b> of all orders that you have taken so far. (Not the late one!)</li>
<li>Go on. At the end, do the removed ones after all others.</li></ol>
<p>Go through the orders by due date. The hotel needs 5 hours, so it is finished at 5, and 9 was promised. The café needs 7 and is finished at 12, but 11 was promised, so it is late. The longest order so far is the café itself, so it goes out. Then the school is finished at 14, the spare part at 15, the shop at 21 and the sample at 23, all in time.</p>
<p><b>Only one order is late.</b> The café gets its tables at hour 30, 19 hours late. Why remove the longest? One order must be sacrificed in any case, because up to this point there is too much work. If you give up the longest, you win the most hours for all the others. This is the idea of the proof.</p>
<div data-ask="7"></div>
<div data-run="1"></div>` },
  { id: 'which', lens: 'sc', title: 'Four plans, four winners', html: R`
<p>We have three goals, three rules and three proofs. Now put all plans on one page. The best number of each column is bold:</p>
${(() => { const L = [['As they came', one(FCFS)], ['Shortest first', one(SPT)], ['Earliest due date', one(EDD)], ['Moore: fewest late', one(MOORE)], ['Smallest sum of delays', TARD]], f = ['mean', 'max', 'n', 'tard'], m = f.map(k => Math.min(...L.map(v => v[1][k]))); return tab(['Sequence', 'Average time', 'Worst delay', 'Late orders', 'Sum of all delays'], L.map(([n, v]) => [n, ...f.map((k, i) => { const t = fmt(v[k], k === 'mean' ? 1 : 0); return Math.abs(v[k] - m[i]) < 1e-9 ? `<b>${t}</b>` : t; })])); })()}
<p>Each rule wins exactly one column. <b>There is no best sequence. There is only a best sequence for a goal.</b> When two planners fight about the sequence, they nearly always fight about the goal, but they do not notice it.</p>
<p>The last column sounds the most reasonable: the sum of all delays. Our 720 sequences can all be tested, so we know the best one (${TARD.o.map(j => SIX[j][0].toLowerCase()).join(', ')}). But is there a simple rule for it, like the other three? People looked for one for decades. In 1990, Du and Leung proved that this problem is <b>NP-hard</b>. {{dul}} This means: if you find a method that is always right and fast even for very many orders, you have solved one of the most famous open questions of mathematics.</p>
<p>Look at how thin the border is. For the worst delay, one line of sorting is enough. For the number of delays, you need a page of Moore. For the sum of delays, probably no fast method will ever exist. You cannot see this from the question, so you must know it, or prove it.</p>
<div data-ask="8"></div>
<div data-essay="0"></div>` },
  { id: 'drill3', lens: 'math', title: 'Practice: due dates', html: R`<div data-drills="10-14"></div>` },
  /* ================= Part 4 ================= */
  { id: 'gantt', lens: 'sc', title: 'First cut, then paint', html: R`
<p>One machine was already full of surprises. A desk needs more than one.</p>
<p>Now each order needs two machines, always in the same direction: first the saw, then the paint line. Eight orders wait. An order can be painted only when it is cut, and each machine does one order at a time.</p>
${tab(['Order', 1, 2, 3, 4, 5, 6, 7, 8], [['Cutting, hours', ...TWO.map(v => v[0])], ['Painting, hours', ...TWO.map(v => v[1])]])}
<p>The goal is the [[makespan::The time from the start of the first order to the end of the last one]]: when can everybody go home? A picture with one line per machine and time to the right is called a [[Gantt chart::A picture of a schedule: one line for each machine, and bars that show which order runs when]]. Click two orders to swap them.</p>
<div data-fig="gantt"></div>
<p>The saw never waits. It works for ${sum(TWO.map(v => v[0]))} hours without a break. The paint line has ${sum(TWO.map(v => v[1]))} hours of work, but it must wait until something is cut. The white gaps are the whole problem. In the sequence 1 to 8 they add up to ${flowshop([0, 1, 2, 3, 4, 5, 6, 7]).idle} hours, and the last order is finished at hour ${flowshop([0, 1, 2, 3, 4, 5, 6, 7]).end}.</p>
<div data-ask="9"></div>` },
  { id: 'johnson', lens: 'math', title: 'Johnson\'s rule', html: R`
<p>How do you feed the paint line? At the beginning it is hungry. So start with orders that are cut <b>quickly</b> and need <b>long</b> painting: they build a reserve in front of the paint line. At the end, it is the other way round. The saw must finish early, and what is left to paint should be short.</p>
<p>Johnson made an exact rule from this in 1954. {{jsn}} Let $a$ be the time on the first machine and $b$ on the second one.</p>
<ol><li>Two groups: orders with $a \le b$, and orders with $a > b$.</li>
<li>First the first group, sorted by $a$, the smallest first.</li>
<li>Then the second group, sorted by $b$, the <b>largest</b> first.</li></ol>
<p>Now take our eight orders. The first group has order 3 (1 hour), 8 (2), and then 2 and 6 (7 each). The second group has 4 (4), then 1 and 5 (2 each), and 7 (1). So the sequence is ${NUM(JO)}, and it ends at hour <b>${flowshop(JO).end}</b>. That is ${50 - flowshop(JO).end} hours less than 1 to 8, and the paint line waits only at the very beginning, for one hour.</p>
<p>And "short things first", the hero of Part 2? It ends at hour ${flowshop(SPT2).end}. A rule that is perfect for one goal and one machine can be poor for the next one.</p>
<div data-ask="10"></div>
<div data-run="2"></div>` },
  { id: 'proof', lens: 'math', title: 'How do you know that 38 is the best?', html: R`
<p>The rule was given to you without a reason. Should you believe it? There are $8! = 40{,}320$ sequences, and a computer can test them all. It finds that 48 of them reach 38 hours, that the average is 46.5, and the worst 55. But you do not need a computer, because there is a proof in two lines.</p>
<p>The saw needs $8 + 7 + 1 + 5 + 3 + 7 + 4 + 2 = 37$ hours. After the last cut, this last order must still be painted, and the shortest painting takes 1 hour. So <b>no plan can be shorter than $37 + 1 = 38$.</b> And we have a plan with 38, so it is one of the best.</p>
<p>Such a number is called a [[lower bound::A value that no solution can go below. If a solution reaches it, the solution is proved to be the best]]. It is one of the most useful tools in optimization, and you have used it already: in R2 the last line of the simplex method was a bound, and in R4 bounds will do most of the work. A plan without a bound is only a plan. You never know what you are missing.</p>
<p>In general the bound can be a little too low. That Johnson's rule is <b>always</b> the best is shown with the exchange argument again. For two neighbors $i$ and $j$, whatever happens before them, $i$ before $j$ is at least as good if</p>
$$\min(a_i, b_j) \le \min(a_j, b_i)$$
<p>Read it: compare the two "bad" times, a long first cut and a long last painting. The rule with the two groups is this condition, put into words. With three machines everything ends. There is no such rule, and the problem is hard again.</p>
<div data-ask="11"></div>` },
  { id: 'drill4', lens: 'math', title: 'Practice: two machines', html: R`<div data-drills="15-18"></div>` },
  /* ================= Part 5 ================= */
  { id: 'shop', lens: 'sc', title: 'Every order takes its own way', html: R`
<p>Two machines had a perfect rule, because all orders walk in the same direction. In a real workshop, they do not. A cabinet goes from the saw to the drill to the paint line. A repair starts at the paint line and goes back to the drill. Each order has its own list of machines. This is called a <b>job shop</b>.</p>
<p>Here is a small one: six orders, six machines, each order visits each machine once. All together 36 steps. Every step must wait for two things: its own order must be ready with the step before, and the machine must be free.</p>
<p>Before you compare the rules in the figure, bet on one of them. Remember how good "shortest first" was with one machine.</p>
<div data-fig="shop"></div>
<p>In practice, nobody makes a complete plan. When a machine becomes free, the worker looks at the queue and takes one order by a simple rule. Such a [[dispatching rule::A simple rule that decides which waiting order a free machine takes next]] needs no computer. The picture shows what this costs. The best plan needs 55 hours. "Most work left first" needs ${span(SHOP.w[1])}, a good result. "Shortest step first" needs ${span(SHOP.s[1])}, which is 60% more. The short orders run away, and at the end the long ones are alone in an empty hall.</p>
<div data-ask="12"></div>` },
  { id: 'years', lens: 'math', title: 'Ten orders, ten machines, 26 years', html: R`
<p>This little problem comes from a book of 1963. In the same place stood a second one, with 10 orders and 10 machines. It fits on half a page. You could write it on a napkin.</p>
<p>Nobody could solve it. People found plans, and then better plans, but nobody could prove that there was no better one. The computers became a thousand times faster, and the problem stayed open. In 1989, after 26 years, Carlier and Pinson published an algorithm that finished it. {{cap}}</p>
<p>Why is it so difficult? At one machine with 10 orders there are $10! = 3.6$ million sequences. With 10 machines, each one has its own sequence, so the numbers are multiplied:</p>
$$(10!)^{10} \approx 4 \cdot 10^{65}$$
<p>Most of them are not even possible. But this is not the real reason. The simplex method also has a huge number of corners and is fast. The reason is that every step hangs on every other step. If you move one bar by an hour, a bar on another machine moves, and then one on a third. No neighbor swap tells you who gains, because the swap changes things far away. The exchange argument is dead, and nothing as simple has replaced it.</p>
<p>What did Carlier and Pinson do? They looked at one machine at a time, calculated a good lower bound for it, and used this bound to throw away whole families of plans at once. This is called branch and bound, and it is the subject of R4.</p>
<div data-ask="13"></div>` },
  { id: 'solve', lens: 'tech', title: 'Forty lines for thirty-six bars', html: R`
<p>The large problem took 26 years. The small one is easy today, and you can write the model yourself. The decisions are the start times $s$. The first rule is easy: a step starts after the step before it.</p>
<p>The second rule is new. On each machine, two orders $i$ and $j$ must not overlap. So <b>either</b> $i$ is finished before $j$ starts, <b>or</b> the other way round. A linear model has no "or", but you can make one with a yes-or-no variable $y$ and a large number $M$:</p>
$$s_i + p_i \le s_j + M(1 - y) \qquad\qquad s_j + p_j \le s_i + M y$$
<p>If $y = 1$, the first line is a real rule, and $i$ comes first. The second line then says $s_j + p_j \le s_i + M$, which is always true. If $y = 0$, it is the other way round. You need one variable for each pair on each machine, so $6 \cdot 15 = 90$ questions with yes or no.</p>
<p>The solver needs some seconds and says 55. It has also proved that 54 is impossible. With the 10 by 10 problem, please do not wait for it on this page.</p>
<p>You will use the trick "either, or" again and again: for trucks, for shifts, for projects. Choose $M$ as small as you can. A value that is safe here is the sum of all times. But a smaller one makes the solver faster, because the lines are closer to the truth.</p>
<div data-ask="14"></div>
<div data-run="3"></div>` },
  { id: 'drill5', lens: 'math', title: 'Practice: workshops', html: R`<div data-drills="19-22"></div>` },
  /* ================= Part 6 ================= */
  { id: 'cards', lens: 'sc', title: 'A line that controls itself', html: R`
<p>We have made the plan cleverer and cleverer. Is it possible that the workshop needs no plan at all, at least for the next hour?</p>
<p>At Toyota, people asked a different question. Why does a computer in an office tell the welder what to do, if the assembly next door knows exactly what it needs?</p>
<p>So they turned the direction round. The legs stand next to the assembly in boxes of 20. On each box there is a card, in Japanese <i>kanban</i>. When the assembly opens a box, the card goes back to the welding shop. For the welder, the card is an order: "20 legs, please". <b>No card, no work.</b> So the day needs no plan, no table and no message. The first complete description in English, from 1977, was written by four people of Toyota. {{sug}}</p>
<p>How many cards do you need? It is Little's law again. The assembly uses $d$ legs an hour. From the moment when a card goes back until the full box stands there again, $T$ hours pass. During this time $d \cdot T$ legs are used, and they must be in the boxes. Add a share $\alpha$ for surprises, and divide by the box:</p>
$$\boxed{\;n = \frac{d \cdot T \cdot (1 + \alpha)}{\text{pieces per box}}\;} \qquad \frac{25 \cdot 4 \cdot 1.2}{20} = 6 \text{ cards}$$
<p>Test the parts of the formula. If the box comes back twice as fast, half of the cards are enough. If the boxes are half as large, you need twice as many cards, for the same number of legs. Now remove cards in the figure until the assembly waits too often for your taste.</p>
<div data-fig="cards"></div>
<p>With 5 cards, exactly the average, the assembly stands still for ${pc(kanban(5).stop)} of the time. With 7 for only ${pc(kanban(7).stop)}. So $\alpha$ is a safety stock, and it has the same shape as in S7: each further card helps less.</p>
<p>The most important thing is what the cards <b>limit</b>. With 6 cards there can never be more than 120 legs, whatever happens. If the assembly stops, the welder stops some hours later, when all boxes are full. In a system with a plan, he would weld until the hall is full. Hopp and Spearman say that this is the true meaning of "pull": not the card, but the limit for the work in the shop. {{hop}}</p>
<div data-ask="15"></div>` },
  { id: 'mix', lens: 'math', title: 'Small, large, large, small', html: R`
<p>Cards need calm. If the assembly takes nothing for a week and then 2,000 legs at once, the welder gets no card for days and then 100 cards in one morning. So the rhythm "all desks in the odd weeks" from S11 cannot stay. Can we make <b>both</b> desks on <b>every</b> day?</p>
<p>This needs short setups, but then it is possible to mix. Per day we need 20 small desks (A) and 30 large ones (B), that is 2 to 3. Do not make 20 A and then 30 B, but repeat a small pattern:</p>
$$\text{${LET(MIX)}}$$
<p>How do you find such a pattern, if there are more than two kinds? Imagine a straight line for each product: after $k$ pieces, exactly its fair share should be finished. Before each piece, ask: <b>which product brings the counts closest to the lines?</b> Close means the smallest sum of squares. Toyota used a method of this kind, and Miltenburg made a theory of it. {{mil}} For 4 A, 2 B and 1 C it gives ${LET(THREE)}.</p>
<div data-fig="mix"></div>
<p>In blocks, the count is up to ${fmt(away(BLOCK, DAY), 1)} pieces away from the line. In the mixture only ${fmt(away(MIX, DAY), 1)}. For the parts this means: the beam, which only the large desk needs, is not used for hours and then without a break, but steadily. The welder of the beams has the same work in every hour. This leveling is called <i>heijunka</i>. It is the condition for the cards, not a decoration.</p>
<div data-ask="16"></div>
<div data-run="4"></div>` },
  { id: 'fits', lens: 'sc', title: 'When cards work, and when they do not', html: R`
<p>After a visit to Japan, many factories in the world printed cards. In many of them the cards disappeared again after a year. The reasons can be read from the formula:</p>
${tab(['Condition', 'What happens without it'], [['Steady need, day by day', 'A jump of the need is a wave of empty boxes'], ['Short setups', 'The welder waits until he has 10 cards for the same part. Then $T$ is a week, and $n$ explodes'], ['Good quality', 'A box with 3 bad legs stops the assembly, because no reserve is there'], ['Few different parts', 'Each part needs its own boxes. With 5,000 variants the hall is full of boxes that nobody opens']])}
<p>For a special cabinet that is sold twice a year, a card makes no sense, because it would keep one box of special doors ready for months. Here MRP is right. So most factories do both: <b>MRP orders the steel weeks ahead and calculates how many cards are needed. The cards then control the day.</b></p>
<p>And one more thought. People at Toyota did not take the setup, the errors and the breakdowns as given. When the line runs well with 7 cards, they take one away and look at what breaks. Then they repair the reason. In this way the cards are not only a control. They are a lamp that shows the next problem.</p>
<div data-ask="17"></div>` },
  { id: 'drill6', lens: 'math', title: 'Practice: cards and mixtures', html: R`<div data-drills="23-27"></div>` },
  /* ================= Part 7 ================= */
  { id: 'random', lens: 'data', title: 'New orders at every moment', html: R`
<p>There is one more reason why perfect plans disappoint. Until now, all orders were there at 7 o'clock and all times were known. At 10 o'clock an urgent order arrives, the saw is broken, and your perfect plan is old. So how good are the simple rules, if work arrives all the time? Let one machine run with a load of 90%, with 100,000 random orders. Each one gets a due date: its own work plus 0 to 20 hours. Which rule do you expect to win, and who will pay for it?</p>
${tab(['Rule', 'Average hours in the shop', 'Late', 'Worst delay, hours'], SIM.map(v => [v[0], fmt(v[1], 1), pc(v[2]), fmt(v[3])]))}
<p>"Shortest first" is amazing. An order needs less than half of the time, and only a third as many orders are late, although the rule never looks at a due date. Then look at the last column. One order waited for <b>${SIM[1][3]} hours</b>. It was long, and there was always something shorter. Nobody decided to forget this customer. The rule did it.</p>
<p>The last line is the engineer's answer: take the good rule, and put a limit on the harm. Shortest first, but whoever has waited for 40 hours goes to the front. The average is still nearly half, and the worst case is as good as with a fair queue.</p>
<p>Keep this pattern in mind, because averages hide victims. Whenever a rule wins clearly on average, look for the one who pays.</p>
<div data-ask="18"></div>
<div data-run="5"></div>` },
  { id: 'bottle', lens: 'sc', title: 'Where to look first', html: R`
<p>A workshop has 12 machines, and you cannot plan all of them well. Which one deserves your attention?</p>
<p>In almost every workshop one machine has the most work compared with its hours. This is the [[bottleneck::The department with the highest load. It decides how much the whole factory can finish]] of R0 and S17. An hour that is lost there is an hour lost for the whole factory. An hour that is lost at another machine is nothing: it would have waited later anyway. So:</p>
<ol><li><b>Make a real schedule only for the bottleneck.</b> With the rules of this lesson and a good look at the setups.</li>
<li><b>Keep a small reserve in front of it.</b> It must never wait for work.</li>
<li><b>Let in only as much work as the bottleneck can finish.</b> All other machines work when something is there, in the sequence of arrival. They have enough hours.</li></ol>
<p>In the literature this is called "drum, buffer, rope": the bottleneck beats the rhythm, the reserve protects it, and the rope holds back the beginning of the line. It is close to the cards, but with <b>one</b> limit for the whole way and not one for each part.</p>
<p>To see whether it works, you need only a small table per week: hours that came in, hours that went out, and the queue. If more goes in than out, the queue grows, and by Little's law the lead time grows with it. No sequence in the world can repair this. First close the tap.</p>
${tab(['Week', 1, 2, 3, 4], [['Work in, hours', 170, 165, 180, 140], ['Work out, hours', 155, 160, 158, 160], ['Queue at the end (start: 160)', 175, 180, 202, 182]])}
<div data-ask="19"></div>` },
  { id: 'report', lens: 'sc', title: 'The meeting at the machine', html: R`
<p>Every morning at 7:15, there is a meeting of ten minutes, standing. What does the planner say? He does not read "the schedule" aloud. He says three things: what stopped yesterday, what must not stop today, and who decides if something goes wrong.</p>
<p>Your tools of this lesson, with the question that belongs to each of them:</p>
${tab(['If the question is', 'then', 'and it is'], [['How long do orders stay on average?', 'shortest first', 'proved'], ['How late is the unluckiest customer?', 'earliest due date first', 'proved'], ['How many are late?', 'Moore', 'proved'], ['When can we go home (two machines)?', 'Johnson', 'proved'], ['Everything else', 'a rule, a model, or a good guess with a bound', 'not proved. Measure it']])}
<p>And one warning at the end. A schedule that is 100% full is already late, because something always happens (S17). A good schedule for the bottleneck is 85% full, stands on one page, and is understood by the person who works with it. If he laughs when he sees it, ask him why. He knows something that is not in your data.</p>
<div data-ask="20"></div>
<div data-essay="1"></div>
<div data-essay="2"></div>` },
  { id: 'drill7', lens: 'math', title: 'Practice: the live workshop', html: R`<div data-drills="28-31"></div>` }],
  mine: [[R`Explain it`, R`Prove to a friend with two dishes in one kitchen, 40 minutes and 5 minutes, why the short one should be cooked first. Then name the goal for which your proof is worthless.`], [R`Use it`, R`Write down your open tasks with their hours and their dates. Sort them once by length and once by date. For which goal is each list the best, and which one do you follow in reality?`], [R`Doubt it`, R`A supplier says: "On average our orders are finished in four days, better than ever." Which rule may stand behind this number, and which customer would you like to talk to?`]],
  asks: [
    { q: 'A week has 1,200 legs with 0.12 hours and 300 beams with 0.2 hours. The department has 160 hours. How many hours are missing?', num: 44, tol: .01, hint: 'Add the hours of both parts.', why: '$144 + 60 = 204$, and $204 - 160 = 44$.' },
    { q: 'On paper a department has 300 hours. Utilization 80%, efficiency 95%. How many standard hours can you plan at most?', num: 228, tol: .01, hint: 'Multiply all three.', why: '$300 \\cdot 0.8 \\cdot 0.95 = 228$. And to keep the queues short, plan a little less.' },
    { q: 'Why can the legs of week 3 not simply be welded in week 2?', opts: [['The tube arrives only in week 3', 'Hours without material are as useless as material without hours.'], ['Week 2 has no free hours', 'It has 160 free hours.'], ['The legs would be too old', 'A leg can wait for a week.']] },
    { q: 'What does the sequence change, if all work is known and one machine does everything?', opts: [['Who waits how long', 'The end of the last order is always the same.'], ['The total time', 'It is the sum of all hours, in any sequence.'], ['The work of each order', 'Only if there are setups between them.']] },
    { q: 'Three orders with 8, 1 and 3 hours. What is the smallest possible average time until an order is finished?', num: 17 / 3, tol: .01, hint: 'Sort: 1, 3, 8. Then add up: 1, 4, 12.', why: '$(1 + 4 + 12)/3 = 5.67$. In the sequence 8, 1, 3 it would be $29/3 = 9.67$.' },
    { q: 'Order A: 4 hours, weight 10. Order B: 3 hours, weight 9. Order C: 1 hour, weight 2. Which one goes first?', opts: [['B', '$9/3 = 3$ is more than $10/4 = 2.5$ and $2/1 = 2$.'], ['A', 'It has the largest weight, but it also blocks the machine the longest.'], ['C', 'It is the shortest, but not important enough.']] },
    { q: 'What does the rule "earliest due date first" not look at?', opts: [['How long the work takes', 'This is surprising, but the proof never uses $p$.'], ['The promise', 'It is the only thing that it looks at.'], ['The number of orders', 'It sorts all of them.']] },
    { q: 'In the method of Moore, which order do you remove when somebody would be late?', opts: [['The longest one so far', 'It gives back the most time to all others.'], ['The one that would be late', 'Perhaps it is very short, and then you win nearly nothing.'], ['The one with the latest promise', 'This one is not the problem.']] },
    { q: 'Two planners disagree. One says "shortest first", the other "earliest due date first". What do you ask?', opts: [['What do we want to be small: the average time or the worst delay?', 'After this question the answer is a theorem.'], ['Who has more experience?', 'Both rules are proved. Experience does not decide this.'], ['Can we take a mixture?', 'Perhaps, but first you must know the goal.']] },
    { q: 'Order 1 needs 3 hours of cutting and 5 of painting, order 2 needs 6 and 2. In the sequence 1, 2: at which hour is everything finished?', num: 11, tol: .01, hint: 'Order 2 is cut from hour 3 to 9. The paint line is free from hour 8.', why: 'Order 1 is painted from 3 to 8. Order 2 is ready at 9 and is painted until 11.' },
    { q: 'Which order goes first by Johnson\'s rule: (4, 6), (2, 3), (1, 1)?', opts: [['(1, 1)', 'All three have $a \\le b$, so they are sorted by $a$: 1, 2, 4.'], ['(4, 6)', 'It has the longest painting, but its cut is long, too.'], ['(2, 3)', 'It is the second one.']] },
    { q: 'You have a plan with 52 hours, and you can prove that no plan is shorter than 50. What do you know?', opts: [['Your plan is at most 2 hours away from the best one', 'This is often enough to stop.'], ['Your plan is not the best one', 'Perhaps it is. The bound could be too low.'], ['There is a plan with 50 hours', 'A bound does not promise that anybody reaches it.']] },
    { q: 'Why is "shortest step first" so bad here, although it was perfect for one machine?', opts: [['The goal is now the end of the last order, and the long orders are left for the end', 'Another goal and another shop.'], ['Because the steps are too short', 'They are between 1 and 10 hours.'], ['Because the machines are different', 'This alone is not the reason.']] },
    { q: 'What was missing for 26 years?', opts: [['The proof that no plan is better', 'Good plans were known earlier.'], ['A plan', 'There were many plans.'], ['A computer that can store 10 orders', 'Even the computers of 1963 could do this.']] },
    { q: 'In the pair of rules with $M$, what does $y = 0$ mean?', opts: [['$j$ comes before $i$', 'Then the second line is active, and the first one is always true.'], ['$i$ comes before $j$', 'This is $y = 1$.'], ['Both run at the same time', 'Exactly this is forbidden in both cases.']] },
    { q: 'The assembly uses 60 screws an hour. A card needs 5 hours to come back with a full box of 50 screws. Add 25%. How many cards?', num: 8, tol: .01, hint: '$60 \\cdot 5 \\cdot 1.25 / 50$', why: '$375/50 = 7.5$, so 8 cards.' },
    { q: 'What does leveling do for the department that makes the parts?', opts: [['It gets the same small need in every hour', 'So it needs neither overtime nor a full shelf.'], ['It has to make more parts', 'The number is the same.'], ['It can use larger lots', 'The other way round: it needs smaller ones.']] },
    { q: 'For which part would you use cards?', opts: [['A screw that is used every hour in the same amount', 'Steady need, one kind, always the same box.'], ['A special door that is ordered twice a year', 'One box would wait for months.'], ['The tube with a delivery time of 4 weeks from abroad', 'With $T$ = 4 weeks you would need a mountain of boxes. Plan it.']] },
    { q: 'What is the hidden danger of "shortest first" when new work arrives all the time?', opts: [['A long order may never get its turn', 'There is always something shorter. You need a limit.'], ['The machine works more slowly', 'It has the same speed in every sequence.'], ['The average time grows', 'It is the smallest of all.']] },
    { q: 'A machine that is not the bottleneck stands still for an hour. What did the factory lose?', opts: [['Nothing, if the reserve in front of the bottleneck did not run out', 'This is why you do not run after every idle machine.'], ['One hour of production', 'This is true only for the bottleneck.'], ['The salary of one hour', 'It is paid in any case.']] },
    { q: 'The worker laughs about your schedule. What do you do?', opts: [['Ask him what he knows that is not in the data', 'Perhaps this paint must dry for a night.'], ['Explain Johnson\'s rule to him', 'Later, perhaps. First listen.'], ['Nothing, the proof is correct', 'The proof is correct for the model. He works in the hall.']] }],
  essays: [
    { q: 'The head of the paint shop says: "I do the orders in the sequence in which they come. This is fair." Convince him to try something else, in 80 to 140 words. Use the six orders, and be honest about the disadvantage.', min: 40, answer: R`<p>Your way is fair, and nobody can complain. But look at Monday. The spare part needs one hour and was finished after 22 hours, because the shelves for the school were before it. On average an order was finished after 19 hours.</p><p>If we do the short things first, the average is 13 hours, with the same people and the same line. Most customers get their things on the same day.</p><p>There is one disadvantage. The school would be last and 12 hours late. So I suggest a rule with a limit: short things first, but whoever has waited longer than a day goes to the front.</p><p>Could we try it for two weeks and write down how many orders are late?</p>`, points: ['You took his argument seriously.', 'You used numbers of the six orders.', 'You named the one who loses, and what you do about it.', 'You suggested a test and not a law.'] },
    { q: 'Your boss has read about Japan and wants cards for all 5,000 parts by summer. Answer in 90 to 150 words: where you would start, where not, and what must be true before.', min: 45, answer: R`<p>I like the idea, and I would start with one place: the legs between welding and assembly. They are needed every hour, they fit into boxes of 20, and there are only two kinds. By my calculation 7 cards are enough, so at most 140 legs would stand there. Today there are up to 2,000.</p><p>Two things must be true first. The assembly must build both desks every day and not one week for each. And the welding shop needs a setup of a few minutes.</p><p>I would not use cards for special parts that we need twice a year, and not for the steel that takes four weeks to arrive. There the computer plan is better.</p><p>If the legs run well for two months, we choose the next ten parts together.</p>`, points: ['You started with one part and gave the reason.', 'You gave a number of cards and what it means.', 'You named the conditions: steady need and short setups.', 'You said for which parts cards are wrong.'] },
    { q: 'Look at the table with work in and work out. Write a message of 60 to 110 words to the sales department. Explain why the lead time has grown, and what you ask for.', min: 32, answer: R`<p>In the last four weeks we have accepted 655 hours of work, and the paint line has finished 633. So the queue has grown from 160 to 182 hours. This is why a new order now takes more than a week.</p><p>We cannot repair this with a better sequence. If we do one order earlier, another one is later.</p><p>I ask you for two things. For the next three weeks, please promise two weeks and not one. And please call me before you accept an order with more than 20 hours of painting. When the queue is below 120 hours, I will tell you, and we go back to one week.</p>`, points: ['You used in, out and the queue, not a feeling.', 'You explained why a sequence does not help.', 'You asked for something concrete with an end.', 'You did not blame anybody.'] }],
  runs: [
    { task: 'Six orders, 720 sequences. Complete the two rules as sorting keys. Then let the program test all sequences and look whether the proofs are right.', start: R`
from itertools import permutations
orders = {"Hotel": (5, 9), "School": (9, 18), "Cafe": (7, 11),
          "Spare part": (1, 20), "Sample": (2, 26), "Shop": (6, 23)}      # hours, due

def measure(sequence):
    t, done, late = 0, [], []
    for name in sequence:
        hours, due = orders[name]
        t += hours
        done.append(t)
        late.append(t - due)
    return sum(done) / len(done), max(late), sum(x > 0 for x in late)

shortest = sorted(orders, key=lambda name:             )
earliest = sorted(orders, key=lambda name:             )
print("as they came  ", measure(orders))
print("shortest first", measure(shortest), shortest)
print("earliest due  ", measure(earliest), earliest)

everything = [measure(p) for p in permutations(orders)]
print("best average :", min(m[0] for m in everything))
print("best worst   :", min(m[1] for m in everything))
print("fewest late  :", min(m[2] for m in everything))`, check: R`
assert shortest[:3] == ["Spare part", "Sample", "Hotel"], "Shortest first: the key is orders[name][0]"
assert earliest[:3] == ["Hotel", "Cafe", "School"], "Earliest due date: the key is orders[name][1]"
assert abs(measure(shortest)[0] - min(m[0] for m in everything)) < 1e-9
assert measure(earliest)[1] == min(m[1] for m in everything)`, hint: '<code>orders[name][0]</code> and <code>orders[name][1]</code>', answer: R`
from itertools import permutations
orders = {"Hotel": (5, 9), "School": (9, 18), "Cafe": (7, 11),
          "Spare part": (1, 20), "Sample": (2, 26), "Shop": (6, 23)}      # hours, due

def measure(sequence):
    t, done, late = 0, [], []
    for name in sequence:
        hours, due = orders[name]
        t += hours
        done.append(t)
        late.append(t - due)
    return sum(done) / len(done), max(late), sum(x > 0 for x in late)

shortest = sorted(orders, key=lambda name: orders[name][0])
earliest = sorted(orders, key=lambda name: orders[name][1])
print("as they came  ", measure(orders))
print("shortest first", measure(shortest), shortest)
print("earliest due  ", measure(earliest), earliest)

everything = [measure(p) for p in permutations(orders)]
print("best average :", min(m[0] for m in everything))
print("best worst   :", min(m[1] for m in everything))
print("fewest late  :", min(m[2] for m in everything))`, done: 'Both rules reach the best value of all 720. But the fewest late orders is 1, and none of the two rules finds it. That is the next program.' },
    { task: 'The method of Moore. Add the orders by due date. If one would be late, take out the longest one so far. A heap gives you the longest one quickly. (Python\'s heap has the smallest number on top, so store minus the hours.)', start: R`
import heapq, random
from itertools import permutations

def moore(orders):
    """orders: list of (hours, due). Returns the numbers of the orders that are in time."""
    taken, t = [], 0
    for i in sorted(range(len(orders)), key=lambda i: orders[i][1]):
        hours, due = orders[i]
        heapq.heappush(taken, (-hours, i))
        t += hours
        if             :
            minus_hours, out = heapq.heappop(taken)          # the longest one
            t 
    return sorted(i for _, i in taken)

six = [(5, 9), (9, 18), (7, 11), (1, 20), (2, 26), (6, 23)]
print("in time:", moore(six), " late:", 6 - len(moore(six)))

# is it always the best? Compare with all sequences, 300 times
def fewest_late(orders):
    best = len(orders)
    for p in permutations(orders):
        t = late = 0
        for hours, due in p:
            t += hours
            late += t > due
        best = min(best, late)
    return best
random.seed(1)
wrong = 0
for _ in range(300):
    o = [(random.randint(1, 9), random.randint(3, 25)) for _ in range(5)]
    wrong += len(o) - len(moore(o)) != fewest_late(o)
print("wrong in", wrong, "of 300 tests")`, check: R`
assert moore(six) == [0, 1, 3, 4, 5], "If t > due, pop the longest order and give its hours back: t += minus_hours"
assert wrong == 0`, hint: '<code>t > due</code>, and <code>t += minus_hours</code> (it is a negative number)', answer: R`
import heapq, random
from itertools import permutations

def moore(orders):
    """orders: list of (hours, due). Returns the numbers of the orders that are in time."""
    taken, t = [], 0
    for i in sorted(range(len(orders)), key=lambda i: orders[i][1]):
        hours, due = orders[i]
        heapq.heappush(taken, (-hours, i))
        t += hours
        if t > due:
            minus_hours, out = heapq.heappop(taken)          # the longest one
            t += minus_hours
    return sorted(i for _, i in taken)

six = [(5, 9), (9, 18), (7, 11), (1, 20), (2, 26), (6, 23)]
print("in time:", moore(six), " late:", 6 - len(moore(six)))

# is it always the best? Compare with all sequences, 300 times
def fewest_late(orders):
    best = len(orders)
    for p in permutations(orders):
        t = late = 0
        for hours, due in p:
            t += hours
            late += t > due
        best = min(best, late)
    return best
random.seed(1)
wrong = 0
for _ in range(300):
    o = [(random.randint(1, 9), random.randint(3, 25)) for _ in range(5)]
    wrong += len(o) - len(moore(o)) != fewest_late(o)
print("wrong in", wrong, "of 300 tests")`, done: '300 tests without an error are not a proof, but they are a good reason to believe the proof in the paper. With 10,000 orders this method needs less than a second.' },
    { task: 'Two machines. Complete the start of the painting: the order must be cut, and the paint line must be free. Then write Johnson\'s two groups, and compare with all 40,320 sequences.', start: R`
from itertools import permutations
cut   = [8, 7, 1, 5, 3, 7, 4, 2]
paint = [2, 9, 4, 4, 2, 8, 1, 7]
jobs = range(8)

def end(sequence):
    saw = line = 0                  # when is each machine free?
    for j in sequence:
        saw += cut[j]
        line =                        + paint[j]
    return line

first  = sorted([j for j in jobs if cut[j] <= paint[j]], key=lambda j: cut[j])
second = sorted([j for j in jobs if cut[j] > paint[j]], key=lambda j:          )
best = first + second
print("1 to 8 :", end(jobs))
print("Johnson:", end(best), [j + 1 for j in best])

ends = [end(p) for p in permutations(jobs)]
print(f"all {len(ends):,}: best {min(ends)}, average {sum(ends) / len(ends):.1f}, worst {max(ends)}")
print("sequences that reach the best:", ends.count(min(ends)))
print("lower bound:", sum(cut) + min(paint))`, check: R`
assert end(range(8)) == 50, "The painting starts at the later of the two times: max(saw, line)"
assert end(best) == 38, "The second group: the longest painting first, so the key is -paint[j]"
assert min(ends) == 38`, hint: '<code>max(saw, line)</code> and <code>-paint[j]</code>', answer: R`
from itertools import permutations
cut   = [8, 7, 1, 5, 3, 7, 4, 2]
paint = [2, 9, 4, 4, 2, 8, 1, 7]
jobs = range(8)

def end(sequence):
    saw = line = 0                  # when is each machine free?
    for j in sequence:
        saw += cut[j]
        line = max(saw, line) + paint[j]
    return line

first  = sorted([j for j in jobs if cut[j] <= paint[j]], key=lambda j: cut[j])
second = sorted([j for j in jobs if cut[j] > paint[j]], key=lambda j: -paint[j])
best = first + second
print("1 to 8 :", end(jobs))
print("Johnson:", end(best), [j + 1 for j in best])

ends = [end(p) for p in permutations(jobs)]
print(f"all {len(ends):,}: best {min(ends)}, average {sum(ends) / len(ends):.1f}, worst {max(ends)}")
print("sequences that reach the best:", ends.count(min(ends)))
print("lower bound:", sum(cut) + min(paint))`, done: 'Only 48 of 40,320 sequences reach 38. By chance you would find one in 840 tries. Johnson finds it with one sorting.' },
    { files: 1, task: 'The famous problem of 1963 with six orders and six machines. Complete the pair of rules for "either, or". The solver needs some seconds.', start: 'from model import Model\n' + R`
# each order: (machine, hours) in the order of the work
orders = [[(2, 1), (0, 3), (1, 6), (3, 7), (5, 3), (4, 6)],
          [(1, 8), (2, 5), (4, 10), (5, 10), (0, 10), (3, 4)],
          [(2, 5), (3, 4), (5, 8), (0, 9), (1, 1), (4, 7)],
          [(1, 5), (0, 5), (2, 5), (3, 3), (4, 8), (5, 9)],
          [(2, 9), (1, 3), (4, 5), (5, 4), (0, 3), (3, 1)],
          [(1, 3), (3, 3), (5, 9), (0, 10), (4, 4), (2, 1)]]
M = 70
m = Model("job shop")
end = m.var("end")
s = {(j, k): m.var(f"start_{j}_{k}") for j in range(6) for k in range(6)}
on = {q: [] for q in range(6)}                          # the steps on each machine
for j, steps in enumerate(orders):
    for k, (q, hours) in enumerate(steps):
        on[q].append((j, k, hours))
        after = s[j, k + 1] if k < 5 else end
        m.add(after >= s[j, k] + hours)                 # the next step waits
for q in on:
    for a in range(6):
        for b in range(a):
            (i, k, p), (j, l, r) = on[q][a], on[q][b]
            y = m.var(f"first_{q}_{i}_{j}", high=1, whole=True)
            m.add(s[i, k] + p <= s[j, l] + M * (1 - y))     # y = 1: i before j
            m.add(                                    )     # y = 0: j before i
m.min(end)
print(m.solve(), round(m.value), "hours")
for q in on:
    row = sorted((round(s[j, k].value), j + 1, p) for j, k, p in on[q])
    print(f"machine {q + 1}:", "  ".join(f"order {j} at {t}" for t, j, p in row))`, check: R`
assert round(m.value) == 55, "The best plan needs 55 hours. The second rule is the mirror image: s[j, l] + r <= s[i, k] + M * y"
for q in on:
    row = sorted((s[j, k].value, p) for j, k, p in on[q])
    assert all(t + p <= u + 1e-4 for (t, p), (u, _) in zip(row, row[1:])), "Two orders overlap on a machine."`, hint: '<code>s[j, l] + r <= s[i, k] + M * y</code>', answer: 'from model import Model\n' + R`
# each order: (machine, hours) in the order of the work
orders = [[(2, 1), (0, 3), (1, 6), (3, 7), (5, 3), (4, 6)],
          [(1, 8), (2, 5), (4, 10), (5, 10), (0, 10), (3, 4)],
          [(2, 5), (3, 4), (5, 8), (0, 9), (1, 1), (4, 7)],
          [(1, 5), (0, 5), (2, 5), (3, 3), (4, 8), (5, 9)],
          [(2, 9), (1, 3), (4, 5), (5, 4), (0, 3), (3, 1)],
          [(1, 3), (3, 3), (5, 9), (0, 10), (4, 4), (2, 1)]]
M = 70
m = Model("job shop")
end = m.var("end")
s = {(j, k): m.var(f"start_{j}_{k}") for j in range(6) for k in range(6)}
on = {q: [] for q in range(6)}                          # the steps on each machine
for j, steps in enumerate(orders):
    for k, (q, hours) in enumerate(steps):
        on[q].append((j, k, hours))
        after = s[j, k + 1] if k < 5 else end
        m.add(after >= s[j, k] + hours)                 # the next step waits
for q in on:
    for a in range(6):
        for b in range(a):
            (i, k, p), (j, l, r) = on[q][a], on[q][b]
            y = m.var(f"first_{q}_{i}_{j}", high=1, whole=True)
            m.add(s[i, k] + p <= s[j, l] + M * (1 - y))     # y = 1: i before j
            m.add(s[j, l] + r <= s[i, k] + M * y)           # y = 0: j before i
m.min(end)
print(m.solve(), round(m.value), "hours")
for q in on:
    row = sorted((round(s[j, k].value), j + 1, p) for j, k, p in on[q])
    print(f"machine {q + 1}:", "  ".join(f"order {j} at {t}" for t, j, p in row))`, done: '55 hours, with a proof. Set M to 1000 and measure how much longer it takes. Then change one time, and see how many bars move.' },
    { task: 'Level the day. Before each piece, choose the product that brings all counts closest to their straight lines. Complete the target after <code>k</code> pieces and the distance.', start: R`
def level(day):
    total = sum(day.values())
    made = {p: 0 for p in day}
    out = ""
    for k in range(1, total + 1):
        target = {p:                    for p in day}        # fair share after k pieces
        def distance(choice):
            return sum((target[p] - made[p] - (p == choice)) ** 2 for p in day)
        possible = [p for p in day if made[p] < day[p]]
        best = min(possible, key=         )
        made[best] += 1
        out += best
    return out

def farthest(sequence, day):
    """how far is a count away from its line, at the worst moment?"""
    worst = 0
    for k in range(1, len(sequence) + 1):
        for p in day:
            worst = max(worst, abs(k * day[p] / len(sequence) - sequence[:k].count(p)))
    return worst

for day in [{"A": 4, "B": 6}, {"A": 4, "B": 2, "C": 1}, {"A": 8, "B": 4, "C": 3, "D": 1}]:
    block = "".join(p * n for p, n in day.items())
    mix = level(day)
    print(f"{block:17} {farthest(block, day):.2f}     {mix:17} {farthest(mix, day):.2f}")`, check: R`
assert level({"A": 4, "B": 2, "C": 1}) == "ABACABA", "target: k * day[p] / total, and the choice with the smallest distance"
assert farthest(level({"A": 4, "B": 6}), {"A": 4, "B": 6}) < 0.5`, hint: '<code>k * day[p] / total</code> and <code>key=distance</code>', answer: R`
def level(day):
    total = sum(day.values())
    made = {p: 0 for p in day}
    out = ""
    for k in range(1, total + 1):
        target = {p: k * day[p] / total for p in day}        # fair share after k pieces
        def distance(choice):
            return sum((target[p] - made[p] - (p == choice)) ** 2 for p in day)
        possible = [p for p in day if made[p] < day[p]]
        best = min(possible, key=distance)
        made[best] += 1
        out += best
    return out

def farthest(sequence, day):
    """how far is a count away from its line, at the worst moment?"""
    worst = 0
    for k in range(1, len(sequence) + 1):
        for p in day:
            worst = max(worst, abs(k * day[p] / len(sequence) - sequence[:k].count(p)))
    return worst

for day in [{"A": 4, "B": 6}, {"A": 4, "B": 2, "C": 1}, {"A": 8, "B": 4, "C": 3, "D": 1}]:
    block = "".join(p * n for p, n in day.items())
    mix = level(day)
    print(f"{block:17} {farthest(block, day):.2f}     {mix:17} {farthest(mix, day):.2f}")`, done: 'The mixture is never one whole piece away from the fair share. Now the department that makes the parts can sleep.' },
    { task: 'One machine, 100,000 random orders, load 90%. Complete the number that decides who is next: arrival, work, or due date. Then look at the average and at the worst case.', start: R`
import heapq, random

def shop(rule, n=100_000, seed=1):
    r = random.Random(seed)
    t, orders = 0, []
    for _ in range(n):
        t += r.expovariate(1)                       # one order per hour on average
        work = r.expovariate(1 / 0.9)               # 0.9 hours of work on average
        orders.append((t, work, t + work + r.uniform(0, 20)))
    now, queue, i, time, late, worst = 0, [], 0, 0, 0, 0
    while i < n or queue:
        if not queue:
            now = max(now, orders[i][0])
        while i < n and orders[i][0] <= now:
            arrival, work, due = orders[i]
            number = {"first come":        , "shortest":        , "earliest due":        }[rule]
            heapq.heappush(queue, (number, i))
            i += 1
        arrival, work, due = orders[heapq.heappop(queue)[1]]
        now += work
        time += now - arrival
        late += now > due
        worst = max(worst, now - due)
    return time / n, late / n, worst

for rule in ["first come", "shortest", "earliest due"]:
    a, l, w = shop(rule)
    print(f"{rule:13} {a:5.1f} hours on average, {l:5.1%} late, worst {w:4.0f} hours")`, check: R`
a, l, w = shop("shortest")
assert abs(a - 3.71) < 0.02 and w > 400, "shortest: work, first come: arrival, earliest due: due"
assert abs(shop("first come")[0] - 8.66) < 0.02
assert abs(shop("earliest due")[2] - 47.3) < 0.5`, hint: 'The three numbers are called <code>arrival</code>, <code>work</code> and <code>due</code>.', answer: R`
import heapq, random

def shop(rule, n=100_000, seed=1):
    r = random.Random(seed)
    t, orders = 0, []
    for _ in range(n):
        t += r.expovariate(1)                       # one order per hour on average
        work = r.expovariate(1 / 0.9)               # 0.9 hours of work on average
        orders.append((t, work, t + work + r.uniform(0, 20)))
    now, queue, i, time, late, worst = 0, [], 0, 0, 0, 0
    while i < n or queue:
        if not queue:
            now = max(now, orders[i][0])
        while i < n and orders[i][0] <= now:
            arrival, work, due = orders[i]
            number = {"first come": arrival, "shortest": work, "earliest due": due}[rule]
            heapq.heappush(queue, (number, i))
            i += 1
        arrival, work, due = orders[heapq.heappop(queue)[1]]
        now += work
        time += now - arrival
        late += now > due
        worst = max(worst, now - due)
    return time / n, late / n, worst

for rule in ["first come", "shortest", "earliest due"]:
    a, l, w = shop(rule)
    print(f"{rule:13} {a:5.1f} hours on average, {l:5.1%} late, worst {w:4.0f} hours")`, done: 'Try a number of your own, for example <code>work + 0.1 * due</code>. Can you find one that is good in all three columns?' }],
  drills: [
    /* Part 1: 0-4 */
    { s: 'Free or missing hours', make: r => { const a = r.int(10, 90) * 10, b = r.int(5, 60) * 10, h = r.int(5, 30) / 100, g = r.int(5, 40) / 100, c = r.int(10, 30) * 10, u = a * h + b * g; return { q: `A week has ${a} doors with ${plain(h, 2)} hours and ${b} drawers with ${plain(g, 2)} hours. The department has ${c} hours. How many hours are free? (Negative, if hours are missing.) One decimal.`, num: c - u, tol: .06, hint: 'Available hours minus needed hours.', steps: [`Needed: $${a} \\cdot ${plain(h, 2)} + ${b} \\cdot ${plain(g, 2)} = ${plain(u, 1)}$`, `$${c} - ${plain(u, 1)} = ${plain(c - u, 1)}$`] }; } },
    { s: 'From paper to reality', make: r => { const n = r.int(2, 12), s = r.int(1, 3), u = r.int(75, 95), e = r.int(80, 110); return { q: `${n} machines, ${s} ${s > 1 ? 'shifts' : 'shift'} of 40 hours a week, utilization ${u}%, efficiency ${e}%. How many standard hours can be finished in a week? One decimal.`, num: n * s * 40 * u * e / 1e4, tol: .06, hint: 'Multiply everything.', steps: [`On paper: $${n} \\cdot ${s} \\cdot 40 = ${n * s * 40}$`, `$${n * s * 40} \\cdot ${plain(u / 100, 2)} \\cdot ${plain(e / 100, 2)} = ${plain(n * s * 40 * u * e / 1e4, 1)}$`] }; } },
    { s: 'What are the two percentages?', make: r => { const a = r.int(20, 60) * 10, b = Math.round(a * r.int(70, 95) / 100), c = Math.round(b * r.int(80, 112) / 100), k = r.int(0, 1); return { q: `A department has ${a} hours. ${b} hours were worked, and in this time work for ${c} standard hours was finished. What is the ${k ? 'efficiency' : 'utilization'} in percent? One decimal.`, num: k ? c / b * 100 : b / a * 100, tol: .06, hint: k ? 'Finished standard hours divided by hours worked.' : 'Hours worked divided by hours available.', steps: [k ? `$${c}/${b} = ${plain(c / b * 100, 1)}\\%$` : `$${b}/${a} = ${plain(b / a * 100, 1)}\\%$`] }; } },
    { s: 'How many pieces go to the week before?', make: r => { const h = r.pick([.05, .1, .12, .15, .2, .25]), c = r.int(8, 30) * 10, x = r.int(10, 90), n = Math.ceil((c + x) / h); const m = Math.ceil((n * h - c) / h - 1e-9); return { q: `${fmt(n)} pieces with ${plain(h, 2)} hours each are planned for a week with ${c} hours. How many pieces at least must be made in another week?`, num: m, tol: .01, hint: 'How many pieces fit into the week?', steps: [`$${c}/${plain(h, 2)} = ${plain(c / h, 1)}$, so ${fmt(Math.floor(c / h + 1e-9))} fit`, `$${n} - ${Math.floor(c / h + 1e-9)} = ${n - Math.floor(c / h + 1e-9)}$`] }; } },
    { s: 'Early, or on Saturday?', make: r => { const n = r.int(5, 80) * 10, h = r.pick([.1, .12, .2, .25]), o = r.int(30, 90), s = r.int(2, 14), a = n * h * o, b = n * s; return { q: `${n} pieces do not fit. Saturday work costs ${o} more per hour (${plain(h, 2)} hours per piece). One week earlier costs ${s} per piece for storage. What does the cheaper way cost?`, num: Math.min(a, b), tol: .06, hint: 'Calculate both ways.', steps: [`Saturday: $${n} \\cdot ${plain(h, 2)} \\cdot ${o} = ${plain(a)}$`, `Earlier: $${n} \\cdot ${s} = ${b}$. Cheaper: ${plain(Math.min(a, b))}`] }; } },
    /* Part 2: 5-9 */
    { s: 'The average time of a sequence', make: r => { const p = Array.from({ length: 4 }, () => r.int(1, 12)); let t = 0; const c = p.map(v => t += v); return { q: `Four orders need ${p.join(', ')} hours and are done in this sequence. After how many hours is an order finished on average? Two decimals.`, num: mean(c), tol: .006, hint: 'Add up, then take the average of the four ends.', steps: [`Finished at: ${c.join(', ')}`, `$${sum(c)}/4 = ${plain(mean(c), 2)}$`] }; } },
    { s: 'The best average', make: r => { const p = Array.from({ length: 4 }, () => r.int(1, 14)), q = [...p].sort((a, b) => a - b); let t = 0; const c = q.map(v => t += v); return { q: `Four orders need ${p.join(', ')} hours. What is the smallest possible average time until an order is finished? Two decimals.`, num: mean(c), tol: .006, hint: 'Shortest first.', steps: [`Sequence ${q.join(', ')}. Finished at ${c.join(', ')}`, `$${sum(c)}/4 = ${plain(mean(c), 2)}$`] }; } },
    { s: 'What does one swap bring?', make: r => { const a = r.int(4, 15), b = r.int(1, a - 1), n = r.int(5, 12); return { q: `In a sequence of ${n} orders, an order of ${a} hours stands directly before one of ${b} hours. You swap them. By how many hours does the average time of all ${n} orders fall? Two decimals.`, num: (a - b) / n, tol: .006, hint: 'The sum falls by the difference of the two times.', steps: [`Sum: $${a} - ${b} = ${a - b}$ less`, `$${a - b}/${n} = ${plain((a - b) / n, 2)}$`] }; } },
    { s: 'Weight per hour', make: r => { let p, w, q; do { p = [r.int(1, 9), r.int(1, 9), r.int(1, 9)]; w = [r.int(1, 20), r.int(1, 20), r.int(1, 20)]; q = w.map((v, i) => v / p[i]); } while (new Set(q.map(v => v.toFixed(3))).size < 3); const b = q.indexOf(Math.max(...q)); return { q: `Three orders: ${p.map((v, i) => `order ${i + 1} with ${v} ${v > 1 ? 'hours' : 'hour'} and weight ${w[i]}`).join(', ')}. Which order goes first, if the weighted sum of the finishing times should be small?`, num: b + 1, tol: .01, hint: 'Divide the weight by the hours.', steps: [`Ratios: ${q.map(v => plain(v, 2)).join(', ')}`, `Order ${b + 1}`] }; } },
    { s: 'Little\'s law in the shop', make: r => { const l = r.int(2, 20), w = r.int(10, 40), v = Math.round(w * r.int(40, 90) / 100); return { q: `${l} orders a day leave the shop. A new sequence lowers the average time in the shop from ${w} to ${v} days. How many fewer orders are in the shop?`, num: l * (w - v), tol: .01, hint: '$L = \\lambda W$', steps: [`Before: $${l} \\cdot ${w} = ${l * w}$, after: $${l} \\cdot ${v} = ${l * v}$`, `${l * (w - v)} fewer`] }; } },
    /* Part 3: 10-14 */
    { s: 'The worst delay', make: r => { const J = Array.from({ length: 4 }, () => [r.int(1, 9), 0]); let t = 0; J.forEach(j => { t += j[0]; j[1] = Math.max(1, t + r.int(-6, 6)); }); t = 0; const L = J.map(j => (t += j[0]) - j[1]); return { q: `Four orders in this sequence: ${J.map(j => `${j[0]} h (due ${j[1]})`).join(', ')}. What is the largest lateness? (It can be negative.)`, num: Math.max(...L), tol: .01, hint: 'End minus due date for each order.', steps: [`Lateness: ${L.map(v => plain(v)).join(', ')}`, `The largest: ${plain(Math.max(...L))}`] }; } },
    { s: 'The smallest worst delay', make: r => { const J = Array.from({ length: 4 }, () => [r.int(1, 9), r.int(3, 26)]), S = [...J].sort((a, b) => a[1] - b[1]); let t = 0; const L = S.map(j => (t += j[0]) - j[1]); return { q: `Four orders: ${J.map(j => `${j[0]} h (due ${j[1]})`).join(', ')}. You may choose the sequence. How small can the largest lateness be? (It can be negative.)`, num: Math.max(...L), tol: .01, hint: 'Sort by due date.', steps: [`Sequence by due date: ${S.map(j => j[1]).join(', ')}. Lateness: ${L.map(v => plain(v)).join(', ')}`, `So ${plain(Math.max(...L))}`] }; } },
    { s: 'As few late orders as possible', make: r => { const J = Array.from({ length: 5 }, () => [r.int(1, 9), r.int(4, 24)]), S = [...J].sort((a, b) => a[1] - b[1]); let t = 0, out = 0; const T = []; S.forEach(j => { T.push(j[0]); t += j[0]; if (t > j[1]) { const m = Math.max(...T); T.splice(T.indexOf(m), 1); t -= m; out++; } }); return { q: `Five orders: ${J.map(j => `${j[0]} h (due ${j[1]})`).join(', ')}. What is the smallest possible number of late orders?`, num: out, tol: .01, hint: 'The method of Moore.', steps: [`By due date: ${S.map(j => `${j[0]} (${j[1]})`).join(', ')}`, `Taken out: ${out}. In time: ${5 - out}`] }; } },
    { s: 'The sum of all delays', make: r => { const J = Array.from({ length: 4 }, () => [r.int(1, 9), 0]); let t = 0; J.forEach(j => { t += j[0]; j[1] = Math.max(1, t + r.int(-7, 5)); }); t = 0; const L = J.map(j => Math.max(0, (t += j[0]) - j[1])); return { q: `Four orders in this sequence: ${J.map(j => `${j[0]} h (due ${j[1]})`).join(', ')}. What is the sum of all delays? (An order that is early counts 0.)`, num: sum(L), tol: .01, hint: 'Only the positive ones.', steps: [`Delays: ${L.join(', ')}`, `Together ${sum(L)}`] }; } },
    { s: 'A penalty for every hour', make: r => { const p = r.int(3, 12), d = r.int(4, 14), c = r.int(5, 40), b = r.int(1, 8), l = Math.max(0, b + p - d); return { q: `Your order needs ${p} hours and is promised for hour ${d}. Another order of ${b} ${b > 1 ? 'hours' : 'hour'} is before it. Each hour of delay costs ${c} thousand VND. What does the delay cost, in thousand VND?`, num: l * c, tol: .01, hint: 'When is your order finished?', steps: [`Finished at hour ${b + p}, delay ${l}`, `$${l} \\cdot ${c} = ${l * c}$`] }; } },
    /* Part 4: 15-18 */
    { s: 'The end of a sequence on two machines', make: r => { const J = Array.from({ length: 3 }, () => [r.int(1, 9), r.int(1, 9)]), f = flowshop([0, 1, 2], J); return { q: `Three orders (cutting, painting) in this sequence: ${J.map(j => `(${j.join(', ')})`).join(', ')}. At which hour is everything finished?`, num: f.end, tol: .01, hint: 'Painting starts when the order is cut and the line is free.', steps: [`Cut at: ${f.r.map(x => x.e1).join(', ')}`, `Painted at: ${f.r.map(x => x.e2).join(', ')}`] }; } },
    { s: 'Johnson, the first order', make: r => { let J, o; do { J = Array.from({ length: 4 }, () => [r.int(1, 12), r.int(1, 12)]); o = johnson(J); } while (new Set(J.flat()).size < 8); return { q: `Four orders (cutting, painting): ${J.map((j, i) => `${i + 1}: (${j.join(', ')})`).join(', ')}. Which order is the ${r.int(0, 1) ? 'first' : 'last'} one by Johnson's rule?`.replace(/the (first|last) one/, (m, k) => { J.k = k; return m; }), num: (J.k === 'first' ? o[0] : o[3]) + 1, tol: .01, hint: 'Two groups. First group by cutting, second group by painting, largest first.', steps: [`Sequence: ${NUM(o)}`, `${J.k === 'first' ? 'First' : 'Last'}: order ${(J.k === 'first' ? o[0] : o[3]) + 1}`] }; } },
    { s: 'The best end on two machines', make: r => { const J = Array.from({ length: 4 }, () => [r.int(1, 9), r.int(1, 9)]), o = johnson(J), f = flowshop(o, J); return { q: `Four orders (cutting, painting): ${J.map((j, i) => `${i + 1}: (${j.join(', ')})`).join(', ')}. You may choose the sequence. What is the earliest hour at which everything can be finished?`, num: f.end, tol: .01, hint: 'First Johnson\'s rule, then the times.', steps: [`Sequence: ${NUM(o)}`, `Painted at: ${f.r.map(x => x.e2).join(', ')}`] }; } },
    { s: 'A lower bound', make: r => { const J = Array.from({ length: 4 }, () => [r.int(1, 12), r.int(1, 12)]), a = sum(J.map(j => j[0])) + Math.min(...J.map(j => j[1])), b = sum(J.map(j => j[1])) + Math.min(...J.map(j => j[0])); return { q: `Four orders (cutting, painting): ${J.map(j => `(${j.join(', ')})`).join(', ')}. The saw must do all cuts, and after it at least the shortest painting follows. The line must do all paintings, and before it at least the shortest cut. Which lower bound follows for the end? (The larger one of the two.)`, num: Math.max(a, b), tol: .01, hint: 'Two sums. Take the larger one.', steps: [`Saw: $${sum(J.map(j => j[0]))} + ${Math.min(...J.map(j => j[1]))} = ${a}$`, `Line: $${sum(J.map(j => j[1]))} + ${Math.min(...J.map(j => j[0]))} = ${b}$. Larger: ${Math.max(a, b)}`] }; } },
    /* Part 5: 19-22 */
    { s: 'How many questions with yes or no?', make: r => { const n = r.int(4, 20), m = r.int(2, 12); return { q: `${n} orders, ${m} machines, each order visits each machine once. How many yes-or-no variables does the model need (one for each pair of orders on each machine)?`, num: m * n * (n - 1) / 2, tol: .01, hint: 'Pairs: $n(n-1)/2$', steps: [`Pairs: $${n} \\cdot ${n - 1}/2 = ${n * (n - 1) / 2}$`, `$${n * (n - 1) / 2} \\cdot ${m} = ${m * n * (n - 1) / 2}$`] }; } },
    { s: 'When can the step start?', make: r => { const a = r.int(5, 40), b = r.int(5, 40), p = r.int(1, 12); return { q: `The step before is finished at hour ${a}. The machine is free from hour ${b}. The step needs ${p} ${p > 1 ? 'hours' : 'hour'}. When is it finished?`, num: Math.max(a, b) + p, tol: .01, hint: 'It must wait for both.', steps: [`Start: $\\max(${a}, ${b}) = ${Math.max(a, b)}$`, `$${Math.max(a, b)} + ${p} = ${Math.max(a, b) + p}$`] }; } },
    { s: 'Two bounds for a workshop', make: r => { const J = Array.from({ length: 3 }, () => [r.int(1, 9), r.int(1, 9), r.int(1, 9)]), a = Math.max(...J.map(sum)), b = Math.max(...[0, 1, 2].map(k => sum(J.map(j => j[k])))); return { q: `Hours of three orders on machines 1, 2, 3: ${J.map(j => `(${j.join(', ')})`).join(', ')}. No plan can be shorter than the longest order, and none shorter than the work of the busiest machine. Which bound follows?`, num: Math.max(a, b), tol: .01, hint: 'Add the rows and the columns.', steps: [`Orders: ${J.map(sum).join(', ')}. Machines: ${[0, 1, 2].map(k => sum(J.map(j => j[k]))).join(', ')}`, `The largest: ${Math.max(a, b)}`] }; } },
    { s: 'How far from the best?', make: r => { const b = r.int(30, 90), v = b + r.int(1, 25); return { q: `Your plan needs ${v} hours. You have proved that no plan is shorter than ${b}. By how many percent can your plan at most be longer than the best one? One decimal.`, num: (v / b - 1) * 100, tol: .06, hint: 'Compare with the bound.', steps: [`$${v}/${b} - 1 = ${plain((v / b - 1) * 100, 1)}\\%$`] }; } },
    /* Part 6: 23-27 */
    { s: 'How many cards?', make: r => { const d = r.int(4, 60) * 5, t = r.int(1, 12), a = r.pick([0, 10, 15, 20, 25, 30, 50]), c = r.pick([10, 20, 25, 40, 50, 100]), x = d * t * (1 + a / 100) / c; return { q: `The assembly uses ${d} parts an hour. A card comes back with a full box of ${c} after ${t} ${t > 1 ? 'hours' : 'hour'}. Add ${a}%. How many cards are needed?`, num: Math.ceil(x - 1e-9), tol: .01, hint: 'Need during the way of the card, plus the reserve, divided by the box. Round up.', steps: [`$${d} \\cdot ${t} \\cdot ${plain(1 + a / 100, 2)}/${c} = ${plain(x, 2)}$`, `Round up: ${Math.ceil(x - 1e-9)}`] }; } },
    { s: 'How much can lie there at most?', make: r => { const n = r.int(3, 20), c = r.pick([10, 20, 25, 50]), d = r.int(4, 40) * 5; return { q: `There are ${n} cards for boxes of ${c}. The assembly uses ${d} parts an hour. For how many hours is the stock enough at most? One decimal.`, num: n * c / d, tol: .06, hint: 'All boxes are full.', steps: [`$${n} \\cdot ${c} = ${n * c}$ parts`, `$${n * c}/${d} = ${plain(n * c / d, 1)}$ hours`] }; } },
    { s: 'Take one card away', make: r => { const d = r.int(4, 40) * 5, c = r.pick([10, 20, 25, 50]), n = r.int(5, 15), t = n * c / d; return { q: `With ${n} cards for boxes of ${c}, a line works that uses ${d} parts an hour. You take one card away. How many hours may the way of a card take now at most, without any reserve? Two decimals.`, num: (n - 1) * c / d, tol: .006, hint: 'Solve the formula for the time.', steps: [`$T = \\frac{n \\cdot \\text{box}}{d} = \\frac{${n - 1} \\cdot ${c}}{${d}} = ${plain((n - 1) * c / d, 2)}$ (before: ${plain(t, 2)})`] }; } },
    { s: 'The fair share', make: r => { const a = r.int(2, 9), b = r.int(2, 9), N = a + b, k = r.int(2, N - 1); return { q: `A day has ${a} A and ${b} B. After ${k} pieces, how many A should be finished if everything is perfectly even? Two decimals.`, num: k * a / N, tol: .006, hint: 'The share of A times the number of pieces.', steps: [`$${k} \\cdot \\frac{${a}}{${N}} = ${plain(k * a / N, 2)}$`] }; } },
    { s: 'Who is next?', make: r => { let a, b, x, y, k, N, u, v; do { a = r.int(2, 9); b = r.int(2, 9); N = a + b; x = r.int(0, a - 1); y = r.int(0, b - 1); k = x + y + 1; u = Math.abs(k * a / N - x - 1); v = Math.abs(k * a / N - x); } while (Math.abs(u - v) < .02 || k >= N || Math.abs(k * a / N - x) > 1.5); const c = u < v; return { q: `A day has ${a} A and ${b} B. Up to now ${x} A and ${y} B are finished. Which product brings the count of A closer to its line after the next piece? Write 1 for A, 2 for B.`, num: c ? 1 : 2, tol: .01, hint: `After ${k} pieces the fair share of A is ${plain(k * a / N, 2)}.`, steps: [`Fair share of A after ${k} pieces: $${k} \\cdot ${a}/${N} = ${plain(k * a / N, 2)}$`, `With A there would be ${x + 1}, with B still ${x}. Closer: ${c ? 'A (1)' : 'B (2)'}`] }; } },
    /* Part 7: 28-31 */
    { s: 'The queue after three weeks', make: r => { const q = r.int(5, 30) * 10, i = Array.from({ length: 3 }, () => r.int(12, 22) * 10), o = Array.from({ length: 3 }, () => r.int(13, 19) * 10); let t = q; const s = i.map((v, k) => t = Math.max(0, t + v - o[k])); return { q: `${q} hours of work wait in front of the paint line. In three weeks ${i.join(', ')} hours come in and ${o.join(', ')} hours go out. How many hours are waiting now?`, num: s[2], tol: .01, hint: 'Old queue plus in minus out.', steps: [`After each week: ${s.join(', ')}`] }; } },
    { s: 'From the queue to the lead time', make: r => { const q = r.int(5, 60) * 10, c = r.int(10, 30) * 10; return { q: `${q} hours of work are waiting. The machine finishes ${c} hours a week. For how many weeks does a new order wait, if it joins at the end? Two decimals.`, num: q / c, tol: .006, hint: 'Little\'s law.', steps: [`$${q}/${c} = ${plain(q / c, 2)}$`] }; } },
    { s: 'Find the bottleneck', make: r => { let n, c, l; do { n = [r.int(5, 40) * 10, r.int(5, 40) * 10, r.int(5, 40) * 10]; c = n.map(v => Math.max(40, Math.round(v * r.int(80, 160) / 1000) * 10)); l = n.map((v, i) => v / c[i]); } while (new Set(l.map(v => v.toFixed(2))).size < 3); const m = l.indexOf(Math.max(...l)); return { q: `Three departments need ${n.join(', ')} hours and have ${c.join(', ')} hours. Which one is the bottleneck? Write 1, 2 or 3.`, num: m + 1, tol: .01, hint: 'The highest load in percent, not the most hours.', steps: [`Loads: ${l.map(v => plain(v * 100, 1) + '%').join(', ')}`, `Department ${m + 1}`] }; } },
    { s: 'What is an hour at the bottleneck worth?', make: r => { const p = r.int(4, 40), h = r.pick([.1, .2, .25, .5]), m = r.int(20, 300), t = r.int(1, 8); return { q: `The bottleneck needs ${plain(h, 2)} hours for a product with ${m} thousand VND profit. It stands still for ${t} ${t > 1 ? 'hours' : 'hour'} because a part is missing. How much profit is lost, in thousand VND?`, num: t / h * m, tol: .06, hint: 'How many products are not made?', steps: [`$${t}/${plain(h, 2)} = ${plain(t / h)}$ products`, `$${plain(t / h)} \\cdot ${m} = ${plain(t / h * m)}$`] }; } }],
  quiz: [
    { q: 'Why is MRP not enough to plan a workshop?', opts: [['It does not know how many hours a department has', 'So it can ask for 150% in one week and nothing in the next.'], ['It does not know the parts', 'This is exactly what it knows.'], ['It is too slow', 'It needs minutes for a factory.']] },
    { q: '4 machines, 80 hours a week each, utilization 90%, efficiency 100%. How many hours can you plan at most?', num: 288, tol: .01, hint: '$4 \\cdot 80 \\cdot 0.9$', why: '$320 \\cdot 0.9 = 288$.' },
    { q: 'Which rule gives the smallest average time on one machine?', opts: [['Shortest work first', 'Swap two neighbors: the shorter one first saves the difference.'], ['Earliest due date first', 'It wins at the worst delay.'], ['First come, first served', 'It is only fair.']] },
    { q: 'What is an exchange argument?', opts: [['You swap two neighbors and show that this never makes the plan worse', 'So a sorted plan is the best one.'], ['You swap two machines', 'The machines stay where they are.'], ['You test all sequences', 'With 20 orders this would take thousands of years.']] },
    { q: 'Three orders need 5, 2 and 3 hours. What is the smallest average time until an order is finished? Two decimals.', num: 17 / 3, tol: .01, hint: '2, 3, 5: finished at 2, 5, 10.', why: '$17/3 = 5.67$.' },
    { q: 'Earliest due date first makes one number as small as possible. Which one?', opts: [['The largest lateness', 'Nobody is hit hard. But many can be a little late.'], ['The number of late orders', 'For this you need Moore.'], ['The average time', 'For this you need the shortest first.']] },
    { q: 'What does NP-hard mean for a planner?', opts: [['Nobody knows a method that is always the best and always fast. Use a good plan with a bound', 'And most mathematicians believe that none exists.'], ['The problem cannot be solved', 'Small ones can. The one with 36 steps took some seconds.'], ['The computer is too old', 'A new one helps only a little.']] },
    { q: 'By Johnson\'s rule, which order stands at the end?', opts: [['One with a long cut and a very short painting', 'So little is left to do when the saw stops.'], ['The longest one', 'It depends on both times, not on the sum.'], ['The one with the latest promise', 'Promises are not in this problem.']] },
    { q: 'The saw needs 40 hours for all orders, and the shortest painting takes 3 hours. Which end can no plan beat?', num: 43, tol: .01, hint: 'After the last cut, something must still be painted.', why: '$40 + 3 = 43$. This is a lower bound.' },
    { q: 'What makes the model of a workshop difficult?', opts: [['"Either $i$ before $j$ or $j$ before $i$" for each pair on each machine', 'Each pair is a question with yes or no.'], ['The number of machines', 'With fixed sequences even 1,000 machines are easy.'], ['The start times', 'They are ordinary numbers, and the simplex method likes them.']] },
    { q: 'Need 40 an hour, 3 hours for the way of a card, boxes of 20, no reserve. How many cards?', num: 6, tol: .01, hint: '$40 \\cdot 3 / 20$', why: '120 parts are used on the way, that is 6 boxes.' },
    { q: 'What is the most important effect of the cards?', opts: [['They limit the work in the shop', 'More than $n$ boxes are impossible, whatever happens.'], ['They are cheaper than a computer', 'This is nice, but not the point.'], ['They make the welder faster', 'His speed stays the same.']] },
    { q: 'A rule has by far the best average. What do you check before you use it?', opts: [['Who pays for it: the worst case', 'With "shortest first" one order waited 483 hours.'], ['Whether it is new', 'The rule is from 1956.'], ['Nothing, the average decides', 'Ask the customer who was forgotten.']] }],
  handoff: ['t14', 'You have moved bars and swapped neighbors. But many decisions are not sequences. They are numbers that can change a little: two prices, three lots, ten weights. T8 found the best value of one number with a derivative. T14 does it for many numbers at the same time, and this is the engine behind regression and machine learning.'],
  figs: {
    load(b) { figure(b, 'Make the welding fit', 'Move legs one week earlier. The dashed line is the limit.'); let m = 0, c = CAP; const say = el('<p class="say" role="status"></p>'), plan = () => { const L = [...LEGS]; [[2, Math.min(m, 266)], [4, m], [6, m]].forEach(([t, v]) => { L[t] -= v; L[t - 1] += v; }); return L.map(v => v * HL); }, d = plot(b, 240, w => { const f = frame(w, 240, [.5, 8.5, WK, 'week'], [0, 260, [0, 50, 100, 150, 200, 250], 'hours'], 44), H = plan(), bw = (f.X(2) - f.X(1)) * .62; return f.grid + H.map((v, i) => `<rect data-k="b${i}" x="${f.X(i + 1) - bw / 2}" width="${bw}" y="${f.Y(v)}" height="${f.Y(0) - f.Y(v)}" rx="2" fill="var(--${v > c + .5 ? 'hot' : 'teal'})" opacity=".7"/>` + (v ? `<text x="${f.X(i + 1)}" y="${f.Y(v) - 5}" text-anchor="middle" font-size="13" fill="var(--ink)">${fmt(v)}</text>` : '')).join('') + `<line x1="${f.X(.5)}" x2="${f.X(8.5)}" y1="${f.Y(c)}" y2="${f.Y(c)}" stroke="var(--hot)" stroke-width="2" stroke-dasharray="5 4"/>`; }, 'Hours of welding per week', true), go = () => { d(); const H = plan(), bad = WK.filter(w => H[w - 1] > c + .5); say.innerHTML = bad.length ? `Too much in week <b>${bad.join(', ')}</b>.${bad.includes(3) && m >= 266 ? ' In week 2 there is steel for only 266 legs, so week 3 cannot be repaired in this way.' : ''}` : '<b>Everything fits.</b>'; }; b.append(say); controls(b, range('Legs one week earlier', { min: 0, max: 1000, step: 10, value: 0 }, v => { m = v; go(); }), range('Hours per week', { min: 120, max: 260, step: 5, value: c }, v => { c = v; go(); })); go(); },
    six(b) { figure(b, 'Find your sequence', 'Click two orders to swap them. The white mark in each row shows when the order was promised.'); let o = [...FCFS], pick = -1; const row = el('<div class="row" style="flex-wrap:wrap;gap:6px"></div>'), say = el('<p class="say" role="status"></p>'), C = ['navy', 'teal', 'blue', 'soft', 'sky', 'hot'], d = plot(b, 178, w => { const x0 = 4, X = t => x0 + t / 31 * (w - 12), v = one(o); return [0, 5, 10, 15, 20, 25, 30].map(t => `<line x1="${X(t)}" x2="${X(t)}" y1="8" y2="150" stroke="var(--line)"/><text x="${X(t)}" y="168" text-anchor="middle" font-size="13" fill="var(--soft)">${t}</text>`).join('') + v.r.map((x, i) => `<g data-k="o${x.j}"><rect x="${X(x.s) + 1}" width="${Math.max(3, X(x.c) - X(x.s) - 2)}" y="${10 + i * 23}" height="18" rx="4" fill="var(--${x.late > 0 ? 'hot' : 'teal'})" opacity=".78"/><line x1="${X(SIX[x.j][2])}" x2="${X(SIX[x.j][2])}" y1="${8 + i * 23}" y2="${30 + i * 23}" stroke="var(--ink)" stroke-width="2.5"/>${(() => { const e = Math.max(X(x.c), X(SIX[x.j][2])) + 7, a = Math.min(X(x.s), X(SIX[x.j][2])) - 7, right = e + 66 < w; return `<text x="${right ? e : a}" y="${24 + i * 23}" text-anchor="${right ? 'start' : 'end'}" font-size="13">${SIX[x.j][0]}</text>`; })()}</g>`).join(''); }, 'Six orders one after the other, with their due dates', true), go = () => { d(); row.innerHTML = o.map((j, i) => `<button type="button" data-i="${i}" aria-pressed="${pick === i}" style="padding:7px 12px;min-height:44px;font-size:14px;${pick === i ? 'outline:2px solid var(--teal)' : ''}">${SIX[j][0]} ${SIX[j][1]}h</button>`).join(''); $$('button', row).forEach(e => e.onclick = () => { const i = +e.dataset.i; if (pick < 0) pick = i; else { [o[i], o[pick]] = [o[pick], o[i]]; pick = -1; } go(); }); const v = one(o); say.innerHTML = `Average <b>${fmt(v.mean, 1)}</b> h. Worst delay <b>${fmt(v.max)}</b> h. Late: <b>${v.n}</b>. Sum of delays: <b>${v.tard}</b> h.`; }; b.append(row, say); controls(b, seg('Rule', [['f', 'As they came'], ['s', 'Shortest'], ['e', 'Due date']], 'f', v => { o = [...{ f: FCFS, s: SPT, e: EDD }[v]]; pick = -1; go(); })); go(); },
    gantt(b) { figure(b, 'Saw and paint line', 'Click two orders to swap them. How early can everything be finished?'); let o = [0, 1, 2, 3, 4, 5, 6, 7], pick = -1; const row = el('<div class="row" style="flex-wrap:wrap;gap:6px"></div>'), say = el('<p class="say" role="status"></p>'), d = plot(b, 142, w => { const X = t => 4 + t / 58 * (w - 12), f = flowshop(o); return [0, 10, 20, 30, 40, 50].map(t => `<line x1="${X(t)}" x2="${X(t)}" y1="20" y2="112" stroke="var(--line)"/><text x="${X(t)}" y="130" text-anchor="middle" font-size="13" fill="var(--soft)">${t}</text>`).join('') + `<text x="4" y="14" font-size="13" fill="var(--soft)">saw above, paint line below</text>` + f.r.map(x => [[x.s1, x.e1, 24, 'navy'], [x.s2, x.e2, 70, 'teal']].map(([s, e, y, c], k) => `<g data-k="g${x.j}${k}"><rect x="${X(s) + .7}" width="${Math.max(2, X(e) - X(s) - 1.4)}" y="${y}" height="36" rx="4" fill="var(--${c})" opacity="${pick >= 0 && o[pick] === x.j ? 1 : .86}"/>${X(e) - X(s) > 11 ? `<text x="${(X(s) + X(e)) / 2}" y="${y + 23}" text-anchor="middle" style="fill:var(--bg);font-weight:700">${x.j + 1}</text>` : ''}</g>`).join('')).join('') + `<line x1="${X(f.end)}" x2="${X(f.end)}" y1="18" y2="112" stroke="var(--hot)" stroke-width="2"/>`; }, 'Gantt chart of eight orders on two machines', true), go = () => { d(); row.innerHTML = o.map((j, i) => `<button type="button" data-i="${i}" aria-pressed="${pick === i}" aria-label="Order ${j + 1}, cutting ${TWO[j][0]}, painting ${TWO[j][1]}" style="padding:6px 10px;min-height:44px;font-size:14px;${pick === i ? 'outline:2px solid var(--teal)' : ''}"><b>${j + 1}</b> <span class="soft">${TWO[j].join('+')}</span></button>`).join(''); $$('button', row).forEach(e => e.onclick = () => { const i = +e.dataset.i; if (pick < 0) pick = i; else { [o[i], o[pick]] = [o[pick], o[i]]; pick = -1; } go(); }); const f = flowshop(o); say.innerHTML = `Everything is finished at hour <b>${f.end}</b>. The paint line waits <b>${f.idle}</b> ${f.idle === 1 ? 'hour' : 'hours'}.${f.end === 38 ? ' No sequence is better.' : ''}`; }; b.append(row, say); controls(b, seg('Sequence', [['f', '1 to 8'], ['s', 'Shortest'], ['j', 'Johnson']], 'f', v => { o = [...{ f: [0, 1, 2, 3, 4, 5, 6, 7], s: SPT2, j: JO }[v]]; pick = -1; go(); })); go(); },
    shop(b) { figure(b, 'Six orders on six machines', 'Each color is an order. Click a color to see its way through the workshop.'); let k = 'a', only = -1; const C = ['navy', 'teal', 'blue', 'hot', 'sky', 'soft'], say = el('<p class="say" role="status"></p>'), d = plot(b, 226, w => { const x0 = 24, X = t => x0 + t / 90 * (w - x0 - 6), O = SHOP[k][1]; return [0, 20, 40, 60, 80].map(t => `<line x1="${X(t)}" x2="${X(t)}" y1="6" y2="198" stroke="var(--line)"/><text x="${X(t)}" y="216" text-anchor="middle" font-size="13" fill="var(--soft)">${t}</text>`).join('') + [0, 1, 2, 3, 4, 5].map(q => `<text x="4" y="${27 + q * 32}" font-size="13" fill="var(--soft)">${q + 1}</text>`).join('') + O.map(v => `<rect data-k="s${v.j}${v.q}" x="${X(v.s) + .5}" width="${Math.max(2, X(v.e) - X(v.s) - 1)}" y="${10 + v.q * 32}" height="25" rx="3" fill="var(--${C[v.j]})" opacity="${only < 0 || only === v.j ? .85 : .13}"/>`).join('') + `<line x1="${X(span(O))}" x2="${X(span(O))}" y1="4" y2="198" stroke="var(--ink)" stroke-width="2" stroke-dasharray="4 3"/>`; }, 'Gantt chart of six orders on six machines', true), row = el('<div class="row" style="flex-wrap:wrap;gap:6px"></div>'), go = () => { d(); row.innerHTML = C.map((c, j) => `<button type="button" data-j="${j}" aria-pressed="${only === j}" style="padding:6px 12px;min-height:44px;font-size:14px;${only === j ? 'outline:2px solid var(--teal)' : ''}"><span style="display:inline-block;width:11px;height:11px;border-radius:3px;background:var(--${c});margin-right:6px"></span>${j + 1}</button>`).join(''); $$('button', row).forEach(e => e.onclick = () => { only = only === +e.dataset.j ? -1 : +e.dataset.j; go(); }); say.innerHTML = `${SHOP[k][0]}: finished at hour <b>${span(SHOP[k][1])}</b>.${only >= 0 ? ` Order ${only + 1} works ${sum(F6[only].map(v => v[1]))} hours and is finished at ${Math.max(...SHOP[k][1].filter(v => v.j === only).map(v => v.e))}.` : ''}`; }; b.append(row, say); controls(b, seg('Rule', [['a', 'First number'], ['s', 'Shortest'], ['w', 'Most left'], ['b', 'Best']], k, v => { k = v; go(); })); go(); },
    cards(b) { figure(b, 'Boxes next to the assembly', 'The first 60 hours. In the red stripes no box is there, and the assembly waits.'); let n = 6; const say = el('<p class="say" role="status"></p>'), d = plot(b, 220, w => { const f = frame(w, 220, [0, 60, [0, 10, 20, 30, 40, 50, 60], 'hour'], [0, 12, [0, 3, 6, 9, 12], 'full boxes'], 40), K = kanban(n), p = K.path; let s = `M${f.X(0)} ${f.Y(p[0][1])}`; p.forEach(([t, v]) => { s += `H${f.X(t).toFixed(1)}V${f.Y(v).toFixed(1)}`; }); const z = K.holes.map(([t, e]) => `<rect x="${f.X(t)}" width="${Math.max(1.5, f.X(e) - f.X(t))}" y="${f.Y(12)}" height="${f.Y(0) - f.Y(12)}" fill="var(--hot)" opacity=".3"/>`).join(''); return f.grid + z + `<path d="${s}H${f.X(60)}" fill="none" stroke="var(--teal)" stroke-width="2"/><line x1="${f.X(0)}" x2="${f.X(60)}" y1="${f.Y(n)}" y2="${f.Y(n)}" stroke="var(--navy)" stroke-dasharray="5 4"/>`; }, 'Number of full boxes over time', true), go = () => { d(); const k = kanban(n); say.innerHTML = `Never more than <b>${n * 20}</b> legs. On average ${fmt(k.avg * 20)} lie there. The assembly waits for <b>${pc(k.stop, 1)}</b> of the time (measured over 2,000 hours).`; }; b.append(legend([['Full boxes', 'var(--teal)'], ['Number of cards', 'var(--navy)'], ['Assembly waits', 'var(--hot)']]), say); controls(b, range('Cards', { min: 2, max: 12, value: n }, v => { n = v; go(); })); go(); },
    mix(b) { figure(b, 'How far from the fair share?', 'A day with small desks (A) and large desks (B). The straight line is the fair share of B.'); let a = 4, big = 6, k = 'b'; const say = el('<p class="say" role="status"></p>'), seq = () => k === 'b' ? [...Array(a).fill(0), ...Array(big).fill(1)] : mixed([a, big]), d = plot(b, 230, w => { const N = a + big, o = seq(), f = frame(w, 230, [0, N, Array.from({ length: Math.floor(N / 2) + 1 }, (_, i) => 2 * i), 'pieces made'], [0, big, [0, Math.ceil(big / 2), big], 'B finished'], 36); let c = 0, s = `M${f.X(0)} ${f.Y(0)}`; o.forEach((x, i) => { c += x; s += `H${f.X(i + 1)}V${f.Y(c)}`; }); return f.grid + `<line x1="${f.X(0)}" y1="${f.Y(0)}" x2="${f.X(N)}" y2="${f.Y(big)}" stroke="var(--navy)" stroke-dasharray="5 4" stroke-width="2"/><path data-k="p" d="${s}" fill="none" stroke="var(--teal)" stroke-width="3"/>`; }, 'Large desks finished, compared with the fair share', true), go = () => { d(); const o = seq(); say.innerHTML = `${LET(o)}<br>Farthest from the line: <b>${fmt(away(o, [a, big]), 2)}</b> pieces.`; }; b.append(say); controls(b, seg('Sequence', [['b', 'In blocks'], ['m', 'Mixed']], k, v => { k = v; go(); }), range('Small desks', { min: 1, max: 9, value: a }, v => { a = v; go(); }), range('Large desks', { min: 1, max: 9, value: big }, v => { big = v; go(); })); go(); }
  } };
}
