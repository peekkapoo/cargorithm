/* S20: the economics of transport. The freight bills are real (data/s20-freight.js, source `usd`). Trucks, tariffs and exporters are invented.
   MIX_: results of a simulation of 40,000 weeks for each point (the same model as in the last program). */
{ const R = String.raw, { sum } = Stat, IMP = 'import numpy as np\nimport pandas as pd\n',
  plain = (x, d = 0) => fmt(x, d).replace(/,/g, '').replace('−', '-'), pc = (x, d = 0) => fmt(x * 100, d) + '%',
  tab = (h, rows) => `<div class="scroll"><table><thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,
  code = s => `<pre class="ex"><code>${s}</code></pre>`,
  /* one trip of a truck, thousand VND: per km, per day, loading. 15 t */
  TRUCK = { km: 9, day: 2800, load: 1700, cap: 15 }, trip = (km, empty = 0) => (1 + empty) * (km * TRUCK.km + km / 680 * TRUCK.day) + TRUCK.load,
  /* tariff for small shipments: from kg, thousand VND per kg. A whole truck: 34,000 */
  RATE = [[0, 6], [100, 5], [500, 4.2], [1000, 3.6], [3000, 3]], WHOLE = 34000, plainBill = kg => kg * RATE.filter(r => r[0] <= kg).at(-1)[1], bill = kg => Math.min(WHOLE, plainBill(kg), ...RATE.filter(r => r[0] > kg).map(r => r[0] * r[1])),
  /* a 40-foot container */
  BOX = { m3: 68, t: 26, price: 1900, rate: 55 }, SOFA = .12, TILE = 1.25,
  /* line through the real bills: logarithm of dollars on logarithm of kg, from 30 kg on */
  line = m => { const P = Bills.filter(b => b[0] === m && b[3] >= 30).map(b => [Math.log(b[3]), Math.log(b[4])]), n = P.length, mx = sum(P.map(p => p[0])) / n, my = sum(P.map(p => p[1])) / n, sxy = sum(P.map(p => (p[0] - mx) * (p[1] - my))), sxx = sum(P.map(p => (p[0] - mx) ** 2)), b = sxy / sxx, a = my - b * mx, rs = sum(P.map(p => (p[1] - a - b * p[0]) ** 2)); return { n, b, A: Math.exp(a), sd: Math.sqrt(rs / (n - 1)), r2: 1 - rs / sum(P.map(p => (p[1] - my) ** 2)) }; },
  LINE = [0, 1, 2].map(line), AIR = LINE[0], mid = a => { const s = [...a].sort((x, y) => x - y), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; }, VN = Bills.filter(b => BillLands[b[1]] === 'Vietnam'),
  /* medicine: 150 kg a week, 72 dollars per kg, 25% a year */
  MED = { D: 150, v: 72, h: 72 * .25 / 52 }, best = (D, A, b, h) => Math.pow(D * A * (1 - b) / h, 1 / (2 - b)), week = (Q, D, A, b, h) => D * A * Math.pow(Q, b - 1) + h * Q, QM = best(MED.D, AIR.A, AIR.b, MED.h),
  merged = days => { const G = new Map(); VN.forEach(b => { const k = Math.floor(b[2] / days); G.set(k, (G.get(k) || 0) + b[3]); }); return sum([...G.values()].map(w => AIR.A * Math.pow(w, AIR.b))); },
  /* four ways from Ho Chi Minh City to Hamburg: dollars per kg, weeks, error of the weeks */
  WAY = [['Ship', .35, 7, 1.2], ['Train', 1.1, 4.5, .8], ['Ship and airplane', 2.6, 3, .4], ['Airplane', 4.8, 1, .2]], full = ([, f, L, s], v, l) => { const h = v * .25 / 52; return { freight: f, money: h * L, safety: h * 1.645 * Math.sqrt(L * 250 ** 2 + (1000 * s) ** 2) / 1000, age: v * l / 100 * L }; }, whole = o => sum(Object.values(o)),
  /* two directions, trucks a week at price p: north 120 - 2p, south S - 2p. A round trip costs c */
  two = (S, c) => { const q = (120 + S - 2 * c) / 2; if (q <= S && q >= 0) return { T: q, n: q, s: q, pn: (120 - q) / 2, ps: (S - q) / 2 }; const n = 120 - 2 * c; return { T: n, n, s: S, pn: c, ps: 0 }; },
  /* base by ship (boxes a week), cost per week, target stock, share by air */
  MIX_ = [[500, 7666], [600, 7496], [700, 7336], [750, 7257], [800, 7197], [850, 7161], [900, 7190], [950, 7524], [975, 8731]];
Lessons.s20 = {
  code: 'S20', title: 'The economics of transport', cpim: 8,
  lead: 'A truck from Ho Chi Minh City to Hanoi costs 34 million. The same truck, the same road, back to the south: 12 million. Transport prices look like magic, but they follow a few simple rules. You will find them in 5,540 real freight bills, 445 of them for deliveries to Vietnam, and then choose how your goods should travel.',
  strands: [],
  days: [
    ['What a truck costs', ['magic', 'trip', 'breaks', 'drill1'], 60, 'You will calculate the cost of a trip, and learn why it can be cheaper to send more.'],
    ['Heavy or large', ['volume', 'density', 'puzzle', 'drill2'], 65, 'You will find out what you really pay for, and fill a container so that nothing is wasted.'],
    ['5,540 real bills', ['bills', 'loglog', 'read', 'drill3'], 75, 'You will find one law behind thousands of freight bills, and see how well Vietnam pays.'],
    ['Wait for more', ['wait', 'size', 'club', 'drill4'], 70, 'You will derive the best shipment size, a formula that contains the EOQ as a special case.'],
    ['What is a week worth?', ['sea', 'tariff', 'four', 'drill5'], 70, 'You will compare ship, train and airplane with one number, and learn why two companies with the same shirt decide differently.'],
    ['The way back', ['pair', 'prices', 'boxes', 'drill6'], 70, 'You will derive why the way back is cheap, and calculate both prices with a linear program.'],
    ['Not either, or', ['base', 'carbon', 'report', 'drill7'], 70, 'You will send most by ship and the rest by air, and write a recommendation that somebody can sign.']],
  sections: [
  /* ================= Part 1 ================= */
  { id: 'magic', lens: 'sc', title: 'The same truck, two prices', html: R`
<p>You need a truck from Ho Chi Minh City to Hanoi, 1,700 km, for 15 tons. The carrier says 34 million VND. A friend in Hanoi needs one to the south, of the same size and on the same road, and he pays 12 million. He is not a better negotiator than you.</p>
<p>Then you ask for a small shipment of 450 kg. "2,250 thousand," says the carrier. "But if you send 500 kg, it is 2,100." You ask twice, because more goods cost less money. "That is our tariff," he answers.</p>
<p>And a colleague sends 60 empty lampshades by airplane. They weigh 90 kg, but on the bill stands 312 kg.</p>
<p>Three strange bills. The first reaction of most people is that somebody wants to cheat them. There is no mistake and no trick in any of them. Each one follows from the way in which a carrier has his costs, and a carrier has them in a very unusual way. If you know it, you can predict such bills before they come, and you will know when a strange price is an offer that you should take. The second and the third bill you will understand in Part 1 and Part 2. For the first one we need a longer way, until Part 6.</p>` },
  { id: 'trip', lens: 'sc', title: 'The truck costs, not the ton', html: R`
<p>Put yourself on the side of the carrier. What does the trip cost him?</p>
${tab(['Part', 'Calculation', 'Thousand VND'], [['Fuel, tires, toll', '1,700 km · 9', '15,300'], ['Driver, loan, insurance', '2.5 days · 2,800', '7,000'], ['Loading and unloading', '', '1,700'], ['One way', '', '<b>24,000</b>']])}
<p>Now look for something in this table that depends on the <b>weight</b>. There is nearly nothing. A full truck needs a bit more fuel, perhaps 10%. The driver, the loan, the toll and the hours on the road are the same for 1 ton and for 15 tons. So the truck costs, and not the ton. You have met this kind of cost before. It is the cost of an order in S5: you pay it once, and it does not ask how much you take.</p>
<p>Drive with 15 tons, then with 7.5, then with 3. Watch how the price of a kg reacts, and at which end of the curve one more ton helps most.</p>
<div data-fig="truck"></div>
<p>This is the first law of transport. The cost of a trip is <b>fixed</b>, and the cost per kilogram is this fixed cost divided by what is on the truck. So a half-empty truck doubles the price of the goods on it, and the curve is steep where the truck is nearly empty. The fourth ton helps much more than the fifteenth.</p>
<p>It follows that a price "per ton and kilometer", as you often read it, does not exist by itself. It is always a price for a certain load. If somebody tells you that a truck costs 940 VND per ton and km, ask him with how many tons he has calculated. If he does not know, the number is worthless.</p>
<div data-ask="0"></div>
<p>There is a second slider in the figure: does the truck come back empty? Then somebody has to pay for 3,400 km. In the table above we have counted only one way, and this was a little dishonest, because a truck in Hanoi is not at home. Keep this in mind for Part 6.</p>` },
  { id: 'breaks', lens: 'sc', title: 'Pay for more than you send', html: R`
<p>A whole truck makes sense for 15 tons. You have 450 kg. So you buy a part of a truck: [[LTL::Less than truckload. Several customers share a truck, and the carrier collects and sorts their goods]] and not [[FTL::Full truckload. One customer fills, or at least pays, the whole truck]]. Somebody collects the goods of 30 customers, brings them to a cross-dock (S16), fills a truck, and on the other side everything is done backwards. This is much work per box, and it is the same work for 50 kg and for 90 kg. So here, too, a part of the cost does not depend on the weight, and the price per kg falls when you send more. The carrier writes it down in steps:</p>
${tab(['From', 'Thousand VND per kg'], RATE.map(([k, p]) => [k ? fmt(k) + ' kg' : 'less than 100 kg', fmt(p, 1)]).concat([['a whole truck', '34,000 for all']]))}
<p>Now the strange bill is clear. 450 kg at 5.0 are 2,250, but 500 kg at 4.2 are 2,100. So you write "500 kg" on the paper, although there are only 450. This is allowed, it is common, and it has a name: "ship as". Each step in a tariff makes such an edge, as with the discounts in S15.</p>
<p>Where does the zone begin in which this pays? The bill for 500 kg is 2,100. At 5.0 per kg you reach it with $2{,}100 / 5 = 420$ kg. So between 420 and 500 kg you always pay for 500. In general: if the next price $p_2$ begins at $Q$ kg and you pay $p_1$ below it, then from $Q \cdot p_2 / p_1$ on you should ship as $Q$. Test it at the end. The closer the two prices are, the smaller this zone. If they are equal, it disappears, and the bill is an honest straight line.</p>
<p>The same thought gives the border to the whole truck. At 3.0 per kg, 34,000 buy 11,333 kg. If you have more than 11.3 tons, take the whole truck, and let a quarter of it be empty. Many people cannot do this, because an empty place looks like waste. But the empty place costs nothing. The next box would have cost something. And the whole truck is also faster, because nobody unloads it on the way.</p>
<div data-ask="1"></div>
<div data-run="0"></div>` },
  { id: 'drill1', lens: 'sc', title: 'Practice: trips and tariffs', html: '<div data-drills="0-3"></div>' },
  /* ================= Part 2 ================= */
  { id: 'volume', lens: 'sc', title: 'Air is heavy', html: R`
<p>Until now a truck was full when it had 15 tons. The lampshades show that there is a second way to be full. An airplane can carry a certain weight, but it also has a certain space, and 60 lampshades fill it with air. If the airline charged only for the weight, everybody would send lampshades, and the airplane would fly full and poor.</p>
<p>So airlines charge for whichever is larger. To compare a volume with a weight, they need an exchange rate: 6,000 cm³ count as 1 kg. {{ase}} The result is called the [[chargeable weight::The weight that you pay for: the real weight, or the volume translated into kilograms, whichever is larger]].</p>
<p>A box for a lampshade is 50 · 25 · 25 cm. That is 31,250 cm³, or 5.2 kg, while in reality it weighs 1.5 kg. For 60 boxes this gives 90 kg on the scale, and $60 \cdot 5.208 = 312$ kg on the bill. So this is the third strange bill.</p>
<p>Where does the 6,000 come from? It is not a law of nature. It says at which goods the airplane would be full in both ways at the same time. So each way of transport has its own number, because each has its own bottleneck:</p>
${tab(['', '1 m³ counts as', 'So you pay for the space if the goods are lighter than'], [['Airplane', '167 kg', '167 kg per m³'], ['Truck (common in many tariffs)', '333 kg', '333 kg per m³'], ['Ship, shared container', '1,000 kg', '1,000 kg per m³ (nearly always)']])}
<p>Read the last line. A ship can carry enormous weights, so it is nearly always the space that runs out first. In a shared container ([[LCL::Less than container load. Several shippers share one container. The price is per cubic meter or per ton, whichever is larger]]), nearly everything is paid by the cubic meter. Water has 1,000 kg per m³, and very few goods are heavier than water. An airplane is the opposite. It fights against weight, and still most goods are so light that they pay for space even there.</p>
<div data-ask="2"></div>` },
  { id: 'density', lens: 'sc', title: 'Know your density', html: R`
<p>So what is the most important number of your goods for transport? It is not the weight, and it is not the volume. Both grow if you send more. It is the one that stays the same and decides which of the two you pay for: the <b>density</b>, in kg per m³, with the box.</p>
${tab(['Goods, packed', 'kg per m³ (about)', 'Airplane: you pay for'], [['Lampshades', 48, 'space, 3.5 times the weight'], ['Chairs, assembled', 60, 'space, 2.8 times'], ['Shoes in boxes', 130, 'space, 1.3 times'], ['Chairs, flat in pieces', 300, 'weight'], ['Coffee in bags', 550, 'weight'], ['Tiles', 1250, 'weight']])}
<p>Look at the two chairs. It is the same chair, the same wood and the same customer. If the customer screws on the legs himself, five times as many fit into a container. This one idea has made a Swedish furniture company large. Nobody there had to talk to a carrier for it. A negotiation brings 5%, perhaps 10. A designer who thinks about the box brings 80%.</p>
<p>Try it with the lampshades. If they can be put into each other like cups, 10 of them fill 50 · 25 · 60 cm. That is 75,000 cm³, and not 312,500. The volume weight per piece is now 75,000 / 6,000 / 10 = 1.25 kg, less than the real weight of 1.5. So the chargeable weight falls from 5.2 kg to 1.5 kg, and the air freight falls by 71%. Can you save even more with a smaller box? No. Now you pay for the weight, and air has no price any more. The next improvement must come from lighter material. There are always two limits, and it is no use to work on the one that is not full.</p>
<div data-ask="3"></div>` },
  { id: 'puzzle', lens: 'data', title: 'Sofas and tiles', html: R`
<p>Two limits, and money that depends on both. This is a linear program, and somebody solves it every day without knowing the word: the forwarder. Be him for a moment. You rent a 40-foot container to Europe for 1,900 dollars. It holds 68 m³ and 26 tons. You sell the space to small customers for 55 dollars per m³ or per ton, whichever is larger.</p>
<p>Two kinds of customers call. Sofas weigh 120 kg per m³, tiles 1,250 kg per m³. If you take only sofas, the container is full, but it weighs only 8 tons. If you take only tiles, it is at its weight limit, and more than two thirds of it are empty. In both cases you sell something and give away the rest. Move the slider, and find the point at which nothing is given away:</p>
<div data-fig="box"></div>
<p>The best container is full in <b>both</b> ways, with 68 m³ and 26 tons. You know this picture from R2, where there are two limits, and the best corner is where they meet. With $s$ m³ of sofas and $t$ m³ of tiles the model is</p>
$$\max\; 55\,s + 55 \cdot 1.25\,t \qquad s + t \le 68 \qquad 0.12\,s + 1.25\,t \le 26$$
<p>The answer is 52.2 m³ of sofas and 15.8 m³ of tiles. This is a real art of forwarders, and it explains something that seems unfair. A forwarder with many different customers can offer you a better price than one who has only sofas, and he still earns more. He does not work harder, but his customers fit together.</p>
<p>The dual of this model (R3) tells you even more. It says what a free cubic meter is worth to him today, and what a free ton. If he has too many sofas, a free ton is worth nothing to him, because he has many of them. So ask him for a price for your tiles. He will be happy, and you will pay little.</p>
<div data-ask="4"></div>
<div data-run="1"></div>` },
  { id: 'drill2', lens: 'sc', title: 'Practice: weight and space', html: '<div data-drills="4-8"></div>' },
  /* ================= Part 3 ================= */
  { id: 'bills', lens: 'data', title: 'Somebody published the bills', html: R`
<p>Until now all numbers came from one invented carrier. We derived a law from a story: a part of the cost is fixed, so large shipments are cheaper per kg. Is this more than a good story? For this you need real bills, and this is a problem. Freight prices are secrets. Carriers do not like to show them, and customers do not like to tell what they pay.</p>
<p>But there is a treasure. The American program for HIV medicine, which you know from S15, had to publish not only its orders but also its freight costs. {{usd}} You get ${fmt(Bills.length)} deliveries between 2006 and 2015: the way, the country, the weight, the freight, and the value of the goods. Look at the picture for a moment before you read on. What do you see, and what is strange about the axes?</p>
<div data-fig="bills"></div>
<p>At first sight it is chaos. The bills go from less than one dollar to hundreds of thousands. On normal axes you would see one crowd at the bottom left and a few points far away. But both axes are drawn in a special way: each step is a factor of 10. And now you see that the clouds are long and go up like a road. A table says the same with numbers:</p>
${tab(['Weight of the delivery', ...['30 to 100 kg', '100 to 300', '300 to 1,000', '1,000 to 3,000', '3,000 to 10,000', 'more']], ['By air', 'By truck', 'By ship'].map((n, m) => [n, ...[[30, 100], [100, 300], [300, 1000], [1000, 3000], [3000, 10000], [10000, 1e9]].map(([a, b]) => { const L = Bills.filter(x => x[0] === m && x[3] >= a && x[3] < b); return L.length < 15 ? '-' : fmt(mid(L.map(x => x[4] / x[3])), 2); })]))}
<p>These are dollars per kg (the middle value of each group). A small parcel by air costs 22 dollars per kg, a load of more than ten tons 2.20. The same airplanes, the same countries, a factor of ten. And look at the last column: a full ship is cheaper than a truck that is nearly empty, by a factor of 18, although it goes much farther. So how <b>much</b> you send can count more than <b>how</b> you send it and how far.</p>
<div data-ask="5"></div>` },
  { id: 'loglog', lens: 'math', title: 'A straight line in a strange picture', html: R`
<p>We see a road. Can we write down its direction? The first law gives us an idea for the form. If everything were fixed, the bill would not depend on the weight. If nothing were fixed, it would grow in proportion to the weight. Reality lies between, so let us try a power:</p>
$$\text{freight} = A \cdot w^{\beta}$$
<p>$w$ is the weight. If $\beta = 1$, twice the weight costs twice as much. If $\beta = 0$, all shipments cost the same. So $\beta$ measures how much of the cost really follows the weight. How can you find $A$ and $\beta$ from thousands of points? You only know how to put a straight line through points, and this is a curve. Take logarithms:</p>
$$\ln(\text{freight}) = \ln A + \beta \ln w$$
<p>This is a straight line, with the slope $\beta$. Now you see why the picture had such strange axes. They took the logarithms for you, and the curve became a road. So you can use everything from K1: regression on the logarithms. For all deliveries of at least 30 kg:</p>
${tab(['', 'Deliveries', 'β', 'A', 'Explained (R²)'], ['Airplane', 'Truck', 'Ship'].map((n, i) => [n, fmt(LINE[i].n), fmt(LINE[i].b, 2), fmt(LINE[i].A), pc(LINE[i].r2)]))}
<p>Why must $\beta$ lie between 0 and 1? If it were above 1, two half shipments would be cheaper than one whole one, and everybody would split his goods until the effect was gone. If it were below 0, a heavier shipment would cost less, and people would add stones. (On a small scale this does happen: it is the "ship as" zone of Part 1.) So the data had little choice about the range. What they tell you is the place within it.</p>
<p>What does $\beta = 0.61$ mean for your work? <b>Twice the weight costs $2^{0.61} = 1.53$ times as much</b>, and not 2 times. So per kg you save $1 - 2^{0.61 - 1} = 24\%$, and with ten times the weight you save 59% per kg. This is true at 50 kg and at 5,000 kg, because in a power law a doubling always has the same effect. For trucks and ships the effect is even stronger, because there a larger part of the cost is fixed.</p>
<p>So the first law of transport is really there, in thousands of bills written by hundreds of people who had never heard of it. We derived it from the side of the costs, and we find it on the side of the prices.</p>
<div data-run="2"></div>
<div data-ask="6"></div>` },
  { id: 'read', lens: 'data', title: 'What the line does not know', html: R`
<p>A straight line through a cloud looks more certain than it is. What does it <b>not</b> tell you? Look at the last column of the table. Weight explains about half of the differences between the bills. The other half is still there: ${fmt(AIR.sd, 2)} is the standard deviation of the errors, in logarithms. So a normal bill lies between $e^{-0.83} = 0.44$ and $e^{0.83} = 2.3$ times the value of the line. To say "this delivery of 800 kg will cost ${fmt(AIR.A * Math.pow(800, AIR.b))} dollars" would be foolish. To say "together they will be cheaper" is safe, because the same unknown reasons would act on both.</p>
<p>What sits in the other half? The distance, the airport, the season, how urgent it was, if somebody asked for a second offer. For a part of it, we can look at the countries. For each delivery by air, divide the real bill by the value on the line. The middle value of a country tells how expensive it is for the same weight:</p>
${tab(['Country', 'Deliveries by air', 'Bill compared with the line'], ['Vietnam', 'Ethiopia', 'Uganda', 'Ivory Coast', 'Rwanda', 'Nigeria'].map(c => { const L = Bills.filter(b => b[0] === 0 && b[3] >= 30 && BillLands[b[1]] === c); return [c, L.length, pc(mid(L.map(b => b[4] / (AIR.A * Math.pow(b[3], AIR.b)))))]; }))}
<p>Vietnam pays about 30% less than the average for the same weight, and Nigeria pays 56% more. It is tempting to write a headline: "Vietnam negotiates better". But you cannot conclude this (K1). Vietnam has large airports with many flights, and it lies near India, where most of the tablets are made. Each of these reasons could explain the number alone. You see a difference, not its reason.</p>
<p>One more trap. The bills are from 2006 to 2015. The <b>level</b> of the prices, $A$, is old. The <b>form</b> of the law, $\beta$, comes from the way in which carriers have their costs, and this changes much more slowly. So a model can be out of date and useful at the same time, if you know which part of it is old. Use the form, and ask for a new price.</p>
<div data-ask="7"></div>` },
  { id: 'drill3', lens: 'math', title: 'Practice: the power law', html: '<div data-drills="9-12"></div>' },
  /* ================= Part 4 ================= */
  { id: 'wait', lens: 'sc', title: 'Two flights on one day', html: R`
<p>A law is good for decisions. If larger shipments are cheaper, somebody could have saved money. Look at Vietnam again. It got ${VN.length} deliveries in nine years, with ${fmt(sum(VN.map(b => b[3])) / 1000)} tons and ${fmt(sum(VN.map(b => b[4])) / 1e6, 1)} million dollars of freight. They came on 315 different days. On 89 days there were two or more deliveries, and once even seven. So on one day, one customer paid for the papers, the customs and the trucks of seven shipments.</p>
<p>What would have happened if they had waited for each other? Nobody can repeat these nine years. But the line of Part 3 can estimate it. Put all deliveries of the same day, week or month together, and calculate the freight again:</p>
${tab(['Put together', 'Deliveries', 'Freight on the line'], [['As it was', VN.length, '100%'], ...[[1, 'The same day'], [7, 'The same week'], [30, 'The same month'], [91, 'Three months']].map(([d, n]) => [n, new Set(VN.map(b => Math.floor(b[2] / d))).size, pc(merged(d) / sum(VN.map(b => AIR.A * Math.pow(b[3], AIR.b))))])])}
<p>A month of patience would have saved 44% of the freight. This is called [[consolidation::Put several small shipments together into a larger one, so that each kg becomes cheaper]]. Look at the steps separately, because they have different prices. The first one, the same day, costs no patience at all, only a phone call. Each further step saves something more, and asks you to wait longer for it.</p>
<p>Should you wait as long as possible, then? A manager who sees only this table would say yes, because the last line has the smallest number. But the table shows only one side. The tablets lie in a hall while they wait, and 150 kg of them are worth more than 10,000 dollars. And somebody may need them.</p>
<div data-run="3"></div>
<div data-ask="8"></div>` },
  { id: 'size', lens: 'math', title: 'The best size of a shipment', html: R`
<p>A cost that falls when you wait, and another one that rises. You know this shape from S5, and you know that there must be a best point between them. Let us find it, and let us use the law that we have measured.</p>
<p>Let $D$ be the kg that you need per week, and $Q$ the size of one shipment. There are $D/Q$ shipments a week, and each costs $A Q^\beta$. The goods are made evenly and used evenly, so on average $Q/2$ waits at the beginning and $Q/2$ at the end, together $Q$. One kg costs $h$ per week. So the cost per week is</p>
$$C(Q) = \frac{D}{Q}\,A\,Q^{\beta} + h\,Q = D A\,Q^{\beta - 1} + h\,Q$$
<p>The first part falls, because $\beta - 1$ is negative, and the second one rises. Take the derivative (T7) and set it to zero:</p>
$$-(1 - \beta)\,D A\,Q^{\beta - 2} + h = 0 \quad\Rightarrow\quad \boxed{\,Q^* = \left(\frac{(1 - \beta)\,D A}{h}\right)^{\frac{1}{2 - \beta}}}$$
<div data-fig="size"></div>
<p>What happens to the best size if the goods become more expensive, or if the tariff becomes nearly proportional? Say it before you move the sliders. Then test the formula at its two ends. If $\beta = 0$, each shipment costs the same, $A$. Then $Q^* = \sqrt{DA/h}$. This is the EOQ of S5! (Without the 2, because the goods wait at both ends.) If $\beta = 1$, there is no reason to wait, and $Q^* = 0$: send everything at once. So the EOQ was not wrong. It was one end of a longer line, and real tariffs lie inside it.</p>
<p>The formula also has a border that it does not know: the vehicle. If $Q^*$ is larger than one truck, the law $AQ^\beta$ ends there, because the second truck costs as much as the first. Then a full truck is the answer, and the formula only told you the direction.</p>
<p>For the medicine we have 150 kg a week, 72 dollars per kg, 25% a year, and the line for airplanes. This gives $Q^* = ${fmt(QM)}$ kg, or a shipment every ${fmt(QM / MED.D, 1)} weeks. It costs ${fmt(week(QM, MED.D, AIR.A, AIR.b, MED.h))} dollars a week, while one shipment every week costs ${fmt(week(150, MED.D, AIR.A, AIR.b, MED.h))}.</p>
<p>And the bottom of the curve is flat, as in S5. Half of $Q^*$ costs only ${pc(week(QM / 2, MED.D, AIR.A, AIR.b, MED.h) / week(QM, MED.D, AIR.A, AIR.b, MED.h) - 1)} more. This is good news for everybody who has to deal with people and not only with formulas. Do not wait for ${fmt(QM)} kg if a customer is waiting. But do not send 150 kg either, because to the left the curve becomes steep.</p>
<div data-ask="9"></div>
<div data-run="4"></div>` },
  { id: 'club', lens: 'sc', title: 'Do not wait, find a friend', html: R`
<p>We have assumed that you must <b>wait</b> to get a large shipment. Is this true? A truck does not know who owns the boxes. So there is a way to get large shipments without waiting: fill the truck with somebody else.</p>
<p>The friend can be another <b>product</b>. Do not wait for 1,000 kg of one article, but send 20 articles with 50 kg each. This is the joint order of S5.</p>
<p>The friend can be another <b>customer</b> on the same tour. A truck with 12 pallets visits four shops with three pallets each. Burns, Hall, Blumenfeld and Daganzo proved in 1985 that there are two quite different worlds. If you drive to one customer, the best size is an EOQ. If one tour visits many customers, the best size is <b>always a full truck</b>, and you choose only how many customers share it. {{bhd}} The reason fits to what you know. On a tour, one more customer costs only a small detour, and he shares the long way with the others. So there is no need to pay with stock for a full truck.</p>
<p>And the friend can be another <b>company</b>. Then you do not even have to look for him, because the forwarder does it for you. It is the whole idea of LTL and LCL, and of the container with sofas and tiles.</p>
<p>For all three you need one thing: the friends must be ready at the same time. So here is a rule for the daily work: fix the <b>days</b>. "The truck to Hanoi leaves every Tuesday and Friday." It is not perfect, because some trucks are fuller than others. But all customers know the day, their orders collect in front of it, and the hall can plan. If you say "we send when it is full", nobody knows when it will be full, so nobody can prepare for it.</p>
<div data-ask="10"></div>` },
  { id: 'drill4', lens: 'math', title: 'Practice: how much, how often', html: '<div data-drills="13-16"></div>' },
  /* ================= Part 5 ================= */
  { id: 'sea', lens: 'sc', title: 'A warehouse that swims', html: R`
<p>We have compared sizes. Now compare <b>ways</b>. The difference between a ship and an airplane is not only the freight but also the time, and we must learn to count time in dollars.</p>
<p>An exporter in Ho Chi Minh City sends 1,000 kg of shirts to Hamburg every week. A kg is worth 25 dollars, and the ship needs 7 weeks. So there are always 7,000 kg on the water (Little, S2), worth 175,000 dollars. This is his largest warehouse, although it has no address and is on no list. He pays for it every day.</p>
<p>Once you see the ship as a warehouse, everything can be compared. Baumol and Vinod wrote in 1970 that one can translate all differences between ways of transport into stock. {{bav}} A slow ship means more goods on the way. An unpunctual one means more safety stock. You know both parts from S15:</p>
$$\text{cost per kg} = \underbrace{f}_{\text{freight}} + \underbrace{h L}_{\text{on the way}} + \underbrace{h\,z\,\frac{\sqrt{L\sigma^2 + D^2 s^2}}{D}}_{\text{safety stock}}$$
<p>With 25% a year, $h = 25 \cdot 0.25 / 52 = 0.12$ dollars per kg and week. Seven weeks cost 0.84. The airplane saves six weeks, or 0.72 dollars per kg, and costs 4.45 more. For money alone, no shirt should ever fly.</p>
<p>Read the formula at its ends. Sand has nearly no value, so $h \approx 0$, and only $f$ is left: always the cheapest way. Diamonds have an enormous $h$, and $f$ no longer matters: always the fastest. All real decisions lie between sand and diamonds.</p>
<div data-ask="11"></div>
<p>Then there must be a border, and you can calculate it. How much must a kg be worth, so that it should fly? Six weeks at 25% a year are 2.9% of the value. If 2.9% shall pay 4.45 dollars, the kg must be worth 154 dollars. Phones, medicine, chips. This number is called the break-even value density. It is the first thing to calculate when somebody asks "ship or airplane?", because it tells you at once whether the question is worth an hour.</p>` },
  { id: 'tariff', lens: 'sc', title: 'But many shirts do fly', html: R`
<p>By this calculation, a shirt of 25 dollars is very far from flying. But go to any airport at night, and you will see shirts flying. Are these companies stupid? When many people do for years what your formula forbids, first suspect the formula.</p>
<p>They calculate with another price for time. The interest rate is only what the <b>money</b> costs. It assumes that the shirt, after six weeks, is still the same shirt. But a fashion shirt loses value because the fashion goes on. A chip loses value because a better one appears. A spare part is worth a hundred times its price on the day on which the machine stands still.</p>
<p>How much is this in reality? Hummels and Schaur looked at the decisions of thousands of importers in the United States, and asked who pays how much more to be earlier. They found that <b>one day</b> on the way is worth as much as a tariff of 0.6 to 2.1% of the value. {{hus}} This is per day, while the interest is only 0.07% a day. So the market values time 9 to 30 times as much as the finance department does.</p>
<p>So our formula was not wrong, it was incomplete. For your product, ask what it loses in a week. For a garden chair nothing, for basic shirts 0.2%, for fashion 2%, for a phone in its first months perhaps 1%, for roses everything. Ask the people in sales, not the bank. And add it to the formula:</p>
$$\text{cost per kg} = f + hL + \text{safety stock} + v \cdot \ell \cdot L$$
<p>$v$ is the value of a kg, and $\ell$ the share that is lost per week. For the shirt with 2%, one week now costs 0.12 for the money and 0.50 for the fashion. The part that was missing is four times as large as the part that we had counted.</p>
<div data-ask="12"></div>` },
  { id: 'four', lens: 'sc', title: 'Four ways to Hamburg', html: R`
<p>The forwarder does not offer two ways but four:</p>
${tab(['Way', 'Dollars per kg', 'Weeks', '± weeks'], WAY.map(w => [w[0], fmt(w[1], 2), fmt(w[2], w[2] % 1 ? 1 : 0), fmt(w[3], 1)]))}
<p>It would be possible to calculate the formula four times for each product. But then you would have an answer and no understanding. Let us rather ask for which <b>kind</b> of goods each way is made. Only two numbers describe the goods, the value of a kg and the loss per week. So we can draw a map.</p>
<p>Begin with the shirt, 25 dollars and 0%. Raise only the loss, and note when the winner changes. Then go back and raise only the value.</p>
<div data-fig="map"></div>
<p>The map has four countries. Bottom left, goods that are cheap and patient: the ship. Top right, valuable and impatient: the airplane. Between them the train, and the mixture "ship to Dubai, then airplane". Nobody can say "the train is good". It is good for goods in its country, and if its price or its speed changes, the borders move.</p>
<p>And notice the form of the borders. They run from the top left to the bottom right, because what counts most is the <b>product</b> of value and loss. A shirt for 25 dollars that loses 4% a week loses one dollar, just as a phone part for 100 dollars that loses 1%. For the ship, these two are similar goods. So two companies with the same shirt can be right with different ways, if one sells basics and the other one sells fashion.</p>
<div data-ask="13"></div>` },
  { id: 'drill5', lens: 'sc', title: 'Practice: what is a week worth?', html: '<div data-drills="17-21"></div>' },
  /* ================= Part 6 ================= */
  { id: 'pair', lens: 'sc', title: 'Two products from one trip', html: R`
<p>Now we can solve the first strange bill: 34 million to the north, 12 million to the south. In Part 1 we calculated the cost of one way, and we said that this was a little dishonest. Here is the reason. A truck that drives to Hanoi must come back. So the carrier cannot produce "a trip to Hanoi". He always produces two things at once: a trip to Hanoi <b>and</b> a trip to Ho Chi Minh City, like a farmer who cannot raise a sheep only for its wool.</p>
<p>What does the way to the south cost? Your feeling says: half. But what would you answer to the farmer who asks what the wool of a sheep costs, without the meat? This question has no answer. Only the round trip has a cost, 46 million. How it is divided is not decided by the kilometers. It is decided by the customers: how many want to go north, and how many want to go south?</p>
<p>More goods go to the north. So many trucks look for a load on the way back. Each load is better than none, as long as it pays for the loading. So the carriers compete, and the price for the way back falls. And because the round trip must be paid, the way north becomes more expensive. Your friend in Hanoi is not a better negotiator. He goes where the empty trucks go.</p>
<div data-ask="14"></div>` },
  { id: 'prices', lens: 'math', title: 'Calculate both prices', html: R`
<p>Is it possible to calculate 34 and 12, or can we only tell a story about them? Make it exact. If the price to the north is $p_N$ (million VND), customers order $120 - 2p_N$ trucks a week, and to the south it is $76 - 2p_S$. A round trip costs 46. Many carriers compete, so nobody earns more than his cost:</p>
$$p_N + p_S = 46$$
<p>This is one equation for two unknowns. The second one comes from the trucks. If all trucks are full in both directions, the numbers are equal, with $q$ trucks north and $q$ south. Then $p_N = \frac{120 - q}{2}$ and $p_S = \frac{76 - q}{2}$. Put them into the first equation:</p>
$$\frac{196 - 2q}{2} = 46 \quad\Rightarrow\quad q = 52, \quad p_N = 34, \quad p_S = 12$$
<p>Here are the two prices of the first page. Nearly three to one, for the same road, and nobody cheats. One test: if both directions wanted the same, $120 - 2p$ each, then $p_N = p_S = 23$, half of the round trip. So the difference between the two prices has nothing to do with the road. It measures only how unequal the demand is.</p>
<p>Now make it more unequal. Suppose that the south sends much less, only $20 - 2p_S$. The same calculation gives $q = 24$ and $p_S = -2$, so the carrier would pay you for your goods. This cannot be, and it tells you that an assumption is broken. The trucks are not full in both directions any more. So the price is 0, and some trucks drive home empty. The way north must carry the whole cost, $p_N = 46$. Then 28 trucks go north, 20 come back full and 8 empty.</p>
<div data-fig="two"></div>
<p>Move the demand of the south down and watch the moment at which its price arrives at zero. You have seen this rule in R3: <b>if something is left over, its price is zero. If it has a price, nothing is left.</b> The free places on the way back are a limit with slack. The prices of transport are shadow prices. A linear program finds them without any theory:</p>
<div data-run="5"></div>
<p class="key">If a price looks absurdly low, you have found somebody who drives home empty. Send your goods in his direction.</p>` },
  { id: 'boxes', lens: 'sc', title: 'The largest way back of the world', html: R`
<p>The same law works on the largest road of the world. In 2024, 23.8 million containers (counted as 20-foot boxes) went from East Asia to North America with goods. In the other direction it was 6.4 million. Between Asia and Europe it was 18.3 against 6.3. {{unt}} So three of four boxes go back over the Pacific with air inside.</p>
<p>What do you expect for the prices? They follow. In November 2020 a 40-foot box from North Asia to the American east coast cost about 4,500 dollars, and one from America to North Asia between 425 and 475. {{plt}} One tenth. This is why waste paper, hay and soybeans travel around half of the world: for these prices it is nearly free. A whole trade exists only because somebody must drive home.</p>
<p>For you as an exporter from Vietnam it means two unpleasant things. You are on the expensive side, and you compete for space with the whole of East Asia, before Christmas most of all. And you need empty boxes, and somebody must bring them to you (S16). When they are missing, no price helps. In 2021 many exporters learned this.</p>
<p>But the same two facts show a way out. Look for goods that come <b>in</b>. An importer near you has the box that you need, and he has to send it back empty. If it goes to your factory and not back to the port, both of you save a trip. He has the way back that you are looking for.</p>
<div data-ask="15"></div>` },
  { id: 'drill6', lens: 'math', title: 'Practice: both directions', html: '<div data-drills="22-25"></div>' },
  /* ================= Part 7 ================= */
  { id: 'base', lens: 'data', title: 'Most by ship, the rest by air', html: R`
<p>In Part 5 we asked which way is the best, and every field of the map had one winner. But must all goods take the same way? A shoe company sells 1,000 boxes a week in Europe, ± 400. A box costs 2 dollars by ship (7 weeks) and 8 by air (1 week). A box in stock or on the way costs 0.60 a week, because shoes become old. A missing box costs 25.</p>
<p>If all boxes go by ship, you pay 2,000 for the freight, 4,200 for 7,000 boxes on the water, and a large safety stock, together ${fmt(7803)} dollars a week. If all go by air, you pay ${fmt(8567)}. So the ship wins, and the question seems to be answered.</p>
<p>Look at what the large safety stock is for. It protects against the ± 400 over many weeks. But a part of the demand is <b>certain</b>. The company will sell 700 boxes in nearly every week. These can swim, they need no speed. Only the uncertain part needs the airplane. So the 1,000 boxes are really two products, a quiet one and a nervous one, in the same shoe box. Send a fixed number by ship every week, and fill up by air when the stock is low.</p>
<p>Two dashed lines show the pure plans. Before you move the slider, decide where the mixture can be better than both.</p>
<div data-fig="base"></div>
<p>With 850 boxes by ship and the rest by air (15% on average), it costs ${fmt(7161)}, 8% less than the best single way. Allon and Van Mieghem studied this policy. They call it [[tailored base-surge::Use the cheap, slow source for a constant base, and the fast, expensive one only when demand is above it]], and gave a square-root formula for the size of the base. {{alv}} Look at the right end of the curve, where it shoots up. A base that is nearly as large as the demand cannot be stopped in a weak month. The boxes already swim. So the base should stay a little below the average, and never above it.</p>
<p>The idea is larger than ships and airplanes. It fits a cheap supplier far away and a fast one nearby (S15), permanent workers and overtime (S10), and your own trucks and rented ones. Each time the question "which one?" is wrong, and the question "which part to which one?" is right.</p>
<div data-ask="16"></div>
<div data-run="6"></div>` },
  { id: 'carbon', lens: 'sc', title: 'The part that is not on the bill', html: R`
<p>One cost is on no bill, and today more and more customers ask for it. The American environmental agency gives average numbers for the greenhouse gases of freight: about 53 grams of CO₂ for a ton and a kilometer on the water, 128 for a truck and 750 for an airplane. {{epa}} The ship to Hamburg goes about 18,000 km, the airplane 10,000. So one kg of shirts causes</p>
$$\text{ship: } 18{,}000 \cdot 0.053 / 1{,}000 = 0.95 \text{ kg} \qquad \text{airplane: } 10{,}000 \cdot 0.75 / 1{,}000 = 7.5 \text{ kg}$$
<p>With the airplane, the way causes 7.5 times the weight of the shirt itself. (These are averages for all ships and all airplanes. A large modern container ship is far better than 53 grams. For a report to a customer, use the numbers of your carrier and say which method you used.)</p>
<p>How can you bring this into the decision? One way is to put a price on it, as we did with time. If a ton of CO₂ costs 100 dollars, the airplane becomes 0.65 dollars per kg more expensive than the ship. Compare this with the 4.45 dollars of freight between them. It moves the borders on the map a little, but not much. So who hopes that a price on CO₂ alone will empty the airplanes should calculate first.</p>
<p>What changes much more is the idea of the last section. It did not look for a better airplane. It asked which goods need one at all, and the answer was: 15%, and not 100. Here the plan that is good for the money is also good for the air. This is not always so, but it is worth looking for these cases first, because nobody will fight against them.</p>
<div data-ask="17"></div>` },
  { id: 'report', lens: 'sc', title: 'What do you recommend?', html: R`
<p>Three people have a question about transport. Each of them looks at one number, and you now know the second number that belongs to it.</p>
<p>The exporter of shirts asks you for a page. His largest customer wants the shirts in three weeks and not in seven. A kg is worth 25 dollars. He is afraid to lose him, and he thinks that there are only two ways.</p>
<div data-essay="0"></div>
<p>The head of purchasing at a hospital has read about the 44% in Part 4. "So from now on we order medicine from abroad only once a month," he says. He has seen the cost that falls.</p>
<div data-essay="1"></div>
<p>And your friend with the small furniture workshop wants to know why his bill for the airplane was so high, 600 kg for chairs that weigh 220.</p>
<div data-essay="2"></div>` },
  { id: 'drill7', lens: 'sc', title: 'Practice: base, peak and carbon', html: '<div data-drills="26-31"></div>' }],
  mine: [[R`Explain it`, R`A friend found two prices for the same road, 34 million to the north and 12 million to the south. Explain why nobody cheats. Use the farmer with the sheep, or a better example of your own.`], [R`Use it`, R`Take a parcel that you sent or received. Estimate its real weight and its volume weight. Which one was paid for, and how could the box be changed?`], [R`Doubt it`, R`The line through 4,096 bills explains about half of the differences. Your manager wants to use it to judge one single bill. What can the line do, what can it not do, and what do you need instead?`]],
  asks: [
    { q: 'A truck drives with 5 tons and not with 15. What happens to the cost per ton?', opts: [['It becomes three times as high', 'The trip costs the same, and a third of the goods must pay it.'], ['It stays the same', 'Then the trip with 5 tons would cost a third.'], ['It falls, because the truck is lighter', 'You save a little fuel, that is all.']] },
    { q: 'You have 95 kg. Up to 100 kg the price is 6.0 per kg, from 100 kg on 5.0. What do you do?', opts: [['Pay for 100 kg: 500 and not 570', 'The zone begins at $500 / 6 = 83$ kg.'], ['Pay for 95 kg', '$95 \\cdot 6 = 570$'], ['Take out 5 kg and send 90', '$90 \\cdot 6 = 540$, still more than 500, and 5 kg stay at home.']] },
    { q: 'A shipment has 2 m³ and weighs 500 kg. Which weight do you pay for by airplane?', opts: [['500 kg', 'The volume counts only as $2 \\cdot 167 = 333$ kg.'], ['333 kg', 'They take the larger one, not the smaller one.'], ['833 kg', 'You do not pay for both.']] },
    { q: 'For which goods does a smaller box save the most freight by air?', opts: [['For light goods, such as lamps and toys', 'They pay for the space. Each liter less is money.'], ['For heavy goods, such as tiles', 'They pay for the weight. The box makes no difference.'], ['For all goods in the same way', 'Only below 167 kg per m³.']] },
    { q: 'A forwarder has a container that is already at its weight limit, but half empty. Which customer does he like best?', opts: [['One with 20 m³ of empty plastic bottles', 'They need only what he has left: space.'], ['One with 5 tons of steel', 'He cannot take a single kg.'], ['One with coffee, because coffee is valuable', 'He is paid for weight or space, not for the value.']] },
    { q: 'Large deliveries were cheaper per kg. Which other explanation should you think of (K1)?', opts: [['Large deliveries may go to countries with cheaper flights', 'Then the country would be the real reason. But you can compare inside one country.'], ['The scale was wrong', 'Not for 5,540 deliveries.'], ['Cheap freight makes the goods heavier', 'In a way: whoever pays little per kg may order more. That is also possible.']] },
    { q: 'For ships $\\beta = 0.40$. Twice the weight costs about how much?', opts: [['32% more', '$2^{0.40} = 1.32$'], ['40% more', 'The $\\beta$ is an exponent and not a percentage.'], ['twice as much', 'This would be $\\beta = 1$.']] },
    { q: 'The line says 3,000 dollars, the carrier wants 4,500. Does he cheat you?', opts: [['You cannot say it. A normal bill lies between 0.44 and 2.3 times the line', 'Ask for a second offer.'], ['Yes, by 1,500 dollars', 'The line is the middle of a very wide cloud.'], ['No, because the prices are from 2006 to 2015', 'This is a reason not to use the level of the line at all.']] },
    { q: 'Two deliveries went to Vietnam on the same day, 400 kg each. What would one delivery of 800 kg have saved, with $\\beta = 0.61$?', opts: [['About 24% of the freight', '$2^{0.61} / 2 = 0.76$'], ['50%', 'Then the second one would travel for free.'], ['Nothing, the weight is the same', 'But only one bill for documents, pickup and handling.']] },
    { q: 'The goods become four times as valuable ($h$ is four times as large). What happens to the best shipment size if $\\beta = 0$?', opts: [['It is halved', '$Q^* = \\sqrt{DA/h}$, and $\\sqrt{4} = 2$.'], ['It becomes a quarter', 'There is a root, as in S5.'], ['It stays the same', 'Waiting became more expensive.']] },
    { q: 'Why is a fixed day for the truck often better than "when it is full"?', opts: [['Everybody can plan for it, and the orders collect in front of it', 'The certainty is worth more than a few percent of space.'], ['The trucks are always full', 'They are not. That is the price.'], ['The carrier demands it', 'He would drive on any day.']] },
    { q: 'A kg is worth 200 dollars. The airplane costs 5 dollars more and saves 5 weeks. The interest is 26% a year. What is cheaper?', opts: [['The airplane', '$200 \\cdot 0.26 \\cdot 5 / 52 = 5$ dollars. Together with the smaller safety stock, it wins.'], ['The ship', 'The interest alone already pays for the airplane.'], ['You cannot say it without the distance', 'The distance is inside the prices and the weeks.']] },
    { q: 'Whom do you ask how much a product loses per week?', opts: [['Sales: what do we get for it one month later?', 'The market gives the answer.'], ['The bank: what is the interest rate?', 'This is only the smallest part.'], ['The carrier: how fast is the ship?', 'He knows $L$, not $\\ell$.']] },
    { q: 'The train becomes one week slower. What happens to its country on the map?', opts: [['It becomes smaller, from both sides', 'The ship wins some patient goods, the mixture some impatient ones.'], ['It moves to the right', 'Impatient goods like it less than before.'], ['Nothing, because its price is the same', 'The weeks are half of the calculation.']] },
    { q: 'A carrier drives full to the north and always comes back empty. You offer him 3 million for a load to the south. His cost for the round trip is 46 million. Should he accept?', opts: [['Yes, if the loading costs less than 3 million', 'He drives home in any case.'], ['No, because half of the trip costs 23 million', 'This cost exists with and without you.'], ['No, because it would spoil the prices', 'If he refuses, another one takes the 3 million.']] },
    { q: 'The demand for goods from Hanoi to the south grows. What happens to the price of the way to the <b>north</b>?', opts: [['It falls', 'The way back now pays a larger part of the round trip.'], ['It rises as well', 'More trucks come to Hanoi, and they all look for a load on the way there.'], ['It does not change', 'The two prices have a fixed sum.']] },
    { q: 'Why is a base of 975 boxes by ship worse than 850, although the ship is much cheaper?', opts: [['In weak weeks too much arrives, and the stock grows for months', 'The ships of the next seven weeks cannot be called back.'], ['Because more boxes are missing', 'The airplane fills every gap.'], ['Because the ship becomes more expensive', 'It still costs 2 per box.']] },
    { q: 'A customer wants half of the CO₂. Today 30% of your goods fly, and per kg the airplane causes 8 times as much as the ship. What helps most?', opts: [['Send less by air', '30% by air make $0.3 \\cdot 8 = 2.4$, the 70% by ship only 0.7.'], ['Take a newer ship', 'Even without any ship, 77% would be left.'], ['Use smaller boxes on the ship', 'Good, but it works on the small part.']] }],
  essays: [
    { q: 'Write a recommendation for the exporter of shirts (100 to 160 words). The customer wants 3 weeks and not 7. Ship 0.35, train 1.10 (4.5 weeks), ship and airplane 2.60 (3 weeks), airplane 4.80 dollars per kg. He sells 1,000 kg a week. Do not simply choose one way.', min: 40, answer: R`<p>Your customer does not want an airplane. He wants to react faster. So first ask him what he really orders late: all shirts, or only some of them?</p><p>My suggestion: we divide the goods. About 80% are basic shirts that he buys every week. They stay on the ship. The other 20% are new models and repeat orders. For them we use ship and airplane, three weeks to Hamburg.</p><p>All goods by this fast way would cost 2.25 dollars more per kg, about 2,250 dollars a week. With my suggestion it is 450. This is less than 2% of the value of the goods. We should offer it to him for a small extra price on the fast part, because he will throw away fewer old shirts.</p><p>What I do not know: how much a new model loses in a week. If it is more than 4%, we should even take the airplane for the first delivery.</p>`, points: ['You asked what the customer really needs.', 'You divided the goods into a patient and an impatient part.', 'You named the additional cost per week, and compared it with the value.', 'You said which number is still missing.'] },
    { q: 'Answer the head of purchasing at the hospital (60 to 120 words). He wants to order all medicine only once a month because of the 44%. What is right in his idea, and what is dangerous?', min: 25, answer: R`<p>The idea is right for the freight. Larger deliveries are much cheaper per kg. But the 44% are only the freight, and freight is about 5% of the value of our medicine. So we talk about 2% of the money, and not about 44%.</p><p>On the other side, we would have to store more, and a patient cannot wait for the end of the month. I suggest three steps. First, put together what is ordered on the same day or in the same week. This costs nothing and brings more than half of the saving. Second, monthly orders for medicine that we use evenly and that is cheap. Third, no fixed rhythm for expensive and urgent medicine.</p>`, points: ['You said what the 44% are a percentage of.', 'You named the cost of waiting, and the patient.', 'You found a part of the saving that costs nothing.', 'You divided the medicine into groups.'] },
    { q: 'Explain the bill to your friend with the workshop in 50 to 100 words: his chairs weigh 220 kg, he paid for 600 kg. Give him one idea for the next time. No technical words.', min: 20, answer: R`<p>The airline did not make a mistake. Your chairs are light, but they need a lot of space, and most of this space is air. An airplane can be full before it is heavy. So for large and light goods the airline does not charge the scale but the size: one cubic meter counts as 167 kg. Your boxes had 3.6 cubic meters, and that makes 600 kg.</p><p>Next time, send the chairs in pieces, with the legs inside the seat. If the boxes have less than 1.3 cubic meters, you will pay only for the 220 kg, about a third. And ask if they have to fly at all.</p>`, points: ['You said first that the bill is correct.', 'You explained it with space and not with a rule.', 'You calculated with his numbers.', 'You had an idea that he can carry out himself.'] }],
  runs: [
    { task: 'Program the tariff. For a weight, the customer may pay for his own weight, or for the beginning of any higher step, or for a whole truck. He takes the cheapest.', start: R`steps = [(0, 6.0), (100, 5.0), (500, 4.2), (1000, 3.6), (3000, 3.0)]      # from kg, thousand VND per kg
truck = 34000

def bill(kg):
    own = [kg * p for start, p in steps if start <= kg][-1]
    higher = [                                              ]       # "ship as"
    return min([own, truck] + higher)

for kg in (95, 300, 420, 450, 499, 800, 900, 5000, 12000):
    own = [kg * p for start, p in steps if start <= kg][-1]
    note = "" if bill(kg) == own else "  <- pays for more" if bill(kg) < truck else "  <- whole truck"
    print(f"{kg:6} kg  {bill(kg):8,.0f}   {bill(kg) / kg:5.2f} per kg{note}")`, check: R`
assert bill(450) == 2100, f"450 kg: {bill(450)}. For each step that begins above the weight: start * price."
assert bill(95) == 500 and bill(300) == 1500 and bill(900) == 3600 and bill(12000) == 34000`, hint: '<code>[start * p for start, p in steps if start &gt; kg]</code>', answer: R`steps = [(0, 6.0), (100, 5.0), (500, 4.2), (1000, 3.6), (3000, 3.0)]      # from kg, thousand VND per kg
truck = 34000

def bill(kg):
    own = [kg * p for start, p in steps if start <= kg][-1]
    higher = [start * p for start, p in steps if start > kg]        # "ship as"
    return min([own, truck] + higher)

for kg in (95, 300, 420, 450, 499, 800, 900, 5000, 12000):
    own = [kg * p for start, p in steps if start <= kg][-1]
    note = "" if bill(kg) == own else "  <- pays for more" if bill(kg) < truck else "  <- whole truck"
    print(f"{kg:6} kg  {bill(kg):8,.0f}   {bill(kg) / kg:5.2f} per kg{note}")`, done: 'With this function you can check last year\'s bills. Companies do this ("freight audit"), and they often find that nobody used the higher step. If you have some hundred bills in a table, one line of pandas is enough.' },
    { files: 1, task: 'Fill the container of the forwarder. Write the two limits, then read the prices of a free m³ and a free ton.', start: R`from model import Model

rate, m3, tons = 55, 68, 26
m = Model("container")
sofas = m.var("m3 of sofas")                   # 0.12 t per m3: paid by the m3
tiles = m.var("m3 of tiles")                   # 1.25 t per m3: paid by the ton
m.add(                        , "space")
m.add(                        , "weight")
m.max(rate * sofas + rate * 1.25 * tiles)
m.solve()
print(f"sofas {sofas.value:.1f} m3, tiles {tiles.value:.1f} m3, income {m.value:,.0f}, profit {m.value - 1900:,.0f}")
print(f"one more m3 is worth {m.price('space'):.1f}, one more ton {m.price('weight'):.1f}")`, check: R`
assert m.status == "optimal"
assert abs(sofas.value - 52.21) < .02 and abs(tiles.value - 15.79) < .02, "Space: both volumes, at most 68. Weight: 0.12 and 1.25 tons per m3, at most 26."`, hint: '<code>sofas + tiles &lt;= m3</code> and <code>0.12 * sofas + 1.25 * tiles &lt;= tons</code>.', answer: R`from model import Model

rate, m3, tons = 55, 68, 26
m = Model("container")
sofas = m.var("m3 of sofas")                   # 0.12 t per m3: paid by the m3
tiles = m.var("m3 of tiles")                   # 1.25 t per m3: paid by the ton
m.add(sofas + tiles <= m3, "space")
m.add(0.12 * sofas + 1.25 * tiles <= tons, "weight")
m.max(rate * sofas + rate * 1.25 * tiles)
m.solve()
print(f"sofas {sofas.value:.1f} m3, tiles {tiles.value:.1f} m3, income {m.value:,.0f}, profit {m.value - 1900:,.0f}")
print(f"one more m3 is worth {m.price('space'):.1f}, one more ton {m.price('weight'):.1f}")`, done: 'A free m³ is worth 53.5, but a ton only 12.2. So space is the real bottleneck of the sea, and weight is nearly a present. If somebody brings very heavy goods, the forwarder could go down to 12 dollars per ton plus the little space that they need. That is a good thing to know before you negotiate.' },
    { files: 1, task: 'The law behind the bills. Take all deliveries by air from 30 kg on. Fit a straight line to the logarithms and read <code>beta</code> and <code>A</code>. Then: how much cheaper is a kg if the weight doubles?', start: IMP + R`
t = pd.read_csv("freight.csv")
print(t.groupby("mode").agg(deliveries=("kg", "size"), tons=("kg", lambda x: round(x.sum() / 1000)), dollars=("freight", "sum")))

def law(mode, low=30):
    x = t[(t["mode"] == mode) & (t.kg >= low)]
    slope, start = np.polyfit(                                  , 1)
    return slope, np.exp(start)

for mode in ("Air", "Truck", "Ocean"):
    b, A = law(mode)
    print(f"{mode:6} beta {b:.2f}  A {A:4.0f}   100 kg: {A * 100 ** b / 100:5.2f} per kg   10,000 kg: {A * 10000 ** b / 10000:5.2f}")
beta, A = law("Air")
cheaper =                                     # part that a kg becomes cheaper if the weight doubles
print(f"double the weight: {cheaper:.1%} less per kg")`, check: R`
assert abs(beta - ${plain(0.61096, 5)}) < 1e-3, "Regress the logarithm of the freight on the logarithm of the kg: np.log(x.kg), np.log(x.freight)."
assert abs(A - 103.8) < .1
assert abs(cheaper - (1 - 2 ** (beta - 1))) < 1e-9, "Twice the weight costs 2 ** beta times as much, so a kg costs 2 ** (beta - 1) times as much."`, hint: '<code>np.log(x.kg), np.log(x.freight)</code> and <code>1 - 2 ** (beta - 1)</code>.', answer: IMP + R`
t = pd.read_csv("freight.csv")
print(t.groupby("mode").agg(deliveries=("kg", "size"), tons=("kg", lambda x: round(x.sum() / 1000)), dollars=("freight", "sum")))

def law(mode, low=30):
    x = t[(t["mode"] == mode) & (t.kg >= low)]
    slope, start = np.polyfit(np.log(x.kg), np.log(x.freight), 1)
    return slope, np.exp(start)

for mode in ("Air", "Truck", "Ocean"):
    b, A = law(mode)
    print(f"{mode:6} beta {b:.2f}  A {A:4.0f}   100 kg: {A * 100 ** b / 100:5.2f} per kg   10,000 kg: {A * 10000 ** b / 10000:5.2f}")
beta, A = law("Air")
cheaper = 1 - 2 ** (beta - 1)                 # part that a kg becomes cheaper if the weight doubles
print(f"double the weight: {cheaper:.1%} less per kg")`, done: 'Try <code>law("Air", 0)</code>: with the tiny parcels, beta falls to 0.54. Below 30 kg, a minimum price rules, and this is another law. If you look at a cloud of points, ask first where the line should be valid.' },
    { files: 1, task: 'Vietnam, put together. Calculate the freight on the line for the deliveries as they were, and for all deliveries within the same period of <code>d</code> days taken as one.', start: IMP + R`
t = pd.read_csv("freight.csv")
v = t[t.country == "Vietnam"]
print(len(v), "deliveries,", round(v.kg.sum() / 1000), "tons,", f"{v.freight.sum():,} dollars,", f"{v.freight.sum() / v.value.sum():.1%} of the value")

line = lambda kg: 103.8 * kg ** 0.611

def together(d):
    kg =                                       # sum of the kg in each period of d days
    return len(kg), line(kg).sum()

now = line(v.kg).sum()
for d in (1, 7, 14, 30, 91):
    n, cost = together(d)
    print(f"{d:3} days: {n:4} deliveries, {cost / now:.0%} of the freight")`, check: R`
n, cost = together(30)
assert n == 94, f"{n} periods. Group by v.day // d and add the kg."
assert abs(cost / now - 0.5617) < .001`, hint: '<code>v.groupby(v.day // d).kg.sum()</code>', answer: IMP + R`
t = pd.read_csv("freight.csv")
v = t[t.country == "Vietnam"]
print(len(v), "deliveries,", round(v.kg.sum() / 1000), "tons,", f"{v.freight.sum():,} dollars,", f"{v.freight.sum() / v.value.sum():.1%} of the value")

line = lambda kg: 103.8 * kg ** 0.611

def together(d):
    kg = v.groupby(v.day // d).kg.sum()        # sum of the kg in each period of d days
    return len(kg), line(kg).sum()

now = line(v.kg).sum()
for d in (1, 7, 14, 30, 91):
    n, cost = together(d)
    print(f"{d:3} days: {n:4} deliveries, {cost / now:.0%} of the freight")`, done: 'It is an estimate and not a proof. We used the average line, and we do not know if two deliveries came from the same city. But even if only half of it is true, somebody should have made a phone call.' },
    { task: 'The best shipment size. Write the cost per week and the formula, then let the computer search and compare.', start: R`import numpy as np

D, A, beta = 150, 103.8, 0.611                  # kg a week, the line for airplanes
h = 72 * 0.25 / 52                              # dollars per kg and week

def cost(Q):
    return                                      # shipments a week times freight, plus h * Q

best =                                          # the formula
grid = np.arange(20, 6000, 1.0)
found = grid[np.argmin(cost(grid))]
print(f"formula {best:.0f} kg, search {found:.0f} kg, every {best / D:.1f} weeks, {cost(best):,.0f} a week")
for Q in (150, 300, 600, best, 2 * best):
    print(f"{Q:6.0f} kg: freight {D / Q * A * Q ** beta:6,.0f}  waiting {h * Q:6,.0f}  together {cost(Q):6,.0f}")`, check: R`
assert abs(cost(1000.0) - (D / 1000 * A * 1000 ** beta + h * 1000)) < 1e-6
assert abs(best - ((1 - beta) * D * A / h) ** (1 / (2 - beta))) < 1e-6, "Q = ((1 - beta) * D * A / h) ** (1 / (2 - beta))"
assert abs(best - found) < 2`, hint: '<code>D / Q * A * Q ** beta + h * Q</code> and <code>((1 - beta) * D * A / h) ** (1 / (2 - beta))</code>.', answer: R`import numpy as np

D, A, beta = 150, 103.8, 0.611                  # kg a week, the line for airplanes
h = 72 * 0.25 / 52                              # dollars per kg and week

def cost(Q):
    return D / Q * A * Q ** beta + h * Q        # shipments a week times freight, plus h * Q

best = ((1 - beta) * D * A / h) ** (1 / (2 - beta))
grid = np.arange(20, 6000, 1.0)
found = grid[np.argmin(cost(grid))]
print(f"formula {best:.0f} kg, search {found:.0f} kg, every {best / D:.1f} weeks, {cost(best):,.0f} a week")
for Q in (150, 300, 600, best, 2 * best):
    print(f"{Q:6.0f} kg: freight {D / Q * A * Q ** beta:6,.0f}  waiting {h * Q:6,.0f}  together {cost(Q):6,.0f}")`, done: 'Set <code>beta = 0</code> and compare with $\\sqrt{DA/h}$. Then set it to 0.95: waiting is hardly worth it any more. One number of the tariff decides if you should be patient.' },
    { files: 1, task: 'The two prices, without theory. Each customer is one truck with the highest price that he would pay. The model chooses customers and round trips so that the total value is as large as possible. Write the two rows that connect customers and trucks.', start: R`from model import Model, total

north = [(119 - k) / 2 for k in range(119)]        # 119 customers: the first would pay 59.5 million, the next 59, ...
south = [(75 - k) / 2 for k in range(75)]
trip = 46

def market(north, south, trip):
    m = Model("road")
    n = m.vars("north", range(len(north)), high=1)
    s = m.vars("south", range(len(south)), high=1)
    trucks = m.var("round trips")
    m.add(                                      , "north")
    m.add(                                      , "south")
    m.max(total(north[k] * n[k] for k in n) + total(south[k] * s[k] for k in s) - trip * trucks)
    m.solve()
    full = [round(sum(x.value for x in d.values())) for d in (n, s)]
    return trucks.value, full, m.price("north"), m.price("south")

for name, back in {"76 - 2p": south, "20 - 2p": south[-19:]}.items():
    T, (a, b), pn, ps = market(north, back, trip)
    print(f"south {name}: {T:.0f} trucks, full north {a}, full south {b}, price north {pn:.1f}, price south {ps:.1f}")`, check: R`
T, (a, b), pn, ps = market(north, south, trip)
assert round(T) in (51, 52, 53) and abs(pn - 34) < 1 and abs(ps - 12) < 1, f"{T}, {pn}, {ps}. The customers in each direction can be at most as many as the round trips."
assert abs(pn + ps - 46) < 1e-6
T, (a, b), pn, ps = market(north, south[-19:], trip)
assert abs(ps) < 1e-6`, hint: '<code>total(n.values()) - trucks &lt;= 0</code>, and the same with <code>s</code>.', answer: R`from model import Model, total

north = [(119 - k) / 2 for k in range(119)]        # 119 customers: the first would pay 59.5 million, the next 59, ...
south = [(75 - k) / 2 for k in range(75)]
trip = 46

def market(north, south, trip):
    m = Model("road")
    n = m.vars("north", range(len(north)), high=1)
    s = m.vars("south", range(len(south)), high=1)
    trucks = m.var("round trips")
    m.add(total(n.values()) - trucks <= 0, "north")
    m.add(total(s.values()) - trucks <= 0, "south")
    m.max(total(north[k] * n[k] for k in n) + total(south[k] * s[k] for k in s) - trip * trucks)
    m.solve()
    full = [round(sum(x.value for x in d.values())) for d in (n, s)]
    return trucks.value, full, m.price("north"), m.price("south")

for name, back in {"76 - 2p": south, "20 - 2p": south[-19:]}.items():
    T, (a, b), pn, ps = market(north, back, trip)
    print(f"south {name}: {T:.0f} trucks, full north {a}, full south {b}, price north {pn:.1f}, price south {ps:.1f}")`, done: 'You told the model nothing about prices. It only wanted the largest value for everybody, and the prices came out as shadow prices, with the sum 46. This is one of the deepest ideas of economics, and here it is a program with 20 lines.' },
    { task: 'Base by ship, peaks by air. Every week <code>base</code> boxes arrive from the sea. If the stock is below the target, the airplane fills the gap. Write the two lines, and find the best base.', start: R`import numpy as np

need = np.maximum(0, np.random.default_rng(1).normal(1000, 400, 4000))
sea, air, hold, short, weeks = 2, 8, 0.60, 25, 7

def week_cost(base, target):
    stock, flown, money = float(target), 0.0, 0.0
    for d in need:
        stock += base
        fly =                                  # what is missing up to the target, never below 0
        stock += fly
        flown += fly
        stock -= d
        money += hold * max(stock, 0) + short * max(-stock, 0)
    n = len(need)
    return money / n + sea * base + air * flown / n + hold * weeks * base

best = {}
for base in (500, 700, 800, 850, 900, 950):
    best[base] =                               # the cheapest target between 1400 and 1900, in steps of 100
    print(f"{base} by ship: {best[base]:,.0f} a week")
print("best base:", min(best, key=best.get), "  (all by ship 7,803, all by air 8,567)")`, check: R`
assert min(best, key=best.get) in (800, 850, 900), f"{best}"
assert 7000 < best[850] < 7350, f"{best[850]}. fly = max(0, target - stock), and best = min over the targets."`, hint: '<code>max(0, target - stock)</code> and <code>min(week_cost(base, S) for S in range(1400, 2000, 100))</code>.', answer: R`import numpy as np

need = np.maximum(0, np.random.default_rng(1).normal(1000, 400, 4000))
sea, air, hold, short, weeks = 2, 8, 0.60, 25, 7

def week_cost(base, target):
    stock, flown, money = float(target), 0.0, 0.0
    for d in need:
        stock += base
        fly = max(0, target - stock)           # what is missing up to the target, never below 0
        stock += fly
        flown += fly
        stock -= d
        money += hold * max(stock, 0) + short * max(-stock, 0)
    n = len(need)
    return money / n + sea * base + air * flown / n + hold * weeks * base

best = {}
for base in (500, 700, 800, 850, 900, 950):
    best[base] = min(week_cost(base, S) for S in range(1400, 2000, 100))
    print(f"{base} by ship: {best[base]:,.0f} a week")
print("best base:", min(best, key=best.get), "  (all by ship 7,803, all by air 8,567)")`, done: 'The bottom is flat between 800 and 900, and to the right it becomes dangerous. If you are not sure about your demand, choose a smaller base. The airplane is expensive, but it can be stopped.' }],
  drills: [
    /* Part 1: 0-3 */
    { s: 'What does a kg cost?', make: r => { const km = r.int(3, 20) * 100, c = r.int(7, 12), f = r.int(10, 60) * 100, t = r.int(2, 15), e = r.int(0, 1), v = ((1 + e) * km * c + f) / (t * 1000); return { q: `A trip of ${fmt(km)} km costs ${c} thousand VND per km, plus ${fmt(f)} thousand for the driver and the loading. ${e ? 'The truck comes back empty, and the customer pays these km as well. ' : ''}It carries ${t} tons. What does one kg cost (thousand VND)?`, num: v, tol: .01, hint: 'First the whole trip, then divide by the kg.', steps: [`Trip: $${e ? '2 \\cdot ' : ''}${km} \\cdot ${c} + ${f} = ${fmt((1 + e) * km * c + f).replace(/,/g, '{,}')}$`, `Divided by ${fmt(t * 1000)} kg: ${fmt(v, 2)}`] }; } },
    { s: 'From which weight on do you pay for more?', make: r => { const S = r.pick([100, 200, 500, 1000, 2000, 3000]), a = r.int(30, 80) / 10, b = Math.round(a * r.int(70, 95) / 10) / 10; return { q: `Below ${fmt(S)} kg the price is ${fmt(a, 1)} per kg, from ${fmt(S)} kg on ${fmt(b, 1)} for all kg. From which weight on is it cheaper to pay for ${fmt(S)} kg?`, num: S * b / a, tol: .5, hint: 'When does your own bill reach the bill of the next step?', steps: [`Bill for ${fmt(S)} kg: ${fmt(S * b)}`, `$${plain(S * b)} / ${plain(a, 1)} = ${fmt(S * b / a, 1)}$ kg`] }; } },
    { s: 'The cheapest way to pay', make: r => { const R0 = [[0, r.int(60, 75) / 10], [100, r.int(48, 58) / 10], [500, r.int(38, 46) / 10], [1000, r.int(28, 36) / 10]], T = r.int(9, 20) * 1000, kg = r.pick([80, 90, 95, 200, 350, 420, 450, 480, 600, 800, 900, 950, 1500, 4000, 5500, 6500]), own = kg * R0.filter(x => x[0] <= kg).at(-1)[1], O = [own, T, ...R0.filter(x => x[0] > kg).map(x => x[0] * x[1])], v = Math.min(...O); return { q: `Price per kg: ${R0.map(([k, p]) => `${k ? 'from ' + fmt(k) + ' kg' : 'below 100 kg'} ${fmt(p, 1)}`).join(', ')}. A whole truck costs ${fmt(T)}. What is the lowest bill for ${fmt(kg)} kg?`, num: v, tol: .5, hint: 'Compare your own step, the beginning of each higher step, and the whole truck.', steps: [`Own weight: ${fmt(own)}`, `Higher steps: ${R0.filter(x => x[0] > kg).map(x => `${fmt(x[0])} kg: ${fmt(x[0] * x[1])}`).join(', ') || 'none'}. Truck: ${fmt(T)}`, `Lowest: ${fmt(v)}`] }; } },
    { s: 'Whole truck or a part?', make: r => { const p = r.int(20, 45) / 10, T = r.int(8, 40) * 1000; return { q: `Large shipments cost ${fmt(p, 1)} per kg, a whole truck ${fmt(T)}. From how many kg on is the whole truck cheaper?`, num: T / p, tol: 1, hint: 'When are both bills equal?', steps: [`$${T} / ${plain(p, 1)} = ${fmt(T / p)}$ kg`] }; } },
    /* Part 2: 4-8 */
    { s: 'The weight on the bill', make: r => { const n = r.int(4, 60), L = [r.int(4, 12) * 5, r.int(4, 12) * 5, r.int(3, 10) * 5], w = r.int(20, 300) / 10, V = n * L[0] * L[1] * L[2] / 6000, W = n * w; return { q: `${n} boxes of ${L.join(' · ')} cm, each ${fmt(w, 1)} kg, by airplane (6,000 cm³ count as 1 kg). For how many kg do you pay?`, num: Math.max(V, W), tol: .5, hint: 'Compare the real weight and the volume weight of all boxes.', steps: [`Real: ${fmt(W, 1)} kg`, `Volume: $${n} \\cdot ${L[0] * L[1] * L[2]} / 6000 = ${fmt(V, 1)}$ kg`, `Larger one: ${fmt(Math.max(V, W), 1)}`] }; } },
    { s: 'The shared container', make: r => { const m = r.int(5, 120) / 10, t = r.int(5, 150) / 10, p = r.int(35, 90); return { q: `A shared container costs ${p} dollars per m³ or per ton, whichever is larger. Your goods have ${fmt(m, 1)} m³ and ${fmt(t, 1)} tons. What do you pay?`, num: p * Math.max(m, t), tol: .1, hint: 'Take the larger number.', steps: [`$${p} \\cdot ${plain(Math.max(m, t), 1)} = ${fmt(p * Math.max(m, t), 1)}$`] }; } },
    { s: 'A smaller box', make: r => { const a = r.int(10, 60), b = Math.round(a * r.int(35, 80) / 100), w = r.int(1, 8), p = r.int(20, 70) / 10, A = Math.max(w, a / 6), B = Math.max(w, b / 6), n = r.int(1, 9) * 100; return { q: `A product weighs ${w} kg. Its box has ${a} liters, a new box only ${b}. Air freight costs ${fmt(p, 1)} dollars per kg, and 6 liters count as 1 kg. How many dollars do you save with ${n} pieces?`, num: n * p * (A - B), tol: 1, hint: 'Chargeable weight before and after. It is never below the real weight.', steps: [`Before: max(${w}, ${fmt(a / 6, 2)}) = ${fmt(A, 2)} kg`, `After: max(${w}, ${fmt(b / 6, 2)}) = ${fmt(B, 2)} kg`, `$${n} \\cdot ${plain(p, 1)} \\cdot ${plain(A - B, 3)} = ${fmt(n * p * (A - B))}$`] }; } },
    { s: 'What fills the container first?', make: r => { const d = r.int(50, 900), V = r.pick([33, 67, 76]), T = r.pick([22, 26, 28]), t = Math.min(T, V * d / 1000); return { q: `A container holds ${V} m³ and ${T} tons. Your goods have ${d} kg per m³. How many tons can you load?`, num: t, tol: .05, hint: 'Full by space, or full by weight?', steps: [`Full by space: $${V} \\cdot ${plain(d / 1000, 3)} = ${fmt(V * d / 1000, 1)}$ t`, `Limit: ${T} t. So ${fmt(t, 1)} t`] }; } },
    { s: 'Full in both ways', make: r => { const a = r.int(6, 25) / 100, b = r.int(8, 25) / 10, y = r.int(4, 25), V = r.int(50, 76), x = V - y, T = a * x + b * y; return { q: `A container holds ${V} m³ and ${fmt(T, 2)} tons. Light goods have ${fmt(a, 2)} t per m³, heavy goods ${fmt(b, 1)}. How many m³ of heavy goods make it full in both ways?`, num: y, tol: .05, hint: 'Two equations: space and weight.', steps: [`$x + y = ${V}$ and $${plain(a, 2)}x + ${plain(b, 1)}y = ${plain(T, 2)}$`, `$y = \\frac{${plain(T, 2)} - ${plain(a, 2)} \\cdot ${V}}{${plain(b, 1)} - ${plain(a, 2)}} = ${y}$`] }; } },
    /* Part 3: 9-12 */
    { s: 'Read the exponent', make: r => { const b = r.int(35, 90) / 100, k = r.pick([2, 3, 4, 5, 10]), j = r.int(0, 1); return { q: `freight $= A \\cdot w^{${plain(b, 2)}}$. The weight becomes ${k} times as large. ${j ? 'How many percent cheaper does one kg become?' : 'How many times as large does the freight become?'}`, num: j ? 100 * (1 - k ** (b - 1)) : k ** b, tol: j ? .1 : .01, hint: j ? `The price per kg is multiplied by ${k} to the power of β − 1.` : `${k} to the power of β`, steps: [j ? `$${k}^{${plain(b - 1, 2)}} = ${fmt(k ** (b - 1), 3)}$, so ${fmt(100 * (1 - k ** (b - 1)), 1)}% cheaper` : `$${k}^{${plain(b, 2)}} = ${fmt(k ** b, 2)}$`] }; } },
    { s: 'The slope from two bills', make: r => { const b = r.int(30, 95) / 100, w = r.int(1, 9) * 100, k = r.int(2, 9), f = r.int(5, 40) * 100, g = Math.round(f * k ** b); return { q: `Two typical bills: ${fmt(w)} kg for ${fmt(f)} dollars, ${fmt(w * k)} kg for ${fmt(g)}. Which $\\beta$ fits both?`, num: Math.log(g / f) / Math.log(k), tol: .005, hint: 'Difference of the logarithms of the freight, divided by the difference of the logarithms of the weight.', steps: [`$\\frac{\\ln(${g} / ${f})}{\\ln ${k}} = \\frac{${fmt(Math.log(g / f), 3)}}{${fmt(Math.log(k), 3)}} = ${fmt(Math.log(g / f) / Math.log(k), 2)}$`] }; } },
    { s: 'A bill on the line', make: r => { const A = r.int(80, 320), b = r.int(40, 75) / 100, w = r.pick([50, 100, 250, 500, 1000, 2500, 5000]), j = r.int(0, 1), v = A * w ** (j ? b - 1 : b); return { q: `The line is $${A} \\cdot w^{${plain(b, 2)}}$. What ${j ? 'does one kg cost in a shipment of' : 'is the freight for'} ${fmt(w)} kg?`, num: v, tol: Math.max(.01, v * .003), hint: j ? 'Freight divided by the kg.' : 'Power first, then multiply.', steps: [`Freight: $${A} \\cdot ${w}^{${plain(b, 2)}} = ${fmt(A * w ** b, 1).replace(/,/g, '{,}')}$`, j ? `Per kg: ${fmt(v, 2)}` : ''].filter(Boolean) }; } },
    { s: 'Is this bill strange?', make: r => { const L = r.int(5, 90) * 100, s = r.int(50, 90) / 100, k = r.int(-15, 25) / 10, B = Math.round(L * Math.exp(k * s)); return { q: `The line says ${fmt(L)} dollars, and the errors have the standard deviation ${fmt(s, 2)} (in logarithms). The bill is ${fmt(B)}. How many standard deviations is it above the line? (Negative: below.)`, num: Math.log(B / L) / s, tol: .02, hint: 'Take the logarithm of bill divided by line.', steps: [`$\\ln(${B} / ${L}) = ${fmt(Math.log(B / L), 3)}$`, `$/ ${plain(s, 2)} = ${fmt(Math.log(B / L) / s, 2)}$`] }; } },
    /* Part 4: 13-16 */
    { s: 'What did the phone call save?', make: r => { const b = r.pick([.5, .6, .7]), A = r.int(8, 20) * 10, w = [r.int(1, 9) * 100, r.int(1, 9) * 100], a = A * w[0] ** b + A * w[1] ** b, c = A * (w[0] + w[1]) ** b; return { q: `freight $= ${A} \\cdot w^{${plain(b, 1)}}$. Two shipments of ${w[0]} and ${w[1]} kg could travel as one. How many dollars does this save?`, num: a - c, tol: Math.max(1, a * .002), hint: 'Two bills minus one bill.', steps: [`Separately: ${fmt(a)}`, `Together: $${A} \\cdot ${w[0] + w[1]}^{${plain(b, 1)}} = ${fmt(c)}$`, `Saved: ${fmt(a - c)}`] }; } },
    { s: 'The best size', make: r => { const D = r.int(5, 60) * 10, A = r.int(8, 30) * 10, b = r.pick([0, .4, .5, .6]), h = r.int(5, 60) / 100, v = best(D, A, b, h); return { q: `You need ${D} kg a week. A shipment costs $${A}${b ? ` \\cdot Q^{${plain(b, 1)}}` : ''}$, a kg costs ${fmt(h, 2)} per week of waiting (at both ends together $hQ$). What is the best $Q$?`, num: v, tol: v * .005, hint: '$Q^* = \\left(\\frac{(1 - \\beta)DA}{h}\\right)^{1/(2 - \\beta)}$', steps: [`$\\frac{${plain(1 - b, 1)} \\cdot ${D} \\cdot ${A}}{${plain(h, 2)}} = ${fmt((1 - b) * D * A / h).replace(/,/g, '{,}')}$`, `To the power of $1 / ${plain(2 - b, 1)}$: ${fmt(v)} kg`] }; } },
    { s: 'The cost of a week', make: r => { const D = r.int(5, 40) * 10, A = r.int(8, 25) * 10, b = r.pick([.5, .6]), h = r.int(10, 50) / 100, Q = r.int(2, 30) * 100, v = D / Q * A * Q ** b + h * Q; return { q: `${D} kg a week, freight $${A} \\cdot Q^{${plain(b, 1)}}$, waiting ${fmt(h, 2)} per kg and week, shipments of ${fmt(Q)} kg. What do freight and waiting cost per week?`, num: v, tol: Math.max(.5, v * .003), hint: 'Shipments per week times one freight bill, plus $hQ$.', steps: [`One bill: ${fmt(A * Q ** b)}`, `Per week: $${plain(D / Q, 4)} \\cdot ${plain(A * Q ** b)} = ${fmt(D / Q * A * Q ** b)}$`, `Waiting: ${fmt(h * Q)}. Together ${fmt(v)}`] }; } },
    { s: 'How often does the truck leave?', make: r => { const C = r.int(6, 15), d = r.int(10, 80) / 10, k = r.int(1, 5); return { q: `Customers order ${fmt(d, 1)} tons a day. The truck carries ${C} tons and leaves every ${k === 1 ? 'day' : k + ' days'}. How full is it on average (in %)? (More than 100: it is too small.)`, num: 100 * d * k / C, tol: .5, hint: 'What collects between two trips?', steps: [`$${plain(d, 1)} \\cdot ${k} = ${fmt(d * k, 1)}$ t`, `$/ ${C} = ${fmt(100 * d * k / C)}\\%$`] }; } },
    /* Part 5: 17-21 */
    { s: 'The swimming warehouse', make: r => { const D = r.int(3, 60) * 100, L = r.int(2, 9), v = r.int(4, 80), i = r.pick([10, 15, 20, 25, 30]), k = r.int(0, 1); return { q: `${fmt(D)} kg leave every week, the way takes ${L} weeks, and a kg is worth ${v} dollars. ${k ? `Money and risk cost ${i}% a year. What does the stock on the way cost per year (thousand dollars)?` : 'How much money is on the way at any moment (thousand dollars)?'}`, num: D * L * v / 1000 * (k ? i / 100 : 1), tol: .5, hint: 'Little’s law for the kg on the way.', steps: [`$${D} \\cdot ${L} = ${fmt(D * L).replace(/,/g, '{,}')}$ kg, worth ${fmt(D * L * v / 1000)} thousand`, k ? `$\\cdot ${plain(i / 100, 2)} = ${fmt(D * L * v / 1000 * i / 100, 1)}$ thousand` : ''].filter(Boolean) }; } },
    { s: 'How valuable must it be?', make: r => { const d = r.int(10, 80) / 10, w = r.int(2, 8), i = r.pick([13, 20, 26, 52]), l = r.int(0, 1) ? r.int(1, 6) / 2 : 0, rate = i / 5200 + l / 100; return { q: `The airplane costs ${fmt(d, 1)} dollars per kg more and saves ${w} weeks. Money costs ${i}% a year${l ? `, and the product loses ${fmt(l, 1)}% of its value every week` : ''}. From which value per kg on is it cheaper to fly?`, num: d / (w * rate), tol: .5, hint: 'Saved per dollar of value: weeks times loss per week.', steps: [`Per week: ${fmt(100 * rate, 2)}% of the value`, `$\\frac{${plain(d, 1)}}{${w} \\cdot ${plain(rate, 4)}} = ${fmt(d / (w * rate), 1)}$ dollars per kg`] }; } },
    { s: 'The price of a day', make: r => { const v = r.int(5, 90), d = r.int(5, 40), t = r.int(6, 21) / 10; return { q: `Importers behave as if a day on the way cost ${fmt(t, 1)}% of the value. A kg is worth ${v} dollars. What are ${d} days worth to them, in dollars per kg?`, num: v * d * t / 100, tol: .01, hint: 'Value times days times share.', steps: [`$${v} \\cdot ${d} \\cdot ${plain(t / 100, 3)} = ${fmt(v * d * t / 100, 2)}$`] }; } },
    { s: 'All costs of a way', make: r => { const f = r.int(2, 60) / 10, v = r.int(10, 90), L = r.int(1, 8), l = r.int(0, 8) / 2, h = v * .26 / 52, x = f + h * L + v * l / 100 * L; return { q: `Freight ${fmt(f, 1)} dollars per kg, ${L} week${L > 1 ? 's' : ''}, value ${v} dollars per kg. Money costs 26% a year, the product loses ${fmt(l, 1)}% a week. What does one kg cost on this way (without safety stock)?`, num: x, tol: .01, hint: '26% a year are 0.5% a week.', steps: [`Money: $${v} \\cdot 0.005 \\cdot ${L} = ${fmt(h * L, 2)}$`, `Loss: $${v} \\cdot ${plain(l / 100, 3)} \\cdot ${L} = ${fmt(v * l / 100 * L, 2)}$`, `Together ${fmt(x, 2)}`] }; } },
    { s: 'The better of two ways', make: r => { const v = r.int(10, 80), l = r.int(1, 8) / 2, A = [r.int(2, 10) / 10, r.int(5, 8)], B = [r.int(20, 60) / 10, r.int(1, 3)], c = x => x[0] + v * l / 100 * x[1]; return { q: `A kg is worth ${v} dollars and loses ${fmt(l, 1)}% a week (all costs of time together). Way 1: ${fmt(A[0], 1)} dollars, ${A[1]} weeks. Way 2: ${fmt(B[0], 1)} dollars, ${B[1]} week${B[1] > 1 ? 's' : ''}. How much does the better way save per kg against the other one?`, num: Math.abs(c(A) - c(B)), tol: .01, hint: 'Freight plus loss, for each way.', steps: [`Way 1: ${fmt(c(A), 2)}, way 2: ${fmt(c(B), 2)}`, `Difference ${fmt(Math.abs(c(A) - c(B)), 2)}`] }; } },
    /* Part 6: 22-25 */
    { s: 'Two prices from one trip', make: r => { for (;;) { const a = r.int(8, 20) * 10, b = r.int(3, 18) * 10, c = r.int(5, 30) * 2; if (b > a) continue; const o = (a + b - 2 * c) / 2; if (o <= 0 || a - 2 * c <= 0) continue; const ok = o <= b, pn = ok ? (a - o) / 2 : c, ps = ok ? (b - o) / 2 : 0, k = r.int(0, 1); return { q: `To the north customers order $${a} - 2p_N$ trucks, to the south $${b} - 2p_S$. A round trip costs ${c}, and $p_N + p_S = ${c}$. What is the price to the ${k ? 'south' : 'north'}?`, num: k ? ps : pn, tol: .01, hint: 'First assume that all trucks are full in both directions. If a price becomes negative, it is 0.', steps: [`Both full: $q = \\frac{${a} + ${b} - 2 \\cdot ${c}}{2} = ${fmt(o, 1)}$, $p_S = ${fmt((b - o) / 2, 1)}$`, ok ? `$p_N = ${fmt(pn, 1)}$, $p_S = ${fmt(ps, 1)}$` : `Negative, so $p_S = 0$ and $p_N = ${c}$`] }; } } },
    { s: 'How many come back empty?', make: r => { for (;;) { const a = r.int(10, 20) * 10, b = r.int(2, 8) * 10, c = r.int(5, 20) * 2; if ((a + b - 2 * c) / 2 <= b) continue; return { q: `North: $${a} - 2p_N$ trucks, south: $${b} - 2p_S$. The round trip costs ${c}, and the way back has the price 0. How many trucks a week drive home empty?`, num: a - 2 * c - b, tol: .01, hint: 'With the price 0, the north pays the whole trip.', steps: [`North: $${a} - 2 \\cdot ${c} = ${a - 2 * c}$ trucks`, `South at the price 0: ${b}`, `Empty: ${a - 2 * c - b}`] }; } } },
    { s: 'Take the cheap load?', make: r => { const f = r.int(10, 60) * 100, d = r.int(0, 30) * 10, c = r.int(5, 12), l = r.int(3, 15) * 100; return { q: `A truck drives home empty. You could load goods for ${fmt(f)} thousand VND. The way becomes ${d} km longer (${c} thousand per km), and loading costs ${fmt(l)}. How much does the carrier win? (Negative: he loses.)`, num: f - d * c - l, tol: .5, hint: 'Count only what is new.', steps: [`$${f} - ${d} \\cdot ${c} - ${l} = ${fmt(f - d * c - l)}$`] }; } },
    { s: 'Containers full of air', make: r => { const a = r.int(100, 260) / 10, b = Math.round(a * r.int(20, 80) / 10) / 10; return { q: `${fmt(a, 1)} million containers go east with goods, ${fmt(b, 1)} million come back with goods. All boxes must come back. Which share of the boxes on the way back is empty (in %)?`, num: 100 * (a - b) / a, tol: .1, hint: 'As many must go back as came.', steps: [`Empty: ${fmt(a - b, 1)} million`, `$/ ${plain(a, 1)} = ${fmt(100 * (a - b) / a, 1)}\\%$`] }; } },
    /* Part 7: 26-31 */
    { s: 'Base and peak', make: r => { const D = r.int(5, 30) * 100, b = r.int(60, 95), s = r.int(10, 40) / 10, a = s + r.int(20, 80) / 10; return { q: `${fmt(D)} boxes a week. ${b}% go by ship for ${fmt(s, 1)}, the rest by air for ${fmt(a, 1)}. What is the freight per week?`, num: D * (b / 100 * s + (1 - b / 100) * a), tol: .5, hint: 'Two parts.', steps: [`Ship: ${fmt(D * b / 100 * s)}`, `Air: ${fmt(D * (1 - b / 100) * a)}`, `Together ${fmt(D * (b / 100 * s + (1 - b / 100) * a))}`] }; } },
    { s: 'How much must fly this week?', make: r => { const S = r.int(10, 25) * 100, k = r.int(-5, 20) * 50, b = r.int(5, 12) * 100; return { q: `The target is ${fmt(S)} boxes. In stock are ${fmt(k)}${k < 0 ? ' (customers are waiting)' : ''}, and ${fmt(b)} arrive by ship this week. How many must come by air?`, num: Math.max(0, S - k - b), tol: .5, hint: 'What is missing up to the target, never below 0.', steps: [`$${S} - ${k < 0 ? `(${k})` : k} - ${b} = ${fmt(S - k - b)}$${S - k - b < 0 ? ', so 0' : ''}`] }; } },
    { s: 'The gases of a shipment', make: r => { const m = r.pick([['by ship', 53], ['by truck', 128], ['by airplane', 750]]), t = r.int(1, 40), d = m[1] === 128 ? r.int(2, 25) * 100 : r.int(10, 190) * 100; return { q: `${t} ton${t > 1 ? 's' : ''} go ${fmt(d)} km ${m[0]} (${m[1]} g of CO₂ per ton and km). How many tons of CO₂ is this?`, num: t * d * m[1] / 1e6, tol: Math.max(.005, t * d * m[1] / 1e6 * .003), hint: 'Tons times km times grams, then a million grams are a ton.', steps: [`$${t} \\cdot ${d} \\cdot ${m[1]} = ${fmt(t * d * m[1]).replace(/,/g, '{,}')}$ g`, `= ${fmt(t * d * m[1] / 1e6, 2)} t`] }; } },
    { s: 'The average of a mixture', make: r => { const a = r.int(5, 40), s = r.int(5, 12) / 10, k = r.int(6, 10), j = r.int(0, 1), f = a / 100 * s * k, w = (1 - a / 100) * s; return { q: `The ship causes ${fmt(s, 1)} kg of CO₂ per kg of goods, the airplane ${k} times as much. ${a}% of the goods fly. ${j ? 'Which share of all CO₂ (in %) comes from the airplane?' : 'How many kg of CO₂ does an average kg of goods cause?'}`, num: j ? 100 * f / (f + w) : f + w, tol: j ? .2 : .01, hint: 'Weight both with their shares.', steps: [`Air: $${plain(a / 100, 2)} \\cdot ${plain(s * k, 1)} = ${fmt(f, 3)}$, ship: $${plain(1 - a / 100, 2)} \\cdot ${plain(s, 1)} = ${fmt(w, 3)}$`, j ? `Share: ${fmt(100 * f / (f + w), 1)}%` : `Together ${fmt(f + w, 2)}`] }; } },
    { s: 'The price of the gases', make: r => { const p = r.int(3, 20) * 10, a = r.int(50, 90) / 10, s = r.int(5, 15) / 10, d = r.int(20, 60) / 10; return { q: `The airplane causes ${fmt(a, 1)} kg of CO₂ per kg of goods, the ship ${fmt(s, 1)}. The freight by air is ${fmt(d, 1)} dollars higher. A ton of CO₂ costs ${p} dollars. How much more expensive is the airplane now, per kg?`, num: d + (a - s) * p / 1000, tol: .005, hint: 'Kilograms of CO₂, but a price per ton.', steps: [`$(${plain(a, 1)} - ${plain(s, 1)}) \\cdot ${p} / 1000 = ${fmt((a - s) * p / 1000, 3)}$`, `Plus ${fmt(d, 1)}: ${fmt(d + (a - s) * p / 1000, 2)}`] }; } },
    { s: 'What is the fast way worth?', make: r => { const Q = r.int(5, 40) * 100, x = r.int(10, 40), d = r.int(15, 50) / 10, v = r.int(10, 60); return { q: `You send ${fmt(Q)} kg a week, worth ${v} dollars per kg. ${x}% of it should travel the fast way, which costs ${fmt(d, 1)} dollars per kg more. How many percent of the value of all goods is this?`, num: 100 * x / 100 * d / v, tol: .02, hint: 'Extra cost divided by value. The kg cancel.', steps: [`Extra: $${Q} \\cdot ${plain(x / 100, 2)} \\cdot ${plain(d, 1)} = ${fmt(Q * x / 100 * d)}$`, `Value: ${fmt(Q * v)}`, `${fmt(x * d / v, 2)}%`] }; } }],
  quiz: [
    { q: 'A trip costs 24 million and the truck carries 15 tons. Today only 6 tons are on it. What does a ton cost, in million VND?', num: 4, tol: .01, hint: 'The trip costs the same.', why: '24 / 6 = 4, and not 1.6' },
    { q: 'Why can a bill for 500 kg be lower than a bill for 450?', opts: [['From 500 kg on, a lower price holds for all kg', 'So you pay for 500 although you have 450.'], ['The carrier made a mistake', 'This is a normal tariff.'], ['Heavy goods are easier to carry', 'The reason is the price step.']] },
    { q: '3 m³ of toys weigh 200 kg. For how many kg do you pay by airplane? (1 m³ counts as 167 kg)', num: 501, tol: 1.5, hint: '3 · 167', why: '501 kg of volume against 200 kg on the scale' },
    { q: 'Which goods are a good partner for sofas in a container?', opts: [['Tiles, because they are heavy and small', 'So the space and the weight are both used.'], ['Lampshades, because they are light too', 'Then the space is full, and 18 tons stay unused.'], ['More sofas', 'The container is full of air.']] },
    { q: 'In the real bills by air, $\\beta$ is 0.61. What does it mean?', opts: [['Twice the weight costs about 1.5 times as much', '$2^{0.61} = 1.53$'], ['A kg costs 0.61 dollars', 'This is no price. It is an exponent.'], ['61% of the freight depends on the weight', 'It sounds similar, but it is something else.']] },
    { q: 'freight = 100 · w^0.5. What does a shipment of 400 kg cost?', num: 2000, tol: 1, hint: 'The root of 400 is 20.', why: '100 · 20' },
    { q: 'What happens to the best shipment size if the goods become more valuable?', opts: [['It becomes smaller', 'Waiting costs more.'], ['It becomes larger', 'Then even more money would wait.'], ['It stays the same', 'The $h$ stands in the formula.']] },
    { q: 'The ship needs 6 weeks, and 500 kg leave every week. How many kg are on the water?', num: 3000, tol: .5, hint: 'Little’s law', why: '500 · 6' },
    { q: 'Why do shirts fly, although the interest for six weeks is only 3% of their value?', opts: [['Fashion loses much more value in six weeks than the interest', 'The market gives time another price than the bank.'], ['The airplane is cheaper than the ship', 'It costs more than ten times as much.'], ['The companies do not know the interest rate', 'They know it. But it is the smaller part.']] },
    { q: 'What decides the price of the way back?', opts: [['How many customers want to send something in this direction', 'The kilometers are the same in both directions.'], ['The distance', 'Then both prices would be equal.'], ['The weight of the empty truck', 'It is part of the cost of the round trip.']] },
    { q: 'A round trip costs 40. The way back has the price 6, and the carriers earn exactly their cost. What does the way there cost?', num: 34, tol: .01, hint: 'Both prices together pay the trip.', why: '40 − 6' },
    { q: 'What does "tailored base-surge" mean?', opts: [['The certain part of the demand travels slowly and cheaply, only the peaks fast', 'Both ways do what they are good at.'], ['Half by ship, half by airplane', 'The best share depends on the demand. In our example it was 85 to 15.'], ['First by ship, and later everything by airplane', 'Both run at the same time.']] },
    { q: 'You want to lower the CO₂ of your transport. 20% of the goods fly, the rest goes by ship. Where do you begin?', opts: [['With the 20% that fly', 'Per kg they cause about eight times as much, together two thirds of all.'], ['With the ships, because they carry more', 'More goods, but much less gas per kg.'], ['With the boxes', 'Good, but smaller.']] }],
  handoff: ['s19', 'Now the truck is full, the price is fair, and it stops in front of a hall. Behind the gate, a different world begins. A person will walk 15 km today and lift 1,200 boxes, and most of this way is empty. S19 asks where each product should lie, and which way through the hall is the shortest.'],
  figs: {
    truck(b) { figure(b, 'The same trip, more or less goods', 'Ho Chi Minh City to Hanoi, or another distance. What does one kg cost?'); let t = 5, km = 1700, e = 0; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 270, w => { const f = frame(w, 270, [0, 15.5, [0, 3, 6, 9, 12, 15], 'tons on the truck'], [0, 16, [0, 4, 8, 12, 16], 'thousand VND per kg'], 40), c = trip(km, e) / 1000, P = Array.from({ length: 141 }, (_, i) => 1 + i / 10).filter(x => c / x <= 16); return f.grid + `<path d="M${P.map(x => f.X(x) + ' ' + f.Y(c / x)).join('L')}" fill="none" stroke="var(--teal)" stroke-width="3"/><circle data-k="p" cx="${f.X(t)}" cy="${f.Y(Math.min(16, c / t))}" r="8" fill="var(--hot)"/>`; }, 'A curve that falls quickly and becomes flat'), go = () => { draw(); const c = trip(km, e); say.innerHTML = `The trip costs <b>${fmt(c)}</b> thousand VND, with 1 ton or with 15. With ${t} ton${t > 1 ? 's' : ''}: <b>${fmt(c / t / 1000, 2)} per kg</b>. Full: ${fmt(c / 15000, 2)}.`; }; b.append(say); controls(b, range('Tons on the truck', { min: 1, max: 15, value: t }, v => { t = v; go(); }), range('Distance, km', { min: 100, max: 2500, step: 100, value: km, show: v => fmt(v) }, v => { km = v; go(); }), seg('Way back', [['0', 'Somebody else pays'], ['1', 'Empty, you pay']], '0', v => { e = +v; go(); })); go(); },
    box(b) { figure(b, 'Fill the container', '68 m³ and 26 tons. How many m³ of tiles do you put between the sofas?'); let t = 4; const host = el('<div></div>'), say = el('<p class="say" role="status"></p>'), go = () => { const s = Math.min(68 - t, (26 - TILE * t) / SOFA), sp = s + t, kg = SOFA * s + TILE * t, inc = 55 * (s + TILE * t), bar = (n, a, c, max, u) => `<div style="display:grid;grid-template-columns:62px 1fr 84px;gap:10px;align-items:center;margin:10px 0;font-size:15px"><span>${n}</span><span style="display:flex;height:28px;border-radius:8px;overflow:hidden;background:var(--line)"><u style="width:${a / max * 100}%;background:var(--teal)"></u><u style="width:${c / max * 100}%;background:var(--navy)"></u></span><b>${fmt((a + c) / max * 100)}% full</b></div>`; host.innerHTML = bar('Space', s, t, 68) + bar('Weight', SOFA * s, TILE * t, 26); say.innerHTML = `Sofas ${fmt(s, 1)} m³, tiles ${fmt(t, 1)} m³. Income ${fmt(inc)}, profit <b>${fmt(inc - 1900)} dollars</b>. ${Math.abs(sp - 68) < .5 && Math.abs(kg - 26) < .5 ? '<b>Full in both ways. This is the best.</b>' : sp > 67.9 ? 'There is still room for weight.' : 'Too heavy for more. Empty space is left.'}`; }; b.append(host, legend([['Sofas', 'var(--teal)'], ['Tiles', 'var(--navy)']]), say); controls(b, range('Tiles, m³', { min: 0, max: 20.8, step: .2, value: t, show: v => fmt(v, 1) }, v => { t = v; go(); })); go(); },
    bills(b) { figure(b, 'Each point is a delivery', 'Both axes in steps of factor 10. The line is the regression of the next section.'); let m = 0, on = true; const N = ['Airplane', 'Truck', 'Ship'], C = ['teal', 'navy', 'hot'], say = el('<p class="say" role="status"></p>'), lg = Math.log10, draw = plot(b, 340, w => { const f = frame(w, 340, [0, 5.3, [0, 1, 2, 3, 4, 5], 'kg', v => fmt(10 ** v)], [1, 5.6, [1, 2, 3, 4, 5], 'dollars', v => fmt(10 ** v)], 60), P = Bills.filter(x => x[0] === m && x[4] >= 10), step = Math.max(1, Math.ceil(P.length / 1100)), L = LINE[m], y = x => lg(L.A) + L.b * x; let d = ''; P.forEach((x, i) => { if (i % step === 0) { const X = f.X(lg(x[3])), Y = f.Y(lg(x[4])); d += `M${X.toFixed(1)} ${Y.toFixed(1)}h.01`; } }); return f.grid + `<path d="${d}" stroke="var(--${C[m]})" stroke-width="4.500" stroke-linecap="round" opacity=".38"/>` + (on ? `<path d="M${f.X(1.48)} ${f.Y(y(1.48))}L${f.X(5)} ${f.Y(y(5))}" stroke="var(--ink)" stroke-width="2.500"/>` : ''); }, 'A long cloud that rises from the bottom left to the top right', true), go = () => { draw(); const L = LINE[m]; say.innerHTML = `${N[m]}: ${fmt(Bills.filter(x => x[0] === m).length)} deliveries. On the line, 100 kg cost ${fmt(L.A * 100 ** L.b)} dollars (${fmt(L.A * 100 ** (L.b - 1), 2)} per kg), 10,000 kg cost ${fmt(L.A * 10000 ** L.b)} (<b>${fmt(L.A * 10000 ** (L.b - 1), 2)}</b> per kg).`; }; b.append(say); controls(b, seg('Way', N.map((n, i) => [String(i), n]), '0', v => { m = +v; go(); })); go(); },
    size(b) { figure(b, 'How long do you wait?', 'Cost per week for 150 kg of medicine a week. The marked point is the best size.'); let be = 61, v = 72; const say = el('<p class="say" role="status"></p>'), A_ = () => AIR.A * Math.pow(500, AIR.b - be / 100), draw = plot(b, 280, w => { const A = A_(), h = v * .25 / 52, X1 = 4000, f = frame(w, 280, [0, X1, [0, 1000, 2000, 3000, 4000], 'kg in one shipment'], [0, 4000, [0, 1000, 2000, 3000, 4000], 'dollars a week'], 46), Q = Array.from({ length: 100 }, (_, i) => 40 + i * 40), c = q => week(q, 150, A, be / 100, h), p = (g, col, wd) => `<path d="M${Q.filter(q => g(q) <= 4000).map(q => f.X(q) + ' ' + f.Y(g(q))).join('L')}" fill="none" stroke="var(--${col})" stroke-width="${wd}"/>`, q0 = best(150, A, be / 100, h); return f.grid + p(q => 150 * A * Math.pow(q, be / 100 - 1), 'navy', 2) + p(q => h * q, 'soft', 2) + p(c, 'teal', 3.5) + (q0 <= X1 ? `<circle data-k="q" cx="${f.X(q0)}" cy="${f.Y(c(q0))}" r="8" fill="var(--hot)"/>` : ''); }, 'A falling curve, a rising line and their sum with a flat bottom'), go = () => { draw(); const A = A_(), h = v * .25 / 52, q0 = best(150, A, be / 100, h); say.innerHTML = `Best size: <b>${fmt(q0)} kg</b>, every ${fmt(q0 / 150, 1)} weeks, ${fmt(week(q0, 150, A, be / 100, h))} dollars a week. ${be === 0 ? 'Every shipment costs the same: this is the EOQ.' : be > 90 ? 'Nearly no reason to wait.' : ''}`; }; b.append(legend([['Freight', 'var(--navy)'], ['Waiting', 'var(--soft)'], ['Both', 'var(--teal)']]), say); controls(b, range('β of the tariff', { min: 0, max: 95, value: be, show: x => fmt(x / 100, 2) }, x => { be = x; go(); }), range('Dollars per kg', { min: 5, max: 300, step: 1, value: v }, x => { v = x; go(); })); go(); },
    map(b) { figure(b, 'Which way wins?', 'Each field: the cheapest way for a kg of this value (to the right) that loses this share per week (upwards).'); let i = 3, j = 0; const VAL = [2, 5, 10, 25, 40, 60, 100, 150, 250, 400], LOS = [0, .5, 1, 1.5, 2, 3, 4, 6], C = ['teal', 'navy', 'blue', 'hot'], win = (v, l) => WAY.reduce((a, x, k) => whole(full(x, v, l)) < whole(full(WAY[a], v, l)) ? k : a, 0), G = LOS.map(l => VAL.map(v => win(v, l))), say = el('<p class="say" role="status"></p>'), draw = plot(b, 320, w => { const L = 44, cw = (w - L - 6) / VAL.length, ch = 256 / LOS.length; return LOS.map((l, y) => VAL.map((v, x) => `<rect x="${L + x * cw + 1}" y="${8 + (LOS.length - 1 - y) * ch + 1}" width="${cw - 2}" height="${ch - 2}" rx="5" fill="var(--${C[G[y][x]]})" opacity=".72"/>`).join('') + `<text x="${L - 6}" y="${8 + (LOS.length - 1 - y) * ch + ch / 2 + 4}" text-anchor="end" font-size="12.500" style="fill:var(--soft)">${fmt(l, l % 1 ? 1 : 0)}%</text>`).join('') + VAL.map((v, x) => `<text x="${L + x * cw + cw / 2}" y="281" text-anchor="middle" font-size="12.500" style="fill:var(--soft)">${v}</text>`).join('') + `<text x="${w - 6}" y="304" text-anchor="end" font-size="13" style="fill:var(--soft)">dollars per kg</text><rect data-k="s" x="${L + i * cw}" y="${8 + (LOS.length - 1 - j) * ch}" width="${cw}" height="${ch}" rx="6" fill="none" stroke="var(--ink)" stroke-width="3"/>`; }, 'Ship at the bottom left, airplane at the top right, two other ways between', true), go = () => { draw(); const v = VAL[i], l = LOS[j], T = WAY.map(x => [x[0], whole(full(x, v, l))]).sort((a, c) => a[1] - c[1]); say.innerHTML = `${v} dollars per kg, ${fmt(l, l % 1 ? 1 : 0)}% a week: ${T.map(([n, c], k) => k ? `${n} ${fmt(c, 2)}` : `<b>${n} ${fmt(c, 2)}</b>`).join(', ')}.`; }; b.append(legend(WAY.map((x, k) => [x[0], `var(--${C[k]})`])), say); controls(b, range('Value, dollars per kg', { min: 0, max: VAL.length - 1, value: i, show: x => VAL[x] }, x => { i = x; go(); }), range('Loss per week', { min: 0, max: LOS.length - 1, value: j, show: x => fmt(LOS[x], LOS[x] % 1 ? 1 : 0) + '%' }, x => { j = x; go(); })); go(); },
    two(b) { figure(b, 'One trip, two prices', 'A round trip costs 46 million. How much does the south want to send?'); let S = 76; const host = el('<div></div>'), say = el('<p class="say" role="status"></p>'), go = () => { const x = two(S, 46), row = (n, p, q, c, arrow) => `<div style="margin:12px 0"><div style="display:flex;justify-content:space-between;font-size:15px;margin-bottom:5px"><span>${n}</span><span><b>${fmt(p, 1)} million</b>, ${fmt(q)} loads</span></div><div style="position:relative;height:30px;border-radius:8px;background:var(--line);overflow:hidden"><u style="position:absolute;inset:0 auto 0 0;width:${p / 46 * 100}%;background:var(--${c})"></u></div></div>`; host.innerHTML = row('Price to the north →', x.pn, x.n, 'navy') + row('← Price to the south', x.ps, x.s, 'teal') + '<p class="soft" style="font-size:14px;margin:2px 0 0">A full bar is the cost of the round trip, 46 million.</p>'; say.innerHTML = `${fmt(x.T, x.T % 1 ? 1 : 0)} round trips. ${x.T > x.s + 1e-9 ? `<b>${fmt(x.T - x.s)} trucks come home empty</b>, so the way back is worth nothing.` : `All trucks are full in both directions. ${fmt(x.pn, 1)} + ${fmt(x.ps, 1)} = 46.`} ${S === 120 ? 'Both directions want the same, so both pay the same.' : ''}`; }; b.append(host, say); controls(b, range('Demand of the south at the price 0', { min: 4, max: 120, step: 4, value: S }, v => { S = v; go(); })); go(); },
    base(b) { figure(b, 'How many boxes by ship?', 'Cost per week. The dashed lines: everything by ship, everything by air.'); let i = 5; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 270, w => { const f = frame(w, 270, [480, 1000, w > 480 ? [500, 600, 700, 800, 900, 1000] : [500, 700, 900], 'boxes a week by ship'], [6800, 8800, [7000, 7500, 8000, 8500], 'dollars a week'], 48), hl = (y, t, c) => `<path d="M${f.X(480)} ${f.Y(y)}H${f.X(1000)}" stroke="var(--${c})" stroke-width="2" stroke-dasharray="6 5"/><text x="${f.X(490)}" y="${f.Y(y) - 7}" font-size="13" style="fill:var(--ink)">${t}</text>`; return f.grid + hl(7803, 'all by ship 7,803', 'navy') + hl(8567, 'all by air 8,567', 'blue') + `<path d="M${MIX_.map(m => f.X(m[0]) + ' ' + f.Y(m[1])).join('L')}" fill="none" stroke="var(--teal)" stroke-width="3"/>` + MIX_.map(m => `<circle cx="${f.X(m[0])}" cy="${f.Y(m[1])}" r="4" fill="var(--teal)"/>`).join('') + `<circle data-k="p" cx="${f.X(MIX_[i][0])}" cy="${f.Y(MIX_[i][1])}" r="9" fill="var(--hot)"/>`; }, 'A curve with its lowest point at 850 boxes, below both dashed lines'), go = () => { draw(); const [x, c] = MIX_[i]; say.innerHTML = `${fmt(x)} by ship, about ${fmt(1000 - x)} by air: <b>${fmt(c)}</b> a week, ${c < 7803 ? `${pc(1 - c / 7803, 1)} less` : `${pc(c / 7803 - 1, 1)} more`} than everything by ship. ${x === 850 ? '<b>The best one.</b>' : x === 975 ? 'In weak weeks the shoes pile up.' : ''}`; }; b.append(say); controls(b, range('Boxes by ship', { min: 0, max: MIX_.length - 1, value: i, show: v => fmt(MIX_[v][0]) }, v => { i = v; go(); })); go(); } } }; }
