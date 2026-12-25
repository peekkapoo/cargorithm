/* K8: causal inference. A real experiment with 64,000 customers (mails.txt, source `hil`), a clothing shop in the USA, 2008; orange juice in 58 stores (juice.csv, source `dff`); cholera in south London 1849 and 1854 (source `snw`). Other examples are invented. */
{ const R = String.raw, { sum, mean } = Stat, IMP = 'import numpy as np\nimport pandas as pd\n', root = Math.sqrt,
  plain = (x, d = 0) => fmt(x, d).replace(/,/g, '').replace('−', '-'), pc = (x, d = 0) => fmt(x * 100, d) + '%',
  tab = (h, rows) => `<div class="scroll"><table>${h.some(Boolean) ? `<thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead>` : ''}<tbody>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,
  code = s => `<pre class="ex"><code>${s}</code></pre>`,
  mat = M => `\\begin{pmatrix}${M.map(r => r.map(x => plain(x, Number.isInteger(x) ? 0 : 2)).join('&')).join('\\\\')}\\end{pmatrix}`,
  vec = v => mat(v.map(x => [x])),
  /* eigenvalues of a 2 × 2 table, the larger one first */
  eig2 = ([[a, b], [c, d]]) => { const t = (a + d) / 2, q = root(Math.max(0, t * t - (a * d - b * c))); return [t + q, t - q]; },
  dotp = (a, b) => sum(a.map((x, i) => x * b[i])), norm = a => root(dotp(a, a)),  gauss = r => { const u = r.int(1, 99999) / 1e5, v = r.int(0, 99999) / 1e5; return root(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); },
  /* effect of the mail in points (visits) and dollars, with half of the 95% interval: rows = what they bought before, columns = mail about men's, women's clothes */
  MAIL = { visit: [['men', [6.9, 1.0], [1.1, .9]], ['women', [7.1, .95], [7.4, .95]], ['both', [13.4, 2.5], [7.1, 2.5]]], spend: [['men', [.68, .44], [.28, .40]], ['women', [.62, .35], [.63, .34]], ['both', [1.83, 1.33], [.16, .98]]] },
  MONTHS = [[1.03, 0.86, 8.5, 2.0], [0.8, 1.06, 8.7, 2.1], [1.4, 1.17, 8.3, 2.3], [0.51, 0.62, 8.3, 2.4], [0.64, 0.8, 5.8, 2.5], [0.31, 1.05, 8.4, 2.4], [1.32, 1.09, 5.7, 2.5], [-0.63, 1.26, 6.4, 2.6], [0.84, 0.68, 8.3, 1.8], [1.0, 0.82, 7.2, 1.7], [0.05, 0.53, 5.6, 2.6], [1.11, 1.64, 8.7, 3.2]],
  /* the careless manager: share of visits without and with a mail for months 1 … 12, number of customers */
  BOSS = [[1, .137, .226, 585, 2434], [2, .130, .229, 692, 1873], [3, .115, .217, 660, 1314], [4, .108, .191, 687, 991], [5, .094, .161, 742, 757], [6, .089, .192, 836, 692], [7, .101, .165, 860, 474], [8, .088, .193, 820, 358], [9, .063, .155, 1662, 489], [10, .070, .171, 2121, 398], [11, .088, .145, 1053, 117], [12, .076, .186, 727, 43]];
Lessons.k8 = { code: 'K8', title: 'Causal inference', cpim: null,
  lead: 'In weeks with an advertisement, orange juice sells four times as much. So does the advertisement multiply the sales by four? No. All data work so far has asked "what will happen?". This lesson asks a harder question: "what happens if I change something?" You will meet a coin that knows more than a computer, a manager who fools himself, and a doctor in London who found a killer with one table.',
  strands: ['data', 'math', 'sc'],
  days: [
    ['Two worlds', ['four', 'worlds', 'select', 'drill1'], 65, 'You will know what an effect is, why nobody can see it, and what every simple comparison really measures.'],
    ['Let a coin decide', ['coin', 'mails', 'trust', 'drill2'], 65, 'You will prove why chance beats knowledge, and analyse a real experiment with 64,000 customers.'],
    ['For whom does it work?', ['whom', 'uplift', 'winner', 'drill3'], 65, 'You will send the right mail to the right people, and not fall in love with a lucky group.'],
    ['When there was no coin', ['same', 'three', 'missing', 'drill4'], 70, 'You will repair a bad comparison in three ways, and know what no method can repair.'],
    ['Draw arrows first', ['cause', 'between', 'result', 'drill5'], 60, 'You will know which columns belong into a comparison, and which ones destroy it.'],
    ['Before and after, here and there', ['water', 'twice', 'parallel', 'drill6'], 65, 'You will use two differences to find an effect, as John Snow did, and test if you may.'],
    ['Back to the juice', ['juice', 'talk', 'report', 'drill7'], 65, 'You will find out what the advertisement did, and what 16 weeks cannot tell you.']],
  sections: [
    { id: 'four', lens: 'sc', title: 'Four times as much', html: R`
<p>You know the orange juice from K1: eleven brands, 16 weeks, 58 stores in Chicago. {{dff}} Sometimes a brand has an advertisement in the newspaper. Compare:</p>
${tab(['Weeks', 'Number', 'Typical cartons', 'Mean price'], [['without an ad', 144, '3,261', '&#36;2.90'], ['with an ad', 32, '<b>13,251</b>', '&#36;2.43']])}
<p>Four times as much! The agency that makes the ads sends you this table, with a bill.</p>
<p>But look at the last column. In weeks with an ad, the juice is also <b>cheaper</b>. Nobody pays for an ad that says "our juice costs the same as always". So what have the customers reacted to: the ad, or the price? And who chooses the weeks? A manager, who knows when people buy much.</p>
<p>All models of this stage would use the column "ad" with pleasure. It is a wonderful column to <b>forecast</b> sales. But the question "should we pay for more ads?" is another one. A thermometer forecasts ice cream sales very well. If you hold a match under it, you do not sell more ice cream.</p>
<div data-ask="0"></div>` },
    { id: 'worlds', lens: 'math', title: 'The world that you do not see', html: R`
<p>What is an effect? Take one customer, Mrs. Miller. We send her an e-mail, and she buys for 40 dollars. What did the mail do? To know it, you need a second world, in which everything is the same, but there is <b>no</b> mail. Perhaps she buys for 40 dollars there, too.</p>
<p>So give each customer two numbers: $Y_1$, what she buys with a mail, and $Y_0$, what she buys without one. These are the [[potential outcomes::The two results of one person or store: one with the action, one without it. Only one of them can ever be seen]]. The effect for her is $Y_1 - Y_0$. The problem: you see only <b>one</b> of the two numbers. Always. The other world is gone, for ever.</p>
<p>Look at the eight customers. First you see only half of the table, as in real life. Write down your estimate of the effect. Then open both worlds.</p>
<div data-fig="worlds"></div>
<p>Donald Rubin made this simple picture the basis of a whole science in 1974. {{rbn}} It is a table in which half of the cells are missing, and no computer can fill them for a single person.</p>
<p>But we can ask for less: the <b>mean</b> effect of many people, $\tau = E[Y_1 - Y_0]$. This is called the [[average treatment effect::The mean of all single effects: how much would change if everybody got the action, compared with nobody]]. For a mean, it may be enough to compare <b>different</b> people. If they are the right ones.</p>
<div data-ask="1"></div>` },
    { id: 'select', lens: 'math', title: 'What a comparison measures', html: R`
<p>We compare people with a mail ($T = 1$) and people without one ($T = 0$). What we see is $E[Y_1 \mid T=1] - E[Y_0 \mid T=0]$. Now a trick with zero: subtract and add the same thing, $E[Y_0 \mid T = 1]$. This is what the people with a mail would have bought <b>without</b> it:</p>
$$\underbrace{E[Y_1 \mid T{=}1] - E[Y_0 \mid T{=}0]}_{\text{what you see}} = \underbrace{E[Y_1 - Y_0 \mid T{=}1]}_{\text{effect}} + \underbrace{E[Y_0 \mid T{=}1] - E[Y_0 \mid T{=}0]}_{\text{selection}}$$
<p>The second part is the [[selection bias::The difference between the two groups that would be there even without the action]]. It asks: were these people different <b>anyway</b>?</p>
<p>Put numbers in. Customers with a mail bought for 50 dollars, the others for 20. You see 30. Suppose that somebody could look into the other world, and there the first group would have bought for 42 without any mail. Then the effect is $50 - 42 = 8$, and the selection is $42 - 20 = 22$. Together 30, as it must be. Nearly three quarters of what you saw was there before the first mail was written.</p>
<p>If the manager writes to his best customers, the selection is large and positive. If a shop gives discounts only to customers who are about to leave, it is negative, and a good discount looks harmful. More data do not help! With a million customers, you know the sum of both parts very exactly. And it is still the wrong number.</p>
<p class="key">Seen = effect + selection. No formula can separate the two. You need to know how the groups were made.</p>
<div data-run="0"></div>
<div data-ask="2"></div>` },
    { id: 'drill1', lens: 'math', title: 'Practice: two worlds', html: '<div data-drills="0-4"></div>' },
    { id: 'coin', lens: 'math', title: 'The most honest manager', html: R`
<p>How do you make the selection zero? You would have to choose two groups that are equal in <b>everything</b>: age, money, mood, and a thousand things that you have never measured. Impossible for a human being. For a coin, it is easy.</p>
<p>If a coin decides about $T$, then $T$ has nothing to do with $Y_0$. The coin does not know who is rich. So the mean of $Y_0$ is the same in both groups:</p>
$$E[Y_0 \mid T = 1] = E[Y_0 \mid T = 0] = E[Y_0] \quad\Rightarrow\quad \text{selection} = 0 \qquad \blacksquare$$
<p>This is all. Nothing about the customers was used, and that is the beauty of it. An experiment with a coin is called a [[randomized experiment::Chance decides who gets the action. So the groups differ only by chance, and by the action]], in companies often an "A/B test".</p>
<p>"Equal" means equal <b>on average</b>. A real coin makes small differences. How small? They shrink with $\frac{1}{\sqrt n}$ (T10), and the standard error tells you their size:</p>
<div data-fig="luck"></div>
<div data-ask="3"></div>` },
    { id: 'mails', lens: 'data', title: '64,000 customers and a coin', html: R`
<p>In 2008, Kevin Hillstrom gave a real experiment to everybody who wanted it. {{hil}} A clothing shop took 64,000 customers. Chance divided them into three groups: a mail about men's clothes, a mail about women's clothes, no mail. For two weeks, the shop counted.</p>
${tab(['', 'No mail', "Men's mail", "Women's mail"], [['Customers', '21,306', '21,307', '21,387'], ['Came to the website', '10.6%', '<b>18.3%</b>', '15.1%'], ['Bought something', '0.57%', '1.25%', '0.88%'], ['Dollars per customer', '0.65', '<b>1.42</b>', '1.08']])}
<p>Now the difference <b>is</b> the effect. The men's mail brings 7.7 more visitors for 100 mails (95% interval from 7.0 to 8.3), and 0.77 dollars per mail (from 0.49 to 1.05).</p>
<p>See how much more uncertain the money is. Only one customer in a hundred buys, but then for 116 dollars on average. The standard deviation is 23 times as large as the effect. For visits, 42,613 customers are plenty. To find an effect of 10 cents in the money, you would need more than 300,000 customers in <b>each</b> group (T11: $16\sigma^2/\delta^2$).</p>
<div data-run="1"></div>
<div data-ask="4"></div>` },
    { id: 'trust', lens: 'data', title: 'Trust the coin, but look', html: R`
<p>Real experiments go wrong in quiet ways. A program sends the mail first to old customers, and stops when the day is over. So do two checks before you look at any result.</p>
<p><b>Is the size right?</b> A third of 64,000 is 21,333. We have 21,306, 21,307 and 21,387. Fine. If one group had 20,500, something would be broken: the coin does not do this (T4).</p>
<p><b>Were they equal before?</b> Compare columns that were known <b>before</b> the mail. The mail cannot have changed them.</p>
<div data-run="2"></div>
<p>A third trap comes later. Not everybody opens the mail. Then somebody has the idea: "Let us compare those who <b>opened</b> it with those without a mail!" Do not do this. The coin has decided who <b>gets</b> a mail. Who opens it is decided by the customer, and the curious ones are different people. The selection is back.</p>
<p>The clean way: compare everybody who got it with everybody who did not. If only 40% opened it, and the effect per mail is 7.7 points, then it is $\frac{7.7}{0.4} = 19$ points for each person who opened it, provided that an unopened mail does nothing.</p>
<div data-ask="5"></div>` },
    { id: 'drill2', lens: 'data', title: 'Practice: read an experiment', html: '<div data-drills="5-9"></div>' },
    { id: 'whom', lens: 'data', title: 'Not the same for everybody', html: R`
<p>7.7 points is a mean. Behind it, there can be people who love the mail and people who hate it. Because the coin works in each part of the customers, you can do the same comparison <b>inside</b> each group. Divide them by what they bought in the year before:</p>
<div data-fig="mails"></div>
<p>Look at the women's mail. To customers who had bought women's clothes, it brings 7.4 points. To those who had bought only men's clothes, 1.1. The difference is 6.3 points with a standard error of 0.66. This is no luck.</p>
<p>The men's mail works for <b>all</b> of them. Nobody expected this. So the rule "women's mail for buyers of women's clothes, men's mail for the others" is not better than the simple rule "men's mail for everybody" (7.4 against 7.1 points: no clear difference). An experiment answers also the questions that you were too sure to ask.</p>
<div data-ask="6"></div>` },
    { id: 'uplift', lens: 'sc', title: 'The best customers are the wrong ones', html: R`
<p>In K7 you found the regulars, 94% of whom come back. A classic plan: write to those with the highest probability to buy! In this experiment, customers from the country visit the website most, 15.4% without any mail. In the city it is 9.7%.</p>
${tab(['Lives in', 'Visits without a mail', 'Visits with a mail', 'Effect'], [['country', '<b>15.4%</b>', '22.7%', '7.3 points'], ['suburb', '9.9%', '17.3%', '7.4 points'], ['city', '9.7%', '17.6%', '<b>8.0 points</b>']])}
<p>The mail does not bring more to the best visitors. They come anyway. The right question is never "who will buy?", but <b>"whom does the mail change?"</b> This is called [[uplift::The effect of an action on one person or one group: probability with it minus probability without it]].</p>
<p>Think of four kinds of people: those who buy only with a mail, those who buy anyway, those who never buy, and those who are annoyed by mails and leave. Only the first kind is worth the stamp. A model that forecasts buyers finds the first two kinds and cannot tell them apart. You need a coin for this.</p>
<p>And the rule for the money: send it if effect × profit &gt; cost. With 0.77 dollars more sales, 40% margin (our assumption) and 5 cents for a mail, it is $0.77 \cdot 0.4 - 0.05 = 0.26$ dollars per mail.</p>
<div data-ask="7"></div>` },
    { id: 'winner', lens: 'data', title: 'The golden group', html: R`
<p>Now an analyst becomes ambitious. He divides the customers by the month of their last order, looks at the money, and finds: "Customers with their last order three months ago bring 1.40 dollars per mail, almost twice as much as the mean! Let us write only to them."</p>
<div data-fig="months"></div>
<p>Look at the intervals. Ten of the twelve contain the mean of 0.77, and all are wide. With 12 groups, the best one is always far above the mean, even if all are equal. Test it: search for the best month in one half of the customers, and look at the <b>same</b> month in the other half.</p>
<div data-run="3"></div>
<p>1.94 dollars where it was found, 0.51 where it was checked. It is the luck of the winner, again. So the rule: write down <b>before</b> the experiment which groups you want to compare, two or three with a good reason. "Men's and women's clothes" was such a reason. Everything else is an idea for the next experiment (T11, "The garden of small decisions").</p>
<div data-ask="8"></div>` },
    { id: 'drill3', lens: 'sc', title: 'Practice: for whom?', html: '<div data-drills="10-14"></div>' },
    { id: 'same', lens: 'data', title: 'Compare only equals', html: R`
<p>Most data come from a world without a coin. What then? To learn it, we need a case in which we <b>know</b> the truth. So let us spoil our experiment. From the 42,613 customers, we keep 21,385, but not by chance. We keep them as if a manager had sent the mails: mostly to people with a recent order, to the country, and to old customers.</p>
<p>Now compare. With a mail 20.4% visit, without one 9.0%. The effect seems to be <b>11.4 points</b>. We know that it is 7.7. The people with a mail had ordered 3.9 months ago on average, the others 7.4. Of course they visit more often, also without a mail!</p>
<p>The idea of the repair is simple: <b>compare only equals.</b> Take all customers whose last order was one month ago, and compare inside this layer. Then those of month 2, and so on:</p>
<div data-fig="manager"></div>
<p>Then take the mean of the twelve effects, weighted with the number of customers. This is called [[stratification::Divide people into layers that are equal in a confounder, compare inside each layer, and take the weighted mean]]. The result: 9.0 points. If the layers are also equal in area and in "new or old", 8.0. Nearly the truth.</p>
<div data-run="4"></div>
<div data-ask="9"></div>` },
    { id: 'three', lens: 'math', title: 'Three ways, one idea', html: R`
<p>With ten columns, you get millions of layers, and most are empty. Two other ways do the same with less data.</p>
<p><b>Regression.</b> Put the disturbing columns into the model, and read the coefficient of the mail: "all else equal" (K1). It is quick, but it believes that the form is right.</p>
<p><b>Weights.</b> For each customer, estimate the chance $p$ of a mail for people like him, the [[propensity score::The probability that a person gets the action, calculated from what was known before]]. If somebody had only a chance of 20% and still got a mail, he is rare. He must speak for five people like him. So give him the weight $\frac1{0.2} = 5$:</p>
$$\text{weight} = \frac{1}{p} \ \text{ with a mail}, \qquad \frac{1}{1-p} \ \text{ without one}$$
<p>Why is this right? Of 100 people of this kind, 20 got a mail. Each with the weight 5, they count as 100. The 80 others with the weight 1.25 also count as 100. Now both sides have the same people, as if a coin had chosen.</p>
<div data-run="5"></div>
<p>All three ways need one more thing: for each kind of person, there must be some <b>with</b> and some <b>without</b> a mail. If the manager writes to <b>all</b> customers of month 1, then nobody is left to compare. The smallest chance here was 3%, so one customer stands for 32. That is shaky. If this one customer has a good day, your result moves.</p>
<div data-ask="10"></div>` },
    { id: 'missing', lens: 'sc', title: 'What no method can repair', html: R`
<p>We came from 11.4 to 7.7 because we knew <b>which three columns</b> the manager had used. A real manager also uses the telephone call of yesterday and his feeling. These are not in your table. Then all three methods give a wrong number, all three nearly the same one, with a small standard error. Nothing blinks red.</p>
<p>How bad is it in practice? Four researchers had the rare chance to check it at Facebook: 15 large advertising experiments with 500 million observations. {{gzb}} They took the real experiments, threw the coin away, and tried to find the effects again with the best methods and very many columns. Often they did not.</p>
<p>So what can you do?</p>
<p>First, ask the person who decided: "How did you choose?" This conversation is worth more than any algorithm, because it tells you which column is missing.</p>
<p>If you cannot get the column, ask how strong it would have to be to explain everything. If "twice as strong as the months" is needed, you can sleep better.</p>
<p>And for the next time, look for a small coin. Leave out 5% of the customers by chance in each campaign. It costs almost nothing, and you know the truth for ever.</p>
<div data-ask="11"></div>` },
    { id: 'drill4', lens: 'math', title: 'Practice: repair a comparison', html: '<div data-drills="15-19"></div>' },
    { id: 'cause', lens: 'math', title: 'The common cause', html: R`
<p>"So put all columns that you have into the regression, to be safe!" No! Some columns repair a comparison, others destroy it. To know which, draw a picture <b>before</b> you calculate. Each arrow means "has an influence on".</p>
<p>There are only three patterns with three things. The first one you know:</p>
<p><b>Pattern 1: the common cause.</b> Recent order → mail, and recent order → visit. So mail and visit go together, even if the mail does nothing. The recent order is a [[confounder::A common cause of the action and the result. It makes them go together. You must compare inside its layers]]. <b>You must control for it.</b></p>
<div data-fig="arrows"></div>
<p>Choose the pattern in the picture, and look what "controlling" does. In a line of numbers: if the cause $Z$ moves $X$ with the strength $a$ and $Y$ with $b$ (all noise with variance 1), then the naive slope is not $c$, but</p>
$$c + \frac{ab}{a^2 + 1}$$
<p>Ask the formula when a third thing is harmless. If $a = 0$, it does not move the action, and nothing is added. If $b = 0$, it does not move the result, and again nothing is added. It must do <b>both</b> to deceive you. This is a quick test for each column: does it have an arrow to the action and one to the result?</p>
<p>It is the formula of K1, "Where did the rest go?". With $a = b = 1$, half a point is added from nothing.</p>
<div data-ask="12"></div>` },
    { id: 'between', lens: 'math', title: 'The step in between', html: R`
<p><b>Pattern 2: the chain.</b> Mail → visit → purchase. The mail works <b>through</b> the visit. The visit is a [[mediator::A step between the action and the result. If you control for it, you remove the effect that you are looking for]].</p>
<p>An eager analyst says: "People who visit buy more. This disturbs. I compare only customers with the same number of visits." Look at what he does to our experiment. The real effect of the men's mail on purchases is 0.68 points. If the column "visit" is in the regression, <b>0.20</b> points are left. He has removed two thirds of the effect, with a good conscience.</p>
<p>Of course: "What does the mail do, if it does not bring anybody to the website?" Not much. That was the answer to another question.</p>
<p>In logistics, this happens all the time. "The new packing machine does not help, if you compare days with the same number of broken parcels." But fewer broken parcels are the way in which it helps!</p>
<p class="key">Never control for something that comes after the action.</p>
<div data-ask="13"></div>` },
    { id: 'result', lens: 'math', title: 'The common result', html: R`
<p><b>Pattern 3: the collider.</b> This one surprises everybody. Two things have nothing to do with each other, but both lead to the same result. Look only at cases with this result, and suddenly they are connected.</p>
<p>Your suppliers: there is no connection between price and quality in the world. But nobody keeps a supplier who is expensive <b>and</b> bad. So your list has cheap ones, good ones, and few that are both. In your list, good suppliers are expensive.</p>
<div data-run="6"></div>
<p>The correlation is 0.01 in the world and −0.61 in the list. Your own choice has made it. The same trap: "Among our complaints, late deliveries are seldom damaged." Of course. To complain, one reason is enough. "Among successful companies, those with crazy ideas ..." We do not see the crazy ones that died.</p>
<p>So the question before each analysis is: <b>why is this row in my table?</b> If the answer has something to do with your two columns, be careful.</p>
${tab(['Pattern', 'Picture', 'Control for it?'], [['Common cause', 'X ← Z → Y', '<b>yes</b>'], ['Step in between', 'X → Z → Y', '<b>no</b>'], ['Common result', 'X → Z ← Y', '<b>no</b>, and do not choose the rows by it']])}
<div data-ask="14"></div>
<div data-ask="15"></div>` },
    { id: 'drill5', lens: 'math', title: 'Practice: arrows', html: '<div data-drills="20-23"></div>' },
    { id: 'water', lens: 'sc', title: 'Two water companies', html: R`
<p>London, 1849. Cholera kills thousands of people. Nobody knows why. Most doctors believe in bad air. A doctor named John Snow believes that it is the <b>water</b>. How can he prove it? He cannot give dirty water to people by a coin.</p>
<p>But he looks at the supply chain. Two companies bring water to the south of the city, in pipes, from the same dirty part of the river. In 1852, one of them, the Lambeth company, moves its pipe up the river, to clean water. The other one, Southwark and Vauxhall, does not. In 1854, the cholera comes back. {{snw,cmn}}</p>
${tab(['Deaths by cholera', 'People', '1849', '1854', 'For 10,000 people'], [['12 districts, only the old water', '167,654', '2,261', '2,458', '134.9 → 146.6'], ['16 districts, partly the new water', '300,149', '3,905', '2,547', '130.1 → <b>84.9</b>']])}
<p>"Fewer deaths after the change" would not convince anybody: perhaps the cholera of 1854 was weaker. "Fewer deaths than the neighbours" would not, either: perhaps they were always healthier. But he has <b>both</b>.</p>
<div data-ask="16"></div>` },
    { id: 'twice', lens: 'math', title: 'Subtract twice', html: R`
<p>First, each group minus itself: the change over time. Everything that makes the two groups different, and stays the same, disappears. The old water: +11.8. The new water: −45.2.</p>
<p>Then the changes minus each other. Everything that has changed for <b>both</b>, the weather, the strength of the disease, disappears:</p>
$$\text{effect} = \underbrace{(84.9 - 130.1)}_{-45.2} - \underbrace{(146.6 - 134.9)}_{+11.8} = -57.0$$
<p>This is the [[difference in differences::The change of the group with the action, minus the change of a group without it. Short: DiD]]. 57 lives for 10,000 people. In words: without the new water, the 16 districts would have moved like their neighbours, from 130.1 to 141.9. This is the world that nobody saw. In reality it was 84.9.</p>
<div data-fig="water"></div>
<p>It is also a regression with three columns: "new water" (are they different anyway?), "later" (what changed for all?), and their product, "new water <b>and</b> later". The coefficient of the product is the effect.</p>
<div data-run="7"></div>
<p>And only about a part of the people in the 16 districts really had the new water! In four small districts that had only the Lambeth company in 1854, the deaths fell from 162 to 37.</p>
<div data-ask="17"></div>` },
    { id: 'parallel', lens: 'data', title: 'May I do this?', html: R`
<p>The whole proof stands on one sentence: <b>without the action, both groups would have changed in the same way.</b> These are the "parallel trends". You can never prove it, because it is about the world that nobody saw. But you can look for signs.</p>
<p>The first sign lies in the past. Did both groups move in the same way in the years before? If they did not, stop. The second is a <b>false date</b>. Do as if the action had happened a year earlier. The "effect" must be zero. This is a <b>placebo</b> test. The third is a <b>false result</b>. The new water should not change the number of broken legs. In all three, you look for an effect at a place where there cannot be one. If you find it, your method makes effects from nothing.</p>
<p>Snow had only two years. That is thin. So he went from house to house, and found out which company brought the water to each home where somebody had died. His neighbours in the same street, with the same air, had different pipes. That was even better than the table.</p>
<p>One more warning, about the standard error. Marianne Bertrand, Esther Duflo and Sendhil Mullainathan invented false laws at random dates, and tested them in the usual way. Up to 45% of these false laws had a "significant effect". {{bdm}} The reason: this year is like the last year (K5), so 20 years of one country are not 20 independent facts. With two groups, you have two facts, no matter how many people live there.</p>
<div data-ask="18"></div>` },
    { id: 'drill6', lens: 'data', title: 'Practice: subtract twice', html: '<div data-drills="24-27"></div>' },
    { id: 'juice', lens: 'data', title: 'What did the ad do?', html: R`
<p>Now you have the tools. Back to the bill of the agency. First the picture. The manager chooses a week. Then he does <b>two</b> things: he pays for an ad, and he lowers the price. Both move the sales. So the price is a common companion of the ad. We compare weeks of the same brand at the same price:</p>
<div data-fig="ladder"></div>
<p>Go down the ladder step by step. Which step takes away most, and what did it make equal?</p>
<p>From 4.1 times to <b>1.8 times</b>. More than half of the wonder (in logarithms, 60%) was the lower price and the choice of the brand.</p>
<p>Is 1.8 the truth? Be honest. There was no coin. If the manager chooses warm weeks for his ads, the effect is still too large. And many ads say "now only &#36;1.99". Then the ad and the price are not two things, but one. "The ad at the same price" is a question that this company has almost never asked, so the data can hardly answer it.</p>
<div data-ask="19"></div>` },
    { id: 'talk', lens: 'sc', title: 'When the groups talk to each other', html: R`
<p>One assumption was hidden everywhere: what I do to you changes only <b>you</b>. A mail to Mrs. Miller does not change what Mr. Smith buys. For juice, this is doubtful. If somebody buys the advertised brand, he does not buy another one. Then the ad does not bring sales. It <b>moves</b> them.</p>
<p>Does it? The quick answer: when a brand advertises, all others together sell 18% less. Stolen! But wait. Draw the arrows. The newspaper page has little room. In a week with an ad of one brand, the others have 1.2 ads on average, otherwise 2.0. They sell less because they have <b>fewer ads themselves</b>. So look only at brands without an own ad:</p>
<div data-run="8"></div>
<p>A quiet brand does not feel the ads of the others: +2%, plus or minus 10 points. Perhaps people drink more, or they fill the fridge and buy less later. (If they do, compare months, not weeks.)</p>
<p>In a supply chain, the groups talk all the time. You test a new rule in depot A and compare with depot B. But A has taken the good drivers from B. A looks better, B looks worse, and your DiD counts it <b>twice</b>. The remedy: make the units so large that they do not touch, whole cities instead of depots. Or change the rule for <b>everybody</b> by a coin each week, on and off.</p>
<div data-ask="20"></div>` },
    { id: 'report', lens: 'sc', title: 'Three letters', html: R`
<p>The advertising agency asks: "Our table shows four times the sales. When will you pay for twice as many ads?"</p>
<div data-essay="0"></div>
<p>The head of transport writes: "Drivers who took our new training course have 30% fewer accidents than the others. Please give me money to train all of them." The course was voluntary.</p>
<div data-essay="1"></div>
<p>And the boss is impatient: "Why do 5% of our customers get no letter? This costs us money! Send it to everybody."</p>
<div data-essay="2"></div>` },
    { id: 'drill7', lens: 'sc', title: 'Practice: effects with money', html: '<div data-drills="28-31"></div>' }],
  mine: [[R`Explain it`, R`Explain to a friend why a coin can do something that the best expert cannot. Use the words "without knowing it" and one example with two groups of people.`], [R`Use it`, R`Something in your life became better after you changed one thing. What else changed at the same time? Describe the world that you did not see, and a small experiment that would show it to you.`], [R`Doubt it`, R`Drivers who took a voluntary course have 30% fewer accidents. Draw the arrows. Which common cause could explain it, and how would you give the next course so that you know its effect?`]],
  asks: [
    { q: 'Which of these questions is about an effect?', opts: [['Would we sell more with a second delivery each day?', 'You want to change something.'], ['How much will we sell next week?', 'A forecast. The thermometer is allowed to help.'], ['Which customers buy most?', 'A description.']] },
    { q: 'Mr. Smith got a mail and bought nothing. What was the effect of the mail on him?', opts: [['Nobody can know', 'Without the mail he may have bought something, or nothing.'], ['Zero', 'Perhaps the mail annoyed him, and he would have bought.'], ['Negative', 'Possible, but not known.']] },
    { q: 'A hotline calls only customers who want to leave. 40% of the called customers leave, and 5% of the others. Is the hotline harmful?', opts: [['You cannot say. The selection is large and works against the hotline', 'Without the call, perhaps 60% of them would have left.'], ['Yes, eight times as many leave', 'These people were different before the call.'], ['No, calls always help', 'You do not know this, either.']] },
    { q: 'Why does the coin also balance things that nobody has measured?', opts: [['It does not look at anything', 'So it cannot prefer anybody, for any reason.'], ['Because the groups have the same size', 'Groups of the same size can be very different.'], ['It does not. It only balances the columns in the table', 'It balances everything, on average.']] },
    { q: "The mail costs 2 cents and brings between 0.49 and 1.05 dollars of sales. Your margin is 30%. Do you send it?", opts: [['Yes. Even the lower end brings about 15 cents', '0.49 · 0.3 = 0.147, more than 0.02.'], ['No, the interval is too wide', 'All of it is on the good side.'], ['Only after a larger experiment', 'The decision would not change.']] },
    { q: 'Of those who opened the mail, 40% visited. Of those without a mail, 10.6%. Is the effect of an opened mail 29 points?', opts: [['No. People who open mails visit more often anyway', 'The customer decided to open it, not the coin.'], ['Yes, both numbers are measured', 'Correct numbers, wrong comparison.'], ['No, it must be 7.7', 'This is the effect of sending it.']] },
    { q: 'How do you find out if a mail works better for new customers?', opts: [['Compare the effect among new customers with the effect among old ones', 'A difference of two differences, with its own standard error.'], ['Compare new and old customers with a mail', 'Old ones visit more, also without a mail.'], ['Look which effect is significant', 'One can be just above the line and the other just below, with no real difference.']] },
    { q: 'You have money for 1,000 mails. Whom do you choose?', opts: [['Those with the largest difference between "with" and "without"', 'You pay for the change, not for the visit.'], ['Those who visit most often', 'They may come anyway.'], ['Those who have never bought', 'Perhaps they never will.']] },
    { q: 'You compare 20 groups, and in truth the effect is the same in all of them. What will you see?', opts: [['One group looks much better than the others', 'With 20 noisy numbers, one is always the largest.'], ['All look the same', 'Only with endless data.'], ['No effect at all', 'The effect is there. It is only equal.']] },
    { q: 'Why must the mean of the layers be weighted with their sizes?', opts: [['Month 10 has 2,519 customers and month 12 only 770', 'We want the effect for a typical customer, not for a typical month.'], ['Because large layers have larger effects', 'They do not.'], ['It is not necessary', 'Only if all effects are the same.']] },
    { q: 'A customer got no mail, although 90% of the people like him got one. What is his weight?', opts: [['10', '1/(1 − 0.9). He speaks for all who are missing.'], ['1.11', 'This would be 1/0.9, for one with a mail.'], ['0.1', 'Rare people need more weight, not less.']] },
    { q: 'Three different methods give 9.1, 9.0 and 9.2. Is 9 the truth?', opts: [['Not necessarily. All three use the same columns', 'If one common cause is missing, all are wrong together.'], ['Yes, three methods cannot be wrong', 'They share the same assumption.'], ['No, they must give the same number', 'Small differences are normal.']] },
    { q: 'Days with many trucks on the road have more accidents and more ice cream sales. Which pattern is this for "accidents" and "ice cream"?', opts: [['A common cause, for example the holidays', 'Holidays bring traffic and ice cream.'], ['A step in between', 'Ice cream does not cause accidents.'], ['A common result', 'Nothing here is a result of both.']] },
    { q: 'You test if a new route plan saves fuel. Which column must NOT be in the model?', opts: [['Kilometres driven on that day', 'The new plan saves fuel because it drives fewer kilometres.'], ['The type of truck', 'It was there before, and it changes the fuel.'], ['The outside temperature', 'Also a cause that comes before.']] },
    { q: 'In your data on delayed shipments, storms and missing papers never come together. What does this say about the world?', opts: [['Nothing. For a delay, one reason is enough', 'You look only at rows with the common result.'], ['Storms prevent missing papers', 'Your choice of the rows made this pattern.'], ['Missing papers come only in good weather', 'Look at all shipments, also those in time.']] },
    { q: 'Which question do you ask first, when you get a table from another department?', opts: [['How did these rows get into the table?', 'The choice of the rows can create patterns.'], ['How many columns does it have?', 'Easy to see, but not the danger.'], ['Which software made it?', 'Interesting, but later.']] },
    { q: 'Why is "deaths fell from 130 to 85 in the 16 districts" not enough?', opts: [['The cholera of 1854 may have been weaker for everybody', 'You need the change of somebody who got no new water.'], ['The numbers are too small', 'They stand for thousands of deaths.'], ['The groups have different sizes', 'The rates take care of this.']] },
    { q: 'Which difference between the two groups would spoil the result?', opts: [['One that began between 1849 and 1854, only in one group', 'For example a new hospital. It would look like an effect of the water.'], ['One that was always there', 'The first subtraction removes it.'], ['One that changed for both', 'The second subtraction removes it.']] },
    { q: 'A placebo test with a false date gives an "effect" of −20. The real date gives −25. What do you think?', opts: [['Most of the −25 was on its way before the action', 'The trends were not parallel.'], ['The effect is −45', 'You cannot add them.'], ['The effect is proved twice', 'The first one should have been zero.']] },
    { q: 'What would answer the question about the ads best?', opts: [['A coin that decides in which weeks and stores there is an ad', 'Some of them at the normal price.'], ['100 more weeks of the same kind of data', 'The manager would still choose the weeks.'], ['A better model, such as boosting', 'It forecasts better, but the question is another one.']] },
    { q: 'You test a free delivery in one half of a city. Friends from both halves talk to each other, and the other half stops ordering. What does your comparison say?', opts: [['An effect that is too large', 'The test half goes up, and the other half goes down because of the test.'], ['The right effect', 'Only if the halves do not touch.'], ['An effect that is too small', 'This would happen if the other half also got something good.']] }],
  essays: [
    { q: 'Answer the agency in a friendly way. What does the table show, and what do you suggest?', min: 60, answer: 'Dear partners, thank you for the table. The numbers are right: in weeks with an ad, a typical brand sells about four times as many cartons. But I cannot pay for a factor of four, because the ad was not alone. In the same weeks the price was lower, 2.43 instead of 2.90 dollars, and we chose the brands and the weeks ourselves. If I compare the same brand at the same price, a factor of about 1.8 is left. This is still a good number, and I believe that your work helps. But it also has a weakness: we almost never had an ad without a lower price, so the data can hardly separate the two. I also do not know yet what is left as profit after the lower price. So I suggest a test before we double anything. For the next 20 weeks, a coin decides which stores hang up the ad, and in some of these weeks the price stays normal. Then we will both know what your ads are worth, and I will pay for them gladly.', points: ['Price and choice of weeks go with the ad', 'About 1.8 instead of 4', 'Uncertain: hardly any ads at the normal price', 'Suggest a test with a coin'] },
    { q: 'Answer the head of transport. Why is the 30% not enough, and how could he find out?', min: 60, answer: 'Dear colleague, I like the idea of the training, and I hope that it works. But the 30% do not show it yet. The course was voluntary. Who takes a course on safe driving in his free time? Probably the careful drivers. They would have had fewer accidents without the course, too. So the number contains two things, the effect and the choice, and we cannot take them apart by calculating. Two questions could help now. How many accidents did both groups have in the year before the course? If the volunteers were already 30% better, the course has done nothing. If they were equal before, this is a good sign, and we can compare the changes of both groups. The best way is cheap. You cannot train all drivers in one month anyway. So let a coin decide who goes in spring and who goes in autumn. In summer, we compare the accidents of both groups. Accidents are rare, so please count also hard braking and small damages. After that, everybody is trained, and we know if we should repeat it every year.', points: ['Volunteers are different anyway', 'Compare the time before, then the changes', 'Coin: spring or autumn', 'Accidents are rare, use a more frequent signal'] },
    { q: 'Answer the boss. What do the 5% cost, and what do they bring?', min: 50, answer: 'Dear boss, I understand the question. The 5% without a letter are the only people who tell us if the letters work. Without them, we would see that 18% of our customers visit the website after a letter, and we would be proud. But in our experiment, 11% came without any letter. So only 7 to 8 of the 18 points are our work. If the letters stop working next year, for example because people get too many of them, the 5% will show it at once. Without them, we would send letters for years and never know. What does it cost? A letter brings about 77 cents of sales, which is about 30 cents of profit. For 5% of 64,000 customers, 3,200 people, this is less than 1,000 dollars per campaign. This is our insurance against a very expensive mistake. If you want, we can make the group smaller once we are sure, for example 2%. But please never zero. And the choice must stay with the coin, not with the sales team.', points: ['Without a group for comparison, the effect is unknown', '18% against 11%: only the difference is ours', 'Costs in money: small', 'Keep the coin'] }],
  runs: [
    { task: 'A world in which you know everything. For each customer, <code>without</code> is what he buys without a mail and <code>with_mail</code> what he buys with one. The true effect is 3. The manager writes to the best customers. What does the comparison say?', start: IMP + R`rng = np.random.default_rng(1)
n = 100_000
without = rng.gamma(2, 20, n)                            # nobody can see both columns in real life
with_mail = without + 3

manager = without + rng.normal(0, 15, n) > 45            # writes to people who buy much anyway
coin = rng.random(n) < 0.5
for name, mailed in (("manager", manager), ("coin", coin)):
    seen = with_mail[mailed].mean() - without[~mailed].mean()          # this is all that you can see
    selection =                          # were they different before?
    print(f"{name:8s} seen {seen:6.2f}  =  true effect 3.00  +  selection {selection:6.2f}")`, check: R`
assert abs(seen - 3 - selection) < 1e-9 and abs(selection) < .5, "Compare the same column, without, in both groups"`, hint: '<code>without[mailed].mean() - without[~mailed].mean()</code>', answer: IMP + R`rng = np.random.default_rng(1)
n = 100_000
without = rng.gamma(2, 20, n)                            # nobody can see both columns in real life
with_mail = without + 3

manager = without + rng.normal(0, 15, n) > 45            # writes to people who buy much anyway
coin = rng.random(n) < 0.5
for name, mailed in (("manager", manager), ("coin", coin)):
    seen = with_mail[mailed].mean() - without[~mailed].mean()          # this is all that you can see
    selection = without[mailed].mean() - without[~mailed].mean()     # were they different before?
    print(f"{name:8s} seen {seen:6.2f}  =  true effect 3.00  +  selection {selection:6.2f}")`, done: 'The manager sees more than 40 pounds of effect. Almost all of it was there before the mail. The coin makes the selection nearly zero, without knowing anything about the customers.' },
    { files: 1, task: 'The real experiment. Compare each mail with no mail: visits, buyers and dollars, with a 95% interval.', start: IMP + R`from mails import *

none = h[h["mail"] == "none"]
result = {}
for kind in ("men", "women"):
    group = h[h["mail"] == kind]
    for column in ("visit", "buy", "spend"):
        gap =                     
        error =                     
        result[kind, column] = gap, error
        print(f"mail for {kind:5s} {column:5s}: {none[column].mean():.4f} without, effect {gap:+.4f}, 95% from {gap - 1.96 * error:.4f} to {gap + 1.96 * error:.4f}")`, check: R`
assert abs(result["men", "visit"][0] - .0766) < .001 and abs(result["men", "spend"][1] - .1452) < .001, "The standard error is the root of var/n + var/n"`, hint: 'The difference of two means, and <code>np.sqrt(group[column].var() / len(group) + none[column].var() / len(none))</code>', answer: IMP + R`from mails import *

none = h[h["mail"] == "none"]
result = {}
for kind in ("men", "women"):
    group = h[h["mail"] == kind]
    for column in ("visit", "buy", "spend"):
        gap = group[column].mean() - none[column].mean()
        error = np.sqrt(group[column].var() / len(group) + none[column].var() / len(none))
        result[kind, column] = gap, error
        print(f"mail for {kind:5s} {column:5s}: {none[column].mean():.4f} without, effect {gap:+.4f}, 95% from {gap - 1.96 * error:.4f} to {gap + 1.96 * error:.4f}")`, done: 'Both mails work. The men\'s mail brings 0.77 dollars for each mail sent. But look how wide the interval of the money is, even with 42,000 customers.' },
    { files: 1, task: 'Did the coin do its work? Compare the groups in columns that were known <b>before</b> the mail. A difference of more than 2 standard errors should be rare.', start: IMP + R`from mails import *

before = pd.DataFrame({"months": h["months"], "past": h["past"], "new": h["new"],
                       "country": h["area"] == "country", "web": h["channel"] == "web", "bought men's": h["kind"] == "men"}).astype(float)
men, none = h["mail"] == "men", h["mail"] == "none"
distance = {}
for column in before:
    gap, error = effect(           ,             )
    distance[column] = gap / error
    print(f"{column:13s} mail {before.loc[men, column].mean():8.3f}   none {before.loc[none, column].mean():8.3f}   {gap / error:+.2f} standard errors")`, check: R`
assert len(distance) == 6 and max(map(abs, distance.values())) < 2.5, "Take the rows of the mail group and the rows of the group without mail"`, hint: '<code>before.loc[men, column]</code> and <code>before.loc[none, column]</code>', answer: IMP + R`from mails import *

before = pd.DataFrame({"months": h["months"], "past": h["past"], "new": h["new"],
                       "country": h["area"] == "country", "web": h["channel"] == "web", "bought men's": h["kind"] == "men"}).astype(float)
men, none = h["mail"] == "men", h["mail"] == "none"
distance = {}
for column in before:
    gap, error = effect(before.loc[men, column], before.loc[none, column])
    distance[column] = gap / error
    print(f"{column:13s} mail {before.loc[men, column].mean():8.3f}   none {before.loc[none, column].mean():8.3f}   {gap / error:+.2f} standard errors")`, done: 'The groups were the same before, as far as you can see. And because it was a coin, also where you cannot see.' },
    { files: 1, task: 'Find the best group: for which "months since the last order" does the mail bring most money? Search in one half of the customers, and check in the other half. Repeat 100 times.', start: IMP + R`from mails import *

x = h[h["mail"] != "women"]
month, mailed, spend = x["months"].to_numpy(), (x["mail"] == "men").to_numpy(), x["spend"].to_numpy()
rng = np.random.default_rng(0)

def by_month(rows):
    return np.array([spend[rows & mailed & (month == m)].mean() - spend[rows & ~mailed & (month == m)].mean() for m in range(1, 13)])

found, checked = [], []
for trial in range(100):
    half = rng.random(len(x)) < 0.5
    first, second = by_month(half), by_month(~half)
    best =        
    found.append(first[best])
    checked.append(      )
print(f"effect of the best month where it was found: {np.mean(found):.2f} dollars")
print(f"the same month in the other half:            {np.mean(checked):.2f} dollars")
print(f"all customers:                               {spend[mailed].mean() - spend[~mailed].mean():.2f} dollars")`, check: R`
assert np.mean(found) > 1.5 and np.mean(checked) < 1, "The best month of the first half, and its effect in the second half"`, hint: '<code>first.argmax()</code>, then <code>second[best]</code>', answer: IMP + R`from mails import *

x = h[h["mail"] != "women"]
month, mailed, spend = x["months"].to_numpy(), (x["mail"] == "men").to_numpy(), x["spend"].to_numpy()
rng = np.random.default_rng(0)

def by_month(rows):
    return np.array([spend[rows & mailed & (month == m)].mean() - spend[rows & ~mailed & (month == m)].mean() for m in range(1, 13)])

found, checked = [], []
for trial in range(100):
    half = rng.random(len(x)) < 0.5
    first, second = by_month(half), by_month(~half)
    best = first.argmax()
    found.append(first[best])
    checked.append(second[best])
print(f"effect of the best month where it was found: {np.mean(found):.2f} dollars")
print(f"the same month in the other half:            {np.mean(checked):.2f} dollars")
print(f"all customers:                               {spend[mailed].mean() - spend[~mailed].mean():.2f} dollars")`, done: 'The "golden group" with almost 2 dollars is worth no more than everybody else. The winner of a noisy race is mostly lucky (S6, K7).' },
    { files: 1, task: 'Now a manager has chosen instead of the coin: more mails for people with a recent order. We know the truth from the experiment: 7.7 points. Compare first everybody, then only customers with the same number of months.', start: IMP + R`from mails import *

d = careless()
gap = d[d["mailed"] == 1]["visit"].mean() - d[d["mailed"] == 0]["visit"].mean()
print(f"everybody: {gap:.1%}   (months since the last order: {d[d['mailed'] == 1]['months'].mean():.1f} with mail, {d[d['mailed'] == 0]['months'].mean():.1f} without)")

def layers(columns):
    g = d.groupby(columns + ["mailed"])["visit"].agg(["mean", "size"]).unstack().dropna()
    effects =                                # one effect for each layer
    size = g["size"].sum(axis=1)
    return float(                 )

print(f"same months: {layers(['months']):.1%}")
print(f"same months, area and new or old: {layers(['months', 'area', 'new']):.1%}")
print("truth from the coin: 7.7% (between 7.0% and 8.3%)")`, check: R`
assert abs(layers(["months"]) - .0905) < .001, "In each layer: with mail minus without. Then a mean that is weighted with the sizes"`, hint: '<code>g["mean"][1] - g["mean"][0]</code>, then the weighted mean', answer: IMP + R`from mails import *

d = careless()
gap = d[d["mailed"] == 1]["visit"].mean() - d[d["mailed"] == 0]["visit"].mean()
print(f"everybody: {gap:.1%}   (months since the last order: {d[d['mailed'] == 1]['months'].mean():.1f} with mail, {d[d['mailed'] == 0]['months'].mean():.1f} without)")

def layers(columns):
    g = d.groupby(columns + ["mailed"])["visit"].agg(["mean", "size"]).unstack().dropna()
    effects = g["mean"][1] - g["mean"][0]                  # one effect for each layer
    size = g["size"].sum(axis=1)
    return float((effects * size).sum() / size.sum())

print(f"same months: {layers(['months']):.1%}")
print(f"same months, area and new or old: {layers(['months', 'area', 'new']):.1%}")
print("truth from the coin: 7.7% (between 7.0% and 8.3%)")`, done: 'From 11.4 to 9.0 to 8.0. With all three columns that the manager used, you come near to the truth. If one of them were missing in your table, you would never know.' },
    { files: 1, task: 'Do the same with a regression and with weights. A customer who had a chance of 20% to be in his group stands for five.', start: IMP + R`from mails import *

d = careless()
y, t = d["visit"].to_numpy(float), d["mailed"].to_numpy(float)
dummies = pd.get_dummies(d[["months", "area", "new"]].astype(str)).to_numpy(float)
line = np.linalg.lstsq(np.c_[t, np.ones(len(d)), dummies], y, rcond=None)[0][0]

p = d.groupby(["months", "area", "new"])["mailed"].transform("mean").to_numpy()      # chance of a mail for customers like this one
ok = (p > 0) & (p < 1)                                   # both kinds must exist
w = np.where(t == 1, 1 / p.clip(0.01),            )
mean = lambda rows: (w * y)[rows].sum() / w[rows].sum()
weighted = mean(ok & (t == 1)) - mean(ok & (t == 0))
print(f"simple {y[t == 1].mean() - y[t == 0].mean():.1%}   regression {line:.1%}   weights {weighted:.1%}   truth 7.7%")
print(f"smallest chance of a mail: {p[ok].min():.0%}. One such customer stands for {1 / p[ok & (t == 1)].min():.0f}")`, check: R`
assert abs(weighted - .0799) < .001, "Without a mail, the chance was 1 - p"`, hint: '<code>1 / (1 - p).clip(0.01)</code>', answer: IMP + R`from mails import *

d = careless()
y, t = d["visit"].to_numpy(float), d["mailed"].to_numpy(float)
dummies = pd.get_dummies(d[["months", "area", "new"]].astype(str)).to_numpy(float)
line = np.linalg.lstsq(np.c_[t, np.ones(len(d)), dummies], y, rcond=None)[0][0]

p = d.groupby(["months", "area", "new"])["mailed"].transform("mean").to_numpy()      # chance of a mail for customers like this one
ok = (p > 0) & (p < 1)                                   # both kinds must exist
w = np.where(t == 1, 1 / p.clip(0.01), 1 / (1 - p).clip(0.01))
mean = lambda rows: (w * y)[rows].sum() / w[rows].sum()
weighted = mean(ok & (t == 1)) - mean(ok & (t == 0))
print(f"simple {y[t == 1].mean() - y[t == 0].mean():.1%}   regression {line:.1%}   weights {weighted:.1%}   truth 7.7%")
print(f"smallest chance of a mail: {p[ok].min():.0%}. One such customer stands for {1 / p[ok & (t == 1)].min():.0f}")`, done: 'Three ways, and nearly the same answer, because all of them use the same three columns. The method is not the problem. The missing column is.' },
    { task: 'Suppliers: price and quality have nothing to do with each other. But you keep only suppliers that are cheap or good enough. What do you see in your own list?', start: IMP + R`rng = np.random.default_rng(3)
cheap, good = rng.normal(size=5000), rng.normal(size=5000)     # independent
kept = cheap + good > 1.2                                 # who is neither cheap nor good is gone
print(f"all suppliers:  correlation {np.corrcoef(cheap, good)[0, 1]:+.2f}")
print(f"your suppliers: correlation {                    :+.2f}  ({kept.sum()} of 5000)")
top = good[kept] > np.median(good[kept])
print(f"mean price advantage of your good suppliers {cheap[kept][top].mean():.2f}, of the others {cheap[kept][~top].mean():.2f}")`, check: R`
assert kept.sum() < 2000 and np.corrcoef(cheap[kept], good[kept])[0, 1] < -.5, "Only the rows that were kept"`, hint: '<code>np.corrcoef(cheap[kept], good[kept])[0, 1]</code>', answer: IMP + R`rng = np.random.default_rng(3)
cheap, good = rng.normal(size=5000), rng.normal(size=5000)     # independent
kept = cheap + good > 1.2                                 # who is neither cheap nor good is gone
print(f"all suppliers:  correlation {np.corrcoef(cheap, good)[0, 1]:+.2f}")
print(f"your suppliers: correlation {np.corrcoef(cheap[kept], good[kept])[0, 1]:+.2f}  ({kept.sum()} of 5000)")
top = good[kept] > np.median(good[kept])
print(f"mean price advantage of your good suppliers {cheap[kept][top].mean():.2f}, of the others {cheap[kept][~top].mean():.2f}")`, done: '"Good suppliers are expensive" is true in your list, and false in the world. Your own choice has made the pattern.' },
    { task: 'The first difference in differences, 1855. Two companies bring water to south London. One of them moves its pipe to clean water in 1852.', start: IMP + R`people = pd.Series({"old water": 167_654, "partly new water": 300_149})
deaths = pd.DataFrame({1849: [2261, 3905], 1854: [2458, 2547]}, index=people.index)
rate = deaths.div(people, axis=0) * 10_000                # for 10,000 people
print(rate.round(1))
change = rate[1854] - rate[1849]
double =                     
print("change:", change.round(1).to_dict())
print("only after:", (rate.loc["partly new water", 1854] - rate.loc["old water", 1854]).round(1), "  only before and after:", change["partly new water"].round(1), "  both:", round(double, 1))

y = rate.to_numpy().T.ravel()                            # the same as a regression: 1, new, later, new and later
A = np.array([[1, 0, 0, 0], [1, 1, 0, 0], [1, 0, 1, 0], [1, 1, 1, 1]])
print("regression:", np.linalg.solve(A, y).round(1))`, check: R`
assert abs(double + 57) < .1, "Change of the district with new water, minus change of the other one"`, hint: '<code>change["partly new water"] - change["old water"]</code>', answer: IMP + R`people = pd.Series({"old water": 167_654, "partly new water": 300_149})
deaths = pd.DataFrame({1849: [2261, 3905], 1854: [2458, 2547]}, index=people.index)
rate = deaths.div(people, axis=0) * 10_000                # for 10,000 people
print(rate.round(1))
change = rate[1854] - rate[1849]
double = change["partly new water"] - change["old water"]
print("change:", change.round(1).to_dict())
print("only after:", (rate.loc["partly new water", 1854] - rate.loc["old water", 1854]).round(1), "  only before and after:", change["partly new water"].round(1), "  both:", round(double, 1))

y = rate.to_numpy().T.ravel()                            # the same as a regression: 1, new, later, new and later
A = np.array([[1, 0, 0, 0], [1, 1, 0, 0], [1, 0, 1, 0], [1, 1, 1, 1]])
print("regression:", np.linalg.solve(A, y).round(1))`, done: '57 deaths less for 10,000 people. The last number of the regression is the same: the effect of "new water and later".' },
    { files: 1, task: 'Does an advertisement for one juice steal customers from the others? First the quick answer, then the honest one: look only at brands without an own ad, and count how many <b>other</b> brands advertise.', start: IMP + R`juice = pd.read_csv("juice.csv")
total = juice.groupby("week")[["cartons", "ad"]].transform("sum")
juice["others sell"], juice["others ads"] = total["cartons"] - juice["cartons"], total["ad"] - juice["ad"]
brands = pd.get_dummies(juice["brand"]).to_numpy(float)

def last(columns, y):                                    # the last coefficient, and its standard error
    b = np.linalg.lstsq(columns, y, rcond=None)[0]
    r = y - columns @ b
    return b[-1], np.sqrt(r @ r / (len(y) - columns.shape[1]) * np.linalg.inv(columns.T @ columns)[-1, -1])

quick, e1 = last(np.c_[brands, juice["ad"]], np.log(juice["others sell"]).to_numpy())
quiet =               
honest, e2 = last(np.c_[brands[quiet], juice["others ads"][quiet]], np.log(juice["cartons"][quiet]).to_numpy())
print(f"quick:  when a brand advertises, all others together sell {np.exp(quick) - 1:+.0%}")
print(f"honest: one more ad somewhere else changes a quiet brand by {honest:+.1%}, plus or minus {1.96 * e2:.1%}")
print(f"other ads in weeks with an own ad: {juice[juice['ad'] == 1]['others ads'].mean():.2f}, in weeks without: {juice[juice['ad'] == 0]['others ads'].mean():.2f}")`, check: R`
assert quiet.sum() == 144 and abs(honest - .021) < .002, "Quiet brands are rows with ad == 0"`, hint: '<code>(juice["ad"] == 0).to_numpy()</code>', answer: IMP + R`juice = pd.read_csv("juice.csv")
total = juice.groupby("week")[["cartons", "ad"]].transform("sum")
juice["others sell"], juice["others ads"] = total["cartons"] - juice["cartons"], total["ad"] - juice["ad"]
brands = pd.get_dummies(juice["brand"]).to_numpy(float)

def last(columns, y):                                    # the last coefficient, and its standard error
    b = np.linalg.lstsq(columns, y, rcond=None)[0]
    r = y - columns @ b
    return b[-1], np.sqrt(r @ r / (len(y) - columns.shape[1]) * np.linalg.inv(columns.T @ columns)[-1, -1])

quick, e1 = last(np.c_[brands, juice["ad"]], np.log(juice["others sell"]).to_numpy())
quiet = (juice["ad"] == 0).to_numpy()
honest, e2 = last(np.c_[brands[quiet], juice["others ads"][quiet]], np.log(juice["cartons"][quiet]).to_numpy())
print(f"quick:  when a brand advertises, all others together sell {np.exp(quick) - 1:+.0%}")
print(f"honest: one more ad somewhere else changes a quiet brand by {honest:+.1%}, plus or minus {1.96 * e2:.1%}")
print(f"other ads in weeks with an own ad: {juice[juice['ad'] == 1]['others ads'].mean():.2f}, in weeks without: {juice[juice['ad'] == 0]['others ads'].mean():.2f}")`, done: 'The quick answer says "18% stolen". But when one brand advertises, there is less room for the ads of the others. That is why they sell less. Quiet brands feel nothing that we could measure.' }],
  drills: [
    /* Part 1: 0-4 */
    { s: 'If you could see both worlds', make: r => { const n = r.int(3, 5), A = Array.from({ length: n }, () => r.int(0, 60)), D = Array.from({ length: n }, () => r.int(-8, 25)), v = mean(D); return { q: `You are a wizard and see both worlds. Without a mail, ${n} customers buy for ${A.join(', ')} dollars. With a mail, the same people buy for ${A.map((a, i) => Math.max(0, a + D[i])).join(', ')}. What is the average effect? (Two decimals.)`, num: mean(A.map((a, i) => Math.max(0, a + D[i]) - a)), tol: .011, hint: 'One difference for each person, then the mean', steps: [`Differences: ${A.map((a, i) => fmt(Math.max(0, a + D[i]) - a)).join(', ')}`, `Mean: ${fmt(mean(A.map((a, i) => Math.max(0, a + D[i]) - a)), 3)}`] }; } },
    { s: 'What can be seen', make: r => { const A = Array.from({ length: 4 }, () => r.int(5, 60)), D = Array.from({ length: 4 }, () => r.int(1, 20)), k = r.pick([[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]]), o = [0, 1, 2, 3].filter(i => !k.includes(i)), v = mean(k.map(i => A[i] + D[i])) - mean(o.map(i => A[i])), N = ['Ann', 'Ben', 'Cem', 'Dao']; return { q: `Without a mail / with a mail, they buy for: ${N.map((x, i) => `${x} ${A[i]} / ${A[i] + D[i]}`).join('; ')}. Only ${N[k[0]]} and ${N[k[1]]} get a mail. Which difference of the means do you <b>see</b>?`, num: v, tol: .011, hint: 'With a mail: the second number. Without: the first one.', steps: [`With: $(${k.map(i => A[i] + D[i]).join(' + ')})/2 = ${plain(mean(k.map(i => A[i] + D[i])), 1)}$`, `Without: $(${o.map(i => A[i]).join(' + ')})/2 = ${plain(mean(o.map(i => A[i])), 1)}$`, `Difference: ${fmt(v, 1)}`] }; } },
    { s: 'Effect plus selection', make: r => { const e = r.int(-10, 30), s = r.int(-40, 60), k = r.int(0, 1); return { q: k ? `The people with an action would have had a mean of ${50 + s} without it. The people without the action have 50. You see a difference of ${fmt(e + s)}. What is the effect on those with the action?` : `The true effect is ${fmt(e)}. The two groups would differ by ${fmt(s)} even without the action (with minus without). Which difference do you see?`, num: k ? e : e + s, tol: .001, hint: 'seen = effect + selection', steps: k ? [`Selection: $${50 + s} - 50 = ${s}$`, `$${e + s} - (${s}) = ${e}$`] : [`$${e} + (${s}) = ${e + s}$`] }; } },
    { s: 'From logarithms to a factor', make: r => { const b = r.pick([-1, 1]) * r.int(5, 150) / 100, v = 100 * (Math.exp(b) - 1); return { q: `In a regression with the logarithm of the sales, the column "ad" has the coefficient ${fmt(b, 2)}. By how many percent are the sales higher in weeks with an ad? (Negative: lower. One decimal.)`, num: v, tol: .06, hint: 'e^b − 1', steps: [`$e^{${plain(b, 2)}} = ${plain(Math.exp(b), 4)}$`, `So ${fmt(v, 1)}%`] }; } },
    { s: 'Who would have come anyway?', make: r => { const n = r.int(5, 90) * 100, a = r.int(12, 40), b = r.int(4, a - 2), v = n * (a - b) / 100; return { q: `A coin decides who gets a mail. ${plain(n)} customers get it, and ${a}% of them visit. In the other group, ${b}% visit. How many visits are there <b>because</b> of the mail?`, num: v, tol: .6, hint: 'Only the difference of the shares counts.', steps: [`$${plain(n)} \\cdot (${a}\\% - ${b}\\%) = ${plain(v, 0)}$`] }; } },
    /* Part 2: 5-9 */
    { s: 'The error of an experiment', make: r => { const n = r.int(4, 90) * 100, m = r.int(4, 90) * 100, p = r.int(5, 40), q = r.int(5, 40), v = 100 * root(p / 100 * (1 - p / 100) / n + q / 100 * (1 - q / 100) / m); return { q: `Group A: ${plain(n)} customers, ${p}% visit. Group B: ${plain(m)} customers, ${q}% visit. What is the standard error of the difference, in percentage points? (Two decimals.)`, num: v, tol: .011, hint: '√(p(1 − p)/n + q(1 − q)/m)', steps: [`$\\sqrt{\\frac{${plain(p / 100, 2)} \\cdot ${plain(1 - p / 100, 2)}}{${plain(n)}} + \\frac{${plain(q / 100, 2)} \\cdot ${plain(1 - q / 100, 2)}}{${plain(m)}}} = ${plain(v / 100, 5)}$`, `So ${plain(v, 3)} points`] }; } },
    { s: 'The lower end', make: r => { const e = r.int(5, 300) / 100, s = r.int(5, 120) / 100, v = e - 1.96 * s; return { q: `The effect is ${plain(e, 2)} dollars per mail, with the standard error ${plain(s, 2)}. What is the lower end of the 95% interval? (Two decimals.)`, num: v, tol: .011, hint: 'Effect − 1.96 · standard error', steps: [`$${plain(e, 2)} - 1.96 \\cdot ${plain(s, 2)} = ${plain(v, 3)}$`] }; } },
    { s: 'How many customers?', make: r => { const p = r.int(2, 30), d = r.pick([.5, 1, 1.5, 2, 3]), v = 16 * p * (100 - p) / d / d; return { q: `${p}% visit without a mail. You want to find an effect of ${d} percentage ${d === 1 ? 'point' : 'points'} with a power of 80%. How many customers do you need in <b>each</b> group? (Rule of T11: 16σ²/δ². Round to a whole number.)`, num: v, tol: 1 + v * .001, hint: 'σ² = p(1 − p). In points: p(100 − p).', steps: [`$16 \\cdot ${p} \\cdot ${100 - p} / ${d}^2 = ${plain(v, 1)}$`] }; } },
    { s: 'Sent, but not opened', make: r => { const e = r.int(10, 90) / 10, c = r.int(15, 90), v = e / (c / 100); return { q: `Sending a mail brings ${plain(e, 1)} points more visits, compared with a group without a mail. Only ${c}% of the people opened it, and an unopened mail does nothing. How large is the effect for those who open it, in points? (One decimal.)`, num: v, tol: .06, hint: 'The whole effect comes from the part that opened it.', steps: [`$${plain(e, 1)} / ${plain(c / 100, 2)} = ${plain(v, 2)}$`] }; } },
    { s: 'Is the coin broken?', make: r => { const n = r.int(10, 400) * 100, z = r.int(-60, 60) / 10, k = Math.round(n / 2 + z * root(n) / 2), v = (k - n / 2) / (root(n) / 2); return { q: `A fair coin should divide ${plain(n)} customers. In group A there are ${plain(k)}. How many standard deviations is this away from one half? (One decimal, negative if there are too few.)`, num: v, tol: .06, hint: 'Standard deviation of the number: √n / 2', steps: [`Expected: ${plain(n / 2)}, standard deviation $\\sqrt{${plain(n)}}/2 = ${plain(root(n) / 2, 2)}$`, `$(${plain(k)} - ${plain(n / 2)}) / ${plain(root(n) / 2, 2)} = ${plain(v, 2)}$`] }; } },
    /* Part 3: 10-14 */
    { s: 'Are two effects different?', make: r => { const a = r.int(20, 120) / 10, b = r.int(5, 110) / 10, s = r.int(4, 20) / 10, t = r.int(4, 20) / 10, v = (a - b) / root(s * s + t * t); return { q: `Effect for new customers: ${plain(a, 1)} points, standard error ${plain(s, 1)}. For old customers: ${plain(b, 1)} points, standard error ${plain(t, 1)}. How many standard errors apart are the two effects? (New minus old, one decimal.)`, num: v, tol: .06, hint: 'The errors add up in squares.', steps: [`$\\sqrt{${plain(s, 1)}^2 + ${plain(t, 1)}^2} = ${plain(root(s * s + t * t), 3)}$`, `$(${plain(a, 1)} - ${plain(b, 1)}) / ${plain(root(s * s + t * t), 3)} = ${plain(v, 2)}$`] }; } },
    { s: 'The best use of the money', make: r => { let G; do { G = Array.from({ length: 3 }, () => { const b = r.int(2, 40); return [b, b + r.int(1, 20)]; }); } while (new Set(G.map(g => g[1] - g[0])).size < 3); const n = r.int(2, 30) * 100, m = Math.max(...G.map(g => g[1] - g[0])), v = n * m / 100; return { q: `Share of buyers without / with a letter. Group A: ${G[0].join('% / ')}%. Group B: ${G[1].join('% / ')}%. Group C: ${G[2].join('% / ')}%. You have ${plain(n)} letters, and send all to the group in which they change most. How many <b>extra</b> buyers do you get?`, num: v, tol: .6, hint: 'Largest difference, not largest share', steps: [`Differences: ${G.map(g => g[1] - g[0]).join(', ')}`, `$${plain(n)} \\cdot ${m}\\% = ${plain(v, 0)}$`] }; } },
    { s: 'How many would have bought anyway?', make: r => { const a = r.int(6, 60), b = r.int(2, a - 1), v = 100 * b / a; return { q: `Of the customers with a coupon, ${a}% buy. Of those without one (chosen by a coin), ${b}% buy. How many percent of the used coupons went to people who would have bought anyway? (Nobody is annoyed by a coupon. One decimal.)`, num: v, tol: .06, hint: 'Share without / share with', steps: [`$${b} / ${a} = ${plain(v, 2)}\\%$`] }; } },
    { s: 'The mean of all groups', make: r => { const N = [r.int(5, 60) * 100, r.int(5, 60) * 100, r.int(5, 60) * 100], E = N.map(() => r.int(-20, 150) / 10), v = dotp(N, E) / sum(N); return { q: `The effect of a mail in three groups: ${E.map(x => fmt(x, 1)).join('; ')} points. The groups have ${N.map(x => plain(x)).join('; ')} customers. What is the average effect of all? (Two decimals.)`, num: v, tol: .011, hint: 'Weighted mean', steps: [`$(${N.map((x, i) => `${plain(x)} \\cdot (${plain(E[i], 1)})`).join(' + ')}) / ${plain(sum(N))} = ${plain(v, 3)}$`] }; } },
    { s: 'Is a mail worth it?', make: r => { const e = r.int(10, 200) / 100, g = r.int(10, 60), c = r.int(2, 60) / 100, n = r.int(2, 50) * 1000, v = n * (e * g / 100 - c); return { q: `A mail brings ${plain(e, 2)} dollars of extra sales on average. The margin is ${g}%, a mail costs ${plain(c, 2)} dollars. What do you win or lose with ${plain(n)} mails, in dollars?`, num: v, tol: 1, hint: 'n · (effect · margin − cost)', steps: [`One mail: $${plain(e, 2)} \\cdot ${plain(g / 100, 2)} - ${plain(c, 2)} = ${plain(e * g / 100 - c, 4)}$`, `All: $${plain(v, 0)}$`] }; } },
    /* Part 4: 15-19 */
    { s: 'Two layers', make: r => { const N = [r.int(2, 40) * 50, r.int(2, 40) * 50], A = [[r.int(5, 30), r.int(5, 40)], [r.int(20, 60), r.int(20, 70)]], v = ((A[0][1] - A[0][0]) * N[0] + (A[1][1] - A[1][0]) * N[1]) / sum(N); return { q: `Layer 1 (${plain(N[0])} customers): ${A[0][0]}% visit without a mail, ${A[0][1]}% with one. Layer 2 (${plain(N[1])} customers): ${A[1][0]}% without, ${A[1][1]}% with. What is the weighted effect, in points? (Two decimals.)`, num: v, tol: .011, hint: 'One effect for each layer, then the weighted mean', steps: [`Effects: ${fmt(A[0][1] - A[0][0])} and ${fmt(A[1][1] - A[1][0])}`, `$(${A[0][1] - A[0][0]} \\cdot ${plain(N[0])} + (${A[1][1] - A[1][0]}) \\cdot ${plain(N[1])}) / ${plain(sum(N))} = ${plain(v, 3)}$`] }; } },
    { s: 'The careless comparison', make: r => { const a = r.int(5, 20), b = r.int(30, 60), e = r.int(1, 12), p = r.int(1, 4) * 10, q = r.int(6, 9) * 10, w = (a * p * 1 + b * q) / (p + q) + e, o = (a * (100 - p) + b * (100 - q)) / (200 - p - q), v = w - o; return { q: `Two layers with 100 customers each. In layer 1, ${a}% visit anyway, and ${p} of the 100 get a mail. In layer 2, ${b}% visit anyway, and ${q} of the 100 get one. The mail adds ${e} ${e === 1 ? 'point' : 'points'} for everybody. Which difference do you see if you throw both layers together? (In points, two decimals.)`, num: v, tol: .011, hint: 'Mean of all with a mail, minus mean of all without one', steps: [`With: $(${p} \\cdot ${a + e} + ${q} \\cdot ${b + e}) / ${p + q} = ${plain(w, 3)}$`, `Without: $(${100 - p} \\cdot ${a} + ${100 - q} \\cdot ${b}) / ${200 - p - q} = ${plain(o, 3)}$`, `Difference: ${plain(v, 3)}`] }; } },
    { s: 'For how many does he speak?', make: r => { const p = r.int(2, 95), k = r.int(0, 1), v = k ? 100 / p : 100 / (100 - p); return { q: `Customers of this kind get a mail with a chance of ${p}%. One of them got ${k ? 'a mail' : 'no mail'}. What is his weight? (Two decimals.)`, num: v, tol: .011, hint: k ? '1/p' : '1/(1 − p)', steps: [`$1 / ${plain(k ? p / 100 : 1 - p / 100, 2)} = ${plain(v, 3)}$`] }; } },
    { s: 'A weighted mean', make: r => { const P = Array.from({ length: 3 }, () => r.pick([10, 20, 25, 40, 50, 80])), Y = P.map(() => r.int(0, 60)), W = P.map(p => 100 / p), v = dotp(W, Y) / sum(W); return { q: `Three customers got a mail. They bought for ${Y.join(', ')} dollars, and their chances of a mail were ${P.map(p => p + '%').join(', ')}. What is their mean with the weights 1/p? (Two decimals.)`, num: v, tol: .011, hint: 'Sum of weight · value, divided by the sum of the weights', steps: [`Weights: ${W.map(w => plain(w, 2)).join(', ')}`, `$${plain(dotp(W, Y), 2)} / ${plain(sum(W), 2)} = ${plain(v, 3)}$`] }; } },
    { s: 'What a missing column adds', make: r => { const e = r.int(-10, 40) / 10, b = r.int(-30, 40) / 10 || 1, d = r.int(-20, 30) / 10 || .5, v = e + b * d; return { q: `The true effect is ${fmt(e, 1)}. A column is missing in your table: each unit of it adds ${fmt(b, 1)} to the result, and people with the action have ${fmt(Math.abs(d), 1)} units ${d > 0 ? 'more' : 'less'} of it. Which effect do you see? (Two decimals.)`, num: v, tol: .011, hint: 'true effect + influence · difference', steps: [`$${plain(e, 1)} + (${plain(b, 1)}) \\cdot (${plain(d, 1)}) = ${plain(v, 2)}$`] }; } },
    /* Part 5: 20-23 */
    { s: 'The common cause in numbers', make: r => { const c = r.int(-10, 20) / 10, a = r.int(5, 30) / 10, b = r.pick([-1, 1]) * r.int(5, 30) / 10, v = c + a * b / (a * a + 1); return { q: `A common cause Z (variance 1) moves X with the strength ${plain(a, 1)} and Y with ${fmt(b, 1)}. The own noise of X has the variance 1. The true effect of X on Y is ${fmt(c, 1)}. Which slope does a regression without Z find? (Two decimals.)`, num: v, tol: .011, hint: 'c + ab/(a² + 1)', steps: [`$${plain(c, 1)} + \\frac{${plain(a, 1)} \\cdot (${plain(b, 1)})}{${plain(a, 1)}^2 + 1} = ${plain(v, 3)}$`] }; } },
    { s: 'Through the step in between', make: r => { const a = r.int(2, 30) / 10, b = r.int(2, 30) / 10, d = r.int(-10, 15) / 10, k = r.int(0, 1), v = k ? d : a * b + d; return { q: `A new plan X changes the distance Z by ${plain(a, 1)} for each unit, and each unit of Z changes the costs Y by ${plain(b, 1)}. In addition, X changes Y directly by ${fmt(d, 1)}. Which number does a regression of Y on X find ${k ? '<b>with</b> Z in the model' : '<b>without</b> Z in the model'}? (Two decimals.)`, num: v, tol: .011, hint: k ? 'Z is held still. Only the direct way is left.' : 'Both ways together: the total effect', steps: [k ? `Only the direct way: ${fmt(d, 2)}` : `$${plain(a, 1)} \\cdot ${plain(b, 1)} + (${plain(d, 1)}) = ${plain(v, 2)}$`] }; } },
    { s: 'A pattern made by choosing', make: r => { const p = r.int(10, 60), q = r.int(10, 60), all = 100 * (1 - (1 - p / 100) * (1 - q / 100)), v = 100 * q / all; return { q: `${p}% of all parcels are late, and, independent of this, ${q}% are damaged. People complain if at least one of the two happens. How many percent of <b>all</b> complaints are about damaged parcels? (One decimal.)`, num: v, tol: .06, hint: 'Damaged / (late or damaged)', steps: [`Late or damaged: $1 - ${plain(1 - p / 100, 2)} \\cdot ${plain(1 - q / 100, 2)} = ${plain(all / 100, 4)}$`, `$${plain(q / 100, 2)} / ${plain(all / 100, 4)} = ${plain(v, 2)}\\%$`] }; } },
    { s: 'How much went through it?', make: r => { const t = r.int(20, 300) / 100, d = r.int(0, 90), v0 = Math.round(t * (100 - d)) / 100, v = 100 * (1 - v0 / t); return { q: `The effect of a mail on purchases is ${plain(t, 2)} points. If the column "visit" is in the model, ${plain(v0, 2)} points are left. How many percent of the effect went through the visit? (One decimal.)`, num: v, tol: .06, hint: '1 − left / total', steps: [`$1 - ${plain(v0, 2)} / ${plain(t, 2)} = ${plain(v, 2)}\\%$`] }; } },
    /* Part 6: 24-27 */
    { s: 'Difference in differences', make: r => { const A = [r.int(20, 200), r.int(20, 200)], B = [r.int(20, 200), r.int(20, 200)], v = A[1] - A[0] - B[1] + B[0]; return { q: `Damaged parcels in a week. Depot with the new machine: ${A[0]} before, ${A[1]} after. Depot without it: ${B[0]} before, ${B[1]} after. What is the difference in differences?`, num: v, tol: .001, hint: 'Change here minus change there', steps: [`Here: ${fmt(A[1] - A[0])}, there: ${fmt(B[1] - B[0])}`, `$${A[1] - A[0]} - (${B[1] - B[0]}) = ${v}$`] }; } },
    { s: 'The world that nobody saw', make: r => { const a = r.int(50, 400), b = r.int(50, 400), d = r.int(-45, 80), v = a + d; return { q: `The region with the action had ${a} orders a day before. The region without it went from ${b} to ${b + d}. How many orders would the first region have <b>without</b> the action, if the trends are parallel?`, num: v, tol: .001, hint: 'Its own start, plus the change of the other region', steps: [`Change of the other region: ${fmt(d)}`, `$${a} + (${d}) = ${v}$`] }; } },
    { s: 'In percent, not in pieces', make: r => { const a = r.int(20, 90) * 10, b = r.int(2, 90) * 10, p = r.int(80, 170) / 100, q = r.int(80, 150) / 100, A = Math.round(a * p), B = Math.round(b * q), v = 100 * (A / a / (B / b) - 1); return { q: `A large depot with the action goes from ${a} to ${A} orders. A small one without it goes from ${b} to ${B}. The trends are parallel in <b>percent</b>. By how many percent did the action change the orders? (One decimal.)`, num: v, tol: .06, hint: 'Growth here / growth there − 1', steps: [`Growth: $${A}/${a} = ${plain(A / a, 4)}$ and $${B}/${b} = ${plain(B / b, 4)}$`, `$${plain(A / a, 4)} / ${plain(B / b, 4)} - 1 = ${plain(v, 2)}\\%$`] }; } },
    { s: 'The error of four means', make: r => { const S = Array.from({ length: 4 }, () => r.int(1, 12)), d = r.int(-40, 40) || 5, v = d / root(sum(S.map(s => s * s))); return { q: `A difference in differences is ${fmt(d)}. Its four means are independent and have the standard errors ${S.join(', ')}. How many standard errors is the result away from zero? (Two decimals.)`, num: v, tol: .011, hint: 'All four squared errors add up.', steps: [`$\\sqrt{${S.map(s => s * s).join(' + ')}} = ${plain(root(sum(S.map(s => s * s))), 3)}$`, `$${d} / ${plain(root(sum(S.map(s => s * s))), 3)} = ${plain(v, 3)}$`] }; } },
    /* Part 7: 28-31 */
    { s: 'Moved, not made', make: r => { const g = r.int(20, 400) * 10, s = r.int(5, 90), m = r.int(10, 90) / 100, k = r.int(10, 90) / 100, v = g * m - g * s / 100 * k; return { q: `An ad brings ${plain(g)} more cartons of brand A. ${s}% of them would have been cartons of brand B. You earn ${plain(m, 2)} dollars with a carton of A and ${plain(k, 2)} with one of B. What does the ad bring in total, before its own cost? (Whole dollars.)`, num: v, tol: .6, hint: 'Won with A minus lost with B', steps: [`A: $${plain(g)} \\cdot ${plain(m, 2)} = ${plain(g * m, 1)}$`, `B: $${plain(g * s / 100, 1)} \\cdot ${plain(k, 2)} = ${plain(g * s / 100 * k, 1)}$`, `Together: ${fmt(v, 0)}`] }; } },
    { s: 'Counted twice', make: r => { const e = r.int(2, 40), s = r.int(1, 30); return { q: `A new rule brings depot A ${e} more parcels per hour. Because A took good drivers from B, depot B loses ${s} parcels per hour. Which effect does the comparison A minus B show?`, num: e + s, tol: .001, hint: 'The gap grows on both sides.', steps: [`$${e} - (-${s}) = ${e + s}$`] }; } },
    { s: 'A promotion with a lower price', make: r => { const q = r.int(20, 200) * 10, f = r.int(12, 50) / 10, p = r.int(200, 400) / 100, c = Math.round(p * r.int(50, 75)) / 100, d = r.int(10, 60) / 100, a = r.int(1, 20) * 100, n = Math.round(q * f), v = n * (p - d - c) - q * (p - c) - a; return { q: `Normally you sell ${plain(q)} cartons a week at ${plain(p, 2)} dollars. Each one costs you ${plain(c, 2)}. In the week of a promotion, the price is ${plain(d, 2)} lower, you sell ${plain(n)} cartons, and the ad costs ${plain(a)} dollars. By how much does the profit change? (Whole dollars.)`, num: v, tol: 1, hint: 'New profit − old profit − cost of the ad', steps: [`New: $${plain(n)} \\cdot ${plain(p - d - c, 2)} = ${plain(n * (p - d - c), 1)}$`, `Old: $${plain(q)} \\cdot ${plain(p - c, 2)} = ${plain(q * (p - c), 1)}$`, `$${plain(n * (p - d - c), 1)} - ${plain(q * (p - c), 1)} - ${plain(a)} = ${plain(v, 1)}$`] }; } },
    { s: 'On and off by a coin', make: r => { const a = Array.from({ length: 4 }, () => r.int(60, 160)), b = Array.from({ length: 4 }, () => r.int(60, 160)), v = mean(a) - mean(b), s = root(Stat.svar(a) / 4 + Stat.svar(b) / 4); return { q: `A coin decides in each week if a new rule is on. Parcels per hour with the rule: ${a.join(', ')}. Without it: ${b.join(', ')}. How many standard errors is the difference? (With n − 1. Two decimals.)`, num: v / s, tol: .02, hint: 'Difference / √(s₁²/4 + s₂²/4)', steps: [`Difference: $${plain(mean(a), 2)} - ${plain(mean(b), 2)} = ${plain(v, 2)}$`, `Variances: ${plain(Stat.svar(a), 2)} and ${plain(Stat.svar(b), 2)}. Standard error: ${plain(s, 3)}`, `So ${fmt(v / s, 3)}`] }; } }],
  quiz: [
    { q: 'What is the effect of a mail on one customer?', opts: [['What he does with it, minus what he would do without it', 'One of the two can never be seen.'], ['What he does after the mail', 'Perhaps he would do the same without it.'], ['The difference between him and his neighbour', 'They are different people.']] },
    { q: 'You see a difference of 12. The groups would differ by 9 anyway. How large is the effect?', num: 3, tol: .001, hint: '12 − 9', why: 'Seen = effect + selection.' },
    { q: 'Why is a coin better than a careful choice of similar people?', opts: [['It also balances what nobody has measured', 'And it needs no knowledge about them.'], ['It is faster', 'Nice, but not the reason.'], ['It makes the groups exactly equal', 'Only on average.']] },
    { q: '18.3% visit with a mail, 10.6% without. A coin decided. How many extra visits do 1,000 mails bring?', num: 77, tol: .5, hint: '1,000 · 7.7%', why: '106 would have come anyway.' },
    { q: 'What is wrong with comparing people who opened the mail with people who got none?', opts: [['The reader decided to open it, not the coin', 'The curious ones are different.'], ['Nothing, this is the real effect', 'The selection is back.'], ['The groups have different sizes', 'This is no problem.']] },
    { q: 'To whom should you send a letter?', opts: [['To people who change because of it', 'This is uplift.'], ['To those with the highest probability to buy', 'They may buy anyway.'], ['To the largest group', 'Size says nothing about the effect.']] },
    { q: 'You found the best of 12 groups. What do you expect from it next time?', opts: [['An effect nearer to the mean of all', 'A part of its lead was luck.'], ['The same effect', 'It was chosen because it was high.'], ['A larger effect', 'There is no reason for it.']] },
    { q: 'People like Mr. Ito get a mail with a chance of 5%. He got one. What is his weight?', num: 20, tol: .01, hint: '1 / 0.05', why: 'He speaks for 20 people like him.' },
    { q: 'Which column must be controlled for?', opts: [['A common cause of the action and the result', 'Pattern 1.'], ['A step between the action and the result', 'You would remove the effect.'], ['Something that both of them cause', 'You would create a pattern from nothing.']] },
    { q: 'In your list, good suppliers are expensive. What may be the reason?', opts: [['You have thrown out those who were expensive and bad', 'Your own choice has made the pattern.'], ['Quality always costs money', 'Perhaps, but your list cannot show it.'], ['The table has an error', 'All numbers can be right.']] },
    { q: 'With the action: 80 → 60. Without it: 70 → 65. What is the difference in differences?', num: -15, tol: .001, hint: '−20 − (−5)', why: 'Five of the twenty would have come anyway.' },
    { q: 'What must be true for a difference in differences?', opts: [['Without the action, both groups would have changed in the same way', 'Parallel trends.'], ['Both groups start at the same number', 'The first subtraction removes this.'], ['A coin has chosen the groups', 'Then you would not need two differences.']] },
    { q: 'What was left of the "four times as much" of the juice ads?', opts: [['About 1.8 times, at the same brand and price', 'And even this was not made by a coin.'], ['Nothing', 'The ads seem to help.'], ['Exactly 4 times, only with a smaller error', 'The lower price explains a large part.']] }],
  handoff: ['p5', 'You now have all tools of this stage: classification, trees, forecasting, directions, groups, and the question of cause and effect. Time to use them. In Project 5, you get 1,000 real products and one job: a forecast for the orders of the shop. It has to be better than simple rules, in money, and you have to prove it. Good luck!'],
  figs: {
    worlds(b) { figure(b, 'Eight customers, two worlds', 'Dollars in the next two weeks (invented). Left: without a mail. Right: with a mail.'); const Y0 = [12, 55, 8, 40, 30, 62, 5, 24], D = [6, 0, 14, 2, 8, -4, 0, 6]; let k = 'boss', all = 0; const T = { boss: [0, 1, 0, 1, 1, 1, 0, 0], coin: [1, 0, 0, 1, 0, 1, 1, 0] }, say = el('<p class="say" role="status"></p>'), draw = plot(b, 280, w => { const F = frame(w, 280, [0, 8, [], ''], [0, 70, [0, 20, 40, 60], 'dollars'], 34), g = F.X(1) - F.X(0), bw = g * .34; return F.grid + Y0.map((y, i) => { const t = T[k][i], B = (v, x, on, c) => `<rect x="${x}" y="${F.Y(v)}" width="${bw}" height="${F.Y(0) - F.Y(v)}" rx="2" fill="${on ? `var(--${c})` : 'none'}" stroke="var(--${c})" stroke-width="1.5"${on ? '' : ' stroke-dasharray="3 3"'} opacity="${on || all ? 1 : .0}"/>` + (on || all ? '' : `<text x="${x + bw / 2}" y="${F.Y(3)}" text-anchor="middle" font-weight="700">?</text>`); return B(y, F.X(i) + g * .13, !t, 'teal') + B(y + D[i], F.X(i) + g * .53, t, 'hot') + `<text x="${F.X(i + .5)}" y="${F.Y(0) + 18}" text-anchor="middle">${'ABCDEFGH'[i]}</text>`; }).join(''); }, 'Pairs of bars, one of each pair can be seen', true), go = () => { draw(); const a = T[k], one = Y0.map((y, i) => y + D[i]).filter((_, i) => a[i]), no = Y0.filter((_, i) => !a[i]), s = mean(one) - mean(no), sel = mean(Y0.filter((_, i) => a[i])) - mean(no); say.innerHTML = `You see ${fmt(mean(one), 1)} − ${fmt(mean(no), 1)} = <b>${fmt(s, 1)}</b>. ${all ? `Now with both worlds: the true mean effect is <b>${fmt(mean(D), 1)}</b>. The two groups would differ by ${fmt(sel, 1)} without any mail.` : 'The other half of the table is hidden.'}`; }; b.append(legend([['Without a mail', 'var(--teal)'], ['With a mail', 'var(--hot)']]), say); controls(b, seg('Who decides', [['boss', 'The manager chooses'], ['coin', 'A coin']], k, v => { k = v; go(); }), seg('Worlds', [[0, 'What you see'], [1, 'Both worlds']], 0, v => { all = +v; go(); })); go(); },
    luck(b) { figure(b, 'How equal does a coin make them?', '2,000 invented experiments <b>without</b> any effect. How far apart are the two groups?'); let k = 1; const N = [20, 200, 2000, 20000], q = dice(17), G = Array.from({ length: 2000 }, () => gauss(q)), say = el('<p class="say" role="status"></p>'), sd = n => 40 * 2 / root(n), draw = plot(b, 260, w => { const F = frame(w, 260, [-40, 40, [-40, -20, 0, 20, 40], 'difference in dollars'], [0, 1000, [], ''], 12), H = Array(40).fill(0); G.forEach(z => { const i = Math.floor((z * sd(N[k]) + 40) / 2); if (i >= 0 && i < 40) H[i]++; }); const m = Math.max(...H), bw = (F.X(2) - F.X(0)) * .86; return F.grid + H.map((v, i) => `<rect x="${F.X(-40 + 2 * i) + 1}" y="${F.Y(v / m * 940)}" width="${bw}" height="${F.Y(0) - F.Y(v / m * 940)}" fill="var(--teal)"/>`).join(''); }, 'Bars around zero that become narrow', true), go = () => { draw(); say.innerHTML = `${fmt(N[k])} customers, half with a mail. One customer differs from the next by 40 dollars. Pure chance makes the groups differ by <b>${fmt(sd(N[k]), 1)} dollars</b> (standard deviation). ${['An effect of 5 dollars would be lost in this.', 'An effect of 5 dollars is still hard to see.', 'Now an effect of 5 dollars is clear.', 'Now you would see even an effect of 2 dollars.'][k]}`; }; b.append(say); controls(b, range('Customers', { min: 0, max: 3, value: k, show: v => fmt(N[v]) }, v => { k = v; go(); })); go(); },
    mails(b) { figure(b, 'Two mails, three kinds of customers', 'Effect compared with no mail. The lines are 95% intervals. Real experiment, 64,000 customers.'); let k = 'visit'; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 300, w => { const S = MAIL[k], top = k === 'visit' ? 17 : 3.4, lo = k === 'visit' ? -1 : -1, F = frame(w, 300, [0, 3, [], ''], [lo, top, k === 'visit' ? [0, 5, 10, 15] : [-1, 0, 1, 2, 3], k === 'visit' ? 'points' : 'dollars'], 34), g = F.X(1) - F.X(0), bw = g * .28; return F.grid + `<path d="M${F.X(0)} ${F.Y(0)}H${F.X(3)}" stroke="var(--ink)"/>` + S.map((s, i) => [1, 2].map(j => { const [v, e] = s[j], x = F.X(i + .5) + (j === 1 ? -bw - 3 : 3), c = x + bw / 2; return `<rect x="${x}" y="${F.Y(v)}" width="${bw}" height="${F.Y(0) - F.Y(v)}" rx="2" fill="var(--${j === 1 ? 'navy' : 'hot'})"/><path d="M${c} ${F.Y(v - e)}V${F.Y(v + e)}M${c - 6} ${F.Y(v - e)}h12M${c - 6} ${F.Y(v + e)}h12" stroke="var(--ink)" stroke-width="2"/>`; }).join('') + `<text x="${F.X(i + .5)}" y="${F.Y(lo) + 18}" text-anchor="middle">${['bought men’s', 'bought women’s', 'both'][i].replace('bought ', w < 480 ? '' : 'bought ')}</text>`).join(''); }, 'Bars with intervals for two mails and three groups', true), go = () => { draw(); say.innerHTML = k === 'visit' ? 'Visits: the women’s mail does almost nothing for buyers of men’s clothes (<b>1.1 points</b>). The men’s mail works for all.' : 'Money: the bars look very different, but the intervals are wide. <b>Only a few of these differences are more than luck.</b>'; }; b.append(legend([['Mail about men’s clothes', 'var(--navy)'], ['Mail about women’s clothes', 'var(--hot)']]), say); controls(b, seg('Measure', [['visit', 'Visits'], ['spend', 'Dollars']], k, v => { k = v; go(); })); go(); },
    months(b) { figure(b, 'Twelve groups, one winner', 'Effect of the men’s mail by months since the last order, with 95% intervals.'); let k = 0; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 300, w => { const m = k ? 7.7 : .77, F = frame(w, 300, [0, 13, w < 480 ? [1, 3, 5, 7, 9, 11] : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], 'months since the last order'], k ? [0, 13, [0, 4, 8, 12], 'points'] : [-2, 3, [-2, -1, 0, 1, 2, 3], 'dollars'], 34); return F.grid + `<path d="M${F.X(0)} ${F.Y(m)}H${F.X(13)}" stroke="var(--hot)" stroke-width="2" stroke-dasharray="7 5"/>` + MONTHS.map((r, i) => { const [v, e] = k ? [r[2], r[3]] : [r[0], r[1]], x = F.X(i + 1); return `<path d="M${x} ${F.Y(v - e)}V${F.Y(v + e)}" stroke="var(--teal)" stroke-width="3" opacity=".6"/><circle cx="${x}" cy="${F.Y(v)}" r="6" fill="var(--navy)"/>`; }).join(''); }, 'Points with intervals and a line for the mean', true), go = () => { draw(); say.innerHTML = k ? 'Visits: the intervals are narrow, and nearly all lie around the mean of <b>7.7 points</b>. The mail works in every month.' : 'Dollars: month 3 looks best (1.40), month 8 worst (−0.63). The mean of all is <b>0.77</b>. This is what luck looks like.'; }; b.append(legend([['Effect in one group', 'var(--navy)'], ['Mean of all', 'var(--hot)']]), say); controls(b, seg('Measure', [[0, 'Dollars'], [1, 'Visits']], 0, v => { k = +v; go(); })); go(); },
    manager(b) { figure(b, 'Compare only equals', 'Share of visits in the spoiled data. The size of a point: number of customers.'); let k = 0; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 320, w => { const F = frame(w, 320, [0, 13, w < 480 ? [1, 3, 5, 7, 9, 11] : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], 'months since the last order'], [0, 26, [0, 5, 10, 15, 20, 25], 'percent'], 34), P = (j, c) => BOSS.map(r => `<circle cx="${F.X(r[0])}" cy="${F.Y(r[j] * 100)}" r="${2 + root(r[j + 2]) / 4}" fill="var(--${c})" opacity=".85"/>`).join(''), H = (v, c) => `<path d="M${F.X(0)} ${F.Y(v)}H${F.X(13)}" stroke="var(--${c})" stroke-width="3" stroke-dasharray="8 5"/>`; return F.grid + (k ? BOSS.map(r => `<path d="M${F.X(r[0])} ${F.Y(r[1] * 100)}V${F.Y(r[2] * 100)}" stroke="var(--ink)" stroke-width="1.5"/>`).join('') : H(9.0, 'teal') + H(20.4, 'hot')) + P(1, 'teal') + P(2, 'hot'); }, 'Points for customers with and without a mail in twelve months', true), go = () => { draw(); say.innerHTML = k ? 'Inside each month the gap is smaller. Weighted mean: <b>9.0 points</b>. (Truth: 7.7. The manager also looked at two other columns.)' : 'All together: 20.4% against 9.0%, a gap of <b>11.4 points</b>. But the large red points are on the left, where everybody visits more.'; }; b.append(legend([['Without a mail', 'var(--teal)'], ['With a mail', 'var(--hot)']]), say); controls(b, seg('Comparison', [[0, 'All together'], [1, 'Month by month']], 0, v => { k = +v; go(); })); go(); },
    arrows(b) { figure(b, 'Three patterns', 'X: the action. Y: the result. Z: the third thing. All strengths are 1.'); const T = { fork: ['Common cause', ['zx', 'zy'], 0, .5, 0, ['Recent order', 'Mail', 'Visit']], chain: ['Step in between', ['xz', 'zy'], 1, 1, 0, ['Visit', 'Mail', 'Purchase']], coll: ['Common result', ['xz', 'yz'], 0, 0, -.5, ['In your list', 'Low price', 'Quality']] }; let k = 'fork', c = 0; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 250, w => { const cx = w / 2, dx = Math.min(w / 2 - 62, 190), P = { x: [cx - dx, 190], y: [cx + dx, 190], z: [cx, 56] }, A = (a, d, col) => { const L = Math.hypot(d[0] - a[0], d[1] - a[1]), u = [(d[0] - a[0]) / L, (d[1] - a[1]) / L], s = [a[0] + u[0] * 36, a[1] + u[1] * 36], e = [d[0] - u[0] * 40, d[1] - u[1] * 40]; return `<path d="M${s}L${e}" stroke="var(--${col})" stroke-width="4"/><path d="M${e[0] + u[0] * 8} ${e[1] + u[1] * 8}l${-u[0] * 15 - u[1] * 8} ${-u[1] * 15 + u[0] * 8}l${u[1] * 16} ${-u[0] * 16}Z" fill="var(--${col})"/>`; }, N = (p, n, t, on) => `<circle cx="${p[0]}" cy="${p[1]}" r="30" fill="var(--${on ? 'hot' : 'navy'})"/><text x="${p[0]}" y="${p[1] + 6}" text-anchor="middle" font-weight="700" style="fill:var(--bg);font-size:18px">${n}</text><text x="${p[0]}" y="${p[1] + (n === 'Z' ? -37 : 50)}" text-anchor="middle" font-weight="650">${t}</text>`, t = T[k]; return t[1].map(q => A(P[q[0]], P[q[1]], 'teal')).join('') + N(P.z, 'Z', t[5][0], c) + N(P.x, 'X', t[5][1]) + N(P.y, 'Y', t[5][2]) + `<text x="${cx}" y="196" text-anchor="middle" font-weight="700">you find ${fmt(t[3 + c], 1)}</text>`; }, 'Three circles with arrows', true), go = () => { draw(); const t = T[k], ok = Math.abs(t[3 + c] - t[2]) < .01; say.innerHTML = `True effect of X on Y: <b>${t[2]}</b>. The regression ${c ? 'with' : 'without'} Z finds <b>${fmt(t[3 + c], 1)}</b>. ${ok ? 'Right.' : '<b>Wrong!</b>'} ${{ fork: c ? 'Inside a layer of Z, nothing is left.' : 'Z moves both, and it looks as if X did something.', chain: c ? 'You have removed the way in which X works.' : 'The whole way through Z is counted, as it should be.', coll: c ? 'You have made a connection that does not exist.' : 'X and Y have nothing to do with each other, and you see it.' }[k]}`; }; b.append(say); controls(b, seg('Pattern', Object.entries(T).map(([i, t]) => [i, t[0]]), k, v => { k = v; go(); }), seg('Control', [[0, 'Leave Z out'], [1, 'Control for Z']], 0, v => { c = +v; go(); })); go(); },
    water(b) { figure(b, 'The world without new water', 'Deaths by cholera for 10,000 people in south London.'); let k = 0; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 300, w => { const F = frame(w, 300, [1848, 1855.6, [1849, 1854], '', v => String(v)], [60, 160, [60, 80, 100, 120, 140, 160], 'deaths'], 40), L = (a, c, col, d) => `<path d="M${F.X(1849)} ${F.Y(a)}L${F.X(1854)} ${F.Y(c)}" stroke="var(--${col})" stroke-width="3.5"${d ? ' stroke-dasharray="7 6"' : ''}/><circle cx="${F.X(1849)}" cy="${F.Y(a)}" r="6" fill="var(--${col})"/><circle cx="${F.X(1854)}" cy="${F.Y(c)}" r="6" fill="var(--${col})"/>`; return F.grid + `<path d="M${F.X(1852)} ${F.Y(60)}V${F.Y(160)}" stroke="var(--line)" stroke-width="2"/><text x="${F.X(1852) - 7}" y="${F.Y(66)}" text-anchor="end">new pipe 1852</text>` + L(134.9, 146.6, 'hot') + (k ? L(130.1, 141.9, 'soft', 1) : '') + L(130.1, 84.9, 'teal') + (k ? `<path d="M${F.X(1854) + 13} ${F.Y(141.9)}V${F.Y(84.9)}" stroke="var(--ink)" stroke-width="2.5"/><text x="${F.X(1854) + 20}" y="${F.Y(113)}" font-weight="700">−57</text>` : ''); }, 'Lines of two groups of districts', true), go = () => { draw(); say.innerHTML = k ? 'Dashed: the 16 districts, if they had changed like their neighbours (+11.8). The distance to the truth is the effect: <b>57 deaths less</b> for 10,000 people.' : 'Before the change, both groups were nearly equal. After it, one line rises and the other one falls.'; }; b.append(legend([['Only the old water', 'var(--hot)'], ['Partly the new water', 'var(--teal)']]), say); controls(b, seg('Show', [[0, 'What happened'], [1, 'Without the new water']], 0, v => { k = +v; go(); })); go(); },
    ladder(b) { figure(b, 'What is left of the wonder?', 'How many times as many cartons in weeks with an ad? 11 brands, 16 weeks.'); const S = [['Simple comparison', 4.06, 'You compare all weeks with an ad with all weeks without one.'], ['Same brand', 3.58, 'Some brands advertise more, and sell more anyway.'], ['Same brand, same price', 1.76, 'The lower price did a large part of the work.'], ['And the same week', 1.71, 'Weeks differ, too: holidays, weather. This changes little.']]; let k = 0; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 236, w => { const L = w < 480 ? 0 : 190, X = v => L + v / 4.6 * (w - L - 10); return (L ? `<path d="M${X(1)} 4V226" stroke="var(--ink)" stroke-dasharray="4 4"/>` : '') + S.map(([t, v], i) => { const y = 8 + i * 56, on = i <= k; return on ? (L ? `<text x="0" y="${y + 26}">${t}</text><rect x="${X(0)}" y="${y}" width="${X(v) - X(0)}" height="38" rx="4" fill="var(--${i === k ? 'hot' : 'teal'})"/><text x="${X(v) + 7}" y="${y + 25}" font-weight="700">${fmt(v, 1)}×</text>` : `<text x="0" y="${y + 9}">${t}</text><rect x="0" y="${y + 16}" width="${X(v)}" height="24" rx="4" fill="var(--${i === k ? 'hot' : 'teal'})"/><text x="${X(v) + 7}" y="${y + 33}" font-weight="700">${fmt(v, 1)}×</text>`) : `<text x="0" y="${y + (L ? 26 : 9)}" opacity=".55">${t}: ?</text>`; }).join(''); }, 'Bars that become shorter step by step', true), go = () => { draw(); say.innerHTML = `${S[k][0]}: <b>${fmt(S[k][1], 1)} times</b>. ${S[k][2]} ${k === 3 ? 'What no table shows: why the manager chose these weeks.' : ''}`; }; b.append(say); controls(b, range('Compare more and more equal weeks', { min: 0, max: 3, value: 0, show: v => 'step ' + (v + 1) }, v => { k = v; go(); })); go(); } } }; }
