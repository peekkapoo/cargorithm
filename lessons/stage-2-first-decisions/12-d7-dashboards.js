/* D7: dashboards. All weekly numbers are real: 51 weeks of export orders of a British online shop (data/d7-export-weeks.js, source `ret`). The freight per order is invented, as in D3. */
{ const R = String.raw,
  plain = (x, d = 0) => fmt(x, d).replace(/,/g, '').replace('−', '-'), pc = (x, d = 0) => fmt(x * 100, d) + '%', root = Math.sqrt, { mean, sum } = Stat,
  W = Weeks, BASE = 40, col = f => W.map(f), MONTH = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], day = w => `${+w.week.slice(8)} ${MONTH[+w.week.slice(5, 7) - 1]}`,
  K = { orders: ['Orders', w => w.orders, 0, ''], goods: ['Goods sold, £', w => w.goods, 0, ''], customers: ['Customers', w => w.customers, 0, ''], freight: ['Freight, % of goods', w => 100 * w.freight / w.goods, 1, '%'], credits: ['Credits, % of goods', w => 100 * w.credits / w.goods, 1, '%'], value: ['Value per order, £', w => w.goods / w.orders, 0, ''] },
  moving = a => mean(a.slice(1).map((v, i) => Math.abs(v - a[i]))), limits = (a, n = BASE) => { const b = a.slice(0, n), m = mean(b), r = moving(b); return { m, r, lo: Math.max(0, m - 2.66 * r), hi: m + 2.66 * r }; },
  /* 1: above the limit, −1: below, 2: eighth week in a row above the average, −2: below */
  sign = (a, i, L) => { if (a[i] > L.hi) return 1; if (a[i] < L.lo) return -1; if (i >= 7) { const v = a.slice(i - 7, i + 1); if (v.every(x => x > L.m)) return 2; if (v.every(x => x < L.m)) return -2; } return 0; },
  eight = (a, i, L) => i >= 7 && (a.slice(i - 7, i + 1).every(x => x > L.m) || a.slice(i - 7, i + 1).every(x => x < L.m)),
  OR = col(w => w.orders), LO = limits(OR), CH = OR.slice(1).map((v, i) => v / OR[i] - 1), BIG = CH.filter(c => Math.abs(c) > .1).length, TURN = CH.slice(1).filter((c, i) => Math.sign(c) !== Math.sign(CH[i])).length,
  PER = (a, b) => { const v = W.filter(w => w.week >= a && w.week <= b), s = f => sum(v.map(f)); return { orders: s(w => w.orders), goods: s(w => w.goods), customers: s(w => w.customers), o: [0, 1, 2, 3].map(z => s(w => w.zo[z])), g: [0, 1, 2, 3].map(z => s(w => w.zg[z])) }; },
  A = PER('2011-04-04', '2011-06-27'), B = PER('2011-09-05', '2011-11-28'), LN = Math.log, F3 = [B.customers / A.customers, (B.orders / B.customers) / (A.orders / A.customers), (B.goods / B.orders) / (A.goods / A.orders)], GR = B.goods / A.goods,
  ZA = A.g.map((g, i) => g / A.o[i]), ZB = B.g.map((g, i) => g / B.o[i]), SA = A.o.map(o => o / sum(A.o)), SB = B.o.map(o => o / sum(B.o)), VA = sum(A.g) / sum(A.o), VB = sum(B.g) / sum(B.o), RATE = sum(ZA.map((v, i) => (SA[i] + SB[i]) / 2 * (ZB[i] - v))), MIX = sum(SA.map((s, i) => (ZA[i] + ZB[i]) / 2 * (SB[i] - s))),
  CR = [sum(W.map(w => w.credits)) / sum(W.map(w => w.goods)), mean(W.map(w => w.credits / w.goods))], NOV = W.find(w => w.week === '2011-11-14'),
  tab = (h, rows) => `<div class="scroll"><table><thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
Lessons.d7 = { code: 'D7', title: 'Dashboards and the story behind the numbers', cpim: 1, lead: 'A manager has five minutes every Monday. A dashboard with forty numbers steals them, and a good one uses them. You will choose five numbers, define them so that nobody can argue, separate news from noise, and build the page yourself from real orders.', strands: [],
  days: [['Which decision?', ['monday', 'decide', 'five', 'drill1'], 55, 'You will start with the decisions of a manager and end with five numbers.'],
    ['One number, one meaning', ['four', 'sheet', 'sums', 'drill2'], 65, 'You will find four different answers to "how many orders?", and write a definition that ends the discussion.'],
    ['News or noise?', ['arrows', 'band', 'react', 'drill3'], 70, 'You will prove that red and green arrows mostly show noise, and calculate limits that do better.'],
    ['Why did it change?', ['tree', 'mix', 'sure', 'drill4'], 65, 'You will split a change into its causes, and meet an average that falls although almost everything rises.'],
    ['The page', ['bad', 'rows', 'color', 'drill5'], 60, 'You will repair a bad dashboard and learn what each number needs around it.'],
    ['Build it', ['code', 'fresh', 'ask', 'drill6'], 65, 'You will draw the page with Python, protect it against silent errors, and test it with a reader.'],
    ['Tell the story', ['sentence', 'minute', 'die', 'drill7'], 55, 'You will turn the page into one sentence, and keep it alive or switch it off.']],
  sections: [
  /* ================= Part 1 ================= */
  { id: 'monday', lens: 'sc', title: 'Forty numbers and no answer', html: R`
<p>You know the export manager from D3. She sells gifts from England to 36 countries. Every Monday at 8:30 she meets her team. The IT department has built a dashboard for her: 40 numbers, 12 charts, 6 of them as pies, many colors, updated every minute.</p>
<p>She opens it for ten seconds and then asks: "So, how are we doing?" Nobody can say it. One number is green and up, another is red and down. Somebody says "credits are up 300%", and the team spends 20 minutes on it. In the end it was one parcel.</p>
<p>All 40 numbers were correct. So what is wrong with the page? This happens in most companies. Making a dashboard is easy today, so there are too many of them. A [[dashboard::One page that shows the most important numbers for a job, so that the reader sees at a glance whether something must be done]] is not a collection of everything that can be measured. It is an answer to a question that comes back every week. The IT department has started with the data and never asked for the question.</p>
<p>Researchers who studied many real dashboards found very different things under this one name: some support daily decisions, some are for planning, some only want to inform or to convince. {{sar}} So the first question is not "which chart?" but "<b>for whom, and for which decision?</b>"</p>
<div data-ask="0"></div>` },
  { id: 'decide', lens: 'sc', title: 'Go backwards', html: R`
<p>How do you find the right numbers? Do not start with the data. Start with what the manager can <b>do</b> on a Monday, and go backwards. Read this table from the left to the right, as you would build it:</p>
${tab(['She can...', 'if she knows...', 'so she needs'], [['call customers who have stopped buying', 'whether fewer customers order', 'Customers who bought this week'], ['ask the warehouse for more people', 'whether there is more work', 'Orders'], ['tell the directors whether the year is on plan', 'how much was sold', 'Goods sold'], ['talk to the freight company, or set a minimum order', 'whether freight eats the margin', 'Freight, in percent of goods'], ['stop a product or change the packaging', 'whether customers are unhappy with the goods', 'Credits, in percent of goods']])}
<p>Now take the 40 old numbers and ask for each one: "If this number doubled, what would you do differently today?" For 30 of them, the answer is "nothing". They may be interesting. Put them into another place, for the day when somebody asks.</p>
<p>This is called the <b>"so what?" test</b>. It is unfriendly, and it works. It is also an old thought of this course. In T10 you measured until the answer could not change the decision any more. In S8 you asked what information is worth. A number that changes no decision is worth nothing, however exact it is.</p>
<div data-ask="1"></div>` },
  { id: 'five', lens: 'sc', title: 'Why only five?', html: R`
<p>You may object: why not show all ten useful numbers, or twenty? Space on a screen costs nothing. But attention does. A person can hold only a few things in the head at the same time. Five numbers can be read, compared and remembered. With forty, each reader picks the one that he likes. Reviews of the research say the same: a dashboard helps if it does not overload the reader, and if he can go deeper when he wants to. {{yig}}</p>
<p>So which five? Look at them as a <b>team</b>. They pull against each other, like the measures in S2. If somebody pushes sales with many small orders, <b>orders</b> go up, but so does the <b>freight share</b>. If somebody sends out goods too fast, <b>goods sold</b> goes up, and two weeks later the <b>credits</b>. If one giant customer hides the loss of ten small ones, <b>goods sold</b> looks fine, but <b>customers</b> falls. With only one number, a clever person can make it look good. With five that belong together, he cannot.</p>
<p>Also mix two kinds of numbers. "Goods sold" tells you what <b>has happened</b>. "Customers who bought" tells you a little about what <b>will happen</b>: a customer who stops today is missing in the sales of the next months.</p>
<div data-ask="2"></div>` },
  { id: 'drill1', lens: 'math', title: 'Practice: from decisions to numbers', html: R`<div data-drills="0-4"></div>` },
  /* ================= Part 2 ================= */
  { id: 'four', lens: 'data', title: 'How many orders came in week 46?', html: R`
<p>You have chosen "orders" as one of the five, so here is an easy question for the real database. {{ret}} How many orders came in the week from 14 to 20 November 2011? Four people count:</p>
${tab(['Who', 'What was counted', 'Answer'], [['IT', 'Rows in the table <code>orders</code>', `<b>${NOV.docs}</b>`], ['Warehouse', 'Orders with goods to pack', `<b>${NOV.orders}</b>`], ['Sales', 'Customers who bought something', `<b>${NOV.customers}</b>`], ['Accounting', 'Documents that are credits, corrections or only postage', `<b>${NOV.docs - NOV.orders}</b>, which IT has counted as orders`]])}
<p>Nobody is wrong, because each one answered another question. But if two of these numbers appear on two dashboards under the same name "Orders", you will lose the first half hour of every meeting. And after the third time, nobody believes any number any more.</p>
<p>So repair this first. The colors can wait.</p>
<div data-ask="3"></div>
<div data-run="0"></div>` },
  { id: 'sheet', lens: 'tech', title: 'The definition sheet', html: R`
<p>The four people do not need a better computer. They need one page of paper with a short definition sheet for each number. Seven lines are enough:</p>
${tab(['Line', 'Example: freight share'], [['Name', 'Freight, percent of goods'], ['Question', 'How much of our sales do we pay for transport?'], ['Formula', 'Freight of all orders of the week, divided by the value of their goods'], ['Counted', 'Orders with at least one line of goods with a positive quantity'], ['Not counted', 'Postage lines and credits. The freight is missing for countries without a zone, 1% of the orders'], ['Time', 'Monday to Sunday, by the day of the invoice'], ['Owner', 'Export office. Changes are written here with their date']])}
<p>The line "not counted" is the most important one. Everybody agrees on the formula in one minute, and the fight is always about the borders. What about cancelled orders? What about orders that were paid but not sent, or samples for free? It is better to have this fight once, on paper, than every Monday.</p>
<p>Then program each definition <b>once</b>, in one place, for example as a view in the database (D3), so that all reports read from there. If the warehouse needs another border, it gets another <b>name</b>, for example "documents" and not "orders".</p>
<div data-ask="4"></div>` },
  { id: 'sums', lens: 'math', title: 'First add, then divide', html: R`
<p>Even with a perfect definition, two people can get two results. What is the credit share of the whole year? One analyst divides all credits of the year by all goods of the year and gets <b>${pc(CR[0], 2)}</b>. The other one calculates the credit share of each week, takes the average of the 51 weeks, and gets <b>${pc(CR[1], 2)}</b>.</p>
<p>The difference is a fifth. Why? The second way gives each week the same weight, although one week has 5,000 pounds and another one 68,000. Write it down. With the goods $g_i$ and the share $r_i$ of week $i$, the true share is</p>
$$\frac{\sum r_i\,g_i}{\sum g_i} \qquad \text{and not} \qquad \frac{1}{n}\sum r_i$$
<p>The first one is a weighted average (T1). Both are equal only if all weeks are equally large, or if the share has nothing to do with the size. Here it has: in small weeks, one returned box makes a huge percentage. You have met this mistake in D1 and with the WAPE in S6. It comes back because it is so convenient.</p>
<div class="key"><p>Never average percentages. Go back to the two sums, add, and divide at the end.</p></div>
<p>So the table behind a dashboard must store <b>both sums</b>, credits and goods, and never the finished percentage. Then you can calculate it for a week, a month, a country, and it is always right.</p>
<div data-ask="5"></div>` },
  { id: 'drill2', lens: 'math', title: 'Practice: definitions', html: R`<div data-drills="4-8"></div>` },
  /* ================= Part 3 ================= */
  { id: 'arrows', lens: 'data', title: 'Green arrow, red arrow', html: R`
<p>The numbers are defined now. What do you write next to them? Every dashboard has the same answer: "Orders: 42, ▲ 31% to last week." And the next week it says: "20, ▼ 52%." The team is happy, and then it is worried. Look at the real 51 weeks, and then press "Pure noise". Can you see the difference?</p>
<div data-fig="arrows"></div>
<p>In ${BIG} of 50 weeks, the number of orders changed by more than 10%. If something important happens in almost every week, then nothing is important.</p>
<p>There is also a pattern. After a rise, there is usually a fall, and after a fall a rise, in ${TURN} of 49 cases, or ${pc(TURN / 49)}. "We reacted, and it got better!" But this happens with pure noise as well. Take three independent random numbers. All 6 orders of small, middle and large are equally likely. The direction turns if the one in the middle of the row is the largest or the smallest, and this is so in 4 of the 6 orders:</p>
$$P(\text{the direction turns}) = \frac{4}{6} = 67\%$$
<p>So the arrows of this shop behave exactly like dice. If you praise your team after each green arrow and shout after each red one, you will "learn" something interesting: after praise it gets worse, and after shouting it gets better. In truth, nothing has happened at all. Many managers have learned to shout in this way.</p>
<div data-ask="6"></div>` },
  { id: 'band', lens: 'math', title: 'A band for normal weeks', html: R`
<p>What went wrong with the arrow? It compares a week with <b>one</b> other week, and that one was noise too. So compare with all normal weeks, and ask how far they usually lie from their average. You could take the standard deviation. But if the level has changed during the year, it becomes too large and hides the news. There is a better way, almost a hundred years old. Look at the steps from one week to the next.</p>
<p>The [[moving range::The distance between two values that follow each other, without its sign]] $|x_i - x_{i-1}|$ contains only the short noise. How is it connected with $\sigma$? The difference of two independent normal values has the standard deviation $\sigma\sqrt{2}$. The average distance of a normal value from its mean is $\sqrt{2/\pi}$ of its standard deviation (S7). Put both together, and you get</p>
$$E|x_i - x_{i-1}| = \sigma\sqrt{2} \cdot \sqrt{\frac{2}{\pi}} = \frac{2\sigma}{\sqrt{\pi}} = 1.128\,\sigma$$
<p>Three standard deviations are therefore $\frac{3}{1.128} = 2.66$ average moving ranges:</p>
$$\boxed{\;\text{limits} = \bar{x} \pm 2.66 \cdot \overline{MR}\;}$$
<p>This is Shewhart's [[control chart::A line of values with an average and two limits. Points inside the limits are normal variation, points outside are a signal]] for single values. {{nst}} For the orders, from the first ${BASE} weeks: average ${fmt(LO.m, 1)}, average moving range ${fmt(LO.r, 1)}, so the band goes from ${fmt(LO.lo, 0)} to ${fmt(LO.hi, 0)}.</p>
<div data-fig="band"></div>
<p>So 42 orders after 32 are normal, and 20 after 42 are normal too. No meeting is needed. But 64 in the week of 19 September is outside, and <b>that</b> is news. The arrow shouted in almost every week. The band is silent for forty weeks, and then it speaks.</p>
<div data-ask="7"></div>` },
  { id: 'react', lens: 'sc', title: 'Two rules, and what to do', html: R`
<p>How often will the band shout for nothing? With three standard deviations, a false alarm comes in 0.3% of the weeks if the values are normal. For five numbers and 52 weeks this is $260 \cdot 0.0027 = 0.7$ false alarms a year. With the arrows, you had one almost every week.</p>
<p>You know from T11 that this has a price. Whoever has few false alarms misses more. A small but lasting change stays inside the band. So add a second rule: <b>eight weeks in a row on the same side of the average</b> are a signal, too. By chance, this has the probability $2 \cdot \left(\frac{1}{2}\right)^8 = 0.8\%$.</p>
<p>What do you do with a signal, and what without one?</p>
${tab(['', 'Wrong', 'Right'], [['Inside the band', 'Ask "why was last week lower?" People will always find a reason', 'Do nothing about the single week. If the whole level is not good enough, change the <b>system</b>'], ['Outside the band', 'Say "it is only noise"', 'Look for the special reason, <b>today</b>, while people still remember it'], ['Eight in a row', 'Wait for a point outside', 'The level has changed. Find out what is new, and calculate a new band']])}
<p>In the shop, the first rule fires again and again in autumn. From 19 September on, all weeks lie above the old average, so from 7 November the second rule fires as well. Christmas has started. So the band of summer is no longer the right one, and from October on you compare with October. In S6 you would say: this product needs a season.</p>
<p>One honest warning. The value of the goods has a very long tail: one customer once bought for 21,880 pounds. For such data, the limits are only rough, and the lower one is even below 0. Look at the number of orders and customers first.</p>
<div data-ask="8"></div>
<div data-run="1"></div>` },
  { id: 'drill3', lens: 'math', title: 'Practice: limits', html: R`<div data-drills="8-13"></div>` },
  /* ================= Part 4 ================= */
  { id: 'tree', lens: 'math', title: 'Take the change apart', html: R`
<p>The band says <b>that</b> something has changed. The manager asks at once: "Why?" In the 13 weeks of autumn, the shop sold goods for £${fmt(B.goods)}. In the 13 weeks of spring it was £${fmt(A.goods)}. That is ${pc(GR - 1)} more. A dashboard that only shows the number has no answer. But sales are a product of three things, and each of them belongs to other people:</p>
$$\text{goods} = \text{customers} \times \frac{\text{orders}}{\text{customer}} \times \frac{\text{goods}}{\text{order}}$$
<p>(A customer counts once for each week in which he buys.) This is a [[driver tree::A number written as a product or a sum of its causes, so that a change can be followed down to the cause]]. Compare each factor:</p>
${tab(['', 'Spring', 'Autumn', 'Factor', 'Share of the growth'], [['Customers', fmt(A.customers), fmt(B.customers), fmt(F3[0], 3), `<b>${pc(LN(F3[0]) / LN(GR))}</b>`], ['Orders per customer', fmt(A.orders / A.customers, 2), fmt(B.orders / B.customers, 2), fmt(F3[1], 3), `<b>${pc(LN(F3[1]) / LN(GR))}</b>`], ['Goods per order', '£' + fmt(A.goods / A.orders), '£' + fmt(B.goods / B.orders), fmt(F3[2], 3), `<b>${pc(LN(F3[2]) / LN(GR))}</b>`], ['Goods', '£' + fmt(A.goods), '£' + fmt(B.goods), fmt(GR, 3), '100%']])}
<p>How do you give each factor its share? Factors <b>multiply</b>, so percentages do not add up. But logarithms do (T2): $\ln ${fmt(GR, 3)} = \ln ${fmt(F3[0], 3)} + \ln ${fmt(F3[1], 3)} + \ln ${fmt(F3[2], 3)}$. So take each logarithm and divide it by the total. Then nothing is left over, and the order of the factors does not matter.</p>
<p>The message: the growth is almost completely <b>more customers</b>. They buy a little more often, and each order is a bit smaller. So praise the people who win new customers, and not the price list.</p>
<div data-ask="9"></div>` },
  { id: 'mix', lens: 'data', title: 'Everything rises, and the average falls', html: R`
<p>One line of the tree looks bad. The value per order fell from £${fmt(VA)} to £${fmt(VB)}. "Our customers buy smaller orders," writes the report. It sounds like the same sentence in other words. Is it? Look at the four freight zones, from near (1) to far (4). (A few countries have no zone and are left out here, so the averages differ a little from the tree above.)</p>
<div data-fig="mix"></div>
${tab(['Zone', 'Value per order, spring', 'Autumn', 'Share of orders, spring', 'Autumn'], ZA.map((v, i) => [i + 1, '£' + fmt(v), '£' + fmt(ZB[i]), pc(SA[i], 1), pc(SB[i], 1)]))}
<p>In the zones 1, 2 and 3, with 95% of all orders, the value per order went <b>up</b>. Only zone 4 fell, and there are also fewer orders from zone 4, where the large ones are. So for most customers, the sentence in the report is simply false. How much does each reason explain? Let $s_i$ be the share of zone $i$ and $v_i$ its value per order. The average is $\sum s_i v_i$. For each zone, the change of a product can be split without a rest:</p>
$$s'v' - s\,v = \frac{s + s'}{2}\,(v' - v) \;+\; \frac{v + v'}{2}\,(s' - s)$$
<p>Multiply the right side out, and you will see that it is true. The first part is the [[rate effect::The part of a change that comes from the values inside the groups]], the second one the [[mix effect::The part of a change that comes from a different share of the groups]]. Added over all zones: rate <b>${fmt(RATE, 1)}</b>, mix <b>${fmt(MIX, 1)}</b>, together ${fmt(VB - VA, 1)} pounds.</p>
<p>So more than half of the fall has nothing to do with smaller orders. There are only fewer of the far customers. And the rate effect is negative only because of zone 4, with ${B.o[3]} orders. An average over different groups can move although no group has changed. It is the paradox of the two suppliers from D1, now over time. Always look one level deeper before you explain an average.</p>
<div data-ask="10"></div>` },
  { id: 'sure', lens: 'sc', title: 'A split is not a cause', html: R`
<p>You can now say <b>where</b> the change sits. Do not say more than that. "The growth comes from more customers" is a calculation. "The growth comes from our new catalogue" is a claim about a cause, and the tree cannot prove it. Christmas, a competitor who closed, or luck would give the same tree.</p>
<p>So a good dashboard has levels, and each level has its own question:</p>
<ol><li><b>Is something different?</b> Five numbers with their bands. Ten seconds.</li><li><b>Where is it?</b> The driver tree, by customer, country, product. One click and one minute.</li><li><b>Why?</b> This is not on the page. It needs a person who picks up the phone, or a test (T11).</li></ol>
<p>Many companies try to put the third level on the screen, with a hundred filters. Then everybody finds "reasons" for everything, because with enough filters something always looks strange. You know this game from T11, where 20 comparisons gave one false alarm.</p>
<div data-ask="11"></div>` },
  { id: 'drill4', lens: 'math', title: 'Practice: take it apart', html: R`<div data-drills="13-18"></div>` },
  /* ================= Part 5 ================= */
  { id: 'bad', lens: 'tech', title: 'Two pages, the same week', html: R`
<p>You have the right numbers, with a definition, a band and a tree. Now they must become a page. Look at page A for five seconds. Then cover it and say: is there a problem, and where? Then do the same with page B.</p>
<div data-fig="page"></div>
<p>Page A is not a caricature. Everything on it is in the menus of the usual programs. The numbers are the same as on page B. So why is it so hard to read? Go through it with one question: what work does each thing leave to the reader?</p>
<p><b>Gauges</b> look like a car, need a lot of space, and show one single number without its history, so the reader must remember the last weeks himself. <b>The pie</b> asks him to compare angles, and the eye is bad at it (D4). <b>Everything is colored,</b> so no color means anything, and he must decide what matters. There is <b>no comparison</b>, so he cannot know whether 20,565 pounds is much. And there is <b>no sentence</b>. The page has done the drawing and left the thinking to forty readers.</p>
<div data-ask="12"></div>` },
  { id: 'rows', lens: 'tech', title: 'Four things around each number', html: R`
<p>Now look at what page B has done with the same five numbers. A number alone is not information. Each one has four companions, and each companion answers a question that the reader would otherwise ask:</p>
<ol><li><b>The value,</b> large, with its unit, and rounded. £36,700 and not £36,722.86.</li><li><b>What is normal:</b> the average of the normal weeks.</li><li><b>The path:</b> a small line of the last weeks, with the band. Such a [[sparkline::A very small line chart without axes, next to a word or a number]] needs no axis. It shows the shape: calm, rising, one peak.</li><li><b>A judgment in words:</b> "normal", "above the usual range", "eight weeks above average". The rules from Part 3 write it, not a person with a good or a bad day.</li></ol>
<p>All five have the same form and stand one below the other. So the eye learns the form once and then only looks for the difference. The most important number stands at the top left, because people begin to read there.</p>
<p>And above everything stands <b>one sentence</b>. It is the only thing that everybody will read. Write it like the headline of a newspaper: "More orders than usual, and freight is under control." If you cannot write this sentence, then you do not know yet what the week means. Then the page is not finished, however nice it looks.</p>
<div data-ask="13"></div>` },
  { id: 'color', lens: 'tech', title: 'Color is a shout', html: R`
<p>On page B, almost everything is gray and dark blue. Only a signal has a color. In a normal week there is <b>no</b> color at all, and the reader knows in one second: nothing to do. This is a great message, and most dashboards cannot say it. A color is a shout. If everybody shouts all the time, nobody listens.</p>
<p>From this one idea follow the rules. "Red" must mean "do something". If a number is red for three months and nobody does anything, the color is dead, and the next real alarm too. Do not mark everything below <b>target</b> in red either. A target is a wish, while the band is what the system can do. If the target lies outside the band, shouting at people does not help, because the system must change. Never use red and green alone, because about one man in twelve cannot separate them (D4), but add a word or a sign. And leave empty space. It costs nothing and shows what belongs together.</p>
<p>Reviews of the research name two things that help: little decoration around the data, and a way to go deeper. {{yig}} Everything else depends on the reader and the task. So test it, as in Part 6.</p>
<div data-ask="14"></div>` },
  { id: 'drill5', lens: 'math', title: 'Practice: numbers on a page', html: R`<div data-drills="18-22"></div>` },
  /* ================= Part 6 ================= */
  { id: 'code', lens: 'tech', title: 'Five rows in Python', html: R`
<p>You have the table of the weeks, the band and the rules. Now draw. <code>plt.subplots(5, 1)</code> gives five small charts, one below the other. The same function draws each row, so all rows look alike, and a sixth one would cost one line. Notice how the rule "the same form for all" makes the program shorter, too.</p>
<div data-run="2"></div>
<p>In a company you will probably use a tool such as Power BI or Tableau. The thinking stays exactly the same. The tool gives you gauges and pies on the first page of its menu. You now know why you scroll on.</p>
<div data-ask="15"></div>` },
  { id: 'fresh', lens: 'tech', title: 'The dashboard that lies quietly', html: R`
<p>The page is beautiful, and the team begins to trust it. Now it becomes dangerous. One night the import fails, and on Monday the page shows the numbers of the <b>old</b> week. They look perfectly normal, so nobody notices it for three weeks.</p>
<p>A page that shows nothing is annoying. A page that shows something wrong is dangerous, because people act on it. So the page must be able to doubt itself (D4). Put <b>the date of the data</b> on it, large: "Orders until Sunday, 11 September, 18:04". Not the time at which the page was opened. Add <b>a check of completeness</b>. Are there orders on each working day? Is the number of rows within its band? Yes, the control chart can watch the data as well. Add <b>a second way</b> to the same number. The sum of all countries must be the total of accounting. If not, show no number at all, but the sentence "Data are being checked". And put <b>a person</b> on the page, with a name, who gets a message if a check fails.</p>
<p>Then ask how fresh the data must be. "Every minute!" says everybody. But if the decision falls on Monday at 8:30, then once a week is enough. Live numbers cost a lot of money, and they invite people to look at noise all day long. T11 has shown you what happens to people who look too often.</p>
<div data-ask="16"></div>` },
  { id: 'ask', lens: 'data', title: 'Test it with one reader', html: R`
<p>You know your page too well. You cannot see it with new eyes any more. So give it to somebody who will use it, say nothing, and ask three questions:</p>
<ol><li>After <b>5 seconds</b>: "Is this a normal week?"</li><li>After <b>30 seconds</b>: "Which number needs attention, and why?"</li><li>After <b>2 minutes</b>: "What would you do now?"</li></ol>
<p>If the first answer is "I don't know", the page has no headline. If the second one is wrong, something is louder than it should be. If the third one is "nothing", the numbers do not belong to a decision. So each wrong answer points back to one part of this lesson.</p>
<p>Three readers find most of the problems. Do not defend yourself while they read. If you must explain something, then the page has failed there, and you have found your next task. Each explanation that you give in this hour, you would otherwise give every Monday.</p>
<div data-ask="17"></div>` },
  { id: 'drill6', lens: 'math', title: 'Practice: checks', html: R`<div data-drills="22-26"></div>` },
  /* ================= Part 7 ================= */
  { id: 'sentence', lens: 'sc', title: 'From a number to a sentence', html: R`
<p>The most difficult thing on the page is the shortest one: the headline. Compare three ways to talk about the week of 19 September:</p>
<ol><li>"Orders: 64. Customers: 51. Goods: £57,725."</li><li>"Orders rose by 220% to last week."</li><li>"The Christmas season has started: 64 orders, more than in any week of this year. The warehouse needs two more people from Monday on."</li></ol>
<p>The first one is data. The second one is noise with a percent sign, because the week before was unusually quiet. The third one is a <b>story</b>, and it has three parts that you can learn as a pattern:</p>
<div class="key"><p><b>What is new, compared with what is normal. What it means. What we should do.</b></p></div>
<p>Be careful with words that sound like causes. "Because of the new catalogue" needs a proof. "At the same time as the new catalogue" is honest. And use numbers that people can imagine: "one of 50 pounds goes back" is better than "a credit share of 2.16%".</p>
<div data-ask="18"></div>` },
  { id: 'minute', lens: 'sc', title: 'One minute on Monday', html: R`
<p>Now you stand in front of the team. Do not say "on the top left you see...", because people can read. Say what the page cannot say, in this order:</p>
<ol><li><b>The sentence.</b> "A normal week, with one exception."</li><li><b>The exception.</b> "Credits are at 20%. The usual maximum is 12."</li><li><b>Where it is.</b> "It is one customer in zone 2, with one large return. All others are normal."</li><li><b>The question.</b> "Shall we call him today, or wait for the inspection of the goods?"</li></ol>
<p>Then be quiet. The meeting now talks about a decision, and not about the correctness of a number.</p>
<p>If nothing is outside its band, say: "A normal week. Nothing to decide. We save 20 minutes." You will be surprised how much people like you for this. It needs some courage, because you have worked on the page for days, and now it says that there is nothing to do.</p>
<div data-essay="0"></div>` },
  { id: 'die', lens: 'sc', title: 'Switch it off', html: R`
<p>Dashboards are born easily and never die. A large company has thousands, and most of them are never opened. But each one costs: somebody must repair it when a table changes, and somebody will one day find in it a number that does not agree with yours.</p>
<p>So give each page a date of birth and a date of death. Count how often it is opened. If nobody opens it for 60 days, ask once, then switch it off. Twice a year, go through the five numbers with the manager: "Which decision did this number change?" If there is none, replace it. And let a new number come in only if an old one goes out. Five stay five. Otherwise you will have 40 again in three years, and every single one will have been added for a good reason.</p>
<p>And watch what a number does to people. As soon as it is connected with a bonus, they will improve the <b>number</b> (S2). Then change the pair, not the people.</p>
<div data-essay="1"></div>
<div data-ask="19"></div>` },
  { id: 'drill7', lens: 'math', title: 'Practice: say it right', html: R`<div data-drills="26-31"></div>` }],
  mine: [[R`Explain it`, R`Explain to a manager why "up 31% to last week" is not news. Use the dice, and tell him what he should look at in place of the arrow.`], [R`Use it`, R`Choose one goal of yours, such as learning or money. Write down which decisions you make about it each week, and then the three numbers that these decisions need. Give each number a definition with a line "not counted".`], [R`Doubt it`, R`The average value per order falls, and a colleague explains it with "poorer customers". Which two tables do you ask for before you accept this, and which result would prove him wrong?`]],
  asks: [
    { q: 'What is the first question before you build a dashboard?', opts: [['Who reads it, and what will he decide with it?', 'All other choices follow from the answer.'], ['Which data do we have?', 'Then you build a page of everything that is easy to get.'], ['Which program do we use?', 'This is one of the last questions.']] },
    { q: 'A number on the page doubles, and nobody would do anything. What do you do with it?', opts: [['Take it off the page', 'It fails the "so what?" test. Keep it in another place.'], ['Make it larger, so that people react', 'They do not react because there is nothing to do.'], ['Show it in red', 'A shout without a message.']] },
    { q: 'The bonus of a team depends on "orders per week". Which second number protects you best?', opts: [['Value per order, or the freight share', 'Splitting one order into three would show up there at once.'], ['Number of e-mails', 'It has nothing to do with the trick.'], ['Orders per month', 'It is the same number in another period.']] },
    { q: 'Two departments show "orders" as 106 and 86. What do you do?', opts: [['Find out what each one counts, and give both numbers different names', 'Both are right for their own question.'], ['Take the average, 96', 'This number means nothing at all.'], ['Ask the boss which one he likes', 'He will like the larger one.']] },
    { q: 'Which line of the definition sheet causes most discussions?', opts: [['What is not counted', 'Cancelled orders, samples, returns: the borders make the difference.'], ['The name', 'It is quick, if the rest is clear.'], ['The formula', 'Most people agree about it in a minute.']] },
    { q: 'Shop A: 10 of 100 orders late. Shop B: 10 of 900 orders late. Which share is late in total, in percent?', num: 2, tol: .01, hint: 'Add first, then divide.', why: '$20/1{,}000 = 2\\%$. The average of 10% and 1.1% would be 5.6%.' },
    { q: 'After a bad week you called a meeting, and the next week was better. What do you know?', opts: [['Not much, because after an unusually bad week the next one is usually better anyway', 'This is so with pure noise, too.'], ['The meeting helped', 'Perhaps. But you would see the same without a meeting.'], ['The team was lazy before', 'You cannot see this in the numbers.']] },
    { q: 'Average 200, average moving range 10. What is the upper limit?', num: 226.6, tol: .1, hint: '$200 + 2.66 \\cdot 10$', why: '226.6.' },
    { q: 'A number is inside its band, but the level is much worse than you need. What do you do?', opts: [['Change the process, because the band shows what it can do', 'Pushing people from week to week does not move the band.'], ['Ask every Monday why it is not better', 'They will find a new reason every Monday.'], ['Nothing, it is normal', 'Normal is not the same as good.']] },
    { q: 'Customers grew by the factor 1.2 and the value per customer by 1.1. By how many percent did sales grow?', num: 32, tol: .05, hint: 'Multiply.', why: '$1.2 \\cdot 1.1 = 1.32$. So 32%, not 30%.' },
    { q: 'In every country the delivery time became shorter, but the average of all countries became longer. How is this possible?', opts: [['There are now more orders to far countries', 'A mix effect.'], ['Somebody made a mistake', 'Possible, but not necessary.'], ['It is impossible', 'The table with the zones shows how it can happen.']] },
    { q: 'A driver tree shows that the fall comes from fewer customers in France. What do you know about the reason?', opts: [['Nothing yet. You know where to look', 'Now call the colleague in France.'], ['The French do not like the product any more', 'One of many possible stories.'], ['The price is too high', 'Another one.']] },
    { q: 'What is the largest problem of a gauge (the half circle with a needle)?', opts: [['It shows one number without its history and without what is normal', 'And it needs the space of five lines.'], ['It is old-fashioned', 'Taste is not the point.'], ['It has too few colors', 'It usually has too many.']] },
    { q: 'Which headline is best?', opts: [['"Freight is above its usual range for the first time this year"', 'It says what is new, compared with what is normal.'], ['"Freight KPI overview, week 36"', 'It is a label. The reader still has to do the work.'], ['"Freight 2.4%"', 'Is this good or bad?']] },
    { q: 'In a perfectly normal week, how much color should your page have?', opts: [['None, except for neutral ones', 'Then a color means something when it appears.'], ['Green everywhere', 'Then the eye is busy although nothing has happened.'], ['As much as the company design allows', 'Colors of the logo belong into the logo.']] },
    { q: 'Why does the same function draw all five rows?', opts: [['The reader learns the form once and then sees only the differences', 'And you have less code to repair.'], ['Python allows only one function', 'It does not.'], ['It is faster for the computer', 'You would not notice it.']] },
    { q: 'What does the time on the page have to say?', opts: [['Until when the data are complete', 'Then everybody notices an old page.'], ['When the page was opened', 'It is always new, also with old data.'], ['When the dashboard was built', 'Interesting only for you.']] },
    { q: 'Your test reader asks: "What does this line mean?" What do you do?', opts: [['Write it down, and change the page', 'The next reader would ask the same.'], ['Explain it to him in detail', 'Then you must explain it to everybody, every week.'], ['Look for a better reader', 'He is exactly the right one.']] },
    { q: 'Which sentence is honest?', opts: [['"Orders rose in the same week in which the new catalogue came out"', 'It says what you know, and no more.'], ['"The new catalogue brought 30 orders"', 'This needs a test or another proof.'], ['"The catalogue was a success"', 'It says neither what you measured nor how.']] },
    { q: 'A manager wants a sixth number on the page. What do you ask?', opts: [['"Which of the five shall we take off?"', 'So he must decide what is really important.'], ['"In which color?"', 'Then there will be a seventh one next month.'], ['"Why?" and then you say no', 'He may be right. Then it is worth more than one of the five.']] }],
  essays: [
    { q: 'It is the week of 1 August 2011. Orders 29 (average 30, band 10 to 49), goods £21,859, freight 1.4%, credits 20.6% (usual maximum about 12%), customers 28. One customer from zone 2 has sent back goods for about £4,000. Write what you say on Monday, 60 to 100 words.', min: 30, answer: R`<p>It was a normal week, with one exception. Orders, customers, sales and freight are all where they usually are.</p><p>But for every five pounds that we sold, one went back. Usually it is one in fifty. Almost all of it is a single return of about 4,000 pounds from one customer in zone 2. All other customers were normal, so I see no general problem with our goods.</p><p>I propose that Anna calls him this morning and asks what was wrong. If it was the packaging, we look at the other orders of the same day. If not, we do nothing more.</p>`, points: ['You began with one sentence about the whole week.', 'You named only the number that is outside its band.', 'You compared it with what is normal.', 'You said where it comes from.', 'You ended with an action and a name.'] },
    { q: 'A director asks for a dashboard "with everything, live, on a big screen in the entrance". Answer in 70 to 110 words. Be friendly, and lead him to a better question.', min: 35, answer: R`<p>I like the idea that everybody sees how we are doing. Before I start, may I ask two things? Who will stand in front of the screen, and what should he do after he has read it?</p><p>If it is for visitors, one nice picture with three large numbers is enough, and we need no live data.</p><p>If it is for you, I would rather build a page with five numbers for Monday morning. It shows what is normal and what is not, and it ends with a question for the team.</p><p>May I show you a draft on paper on Thursday? Then you tell me which number you would miss.</p>`, points: ['You did not say no.', 'You asked who reads it and what he does then.', 'You offered a simple version for each purpose.', 'You proposed a cheap first step.'] }],
  runs: [
    { sql: 1, want: 1, order: 1, task: 'Make the table of the weeks. One row for each week with <code>week</code> (its Monday), <code>orders</code>, <code>goods</code> and <code>per_order</code> (goods divided by orders, whole pounds), sorted by week. Count only goods: product codes that begin with a digit, and a positive quantity. The date of the Monday is ready.', start: `SELECT date(o.day, 'weekday 0', '-6 days') AS week,
       count(*) AS orders,
       round(sum(l.quantity * l.price)) AS goods,
       round(avg(l.quantity * l.price)) AS per_order
FROM orders o
JOIN lines l ON l.invoice = o.invoice
WHERE l.quantity > 0
GROUP BY week
ORDER BY week;`, hint: 'One order has many lines, so <code>count(*)</code> counts lines (D3). Use <code>count(DISTINCT o.invoice)</code>, and divide the sum by it. A code that begins with a digit: <code>l.code GLOB \'[0-9]*\'</code>.', answer: `SELECT date(o.day, 'weekday 0', '-6 days') AS week,
       count(DISTINCT o.invoice) AS orders,
       round(sum(l.quantity * l.price)) AS goods,
       round(sum(l.quantity * l.price) / count(DISTINCT o.invoice)) AS per_order
FROM orders o
JOIN lines l ON l.invoice = o.invoice
WHERE l.quantity > 0 AND l.code GLOB '[0-9]*'
GROUP BY week
ORDER BY week;`, done: 'The first and the last week are not complete. A dashboard must leave them out, or say it. Otherwise it shows a "fall" every Monday.' },
    { task: 'Let the computer decide what is news. Calculate the limits from the first 40 weeks, and write the two rules. The file has one row per week.', start: R`import numpy as np
import pandas as pd

weeks = pd.read_csv("weeks.csv")            # week, orders, customers, goods, credits, freight, largest
weeks["freight_share"] = 100 * weeks["freight"] / weeks["goods"]
weeks["credit_share"] = 100 * weeks["credits"] / weeks["goods"]

def judge(values, base=40):
    """Returns the average, both limits, and a list of words."""
    normal = values[:base]
    average = normal.mean()
    moving_range =                           # average distance between neighbors
    low, high = average - 2.66 * moving_range, average + 2.66 * moving_range
    words = []
    for i, v in enumerate(values):
        last8 = values[max(0, i - 7):i + 1]
        if v > high:
            words.append("above the limit")
        elif v < low:
            words.append("below the limit")
        elif                                 # eight in a row above the average
            words.append("8 weeks above average")
        else:
            words.append("")
    return average, low, high, words

for name in ("orders", "customers", "freight_share", "credit_share"):
    average, low, high, words = judge(weeks[name].to_numpy(float))
    print(f"\n{name}: average {average:.1f}, normal from {max(low, 0):.1f} to {high:.1f}")
    for week, v, w in zip(weeks["week"], weeks[name], words):
        if w:
            print(f"   {week}  {v:5.1f}  {w}")`, check: R`
a, lo, hi, w = judge(np.array([10.0, 12, 10, 12, 10, 12, 10, 12, 30, 14]), base=8)
assert abs(hi - (11 + 2.66 * 2)) < 1e-9, "np.abs(np.diff(normal)).mean()"
assert w[8] == "above the limit" and w[9] == "", "Only values above the high limit."
b = judge(np.array([1.0, 3] * 5 + [2.5] * 9), base=10)[3]
assert b[15] == "" and b[16] == "8 weeks above average", "All of the last 8 values must be above the average, and there must really be 8 of them."`, hint: '<code>np.abs(np.diff(normal)).mean()</code> and <code>len(last8) == 8 and (last8 > average).all():</code>', answer: R`import numpy as np
import pandas as pd

weeks = pd.read_csv("weeks.csv")            # week, orders, customers, goods, credits, freight, largest
weeks["freight_share"] = 100 * weeks["freight"] / weeks["goods"]
weeks["credit_share"] = 100 * weeks["credits"] / weeks["goods"]

def judge(values, base=40):
    """Returns the average, both limits, and a list of words."""
    normal = values[:base]
    average = normal.mean()
    moving_range = np.abs(np.diff(normal)).mean()   # average distance between neighbors
    low, high = average - 2.66 * moving_range, average + 2.66 * moving_range
    words = []
    for i, v in enumerate(values):
        last8 = values[max(0, i - 7):i + 1]
        if v > high:
            words.append("above the limit")
        elif v < low:
            words.append("below the limit")
        elif len(last8) == 8 and (last8 > average).all():   # eight in a row above the average
            words.append("8 weeks above average")
        else:
            words.append("")
    return average, low, high, words

for name in ("orders", "customers", "freight_share", "credit_share"):
    average, low, high, words = judge(weeks[name].to_numpy(float))
    print(f"\n{name}: average {average:.1f}, normal from {max(low, 0):.1f} to {high:.1f}")
    for week, v, w in zip(weeks["week"], weeks[name], words):
        if w:
            print(f"   {week}  {v:5.1f}  {w}")`, done: 'From December to the middle of September, 40 weeks and four numbers, the program is almost silent. Then it speaks, and it is right. Compare this with the arrows.' },
    { task: 'Draw the page for one week. Complete the function that draws a row: the gray band between the limits, the line of the values, and the title of the row.', start: R`import numpy as np
import pandas as pd
import matplotlib.pyplot as plt

weeks = pd.read_csv("weeks.csv")
weeks["freight, % of goods"] = 100 * weeks["freight"] / weeks["goods"]
weeks["credits, % of goods"] = 100 * weeks["credits"] / weeks["goods"]
SHOW = 41                                    # the week in question: row 40, 19 September
rows = ["orders", "customers", "goods", "freight, % of goods", "credits, % of goods"]

def band(v):
    normal = v[:40]
    step = 2.66 * np.abs(np.diff(normal)).mean()
    return max(normal.mean() - step, 0), normal.mean() + step

def row(ax, name):
    v = weeks[name].to_numpy(float)[:SHOW]
    low, high = band(weeks[name].to_numpy(float))
    news = v[-1] > high or v[-1] < low
    ax.axhspan( , , color="#dedede")          # the usual range
    ax.plot( , color="#1565b0", linewidth=1.5)
    ax.plot(SHOW - 1, v[-1], "o", color="#b83a1c" if news else "#1565b0")
    ax.set_title(f"{name}: {v[-1]:,.1f}" + ("   outside the usual range" if news else "   normal"),
                 loc="left", fontsize=10, color="#b83a1c" if news else "#333333")
    ax.set_xticks([]); ax.set_yticks([])
    for side in ax.spines.values():
        side.set_visible(False)

fig, axes = plt.subplots(len(rows), 1, figsize=(7, 7))
for ax, name in zip(axes, rows):
    row(ax, name)
fig.suptitle("The Christmas season has started: more orders than in any week before", x=0.02, ha="left")
fig.text(0.02, 0.01, "Export orders until Sunday, 25 September 2011. Gray: usual range of 40 weeks.", fontsize=8)
plt.tight_layout(rect=(0, 0.03, 1, 0.97))
plt.show()`, check: R`
f = plt.gcf()
assert len(f.axes) == 5, "There must be five rows."
a = f.axes[0]
assert len(a.lines) >= 2 and len(a.lines[0].get_ydata()) == 41, "Plot the values v as the line."
assert len(a.patches) == 1, "ax.axhspan(low, high, ...) draws the band."
lo, hi = band(weeks["orders"].to_numpy(float))
e = a.patches[0].get_extents().transformed(a.transData.inverted())
assert abs(e.y0 - lo) < 1 and abs(e.y1 - hi) < 1, "The band goes from low to high."`, hint: '<code>ax.axhspan(low, high, color=...)</code> and <code>ax.plot(v, color=...)</code>', answer: R`import numpy as np
import pandas as pd
import matplotlib.pyplot as plt

weeks = pd.read_csv("weeks.csv")
weeks["freight, % of goods"] = 100 * weeks["freight"] / weeks["goods"]
weeks["credits, % of goods"] = 100 * weeks["credits"] / weeks["goods"]
SHOW = 41                                    # the week in question: row 40, 19 September
rows = ["orders", "customers", "goods", "freight, % of goods", "credits, % of goods"]

def band(v):
    normal = v[:40]
    step = 2.66 * np.abs(np.diff(normal)).mean()
    return max(normal.mean() - step, 0), normal.mean() + step

def row(ax, name):
    v = weeks[name].to_numpy(float)[:SHOW]
    low, high = band(weeks[name].to_numpy(float))
    news = v[-1] > high or v[-1] < low
    ax.axhspan(low, high, color="#dedede")    # the usual range
    ax.plot(v, color="#1565b0", linewidth=1.5)
    ax.plot(SHOW - 1, v[-1], "o", color="#b83a1c" if news else "#1565b0")
    ax.set_title(f"{name}: {v[-1]:,.1f}" + ("   outside the usual range" if news else "   normal"),
                 loc="left", fontsize=10, color="#b83a1c" if news else "#333333")
    ax.set_xticks([]); ax.set_yticks([])
    for side in ax.spines.values():
        side.set_visible(False)

fig, axes = plt.subplots(len(rows), 1, figsize=(7, 7))
for ax, name in zip(axes, rows):
    row(ax, name)
fig.suptitle("The Christmas season has started: more orders than in any week before", x=0.02, ha="left")
fig.text(0.02, 0.01, "Export orders until Sunday, 25 September 2011. Gray: usual range of 40 weeks.", fontsize=8)
plt.tight_layout(rect=(0, 0.03, 1, 0.97))
plt.show()`, done: 'This is a complete page: a headline, five equal rows, one color for news, and the date of the data. Change <code>SHOW</code> to 35 and write the headline for the week of 1 August.' }],
  drills: [
    /* Part 1: 0-3 */
    { s: 'What does a page cost?', make: r => { const n = r.int(5, 60), m = r.int(2, 15), h = r.int(2, 9) * 5; return { q: `${n} people look at a dashboard for ${m} minutes every working day (250 days a year). An hour costs ${h} pounds. What does the reading cost per year, in pounds?`, num: n * m / 60 * 250 * h, tol: 1, hint: 'Hours per year, times the price.', steps: [`$${n} \\cdot ${m}/60 \\cdot 250 = ${plain(n * m / 60 * 250, 1)}$ hours`, `Times ${h}: ${plain(n * m / 60 * 250 * h)}`] }; } },
    { s: 'Freight share', make: r => { const g = r.int(10, 60) * 1000, s = r.int(8, 60) / 10, f = Math.round(g * s / 100); return { q: `Goods for ${fmt(g)} pounds were sold, and the freight was ${fmt(f)} pounds. What is the freight share in percent? Two decimals.`, num: f / g * 100, tol: .006, hint: 'Freight divided by goods.', steps: [`$${f}/${g} = ${plain(f / g * 100, 2)}\\%$`] }; } },
    { s: 'One giant customer', make: r => { const t = r.int(20, 60) * 1000, g = r.int(5, 15) * 1000, n = r.int(20, 50); return { q: `${n} orders with a total of ${fmt(t)} pounds. One of them has ${fmt(g)} pounds. What is the average value of the <b>other</b> orders? Whole pounds.`, num: (t - g) / (n - 1), tol: .6, hint: 'Take the giant out of both numbers.', steps: [`$${t - g}/${n - 1} = ${plain((t - g) / (n - 1))}$`, `With the giant: ${plain(t / n)}`] }; } },
    { s: 'The trick with small orders', make: r => { const n = r.int(20, 60), v = r.int(4, 12) * 100, k = r.pick([2, 3]), f = r.int(5, 20); return { q: `A team splits each of its ${n} orders into ${k}. The goods stay the same, ${v} pounds per old order. Each order costs ${f} pounds of freight. By how many percentage points does the freight share rise? Two decimals.`, num: (k - 1) * f / v * 100, tol: .006, hint: 'Freight share before and after.', steps: [`Before: $${f}/${v} = ${plain(f / v * 100, 2)}\\%$`, `After: $${k * f}/${v} = ${plain(k * f / v * 100, 2)}\\%$`, `Rise: ${plain((k - 1) * f / v * 100, 2)}`] }; } },
    /* Part 2: 4-7 */
    { s: 'Count by the definition', make: r => { const t = r.int(60, 160), c = r.int(4, 20), p = r.int(1, 6), x = r.int(1, 8); return { q: `The table has ${t} documents. ${c} are credits, ${p} contain only postage, ${x} were cancelled before packing. The definition says: orders with goods that were packed. How many are there?`, num: t - c - p - x, tol: .1, hint: 'Take away everything that is not counted.', steps: [`$${t} - ${c} - ${p} - ${x} = ${t - c - p - x}$`] }; } },
    { s: 'The right percentage', make: r => { const a = r.int(1, 9) * 100, b = r.int(10, 40) * 100, p = r.int(4, 30), q = r.int(1, 10), x = a * p / 100, y = b * q / 100; return { q: `Country A: ${p}% of ${a} orders are late. Country B: ${q}% of ${b} orders. What percentage is late in total? Two decimals.`, num: (x + y) / (a + b) * 100, tol: .006, hint: 'First the numbers of late orders.', steps: [`Late: $${x} + ${y} = ${plain(x + y, 1)}$`, `$${plain(x + y, 1)}/${a + b} = ${plain((x + y) / (a + b) * 100, 2)}\\%$`] }; } },
    { s: 'A short week', make: r => { const d = r.int(3, 4), n = d * r.int(6, 20), m = r.int(6, 20) * 5; return { q: `A week with a holiday had ${d} working days and ${n} orders. A normal week has 5 working days and ${m} orders. By how many percent did the orders <b>per working day</b> differ from normal? One decimal. (Negative: less.)`, num: (n / d / (m / 5) - 1) * 100, tol: .06, hint: 'Compare per working day.', steps: [`$${n}/${d} = ${n / d}$ against $${m}/5 = ${m / 5}$`, `Difference: ${plain((n / d / (m / 5) - 1) * 100, 1)}%`] }; } },
    { s: 'Back from the percentage', make: r => { const g = r.int(10, 50) * 1000, p = r.int(5, 60) / 10, h = r.int(10, 50) * 1000, q = r.int(5, 60) / 10; return { q: `Week 1: goods ${fmt(g)}, credits ${p}%. Week 2: goods ${fmt(h)}, credits ${q}%. What is the credit share of both weeks together, in percent? Two decimals.`, num: (g * p + h * q) / (g + h), tol: .006, hint: 'Weights are the goods.', steps: [`Credits: $${plain(g * p / 100)} + ${plain(h * q / 100)}$`, `Divided by ${g + h}: ${plain((g * p + h * q) / (g + h), 2)}%`] }; } },
    /* Part 3: 8-12 */
    { s: 'Upper and lower limit', make: r => { const m = r.int(20, 300), k = r.int(1, 12), u = r.int(0, 1); return { q: `The average of the normal weeks is ${m}, the average moving range ${k}. What is the ${u ? 'upper' : 'lower'} limit? Two decimals.`, num: m + (u ? 2.66 : -2.66) * k, tol: .011, hint: '$\\bar{x} \\pm 2.66 \\cdot \\overline{MR}$', steps: [`$2.66 \\cdot ${k} = ${plain(2.66 * k, 2)}$`, `$${m} ${u ? '+' : '-'} ${plain(2.66 * k, 2)} = ${plain(m + (u ? 2.66 : -2.66) * k, 2)}$`] }; } },
    { s: 'Average moving range', make: r => { const a = Array.from({ length: 5 }, () => r.int(20, 60)), d = a.slice(1).map((v, i) => Math.abs(v - a[i])); return { q: `Five weeks: ${a.join(', ')}. What is the average moving range?`, num: mean(d), tol: .01, hint: 'Four steps between neighbors, without signs.', steps: [`Steps: ${d.join(', ')}`, `Average: ${plain(mean(d), 2)}`] }; } },
    { s: 'σ from the steps', make: r => { const k = r.int(2, 60); return { q: `The average moving range is ${k}. How large is the standard deviation of the normal noise? One decimal.`, num: k / 1.128, tol: .06, hint: 'Divide by 1.128.', steps: [`$${k}/1.128 = ${plain(k / 1.128, 1)}$`] }; } },
    { s: 'How many are news?', make: r => { const m = r.int(30, 60), k = r.int(3, 6), lo = m - 2.66 * k, hi = m + 2.66 * k, a = Array.from({ length: 6 }, () => Math.round(m + r.int(-28, 28) / 10 * k * 1.3)), v = a.filter(x => x > hi || x < lo).length; return { q: `Average ${m}, average moving range ${k}. Six new weeks: ${a.join(', ')}. How many of them are outside the limits?`, num: v, tol: .01, hint: 'First both limits.', steps: [`Limits: ${plain(lo, 1)} to ${plain(hi, 1)}`, `Outside: ${v}`] }; } },
    { s: 'False alarms per year', make: r => { const n = r.int(3, 40), p = r.pick([.27, 1, 5]); return { q: `A page has ${n} numbers, looked at every week (52 weeks). A normal value gives a false alarm with a chance of ${p}%. How many false alarms do you expect per year? One decimal.`, num: n * 52 * p / 100, tol: .06, hint: 'Numbers times weeks times chance.', steps: [`$${n} \\cdot 52 \\cdot ${p / 100} = ${plain(n * 52 * p / 100, 1)}$`] }; } },
    /* Part 4: 13-17 */
    { s: 'Growth from factors', make: r => { const a = r.int(-10, 40), b = r.int(-15, 25), c = r.int(-10, 15), v = ((1 + a / 100) * (1 + b / 100) * (1 + c / 100) - 1) * 100; return { q: `Customers ${a >= 0 ? '+' : ''}${a}%, orders per customer ${b >= 0 ? '+' : ''}${b}%, value per order ${c >= 0 ? '+' : ''}${c}%. By how many percent did sales change? One decimal.`, num: v, tol: .06, hint: 'Multiply the factors.', steps: [`$${plain(1 + a / 100, 2)} \\cdot ${plain(1 + b / 100, 2)} \\cdot ${plain(1 + c / 100, 2)} = ${plain(1 + v / 100, 4)}$`, `${plain(v, 1)}%`] }; } },
    { s: 'Who did it?', make: r => { const a = r.int(5, 60) / 100, b = r.int(5, 40) / 100, t = LN(1 + a) + LN(1 + b), v = LN(1 + a) / t * 100; return { q: `Customers grew by the factor ${plain(1 + a, 2)}, the value per customer by ${plain(1 + b, 2)}. Which share of the growth comes from the customers, in percent? Use logarithms. One decimal.`, num: v, tol: .11, hint: '$\\frac{\\ln f_1}{\\ln f_1 + \\ln f_2}$', steps: [`$\\ln ${plain(1 + a, 2)} = ${plain(LN(1 + a), 4)}$, $\\ln ${plain(1 + b, 2)} = ${plain(LN(1 + b), 4)}$`, `Share: ${plain(v, 1)}%`] }; } },
    { s: 'Only the mix', make: r => { const a = r.int(2, 8) * 100, b = r.int(10, 30) * 100, s = r.pick([10, 20, 30, 40]), q = r.pick([5, 10, 20, 30, 50]); return { q: `Orders from near bring ${a} pounds, orders from far ${b}. The share of far orders changes from ${s}% to ${q}%. The values stay the same. By how many pounds does the average order change?`, num: (b - a) * (q - s) / 100, tol: .1, hint: 'Difference of the values, times change of the share.', steps: [`Before: ${a + (b - a) * s / 100}, after: ${a + (b - a) * q / 100}`, `Change: ${plain((b - a) * (q - s) / 100)}`] }; } },
    { s: 'Rate effect', make: r => { const s = r.int(1, 9) * 10, q = r.int(1, 9) * 10, a = r.int(20, 90) * 10, b = a + r.int(-15, 15) * 10; return { q: `A zone had ${s}% of the orders and now has ${q}%. Its value per order went from ${a} to ${b}. How large is the rate effect of this zone? (Average share, times change of the value.)`, num: (s + q) / 200 * (b - a), tol: .06, hint: '$\\frac{s + s\'}{2}(v\' - v)$', steps: [`$${(s + q) / 200} \\cdot ${b - a} = ${plain((s + q) / 200 * (b - a), 1)}$`] }; } },
    { s: 'What is left over?', make: r => { const t = r.int(-60, 60) * 5, x = r.int(-40, 40) * 5; return { q: `The average order changed by ${t} pounds. The rate effect of all zones together is ${x} pounds. How large is the mix effect?`, num: t - x, tol: .1, hint: 'Both together give the whole change.', steps: [`$${t} - (${x}) = ${t - x}$`] }; } },
    /* Part 5: 18-21 */
    { s: 'Round it', make: r => { const v = r.int(10000, 99999) + r.int(10, 99) / 100, u = r.pick([100, 1000]); return { q: `The sales of the week are ${fmt(v, 2)} pounds. Write it on the page, rounded to full ${u === 100 ? 'hundreds' : 'thousands'}.`, num: Math.round(v / u) * u, tol: .1, hint: 'The digits behind it are noise.', steps: [`${fmt(Math.round(v / u) * u)}`] }; } },
    { s: 'Index 100', make: r => { const b = r.int(20, 90) * 5, v = b + r.int(-15, 40) * 5; return { q: `The average of the normal weeks is ${b} and is called 100. Which index does a week with ${v} have? One decimal.`, num: v / b * 100, tol: .06, hint: 'Value divided by the base, times 100.', steps: [`$${v}/${b} \\cdot 100 = ${plain(v / b * 100, 1)}$`] }; } },
    { s: 'Percent or points?', make: r => { const a = r.int(10, 60) / 10, b = +(a + r.int(1, 40) / 10).toFixed(1), u = r.int(0, 1); return { q: `The credit share rose from ${a}% to ${b}%. By how many ${u ? '<b>percent</b>' : '<b>percentage points</b>'} did it rise? One decimal.`, num: u ? (b / a - 1) * 100 : b - a, tol: .06, hint: u ? 'Compared with the old value.' : 'Simply the difference.', steps: [u ? `$${b}/${a} - 1 = ${plain((b / a - 1) * 100, 1)}\\%$` : `$${b} - ${a} = ${plain(b - a, 1)}$ points`] }; } },
    { s: 'Can the system do it?', make: r => { const m = r.int(80, 94), k = r.int(4, 16) / 10; return { q: `The share of punctual deliveries is ${m}% on average, with an average moving range of ${k} points. The target is 98%. By how many points does the target lie above the upper limit? (Negative: inside the band.) Two decimals.`, num: 98 - m - 2.66 * k, tol: .011, hint: 'First the upper limit.', steps: [`Limit: $${m} + 2.66 \\cdot ${k} = ${plain(m + 2.66 * k, 2)}$`, `$98 - ${plain(m + 2.66 * k, 2)} = ${plain(98 - m - 2.66 * k, 2)}$`] }; } },
    /* Part 6: 22-25 */
    { s: 'How old are the data?', make: r => { const d = r.int(0, 2), h = r.int(14, 23), k = r.int(7, 11), v = (24 - h) + d * 24 + k; return { q: `The data are complete until ${['Sunday', 'Saturday', 'Friday'][d]}, ${h}:00. You read the page on Monday at ${k}:00. How many hours old are they?`, num: v, tol: .01, hint: 'Count to midnight, then the full days, then the morning.', steps: [`$${24 - h} + ${d * 24} + ${k} = ${v}$`] }; } },
    { s: 'Does the sum agree?', make: r => { const a = Array.from({ length: 4 }, () => r.int(20, 200) * 100), d = r.int(-9, 9) * 10, t = sum(a) + d; return { q: `Four zones: ${a.map(x => fmt(x)).join(', ')}. Accounting says ${fmt(t)}. How large is the difference (accounting minus zones)?`, num: d, tol: .1, hint: 'Add the zones first.', steps: [`Zones: ${sum(a)}`, `$${t} - ${sum(a)} = ${d}$`, d ? 'Show no total until this is explained.' : 'Fine.'] }; } },
    { s: 'A day is missing', make: r => { const n = r.int(4, 30) * 5, k = r.int(1, 2); return { q: `A normal week has ${n} orders, the same on each of 5 days. In the night, the import of ${k} day${k > 1 ? 's' : ''} failed. By how many percent do the orders "fall" on the page?`, num: k * 20, tol: .01, hint: 'Share of the missing days.', steps: [`$${k}/5 = ${k * 20}\\%$`, 'The page looks normal, and is wrong.'] }; } },
    { s: 'Live or weekly?', make: r => { const l = r.int(20, 90) * 100, w = r.int(2, 15) * 100, n = r.int(5, 40); return { q: `Live data cost ${fmt(l)} pounds a year, weekly data ${fmt(w)}. ${n} decisions a year are made with the page. What does the live version cost <b>more</b> per decision? One decimal.`, num: (l - w) / n, tol: .06, hint: 'Difference divided by the decisions.', steps: [`$(${l} - ${w})/${n} = ${plain((l - w) / n, 1)}$`] }; } },
    /* Part 7: 26-30 */
    { s: 'One of how many?', make: r => { const n = r.pick([4, 5, 8, 10, 20, 25, 40, 50, 100]); return { q: `The credit share is ${100 / n}%. Say it so that people can imagine it: one of how many pounds goes back?`, num: n, tol: .01, hint: '100 divided by the percentage.', steps: [`$100/${100 / n} = ${n}$`] }; } },
    { s: 'To last week, or to normal?', make: r => { const m = r.int(20, 50), l = r.int(10, 30), v = r.int(25, 70), u = r.int(0, 1), b = u ? m : l; return { q: `This week ${v} orders, last week ${l}, the average of normal weeks ${m}. By how many percent is this week above (or below) ${u ? '<b>normal</b>' : '<b>last week</b>'}? One decimal.`, num: (v / b - 1) * 100, tol: .06, hint: `Compare with ${b}.`, steps: [`$${v}/${b} - 1 = ${plain((v / b - 1) * 100, 1)}\\%$`, u ? 'This is the better comparison.' : `Compared with normal: ${plain((v / m - 1) * 100, 1)}%`] }; } },
    { s: 'What 1 point is worth', make: r => { const g = r.int(5, 60) / 10, p = r.int(2, 30) / 10; return { q: `The shop sells goods for ${g} million pounds a year. The freight share falls by ${p} points. How many thousand pounds a year is this?`, num: g * p * 10, tol: .06, hint: 'Share of the sales.', steps: [`$${g} \\cdot 1000 \\cdot ${plain(p / 100, 3)} = ${plain(g * p * 10, 1)}$ thousand`] }; } },
    { s: 'The meeting that did not happen', make: r => { const n = r.int(4, 15), m = r.int(2, 6) * 10, w = r.int(20, 45); return { q: `${n} people discussed noise for ${m} minutes each week. Now the page says "nothing to decide" in ${w} of 52 weeks, and the discussion is dropped. How many hours of work are saved per year?`, num: n * m * w / 60, tol: .1, hint: 'People times minutes times weeks.', steps: [`$${n} \\cdot ${m} \\cdot ${w}/60 = ${plain(n * m * w / 60, 1)}$`] }; } },
    { s: 'Which pages die?', make: r => { const n = r.int(4, 40) * 10, p = r.pick([40, 50, 60, 70, 80]), h = r.int(2, 12); return { q: `A company has ${n} dashboards. ${p}% have not been opened for 60 days. Each one needs ${h} hours of care a year. How many hours are saved if they are switched off?`, num: n * p / 100 * h, tol: .1, hint: 'Number of dead pages, times the hours.', steps: [`$${n} \\cdot ${p / 100} = ${n * p / 100}$ pages`, `Times ${h}: ${n * p / 100 * h}`] }; } }],
  quiz: [
    { q: 'How do you choose the numbers of a dashboard?', opts: [['Start with the decisions of the reader and go backwards', 'A number that changes no decision does not belong on the page.'], ['Take everything that the system can deliver', 'This is how the forty numbers appear.'], ['Copy the dashboard of another company', 'It has other decisions.']] },
    { q: 'Shop A: 5% of 200 orders late, shop B: 10% of 800. What is the total share in percent?', num: 9, tol: .01, hint: '$(10 + 80)/1{,}000$', why: '9%. Not 7.5%.' },
    { q: 'What belongs into a definition sheet?', opts: [['Formula, what is counted, what is not, time, owner', 'The borders are the most important part.'], ['The color and the size', 'This is design.'], ['The value of last week', 'It changes. The definition should not.']] },
    { q: 'Independent random numbers go up. With which chance does the next step go down, in percent?', num: 67, tol: 1, hint: '4 of 6 orders.', why: '67%. This is why "it got better after our meeting" proves nothing.' },
    { q: 'Average 50, average moving range 5. What is the upper limit?', num: 63.3, tol: .1, hint: '$50 + 13.3$', why: '63.3.' },
    { q: 'A value lies inside the band, but lower than last week. What do you do?', opts: [['Nothing about this single week', 'The system does what it always does.'], ['Ask the team for the reason', 'They will invent one.'], ['Show it in red', 'Then red loses its meaning.']] },
    { q: 'Customers grow by 10%, the value per customer falls by 10%. What happens to sales, in percent?', num: -1, tol: .01, hint: '$1.1 \\cdot 0.9$', why: '−1%.' },
    { q: 'The average value per order falls, but in each zone it rises. What is it?', opts: [['A mix effect', 'More orders come from zones with small orders.'], ['A mistake', 'It is possible with correct data.'], ['A trend', 'It says nothing about time.']] },
    { q: 'What does each number on the page need?', opts: [['Its value, what is normal, its path, and a judgment', 'Then the reader can act.'], ['A gauge and a color', 'They show neither history nor meaning.'], ['Two decimals', 'They suggest an accuracy that does not exist.']] },
    { q: 'When do you use a strong color?', opts: [['Only for a signal that needs an action', 'So the color keeps its meaning.'], ['For every number', 'Then nothing stands out.'], ['For the most beautiful chart', 'Beauty is not a message.']] },
    { q: 'What protects you from a page with old data?', opts: [['The date until which the data are complete, and an automatic check', 'So that everybody notices a failed import.'], ['An update every minute', 'If the import fails, it updates the old data.'], ['A larger screen', 'The old numbers are only larger.']] },
    { q: 'What are the three parts of a good sentence about a number?', opts: [['What is new, what it means, what to do', 'In this order.'], ['Value, change, percent', 'These are only data.'], ['Good news, bad news, question', 'It is not about feelings.']] },
    { q: 'The freight share rose from 2% to 3%. By how many percent did it rise?', num: 50, tol: .1, hint: '$3/2$', why: '50 percent, or one percentage point. Say which one you mean.' }],
  handoff: ['p2', 'You have all the tools of this stage. The project puts them together: 50 real products, a budget that is too small, and a plan that must survive a test.'],
  figs: {
    arrows(b) { figure(b, 'The arrows of one year', 'Orders per week. Green: more than last week. Red: less.'); let m = 'r', s = 1; const say = el('<p class="say" role="status"></p>'), data = () => { if (m === 'r') return OR; const r = Model.rng(s * 31), v = [...OR.slice(0, BASE)]; return Array.from({ length: 51 }, () => v[Math.floor(r() * BASE)]); }, draw = plot(b, 270, w => { const a = data(), F = frame(w, 270, [0, 51, m === 'r' ? [] : [], '51 weeks'], [0, 95, [0, 30, 60, 90], 'orders']); return F.grid + `<path d="${line(a.map((v, i) => [F.X(i + .5), F.Y(v)]))}" fill="none" stroke="var(--soft)" stroke-width="1.5"/>` + a.map((v, i) => { if (!i || v === a[i - 1]) return ''; const u = v > a[i - 1], x = F.X(i + .5), y = F.Y(v); return `<path data-k="a${i}" d="M${(x - 5).toFixed(1)} ${(y + (u ? 4 : -4)).toFixed(1)}h10l-5 ${u ? -9 : 9}Z" fill="var(--${u ? 'teal' : 'hot'})"/>`; }).join(''); }, 'Weekly orders with arrows', true), go = () => { draw(); const a = data(), c = a.slice(1).map((v, i) => v / a[i] - 1), t = c.slice(1).filter((x, i) => Math.sign(x) !== Math.sign(c[i])).length; say.innerHTML = `${m === 'r' ? 'Real shop' : 'The same numbers, drawn by lot'}: <b>${c.filter(x => Math.abs(x) > .1).length} of 50</b> changes are larger than 10%. The direction turned ${t} of 49 times.`; }, bt = el('<button type="button">Draw again</button>'); bt.onclick = () => { s++; m = 'n'; go(); }; controls(b, seg('Data', [['r', 'The real shop'], ['n', 'Pure noise']], 'r', v => { m = v; go(); }), bt); b.append(say); go(); },
    band(b) { figure(b, 'What is normal?', 'The band is calculated from the first 40 weeks. Red: outside. Ring: at least eight weeks in a row on one side.'); let k = 'orders'; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 290, w => { const f = K[k], a = col(f[1]), L = limits(a), top = Math.max(...a, L.hi) * 1.08, F = frame(w, 290, [0, 51, [], 'December 2010 to December 2011'], [0, top, [0, 1, 2, 3].map(i => i * top / 3.24), f[0], v => fmt(v, f[2])]); return F.grid + `<rect x="${F.X(0)}" y="${F.Y(L.hi)}" width="${F.X(51) - F.X(0)}" height="${F.Y(L.lo) - F.Y(L.hi)}" fill="var(--teal)" opacity=".26"/><path d="M${F.X(0)} ${F.Y(L.m)}H${F.X(51)}" stroke="var(--teal)" stroke-width="2" stroke-dasharray="6 4"/><path d="M${F.X(BASE)} ${F.Y(top)}V${F.Y(0)}" stroke="var(--line)" stroke-width="2"/><path d="${line(a.map((v, i) => [F.X(i + .5), F.Y(v)]))}" fill="none" stroke="var(--navy)" stroke-width="2"/>` + a.map((v, i) => { const s = sign(a, i, L); return `<circle data-k="p${i}" cx="${F.X(i + .5).toFixed(1)}" cy="${F.Y(v).toFixed(1)}" r="${s ? 5.5 : 3}" fill="var(--${Math.abs(s) === 1 ? 'hot' : 'navy'})"/>${eight(a, i, L) ? `<circle cx="${F.X(i + .5).toFixed(1)}" cy="${F.Y(v).toFixed(1)}" r="10" fill="none" stroke="var(--hot)" stroke-width="2"/>` : ''}`; }).join(''); }, 'Control chart', true), go = () => { draw(); const f = K[k], a = col(f[1]), L = limits(a), o = a.map((v, i) => [i, sign(a, i, L)]), x = o.filter(q => Math.abs(q[1]) === 1).map(q => `${day(W[q[0]])} (${fmt(a[q[0]], f[2])})`); say.innerHTML = `${f[0]}: average ${fmt(L.m, f[2])}, usual range ${fmt(L.lo, f[2])} to ${fmt(L.hi, f[2])}. ${x.length ? `Outside: <b>${x.join(', ')}</b>.` : 'Nothing outside.'}`; }; controls(b, seg('Number', [['orders', 'Orders'], ['customers', 'Customers'], ['goods', 'Goods'], ['freight', 'Freight share'], ['credits', 'Credit share']], k, v => { k = v; go(); })); b.append(say); go(); },
    mix(b) { figure(b, 'Two reasons for one fall', 'Value per order in four zones, and the share of each zone in all orders.'); let m = 'v'; const box = el('<div></div>'), say = el('<p class="say" role="status"></p>'), go = () => { const v = m === 'v', x = v ? [ZA, ZB] : [SA.map(s => s * 100), SB.map(s => s * 100)], top = Math.max(...x.flat()); box.innerHTML = hbars([0, 1, 2, 3].flatMap(i => [[`Zone ${i + 1}, spring`, x[0][i], '', 'a' + i], [`Zone ${i + 1}, autumn`, x[1][i], 'hot', 'b' + i]]), top, v ? 0 : 1, v ? '' : '%'); say.innerHTML = v ? `Up in the zones 1, 2 and 3. Down in zone 4. The average of all orders fell from £${fmt(VA)} to <b>£${fmt(VB)}</b>.` : `Zone 4, with the large orders, fell from ${pc(SA[3], 1)} to <b>${pc(SB[3], 1)}</b> of all orders.`; }; controls(b, seg('Show', [['v', 'Value per order, £'], ['s', 'Share of orders']], 'v', v => { m = v; go(); })); b.append(box, say); go(); },
    page(b) { figure(b, 'Page A and page B', 'The same week, the same five numbers.'); let p = 'a', i = 39; const box = el('<div></div>'), say = el('<p class="say" role="status"></p>'), KEYS = ['goods', 'orders', 'customers', 'freight', 'credits'], word = s => ({ 0: 'normal', 1: 'above the usual range', '-1': 'below the usual range', 2: 'eight weeks above average', '-2': 'eight weeks below average' })[s],
        gauge = (x, y, v, t, c) => { const a = Math.PI * (1 - Math.min(1, v)), r = 34; return `<path d="M${x - r} ${y}A${r} ${r} 0 0 1 ${x + r} ${y}" fill="none" stroke="var(--${c})" stroke-width="13"/><path d="M${x} ${y}L${(x + 30 * Math.cos(a)).toFixed(1)} ${(y - 30 * Math.sin(a)).toFixed(1)}" stroke="var(--ink)" stroke-width="3"/><text x="${x}" y="${y + 18}" text-anchor="middle" font-size="12" fill="var(--ink)">${t}</text>`; },
        pageA = () => { const w = W[i], pr = W[i - 1], z = w.zo, t = sum(z); let a = -Math.PI / 2; const pie = z.map((n, k) => { const e = a + 2 * Math.PI * Math.min(.9999, n / t), P = q => `${(60 + 44 * Math.cos(q)).toFixed(1)} ${(172 + 44 * Math.sin(q)).toFixed(1)}`, d = `<path d="M60 172L${P(a)}A44 44 0 ${e - a > Math.PI ? 1 : 0} 1 ${P(e)}Z" fill="${['#e4572e', '#17bebb', '#ffc914', '#76b041'][k]}"/>`; a = e; return d; }).join(''), ar = f => { const c = f(w) / f(pr) - 1; return `<tspan fill="${c > 0 ? '#1f9d55' : '#d0342c'}">${c > 0 ? '▲' : '▼'} ${fmt(Math.abs(c) * 100, 1)}%</tspan>`; };
          return `<svg viewBox="0 0 380 240" role="img" aria-label="A crowded dashboard with gauges, a pie and many colors">${gauge(48, 60, w.orders / 80, 'ORDERS ' + w.orders, 'hot')}${gauge(143, 60, w.goods / 70000, 'SALES ' + fmt(w.goods + .37, 2), 'teal')}${gauge(238, 60, w.customers / 70, 'CUST. ' + w.customers, 'navy')}${gauge(332, 60, w.freight / w.goods / .03, 'FRT', 'hot')}${pie}<text x="60" y="234" text-anchor="middle" font-size="11" fill="var(--ink)">ORDERS BY ZONE</text>` + [['Orders', K.orders[1]], ['Sales', K.goods[1]], ['Customers', K.customers[1]], ['Freight %', K.freight[1]], ['Credits %', K.credits[1]], ['Largest', x => x.largest], ['Documents', x => x.docs]].map(([n, f], k) => `<text x="130" y="${112 + k * 18}" font-size="12.5" fill="var(--ink)">${n}: ${fmt(f(w), 3)} ${ar(f)}</text>`).join('') + '</svg>'; },
        pageB = () => { const S = KEYS.map(k => { const a = col(K[k][1]), L = limits(a); return [k, a, L, sign(a, i, L)]; }), bad = S.filter(s => s[3]), head = bad.length ? bad.map(s => `${K[s[0]][0].split(',')[0]} ${word(s[3])}`).join('. ') + '.' : 'A normal week. Nothing to decide.'; return `<p><b>${head}</b></p>` + S.map(([k, a, L, s]) => { const top = Math.max(...a, L.hi) * 1.05, X = j => 4 + j * 5.6, Y = v => 44 - 40 * v / top, v = a.slice(0, i + 1), from = Math.max(0, i - 25), q = v.slice(from); return `<div class="row" style="align-items:center;gap:14px;border-top:1px solid var(--line);padding:8px 0;flex-wrap:wrap"><span style="flex:1 1 150px">${K[k][0]}<br><b style="font-size:1.35em">${fmt(K[k][2] ? a[i] : a[i] > 999 ? Math.round(a[i] / 100) * 100 : a[i], K[k][2])}</b> <small>usually ${fmt(L.m > 999 ? Math.round(L.m / 100) * 100 : L.m, K[k][2])}</small></span><svg viewBox="0 0 154 48" style="width:154px;height:48px;flex:none" aria-hidden="true"><rect x="0" y="${Y(L.hi)}" width="154" height="${Y(L.lo) - Y(L.hi)}" fill="var(--teal)" opacity=".15"/><path d="${line(q.map((y, j) => [X(j), Y(y)]))}" fill="none" stroke="var(--navy)" stroke-width="1.8"/><circle cx="${X(q.length - 1)}" cy="${Y(q.at(-1))}" r="4.5" fill="var(--${s ? 'hot' : 'navy'})"/></svg><span style="flex:1 1 130px${s ? ';color:var(--hot);font-weight:700' : ''}">${s ? '● ' : ''}${word(s)}</span></div>`; }).join('') + `<p><small>Export orders until Sunday, one week from ${day(W[i])} ${W[i].week.slice(0, 4)}. Band: usual range of 40 weeks.</small></p>`; },
        go = () => { box.innerHTML = p === 'a' ? pageA() : pageB(); say.innerHTML = `Week of <b>${day(W[i])}</b>. ${p === 'a' ? 'Is it a normal week? You have five seconds.' : 'Change the week, and look at the first sentence.'}`; }; controls(b, seg('Page', [['a', 'Page A'], ['b', 'Page B']], 'a', v => { p = v; go(); }), range('Week', { min: 8, max: 50, step: 1, value: i, show: v => day(W[v]) }, v => { i = v; go(); })); b.append(say, box); go(); }
  } };
}
