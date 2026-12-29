/* Project 5: orders for 1,000 real products of the British online shop (shop.csv, source `rt2`). The people, the costs of a missing and of a left-over piece and the offer of the software company are invented. Data and helper: data/p5-buying.js. */
{ const R = String.raw, { sum, mean } = Stat, IMP = 'import numpy as np\nimport pandas as pd\n', pc = (x, d = 0) => fmt(x * 100, d) + '%',
  tab = (h, rows) => `<div class="scroll"><table>${h.some(Boolean) ? `<thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead>` : ''}<tbody>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,
  DEVW = [60, 64, 68, 72, 76, 80, 84], TESTW = [88, 92, 96, 100], DATE = t => new Date(Date.UTC(2009, 11, 7 + 7 * t)).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }),
  /* the shop with its forecasts, and the judge of the project */
  SHOP = (() => { let o; return () => o ??= (() => { const L = Store.files['shop.csv'].split('\n').slice(1).filter(Boolean).map(l => l.split(',')), W = L.map(r => r.slice(4).map(Number)), price = L.map(r => +r[3]), [h, ...P] = Store.files['planned.csv'].split('\n').filter(Boolean).map(l => l.split(',')), col = k => { const j = h.indexOf(k); return P.map(r => +r[j]); }, win = (w, a, b) => { let s = 0; for (let i = Math.max(0, a); i < b; i++) s += w[i]; return s; }, S = {}, level = W.map(w => mean(w.slice(0, 4))); for (let t = 4; t <= 100; t++) { if (t % 4 === 0) S[t] = level.map(v => 4 * v); W.forEach((w, i) => { level[i] += .2 * (w[t] - level[i]); }); }
    const rule = { today: t => W.map(w => win(w, t - 4, t)), eight: t => W.map(w => win(w, t - 8, t) / 2), year: t => W.map(w => win(w, t - 52, t - 48)), smooth: t => S[t], trees: t => col('all' + t), mix: t => { const a = col('all' + t); return S[t].map((v, i) => (v + a[i]) / 2); } }, memo = {}, plan = (k, t) => memo[k + t] ??= rule[k](t),
      cost = (k, f, T) => { let stock = new Float64Array(1000); return T.map(t => { const p = plan(k, t); let c = 0; for (let i = 0; i < 1000; i++) { const y = win(W[i], t, t + 4), s = Math.max(Math.ceil(p[i] * f - 1e-9), stock[i]); c += price[i] * (y > s ? .4 * (y - s) : .1 * (s - y)); stock[i] = Math.max(s - y, 0); } return c; }); };
    return { W, price, cost, names: L.map(r => r[1]) }; })(); })(),
  RULE = { today: 'Last 4 weeks', eight: 'Last 8 weeks', year: 'Last year', smooth: 'Smoothing', trees: 'Trees', mix: 'Smoothing and trees' };
Lessons.p5 = { code: 'P5', title: 'Project: the order for 1,000 products', lead: 'Every four weeks, a shop orders 1,000 products. A software company promises magic for 60,000 pounds a year. You build a judge that counts in money, beat the simple rules, open a sealed envelope, and find out that one telephone call is worth as much as a model.', strands: {},
  days: [
    ['Listen and count', ['brief', 'count'], 50, 'You will know who wants what, and where the money of this shop is.'],
    ['A judge that counts in pounds', ['ratio', 'judge', 'simple'], 75, 'You will turn "too few" and "too many" into one bill, and give the simple rules a fair chance.'],
    ['Your own forecast', ['train', 'compare'], 75, 'You will train the model, compare it month by month, and know which differences are nothing.'],
    ['Choose, then open the envelope', ['where', 'choose', 'envelope'], 80, 'You will write down your choice before you see the result, and then see the result.'],
    ['Who bought the doormats?', ['misses', 'calls'], 70, 'You will look at the worst mistakes one by one, and find a second saving that no model can bring.'],
    ['Make it run', ['monday', 'offer'], 50, 'You will plan the first Monday, the bad Monday, and the answer to the software company.'],
    ['Convince and write', ['talk', 'picture', 'write', 'grade'], 90, 'You will answer five hard sentences, and write one page for the owner.']],
  sections: [
  { id: 'brief', lens: 'sc', title: 'The assignment', html: R`
<p>The shop sells gifts and things for the home, to people and to other shops, from one warehouse in England. You know its data from K6. {{rt2}} The owner, Mr. Hall, writes to you:</p>
<p>"Every fourth Monday, Ms. Green orders the goods for the next four weeks. She orders what we have sold in the last four. Sometimes the shelves are empty, and sometimes we cannot close the door of the warehouse. Now a software company offers me an <b>artificial intelligence</b> for 60,000 pounds a year, and they say that it is 98% accurate. Ms. Green says that a machine will never understand doormats. Please tell me <b>how we should order</b>. One page, before the next Monday."</p>
<p>Read the letter twice. He does not ask for a forecast. He asks for a <b>way to order</b>, and there are at least three people in the room: one who pays, one who sells, and one who has done this work for years. A model alone will answer none of them. So before you open the data, you ask for numbers, and write down:</p>
${tab(['', ''], [['Products', '1,000, with weekly sales for two years: December 2009 to December 2011'], ['Order', 'Every four weeks, for the next four weeks. The goods come at once'], ['One piece too few', 'The customer buys somewhere else. We lose the margin, 40% of the price'], ['One piece too many', 'It waits for the next month. Space, money and damage: 10% of the price for four weeks'], ['Today', 'As much as was sold in the last four weeks']])}
<p>The sales are real. The people, the costs and the offer are invented.</p>
<p>One warning before you begin. The file shows what was <b>sold</b>, not what people <b>wanted</b>. If a shelf was empty, you see a zero, and the zero says "nobody wants this". So all our forecasts are a little too low, and we cannot repair it with this file. Put it on the list of things that you do not know. From next month on, Ms. Green should write down each empty shelf.</p>
<div data-ask="0"></div>` },
  { id: 'count', lens: 'data', title: '1. Where is the money?', html: R`
<p>Do not begin with a model. Begin with the question where a mistake costs money. There are 1,000 products, and you cannot think about each of them.</p>
<div data-run="0"></div>
<p>101 products bring half of the money. 110 products sell fewer than five pieces a month. So "1,000 products" are three different jobs: a hundred that deserve your attention, some hundred that need a decent rule, and a long tail that must run without any human being. Whatever we propose at the end, it must fit all three.</p>
<p>And the year has two faces. From January to August, the shop sells about 100,000 to 140,000 pieces in four weeks. In autumn, it is twice as much. A mistake in October costs more than one in March. So a method that is good "on average" may still fail in the only months that matter. Remember this when you choose the months for the test.</p>
<div data-ask="1"></div>` },
  { id: 'ratio', lens: 'math', title: '2. Not the middle', html: R`
<p>Suppose for a moment that you had a very good forecast. What do you do with it? If you knew the demand exactly, you would order exactly that. You do not. So which number should be on the shelf: the most probable one, the mean, or more? Move the shelf for one product, and look for the cheapest place:</p>
<div data-fig="shelf"></div>
<p>It lies clearly to the right of the middle. A missing piece costs four times as much as a piece too many. So it is right to have too much more often than too little. You know the rule from S8: the shelf should be enough with the probability</p>
$$\frac{\text{cost of too few}}{\text{cost of too few} + \text{cost of too many}} = \frac{0.4}{0.4 + 0.1} = 80\%$$
<p>Test the rule at its ends. If a leftover piece costs nothing, the ratio is 1, and the shelf may never be empty. If a missing piece costs nothing, the ratio is 0, and you order nothing. With equal costs it is 50%, the middle. Only in this one case may you order the middle forecast.</p>
<div data-run="1"></div>
<p class="key">A forecast says what will probably happen. An order says what you should have on the shelf. Here, the order must be higher.</p>
<p>So there are two tasks from now on, and we must keep them apart. The <b>plan</b> says what will be sold. The <b>factor</b> says how much more should be on the shelf.</p>
<div data-ask="2"></div>` },
  { id: 'judge', lens: 'tech', title: '3. The judge', html: R`
<p>Several plans will compete: the rule of Ms. Green, your rules, your model, and perhaps the software. Who decides? "98% accurate" means nothing, as long as nobody says 98% of what. The judge of this project speaks in pounds, and he is the same for everybody. Build him <b>before</b> you have a favorite.</p>
<p>Two details make him fair. First, what is left over is not lost. It stays on the shelf, and next month you order less. Second, no plan may use a number from the future. If a plan is made on Monday $t$, it knows the weeks up to $t$, and nothing else (K6).</p>
<p>And one rule for yourself. There are eleven Mondays with an order in the last year. You work with the first seven, from 31 January to 18 July 2011. The last four, from 15 August on, go into an <b>envelope</b>. You open it once. All your trying and choosing will make your plan look better than it is on the seven months (K2). The envelope is the only witness who has not listened to you.</p>
<div data-run="2"></div>
<p>The rule of today costs <b>224,000 pounds</b> in 28 weeks, 16% of the sales. Nobody in the company knew this number. Even if the project ended here, it would have been worth the time.</p>
<div data-ask="3"></div>` },
  { id: 'simple', lens: 'sc', title: '4. Four postcards', html: R`
<p>Now you want to build the clever model. Wait one more hour. Before you build anything clever, be the best friend of the simple rules. Many reports compare a tuned model with a lazy rule, and are proud. Then nobody knows if the win comes from the model or from the tuning. So give each simple rule its best factor, too.</p>
<div data-run="3"></div>
${tab(['Rule', 'As it is', 'With its best factor'], [['Today: last 4 weeks', '224,400', '220,700 (× 1.1)'], ['Last 8 weeks', '231,000', '222,700 (× 1.2)'], ['Same weeks last year', '365,500', '363,700 (× 0.9)'], ['Exponential smoothing (S6)', '217,700', '<b>210,400 (× 1.2)</b>']])}
<p>"The same weeks last year" is a disaster. It sounds so sensible for a shop with a Christmas season. But fashion changes, and a third of the products sold nothing at all in those weeks: they did not exist yet. Keep the thought, though. Last year knows <b>when</b> people buy, and it does not know <b>what</b>. A better method should take only the first half from it.</p>
<p>Smoothing with 20% on top saves 14,000 pounds in seven months. It fits into one cell of a spreadsheet, and could begin next Monday. This is the opponent for your model.</p>
<div data-ask="4"></div>` },
  { id: 'train', lens: 'tech', title: '5. Train the model', html: R`
<p>Now the best tool of this stage: one set of trees for all products, as in K6. Why one for all, and not 1,000 small models? A single product has only two years, so it has seen only one autumn before. All products together show how the same autumn looks for many hundred different goods.</p>
<p>Each example is one product in one past week. The columns say how it sold in the last weeks, compared with its usual size, how old it is, what its family does, and what week of the year it is. The answer: the next four weeks.</p>
<div data-run="4"></div>
<p>60,000 examples from 1,000 products. The most important column is the <b>week of the year</b>. This is what smoothing can never have: it knows that autumn is coming. It has taken from last year exactly the half that is useful, the "when", and from the last weeks the "what".</p>
<p>The model must be trained again for each Monday, only with the weeks before. This has been done for you, eleven times, in <code>planned.csv</code>.</p>
<div data-ask="5"></div>` },
  { id: 'compare', lens: 'data', title: '6. A fair fight', html: R`
<p>All plans now stand before the same judge, each with its best factor. Before you run it, write down a guess: how much cheaper will the trees be than the best rule, in percent?</p>
<div data-run="5"></div>
${tab(['Seven months', 'Factor', 'Pounds'], [['Today', '1.0', '224,400'], ['Smoothing', '1.2', '210,400'], ['Trees', '1.2', '<b>197,500</b>'], ['Mean of smoothing and trees', '1.2', '<b>197,400</b>']])}
<p>The trees save 13,000 pounds against the best simple rule, 6%. This is not a miracle, but is it real? They win in five of seven months, and the mean win is 1,853 ± 769 pounds (standard error). That is 2.4 standard errors, but from only seven months. So this is promising, but no proof.</p>
<p>And who is the winner? The mean of both is 54 pounds cheaper than the trees alone, in a sum of 197,000. If you choose by the last digit, you choose by luck. (K7 and K8 have shown you how easily luck looks like a law.) So the table gives you two equal winners, and you need another reason to choose between them.</p>
<div data-ask="6"></div>` },
  { id: 'where', lens: 'data', title: '7. Look inside the bill', html: R`
<p>A sum hides where a plan is good. You have seen in the second section that there are three jobs. So take the bill apart, and ask in which of them the model earns its money.</p>
<div data-run="6"></div>
<p>Two thirds of the win come from the 100 largest products. For the long tail, trees and smoothing are nearly the same. A product that sells three pieces a month has no pattern that a model could learn. This is good news for the people who must run it: if the model breaks one day, smoothing can take over 900 products, and nobody will notice.</p>
<p>And 58% of the bill is still "too few". Should the factor be higher? It should not, because you have already found the best one, and a higher factor would cost even more for the pieces that nobody buys. So what is left is not a wrong setting, but something that the plan does not know. We will come back to it.</p>
<div data-ask="7"></div>` },
  { id: 'choose', lens: 'sc', title: '8. Write down your choice', html: R`
<p>This is the moment that separates honest work from a nice story. You have seen seven months from all sides. Choose one plan and one factor, with everything that you know: the bill, the uncertainty, and the people who must work with it. Write them down. <b>Then</b> open the envelope. There is no second try.</p>
<div data-fig="board"></div>
<p>Why so strict? If you look into the envelope, change the factor, and look again, then the envelope is only a part of your working data. Its answer will be too good, and the next real autumn will show it (K2, "The best of nineteen monkeys").</p>
<div data-ask="8"></div>
<div data-essay="0"></div>` },
  { id: 'envelope', lens: 'data', title: '9. The envelope', html: R`
<p>Four months, from 15 August to 4 December 2011. The whole autumn. No plan and no factor has ever seen it. What do you expect: will the win of the trees become smaller, as so often with new data?</p>
<div data-run="7"></div>
<div data-fig="months"></div>
<p>The trees with the factor 1.2 cost <b>149,900</b> pounds, smoothing 181,700, today's rule 201,600. That is 17% less than the best simple rule and 26% less than today, and they win in all four months.</p>
<p>The win is larger than in the first seven months. Be suspicious of good news, too, and ask why. In September, all simple rules look back at a quiet summer. The trees remember that last year something happened in autumn. This is the situation in which a memory is worth most. So there is a reason, and it is the one that we have seen when we trained the model.</p>
<p>How sure is it? Draw the 1,000 products again by chance (T10), and the win over smoothing lies between 23,000 and 41,000 pounds. But this only covers the luck with the <b>products</b>. There was only <b>one</b> autumn, and nobody can calculate how different the next one will be.</p>
<p>In a year: smoothing instead of today saves about 43,500 pounds, and the trees save another 52,000.</p>
<div data-ask="9"></div>` },
  { id: 'misses', lens: 'data', title: '10. Eight bad mistakes', html: R`
<p>You could stop here and write the page. Do not. 150,000 pounds in four months are still lost. The model has done what it can, so another model will not help much. Look at the worst mistakes instead, one by one, with your own eyes. This is slow, and it is the best hour of the whole project.</p>
<div data-run="8"></div>
<p>They are doormats, so Ms. Green was right. On 15 and 28 September, <b>customer 2</b> bought 2,900 doormats with 7 order lines. In the other autumn months, the shop sells 550 to 1,600 of them, to everybody together. So one customer on two days made 11% of the whole autumn bill.</p>
<p>No model can learn this from the past, because there is nothing in the past. So we say "it was impossible to know". But that is not true. The information did exist. It was in the head of customer 2, weeks before he clicked.</p>
<div data-ask="10"></div>` },
  { id: 'calls', lens: 'sc', title: '11. The telephone', html: R`
<p>One story proves nothing, so ask how often it happens. In 44 weeks, there were 591 order lines with 200 pieces or more, and that is 13 a week. They come from about 150 customers, and 20 of them buy two thirds of these pieces. So it is not an accident. It is a part of the business, and it is small enough to have names and telephone numbers.</p>
<p>So change the question. Not "how can we forecast them better?", but <b>"why do we forecast something that somebody knows?"</b> Suppose large customers get 3% off if they tell us their large orders four weeks before. Then we order these pieces exactly, and the model forecasts only the rest.</p>
<div data-run="9"></div>
<div data-fig="calls"></div>
<p>If all of them call, this saves about <b>93,000 pounds</b> a year, and if one half calls, 49,000. Now attack your own number, before Mr. Hall does it. Large customers pay lower prices, so a missing piece hurts less. Counted with the prices that they really paid, only 52,000 are left of the 93,000. And the discount costs money, too.</p>
<p>But even the careful number is as large as the whole win of the trees over smoothing. S9 told you the same story from the other side: a supply chain does not only need better guesses. It needs people who <b>tell each other</b> what they know.</p>
<p class="key">First ask who already knows the answer. Only then forecast.</p>
<div data-ask="11"></div>` },
  { id: 'monday', lens: 'tech', title: '12. The first Monday', html: R`
<p>A model on your computer saves nothing. It saves money when Ms. Green orders with it, on a normal Monday and also on a bad one. So write down how it runs, on one sheet of paper:</p>
${tab(['When', 'What'], [['Monday, 7:00', 'New sales come in. Check: are all 1,000 products there? Is the total of last week between 60% and 160% of the week before?'], ['7:10', 'Train, forecast, multiply by 1.2, subtract the stock'], ['7:30', 'Compare with smoothing. If the sums differ by more than 25%, somebody must look'], ['8:00', 'Ms. Green gets a list: the 30 products with the most money at risk, with the forecast, last month and last year'], ['8:00 to 9:30', 'She may change them. Each change needs a reason in one word: "promotion", "customer", "photo in a magazine"'], ['10:00', 'The order goes out. If the model has failed: smoothing × 1.2, and nobody goes home later']])}
<p>Look at what most of the lines do. Only one of them forecasts. The others check the data, watch the model, and say who decides if something is strange. The last one is the most important: there is a plan for the day on which nothing works.</p>
<p>And after four weeks, the judge looks at three columns: the model, smoothing, and the model with the changes of Ms. Green. Do her changes help? In many companies, people change too much, and small changes usually do harm. {{fil}} But this is a statement about others. Let the numbers of this shop decide, together with her. Perhaps her large changes are worth gold: she knows about doormats.</p>
<div data-ask="12"></div>` },
  { id: 'offer', lens: 'sc', title: '13. 60,000 pounds a year', html: R`
<p>Now you can answer the question about the 60,000 pounds. What is the offer of the software company worth? Not "98%", and not the 95,600 pounds that you save against <b>today</b>. 43,500 of them come from a rule in a spreadsheet, and nobody needs to buy that. It is the question of K8: what would happen <b>without</b> it? The world without the software is not the world of today. It is the best cheap solution.</p>
${tab(['Pounds a year', 'Bill', 'Saves on top'], [['Today', '509,600', ''], ['Smoothing × 1.2', '466,100', '43,500'], ['Our own trees × 1.2', '414,000', '52,100'], ['Trees and calls (all call, careful count)', '361,800', '52,200']])}
<p>If their program is as good as our trees, it brings 52,000 on top of smoothing, and costs 60,000. If it is better than our trees, it can prove it: give them the sales up to each of the four Mondays in the envelope, one after the other. They send a plan each time, and our judge counts. A good company will like this offer.</p>
<p>And count your own model honestly, too. It is not free. Somebody must look after it: perhaps two weeks to build, and one morning every four weeks.</p>
<div data-ask="13"></div>` },
  { id: 'talk', lens: 'sc', title: '14. Ms. Green answers', html: R`
<p>Ms. Green has ordered for this shop for eleven years. Without her, nothing will work. She has heard that a computer will do her job, and she was right about the doormats. So this conversation is a part of the project, and not something that comes after it. For each of her sentences, choose the answer that you would give. Ask yourself each time: is it true, and does it help her?</p>
<div data-fig="talk"></div>
<div data-essay="1"></div>` },
  { id: 'picture', lens: 'data', title: '15. One chart', html: R`
<p>One chart fits on the page. Mr. Hall does not want to see a WAPE. He wants to see money, and the order of the steps. So the chart must do one thing only: it starts with today, and shows how each step makes the bill smaller.</p>
<div data-run="10"></div>
<div data-ask="14"></div>` },
  { id: 'write', lens: 'sc', title: '16. Write the page', html: R`
<p>You know much more than fits on one page, and that is as it should be. The page is for Mr. Hall, with at most 350 words, in English, and Ms. Green will read it, too. He has one minute, so the answer comes first, and the reasons follow in the order in which he will ask for them:</p>
<ol><li>The answer in two sentences: how to order from next Monday on.</li><li>The three steps, each with its saving in a year: the rule, the model, the calls.</li><li>How you know it: the same judge for everybody, and four months that nobody had touched.</li><li>The role of Ms. Green: 30 products, and the large customers.</li><li>The offer: no for now, with a fair test. One polite sentence.</li><li>What you do not know: only one autumn, sold is not wanted, 40% and 10% are estimates, and nobody has asked the customers yet.</li><li>What you need from him: one decision, and a date for the next look.</li></ol>
<p>Here are the numbers for the page, in pounds a year for 1,000 products. Today it is 510,000, with smoothing and 20% on top 466,000, and with our own model 414,000. With calls it is 320,000 to 390,000, depending on how many customers join and how you count.</p>
<div data-fig="paper"></div>` },
  { id: 'grade', lens: 'sc', title: '17. Check yourself', html: R`
<p>Do not check it now, because you still know what you wanted to say, and you will read it into the page. Read your page tomorrow morning, once, as Mr. Hall. Then tick what is really there.</p>
<div data-fig="rubric"></div>` }],
  mine: [[R`Explain it`, R`Explain to Mr. Hall in three sentences, without the word "model", where the money comes from: the rule, the memory of last autumn, and the telephone.`], [R`Use it`, R`Think of something that you try to guess regularly. Does somebody already know the answer? How could you make it easy for this person to tell you?`], [R`Doubt it`, R`Your page promises about 95,000 pounds a year, and you have seen one autumn. Which event would make this number wrong, and what would you measure in the first two months to notice it early?`]],
  asks: [
    { q: 'A product shows 0 sales in three weeks, and before that 40 each week. What do you ask first?', opts: [['Was the shelf empty?', 'A zero can mean "nobody wanted it" or "nobody could buy it".'], ['Has it gone out of fashion?', 'Possible, but not in one day.'], ['Is the model wrong?', 'You have no model yet.']] },
    { q: 'You have one hour of Ms. Green each month. On which products do you spend it?', opts: [['On the ones with the most money at risk', 'About 30 of the largest ones, and strange cases.'], ['On all 1,000, four seconds for each', 'Nobody can think in four seconds.'], ['On those with the largest error in percent', 'They sell one piece a month.']] },
    { q: 'The cost of a piece too many rises from 10% to 40% of the price, for example for fresh flowers. How often should the shelf be enough now?', opts: [['In 50% of the months', '0.4 / (0.4 + 0.4). Now both mistakes hurt equally.'], ['Still in 80%', 'The ratio has changed.'], ['In 20%', 'Then "too few" would have to be much cheaper.']] },
    { q: 'Why does the judge carry over what is left on the shelf?', opts: [['Because otherwise a large order would be punished every month again as if it were new', 'The pieces are still there. You order less next time.'], ['To make the numbers smaller', 'This is not a reason for a judge.'], ['Because the trees need it', 'The judge does not know which plan he is looking at.']] },
    { q: 'Why did the simple rules get their best factor, too?', opts: [['Otherwise the model would win only because it was tuned', 'A fair fight needs the same chances.'], ['Because factors always help', 'For "last year" it helped very little.'], ['It is a tradition', 'It is honesty.']] },
    { q: 'The first plan date is week 60, not week 20. Why?', opts: [['The model needs one full year of examples to know what autumn does', 'And some weeks more, so that the answers are complete.'], ['The first weeks have errors', 'They are fine.'], ['To save time', 'It would save time, but this is not the reason.']] },
    { q: 'Trees 197,455, mean of both 197,401. What do you choose?', opts: [['Either one, for another reason than these 54 pounds', 'For example: one model is less work than two.'], ['The mean of both, it is better', 'By 0.03%. Another week would turn it around.'], ['Neither, the result is not clear', 'Both are clearly better than smoothing.']] },
    { q: 'For the slow products, trees and smoothing cost the same. What do you do?', opts: [['Use the simpler one there, or the same model for all if this is easier to run', 'Both are right. Say why you did it.'], ['Look for a better model for them first', 'There is no money in it.'], ['Do not order them any more', 'Perhaps customers come because of them.']] },
    { q: 'You open the envelope. Your plan is worse than smoothing. What do you write on the page?', opts: [['The truth, and the suggestion to begin with smoothing', 'This is a useful result. It saves 43,500 pounds a year.'], ['You try other factors until it is better', 'Then the envelope is worth nothing.'], ['Only the first seven months', 'This would be a lie by leaving something out.']] },
    { q: 'The interval is 23,000 to 41,000 pounds. What is NOT in it?', opts: [['That the next autumn may be different', 'We have seen only one.'], ['That some products had luck', 'This is exactly what the drawing covers.'], ['That the bill is counted in pounds', 'Yes, but this is no uncertainty.']] },
    { q: 'Should you teach the model that customer 2 buys doormats in September?', opts: [['No. He may never do it again, and next year it is somebody else', 'One event is no rule.'], ['Yes, add a column "customer 2"', 'The model would order 2,900 doormats next September.'], ['Yes, with a higher factor for doormats', 'Then they lie in the warehouse for months.']] },
    { q: 'What would you do before you promise 93,000 pounds to Mr. Hall?', opts: [['Call five large customers and ask if they would do it', 'One morning, and you know much more.'], ['Calculate it again with more decimals', 'The number is not the problem.'], ['Nothing, the calculation is right', 'It assumes that everybody calls.']] },
    { q: 'How do you find out if the changes of Ms. Green help?', opts: [['Save both numbers, before and after her change, and let the judge count', 'Later, a coin could decide which of her changes are used (K8).'], ['Ask her', 'Everybody remembers the good ones.'], ['Compare the months with many changes and with few', 'She changes more in difficult months.']] },
    { q: 'Which number belongs into the decision about the offer?', opts: [['What the program brings on top of the best cheap solution', '52,000 at most, if it is as good as our trees.'], ['What it brings compared with today', '43,500 of this are almost free.'], ['How accurate it is', 'Accurate at what?']] },
    { q: 'What is the message of the chart in five words?', opts: [['Every step saves real money', 'A title is a sentence, not a list of columns.'], ['Bill by method, pounds a year', 'This is what the axes are for.'], ['Our model is the best', 'It is not. The calls bring as much.']] }],
  essays: [
    { q: 'Before you open the envelope: write down your plan, your factor, your reason, and what you will do if you are wrong.', min: 35, answer: 'I choose the trees with the factor 1.2. On the seven months, they cost 197,500 pounds, 13,000 less than the best simple rule. The mean of trees and smoothing was 54 pounds cheaper. This is no real difference, and one model is easier to run than two. I take the factor 1.2, because the curve is flat between 1.1 and 1.3, so a small mistake here costs little. I expect that the envelope will show a win, but I do not know how large, because it contains the autumn, and the seven months contain none. If the trees are worse than smoothing in the envelope, I will write this on the page, and suggest to begin with smoothing times 1.2. I will not change the factor after I have seen the result.', points: ['One plan and one factor', 'A reason that is not the last digit', 'What is different in the envelope: the autumn', 'What happens if the plan loses'] },
    { q: 'Ms. Green says: "So the machine does my work now." Write her a short mail.', min: 60, answer: 'Dear Ms. Green, thank you for your time yesterday. I would like to tell you what I have learned, before Mr. Hall reads my page. You said that a machine will never understand doormats. You were right, and I can prove it now. The most expensive mistake of the whole autumn was 2,900 doormats for one customer. No program could see this coming. You could have, if somebody had asked him. On the other hand, there are 700 products that sell a few pieces a month. For them, the program is about as good as any human being, and nobody should spend a morning on them. So my suggestion is: the program makes a first list for all 1,000 products. You get the 30 with the most money at risk, and you may change every number. And you get something new, which I think is worth more than the program: the telephone numbers of our 20 largest customers. Could we call the first five together on Thursday? You know them, and I do not.', points: ['She was right about something: say it', 'What the program takes over, and what not', 'Her new role: 30 products and the large customers', 'A concrete next step together'] }],
  runs: [
    { files: 1, task: 'Look before you calculate. How much does the shop sell in four weeks? How many products bring half of the money?', start: IMP + R`from many import *

price = shop["price"].to_numpy()
start = pd.Timestamp("2009-12-07")
for t in range(48, 104, 8):
    pieces = window(t, t + 4)
    print(f"{(start + pd.Timedelta(weeks=t)):%d %b %Y}: {pieces.sum():8,.0f} pieces, {(pieces * price).sum():8,.0f} pounds")

money = np.sort((W[:, 60:] * price[:, None]).sum(axis=1))[::-1]
half = int(                    )
print("products that bring half of the money:", half)
print("products with fewer than 5 pieces in a typical month:", int((W[:, 60:].sum(axis=1) / 11 < 5).sum()))`, check: R`
assert 90 < half < 115, "Count how many products stay below half of the sum, and add one"`, hint: '<code>(money.cumsum() < money.sum() / 2).sum() + 1</code>', answer: IMP + R`from many import *

price = shop["price"].to_numpy()
start = pd.Timestamp("2009-12-07")
for t in range(48, 104, 8):
    pieces = window(t, t + 4)
    print(f"{(start + pd.Timedelta(weeks=t)):%d %b %Y}: {pieces.sum():8,.0f} pieces, {(pieces * price).sum():8,.0f} pounds")

money = np.sort((W[:, 60:] * price[:, None]).sum(axis=1))[::-1]
half = int((money.cumsum() < money.sum() / 2).sum() + 1)
print("products that bring half of the money:", half)
print("products with fewer than 5 pieces in a typical month:", int((W[:, 60:].sum(axis=1) / 11 < 5).sum()))`, done: 'One product in ten brings half of the money. And the months are very different: autumn sells twice as much as spring.' },
    { files: 1, task: 'One product, 24 possible months. Try every amount on the shelf, and find the cheapest one. Then look which share of the months it covers.', start: IMP + R`from many import *

name = "World War 2 Gliders Asstd Designs"
i = int(np.flatnonzero(shop["name"] == name)[0])
price = shop["price"][i]
months = np.array([W[i, t:t + 4].sum() for t in range(0, 96, 4)])
print(name, price, "pounds. Months:", np.sort(months).astype(int).tolist())

def month_cost(shelf):
    short, left = np.maximum(months - shelf, 0), np.maximum(shelf - months, 0)
    return                     

amounts = np.arange(0, months.max() + 1)
costs = np.array([month_cost(a) for a in amounts])
best = amounts[costs.argmin()]
print(f"cheapest amount {best:.0f}, it is enough in {(months <= best).mean():.0%} of the months")
print(f"mean of the months {months.mean():.0f}")`, check: R`
assert abs((months <= best).mean() - .8) < .06, "40% of the price for each missing piece, 10% for each piece too many. Then the mean"`, hint: '<code>(0.4 * price * short + 0.1 * price * left).mean()</code>', answer: IMP + R`from many import *

name = "World War 2 Gliders Asstd Designs"
i = int(np.flatnonzero(shop["name"] == name)[0])
price = shop["price"][i]
months = np.array([W[i, t:t + 4].sum() for t in range(0, 96, 4)])
print(name, price, "pounds. Months:", np.sort(months).astype(int).tolist())

def month_cost(shelf):
    short, left = np.maximum(months - shelf, 0), np.maximum(shelf - months, 0)
    return (0.4 * price * short + 0.1 * price * left).mean()

amounts = np.arange(0, months.max() + 1)
costs = np.array([month_cost(a) for a in amounts])
best = amounts[costs.argmin()]
print(f"cheapest amount {best:.0f}, it is enough in {(months <= best).mean():.0%} of the months")
print(f"mean of the months {months.mean():.0f}")`, done: '0.4 / (0.4 + 0.1) = 80%. It is the newsvendor of S8. So you do not need the mean of the demand. You need a number that is enough four times out of five.' },
    { files: 1, task: 'Write the judge for the whole shop. What is left over stays on the shelf, and counts for the next month. What does the rule of Ms. Green cost?', start: IMP + R`from many import *

price = shop["price"].to_numpy()

def judge(plan, mondays):
    stock, bill = np.zeros(1000), []
    for t in mondays:
        wanted = window(t, t + 4)
        shelf = np.maximum(np.ceil(plan(t)), stock)
        short, left = np.maximum(wanted - shelf, 0), np.maximum(shelf - wanted, 0)
        bill.append((0.4 * price * short + 0.1 * price * left).sum())
        stock =       
    return np.array(bill)

green = lambda t:                               # as much as in the last four weeks
bill = judge(green, range(60, 88, 4))
print("seven months:", bill.round(0).tolist())
print(f"together {bill.sum():,.0f} pounds, {bill.sum() / sum((window(t, t + 4) * price).sum() for t in range(60, 88, 4)):.0%} of the sales")`, check: R`
assert abs(bill.sum() - 224386) < 50, "The pieces that are left over are the stock of the next month. The rule: the sales between week t - 4 and week t"`, hint: '<code>left</code>, and <code>window(t - 4, t)</code>', answer: IMP + R`from many import *

price = shop["price"].to_numpy()

def judge(plan, mondays):
    stock, bill = np.zeros(1000), []
    for t in mondays:
        wanted = window(t, t + 4)
        shelf = np.maximum(np.ceil(plan(t)), stock)
        short, left = np.maximum(wanted - shelf, 0), np.maximum(shelf - wanted, 0)
        bill.append((0.4 * price * short + 0.1 * price * left).sum())
        stock = left
    return np.array(bill)

green = lambda t: window(t - 4, t)                      # as much as in the last four weeks
bill = judge(green, range(60, 88, 4))
print("seven months:", bill.round(0).tolist())
print(f"together {bill.sum():,.0f} pounds, {bill.sum() / sum((window(t, t + 4) * price).sum() for t in range(60, 88, 4)):.0%} of the sales")`, done: '224,000 pounds in 28 weeks. This is the number to beat, and nobody in the company knew it.' },
    { files: 1, task: 'Four rules that fit on a postcard. Give each one a fair chance: find its best factor on the seven months.', start: IMP + R`from buyer import *

rules = {"last 4 weeks": lambda t: window(t - 4, t),
         "last 8 weeks": lambda t: window(t - 8, t) / 2,
         "same weeks last year": lambda t: window(t - 52, t - 48),
         "smoothing": smooth}
factors = np.arange(0.7, 2.05, 0.1).round(1)
result = {}
for name, rule in rules.items():
    bills = [cost(          , DEV).sum() for k in factors]
    result[name] = min(bills), float(factors[int(np.argmin(bills))])
    print(f"{name:22s} factor 1.0: {bills[3]:8,.0f}    best: {result[name][0]:8,.0f} with factor {result[name][1]}")`, check: R`
assert result["smoothing"][1] == 1.2 and abs(result["smoothing"][0] - 210427) < 60, "The plan is the factor times the rule"`, hint: '<code>lambda t: k * rule(t)</code>', answer: IMP + R`from buyer import *

rules = {"last 4 weeks": lambda t: window(t - 4, t),
         "last 8 weeks": lambda t: window(t - 8, t) / 2,
         "same weeks last year": lambda t: window(t - 52, t - 48),
         "smoothing": smooth}
factors = np.arange(0.7, 2.05, 0.1).round(1)
result = {}
for name, rule in rules.items():
    bills = [cost(lambda t: k * rule(t), DEV).sum() for k in factors]
    result[name] = min(bills), float(factors[int(np.argmin(bills))])
    print(f"{name:22s} factor 1.0: {bills[3]:8,.0f}    best: {result[name][0]:8,.0f} with factor {result[name][1]}")`, done: 'Smoothing with 20% on top costs 210,000, 14,000 less than today. It needs no computer scientist. Every model must be better than <b>this</b>, not better than today.' },
    { files: 1, wait: 120, task: 'Train the model of K6 for one Monday, 15 August 2011, with everything that was known after week 88. Compare it with the column in the file. (This takes a while.)', start: IMP + R`import lightgbm as lgb
from buyer import *

t = 88
X, y, weight =                                     # all examples that were complete after week t
now = table(t)
X["family"], now["family"] = X["family"].astype("category"), now["family"].astype("category")
settings = dict(objective="poisson", num_leaves=31, learning_rate=0.05, min_child_samples=40,
                feature_fraction=0.7, bagging_fraction=0.7, bagging_freq=1, verbose=-1)
model = lgb.train(settings, lgb.Dataset(X, y, weight=weight), 250)
mine =                 
print(f"{len(X):,} examples, {X.shape[1]} columns")
print(f"forecast for all products: {mine.sum():,.0f} pieces, in the file {trees(t).sum():,.0f}, correlation {np.corrcoef(mine, trees(t))[0, 1]:.3f}")
print(pd.Series(model.feature_importance("gain"), X.columns).sort_values(ascending=False).head(4).round(0).to_string())`, check: R`
assert np.corrcoef(mine, trees(t))[0, 1] > .97, "lessons(t) gives the examples. The model says a ratio for one week: times 4 weeks, times the usual size"`, hint: '<code>lessons(t)</code>, and <code>model.predict(now) * 4 * scale(t)</code>', answer: IMP + R`import lightgbm as lgb
from buyer import *

t = 88
X, y, weight = lessons(t)                              # all examples that were complete after week t
now = table(t)
X["family"], now["family"] = X["family"].astype("category"), now["family"].astype("category")
settings = dict(objective="poisson", num_leaves=31, learning_rate=0.05, min_child_samples=40,
                feature_fraction=0.7, bagging_fraction=0.7, bagging_freq=1, verbose=-1)
model = lgb.train(settings, lgb.Dataset(X, y, weight=weight), 250)
mine = model.predict(now) * 4 * scale(t)
print(f"{len(X):,} examples, {X.shape[1]} columns")
print(f"forecast for all products: {mine.sum():,.0f} pieces, in the file {trees(t).sum():,.0f}, correlation {np.corrcoef(mine, trees(t))[0, 1]:.3f}")
print(pd.Series(model.feature_importance("gain"), X.columns).sort_values(ascending=False).head(4).round(0).to_string())`, done: 'The file <code>planned.csv</code> holds the same forecasts for eleven Mondays, each one learned only from its own past. So you do not have to wait eleven times.' },
    { files: 1, task: 'Now the trees, and the mean of trees and smoothing. Give both the same chance as the simple rules. Then compare month by month.', start: IMP + R`from buyer import *

plans = {"smoothing": smooth, "trees": trees, "mean of both": lambda t:              }
bills = {}
for name, plan in plans.items():
    tries = {k: cost(lambda t: k * plan(t), DEV).sum() for k in np.arange(0.9, 1.65, 0.1).round(1)}
    best = min(tries, key=tries.get)
    bills[name] = cost(lambda t: best * plan(t), DEV).sum(axis=1)
    print(f"{name:13s} {tries[best]:8,.0f} with factor {best}   month by month {bills[name].round(0).astype(int).tolist()}")
win = bills["smoothing"] - bills["trees"]
print("trees better in", int((win > 0).sum()), "of 7 months. Mean win", win.mean().round(0), "plus or minus",                    )`, check: R`
assert abs(bills["mean of both"].sum() - bills["trees"].sum()) < 1000 and 5 <= (win > 0).sum() <= 5, "The mean of the two forecasts, and the standard error s / root of n"`, hint: '<code>(trees(t) + smooth(t)) / 2</code>, and <code>(win.std(ddof=1) / np.sqrt(7)).round(0)</code>', answer: IMP + R`from buyer import *

plans = {"smoothing": smooth, "trees": trees, "mean of both": lambda t: (trees(t) + smooth(t)) / 2}
bills = {}
for name, plan in plans.items():
    tries = {k: cost(lambda t: k * plan(t), DEV).sum() for k in np.arange(0.9, 1.65, 0.1).round(1)}
    best = min(tries, key=tries.get)
    bills[name] = cost(lambda t: best * plan(t), DEV).sum(axis=1)
    print(f"{name:13s} {tries[best]:8,.0f} with factor {best}   month by month {bills[name].round(0).astype(int).tolist()}")
win = bills["smoothing"] - bills["trees"]
print("trees better in", int((win > 0).sum()), "of 7 months. Mean win", win.mean().round(0), "plus or minus", (win.std(ddof=1) / np.sqrt(7)).round(0))`, done: '6% better than the best simple rule, in five of seven months. The mean of both is as good as the trees alone: a difference of 100 pounds in 197,000 is nothing.' },
    { files: 1, task: 'Where does the money go? Look at large and small products, and at "too few" against "too many".', start: IMP + R`from buyer import *

size = (-window(47, 60) * price).argsort().argsort()     # rank by the sales before the first Monday
group = np.select([size < 100, size < 300], ["1 to 100", "101 to 300"], "301 to 1,000")
a, b = cost(lambda t: 1.2 * smooth(t), DEV).sum(axis=0), cost(lambda t: 1.2 * trees(t), DEV).sum(axis=0)
frame = pd.DataFrame({"smoothing": a, "trees": b}).groupby(group).sum()
frame["win"] =                  
print(frame.round(0).astype(int))

short = left = 0
stock = np.zeros(1000)
for t in DEV:
    wanted, shelf = window(t, t + 4), np.maximum(np.ceil(1.2 * trees(t)), stock)
    short += (SHORT * np.maximum(wanted - shelf, 0)).sum()
    stock = np.maximum(shelf - wanted, 0)
    left += (LEFT * stock).sum()
print(f"trees: too few {short:,.0f} pounds, too many {left:,.0f} pounds")`, check: R`
assert abs(short + left - b.sum()) < 1 and frame["win"].iloc[0] > 4000, "smoothing minus trees"`, hint: '<code>frame["smoothing"] - frame["trees"]</code>', answer: IMP + R`from buyer import *

size = (-window(47, 60) * price).argsort().argsort()     # rank by the sales before the first Monday
group = np.select([size < 100, size < 300], ["1 to 100", "101 to 300"], "301 to 1,000")
a, b = cost(lambda t: 1.2 * smooth(t), DEV).sum(axis=0), cost(lambda t: 1.2 * trees(t), DEV).sum(axis=0)
frame = pd.DataFrame({"smoothing": a, "trees": b}).groupby(group).sum()
frame["win"] = frame["smoothing"] - frame["trees"]
print(frame.round(0).astype(int))

short = left = 0
stock = np.zeros(1000)
for t in DEV:
    wanted, shelf = window(t, t + 4), np.maximum(np.ceil(1.2 * trees(t)), stock)
    short += (SHORT * np.maximum(wanted - shelf, 0)).sum()
    stock = np.maximum(shelf - wanted, 0)
    left += (LEFT * stock).sum()
print(f"trees: too few {short:,.0f} pounds, too many {left:,.0f} pounds")`, done: 'Two thirds of the win come from only 100 products. For the 700 slow ones, both plans are almost the same.' },
    { files: 1, task: 'Open the envelope: four months that nobody has touched. Take the factors that you have found before. Then draw the products by chance 2,000 times, to see how sure the win is.', start: IMP + R`from buyer import *

today = cost(lambda t: window(t - 4, t), TEST)
simple = cost(lambda t: 1.2 * smooth(t), TEST)
model = cost(lambda t: 1.2 * trees(t), TEST)
for name, bill in (("today", today), ("smoothing", simple), ("trees", model)):
    print(f"{name:10s} {bill.sum():8,.0f}   {bill.sum(axis=1).round(0).astype(int).tolist()}")

win =                                    # pounds for each product
rng = np.random.default_rng(0)
again = [win[rng.integers(0, 1000, 1000)].sum() for i in range(2000)]
print(f"win against smoothing {win.sum():,.0f}, 95% between {np.quantile(again, 0.025):,.0f} and {np.quantile(again, 0.975):,.0f}")
print(f"products with a win {(win > 0).mean():.0%}")
year = lambda a, b: (cost(a, DEV + TEST).sum() - cost(b, DEV + TEST).sum()) / 44 * 52
print(f"in a year: smoothing instead of today {year(lambda t: window(t - 4, t), lambda t: 1.2 * smooth(t)):,.0f}, trees instead of smoothing {year(lambda t: 1.2 * smooth(t), lambda t: 1.2 * trees(t)):,.0f}")`, check: R`
assert abs(win.sum() - 31773) < 300, "smoothing minus trees, added over the months (axis=0)"`, hint: '<code>(simple - model).sum(axis=0)</code>', answer: IMP + R`from buyer import *

today = cost(lambda t: window(t - 4, t), TEST)
simple = cost(lambda t: 1.2 * smooth(t), TEST)
model = cost(lambda t: 1.2 * trees(t), TEST)
for name, bill in (("today", today), ("smoothing", simple), ("trees", model)):
    print(f"{name:10s} {bill.sum():8,.0f}   {bill.sum(axis=1).round(0).astype(int).tolist()}")

win = (simple - model).sum(axis=0)                     # pounds for each product
rng = np.random.default_rng(0)
again = [win[rng.integers(0, 1000, 1000)].sum() for i in range(2000)]
print(f"win against smoothing {win.sum():,.0f}, 95% between {np.quantile(again, 0.025):,.0f} and {np.quantile(again, 0.975):,.0f}")
print(f"products with a win {(win > 0).mean():.0%}")
year = lambda a, b: (cost(a, DEV + TEST).sum() - cost(b, DEV + TEST).sum()) / 44 * 52
print(f"in a year: smoothing instead of today {year(lambda t: window(t - 4, t), lambda t: 1.2 * smooth(t)):,.0f}, trees instead of smoothing {year(lambda t: 1.2 * smooth(t), lambda t: 1.2 * trees(t)):,.0f}")`, done: '17% less than the best simple rule, in all four months. The win is larger than before, because autumn is the time in which a memory of last year is worth most.' },
    { files: 1, task: 'The rest of the bill is still 150,000 pounds. Look at the worst misses one by one. Who bought these pieces?', start: IMP + R`from buyer import *

bill = cost(lambda t: 1.2 * trees(t), TEST)
worst = [(bill[m, i], TEST[m], i) for m, i in zip(*np.unravel_index((-bill).ravel().argsort()[:8], bill.shape))]
for pounds, t, i in worst:
    large = big[(big["row"] == i) & big["week"].between(t + 1, t + 4)]
    print(f"{pounds:6,.0f} pounds  {shop.name[i]:32s} forecast {trees(t)[i]:5.0f}, sold {window(t, t + 4)[i]:5.0f}, of these {large['pieces'].sum():5.0f} in {len(large)} large lines, customers {sorted(set(large['customer']))}")

mats = [i for i in range(1000) if "Doormat" in shop.name[i]]
orders = big[big["row"].isin(mats) & (big["week"] > 88)]
print(orders.groupby("customer")["pieces"].agg(["sum", "size"]))
print(f"these doormats cost {         :,.0f} pounds, {bill[:, mats].sum() / bill.sum():.0%} of the whole bill")`, check: R`
assert len(mats) == 12 and abs(bill[:, mats].sum() - 15914) < 300, "All months, only the columns of the doormats"`, hint: '<code>bill[:, mats].sum()</code>', answer: IMP + R`from buyer import *

bill = cost(lambda t: 1.2 * trees(t), TEST)
worst = [(bill[m, i], TEST[m], i) for m, i in zip(*np.unravel_index((-bill).ravel().argsort()[:8], bill.shape))]
for pounds, t, i in worst:
    large = big[(big["row"] == i) & big["week"].between(t + 1, t + 4)]
    print(f"{pounds:6,.0f} pounds  {shop.name[i]:32s} forecast {trees(t)[i]:5.0f}, sold {window(t, t + 4)[i]:5.0f}, of these {large['pieces'].sum():5.0f} in {len(large)} large lines, customers {sorted(set(large['customer']))}")

mats = [i for i in range(1000) if "Doormat" in shop.name[i]]
orders = big[big["row"].isin(mats) & (big["week"] > 88)]
print(orders.groupby("customer")["pieces"].agg(["sum", "size"]))
print(f"these doormats cost {bill[:, mats].sum():,.0f} pounds, {bill[:, mats].sum() / bill.sum():.0%} of the whole bill")`, done: 'One customer has bought 2,900 doormats in two weeks. No model on earth can learn this from the past. But he knew it.' },
    { files: 1, task: 'What if the large customers told us their orders four weeks before? Then these pieces are ordered exactly, and the model forecasts only the rest. Try it for all large lines, and for one half of the customers.', start: IMP + R`from buyer import *

rng = np.random.default_rng(0)
base = cost(lambda t: 1.2 * trees(t), DEV + TEST).sum()

def with_calls(share):
    called = rng.random(big["customer"].max() + 1) < share
    known = np.zeros_like(W)
    lines = big[called[big["customer"]]]
    np.add.at(known, (lines["row"].to_numpy(), lines["week"].to_numpy() - 1), lines["pieces"].to_numpy())
    part = known.sum() / big["pieces"].sum()             # how much of the large orders is announced
    plan = lambda t: 1.2 * (part * rest(t) + (1 - part) * trees(t))
    return cost(plan, DEV + TEST,       ).sum()       # only the rest must be forecast

print(f"large lines in 44 weeks: {(big['week'] > 60).sum()}, {(big['week'] > 60).sum() / 44:.0f} a week")
full = base - with_calls(1.0)
half = np.mean([base - with_calls(0.5) for i in range(5)])
print(f"nobody calls: {base:,.0f} pounds.  All call: {full:,.0f} less, in a year {full / 44 * 52:,.0f}")
print(f"one half calls: {half:,.0f} less, in a year {half / 44 * 52:,.0f}")`, check: R`
assert 70000 < full < 85000 and half < full, "What was announced is not demand that you must forecast"`, hint: '<code>W - known</code>', answer: IMP + R`from buyer import *

rng = np.random.default_rng(0)
base = cost(lambda t: 1.2 * trees(t), DEV + TEST).sum()

def with_calls(share):
    called = rng.random(big["customer"].max() + 1) < share
    known = np.zeros_like(W)
    lines = big[called[big["customer"]]]
    np.add.at(known, (lines["row"].to_numpy(), lines["week"].to_numpy() - 1), lines["pieces"].to_numpy())
    part = known.sum() / big["pieces"].sum()             # how much of the large orders is announced
    plan = lambda t: 1.2 * (part * rest(t) + (1 - part) * trees(t))
    return cost(plan, DEV + TEST, W - known).sum()       # only the rest must be forecast

print(f"large lines in 44 weeks: {(big['week'] > 60).sum()}, {(big['week'] > 60).sum() / 44:.0f} a week")
full = base - with_calls(1.0)
half = np.mean([base - with_calls(0.5) for i in range(5)])
print(f"nobody calls: {base:,.0f} pounds.  All call: {full:,.0f} less, in a year {full / 44 * 52:,.0f}")
print(f"one half calls: {half:,.0f} less, in a year {half / 44 * 52:,.0f}")`, done: 'A telephone saves as much as all the machine learning. (Large customers pay a lower price, so a missing piece costs less there. If you count with the prices that they really paid, about 52,000 a year are left.)' },
    { files: 1, task: 'The chart for the page. Three steps, in pounds a year: today, a better rule, the model, the calls. Give it a title that says the message.', start: IMP + R`import matplotlib.pyplot as plt
from buyer import *

months = DEV + TEST
known = np.zeros_like(W)
np.add.at(known, (big["row"].to_numpy(), big["week"].to_numpy() - 1), big["pieces"].to_numpy())
year = 52 / 44 / 1000
bars = {"today": cost(lambda t: window(t - 4, t), months).sum() * year,
        "smoothing + 20%": cost(lambda t: 1.2 * smooth(t), months).sum() * year,
        "our own model": cost(lambda t: 1.2 * trees(t), months).sum() * year,
        "model and calls": cost(lambda t: 1.2 * rest(t), months, W - known).sum() * year}
fig, ax = plt.subplots(figsize=(7, 3.6))
ax.barh(list(bars)[::-1], list(bars.values())[::-1], color=["#0a7550", "#0a7550", "#0a7550", "#a8a8a8"])
for y, v in enumerate(list(bars.values())[::-1]):
    ax.text(v + 6, y, f"{v:.0f}", va="center")
ax.set_xlabel("thousand pounds a year, 1,000 products")
ax.set_title(                    , loc="left")
ax.spines[["top", "right"]].set_visible(False)
ax.set_xlim(0, 580)
plt.tight_layout()
plt.show()
print({k: round(float(v)) for k, v in bars.items()})`, check: R`
assert len(ax.get_title(loc="left")) > 15 and bars["today"] > bars["smoothing + 20%"] > bars["our own model"] > bars["model and calls"], "Write a title that says what the reader should see"`, hint: 'A sentence with a message, for example <code>"Better forecasts save as much as a few telephone calls"</code>', answer: IMP + R`import matplotlib.pyplot as plt
from buyer import *

months = DEV + TEST
known = np.zeros_like(W)
np.add.at(known, (big["row"].to_numpy(), big["week"].to_numpy() - 1), big["pieces"].to_numpy())
year = 52 / 44 / 1000
bars = {"today": cost(lambda t: window(t - 4, t), months).sum() * year,
        "smoothing + 20%": cost(lambda t: 1.2 * smooth(t), months).sum() * year,
        "our own model": cost(lambda t: 1.2 * trees(t), months).sum() * year,
        "model and calls": cost(lambda t: 1.2 * rest(t), months, W - known).sum() * year}
fig, ax = plt.subplots(figsize=(7, 3.6))
ax.barh(list(bars)[::-1], list(bars.values())[::-1], color=["#0a7550", "#0a7550", "#0a7550", "#a8a8a8"])
for y, v in enumerate(list(bars.values())[::-1]):
    ax.text(v + 6, y, f"{v:.0f}", va="center")
ax.set_xlabel("thousand pounds a year, 1,000 products")
ax.set_title("Better forecasts save as much as a few telephone calls", loc="left")
ax.spines[["top", "right"]].set_visible(False)
ax.set_xlim(0, 580)
plt.tight_layout()
plt.show()
print({k: round(float(v)) for k, v in bars.items()})`, done: 'Four bars, one message. The bars begin at zero, and the unit is money, not percent of an error that nobody knows.' }],
  handoff: ['home', 'You have finished stage 5. You can forecast thousands of things, you know when a simple rule is enough, when a pattern is only luck, and when a comparison says nothing about a cause. Take the exam of this stage on the path. Stage 6 asks the next question: if every forecast is wrong, how do you decide well? With queues, simulation, and plans that survive bad luck.'],
  figs: {
    shelf(b) { figure(b, 'How many gliders on the shelf?', '24 months of one real product, from the quietest to the strongest. Price 0.29 pounds.'); const { W, names } = SHOP(), i = names.indexOf('World War 2 Gliders Asstd Designs'), M = Array.from({ length: 24 }, (_, k) => sum(W[i].slice(4 * k, 4 * k + 4))).sort((a, b) => a - b), C = s => mean(M.map(y => .29 * (y > s ? .4 * (y - s) : .1 * (s - y)))); let s = 3800; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 290, w => { const F = frame(w, 290, [0, 24, [], ''], [0, 8500, [0, 2000, 4000, 6000, 8000], 'pieces'], 44), bw = (F.X(1) - F.X(0)) * .72; return F.grid + M.map((y, k) => `<rect x="${F.X(k + .5) - bw / 2}" y="${F.Y(y)}" width="${bw}" height="${F.Y(0) - F.Y(y)}" fill="var(--${y > s ? 'hot' : 'teal'})"/>`).join('') + `<path d="M${F.X(0)} ${F.Y(s)}H${F.X(24)}" stroke="var(--ink)" stroke-width="2.5"/>`; }, 'Sorted bars of 24 months and a line for the shelf', true), go = () => { draw(); const n = M.filter(y => y <= s).length; say.innerHTML = `${fmt(s)} pieces on the shelf are enough in ${n} of 24 months (${pc(n / 24)}). Mean cost: <b>${fmt(C(s), 0)} pounds</b> a month. ${C(s) < C(5546) * 1.02 ? '<b>This is about the cheapest shelf.</b>' : s < 5546 ? 'Too often empty.' : 'Too much waits for the next month.'}`; }; b.append(legend([['The shelf is enough', 'var(--teal)'], ['The shelf is empty too early', 'var(--hot)']]), say); controls(b, range('Pieces on the shelf', { min: 1000, max: 8400, step: 100, value: s, show: v => fmt(v) }, v => { s = v; go(); })); go(); },
    board(b) { figure(b, 'Your choice', 'The bill of the seven months for each factor. Choose a plan and a factor, and write it down.'); const { cost } = SHOP(), K = Array.from({ length: 11 }, (_, i) => (8 + i) / 10), CV = {}, curve = k => CV[k] ??= K.map(f => sum(cost(k, f, DEVW))); let k = 'smooth', f = 1, mine = Save.get('p5.choice', null); const say = el('<p class="say" role="status"></p>'), draw = plot(b, 300, w => { const F = frame(w, 300, [.8, 1.8, [.8, 1, 1.2, 1.4, 1.6, 1.8], 'factor', v => fmt(v, 1)], [180, 280, [180, 200, 220, 240, 260, 280], 'thousand pounds'], 40), L = (q, c, on) => { const d = curve(q).map((v, i) => [F.X(K[i]), Math.max(F.Y(280), F.Y(v / 1000))]); return `<path d="M${d.map(p => p.join(' ')).join('L')}" fill="none" stroke="var(--${c})" stroke-width="${on ? 4 : 2}" opacity="${on ? 1 : .4}"/>`; }; return F.grid + (k !== 'today' ? L('today', 'soft') : '') + (k !== 'smooth' ? L('smooth', 'teal') : '') + L(k, 'hot', 1) + `<circle cx="${F.X(f)}" cy="${Math.max(F.Y(280), F.Y(sum(cost(k, f, DEVW)) / 1000))}" r="8" fill="var(--hot)"/>`; }, 'Curves of the bill against the factor', true), env = el('<div class="say" role="status"></div>'), bt = el('<button type="button" class="go">Write it down and open the envelope</button>'), show = () => { if (!mine) { env.innerHTML = ''; bt.hidden = false; return; } bt.hidden = true; const [q, g] = mine, a = cost(q, g, TESTW), s = cost('smooth', 1.2, TESTW), t = cost('today', 1, TESTW), d = sum(s) - sum(a); env.innerHTML = `<p><b>Your envelope.</b> You wrote: ${RULE[q]} × ${fmt(g, 1)}. Four months of autumn: <b>${fmt(sum(a))} pounds</b>. Smoothing × 1.2: ${fmt(sum(s))}. Today's rule: ${fmt(sum(t))}.</p><p>${Math.abs(d) < 500 ? 'This is the best simple rule itself. An honest choice, and 10% better than today.' : d > 0 ? `You save ${fmt(d)} pounds against the best simple rule. It wins in ${a.filter((v, i) => v < s[i]).length} of 4 months.` : `This is ${fmt(-d)} pounds more than the best simple rule. That happens, and now you know it before the money is spent.`} The envelope is open. It cannot be closed again.</p>`; }, go = () => { draw(); const v = sum(cost(k, f, DEVW)); say.innerHTML = `${RULE[k]} × ${fmt(f, 1)}: <b>${fmt(v)} pounds</b> in seven months. Best factor for this plan: ${fmt(K[curve(k).indexOf(Math.min(...curve(k)))], 1)}.`; }; bt.onclick = () => { mine = [k, f]; Save.set('p5.choice', mine); show(); }; b.append(legend([['Your plan', 'var(--hot)'], ['Smoothing', 'var(--teal)'], ['Today', 'var(--soft)']]), say); controls(b, seg('Plan', Object.entries(RULE).map(([i, t]) => [i, t]), k, v => { k = v; go(); }), range('Factor', { min: 8, max: 18, value: 10, show: v => fmt(v / 10, 1) }, v => { f = v / 10; go(); })); const row = el('<div class="row"></div>'); row.append(bt); b.append(row, env); go(); show(); },
    months(b) { figure(b, 'Eleven orders', 'The bill in thousand pounds for each order. Right of the line: the envelope.'); const { cost } = SHOP(), T = [...DEVW, ...TESTW], S = { today: [...cost('today', 1, DEVW), ...cost('today', 1, TESTW)], smooth: [...cost('smooth', 1.2, DEVW), ...cost('smooth', 1.2, TESTW)] }, M = [...cost('trees', 1.2, DEVW), ...cost('trees', 1.2, TESTW)]; let k = 'smooth'; const say = el('<p class="say" role="status"></p>'), lg = el('<div></div>'), draw = plot(b, 300, w => { const F = frame(w, 300, [0, 11, [], ''], [0, 80, [0, 20, 40, 60, 80], 'thousand pounds'], 34), g = F.X(1) - F.X(0), bw = g * .37, B = (v, i, d, c) => `<rect x="${F.X(i + .5) + d}" y="${F.Y(v / 1000)}" width="${bw}" height="${F.Y(0) - F.Y(v / 1000)}" rx="2" fill="var(--${c})"/>`; return F.grid + `<path d="M${F.X(7)} ${F.Y(80)}V${F.Y(0)}" stroke="var(--ink)" stroke-dasharray="6 5"/>` + T.map((t, i) => B(S[k][i], i, -bw - 1, k === 'today' ? 'soft' : 'teal') + B(M[i], i, 1, 'hot') + (w > 560 || i % 2 === 0 ? `<text x="${F.X(i + .5)}" y="${F.Y(0) + 18}" text-anchor="middle">${DATE(t)}</text>` : '')).join(''); }, 'Pairs of bars for eleven orders', true), go = () => { draw(); lg.replaceChildren(legend([[k === 'today' ? 'Today: last 4 weeks' : 'Smoothing × 1.2', `var(--${k === 'today' ? 'soft' : 'teal'})`], ['Trees × 1.2', 'var(--hot)']])); const d = S[k].map((v, i) => v - M[i]); say.innerHTML = `The trees win ${d.filter(v => v > 0).length} of 11 times. First seven orders: <b>${fmt(sum(d.slice(0, 7)))} pounds</b> saved. Envelope: <b>${fmt(sum(d.slice(7)))} pounds</b>. The largest win is the order of 12 September.`; }; b.append(lg, say); controls(b, seg('Compare with', [['smooth', 'Smoothing'], ['today', 'Today']], k, v => { k = v; go(); })); go(); },
    calls(b) { figure(b, 'What is a telephone call worth?', 'Saving in a year, if a part of the large orders is announced four weeks before.'); let p = 50, d = 3; const say = el('<p class="say" role="status"></p>'), PAID = 329, draw = plot(b, 190, w => { const L = w < 480 ? 0 : 170, m = 110, X = v => L + v / m * (w - L - 46), V = [['As counted by the judge', 92.9 * p / 100, 'teal'], ['With the prices they paid', 52.2 * p / 100, 'navy'], ['And minus the discount', 52.2 * p / 100 - PAID * p / 100 * d / 100, 'hot']]; return V.map(([t, v, c], i) => { const y = 6 + i * 60, u = Math.max(0, v); return (L ? `<text x="0" y="${y + 25}">${t}</text>` : `<text x="0" y="${y + 9}">${t}</text>`) + `<rect x="${L}" y="${y + (L ? 4 : 16)}" width="${Math.max(1, X(u) - L)}" height="${L ? 34 : 24}" rx="4" fill="var(--${c})"/><text x="${X(u) + 7}" y="${y + (L ? 26 : 33)}" font-weight="700">${fmt(v, 0)}</text>`; }).join(''); }, 'Three bars for the saving in thousand pounds', true), go = () => { draw(); const v = 52.2 * p / 100 - PAID * p / 100 * d / 100; say.innerHTML = `Thousand pounds a year. ${p}% of the large orders are announced, for a discount of ${d}%. Carefully counted, about <b>${fmt(v * 1000)} pounds</b> are left. ${v <= 0 ? 'The discount eats everything.' : d === 0 ? 'Perhaps "your goods are surely there" is enough, without any discount.' : ''}`; }; b.append(say); controls(b, range('Announced', { min: 0, max: 100, step: 5, value: p, show: v => v + '%' }, v => { p = v; go(); }), range('Discount', { min: 0, max: 15, value: d, show: v => v + '%' }, v => { d = v; go(); })); go(); },
    talk(b) { figure(b, 'Five sentences', 'Ms. Green speaks. What do you say?'); let i = 0; const host = el('<div class="talk"></div>'), T5 = [
      ['I have done this for eleven years. And now a computer knows it better?', [['For the 700 slow products, about as well as anybody. For the doormats, not at all. I need you for the second kind.', 1, 'True, exact, and with respect. You did not say that she was wrong, and you did not hide that something will change.'], ['The model is 26% cheaper than your rule.', 0, 'Correct. And now she will look for the first mistake of the model, and she will find it.'], ['It is only a tool.', 0, 'She has heard this sentence before. It means nothing.']]],
      ['Your factor of 1.2 means that we order too much. Mr. Hall complains about the full warehouse!', [['Yes, on purpose. A missing piece costs us four times as much as a piece that waits. If the warehouse is really full, tell me what a shelf costs, and the factor goes down.', 1, 'You explain the reason, and you show which number would change your mind.'], ['The computer has calculated it.', 0, 'The computer has only used our 40% and 10%. If they are wrong, the factor is wrong.'], ['Then we take 1.0.', 0, 'This costs 10,000 pounds in seven months. A friendly answer, but not a good one.']]],
      ['Last March, your model would have ordered 400 umbrellas too many. I have checked it.', [['You are right. It makes such mistakes every month, and so does every rule. May I put it on our list? Then we see together how often it happens.', 1, 'One example is no proof, but it is welcome. And she has begun to use the judge.'], ['That is only one product.', 0, 'True, but it sounds like "go away".'], ['Impossible.', 0, 'It is possible, and she has the paper in her hand.']]],
      ['And if the thing is broken on a Monday morning?', [['Then smoothing takes over, in the same file. It costs us about 4,000 pounds more in that month, and nobody waits.', 1, 'A plan for the bad day, with a price.'], ['It will not break.', 0, 'It will. Files are late, columns change their names.'], ['Then call me.', 0, 'And if you are on holiday?']]],
      ['Call the customers? They will think that we do not have our shop under control.', [['Let us ask only five, and offer them something: their goods are surely there, even in October. If they do not like it, we stop.', 1, 'A small test, a real advantage for the other side, and a way back.'], ['It saves 93,000 pounds.', 0, 'Only if all of them join. And she was talking about the customers, not about the money.'], ['Other companies do it, too.', 0, 'This is no reason for her customers.']]]];
      const ORDER = [[1, 0, 2], [0, 2, 1], [2, 1, 0], [1, 2, 0], [0, 1, 2]];
      const show = () => { const [q, A] = T5[i], o = ORDER[i]; host.innerHTML = `<p class="soft">${i + 1} of 5</p><blockquote>“${q}”</blockquote><div class="opts">${o.map(k => `<button type="button" data-k="${k}">${A[k][0]}</button>`).join('')}</div><p class="say" role="status"></p>`; const say = $('.say', host); host.onclick = e => { const x = e.target.closest('[data-k]'); if (x) { const [, ok, why] = A[x.dataset.k]; $$('[data-k]', host).forEach(y => y.classList.toggle('hit', y === x && !!ok)); say.innerHTML = `${ok ? tick(true) + '<b>Good.</b>' : '<b class="warn">Hm.</b>'} ${why}`; if (ok && !$('.go', host)) host.append(el(`<div class="row"><button type="button" class="go">${i < 4 ? 'Next sentence' : 'Start again'}</button></div>`)); } else if (e.target.closest('.go')) { i = (i + 1) % 5; show(); $('.opts button', host).focus({ preventScroll: true }); } }; }; b.append(host); show(); },
    paper(b) { paperBox(b, 'p5', 350, 'My answer in two sentences…'); },
    rubric(b) { rubricBox(b, 'p5', ['The first two sentences say how to order from next Monday on.', 'Three steps, each with its saving in pounds a year: about 43,500, about 52,000, and the calls as a range.', 'The savings of the steps are not added to a promise. The calls are called an estimate that depends on the customers.', 'It says how the numbers were checked: the same judge for all, and four months that nobody had touched.', 'Ms. Green is on the page, with a role that is better than before.', 'The offer of 60,000 pounds gets a clear answer, and a fair test.', 'It says what happens on a Monday when the model fails.', 'It names what is not known: one autumn only, empty shelves, the 40% and 10%.', 'There is no WAPE, no "Poisson" and no "AI" on the page, except in the name of the offer.', 'It ends with one decision and one date.']); } } }; }
