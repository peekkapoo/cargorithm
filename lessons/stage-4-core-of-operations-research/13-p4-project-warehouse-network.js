/* Project 4: a network of warehouses and trucks for an invented company in Vietnam. Data and plans: data/p4-network.js. Map: data/r5-cities-and-roads.js, data/r6-provinces.js. */
{ const R = String.raw, { sum } = Stat, root = Math.sqrt, IMP = 'import numpy as np\nimport pandas as pd\n', pc = (x, d = 0) => fmt(x * 100, d) + '%', plain = (x, d = 1) => x.toFixed(d),
  tab = (h, rows) => `<div class="scroll"><table>${h.some(Boolean) ? `<thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead>` : ''}<tbody>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,
  C = Net.cities, TOT = Net.orders[0].map((_, w) => sum(Net.orders.map(r => r[w]))), Q = Net.orders.map(r => sum(r) / 52), ALLQ = sum(Q), RENTP = C.map(c => Rent[c] * 18), km = (a, b) => Far[a][b],
  /* the bill of the model for any network, million VND a week */
  judge = S => { let come = 0, go = 0; const who = {}; C.forEach((c, i) => { const s = S.reduce((a, b) => km('HCMC', b) + 3 * km(b, c) < km('HCMC', a) + 3 * km(a, c) ? b : a); who[c] = s; come += km('HCMC', s) * Q[i] / 1000; go += 3 * km(s, c) * Q[i] / 1000; }); const rent = sum(S.map(s => RENTP[C.indexOf(s)])); return { rent, come, go, who, all: rent + come + go }; },
  near = (S, r) => sum(C.map((c, i) => S.some(s => km(s, c) <= r) ? Q[i] : 0)) / ALLQ,
  PL = { Today: ['Hanoi', 'HCMC'], Two: ['Ninh Binh', 'HCMC'], Three: ['Ninh Binh', 'Quang Ngai', 'HCMC'], Five: ['Hanoi', 'Hai Phong', 'Da Nang', 'HCMC', 'Can Tho'] }, NM = { Today: 'Today: Hanoi, HCMC', Two: 'Ninh Binh, HCMC', Three: 'Ninh Binh, Quang Ngai, HCMC', Five: 'The consultant: five' },
  B = (n, ship) => Net.bill[ship ? 'ship' : 'truck'][n], T = (n, ship) => sum(B(n, ship)), G = (n, ship) => sum(Net.guess[ship ? 'ship' : 'truck'][n]), YR = x => fmt(x * 52 / 1000, 1),
  top = [...Q.keys()].sort((a, b) => Q[b] - Q[a]),
  /* the map: lines [from, to, color, width, opacity], warehouses as squares, optional numbers (full trucks) */
  MAP = (w, h, S, lines, click, num = {}, tours = []) => { const s = (h - 30) / 13.6, x0 = Math.max(w / 2 - 3.3 * s, 12), X = c => x0 + (Cities[c][0] - 103) * s * (w < 500 ? .8 : .96), Y = c => 14 + (22.6 - Cities[c][1]) * s, L = lines(click ? judge(S) : null); return Roads.map(([a, c]) => `<path d="M${X(a)} ${Y(a)}L${X(c)} ${Y(c)}" stroke="var(--line)" stroke-width="2.500"/>`).join('') + L.map(([a, c, col, wd, op]) => `<path d="M${X(a).toFixed(1)} ${Y(a).toFixed(1)}L${X(c).toFixed(1)} ${Y(c).toFixed(1)}" stroke="var(--${col})" stroke-width="${wd}" opacity="${op}" stroke-linecap="round"/>`).join('') + tours.map(([p, col]) => `<path d="M${p.map(c => X(c).toFixed(1) + ' ' + Y(c).toFixed(1)).join('L')}" fill="none" stroke="none" data-go="${(3 + p.length * .9).toFixed(1)},${col},1,4.5"/>`).join('') + C.map((c, i) => { const d = { 'Dien Bien': 'd', 'Son La': 'u', Hanoi: 'u' }[c] || Cities[c][2], r = 3 + root(Q[i]) * .62, up = 'ue'.includes(d), on = S.includes(c), t = num[c]; return `<g ${click ? `role="button" tabindex="0" data-c="${c}" aria-pressed="${on}" aria-label="${c}, ${fmt(Q[i])} pallets a week" style="cursor:pointer"` : ''}><circle cx="${X(c)}" cy="${Y(c)}" r="14" fill="transparent"/>${on ? `<rect x="${X(c) - r - 1}" y="${Y(c) - r - 1}" width="${2 * r + 2}" height="${2 * r + 2}" rx="4" fill="var(--hot)"/>` : `<circle cx="${X(c)}" cy="${Y(c)}" r="${r}" fill="var(--teal)"/>`}</g><text style="paint-order:stroke;stroke:var(--mist);stroke-width:4px" x="${X(c) + (d === 'l' ? -r - 5 : up || d === 'd' ? 0 : r + 5)}" y="${Y(c) + (up ? -r - 5 : d === 'd' ? r + 14 : 4)}" text-anchor="${d === 'l' ? 'end' : up || d === 'd' ? 'middle' : 'start'}" font-size="${on || Q[i] > 40 || !click ? 12.5 : 11}">${c}${t ? ` · ${t}` : ''}</text>`; }).join(''); };
Lessons.p4 = { code: 'P4', title: 'Project: warehouses and trucks for a whole country', lead: 'A company sends rice cookers to 25 cities, from Lao Cai to Ca Mau. A consultant wants five warehouses, the transport manager says that two are enough, and the lease in Hanoi ends in March. You build the model, let real trucks correct it, and find the best idea in a place where nobody has looked.', strands: {},
  days: [
    ['Listen and count', ['brief', 'count', 'km'], 65, 'You will turn 52 weeks of orders into a map, and learn why a warehouse can be worth its rent.'],
    ['By hand', ['bill', 'today', 'board'], 75, 'You will write the judge, calculate the network of today, and draw one of your own.'],
    ['By computer', ['model', 'list'], 75, 'You will find the best of 68,405 networks and prove it, and then find thirteen others that are almost as good.'],
    ['A real Monday', ['monday', 'factor', 'again'], 90, 'You will send real trucks to real orders, and see that the model was wrong in an interesting way.'],
    ['Better questions', ['stock', 'ship', 'promise'], 80, 'You will find a much larger saving than any warehouse, and put a price on a promise.'],
    ['Bad days and other years', ['road', 'future'], 50, 'You will close roads and test every plan against six futures.'],
    ['Convince and write', ['talk', 'picture', 'write', 'grade'], 90, 'You will answer five hard sentences, and write one page for the director.']],
  sections: [
  { id: 'brief', lens: 'sc', title: 'The assignment', html: R`
<p>Sao Mai makes rice cookers, fans and kettles, and its factory stands next to HCMC. The director, Ms. Thu, writes to you:</p>
<p>"We deliver to shops in 25 cities, from two warehouses, Hanoi and HCMC. The lease in Hanoi ends in March, and I must sign something. A consultant has shown me 80 slides. He says that our largest competitor has five regional centers, and that we need five, too. Mr. Binh, who runs our trucks, says that two are enough, and that the consultant has never seen a mountain road. Please tell me <b>how many warehouses we need, and where</b>. One page. The board meets on Friday."</p>
<p>In the lessons of this stage, somebody always gave you the model. Here nobody does. You have a letter with a question, two people with opinions, and no numbers. So you ask for numbers and write down:</p>
${tab(['', ''], [['Large truck', '22 pallets, from the factory to a warehouse. 22,000 VND per kilometer. It finds another load for the way back'], ['Small truck', '8 pallets, from a warehouse to the shops. 12,000 VND per kilometer. It comes back empty'], ['A warehouse', 'Rent and people: 90 million VND a week in most cities, 108 in Hai Phong, Da Nang and Can Tho, 144 in Hanoi, 162 in HCMC'], ['A pallet', 'Goods for 40 million VND. Holding it for a year costs 20%'], ['The shops', 'Get goods twice a week. What they want most: order today, delivery tomorrow morning']])}
<p>The cities, their people and the roads are real. {{gso}} The company, its orders and all prices are invented. We calculate everything in <b>million VND per week</b>. Unloading at the shops costs the same in every plan, so it stays off the bill. This is the test of S15: what does not change with the decision does not belong into the decision.</p>
<p>Read the letter once more, slowly. Ms. Thu asks "how many warehouses". But a question in a letter is already an answer to another question, which somebody has asked himself before he wrote. What does she really have to decide, and until when? Write your answer down now. You will compare it with your page at the end, and you may be surprised.</p>
<div data-ask="0"></div>` },
  { id: 'count', lens: 'data', title: '1. Where do the pallets go?', html: R`
<p>You will be tempted to begin with the map, because it is the nice part. But the map shows you cities, and all of them look equally important. The file <code>pallets.csv</code> has the orders of 52 weeks for each city, so look at them first.</p>
<div data-run="0"></div>
<p>There are ${fmt(ALLQ)} pallets in an average week. HCMC and Hanoi take ${pc((Q[top[0]] + Q[top[1]]) / ALLQ)} of them, the five largest cities ${pc(sum(top.slice(0, 5).map(i => Q[i])) / ALLQ)}. Dien Bien and Kon Tum get 5 or 6 pallets. So a truck goes to HCMC 26 times a week, and to Dien Bien it goes almost empty. Already now you know something about the answer: a few cities will decide where the warehouses stand, and the many small ones will decide how difficult the daily work is.</p>
<p>Then look at the time. What do you expect to see in a year with a new year festival?</p>
<div data-fig="weeks"></div>
<p>The weeks are not equal. After the new year holidays there are only ${Math.min(...TOT)} pallets, and in November ${fmt(Math.max(...TOT))}. A network for ten years is planned for the average. But somebody must live through week 47, too. Our model will not see this week, because it knows only one number for each city. So keep the question for the page: is there enough space and are there enough trucks in the strongest week?</p>
<div data-ask="1"></div>` },
  { id: 'km', lens: 'math', title: '2. What does a kilometer cost?', html: R`
<p>Now the prices. There are many of them in the table, and it is not clear which one matters. Bring them to one unit: what does it cost to move <b>one pallet</b> by one kilometer?</p>
$$\text{large: } \frac{22{,}000}{22} = 1{,}000 \text{ VND} \qquad\qquad \text{small: } \frac{2 \cdot 12{,}000}{8} = 3{,}000 \text{ VND}$$
<p>The small truck is paid for the way back, too, so it counts twice. A kilometer on a small truck costs three times as much. Stay with this number for a moment, because everything in this project follows from it.</p>
<p>Why does a second warehouse save freight? Most people answer that it makes the way shorter, but this is wrong. A pallet for Vinh drives past Vinh to a warehouse in the north and comes back. Usually a warehouse makes the way <b>longer</b>. But it turns <b>expensive kilometers into cheap ones</b>. A pallet for Hanoi, straight from the factory on a small truck, drives ${fmt(km('HCMC', 'Hanoi'))} km for ${fmt(km('HCMC', 'Hanoi') * 3 / 1000, 1)} million VND. On a large truck it costs ${fmt(km('HCMC', 'Hanoi') / 1000, 1)} million. If both kinds of trucks cost the same, no warehouse outside HCMC would save a single dong of freight.</p>
<div data-run="1"></div>
<p>(You know this from S20: full trucks for the long way, small ones for the last part. A small truck that is not full costs even more per pallet, but our 3,000 VND believe that it always is full. Remember this sentence, because it comes back in Part 4.)</p>
<div data-ask="2"></div>` },
  { id: 'bill', lens: 'tech', title: '3. A fair judge', html: R`
<p>Ms. Thu, the consultant, Mr. Binh and you will all have plans. How will you compare them? Write the judge <b>before</b> you have a favorite. If you write it later, you will find good reasons why the bill of your own plan does not need this or that line. It is the rule for the scoring tables of S15. For a list $S$ of warehouses:</p>
$$\text{cost} = \sum_{s \in S} \text{rent}_s + \sum_c q_c \cdot \min_{s \in S}\big(1.0 \cdot d_{\text{factory}, s} + 3.0 \cdot d_{s, c}\big)$$
<p>($q_c$: pallets of city $c$, $d$: kilometers, prices in thousand VND.) The minimum is important, and it is easy to write it wrongly. A city does not belong to the <b>nearest</b> warehouse, but to the one with the cheapest <b>whole way</b>, from the factory to the shop. Test it in your head with one city between two warehouses, before you let the computer do it for all.</p>
<div data-run="2"></div>
<div data-ask="3"></div>` },
  { id: 'today', lens: 'sc', title: '4. What does today cost?', html: R`
<p>Which plan should the judge see first? It should not be the best one, but the one of today. If your model cannot explain the bills that the company really pays, nobody should believe its dreams. And you need today for another reason, because every saving is a difference, and a difference has two ends.</p>
${tab(['Million VND a week', 'Rent and people', 'Large trucks', 'Small trucks', 'Together'], [['Hanoi, HCMC', ...Net.guess.truck.Today.map(x => fmt(x)), `<b>${fmt(G('Today'))}</b>`], ['The consultant: Hanoi, Hai Phong, Da Nang, HCMC, Can Tho', ...Net.guess.truck.Five.map(x => fmt(x)), `<b>${fmt(G('Five'))}</b>`]])}
<p>Now the consultant. The five centers save ${fmt(Net.guess.truck.Today[2] - Net.guess.truck.Five[2])} million for small trucks, and cost ${fmt(Net.guess.truck.Five[0] - Net.guess.truck.Today[0])} million more rent. This is not a good exchange. Is he a bad consultant? Perhaps his advice was right for the company from which he took it. If the competitor sells five times as much, his freight is five times as large and his rents are not, and then five centers may be best. You have seen in R6 how the best number grows with the volume. A network that fits him does not have to fit you. <b>Copy the calculation, and not the result.</b></p>
<div data-ask="4"></div>` },
  { id: 'board', lens: 'sc', title: '5. Your own network', html: R`
<p>Before you ask the computer, do it by hand. You will have to defend the result in front of people who know the country, and for this you must have a feeling for the bill. Click cities to open or close a warehouse. Try to be cheaper than today, and then try to be cheaper than 1,470.</p>
<div data-fig="board"></div>
<p>If you are stuck, look at the three lines of the bill: which one is large, and what makes it large? Then try the neighbors of a city, too, because they have other rents. And do not look for the "middle of the country". R6 has shown you what lives there. Look for places from which <b>many pallets</b> have a short way.</p>
<p>The board saves your network. Let your judge look at it:</p>
<div data-run="3"></div>
<div data-ask="5"></div>` },
  { id: 'model', lens: 'math', title: '6. The whole country', html: R`
<p>How good is your network? You can compare it with today, and you do not know what else is possible. With 25 cities and at most five warehouses there are 68,405 networks. Write the model of R6, with the price of the whole way in each arc:</p>
$$\min \sum_s r_s\,y_s + \sum_{s,c} k_{sc}\,x_{sc} \qquad \sum_s x_{sc} = 1 \qquad x_{sc} \le y_s$$
<p>Notice the tight form of the last rule. You know why it is there.</p>
<div data-run="4"></div>
<p>Ninh Binh, Quang Ngai and HCMC, for <b>1,452.6</b> million a week. Today costs ${fmt(G('Today'))}. So the best network saves ${pc(1 - 1452.6 / G('Today'), 1)}, and the solver has proved that nobody can save more.</p>
<p>Stop here for a moment, because this is where many projects end. "The optimal network has three warehouses and saves 5%." Then comes the slide with the map, and everybody claps. But you have seen in project 3 what happens to such numbers when they meet the world. A proof speaks about the model. It says nothing about Sao Mai. So we will ask three questions now. Is this network special, or are there many like it? Will real trucks drive what the model believes? And was it the right question?</p>
<div data-ask="6"></div>` },
  { id: 'list', lens: 'data', title: '7. Thirteen others', html: R`
<p>Begin with the first one. Calculate all 68,405 networks, and keep the ones that cost at most 2% more. Your prices are not more exact than this, so within 2% nobody can say who is the best.</p>
<div data-run="5"></div>
${tab(['Network', 'Million a week'], [['Ninh Binh, Quang Ngai, HCMC', '1,452.6'], ['Ninh Binh, Quy Nhon, HCMC', '1,452.9'], ['Ninh Binh, Pleiku, HCMC', '1,453.9'], ['Ninh Binh, Kon Tum, HCMC', '1,454.3'], ['Ninh Binh, HCMC', '1,460.5'], ['… and 9 more, up to', '1,480']])}
<p>There are 14 of them. Do not look at the first one now, but at what they have in common. HCMC is in <b>all</b> of them. Nine have Ninh Binh, and the other five have Thanh Hoa, 60 km further south. Hanoi is in none. In the middle, almost everything is possible, even nothing at all.</p>
<p>This is a much better message than "the best network". Two things are clear: stay in HCMC, and move the north a little to the south, out of the expensive city. They do not depend on small mistakes in your prices, because all good plans say the same. One thing is open: the middle of the country. There, the money does not decide. Something else may decide, and we do not know yet what it is.</p>
<div data-ask="7"></div>
<div data-essay="0"></div>` },
  { id: 'monday', lens: 'tech', title: '8. Real trucks, real orders', html: R`
<p>Now take the second question. You show the map to Mr. Binh. He looks at it for a long time and says: "Your trucks are always full. Mine are not."</p>
<p>He is right, and he has found the sentence that you should remember from Part 1. The model pays for a city with 5 pallets exactly $\frac58$ of a truck. In reality a whole truck drives, or it visits several cities on one trip. How much does this matter? You can discuss it, or you can let the trucks drive.</p>
<p>So take one real day: half of the orders of week 20. For each warehouse, full trucks go out and back. The rest of each city, 1 to 7 pallets, must be put together in tours. This is the problem of R7, and you solve it with break and repair (R13). Before you press the button, guess how many percent more than the model the real trucks will drive.</p>
<div data-fig="day"></div>
<div data-run="6"></div>
<p>For the network with three warehouses, the model believed ${fmt(Net.day.Three.believed)} km, but the trucks drive <b>${fmt(Net.day.Three.km)} km</b>. That is ${pc(Net.day.Three.km / Net.day.Three.believed - 1)} more, although our tours are very good. With worse tours it would be more.</p>
<div data-ask="8"></div>` },
  { id: 'factor', lens: 'data', title: '9. The mistake has a pattern', html: R`
<p>One day is not enough to decide this. Take four weeks, 10, 20, 30 and 40, and all four networks. Divide the real kilometers by the ones that the model believes. If the factor is the same everywhere, we can relax. Is it?</p>
<div data-run="7"></div>
${tab(['', ...Object.keys(PL).map(k => NM[k])], [['Real / model', ...Object.keys(PL).map(k => `<b>${fmt(Net.factor[k], 2)}</b>`)], ['Six other weeks', '1.16', '1.16', '1.18', '1.24']])}
<p>It is not. <b>The more warehouses, the worse the trucks are used.</b> With five warehouses, each of them has only a few pallets left over for the small cities, and fewer possibilities to combine them. It is the density of R7: you have cut one large set of small orders into five small sets. The model did not only make a mistake. It made a mistake <b>in favor of the consultant</b>.</p>
<p>Why does this matter more than the size of the mistake? If a model is 17% too low for <b>every</b> plan, the best plan stays the best, and only the money is wrong. If the mistake is larger for some plans than for others, it can change the winner. So when you test a model, do not only ask how wrong it is. Ask if it is equally wrong for everybody.</p>
<p>And one more check. We found the factors with four weeks. Six other weeks give almost the same ones, a little higher, in the same order. So they are more than an accident. (Compare K2: learn on some weeks, test on others.)</p>
<div data-ask="9"></div>` },
  { id: 'again', lens: 'data', title: '10. The decision again', html: R`
<p>Now correct the bill. The rent and the large trucks stay, and the small trucks get their factor. Does the answer change? Say first in which direction the distances should move, and then look.</p>
${tab(['Million VND a week', 'Model', 'With real trucks'], Object.keys(PL).map(k => [NM[k], fmt(G(k)), `<b>${fmt(sum(B(k).slice(0, 3)))}</b>`]))}
<p>The order stays, but one distance has grown. Between two and three warehouses there were 8 million a week in the model. Now there are ${fmt(sum(B('Two').slice(0, 3)) - sum(B('Three').slice(0, 3)))}. Expensive small trucks make a warehouse in the middle a little more useful, because it saves the longest trips.</p>
<p>So the correction of Mr. Binh was not a detail. And look at how we worked, because you can use it in every large project. We did not throw the simple model away because it was wrong. It has looked at 68,405 networks, and no careful model could do this. Then a careful one looked at the best four, and the difference between the two flowed back. Never mix up the two jobs: the simple model <b>finds</b>, the careful one <b>decides</b>.</p>
<div data-ask="10"></div>` },
  { id: 'stock', lens: 'sc', title: '11. And the stock?', html: R`
<p>Somebody on the board will ask: "And the stock?" It is a good question, since S16 and S18 told you: more places, more stock. You could answer with a square root. It is better to measure. Take the orders of all cities that belong to a warehouse, week by week, and look at how much the <b>sum</b> varies. A new pallet needs 2 weeks from the decision to the shelf, and we want 95%.</p>
$$\text{safety stock}_s = 1.645 \cdot \sqrt{2} \cdot \sigma_s$$
<div data-run="8"></div>
<p>Two warehouses need 300 pallets, and five need 335. In money this is ${fmt(B('Two')[3])} against ${fmt(B('Five')[3])} million a week, so the difference is <b>smaller than the rent of a car park</b>. The root law would have promised 58% more pallets for five places. Why is it so little? The common wave is one reason, because all cities buy more in November, and pooling cannot help there (S18). And why does it cost so little? A pallet of rice cookers costs 40 million. For telephones it would be fifty times as much, and then this line would be the most important one.</p>
<p>So for rice cookers, stock does not decide the network. Do not write "we did not look at stock". Write "we looked, and it does not matter here". This is a result, and it saves the board an hour.</p>
<div data-ask="11"></div>` },
  { id: 'ship', lens: 'sc', title: '12. The question behind the question', html: R`
<p>Now the third question, and it is the most important step of the project. Was it the right question? Put the whole bill of today in front of you: rent ${fmt(B('Today')[0])}, large trucks <b>${fmt(B('Today')[1])}</b>, small trucks ${fmt(B('Today')[2])}. Until now everybody has talked about warehouses. But the largest line is the road from HCMC to the north, and no network makes it shorter. The factory stands where it stands.</p>
<p>If you cannot make the road shorter, ask whether it must be a <b>road</b>. The country has 3,000 km of coast. A shipping company takes a container from HCMC to Hai Phong, and both harbors are included: 700,000 VND per pallet. The truck to Hanoi costs ${fmt(km('HCMC', 'Hanoi'))},000. From the harbor, a large truck drives the last 120 km.</p>
<p>It is cheap, and you know from S20 that this is not the end of the calculation. The ship takes 10 days longer. During this time, the goods cost money and earn nothing. And the north needs more safety stock, because it must look further ahead: 3.5 weeks and not 2. Will these two costs eat the saving?</p>
<div data-run="9"></div>
<div data-fig="bars"></div>
<p>They do not. Even with stock on the sea and more safety stock, today's network costs <b>${fmt(T('Today', 1))}</b> million a week with the ship, and ${fmt(T('Today'))} without it. That is ${pc(1 - T('Today', 1) / T('Today'))} less, or ${fmt(+YR(T('Today')) - +YR(T('Today', 1)), 1)} billion VND a year. <b>No wall is moved, nobody loses his job, and it can start next month.</b></p>
<p>The best new network saves ${fmt(T('Today') - T('Three'))} million a week, while the ship saves ${fmt(T('Today') - T('Today', 1))}. The ship was not in the 80 slides, and it was not in your assignment. The consultant and Mr. Binh have fought about two or five warehouses, and both stood in front of the same large number without looking at it.</p>
<p class="key">Look at the largest line of the bill, even if nobody has asked about it.</p>
<div data-ask="12"></div>` },
  { id: 'promise', lens: 'sc', title: '13. What decides the middle?', html: R`
<p>One thing is still open, the middle of the country. With the ship, two and three warehouses cost the same: ${fmt(T('Two', 1))} and ${fmt(T('Three', 1))}. So money does not decide. When a model shrugs its shoulders, ask what it does not know. It does not know what the shops want: "Order today, delivery tomorrow morning." A small truck can do this for about 250 km. Count the pallets that lie within 250 km of a warehouse:</p>
${tab(['', 'Tomorrow morning', 'Million a week, with the ship'], Object.keys(PL).map(k => [NM[k], `<b>${pc(near(PL[k], 250))}</b>`, fmt(T(k, 1))]))}
<p>Look at the last two lines. The five centers cost ${fmt(T('Five', 1) - T('Three', 1))} million a week more than the three, and promise <b>less</b>. Hanoi and Hai Phong stand close together, and so do HCMC and Can Tho, so nobody is left for the highlands. Five is a number, and not a service.</p>
<p>Now turn it around, as in R6, and ask how much each promise costs at least. For this you add one rule to the model.</p>
<div data-run="10"></div>
<div data-fig="promise"></div>
<p>84% is almost free. 90% costs about 58 million a week more, and that is 3 billion a year. Is it worth it? The model cannot know, and you should not pretend that it does. But now Ms. Thu can ask her salespeople a question that they can answer: "How much more would we sell in Buon Ma Thuot and Can Tho, if we came tomorrow and not on Thursday?"</p>
<div data-ask="13"></div>` },
  { id: 'road', lens: 'sc', title: '14. "And when the road is gone?"', html: R`
<p>Here is Mr. Binh again: "In October, the water takes the road. Every year. Your map does not know this." Last time he was right, and it improved the model. So do not defend the map, but let it learn. Take away one road, calculate all shortest ways again, and ask the judge.</p>
<div data-run="11"></div>
${tab(['Closed road', 'More per week: today', 'Two', 'Three'], [['Vinh – Dong Hoi', 18, 26, 0], ['Dong Hoi – Hue', 4, 10, 1], ['Da Nang – Quang Ngai', 0, 0, 51], ['Hanoi – Ninh Binh', 87, 121, 121]].map(r => r.map(String)))}
<p>(With the ship.) No closed road is a catastrophe, and this is good to know before the meeting. But read the columns. The warehouse in the middle helps if the floods come north of Hue, because the center can be served from both sides. It has its own weak road, to Da Nang. So a third warehouse does not make the network safe. It makes it safe against <b>other</b> days. And a closed motorway between Ninh Binh and Hanoi would cost 121 million a week, because Hanoi is then reached through Hai Phong.</p>
<p>Snyder and Daskin showed in 2005 that networks can often be made much safer for little money. {{sny}} So do not only ask what a plan costs. Ask what it costs on a bad day.</p>
<div data-ask="14"></div>` },
  { id: 'future', lens: 'data', title: '15. Six futures', html: R`
<p>A bad day passes. A bad lease stays for five years, and nobody knows these five years. So calculate each network in different futures, all with the ship if it sails. The <b>regret</b> is the distance to the best of the four in this future (R6).</p>
<div data-run="12"></div>
<div data-fig="future"></div>
<p>Read the table not for the winner, but for what you can say without knowing the future. <b>Ninh Binh and HCMC is cheaper than today in every future</b>, by ${fmt(Math.min(...Object.values(Net.future).map(f => f.Today - f.Two)))} to ${fmt(Math.max(...Object.values(Net.future).map(f => f.Today - f.Two)))} million a week. So for this decision you do not need a forecast. <b>Five centers</b> are the worst in every future, and need no further discussion.</p>
<p><b>Three warehouses</b> are different. They are the best in five futures. In the sixth, if sales fall by half, the third rent hurts: 43 million a week. So this decision does depend on something that you do not know. Then you should not decide it now, if you can wait or test.</p>
<p>And the ship? If it stops one day, the trucks still know the way. The decision for the ship can be taken back within a week. A lease cannot. So there are two properties of a decision, whether it is good in every future and whether it can be taken back. Together they tell you the order in which to act.</p>
<p class="key">First do what is good in every future and can be taken back. Then do what is good in every future. Buy a test for the rest.</p>
<div data-ask="15"></div>` },
  { id: 'talk', lens: 'sc', title: '16. Mr. Binh answers', html: R`
<p>The calculation is finished, and nothing has happened yet. You have learned two things from Mr. Binh that were in no file. Now you want him on your side, because he will have to do it. If he does not believe in the ship, the containers will always be a day late, and he will have reasons for it. He also knows the 38 people who work in the warehouse in Hanoi. For each of his sentences, choose the answer that you would give.</p>
<div data-fig="talk"></div>
<div data-essay="1"></div>` },
  { id: 'picture', lens: 'data', title: '17. One chart', html: R`
<p>One chart fits on the page. Which one should it be? It must carry the message if somebody reads nothing else. Ms. Thu asked "how many warehouses?", and your answer is "first the ship". So the chart must show both, and it must show that the second one is larger than the first. Draw four networks, each with trucks and with the ship, in billion VND a year.</p>
<div data-run="13"></div>` },
  { id: 'write', lens: 'sc', title: '18. Write the page', html: R`
<p>Now write the page, for Ms. Thu and the board, with at most 350 words, in English. Mr. Binh and the consultant will read it, too. She asked one question. You will answer another one first, and you must do it in such a way that she feels understood and not corrected. Compare with the sentence that you wrote at the beginning: what does she really have to decide?</p>
<ol><li>The answer in two sentences: what to do now, and what to do in March.</li><li>The ship: how much it saves in a year, with the stock on the sea already paid, and what gets worse.</li><li>The north: Ninh Binh and not Hanoi. What it saves, in which futures you tested it, and what it means for 38 people.</li><li>The middle: what a third warehouse brings and what it risks. Suggest a small test and a date to decide.</li><li>Why not five. One sentence, polite.</li><li>What you do not know: the prices are estimates, moving costs money once, and the strongest week needs its own check.</li><li>What you need on Friday: one decision.</li></ol>
<p>Numbers for the page, in billion VND a year: today ${YR(T('Today'))}. Today with the ship ${YR(T('Today', 1))}. Ninh Binh and HCMC with the ship ${YR(T('Two', 1))}, with Quang Ngai ${YR(T('Three', 1))}. The five centers, with trucks as suggested, ${YR(T('Five'))}. Moving from Hanoi costs about 4 billion once (new shelves, double rent, and money for the people). So it pays back in a little more than two years.</p>
<div data-fig="paper"></div>` },
  { id: 'grade', lens: 'sc', title: '19. Grade it like a stranger', html: R`
<p>Wait one day if you can. Then read the page twice, once as Ms. Thu, who has two minutes before the board meets, and once as the consultant, who looks for a mistake. Tick only what is really there.</p>
<div data-fig="rubric"></div>
<p>The page is now in your <a href="#portfolio">portfolio</a>. Geoffrion and Graves planned such a network in 1974 with a computer that filled a room. {{gfg}} You did it in a browser. But their most important work was yours, too, and no computer has made it easier: to ask, to check, and to explain.</p>
<p>Stage 4 also has an exam: <a href="#exam-4">36 questions in 120 minutes, with new numbers each time</a>.</p>` }],
  mine: [[R`Explain it`, R`Explain in three sentences, without a number of kilometers, why the answer to "how many warehouses?" was a ship. What did you look at that the others did not?`], [R`Use it`, R`Take a question that somebody has asked you, at work or at university. Write down the whole bill behind it. Which line is the largest, and is the question about this line?`], [R`Doubt it`, R`Your page rests on invented prices. Which two of them would change your advice if they were wrong by 30%, and how could the company check them within a week?`]],
  asks: [
    { q: 'Why does unloading at the shops stay off the bill?', opts: [['It is the same in every plan', 'A bill for a decision contains only what the decision can change.'], ['It is too small', 'It can be large. But it does not depend on the network.'], ['The shops pay it', 'Perhaps, but this is not the reason.']] },
    { q: 'Dien Bien gets 6 pallets a week, in two deliveries. How full is a small truck that goes only there?', opts: [['Less than half', '3 of 8 pallets. So it should visit somebody else, too.'], ['Three quarters', 'That would be one delivery a week.'], ['Full', 'A small truck carries 8.']] },
    { q: 'A warehouse in Can Tho makes the way to Can Tho a little longer, not shorter. Why can it still save freight?', opts: [['More of the way is driven by large trucks', 'A pallet-kilometer costs a third there.'], ['It cannot', 'It can. It only has to save more than its rent.'], ['Because Can Tho has a harbor', 'We did not use it.']] },
    { q: 'Vinh is nearer to Hanoi than to HCMC. Must it be served from Hanoi?', opts: [['The judge decides by the cost of the whole way', 'Here it is Hanoi. But if goods for Hanoi come from the south, they have driven through Vinh already.'], ['Yes, always the nearest one', 'This was right in R6, where we did not pay for the way from the factory.'], ['No, always from the factory', 'Small trucks for 1,300 km are very expensive.']] },
    { q: 'The consultant says: "Your competitor saves 40% on small trucks with five centers." What do you answer?', opts: [['Show me all lines of his bill, and how much he sells', 'The rent is paid once, however many pallets there are. It is easier to carry for somebody large.'], ['Then we need five, too', 'We would pay 324 million more rent to save 217.'], ['He is lying', 'It can be true, and still be wrong for us.']] },
    { q: 'You open a warehouse, and the bill for large trucks rises. Is this a mistake?', opts: [['No, it is the plan', 'Large trucks take over a part of the way from small ones.'], ['Yes, freight must fall', 'Together it should fall. Not each line.'], ['Yes, the judge is wrong', 'Check it by hand for one city. It is right.']] },
    { q: 'The solver says "optimal". What exactly is proved?', opts: [['No network is cheaper with these prices and this model', 'If a price is wrong, the proof is about a world that does not exist.'], ['No network is cheaper', 'The model knows no traffic, no floods and no half-empty trucks.'], ['The company will save 5%', 'We have not seen a single real truck yet.']] },
    { q: 'Hanoi is in none of the 14 best networks. What is the reason?', opts: [['Its rent is 54 million higher, and Ninh Binh lies only 95 km away', 'And the goods pass Ninh Binh on their way to Hanoi anyway.'], ['Hanoi has too few pallets', 'It has 167 a week, the second most.'], ['The road to Hanoi is bad', 'The model only knows its length.']] },
    { q: 'Why does the model believe in too few kilometers?', opts: [['It pays for parts of trucks', 'But 5 pallets need a whole truck, or a tour with others.'], ['The roads in the file are too short', 'Both numbers use the same roads.'], ['Our tours are bad', 'Even the best tours cannot reach the number of the model.']] },
    { q: 'You use the same factor of 1.15 for all networks. Who gets an unfair advantage?', opts: [['The plan with five warehouses', 'Its real factor is 1.23. Its small loads are hard to combine.'], ['The plan with two warehouses', 'Its real factor is 1.14, so it would even be punished a little.'], ['Nobody, one factor is fair', 'The same mistake for all would be fair. It is not the same.']] },
    { q: 'Why not calculate real tours for all 68,405 networks?', opts: [['It would take hours, and the simple model already finds the good ones', 'But take more than one plan from the list, because the order can change.'], ['It is impossible', 'It is only slow. For the best 50, it would be easy.'], ['Tours are random', 'They change a little from run to run. This is not the problem.']] },
    { q: 'The company begins to sell telephones for 2 billion VND a pallet. What happens to the best network?', opts: [['Fewer warehouses, and perhaps an airplane', 'Now stock is expensive, and days on the road cost real money.'], ['More warehouses', 'Each one needs its own stock of very expensive goods.'], ['Nothing', 'The value of a pallet is in two lines of the bill.']] },
    { q: 'Who could have found the ship in the first week?', opts: [['Everybody who sorts the bill by size', 'The largest line first. Nobody did it, because the question was about warehouses.'], ['Only an expert for ships', 'He would know the price. But one phone call is enough for that.'], ['The solver', 'It only chooses from what you have written down.']] },
    { q: '84% tomorrow morning is almost free, and 90% costs 3 billion a year. Why is there such a jump?', opts: [['The last customers live far apart', 'For 84% you need three places. For 90% you need a fourth one, only for a few cities.'], ['The rule is wrong', 'Such curves always become steep at the end (R6, S7).'], ['Small trucks are slow', 'They are equally slow at 84% and at 90%.']] },
    { q: 'A road is closed for two weeks, and it costs 121 million a week more. Is this a reason against Ninh Binh?', opts: [['No. The move saves 36 million in every normal week', 'Even if it happens every year, two weeks cost 242 million, and the rest of the year brings 1.8 billion.'], ['Yes, it is too dangerous', 'Compare the bad weeks with the normal ones.'], ['Yes, because today is safe', 'Today the same closed road costs 87 million a week.']] },
    { q: 'Why does the ship come first, and not the new warehouse?', opts: [['It brings more, starts sooner, and you can stop it', 'If you are wrong, you have lost some weeks and not five years.'], ['Because ships are modern', 'They are the oldest transport in this course.'], ['Because the lease ends in March', 'This is a reason to decide about the north soon, too.']] }],
  essays: [
    { q: 'Ms. Thu calls: "So, what is the best network?" Answer her in a few sentences, with the list of 14 in mind.', min: 45, answer: 'There is not only one. Of 68,405 possible networks, 14 are within 2% of the best one, and our data are not more exact than that. But these 14 agree on two things. HCMC is in all of them, so we stay there. And none of them has Hanoi: the north is served from Ninh Binh or Thanh Hoa, where a hall is cheaper and the goods from the factory pass anyway. They do not agree about the middle of the country. There, a third warehouse costs almost as much as it saves, and the place does not matter much. So for the north I can give you a clear answer. For the middle, please tell me first what faster delivery is worth to you.', points: ['Says that many networks are equally good, and why 2% is no real difference', 'Separates what is the same in all good plans from what is open', 'Asks for the information that decides the open part'] },
    { q: 'Write to Mr. Binh. You need his help for the ship, for Ninh Binh, and for the test in the middle.', min: 60, answer: 'Dear Mr. Binh, you told me that trucks are never full. I took ten real weeks, and you were right: they drive 14% to 23% more than my first model believed. With five warehouses it is the worst. This is now on page one of my calculation, with your name. I need your help with three things. First, the ship to Hai Phong. On paper it saves more than any warehouse. You know the harbor and I do not: what goes wrong there, and how many days do we really need? Second, the north. Ninh Binh is cheaper than Hanoi, but 38 people work there, and you know them. Before the board decides anything, I would like to talk with you about who could come along, who could drive from Hanoi, and what we owe the others. Third, the floods. Could you mark on the map which roads were closed in the last five years, and for how long? Then we test a small hall in the middle for a year, and you decide after each month if it helps your drivers.', points: ['Names what he was right about, with the number', 'Asks for things that only he knows: harbor, people, floods', 'Speaks about the people in Hanoi openly, and gives him a real part in the decision'] }],
  runs: [
    { files: 1, task: 'Read the orders. <code>q</code> is the mean number of pallets a week for each city, and <code>total</code> the pallets of the whole country in each week.', start: IMP + R`
orders = pd.read_csv("pallets.csv", index_col="city")          # 25 cities, 52 weeks

q =
total =

print(q.sort_values(ascending=False).head(6).round(0))
share = q.sort_values(ascending=False).cumsum() / q.sum()
print("largest 2:", round(share.iloc[1], 2), " largest 5:", round(share.iloc[4], 2))
print("mean week", round(total.mean()), " strongest", total.max(), "in week", total.idxmax(), " weakest", total.min(), "in week", total.idxmin())`, check: R`
assert len(q) == 25 and abs(q.sum() - 941.87) < .1, "One number per city: the mean of each row, axis=1"
assert len(total) == 52 and total.max() == 1249, "One number per week: the sum of each column"`, hint: '<code>orders.mean(axis=1)</code> and <code>orders.sum(axis=0)</code>', answer: IMP + R`
orders = pd.read_csv("pallets.csv", index_col="city")          # 25 cities, 52 weeks

q = orders.mean(axis=1)
total = orders.sum(axis=0)

print(q.sort_values(ascending=False).head(6).round(0))
share = q.sort_values(ascending=False).cumsum() / q.sum()
print("largest 2:", round(share.iloc[1], 2), " largest 5:", round(share.iloc[4], 2))
print("mean week", round(total.mean()), " strongest", total.max(), "in week", total.idxmax(), " weakest", total.min(), "in week", total.idxmin())`, done: 'The strongest week has 33% more pallets than the average one. Write this number down for the page.' },
    { files: 1, task: 'The price of a pallet and a kilometer, in thousand VND. Then: a warehouse in Ninh Binh for the pallets of the nine northern cities. What does it save against small trucks from the factory?', start: IMP + R`
large =                                         # 22,000 VND per km, 22 pallets, one way
small =                                         # 12,000 VND per km, 8 pallets, out and back

far = pd.read_csv("far.csv", index_col="city")
q = pd.read_csv("pallets.csv", index_col="city").mean(axis=1)
north = ["Dien Bien", "Hai Phong", "Hanoi", "Lang Son", "Lao Cai", "Ninh Binh", "Son La", "Thanh Hoa", "Vinh"]

straight = sum(q[c] * small * far.loc["HCMC", c] for c in north) / 1000                       # million VND a week
through = sum(q[c] * (large * far.loc["HCMC", "Ninh Binh"] + small * far.loc["Ninh Binh", c]) for c in north) / 1000
print(f"large truck {large}, small truck {small} thousand VND per pallet and km")
print(f"straight: {straight:,.0f}   through Ninh Binh: {through:,.0f}   saved: {straight - through:,.0f} million a week, for a rent of 90")`, check: R`
assert abs(large - 1) < 1e-9, "22,000 VND shared by 22 pallets, in thousand VND"
assert abs(small - 3) < 1e-9, "The truck drives each kilometer twice: 2 * 12 / 8"`, hint: '<code>22 / 22</code> and <code>2 * 12 / 8</code>, in thousand VND.', answer: IMP + R`
large = 22 / 22                                 # 22,000 VND per km, 22 pallets, one way
small = 2 * 12 / 8                              # 12,000 VND per km, 8 pallets, out and back

far = pd.read_csv("far.csv", index_col="city")
q = pd.read_csv("pallets.csv", index_col="city").mean(axis=1)
north = ["Dien Bien", "Hai Phong", "Hanoi", "Lang Son", "Lao Cai", "Ninh Binh", "Son La", "Thanh Hoa", "Vinh"]

straight = sum(q[c] * small * far.loc["HCMC", c] for c in north) / 1000                       # million VND a week
through = sum(q[c] * (large * far.loc["HCMC", "Ninh Binh"] + small * far.loc["Ninh Binh", c]) for c in north) / 1000
print(f"large truck {large}, small truck {small} thousand VND per pallet and km")
print(f"straight: {straight:,.0f}   through Ninh Binh: {through:,.0f}   saved: {straight - through:,.0f} million a week, for a rent of 90")`, done: 'A warehouse in the north is worth many times its rent. The question is never "one or two". It begins at two or three.' },
    { files: 1, task: 'Write the judge. For each city, <code>who</code> is the position of the warehouse with the cheapest whole way. Then test it with one warehouse and with today.', start: IMP + R`
cities = pd.read_csv("cities.csv", index_col="city")
C = list(cities.index)
far = pd.read_csv("far.csv", index_col="city").loc[C, C].values
q = pd.read_csv("pallets.csv", index_col="city").loc[C].mean(axis=1).values
rent = cities["rent"].values * 18                              # 5 -> 90, 6 -> 108, 8 -> 144, 9 -> 162 million a week

def judge(plan):
    s = [C.index(name) for name in plan]
    way = 1.0 * far[C.index("HCMC"), s][:, None] + 3.0 * far[s]             # way[i, c]: thousand VND per pallet
    who =
    come = (far[C.index("HCMC"), s][who] * q).sum() / 1000
    go = (3.0 * far[s][who, range(25)] * q).sum() / 1000
    return rent[s].sum(), come, go

for plan in (["HCMC"], ["Hanoi", "HCMC"], ["Hanoi", "Hai Phong", "Da Nang", "HCMC", "Can Tho"]):
    r, a, b = judge(plan)
    print(f"{r + a + b:7,.0f} = rent {r:4.0f} + large trucks {a:4.0f} + small trucks {b:5.0f}   {plan}")`, check: R`
assert abs(sum(judge(["Hanoi", "HCMC"])) - 1535.0) < .2, f"Today: {sum(judge(['Hanoi', 'HCMC'])):.1f} and not 1,535.0. Take the row with the smallest way for each column"
assert abs(sum(judge(["HCMC"])) - 2629.0) < .5`, hint: '<code>way.argmin(axis=0)</code>', answer: IMP + R`
cities = pd.read_csv("cities.csv", index_col="city")
C = list(cities.index)
far = pd.read_csv("far.csv", index_col="city").loc[C, C].values
q = pd.read_csv("pallets.csv", index_col="city").loc[C].mean(axis=1).values
rent = cities["rent"].values * 18                              # 5 -> 90, 6 -> 108, 8 -> 144, 9 -> 162 million a week

def judge(plan):
    s = [C.index(name) for name in plan]
    way = 1.0 * far[C.index("HCMC"), s][:, None] + 3.0 * far[s]             # way[i, c]: thousand VND per pallet
    who = way.argmin(axis=0)
    come = (far[C.index("HCMC"), s][who] * q).sum() / 1000
    go = (3.0 * far[s][who, range(25)] * q).sum() / 1000
    return rent[s].sum(), come, go

for plan in (["HCMC"], ["Hanoi", "HCMC"], ["Hanoi", "Hai Phong", "Da Nang", "HCMC", "Can Tho"]):
    r, a, b = judge(plan)
    print(f"{r + a + b:7,.0f} = rent {r:4.0f} + large trucks {a:4.0f} + small trucks {b:5.0f}   {plan}")`, done: 'From now on, this judge and your other functions are in the file network.py. Open it with <code>print(open("network.py").read())</code>.' },
    { files: 1, task: 'Your network from the board is in <code>mynetwork.csv</code>. Compare it with today. Put your cost into <code>mine</code>, and the share of pallets within 250 km into <code>close</code>.', start: IMP + R`from network import judge, number, far, pallets

plan = list(pd.read_csv("mynetwork.csv")["city"])
print(plan)
rent, large, small, who = judge(plan)
today = sum(judge(["Hanoi", "HCMC"])[:3])

mine =
close =                                                        # far[number(plan)] has one row per warehouse

print(f"mine {mine:,.0f}, today {today:,.0f}, difference {mine - today:,.0f} million a week")
print(f"within 250 km: {close:.0%} of the pallets")`, check: R`
assert abs(mine - (rent + large + small)) < 1e-6, "Add the three lines of the bill"
assert abs(close - pallets[far[number(plan)].min(axis=0) <= 250].sum() / pallets.sum()) < 1e-9, "First the nearest warehouse of each city, then the pallets of the cities with at most 250 km"`, hint: '<code>pallets[far[number(plan)].min(axis=0) &lt;= 250].sum() / pallets.sum()</code>', answer: IMP + R`from network import judge, number, far, pallets

plan = list(pd.read_csv("mynetwork.csv")["city"])
print(plan)
rent, large, small, who = judge(plan)
today = sum(judge(["Hanoi", "HCMC"])[:3])

mine = rent + large + small
close = pallets[far[number(plan)].min(axis=0) <= 250].sum() / pallets.sum()

print(f"mine {mine:,.0f}, today {today:,.0f}, difference {mine - today:,.0f} million a week")
print(f"within 250 km: {close:.0%} of the pallets")`, done: 'If your number is below 1,470, you are within 1.2% of the best network. By hand.' },
    { files: 1, wait: 60, task: 'The model for the whole country. Add the two rules. Use the tight way of R6 for the second one.', start: R`from model import Model, total
from network import C, table, rent, judge

T, n = table(), range(len(C))
m = Model("Sao Mai")
y = {s: m.var("open " + C[s], high=1, whole=True) for s in n}
x = {(s, c): m.var(f"{C[s]} serves {C[c]}", high=1) for s in n for c in n}

for c in n:
    m.add(                              , f"{C[c]} is served")
for s, c in x:
    m.add(                              , f"only open {s}-{c}")

m.min(total(rent[s] * y[s] for s in n) + total(T[s, c] * x[s, c] for s, c in x))
print(m.solve())
plan = [C[s] for s in n if y[s].value > 0.5]
print(plan, round(m.value, 1), " no network is below", round(m.bound, 1))
print("judge:", round(sum(judge(plan)[:3]), 1), "  today:", round(sum(judge(["Hanoi", "HCMC"])[:3]), 1))`, check: R`
assert abs(m.value - 1452.6) < .3, f"{m.value:.1f} and not 1,452.6. Each city is served exactly once, and only by an open warehouse"
assert set(plan) == {"HCMC", "Ninh Binh", "Quang Ngai"}`, hint: '<code>total(x[s, c] for s in n) == 1</code> and <code>x[s, c] &lt;= y[s]</code>', answer: R`from model import Model, total
from network import C, table, rent, judge

T, n = table(), range(len(C))
m = Model("Sao Mai")
y = {s: m.var("open " + C[s], high=1, whole=True) for s in n}
x = {(s, c): m.var(f"{C[s]} serves {C[c]}", high=1) for s in n for c in n}

for c in n:
    m.add(total(x[s, c] for s in n) == 1, f"{C[c]} is served")
for s, c in x:
    m.add(x[s, c] <= y[s], f"only open {s}-{c}")

m.min(total(rent[s] * y[s] for s in n) + total(T[s, c] * x[s, c] for s, c in x))
print(m.solve())
plan = [C[s] for s in n if y[s].value > 0.5]
print(plan, round(m.value, 1), " no network is below", round(m.bound, 1))
print("judge:", round(sum(judge(plan)[:3]), 1), "  today:", round(sum(judge(["Hanoi", "HCMC"])[:3]), 1))`, done: 'Your judge and the solver agree. This is a test of both.' },
    { files: 1, wait: 90, task: 'All networks with one to five warehouses. Keep in <code>good</code> those that cost at most 2% more than the best one, and count how often each city is in them.', start: R`from itertools import combinations
from collections import Counter
from network import C, table, rent

T = table()
every = [(rent[list(S)].sum() + T[list(S)].min(axis=0).sum(), S) for k in range(1, 6) for S in combinations(range(25), k)]
every.sort()
best = every[0][0]

good =

print(len(every), "networks, best", round(best, 1), "| within 2%:", len(good))
for cost, S in good:
    print(round(cost, 1), [C[s] for s in S])
print(Counter(C[s] for cost, S in good for s in S))`, check: R`
assert len(every) == 68405
assert len(good) == 14, f"{len(good)} networks. At most 2% more: cost <= 1.02 * best"`, hint: '<code>[(cost, S) for cost, S in every if cost &lt;= 1.02 * best]</code>', answer: R`from itertools import combinations
from collections import Counter
from network import C, table, rent

T = table()
every = [(rent[list(S)].sum() + T[list(S)].min(axis=0).sum(), S) for k in range(1, 6) for S in combinations(range(25), k)]
every.sort()
best = every[0][0]

good = [(cost, S) for cost, S in every if cost <= 1.02 * best]

print(len(every), "networks, best", round(best, 1), "| within 2%:", len(good))
for cost, S in good:
    print(round(cost, 1), [C[s] for s in S])
print(Counter(C[s] for cost, S in good for s in S))`, done: 'With 25 places, you can calculate all of them. With 300, you would need the solver again: forbid the best plan, and ask for the next one.' },
    { files: 1, wait: 60, task: 'One real day: half of the orders of week 20, three warehouses. <code>tours</code> plans the small trucks. How many kilometers does the model believe? It pays each pallet for $\\frac18$ of a truck, out and back.', start: R`from network import C, far, orders, judge, number, tours

plan = ["Ninh Binh", "Quang Ngai", "HCMC"]
who = judge(plan)[3]
day = orders.values[:, 19] // 2                  # pallets of this day for each city
real = believed = 0
for j, home in enumerate(number(plan)):
    mine = [c for c in range(25) if who[c] == j and day[c] > 0]
    km, trucks, trips = tours(home, {c: day[c] for c in mine})
    real += km
    believed +=
    print(f"{plan[j]}: {sum(day[c] for c in mine)} pallets, {trucks} trucks, {km:,.0f} km. Tours: {trips}")
print(f"real {real:,.0f} km, the model believes {believed:,.0f} km: factor {real / believed:.3f}")`, check: R`
assert abs(believed - ${plain(Net.day.Three.believed)}) < 1, f"{believed:,.0f}. For each city: pallets / 8 * 2 * kilometers"
assert 1.1 < real / believed < 1.25`, hint: '<code>sum(day[c] / 8 * 2 * far[home, c] for c in mine)</code>', answer: R`from network import C, far, orders, judge, number, tours

plan = ["Ninh Binh", "Quang Ngai", "HCMC"]
who = judge(plan)[3]
day = orders.values[:, 19] // 2                  # pallets of this day for each city
real = believed = 0
for j, home in enumerate(number(plan)):
    mine = [c for c in range(25) if who[c] == j and day[c] > 0]
    km, trucks, trips = tours(home, {c: day[c] for c in mine})
    real += km
    believed += sum(day[c] / 8 * 2 * far[home, c] for c in mine)
    print(f"{plan[j]}: {sum(day[c] for c in mine)} pallets, {trucks} trucks, {km:,.0f} km. Tours: {trips}")
print(f"real {real:,.0f} km, the model believes {believed:,.0f} km: factor {real / believed:.3f}")`, done: 'Look at the tours. Some of them take three days. Mr. Binh will tell you which ones no driver wants.' },
    { files: 1, wait: 120, task: 'Four networks and four weeks. <code>real_week(plan, week)</code> gives the real kilometers and the ones that the model believes. Calculate the factor of each network: all real kilometers divided by all believed ones.', start: R`from network import real_week

plans = {"today": ["Hanoi", "HCMC"], "two": ["Ninh Binh", "HCMC"], "three": ["Ninh Binh", "Quang Ngai", "HCMC"],
         "five": ["Hanoi", "Hai Phong", "Da Nang", "HCMC", "Can Tho"]}
factor = {}
for name, plan in plans.items():
    weeks = [real_week(plan, w) for w in (10, 20, 30, 40)]     # a list of (real, believed)
    factor[name] =
    print(f"{name:6} {factor[name]:.3f}   single weeks: {[round(a / b, 2) for a, b in weeks]}")`, check: R`
assert 1.12 < factor["today"] < 1.17 and 1.2 < factor["five"] < 1.26, "Add the real kilometers of the four weeks, and divide by the sum of the believed ones"
assert factor["five"] > factor["three"] > factor["two"]`, hint: '<code>sum(a for a, b in weeks) / sum(b for a, b in weeks)</code>', answer: R`from network import real_week

plans = {"today": ["Hanoi", "HCMC"], "two": ["Ninh Binh", "HCMC"], "three": ["Ninh Binh", "Quang Ngai", "HCMC"],
         "five": ["Hanoi", "Hai Phong", "Da Nang", "HCMC", "Can Tho"]}
factor = {}
for name, plan in plans.items():
    weeks = [real_week(plan, w) for w in (10, 20, 30, 40)]     # a list of (real, believed)
    factor[name] = sum(a for a, b in weeks) / sum(b for a, b in weeks)
    print(f"{name:6} {factor[name]:.3f}   single weeks: {[round(a / b, 2) for a, b in weeks]}")`, done: 'More warehouses, worse trucks. You can find such a pattern only if you test more than one plan.' },
    { files: 1, task: 'The safety stock of a network, in pallets and in money. The orders of each warehouse are added week by week before you measure how much they vary.', start: R`import numpy as np
from network import orders, judge

def safety(plan, weeks=2):
    who = judge(plan)[3]
    pallets = 0
    for j in range(len(plan)):
        together = orders.values[who == j].sum(axis=0)           # 52 numbers: all cities of this warehouse
        pallets +=                                               # 95%: 1.645
    return pallets

for plan in (["HCMC"], ["Hanoi", "HCMC"], ["Ninh Binh", "Quang Ngai", "HCMC"], ["Hanoi", "Hai Phong", "Da Nang", "HCMC", "Can Tho"]):
    p = safety(plan)
    print(f"{p:4.0f} pallets, {p * 40 * 0.20 / 52:5.1f} million VND a week   {plan}")`, check: R`
assert abs(safety(["Hanoi", "HCMC"]) - 300) < 2, f"Today: {safety(['Hanoi', 'HCMC']):.0f} and not 300 pallets. 1.645 * sqrt(weeks) * standard deviation (ddof=1)"`, hint: '<code>1.645 * np.sqrt(weeks) * together.std(ddof=1)</code>', answer: R`import numpy as np
from network import orders, judge

def safety(plan, weeks=2):
    who = judge(plan)[3]
    pallets = 0
    for j in range(len(plan)):
        together = orders.values[who == j].sum(axis=0)           # 52 numbers: all cities of this warehouse
        pallets += 1.645 * np.sqrt(weeks) * together.std(ddof=1)
    return pallets

for plan in (["HCMC"], ["Hanoi", "HCMC"], ["Ninh Binh", "Quang Ngai", "HCMC"], ["Hanoi", "Hai Phong", "Da Nang", "HCMC", "Can Tho"]):
    p = safety(plan)
    print(f"{p:4.0f} pallets, {p * 40 * 0.20 / 52:5.1f} million VND a week   {plan}")`, done: 'From one warehouse to five, the safety stock grows only by a sixth. The square root law promised much more. The cities buy in the same rhythm.' },
    { files: 1, task: 'Truck or ship for the pallets of the north? Calculate the cost of the goods on the sea: 10 more days, 40 million VND per pallet, 20% a year.', start: R`import numpy as np
from network import C, far, pallets, judge, by_truck, by_ship

plan = ["Hanoi", "HCMC"]                                         # nothing moves
truck, ship = judge(plan, by_truck), judge(plan, by_ship)
north = pallets[ship[3] == 0].sum()
print(f"{north:.0f} pallets a week go north. One pallet: truck {by_truck[C.index('Hanoi')]:,.0f}, ship {by_ship[C.index('Hanoi')]:,.0f} thousand VND")

saved = truck[1] - ship[1]                                       # freight, million a week
on_sea =                                                         # pallets on the sea * value * 20% / 52
more_stock = 1.645 * (np.sqrt(3.5) - np.sqrt(2)) * 64.1 * 40 * 0.20 / 52      # safety stock of the north, sd = 64.1 pallets
print(f"freight saved {saved:.0f}, goods on the sea {on_sea:.0f}, more safety stock {more_stock:.0f}")
print(f"left: {saved - on_sea - more_stock:.0f} million a week, {(saved - on_sea - more_stock) * 52 / 1000:.1f} billion a year")`, check: R`
assert abs(on_sea - 100.3) < .5, f"{on_sea:.1f}. By Little, north * 10 / 7 pallets are on the sea. Each costs 40 * 0.20 / 52 million a week"`, hint: '<code>north * 10 / 7 * 40 * 0.20 / 52</code>', answer: R`import numpy as np
from network import C, far, pallets, judge, by_truck, by_ship

plan = ["Hanoi", "HCMC"]                                         # nothing moves
truck, ship = judge(plan, by_truck), judge(plan, by_ship)
north = pallets[ship[3] == 0].sum()
print(f"{north:.0f} pallets a week go north. One pallet: truck {by_truck[C.index('Hanoi')]:,.0f}, ship {by_ship[C.index('Hanoi')]:,.0f} thousand VND")

saved = truck[1] - ship[1]                                       # freight, million a week
on_sea = north * 10 / 7 * 40 * 0.20 / 52                         # pallets on the sea * value * 20% / 52
more_stock = 1.645 * (np.sqrt(3.5) - np.sqrt(2)) * 64.1 * 40 * 0.20 / 52      # safety stock of the north, sd = 64.1 pallets
print(f"freight saved {saved:.0f}, goods on the sea {on_sea:.0f}, more safety stock {more_stock:.0f}")
print(f"left: {saved - on_sea - more_stock:.0f} million a week, {(saved - on_sea - more_stock) * 52 / 1000:.1f} billion a year")`, done: 'About 650 pallets are always on the sea. They cost 100 million a week, and the ship is still far cheaper. In the full bill, the ship saves 252 million: some cities in the middle now get their goods from the north, and this saves small trucks, too.' },
    { files: 1, wait: 60, task: 'What does a promise cost? Add the rule: at least this share of all pallets is delivered from a warehouse within 250 km. (With the ship, and small trucks at 3.5 thousand VND: 3.0 times a factor of about 1.17.)', start: R`from model import Model, total
from network import C, table, rent, far, pallets, by_ship

T, n = table(by_ship, 3.5), range(len(C))

def cheapest(share):
    m = Model("promise")
    y = {s: m.var(f"open {s}", high=1, whole=True) for s in n}
    x = {(s, c): m.var(f"x {s}-{c}", high=1) for s in n for c in n}
    for c in n: m.add(total(x[s, c] for s in n) == 1, f"served {c}")
    for s, c in x: m.add(x[s, c] <= y[s], f"open {s}-{c}")
    m.add(                                                                                   , "promise")
    m.min(total(rent[s] * y[s] for s in n) + total(T[s, c] * x[s, c] for s, c in x))
    m.solve()
    return m.value, [C[s] for s in n if y[s].value > 0.5]

for share in (0, 0.84, 0.88, 0.90, 0.95):
    cost, plan = cheapest(share)
    print(f"{share:.0%} tomorrow morning: {cost:7,.1f} million a week   {plan}")`, check: R`
assert abs(cheapest(0)[0] - 1208.0) < .3
assert 1262 < cheapest(.9)[0] < 1268, f"{cheapest(.9)[0]:.1f}. Add pallets[c] * x[s, c] over all pairs with far[s, c] <= 250"`, hint: '<code>total(pallets[c] * x[s, c] for s, c in x if far[s, c] &lt;= 250) &gt;= share * pallets.sum()</code>', answer: R`from model import Model, total
from network import C, table, rent, far, pallets, by_ship

T, n = table(by_ship, 3.5), range(len(C))

def cheapest(share):
    m = Model("promise")
    y = {s: m.var(f"open {s}", high=1, whole=True) for s in n}
    x = {(s, c): m.var(f"x {s}-{c}", high=1) for s in n for c in n}
    for c in n: m.add(total(x[s, c] for s in n) == 1, f"served {c}")
    for s, c in x: m.add(x[s, c] <= y[s], f"open {s}-{c}")
    m.add(total(pallets[c] * x[s, c] for s, c in x if far[s, c] <= 250) >= share * pallets.sum(), "promise")
    m.min(total(rent[s] * y[s] for s in n) + total(T[s, c] * x[s, c] for s, c in x))
    m.solve()
    return m.value, [C[s] for s in n if y[s].value > 0.5]

for share in (0, 0.84, 0.88, 0.90, 0.95):
    cost, plan = cheapest(share)
    print(f"{share:.0%} tomorrow morning: {cost:7,.1f} million a week   {plan}")`, done: 'Such a table is worth more than one "best" network. It lets the director choose, and it tells her the price.' },
    { files: 1, task: 'Take a road away. Fill in the line that finds all shortest ways: is it shorter to go through city <code>k</code>? (Floyd and Warshall, 1962.)', start: R`import numpy as np
import pandas as pd
import network
from network import C, SHIP, factory, port, judge

roads = pd.read_csv("roads.csv")

def ways(closed=None):
    d = np.full((25, 25), np.inf)
    np.fill_diagonal(d, 0)
    for a, b, km in zip(roads["from"], roads["to"], roads["km"]):
        if closed != (a, b):
            i, j = C.index(a), C.index(b)
            d[i, j] = d[j, i] = km
    for k in range(25):
        d = np.minimum(d,                                )       # from i to k, and from k to j
    return d

def cost(plan, d):
    network.far = d                                              # the judge now uses this map
    return sum(judge(plan, np.minimum(d[factory], SHIP + d[port]), 3.5)[:3])

normal = ways()
for road in (("Vinh", "Dong Hoi"), ("Dong Hoi", "Hue"), ("Da Nang", "Quang Ngai"), ("Hanoi", "Ninh Binh")):
    d = ways(road)
    more = [cost(p, d) - cost(p, normal) for p in (["Hanoi", "HCMC"], ["Ninh Binh", "HCMC"], ["Ninh Binh", "Quang Ngai", "HCMC"])]
    print(f"{road[0]} - {road[1]} closed: more per week for today, two, three: {[round(v) for v in more]}")
network.far = normal`, check: R`
file = pd.read_csv("far.csv", index_col="city").loc[C, C].values
assert np.allclose(ways(), file), "The ways do not agree with far.csv. From i to k: d[:, [k]]. From k to j: d[[k], :]"
network.far = normal`, hint: '<code>d[:, [k]] + d[[k], :]</code>', answer: R`import numpy as np
import pandas as pd
import network
from network import C, SHIP, factory, port, judge

roads = pd.read_csv("roads.csv")

def ways(closed=None):
    d = np.full((25, 25), np.inf)
    np.fill_diagonal(d, 0)
    for a, b, km in zip(roads["from"], roads["to"], roads["km"]):
        if closed != (a, b):
            i, j = C.index(a), C.index(b)
            d[i, j] = d[j, i] = km
    for k in range(25):
        d = np.minimum(d, d[:, [k]] + d[[k], :])                 # from i to k, and from k to j
    return d

def cost(plan, d):
    network.far = d                                              # the judge now uses this map
    return sum(judge(plan, np.minimum(d[factory], SHIP + d[port]), 3.5)[:3])

normal = ways()
for road in (("Vinh", "Dong Hoi"), ("Dong Hoi", "Hue"), ("Da Nang", "Quang Ngai"), ("Hanoi", "Ninh Binh")):
    d = ways(road)
    more = [cost(p, d) - cost(p, normal) for p in (["Hanoi", "HCMC"], ["Ninh Binh", "HCMC"], ["Ninh Binh", "Quang Ngai", "HCMC"])]
    print(f"{road[0]} - {road[1]} closed: more per week for today, two, three: {[round(v) for v in more]}")
network.far = normal`, done: 'Three lines find 625 shortest ways. Ask Mr. Binh for the roads that really close, and for how many days.' },
    { files: 1, task: 'The full bill of each network in six futures is given. Calculate the regret: how much more does a network cost than the best one <b>in the same future</b>?', start: R`import pandas as pd

cost = pd.DataFrame(${JSON.stringify(Net.future)}).T
print(cost.round(0))

regret =

print(regret.round(0))
print("largest regret:", regret.max().round(0).to_dict())
print("cheaper than today in every future:", [p for p in ("Two", "Three", "Five") if (cost[p] < cost["Today"]).all()])`, check: R`
assert regret.shape == (6, 4) and (regret.min(axis=1).abs() < 1e-9).all(), "In each row, the best network has the regret 0"
assert abs(regret.loc["Half as much", "Three"] - 43.1) < .2`, hint: '<code>cost.sub(cost.min(axis=1), axis=0)</code>', answer: R`import pandas as pd

cost = pd.DataFrame(${JSON.stringify(Net.future)}).T
print(cost.round(0))

regret = cost.sub(cost.min(axis=1), axis=0)

print(regret.round(0))
print("largest regret:", regret.max().round(0).to_dict())
print("cheaper than today in every future:", [p for p in ("Two", "Three", "Five") if (cost[p] < cost["Today"]).all()])`, done: 'Two networks are cheaper than today in all six futures. For one of them the smallest advantage is only 2 million a week. Look at the table, and not only at the last line.' },
    { files: 1, task: 'Draw the chart: four networks, with trucks and with the ship, in billion VND a year. The costs per week are given. Write the message as the title.', start: R`import matplotlib.pyplot as plt

names = ["Five centers", "Today", "Ninh Binh, HCMC", "+ Quang Ngai"]
truck = [${['Five', 'Today', 'Two', 'Three'].map(k => plain(T(k))).join(', ')}]                       # million VND a week
ship = [${['Five', 'Today', 'Two', 'Three'].map(k => plain(T(k, 1))).join(', ')}]

truck_year =
ship_year =

fig, ax = plt.subplots(figsize=(7, 3.4))
at = range(4)
ax.barh([i + 0.2 for i in at], truck_year, 0.38, label="large trucks to the north")
ax.barh([i - 0.2 for i in at], ship_year, 0.38, label="ship to Hai Phong")
ax.set_yticks(list(at), names)
ax.set_title("")
ax.legend()
plt.show()`, check: R`
assert abs(truck_year[1] - ${plain(T('Today'))} * .052) < .01 and abs(ship_year[1] - ${plain(T('Today', 1))} * .052) < .01, "Million a week times 52, divided by 1,000"
assert any(ax.get_title(loc=side) for side in ("left", "center", "right")), "The chart needs a title that says what you see."`, hint: '<code>[v * 52 / 1000 for v in truck]</code>', answer: R`import matplotlib.pyplot as plt

names = ["Five centers", "Today", "Ninh Binh, HCMC", "+ Quang Ngai"]
truck = [${['Five', 'Today', 'Two', 'Three'].map(k => plain(T(k))).join(', ')}]                       # million VND a week
ship = [${['Five', 'Today', 'Two', 'Three'].map(k => plain(T(k, 1))).join(', ')}]

truck_year = [v * 52 / 1000 for v in truck]
ship_year = [v * 52 / 1000 for v in ship]

fig, ax = plt.subplots(figsize=(7, 3.4))
at = range(4)
a = ax.barh([i + 0.2 for i in at], truck_year, 0.38, color="#a8a8a8", label="large trucks to the north")
b = ax.barh([i - 0.2 for i in at], ship_year, 0.38, color="#0a7550", label="ship to Hai Phong")
ax.bar_label(a, fmt="{:.0f}", padding=4)
ax.bar_label(b, fmt="{:.0f}", padding=4)
ax.set_yticks(list(at), names)
ax.set_xlim(0, 120)
ax.set_title("The ship saves more than any new warehouse", loc="left")
ax.set_xlabel("rent, freight and stock, billion VND a year")
ax.legend(loc="lower right", frameon=False)
plt.tight_layout()
plt.show()`, done: 'Two facts in one picture: the dark bars are always shorter, and five centers are always the longest.' }],
  handoff: ['home', 'You have finished stage 4. You can put a price on every rule, prove how good a plan is, find places for warehouses and ways for trucks, and you know when to stop calculating and ask Mr. Binh. Take the exam of this stage on the path. Stage 5 looks into the future: thousands of forecasts with machine learning, and the honest question if they are better than a simple rule.'],
  figs: {
    weeks(b) { figure(b, 'Pallets in 52 weeks', 'All 25 cities together. The line is the average.'); plot(b, 230, w => { const f = frame(w, 230, [0, 53, [1, 10, 20, 30, 40, 52], 'week'], [0, 1300, [0, 400, 800, 1200], 'pallets'], 46), bw = Math.max(3, (f.X(1) - f.X(0)) * .72); return f.grid + TOT.map((v, i) => `<rect x="${f.X(i + 1) - bw / 2}" y="${f.Y(v)}" width="${bw}" height="${f.Y(0) - f.Y(v)}" fill="var(--${v === Math.max(...TOT) ? 'hot' : v === Math.min(...TOT) ? 'blue' : 'teal'})"/>`).join('') + `<path d="M${f.X(0)} ${f.Y(ALLQ)}H${f.X(53)}" stroke="var(--ink)" stroke-width="1.500" stroke-dasharray="5 4"/>`; }, 'Bars for 52 weeks between 542 and 1,249 pallets', true); },
    board(b) { figure(b, 'Your network', 'Click cities to open or close a warehouse. The size of a point shows its pallets.'); let S = (Save.get('p4.plan') || ['Hanoi', 'HCMC']).filter(c => C.includes(c)); if (!S.length) S = ['Hanoi', 'HCMC']; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 520, w => MAP(w, 520, S, j => C.filter(c => !S.includes(c)).map(c => [j.who[c], c, 'blue', .8 + root(Q[C.indexOf(c)]) * .3, .55]), true), 'Map of Vietnam with cities as points and lines to their warehouse', true), go = () => { draw(); const j = judge(S), d = j.all - G('Today'); Save.set('p4.plan', S); say.innerHTML = `<b>${fmt(j.all)} million a week</b>: rent ${fmt(j.rent)}, large trucks ${fmt(j.come)}, small trucks ${fmt(j.go)}. ${pc(near(S, 250))} of the pallets within 250 km. ${Math.abs(d) < .5 ? 'This is today.' : d < 0 ? `${fmt(-d)} less than today.${j.all < 1453 ? ' <b>This is the cheapest network of all 68,405.</b>' : j.all < 1470 ? ' <b>Very good.</b>' : ''}` : `${fmt(d)} more than today.`}`; };
      b.onclick = e => { const g = e.target.closest('[data-c]'); if (!g) return; const c = g.dataset.c; if (S.includes(c)) { if (S.length > 1) S = S.filter(x => x !== c); } else S = [...S, c]; go(); $(`[data-c="${c}"]`, b)?.focus({ preventScroll: true }); }; b.onkeydown = e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset?.c) { e.preventDefault(); e.target.dispatchEvent(new MouseEvent('click', { bubbles: true })); } };
      const t = el('<button type="button">Back to today</button>'), f = el('<button type="button">The consultant</button>'); t.onclick = () => { S = [...PL.Today]; go(); }; f.onclick = () => { S = [...PL.Five]; go(); }; b.append(say); controls(b, t, f); go(); },
    day(b) { figure(b, 'One day in week 20', 'Colored lines: tours of small trucks for the rest of each city. Full trucks drive out and back (dots with numbers) and are not drawn.'); let k = 'Three'; const say = el('<p class="say" role="status"></p>'), K = ['teal', 'blue', 'hot', 'navy', 'soft'], draw = plot(b, 520, w => { const D = Net.day[k], L = [], R = []; let n = 0; for (const [home, , T] of D.homes) for (const t of T) { const p = [home, ...t.map(x => x[0]).filter(c => c !== home), home]; p.slice(1).forEach((c, i) => L.push([p[i], c, K[n % 5], 3, .9])); if (p.length > 2) R.push([p, K[n % 5]]); n++; } return MAP(w, 520, PL[k], () => L, false, Object.assign({}, ...D.homes.map(h => h[1])), R); }, 'Map with the tours of one day', true), go = () => { draw(); const D = Net.day[k]; say.innerHTML = `${sum(D.homes.map(h => h[4]))} small trucks, <b>${fmt(D.km)} km</b>. The model believes ${fmt(D.believed)} km. The trucks drive ${pc(D.km / D.believed - 1)} more. ${D.homes.map(h => `${h[0]}: ${h[4]} trucks, ${h[2].length} of them on tours`).join('. ')}.`; }; b.append(say); controls(b, seg('Network', [['Today', 'Today'], ['Two', 'Ninh Binh, HCMC'], ['Three', 'Three warehouses']], k, v => { k = v; go(); })); go(); },
    bars(b) { figure(b, 'The full bill', 'Million VND a week, with the real kilometers of the small trucks.'); let s = 0; const PART = [['Rent and people', 'navy'], ['Large trucks and ship', 'teal'], ['Small trucks', 'blue'], ['Safety stock', 'soft'], ['Goods on the sea', 'hot']], NAME = { Today: 'Today', Two: 'Two', Three: 'Three', Five: 'Five' }, say = el('<p class="say" role="status"></p>'), draw = plot(b, 280, w => { const f = frame(w, 280, [.4, 4.6, [], ''], [0, 1900, [0, 500, 1000, 1500], 'million VND a week'], 48), bw = (f.X(2) - f.X(1)) * .62; return f.grid + Object.keys(PL).map((k, i) => { let y = 0; return B(k, s).map((v, j) => { const o = v > 0 ? `<rect x="${f.X(i + 1) - bw / 2}" y="${f.Y(y + v)}" width="${bw}" height="${f.Y(y) - f.Y(y + v)}" fill="var(--${PART[j][1]})"/>` : ''; y += v; return o; }).join('') + `<text x="${f.X(i + 1)}" y="${f.Y(y) - 7}" text-anchor="middle" font-weight="650">${fmt(y)}</text><text x="${f.X(i + 1)}" y="${f.Y(0) + 18}" text-anchor="middle">${NAME[k]}</text>`; }).join(''); }, 'Four stacked bars: today, two, three and five warehouses', true), go = () => { draw(); say.innerHTML = s ? `With the ship, the best network costs ${fmt(T('Three', 1))}, and today's network ${fmt(T('Today', 1))}. In a year, the ship saves <b>${fmt(+YR(T('Today')) - +YR(T('Today', 1)), 1)} billion VND</b> without moving anything.` : `With trucks, three warehouses save ${fmt(T('Today') - T('Three'))} million a week against today. Now switch to the ship.`; }; b.append(legend(PART.map(([n, c]) => [n, `var(--${c})`])), say); controls(b, seg('To the north', [['0', 'Large truck'], ['1', 'Ship to Hai Phong']], '0', v => { s = +v; go(); })); go(); },
    promise(b) { figure(b, 'The price of a promise', 'The cheapest network for each share of pallets that arrive tomorrow morning. With the ship.'); const P = Net.promise; let i = 1; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 280, w => { const f = frame(w, 280, [.8, .98, [.8, .85, .9, .95], 'tomorrow morning', v => pc(v)], [1180, 1480, [1200, 1300, 1400], 'million VND a week'], 50); return f.grid + `<path d="${P.map((p, j) => (j ? `V${f.Y(p[1])}` : `M${f.X(.8)} ${f.Y(p[1])}`) + `H${f.X(p[0])}`).join('')}" fill="none" stroke="var(--teal)" stroke-width="3"/>` + P.map((p, j) => `<circle cx="${f.X(p[0])}" cy="${f.Y(p[1])}" r="${j === i ? 9 : 5}" fill="var(--${j === i ? 'hot' : 'teal'})"/>`).join(''); }, 'A staircase that rises in jumps', true), go = () => { draw(); const p = P[i]; say.innerHTML = `<b>${pc(p[0])}</b> for ${fmt(p[1])} million a week: ${p[2].join(', ')}. ${i ? `${fmt(p[1] - P[0][1])} more than the cheapest network.` : 'The cheapest network.'}`; }; b.append(say); controls(b, range('Step', { min: 0, max: P.length - 1, value: i, show: v => pc(P[v][0]) }, v => { i = v; go(); })); go(); },
    future(b) { figure(b, 'Regret in six futures', 'How many million VND a week more than the best of the four, in the same future. Red: much.'); const F = Net.future, N = Object.keys(PL); b.append(el(`<div class="scroll"><table><thead><tr><th></th>${['Today', 'Two', 'Three', 'Five'].map(n => `<th style="text-align:center">${n}</th>`).join('')}</tr></thead><tbody>${Object.entries(F).map(([f, v]) => { const m = Math.min(...Object.values(v)); return `<tr><td>${f}</td>${N.map(n => { const r = v[n] - m, a = Math.min(.9, r / 110); return `<td style="text-align:center;background:color-mix(in srgb, var(--hot) ${Math.round(a * 100)}%, transparent);${a > .65 ? 'color:var(--bg);' : ''}${r < .5 ? 'font-weight:700' : ''}">${fmt(r)}</td>`; }).join('')}</tr>`; }).join('')}<tr><td><b>Largest regret</b></td>${N.map(n => `<td style="text-align:center"><b>${fmt(Math.max(...Object.values(F).map(v => v[n] - Math.min(...Object.values(v)))))}</b></td>`).join('')}</tr></tbody></table></div>`)); },
    talk(b) { figure(b, 'Five sentences', 'Mr. Binh speaks. What do you say?'); let i = 0; const host = el('<div class="talk"></div>'), T5 = [
      ['A ship! Then I need no large trucks any more. And my drivers?', [['The trucks to Da Nang and Can Tho stay, and somebody must drive from the harbor to the warehouse. Let us count together how many jobs that is, before anybody decides.', 1, 'You did not promise anything that you do not know, and you put his question on the table before the board meets.'], ['The company saves 13 billion a year.', 0, 'True, and not an answer. He asked about people.'], ['Do not worry, nothing will change.', 0, 'You do not know this. If it is wrong, he will never believe you again.']]],
      ['Nobody drives from Ninh Binh to Lao Cai and Vinh on one trip. This is not a tour, this is a punishment.', [['Then I will forbid it. Which trips are too long? Give me a number of hours, and I calculate again what it costs.', 1, 'His knowledge becomes a rule with a price. In project 3 this was "never more than two patterns".'], ['The computer has found the shortest way.', 0, 'The computer did not know that drivers sleep.'], ['It is only one example.', 0, 'It is an example that shows a missing rule.']]],
      ['And if the harbor is closed after a storm?', [['Then we use trucks for these weeks. It costs 250 million a week more, as much as today. And we keep some more stock in the north from September on.', 1, 'You had the number, and a plan for the bad day. The decision for the ship can be taken back.'], ['This happens very rarely.', 0, 'He has seen it. "Rarely" is not a plan.'], ['The shipping company will solve it.', 0, 'They will solve it for the ship, not for the shops.']]],
      ['The consultant had 80 slides. What do you have?', [['Ten weeks with your trucks. And his five centers are the most expensive of all networks we tested, in every future.', 1, 'Short, checked, and without a bad word about the consultant.'], ['He has no idea of logistics.', 0, 'Speak about the plan, and not about the man. Tomorrow he may sit in the same room.'], ['A better algorithm.', 0, 'It was not the algorithm that made the difference. It was his sentence about half-empty trucks.']]],
      ['So the third warehouse in the middle. Yes or no?', [['The money says: it does not matter. The shops would get goods a day earlier. So let us rent a small hall for one year, and count if they buy more.', 1, 'You say honestly that the model cannot decide this, and you suggest how to find out.'], ['Yes, the model says three.', 0, 'By 4 million a week, less than the error of the prices.'], ['No, too risky.', 0, 'In five of six futures it is as good or better. A test takes away most of the risk.']]]];
      const ORDER = [[2, 0, 1], [0, 1, 2], [1, 2, 0], [2, 1, 0], [1, 0, 2]];
      const show = () => { const [q, A] = T5[i], o = ORDER[i]; host.innerHTML = `<p class="soft">${i + 1} of 5</p><blockquote>“${q}”</blockquote><div class="opts">${o.map(k => `<button type="button" data-k="${k}">${A[k][0]}</button>`).join('')}</div><p class="say" role="status"></p>`; const say = $('.say', host); host.onclick = e => { const x = e.target.closest('[data-k]'); if (x) { const [, ok, why] = A[x.dataset.k]; $$('[data-k]', host).forEach(y => y.classList.toggle('hit', y === x && !!ok)); say.innerHTML = `${ok ? tick(true) + '<b>Good.</b>' : '<b class="warn">Hm.</b>'} ${why}`; if (ok && !$('.go', host)) host.append(el(`<div class="row"><button type="button" class="go">${i < 4 ? 'Next sentence' : 'Start again'}</button></div>`)); } else if (e.target.closest('.go')) { i = (i + 1) % 5; show(); $('.opts button', host).focus({ preventScroll: true }); } }; }; b.append(host); show(); },
    paper(b) { paperBox(b, 'p4', 350, 'My answer in two sentences…'); },
    rubric(b) { rubricBox(b, 'p4', ['The first two sentences say what to do now (the ship) and what to do in March (the north).', `The saving of the ship is about ${fmt(+YR(T('Today')) - +YR(T('Today', 1)), 0)} billion VND a year, with the goods on the sea already paid.`, 'It says what gets worse with the ship: 10 days longer, and more stock in the north.', 'Ninh Binh and not Hanoi has a reason that everybody understands: cheaper hall, and the goods pass there anyway.', 'The 38 people in Hanoi are on the page, with a next step.', 'The third warehouse is a test with an end date, and not a promise.', 'The five centers get one polite sentence with a number.', 'It says how the numbers were checked: real orders, tours of real size, other weeks, six futures.', 'It names what is not known: prices, moving costs, space in the strongest week.', 'There is no λ, no model name and no "optimal" on the page. It ends with one decision.']); } } }; }
