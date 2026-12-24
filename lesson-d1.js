/* D1: Python from zero, with a real interpreter in the page. Data: milk sold in 28 days (store.js). */
{ const R = String.raw, M = Store.milk, W1 = M.slice(0, 7);
Lessons.d1 = { code: 'D1', title: 'Python from zero', lead: 'You will write real programs from the first day, on this page. Nothing to install. By day four, 28 days of sales become a short report at the press of a button.', strands: {},
  days: [['Values and names', ['why', 'values', 'names', 'printing', 'errors'], 65, 'You will store numbers under names, calculate with them, and read an error message without fear.'],
    ['Lists and loops', ['lists', 'index', 'loop', 'collect'], 75, 'You will process 28 values with three lines of code. This is Σ from lesson T1.'],
    ['Decisions and functions', ['if', 'function', 'dict'], 75, 'You will write your own functions, and look things up by name.'],
    ['Put it together', ['float', 'clinic', 'report', 'limits'], 80, 'You will repair five broken programs and write a small sales report.']],
  sections: [
  { id: 'why', lens: 'data', title: 'What a program is good for', html: R`
<p>Here are the cartons of milk sold in 28 days:</p>
<p class="data">${M.join(', ')}</p>
<p>How many days sold more than 15? What is the average on weekends? With a pencil this takes five minutes. The store has 8 products. A chain has 20,000 products in 300 stores. A program is a list of instructions that you write once and use on any amount of data.</p>
<p>Read this one. Say what you think it prints. Then run it.</p>
<div data-run="0"></div>
<p>The first run is slow, because a complete Python is loaded into your browser. After that it is fast. You can change anything. You cannot break anything: "Start again" brings back the original.</p>
<p>Each step in this lesson follows the same order: predict, run, look closer, change, write your own. {{prm}}</p>` },
  { id: 'values', lens: 'tech', title: 'Four kinds of values', html: R`
<div class="scroll"><table><thead><tr><th>Type</th><th>Example</th><th>Use</th></tr></thead><tbody><tr><td><code>int</code></td><td><code>36</code></td><td>Whole numbers: units, days</td></tr><tr><td><code>float</code></td><td><code>0.25</code></td><td>Numbers with a decimal point: rates, averages</td></tr><tr><td><code>str</code></td><td><code>"M01"</code></td><td>Text, always in quotes: names, codes</td></tr><tr><td><code>bool</code></td><td><code>True</code></td><td>Yes or no: is it in stock?</td></tr></tbody></table></div>
<p>The type decides what an operation does. Predict each line before you run it. One of them will surprise you.</p>
<div data-run="1"></div>
<ul><li><code>/</code> always gives a float. <code>//</code> divides and drops the rest. <code>%</code> gives the rest.</li><li><code>**</code> is the power, so $1.05^{12}$ is <code>1.05 ** 12</code>.</li><li>The order of operations is the same as in T1.</li><li><code>"3" + "4"</code> joins two texts. A file often gives you numbers as text. <code>int("3")</code> turns text into a number.</li></ul>` },
  { id: 'names', lens: 'tech', title: 'A name points to a value', html: R`
<pre class="show">price = 36
cost = 27
margin = (price - cost) / price</pre>
<p>In Python <code>=</code> is not a claim as in mathematics. It is an instruction: calculate the right side, then give the result this name. That is why <code>stock = stock - 5</code> makes sense. It means: take the old stock, subtract 5, call the result stock.</p>
<div data-ask="0"></div>
<p>Choose names that a colleague understands: <code>units_sold</code>, not <code>x2</code>. Names have no spaces and do not start with a digit. Capital letters matter: <code>Price</code> and <code>price</code> are two names.</p>
<div data-run="2"></div>` },
  { id: 'printing', lens: 'tech', title: 'Print numbers that people can read', html: R`
<p>Put an <code>f</code> before the quotes, and Python replaces everything in curly brackets by its value. After a colon you say how it should look.</p>
<div class="scroll"><table><thead><tr><th>Code</th><th>Shows</th></tr></thead><tbody><tr><td><code>f"{0.2537:.1%}"</code></td><td>25.4%</td></tr><tr><td><code>f"{85965:,}"</code></td><td>85,965</td></tr><tr><td><code>f"{13.0449:.2f}"</code></td><td>13.04</td></tr></tbody></table></div>
<div data-run="3"></div>` },
  { id: 'errors', lens: 'tech', title: 'An error message is help', html: R`
<p>Everybody sees errors every day. Read the <b>last</b> line first. It names the kind of error. The line number tells you where Python gave up, which can be one line after the real mistake.</p>
<div class="scroll"><table><thead><tr><th>Message</th><th>Usual cause</th></tr></thead><tbody><tr><td><code>SyntaxError</code></td><td>A missing colon, quote or bracket</td></tr><tr><td><code>NameError</code></td><td>A typing mistake in a name, or the name was never set</td></tr><tr><td><code>TypeError</code></td><td>Text and numbers were mixed</td></tr><tr><td><code>IndexError</code></td><td>A position that the list does not have</td></tr><tr><td><code>ZeroDivisionError</code></td><td>The bottom of a fraction is zero</td></tr></tbody></table></div>
<p>This program has two mistakes. Repair one, run it, and read the next message.</p>
<div data-run="4"></div>` },
  { id: 'lists', lens: 'data', title: 'A list holds many values in order', html: R`
<pre class="show">week = [${W1.join(', ')}]</pre>
<p>Some questions are answered by functions that Python already has:</p>
<div data-run="5"></div>
<p><code>week.append(20)</code> adds a value at the end. A list may hold text too: <code>["M01", "E01"]</code>.</p>` },
  { id: 'index', lens: 'data', title: 'Counting starts at zero', html: R`
<p>In T1 the first value was $x_1$. In Python it is <code>x[0]</code>. Think of the index as a distance from the start: the first value is zero steps away. Click a box, or move the sliders.</p>
<div data-fig="index"></div>
<p>A [[slice::Part of a list, written as x[start:stop]. The stop position is not included]] <code>x[a:b]</code> starts at <code>a</code> and stops <b>before</b> <code>b</code>. So <code>x[0:7]</code> has exactly 7 values, and the next week is <code>x[7:14]</code>. The pieces fit together without gaps. That is the reason for the strange rule. Negative positions count from the end: <code>x[-1]</code> is the last value.</p>
<div data-ask="1"></div>
<div data-run="6"></div>` },
  { id: 'loop', lens: 'tech', title: 'A loop is Σ, step by step', html: R`
<p>In T1 you wrote $\sum_{i=1}^{7} x_i$. A computer can only add two numbers at a time. So it keeps a running total and goes through the list. Press "Next step" and watch the names change.</p>
<div data-fig="trace"></div>
<p>Three things to notice. The line with <code>for</code> ends with a colon. The lines that repeat are moved to the right by four spaces. This [[indentation::The empty space at the start of a line. In Python it shows which lines belong together]] is not decoration: it tells Python what belongs to the loop. And <code>total = 0</code> stands <b>before</b> the loop. If it stood inside, the total would start again with every value.</p>
<div data-run="7"></div>` },
  { id: 'collect', lens: 'tech', title: 'Loops that build a new list', html: R`
<p>Often you want one result per value, not one total. Start with an empty list and append.</p>
<pre class="show">revenue = []
for units in week:
    revenue.append(units * 36)</pre>
<p>Python has a short form that says the same thing in one line. It reads almost like mathematics: "units times 36, for each units in week".</p>
<pre class="show">revenue = [units * 36 for units in week]</pre>
<div data-run="8"></div>` },
  { id: 'if', lens: 'tech', title: 'Decide with if', html: R`
<pre class="show">if stock == 0:
    print("empty")
elif stock &lt; 10:
    print("order now")
else:
    print("fine")</pre>
<p>Python checks from top to bottom and takes the first true one. Two equals signs ask a question. One equals sign gives a name. Other questions are <code>&lt;</code>, <code>&lt;=</code>, <code>&gt;</code>, <code>&gt;=</code>, and <code>!=</code> for "not equal". Join them with <code>and</code>, <code>or</code> and <code>not</code>.</p>
<div data-run="9"></div>
<h3>Loop and if together</h3>
<p>Often you want only some of the values. If you also need the position, <code>enumerate(milk)</code> gives both. With days numbered from 0 on a Monday, <code>day % 7</code> is the weekday: 5 is Saturday and 6 is Sunday.</p>
<div data-run="19"></div>` },
  { id: 'function', lens: 'tech', title: 'Your own functions', html: R`
<p>In T2 a function was a machine: input in, one output out. In Python you build the machine once and use it many times.</p>
<pre class="show">def margin(price, cost):
    return (price - cost) / price

print(margin(36, 27))    # 0.25</pre>
<p><code>return</code> gives the result back, so that other code can use it. <code>print</code> only shows it on the screen. Beginners often mix them up. A function that prints and does not return gives back <code>None</code>, which means "nothing".</p>
<div data-ask="2"></div>
<div data-run="10"></div>
<p>A good function does one thing and has a name that says so. When a calculation appears for the second time in your program, make it a function.</p>` },
  { id: 'dict', lens: 'data', title: 'Look things up by name', html: R`
<p>A list finds things by position. A [[dictionary::A collection of pairs: a key and its value. You look up the value by its key]] finds them by a key, like a price list on the wall.</p>
<pre class="show">price = {"M01": 36, "E01": 32, "R01": 118}
price["E01"]          # 32
price["W01"] = 11     # adds a new pair</pre>
<p>This is the right tool for totals per product. For each sale, look up the total so far and add to it. <code>totals.get(sku, 0)</code> means: the value for this key, or 0 if the key is not there yet.</p>
<div data-run="11"></div>
<p>Remember this program. In lesson D2 one word, <code>groupby</code>, does the same thing for a million rows. You will know what happens inside.</p>` },
  { id: 'float', lens: 'tech', title: 'Why 0.1 + 0.2 is not 0.3', html: R`
<p>Run it. This is not a bug in Python.</p>
<div data-run="12"></div>
<p>A computer stores numbers in base 2. In base 10 you cannot write 1/3 exactly. In base 2 you cannot write 1/10 exactly. So the computer keeps the nearest number it has, and tiny errors add up. {{pyt}}</p>
<ul><li>Never ask whether two floats are equal with <code>==</code>. Use <code>math.isclose(a, b)</code>.</li><li>Round when you <b>show</b> a number, not in the middle of a calculation.</li><li>Keep money in whole units when you can. This store counts in thousand VND.</li></ul>
<p>It sounds like a detail. In stage 4 a solver will tell you that a warehouse is open with the value 0.9999999. You will know why.</p>` },
  { id: 'clinic', lens: 'tech', title: 'The clinic: five sick programs', html: R`
<p>Each program should print the number in its description. Some stop with an error. The dangerous ones run and give a wrong answer.</p>
<div data-run="13"></div><div data-run="14"></div><div data-run="15"></div><div data-run="16"></div><div data-run="17"></div>` },
  { id: 'report', lens: 'data', title: 'Write the milk report', html: R`
<p>Now without a model. Write a function <code>report(sales, price, cost)</code> that returns a dictionary with four keys:</p>
<ul><li><code>"units"</code>: the total number of units</li><li><code>"average"</code>: units per day</li><li><code>"profit"</code>: units times the profit per unit</li><li><code>"best_day"</code>: the position of the day with the highest sales, counted from 0. If two days are equal, take the first.</li></ul>
<div data-run="18"></div>
<p>Then use it. The same function works for eggs, for rice, and for next month. That is the whole point.</p>` },
  { id: 'limits', lens: 'tech', title: 'What can still go wrong', html: R`
<ul><li><b>A program that runs is not a program that is right.</b> Test it on a case small enough to check by hand, such as <code>[1, 2, 3]</code>.</li><li><b>Edge cases.</b> What if the list is empty? <code>sum(x) / len(x)</code> stops with ZeroDivisionError.</li><li><b>Copies.</b> <code>b = a</code> does not copy a list. It gives the same list a second name. If you change <code>b</code>, <code>a</code> changes too. Write <code>b = a.copy()</code>.</li><li><b>Code from an AI.</b> It is useful for ideas and often right. Read each line as you did here, and test it. If you cannot explain a line, do not use it for a decision.</li></ul>
<div data-run="20"></div>` }],
  asks: [
    { q: 'What is <code>stock</code> after these three lines? <code>stock = 20</code>, then <code>stock = stock - 8</code>, then <code>stock = stock * 2</code>', num: 24, tol: .01, hint: 'Go line by line. Each line uses the latest value.', why: '20, then 12, then 24.' },
    { q: 'For <code>x = [4, 8, 15, 16, 23, 42]</code>, what is <code>x[2]</code>?', opts: [['15', 'Position 0 is 4, position 1 is 8, position 2 is 15.'], ['8', 'That is <code>x[1]</code>. Counting starts at zero.'], ['16', 'That is <code>x[3]</code>.']] },
    { q: 'A function ends with <code>print(result)</code> and has no <code>return</code>. You write <code>y = f(3)</code>. What is <code>y</code>?', opts: [['<code>None</code>', 'The value was shown, but nothing was given back.'], ['The printed number', 'It appears on the screen, but the program cannot use it.'], ['An error', 'Python does not complain. That is what makes this mistake hard to find.']] }],
  runs: [
    { start: R`
milk = [${M.join(', ')}]

print("days:", len(milk))
print("total:", sum(milk))
print("average:", sum(milk) / len(milk))
print("days above 15:", len([x for x in milk if x > 15]))` },
    { start: R`
print(7 / 2)
print(7 // 2)
print(7 % 2)
print(2 + 3 * 4)
print("3" + "4")
print(int("3") + int("4"))
print(10 > 3)` },
    { task: 'Write it yourself. The store buys rice for 92 and sells it for 118. Set `price` and `cost`, then calculate `margin` as a share of the price, and `markup` as a share of the cost.'.replace(/`(.+?)`/g, '<code>$1</code>'), start: R`
price = 118
cost = 92
margin = 
markup = 
print(margin, markup)`, check: R`
assert abs(margin - 26/118) < 1e-9, "margin should be the profit divided by the price. Did you use brackets?"
assert abs(markup - 26/92) < 1e-9, "markup should be the profit divided by the cost."`, hint: 'Profit is $price - cost$. It needs brackets, because division comes first.'.replace('$price - cost$', '<code>price - cost</code>'), answer: R`
price = 118
cost = 92
margin = (price - cost) / price
markup = (price - cost) / cost
print(margin, markup)`, done: 'Without brackets, Python would divide the cost by the price first.' },
    { task: 'Use the names to print exactly this line: <code>Rice: revenue 19,824, margin 22.0%</code>', start: R`
product = "Rice"
revenue = 168 * 118
margin = (118 - 92) / 118

print(f"{product}: ")`, check: R`
assert "Rice: revenue 19,824, margin 22.0%" in out, "The line does not match yet. Compare it sign by sign, including commas and spaces."`, hint: 'Inside the quotes write <code>{revenue:,}</code> and <code>{margin:.1%}</code>.', answer: R`
product = "Rice"
revenue = 168 * 118
margin = (118 - 92) / 118

print(f"{product}: revenue {revenue:,}, margin {margin:.1%}")` },
    { start: R`
units = 14
price = "36"

print("revenue:", unit * price)`, check: R`
assert "504" in out.split(), "It runs, but 14 times 36 is 504. What type is price?"`, hint: 'First: which name does not exist? Then: what does Python do with 14 times a text?', answer: R`
units = 14
price = 36

print("revenue:", units * price)`, done: 'Did you see what happened after the first repair? 14 times the text "36" is the text written 14 times. No error, wrong result.' },
    { start: R`
week = [${W1.join(', ')}]

print(len(week), sum(week), min(week), max(week))
print(sorted(week))
print(sum(week) / len(week))` },
    { task: 'The list has four weeks. Set <code>second</code> to the seven values of the second week, <code>last</code> to the last value, and <code>weekend</code> to the Saturday and Sunday of the first week. Day 0 is a Monday.', start: R`
milk = [${M.join(', ')}]
second = 
last = 
weekend = 
print(second, last, weekend)`, check: R`
assert second == milk[7:14], "The second week starts at position 7 and has seven values."
assert last == milk[27], "last should be one number, the final value of the list."
assert weekend == milk[5:7], "Saturday is position 5 and Sunday is position 6. The stop position is not included."`, hint: 'The first week is <code>milk[0:7]</code>. The last value is at <code>-1</code>.', answer: R`
milk = [${M.join(', ')}]
second = milk[7:14]
last = milk[-1]
weekend = milk[5:7]
print(second, last, weekend)` },
    { task: 'Write a loop that calculates <code>squares</code>, the sum of the squares $\\sum x_i^2$ of the first week. Do not use <code>sum()</code>. You will need this number for the variance in lesson T3.', start: R`
week = [${W1.join(', ')}]
squares = 0
for x in week:
    

print(squares)`, check: R`
assert squares == ${W1.reduce((a, x) => a + x * x, 0)}, "Go through it by hand for the first two values: ${W1[0]}*${W1[0]} + ${W1[1]}*${W1[1]} = ${W1[0] ** 2 + W1[1] ** 2}. What does your loop have after two steps?"`, hint: 'In each step, add <code>x ** 2</code> to what you have so far.', answer: R`
week = [${W1.join(', ')}]
squares = 0
for x in week:
    squares = squares + x ** 2

print(squares)`, done: 'Many people write <code>squares += x ** 2</code>. It means the same.' },
    { task: 'Build the list <code>profits</code>: the profit of each of the 28 days. Each carton earns 9. Use the long form or the short form.', start: R`
milk = [${M.join(', ')}]
profits = 

print(profits)`, check: R`
assert len(profits) == 28, f"There should be one profit for each of the 28 days. Your list has {len(profits)}."
assert profits == [9 * m for m in milk], "The length is right, but the values are not. The first one should be ${M[0] * 9}."`, hint: 'Short form: <code>[units * 9 for units in milk]</code>', answer: R`
milk = [${M.join(', ')}]
profits = [units * 9 for units in milk]

print(profits)` },
    { task: 'The store wants a signal for each product. Set <code>signal</code> to <code>"empty"</code> if the stock is 0, to <code>"order"</code> if it lasts less than 3 days, and to <code>"fine"</code> otherwise. The stock lasts <code>stock / per_day</code> days.', start: R`
stock = 25
per_day = 13

signal = 
print(signal)`, check: R`
assert signal == "order", "25 units at 13 a day last less than two days. The signal should be order."`, hint: 'Three branches: <code>if</code>, <code>elif</code>, <code>else</code>. Set <code>signal</code> in each one.', answer: R`
stock = 25
per_day = 13

if stock == 0:
    signal = "empty"
elif stock / per_day < 3:
    signal = "order"
else:
    signal = "fine"
print(signal)`, done: 'Test it yourself with a stock of 0 and with a stock of 39. Then you will have checked every branch.' },
    { task: 'Write <code>breakeven(fixed_a, unit_a, fixed_b, unit_b)</code>. It returns the number of boxes at which two couriers cost the same. In T1 you found that $n = (F_A - F_B)/(c_B - c_A)$. If both charge the same per box, return <code>None</code>.', start: R`
def breakeven(fixed_a, unit_a, fixed_b, unit_b):
    

print(breakeven(180, 6, 60, 10))`, check: R`
assert breakeven(180, 6, 60, 10) is not None, "The function gives back None for the example from T1. Did you forget return?"
assert breakeven(180, 6, 60, 10) == 30, "For the couriers from T1 the answer is 30."
assert breakeven(100, 5, 40, 8) == 20, "It works for one example, but not for 100, 5, 40, 8. The answer there is 20."
assert breakeven(100, 5, 40, 5) is None, "When both prices per box are equal, return None before you divide."`, hint: 'First ask <code>if unit_a == unit_b: return None</code>. Then return the fraction.', answer: R`
def breakeven(fixed_a, unit_a, fixed_b, unit_b):
    if unit_a == unit_b:
        return None
    return (fixed_a - fixed_b) / (unit_b - unit_a)

print(breakeven(180, 6, 60, 10))`, done: 'It works for every pair of couriers, and it is protected against division by zero.' },
    { task: 'Each sale is a pair of product and units. Calculate <code>totals</code>, a dictionary with the total units per product.', start: R`
sales = [("M01", 10), ("E01", 17), ("M01", 5), ("R01", 6), ("E01", 21), ("M01", 11)]
totals = {}
for sku, units in sales:
    

print(totals)`, check: R`
assert set(totals) == {"M01", "E01", "R01"}, "totals should have one key for each of the three products."
assert totals == {"M01": 26, "E01": 38, "R01": 6}, "The keys are right, but the sums are not. Do you add to the old total, or replace it?"`, hint: '<code>totals[sku] = totals.get(sku, 0) + units</code>', answer: R`
sales = [("M01", 10), ("E01", 17), ("M01", 5), ("R01", 6), ("E01", 21), ("M01", 11)]
totals = {}
for sku, units in sales:
    totals[sku] = totals.get(sku, 0) + units

print(totals)` },
    { start: R`
import math

a = 0.1 + 0.2
print(a)
print(a == 0.3)
print(math.isclose(a, 0.3))
print(f"{a:.2f}")` },
    { task: '<b>Patient 1.</b> Should print the average of the week, 10.29.', start: R`
week = [${W1.join(', ')}]
for x in week
    total = total + x
print(f"{total / 7:.2f}")`, check: `assert "10.29" in out, "The average should be 10.29."`, hint: 'Two problems: a missing sign at the end of a line, and a name that has no value before the loop.', answer: R`
week = [${W1.join(', ')}]
total = 0
for x in week:
    total = total + x
print(f"{total / 7:.2f}")` },
    { task: '<b>Patient 2.</b> Should print the total of the week, 72. It runs without an error.', start: R`
week = [${W1.join(', ')}]
for x in week:
    total = 0
    total = total + x
print(total)`, check: `assert out.split()[-1] == "72", "The total should be 72. What happens to total at the start of every step?"`, hint: 'Which line must happen only once?', answer: R`
week = [${W1.join(', ')}]
total = 0
for x in week:
    total = total + x
print(total)`, done: 'The line <code>total = 0</code> ran in every step, so only the last day was left.' },
    { task: '<b>Patient 3.</b> Should print the sales of the last day of the week, 7.', start: R`
week = [${W1.join(', ')}]
print(week[7])`, check: `assert out.split()[-1] == "7" and "week[7]" != out, "The last day sold 7 cartons."`, hint: 'Seven values have the positions 0 to 6.', answer: R`
week = [${W1.join(', ')}]
print(week[-1])`, done: 'Seven values, but the last position is 6. Writing <code>-1</code> avoids the question.' },
    { task: '<b>Patient 4.</b> Counts the days with <b>at least</b> 11 cartons. Should print ' + W1.filter(x => x >= 11).length + '.', start: R`
week = [${W1.join(', ')}]
count = 0
for x in week:
    if x > 11:
        count = count + 1
print(count)`, check: `assert out.split()[-1] == "${W1.filter(x => x >= 11).length}", "There are ${W1.filter(x => x >= 11).length} such days. Does a day with exactly 11 count?"`, hint: '"At least 11" includes 11.', answer: R`
week = [${W1.join(', ')}]
count = 0
for x in week:
    if x >= 11:
        count = count + 1
print(count)`, done: 'Mistakes at the border are the most common wrong answers in data work. Always ask what happens with equal values.' },
    { task: '<b>Patient 5.</b> Should print the margin of milk as 25%. It prints a negative number.', start: R`
def margin(price, cost):
    return price - cost / price

print(f"{margin(27, 36):.0%}")`, check: `assert "25%" in out and "-" not in out, "The margin of milk is 25%. Its price is 36 and its cost is 27."\nassert abs(margin(118, 92) - 26/118) < 1e-9, "Milk is right, but rice is not. Check the brackets in the function."`, hint: 'There are two mistakes: one in the function, one in the call.', answer: R`
def margin(price, cost):
    return (price - cost) / price

print(f"{margin(36, 27):.0%}")`, done: 'The order of the inputs was wrong too. You can protect yourself by writing <code>margin(price=36, cost=27)</code>.' },
    { task: 'Write the function. The check tries it on milk, on another product, and on a list with two equal best days.', start: R`
milk = [${M.join(', ')}]

def report(sales, price, cost):
    

print(report(milk, 36, 27))`, check: R`
r = report(milk, 36, 27)
assert isinstance(r, dict), "The function should return a dictionary."
assert set(r) == {"units", "average", "profit", "best_day"}, "The four keys should be units, average, profit and best_day."
assert r["units"] == ${M.reduce((a, b) => a + b)}, "units should be ${M.reduce((a, b) => a + b)}."
assert abs(r["average"] - ${M.reduce((a, b) => a + b)} / 28) < 1e-9, "average should be units divided by the number of days."
assert r["profit"] == ${M.reduce((a, b) => a + b)} * 9, "Each carton earns 36 - 27 = 9."
assert r["best_day"] == ${M.indexOf(Math.max(...M))}, "The best day is a position, not the number of units."
t = report([3, 9, 9, 1], 10, 4)
assert t["best_day"] == 1, "For [3, 9, 9, 1] the first best day is position 1."
assert abs(t["average"] - 5.5) < 1e-9, "For four days the average should divide by 4, not by 28."`, hint: 'The best day: <code>sales.index(max(sales))</code>. It finds the first position of the largest value.', answer: R`
milk = [${M.join(', ')}]

def report(sales, price, cost):
    units = sum(sales)
    return {
        "units": units,
        "average": units / len(sales),
        "profit": units * (price - cost),
        "best_day": sales.index(max(sales)),
    }

print(report(milk, 36, 27))`, done: 'You wrote a tool that works for any product. Keep this function. You will use it in the project.' },
    { task: 'Build the list <code>weekend</code> with the sales of all Saturdays and Sundays in four weeks. It should have 8 values.', start: R`
milk = [${M.join(', ')}]
weekend = []
for day, units in enumerate(milk):
    

print(weekend)`, check: R`
assert len(weekend) == 8, f"Four weekends have 8 days. Your list has {len(weekend)}."
assert weekend == [m for d, m in enumerate(milk) if d % 7 > 4], "The number of values is right, but these are other days. Which positions are Saturday and Sunday?"`, hint: 'You need a question first: <code>if day % 7 >= 5:</code>. Then append.', answer: R`
milk = [${M.join(', ')}]
weekend = []
for day, units in enumerate(milk):
    if day % 7 >= 5:
        weekend.append(units)

print(weekend)` },
    { task: 'One last experiment. Predict both lines before you run it.', start: R`
a = [1, 2, 3]
b = a
c = a.copy()
b.append(4)
print("a:", a)
print("c:", c)` }],
  quiz: [
    { q: 'What does <code>17 % 5</code> give?', num: 2, tol: .01, hint: 'It is the rest after dividing.', why: '17 is three times 5, and 2 are left.' },
    { q: 'For <code>x = [5, 6, 7, 8, 9]</code>, what is <code>x[1:3]</code>?', opts: [['<code>[6, 7]</code>', 'It starts at position 1 and stops before position 3.'], ['<code>[5, 6, 7]</code>', 'Position 1 is the second value.'], ['<code>[6, 7, 8]</code>', 'The stop position is not included.']] },
    { q: 'What does this print? <code>t = 1</code>, then <code>for k in [2, 3, 4]: t = t * k</code>, then <code>print(t)</code>', num: 24, tol: .01, hint: 'Write down t after each step.', why: '1, 2, 6, 24. This is a product instead of a sum. That is why it starts at 1.' },
    { q: 'You see <code>NameError: name \'totl\' is not defined</code>. What do you do first?', opts: [['Look for a typing mistake in the name', 'Python does not know <code>totl</code>. You probably mean <code>total</code>.'], ['Convert a text to a number', 'That would repair a TypeError.'], ['Check the length of the list', 'That would repair an IndexError.']] },
    { q: 'A column from a file reads <code>["12", "7"]</code>. What does <code>"12" + "7"</code> give?', opts: [['<code>"127"</code>', 'Two texts are joined. Convert them with <code>int()</code> first.'], ['<code>19</code>', 'Only numbers are added. These are texts.'], ['An error', 'It works without complaint, and that is the danger.']] },
    { q: 'What is the difference between <code>return</code> and <code>print</code>?', opts: [['<code>return</code> gives a value to the program, <code>print</code> shows it to a person', 'Use <code>return</code> in functions, and print at the end.'], ['None, both show the result', 'Try <code>y = f(3)</code> with both versions and look at y.'], ['<code>print</code> is faster', 'Speed is not the point. Can other code use the result?']] },
    { q: 'Which line calculates $\\sum p_i x_i$ for two lists <code>p</code> and <code>x</code>?', opts: [['<code>sum(a * b for a, b in zip(p, x))</code>', '<code>zip</code> walks through both lists together. Each pair is multiplied first, then everything is added.'], ['<code>sum(p) * sum(x)</code>', 'This is the mistake from T1: the sum of products is not the product of sums.'], ['<code>sum(p * x)</code>', 'Python cannot multiply two lists. NumPy can, and you will meet it in T12.']] },
    { q: 'From lesson T2: orders grow 5% a month from 200. Which Python line gives the orders after 12 months?', opts: [['<code>200 * 1.05 ** 12</code>', 'The power is calculated before the product.'], ['<code>200 * 1.05 * 12</code>', 'This multiplies by 12. Twelve months mean twelve factors.'], ['<code>200 + 0.05 * 12</code>', 'This adds 0.6 orders.']] }],
  handoff: ['d2', 'You can work with one product in a list. A store has many products, many days and many columns. The next lesson moves from lists to tables.'],
  figs: {
    index(b) { figure(b, 'Positions and slices'); const x = W1; let a = 0, z = 7; const h = el('<div class="cells"></div>'), say = el('<p class="say"></p>'); const go = c => { h.innerHTML = x.map((v, i) => `<button type="button" data-i="${i}" class="${i >= a && i < z ? 'on' : ''}"><small>${i}</small><b>${v}</b><small>${i - 7}</small></button>`).join(''); say.innerHTML = c !== undefined ? `<code>x[${c}]</code> is ${x[c]}, and so is <code>x[${c - 7}]</code>.` : `<code>x[${a}:${z}]</code> gives <code>[${x.slice(a, z).join(', ')}]</code>, ${Math.max(0, z - a)} ${z - a === 1 ? 'value' : 'values'}. That is stop minus start.`; }; h.onclick = e => { const c = e.target.closest('button'); if (!c) return; go(+c.dataset.i); }; b.append(h); controls(b, range('Start', { min: 0, max: 7, value: a }, v => { a = v; go(); }), range('Stop', { min: 0, max: 7, value: z }, v => { z = v; go(); })); b.append(say); go(); },
    trace(b) { figure(b, 'Be the computer'); const L = [`week = [${W1.slice(0, 4).join(', ')}]`, 'total = 0', 'for x in week:', '    total = total + x', 'print(total)'], S = [[0, {}]]; const w = W1.slice(0, 4); S.push([1, { week: '…' }]); let t = 0; w.forEach((v, i) => { S.push([2, { week: '…', total: t, ...(i ? { x: w[i - 1] } : {}) }]); S.push([3, { week: '…', total: t, x: v }]); t += v; }); S.push([2, { week: '…', total: t, x: w[3] }], [4, { week: '…', total: t, x: w[3] }], [5, { week: '…', total: t, x: w[3] }]); let k = 0; const o = el('<div class="trace"><pre></pre><div><p class="names"></p><p class="say" role="status"></p></div></div>'), row = el('<div class="row"><button type="button">Back</button><button type="button" class="go">Next step</button></div>');
      const go = () => { const [l, v] = S[k], prev = k ? S[k - 1][1] : {}; $('pre', o).innerHTML = L.map((s, i) => `<span class="${i === l ? 'on' : ''}">${esc(s)}</span>`).join(''); $('.names', o).innerHTML = Object.keys(v).filter(n => n !== 'week').map(n => `<span class="${prev[n] !== v[n] ? 'new' : ''}">${n}<b>${v[n]}</b></span>`).join('') || '<small>No names yet, except the list.</small>'; $('.say', o).textContent = l === 5 ? `The program is finished. It printed ${t}.` : ['Python is about to create the list.', 'Next, total gets its start value.', v.x === w[3] && v.total === t ? 'The list is finished, so Python leaves the loop.' : 'Take the next value from the list and call it x.', `Calculate ${v.total} + ${v.x} and call the result total.`, 'This line is not moved to the right. It runs once, after the loop.'][l]; row.children[0].disabled = !k; row.children[1].disabled = k === S.length - 1; }; row.children[0].onclick = () => { k--; go(); }; row.children[1].onclick = () => { k++; go(); }; b.append(o, row); go(); } } }; }
