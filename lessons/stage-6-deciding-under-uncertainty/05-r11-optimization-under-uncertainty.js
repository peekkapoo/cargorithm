/* R11: optimization under uncertainty. The halls and the truck are invented. The eight teams use 104 real weeks of the online shop (shop.csv, source `rt2`), the prices are ours. */
{ const R = String.raw, { sum, mean } = Stat, IMP = 'import numpy as np\nimport pandas as pd\n', root = Math.sqrt,
  plain = (x, d = 0) => fmt(x, d).replace(/,/g, '').replace('−', '-'), pc = (x, d = 0) => fmt(x * 100, d) + '%',
  tab = (h, rows) => `<div class="scroll"><table>${h.some(Boolean) ? `<thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead>` : ''}<tbody>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,
  code = s => `<pre class="ex"><code>${s}</code></pre>`,
  pos = x => Math.max(0, x),
  /* the halls: cost of the second stage in one future */
  FUT = [['Quiet', .4, 100, 100], ['North grows', .25, 200, 100], ['South grows', .25, 100, 200], ['Both grow', .1, 200, 200]],
  react = (n, s, dn, ds) => { const a = pos(dn - n), b = pos(ds - s), t = Math.min(a, pos(s - ds)) + Math.min(b, pos(n - dn)); return 8 * t + 30 * (a + b - t); },
  /* the shop: 1,000 pieces per week and family, first year, from shop.csv */
  WEEKS = (() => { let o; return () => o ??= (() => { const F = {}; Store.files['shop.csv'].trim().split('\n').slice(1).forEach(l => { const q = l.includes('"') ? l.replace(/"[^"]*"/g, '_').split(',') : l.split(','), f = F[q[2]] ??= Array(104).fill(0); for (let i = 0; i < 104; i++) f[i] += (+q[4 + i] || 0) / 1000; }); const N = Object.keys(F).sort(); return { N, D: N.map(k => F[k]) }; })(); })(),
  /* skills added one after the other, always the best next one: cost per week */
  LINKS = [['no skill', 5552], ['Bags learns Paper', 5462], ['Bags learns Decoration', 5365], ['Decoration learns Light', 5290], ['Kitchen learns Decoration', 5236], ['Bags learns Christmas', 5179], ['Bags learns Toys', 5141], ['Decoration learns Garden', 5119], ['all 56 skills', 5119]],
  /* number of futures: promised and real cost, mean of 4,000 trials */
  SAMPLE = [[3, 4601, 6225], [5, 4952, 5904], [10, 5222, 5770], [20, 5383, 5675], [40, 5457, 5625]],
  /* the dial: lambda, places, average, CVaR of the worst tenth, worst week */
  DIAL = [[0, 36.4, 5552, 13035, 15590], [.1, 46.0, 5688, 10592, 12860], [.2, 48.9, 5779, 10071, 12100], [.3, 52.2, 5923, 9630, 11720], [.5, 54.3, 6055, 9387, 11420], [.7, 61.7, 6593, 9049, 10970], [1, 68.7, 7130, 8928, 11290]],
  /* the truck: names, estimated weight, reserve, price. Best loads for Gamma = 0 … 6 with the chance to be too heavy (200,000 trials) */
  LOAD = [['A', 3.2, .3, 520], ['B', 2.8, .6, 480], ['C', 4.1, .4, 640], ['D', 1.9, .1, 260], ['E', 5.0, 1.5, 900], ['F', 2.4, .2, 380], ['G', 3.6, .9, 610], ['H', 1.5, .1, 210], ['I', 2.2, .5, 340], ['J', 4.4, .4, 660]],
  GAMMA = [[[1, 2, 4, 6, 9], .4694], [[0, 1, 4, 5, 6, 7], .0908], [[0, 1, 2, 5, 6, 8], .0091], [[0, 1, 2, 4, 5], .0004], [[0, 1, 2, 5, 6, 7], 0], [[0, 1, 2, 5, 6, 7], 0], [[0, 2, 5, 6, 9], 0]];
Lessons.r11 = { code: 'R11', title: 'Optimization under uncertainty', cpim: null,
  lead: 'A plan for the average future sounds reasonable. But the average future never comes. In this lesson you put all futures into one model: 52 real weeks of an online shop, eight packing teams, and one decision that must be made before anybody knows what will happen. You also learn to plan for the bad days, and what to do if nobody knows the probabilities.',
  strands: ['math', 'sc', 'tech'],
  days: [
    ['The average never comes', ['halls', 'mean', 'stages', 'drill1'], 65, 'You will see why the best plan for the average is not the best plan on average.'],
    ['All futures in one model', ['copies', 'order', 'worth', 'drill2'], 70, 'You will write one linear model for all futures, and know what better information would be worth.'],
    ['Eight teams', ['teams', 'links', 'chain', 'drill3'], 70, 'You will plan with 52 real weeks, and find out that seven good connections are as good as all fifty-six.'],
    ['How many futures?', ['sample', 'cuts', 'tree', 'drill4'], 65, 'You will know why a model with few futures promises too much, and how to solve one with thousands.'],
    ['The bad tenth', ['tail', 'linear', 'dial', 'drill5'], 65, 'You will measure bad days with one number, put it into a linear model, and buy safety for a known price.'],
    ['Without probabilities', ['worst', 'budget', 'which', 'drill6'], 65, 'You will load a truck so that it is almost never too heavy, and pay only 10% for it.'],
    ['Open the next year', ['open', 'together', 'answers', 'drill7'], 85, 'You will test all plans on new weeks, find a dangerous assumption, and write three letters.']],
  sections: [
    { id: 'halls', lens: 'sc', title: 'Two halls, four futures', html: R`
<p>A logistics company signs contracts for storage places for one year. One hall is in the north, one in the south. A place costs <b>10 euros</b> a month. If there are too few places, pallets go to a stranger's hall for <b>30</b>. If one region is full and the other one has space, a pallet can travel for <b>8</b>. (All numbers are invented.)</p>
<p>Nobody knows the next year. But the sales team can imagine four futures:</p>
${tab(['Future', 'Chance', 'Pallets north', 'Pallets south'], [['Quiet', '40%', '100', '100'], ['The north grows', '25%', '200', '100'], ['The south grows', '25%', '100', '200'], ['Both grow', '10%', '200', '200']])}
<p>The contracts must be signed <b>now</b>. How many places in each hall?</p>
<p>What does everybody do? They calculate the average. For the north it is $0.4 \cdot 100 + 0.25 \cdot 200 + 0.25 \cdot 100 + 0.1 \cdot 200 = 135$, and for the south it is 135, too. So they rent 135 and 135. In this average future, everything fits. The plan costs $270 \cdot 10 = 2{,}700$ euros a month, and the slide looks good.</p>
<p>All our models since R1 were built in this way. We put one number for the demand, one for the time and one for the price, and the solver found the best plan <b>for these numbers</b>. In this lesson we ask what this plan is worth if the numbers are only a mean of things that may happen. And if it is worth little, how you can plan for all of them at once.</p>
<div data-ask="0"></div>` },
    { id: 'mean', lens: 'sc', title: 'What the average plan really costs', html: R`
<p>Look at the number 135 again. Will 135 pallets ever come? They will not, because it will be 100 or 200. So the plan is perfect for a year that cannot happen. Let it live through the four futures that can:</p>
${tab(['Future', 'What happens', 'Additional cost'], [['Quiet', '70 places stand empty', '0'], ['The north grows', '65 too many in the north: 35 go to the south (8 each), 30 to a stranger (30 each)', '1,180'], ['The south grows', 'the same the other way round', '1,180'], ['Both grow', '130 go to a stranger', '3,900']])}
$$2{,}700 + 0.25 \cdot 1{,}180 + 0.25 \cdot 1{,}180 + 0.1 \cdot 3{,}900 = \mathbf{3{,}680}$$
<p>The slide promised 2,700, but reality costs 36% more. This is no bad luck, because it is the average over all futures. Why do the good and the bad years not cancel? Empty places do not give money back, but missing places cost a lot. So a year with too much space is not a present for a year with too little. (It is Jensen again, from T2.)</p>
<p>So there must be a better plan. Search for it before you read on. Do you need more places than 270, or fewer?</p>
<div data-fig="halls"></div>
<p>The best plan has <b>300 places</b> in total, for example 150 and 150. It costs 3,500. You pay for 30 more places than the average plan, and save 180 euros a month.</p>
<p>Why 300? Ask what <b>one more place</b> does (S8). From 200 to 300, an additional place is used in three futures, and it saves 30 or 22 euros, on average $0.25 \cdot 30 + 0.25 \cdot 22 + 0.1 \cdot 30 = 16$. That is more than 10. After 300 it is used only if both grow, and it saves $0.1 \cdot 30 = 3$, which is less than 10. Notice that 300 is not a mean of anything. It comes from the prices and from the shape of all futures together.</p>
<div data-run="0"></div>
<div data-ask="1"></div>` },
    { id: 'stages', lens: 'math', title: 'Now, and later', html: R`
<p>We have solved this example with our hands. To solve larger ones, look at its structure. It is the same in hundreds of problems, and it has an order in time:</p>
<ol><li><b>First stage:</b> you decide something now, for all futures. Here: the places $x$.</li>
<li>Then the future opens. You see which one it is.</li>
<li><b>Second stage:</b> now you react, in the best possible way for this future. Here: which pallets travel, which go to the stranger. This reaction is called [[recourse::What you can still do after you have seen the future, to make the best of your first decision]].</li></ol>
$$\min_x \; \underbrace{10\,(x_N + x_S)}_{\text{now}} + \underbrace{\sum_s p_s\, Q_s(x)}_{\text{average of the reactions}}$$
<p>$Q_s(x)$ is the cost of the best reaction in the future $s$, if you have $x$ places. This is a [[two-stage problem::Decide something now, see the future, then react in the best way. The first decision must be good on average over all futures]]. George Dantzig, the inventor of the simplex method, described it already in 1955. {{dzg}}</p>
<p>Read the formula once more. The first decision is not judged by itself, but by how well you can still help yourself afterwards. So a good first decision keeps doors open.</p>
<p>So the most important question in practice is not a mathematical one: <b>what must really be decided now, and what can wait?</b> A hall must be rented now. The trucks for the day can wait until 7 o'clock. Whoever decides everything now throws information away. Whoever thinks that everything can wait has forgotten the contracts.</p>
<div data-ask="2"></div>` },
    { id: 'drill1', lens: 'sc', title: 'Practice: plans and futures', html: '<div data-drills="0-4"></div>' },
    { id: 'copies', lens: 'tech', title: 'One copy for each future', html: R`
<p>How do you give this to a solver? It knows only variables and rules, and no chance. In the formula there is a "best reaction" inside a "best decision", and this looks terrible. The way out is simple and a little brutal. Write the second stage <b>once for each future</b>. The places $x_N, x_S$ exist only once. But the flows get an index $s$:</p>
$$\begin{aligned} \min\ & 10\,(x_N + x_S) + \sum_s p_s\,\big(8\,t_s + 30\,o_s\big) \\ & \text{stored in the north in future } s \;\le\; x_N \qquad \text{for each } s \\ & \text{stored in the south in future } s \;\le\; x_S \qquad \text{for each } s \\ & \text{all pallets of future } s \text{ are stored somewhere} \end{aligned}$$
<p>This is an ordinary linear model, as in R2, only larger. With 2 regions and 4 futures, there are 2 variables for now and 6 for each future: 26 together. The solver sees no "chance" at all. It sees four copies of the world that share the same $x$.</p>
<p>And this sharing is the whole point. If each future had its own $x_s$, the model would fall apart into four small ones, and each would find its own perfect hall. That is the plan of somebody who can see the future. One forgotten index, or one too many, and your model is a fortune teller. The solver will not tell you.</p>
<div data-run="1"></div>
<div data-ask="3"></div>` },
    { id: 'order', lens: 'math', title: 'Three numbers, always in the same order', html: R`
<p>Such mistakes can be found, if you know which numbers are possible. Compare three costs:</p>
<ul><li><b>WS</b>, "wait and see": you may decide after you have seen the future. For the quiet year 200 places, if one region grows 300, if both grow 400. On average $0.4 \cdot 2{,}000 + 0.5 \cdot 3{,}000 + 0.1 \cdot 4{,}000 = 2{,}700$.</li>
<li><b>SP</b>, the best plan for all futures together: 3,500.</li>
<li><b>EV</b>, the plan for the average future, in the real futures: 3,680.</li></ul>
$$\boxed{\ \text{WS} \;\le\; \text{SP} \;\le\; \text{EV}\ }$$
<p>This is always true, for every problem of this kind, and the proof is short. Let $x^*$ be the best plan. In each future $s$, a plan made only for $s$ is at least as cheap as $x^*$ there. Take the average over $s$, and you get WS ≤ SP. And the average plan is <b>one</b> of the plans among which SP looks for the best one, so SP ≤ EV. $\blacksquare$</p>
<p>When is there no gap between WS and SP? If one plan is the best one in <b>every</b> future, nobody has to know the future to decide, however uncertain it is. So uncertainty alone costs nothing. It costs something only if different futures ask for different decisions. Keep this test: before you build a large model, ask whether you would do anything differently.</p>
<p>In our example, WS is exactly the 2,700 of the slide. This happens because all costs are linear and the average plan fits its average future perfectly. Remember it: <b>a plan for the average shows you the cost of somebody who can see the future.</b> And then you have to live without this gift.</p>
<div data-ask="4"></div>` },
    { id: 'worth', lens: 'sc', title: 'What is it worth to know?', html: R`
<p>The two gaps have names, and both are useful in a meeting. The first one tells you if this lesson is worth your time. <b>EV − SP = 180 euros</b> a month is the [[value of the stochastic solution::How much you save by planning with all futures in place of the average future]]. So much is it worth to think in futures. If it is small, you may save yourself the work, and plan with the average.</p>
<p>The second one tells you what a forecast may cost. <b>SP − WS = 800 euros</b> a month is the [[expected value of perfect information::How much a perfect forecast would save. No study and no forecast can be worth more]]. You know it from S8. A market study may never cost more than this. And if somebody offers a study that is right in three of four cases, it is worth much less.</p>
<p>Both depend on the prices. What happens to them if the stranger becomes cheap? Think of 12 euros, hardly more than your own place:</p>
<div data-fig="gaps"></div>
<p>There is a third way that people forget: <b>change the problem</b>. If you can sign a contract for 100 places later, for 14 euros in place of 10, only in the futures that need them, what is it worth? Put it into the model as one more variable in the second stage. Flexible contracts, shared halls, suppliers with short delivery times: all of them are ways to decide later. Often they are worth more than a better forecast.</p>
<div data-run="2"></div>
<div data-ask="5"></div>` },
    { id: 'drill2', lens: 'math', title: 'Practice: three numbers', html: '<div data-drills="5-9"></div>' },
    { id: 'teams', lens: 'data', title: 'Eight packing teams', html: R`
<p>The four futures of the sales team were invented. Where do honest futures come from? Go to the real online shop from K6. {{rt2}} Its 1,000 products belong to eight families. Each family has its own packing team, because glass, lamps and paper are packed in different ways. A team needs permanent places. A place for 1,000 pieces a week costs <b>100 pounds</b> a week, all year. If the team is too small in a week, help comes from outside, for <b>400</b>. (The weeks are real, the prices are ours.)</p>
<p>Which futures should you take? We take the <b>52 weeks of the first year</b>, and each one has the chance $\frac{1}{52}$. This is the most honest list of futures that you can have, because they have all happened.</p>
${tab(['Plan', 'Places', 'Promised, pounds a week', 'Real, on average'], [['Places for the average week', '31.1', '3,109', '5,682'], ['Places for the worst week of each team', '95.7', '9,567', '9,567'], ['Best plan for all 52 weeks', '36.4', '5,552', '<b>5,552</b>']])}
<p>The plan for the average promises 3,109 and costs 5,682. In 42 of 52 weeks it is more expensive than promised. The best plan costs 5,552.</p>
<p>Because each team works alone, this problem falls apart into eight newsvendors. The best number of places is the quantile $\frac{400 - 100}{400} = 75\%$ of the weeks of this team. No solver needed. So what have we won? Only 2.3%, and it is still terribly expensive, compared with 3,109. A better number of places does not help any more, because we have the best one. If we want more, we must change what the teams can <b>do</b> after the week has opened.</p>
<div data-run="3"></div>
<div data-ask="6"></div>` },
    { id: 'links', lens: 'sc', title: 'Teach one team a second job', html: R`
<p>In one week the paper team drowns, and the garden team has nothing to do. So teach the garden team to pack paper. Now there is a second stage that deserves its name: when the week opens, you can move work. The eight newsvendors are connected, and the model becomes a real one:</p>
<ul><li>$x_i$: places of team $i$ (now),</li>
<li>$y_{ijs}$: how much team $i$ packs of family $j$ in week $s$ (only if it has learned it),</li>
<li>$z_{js}$: help from outside.</li></ul>
<p>If every team can do everything, there are $8 \cdot 7 = 56$ additional skills to teach. The cost falls from 5,552 to <b>5,119</b>, by 8%. But teaching 56 skills is a lot of work. Which ones are worth it? Add them one after the other, always the best next one. How many do you expect to need for half of the saving?</p>
<div data-fig="links"></div>
<p>The first one, "the bag team learns paper", saves 90 pounds a week. After <b>seven</b> skills, you have everything that 56 would bring. The other 49 are worth nothing at all. Seven is no accident: you need at least seven connections to join eight teams into one network. As soon as there is a way from every team to every other one, over neighbors, all are connected.</p>
<p>And notice what the solver does with the places: it takes them away from the specialists and gives them to the teams that can do several things. A place in a flexible team is worth more.</p>
<div data-run="4"></div>
<div data-ask="7"></div>` },
    { id: 'chain', lens: 'sc', title: 'The long chain', html: R`
<p>Is this only a property of our shop? William Jordan of General Motors and Stephen Graves of MIT found the same in 1995, with car factories. {{jdg}} Their principle: <b>a little flexibility, in the right form, brings almost all of the benefit.</b> And the right form is a <b>chain</b>. Team 1 learns the job of team 2, team 2 that of team 3, …, and the last one that of the first one. Eight skills, one closed ring.</p>
<p>Why does a ring work so well, although each team has learned only <b>one</b> more job? If Christmas has too much work, and garden, its neighbor, is full, too, then garden gives a part of its own work to <b>its</b> neighbor, and has hands free for Christmas. The help travels through the whole ring. With four separate pairs, you teach the same number of skills, but the help stops after one step.</p>
${tab(['Skills', 'Cost per week', 'Share of the full benefit'], [['None', '5,552', '0%'], ['A ring of eight', '5,147', '<b>94%</b>'], ['The best seven, chosen by the solver', '5,119', '100%'], ['All 56', '5,119', '100%']])}
<p>The seven of the solver are a little better. But they were chosen for these 52 weeks. A ring needs no data at all. You can draw it on a napkin, and it works for almost every demand. You see the same idea in S17 (pooling) and in S18 (one stock for several shops): <b>connect what goes up and down at different times.</b> In the last project of this course, you will rebuild this paper with your own hands.</p>
<div data-ask="8"></div>` },
    { id: 'drill3', lens: 'sc', title: 'Practice: teams and skills', html: '<div data-drills="10-14"></div>' },
    { id: 'sample', lens: 'data', title: 'Too few futures promise too much', html: R`
<p>We used 52 weeks, and we have spoken as if they were the truth. But they are only a sample. What if you have only 5? Let us test it. Draw 5 weeks by chance, find the best plan for them, and note what the model <b>promises</b>. Then calculate what this plan really costs, over all 52 weeks. Repeat this many times.</p>
<div data-fig="sample"></div>
<p>With 5 futures, the model promises 4,950 pounds, and the plan really costs <b>5,900</b>. With 40 futures, 5,460 and 5,630. (The best possible is 5,552.) Two things are always true. The promise is <b>too low</b>. The model knows exactly these 5 weeks, and fits its plan to them. It is the training error of K2. And the plan itself is worse than the best one, because it was made for 5 weeks that will not come again. With more futures, both sides meet in the middle.</p>
<p>Why must the promise be too low, and not sometimes too high? Let $\hat v_n$ be the optimal value with $n$ random futures. Take the truly best plan $x^*$ and calculate it in each sample. On average over samples, it costs its true cost $v^*$. But in each sample, the optimizer finds something that looks at least as good as $x^*$. So $E(\hat v_n) \le v^*$. It is the order of the three numbers again, with the same argument.</p>
<p>This method, "draw futures, then optimize", is called [[sample average approximation::Draw n random futures and solve the model with them. Its promise is too good on average, and the error shrinks with n]]. {{kls}} Its rule for practice is the same as in machine learning: <b>never believe the value of the model. Test the plan with new futures.</b></p>
<div data-run="5"></div>
<div data-ask="9"></div>` },
    { id: 'cuts', lens: 'math', title: 'Learn the future step by step', html: R`
<p>So take many futures. But then the model becomes large. With 10,000 futures and 100 variables in each, it has a million variables. In R13 you have learned to look for a special form, and here is one. If you fix the places $x$, all futures become <b>independent</b> small problems. Only $x$ holds them together. How can the first stage learn from them, without carrying them all in one model?</p>
<p>By prices! Solve each small problem for the present $x$. It tells you its cost, and by its shadow price (R3) how much this cost would fall with one more place. A height and a slope: together, this is a <b>straight line that touches the cost curve from below</b>, because the curve is a bowl (T15). (It is a third meaning of a known word: not the new row of R4, and not the line through the map of R5.) Such a line is called a [[cut::A straight line below a convex cost curve. Many cuts together describe the curve from below]].</p>
<div data-fig="cuts"></div>
<p>Click, and take the place of the first stage. It does not see the gray curve, but only the lines. What would you do with them?</p>
<ol><li>Choose an $x$. Solve all small problems. This gives one cut, and a real cost: an <b>upper</b> bound.</li>
<li>Give all cuts that you have to the first stage. It finds the lowest point of the lines: a <b>lower</b> bound, and the next $x$.</li>
<li>Stop when both bounds meet.</li></ol>
<p>In the picture, one common team packs for all families. After five steps the bounds have met. This is the [[L-shaped method::Solve all futures separately, send their costs and prices to the first stage as cuts, and repeat until the bounds meet]] of Van Slyke and Wets, from 1969. {{lsh}} It is the idea of Benders. And it is the relative of the column generation of R13: there, the master learned new plans. Here, it learns new lines. The small problems can run on 100 computers at the same time.</p>
<div data-run="6"></div>
<div data-ask="10"></div>` },
    { id: 'tree', lens: 'math', title: 'More than two stages', html: R`
<p>Two stages are a simplification, because real life goes on. You decide, see, decide and see again. So the futures form a <b>tree</b>, in which each branch is one possible story. With 3 possibilities in each month, a year has $3^{12} = 531{,}441$ stories.</p>
<p>There is one trap, and you have seen its small sister when we wrote the four copies. Two stories that are <b>equal until May</b> must have the same decisions until May. In April, you cannot know yet which of the two you are in. If you forget this rule in the model, the solver will look into the future like a fortune teller, and promise wonderful numbers. It is called [[non-anticipativity::Stories that look the same until today must have the same decisions until today. You cannot use what you do not know yet]], a long word for "do not cheat".</p>
<p>You know another way for many stages, and this is Bellman (R10). He also decides, sees and decides again. So when do you use which one? Each of them has another weak point:</p>
${tab(['', 'Futures as a tree', 'Bellman'], [['Large decisions with many rules (capacity, routes, budgets)', '<b>good</b>', 'the state is too large'], ['Many steps', 'the tree explodes', '<b>good</b>'], ['Result', 'the best first step, and a plan for each story', 'a rule for each state'], ['Typical use', 'halls, trucks, contracts', 'stock, repairs, prices']])}
<p>In practice, many people do something simple: a two-stage model, solved <b>again every month</b> with new data. Only the first decision is ever carried out. This is the rolling plan of S11, with several futures in place of one.</p>
<div data-ask="11"></div>` },
    { id: 'drill4', lens: 'math', title: 'Practice: samples and cuts', html: '<div data-drills="15-18"></div>' },
    { id: 'tail', lens: 'math', title: 'How bad is a bad week?', html: R`
<p>We have found plans that are best on average. But is this what the company wants? The best plan costs 5,552 pounds <b>on average</b>, but the worst week costs 15,590. The finance manager does not sleep well. "I would rather pay a little more every week, and be safe before Christmas."</p>
<p>She is not wrong, and she does not make a mistake in calculation. She has another goal. To put it into a model, we must say it with a number. How do you measure "bad weeks"? Many people say "risk" and mean the variance. But the variance also punishes weeks that are <b>surprisingly cheap</b>, and nobody is afraid of these.</p>
<p>A better proposal is <b>the 90% quantile</b>: 9 of 10 weeks are cheaper. Its weakness is that it does not look any further. If the bad weeks become twice as bad, it does not move. So look behind it, and take <b>the average of the worst 10%.</b> This is the [[conditional value at risk::The average cost of the worst cases, for example of the worst 10%. Short: CVaR]], CVaR for short. It asks: "If it goes wrong, how wrong is it on average?"</p>
<div data-fig="tail"></div>
<p>For our plan, the CVaR of the worst tenth is <b>13,035 pounds</b>. With more places, the average rises, but the bad weeks become much better. So there is not one best plan. It depends on how much a quiet sleep is worth.</p>
<div data-ask="12"></div>` },
    { id: 'linear', lens: 'math', title: 'A sorting problem becomes linear', html: R`
<p>We want to give this number to the solver. To calculate the CVaR, you sort all weeks and average the worst ones. But a linear model cannot sort! And which weeks are the worst ones depends on the plan that we are still looking for. In 2000, Tyrrell Rockafellar and Stanislav Uryasev found a way without sorting. {{rku}}</p>
$$\text{CVaR}_\beta = \min_{\eta} \left\{ \eta + \frac{1}{1 - \beta}\, E\big[(C - \eta)^+\big] \right\}$$
<p>So take any limit $\eta$, and pay for everything above it. With $\beta = 90\%$, the excess counts ten times. Now look for the cheapest $\eta$.</p>
<p>Why is this right? You know this problem, because it is a <b>newsvendor</b>! $\eta$ is the order, and too little costs $\frac{1}{1-\beta}$. The slope is $1 - \frac{P(C > \eta)}{1 - \beta}$, and it is zero if exactly the share $1 - \beta$ of the weeks lies above $\eta$. So the best $\eta$ is the 90% quantile, and the search for the minimum has done the sorting. Put it in, and you get the quantile plus the average excess over it in the worst tenth. That is the average of the worst tenth. $\blacksquare$</p>
<p>Look at the two ends of $\beta$. With $\beta = 0$, the "worst part" is everything, and the CVaR is the plain average. With $\beta$ near 1, only the worst week of all is left. So one letter leads from the person who only counts the average to the person who only fears the catastrophe.</p>
<p>For the solver, write a variable $u_s \ge C_s - \eta$, $u_s \ge 0$ for each week. Everything is linear, and the minimum over $\eta$ and over the plan are found together. One new variable per future, and the model can be afraid.</p>
<div data-ask="13"></div>` },
    { id: 'dial', lens: 'sc', title: 'A dial for fear', html: R`
<p>How afraid should it be? A company that only looks at the worst tenth pays for places that stand empty in most weeks. So mix both goals with a dial $\lambda$ between 0 (only the average) and 1 (only the worst tenth):</p>
$$\min\ (1 - \lambda) \cdot \text{average} + \lambda \cdot \text{CVaR}$$
<div data-fig="dial"></div>
<p>Look at the first steps. With $\lambda = 0.3$, the average rises from 5,552 to 5,923 pounds, by 7%. The bad tenth falls from 13,035 to <b>9,630</b>, by 26%. This is a good insurance: 371 pounds a week, and 3,400 less in a bad week. After that, the curve becomes flat, and each further step to the right buys less and less. The last bit of safety is very expensive.</p>
<p>Do not go to the director with the plan for $\lambda = 0.37$. He cannot know what 0.37 means, and you cannot either. Go with the <b>curve</b>, and three marked points. The mathematics tells you the price of safety. How much safety the company wants is not a mathematical question.</p>
<div data-run="7"></div>
<div data-ask="14"></div>` },
    { id: 'drill5', lens: 'math', title: 'Practice: bad days', html: '<div data-drills="19-22"></div>' },
    { id: 'worst', lens: 'sc', title: 'The truck on the scale', html: R`
<p>Until now we always had a list of futures. What if there is none? Ten machines wait for a truck, which may carry <b>20 tons</b>. Each machine has a freight price and a weight. But the weights are only estimates, plus or minus. Nobody has a list of past cases, and nobody knows probabilities. All you know is that a machine of 5.0 tons weighs between 3.5 and 6.5.</p>
<p>The plan for the estimates loads 19.9 tons and brings 3,290 euros. It is the average plan again, in another dress. If the errors are random, the truck is <b>too heavy in 47% of all trips</b>. The police stops it, and the day is lost.</p>
<p>The careful answer is [[robust optimization::Do not use probabilities. Say in which range each number can lie, and find the best plan that works for every case in it]]: the plan must work for <b>every</b> possible weight. So calculate with the heaviest weight of each machine. Then the truck never fails, and brings 2,810 euros, 15% less.</p>
<p>Is it reasonable? Ask against what it protects you: a day on which <b>all</b> machines are as heavy as possible, at the same time. With six machines and random errors, you could wait for such a day until the end of the world. You pay 480 euros on each trip for a fear of something that will not happen.</p>
<div data-ask="15"></div>` },
    { id: 'budget', lens: 'math', title: 'A budget for bad luck', html: R`
<p>One plan fears nothing, the other one fears everything. Dimitris Bertsimas and Melvyn Sim found the middle way in 2004. {{bts}} Give the bad luck a <b>budget</b> $\Gamma$: at most $\Gamma$ of the numbers are as bad as possible at the same time, the others are as estimated. The enemy may choose which ones. Of course he takes those that hurt most:</p>
$$\sum_{i \in \text{truck}} w_i \;+\; \big(\text{the } \Gamma \text{ largest reserves } r_i \text{ in the truck}\big) \;\le\; 20$$
<p>With $\Gamma = 0$ you have the plan for the estimates, with a large $\Gamma$ the careful one. What do you expect in the middle: half the risk for half the price?</p>
<div data-fig="budget"></div>
<p>$\Gamma = 1$: 6% less money, and the risk falls from 47% to 9%. <b>Γ = 2: 10% less money, and the risk is below 1%.</b> Protection against two bad surprises is enough for almost all days, because it is so unlikely that everything goes wrong together. While two machines are heavier than planned, others are lighter.</p>
<p>"The sum of the largest Γ" looks as difficult as the CVaR, because it sorts, too. With the duality of R3, it also becomes linear: one more variable for the limit, one for each machine. It is the same trick. The CVaR takes the worst weeks, Γ takes the worst numbers.</p>
<div data-run="8"></div>
<div data-ask="16"></div>` },
    { id: 'which', lens: 'sc', title: 'Which one do you take?', html: R`
<p>You have now five ways to plan with a future that you do not know. Two questions lead you to the right one. What do you know about the future? And what happens if you are wrong?</p>
${tab(['What do you know?', 'What does a failure mean?', 'Take'], [['Many past cases, and the future is similar', 'It costs money', '<b>Average over all futures</b> (two stages)'], ['The same', 'It hurts, and people remember it', '<b>Average and CVaR</b>, with a dial'], ['Only a range for each number', 'It must almost never happen', '<b>Robust, with a budget Γ</b>'], ['Some stories, no chances', 'You must explain it later', '<b>Regret</b> (R6)'], ['The value of the stochastic solution is small', '', '<b>The average plan.</b> Save the work']])}
<p>None of these methods is "the right one". They are different answers to the question "What is a good plan if I do not know the future?" But one thing connects them: you must <b>say</b> which futures you believe in, and how much you fear them. A plan for the average says it, too. It says: "I know the future, and I fear nothing."</p>
<div data-ask="17"></div>` },
    { id: 'drill6', lens: 'math', title: 'Practice: ranges and budgets', html: '<div data-drills="23-26"></div>' },
    { id: 'open', lens: 'data', title: 'The second year', html: R`
<p>R10 has made us careful, because there a perfect rule for last year was not perfect in the next one. All plans for the eight teams were made with the first 52 weeks. Now open the second year. The places and the skills stay as they are, and only the weeks are new.</p>
${tab(['Plan, made with year 1', 'Promised', 'Year 2, pounds a week'], [['Places for the average', '3,109', '5,794'], ['Best plan, each team alone', '5,552', '5,438'], ['The ring of eight', '5,147', '5,077'], ['Every team can do everything', '5,119', '<b>4,955</b>']])}
<p>The order is the same as before, and the promises were honest. In R10, the best rule lost its advantage in the next year. Why not here? There, we planned for <b>single products</b>, and their sales doubled or died. Here we plan for whole families, and their sums are much calmer: 31,100 pieces a week in the first year, 32,900 in the second. (You know from K6: the sum is easier to forecast than its parts.)</p>
<p>This tells you where such models are at home: <b>large decisions about sums</b>. How many places, how many trucks, how large is the hall. For the order of a single product next Monday, you need something else. It is the next lesson.</p>
<div data-ask="18"></div>` },
    { id: 'together', lens: 'data', title: 'Independent? Look again', html: R`
<p>One question is left, and it is the most dangerous one, because nobody asks it. A consultant repeats our calculation. He has no table of weeks, only a list for each family: "Christmas articles between 0 and 10.7, garden between 0 and 2.2, …". So he draws the demand of each family <b>separately</b>. His model says: with flexible teams, the cost falls to <b>4,150 pounds</b>! In reality it was 5,119. He promised a saving of 25%, and there were only 8%.</p>
<p>Check his lists. Every single one of them is correct. His mistake was the word "separately". The families do not go up and down on their own, because in November <b>all</b> of them rise. The correlation between Christmas articles and decoration is 0.83. Flexible teams help if one family is strong while another one is weak. But if all are strong at the same time, nobody has free hands.</p>
<p>When you take whole weeks from the past, the dependence is inside for free. When you make futures from formulas, you must build it in yourself. This was one of the expensive mistakes of the financial crisis of 2008: each single house loan was judged well enough. But they were treated as nearly independent, and they fell together.</p>
<p class="key">The futures must be possible as a whole, not only number by number.</p>
<div data-run="9"></div>
<div data-ask="19"></div>` },
    { id: 'answers', lens: 'sc', title: 'Three letters', html: R`
<p>Three letters. Read each one and ask which future its writer has in his head, and which ones he has forgotten.</p>
<p>The director reads your proposal for 36 places: "On average we need 31, so your plan has five places too many. That is 500 pounds a week for nothing. Please plan with the average, as always."</p>
<div data-essay="0"></div>
<p>The head of personnel likes flexible teams: "Great! We will teach everybody everything, with 56 courses for 1,500 pounds each. We begin in January."</p>
<div data-essay="1"></div>
<p>A forecasting company offers: "For 2,000 pounds a week, we tell you the demand of each family one week in advance, with an error of 10%." Is it worth it? Say what you would calculate, and what you would ask.</p>
<div data-essay="2"></div>` },
    { id: 'drill7', lens: 'sc', title: 'Practice: judge a plan', html: '<div data-drills="27-31"></div>' }],
  mine: [[R`Explain it`, R`Explain why the plan for the average future is not the best plan on average. Use two halls, or a family that buys a car for 2.5 children.`], [R`Use it`, R`Take a decision that you must make before you know something important. What must really be decided now, and what can wait? Write down three futures, and look for a plan that is good enough in all of them.`], [R`Doubt it`, R`A model promises a saving of 25% with flexible teams. How were its futures made? Which question about the numbers inside one future do you ask, and why can the promise fall to 8%?`]],
  asks: [
    { q: 'What is the weakness of the number 135?', opts: [['It describes a year that never comes', 'In each future, a region has 100 or 200 pallets.'], ['It was calculated wrongly', 'The average is right.'], ['It is too small. You should always take 200', 'Then you pay for many empty places.']] },
    { q: 'A place in the north is needed only in futures with 35% chance together. A stranger costs 30, a place 10. Transfers do not exist. Rent it?', opts: [['Yes, just: 0.35 · 30 = 10.50', 'A little more than 10.'], ['No, it stands empty most of the time', 'It is empty for 65%, and still worth its money.'], ['Only if the chance is above 50%', 'The limit is 10/30, one third.']] },
    { q: 'Which decision belongs to the second stage?', opts: [['How many hours of overtime there are next Tuesday', 'You decide it when you know the orders.'], ['How large the hall is', 'The contract must be signed now.'], ['Which machine is bought for ten years', 'It must be good in all futures.']] },
    { q: 'What would happen if each future had its own number of places in the model?', opts: [['The model would find the plans of somebody who can see the future', 'And you could not carry them out, because you must sign now.'], ['Nothing, the result would be the same', 'It would be cheaper, and useless.'], ['The model could not be solved', 'It would even be easier to solve.']] },
    { q: 'You calculate WS = 480, SP = 520 and EV = 510. What do you think?', opts: [['There is a mistake. SP can never be above EV', 'The average plan is one of the plans that SP can choose.'], ['The average plan is better here', 'Then SP would have taken it.'], ['The futures were unusual', 'The order holds for all futures.']] },
    { q: 'SP − WS is 800 euros a month. A study costs 1,000 a month and is right in 90% of the cases. Do you buy it?', opts: [['No. Even perfect knowledge is worth only 800', 'No further calculation is needed.'], ['Yes, 90% is very good', 'It can still not bring more than 800.'], ['It depends on the average demand', 'The upper limit is enough for a no.']] },
    { q: 'Why does each team need the 75% quantile of its weeks?', opts: [['A place costs 100, a missing one 400: (400 − 100)/400', 'The newsvendor of S8, eight times.'], ['Because 75% is a usual service level', 'It comes from the two prices.'], ['Because there are eight teams', 'The number does not matter.']] },
    { q: 'Why does the eighth skill save nothing any more?', opts: [['The seven are already enough to bring free hands to each family that needs them', 'Help can travel over several teams.'], ['The solver made a mistake', 'The value with all 56 is the same.'], ['Because there are only seven families', 'There are eight.']] },
    { q: 'Eight teams. Which is better: four pairs that help each other, or one ring?', opts: [['The ring, with the same number of skills', 'In a pair, help stops after one step.'], ['The pairs, because they know each other', 'If both have too much work, nobody helps.'], ['Both are the same, eight skills are eight skills', 'The form matters more than the number.']] },
    { q: 'A model with 10 futures says "4,900 pounds". What will the plan cost in reality, on average?', opts: [['More than 4,900', 'The plan was fitted to these 10 futures.'], ['4,900', 'This is the training error.'], ['Less than 4,900', 'It would be a miracle.']] },
    { q: 'Why does a cut never lie above the real cost curve?', opts: [['The curve is a bowl, and the line touches it from below', 'As every tangent of a convex curve.'], ['Because the solver rounds down', 'It is geometry, not rounding.'], ['It can lie above it, but this does not matter', 'Then the lower bound would be worthless.']] },
    { q: 'In a model with a tree, two stories are the same until March. What must be true?', opts: [['The decisions for January to March are the same in both', 'In March, you cannot know in which story you are.'], ['The stories have the same probability', 'Not necessary.'], ['The decisions in April are the same, too', 'From April on, you may react differently.']] },
    { q: 'The worst week becomes twice as expensive. Which number changes?', opts: [['The CVaR of the worst tenth', 'It averages the bad weeks. The 90% quantile does not see it.'], ['The 90% quantile', 'It is only the border of the bad weeks.'], ['Both stay the same', 'The CVaR moves.']] },
    { q: 'What is the best η in the formula of Rockafellar and Uryasev?', opts: [['The β quantile of the cost', 'Exactly the share 1 − β lies above it.'], ['The average cost', 'It has no special role here.'], ['The highest cost', 'Then you would pay too much for η.']] },
    { q: 'What do you show the director?', opts: [['The curve of average against bad tenth, with a few marked plans', 'He chooses how much safety he wants, and you tell him the price.'], ['Only the cheapest plan', 'Then he does not know what a bad week costs.'], ['Only the safest plan', 'It costs 28% more on average.']] },
    { q: 'Why is "the worst for each number at the same time" often too careful?', opts: [['It is very unlikely that everything goes wrong together', 'And you pay for this case on every trip.'], ['Because numbers are never wrong', 'They are, but not all in the same direction.'], ['It is never too careful', 'Then nobody would drive a truck at all.']] },
    { q: 'What does Γ = 2 mean?', opts: [['The plan works even if any two of the machines are as heavy as possible', 'Also the two that hurt most.'], ['Two machines may not be loaded', 'No machine is forbidden.'], ['The truck may be too heavy twice', 'It is protected, not allowed.']] },
    { q: 'You have 3 years of daily data, the business is stable, and a mistake costs money, but nobody is hurt. What do you take?', opts: [['Two stages, with the past days as futures', 'You know the chances, and the average is a good goal.'], ['Robust, with all numbers at their worst', 'You would throw your data away.'], ['The average day', 'Only if the value of the stochastic solution is small.']] },
    { q: 'Why did these plans survive the second year, but not the best rule of R10?', opts: [['Sums of a whole family are much more stable than single products', 'What one product loses, another one wins.'], ['Linear models are better than Bellman', 'It is a question of the data, not of the method.'], ['By luck', 'The sums of both years differ by 6%, the single products by much more.']] },
    { q: 'You make futures for the rice price and for the freight price. What must you check?', opts: [['If they move together in the past', 'Whole months from the past keep this for free.'], ['Only if each list is right', 'This was the mistake of the consultant.'], ['If both have the same average', 'It does not matter.']] }],
  essays: [
    { q: 'Answer the director in five to seven sentences. Use the numbers 3,109, 5,682 and 5,552.', min: 60, answer: 'You are right that 31 places are enough for the average week. But the average week never comes. There are weeks with 15 and weeks with 65 thousand pieces. An empty place costs us 100 pounds, but a missing one 400, because we need help from outside at the last minute. If we let the plan with 31 places run through the 52 weeks of last year, it does not cost 3,109 pounds a week, but 5,682. With 36 places it is 5,552. The five additional places cost 500 pounds, and they save 630 pounds of help. By the way, the difference is not large. If you prefer 31 places for other reasons, this costs us only 130 pounds a week. Much more important would be to teach some teams a second job. This saves more than 400.', points: ['The average week never comes', 'Empty and missing places have different prices', '5,682 against 5,552, with the same weeks', 'You are honest: the difference is small', 'You point to the larger lever'] },
    { q: 'Make a better proposal to the head of personnel. How many courses, which ones, and what does it bring in a year?', min: 60, answer: 'Your idea is right, but we do not need 56 courses. They would cost 84,000 pounds. In our calculation with 52 real weeks, seven well chosen skills bring the same as all 56: about 430 pounds a week, or 22,000 a year. Seven courses cost 10,500 pounds, so they pay for themselves in half a year. The bag team should learn the most: paper, decoration, Christmas and toys. Decoration learns light and garden, and kitchen learns decoration. If you want something simple that does not depend on the data of last year, make a ring: each team learns the job of its neighbor, and the last one that of the first one. These are eight courses and 94% of the benefit. I would begin with three courses, look for three months at how often the teams really help each other, and then continue.', points: ['56 courses cost 84,000 and bring nothing more than 7', 'Benefit per year against the price of the courses', 'Concrete first courses, or the ring', 'Start small and measure'] },
    { q: 'Is the forecast worth 2,000 pounds a week? Think about when the decisions are made.', min: 60, answer: 'First I ask what we would do differently with it. The permanent places are fixed for a year. A forecast for next week cannot change them. And we already call the help from outside when we see the week. So with our present contracts, the forecast is worth almost nothing, however exact it is. It would be worth something if the help were cheaper when we order it one week earlier, for example 250 pounds in place of 400. On average we need about 4.8 places of help each week, so with 150 pounds less we would save at most about 700 pounds a week, less than the 2,000. The number 5,552 minus 3,109 is a trap: it would need a perfect forecast and new contracts every week. My questions to the company: was the error of 10% measured in weeks before Christmas, too, and on data that the model had never seen? And can we have it for three months for free?', points: ['Information is only worth something if a decision can still change', 'The places are fixed for a year', 'When it would help: cheaper help for early orders', 'The gap SP − WS is only an upper limit', 'How was the 10% measured?'] }],
  runs: [
    { task: 'Let a plan live through the four futures. Calculate the real cost of the average plan, and look for the best number of places by trying.', start: IMP + R`futures = [("quiet", 0.40, 100, 100), ("north grows", 0.25, 200, 100), ("south grows", 0.25, 100, 200), ("both grow", 0.10, 200, 200)]

def reaction(north, south, need_n, need_s):
    """cheapest reaction: first transfers for 8, then a stranger for 30"""
    too_many = max(0, need_n - north) + max(0, need_s - south)
    free = max(0, north - need_n) + max(0, south - need_s)
    moved =          
    return 8 * moved + 30 * (too_many - moved)

def cost(north, south):
    return 10 * (north + south) +                     

mean_n, mean_s = sum(p * n for _, p, n, s in futures), sum(p * s for _, p, n, s in futures)
print("average future:", mean_n, mean_s, "promised:", 10 * (mean_n + mean_s))
print("the average plan really costs", cost(mean_n, mean_s))
best = min((cost(n, s), n, s) for n in range(100, 201, 10) for s in range(100, 201, 10))
print("best plan:", best)
for places in range(200, 401, 50):
    print(places, "places:", cost(places / 2, places / 2))`, check: R`
assert abs(cost(135, 135) - 3680) < 1e-6 and abs(best[0] - 3500) < 1e-6, "Move as many as are too many, but not more than there is space. Then the average with the chances"`, hint: '<code>min(too_many, free)</code> and <code>sum(p * reaction(north, south, n, s) for name, p, n, s in futures)</code>', answer: IMP + R`futures = [("quiet", 0.40, 100, 100), ("north grows", 0.25, 200, 100), ("south grows", 0.25, 100, 200), ("both grow", 0.10, 200, 200)]

def reaction(north, south, need_n, need_s):
    """cheapest reaction: first transfers for 8, then a stranger for 30"""
    too_many = max(0, need_n - north) + max(0, need_s - south)
    free = max(0, north - need_n) + max(0, south - need_s)
    moved = min(too_many, free)
    return 8 * moved + 30 * (too_many - moved)

def cost(north, south):
    return 10 * (north + south) + sum(p * reaction(north, south, n, s) for name, p, n, s in futures)

mean_n, mean_s = sum(p * n for _, p, n, s in futures), sum(p * s for _, p, n, s in futures)
print("average future:", mean_n, mean_s, "promised:", 10 * (mean_n + mean_s))
print("the average plan really costs", cost(mean_n, mean_s))
best = min((cost(n, s), n, s) for n in range(100, 201, 10) for s in range(100, 201, 10))
print("best plan:", best)
for places in range(200, 401, 50):
    print(places, "places:", cost(places / 2, places / 2))`, done: 'The average plan promised 2,700. The best one costs 3,500, and it promises nothing else.' },
    { files: 1, task: 'The same as one linear model. The places exist once, the reactions once for each future. Then the solver finds everything together.', start: IMP + R`from model import Model, total

futures = {"quiet": (0.40, 100, 100), "north grows": (0.25, 200, 100), "south grows": (0.25, 100, 200), "both grow": (0.10, 200, 200)}
m = Model("halls")
x = {r: m.var(f"places {r}") for r in "NS"}                       # now: one number for all futures
move, outside = {}, {}
for s, (p, need_n, need_s) in futures.items():                    # later: one copy for each future
    need = {"N": need_n, "S": need_s}
    for a in "NS":
        move[a, s] = m.var(f"from {a} to the other hall, {s}")
        outside[a, s] = m.var(f"stranger for {a}, {s}")
    for a, b in ("NS", "SN"):
        stays = need[a] - move[a, s] - outside[a, s]
        m.add(             )                       # own pallets that stay, and those of the other region

m.min(10 * (x["N"] + x["S"]) + total(                     for a, s in move))
print(m.solve(), m.value, "places:", x["N"].value, x["S"].value)
for s in futures:
    print(f"{s:12s} moved {move['N', s].value + move['S', s].value:5.0f}, stranger {outside['N', s].value + outside['S', s].value:5.0f}")`, check: R`
assert abs(m.value - 3500) < 1e-6 and abs(x["N"].value + x["S"].value - 300) < 1e-6, "What stays plus what comes must fit into x. The reaction is weighted with the chance of its future"`, hint: '<code>stays + move[b, s] &lt;= x[a]</code> and <code>futures[s][0] * (8 * move[a, s] + 30 * outside[a, s])</code>', answer: IMP + R`from model import Model, total

futures = {"quiet": (0.40, 100, 100), "north grows": (0.25, 200, 100), "south grows": (0.25, 100, 200), "both grow": (0.10, 200, 200)}
m = Model("halls")
x = {r: m.var(f"places {r}") for r in "NS"}                       # now: one number for all futures
move, outside = {}, {}
for s, (p, need_n, need_s) in futures.items():                    # later: one copy for each future
    need = {"N": need_n, "S": need_s}
    for a in "NS":
        move[a, s] = m.var(f"from {a} to the other hall, {s}")
        outside[a, s] = m.var(f"stranger for {a}, {s}")
    for a, b in ("NS", "SN"):
        stays = need[a] - move[a, s] - outside[a, s]
        m.add(stays + move[b, s] <= x[a])                       # own pallets that stay, and those of the other region

m.min(10 * (x["N"] + x["S"]) + total(futures[s][0] * (8 * move[a, s] + 30 * outside[a, s]) for a, s in move))
print(m.solve(), m.value, "places:", x["N"].value, x["S"].value)
for s in futures:
    print(f"{s:12s} moved {move['N', s].value + move['S', s].value:5.0f}, stranger {outside['N', s].value + outside['S', s].value:5.0f}")`, done: 'The same 3,500. The solver may show another division of the 300 places. Between 100 and 200 in each hall, all are equally good.' },
    { task: 'What is it worth to think, and to know? Calculate WS, SP and EV. Then: how much is a contract worth that lets you rent more places later, for 14 euros?', start: IMP + R`futures = [(0.40, 100, 100), (0.25, 200, 100), (0.25, 100, 200), (0.10, 200, 200)]

def reaction(x, n, s, late=None):
    """x places in each hall. late: price of a place that you can still rent after you have seen the future"""
    too_many, free = max(0, n - x) + max(0, s - x), max(0, x - n) + max(0, x - s)
    moved = min(too_many, free)
    rest = too_many - moved
    return 8 * moved +                * rest

def average(x, late=None):
    return 20 * x + sum(p * reaction(x, n, s, late) for p, n, s in futures)

WS = sum(p *        for p, n, s in futures)               # you know the future, and rent exactly what you need
SP = min(average(x) for x in range(50, 251))
EV = average(135)
print(f"WS {WS:.0f} <= SP {SP:.0f} <= EV {EV:.0f}")
print(f"worth of thinking in futures: {      :.0f}, worth of perfect knowledge: {      :.0f}")
late = min((average(x, 14), x) for x in range(50, 251))
print(f"with late contracts for 14: {late[0]:.0f}, {2 * late[1]} places now")`, check: R`
assert (WS, SP, EV) == (2700, 3500, 3680) and abs(late[0] - SP) > 100, "Who knows the future rents n + s places. A late place replaces the stranger if it is cheaper"`, hint: '<code>10 * (n + s)</code>, <code>EV - SP</code>, <code>SP - WS</code>. For the rest you pay 14 or 30, whichever is less.', answer: IMP + R`futures = [(0.40, 100, 100), (0.25, 200, 100), (0.25, 100, 200), (0.10, 200, 200)]

def reaction(x, n, s, late=None):
    """x places in each hall. late: price of a place that you can still rent after you have seen the future"""
    too_many, free = max(0, n - x) + max(0, s - x), max(0, x - n) + max(0, x - s)
    moved = min(too_many, free)
    rest = too_many - moved
    return 8 * moved + min(30, late if late else 30) * rest

def average(x, late=None):
    return 20 * x + sum(p * reaction(x, n, s, late) for p, n, s in futures)

WS = sum(p * 10 * (n + s) for p, n, s in futures)               # you know the future, and rent exactly what you need
SP = min(average(x) for x in range(50, 251))
EV = average(135)
print(f"WS {WS:.0f} <= SP {SP:.0f} <= EV {EV:.0f}")
print(f"worth of thinking in futures: {EV - SP:.0f}, worth of perfect knowledge: {SP - WS:.0f}")
late = min((average(x, 14), x) for x in range(50, 251))
print(f"with late contracts for 14: {late[0]:.0f}, {2 * late[1]} places now")`, done: 'The late contract costs 40% more for each place, and it is worth more than any market study could be. To decide later is a kind of knowledge.' },
    { files: 1, task: 'The eight real teams. Compare three plans over the 52 weeks: places for the average, for the worst week, and the 75% quantile.', start: IMP + R`from teams import *

def cost(places, weeks):
    help_needed =                             # for each team and week
    return PLACE * places.sum() + HELP * help_needed.sum(axis=0)    # one number for each week

plans = {"average": FIRST.mean(axis=1), "worst week": FIRST.max(axis=1),
         "75% of the weeks":                     }
result = {}
for name, x in plans.items():
    c = cost(x, FIRST)
    result[name] = c.mean()
    print(f"{name:17s} {x.sum():5.1f} places, {c.mean():6.0f} pounds a week, worst week {c.max():6.0f}")
c = cost(plans["average"], FIRST)
print("the average plan promised", round(PLACE * plans["average"].sum()), "and was more expensive in", (c > PLACE * plans["average"].sum() + 1).sum(), "weeks")
print("solver:", round(solve(OWN, FIRST)[0], 1))`, check: R`
assert abs(result["average"] - 5682) < 1 and abs(result["75% of the weeks"] - 5552) < 1, "Help is what the week needs above the places. The best number of places is the quantile (400 - 100) / 400"`, hint: '<code>np.maximum(0, weeks - places[:, None])</code> and <code>np.quantile(FIRST, 0.75, axis=1, method="higher")</code>', answer: IMP + R`from teams import *

def cost(places, weeks):
    help_needed = np.maximum(0, weeks - places[:, None])         # for each team and week
    return PLACE * places.sum() + HELP * help_needed.sum(axis=0)    # one number for each week

plans = {"average": FIRST.mean(axis=1), "worst week": FIRST.max(axis=1),
         "75% of the weeks": np.quantile(FIRST, 0.75, axis=1, method="higher")}
result = {}
for name, x in plans.items():
    c = cost(x, FIRST)
    result[name] = c.mean()
    print(f"{name:17s} {x.sum():5.1f} places, {c.mean():6.0f} pounds a week, worst week {c.max():6.0f}")
c = cost(plans["average"], FIRST)
print("the average plan promised", round(PLACE * plans["average"].sum()), "and was more expensive in", (c > PLACE * plans["average"].sum() + 1).sum(), "weeks")
print("solver:", round(solve(OWN, FIRST)[0], 1))`, done: 'The newsvendor and the solver agree. As long as every team works alone, you do not need a linear model.' },
    { files: 1, wait: 150, task: 'Teach the teams a second job. Find the first three skills, one after the other, and compare with a ring and with "everybody can do everything". (56 models for each step. It takes a little.)', start: IMP + R`from teams import *

links = list(OWN)
costs = [solve(links, FIRST)[0]]
for step in range(3):
    trials = {(i, j):                  for i in range(8) for j in range(8) if (i, j) not in links}
    best =              
    links.append(best)
    costs.append(trials[best])
    print(f"skill {step + 1}: {names[best[0]]} learns {names[best[1]]}: {costs[-1]:.0f} pounds a week")

order = [7, 3, 1, 0, 5, 6, 2, 4]
ring = OWN + [(order[k], order[(k + 1) % 8]) for k in range(8)]
everything = [(i, j) for i in range(8) for j in range(8)]
full, half = solve(everything, FIRST)[0], solve(ring, FIRST)[0]
print(f"ring of eight: {half:.0f}, all 56 skills: {full:.0f}")
print(f"the ring brings {(costs[0] - half) / (costs[0] - full):.0%} of the full benefit")`, check: R`
assert abs(full - 5119) < 1 and abs(costs[1] - 5462) < 1 and abs(half - 5147) < 1, "Solve the model with one more pair, and keep the cheapest"`, hint: '<code>solve(links + [(i, j)], FIRST)[0]</code> and <code>min(trials, key=trials.get)</code>', answer: IMP + R`from teams import *

links = list(OWN)
costs = [solve(links, FIRST)[0]]
for step in range(3):
    trials = {(i, j): solve(links + [(i, j)], FIRST)[0] for i in range(8) for j in range(8) if (i, j) not in links}
    best = min(trials, key=trials.get)
    links.append(best)
    costs.append(trials[best])
    print(f"skill {step + 1}: {names[best[0]]} learns {names[best[1]]}: {costs[-1]:.0f} pounds a week")

order = [7, 3, 1, 0, 5, 6, 2, 4]
ring = OWN + [(order[k], order[(k + 1) % 8]) for k in range(8)]
everything = [(i, j) for i in range(8) for j in range(8)]
full, half = solve(everything, FIRST)[0], solve(ring, FIRST)[0]
print(f"ring of eight: {half:.0f}, all 56 skills: {full:.0f}")
print(f"the ring brings {(costs[0] - half) / (costs[0] - full):.0%} of the full benefit")`, done: 'Three good skills bring 60% of what 56 skills can bring. Change the order of the ring. Most rings are almost as good.' },
    { files: 1, task: 'How much does a model promise if it has seen only n weeks? Draw n weeks, find the best plan for them, and test it on all 52. Repeat 1,000 times.', start: IMP + R`from teams import *

rng = np.random.default_rng(0)
def cost(x, weeks):
    return PLACE * x.sum() + HELP * np.maximum(0, weeks - x[:, None]).sum(axis=0).mean()

table = {}
for n in (3, 5, 10, 20, 40):
    promised, real = [], []
    for trial in range(1000):
        seen = FIRST[:, rng.integers(0, 52, n)]
        x = np.quantile(seen, 0.75, axis=1, method="higher")
        promised.append(cost(      ))
        real.append(cost(      ))
    table[n] = np.mean(promised), np.mean(real)
    print(f"{n:2d} futures: promised {table[n][0]:5.0f}, real {table[n][1]:5.0f}, gap {table[n][1] - table[n][0]:4.0f}")
print("best possible: 5552")`, check: R`
assert table[3][0] < 5000 < 6000 < table[3][1] and table[40][1] - table[40][0] < 300, "The promise uses the weeks that were seen, the test uses all weeks"`, hint: 'The same <code>x</code> in both. First with <code>seen</code>, then with <code>FIRST</code>.', answer: IMP + R`from teams import *

rng = np.random.default_rng(0)
def cost(x, weeks):
    return PLACE * x.sum() + HELP * np.maximum(0, weeks - x[:, None]).sum(axis=0).mean()

table = {}
for n in (3, 5, 10, 20, 40):
    promised, real = [], []
    for trial in range(1000):
        seen = FIRST[:, rng.integers(0, 52, n)]
        x = np.quantile(seen, 0.75, axis=1, method="higher")
        promised.append(cost(x, seen))
        real.append(cost(x, FIRST))
    table[n] = np.mean(promised), np.mean(real)
    print(f"{n:2d} futures: promised {table[n][0]:5.0f}, real {table[n][1]:5.0f}, gap {table[n][1] - table[n][0]:4.0f}")
print("best possible: 5552")`, done: 'The promise is always too low, the real cost always above the best one. The gap closes only slowly, with more futures.' },
    { files: 1, task: 'The L-shaped method for one common team. Each step sends one line (cost and slope) to the first stage. Stop when the bounds meet.', start: IMP + R`from teams import *

T = FIRST.sum(axis=0)                                        # all families together, 52 futures
m = Model("first stage")
x, later = m.var("places"), m.var("cost of the future")
m.min(PLACE * x + later)

now, upper = 0.0, np.inf
for step in range(1, 20):
    future = HELP * np.maximum(0, T - now).mean()            # solve all futures for the present number of places
    slope =                                    # one more place: what does it save?
    upper = min(upper,           )
    m.add(later >= future + slope * (x - now))               # the new line below the curve
    m.solve()
    lower = m.value
    print(f"step {step}: {now:5.1f} places cost {PLACE * now + future:6.0f}, bounds {lower:6.0f} to {upper:6.0f}")
    if upper - lower < 1:
        break
    now = x.value
print("best:", round(upper))`, check: R`
assert abs(upper - 5119) < 1 and step == 5, "Each week in which people are missing saves 400 per place. A real plan gives an upper bound"`, hint: '<code>-HELP * (T &gt; now).mean()</code> and <code>PLACE * now + future</code>', answer: IMP + R`from teams import *

T = FIRST.sum(axis=0)                                        # all families together, 52 futures
m = Model("first stage")
x, later = m.var("places"), m.var("cost of the future")
m.min(PLACE * x + later)

now, upper = 0.0, np.inf
for step in range(1, 20):
    future = HELP * np.maximum(0, T - now).mean()            # solve all futures for the present number of places
    slope = -HELP * (T > now).mean()                       # one more place: what does it save?
    upper = min(upper, PLACE * now + future)
    m.add(later >= future + slope * (x - now))               # the new line below the curve
    m.solve()
    lower = m.value
    print(f"step {step}: {now:5.1f} places cost {PLACE * now + future:6.0f}, bounds {lower:6.0f} to {upper:6.0f}")
    if upper - lower < 1:
        break
    now = x.value
print("best:", round(upper))`, done: 'Five lines were enough to know the best plan. The curve itself, with its 52 corners, was never written down.' },
    { files: 1, task: 'Be afraid of bad weeks. Add the average of the worst 10% to the linear model, with the trick of Rockafellar and Uryasev.', start: IMP + R`from teams import *

def careful(dial, beta=0.9):
    S = FIRST.shape[1]
    m = Model("careful")
    x = [m.var(f"x{i}") for i in range(8)]
    z = [[m.var(f"z{i}{s}") for s in range(S)] for i in range(8)]
    limit = m.var("limit", low=None)                         # eta
    over = [m.var(f"over{s}") for s in range(S)]             # what a week costs above the limit
    week = [PLACE * total(x) + HELP * total(z[i][s] for i in range(8)) for s in range(S)]
    for s in range(S):
        for i in range(8):
            m.add(x[i] + z[i][s] >= float(FIRST[i, s]))
        m.add(             )
    average = total(week) / S
    worst =                    
    m.min((1 - dial) * average + dial * worst)
    m.solve()
    cost = np.array([w.value for w in week])
    return sum(v.value for v in x), cost.mean(), np.sort(cost)

result = {}
for dial in (0.001, 0.1, 0.3, 0.5):
    places, mean, sorted_ = careful(dial)
    tail = (sorted_[-5:].sum() + 0.2 * sorted_[-6]) / 5.2       # the worst 10% of 52 weeks are 5.2 weeks
    result[dial] = mean, tail
    print(f"dial {dial}: {places:4.1f} places, average {mean:5.0f}, worst tenth {tail:6.0f}, worst week {sorted_[-1]:6.0f}")`, check: R`
assert abs(result[0.001][0] - 5552) < 1 and abs(result[0.3][0] - 5923) < 15 and result[0.3][1] < 9700, "over is at least the cost above the limit. CVaR = limit + average excess / (1 - beta)"`, hint: '<code>over[s] &gt;= week[s] - limit</code> and <code>limit + total(over) / ((1 - beta) * S)</code>', answer: IMP + R`from teams import *

def careful(dial, beta=0.9):
    S = FIRST.shape[1]
    m = Model("careful")
    x = [m.var(f"x{i}") for i in range(8)]
    z = [[m.var(f"z{i}{s}") for s in range(S)] for i in range(8)]
    limit = m.var("limit", low=None)                         # eta
    over = [m.var(f"over{s}") for s in range(S)]             # what a week costs above the limit
    week = [PLACE * total(x) + HELP * total(z[i][s] for i in range(8)) for s in range(S)]
    for s in range(S):
        for i in range(8):
            m.add(x[i] + z[i][s] >= float(FIRST[i, s]))
        m.add(over[s] >= week[s] - limit)
    average = total(week) / S
    worst = limit + total(over) / ((1 - beta) * S)
    m.min((1 - dial) * average + dial * worst)
    m.solve()
    cost = np.array([w.value for w in week])
    return sum(v.value for v in x), cost.mean(), np.sort(cost)

result = {}
for dial in (0.001, 0.1, 0.3, 0.5):
    places, mean, sorted_ = careful(dial)
    tail = (sorted_[-5:].sum() + 0.2 * sorted_[-6]) / 5.2       # the worst 10% of 52 weeks are 5.2 weeks
    result[dial] = mean, tail
    print(f"dial {dial}: {places:4.1f} places, average {mean:5.0f}, worst tenth {tail:6.0f}, worst week {sorted_[-1]:6.0f}")`, done: 'A linear model that is afraid. For 7% more on average, a bad week costs 26% less.' },
    { task: 'Load the truck. For Γ = 0 to 5: find the most valuable load that still fits if the Γ worst machines are as heavy as possible. Then test with 100,000 random trips. (Only 1,024 loads: try them all.)', start: IMP + R`weight = np.array([3.2, 2.8, 4.1, 1.9, 5.0, 2.4, 3.6, 1.5, 2.2, 4.4])
reserve = np.array([0.3, 0.6, 0.4, 0.1, 1.5, 0.2, 0.9, 0.1, 0.5, 0.4])
price = np.array([520, 480, 640, 260, 900, 380, 610, 210, 340, 660])

def worst_weight(load, gamma):
    extra = np.sort(reserve[load])[::-1]                         # largest first
    return weight[load].sum() +          

loads = [[i for i in range(10) if code >> i & 1] for code in range(1, 1024)]
trips = np.random.default_rng(0).uniform(-1, 1, (100_000, 10))
result = {}
for gamma in range(6):
    fits = [load for load in loads if                ]
    best = max(fits, key=lambda load: price[load].sum())
    too_heavy = ((weight[best] + trips[:, best] * reserve[best]).sum(axis=1) > 20).mean()
    result[gamma] = price[best].sum(), too_heavy
    print(f"gamma {gamma}: machines {''.join('ABCDEFGHIJ'[i] for i in best):7s} {price[best].sum()} euros, planned {weight[best].sum():.1f} t, too heavy in {too_heavy:.2%} of the trips")`, check: R`
assert result[0][0] == 3290 and result[2][0] == 2970 and result[2][1] < .015, "Add the largest reserves of the load, and keep the loads that still fit"`, hint: '<code>extra[:gamma].sum()</code> and <code>worst_weight(load, gamma) &lt;= 20</code>', answer: IMP + R`weight = np.array([3.2, 2.8, 4.1, 1.9, 5.0, 2.4, 3.6, 1.5, 2.2, 4.4])
reserve = np.array([0.3, 0.6, 0.4, 0.1, 1.5, 0.2, 0.9, 0.1, 0.5, 0.4])
price = np.array([520, 480, 640, 260, 900, 380, 610, 210, 340, 660])

def worst_weight(load, gamma):
    extra = np.sort(reserve[load])[::-1]                         # largest first
    return weight[load].sum() + extra[:gamma].sum()

loads = [[i for i in range(10) if code >> i & 1] for code in range(1, 1024)]
trips = np.random.default_rng(0).uniform(-1, 1, (100_000, 10))
result = {}
for gamma in range(6):
    fits = [load for load in loads if worst_weight(load, gamma) <= 20]
    best = max(fits, key=lambda load: price[load].sum())
    too_heavy = ((weight[best] + trips[:, best] * reserve[best]).sum(axis=1) > 20).mean()
    result[gamma] = price[best].sum(), too_heavy
    print(f"gamma {gamma}: machines {''.join('ABCDEFGHIJ'[i] for i in best):7s} {price[best].sum()} euros, planned {weight[best].sum():.1f} t, too heavy in {too_heavy:.2%} of the trips")`, done: 'The first two steps buy almost all of the safety. After that, you only pay.' },
    { files: 1, wait: 120, task: 'The second year, and the consultant. Test the plans on new weeks. Then destroy the dependence between the families by shuffling each one separately, and see what the model promises.', start: IMP + R`from teams import *

everything = [(i, j) for i in range(8) for j in range(8)]
x_alone = np.quantile(FIRST, 0.75, axis=1, method="higher")             # the best plan if each team works alone
alone = solve(OWN, FIRST, x_alone)[0]
full, x_full = solve(everything, FIRST)
print(f"made with year 1: alone {alone:.0f}, flexible {full:.0f}")
new_alone, new_full = solve(OWN,        )[0], solve(everything, SECOND, x_full)[0]
print(f"in year 2:        alone {new_alone:.0f}, flexible {new_full:.0f}")

rng = np.random.default_rng(2)
promise = []
for trial in range(5):
    separate = np.array([            for family in FIRST])      # each family in its own order
    promise.append(solve(everything, separate)[0])
print(f"the consultant promises for flexible teams: {np.mean(promise):.0f}")
print("correlation of Christmas and Decoration:", np.corrcoef(FIRST)[1, 2].round(2), "after shuffling:", np.corrcoef(separate)[1, 2].round(2))`, check: R`
assert abs(new_alone - 5438) < 60 and abs(new_full - 4955) < 60 and np.mean(promise) < 4400, "In year 2 the places are fixed. The consultant shuffles each family on its own"`, hint: '<code>SECOND, x_alone</code> and <code>rng.permutation(family)</code>', answer: IMP + R`from teams import *

everything = [(i, j) for i in range(8) for j in range(8)]
x_alone = np.quantile(FIRST, 0.75, axis=1, method="higher")             # the best plan if each team works alone
alone = solve(OWN, FIRST, x_alone)[0]
full, x_full = solve(everything, FIRST)
print(f"made with year 1: alone {alone:.0f}, flexible {full:.0f}")
new_alone, new_full = solve(OWN, SECOND, x_alone)[0], solve(everything, SECOND, x_full)[0]
print(f"in year 2:        alone {new_alone:.0f}, flexible {new_full:.0f}")

rng = np.random.default_rng(2)
promise = []
for trial in range(5):
    separate = np.array([rng.permutation(family) for family in FIRST])      # each family in its own order
    promise.append(solve(everything, separate)[0])
print(f"the consultant promises for flexible teams: {np.mean(promise):.0f}")
print("correlation of Christmas and Decoration:", np.corrcoef(FIRST)[1, 2].round(2), "after shuffling:", np.corrcoef(separate)[1, 2].round(2))`, done: 'The same numbers in each list, and a promise that is 1,000 pounds too low. What moves together must stay together.' }],
  drills: [
    /* Part 1: 0-4 */
    { s: 'One future', make: r => { const x = r.int(8, 40) * 10, d = r.int(8, 50) * 10, c = r.int(4, 15), o = c + r.int(5, 40), v = c * x + o * pos(d - x); return { q: `You have rented ${x} places for ${c} euros each. Now ${d} pallets come. Each one that finds no place costs ${o} euros at a stranger's. What does this future cost?`, num: v, tol: .001, hint: 'The places always cost. Then the pallets that are too many.', steps: [`Places: $${x} \\cdot ${c} = ${c * x}$`, `Too many: ${pos(d - x)}, cost $${pos(d - x)} \\cdot ${o} = ${o * pos(d - x)}$. Together ${v}`] }; } },
    { s: 'The average over the futures', make: r => { const p = [r.int(2, 5) * 10, r.int(2, 4) * 10], P = [p[0], p[1], 100 - p[0] - p[1]], D = [r.int(5, 12) * 10, r.int(13, 20) * 10, r.int(21, 35) * 10], x = r.int(8, 30) * 10, c = r.int(4, 12), o = c + r.int(8, 40), v = c * x + sum(P.map((q, i) => q / 100 * o * pos(D[i] - x))); return { q: `Demand ${D.join(', ')} with ${P.map(q => q + '%').join(', ')}. You rent ${x} places for ${c} euros. A missing place costs ${o}. What does the plan cost on average? (One decimal.)`, num: v, tol: .06, hint: 'Places + Σ chance · price · what is too much', steps: [`Places: ${c * x}`, `Missing: ${D.map(d => pos(d - x)).join(', ')}, on average ${plain(sum(P.map((q, i) => q / 100 * pos(D[i] - x))), 1)}`, `$${c * x} + ${o} \\cdot ${plain(sum(P.map((q, i) => q / 100 * pos(D[i] - x))), 1)} = ${plain(v, 1)}$`] }; } },
    { s: 'The broken promise', make: r => { const q = r.int(2, 8) * 10, a = r.int(5, 15) * 10, b = a + r.int(4, 20) * 10, m = a * q / 100 + b * (100 - q) / 100, c = r.int(4, 12), o = c + r.int(8, 40), v = (100 - q) / 100 * o * (b - m); return { q: `Demand is ${a} with ${q}% and ${b} with ${100 - q}%. You rent exactly the average, for ${c} euros a place. A missing place costs ${o}. By how much is the plan more expensive on average than "average · ${c}"? (One decimal.)`, num: v, tol: .06, hint: 'Only the future with the high demand costs extra.', steps: [`Average: ${plain(m, 1)}`, `Too many if ${b} come: ${plain(b - m, 1)}`, `$${plain(1 - q / 100, 1)} \\cdot ${o} \\cdot ${plain(b - m, 1)} = ${plain(v, 1)}$`] }; } },
    { s: 'One more place', make: r => { const p = r.int(5, 95), c = r.int(4, 20), o = c + r.int(3, 50), v = p / 100 * o - c; return { q: `One more place would be used in futures with a chance of ${p}% together. There it saves ${o} euros. It costs ${c} euros in every future. What does it bring on average, in euros? (Two decimals, negative if it is not worth it.)`, num: v, tol: .011, hint: 'chance · saving − cost', steps: [`$${plain(p / 100, 2)} \\cdot ${o} - ${c} = ${plain(v, 2)}$`] }; } },
    { s: 'The best number of places', make: r => { const P = [r.int(1, 4), r.int(1, 3), r.int(1, 2)], p = [...P, 10 - sum(P)].map(x => x * 10), D = [10, 20, 30, 40].map(x => x * r.int(8, 12)), c = r.int(4, 12), o = c + r.int(5, 40), f = 1 - c / o; D.sort((a, b) => a - b); let s = 0, v = D[3]; for (let i = 0; i < 4; i++) { s += p[i] / 100; if (s >= f - 1e-12) { v = D[i]; break; } } return { q: `Demand ${D.join(', ')} with ${p.map(x => x + '%').join(', ')}. A place costs ${c}, a missing one ${o} euros. How many places are best on average?`, num: v, tol: .001, hint: 'The smallest demand with P(D ≤ x) ≥ (o − c)/o', steps: [`$(${o} - ${c}) / ${o} = ${plain(f, 3)}$`, `P(D ≤ x): ${p.reduce((a, x) => [...a, (a.at(-1) || 0) + x], []).map(x => x + '%').join(', ')}`, `So ${v}`] }; } },
    /* Part 2: 5-9 */
    { s: 'Wait and see', make: r => { const a = r.int(2, 5) * 10, b = r.int(2, 4) * 10, P = [a, b, 100 - a - b], C = P.map(() => r.int(20, 90) * 100), v = sum(P.map((p, i) => p / 100 * C[i])); return { q: `If you know the future in advance, the best plans cost ${C.map(x => plain(x)).join(', ')} euros in the three futures. Their chances are ${P.map(x => x + '%').join(', ')}. What is WS?`, num: v, tol: .6, hint: 'The average of the best plans', steps: [`$${P.map((p, i) => `${plain(p / 100, 1)} \\cdot ${C[i]}`).join(' + ')} = ${plain(v)}$`] }; } },
    { s: 'What may a study cost?', make: r => { const w = r.int(200, 600) * 10, s = w + r.int(10, 150) * 10, e = s + r.int(2, 60) * 10, k = r.int(0, 1), v = k ? e - s : s - w, L = r.int(0, 1) ? [w, s, e] : [w, e, s]; return { q: `Perfect knowledge of the future: ${plain(w)} euros. Best plan for all futures: ${plain(s)}. Plan for the average future, in the real futures: ${plain(e)}. ${k ? 'How much does it bring to think in futures, compared with the average plan?' : 'How much may a perfect market study cost at most?'}`, num: v, tol: .001, hint: k ? 'EV − SP' : 'SP − WS', steps: [k ? `$${plain(e)} - ${plain(s)} = ${v}$` : `$${plain(s)} - ${plain(w)} = ${v}$`] }; } },
    { s: 'How large is the model?', make: r => { const n = r.int(2, 60), k = r.int(3, 200), S = r.int(5, 1000), v = n + k * S; return { q: `A plan has ${n} numbers that must be decided now, and ${k} numbers for the reaction in each future. There are ${plain(S)} futures. How many variables does the model with all futures have?`, num: v, tol: .001, hint: 'Now: once. Later: one copy for each future.', steps: [`$${n} + ${k} \\cdot ${S} = ${plain(v)}$`] }; } },
    { s: 'Move or pay?', make: r => { const n = r.int(8, 25) * 10, s = r.int(8, 25) * 10, a = r.int(8, 30) * 10, b = r.int(8, 30) * 10, t = r.int(3, 12), o = t + r.int(5, 30), tm = pos(a - n) + pos(b - s), fr = pos(n - a) + pos(s - b), mv = Math.min(tm, fr), v = t * mv + o * (tm - mv); return { q: `North has ${n} places, south ${s}. ${a} pallets come to the north, ${b} to the south. A pallet can travel to the other hall for ${t} euros, or go to a stranger for ${o}. What does the best reaction cost?`, num: v, tol: .001, hint: 'First use the free places of the other hall.', steps: [`Too many: ${tm}. Free places in the other hall: ${fr}`, `Move ${mv}, stranger ${tm - mv}: $${mv} \\cdot ${t} + ${tm - mv} \\cdot ${o} = ${v}$`] }; } },
    { s: 'A late contract', make: r => { const p = r.int(5, 60), D = r.int(5, 30) * 10, o = r.int(20, 50), l = r.int(8, o - 3), f = r.int(0, 200), v = p / 100 * D * (o - l) - f; return { q: `In futures with ${p}% chance, ${D} places are missing. A stranger costs ${o} euros a place. A contract for a fixed ${f} euros gives you the right to rent such places for ${l} euros, after you have seen the future. What does the contract bring on average, in euros? (One decimal.)`, num: v, tol: .06, hint: 'chance · places · saving − fixed price', steps: [`$${plain(p / 100, 2)} \\cdot ${D} \\cdot (${o} - ${l}) - ${f} = ${plain(v, 1)}$`] }; } },
    /* Part 3: 10-14 */
    { s: 'The quantile of a team', make: r => { const c = r.int(1, 5) * 50, o = c * r.pick([2, 3, 4, 5]), W = Array.from({ length: 10 }, () => r.int(10, 99) / 10).sort((a, b) => a - b), f = (o - c) / o, v = W[Math.ceil(f * 10 - 1e-9) - 1]; return { q: `Ten weeks of a team, sorted: ${W.map(x => plain(x, 1)).join('; ')} (1,000 pieces). A place for 1,000 pieces costs ${c} pounds a week, help from outside ${o}. How many places are best? (One decimal.)`, num: v, tol: .001, hint: 'The quantile (o − c)/o: the first value with at least this share of the weeks at or below it', steps: [`$(${o} - ${c})/${o} = ${plain(f, 3)}$`, `Value number ${Math.ceil(f * 10 - 1e-9)}: ${plain(v, 1)}`] }; } },
    { s: 'One week with a second skill', make: r => { const x = [r.int(3, 12), r.int(3, 12)], D = [r.int(2, 18), r.int(2, 18)], o = r.int(2, 6) * 100, h = Math.min(pos(x[1] - D[1]), pos(D[0] - x[0])), v = o * h; return { q: `Team A has ${x[0]} places, team B ${x[1]}. This week, family A needs ${D[0]}, family B ${D[1]}. Team B has learned to pack A (but not the other way round). Help from outside costs ${o} pounds a place. How much does this skill save in this week?`, num: v, tol: .001, hint: 'Free places of B, but not more than A needs', steps: [`A is missing ${pos(D[0] - x[0])}, B has ${pos(x[1] - D[1])} free`, `$\\min(${pos(D[0] - x[0])}, ${pos(x[1] - D[1])}) \\cdot ${o} = ${v}$`] }; } },
    { s: 'Count the skills', make: r => { const n = r.int(4, 40), k = r.int(0, 1), v = k ? n * (n - 1) : n * (n - 1) - n; return { q: k ? `${n} teams, each one knows its own job. How many additional skills must be taught, so that everybody can do everything?` : `${n} teams, each one knows its own job. How many skills fewer must be taught for a ring than for "everybody can do everything"?`, num: v, tol: .001, hint: 'All: n(n − 1). Ring: n', steps: [k ? `$${n} \\cdot ${n - 1} = ${v}$` : `$${n} \\cdot ${n - 1} - ${n} = ${v}$`] }; } },
    { s: 'Share of the benefit', make: r => { const f = r.int(300, 600) * 10, a = f + r.int(20, 150) * 10, b = f + r.int(0, Math.round((a - f) / 10)) * 10, v = 100 * (a - b) / (a - f); return { q: `Without additional skills, a week costs ${plain(a)} pounds, with all skills ${plain(f)}, with a few good ones ${plain(b)}. How many percent of the full benefit do the few bring? (One decimal.)`, num: v, tol: .06, hint: 'Saving with a few / saving with all', steps: [`$(${plain(a)} - ${plain(b)}) / (${plain(a)} - ${plain(f)}) = ${plain(v / 100, 4)}$, so ${plain(v, 1)}%`] }; } },
    { s: 'When has the course paid for itself?', make: r => { const c = r.int(5, 40) * 100, n = r.int(1, 10), s = r.int(40, 600), v = c * n / s; return { q: `${n} ${n > 1 ? 'courses' : 'course'} for ${c} pounds each save ${s} pounds a week together. After how many weeks have they paid for themselves? (One decimal.)`, num: v, tol: .06, hint: 'Price / saving per week', steps: [`$${n} \\cdot ${c} / ${s} = ${plain(v, 1)}$`] }; } },
    /* Part 4: 15-18 */
    { s: 'Promise and reality', make: r => { const c = 10, o = r.pick([20, 40]), S = Array.from({ length: 4 }, () => r.int(5, 30) * 10), x = [...S].sort((a, b) => a - b)[o === 20 ? 1 : 2], T = Array.from({ length: 4 }, () => r.int(5, 45) * 10), f = D => c * x + o * mean(D.map(d => pos(d - x))), v = f(T) - f(S); return { q: `A plan with ${x} places was made with four futures: ${S.join(', ')}. A place costs ${c} euros, a missing one ${o}. Then four new futures come: ${T.join(', ')}. By how much is the average cost in the new futures higher than promised? (One decimal, negative if lower.)`, num: v, tol: .06, hint: 'Two averages with the same places', steps: [`Promised: $${c * x} + ${o} \\cdot ${plain(mean(S.map(d => pos(d - x))), 2)} = ${plain(f(S), 1)}$`, `New: $${c * x} + ${o} \\cdot ${plain(mean(T.map(d => pos(d - x))), 2)} = ${plain(f(T), 1)}$`, `Difference: ${plain(v, 1)}`] }; } },
    { s: 'The line below the curve', make: r => { const x0 = r.int(10, 40), q = r.int(100, 900), g = r.int(5, 40), x = x0 + r.int(-9, 15), v = q - g * (x - x0); return { q: `With ${x0} places, the reactions cost ${q} euros on average, and one more place would save ${g} euros. What does the cut say: how much do the reactions cost with ${x} places <b>at least</b>?`, num: v, tol: .001, hint: 'cost − saving · (additional places)', steps: [`$${q} - ${g} \\cdot (${x} - ${x0}) = ${v}$`] }; } },
    { s: 'How far away can we be?', make: r => { const L = r.int(300, 900) * 10, c = Array.from({ length: 3 }, () => L + r.int(1, 90) * 10), v = 100 * (Math.min(...c) - L) / L; return { q: `Three plans were tried. They cost ${c.map(x => plain(x)).join(', ')} euros. The first stage says: no plan can cost less than ${plain(L)}. By how many percent can the best tried plan be too expensive at most? (Two decimals, in percent of the lower bound.)`, num: v, tol: .011, hint: '(upper − lower) / lower', steps: [`Upper bound: ${plain(Math.min(...c))}`, `$(${plain(Math.min(...c))} - ${plain(L)}) / ${plain(L)}$, so ${plain(v, 2)}%`] }; } },
    { s: 'How many stories has the tree?', make: r => { const b = r.int(2, 6), n = r.int(2, 9), v = b ** n; return { q: `In each month, ${b} things can happen. How many different stories does a tree for ${n} months have?`, num: v, tol: .5, hint: 'One factor for each month', steps: [`$${b}^{${n}} = ${plain(v)}$`] }; } },
    /* Part 5: 19-22 */
    { s: 'The worst fifth', make: r => { const C = Array.from({ length: 10 }, () => r.int(20, 150) * 10), s = [...C].sort((a, b) => b - a), v = (s[0] + s[1]) / 2; return { q: `The costs of ten weeks: ${C.join(', ')}. What is the average of the worst 20%?`, num: v, tol: .001, hint: 'The two most expensive weeks', steps: [`The two worst: ${s[0]} and ${s[1]}`, `Average: ${plain(v, Number.isInteger(v) ? 0 : 1)}`] }; } },
    { s: 'Without sorting', make: r => { const C = Array.from({ length: 5 }, () => r.int(20, 150) * 10), b = r.pick([.6, .8]), e = r.int(30, 140) * 10, v = e + mean(C.map(c => pos(c - e))) / (1 - b); return { q: `Five weeks cost ${C.join(', ')}. Calculate the formula of Rockafellar and Uryasev for the limit η = ${e} and β = ${b}. (One decimal.)`, num: v, tol: .06, hint: 'η + average excess / (1 − β)', steps: [`Excess: ${C.map(c => pos(c - e)).join(', ')}. Average: ${plain(mean(C.map(c => pos(c - e))), 1)}`, `$${e} + ${plain(mean(C.map(c => pos(c - e))), 1)} / ${plain(1 - b, 1)} = ${plain(v, 1)}$`] }; } },
    { s: 'The dial', make: r => { const l = r.int(1, 9) / 10, P = Array.from({ length: 2 }, () => { const a = r.int(400, 700) * 10; return [a, a + r.int(100, 900) * 10]; }), f = p => (1 - l) * p[0] + l * p[1], v = Math.min(...P.map(f)); return { q: `Plan A: average ${plain(P[0][0])}, worst tenth ${plain(P[0][1])}. Plan B: average ${plain(P[1][0])}, worst tenth ${plain(P[1][1])}. The dial is λ = ${l}. What is the value of the better plan? (Low is good.)`, num: v, tol: .6, hint: '(1 − λ) · average + λ · worst tenth', steps: [`A: ${plain(f(P[0]))}, B: ${plain(f(P[1]))}`, `The better one: ${plain(v)}`] }; } },
    { s: 'The price of a quiet night', make: r => { const a = r.int(400, 700) * 10, w = a + r.int(300, 900) * 10, b = a + r.int(5, 60) * 10, u = w - r.int(100, 280) * 10, v = (w - u) / (b - a); return { q: `Plan A costs ${plain(a)} on average and ${plain(w)} in the worst tenth. Plan B costs ${plain(b)} and ${plain(u)}. How many euros less does the worst tenth cost for each euro that you pay more on average? (One decimal.)`, num: v, tol: .06, hint: 'Win in the bad weeks / additional average cost', steps: [`$(${plain(w)} - ${plain(u)}) / (${plain(b)} - ${plain(a)}) = ${w - u} / ${b - a} = ${plain(v, 1)}$`] }; } },
    /* Part 6: 23-26 */
    { s: 'Everything at its worst', make: r => { const n = r.int(3, 5), W = Array.from({ length: n }, () => r.int(15, 50) / 10), R = W.map(() => r.int(1, 12) / 10), v = sum(W) + sum(R); return { q: `A truck with ${n} machines. Estimated weights: ${W.map(x => plain(x, 1)).join('; ')} tons. Reserves: ${R.map(x => plain(x, 1)).join('; ')}. How heavy can the load be at most? (One decimal.)`, num: v, tol: .001, hint: 'All weights and all reserves', steps: [`$${plain(sum(W), 1)} + ${plain(sum(R), 1)} = ${plain(v, 1)}$`] }; } },
    { s: 'A budget for bad luck', make: r => { const n = r.int(4, 6), W = Array.from({ length: n }, () => r.int(15, 50) / 10), R = W.map(() => r.int(1, 15) / 10), g = r.int(1, 3), s = [...R].sort((a, b) => b - a).slice(0, g), v = sum(W) + sum(s); return { q: `Estimated weights: ${W.map(x => plain(x, 1)).join('; ')} tons. Reserves: ${R.map(x => plain(x, 1)).join('; ')}. The plan must work if any ${g} of the machines ${g > 1 ? 'are' : 'is'} as heavy as possible. How many tons must the truck be able to carry at least? (One decimal.)`, num: v, tol: .001, hint: `The estimates and the ${g} largest ${g > 1 ? 'reserves' : 'reserve'}`, steps: [`Estimates: ${plain(sum(W), 1)}`, `Largest reserves: ${s.map(x => plain(x, 1)).join(', ')}. Together ${plain(v, 1)}`] }; } },
    { s: 'The smallest regret', make: r => { const T = Array.from({ length: 3 }, () => Array.from({ length: 3 }, () => r.int(20, 99) * 10)), B = [0, 1, 2].map(j => Math.min(...T.map(t => t[j]))), M = T.map(t => Math.max(...t.map((x, j) => x - B[j]))), v = Math.min(...M); return { q: `Costs in the futures 1, 2, 3. Plan A: ${T[0].join(', ')}. Plan B: ${T[1].join(', ')}. Plan C: ${T[2].join(', ')}. How large is the largest regret of the plan with the smallest largest regret? (R6: regret = cost − best cost in the same future.)`, num: v, tol: .001, hint: 'First the best cost in each future, then the differences', steps: [`Best costs: ${B.join(', ')}`, `Largest regret: A ${M[0]}, B ${M[1]}, C ${M[2]}`, `The smallest: ${v}`] }; } },
    { s: 'All at once?', make: r => { const n = r.int(3, 12), p = r.pick([5, 10, 20, 25]), v = 1 / (p / 100) ** n; return { q: `Each of ${n} independent machines is near its highest weight with ${p}%. On average, after how many trips are <b>all</b> of them so heavy at the same time? Give it as a power of 10. (One decimal, for example 3.7 for 10^3.7.)`, num: Math.log10(v), tol: .06, hint: `log₁₀ of 1/p^${n}`, steps: [`$${n} \\cdot \\log_{10}(1/${plain(p / 100, 2)}) = ${n} \\cdot ${plain(Math.log10(100 / p), 4)} = ${plain(Math.log10(v), 1)}$`] }; } },
    /* Part 7: 27-31 */
    { s: 'Up and down together', make: r => { const a = r.int(2, 20), b = r.int(2, 20), p = r.int(-5, 9) / 10, v = root(a * a + b * b + 2 * p * a * b); return { q: `The weekly demand of two families has the standard deviations ${a} and ${b}, and the correlation ${plain(p, 1)}. What is the standard deviation of the sum? (Two decimals.)`, num: v, tol: .011, hint: '√(a² + b² + 2ρab)', steps: [`$${a}^2 + ${b}^2 + 2 \\cdot ${plain(p, 1)} \\cdot ${a} \\cdot ${b} = ${plain(v * v, 1)}$`, `Root: ${plain(v, 2)}`] }; } },
    { s: 'How large was the lie?', make: r => { const o = r.int(400, 700) * 10, t = o - r.int(10, 90) * 10, c = t - r.int(10, 100) * 10, v = 100 * (o - c) / o - 100 * (o - t) / o; return { q: `Today a week costs ${plain(o)}. A consultant promises ${plain(c)} with flexible teams. In reality it is ${plain(t)}. By how many percentage points of today's cost was the promised saving too large? (One decimal.)`, num: v, tol: .06, hint: 'Two savings in percent of today', steps: [`Promised: ${plain(100 * (o - c) / o, 2)}%, real: ${plain(100 * (o - t) / o, 2)}%`, `Difference: ${plain(v, 1)} points`] }; } },
    { s: 'New chances', make: r => { const A = [r.int(200, 600) * 10, r.int(200, 600) * 10], B = [r.int(200, 600) * 10, r.int(200, 600) * 10], p = r.int(1, 9) * 10, f = c => c[0] * p / 100 + c[1] * (1 - p / 100), v = Math.min(f(A), f(B)); return { q: `Plan A costs ${plain(A[0])} if the market grows and ${plain(A[1])} if not. Plan B costs ${plain(B[0])} and ${plain(B[1])}. The market grows with ${p}%. What does the better plan cost on average?`, num: v, tol: .6, hint: 'Two averages, take the smaller one', steps: [`A: ${plain(f(A))}, B: ${plain(f(B))}`, `Better: ${plain(v)}`] }; } },
    { s: 'From which chance on?', make: r => { const a = r.int(200, 400) * 10, d = r.int(10, 90) * 10, e = r.int(10, 90) * 10, v = 100 * d / (d + e); return { q: `If the market does <b>not</b> grow, the large hall costs ${plain(d)} euros more than the small one. If it grows, the large hall costs ${plain(e)} less. From which chance of growth on, in percent, is the large hall better on average? (One decimal.)`, num: v, tol: .06, hint: 'p · win = (1 − p) · loss', steps: [`$p \\cdot ${e} = (1 - p) \\cdot ${d}$`, `$p = ${d} / (${d} + ${e})$, so ${plain(v, 1)}%`] }; } },
    { s: 'Did the plan hold?', make: r => { const p = r.int(300, 600) * 10, a = p + r.int(-20, 90) * 10, q = r.int(300, 600) * 10, b = q + r.int(-20, 90) * 10, v = 100 * ((a - p) / p); return { q: `A plan promised ${plain(p)} pounds a week with the futures of the first year. In the second year it costs ${plain(a)}. By how many percent is it more expensive than promised? (One decimal, negative if cheaper.)`, num: v, tol: .06, hint: '(real − promised) / promised', steps: [`$(${plain(a)} - ${plain(p)}) / ${plain(p)}$, so ${plain(v, 1)}%`] }; } }],
  quiz: [
    { q: 'Why is the plan for the average future often bad?', opts: [['The average future never comes, and mistakes on both sides cost differently', 'Empty places cost 10, missing ones 30.'], ['Averages are hard to calculate', 'They are easy. This is why everybody uses them.'], ['It always has too many places', 'Here it had too few.']] },
    { q: 'Demand 100 or 200, each 50%. A place costs 10, a missing one 30. What does the plan with 150 places cost on average?', num: 2250, tol: .5, hint: '1,500 + ½ · 50 · 30', why: 'It promised 1,500.' },
    { q: 'What is recourse?', opts: [['What you can still do after you have seen the future', 'The second stage.'], ['The first decision', 'It is made before.'], ['A discount for early contracts', 'No.']] },
    { q: 'Which order is always right?', opts: [['WS ≤ SP ≤ EV', 'Knowing beats planning, and planning beats the average.'], ['SP ≤ WS ≤ EV', 'Nobody can beat somebody who knows the future.'], ['EV ≤ SP ≤ WS', 'It is the other way round.']] },
    { q: 'WS = 4,000, SP = 4,600, EV = 4,700. What may perfect information cost at most?', num: 600, tol: .5, hint: 'SP − WS', why: 'No forecast can be worth more.' },
    { q: 'What did Jordan and Graves find?', opts: [['A ring with a few skills brings almost as much as full flexibility', 'The help travels along the chain.'], ['Every team must be able to do everything', 'It costs much more, and brings hardly more.'], ['Specialists are always better', 'Not if the demand goes up and down.']] },
    { q: 'What happens to the promise of a model if you give it more random futures?', opts: [['It rises towards the true value', 'With few futures, it is too good.'], ['It falls', 'With few futures, it is already too low.'], ['It stays the same', 'On average it rises.']] },
    { q: 'What does a cut tell the first stage?', opts: [['What the reactions cost at least, for every first decision', 'A line below the curve.'], ['Which future will come', 'Nobody knows this.'], ['That the plan is optimal', 'Only if the bounds meet.']] },
    { q: 'The four worst of 40 weeks cost 900, 800, 700 and 600. What is the CVaR of the worst 10%?', num: 750, tol: .01, hint: 'Their average', why: '10% of 40 weeks are 4 weeks.' },
    { q: 'Why is the CVaR useful in a linear model?', opts: [['With one limit and one variable for each future, it is linear', 'No sorting needed.'], ['It is always smaller than the average', 'It is larger.'], ['It needs no futures', 'It needs all of them.']] },
    { q: 'Weights 4, 5, 6 tons, reserves 1, 2, 0.5. Γ = 1. How much must the truck carry?', num: 17, tol: .001, hint: '15 + the largest reserve', why: 'One machine may be as heavy as possible, and the worst one is meant.' },
    { q: 'What is the danger if you draw each demand separately?', opts: [['You lose that they rise together, and flexible plans look too good', 'The mistake of the consultant.'], ['It takes too long', 'It is even faster.'], ['The averages become wrong', 'They stay right. This is why nobody notices.']] },
    { q: 'Which decisions fit best to models with many futures?', opts: [['Large ones about sums, that must be made now', 'Halls, places, trucks.'], ['The order of one product for next Monday', 'A quantile is enough.'], ['Decisions that can be changed every hour', 'Then you can wait and see.']] }],
  handoff: ['r12', 'With 52 weeks of the past, you could plan eight teams. But on Monday the shop must order 1,000 single products. For them, last year is a bad advisor, as you saw in R10. You need a forecast. Not one number, but the right one for this decision. How do you teach a forecasting model what a mistake costs? And is a better forecast always a better decision? The last lesson of this stage connects everything.'],
  figs: {
    halls(b) { figure(b, 'One plan, four futures', 'Euros a month. Places 10, transfer 8, stranger 30.'); let n = 135, s = 135; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 290, w => { const C = FUT.map(([, , a, c]) => react(n, s, a, c)), base = 10 * (n + s), avg = base + sum(FUT.map((f, i) => f[1] * C[i])), F = frame(w, 290, [0, 4, [], ''], [0, 7000, [0, 2000, 4000, 6000], 'euros'], 42), g = F.X(1) - F.X(0), bw = g * .6; return F.grid + FUT.map((f, i) => `<rect x="${F.X(i + .5) - bw / 2}" y="${F.Y(base)}" width="${bw}" height="${F.Y(0) - F.Y(base)}" fill="var(--teal)"/><rect x="${F.X(i + .5) - bw / 2}" y="${F.Y(Math.min(7000, base + C[i]))}" width="${bw}" height="${F.Y(base) - F.Y(Math.min(7000, base + C[i]))}" fill="var(--hot)"/><text x="${F.X(i + .5)}" y="${F.Y(Math.min(7000, base + C[i])) - 6}" text-anchor="middle" font-weight="650">${fmt(base + C[i])}</text><text x="${F.X(i + .5)}" y="${F.Y(0) + 17}" text-anchor="middle">${w < 480 ? ['quiet', 'north', 'south', 'both'][i] : f[0]}</text><text x="${F.X(i + .5)}" y="${F.Y(0) + 33}" text-anchor="middle">${pc(f[1])}</text>`).join('') + `<path d="M${F.X(0)} ${F.Y(avg)}H${F.X(4)}" stroke="var(--ink)" stroke-width="2.5" stroke-dasharray="7 5"/>`; }, 'Four bars and a line for the average', true), go = () => { draw(); const avg = 10 * (n + s) + sum(FUT.map(f => f[1] * react(n, s, f[2], f[3]))); say.innerHTML = `${n} + ${s} = ${n + s} places. On average this plan costs <b>${fmt(avg, 0)} euros</b>. ${Math.abs(avg - 3500) < .5 ? '<b>This is the best that is possible.</b>' : `The best plans cost 3,500, so ${fmt(avg - 3500, 0)} less.`}`; }; b.append(legend([['Places', 'var(--teal)'], ['Reaction', 'var(--hot)'], ['Average of all futures', 'var(--ink)']]), say); controls(b, range('Places north', { min: 80, max: 220, step: 5, value: n, show: v => v }, v => { n = v; go(); }), range('Places south', { min: 80, max: 220, step: 5, value: s, show: v => v }, v => { s = v; go(); })); go(); },
    gaps(b) { figure(b, 'Two gaps', 'Cost per month. The stranger’s price decides how much planning is worth.'); let o = 30; const say = el('<p class="say" role="status"></p>'), R = () => { const f = (x, y) => 10 * (x + y) + sum(FUT.map(([, p, a, c]) => { const q = pos(a - x), h = pos(c - y), t = Math.min(q, pos(y - c)) + Math.min(h, pos(x - a)); return p * (Math.min(8, o) * t + o * (q + h - t)); })), S = []; for (let x = 50; x <= 200; x += 5) S.push(f(x, x)); return [o >= 10 ? 2700 : 270 * o, Math.min(...S), f(135, 135)]; }, draw = plot(b, 190, w => { const [a, c, e] = R(), top = 5500, L = 0, X = v => L + v / top * (w - 70), row = (y, t, v, col) => `<text x="0" y="${y + 11}" font-weight="650">${t}</text><rect x="0" y="${y + 17}" width="${X(v)}" height="24" rx="3" fill="var(--${col})"/><text x="${X(v) + 7}" y="${y + 34}" font-weight="700">${fmt(v, 0)}</text>`; return row(4, 'WS: you know the future', a, 'teal') + row(62, 'SP: best plan for all futures', c, 'navy') + row(120, 'EV: plan for the average', e, 'hot'); }, 'Three bars', true), go = () => { draw(); const [a, c, e] = R(); say.innerHTML = `A stranger costs ${o} euros. To know the future is worth <b>${fmt(c - a, 0)}</b> a month, to think in futures <b>${fmt(e - c, 0)}</b>. ${e - c < 60 ? 'Here the average plan is good enough.' : e - c > 400 ? 'Here the average plan is dangerous.' : ''}`; }; b.append(say); controls(b, range('Price of a stranger', { min: 12, max: 60, step: 2, value: o, show: v => v + ' euros' }, v => { o = v; go(); })); go(); },
    links(b) { figure(b, 'Which skill is worth teaching?', 'Pounds per week, if skills are added one after the other. Real demand of 52 weeks. The axis begins at 5,000.'); let k = 0; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 290, w => { const F = frame(w, 290, [-.5, 8.5, [], 'number of additional skills'], [5000, 5600, [5000, 5200, 5400, 5600], 'pounds'], 44), P = LINKS.map((l, i) => [F.X(i), F.Y(l[1])]); return F.grid + `<path d="M${P.map(p => p.join(' ')).join('L')}" fill="none" stroke="var(--teal)" stroke-width="3"/>` + P.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="${i === k ? 9 : 5.5}" fill="var(--${i === k ? 'hot' : 'teal'})"/><text x="${p[0]}" y="${F.Y(5000) + 17}" text-anchor="middle">${i === 8 ? '56' : i}</text>`).join(''); }, 'A falling line that becomes flat', true), go = () => { draw(); const [t, v] = LINKS[k]; say.innerHTML = k ? `${k === 8 ? '<b>All 56 skills</b>' : `Skill ${k}: <b>${t}</b>`}. ${fmt(v)} pounds a week, ${fmt(5552 - v)} less than without any. ${k === 8 ? 'Not one pound better than the seven.' : `This is ${pc((5552 - v) / 433)} of the full benefit.`}` : 'Each team packs only its own family: 5,552 pounds a week.'; }; b.append(say); controls(b, range('Skills', { min: 0, max: 8, value: 0, show: v => v === 8 ? '56' : v }, v => { k = v; go(); })); go(); },
    sample(b) { figure(b, 'The promise and the truth', 'Average of 4,000 trials. The best possible plan costs 5,552. The axis begins at 4,400.'); let k = 1; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 290, w => { const F = frame(w, 290, [-.3, 4.3, [], 'number of futures in the model'], [4400, 6400, [4500, 5000, 5500, 6000], 'pounds'], 44), L = (j, c) => `<path d="M${SAMPLE.map((r, i) => `${F.X(i)} ${F.Y(r[j])}`).join('L')}" fill="none" stroke="var(--${c})" stroke-width="3"/>` + SAMPLE.map((r, i) => `<circle cx="${F.X(i)}" cy="${F.Y(r[j])}" r="${i === k ? 8 : 5}" fill="var(--${c})"/>`).join(''); return F.grid + `<path d="M${F.X(-.3)} ${F.Y(5552)}H${F.X(4.3)}" stroke="var(--ink)" stroke-width="2" stroke-dasharray="7 5"/><path d="M${F.X(k)} ${F.Y(SAMPLE[k][1])}V${F.Y(SAMPLE[k][2])}" stroke="var(--ink)" stroke-width="2"/>` + L(1, 'teal') + L(2, 'hot') + SAMPLE.map((r, i) => `<text x="${F.X(i)}" y="${F.Y(4400) + 17}" text-anchor="middle">${r[0]}</text>`).join(''); }, 'Two lines that come nearer to each other', true), go = () => { draw(); const [n, p, t] = SAMPLE[k]; say.innerHTML = `${n} futures: the model promises <b>${fmt(p)}</b>, the plan really costs <b>${fmt(t)}</b>. The lie is ${fmt(t - p)} pounds wide.`; }; b.append(legend([['What the plan really costs', 'var(--hot)'], ['What the model promises', 'var(--teal)'], ['Best possible', 'var(--ink)']]), say); controls(b, range('Futures', { min: 0, max: 4, value: 1, show: v => SAMPLE[v][0] }, v => { k = v; go(); })); go(); },
    cuts(b) { figure(b, 'Lines from below', 'One team for all families. The curve (gray) is unknown to the first stage. It only sees the lines.'); const { D } = WEEKS(), T = Array.from({ length: 52 }, (_, s) => sum(D.map(d => d[s]))), q = x => 400 * mean(T.map(t => pos(t - x))), g = x => -400 * T.filter(t => t > x).length / 52, f = x => 100 * x + q(x); let S; const start = () => S = { x: 0, cuts: [], up: Infinity, lo: 0, n: 0, end: false }, low = x => 100 * x + Math.max(0, ...S.cuts.map(([a, s]) => a + s * x)), step = () => { if (S.end) return; S.n++; S.last = S.x; const v = q(S.x), s = g(S.x); S.cuts.push([v - s * S.x, s]); S.up = Math.min(S.up, f(S.x)); let b = [1e9, 0]; const X = [0]; S.cuts.forEach((c, i) => { X.push(-c[0] / c[1]); S.cuts.slice(0, i).forEach(d => { if (Math.abs(c[1] - d[1]) > 1e-9) X.push((d[0] - c[0]) / (c[1] - d[1])); }); }); X.filter(x => x >= 0 && x < 100).forEach(x => { const l = low(x); if (l < b[0] - 1e-9) b = [l, x]; }); S.lo = b[0]; S.x = b[1]; if (S.up - S.lo < 1) S.end = true; }; start(); const say = el('<p class="say" role="status"></p>'), draw = plot(b, 300, w => { const F = frame(w, 300, [0, 66, [0, 10, 20, 30, 40, 50, 60], 'places'], [0, 13000, [0, 4000, 8000, 12000], 'pounds'], 48), P = Array.from({ length: 133 }, (_, i) => i / 2), c = k => P.map(x => `${F.X(x)} ${F.Y(Math.min(13000, k(x)))}`).join('L'); return F.grid + `<path d="M${c(f)}" fill="none" stroke="var(--line)" stroke-width="6"/>` + S.cuts.map(([a, s]) => { const pts = P.filter(x => { const y = 100 * x + a + s * x; return y >= 0 && y <= 13000; }); return pts.length > 1 ? `<path d="M${F.X(pts[0])} ${F.Y(100 * pts[0] + a + s * pts[0])}L${F.X(pts.at(-1))} ${F.Y(100 * pts.at(-1) + a + s * pts.at(-1))}" stroke="var(--teal)" stroke-width="1.6" opacity=".75"/>` : ''; }).join('') + (S.n ? `<path d="M${c(low)}" fill="none" stroke="var(--teal)" stroke-width="3.5"/><circle cx="${F.X(S.last)}" cy="${F.Y(f(S.last))}" r="7" fill="var(--hot)"/>` : '') + (S.n && !S.end ? `<circle cx="${F.X(S.x)}" cy="${F.Y(S.lo)}" r="7" fill="var(--navy)"/>` : ''); }, 'A bowl and lines that touch it from below', true), go = () => { draw(); say.innerHTML = S.n ? `Step ${S.n}: with ${fmt(S.last, 1)} places, the plan costs ${fmt(f(S.last), 0)}. Best plan so far <b>${fmt(S.up, 0)}</b>, no plan can be below <b>${fmt(S.lo, 0)}</b>. ${S.end ? '<b>The bounds have met.</b>' : `Next try: ${fmt(S.x, 1)} places, the lowest point of the lines.`}` : 'The first stage knows nothing yet. It begins with 0 places. Click for the first line.'; }; b.append(legend([['Lines and their upper edge', 'var(--teal)'], ['Tried plan', 'var(--hot)'], ['Next try', 'var(--navy)']]), say); const B = (t, h) => { const x = el(`<button type="button" class="go">${t}</button>`); x.onclick = () => { h(); go(); }; return x; }; controls(b, B('Next line', step), B('Start again', start)); go(); },
    tail(b) { figure(b, '52 weeks, sorted', 'Pounds per week. Red: the worst tenth. Each team has the same quantile of its own weeks.'); let k = 75; const { D } = WEEKS(), A = D.map(d => d.slice(0, 52)), S = A.map(d => [...d].sort((a, b) => a - b)), say = el('<p class="say" role="status"></p>'), cost = () => { const x = S.map(s => s[Math.min(51, Math.max(0, Math.ceil(k / 100 * 52 - 1e-9)))]); return [sum(x), Array.from({ length: 52 }, (_, i) => 100 * sum(x) + 400 * sum(A.map((d, j) => pos(d[i] - x[j])))).sort((a, b) => b - a)]; }, draw = plot(b, 280, w => { const [, c] = cost(), F = frame(w, 280, [0, 52, [], ''], [0, 19000, [0, 5000, 10000, 15000], 'pounds'], 48), bw = (F.X(1) - F.X(0)) * .84, m = mean(c); return F.grid + c.map((v, i) => `<rect x="${F.X(i)}" y="${F.Y(Math.min(19000, v))}" width="${bw}" height="${F.Y(0) - F.Y(Math.min(19000, v))}" fill="var(--${i < 5 ? 'hot' : 'teal'})"/>`).join('') + `<path d="M${F.X(0)} ${F.Y(m)}H${F.X(52)}" stroke="var(--ink)" stroke-width="2" stroke-dasharray="7 5"/>`; }, 'Bars from the most expensive to the cheapest week', true), go = () => { draw(); const [x, c] = cost(), v = (sum(c.slice(0, 5)) + .2 * c[5]) / 5.2; say.innerHTML = `${fmt(x, 1)} places. Average <b>${fmt(mean(c), 0)}</b>, average of the worst tenth <b>${fmt(v, 0)}</b>, worst week ${fmt(c[0], 0)}. ${k < 60 ? 'Few places: cheap quiet weeks, terrible bad ones.' : k > 90 ? 'Safe, and expensive in every single week.' : ''}`; }; b.append(legend([['Worst tenth', 'var(--hot)'], ['Other weeks', 'var(--teal)'], ['Average', 'var(--ink)']]), say); controls(b, range('Quantile for the places', { min: 30, max: 98, value: 75, show: v => v + '%' }, v => { k = v; go(); })); go(); },
    dial(b) { figure(b, 'The price of a quiet night', 'Each point is the best plan for one position of the dial. The axes do not begin at 0.'); let k = 0; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 290, w => { const F = frame(w, 290, [5300, 7300, w < 480 ? [5500, 6000, 6500, 7000] : [5500, 6000, 6500, 7000], 'average week'], [8000, 13600, [8000, 10000, 12000], 'worst tenth'], 48); return F.grid + `<path d="M${DIAL.map(d => `${F.X(d[2])} ${F.Y(d[3])}`).join('L')}" fill="none" stroke="var(--teal)" stroke-width="3"/>` + DIAL.map((d, i) => `<circle cx="${F.X(d[2])}" cy="${F.Y(d[3])}" r="${i === k ? 9 : 6}" fill="var(--${i === k ? 'hot' : 'teal'})"/>`).join(''); }, 'A curve that falls steeply and then becomes flat', true), go = () => { draw(); const [l, x, a, c, m] = DIAL[k]; say.innerHTML = `λ = ${l}: ${fmt(x, 1)} places. Average <b>${fmt(a)}</b>, worst tenth <b>${fmt(c)}</b>, worst week ${fmt(m)}. ${k ? `Compared with λ = 0: ${pc(a / 5552 - 1)} more on average, ${pc(1 - c / 13035)} less in a bad week.` : 'Only the average counts.'}`; }; b.append(say); controls(b, range('Dial', { min: 0, max: 6, value: 0, show: v => 'λ = ' + DIAL[v][0] }, v => { k = v; go(); })); go(); },
    budget(b) { figure(b, 'How much bad luck do you insure?', 'Ten machines, 20 tons. The best load for each budget Γ.'); let k = 0; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 250, w => { const [L, p] = GAMMA[k], S = [...L].sort((a, c) => LOAD[c][2] - LOAD[a][2]).slice(0, k), X = v => v / 23 * w, o = []; let x = 0; L.forEach(i => { const [n, m, r] = LOAD[i]; o.push(`<rect x="${X(x) + 1}" y="20" width="${X(m) - 2}" height="62" rx="4" fill="var(--teal)"/><text x="${X(x + m / 2)}" y="57" text-anchor="middle" font-weight="700" style="fill:var(--bg)">${n}</text>`); x += m; }); S.forEach(i => { const [n, , r] = LOAD[i]; o.push(`<rect x="${X(x) + 1}" y="20" width="${Math.max(2, X(r) - 2)}" height="62" rx="4" fill="var(--hot)"/>`); x += r; }); const v = sum(L.map(i => LOAD[i][3])); return `<text x="0" y="12">weight</text>` + o.join('') + `<path d="M${X(20)} 8V96" stroke="var(--ink)" stroke-width="3"/><text x="${X(20) - 6}" y="110" text-anchor="end">20 tons</text><text x="0" y="146">income</text><rect x="0" y="152" width="${v / 3700 * w}" height="26" rx="4" fill="var(--navy)"/><text x="${v / 3700 * w - 8}" y="170" text-anchor="end" font-weight="700" style="fill:var(--bg)">${fmt(v)} euros</text><text x="0" y="204">chance to be too heavy</text><rect x="0" y="210" width="${Math.max(1.5, p * w)}" height="26" rx="4" fill="var(--hot)"/><text x="${p * w + 8}" y="228" font-weight="700">${p < .0001 ? 'below 0.01%' : pc(p, p < .02 ? 2 : 0)}</text>`; }, 'A loaded truck and two bars', true), go = () => { draw(); const [L, p] = GAMMA[k], v = sum(L.map(i => LOAD[i][3])); say.innerHTML = `Γ = ${k}: machines ${L.map(i => LOAD[i][0]).join(', ')}, planned ${fmt(sum(L.map(i => LOAD[i][1])), 1)} tons. <b>${fmt(v)} euros</b>${k ? `, ${pc(1 - v / 3290)} less than without any care` : ''}. ${k === 0 ? 'Almost every second trip ends on the scale of the police.' : k === 2 ? '<b>A good place to stop.</b>' : k > 3 ? 'More care brings nothing any more.' : ''}`; }; b.append(legend([['Estimated weight', 'var(--teal)'], ['Insured reserves', 'var(--hot)']]), say); controls(b, range('Budget Γ', { min: 0, max: 6, value: 0, show: v => v }, v => { k = v; go(); })); go(); } } }; }
