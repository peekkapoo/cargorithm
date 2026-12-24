/* S3: demand management. Data: the store of stage 0 (store.js, invented), 500 products and 4,322 customers of a British online shop (source `ret`),
   and orange juice at Dominick's in Chicago (source `dff`), both real (store-s3.js). */
{ const R = String.raw,
  { sum, mean, q: quant } = Stat,
  med = a => quant(a, .5),
  pc = (x, d = 0) => fmt(x * 100, d) + '%',
  num = (x, d = 0) => fmt(x, d).replace(/,/g, '').replace('−', '-'),
  small = (cols, rows) => `<div class="scroll mini-t"><table class="grid"><thead><tr>${cols.map((c, i) => `<th${i ? ' class="n"' : ''}>${c}</th>`).join('')}</tr></thead><tbody>${rows.map(x => `<tr>${x.map((v, i) => `<td${i ? ' class="n"' : ''}>${v}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,
  rowsT = (head, rows) => `<div class="scroll"><table><thead><tr>${head.map((h, i) => `<th${i ? ' class="n"' : ''}>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((v, i) => `<td${i ? ' class="n"' : ''}>${v}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,
  /* eggs: sales, demand and the days without a stock-out */
  EGG = Store.one('E01'), eS = mean(EGG.map(x => x.sold)), eA = mean(EGG.map(x => x.asked)), eO = EGG.filter(x => x.closing > 0), eF = mean(eO.map(x => x.sold)),
  HOUR = [[10, .1], [12, .25], [14, .4], [16, .55], [18, .8], [20, .95], [21, 1]],
  /* carts */
  BOM = { small: { frame: 1, wheel: 2, screw: 8 }, large: { frame: 1, wheel: 4, screw: 14 } },
  /* 500 products */
  PR = Real.products.map(p => { const s = p.weeks.filter(v => v), n = s.length, m = mean(s), cv2 = Stat.pvar(s) / m / m, M = mean(p.weeks); return { ...p, n, adi: 48 / n, cv2, M, cv: Stat.psd(p.weeks) / M, value: M * 48 * p.price }; }),
  kind = p => p.adi < 1.32 ? (p.cv2 < .49 ? 'smooth' : 'erratic') : p.cv2 < .49 ? 'intermittent' : 'lumpy',
  KIND = { smooth: ['Smooth', 'teal'], erratic: ['Erratic', 'navy'], intermittent: ['Intermittent', 'sky'], lumpy: ['Lumpy', 'hot'] },
  VAL = sum(PR.map(p => p.value)),
  G = Object.fromEntries(Object.keys(KIND).map(k => [k, PR.filter(p => kind(p) === k)])),
  ALLW = Array.from({ length: 48 }, (_, t) => sum(PR.map(p => p.weeks[t]))),
  cvAll = Stat.psd(ALLW) / mean(ALLW),
  EX = { smooth: 'Lunch Bag Red Retrospot', erratic: "Paper Chain Kit 50'S Christmas", intermittent: 'Lavender Scent Cake Candle', lumpy: 'Sombrero' },
  ex = k => PR.find(p => p.name.replace(/\s+/g, ' ').trim() === EX[k]),
  /* customers */
  CU = Real.customers, MAR = .3, prof = (a, b) => CU.map(c => MAR * c.value - a * c.orders - b * c.lines), FULL = prof(40, 2), CV = sum(CU.map(c => c.value)), CO = sum(CU.map(c => c.orders)), CL = sum(CU.map(c => c.lines)),
  LOSS = CU.filter((c, i) => FULL[i] < 0), lossSum = sum(FULL.filter(v => v < 0)), KEEP = sum(LOSS.map(c => MAR * c.value - 15 * c.orders - c.lines)),
  sortedP = [...FULL].sort((a, b) => b - a), top20 = sum(sortedP.slice(0, Math.round(CU.length / 5))) / sum(FULL), need = (40 + 2 * CL / CO) / MAR, W1 = CU[19], W2 = CU[25],
  pr1 = c => MAR * c.value - 40 * c.orders - 2 * c.lines,
  /* orange juice */
  WK = [...new Set(Real.juice.map(x => x.week))], J = (w, b = 5) => Real.juice.find(x => x.week === w && x.brand === b), ADS = WK.filter(w => J(w).ad), REST = WK.filter(w => !J(w).ad),
  B0 = med(REST.map(w => J(w).cartons)), P0 = med(REST.map(w => J(w).profit)), u0 = sum(REST.map(w => J(w).profit)) / sum(REST.map(w => J(w).cartons)), u = w => J(w).profit / J(w).cartons, mult = w => J(w).cartons / B0, needM = w => u0 / u(w),
  other = (w, k = 'cartons') => sum(Real.juice.filter(x => x.week === w && x.brand !== 5).map(x => x[k])), shelf = (w, k = 'profit') => other(w, k) + J(w)[k],
  TYP = Object.fromEntries([1, 2, 3, 4, 6, 7, 8, 9, 10, 11].map(b => [b, med(Real.juice.filter(x => x.brand === b && !x.ad).map(x => x.cartons))])), typ = sum(Object.values(TYP)),
  adShare = sum(ADS.map(w => J(w).cartons)) / sum(WK.map(w => J(w).cartons)), adAll = sum(Real.juice.filter(x => x.ad).map(x => x.cartons)) / sum(Real.juice.map(x => x.cartons)),
  BRAND = { 1: 'Tropicana Premium', 2: 'Tropicana Premium 96 oz', 3: "Florida's Natural", 4: 'Tropicana', 5: 'Minute Maid', 6: 'Minute Maid 96 oz', 7: 'Citrus Hill', 8: 'Tree Fresh', 9: 'Florida Gold', 10: "Dominick's", 11: "Dominick's 128 oz" },
  /* reserve: 20 past weeks of late urgent orders */
  LATE = [12, 25, 8, 31, 19, 22, 40, 15, 27, 18, 35, 21, 10, 24, 29, 17, 23, 33, 14, 26],
  HI = 30, LO = 13, share = y => LATE.filter(d => d > y).length / LATE.length,
  gain = (y, C = 60) => LO * (C - y) + HI * mean(LATE.map(d => Math.min(d, y))),
  bestY = Array.from({ length: 61 }, (_, y) => y).reduce((a, y) => gain(y) > gain(a) + 1e-9 ? y : a, 0);
Store.files['weekly.csv'] = 'code,week,units\n' + Real.products.flatMap(p => p.weeks.map((v, i) => v ? `${p.code},${i + 1},${v}` : '').filter(Boolean)).join('\n') + '\n';
Store.files['shop_customers.csv'] = 'value,orders,lines\n' + CU.map(c => `${c.value},${c.orders},${c.lines}`).join('\n') + '\n';
Store.files['juice.csv'] = 'week,brand,cartons,price,sales,profit,ad\n' + Real.juice.map(x => `${x.week},${x.brand},${x.cartons},${x.price},${x.sales},${x.profit},${x.ad}`).join('\n') + '\n';
Lessons.s3 = { code: 'S3', title: 'Demand management', cpim: 3, lead: 'Demand is not only something that happens to you. Part of it you never see, part of it you can calculate, and part of it you create yourself with a price and an advertisement. This lesson shows how to tell them apart, which customers and products deserve your time, and what to do when there is not enough for everyone.', strands: {},
  days: [['What did customers want?', ['hole', 'words', 'censor', 'calm', 'hours', 'drill1'], 65, 'You will see why sales data hide a part of the demand, and estimate what is hidden.'],
    ['Forecast it or calculate it?', ['cart', 'explode', 'lumpy', 'why', 'both', 'drill2'], 60, 'You will learn which demand you must never forecast, because you already know it.'],
    ['Five hundred products', ['rhythm', 'numbers', 'map', 'doubt', 'level', 'drill3'], 60, 'You will sort 500 real products by the way they sell, and decide where a planner should spend the day.'],
    ['Which customers bring profit?', ['big', 'serve', 'whale', 'trap', 'policy', 'drill4'], 65, 'You will calculate the profit of 4,322 real customers, and avoid an expensive wrong conclusion.'],
    ['The week of the advertisement', ['juice', 'base', 'needed', 'payer', 'drill5'], 60, 'You will measure five real promotions of one product, and derive how much extra a price cut must sell.'],
    ['Where did the extra cartons come from?', ['three', 'shelf', 'after', 'plan', 'drill6'], 60, 'You will look at the whole shelf and the weeks after, and plan the next promotion with the store.'],
    ['Not enough for everyone', ['short', 'cut', 'reserve', 'jobs', 'drill7'], 65, 'You will decide who gets the goods when there are too few, and how many to keep back for a customer who has not called yet.']],
  sections: [
  /* ================= Part 1: What did customers want? ================= */
  { id: 'hole', lens: 'sc', title: 'The planner who always orders too little', html: R`
<p>In our store from stage 0, the eggs are often gone in the afternoon. The planner looks into the computer, takes the average sales of the last four weeks, ${fmt(eS, 1)} boxes a day, and orders accordingly. The eggs are gone again. He is careful, his data are correct, and he is wrong every week.</p>
<p>In this store the clerk wrote down what customers <b>asked for</b>, also when the shelf was empty. So we know the truth: ${fmt(eA, 1)} boxes a day. The planner misses ${pc((eA - eS) / eA)} of the demand. And there is a trap in it: low sales lead to small orders, and small orders lead to low sales.</p>
<p>What happens to a customer who finds an empty shelf? A large study asked more than 71,000 consumers in 29 countries. {{cgr}} About 31% buy the product in another store, 26% take another brand, 19% take another size or type of the same brand, 15% come back later, and 9% do not buy at all.</p>
<div data-ask="0"></div>` },
  { id: 'words', lens: 'sc', title: 'Four numbers that people call "demand"', html: R`
<p>Ask four departments for the demand of last month, and you get four numbers. Each is correct, and each answers another question.</p>
<div class="scroll"><table class="terms"><tbody>
<tr><td>Demand</td><td>What customers wanted, at this price and this time, no matter whether you could deliver</td></tr>
<tr><td>Orders</td><td>What customers wrote down. Some give up before they order. Others order too much, because they expect to get less</td></tr>
<tr><td>Shipments</td><td>What left the warehouse. An order from March that left in April counts in April</td></tr>
<tr><td>Sales</td><td>What was paid. In a shop: the smaller one of demand and stock</td></tr></tbody></table></div>
<p>You should plan with demand. But the computer usually shows shipments or sales. In letters, with the demand $D$ and the stock $S$ of a day:</p>
$$\text{sales} = \min(D, S)$$
<p>You know this function from T1. When the shelf is empty, you know only that $D$ was <b>at least</b> $S$. Statisticians call such a value [[censored demand::A demand that you see only up to a limit. When the stock is gone, you know that the demand was at least as large as the stock]]. {{nah}}</p>
<p>All the work around it has a name, [[demand management::Balancing what customers want with what the supply chain can do: planning demand, informing others, influencing demand, and setting priorities]]. Croxton and her colleagues describe it as the process that balances the needs of the customers with the abilities of the supply chain. Better forecasts are only one part of it. The other part is to make demand less jumpy, and the company more flexible. {{crx}}</p>` },
  { id: 'censor', lens: 'data', title: 'Watch the information disappear', html: R`
<p>Here are the 28 days of eggs again. Suppose the shelf is filled up to the same level every morning. Move the level down, and watch what the computer still sees.</p>
<div data-fig="censor"></div>
<p>Two estimates look natural. The <b>first</b> takes the average of all sales. It is too low, because on every bad day a part is missing. The <b>second</b> seems smarter: leave out the days on which the shelf was empty, because only the other days show the full demand. Look at its result. It is too low as well.</p>
<div data-ask="1"></div>` },
  { id: 'calm', lens: 'math', title: 'Why the second idea fails', html: R`
<p>The days that remain are not normal days. They are the <b>calm</b> days, on which the stock was enough. You have thrown away exactly the days with high demand.</p>
<p><b>Proof.</b> Split all days into two groups: the calm days with $D < S$, and the others with $D \ge S$. Let $m_1$ be the average demand of the calm days, $m_2$ the average of the others, and $w$ the share of calm days. The true average is a weighted average, as in D2:</p>
$$m = w\, m_1 + (1 - w)\, m_2$$
<p>Every calm day is below $S$, so $m_1 < S$. Every other day is at least $S$, so $m_2 \ge S$. Therefore $m_1 < m_2$. A weighted average lies between its two parts, so $m_1 < m$, as soon as there is at least one day with an empty shelf. The estimate from calm days is always too low. It does not depend on the product or the distribution. ∎</p>
<p>Check it with all 8 products of the store.</p>
<div data-run="0"></div>
<p>This mistake has a wider form. Whenever the reason why a value is missing has to do with the value itself, the rest gives a wrong picture. Customers who leave do not answer your survey. Machines that broke down do not send data.</p>` },
  { id: 'hours', lens: 'sc', title: 'Use the time of the last sale', html: R`
<p>There is better information, and most shops have it: the <b>time</b> when the last piece was sold. Suppose the milk is gone at 16:00. On normal days, 55% of the milk is sold before 16:00. If today was like the other days, only faster, the 22 cartons were 55% of what customers wanted:</p>
$$\hat{D} = \frac{\text{sold}}{F(t)} = \frac{22}{0.55} = 40$$
<p>Here $F(t)$ is the share of the daily demand that has normally arrived by the time $t$. The hat on $\hat{D}$ means "estimated". You find $F$ from days on which the shelf was never empty:</p>
${rowsT(['Milk sold before', ...HOUR.map(h => h[0] + ':00')], [['Share of the day', ...HOUR.map(h => pc(h[1]))]])}
<p><b>What do we assume?</b> That a day with high demand has the same shape as a normal day. Often this is acceptable. On a holiday it is not, because people come in the morning.</p>
<p><b>And how exact is it?</b> In T1 you saw that small numbers below the line are dangerous. If the milk is gone at 10:00, you divide by 0.10. If the true share on this day was 0.13, the estimate is wrong by 30%. So the earlier the shelf is empty, the less you know. If it is empty in the morning again and again, do not calculate. Send more milk, and look at what happens.</p>
<div data-ask="2"></div>
<div data-essay="0"></div>` },
  { id: 'drill1', lens: 'math', title: 'Practice: hidden demand', html: R`<div data-drills="0-3"></div>` },
  /* ================= Part 2: Forecast it or calculate it? ================= */
  { id: 'cart', lens: 'sc', title: 'A factory for hand carts', html: R`
<p>A small factory makes two hand carts. The small one has 2 wheels, the large one has 4. A new planner looks at the wheel store. He sees how many wheels were taken in the last weeks: 0, 0, 0, 0, 400, 0, 0, 0, 0, 400. He tries to forecast this series. It is hard, and he asks you for a better method.</p>
<p>There is a better one. <b>Do not forecast wheels at all.</b> Nobody outside buys these wheels. They are needed because carts are built, and the factory has decided itself how many carts it builds, and when. The need for wheels is not an uncertain thing. It is a multiplication.</p>
<ul><li>[[independent demand::Demand that comes from outside, from customers. You must forecast it]] comes from the market: carts, milk, repairs. You must forecast it.</li><li>[[dependent demand::Demand that follows from another plan inside the company, such as wheels for carts. You calculate it]] follows from another plan: wheels, screws, boxes, labels. You calculate it.</li></ul>
<div class="key"><p>Forecast what customers want. Calculate everything that follows from it.</p></div>
<div data-ask="3"></div>` },
  { id: 'explode', lens: 'math', title: 'From carts to screws', html: R`
<p>The list of parts for a product is its [[bill of materials::The list of all parts of a product, with the quantity of each. Short: BOM]]. Let $q_{ij}$ be the number of parts $j$ in one product $i$, and $p_i$ the number of products to be built. Then the need for part $j$ is a sum over all products that use it:</p>
$$\text{need}_j = \sum_i p_i \, q_{ij}$$
<div data-fig="explode"></div>
<p>This step is called [[explosion::Calculating the need for all parts from the plan for the products]]. The same screw may sit in both carts, so the needs of all products must be added before anybody buys. If a wheel is itself made of a rim and a tire, you repeat the step one level deeper.</p>
<p><b>One detail costs money every day.</b> If 4% of the wheels are damaged while they are mounted, 100 good wheels need more than 100. Many people calculate $100 \times 1.04 = 104$. But 4% of these 104 also break, and $104 \times 0.96 = 99.8$ remain. The right way is to divide:</p>
$$x \,(1 - s) = \text{need} \quad\Longrightarrow\quad x = \frac{\text{need}}{1 - s} = \frac{100}{0.96} = 104.2$$
<p>So you need 105. With 4% the difference is small. With 20% it is 125 against 120.</p>
<div data-run="1"></div>` },
  { id: 'lumpy', lens: 'data', title: 'Calm customers, wild warehouse', html: R`
<p>Why did the series of the wheels look so wild? The customers are not to blame. They buy exactly 20 large carts a week, every week. But the factory builds 100 at a time, because changing the machine is expensive. So for four weeks no wheel is needed, and then 400.</p>
<div data-fig="lumpy"></div>
<p>The jumps are created <b>inside</b>, by the batch size. A planner who does not know this sees an average of 80 wheels a week with a huge spread. He orders a large safety stock against an uncertainty that does not exist.</p>` },
  { id: 'why', lens: 'math', title: 'How wild? Derive it', html: R`
<p>Let customers buy $d$ pieces per period, always the same number. Production makes $Q$ at once, every $n = Q/d$ periods. Seen from the part, the need is $Q$ once and 0 in the other $n - 1$ periods. Use the short form of the variance from T3, the mean of the squares minus the square of the mean:</p>
$$\text{mean} = \frac{Q}{n} = d \qquad \text{mean of squares} = \frac{Q^2}{n} = Q\,d$$
$$\text{Var} = Q\,d - d^2 = d\,(Q - d)$$
<p>Look at the result. If $Q = d$, the variance is 0: calm customers, calm warehouse. The larger the batch, the larger the variance, in proportion. Nothing in this formula comes from the market.</p>
<p><b>For the wheels:</b> $d = 80$, $Q = 400$. So $\text{Var} = 80 \times 320 = 25{,}600$, and the standard deviation is 160 wheels. The coefficient of variation is $160/80 = 2$. If you had seen only this number, you would have called the wheel "impossible to forecast". It is completely known.</p>
<p>The same happens between companies. A supermarket orders one full truck every two weeks, although people drink juice every day. The supplier sees a wild customer. It would be better if the supermarket told him its plan. The lesson S9 comes back to this.</p>
<div data-ask="4"></div>` },
  { id: 'both', lens: 'sc', title: 'When one part has both kinds of demand', html: R`
<p>Wheels also break. Customers order about 15 a week as spare parts. This demand <b>is</b> independent, and you must forecast it. So the wheel has two kinds of demand, and you treat each in its own way:</p>
$$\text{total need} = \underbrace{\text{carts} \times \text{wheels per cart}}_{\text{calculate}} + \underbrace{\text{spare parts}}_{\text{forecast}}$$
<p>Only the second part is uncertain. So the safety stock needs to cover the spread of the spare parts, a few wheels, and not the 160 of the whole series.</p>
<p><b>When does the calculation fail?</b> When the plan is not followed. If the factory changes the plan every Tuesday, the need for parts changes with it. If the list of parts is wrong, everything below is wrong. So the uncertainty has not disappeared. It has moved to a place where you can do something about it: keep the plan stable, and keep the list correct. You will build a complete plan of this kind in S12.</p>
<p>There is a third case, and it is the most interesting one. Next month your company sends out an advertisement with a lower price. Is the demand of that week independent? The customers decide. But you know the week, because <b>you</b> chose it. Part 5 shows how large this effect can be.</p>
<div data-ask="5"></div>` },
  { id: 'drill2', lens: 'math', title: 'Practice: calculate the need', html: R`<div data-drills="3-7"></div>` },
  /* ================= Part 3: Five hundred products ================= */
  { id: 'rhythm', lens: 'data', title: 'Four products, four rhythms', html: R`
<p>Now real data. A British online shop that sells gifts has made all its orders of one year public. {{ret}} Here are 500 of them, chosen at random among those that were on sale during the whole year 2011. You see the pieces ordered in each of 48 weeks, for all customers together.</p>
<div data-fig="rhythm"></div>
<p>The red lunch bag sells every week, sometimes more, sometimes less. The paper chain for Christmas sleeps until autumn and then explodes. The candle sells a few pieces now and then. The sombrero sells nothing for weeks, and then somebody orders 100 for a party. One forecasting method for all four would be strange. But nobody can look at thousands of products one by one. So we need numbers that describe the rhythm.</p>
<div data-ask="6"></div>` },
  { id: 'numbers', lens: 'math', title: 'Two questions: how often, and how much?', html: R`
<p>A demand series has two properties that you should keep apart.</p>
<p><b>How often?</b> The [[ADI::Average demand interval. The number of periods divided by the number of periods with demand. 1 means: demand in every period]] is the average distance between two weeks with demand:</p>
$$\text{ADI} = \frac{\text{number of weeks}}{\text{number of weeks with demand}}$$
<p><b>How much?</b> Look only at the weeks with demand, and measure how different they are. In T3 you used the coefficient of variation, the standard deviation divided by the mean. Here we take its square:</p>
$$\text{CV}^2 = \left(\frac{s}{\bar{x}}\right)^2 \quad\text{of the weeks with demand}$$
<p><b>A small example.</b> Eight weeks: 0, 4, 0, 0, 6, 0, 2, 0. Demand came in 3 of 8 weeks, so $\text{ADI} = 8/3 = 2.67$. The sizes 4, 6, 2 have the mean 4 and the variance $(0 + 4 + 4)/3 = 2.67$. So $\text{CV}^2 = 2.67/16 = 0.17$. This product comes rarely, but then with a similar size.</p>
<p>Why not use one single number, the CV of the whole series? Because it mixes the two questions. A product that sells 10 pieces every second week and a product that jumps between 1 and 25 every week may have the same CV. The first needs a good guess of the <b>time</b>, the second a good guess of the <b>size</b>.</p>` },
  { id: 'map', lens: 'data', title: 'The map of 500 products', html: R`
<p>Every product becomes one point. The further right, the rarer it sells. The higher, the more its sizes differ. Syntetos, Boylan and Croston proposed two borders, 1.32 and 0.49, that cut the map into four fields. {{sbc}}</p>
<div data-fig="map"></div>
${rowsT(['Field', 'Products', 'Share of the sales'], Object.keys(KIND).map(k => [KIND[k][0], G[k].length, pc(sum(G[k].map(p => p.value)) / VAL)]))}
<p>Only ${G.smooth.length} of 500 products are smooth, the kind that you see in most textbooks. But these ${pc(G.smooth.length / 500, 0)} bring ${pc(sum(G.smooth.map(p => p.value)) / VAL)} of the sales. Half of the products sell in fits and starts, and bring little.</p>
<p>So the time of a planner should not be shared equally:</p>
<ul><li><b>Smooth:</b> let the computer do it, and look at exceptions.</li><li><b>Erratic:</b> look for the reason. Is it a season, a promotion, one large customer? Then plan with this reason.</li><li><b>Intermittent:</b> do not try to forecast the week. Keep a few pieces, and buy again when they are gone.</li><li><b>Lumpy:</b> ask the customer. Often it is only one, and he knows months before when he will order.</li></ul>
<div data-run="2"></div>` },
  { id: 'doubt', lens: 'math', title: 'How much can you trust the borders?', html: R`
<p>Where do 1.32 and 0.49 come from? They are not laws of nature. The authors compared three forecasting methods, calculated for which values one has a smaller error than another, and tested the result on 3,000 series of car parts. {{sbc}} The borders answer the question "which of <b>these</b> methods should I use?". They do not say which product is important, or which one is difficult for you.</p>
<p><b>First warning: the period decides.</b> We counted in weeks. Suppose a product sells with the same chance $p$ in each week, independent of the others. In four weeks together it sells at least once with the chance $1 - (1 - p)^4$. You know this from T4. So</p>
$$\text{ADI}_{\text{week}} = \frac{1}{p} \qquad\qquad \text{ADI}_{\text{4 weeks}} = \frac{1}{1 - (1 - p)^4}$$
<p>For $p = 0.5$ the week gives 2.0, intermittent. Four weeks give 1.07, and the product is not intermittent any more. Nothing has changed except your calendar. So choose the period of your decision. If you order once a month, look at months.</p>
<p><b>Second warning: a season is not chaos.</b> The Christmas chain is called erratic, because the method sees only different sizes. A person sees at once that it comes every year. The numbers do not know the reason. You must.</p>
<div data-ask="7"></div>` },
  { id: 'level', lens: 'data', title: 'Calm at the top, wild at the bottom', html: R`
<p>Take the CV of every product over all 48 weeks. The product in the middle has ${fmt(med(PR.map(p => p.cv)), 2)}. This is wild. Now add up all 500 products and calculate the CV of the sum: ${fmt(cvAll, 2)}. The sum is almost six times calmer than its parts.</p>
<p>You saw the reason in S1, with the printers: when one product is high, another one is low, and the jumps partly cancel. In T5 you will prove how much. The rule for daily work follows already now:</p>
<div class="key"><p>Forecast at the level at which you decide. For trucks and workers, forecast the total. For the shelf, you need each product, and you must live with the larger error.</p></div>
<p>Many companies do the opposite. They forecast each product for each shop and each day, and add up everything to find the number of trucks. This is much work, and the total is often worse than a direct forecast of the total.</p>
<div data-ask="8"></div>` },
  { id: 'drill3', lens: 'math', title: 'Practice: rhythm', html: R`<div data-drills="7-10"></div>` },
  /* ================= Part 4: Which customers bring profit? ================= */
  { id: 'big', lens: 'sc', title: 'The 20th largest customer', html: R`
<p>The same shop had ${fmt(CU.length)} customers with a customer number. The head of sales has sorted them by value. Number 20 on his list bought goods for ${fmt(W1.value)} pounds in one year. She wants to give him a discount, to say thank you.</p>
<p>Look at how he buys: ${W1.orders} orders with ${fmt(W1.lines)} lines. This is one order every three days, and ${fmt(W1.lines / W1.orders, 0)} different products on each, for about ${fmt(W1.value / W1.lines, 0)} pounds a line. Somebody has to walk to a shelf for every line. Is this a good customer?</p>
<p>The data are real. The costs are not in the file, so we must <b>assume</b> them. For this lesson: the shop keeps 30% of the value after it has paid for the goods. An order costs 40 pounds for the office, packing and transport. Each line costs 2 pounds for picking.</p>
<div data-ask="9"></div>` },
  { id: 'serve', lens: 'math', title: 'The cost to serve', html: R`
<p>Two customers with the same value can cause very different work. What it costs to handle the orders of a customer is called the [[cost to serve::All costs that a customer causes after the goods are bought: orders, picking, transport, service, returns]]. With the value $V$, the number of orders $O$ and of lines $L$:</p>
$$\text{profit} = m\,V - a\,O - b\,L \qquad m = 0.30,\; a = 40,\; b = 2$$
<p><b>From which order size on does an order pay?</b> Divide by the number of orders. Let $v = V/O$ be the value of an average order, and $\ell = L/O$ its lines. The profit per order is $m v - a - b \ell$, and it is above zero if</p>
$$v > \frac{a + b\,\ell}{m}$$
<p>An average order of this shop has ${fmt(CL / CO, 1)} lines. So it needs $(40 + 2 \times ${num(CL / CO, 1)})/0.3 = ${num(need)}$ pounds. Half of all customers have an average order below ${fmt(med(CU.map(c => c.value / c.orders)))} pounds. So a small change of the costs moves a thousand customers from one side to the other.</p>
<p>Notice what is <b>not</b> in this condition: the total value $V$ of the customer. A large customer with small orders loses money on every order, and he does it more often than a small one.</p>
<div data-run="3"></div>` },
  { id: 'whale', lens: 'data', title: 'The whale curve', html: R`
<p>Sort the customers by profit, the best one first, and add up. The curve climbs, reaches a top, and falls again. People see the back of a whale in it, so it is called the [[whale curve::Customers sorted from the most to the least profitable, with their profits added up. The part after the top shows the customers who cost more than they bring]].</p>
<div data-fig="whale"></div>
<p>With our assumptions, the best fifth of the customers brings ${pc(top20)} of the whole profit. The last ${fmt(LOSS.length)} customers together take back ${fmt(-lossSum / 1000)} thousand pounds. Robert Kaplan, who studied this in many companies, writes that the best 15% to 20% of the customers almost always bring 100% of the profit or more. {{kap}} So our shop is a typical case.</p>
<p>Move the costs, and see how the back of the whale changes. If you do not know the costs exactly, do not trust the profit of a single customer. But the <b>order</b> of the customers, and the question who has many small orders, is much more stable.</p>` },
  { id: 'trap', lens: 'sc', title: 'The expensive wrong conclusion', html: R`
<p>${fmt(LOSS.length)} customers lose ${fmt(-lossSum / 1000)} thousand pounds. So send them away, and the profit rises by ${fmt(-lossSum / 1000)} thousand. The chart seems to say so. Stop here. This mistake has ruined companies.</p>
<p>What are the 40 pounds per order? A part really disappears with the order: the box, the postage, an hour of a temporary worker. Another part stays: the rent of the warehouse, the software, the manager. These costs were only <b>divided</b> among the orders. If the order is gone, the rent is still there, and the remaining customers must carry it.</p>
<p>Say that only 15 of the 40 pounds, and 1 of the 2 pounds per line, really disappear. These are the [[avoidable costs::Costs that really disappear if you stop doing something. Only they count in the decision to stop]]. What do the ${fmt(LOSS.length)} customers bring now?</p>
$$0.30\,V - 15\,O - 1\,L = +${num(KEEP / 1000)}\ \text{thousand pounds}$$
<p>They pay a part of the rent. If you send them away, the profit <b>falls</b> by ${fmt(KEEP / 1000)} thousand pounds. The report promised a gain of ${fmt(-lossSum / 1000)} thousand.</p>
<p>It can become worse. Next year the same rent is divided among fewer orders. So each order "costs" more, and new customers seem to lose money. Send them away too, and so on, until nobody is left. This is called a death spiral.</p>
<div class="key"><p>Full costs show you <b>where to look</b>. Avoidable costs tell you <b>what to do</b>.</p></div>
<div data-ask="10"></div>` },
  { id: 'policy', lens: 'sc', title: 'Change the behavior, not the customer', html: R`
<p>Customer 20 does not want to harm you. Nobody told him that his way of ordering is expensive. If he ordered the same goods once a week instead of every three days, he would need 52 orders, and his products would come together on fewer lines. So do not ask "keep him or not?". Ask "what makes him cost less?":</p>
<div class="scroll"><table><thead><tr><th>Tool</th><th>What it changes</th><th>Danger</th></tr></thead><tbody>
<tr><td>Minimum order, or a fee for small orders</td><td>Fewer, larger orders</td><td>Small new customers go away</td></tr>
<tr><td>Fixed days for delivery</td><td>Orders of one region travel together</td><td>Slower for urgent needs</td></tr>
<tr><td>Free transport from 300 pounds on</td><td>People fill up their basket</td><td>Those who ordered for 500 anyway pay less</td></tr>
<tr><td>Different service for different groups</td><td>Speed goes where it is paid for</td><td>It needs clear rules, or everybody becomes an exception</td></tr></tbody></table></div>
<p>The last line is the idea of [[segmentation::Dividing customers or products into groups that need a different treatment]]. A segment is useful only if you <b>do something different</b> for it. "Customers in the north" is no segment, if they are treated like all others. Three to five groups are enough in most companies: for example next-day delivery with a personal contact for large orders, twice a week for normal ones, and a web shop with a small fee for the rest.</p>
<div data-essay="1"></div>` },
  { id: 'drill4', lens: 'math', title: 'Practice: cost to serve', html: R`<div data-drills="10-14"></div>` },
  /* ================= Part 5: The week of the advertisement ================= */
  { id: 'juice', lens: 'data', title: 'Nine times as much juice', html: R`
<p>Chicago, around 1990. The supermarket chain Dominick's gave its scanner data to the university, and researchers have used them ever since. {{dff}} We look at orange juice in 58 stores, during 16 weeks. This is one product, a carton of Minute Maid with 64 ounces, which is about two liters.</p>
<div data-fig="juice"></div>
<p>In a normal week the stores sell about ${fmt(B0)} cartons for 2.99 dollars. In week 49 the price is 1.99, and the juice is in the newspaper advertisement. The stores sell ${fmt(J(49).cartons)} cartons. That is ${fmt(mult(49), 1)} times as much. The head of marketing is happy. Should you be happy too?</p>
<p>Before you answer, note one thing about the chart. ${pc(adShare)} of all cartons of this product were sold in the five weeks with an advertisement. For this product, "normal demand" is the small part. Whoever wants to forecast it must first ask one question: <b>when is the next advertisement?</b></p>
<div data-ask="11"></div>` },
  { id: 'base', lens: 'math', title: 'Compared with what?', html: R`
<p>How many extra cartons did the week bring? You need the sales that would have happened <b>without</b> the promotion. This number is called the [[baseline::The sales that you would expect without the promotion]]. You can never observe it, because the promotion did happen. You can only estimate it.</p>
<p>The simplest estimate uses the weeks without an advertisement. But should you take the mean or the median? Look at the chart: weeks 46 and 56 are about twice as high as the others, although there was no advertisement. Perhaps some stores had a sign on the shelf. In T3 you saw what a few high values do to the mean. The mean is ${fmt(mean(REST.map(w => J(w).cartons)))}, the median ${fmt(B0)}. We take the median.</p>
$$\text{lift} = \text{sales} - \text{baseline} \qquad\qquad \text{multiple} = \frac{\text{sales}}{\text{baseline}}$$
<p>For week 49 the [[lift::Extra sales during a promotion, compared with the baseline]] is $${num(J(49).cartons)} - ${num(B0)} = ${num(J(49).cartons - B0)}$ cartons.</p>
<p><b>Never put promotion weeks into the baseline.</b> The mean of all 16 weeks is ${fmt(mean(WK.map(w => J(w).cartons)))}. Measured against this number, the promotions look small. And if a computer uses it to order for next week, it orders ${fmt(mean(WK.map(w => J(w).cartons)) / B0, 0)} times as much juice as needed, and juice does not wait.</p>` },
  { id: 'needed', lens: 'math', title: 'How much more must you sell?', html: R`
<p>A lower price brings more cartons, and each carton brings less. When is the profit at least as high as before? Let $u_0$ be the profit per carton in a normal week and $Q_0$ the baseline. In the promotion, the profit per carton is $u_1$ and the sales are $Q_1$. The condition is</p>
$$Q_1\,u_1 \ge Q_0\,u_0 \quad\Longleftrightarrow\quad \frac{Q_1}{Q_0} \ge \frac{u_0}{u_1}$$
<p>If your own cost does not change, and you cut a price $p$ with the margin $m$ by the share $d$, then $u_0 = m p$ and $u_1 = (m - d)p$. The price disappears:</p>
$$\text{needed multiple} = \frac{m}{m - d}$$
<p><b>Try numbers.</b> With a margin of 35% and a price cut of 10%, you need $0.35/0.25 = 1.4$ times the sales. With 20% it is 2.3. With 30% it is <b>7</b>. The needed multiple does not grow in proportion. It explodes when the discount comes close to the margin. And if $d \ge m$, no quantity is enough: you lose on every carton.</p>
<p>Now the five real promotions. The store had written down its own gross profit, so we can calculate $u$ for each week:</p>
${rowsT(['Week', 'Price', 'Profit per carton', 'Needed', 'Reached', 'Profit of the week'], [['Normal', '2.99', fmt(u0, 2), '1.0', '1.0', fmt(P0)], ...ADS.map(w => [w, fmt(J(w).price, 2), fmt(u(w), 2), fmt(needM(w), 1), fmt(mult(w), 1), `<b>${fmt(J(w).profit)}</b>`])])}
<p>Week 49 sold ${fmt(mult(49), 1)} times as much. It needed ${fmt(needM(49), 0)} times. The profit was ${fmt(J(49).profit)} dollars, about a third of a <b>normal</b> week, for nine times the work: nine times as many cartons to order, unload, carry to the cooler and scan. The best week was 44, with the <b>smallest</b> price cut.</p>
<div data-run="4"></div>
<div data-ask="12"></div>` },
  { id: 'payer', lens: 'sc', title: 'Who pays for the discount?', html: R`
<p>Price minus profit is what the store itself paid for a carton. In normal weeks this was $${num(sum(REST.map(w => J(w).sales)) / sum(REST.map(w => J(w).cartons)), 2)} - ${num(u0, 2)} = ${num((sum(REST.map(w => J(w).sales)) - sum(REST.map(w => J(w).profit))) / sum(REST.map(w => J(w).cartons)), 2)}$ dollars. In week 44 it was ${fmt((J(44).sales - J(44).profit) / J(44).cartons, 2)}: the store bought cheaper, so the manufacturer carried a part of the discount. In week 49 it was ${fmt((J(49).sales - J(49).profit) / J(49).cartons, 2)}. The store paid the whole discount alone.</p>
<p>So a promotion can be good for one and bad for the other. The manufacturer sells many times the usual amount in both weeks. When a supplier proposes a promotion, his chart shows cartons. Your chart must show <b>your</b> dollars.</p>
<p><b>What we do not see.</b> The profit in the file is what the store calculated from its purchase prices. If the manufacturer also paid a fixed amount for the place in the newspaper, it is not in this number. And a cheap juice may have brought people into the store who then bought meat and bread. Both could rescue week 49. But then somebody must show it with data. "It brings customers into the store" is a claim, and not an answer.</p>
<p>A study of the American drugstore chain CVS looked at all its promotions of one year. More than half of them were <b>not</b> profitable for the chain, mainly because the margin during the promotion was too low. {{ail}}</p>
<div data-ask="13"></div>` },
  { id: 'drill5', lens: 'math', title: 'Practice: lift and margin', html: R`<div data-drills="14-18"></div>` },
  /* ================= Part 6: Where did the extra cartons come from? ================= */
  { id: 'three', lens: 'sc', title: 'Three places', html: R`
<p>In week 44 the stores sold ${fmt(J(44).cartons - B0)} cartons of Minute Maid more than usual. Did the people of Chicago suddenly drink so much more juice? Extra sales can come from three places:</p>
<ul><li><b>From another brand on the same shelf.</b> The customer takes Minute Maid instead of Tropicana. This is called [[cannibalization::Extra sales of one product that are taken from another product of the same seller]]. Good for Minute Maid, almost nothing for the store.</li><li><b>From next week.</b> The customer buys three cartons today and none for the next two weeks. Nobody wins, and the profit was given away.</li><li><b>From outside.</b> People drink more, or they come from another supermarket. Only this part is really new for the store.</li></ul>
<p>Van Heerde, Leeflang and Wittink studied four sets of store data and found that, on average, each of the three parts made up about one third of the extra sales. {{vhl}} In the CVS study, about 45% came from other products of the same store, 10% from later weeks, and 45% were new. {{ail}} So a good first guess for a store is: <b>only a third to a half of the lift is real</b>.</p>
<div data-ask="14"></div>` },
  { id: 'shelf', lens: 'data', title: 'Look at the whole shelf', html: R`
<p>We have all eleven juices of these stores, so we can look. In week 44, only Minute Maid was in the advertisement. The ten other juices usually sell ${fmt(typ)} cartons together, if you add up their medians. In this week they sold ${fmt(other(44))}. So ${fmt(typ - other(44))} cartons are missing there, or ${pc((typ - other(44)) / (J(44).cartons - B0))} of the lift. Much of the lift was not taken from the shelf.</p>
<p>Now the money of the whole shelf, all eleven juices together:</p>
<div data-fig="shelf"></div>
<p>Weeks 49 and 57 are the two weeks in which Minute Maid cost 1.99. They have the two lowest profits of all 16 weeks, for the <b>whole</b> shelf. The product of the week sold like never before, and the department earned less than ever. If you look only at the promoted product, you do not see this.</p>
<p><b>But be careful.</b> Look at the colored marks: in every single week, some juice is in the advertisement. There is no week without a promotion. So we do not know how the shelf would look in a quiet week, and all comparisons here are comparisons between different promotions. Customers have learned it as well: ${pc(adAll)} of all cartons were sold while they were advertised. Whoever sells at a discount every week teaches people to wait.</p>
<p>The question "did the promotion cause it?" needs stronger tools: an experiment, in which some stores get the promotion and others do not. You will build one in K8.</p>
<div data-ask="15"></div>` },
  { id: 'after', lens: 'math', title: 'The weeks after', html: R`
<p>If people stored juice at home, the sales after a promotion should fall below the baseline. Compare the week after each advertisement with the baseline of ${fmt(B0)}:</p>
${rowsT(['Week after the advertisement', ...ADS.map(w => w + 1)], [['Cartons', ...ADS.map(w => fmt(J(w + 1).cartons))], ['Compared with the baseline', ...ADS.map(w => (J(w + 1).cartons < B0 ? '−' : '+') + fmt(Math.abs(J(w + 1).cartons / B0 - 1) * 100) + '%')]])}
<p>In four of five cases the sales are 15% to 21% lower. That is a dip, but look at its size. It is less than a thousand cartons, after a lift of 15 to 36 thousand. The fifth case, week 58, had a lower price again.</p>
<p>Researchers were puzzled for a long time, because this dip is so hard to find in store data although everybody expects it. Hendel and Nevo showed that it is there, but smaller than people thought, and often hidden by the next promotion. {{hnv}} Fresh juice is also a bad product to store. With coffee or washing powder you should expect a deeper dip.</p>
<p>Now put everything into one line. With the lift $\Delta Q$, let $c$ be the share taken from other products (which earn $u_{\text{o}}$ per piece) and $f$ the share taken from later weeks:</p>
$$\Delta\,\text{profit} = \underbrace{Q_1 u_1 - Q_0 u_0}_{\text{this product}} - \underbrace{c\,\Delta Q\,u_{\text{o}}}_{\text{other products}} - \underbrace{f\,\Delta Q\,u_0}_{\text{later weeks}}$$
<p>Every term after the first one is negative. So the simple test from Part 5, "needed multiple", is the <b>mildest</b> test. A promotion that fails there cannot be rescued by the other two.</p>` },
  { id: 'plan', lens: 'sc', title: 'Plan the next promotion', html: R`
<p>Marketing chooses the week and the price. The supply chain must have the goods in the store before the newspaper is printed. If the juice is gone on Tuesday, you have paid for the advertisement and made people angry. If too much comes, you throw it away. So both must sit at one table. The minimum that supply needs to know, some weeks before:</p>
<ol><li><b>Which</b> products and which stores, from which day to which day.</li><li><b>The price</b>, and whether it is in the advertisement. In weeks 62 and 63 of the same data, the price was 1.99 both times. With the advertisement, the stores sold 3.5 times as many cartons as without.</li><li><b>The expected multiple</b>, from similar promotions of the past, as a low, a middle and a high value.</li><li><b>What happens to the other products.</b> Order less of them.</li><li><b>What happens to the leftovers.</b></li></ol>
<p>The order for the week is then simple: baseline × multiple. For a price of 1.99, our two examples gave ${fmt(mult(49), 1)} and ${fmt(mult(57), 1)}. With a baseline of 76 cartons per store, this means about ${fmt(Math.round(7.6 * mult(57)) * 10)} to ${fmt(Math.round(7.6 * mult(49)) * 10)} cartons. Two examples are few, and in T4 you learned what this means. Keep a part in the central warehouse, and send it on Wednesday to the stores that need it.</p>
<p>And afterwards: mark the week in the data as a promotion. Next year somebody will forecast from this series. Without the mark, he will wonder why Chicago was so thirsty in week 49.</p>
<div data-essay="2"></div>` },
  { id: 'drill6', lens: 'math', title: 'Practice: the net result', html: R`<div data-drills="18-21"></div>` },
  /* ================= Part 7: Not enough for everyone ================= */
  { id: 'short', lens: 'sc', title: 'A thousand wanted, six hundred there', html: R`
<p>A container is late. You have 600 pumps, and orders for 1,000. Somebody will be disappointed. Who? In many companies, the one who shouts the loudest is served. Let us think instead.</p>
${small(['Customer', 'ordered', 'profit per pump', 'penalty per missing pump'], [['Hospital', 100, 40, 200], ['Builder', 300, 55, 0], ['Web shop', 400, 70, 0], ['Farm dealer', 200, 50, 30]])}
<p>What does one pump bring if it goes to a certain customer? You earn the profit, <b>and</b> you avoid the penalty. So its value is the sum of the two: hospital 240, farm dealer 80, web shop 70, builder 55. Serve in this order until the pumps are gone.</p>
<p><b>Why is this the best plan?</b> Suppose somebody proposes another plan. Then there is a pump at a customer with a lower value $b$, although a customer with a higher value $a > b$ still waits. Move this one pump. The result changes by $a - b > 0$. So every other plan can be improved, and it cannot be the best. ∎ This way of proving is called an exchange argument. You will meet it again in R0 and R4.</p>
<div data-ask="16"></div>
<p><b>What is not in the table?</b> The hospital may not get a new pump anywhere else. The builder may be a new customer who will never come back. Such things can be turned into money, roughly, or into a rule: "hospitals first". Write the rule down <b>before</b> the shortage. In the middle of a crisis, every rule looks like an excuse.</p>` },
  { id: 'cut', lens: 'math', title: 'The fair rule that makes things worse', html: R`
<p>"Everybody gets 60%." This sounds fair, and it is very common. Calculate the result for the pumps, and compare it with the plan above:</p>
<div data-ask="17"></div>
<p>The money is only the first problem. The second one is worse. What will the web shop do next time? It needs 400 and got 240. If it orders 667, a cut to 60% gives 400. So it orders 667. The others do the same. Now you see orders for 1,667 pumps, and think that the market is booming.</p>
<p>In general, if a customer needs $x$ and expects the share $r$, he orders $x / r$. With $r = 0.6$, all orders grow by 67%. Your order book does not show the demand any more. It shows the fear of your customers. Lee, Padmanabhan and Whang call this [[shortage gaming::Customers order more than they need, because they expect to get only a part]], one of the four causes of the bullwhip effect. {{l97}} When the pumps are there again, half of the orders are cancelled.</p>
<p><b>A better rule</b> does not use the orders of today. Give each customer a share of what he <b>bought last year</b>. Then it does not help him to order more. For new customers, keep a small part free.</p>
<div data-ask="18"></div>` },
  { id: 'reserve', lens: 'math', title: 'Keep some for the call that may come', html: R`
<p>Now a finer question. You have 60 pumps for this week. The web shop would take all of them today, with a profit of ${LO} dollars each. But during the week, workshops with a broken pump call. They need it at once and pay for it: ${HI} dollars of profit. Here is how many they took in the last 20 weeks:</p>
<p class="data">${LATE.join(', ')}</p>
<p>How many pumps should you keep back? If you keep too few, you lose the good customers. If you keep too many, pumps stay on the shelf.</p>
<p><b>Think about one more pump.</b> You have already kept $y$ pumps. Should you keep one more? It is needed only if the urgent demand $D$ is larger than $y$. So it brings ${HI} dollars with the probability $P(D > y)$, and nothing otherwise. If you sell it today, it brings ${LO} dollars for sure. Keep it as long as</p>
$$${HI} \cdot P(D > y) \ge ${LO} \quad\Longleftrightarrow\quad P(D > y) \ge \frac{${LO}}{${HI}} = ${num(LO / HI, 2)}$$
<p>So keep back pumps until the chance that you need the next one falls below ${pc(LO / HI)}. In general, with the low profit $u_L$ and the high profit $u_H$, the border is $u_L / u_H$. Kenneth Littlewood found this rule in 1972, for seats in airplanes. {{lit}} The cheap tickets for early birds and the expensive ones at the last minute come from the same thought.</p>
<div data-fig="reserve"></div>
<p>The urgent demand was above ${bestY - 1} in ${pc(share(bestY - 1))} of the weeks, and above ${bestY} in ${pc(share(bestY))}. So the pump number ${bestY} is still worth keeping, and the next one is not. You keep ${bestY} and sell ${60 - bestY} to the web shop. ${bestY} is about the ${pc(1 - LO / HI)} quantile of the urgent demand, the idea from T3.</p>
<div data-run="5"></div>
<div data-ask="19"></div>` },
  { id: 'jobs', lens: 'sc', title: 'The four jobs of demand management', html: R`
<p>Look back at the seven parts. Together they make up the work of a demand manager, whatever is printed on the business card:</p>
<div class="scroll"><table><tbody>
<tr><td>Plan demand</td><td>See the hidden part (1), calculate what can be calculated (2), and use a method that fits the rhythm (3)</td></tr>
<tr><td>Inform others</td><td>Tell supply about promotions, large orders and changes, before they happen (5, 6). One number for the whole company, and one person who is responsible for it</td></tr>
<tr><td>Influence demand</td><td>Prices, promotions, minimum orders and delivery days move demand to where you can serve it with profit (4, 5)</td></tr>
<tr><td>Set priorities</td><td>Decide by a written rule who is served first, and what is kept back (7)</td></tr></tbody></table></div>
<p>The four jobs belong together. A company that only plans will always run behind its own promotions. A company that only influences will sell what it does not have.</p>
<div data-essay="3"></div>` },
  { id: 'drill7', lens: 'math', title: 'Practice: scarce goods', html: R`<div data-drills="21-25"></div>` }],
  asks: [
    { q: 'The eggs of a shop are often gone. What happens to the <b>sales</b> data of the other egg brand on the same shelf?', opts: [['They are too high, compared with what customers really wanted', 'A quarter of the customers take another brand. So the gap of one product becomes the false success of another.'], ['They are too low', 'This is true for the product that is missing. The other one gets extra customers.'], ['Nothing, because it was never empty', 'Its shelf was full, but some of its buyers wanted something else.']] },
    { q: 'You remove all days with an empty shelf and take the average of the rest. For which product is this harmless?', opts: [['For a product that is almost never sold out', 'Then only very few days are removed. For rice and soap in our store the three averages are the same.'], ['For a product with very irregular demand', 'There it is worst. The removed days are far above the rest.'], ['For every product, if there are enough days', 'More days make the wrong number more exact, and still wrong.']] },
    { q: 'The bread was gone at 14:00, and 36 loaves were sold. On normal days, 60% of the bread is sold before 14:00. What is the estimated demand?', num: 60, tol: .1, hint: 'The 36 loaves are 60% of the day.', why: '$36 / 0.6 = 60$ loaves. So about 24 customers went away.' },
    { q: 'Which demand should a bakery <b>forecast</b>?', opts: [['Loaves of bread that customers buy tomorrow', 'It comes from outside and is uncertain.'], ['Flour for tomorrow', 'It follows from the number of loaves: calculate it.'], ['Paper bags', 'One bag for each loaf: calculate them.']] },
    { q: 'Customers buy 50 pumps a month, very regularly. The factory makes them in batches of 200. What is the standard deviation of the monthly need for motors, with one motor in each pump? One decimal.', num: Math.sqrt(50 * 150), tol: .06, hint: '$\\text{Var} = d(Q - d)$', why: '$50 \\times 150 = 7{,}500$, and $\\sqrt{7500} = 86.6$. The customers have a spread of 0.' },
    { q: 'A central warehouse supplies 30 shops of the same company. How should it find out its demand for next week?', opts: [['Calculate it from the plans and stocks of the 30 shops', 'The orders of your own shops are dependent demand. You know their stocks and sales, so you can calculate when they will order.'], ['Forecast it from its own past shipments', 'These shipments are lumpy, because each shop orders full pallets. You would forecast your own order rules.'], ['Ask each shop manager for a guess', 'Better than nothing, but the system knows the stocks and sales already.']] },
    { q: 'Which of the four products is the most dangerous one to buy "a little more, to be safe"?', opts: [['The Christmas chain in November', 'After the season nobody wants it, and it stays for a year. More in September is useful, more in late November is not.'], ['The red lunch bag', 'It sells every week. A bit too much is gone soon.'], ['It is the same for all of them', 'The cost of too much depends on how long it stays.']] },
    { q: 'A product sells in a week with the chance 30%, independent of other weeks. What is its ADI if you count in periods of 4 weeks? Two decimals.', num: 1 / (1 - .7 ** 4), tol: .006, hint: 'Chance of at least one sale in 4 weeks: $1 - 0.7^4$.', why: `$1 - 0.7^4 = 0.7599$, and $1/0.7599 = ${num(1 / (1 - .7 ** 4), 2)}$. By weeks it is $1/0.3 = 3.33$.` },
    { q: 'You must rent trucks for all goods of next month. Which forecast do you need?', opts: [['One forecast for the total volume', 'The jumps of the products partly cancel. The total is calmer and easier.'], ['A forecast for each product, then add them up', 'Much work, and the errors of thousands of small forecasts add up too. You need it for the shelf, not for the truck.'], ['The forecast of the largest product, times the number of products', 'The largest product tells you nothing about the others.']] },
    { q: `What is the yearly profit of customer 20, with the assumed costs? Value ${fmt(W1.value)}, ${W1.orders} orders, ${fmt(W1.lines)} lines. Use a minus sign for a loss.`, num: pr1(W1), tol: 1.5, hint: `$0.30 \\times ${W1.value} - 40 \\times ${W1.orders} - 2 \\times ${W1.lines}$`, why: `$${num(MAR * W1.value)} - ${num(40 * W1.orders)} - ${num(2 * W1.lines)} = ${num(pr1(W1))}$ pounds. Customer 26 is similar: ${fmt(W2.orders)} orders of only ${fmt(W2.value / W2.orders)} pounds on average.` },
    { q: 'A customer brings a margin of 900. The report gives him 1,000 of costs, of which 400 are avoidable. What happens to the profit of the company if you send him away?', opts: [['It falls by 500', 'You lose 900 of margin and save only 400. The report says "loss of 100", but the other 600 of cost stay.'], ['It rises by 100', 'This would be true if all 1,000 disappeared with him.'], ['It falls by 900', 'You do save something: the 400.']] },
    { q: 'A computer plans the order for week 50 of Minute Maid as the average of weeks 47, 48 and 49. What happens?', opts: [['It orders about six times too much', `The average is ${fmt(mean([47, 48, 49].map(w => J(w).cartons)))}, but week 50 had no advertisement and sold ${fmt(J(50).cartons)}.`], ['It orders about the right amount', 'Two of the three weeks had an advertisement. Week 50 had none.'], ['It orders too little', 'This would happen before a promotion, not after it.']] },
    { q: 'Your margin is 40% of the price, and your own cost does not change. You cut the price by 25%. How many times the normal sales do you need, to keep the profit? Two decimals.', num: .4 / .15, tol: .006, hint: '$\\frac{m}{m - d}$', why: '$0.40 / 0.15 = 2.67$. A quarter off the price takes almost two thirds of the profit per piece.' },
    { q: 'A supplier offers: "Cut the price by 20% for a week. I also give you 20% on your purchase price for this week." Your margin is 30%. What happens to your profit per piece?', opts: [['It falls by 20%', 'Price 100 becomes 80, cost 70 becomes 56. The profit goes from 30 to 24. So you need only 1.25 times the sales.'], ['It stays the same', 'The margin in percent stays the same, 30%. But 30% of a lower price is less money.'], ['It becomes zero', 'This would happen if you paid the whole discount and it were 30%.']] },
    { q: 'A store makes the same profit on every brand of juice. In a promotion, 60% of the lift comes from other brands, and 10% from later weeks. How much of the lift is new for the store? In percent.', num: 30, tol: .1, hint: 'What remains?', why: '$100 - 60 - 10 = 30\\%$. The other 70% would have been sold anyway, at the normal price.' },
    { q: 'Week 58 sold more cartons of juice than any other week. Its profit was one of the lowest. How is this possible?', opts: [['The cheapest brand was sold for 1.24 dollars, with almost no margin', `Dominick's own juice sold ${fmt(J(58, 10).cartons)} cartons and brought ${fmt(J(58, 10).profit)} dollars. That is 8 cents a carton.`], ['The data must be wrong', 'Always possible, but here price × cartons fits well.'], ['More sales always mean less profit', 'No. Week 44 had the fewest cartons and the second highest profit.']] },
    { q: 'How much do the 600 pumps bring with the best plan? Count the profit, and subtract the penalties for missing pumps.', num: 100 * 40 + 200 * 50 + 300 * 70, tol: 1, hint: 'Hospital 100, farm dealer 200, web shop 300. Nobody with a penalty is left out.', why: '$100 \\times 40 + 200 \\times 50 + 300 \\times 70 = 35{,}000$. No penalty is paid. The web shop misses 100 pumps, the builder all 300.' },
    { q: 'And if everybody gets 60%? Profit minus penalties.', num: 60 * 40 + 180 * 55 + 240 * 70 + 120 * 50 - 40 * 200 - 80 * 30, tol: 1, hint: 'Delivered: 60, 180, 240, 120. Missing at the hospital: 40, at the farm dealer: 80.', why: '$2{,}400 + 9{,}900 + 16{,}800 + 6{,}000 = 35{,}100$, minus penalties of $8{,}000 + 2{,}400$. This leaves 24,700, about 10,000 less.' },
    { q: 'A customer needs 90 pieces and expects to get 45% of what he orders. How many does he order?', num: 200, tol: .5, hint: '$x / r$', why: '$90 / 0.45 = 200$. You see a demand that is more than twice as high as the real one.' },
    { q: 'The profit of the web shop rises from 13 to 24 dollars, the profit of the urgent orders stays at 30. What happens to the number of pumps that you keep back?', opts: [['You keep fewer', 'The border rises from 43% to 80%. You keep a pump only if it is needed almost for sure.'], ['You keep more', 'The pump that you keep is compared with a better sale today. So keeping has become more expensive.'], ['Nothing changes', 'The urgent demand is the same, but the comparison is not.']] }],
  essays: [
    { q: 'Your boss says: "Our forecast for eggs is good. It was only 3% above the sales last month." Answer in 70 to 130 words. Explain why this can be a bad sign, and what you would measure instead.', min: 45, answer: R`<p>The number compares the forecast with our sales, and not with what customers wanted. We ran out of eggs on eight of 28 days. On these days the sales could not be higher than the stock. So a forecast that is too low produces a low stock, and the low stock produces low sales. At the end the two agree, and both are wrong.</p><p>I would like to measure two things. First, on how many days the shelf was empty, and at what time. Second, an estimate of the full demand: what was sold until then, divided by the normal share of the day.</p><p>For the next two weeks we should order 25% more. If the sales go up, we know that the demand was hidden.</p>`, points: ['I explained that sales cannot be higher than the stock', 'I described the circle: low forecast, low stock, low sales', 'I proposed a measure for the hidden part', 'I proposed a cheap test'] },
    { q: 'The head of sales wants to send a letter to the 1,885 customers with a negative profit: "We are sorry, we cannot serve you any more." Write her 80 to 150 words.', min: 50, answer: R`<p>Please do not send the letter yet. The list is right about one thing: these customers order in a way that is expensive for us. But it does not say what we would save.</p><p>Of the 40 pounds per order, only about 15 disappear when an order disappears. The rent, the software and the office stay. If I count only the costs that really go away, these customers bring us about 124 thousand pounds a year. We would lose this money.</p><p>What makes them expensive is the many small orders. I propose a delivery fee of 10 pounds below an order value of 250 pounds, and a friendly call to the 20 customers with the most orders. Customer 20 orders every three days. If he ordered once a week, he would be profitable.</p><p>Let us try the fee in one region for three months, and compare.</p>`, points: ['I explained the difference between full and avoidable costs', 'I gave a number', 'I proposed how to change the behavior', 'I suggested a test before we do it everywhere'] },
    { q: 'Marketing wants to repeat week 49: 1.99 dollars, with an advertisement. "Nine times the sales!" Write the answer of the supply chain, 90 to 150 words. Say what you need to know, and propose a better promotion.', min: 55, answer: R`<p>Week 49 sold nine times as many cartons, and it earned 1,556 dollars. A normal week earns about 4,400. The whole juice shelf had its lowest profit of the 16 weeks. To break even with 4 cents per carton, we would have needed 26 times the sales.</p><p>Compare it with week 44. The price was 2.59, also with an advertisement. We sold 6.4 times the normal amount and earned 24,250 dollars, because the supplier paid a part of the discount.</p><p>So I propose 2.59 again, and only if Minute Maid lowers our purchase price as in week 44. If there are reasons for 1.99, such as new customers in the store, please show me their receipts.</p><p>In both cases I need the date and the price four weeks before, so that the juice is there on the first day.</p>`, points: ['I compared the profit, not the cartons', 'I explained the needed multiple or the margin per carton', 'I made a proposal that marketing can accept', 'I said what supply needs, and when'] },
    { q: 'Write a rule of 80 to 140 words for your company: who gets the goods when there is not enough? It must be so clear that a new colleague can use it on a Sunday, without calling you.', min: 50, answer: R`<p>This rule applies when the open orders for a product are higher than the stock and the deliveries of the next seven days.</p><p>1. Hospitals and emergency services get their full order.<br>2. Next come orders with a contract penalty, the highest penalty per piece first.<br>3. The rest is shared among the other customers, in proportion to what each of them <b>bought in the last twelve months</b>. The size of the present order does not count.<br>4. Five percent stay free for new customers and mistakes. The shift leader decides about them.</p><p>Every customer hears on the same day how much he gets, and when the rest will come. Nobody makes an exception alone. If you think that one is necessary, call the head of sales, and write down the reason.</p>`, points: ['It says when the rule begins to apply', 'It gives a clear order of customers', 'It does not reward customers who order too much', 'It says who may make an exception'] }],
  runs: [
    { files: 1, task: 'Calculate three averages per product from <code>daily.csv</code>: all sales (<code>all_days</code>), the sales on days on which something was left in the evening (<code>calm_days</code>), and the true demand (<code>truth</code>, the column <code>asked</code>).', start: R`import pandas as pd

daily = pd.read_csv("daily.csv")
all_days = daily.groupby("sku")["sold"].mean()

calm = daily[daily["closing"] > 0]
calm_days = 
truth = 

print(pd.DataFrame({"all": all_days, "calm": calm_days, "truth": truth}).round(1))`, check: R`
assert abs(calm_days["E01"] - ${eF}) < .01, "calm_days: group the table calm by sku and take the mean of sold."
assert abs(truth["E01"] - ${eA}) < .01, "truth: the mean of the column asked, for all days."`, hint: '<code>calm.groupby("sku")["sold"].mean()</code> and <code>daily.groupby("sku")["asked"].mean()</code>', answer: R`import pandas as pd

daily = pd.read_csv("daily.csv")
all_days = daily.groupby("sku")["sold"].mean()

calm = daily[daily["closing"] > 0]
calm_days = calm.groupby("sku")["sold"].mean()
truth = daily.groupby("sku")["asked"].mean()

print(pd.DataFrame({"all": all_days, "calm": calm_days, "truth": truth}).round(1))`, done: 'For every product: all ≤ calm ≤ truth. The two are equal only where the shelf was never empty.' },
    { task: 'The plan is 60 small and 45 large carts. Complete the program, so that <code>need</code> contains the need for each part. Then set <code>buy</code> to the wheels that you must order, if 4% are damaged (round up).', start: R`import math

bom = {"small": {"frame": 1, "wheel": 2, "screw": 8},
       "large": {"frame": 1, "wheel": 4, "screw": 14}}
plan = {"small": 60, "large": 45}

need = {}
for cart, pieces in plan.items():
    for part, per_cart in bom[cart].items():
        need[part] = need.get(part, 0) + 

print(need)
buy = 
print("wheels to buy:", buy)`, check: R`
assert need == {"frame": 105, "wheel": 300, "screw": 1110}, "For each cart: number of carts times parts per cart. The need for screws is 60*8 + 45*14."
assert buy == 313, "Divide by 0.96 and round up with math.ceil. 312 wheels leave only 299.5 good ones."`, hint: '<code>pieces * per_cart</code> and <code>math.ceil(need["wheel"] / 0.96)</code>', answer: R`import math

bom = {"small": {"frame": 1, "wheel": 2, "screw": 8},
       "large": {"frame": 1, "wheel": 4, "screw": 14}}
plan = {"small": 60, "large": 45}

need = {}
for cart, pieces in plan.items():
    for part, per_cart in bom[cart].items():
        need[part] = need.get(part, 0) + pieces * per_cart

print(need)
buy = math.ceil(need["wheel"] / 0.96)
print("wheels to buy:", buy)`, done: 'Two loops, and no forecast. In S12 this becomes a multiplication of a table with a list of numbers, and works for 100,000 parts.' },
    { files: 1, task: 'Sort the 500 products into the four fields. <code>weekly.csv</code> has the columns code, week and units, but only rows with demand. The year has 48 weeks. Complete <code>adi</code> and <code>cv2</code> (divide by n, <code>ddof=0</code>).', start: R`import pandas as pd

weekly = pd.read_csv("weekly.csv", dtype={"code": str})
print(len(weekly), "rows for", weekly["code"].nunique(), "products")

g = weekly.groupby("code")["units"]
adi = 48 / 
cv2 = 

def field(a, c):
    if a < 1.32:
        return "smooth" if c < 0.49 else "erratic"
    return "intermittent" if c < 0.49 else "lumpy"

fields = pd.Series([field(a, c) for a, c in zip(adi, cv2)], index=adi.index)
print(fields.value_counts())`, check: R`
assert abs(adi.mean() - ${mean(PR.map(p => p.adi))}) < .001, "ADI is the number of weeks (48) divided by the number of weeks with demand, g.count()."
assert abs(cv2.mean() - ${mean(PR.map(p => p.cv2))}) < .001, "CV2 is (standard deviation / mean) squared. Use g.std(ddof=0) and g.mean()."
assert (fields == "smooth").sum() == ${G.smooth.length}`, hint: '<code>g.count()</code> counts the weeks with demand. <code>(g.std(ddof=0) / g.mean()) ** 2</code>', answer: R`import pandas as pd

weekly = pd.read_csv("weekly.csv", dtype={"code": str})
print(len(weekly), "rows for", weekly["code"].nunique(), "products")

g = weekly.groupby("code")["units"]
adi = 48 / g.count()
cv2 = (g.std(ddof=0) / g.mean()) ** 2

def field(a, c):
    if a < 1.32:
        return "smooth" if c < 0.49 else "erratic"
    return "intermittent" if c < 0.49 else "lumpy"

fields = pd.Series([field(a, c) for a, c in zip(adi, cv2)], index=adi.index)
print(fields.value_counts())`, done: 'A trap was hidden in the file: weeks without demand have no row. If you calculate the mean per week from it, you must divide by 48 yourself. Now change the period: <code>weekly["month"] = (weekly["week"] - 1) // 4</code>, add up the units per product and month, and use 12 instead of 48. How many products are smooth now?' },
    { files: 1, task: 'Calculate the <code>profit</code> of each customer (30% margin, 40 per order, 2 per line). Set <code>losers</code> to the number of customers with a loss, and <code>top_share</code> to the share of the total profit that the best 20% bring.', start: R`import pandas as pd

c = pd.read_csv("shop_customers.csv")
c["profit"] = 

losers = 
best = c.sort_values("profit", ascending=False)
n = round(len(c) / 5)
top_share = 

print(len(c), "customers, total profit", round(c["profit"].sum()))
print(losers, "lose money. The best 20% bring", round(100 * top_share), "%")`, check: R`
assert abs(c["profit"].sum() - ${sum(FULL)}) < 1, "profit = 0.30 * value - 40 * orders - 2 * lines"
assert losers == ${LOSS.length}, "Count the rows with a profit below 0: (c['profit'] < 0).sum()"
assert abs(top_share - ${top20}) < .001, "The sum of the first n rows of best, divided by the total."`, hint: '<code>best["profit"].head(n).sum() / c["profit"].sum()</code>', answer: R`import pandas as pd

c = pd.read_csv("shop_customers.csv")
c["profit"] = 0.30 * c["value"] - 40 * c["orders"] - 2 * c["lines"]

losers = (c["profit"] < 0).sum()
best = c.sort_values("profit", ascending=False)
n = round(len(c) / 5)
top_share = best["profit"].head(n).sum() / c["profit"].sum()

print(len(c), "customers, total profit", round(c["profit"].sum()))
print(losers, "lose money. The best 20% bring", round(100 * top_share), "%")`, done: 'A share above 100% is possible, because the other customers together bring less than nothing. Change 40 to 30 and look again: hundreds of customers change sides.' },
    { files: 1, task: 'Judge the five promotions of Minute Maid (brand 5). Set <code>base</code> to the median of the cartons in weeks without an advertisement. Then add the columns <code>reached</code> (cartons / base) and <code>needed</code> (normal profit per carton / profit per carton of the week).', start: R`import pandas as pd

juice = pd.read_csv("juice.csv")
mm = juice[juice["brand"] == 5].copy()
normal = mm[mm["ad"] == 0]
promo = mm[mm["ad"] == 1].copy()

base = 
u0 = normal["profit"].sum() / normal["cartons"].sum()

promo["reached"] = 
promo["needed"] = 
promo["pays"] = promo["reached"] >= promo["needed"]
print("baseline", base, " profit per carton", round(u0, 2))
print(promo[["week", "price", "cartons", "reached", "needed", "pays"]].round(1).to_string(index=False))`, check: R`
assert abs(base - ${B0}) < .6, "The median of the column cartons in the table normal."
assert abs(promo["reached"].max() - ${mult(49)}) < .01, "reached = cartons / base"
assert abs(promo["needed"].max() - ${needM(49)}) < .1, "needed = u0 / (profit / cartons) of the week"`, hint: '<code>u0 / (promo["profit"] / promo["cartons"])</code>', answer: R`import pandas as pd

juice = pd.read_csv("juice.csv")
mm = juice[juice["brand"] == 5].copy()
normal = mm[mm["ad"] == 0]
promo = mm[mm["ad"] == 1].copy()

base = normal["cartons"].median()
u0 = normal["profit"].sum() / normal["cartons"].sum()

promo["reached"] = promo["cartons"] / base
promo["needed"] = u0 / (promo["profit"] / promo["cartons"])
promo["pays"] = promo["reached"] >= promo["needed"]
print("baseline", base, " profit per carton", round(u0, 2))
print(promo[["week", "price", "cartons", "reached", "needed", "pays"]].round(1).to_string(index=False))`, done: `Week 57 is on the border: ${fmt(mult(57), 1)} reached, ${fmt(needM(57), 1)} needed. Change the brand to 4 (Tropicana) and look at the weeks 48, 50 and 54.` },
    { task: 'Find the best number of pumps to keep back by trying all of them. Complete <code>profit(y)</code>, the average profit over the 20 weeks. Then compare the result with the rule.', start: R`import numpy as np

late = np.array([${LATE.join(', ')}])
stock, low, high = 60, ${LO}, ${HI}

def profit(y):
    sold_today = stock - y
    sold_late = np.minimum(late, y)
    return 

values = [profit(y) for y in range(stock + 1)]
best = int(np.argmax(values))
print("keep", best, "profit", round(values[best], 1))
print("keep nothing", profit(0), " keep the average", round(profit(22), 1))
for y in (best - 1, best):
    print("P(demand >", y, ") =", (late > y).mean(), " border", low / high)`, check: R`
assert abs(profit(0) - ${LO * 60}) < 1e-6, "If you keep nothing, you sell all 60 today: 60 * 13 = 780."
assert abs(profit(20) - ${gain(20)}) < .01, "Today: low * sold_today. Later: high * the mean of sold_late."
assert best == ${bestY}`, hint: '<code>low * sold_today + high * sold_late.mean()</code>', answer: R`import numpy as np

late = np.array([${LATE.join(', ')}])
stock, low, high = 60, ${LO}, ${HI}

def profit(y):
    sold_today = stock - y
    sold_late = np.minimum(late, y)
    return low * sold_today + high * sold_late.mean()

values = [profit(y) for y in range(stock + 1)]
best = int(np.argmax(values))
print("keep", best, "profit", round(values[best], 1))
print("keep nothing", profit(0), " keep the average", round(profit(22), 1))
for y in (best - 1, best):
    print("P(demand >", y, ") =", (late > y).mean(), " border", low / high)`, done: 'The search and the rule agree. The rule needs one comparison per pump, and works in your head.' }],
  drills: [
    { s: 'What the computer sees', make: r => { const d = Array.from({ length: 6 }, () => r.int(8, 30)), S = r.int(14, 22), v = mean(d.map(x => Math.min(x, S))); return { q: `The demand on six days was ${d.join(', ')}. Every morning there are ${S} pieces on the shelf. What are the average <b>sales</b>? One decimal.`, num: v, tol: .06, hint: `On each day the smaller one of the demand and ${S}.`, steps: [`Sales: ${d.map(x => Math.min(x, S)).join(', ')}`, `Average: $${sum(d.map(x => Math.min(x, S)))}/6 = ${num(v, 1)}$. The true demand is ${num(mean(d), 1)}`] }; } },
    { s: 'Estimate from the hour', make: r => { const [h, f] = r.pick(HOUR.slice(1, 6)), s = r.int(12, 60), v = s / f; return { q: `The milk was gone at ${h}:00, after ${s} cartons. On normal days, ${pc(f)} of the milk is sold by then. What is the estimated demand of the day? One decimal.`, num: v, tol: .06, hint: `${s} cartons are ${pc(f)} of the day.`, steps: [`$${s} / ${f} = ${num(v, 1)}$ cartons`, `So about ${num(v - s, 1)} were missed`] }; } },
    { s: 'Where do the customers go?', make: r => { const n = r.int(4, 40) * 10, m = r.pick([5, 8, 12]), v = n * .4 * m; return { q: `${n} customers find an empty shelf. By the study, 31% buy in another store and 9% do not buy at all. The profit per piece is ${m} thousand VND. How much profit does the <b>store</b> lose, in thousand VND, if all others buy something with the same profit or come back?`, num: v, tol: .6, hint: 'For the store, 31% + 9% of the customers are lost.', steps: [`$${n} \\times 0.40 = ${num(n * .4)}$ customers`, `$${num(n * .4)} \\times ${m} = ${num(v)}$`] }; } },
    { s: 'The need for a part', make: r => { const a = r.int(20, 90), b = r.int(20, 90), x = r.int(1, 4), y = r.int(2, 6), v = a * x + b * y; return { q: `The plan is ${a} tables of type A and ${b} of type B. A needs ${x} drawer${x > 1 ? 's' : ''}, B needs ${y}. How many drawers are needed?`, num: v, tol: .1, hint: 'Multiply for each type, then add.', steps: [`$${a} \\times ${x} + ${b} \\times ${y} = ${a * x} + ${b * y} = ${v}$`] }; } },
    { s: 'Two levels', make: r => { const p = r.int(10, 60), a = r.int(2, 4), b = r.int(2, 6), c = r.int(1, 8), v = p * (a * b + c); return { q: `A shelf has ${a} doors and ${c} loose screw${c > 1 ? 's' : ''}. Each door has ${b} screws of the same kind. How many screws are needed for ${p} shelves?`, num: v, tol: .1, hint: 'First the screws of one shelf, then all shelves.', steps: [`One shelf: $${a} \\times ${b} + ${c} = ${a * b + c}$ screws`, `$${p} \\times ${a * b + c} = ${v}$`] }; } },
    { s: 'With damaged parts', make: r => { const n = r.int(10, 90) * 10, s = r.pick([2, 3, 5, 8, 10, 20]), v = Math.ceil(n / (1 - s / 100) - 1e-9); return { q: `You need ${n} good parts. ${s}% break during the work. How many must you buy? Round up.`, num: v, tol: .1, hint: `$x \\times ${num(1 - s / 100, 2)} = ${n}$`, steps: [`$${n} / ${num(1 - s / 100, 2)} = ${num(n / (1 - s / 100), 2)}$`, `Rounded up: ${v}. With ${n} × ${num(1 + s / 100, 2)} you would have too few`] }; } },
    { s: 'The spread that a batch creates', make: r => { const d = r.int(2, 12) * 10, n = r.int(2, 8), Q = d * n, v = Math.sqrt(d * (Q - d)); return { q: `Customers take ${d} pieces every week, always the same. Production makes ${Q} at once, every ${n} weeks. What is the standard deviation of the weekly need for the parts, with one part per piece? One decimal.`, num: v, tol: .06, hint: '$\\text{Var} = d\\,(Q - d)$', steps: [`$${d} \\times (${Q} - ${d}) = ${num(d * (Q - d))}$`, `$\\sqrt{${num(d * (Q - d))}} = ${num(v, 1)}$. All of it comes from the batch`] }; } },
    { s: 'Average demand interval', make: r => { const a = Array.from({ length: 10 }, () => r.int(0, 2) ? 0 : r.int(2, 12)); if (!a.some(x => x)) a[3] = 5; const k = a.filter(x => x).length, v = 10 / k; return { q: `Demand in ten weeks: ${a.join(', ')}. What is the ADI? Two decimals.`, num: v, tol: .006, hint: 'Weeks divided by weeks with demand.', steps: [`Demand in ${k} of 10 weeks`, `$10/${k} = ${num(v, 2)}$`, v < 1.32 ? 'Below 1.32: it sells almost always' : 'Above 1.32: it sells only now and then'] }; } },
    { s: 'Spread of the sizes', make: r => { const m = r.int(5, 12), k = r.int(1, 4), a = [m - k, m, m + k, 0, 0].sort(() => r.int(0, 1) - .5), v = 2 * k * k / 3 / m / m; return { q: `Demand in five weeks: ${a.join(', ')}. What is $\\text{CV}^2$ of the weeks <b>with</b> demand? Divide by n. Three decimals.`, num: v, tol: .0011, hint: 'Leave out the zeros. Variance divided by the square of the mean.', steps: [`Sizes: ${a.filter(x => x).join(', ')}, mean ${m}`, `Variance: $(${k * k} + 0 + ${k * k})/3 = ${num(2 * k * k / 3, 3)}$`, `$${num(2 * k * k / 3, 3)}/${m * m} = ${num(v, 3)}$`] }; } },
    { s: 'A longer period', make: r => { const p = r.pick([.2, .25, .3, .4, .5, .6]), k = r.pick([2, 3, 4]), v = 1 / (1 - (1 - p) ** k); return { q: `A product sells in a week with the chance ${pc(p)}, independent of the other weeks. What is its ADI if you count in periods of ${k} weeks? Two decimals.`, num: v, tol: .006, hint: `Chance of at least one sale: $1 - ${num(1 - p, 2)}^${k}$`, steps: [`$1 - ${num(1 - p, 2)}^${k} = ${num(1 - (1 - p) ** k, 4)}$`, `$1/${num(1 - (1 - p) ** k, 4)} = ${num(v, 2)}$. By weeks it is ${num(1 / p, 2)}`] }; } },
    { s: 'Profit of a customer', make: r => { const O = r.int(4, 60), l = r.int(3, 30), L = O * l, V = O * r.int(10, 60) * 10, v = .3 * V - 40 * O - 2 * L; return { q: `A customer bought for ${fmt(V)} pounds in ${O} orders with ${fmt(L)} lines. Margin 30%, 40 pounds per order, 2 per line. What is the profit? Use a minus sign for a loss.`, num: v, tol: .6, hint: '$0.3V - 40\\,O - 2L$', steps: [`$${num(.3 * V)} - ${num(40 * O)} - ${num(2 * L)} = ${num(v)}$ pounds`] }; } },
    { s: 'The smallest order that pays', make: r => { const m = r.pick([.2, .25, .3, .4]), a = r.int(4, 14) * 5, b = r.pick([1, 1.5, 2, 3]), l = r.int(2, 25), v = (a + b * l) / m; return { q: `An order costs ${a} and each line ${b} more. The margin is ${pc(m)}. From which value on does an order with ${l} lines pay? One decimal.`, num: v, tol: .06, hint: '$v = \\frac{a + b\\,\\ell}{m}$', steps: [`Costs: $${a} + ${b} \\times ${l} = ${num(a + b * l, 1)}$`, `$${num(a + b * l, 1)} / ${m} = ${num(v, 1)}$`] }; } },
    { s: 'Send the customer away?', make: r => { const g = r.int(8, 40) * 100, c = g + r.int(1, 9) * 100, a = r.int(3, 9) / 10, v = a * c - g; return { q: `A group of customers brings a margin of ${fmt(g)}. The report gives it costs of ${fmt(c)}, but only ${pc(a)} of them are avoidable. By how much does the profit of the company change if you drop the group? Use a minus sign if it falls.`, num: v, tol: .6, hint: 'You save the avoidable costs, and you lose the margin.', steps: [`Saved: $${num(a, 1)} \\times ${num(c)} = ${num(a * c)}$`, `Lost: ${fmt(g)}`, `$${num(a * c)} - ${num(g)} = ${num(v)}$. The report promised +${fmt(c - g)}`] }; } },
    { s: 'Fewer, larger orders', make: r => { const O = r.int(5, 20) * 10, k = r.pick([2, 3, 4]), a = r.pick([15, 20, 25, 40]), v = (O - O / k) * a; return { q: `A customer places ${O} orders a year. An order costs ${a} that would really disappear. How much do you save in a year, if he puts ${k} orders into one? The lines stay the same. Round to whole numbers.`, num: v, tol: .6, hint: `${O} orders become ${O} / ${k}.`, steps: [`$${O} - ${num(O / k, 1)} = ${num(O - O / k, 1)}$ orders less`, `$${num(O - O / k, 1)} \\times ${a} = ${num(v)}$`] }; } },
    { s: 'Baseline and multiple', make: r => { const b = r.int(20, 80) * 10, a = [b - r.int(1, 9) * 5, b, b + r.int(1, 9) * 5, b - r.int(1, 9) * 5, b + r.int(10, 40) * 10], s = b * r.int(25, 80) / 10; return { q: `Five weeks without a promotion: ${a.join(', ')}. The promotion week sold ${fmt(s)}. Take the <b>median</b> as the baseline. What is the multiple? One decimal.`, num: s / med(a), tol: .051, hint: 'Sort the five weeks and take the one in the middle.', steps: [`Sorted: ${[...a].sort((x, y) => x - y).join(', ')}. Median ${med(a)}`, `$${num(s)} / ${med(a)} = ${num(s / med(a), 1)}$`] }; } },
    { s: 'The needed multiple', make: r => { const m = r.pick([25, 30, 35, 40, 50]), d = r.pick([5, 10, 15, 20].filter(x => x < m - 4)), v = m / (m - d); return { q: `The margin is ${m}% of the price. You cut the price by ${d}%, and your cost stays the same. How many times the normal sales do you need, to keep the profit? Two decimals.`, num: v, tol: .006, hint: '$\\frac{m}{m - d}$', steps: [`Profit per piece: from ${m} to ${m - d}, if the old price is 100`, `$${m}/${m - d} = ${num(v, 2)}$`] }; } },
    { s: 'Profit of a promotion', make: r => { const Q = r.int(10, 50) * 10, u0_ = r.int(8, 20), u1 = r.int(2, u0_ - 3), k = r.int(15, 60) / 10, v = Q * k * u1 - Q * u0_; return { q: `Normal week: ${Q} pieces with a profit of ${u0_} each. Promotion week: ${num(k, 1)} times as many pieces, with a profit of ${u1} each. By how much does the profit of the week change? Use a minus sign if it falls.`, num: v, tol: .6, hint: '$Q_1 u_1 - Q_0 u_0$', steps: [`Promotion: $${num(Q * k)} \\times ${u1} = ${num(Q * k * u1)}$`, `Normal: $${Q} \\times ${u0_} = ${num(Q * u0_)}$`, `Change: ${num(v)}. The needed multiple was ${num(u0_ / u1, 2)}`] }; } },
    { s: 'The supplier pays a part', make: r => { const p = r.pick([50, 60, 80, 100]), c = p * r.pick([.6, .7]), d = r.pick([10, 20]), s = r.pick([5, 10, 15]), u0_ = p - c, u1 = p * (1 - d / 100) - c * (1 - s / 100), v = u0_ / u1; return { q: `Price ${p}, purchase price ${num(c)}. In the promotion, the price falls by ${d}% and your purchase price by ${s}%. How many times the normal sales do you need? Two decimals.`, num: v, tol: .006, hint: 'Calculate the profit per piece before and during the promotion.', steps: [`Before: $${p} - ${num(c)} = ${num(u0_)}$`, `During: $${num(p * (1 - d / 100), 1)} - ${num(c * (1 - s / 100), 2)} = ${num(u1, 2)}$`, `$${num(u0_)} / ${num(u1, 2)} = ${num(v, 2)}$`] }; } },
    { s: 'What is really new?', make: r => { const l = r.int(10, 90) * 100, c = r.int(20, 50), f = r.int(5, 25), v = l * (100 - c - f) / 100; return { q: `The lift of a promotion is ${fmt(l)} pieces. ${c}% were taken from other products of the store, ${f}% from later weeks. How many pieces are really new for the store?`, num: v, tol: .6, hint: `$100 - ${c} - ${f}$ percent`, steps: [`$100 - ${c} - ${f} = ${100 - c - f}\\%$`, `$${num(l)} \\times ${num((100 - c - f) / 100, 2)} = ${num(v)}$`] }; } },
    { s: 'The whole balance', make: r => { const Q = r.int(10, 40) * 10, k = r.int(3, 7), a = r.int(10, 18), b = r.int(4, 8), c = r.pick([.2, .3, .4]), f = .1, o = r.int(8, 14), D = Q * (k - 1), v = Q * k * b - Q * a - c * D * o - f * D * a; return { q: `Normal: ${Q} pieces with ${a} profit. Promotion: ${Q * k} pieces with ${b} profit. ${pc(c)} of the lift come from other products (profit ${o} each), 10% from later weeks of the same product (profit ${a}). What is the change of the total profit? Use a minus sign for a loss.`, num: v, tol: .6, hint: '$Q_1u_1 - Q_0u_0 - c\\,\\Delta Q\\,u_o - f\\,\\Delta Q\\,u_0$', steps: [`This product: $${Q * k * b} - ${Q * a} = ${Q * k * b - Q * a}$`, `Lift: $${Q * k} - ${Q} = ${D}$ pieces`, `Other products: $${num(c, 1)} \\times ${D} \\times ${o} = ${num(c * D * o)}$`, `Later weeks: $0.1 \\times ${D} \\times ${a} = ${num(f * D * a)}$`, `Total: ${num(v)}`] }; } },
    { s: 'Order for a promotion', make: r => { const b = r.int(20, 90), s = r.int(20, 60), a = r.int(20, 45) / 10, t = r.int(2, 5) * 100, v = Math.max(0, b * s * a - t); return { q: `${s} stores sell ${b} pieces each in a normal week. Similar promotions reached ${num(a, 1)} times the normal sales. ${t} pieces are in the central warehouse. How many must you order for the promotion week?`, num: v, tol: 1, hint: 'Baseline of all stores × multiple − stock.', steps: [`Baseline: $${s} \\times ${b} = ${num(s * b)}$`, `Need: $${num(s * b)} \\times ${num(a, 1)} = ${num(s * b * a)}$`, `Minus stock: ${num(v)}`] }; } },
    { s: 'Who comes first?', make: r => { const a = ['A', 'B', 'C'].map(k => [k, r.int(5, 20) * 10, r.int(3, 9) * 10, r.pick([0, 0, 20, 50])]), S = Math.round(sum(a.map(x => x[1])) * r.pick([.5, .6, .7]) / 10) * 10, o = [...a].sort((x, y) => (y[2] + y[3]) - (x[2] + x[3]) || y[1] - x[1]); let left = S, v = 0; const st = o.map(x => { const g = Math.min(left, x[1]); left -= g; v += g * x[2] - (x[1] - g) * x[3]; return `${x[0]} (value $${x[2]} + ${x[3]} = ${x[2] + x[3]}$): gets ${g}, misses ${x[1] - g}`; }); return { q: `${S} pieces are there. ${small(['Customer', 'ordered', 'profit', 'penalty if missing'], a)}What is the best result, profit minus penalties?`, num: v, tol: .6, hint: 'One piece is worth its profit plus the avoided penalty. Start with the highest value.', steps: [...st, `Profit minus penalties: ${fmt(v)}`] }; } },
    { s: 'Orders that lie', make: r => { const x = r.int(4, 40) * 10, s = r.pick([.4, .5, .8, .25]), v = x / s; return { q: `A customer needs ${x} pieces and expects that everybody gets only ${pc(s)} of the order. How many does he order?`, num: v, tol: .6, hint: '$x / r$', steps: [`$${x} / ${s} = ${num(v)}$`, `You see ${num(v / x, 2)} times the real demand`] }; } },
    { s: 'How many to keep back?', make: r => { const d = Array.from({ length: 10 }, () => r.int(2, 30)).sort((a, b) => a - b), H = r.pick([20, 25, 40, 50]), b = r.pick([.25, .35, .45, .55, .65]), l = H * b; let y = 0; while (d.filter(x => x > y).length / 10 >= b) y++; return { q: `Urgent orders in the last 10 weeks, sorted: ${d.join(', ')}. An urgent order brings ${H}, a normal one ${num(l, 2)}. How many pieces should you keep back?`, num: y, tol: .1, hint: `Keep one more as long as $P(D > y) \\ge ${num(b, 2)}$.`, steps: [`Border: $${num(l, 2)}/${H} = ${num(b, 2)}$, so at least ${Math.ceil(b * 10)} of 10 weeks must be higher`, `Above ${y - 1}: ${d.filter(x => x > y - 1).length} weeks. Above ${y}: ${d.filter(x => x > y).length} weeks`, `So keep ${y}`] }; } },
    { s: 'One more piece', make: r => { const H = r.int(4, 12) * 10, p = r.int(2, 9) / 10, l = r.int(1, 5) * 10, v = p * H - l; return { q: `A piece that you keep back is needed with the chance ${pc(p)} and then brings ${H}. Today it brings ${l} for sure. What do you gain on average if you keep it? Use a minus sign for a loss.`, num: v, tol: .06, hint: 'Chance times profit, minus the sure profit.', steps: [`$${num(p, 1)} \\times ${H} = ${num(p * H, 1)}$`, `$${num(p * H, 1)} - ${l} = ${num(v, 1)}$. ${v >= 0 ? 'Keep it' : 'Sell it today'}`] }; } }],
  quiz: [
    { q: 'On 10 days the shelf held 20 pieces, and on 4 of them it was empty in the evening. The average sales were 17. What do you know about the average demand?', opts: [['It was higher than 17', 'On four days the demand was at least 20, and probably more.'], ['It was 17', 'Only if nobody wanted more on the four days.'], ['It was 20', 'This is the stock. On the other days fewer people came.']] },
    { q: 'The rolls were gone at 11:00 after 48 pieces. Normally 40% are sold by then. Estimated demand?', num: 120, tol: .1, hint: '48 is 40% of the day.', why: '$48/0.4 = 120$.' },
    { q: 'Which statement about dependent demand is right?', opts: [['It can be calculated from a plan, even if it looks very irregular', 'The jumps come from batches, and you know the batches.'], ['It is always regular', 'Often the opposite: 0, 0, 0, 400.'], ['It needs the largest safety stock', 'Only the uncertain part needs safety stock.']] },
    { q: 'Customers take 10 pieces a day. Parts are used in batches of 50. What is the variance of the daily need for parts?', num: 400, tol: .5, hint: '$d(Q - d)$', why: '$10 \\times 40 = 400$, so the standard deviation is 20, twice the mean.' },
    { q: 'You need 380 good bottles, and 5% break. How many do you order?', num: 400, tol: .1, hint: 'Divide, do not multiply.', why: '$380/0.95 = 400$.' },
    { q: 'A product had demand in 12 of 48 weeks, always between 9 and 11 pieces. What is it?', opts: [['Intermittent', 'ADI is 4, and the sizes are almost equal.'], ['Lumpy', 'For this, the sizes would have to differ a lot.'], ['Smooth', 'Then it would sell almost every week.']] },
    { q: 'A customer orders for 90 pounds every day. Another one orders for 1,800 pounds once a month. Margin 30%, 40 pounds per order. Who is better for you?', opts: [['The second one', 'He brings $540 - 40 = 500$ a month. The first loses $27 - 40 = -13$ with each order.'], ['The first one, because he buys more in a month', 'He does buy more, about 2,700 pounds. But each order costs more than it brings.'], ['Both are the same', 'The number of orders makes the difference.']] },
    { q: 'A report shows a loss of 20,000 for a group of customers. When is it right to give up this group?', opts: [['If the costs that really disappear are higher than the margin of the group', 'Only avoidable costs count in this decision.'], ['Always, a loss is a loss', 'A part of the costs stays, and others must carry it.'], ['If the group is small', 'Size alone says nothing.']] },
    { q: 'Your margin is 30%. A price cut of 15% needs how many times the normal sales?', num: 2, tol: .01, hint: '$m / (m - d)$', why: '$0.30/0.15 = 2$.' },
    { q: 'A promotion sold 8 times the normal amount. What do you ask first?', opts: [['What was the profit per piece, during the promotion and before?', 'Without it, "8 times" can be a success or a disaster.'], ['Can we repeat it next week?', 'First find out whether you want to.'], ['Which newspaper was it?', 'Useful later, for the next plan.']] },
    { q: 'Why should promotion weeks be marked in the sales data?', opts: [['Because a forecast from unmarked data takes the promotion for normal demand', 'The baseline becomes too high, and the next real promotion looks too small.'], ['Because the law demands it', 'No. Your own planner does.'], ['Because the numbers of these weeks are wrong', 'They are right. They only need an explanation.']] },
    { q: 'In a shortage, everybody gets the same share of the <b>order</b>. What will clever customers do?', opts: [['Order more than they need', 'Then your order book shows fear, and not demand.'], ['Order less', 'Then they would get even less.'], ['Pay more', 'The rule does not reward a higher price.']] },
    { q: 'A piece brings 9 today for sure, or 30 later if somebody asks for it. From which chance on do you keep it? In percent.', num: 30, tol: .1, hint: '$u_L / u_H$', why: '$9/30 = 30\\%$.' }],
  handoff: ['d3', 'You can now see the hidden part of demand, separate what you must forecast from what you can calculate, and judge a customer or a promotion by its profit. The numbers for this work sit in databases. The next lesson, D3, teaches you to get them out yourself, from the same British shop.'],
  figs: {
    censor(b) { figure(b, '28 days of eggs', 'Filled: what was sold. Red: what customers also wanted, and no computer saw.'); let S = 18; const D = EGG.map(x => x.asked), say = el('<p class="say" role="status"></p>'), top = Math.max(...D) + 2, draw = plot(b, 220, w => { const k = (w - 34) / 28, Y = v => 196 - v / top * 180; return D.map((d, i) => `<rect data-k="s${i}" x="${30 + i * k}" y="${Y(Math.min(d, S))}" width="${k - 2}" height="${196 - Y(Math.min(d, S))}" rx="2" fill="var(--teal)" opacity="${d >= S ? 1 : .55}"/>${d > S ? `<rect data-k="m${i}" x="${30 + i * k}" y="${Y(d)}" width="${k - 2}" height="${Y(S) - Y(d)}" rx="2" fill="var(--hot)"/>` : ''}`).join('') + `<path d="M28 ${Y(S)}H${w}" stroke="var(--ink)" stroke-width="2" stroke-dasharray="5 4"/>` + [0, 10, 20, 30].filter(v => v < top).map(v => `<text x="22" y="${Y(v) + 5}" text-anchor="end">${v}</text>`).join(''); }, 'Demand and sales of eggs on 28 days'), o = el('<div></div>');
      const go = () => { draw(); const c = D.filter(d => d < S), all = mean(D.map(d => Math.min(d, S))), calmM = c.length ? mean(c) : 0, t = mean(D); flow(o, hbars([['Average of all sales', all, 'teal'], ['Only days with something left', calmM, 'navy'], ['What customers wanted', t, 'hot']], t * 1.15, 1)); say.innerHTML = `The shelf is empty on <b>${28 - c.length} of 28 days</b>. ${28 - c.length ? `The first estimate misses ${pc((t - all) / t)}, the second ${c.length ? pc((t - calmM) / t) : 'has no days left'}.` : 'Now the computer sees everything.'}`; }; b.append(legend([['Sold', 'var(--teal)'], ['Wanted, but not there', 'var(--hot)']]), o); controls(b, range('Boxes on the shelf in the morning', { min: 10, max: 32, value: S }, v => { S = v; go(); })); b.append(say); go(); },
    explode(b) { figure(b, 'From the plan to the parts', 'Move the plan. Every part follows.'); let s = 60, l = 45; const o = el('<div></div>'), say = el('<p class="say" role="status"></p>'), N = { frame: 'Frames', wheel: 'Wheels', screw: 'Screws' }, go = () => { flow(o, hbars(Object.keys(N).map(k => [N[k], s * BOM.small[k] + l * BOM.large[k], k === 'wheel' ? 'hot' : 'teal', k]), 100 * 22)); say.innerHTML = `Wheels: ${s} × 2 + ${l} × 4 = <b>${fmt(s * 2 + l * 4)}</b>. No forecast was needed.`; }; b.append(o); controls(b, range('Small carts', { min: 0, max: 100, step: 5, value: s }, v => { s = v; go(); }), range('Large carts', { min: 0, max: 100, step: 5, value: l }, v => { l = v; go(); })); b.append(say); go(); },
    lumpy(b) { figure(b, 'What the wheel store sees', 'Customers buy 20 large carts a week. Each cart needs 4 wheels.'); let n = 5; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 210, w => { const k = (w - 44) / 20, Q = 80 * n, Y = v => 176 - v / 860 * 160; return Array.from({ length: 20 }, (_, i) => { const v = i % n === n - 1 ? Q : 0; return `<rect data-k="b${i}" x="${40 + i * k}" y="${Y(v)}" width="${k - 3}" height="${Math.max(2, 176 - Y(v))}" rx="2" fill="var(--teal)"/>`; }).join('') + `<path d="M38 ${Y(80)}H${w}" stroke="var(--hot)" stroke-width="2.500" stroke-dasharray="6 4"/>` + [0, 400, 800].map(v => `<text x="32" y="${Y(v) + 5}" text-anchor="end">${v}</text>`).join('') + [1, 5, 10, 15, 20].map(v => `<text x="${40 + (v - .5) * k}" y="198" text-anchor="middle">${v}</text>`).join(''); }, 'Need for wheels in 20 weeks'); b.append(legend([['Wheels needed in the week', 'var(--teal)'], ['Wheels that customers really use up, 80 a week', 'var(--hot)']])); controls(b, range('Build carts every … weeks', { min: 1, max: 10, value: n }, v => { n = v; go(); })); b.append(say); const go = () => { draw(); const Q = 80 * n, s = Math.sqrt(80 * (Q - 80)); say.innerHTML = `Batch of ${20 * n} carts, ${Q} wheels at once. Standard deviation <b>${fmt(s)}</b>, coefficient of variation ${fmt(s / 80, 1)}. The customers have not changed.`; }; go(); },
    rhythm(b) { figure(b, 'Four real products', 'Pieces ordered in each of 48 weeks, January to the beginning of December 2011.'); let k = 'smooth'; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 200, w => { const p = ex(k), m = Math.max(...p.weeks), c = (w - 44) / 48, Y = v => 172 - v / m * 156; return p.weeks.map((v, i) => `<rect data-k="w${i}" x="${40 + i * c}" y="${Y(v)}" width="${Math.max(1.5, c - 1.5)}" height="${v ? Math.max(2, 172 - Y(v)) : 0}" rx="1.5" fill="var(--teal)"/>`).join('') + `<path d="M38 172H${w}" stroke="var(--line)"/>` + [0, m].map(v => `<text x="32" y="${Y(v) + 5}" text-anchor="end">${fmt(v)}</text>`).join('') + [['Jan', 0], ['Apr', 13], ['Jul', 26], ['Oct', 39]].map(([t, i]) => `<text x="${40 + i * c}" y="193">${t}</text>`).join(''); }, 'Weekly demand of one product'); const go = () => { draw(); const p = ex(k); say.innerHTML = `<b>${esc(p.name.trim())}.</b> Demand in ${p.n} of 48 weeks, on average ${fmt(p.M, 1)} pieces a week.`; }; b.append(seg('Product', [['smooth', 'Lunch bag'], ['erratic', 'Christmas chain'], ['intermittent', 'Candle'], ['lumpy', 'Sombrero']], k, v => { k = v; go(); }), say); go(); },
    map(b) { figure(b, 'Each point is one product', 'Point at a product or tap it. The lines are the borders 1.32 and 0.49.'); const say = el('<p class="say" role="status"></p>'), LX = v => Math.log(v) / Math.log(6.2), LY = v => (Math.log10(Math.max(.05, Math.min(12, v))) + 1.31) / 2.4, pos = w => [p => 46 + LX(p.adi) * (w - 62), p => 262 - LY(p.cv2) * 246]; let W = 600; const go = plot(b, 296, w => { W = w; const [X, Y] = pos(w), x = 46 + LX(1.32) * (w - 62), y = 262 - LY(.49) * 246; return `<path d="M${x} 10V262M44 ${y}H${w - 8}" stroke="var(--ink)" stroke-width="1.500" stroke-dasharray="5 4"/>` + PR.map((p, i) => `<circle data-i="${i}" cx="${X(p).toFixed(1)}" cy="${Y(p).toFixed(1)}" r="4.500" fill="var(--${KIND[kind(p)][1]})" opacity=".6"/>`).join('') + [1, 1.32, 2, 3, 6].map(v => `<text x="${46 + LX(v) * (w - 62)}" y="282" text-anchor="middle">${v}</text>`).join('') + [.1, .49, 2, 10].map(v => `<text x="38" y="${262 - LY(v) * 246 + 5}" text-anchor="end">${v}</text>`).join(''); }, 'Map of 500 products by interval and spread', true); b.append(legend(Object.values(KIND).map(([n, c]) => [n, `var(--${c})`])), say); say.innerHTML = 'Across: average distance between two weeks with demand (ADI). Up: differences between the sizes (CV²).';
      const near = e => { const r = go.host.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, [X, Y] = pos(W); let m = 900, a = null; PR.forEach((p, i) => { const d = (X(p) - x) ** 2 + (Y(p) - y) ** 2; if (d < m) { m = d; a = [p, i]; } }); if (!a) return; $$('circle.pick', go.host).forEach(c => c.classList.remove('pick')); $(`circle[data-i="${a[1]}"]`, go.host)?.classList.add('pick'); say.innerHTML = `<b>${esc(a[0].name.trim())}.</b> ADI ${fmt(a[0].adi, 2)}, CV² ${fmt(a[0].cv2, 2)}: ${KIND[kind(a[0])][0].toLowerCase()}. ${fmt(a[0].M, 1)} pieces a week.`; }; go.host.onpointermove = e => e.pointerType !== 'touch' && near(e); go.host.onclick = near; },
    whale(b) { figure(b, '4,322 customers, the best one first', 'Profit added up, in thousand pounds. The customers are real, the costs are assumptions.'); let a = 40, c = 2; const say = el('<p class="say" role="status"></p>'); let cum = [], tot = 0, peak = 0, at = 0; const calc = () => { const p = prof(a, c).sort((x, y) => y - x); let s = 0; cum = [0]; peak = 0; at = 0; p.forEach((v, i) => { s += v; cum.push(s); if (s > peak) { peak = s; at = i + 1; } }); tot = s; }; calc();
      const draw = plot(b, 260, w => { const X = i => 50 + i / CU.length * (w - 62), lo = Math.min(0, tot), hi = peak * 1.12, st = [100000, 200000, 250000, 500000, 1000000].find(x => hi / x <= 5) || 1000000, Y = v => 226 - (v - lo) / (hi - lo) * 206, pts = Array.from({ length: 121 }, (_, i) => { const j = Math.round(i / 120 * CU.length); return [X(j), Y(cum[j])]; }); return Array.from({ length: Math.floor(hi / st) + 1 }, (_, i) => i * st).map(v => `<path d="M46 ${Y(v)}H${w - 8}" stroke="var(--line)"/><text x="40" y="${Y(v) + 5}" text-anchor="end">${fmt(v / 1000)}</text>`).join('') + `<path data-k="c" d="${line(pts)}" fill="none" stroke="var(--teal)" stroke-width="3"/><circle data-k="p" cx="${X(at)}" cy="${Y(peak)}" r="6.500" fill="var(--hot)"/>` + [0, 1000, 2000, 3000, 4000].map(v => `<text x="${X(v)}" y="248" text-anchor="middle">${fmt(v)}</text>`).join(''); }, 'Cumulative profit of all customers');
      const go = () => { calc(); draw(); say.innerHTML = `The top is reached after <b>${fmt(at)} customers</b>, with ${fmt(peak / 1000)} thousand pounds. The other ${fmt(CU.length - at)} take back ${fmt((peak - tot) / 1000)} thousand. ${tot > 0 ? '' : '<b class="warn">The shop as a whole loses money.</b>'}`; }; controls(b, range('Cost of an order', { min: 10, max: 60, step: 5, value: a }, v => { a = v; go(); }), range('Cost of a line', { min: 0, max: 4, step: .5, value: c, show: v => v.toFixed(1) }, v => { c = v; go(); })); b.append(say); go(); },
    juice(b) { figure(b, 'Minute Maid, 58 stores, 16 weeks', 'Red weeks: the juice was in the newspaper advertisement.'); let k = 'cartons'; const T = { cartons: ['Cartons', 45000, v => v ? fmt(v / 1000) + 'k' : '0'], profit: ['Gross profit', 27000, v => v ? '$' + fmt(v / 1000) + 'k' : '0'] }, say = el('<p class="say" role="status"></p>'), draw = plot(b, 250, w => { const c = (w - 48) / WK.length, [, m, f] = T[k], Y = v => 196 - v / m * 176; return [0, m / 3, 2 * m / 3, m].map(v => `<path d="M44 ${Y(v)}H${w}" stroke="var(--line)"/><text x="40" y="${Y(v) + 5}" text-anchor="end">${f(v)}</text>`).join('') + WK.map((x, i) => { const j = J(x); return `<rect data-k="b${x}" x="${46 + i * c}" y="${Y(j[k])}" width="${c - 3}" height="${196 - Y(j[k])}" rx="3" fill="var(--${j.ad ? 'hot' : 'teal'})"/><text x="${46 + i * c + (c - 3) / 2}" y="214" text-anchor="middle"${w < 500 ? ' style="font-size:10px"' : ''}>${x}</text>${j.ad && w > 500 ? `<text class="b" x="${46 + i * c + (c - 3) / 2}" y="${Math.min(Y(j[k]) - 6, 190)}" text-anchor="middle">${fmt(j.price, 2)}</text>` : ''}`; }).join('') + `<text x="46" y="238">Week</text>`; }, 'Sales of Minute Maid by week'); const go = () => { draw(); say.innerHTML = k === 'cartons' ? `Prices in the five weeks: ${ADS.map(w => fmt(J(w).price, 2)).join(', ')} dollars. Otherwise 2.99.` : '<b>Another picture.</b> Week 49 was the best week for cartons and the worst week for profit.'; }; b.append(seg('Show', [['cartons', 'Cartons'], ['profit', 'Gross profit in dollars']], k, v => { k = v; go(); }), say); go(); },
    shelf(b) { figure(b, 'All eleven juices together', '58 stores. The names are the juices in the advertisement of the week.'); let k = 'profit'; const M = { profit: 56000, cartons: 135000 }, say = el('<p class="say" role="status"></p>'), draw = plot(b, 250, w => { const c = (w - 48) / WK.length, Y = v => 204 - v / M[k] * 184; return [0, .25, .5, .75, 1].map(s => s * M[k]).map(v => `<path d="M44 ${Y(v)}H${w}" stroke="var(--line)"/><text x="40" y="${Y(v) + 5}" text-anchor="end">${v ? fmt(v / 1000) + 'k' : 0}</text>`).join('') + WK.map((x, i) => { const a = J(x)[k], o = other(x, k), X = 46 + i * c; return `<g class="hit" data-w="${x}"><rect data-k="o${x}" x="${X}" y="${Y(o)}" width="${c - 3}" height="${204 - Y(o)}" fill="var(--sky)"/><rect data-k="m${x}" x="${X}" y="${Y(o + a)}" width="${c - 3}" height="${Y(o) - Y(o + a)}" rx="3" fill="var(--${J(x).ad ? 'hot' : 'teal'})"/><rect x="${X}" y="10" width="${c - 3}" height="196" fill="transparent"/><text x="${X + (c - 3) / 2}" y="224" text-anchor="middle"${w < 500 ? ' style="font-size:10px"' : ''}>${x}</text></g>`; }).join(''); }, 'Profit of all juices by week', true); const tell = x => { say.innerHTML = `<b>Week ${x}:</b> ${fmt(shelf(x, 'cartons'))} cartons, ${fmt(shelf(x))} dollars of profit. In the advertisement: ${Real.juice.filter(j => j.week === x && j.ad).map(j => `${BRAND[j.brand]} (${fmt(j.price, 2)})`).join(', ')}.`; }; b.append(legend([['Other juices', 'var(--sky)'], ['Minute Maid', 'var(--teal)'], ['Minute Maid in the advertisement', 'var(--hot)']]), seg('Show', [['profit', 'Gross profit'], ['cartons', 'Cartons']], k, v => { k = v; draw(); }), say); draw.host.onclick = draw.host.onpointerover = e => { const g = e.target.closest('[data-w]'); if (g) tell(+g.dataset.w); }; tell(49); },
    reserve(b) { figure(b, 'How many pumps do you keep back?', 'Average profit of the week, if the last 20 weeks came again. You have 60 pumps.'); let y = 10; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 230, w => { const X = v => 46 + v / 60 * (w - 60), lo = 600, hi = 1100, Y = v => 196 - (v - lo) / (hi - lo) * 180; return [600, 700, 800, 900, 1000, 1100].map(v => `<path d="M44 ${Y(v)}H${w - 10}" stroke="var(--line)"/><text x="38" y="${Y(v) + 5}" text-anchor="end">${fmt(v)}</text>`).join('') + `<path d="${line(Array.from({ length: 61 }, (_, i) => [X(i), Y(gain(i))]))}" fill="none" stroke="var(--teal)" stroke-width="3"/><path data-k="v" d="M${X(y)} 12V196" stroke="var(--hot)" stroke-width="2" stroke-dasharray="4 3"/><circle data-k="d" cx="${X(y)}" cy="${Y(gain(y))}" r="6.500" fill="var(--hot)"/>` + [0, 10, 20, 30, 40, 50, 60].map(v => `<text x="${X(v)}" y="218" text-anchor="middle">${v}</text>`).join(''); }, 'Profit for each number of pumps that are kept back'); const go = () => { draw(); const p = share(y); say.innerHTML = `Keep ${y}: profit <b>${fmt(gain(y))} dollars</b>. The next pump would be needed in ${pc(p)} of the weeks and bring ${fmt(HI * p, 1)} on average. Today it brings ${LO}. ${HI * p >= LO && y < 60 ? 'Keep one more.' : y === bestY ? '<b>Stop here.</b>' : 'You have kept too many.'}`; }; controls(b, range('Pumps kept back', { min: 0, max: 60, value: y }, v => { y = v; go(); })); b.append(say); go(); } } }; }
