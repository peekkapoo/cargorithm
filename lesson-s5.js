/* S5: order sizes in practice. The 500 products are real (source `ret`, store-s3.js). The desk lamps are the ones of S4, all their costs are invented. Money in thousand VND unless it says pounds. */
{ const R = String.raw,
  plain = (x, d = 0) => fmt(x, d).replace(/,/g, '').replace('−', '-'), T = x => plain(x).replace(/\B(?=(\d{3})+(?!\d))/g, '{,}'),
  pc = (x, d = 0) => fmt(x * 100, d) + '%', { sum } = Stat, root = Math.sqrt,
  /* The lamp: a year, cost of an order, purchase price, rate */
  LD = 36000, LK = 20000, LC = 400, LI = .25, LH = LI * LC, cost = (Q, K = LK, h = LH, D = LD) => K * D / Q + h * Q / 2, eoq = (K, D, h) => root(2 * K * D / h), LQ = eoq(LK, LD, LH), LM = cost(LQ),
  BR = [[1, 400], [5000, 392], [12000, 385]], total = Q => { const c = BR.filter(b => Q >= b[0]).at(-1)[1]; return LD * c + LK * LD / Q + LI * c * Q / 2; },
  /* 500 products: value of a year in pounds */
  V = Real.products.map(p => sum(p.weeks) * p.price * 52 / 48), VR = sum(V.map(root)), VT = sum(V), curve = n => VR * VR / 2 / n, same = wk => [500 * 52 / wk, VT * wk / 52 / 2], [N4, S4] = same(4),
  /* Uneven weeks */
  UD = [40, 10, 60, 30, 5, 55], lot = (d, s, t, K, h = 1) => { let c = K; for (let j = s; j <= t; j++) c += h * (j - s) * d[j]; return c; },
  best = (d, K) => { const F = [0], from = []; for (let t = 0; t < d.length; t++) { let m = Infinity, w = 0; for (let s = 0; s <= t; s++) { const c = F[s] + lot(d, s, t, K); if (c < m - 1e-9) { m = c; w = s; } } F.push(m); from.push(w); } const o = []; for (let t = d.length - 1; t >= 0; t = from[t] - 1) o.unshift([from[t], t]); return [F.at(-1), o, F]; },
  simple = (d, K) => { let i = 0, c = 0; const o = []; while (i < d.length) { let m = i, b = K; while (m + 1 < d.length && lot(d, i, m + 1, K) / (m + 2 - i) <= b) { m++; b = lot(d, i, m, K) / (m + 1 - i); } o.push([i, m]); c += lot(d, i, m, K); i = m + 1; } return [c, o]; },
  fixed = (d, K, Q) => { let I = 0, c = 0; for (const x of d) { while (I < x) { I += Q; c += K; } I -= x; c += I; } return c; },
  tab = (h, rows) => `<div class="scroll"><table><thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
Lessons.s5 = { code: 'S5', title: 'EOQ and lot sizes', cpim: 6, lead: 'You know the formula for one product. A company has thousands of products, suppliers with discounts, machines that must be cleaned, and weeks that are never equal. This lesson turns a formula from 1913 into decisions for all of them.', strands: [],
  days: [['What does one more order cost?', ['lamp', 'count', 'account', 'drill1'], 55, 'You will find the two costs that belong into the formula, and check an order size with one question to the accountant.'],
    ['Rough numbers, good calendar', ['twice', 'calendar', 'drill2'], 50, 'You will prove that order days such as "every 1, 2, 4 or 8 weeks" cost at most 6% more than the perfect plan.'],
    ['500 products and no cost data', ['monthly', 'exchange', 'why', 'price', 'drill3'], 70, 'You will cut the stock of 500 real products by 40% with the same number of orders, without knowing any cost.'],
    ['The supplier offers a discount', ['offer', 'tie', 'rise', 'drill4'], 60, 'You will find the best order size with price steps, and decide how much to buy before a price goes up.'],
    ['When you make it yourself', ['slow', 'setup', 'time', 'drill5'], 60, 'You will derive the lot size of a machine, and calculate what a faster changeover is worth.'],
    ['When every week is different', ['uneven', 'zero', 'table', 'rule', 'drill6'], 70, 'You will prove a surprising property of good plans, and use it to find the best one of 32 plans in a small table.'],
    ['Before you press "order"', ['together', 'doubt', 'whose', 'drill7'], 60, 'You will combine products in one container, test the assumptions, and write a proposal.']],
  sections: [
  /* ================= Part 1 ================= */
  { id: 'lamp', lens: 'sc', title: 'Six thousand lamps, as always', html: R`
<p>You know the lamp importer from S4. He sells ${fmt(LD)} desk lamps a year and orders 6,000 at a time, "as always". A lamp costs 400 thousand VND, and keeping one for a year costs $h = 100$. Each order costs $K = 20{,}000$ thousand VND (20 million), no matter how many lamps are in it.</p>
<p>From T2 you know the answer, and with T8 you can derive it in two lines. The yearly cost that depends on $Q$ is</p>
$$C(Q) = \underbrace{K\,\frac{D}{Q}}_{\text{ordering}} + \underbrace{h\,\frac{Q}{2}}_{\text{holding}} \qquad C'(Q) = -\frac{KD}{Q^2} + \frac{h}{2} = 0 \quad\Rightarrow\quad Q^* = \sqrt{\frac{2KD}{h}}$$
<p>It is a bowl ($C'' = \frac{2KD}{Q^3} > 0$), so this one flat point is the lowest. {{har}} For the lamp: $Q^* = \sqrt{\frac{2 \cdot 20{,}000 \cdot 36{,}000}{100}} = ${T(LQ)}$ lamps. With 6,000 he pays ${fmt(cost(6000))}, with ${fmt(LQ)} he would pay ${fmt(LM)}. That is ${pc(1 - LM / cost(6000))} less.</p>
<div data-fig="lamp"></div>
<p>So far, nothing new. But where do the 20,000 and the 100 come from? In textbooks they fall from the sky. In a company, <b>you</b> must find them. That is the real work of this lesson.</p>
<div data-ask="0"></div>` },
  { id: 'count', lens: 'sc', title: 'What is an order worth?', html: R`
<p>The accountant says: "The purchasing department costs 1.2 billion VND a year and writes 2,000 orders. So an order costs 600 thousand." Is this the right $K$?</p>
<p>No. Ask the question from S4: what changes if there is one order more or one less? The salary of the department does not. It is paid if they write 1,900 orders or 2,100. The $K$ of the formula is a <b>marginal</b> cost (T7): what one <b>more</b> order adds.</p>
${tab(['Cost', 'Belongs to $K$?', 'Why'], [['Customs form, bank fee, test certificate: 6,000', 'Yes', 'Paid once for each order'], ['Fixed part of the transport: 11,000', 'Yes', 'The container costs the same, half full or full'], ['Unloading team, called for each arrival: 3,000', 'Yes', 'Paid per call'], ['Salary of the buyer', 'Mostly no', 'She is there anyway. Yes, if you would need another person'], ['Freight per lamp', 'No', 'It depends on the lamps, not on the orders. It belongs to the price $c$'], ['Rent of the office', 'No', 'It does not change']])}
<p>So $K = 6 + 11 + 3 = 20$ million VND. The holding cost has the same trap. In S4 you separated the 25% into parts, and saw that rent which is fixed for two years does not count today.</p>
<p>And there is a second side. If the buyers work until late every evening, the time for an order is worth a lot, because another task must wait. If they are bored, it is worth almost nothing. You saw this in R0: an hour has a value only if it is scarce. So $K$ is not a natural constant. It depends on the situation of the company, and it can change next year.</p>
<div data-ask="1"></div>` },
  { id: 'account', lens: 'sc', title: 'The test with one question', html: R`
<p>In T8 you proved the balance: if one cost rises with the power 1 and the other falls with the power 1, both are <b>equal</b> at the best point. So you can test an order size without the formula:</p>
$$\text{ordering cost per year} \;\overset{?}{=}\; \text{holding cost per year}$$
<p>For 6,000 lamps: ordering $\frac{36{,}000}{6{,}000} \cdot 20{,}000 = 120{,}000$, holding $\frac{6{,}000}{2} \cdot 100 = 300{,}000$. The holding cost is much larger, so the orders are too large. How much too large? The holding cost is proportional to $Q$ and the ordering cost to $\frac{1}{Q}$, so</p>
$$\frac{\text{holding}}{\text{ordering}} = \left(\frac{Q}{Q^*}\right)^2 = \frac{300{,}000}{120{,}000} = 2.5 \quad\Rightarrow\quad \frac{Q}{Q^*} = 1.58$$
<p>Check it: $6{,}000 / ${T(LQ)} = 1.58$. So two numbers from last year are enough to see where you stand.</p>
<p>Harris, who published the formula in 1913, was an engineer and later a patent attorney, and he never went to a university. His article was forgotten for decades. It was found again only in 1988. {{erk}} The formula itself had long been in every textbook, usually with the name of somebody else.</p>
<div data-ask="2"></div><div data-ask="3"></div>` },
  { id: 'drill1', lens: 'math', title: 'Practice: costs and balance', html: R`<div data-drills="0-5"></div>` },
  /* ================= Part 2 ================= */
  { id: 'twice', lens: 'math', title: 'How wrong may the inputs be?', html: R`
<p>In T2 you proved the most useful fact about this formula. If you order $r$ times the best amount, the cost grows by the factor $\frac{1}{2}\big(r + \frac{1}{r}\big)$. Now go one step back, to the inputs. Suppose that your $K$ is $k$ times the true one, for example because you forgot the unloading team. Then your order size is wrong by $r = \sqrt{k}$, and the cost grows by</p>
$$\frac{1}{2}\left(\sqrt{k} + \frac{1}{\sqrt{k}}\right)$$
${tab(['Your $K$ is', 'Order size', 'Extra cost'], [[1.2, '20% too high'], [1.5, '50% too high'], [2, 'twice the true one'], [.5, 'half the true one'], [4, 'four times the true one']].map(([k, t]) => [t, fmt(root(k), 2) + ' times', pc((root(k) + 1 / root(k)) / 2 - 1, 1)]))}
<p>An error of 20% costs less than half a percent. Dobson studied this in detail, also for the case that all three inputs are uncertain at the same time. The result stays the same: the formula is very patient with bad data. {{dob}}</p>
<p>This tells you how to work. <b>Do not spend three weeks to find out whether an order costs 18 or 22.</b> Take 20. Spend the three weeks on the question whether the formula fits at all: discounts, full containers, products that become old. There you can win or lose much more.</p>
<div data-ask="4"></div>` },
  { id: 'calendar', lens: 'math', title: 'Every 1, 2, 4 or 8 weeks', html: R`
<p>The formula says: order ${fmt(LQ)} lamps, every ${fmt(LQ / LD * 52, 1)} weeks. Another product wants 7.3 weeks, the next one 3.1. Nobody can work like this. The supplier comes on Tuesdays, and the warehouse wants a calendar.</p>
<p>So we allow only a few order rhythms: every 1, 2, 4, 8, 16 weeks. Each one is twice the one before. This is called a [[power-of-two policy::Order every 1, 2, 4, 8, ... weeks. It costs at most 6% more than the best plan, and all orders fall on the same days]]. How much does it cost?</p>
<p><b>Proof.</b> The best interval $T^*$ lies between two neighbors, $a$ and $2a$. Which one is better? The cost depends only on the factor $r$, and $r$ and $\frac{1}{r}$ cost the same. So the border between the two lies at $T^* = \sqrt{2}\,a$, where both are wrong by the same factor $\sqrt{2}$. For every other $T^*$, the nearer neighbor is wrong by <b>less</b> than $\sqrt{2}$. So the extra cost is never more than</p>
$$\frac{1}{2}\left(\sqrt{2} + \frac{1}{\sqrt{2}}\right) - 1 = 6.07\% \qquad\blacksquare$$
<div data-fig="calendar"></div>
<p>6% is the worst case. Over many products the average is only about 2%. For this you get something that is not in the formula: every product with the rhythm 4 is ordered on the same day as every product with the rhythm 1, 2 or 4. So they can share a truck. In the 1980s it was proved that such simple calendars are also close to the best for whole networks of warehouses and factories. {{fzh}}</p>
<div data-ask="5"></div><div data-ask="6"></div>` },
  { id: 'drill2', lens: 'math', title: 'Practice: errors and rhythms', html: R`<div data-drills="5-9"></div>` },
  /* ================= Part 3 ================= */
  { id: 'monthly', lens: 'data', title: 'Everything once a month', html: R`
<p>Now the real world: 500 products of the British online shop from S3. {{ret}} Together they sell for ${fmt(VT / 1e6, 2)} million pounds a year. Assume that the shop orders every product once every four weeks. This is what many companies do, because it is fair and simple. (How the shop really ordered is not in the data.)</p>
<p>What does this rule cost? Two numbers describe it:</p>
<ul><li><b>Work.</b> 500 products times 13 orders: ${fmt(N4)} order lines a year.</li><li><b>Money in stock.</b> Each product holds on average half of its four-week need, together £${fmt(S4)}. This is only the cycle stock (S4).</li></ul>
<p>The best seller, a paper bird, sells for more than 1,000 pounds a week. 50 of the 500 products sell for less than four pounds a week. Both get the same 13 orders. Do you feel that something is wrong? For the slow one, 13 orders a year are far too many. For the bird, 13 are too few: the stock could be halved with a few more orders.</p>
<p>So take orders away from the slow products, and give them to the fast ones. The work stays the same. But how far should you go? And you do not know $K$, and nobody in the shop knows it either.</p>
<div data-ask="7"></div>` },
  { id: 'exchange', lens: 'math', title: 'The formula without costs', html: R`
<p>Let $v_i$ be the yearly value of product $i$ (pieces times price), and $i_r$ the holding rate, for example 25%. If product $i$ gets $n_i$ orders a year, its cycle stock is $\frac{v_i}{2 n_i}$ pounds. The EOQ, written with $n_i$, says</p>
$$n_i = \sqrt{\frac{i_r\, v_i}{2K}} = m \cdot \sqrt{v_i} \qquad\text{with}\qquad m = \sqrt{\frac{i_r}{2K}}$$
<p>Look at this carefully. $K$ and $i_r$ are the same for all products. So they only decide the common factor $m$. <b>The pattern is known without any cost: order in proportion to the square root of the value.</b> A product with four times the value is ordered twice as often.</p>
<p>Now add up over all products. Orders: $N = m \sum \sqrt{v_i}$. Stock: $S = \sum \frac{v_i}{2m\sqrt{v_i}} = \frac{1}{2m}\sum\sqrt{v_i}$. Multiply both, and the unknown $m$ cancels:</p>
$$\boxed{\;N \cdot S = \tfrac{1}{2}\Big(\sum_i \sqrt{v_i}\Big)^2\;}$$
<p>The right side is one number that you can calculate from the sales data. So all good plans together form a curve: more work and less stock, or less work and more stock. It is called the [[exchange curve::All combinations of orders per year and money in stock that a good policy can reach. Below the curve nothing is possible, above it you waste]].</p>
<div data-fig="exchange"></div>
<p>The monthly rule lies far above the curve. With the same ${fmt(N4)} orders, £${fmt(curve(N4))} of stock would be enough and not £${fmt(S4)}. That is <b>${pc(1 - curve(N4) / S4)} less money</b>, with not one hour more work. Or the same stock with ${fmt(VR * VR / 2 / S4)} orders. Gardner and Dannenbring proposed this way of thinking in 1979, because the costs that the formulas need are hardly ever known in practice. {{gar}}</p>
<div data-ask="8"></div>
<div data-run="0"></div>` },
  { id: 'why', lens: 'math', title: 'Why equal is expensive', html: R`
<p>For the rule "the same for all", $N = 500\,n$ and $S = \frac{\sum v_i}{2n}$, so $N \cdot S = \frac{1}{2} \cdot 500 \sum v_i$. Compare it with the curve. The difference, without the factor $\frac{1}{2}$, is</p>
$$500 \sum v_i - \Big(\sum \sqrt{v_i}\Big)^2 = 500^2 \left(\frac{\sum v_i}{500} - \Big(\frac{\sum\sqrt{v_i}}{500}\Big)^2\right) = 500^2 \cdot \text{Var}\big(\sqrt{v}\big)$$
<p>You know the bracket from T5: the average of the squares minus the square of the average. It is the variance of the numbers $\sqrt{v_i}$. A variance is never negative, so the equal rule can never be better. And it is equally good only if all products have the same value.</p>
<div class="key"><p>The more different your products are, the more you pay for treating them all the same.</p></div>
<p>For our shop the waste is a factor of ${fmt(500 * VT / VR / VR, 2)}. This is why the ABC classes of S4 work. Three classes with three rhythms are a rough picture of the square root. Now you can do better: calculate the rhythm for each product, and round it to 1, 2, 4, 8 weeks.</p>
<div data-ask="9"></div>` },
  { id: 'price', lens: 'sc', title: 'The manager names the price without knowing it', html: R`
<p>Go to the manager with the curve and say: "All these points are good. Which one do you want?" She looks at her team and her bank account, and points at ${fmt(N4)} orders and £${fmt(curve(N4))}.</p>
<p>With this finger she has told you the cost of an order. Divide the two sums: $\frac{S}{N} = \frac{1}{2m^2} = \frac{K}{i_r}$. So</p>
$$\frac{K}{i_r} = \frac{${T(curve(N4))}}{${T(N4)}} = ${fmt(curve(N4) / N4, 2)}$$
<p>If money costs 25% a year, she behaves as if one order line costs £${fmt(curve(N4) / N4 * .25, 2)}. You can check this with her: "Would you pay ${fmt(curve(N4) / N4 * .25, 2)} pounds to have one order line less?" If she laughs and says "at least three", then the point is wrong, and you should move to fewer orders.</p>
<p>Such a number is called an implied cost. Every decision contains one. If somebody keeps ten million in stock to save two people, he has set a price for a person. He just has not calculated it. A good analyst makes such hidden prices visible, in a friendly way.</p>
<div data-ask="10"></div>` },
  { id: 'drill3', lens: 'math', title: 'Practice: many products', html: R`<div data-drills="9-14"></div>` },
  /* ================= Part 4 ================= */
  { id: 'offer', lens: 'sc', title: 'Cheaper from 5,000 on', html: R`
<p>The lamp factory writes: "400 per lamp. From 5,000 lamps per order 392. From 12,000 lamps 385." The lower price holds for all lamps of the order. What now?</p>
<p>Until now we could ignore the purchase price, because the lamps had to be bought anyway. Now the price depends on the decision, so it belongs into the cost. Also $h$ changes, because a cheaper lamp binds less money:</p>
$$C(Q) = c\,D + \frac{KD}{Q} + \frac{i\,c}{2}\,Q$$
<div data-fig="offer"></div>
<p>There are three curves, one for each price, and each one is a bowl. But of each curve you may use only one piece. At the borders the cost jumps down. This is the case "ends and jumps" of T8, so we collect candidates.</p>
<ol><li><b>Price 385.</b> The bottom of this bowl is at ${fmt(eoq(LK, LD, 96.25))} lamps. But this price needs 12,000. A bowl rises to the right of its bottom, so the best allowed point is the border: 12,000.</li><li><b>Price 392.</b> The bottom is at ${fmt(eoq(LK, LD, 98))}, below 5,000. Again take the border: 5,000.</li><li><b>Price 400.</b> The bottom is at ${fmt(LQ)}. This is allowed.</li></ol>
${tab(['Order', 'Lamps', 'Ordering', 'Holding', 'Total a year'], [LQ, 5000, 12000].map(Q => { const c = BR.filter(b => Q >= b[0]).at(-1)[1]; return [fmt(Q) + ' at ' + c, fmt(LD * c), fmt(LK * LD / Q), fmt(LI * c * Q / 2), `<b>${fmt(total(Q))}</b>`]; }))}
<p>You can stop early. Start with the lowest price. If the bottom of a bowl is allowed, no higher price can beat it, because its curve lies above at every order size. Otherwise note the border, and go to the next price.</p>
<div data-ask="11"></div>
<div data-run="1"></div>` },
  { id: 'tie', lens: 'sc', title: 'A tie that is no tie', html: R`
<p>12,000 lamps win by ${fmt((total(5000) - total(12000)) / 1000, 1)} million VND a year, in a total of 14.5 billion. That is ${pc((total(5000) - total(12000)) / total(5000), 2)}. A computer prints "12,000". Would you sign this?</p>
<p>Compare what the two plans mean:</p>
${tab(['', '5,000 lamps', '12,000 lamps'], [['One order lasts', fmt(5000 / LD * 52) + ' weeks', fmt(12000 / LD * 52) + ' weeks'], ['Average cycle stock', '2,500 lamps', '6,000 lamps'], ['Money in it', '0.98 billion VND', '2.31 billion VND'], ['If the model is replaced next spring', 'up to 5,000 old lamps', 'up to 12,000 old lamps']])}
<p>The formula says that both cost the same. It knows the average. It does not know the bad case. After four months, fashion may have changed, and in S4 you saw 4,800 old lamps in the last row. If two plans cost the same, take the one that lets you change your mind earlier. Here that is 5,000.</p>
<p>And turn the table around. The supplier gives a discount because large orders help <b>him</b>: fewer changeovers, fewer trucks. Ask him what he really needs. Perhaps he gives you 385 for a promise of 36,000 a year, delivered in small parts. Then both of you win. A discount for each order rewards the wrong thing, and S9 will show how such discounts shake a whole chain.</p>
<div data-ask="12"></div>` },
  { id: 'rise', lens: 'math', title: 'The price goes up on Monday', html: R`
<p>The supplier announces that a lamp will cost 5% more from Monday on, 420 and not 400. How many should you order on Friday?</p>
<p>Think about one single lamp, as in T7. The lamp that you will sell $t$ years from now saves 20 if you buy it today. But it lies in the warehouse for $t$ years, and this costs $100\,t$. So buy it as long as</p>
$$100\,t < 20 \quad\Longleftrightarrow\quad t < \frac{20}{100} = 0.2 \text{ years} = 10.4 \text{ weeks}$$
<p>In general: a saving of the share $\delta$ and a holding rate $i$ give</p>
$$t = \frac{\delta}{i}$$
<p>So buy the need of about ten weeks, ${fmt(LD * .2)} lamps. (You also save one or two order costs, so a little more is right too. The exact formula adds about one normal lot.)</p>
<p>The rule is so short that you can use it in a meeting. "3% cheaper this week, and our holding rate is 25%?" $\frac{3}{25}$ of a year, that is six weeks. Somebody who buys the need of a whole year for a discount of 3% loses money, and he feels clever while he does it.</p>
<p>The rule also explains something that you will see in S9. When a supplier often gives such short discounts, all customers buy for ten weeks and then disappear for ten weeks. The factory sees wild demand, although the people who use the lamps are calm.</p>
<div data-ask="13"></div>` },
  { id: 'drill4', lens: 'math', title: 'Practice: discounts', html: R`<div data-drills="14-19"></div>` },
  /* ================= Part 5 ================= */
  { id: 'slow', lens: 'math', title: 'The lot does not fall from the sky', html: R`
<p>Now you are the factory. A machine makes the metal arm of the lamp, 400 a day. The line needs 120 a day. Before each lot, the machine must be prepared for the new part. This [[setup::The work before a machine can make another product: change the tool, clean, test. Also called changeover]] costs 8,000: two technicians, and the first bad pieces. How many arms should one lot have?</p>
<p>In S4 you derived the average stock. While the machine makes arms, the line already takes some away. So the stock grows only by $p - d$ a day, and the average is $\frac{Q}{2}\big(1 - \frac{d}{p}\big)$. Put this into the cost:</p>
$$C(Q) = \frac{KD}{Q} + \frac{h}{2}\Big(1 - \frac{d}{p}\Big) Q$$
<p>This is the old formula with another $h$. So you do not have to calculate anything new:</p>
$$\boxed{\;Q^* = \sqrt{\frac{2KD}{h\,\big(1 - \frac{d}{p}\big)}}\;}$$
<p>With $D = 36{,}000$, $h = 100$ and $\frac{d}{p} = 0.3$: $Q^* = \sqrt{\frac{2 \cdot 8{,}000 \cdot 36{,}000}{70}} = ${T(eoq(8000, LD, 70))}$ arms. The machine works ${fmt(eoq(8000, LD, 70) / 400, 1)} days on them, and they last ${fmt(eoq(8000, LD, 70) / 120, 1)} days.</p>
<p>Test the formula at its ends, as you should with every formula. If the machine is very fast, $\frac{d}{p}$ is near 0, and you get the normal EOQ. If the machine is only as fast as the line, $\frac{d}{p} = 1$, and $Q^*$ becomes infinite: never stop. This is right. A machine that makes one part only, at the speed of the line, needs no lots at all.</p>
<div data-ask="14"></div>` },
  { id: 'setup', lens: 'sc', title: 'Do not accept the setup', html: R`
<p>For many years, engineers asked: "The setup costs 8,000. What is the best lot?" Then Japanese car makers asked another question: "Why does it cost 8,000?"</p>
<p>At the best lot, the yearly cost is $C^* = \sqrt{2KD\,h(1 - \frac{d}{p})}$, here ${fmt(root(2 * 8000 * LD * 70))}. Both $Q^*$ and $C^*$ grow with $\sqrt{K}$. Cut the setup to a quarter, and the lots, the stock <b>and</b> the cost fall to a half.</p>
<div data-fig="setup"></div>
<p>What is it worth to make a setup cheaper by 1? Use the envelope theorem of T8: act as if the plan stayed the same. Then you save 1 for each setup of the year:</p>
$$\frac{dC^*}{dK} = \frac{D}{Q^*} = \frac{36{,}000}{${T(eoq(8000, LD, 70))}} = ${fmt(LD / eoq(8000, LD, 70), 1)}$$
<p>A new clamp that saves 1,000 per setup brings about ${fmt(1000 * LD / eoq(8000, LD, 70))} a year, and a little more, because then you make smaller lots. Now compare it with the price of the clamp. Porteus built this into the model in 1985. He added that the calculation shows only a part of the value: smaller lots also mean that a mistake is found after 1,000 pieces and not after 3,000, and that you can react faster. {{por}}</p>
<p>This is a pattern for your whole career. A beginner takes the numbers as given and calculates the best plan. A good engineer asks which number could be changed. The formula then tells you how much the change is worth.</p>
<div data-ask="15"></div>` },
  { id: 'time', lens: 'sc', title: 'When time is the limit, not money', html: R`
<p>The machine makes five different parts. Together they need 210 of the 250 working days. So 40 days are left for setups. A setup takes half a day. How many setups are possible? 80 a year, 16 for each part.</p>
<p>Now assume that the EOQ asks for 25 setups for each part. This is not possible. The hours of the machine are the bottleneck (R0). What do you do?</p>
<p>Raise all lots by the same factor. With 125 wanted and 80 possible, make each lot $\frac{125}{80} = 1.56$ times as large. By the formula of T2 this costs $\frac{1}{2}(1.56 + 0.64) = 1.10$, so 10% more than without the limit. Why the same factor for all? Because the limit acts like a higher price for each setup, the same for all parts. The square root turns it into one common factor, as in Part 3.</p>
<p>And again you see the other question. If a setup took a quarter of a day, 160 would be possible, and the problem would be gone. On a bottleneck, a shorter setup does not only save stock. It creates time to sell more.</p>
<p>One warning for the other direction. On a machine that is <b>not</b> a bottleneck, somebody will say: "A setup costs us 4 hours of machine time, at 500 an hour, that is 2,000." No. If the machine stands still on Friday anyway, these hours cost nothing. Only the technicians and the bad pieces count.</p>
<div data-ask="16"></div>` },
  { id: 'drill5', lens: 'math', title: 'Practice: machines and setups', html: R`<div data-drills="19-24"></div>` },
  /* ================= Part 6 ================= */
  { id: 'uneven', lens: 'sc', title: 'Six weeks, six different needs', html: R`
<p>The EOQ assumes that every week is the same. Often you know that it is not. A factory has its plan for the next six weeks, so it knows how many hinges it needs:</p>
${tab(['Week', '1', '2', '3', '4', '5', '6'], [['Need', ...UD]])}
<p>An order costs 100. Keeping a box from one week to the next costs 1. The orders arrive at the beginning of a week. When do you order, and how much?</p>
<div data-fig="uneven"></div>
<p>Try three simple plans. "Every week": 6 orders, 600. "All at once": one order, and a lot of stock, ${fmt(lot(UD, 0, 5, 100))}. And the EOQ? The average need is ${fmt(sum(UD) / 6, 1)} a week, so $Q^* = \sqrt{2 \cdot 100 \cdot 33.3} = 82$. If you always order 82 when the stock is not enough, you pay ${fmt(fixed(UD, 100, 82))}. This is bad. The amount 82 has nothing to do with the needs of these weeks. After some weeks there are 3 boxes left, too few for anything, and they cost money until the end.</p>
<p>So give up the idea of a fixed amount. Decide <b>which weeks</b> an order should cover.</p>
<div data-ask="17"></div>` },
  { id: 'zero', lens: 'math', title: 'Order only when the shelf is empty', html: R`
<p>There are endless many plans: 40 boxes, or 41, or 57.5. But here is a fact that throws almost all of them away.</p>
<p><b>Claim.</b> There is a best plan in which every order arrives when the stock is exactly 0.</p>
<p><b>Proof.</b> Take a plan in which an order arrives in week $t$ while there are still $s > 0$ boxes left. These boxes came with an earlier order. Now buy these $s$ boxes not in the earlier order, but in the order of week $t$. The number of orders stays the same. Every week still gets what it needs. But the $s$ boxes no longer lie around between the two orders. So the new plan is cheaper. Repeat this until no such week is left. $\blacksquare$</p>
<p>So each order covers a number of <b>whole</b> weeks: exactly this week, or this week and the next one, and so on. How many such plans are there? In week 1 you must order. In each of the other five weeks you order or you do not. That makes $2^5 = 32$ plans. The endless problem has become a small one.</p>
<p>Wagner and Whitin found this property in 1958, and with it a method that needs only a small table. {{wag}} Almost 50 years later, the journal selected their paper as one of its ten most influential.</p>
<div data-ask="18"></div>` },
  { id: 'table', lens: 'math', title: 'The table that remembers', html: R`
<p>32 plans are few. For 52 weeks there are $2^{51}$, and nobody can test them all. The trick is to solve small problems first, and never solve one twice.</p>
<p>Let $F(t)$ be the lowest cost for the weeks 1 to $t$. The last order of this plan arrives in some week $s$, and covers the weeks $s$ to $t$. What was before is the best plan for the weeks 1 to $s - 1$, and we already know its cost. So</p>
$$F(t) = \min_{s \le t} \big( F(s - 1) + c(s, t) \big) \qquad F(0) = 0$$
<p>Here $c(s, t)$ is 100 for the order plus the holding cost. For example $c(3, 5) = 100 + 1 \cdot 30 + 2 \cdot 5 = 140$. Fill the table from left to right:</p>
${(() => { const F = best(UD, 100)[2]; return tab(['Last order in week', ...UD.map((_, i) => 'until ' + (i + 1))], UD.map((_, s) => [s + 1, ...UD.map((_, t) => { if (t < s) return ''; const c = F[s] + lot(UD, s, t, 100); return Math.abs(c - F[t + 1]) < 1e-9 ? `<b>${c}</b>` : c; })]).concat([['<b>Best</b>', ...F.slice(1).map(v => `<b>${v}</b>`)]])); })()}
<p>Read the plan from the back. The best cost for six weeks is ${best(UD, 100)[0]}, with the last order in week 6. Before that, the weeks 1 to 5: their best has the last order in week 3. Before that, the weeks 1 and 2: one order in week 1. So order ${best(UD, 100)[1].map(([a, z]) => `${sum(UD.slice(a, z + 1))} boxes in week ${a + 1}`).join(', ')}.</p>
<p>With 52 weeks you need about $\frac{52^2}{2} = 1{,}352$ small calculations, and not $2^{51}$. This way of working is called dynamic programming. It is one of the great ideas of operations research, and R10 is about it.</p>
<div data-ask="19"></div>
<div data-run="2"></div>` },
  { id: 'rule', lens: 'tech', title: 'The simple rule in the software', html: R`
<p>Many planning systems offer a simpler rule, named after Silver and Meal. {{slm}} Start with the need of this week. Then ask: if the order also covers the next week, does the cost <b>per week</b> go down? As long as it does, add one more week. If it goes up, stop, and start a new order.</p>
${tab(['Order in week 3 covers', 'Cost', 'Cost per week'], [[2, 2], [2, 3], [2, 4], [2, 5]].map(([s, t]) => [t > s ? `weeks 3 to ${t + 1}` : 'week 3', lot(UD, s, t, 100), fmt(lot(UD, s, t, 100) / (t - s + 1), 1)]))}
<p>Until week 5 the cost per week falls, then it rises. So stop at week 5. For our six weeks the rule finds the best plan. This is not guaranteed. It never looks back, and it does not see a very large need three weeks later. Several such rules exist. A comparison of eight of them found large differences, and none of them always reaches the best plan. {{slm}}</p>
<p>Why would anybody use it, if the exact method is so fast? Because of a practical problem. The needs of the far weeks change all the time. The exact plan uses all weeks, so a new number for week 12 can change the order of <b>today</b>. The people in the warehouse see a plan that jumps every day, and they stop trusting it. Planners call this nervousness, and you will meet it again in S12. A plan that is 2% worse and stays calm is often the better plan.</p>
<div data-ask="20"></div>` },
  { id: 'drill6', lens: 'math', title: 'Practice: uneven needs', html: R`<div data-drills="24-28"></div>` },
  /* ================= Part 7 ================= */
  { id: 'together', lens: 'sc', title: 'Three products, one container', html: R`
<p>The importer buys three products from the same factory. Of the 20,000 for an order, 18,000 are for the container and the customs, and only 2,000 for each kind of product. If he orders them separately, he pays the 18,000 three times.</p>
${tab(['Product', 'Pieces a year', '$h$', '$h \\cdot D$'], [['Desk lamp', '36,000', '100', '3,600,000'], ['Floor lamp', '4,000', '300', '1,200,000'], ['Bulb', '60,000', '10', '600,000'], ['Together', '', '', '<b>5,400,000</b>']])}
<p>Order all three together, every $T$ years. The order costs $18{,}000 + 3 \cdot 2{,}000 = 24{,}000$, and the stock of each product is $\frac{D_i T}{2}$ on average:</p>
$$C(T) = \frac{24{,}000}{T} + \frac{5{,}400{,}000}{2}\,T \qquad\Rightarrow\qquad T^* = \sqrt{\frac{2 \cdot 24{,}000}{5{,}400{,}000}} = ${fmt(root(48000 / 5.4e6), 3)} \text{ years} = ${fmt(root(48000 / 5.4e6) * 52, 1)} \text{ weeks}$$
<p>The cost is ${fmt(root(48000 * 5.4e6))} a year. Three separate EOQs would cost ${fmt(root(40000) * (root(3.6e6) + root(1.2e6) + root(6e5)))}. Ordering together saves ${pc(1 - root(48000 * 5.4e6) / root(40000) / (root(3.6e6) + root(1.2e6) + root(6e5)))}. A real container also has a limit, of course. If the three together do not fill it, or do not fit into it, the limit decides, and not the formula.</p>
<p>In practice, transport is the most important reason why products are ordered together. So before you calculate an EOQ for each of 800 products of one supplier, ask first: "How often should his truck come?" Then ask which products should be on every truck, and which ones only on every second or fourth. That is the calendar of Part 2.</p>
<div data-ask="21"></div>` },
  { id: 'doubt', lens: 'sc', title: 'What the formula does not know', html: R`
<p>Harris made some assumptions. Go through them each time, like a pilot before the start.</p>
${tab(['The formula assumes', 'Ask', 'If not'], [['Demand is steady', 'Is the need of the weeks similar?', 'Part 6, or a calendar with changing amounts'], ['The whole lot arrives at once', 'Do you make it yourself?', 'Part 5'], ['The price is fixed', 'Discounts, or a price rise?', 'Part 4'], ['The products are alone', 'One truck, one budget, one machine?', 'Parts 3, 5 and 7'], ['Any amount is possible', 'Boxes, pallets, minimum orders?', 'Test the two neighbors (T2)'], ['The goods stay fresh', 'How long does a lot last?', 'Never order more than you sell before the date'], ['No shortages', 'Is demand random?', 'You need a reorder point and safety stock (S7)']])}
<p>The formula answers <b>how much</b>. It says nothing about <b>when</b>. For this you need the lead time and the uncertainty, and before that a forecast. This is why S6 and S7 come next.</p>
<p>A last warning. The EOQ is patient with a wrong $K$, but not with a wrong forecast if goods can become worthless. If you order the need of 20 weeks of a fashion product, the flat valley does not help you when the fashion changes in week 6.</p>
<div data-ask="22"></div>` },
  { id: 'whose', lens: 'sc', title: 'Whose cost?', html: R`
<p>The lamp importer now orders ${fmt(LQ)} in place of 6,000. His cost falls. And the factory? It has a setup for each order, say 30,000. Before, there were 6 orders a year. Now there are 9.5. Its cost rises by $3.5 \cdot 30{,}000 = 105{,}000$, more than the ${fmt(cost(6000) - LM)} that the importer saves. For both together, the "better" plan is worse.</p>
<p>What would be best for both? Put all costs that depend on $Q$ into one sum. An order costs $20{,}000 + 30{,}000$ together:</p>
$$Q_{\text{both}} = \sqrt{\frac{2 \cdot 50{,}000 \cdot 36{,}000}{100}} = 6{,}000$$
<p>So 6,000 was not stupid at all. Perhaps nobody remembered the reason any more. (We ignore the stock of the factory here.) If both share the saving, for example with a lower price per lamp, both are better off than with ${fmt(LQ)}.</p>
<p>So before you call an old number wrong, ask who had a reason for it. And remember the lesson of the ship in T8: the best point depends on whose costs you count.</p>
<div data-essay="0"></div>
<div data-essay="1"></div>` },
  { id: 'drill7', lens: 'math', title: 'Practice: decide', html: R`<div data-drills="28-33"></div>` }],
  asks: [
    { q: 'The demand for a product becomes four times as large. By which factor does the best order size grow?', num: 2, tol: .01, hint: '$D$ stands under a square root.', why: '$\\sqrt{4} = 2$. So the stock grows only by the factor 2, although you sell four times as much. This is one reason why large companies need less stock per piece sold.' },
    { q: 'A company introduces an electronic order form. A buyer now needs 10 minutes in place of 30. No buyer leaves, and nobody works overtime. What happens to $K$?', opts: [['Almost nothing changes in money. $K$ falls only if the saved time is used for something', 'An hour has a value if it is scarce.'], ['$K$ falls to a third', 'Only the time falls to a third. The salaries stay the same, and most of $K$ is freight and fees.'], ['$K$ rises, because the software costs money', 'The software is paid once. It is not a cost per order.']] },
    { q: 'A product had 80 orders last year at 15 each, and an average cycle stock that cost 300. By which factor is the order size too small? (Give $Q/Q^*$.)', num: .5, tol: .01, hint: '$\\sqrt{\\text{holding}/\\text{ordering}}$', why: 'Ordering $80 \\cdot 15 = 1200$, holding 300. $\\sqrt{300/1200} = 0.5$. The orders should be twice as large.' },
    { q: 'Ordering costs 5,000 a year and holding 5,000 a year. What do you know?', opts: [['The order size is right for these cost rates', 'Both are equal. This is the balance.'], ['The company spends too much', 'Perhaps, if $K$ or $h$ could be lowered. But not because of the order size.'], ['The orders are too large', 'Then holding would be larger than ordering.']] },
    { q: 'Your estimate of the holding cost is only half of the true one. By how many percent is the cost higher than necessary?', num: 6.07, tol: .1, hint: 'The order size is wrong by $\\sqrt{2}$.', why: '$\\frac{1}{2}(1.414 + 0.707) = 1.0607$. It does not matter whether $K$, $D$ or $h$ is wrong, or in which direction.' },
    { q: 'The best interval is 5 weeks. Which rhythm of 1, 2, 4, 8 is right?', num: 4, tol: .01, hint: 'The border between 4 and 8 is $4\\sqrt{2} = 5.66$.', why: '5 is below 5.66, so take 4. The extra cost is only 2.5%.' },
    { q: 'And if the best interval is 6 weeks?', num: 8, tol: .01, hint: 'Compare with 5.66.', why: '6 is above the border. $8/6 = 1.33$, but $6/4 = 1.5$. So 8 is nearer, counted as a factor.' },
    { q: 'Product A sells for 9 times the value of product B. With the same $K$ and the same rate, how many times as often should A be ordered?', num: 3, tol: .01, hint: 'The number of orders grows with the square root of the value.', why: '$\\sqrt{9} = 3$.' },
    { q: 'Two products have the yearly values 400 and 3,600. What is $\\frac{1}{2}\\big(\\sum\\sqrt{v}\\big)^2$?', num: 3200, tol: 1, hint: '$\\sqrt{400} + \\sqrt{3600} = 80$', why: '$\\frac{1}{2} \\cdot 80^2 = 3200$. With 40 orders in total, 80 of cycle stock is the best possible.' },
    { q: 'For which group of products does the rule "same rhythm for all" cost nothing?', opts: [['Products with the same yearly value', 'Then the variance of $\\sqrt{v}$ is 0.'], ['Products from the same supplier', 'Their values may be very different. But there may be another reason: one truck.'], ['Cheap products', 'Only the differences count, not the level.']] },
    { q: 'On the curve, a company chooses 4,000 orders and 60,000 of cycle stock. Money costs 20% a year. Which cost per order does this choice imply?', num: 3, tol: .01, hint: '$K = i_r \\cdot \\frac{S}{N}$', why: '$0.2 \\cdot 15 = 3$.' },
    { q: 'For a price of 392 the bottom of the bowl is at 3,833, but this price needs 5,000. Why is 5,000 the best allowed amount for this price?', opts: [['To the right of its bottom, a bowl rises all the way', 'So the nearest allowed point is the best one.'], ['Because 5,000 is a round number', 'It is the border of the price.'], ['Because the discount is lost above 5,000', 'It holds for 5,000 and more, until the next price.']] },
    { q: 'Two plans cost the same in the model. One binds twice as much money and time. Which one do you take?', opts: [['The one that binds less', 'You can change your mind earlier. The model does not see this value.'], ['The one with the larger order, because the price is lower', 'The lower price is already in the sum.'], ['It does not matter', 'It would not, if the model knew everything.']] },
    { q: 'A price rises by 4% tomorrow. The holding rate is 20% a year. For how many weeks should you buy, roughly?', num: 10.4, tol: .2, hint: '$t = \\delta / i$ in years.', why: '$0.04 / 0.20 = 0.2$ years, that is 10.4 weeks.' },
    { q: 'The machine makes 200 a day, the line takes 100 a day. Compared with a lot that arrives at once, by which factor is the best lot larger? Two decimals.', num: 1.41, tol: .01, hint: '$\\frac{1}{\\sqrt{1 - d/p}}$', why: '$\\frac{1}{\\sqrt{0.5}} = 1.41$. Less stock lies around, so larger lots are cheap.' },
    { q: 'A setup is made 40 times a year. A tool lowers its cost by 300 per setup. About how much does it save a year, if the plan stays the same?', num: 12000, tol: 1, hint: 'Envelope: number of setups times saving.', why: '$40 \\cdot 300 = 12{,}000$. With smaller lots the saving is a little higher.' },
    { q: 'A machine has free time every week. What does one hour of its time cost in a setup?', opts: [['Nothing. Only wages and bad pieces count', 'Its shadow price is 0.'], ['Its hourly rate from the accounting', 'This rate spreads old costs. They do not change with one setup more.'], ['The profit of the parts that could be made', 'This is right only for a bottleneck.']] },
    { q: 'What is wrong with ordering 82 each time in the six weeks?', opts: [['82 does not fit to the needs, so small rests lie in the warehouse', 'The formula assumes equal weeks.'], ['The square root was calculated wrongly', 'It is right for a steady need of 33.3.'], ['82 is too large in general', 'The best plan orders 50, 95 and 55. It is not about large or small.']] },
    { q: 'How many plans of the kind "each order covers whole weeks" exist for 4 weeks?', num: 8, tol: .01, hint: 'In week 1 you must order. In each other week: yes or no.', why: '$2^3 = 8$.' },
    { q: 'An order in week 1 covers the weeks 1 to 3 with the needs 20, 30, 10. The order costs 50, holding 2 per box and week. What is $c(1, 3)$?', num: 150, tol: .1, hint: 'The 30 wait one week, the 10 wait two weeks.', why: '$50 + 2 \\cdot (30 \\cdot 1 + 10 \\cdot 2) = 150$.' },
    { q: 'Why does a company sometimes prefer the simple rule to the exact method?', opts: [['Its plan changes less when far needs change', 'A calm plan is worth something.'], ['It is always cheaper', 'It is never cheaper. At best it is equal.'], ['The exact method is too slow for a computer', '1,352 small steps take less than a millisecond.']] },
    { q: 'A joint order costs 24,000 and all products together have $\\sum h_i D_i = 1{,}200{,}000$. How many years lie between two orders?', num: .2, tol: .002, hint: '$\\sqrt{\\frac{2 \\cdot 24000}{1200000}}$', why: '$\\sqrt{0.04} = 0.2$ years, about 10 weeks.' },
    { q: 'Yoghurt can be sold for 3 weeks. The EOQ covers 7 weeks. What do you order?', opts: [['The need of less than 3 weeks', 'The date is a limit. The best allowed point is at the end of the range (T8).'], ['The need of 7 weeks, because the valley is flat', 'More than half would be thrown away.'], ['The need of 7 weeks, and sell the rest at half price', 'Then the cost function is another one.']] }],
  essays: [
    { q: 'Your boss says: "We order every product once a month. This is simple and fair." Convince him in 90 to 140 words to use three or four rhythms. You may use the numbers of the 500 products.', min: 45, answer: R`<p>Simple is good, and we should keep it simple. But "the same for all" is expensive, because our products are not the same.</p><p>Our best seller brings more than 1,000 pounds a week, and many products bring less than 10. If both are ordered 13 times a year, we have too much work with the small ones and too much stock of the large ones.</p><p>I propose the rhythms 1, 2, 4, 8 and 16 weeks. All orders still fall on the same weekday. The large products come more often, the small ones less often.</p><p>In our data, with the same number of orders per year, this lowers the money in cycle stock from about 70,000 to about 43,000 pounds. Nobody has to work more.</p><p>We can start with the 50 products with the highest sales, and compare after three months.</p>`, points: ['You agreed that simplicity is valuable, and kept it.', 'You explained the reason: very different products.', 'You named the effect with numbers: same work, about 40% less stock.', 'You proposed a small start.'] },
    { q: 'Write to the lamp factory, 90 to 150 words. You buy 36,000 lamps a year. The factory offers 385 per lamp from 12,000 per order. You want 385, but with deliveries of about 4,000 to 6,000. What can you offer?', min: 45, answer: R`<p>Dear Mr. Chen,</p><p>thank you for your offer. We would like to buy at 385, and we would like to talk about how to get there.</p><p>An order of 12,000 lamps would lie in our warehouse for four months. This costs us as much as your discount brings. But I understand that small orders cost you setups and transport.</p><p>So here is our proposal. We sign a contract for 36,000 lamps for the next twelve months. We take 6,000 every two months, on fixed dates that you know today. You may produce them whenever it suits you, also 12,000 at once. We share our sales numbers with you every week.</p><p>For you this means full planning security and fewer urgent orders. For us it means less old stock. Would 385 be possible under these conditions? I would be glad to calculate it together with you on Thursday.</p>`, points: ['You explained why 12,000 at once does not help you.', 'You showed that you understand the costs of the factory.', 'You offered something of value: a yearly contract, fixed dates, data.', 'You asked for a concrete price.', 'The tone is that of a partner.'] }],
  runs: [
    { task: 'Compare two policies for the 500 real products. <code>value</code> is the yearly value of each product in pounds. Policy A orders everything 13 times a year. Policy B uses the same number of orders in total, but in proportion to the square root of the value. Complete the line for <code>orders_b</code>: share the total of <code>13 * 500</code> orders in proportion to <code>root</code>.', start: R`import pandas as pd
import numpy as np

sales = pd.read_csv("weekly.csv")          # code, week, units
prices = pd.read_csv("prices.csv")         # code, price
year = sales.groupby("code")["units"].sum().reset_index().merge(prices, on="code")
value = year["units"] * year["price"] * 52 / 48

orders_a = 13                              # the same for all
stock_a = (value / orders_a / 2).sum()     # half of each lot

root = np.sqrt(value)
orders_b = 
stock_b = (value / orders_b / 2).sum()

print("orders:", 13 * 500, "and", round(orders_b.sum()))
print("stock A:", round(stock_a))
print("stock B:", round(stock_b))
print("less money in stock:", round(100 * (1 - stock_b / stock_a)), "%")`, check: R`
assert abs(orders_b.sum() - 6500) < 1, "Policy B must use exactly 6,500 orders in total."
assert abs(stock_b - 42229) < 60, "The orders must be in proportion to the square root of the value."`, hint: 'Each product gets the share <code>root / root.sum()</code> of all orders.', answer: R`import pandas as pd
import numpy as np

sales = pd.read_csv("weekly.csv")          # code, week, units
prices = pd.read_csv("prices.csv")         # code, price
year = sales.groupby("code")["units"].sum().reset_index().merge(prices, on="code")
value = year["units"] * year["price"] * 52 / 48

orders_a = 13                              # the same for all
stock_a = (value / orders_a / 2).sum()     # half of each lot

root = np.sqrt(value)
orders_b = 13 * 500 * root / root.sum()
stock_b = (value / orders_b / 2).sum()

print("orders:", 13 * 500, "and", round(orders_b.sum()))
print("stock A:", round(stock_a))
print("stock B:", round(stock_b))
print("less money in stock:", round(100 * (1 - stock_b / stock_a)), "%")`, done: 'The same work, 39% less cycle stock, and not a single cost was needed. Now round the interval <code>52 / orders_b</code> to 1, 2, 4, 8, ... weeks with <code>2 ** np.round(np.log2(...))</code> and see how little you lose.' },
    { task: 'Find the best order size for any list of price steps. For each price: take the bottom of the bowl, but at least the amount that this price needs. Complete the line for <code>Q</code>.', start: R`from math import sqrt

def best_order(D, K, i, steps):
    """steps: list of (smallest amount, price)"""
    results = []
    for smallest, price in steps:
        bottom = sqrt(2 * K * D / (i * price))
        Q = 
        cost = price * D + K * D / Q + i * price * Q / 2
        results.append((round(cost), round(Q), price))
        print(f"price {price}: order {Q:.0f}, cost {cost:,.0f}")
    return min(results)

print(best_order(36_000, 20_000, 0.25, [(1, 400), (5_000, 392), (12_000, 385)]))`, check: R`
import io, contextlib
with contextlib.redirect_stdout(io.StringIO()):
    a = best_order(36_000, 20_000, 0.25, [(1, 400), (5_000, 392), (12_000, 385)])
    b = best_order(1200, 50, 0.3, [(1, 10), (150, 9.9)])
assert a[1] == 12000, "For 385 you must order at least 12,000."
assert b[1] == 201, "If the bottom is allowed, use the bottom."`, hint: 'The larger one of the two: <code>max(bottom, smallest)</code>', answer: R`from math import sqrt

def best_order(D, K, i, steps):
    """steps: list of (smallest amount, price)"""
    results = []
    for smallest, price in steps:
        bottom = sqrt(2 * K * D / (i * price))
        Q = max(bottom, smallest)
        cost = price * D + K * D / Q + i * price * Q / 2
        results.append((round(cost), round(Q), price))
        print(f"price {price}: order {Q:.0f}, cost {cost:,.0f}")
    return min(results)

print(best_order(36_000, 20_000, 0.25, [(1, 400), (5_000, 392), (12_000, 385)]))`, done: 'If the bottom for a high price lies above the next step, this price could not be used there. But then the lower price is better anyway, so the smallest result is still right. Try a holding rate of 0.26: the winner changes. So close was the race.' },
    { task: 'Build the table for uneven needs. <code>F[t]</code> is the lowest cost for the first <code>t</code> weeks. Complete the line for <code>total</code>: the best cost before week <code>s</code>, plus the cost of an order that covers the weeks <code>s</code> to <code>t</code>.', start: R`def plan(needs, K, h):
    n = len(needs)
    F = [0]                      # F[0]: no week, no cost
    last = [None]                # week of the last order
    for t in range(1, n + 1):
        options = []
        for s in range(1, t + 1):
            holding = sum(h * (j - s) * needs[j - 1] for j in range(s, t + 1))
            total = 
            options.append((total, s))
        cost, week = min(options)
        F.append(cost)
        last.append(week)
    orders, t = [], n            # read the plan from the back
    while t > 0:
        s = last[t]
        orders.append((s, sum(needs[s - 1:t])))
        t = s - 1
    return F[n], orders[::-1]

print(plan([40, 10, 60, 30, 5, 55], 100, 1))
print(plan([40, 10, 60, 30, 5, 55], 20, 1))`, check: R`
assert plan([40, 10, 60, 30, 5, 55], 100, 1)[0] == 350, "The best cost for the six weeks is 350."
assert plan([20, 30, 10], 50, 2)[0] == 120, "F[s - 1] is the best cost for the weeks before s."`, hint: '<code>F[s - 1] + K + holding</code>', answer: R`def plan(needs, K, h):
    n = len(needs)
    F = [0]                      # F[0]: no week, no cost
    last = [None]                # week of the last order
    for t in range(1, n + 1):
        options = []
        for s in range(1, t + 1):
            holding = sum(h * (j - s) * needs[j - 1] for j in range(s, t + 1))
            total = F[s - 1] + K + holding
            options.append((total, s))
        cost, week = min(options)
        F.append(cost)
        last.append(week)
    orders, t = [], n            # read the plan from the back
    while t > 0:
        s = last[t]
        orders.append((s, sum(needs[s - 1:t])))
        t = s - 1
    return F[n], orders[::-1]

print(plan([40, 10, 60, 30, 5, 55], 100, 1))
print(plan([40, 10, 60, 30, 5, 55], 20, 1))`, done: 'If an order costs only 20, the plan has four orders and not three. You have written your first dynamic program. It also works for 52 weeks.' }],
  drills: [
    /* Part 1: 0-4 */
    { s: 'The formula', make: r => { const Q = r.int(4, 40) * 10, h = r.pick([1, 2, 4, 5]), K = r.pick([5, 10, 20, 25, 40, 50]), D = Q * Q * h / (2 * K); return { q: `A product has a demand of ${plain(D, Number.isInteger(D) ? 0 : 1)} a year. An order costs ${K}, and holding one piece for a year costs ${h}. What is the best order size?`, num: Q, tol: .5, hint: '$\\sqrt{2KD/h}$', steps: [`$\\sqrt{2 \\cdot ${K} \\cdot ${plain(D, Number.isInteger(D) ? 0 : 1)} / ${h}} = \\sqrt{${plain(Q * Q)}} = ${Q}$`] }; } },
    { s: 'What does the present order size cost?', make: r => { const n = r.int(4, 24), Q = r.int(2, 30) * 20, K = r.int(2, 12) * 10, h = r.int(1, 6); return { q: `You sell ${fmt(n * Q)} pieces a year and order ${Q} at a time. An order costs ${K}, holding costs ${h} per piece and year. What do ordering and holding cost together per year?`, num: n * K + h * Q / 2, tol: .5, hint: 'Number of orders times $K$, plus half a lot times $h$.', steps: [`Ordering: $${n} \\cdot ${K} = ${n * K}$`, `Holding: $\\frac{${Q}}{2} \\cdot ${h} = ${h * Q / 2}$`, `Together ${n * K + h * Q / 2}`] }; } },
    { s: 'What belongs to K?', make: r => { const a = r.int(2, 20) * 5, b = r.int(4, 40) * 5, c = r.int(1, 9), s = r.int(20, 60) * 100, w = r.int(0, 1); return { q: `For each delivery you pay a customs fee of ${a} and a fixed freight of ${b}. ${w ? `Handling costs ${c} per piece.` : `The rent of the office is ${s} a month.`} What is the cost of one more order, without the goods?`, num: a + b, tol: .01, hint: 'Only what is paid per order.', steps: [`$${a} + ${b} = ${a + b}$`, w ? 'The cost per piece does not depend on the number of orders.' : 'The rent does not change.'] }; } },
    { s: 'The balance test', make: r => { const q = r.pick([.5, 1.5, 2, 2.5, 3]), O = r.int(2, 20) * 100; return { q: `Last year ordering cost ${O} and holding cost ${plain(O * q * q)}. How many times too large are the orders? (Below 1 means too small.)`, num: q, tol: .01, hint: '$\\sqrt{\\text{holding}/\\text{ordering}}$', steps: [`$\\sqrt{${plain(O * q * q)} / ${O}} = \\sqrt{${plain(q * q, 2)}} = ${q}$`] }; } },
    { s: 'Holding cost of a piece', make: r => { const c = r.int(4, 60) * 10, a = r.pick([8, 10, 12, 15]), b = r.int(2, 8), k = r.int(1, 6), f = r.int(3, 8); return { q: `A piece costs ${c}. Per year: capital ${a}%, risk ${b}%, insurance ${k}%, and ${f}% for rent that is fixed for the next years. Which holding cost per piece do you use for today's order size?`, num: c * (a + b + k) / 100, tol: .01, hint: 'The fixed rent does not change with the order size.', steps: [`$${a} + ${b} + ${k} = ${a + b + k}\\%$`, `$${(a + b + k) / 100} \\cdot ${c} = ${plain(c * (a + b + k) / 100, 1)}$`] }; } },
    /* Part 2: 5-8 */
    { s: 'Cost of a wrong size', make: r => { const q = r.pick([.5, .6, .7, .8, 1.2, 1.25, 1.5, 1.75, 2, 2.5, 3]); return { q: `You order ${q} times the best amount. By how many percent are ordering and holding together more expensive than necessary? One decimal.`, num: ((q + 1 / q) / 2 - 1) * 100, tol: .06, hint: '$\\frac{1}{2}(r + \\frac{1}{r}) - 1$', steps: [`$\\frac{1}{2}(${q} + ${plain(1 / q, 3)}) - 1 = ${plain(((q + 1 / q) / 2 - 1) * 100, 1)}\\%$`] }; } },
    { s: 'A wrong input', make: r => { const k = r.pick([1.21, 1.44, 1.69, 2.25, 4, 9, .25, .64, .81, .49]), w = r.pick(['cost of an order', 'demand']), s = root(k); return { q: `Your number for the ${w} is ${k} times the true one. By which factor is your order size wrong?`, num: s, tol: .006, hint: 'It stands under a square root.', steps: [`$\\sqrt{${k}} = ${plain(s, 2)}$`, `Extra cost: only ${plain(((s + 1 / s) / 2 - 1) * 100, 1)}%`] }; } },
    { s: 'Choose the rhythm', make: r => { const t = r.int(6, 140) / 5, p = 2 ** Math.round(Math.log2(t)); return { q: `The best interval of a product is ${plain(t, 1)} weeks. Allowed are 1, 2, 4, 8, 16 and 32 weeks. Which one do you take?`, num: p, tol: .01, hint: 'The border between $a$ and $2a$ is $1.414a$.', steps: [`Neighbors: ${t >= p ? p : p / 2} and ${t >= p ? 2 * p : p}. The border is ${plain((t >= p ? p : p / 2) * Math.SQRT2, 2)}`, `So take ${p}`] }; } },
    { s: 'From the size to the calendar', make: r => { const w = r.int(5, 60) * 4, n = r.pick([1.5, 2, 2.5, 3, 4, 5, 6, 8]); return { q: `A product sells ${fmt(w * 52)} pieces a year, the same every week. The best order size is ${plain(w * n)}. How many weeks does one order last?`, num: n, tol: .02, hint: 'First the need per week.', steps: [`$${plain(w * 52)} / 52 = ${w}$ per week`, `$${plain(w * n)} / ${w} = ${n}$ weeks`] }; } },
    /* Part 3: 9-13 */
    { s: 'How often, compared?', make: r => { const a = r.int(2, 6), b = r.int(1, 9) * 100; return { q: `Product A has a yearly value of ${fmt(b * a * a)}, product B of ${b}. B is ordered 4 times a year. How often should A be ordered?`, num: 4 * a, tol: .02, hint: 'Square root of the ratio of the values.', steps: [`$\\sqrt{${plain(b * a * a)} / ${b}} = ${a}$`, `$4 \\cdot ${a} = ${4 * a}$`] }; } },
    { s: 'A point on the curve', make: r => { const a = r.int(3, 12) * 10, b = r.int(3, 12) * 10, c = r.int(3, 12) * 10, s = a + b + c, n = r.pick([20, 25, 40, 50]); return { q: `Three products have the yearly values ${fmt(a * a)}, ${fmt(b * b)} and ${fmt(c * c)}. You want ${n} orders a year in total. How much cycle stock is needed at least?`, num: s * s / 2 / n, tol: .6, hint: '$N \\cdot S = \\frac{1}{2}(\\sum\\sqrt{v})^2$', steps: [`$\\sum\\sqrt{v} = ${a} + ${b} + ${c} = ${s}$`, `$S = \\frac{${s}^2}{2 \\cdot ${n}} = ${plain(s * s / 2 / n, 1)}$`] }; } },
    { s: 'Share the orders', make: r => { const a = r.int(1, 5), b = r.int(1, 5), c = r.int(1, 5), k = r.int(2, 6), n = (a + b + c) * k; return { q: `Three products have the yearly values ${a * a * 100}, ${b * b * 100} and ${c * c * 100}. Together they get ${n} orders a year. How many does the first one get?`, num: a * k, tol: .02, hint: 'In proportion to the square roots.', steps: [`Roots: ${a * 10}, ${b * 10}, ${c * 10}`, `$${n} \\cdot \\frac{${a}}{${a + b + c}} = ${a * k}$`] }; } },
    { s: 'Cycle stock of a rule', make: r => { const v = r.int(10, 90) * 1000, n = r.pick([10, 12, 13, 20, 25, 26]); return { q: `All products together have a yearly value of ${fmt(v)}. Each is ordered ${n} times a year. How much money lies in cycle stock on average?`, num: v / n / 2, tol: 1, hint: 'Half of each lot.', steps: [`$${plain(v)} / ${n} / 2 = ${plain(v / n / 2)}$`] }; } },
    { s: 'The hidden price', make: r => { const N = r.int(10, 80) * 100, q = r.pick([4, 5, 8, 10, 12, 20]), i = r.pick([10, 20, 25, 30]); return { q: `A manager chooses ${fmt(N)} orders and ${fmt(N * q)} of cycle stock on the exchange curve. Money costs ${i}% a year. Which cost per order does this imply?`, num: q * i / 100, tol: .01, hint: '$K = i_r \\cdot \\frac{S}{N}$', steps: [`$${plain(N * q)} / ${N} = ${q}$`, `$${i / 100} \\cdot ${q} = ${plain(q * i / 100, 2)}$`] }; } },
    /* Part 4: 14-18 */
    { s: 'Best amount for a price step', make: r => { const Q = r.int(5, 30) * 20, s = Q + r.int(-8, 8) * 20; return { q: `For the lower price, the bottom of the bowl is at ${Q} pieces. The lower price needs at least ${s}. Which amount is best for this price?`, num: Math.max(Q, s), tol: .01, hint: 'The bottom, if it is allowed. Otherwise the border.', steps: [Q >= s ? `${Q} is allowed.` : `${Q} is too small. The bowl rises to the right, so take ${s}.`] }; } },
    { s: 'Total cost with a price', make: r => { const D = r.int(2, 12) * 1000, c = r.int(4, 30), n = r.int(4, 20), K = r.int(2, 15) * 10, Q = D / n; return { q: `You need ${fmt(D)} pieces a year and pay ${c} for each. You order ${n} times a year, and an order costs ${K}. The holding rate is 20%. What is the total cost per year, with the goods? (Round to whole numbers.)`, num: D * c + n * K + .2 * c * Q / 2, tol: 1, hint: 'Goods + orders + half a lot times 20% of the price.', steps: [`Goods: ${D * c}. Orders: ${n * K}.`, `Holding: $0.2 \\cdot ${c} \\cdot \\frac{${plain(Q, 1)}}{2} = ${plain(.2 * c * Q / 2, 1)}$`, `Together ${plain(D * c + n * K + .2 * c * Q / 2)}`] }; } },
    { s: 'Is the discount worth it?', make: r => { const D = r.int(2, 9) * 1000, d = r.pick([.2, .25, .5]), x = D * d + r.int(-5, 6) * 50 + 20; return { q: `With a larger order you save ${d} per piece on ${fmt(D)} pieces a year. Ordering and holding together become ${plain(x)} more expensive. How much do you win per year? (Negative: you lose.)`, num: D * d - x, tol: .5, hint: 'Saving on the goods minus extra cost.', steps: [`Saving: $${D} \\cdot ${d} = ${plain(D * d)}$`, `$${plain(D * d)} - ${plain(x)} = ${plain(D * d - x)}$`] }; } },
    { s: 'Before the price rises', make: r => { const d = r.pick([2, 3, 4, 5, 6, 8, 10]), i = r.pick([20, 25, 30, 40]); return { q: `A price goes up by ${d}% tomorrow. The holding rate is ${i}% a year. For how many weeks should you buy today? One decimal.`, num: d / i * 52, tol: .11, hint: '$\\delta / i$ in years, times 52.', steps: [`$${d} / ${i} = ${plain(d / i, 3)}$ years`, `$${plain(d / i, 3)} \\cdot 52 = ${plain(d / i * 52, 1)}$ weeks`] }; } },
    { s: 'How long does the lot last?', make: r => { const w = r.int(5, 60) * 10, n = r.int(6, 30); return { q: `To get a discount you must order ${fmt(w * n)} pieces. You sell ${fmt(w)} a week. The product can be sold for ${n - r.int(-4, 4)} weeks. How many weeks does the order last?`, num: n, tol: .01, hint: 'Divide.', steps: [`$${plain(w * n)} / ${w} = ${n}$ weeks`, 'Then compare it with the time in which the product can be sold.'] }; } },
    /* Part 5: 19-23 */
    { s: 'Lot of a machine', make: r => { const u = r.pick([.2, .25, .5, .6, .75]), Q = r.int(3, 20) * 100, h = r.pick([2, 4, 5, 10]), K = r.int(1, 9) * 100, D = Q * Q * h * (1 - u) / 2 / K; return { q: `A machine makes ${plain(100 / u)} pieces a day, and 100 a day are used. The yearly demand is ${plain(D)}, a setup costs ${K}, holding costs ${h}. What is the best lot? (Round to tens.)`, num: Q, tol: 12, hint: 'Use $h(1 - d/p)$ in the formula.', steps: [`$h(1 - ${u}) = ${plain(h * (1 - u), 2)}$`, `$\\sqrt{2 \\cdot ${K} \\cdot ${plain(D)} / ${plain(h * (1 - u), 2)}} \\approx ${Q}$`] }; } },
    { s: 'Highest stock', make: r => { const p = r.int(4, 12) * 50, d = p - r.int(1, 3) * 50, Q = p * r.int(2, 9); return { q: `A machine makes ${p} pieces a day. At the same time ${d} a day are used. A lot has ${fmt(Q)} pieces. How high does the stock rise?`, num: Q * (1 - d / p), tol: .5, hint: 'Days of production times the growth per day.', steps: [`$${Q} / ${p} = ${Q / p}$ days`, `$${Q / p} \\cdot (${p} - ${d}) = ${Q / p * (p - d)}$`] }; } },
    { s: 'A cheaper setup', make: r => { const f = r.pick([4, 9, 16, 25]), Q = r.int(4, 30) * 60; return { q: `The setup cost falls to $\\frac{1}{${f}}$ of the old value. The best lot was ${fmt(Q)}. What is the new best lot?`, num: Q / root(f), tol: .5, hint: 'Square root of the factor.', steps: [`$\\sqrt{${f}} = ${root(f)}$`, `$${Q} / ${root(f)} = ${plain(Q / root(f))}$`] }; } },
    { s: 'What may the tool cost?', make: r => { const n = r.int(10, 60), s = r.int(2, 20) * 50, y = r.int(2, 5); return { q: `A machine has ${n} setups a year. A tool saves ${s} per setup and works for ${y} years. If the plan stays the same and interest is ignored, how much may the tool cost at most?`, num: n * s * y, tol: .5, hint: 'Setups per year times saving times years.', steps: [`$${n} \\cdot ${s} \\cdot ${y} = ${n * s * y}$`] }; } },
    { s: 'Time for setups', make: r => { const k = r.int(2, 5), s = r.pick([.25, .5, 1]), n = r.int(5, 20), run = 250 - k * n * s; return { q: `A machine works 250 days a year. Production needs ${plain(run, Number.isInteger(run) ? 0 : 2)} of them. A setup takes ${s} days. There are ${k} products. How many setups per product and year are possible, if all get the same number?`, num: n, tol: .02, hint: 'Free days, divided by the time of a setup, divided by the products.', steps: [`Free: ${plain(k * n * s, 2)} days, that is ${k * n} setups`, `$${k * n} / ${k} = ${n}$`] }; } },
    /* Part 6: 24-27 */
    { s: 'Cost of an order for several weeks', make: r => { const a = r.int(2, 30), b = r.int(2, 30), c = r.int(2, 30), K = r.int(4, 20) * 10, h = r.int(1, 3), v = K + h * (b + 2 * c); return { q: `One order covers three weeks with the needs ${a}, ${b} and ${c}. It arrives in the first week. The order costs ${K}, holding costs ${h} per piece and week. What does it cost together?`, num: v, tol: .01, hint: 'The second need waits one week, the third two weeks.', steps: [`$${K} + ${h} \\cdot (${b} + 2 \\cdot ${c}) = ${v}$`] }; } },
    { s: 'One more week in the same order?', make: r => { const n = r.int(5, 60), w = r.int(1, 4), K = r.int(4, 16) * 10; return { q: `An order arrives in week 1. Should it also cover week ${w + 1} with a need of ${n}? Holding costs 1 per piece and week, a new order costs ${K}. How much do you save if you put this need into the first order? (Negative: you lose.)`, num: K - n * w, tol: .01, hint: `The pieces wait ${w} ${w > 1 ? 'weeks' : 'week'}.`, steps: [`Waiting costs $${n} \\cdot ${w} = ${n * w}$`, `$${K} - ${n * w} = ${K - n * w}$`] }; } },
    { s: 'The table, one step', make: r => { const F1 = r.int(5, 12) * 10, F2 = F1 + r.int(2, 9) * 10, F3 = F2 + r.int(1, 6) * 10, a = r.int(10, 25) * 10, b = r.int(6, 20) * 10, c = r.int(4, 14) * 10, o = [F1 + a, F2 + b, F3 + c], m = Math.min(...o); return { q: `The best costs so far are $F(1) = ${F1}$, $F(2) = ${F2}$, $F(3) = ${F3}$. The last order covers the weeks 2 to 4 for ${a}, or 3 to 4 for ${b}, or only 4 for ${c}. (One order for all four weeks is more expensive.) What is $F(4)$?`, num: m, tol: .01, hint: 'Add the best cost of the weeks before.', steps: [`$${F1} + ${a} = ${o[0]}$, $${F2} + ${b} = ${o[1]}$, $${F3} + ${c} = ${o[2]}$`, `The smallest is ${m}`] }; } },
    { s: 'The simple rule', make: r => { const K = r.int(5, 15) * 12, a = r.int(5, 40), b = r.int(5, 40), c1 = K, c2 = (K + a) / 2, c3 = (K + a + 2 * b) / 3; const n = c2 > c1 ? 1 : c3 > c2 ? 2 : 3; return { q: `An order costs ${K}, holding costs 1 per piece and week. The next two weeks need ${a} and ${b} pieces. The rule adds a week as long as the cost per week falls. How many weeks does the order cover, if you look only at these three weeks?`, num: n, tol: .01, hint: 'Cost per week for 1, 2 and 3 weeks.', steps: [`Per week: ${c1}, ${plain(c2, 1)}, ${plain(c3, 1)}`, `So the order covers ${n} ${n > 1 ? 'weeks' : 'week'}`] }; } },
    /* Part 7: 28-32 */
    { s: 'Order together', make: r => { const T = r.pick([.1, .2, .25, .4, .5]), S = r.int(2, 20) * 800, K = T * T * S / 2; return { q: `Several products come in one truck. The truck costs ${plain(K, Number.isInteger(K) ? 0 : 1)} per order. For all products together, $\\sum h_i D_i = ${plain(S)}$. How many years should lie between two orders? Two decimals.`, num: T, tol: .006, hint: '$\\sqrt{2K / \\sum h_i D_i}$', steps: [`$\\sqrt{2 \\cdot ${plain(K, Number.isInteger(K) ? 0 : 1)} / ${plain(S)}} = \\sqrt{${plain(T * T, 4)}} = ${T}$`] }; } },
    { s: 'The saving of one truck', make: r => { const n = r.int(2, 6), F = r.int(5, 30) * 20, k = r.int(1, 8) * 5, m = r.int(6, 26); return { q: `${n} products come from the same supplier. A delivery costs ${F}, plus ${k} for each kind of product in it. Each product is ordered ${m} times a year. How much do you save per year if all ${n} always come together?`, num: (n - 1) * F * m, tol: .5, hint: 'Only the fixed part is saved.', steps: [`Saved deliveries per date: ${n - 1}`, `$${n - 1} \\cdot ${F} \\cdot ${m} = ${(n - 1) * F * m}$`] }; } },
    { s: 'Pallets', make: r => { const p = r.pick([40, 60, 80, 100]), k = r.int(1, 5), Q = p * k + r.int(8, p - 8), f = x => x / Q + Q / x, a = p * k, b = p * (k + 1), v = f(a) <= f(b) ? a : b; return { q: `The best order size is ${Q}. The supplier sells only full pallets of ${p}. Which amount do you order?`, num: v, tol: .01, hint: 'Compare the two neighbors as factors: which one is nearer?', steps: [`Neighbors: ${a} and ${b}`, `$${Q}/${a} = ${plain(Q / a, 3)}$ and $${b}/${Q} = ${plain(b / Q, 3)}$. The smaller factor wins: ${v}`] }; } },
    { s: 'Both sides', make: r => { const a = r.int(1, 8), b = r.int(1, 8), h = r.pick([1, 2, 4]), Q = r.int(3, 20) * 20, D = Q * Q * h / 2 / (10 * (a + b)); return { q: `An order costs the buyer ${10 * a} and the supplier ${10 * b}. Holding costs the buyer ${h} per piece and year. The demand is ${plain(D, Number.isInteger(D) ? 0 : 2)} a year. Which order size is best for both together?`, num: Q, tol: .6, hint: 'Put both order costs into $K$.', steps: [`$K = ${10 * (a + b)}$`, `$\\sqrt{2 \\cdot ${10 * (a + b)} \\cdot ${plain(D, 2)} / ${h}} = ${Q}$`] }; } },
    { s: 'The date decides', make: r => { const w = r.int(5, 40) * 5, e = r.int(3, 14), l = r.int(2, 12); return { q: `The best order size covers ${e} weeks. The product can be sold for ${l} weeks after it arrives. You sell ${w} pieces a week. What is the largest amount that you should order?`, num: w * Math.min(e, l), tol: .5, hint: 'The smaller number of weeks.', steps: [`Weeks: ${Math.min(e, l)}`, `$${w} \\cdot ${Math.min(e, l)} = ${w * Math.min(e, l)}$`] }; } }],
  quiz: [
    { q: 'Which cost belongs to $K$?', opts: [['The freight for a container, half full or full', 'It is paid once for each order.'], ['The freight per piece', 'It belongs to the price of the piece.'], ['The yearly salary of the buyer', 'It does not change with one order more.']] },
    { q: 'Demand 5,000 a year, 40 per order, holding 10 per piece and year. What is the best order size?', num: 200, tol: .5, hint: '$\\sqrt{2 \\cdot 40 \\cdot 5000 / 10}$', why: '$\\sqrt{40{,}000} = 200$.' },
    { q: 'Holding cost 9,000 a year, ordering cost 1,000. What should you do?', opts: [['Order about a third of the amount, three times as often', '$\\sqrt{9} = 3$.'], ['Order a ninth of the amount', 'The square root is missing.'], ['Order more at a time', 'This makes the holding cost even larger.']] },
    { q: 'What is the highest extra cost of a rhythm of 1, 2, 4, 8, ... weeks, in percent? One decimal.', num: 6.1, tol: .1, hint: 'Wrong by $\\sqrt{2}$ at most.', why: '$\\frac{1}{2}(1.414 + 0.707) = 1.061$.' },
    { q: 'Nobody in the company knows $K$. What can you still say?', opts: [['The pattern: order in proportion to the square root of the value', '$K$ is a common factor. It moves all products together.'], ['Nothing', 'The exchange curve needs only sales data.'], ['Order everything once a month', 'This is above the curve, unless all products are equal.']] },
    { q: 'Three products: values 100, 900 and 2,500. 27 orders in total. How many go to the largest one?', num: 15, tol: .05, hint: 'Roots 10, 30, 50.', why: '$27 \\cdot \\frac{50}{90} = 15$.' },
    { q: 'The bottom for the lowest price is allowed. What about the other prices?', opts: [['You do not have to look at them', 'Their curves lie above at every amount.'], ['You must compare all of them', 'Only if the bottom is not allowed.'], ['Take the average', 'An average of plans is not a plan.']] },
    { q: 'A discount of 2% ends today. Your holding rate is 26%. For how many weeks do you buy?', num: 4, tol: .1, hint: '$\\frac{2}{26} \\cdot 52$', why: '4 weeks. For half a year you would need a discount of 13%.' },
    { q: 'A setup becomes four times cheaper. What happens to the cycle stock at the best lot?', opts: [['It falls to a half', 'The lot grows with the square root of $K$.'], ['It falls to a quarter', 'Only if the lot were proportional to $K$.'], ['It stays the same', 'Then you do not use the advantage.']] },
    { q: 'Needs: 30, 20, 50. An order costs 60, holding 1 per piece and week. What does the best plan cost?', num: 140, tol: .1, hint: 'Test: all at once, 1+2 then 3, 1 then 2+3.', why: 'All at once: $60 + 20 + 100 = 180$. Weeks 1 and 2, then 3: $60 + 20 + 60 = 140$. Week 1, then 2 and 3: $60 + 60 + 50 = 170$.' },
    { q: 'Why does a best plan for uneven needs never order while there is stock left?', opts: [['The rest could have been bought with the new order, and would not have waited', 'Same number of orders, less holding.'], ['Because the warehouse is too small', 'The proof does not use the size of the warehouse.'], ['Because the supplier does not allow it', 'He does not even know your stock.']] },
    { q: 'You buy 40 products from one supplier. What do you decide first?', opts: [['How often his truck comes', 'The truck is the largest part of the order cost.'], ['The EOQ of each product', '40 different dates would mean 40 trucks.'], ['The EOQ of the most important product only', 'The others should be on its truck.']] },
    { q: 'What does the EOQ not tell you?', opts: [['When to order', 'For this you need the lead time and the uncertainty: S7.'], ['How much to order', 'This is exactly what it tells you.'], ['What a wrong size costs', 'You can calculate it with $\\frac{1}{2}(r + 1/r)$.']] }],
  handoff: ['s6', 'You can now decide how much to order. All formulas used a demand that you know. The next lesson asks where this number comes from, and how wrong it is.'],
  figs: {
    lamp(b) { figure(b, 'Where are the lamps today?', 'Cost per year in million VND, for one order size.'); let Q = 6000; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 300, w => { const F = frame(w, 300, [1000, 12000, [2000, 4000, 6000, 8000, 10000, 12000], 'lamps per order'], [0, 800, [0, 200, 400, 600, 800], 'million VND a year']), o = q => LK * LD / q / 1000, k = q => LH * q / 2000; return F.grid + `<path d="${F.curve(o)}" fill="none" stroke="var(--navy)" stroke-width="3"/><path d="${F.curve(k)}" fill="none" stroke="var(--hot)" stroke-width="3"/><path d="${F.curve(q => o(q) + k(q))}" fill="none" stroke="var(--teal)" stroke-width="4"/><path data-k="l" d="M${F.X(Q)} ${F.Y(0)}V${F.Y(o(Q) + k(Q))}" stroke="var(--ink)" stroke-dasharray="5 4"/><circle data-k="p" cx="${F.X(Q)}" cy="${F.Y(o(Q) + k(Q))}" r="8" fill="var(--teal)"/>`; }, 'Ordering, holding and total cost'), go = () => { draw(); const o = LK * LD / Q, k = LH * Q / 2; say.innerHTML = `${fmt(Q)} lamps, ${fmt(LD / Q, 1)} orders a year. Ordering <b>${fmt(o / 1000)}</b> + holding <b>${fmt(k / 1000)}</b> = ${fmt((o + k) / 1000)} million. That is ${pc((o + k) / LM - 1, 1)} above the best.`; }; b.append(legend([['Ordering', 'var(--navy)'], ['Holding', 'var(--hot)'], ['Together', 'var(--teal)']])); controls(b, range('Lamps per order', { min: 1000, max: 12000, step: 200, value: Q, show: v => fmt(v) }, v => { Q = v; go(); })); b.append(say); go(); },
    calendar(b) { figure(b, 'The nearest rhythm', 'Extra cost of 1, 2, 4, 8 or 16 weeks, for every best interval.'); let t = 5.5; const ex = x => { const p = 2 ** Math.max(0, Math.min(4, Math.round(Math.log2(x)))), r = p / x; return [((r + 1 / r) / 2 - 1) * 100, p]; }, L = Math.log2, say = el('<p class="say" role="status"></p>'), draw = plot(b, 270, w => { const F = frame(w, 270, [0, 4, [0, 1, 2, 3, 4], 'best interval in weeks', v => 2 ** v], [0, 8, [0, 2, 4, 6, 8], 'extra cost in percent']); return F.grid + `<path d="M48 ${F.Y(6.066)}H${w - 12}" stroke="var(--hot)" stroke-dasharray="6 4" stroke-width="2"/><path d="${F.curve(v => ex(2 ** v)[0], 0, 4, 320)}" fill="none" stroke="var(--teal)" stroke-width="4"/><circle data-k="p" cx="${F.X(L(t))}" cy="${F.Y(ex(t)[0])}" r="8" fill="var(--navy)"/>`; }, 'Extra cost of a power-of-two rhythm'), go = () => { draw(); const [e, p] = ex(t); say.innerHTML = `Best interval ${fmt(t, 1)} weeks. Take <b>${p} ${p > 1 ? 'weeks' : 'week'}</b>. Extra cost: <b>${fmt(e, 1)}%</b>. The dashed line is the limit, 6.1%.`; }; controls(b, range('Best interval', { min: 1, max: 16, step: .1, value: t, show: v => fmt(v, 1) + ' weeks' }, v => { t = v; go(); })); b.append(say); go(); },
    exchange(b) { figure(b, 'Work against money', '500 real products. Every point on the curve is a good plan.'); let wk = 4; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 310, w => { const F = frame(w, 310, [2000, 28000, [5000, 10000, 15000, 20000, 25000], 'order lines a year'], [0, 150, [0, 50, 100, 150], 'cycle stock in thousand pounds']), [n, s] = same(wk); return F.grid + `<path d="${F.curve(x => curve(x) / 1000)}" fill="none" stroke="var(--teal)" stroke-width="4"/>` + [1, 2, 3, 4, 6, 8].map(v => { const [a, c] = same(v); return `<circle cx="${F.X(a)}" cy="${F.Y(c / 1000)}" r="${v === wk ? 9 : 5}" fill="var(--hot)" opacity="${v === wk ? 1 : .5}"/>`; }).join('') + `<path data-k="v" d="M${F.X(n)} ${F.Y(s / 1000)}V${F.Y(curve(n) / 1000)}" stroke="var(--navy)" stroke-width="3"/><circle data-k="c" cx="${F.X(n)}" cy="${F.Y(curve(n) / 1000)}" r="8" fill="var(--navy)"/>`; }, 'Exchange curve'), go = () => { draw(); const [n, s] = same(wk); say.innerHTML = `Everything every ${wk === 1 ? 'week' : wk + ' weeks'}: ${fmt(n)} orders and £${fmt(s)}. With the same work, <b>£${fmt(curve(n))}</b> is enough.`; }; b.append(legend([['Good plans', 'var(--teal)'], ['The same rhythm for all', 'var(--hot)']])); controls(b, seg('Same rhythm', [1, 2, 3, 4, 6, 8].map(v => [v, v + (v > 1 ? ' weeks' : ' week')]), 4, v => { wk = +v; go(); })); b.append(say); go(); },
    offer(b) { figure(b, 'Three bowls, one path', 'Total cost per year with the goods, in million VND. Only the thick pieces are possible.'); let Q = 6000; const say = el('<p class="say" role="status"></p>'), tc = (q, c) => (LD * c + LK * LD / q + LI * c * q / 2) / 1000, draw = plot(b, 320, w => { const F = frame(w, 320, [1500, 16000, [2000, 5000, 8000, 12000, 16000], 'lamps per order'], [14400, 15200, [14400, 14600, 14800, 15000, 15200], 'million VND a year'], 56), ends = [5000, 12000, 16000]; return F.grid + BR.map(([a, c], i) => `<path d="${F.curve(q => tc(q, c))}" fill="none" stroke="var(--teal)" stroke-width="1.5" opacity=".6"/><path d="${F.curve(q => tc(q, c), Math.max(1500, a), ends[i])}" fill="none" stroke="var(--teal)" stroke-width="5"/>`).join('') + `<circle data-k="p" cx="${F.X(Q)}" cy="${F.Y(Math.min(15200, total(Q) / 1000))}" r="8" fill="var(--hot)"/>`; }, 'Total cost with price steps'), go = () => { draw(); say.innerHTML = `${fmt(Q)} lamps at ${BR.filter(x => Q >= x[0]).at(-1)[1]}: <b>${fmt(total(Q) / 1000, 1)}</b> million. The best three candidates: ${fmt(LQ)} (${fmt(total(LQ) / 1000, 1)}), 5,000 (${fmt(total(5000) / 1000, 1)}), 12,000 (${fmt(total(12000) / 1000, 1)}).`; }; controls(b, range('Lamps per order', { min: 1500, max: 16000, step: 100, value: Q, show: v => fmt(v) }, v => { Q = v; go(); })); b.append(say); go(); },
    setup(b) { figure(b, 'Cheaper setups, smaller lots', 'Stock of the metal arms over 60 working days.'); let K = 8000; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 270, w => { const F = frame(w, 270, [0, 60, [0, 10, 20, 30, 40, 50, 60], 'working days'], [0, 2200, [0, 500, 1000, 1500, 2000], 'arms in stock']), Q = eoq(K, LD, 70), up = Q / 400, cyc = Q / 120, top = Q * .7, p = [[0, 0]]; for (let t = 0; t < 60; t += cyc) { p.push([t + up, top], [t + cyc, 0]); } let d = ''; for (let i = 0; i < p.length; i++) { let [x, y] = p[i]; if (x > 60) { const [a, c] = p[i - 1]; y = c + (y - c) * (60 - a) / (x - a); x = 60; d += `L${F.X(x).toFixed(1)} ${F.Y(y).toFixed(1)}`; break; } d += `${i ? 'L' : 'M'}${F.X(x).toFixed(1)} ${F.Y(y).toFixed(1)}`; } return F.grid + `<path d="${d}" fill="none" stroke="var(--teal)" stroke-width="3" stroke-linejoin="round"/><path data-k="a" d="M48 ${F.Y(top / 2)}H${w - 12}" stroke="var(--hot)" stroke-width="2" stroke-dasharray="6 4"/>`; }, 'Stock over time'), go = () => { draw(); const Q = eoq(K, LD, 70); say.innerHTML = `Setup ${fmt(K)}: best lot <b>${fmt(Q)}</b>, average stock ${fmt(Q * .35)}, cost ${fmt(root(2 * K * LD * 70))} a year, ${fmt(LD / Q, 1)} setups.`; }; b.append(legend([['Stock', 'var(--teal)'], ['Average', 'var(--hot)']])); controls(b, range('Cost of a setup', { min: 500, max: 12000, step: 500, value: K, show: v => fmt(v) }, v => { K = v; go(); })); b.append(say); go(); },
    uneven(b) { figure(b, 'Which weeks get an order?', 'Switch an order on or off. Each order covers all weeks until the next one.'); let K = 100; const tg = [], on = [1, 0, 0, 1, 0, 0], o = el('<div class="row"></div>'), h = el('<div></div>'), say = el('<p class="say" role="status"></p>'); const go = () => { const L = []; on.forEach((v, i) => { if (v) L.push([i, i]); else L.at(-1)[1] = i; }); const st = UD.map((_, t) => { const [s, z] = L.find(([a, c]) => t >= a && t <= c); return sum(UD.slice(t + 1, z + 1)); }), hold = sum(st), c = K * L.length + hold, B = best(UD, K); flow(h, hbars(UD.map((d, i) => [`Week ${i + 1}, need ${d}`, st[i], on[i] ? 'teal' : 'hot', 'w' + i]), 180)); tg.forEach((x, i) => { x.setAttribute('aria-pressed', !!on[i]); }); say.innerHTML = `${L.length} ${L.length > 1 ? 'orders' : 'order'}: ${fmt(K * L.length)}, holding: ${hold}. Together <b>${fmt(c)}</b>. ${c <= B[0] ? 'This is the best plan.' : 'There is a cheaper plan.'} The bars show what is left at the end of the week.`; }; UD.forEach((_, i) => { const x = el(`<button type="button" class="tog"${i ? '' : ' disabled'}>Week ${i + 1}</button>`); x.onclick = () => { on[i] = on[i] ? 0 : 1; go(); }; o.append(x); tg.push(x); }); controls(b, ...$$('button', o)); b.append(h); controls(b, range('Cost of an order', { min: 10, max: 300, step: 10, value: K }, v => { K = v; go(); })); b.append(say); go(); }
  } };
}
