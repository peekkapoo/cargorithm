/* S9: the bullwhip effect. The chain of juice is invented. The orange juice of Part 3 is real (store-s3.js, source `dff`). Results called "simulated": 2 million days for one stage, 500,000 days for chains and for orders in lots. */
{ const R = String.raw, MM = Model,
  plain = (x, d = 0) => fmt(x, d).replace(/,/g, '').replace('−', '-'), pc = (x, d = 0) => fmt(x * 100, d) + '%', root = Math.sqrt, { mean, sd } = Stat,
  BULL = (L, p) => 1 + 2 * L / p + 2 * L * L / p / p, SES = (L, a) => 1 + 2 * L * a + 2 * L * L * a * a / (2 - a), SMO = b => b / (2 - b), STK = (b, L = 2) => root((L + 1 + (1 - b) ** 2 / (b * (2 - b))) / (L + 1)),
  JU = [2, 7].map(b => Real.juice.filter(j => j.brand === b)), cv = v => sd(v) / mean(v), calm = v => v.filter(j => !j.ad).map(j => j.cartons), promo = v => v.filter(j => j.ad).map(j => j.cartons), allw = v => v.map(j => j.cartons),
  NAMES = ['Shop', 'Wholesaler', 'Distributor', 'Factory'], COL = ['teal', 'line', 'navy', 'hot'],
  /* Four stages, one week for an order, two weeks for the goods. `rule(i, state)` gives the order. */
  newGame = () => ({ t: 0, inv: [120, 120, 120, 120], back: [0, 0, 0, 0], ship: [[40, 40], [40, 40], [40, 40], [40, 40]], last: [40, 40, 40, 40], F: [40, 40, 40, 40], orders: [[], [], [], []], cost: [0, 0, 0, 0], inc: [0, 0, 0, 0], open: false }),
  DEMAND = t => t < 4 ? 40 : 60,
  begin = g => { g.inc = [DEMAND(g.t), g.last[0], g.last[1], g.last[2]]; for (let i = 0; i < 4; i++) g.inv[i] += g.ship[i].shift(); for (let i = 0; i < 4; i++) { const need = g.inc[i] + g.back[i], s = Math.min(g.inv[i], need); g.inv[i] -= s; g.back[i] = need - s; if (i) g.ship[i - 1].push(s); g.F[i] += .3 * (g.inc[i] - g.F[i]); g.cost[i] += g.inv[i] + 2 * g.back[i]; } g.open = true; return g; },
  close = (g, rule) => { const n = [0, 1, 2, 3].map(i => Math.max(0, Math.round(rule(i, { F: g.F[i], net: g.inv[i] - g.back[i], pipe: g.ship[i].reduce((a, b) => a + b, 0), inc: g.inc[i] })))); g.ship[3].push(n[3]); g.last = n; n.forEach((q, i) => g.orders[i].push(q)); g.t++; g.open = false; return g; },
  FEEL = (th, b = .3) => (i, s) => s.F + b * (120 + th * s.F * 2 - s.net - th * s.pipe),
  play = (W, rule) => { const g = newGame(); while (g.t < W) close(begin(g), rule); return g; },
  tab = (h, rows) => `<div class="scroll"><table><thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
Lessons.s9 = { code: 'S9', title: 'The bullwhip effect', cpim: 4, lead: 'Families buy almost the same amount of juice every week. The factory works at night in March and stands still in April. Nobody has made a mistake. You will prove why this happens, play one seat in the chain yourself, and learn how to calm the wave.', strands: [],
  days: [['A small change goes upstream', ['quiet', 'day10', 'chain', 'drill1'], 60, 'You will follow one small jump through four companies, with paper and pencil.'],
    ['The proof', ['order', 'ratio', 'smooth0', 'drill2'], 65, 'You will derive by how much one careful company makes the orders more irregular.'],
    ['Three more causes', ['lots', 'promo', 'fear', 'drill3'], 65, 'You will calculate the effect of lots, look at real promotions, and see how a shortage creates false demand.'],
    ['Show me what you sell', ['share', 'kl', 'stillnot', 'drill4'], 60, 'You will prove what shared data can do, and what it can never do.'],
    ['Play your seat', ['game', 'pipe', 'fault', 'drill5'], 65, 'You will manage one of four companies for 24 weeks, and learn which goods people forget.'],
    ['Calm the wave', ['damp', 'trade', 'cures', 'drill6'], 65, 'You will derive a rule that makes orders smoother than the demand, and its price.'],
    ['Is it real?', ['evidence', 'gauge', 'who', 'report', 'drill7'], 60, 'You will compare the theory with large studies, and measure the effect without fooling yourself.']],
  sections: [
  /* ================= Part 1 ================= */
  { id: 'quiet', lens: 'sc', title: 'The most boring product in the shop', html: R`
<p>Juice for breakfast. No fashion, no season, no news. A family that drinks one bottle a week will drink one bottle next week. So a juice factory should have an easy life: the same amount every day.</p>
<p>It has not. Last month it worked on two Sundays. This month half of the machines stand still. The manager is angry with "the customers, who cannot make up their minds". But if you look at the tills of the shops, you see a nearly flat line.</p>
<p>Between the family and the factory there are three companies: the shop, a wholesaler and a distributor. Each one orders from the next. The orders become more irregular with each step. This is called the [[bullwhip effect::Orders vary more and more, the further you go from the customer to the source]], after the whip of a cowboy: a small movement of the hand, a large one at the end.</p>
<p>In S17 you learned what irregular orders cost: queues, overtime, stock and empty hours. So the question is worth money. And the surprising thing is: you can produce the whole effect with companies that all behave <b>carefully</b>.</p>
<div data-ask="0"></div>` },
  { id: 'day10', lens: 'math', title: 'Day 10 at the shop', html: R`
<p>The shop sells 100 bottles a day. Its order needs 2 days to arrive. It follows the rule from S7: keep the position at a target that covers the lead time. For the forecast it takes the average of the last 5 days. (We leave out the safety stock. It would not change the result.)</p>
<p>On day 10 the customers buy 110. From now on they buy 110 every day. What does the shop order in the evening?</p>
<ul><li>The 5-day average rises from 100 to $\frac{4 \cdot 100 + 110}{5} = 102$.</li><li>The target rises from $2 \cdot 100 = 200$ to $2 \cdot 102 = 204$.</li><li>So the shop orders the 110 that were sold, <b>plus 4</b> to fill up to the new target: <b>114</b>.</li></ul>
<p>There is nothing wrong with it. If the demand has really grown, more stock is needed. But look at it from the wholesaler's side. He does not see 110 customers and 4 for the shelf. He sees one number: 114. "Growth of 14%!"</p>
<p>And he does the same. His average rises to 102.8, his target to 205.6, and he orders $114 + 5.6 = 119.6$. The distributor sees 119.6 and orders 127.4. The factory gets 127.4 and wonders what is going on.</p>
<p>10% at the till, 27% at the factory. And a week later everything falls, because the extra bottles for the shelves are ordered only <b>once</b>.</p>
<div data-ask="1"></div>` },
  { id: 'chain', lens: 'data', title: 'Watch the whole chain', html: R`
<div data-fig="step"></div>
<p>Follow the red line. It jumps up, and then it falls <b>below</b> the new demand, before it becomes calm. The factory hires people and sends them home again. Nothing has happened except one small step at the till.</p>
<p>Change the lead time and the number of days in the average. With a lead time of 4 days the wave is much larger. With an average over 15 days it is much smaller.</p>
<p>In one step, the jump is multiplied by $1 + \frac{L}{p}$: once for the demand itself, and $\frac{L}{p}$ for the new target. With $L = 2$ and $p = 5$ this is 1.4. After three companies: $10 \cdot 1.4^3 = 27.4$. A factor that is applied again and again is the most dangerous thing in mathematics (T2).</p>
<div data-ask="2"></div>` },
  { id: 'drill1', lens: 'math', title: 'Practice: the first jump', html: R`<div data-drills="0-4"></div>` },
  /* ================= Part 2 ================= */
  { id: 'order', lens: 'math', title: 'What is really in an order', html: R`
<p>One jump is an example. Now we want a law for demand that goes up and down at random, like real demand.</p>
<p>Let $D_t$ be the demand of day $t$, and $F_t$ the forecast after this day. The target is $S_t = L\,F_t$. At the end of each day the company orders what was sold, plus the change of the target:</p>
$$q_t = D_t + L\,(F_t - F_{t-1})$$
<p>With an average over $p$ days, one new day comes in and the oldest one goes out: $F_t - F_{t-1} = \frac{D_t - D_{t-p}}{p}$. Put it in:</p>
$$q_t = \Big(1 + \frac{L}{p}\Big) D_t - \frac{L}{p}\,D_{t-p}$$
<p>Read this formula slowly. The order contains the demand of today, but <b>too much</b> of it. And it takes back a piece of a day that is long gone. With $L = 2$, $p = 5$: 1.4 times today, minus 0.4 times the day five days ago. The company is always correcting its own correction.</p>
<div data-ask="3"></div>` },
  { id: 'ratio', lens: 'math', title: 'The size of the wave', html: R`
<p>If the days are independent with the variance $\sigma^2$, T5 gives the variance of the order at once. Each factor goes in with its square:</p>
$$\text{Var}(q) = \Big(1 + \frac{L}{p}\Big)^2\sigma^2 + \Big(\frac{L}{p}\Big)^2\sigma^2$$
$$\boxed{\;\frac{\text{Var}(q)}{\text{Var}(D)} = 1 + \frac{2L}{p} + \frac{2L^2}{p^2}\;} \qquad\blacksquare$$
<p>This number is the [[bullwhip ratio::Variance of the orders that a company sends, divided by the variance of the demand that it receives. Above 1: it makes the flow more irregular]]. Chen, Drezner, Ryan and Simchi-Levi proved it in a more general model, as a lower limit: with safety stock it can only be larger. {{c00}}</p>
<div data-fig="ratio"></div>
<p>Look at the formula: every term is positive. So for <b>every</b> lead time above 0 and every finite $p$, the ratio is above 1. There is no clever choice of $p$ that removes it. The only ways out are $L \to 0$ or $p \to \infty$.</p>
<p>And $p \to \infty$ means: never change the forecast. If the demand is really only noise around 100, this is exactly right! The best forecast is 100, always, and then $q_t = D_t$. The wave comes from <b>believing in noise</b>. But if the demand has really changed, somebody who never changes his forecast runs out of juice. This is the old conflict from S6.</p>
<div data-ask="4"></div>` },
  { id: 'smooth0', lens: 'math', title: 'And with smoothing?', html: R`
<p>Most systems use exponential smoothing, not a moving average. Is it better? Do the same with $F_t = F_{t-1} + \alpha(D_t - F_{t-1})$:</p>
$$q_t = D_t + L\alpha\,(D_t - F_{t-1}) = (1 + L\alpha)\,D_t - L\alpha\,F_{t-1}$$
<p>$F_{t-1}$ was made from older days, so it is independent of $D_t$. In S6 you found its variance, $\frac{\alpha}{2 - \alpha}\,\sigma^2$. So</p>
$$\frac{\text{Var}(q)}{\sigma^2} = (1 + L\alpha)^2 + L^2\alpha^2\,\frac{\alpha}{2 - \alpha} = \boxed{\;1 + 2L\alpha + \frac{2L^2\alpha^2}{2 - \alpha}\;}$$
${tab(['Lead time', 'α', 'Formula', 'Simulated, 2 million days'], [[2, .2, '1.98'], [4, .2, '3.31'], [2, .4, '3.40']].map(([L, a, s]) => [L + ' days', a, fmt(SES(L, a), 2), s]))}
<p>The same picture. A fast forecast (large $\alpha$) and a long lead time make the wave. And both appear only as the product $L\alpha$. So a company with a long lead time <b>must</b> use a slower forecast, if it does not want to shake its suppliers. Nobody tells planners this.</p>
<p>Dejonckheere and colleagues showed that this is no weakness of one method. In a rule that always fills up to a target, the effect is guaranteed, whatever forecast you use. {{dej}} In Part 6 we change the rule itself.</p>
<div data-ask="5"></div>` },
  { id: 'drill2', lens: 'math', title: 'Practice: the ratio', html: R`<div data-drills="4-9"></div>` },
  /* ================= Part 3 ================= */
  { id: 'lots', lens: 'math', title: 'Everybody orders on Monday', html: R`
<p>Lee, Padmanabhan and Whang described four causes of the effect. {{l97}} The forecast was the first one. The second are <b>lots</b>. A shop does not order every day. It waits until a truck is full, and orders once in 5 days.</p>
<p>Take one shop with the demand $\mu = 100$ and $\sigma = 20$ per day. On one day of five it orders the sum of 5 days, otherwise nothing. The average order per day is still 100. For the variance use $E(q^2) - \mu^2$ (T5). With $T$ days between orders:</p>
$$E(q^2) = \frac{1}{T}\Big(T\sigma^2 + T^2\mu^2\Big) \quad\Rightarrow\quad \text{Var}(q) = \sigma^2 + (T - 1)\,\mu^2$$
<p>Here $400 + 4 \cdot 10{,}000 = 40{,}400$, in place of 400. A hundred times as irregular, although the customers are perfectly calm.</p>
<p>Now 5 shops. Two worlds:</p>
${tab(['', 'Variance of all orders per day', 'Standard deviation'], [['Customers of all 5 shops', '$5 \\cdot 400 = 2{,}000$', '45'], ['Each shop has its own weekday', '$2{,}000$', '45'], ['All shops order on Monday', '$2{,}000 + 25 \\cdot 40{,}000 = 1{,}002{,}000$', '<b>1,001</b>']])}
<div data-fig="lots"></div>
<p>The lots are the same in both worlds. What makes the difference is only <b>when</b>. If each shop has its own day, the wave disappears completely. This costs one phone call. But look around: planning runs on Friday night, orders go out on Monday morning, invoices at the end of the month. Whole industries breathe in the same rhythm.</p>
<div data-ask="6"></div>` },
  { id: 'promo', lens: 'data', title: 'The wave that we order ourselves', html: R`
<p>The third cause is the <b>price</b>. Here is real orange juice from a supermarket chain in Chicago, 16 weeks, cartons per week. {{dff}}</p>
<div data-fig="promo"></div>
<p>Brand 7 sells ${fmt(mean(calm(JU[1])))} cartons in a normal week, and hardly changes: its coefficient of variation is ${fmt(cv(calm(JU[1])), 2)}. In the weeks with an advertisement and a low price it sells ${fmt(mean(promo(JU[1])))} on average, ${fmt(mean(promo(JU[1])) / mean(calm(JU[1])), 0)} times as much. With these weeks, the coefficient rises to ${fmt(cv(allw(JU[1])), 2)}. Nobody drinks eight times as much juice in one week. People fill their kitchens, or they leave another brand.</p>
<p>The same happens between companies, where it is even stronger. A manufacturer gives 10% off at the end of the quarter. The wholesaler buys for three months. Then he buys nothing for three months. The manufacturer has overtime, then empty halls, and he has <b>paid</b> 10% for it. This is called [[forward buying::Buying much more than needed now, because the price is low now]].</p>
<p>The cure is known: one stable price, every day. It is hard, because each sales manager is measured by his quarter.</p>
<div data-ask="7"></div>` },
  { id: 'fear', lens: 'sc', title: 'Order two, get one', html: R`
<p>The fourth cause is <b>fear</b>. A product becomes scarce. The factory has 150 pieces, and two shops need 100 each. It divides fairly: everybody gets 75% of his order.</p>
<p>Now think like shop A. "If I order 100, I get 75. If I order 200 and B orders 100, then the factory gives $\frac{150}{300} = 50\%$, and I get 100." So A orders 200. B is not stupid and orders 200 too. Now both get 75 again, and the factory sees orders for <b>400</b> pieces where 200 are needed.</p>
<p>What does the factory do? It believes the 400 and builds a second line. When the line is ready, the shops have enough, and they cancel the orders that they never needed. This is the [[rationing game::Buyers order more than they need, because they expect to get only a part]]. It happened with computer chips, with masks, with toilet paper.</p>
<p>Notice that the information in the orders is now worthless. In the first three causes, the orders were a distorted picture of the demand. Here they are a <b>lie</b>, and the factory's own rule invited it.</p>
<p>So change the rule. Divide the scarce goods by what each shop has <b>sold</b> in the past, not by what it orders now. Then a large order brings nothing, and the truth comes back.</p>
<div data-ask="8"></div>` },
  { id: 'drill3', lens: 'math', title: 'Practice: lots, prices, shortages', html: R`<div data-drills="9-13"></div>` },
  /* ================= Part 4 ================= */
  { id: 'share', lens: 'tech', title: 'One table for everybody', html: R`
<p>The wholesaler takes 114 for growth, because he sees only the order of the shop. So show him the till. Every evening the shop sends its <b>sales</b> to all companies of the chain. Each one still replaces what the next company orders, but it makes its <b>forecast</b> from the sales of the shop.</p>
<div data-fig="share"></div>
<p>With $L = 2$ and $p = 5$, the ratios after 1, 2, 3 and 4 companies:</p>
${tab(['Company', '1', '2', '3', '4'], [['Everybody sees only the orders', '2.1', '5.1', '13.5', '<b>37.6</b>'], ['Everybody sees the sales', '2.1', '3.9', '6.3', '<b>9.3</b>']])}
<p>That is a huge difference, and it needs no new machine and no new truck. It needs a file every evening. How does it work in practice? By [[EDI::Electronic data interchange: fixed formats in which companies send orders, sales and invoices to each other automatically]] or a direct connection between the programs, with the same product codes and the same definition of a "day". This last sentence sounds easy, and it is where most projects get stuck. In D4 you saw why.</p>
<div data-ask="9"></div>` },
  { id: 'kl', lens: 'math', title: 'From a product to a sum', html: R`
<p>Why is it so much better? Write the first two companies with the shared forecast $F_t$:</p>
$$q^1_t = D_t + L\,(F_t - F_{t-1}) \qquad\qquad q^2_t = q^1_t + L\,(F_t - F_{t-1}) = D_t + 2L\,(F_t - F_{t-1})$$
<p>The second company adds the <b>same</b> correction once more. After $k$ companies it is there $k$ times. So company $k$ behaves like <b>one single</b> company with the lead time $kL$, and the formula of Part 2 gives</p>
$$\boxed{\;\frac{\text{Var}(q^k)}{\text{Var}(D)} = 1 + \frac{2kL}{p} + \frac{2k^2L^2}{p^2}\;}$$
<p>For $k = 4$: $1 + 3.2 + 5.12 = 9.32$, exactly as in the simulation.</p>
<p>Without shared data, each company makes a new forecast from a signal that is already distorted. The factors <b>multiply</b>. With shared data, the corrections only <b>add up</b>. A sum in place of a product: this is the whole secret.</p>
<p>(Without sharing, the ratio is even larger than $2.12^k$. The orders of the first company are no longer independent from day to day, and the second one takes these patterns for trends as well.)</p>
<div data-ask="10"></div>` },
  { id: 'stillnot', lens: 'sc', title: 'And why it is not 1', html: R`
<p>Even with perfect data, the ratio is 9.3 and not 1. Many projects promised "with shared data, the bullwhip is gone", and then managers were disappointed. Chen and colleagues say it clearly: information reduces the effect, but does not remove it. {{c00}}</p>
<p>The reason is in the formula: $kL$. Each company still has its own lead time, and it still fills its own shelf when the forecast changes. So after sharing data, there are two more steps:</p>
<ul><li><b>Fewer companies.</b> If the factory delivers directly to the warehouse of the shop, $k$ falls from 4 to 2, and the ratio from 9.3 to 3.9.</li><li><b>Fewer decisions.</b> In [[vendor-managed inventory::The supplier sees the stock of the customer and decides himself when and how much to deliver]], the supplier decides about the shelf of the shop. The shop does not order any more. One company, one forecast, one decision less.</li></ul>
<p>Both need trust. The supplier learns how much you sell. He could use it in the next price negotiation. This is why such projects usually fail because of people, and not because of computers. You saw the same with the contracts in S1.</p>
<div data-ask="11"></div>` },
  { id: 'drill4', lens: 'math', title: 'Practice: shared data', html: R`<div data-drills="13-17"></div>` },
  /* ================= Part 5 ================= */
  { id: 'game', lens: 'sc', title: '24 weeks as a distributor', html: R`
<p>Enough formulas. You are now the distributor. You sell to the wholesaler and buy from the factory. You see only what is on your own desk.</p>
<ul><li>An order needs 1 week to reach the next company. The goods need 2 weeks to come back. So what you order today is on your shelf in <b>3 weeks</b>.</li><li>A case on your shelf costs 1 per week. A case that you owe to the wholesaler costs 2 per week.</li><li>The other three companies are played by the computer.</li></ul>
<div data-fig="game"></div>
<p>Play it to the end, and only then read on.</p>` },
  { id: 'pipe', lens: 'data', title: 'What people forget', html: R`
<p>This game is more than sixty years old. Students, managers and professors have played it in thousands of rounds, usually with paper and beer cases. The customers change their demand <b>once</b>. And nearly every time, large waves appear, first too little, then far too much.</p>
<p>Sterman analysed such games and found a pattern. Players look at the empty shelf and order more. The next week the shelf is still empty, so they order more <b>again</b>. They forget the goods that are already on the way. {{ste}} When everything arrives, the shelf overflows.</p>
<p>You can see it in the figure. All four companies follow the same rule: order the forecast, plus 30% of what is missing on the shelf. The slider says how much of the <b>goods on the way</b> they count.</p>
<div data-fig="pipe"></div>
<p>With 0%, the factory jumps from 40 to 178, then to 0 for weeks, while the customers buy a steady 60. With 100%, the peak is 113. Do you recognize it? It is the [[inventory position::Stock on the shelf, plus everything ordered but not yet arrived, minus what is already promised to customers]] from S7. Everybody has learned it, and under pressure everybody forgets it.</p>
<div data-ask="12"></div>` },
  { id: 'fault', lens: 'sc', title: 'It was not my fault', html: R`
<p>After the game, ask the players what the customers did. They draw a wild curve. "The demand was crazy!" Then you show them the truth: 40, and from week 5 on 60. There is usually a long silence.</p>
<p>This is the second finding, and perhaps the more important one. Players see the wave and believe that it comes from <b>outside</b>. They do not notice that they have made it themselves, together. Everybody blames the neighbor.</p>
<p>Are the four causes then not enough? Croson and Donohue took all of them away: a known, stable demand, no lots, no price changes, no shortage. The effect was still there. Players simply gave too little weight to the goods on the way. When everybody could see the stocks of all others, it became better, mostly for the companies far away from the customer. {{crd}}</p>
<p>What does this mean for your company?</p>
<ul><li>A system that always counts the goods on the way is worth a lot, even with a simple rule.</li><li>If a planner orders by hand after a shortage, look at the open orders first, together.</li><li>And before you say "the market is volatile", look at the till.</li></ul>
<div data-ask="13"></div>` },
  { id: 'drill5', lens: 'math', title: 'Practice: goods on the way', html: R`<div data-drills="17-21"></div>` },
  /* ================= Part 6 ================= */
  { id: 'damp', lens: 'math', title: 'Do not close the whole gap', html: R`
<p>Up to now, every company filled up to its target completely, every day. What if it closes only a <b>part</b> $\beta$ of the gap? If 30 bottles are missing, and $\beta = 0.3$, order the average demand plus 9. The rest comes in the next days, if it is still missing then.</p>
<p>Take a stable demand with the average $\mu$ and independent days. Let $x_t$ be the distance of the position from its target, after the order. Each day the demand opens the gap, and the order closes a part of it. With $e_t = D_t - \mu$:</p>
$$x_t = (1 - \beta)\,(x_{t-1} - e_t) \qquad\qquad q_t = \mu - \beta\,(x_{t-1} - e_t)$$
<p>You know this form: it is exponential smoothing. The gap before the order, $g_t = x_{t-1} - e_t$, follows $g_t = (1 - \beta)g_{t-1} - e_t$. In the long run its variance does not change any more, so $V = (1 - \beta)^2 V + \sigma^2$, and</p>
$$V = \frac{\sigma^2}{1 - (1 - \beta)^2} = \frac{\sigma^2}{\beta(2 - \beta)} \quad\Rightarrow\quad \text{Var}(q) = \beta^2 V = \boxed{\;\frac{\beta}{2 - \beta}\,\sigma^2\;} \qquad\blacksquare$$
<p>With $\beta = 1$ (close the whole gap) the ratio is 1. With $\beta = 0.3$ it is <b>0.18</b>. The orders are now much <b>calmer</b> than the demand. The company does not pass the wave on. It swallows it.</p>
<div data-ask="14"></div>` },
  { id: 'trade', lens: 'math', title: 'The price is on the shelf', html: R`
<p>Nothing is free. If the orders do not follow the demand, the shelf must. Its stock now goes up and down more. With the lead time $L$, the stock after a delivery is the old gap minus the demand of $L + 1$ days. Both are independent, so</p>
$$\text{Var}(\text{stock}) = \sigma^2\Big(L + 1 + \frac{(1 - \beta)^2}{\beta(2 - \beta)}\Big)$$
<div data-fig="trade"></div>
${tab(['Part of the gap, β', 'Variance of the orders', 'Safety stock'], [1, .5, .3, .2, .1].map(b => [b, pc(SMO(b)), b === 1 ? '100%' : pc(STK(b))]))}
<p>Read the third line. The orders vary with only 18% of the variance, so 42% of the standard deviation. And the safety stock grows by just <b>15%</b>. This is a very good deal: a little more stock in one place, and calm days for the supplier, the trucks and your own warehouse.</p>
<p>Below $\beta = 0.2$ it becomes expensive. This is the same shape as in S5 and S8: the first steps are nearly free. Dejonckheere and colleagues found such rules with tools from control engineering, the same that keep an airplane in the air. {{dej}}</p>
<div data-ask="15"></div>
<div data-run="0"></div>` },
  { id: 'cures', lens: 'sc', title: 'Which medicine for which cause?', html: R`
<p>First find out which cause you have. A better forecast does nothing against Monday orders. A promotion calendar does nothing against fear.</p>
${tab(['Cause', 'How you recognize it', 'What helps'], [['Forecast and target', 'Orders react to each small change of the sales', 'Shared sales data, slower forecasts, shorter lead times, close only a part of the gap'], ['Lots', 'Orders come on the same days, in full trucks', 'Own day for each customer, mixed trucks, cheaper orders (S5)'], ['Prices', 'Peaks at the end of the quarter, then nothing', 'Stable prices. Contracts over a year with delivery every week'], ['Shortage', 'Orders grow exactly when goods are scarce, and are cancelled later', 'Divide by past sales. Tell customers the truth about the capacity'], ['Forgotten goods on the way', 'New orders although a lot is already open', 'Let the system show the position, not the shelf']])}
<p>Look at the data with two questions. <b>When</b> do the orders come? (Mondays, month-ends: lots and prices.) And do the peaks come <b>after</b> a change in sales, or without any change? If the sales are flat and the orders jump, the reason sits in your own house.</p>
<div data-ask="16"></div>` },
  { id: 'drill6', lens: 'math', title: 'Practice: closing a part of the gap', html: R`<div data-drills="21-25"></div>` },
  /* ================= Part 7 ================= */
  { id: 'evidence', lens: 'data', title: 'What large studies found', html: R`
<p>Up to now you saw a theory, a game and simulations. Does it also happen in the real economy? The honest answer is: often, but not always.</p>
<ul><li>Cachon, Randall and Schmidt looked at whole industries in the USA. Wholesale industries showed the effect. Retail industries in general did not, and most manufacturing industries did not either. Industries with a strong season tend to make the demand <b>calmer</b>. {{ca07}}</li><li>Bray and Mendelson looked at single companies. 65% of them made the flow more irregular, 35% did not. {{b12}}</li></ul>
<p>Why should a company be calmer than its customers? Think of a toy factory. Christmas is known. It would be crazy to make everything in November. So it produces from March on and puts the toys on the shelf. This is a wave that everybody can see coming, and to smooth it is good planning.</p>
<p>The bullwhip effect is about the waves that nobody sees coming. So a study must first take out the season, or it finds nothing.</p>
<div data-ask="17"></div>` },
  { id: 'gauge', lens: 'math', title: 'Three ways to measure it wrongly', html: R`
<p>You want to measure the ratio in your own company: variance of the orders that you send, divided by variance of the orders that you receive. Three traps:</p>
<p><b>1. Different units.</b> You receive bottles and order cases of 12. Then all numbers are 12 times smaller, and the variance 144 times. Use the squared coefficient of variation in place of the variance. It has no unit:</p>
$$\text{ratio} = \frac{c^2_{\text{orders}}}{c^2_{\text{demand}}}$$
<p><b>2. Too large groups.</b> Add up 100 products, and the ups and downs balance each other (T5). In the sum, the forecast noise of each product disappears, and only the common part stays. This is one reason why industries look calmer than companies. Measure where the decision is made: <b>per product, per supplier</b>.</p>
<p><b>3. The wrong period.</b> If you order once a week, then per <b>day</b> the orders look terribly wild, per <b>month</b> perfectly calm. Remember Part 3: on one day of five there is everything, and otherwise nothing. Choose the period that hurts the supplier. If he plans his people per day, measure per day.</p>
<p>So a sentence like "our bullwhip is 2.3" means nothing without three more words: for what, per what, and with or without the season.</p>
<div data-ask="18"></div>
<div data-run="1"></div>` },
  { id: 'who', lens: 'sc', title: 'Who pays, and who can stop it?', html: R`
<p>Here is the difficult part. The factory pays: overtime, empty hours, stock. The shop, which starts the wave, pays almost nothing. It does not even know about it.</p>
<p>So the factory must talk to the shop. And it has something to offer: "If you give me your sales every evening and take a delivery on a fixed day, I save 4% of my costs. You get 1.5% off." Now the shop has a reason. This is the idea of S1 again: first make the cake larger, then divide it.</p>
<p>And you can start with yourself. Every company in the middle is a customer, too. Look at the orders that <b>you</b> send. Are they calmer than those that you receive? If not, begin there, tomorrow, with $\beta = 0.3$. Nobody has to agree.</p>
<div data-ask="19"></div>` },
  { id: 'report', lens: 'sc', title: 'Explain it with one picture', html: R`
<p>For a meeting, draw two lines over the same 52 weeks: what the customers bought, and what we ordered from our supplier. Same product, same scale. Say nothing for ten seconds. This picture is stronger than each formula of this lesson.</p>
<p>Then give the ratio, one cause that you can prove, and one step:</p>
<ol><li>"Our customers vary by 9%, our orders by 31%."</li><li>"Two thirds of it comes from the full trucks on Monday. The order data show it."</li><li>"I propose fixed days for the four largest suppliers, as a test for three months."</li></ol>
<div data-essay="0"></div>
<div data-essay="1"></div>` },
  { id: 'drill7', lens: 'math', title: 'Practice: measure it', html: R`<div data-drills="25-30"></div>` }],
  asks: [
    { q: 'What does the bullwhip effect mean?', opts: [['Orders vary more, the further you go from the customer to the factory', 'The amount may stay the same on average. The variation grows.'], ['Customers buy more and more', 'The average can be completely stable.'], ['Prices rise from step to step', 'It is about amounts.']] },
    { q: 'Demand rises from 200 to 220. $L = 3$ days, average over 10 days. What does the shop order on this day?', num: 226, tol: .01, hint: 'The average rises by 2, the target by $3 \\cdot 2$.', why: '$220 + 6 = 226$.' },
    { q: '$L = 4$ and $p = 8$. By which factor does each company multiply a jump?', num: 1.5, tol: .001, hint: '$1 + \\frac{L}{p}$', why: '1.5. After three companies 3.4 times.' },
    { q: 'Why does the order contain a minus sign, $-\\frac{L}{p} D_{t-p}$?', opts: [['The oldest day leaves the average, and the target goes back', 'What was ordered extra for this day is taken back.'], ['The goods of this day were returned', 'Nothing is sent back. The next order is smaller.'], ['The formula has a mistake', 'Follow one jump over $p$ days and you see it.']] },
    { q: '$L = 3$ and $p = 6$. What is the bullwhip ratio?', num: 2.5, tol: .001, hint: '$\\frac{L}{p} = 0.5$', why: '$1 + 1 + 0.5 = 2.5$.' },
    { q: 'A company with a lead time of 8 weeks uses $\\alpha = 0.5$ "to react quickly". What does its supplier feel?', opts: [['Very wild orders', '$L\\alpha = 4$: the ratio is $1 + 8 + 21 = 30$.'], ['A quick partner', 'He sees every small change eight times.'], ['Nothing', 'He is the one who pays for it.']] },
    { q: 'One shop sells 50 a day without any variation and orders every 4 days. What is the variance of its orders per day?', num: 7500, tol: 1, hint: '$(T - 1)\\mu^2$', why: '$3 \\cdot 2{,}500 = 7{,}500$. Out of nothing.' },
    { q: 'A manufacturer gives a discount in the last week of each quarter. What should he expect in the next weeks?', opts: [['Very few orders', 'The customers have filled their shelves at his expense.'], ['More orders, because customers are happy', 'They are happy, and full.'], ['The same as always', 'Total demand hardly changes, only its time.']] },
    { q: 'During a shortage, the factory divides its goods by the size of the present orders. What is wrong with it?', opts: [['It rewards those who order too much', 'So the orders lose their meaning.'], ['Nothing, it is fair', 'It is fair only as long as nobody thinks.'], ['It is too much work', 'The calculation is easy. The effect is the problem.']] },
    { q: 'What do the companies share in Part 4?', opts: [['The sales at the till', 'So everybody forecasts from the same true signal.'], ['Their prices', 'This is not needed, and often not allowed.'], ['Their warehouses', 'This would be another idea.']] },
    { q: '$L = 1$, $p = 5$, shared data. What is the ratio of the fifth company?', num: 5, tol: .01, hint: '$kL = 5$, so $\\frac{kL}{p} = 1$.', why: '$1 + 2 + 2 = 5$.' },
    { q: 'All companies share the sales, and the orders of the factory still vary more than the sales. Why?', opts: [['Each company still fills its own shelf for its own lead time', 'Information does not make lead times shorter.'], ['The data must be wrong', 'The formula predicts it with perfect data.'], ['Sharing has no effect', 'It fell from 37.6 to 9.3.']] },
    { q: 'You need 50, and 50 are on the way. The shelf is empty. A colleague orders another 50. What happens?', opts: [['In a few weeks there are 50 too many', 'He looked at the shelf and not at the position.'], ['The goods come faster', 'The ship does not care.'], ['Nothing', 'Both orders will arrive.']] },
    { q: 'What did players believe about the customers?', opts: [['That their demand went up and down wildly', 'In truth it changed once.'], ['That it was stable', 'This was true, but hardly anybody believed it.'], ['That it fell', 'It rose once.']] },
    { q: 'A company closes half of the gap each day, $\\beta = 0.5$. Which share of the variance of the demand do its orders have, in percent?', num: 33.3, tol: .4, hint: '$\\frac{0.5}{1.5}$', why: 'One third.' },
    { q: 'Why is $\\beta = 0.3$ often a good choice?', opts: [['The orders become much calmer, and the safety stock grows only a little', '18% of the variance for 15% more safety stock.'], ['It is the cheapest for the own warehouse', 'The own warehouse has a little more stock. The others gain.'], ['It removes every shortage', 'It does not. The safety stock has to do this.']] },
    { q: 'Sales are flat. Orders to the supplier have a peak on the last day of every month. Which cause do you check first?', opts: [['Targets, discounts or a planning run at the end of the month', 'The calendar gives it away.'], ['The forecast method', 'It would not know the end of the month.'], ['The customers', 'Their line is flat.']] },
    { q: 'A toy factory produces evenly from March to November. Is this bad?', opts: [['No, it smooths a season that it knows in advance', 'It pays with stock and saves overtime.'], ['Yes, it ignores the demand', 'It knows it very well.'], ['Yes, this is the bullwhip effect', 'It is the opposite.']] },
    { q: 'Demand: average 50, standard deviation 5. Orders: average 50, standard deviation 15. What is the ratio?', num: 9, tol: .01, hint: 'Square both standard deviations.', why: '$225/25 = 9$.' },
    { q: 'Who usually pays for the wave?', opts: [['The companies far away from the customer', 'So they must offer something to those who start it.'], ['The customer directly', 'In the end a little, through the price.'], ['The company that makes it', 'It often does not even know about it. This is the problem.']] }],
  essays: [
    { q: 'The manager of the juice factory writes: "Our distributor is unreliable. One month he wants everything, the next month nothing. I will introduce a penalty." Answer in 90 to 140 words.', min: 45, answer: R`<p>Dear Ms. Lan, I understand your anger. But before we speak about a penalty, let us look at three lines together: what families buy, what the distributor receives, and what he orders from us. I expect that the first line is almost flat.</p><p>Then he is not unreliable. He reacts to his customers, adds something for his own shelf, and orders full trucks. We add our quarterly discount, which invites him to buy for three months at once.</p><p>A penalty would only make him hide his numbers. I propose something else. We ask for the sales of the shops every week, give him a fixed delivery day, and replace the discount by a stable lower price. If our production becomes calmer, we save overtime and can share it with him. Let us try it with juice for three months.</p>`, points: ['You did not blame the distributor.', 'You compared the orders with the real demand.', 'You named a cause in your own company.', 'You explained why a penalty makes it worse.', 'You proposed a test with a benefit for both.'] },
    { q: 'You played the game. Describe in 60 to 100 words what happened at your seat, and what you would do differently.', min: 30, answer: R`<p>For four weeks nothing happened, and I ordered 40 each time. Then the orders of the wholesaler rose, my shelf became empty, and I got nervous. I ordered 90, and a week later 100, although the first 90 were still on their way.</p><p>Around week 14 everything arrived at once. I had 300 cases on the shelf and ordered nothing for five weeks.</p><p>Next time I would write down each open order, and look at the whole position. I would close only a part of the gap. And I would ask the wholesaler what his customers really buy.</p>`, points: ['You described the moment in which you ordered too much.', 'You mentioned the goods on the way.', 'You did not blame the computer players.', 'You named one concrete rule for the next time.'] }],
  runs: [
    { task: 'Compare two rules for the same demand. Both keep the position near a target. The first one closes the whole gap every day, the second one only the part <code>beta</code>. Complete the order and the new position.', start: R`import numpy as np

rng = np.random.default_rng(3)
demand = rng.normal(100, 10, 200_000)
L = 2                                              # days until an order arrives

def run(beta):
    target = 100 * (L + 1)
    position = target
    orders, positions = [], []
    for d in demand:
        position -= d                              # what was sold today
        gap = target - position - 100              # missing, beyond the normal demand of a day
        order =                                    # the average demand plus a part of the gap
        position =                                 # an order counts at once
        orders.append(order)
        positions.append(position)
    orders, positions = np.array(orders), np.array(positions)
    days = np.convolve(demand, np.ones(L + 1), "valid")          # demand of 3 days in a row
    stock = positions[:-(L + 1)] - days[1:]
    return orders.var() / demand.var(), stock.std()

_, base = run(1)
for beta in (1, 0.5, 0.3, 0.1):
    ratio, spread = run(beta)
    print(f"beta {beta}: orders have {100 * ratio:5.1f}% of the variance, stock spread {100 * spread / base:.0f}%")`, check: R`
a, s = run(0.5)
assert abs(a - 1 / 3) < .01, "Order 100 plus beta * gap. The position grows by the order."
b, u = run(1)
assert abs(b - 1) < .001 and abs(u - 17.3) < .3, "With beta = 1 the order must be exactly the demand of the day."`, hint: '<code>100 + beta * gap</code> and <code>position + order</code>', answer: R`import numpy as np

rng = np.random.default_rng(3)
demand = rng.normal(100, 10, 200_000)
L = 2                                              # days until an order arrives

def run(beta):
    target = 100 * (L + 1)
    position = target
    orders, positions = [], []
    for d in demand:
        position -= d                              # what was sold today
        gap = target - position - 100              # missing, beyond the normal demand of a day
        order = 100 + beta * gap                   # the average demand plus a part of the gap
        position = position + order                # an order counts at once
        orders.append(order)
        positions.append(position)
    orders, positions = np.array(orders), np.array(positions)
    days = np.convolve(demand, np.ones(L + 1), "valid")          # demand of 3 days in a row
    stock = positions[:-(L + 1)] - days[1:]
    return orders.var() / demand.var(), stock.std()

_, base = run(1)
for beta in (1, 0.5, 0.3, 0.1):
    ratio, spread = run(beta)
    print(f"beta {beta}: orders have {100 * ratio:5.1f}% of the variance, stock spread {100 * spread / base:.0f}%")`, done: 'The numbers agree with both formulas. In a real company the average demand changes, so the 100 becomes a slow forecast.' },
    { task: 'Build the chain. <code>stage</code> turns the orders that a company receives into the orders that it sends. The forecast is the average of the last 5 days of the <code>signal</code>. Complete the order, and give each company the right signal.', start: R`import numpy as np

rng = np.random.default_rng(6)
sales = rng.normal(100, 10, 300_000)

def stage(received, signal, L=2, p=5):
    forecast = np.convolve(signal, np.ones(p) / p)[:len(signal)]
    sent = received.copy()
    sent[1:] +=                                    # change of the target since yesterday
    return sent

def chain(companies, shared):
    orders, ratios = sales, []
    for k in range(companies):
        signal =                                   # what does this company forecast from?
        orders = stage(orders, signal)
        ratios.append(round(float(orders[100:].var() / sales.var()), 1))
    return ratios

print("only orders: ", chain(4, shared=False))
print("shared sales:", chain(4, shared=True))`, check: R`
assert abs(chain(1, False)[0] - 2.1) < .11, "The target is L times the forecast. Its change: L * (forecast[1:] - forecast[:-1])."
assert abs(chain(4, True)[3] - 9.3) < .3 and abs(chain(3, False)[2] - 13.5) < .6, "With shared data every company uses the sales, otherwise the orders that it receives."`, hint: '<code>L * (forecast[1:] - forecast[:-1])</code> and <code>sales if shared else orders</code>', answer: R`import numpy as np

rng = np.random.default_rng(6)
sales = rng.normal(100, 10, 300_000)

def stage(received, signal, L=2, p=5):
    forecast = np.convolve(signal, np.ones(p) / p)[:len(signal)]
    sent = received.copy()
    sent[1:] += L * (forecast[1:] - forecast[:-1]) # change of the target since yesterday
    return sent

def chain(companies, shared):
    orders, ratios = sales, []
    for k in range(companies):
        signal = sales if shared else orders       # what does this company forecast from?
        orders = stage(orders, signal)
        ratios.append(round(float(orders[100:].var() / sales.var()), 1))
    return ratios

print("only orders: ", chain(4, shared=False))
print("shared sales:", chain(4, shared=True))`, done: 'From 37.6 to 9.3 by one file every evening. Now try <code>p=20</code> for all companies, without shared data. A slower forecast helps too, and you can do it alone.' }],
  drills: [
    /* Part 1: 0-3 */
    { s: 'The first order', make: r => { const m = r.int(5, 40) * 10, p = r.pick([4, 5, 10, 20]), k = r.int(1, 6), j = p * k, L = r.int(1, 6); return { q: `Demand was ${m} every day. Today it is ${m + j}. The forecast is the average of the last ${p} days, the target ${L} times the forecast. How much does the shop order today?`, num: m + j + L * k, tol: .1, hint: 'Sold today, plus the change of the target.', steps: [`Average: up by $${j}/${p} = ${k}$`, `Target: up by $${L} \\cdot ${k} = ${L * k}$`, `$${m + j} + ${L * k} = ${m + j + L * k}$`] }; } },
    { s: 'One factor per company', make: r => { const L = r.int(1, 6), p = r.pick([4, 5, 8, 10, 20]); return { q: `The lead time is ${L} days, and the forecast is an average over ${p} days. By which factor does one company multiply a sudden jump? Two decimals.`, num: 1 + L / p, tol: .006, hint: '$1 + \\frac{L}{p}$', steps: [`$1 + ${L}/${p} = ${plain(1 + L / p, 2)}$`] }; } },
    { s: 'At the end of the chain', make: r => { const j = r.int(2, 20), f = r.pick([1.2, 1.25, 1.4, 1.5, 2]), k = r.int(2, 5), v = j * f ** k; return { q: `The demand jumps by ${j}. Each company multiplies the jump by ${f}. How large is the jump in the orders of company ${k}? One decimal.`, num: v, tol: .06, hint: 'The factor is applied again and again.', steps: [`$${j} \\cdot ${f}^${k} = ${plain(v, 1)}$`] }; } },
    { s: 'How many bottles only for the shelf?', make: r => { const a = r.int(5, 40) * 10, g = r.int(1, 10) * 5, L = r.int(2, 12); return { q: `Demand rises from ${a} to ${a + g} a day, for good. The target of a company covers ${L} days. How many bottles does it order <b>once</b>, only to raise its stock?`, num: L * g, tol: .1, hint: 'New target minus old target.', steps: [`$${L} \\cdot ${a + g} - ${L} \\cdot ${a} = ${L * g}$`] }; } },
    /* Part 2: 4-8 */
    { s: 'The ratio, moving average', make: r => { const L = r.int(1, 8), p = r.pick([4, 5, 8, 10, 16, 20]), v = BULL(L, p); return { q: `Lead time ${L} days, average over ${p} days. What is the bullwhip ratio? Two decimals.`, num: v, tol: .006, hint: '$1 + \\frac{2L}{p} + \\frac{2L^2}{p^2}$', steps: [`$\\frac{L}{p} = ${plain(L / p, 4)}$`, `$1 + ${plain(2 * L / p, 3)} + ${plain(2 * L * L / p / p, 3)} = ${plain(v, 2)}$`] }; } },
    { s: 'The ratio, smoothing', make: r => { const L = r.int(1, 8), a = r.pick([.1, .2, .25, .4, .5]), v = SES(L, a); return { q: `Lead time ${L} days, exponential smoothing with $\\alpha = ${a}$. What is the bullwhip ratio? Two decimals.`, num: v, tol: .006, hint: '$1 + 2L\\alpha + \\frac{2L^2\\alpha^2}{2 - \\alpha}$', steps: [`$L\\alpha = ${plain(L * a, 2)}$`, `$1 + ${plain(2 * L * a, 2)} + \\frac{${plain(2 * L * L * a * a, 3)}}{${2 - a}} = ${plain(v, 2)}$`] }; } },
    { s: 'What is in the order?', make: r => { const L = r.int(1, 5), p = r.pick([5, 10, 4]), a = r.int(8, 14) * 10, b = r.int(8, 14) * 10, v = (1 + L / p) * a - L / p * b; return { q: `$L = ${L}$, $p = ${p}$. The demand today is ${a}, and ${p} days ago it was ${b}. How much is ordered? One decimal.`, num: v, tol: .06, hint: '$(1 + \\frac{L}{p})D_t - \\frac{L}{p}D_{t-p}$', steps: [`$${plain(1 + L / p, 2)} \\cdot ${a} - ${plain(L / p, 2)} \\cdot ${b} = ${plain(v, 1)}$`] }; } },
    { s: 'Spread of the orders', make: r => { const s = r.int(2, 30), k = r.pick([1.44, 2.25, 4, 6.25, 9, 1.21]); return { q: `The demand has the standard deviation ${s}. The bullwhip ratio is ${k}. What is the standard deviation of the orders? One decimal.`, num: s * root(k), tol: .06, hint: 'The ratio compares variances.', steps: [`$${s} \\cdot \\sqrt{${k}} = ${plain(s * root(k), 1)}$`] }; } },
    { s: 'A shorter lead time', make: r => { const p = r.pick([5, 10, 20]), L = r.int(3, 9), M = r.int(1, L - 1), v = BULL(L, p) - BULL(M, p); return { q: `Average over ${p} days. The lead time falls from ${L} to ${M} days. By how much does the ratio fall? Two decimals.`, num: v, tol: .011, hint: 'Calculate it twice.', steps: [`Before: ${plain(BULL(L, p), 3)}, after: ${plain(BULL(M, p), 3)}`, `Difference: ${plain(v, 2)}`] }; } },
    /* Part 3: 9-12 */
    { s: 'Out of nothing', make: r => { const m = r.int(1, 20) * 10, T = r.pick([2, 4, 5, 7, 10]), s = r.int(0, 3) * 10, v = s * s + (T - 1) * m * m; return { q: `A shop sells ${m} a day${s ? ` with $\\sigma = ${s}$` : ' without any variation'} and orders every ${T} days. What is the variance of its orders per day?`, num: v, tol: 1, hint: '$\\sigma^2 + (T - 1)\\mu^2$', steps: [`$${s * s} + ${T - 1} \\cdot ${m * m} = ${v}$`] }; } },
    { s: 'All on Monday', make: r => { const m = r.int(1, 10) * 10, N = r.int(2, 12), T = 5, v = N * N * (T - 1) * m * m; return { q: `${N} shops sell ${m} a day each, without variation. All of them order once in 5 days, on the same day. What is the standard deviation of all orders per day?`, num: root(v), tol: .6, hint: 'Together they behave like one shop with the whole demand.', steps: [`Together: ${N * m} a day`, `Variance: $4 \\cdot ${N * m}^2 = ${v}$, root: ${root(v)}`] }; } },
    { s: 'The scarce goods', make: r => { const c = r.int(8, 30) * 10, a = r.int(4, 30) * 10, b = r.int(4, 30) * 10, t = a + b, k = Math.min(1, c / t); return { q: `The factory has ${c} pieces and divides them by the size of the orders. Shop A orders ${a}, shop B ${b}. How many does A get? One decimal.`, num: a * k, tol: .06, hint: 'Share of the total, if there is not enough.', steps: [c >= t ? `Enough for all: ${a}` : `$${c} \\cdot ${a}/${t} = ${plain(a * k, 1)}$`] }; } },
    { s: 'Buying ahead', make: r => { const d = r.int(2, 30) * 10, w = r.int(2, 8), p = r.int(5, 40), k = r.pick([5, 8, 10, 12]), h = r.pick([.1, .2, .25, .5]), g = d * w * (p * k / 100), c = d * w * w / 2 * h, v = g - c; return { q: `A wholesaler sells ${d} cases a week. This week the price of ${p} is ${k}% lower. He buys ${w} extra weeks of demand. A case costs ${h} to keep for a week, and on average the extra cases lie for ${w / 2} weeks. What does he gain? One decimal.`, num: v, tol: .11, hint: 'Discount minus the cost of keeping.', steps: [`Discount: $${d * w} \\cdot ${plain(p * k / 100, 2)} = ${plain(g, 1)}$`, `Keeping: $${d * w} \\cdot ${w / 2} \\cdot ${h} = ${plain(c, 1)}$`, `Gain: ${plain(v, 1)}`] }; } },
    /* Part 4: 13-16 */
    { s: 'With shared data', make: r => { const L = r.int(1, 3), p = r.pick([5, 10, 20]), k = r.int(2, 5), v = BULL(k * L, p); return { q: `${k} companies, each with a lead time of ${L} day${L > 1 ? 's' : ''}. All forecast from the sales at the till, with an average over ${p} days. What is the ratio of the last company? Two decimals.`, num: v, tol: .006, hint: `Like one company with the lead time ${k * L}.`, steps: [`$\\frac{kL}{p} = ${plain(k * L / p, 3)}$`, `$1 + ${plain(2 * k * L / p, 3)} + ${plain(2 * (k * L / p) ** 2, 3)} = ${plain(v, 2)}$`] }; } },
    { s: 'What sharing saves', make: r => { const a = r.int(12, 90) / 2, b = +(a * r.pick([.2, .25, .4, .5])).toFixed(2); return { q: `Without shared data the ratio at the factory was ${a}. With it, ${b}. By how many percent did the <b>standard deviation</b> of the orders fall? One decimal.`, num: (1 - root(b / a)) * 100, tol: .11, hint: 'Take the root of both ratios.', steps: [`$\\sqrt{${b}/${a}} = ${plain(root(b / a), 3)}$`, `Fallen by ${plain((1 - root(b / a)) * 100, 1)}%`] }; } },
    { s: 'One company less', make: r => { const L = r.int(1, 3), p = r.pick([5, 10]), k = r.int(3, 5), v = BULL(k * L, p) - BULL((k - 1) * L, p); return { q: `Shared data, ${k} companies, lead time ${L}, average over ${p} days. One company in the middle is left out. By how much does the ratio of the last one fall? Two decimals.`, num: v, tol: .011, hint: `$k = ${k}$ becomes $k = ${k - 1}$.`, steps: [`${plain(BULL(k * L, p), 3)} becomes ${plain(BULL((k - 1) * L, p), 3)}`, `Difference: ${plain(v, 2)}`] }; } },
    { s: 'Extra bottles in the whole chain', make: r => { const g = r.int(1, 10) * 5, L = r.int(1, 5), k = r.int(2, 5); return { q: `The demand rises by ${g} a day, for good. ${k} companies each keep a target of ${L} days. How many bottles must be produced once, only to fill all shelves?`, num: g * L * k, tol: .1, hint: 'One new layer per company.', steps: [`$${k} \\cdot ${L} \\cdot ${g} = ${g * L * k}$`] }; } },
    /* Part 5: 17-20 */
    { s: 'How much is really missing?', make: r => { const T = r.int(8, 30) * 20, s = r.int(0, 8) * 10, b = s ? 0 : r.int(0, 6) * 10, w = r.int(1, 12) * 10, v = Math.max(0, T - (s - b + w)); return { q: `The target for the position is ${T}. On the shelf ${s}, owed to customers ${b}, on the way ${w}. How many do you order to reach the target?`, num: v, tol: .1, hint: 'Position: shelf minus owed plus on the way.', steps: [`Position: $${s} - ${b} + ${w} = ${s - b + w}$`, `$${T} - ${s - b + w} = ${v}$`] }; } },
    { s: 'The forgotten goods', make: r => { const w = r.int(2, 20) * 10, k = r.pick([0, 25, 50, 75]), b = r.pick([.2, .3, .5]); return { q: `${w} cases are on the way. A planner counts only ${k}% of them, and he closes the part ${b} of the gap that he sees. How many cases does he order too much because of this?`, num: w * (1 - k / 100) * b, tol: .06, hint: 'Forgotten cases, times the part of the gap.', steps: [`Forgotten: $${w} \\cdot ${1 - k / 100} = ${w * (1 - k / 100)}$`, `Times ${b}: ${plain(w * (1 - k / 100) * b, 2)}`] }; } },
    { s: 'A week in the game', make: r => { const i = r.int(0, 10) * 10, a = r.int(2, 10) * 10, n = r.int(2, 14) * 10, x = i + a - n, v = x >= 0 ? x : -2 * x; return { q: `You have ${i} cases, ${a} arrive, and ${n} are ordered from you. A case that is left costs 1, a case that you owe costs 2. What does this week cost?`, num: v, tol: .1, hint: 'Is something left, or do you owe something?', steps: [`$${i} + ${a} - ${n} = ${x}$`, x >= 0 ? `${x} left: cost ${v}` : `${-x} owed: cost $2 \\cdot ${-x} = ${v}$`] }; } },
    { s: 'When does it arrive?', make: r => { const t = r.int(1, 20), a = r.int(1, 3), b = r.int(1, 5); return { q: `An order needs ${a} week${a > 1 ? 's' : ''} to reach the supplier, and the goods need ${b} week${b > 1 ? 's' : ''} to come. You order in week ${t}. In which week are the goods on your shelf, if the supplier has enough?`, num: t + a + b, tol: .01, hint: 'Both delays count.', steps: [`$${t} + ${a} + ${b} = ${t + a + b}$`] }; } },
    /* Part 6: 21-24 */
    { s: 'A calm rule', make: r => { const b = r.pick([.1, .2, .25, .3, .4, .5, .6, .8]); return { q: `A company closes the part $\\beta = ${b}$ of the gap each day. The demand is stable, and the days are independent. Which share of the variance of the demand do its orders have, in percent? One decimal.`, num: SMO(b) * 100, tol: .06, hint: '$\\frac{\\beta}{2 - \\beta}$', steps: [`$${b}/${plain(2 - b, 2)} = ${plain(SMO(b) * 100, 1)}\\%$`] }; } },
    { s: 'The order of a calm company', make: r => { const m = r.int(5, 40) * 10, T = m * r.int(2, 5), g = r.int(-6, 10) * 10, b = r.pick([.1, .2, .3, .5]); return { q: `Average demand ${m}. The position is ${g >= 0 ? g + ' below' : -g + ' above'} its target${g === 0 ? ' (so exactly at it)' : ''}. $\\beta = ${b}$. How much is ordered?`, num: m + b * g, tol: .06, hint: 'Average demand plus a part of the gap.', steps: [`$${m} ${g >= 0 ? '+' : '-'} ${b} \\cdot ${Math.abs(g)} = ${plain(m + b * g, 1)}$`] }; } },
    { s: 'More on the shelf', make: r => { const L = r.int(1, 8), b = r.pick([.2, .3, .4, .5]), v = L + 1 + (1 - b) ** 2 / (b * (2 - b)); return { q: `$\\sigma^2 = 1$, lead time ${L} day${L > 1 ? 's' : ''}, $\\beta = ${b}$. What is the variance of the stock? Two decimals.`, num: v, tol: .006, hint: '$L + 1 + \\frac{(1 - \\beta)^2}{\\beta(2 - \\beta)}$', steps: [`$\\frac{${plain((1 - b) ** 2, 2)}}{${plain(b * (2 - b), 2)}} = ${plain((1 - b) ** 2 / (b * (2 - b)), 3)}$`, `$${L + 1} + ${plain((1 - b) ** 2 / (b * (2 - b)), 3)} = ${plain(v, 2)}$`] }; } },
    { s: 'Which β do I need?', make: r => { const k = r.pick([10, 20, 25, 50, 60]), v = 2 * k / 100 / (1 + k / 100); return { q: `The orders should have ${k}% of the variance of the demand. Which $\\beta$ do you need? Three decimals.`, num: v, tol: .0011, hint: 'Solve $\\frac{\\beta}{2 - \\beta} = r$.', steps: [`$\\beta = \\frac{2r}{1 + r} = \\frac{${2 * k / 100}}{${1 + k / 100}} = ${plain(v, 3)}$`] }; } },
    /* Part 7: 25-29 */
    { s: 'From a list', make: r => { const m = r.int(5, 20) * 10, a = r.int(1, 4) * 5, b = a * r.pick([2, 3, 4]); return { q: `Demand of four weeks: ${m - a}, ${m + a}, ${m - a}, ${m + a}. Orders of the same weeks: ${m - b}, ${m + b}, ${m + b}, ${m - b}. What is the bullwhip ratio?`, num: (b / a) ** 2, tol: .01, hint: 'Compare the distances from the average, squared.', steps: [`Distances: ${a} and ${b}`, `$(${b}/${a})^2 = ${(b / a) ** 2}$`] }; } },
    { s: 'Without a unit', make: r => { const m = r.int(5, 40) * 12, c1 = r.pick([.05, .1, .2]), c2 = c1 * r.pick([1.5, 2, 3, 4]); return { q: `Demand: average ${m} bottles, standard deviation ${plain(m * c1, 1)}. Orders: average ${m / 12} cases of 12, standard deviation ${plain(m * c2 / 12, 2)}. What is the ratio of the squared coefficients of variation? Two decimals.`, num: (c2 / c1) ** 2, tol: .06, hint: 'First both coefficients.', steps: [`Demand: $c = ${plain(c1, 3)}$, orders: $c = ${plain(c2, 3)}$`, `$(${plain(c2, 3)}/${plain(c1, 3)})^2 = ${plain((c2 / c1) ** 2, 2)}$`] }; } },
    { s: 'Products added up', make: r => { const n = r.pick([4, 9, 16, 25, 100]), c = r.pick([.2, .4, .5, .8, 1]); return { q: `${n} independent products with the same average have a coefficient of variation of ${c} each. What is the coefficient of variation of their sum? Three decimals.`, num: c / root(n), tol: .0011, hint: '$c/\\sqrt{n}$ (T5)', steps: [`$${c}/${root(n)} = ${plain(c / root(n), 3)}$`] }; } },
    { s: 'What is it worth?', make: r => { const o = r.int(5, 40) * 10, k = r.pick([20, 25, 40, 50]), g = r.pick([25, 30, 50]), v = o * k / 100 * (1 - g / 100); return { q: `Irregular orders cost the factory ${o} million a year. Fixed delivery days would save ${k}% of it. The factory gives ${g}% of the saving to the shop. How many million does it keep? One decimal.`, num: v, tol: .06, hint: 'Saving first, then the share.', steps: [`Saving: $${o} \\cdot ${k / 100} = ${plain(o * k / 100, 1)}$`, `Kept: ${plain(v, 1)}`] }; } },
    { s: 'Per day or per week?', make: r => { const m = r.int(2, 20) * 10; return { q: `A company orders ${5 * m} pieces every Monday, always the same amount, and nothing on the other four working days. What is the standard deviation of its orders per <b>week</b>, and what is it per <b>day</b>? Give the one per day.`, num: 2 * m, tol: .1, hint: 'Per week it is 0. Per day: $\\sqrt{(T - 1)}\\,\\mu$.', steps: [`Average per day: ${m}`, `$\\sqrt{4} \\cdot ${m} = ${2 * m}$`, 'Per week: 0'] }; } }],
  quiz: [
    { q: 'What does the bullwhip ratio compare?', opts: [['The variance of the orders sent with the variance of the demand received', 'Above 1: the company makes the flow more irregular.'], ['The orders with the capacity', 'This would be the utilization.'], ['The average orders with the average demand', 'In the long run both are equal.']] },
    { q: '$L = 2$, $p = 10$. What is the ratio? Two decimals.', num: 1.48, tol: .006, hint: '$1 + 0.4 + 0.08$', why: '1.48.' },
    { q: 'Why does a careful company create a wave?', opts: [['It changes its stock target with each change of the forecast', 'This extra amount is ordered once, but looks like demand.'], ['It makes mistakes when it counts', 'The effect appears with perfect counting.'], ['It wants to hurt its supplier', 'It does not even know about it.']] },
    { q: 'Exponential smoothing with $\\alpha = 0.5$ and $L = 2$. What is the ratio? Two decimals.', num: 4.33, tol: .006, hint: '$1 + 2 + \\frac{2}{1.5}$', why: '4.33.' },
    { q: 'What are the four causes of Lee, Padmanabhan and Whang?', opts: [['Forecasts, lots, prices, shortages', 'Each one needs another medicine.'], ['Customers, shops, trucks, factories', 'These are the places.'], ['Season, trend, noise, luck', 'These belong to the demand.']] },
    { q: 'Ten shops order once a week. When is the flow to the supplier calm?', opts: [['If the shops have different order days', 'The lots balance each other.'], ['If all order on Monday', 'This is the worst case.'], ['If they order larger lots', 'Larger lots are worse.']] },
    { q: 'Shared data, 3 companies, $L = 2$, $p = 6$. What is the ratio of the third one?', num: 5, tol: .01, hint: '$\\frac{kL}{p} = 1$', why: '$1 + 2 + 2 = 5$.' },
    { q: 'What can shared data not do?', opts: [['Remove the effect completely', 'Each company still has its own lead time.'], ['Reduce the effect', 'It reduces it very much.'], ['Help the factory', 'It gains the most.']] },
    { q: 'What do people in the game forget?', opts: [['The goods that are already on the way', 'So they order the same thing twice.'], ['The price', 'It is fixed in the game.'], ['The name of their company', 'Hardly.']] },
    { q: 'A company closes 40% of the gap each day. Which share of the variance do its orders have, in percent?', num: 25, tol: .1, hint: '$0.4/1.6$', why: '25%.' },
    { q: 'What is the price of a calm order rule?', opts: [['A little more safety stock', 'The shelf takes up the waves in place of the supplier.'], ['Worse service for ever', 'Not with the right safety stock.'], ['Higher prices of the supplier', 'He should rather give you a discount.']] },
    { q: 'What did Bray and Mendelson find for single companies?', opts: [['About two of three showed the effect, one of three did not', 'So it is something to measure, not a law.'], ['All of them showed it', '35% did not.'], ['None of them showed it', '65% did.']] },
    { q: 'Demand: average 80, $\\sigma = 8$. Orders: average 80, $\\sigma = 20$. What is the ratio? Two decimals.', num: 6.25, tol: .006, hint: '$(20/8)^2$', why: '6.25.' }],
  handoff: ['d7', 'You have now seen the whole life of an order: how much, when, how safe, and what it does to others. A manager cannot read seven lessons every morning. In D7 you build the one page that he reads.'],
  figs: {
    step(b) { figure(b, 'One small jump', 'Orders per day. The customers buy 100, and 110 from day 10 on.'); let L = 2, p = 5; const say = el('<p class="say" role="status"></p>'), D = Array.from({ length: 41 }, (_, i) => i < 10 ? 100 : 110), draw = plot(b, 300, w => { const F = frame(w, 300, [0, 40, [0, 10, 20, 30, 40], 'day'], [60, 200, [60, 80, 100, 120, 140, 160, 180, 200], 'bottles']), c = MM.chain(D, { L, p }); return F.grid + c.map((v, k) => `<path d="${line(v.map((y, i) => [F.X(i), F.Y(Math.max(60, Math.min(200, y)))]))}" fill="none" stroke="var(--${['soft', 'teal', 'navy', 'hot'][k]})" stroke-width="${k === 3 ? 3.5 : 2.5}"/>`).join(''); }, 'Orders of three companies after a jump'), go = () => { draw(); const c = MM.chain(D, { L, p }), f = 1 + L / p; say.innerHTML = `Each company multiplies the jump by ${fmt(f, 2)}. The orders to the factory rise to <b>${fmt(Math.max(...c[3]))}</b> and then fall to ${fmt(Math.min(...c[3].slice(11)))}.`; }; b.append(legend([['Customers', 'var(--soft)'], ['Shop', 'var(--teal)'], ['Wholesaler', 'var(--navy)'], ['Distributor, to the factory', 'var(--hot)']])); controls(b, range('Lead time in days', { min: 1, max: 4, step: 1, value: L }, v => { L = v; go(); }), range('Days in the average', { min: 4, max: 15, step: 1, value: p }, v => { p = v; go(); })); b.append(say); go(); },
    ratio(b) { figure(b, 'How large is the wave?', 'Bullwhip ratio of one company. Line: formula. Dot: 4,000 simulated days.'); let L = 2, p = 5; const D = MM.customers(4200), say = el('<p class="say" role="status"></p>'), draw = plot(b, 270, w => { const F = frame(w, 270, [2, 30, [5, 10, 15, 20, 25, 30], 'days in the average'], [0, 10, [0, 1, 2, 4, 6, 8, 10], 'ratio']), s = MM.ratios(MM.chain(D, { L, p, stages: 1 }))[1]; return F.grid + `<path d="M${F.X(2)} ${F.Y(1)}H${F.X(30)}" stroke="var(--navy)" stroke-width="2" stroke-dasharray="6 4"/>` + `<path d="${F.curve(x => BULL(L, x))}" fill="none" stroke="var(--teal)" stroke-width="4"/><circle data-k="p" cx="${F.X(p)}" cy="${F.Y(Math.min(10, s))}" r="8" fill="var(--hot)"/>`; }, 'Bullwhip ratio by days in the average'), go = () => { draw(); say.innerHTML = `$L$ = ${L}, $p$ = ${p}: the formula says <b>${fmt(BULL(L, p), 2)}</b>. The line comes close to 1, but never reaches it.`.replace(/\$/g, ''); }; controls(b, range('Lead time in days', { min: 1, max: 8, step: 1, value: L }, v => { L = v; go(); }), range('Days in the average', { min: 3, max: 30, step: 1, value: p }, v => { p = v; go(); })); b.append(say); go(); },
    lots(b) { figure(b, 'Five shops, one supplier', 'All orders per day over six weeks. Each shop sells about 100 a day and orders once in 5 days.'); let m = 's', s = 3; const say = el('<p class="say" role="status"></p>'), run = () => { const r = MM.rng(s * 13 + 1), n = 80, o = Array(n).fill(0); for (let k = 0; k < 5; k++) { let sum = 0; for (let d = 0; d < n; d++) { sum += Math.max(0, 100 + 20 * MM.normal(r)); if (d % 5 === (m === 's' ? 0 : k)) { o[d] += sum; sum = 0; } } } return o.slice(20, 50); }, draw = plot(b, 260, w => { const F = frame(w, 260, [0, 30, [0, 5, 10, 15, 20, 25, 30], 'working day'], [0, 3000, [0, 1000, 2000, 3000], 'pieces ordered']); return F.grid + run().map((v, i) => `<rect data-k="d${i}" x="${F.X(i + .12)}" y="${F.Y(Math.min(3000, v))}" width="${F.X(.76) - F.X(0)}" height="${F.Y(0) - F.Y(Math.min(3000, v))}" fill="var(--${m === 's' ? 'hot' : 'teal'})" opacity=".8"/>`).join('') + `<path d="M${F.X(0)} ${F.Y(500)}H${F.X(30)}" stroke="var(--navy)" stroke-width="2" stroke-dasharray="6 4"/>`; }, 'Orders of five shops'), go = () => { draw(); const v = run(); say.innerHTML = `Average ${fmt(mean(v))} a day, standard deviation <b>${fmt(sd(v))}</b>. The dashed line is what the customers buy.`; }; controls(b, seg('Order days', [['s', 'All on the same day'], ['e', 'Each shop its own day']], 's', v => { m = v; go(); })); b.append(say); go(); },
    promo(b) { figure(b, 'Two brands of orange juice', 'Cartons per week at Dominick\'s, Chicago. Red: weeks with an advertisement.'); let k = 1; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 260, w => { const v = JU[k], top = k ? 32000 : 10000, F = frame(w, 260, [0, 16, [], 'sixteen weeks'], [0, top, [0, top / 4, top / 2, top * 3 / 4, top], 'cartons']); return F.grid + v.map((j, i) => `<rect data-k="w${i}" x="${F.X(i + .12)}" y="${F.Y(j.cartons)}" width="${F.X(.76) - F.X(0)}" height="${F.Y(0) - F.Y(j.cartons)}" fill="var(--${j.ad ? 'hot' : 'teal'})"/>`).join(''); }, 'Weekly sales of a juice brand'), go = () => { draw(); const v = JU[k]; say.innerHTML = `Normal weeks: ${fmt(mean(calm(v)))} cartons, coefficient of variation ${fmt(cv(calm(v)), 2)}. With the ${promo(v).length} advertised weeks: <b>${fmt(cv(allw(v)), 2)}</b>.`; }; controls(b, seg('Brand', [[1, 'Brand 7'], [0, 'Brand 2']], 1, v => { k = +v; go(); })); b.append(say); go(); },
    share(b) { figure(b, 'With and without the sales data', 'Bullwhip ratio of each company. Lead time 2 days, average over 5 days.'); let m = 'n'; const W = [2.12, 5.11, 13.5, 37.6], S = [1, 2, 3, 4].map(k => BULL(2 * k, 5)), box = el('<div></div>'), say = el('<p class="say" role="status"></p>'), go = () => { const v = m === 'n' ? W : S; box.innerHTML = hbars([['Customers', 1, '', 'c'], ...NAMES.map((n, i) => [n, v[i], m === 'n' ? 'hot' : '', n])], 38, 1); say.innerHTML = m === 'n' ? 'Each company forecasts from the orders of the one before. The distortions <b>multiply</b>.' : 'All forecast from the till. The corrections only <b>add up</b>.'; }; controls(b, seg('Forecast from', [['n', 'Orders received'], ['s', 'Sales at the till']], 'n', v => { m = v; go(); })); b.append(box, say); go(); },
    game(b) { figure(b, 'Your seat: the distributor', '24 weeks. A case on the shelf costs 1, a case that you owe costs 2 per week.'); const box = el('<div></div>'), say = el('<p class="say" role="status"></p>'), inp = range('Your order this week', { min: 0, max: 200, step: 5, value: 40 }, () => {}), bt = el('<button type="button" class="go">Send the order</button>'), again = el('<button type="button">Start again</button>'), AI = FEEL(.4), W = 24; let g; const draw = plot(b, 250, w => { const end = g && g.t >= W, F = frame(w, 250, [0, W, [0, 4, 8, 12, 16, 20, 24], 'week'], [0, 200, [0, 50, 100, 150, 200], 'cases ordered']), L = (v, c, s) => v.length > 1 ? `<path d="${line(v.map((y, i) => [F.X(i + .5), F.Y(Math.min(200, y))]))}" fill="none" stroke="var(--${c})" stroke-width="${s}"/>` : ''; return F.grid + (g ? (end ? L(Array.from({ length: W }, (_, t) => DEMAND(t)), 'soft', 3) + L(g.orders[0], 'teal', 2) + L(g.orders[1], 'navy', 2) + L(g.orders[3], 'ink', 1.5) : L(g.seen, 'navy', 2)) + L(g.orders[2], 'hot', 3.5) : ''); }, 'Orders in the game', true), go = () => { draw(); if (g.t >= W) { const v = play(W, (i, s) => i === 2 ? s.F + .3 * (120 + 2 * s.F - s.net - s.pipe) : AI(i, s)); say.innerHTML = `Finished. Your cost: <b>${fmt(g.cost[2])}</b>. A calm rule that counts all goods on the way: ${fmt(v.cost[2])}. The customers bought 40 a week, and 60 from week 5 on. Highest orders: shop ${Math.max(...g.orders[0])}, wholesaler ${Math.max(...g.orders[1])}, you ${Math.max(...g.orders[2])}, factory ${Math.max(...g.orders[3])}.`; bt.disabled = true; box.innerHTML = ''; return; } bt.disabled = false; box.innerHTML = nums([[g.t + 1, 'week'], [g.inc[2], 'ordered from you'], [g.inv[2], 'on your shelf', g.inv[2] ? '' : 'bad'], [g.back[2], 'you owe', g.back[2] ? 'bad' : ''], [fmt(g.cost[2]), 'cost so far']]); say.innerHTML = g.t ? 'You see the orders of the wholesaler and your own. All others appear at the end.' : 'The last weeks were calm: 40 cases each. Two deliveries of 40 are on the way.'; }, start = () => { g = newGame(); g.seen = []; begin(g); g.seen.push(g.inc[2]); go(); }; bt.onclick = () => { const q = +inp.querySelector('input').value; close(g, (i, s) => i === 2 ? q : AI(i, s)); if (g.t < W) { begin(g); g.seen.push(g.inc[2]); } go(); }; again.onclick = start; b.append(box); controls(b, inp, bt, again); b.append(say, legend([['You', 'var(--hot)'], ['Wholesaler', 'var(--navy)'], ['Shop', 'var(--teal)'], ['Factory', 'var(--ink)'], ['Customers', 'var(--soft)']])); start(); },
    pipe(b) { figure(b, 'The forgotten goods', 'Orders of four companies. The customers buy 40, and 60 from week 5 on.'); let th = 0; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 290, w => { const g = play(40, FEEL(th / 100)), F = frame(w, 290, [0, 40, [0, 10, 20, 30, 40], 'week'], [0, 190, [0, 50, 100, 150], 'cases ordered']); return F.grid + `<path d="M${F.X(0)} ${F.Y(40)}H${F.X(4)}V${F.Y(60)}H${F.X(40)}" fill="none" stroke="var(--soft)" stroke-width="3"/>` + g.orders.map((v, k) => `<path d="${line(v.map((y, i) => [F.X(i + .5), F.Y(Math.min(190, y))]))}" fill="none" stroke="var(--${['teal', 'ink', 'navy', 'hot'][k]})" stroke-width="${k === 3 ? 3.5 : 2}"/>`).join(''); }, 'Orders with and without the supply line'), go = () => { draw(); const g = play(40, FEEL(th / 100)), f = g.orders[3]; say.innerHTML = `They count ${th}% of the goods on the way. The factory: highest <b>${Math.max(...f)}</b>, lowest <b>${Math.min(...f.slice(8))}</b> after the peak. All four together pay ${fmt(g.cost.reduce((a, c) => a + c, 0))} in 40 weeks.`; }; b.append(legend([['Customers', 'var(--soft)'], ['Shop', 'var(--teal)'], ['Wholesaler', 'var(--ink)'], ['Distributor', 'var(--navy)'], ['Factory', 'var(--hot)']])); controls(b, range('Goods on the way that they count', { min: 0, max: 100, step: 10, value: th, show: v => v + '%' }, v => { th = v; go(); })); b.append(say); go(); },
    trade(b) { figure(b, 'Calm orders, a little more stock', 'Lead time 2 days. In percent of a company that closes the whole gap every day.'); let be = 30; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 270, w => { const F = frame(w, 270, [5, 100, [20, 40, 60, 80, 100], 'part of the gap that is closed each day', x => x + '%'], [0, 200, [0, 50, 100, 150, 200], 'percent']); return F.grid + `<path d="${F.curve(x => root(SMO(x / 100)) * 100, 5, 100)}" fill="none" stroke="var(--teal)" stroke-width="4"/><path d="${F.curve(x => STK(x / 100) * 100, 5, 100)}" fill="none" stroke="var(--hot)" stroke-width="4"/><circle data-k="a" cx="${F.X(be)}" cy="${F.Y(root(SMO(be / 100)) * 100)}" r="7" fill="var(--teal)"/><circle data-k="b" cx="${F.X(be)}" cy="${F.Y(STK(be / 100) * 100)}" r="7" fill="var(--hot)"/>`; }, 'Spread of orders and safety stock by part of the gap'), go = () => { draw(); say.innerHTML = `Close ${be}% of the gap: the standard deviation of the orders is <b>${pc(root(SMO(be / 100)))}</b>, the safety stock <b>${pc(STK(be / 100))}</b>.`; }; b.append(legend([['Spread of the orders', 'var(--teal)'], ['Safety stock', 'var(--hot)']])); controls(b, range('Part of the gap', { min: 5, max: 100, step: 5, value: be, show: v => v + '%' }, v => { be = v; go(); })); b.append(say); go(); }
  } };
}
