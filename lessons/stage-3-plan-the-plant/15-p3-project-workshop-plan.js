/* Project of stage 3: a twelve-week plan for a sewing workshop, by hand, with a solver, and then against what really came. Data: data/s3-demand.js (what customers wanted), data/r1-model-layer.js (model.py), data/p3-workshop.js (the workshop, workshop.py, the plans of the solver).
   Real: the eight bags and their weekly sales. Invented: Mrs. Moss, Mr. Hale, the workshop, its hours, costs, stocks and materials, the software for £6,000, and that 1,800 bags of week 40 were promised in advance. */
{ const R = String.raw, { sum, mean } = Stat, S = Shop, C = S.case(37), NEED = S.need(C), F = S.fore(C), FALL = sum(F), PL = S.plans,
  gbp = (x, d = 0) => '£' + fmt(x, d), pc = (x, d = 0) => fmt(x * 100, d) + '%', plain = (x, d = 0) => fmt(x, d).replace(/,/g, '').replace('−', '-'), HRS = 456, NAMES = S.bags.map(b => b.name),
  HP = S.onPaper(C), jp = p => S.judge(p, NEED, C), jr = p => S.judge(p, C.real, C), QUICK = { setup: 1, start: 10 },
  PH = jp(HP), PS = jp(PL.paper), RH = jr(HP), RS = jr(PL.paper), ENDP = j => sum(j.stock.map(r => Math.max(r[11], 0))),
  test = f => { const c = S.case(f), j = (p, o) => S.judge(p, c.real, c, o), pl = (l, su) => S.play(S.hale(c, l, su), c); return { c, hale: pl(99), rule: pl(1.5), h: j(pl(99)), r: j(pl(1.5)), s: j(PL['s' + f]), k: j(PL['k' + f]), qh: j(pl(99, 1), QUICK), qr: j(pl(1.5, 1), QUICK), qs: j(PL['q' + f], QUICK), lim: l => j(pl(l)) }; },
  T = { 13: test(13), 25: test(25), 37: test(37) }, AVG = k => mean([13, 25, 37].map(f => T[f][k].cost)), AVL = k => mean([13, 25, 37].map(f => T[f][k].late)), YEAR = x => x * 52 / 12,
  /* price of a late bag and week at which two ways cost the same, over the three tests */
  BE = (a, b) => ((AVG(a) - S.LATE * AVL(a)) - (AVG(b) - S.LATE * AVL(b))) / (AVL(b) - AVL(a)), B1 = BE('h', 'r'), B0 = BE('r', 's'),
  WORK = Array.from({ length: 48 }, (_, t) => sum(S.bags.map(b => b.weeks[t] / b.rate))), PLANH = Array.from({ length: 12 }, (_, t) => sum(NEED.map((r, p) => r[t] / C.rate[p]))), NORMAL = mean(WORK.slice(24, 36)),
  /* forecasts for a total of twelve weeks, made after 12, 18 and 24 weeks */
  MISS = n => mean([12, 18, 24].map(o => { const real = S.bags.map(b => sum(b.weeks.slice(o, o + 12))), f = S.bags.map(b => 12 * mean(b.weeks.slice(o - n, o))); return sum(f.map((x, p) => Math.abs(x - real[p]))) / sum(real); })), F12 = F.map((x, p) => 12 * x + sum(C.orders[p])), REAL12 = C.real.map(sum), MISSNOW = sum(F12.map((x, p) => Math.abs(x - REAL12[p]))) / sum(REAL12), HOURNOW = sum(F12.map((x, p) => x / C.rate[p])) / sum(REAL12.map((x, p) => x / C.rate[p])) - 1,
  CLOTH = [.9, .9, .9, .9, .9, .5, .5, .35], WEB = [1.6, 1.6, 1.6, 1.6, 1.6, .5, .5, .8], later = p => p.map(r => sum(r.slice(4, 8))), CP = later(PL.paper), CR = later(T[37].rule), dot = (a, b) => sum(a.map((x, i) => x * b[i])), CMISS = sum(CP.map((x, i) => Math.abs(x - CR[i]) * CLOTH[i])) / dot(CR, CLOTH), WMISS = dot(CP, WEB) / dot(CR, WEB) - 1,
  /* made once with workshop.py in the page: the value of the solver for twelve weeks with other hours, changes and rules */
  ASK = { base: 1020.3, h40: 988.6, h46: 975.5, quick: 690.4, two: 1051.7 }, HOUR = (ASK.base - ASK.h40) / 24, SAT = (ASK.base - ASK.h46) / 12,
  OLD = [1, 1.25, 1.5, 1.75, 2, 2.5].map(l => [l, T[25].lim(l)]), OLDZ = [[0, 1135.7, 2410], [.5, 1170.8, 2588], [1, 1149.5, 1632], [1.5, 1136.9, 813], [2, 1169.3, 195]],
  tab = (h, rows) => `<div class="scroll"><table><thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,
  IMP = R`import numpy as np
import pandas as pd
`,
  bill = (n, j) => [n, gbp(j.cost), j.starts, fmt(j.shelf), fmt(j.late)],
  /* the board: bags made (large) and the shelf on Friday (small). With tokens it can be changed. */
  grid = (plan, j, tok) => `<div class="scroll"><table class="wb"><thead><tr><th>Week</th>${plan[0].map((_, t) => `<th>${37 + t}</th>`).join('')}</tr></thead><tbody>${plan.map((r, p) => `<tr><th>${NAMES[p]}</th>${r.map((x, t) => { const s = Math.round(j.stock[p][t]), on = tok ? tok[p][t] : x > 0, c = `${on ? 'lot' : ''}${s < 0 ? ' miss' : s < 25 ? ' none' : ''}`, inn = `<b>${on ? fmt(x) : ''}</b><i>${fmt(s)}</i>`; return `<td class="${c.trim()}">${tok ? `<button type="button" data-c="${p}-${t}" aria-pressed="${!!on}" aria-label="${NAMES[p]}, week ${37 + t}: ${on ? fmt(x) + ' bags made' : 'nothing made'}, shelf ${fmt(s)}">${inn}</button>` : inn}</td>`; }).join('')}</tr>`).join('')}</tbody><tfoot><tr><th>Hours of 38</th>${j.hours.map(h => `<td class="${h > 38.1 ? 'over' : ''}"><u style="height:${Math.min(36, h / 38 * 36)}px"></u>${fmt(h)}</td>`).join('')}</tr></tfoot></table></div>`;
Lessons.p3 = { code: 'P3', title: 'Project: a 12-week plan for a sewing workshop', lead: 'Eight bags, one team, 38 hours a week. You plan twelve weeks by hand, let a solver do the same, and play both plans against what customers really bought. Then you explain the difference to a man who has planned with a pencil for thirty years.', strands: {},
  days: [
    ['Listen and count', ['brief', 'hours', 'future'], 65, 'You will turn bags into hours, and find out how far the next twelve weeks can be known.'],
    ['By hand', ['bill', 'hale', 'board'], 85, 'You will write down how plans are judged, understand the rule of the man who plans today, and make a plan of your own.'],
    ['By computer', ['one', 'model', 'read'], 95, 'You will build the model in two steps, and find out where exactly its plan is cheaper.'],
    ['The test', ['paper', 'choose', 'exam', 'price'], 95, 'You will play every plan against real weeks, and learn which one survives.'],
    ['Better questions', ['ask', 'wish', 'cloth'], 75, 'You will let the model answer what an hour, a faster change and a wish are worth, and order the material.'],
    ['Convince and write', ['talk', 'picture', 'write', 'grade'], 90, 'You will answer five hard sentences, and write one page for the owner.']],
  sections: [
  { id: 'brief', lens: 'sc', title: 'The assignment', html: R`
<p>The online shop from projects 1 and 2 sells a lot of bags. Eight of them come from a small sewing workshop. Its owner, Mrs. Moss, has heard about your work and writes:</p>
<p>"Mr. Hale has planned our workshop for thirty years, with a pencil, every Friday. My nephew says that this is over, and that we need planning software for £6,000 a year. Mr. Hale says that no computer has ever sewn a bag. Please make a plan for the next twelve weeks, and tell me if I should buy the software. And whatever you find, <b>explain it so that Mr. Hale agrees</b>, because I do not want to lose him. One page, please."</p>
<p>Read the letter twice. It contains a question about a plan, a question about money, and a question about a person. A beginner sees only the first one.</p>
<p>You visit the workshop and write down:</p>
${tab(['', ''], [['The team', '4 people work together on one line, 38 hours a week. No Saturday'], ['A new pattern', '2 hours for new cloth, thread and settings, and £20 of cloth for the first trials'], ['A bag on the shelf', '1 penny a week, for space and money'], ['A bag too late', '10 pence for each week of waiting. The shop gets a discount'], ['Speed', '70 large bags an hour, 90 lunch bags, 120 of the small Charlotte bags']])}
<p>The bags and their weekly sales are real. {{ret}} The workshop, its people, its costs and its stock are invented. Today is the Friday of week 36. The plan is for the weeks 37 to 48. These weeks are in the data, but they are <b>the future</b>. You play them in Part 4, and not before.</p>
<p>One thing about the future is known. Since your last project, wholesalers must give a date for giant orders. Two of them have done so: 1,200 Polkadot bags and 600 Strawberry bags, for week 40. (In the data, these pieces are a part of the sales of that week. That they were promised in August is our assumption.)</p>
<div data-ask="0"></div>` },
  { id: 'hours', lens: 'sc', title: '1. How much work is it?', html: R`
<p>Before you plan anything, ask the question of S10: is the work possible at all? You cannot add Jumbo bags and lunch bags. But you can add hours.</p>
<div data-run="0"></div>
<p>In a normal week, sewing takes ${fmt(NORMAL)} of the 38 hours. The other ${fmt(38 - NORMAL)} hours are enough for four changes of the pattern, and there are eight patterns. So not every bag can be made every week. This is the whole difficulty of the workshop: <b>large lots fill the shelves, small lots eat the hours</b>. In S5 this was a question of money. Here it is also a question of time.</p>
<div data-fig="weeks"></div>
<p>Week 40 needs ${fmt(PLANH[3])} hours with the two promised orders, and only 38 are there. So a part of these bags must be made earlier. A planner who looks only one week ahead will see this too late. Trigeiro, Thomas and McClain studied exactly this problem in 1989: many products, one team, and changes that take time. They found that it becomes much harder when the hours are tight. {{ttm}}</p>
<div data-ask="1"></div>` },
  { id: 'future', lens: 'data', title: '2. What do you know about twelve weeks?', html: R`
<p>The hours in the last figure came from a forecast, and you have not asked how good it is. In K2 you learned to test on old weeks, with the same distance as in real life. You will plan twelve weeks ahead. So go back to the weeks 12, 18 and 24, make a simple forecast from what was known then, and compare it with the total of the next twelve weeks.</p>
<div data-run="1"></div>
<p>The mean of the last twelve weeks is the best of these four. Its error is still about ${pc(MISS(12))} for a single bag, although twelve weeks are added up. Remember this number. Each plan in this project stands on it.</p>
<p>There is good news, too. Add the hours of all eight bags, and the same forecast usually misses by much less, because some bags sell more than expected and others less. S10 called this the reason to plan in two steps. <b>How many hours we need can be known. Which bag, much less.</b></p>
<div data-ask="2"></div>` },
  { id: 'bill', lens: 'tech', title: '3. A fair judge', html: R`
<p>You know the work, and you know how uncertain it is. Before anybody plans, one thing is missing. Mr. Hale, you and the computer will all make plans. To compare them you need one judge who does not care who made a plan. Write this judge first, before you have a favorite.</p>
<p>A plan is a table with 8 rows and 12 columns. After each week, the shelf holds the old stock plus everything made minus everything needed. If this is below zero, bags are late. The bill has three lines:</p>
$$\text{cost} = 20 \cdot \text{starts} + 0.01 \cdot \text{bags on the shelf} + 0.10 \cdot \text{bags too late}$$
<p>The last two are added over all weeks. Try it by hand first. One bag has 100 pieces on the shelf, a need of 60 in each of three weeks, and a lot of 100 in week 2. So the shelf holds 40, then 80, then 20. One start and 140 bag-weeks make 20 + 1.40 = £21.40.</p>
<div data-run="2"></div>
<p>Wages are not on the bill. The four people are paid for 38 hours in any case. If they were, every plan would look more than 20 times as expensive, and the differences would disappear. A bill for a decision contains only what the decision can change (S5).</p>
<div data-ask="3"></div>` },
  { id: 'hale', lens: 'sc', title: '4. Mr. Hale\'s Friday', html: R`
<p>You sit next to Mr. Hale and ask what he does. He finds it strange that anybody wants to know. "I go to the shelves. The bag that will be empty first gets new work, enough for four weeks. Then the next one. When the week is full, I go home."</p>
<p>Write it down as a rule, and show it to him until he says "yes, exactly". This is not politeness. Often this is the first time that anybody has written the rule down, and you cannot improve what you do not know.</p>
<div data-run="3"></div>
<p>Then play his twelve Fridays on paper, as if every forecast came true:</p>
${tab(['On paper', 'Cost', 'Starts', 'On the shelf', 'Bag-weeks too late'], [bill('Mr. Hale', PH)])}
<p>This is good work. Nearly nothing is late, even in week 40. Say this to him, because it is true. A rule that has survived for thirty years has usually solved a problem that you have not seen yet.</p>
<div data-ask="4"></div>` },
  { id: 'board', lens: 'sc', title: '5. Your own plan', html: R`
<p>Now it is your turn. Do not go to the solver yet, because whoever has never made such a plan by hand cannot judge one, and cannot talk to Mr. Hale.</p>
<div data-fig="board"></div>
<p>Three pieces of advice will help. Go from left to right. Look at the hours below the table before you start a third or fourth bag in one week. And think of week 40 early, because a lot with "the rest of the week" can bring a part of a large order forward.</p>
<p>Leave about two weeks of stock at the end, as Mr. Hale does. A plan that ends with empty shelves looks cheap, and the bill comes in week 49 (S10).</p>
<p>Take 20 to 30 minutes. Then let your judge look at it:</p>
<div data-run="4"></div>
<div data-ask="5"></div>` },
  { id: 'one', lens: 'math', title: '6. One bag, four weeks', html: R`
<p>R1 told you to build a model like a house: first one brick that you can check by hand. So take one bag, an empty shelf, and a need of 700, 1,500, 600 and 800 in four weeks. When do you start?</p>
<p>In S12 you used a bathtub for the stock and the rule $x_t \le M y_t$. Today we say the same in another way, and you will see why in a moment. Ask for each week of need: <b>in which week are its bags made?</b></p>
$$x_{tu} = \text{the part of the need of week } u \text{ that is made in week } t \qquad\qquad y_t = \begin{cases}1 & \text{if we start in week } t\\ 0 & \text{if not}\end{cases}$$
<p>Two rules are enough. Each need is made completely, and a part can only be made in a week with a start:</p>
$$\sum_{t \le u} x_{tu} = 1 \qquad\qquad x_{tu} \le y_t$$
<p>The cost of a part follows at once: its bags wait $u - t$ weeks on the shelf. No stock variable, no $M$.</p>
<div data-run="5"></div>
<p>The best plan starts in weeks 1 and 2: £62. The obvious plan, a lot for two weeks and another lot for two weeks, costs £63. With 8 bags, 12 weeks and limited hours, such small surprises add up.</p>
<div data-ask="6"></div>` },
  { id: 'model', lens: 'math', title: '7. The whole workshop', html: R`
<p>One bag alone was easy, because it had the team for itself. Now take all eight bags. Only one thing is new, because they share the hours of the team. So in each week $t$:</p>
$$\underbrace{\sum_p \sum_{u \ge t} \frac{d_{pu}}{r_p}\,x_{ptu}}_{\text{sewing}} + \underbrace{2 \sum_p y_{pt}}_{\text{changes}} \le 38$$
<p>$d_{pu}$ is what bag $p$ needs in week $u$ after the old stock is used up, and $r_p$ its speed in bags per hour. The model has 96 yes-or-no decisions. There are $2^{96}$ ways to fill them, a number with 29 digits.</p>
<div data-run="6"></div>
<p>Look at the two numbers. The solver has a plan, and it has a <b>bound</b>, which says that no plan in the world can be cheaper than this. The distance between them is at most 4%, and that is why it may stop. You know this idea from R1. How a computer can prove such a sentence is the subject of R4.</p>
<p>Why did we not use the bathtub and the large $M$ of S12? Because of the bound. To find it, the solver first allows half starts and tenths of starts. With the bathtub, this dream costs £430, because $x \le M y$ lets you make a normal lot with a tiny piece of a start. From £430 it is a long way up to a real plan. With parts, $x_{tu} \le y_t$ says: half a start, at most half of each need. The dream costs £883, and this is already close to the plan of about £${fmt(PS.cost - 86)}.</p>
<p>Both models mean the same. Here the bathtub needs about three times as long. With hundreds of bags it decides if you get an answer today. This way of writing was published by Krarup and Bilde in 1977. {{kbi}}</p>
<div data-ask="7"></div>` },
  { id: 'read', lens: 'sc', title: '8. Where is it cheaper?', html: R`
<p>The plan by hand costs ${gbp(PH.cost)}, and the one by computer ${gbp(PS.cost)}. This is ${pc(1 - PS.cost / PH.cost)} less. If you show Mr. Hale only this number, you have lost him. He will ask "where?", and he is right. So compare line by line:</p>
${tab(['On paper', 'Cost', 'Starts', 'On the shelf', 'Bag-weeks too late'], [bill('Mr. Hale', PH), bill('Solver', PS), ['Difference', gbp(PH.cost - PS.cost), PH.starts - PS.starts, fmt(PH.shelf - PS.shelf), fmt(PH.late - PS.late)]])}
<div data-fig="plans"></div>
<p>${pc((PH.starts - PS.starts) * 20 / (PH.cost - PS.cost))} of the difference is one thing: ${PH.starts - PS.starts} changes of the pattern. Now go through the rows, bag by bag, until you can say why. There are two reasons, and each of them is one of his habits.</p>
<p>The first is <b>cut lots.</b> His rule says "until the week is full". So at the end of a week he starts a bag, and Friday comes before the lot is finished. Look at the red lunch bags: ${fmt(HP[5][7])} in week 44, ${fmt(HP[5][8])} in week 45 and ${fmt(HP[5][9])} in week 46. Three changes for bags that one or two would have made.</p>
<p>The second is <b>four weeks for everyone.</b> The Dolly Girl bag sells only ${fmt(F[4])} a week. He starts it three times. The solver starts it once, with ${fmt(PL.paper[4][4])} bags for more than nine weeks, because a small pile costs little and a change always costs the same. This is the root rule of S5: what sells slowly gets a longer lot.</p>
<p>The solver also leaves ${fmt(HRS - sum(PS.hours))} of ${HRS} hours free. To a man who has kept a team busy for thirty years, this looks like laziness. Keep it in mind for Part 6.</p>
<p>And now look at the solver's plan with the eyes of Mr. Hale. In ${PS.stock.flat().filter(x => x < 25).length} of 96 fields, the shelf holds fewer than 25 bags on Friday evening, so it is practically empty. The model does this because it believes that the forecast is the truth.</p>
<div data-ask="8"></div>
<div data-essay="0"></div>` },
  { id: 'paper', lens: 'data', title: '9. The real weeks', html: R`
<p>So far, both plans have lived in a world where every forecast is right. Now open the future. Take both plans exactly as they are, and let the real customers of the weeks 37 to 48 come. Write down your guess before: how much of the £${fmt(PH.cost - PS.cost)} will survive?</p>
<div data-run="7"></div>
${tab(['Twelve weeks, fixed plan', 'On paper', 'Real', 'Bag-weeks too late'], [['Mr. Hale', gbp(PH.cost), gbp(RH.cost), fmt(RH.late)], ['Solver', gbp(PS.cost), gbp(RS.cost), fmt(RS.late)]])}
<p>The advantage of ${gbp(PH.cost - PS.cost)} has shrunk to ${gbp(RH.cost - RS.cost)}, and the solver's customers wait much longer. In the figure above, choose "What really came", and look at the Charlotte bag. Customers wanted ${fmt(REAL12[7])} and not ${fmt(F12[7])}. No plan for twelve weeks can know this.</p>
<p>Researchers have seen this for forty years. De Bodt and Van Wassenhove found in 1983 that even small forecast errors make lots much more expensive, and that the clever and the simple methods become nearly equally bad. Fildes and Kingsman went further: the rules that are best when the demand is known were the <b>worst</b> when it is not. {{dbw,fki}}</p>
<div data-ask="9"></div>` },
  { id: 'choose', lens: 'data', title: '10. Look at the shelf every Friday', html: R`
<p>Mr. Hale would never follow a plan for twelve weeks blindly. He looks at the shelf <b>every Friday</b>. This is his real strength, although nobody had written it down. So give the same right to the others:</p>
<ul><li><b>Mr. Hale</b>: his rule, every Friday, with the real shelf.</li><li><b>The rule with a limit</b>: his rule with one more sentence. "If a shelf lasts longer than ... weeks, do not start this bag, even if there are free hours."</li><li><b>The solver</b>: every Friday a new plan for six weeks, with a safety stock of $z$ typical errors. Only the first week is made. S11 called this a rolling plan.</li></ul>
<p>The two dots and $z$ are numbers that somebody must choose. Not with the weeks 37 to 48, or you would fool yourself (K2). Choose them with the weeks 25 to 36.</p>
<div data-run="8"></div>
${tab(['Limit in weeks', ...OLD.map(x => fmt(x[0], 2).replace(/0$/, '').replace(/\.0?$/, ''))], [['Cost', ...OLD.map(x => gbp(x[1].cost))], ['Bag-weeks too late', ...OLD.map(x => fmt(x[1].late))]])}
${tab(['Safety z of the solver', ...OLDZ.map(x => String(x[0]))], [['Cost', ...OLDZ.map(x => gbp(x[1]))], ['Bag-weeks too late', ...OLDZ.map(x => fmt(x[2]))]])}
<p>A limit of 1.5 weeks. For the solver, $z = 0$ and $z = 1.5$ cost nearly the same, but with 1.5 only a third of the bags are late. So take 1.5. And do not believe the small differences in these tables. The costs jump up and down from one number to the next. That is noise, and not a law of nature.</p>
<div data-ask="10"></div>` },
  { id: 'exam', lens: 'data', title: '11. The exam', html: R`
<p>Three ways of planning, all numbers fixed. Now the weeks 37 to 48, once.</p>
<div data-run="9"></div>
<p>The result of a single test can be luck. So we also played the weeks 13 to 24. And we asked a fourth planner, who cannot exist: the solver with the real sales already in its hands.</p>
${tab(['Every Friday', 'Weeks 13–24', '25–36', '37–48', 'Mean', 'Too late'], [['Mr. Hale', 'h'], ['His rule with the limit', 'r'], ['Solver', 's'], ['Solver that knows the future', 'k']].map(([n, k]) => [n, ...[13, 25, 37].map(f => gbp(T[f][k].cost)), `<b>${gbp(AVG(k))}</b>`, fmt(AVL(k))]))}
<p>Read it slowly. It is the most important table of the project.</p>
<p>Begin with the first two rows. Mr. Hale's rule costs ${pc(AVG('h') / AVG('r') - 1)} more than the same rule with the limit, and all three tests point the same way. Then compare the second and the third row. The solver does not beat the rule with one more sentence, because ${gbp(AVG('s'))} against ${gbp(AVG('r'))} is a draw.</p>
<p>The last row shows what is left. A perfect look into the future would save another ${gbp(AVG('r') - AVG('k'))}. No planning method can bring this. Only better information can: dates from large customers, or a shorter way from the decision to the bag.</p>
<div data-fig="shelf"></div>
<div data-ask="11"></div>` },
  { id: 'price', lens: 'sc', title: '12. Is it only the price?', html: R`
<p>Mr. Hale's customers wait less, with ${fmt(AVL('h'))} bag-weeks against ${fmt(AVL('r'))}. Perhaps he knows something that you do not know. Perhaps a late bag costs much more than 10 pence, because the shop looks for another workshop. Do not argue about it, but calculate at which price he would be right:</p>
$$${fmt(AVG('h') - .1 * AVL('h'))} + ${fmt(AVL('h'))}\,p = ${fmt(AVG('r') - .1 * AVL('r'))} + ${fmt(AVL('r'))}\,p$$
<div data-run="10"></div>
<div data-fig="late"></div>
<p>At ${fmt(B1 * 100)} pence for each week of waiting, both ways cost the same. The shop sells such a bag for £2.08. So Mr. Hale's full weeks are right only if a bag that is one week late costs more than ${pc(B1 / 2.08)} of its price. This is a question that Mrs. Moss can answer, and no computer can.</p>
<div data-ask="12"></div>` },
  { id: 'ask', lens: 'math', title: '13. What is an hour worth?', html: R`
<p>You have advised yourself out of the expensive software. It would be easy to put the model into the bin now, and it would be wrong.</p>
<p>What is the model good for? For the questions that no rule can answer. "What if?" takes a few seconds, and all other things stay the same.</p>
<div data-run="11"></div>
${tab(['Twelve weeks on paper', 'Cost', 'Saved'], [['As today', gbp(ASK.base), ''], ['2 more hours each week', gbp(ASK.h40), gbp(ASK.base - ASK.h40)], ['8 more hours: each Saturday', gbp(ASK.h46), gbp(ASK.base - ASK.h46)], ['A change in 1 hour, with £10 of cloth', gbp(ASK.quick), gbp(ASK.base - ASK.quick)]])}
<p>One more hour is worth about ${gbp(HOUR, 2)}. An hour on a Saturday costs four people with 50% extra, about £90. So the Saturday makes no sense, not even before week 40, because the plan starts early enough. This number, the value of one more hour, has a name of its own: the shadow price. You will learn in R3 how to read it without solving again.</p>
<p>The last line is the large one. Half the time for a change saves ${pc(1 - ASK.quick / ASK.base)}. Is this again only true on paper? No. In the three real tests, with changes of one hour, Mr. Hale's rule with the limit costs ${gbp(AVG('qr'))} and not ${gbp(AVG('r'))}. And S13 and S14 told you how to get there: prepare the next cloth while the line is still running, and measure.</p>
<p>Look at how well both ideas fit. The new sentence leaves about ${fmt((HRS * 3 - sum([13, 25, 37].map(f => sum(T[f].r.hours)))) / 36)} hours a week free. This is exactly the time that the team needs to practice faster changes.</p>
<div data-ask="13"></div>` },
  { id: 'wish', lens: 'tech', title: '14. "Never more than two"', html: R`
<p>You asked the model your own questions. The next one comes from the workshop, and it is the more important one. Mr. Hale looks at your plan and adds: "And never more than two patterns in one week. With three, the thread gets mixed up." There is no such rule in your model. You could now say that he is wrong, but it is better to <b>ask what it costs</b>.</p>
<div data-run="12"></div>
<p>${gbp(ASK.two)} and not ${gbp(ASK.base)}: about ${gbp(ASK.two - ASK.base)} in twelve weeks, less than £3 a week. Give it to him. It costs nearly nothing, his team makes fewer mistakes, and he has seen that the computer does what <b>he</b> wants.</p>
<p>This is more than kindness. In experiments, people were much more willing to use an imperfect forecast from a computer if they could change it, even by a small amount. How much they were allowed to change was not so important. {{dsm}} John Little wrote in 1970 what a manager needs from a model: it should be simple, hard to break, easy to control, and easy to talk to. {{ltd}} You know him already. He is the man of Little's law.</p>
<div data-ask="14"></div>` },
  { id: 'cloth', lens: 'sc', title: '15. Order the cloth', html: R`
<p>There is one more reason for a plan of twelve weeks. The printed cloth takes four weeks. So today you must order what you will sew in the weeks 41 to 44. The rest is a parts list times a plan, as in S12.</p>
<div data-run="13"></div>
<p>Compare the order with the cloth that the workshop needed in these weeks in our test, with the rule and the real shelf:</p>
${tab(['Weeks 41–44, meters', ...NAMES, 'Webbing'], [['Ordered from the plan', ...CP.map((x, i) => fmt(x * CLOTH[i])), fmt(dot(CP, WEB))], ['Really needed', ...CR.map((x, i) => fmt(x * CLOTH[i])), fmt(dot(CR, WEB))]])}
<p>For the printed cloth, the plan is wrong by ${pc(CMISS)}: too much of one pattern, too little of the next. A part of this is only timing: a lot moves by a week or two, and then it is in another month. The webbing for the handles is the same for all bags, and there the total is wrong by only ${pc(Math.abs(WMISS))}. So order the webbing early and without fear. For the cloth, ask the printer a question that S1 and S9 have prepared: can you keep white cloth of ours, and print it one week before we need it?</p>
<p>Here is also the weak point of our test. It assumed that the right cloth was always there, but in the real workshop this has a price. Write it on your page.</p>
<div data-ask="15"></div>` },
  { id: 'talk', lens: 'sc', title: '16. Mr. Hale answers', html: R`
<p>Being right is not enough. In S14 you saw that a system which nobody accepts is replaced by Excel after three weeks, and the same is true for advice. You have found that his rule costs ${pc(AVG('h') / AVG('r') - 1)} more than necessary, and also that the expensive software would be no better than his rule plus one sentence. Both are true, so now talk to him. For each of his sentences, choose the answer that you would give.</p>
<div data-fig="talk"></div>
<div data-essay="1"></div>` },
  { id: 'picture', lens: 'data', title: '17. One chart', html: R`
<p>What you can say in a conversation must now fit on paper. One chart fits on the page. Mrs. Moss has two questions: should I buy, and what should we do instead? So show money per year for four ways: today, the software, the rule with the limit, and the rule with faster changes. Take the means of the three tests, times 52/12.</p>
<div data-run="14"></div>` },
  { id: 'write', lens: 'sc', title: '18. Write the page', html: R`
<p>The page is for Mrs. Moss, with at most 350 words, in English. Mr. Hale will read it too, so write no sentence that you would not say to him.</p>
<ol><li>The answer in two sentences: buy the software or not, and what to do instead.</li><li>What Mr. Hale does well, with a number.</li><li>The one sentence that changes, and what it saves in a year. Say how you tested it.</li><li>The next step: faster changes. What it can bring, and who has the time for it.</li><li>What you do not know: the price of a late bag, the cloth, and that the costs are estimates.</li><li>What you need from her: one decision, and a date to look at the result.</li></ol>
<p>Numbers for the page: today the starts, the shelves and the late bags cost about ${gbp(YEAR(AVG('h')))} a year. With the limit it is about ${gbp(YEAR(AVG('r')))}, and with changes of one hour about ${gbp(YEAR(AVG('qr')))}. The software costs £6,000 a year. In our tests it saved nothing on top of the rule.</p>
<p>The sums are small, because the workshop is small. In a factory with a hundred lines, the same percentages would be a different conversation, and a model that is 1% better would pay for itself.</p>
<div data-fig="paper"></div>` },
  { id: 'grade', lens: 'sc', title: '19. Grade it like a stranger', html: R`
<p>Wait one day if you can. Then read the page twice, once as Mrs. Moss, who has two minutes, and once as Mr. Hale, who looks for a reason to be angry. Tick only what is really there.</p>
<div data-fig="rubric"></div>
<p>The page is now in your <a href="#portfolio">portfolio</a>. In an interview, this project is worth more than a model that "saved 14%". You built the model, you tested it honestly, and you advised against buying it. Stage 3 also has an exam: <a href="#exam-3">42 questions in 140 minutes, with new numbers each time</a>.</p>` }],
  mine: [[R`Explain it`, R`Explain to Mrs. Moss in four sentences how a plan can be 14% cheaper on paper and bring almost nothing in reality.`], [R`Use it`, R`Think of a person near you who does something well "by feeling". Which three questions would you ask to write down the rule, and how would you find the one sentence that improves it?`], [R`Doubt it`, R`You tested three periods of twelve weeks. Which result of your page would you trust less if you had only one of them, and which one would still stand?`]],
  asks: [
    { q: 'The two orders for week 40 are known in week 36. What does this change for the plan?', opts: [['They go into the need of week 40, on top of the forecast, and part of the work can be done earlier', 'A promised order is not a forecast. It has a date and a quantity.'], ['Nothing, they are part of the normal sales', 'The mean of the last twelve weeks does not contain them.'], ['The forecast of all weeks must be raised', 'Then you would make too many bags in the other eleven weeks.']] },
    { q: 'Week 40 needs 56 hours of sewing. The weeks before need 30 of 38 hours, plus changes. What follows?', opts: [['The work for week 40 must be spread over several weeks before it', 'Hours cannot be stored, but bags can. 18 hours too much are more than one week has free.'], ['One week earlier is enough', 'A week has about 8 free hours, and changes eat a part of them.'], ['The plan is impossible', 'Over the four weeks together there is enough time.']] },
    { q: 'The error for one bag is about 18% over twelve weeks. For a single week it is around 50%. Why the difference?', opts: [['Good and bad weeks partly cancel each other in a sum', 'The same effect as between bags, now over time.'], ['The forecast gets better with the distance', 'It is the same forecast. Only the sum is smoother.'], ['Twelve weeks contain more data', 'True, but the reason is that the errors have different signs.']] },
    { q: 'Why are the wages not on the bill?', opts: [['They are the same for every plan, so they cannot help to choose', 'If you could send people home, they would belong on it.'], ['They are small', 'They are more than 20 times as large as all the rest.'], ['Because nobody told us the wages', 'You could ask. It would still not matter for this decision.']] },
    { q: 'Mr. Hale starts with the bag that is empty first. Which rule of S13 is this close to?', opts: [['The earliest due date first', 'The day on which the shelf is empty is the due date of the next lot.'], ['The shortest job first', 'He does not look at the size of the lot at all.'], ['First come, first served', 'Nobody comes. He looks for himself.']] },
    { q: 'Your plan costs £1,090. How do you know if this is good, before you ask the solver?', opts: [['Compare it with a plan that exists (£1,191) and with a bound that nobody can beat', 'You have the first. The solver will give you the second.'], ['It is good if no bag is late', 'You could buy this with too many starts and full shelves.'], ['You cannot know it', 'The comparison with Mr. Hale is already an answer.']] },
    { q: 'Week 3 needs 600 bags. In the model, $x_{13} = 0.5$ and $x_{23} = 0.5$. What does this mean?', opts: [['300 of them are made in week 1 and 300 in week 2', 'Then both weeks need a start.'], ['There is a start with 50% chance', 'There is no chance in this model. $x$ is a part of a quantity.'], ['The solver could not decide', 'It is a complete plan. It is only seldom the cheapest one.']] },
    { q: 'The solver says: value 928, bound 891. Which sentence is right?', opts: [['The best plan costs between 891 and 928', 'It has a plan for 928, and it has proved that nothing is below 891.'], ['The best plan costs 891', 'Perhaps no plan reaches the bound.'], ['The plan is wrong by 4%', 'It is a correct plan. It is at most 4% more expensive than the best one.']] },
    { q: 'Why does the solver let so many shelves run empty exactly on Friday?', opts: [['Each bag that is left on a Friday costs money, and in its world nobody buys more than the forecast', 'So a reserve is only a cost. It does not know what a reserve is for.'], ['It has made a mistake', 'It did exactly what you asked. The question was incomplete.'], ['There are not enough hours', 'It left hours free.']] },
    { q: 'What did the test with the fixed plans really show?', opts: [['A plan for twelve weeks without a look at the shelf is bad, whoever made it', 'Both became much more expensive. Mr. Hale would never work like this.'], ['The solver is useless', 'It answered another question: what is best if the forecast is true?'], ['Mr. Hale is right about computers', 'His own plan was ruined, too.']] },
    { q: 'A colleague chooses the limit with the weeks 37 to 48, because "they are the newest". What is the problem?', opts: [['Then no weeks are left that could judge the choice', 'The number would fit these weeks, and the result would look better than it will ever be.'], ['The newest weeks have more noise', 'They do not. The point is that each week can do only one of the two jobs.'], ['There is no problem', 'He chooses among six numbers with the same weeks that he reports.']] },
    { q: 'The rule with the limit costs £1,151 in the mean, the solver £1,153. What do you tell Mrs. Moss?', opts: [['The two are equally good here, and the rule is free and easy to understand', 'With equal results, take the one that people can follow.'], ['The rule is better by £2', 'Three tests cannot show a difference of £2.'], ['We need more tests until one of them wins', 'If the difference is so small that you need fifty tests, it is not important for her.']] },
    { q: 'Mrs. Moss says: "Each late bag costs us about £1 a week, because the shop is very angry." What now?', opts: [['Then Mr. Hale\'s full weeks are better than the rule with this limit', 'At 86 pence both are equal. Above it, his way wins. You could also test a longer limit.'], ['Nothing changes, our test was correct', 'The test was made with 10 pence. The price is part of the question.'], ['Then the solver wins', 'The solver was late even more often.']] },
    { q: 'A Saturday brings about £4 in the plan. Why so little?', opts: [['The hours of a normal week are nearly enough, so more hours only save a few changes and some stock', 'Only a resource that is really tight has a high value.'], ['Because people work slowly on Saturdays', 'The model knows nothing about this.'], ['Because the solver has a gap of 3%', 'The gap makes the number less exact, but it cannot hide £90 an hour.']] },
    { q: 'The rule "at most two patterns" costs about £31, and the solver\'s plans are only exact to about 3%. What is the honest sentence?', opts: [['"It costs something between nothing and about £65 in twelve weeks"', 'The two values are close together compared with the gap of the solver.'], ['"It costs exactly £31.40"', 'Another computer may find £25 or £40.'], ['"It costs nothing"', 'A plan with one more rule can never be cheaper than the best one without it.']] },
    { q: 'Why is the order of the webbing safer than the order of the cloth?', opts: [['All bags share it, so the errors of the single patterns cancel out', 'This is pooling, and the idea behind postponement in S1.'], ['Webbing is cheaper', 'We never used a price here.'], ['Webbing arrives faster', 'That helps, too, but it is not the reason why the total is right.']] }],
  essays: [
    { q: 'Explain to Mr. Hale where the computer\'s plan is cheaper than his. No formula, and not the words model, solver or optimal. 70 to 130 words.', min: 35, answer: R`<p>Mr. Hale, on paper your plan and this one keep about the same number of bags on the shelves, and in both nearly nothing is late. The difference is in one place: you change the pattern ${PH.starts} times, and this plan ${PS.starts} times.</p><p>Look at your red lunch bags. In week 44 you make ${fmt(HP[5][7])}, then the week is full. In week 45 it is ${fmt(HP[5][8])}, and in week 46 again ${fmt(HP[5][9])}. Each time, the team puts in new cloth and thread for two hours. And the Dolly Girl bag sells slowly, but you start it three times. One large lot would last nine weeks.</p><p>The other plan finishes a lot before it starts the next one. Sometimes an hour or two stays free. What would you do with this time, if it were yours?</p>`, points: ['You named one difference with two numbers that he can check.', 'You showed him a place in his own plan, with weeks and bags.', 'You did not hide the free hours, because he will see them.', 'You ended with a question, and not with a victory.'] },
    { q: 'Mr. Hale asks: "So in the end your computer was not better than my own rule. Then what did we need all this for?" Answer him honestly in 70 to 130 words.', min: 35, answer: R`<p>You are right. For your Fridays you do not need it. Your rule, with one more sentence, was as good as the computer in three tests of twelve weeks.</p><p>But we did not know this sentence before. We found it because we compared your plan with another one and asked where the money was. The same work also told us that a Saturday is not worth its wages, that your wish of two patterns a week costs almost nothing, and that faster changes bring more than any plan.</p><p>So I would use the computer twice a year, for such questions, and before a week with very large orders. On Fridays, you go to the shelves, as always.</p>`, points: ['You agreed with what is true in his sentence, at once and without "but" in the first line.', 'You named what the work has brought, with examples from his workshop.', 'You said when the computer is useful in the future, and when not.', 'You left the Friday to him.'] }],
  runs: [
    { files: 1, task: 'Calculate <code>work</code>, the hours of sewing in each of the weeks 1 to 36. Then <code>normal</code>, the mean of the last twelve of them, and <code>changes</code>, how many changes of 2 hours fit into the rest of a normal week.', start: IMP + R`from workshop import load

bags, wanted = load()               # wanted: 8 bags x 48 weeks. Column 0 is week 1
print(bags)

work =
normal =
changes =
print(work.round())
print(round(normal, 1), "hours,", round(changes, 1), "changes")`, check: R`
assert np.shape(work) == (36,), "work should have one number for each of the weeks 1 to 36. The weeks from 37 on are the future."
assert abs(np.sum(work) - ${plain(sum(WORK.slice(0, 36)), 4)}) < .01, "Divide the pieces of each bag by its speed, and add over the bags (axis=0)."
assert abs(normal - ${plain(NORMAL, 6)}) < 1e-3, "The mean of the last twelve values of work."
assert abs(changes - ${plain((38 - NORMAL) / 2, 6)}) < 1e-3, "What is left of 38 hours, divided by 2."`, hint: 'The speeds are a column: <code>bags.per_hour.to_numpy()[:, None]</code>. Then <code>(wanted[:, :36] / speeds).sum(axis=0)</code>.', answer: IMP + R`from workshop import load

bags, wanted = load()               # wanted: 8 bags x 48 weeks. Column 0 is week 1
print(bags)

work = (wanted[:, :36] / bags.per_hour.to_numpy()[:, None]).sum(axis=0)
normal = work[-12:].mean()
changes = (38 - normal) / 2
print(work.round())
print(round(normal, 1), "hours,", round(changes, 1), "changes")`, done: '30 hours of sewing, and about 4 changes. Look at the single weeks, too: from 11 to 55 hours. Without stock this workshop could not live.' },
    { files: 1, task: 'For each start week 12, 18 and 24, and for the mean of the last 1, 4, 8 and 12 weeks: forecast the total of the next twelve weeks for each bag. The miss is the sum of the absolute errors divided by the real total. Put the mean of the three misses into <code>miss[n]</code>.', start: IMP + R`from workshop import load

bags, wanted = load()
miss = {}
for n in (1, 4, 8, 12):
    parts = []
    for now in (12, 18, 24):
        real = wanted[:, now:now + 12].sum(axis=1)
        guess =
        parts.append(        )
    miss[n] = np.mean(parts)
    print(n, "weeks:", round(miss[n], 3))
best_n = min(miss, key=miss.get)`, check: R`
assert set(miss) == {1, 4, 8, 12}, "miss needs the keys 1, 4, 8 and 12."
assert abs(miss[1] - ${plain(MISS(1), 6)}) < 2e-4, "For n = 1: twelve times the sales of the last week before the start. Then the sum of the absolute errors over the sum of the real totals."
assert abs(miss[12] - ${plain(MISS(12), 6)}) < 2e-4 and abs(miss[4] - ${plain(MISS(4), 6)}) < 2e-4, "Use the columns now-n to now, and multiply the mean by 12."
assert best_n == 12`, hint: '<code>guess = 12 * wanted[:, now - n:now].mean(axis=1)</code>, and the miss is <code>np.abs(guess - real).sum() / real.sum()</code>.', answer: IMP + R`from workshop import load

bags, wanted = load()
miss = {}
for n in (1, 4, 8, 12):
    parts = []
    for now in (12, 18, 24):
        real = wanted[:, now:now + 12].sum(axis=1)
        guess = 12 * wanted[:, now - n:now].mean(axis=1)
        parts.append(np.abs(guess - real).sum() / real.sum())
    miss[n] = np.mean(parts)
    print(n, "weeks:", round(miss[n], 3))
best_n = min(miss, key=miss.get)`, done: 'The more weeks, the calmer the forecast. In K2, better models won only a few percent more. For this project, the simple mean is good enough.' },
    { files: 1, task: 'Write the judge. <code>plan</code> and <code>need</code> are tables (bags x weeks), <code>stock</code> has one number per bag. Return the cost: 20 per start, 0.01 per bag and week on the shelf, 0.10 per bag and week too late.', start: IMP + R`
def cost(plan, need, stock):
    shelf =
    return

plan = np.array([[0, 100, 0]])
need = np.array([[60, 60, 60]])
print(cost(plan, need, np.array([100])))                          # by hand: 21.40
print(cost(np.array([[0, 0, 100]]), need, np.array([100])))       # by hand: 22.60`, check: R`
from workshop import judge
one = np.array([[60, 60, 60]])
assert abs(cost(np.array([[0, 100, 0]]), one, np.array([100])) - 21.4) < 1e-9, "The first example should give 21.40."
assert abs(cost(np.array([[0, 0, 100]]), one, np.array([100])) - 22.6) < 1e-9, "In the second example, 20 bags are late for one week. They cost 2.00, and nothing for the shelf."
rng = np.random.default_rng(1)
for _ in range(20):
    a, b, s = rng.integers(0, 900, (8, 12)) * (rng.random((8, 12)) < .4), rng.integers(0, 500, (8, 12)), rng.integers(0, 900, 8)
    assert abs(cost(a, b, s) - judge(a, b, s, np.ones(8)).cost) < 1e-6, "With 8 bags, the result is different from the official judge. Does the stock belong to the rows (stock[:, None])?"`, hint: '<code>shelf = stock[:, None] + np.cumsum(plan - need, axis=1)</code>. Then <code>np.maximum(shelf, 0)</code> is on the shelf and <code>np.maximum(-shelf, 0)</code> is late.', answer: IMP + R`
def cost(plan, need, stock):
    shelf = stock[:, None] + np.cumsum(plan - need, axis=1)
    return 20 * (plan > 0).sum() + 0.01 * np.maximum(shelf, 0).sum() + 0.10 * np.maximum(-shelf, 0).sum()

plan = np.array([[0, 100, 0]])
need = np.array([[60, 60, 60]])
print(cost(plan, need, np.array([100])))                          # by hand: 21.40
print(cost(np.array([[0, 0, 100]]), need, np.array([100])))       # by hand: 22.60`, done: 'Your judge agrees with the official one on 20 random plans. The one in <code>workshop.py</code> has the name <code>judge</code>, and it also gives you the starts, the hours and the shelves.' },
    { files: 1, task: 'First write <code>lasts</code>: how many weeks does one shelf last? Count the full weeks, then add the part of the next one. Then look at the order in which Mr. Hale works on this Friday.', start: IMP + R`from workshop import case, need_from, friday, on_paper, judge

def lasts(stock, need):
    """stock 500, need 200 per week: 2.5"""
    weeks = 0
    while weeks < len(need) and stock >= need[weeks]:


    return weeks + (stock / need[weeks] if weeks < len(need) else 0)

c = case()                      # names, rate, stock, orders, past ... on the Friday of week 36
need = need_from(c)             # forecast plus promised orders, 8 bags x 12 weeks
make = friday(c.stock, need, c.rate)
for p in np.argsort([lasts(s, row) for s, row in zip(c.stock, need)]):
    print(c.names[p].ljust(18), "lasts", round(lasts(c.stock[p], need[p]), 1), "weeks. Make", int(make[p]))
bill = judge(on_paper(c), need, c.stock, c.rate)
print("\nTwelve Fridays on paper:", round(bill.cost), "pounds,", bill.starts, "starts")`, check: R`
from workshop import runs_out
assert abs(lasts(500, [200] * 6) - 2.5) < 1e-9, "500 bags and 200 a week: two full weeks and half of the third."
assert abs(lasts(100, [200, 50]) - .5) < 1e-9 and lasts(900, [200, 50]) == 2, "Take the need of the week away from the stock, and go to the next week."
assert np.allclose([lasts(s, r) for s, r in zip(c.stock, need)], runs_out(c.stock, need))`, hint: 'In the loop: <code>stock = stock - need[weeks]</code> and then <code>weeks = weeks + 1</code>. In the other order you would take away the need of the wrong week.', answer: IMP + R`from workshop import case, need_from, friday, on_paper, judge

def lasts(stock, need):
    """stock 500, need 200 per week: 2.5"""
    weeks = 0
    while weeks < len(need) and stock >= need[weeks]:
        stock = stock - need[weeks]
        weeks = weeks + 1
    return weeks + (stock / need[weeks] if weeks < len(need) else 0)

c = case()                      # names, rate, stock, orders, past ... on the Friday of week 36
need = need_from(c)             # forecast plus promised orders, 8 bags x 12 weeks
make = friday(c.stock, need, c.rate)
for p in np.argsort([lasts(s, row) for s, row in zip(c.stock, need)]):
    print(c.names[p].ljust(18), "lasts", round(lasts(c.stock[p], need[p]), 1), "weeks. Make", int(make[p]))
bill = judge(on_paper(c), need, c.stock, c.rate)
print("\nTwelve Fridays on paper:", round(bill.cost), "pounds,", bill.starts, "starts")`, done: 'The red lunch bags and the Polkadot bags are nearly gone, so they fill the first week. The function <code>friday</code> in <code>workshop.py</code> is his rule, line by line.' },
    { files: 1, task: 'The board saves your plan in the file <code>myplan.csv</code>. Let the judge look at it, and compare it with Mr. Hale. Put the cost of your plan into <code>mine</code> and the most hours in one week into <code>most</code>.', start: IMP + R`from workshop import case, need_from, on_paper, judge

c = case()
need = need_from(c)
plan = pd.read_csv("myplan.csv", index_col="code").to_numpy(float)
hale = judge(on_paper(c), need, c.stock, c.rate)

mine =
most =
print("Mr. Hale", round(hale.cost), " you", round(mine), " most hours", round(most, 1))`, check: R`
j = judge(plan, need, c.stock, c.rate)
assert abs(mine - j.cost) < 1e-6, "judge(plan, need, c.stock, c.rate).cost"
assert abs(most - j.hours.max()) < 1e-6, "The judge also gives you .hours, one number per week. Take the largest."
assert most <= 38.05, "One week has more than 38 hours. Change it on the board."
if j.late > 800: raise AssertionError("Many bags are late on paper already. Go back to the board: which rows are red?")`, hint: '<code>bill = judge(plan, need, c.stock, c.rate)</code>, then <code>bill.cost</code> and <code>bill.hours.max()</code>.', answer: IMP + R`from workshop import case, need_from, on_paper, judge

c = case()
need = need_from(c)
plan = pd.read_csv("myplan.csv", index_col="code").to_numpy(float)
hale = judge(on_paper(c), need, c.stock, c.rate)

bill = judge(plan, need, c.stock, c.rate)
mine = bill.cost
most = bill.hours.max()
print("Mr. Hale", round(hale.cost), " you", round(mine), " most hours", round(most, 1))`, done: 'If you see the same cost for both, you have not saved a plan yet: without one, the file contains Mr. Hale\'s. Write your number down. You will meet the solver\'s in two steps.' },
    { files: 1, task: 'Build the small model. Add the two rules and the goal. A start costs £20, a bag 1 penny a week.', start: IMP + R`from model import Model, total

need = [700, 1500, 600, 800]
weeks = range(4)

m = Model("one bag")
start = m.vars("start", weeks, high=1, whole=True)
part = {(t, u): m.var(f"part {t} {u}") for u in weeks for t in range(u + 1)}    # made in t for week u

for u in weeks:
    m.add(                                                  )       # each need is made completely
for t, u in part:
    m.add(                                                  )       # only in a week with a start
m.min(                                                      )
m.solve()
print(round(m.value, 2), [int(start[t].value) for t in weeks])`, check: R`
from itertools import product
def by_hand(s):
    c = 20 * sum(s)
    for u in range(4):
        t = max(t for t in range(u + 1) if s[t])
        c += .01 * [700, 1500, 600, 800][u] * (u - t)
    return c
best_ = min(by_hand((1,) + s) for s in product((0, 1), repeat=3))
assert m.value is not None, "The model has no solution. Look at the signs of the rules."
assert abs(m.value - best_) < 1e-6, f"The best of all 8 plans costs {best_:.2f}. Your model says {m.value:.2f}."
assert [round(start[t].value) for t in range(4)] == [1, 1, 0, 0]`, hint: 'Rule 1: <code>total(part[t, u] for t in range(u + 1)) == 1</code>. Rule 2: <code>part[t, u] &lt;= start[t]</code>. The bags of <code>part[t, u]</code> wait <code>u - t</code> weeks.', answer: IMP + R`from model import Model, total

need = [700, 1500, 600, 800]
weeks = range(4)

m = Model("one bag")
start = m.vars("start", weeks, high=1, whole=True)
part = {(t, u): m.var(f"part {t} {u}") for u in weeks for t in range(u + 1)}    # made in t for week u

for u in weeks:
    m.add(total(part[t, u] for t in range(u + 1)) == 1)             # each need is made completely
for t, u in part:
    m.add(part[t, u] <= start[t])                                   # only in a week with a start
m.min(total(20 * start[t] for t in weeks) + total(part[t, u] * (0.01 * need[u] * (u - t)) for t, u in part))
m.solve()
print(round(m.value, 2), [int(start[t].value) for t in weeks])`, done: 'The check has also tried all 8 possible plans by hand. The model found the same one. Now you may trust the brick.' },
    { files: 1, wait: 90, task: 'The same two rules for all eight bags, and the hours of the team. Complete the three lines. The program needs some seconds.', start: IMP + R`from model import Model, total
from workshop import case, need_from, forecast, judge

c = case()
B, W = range(8), range(12)
need = need_from(c)
need[:, -1] += 2 * forecast(c.past)                   # two weeks of stock must be left at the end
later = np.maximum(0, np.cumsum(need, axis=1) - c.stock[:, None])
make = np.diff(later, axis=1, prepend=0)              # what the old stock does not cover

m = Model("workshop")
start = {(p, t): m.var(f"start {p} {t}", high=1, whole=True) for p in B for t in W}
part = {(p, t, u): m.var(f"part {p} {t} {u}") for p in B for u in W for t in range(u + 1) if make[p, u] > 0}

for p in B:
    for u in W:
        if make[p, u] > 0:
            m.add(                                                                    )
for p, t, u in part:
    m.add(                                      )
for t in W:
    sewing = total(part[p, t, u] * (make[p, u] / c.rate[p]) for p in B for u in range(t, 12) if make[p, u] > 0)
    m.add(                                                                    )

m.min(total(20 * s for s in start.values()) + total(x * (0.01 * make[p, u] * (u - t)) for (p, t, u), x in part.items()))
m.solve(gap=0.04, seconds=60)
plan = np.array([[sum(part[p, t, u].value * make[p, u] for u in range(t, 12) if make[p, u] > 0) for t in W] for p in B])
bill = judge(plan, need_from(c), c.stock, c.rate)
print("value", round(m.value), " bound", round(m.bound))
print("the judge says", round(bill.cost), "pounds,", bill.starts, "starts,", round(bill.late), "late, most hours", round(bill.hours.max(), 1))
print(pd.DataFrame(plan.round(-1).astype(int), index=c.names, columns=range(37, 49)))`, check: R`
assert m.value is not None, "The model has no solution. Is one of the rules too strict?"
assert bill.hours.max() < 38.01, "One week needs more than 38 hours. The hours are sewing plus 2 for each start in this week."
assert bill.late < 5, "Bags are late. Is each need made completely?"
old = np.maximum(0, c.stock[:, None] - np.cumsum(need, axis=1)).sum()
assert abs(m.value + .01 * (old + 2 * forecast(c.past).sum()) - bill.cost) < 1, "The model and the judge do not agree. Does a part need a start in its week?"
assert m.bound > 860, "The bound is too low. Use one rule part <= start for each part."
assert 960 < bill.cost < 1060, f"The plan costs {bill.cost:.0f}. It should be near ${plain(PS.cost)}."`, hint: 'Rule 1: <code>total(part[p, t, u] for t in range(u + 1)) == 1</code>. Rule 3: <code>sewing + 2 * total(start[p, t] for p in B) &lt;= 38</code>.', answer: IMP + R`from model import Model, total
from workshop import case, need_from, forecast, judge

c = case()
B, W = range(8), range(12)
need = need_from(c)
need[:, -1] += 2 * forecast(c.past)                   # two weeks of stock must be left at the end
later = np.maximum(0, np.cumsum(need, axis=1) - c.stock[:, None])
make = np.diff(later, axis=1, prepend=0)              # what the old stock does not cover

m = Model("workshop")
start = {(p, t): m.var(f"start {p} {t}", high=1, whole=True) for p in B for t in W}
part = {(p, t, u): m.var(f"part {p} {t} {u}") for p in B for u in W for t in range(u + 1) if make[p, u] > 0}

for p in B:
    for u in W:
        if make[p, u] > 0:
            m.add(total(part[p, t, u] for t in range(u + 1)) == 1)
for p, t, u in part:
    m.add(part[p, t, u] <= start[p, t])
for t in W:
    sewing = total(part[p, t, u] * (make[p, u] / c.rate[p]) for p in B for u in range(t, 12) if make[p, u] > 0)
    m.add(sewing + 2 * total(start[p, t] for p in B) <= 38)

m.min(total(20 * s for s in start.values()) + total(x * (0.01 * make[p, u] * (u - t)) for (p, t, u), x in part.items()))
m.solve(gap=0.04, seconds=60)
plan = np.array([[sum(part[p, t, u].value * make[p, u] for u in range(t, 12) if make[p, u] > 0) for t in W] for p in B])
bill = judge(plan, need_from(c), c.stock, c.rate)
print("value", round(m.value), " bound", round(m.bound))
print("the judge says", round(bill.cost), "pounds,", bill.starts, "starts,", round(bill.late), "late, most hours", round(bill.hours.max(), 1))
print(pd.DataFrame(plan.round(-1).astype(int), index=c.names, columns=range(37, 49)))`, done: 'The judge gives £86 more than the model. It is the same amount in every plan: the shelf cost of the old stock and of the two weeks that must be left. Your model and your judge agree. The function <code>best</code> in <code>workshop.py</code> is this model with a few additions: late bags for a price, a safety stock, and other hours.' },
    { files: 1, wait: 60, task: 'Take the two plans for twelve weeks, and play them against <code>c.real</code>. Put the four costs into a table <code>costs</code> with the rows <code>hale</code> and <code>solver</code> and the columns <code>paper</code> and <code>real</code>.', start: IMP + R`from workshop import case, need_from, forecast, on_paper, best, judge

c = case()
need = need_from(c)
plans = {"hale": on_paper(c),
         "solver": best(c.stock, need, c.rate, end=2 * forecast(c.past), late_ok=False, gap=0.04)[0]}
costs = pd.DataFrame(index=["hale", "solver"], columns=["paper", "real"], dtype=float)
for who, plan in plans.items():
    costs.loc[who, "paper"] =
    costs.loc[who, "real"] =
    print(who, "late bag-weeks in the real weeks:", round(judge(plan, c.real, c.stock, c.rate).late))
print(costs.round())`, check: R`
assert abs(costs.loc["hale", "paper"] - ${plain(PH.cost, 4)}) < .5, "On paper means against need."
assert abs(costs.loc["hale", "real"] - ${plain(RH.cost, 4)}) < .5, "The real weeks are in c.real."
assert costs.loc["solver", "real"] > costs.loc["solver", "paper"] + 200, "Take the plan of the solver for the second row."`, hint: '<code>judge(plan, need, c.stock, c.rate).cost</code> and the same with <code>c.real</code>.', answer: IMP + R`from workshop import case, need_from, forecast, on_paper, best, judge

c = case()
need = need_from(c)
plans = {"hale": on_paper(c),
         "solver": best(c.stock, need, c.rate, end=2 * forecast(c.past), late_ok=False, gap=0.04)[0]}
costs = pd.DataFrame(index=["hale", "solver"], columns=["paper", "real"], dtype=float)
for who, plan in plans.items():
    costs.loc[who, "paper"] = judge(plan, need, c.stock, c.rate).cost
    costs.loc[who, "real"] = judge(plan, c.real, c.stock, c.rate).cost
    print(who, "late bag-weeks in the real weeks:", round(judge(plan, c.real, c.stock, c.rate).late))
print(costs.round())`, done: 'Your solver may find another plan than ours, so its row can differ by some pounds. The message is the same: thousands of bag-weeks too late, for both.' },
    { files: 1, wait: 240, task: 'Play the weeks 25 to 36 with the rule for each limit, and with the solver for each $z$. Collect the costs in <code>rule_cost</code> and <code>solver_cost</code>. Then choose <code>limit</code>.', start: IMP + R`from workshop import case, hale, solver, play, judge

old = case(25)                              # the Friday before week 25. No promised orders were known then
rule_cost, solver_cost = {}, {}
for number in (1, 1.25, 1.5, 1.75, 2, 2.5):
    bill = judge(play(hale(old, number), old), old.real, old.stock, old.rate)

    print("limit", number, round(bill.cost), "late", round(bill.late))
for z in (0, 0.5, 1, 1.5, 2):
    bill =

    print("z", z, round(bill.cost), "late", round(bill.late))
limit = `, check: R`
assert len(rule_cost) == 6 and abs(rule_cost[1.5] - ${plain(T[25].r.cost, 4)}) < .5, "rule_cost[number] = bill.cost"
assert len(solver_cost) == 5 and 1000 < solver_cost[1.5] < 1300, "solver(old, z) is a rule, just as hale(old, number)."
assert limit == 1.5, "Take the limit with the smallest cost."`, hint: '<code>min(rule_cost, key=rule_cost.get)</code> gives the key with the smallest value.', answer: IMP + R`from workshop import case, hale, solver, play, judge

old = case(25)                              # the Friday before week 25. No promised orders were known then
rule_cost, solver_cost = {}, {}
for number in (1, 1.25, 1.5, 1.75, 2, 2.5):
    bill = judge(play(hale(old, number), old), old.real, old.stock, old.rate)
    rule_cost[number] = bill.cost
    print("limit", number, round(bill.cost), "late", round(bill.late))
for z in (0, 0.5, 1, 1.5, 2):
    bill = judge(play(solver(old, z), old), old.real, old.stock, old.rate)
    solver_cost[z] = bill.cost
    print("z", z, round(bill.cost), "late", round(bill.late))
limit = min(rule_cost, key=rule_cost.get)`, done: 'The solver has made 60 plans while you were waiting. Its numbers can differ a little from our table on another computer. The limit of 1.5 weeks is the same everywhere.' },
    { files: 1, wait: 90, task: 'The exam, with <code>case(37)</code>: Mr. Hale, his rule with the limit 1.5, and the solver with z = 1.5. Put the three costs into <code>result</code>.', start: IMP + R`from workshop import case, hale, solver, play, judge

c = case(37)
ways = {"Mr. Hale": hale(c),
        "with the limit":            ,
        "solver":                    }
result = {}
for name, rule in ways.items():
    plan =
    bill = judge(plan, c.real, c.stock, c.rate)
    result[name] = bill.cost
    print(name.ljust(15), round(bill.cost), "pounds ", bill.starts, "starts ", round(bill.late), "late")`, check: R`
assert abs(result["Mr. Hale"] - ${plain(T[37].h.cost, 4)}) < .5, "play(rule, c) gives the plan of the twelve Fridays."
assert abs(result["with the limit"] - ${plain(T[37].r.cost, 4)}) < .5, "hale(c, 1.5)"
assert 1000 < result["solver"] < 1300, "solver(c, 1.5)"`, hint: '<code>hale(c, 1.5)</code>, <code>solver(c, 1.5)</code> and <code>play(rule, c)</code>.', answer: IMP + R`from workshop import case, hale, solver, play, judge

c = case(37)
ways = {"Mr. Hale": hale(c),
        "with the limit": hale(c, 1.5),
        "solver": solver(c, 1.5)}
result = {}
for name, rule in ways.items():
    plan = play(rule, c)
    bill = judge(plan, c.real, c.stock, c.rate)
    result[name] = bill.cost
    print(name.ljust(15), round(bill.cost), "pounds ", bill.starts, "starts ", round(bill.late), "late")`, done: 'One sentence more, and the pencil draws level with the solver. The number of late bags is the same as before for the rule, and larger for the solver.' },
    { files: 1, task: 'Play Mr. Hale and the rule with the limit in all three tests (first weeks 13, 25 and 37). For each way, <code>fixed</code> is the mean cost without the late bags, and <code>late</code> the mean number of late bag-weeks. At which <code>price</code> per bag and week do both cost the same?', start: IMP + R`from workshop import case, hale, play, judge

fixed, late = {}, {}
for name, limit in (("hale", 99), ("limit", 1.5)):
    bills = []
    for first in (13, 25, 37):
        c = case(first)
        bills.append(judge(play(hale(c, limit), c), c.real, c.stock, c.rate))
    late[name] = np.mean([b.late for b in bills])
    fixed[name] =
price =
print(fixed, late, round(price, 2))`, check: R`
assert abs(late["hale"] - ${plain(AVL('h'), 4)}) < .5
assert abs(fixed["hale"] - ${plain(AVG('h') - .1 * AVL('h'), 4)}) < .5 and abs(fixed["limit"] - ${plain(AVG('r') - .1 * AVL('r'), 4)}) < .5, "Take 0.10 for each late bag-week away from the cost."
assert abs(price - ${plain(B1, 6)}) < .005, "fixed['hale'] + price * late['hale'] == fixed['limit'] + price * late['limit']. Solve it for price."`, hint: 'The difference of the fixed costs, divided by the difference of the late bags.', answer: IMP + R`from workshop import case, hale, play, judge

fixed, late = {}, {}
for name, limit in (("hale", 99), ("limit", 1.5)):
    bills = []
    for first in (13, 25, 37):
        c = case(first)
        bills.append(judge(play(hale(c, limit), c), c.real, c.stock, c.rate))
    late[name] = np.mean([b.late for b in bills])
    fixed[name] = np.mean([b.cost - 0.10 * b.late for b in bills])
price = (fixed["hale"] - fixed["limit"]) / (late["limit"] - late["hale"])
print(fixed, late, round(price, 2))`, done: 'You did not have to know the price of a late bag. You only had to know on which side of 86 pence it is. This trick works in many meetings.' },
    { files: 1, wait: 120, task: 'Ask the model four questions, all on paper: as today, 40 hours, 46 hours, and changes in one hour for £10. Put the values into <code>value</code>. Then <code>hour</code>: what is one more hour worth, if you compare 38 with 40 hours a week for twelve weeks?', start: IMP + R`from workshop import case, need_from, forecast, best

c = case()
questions = {"today": {}, "40 hours": {"hours": 40}, "46 hours": {"hours": 46},
             "fast changes":                           }
value = {}
for name, other in questions.items():
    plan, m = best(c.stock, need_from(c), c.rate, end=2 * forecast(c.past), late_ok=False, **other)
    value[name] = m.value
    print(name.ljust(13), round(m.value), " bound", round(m.bound))
hour =
print("one more hour:", round(hour, 2))`, check: R`
assert set(value) == {"today", "40 hours", "46 hours", "fast changes"}
assert 940 < value["today"] < 1080 and value["46 hours"] <= value["today"] + 1
assert 640 < value["fast changes"] < 740, 'The names are setup and start: {"setup": 1, "start": 10}.'
assert abs(hour - (value["today"] - value["40 hours"]) / 24) < 1e-6, "Two hours in each of twelve weeks are 24 hours."`, hint: '<code>{"setup": 1, "start": 10}</code>. The stars in <code>**other</code> hand over the names and values of a dictionary.', answer: IMP + R`from workshop import case, need_from, forecast, best

c = case()
questions = {"today": {}, "40 hours": {"hours": 40}, "46 hours": {"hours": 46},
             "fast changes": {"setup": 1, "start": 10}}
value = {}
for name, other in questions.items():
    plan, m = best(c.stock, need_from(c), c.rate, end=2 * forecast(c.past), late_ok=False, **other)
    value[name] = m.value
    print(name.ljust(13), round(m.value), " bound", round(m.bound))
hour = (value["today"] - value["40 hours"]) / 24
print("one more hour:", round(hour, 2))`, done: 'Look at the bounds, too. The first plan may still be 3% too expensive, so the value of an hour is only roughly known: one or two pounds. For the decision about a Saturday, this is more than exact enough.' },
    { files: 1, wait: 90, task: 'Write Mr. Hale\'s wish as a rule: in each week at most two starts. The function <code>also</code> gets the model and its starts <code>y[p, t]</code>, with p from 0 to 7 and t from 0 to 11.', start: IMP + R`from model import total
from workshop import case, need_from, forecast, best, judge

def two(m, y):
    for t in range(12):
        m.add(                                        )

c = case()
need, end = need_from(c), 2 * forecast(c.past)
plan, m = best(c.stock, need, c.rate, end=end, late_ok=False, also=two)
print(round(m.value), " bound", round(m.bound))
print("starts per week:", (plan > 0).sum(axis=0))`, check: R`
assert (plan > 0).sum(axis=0).max() <= 2, "One week has more than two starts."
assert 960 < m.value < 1110, "The plan is much more expensive than it should be. Is the rule for each week separately?"`, hint: '<code>total(y[p, t] for p in range(8)) &lt;= 2</code>', answer: IMP + R`from model import total
from workshop import case, need_from, forecast, best, judge

def two(m, y):
    for t in range(12):
        m.add(total(y[p, t] for p in range(8)) <= 2)

c = case()
need, end = need_from(c), 2 * forecast(c.past)
plan, m = best(c.stock, need, c.rate, end=end, late_ok=False, also=two)
print(round(m.value), " bound", round(m.bound))
print("starts per week:", (plan > 0).sum(axis=0))`, done: 'One line of code, and the wish is part of the plan. Mr. Hale would like to see this line on your screen while you write it.' },
    { files: 1, wait: 60, task: 'From the plan for twelve weeks: how many meters of cloth does each pattern need in the weeks 41 to 44 (columns 4 to 7)? The printer sells rolls of 100 m. Then <code>webbing</code>, the meters for all bags together.', start: IMP + R`from workshop import case, need_from, forecast, best

c = case()
plan, m = best(c.stock, need_from(c), c.rate, end=2 * forecast(c.past), late_ok=False, gap=0.04)
one = pd.read_csv("materials.csv", dtype={"code": str})        # meters or pieces for one bag

pieces =                                     # bags of each pattern in the weeks 41 to 44
cloth =
rolls =
webbing =
print(pd.DataFrame({"bag": c.names, "pieces": pieces, "cloth": cloth, "rolls": rolls}))
print("webbing:", round(webbing), "m")`, check: R`
assert np.allclose(pieces, plan[:, 4:8].sum(axis=1)), "Week 37 is column 0, so the weeks 41 to 44 are the columns 4 to 7."
assert np.allclose(np.asarray(cloth, float), pieces * one.cloth), "Pieces times the cloth for one bag."
assert np.allclose(np.asarray(rolls, float), np.ceil(np.round(pieces * one.cloth / 100, 9))), "Half a roll does not exist. Round up."
assert abs(webbing - (pieces * one.webbing).sum()) < 1e-6, "One number for all bags."`, hint: '<code>plan[:, 4:8].sum(axis=1)</code>, <code>np.ceil(cloth / 100)</code>, and for the webbing the dot product <code>pieces @ one.webbing</code>.', answer: IMP + R`from workshop import case, need_from, forecast, best

c = case()
plan, m = best(c.stock, need_from(c), c.rate, end=2 * forecast(c.past), late_ok=False, gap=0.04)
one = pd.read_csv("materials.csv", dtype={"code": str})        # meters or pieces for one bag

pieces = plan[:, 4:8].sum(axis=1)            # bags of each pattern in the weeks 41 to 44
cloth = pieces * one.cloth
rolls = np.ceil(cloth / 100)
webbing = pieces @ one.webbing
print(pd.DataFrame({"bag": c.names, "pieces": pieces, "cloth": cloth, "rolls": rolls}))
print("webbing:", round(webbing), "m")`, done: 'A plan becomes a purchase order. If your solver found another plan than ours, some patterns have other numbers. This alone tells you how careful you must be with cloth that fits only one bag.' },
    { files: 1, task: 'Draw the chart with four bars, in pounds per year. The means of the three tests are given. Sort them so that the message is clear, and write the message as the title.', start: IMP + R`import matplotlib.pyplot as plt

twelve_weeks = {"Today": ${plain(AVG('h'))}, "Software": ${plain(AVG('s'))}, "Rule with limit": ${plain(AVG('r'))}, "Limit and faster changes": ${plain(AVG('qr'))}}
software = 6000                                  # pounds a year, only for one of the bars

year =
fig, ax = plt.subplots(figsize=(7, 3.2))
ax.barh(list(year), list(year.values()))
ax.set_title("")
ax.set_xlabel("pounds a year")
plt.show()`, check: R`
assert len(year) == 4 and abs(year["Today"] - ${plain(AVG('h'))} * 52 / 12) < 1, "Multiply by 52 / 12."
assert abs(year["Software"] - (${plain(AVG('s'))} * 52 / 12 + 6000)) < 1, "The software costs £6,000 a year on top."
assert any(ax.get_title(loc=side) for side in ("left", "center", "right")), "The chart needs a title that says what you see."`, hint: '<code>year = {k: v * 52 / 12 for k, v in twelve_weeks.items()}</code>, then add the price of the software to its bar.', answer: IMP + R`import matplotlib.pyplot as plt

twelve_weeks = {"Today": ${plain(AVG('h'))}, "Software": ${plain(AVG('s'))}, "Rule with limit": ${plain(AVG('r'))}, "Limit and faster changes": ${plain(AVG('qr'))}}
software = 6000                                  # pounds a year, only for one of the bars

year = {k: v * 52 / 12 for k, v in twelve_weeks.items()}
year["Software"] += software
year = dict(sorted(year.items(), key=lambda x: x[1]))
fig, ax = plt.subplots(figsize=(7, 3.2))
bars = ax.barh(list(year), list(year.values()), color=["#0a7550", "#0a7550", "#a8a8a8", "#b83a1c"])
ax.bar_label(bars, fmt="£{:,.0f}", padding=4)
ax.set_xlim(0, 13500)
ax.set_title("One new sentence saves 18%, faster changes even more. Software does not", loc="left")
ax.set_xlabel("starts, shelves, late bags and software, pounds a year")
plt.tight_layout()
plt.show()`, done: 'The longest bar is the one that the nephew wanted to buy. You do not have to write this on the page. Everybody sees it.' }],
  handoff: ['home', 'You have finished stage 3. You can plan a year, a week and a machine, write a model that a computer can solve, and say honestly when it helps. Take the exam of this stage on the path. Stage 4 opens the solver: what a shadow price is, how yes-or-no decisions are really found, where warehouses should stand, and which way a truck should take.'],
  figs: {
    weeks(b) { figure(b, 'Hours of sewing in each week', 'What customers wanted, in hours of the team. Then the plan for the weeks 37 to 48. The line is what is left when three changes are made.'); const V = [...WORK.slice(0, 36), ...PLANH];
      plot(b, 250, w => { const f = frame(w, 250, [0, 49, [1, 12, 24, 36, 48], 'week'], [0, 60, [0, 20, 40, 60], 'hours'], 40), bw = Math.max(3, (f.X(1) - f.X(0)) * .7), known = sum(F.map((x, p) => x / C.rate[p])); return f.grid + V.map((v, i) => { const x = f.X(i + 1) - bw / 2, y = f.Y(v), h = f.Y(0) - y; return i < 36 ? `<rect x="${x}" y="${y}" width="${bw}" height="${h}" fill="var(--navy)" opacity=".75"/>` : `<rect x="${x}" y="${f.Y(Math.min(v, known))}" width="${bw}" height="${f.Y(0) - f.Y(Math.min(v, known))}" fill="var(--teal)"/>${v > known + .01 ? `<rect x="${x}" y="${y}" width="${bw}" height="${f.Y(known) - y}" fill="var(--hot)"/>` : ''}`; }).join('') + `<path d="M${f.X(0)} ${f.Y(32)}H${f.X(49)}" stroke="var(--ink)" stroke-width="1.500" stroke-dasharray="5 4"/>`; }, 'Bars: hours of sewing in 36 past weeks, between 11 and 55, and twelve planned weeks of 30 hours, week 40 with 56', true);
      b.append(legend([['Past weeks', 'var(--navy)'], ['Forecast', 'var(--teal)'], ['Promised orders', 'var(--hot)'], ['32 hours: 38 minus three changes', 'var(--ink)']])); },
    board(b) { figure(b, 'The board', 'Choose how long a lot shall last, then tap a week to start a bag there. Tap again to take it away. Large number: bags made. Small number: the shelf on Friday evening. If a week is too short, the emptiest shelf comes first.'); b.classList.add('wbox'); let k = 4; const REST = 99, tok = Save.get('p3.tok') || S.zero(), host = el('<div></div>'), say = el('<p class="say" role="status"></p>'), far = NEED.map((r, p) => [...r, ...Array(9).fill(F[p])]);
      const lots = () => { const plan = S.zero(), s = [...C.stock]; for (let t = 0; t < 12; t++) { const on = tok.map((_, p) => p).filter(p => tok[p][t]).sort((a, b) => (tok[a][t] === REST) - (tok[b][t] === REST) || s[a] / F[a] - s[b] / F[b]); let left = 38 - 2 * on.length; for (const p of on) { const x = tok[p][t] === REST ? 1e9 : Math.max(10, 10 * Math.ceil((sum(far[p].slice(t, t + tok[p][t])) - s[p]) / 10 - 1e-9)), q = 10 * Math.floor(Math.max(0, Math.min(x, left * C.rate[p])) / 10 + 1e-9); plan[p][t] = q; left -= q / C.rate[p]; } for (let p = 0; p < 8; p++) s[p] += plan[p][t] - NEED[p][t]; } return plan; };
      const go = keep => { const plan = lots(), j = jp(plan), end = ENDP(j) / FALL, none = !j.starts; if (keep) { Save.set('p3.tok', tok); Save.set('p3.plan', none ? null : plan); } const at = document.activeElement?.dataset?.c; host.innerHTML = grid(plan, j, tok); if (at && host.contains(document.activeElement) === false) $(`[data-c="${at}"]`, host)?.focus({ preventScroll: true });
        say.innerHTML = none ? 'The board is empty. Which shelf is empty first?' : `<b>${gbp(j.cost)}</b>: ${j.starts} starts, ${fmt(j.shelf)} bags on the shelf, ${fmt(j.late)} bag-weeks too late. At the end the shelves last <b>${fmt(end, 1)}</b> weeks. ${j.late > 800 ? 'Look at the red numbers first.' : end < 1.9 ? 'Mr. Hale leaves 2 weeks. Fill the last weeks, or the comparison is not fair.' : j.cost < PH.cost ? `Mr. Hale needs ${gbp(PH.cost)}. <b>You are better.</b>` : `Mr. Hale needs ${gbp(PH.cost)}.`}`; };
      host.onclick = e => { const c = e.target.closest('[data-c]'); if (!c) return; const [p, t] = c.dataset.c.split('-').map(Number); tok[p][t] = tok[p][t] ? 0 : k; go(true); $(`[data-c="${p}-${t}"]`, host)?.focus({ preventScroll: true }); };
      const clear = el('<button type="button">Empty the board</button>'); clear.onclick = () => { tok.forEach(r => r.fill(0)); go(true); };
      controls(b, seg('A lot lasts', [...[2, 3, 4, 6, 8].map(n => [String(n), n + ' weeks']), [String(REST), 'The rest of the week']], '4', v => { k = +v; })); b.append(host, say); controls(b, clear); go(false); },
    plans(b) { figure(b, 'Three plans for twelve weeks', 'The same table as the board. Choose a plan, and what the customers do.'); b.classList.add('wbox'); let who = 'hale', real = false; const mine = Save.get('p3.plan'), P = { hale: HP, solver: PL.paper, mine }, host = el('<div></div>'), say = el('<p class="say" role="status"></p>'), go = () => { const plan = P[who], j = (real ? jr : jp)(plan); host.innerHTML = grid(plan, j); say.innerHTML = `<b>${gbp(j.cost)}</b>: ${j.starts} starts, ${fmt(j.shelf)} bags on the shelf, ${fmt(j.late)} bag-weeks too late. ${fmt(Math.max(0, HRS - sum(j.hours)))} hours stay free.`; };
      controls(b, seg('Plan', [['hale', 'Mr. Hale'], ['solver', 'Solver'], ...(mine ? [['mine', 'You']] : [])], who, v => { who = v; go(); }), seg('Customers', [['paper', 'As in the forecast'], ['real', 'What really came']], 'paper', v => { real = v === 'real'; go(); })); b.append(host, say); go(); },
    shelf(b) { figure(b, 'One shelf, three ways', 'Bags on the shelf on Friday evening, weeks 37 to 48, with the real customers. Below zero, customers wait.'); let p = 7; const W = [['Mr. Hale', T[37].h, 'navy'], ['Rule with the limit', T[37].r, 'teal'], ['Solver', T[37].s, 'hot']], say = el('<p class="say" role="status"></p>'), draw = plot(b, 270, w => { const all = W.flatMap(x => x[1].stock[p]).concat(C.stock[p]), top = Math.ceil(Math.max(...all) / 1000) * 1000, low = Math.floor(Math.min(0, ...all) / 500) * 500, tick = []; for (let v = low; v <= top; v += top - low > 2500 ? 1000 : 500) tick.push(v); const f = frame(w, 270, [36, 48, [36, 40, 44, 48], 'week'], [low, top, tick, 'bags'], 52); return f.grid + `<path d="M${f.X(36)} ${f.Y(0)}H${f.X(48)}" stroke="var(--ink)" stroke-width="1.500"/>` + W.map(([, j, c]) => `<path data-k="${c}" d="${[C.stock[p], ...j.stock[p]].map((v, i) => (i ? 'L' : 'M') + f.X(36 + i) + ' ' + f.Y(v)).join('')}" fill="none" stroke="var(--${c})" stroke-width="2.500" stroke-linejoin="round"/>`).join(''); }, 'Three lines: the shelf of one bag under three ways of planning'), go = () => { draw(); say.innerHTML = `<b>${NAMES[p]}</b>, bag-weeks too late: ` + W.map(([n, j]) => `${n} ${fmt(sum(j.stock[p].map(v => Math.max(-v, 0))))}`).join(', ') + `. Forecast for twelve weeks ${fmt(F12[p])}, real ${fmt(REAL12[p])}.`; };
      b.append(legend(W.map(([n, , c]) => [n, `var(--${c})`])), say); controls(b, seg('Bag', NAMES.map((n, i) => [String(i), n]), '7', v => { p = +v; go(); })); go(); },
    late(b) { figure(b, 'What does a late bag cost?', 'Mean cost of the three tests for twelve weeks. Move the price of one bag that is one week late.'); let v = 10; const W = [['Mr. Hale', 'h', 'navy'], ['Rule with the limit', 'r', 'teal'], ['Solver', 's', 'hot']], at = (k, p) => AVG(k) + (p / 100 - .1) * AVL(k), say = el('<p class="say" role="status"></p>'), draw = plot(b, 270, w => { const f = frame(w, 270, [0, 120, [0, 20, 40, 60, 80, 100, 120], 'pence for a bag that is one week late'], [1000, 2000, [1000, 1250, 1500, 1750, 2000], '', x => '£' + fmt(x)], 58); return f.grid + W.map(([, k, c]) => `<path d="M${f.X(0)} ${f.Y(at(k, 0))}L${f.X(120)} ${f.Y(at(k, 120))}" stroke="var(--${c})" stroke-width="2.500"/>`).join('') + `<path data-k="v" d="M${f.X(v)} ${f.Y(1000)}V${f.Y(2000)}" stroke="var(--ink)" stroke-dasharray="4 4"/>` + W.map(([, k, c]) => `<circle data-k="${k}" cx="${f.X(v)}" cy="${f.Y(at(k, v))}" r="6" fill="var(--${c})"/>`).join(''); }, 'Three rising lines. Mr. Hale starts highest and rises slowest'), go = () => { draw(); const L = W.map(([n, k]) => [n, at(k, v)]).sort((a, c) => a[1] - c[1]); say.innerHTML = `At ${v} pence: ` + L.map(([n, x], i) => (i ? '' : '<b>') + `${n} ${gbp(x)}` + (i ? '' : '</b>')).join(', ') + '.'; }; b.append(legend(W.map(([n, , c]) => [n, `var(--${c})`])), say); controls(b, range('Price of a week too late, pence', { min: 0, max: 120, step: 2, value: v }, x => { v = x; go(); })); go(); },
    talk(b) { figure(b, 'Five sentences', 'Mr. Hale speaks. What do you say?'); let i = 0; const host = el('<div class="talk"></div>'), T5 = [
      ['For thirty years I have filled every week. A team that stands still earns nothing.', [['A week that is full of the wrong bags earns nothing either. Your last short lot costs £20 and is on the shelf for weeks. What would the team do with three free hours?', 1, 'You used his own word, gave him a number that he can check, and asked him something that only he can answer.'], ['The data clearly show that you are wrong.', 0, 'He was careful for thirty years, and his plan is nearly never late. "Wrong" ends the talk.'], ['You are right, full weeks are good.', 0, 'Kind, but not true. It is the one thing that costs money here, and Mrs. Moss has asked you to say it.']]],
      ['A computer has never sewn a bag. It does not know what thread does on a Monday.', [['True. What does it not know? Tell me, and I will write it into the plan.', 1, 'This is how you got the rule "at most two patterns". He knows things that are in no table.'], ['It does not have to know. The mathematics is the same.', 0, 'The mathematics is only as good as the rules that somebody has told it.'], ['We could put sensors on the machines.', 0, 'Perhaps one day. Now he feels that you have not listened.']]],
      ['And if your forecast is wrong?', [['It will be wrong, by about 20% for a single bag. That is why we tested with real weeks, and why you still go to the shelves every Friday.', 1, 'You named the size of the error before he found it. This makes the rest believable.'], ['Our forecast was the best of four methods.', 0, 'True, and no answer. The best of four can still be wrong by 20%.'], ['With better software it would be right.', 0, 'The test showed the opposite: also the solver stands on the same forecast.']]],
      ['So your clever computer was not better than my rule.', [['Not better than your rule with one more sentence. We tested it three times, and it was a draw.', 1, 'Short, true, and without an excuse. It also contains the one thing that you want from him.'], ['In theory it is better by 14%.', 0, 'On paper, yes. The customers were not on paper.'], ['With more time I could make it win.', 0, 'Perhaps, with the same three tests until one fits. K2 has a word for this.']]],
      ['And who decides when I do not want to follow this limit?', [['You do. Write down the week and the reason. After three months we look at the list together.', 1, 'He keeps the control, and you get data about the cases where he knows more than the rule. People accept a rule more easily if they may change it a little.'], ['Nobody. A rule only works if everybody follows it.', 0, 'Then he will break it silently, and you will never learn why.'], ['Mrs. Moss.', 0, 'Now it is a question of power, and no longer of bags.']]]];
      const ORDER = [[1, 0, 2], [0, 2, 1], [2, 1, 0], [1, 2, 0], [1, 0, 2]];
      const show = () => { const [q, A] = T5[i], o = ORDER[i]; host.innerHTML = `<p class="soft">${i + 1} of 5</p><blockquote>“${q}”</blockquote><div class="opts">${o.map(k => `<button type="button" data-k="${k}">${A[k][0]}</button>`).join('')}</div><p class="say" role="status"></p>`; const say = $('.say', host); host.onclick = e => { const x = e.target.closest('[data-k]'); if (x) { const [, ok, why] = A[x.dataset.k]; $$('[data-k]', host).forEach(y => y.classList.toggle('hit', y === x && !!ok)); say.innerHTML = `${ok ? tick(true) + '<b>Good.</b>' : '<b class="warn">Hm.</b>'} ${why}`; if (ok && !$('.go', host)) host.append(el(`<div class="row"><button type="button" class="go">${i < 4 ? 'Next sentence' : 'Start again'}</button></div>`)); } else if (e.target.closest('.go')) { i = (i + 1) % 5; show(); $('.opts button', host).focus({ preventScroll: true }); } }; }; b.append(host); show(); },
    paper(b) { paperBox(b, 'p3', 350, 'My answer in two sentences…'); },
    rubric(b) { rubricBox(b, 'p3', ['The first two sentences say if Mrs. Moss should buy the software, and what she should do instead.', `Something that Mr. Hale does well stands on the page, with a number, for example his ${fmt(AVL('h'))} late bag-weeks.`, 'The new sentence of his rule is written in words that he could say himself.', `The saving is the tested one (about ${pc(1 - AVG('r') / AVG('h'))}), and not the ${pc(1 - PS.cost / PH.cost)} from the paper plan.`, 'It says how the test was done: three times twelve real weeks, and the number was chosen before.', 'Faster changes are the next step, with a person, and with the free hours as the time for it.', 'It names the price at which Mr. Hale would be right, or says that the price of a late bag is only an estimate.', 'It says that the test did not include the cloth, which must be ordered four weeks before.', 'There is no model, no variable, no bound and no z on the page.', 'It ends with one decision and a date.']); } } }; }
