/* D1, deep dives: programs that defend themselves, fast enough, chance in a program. */
{ const R = String.raw, L = Lessons.d1, sum = a => a.reduce((x, y) => x + y, 0), pairs = n => n * (n - 1) / 2;
/* deep dive 3: demand is one of 8..17 with equal chance, price 36, cost 27, left over cartons are thrown away */
const DEM = Array.from({ length: 10 }, (_, i) => 8 + i), prof = (q, d) => 36 * Math.min(q, d) - 27 * q, expd = q => sum(DEM.map(d => prof(q, d))) / 10;
const simMean = (q, n, seed) => { const r = Model.rng(seed); let t = 0; for (let i = 0; i < n; i++) t += prof(q, 8 + Math.floor(r() * 10)); return t / n; };

L.days.push(
  ['Programs that defend themselves', ['dirty', 'parse', 'dot', 'tests', 'policy', 'drill3'], 70, 'You will read numbers that people typed, and write tests that catch four broken programs.', 'deep'],
  ['Fast enough?', ['search', 'steps', 'measure', 'scale', 'drill4'], 55, 'You will derive why one program needs a second and another one needs days for the same result.', 'deep'],
  ['Chance in a program', ['coin', 'order', 'exact', 'howmany', 'drill5'], 60, 'You will simulate a shop, compare it with the exact answer, and find out how far you can trust a simulation.', 'deep']);

L.sections.push(
  /* ================= Deep dive 1 ================= */
  { id: 'dirty', lens: 'data', title: 'What people really type', html: R`
<p>So far your lists contained clean numbers. In a real file somebody typed them, on a phone, at the end of a long day:</p>
<pre class="show">cells = ["12", " 7", "15 pcs", "", "-", "n/a", "9PCS", "-3", "1.200", "eight"]</pre>
<p>A human reads this in five seconds. A program has three ways to deal with a cell that it does not understand:</p>
<div class="scroll"><table><thead><tr><th>What the program does</th><th>What happens to you</th></tr></thead><tbody>
<tr><td>It stops with an error</td><td>Annoying today. You know that there is a problem, and where</td></tr>
<tr><td>It says "I do not know" and goes on</td><td>Good, <b>if</b> it also counts and reports these cells</td></tr>
<tr><td>It guesses, for example 0</td><td>Comfortable today. Wrong for months</td></tr></tbody></table></div>
<p>The third way is the most common one and the most expensive one. A quantity of 0 looks like a normal number. Nobody will ever ask about it.</p>
<div data-ask="3"></div>` },
  { id: 'parse', lens: 'tech', title: 'A reader that admits what it does not know', html: R`
<p>Before you write a function that reads dirty cells, write down its <b>contract</b>: what goes in, what comes out, for every kind of input. Here is ours.</p>
<div class="scroll"><table><thead><tr><th>Input</th><th>Result</th><th>Reason</th></tr></thead><tbody>
<tr><td><code>"12"</code>, <code>" 7"</code></td><td>12, 7</td><td>Spaces mean nothing</td></tr><tr><td><code>"15 pcs"</code>, <code>"9PCS"</code></td><td>15, 9</td><td>The unit is known, and it is the right one</td></tr><tr><td><code>"-3"</code></td><td>−3</td><td>A return</td></tr><tr><td><code>""</code>, <code>"-"</code>, <code>"n/a"</code>, <code>"eight"</code>, <code>"1.200"</code></td><td><code>None</code></td><td>Not clear. Do not guess</td></tr></tbody></table></div>
<p>Four tools for text are enough. <code>t.strip()</code> removes spaces at both ends. <code>t.lower()</code> makes small letters. <code>t.replace("pcs", "")</code> removes a word. <code>t.isdigit()</code> is True if there are only digits and at least one.</p>
<div data-run="21"></div>
<p>Now the function meets the whole file. It must never lose a cell without a trace.</p>
<div data-run="22"></div>` },
  { id: 'dot', lens: 'data', title: 'What does 1.200 mean?', html: R`
<p>Your function refuses <code>"1.200"</code>. Was that too strict? In Vietnam, Germany or Brazil the dot separates thousands: one thousand two hundred. In the United States and in Python it is a decimal point: one point two. Both are normal, and the cell does not say who typed it.</p>
<p>A rule such as "three digits after the dot means thousands" is right most of the time. What about <code>"1.250"</code> kilograms of cheese? The cell alone cannot decide. But the row can. It also has a price and an amount, and only one reading fits:</p>
$$\text{quantity} \times \text{price} = \text{amount}$$
<div data-run="23"></div>
<p>This is the most important idea of data cleaning: <b>do not make a cleverer guess, look for a second witness.</b> You will use it again in lesson D2 on a file with 612 rows.</p>
<div data-ask="4"></div>` },
  { id: 'tests', lens: 'tech', title: 'Test the test', html: R`
<p>How do you know that a function is right? You try it on cases where you know the answer. Python has a word for this:</p>
<pre class="show">assert days_left(20, 4) == 5</pre>
<p>If the claim is true, nothing happens. If it is false, the program stops. A good set of tests stays in the file and runs again after every change.</p>
<p>But how do you know that the <b>tests</b> are good? Tests that always pass prove nothing. So we turn the game around. Below, somebody has written a correct function and four broken ones. Your test must accept the correct one and refuse all four broken ones. You cannot see their code. You only know what the function promises:</p>
<div class="key"><p><code>days_left(stock, per_day)</code> gives the number of <b>whole</b> days that the stock lasts. If nothing is sold per day, it gives <code>None</code>. An empty shelf lasts 0 days.</p></div>
<div data-run="24"></div>
<p>Look at which cases you needed. The normal case found almost nothing. The mistakes sit at the <b>edges</b>: a division with a rest, zero stock, zero sales. This is true for almost every program that you will ever write.</p>
<div data-ask="5"></div>` },
  { id: 'policy', lens: 'sc', title: 'Stop or go on?', html: R`
<p>One last question, and it is not about code. Every night your program reads 20,000 order lines and calculates what the warehouse has to pick in the morning. Tonight it cannot read 60 of them, 0.3%. Should it stop, or go on without them?</p>
<p>There is no answer that is right for every company. Think about who is hurt in each case, who finds out, and when.</p>
<div data-essay="0"></div>` },
  { id: 'drill3', lens: 'tech', title: 'Practice: read the code', html: R`<div data-drills="4-6"></div>` },

  /* ================= Deep dive 2 ================= */
  { id: 'search', lens: 'tech', title: 'Find the order that is there twice', html: R`
<p>A list of order numbers contains one number twice. Here are two programs that find it. Both are correct.</p>
<pre class="show"># Program A: compare every order with every other order
for i in range(len(orders)):
    for j in range(i + 1, len(orders)):
        if orders[i] == orders[j]:
            print("twice:", orders[i])</pre>
<pre class="show"># Program B: remember what you have seen
seen = set()
for order in orders:
    if order in seen:
        print("twice:", order)
    seen.add(order)</pre>
<p>A [[set::A collection without order and without repeats. Python finds a value in it at once, however large it is]] is a bag of values without repeats. The question "is it in there?" is answered at once.</p>
<p>With 100 orders you will not notice a difference. A distributor has 100 orders in half an hour. What happens with a month?</p>
<div data-ask="6"></div>` },
  { id: 'steps', lens: 'math', title: 'Count the steps', html: R`
<p>Do not measure yet. Count. How many comparisons does program A make for $n$ orders?</p>
<p>The first order is compared with the $n - 1$ orders after it, the second with $n - 2$, and so on. The last one has nobody left:</p>
$$S = (n-1) + (n-2) + \dots + 2 + 1 + 0$$
<p>Write the same sum backward below it, and add the two lines column by column:</p>
$$\begin{aligned} S &= (n-1) + (n-2) + \dots + 1 + 0 \\ S &= 0 + 1 + \dots + (n-2) + (n-1) \\ 2S &= (n-1) + (n-1) + \dots + (n-1) + (n-1) \end{aligned}$$
<p>Each of the $n$ columns gives $n - 1$. So $2S = n(n-1)$, and</p>
$$S = \frac{n(n-1)}{2}$$
<p>For large $n$ this is almost $\frac{1}{2}n^2$. It is a parabola from lesson T2: with 10 times as many orders, the work is 100 times as much. Program B looks at each order once. Its work is $n$ steps: with 10 times as many orders, 10 times as much.</p>
<div data-run="25"></div>
<p>People say that A is "of order $n^2$" and B "of order $n$", and write $O(n^2)$ and $O(n)$. The Python manual lists this for all operations. Looking for a value in a <b>list</b> takes $O(n)$, because Python must go through it. In a <b>set</b> or a <b>dictionary</b> it takes $O(1)$ on average: the same short time for ten values and for ten million. {{pyc}}</p>` },
  { id: 'measure', lens: 'data', title: 'Now measure', html: R`
<p><code>time.perf_counter()</code> reads a precise clock. Take the time before and after, and subtract. The program below does the search with a list and with a set.</p>
<div data-run="26"></div>
<p>Look at the <b>ratio</b> between neighboring rows, not at the seconds. The seconds belong to your computer. The ratio belongs to the program. When $n$ doubles, the time for the list becomes about four times as long, and the time for the set about twice.</p>
<div data-fig="growth"></div>` },
  { id: 'scale', lens: 'sc', title: 'From a test to the real size', html: R`
<p>The ratio lets you predict. Suppose a program of order $n^2$ needs 0.5 seconds for 1,000 orders. A month has 60,000 orders, 60 times as many. The time grows by $60^2 = 3600$:</p>
$$0.5 \times 60^2 = 1800 \text{ seconds} = 30 \text{ minutes}$$
<p>For a year, 12 times as many, it is $12^2 = 144$ times 30 minutes: three days. The set version needs seconds. A faster computer would be twice as fast. The better idea is a thousand times as fast.</p>
<div data-ask="7"></div>
<p><b>Do not optimize everything.</b> If the program runs once a week on 500 rows, the slow version is fine, and the one that you can read is better. First ask how large $n$ will become. Then decide. In operations research this question is everywhere: some problems, such as the best route through 50 shops, have so many solutions that no computer can try them all. Lesson R7 starts there.</p>
<div data-essay="1"></div>` },
  { id: 'drill4', lens: 'math', title: 'Practice: count and predict', html: R`<div data-drills="6-8"></div>` },

  /* ================= Deep dive 3 ================= */
  { id: 'coin', lens: 'tech', title: 'Let the computer roll the dice', html: R`
<p>Demand is uncertain. A program can invent demand, thousands of days of it, and try a decision on all of them. This is called a [[simulation::A program that imitates a process, with random numbers for the uncertain parts, many times]]. It is one of the most useful tools in this course, and you know enough Python to build one.</p>
<p>Python has a module for random numbers. <code>random.randint(8, 17)</code> gives a whole number from 8 to 17, each with the same chance. The numbers are not really random. They come from a formula, and <code>random.seed(1)</code> sets its starting point. With the same seed you get the same numbers every time.</p>
<div data-run="27"></div>
<p>That sounds like a weakness, and it is a gift. A colleague can repeat your result exactly. You can compare two decisions on the <b>same</b> days, so that luck cannot favor one of them.</p>` },
  { id: 'order', lens: 'sc', title: 'How many cartons should the kiosk order?', html: R`
<p>A kiosk orders fresh milk every morning. Demand is between 8 and 17 cartons, each number equally likely. A carton costs 27 and sells for 36. What is left in the evening is thrown away.</p>
<p>For one day with the order $q$ and the demand $d$, the kiosk sells the smaller of the two:</p>
$$\text{profit}(q, d) = 36 \cdot \min(q, d) - 27\, q$$
<p>What would you order? Most people say 12 or 13, because the average demand is 12.5. Write down your number. Then let the program decide.</p>
<div data-run="28"></div>
<p>The best order is clearly below the average demand. A carton too many costs 27. A carton too few costs only the 9 that you did not earn. So it is wise to be careful. In lesson S8 this becomes a formula, the newsvendor formula.</p>` },
  { id: 'exact', lens: 'math', title: 'Check it with the exact answer', html: R`
<p>This example is so small that you can calculate the average exactly. There are ten possible demands with the chance $\frac{1}{10}$ each. For $q = 10$ the kiosk sells 8, 9, or in the other eight cases 10:</p>
$$\text{average sales} = \frac{8 + 9 + 8 \times 10}{10} = 9.7 \qquad \text{average profit} = 36 \times 9.7 - 27 \times 10 = 79.2$$
<div data-ask="8"></div>
<div data-fig="profit"></div>
<p>Why simulate at all, if the exact answer exists? Because this is the last time that it is so easy. Add a second product, a truck that comes late, customers who buy eggs when the milk is gone. Nobody can write the formula. The simulation needs three more lines. But <b>always</b> start with a case that you can calculate. If the simulation does not hit 79.2 here, it will not be right in the difficult case either.</p>` },
  { id: 'howmany', lens: 'data', title: 'How many days are enough?', html: R`
<p>Simulate only 20 days, and the best order may come out as 8, or 9, or 12, depending on the seed. Move the slider and watch how the simulated points come closer to the exact ones.</p>
<p>Let us measure it. For each number of days, repeat the whole simulation 200 times with new random numbers. Then look at the <b>typical error</b>: how far the simulated average is from 79.2 on average.</p>
<div data-run="29"></div>
<p>Compare the lines. With <b>four times</b> as many days the error is about <b>half</b>. So one more correct digit, a tenth of the error, needs a hundred times as many days. This rule holds for almost every average, in simulations as well as in surveys. You have found it by experiment. Lesson T10 proves it.</p>
<div data-ask="9"></div>
<h3>What a simulation cannot do</h3>
<p>More days remove the luck. They do not remove a wrong assumption. If the true demand on rainy days is 5, then a million simulated days with 8 to 17 give a very exact answer to the wrong question. Ask first whether the model is right, and only then how many runs you need.</p>
<div data-essay="2"></div>` },
  { id: 'drill5', lens: 'math', title: 'Practice: small worlds by hand', html: R`<div data-drills="8-10"></div>` });

L.asks.push(
  { q: 'A program reads "n/a" as 0. What is the effect on the <b>average</b> quantity per order?', opts: [['The average becomes too low, and nobody is warned', 'The 0 counts as an order. The sum stays, the number of orders grows.'], ['The average stays right, because 0 adds nothing', 'It adds nothing to the sum, but one to the number of orders.'], ['The program stops', 'That would be the better outcome. A 0 does not stop anything.']] },
  { q: 'A row says: quantity "2.500", price 4, amount 10,000. What is the quantity?', num: 2500, tol: .5, hint: 'Try both readings: $2.5 \\times 4$ and $2500 \\times 4$.', why: '$2500 \\times 4 = 10000$ fits. $2.5 \\times 4 = 10$ does not. The dot separates thousands.' },
  { q: 'Which single test finds the most mistakes in a function that calculates an average of a list?', opts: [['The empty list', 'Most first versions divide by zero here. It is the edge that people forget.'], ['<code>[2, 4, 6]</code>', 'A good first test, but almost every version passes it.'], ['A list with a million numbers', 'It tests the speed. The result is hard to check by hand.']] },
  { q: 'Program A compares every order with every order after it. How many comparisons does it need for 100 orders?', num: pairs(100), tol: .5, hint: '99 for the first order, 98 for the second, … The next section derives a formula. Try to find it first.', why: '$\\frac{100 \\times 99}{2} = 4950$.' },
  { q: 'A program of order $n^2$ needs 3 seconds for 2,000 products. How many <b>minutes</b> does it need for 20,000 products?', num: 5, tol: .05, hint: 'How many times larger is $n$? Square this number.', why: '10 times as many products, so $10^2 = 100$ times as long: 300 seconds, or 5 minutes.' },
  { q: 'Calculate the exact average profit for the order $q = 11$.', num: expd(11), tol: .06, hint: 'Sales are 8, 9, 10, and in the other seven cases 11.', why: `$\\frac{8 + 9 + 10 + 7 \\times 11}{10} = 10.4$, and $36 \\times 10.4 - 27 \\times 11 = 374.4 - 297 = ${fmt(expd(11), 1)}$. This is lower than 79.2.` },
  { q: 'With 1,000 simulated days the typical error is 2. About how many days do you need for a typical error of 0.5?', num: 16000, tol: 100, hint: 'Half the error needs four times as many days. How often must you halve 2 to get 0.5?', why: 'Twice: $2 \\to 1 \\to 0.5$. So $4 \\times 4 = 16$ times as many days, 16,000.' });

L.essays = [
  { q: 'Your program cannot read 60 of 20,000 order lines tonight. Stop, or go on? Write a rule for the company in 80 to 140 words. Say who is told, and when your answer would change.', min: 50, answer: R`<p>Go on, but loudly. The program prepares the 19,940 lines that it understands, so that the warehouse can start in the morning. It writes the 60 others into a list with the line, the reason and the customer, and sends this list to the order desk at once. Nobody has to look for it. The lines are entered by hand before ten o'clock.</p><p>The program stops in two cases. If more than 2% of the lines are unreadable, something is wrong with the whole file, for example a changed format, and the other lines are probably wrong too. And if one of the 60 lines belongs to a hospital or to another customer who must not wait, a person is called.</p><p>Every Monday we look at the reasons. If the same reason appears each night, we repair the form and not the data.</p>`, points: ['A clear rule: go on or stop', 'The unreadable lines are reported to a person, not only written to a file', 'A limit at which the answer changes', 'The consequence for the customer or the warehouse', 'A way to have fewer such lines next month'] },
  { q: 'A software company shows a program that plans deliveries. In the demonstration it needs 4 seconds for 1,000 orders. You have 25,000 orders a day and 20 minutes to plan. What do you ask, and what do you test before you sign? 80 to 140 words.', min: 50, answer: R`<p>Four seconds for 1,000 orders says little about 25,000. I would ask how the time grows. If it grows in proportion, we need 100 seconds. If it grows with the square, we need $4 \times 25^2 = 2500$ seconds, about 42 minutes, and the trucks would already be waiting.</p><p>I would not rely on the answer. I would ask for a test with 2,000 and 4,000 orders from our own data. If the time becomes four times as long each time the orders double, the program is not suitable, however fast the computer is.</p><p>I would also ask what happens after 20 minutes. A program that shows a good plan at any moment, and improves it until we stop it, may be better than one that shows a perfect plan too late. And I would test the busiest day before Tet, not an average day.</p>`, points: ['The question of how the time grows', 'Both cases calculated: 100 seconds or about 42 minutes', 'A test with doubled sizes and own data', 'The busiest day, not the average', 'A decision rule: when not to sign'] },
  { q: 'A colleague writes: "I simulated one million days. The best order is 10, and this result is therefore certain." The data behind it are 30 days of sales from March. Answer kindly in 70 to 130 words.', min: 45, answer: R`<p>The one million days are a good idea, because they remove the luck of the simulation. The result is exact for the demand that you put in. But what you put in comes from 30 real days, and that part did not become more certain.</p><p>I see three questions. Are the 30 days typical? March has no holiday and little rain. Are they really demand? If the shelf was empty on some evenings, the customers wanted more than the file shows. And how much would the best order change if the true average is one carton higher or lower?</p><p>Could you run it again with a slightly higher and a slightly lower demand? If 10 stays the best or almost the best, we can order 10 with a good feeling.</p>`, points: ['The difference between luck in the simulation and doubt about the data', 'Only 30 days, from one month', 'Sales are not demand', 'A test with changed demand', 'A friendly tone'] }];

L.runs.push(
  { task: 'Write <code>to_units(text)</code> that follows the contract. It returns a whole number or <code>None</code>.', start: R`
def to_units(text):
    t = text.strip().lower()


print([to_units(c) for c in ["12", " 7", "15 pcs", "", "-", "n/a", "9PCS", "-3", "1.200", "eight"]])`, check: R`
_w = {"12": 12, " 7": 7, "15 pcs": 15, "9PCS": 9, "-3": -3, "- 3": None, "": None, "  ": None, "-": None, "n/a": None, "1.200": None, "eight": None, "pcs": None, "-12 pcs": -12, "0": 0, "3-4": None, "12.5": None}
for _k, _v in _w.items():
    if _k == "- 3": continue
    try:
        _r = to_units(_k)
    except Exception as _e:
        raise AssertionError("The input " + repr(_k) + " stops your function with " + type(_e).__name__ + ". It should return " + repr(_v) + ".")
    assert _r == _v and type(_r) is type(_v), "For the input " + repr(_k) + " the contract says " + repr(_v) + ", but your function gives " + repr(_r) + "."`, hint: 'First remove "pcs" and strip again. Then deal with the minus: remember it and cut it off with <code>t[1:]</code>. Now <code>t.isdigit()</code> decides between a number and None.', answer: R`
def to_units(text):
    t = text.strip().lower()
    t = t.replace("pcs", "").strip()
    sign = 1
    if t.startswith("-"):
        sign = -1
        t = t[1:]
    if t.isdigit():
        return sign * int(t)
    return None

print([to_units(c) for c in ["12", " 7", "15 pcs", "", "-", "n/a", "9PCS", "-3", "1.200", "eight"]])`, done: 'The check tried 16 inputs, also some that were not in the table, such as "0" and "-12 pcs". A function with a contract can be tested by someone who has never seen its code.' },
  { task: 'Go through all cells. Set <code>total</code> to the sum of the readable ones, and <code>problems</code> to a list of pairs: the position and the original text of each cell that could not be read.', start: R`
def to_units(text):
    t = text.strip().lower().replace("pcs", "").strip()
    sign = -1 if t.startswith("-") else 1
    t = t[1:] if sign == -1 else t
    return sign * int(t) if t.isdigit() else None

cells = ["12", " 7", "15 pcs", "", "20", "n/a", "9PCS", "-3", "1.200", "31", "eight", "4"]
total = 0
problems = []


print("total:", total)
print(len(problems), "of", len(cells), "cells could not be read:", problems)`, check: R`
assert total == 95, "The readable cells add up to 95. Is -3 included? It is a return."
assert len(problems) == 4, "Four cells cannot be read. Careful with the test: 0 is a number, None is not. Ask if units is None."
assert [tuple(p) for p in problems] == [(3, ""), (5, "n/a"), (8, "1.200"), (10, "eight")], "Store the position and the original text of each problem: problems.append((i, cell))."`, hint: '<code>for i, cell in enumerate(cells):</code> gives position and text. Then <code>units = to_units(cell)</code> and <code>if units is None:</code>.', answer: R`
def to_units(text):
    t = text.strip().lower().replace("pcs", "").strip()
    sign = -1 if t.startswith("-") else 1
    t = t[1:] if sign == -1 else t
    return sign * int(t) if t.isdigit() else None

cells = ["12", " 7", "15 pcs", "", "20", "n/a", "9PCS", "-3", "1.200", "31", "eight", "4"]
total = 0
problems = []
for i, cell in enumerate(cells):
    units = to_units(cell)
    if units is None:
        problems.append((i, cell))
    else:
        total += units

print("total:", total)
print(len(problems), "of", len(cells), "cells could not be read:", problems)`, done: 'A total of 95 alone would be a half-truth. "95, and 4 of 12 cells could not be read" is a result that somebody can work with.' },
  { task: 'Write <code>read_number(text, price, amount)</code>. Try the dot as a separator of thousands and as a decimal point. Return the reading that fits the amount, or <code>None</code> if neither or both fit.', start: R`
import math

def read_number(text, price, amount):
    thousands = float(text.replace(".", ""))
    decimal = float(text)


print(read_number("1.200", 5, 6000))     # 1200
print(read_number("1.250", 80, 100))     # 1.25
print(read_number("1.200", 5, 777))      # None`, check: R`
assert read_number("1.200", 5, 6000) == 1200, "1200 times 5 is 6000, so the dot separates thousands."
assert read_number("1.250", 80, 100) == 1.25, "1.25 times 80 is 100, so the dot is a decimal point."
assert read_number("1.200", 5, 777) is None, "Neither reading gives 777. Return None."
assert read_number("0.100", 3, 0.3) == 0.1, "0.1 * 3 is not exactly 0.3 in a computer. Use math.isclose instead of ==. You met this on day 4."
assert read_number("5.000", 0, 0) is None, "If the price is 0, both readings fit. Then nobody can know: return None."`, hint: 'Calculate two answers first: <code>a = math.isclose(thousands * price, amount)</code> and <code>b = math.isclose(decimal * price, amount)</code>. Then use <code>if a and not b</code>.', answer: R`
import math

def read_number(text, price, amount):
    thousands = float(text.replace(".", ""))
    decimal = float(text)
    a = math.isclose(thousands * price, amount)
    b = math.isclose(decimal * price, amount)
    if a and not b:
        return thousands
    if b and not a:
        return decimal
    return None

print(read_number("1.200", 5, 6000))     # 1200
print(read_number("1.250", 80, 100))     # 1.25
print(read_number("1.200", 5, 777))      # None` },
  { task: 'Write <code>good(f)</code>. It gets a function and returns <code>True</code> only if this function keeps the promise of <code>days_left</code>. It must not stop when the function <code>f</code> crashes: the frame with <code>try</code> takes care of that.', start: R`
def good(f):
    try:
        if f(20, 4) != 5:
            return False
        # add more cases here

        return True
    except Exception:
        return False        # f crashed, so it is not good

def mine(stock, per_day):
    if per_day == 0:
        return None
    return stock // per_day

print(good(mine))`, check: R`
def _right(s, p): return None if p == 0 else s // p
def _b1(s, p): return None if p == 0 else s / p
def _b2(s, p): return s // p
def _b3(s, p): return None if p == 0 or s == 0 else s // p
def _b4(s, p): return 0 if p == 0 else s // p
def _b5(s, p): return None if p == 0 else round(s / p)
def _b6(s, p): return None if p == 0 else -(-s // p)
assert good(_right) is True, "Your test refuses a correct function. Check the expected values: 21 cartons at 4 a day last 5 whole days."
assert good(_b1) is False, "A broken version passes: it gives 5.25 instead of 5. Test a division with a rest."
assert good(_b2) is False, "A broken version passes: it crashes when nothing is sold. Test per_day = 0."
assert good(_b4) is False, "A broken version passes: it gives 0 when nothing is sold. The promise says None."
assert good(_b3) is False, "A broken version passes: it gives None for an empty shelf. The promise says 0."
assert good(_b5) is False and good(_b6) is False, "One more broken version passes: it rounds up. Test a rest that is large, such as 23 and 4."`, hint: 'Three more cases do it: a division with a large rest, such as <code>f(23, 4) != 5</code>, zero sales with <code>f(20, 0) is not None</code>, and zero stock with <code>f(0, 4) != 0</code>.', answer: R`
def good(f):
    try:
        if f(20, 4) != 5:
            return False
        if f(23, 4) != 5:
            return False
        if f(20, 0) is not None:
            return False
        if f(0, 4) != 0:
            return False
        return True
    except Exception:
        return False        # f crashed, so it is not good

def mine(stock, per_day):
    if per_day == 0:
        return None
    return stock // per_day

print(good(mine))`, done: 'There were even six broken versions. Four short cases caught them all. Professional teams do the same with tools that break a program on purpose, to see whether the tests notice.' },
  { task: 'Write <code>comparisons(n)</code>, which counts the comparisons of program A with two loops, one inside the other. Then write <code>formula(n)</code>.', start: R`
def comparisons(n):
    count = 0
    for i in range(n):


    return count

def formula(n):


for n in [2, 5, 100, 1000]:
    print(n, comparisons(n), formula(n))`, check: R`
assert comparisons(2) == 1 and comparisons(5) == 10, "For 5 orders there are 4 + 3 + 2 + 1 = 10 comparisons. The inner loop starts at i + 1."
assert comparisons(100) == 4950, "For 100 orders it should be 4950."
assert all(formula(k) == k * (k - 1) / 2 for k in [0, 1, 2, 5, 100, 1000]), "formula(n) is n * (n - 1) / 2."
assert formula(1000) == comparisons(1000), "The two must agree."`, hint: 'Inner loop: <code>for j in range(i + 1, n):</code> and in it <code>count += 1</code>.', answer: R`
def comparisons(n):
    count = 0
    for i in range(n):
        for j in range(i + 1, n):
            count += 1
    return count

def formula(n):
    return n * (n - 1) / 2

for n in [2, 5, 100, 1000]:
    print(n, comparisons(n), formula(n))`, done: 'Counting and calculating agree. For 1,000 orders the loop already makes almost half a million steps. For a million orders it would be 500 billion.' },
  { task: 'Complete the second function with a set. Then run it a few times and compare the rows.', start: R`
import time

def with_list(orders):
    seen, twice = [], 0
    for order in orders:
        if order in seen:        # goes through the list
            twice += 1
        seen.append(order)
    return twice

def with_set(orders):
    seen, twice = set(), 0


    return twice

def seconds(f, orders):
    start = time.perf_counter()
    f(orders)
    return time.perf_counter() - start

for n in [500, 1000, 2000, 4000]:
    orders = list(range(n)) + [7]
    print(n, round(seconds(with_list, orders), 5), round(seconds(with_set, orders), 5))`, check: R`
assert with_set([1, 2, 3, 2, 1, 2]) == 3, "with_set should count each repeat: [1, 2, 3, 2, 1, 2] has 3 of them. Use seen.add(order)."
assert with_set([]) == 0 and with_set([5]) == 0, "A list without repeats should give 0."
assert seconds(with_set, list(range(20000))) < .5, "This is still slow. seen must be a set, and set() must stand before the loop."`, hint: 'The same three lines as in <code>with_list</code>, but a set uses <code>seen.add(order)</code>.', answer: R`
import time

def with_list(orders):
    seen, twice = [], 0
    for order in orders:
        if order in seen:        # goes through the list
            twice += 1
        seen.append(order)
    return twice

def with_set(orders):
    seen, twice = set(), 0
    for order in orders:
        if order in seen:
            twice += 1
        seen.add(order)
    return twice

def seconds(f, orders):
    start = time.perf_counter()
    f(orders)
    return time.perf_counter() - start

for n in [500, 1000, 2000, 4000]:
    orders = list(range(n)) + [7]
    print(n, round(seconds(with_list, orders), 5), round(seconds(with_set, orders), 5))`, done: 'The times jump a little from run to run, because your computer does other things as well. The pattern stays.' },
  { start: R`
import random

random.seed(1)
print([random.randint(8, 17) for day in range(10)])

random.seed(1)
print([random.randint(8, 17) for day in range(10)])      # the same seed

random.seed(2)
print([random.randint(8, 17) for day in range(10)])      # another seed

random.seed(1)
days = [random.randint(8, 17) for day in range(10000)]
print(sum(days) / len(days))                             # the exact average is 12.5` },
  { task: 'Write <code>profit(q, d)</code> and <code>average(q, demand)</code>, the average profit over a list of demands. Then set <code>best</code> to the order from 8 to 17 with the highest average.', start: R`
import random
random.seed(1)
demand = [random.randint(8, 17) for day in range(10000)]

def profit(q, d):


def average(q, demand):


for q in range(8, 18):
    print(q, round(average(q, demand), 1))
best = 
print("best order:", best)`, check: R`
assert profit(10, 12) == 90 and profit(10, 8) == 18, "With 10 cartons and a demand of 8 the kiosk sells 8: 36 * 8 - 27 * 10 = 18."
assert abs(average(10, [8, 12]) - 54) < 1e-9, "The average of profit(10, 8) and profit(10, 12) is 54."
assert best == 10, "The best order should be 10. Compare the averages of all orders from 8 to 17."`, hint: '<code>min(q, d)</code> gives the smaller value. For the best: <code>max(range(8, 18), key=lambda q: average(q, demand))</code>, or a loop with if.', answer: R`
import random
random.seed(1)
demand = [random.randint(8, 17) for day in range(10000)]

def profit(q, d):
    return 36 * min(q, d) - 27 * q

def average(q, demand):
    return sum(profit(q, d) for d in demand) / len(demand)

for q in range(8, 18):
    print(q, round(average(q, demand), 1))
best = max(range(8, 18), key=lambda q: average(q, demand))
print("best order:", best)`, done: 'All ten orders were tried on the same 10,000 days. So the differences come from the decision and not from luck.' },
  { task: 'Complete <code>typical_error(days)</code>. It repeats the simulation 200 times and returns the average distance from the exact value 79.2. The order is always 10.', start: R`
import random
random.seed(5)
EXACT = 79.2

def one_result(days):
    total = 0
    for day in range(days):
        d = random.randint(8, 17)
        total += 36 * min(10, d) - 27 * 10
    return total / days

def typical_error(days):
    total = 0
    for k in range(200):


    return total / 200

for days in [10, 40, 160, 640]:
    print(days, round(typical_error(days), 2))`, check: R`
random.seed(9)
_a, _b = typical_error(20), typical_error(320)
assert _a > 0 and _b > 0, "A distance is never negative. Use abs(...)."
assert 3 < _a < 6.5, "With 20 days the typical error should be near 4.1. Call one_result(days) in each round and add abs(result - EXACT)."
assert 2.7 < _a / _b < 5.8, "With 16 times as many days the error should be about a quarter."`, hint: '<code>total += abs(one_result(days) - EXACT)</code>', answer: R`
import random
random.seed(5)
EXACT = 79.2

def one_result(days):
    total = 0
    for day in range(days):
        d = random.randint(8, 17)
        total += 36 * min(10, d) - 27 * 10
    return total / days

def typical_error(days):
    total = 0
    for k in range(200):
        total += abs(one_result(days) - EXACT)
    return total / 200

for days in [10, 40, 160, 640]:
    print(days, round(typical_error(days), 2))` });

const code = s => `<pre class="show">${s}</pre>`;
L.drills = [
  { s: 'What does the loop print?', make: r => { const n = r.int(4, 6), a = Array.from({ length: n }, () => r.int(1, 20)), c = r.int(6, 14), k = r.int(2, 5), m = r.int(0, 2); let t = 0; const st = []; a.forEach(x => { const b = m === 0 ? x > c : m === 1 ? x % 2 === 0 : x <= c; t += b ? x : k; st.push(`${x}: ${b ? 'yes, + ' + x : 'no, + ' + k}, t = ${t}`); }); return { q: `${code(`t = 0\nfor x in [${a.join(', ')}]:\n    if ${['x &gt; ' + c, 'x % 2 == 0', 'x &lt;= ' + c][m]}:\n        t = t + x\n    else:\n        t = t + ${k}\nprint(t)`)}What does this program print?`, num: t, hint: 'Make a small table with one line for each round: x, the answer of the question, the new t.', steps: [st.join('. ') + '.', `It prints ${t}.`] }; } },
  { s: 'Slices', make: r => { const a = Array.from({ length: 9 }, () => r.int(1, 30)), i = r.int(0, 4), j = r.int(i + 2, 8), v = a.slice(i, j); return { q: `${code(`x = [${a.join(', ')}]\nprint(sum(x[${i}:${j}]))`)}What does this program print?`, num: sum(v), hint: `The first value has the position 0. The value at position ${j} is not included.`, steps: [`Positions ${i} to ${j - 1}: ${v.join(', ')}`, `$${v.join(' + ')} = ${sum(v)}$`] }; } },
  { s: 'Totals in a dictionary', make: r => { const K = ['M01', 'E01', 'R01'], a = Array.from({ length: 6 }, () => [r.pick(K), r.int(1, 15)]), k = r.pick(a)[0], g = r.int(1, 9), v = a.filter(x => x[0] === k).map(x => x[1]); return { q: `${code(`totals = {"${k}": ${g}}\nfor sku, units in [${a.map(x => `("${x[0]}", ${x[1]})`).join(', ')}]:\n    totals[sku] = totals.get(sku, 0) + units\nprint(totals["${k}"])`)}What does this program print?`, num: g + sum(v), hint: `Look at the first line. The total for ${k} does not start at 0.`, steps: [`Start: ${g}. Pairs with ${k}: ${v.join(', ')}`, `$${[g, ...v].join(' + ')} = ${g + sum(v)}$`] }; } },
  { s: 'What does the function return?', make: r => { const u = r.int(3, 12), f = r.int(20, 60), lim = r.int(10, 30), n = r.int(5, 45), d = r.pick([10, 20, 25]), base = f + u * n, v = n > lim ? base - u * (n - lim) * d / 100 : base; return { q: `${code(`def cost(n):\n    total = ${f} + ${u} * n\n    if n &gt; ${lim}:\n        total = total - ${u} * (n - ${lim}) * ${d / 100}\n    return total\n\nprint(cost(${n}))`)}What does this program print?`, num: v, tol: .011, hint: `Is ${n} larger than ${lim}? Then the second calculation changes the total.`, steps: [`$${f} + ${u} \\times ${n} = ${base}$`, n > lim ? `${n} is larger than ${lim}: $${base} - ${u} \\times ${n - lim} \\times ${d / 100} = ${fmt(v, 2).replace(/,/g, '')}$` : `${n} is not larger than ${lim}. Nothing changes: ${base}`] }; } },
  { s: 'How many cells are lost?', make: r => { const pool = ['12', ' 8', '15 pcs', '', 'n/a', '-', '20', '7PCS', '1.200', '-4', 'ten', '31'], n = r.int(6, 8), left = [...pool], a = Array.from({ length: n }, () => left.splice(r.int(0, left.length - 1), 1)[0]), val = { '12': 12, ' 8': 8, '15 pcs': 15, '20': 20, '7PCS': 7, '-4': -4, '31': 31 }, ok = a.filter(x => x in val); return { q: `The function <code>to_units</code> from this session reads the cells ${a.map(x => `<code>"${x}"</code>`).join(', ')}. What is the sum of all cells that it can read?`, num: sum(ok.map(x => val[x])), hint: 'Go through the contract. What gives None is not in the sum. A return is negative.', steps: [`Readable: ${ok.map(x => val[x]).join(', ') || 'none'}`, `Not readable: ${n - ok.length} cells`, `Sum: ${sum(ok.map(x => val[x]))}`] }; } },
  { s: 'Which reading fits?', make: r => { const big = r.int(0, 1), a = r.int(1, 9), b = r.pick([200, 250, 400, 500, 750, 800]), p = big ? r.int(2, 30) : r.int(2, 30) * 4, q = big ? a * 1000 + b : a + b / 1000, amt = q * p; return { q: `A row says: quantity "${a}.${b}", price ${p}, amount ${fmt(amt, amt % 1 ? 2 : 0)}. What is the quantity as a number? Type it without a separator for thousands.`, num: q, tol: .0005, hint: 'Two candidates. Multiply each by the price.', steps: [`Decimal point: $${a}.${b} \\times ${p} = ${fmt((a + b / 1000) * p, 2).replace(/,/g, '')}$`, `Thousands: $${a * 1000 + b} \\times ${p} = ${(a * 1000 + b) * p}$`, `The amount fits ${big ? 'the thousands' : 'the decimal point'}: ${q}`] }; } },
  { s: 'Count the comparisons', make: r => { const n = r.int(5, 60), m = r.int(0, 1), v = m ? n * n : pairs(n); return { q: `${code(`count = 0\nfor i in range(${n}):\n    for j in range(${m ? n : `i + 1, ${n}`}):\n        count = count + 1\nprint(count)`)}What does this program print?`, num: v, tol: .5, hint: m ? 'The inner loop always runs through all values.' : 'How many rounds does the inner loop make for i = 0, for i = 1, and at the end?', steps: m ? [`${n} rounds outside, each with ${n} rounds inside`, `$${n} \\times ${n} = ${v}$`] : [`$${n - 1} + ${n - 2} + \\dots + 1 + 0$`, `$\\frac{${n} \\times ${n - 1}}{2} = ${v}$`] }; } },
  { s: 'Predict the time', make: r => { const n = r.pick([500, 1000, 2000]), k = r.pick([5, 10, 20, 30, 40]), t = r.pick([.2, .5, 1, 2, 3]), e = r.int(1, 2), v = t * k ** e / 60; return { q: `A program of order $n${e > 1 ? '^2' : ''}$ needs ${t} ${t === 1 ? 'second' : 'seconds'} for ${fmt(n)} orders. How many minutes does it need for ${fmt(n * k)} orders? Two decimals.`, num: v, tol: .011, hint: `The size grows by the factor ${k}. By which factor does the time grow?`, steps: [`Size: $${n * k}/${n} = ${k}$ times`, e > 1 ? `Time: $${k}^2 = ${k * k}$ times` : `Time: also ${k} times`, `$${t} \\times ${k ** e} = ${fmt(t * k ** e, 1).replace(/,/g, '')}$ seconds $= ${fmt(v, 2).replace(/,/g, '')}$ minutes`] }; } },
  { s: 'Average profit of a small world', make: r => { const c = r.int(5, 30), m = r.int(3, 25), s = r.int(3, 10), d = [s, s + r.int(1, 4), s + r.int(5, 8), s + r.int(9, 12)], q = r.int(s + 1, s + 9), sl = d.map(x => Math.min(q, x)), v = (c + m) * sum(sl) / 4 - c * q; return { q: `Demand is ${d.join(', ')} with equal chance. A piece costs ${c} and sells for ${c + m}. What is left is thrown away. What is the average profit for the order ${q}? One decimal. It can be negative.`, num: v, tol: .06, hint: 'First the sales in each of the four cases: the smaller of order and demand.', steps: [`Sales: ${sl.join(', ')}. Average: $${sum(sl)}/4 = ${fmt(sum(sl) / 4, 2)}$`, `$${c + m} \\times ${fmt(sum(sl) / 4, 2)} - ${c} \\times ${q} = ${fmt(v, 1).replace('−', '-').replace(/,/g, '')}$`] }; } },
  { s: 'Days for a smaller error', make: r => { const n = r.int(1, 20) * 100, k = r.pick([2, 3, 4, 5, 10]), e = r.int(1, 6) * k; return { q: `With ${fmt(n)} simulated days the typical error is ${e}. About how many days are needed for a typical error of ${e / k}?`, num: n * k * k, tol: .5, hint: 'Half the error needs four times as many days. What does a third need?', steps: [`The error must become ${k} times smaller.`, `Days: $${k}^2 = ${k * k}$ times as many`, `$${n} \\times ${k * k} = ${n * k * k}$`] }; } }];

/* ---------- figures ---------- */
Object.assign(L.figs, {
  growth(b) { figure(b, 'List or set?', 'Steps for a list of orders, one of which is there twice. A computer that makes 20 million steps a second.'); const N = [100, 1000, 10000, 60000, 720000], NAME = ['half an hour', 'half a day', 'one week', 'a month', 'a year'], o = el('<div></div>'), say = el('<p class="say"></p>'); let k = 1; const t = s => s < 1 ? 'less than a second' : s < 90 ? fmt(s) + ' seconds' : s < 5400 ? fmt(s / 60) + ' minutes' : s < 172800 ? fmt(s / 3600, 1) + ' hours' : fmt(s / 86400, 1) + ' days', go = () => { const n = N[k], a = pairs(n); flow(o, hbars([['Every pair', Math.log10(a) , 'hot'], ['With a set', Math.log10(n), '']], 12.2, 1)); $$('.hbar b', o).forEach((x, i) => { x.textContent = fmt(i ? n : a); }); say.innerHTML = `${fmt(n)} orders, about ${NAME[k]}. Every pair: <b>${t(a / 2e7)}</b>. With a set: <b>${t(n / 2e7)}</b>. The bars use a logarithmic scale. One more zero is one step to the right.`; }; b.append(o); controls(b, seg('Orders', N.map((n, i) => [String(i), fmt(n)]), '1', v => { k = +v; go(); })); b.append(say); go(); },
  profit(b) { figure(b, 'Average profit for each order', 'Bars: the exact average. Points: what the simulation says.'); let n = 20, seed = 1; const say = el('<p class="say"></p>'), sims = () => DEM.map(q => simMean(q, n, seed)), draw = plot(b, 280, w => { const c = w / 10, lo = -10, Y = v => 236 - (v - lo) / 120 * 220, S = sims(), bw = Math.min(56, c - 8); return `<path d="M0 ${Y(0)}H${w}" stroke="var(--line)" stroke-width="2"/>` + DEM.map((q, i) => { const v = expd(q), x = i * c + (c - bw) / 2; return `<rect data-k="b${q}" x="${x}" y="${Y(Math.max(0, v))}" width="${bw}" height="${Math.max(2, Math.abs(Y(v) - Y(0)))}" rx="5" fill="${q === 10 ? 'var(--navy)' : 'var(--teal)'}"/><circle data-k="s${q}" cx="${x + bw / 2}" cy="${Math.max(8, Math.min(250, Y(S[i])))}" r="7" fill="var(--hot)" stroke="var(--bg)" stroke-width="2"/><text x="${x + bw / 2}" y="270" text-anchor="middle">${q}</text>`; }).join(''); }, 'Exact and simulated profit for orders from 8 to 17'); b.append(legend([['Exact average', 'var(--teal)'], ['Best order', 'var(--navy)'], ['Simulation', 'var(--hot)']])); const go = () => { draw(); const S = sims(), i = S.indexOf(Math.max(...S)); say.innerHTML = `After ${fmt(n)} days the simulation says: <b>order ${DEM[i]}</b>${DEM[i] === 10 ? ', which is right.' : `. The exact answer is 10. This choice costs ${fmt(expd(10) - expd(DEM[i]), 1)} a day.`}`; }, again = el('<button type="button" class="go">New random days</button>'); again.onclick = () => { seed = seed * 31 % 9973 + 7; go(); }; const D = [5, 20, 100, 500, 2000, 20000]; controls(b, range('Simulated days', { min: 0, max: 5, value: 1, show: v => fmt(D[v]) }, v => { n = D[v]; go(); }), again); b.append(say); go(); } }); }
