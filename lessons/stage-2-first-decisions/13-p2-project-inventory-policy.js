/* Project of stage 2: order quantities and reorder levels for 50 real products with a budget that is too small. Data: data/s3-demand.js (weekly.csv, prices.csv), data/p2-budget.js (planner.py, names.csv).
   Real: demand and prices. Invented: the letter, the budget, the lead time of 2 weeks, the weekly order day, 25% a year for money, 40% margin.
   The intervals in "Is the clever rule better?" come from 20,000 resamples of the 50 products. */
{ const R = String.raw, { sum } = Stat,
  plain = (x, d = 0) => fmt(x, d).replace(/,/g, '').replace('−', '-'), pc = (x, d = 0) => fmt(x * 100, d) + '%', gbp = x => '£' + fmt(Math.round(x)),
  root = Math.sqrt, phi = z => Math.exp(-z * z / 2) / root(2 * Math.PI),
  PHI = z => { if (z < -8) return 0; if (z > 8) return 1; let s = z, t = z; for (let i = 3; i < 200; i += 2) { t *= z * z / i; s += t; } return .5 + s * phi(z); },
  LOSS = z => phi(z) - z * (1 - PHI(z)),
  /* z above which the share p of a bell lies. A first guess, then Newton. */
  tail = p => { if (p >= .5) return 0; const t = root(-2 * Math.log(p)); let z = t - (2.515517 + .802853 * t + .010328 * t * t) / (1 + 1.432788 * t + .189269 * t * t + .001308 * t ** 3); for (let i = 0; i < 3; i++) z += (1 - PHI(z) - p) / phi(z); return z; },
  LEARN = 24, WEEKS = 48, LEAD = 2, BUDGET = 60000, LINES = 12.5,
  RANK = Real.products.map((p, i) => i).sort((a, b) => { const v = i => sum(Real.products[i].weeks.slice(0, LEARN)) * Real.products[i].price; return v(b) - v(a); }), pack = ids => ids.map(i => Real.products[i]),
  /* level and error after 24 weeks */
  know = p => { let f = p.weeks[0], s = 0, n = 0; for (let t = 1; t < LEARN; t++) { const e = p.weeks[t] - f; if (t >= 4) { s += e * e; n++; } f += .2 * e; } return { f, s, n }; },
  /* rule 'today': 4 weeks for everyone, one z. 'lots': root lots, one z. 'price': root lots, one price for a pound of stock. */
  setup = (rule, F, sg, v, budget, lead, fix) => { const n = F.length, S = F.map((f, i) => root(lead * sg[i] ** 2 + f * f / 12)), w = F.map((f, i) => root(f / v[i])), c = sum(F.map((f, i) => f / w[i])) / (n / 4), Q = F.map((f, i) => Math.max(1, Math.round(rule === 'today' ? 4 * f : w[i] * c))), cyc = sum(Q.map((q, i) => q / 2 * v[i])), unit = sum(S.map((s, i) => s * v[i]));
    let z, lam = null; if (fix !== undefined) z = F.map(() => fix); else if (rule !== 'price') z = F.map(() => (budget - cyc) / unit); else { let a = 1e-7, b = 100; const at = l => F.map((f, i) => tail(Math.min(.5, l * Q[i] / f))); for (let k = 0; k < 50; k++) { const m = root(a * b); cyc + sum(at(m).map((x, i) => x * S[i] * v[i])) > budget ? a = m : b = m; } lam = b; z = at(b); }
    const safety = z.map((x, i) => x * S[i]); return { Q, z, S, safety, lam, cyc, money: cyc + sum(safety.map((x, i) => x * v[i])), miss: sum(z.map((x, i) => S[i] * LOSS(x) * F[i] / Q[i] * v[i])), need: sum(F.map((f, i) => f * v[i])), lines: sum(F.map((f, i) => f / Q[i])) }; },
  play = (P, { rule = 'price', budget = BUDGET, lead = LEAD, every = 0, limit = 0, fix } = {}) => { const v = P.map(p => p.price), K = P.map(know), F = K.map(k => k.f), E = K.map(k => ({ s: k.s, n: k.n })), sg = () => E.map(e => root(e.s / e.n)), plan = setup(rule, F, sg(), v, budget, lead, fix); let { Q, safety } = plan, stock = 0, lines = 0, need = 0, miss = 0, big = 0, nneed = 0, nmiss = 0, units = 0, munits = 0;
    const inv = F.map((f, i) => f * (lead + .5) + safety[i] + Q[i] / 2), pipe = P.map(() => Array(lead + 1).fill(0)), log = P.map(() => ({ net: [], R: [], miss: 0, need: 0, order: [] }));
    for (let t = LEARN; t < WEEKS; t++) { P.forEach((p, i) => { const y = p.weeks[t], giant = y > 4 * F[i], own = limit && y > limit * F[i], d = own ? 0 : y; inv[i] += pipe[i].shift(); const have = Math.max(inv[i], 0), m = d - Math.min(have, d); inv[i] -= d; stock += Math.max(inv[i], 0) * v[i]; need += d * v[i]; miss += m * v[i]; units += d; munits += m; if (own) big += y * v[i]; if (!giant) { nneed += d * v[i]; nmiss += m * v[i]; } log[i].miss += m * v[i]; log[i].need += d * v[i]; log[i].net.push(inv[i]); const e = y - F[i]; E[i].s += e * e; E[i].n++; F[i] += .2 * ((limit ? Math.min(y, limit * F[i]) : y) - F[i]); });
      if (every && (t - LEARN + 1) % every === 0 && t < WEEKS - 1) ({ Q, safety } = setup(rule, F.map(f => Math.max(f, .5)), sg(), v, budget, lead, fix));
      P.forEach((p, i) => { const R = F[i] * (lead + .5) + safety[i], pos = inv[i] + sum(pipe[i]), k = pos <= R ? Math.max(1, Math.ceil((R - pos) / Q[i])) : 0; lines += k > 0; pipe[i].push(k * Q[i]); log[i].R.push(R); log[i].order.push(k * Q[i]); }); }
    return { plan, fill: 1 - miss / need, normal: 1 - nmiss / nneed, units: 1 - munits / units, stock: stock / (WEEKS - LEARN), lines, need, miss, big, log }; },
  TOP = pack(RANK.slice(0, 50)), memo = {}, run = (o = {}, from = 0) => memo[JSON.stringify([o, from])] ??= play(from ? pack(RANK.slice(from, from + 50)) : TOP, o),
  NOW = run({ rule: 'today', fix: 1.645 }), CUT = run({ rule: 'today' }), LOTS = run({ rule: 'lots' }), OPT = run(), MON = run({ every: 4 }), DATE = run({ every: 4, limit: 4 }), FAST = run({ every: 4, limit: 4, lead: 1 }), OPT4 = run({ limit: 4 }),
  V24 = i => sum(Real.products[i].weeks.slice(0, 24)) * Real.products[i].price, SHARE = sum(RANK.slice(0, 50).map(V24)) / sum(RANK.map(V24)), prom = r => 1 - r.plan.miss / r.plan.need, OPTNOW = run({ budget: NOW.plan.money }),
  K0 = TOP.map(know), F0 = K0.map(k => k.f), S0 = K0.map(k => root(k.s / k.n)), LAM = OPT.plan.lam, HOLD = .25, MARGIN = .4, implied = lam => HOLD / 52 / lam,
  RIGHT = (() => { let a = 45000, b = 140000; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; setup('price', F0, S0, TOP.map(p => p.price), m, 2).lam > HOLD / 52 / MARGIN ? a = m : b = m; } return b; })(),
  WHO = OPT.log.map((l, i) => ({ p: TOP[i], miss: l.miss, share: l.miss / OPT.miss })).sort((a, b) => b.miss - a.miss), WEEKS52 = OPT.plan.Q.map((q, i) => q / F0[i]),
  NEXT = 50, N_ = { now: run({ rule: 'today', fix: 1.645 }, NEXT) }, NB = N_.now.plan.money * BUDGET / NOW.plan.money, NCUT = run({ rule: 'today', budget: Math.round(NB) }, NEXT), NOPT = run({ budget: Math.round(NB) }, NEXT), NMON = run({ budget: Math.round(NB), every: 4 }, NEXT), NDATE = run({ budget: Math.round(NB), every: 4, limit: 4 }, NEXT),
  tab = (h, rows) => `<div class="scroll"><table><thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,
  seq = (a, b, d) => Array.from({ length: Math.round((b - a) / d) + 1 }, (_, i) => a + i * d),
  IMP = R`import numpy as np
import pandas as pd
`;
Lessons.p2 = { code: 'P2', title: 'Project: stock for 50 products with too little money', lead: 'The owner of the online shop takes a third of the money out of the shelves. You decide how much of each product to order and when, test your plan on weeks that it has never seen, and tell him what his customers will notice.', strands: {},
  days: [
    ['Read and choose', ['brief', 'choose', 'learn'], 65, 'You will choose the products, and turn 24 weeks of sales into a forecast and an error.'],
    ['What today costs', ['today', 'lots'], 65, 'You will rebuild the present plan, and free some money without more work.'],
    ['A budget that is too small', ['onez', 'oneprice', 'implied'], 85, 'You will share the money between 50 products, and find out what the budget says about the customers.'],
    ['The test', ['test', 'watch'], 80, 'You will play 24 real weeks with your plan, and compare the result with its promise.'],
    ['What helps', ['who', 'same', 'change', 'fresh'], 90, 'You will find out where the goods were missing, and which change really makes a difference.'],
    ['Write', ['table', 'picture', 'write', 'grade'], 90, 'You will hand over a table that a planner can use, and one page that the owner can decide with.']],
  sections: [
  { id: 'brief', lens: 'sc', title: 'The assignment', html: R`
<p>The owner of the online shop from project 1 writes:</p>
<p>"You helped us to sort our products. Now I need numbers. In the shelves of our 50 most important products there should be about £${fmt(Math.round(NOW.plan.money / 1000) * 1000)}, says our plan. From July on, I can give you only <b>£60,000</b>, because the bank has other wishes than I do. Please send me for each of the 50 products how much we order, and at which stock. And tell me what our customers will notice. One page. I decide on Friday."</p>
<p>You call the planners and learn how they work today:</p>
<ul><li>On Friday evening they look at the stock. If a product has reached its level, they order. The goods arrive after two full weeks, on a Monday morning.</li><li>Every product is ordered for four weeks. The safety is the usual 95%, so $z = 1.645$.</li><li>With four weeks for each product they write 12 to 13 order lines a week for these 50 products. More is not possible, because they have other work too.</li></ul>
<p>The sales and the prices are real. {{ret}} You get <code>weekly.csv</code> and <code>prices.csv</code> as in project 1. The letter, the two weeks and the budget are invented, and later we also assume 25% a year for the money and a margin of 40%.</p>
<p>There are two limits, the money and the lines, and 50 products that share them. In the lessons of this stage, each problem had one product and one rule. S5 gave you the lots, S6 the forecast and its error, S7 the level, T8 the balance. Here all of them must work at the same time, and none of them knows about the budget. This is the first problem of the course that is large enough to be real.</p>
<p>The rules of the test: today is the end of week 24. For your plan you may use <b>only weeks 1 to 24</b>. The weeks 25 to 48 are the future. You will play them in Part 4, and not before. Write down a guess now: if the money falls by a third, how many of 100 pounds of goods will be late?</p>
<div data-ask="0"></div>` },
  { id: 'choose', lens: 'data', title: '1. Which 50?', html: R`
<p>"Our 50 most important products" is not yet a list. You know from S4 that value is a good first measure: units times price. But careful with the time. Which weeks may you use for the choice? If you take all 48, you choose products that <b>will</b> sell well, and your test is already spoiled before the first forecast.</p>
<div data-run="0"></div>
<p>Look at the share. One product in ten brings more than half of the money. So it is worth thinking about these 50 more carefully than about the others.</p>
<div data-ask="1"></div>` },
  { id: 'learn', lens: 'data', title: '2. What do 24 weeks tell you?', html: R`
<p>For a stock you need two numbers for each product: what you expect, and how wrong you usually are. Take exponential smoothing with $\alpha = 0.2$ as in S6, and start with the first week as the first forecast. Why the same $\alpha$ for all 50? Remember what happened when we chose the best one for each product. Collect the errors only from week 5 on, when the start has lost its influence. The typical error is the root of the mean of their squares.</p>
<p>You do not have to copy your work from step to step. The functions of all steps are in a file with the name <code>planner.py</code>, and you import them like any other library. Write each one yourself first, and look into the file only afterwards.</p>
<div data-run="1"></div>
<p>Write down the middle ratio of error to forecast. For half of your 50 best products, the typical error of one week is larger than ${fmt(Stat.q(S0.map((s, i) => s / F0[i]), .5) * 100)}% of the forecast. Do not be sad about it. This is normal for a shop whose customers are often other shops. But remember it when a formula promises you 99%.</p>
<div data-ask="2"></div>` },
  { id: 'today', lens: 'math', title: '3. The present plan in pounds', html: R`
<p>Before you improve something, rebuild it. If your number is the same as the number of the owner, you have understood the system. If not, every later comparison is worthless. The planners look once a week, so you need the formula of S7 with half a week of additional demand:</p>
$$R_i = 2.5\,F_i + z\,S_i, \qquad S_i = \sqrt{2\,\sigma_i^2 + \frac{F_i^2}{12}}$$
<p>$F_i$ is the forecast for one week, $\sigma_i$ the typical error of one week, and $S_i$ the error of the whole waiting time. The planned money on the shelves is half a lot plus the safety stock, times the price $v_i$:</p>
$$\text{money} = \sum_i v_i\left(\frac{Q_i}{2} + z\,S_i\right)$$
<div data-run="2"></div>
<p>The two parts of the money have different reasons. The lots exist because people do not want to order every day. The safety exists because the forecast is wrong. Which part would you cut first? Most people cut the safety, because it "only lies there". Decide for yourself, write it down, and wait for the next step.</p>
<div data-ask="3"></div>` },
  { id: 'lots', lens: 'math', title: '4. The same work, less money', html: R`
<p>"Four weeks for everyone" is simple, and S5 told you that it is not good. For the same number of order lines, the lots should follow the root rule:</p>
$$Q_i = c\,\sqrt{\frac{F_i}{v_i}}$$
<p>The constant $c$ is the same for all products. Choose it so that the planners have exactly the same work as today, $\sum F_i / Q_i = ${fmt(sum(F0.map((f, i) => f / CUT.plan.Q[i])), 1)}$ lines a week.</p>
<div data-run="3"></div>
<p>The saving is ${pc(1 - OPT.plan.cyc / CUT.plan.cyc)}. In S5 the same trick brought about 40% for 500 products. So have you made a mistake? You have not. Go back to the proof in S5: the waste is the variance of the roots, so the root rule wins when products are <b>different</b>. There you mixed products of £16 a year with products of £60,000. Your 50 products are all large, from about £8,000 to £47,000 a year, so "the same for all" was not so wrong.</p>
<p>This is useful to know before you promise something in a meeting. A method does not have "a saving of 40%". A method <b>with your data</b> has a saving.</p>
<div data-ask="4"></div>` },
  { id: 'onez', lens: 'math', title: '5. The simple way to share', html: R`
<p>The lots take ${gbp(OPT.plan.cyc)}, so ${gbp(BUDGET - OPT.plan.cyc)} are left for safety. The simple way is to use one $z$ for all products, as high as the money allows.</p>
<p>What does this plan promise? S7 gave you the pieces. In each cycle, $S_i\,L(z)$ pieces are missing on average, and there are $F_i / Q_i$ cycles a week. In pounds this is</p>
$$\text{missing per week} = \sum_i v_i\,S_i\,L(z_i)\,\frac{F_i}{Q_i}$$
<div data-run="4"></div>
<p>So the formula says: with a third less money, still about ${pc(prom(LOTS), 1)} of the goods leave the shelf at once. That sounds too good. Keep this number next to your guess from the beginning. You will meet both again in Part 4.</p>
<div data-ask="5"></div>` },
  { id: 'oneprice', lens: 'math', title: '6. The better way: one price', html: R`
<p>Is the same $z$ for all the best way to share? It is fair, and in S5 fairness was expensive. Ask the question of T7: where does the <b>next</b> pound help most? If a pound helps more at the birds than at the bags, move it. Stop when it helps the same everywhere.</p>
<p>Raise the safety stock of product $i$ by one piece. This costs $v_i$ of the budget. The missing pieces per cycle fall by $1 - \Phi(z_i)$, the chance that the piece is needed. (You proved this in T9: the slope of an average shortage is a chance.) So the missing goods fall by $v_i\,(1 - \Phi(z_i))\,\frac{F_i}{Q_i}$ a week. Divide by the cost: the price $v_i$ disappears. At the best plan, this quotient has the same value $\lambda$ for all products:</p>
$$\boxed{\;1 - \Phi(z_i) = \lambda\,\frac{Q_i}{F_i}\;}$$
<p>Read it in words. $\frac{Q_i}{F_i}$ is the number of weeks that one lot lasts. A product that you order every two weeks takes the risk 26 times a year. A product that you order every twelve weeks takes it only four times. So the second one may take a larger risk each time. The price is not in the formula, and this surprises everybody.</p>
<p>One number $\lambda$ decides 50 products. If it is large, stock is expensive, and all safety stocks are small. Now you need the $\lambda$ for which the money is exactly £60,000. You cannot solve this for $\lambda$, but you can halve an interval, as in T8. We take the middle as $\sqrt{\text{low} \cdot \text{high}}$, because $\lambda$ can be 0.001 or 10.</p>
<div data-run="5"></div>
<div data-ask="6"></div>` },
  { id: 'implied', lens: 'sc', title: '7. What does the budget say?', html: R`
<p>You found $\lambda = ${fmt(LAM, 4)}$. It looks like a by-product of the calculation. It is the most interesting number of the project. T8 and R0 told you that such a number is a price. This one says: one more pound on the shelf avoids missing goods of £${fmt(LAM, 3)} a week, that is <b>£${fmt(LAM * 52, 2)} a year</b>.</p>
<p>What does this pound cost? If the money costs 25% a year, then £0.25. So the owner refuses to pay 25 pence for £${fmt(LAM * 52, 2)} of additional sales. This is right only if a pound of missed sales costs him less than</p>
$$\frac{0.25}{${fmt(LAM * 52, 2)}} = ${fmt(HOLD / LAM / 52, 2)}$$
<p>So without saying it, he says: "If a customer does not get an article for £10, we lose about ${fmt(Math.round(implied(LAM) * 100) * 10)} pence." With a margin of 40% it would be £4, and many customers do not wait two weeks. You can turn the question around: for a margin of 40%, which budget would be right? Then $\lambda$ must be $\frac{0.25}{52 \cdot 0.4} = ${fmt(HOLD / 52 / MARGIN, 3)}$, and the money is <b>${gbp(RIGHT)}</b>. The old plan was not so stupid.</p>
<p>Perhaps the owner has a good reason. If the bank stops the credit, no margin helps. Then money does not cost 25% but much more. Your job is not to say that he is wrong. Your job is to show him the price of his decision, in a language that he can check.</p>
<div data-ask="7"></div>
<div data-essay="0"></div>` },
  { id: 'test', lens: 'tech', title: '8. Play the future', html: R`
<p>Now comes the part that most projects in companies leave out. The plan promises ${pc(prom(OPT), 1)}. Let it work for 24 weeks that it has never seen.</p>
<p>You are the planner. On Monday the delivery comes in, and during the week the customers buy. If the shelf is empty, they wait, so the stock can become negative. On Friday you make a new forecast with the sales of the week, move the reorder level with it, and order whole lots. The safety stock stays as planned.</p>
<p>Two lines are missing. Remember S7 and the game in S9: compare the level with the <b>position</b>, not with the shelf.</p>
<div data-run="6"></div>
<p>You promised ${pc(prom(OPT))} and delivered <b>${pc(OPT.fill)}</b>. So the missing goods are not ${pc(1 - prom(OPT))} but ${pc(1 - OPT.fill)}, three times as much. The money was fine, with ${gbp(OPT.stock)} on average. Compare this with your guess from the first page.</p>
<p>Is this only so at £60,000? The figure plays the test for many budgets. Look at the distance between promise and reality on the right side.</p>
<div data-fig="money"></div>
<p>The gap does not close when you pay more. At £100,000 the formula sees no problem at all, and still one pound in twenty is late. The formula counts the errors that it expects. The other ones do not care about your budget. So more money is an answer to the wrong question, and you must find the right one.</p>
<div data-ask="8"></div>` },
  { id: 'watch', lens: 'data', title: 'Look at the shelves', html: R`
<p>Do not explain a number before you have seen the cases behind it. The temptation is great now to invent a better formula, but leaf through the products first. The line is the stock at the end of each week. Below zero, customers wait.</p>
<div data-fig="watch"></div>
<p>Look at least at ten products, and write down one sentence for each: what went wrong, or why did it go well? You will find that the sentences repeat. There are weeks with a giant order. There are products that slowly become popular, while their safety stock stays small. There are others that die, and leave a full shelf. And there are many where nothing special happens and the plan works.</p>
<div data-ask="9"></div>` },
  { id: 'who', lens: 'data', title: '9. Where are the goods missing?', html: R`
<p>Sentences from ten products are ideas, and now you must count. You have written every important line of <code>planner.py</code>. Type <code>print(open("planner.py").read())</code> to read the whole file. The function <code>simulate</code> is your program from Part 4, with a few more switches:</p>
${tab(['Switch', 'Meaning', 'Normal value'], [['<code>rule</code>', '<code>today</code>, <code>one_z</code> or <code>one_price</code>', '<code>one_price</code>'], ['<code>budget</code>', 'Planned money on the shelves', '60,000'], ['<code>every</code>', 'Make a new plan every so many weeks', '0: never'], ['<code>limit</code>', 'A week above limit × forecast gets a date and does not come from the shelf', '0: no limit'], ['<code>lead</code>', 'Weeks until the delivery', '2']])}
<p>First question: is the problem everywhere a little, or in few places a lot? The answer decides what kind of medicine you need.</p>
<div data-run="7"></div>
<div data-ask="10"></div>` },
  { id: 'same', lens: 'math', title: '10. Is the clever rule better?', html: R`
<p>You worked hard for the formula with $\lambda$. Is it better than the old rule with less money? You want the answer to be yes, so be careful. Play all three plans with £60,000:</p>
${tab(['Plan with £60,000', 'Promised', 'Delivered', 'Money in the test', 'Order lines'], [['Four weeks for all, one $z$', pc(prom(CUT), 1), pc(CUT.fill, 1), gbp(CUT.stock), CUT.lines], ['Root lots, one $z$', pc(prom(LOTS), 1), pc(LOTS.fill, 1), gbp(LOTS.stock), LOTS.lines], ['Root lots, one price', pc(prom(OPT), 1), pc(OPT.fill, 1), gbp(OPT.stock), OPT.lines]])}
<p>The order is turned around, because the plan with the best promise delivers least. Is the theory wrong? Do as in T10 and T11 before you say so. Draw 50 products from your 50, with replacement, and calculate the difference again. Do this 2,000 times.</p>
<div data-run="8"></div>
<p>The interval goes from about −1.2 to +2.5 points, so zero is inside. These 24 weeks <b>cannot say</b> which rule is better. The formula expected an advantage of one point, and the noise of the real world is larger than this point.</p>
<p>What do you do with such a result? Take the rule that has the best reason and costs least. The root lots need ${pc(1 - OPT.lines / CUT.lines)} fewer order lines in the test and ${gbp(CUT.stock - OPT.stock)} less money. That is a small advantage, but a real one for the planners. And say honestly that the choice of the formula is not the important decision here. It is the lesson of S6 again: the best methods were close together, and the large errors came from somewhere else.</p>
<div data-ask="11"></div>` },
  { id: 'change', lens: 'sc', title: '11. Change the work, not the formula', html: R`
<p>Your notes from the shelves show where the points are. None of the repeated sentences was about a formula. They were about products that grow, giants that empty a shelf, and two weeks of waiting. So test three changes in the <b>work</b>, one after the other:</p>
<ol><li><b>A new plan every 4 weeks.</b> Products grow and die. The money should move with them, and the total stays £60,000.</li><li><b>A date for giants.</b> If a week brings more than 4 times the forecast, this is a wholesaler. He gets a date, and his order comes directly from the supplier (T6, S7).</li><li><b>A faster supplier.</b> One week and not two.</li></ol>
<div data-run="9"></div>
<p>From ${pc(OPT.fill)} to ${pc(MON.fill)}, to ${pc(DATE.fill)}, to ${pc(FAST.fill, 1)}. No formula did this. But read your own numbers with care, because two things have changed at once.</p>
<p><b>The definition.</b> With the limit, ${pc(DATE.big / (DATE.big + DATE.need))} of the sales are no longer counted, because they get a date. Is it only a trick? Compare the same weeks. Without the limit, the normal weeks reached ${pc(MON.normal, 1)}, and with it, ${pc(DATE.normal, 1)}. So about ${fmt((DATE.normal - MON.normal) * 100, 1)} points are real, because the giants no longer take the goods of the small customers. The rest is a new way of counting, and the owner must know this.</p>
<p><b>The money.</b> The third plan had ${gbp(DATE.stock)} on the shelves on average, and not £60,000. A budget in a plan is an average that nobody controls. When products die, the stock stays. If the bank means exactly 60,000, plan with 54,000. In the test, this gives about 60,000 on the shelves and 95% delivered.</p>
<div data-ask="12"></div>` },
  { id: 'fresh', lens: 'data', title: '12. Have you fooled yourself?', html: R`
<p>Stop for a moment. You looked at the test weeks, found the problems, invented three changes, and then tested them <b>with the same weeks</b>. From T11 you know this garden of small decisions. Of course the changes look good, because they were made for these weeks.</p>
<p>You need data that had no influence on your ideas. New weeks do not exist yet. But there are products that you have never looked at: numbers 51 to 100 of the list. Give them the same share of their old budget, ${gbp(NB)}, and play again. Before you run it, write down which of your three results you expect to survive.</p>
<div data-run="10"></div>
<p>The level is lower, because smaller products are harder. But the message is the same. The clever rule is not better than the simple one (${pc(NOPT.fill)} against ${pc(NCUT.fill)}). A new plan each month helps (${pc(NMON.fill)}). With a date for giants it is ${pc(NDATE.fill)}. And if you compare only the same normal weeks, the date still brings ${fmt((NDATE.normal - NMON.normal) * 100)} points (${pc(NMON.normal)} to ${pc(NDATE.normal)}). Now you may believe it.</p>
<div data-ask="13"></div>
<div data-essay="1"></div>` },
  { id: 'table', lens: 'tech', title: '13. A table that a planner can use', html: R`
<p>The analysis is over, and nobody in the company can use it yet. The owner asked for 50 pairs of numbers. Make the table for next Monday: code, name, order quantity, reorder level, and how many weeks a lot lasts. Round in a way that people understand: whole pieces, and if possible full boxes. S5 has proved that this rounding costs almost nothing.</p>
<div data-run="11"></div>
<p>Before you send a table, read it like the person who must use it. Is there a reorder level below the need of two weeks? Is there a lot for half a year? Does a product that everybody knows look strange? Three strange lines that you find yourself are better than one that the planner finds.</p>
<div data-ask="14"></div>` },
  { id: 'picture', lens: 'data', title: '14. One chart', html: R`
<p>The page has room for one chart. The owner's question is: "What will our customers notice?" So show what is <b>missing</b>, not what is delivered. From 87% to 96% looks like a small step. From 13% missing to 4% missing is what a customer feels.</p>
<div data-run="12"></div>
<p>Both charts would be correct. You choose the one that answers the question, and you say on the axis what it shows.</p>` },
  { id: 'write', lens: 'sc', title: '15. Write the page', html: R`
<p>Write it in English, with at most 350 words. The owner decides about money, people and suppliers, but he does not decide about $\lambda$. A structure that works:</p>
<ol><li>Your answer in two sentences: is £60,000 possible, and under which conditions?</li><li>What the customers will notice: today, with the cut alone, and with your plan. As missing goods, measured and not promised.</li><li>What must change in the work, who does it, and from when on.</li><li>What the cut saves, and what it costs. Say which numbers are assumed.</li><li>How sure you are, and what you could not test.</li><li>What you need from him on Friday: one or two decisions.</li></ol>
<p>Here are some numbers for point 4. The cut frees ${gbp(NOW.plan.money - BUDGET)}. At 25% a year, this is worth ${gbp((NOW.plan.money - BUDGET) * HOLD)} a year. If only the budget is cut, the delivered share falls from ${pc(NOW.fill, 1)} to ${pc(OPT.fill, 1)}. In a year, that is about ${gbp((NOW.fill - OPT.fill) * NOW.need * 52 / 24)} more goods that are late. If all these customers went away, the lost margin would be ${gbp((NOW.fill - OPT.fill) * NOW.need * 52 / 24 * MARGIN)}. If one in four goes away, it is ${gbp((NOW.fill - OPT.fill) * NOW.need * 52 / 24 * MARGIN / 4)}. So the answer depends on a number that nobody in the company knows. Say this too. An owner who learns which number he must find out has received more than one who gets a false certainty.</p>
<div data-fig="paper"></div>` },
  { id: 'grade', lens: 'sc', title: '16. Grade it like a stranger', html: R`
<p>Wait one day if you can. Then read the page as the owner would on a Friday, and tick only what is really there. The project is passed when all ten are ticked.</p>
<div data-fig="rubric"></div>
<p>Your page is now in your <a href="#portfolio">portfolio</a>, next to project 1. Together they tell a good story in an interview: first you sorted 500 products, then you planned 50 of them, and you tested both with data that your method had not seen. Stage 2 also has an exam: <a href="#exam-2">36 questions in 120 minutes, with new numbers each time</a>.</p>` }],
  mine: [[R`Explain it`, R`Explain to the owner in five sentences why a plan that promised a few missing goods lost three times as many, and why more money does not close the gap.`], [R`Use it`, R`Which of your notes from the shelves would you look for first in another company? Describe how you would find it in the data in one hour.`], [R`Doubt it`, R`Your own page contains assumptions. Name the one that could turn your recommendation around, and say how the shop could test it in a month.`]],
  asks: [
    { q: 'Why must you not look at weeks 25 to 48 while you make the plan?', opts: [['A real planner does not know them. A plan that has seen them would look better than it will ever be', 'It would be a student who knows the exam questions.'], ['Because the data of these weeks are bad', 'They are as good as the others.'], ['Because the products are different there', 'The products are the same. Only the time is different.']] },
    { q: 'A colleague sorts the products by the value of all 48 weeks. What is wrong with it?', opts: [['The list then contains products that became large only later, and nobody knew this in week 24', 'This is a leak from the future. It is small, easy to make, and it makes every result nicer.'], ['Nothing, more data are always better', 'Not if they come from the future.'], ['The prices are not the same in each week', 'True in reality, but it is not the main problem.']] },
    { q: 'A product has the forecast 100 and the typical error 90. Which statement is right?', opts: [['The next week will often be below 50 or above 150', 'Within one typical error lie about two of three weeks, so 10 to 190.'], ['The forecast is useless', 'The average level is still useful. Over a month, much of the error cancels out.'], ['The product cannot be planned', 'It can, but it needs much safety stock for a high service.']] },
    { q: 'Which part of the present money can be cut without any effect on customers?', opts: [['A part of the lots, if the lots are shared better or the planners order more often', 'Lots are the price for little work. Safety is the price for service.'], ['The safety stock, because it is almost never used', 'If it were never used, it would be too large. Look at the weeks with a giant order.'], ['No part', 'The root rule needs less money for the same number of lines.']] },
    { q: 'You use the root rule for 50 products with exactly the same value per week. How much do you save?', opts: [['Nothing', 'Then all of them get the same number of weeks, as today. The rule needs differences.'], ['About 40%', 'This was the result for 500 very different products.'], ['The root of 50', 'This belongs to pooling, not to lots.']] },
    { q: 'With a budget of £50,000 and lots of £36,816, one $z$ for all is 0.48. With £60,000 it is 0.84. What is the reason that the step in $z$ is so large?', opts: [['The lots stay the same, so the whole cut hits the safety stock', 'A cut of 17% in the total is a cut of 43% in the safety: from £23,184 to £13,184.'], ['The bell is steep there', 'The step in $z$ comes from the money, not from the form of the bell.'], ['The prices are lower', 'They did not change.']] },
    { q: 'Product A is ordered every 2 weeks, product B every 10 weeks. $\\lambda = 0.05$. Which chance of a shortage per cycle does each get?', opts: [['A 10%, B 50%', '$0.05 \\cdot 2$ and $0.05 \\cdot 10$. Per year both have 2.6 cycles with a shortage.'], ['A 50%, B 10%', 'The other way around. B takes the risk only five times a year.'], ['Both 5%', 'Then A would have five times as many shortages per year.']] },
    { q: 'The multiplier for the budget is 0.03 per week, and money costs 20% a year. How much, in percent of its price, does a missing piece cost at least, if this budget is right? (one decimal)', num: 12.8, tol: .11, hint: 'One pound avoids $0.03 \\cdot 52$ pounds of missing goods a year and costs 0.20.', why: '$\\frac{0.20}{0.03 \\cdot 52} = \\frac{0.20}{1.56} = 12.8\\%$.' },
    { q: 'The plan promised 96% and delivered 87%. What is the best first reaction?', opts: [['Look at the products and weeks with the largest gaps', 'The cases tell you which assumption is broken.'], ['Raise $z$ until the test shows 96%', 'You would pay for giant orders and growing products with money in all 50 shelves.'], ['Say that the test period was not normal', 'Perhaps. But the next period will not be normal either.']] },
    { q: 'The harmonica sold 245 a week in the plan and later single weeks of 1,621, 1,831 and 2,652. What helps here?', opts: [['Ask who buys them. An order for 2,000 pieces should get a date', 'A shelf that is ready for this would be empty of money for everything else.'], ['A better smoothing constant', 'No constant can see a wholesaler coming.'], ['A safety stock for 99.9%', 'The bell does not know such weeks.']] },
    { q: 'Five of 50 products cause most of the missing goods. What does this mean for the planners?', opts: [['Give these five to a person, and leave the rest to the program', 'This is management by exception. It costs one hour a week.'], ['Remove these five from the shop', 'They are among the best sellers.'], ['Give all 50 more safety', 'Then 45 products pay for the problem of five.']] },
    { q: 'The interval for the difference is from −1.2 to +2.5 points. What may you write?', opts: [['"In our test, the two rules delivered about the same. A difference of up to 2 points in one or the other direction is possible"', 'This is what the interval says, no more and no less.'], ['"The rules are equal"', 'No proof of a difference is not a proof of equality (T11).'], ['"The old rule is better by 0.8 points"', 'This is the measured value without its uncertainty.']] },
    { q: 'Why does a new plan every four weeks help so much more than the better formula?', opts: [['The products change faster than the plan. After three months, the safety stocks belong to a world that no longer exists', 'One product sold three times its forecast, others almost nothing.'], ['A computer calculates better if it does it more often', 'The calculation is the same. The data are new.'], ['It uses more money', 'A little more, about £4,000. With more money alone you would gain about one point.']] },
    { q: 'The changes also work for products 51 to 100. What have you still not tested?', opts: [['Another year, another Christmas, and whether wholesalers accept a date', 'New products, but the same weeks. And a customer who does not like the date may leave.'], ['Nothing, two tests are enough', 'Both tests share the same 24 weeks.'], ['Whether the data are real', 'They are.']] },
    { q: 'Your table says: reorder level 41, but the product sells 20 a week and has 2 weeks of lead time. What do you do?', opts: [['Stop, and look for the mistake. Even without any safety the level would be 50', '$2.5 \\cdot 20 = 50$ is the level for $z = 0$, and your plan never goes below that. Perhaps the forecast in the table is older than the level.'], ['Send it, the computer is right', 'The computer is right about what you told it.'], ['Set all levels to at least 100', 'This would cost much money without a reason.']] }],
  essays: [
    { q: 'Explain the hidden price of the budget to the owner, without the word multiplier and without a formula. End with a question that he can answer. 80 to 140 words.', min: 40, answer: R`<p>With £60,000 we can fill the shelves so far that one more pound would bring us about £${fmt(LAM * 52, 2)} of additional sales in a year. This pound costs you 25 pence at the bank. So by stopping here, we say that missed sales of £${fmt(LAM * 52, 2)} hurt us less than 25 pence.</p><p>For one article of £10 this means: if a customer does not find it, we lose less than £${fmt(implied(LAM) * 10, 2)}. But we earn about £4 on such an article, and some customers do not come back.</p><p>If you agree that a missed sale costs us only this little, then £60,000 is right. If you think that it costs us the full margin, then we should have about ${gbp(RIGHT)} on the shelves. So my question is: of ten customers who find an empty shelf, how many wait, and how many buy somewhere else?</p>`, points: ['You compared two amounts of money that the owner knows: the cost of a pound and the sales that it brings.', 'You gave an example with one article.', 'You did not say that he is wrong.', 'The question at the end can be answered by someone who knows the customers.'] },
    { q: 'Which change would you start with, and how would you test it for one month in the real shop? Name the measure, the comparison, and one thing that could go wrong. 90 to 150 words.', min: 45, answer: R`<p>I would start with the date for giant orders, because it brings most and costs almost nothing. For one month, sales marks each order above four weeks of the usual need. These customers get a call and a date in three weeks.</p><p>I would measure the share of the goods in normal orders that leave the shelf on the same day. For the comparison, I would not use last month, because the season changes. I would draw 25 of the 50 products by lot. They get the new rule, and the other 25 keep the old one. With only 25 products and four weeks, the result will be rough, so I would decide before the start what counts as a success.</p><p>What could go wrong: wholesalers may split a large order into five small ones, or leave. So I would also count how many of them accept the date.</p>`, points: ['One change, not three at once.', 'The measure has a definition: which goods, which time, which products.', 'There is a fair comparison, for example products chosen by lot.', 'You named an effect on people, not only on numbers.'] }],
  runs: [
    { files: 1, task: 'Make <code>top</code>: the codes of the 50 products with the highest value (units times price) in weeks 1 to 24. Then <code>share</code>: their part of the value of all 500 products in these weeks.', start: IMP + R`
weekly = pd.read_csv("weekly.csv")        # code, week, units. No row = no sale
prices = pd.read_csv("prices.csv").set_index("code")["price"]
names = pd.read_csv("names.csv").set_index("code")["name"]
W = weekly.pivot_table(index="code", columns="week", values="units", aggfunc="sum", fill_value=0)

value = 
top = 
share = 
print(names[top].head(8).to_string())
print("share of the value:", round(share, 3))`, check: R`
assert len(top) == 50, "top should have 50 codes."
assert "${TOP[0].code}" in list(top) and "${TOP[49].code}" in list(top), "Use only weeks 1 to 24, and multiply the units by the price before you sort."
assert abs(share - ${plain(SHARE, 6)}) < 5e-4, "The value of the 50 divided by the value of all, both from weeks 1 to 24."`, hint: '<code>W.loc[:, 1:24].sum(axis=1) * prices</code>, then <code>value.nlargest(50).index</code>', answer: IMP + R`
weekly = pd.read_csv("weekly.csv")        # code, week, units. No row = no sale
prices = pd.read_csv("prices.csv").set_index("code")["price"]
names = pd.read_csv("names.csv").set_index("code")["name"]
W = weekly.pivot_table(index="code", columns="week", values="units", aggfunc="sum", fill_value=0)

value = W.loc[:, 1:24].sum(axis=1) * prices
top = value.nlargest(50).index
share = value[top].sum() / value.sum()
print(names[top].head(8).to_string())
print("share of the value:", round(share, 3))`, done: 'Ten percent of the products, 55% of the value. Bags, doormats, birds and lunch boxes.' },
    { files: 1, task: '<code>Y</code> has 50 rows and 48 columns. Column 0 is week 1. Write the loop: after it, <code>F</code> is the forecast at the end of week 24, and <code>sigma</code> the typical error of weeks 5 to 24.', start: IMP + R`from planner import load

Y, price, codes = load()                  # the 50 products from step 1, sorted by value
F = Y[:, 0].copy()                        # the first week is the first forecast
squares = []
for t in range(1, 24):
    error = Y[:, t] - F
    if t >= 4:
        squares.append(          )
    F = 
sigma = np.sqrt(np.mean(squares, axis=0))

print("forecast:", F[:5].round(1))
print("error:   ", sigma[:5].round(1))
print("middle ratio error / forecast:", round(np.median(sigma / F), 2))`, check: R`
assert abs(F[0] - ${plain(F0[0], 4)}) < 0.01, "New forecast = old forecast + 0.2 * error."
assert len(squares) == 20 and abs(sigma[0] - ${plain(S0[0], 4)}) < 0.01, "Collect error ** 2, for the weeks 5 to 24 only. Calculate the error before you change F."`, hint: '<code>error ** 2</code> and <code>F + 0.2 * error</code>', answer: IMP + R`from planner import load

Y, price, codes = load()                  # the 50 products from step 1, sorted by value
F = Y[:, 0].copy()                        # the first week is the first forecast
squares = []
for t in range(1, 24):
    error = Y[:, t] - F
    if t >= 4:
        squares.append(error ** 2)
    F = F + 0.2 * error
sigma = np.sqrt(np.mean(squares, axis=0))

print("forecast:", F[:5].round(1))
print("error:   ", sigma[:5].round(1))
print("middle ratio error / forecast:", round(np.median(sigma / F), 2))`, done: 'The bird ornament sells about 517 a week, and the forecast is usually wrong by about 293.' },
    { files: 1, task: 'Rebuild the plan of today. <code>Q</code> is four weeks of the forecast, in whole pieces. <code>S</code> is the typical error over the waiting time. Set <code>in_lots</code> and <code>in_safety</code> in pounds.', start: IMP + R`from planner import load, learn

Y, price, codes = load()
F, sigma = learn(Y)                       # your loop from step 2

Q = np.round(4 * F)
S = 
in_lots = 
in_safety = 
print("lots  ", round(in_lots))
print("safety", round(in_safety))
print("total ", round(in_lots + in_safety))
print("order lines a week:", round((F / Q).sum(), 1))`, check: R`
assert abs(S[0] - ${plain(NOW.plan.S[0], 3)}) < 0.02, "S = root(2 * sigma^2 + F^2 / 12)."
assert abs(in_lots - ${plain(NOW.plan.cyc)}) < 3, "Half of each lot, times the price, for all products."
assert abs(in_safety - ${plain(NOW.plan.money - NOW.plan.cyc)}) < 3, "1.645 * S pieces, times the price."`, hint: '<code>np.sqrt(2 * sigma**2 + F**2 / 12)</code>, <code>(Q / 2 * price).sum()</code>, <code>(1.645 * S * price).sum()</code>', answer: IMP + R`from planner import load, learn

Y, price, codes = load()
F, sigma = learn(Y)                       # your loop from step 2

Q = np.round(4 * F)
S = np.sqrt(2 * sigma ** 2 + F ** 2 / 12)
in_lots = (Q / 2 * price).sum()
in_safety = (1.645 * S * price).sum()
print("lots  ", round(in_lots))
print("safety", round(in_safety))
print("total ", round(in_lots + in_safety))
print("order lines a week:", round((F / Q).sum(), 1))`, done: 'About £87,000, as the owner said. A little less than half is in the lots, a little more than half in the safety. You have understood the system.' },
    { files: 1, task: 'Complete the function <code>root_lots</code>. The lots follow <code>w</code>, and together they need exactly <code>lines</code> order lines a week.', start: IMP + R`from planner import load, learn

def root_lots(F, price, lines):
    w = np.sqrt(F / price)
    c = 
    return np.maximum(1, np.round(c * w))

Y, price, codes = load()
F, sigma = learn(Y)
old = np.round(4 * F)
Q = root_lots(F, price, 50 / 4)
print("lines a week:", round((F / old).sum(), 2), "and", round((F / Q).sum(), 2))
print("money in lots:", round((old / 2 * price).sum()), "and", round((Q / 2 * price).sum()))
print("a lot lasts from", round((Q / F).min(), 1), "to", round((Q / F).max(), 1), "weeks")`, check: R`
assert abs((F / root_lots(F, price, 12.5)).sum() - 12.5) < 0.1, "The number of lines is sum(F / (c * w)). Set it equal to lines, and solve for c."
assert abs((root_lots(F, price, 12.5) / 2 * price).sum() - ${plain(OPT.plan.cyc)}) < 30, "Q must grow with the root of F / price."`, hint: '$\\sum \\frac{F}{c\\,w} = \\text{lines}$, so <code>c = (F / w).sum() / lines</code>', answer: IMP + R`from planner import load, learn

def root_lots(F, price, lines):
    w = np.sqrt(F / price)
    c = (F / w).sum() / lines
    return np.maximum(1, np.round(c * w))

Y, price, codes = load()
F, sigma = learn(Y)
old = np.round(4 * F)
Q = root_lots(F, price, 50 / 4)
print("lines a week:", round((F / old).sum(), 2), "and", round((F / Q).sum(), 2))
print("money in lots:", round((old / 2 * price).sum()), "and", round((Q / 2 * price).sum()))
print("a lot lasts from", round((Q / F).min(), 1), "to", round((Q / F).max(), 1), "weeks")`, done: '£4,600 less for the same work. Products with much value per week come every two or three weeks, small ones every three months.' },
    { files: 1, task: 'Find the one <code>z</code> that uses the whole budget. Then <code>missing</code>: the value of the goods that are missing in an average week, by the formula above. <code>loss(z)</code> is ready.', start: IMP + R`from planner import load, learn, wait_error, root_lots, loss

Y, price, codes = load()
F, sigma = learn(Y)
S = wait_error(F, sigma)
Q = root_lots(F, price, 50 / 4)
budget = 60_000

z = 
missing = 
print("z =", round(z, 2))
print("missing a week:", round(missing), "of", round((F * price).sum()))
print("promise:", round(100 * (1 - missing / (F * price).sum()), 1), "%")`, check: R`
assert abs(float(z) - ${plain(LOTS.plan.z[0], 5)}) < 0.002, "Budget minus the money in lots, divided by the money for z = 1: (S * price).sum()."
assert abs(float(missing) - ${plain(LOTS.plan.miss, 3)}) < 2, "price * S * loss(z) * F / Q, added up over all products."`, hint: '<code>z = (budget - (Q / 2 * price).sum()) / (S * price).sum()</code> and <code>(price * S * loss(z) * F / Q).sum()</code>', answer: IMP + R`from planner import load, learn, wait_error, root_lots, loss

Y, price, codes = load()
F, sigma = learn(Y)
S = wait_error(F, sigma)
Q = root_lots(F, price, 50 / 4)
budget = 60_000

z = (budget - (Q / 2 * price).sum()) / (S * price).sum()
missing = (price * S * loss(z) * F / Q).sum()
print("z =", round(z, 2))
print("missing a week:", round(missing), "of", round((F * price).sum()))
print("promise:", round(100 * (1 - missing / (F * price).sum()), 1), "%")`, done: 'z falls from 1.645 to 0.84, and the promise is still 95.6%. In S7 you learned why: with large lots, most pieces are sold while the shelf is full.' },
    { files: 1, task: 'Complete the line for <code>chance</code> (the accepted chance of a shortage in one cycle, but not more than 0.5) and the condition of the search. The plan should cost exactly the budget.', start: IMP + R`from planner import load, learn, wait_error, root_lots, loss, BELL

Y, price, codes = load()
F, sigma = learn(Y)
S = wait_error(F, sigma)
Q = root_lots(F, price, 50 / 4)
budget = 60_000

low, high = 1e-7, 100
for _ in range(50):
    lam = np.sqrt(low * high)
    chance = 
    z = np.array([BELL.inv_cdf(1 - p) for p in chance])
    money = ((Q / 2 + z * S) * price).sum()
    if                        :        # lam is too small
        low = lam
    else:
        high = lam

missing = (price * S * loss(z) * F / Q).sum()
print("lam =", round(lam, 4), " money:", round(money))
print("z from", round(z.min(), 2), "to", round(z.max(), 2))
print("promise:", round(100 * (1 - missing / (F * price).sum()), 1), "%")`, check: R`
assert abs(money - 60_000) < 1, "If the plan costs more than the budget, stock must become more expensive: low = lam."
assert abs(lam - ${plain(LAM, 6)}) < 2e-4, "chance = lam * Q / F, cut at 0.5 with np.minimum."`, hint: '<code>np.minimum(0.5, lam * Q / F)</code> and <code>money > budget</code>', answer: IMP + R`from planner import load, learn, wait_error, root_lots, loss, BELL

Y, price, codes = load()
F, sigma = learn(Y)
S = wait_error(F, sigma)
Q = root_lots(F, price, 50 / 4)
budget = 60_000

low, high = 1e-7, 100
for _ in range(50):
    lam = np.sqrt(low * high)
    chance = np.minimum(0.5, lam * Q / F)
    z = np.array([BELL.inv_cdf(1 - p) for p in chance])
    money = ((Q / 2 + z * S) * price).sum()
    if money > budget:                 # lam is too small
        low = lam
    else:
        high = lam

missing = (price * S * loss(z) * F / Q).sum()
print("lam =", round(lam, 4), " money:", round(money))
print("z from", round(z.min(), 2), "to", round(z.max(), 2))
print("promise:", round(100 * (1 - missing / (F * price).sum()), 1), "%")`, done: 'You have solved a problem with 50 decisions and one limit. The promise rises from 95.6% to 96.0%, without one pound more.' },
    { files: 1, task: 'Complete the two lines for Friday evening: the reorder level <code>R</code> with the new forecast, and the inventory <code>position</code>. <code>way</code> has one column for each of the next three Mondays.', start: IMP + R`from planner import load, learn, one_price

Y, price, codes = load()
F, sigma = learn(Y)
Q, safety = one_price(F, sigma, price, 60_000)     # your plan from step 6

shelf = 2.5 * F + safety + Q / 2                   # a normal start
way = np.zeros((50, 3))
missing = needed = 0
stock = []
for t in range(24, 48):
    shelf = shelf + way[:, 0]                      # Monday: the delivery
    way = np.column_stack([way[:, 1:], np.zeros(50)])
    there = np.minimum(np.maximum(shelf, 0), Y[:, t])
    missing += ((Y[:, t] - there) * price).sum()
    needed += (Y[:, t] * price).sum()
    shelf = shelf - Y[:, t]                        # below 0: customers wait
    stock.append((np.maximum(shelf, 0) * price).sum())
    F = F + 0.2 * (Y[:, t] - F)                    # Friday: the new forecast
    R = 
    position = 
    lots = np.maximum(np.ceil((R - position) / Q), 1)
    way[:, 2] = np.where(position <= R, lots * Q, 0)

filled = 1 - missing / needed
print("delivered at once:", round(100 * filled, 1), "%")
print("money on the shelves:", round(np.mean(stock)))`, check: R`
assert abs(filled - ${plain(OPT.fill, 6)}) < 5e-4, "R = 2.5 * F + safety. The position is the shelf plus everything that is on the way (all three columns)."`, hint: '<code>2.5 * F + safety</code> and <code>shelf + way.sum(axis=1)</code>', answer: IMP + R`from planner import load, learn, one_price

Y, price, codes = load()
F, sigma = learn(Y)
Q, safety = one_price(F, sigma, price, 60_000)     # your plan from step 6

shelf = 2.5 * F + safety + Q / 2                   # a normal start
way = np.zeros((50, 3))
missing = needed = 0
stock = []
for t in range(24, 48):
    shelf = shelf + way[:, 0]                      # Monday: the delivery
    way = np.column_stack([way[:, 1:], np.zeros(50)])
    there = np.minimum(np.maximum(shelf, 0), Y[:, t])
    missing += ((Y[:, t] - there) * price).sum()
    needed += (Y[:, t] * price).sum()
    shelf = shelf - Y[:, t]                        # below 0: customers wait
    stock.append((np.maximum(shelf, 0) * price).sum())
    F = F + 0.2 * (Y[:, t] - F)                    # Friday: the new forecast
    R = 2.5 * F + safety
    position = shelf + way.sum(axis=1)
    lots = np.maximum(np.ceil((R - position) / Q), 1)
    way[:, 2] = np.where(position <= R, lots * Q, 0)

filled = 1 - missing / needed
print("delivered at once:", round(100 * filled, 1), "%")
print("money on the shelves:", round(np.mean(stock)))`, done: '87% and not 96%. This is the most important number of the project. Write it down with its definition: value delivered from the shelf in the week of the order, 50 products, weeks 25 to 48.' },
    { files: 1, task: '<code>result.missing</code> has the value of the missing goods for each product. Sort the products by it, and set <code>five</code>: the part of all missing goods that belongs to the worst five products.', start: IMP + R`from planner import load, simulate

names = pd.read_csv("names.csv").set_index("code")["name"]
Y, price, codes = load()
result = simulate(Y, price)
print("delivered:", round(100 * result.filled, 1), "%")

worst = pd.Series(result.missing, index=codes)
five = 
print((worst.head(8) / worst.sum()).round(2).rename(names).to_string())
print("the worst five:", round(five, 2))`, check: R`
assert abs(five - ${plain(sum(WHO.slice(0, 5).map(w => w.share)), 6)}) < 1e-3, "Sort from large to small, take five, divide their sum by the total."`, hint: '<code>worst = worst.sort_values(ascending=False)</code>, then <code>worst.head(5).sum() / worst.sum()</code>', answer: IMP + R`from planner import load, simulate

names = pd.read_csv("names.csv").set_index("code")["name"]
Y, price, codes = load()
result = simulate(Y, price)
print("delivered:", round(100 * result.filled, 1), "%")

worst = pd.Series(result.missing, index=codes).sort_values(ascending=False)
five = worst.head(5).sum() / worst.sum()
print((worst.head(8) / worst.sum()).round(2).rename(names).to_string())
print("the worst five:", round(five, 2))`, done: 'Five products cause 59% of the missing goods. The bird ornament and the red harmonica alone make 38%.' },
    { files: 1, task: '<code>a.missing - b.missing</code> is the advantage of rule B for each product, in pounds. Complete the loop: draw 50 numbers of products with replacement, and calculate the difference in points of the delivered share.', start: IMP + R`from planner import load, simulate, today, one_price

Y, price, codes = load()
a = simulate(Y, price, rule=today)
b = simulate(Y, price, rule=one_price)
print("measured:", round(100 * (a.filled - b.filled), 1), "points for the old rule")

rng = np.random.default_rng(1)
differences = []
for _ in range(2000):
    i =                                  # 50 random numbers from 0 to 49
    gap = (b.missing[i] - a.missing[i]).sum() / a.needed[i].sum()
    differences.append(100 * gap)
low, high = 
print("95% of the draws:", round(low, 1), "to", round(high, 1))`, check: R`
assert len(differences) == 2000 and np.std(differences) > 0.3, "rng.integers(0, 50, 50) draws 50 numbers with replacement."
assert -1.9 < low < -0.7 and 1.9 < high < 3.2, "Take the quantiles 0.025 and 0.975 of the differences."`, hint: '<code>rng.integers(0, 50, 50)</code> and <code>np.quantile(differences, [0.025, 0.975])</code>', answer: IMP + R`from planner import load, simulate, today, one_price

Y, price, codes = load()
a = simulate(Y, price, rule=today)
b = simulate(Y, price, rule=one_price)
print("measured:", round(100 * (a.filled - b.filled), 1), "points for the old rule")

rng = np.random.default_rng(1)
differences = []
for _ in range(2000):
    i = rng.integers(0, 50, 50)          # 50 random numbers from 0 to 49
    gap = (b.missing[i] - a.missing[i]).sum() / a.needed[i].sum()
    differences.append(100 * gap)
low, high = np.quantile(differences, [0.025, 0.975])
print("95% of the draws:", round(low, 1), "to", round(high, 1))`, done: 'Zero lies inside the interval. Now replace the first rule by <code>simulate(Y, price, every=4)</code>, a plan that is made again every four weeks. This difference does not contain zero.' },
    { files: 1, task: 'Fill the list with four plans: as before, with a new plan every 4 weeks, with this and a limit of 4, and with both and a lead time of 1 week.', start: IMP + R`from planner import load, simulate

Y, price, codes = load()
plans = {
    "as before": simulate(Y, price),
    "+ monthly plan": 
    "+ dates for giants": 
    "+ one week": 
}
for name, r in plans.items():
    print(f"{name:20} delivered {100 * r.filled:5.1f}%   money {r.stock:7,.0f}   with a date {100 * r.dated:4.1f}%")`, check: R`
v = [r.filled for r in plans.values()]
assert len(v) == 4 and abs(v[1] - ${plain(MON.fill, 6)}) < 5e-4, "every=4"
assert abs(v[2] - ${plain(DATE.fill, 6)}) < 5e-4, "every=4, limit=4"
assert abs(v[3] - ${plain(FAST.fill, 6)}) < 5e-4, "every=4, limit=4, lead=1"`, hint: '<code>simulate(Y, price, every=4, limit=4, lead=1)</code> is the last one.', answer: IMP + R`from planner import load, simulate

Y, price, codes = load()
plans = {
    "as before": simulate(Y, price),
    "+ monthly plan": simulate(Y, price, every=4),
    "+ dates for giants": simulate(Y, price, every=4, limit=4),
    "+ one week": simulate(Y, price, every=4, limit=4, lead=1),
}
for name, r in plans.items():
    print(f"{name:20} delivered {100 * r.filled:5.1f}%   money {r.stock:7,.0f}   with a date {100 * r.dated:4.1f}%")`, done: 'With £60,000 and better work, the shop can deliver more than today with £87,000. But the word "delivered" now means normal orders only.' },
    { files: 1, task: 'Test your ideas on products that had no influence on them: <code>load(50, 100)</code> gives numbers 51 to 100. Play the four plans with <code>budget</code>.', start: IMP + R`from planner import load, simulate, today, one_price

Y, price, codes = load(50, 100)
budget = ${plain(NB)}
results = [
    ("cut only", simulate(Y, price, today, budget)),
    ("one price", simulate(Y, price, one_price, budget)),


]
for name, r in results:
    print(f"{name:20} delivered {100 * r.filled:5.1f}%   money {r.stock:7,.0f}")`, check: R`
v = [r.filled for _, r in results]
assert len(v) == 4, "Add two plans: one with every=4, and one with every=4 and limit=4."
assert abs(v[2] - ${plain(NMON.fill, 6)}) < 1e-3 and abs(v[3] - ${plain(NDATE.fill, 6)}) < 1e-3, "Use one_price and the same budget in both."`, hint: '<code>("monthly", simulate(Y, price, one_price, budget, every=4))</code>', answer: IMP + R`from planner import load, simulate, today, one_price

Y, price, codes = load(50, 100)
budget = ${plain(NB)}
results = [
    ("cut only", simulate(Y, price, today, budget)),
    ("one price", simulate(Y, price, one_price, budget)),
    ("monthly", simulate(Y, price, one_price, budget, every=4)),
    ("monthly and dates", simulate(Y, price, one_price, budget, every=4, limit=4)),
]
for name, r in results:
    print(f"{name:20} delivered {100 * r.filled:5.1f}%   money {r.stock:7,.0f}")`, done: 'The same order as before, with products that you did not know. Try also 100 to 150 with a budget of 10,831.' },
    { files: 1, task: 'Make the table <code>plan</code> with the columns <code>name</code>, <code>order</code>, <code>level</code> and <code>weeks</code> (how long a lot lasts, one decimal), one row for each product. Use everything known at the end of week 24.', start: IMP + R`from planner import load, learn, one_price

names = pd.read_csv("names.csv").set_index("code")["name"]
Y, price, codes = load()
F, sigma = learn(Y)
Q, safety = one_price(F, sigma, price, 60_000)

plan = pd.DataFrame({
    "name": names[codes],
    "order": Q.astype(int),
    "level": 
    "weeks": 
}, index=codes)
print(plan.to_string())
print("planned money:", round(((Q / 2 + safety) * price).sum()))`, check: R`
assert list(plan.columns) == ["name", "order", "level", "weeks"] and len(plan) == 50, "Four columns, 50 rows."
assert abs(plan["level"].iloc[0] - ${plain(2.5 * F0[0] + OPT.plan.safety[0], 3)}) < 1.01, "level = 2.5 * F + safety, rounded to whole pieces."
assert abs(plan["weeks"].iloc[0] - ${plain(OPT.plan.Q[0] / F0[0], 3)}) < 0.06, "weeks = Q / F"`, hint: '<code>np.ceil(2.5 * F + safety).astype(int)</code> and <code>(Q / F).round(1)</code>', answer: IMP + R`from planner import load, learn, one_price

names = pd.read_csv("names.csv").set_index("code")["name"]
Y, price, codes = load()
F, sigma = learn(Y)
Q, safety = one_price(F, sigma, price, 60_000)

plan = pd.DataFrame({
    "name": names[codes],
    "order": Q.astype(int),
    "level": np.ceil(2.5 * F + safety).astype(int),
    "weeks": (Q / F).round(1),
}, index=codes)
print(plan.to_string())
print("planned money:", round(((Q / 2 + safety) * price).sum()))`, done: 'This is the table that the owner asked for. Add the date on which it was made. In four weeks it will be old.' },
    { files: 1, task: 'Draw one bar for each plan. The height is the part of the goods that is <b>missing</b>, in percent. Write a title that says the message.', start: IMP + R`import matplotlib.pyplot as plt
from planner import load, simulate, today, one_price

Y, price, codes = load()
plans = {
    "Today\n£87,000": simulate(Y, price, today, budget=86_877),
    "Only the cut\n£60,000": simulate(Y, price, one_price),
    "Cut and\nmonthly plan": simulate(Y, price, one_price, every=4),
    "Also dates\nfor giants": simulate(Y, price, one_price, every=4, limit=4),
}
missing =                              # four numbers in percent

fig, ax = plt.subplots(figsize=(7, 4))
bars = ax.bar(list(plans), missing)
ax.bar_label(bars, fmt="%.0f%%")
ax.set_ylabel("goods not there when ordered, %")
ax.set_title("")
plt.show()`, check: R`
ax = plt.gcf().axes[0]
h = [p.get_height() for p in ax.patches]
assert len(h) == 4 and abs(h[1] - ${plain((1 - OPT.fill) * 100, 4)}) < 0.1, "100 * (1 - r.filled) for each plan."
assert len(ax.get_title()) >= 15, "The title is empty or very short. Write the message in one sentence."`, hint: '<code>[100 * (1 - r.filled) for r in plans.values()]</code>', answer: IMP + R`import matplotlib.pyplot as plt
from planner import load, simulate, today, one_price

Y, price, codes = load()
plans = {
    "Today\n£87,000": simulate(Y, price, today, budget=86_877),
    "Only the cut\n£60,000": simulate(Y, price, one_price),
    "Cut and\nmonthly plan": simulate(Y, price, one_price, every=4),
    "Also dates\nfor giants": simulate(Y, price, one_price, every=4, limit=4),
}
missing = [100 * (1 - r.filled) for r in plans.values()]

fig, ax = plt.subplots(figsize=(7, 4))
bars = ax.bar(list(plans), missing)
ax.bar_label(bars, fmt="%.0f%%")
ax.set_ylabel("goods not there when ordered, %")
ax.set_title("The cut alone doubles the gaps, better routines close them")
plt.show()`, done: 'Under the chart, write what the last bar leaves out: orders above four weeks of the usual need get a date and are not counted.' }],
  handoff: ['home', 'You have finished stage 2. You can forecast, order, protect, test, and tell somebody the price of a decision. Take the exam of this stage on the path. Stage 3 will replace the search with λ by general methods, and many more limits at once: linear programming.'],
  figs: {
    money(b) { figure(b, 'Promise and reality for every budget', 'Move the budget. The upper line is what the formula promises, the lower one is what the plan delivered in weeks 25 to 48.'); let m = 60; const B = seq(45, 110, 2.5), at = x => run({ budget: x * 1000 }), P = B.map(x => prom(at(x))), D = B.map(x => at(x).fill), say = el('<p class="say" role="status"></p>'), draw = plot(b, 270, w => { const f = frame(w, 270, [45, 110, [50, 60, 70, 80, 90, 100, 110], 'planned money, thousand pounds', v => fmt(v)], [.78, 1, [.8, .85, .9, .95, 1], '', v => pc(v)], 50), line = (A, c) => `<path d="${B.map((x, i) => (i ? 'L' : 'M') + f.X(x) + ' ' + f.Y(A[i])).join('')}" fill="none" stroke="var(--${c})" stroke-width="2.5"/>`, r = at(m); return f.grid + line(P, 'teal') + line(D, 'hot') + `<path data-k="v" d="M${f.X(m)} ${f.Y(1)}V${f.Y(.78)}" stroke="var(--ink)" stroke-dasharray="4 4"/><circle data-k="p" cx="${f.X(m)}" cy="${f.Y(prom(r))}" r="6" fill="var(--teal)"/><circle data-k="d" cx="${f.X(m)}" cy="${f.Y(r.fill)}" r="6" fill="var(--hot)"/>`; }, 'Two lines: promised and delivered share for budgets from 45 to 110 thousand pounds'), go = () => { draw(); const r = at(m); say.innerHTML = `With £${fmt(m * 1000)}: promised <b>${pc(prom(r), 1)}</b>, delivered <b>${pc(r.fill, 1)}</b>. This budget is right if a missing piece costs about <b>${pc(implied(r.plan.lam))}</b> of its price.`; }; b.append(legend([['promised by the formula', 'var(--teal)'], ['delivered in the test', 'var(--hot)']])); b.append(say); controls(b, seg('Budget', [[50, '£50,000'], [60, '£60,000'], [70, '£70,000'], [85, '£85,000'], [100, '£100,000']], m, v => { m = +v; go(); })); go(); },
    watch(b) { figure(b, 'Half a year on one shelf', 'Weeks 25 to 48. Bars: sales of the week. Line: stock at the end of the week. Dashed: reorder level.'); let i = 0, how = 'cut'; const RUNS = { cut: OPT, month: MON, date: DATE }, say = el('<p class="say" role="status"></p>'), draw = plot(b, 270, w => { const r = RUNS[how], l = r.log[i], y = TOP[i].weeks.slice(24), hi = Math.max(...y, ...l.net, ...l.R), lo = Math.min(0, ...l.net), step = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000].find(s => (hi - lo) / s <= 6) || 1e4, a = Math.floor(lo / step) * step, z = Math.ceil(hi / step) * step, f = frame(w, 270, [24, 48.6, [25, 30, 35, 40, 45], 'week', v => fmt(v)], [a, z, seq(a, z, step), '', v => fmt(v)], 56), bw = (f.X(26) - f.X(25)) * .7;
        return f.grid + y.map((v, t) => `<rect data-k="b${t}" x="${f.X(t + 25) - bw / 2}" y="${f.Y(v)}" width="${bw}" height="${f.Y(0) - f.Y(v)}" fill="var(--teal)" opacity=".45"/>`).join('') + `<path d="M${f.X(24)} ${f.Y(0)}H${f.X(48.6)}" stroke="var(--ink)"/>` + `<path data-k="r" d="${l.R.map((v, t) => (t ? 'L' : 'M') + f.X(t + 25) + ' ' + f.Y(v)).join('')}" fill="none" stroke="var(--ink)" stroke-dasharray="5 4" opacity=".7"/><path data-k="n" d="${l.net.map((v, t) => (t ? 'L' : 'M') + f.X(t + 25) + ' ' + f.Y(v)).join('')}" fill="none" stroke="var(--hot)" stroke-width="2.5"/>` + l.net.map((v, t) => v < 0 ? `<circle cx="${f.X(t + 25)}" cy="${f.Y(v)}" r="4" fill="var(--hot)"/>` : '').join(''); }, 'Sales, stock and reorder level of one product over 24 weeks'), go = () => { draw(); const l = RUNS[how].log[i]; say.innerHTML = `<b>${esc(TOP[i].name)}</b> (${i + 1} of 50), £${fmt(TOP[i].price, 2)}. Forecast in the plan: ${fmt(F0[i])} a week. Delivered at once: <b>${pc(l.need ? 1 - l.miss / l.need : 1)}</b>${how === 'date' ? ' of the normal weeks' : ''}. Weeks with waiting customers: ${l.net.filter(v => v < 0).length}.`; }, bt = (t, d) => { const x = el(`<button type="button">${t}</button>`); x.onclick = () => { i = (i + d + 50) % 50; go(); }; return x; }; b.append(legend([['sales', 'var(--teal)'], ['stock', 'var(--hot)']])); b.append(say); controls(b, bt('Previous product', -1), bt('Next product', 1), seg('Plan', [['cut', 'As planned'], ['month', 'New plan each month'], ['date', 'Also dates for giants']], how, v => { how = v; go(); })); go(); },
    paper(b) { paperBox(b, 'p2', 350, 'My answer in two sentences…'); },
    rubric(b) { rubricBox(b, 'p2', ['The first two sentences answer the question of the owner: is £60,000 possible, and under which conditions?', `It gives the measured result, not the promise: with the cut alone, about ${pc(1 - OPT.fill)} of the goods are missing, not ${pc(1 - prom(OPT))}.`, `It compares with today: about ${pc(1 - NOW.fill)} missing with £87,000.`, 'The changes in the work are named, with a person and a start: a new plan every month, a date for giant orders.', 'It says that giant orders are no longer in the measure, and how much that is.', 'It shows what the cut saves and what it may cost, and which numbers are only assumed.', 'It does not say that the new formula is better than the old rule. The test could not show it.', 'It names something that was not tested, for example another year, or the reaction of the wholesalers.', 'There is no λ, no z and no σ on the page.', 'It ends with one or two clear decisions for Friday.']); } } }; }
