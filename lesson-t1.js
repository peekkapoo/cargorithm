/* T1: algebra and notation. Case: two delivery offers for a small store. Money in thousand VND. */
{ const R = String.raw, A0 = 180, A1 = 6, B0 = 60, B1 = 10;
Lessons.t1 = { code: 'T1', title: 'Algebra and how to read notation', lead: 'Formulas in supply chain books look hard mostly because nobody explained how to read them. In three days you will read them aloud, rearrange them, and trust the result.', strands: {},
  days: [['Letters and equations', ['offers', 'letters', 'expand', 'solve', 'drill1'], 60, 'You will turn a choice between two suppliers into one equation, and solve it.'],
    ['Percentages, any letter, inequalities', ['percent', 'any', 'ineq', 'drill2'], 60, 'You will compute prices from margins, and find when one offer is better.'],
    ['Sums', ['sigma', 'rules', 'stack', 'code', 'limits', 'drill3', 'mixed'], 70, 'You will read the sign Σ, which appears in almost every model of this course.']],
  sections: [
  { id: 'offers', lens: 'sc', title: 'Two couriers, one choice', html: R`
<p>A small store sends boxes to its customers every week. Two couriers make an offer. Money is in thousand VND.</p>
<ul><li><b>Courier A</b> asks for <b>${A0}</b> per week, plus <b>${A1}</b> for each box.</li><li><b>Courier B</b> asks for <b>${B0}</b> per week, plus <b>${B1}</b> for each box.</li></ul>
<p>Before you calculate anything, make a guess. Then move the slider and see.</p>
<div data-ask="0"></div>
<div data-fig="offers"></div>
<p>The slider finds the answer by trying. That works for one question about one week. A planner has thousands of such questions, with prices that change. So we want a method that finds the number directly. That method is algebra.</p>` },
  { id: 'letters', lens: 'math', title: 'A letter is a number you have not chosen yet', html: R`
<p>Write $n$ for the number of boxes in a week. The weekly cost of courier A is</p>
$$C_A = ${A0} + ${A1}n$$
<p>Read it aloud: "C A equals one hundred eighty plus six n". Two habits of notation are hidden here:</p>
<ul><li>$${A1}n$ means $${A1} \times n$. The multiplication sign is left out.</li><li>The small $A$ in $C_A$ is a [[subscript::A small label below the line. It names which one is meant. It is not a calculation]]. It says whose cost this is. $C_A$ and $C_B$ are two different numbers.</li></ul>
<p>Some words you will meet in every lesson:</p>
<div class="scroll"><table><thead><tr><th>Word</th><th>Meaning</th><th>Here</th></tr></thead><tbody>
<tr><td>[[Variable::A quantity that can change, or that you still have to choose]]</td><td>A quantity that can change</td><td>$n$, the number of boxes</td></tr>
<tr><td>[[Parameter::A number that is fixed for the problem in front of you, but may differ in the next problem]]</td><td>A number given by the situation</td><td>${A0} and ${A1}</td></tr>
<tr><td>Expression</td><td>A recipe for a number, with no equals sign</td><td>$${A0} + ${A1}n$</td></tr>
<tr><td>Equation</td><td>A claim that two expressions are equal</td><td>$${A0} + ${A1}n = 300$</td></tr></tbody></table></div>
<h3>The order of operations</h3>
<p>Brackets come first, then powers, then multiplication and division, then addition and subtraction. So for $n = 20$:</p>
$$${A0} + ${A1} \times 20 = ${A0} + 120 = 300 \qquad \text{not} \qquad 186 \times 20$$
<div data-ask="1"></div>` },
  { id: 'expand', lens: 'math', title: 'Why you may open a bracket', html: R`
<p>Four stores each receive some boxes of milk and some boxes of coffee. You can count per store and multiply, or count each product and add. The boxes are the same boxes, so both counts must agree. Change the numbers and watch the same area being counted in two ways.</p>
<div data-fig="area"></div>
<p>This is the [[distributive law::a(b + c) = ab + ac. A number outside a bracket multiplies every term inside it]]:</p>
$$a(b + c) = ab + ac$$
<p>Used from left to right it opens a bracket. Used from right to left it collects terms: $6n + 10n = (6 + 10)n = 16n$.</p>
<p>A minus sign in front of a bracket is the number $-1$, so it changes every sign inside:</p>
$$20 - (n - 3) = 20 - n + 3 = 23 - n$$
<div class="key"><p><b>The most common mistake</b> is to change only the first sign. If you are unsure, test your result with a number. For $n = 5$ the left side is $20 - 2 = 18$, and the right side is $23 - 5 = 18$.</p></div>` },
  { id: 'solve', lens: 'math', title: 'Solve: do the same thing to both sides', html: R`
<p>The two couriers cost the same when</p>
$$${A0} + ${A1}n = ${B0} + ${B1}n$$
<p>An equation is a balance. If you do the same thing to both sides, it stays in balance. The goal is to end with $n$ alone on one side. Try it. Every button is a legal move, but not every move helps.</p>
<div data-fig="balance"></div>
<p>The short way, with the reason for each line:</p>
<div class="scroll"><table class="work"><tbody>
<tr><td>$${A0} + ${A1}n = ${B0} + ${B1}n$</td><td>the claim</td></tr><tr><td>$120 + 6n = 10n$</td><td>subtract 60 from both sides</td></tr><tr><td>$120 = 4n$</td><td>subtract $6n$ from both sides</td></tr><tr><td>$30 = n$</td><td>divide both sides by 4</td></tr></tbody></table></div>
<p><b>Always check.</b> Put 30 back: $180 + 6 \times 30 = 360$ and $60 + 10 \times 30 = 360$. Both sides agree. At 30 boxes a week the couriers cost the same. This number is called the [[break-even point::The quantity at which two options cost the same, or at which profit is zero]].</p>
<p>Look at what $n = 30$ is made of. Courier A costs 120 more per week. It saves 4 on each box. So you need $120 / 4 = 30$ boxes to earn back the difference. A good answer can be explained like this, without letters.</p>` },
  { id: 'drill1', lens: 'math', title: 'Practice for day 1', html: R`
<p>Work on paper. Type the result as a number. If you are stuck, open one step, then try to finish alone. "New numbers" gives you the same kind of problem again. Move on when you can solve one without help.</p>
<div data-drills="0-6"></div>` },
  { id: 'percent', lens: 'sc', title: 'Percentages: always ask "of what?"', html: R`
<p>Percent means "per hundred": $25\% = 25/100 = 0.25$. The number alone says nothing. You must know what it is a percentage <b>of</b>.</p>
<p>The store buys a carton of milk for 27 and sells it for 36. The profit is 9. Two managers describe the same 9:</p>
$$\text{margin} = \frac{\text{price} - \text{cost}}{\text{price}} = \frac{9}{36} = 25\% \qquad\quad \text{markup} = \frac{\text{price} - \text{cost}}{\text{cost}} = \frac{9}{27} = 33.3\%$$
<p>[[Margin::Profit as a share of the selling price]] is a share of the price. [[Markup::Profit as a share of the cost]] is a share of the cost. Companies lose real money when one person says "25%" and the other hears the other one.</p>
<h3>Changes in percent multiply</h3>
<p>A price of 100 rises by 20%, then falls by 20%. It does not return to 100:</p>
$$100 \times 1.20 \times 0.80 = 96$$
<p>The second 20% is taken of 120, not of 100. To add a percentage $r$, multiply by $(1 + r)$. To take it off, multiply by $(1 - r)$.</p>
<div data-ask="2"></div>` },
  { id: 'any', lens: 'math', title: 'Solve for any letter', html: R`
<p>The store wants a margin of 25% on every product. For each cost it needs the price. So we do not want one number. We want a new formula. Write $p$ for the price, $c$ for the cost and $m$ for the margin:</p>
<div class="scroll"><table class="work"><tbody>
<tr><td>$m = \dfrac{p - c}{p}$</td><td>the definition</td></tr><tr><td>$mp = p - c$</td><td>multiply both sides by $p$</td></tr><tr><td>$c = p - mp$</td><td>add $c$, subtract $mp$</td></tr><tr><td>$c = p(1 - m)$</td><td>collect the terms with $p$</td></tr><tr><td>$p = \dfrac{c}{1 - m}$</td><td>divide both sides by $(1 - m)$</td></tr></tbody></table></div>
<p>Test it: cost 27 and margin 0.25 give $27 / 0.75 = 36$. Correct.</p>
<p>The moves are the same as with numbers. The only new idea is step 4. When the letter you want appears twice, bring both terms to one side and collect them.</p>
<div class="key"><p><b>You will use this often.</b> In lesson S5 you will solve a cost equation for the order size. In lesson S7 you will solve a service target for the safety stock. Each time it is these same five lines.</p></div>` },
  { id: 'ineq', lens: 'math', title: 'Inequalities: when is A the better choice?', html: R`
<p>The break-even point says where the couriers are equal. The decision needs more: for which $n$ is A <b>cheaper</b>?</p>
$$${A0} + ${A1}n &lt; ${B0} + ${B1}n$$
<div class="scroll"><table class="work"><tbody><tr><td>$120 + 6n &lt; 10n$</td><td>subtract 60</td></tr><tr><td>$120 &lt; 4n$</td><td>subtract $6n$</td></tr><tr><td>$30 &lt; n$</td><td>divide by 4</td></tr></tbody></table></div>
<p>A is cheaper for more than 30 boxes. As an interval this is $(30, \infty)$. A round bracket means that the end is not included. A square bracket means that it is.</p>
<h3>The one rule that is different</h3>
<p>You may add or subtract anything, and multiply or divide by a positive number. But if you multiply or divide by a <b>negative</b> number, the sign turns around. {{osa}} The reason is simple: $2 &lt; 5$, but $-2 &gt; -5$. A minus mirrors the number line. See it:</p>
<div data-fig="mirror"></div>
<p>Example: the store has 80 cartons and sells 12 a day. It wants to order before the stock falls below 20. For how many days $t$ is the stock still at least 20?</p>
$$80 - 12t \ge 20 \;\Rightarrow\; -12t \ge -60 \;\Rightarrow\; t \le 5$$
<p>The sign turned in the last step. Five days are fine, the sixth is not. This is the first sketch of a [[reorder point::The stock level at which you place the next order]], which returns in lesson S7.</p>` },
  { id: 'drill2', lens: 'math', title: 'Practice for day 2', html: R`<p>Two of these problems have an answer that must be a whole number. Read what is asked: the smallest, or the largest.</p><div data-drills="6-12"></div>` },
  { id: 'sigma', lens: 'math', title: 'Σ is a short way to write "add them all"', html: R`
<p>Here are the cartons of milk that the store sold in one week:</p>
$$x_1 = ${Store.milk[0]},\; x_2 = ${Store.milk[1]},\; x_3 = ${Store.milk[2]},\; x_4 = ${Store.milk[3]},\; x_5 = ${Store.milk[4]},\; x_6 = ${Store.milk[5]},\; x_7 = ${Store.milk[6]}$$
<p>The subscript is now a position: $x_3$ is the third day. To say "add all seven days" we write</p>
$$\sum_{i=1}^{7} x_i = x_1 + x_2 + x_3 + x_4 + x_5 + x_6 + x_7 = ${Store.milk.slice(0, 7).reduce((a, b) => a + b)}$$
<p>Read it aloud: "the sum of x i, for i from one to seven". The sign has four parts. Below it stands the name of the counter and where it starts. Above it stands where the counter stops. To its right stands what to add each time. {{osa}}</p>
<p>Change each part and watch the long form.</p>
<div data-fig="sigma"></div>
<p>If you know a loop from programming, this is the same thing: start, stop, and what to do each time. You will write it that way in lesson D1.</p>
<h3>Averages</h3>
<p>The average of $n$ values is their sum divided by how many there are. A bar over the letter is the usual sign for it:</p>
$$\bar{x} = \frac{1}{n}\sum_{i=1}^{n} x_i$$
<div data-ask="3"></div>` },
  { id: 'rules', lens: 'math', title: 'Two rules that are always true, and one that never is', html: R`
<p>Both rules come directly from the distributive law and from the fact that you may add in any order.</p>
<p><b>1. A constant factor can move outside.</b> If every carton costs 27, you can price each day and add, or add first and price once:</p>
$$\sum_{i=1}^{n} 27x_i = 27x_1 + 27x_2 + \dots = 27\sum_{i=1}^{n} x_i$$
<p><b>2. A sum of two things splits.</b> Milk and coffee can be added together by day, or separately:</p>
$$\sum_{i=1}^{n} (x_i + y_i) = \sum_{i=1}^{n} x_i + \sum_{i=1}^{n} y_i$$
<p>One detail surprises many people. Adding a constant $k$ for each of $n$ days gives $\sum_{i=1}^{n} k = nk$, not $k$.</p>
<p><b>What never works in general:</b> splitting a product.</p>
$$\sum p_i x_i \;\ne\; \sum p_i \cdot \sum x_i$$
<p>Take two products. Prices are 10 and 20, quantities are 3 and 1. Revenue is $10 \cdot 3 + 20 \cdot 1 = 50$. The wrong way gives $30 \cdot 4 = 120$. Multiply first, item by item, and then add. In lesson T12 this pattern gets a name: the dot product.</p>
<h3>Weighted average</h3>
<p>If you buy 10 cartons at 26 and 30 cartons at 28, the average price per carton is not 27. More cartons were bought at 28, so 28 must count more:</p>
$$\frac{\sum w_i x_i}{\sum w_i} = \frac{10 \cdot 26 + 30 \cdot 28}{10 + 30} = \frac{1100}{40} = 27.5$$` },
  { id: 'stack', lens: 'math', title: 'A sum you can see: 1 + 2 + 3 + … + n', html: R`
<p>A store receives $n$ boxes and sells one per day. In the evening of each day you count the stock before the last sale: $n$, then $n-1$, down to 1. What is the total of all those counts? Take the staircase, copy it, turn the copy, and fit the two together.</p>
<div data-fig="stack"></div>
<p>Two staircases make a rectangle with $n$ rows and $n + 1$ columns. So one staircase is half of it:</p>
$$\sum_{k=1}^{n} k = \frac{n(n+1)}{2}$$
<p>The <b>average</b> stock is this total divided by $n$ days, which is $(n+1)/2$. If you receive 100 boxes and sell them evenly, you hold about 50 on average.</p>
<div class="key"><p><b>Remember this result.</b> "Average stock is about half of what you order" is one of the two parts of the most famous formula in inventory management, the EOQ. You have just proved that part. The other part comes in lesson T2.</p></div>` },
  { id: 'code', lens: 'tech', title: 'The same sums in Python', html: R`
<p>You do not need to know Python yet. Read the program first. Decide what it will print. Then press Run. Research on teaching code suggests this order: predict, run, investigate, and only then change and write. {{prm}}</p>
<div data-run="0"></div>
<p>Now change one thing: let the sum run over the weekend only, days 6 and 7. In Python, <code>x[5:7]</code> takes the sixth and the seventh value. Lesson D1 explains why.</p>` },
  { id: 'limits', lens: 'math', title: 'When algebra goes wrong', html: R`
<div class="scroll"><table><thead><tr><th>Mistake</th><th>Why it is wrong</th><th>How to catch it</th></tr></thead><tbody>
<tr><td>$(a + b)^2 = a^2 + b^2$</td><td>The middle part is missing: $(a+b)^2 = a^2 + 2ab + b^2$</td><td>Try $a = b = 1$: 4 is not 2</td></tr>
<tr><td>$\dfrac{a + b}{a} = b$</td><td>You may cancel a factor, not a term. The correct result is $1 + b/a$</td><td>Try $a = 2$, $b = 4$: 3 is not 4</td></tr>
<tr><td>Dividing by something that can be zero</td><td>Margin $= (p - c)/p$ has no value when $p = 0$, for example for a free sample</td><td>Ask when the bottom is zero</td></tr>
<tr><td>Adding boxes to cartons</td><td>The units differ</td><td>Write the unit next to every number</td></tr>
<tr><td>Averaging averages</td><td>A mean of 2 days and a mean of 20 days do not count the same</td><td>Go back to the sums, or use weights</td></tr></tbody></table></div>
<h3>Check the units</h3>
<p>Units follow the same algebra as numbers. In $C_A = ${A0} + ${A1}n$, the second term is (thousand VND per box) × (boxes per week) = thousand VND per week. The first term has the same unit, so they may be added. If the units do not match, the formula is wrong, and you know it before you put in a single number.</p>` },
  { id: 'drill3', lens: 'math', title: 'Practice for day 3', html: R`<p>Write the long form first, at least the first two terms and the last one. Then calculate.</p><div data-drills="12-18"></div>` },
  { id: 'mixed', lens: 'sc', title: 'Several steps at once', html: R`<p>Real questions do not say which rule you need. Before you calculate, write down what is known, what is asked, and which steps lie between them.</p><div data-drills="18-21"></div>` }],
  asks: [
    { q: 'The store sends about 40 boxes a week. Which courier do you expect to be cheaper?', opts: [['Courier A, with the high weekly fee', `A costs $180 + 6 \\times 40 = 420$. B costs $60 + 10 \\times 40 = 460$. With many boxes the low price per box wins.`], ['Courier B, with the low weekly fee', 'B starts lower, but each box costs 4 more. Move the slider to 40.'], ['They cost the same', 'There is a number of boxes where this is true. Look for it with the slider.']] },
    { q: 'What is $50 + 4n$ when $n = 15$?', num: 110, tol: .01, hint: 'Multiply first: $4 \\times 15$. Then add 50.', why: '$50 + 60 = 110$. If you got 810, you added before you multiplied.' },
    { q: 'A supplier raises a price by 10%, then gives a 10% discount on the new price. Compared with the start, the price is now', opts: [['1% lower', '$1.10 \\times 0.90 = 0.99$. The discount is taken from a larger number than the increase.'], ['the same', 'The two percentages are taken of different numbers. Multiply 1.10 by 0.90.'], ['1% higher', 'Right size, wrong direction. Multiply 1.10 by 0.90.']] },
    { q: 'How many numbers does $\\sum_{i=3}^{7} x_i$ add?', num: 5, tol: .01, hint: 'List the values of the counter: 3, 4, and so on.', why: 'The counter takes the values 3, 4, 5, 6 and 7. That is $7 - 3 + 1 = 5$ numbers. Forgetting the "+ 1" is such a common mistake that it has a name: the off-by-one error.' }],
  runs: [{ start: R`
x = [${Store.milk.slice(0, 7).join(', ')}]      # cartons sold, day 1 to day 7

total = sum(x)
average = total / len(x)
cost = sum(27 * x_i for x_i in x)

print("total  ", total)
print("average", average)
print("cost   ", cost, "and", 27 * total)` }],
  drills: [
    { s: 'Order of operations', make: r => { const a = r.int(20, 90), b = r.int(3, 9), n = r.int(6, 25); return { q: `Calculate $${a} + ${b}n$ for $n = ${n}$.`, num: a + b * n, hint: 'Multiplication comes before addition.', steps: [`$${b} \\times ${n} = ${b * n}$`, `$${a} + ${b * n} = ${a + b * n}$`] }; } },
    { s: 'Brackets and powers', make: r => { const a = r.int(2, 5), b = r.int(1, 4), n = r.int(2, 6), c = r.int(3, 20); return { q: `Calculate $${a}(n + ${b})^2 - ${c}$ for $n = ${n}$.`, num: a * (n + b) ** 2 - c, hint: 'Bracket first, then the power, then multiply, then subtract.', steps: [`Bracket: $${n} + ${b} = ${n + b}$`, `Power: $${n + b}^2 = ${(n + b) ** 2}$`, `Multiply: $${a} \\times ${(n + b) ** 2} = ${a * (n + b) ** 2}$`, `Subtract: $${a * (n + b) ** 2} - ${c} = ${a * (n + b) ** 2 - c}$`] }; } },
    { s: 'Open brackets and collect', make: r => { const a = r.int(3, 7), b = r.int(2, 6), c = r.int(2, a - 1), d = r.int(1, 6); return { q: `Simplify $${a}(x + ${b}) - ${c}(x - ${d})$ to the form $kx + m$. What is $m$?`, num: a * b + c * d, hint: `The minus in front of ${c} changes both signs in the second bracket.`, steps: [`First bracket: $${a}x + ${a * b}$`, `Second bracket: $-${c}x + ${c * d}$. Minus times minus is plus.`, `Collect: $${a - c}x + ${a * b + c * d}$, so $m = ${a * b + c * d}$`] }; } },
    { s: 'One unknown', make: r => { const b = r.int(3, 9), n = r.int(5, 24), a = r.int(20, 80); return { q: `Solve $${a} + ${b}n = ${a + b * n}$ for $n$.`, num: n, hint: `First remove the ${a} from the left side.`, steps: [`Subtract ${a} from both sides: $${b}n = ${b * n}$`, `Divide both sides by ${b}: $n = ${n}$`, `Check: $${a} + ${b} \\times ${n} = ${a + b * n}$`] }; } },
    { s: 'Unknown on both sides', make: r => { const b = r.int(2, 6), d = b + r.int(2, 5), n = r.int(6, 30), c = r.int(10, 50), a = c + (d - b) * n; return { q: `Solve $${a} + ${b}n = ${c} + ${d}n$ for $n$.`, num: n, hint: 'Bring the numbers to one side and the terms with $n$ to the other.', steps: [`Subtract ${c}: $${a - c} + ${b}n = ${d}n$`, `Subtract $${b}n$: $${a - c} = ${d - b}n$`, `Divide by ${d - b}: $n = ${n}$`] }; } },
    { s: 'From words to an equation', make: r => { const n = r.int(4, 20) * 5, sv = r.pick([2, 3, 4, 5]), h = r.int(8, 15), f = sv * n; return { q: `A machine costs ${f} (thousand VND) a week to rent. Packing a box takes ${h} by hand and ${h - sv} with the machine. From how many boxes a week does the machine pay for itself?`, num: n, hint: 'Write both weekly costs with the same letter for the number of boxes, and set them equal.', steps: [`By hand: $${h}n$. With the machine: $${f} + ${h - sv}n$`, `Set equal: $${h}n = ${f} + ${h - sv}n$`, `Subtract $${h - sv}n$: $${sv}n = ${f}$`, `$n = ${f}/${sv} = ${n}$. In words: rent divided by the saving per box.`] }; } },
    { s: 'Rearrange a cost formula', make: r => { const c = r.int(3, 12), n = r.int(10, 60), F = r.int(5, 30) * 10; return { q: `Total cost is $T = F + cn$. You know $T = ${F + c * n}$, $F = ${F}$ and $c = ${c}$. Solve the formula for $n$ first, then calculate it.`, num: n, hint: 'Subtract $F$, then divide by $c$.', steps: ['$T - F = cn$', '$n = \\dfrac{T - F}{c}$', `$n = \\dfrac{${F + c * n} - ${F}}{${c}} = ${n}$`] }; } },
    { s: 'Margin', make: r => { const p = r.pick([20, 40, 50, 80, 120]), m = r.pick([10, 15, 20, 25, 30, 35, 40, 45]), c = p * (100 - m) / 100; return { q: `A product costs ${fmt(c, c % 1 ? 1 : 0)} and sells for ${p}. What is the margin, in percent?`, num: m, tol: .06, hint: 'Margin is a share of the price, not of the cost.', steps: [`Profit per unit: $${p} - ${+c.toFixed(1)} = ${+(p - c).toFixed(1)}$`, `Divide by the price: $${+(p - c).toFixed(1)}/${p} = ${m / 100}$`, `That is ${m}%.`] }; } },
    { s: 'Price from a margin', make: r => { const m = r.pick([20, 25, 40, 50, 60]), p = r.int(3, 20) * 10, c = p * (100 - m) / 100; return { q: `A product costs ${c}. Which price gives a margin of ${m}%?`, num: p, tol: .06, hint: `The cost is ${100 - m}% of the price.`, steps: ['$p = \\dfrac{c}{1 - m}$', `$p = \\dfrac{${c}}{1 - ${m / 100}} = \\dfrac{${c}}{${(100 - m) / 100}} = ${p}$`, `Check: profit ${+(p - c).toFixed(1)} is ${m}% of ${p}. If you got ${+(c * (1 + m / 100)).toFixed(1)}, you used the markup.`] }; } },
    { s: 'Unknown in a fraction', make: r => { const a = r.pick([2, 3, 4, 5, 8]), x = a * r.int(4, 20), b = r.int(3, 15); return { q: `Solve $\\dfrac{x}{${a}} + ${b} = ${x / a + b}$ for $x$.`, num: x, hint: `Remove the ${b} first. Then undo the division.`, steps: [`Subtract ${b}: $\\dfrac{x}{${a}} = ${x / a}$`, `Multiply by ${a}: $x = ${x}$`] }; } },
    { s: 'The smallest whole number', make: r => { const b = r.int(2, 6), k = r.int(2, 5), d = b + k, c = r.int(10, 60), g = k * r.int(8, 25) + r.int(1, k - 1 || 1), n = Math.floor(g / k) + 1; return { q: `Offer A costs $${c + g} + ${b}n$ and offer B costs $${c} + ${d}n$. What is the smallest whole number of boxes for which A is cheaper?`, num: n, hint: 'Solve the inequality, then take the next whole number.', steps: [`$${c + g} + ${b}n < ${c} + ${d}n$`, `$${g} < ${k}n$`, `$n > ${g}/${k} = ${fmt(g / k, 2)}$`, `The next whole number is ${n}.`] }; } },
    { s: 'Dividing by a negative number', make: r => { const u = r.int(6, 15), t = r.int(3, 9), R_ = r.int(10, 30), S = R_ + u * t + r.int(0, u - 1); return { q: `The stock is ${S} and falls by ${u} a day. After how many full days at most is it still at least ${R_}?`, num: t, hint: `Write $${S} - ${u}t \\ge ${R_}$. The sign turns when you divide by a negative number.`, steps: [`$${S} - ${u}t \\ge ${R_}$`, `$-${u}t \\ge ${R_ - S}$`, `$t \\le ${S - R_}/${u} = ${fmt((S - R_) / u, 2)}$`, `The largest whole number is ${t}.`] }; } },
    { s: 'Read the limits', make: r => { const x = Array.from({ length: 6 }, () => r.int(3, 20)), a = r.int(2, 3), b = r.int(4, 6), s = x.slice(a - 1, b); return { q: `$x = (${x.join(', ')})$. Calculate $\\sum_{i=${a}}^{${b}} x_i$.`, num: s.reduce((p, c) => p + c), hint: `Start with the value at position ${a}, stop with the one at position ${b}. Both are included.`, steps: [`Values: $${s.join(' + ')}$`, `Sum: ${s.reduce((p, c) => p + c)}`] }; } },
    { s: 'Take the factor out', make: r => { const S = r.int(20, 90), c = r.int(4, 15); return { q: `You know that $\\sum_{i=1}^{7} x_i = ${S}$. What is $\\sum_{i=1}^{7} ${c}x_i$?`, num: S * c, hint: 'Every term has the same factor.', steps: [`$\\sum ${c}x_i = ${c}\\sum x_i$`, `$${c} \\times ${S} = ${S * c}$`] }; } },
    { s: 'A constant inside a sum', make: r => { const S = r.int(20, 90), n = r.int(5, 12), k = r.int(2, 9); return { q: `You know that $\\sum_{i=1}^{${n}} x_i = ${S}$. What is $\\sum_{i=1}^{${n}} (x_i + ${k})$?`, num: S + n * k, hint: `The ${k} is added once for each value of the counter. How many times is that?`, steps: [`Split: $\\sum x_i + \\sum ${k}$`, `The second sum adds ${k} exactly ${n} times: $${n} \\times ${k} = ${n * k}$`, `$${S} + ${n * k} = ${S + n * k}$`] }; } },
    { s: 'The staircase', make: r => { const n = r.int(8, 40); return { q: `Calculate $1 + 2 + 3 + \\dots + ${n}$.`, num: n * (n + 1) / 2, hint: 'Two staircases make a rectangle.', steps: ['$\\dfrac{n(n+1)}{2}$', `$\\dfrac{${n} \\times ${n + 1}}{2} = ${n * (n + 1) / 2}$`] }; } },
    { s: 'Weighted average', make: r => { const w = [r.int(2, 6) * 10, r.int(1, 5) * 10], a = r.int(20, 30), x = [a, a + r.int(2, 8)], v = (w[0] * x[0] + w[1] * x[1]) / (w[0] + w[1]); return { q: `You buy ${w[0]} units at ${x[0]} and ${w[1]} units at ${x[1]}. What is the average cost per unit?`, num: v, tol: .02, hint: 'Divide the total cost by the total number of units.', steps: [`Total cost: $${w[0]} \\times ${x[0]} + ${w[1]} \\times ${x[1]} = ${w[0] * x[0] + w[1] * x[1]}$`, `Total units: $${w[0] + w[1]}$`, `$${w[0] * x[0] + w[1] * x[1]}/${w[0] + w[1]} = ${fmt(v, 2)}$`] }; } },
    { s: 'Both rules and the staircase', make: r => { const a = r.int(2, 9), b = r.int(2, 5), n = r.int(5, 12), v = a * n + b * n * (n + 1) / 2; return { q: `Calculate $\\sum_{k=1}^{${n}} (${a} + ${b}k)$.`, num: v, hint: 'Split the sum. One part is a constant, the other is a factor times the staircase.', steps: [`$\\sum ${a} = ${n} \\times ${a} = ${a * n}$`, `$\\sum ${b}k = ${b} \\times \\dfrac{${n} \\times ${n + 1}}{2} = ${b * n * (n + 1) / 2}$`, `$${a * n} + ${b * n * (n + 1) / 2} = ${v}$`] }; } }],
  quiz: [
    { q: 'What does the $B$ in $C_B$ do?', opts: [['It names whose cost it is', 'A subscript is a label.'], ['It multiplies $C$ by $B$', 'That would be written $CB$, on one line.'], ['It raises $C$ to the power $B$', 'A power stands above the line: $C^B$.']] },
    { q: 'Which expression equals $15 - 2(n - 4)$?', opts: [['$23 - 2n$', '$15 - 2n + 8 = 23 - 2n$.'], ['$7 - 2n$', 'Look at the sign of the second product: $-2 \\times -4$.'], ['$13n - 52$', 'Multiplication comes before subtraction, so you may not calculate $15 - 2$ first.']] },
    { q: 'Truck A costs 90 a day plus 5 per stop. Truck B costs 30 a day plus 8 per stop. You have 26 stops. How much do you save per day with the cheaper truck?', num: 18, tol: .01, hint: 'The break-even is at 20 stops. On which side is 26? Then use the difference per stop.', why: 'Above 20 stops A is cheaper, by 3 for each further stop: $6 \\times 3 = 18$. Check: $238 - 220 = 18$.' },
    { q: 'A supplier charges 55 per unit plus 10% duty. You want a margin of 45% of the selling price. What is the price?', num: 110, tol: .01, hint: 'First the full cost, 60.5. This is 55% of the price.', why: '$55 \\times 1.1 = 60.5$ and $60.5 / (1 - 0.45) = 110$. If you got 87.7, you used a markup.' },
    { q: 'Which step is <b>not</b> allowed without changing the direction of $&lt;$?', opts: [['Dividing both sides by $-3$', 'A negative factor mirrors the number line, so the sign must turn.'], ['Subtracting 50 from both sides', 'Adding or subtracting keeps the order.'], ['Multiplying both sides by 0.5', 'A positive factor keeps the order.']] },
    { q: 'Prices are $p = (4, 10)$ and quantities are $x = (5, 2)$. What is $\\sum p_i x_i$?', num: 40, tol: .01, hint: 'Multiply item by item first, then add.', why: '$4 \\cdot 5 + 10 \\cdot 2 = 40$. The wrong way, $14 \\times 7 = 98$, mixes prices of one product with quantities of another.' },
    { q: 'You receive 60 boxes and sell one each day. About how many do you hold on average?', opts: [['About 30', 'The average of $1, 2, \\dots, 60$ is $61/2 = 30.5$.'], ['About 60', 'That is only true on the first day.'], ['About 20', 'The stock falls evenly from 60 to 1. Think of the staircase.']] },
    { q: 'Store 1 sells 10 a day on average over 5 days. Store 2 sells 20 a day over 15 days. What is the average per day over all 20 days?', num: 17.5, tol: .01, hint: 'You may not average the two averages. Go back to the totals.', why: 'Total $50 + 300 = 350$ over 20 days gives 17.5, not 15.' }],
  handoff: ['t2', 'You can now rearrange a cost formula. The next lesson draws it. In a picture, a break-even point is where two lines cross, and the best price is the top of a hill.'],
  figs: {
    offers(b) { figure(b, 'What does a week cost?', 'The dark part is the weekly fee. The light part grows with every box.'); const o = el('<div class="two"></div>'), say = el('<p class="say" role="status"></p>'); let n = 10; const go = () => { const a = A0 + A1 * n, c = B0 + B1 * n; flow(o, [['Courier A', A0, A1 * n, a, a <= c], ['Courier B', B0, B1 * n, c, c <= a]].map(([k, f, v, t, w]) => `<div class="pile ${w ? 'win' : ''}"><span>${k}</span><div><i data-w="${k} fee" style="width:${f / 7}%"></i><i data-w="${k} boxes" style="width:${v / 7}%"></i></div><b>${t}</b></div>`).join('')); say.innerHTML = a === c ? `At ${n} boxes both cost ${a}.` : `At ${n} boxes courier ${a < c ? 'A' : 'B'} is cheaper by ${Math.abs(a - c)}.`; };
      b.append(o); controls(b, range('Boxes per week', { min: 0, max: 60, value: n }, v => { n = v; go(); })); b.append(say); go(); },
    area(b) { figure(b, 'One area, two ways to count', 'Each row is a store. Each square is a box.'); let a = 4, m = 5, c = 3; const h = el('<div class="tiles"></div>'), eq = el('<p class="bigeq"></p>'); const go = () => { h.innerHTML = Array.from({ length: a }, () => `<div>${'<i></i>'.repeat(m)}<s></s>${'<i class="k"></i>'.repeat(c)}</div>`).join(''); eq.innerHTML = tex(`${a}(${m} + ${c}) = ${a} \\times ${m + c} = ${a * (m + c)}`) + '<br>' + tex(`${a} \\times ${m} + ${a} \\times ${c} = ${a * m} + ${a * c} = ${a * (m + c)}`); }; b.append(h, eq); controls(b, range('Stores, a', { min: 1, max: 6, value: a }, v => { a = v; go(); }), range('Milk per store, b', { min: 1, max: 9, value: m }, v => { m = v; go(); }), range('Coffee per store, c', { min: 1, max: 9, value: c }, v => { c = v; go(); })); go(); },
    balance(b) { figure(b, 'Get n alone', 'Choose a move. It happens on both sides at the same time.'); let h = [[[180, 6, 60, 10], 'the claim']], timer = 0; const eq = el('<div class="beq" aria-hidden="true"></div>'), list = el('<ol class="lines"></ol>'), say = el('<p class="say" role="status"></p>'), row = el('<div class="row"></div>');
      const num = v => +v.toFixed(3), side = (a, k) => a && k ? `${num(a)} ${k < 0 ? '-' : '+'} ${Math.abs(k) === 1 ? '' : num(Math.abs(k))}n` : k ? `${k === 1 ? '' : k === -1 ? '-' : num(k)}n` : `${num(a)}`;
      // One move: [name, new state, what is written on both sides, 'c' for a number or 'n' for a multiple of n, '' for a division]
      const moves = [['Subtract 60', ([a, k, c, d]) => [a - 60, k, c - 60, d], '- 60', 'c'], ['Subtract 180', ([a, k, c, d]) => [a - 180, k, c - 180, d], '- 180', 'c'], ['Subtract 6n', ([a, k, c, d]) => [a, k - 6, c, d - 6], '- 6n', 'n'], ['Subtract 10n', ([a, k, c, d]) => [a, k - 10, c, d - 10], '- 10n', 'n'], ['Divide by 4', s => s.map(v => v / 4), '\\div 4', ''], ['Divide by −4', s => s.map(v => v / -4), '\\div (-4)', '']];
      const term = (key, t, c = '') => `<span data-m="${key}" class="${c}">${tex(t)}</span>`, half = (id, a, k, m) => { const o = [], op = m && term(id + 'x', m[2], 'op'); if (a || !k) o.push(term(id + 'c', `${num(a)}`)); if (m?.[3] === 'c') o.push(op); if (k) o.push(term(id + 'n', a ? `${k < 0 ? '-' : '+'} ${side(0, Math.abs(k))}` : side(0, k))); if (m?.[3] === 'n') o.push(op); if (m && !m[3]) { if (a && k) { o.unshift('<span>(</span>'); o.push('<span>)</span>'); } o.push(op); } return `<div>${o.join('')}</div>`; };
      const show = ([a, k, c, d], m) => flow(eq, half('l', a, k, m) + `<span data-m="eq">=</span>` + half('r', c, d, m));
      const settle = () => { clearTimeout(timer); timer = 0; const [a, k, c, d] = h.at(-1)[0], won = (k === 0 && c === 0 && d === 1) || (d === 0 && a === 0 && k === 1); show(h.at(-1)[0]); eq.classList.toggle('won', won); list.innerHTML = h.map(([s, why]) => `<li><span>${tex(`${side(s[0], s[1])} = ${side(s[2], s[3])}`)}</span><small>${why}</small></li>`).join('');
        $$('button', row).forEach((x, i) => { if (i < moves.length) x.disabled = won || h.length > 9; }); say.innerHTML = won ? `${tick(true)}Solved in ${h.length - 1} moves. ${h.length > 4 ? 'Three moves are enough. Undo and look for the shorter way.' : 'You cannot do it in fewer.'}` : h.length > 9 ? 'Many moves, all legal, but n is not alone. Start again and ask before each move: what is still in the way?' : ''; };
      moves.forEach(m => { const x = el(`<button type="button">${m[0]}</button>`); x.onclick = () => { if (timer) settle(); const s = h.at(-1)[0]; h.push([m[1](s), m[0].toLowerCase() + ' on both sides']); if (calm.matches) return settle(); show(s, m); timer = setTimeout(settle, 950); }; row.append(x); }); const u = el('<button type="button" class="plain">Undo</button>'); u.onclick = () => { if (h.length > 1) h.pop(); settle(); }; row.append(u); b.append(eq, row, say, list); cleanup.push(() => clearTimeout(timer)); settle(); },
    mirror(b) { figure(b, 'Multiply by −1 and the order turns around', 'Move the two numbers. The lower line shows both multiplied by −1.'); let p = 2, q = 5; const draw = plot(b, 150, w => { const X = v => w / 2 + v * (w / 2 - 24) / 9, ln = y => `<path d="M${X(-9)} ${y}H${X(9)}" stroke="var(--line)" stroke-width="3" stroke-linecap="round"/>${[-8, -6, -4, -2, 0, 2, 4, 6, 8].map(t => `<text x="${X(t)}" y="${y + 24}" text-anchor="middle">${fmt(t)}</text>`).join('')}`, dot = (v, y, c, n) => `<circle cx="${X(v)}" cy="${y}" r="9" fill="${c}"/><text x="${X(v)}" y="${y - 16}" text-anchor="middle" class="b">${n}</text>`; return ln(34) + ln(112) + [[p, 'var(--teal)', 'a'], [q, 'var(--navy)', 'b']].map(([v, c, n]) => `<path d="M${X(v)} 34L${X(-v)} 112" stroke="${c}" stroke-width="2" stroke-dasharray="2 6" stroke-linecap="round"/>` + dot(v, 34, c, n) + dot(-v, 112, c, '−' + n)).join(''); }, 'Two number lines, the second mirrored'); const say = el('<p class="bigeq"></p>'), go = () => { draw(); const s = p < q ? '<' : p > q ? '>' : '=', t = { '<': '>', '>': '<', '=': '=' }[s]; say.innerHTML = tex(`${p} ${s} ${q} \\quad\\text{but}\\quad ${-p} ${t} ${-q}`); }; controls(b, range('a', { min: -8, max: 8, value: p }, v => { p = v; go(); }), range('b', { min: -8, max: 8, value: q }, v => { q = v; go(); })); b.append(say); go(); },
    sigma(b) { figure(b, 'Take Σ apart', 'Milk sold on days 1 to 7.'); const x = Store.milk.slice(0, 7); let a = 1, z = 7, f = 'x'; const F = { x: ['x_i', v => v, (v, i) => `${v}`], c: ['27x_i', v => 27 * v, v => `27 \\cdot ${v}`], p: ['(x_i + 2)', v => v + 2, v => `(${v} + 2)`], s: ['x_i^2', v => v * v, v => `${v}^2`] };
      const eq = el('<div class="eq"></div>'), draw = plot(b, 170, w => { const bw = Math.min(70, w / 7), M = Math.max(...x); return x.map((v, i) => { const on = i + 1 >= a && i + 1 <= z, h = v / M * 116; return `<rect x="${i * bw + 5}" y="${138 - h}" width="${bw - 10}" height="${h}" rx="7" fill="${on ? 'var(--teal)' : 'color-mix(in srgb,var(--soft),var(--mist) 65%)'}"/><text x="${i * bw + bw / 2}" y="${130 - h}" text-anchor="middle" class="b">${v}</text><text x="${i * bw + bw / 2}" y="160" text-anchor="middle">i = ${i + 1}</text>`; }).join(''); }, 'Milk sold on seven days'); b.append(eq);
      const go = () => { draw(); const v = x.slice(a - 1, z), [n, g, s] = F[f]; eq.innerHTML = tex(`\\sum_{i=${a}}^{${z}} ${n} = ${v.length ? v.map(s).join(' + ') + ' = ' + v.reduce((t, k) => t + g(k), 0) : '0 \\quad\\text{(nothing to add)}'}`, true); }; controls(b, range('Start', { min: 1, max: 7, value: a }, v => { a = v; go(); }), range('Stop', { min: 1, max: 7, value: z }, v => { z = v; go(); }), seg('What to add', [['x', 'x'], ['c', '27x'], ['p', 'x + 2'], ['s', 'x²']], f, k => { f = k; go(); })); go(); },
    stack(b) { figure(b, 'Two staircases make a rectangle'); let n = 6, on = false; const say = el('<p class="say" role="status"></p>'), t = el('<button type="button" class="go"></button>');
      const size = w => Math.min(32, 200 / n, (w - 60) / (n + 3)), stairs = (s, fill) => Array.from({ length: n }, (_, i) => Array.from({ length: i + 1 }, (_, j) => `<rect x="${j * s + 1.5}" y="${i * s + 1.5}" width="${s - 3}" height="${s - 3}" rx="${s / 5}" fill="${fill}"/>`).join('')).join('');
      // The copy is the same staircase, turned by half a circle around the middle of the rectangle.
      const draw = plot(b, 285, w => { const s = size(w); return `<g transform="translate(44 50)">` + stairs(s, 'var(--teal)') + (on ? `<g class="turn" style="transform-origin:${(n + 1) * s / 2}px ${n * s / 2}px;transform:rotate(180deg)">${stairs(s, 'var(--navy)')}</g><text class="b" x="${(n + 1) * s / 2}" y="${n * s + 22}" text-anchor="middle">n + 1 = ${n + 1}</text><text class="b" x="${(n + 1) * s + 12}" y="${n * s / 2 + 4}">n = ${n}</text>` : `<text class="b" x="0" y="${n * s + 22}">1 + 2 + … + ${n}</text>`) + '</g>'; }, 'A staircase of squares, and its turned copy', true);
      const go = () => { draw(); t.textContent = on ? 'Remove the copy' : 'Copy it and turn it'; say.innerHTML = on ? `${n} rows of ${n + 1} squares make ${n * (n + 1)}. Half of that is ${n * (n + 1) / 2}.` : `How many squares? Counting works for ${n}. It does not work for 500.`; };
      t.onclick = () => { on = !on; go(); if (on) { anim($('.turn', b), [{ transform: 'rotate(0deg)' }, { transform: 'rotate(0deg) scale(1.04)', offset: .15 }, { transform: 'rotate(180deg)' }], { duration: 1500, easing: 'cubic-bezier(.6,0,.2,1)' }); $$('.plot text', b).forEach(x => anim(x, [{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 1350 })); } }; const c = controls(b, range('n', { min: 2, max: 10, value: n }, v => { n = v; go(); })); c.append(t); b.append(say); go(); } } }; }
