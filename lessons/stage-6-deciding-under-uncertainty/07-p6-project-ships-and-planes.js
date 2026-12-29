/* Project 6: orders by ship and by plane for 1,000 real products of the British online shop (shop.csv, source `rt2`). The people, the ships, the costs and the flight are invented. Data and simulator: data/p6-ships.js. */
{ const R = String.raw, { sum, mean } = Stat, IMP = 'import numpy as np\nimport pandas as pd\n', pc = (x, d = 0) => fmt(x * 100, d) + '%', pos = x => Math.max(0, x),
  tab = (h, rows) => `<div class="scroll"><table>${h.some(Boolean) ? `<thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead>` : ''}<tbody>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,
  DATE = t => new Date(Date.UTC(2009, 11, 7 + 7 * t)).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }),
  /* working weeks: level, missing, shelf, lines (pounds, 14 weeks, mean of 20 years of ships) */
  LEV = [[.35, 118576, 90101, 6848], [.4, 113736, 93012, 7020], [.45, 109252, 96222, 7010], [.5, 105118, 99802, 7109], [.55, 98115, 105952, 6968], [.6, 91878, 112978, 7068], [.65, 86114, 121038, 7042], [.7, 76599, 137283, 7017], [.75, 66593, 158504, 6889], [.8, 58661, 184032, 6539]],
  /* rule: [working weeks, autumn], each [missing, shelf, lines, planes] */
  RULES = [['Textbook, z = 0', [103987, 134803, 7294, 0], [244829, 138066, 16011, 0]], ['Ms. Green, 8 weeks', [111339, 99450, 6477, 0], [248719, 136886, 12795, 0]], ['New, ships only', [105118, 99802, 7109, 0], [203074, 146658, 13489, 0]], ['Ms. Green + planes', [73822, 102369, 11794, 19649], [151103, 139869, 24209, 48099]], ['New + planes', [68308, 103326, 12068, 19360], [123058, 151512, 22216, 39352]]],
  /* the bill of the autumn in 200 possible years of ships, in thousand pounds: Ms. Green, new with ships only, new with planes */
  LUCK = [[388,380,409,385,454,455,388,388,396,389,392,417,396,373,399,381,394,406,389,390,394,412,384,387,388,389,414,395,372,399,403,423,402,420,396,390,422,420,397,414,436,392,387,440,415,420,393,414,384,432,386,380,402,408,382,405,422,384,415,416,415,418,383,394,413,384,394,407,381,386,387,398,453,417,396,396,418,384,384,431,419,396,423,408,394,400,392,449,405,401,419,399,378,430,394,418,389,419,441,384,399,431,400,419,381,403,419,418,378,380,412,390,404,415,419,392,382,383,439,401,376,408,393,386,386,422,417,392,403,414,381,404,388,440,409,420,378,395,418,407,409,390,384,408,441,374,400,436,383,405,443,414,434,412,375,379,454,403,387,395,439,389,404,393,443,379,409,394,398,427,381,402,383,397,389,437,387,421,380,403,385,393,421,384,425,396,398,405,413,402,394,418,424,453,392,449,442,418,394,418],[355,345,378,348,410,415,353,353,356,351,358,388,361,340,365,346,362,369,355,356,351,378,350,357,352,358,380,361,337,362,367,390,365,384,359,350,380,388,366,371,395,358,354,400,381,390,354,380,348,392,353,345,367,371,345,373,394,343,377,382,384,383,347,357,372,346,358,374,348,346,349,367,413,384,357,361,392,347,347,396,387,358,398,382,358,360,355,411,364,365,381,359,341,389,359,384,350,388,398,346,361,398,364,385,346,367,388,380,342,344,381,355,369,374,387,358,347,348,397,367,339,379,362,350,351,392,385,354,364,380,347,365,356,396,378,387,342,359,377,378,376,351,348,380,402,338,367,389,347,368,401,379,396,381,340,345,414,371,351,359,395,356,373,356,403,341,385,363,362,396,346,368,347,361,355,396,358,381,345,371,349,355,386,344,395,360,365,377,382,372,359,380,386,419,354,408,401,387,361,378],[332,326,349,327,368,370,329,328,326,331,332,349,335,323,331,328,338,338,332,331,323,345,328,335,331,334,346,335,322,333,337,349,340,349,337,326,342,351,336,342,359,333,331,361,344,355,329,344,327,350,331,326,337,337,327,343,353,324,343,347,347,347,328,332,339,326,335,343,327,327,326,343,372,346,336,335,355,326,325,352,353,334,354,351,333,330,333,368,335,337,345,336,324,351,333,344,327,350,359,326,334,356,339,346,328,339,349,345,327,328,345,330,340,341,347,334,327,330,361,336,323,349,334,329,333,349,345,333,335,348,324,338,335,360,346,347,328,333,345,350,346,330,325,350,363,323,340,357,326,338,362,348,353,351,324,326,365,338,331,333,359,331,342,331,361,320,348,338,335,350,327,339,326,337,325,355,334,343,327,339,330,330,350,325,353,334,338,343,348,334,333,346,348,370,329,365,357,350,337,344]],
  /* one product through the 40 weeks: the same steps as year() in warehouse.py */
  TRIPS = [[4, 4, 6, 4, 5, 5, 6, 5, 5, 5], [9, 6, 4, 5, 5, 4, 5, 5, 5, 5], [5, 4, 4, 6, 4, 5, 9, 6, 5, 7], [5, 6, 5, 5, 5, 5, 4, 6, 5, 6]],
  GOODS = [['Red bowl', 36], ['Doormat', 719], ['Jumbo bag', 920]],
  PATH = (() => { const memo = {}; let S, Q; return (row, rule, trip) => memo[[row, rule, trip]] ??= (() => { S ??= Store.files['shop.csv'].trim().split('\n').slice(1).map(l => l.split(',')); Q ??= Store.files['tenweeks.csv'].trim().split('\n').map(l => l.split(',')); const w = S[row].slice(4).map(Number), price = +S[row][3], win = (a, b) => sum(w.slice(a, b)), use = (win(56, 64) / 8 + win(38, 64) / 26) / 2 + .5, at = t => +Q[row + 1][Q[0].indexOf('q50_' + t)]; let shelf = Math.round(6 * use); const come = { 66: Math.round(4 * use) }, out = [], bill = [0, 0, 0, 0]; for (let t = 64; t < 104; t++) { shelf += come[t] || 0; delete come[t]; const j = (t - 64) / 4; if (Number.isInteger(j)) { const want = rule ? Math.max(at(t), +Q[row + 1][Q[0].indexOf('q35_' + t)]) : win(t - 8, t), o = pos(Math.ceil(want - shelf - sum(Object.values(come)) - 1e-9)), a = t + TRIPS[trip][j]; if (t >= 84 && o) bill[2] += 5; come[a] = (come[a] || 0) + o; } if (rule === 2) { let f = pos(Math.ceil(.8 * (win(t - 4, t) / 4 + win(t - 13, t) / 13) - shelf - (come[t + 1] || 0) - 1e-9)); if (.25 * price * f <= 5) f = 0; if (t >= 84 && f) { bill[2] += 5; bill[3] += .15 * price * f; } if (f) come[t + 1] = (come[t + 1] || 0) + f; } const m = pos(w[t] - shelf); const open = shelf; shelf = pos(shelf - w[t]); if (t >= 84) { bill[0] += .4 * price * m; bill[1] += .025 * price * shelf; } out.push([t, open, shelf, m]); } return { out, bill }; })(); })();
Lessons.p6 = { code: 'P6', title: 'Project: a rule for a whole year', lead: 'The goods of the shop come by ship, and nobody knows how long the ship will wait in front of the harbor. You build a warehouse in the computer, let three ordering rules live in it week by week, find out why the famous formula is wrong here, and use a plane to repair the mistakes of the ship. At the end, one page for the owner, with an honest answer to the question: "How sure are you?"', strands: {},
  days: [
    ['Listen and count', ['brief', 'ships'], 50, 'You will know what is decided when, and how long an order must last.'],
    ['A warehouse in the computer', ['six', 'trust'], 80, 'You will build a simulator, check it by hand, and know when you may believe it.'],
    ['Two old rules', ['cover', 'book'], 65, 'You will give the rule of Ms. Green and the rule of the textbook a fair chance.'],
    ['The new rule', ['ten', 'level', 'oneway', 'plane'], 95, 'You will turn a forecast into orders, and add a second chance.'],
    ['Choose, then open the envelope', ['choose', 'envelope'], 60, 'You will write down your rule, and see it in an autumn that it does not know.'],
    ['How sure are you?', ['luck', 'strike'], 75, 'You will separate three kinds of luck, and break your own rule on purpose.'],
    ['Convince and write', ['monday', 'talk', 'picture', 'write', 'grade'], 95, 'You will prepare the first Monday, answer five hard sentences, and write one page.']],
  sections: [
  { id: 'brief', lens: 'sc', title: 'The assignment', html: R`
<p>Mr. Hall from project 5 writes again. {{rt2}} "Your order list works, but you have calculated with a lie, and it was mine. I told you that the goods come <b>at once</b>. They do not, because they come by ship. An order from today is on the shelf in five weeks, or in nine! Ms. Green therefore keeps goods for ten weeks, and in autumn, the shelves are empty all the same. Please tell me <b>which rule we should use</b>, all year long. And tell me <b>how sure you are</b>, because the bank has asked."</p>
<p>One word in his letter has changed since project 5. There he wanted to know how to order next Monday. Now he wants a <b>rule</b>, something that works on every Monday, also on those that nobody has seen. You call, ask, and write down:</p>
${tab(['', ''], [['Ship', 'Every fourth Monday, one order for all products. All goods of one order travel on one ship'], ['Travel', 'Three weeks at sea, and then a wait in front of the harbor. There is a list of the last 40 ships'], ['Plane', 'Ms. Green has used it twice: "terribly expensive". It leaves every Monday, arrives after one week, and costs 15% of the price of the goods'], ['One piece too few', 'The sale is lost: 40% of the price'], ['One piece on the shelf', '2.5% of the price for each week'], ['Each line on an order', '5 pounds for unpacking and booking'], ['Today', 'Order until there are goods for ten weeks, on the shelf and on the ships together']])}
<p>The sales are real, from the same 1,000 products. The people, the ships, the plane and the costs are invented.</p>
<p>Before you calculate anything, use R11: what is decided <b>now</b>, and what can wait? The ship order is made now, for weeks that nobody can see. The plane can wait until you see the hole. You will need both, and you will need them in this order.</p>
<div data-ask="0"></div>` },
  { id: 'ships', lens: 'data', title: '1. How long must an order last?', html: R`
<p>You cannot build a rule before you know what it has to bridge. Ask the list of the 40 ships.</p>
<div data-run="0"></div>
<p>The average trip takes 5.6 weeks, so it is tempting to order for 5.6 weeks. But the order of today must not only last until its own ship arrives. It must last until the <b>next</b> order arrives, because before that, nothing can help you. That is one trip and four more weeks, so <b>9.6 weeks</b>. This is the "ten weeks" of Ms. Green, and you know it from S7 as the lead time and the time between two orders. She has never read the formula. She has learned it from empty shelves.</p>
<p>One of five ships is later than six weeks. And if a ship is late, it is late for <b>all</b> products at the same time. Remember the consultant in R11, who drew everything separately? Here, he would draw 1,000 different travel times for one ship, and every bad day would disappear in the average. In our simulation, one ship gets one travel time.</p>
<div data-ask="1"></div>` },
  { id: 'six', lens: 'math', title: '2. Six weeks by hand', html: R`
<p>A rule for the whole year, late ships, lost sales, 1,000 products that share a ship: no formula of this course can hold all of it. So we will simulate. But before you write a simulator, do its work once with a pencil. Only then will you know what the program should do.</p>
<p>Take one product with a price of 10 pounds. On the shelf are 30 pieces, and on a ship 20, arriving in week 3. The rule wants 70 pieces, on the shelf and on the ships together. A new order travels for 4 weeks, and order days are the weeks 1 and 5. Cover the table, and fill in the first two weeks yourself.</p>
${tab(['Week', 'Arrives', 'Ordered', 'Demand', 'Sold', 'Missing', 'Shelf on Sunday'], [['1', '', '70 − 30 − 20 = 20', '12', '12', '', '18'], ['2', '', '', '20', '18', '2', '0'], ['3', '20', '', '15', '15', '', '5'], ['4', '', '', '8', '5', '3', '0'], ['5', '20', '70 − 20 = 50', '11', '11', '', '9'], ['6', '', '', '10', '9', '1', '0']])}
<p>Six pieces are missing, and this costs $6 \cdot 0.40 \cdot 10 = 24$ pounds. On the Sundays, there are $18 + 5 + 9 = 32$ pieces, and this costs $32 \cdot 0.025 \cdot 10 = 8$ pounds.</p>
<p>The order of the steps inside a week is a decision, too. Here: the ship is unloaded, then you order, then the customers come, and on Sunday you count. If you change it, the numbers change. Write it down in one sentence, so that everybody can check it.</p>
<div data-run="1"></div>
<div data-fig="shelf"></div>
<p>The picture shows the same steps for three real products, over 40 weeks. Look at the doormat in autumn. Ms. Green orders what she has sold in the last eight weeks, and in summer that was nearly nothing. (Did nobody want doormats in August, or was the shelf of the real shop empty? The data cannot say. It is the warning of project 5.)</p>
<div data-ask="2"></div>` },
  { id: 'trust', lens: 'tech', title: '3. May you believe it?', html: R`
<p>The file <code>warehouse.py</code> does the same for 1,000 products, in a few milliseconds. It is wonderful, but it is also dangerous. A simulator always gives a number, and it never says "this is wrong". All decisions of this project will stand on it, so test it before you use it (R9):</p>
<ol><li><b>By hand.</b> The six weeks above. ✓</li>
<li><b>Nothing disappears.</b> Pieces at the beginning + everything that arrived − everything that was sold = pieces at the end.</li>
<li><b>Extremes.</b> If you want 0 pieces, all sales are lost in the end. If you want a million, nothing is missing, and the shelf costs a fortune.</li>
<li><b>The future is locked.</b> A rule for Monday $t$ sees only weeks up to $t$. All forecasts were trained in this way.</li></ol>
<p>Now a fair fight needs two more rules. The first six weeks do not count, because in them everybody lives from old ships that somebody else has ordered (the warm-up of R9). We work with the <b>14 weeks from 11 April to 17 July 2011</b>. The 20 weeks from 18 July to 4 December go into the <b>envelope</b>.</p>
<p>And every rule meets the <b>same ships</b>. We draw 20 possible years of ships from the list, and each rule must live through all of them. Then no rule wins because it had the better weather. (Common random numbers, R9.)</p>
<div data-ask="3"></div>` },
  { id: 'cover', lens: 'sc', title: '4. Ms. Green', html: R`
<p>The first candidate is the rule that you want to replace. Treat it with respect. It is easy to understand, and it is used in many warehouses: "Keep goods for ten weeks." In the language of the project: wanted stock = 10 times the usual week, and the usual week is the average of the last eight. As in project 5, first give the simple rule its best number. You expect 10, or perhaps 9.6.</p>
<div data-run="2"></div>
<p>With <b>eight</b> weeks, the bill falls from 225,000 to <b>217,000 pounds</b>. This is less than 9.6, although every ship needs 9.6! In spring, the sales were flat, and the shelf is expensive. It pays to run out sometimes. Keep this in mind. We will meet the same surprise with the new rule, and there it will be larger.</p>
<div data-ask="4"></div>` },
  { id: 'book', lens: 'math', title: '5. The textbook', html: R`
<p>The second candidate comes from this course. "Eight weeks for everything" treats a steady product and a wild one in the same way. S7 can do better. It gave you a formula: the mean demand until the next ship, and a safety stock on top. With uncertain ships, two variances are added:</p>
$$\text{wanted} = m H + z \sqrt{H \sigma^2 + m^2 \sigma_L^2}, \qquad H = 5.6 + 4 = 9.6$$
<div data-run="3"></div>
<p>The formula <b>loses</b> against Ms. Green, with every $z$. It costs 246,000 pounds without any safety stock, and 296,000 with the famous 80%. Is S7 wrong? The proof was right, and the numbers are calculated correctly, so look at the conditions. The formula needs a world that stands still, with the same mean and the same variance every week. This shop does not stand still. We look back at 26 weeks, and in April this includes the last Christmas. So the mean is too high, and the variance is much too high.</p>
<p>A formula is a promise with conditions. In the exam, the conditions are printed in the question, but in a company, you must check them yourself.</p>
<div data-ask="5"></div>` },
  { id: 'ten', lens: 'data', title: '6. A forecast for ten weeks', html: R`
<p>The textbook has failed because it looked back. So the new rule must look forward. We take the trees of R12, trained again, but for the next <b>ten</b> weeks and not for four. (Ten is 9.6, rounded up.) They give four levels for each product: 35%, 50%, 65% and 80%. It has been done for you for all ten order days, always only with the weeks before.</p>
<p>First question, before any order: is the promise true?</p>
<div data-run="4"></div>
<p>The model promised 50% and reached 51%, and it promised 80% and reached 80%. So the curve is honest (R12). But we can only check three Mondays, because the ten weeks of the later ones reach into the envelope.</p>
<div data-ask="6"></div>` },
  { id: 'level', lens: 'math', title: '7. 80%, says the formula', html: R`
<p>With an honest curve and clear prices, you only have to read the order now. Which level? R12 has the answer. A missing piece costs 40, while a piece too many waits four weeks and costs $4 \cdot 2.5 = 10$. So the level is $\frac{40}{40 + 10} = 80\%$. It seems that nothing can go wrong.</p>
<div data-run="5"></div>
<p>Before you look at the bars, go once through the reasons for 80% again. Is there a word in them that is not true for a shelf that lives for years?</p>
<div data-fig="level"></div>
<p>The best level lies near <b>50 to 60%</b>. At 80%, the bill is 249,000 pounds, 37,000 more than at 50%. So the formula is wrong, although both of its inputs are right! This is worse than the failure of the textbook. There, the data did not fit, but here everything seems to fit.</p>
<div data-ask="7"></div>` },
  { id: 'oneway', lens: 'math', title: '8. You can order, but you cannot un-order', html: R`
<p>So the mistake must be in the question itself. The formula was made for <b>one</b> order: a coat, a Christmas tree. After the season, everything begins again from zero. The word that is not true is "four weeks". Our orders form a chain. What is too much today is still there next month.</p>
<p>You may answer: "Then the next order simply becomes smaller, and all is well." For most products, this is so. But forecasts change. In March, the model says 500 for a product, and you order up to 500. In April, it has learned more, and says 300, but you cannot order minus 200. So the 200 pieces wait, not for four weeks, but until they are sold, perhaps for half a year. If the forecast moves up, you follow, and if it moves down, you cannot. <b>The street has only one direction.</b> And the higher the level, the more often you are above the next target.</p>
<p>The program has shown it for one Monday: at 80%, there are goods for 68,000 pounds more than wanted, at 50% for 19,000. So a piece too many costs much more than 10% of its price, and the right level is lower.</p>
<p>You could now build a better formula. Bellman (R10) would do it for one product. For 1,000 products with moving forecasts, the honest way is shorter: <b>take the form from the theory, and the number from the simulation.</b> The theory has told us to order up to a level of the curve. The simulation tells us which one.</p>
<p>Between 50% and 60%, the bill is almost the same. We take <b>50%</b>, because it needs less money on the shelf.</p>
<div data-ask="8"></div>` },
  { id: 'plane', lens: 'sc', title: '9. The second chance', html: R`
<p>At 50%, the shelf will often be empty before the next ship. Can we do something then? So far, the ship decides everything, ten weeks in advance. Now the plane. It is six times as expensive as a week on the shelf. But it has one great advantage: you use it only when you <b>see</b> the hole. It is the second stage of R11.</p>
<p>When does a flight pay? A missing piece costs 40, a flight 15. So a flight pays if the piece will be needed with a chance of more than $\frac{15}{40}$, about 38%, a little more with the week on the shelf. So do not wait for the empty shelf. Fly as soon as the next two weeks look bad: if there is less on the shelf than $k$ times two usual weeks, fill it up to there.</p>
<div data-run="6"></div>
<p>With $k = 0.8$, the bill falls from 212,000 to <b>203,000 pounds</b>. 19,000 pounds go to the airline, and 37,000 pounds of sales are saved. The "terribly expensive" plane is cheap, because it carries only what is needed. Ms. Green was right about the price of a flight, and wrong about the price of a rule with flights.</p>
<p>And did you see the last line? Her old rule, with planes, reaches 208,000, without any forecast and without any tree. An honest analyst does not hide this line.</p>
<div data-ask="9"></div>` },
  { id: 'choose', lens: 'sc', title: '10. Write down your rule', html: R`
<p>You have everything that the working weeks can teach. Before the envelope, write your rule in four lines, so that Ms. Green could do it without you. If you cannot say it in four lines, it is not a rule yet. Here is an example:</p>
<ol><li>Every fourth Monday: for each product, order by ship until shelf and ships together reach the 50% forecast for ten weeks.</li><li>Every Monday: if the shelf and the arrivals of the next week are below 0.8 times two usual weeks, fly the rest.</li><li>No flight if it saves less than the 5 pounds of its line.</li><li>If the forecast is missing: the sales of the last eight weeks.</li></ol>
<p>Then write down your expectation. In the working weeks, the new rule was only 2% better than Ms. Green without planes, and 7% with planes. Do you expect more or less in autumn? And why?</p>
<div data-essay="0"></div>
<div data-ask="10"></div>` },
  { id: 'envelope', lens: 'data', title: '11. The envelope', html: R`
<p>Twenty weeks, from 18 July to 4 December. No rule and no number has ever seen them.</p>
<div data-run="7"></div>
<div data-fig="rules"></div>
<p>Ms. Green costs 398,000 pounds in 20 weeks, and the textbook 399,000. The new rule costs 363,000 with ships only, and <b>336,000</b> with planes. This is 62,000 pounds less, or 16%. Of 100 pounds that the customers want to spend, the shop now gets 80, while before it was 60. In spring, looking back was nearly as good as looking forward. In autumn it is not.</p>
<p>And the most useful line of the table is a small one. <b>Ms. Green with planes costs 363,000.</b> So planes without a forecast save as much as a forecast without planes, 35,000 pounds each. But the planes can begin <b>next Monday</b>, with her own rule and a pocket calculator.</p>
<p>The two wins cannot be added. $35 + 35 = 70$, but together they save only 62, because a better ship order leaves less work for the plane.</p>
<div data-ask="11"></div>` },
  { id: 'luck', lens: 'data', title: '12. Three kinds of luck', html: R`
<p>"How sure are you?", asks the bank. It is the best question of the whole letter. Do not answer with one number. There are three different kinds of luck in your result, and they behave differently:</p>
<ol><li><b>The ships.</b> Your 20 years could be lucky ones. This can be simulated: take 200.</li>
<li><b>The products.</b> With other products of the same kind, the win would be different. Draw them again (T10).</li>
<li><b>The autumn.</b> There was only one. No computer can draw another one for you.</li></ol>
<div data-run="8"></div>
<div data-fig="luck"></div>
<p>In all 200 years of ships, the new rule is better, by at least 50,000 pounds. With the luck of the products, the win lies between 45,000 and 89,000. And look at the bad years: the average of the worst tenth falls from 444,000 to 362,000 pounds. This is the CVaR of R11, and the bank will like it more than the mean. The plane is also an <b>insurance</b>: the bills of the new rule lie much closer together.</p>
<p>For the third kind, there is only one honest sentence. Write it on the page: "We have tested one autumn. If the next one is very different, the numbers change."</p>
<div data-ask="12"></div>` },
  { id: 'strike', lens: 'sc', title: '13. Break your own rule', html: R`
<p>All these years of ships came from the list of the last 40. What is not in the list cannot come out of the computer. Somebody will ask: "And if there is a strike in the harbor?" Be faster. Break your own rule before the meeting.</p>
<div data-run="9"></div>
${tab(['20 weeks, 1,000 pounds', 'Normal', 'One ship: 13 weeks', 'Demand + 30%', 'All ships: 4 weeks'], [['Ms. Green', '398', '410', '529', '368'], ['New, ships only', '363', '384', '480', '332'], ['New, with planes', '<b>336</b>', '<b>346</b>', '<b>439</b>', '<b>318</b>']])}
<p>The new rule stays the best one in every test. The strike costs it 10,000 pounds. If the demand grows by 30% and no forecast has seen it, all rules suffer. The difference becomes even larger, because the planes see the growth after two weeks. A forecast can be wrong for a whole season. A rule that looks at the shelf every Monday notices it.</p>
<p>The last column is a gift for the next meeting with the shipping company. A ship that <b>always</b> needs four weeks is worth 18,000 pounds in 20 weeks, if you use the new rule. If the faster harbor costs less than this, take it. You know from R3 that such a number is worth more than a complaint.</p>
<div data-ask="13"></div>` },
  { id: 'monday', lens: 'tech', title: '14. The first Monday', html: R`
<p>Now leave the 200 years and think of one morning. What does Ms. Green see on Monday, 18 July? She sees one table with two columns, ship and plane.</p>
<div data-run="10"></div>
<p>Look at the first line with human eyes. It is a set of baking cases. Usually the shop sells 100 or 200 a week, and now the model wants 4,600 for ten weeks. Is this a real trend, or one large customer who will not come back (project 5)? The model cannot know, but a telephone call can tell you. So the list goes to Ms. Green, sorted by money, and she looks at the first 30 lines.</p>
<p>And a rule must be looked after. The shelf in the computer can be wrong, the ships can become slower, the world can change. Each line of this plan watches one of these things:</p>
${tab(['When', 'What'], [['Every Monday, 7:30', 'Count check: is the shelf in the computer the shelf in the warehouse? Ten products by hand, each week others'], ['8:00', 'The plane list. Usually about 100 lines'], ['Every fourth Monday, 9:00', 'The ship list. Ms. Green looks at the first 30 lines. Each change gets one word as a reason'], ['When a ship arrives', 'Write down its travel time. After 20 ships, compare with the old list'], ['Every quarter', 'Play the last 13 weeks again, with the old rule and the new one. If the old rule wins twice, call me']])}
<div data-ask="14"></div>` },
  { id: 'talk', lens: 'sc', title: '15. The lady from the bank', html: R`
<p>Mr. Hall takes you to the bank. Ms. Diaz gives the shop its credit, and she has read many reports. She does not want to hear how the trees work. She wants to know what can go wrong, and whether you know it, too. For each of her sentences, choose the answer that you would give.</p>
<div data-fig="talk"></div>
<div data-essay="1"></div>` },
  { id: 'picture', lens: 'data', title: '16. One chart', html: R`
<p>One chart fits on the page. It must show two things: how much is saved, and that lost sales are the largest part of the bill. Two things are the limit. Everything else that you have found is true and interesting, but it stays at home.</p>
<div data-run="11"></div>
<div data-ask="15"></div>` },
  { id: 'write', lens: 'sc', title: '17. Write the page', html: R`
<p>The page is for Mr. Hall, with at most 350 words, in English, and the bank will read it, too. He asked two questions, "which rule" and "how sure". The page must answer both, and the first one in the first two sentences:</p>
<ol><li>The answer in two sentences: which rule, from when on.</li><li>What it saves, and against what: 20 weeks of autumn, the same ships for all rules.</li><li>Two steps: planes from next Monday on, the forecast in one or two months. What each step brings alone, and both together.</li><li>How sure you are: ships, products, and the one autumn.</li><li>What happens in a strike.</li><li>What you do not know: sold is not wanted, the prices are estimates, and the price of the flight has only been asked twice.</li><li>What you need: one decision, a price list from the airline, and a date for the next look.</li></ol>
<p>Here are the numbers for the page, for the 20 autumn weeks. Ms. Green costs 398,000 pounds, and with planes 363,000. The new rule costs 363,000 with ships only, and 336,000 with planes. The worst tenth of the years costs 444,000 before and 362,000 after.</p>
<div data-fig="paper"></div>` },
  { id: 'grade', lens: 'sc', title: '18. Check yourself', html: R`
<p>Today you know too much to judge your page. Read it tomorrow morning, once, as Ms. Diaz. Then tick what is really there.</p>
<div data-fig="rubric"></div>` }],
  mine: [[R`Explain it`, R`Explain to Ms. Green why the correct formula gave the wrong level. Use the sentence "you can order, but you cannot un-order", and one product as an example.`], [R`Use it`, R`Where in your life do you decide early and cheaply, and where late and expensively? Find one case in which a small late correction would allow you to plan less carefully at the beginning.`], [R`Doubt it`, R`Your result has three kinds of luck, and one of them cannot be simulated. Write the sentence that you would say to the bank about the third one, without hiding it and without making your work small.`]],
  asks: [
    { q: 'Which decision can wait until you see more?', opts: [['The flight', 'It arrives after one week. You can wait until you see the hole.'], ['The ship order', 'It must be made about ten weeks before the last piece of it is sold.'], ['The travel time of the ship', 'This is no decision. It is luck.']] },
    { q: 'A ship leaves every 4 weeks and travels 6 weeks. For how many weeks must the order of today last?', opts: [['10', 'Until the next order arrives.'], ['6', 'Then the shelf is empty for the last four weeks.'], ['4', 'In four weeks, the next order only leaves.']] },
    { q: 'In week 1, the rule wants 70 pieces. There are 30 on the shelf and 20 on a ship. A colleague orders 40. What has he forgotten?', opts: [['The 20 pieces on the ship', 'The most frequent mistake: they are ordered a second time.'], ['The demand of the week', 'It comes after the order.'], ['The price', 'It is not part of this step.']] },
    { q: 'Rule A was tested with a year of fast ships, rule B with a year of slow ones. A wins. What do you do?', opts: [['Test both with the same ships, and with many years', 'Otherwise you measure the luck of the ships.'], ['Take A', 'Perhaps only its ships were better.'], ['Take the average of A and B', 'This does not make the test fair.']] },
    { q: 'Why did we first look for the best number of weeks for Ms. Green?', opts: [['So that the new rule must beat a good opponent, not a lazy one', 'Otherwise a part of the win is only a better number.'], ['To be polite', 'It helps, but this is not the reason.'], ['Because 10 weeks were forbidden', 'They were allowed, and a little expensive.']] },
    { q: 'The textbook has a mean, a variance and a proof. Why did it lose?', opts: [['The mean and the variance of the past are not those of the next weeks', 'Its world stands still. This shop does not.'], ['The proof is wrong', 'It is right, under its conditions.'], ['z was too small', 'A larger z made it even worse.']] },
    { q: 'The promise of 80% was kept. What do you know now?', opts: [['The forecast is honest. Which level is the best order is another question', 'The next section answers it.'], ['80% is the best order', 'This does not follow.'], ['The forecast has a small error', 'Honest does not mean exact.']] },
    { q: 'Both inputs of the formula are right, and its result is bad. What is the most probable reason?', opts: [['A condition of the formula is not true here', 'It was made for one order, not for a chain.'], ['The simulator is wrong', 'Possible, so test it. We did.'], ['Formulas are useless in practice', 'It gave us the form of the rule.']] },
    { q: 'For which products would 80% be nearly right?', opts: [['For products with stable sales, where too much today is simply a smaller order next month', 'Then a piece too many waits only four weeks.'], ['For products with wild sales', 'There, the goods wait longest.'], ['For cheap products', 'The price is in both costs.']] },
    { q: 'A flight costs 15, a missing piece 40. The piece will be needed with a chance of 60%. Fly?', opts: [['Yes: 0.6 · 40 = 24 is more than 15', 'Even with some weeks on the shelf.'], ['No, 15% is more than the 2.5% of the shelf', 'You must compare with the lost sale.'], ['Only if it is sure', 'Then you would come too late.']] },
    { q: 'What did you do before you opened the envelope?', opts: [['I wrote down the rule and all its numbers', 'After that, nothing may change.'], ['I tried different levels in autumn', 'Then the envelope is empty.'], ['I looked only quickly', 'Once is once.']] },
    { q: 'Ships only saves 35, planes only 35, both 62. What do you write?', opts: [['Both steps together save 62. The first one alone 35', 'And whoever starts with the other step gets 35, too.'], ['35 + 35 = 70', 'The steps do a part of the same work.'], ['The forecast brings 62', 'Not without the planes.']] },
    { q: 'You simulate 10,000 years of ships in place of 200. What becomes smaller?', opts: [['Only the uncertainty about the ships', 'Products and autumn stay as uncertain as before.'], ['All the uncertainty', 'There is still only one autumn.'], ['The bill', 'It has nothing to do with the number of runs.']] },
    { q: 'What do you offer the shipping company for a ship that always needs four weeks?', opts: [['Something clearly below 18,000 pounds for 20 weeks', 'This is what it is worth to you, not what it should cost.'], ['31,000, because that is what it saves with the old rule', 'You will not use the old rule any more.'], ['Nothing, fast ships are their duty', 'Then you get slow ones.']] },
    { q: 'Ms. Green changes 200 of 674 lines on the first Monday. What do you do?', opts: [['Let both versions run on paper for four weeks, and compare the bills', 'Perhaps she knows something. The judge decides, not you.'], ['Forbid it', 'Then she will do it secretly.'], ['Accept everything, she has the experience', 'Then nobody learns if it helps.']] },
    { q: 'Why does the chart show 20 weeks, and not a whole year?', opts: [['Because we have tested 20 weeks, and autumn is not like spring', '16% in autumn, 7% before. Nobody should multiply by 2.6.'], ['A year would be too long for the paper', 'It would be one more word.'], ['Because the bank wants it', 'It wants the truth.']] }],
  essays: [
    { q: 'Write down your rule, what you expect in the envelope, and what you will do if you are wrong.', min: 40, answer: 'My rule: every fourth Monday, for each product, I order by ship until the shelf and all ships together reach the 50% forecast for the next ten weeks. Every Monday, if there is less than 0.8 times two usual weeks on the shelf, I fly the rest, but only if it saves more than the 5 pounds of its line. If there is no forecast, I use the sales of the last eight weeks. I expect a larger win than in spring. In autumn the sales grow, and the old rules look back at a quiet summer. The model has seen one autumn, and the planes react after one or two weeks. I expect between 5% and 20%. If the new rule loses, I will not change the numbers and try again. I will write this down, recommend only what was better in both periods, and look for the reason with new data.', points: ['All numbers of the rule are fixed: 50%, ten weeks, 0.8', 'A rule for the case without a forecast', 'An expectation with a reason: autumn grows', 'No second try after the envelope'] },
    { q: 'Ms. Diaz asks for one paragraph that she can copy into her own report: what is the risk of the new rule for the bank? Use the worst tenth of the years, the strike, and one thing that you do not know.', min: 60, answer: 'The new rule needs a little more goods on the shelf than the old one: about 300,000 pounds in place of 270,000 on an average autumn day. But the bad years become less bad. We have simulated 200 possible years of ships. In the worst tenth of them, lost sales, storage and transport cost 444,000 pounds with the old rule and 362,000 with the new one. If one ship is stopped for 13 weeks by a strike, the new rule costs 10,000 pounds more than usual, because planes take over the most important goods. All these numbers come from one autumn, with real sales, and with prices for storage and flights that are estimates of the shop. A year with a much weaker demand has not been tested. In such a year, goods that were ordered ten weeks before would stay on the shelf, and this is the risk that the bank should ask about every quarter.', points: ['A little more stock, said openly', 'Worst tenth: 444,000 before, 362,000 after', 'The strike: about 10,000 pounds', 'One autumn, and prices that are estimates', 'The case that was not tested: falling demand'] }],
  runs: [
    { files: 1, task: 'Read the list of the last 40 ships. How long do they travel, and with which chance is a ship later than six weeks? Then: how many weeks must an order last?', start: IMP + R`ships = pd.read_csv("ships.csv")
print(ships.head(3).to_string(index=False))
weeks = ships["weeks"]
share = weeks.value_counts(normalize=True).sort_index()
print(share.to_string())
late =          
last = weeks.mean() +                           # until the next order arrives: one trip, and the time between two orders
print(f"mean {weeks.mean():.1f} weeks, later than six weeks: {late:.0%}")
print(f"an order must last until week {last:.1f} on average, and until week {weeks.max() + 4} in the worst case")`, check: R`
assert abs(late - .2) < 1e-9 and abs(last - 9.6) < 1e-9, "Count the ships above 6. The next ship order leaves four weeks later"`, hint: '<code>(weeks &gt; 6).mean()</code>, and four weeks between two orders', answer: IMP + R`ships = pd.read_csv("ships.csv")
print(ships.head(3).to_string(index=False))
weeks = ships["weeks"]
share = weeks.value_counts(normalize=True).sort_index()
print(share.to_string())
late = (weeks > 6).mean()
last = weeks.mean() + 4                    # until the next order arrives: one trip, and the time between two orders
print(f"mean {weeks.mean():.1f} weeks, later than six weeks: {late:.0%}")
print(f"an order must last until week {last:.1f} on average, and until week {weeks.max() + 4} in the worst case")`, done: 'The sea always takes three weeks. The rest is waiting in front of the harbor: a queue, as in R8.' },
    { files: 1, task: 'Build the warehouse for one product, with the six weeks from the table above. The order of the steps matters: first the ship arrives, then you order, then the customers come.', start: IMP + R`def simulate(wanted, demand, shelf, coming, travel, price=10):
    """coming: {week: pieces on the way}. Orders in week 1 and 5. Returns the pounds for missing pieces and for the shelf"""
    missing = waiting = 0
    for week, d in enumerate(demand, start=1):
        shelf += coming.pop(week, 0)                          # 1. unload
        if week in (1, 5):                                    # 2. order, if it is the day for it
            order = max(0, wanted -               )
            coming[week + travel] = coming.get(week + travel, 0) + order
        sold =                                       # 3. sell what is there
        missing += 0.40 * price * (d - sold)
        shelf -= sold
        waiting += 0.025 * price * shelf                      # 4. what is still there on Sunday costs money
        print(f"week {week}: demand {d:2d}, sold {sold:2d}, on the shelf {shelf:2d}, on the way {sum(coming.values()):2d}")
    return missing, waiting

bill = simulate(70, [12, 20, 15, 8, 11, 10], shelf=30, coming={3: 20}, travel=4)
print("missing", bill[0], "shelf", bill[1])`, check: R`
assert bill == (24.0, 8.0), "What is on the ships is already ordered: subtract it, too. And nobody can sell more than there is"`, hint: '<code>shelf - sum(coming.values())</code> after the minus, and <code>min(shelf, d)</code>', answer: IMP + R`def simulate(wanted, demand, shelf, coming, travel, price=10):
    """coming: {week: pieces on the way}. Orders in week 1 and 5. Returns the pounds for missing pieces and for the shelf"""
    missing = waiting = 0
    for week, d in enumerate(demand, start=1):
        shelf += coming.pop(week, 0)                          # 1. unload
        if week in (1, 5):                                    # 2. order, if it is the day for it
            order = max(0, wanted - shelf - sum(coming.values()))
            coming[week + travel] = coming.get(week + travel, 0) + order
        sold = min(shelf, d)                                # 3. sell what is there
        missing += 0.40 * price * (d - sold)
        shelf -= sold
        waiting += 0.025 * price * shelf                      # 4. what is still there on Sunday costs money
        print(f"week {week}: demand {d:2d}, sold {sold:2d}, on the shelf {shelf:2d}, on the way {sum(coming.values()):2d}")
    return missing, waiting

bill = simulate(70, [12, 20, 15, 8, 11, 10], shelf=30, coming={3: 20}, travel=4)
print("missing", bill[0], "shelf", bill[1])`, done: 'The same 24 and 8 pounds as in the table. The file <code>warehouse.py</code> does exactly this for 1,000 products at once.' },
    { files: 1, task: 'Rule 1: Ms. Green. She orders until there are goods for k weeks, on the shelf and on the ships together. She takes k = 10. Which k is best in the working weeks?', start: IMP + R`from warehouse import *

def green(k):
    return lambda t:                           # k usual weeks, seen from the last eight

bills = {}
for k in range(6, 13):
    bills[k] = cost(green(k))
    print(f"{k:2d} weeks: missing {bills[k][0]:8,.0f}, shelf {bills[k][1]:8,.0f}, lines {bills[k][2]:6,.0f}, together {bills[k].sum():8,.0f}")
best = min(bills, key=lambda k: bills[k].sum())
print("best:", best, "weeks")`, check: R`
assert best == 8 and abs(bills[10].sum() - 225052) < 600, "The average week of the last eight, times k"`, hint: '<code>k * window(t - 8, t) / 8</code>', answer: IMP + R`from warehouse import *

def green(k):
    return lambda t: k * window(t - 8, t) / 8              # k usual weeks, seen from the last eight

bills = {}
for k in range(6, 13):
    bills[k] = cost(green(k))
    print(f"{k:2d} weeks: missing {bills[k][0]:8,.0f}, shelf {bills[k][1]:8,.0f}, lines {bills[k][2]:6,.0f}, together {bills[k].sum():8,.0f}")
best = min(bills, key=lambda k: bills[k].sum())
print("best:", best, "weeks")`, done: 'Her ten weeks cost 225,000 pounds in 14 weeks. Eight weeks are 8,000 pounds better. This is the fair opponent.' },
    { files: 1, task: 'Rule 2: the textbook (S7). Mean demand until the next ship, plus a safety stock for the demand and for the late ships.', start: IMP + R`from warehouse import *

H = past.mean() + 4                                                    # weeks until the next order arrives

def textbook(z):
    def wanted(t):
        year_half = W[:, t - 26:t]
        m, s = year_half.mean(axis=1), year_half.std(axis=1, ddof=1)
        return m * H + z * np.sqrt(              )
    return wanted

bills = {}
for z in (-0.4, 0, 0.4, 0.84, 1.28):
    bills[z] = cost(textbook(z))
    print(f"z = {z:5.2f}: missing {bills[z][0]:8,.0f}, shelf {bills[z][1]:8,.0f}, together {bills[z].sum():8,.0f}")
print("Ms. Green with eight weeks:", round(cost(lambda t: window(t - 8, t)).sum()))`, check: R`
assert abs(bills[0].sum() - 246084) < 600 and abs(bills[.84].sum() - 295601) < 800, "Variance of the demand over H weeks, plus the variance of the travel time times the squared mean"`, hint: '<code>H * s**2 + m**2 * past.var()</code>', answer: IMP + R`from warehouse import *

H = past.mean() + 4                                                    # weeks until the next order arrives

def textbook(z):
    def wanted(t):
        year_half = W[:, t - 26:t]
        m, s = year_half.mean(axis=1), year_half.std(axis=1, ddof=1)
        return m * H + z * np.sqrt(H * s**2 + m**2 * past.var())
    return wanted

bills = {}
for z in (-0.4, 0, 0.4, 0.84, 1.28):
    bills[z] = cost(textbook(z))
    print(f"z = {z:5.2f}: missing {bills[z][0]:8,.0f}, shelf {bills[z][1]:8,.0f}, together {bills[z].sum():8,.0f}")
print("Ms. Green with eight weeks:", round(cost(lambda t: window(t - 8, t)).sum()))`, done: 'The textbook loses against Ms. Green! It looks back at 26 weeks, and at Christmas. And 80% (z = 0.84) is far too much here.' },
    { files: 1, task: 'The new forecast looks ten weeks ahead. Is its promise true? Count the products that have enough, on the Mondays whose ten weeks are over before the envelope begins.', start: IMP + R`from warehouse import *

reached = {}
for level in LEVELS:
    shares = [                     for t in (64, 68, 72)]
    reached[level] = np.mean(shares)
    print(f"promised {level:.0%}, reached", [f"{s:.0%}" for s in shares], f"mean {reached[level]:.0%}")
bowl = int(np.argmax(shop["name"] == "Red Retrospot Bowl"))
print("red bowl on Monday 72:", {q: int(curve(72, q)[bowl]) for q in LEVELS}, "really wanted:", int(window(72, 82)[bowl]))`, check: R`
assert abs(reached[.5] - .51) < .02 and abs(reached[.8] - .8) < .03, "Compare the ten weeks that really came with the curve"`, hint: '<code>(window(t, t + 10) &lt;= curve(t, level)).mean()</code>', answer: IMP + R`from warehouse import *

reached = {}
for level in LEVELS:
    shares = [(window(t, t + 10) <= curve(t, level)).mean() for t in (64, 68, 72)]
    reached[level] = np.mean(shares)
    print(f"promised {level:.0%}, reached", [f"{s:.0%}" for s in shares], f"mean {reached[level]:.0%}")
bowl = int(np.argmax(shop["name"] == "Red Retrospot Bowl"))
print("red bowl on Monday 72:", {q: int(curve(72, q)[bowl]) for q in LEVELS}, "really wanted:", int(window(72, 82)[bowl]))`, done: 'The promises are true. So you can trust the curve. This does not mean that 80% is the right level for the order.' },
    { files: 1, task: 'Which level is best for the ships? The two prices say 0.4 / (0.4 + 4 · 0.025) = 80%. Ask the simulation.', start: IMP + R`from warehouse import *

result = {}
for level in (0.35, 0.4, 0.5, 0.6, 0.7, 0.8):
    result[level] = cost(            )
    print(f"level {level:.0%}: missing {result[level][0]:8,.0f}, shelf {result[level][1]:8,.0f}, together {result[level].sum():8,.0f}")
best = min(result, key=lambda q: result[q].sum())
print("best level:", best)

for level in (0.5, 0.8):                                       # why? look at one Monday in May
    shelf_and_ships = np.maximum(curve(68, level) - window(68, 72), 0)          # what is left of the April order
    too_much = np.maximum(                 , 0)
    print(f"level {level:.0%}: {(too_much > 0).mean():.0%} of the products have more than wanted, worth {(price * too_much).sum():8,.0f} pounds")`, check: R`
assert best in (.5, .6) and abs(result[.8].sum() - 249232) < 900, "The rule for the ships is the curve at this level. Too much: what is left minus what is wanted now"`, hint: '<code>lambda t: curve(t, level)</code> and <code>shelf_and_ships - curve(72, level)</code>', answer: IMP + R`from warehouse import *

result = {}
for level in (0.35, 0.4, 0.5, 0.6, 0.7, 0.8):
    result[level] = cost(lambda t: curve(t, level))
    print(f"level {level:.0%}: missing {result[level][0]:8,.0f}, shelf {result[level][1]:8,.0f}, together {result[level].sum():8,.0f}")
best = min(result, key=lambda q: result[q].sum())
print("best level:", best)

for level in (0.5, 0.8):                                       # why? look at one Monday in May
    shelf_and_ships = np.maximum(curve(68, level) - window(68, 72), 0)          # what is left of the April order
    too_much = np.maximum(shelf_and_ships - curve(72, level), 0)
    print(f"level {level:.0%}: {(too_much > 0).mean():.0%} of the products have more than wanted, worth {(price * too_much).sum():8,.0f} pounds")`, done: 'Between 40% and 65%, the bill is almost flat. At 80%, it is 37,000 pounds higher. A formula for one single order is not a rule for a chain of orders.' },
    { files: 1, task: 'The second chance: a plane. It arrives after one week and costs 15% of the price. Each Monday, look at this week and the next one: if there is less than k times the usual demand, fly the rest.', start: IMP + R`from warehouse import *

def usual(t):
    """demand of two usual weeks: half from the last 4 weeks, half from the last 13"""
    return                     

sea = lambda t: curve(t, 0.5)
alone, result = cost(sea).sum(), {}
print(f"ships only: {alone:,.0f}")
for k in (0.4, 0.8, 1.2, 1.6):
    b = result[k] = cost(sea,            )
    print(f"k = {k}: missing {b[0]:7,.0f}, shelf {b[1]:8,.0f}, lines {b[2]:7,.0f}, planes {b[3]:7,.0f}, together {b.sum():8,.0f}")
print("Ms. Green with planes:", round(cost(lambda t: window(t - 8, t), lambda t: 0.8 * usual(t)).sum()))`, check: R`
assert abs(result[.8].sum() - 203062) < 700, "One week from the last 4, one week from the last 13. The plane fills up to k times this"`, hint: '<code>window(t - 4, t) / 4 + window(t - 13, t) / 13</code> and <code>lambda t: k * usual(t)</code>', answer: IMP + R`from warehouse import *

def usual(t):
    """demand of two usual weeks: half from the last 4 weeks, half from the last 13"""
    return window(t - 4, t) / 4 + window(t - 13, t) / 13

sea = lambda t: curve(t, 0.5)
alone, result = cost(sea).sum(), {}
print(f"ships only: {alone:,.0f}")
for k in (0.4, 0.8, 1.2, 1.6):
    b = result[k] = cost(sea, lambda t: k * usual(t))
    print(f"k = {k}: missing {b[0]:7,.0f}, shelf {b[1]:8,.0f}, lines {b[2]:7,.0f}, planes {b[3]:7,.0f}, together {b.sum():8,.0f}")
print("Ms. Green with planes:", round(cost(lambda t: window(t - 8, t), lambda t: 0.8 * usual(t)).sum()))`, done: 'The plane is expensive, and it still saves money, because you use it only after you have seen the problem. This is recourse (R11).' },
    { files: 1, task: 'Open the envelope: 20 weeks, from 18 July to 4 December 2011. Four rules, all chosen before.', start: IMP + R`from warehouse import *

usual = lambda t: window(t - 4, t) / 4 + window(t - 13, t) / 13
H = past.mean() + 4
green = lambda t: window(t - 8, t)
textbook = lambda t: W[:, t - 26:t].mean(axis=1) * H              # with z = 0, better than any safety stock in the working weeks
new, plane = lambda t: curve(t, 0.5), lambda t: 0.8 * usual(t)

rules = {"Ms. Green, 8 weeks": (green, None), "textbook": (textbook, None), "new, ships only": (new, None), "new, with planes": (new, plane), "Ms. Green + planes": (green, plane)}
result = {}
for name, (sea, air) in rules.items():
    b = result[name] = cost(sea, air, weeks=      )
    print(f"{name:19s} missing {b[0]:8,.0f}, shelf {b[1]:8,.0f}, lines {b[2]:7,.0f}, planes {b[3]:7,.0f}, together {b.sum():8,.0f}")
first, last = result["Ms. Green, 8 weeks"].sum(), result["new, with planes"].sum()
print(f"saved: {first - last:,.0f} pounds, {        :.0%}")`, check: R`
assert abs(first - 398401) < 900 and abs(last - 336138) < 900, "The weeks of the envelope have the name AUTUMN"`, hint: '<code>AUTUMN</code> and <code>1 - last / first</code>', answer: IMP + R`from warehouse import *

usual = lambda t: window(t - 4, t) / 4 + window(t - 13, t) / 13
H = past.mean() + 4
green = lambda t: window(t - 8, t)
textbook = lambda t: W[:, t - 26:t].mean(axis=1) * H              # with z = 0, better than any safety stock in the working weeks
new, plane = lambda t: curve(t, 0.5), lambda t: 0.8 * usual(t)

rules = {"Ms. Green, 8 weeks": (green, None), "textbook": (textbook, None), "new, ships only": (new, None), "new, with planes": (new, plane), "Ms. Green + planes": (green, plane)}
result = {}
for name, (sea, air) in rules.items():
    b = result[name] = cost(sea, air, weeks=AUTUMN)
    print(f"{name:19s} missing {b[0]:8,.0f}, shelf {b[1]:8,.0f}, lines {b[2]:7,.0f}, planes {b[3]:7,.0f}, together {b.sum():8,.0f}")
first, last = result["Ms. Green, 8 weeks"].sum(), result["new, with planes"].sum()
print(f"saved: {first - last:,.0f} pounds, {1 - last / first:.0%}")`, done: '62,000 pounds in 20 weeks. The planes save almost as much without any forecast. Remember this for your page.' },
    { files: 1, wait: 60, task: 'How sure is it? Let 200 possible years of ships run, with the <b>same</b> ships for both rules. Then draw the products again, too.', start: IMP + R`from warehouse import *

usual = lambda t: window(t - 4, t) / 4 + window(t - 13, t) / 13
def bills(sea, air):
    """200 rows (years of ships), 1,000 columns (products)"""
    return np.array([year(sea, history(s), air)[0][:, 84:104].sum(axis=(0, 1)) for s in range(200)])

old, new = bills(lambda t: window(t - 8, t), None), bills(lambda t: curve(t, 0.5), lambda t: 0.8 * usual(t))
for name, b in (("Ms. Green", old), ("new rule", new)):
    total = np.sort(b.sum(axis=1))
    print(f"{name:10s} average {total.mean():8,.0f}, worst tenth of the years {         :8,.0f}")

saved = old - new
print(f"saved: {saved.sum(axis=1).mean():,.0f}, smallest {saved.sum(axis=1).min():,.0f}, new rule better in {(saved.sum(axis=1) > 0).mean():.0%} of the years")
rng = np.random.default_rng(0)
again = [saved[rng.integers(200)][             ].sum() for _ in range(4000)]      # another year of ships, other products
low, high = np.quantile(again, [0.025, 0.975])
print(f"95% between {low:,.0f} and {high:,.0f}")`, check: R`
assert abs(low - 44800) < 2500 and abs(high - 89200) < 3500, "The last 20 of the sorted years. Then 1,000 products, drawn with replacement"`, hint: '<code>total[-20:].mean()</code> and <code>rng.integers(0, 1000, 1000)</code>', answer: IMP + R`from warehouse import *

usual = lambda t: window(t - 4, t) / 4 + window(t - 13, t) / 13
def bills(sea, air):
    """200 rows (years of ships), 1,000 columns (products)"""
    return np.array([year(sea, history(s), air)[0][:, 84:104].sum(axis=(0, 1)) for s in range(200)])

old, new = bills(lambda t: window(t - 8, t), None), bills(lambda t: curve(t, 0.5), lambda t: 0.8 * usual(t))
for name, b in (("Ms. Green", old), ("new rule", new)):
    total = np.sort(b.sum(axis=1))
    print(f"{name:10s} average {total.mean():8,.0f}, worst tenth of the years {total[-20:].mean():8,.0f}")

saved = old - new
print(f"saved: {saved.sum(axis=1).mean():,.0f}, smallest {saved.sum(axis=1).min():,.0f}, new rule better in {(saved.sum(axis=1) > 0).mean():.0%} of the years")
rng = np.random.default_rng(0)
again = [saved[rng.integers(200)][rng.integers(0, 1000, 1000)].sum() for _ in range(4000)]      # another year of ships, other products
low, high = np.quantile(again, [0.025, 0.975])
print(f"95% between {low:,.0f} and {high:,.0f}")`, done: 'The new rule wins in every year of ships, and its bad years are much less bad. But all of this is one autumn with one kind of demand.' },
    { files: 1, wait: 60, task: 'Break it. Let the ship of 20 June wait 13 weeks. Then let the demand grow by 30%. Then ask: what is a ship worth that always needs only four weeks?', start: IMP + R`from warehouse import *

usual = lambda t: window(t - 4, t) / 4 + window(t - 13, t) / 13
rules = {"Ms. Green": (lambda t: window(t - 8, t), None), "new, ships only": (lambda t: curve(t, 0.5), None),
         "new, with planes": (lambda t: curve(t, 0.5), lambda t: 0.8 * usual(t))}

def test(sea, air, change=None, sales=W):
    total = 0
    for s in range(20):
        ships = history(s)
        if change:
            ships = change(ships)
        total += year(sea, ships, air, sales)[0][:, 84:104].sum() / 20
    return total

more = W.copy()
more[:, 84:] *= 1.3
table_ = {}
for name, (sea, air) in rules.items():
    table_[name] = (test(sea, air), test(sea, air, lambda h:       ), test(sea, air, sales=more), test(sea, air, lambda h:         ))
    print(f"{name:17s} normal {table_[name][0]:8,.0f}, strike {table_[name][1]:8,.0f}, demand +30% {table_[name][2]:8,.0f}, fast ships {table_[name][3]:8,.0f}")
a = table_["new, with planes"]
print(f"fast ships are worth {a[0] - a[3]:,.0f} pounds in 20 weeks, with the new rule")`, check: R`
assert abs(a[1] - 346458) < 900 and abs(a[3] - 317948) < 900, "Change one entry of the dictionary: Monday 80 gets 13 weeks. Fast ships: 4 weeks for every Monday"`, hint: '<code>h | {80: 13}</code> and <code>{t: 4 for t in h}</code>', answer: IMP + R`from warehouse import *

usual = lambda t: window(t - 4, t) / 4 + window(t - 13, t) / 13
rules = {"Ms. Green": (lambda t: window(t - 8, t), None), "new, ships only": (lambda t: curve(t, 0.5), None),
         "new, with planes": (lambda t: curve(t, 0.5), lambda t: 0.8 * usual(t))}

def test(sea, air, change=None, sales=W):
    total = 0
    for s in range(20):
        ships = history(s)
        if change:
            ships = change(ships)
        total += year(sea, ships, air, sales)[0][:, 84:104].sum() / 20
    return total

more = W.copy()
more[:, 84:] *= 1.3
table_ = {}
for name, (sea, air) in rules.items():
    table_[name] = (test(sea, air), test(sea, air, lambda h: h | {80: 13}), test(sea, air, sales=more), test(sea, air, lambda h: {t: 4 for t in h}))
    print(f"{name:17s} normal {table_[name][0]:8,.0f}, strike {table_[name][1]:8,.0f}, demand +30% {table_[name][2]:8,.0f}, fast ships {table_[name][3]:8,.0f}")
a = table_["new, with planes"]
print(f"fast ships are worth {a[0] - a[3]:,.0f} pounds in 20 weeks, with the new rule")`, done: 'The strike costs 10,000 pounds with planes, and 20,000 without them. And you know now what you can pay for a faster ship.' },
    { files: 1, task: 'The first list. It is Monday 84, 18 July 2011. One ship is on its way. What goes on the next ship, and what on the plane? Show the ten lines with the most money.', start: IMP + R`from warehouse import *

t = 84
rng = np.random.default_rng(5)
shelf = np.round(scale(t) * rng.uniform(0, 6, 1000))                   # what Ms. Green has counted this morning (invented)
ship = np.round(scale(t) * 4)                                          # arrives in two weeks (invented)
usual = window(t - 4, t) / 4 + window(t - 13, t) / 13

sea = np.maximum(0, np.ceil(              ))
air = np.maximum(0, np.ceil(         ))                     # the ship does not arrive before next Monday
air = np.where((MISSING - AIR) * price * air > LINE, air, 0)
sheet = pd.DataFrame({"name": shop["name"].str[:28], "price": price, "shelf": shelf, "ship": ship, "wanted": curve(t, 0.5).round(), "sea": sea, "air": air})
sheet["pounds"] = (price * (sea + air)).round()
print(sheet.sort_values("pounds", ascending=False).head(10).to_string(index=False))
print(f"ship: {(sea > 0).sum()} lines, {(price * sea).sum():,.0f} pounds. Plane: {(air > 0).sum()} lines, {(price * air).sum():,.0f} pounds")`, check: R`
assert (sea >= 0).all() and (air > 0).sum() < 400 and sea.sum() > 50000, "Wanted minus shelf minus ship. For the plane, only the shelf counts, because the ship needs two weeks"`, hint: '<code>curve(t, 0.5) - shelf - ship</code> and <code>0.8 * usual - shelf</code>', answer: IMP + R`from warehouse import *

t = 84
rng = np.random.default_rng(5)
shelf = np.round(scale(t) * rng.uniform(0, 6, 1000))                   # what Ms. Green has counted this morning (invented)
ship = np.round(scale(t) * 4)                                          # arrives in two weeks (invented)
usual = window(t - 4, t) / 4 + window(t - 13, t) / 13

sea = np.maximum(0, np.ceil(curve(t, 0.5) - shelf - ship))
air = np.maximum(0, np.ceil(0.8 * usual - shelf))                     # the ship does not arrive before next Monday
air = np.where((MISSING - AIR) * price * air > LINE, air, 0)
sheet = pd.DataFrame({"name": shop["name"].str[:28], "price": price, "shelf": shelf, "ship": ship, "wanted": curve(t, 0.5).round(), "sea": sea, "air": air})
sheet["pounds"] = (price * (sea + air)).round()
print(sheet.sort_values("pounds", ascending=False).head(10).to_string(index=False))
print(f"ship: {(sea > 0).sum()} lines, {(price * sea).sum():,.0f} pounds. Plane: {(air > 0).sum()} lines, {(price * air).sum():,.0f} pounds")`, done: 'One table, two columns. This is all that Ms. Green needs to see.' },
    { files: 1, task: 'One picture for the page. Two bars for each rule: missing sales, and everything else. Give it a title that says the message.', start: IMP + R`import matplotlib.pyplot as plt

rules = ["Ms. Green", "Ms. Green\n+ planes", "New rule,\nships only", "New rule\n+ planes"]
missing = np.array([248.7, 151.1, 203.1, 123.1])                     # thousand pounds, 20 weeks
other = np.array([149.7, 212.2, 160.2, 213.1])
fig, ax = plt.subplots(figsize=(6.5, 3.8))
ax.bar(rules, other, color="#0a7550", label="Shelf, lines, planes")
ax.bar(rules, missing, bottom=      , color="#b83a1c", label="Lost sales")
for i, total in enumerate(missing + other):
    ax.text(i, total + 6, f"{total:.0f}", ha="center", weight="bold")
ax.set_ylim(0, 460)
ax.set_ylabel("Thousand pounds in 20 weeks")
ax.set_title(                    , loc="left", fontsize=11)
ax.spines[["top", "right"]].set_visible(False)
ax.legend(frameon=False, loc="lower left", ncols=2, bbox_to_anchor=(0, -0.32))
plt.tight_layout()
plt.show()`, check: R`
assert len(ax.get_title(loc="left")) > 15, "Write a title that says what the reader should see"`, hint: 'The second bar stands on the first one: <code>bottom=other</code>. For the title: a sentence with a number.', answer: IMP + R`import matplotlib.pyplot as plt

rules = ["Ms. Green", "Ms. Green\n+ planes", "New rule,\nships only", "New rule\n+ planes"]
missing = np.array([248.7, 151.1, 203.1, 123.1])                     # thousand pounds, 20 weeks
other = np.array([149.7, 212.2, 160.2, 213.1])
fig, ax = plt.subplots(figsize=(6.5, 3.8))
ax.bar(rules, other, color="#0a7550", label="Shelf, lines, planes")
ax.bar(rules, missing, bottom=other, color="#b83a1c", label="Lost sales")
for i, total in enumerate(missing + other):
    ax.text(i, total + 6, f"{total:.0f}", ha="center", weight="bold")
ax.set_ylim(0, 460)
ax.set_ylabel("Thousand pounds in 20 weeks")
ax.set_title("Planes and a better order save 62,000 pounds in 20 weeks", loc="left", fontsize=11)
ax.spines[["top", "right"]].set_visible(False)
ax.legend(frameon=False, loc="lower left", ncols=2, bbox_to_anchor=(0, -0.32))
plt.tight_layout()
plt.show()`, done: 'A bar chart that begins at zero, with a sentence as its title. Mr. Hall needs ten seconds for it.' }],
  handoff: ['home', 'You have finished stage 6. You can decide without knowing the future: with queues, simulations, rules for every state, plans for many futures, and forecasts that know the price of a mistake. Take the exam of this stage on the path. One stage is left. In it, you connect everything in work of your own, as a researcher does.'],
  figs: {
    shelf(b) { figure(b, 'One product, forty weeks', 'Pieces on the shelf in each week. Below: customers who left without the product.'); let g = 1, r = 0, s = 0; const say = el('<p class="say" role="status"></p>'), N = ['Ms. Green, 8 weeks', 'New, ships only', 'New, with planes'], draw = plot(b, 320, w => { const { out } = PATH(GOODS[g][1], r, s), all = [0, 1, 2].flatMap(q => PATH(GOODS[g][1], q, s).out), nice = x => { const p = 10 ** Math.floor(Math.log10(x)); return [1, 2, 2.5, 5, 10].map(k => k * p).find(k => k >= x); }, top = nice(Math.max(...all.map(o => o[1]))), low = Math.max(...all.map(o => o[3]), 1), F = frame(w, 320, [64, 104, w < 480 ? [64, 74, 84, 94, 104] : [64, 69, 74, 79, 84, 89, 94, 99, 104], '', DATE], [-top * .45, top, [0, top / 2, top], 'pieces'], 46), bw = (F.X(1) - F.X(0)) * .7; return `<rect x="${F.X(84)}" y="${F.Y(top)}" width="${F.X(104) - F.X(84)}" height="${F.Y(-top * .45) - F.Y(top)}" fill="var(--line)" opacity=".4"/>` + F.grid + `<path d="M${out.flatMap(o => [`${F.X(o[0])} ${F.Y(o[1])}`, `${F.X(o[0] + 1)} ${F.Y(o[2])}`]).join('L')}" fill="none" stroke="var(--teal)" stroke-width="2.6"/>` + out.filter(o => o[3]).map(o => `<rect x="${F.X(o[0] + .15)}" y="${F.Y(0) + 2}" width="${bw}" height="${(F.Y(-top * .45) - F.Y(0) - 4) * o[3] / low}" fill="var(--hot)"/>`).join('') + `<path d="M${F.X(64)} ${F.Y(0)}H${F.X(104)}" stroke="var(--ink)" stroke-width="1.5"/>`; }, 'A saw-tooth line above and bars below', true), go = () => { draw(); const { out, bill } = PATH(GOODS[g][1], r, s), a = out.filter(o => o[0] >= 84); say.innerHTML = `${GOODS[g][0]}, ${N[r]}. In the 20 autumn weeks (gray): ${fmt(sum(a.map(o => o[3])), 0)} pieces missing, ${a.filter(o => o[3]).length} week${a.filter(o => o[3]).length === 1 ? '' : 's'} with an empty shelf. Bill <b>${fmt(sum(bill), 0)} pounds</b>.`; }; b.append(legend([['On the shelf', 'var(--teal)'], ['Missing', 'var(--hot)']]), say); controls(b, seg('Product', GOODS.map((x, i) => [i, x[0]]), 1, v => { g = +v; go(); }), seg('Rule', [[0, 'Ms. Green'], [1, 'New, ships'], [2, 'New + planes']], 0, v => { r = +v; go(); }), range('Year of ships', { min: 1, max: 4, value: 1, show: v => v }, v => { s = v - 1; go(); })); go(); },
    level(b) { figure(b, 'The best level', 'Bill of the 14 working weeks in thousand pounds. Average of 20 years of ships.'); let k = 9; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 290, w => { const F = frame(w, 290, [0, 10, [], 'level'], [0, 260, [0, 50, 100, 150, 200, 250], 'thousand pounds'], 42), g = F.X(1) - F.X(0); return F.grid + LEV.map((l, i) => { const x = F.X(i) + g * .14, bw = g * .72, a = (l[2] + l[3]) / 1000, m = l[1] / 1000, o = i === k ? 1 : .55; return `<rect x="${x}" y="${F.Y(a)}" width="${bw}" height="${F.Y(0) - F.Y(a)}" fill="var(--teal)" opacity="${o}"/><rect x="${x}" y="${F.Y(a + m)}" width="${bw}" height="${F.Y(a) - F.Y(a + m)}" fill="var(--hot)" opacity="${o}"/>${w < 480 && i % 3 ? '' : `<text x="${x + bw / 2}" y="${F.Y(0) + 17}" text-anchor="middle">${pc(l[0])}</text>`}`; }).join(''); }, 'Bars with two parts for ten levels', true), go = () => { draw(); const l = LEV[k], t = l[1] + l[2] + l[3]; say.innerHTML = `Level ${pc(l[0])}: missing ${fmt(l[1])}, shelf ${fmt(l[2])}, lines ${fmt(l[3])}. Together <b>${fmt(t)}</b>${t > 211035 ? `, ${fmt(t - 211035)} more than the best level (55%)` : '. <b>The lowest bill</b>'}.${k === 9 ? ' This is the answer of the formula.' : ''}`; }; b.append(legend([['Missing', 'var(--hot)'], ['Shelf and lines', 'var(--teal)']]), say); controls(b, range('Level', { min: 0, max: 9, value: 9, show: v => pc(LEV[v][0]) }, v => { k = v; go(); })); go(); },
    rules(b) { figure(b, 'Five rules', 'Bill in thousand pounds, average of 20 years of ships.'); let k = 2; const C = ['hot', 'teal', 'soft', 'navy'], say = el('<p class="say" role="status"></p>'), draw = plot(b, 262, w => { const max = k === 2 ? 420 : 262, X = v => v / max * (w - 46); return RULES.map((r, i) => { let x = 0; const y = i * 52, V = r[k].map(v => v / 1000), t = sum(V); return `<text x="0" y="${y + 13}" font-weight="650">${r[0]}</text>` + V.map((v, j) => { const o = `<rect x="${X(x)}" y="${y + 20}" width="${X(v)}" height="22" fill="var(--${C[j]})"/>`; x += v; return o; }).join('') + `<text x="${X(t) + 7}" y="${y + 36}" font-weight="700">${fmt(t, 0)}</text>`; }).join(''); }, 'Five bars with four parts', true), go = () => { draw(); const T = RULES.map(r => sum(r[k])); say.innerHTML = k === 2 ? `Autumn, 20 weeks, the envelope. The new rule with planes saves <b>${fmt(Math.round((T[1] - T[4]) / 1000) * 1000)}</b> pounds against Ms. Green, ${pc(1 - T[4] / T[1])}.` : `Working weeks, 14 weeks in spring. The same order of the rules, but the win is smaller: ${pc(1 - T[4] / T[1])}.`; }; b.append(legend([['Missing', 'var(--hot)'], ['Shelf', 'var(--teal)'], ['Lines', 'var(--soft)'], ['Planes', 'var(--navy)']]), say); controls(b, seg('Weeks', [[2, 'Envelope (autumn)'], [1, 'Working weeks']], 2, v => { k = +v; go(); })); go(); },
    luck(b) { figure(b, '200 years of ships', 'Each dot is the bill of the autumn in one possible year of ships, in thousand pounds.'); let k = 1; const N = ['Ms. Green', 'New, ships only', 'New, with planes'], say = el('<p class="say" role="status"></p>'), draw = plot(b, 400, w => { const F = frame(w, 400, [315, 462, w < 480 ? [320, 360, 400, 440] : [320, 340, 360, 380, 400, 420, 440, 460], 'thousand pounds'], [0, 3, [], ''], 4), rw = F.Y(0) - F.Y(1), st = 2, gap = (rw - 34) / 17; return F.grid + LUCK.map((L, i) => { const H = {}, y0 = F.Y(2 - i) - 6, S = [...L].sort((a, c) => a - c), cut = S[180], m = mean(L); return `<text x="${F.X(462)}" y="${y0 - rw + 26}" text-anchor="end" font-weight="650">${N[i]}</text>` + L.map(v => { const c = Math.floor(v / st), h = H[c] = (H[c] || 0) + 1; return `<circle cx="${F.X((c + .5) * st)}" cy="${y0 - (h - 1) * gap - 3}" r="${w < 480 ? 1.8 : 2.3}" fill="var(--${k && v >= cut ? 'hot' : 'teal'})"/>`; }).join('') + `<path d="M${F.X(m)} ${y0 + 3}V${y0 - rw + 32}" stroke="var(--ink)" stroke-width="2"/>`; }).join(''); }, 'Three clouds of dots', true), go = () => { draw(); const [a, , c] = LUCK.map(L => { const S = [...L].sort((x, y) => x - y); return [mean(L), mean(S.slice(180)), S[199]]; }); say.innerHTML = k ? `The worst tenth of the years (red): <b>${fmt(a[1], 0)}</b> with Ms. Green, <b>${fmt(c[1], 0)}</b> with the new rule and planes.` : `The average (line): <b>${fmt(a[0], 0)}</b> with Ms. Green, <b>${fmt(c[0], 0)}</b> with the new rule and planes. The most expensive year of the new rule (${fmt(c[2], 0)}) is not more expensive than the cheapest year of Ms. Green (${fmt(Math.min(...LUCK[0]), 0)}).`; }; b.append(say); controls(b, seg('Look at', [[1, 'The worst tenth'], [0, 'The average']], 1, v => { k = +v; go(); })); go(); },
    talk(b) { figure(b, 'Five sentences', 'Ms. Diaz from the bank speaks. What do you say?'); let i = 0; const host = el('<div class="talk"></div>'), T5 = [
      ['So your computer guarantees 62,000 pounds?', [['No. It says: with the sales of last autumn, and with 200 possible years of ships, the win was between 45,000 and 89,000. Next autumn is a new one.', 1, 'A range, what it covers, and what it does not cover. A banker hears immediately that you know the difference.'], ['Yes, in 100% of the simulations.', 0, 'All simulations use the same autumn. This sentence would come back to you next year.'], ['Nothing is ever sure.', 0, 'True for everything, and useless for a decision.']]],
      ['Planes! Every company that I have seen in trouble was flying its goods.', [['Then they flew to repair bad orders. We fly for 39,000 pounds and save 80,000 pounds of sales. And there is a limit in the rule: small parcels do not fly.', 1, 'You take her experience seriously, and you name the price, the win and the limit.'], ['Planes are cheap.', 0, 'They are not. They are cheaper than an empty shelf.'], ['We could also do without them.', 0, 'You could. It would cost 27,000 pounds, and your bad years would be worse again.']]],
      ['Your theory says 80%, and you order at 50%. Which of the two do you believe?', [['The simulation. The 80% is right for one single order. We order every month, and what is too much stays. I can show you both numbers on one page.', 1, 'You know why the formula fails, and you do not hide it.'], ['The 80% is from a textbook, the 50% is from practice.', 0, 'This sounds like two opinions. There is a reason, and you know it.'], ['It is complicated.', 0, 'She gives credits for a living. She will manage.']]],
      ['And if the demand falls next year?', [['Then every rule with ships has too much, and ours, too: goods for about ten weeks are always on the way. We have not tested it. I will do it before we meet again, and send you the number.', 1, 'You admit the hole in your test, explain the size of the risk, and promise a date.'], ['It will not fall.', 0, 'You have seen one shop for two years.'], ['The model will see it.', 0, 'It sees it after some weeks. The ships have left by then.']]],
      ['Why should I not simply give Mr. Hall 50,000 pounds more for a larger stock?', [['Because more stock of the same kind does not help. At the 80% level, the shelf alone costs 84,000 pounds more in 14 weeks, and it saves only 46,000. The right goods help, not more goods.', 1, 'You answer an offer of money with a calculation. This builds trust.'], ['Thank you, we take it.', 0, 'It is a credit. It costs interest, and brings a loss.'], ['We do not need a bank.', 0, 'You will need her in the next strike.']]]];
      const ORDER = [[1, 0, 2], [0, 2, 1], [2, 1, 0], [1, 2, 0], [0, 1, 2]];
      const show = () => { const [q, A] = T5[i], o = ORDER[i]; host.innerHTML = `<p class="soft">${i + 1} of 5</p><blockquote>“${q}”</blockquote><div class="opts">${o.map(k => `<button type="button" data-k="${k}">${A[k][0]}</button>`).join('')}</div><p class="say" role="status"></p>`; const say = $('.say', host); host.onclick = e => { const x = e.target.closest('[data-k]'); if (x) { const [, ok, why] = A[x.dataset.k]; $$('[data-k]', host).forEach(y => y.classList.toggle('hit', y === x && !!ok)); say.innerHTML = `${ok ? tick(true) + '<b>Good.</b>' : '<b class="warn">Hm.</b>'} ${why}`; if (ok && !$('.go', host)) host.append(el(`<div class="row"><button type="button" class="go">${i < 4 ? 'Next sentence' : 'Start again'}</button></div>`)); } else if (e.target.closest('.go')) { i = (i + 1) % 5; show(); $('.opts button', host).focus({ preventScroll: true }); } }; }; b.append(host); show(); },
    paper(b) { paperBox(b, 'p6', 350, 'My answer in two sentences…'); },
    rubric(b) { rubricBox(b, 'p6', ['The first two sentences say which rule the shop should use, and from when on.', 'The saving is given with its time: about 62,000 pounds in 20 autumn weeks, against the best version of the old rule.', 'Two steps: planes first, then the forecast. Each alone about 35,000, both together 62,000, not 70,000.', 'It says that all rules met the same ships, and that nobody had touched the autumn before.', 'How sure: always better in 200 years of ships, 45,000 to 89,000 with other products, and only one autumn.', 'The bad years: the worst tenth falls from 444,000 to 362,000 pounds.', 'The strike is on the page, with a number.', 'It names what is not known: sold is not wanted, estimated prices, a year with falling demand.', 'There is no "quantile", no "LightGBM" and no "Monte Carlo" on the page.', 'It ends with one decision, one price list and one date.']); } } }; }
