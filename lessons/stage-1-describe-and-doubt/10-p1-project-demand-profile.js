/* Project of stage 1: the demand profile of 500 real products. Data: data/s3-demand.js (weekly.csv, prices.csv). */
{ const R = String.raw, { sum, mean, sd } = Stat,
  plain = (x, d = 0) => fmt(x, d).replace(/,/g, '').replace('−', '-'), pc = (x, d = 0) => fmt(x * 100, d) + '%',
  zq = { .95: 1.6448536269514722 },
  rhythm = w => { const s = w.filter(v => v), n = s.length; if (!n) return 'lumpy'; const m = mean(s), c = Stat.pvar(s) / m / m, a = w.length / n; return a < 1.32 ? c < .49 ? 'smooth' : 'erratic' : c < .49 ? 'intermittent' : 'lumpy'; },
  classes = v => { const t = sum(v), o = v.map((x, i) => [x, i]).sort((a, b) => b[0] - a[0]), c = []; let s = 0; o.forEach(([x, i]) => { s += x; c[i] = s / t < .8 ? 'A' : s / t < .95 ? 'B' : 'C'; }); return c; },
  P = Real.products, W = P.map(p => p.weeks), TOT = W.map(sum), VAL = P.map((p, i) => TOT[i] * p.price), ALL = sum(VAL), RH = W.map(rhythm), CL = classes(VAL), KINDS = ['smooth', 'erratic', 'intermittent', 'lumpy'],
  cell = (a, k) => P.map((_, i) => i).filter(i => CL[i] === a && RH[i] === k), share = ids => sum(ids.map(i => VAL[i])) / ALL,
  ZERO = sum(W.map(w => w.filter(v => !v).length)) / 24000, TOP = W.map((w, i) => Math.max(...w) / TOT[i]), GIANT = TOP.filter(v => v > .3).length, LATE = W.map((w, i) => sum(w.slice(36)) / TOT[i]), LATEALL = sum(W.map(w => sum(w.slice(36)))) / sum(TOT), SEASON = LATE.filter(v => v > .5).length, OVER = LATE.filter(v => v < .1).length,
  half = (a, b) => W.map(w => w.slice(a, b)), H1 = half(0, 24), H2 = half(24, 48), v = H => H.map((w, i) => sum(w) * P[i].price), R1 = H1.map(rhythm), R2 = H2.map(rhythm), C1 = classes(v(H1)), C2 = classes(v(H2)), SAMER = R1.filter((k, i) => k === R2[i]).length / 500, SAMEC = C1.filter((k, i) => k === C2[i]).length / 500,
  STOCK = H1.map(w => mean(w) + zq[.95] * Math.max(sd(w), .5)), BAD = W.map((w, i) => w.slice(24, 36).filter(x => x > STOCK[i]).length / 12), badOf = k => mean(BAD.filter((_, i) => R1[i] === k)),
  LOAD = `import numpy as np\nimport pandas as pd\n\nweekly = pd.read_csv("weekly.csv")        # code, week, units. No row = no sale\nprices = pd.read_csv("prices.csv").set_index("code")["price"]\nW = weekly.pivot_table(index="code", columns="week", values="units", aggfunc="sum", fill_value=0)\n`,
  DEF = `\ndef rhythm(table):                        # one word for each row of a table with weeks\n    sales = table.where(table > 0)          # weeks without a sale become empty\n    adi = table.shape[1] / sales.count(axis=1)\n    cv2 = (sales.std(axis=1, ddof=0) / sales.mean(axis=1)) ** 2\n    often, even = adi < 1.32, cv2 < 0.49\n    return pd.Series(np.select([often & even, often, even], ["smooth", "erratic", "intermittent"], "lumpy"), index=table.index)\n\ndef classes(value):                       # A, B or C for each product\n    value = value.sort_values(ascending=False)\n    share = value.cumsum() / value.sum()\n    return pd.Series(np.where(share < 0.80, "A", np.where(share < 0.95, "B", "C")), index=value.index)\n`;
Lessons.p1 = { code: 'P1', title: 'Project: the demand profile of 500 products', lead: 'A shop plans all its 500 products with the same rule. You find out how different they really are, how sure you can be, and you write one page that tells the manager which product needs which treatment.', strands: {},
  days: [
    ['Read and check', ['brief', 'trust'], 45, 'You will turn 17,000 rows into a table that you can trust.'],
    ['Value and rhythm', ['value', 'beat', 'matrix'], 85, 'You will sort 500 products in two directions, and see which groups really exist.'],
    ['The strange ones', ['giants', 'season'], 70, 'You will find products whose year was one single week, and products that live only before Christmas.'],
    ['How sure are you?', ['stable', 'promise', 'doubt'], 80, 'You will test your own groups with data that they have not seen.'],
    ['One rule for each group', ['rules', 'picture'], 75, 'You will decide what should be done differently, and draw one chart for the report.'],
    ['Write', ['write', 'grade'], 80, 'You will write one page for the manager, and grade it like a stranger.']],
  sections: [
  { id: 'brief', lens: 'sc', title: 'The assignment', html: R`
<p>The operations manager of an online shop for gifts writes:</p>
<p>"Our software plans all 500 products in the same way: average of the last weeks plus a safety for 95%. Some products are always missing, others fill the shelves. My two planners look at every product once a month, and they are tired. Please tell me which products need which treatment. One page. I have ten minutes on Friday."</p>
<p>Read the letter once more, slowly. He does not ask for an analysis. He asks which products should be treated <b>differently</b>. So before you start, write one sentence on paper: which decision will the manager take with your page? If a calculation does not help this decision, leave it out. This sentence is the most useful tool of the whole week, because 500 products offer a thousand interesting things to calculate.</p>
<p>You get two files. <code>weekly.csv</code> has the columns code, week and units: 48 weeks from January to the beginning of December 2011. <code>prices.csv</code> has the usual price of each product in pounds. The data are real. {{ret}}</p>
<p>As in project 0, the tasks tell you <b>what</b> to find, not how. You have met some of the results before (S3, S4, D4, T6), but one at a time. The new thing is to bring them together until they carry a decision. Calculate them yourself, and write down each number that surprises you. You will need it on Friday. Before the first calculation, look at some products with your own eyes. The figure sorts them into the groups that you will build in the first half of the project. Open five or six of them in different cells, and ask for each one whether "average of the last weeks" would have been a good order.</p>
<div data-fig="map"></div>` },
  { id: 'trust', lens: 'data', title: '1. Can you trust the table?', html: R`
<p>A manager will change the work of two people because of your numbers. So the first question is not what the table says, but whether you may believe it. In D4 you learned to ask before you calculate, and four questions are enough here. Does a product appear twice in the same week? Are there negative numbers? Does every product have a price? And what does a missing row mean?</p>
<p>The last one is the most important, because no program will ask it for you. A missing row can mean "nothing was sold" or "nobody wrote it down". For the averages of a whole year, the difference is large.</p>
<div data-run="0"></div>
<p>If a check finds nothing, that is a result too. Write it into your log as "checked, 0 cases", because in three months you will not remember whether you looked.</p>
<div data-ask="0"></div>` },
  { id: 'value', lens: 'sc', title: '2. Where is the money?', html: R`
<p>The planners have the same time for every product. Is this wise? It would be, if all products were equally important. Sort the products by their value: units of the year times price. Then cut the list into A, B and C at 80% and 95% of the total, as in S4. Guess first how many products make 80%.</p>
<div data-run="1"></div>
<p>Keep in mind what this list can say and what it cannot. It shows where the money moves. In S4 you learned that it does not show who needs the best service, and it says nothing about how hard a product is to plan. For this you need a second direction.</p>
<div data-ask="1"></div>` },
  { id: 'beat', lens: 'data', title: '3. How does each product sell?', html: R`
<p>The software calculates an average for every product. For which products does an average mean something? In S3 you used two questions. How often does a product sell, and how different are the amounts? The borders are 1.32 for the average distance between two weeks with a sale (ADI), and 0.49 for the squared coefficient of variation of the weeks with a sale (CV²).</p>
<div data-run="2"></div>
<p>Look at the number of smooth products. They are the ones for which the rule of the software was made. You now have a first answer to the letter: the same rule for all is a rule for a few.</p>
<div data-ask="2"></div>` },
  { id: 'matrix', lens: 'data', title: '4. Put both together', html: R`
<p>You have two lists, and neither of them makes a decision. An A product that sells every week and an A product that sells in jumps need different work, although the money is the same. So put both directions into one table with 3 rows and 4 columns. For each cell you need two numbers: how many products are inside, and which share of the value.</p>
<div data-run="3"></div>
<p>Look at the table for some minutes, like at a map, and read it as a planner who has too little time. Where are few products with much money? Their attention pays. Where are many products with little money? Their attention must cost nothing. Which cells are almost empty, so that a rule of their own is not worth it?</p>
<div data-ask="3"></div>` },
  { id: 'giants', lens: 'data', title: '5. A year in one week', html: R`
<p>The table gives every product a label. A label hides what is inside, so take some products out and look at them. In T5, one single week made a correlation of 0.98. In T6, single large orders broke the promise of 99%. Are such weeks an exception here, or are they common? For each product, calculate the share of the whole year that was sold in its largest week. If sales were spread evenly, this would be $1/48 = 2\%$.</p>
<div data-run="4"></div>
<p>What should be done with such a product? The average and the standard deviation describe a week that never existed. No formula will help, and a planner who looks at the numbers once a month will not find anything either. The better question goes to the sales team: who bought this, and will he come again?</p>
<div data-ask="4"></div>` },
  { id: 'season', lens: 'sc', title: '6. Waiting for Christmas', html: R`
<p>A large week can also have a reason that comes back every year. The shop sells gifts. Weeks 37 to 48 are a quarter of the weeks. If a product sold evenly, they would have 25% of its sales. Find the products that live mainly in this quarter, and those that disappear in it.</p>
<div data-run="5"></div>
<p>Now play the software for a moment: "average of the last weeks". For a product with a strong season, what will it order in September? And what in December? It will be late twice, once with too little and once with too much. This explains both complaints in the letter, the products that are missing and the ones that fill the shelves. The rule makes both mistakes with the same products.</p>
<div data-ask="5"></div>` },
  { id: 'stable', lens: 'data', title: '7. Would another half-year say the same?', html: R`
<p>Your groups look convincing now, and this is the moment to attack them yourself, before somebody else does. You have put 500 products into boxes. A planner will use these boxes for a year. But would the same product land in the same box, if you had looked at another half-year? Classify each product twice: once with weeks 1 to 24, once with weeks 25 to 48.</p>
<div data-run="6"></div>
<p>Many labels change. Does this mean that the work was useless? No, but it changes what you may recommend. A rule must not depend on the label too strongly: the treatment of neighboring groups should not be completely different. And the labels must be calculated again, for example every quarter. If you write this into your page yourself, it makes the page stronger. If the manager finds it out in June, it makes everything else weaker.</p>
<div data-ask="6"></div>` },
  { id: 'promise', lens: 'math', title: '8. Does the present rule keep its promise?', html: R`
<p>The manager believes that his software gives him 95%. Does it? The rule is $\mu + 1.645\,\sigma$. In T6 you tested it for all products together. Now test it for each kind of rhythm, and use a fair test, as you learned there. Learn from weeks 1 to 24, judge with weeks 25 to 36.</p>
<div data-run="7"></div>
<p>This is probably the strongest number of your page. Everything before has shown that the products are different. This shows that the difference costs the company something, and for which products it costs the most.</p>
<div data-ask="7"></div>` },
  { id: 'doubt', lens: 'sc', title: 'What do your data not know?', html: R`
<p>Before you give advice, make a list of the holes. Sales are not demand: if a product was missing, you see zero (S3). You have one Christmas, not five. You do not know the delivery times, the storage costs or the customers. And the prices are the usual ones, without discounts.</p>
<p>It is easy to write a long list, and it helps nobody. A manager reads it as "I am not responsible". So go one step further and sort the holes. A hole matters if a different answer would change your recommendation. For each one, imagine the worst answer and ask whether you would still write the same page.</p>
<div data-essay="0"></div>` },
  { id: 'rules', lens: 'sc', title: '9. Which product needs which treatment?', html: R`
<p>Now decide. You have two planners, and in one month they can look carefully at perhaps 60 products each. For all others, a rule must work alone. So the scarce thing is not information but the attention of two people, and it is a bottleneck as in R0. Give it to the products where an hour brings the most.</p>
<p>Make at most <b>five</b> groups. Do not use one rule for each of the twelve cells, because nobody would remember them, and you have seen that the labels move. A group is only worth having if something different is done for it. So each group needs four things:</p>
<ol><li>A clear border, so that a program can sort the products without asking you.</li><li>How the demand is forecast: from the last weeks, from last year's season, or not at all.</li><li>How the stock is set: with a bell, with quantiles of the data, with Poisson, or "order only when a customer orders".</li><li>Who looks at it, and how often.</li></ol>
<div data-essay="1"></div>
<div data-ask="8"></div>` },
  { id: 'picture', lens: 'data', title: '10. One chart', html: R`
<p>The page has room for one chart. Which one? Remember D4: first the question, then the chart. The manager's question is "why can I not treat them all in the same way?". A good answer is the map of all products: how often they sell, how uneven they sell, and where the money is.</p>
<div data-run="8"></div>
<p>Give your chart a title that says the message, not the content. "A few hundred products sell in lumps" is a message. "ADI against CV²" is not. Then show the chart to somebody for five seconds and ask what he has seen. If he describes the axes, the title is not doing its work.</p>` },
  { id: 'write', lens: 'sc', title: '11. Write the page', html: R`
<p>You know far more now than fits on one page, and leaving things out will hurt. Write in English, at most 350 words, for a manager who has never heard of ADI or CV². Use his language: "sells every week", "sells in jumps". Go back to the sentence that you wrote on the first day, and keep only what serves this decision. This structure works:</p>
<ol><li>The recommendation, in one or two sentences.</li><li>What you found: three or four numbers, each with its meaning.</li><li>The groups as a small list: which products, what changes, who does it.</li><li>What the two planners do differently from Monday on.</li><li>How sure you are, and what you could not see in the data.</li><li>One small first step that can be tested in a month, and the number that will show whether it works.</li></ol>
<p>The last point is the one that most reports forget. A manager rarely says yes to a new system. He often says yes to a test with a clear number at the end.</p>
<div data-fig="paper"></div>` },
  { id: 'grade', lens: 'sc', title: '12. Grade it like a stranger', html: R`
<p>Wait one day if you can. Then read the page as the manager would, on a Friday, with ten minutes. You will see things that you could not see while you were writing, because you no longer remember what you wanted to say and only see what is there. Tick only what is really on the page. The project is passed when all ten points are ticked.</p>
<div data-fig="rubric"></div>
<p>Your reports and written answers are collected in your <a href="#portfolio">portfolio</a>. You can save them as a file there. And stage 1 has an exam: <a href="#exam-1">27 questions in 90 minutes, with new numbers each time</a>. Take it when you feel ready.</p>` }],
  mine: [[R`Explain it`, R`One of the two planners says: "A computer cannot know my products, so I will continue to look at all of them." Answer in four or five sentences. Where is this planner right, and what do your numbers say?`], [R`Use it`, R`Choose a list of things that you manage yourself (courses, tasks, contacts, expenses). Sort it in two directions that need different actions, and write one rule for each group. Which group gets your attention, and which one runs alone?`], [R`Doubt it`, R`Which of your five groups would you give up first if the manager accepted only four? What does this tell you about the reason for this group?`]],
  asks: [
    { q: 'The table has 500 × 48 = 24,000 cells, but the file has only about 17,000 rows. What are the others?', opts: [['Weeks without a sale. They must become 0, not empty', 'Without the zeros, every average is too high, and slow products look like normal ones.'], ['Missing data. They should be filled with the average', 'Then a product that sells twice a year would sell every week.'], ['They can be ignored', 'For the total of the year, yes. For the rhythm they are the most important thing.']] },
    { q: 'Your A class is defined by value. Which important products does it not see?', opts: [['Cheap products that customers always buy together with others', 'If the cheap ribbon is missing, the whole order may be lost. In S4 this was trap 2: value is not damage.'], ['Products with a high price', 'They have a high value even with few sales.'], ['Products that sell every week', 'Most of them are in A or B anyway.']] },
    { q: 'Only a small part of the products is "smooth". Why is this normal for this shop?', opts: [['Many customers are resellers who order in boxes, so the amounts jump', 'The number of orders is quite even, but the size of the orders is not. This was the compound number of T6.'], ['The borders 1.32 and 0.49 are wrong', 'They are a convention. Other borders would move some products, not all.'], ['The shop has too few customers', 'It has thousands.']] },
    { q: 'A cell contains 3 products with 0.4% of the value. What do you do with it?', opts: [['Give it the rule of a neighboring cell', 'A rule of its own costs more attention than it can bring back.'], ['Make a special rule, because every cell is different', 'Twelve rules for two planners will not be followed.'], ['Remove the products from the shop', 'Three numbers in a table are not a reason to stop selling something.']] },
    { q: 'A product sold 95% of its year in one week. Next month the software plans it with average and standard deviation. What happens?', opts: [['It keeps a high stock for months, waiting for an order that may never come', 'The one week raises both the average and σ. The money lies on the shelf.'], ['It orders too little', 'Before the large week, yes. After it, far too much.'], ['Nothing, because outliers cancel out', 'There is nothing on the other side to cancel it. Demand cannot be negative.']] },
    { q: 'Look at the products that sold less than 10% in the last quarter. Which explanation should you check first?', opts: [['They were out of stock, or were taken out of the catalog', 'Then the zeros say nothing about demand. In S3 this was hidden demand. Ask before you call them dead.'], ['Customers do not like them', 'Possible, but it is the second question.'], ['A mistake in the file', 'You have checked the file in part 1.']] },
    { q: 'About four of ten products change their rhythm from one half-year to the other. What is the best consequence?', opts: [['Give similar treatment to neighboring groups, and sort again every quarter', 'Then a wrong label does only little harm, and not for long.'], ['Do not sort the products at all', 'Six of ten stay, and the extreme ones almost never change sides.'], ['Use longer decimals for the borders', 'The products move, not the borders.']] },
    { q: 'The rule was wrong more often than 5% in every group. In which group is this most dangerous?', opts: [['Where the money is: products of class A that sell in jumps', 'Each failure costs most there, and there are many of them.'], ['In the group with the highest percentage, always', 'Slow products fail often in percent, but each failure is one or two pieces.'], ['Nowhere. A few percent more do not matter', 'Two or three times as many empty shelves is what the manager feels.']] },
    { q: 'The planners can look at 120 products a month. Which 120?', opts: [['Those where a person knows something that the data do not: large single orders and seasonal products with much value', 'A person is good at asking customers. A computer is good at averages.'], ['The 120 with the lowest value, because the computer is bad at them', 'Hours of work for almost no money.'], ['The 120 with the smoothest demand', 'There, the computer is already as good as a person.']] }],
  essays: [
    { q: 'Name the two holes in the data that matter most for your advice. For each one, say how the recommendation could change, and how you could close the hole. 90 to 150 words.', min: 45, answer: R`<p>First, sales are not demand. If a product was out of stock for three weeks, I see three zeros and call it "lumpy". I would then give it less attention, although it needs more. To close the hole, I need the stock level of each day. Even a list of the days with an empty shelf would be enough.</p><p>Second, I have only one Christmas. ${SEASON} products sold more than half of their year in the last twelve weeks. For some this is the season. For others it may be one large customer or a new catalog. If I am wrong, the shop will buy too much next September. To close the hole, I need the sales of the year before, or at least the date when each product entered the catalog.</p><p>The missing storage costs matter less. They change how much safety is right, but not which products need another method.</p>`, points: ['You named two holes, not a long list.', 'For each one, you said what would change in the advice.', 'You said which data would close it.', 'You named one hole that does not matter, and why.'] },
    { q: 'Write down your groups. For each one: the border, the forecast, the stock, and who looks at it. 130 to 230 words. A list is fine.', min: 65, answer: R`<p><b>1. Seasonal (more than half of the sales in the last quarter).</b> No forecast from the last weeks. A planner decides in August, with the numbers of last year. Checked every week from September on. ${SEASON} products.</p><p><b>2. Single large orders (one week has more than 30% of the year, and not in group 1).</b> The software plans without the largest week. For orders above a limit, sales promises a date. A planner calls the customers.</p><p><b>3. Important and regular (class A or B, sells almost every week).</b> Forecast by the software. The stock comes from the quantile of the product's own past errors, not from the bell. A planner looks only at the ones that failed twice in a month.</p><p><b>4. Slow and cheap (class C).</b> No forecast. When the stock falls below a fixed number, order one box. The number comes from Poisson or from the data. Checked once a quarter, by a program.</p><p><b>5. The rest (class A or B, sells rarely).</b> Few products with some money. The planner decides one by one whether to keep stock or to order only for a customer.</p><p>All products are sorted again every quarter. A product must be in a new group twice before its rule changes, so that it does not jump back and forth.</p>`, points: ['At most five groups, and every product belongs to exactly one.', 'A program could sort the products with your borders.', 'Seasonal products and single large orders have their own answer.', 'Slow, cheap products cost almost no attention.', 'The work fits two planners.', 'You said how often the groups are calculated again.'] }],
  runs: [
    { files: 1, task: 'Set four numbers: <code>twice</code> (rows whose pair of code and week has already appeared), <code>negative</code> (rows with units below 0), <code>no_price</code> (products without a price), and <code>quiet</code> (the share of all 24,000 cells of <code>W</code> without a sale).', start: LOAD + R`print(weekly.head(3))
print(len(weekly), "rows,", W.shape)

twice = 
negative = 
no_price = 
quiet = 

print(twice, negative, no_price, round(quiet, 3))`, check: R`
assert W.shape == (500, 48), "Do not change W."
assert twice == 0 and negative == 0, "Look at duplicated(subset=[...]) and at a comparison with 0. Add up the True values with .sum()."
assert no_price == 0, "Which codes of W are not in prices.index?"
assert abs(quiet - ${plain(ZERO, 6)}) < 1e-4, "W == 0 is a table of True and False. Take the mean of all cells."`, hint: '<code>weekly.duplicated(subset=["code", "week"]).sum()</code>, <code>(~W.index.isin(prices.index)).sum()</code>, <code>(W == 0).to_numpy().mean()</code>', answer: LOAD + R`print(weekly.head(3))
print(len(weekly), "rows,", W.shape)

twice = weekly.duplicated(subset=["code", "week"]).sum()
negative = (weekly["units"] < 0).sum()
no_price = (~W.index.isin(prices.index)).sum()
quiet = (W == 0).to_numpy().mean()

print(twice, negative, no_price, round(quiet, 3))`, done: 'The table is clean. In almost three of ten weeks, a product does not sell at all.' },
    { files: 1, task: 'Make <code>table</code>: one row for each class A, B, C with the columns <code>products</code> (how many) and <code>value</code> (share of the total value). Use the running share, with the borders 0.80 and 0.95 (smaller than).', start: LOAD + R`
value = 



print(table.round(3))`, check: R`
assert list(table.index) == ["A", "B", "C"], "The rows should be A, B and C, in this order."
assert int(table.loc["A", "products"]) == ${CL.filter(c => c === 'A').length} and int(table.loc["C", "products"]) == ${CL.filter(c => c === 'C').length}, "Sort by value, then cumsum() / sum(). A: below 0.80. B: below 0.95."
assert abs(table["value"].sum() - 1) < 1e-6, "The three shares must add up to 1."`, hint: '<code>value = (W.sum(axis=1) * prices).sort_values(ascending=False)</code>, then <code>share = value.cumsum() / value.sum()</code> and <code>np.where</code> as in S4.', answer: LOAD + R`
value = (W.sum(axis=1) * prices).sort_values(ascending=False)
share = value.cumsum() / value.sum()
abc = np.where(share < 0.80, "A", np.where(share < 0.95, "B", "C"))
table = value.groupby(abc).agg(["size", "sum"])
table.columns = ["products", "value"]
table["value"] = table["value"] / value.sum()

print(table.round(3))`, done: 'About a quarter of the products brings 80% of the money, not 20%. Use your own curve, not the slogan.' },
    { files: 1, task: 'Make <code>kind</code>: for each product one of the words smooth, erratic, intermittent, lumpy. Use only the weeks with a sale for the average and the standard deviation (<code>ddof=0</code>). Then count them.', start: LOAD + R`
sales = W.where(W > 0)          # weeks without a sale become empty
adi = 
cv2 = 



print(kind.value_counts())`, check: R`
k = pd.Series(kind).value_counts()
assert abs(adi.median() - ${plain(Stat.q(W.map(w => 48 / w.filter(x => x).length), .5), 6)}) < 1e-3, "ADI: 48 weeks divided by the number of weeks with a sale."
assert int(k["smooth"]) == ${RH.filter(k => k === 'smooth').length} and int(k["lumpy"]) == ${RH.filter(k => k === 'lumpy').length}, "smooth: adi < 1.32 and cv2 < 0.49. erratic: often, but uneven. intermittent: rare, but even. lumpy: rare and uneven."`, hint: '<code>np.select([often & even, often, even], ["smooth", "erratic", "intermittent"], "lumpy")</code> with <code>often = adi < 1.32</code> and <code>even = cv2 < 0.49</code>. Put it into a <code>pd.Series</code>.', answer: LOAD + R`
sales = W.where(W > 0)          # weeks without a sale become empty
adi = 48 / sales.count(axis=1)
cv2 = (sales.std(axis=1, ddof=0) / sales.mean(axis=1)) ** 2
often = adi < 1.32
even = cv2 < 0.49
kind = pd.Series(np.select([often & even, often, even], ["smooth", "erratic", "intermittent"], "lumpy"), index=W.index)

print(kind.value_counts())`, done: 'Only a few products sell in the way that textbooks draw. Two groups, "erratic" and "lumpy", contain more than eight of ten.' },
    { files: 1, task: 'The functions <code>rhythm</code> and <code>classes</code> are given now. Make <code>count</code> (products in each cell) and <code>money</code> (share of the total value in each cell), both with the classes as rows and the rhythms as columns.', start: LOAD + DEF + R`
value = W.sum(axis=1) * prices
info = pd.DataFrame({"value": value, "abc": classes(value), "kind": rhythm(W)})

count = 
money = 
print(count)
print((money * 100).round(1))`, check: R`
assert int(count.loc["C", "lumpy"]) == ${cell('C', 'lumpy').length} and int(count.loc["A", "erratic"]) == ${cell('A', 'erratic').length}, "pd.crosstab(info['abc'], info['kind']) counts the products."
assert abs(float(money.loc["A", "erratic"]) - ${plain(share(cell('A', 'erratic')), 6)}) < 1e-4, "For the money: pivot_table with values='value' and aggfunc='sum', divided by the total value."`, hint: '<code>pd.crosstab(info["abc"], info["kind"])</code> and <code>info.pivot_table(index="abc", columns="kind", values="value", aggfunc="sum", fill_value=0) / value.sum()</code>', answer: LOAD + DEF + R`
value = W.sum(axis=1) * prices
info = pd.DataFrame({"value": value, "abc": classes(value), "kind": rhythm(W)})

count = pd.crosstab(info["abc"], info["kind"])
money = info.pivot_table(index="abc", columns="kind", values="value", aggfunc="sum", fill_value=0) / value.sum()
print(count)
print((money * 100).round(1))`, done: 'One cell holds more than half of the money. Another one holds almost a third of the products and a few percent of the money. These two cells need completely different treatment.' },
    { files: 1, task: 'For each product, <code>top</code> is the share of its yearly units in its largest week. Set <code>many</code>: the number of products with more than 30% in one week. Then look at the ten most extreme ones.', start: LOAD + R`
top = 
many = 
print(many, "products")
print(top.sort_values(ascending=False).head(10).round(2))
print("middle product:", round(top.median(), 3))`, check: R`
assert abs(top.max() - ${plain(Math.max(...TOP), 6)}) < 1e-4, "The largest week divided by the sum of the row: W.max(axis=1) / W.sum(axis=1)."
assert many == ${GIANT}, "Count the products with top > 0.30."`, hint: '<code>W.max(axis=1) / W.sum(axis=1)</code>', answer: LOAD + R`
top = W.max(axis=1) / W.sum(axis=1)
many = (top > 0.30).sum()
print(many, "products")
print(top.sort_values(ascending=False).head(10).round(2))
print("middle product:", round(top.median(), 3))`, done: 'Even the middle product sells about 14% of its year in its best week, seven times the even share.' },
    { files: 1, task: 'Calculate <code>late</code>: the share of the yearly units in weeks 37 to 48, for each product. Then <code>christmas</code> (products with more than 50%) and <code>gone</code> (products with less than 10%).', start: LOAD + R`
late = 
christmas = 
gone = 
print("all products together:", round(W.loc[:, 37:48].to_numpy().sum() / W.to_numpy().sum(), 3))
print(christmas, "Christmas products,", gone, "that almost disappear")`, check: R`
assert abs(late.median() - ${plain(Stat.q(LATE, .5), 6)}) < 1e-3, "W.loc[:, 37:48] gives the last twelve weeks. Both ends are included."
assert christmas == ${SEASON} and gone == ${OVER}, "Count late > 0.5 and late < 0.1."`, hint: '<code>W.loc[:, 37:48].sum(axis=1) / W.sum(axis=1)</code>', answer: LOAD + R`
late = W.loc[:, 37:48].sum(axis=1) / W.sum(axis=1)
christmas = (late > 0.5).sum()
gone = (late < 0.1).sum()
print("all products together:", round(W.loc[:, 37:48].to_numpy().sum() / W.to_numpy().sum(), 3))
print(christmas, "Christmas products,", gone, "that almost disappear")`, done: 'A third of all pieces is sold in a quarter of the weeks. For one product in six it is more than half.' },
    { files: 1, task: 'Sort the products twice, with weeks 1 to 24 and with weeks 25 to 48. Set <code>same_kind</code> and <code>same_class</code>: the share of the 500 products that get the same label both times.', start: LOAD + DEF + R`
first, second = W.loc[:, 1:24], W.loc[:, 25:48]

k1, k2 = rhythm(first), rhythm(second)
c1 = classes(first.sum(axis=1) * prices).reindex(W.index)       # same order of products as in W
c2 = classes(second.sum(axis=1) * prices).reindex(W.index)

same_kind = 
same_class = 
print("rhythm:", round(same_kind, 3), " class:", round(same_class, 3))
print(pd.crosstab(k1, k2, rownames=["weeks 1-24"], colnames=["weeks 25-48"]))`, check: R`
assert abs(same_kind - ${plain(SAMER, 6)}) < 0.003, "k1 == k2 gives True or False for each product. Take the mean."
assert abs(same_class - ${plain(SAMEC, 6)}) < 0.01, "The same with c1 and c2."`, hint: '<code>(k1 == k2).mean()</code>', answer: LOAD + DEF + R`
first, second = W.loc[:, 1:24], W.loc[:, 25:48]

k1, k2 = rhythm(first), rhythm(second)
c1 = classes(first.sum(axis=1) * prices).reindex(W.index)       # same order of products as in W
c2 = classes(second.sum(axis=1) * prices).reindex(W.index)

same_kind = (k1 == k2).mean()
same_class = (c1 == c2).mean()
print("rhythm:", round(same_kind, 3), " class:", round(same_class, 3))
print(pd.crosstab(k1, k2, rownames=["weeks 1-24"], colnames=["weeks 25-48"]))`, done: 'Look at the corners of the table. How many products changed from smooth to lumpy or back? Very few. Most changes go to a neighbor.' },
    { files: 1, task: 'Learn from weeks 1 to 24, judge with weeks 25 to 36. For each rhythm (from weeks 1 to 24), <code>wrong</code> is the share of weeks in which the demand was above the stock.', start: LOAD + DEF + R`
learn, judge = W.loc[:, 1:24], W.loc[:, 25:36]
stock = learn.mean(axis=1) + 1.645 * learn.std(axis=1).clip(lower=0.5)

failed =                 # for each product: the share of the 12 weeks above its stock
wrong = failed.groupby(rhythm(learn)).agg(["mean", "size"])
print(wrong.round(3))
print("promised: 0.05")`, check: R`
assert abs(failed.mean() - ${plain(mean(BAD), 6)}) < 5e-4, "judge.gt(stock, axis=0) compares each row with its own stock. Then take the mean of each row."
assert abs(wrong.loc["erratic", "mean"] - ${plain(badOf('erratic'), 6)}) < 5e-4, "Do not change the line with groupby."`, hint: '<code>judge.gt(stock, axis=0).mean(axis=1)</code>', answer: LOAD + DEF + R`
learn, judge = W.loc[:, 1:24], W.loc[:, 25:36]
stock = learn.mean(axis=1) + 1.645 * learn.std(axis=1).clip(lower=0.5)

failed = judge.gt(stock, axis=0).mean(axis=1)
wrong = failed.groupby(rhythm(learn)).agg(["mean", "size"])
print(wrong.round(3))
print("promised: 0.05")`, done: 'The rule fails in every group, in some of them two to three times as often as promised. So the manager is right: products are really missing, although the software says 95%.' },
    { files: 1, task: 'Draw the map: ADI to the right, CV² upwards, both on a logarithmic axis. Each product is a point, and its size shows the value. Complete the line for <code>size</code> and write a title that says the message.', start: LOAD + R`import matplotlib.pyplot as plt

sales = W.where(W > 0)
adi = 48 / sales.count(axis=1)
cv2 = (sales.std(axis=1, ddof=0) / sales.mean(axis=1)) ** 2
value = W.sum(axis=1) * prices

size =                   # the largest product should have about 400
fig, ax = plt.subplots(figsize=(8, 5))
ax.scatter(adi, cv2.clip(lower=0.02), s=size, alpha=0.45)
ax.axvline(1.32, linewidth=1)
ax.axhline(0.49, linewidth=1)
ax.set_xscale("log")
ax.set_yscale("log")
ax.set_xlabel("weeks between two sales")
ax.set_ylabel("how uneven the amounts are")
ax.set_title("")
plt.show()`, check: R`
ax = plt.gcf().axes[0]
assert len(size) == 500 and 300 <= float(max(size)) <= 500, "Divide by the largest value and multiply by 400."
assert len(ax.get_title()) >= 15, "The title is empty or very short. Write the message in one sentence."`, hint: '<code>size = value / value.max() * 400</code>', answer: LOAD + R`import matplotlib.pyplot as plt

sales = W.where(W > 0)
adi = 48 / sales.count(axis=1)
cv2 = (sales.std(axis=1, ddof=0) / sales.mean(axis=1)) ** 2
value = W.sum(axis=1) * prices

size = value / value.max() * 400
fig, ax = plt.subplots(figsize=(8, 5))
ax.scatter(adi, cv2.clip(lower=0.02), s=size, alpha=0.45)
ax.axvline(1.32, linewidth=1)
ax.axhline(0.49, linewidth=1)
ax.set_xscale("log")
ax.set_yscale("log")
ax.set_xlabel("weeks between two sales")
ax.set_ylabel("how uneven the amounts are")
ax.set_title("The money is in products that sell often, but in jumps")
plt.show()`, done: 'With a right click you can save the picture and put it next to your text.' }],
  handoff: ['t7', 'You have finished stage 1. You can describe demand, doubt your own numbers, and turn 500 products into a decision. The exam of this stage is on the path. Stage 2 asks the next three questions: how much to forecast, how much to order, and when.'],
  figs: {
    map(b) { figure(b, 'Look before you calculate', 'Choose a group and leaf through its products. Units per week, January to December.'); let a = 'A', k = 'erratic', i = 0; const o = el('<div class="scroll"></div>'), say = el('<p class="say" role="status"></p>'), ids = () => cell(a, k).sort((x, y) => VAL[y] - VAL[x]), nice = m => { const e = 10 ** Math.floor(Math.log10(Math.max(1, m))); return [1, 2, 5, 10].map(x => x * e).find(x => x >= m); }, draw = plot(b, 200, w => { const s = W[ids()[i]], m = nice(Math.max(...s)), X = t => 52 + t / 48 * (w - 62), Y = v => 166 - v / m * 150; return [0, .5, 1].map(f => `<path d="M52 ${Y(f * m)}H${w - 10}" stroke="var(--line)"/><text x="46" y="${Y(f * m) + 5}" text-anchor="end">${fmt(f * m, f * m % 1 ? 1 : 0)}</text>`).join('') + s.map((v, t) => `<rect data-k="b${t}" x="${X(t) + 1}" y="${Y(v)}" width="${Math.max(2, (w - 62) / 48 - 2)}" height="${166 - Y(v)}" rx="1.5" fill="var(--${t >= 36 ? 'hot' : 'teal'})"/>`).join('') + `<text x="52" y="190">January</text><text x="${w - 10}" y="190" text-anchor="end">December</text>`; }, 'Units per week of one product'), go = () => { o.innerHTML = `<table class="heat pickt"><thead><tr><th></th>${KINDS.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${['A', 'B', 'C'].map(c => `<tr><th>${c}</th>${KINDS.map(x => { const n = cell(c, x).length; return `<td>${n ? `<button type="button" data-c="${c}" data-k="${x}" aria-pressed="${c === a && x === k}">look</button>` : ''}</td>`; }).join('')}</tr>`).join('')}</tbody></table>`; draw(); const p = P[ids()[i]]; say.innerHTML = `<b>${esc(p.name)}</b>, ${a}, ${k}. Product ${i + 1} of this group. It costs £${fmt(p.price, 2)}. Red: weeks 37 to 48.`; }; o.onclick = e => { const x = e.target.closest('[data-c]'); if (!x) return; a = x.dataset.c; k = x.dataset.k; i = 0; go(); }; $('p', b).after(o); const bt = (t, d) => { const x = el(`<button type="button">${t}</button>`); x.onclick = () => { const n = ids().length; i = (i + d + n) % n; go(); }; return x; }; controls(b, bt('Previous product', -1), bt('Next product', 1)); b.append(say); go(); },
    paper(b) { paperBox(b, 'p1', 350, 'My recommendation in one sentence…'); },
    rubric(b) { rubricBox(b, 'p1', ['The first sentence says what should change. It is not about the method.', `The value is right: ${CL.filter(c => c === 'A').length} products bring 80% of the money, and ${CL.filter(c => c === 'C').length} bring the last 5%.`, `The rhythm is right: only ${RH.filter(k => k === 'smooth').length} products sell evenly every week. ${RH.filter(k => k === 'lumpy').length} sell rarely and in jumps.`, `Single giants (${GIANT} products) and Christmas products (${SEASON}) have their own treatment.`, 'It says that the promise of 95% is not kept, with a number from weeks that the rule had not seen.', 'There are at most five groups, and it is clear which product belongs where.', 'The work of the two planners is named, and it is not more than today.', 'No technical word stays without an explanation: no ADI, no CV², no sigma.', `It says how sure you are. For example: ${pc(1 - SAMER)} of the products change their rhythm from one half-year to the next.`, 'It ends with one small step for next month, and with the number that will show whether it works.']); } } }; }
