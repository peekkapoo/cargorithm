/* S12: MRP. The furniture factory of S10 and S11 is invented and can be checked by hand. The experiment in Part 5 uses the weekly sales of 50 real products (data/s3-demand.js, source `ret`). */
{ const R = String.raw, { sum, mean } = Stat,
  plain = (x, d = 0) => fmt(x, d).replace(/,/g, '').replace('−', '-'), pc = (x, d = 0) => fmt(x * 100, d) + '%', big = x => fmt(x).replace(/,/g, '{,}'),
  tab = (h, rows) => `<div class="scroll"><table><thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,
  WK = [1, 2, 3, 4, 5, 6, 7, 8], Z = WK.map(() => 0), show = a => a.map(v => v ? fmt(v) : ''), bold = a => a.map(v => v ? `<b>${fmt(v)}</b>` : ''),
  /* One item: gross needs, receipts that are already ordered, stock. kind: l4l what is missing, mult whole packs, poq the need of L weeks */
  mrp = (g, sr, oh, { lt = 1, kind = 'l4l', L = 1, ss = 0 } = {}) => { const n = g.length, P = [], N = [], A = Array(n).fill(0), S = Array(n).fill(0); let p = oh, past = 0; for (let t = 0; t < n; t++) { let a = p + sr[t] - g[t]; const net = Math.max(0, ss - a); N.push(net); if (net > 1e-9) { let q = net; if (kind === 'poq') { let b = a; for (let k = t + 1; k < Math.min(n, t + L); k++) { b += sr[k] - g[k]; q = Math.max(q, ss - b); } } if (kind === 'mult') q = Math.ceil(net / L - 1e-9) * L; A[t] = q; a += q; if (t >= lt) S[t - lt] += q; else past += q; } p = a; P.push(p); } return { P, N, A, S, past }; },
  /* The factory: what goes into what, and what is on the shelf this Monday */
  BOM = { A: { t: 1, L: 4, s: 16 }, B: { u: 1, L: 4, M: 1, s: 20 }, M: { Q: 1.5, s: 4 }, L: { Q: .75, f: 1 } },
  IT = { A: ['Desk 120', 1], B: ['Desk 160', 1], t: ['Top 120', 2, 250], u: ['Top 160', 2, 320], M: ['Beam', 1, 40, [0, 260]], L: ['Leg', 1, 900, [0, 1200]], s: ['Screw', 1, 14000, [], 'mult', 10000], f: ['Foot', 2, 2500, [], 'mult', 1000], Q: ['Tube, m', 4, 200, [0, 0, 1800], 'mult', 500] },
  ORDER = ['t', 'u', 'M', 'L', 's', 'f', 'Q'], START = { A: [0, 200, 0, 200, 0, 200, 0, 200], B: [0, 300, 0, 300, 0, 300, 0, 300] },
  ALL = (() => { const S = { ...START }, out = {}; ORDER.forEach(k => { const [, lt, oh, sr = [], kind, L] = IT[k], g = WK.map((_, t) => sum(Object.keys(BOM).map(p => (BOM[p][k] || 0) * (S[p] || Z)[t]))), r = WK.map((_, t) => sr[t] || 0); out[k] = { g, r, ...mrp(g, r, oh, { lt, kind, L }) }; S[k] = out[k].S; }); return out; })(),
  sheet = k => { const q = ALL[k]; return tab(['Week', ...WK], [['Needed', ...show(q.g)], ['On its way', ...show(q.r)], ['Stock at the end', ...q.P.map(v => fmt(v))], ['Missing', ...show(q.N)], ['Must arrive', ...bold(q.A)], [`Must start (${IT[k][1]} ${IT[k][1] > 1 ? 'weeks' : 'week'} before)`, ...bold(q.S)]]); },
  ROP = 2640,
  /* Lots on two levels: 8 weeks of small desks, four legs in each */
  NET = [40, 90, 100, 100, 100, 100, 110, 110], KD = 600, HD = 8, KL = 4000, HL = 1.5, PATS = Array.from({ length: 256 }, (_, m) => WK.map((_, i) => m >> i & 1)),
  lots = (d, pat, K, h) => { const q = d.map(() => 0); let c = 0, last = -1; for (let t = 0; t < d.length; t++) { if (pat[t]) { last = t; c += K; } if (d[t] && last < 0) return { c: Infinity, q }; if (d[t]) { q[last] += d[t]; c += h * d[t] * (t - last); } } return { c, q }; },
  bestLots = (d, K, h) => PATS.reduce((b, p) => { const r = lots(d, p, K, h); return r.c < b.c - 1e-9 ? { ...r, p } : b; }, { c: Infinity }),
  ALONE = bestLots(NET, KD, HD), LEG1 = bestLots(ALONE.q.map(v => 4 * v), KL, HL), ONCE = lots(ALONE.q.map(v => 4 * v), ALONE.p, KL, HL).c,
  JOINT = PATS.reduce((b, p) => { const a = lots(NET, p, KD, HD); if (a.c === Infinity) return b; const l = bestLots(a.q.map(v => 4 * v), KL, HL); return a.c + l.c < b.c - 1e-9 ? { c: a.c + l.c, a, l } : b; }, { c: Infinity }),
  /* Five desks less */
  LONG = [105, 100, 100, 100, 100, 100, 110, 110, 110, 110, 110, 110], cancel = x => { const d = [...LONG]; d[1] -= x; const z = d.map(() => 0), a = mrp(d, z, 200, { lt: 1, kind: 'poq', L: 4 }), t = a.A.findIndex(v => v), need = a.S.map(v => 4 * v), l = mrp(need, z, 1220, { lt: 1 }); return { d, week: t + 1, lot: a.A[t], legWeek: t, legs: 4 * a.A[t], miss: l.S[0] + l.past, tube: .75 * (l.S[0] + l.past) }; },
  /* How far does a change travel? 50 real products, a part for each, a new plan every week */
  PLANS = [['Every week exactly what is missing', 'l4l', 'l4l'], ['A lot for 3 weeks when something is missing', 'poq', 'l4l'], ['The same, and the part in lots for 6 weeks', 'poq', 'poq'], ['A lot for 3 weeks, but only in every third calendar week', 'cal', 'cal']],
  waves = () => { const N = 12, top = [...Real.products].sort((a, b) => sum(b.weeks.slice(0, 24)) * b.price - sum(a.weeks.slice(0, 24)) * a.price).slice(0, 50), plan = (g, p, safe, kind, L, t0) => g.map((v, t) => { const need = m => { let q = safe - p + v, b = p - v; for (let k = t + 1; k < Math.min(g.length, t + m); k++) { b -= g[k]; q = Math.max(q, safe - b); } return Math.max(0, q); }; const q = kind === 'cal' ? (t0 + t) % 3 ? 0 : need(3) : p - v < safe - 1e-9 ? need(kind === 'poq' ? L : 1) : 0; p += q - v; return q; });
    return PLANS.map(([, k0, k1]) => { const c = [0, 0], q = [0, 0]; let miss = 0, dem = 0, set = 0, n = 0; top.forEach(({ weeks: y }) => { let f = y[0], old = null; for (let t = 1; t < 20; t++) f += .2 * (y[t] - f); let s0 = 3.5 * f, s1 = 1.5 * f; for (let t = 20; t < 48; t++) { const a = plan(Array(N).fill(f), s0, 2 * f, k0, 3, t), g = a.slice(1), b = plan(g, s1, 0, k1, 6, t + 1); if (old) for (let k = 0; k < 4; k++) [a, b].forEach((r, i) => { c[i] += Math.abs(r[k] - old[i][k + 1]); q[i] += old[i][k + 1]; }); old = [a, b]; set += a[0] > 0; n++; s0 += a[0]; miss += Math.max(0, y[t] - Math.max(0, s0)); dem += y[t]; s0 -= y[t]; s1 = Math.max(0, s1 + b[0] - g[0]); f = Math.max(.5, f + .2 * (y[t] - f)); } }); return { c: c.map((v, i) => v / q[i]), ok: 1 - miss / dem, set: set / n }; }); }, WAVE = waves(),
  /* Safety time or safety stock: a part with irregular needs, known in advance */
  rnd = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; },
  buffer = (kind, SS, ST, n = 6000) => { const r = rnd(5), d = Array.from({ length: n + 10 }, () => r() < .4 ? 50 * (1 + Math.floor(r() * 7)) : 0); let s = SS, inv = 0, miss = 0, tot = 0, on = []; for (let t = 0; t < n; t++) { on = on.filter(o => { if (o.w === t) s += o.x; return o.w > t; }); miss += d[t] - Math.max(0, Math.min(d[t], s)); tot += d[t]; s -= d[t]; inv += Math.max(0, s); let p = s + sum(on.map(o => o.q)); for (let k = 1; k <= 2 + ST; k++) p -= d[t + k]; if (p < SS) { const q = SS - p, u = r(); on.push({ q, w: t + 2 + (kind === 'time' ? u < .2 ? -1 : u < .4 ? 1 : 0 : 0), x: kind === 'qty' ? q * (u < .2 ? .8 : u < .4 ? 1.2 : 1) : q }); } } return { inv: inv / n, ok: 1 - miss / tot }; },
  BUF = { time: [buffer('time', 0, 0), buffer('time', 0, 1), buffer('time', 75, 0)], qty: [buffer('qty', 0, 0), buffer('qty', 0, 1), buffer('qty', 75, 0)] },
  NP = 'import numpy as np\n';
Lessons.s12 = { code: 'S12', title: 'MRP and the bill of materials', cpim: 4, lead: 'The master schedule says "200 small desks in week 3". But nobody can order a desk. You can order tube, screws and feet, and each of them needs its own time. This lesson turns a promise about desks into a list for this Monday: what must we order today, and what can wait? The arithmetic is only subtraction. The difficulty is that every number hangs on ten others.', strands: ['tech'],
  days: [['Nobody orders a leg', ['depend', 'jump', 'kit', 'drill1'], 60, 'You will see why the rule for reorder points fails for parts, and draw the tree of a desk.'],
    ['One part, six lines', ['net', 'shift', 'today', 'drill2'], 65, 'You will fill the MRP table for the legs and program it.'],
    ['Down the tree', ['levels', 'low', 'who', 'drill3'], 65, 'You will calculate all parts of the factory in the right order, and find the one thing that must happen today.'],
    ['One lot, two levels', ['blind', 'joint', 'solve', 'drill4'], 65, 'You will see how the best plan of one department makes the plan of the next one worse, and solve both together.'],
    ['Five fewer desks', ['less', 'wave', 'calm', 'drill5'], 65, 'You will follow a small change through the tree, measure it with real sales, and compare four cures.'],
    ['When the numbers are wrong', ['records', 'scrap', 'buffer', 'long', 'drill6'], 75, 'You will calculate with errors, losses and late trucks, and choose the right kind of safety.'],
    ['Monday morning', ['messages', 'limits', 'report', 'drill7'], 60, 'You will work through a list of messages like a planner, and say what the system does not see.']],
  sections: [
  /* ================= Part 1 ================= */
  { id: 'depend', lens: 'sc', title: 'Two kinds of demand', html: R`
<p>S11 ended with a schedule: so many desks in this week, so many in that one. The workshop looks at it and asks the next question. A desk is not made of schedule. Which parts do we need, how many, and when?</p>
<p>How many small desks will be sold in May? Nobody knows, so you need a forecast (S6) and a safety stock (S7).</p>
<p>How many legs do we need for 200 small desks? We need 800, and for this answer nobody needs a forecast or a normal distribution. If somebody in the office makes a "forecast for legs" with exponential smoothing, he is guessing a number that he could calculate.</p>
<p>This difference is the root of the whole lesson. The desk has [[independent demand::Demand that comes from customers. It must be forecast]], while the leg has [[dependent demand::Demand that follows from the plan for another product. It is calculated, not forecast]]. Joseph Orlicky of IBM made this the center of his book in 1975, and one of the first programs for it ran in a tractor factory in the 1960s. {{orl,jwe}} The method is called [[material requirements planning::Calculating backwards from the finished product: which part, how many, and when to order. Short: MRP]].</p>
<p>One item can have both. A repair shop buys 50 single legs a month as spare parts. This demand is independent, so it is forecast. The other 4,000 legs are calculated, and then you add the two.</p>
<div data-ask="0"></div>` },
  { id: 'jump', lens: 'data', title: 'The good rule that fails', html: R`
<p>What happens if we treat the leg like a product in a shop? In S11 the desks found their rhythm: 200 small and 300 large ones in every second week. Each desk has 4 legs. So the legs leave the store like this:</p>
$$0,\; 2{,}000,\; 0,\; 2{,}000,\; 0,\; 2{,}000,\; \dots$$
<p>The average is 1,000 a week, and the standard deviation is also 1,000. The time to make new legs is 1 week. The formula of S7 for a service of 95% gives a reorder point of $1{,}000 + 1.64 \cdot 1{,}000 = 2{,}640$. With lots of 2,000, let it run:</p>
<div data-fig="saw"></div>
<p>Read off the average stock in the figure, and then switch to "Calculated". What has disappeared, and what has stayed the same?</p>
<p>The rule works, because no leg is ever missing. But on average 3,640 legs lie on the shelf, for a need that everybody could have known. If you calculate, the legs are finished in the week in which they are used, and the shelf is empty at the end of every week.</p>
<p>S7 gave us this formula with a proof, so where is the mistake? It is not in the arithmetic. The formula was made for demand that is <b>random</b>, and the legs are not random. They only look like it if you forget the desks. The standard deviation measures here what we have not looked up.</p>
<div data-ask="1"></div>` },
  { id: 'kit', lens: 'math', title: 'All parts or no desk', html: R`
<p>You may answer: "3,640 legs are cheap, and nothing is ever missing. So why not live with it?" There is a second reason, and it is worse. A desk needs all its parts at the same time. Assume that each part has a service of 95%, which sounds good. Our small desk is made of a top, legs and screws. If the three are independent (T4):</p>
$$0.95^3 = ${fmt(.95 ** 3, 3)}$$
<p>One start in seven fails, because something is missing. And a desk is a simple thing.</p>
${tab(['Different parts in the product', 'Each part at 95%', 'Each part at 99%'], [3, 10, 20, 50, 200].map(n => [n, pc(.95 ** n), pc(.99 ** n)]))}
<p>With 50 parts at 95% you can start 8 of 100 times. The assembly hall is full of half-finished machines that wait for one part each. This is why factories of cars and airplanes could not live with the rule for shops. They need the matching numbers of <b>all</b> parts in the same week. For this you must know what belongs together.</p>
<p>Here is the family of our two desks. An item that is made of others is called the <b>parent</b>, and its parts are the <b>children</b>.</p>
${tab(['One piece of', 'is made of', 'Lead time'], [['Desk 120', '1 top 120, 4 legs, 16 screws', '1 week'], ['Desk 160', '1 top 160, 4 legs, 1 beam, 20 screws', '1 week'], ['Beam (under the large top)', '1.5 m tube, 4 screws', '1 week'], ['Leg', '0.75 m tube, 1 foot', '1 week'], ['Top 120 and top 160', 'bought', '2 weeks'], ['Foot', 'bought, boxes of 1,000', '2 weeks'], ['Screw', 'bought, boxes of 10,000', '1 week'], ['Tube (steel)', 'bought, bundles of 500 m', '4 weeks']])}
<div data-ask="2"></div>` },
  { id: 'drill1', lens: 'math', title: 'Practice: trees and chances', html: R`<div data-drills="0-4"></div>` },
  /* ================= Part 2 ================= */
  { id: 'net', lens: 'math', title: 'What do we need, and what is missing?', html: R`
<p>With this family tree we can calculate. Take one part and go slowly, because everything that comes later is only a repetition.</p>
<p>Take the legs. The desks of week 3 are assembled in week 2, so 2,000 legs are needed in week 2, and again in weeks 4, 6 and 8. On the shelf are 900 legs, and another 1,200 are in the workshop and will be ready in week 2. (Such an order that is already running is called a <b>scheduled receipt</b>. The large words of the software are only names for simple things.)</p>
${sheet('L')}
<p>Cover the lower lines and go through it from left to right. In week 2, $900 + 1{,}200 - 2{,}000 = 100$, so the legs are enough. In week 4, $100 - 2{,}000 = -1{,}900$, so 1,900 are missing. This is the [[net requirement::What is missing after the stock and the orders on their way have been used]]. The whole idea fits in one line:</p>
$$\boxed{\;\text{missing}_t = \max\big(0,\; \text{needed}_t - \text{stock}_{t-1} - \text{on its way}_t\big)\;}$$
<p>With a safety stock, add it to the needed amount. You know this table already. It is the bathtub of S11 with other names. The difference is where the first line comes from: not from customers, but from the plan of the parent.</p>
<div data-ask="3"></div>` },
  { id: 'shift', lens: 'sc', title: 'Backwards in time', html: R`
<p>1,900 legs must be there in week 4. The workshop needs one week, so the work must start in week 3. This is the second idea of MRP, and there is no third one:</p>
$$\text{start week} = \text{week of need} - \text{lead time}$$
<p>So you first subtract what you have, and then you go back in time. Do it for the whole chain of one large desk that should be finished in week 7:</p>
${tab(['Item', 'Needed in week', 'Must start in week'], [['Desk 160', '7', '6'], ['Top 160', '6', '4'], ['Leg and beam', '6', '5'], ['Foot', '5', '3'], ['Tube', '5', '<b>1</b>']])}
<p>In week 1, when somebody orders tube, no customer has asked for this desk. The tube of today belongs to the desks of week 7. Whoever says "we have no orders for week 7, let us wait with the steel" has decided that there will be no desks in week 7.</p>
<p>Notice what the lead time of a leg contains. Bending and welding takes about seven minutes. The rest of the week is waiting (S17). MRP takes "1 week" as a constant, no matter whether the workshop has 200 legs to make or 4,000. We will come back to this weak point in Part 6.</p>
<p>Before you use the figure, answer this: the steel supplier now needs 5 weeks. For which week can you still promise a large desk?</p>
<div data-fig="chain"></div>
<div data-ask="4"></div>` },
  { id: 'today', lens: 'tech', title: 'Which of these numbers is real?', html: R`
<p>The table is full of numbers now, but which of them asks you to do something? Look at the last line again, with 1,900 in week 3, 2,000 in week 5 and 2,000 in week 7. These are not orders. They are the intentions of a computer, and tomorrow it may intend something else. The software calls them <b>planned orders</b>.</p>
<p>Only the number in the <b>first week</b> asks for an action. If a planner presses the button, the planned order becomes a real one. From now on it stands in the second line ("on its way"), and the computer does not move it any more. It can only complain about it.</p>
<p>This is the same thought as in S10: plan far, decide only the next step. The far weeks are calculated because the <b>children</b> need them. The feet for the 2,000 legs of week 5 must be ordered in week 3.</p>
<p>Change the stock and the lead time in the figure until a start would lie in the past. What would you do on this morning?</p>
<div data-fig="item"></div>
<div data-ask="5"></div>
<div data-run="0"></div>` },
  { id: 'drill2', lens: 'math', title: 'Practice: one table', html: R`<div data-drills="5-9"></div>` },
  /* ================= Part 3 ================= */
  { id: 'levels', lens: 'sc', title: 'The start of the parent is the need of the child', html: R`
<p>One part is finished, but a factory has thousands, and they hang together. How does the plan of the leg reach the steel supplier?</p>
<p>Now look at the tube. Who needs it? The legs need 0.75 m each, and the beams 1.5 m each. And <b>when</b> do they need it? They need it when the work on them starts. So take the last line of both tables:</p>
${tab(['Week', ...WK], [['Legs that must start', ...show(ALL.L.S)], ['Beams that must start', ...show(ALL.M.S)], ['Tube, m', ...bold(ALL.Q.g)]])}
<p>Check week 3: $0.75 \cdot 1{,}900 + 1.5 \cdot 300 = 1{,}425 + 450 = 1{,}875$. This is the only connection between two levels, and it can be written in general:</p>
$$\boxed{\;\text{need of the child}_t = \sum_{\text{parents}} \text{pieces per parent} \cdot \text{start of the parent}_t\;}$$
<p>In the language of T13 this is one row of the matrix $B$, multiplied by the plans of all parents. Then the same six lines again. The tube comes in bundles of 500 m, and 1,800 m will arrive in week 3:</p>
${sheet('Q')}
<p>Look at the last line in week 1: <b>2,000 m of tube, today.</b> It is the only number in week 1 in the whole factory. So from seven items and eight weeks, that is 56 cells, the answer to "what do I do this morning?" is one phone call to the steel supplier. If you forget it, you will notice in week 5.</p>
<div data-ask="6"></div>` },
  { id: 'low', lens: 'math', title: 'In which order?', html: R`
<p>You now do the same six lines for all items. In which order? It seems not to matter, but the screw is a trap. It goes into the desk directly, and it also goes into the beam, which goes into the desk. If a program calculates the screws right after the desks, it finds 9,200 for week 2 and knows nothing about the beams, because they have not been calculated yet. So it orders too little.</p>
<p>The way out: give each item a number, the length of its <b>longest</b> way down from a finished product. This is the [[low-level code::The deepest level on which a part appears in any product. MRP calculates the items in this order]].</p>
${tab(['Code', 'Items', 'Why'], [['0', 'desk 120, desk 160', 'Sold to customers'], ['1', 'top 120, top 160, leg, beam', 'Only in desks'], ['2', 'screw, foot, tube', 'The screw is in the desk (1 step) and in the beam (2 steps). The longest way counts']])}
<p>Now calculate all items of code 0, then code 1, then code 2. When it is the turn of an item, all its parents are finished. You did the same in T13, where you sorted a matrix until all numbers were below the diagonal. In Python it is one line of sorting.</p>
${tab(['Must start in week', ...WK], ORDER.map(k => [IT[k][0], ...bold(ALL[k].S)]))}
<p>What if the tree has a circle, a glue that contains a little of itself? Then no order exists, and the program would run forever. Real software checks this whenever somebody saves a new parts list.</p>
<div data-ask="7"></div>
<div data-run="1"></div>` },
  { id: 'who', lens: 'sc', title: 'The question from below', html: R`
<p>You have walked down the tree. On some mornings you must walk up.</p>
<p>The steel supplier calls, because the 1,800 m for week 3 will come one week late. Who is hurt?</p>
<p>Read the tree upwards. In week 3 the tube is needed for 1,900 legs and 300 beams. The legs are needed in week 4 for 200 small and 300 large desks, which are finished in week 5. So: <b>500 desks of week 5 are in danger.</b> In S11 you gave promises on them. The language school and the architect are on this list.</p>
<p>Going up like this is called [[pegging::Following a need upwards: for which parents, and finally for which customers, is this part?]]. It turns "the steel is late" into "I must call Mr. Vu today". And it helps to repair the damage. There are 200 m on the shelf. That is enough for 100 beams and 66 legs, or for 266 legs. With a complete list you can ask the right question: <b>which desks do we save with these 200 m?</b></p>
<p>Without beams, a large desk is not possible, and a small one is. 266 new legs and the 100 that are left from week 2 make 91 small desks. Now you can call the customers in the right order.</p>
<div data-ask="8"></div>
<div data-essay="0"></div>` },
  { id: 'drill3', lens: 'math', title: 'Practice: from level to level', html: R`<div data-drills="10-14"></div>` },
  /* ================= Part 4 ================= */
  { id: 'blind', lens: 'math', title: 'Two departments, two perfect plans', html: R`
<p>The calculation is complete now, and it is correct. Is it also cheap? So far we have not asked this question.</p>
<p>Until now each part was started exactly when it was missing, as if a start were free. But a start costs money, and in S5 you learned the best answer for one item. Here are two items on top of each other, in a small workshop next door that makes only the small desk. The needs of eight weeks are</p>
$$${NET.join(',\\; ')}$$
${tab(['', 'One start costs', 'One piece on the shelf for a week'], [['Desk (assembly)', '600', '8'], ['Leg (welding)', '4,000', '1.5']])}
<p>All costs are in thousand VND. The assembly calculates its best plan with the method of S5. A start is cheap, and a desk on the shelf is expensive. So making every week exactly what is needed costs $8 \cdot 600 = ${big(ALONE.c)}$, and no other plan is cheaper. The head of assembly is satisfied.</p>
<p>His plan goes to the welding shop, times four: 160, 360, 400, 400 and so on. The welders also calculate their best plan for these numbers: ${LEG1.q.filter(v => v).map(v => fmt(v)).join(' legs in week 1 and ')} in week 5. It costs ${fmt(LEG1.c)}, and they are satisfied, too.</p>
<p>Together this is ${fmt(ALONE.c)} + ${fmt(LEG1.c)} = <b>${fmt(ALONE.c + LEG1.c)}</b>. You have two perfect plans. But are they together the perfect plan for the factory?</p>
<div data-ask="9"></div>` },
  { id: 'joint', lens: 'math', title: 'Worse for one, better for both', html: R`
<p>Try it. Click the weeks in which a lot starts. The legs that wait on the shelf cost 6 per desk (4 times 1.5), the desk itself 8. So a leg that waits <b>inside</b> a finished desk costs only 2 more than a leg that waits alone. Begin with both best plans as they are, and look for a change that makes the red bar shorter.</p>
<div data-fig="two"></div>
<p>The best plan for both: desks in every second week, ${JOINT.a.q.filter(v => v).join(', ')}. For the assembly this is <b>worse</b>, ${fmt(JOINT.a.c)} and not ${fmt(ALONE.c)}. But the legs become cheaper by ${fmt(LEG1.c - JOINT.l.c)}. In total ${fmt(JOINT.c)}, which is ${pc(1 - JOINT.c / (ALONE.c + LEG1.c))} less.</p>
<p>Why is it cheaper? If the assembly takes legs in every week, the legs must lie on the shelf in between. If it takes them in larger steps, the legs move into the desks earlier, and the shelf is empty. The assembly could not see this, because the cost arises in another department. And the MRP calculation goes only downwards, so the child must accept what the parent has decided.</p>
<p>You have met this sentence in other clothes. In S2 the owner looked only at his turns. In S9 each member of the chain ordered sensibly, and together they made a wave. <b>The sum of the best parts is not the best whole.</b> When somebody tells you that his department has reached its optimum, ask where the costs went.</p>
<div data-ask="10"></div>` },
  { id: 'solve', lens: 'tech', title: 'Say it to the solver', html: R`
<p>With two items and eight weeks you can test all plans. With 200 items you need a model. You have everything from R1: the bathtub for each item, and a yes-or-no variable $y$ for "a lot starts in this week". For the leg, the outflow of the bathtub is four times the lot of the desk:</p>
$$s^{leg}_t = s^{leg}_{t-1} + x^{leg}_t - 4\,x^{desk}_t \qquad\qquad x_t \le M\,y_t$$
<p>The second rule says: no lot without a start. $M$ is a number that is large enough, here the need of all eight weeks. The rule "4 times the desk" ties both levels together, and the solver sees the whole.</p>
<p>So why does the software not do this for the whole factory? People have tried since the 1980s. With 5,000 items and 50 weeks there are 250,000 yes-or-no decisions, and the models of that time were far too slow. Today many companies solve such a model, but only for the few items with expensive starts. For all others they use a simple rule. For screws, nobody needs an optimum.</p>
<div data-ask="11"></div>
<div data-run="2"></div>` },
  { id: 'drill4', lens: 'math', title: 'Practice: lots on two levels', html: R`<div data-drills="15-18"></div>` },
  /* ================= Part 5 ================= */
  { id: 'less', lens: 'sc', title: 'A customer cancels, and steel is missing', html: R`
<p>There is a second weakness, and it frightens planners more than the first one. The plan is made again every week, and small news can have strange consequences. Guess what happens in this story.</p>
<p>It is another Monday. There are 200 small desks in stock, and the needs are 105 this week, then 100, 100, 100 and 100. The rule for the lot says that when something is missing, you make the need of 4 weeks at once. At the end of week 2, 5 desks are missing, so a lot of 305 starts today. The 1,220 legs for it are ready. No tube is on the shelf, and none is needed. So everything fits.</p>
<p>At 9 o'clock a café cancels 5 desks for week 2. Good, says the sales department, then the workshop has less stress.</p>
<div data-fig="cancel"></div>
<p>What has happened? With 5 fewer desks, nothing is missing in week 2. The first gap is now in week 3. So the lot moves to week 3, and "the need of 4 weeks" now includes week 6. The lot is ${cancel(5).lot} desks and not 305. For this we need 1,600 legs in week 2, but we have 1,220. The other 380 need ${cancel(5).tube} m of tube, <b>today</b>. The tube takes 4 weeks.</p>
<p>So a customer wants <b>less</b>, and the computer prints a red message about missing steel. The planner thinks that the program is broken. It is not. Go back through the three steps and try to find a mistake. Each single step was correct. The lot has turned a small change of the amount into a large change of the week. Planners call this <b>nervousness</b>, and it worried them so much that Carlson, Jucker and Kropp developed a lot-size rule against it in 1979. {{cjk}}</p>
<div data-ask="12"></div>` },
  { id: 'wave', lens: 'data', title: 'How far does the wave run?', html: R`
<p>One example proves only that it can happen. How often does it happen? Take the 50 best-selling products of the real shop again (S11). For each one, plan 12 weeks ahead, every week anew, for 28 weeks. Each product also has one part that must start one week earlier. Then compare: how much of last week's plan for the next four weeks is different today?</p>
${tab(['Rule for the lots', 'Product: plan changed', 'Part: plan changed', 'Delivered at once', 'Starts'], WAVE.map((w, i) => [PLANS[i][0], pc(w.c[0]), pc(w.c[1]), pc(w.ok, 1), 'every ' + fmt(1 / w.set, 1) + ' weeks']))}
<p>(A lot that moves by one week counts twice, so more than 100% is possible.) Go down the table line by line.</p>
<p><b>Without lots</b>, the plan is calm, and the part is even calmer than the product. A little more, a little less, but always in the same week. <b>With lots</b>, everything jumps, and the part jumps more than the product. If the part also has lots, it becomes worse again. The wave grows on the way down, like the bullwhip of S9, but inside one building.</p>
<p>And then look at the last line. It has <b>the same number of starts</b> as the second one, but it is nearly as calm as the first. So lots alone are not guilty. What is different there? This is the subject of the next section.</p>
<div data-ask="13"></div>
<div data-run="3"></div>` },
  { id: 'calm', lens: 'sc', title: 'Four cures', html: R`
<p>You understand now where the trembling comes from: a small change pushes a lot over the border of a week. So a cure must work at one of three places: at the change, at the lot, or at the border.</p>
<p><b>Freeze the top.</b> You did this in S11. If the master schedule stands still, nothing below can tremble because of it. In a large simulation, Blackburn, Kropp and Millen compared five cures, and freezing and one other were the best under most conditions. {{bkm}}</p>
<p><b>Give a change a price.</b> This was the other one. The program may move a lot, but only if it saves more than a fixed fee. In the model of Part 4 this is one more line, a variable for "different from last week", with a cost.</p>
<p><b>Fix the weeks, not the amounts.</b> This is the last line of the table. "We make this part in weeks 3, 6, 9, 12" is a promise about time. The amount may change until the last day. The supplier can plan his truck, the welder his tool. Only the number on the paper changes. The price: the lot cannot come earlier in an emergency, and in our test ${pc(WAVE[1].ok - WAVE[3].ok, 1)} fewer desks were delivered at once.</p>
<p><b>No lots on the lower levels</b>, if a start is not really expensive. Each lot rule is an amplifier. Do not install one because the software offers it.</p>
<p>And one tool for the single case: the <b>firm planned order</b>. The planner nails one lot to its week. The computer must calculate around it. In the example with the café he would nail the lot of 305 to week 2, and the whole trouble would not exist. Five desks more on the shelf, for a week. That was the real price of calm.</p>
<div data-ask="14"></div>
<div data-essay="1"></div>` },
  { id: 'drill5', lens: 'math', title: 'Practice: changes and cures', html: R`<div data-drills="19-22"></div>` },
  /* ================= Part 6 ================= */
  { id: 'records', lens: 'data', title: 'The program believes everything', html: R`
<p>Suppose that the plan is calm and nobody cancels anything. The table can still be wrong, for a very simple reason.</p>
<p>The first thing that MRP does is to subtract. It subtracts the stock on the screen, not the stock on the shelf. If the screen says 900 legs and there are 700, then in week 2 there are 1,900 legs for 2,000 places. 25 desks stay unfinished on a Friday afternoon, and nobody was warned.</p>
<p>In S4 you saw a study in which 65% of the records in shops were wrong. A shop survives this, because each product stands alone. For a desk, all records must be right at once. If 95% of them are, and the large desk needs 7 items on all levels (desk, top, leg, beam, screw, foot, tube):</p>
$$0.95^7 = ${fmt(.95 ** 7, 2)}$$
<p>In three cases of ten, some number in the calculation is wrong. The parts lists must also be right. If the change "20 screws, no longer 18" has not reached the computer, then 600 screws are missing for every 300 desks, again and again, and everybody blames the warehouse.</p>
<p>So before anybody buys a better algorithm, he should count (S4, cycle counting). An error is found fastest just after the shelf was emptied for a lot, when only a few pieces are left to count. An MRP system with bad records is a very fast way to order the wrong things.</p>
<div data-ask="15"></div>` },
  { id: 'scrap', lens: 'math', title: 'Some legs will not survive', html: R`
<p>Now the records are perfect, but the parts are not. Of 100 legs that start, 3 are scratched during painting and thrown away. You need 1,900 good ones. How many do you start? It is not $1{,}900 \cdot 1.03 = 1{,}957$. Let $q$ be the number of starts. Then $0.97\,q$ survive, so</p>
$$0.97\,q = 1{,}900 \quad\Rightarrow\quad q = \frac{1{,}900}{0.97} = 1{,}958.8 \to 1{,}959$$
<p>Here the difference is only two legs. But with a loss of 30% it is $1{,}900 \cdot 1.3 = 2{,}470$ against $1{,}900/0.7 = 2{,}715$. So you must divide by the share that survives.</p>
<p>Over several levels the losses multiply. If the tube loses 5% in cutting, the leg 3% in painting and the desk 2% in the final test, then of what you bought $0.95 \cdot 0.97 \cdot 0.98 = ${fmt(.95 * .97 * .98, 3)}$ arrives at the customer. You need ${pc(1 / (.95 * .97 * .98) - 1, 1)} more tube than the drawing says.</p>
<p>And $1/0.97$ is only right on average. Of 1,959 legs, sometimes 40 fail and sometimes 75 (T6: binomial, standard deviation $\sqrt{1959 \cdot 0.03 \cdot 0.97} = ${fmt(Math.sqrt(1959 * .03 * .97), 1)}$). If exactly 1,900 must be ready on Friday, you start about 12 more, or you keep a few on the shelf. This leads to the next question.</p>
<div data-ask="16"></div>` },
  { id: 'buffer', lens: 'data', title: 'Extra pieces, or extra days?', html: R`
<p>We have said that a part needs no safety stock, because its need is known. This was too simple. The need of parts is known, but the supply can still surprise us in two ways. The truck comes in the wrong <b>week</b>, or it comes with the wrong <b>amount</b>. So there are two kinds of protection:</p>
<ul><li><b>Safety stock</b> (S7): some pieces more than calculated, always.</li>
<li>[[safety time::Ordering everything some days or weeks earlier than calculated]]: the right amount, but ordered one week early.</li></ul>
<p>Whybark and Williams asked in 1976 which one is better, and let a computer play both against both problems. {{wwi}} We repeat the idea. The part is needed in irregular amounts, on average 80 a week, and the needs are known. In the first world one delivery in five comes a week late and one in five a week early. In the second world the time is right, but one in five has 20% too little and one in five 20% too much.</p>
${tab(['', 'No protection', 'One week earlier', '75 pieces more'], [['Wrong week', ...BUF.time.map(v => `${pc(v.ok, 1)} (stock ${fmt(v.inv)})`)], ['Wrong amount', ...BUF.qty.map(v => `${pc(v.ok, 1)} (stock ${fmt(v.inv)})`)]])}
<p>Switch between the two worlds in the figure. In which one is the early truck far above the line, and in which one is it below?</p>
<div data-fig="buffers"></div>
<p>Both cost about 80 pieces of stock. Against wrong weeks, time is far better: the early order always contains <b>exactly the right amount</b> for the lot that is in danger, whether it is 50 or 350. A fixed pile of 75 is too large for one lot and too small for the next. Against wrong amounts, the pile wins, because it repairs the gap at once. An early truck with too few pieces is still a truck with too few pieces.</p>
<p>The rule of Whybark and Williams fits in one sentence: <b>against wrong time use time, against wrong amounts use pieces.</b> Later work adds a warning. Safety time needs known needs. If the plan of the parent itself changes until the last week, then safety stock is the more robust choice. {{buz}}</p>
<div data-ask="17"></div>
<div data-run="4"></div>` },
  { id: 'long', lens: 'sc', title: 'The most expensive number in the system', html: R`
<p>If an early order helps, is a very early one even better? A planner has trouble with late legs. In the master data of the leg stands "lead time: 1 week", and he changes it to 3. Now everything starts two weeks earlier, and nothing is late. Is the problem solved?</p>
<p>By Little's law (S2), the work in the shop is $L = \lambda W$. With 1,000 legs a week and a planned time of 1 week, there are 1,000 legs in the shop. With 3 weeks, there are 3,000. The workshop has not become slower or faster. It only has three times as much lying around. And everything that lies around waits, gets scratched, and must be counted.</p>
<p>And it does not even help for long. With more orders in the shop, each order waits longer. The real time grows until it fills the planned time, the next planner sees "3 weeks and still late", and writes 4. This circle, which you know from S17, has a name in the literature: lead time syndrome. One study found that frequent updates can make a production system lose control, with erratic and very long times. {{sef}}</p>
<p>So do not ask "how long does it take?" and write down the answer. Ask <b>"how long should it take, if the shop is not full of too much work?"</b> A planned lead time is a decision. It decides how much of your money lies in the workshop.</p>
<div data-ask="18"></div>` },
  { id: 'drill6', lens: 'math', title: 'Practice: losses and buffers', html: R`<div data-drills="23-27"></div>` },
  /* ================= Part 7 ================= */
  { id: 'messages', lens: 'tech', title: 'A list of messages', html: R`
<p>You know the calculation and its weak points. What does the job look like on a Monday morning?</p>
<p>Nobody reads 5,000 tables. During the night the program calculates everything, and in the morning the planner sees only the cells where the plan and the real orders do not match. There are only a few kinds of messages:</p>
${tab(['Message', 'It means', 'Typical answer'], [['Release', 'A planned order has reached week 1', 'Check that all children are there, then press the button'], ['Expedite', 'A real order is needed earlier than its date', 'Call. Can they send half of it earlier?'], ['De-expedite', 'A real order comes earlier than needed', 'Tell them! It makes room for the urgent one'], ['Cancel', 'A real order is not needed at all', 'Often a sign of a cancelled parent. Look upwards first'], ['Past due', 'The start date lies in the past', 'The normal way is closed. Ask who can solve it']])}
<p>In most companies the second message is answered with much energy, and the third is ignored. This is a mistake, and it hurts only later. If you tell the supplier only when something is urgent and never when something can wait, then after some months he stops believing your dates. Then <b>every</b> order needs a phone call.</p>
<p>A planner has perhaps 200 messages and 4 hours. So he sorts. First those which stop the assembly this week. Then those with the longest lead time, because there a lost day cannot be repaired. Screws that come three days early can wait forever.</p>
<div data-ask="19"></div>` },
  { id: 'limits', lens: 'sc', title: 'What the system does not see', html: R`
<p>One weak point is left, and it is the largest one. Look at the legs once more. In weeks 3, 5 and 7 the workshop must make 1,900 or 2,000 legs, in the other weeks none. Welding needs 0.12 hours for a leg. The welding shop has 160 hours a week.</p>
${tab(['Week', ...WK], [['Legs that start', ...show(ALL.L.S)], ['Hours', ...show(ALL.L.S.map(v => Math.round(v * .12)))], ['Load of 160 hours', ...ALL.L.S.map(v => v ? `<b>${pc(v * .12 / 160)}</b>` : '0%')]])}
<p>The plan is impossible, and the computer has not said a word. MRP assumes that every department can do any amount of work in its lead time. It knows <b>what</b> and <b>when</b>, but not <b>who shall do it</b>. On average the load is ${pc(1000 * .12 / 160)}, so it could be done, if half of the legs were made one week earlier. But MRP does not move anything because of capacity.</p>
<p>In practice people close the circle by hand: calculate the material, add up the hours for each department, change the master schedule if something is too much, and calculate again. Software since the 1980s supports this circle and is called MRP II, and with accounting and personnel around it, ERP. {{jwe}} The better way is to plan material and capacity at the same time, as in your model of Part 4. This is what APS systems promise (S14).</p>
<div data-ask="20"></div>` },
  { id: 'report', lens: 'sc', title: 'Would you still use it?', html: R`
<p>You have now seen everything that is wrong with MRP. It is nervous, it is blind for capacity, it takes the lead time for a constant, it plans each level alone, and it believes every number. And yet, fifty years later, it is still the heart of the planning software in a great many factories. Why?</p>
<p>Because the core is true. A desk <b>has</b> four legs, and the steel <b>does</b> take four weeks. No forecast and no artificial intelligence changes this. A company that calculates its parts from its plan has a common language, because purchasing, workshop and sales use the same numbers. The weak points are at the edges, and you now know a tool for each of them:</p>
${tab(['Weak point', 'What helps'], [['Nervous', 'Frozen zone, fixed weeks, firm orders'], ['Blind for capacity', 'Rough-cut check (S11), detailed schedule (S13)'], ['Lead time as a constant', 'Short planned times, a limit for the work in the shop (S17)'], ['Each level alone', 'One model for the few expensive lots (R1)'], ['Believes every number', 'Cycle counting, clean parts lists (S4)']])}
<p>The last skill is to explain a result to people who do not know the table. Do not say "the net requirement of tube has a planned order release in period 1". Say: "If we do not order steel today, there will be no desks in week 7."</p>
<div data-ask="21"></div>
<div data-essay="2"></div>` },
  { id: 'drill7', lens: 'math', title: 'Practice: the working day', html: R`<div data-drills="28-31"></div>` }],
  mine: [[R`Explain it`, R`Explain with a birthday cake for Saturday why nobody needs a forecast for eggs once the number of guests is fixed. What must you do on which day, and which ingredient must be ordered first?`], [R`Use it`, R`Draw the tree of something that you make yourself, with amounts and lead times. Walk down once to find the first action, and walk up once from a part that is late.`], [R`Doubt it`, R`A planner solves every delay by writing a longer lead time into the system. Predict what the workshop will look like after a year, and say which one number you would show him.`]],
  asks: [
    { q: 'Which of these must be forecast?', opts: [['Replacement feet that customers buy in the online shop', 'Customers decide, so nobody can calculate it. Independent demand.'], ['The feet for next month\'s desks', 'The plan of the desks tells you: 4 per desk.'], ['The tube for the legs', 'It follows from the legs, and they follow from the desks.']] },
    { q: 'Why does the reorder point keep so many legs on the shelf?', opts: [['It treats a known jump as if it were a random one', 'The large standard deviation comes from the rhythm of the desks, and this rhythm is known.'], ['Because 95% is too high', 'With 80% the average would still be above 2,800.'], ['Because the lots are too large', 'Smaller lots help a little. The reserve of more than 2,000 legs stays.']] },
    { q: 'A machine has 20 different parts, each is there with a chance of 99%. What is the chance in percent that all are there? One decimal.', num: 81.8, tol: .06, hint: '$0.99^{20}$', why: 'So even with 99%, every fifth start fails.' },
    { q: 'Needed 600, stock 150, on its way 200. How many are missing?', num: 250, tol: .01, hint: 'Subtract both.', why: '$600 - 150 - 200 = 250$. If the result were negative, nothing would be missing.' },
    { q: 'A top is needed in week 9. Its lead time is 2 weeks, and the wood for it takes 5 weeks. In which week must the wood be ordered?', num: 2, tol: .01, hint: 'The top must start in week 7.', why: '$9 - 2 = 7$, and $7 - 5 = 2$.' },
    { q: 'What is the difference between a planned order and an order that is on its way?', opts: [['The planned order can still be changed by the program at any time, the other one is real', 'This is why only the first week needs a decision.'], ['The planned order is larger', 'The size has nothing to do with it.'], ['There is no difference', 'For the supplier there is a very large one: he knows only the second.']] },
    { q: 'In one week 400 legs (0.75 m each) and 50 beams (1.5 m each) start. How many meters of tube are needed?', num: 375, tol: .01, hint: 'Add both parents.', why: '$300 + 75 = 375$ m, in the week in which the work starts.' },
    { q: 'A bolt is in the finished product, in a part of code 1 and in a part of code 3. What is its low-level code?', num: 4, tol: .01, hint: 'The longest way counts.', why: 'The deepest parent has code 3, so the bolt has code 4. It must wait until this parent is calculated.' },
    { q: 'Why do you follow a need upwards when a supplier is late?', opts: [['To find out which customers are hurt, and what to save first', 'Then a problem with steel becomes a list of phone calls.'], ['To find out who is guilty', 'This does not bring any steel.'], ['To calculate the amount again', 'The amount is known. The question is who is waiting for it.']] },
    { q: 'What did the head of welding do wrong?', opts: [['Nothing. He found the best plan for the needs that he was given', 'The needs themselves were the problem, and he could not change them.'], ['He should have made legs in every week', 'This would cost 32,000.'], ['He forgot the desks', 'He was not asked about them.']] },
    { q: 'Why do two-week lots of desks help the welding shop?', opts: [['The legs leave the shelf earlier and wait inside the desks, where waiting costs only a little more', 'A leg in a desk costs 2 per desk more than a leg alone, not 8.'], ['The welding shop needs fewer legs', 'It makes 3,000 in both plans.'], ['The assembly saves starts', 'It does, but it loses more in storage: its own plan is worse.']] },
    { q: 'What does the rule $x_t \\le M y_t$ do?', opts: [['If $y_t = 0$, no piece can be made in this week', 'And if $y_t = 1$, the limit is so high that it does not matter. The start is paid.'], ['It limits the capacity', 'Only if you put in the real capacity for $M$. This is a nice extension.'], ['It makes sure that a lot is made in every week', 'No, $y_t = 0$ is allowed.']] },
    { q: 'In the example, which decision turned a small change into a large one?', opts: [['The lot of 4 weeks', 'Without lots, 5 fewer desks would simply be 5 fewer desks.'], ['The lead time of the tube', 'It turns the change into a problem, but the change itself comes from the lot.'], ['The cancelled order', 'Five desks are a small thing. In a plan without lots nobody would notice them.']] },
    { q: 'Why does the plan of the part change more than the plan of the product?', opts: [['A moved lot of the parent is a moved need of the child, and the child has its own rules on top', 'Each level adds its own jumps.'], ['Parts are cheaper', 'The price is not in the calculation.'], ['Because parts have more customers', 'Here each part has only one parent.']] },
    { q: 'You make a part "every third week, whatever happens". What do you lose?', opts: [['The chance to react between two lots', 'So you need a little more stock, or you deliver a little less.'], ['Nothing', 'In the test about 3% less was delivered at once.'], ['The rhythm', 'This is what you win.']] },
    { q: 'The screen says 500, and in reality there are 420. When does the factory notice it?', opts: [['When the last 80 pieces are missing in the middle of a lot', 'Always at the worst moment. This is why you count before.'], ['In the next calculation', 'The program sees only the screen.'], ['Never', 'The desk without legs will be noticed.']] },
    { q: '10% of the tops are damaged. You need 450 good ones. How many do you start?', num: 500, tol: .01, hint: '$0.9 \\cdot q = 450$', why: '$450/0.9 = 500$. With $450 \\cdot 1.1 = 495$ you would be 4 or 5 short.' },
    { q: 'A supplier always sends the right number, but never on the right day. Which protection fits?', opts: [['Safety time', 'The right amount, a little earlier.'], ['Safety stock', 'It helps against wrong amounts. Against a whole lot that is late, a fixed pile is mostly too small.'], ['Larger lots', 'Then a larger lot is late.']] },
    { q: 'The planned lead time grows from 1 week to 2, with 500 pieces a week. How many more pieces are in the shop on average?', num: 500, tol: .01, hint: 'Little\'s law: $L = \\lambda W$', why: 'One more week with 500 pieces a week.' },
    { q: 'Which message is ignored in most companies, although it is free help?', opts: [['An order comes too early and can wait', 'It makes room for the urgent things, and it keeps your dates believable.'], ['An order is late', 'This one is loud enough.'], ['A planned order can be released', 'This is the daily work.']] },
    { q: 'What does MRP assume about the workshop?', opts: [['That it finishes any amount within the lead time', 'This is the largest hole in the method. S13 starts here.'], ['That it never works on Sunday', 'The calendar can be stored.'], ['That it has exactly 160 hours', 'It does not know any hours at all.']] },
    { q: 'What is the true core of MRP?', opts: [['Subtract what you have, then go back in time, level by level', 'All else is comfort and software.'], ['Forecasting the parts', 'Exactly not this.'], ['Finding the cheapest plan', 'It finds a plan in which everything fits together, not the cheapest one.']] }],
  essays: [
    { q: 'The steel comes one week late. 200 m are on the shelf, the assembly of week 4 needs 1,875 m. Write to the head of sales, 70 to 130 words: which desks are in danger, what you suggest, and what you need from him today.', min: 36, answer: R`<p>Our steel supplier has told me that the delivery for week 3 will come in week 4. This concerns the 500 desks that should be finished in week 5: 200 small and 300 large ones.</p><p>With the steel that we have, we can make legs for about 90 small desks. For large desks it is not enough. All others will be ready one week later, in week 6.</p><p>I suggest that these 90 desks go to the customers who cannot wait. Could you tell me by 3 o'clock which orders these are? I would then change the plan today, and you can call the others before they call us.</p>`, points: ['You spoke about desks and customers, not about tube.', 'You said which weeks and how many.', 'You offered a real suggestion with a number.', 'You asked for one decision with a time.'] },
    { q: 'Your boss saw the computer send a message about missing steel because a customer cancelled 5 desks. He says: "This software is stupid." Explain in 80 to 130 words what happened, and what you will change.', min: 40, answer: R`<p>The software calculated correctly, but our rule makes it nervous. We always make the need of four weeks at once. Before the cancellation, the first gap was in week 2, so the lot covered weeks 2 to 5. Now the first gap is in week 3, so the lot covers weeks 3 to 6. It is one week later and 95 desks larger. For these desks, steel is missing today.</p><p>For this week I have fixed the old lot. We will have 5 desks more on the shelf, and no problem with steel.</p><p>From next month I would like to make small desks in fixed weeks, 2, 6 and 10, and change only the number. In a test with real sales this made the plans three times as calm.</p>`, points: ['You explained the lot rule with weeks and numbers.', 'You did not call the software or a person stupid.', 'You said what you do now, and what it costs.', 'You suggested a lasting change with a reason.'] },
    { q: 'A friend starts a job as a planner and asks: "What is MRP, and what must I never believe?" Answer in 100 to 160 words, without any abbreviation except MRP.', min: 50, answer: R`<p>MRP starts with the products that you want to finish, and calculates backwards. How many parts does this need? How many do we have, how many are coming? The rest must be made or bought. When? As many weeks earlier as it takes. It does this for every part, from the desk down to the screw.</p><p>Never believe three things. First, the stock on the screen. Go and count, best when the shelf is nearly empty. Second, that the workshop can do it. The program does not know how many hours you have. Add them up yourself. Third, the lead time. Somebody wrote it down years ago, and it contains mostly waiting.</p><p>And do not run after every message. Look first for the parts that stop the assembly this week, and for the ones with the longest way. The rest can wait until after lunch.</p>`, points: ['You explained the calculation in order: need, minus stock, back in time.', 'You named at least three assumptions that can be false.', 'You gave one practical advice for the daily work.', 'Your friend can understand it without a dictionary.'] }],
  runs: [
    { task: 'Program the table for one item. Complete the missing amount and the week in which the order must start. Weeks are counted from 0 here, as Python likes it.', start: R`
def mrp(need, coming, stock, lead, pack=1):
    """returns the orders that must start in each week, and the stock at the end"""
    n = len(need)
    start, end, too_late = [0] * n, [], 0
    for t in range(n):
        stock = stock + coming[t] - need[t]
        missing = 
        if missing > 0:
            order = -(-missing // pack) * pack        # round up to whole packs
            stock += order
            if t - lead >= 0:
                
            else:
                too_late += order                     # the start lies in the past
        end.append(stock)
    return start, end, too_late

need   = [0, 2000, 0, 2000, 0, 2000, 0, 2000]
coming = [0, 1200, 0, 0, 0, 0, 0, 0]
start, end, late = mrp(need, coming, stock=900, lead=1)
print("start:", start)
print("stock:", end, " too late:", late)
print("with a lead time of 4:", mrp(need, coming, 900, lead=4))`, check: R`
assert start == [0, 0, 1900, 0, 2000, 0, 2000, 0], "missing is max(0, -stock), and the order starts lead weeks earlier: start[t - lead] += order"
assert end == [900, 100, 100, 0, 0, 0, 0, 0]
assert mrp([0, 500], [0, 0], 20, 1, pack=100)[0] == [500, 0], "Packs: 480 missing means 500."
assert mrp([300, 0], [0, 0], 100, 1)[2] == 200`, hint: '<code>max(0, -stock)</code> and <code>start[t - lead] += order</code>', answer: R`
def mrp(need, coming, stock, lead, pack=1):
    """returns the orders that must start in each week, and the stock at the end"""
    n = len(need)
    start, end, too_late = [0] * n, [], 0
    for t in range(n):
        stock = stock + coming[t] - need[t]
        missing = max(0, -stock)
        if missing > 0:
            order = -(-missing // pack) * pack        # round up to whole packs
            stock += order
            if t - lead >= 0:
                start[t - lead] += order
            else:
                too_late += order                     # the start lies in the past
        end.append(stock)
    return start, end, too_late

need   = [0, 2000, 0, 2000, 0, 2000, 0, 2000]
coming = [0, 1200, 0, 0, 0, 0, 0, 0]
start, end, late = mrp(need, coming, stock=900, lead=1)
print("start:", start)
print("stock:", end, " too late:", late)
print("with a lead time of 4:", mrp(need, coming, 900, lead=4))`, done: 'Look at the last line. With a lead time of 4 weeks, 1,900 legs should have started before today. The program cannot travel in time, but it can tell you.' },
    { task: 'The whole factory. First find the low-level code of each item: one more than the deepest parent. Then calculate all items in this order. The need comes from the starts of the parents.', start: R`
import math
parts = {                                        # one parent: {child: pieces}
    "desk120": {"top120": 1, "leg": 4, "screw": 16},
    "desk160": {"top160": 1, "leg": 4, "beam": 1, "screw": 20},
    "beam":    {"tube": 1.5, "screw": 4},
    "leg":     {"tube": 0.75, "foot": 1}}
#            lead, pack, stock, coming {week: amount}
data = {"top120": (2, 1, 250, {}), "top160": (2, 1, 320, {}), "beam": (1, 1, 40, {2: 260}),
        "leg": (1, 1, 900, {2: 1200}), "screw": (1, 10000, 14000, {}),
        "foot": (2, 1000, 2500, {}), "tube": (4, 500, 200, {3: 1800})}
start = {"desk120": {2: 200, 4: 200, 6: 200, 8: 200},
         "desk160": {2: 300, 4: 300, 6: 300, 8: 300}}

def code(item):
    parents = [p for p in parts if item in parts[p]]
    return 0 if not parents else 

for item in sorted(data, key=code):
    lead, pack, stock, coming = data[item]
    start[item] = {}
    for week in range(1, 9):
        need = sum(                                               for p in parts if item in parts[p])
        stock += coming.get(week, 0) - need
        if stock < 0:
            order = math.ceil(-stock / pack) * pack
            stock += order
            start[item][week - lead] = order
    print(f"{code(item)}  {item:7}", start[item])

print("to do today:", {i: start[i][1] for i in data if 1 in start[i]})`, check: R`
assert code("screw") == 2 and code("tube") == 2 and code("leg") == 1, "The code is 1 + the largest code of all parents: 1 + max(code(p) for p in parents)"
assert start["leg"] == {3: 1900, 5: 2000, 7: 2000}, "need: pieces per parent times what starts in this week, start[p].get(week, 0)"
assert start["tube"] == {1: 2000, 3: 2000}
assert start["screw"] == {3: 10000, 5: 10000, 7: 10000}`, hint: '<code>1 + max(code(p) for p in parents)</code> and <code>parts[p][item] * start[p].get(week, 0)</code>', answer: R`
import math
parts = {                                        # one parent: {child: pieces}
    "desk120": {"top120": 1, "leg": 4, "screw": 16},
    "desk160": {"top160": 1, "leg": 4, "beam": 1, "screw": 20},
    "beam":    {"tube": 1.5, "screw": 4},
    "leg":     {"tube": 0.75, "foot": 1}}
#            lead, pack, stock, coming {week: amount}
data = {"top120": (2, 1, 250, {}), "top160": (2, 1, 320, {}), "beam": (1, 1, 40, {2: 260}),
        "leg": (1, 1, 900, {2: 1200}), "screw": (1, 10000, 14000, {}),
        "foot": (2, 1000, 2500, {}), "tube": (4, 500, 200, {3: 1800})}
start = {"desk120": {2: 200, 4: 200, 6: 200, 8: 200},
         "desk160": {2: 300, 4: 300, 6: 300, 8: 300}}

def code(item):
    parents = [p for p in parts if item in parts[p]]
    return 0 if not parents else 1 + max(code(p) for p in parents)

for item in sorted(data, key=code):
    lead, pack, stock, coming = data[item]
    start[item] = {}
    for week in range(1, 9):
        need = sum(parts[p][item] * start[p].get(week, 0) for p in parts if item in parts[p])
        stock += coming.get(week, 0) - need
        if stock < 0:
            order = math.ceil(-stock / pack) * pack
            stock += order
            start[item][week - lead] = order
    print(f"{code(item)}  {item:7}", start[item])

print("to do today:", {i: start[i][1] for i in data if 1 in start[i]})`, done: 'About 30 lines, and it is a real MRP. Change the lead time of the tube to 5 and look at the week of the first order: 0. Then it was last week.' },
    { files: 1, task: 'Two levels in one model. Complete the balance of the legs: what comes in, minus four legs for each desk that starts. Then compare: first the best plan for the desks alone, then the best plan for both.', start: 'from model import Model, total\n' + R`
need = [40, 90, 100, 100, 100, 100, 110, 110]
W = range(8)

def plan(desk_first):
    m = Model("two levels")
    x, y = m.vars("desk", W), m.vars("desk_start", W, high=1, whole=True)
    z, w = m.vars("leg", W),  m.vars("leg_start", W, high=1, whole=True)
    s, q = m.vars("desk_stock", W), m.vars("leg_stock", W)
    for t in W:
        m.add(s[t] == (s[t-1] if t else 0) + x[t] - need[t])
        m.add(q[t] ==                               )          # the legs
        m.add(x[t] <= 750 * y[t])
        m.add(z[t] <= 3000 * w[t])
    desk = total(600 * y[t] + 8 * s[t] for t in W)
    leg  = total(4000 * w[t] + 1.5 * q[t] for t in W)
    if desk_first:                     # the assembly decides alone, the welding shop follows
        m.min(desk)
        m.solve()
        for t in W:
            m.add(x[t] == round(x[t].value))
        m.min(leg)
        m.solve()
        legs = m.value
        desks = sum(600 * y[t].value + 8 * s[t].value for t in W)
    else:
        m.min(desk + leg)
        m.solve()
        desks = sum(600 * y[t].value + 8 * s[t].value for t in W)
        legs = m.value - desks
    return round(desks), round(legs), [round(x[t].value) for t in W], [round(z[t].value) for t in W]

for name, first in [("one after the other", True), ("together", False)]:
    d, l, X, Z = plan(first)
    print(f"{name:20} {d + l:7,} = {d:,} + {l:,}")
    print("     desks", X, "\n     legs ", Z)`, check: R`
d, l, X, Z = plan(False)
assert d + l == 18640, "The best plan for both costs 18,640. The legs: old stock + z[t] - 4 * x[t]"
assert X[1] == 0 and sum(Z) == 3000
d, l, X, Z = plan(True)
assert l == 15440`, hint: '<code>(q[t-1] if t else 0) + z[t] - 4 * x[t]</code>', answer: 'from model import Model, total\n' + R`
need = [40, 90, 100, 100, 100, 100, 110, 110]
W = range(8)

def plan(desk_first):
    m = Model("two levels")
    x, y = m.vars("desk", W), m.vars("desk_start", W, high=1, whole=True)
    z, w = m.vars("leg", W),  m.vars("leg_start", W, high=1, whole=True)
    s, q = m.vars("desk_stock", W), m.vars("leg_stock", W)
    for t in W:
        m.add(s[t] == (s[t-1] if t else 0) + x[t] - need[t])
        m.add(q[t] == (q[t-1] if t else 0) + z[t] - 4 * x[t])          # the legs
        m.add(x[t] <= 750 * y[t])
        m.add(z[t] <= 3000 * w[t])
    desk = total(600 * y[t] + 8 * s[t] for t in W)
    leg  = total(4000 * w[t] + 1.5 * q[t] for t in W)
    if desk_first:                     # the assembly decides alone, the welding shop follows
        m.min(desk)
        m.solve()
        for t in W:
            m.add(x[t] == round(x[t].value))
        m.min(leg)
        m.solve()
        legs = m.value
        desks = sum(600 * y[t].value + 8 * s[t].value for t in W)
    else:
        m.min(desk + leg)
        m.solve()
        desks = sum(600 * y[t].value + 8 * s[t].value for t in W)
        legs = m.value - desks
    return round(desks), round(legs), [round(x[t].value) for t in W], [round(z[t].value) for t in W]

for name, first in [("one after the other", True), ("together", False)]:
    d, l, X, Z = plan(first)
    print(f"{name:20} {d + l:7,} = {d:,} + {l:,}")
    print("     desks", X, "\n     legs ", Z)`, done: '8% less, without a new machine. The assembly pays 800 more, and the welding shop saves 2,400. Somebody must divide this profit fairly, or the assembly will not agree.' },
    { files: 1, task: 'The wave with 50 real products. A plan for 12 weeks is made every week. The need of the part is the product\'s plan, one week earlier. Complete the rule for calendar lots: a lot may start only if the week number can be divided by 3.', start: 'import numpy as np\nimport pandas as pd\n' + R`
weekly = pd.read_csv("weekly.csv")
prices = pd.read_csv("prices.csv").set_index("code")["price"]
W = weekly.pivot_table(index="code", columns="week", values="units", aggfunc="sum", fill_value=0)
best = (W.loc[:, 1:24].sum(axis=1) * prices).sort_values(ascending=False).index[:50]
Y = W.loc[best].to_numpy(float)

def plan(need, stock, safe, rule, today):
    out = []
    for t in range(len(need)):
        cover = {"exact": 1, "lot": 3, "long": 6, "calendar": 3}[rule]
        if rule == "calendar":
            may_start = 
        else:
            may_start = stock - need[t] < safe - 1e-9
        make = 0
        if may_start:
            future = np.cumsum(need[t:t + cover])
            make = max(0, safe + future.max() - stock)
        stock += make - need[t]
        out.append(make)
    return out

def test(rule_product, rule_part):
    changed, planned = np.zeros(2), np.zeros(2)
    for y in Y:
        f = y[0]
        for v in y[1:20]:
            f += 0.2 * (v - f)
        stock, part_stock, old = 3.5 * f, 1.5 * f, None
        for t in range(20, 48):
            a = plan([f] * 12, stock, 2 * f, rule_product, t)
            b = plan(a[1:], part_stock, 0, rule_part, t + 1)
            if old:
                for i, (new, before) in enumerate(zip((a, b), old)):
                    changed[i] += sum(abs(new[k] - before[k + 1]) for k in range(4))
                    planned[i] += sum(before[1:5])
            old = (a, b)
            stock += a[0] - y[t]
            part_stock = max(0, part_stock + b[0] - a[1])
            f = max(0.5, f + 0.2 * (y[t] - f))
    return changed / planned

print("                       product   part")
for a, b in [("exact", "exact"), ("lot", "exact"), ("lot", "long"), ("calendar", "calendar")]:
    c = test(a, b)
    print(f"{a:9} {b:9} {c[0]:10.0%} {c[1]:7.0%}")`, check: R`
assert abs(test("exact", "exact")[0] - 0.328) < 0.005
assert abs(test("calendar", "calendar")[0] - 0.348) < 0.005, "A lot starts when (today + t) % 3 == 0."
assert test("lot", "exact")[1] > 1.1`, hint: '<code>(today + t) % 3 == 0</code>', answer: 'import numpy as np\nimport pandas as pd\n' + R`
weekly = pd.read_csv("weekly.csv")
prices = pd.read_csv("prices.csv").set_index("code")["price"]
W = weekly.pivot_table(index="code", columns="week", values="units", aggfunc="sum", fill_value=0)
best = (W.loc[:, 1:24].sum(axis=1) * prices).sort_values(ascending=False).index[:50]
Y = W.loc[best].to_numpy(float)

def plan(need, stock, safe, rule, today):
    out = []
    for t in range(len(need)):
        cover = {"exact": 1, "lot": 3, "long": 6, "calendar": 3}[rule]
        if rule == "calendar":
            may_start = (today + t) % 3 == 0
        else:
            may_start = stock - need[t] < safe - 1e-9
        make = 0
        if may_start:
            future = np.cumsum(need[t:t + cover])
            make = max(0, safe + future.max() - stock)
        stock += make - need[t]
        out.append(make)
    return out

def test(rule_product, rule_part):
    changed, planned = np.zeros(2), np.zeros(2)
    for y in Y:
        f = y[0]
        for v in y[1:20]:
            f += 0.2 * (v - f)
        stock, part_stock, old = 3.5 * f, 1.5 * f, None
        for t in range(20, 48):
            a = plan([f] * 12, stock, 2 * f, rule_product, t)
            b = plan(a[1:], part_stock, 0, rule_part, t + 1)
            if old:
                for i, (new, before) in enumerate(zip((a, b), old)):
                    changed[i] += sum(abs(new[k] - before[k + 1]) for k in range(4))
                    planned[i] += sum(before[1:5])
            old = (a, b)
            stock += a[0] - y[t]
            part_stock = max(0, part_stock + b[0] - a[1])
            f = max(0.5, f + 0.2 * (y[t] - f))
    return changed / planned

print("                       product   part")
for a, b in [("exact", "exact"), ("lot", "exact"), ("lot", "long"), ("calendar", "calendar")]:
    c = test(a, b)
    print(f"{a:9} {b:9} {c[0]:10.0%} {c[1]:7.0%}")`, done: 'The same number of starts, a third of the changes. Try a calendar of 4 weeks (in two places): is it still calm?' },
    { task: 'Pieces or time? Repeat the idea of Whybark and Williams. The need of the next weeks is known. Complete the look into the future: all needs until the order arrives, plus the safety time.', start: NP + R`
def test(world, pieces=0, weeks=0, n=20000):
    rng = np.random.default_rng(7)
    need = np.where(rng.random(n + 10) < 0.4, 50 * rng.integers(1, 8, n + 10), 0)
    stock, coming, missing, held = pieces, [], 0, 0
    for t in range(n):
        stock += sum(real for week, real, plan in coming if week == t)
        coming = [c for c in coming if c[0] > t]
        missing += need[t] - max(0, min(need[t], stock))
        stock -= need[t]
        held += max(0, stock)
        expected = stock + sum(plan for week, real, plan in coming)
        future = need[t + 1 :               ].sum()          # the order arrives after 2 weeks
        order = future + pieces - expected
        if order > 0:
            luck = rng.random()
            late = (-1 if luck < 0.2 else 1 if luck < 0.4 else 0) if world == "wrong week" else 0
            part = (0.8 if luck < 0.2 else 1.2 if luck < 0.4 else 1) if world == "wrong amount" else 1
            coming.append((t + 2 + late, order * part, order))
    return 1 - missing / need[:n].sum(), held / n

for world in ["wrong week", "wrong amount"]:
    print(world)
    for name, p, w in [("no protection", 0, 0), ("one week earlier", 0, 1), ("75 pieces more", 75, 0)]:
        ok, held = test(world, p, w)
        print(f"   {name:17} {ok:7.1%} delivered, {held:4.0f} in stock")`, check: R`
assert test("wrong week", 0, 1)[0] > 0.999, "Look at the weeks t + 1 to t + 2 + weeks. In Python the end of a slice is not included: t + 3 + weeks"
assert 0.78 < test("wrong week", 0, 0)[0] < 0.84
assert test("wrong amount", 75, 0)[0] > test("wrong amount", 0, 1)[0]`, hint: '<code>t + 3 + weeks</code>', answer: NP + R`
def test(world, pieces=0, weeks=0, n=20000):
    rng = np.random.default_rng(7)
    need = np.where(rng.random(n + 10) < 0.4, 50 * rng.integers(1, 8, n + 10), 0)
    stock, coming, missing, held = pieces, [], 0, 0
    for t in range(n):
        stock += sum(real for week, real, plan in coming if week == t)
        coming = [c for c in coming if c[0] > t]
        missing += need[t] - max(0, min(need[t], stock))
        stock -= need[t]
        held += max(0, stock)
        expected = stock + sum(plan for week, real, plan in coming)
        future = need[t + 1 : t + 3 + weeks].sum()          # the order arrives after 2 weeks
        order = future + pieces - expected
        if order > 0:
            luck = rng.random()
            late = (-1 if luck < 0.2 else 1 if luck < 0.4 else 0) if world == "wrong week" else 0
            part = (0.8 if luck < 0.2 else 1.2 if luck < 0.4 else 1) if world == "wrong amount" else 1
            coming.append((t + 2 + late, order * part, order))
    return 1 - missing / need[:n].sum(), held / n

for world in ["wrong week", "wrong amount"]:
    print(world)
    for name, p, w in [("no protection", 0, 0), ("one week earlier", 0, 1), ("75 pieces more", 75, 0)]:
        ok, held = test(world, p, w)
        print(f"   {name:17} {ok:7.1%} delivered, {held:4.0f} in stock")`, done: 'The same stock, used in two ways. Now try both problems at the same time, and a mixture of both protections.' }],
  drills: [
    /* Part 1: 0-4 */
    { s: 'From products to parts', make: r => { const a = r.int(5, 60) * 10, b = r.int(5, 60) * 10, p = r.int(2, 8), q = r.int(2, 12), e = r.int(0, 20) * 10; return { q: `${a} chairs with ${p} screws each and ${b} tables with ${q} screws each are planned. ${e} screws are also sold as spare parts (forecast). How many screws are needed?`, num: a * p + b * q + e, tol: .01, hint: 'Calculated need plus forecast.', steps: [`$${a} \\cdot ${p} + ${b} \\cdot ${q} = ${a * p + b * q}$`, `$+\\,${e}$ spare parts $= ${a * p + b * q + e}$`] }; } },
    { s: 'All parts at once', make: r => { const n = r.int(4, 40), p = r.pick([90, 95, 97, 98, 99]); return { q: `A machine needs ${n} different parts. Each one is there with a chance of ${p}%, independently. What is the chance in percent that the assembly can start? One decimal.`, num: (p / 100) ** n * 100, tol: .06, hint: 'Multiply the chances.', steps: [`$${plain(p / 100, 2)}^{${n}} = ${plain((p / 100) ** n, 4)}$, so ${plain((p / 100) ** n * 100, 1)}%`] }; } },
    { s: 'How good must each part be?', make: r => { const n = r.pick([5, 8, 10, 12, 20, 25, 40, 50]), g = r.pick([90, 95, 98]); return { q: `The assembly should be able to start in ${g}% of all cases. It needs ${n} different parts, all with the same service, independently. Which service does each part need, in percent? Two decimals.`, num: (g / 100) ** (1 / n) * 100, tol: .006, hint: `The ${n}th root.`, steps: [`$p^{${n}} = ${plain(g / 100, 2)}$`, `$p = ${plain(g / 100, 2)}^{1/${n}} = ${plain((g / 100) ** (1 / n), 4)}$, so ${plain((g / 100) ** (1 / n) * 100, 2)}%`] }; } },
    { s: 'Multiply down the tree', make: r => { const a = r.int(2, 5), b = r.int(2, 6), c = r.int(2, 9), d = r.int(1, 8); return { q: `One cabinet has ${a} doors. One door has ${b} hinges. One hinge needs ${c} screws. ${d} more screws hold the back wall of the cabinet. How many screws are in one cabinet?`, num: a * b * c + d, tol: .01, hint: 'Multiply along each branch, then add the branches.', steps: [`$${a} \\cdot ${b} \\cdot ${c} = ${a * b * c}$`, `$${a * b * c} + ${d} = ${a * b * c + d}$`] }; } },
    { s: 'The longest way down', make: r => { const w = [r.int(1, 6), r.int(1, 3), r.int(2, 9), r.int(1, 7)], l = Math.max(w[1] + w[2], w[3]) + w[0]; return { q: `A lamp is assembled in ${w[0]} weeks. It needs a frame (made in ${w[1]} ${w[1] > 1 ? 'weeks' : 'week'}, from steel that takes ${w[2]} weeks to arrive) and a cable (bought, ${w[3]} ${w[3] > 1 ? 'weeks' : 'week'}). How many weeks before the finish must the first order be placed?`, num: l, tol: .01, hint: 'Compare both branches.', steps: [`Frame: $${w[1]} + ${w[2]} = ${w[1] + w[2]}$, cable: ${w[3]}`, `$${Math.max(w[1] + w[2], w[3])} + ${w[0]} = ${l}$`] }; } },
    /* Part 2: 5-9 */
    { s: 'What is missing?', make: r => { const g = r.int(10, 90) * 10, s = r.int(0, 50) * 10, o = r.int(0, 40) * 10, z = r.int(0, 8) * 10, m = Math.max(0, g + z - s - o); return { q: `Needed ${g}, stock ${s}, on its way ${o}, safety stock ${z}. How many pieces are missing? (0, if nothing is missing.)`, num: m, tol: .01, hint: 'The safety stock is like an extra need.', steps: [`$${g} + ${z} - ${s} - ${o} = ${plain(g + z - s - o)}$`, `Missing: ${m}`] }; } },
    { s: 'Whole packs', make: r => { const m = r.int(12, 990), p = r.pick([50, 100, 144, 200, 250, 500]); return { q: `${m} pieces are missing. The supplier sells only whole packs of ${p}. How many pieces are left over?`, num: Math.ceil(m / p) * p - m, tol: .01, hint: 'Round up to whole packs.', steps: [`$${m}/${p} = ${plain(m / p, 2)}$, so ${Math.ceil(m / p)} ${Math.ceil(m / p) > 1 ? 'packs' : 'pack'} = ${Math.ceil(m / p) * p}`, `$${Math.ceil(m / p) * p} - ${m} = ${Math.ceil(m / p) * p - m}$`] }; } },
    { s: 'Two weeks of the table', make: r => { const s = r.int(10, 60) * 10, a = r.int(10, 50) * 10, b = r.int(10, 60) * 10, o = r.int(0, 3) * 100, e1 = s + o - a, m1 = Math.max(0, -e1), left = Math.max(0, e1), m2 = Math.max(0, b - left); return { q: `Stock ${s}. Week 1: ${o} arrive, ${a} are needed. Week 2: nothing arrives, ${b} are needed. How many pieces are missing in week 2? (What is missing in week 1 is made for week 1.)`, num: m2, tol: .01, hint: 'First the stock after week 1.', steps: [`After week 1: $${s} + ${o} - ${a} = ${plain(e1)}$${m1 ? `, so ${m1} are made and 0 are left` : ''}`, `Week 2: $\\max(0, ${b} - ${left}) = ${m2}$`] }; } },
    { s: 'When must it start?', make: r => { const w = r.int(9, 20), a = r.int(1, 3), b = r.int(1, 4), c = r.int(1, 6), k = w - a - b - c; return { q: `A product must be finished in week ${w}. Assembly takes ${a}, the module ${b}, the material for the module ${c} ${c > 1 ? 'weeks' : 'week'}. In which week must the material be ordered? (0 or a negative number means: too late, today is week 1.)`, num: k, tol: .01, hint: 'Go back step by step.', steps: [`$${w} - ${a} - ${b} - ${c} = ${plain(k)}$`] }; } },
    { s: 'The last possible moment', make: r => { const l = r.int(2, 8), f = r.int(3, 20) * 10, s = f * r.int(1, 9) + r.int(0, 9) * Math.round(f / 10), t = Math.floor(s / f) + 1; return { q: `Every week ${f} pieces are needed. ${s} are in stock, nothing is on its way. The lead time is ${l} weeks. The first week with a gap is week ? minus the lead time gives the start. In which week must the order start? (0 or negative: too late.)`.replace('The first week with a gap is week ? minus the lead time gives the start. ', ''), num: t - l, tol: .01, hint: 'For how many full weeks is the stock enough?', steps: [`$${s}/${f} = ${plain(s / f, 1)}$, so the first gap is in week ${t}`, `$${t} - ${l} = ${plain(t - l)}$`] }; } },
    /* Part 3: 10-14 */
    { s: 'Two parents, one child', make: r => { const a = r.int(5, 90) * 10, b = r.int(5, 60) * 10, p = r.int(2, 9), q = r.int(1, 6); return { q: `In week 5 the work on ${a} doors (${p} hinges each) and on ${b} windows (${q} ${q > 1 ? 'hinges' : 'hinge'} each) starts. How many hinges are needed in week 5?`, num: a * p + b * q, tol: .01, hint: 'Add the needs of both parents.', steps: [`$${a} \\cdot ${p} + ${b} \\cdot ${q} = ${a * p + b * q}$`] }; } },
    { s: 'In which week does the child need to be there?', make: r => { const w = r.int(6, 15), a = r.int(1, 3), b = r.int(1, 3), n = r.int(3, 40) * 10, p = r.int(2, 6), k = r.int(0, 1); return { q: `${n} tables must be finished in week ${w}. Assembly takes ${a} ${a > 1 ? 'weeks' : 'week'}. A table has ${p} legs, and legs take ${b} ${b > 1 ? 'weeks' : 'week'} to make. ${k ? 'In which week must the work on the legs start?' : 'In which week must the legs be ready?'}`, num: w - a - (k ? b : 0), tol: .01, hint: 'The legs must be ready when the assembly starts.', steps: [`Assembly starts in week $${w} - ${a} = ${w - a}$. Then ${n * p} legs must be ready`, k ? `The legs start in week $${w - a} - ${b} = ${w - a - b}$` : `So week ${w - a}`] }; } },
    { s: 'Find the low-level code', make: r => { const a = r.int(1, 4), b = r.int(1, 4), c = r.int(0, 3), m = Math.max(a, b, c) + 1; return { q: `A washer is used in three items. Their low-level codes are ${a}, ${b} and ${c}. What is the code of the washer?`, num: m, tol: .01, hint: 'One more than the deepest parent.', steps: [`$1 + \\max(${a}, ${b}, ${c}) = ${m}$`] }; } },
    { s: 'Two levels, with stock', make: r => { const n = r.int(10, 50) * 10, s = r.int(0, 9) * 10, p = r.int(2, 6), t = r.int(0, 60) * 10, a = Math.max(0, n - s), b = Math.max(0, a * p - t); return { q: `${n} tables are needed, ${s} are in stock. Each table has ${p} legs, and ${t} legs are in stock. How many legs must be made?`, num: b, tol: .01, hint: 'First the missing tables, then their legs.', steps: [`Tables to make: $${n} - ${s} = ${a}$`, `Legs: $${a} \\cdot ${p} - ${t} = ${plain(a * p - t)}$${a * p < t ? ', so 0' : ''}`] }; } },
    { s: 'What can we still finish?', make: r => { const a = r.int(10, 90) * 4, b = r.int(20, 200) * 2, c = r.int(20, 160) * 10, m = Math.min(Math.floor(a / 4), Math.floor(b / 2), Math.floor(c / 16)); return { q: `In stock: ${a} legs, ${b} side parts, ${c} screws. One desk needs 4 legs, 2 side parts and 16 screws. Nothing more will arrive. How many desks can be finished?`, num: m, tol: .01, hint: 'Each part gives a limit. The smallest one decides.', steps: [`Limits: ${Math.floor(a / 4)}, ${Math.floor(b / 2)}, ${Math.floor(c / 16)}`, `So ${m}`] }; } },
    /* Part 4: 15-18 */
    { s: 'Two plans for one part', make: r => { const d = Array.from({ length: 4 }, () => r.int(2, 20) * 10), K = r.int(2, 30) * 100, h = r.int(1, 8), a = 4 * K, b = K + h * (d[1] + 2 * d[2] + 3 * d[3]); return { q: `Needs of four weeks: ${d.join(', ')}. A start costs ${K}, storage ${h} per piece and week. How much does the cheaper plan cost: a lot in every week, or everything in week 1?`, num: Math.min(a, b), tol: .01, hint: 'The needs of week 3 wait for two weeks.', steps: [`Every week: $4 \\cdot ${K} = ${a}$`, `All in week 1: $${K} + ${h}(${d[1]} + 2 \\cdot ${d[2]} + 3 \\cdot ${d[3]}) = ${b}$`] }; } },
    { s: 'The need of the lower level', make: r => { const d = Array.from({ length: 6 }, () => r.int(2, 20) * 10), k = r.pick([2, 3]), p = r.int(2, 6), t = r.int(0, 6 / k - 1) * k, q = sum(d.slice(t, t + k)); return { q: `Needs of a table: ${d.join(', ')} in weeks 1 to 6. The tables are made in lots for ${k} weeks (first lot in week 1). A table has ${p} legs. How many legs are needed for the lot that starts in week ${t + 1}?`, num: q * p, tol: .01, hint: `The lot covers weeks ${t + 1} to ${t + k}.`, steps: [`Lot: $${d.slice(t, t + k).join(' + ')} = ${q}$`, `$${q} \\cdot ${p} = ${q * p}$`] }; } },
    { s: 'What does one more week of waiting cost?', make: r => { const c = r.int(1, 6), p = r.int(2, 5), n = r.int(3, 30) * 10, v = r.int(1, 15); return { q: `A finished table costs ${p * c + v} per week on the shelf. Its ${p} legs cost ${c} each per week if they lie alone. ${n} tables are assembled one week earlier, so the legs wait in the tables and not alone. How much more does this cost?`, num: n * v, tol: .01, hint: 'Compare a week inside with a week alone.', steps: [`Per table: $${p * c + v} - ${p} \\cdot ${c} = ${v}$`, `$${n} \\cdot ${v} = ${n * v}$`] }; } },
    { s: 'Share the profit', make: r => { const a = r.int(20, 90) * 100, b = r.int(40, 190) * 100, x = r.int(1, 15) * 100, y = x + r.int(1, 40) * 100; return { q: `The assembly pays ${a}, the welding shop ${b}. With a common plan the assembly pays ${x} more and the welding shop ${y} less. By how many percent does the total fall? One decimal.`, num: (y - x) / (a + b) * 100, tol: .06, hint: 'The total before, and the difference.', steps: [`Before: ${a + b}. Saved: $${y} - ${x} = ${y - x}$`, `$${y - x}/${a + b} = ${plain((y - x) / (a + b) * 100, 1)}\\%$`] }; } },
    /* Part 5: 19-22 */
    { s: 'The lot moves', make: r => { const f = r.int(5, 20) * 10, L = r.int(2, 5), k = r.int(1, 9), x = k + r.int(0, 5), s = 2 * f - k, d2 = f - x; const gap = s - f - d2 < 0; return { q: `Stock ${s}. The need is ${f} in every week. The rule: when something is missing, make the need of ${L} weeks at once. Then a customer cancels ${x} pieces of week 2. How large is the first lot now, if it starts with the first missing week?`, num: gap ? sum([d2 + f - s, ...Array(L - 1).fill(f)]) : L * f - (s - f - d2), tol: .01, hint: 'What is left after week 2 now?', steps: [`After week 2: $${s} - ${f} - ${d2} = ${s - f - d2}$. So the first gap is in week 3`, `$${L} \\cdot ${f} - ${s - f - d2} = ${L * f - (s - f - d2)}$`] }; } },
    { s: 'How many meters are missing today?', make: r => { const L0 = r.int(20, 50) * 10, L1 = L0 + r.int(2, 15) * 10, p = r.int(2, 6), m = r.pick([.5, .75, 1.2, 1.5]); return { q: `A lot grows from ${L0} to ${L1} tables. A table has ${p} legs of ${plain(m, 2)} m tube. The legs for the old lot are ready, and there is no tube. How many meters of tube are missing?`, num: (L1 - L0) * p * m, tol: .06, hint: 'Only the additional tables.', steps: [`$${L1} - ${L0} = ${L1 - L0}$ tables, ${(L1 - L0) * p} legs`, `$${(L1 - L0) * p} \\cdot ${plain(m, 2)} = ${plain((L1 - L0) * p * m, 1)}$ m`] }; } },
    { s: 'Changes on two levels', make: r => { const q = r.int(10, 90) * 10, a = r.int(5, 60), b = a + r.int(5, 60); return { q: `Last week's plan was ${q} products and ${q * 4} parts. The changes add up to ${a * q / 10} products and ${b * q * 4 / 10} parts. By what factor is the change in percent larger for the parts? Two decimals.`, num: b / a, tol: .006, hint: 'First both percentages.', steps: [`Products: ${plain(a * 10)}%, parts: ${plain(b * 10)}%`, `$${b * 10}/${a * 10} = ${plain(b / a, 2)}$`] }; } },
    { s: 'The price of a fixed lot', make: r => { const n = r.int(2, 30), h = r.int(2, 12), w = r.int(1, 4), e = Math.ceil(n * h * w / 10) * 10 + r.int(1, 40) * 10; return { q: `You nail a lot to its week. ${n} pieces too many lie on the shelf for ${w} ${w > 1 ? 'weeks' : 'week'}, at ${h} per piece and week. The other way would be an express delivery for ${e}. How much do you save?`, num: e - n * h * w, tol: .01, hint: 'Express minus storage.', steps: [`Storage: $${n} \\cdot ${h} \\cdot ${w} = ${n * h * w}$`, `$${e} - ${n * h * w} = ${plain(e - n * h * w)}$`] }; } },
    /* Part 6: 23-27 */
    { s: 'Start more than you need', make: r => { const g = r.int(10, 90) * 10, f = r.int(2, 25); return { q: `You need ${g} good pieces. ${f}% are lost. How many pieces must you start at least?`, num: Math.ceil(g / (1 - f / 100) - 1e-9), tol: .01, hint: 'Divide by the share that survives, and round up.', steps: [`$${g}/${plain(1 - f / 100, 2)} = ${plain(g / (1 - f / 100), 2)}$`, `Round up: ${Math.ceil(g / (1 - f / 100) - 1e-9)}`] }; } },
    { s: 'Losses on three levels', make: r => { const a = r.int(1, 12), b = r.int(1, 12), c = r.int(1, 12), y = (1 - a / 100) * (1 - b / 100) * (1 - c / 100); return { q: `Three steps lose ${a}%, ${b}% and ${c}%. How many percent more material must you buy than the drawing says? One decimal.`, num: (1 / y - 1) * 100, tol: .06, hint: 'Multiply the shares that survive.', steps: [`$${plain(1 - a / 100, 2)} \\cdot ${plain(1 - b / 100, 2)} \\cdot ${plain(1 - c / 100, 2)} = ${plain(y, 4)}$`, `$1/${plain(y, 4)} - 1 = ${plain((1 / y - 1) * 100, 1)}\\%$`] }; } },
    { s: 'Is everything right?', make: r => { const p = r.pick([90, 93, 95, 97, 98, 99]), n = r.int(4, 30); return { q: `${p}% of the stock records are right. A product needs ${n} items. What is the chance in percent that at least one of the records is wrong? One decimal.`, num: (1 - (p / 100) ** n) * 100, tol: .06, hint: 'One minus the chance that all are right.', steps: [`All right: $${plain(p / 100, 2)}^{${n}} = ${plain((p / 100) ** n, 4)}$`, `$1 - ${plain((p / 100) ** n, 4)} = ${plain((1 - (p / 100) ** n) * 100, 1)}\\%$`] }; } },
    { s: 'Pieces or time?', make: r => { const d = r.int(4, 30) * 10, z = r.int(1, 3), v = r.int(20, 300), k = r.int(0, 1); return { q: `A part is needed at ${d} pieces a week on average. You order everything ${z} ${z > 1 ? 'weeks' : 'week'} earlier. ${k ? `A piece is worth ${v} thousand VND. How much more money lies on the shelf on average, in million VND? One decimal.` : 'How many more pieces lie on the shelf on average?'}`, num: k ? d * z * v / 1000 : d * z, tol: k ? .06 : .01, hint: 'Little\'s law: pieces = rate times time.', steps: [`$${d} \\cdot ${z} = ${d * z}$ pieces`, ...(k ? [`$${d * z} \\cdot ${v}/1000 = ${plain(d * z * v / 1000, 1)}$`] : [])] }; } },
    { s: 'A longer planned time', make: r => { const l = r.int(5, 60) * 20, a = r.int(1, 3), b = a + r.int(1, 4); return { q: `The shop finishes ${l} pieces a week. The planned lead time is changed from ${a} to ${b} weeks. How many pieces will be in the shop?`, num: l * b, tol: .01, hint: '$L = \\lambda W$', steps: [`$${l} \\cdot ${b} = ${l * b}$ (before: ${l * a})`] }; } },
    /* Part 7: 28-31 */
    { s: 'Which message?', make: r => { const d = r.int(3, 12), n = r.pick([d - 2, d - 1, d + 1, d + 3, 0]); return { q: `An order is on its way and will arrive in week ${d}. The table says: ${n ? `it is needed in week ${n}` : 'it is not needed at all'}. Which message do you get? Write 1 for "expedite", 2 for "de-expedite", 3 for "cancel".`, num: !n ? 3 : n < d ? 1 : 2, tol: .01, hint: 'Is it needed earlier, later, or never?', steps: [!n ? 'Not needed: cancel (3)' : n < d ? `Week ${n} is before week ${d}: expedite (1)` : `Week ${n} is after week ${d}: it can wait, de-expedite (2)`] }; } },
    { s: 'The load of a lot', make: r => { const n = r.int(10, 80) * 25, h = r.int(4, 30) / 100, c = r.int(8, 40) * 10; return { q: `MRP starts ${fmt(n)} pieces in one week. Each one needs ${plain(h, 2)} hours, and the department has ${c} hours. What is the load in percent? One decimal.`, num: n * h / c * 100, tol: .06, hint: 'Needed hours divided by available hours.', steps: [`$${n} \\cdot ${plain(h, 2)} = ${plain(n * h, 1)}$ h`, `$${plain(n * h, 1)}/${c} = ${plain(n * h / c * 100, 1)}\\%$`] }; } },
    { s: 'Move work to the empty week', make: r => { const c = r.int(8, 30) * 10, h = r.pick([.05, .1, .2, .25, .5]), x = r.int(3, 9) * 10; const n = Math.round((c + x) / h); return { q: `A lot of ${fmt(n)} pieces needs ${plain(h, 2)} hours per piece. The week has ${c} hours. How many pieces must be made in the week before?`, num: x / h, tol: .01, hint: 'The hours that are too much, divided by hours per piece.', steps: [`$${n} \\cdot ${plain(h, 2)} - ${c} = ${x}$ h too much`, `$${x}/${plain(h, 2)} = ${plain(x / h)}$ pieces`] }; } },
    { s: 'Where do you call first?', make: r => { const a = [r.int(1, 9), r.int(1, 9), r.int(1, 9)], b = [r.int(1, 6), r.int(1, 6), r.int(1, 6)], s = a.map((v, i) => v - b[i]); if (new Set(s).size < 3) { a[0] = 12; a[1] = 2; a[2] = 6; b[0] = 1; b[1] = 4; b[2] = 3; } const q = a.map((v, i) => v - b[i]), m = Math.min(...q); return { q: `Three missing parts. Part 1 stops the assembly in ${a[0]} days and can be here in ${b[0]}. Part 2: in ${a[1]} days, and ${b[1]}. Part 3: in ${a[2]} days, and ${b[2]}. Which part has the least time left before it is too late (days until the stop minus days of delivery)?`, num: q.indexOf(m) + 1, tol: .01, hint: 'Subtract for each part. The smallest number is the most urgent one.', steps: [`Time left: ${q.map(v => plain(v)).join(', ')} days`, `Part ${q.indexOf(m) + 1}`] }; } }],
  quiz: [
    { q: 'What is dependent demand?', opts: [['Demand that follows from the plan for another product', 'So it is calculated.'], ['Demand that depends on the price', 'This is price elasticity (T7).'], ['Demand of loyal customers', 'This is still a forecast.']] },
    { q: 'Needed 800, stock 250, on its way 300, safety stock 50. How many are missing?', num: 300, tol: .01, hint: '$800 + 50 - 250 - 300$', why: '$850 - 550 = 300$.' },
    { q: 'A product is finished in week 10. Assembly 2 weeks, module 1 week, material 4 weeks. In which week do you order the material?', num: 3, tol: .01, hint: 'Subtract everything.', why: '$10 - 2 - 1 - 4 = 3$.' },
    { q: 'What is passed from the parent to the child in MRP?', opts: [['The start of the parent\'s orders', 'In this week the parts must be there.'], ['The needs of the parent before the stock is subtracted', 'Then you would order parts for desks that are already on the shelf.'], ['The stock of the parent', 'It has been used already.']] },
    { q: 'Why does the program need low-level codes?', opts: [['So that all parents of a part are finished before the part is calculated', 'Otherwise a part of the need is not known yet.'], ['To print the parts list nicely', 'They are for the order of the calculation.'], ['To find the cheapest supplier', 'They know nothing about suppliers.']] },
    { q: 'What is wrong with the best lot for each level?', opts: [['The lot of the parent makes the need of the child, and nobody pays for this', 'Together a different plan can be cheaper.'], ['Nothing, it is the best plan', 'Only for each level alone.'], ['It cannot be calculated', 'It can, very fast. This is why it is used.']] },
    { q: 'How can a cancelled order make a part missing?', opts: [['The lot moves one week and then covers one more week, so it becomes larger', 'And the larger lot needs parts that nobody has ordered.'], ['It cannot', 'You have seen it with 5 desks.'], ['The customer takes the parts with him', 'He has only cancelled.']] },
    { q: 'Which lots are calm and still save starts?', opts: [['Lots in fixed weeks with a flexible amount', 'A third of the changes with the same number of starts, in our test.'], ['Lots of a fixed amount', 'The week jumps.'], ['The need of three weeks, whenever something is missing', 'This was the most nervous one.']] },
    { q: '80% of the pieces survive. You need 400 good ones. How many do you start?', num: 500, tol: .01, hint: 'Divide by 0.8.', why: '$400/0.8 = 500$. With 480 you would be about 16 short.' },
    { q: 'The truck always brings the right number, but often some days late. What helps most for parts with irregular needs?', opts: [['Order everything a little earlier', 'Then exactly the right amount for each lot is there in time.'], ['A fixed safety stock', 'Too large for small lots, too small for large lots.'], ['A larger lot', 'It would be late as a whole.']] },
    { q: 'What happens if you write longer lead times into the system because orders are late?', opts: [['More work lies in the shop, and soon the real times grow, too', 'Little\'s law, and then the circle.'], ['Orders become faster', 'The workshop has not changed.'], ['Nothing', 'The stock grows at once.']] },
    { q: 'What does MRP not know?', opts: [['How many hours each department has', 'It assumes that everything can be done in the lead time.'], ['How many legs a desk has', 'This is the parts list.'], ['When the next delivery comes', 'This is the line "on its way".']] },
    { q: 'What does a planner do with an order that comes three weeks too early?', opts: [['Tell the supplier that it can wait', 'It makes room for urgent things and keeps your dates believable.'], ['Nothing, early is good', 'Early means money and space, and a supplier who works on the wrong thing.'], ['Send it back', 'It has not arrived yet.']] }],
  handoff: ['s13', 'The parts now arrive in the right week. But the plan wants 228 hours of welding in a week with 160 hours, and nothing in the week before. S13 goes down into the workshop: which order runs first on which machine, and who is the bottleneck?'],
  figs: {
    saw(b) { figure(b, 'Two ways to have legs', 'Stock at the end of each week. The need is 2,000 in every second week.'); let kind = 'r', target = ROP; const n = 16, say = el('<p class="say" role="status"></p>'), run = () => { let s = target + 2000, on = 0; const S = [], M = []; for (let t = 1; t <= n; t++) { s += on; on = 0; if (t % 2 === 0) s -= 2000; if (s <= target) on = 2000 * Math.ceil((target - s + 1) / 2000); S.push(s); M.push(0); } return { S, M }; }; const d = plot(b, 240, w => { const f = frame(w, 240, [.5, n + .5, [2, 4, 6, 8, 10, 12, 14, 16], 'week'], [0, 5000, [0, 1000, 2000, 3000, 4000, 5000], 'legs'], 52), q = run(), a = kind === 'r' ? q.S : q.M, bw = (f.X(2) - f.X(1)) * .66; return f.grid + a.map((v, i) => `<rect data-k="b${i}" x="${f.X(i + 1) - bw / 2}" width="${bw}" y="${f.Y(Math.min(5000, v))}" height="${Math.max(0, f.Y(0) - f.Y(Math.min(5000, v)))}" fill="var(--teal)" opacity=".6" rx="2"/>`).join('') + a.map((v, i) => i % 2 ? `<circle data-k="n${i}" cx="${f.X(i + 1)}" cy="${f.Y(2000)}" r="4.5" fill="var(--hot)"/>` : '').join('') + (kind === 'r' ? `<line x1="${f.X(.5)}" x2="${f.X(n + .5)}" y1="${f.Y(target)}" y2="${f.Y(target)}" stroke="var(--navy)" stroke-dasharray="5 4"/>` : ''); }, 'Stock of legs over 16 weeks'), go = () => { d(); const q = run(), a = kind === 'r' ? q.S : q.M, bad = a.filter(v => v < 0).length; say.innerHTML = kind === 'r' ? (bad ? `<b>${bad} weeks</b> with missing legs.` : `Average stock <b>${fmt(mean(a))}</b> legs. Nothing is missing.`) : 'The legs are finished in the week in which they are used. Stock at the end: <b>0</b>. Nothing is missing.'; }; b.append(legend([['Stock', 'var(--teal)'], ['Need of the week', 'var(--hot)']]), say); controls(b, seg('Method', [['r', 'Reorder point'], ['m', 'Calculated']], kind, v => { kind = v; go(); }), range('Reorder point', { min: 0, max: 3000, step: 20, value: target }, v => { target = v; if (kind === 'r') go(); })); go(); },
    chain(b) { figure(b, 'One desk, backwards', 'Each bar is a lead time. The right end is the week in which the item is needed.'); let end = 7, q = 4, a = 1; const say = el('<p class="say" role="status"></p>'), list = () => { const d = end - 1, l = d - a; return [['Desk', d, end, 'navy'], ['Top', d - 2, d, 'teal'], ['Leg, beam', l, d, 'navy'], ['Foot', l - 2, l, 'teal'], ['Tube', l - q, l, 'teal']]; }, d = plot(b, 230, w => { const x0 = 74, X = t => x0 + (t + 1) / 12 * (w - x0 - 14), L = list(); return Array.from({ length: 13 }, (_, i) => i - 1).map(t => `<line x1="${X(t)}" x2="${X(t)}" y1="18" y2="200" stroke="var(--line)"/>${t % 2 && t > 0 ? `<text x="${X(t)}" y="218" text-anchor="middle" fill="var(--soft)" font-size="13">${t}</text>` : ''}`).join('') + `<line x1="${X(1)}" x2="${X(1)}" y1="14" y2="200" stroke="var(--hot)" stroke-width="2" stroke-dasharray="5 4"/><text x="${X(1) + 5}" y="12" fill="var(--hot)" font-size="13">today</text>` + L.map(([n, s, e, c], i) => `<g data-k="c${i}"><text x="0" y="${42 + i * 36}" fill="var(--ink)" font-size="13">${n}</text><rect x="${X(Math.max(-1, s)) + 1}" width="${Math.max(2, X(e) - X(Math.max(-1, s)) - 2)}" y="${26 + i * 36}" height="24" rx="5" fill="var(--${s < 1 ? 'hot' : c})" opacity=".8"/></g>`).join(''); }, 'Lead times of the parts of a desk, on a time line', true), go = () => { d(); const L = list(), late = L.filter(v => v[1] < 1).map(v => v[0].toLowerCase()), f = Math.min(...L.map(v => v[1])); say.innerHTML = late.length ? `<b style="color:var(--hot)">Too late</b> for: ${late.join(', ')}. The first order belonged in week ${f}. The desk can be ready in week ${end + 1 - f} at the earliest.` : f === 1 ? 'The first order must go out <b>today</b>.' : `The first order goes out in week <b>${f}</b>. Until then, nothing has to happen.`; }; b.append(legend([['We make it', 'var(--navy)'], ['We buy it', 'var(--teal)'], ['Starts in the past', 'var(--hot)']]), say); controls(b, range('Desk finished in week', { min: 4, max: 11, value: end }, v => { end = v; go(); }), range('Tube, weeks', { min: 1, max: 6, value: q }, v => { q = v; go(); }), range('Legs, weeks', { min: 1, max: 4, value: a }, v => { a = v; go(); })); go(); },
    item(b) { figure(b, 'The table of the legs', 'Change the stock, the lead time or the lot. Red: the start would lie in the past.'); let s = 900, l = 1, k = '1'; const g = [0, 2000, 0, 2000, 0, 2000, 0, 2000], c = [0, 1200, 0, 0, 0, 0, 0, 0], o = el('<div class="scroll"></div>'), say = el('<p class="say" role="status"></p>'), go = () => { const q = mrp(g, c, s, { lt: l, kind: k === 'p' ? 'mult' : k === '4' ? 'poq' : 'l4l', L: k === 'p' ? 2500 : 4 }), num = (a, f) => a.map((v, i) => `<td class="n">${f ? v ? `<b style="color:var(--${f})">${v}</b>` : '' : v || ''}</td>`).join(''); o.innerHTML = `<table class="tight"><thead><tr><th>Week</th>${WK.map(v => `<th class="n">${v}</th>`).join('')}</tr></thead><tbody><tr><td>Need</td>${num(g)}</tr><tr><td>Coming</td>${num(c)}</tr><tr><td>Stock</td>${q.P.map(v => `<td class="n">${v}</td>`).join('')}</tr><tr><td>Arrive</td>${num(q.A)}</tr><tr><td>Start</td>${num(q.S, 'teal')}</tr></tbody></table>`; say.innerHTML = (q.past ? `<b style="color:var(--hot)">${fmt(q.past)} legs should have started before today.</b> ` : 'Everything can start in time. ') + `Average stock at the end of the week: <b>${fmt(mean(q.P))}</b>. ${q.S[0] ? `To start today: <b>${fmt(q.S[0])}</b>.` : 'Nothing to start today.'}`; }; b.append(o, say); controls(b, range('Stock today', { min: 0, max: 3000, step: 100, value: s }, v => { s = v; go(); }), range('Lead time, weeks', { min: 1, max: 5, value: l }, v => { l = v; go(); }), seg('Lot', [['1', 'What is missing'], ['p', 'Packs of 2,500'], ['4', 'Need of 4 weeks']], k, v => { k = v; go(); })); go(); },
    two(b) { figure(b, 'Two rows of lots', 'Click a week to start a lot there, or to remove it. A lot covers the need until the next one.'); const A = [1, 1, 1, 1, 1, 1, 1, 1], B = [1, 0, 0, 0, 1, 0, 0, 0], o = el('<div></div>'), bars = el('<div style="margin-top:12px"></div>'), say = el('<p class="say" role="status"></p>'), row = (name, P, q) => `<p style="margin:10px 0 4px;font-size:14px">${name}</p><div style="display:grid;grid-template-columns:repeat(8,1fr);gap:4px">${WK.map((w, i) => `<button type="button" data-r="${name[0]}" data-i="${i}" aria-pressed="${!!P[i]}" aria-label="${name}, week ${w}" style="min-height:44px;padding:4px 2px;font-size:13px;border-radius:8px;${P[i] ? 'background:var(--teal);color:var(--bg)' : 'border:1px solid var(--line)'}">${P[i] ? fmt(q[i]) : '·'}</button>`).join('')}</div>`, go = () => { const a = lots(NET, A, KD, HD), l = lots(a.q.map(v => 4 * v), B, KL, HL); o.innerHTML = `<div style="display:grid;grid-template-columns:repeat(8,1fr);gap:4px;font-size:13px;text-align:center" class="soft">${WK.map(w => `<span>${w}</span>`).join('')}</div>` + row('Desks', A, a.q) + row('Legs', B, l.q); $$('button', o).forEach(e => e.onclick = () => { const P = e.dataset.r === 'D' ? A : B, i = +e.dataset.i; if (!i) { say.innerHTML = 'The lot in week 1 must stay. Otherwise the first desks are missing.'; return; } P[i] = P[i] ? 0 : 1; go(); const f = $(`[data-r="${e.dataset.r}"][data-i="${i}"]`, o); f && f.focus({ preventScroll: true }); }); const t = a.c + l.c; flow(bars, hbars([['Desks', a.c, 'teal', 'd'], ['Legs', l.c, 'navy', 'l'], ['Together', t, t <= JOINT.c + .01 ? 'teal' : 'hot', 't']], 36800)); say.innerHTML = t <= JOINT.c + .01 ? `<b>${fmt(t)}</b>. This is the best plan of all.` : `<b>${fmt(t)}</b> thousand VND. The two separate best plans cost ${fmt(ALONE.c + LEG1.c)}, the best common plan ${fmt(JOINT.c)}.`; }; b.append(o, bars, say); go(); },
    cancel(b) { figure(b, 'Fewer desks, more trouble', 'How many desks does the café cancel for week 2?'); let x = 0; const o = el('<div class="scroll"></div>'), say = el('<p class="say" role="status"></p>'), go = () => { const q = cancel(x), a = cancel(0); o.innerHTML = `<table class="tight"><thead><tr><th></th><th class="n">Before</th><th class="n">Now</th></tr></thead><tbody>${[['Desks in the next lot', a.lot, q.lot], ['Finished in week', a.week, q.week], ['Legs needed for it', a.legs, q.legs], ['In week', a.legWeek, q.legWeek], ['Legs in stock', 1220, 1220], ['Legs missing', a.miss, q.miss], ['Tube to order today, m', a.tube, q.tube]].map(([n, u, v]) => `<tr><td>${n}</td><td class="n">${fmt(u)}</td><td class="n">${v !== u ? `<b style="color:var(--hot)">${fmt(v)}</b>` : fmt(v)}</td></tr>`).join('')}</tbody></table>`; say.innerHTML = !x ? 'Everything fits.' : x < 5 ? `The lot becomes ${x} ${x > 1 ? 'desks' : 'desk'} smaller. Nobody notices.` : `${x} fewer desks are sold, and <b>${fmt(q.tube)} m</b> of tube are missing. It needs 4 weeks, but the legs must start this week.`; }; b.append(o, say); controls(b, range('Desks cancelled', { min: 0, max: 20, value: 0 }, v => { x = v; go(); })); go(); },
    buffers(b) { figure(b, 'Pieces against time', 'How much is delivered at once, for each amount of average stock.'); let kind = 'time'; const SS = [0, 25, 50, 75, 100, 150, 200, 250, 300, 350], C = {}, calc = k => C[k] ||= { s: SS.map(v => buffer(k, v, 0)), t: [0, 1, 2].map(v => buffer(k, 0, v)) }, say = el('<p class="say" role="status"></p>'), d = plot(b, 260, w => { const f = frame(w, 260, [0, 360, [0, 100, 200, 300], 'average stock'], [78, 101, [80, 85, 90, 95, 100], 'delivered at once', v => v + '%'], 52), q = calc(kind), pt = v => [f.X(v.inv), f.Y(v.ok * 100)]; return f.grid + `<path data-k="s" d="${line(q.s.map(pt))}" fill="none" stroke="var(--navy)" stroke-width="2.5"/>` + q.s.map((v, i) => `<circle data-k="s${i}" cx="${pt(v)[0]}" cy="${pt(v)[1]}" r="4" fill="var(--navy)"/>`).join('') + q.t.map((v, i) => `<g data-k="t${i}"><circle cx="${pt(v)[0]}" cy="${pt(v)[1]}" r="8" fill="var(--teal)"/><text x="${pt(v)[0] + 12}" y="${pt(v)[1] + (i ? 18 : 5)}" fill="var(--ink)" font-size="13">${i ? `${i} ${i > 1 ? 'weeks' : 'week'}` : ''}</text></g>`).join(''); }, 'Share delivered at once against average stock'), go = () => { d(); const q = calc(kind); say.innerHTML = kind === 'time' ? `Wrong week: one week of safety time gives <b>${pc(q.t[1].ok, 1)}</b> with a stock of ${fmt(q.t[1].inv)}. With extra pieces you need more than 300 for the same.` : `Wrong amount: 75 extra pieces give <b>${pc(q.s[3].ok, 1)}</b> with a stock of ${fmt(q.s[3].inv)}, one week of time only ${pc(q.t[1].ok, 1)}.`; }; b.append(legend([['Extra pieces: 0 to 350', 'var(--navy)'], ['Everything earlier', 'var(--teal)']]), say); controls(b, seg('What goes wrong?', [['time', 'The week'], ['qty', 'The amount']], kind, v => { kind = v; go(); })); go(); }
  } };
}
