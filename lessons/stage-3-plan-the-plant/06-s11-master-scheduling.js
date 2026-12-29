/* S11: master scheduling. The furniture factory of S10 is invented and can be checked by hand. The experiment in Part 6 uses the weekly sales of 50 real products (data/s3-demand.js, source `ret`). */
{ const R = String.raw, { sum, mean } = Stat,
  plain = (x, d = 0) => fmt(x, d).replace(/,/g, '').replace('−', '-'), pc = (x, d = 0) => fmt(x * 100, d) + '%',
  tab = (h, rows) => `<div class="scroll"><table><thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,
  WK = [1, 2, 3, 4, 5, 6, 7, 8], F = [90, 90, 100, 100, 100, 100, 110, 110], O = [105, 80, 60, 40, 25, 10, 0, 0], START = 65, LOT = 200, SAFE = 20,
  /* The master schedule of one product. fence: inside these weeks only orders count */
  mps = (F, O, start, lot, safe, fence = 0) => { let p = start; const M = [], P = [], N = []; F.forEach((f, t) => { const d = t < fence ? O[t] : Math.max(f, O[t]); let m = 0; while (p + m - d < safe) m += lot; p += m - d; M.push(m); P.push(p); N.push(d); }); return { M, P, N }; },
  atp = (M, O, start) => { const A = M.map(() => 0), k = M.map((m, i) => i).filter(i => M[i] || i === 0); k.forEach((i, a) => { const j = k[a + 1] ?? M.length; A[i] = (i ? 0 : start) + M[i] - sum(O.slice(i, j)); }); return A; }, cumsum = a => a.map((_, i) => sum(a.slice(0, i + 1))),
  REC = mps(F, O, START, LOT, SAFE), ATP = atp(REC.M, O, START), CUM = cumsum(ATP),
  /* Ten orders: name, pieces, week, money per piece (thousand VND) */
  TEN = [['Hue Hotel', 20, 3, 850], ['Discount shop', 80, 4, 300], ['Café Moc', 25, 1, 750], ['Language school', 20, 5, 500], ['Architect Vu', 10, 6, 700], ['Web shop', 30, 2, 550], ['University', 120, 3, 550], ['Export office', 50, 4, 500], ['Bank branch', 20, 7, 450], ['Startup', 15, 2, 750]],
  fits = S => CUM.every((c, t) => sum(S.filter(j => j[2] <= t + 1).map(j => j[1])) <= c), money = S => sum(S.map(j => j[1] * j[3])) / 1000, greedy = L => { const S = []; L.forEach(j => { if (fits([...S, j])) S.push(j); }); return S; },
  G1 = greedy(TEN), G2 = greedy([...TEN].sort((a, b) => b[3] - a[3])), G3 = greedy([...TEN].sort((a, b) => b[1] * b[3] - a[1] * a[3])), BEST = (() => { let b = [], v = 0; for (let m = 0; m < 1024; m++) { const S = TEN.filter((_, i) => m >> i & 1); if (money(S) > v && fits(S)) { v = money(S); b = S; } } return b; })(),
  /* Rough-cut capacity: hours per piece in three departments */
  ART = ['Desk 120', 'Desk 160', 'Shelf', 'Cabinet'], DEP = ['Cutting', 'Assembly', 'Painting'], BH = [[.4, .6, .3, .6], [.9, 1.1, .4, 1.7], [.4, .5, .3, .7]], WD = [100, 150, 320, 90], CAP = [305, 570, 325],
  lots = r => WD.map((d, i) => WK.map(w => r[i] === 'w' ? d : (r[i] === 'o') === (w % 2 === 1) ? 2 * d : 0)), load = M => DEP.map((_, k) => WK.map((_, t) => sum(M.map((a, i) => BH[k][i] * a[t])))), LO = load(lots('oooo')), LG = load(lots('oouu')), LW = load(lots('wwww')),
  /* Plan again every week for one real product */
  roll = (y, freeze, N = 8, weeks = 10, from = 24) => { let f = y[0]; for (let t = 1; t < from; t++) f += .2 * (y[t] - f); const lot = Math.max(1, Math.round(3 * f)); let p = 2 * f + lot / 2, old = null; const out = []; for (let t = from; t < from + weeks; t++) { let q = p; const n = [], safe = 2 * f; for (let k = 0; k < N; k++) { let m = 0; if (old && k < freeze && k < N - 1) m = old[k + 1]; else while (q + m - f < safe) m += lot; q += m - f; n.push(m); } out.push({ n, ch: n.map((v, k) => old && k < N - 1 && v !== old[k + 1]), f, stock: p }); p += n[0] - y[t]; f += .2 * (y[t] - f); old = n; } return out; },
  NERV = [[0, 1.021, .957], [1, .759, .952], [2, .521, .937], [3, .243, .914], [4, 0, .89]], REAL = Real.products.find(p => p.name.replace(/\s+/g, ' ').startsWith('Lunch Bag Red')),
  NP = 'import numpy as np\n',
  DATA = R`forecast = [90, 90, 100, 100, 100, 100, 110, 110]
orders   = [105, 80, 60, 40, 25, 10, 0, 0]
`;
Lessons.s11 = { code: 'S11', title: 'Master scheduling', cpim: 4, lead: 'The plan for the year says 4,800 hours in May. That is not something you can tell the workshop on Monday, or a customer on the phone. The master schedule translates: which desk, how many, in which week. It is the point where the promises of sales meet the machines. In this lesson you build it, use it to say yes and no to customers, and learn why a plan that is always up to date can be a disaster.', strands: ['tech'],
  days: [['From hours to desks', ['split', 'levels', 'when', 'drill1'], 55, 'You will divide a month into weeks and articles, and decide on which level a company should plan.'],
    ['One table for one desk', ['record', 'eat', 'lots', 'drill2'], 65, 'You will fill the most important table of production planning, line by line, and program it.'],
    ['What can I promise?', ['promise', 'chain', 'phone', 'drill3'], 65, 'You will calculate how many desks are still free, and answer a customer in ten seconds.'],
    ['Ten customers, 180 desks', ['ten', 'greedy', 'model', 'drill4'], 65, 'You will choose between orders by rule, by hand and by a model, and see what a wrong rule costs.'],
    ['Does it fit into the workshop?', ['rough', 'rhythm', 'overload', 'drill5'], 65, 'You will turn the schedule into hours for each department and find a rhythm that fits.'],
    ['When may the plan change?', ['nervous', 'fence', 'test', 'drill6'], 70, 'You will measure how a plan trembles, and decide how much of it should be frozen.'],
    ['A schedule that people believe', ['honest', 'measure', 'talk', 'drill7'], 55, 'You will find out whether a schedule tells the truth, and defend it in a difficult conversation.']],
  sections: [
  /* ================= Part 1 ================= */
  { id: 'split', lens: 'sc', title: '4,800 hours of what?', html: R`
<p>In S10 the factory decided: 30 people from May on, so 4,800 hours a month. The plan was made in hours and for families, because nobody knows in January which desk will be sold in May. Now it is the end of April. The workshop asks: what do we make next week? (Everything in this lesson begins with the number of pieces that are really there. If the records are wrong, S4 comes first.)</p>
<p>The plan of S10 cannot answer this. It was made to hire people, and it has thrown away the desks on purpose. Now we must bring them back. Go down the stairs, one step at a time. May has about four weeks, so 1,200 hours a week. The plan for the families says 1,000 desks, 1,280 shelves and 360 cabinets for the month. There are two kinds of desks, 120 cm and 160 cm wide. In the last months 40% of the buyers took the small one.</p>
${tab(['Article', 'Per month', 'Per week', 'Hours per piece', 'Hours per week'], ART.map((a, i) => [a, fmt(WD[i] * 4), WD[i], fmt(sum(BH.map(r => r[i])), 1), fmt(WD[i] * sum(BH.map(r => r[i])))]).concat([['<b>Together</b>', '', '', '', `<b>${fmt(sum(WD.map((d, i) => d * sum(BH.map(r => r[i])))))}</b>`]]))}
<p>1,090 of 1,200 hours. The rest is for cleaning, repairs, and things that nobody has planned.</p>
<p>This list has a name: the [[master production schedule::How many pieces of which article are finished in which week. Short: MPS]]. Look at the rule that makes it honest: <b>the sum of the articles must be equal to the plan of the family</b>. 400 small and 600 large desks are 1,000 desks. If sales has a separate forecast for each article and the sum is 1,250, one of the two plans is wrong, and it is better to find out now than in the warehouse.</p>
<p>And one word about the difference between three things that are often mixed up. A <b>forecast</b> says what customers will probably want. An <b>order</b> says what one customer really wants. The <b>schedule</b> says what we will make. It may be equal to the forecast, but it does not have to be. It is a decision.</p>
<div data-ask="0"></div>` },
  { id: 'levels', lens: 'sc', title: 'Which things do you put on the list?', html: R`
<p>You have just written a list with four articles. It was easy, because the factory was simple. In a real one, the first question is what should stand on the list at all.</p>
<p>A desk comes in 6 tops, 4 kinds of legs and 5 colors. That is $6 \cdot 4 \cdot 5 = 120$ different desks. Do you want a schedule for each of them? With 250 desks a week, most of the 120 are sold twice a week or never. A forecast for such an article is worthless (T5: the relative error grows when the numbers get small). You could plan all 120, and a computer would not complain.</p>
<p>Look at the parts instead, for there are only $6 + 4 + 5 = 15$ different things. A forecast for "legs, black" is easy. So plan the 15 parts, and put the desk together when the customer has chosen. You know this idea from S1 as "assemble to order". The general rule is: <b>schedule at the level with the fewest different things.</b></p>
${tab(['Type of company', 'Few things are', 'The master schedule lists'], [['Makes to stock: toothpaste, simple shelves', 'the finished articles', 'finished articles'], ['Assembles to order: computers, desks with options', 'the modules in the middle', 'modules, plus a short plan for the final assembly'], ['Makes to order: machines, special furniture', 'the raw materials and the skills', 'customer orders and hours of the bottleneck']])}
<p>What do the three lines have in common? Imagine an hourglass, with many materials at the bottom and many variants at the top. The schedule sits at the narrow place. Whoever puts it at the top has 120 bad forecasts, while whoever finds the narrow place has 15 good ones.</p>
<p>For the rest of this lesson we stay with one article that is made to stock: the desk of 120 cm.</p>
<div data-ask="1"></div>` },
  { id: 'when', lens: 'sc', title: 'How far must it look?', html: R`
<p>A list for next week is not enough either. The workshop asks for a week, and the suppliers ask for months.</p>
<p>The steel for the legs needs 4 weeks to arrive. Making the legs takes 1 week, painting and assembling 1 more. So a desk that should be finished in week 7 begins today, with an order for steel. This longest chain is the [[cumulative lead time::The longest way from ordering the first material to the finished product]], here 6 weeks.</p>
<p>The schedule must look <b>at least</b> as far as this. If it ends in week 5, nobody orders steel for week 7, and in week 7 there is no steel. Most companies take some weeks more, so that lots can be planned completely. We use 8 weeks, to keep the tables small.</p>
<p>At the same time the far end should not be too detailed. For month 5, "250 desks a week" is enough. Everything that you write down in more detail than you know, you will have to erase.</p>
<div data-ask="2"></div>` },
  { id: 'drill1', lens: 'math', title: 'Practice: split and add', html: R`<div data-drills="0-4"></div>` },
  /* ================= Part 2 ================= */
  { id: 'record', lens: 'sc', title: 'Five lines', html: R`
<p>You know what to plan, on which level and how far. Now the work itself.</p>
<p>For each article there is one table. At the beginning there are ${START} small desks on the shelf. The machine for the legs has a long set-up, so desks are made in lots of ${LOT}. The stock should not fall below ${SAFE}.</p>
${tab(['Week', ...WK], [['Forecast', ...F], ['Orders', ...O], ['Schedule', ...REC.M.map(v => v ? `<b>${v}</b>` : '')], ['Stock at the end', ...REC.P]])}
<p>Forecast and orders are given. The other two lines you calculate, week by week, always with the bathtub from R1:</p>
$$\text{stock now} = \text{stock before} + \text{schedule} - \text{demand}$$
<p>In week 1 the demand is 105 (why 105 and not 90, you will see in a moment). Without a new lot, the stock would be $65 - 105 = -40$. This is below ${SAFE}, so a lot is needed, and the stock becomes $65 + 200 - 105 = 160$.</p>
<p>In week 2 the stock is $160 - 90 = 70$, which is fine, so there is no lot. In week 3 it would be $70 - 100 = -30$, which is too low, so there is a lot, and the stock becomes 170. And so it goes on. The rule is simple enough for a child: <b>if the stock would fall below the safety line, schedule a lot. If not, schedule nothing.</b></p>
<p>Change the lot and the safety line in the figure, and look at two things at the same time: how often the workshop has a set-up, and how high the shelf is.</p>
<div data-fig="record"></div>
<div data-ask="3"></div>` },
  { id: 'eat', lens: 'sc', title: 'The orders eat the forecast', html: R`
<p>Why was the demand of week 1 not 90, the forecast? This small question has caused more wrong plans than all difficult formulas of this lesson.</p>
<p>In week 2 the forecast is 90, and customers have already ordered 80. Is the demand $90 + 80 = 170$? It is tempting, because both numbers are real. But the forecast was a guess about what customers will order, and the 80 orders are a part of this guess that has come true. Only 10 more are still expected, so the demand is 90.</p>
<p>In week 1 the forecast is 90, and the orders are 105. The guess was too low, and 105 real desks must go out. So the demand is 105.</p>
<p>Both cases in one formula:</p>
$$\boxed{\;\text{demand}_t = \max(\text{forecast}_t, \text{orders}_t)\;}$$
<p>Test the edges. If there are no orders yet, the demand is the forecast. If there is no forecast, as for a special article, the demand is the orders. Both are what a sensible person would do.</p>
<p>This is called [[forecast consumption::Real orders replace the forecast step by step. What counts is the larger of the two]]. The further you look into the future, the fewer orders there are, and the more the forecast speaks. Next week, the orders know nearly everything.</p>
<p>For the very next days the maximum is too careful. On Wednesday afternoon, will 10 more customers come for this week? Probably not. So many companies draw a border, the <b>demand time fence</b>: before it, only orders count. After it, the maximum. With a border after week 2, the demand of week 2 would be 80, and ten more desks would be free.</p>
<div data-ask="4"></div>` },
  { id: 'lots', lens: 'math', title: 'What the lot does to the stock', html: R`
<p>Demand and stock are clear now, but we have not yet asked why the lot is 200. Look at the last line of the table: ${REC.P.join(', ')}. The stock jumps up with every lot and then falls, and the average is ${fmt(mean(REC.P), 0)}. With lots of 100 you would make desks nearly every week, and the average would be about ${fmt(mean(mps(F, O, START, 100, SAFE).P), 0)}. You know this from S5: larger lots mean fewer set-ups and more stock.</p>
<p>But there is something new. In S5 the demand was constant, and the best lot was an average over the year. Here each week is different, and the lot decides <b>in which week</b> the workshop has work. A lot of 200 desks is 340 hours of work in one week and nothing in the next. If all four articles have their lots in the same week, the workshop breaks down. This is the subject of Part 5. A schedule is not only about stock. It is also about rhythm.</p>
<div data-ask="5"></div>
<div data-run="0"></div>` },
  { id: 'drill2', lens: 'math', title: 'Practice: fill the table', html: R`<div data-drills="5-9"></div>` },
  /* ================= Part 3 ================= */
  { id: 'promise', lens: 'sc', title: 'The telephone rings', html: R`
<p>The workshop has its schedule. Now the same table must serve somebody else, and she has no time.</p>
<p>"I need 80 desks in week 2. Can you do it?" You look at the table. At the end of week 2 there will be 70 on the shelf. So no? Or perhaps yes, because 70 is what is left after the forecast, and the forecast is only a guess about people who have not called yet. This man has called.</p>
<p>So you need another number: how many desks are <b>not yet promised to anybody</b>? It has a name: [[available to promise::Desks that are in stock or in the schedule and not yet promised to a customer. Short: ATP]]. Only real orders count, no forecast.</p>
<p>In week 1 there are 65 from the shelf and 200 from the new lot, 265 together. They must last until the next lot comes, so for weeks 1 and 2. For these two weeks, $105 + 80 = 185$ are promised. So</p>
$$\text{ATP}_1 = 65 + 200 - (105 + 80) = ${ATP[0]}$$
<p>The next lot comes in week 3 and must last for weeks 3 and 4, so $200 - (60 + 40) = ${ATP[2]}$ are free. Do the same for the others:</p>
${tab(['Week', ...WK], [['Orders', ...O], ['Schedule', ...REC.M.map(v => v || '')], ['Available to promise', ...ATP.map((v, i) => REC.M[i] || !i ? `<b>${v}</b>` : '')], ['Together until this week', ...CUM]])}
<p>The rule: <b>lot minus all orders until the next lot.</b> In the first week, add what is on the shelf. The last line adds everything up: until week 4, ${CUM[3]} desks can still be promised.</p>
<p>The answer on the telephone: "Yes, 80 in week 2 is possible." After this call the number for week 1 is 0. Until week 3 nothing is left, and the next customer who wants one desk tomorrow gets a no.</p>
<div data-ask="6"></div>` },
  { id: 'chain', lens: 'math', title: 'When a later lot must help', html: R`
<p>In our table, each lot was enough for its own weeks. But sometimes the simple rule gives a negative number. Suppose that the orders for week 4 were 160 and not 40. Then $200 - (60 + 160) = -20$, so the lot of week 3 is not enough for its two weeks. But in week 1 there are ${ATP[0]} free desks, and 20 of them can be kept for week 4. So</p>
$$\text{ATP}_3 = 0 \qquad\qquad \text{ATP}_1 = 80 - 20 = 60$$
<p>In which direction may you look for help? A shortage takes from the <b>lots before it</b>, never from the lots after it. A desk that is made in week 5 cannot be sold in week 4. Always go through the table from the back to the front, and push a negative number to the lot before it. If it is still negative in week 1, you have already promised more than you can make. Then you need overtime, or an honest phone call.</p>
<p>The table tells you how many. It does not tell you which ones. And when a new order comes, which desks do you give? A customer wants 100 desks in week 4. Take them from the <b>latest</b> lot that is early enough: 100 from week 3. If you took 80 from week 1 and 20 from week 3, then nobody could buy a desk in the next two weeks, for no reason. Keep the early desks for people in a hurry.</p>
<div data-ask="7"></div>` },
  { id: 'phone', lens: 'sc', title: 'Yes, no, or something better', html: R`
<p>Play the salesperson now. Take the calls as they come, and promise what you can. After some calls, ask yourself which promise you regret.</p>
<div data-fig="promise"></div>
<p>"No" is almost never the only answer. The table shows you what else you can offer:</p>
<ul><li><b>Later</b>: "120 desks in week 2 are not possible. In week 3 they are."</li><li><b>In two parts</b>: "80 in week 2, 40 in week 3."</li><li><b>Something else</b>: "I have 160 cm on the shelf, for the same price."</li><li><b>With the workshop</b>: "Let me ask whether we can make a lot one week earlier." This is called capable-to-promise: you check not only the schedule, but also whether it can be changed.</li></ul>
<p>Now think of a company without the table. The salesman promises everything, because he wants the order. Then the desks are missing, and somebody calls the customer who shouts least. The table does not only prevent wrong promises. It also gives sales a number that they can use without asking anybody. Since the 1990s this calculation has moved into software that answers thousands of customers a day, and researchers have built optimization models for it. {{cba}} We build a small one in Part 4.</p>
<div data-ask="8"></div>
<div data-run="1"></div>` },
  { id: 'drill3', lens: 'math', title: 'Practice: available to promise', html: R`<div data-drills="10-14"></div>` },
  /* ================= Part 4 ================= */
  { id: 'ten', lens: 'sc', title: 'A Monday with ten letters', html: R`
<p>Your regret has a reason. On the telephone you decide about one customer without knowing the next one. What if you could see several of them at once?</p>
<p>On Monday ten new orders lie on the table. All of them want the small desk. Each one must be accepted or rejected as a whole, today.</p>
${tab(['Customer', 'Desks', 'Week', 'Profit per desk, thousand VND', 'Profit, million'], TEN.map(j => [j[0], j[1], j[2], j[3], fmt(j[1] * j[3] / 1000, 2)]))}
<p>Together ${sum(TEN.map(j => j[1]))} desks, for ${fmt(money(TEN), 1)} million VND. In total ${CUM[7]} desks are free, so where is the problem? The problem is the <b>time</b>. ${sum(TEN.filter(j => j[2] <= 4).map(j => j[1]))} of these desks are wanted until week 4, and until then only ${CUM[3]} are free. Until week 2 it is ${sum(TEN.filter(j => j[2] <= 2).map(j => j[1]))} desks, and ${CUM[1]} are free.</p>
<p>So the rule is: for each week $t$, all accepted orders until week $t$ must not be more than what is free until week $t$. Try it. Which ones do you take?</p>
<div data-fig="ten"></div>
<div data-ask="9"></div>` },
  { id: 'greedy', lens: 'sc', title: 'Three sensible rules', html: R`
<p>You have made your choice, but how good is it? In a company without a model, one of these rules decides, and each of them sounds fair:</p>
${tab(['Rule', 'Accepted', 'Desks', 'Profit, million'], [['First come, first served (in the order of the list)', G1], ['Highest profit per desk first', G2], ['Largest order first (total profit)', G3], ['<b>The best choice</b>', BEST]].map(([n, S]) => [n, S.map(j => j[0]).join(', '), sum(S.map(j => j[1])), fmt(money(S), 1)]))}
<p>Every rule takes orders one by one and leaves out what no longer fits. The best choice brings ${fmt((money(BEST) / money(G1) - 1) * 100, 0)}% more than "first come, first served". And it is not obvious at all. It rejects the web shop with 550 per desk, although it could be delivered, and says yes to the university with the same 550. Why? The university needs 120 desks until week 3. If the web shop gets 30, the university does not fit any more.</p>
<p>It is the van of R0 again: with whole orders, the best mix can leave out a good one in order to make place for a better combination. No list that is sorted by one number can see this. You also know the general reason from S10: good changes come in groups. To take the university, you must send the web shop away at the same time.</p>
<div data-ask="10"></div>` },
  { id: 'model', lens: 'math', title: 'Yes and no as a number', html: R`
<p>Write it as a model (R1). For each order $j$ there is one decision: $x_j = 1$ means yes, and $x_j = 0$ means no. The order is for $q_j$ desks with a profit $p_j$ per desk, and it is due in week $w_j$. $A_t$ is what is free until week $t$. Then the model is</p>
$$\max \sum_j p_j q_j x_j \qquad\text{with}\qquad \sum_{j:\, w_j \le t} q_j x_j \le A_t \quad (t = 1, \dots, 8), \qquad x_j \in \{0, 1\}$$
<p>Eight rows, ten decisions. With $2^{10} = 1{,}024$ possibilities a computer can also try all. With 100 orders it cannot, and the model still needs less than a second. How solvers deal with yes and no is the subject of R4.</p>
<p>In practice, companies collect the orders of some hours or of a day and decide about them together. This is called batch mode. {{cba}} It gives the model something to choose from. The price: the customer waits for his answer. Decide after each call, and the first ten small orders take the desks of the large customer who calls at 4 o'clock.</p>
<p>And a warning about the goal. "Profit per desk" does not know that the web shop buys every month, and the university once in ten years. If you reject a good customer three times because of the model, there is no fourth time. Put this into the numbers: a higher value for regular customers, or a rule "at most one no per quarter". The model does what the numbers say.</p>
<div data-ask="11"></div>
<div data-run="2"></div>
<div data-essay="0"></div>` },
  { id: 'drill4', lens: 'math', title: 'Practice: accept or reject', html: R`<div data-drills="15-18"></div>` },
  /* ================= Part 5 ================= */
  { id: 'rough', lens: 'sc', title: 'A quick look into the workshop', html: R`
<p>You can choose between orders now, and you can promise. But all promises so far had one silent condition: that the lots of 200 desks will really be made.</p>
<p>The schedule says 200 small desks in week 1, but nobody has asked the workshop yet. A complete plan for each machine takes a lot of work (S13). But a rough test is quick, and it finds the large errors. It is called [[rough-cut capacity planning::A quick check whether the most important departments have enough hours for the master schedule. Short: RCCP]].</p>
<p>How many hours does one piece need in each department? This table is the <b>bill of capacity</b>, the brother of the parts list:</p>
${tab(['Hours per piece', ...ART, 'Hours per week'], DEP.map((d, k) => [d, ...BH[k].map(v => fmt(v, 1)), CAP[k]]))}
<p>The load is the product of two tables, as in T12: hours per piece times pieces per week.</p>
$$L = B \cdot M \qquad (3 \times 8) = (3 \times 4) \cdot (4 \times 8)$$
<p>If every article is made every week, the load is ${DEP.map((d, k) => `${fmt(LW[k][0])} hours in ${d.toLowerCase()}`).join(', ').replace(/, ([^,]*)$/, ' and $1')}. All three departments are below their limit, so on average everything is fine.</p>
<div data-ask="12"></div>` },
  { id: 'rhythm', lens: 'sc', title: 'On average, nobody drowns', html: R`
<p>"On average" should warn you. The set-ups are long, and the workshop wants lots for two weeks. Let all four articles have their lot in the odd weeks:</p>
${tab(['Department', 'Week 1', 'Week 2', 'Week 3', 'Limit'], DEP.map((d, k) => [d, `<b>${fmt(LO[k][0])}</b>`, fmt(LO[k][1]), `<b>${fmt(LO[k][2])}</b>`, CAP[k]]))}
<p>In week 1 the assembly needs ${fmt(LO[1][0])} hours and has ${CAP[1]}. In week 2 it needs none. The average is ${fmt(LW[1][0])}, and everybody who looks only at the month says: "It fits." This is the most common way in which a schedule lies.</p>
<p>Now put the desks into the odd weeks, and shelves and cabinets into the even ones. Try other rhythms, too.</p>
<div data-fig="load"></div>
<p>There are 81 ways to choose between "every week", "odd" and "even" for four articles. Only three of them fit into all three departments. If you find a good rhythm, keep it for months. People know what comes, the material arrives on the right day, and the set-ups become routine. Toyota made this into a principle, with the name <i>heijunka</i>: level the mixture, and not only the amount. S13 comes back to it.</p>
<div data-ask="13"></div>
<div data-run="3"></div>` },
  { id: 'overload', lens: 'sc', title: 'What to do with a red week', html: R`
<p>A department is overloaded in week 5. What can you do? Go through this list from the top, because the first answers are cheap:</p>
<ol><li><b>Move a lot forward</b>, to week 4. It costs storage for one week. In S10 you calculated how early it pays.</li><li><b>Split a lot.</b> 100 in week 4 and 100 in week 5. It costs a set-up.</li><li><b>Overtime</b>, or people from another department who can do the work.</li><li><b>Give work to another workshop.</b></li><li><b>Move a lot backward</b>, to week 6. Only if nobody waits for it. Look at the available-to-promise first.</li><li><b>Tell the customer.</b> Today, not in week 5.</li></ol>
<p>What you must not do is the seventh possibility, the most popular one: leave it as it is and hope. An overloaded schedule is not ambitious. It is a list of promises, and you know already that some of them will be broken. You only do not know which ones. The workshop will choose, and it will choose the easy ones.</p>
<div data-ask="14"></div>` },
  { id: 'drill5', lens: 'math', title: 'Practice: hours in the departments', html: R`<div data-drills="19-23"></div>` },
  /* ================= Part 6 ================= */
  { id: 'nervous', lens: 'data', title: 'The plan that trembles', html: R`
<p>You have an honest schedule for eight weeks. And next Monday? The numbers have changed, and you may begin again. S10 said that a plan should be made again and again, with new information. Here you see the other side of this good advice.</p>
<p>The software can calculate a new schedule every night, with the newest numbers. Isn't this wonderful? Watch it. This is a real product, a lunch bag from the online shop. {{ret}} Every week the program makes a new plan for the next 8 weeks: forecast by smoothing (S6), lots for three weeks, a safety stock of two weeks. Each row is the plan of one week. Red: this number was different in the plan before.</p>
<div data-fig="replan"></div>
<p>The sales are not very wild. But the forecast moves a little every week, and a small change is enough to push a lot from week 5 to week 6. The next week it jumps back. Because the lot is large, each jump is a large message for the suppliers: "200 fewer in week 5. No, sorry, 200 more."</p>
<p>This has a name: [[schedule nervousness::Small changes in the data cause large and frequent changes in the plan]]. The poor supplier of steel legs gets these messages with an even larger swing, as you know from S9. After two months he stops reading them. And then the plan is worth nothing, although it is always up to date.</p>
<div data-ask="15"></div>` },
  { id: 'fence', lens: 'sc', title: 'Three zones', html: R`
<p>The answer is to decide <b>when</b> a plan may still change. S10 did it for months, and here are the zones for weeks:</p>
${tab(['Zone', 'Weeks', 'Who may change it', 'Why'], [['Frozen', '1 to 2', 'Only the managing director', 'The material is cut, the people are planned'], ['Slushy', '3 to 6', 'The planner, if material and hours are there', 'Steel is on the way. The amount is fixed, but desks of 120 and 160 can still be exchanged'], ['Free', 'from 7', 'The computer', 'Nothing has been ordered yet']])}
<p>The borders are called [[planning time fence::Before this week, the software may not change the schedule by itself. A person has to decide]]. They are not a matter of taste. The first border follows from the time that the last steps need, the second one from the cumulative lead time: 6 weeks in our case.</p>
<p>The zones do not say "no". They say who must say yes, and what it costs. A change in week 1 means overtime, a set-up in the middle of a lot, and a truck that leaves half empty. Perhaps the customer is worth it. But a person should decide this, with the price in front of him, and not a program at three o'clock in the morning.</p>
<div data-ask="16"></div>` },
  { id: 'test', lens: 'data', title: 'How much should be frozen?', html: R`
<p>Two weeks and six weeks came from the lead times. May you freeze more, to have peace? Freezing calms the plan, but a frozen plan cannot react. If the demand rises, the shelf is empty. How large is this price? Let us measure it with 50 real products over 28 weeks and a new plan every week, in which the first $f$ weeks are frozen. Guess the result for two frozen weeks: how much calmer is the plan, and how many customers wait?</p>
${tab(['Frozen weeks', 'Changed in the next 4 weeks, per week', 'Delivered at once'], NERV.map(([f, c, s]) => [f, pc(c), pc(s, 1)]))}
<p>Without freezing, the plan for the next four weeks is turned over <b>completely</b> every week. (102%: a lot that moves by one week counts twice, once where it disappears and once where it appears.) With two frozen weeks half of this is gone, and it costs two points of service. With four weeks nothing changes any more, and 11% of the pieces are missing at the right moment.</p>
<p>Our products have wild demand, so the price is high. Researchers have made such experiments with many kinds of companies. Sridharan and colleagues found that up to half of the planning horizon can be frozen with hardly any additional cost. {{srb}} But their demand was known exactly. Zhao and Lee added forecast errors. Then errors make everything worse, freezing more helped in their case, and a <b>longer</b> planning horizon could do harm: the far weeks consist only of wrong forecasts, and they shake the near ones. {{zle}}</p>
<p>The conclusion is not one number. It is a way to find your number: take your own demand of the last year, and play it with different borders, as you do in the program. And remember the cheaper cure from S7: some more safety stock swallows small changes before they reach the plan.</p>
<div data-ask="17"></div>
<div data-run="4"></div>` },
  { id: 'drill6', lens: 'math', title: 'Practice: fences and changes', html: R`<div data-drills="24-27"></div>` },
  /* ================= Part 7 ================= */
  { id: 'honest', lens: 'sc', title: 'A wish list or a schedule?', html: R`
<p>Imagine a schedule in which week 1 is overloaded by 60%, because everything that was not finished last week has moved there. Everybody knows that it is impossible. So the workshop has a second, secret list: what is really urgent. The people from sales have a third one. The software makes beautiful tables for nobody.</p>
<p>A schedule is only worth the trust that people have in it. To see whether it is honest, ask five questions:</p>
<ol><li>Is there anything in the past? A lot for last week that is not finished must be planned again, with a new date.</li><li>Is the load of every week below what the department has <b>really shown</b> in the last weeks? Not what it could do in theory.</li><li>Does the sum fit to the plan of the family?</li><li>Is the available-to-promise never negative?</li><li>Would the workshop bet money on it?</li></ol>
<p>If the answer to one question is no, repair the schedule before you use it. An honest schedule with fewer desks sells more than a beautiful one, because customers believe it.</p>
<div data-ask="18"></div>` },
  { id: 'measure', lens: 'data', title: 'One number for trust', html: R`
<p>The last question was "would the workshop bet money on it?" You can look at its bets of the past. Measure every week how much of the schedule was really made. Count, for each article, the smaller of plan and production, and divide by the plan:</p>
$$\text{attainment} = \frac{\sum_i \min(\text{plan}_i, \text{made}_i)}{\sum_i \text{plan}_i}$$
<p>Why the smaller one, and not simply the sum? Look at this week:</p>
${tab(['Article', 'Plan', 'Made', 'Counts'], [['Desk 120', 200, 120, 120], ['Desk 160', 300, 390, 300], ['Shelf', 640, 640, 640], ['<b>Together</b>', 1140, 1150, 1060]])}
<p>The workshop has made 1,150 pieces, 101% of the plan. Everybody claps. But 80 small desks are missing, and customers wait for them. 90 large ones lie in the warehouse that nobody has ordered. The honest number is $1060/1140 = 93\%$. More of the wrong thing does not repair less of the right one.</p>
<p>Above 95% the schedule is usually trusted, and people stop writing their own lists. Below 80% it is decoration. If the number is low, do not begin with the workshop. The usual reasons are an overloaded schedule, missing material, and too many changes in the frozen zone. All three are made in the office.</p>
<div data-ask="19"></div>
<div data-essay="1"></div>` },
  { id: 'talk', lens: 'sc', title: 'The best customer wants it tomorrow', html: R`
<p>It is Friday, 4 o'clock, and the head of sales stands in your office. The most important customer wants 60 desks in week 2, but the available-to-promise is 0. "Just put it in." What do you say?</p>
<p>Do not say "the system does not allow it", because the system does not decide anything. And do not say "yes, of course" either. A good answer has three parts: what it takes, what it breaks, and a choice. "It is possible. Then the lot of 160 cm moves by one week, and two other customers get their desks later: here are the names. It costs one set-up and Saturday work, about 18 million. Or he gets 30 on Wednesday from the stock for the web shop, and 30 in week 3. Which one do you want to sign?"</p>
<p>Now it is a decision and no longer a fight. And notice how much you had to know for these four sentences: the stock, the orders, the hours of the departments, the cost of overtime. This is what the master scheduler does all day. He is the translator between a customer and a machine.</p>
<p>This is also a summary of the whole lesson. Each part has given you one piece of these four sentences.</p>
<div data-essay="2"></div>` },
  { id: 'drill7', lens: 'math', title: 'Practice: a schedule on trial', html: R`<div data-drills="28-31"></div>` }],
  mine: [[R`Explain it`, R`Explain to a new salesperson why there are 70 desks on the shelf at the end of week 2 and she can still sell 80. Which of the two numbers is a guess, and which one is a promise?`], [R`Use it`, R`Make a schedule for your own next four weeks with one line for what you expect, one for what you have promised, and one for your free hours. How much is still "available to promise"? Which weeks do you freeze?`], [R`Doubt it`, R`A factory reports 101% of its plan and has many angry customers. Name three questions about the table behind the 101%, and say what you would measure in its place.`]],
  asks: [
    { q: 'Sales plans 420 small and 660 large desks for the month. The family plan of S&OP says 1,000. What should happen?', opts: [['Somebody must decide which number is right, before the schedule is made', 'Either the article forecasts are too high, or the plan for people and stock is too low.'], ['The schedule uses 1,080, because it is more exact', 'Nobody has planned people for 80 more desks.'], ['The schedule uses the mean, 1,040', 'Then both plans are wrong.']] },
    { q: 'A bicycle company offers 5 frames, 8 colors, 3 saddles and 4 kinds of wheels. How many fewer things must it plan, if it schedules modules and not finished bicycles?', num: 460, tol: .5, hint: '$5 \\cdot 8 \\cdot 3 \\cdot 4$ against $5 + 8 + 3 + 4$', why: '480 bicycles against 20 modules: 460 fewer.' },
    { q: 'Buying takes 5 weeks, making parts 2, assembling 1. Some small parts can be bought in 3 weeks. How many weeks must the schedule look ahead at least?', num: 8, tol: .01, hint: 'The longest chain counts.', why: '$5 + 2 + 1 = 8$. The short lead time of the small parts does not help.' },
    { q: 'In week 4 the stock before is 170, the forecast 100 and the orders 40. Why is no lot scheduled?', opts: [['$170 - 100 = 70$ is still above 20', 'The rule asks only whether the stock would fall below the safety line.'], ['Because there was a lot in week 3', 'If the demand were 160, there would be another one in week 4.'], ['Because only 40 are ordered', 'The forecast of 100 counts here, because it is larger.']] },
    { q: 'Forecast 120, orders 70. What is the demand for the schedule, outside the demand time fence?', num: 120, tol: .01, hint: 'The larger one.', why: '70 of the expected 120 have already come. 50 are still expected.' },
    { q: 'What changes most when the lot size grows from 100 to 300?', opts: [['The work comes in larger jumps, with empty weeks between them', 'And the average stock grows.'], ['The demand becomes larger', 'The demand does not know the lot size.'], ['The safety stock becomes larger', 'It depends on the errors of the forecast.']] },
    { q: 'Lot of 200 in week 5. Orders: 25 in week 5, 10 in week 6, 0 in week 7, and a new lot in week 7. How many are available to promise in week 5?', num: 165, tol: .01, hint: 'Only the weeks before the next lot.', why: '$200 - 25 - 10 = 165$.' },
    { q: 'The simple rule gives 90, −30, 120 for three lots. What are the right numbers?', opts: [['60, 0, 120', 'The missing 30 are taken from the lot before.'], ['90, 0, 90', 'A later lot cannot help an earlier week.'], ['90, −30, 120', 'A negative number is a broken promise. It must be repaired.']] },
    { q: 'A customer wants 100 desks in week 4. Free until week 2: 80, until week 4: 180. From which lots do you take them?', opts: [['100 from the lot of week 3', 'So the 80 early ones stay free for urgent customers.'], ['80 from week 1 and 20 from week 3', 'It works, but then you must send away everybody who needs a desk soon.'], ['100 from the lot of week 5', 'It comes too late.']] },
    { q: 'Until week 2, 80 desks are free. How many desks do the customers want until week 2 in the list?', num: 70, tol: .01, hint: 'Café Moc, web shop and startup.', why: '$25 + 30 + 15 = 70$. These three would fit. But they take desks away from week 3.' },
    { q: 'Why does the best choice reject the web shop?', opts: [['Its 30 desks would push out the university with 120 desks', 'The profit per desk is the same, but four times as many desks.'], ['Its profit per desk is too low', 'It is 550, the same as the university.'], ['It wants its desks too late', 'It wants them in week 2.']] },
    { q: 'What does the row for week 5 in the model say?', opts: [['All accepted orders that are due until week 5 fit into what is free until week 5', 'This includes the orders of weeks 1 to 4.'], ['All orders of week 5 fit into the lot of week 5', 'Then earlier orders would be forgotten.'], ['At most 5 orders are accepted', 'The number of orders does not matter.']] },
    { q: 'One desk of 160 cm needs 0.6 hours of cutting, a shelf 0.3. How many hours of cutting do 150 desks and 320 shelves need?', num: 186, tol: .01, hint: 'A dot product.', why: '$0.6 \\cdot 150 + 0.3 \\cdot 320 = 90 + 96 = 186$.' },
    { q: 'A department needs 600 hours in week 1 and 200 in week 2. It has 420 a week. What do you say about "the average is 400, so it fits"?', opts: [['180 hours are missing in week 1, whatever the average says', 'Hours cannot be stored. Only products can.'], ['It is right', 'The free hours of week 2 come too late.'], ['It is right, with a little goodwill', 'Goodwill does not make 180 hours.']] },
    { q: 'Which answer to an overloaded week is usually the cheapest?', opts: [['Make a part of it one week earlier', 'If there is free time and material.'], ['Overtime', 'It costs 50% more per hour.'], ['Do nothing', 'It costs customers.']] },
    { q: 'Why are the changes in the plan so large, although the forecast moves only a little?', opts: [['A lot moves as a whole: 0 or 200, nothing in between', 'A small push over the safety line moves the whole lot by a week.'], ['Because the program has a mistake', 'It does exactly what the rule says.'], ['Because the safety stock is too large', 'More safety stock makes the plan calmer.']] },
    { q: 'What decides where the planning time fence lies?', opts: [['The time that has passed since something real was started or ordered', 'Inside it, a change costs material, hours or trust.'], ['The day of the week', 'It moves with the calendar.'], ['The wish of the largest customer', 'He may ask for an exception. That is what the zones are for.']] },
    { q: 'What do you win and lose with more frozen weeks?', opts: [['A calmer plan, but more empty shelves', 'The table shows both.'], ['A calmer plan, for nothing', 'With wild demand it costs service.'], ['Better service', 'The plan reacts later.']] },
    { q: 'A department has made between 480 and 520 hours of work in each of the last eight weeks. In theory it has 640. What do you put into the schedule?', opts: [['About 500', 'What it has shown. The rest goes into repairs, illness and set-ups.'], ['640, as a motivation', 'Then 140 hours of promises are broken every week.'], ['400, to be safe', 'Then 100 hours of work are not sold.']] },
    { q: 'Plan: 100 A and 200 B. Made: 130 A and 150 B. What is the attainment in percent? One decimal.', num: 250 / 3, tol: .06, hint: 'Count 100 for A and 150 for B.', why: '$(100 + 150)/300 = 83.3\\%$. The 30 additional A do not count.' }],
  essays: [
    { q: 'You must tell the discount shop that you cannot deliver its 80 desks in week 4. Write to the customer, 60 to 110 words. Be honest, offer an alternative with a date, and make it easy for him to say yes. (Until week 5, 165 more desks become free.)', min: 34, answer: R`<p>Dear Ms. Pham, thank you for your order of 80 desks. I would like to give you a date that you can rely on. In week 4 all our desks are already promised to other customers. Your 80 desks will be ready in week 5, on Tuesday.</p><p>If you need some of them for the opening, I can keep 20 desks of 160 cm for you in week 4, at the price of the small ones.</p><p>Shall I reserve week 5 for you? I can hold the desks until Friday.</p>`, points: ['The bad news comes early and clearly.', 'You gave a date that the schedule really allows.', 'You offered at least one alternative.', 'You ended with one simple question and a limit for the answer.', 'You did not blame "the system".'] },
    { q: 'The production manager is proud: "101% this week!" The attainment was 93%. Explain the difference to him in 50 to 100 words, without taking away his pride.', min: 28, answer: R`<p>1,150 pieces in a week is a strong result, thank you. The team is fast.</p><p>There is one thing I would like to look at together. 80 small desks are missing, and three customers wait for them. At the same time we have 90 large desks more than we need. So for our customers, the week was 93%.</p><p>What was the reason that the small ones stopped? If it was the legs, then it is my job to have them here on time. If we get the right mixture, the same speed gives us 100%.</p>`, points: ['You named the good part first and meant it.', 'You explained the 93% with desks and customers, not with a formula.', 'You asked for the reason and did not assume one.', 'You offered to do your part.'] },
    { q: 'Friday, 4 o\'clock: the head of sales wants 60 more desks in week 2 for the best customer. Nothing is free. Write what you say, 80 to 140 words. Offer two possible ways with their price, and say who decides and until when.', min: 42, answer: R`<p>I understand why he is important. There are two ways.</p><p>Way 1: we make a lot of small desks one week earlier. Then the large desks of the school in Hue come one week later, in week 4. We need one more set-up and Saturday work in the assembly, together about 18 million VND. I would call the school myself.</p><p>Way 2: he gets 30 desks on Wednesday, which I take from the stock for the web shop, and 30 in week 3. This costs us only a second truck, about 2 million, and the web shop shows "available in 5 days".</p><p>Week 2 is in the frozen zone, so Ms. Hoa has to sign. If she tells me until 6 o'clock, both ways are possible. On Monday only the second one. Which one would your customer prefer?</p>`, points: ['You did not say "impossible" and not "no problem".', 'Both ways have a price and somebody who has to wait.', 'You named who decides and until when.', 'You ended with a question that he can answer.'] }],
  runs: [
    { task: 'Program the table for one article. Complete the demand (the larger of forecast and orders) and the condition for a new lot.', start: DATA + R`
def schedule(forecast, orders, stock, lot, safe):
    plan, end = [], []
    for f, o in zip(forecast, orders):
        demand = 
        make = 0
        while                         :      # would the stock fall below the safety line?
            make += lot
        stock = stock + make - demand
        plan.append(make)
        end.append(stock)
    return plan, end

plan, end = schedule(forecast, orders, stock=65, lot=200, safe=20)
print("schedule:", plan)
print("stock:   ", end)
for lot in [50, 100, 200, 400]:
    p, e = schedule(forecast, orders, 65, lot, 20)
    print(f"lot {lot:3}: {sum(x > 0 for x in p)} set-ups, average stock {sum(e) / 8:.0f}")`, check: R`
assert plan == [200, 0, 200, 0, 200, 0, 200, 0], "Schedule a lot as long as stock + make - demand is below safe."
assert end == [160, 70, 170, 70, 170, 70, 160, 50], "The demand is max(f, o)."
assert schedule([10], [500], 0, 100, 0)[0] == [500], "If one lot is not enough, schedule several. That is why it is 'while' and not 'if'."`, hint: '<code>max(f, o)</code> and <code>stock + make - demand < safe</code>', answer: DATA + R`
def schedule(forecast, orders, stock, lot, safe):
    plan, end = [], []
    for f, o in zip(forecast, orders):
        demand = max(f, o)
        make = 0
        while stock + make - demand < safe:      # would the stock fall below the safety line?
            make += lot
        stock = stock + make - demand
        plan.append(make)
        end.append(stock)
    return plan, end

plan, end = schedule(forecast, orders, stock=65, lot=200, safe=20)
print("schedule:", plan)
print("stock:   ", end)
for lot in [50, 100, 200, 400]:
    p, e = schedule(forecast, orders, 65, lot, 20)
    print(f"lot {lot:3}: {sum(x > 0 for x in p)} set-ups, average stock {sum(e) / 8:.0f}")`, done: 'Every ERP system contains these ten lines. The last table is S5 again: fewer set-ups, more stock.' },
    { task: 'Available to promise. For each lot: the lot minus all orders until the next lot, in week 1 also plus the stock. Then go from the back to the front and push negative numbers to the lot before. Complete both lines.', start: R`
def atp(plan, orders, stock):
    n = len(plan)
    starts = [t for t in range(n) if plan[t] > 0 or t == 0]
    free = [0] * n
    for t, following in zip(starts, starts[1:] + [n]):
        free[t] = 
        if t == 0:
            free[t] += stock
    for t, before in zip(starts[:0:-1], starts[-2::-1]):      # from the back
        if free[t] < 0:
            free[before] += 
            free[t] = 0
    return free

plan = [200, 0, 200, 0, 200, 0, 200, 0]
print(atp(plan, [105, 80, 60, 40, 25, 10, 0, 0], 65))
print(atp(plan, [105, 80, 60, 160, 25, 10, 0, 0], 65), " with 160 orders in week 4")`, check: R`
assert atp(plan, [105, 80, 60, 40, 25, 10, 0, 0], 65) == [80, 0, 100, 0, 165, 0, 200, 0], "plan[t] minus the sum of orders[t:following]"
assert atp(plan, [105, 80, 60, 160, 25, 10, 0, 0], 65) == [60, 0, 0, 0, 165, 0, 200, 0], "A negative number is added to the lot before it: free[before] += free[t]"
assert atp([100, 100, 100], [0, 0, 250], 0) == [50, 0, 0], "A large shortage must run through several lots: 100, 100, 100 with 250 orders in week 3 gives 50, 0, 0."`, hint: '<code>plan[t] - sum(orders[t:following])</code> and <code>free[t]</code>', answer: R`
def atp(plan, orders, stock):
    n = len(plan)
    starts = [t for t in range(n) if plan[t] > 0 or t == 0]
    free = [0] * n
    for t, following in zip(starts, starts[1:] + [n]):
        free[t] = plan[t] - sum(orders[t:following])
        if t == 0:
            free[t] += stock
    for t, before in zip(starts[:0:-1], starts[-2::-1]):      # from the back
        if free[t] < 0:
            free[before] += free[t]
            free[t] = 0
    return free

plan = [200, 0, 200, 0, 200, 0, 200, 0]
print(atp(plan, [105, 80, 60, 40, 25, 10, 0, 0], 65))
print(atp(plan, [105, 80, 60, 160, 25, 10, 0, 0], 65), " with 160 orders in week 4")`, done: 'This function answers the telephone. Online shops call it a thousand times a second.' },
    { files: 1, task: 'Ten letters, one model. Write the rule for each week: the accepted orders that are due until week <code>t</code> must fit into what is free until then. Then add a rule: the web shop is a good customer and must get a yes. What does it cost?', start: 'from model import Model, total\n' + R`
orders = {"Hue Hotel": (20, 3, 850), "Discount shop": (80, 4, 300), "Cafe Moc": (25, 1, 750),
          "Language school": (20, 5, 500), "Architect Vu": (10, 6, 700), "Web shop": (30, 2, 550),
          "University": (120, 3, 550), "Export office": (50, 4, 500), "Bank branch": (20, 7, 450),
          "Startup": (15, 2, 750)}                        # desks, week, profit per desk
free = {1: 80, 2: 80, 3: 180, 4: 180, 5: 345, 6: 345, 7: 545, 8: 545}

def decide(must=()):
    m = Model("ten orders")
    x = m.vars("yes", orders, high=1, whole=True)
    for t in free:
        m.add(total(q * x[j] for j, (q, w, p) in orders.items() if        ) <= free[t], f"week {t}")
    for j in must:
        m.add(x[j] == 1)
    m.max(total(p * q * x[j] for j, (q, w, p) in orders.items()))
    m.solve()
    return m.value / 1000, [j for j in orders if x[j].value > 0.5]

print(decide())
print(decide(must=["Web shop"]))`, check: R`
v, yes = decide()
assert abs(v - 139) < 1e-6, "The best profit is 139 million. Which orders count for week t? All with w <= t."
assert "Web shop" in decide(must=["Web shop"])[1]`, hint: '<code>if w <= t</code>', answer: 'from model import Model, total\n' + R`
orders = {"Hue Hotel": (20, 3, 850), "Discount shop": (80, 4, 300), "Cafe Moc": (25, 1, 750),
          "Language school": (20, 5, 500), "Architect Vu": (10, 6, 700), "Web shop": (30, 2, 550),
          "University": (120, 3, 550), "Export office": (50, 4, 500), "Bank branch": (20, 7, 450),
          "Startup": (15, 2, 750)}                        # desks, week, profit per desk
free = {1: 80, 2: 80, 3: 180, 4: 180, 5: 345, 6: 345, 7: 545, 8: 545}

def decide(must=()):
    m = Model("ten orders")
    x = m.vars("yes", orders, high=1, whole=True)
    for t in free:
        m.add(total(q * x[j] for j, (q, w, p) in orders.items() if w <= t) <= free[t], f"week {t}")
    for j in must:
        m.add(x[j] == 1)
    m.max(total(p * q * x[j] for j, (q, w, p) in orders.items()))
    m.solve()
    return m.value / 1000, [j for j in orders if x[j].value > 0.5]

print(decide())
print(decide(must=["Web shop"]))`, done: 'Now you can say what loyalty costs in this week, in million VND. Whether it is worth it is a question for a person.' },
    { files: 1, task: 'Which rhythm fits? Calculate the load of all departments with one matrix product, for all 81 rhythms. A rhythm fits if no department is above its limit in any week.', start: 'import itertools\nimport numpy as np\n' + R`
#              desk120 desk160 shelf cabinet      hours per piece
B = np.array([[ 0.4,    0.6,   0.3,   0.6],     # cutting
              [ 0.9,    1.1,   0.4,   1.7],     # assembly
              [ 0.4,    0.5,   0.3,   0.7]])    # painting
limit  = np.array([[305], [570], [325]])
weekly = np.array([100, 150, 320, 90])
RHYTHM = {"every week": [1, 1], "odd": [2, 0], "even": [0, 2]}       # two weeks repeat

fitting = 0
for choice in itertools.product(RHYTHM, repeat=4):
    pieces = np.array([w * np.array(RHYTHM[c]) for w, c in zip(weekly, choice)])     # 4 articles x 2 weeks
    load =                                # 3 departments x 2 weeks
    if                            :
        fitting += 1
        print(choice)
        print(load.round(0))
print(fitting, "of 81 fit")`, check: R`
assert load.shape == (3, 2), "B @ pieces has 3 rows and 2 columns."
assert fitting == 3, "Three rhythms fit. Use (load <= limit).all()"`, hint: '<code>B @ pieces</code> and <code>(load <= limit).all()</code>', answer: 'import itertools\nimport numpy as np\n' + R`
#              desk120 desk160 shelf cabinet      hours per piece
B = np.array([[ 0.4,    0.6,   0.3,   0.6],     # cutting
              [ 0.9,    1.1,   0.4,   1.7],     # assembly
              [ 0.4,    0.5,   0.3,   0.7]])    # painting
limit  = np.array([[305], [570], [325]])
weekly = np.array([100, 150, 320, 90])
RHYTHM = {"every week": [1, 1], "odd": [2, 0], "even": [0, 2]}       # two weeks repeat

fitting = 0
for choice in itertools.product(RHYTHM, repeat=4):
    pieces = np.array([w * np.array(RHYTHM[c]) for w, c in zip(weekly, choice)])     # 4 articles x 2 weeks
    load = B @ pieces                     # 3 departments x 2 weeks
    if (load <= limit).all():
        fitting += 1
        print(choice)
        print(load.round(0))
print(fitting, "of 81 fit")`, done: 'Every week, or desks in one week and the rest in the other. All other 78 rhythms look fine on average and fail in some week.' },
    { files: 1, task: 'The experiment with 50 real products. In each week a new plan for 12 weeks is made. Weeks before the fence take over the old plan, moved by one week. Complete the condition and the old number.', start: 'import numpy as np\nimport pandas as pd\n' + R`
weekly = pd.read_csv("weekly.csv")
prices = pd.read_csv("prices.csv").set_index("code")["price"]
W = weekly.pivot_table(index="code", columns="week", values="units", aggfunc="sum", fill_value=0)
best = (W.loc[:, 1:24].sum(axis=1) * prices).sort_values(ascending=False).index[:50]
Y = W.loc[best].to_numpy(float)

def test(freeze, N=12):
    changed = planned = missing = demand = 0
    for y in Y:
        f = y[0]
        for t in range(1, 20):
            f += 0.2 * (y[t] - f)
        lot = max(1, round(3 * f))
        stock, old = 2 * f + lot / 2, None
        for t in range(20, 48):
            plan, s = [], stock
            for k in range(N):
                make = 0
                if old is not None and k < N - 1 and          :
                    make = 
                else:
                    while s + make - f < 2 * f:
                        make += lot
                s += make - f
                plan.append(make)
            if old is not None:
                changed += sum(abs(plan[k] - old[k + 1]) for k in range(4))
                planned += sum(old[1:5])
            old = plan
            stock += plan[0]
            missing += max(0, y[t] - max(stock, 0))
            demand += y[t]
            stock -= y[t]
            f = max(f + 0.2 * (y[t] - f), 0.5)
    return changed / planned, 1 - missing / demand

print("frozen  changed  delivered")
for freeze in range(6):
    c, s = test(freeze)
    print(f"{freeze:6} {c:8.0%} {s:10.1%}")`, check: R`
assert abs(test(0)[0] - 1.021) < 0.01, "Without a fence about 102% change."
assert abs(test(2)[0] - 0.521) < 0.01, "With 2 frozen weeks about 52% change. Week k of the new plan was week k + 1 of the old one."
assert test(4)[0] == 0`, hint: '<code>k < freeze</code>, and <code>old[k + 1]</code>', answer: 'import numpy as np\nimport pandas as pd\n' + R`
weekly = pd.read_csv("weekly.csv")
prices = pd.read_csv("prices.csv").set_index("code")["price"]
W = weekly.pivot_table(index="code", columns="week", values="units", aggfunc="sum", fill_value=0)
best = (W.loc[:, 1:24].sum(axis=1) * prices).sort_values(ascending=False).index[:50]
Y = W.loc[best].to_numpy(float)

def test(freeze, N=12):
    changed = planned = missing = demand = 0
    for y in Y:
        f = y[0]
        for t in range(1, 20):
            f += 0.2 * (y[t] - f)
        lot = max(1, round(3 * f))
        stock, old = 2 * f + lot / 2, None
        for t in range(20, 48):
            plan, s = [], stock
            for k in range(N):
                make = 0
                if old is not None and k < N - 1 and k < freeze:
                    make = old[k + 1]
                else:
                    while s + make - f < 2 * f:
                        make += lot
                s += make - f
                plan.append(make)
            if old is not None:
                changed += sum(abs(plan[k] - old[k + 1]) for k in range(4))
                planned += sum(old[1:5])
            old = plan
            stock += plan[0]
            missing += max(0, y[t] - max(stock, 0))
            demand += y[t]
            stock -= y[t]
            f = max(f + 0.2 * (y[t] - f), 0.5)
    return changed / planned, 1 - missing / demand

print("frozen  changed  delivered")
for freeze in range(6):
    c, s = test(freeze)
    print(f"{freeze:6} {c:8.0%} {s:10.1%}")`, done: 'This is how you find a fence: with your own data and two numbers for each choice. Change the safety stock from 2 to 3 weeks (in two places) and look at both columns.' }],
  drills: [
    /* Part 1: 0-4 */
    { s: 'From the family to the article', make: r => { const n = r.int(4, 40) * 100, p = r.int(4, 16) * 5, w = r.pick([4, 5]); return { q: `The family plan is ${fmt(n)} pieces a month. ${p}% are article A. The month has ${w} weeks. How many pieces of A per week?`, num: n * p / 100 / w, tol: .01, hint: 'First the share, then the weeks.', steps: [`$${plain(p / 100, 2)} \\cdot ${n} = ${plain(n * p / 100)}$`, `$${plain(n * p / 100)}/${w} = ${plain(n * p / 100 / w, (n * p / 100 / w) % 1 ? 1 : 0)}$`] }; } },
    { s: 'Does the sum fit?', make: r => { const a = [r.int(10, 60) * 10, r.int(10, 60) * 10, r.int(10, 60) * 10], t = sum(a), p = t + r.int(-15, 15) * 10; return { q: `Article forecasts: ${a.join(', ')}. The family plan says ${p}. By what factor must you multiply all article forecasts, so that the sum fits? Three decimals.`, num: p / t, tol: .0006, hint: 'Plan divided by the sum.', steps: [`Sum: ${t}`, `$${p}/${t} = ${plain(p / t, 3)}$`] }; } },
    { s: 'Variants or modules', make: r => { const a = [r.int(2, 9), r.int(2, 9), r.int(2, 9)], k = r.int(0, 1); return { q: `A chair has ${a[0]} seats, ${a[1]} legs and ${a[2]} fabrics to choose from. How many ${k ? 'different chairs are there' : 'modules must be planned'}?`, num: k ? a[0] * a[1] * a[2] : sum(a), tol: .01, hint: k ? 'Multiply.' : 'Add.', steps: [k ? `$${a.join(' \\cdot ')} = ${a[0] * a[1] * a[2]}$` : `$${a.join(' + ')} = ${sum(a)}$`] }; } },
    { s: 'The longest chain', make: r => { const a = [r.int(1, 9), r.int(1, 4)], b = [r.int(1, 9), r.int(1, 4)], c = r.int(1, 3); return { q: `The top: buying ${a[0]} weeks, making ${a[1]}. The legs: buying ${b[0]} weeks, making ${b[1]}. Then assembly for ${c} ${c > 1 ? 'weeks' : 'week'}. What is the cumulative lead time in weeks?`, num: Math.max(sum(a), sum(b)) + c, tol: .01, hint: 'The longer branch, plus the assembly.', steps: [`Top ${sum(a)}, legs ${sum(b)}`, `$${Math.max(sum(a), sum(b))} + ${c} = ${Math.max(sum(a), sum(b)) + c}$`] }; } },
    { s: 'Hours of a schedule', make: r => { const h = [r.int(5, 30) / 10, r.int(5, 30) / 10, r.int(5, 30) / 10], x = [r.int(2, 30) * 10, r.int(2, 30) * 10, r.int(2, 30) * 10]; return { q: `A week has ${x.join(', ')} pieces of three articles with ${h.map(v => plain(v, 1)).join(', ')} hours each. How many hours together?`, num: sum(h.map((v, i) => v * x[i])), tol: .06, hint: 'A dot product.', steps: [`$${h.map((v, i) => `${plain(v, 1)} \\cdot ${x[i]}`).join(' + ')} = ${plain(sum(h.map((v, i) => v * x[i])), 1)}$`] }; } },
    /* Part 2: 5-9 */
    { s: 'What is the demand?', make: r => { const f = r.int(2, 30) * 10, o = r.int(1, 40) * 5, k = r.int(0, 2); return { q: `Forecast ${f}, orders ${o}. The week lies ${k ? '<b>behind</b> the demand time fence (further in the future)' : '<b>before</b> the demand time fence (very soon)'}. Which demand counts for the schedule?`, num: k ? Math.max(f, o) : o, tol: .01, hint: k ? 'The larger one.' : 'Only orders.', steps: [k ? `$\\max(${f}, ${o}) = ${Math.max(f, o)}$` : `Only the orders: ${o}`] }; } },
    { s: 'One week of the table', make: r => { const s = r.int(0, 25) * 10, f = r.int(5, 25) * 10, o = r.int(2, 28) * 10, l = r.pick([100, 150, 200, 300]), z = r.int(0, 5) * 10, d = Math.max(f, o); let m = 0; while (s + m - d < z) m += l; return { q: `Stock before ${s}, forecast ${f}, orders ${o}, lot ${l}, safety line ${z}. What is the stock at the end of the week?`, num: s + m - d, tol: .01, hint: 'Is a lot necessary? Perhaps more than one?', steps: [`Demand ${d}: $${s} - ${d} = ${plain(s - d)}$`, m ? `Below ${z}, so schedule ${m}: $${plain(s - d)} + ${m} = ${s + m - d}$` : `Not below ${z}, so no lot: ${s - d}`] }; } },
    { s: 'In which week is the first lot?', make: r => { const f = r.int(3, 12) * 10, s = f * r.int(1, 5) + r.int(0, f - 1), z = r.int(0, 3) * 10; let p = s, t = 0; do { t++; p -= f; } while (p >= z); return { q: `The stock is ${s}, the demand ${f} in every week, the safety line ${z}. In which week do you need the first lot?`, num: t, tol: .01, hint: 'When would the stock fall below the line?', steps: [`$${s} - ${t - 1} \\cdot ${f} = ${s - (t - 1) * f}$ is still fine`, `After week ${t} it would be ${plain(s - t * f)}. So week ${t}`] }; } },
    { s: 'How many lots in eight weeks?', make: r => { const f = r.int(4, 15) * 10, l = r.pick([100, 150, 200, 250, 300, 400]), s = r.int(0, 20) * 10, z = r.int(0, 4) * 10, n = Math.max(0, Math.ceil((8 * f + z - s) / l - 1e-9)); return { q: `Demand ${f} a week for 8 weeks. Stock now ${s}, safety line ${z}, lot ${l}. How many lots are needed in the 8 weeks?`, num: n, tol: .01, hint: 'All demand plus the safety line, minus the stock.', steps: [`$8 \\cdot ${f} + ${z} - ${s} = ${8 * f + z - s}$`, `$${8 * f + z - s}/${l} = ${plain((8 * f + z - s) / l, 2)}$, round up: ${n}`] }; } },
    { s: 'What is still expected?', make: r => { const f = r.int(5, 40) * 10, o = r.int(1, 50) * 8; return { q: `Forecast ${f}, orders so far ${o}. How many more desks does the schedule still expect for this week?`, num: Math.max(0, f - o), tol: .01, hint: 'The orders eat the forecast.', steps: [o >= f ? 'The orders are already larger than the forecast: 0' : `$${f} - ${o} = ${f - o}$`] }; } },
    /* Part 3: 10-14 */
    { s: 'Free desks in the first week', make: r => { const s = r.int(0, 15) * 10, l = r.pick([100, 150, 200, 300]), o = [r.int(2, 12) * 10, r.int(1, 9) * 10, r.int(0, 5) * 10], k = r.int(2, 3), v = s + l - sum(o.slice(0, k)); return { q: `Stock ${s}, a lot of ${l} in week 1. Orders ${o.join(', ')} in weeks 1, 2, 3. The next lot comes in week ${k + 1}. How many desks are available to promise in week 1? (Negative means: too much is promised.)`, num: v, tol: .01, hint: `Orders of weeks 1 to ${k}.`, steps: [`$${s} + ${l} - (${o.slice(0, k).join(' + ')}) = ${plain(v)}$`] }; } },
    { s: 'Push the shortage back', make: r => { const a = r.int(5, 20) * 10, b = -r.int(1, 12) * 5, c = r.int(0, 20) * 10, k = r.int(0, 1); return { q: `The simple rule gives ${a}, ${plain(b)}, ${c} for three lots. How many desks are really available to promise in ${k ? 'all three lots together' : 'the first lot'}? (If the result is negative, too much is promised.)`, num: k ? a + b + c : a + b, tol: .01, hint: 'The second lot takes from the first one.', steps: [`First lot: $${a} - ${-b} = ${plain(a + b)}$, second 0, third ${c}`, k ? `Together ${plain(a + b + c)}` : `${plain(a + b)}`] }; } },
    { s: 'The earliest week', make: r => { const a = [r.int(0, 8) * 10, 0, r.int(2, 12) * 10, 0, r.int(5, 20) * 10, 0], c = cumsum(a), q = r.int(1, Math.floor(c[5] / 10)) * 10, w = c.findIndex(v => v >= q) + 1; return { q: `Available to promise in weeks 1 to 6: ${a.join(', ')}. A customer wants ${q} desks. Which week is the earliest possible?`, num: w, tol: .01, hint: 'Add up from the left.', steps: [`Together: ${c.join(', ')}`, `${q} are reached in week ${w}`] }; } },
    { s: 'How many can he get at once?', make: r => { const a = [r.int(1, 9) * 10, 0, r.int(1, 12) * 10, 0, r.int(5, 20) * 10], w = r.int(1, 5), q = r.int(5, 40) * 10, c = cumsum(a)[w - 1]; return { q: `Available to promise in weeks 1 to 5: ${a.join(', ')}. A customer wants ${q} desks in week ${w}. How many can you promise for this week?`, num: Math.min(q, c), tol: .01, hint: 'What is free until this week, but not more than he wants.', steps: [`Free until week ${w}: ${c}`, `$\\min(${q}, ${c}) = ${Math.min(q, c)}$`] }; } },
    { s: 'What is left for people in a hurry?', make: r => { const a = r.int(4, 15) * 10, b = r.int(4, 15) * 10, q = r.int(3, Math.floor((a + b) / 10)) * 10, left = a - Math.max(0, q - b); return { q: `The lot of week 1 has ${a} free desks, the lot of week 3 has ${b}. A customer orders ${q} for week 4. You take them from the latest possible lot first. How many free desks does the lot of week 1 still have?`, num: left, tol: .01, hint: 'First from week 3, and only the rest from week 1.', steps: [`From week 3: ${Math.min(q, b)}, from week 1: ${Math.max(0, q - b)}`, `$${a} - ${Math.max(0, q - b)} = ${left}$`] }; } },
    /* Part 4: 15-18 */
    { s: 'Two orders or one?', make: r => { const c = r.int(8, 20) * 10, a = r.int(5, 14) * 10, b = r.int(2, 8) * 10, d = r.int(2, 8) * 10, p = [r.int(4, 9) * 100, r.int(4, 9) * 100, r.int(4, 9) * 100], q = [a, b, d]; let v = 0; for (let m = 0; m < 8; m++) { const i = [0, 1, 2].filter(k => m >> k & 1); if (sum(i.map(k => q[k])) <= c) v = Math.max(v, sum(i.map(k => q[k] * p[k]))); } return { q: `${c} desks are free. Three orders for the same week: ${q.map((x, k) => `${x} desks at ${p[k]}`).join(', ')} profit each. Orders are accepted as a whole. What is the largest possible profit?`, num: v, tol: .5, hint: 'Three orders: test the combinations.', steps: [`Values: ${q.map((x, k) => plain(x * p[k])).join(', ')}`, `Best combination that fits into ${c}: ${plain(v)}`] }; } },
    { s: 'Does it fit in every week?', make: r => { const c = [r.int(2, 8) * 10]; c.push(c[0] + r.int(2, 8) * 10); c.push(c[1] + r.int(2, 8) * 10); const q = [r.int(1, 8) * 10, r.int(1, 9) * 10, r.int(1, 9) * 10], u = cumsum(q), gap = Math.max(0, ...u.map((v, i) => v - c[i])); return { q: `Free until week 1, 2, 3: ${c.join(', ')}. Accepted orders due in week 1, 2, 3: ${q.join(', ')}. By how many desks is the worst week overbooked? (0, if everything fits.)`, num: gap, tol: .01, hint: 'Add up the orders and compare week by week.', steps: [`Orders until week 1, 2, 3: ${u.join(', ')}`, `Differences: ${u.map((v, i) => plain(v - c[i])).join(', ')}. The worst: ${gap}`] }; } },
    { s: 'What does the wrong rule cost?', make: r => { const b = r.int(50, 200), a = Math.round(b * r.int(70, 97) / 100); return { q: `"First come, first served" brings ${a} million, the best choice ${b}. By how many percent could the profit rise? One decimal.`, num: (b / a - 1) * 100, tol: .06, hint: 'Compare with what you have now.', steps: [`$${b}/${a} - 1 = ${plain((b / a - 1) * 100, 1)}\\%$`] }; } },
    { s: 'The price of a no', make: r => { const q = r.int(1, 12) * 10, p = r.int(3, 9) * 100, k = r.int(10, 60), y = r.int(20, 200); return { q: `You reject an order of ${q} desks with ${p} thousand VND profit each. With a chance of ${k}% the customer leaves forever. He is worth ${y} million VND a year, and you count one year. What does the no cost you, in million VND? One decimal.`, num: q * p / 1000 + k * y / 100, tol: .06, hint: 'Lost profit plus expected loss of the customer.', steps: [`$${q} \\cdot ${p}/1000 = ${plain(q * p / 1000, 1)}$`, `$+ ${plain(k / 100, 2)} \\cdot ${y} = ${plain(q * p / 1000 + k * y / 100, 1)}$`.replace('$+', `$${plain(q * p / 1000, 1)} +`)] }; } },
    /* Part 5: 19-23 */
    { s: 'Load of one department', make: r => { const h = [r.int(2, 18) / 10, r.int(2, 18) / 10, r.int(2, 18) / 10], x = [r.int(1, 30) * 10, r.int(1, 30) * 10, r.int(1, 30) * 10], u = sum(h.map((v, i) => v * x[i])), c = Math.round(u / 10 * r.int(80, 125) / 100) * 10; return { q: `Painting needs ${h.map(v => plain(v, 1)).join(', ')} hours for one piece of A, B, C. The week has ${x.join(', ')} pieces and ${c} hours. What is the load in percent? One decimal.`, num: u / c * 100, tol: .06, hint: 'Needed hours divided by available hours.', steps: [`Needed: ${plain(u, 1)} h`, `$${plain(u, 1)}/${c} = ${plain(u / c * 100, 1)}\\%$`] }; } },
    { s: 'Average and peak', make: r => { const a = Array.from({ length: 4 }, () => r.int(10, 80) * 10), c = r.int(30, 60) * 10, over = sum(a.map(v => Math.max(0, v - c))); return { q: `Load of four weeks: ${a.join(', ')} hours. Limit: ${c}. How many hours lie above the limit, in total?`, num: over, tol: .01, hint: 'Only the weeks above the limit count.', steps: [`Above: ${a.map(v => Math.max(0, v - c)).join(', ')}`, `Together ${over}. (The average is ${plain(mean(a), 1)}.)`] }; } },
    { s: 'How many pieces must move?', make: r => { const h = r.int(3, 20) / 10, c = r.int(20, 60) * 10, o = r.int(5, 60) * 2; return { q: `A department has ${c} hours and needs ${c + o}. You move an article with ${plain(h, 1)} hours per piece to the week before. How many pieces at least?`, num: Math.ceil(o / h - 1e-9), tol: .01, hint: 'Missing hours divided by hours per piece, rounded up.', steps: [`$${o}/${plain(h, 1)} = ${plain(o / h, 2)}$`, `Round up: ${Math.ceil(o / h - 1e-9)}`] }; } },
    { s: 'Two weeks in one', make: r => { const w = r.int(4, 30) * 10, h = r.int(4, 20) / 10, b = r.int(5, 40) * 10; return { q: `An article is made every second week, with ${w} pieces per week on average and ${plain(h, 1)} hours each. The other articles need ${b} hours in every week. How many hours are needed in the week with the lot?`, num: 2 * w * h + b, tol: .06, hint: 'The lot is for two weeks.', steps: [`$2 \\cdot ${w} \\cdot ${plain(h, 1)} + ${b} = ${plain(2 * w * h + b, 1)}$`] }; } },
    { s: 'Early lot or overtime?', make: r => { const n = r.int(2, 20) * 10, h = r.int(5, 25) / 10, o = r.int(30, 60), s = r.int(8, 40), a = n * h * o, b = n * s; return { q: `${n} pieces with ${plain(h, 1)} hours are too much in week 5. Overtime costs ${o} more per hour. Making them in week 4 costs ${s} per piece for storage. How much does the cheaper way cost?`, num: Math.min(a, b), tol: .06, hint: 'Calculate both.', steps: [`Overtime: $${n} \\cdot ${plain(h, 1)} \\cdot ${o} = ${plain(a)}$`, `Earlier: $${n} \\cdot ${s} = ${b}$. Cheaper: ${plain(Math.min(a, b))}`] }; } },
    /* Part 6: 24-27 */
    { s: 'How much has changed?', make: r => { const L = r.pick([50, 100, 200]), a = Array.from({ length: 5 }, () => r.int(0, 1) * L), b = a.map(v => r.int(0, 3) ? v : L - v); if (!sum(a)) a[1] = L; if (a.every((v, i) => v === b[i])) { const i = r.int(0, 4); b[i] = L - b[i]; } const c = sum(a.map((v, i) => Math.abs(v - b[i]))); return { q: `Last week the plan for five weeks was ${a.join(', ')}. Today it is ${b.join(', ')} for the same weeks. How many percent of the old plan have changed? (Sum of the differences, divided by the sum of the old plan.)`, num: c / sum(a) * 100, tol: .06, hint: 'A lot that moves counts twice.', steps: [`Differences: ${a.map((v, i) => Math.abs(v - b[i])).join(', ')}`, `$${c}/${sum(a)} = ${plain(c / sum(a) * 100, 1)}\\%$`] }; } },
    { s: 'In which zone?', make: r => { const f = r.int(1, 3), c = f + r.int(2, 6), t = r.int(5, 40), d = r.int(0, 10), w = d + t % 1; return { q: `Weeks 1 to ${f} are frozen (zone 1), weeks ${f + 1} to ${c} are slushy (zone 2), later weeks are free (zone 3). Today is the beginning of calendar week ${t}, which is week 1. In which zone lies calendar week ${t + d}? Write 1, 2 or 3.`, num: d + 1 <= f ? 1 : d + 1 <= c ? 2 : 3, tol: .01, hint: `Calendar week ${t + d} is week ${d + 1}.`, steps: [`Week ${d + 1}`, `Zone ${d + 1 <= f ? 1 : d + 1 <= c ? 2 : 3}`] }; } },
    { s: 'The price of calm', make: r => { const s0 = r.int(930, 985) / 10, s1 = s0 - r.int(5, 60) / 10, v = r.int(5, 60) * 10; return { q: `Without a fence ${plain(s0, 1)}% are delivered at once, with a fence ${plain(s1, 1)}%. The demand is worth ${v} million VND a month. How many million VND more are delivered late every month? Two decimals.`, num: (s0 - s1) * v / 100, tol: .006, hint: 'Difference of the percentages times the demand.', steps: [`$(${plain(s0, 1)} - ${plain(s1, 1)})\\% \\cdot ${v} = ${plain((s0 - s1) * v / 100, 2)}$`] }; } },
    { s: 'Is the change worth it?', make: r => { const g = r.int(5, 80), s = r.int(3, 25), o = r.int(2, 40), l = r.int(0, 30); return { q: `An urgent order brings ${g} million VND profit. In the frozen zone it costs a set-up (${s}), overtime (${o}) and a discount for another customer who waits (${l}). How much is left, in million VND? (Can be negative.)`, num: g - s - o - l, tol: .01, hint: 'Subtract all three.', steps: [`$${g} - ${s} - ${o} - ${l} = ${plain(g - s - o - l)}$`] }; } },
    /* Part 7: 28-31 */
    { s: 'Attainment', make: r => { const p = [r.int(5, 30) * 10, r.int(5, 30) * 10, r.int(5, 30) * 10], m = p.map(v => Math.round(v * r.int(60, 125) / 100)), c = sum(p.map((v, i) => Math.min(v, m[i]))); return { q: `Plan: ${p.join(', ')}. Made: ${m.join(', ')}. What is the attainment in percent? One decimal.`, num: c / sum(p) * 100, tol: .06, hint: 'For each article the smaller number.', steps: [`Counts: ${p.map((v, i) => Math.min(v, m[i])).join(', ')}, together ${c}`, `$${c}/${sum(p)} = ${plain(c / sum(p) * 100, 1)}\\%$`] }; } },
    { s: 'Demonstrated capacity', make: r => { const a = Array.from({ length: 5 }, () => r.int(38, 60) * 10), t = r.int(62, 80) * 10; return { q: `A department has ${t} hours on paper. In the last five weeks it has finished ${a.join(', ')} hours of work. How many hours too many would you plan per week, if you used the number on paper and not the average?`, num: t - mean(a), tol: .06, hint: 'Paper minus average.', steps: [`Average: ${plain(mean(a), 1)}`, `$${t} - ${plain(mean(a), 1)} = ${plain(t - mean(a), 1)}$`] }; } },
    { s: 'The old work first', make: r => { const c = r.int(30, 70) * 10, b = r.int(2, 25) * 10, n = r.int(20, 65) * 10; return { q: `${b} hours of work are left from last week. The department has ${c} hours, and ${n} hours of new work are planned. How many hours are too much? (0, if it fits.)`, num: Math.max(0, b + n - c), tol: .01, hint: 'The old work also needs hours.', steps: [`$${b} + ${n} - ${c} = ${plain(b + n - c)}$`, `${Math.max(0, b + n - c)}`] }; } },
    { s: 'How many promises were kept?', make: r => { const n = r.int(20, 90), l = r.int(1, 15), e = r.int(0, 12); return { q: `${n} orders were due last month. ${l} came late, ${e} were delivered on the day but with a part missing. What percentage was delivered on time and complete? One decimal.`, num: (n - l - e) / n * 100, tol: .06, hint: 'Both kinds of errors count.', steps: [`$${n} - ${l} - ${e} = ${n - l - e}$`, `$${n - l - e}/${n} = ${plain((n - l - e) / n * 100, 1)}\\%$`] }; } }],
  quiz: [
    { q: 'What is the difference between a forecast and a master schedule?', opts: [['The forecast is an expectation, the schedule is a decision', 'You may decide to make more or less than you expect to sell.'], ['The forecast is in money, the schedule in pieces', 'Both can be in pieces.'], ['There is none', 'Then nobody would have to think about stock and capacity.']] },
    { q: 'At which level should a company schedule?', opts: [['Where there are the fewest different things', 'The narrow place of the hourglass.'], ['Always the finished articles', 'With 120 variants this gives 120 bad forecasts.'], ['Always the raw materials', 'This is right for special machines, not for toothpaste.']] },
    { q: 'Stock 90, forecast 60, orders 75, lot 100, safety line 20. What is the stock at the end of the week?', num: 115, tol: .01, hint: 'The demand is 75. $90 - 75 = 15$.', why: '15 is below 20, so a lot: $15 + 100 = 115$.' },
    { q: 'Why do you take the maximum of forecast and orders, and not the sum?', opts: [['The orders are a part of the forecast that has come true', 'Adding them would count the same customers twice.'], ['The sum would be too difficult', 'It would only be wrong.'], ['Because the stock would become negative', 'It has nothing to do with the stock.']] },
    { q: 'Lot 150, orders until the next lot 40 and 30. How many are available to promise?', num: 80, tol: .01, hint: 'Lot minus promised desks.', why: '$150 - 70 = 80$. The forecast does not count.' },
    { q: 'From which lot do you take the desks for a new order?', opts: [['From the latest one that is early enough', 'So early desks stay free for urgent customers.'], ['From the first one that has free desks', 'Then nobody can buy anything in the next weeks.'], ['From the largest one', 'The size does not matter.']] },
    { q: 'Why can "highest profit per desk first" be a bad rule?', opts: [['A small good order can push out a large one that is nearly as good', 'Whole orders must be combined, as in the van of R0.'], ['Profit is not important', 'It is the goal here.'], ['Because customers must be served in order', 'This is another rule, with its own losses.']] },
    { q: 'What does rough-cut capacity planning find out?', opts: [['Whether the important departments have enough hours in every week', 'Quickly, and before anybody promises anything.'], ['Which order runs on which machine at 9 o\'clock', 'This is the detailed schedule.'], ['How much the schedule costs', 'It counts hours.']] },
    { q: 'The average load is 85%. Is everything fine?', opts: [['Not necessarily: one week can have 170% and the next 0%', 'Hours cannot be stored.'], ['Yes, 15% are free', 'Look at each week.'], ['No, it must be 100%', 'S17 showed what happens near 100%.']] },
    { q: 'What is schedule nervousness?', opts: [['Small changes in the data cause large changes in the plan', 'Because lots move as a whole.'], ['Workers who are afraid of the plan', 'They may become it.'], ['A plan with too little safety stock', 'This can be one of the reasons.']] },
    { q: 'What does a frozen zone mean?', opts: [['Changes there need the decision of a person who knows the price', 'It is not a ban.'], ['Nothing may ever change there', 'If a machine burns, it will change.'], ['The products are cooled', 'Only in the food industry.']] },
    { q: 'The plan was 100 A and 100 B, and 140 A and 80 B were made. What is the attainment in percent?', num: 90, tol: .06, hint: '100 and 80 count.', why: '$180/200 = 90\\%$, although 220 pieces were made.' },
    { q: 'What is the first sign of a dishonest schedule?', opts: [['Unfinished lots with a date in the past', 'Then every other number is wrong as well.'], ['Lots of different sizes', 'This is normal.'], ['A load of 80%', 'This is healthy.']] }],
  handoff: ['s12', 'The schedule says: 200 small desks in week 3. But a desk is made of a top, four legs and sixteen screws, and the steel for the legs needs four weeks. S12 calculates backwards from the finished desk to the first screw, for every part and every week.'],
  figs: {
    record(b) { figure(b, 'The table of the small desk', 'Change the lot, the safety line or the stock, and watch the schedule.'); let l = LOT, s = SAFE, p = START; const o = el('<div class="scroll"></div>'), say = el('<p class="say" role="status"></p>'), go = () => { const q = mps(F, O, p, l, s); o.innerHTML = `<table class="tight"><thead><tr><th>Week</th>${WK.map(w => `<th class="n">${w}</th>`).join('')}</tr></thead><tbody>${[['Demand', q.N], ['Lots', q.M], ['Stock', q.P]].map(([n, a], k) => `<tr><td>${n}</td>${a.map(v => `<td class="n">${k === 1 ? v ? `<b style="color:var(--teal)">${v}</b>` : '' : v}</td>`).join('')}</tr>`).join('')}</tbody></table>`; draw(q); say.innerHTML = `<b>${q.M.filter(v => v).length} weeks</b> with a set-up. Average stock at the end of the week: <b>${fmt(mean(q.P))}</b>.`; }; b.append(o); let cur = mps(F, O, p, l, s); const d = plot(b, 170, w => { const f = frame(w, 170, [.5, 8.5, WK, 'week'], [0, 420, [0, 200, 400], 'stock'], 40), bw = (f.X(2) - f.X(1)) * .6; return f.grid + cur.P.map((v, i) => `<rect data-k="b${i}" x="${f.X(i + 1) - bw / 2}" width="${bw}" y="${f.Y(Math.min(420, v))}" height="${Math.max(0, f.Y(0) - f.Y(Math.min(420, Math.max(0, v))))}" fill="var(--teal)" opacity=".6" rx="2"/>`).join('') + `<line x1="${f.X(.5)}" x2="${f.X(8.5)}" y1="${f.Y(s)}" y2="${f.Y(s)}" stroke="var(--hot)" stroke-dasharray="5 4"/>`; }, 'Stock at the end of each week'), draw = q => { cur = q; d(); }; b.append(say); controls(b, range('Lot', { min: 50, max: 400, step: 50, value: l }, v => { l = v; go(); }), range('Safety line', { min: 0, max: 100, step: 10, value: s }, v => { s = v; go(); }), range('Stock today', { min: 0, max: 200, step: 5, value: p }, v => { p = v; go(); })); go(); },
    promise(b) { figure(b, 'The telephone', 'A customer calls. How many desks does he want, and when?'); let q = 60, w = 2, A = [...ATP], log = []; const o = el('<div class="scroll"></div>'), say = el('<p class="say" role="status"></p>'), row = el('<div class="row"></div>'), yes = el('<button type="button" class="go">Promise it</button>'), back = el('<button type="button">Start again</button>'), go = () => { const C = cumsum(A), c = C[w - 1], e = C.findIndex(v => v >= q) + 1; o.innerHTML = `<table class="tight"><thead><tr><th>Week</th>${WK.map(v => `<th class="n">${v}</th>`).join('')}</tr></thead><tbody><tr><td>Free</td>${A.map((v, i) => `<td class="n">${REC.M[i] || !i ? `<b>${v}</b>` : ''}</td>`).join('')}</tr><tr><td>Until here</td>${C.map((v, i) => `<td class="n"${i === w - 1 ? ' style="background:var(--okb)"' : ''}>${v}</td>`).join('')}</tr></tbody></table>`; yes.disabled = q > c; say.innerHTML = q <= c ? `<b>Yes.</b> Until week ${w}, ${c} desks are free.` : `<b>Not in week ${w}.</b> ${c ? `${c} are free until then. ` : ''}${e ? `All ${q} are possible in week ${e}.` : `Even in week 8 only ${C[7]} are free.`}${c && e ? ` Or ${c} in week ${w} and ${q - c} in week ${C.findIndex(v => v >= q) + 1}.` : ''}`; if (log.length) say.innerHTML += `<br><span class="soft">Promised so far: ${log.join(', ')}.</span>`; }; yes.onclick = () => { let r = q; for (let t = w - 1; t >= 0 && r; t--) { const x = Math.min(r, A[t]); A[t] -= x; r -= x; } log.push(`${q} in week ${w}`); go(); }; back.onclick = () => { A = [...ATP]; log = []; go(); }; row.append(yes, back); b.append(o, say); controls(b, range('Desks', { min: 10, max: 300, step: 10, value: q }, v => { q = v; go(); }), range('Week', { min: 1, max: 8, value: w }, v => { w = v; go(); })); b.append(row); go(); },
    ten(b) { figure(b, 'Yes or no?', 'Click an order to accept it. The bars show what is promised until each week.'); const on = new Set(), list = el('<div class="row" style="flex-wrap:wrap;gap:6px"></div>'), o = el('<div style="margin-top:14px"></div>'), say = el('<p class="say" role="status"></p>'), go = () => { const S = TEN.filter(j => on.has(j[0])), C = [2, 4, 6, 8].map(t => [t, sum(S.filter(j => j[2] <= t).map(j => j[1])), CUM[t - 1]]), bad = C.filter(c => c[1] > c[2]); $$('button', list).forEach(q => q.setAttribute('aria-pressed', on.has(q.dataset.n))); $$('button', list).forEach(q => { q.style.outline = on.has(q.dataset.n) ? '2px solid var(--teal)' : ''; q.style.opacity = on.has(q.dataset.n) ? 1 : .62; }); flow(o, C.map(([t, u, c]) => hbars([[`Until week ${t}`, u, u > c ? 'hot' : 'teal', 'w' + t]], 545) + `<p class="soft" style="margin:-4px 0 8px;font-size:13px">free: ${c}</p>`).join('')); const v = money(S); say.innerHTML = bad.length ? `Too much until week ${bad[0][0]}: ${bad[0][1]} promised, ${bad[0][2]} free.` : `<b>${fmt(v, 1)}</b> million VND profit. ${v > 138.9 ? 'This is the best choice of all 1,024.' : S.length ? `The best choice brings ${fmt(money(BEST), 1)}.` : ''}`; }; TEN.forEach(j => { const q = el(`<button type="button" data-n="${j[0]}" style="padding:7px 12px;min-height:40px;font-size:14px;text-align:left">${j[0]}: ${j[1]} in week ${j[2]}, ${j[3]}</button>`); q.onclick = () => { on.has(j[0]) ? on.delete(j[0]) : on.add(j[0]); go(); }; list.append(q); }); b.append(list, o, say); go(); },
    load(b) { figure(b, 'Find a rhythm', 'Choose for each article: a lot every week, or a double lot in the odd or even weeks. Dashed: the limit.'); const r = ['o', 'o', 'o', 'o'], say = el('<p class="say" role="status"></p>'), C = ['var(--navy)', 'var(--teal)', 'var(--blue)', 'var(--soft)'], hosts = DEP.map(() => el('<div></div>')), draws = []; hosts.forEach((h, k) => { b.append(h); draws.push(plot(h, 150, w => { const f = frame(w, 150, [.5, 4.5, [1, 2, 3, 4], 'week'], [0, CAP[k] * 2.1, [0, CAP[k]], DEP[k] + ', hours'], 44), M = lots(r), bw = (f.X(2) - f.X(1)) * .55; let g = f.grid; for (let t = 0; t < 4; t++) { let y = 0; const u = sum(M.map((a, i) => BH[k][i] * a[t])); M.forEach((a, i) => { const h2 = BH[k][i] * a[t]; if (!h2) return; g += `<rect data-k="r${t}${i}" x="${f.X(t + 1) - bw / 2}" width="${bw}" y="${f.Y(y + h2)}" height="${f.Y(y) - f.Y(y + h2)}" fill="${C[i]}" opacity=".75"/>`; y += h2; }); if (u > CAP[k] + 1e-9) g += `<text x="${f.X(t + 1)}" y="${f.Y(u) - 5}" text-anchor="middle" fill="var(--hot)" font-size="13" font-weight="700">${fmt(u)}</text>`; } return g + `<line x1="${f.X(.5)}" x2="${f.X(4.5)}" y1="${f.Y(CAP[k])}" y2="${f.Y(CAP[k])}" stroke="var(--hot)" stroke-dasharray="5 4" stroke-width="2"/>`; }, 'Load of ' + DEP[k] + ' in four weeks', true)); }); const go = () => { draws.forEach(d => d()); const L = load(lots(r)), bad = DEP.filter((_, k) => Math.max(...L[k]) > CAP[k] + 1e-9); say.innerHTML = bad.length ? `Overloaded: <b>${bad.join(', ')}</b>.` : `<b>It fits.</b> ${r.every(v => v === 'w') ? 'But all four set-ups are needed in every week.' : 'And each article needs only one set-up in two weeks.'}`; }; b.append(legend(ART.map((a, i) => [a, C[i]])), say); controls(b, ...ART.map((a, i) => { const d = el(`<div><p style="margin:0 0 4px;font-size:14px">${a}</p></div>`); d.append(seg(a, [['w', 'Every week'], ['o', 'Odd'], ['u', 'Even']], r[i], v => { r[i] = v; go(); })); return d; })); go(); },
    replan(b) { figure(b, 'A new plan every week', 'Lunch bag, real sales. Each row is a plan for the next 8 weeks. Red: changed since last week. Gray: frozen.'); let z = 0; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 330, w => { const Rr = roll(REAL.weeks, z), n = 17, cw = (w - 8) / n, h = 28; return Rr.map((q, i) => q.n.map((v, k) => `<g><rect x="${(4 + (i + k) * cw + 1).toFixed(1)}" y="${22 + i * h}" width="${(cw - 2).toFixed(1)}" height="${h - 3}" rx="3" fill="var(--${q.ch[k] ? 'nob' : k < z ? 'lift' : 'bg'})" stroke="var(--line)"/>${v ? `<circle cx="${(4 + (i + k + .5) * cw).toFixed(1)}" cy="${22 + i * h + (h - 3) / 2}" r="${Math.min(8, cw * .32) * Math.min(1.25, Math.sqrt(v / Rr[0].n.find(x => x)))}" fill="var(--${q.ch[k] ? 'hot' : 'teal'})"/>` : ''}</g>`).join('')).join('') + Array.from({ length: n }, (_, i) => i % 2 ? '' : `<text x="${4 + (i + .5) * cw}" y="14" text-anchor="middle" fill="var(--soft)" font-size="11">${25 + i}</text>`).join(''); }, 'Plans of ten weeks below each other, changed lots in red', true), go = () => { draw(); const Rr = roll(REAL.weeks, z), c = sum(Rr.map(q => q.ch.filter(Boolean).length)); say.innerHTML = `<b>${c}</b> changed numbers in ten weeks. Each dot is a lot. The numbers above are the calendar weeks.`; }; b.append(say); controls(b, range('Frozen weeks', { min: 0, max: 6, value: 0 }, v => { z = v; go(); })); go(); } } }; }
