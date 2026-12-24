/* D1: Python from zero, with a real interpreter in the page. Data: milk sold in 28 days (store.js), then dirty cells, order numbers and invented demand. */
{ const R = String.raw,
  M = Store.milk,
  W1 = M.slice(0, 7),
  sum = a => a.reduce((x, y) => x + y, 0),
  pairs = n => n * (n - 1) / 2,
  DEM = Array.from({ length: 10 }, (_, i) => 8 + i),
  prof = (q, d) => 36 * Math.min(q, d) - 27 * q,
  expd = q => sum(DEM.map(d => prof(q, d))) / 10,
  simMean = (q, n, seed) => { const r = Model.rng(seed); let t = 0; for (let i = 0; i < n; i++) t += prof(q, 8 + Math.floor(r() * 10)); return t / n; },
  code = s => `<pre class="show">${s}</pre>`;
Lessons.d1 = { code: 'D1', title: 'Python from zero', lead: 'You will write real programs from the first hour, on this page. Nothing to install. First 28 days of sales become a short report. Then your programs learn to doubt their input, to be fast enough, and to try a decision on thousands of invented days.', strands: {},
  days: [['Values and names', ['why', 'values', 'names', 'printing', 'errors'], 55, 'You will run and change small programs, and read error messages without fear.'],
    ['Lists and loops', ['lists', 'index', 'loop', 'collect'], 60, 'You will store many values under one name and go through them one by one.'],
    ['Decisions and functions', ['if', 'function', 'dict', 'drill1'], 65, 'You will let a program decide, and build your own functions.'],
    ['Put it together', ['float', 'clinic', 'report'], 55, 'You will repair five sick programs, and write a report without a model.'],
    ['Can you trust your program?', ['limits', 'tests'], 40, 'You will learn where programs fail, and write tests that find four hidden mistakes.'],
    ['What people really type', ['dirty', 'parse', 'dot', 'policy', 'drill3'], 60, 'You will read messy cells without guessing, and decide when a program should stop.'],
    ['Fast enough?', ['search', 'steps', 'measure', 'scale', 'drill4'], 55, 'You will predict how long a program needs before you run it on real data.'],
    ['Chance in a program', ['coin', 'order', 'exact', 'howmany', 'drill5'], 60, 'You will simulate thousands of days to find a good order, and check the program against an exact answer.']],
  sections: [
  /* ================= Part 1: Values and names ================= */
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
  /* ================= Part 2: Lists and loops ================= */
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
  /* ================= Part 3: Decisions and functions ================= */
  { id: 'if', lens: 'tech', title: 'Decide with if', html: R`
<p>Up to now, a program did the same thing with every value. Real rules depend on the value: order only if the stock is low.</p>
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
  { id: 'drill1', lens: 'tech', title: 'Practice: read the code', html: R`<p>Reading comes before writing. Follow each program with a pencil. Do not run it.</p><div data-drills="0-4"></div>` },
  /* ================= Part 4: Put it together ================= */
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
  /* ================= Part 5: Can you trust your program? ================= */
  { id: 'limits', lens: 'tech', title: 'What can still go wrong', html: R`
<p>Your report runs. Is it right? These are the usual ways to be wrong without noticing it.</p>
<ul><li><b>A program that runs is not a program that is right.</b> Test it on a case small enough to check by hand, such as <code>[1, 2, 3]</code>.</li><li><b>Edge cases.</b> What if the list is empty? <code>sum(x) / len(x)</code> stops with ZeroDivisionError.</li><li><b>Copies.</b> <code>b = a</code> does not copy a list. It gives the same list a second name. If you change <code>b</code>, <code>a</code> changes too. Write <code>b = a.copy()</code>.</li><li><b>Code from an AI.</b> It is useful for ideas and often right. Read each line as you did here, and test it. If you cannot explain a line, do not use it for a decision.</li></ul>
<div data-run="20"></div>` },
  { id: 'tests', lens: 'tech', title: 'Test the test', html: R`
<p>The best way to find such mistakes is to look for them on purpose. How do you know that a function is right? You try it on cases where you know the answer. Python has a word for this:</p>
<pre class="show">assert days_left(20, 4) == 5</pre>
<p>If the claim is true, nothing happens. If it is false, the program stops. A good set of tests stays in the file and runs again after every change.</p>
<p>But how do you know that the <b>tests</b> are good? Tests that always pass prove nothing. So we turn the game around. Below, somebody has written a correct function and four broken ones. Your test must accept the correct one and refuse all four broken ones. You cannot see their code. You only know what the function promises:</p>
<div class="key"><p><code>days_left(stock, per_day)</code> gives the number of <b>whole</b> days that the stock lasts. If nothing is sold per day, it gives <code>None</code>. An empty shelf lasts 0 days.</p></div>
<div data-run="24"></div>
<p>Look at which cases you needed. The normal case found almost nothing. The mistakes sit at the <b>edges</b>: a division with a rest, zero stock, zero sales. This is true for almost every program that you will ever write.</p>
<div data-ask="5"></div>` },
  /* ================= Part 6: What people really type ================= */
  { id: 'dirty', lens: 'data', title: 'What people really type', html: R`
<p>Your functions are now tested, but only with good input. So far your lists contained clean numbers. In a real file somebody typed them, on a phone, at the end of a long day:</p>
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
  { id: 'policy', lens: 'sc', title: 'Stop or go on?', html: R`
<p>The last question of this part is not about code. Every night your program reads 20,000 order lines and calculates what the warehouse has to pick in the morning. Tonight it cannot read 60 of them, 0.3%. Should it stop, or go on without them?</p>
<p>There is no answer that is right for every company. Think about who is hurt in each case, who finds out, and when.</p>
<div data-essay="0"></div>` },
  { id: 'drill3', lens: 'tech', title: 'Practice: lost cells and two readings', html: R`<div data-drills="4-6"></div>` },
  /* ================= Part 7: Fast enough? ================= */
  { id: 'search', lens: 'tech', title: 'Find the order that is there twice', html: R`
<p>A program can be right and still be useless, because it does not finish in time. Here is a small task. A list of order numbers contains one number twice. Here are two programs that find it. Both are correct.</p>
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
  /* ================= Part 8: Chance in a program ================= */
  { id: 'coin', lens: 'tech', title: 'Let the computer roll the dice', html: R`
<p>All programs so far worked with numbers from the past. A decision is about tomorrow, and demand is uncertain. A program can invent demand, thousands of days of it, and try a decision on all of them. This is called a [[simulation::A program that imitates a process, with random numbers for the uncertain parts, many times]]. It is one of the most useful tools in this course, and you know enough Python to build one.</p>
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
  { id: 'drill5', lens: 'math', title: 'Practice: small worlds by hand', html: R`<div data-drills="8-10"></div>` }],
  asks: [
    { q: 'What is <code>stock</code> after these three lines? <code>stock = 20</code>, then <code>stock = stock - 8</code>, then <code>stock = stock * 2</code>', num: 24, tol: .01, hint: 'Go line by line. Each line uses the latest value.', why: '20, then 12, then 24.' },
    { q: 'For <code>x = [4, 8, 15, 16, 23, 42]</code>, what is <code>x[2]</code>?', opts: [['15', 'Position 0 is 4, position 1 is 8, position 2 is 15.'], ['8', 'That is <code>x[1]</code>. Counting starts at zero.'], ['16', 'That is <code>x[3]</code>.']] },
    { q: 'A function ends with <code>print(result)</code> and has no <code>return</code>. You write <code>y = f(3)</code>. What is <code>y</code>?', opts: [['<code>None</code>', 'The value was shown, but nothing was given back.'], ['The printed number', 'It appears on the screen, but the program cannot use it.'], ['An error', 'Python does not complain. That is what makes this mistake hard to find.']] },
    { q: 'A program reads "n/a" as 0. What is the effect on the <b>average</b> quantity per order?', opts: [['The average becomes too low, and nobody is warned', 'The 0 counts as an order. The sum stays, the number of orders grows.'], ['The average stays right, because 0 adds nothing', 'It adds nothing to the sum, but one to the number of orders.'], ['The program stops', 'That would be the better outcome. A 0 does not stop anything.']] },
    { q: 'A row says: quantity "2.500", price 4, amount 10,000. What is the quantity?', num: 2500, tol: .5, hint: 'Try both readings: $2.5 \\times 4$ and $2500 \\times 4$.', why: '$2500 \\times 4 = 10000$ fits. $2.5 \\times 4 = 10$ does not. The dot separates thousands.' },
    { q: 'Which single test finds the most mistakes in a function that calculates an average of a list?', opts: [['The empty list', 'Most first versions divide by zero here. It is the edge that people forget.'], ['<code>[2, 4, 6]</code>', 'A good first test, but almost every version passes it.'], ['A list with a million numbers', 'It tests the speed. The result is hard to check by hand.']] },
    { q: 'Program A compares every order with every order after it. How many comparisons does it need for 100 orders?', num: pairs(100), tol: .5, hint: '99 for the first order, 98 for the second, … The next section derives a formula. Try to find it first.', why: '$\\frac{100 \\times 99}{2} = 4950$.' },
    { q: 'A program of order $n^2$ needs 3 seconds for 2,000 products. How many <b>minutes</b> does it need for 20,000 products?', num: 5, tol: .05, hint: 'How many times larger is $n$? Square this number.', why: '10 times as many products, so $10^2 = 100$ times as long: 300 seconds, or 5 minutes.' },
    { q: 'Calculate the exact average profit for the order $q = 11$.', num: expd(11), tol: .06, hint: 'Sales are 8, 9, 10, and in the other seven cases 11.', why: `$\\frac{8 + 9 + 10 + 7 \\times 11}{10} = 10.4$, and $36 \\times 10.4 - 27 \\times 11 = 374.4 - 297 = ${fmt(expd(11), 1)}$. This is lower than 79.2.` },
    { q: 'With 1,000 simulated days the typical error is 2. About how many days do you need for a typical error of 0.5?', num: 16000, tol: 100, hint: 'Half the error needs four times as many days. How often must you halve 2 to get 0.5?', why: 'Twice: $2 \\to 1 \\to 0.5$. So $4 \\times 4 = 16$ times as many days, 16,000.' }],
  essays: [
    { q: 'Your program cannot read 60 of 20,000 order lines tonight. Stop, or go on? Write a rule for the company in 80 to 140 words. Say who is told, and when your answer would change.', min: 50, answer: R`<p>Go on, but loudly. The program prepares the 19,940 lines that it understands, so that the warehouse can start in the morning. It writes the 60 others into a list with the line, the reason and the customer, and sends this list to the order desk at once. Nobody has to look for it. The lines are entered by hand before ten o'clock.</p><p>The program stops in two cases. If more than 2% of the lines are unreadable, something is wrong with the whole file, for example a changed format, and the other lines are probably wrong too. And if one of the 60 lines belongs to a hospital or to another customer who must not wait, a person is called.</p><p>Every Monday we look at the reasons. If the same reason appears each night, we repair the form and not the data.</p>`, points: ['A clear rule: go on or stop', 'The unreadable lines are reported to a person, not only written to a file', 'A limit at which the answer changes', 'The consequence for the customer or the warehouse', 'A way to have fewer such lines next month'] },
    { q: 'A software company shows a program that plans deliveries. In the demonstration it needs 4 seconds for 1,000 orders. You have 25,000 orders a day and 20 minutes to plan. What do you ask, and what do you test before you sign? 80 to 140 words.', min: 50, answer: R`<p>Four seconds for 1,000 orders says little about 25,000. I would ask how the time grows. If it grows in proportion, we need 100 seconds. If it grows with the square, we need $4 \times 25^2 = 2500$ seconds, about 42 minutes, and the trucks would already be waiting.</p><p>I would not rely on the answer. I would ask for a test with 2,000 and 4,000 orders from our own data. If the time becomes four times as long each time the orders double, the program is not suitable, however fast the computer is.</p><p>I would also ask what happens after 20 minutes. A program that shows a good plan at any moment, and improves it until we stop it, may be better than one that shows a perfect plan too late. And I would test the busiest day before Tet, not an average day.</p>`, points: ['The question of how the time grows', 'Both cases calculated: 100 seconds or about 42 minutes', 'A test with doubled sizes and own data', 'The busiest day, not the average', 'A decision rule: when not to sign'] },
    { q: 'A colleague writes: "I simulated one million days. The best order is 10, and this result is therefore certain." The data behind it are 30 days of sales from March. Answer kindly in 70 to 130 words.', min: 45, answer: R`<p>The one million days are a good idea, because they remove the luck of the simulation. The result is exact for the demand that you put in. But what you put in comes from 30 real days, and that part did not become more certain.</p><p>I see three questions. Are the 30 days typical? March has no holiday and little rain. Are they really demand? If the shelf was empty on some evenings, the customers wanted more than the file shows. And how much would the best order change if the true average is one carton higher or lower?</p><p>Could you run it again with a slightly higher and a slightly lower demand? If 10 stays the best or almost the best, we can order 10 with a good feeling.</p>`, points: ['The difference between luck in the simulation and doubt about the data', 'Only 30 days, from one month', 'Sales are not demand', 'A test with changed demand', 'A friendly tone'] }],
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
print("c:", c)` },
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
    print(days, round(typical_error(days), 2))` }],
  drills: [
    { s: 'What does the loop print?', make: r => { const n = r.int(4, 6), a = Array.from({ length: n }, () => r.int(1, 20)), c = r.int(6, 14), k = r.int(2, 5), m = r.int(0, 2); let t = 0; const st = []; a.forEach(x => { const b = m === 0 ? x > c : m === 1 ? x % 2 === 0 : x <= c; t += b ? x : k; st.push(`${x}: ${b ? 'yes, + ' + x : 'no, + ' + k}, t = ${t}`); }); return { q: `${code(`t = 0\nfor x in [${a.join(', ')}]:\n    if ${['x &gt; ' + c, 'x % 2 == 0', 'x &lt;= ' + c][m]}:\n        t = t + x\n    else:\n        t = t + ${k}\nprint(t)`)}What does this program print?`, num: t, hint: 'Make a small table with one line for each round: x, the answer of the question, the new t.', steps: [st.join('. ') + '.', `It prints ${t}.`] }; } },
    { s: 'Slices', make: r => { const a = Array.from({ length: 9 }, () => r.int(1, 30)), i = r.int(0, 4), j = r.int(i + 2, 8), v = a.slice(i, j); return { q: `${code(`x = [${a.join(', ')}]\nprint(sum(x[${i}:${j}]))`)}What does this program print?`, num: sum(v), hint: `The first value has the position 0. The value at position ${j} is not included.`, steps: [`Positions ${i} to ${j - 1}: ${v.join(', ')}`, `$${v.join(' + ')} = ${sum(v)}$`] }; } },
    { s: 'Totals in a dictionary', make: r => { const K = ['M01', 'E01', 'R01'], a = Array.from({ length: 6 }, () => [r.pick(K), r.int(1, 15)]), k = r.pick(a)[0], g = r.int(1, 9), v = a.filter(x => x[0] === k).map(x => x[1]); return { q: `${code(`totals = {"${k}": ${g}}\nfor sku, units in [${a.map(x => `("${x[0]}", ${x[1]})`).join(', ')}]:\n    totals[sku] = totals.get(sku, 0) + units\nprint(totals["${k}"])`)}What does this program print?`, num: g + sum(v), hint: `Look at the first line. The total for ${k} does not start at 0.`, steps: [`Start: ${g}. Pairs with ${k}: ${v.join(', ')}`, `$${[g, ...v].join(' + ')} = ${g + sum(v)}$`] }; } },
    { s: 'What does the function return?', make: r => { const u = r.int(3, 12), f = r.int(20, 60), lim = r.int(10, 30), n = r.int(5, 45), d = r.pick([10, 20, 25]), base = f + u * n, v = n > lim ? base - u * (n - lim) * d / 100 : base; return { q: `${code(`def cost(n):\n    total = ${f} + ${u} * n\n    if n &gt; ${lim}:\n        total = total - ${u} * (n - ${lim}) * ${d / 100}\n    return total\n\nprint(cost(${n}))`)}What does this program print?`, num: v, tol: .011, hint: `Is ${n} larger than ${lim}? Then the second calculation changes the total.`, steps: [`$${f} + ${u} \\times ${n} = ${base}$`, n > lim ? `${n} is larger than ${lim}: $${base} - ${u} \\times ${n - lim} \\times ${d / 100} = ${fmt(v, 2).replace(/,/g, '')}$` : `${n} is not larger than ${lim}. Nothing changes: ${base}`] }; } },
    { s: 'How many cells are lost?', make: r => { const pool = ['12', ' 8', '15 pcs', '', 'n/a', '-', '20', '7PCS', '1.200', '-4', 'ten', '31'], n = r.int(6, 8), left = [...pool], a = Array.from({ length: n }, () => left.splice(r.int(0, left.length - 1), 1)[0]), val = { '12': 12, ' 8': 8, '15 pcs': 15, '20': 20, '7PCS': 7, '-4': -4, '31': 31 }, ok = a.filter(x => x in val); return { q: `The function <code>to_units</code> from this session reads the cells ${a.map(x => `<code>"${x}"</code>`).join(', ')}. What is the sum of all cells that it can read?`, num: sum(ok.map(x => val[x])), hint: 'Go through the contract. What gives None is not in the sum. A return is negative.', steps: [`Readable: ${ok.map(x => val[x]).join(', ') || 'none'}`, `Not readable: ${n - ok.length} cells`, `Sum: ${sum(ok.map(x => val[x]))}`] }; } },
    { s: 'Which reading fits?', make: r => { const big = r.int(0, 1), a = r.int(1, 9), b = r.pick([200, 250, 400, 500, 750, 800]), p = big ? r.int(2, 30) : r.int(2, 30) * 4, q = big ? a * 1000 + b : a + b / 1000, amt = q * p; return { q: `A row says: quantity "${a}.${b}", price ${p}, amount ${fmt(amt, amt % 1 ? 2 : 0)}. What is the quantity as a number? Type it without a separator for thousands.`, num: q, tol: .0005, hint: 'Two candidates. Multiply each by the price.', steps: [`Decimal point: $${a}.${b} \\times ${p} = ${fmt((a + b / 1000) * p, 2).replace(/,/g, '')}$`, `Thousands: $${a * 1000 + b} \\times ${p} = ${(a * 1000 + b) * p}$`, `The amount fits ${big ? 'the thousands' : 'the decimal point'}: ${q}`] }; } },
    { s: 'Count the comparisons', make: r => { const n = r.int(5, 60), m = r.int(0, 1), v = m ? n * n : pairs(n); return { q: `${code(`count = 0\nfor i in range(${n}):\n    for j in range(${m ? n : `i + 1, ${n}`}):\n        count = count + 1\nprint(count)`)}What does this program print?`, num: v, tol: .5, hint: m ? 'The inner loop always runs through all values.' : 'How many rounds does the inner loop make for i = 0, for i = 1, and at the end?', steps: m ? [`${n} rounds outside, each with ${n} rounds inside`, `$${n} \\times ${n} = ${v}$`] : [`$${n - 1} + ${n - 2} + \\dots + 1 + 0$`, `$\\frac{${n} \\times ${n - 1}}{2} = ${v}$`] }; } },
    { s: 'Predict the time', make: r => { const n = r.pick([500, 1000, 2000]), k = r.pick([5, 10, 20, 30, 40]), t = r.pick([.2, .5, 1, 2, 3]), e = r.int(1, 2), v = t * k ** e / 60; return { q: `A program of order $n${e > 1 ? '^2' : ''}$ needs ${t} ${t === 1 ? 'second' : 'seconds'} for ${fmt(n)} orders. How many minutes does it need for ${fmt(n * k)} orders? Two decimals.`, num: v, tol: .011, hint: `The size grows by the factor ${k}. By which factor does the time grow?`, steps: [`Size: $${n * k}/${n} = ${k}$ times`, e > 1 ? `Time: $${k}^2 = ${k * k}$ times` : `Time: also ${k} times`, `$${t} \\times ${k ** e} = ${fmt(t * k ** e, 1).replace(/,/g, '')}$ seconds $= ${fmt(v, 2).replace(/,/g, '')}$ minutes`] }; } },
    { s: 'Average profit of a small world', make: r => { const c = r.int(5, 30), m = r.int(3, 25), s = r.int(3, 10), d = [s, s + r.int(1, 4), s + r.int(5, 8), s + r.int(9, 12)], q = r.int(s + 1, s + 9), sl = d.map(x => Math.min(q, x)), v = (c + m) * sum(sl) / 4 - c * q; return { q: `Demand is ${d.join(', ')} with equal chance. A piece costs ${c} and sells for ${c + m}. What is left is thrown away. What is the average profit for the order ${q}? One decimal. It can be negative.`, num: v, tol: .06, hint: 'First the sales in each of the four cases: the smaller of order and demand.', steps: [`Sales: ${sl.join(', ')}. Average: $${sum(sl)}/4 = ${fmt(sum(sl) / 4, 2)}$`, `$${c + m} \\times ${fmt(sum(sl) / 4, 2)} - ${c} \\times ${q} = ${fmt(v, 1).replace('−', '-').replace(/,/g, '')}$`] }; } },
    { s: 'Days for a smaller error', make: r => { const n = r.int(1, 20) * 100, k = r.pick([2, 3, 4, 5, 10]), e = r.int(1, 6) * k; return { q: `With ${fmt(n)} simulated days the typical error is ${e}. About how many days are needed for a typical error of ${e / k}?`, num: n * k * k, tol: .5, hint: 'Half the error needs four times as many days. What does a third need?', steps: [`The error must become ${k} times smaller.`, `Days: $${k}^2 = ${k * k}$ times as many`, `$${n} \\times ${k * k} = ${n * k * k}$`] }; } }],
  quiz: [
    { q: 'For <code>x = [5, 6, 7, 8, 9]</code>, what is <code>x[1:3]</code>?', opts: [['<code>[6, 7]</code>', 'It starts at position 1 and stops before position 3.'], ['<code>[5, 6, 7]</code>', 'Position 1 is the second value.'], ['<code>[6, 7, 8]</code>', 'The stop position is not included.']] },
    { q: 'What does this print? <code>t = 1</code>, then <code>for k in [2, 3, 4]: t = t * k</code>, then <code>print(t)</code>', num: 24, tol: .01, hint: 'Write down t after each step.', why: '1, 2, 6, 24. This is a product instead of a sum. That is why it starts at 1.' },
    { q: 'You see <code>NameError: name \'totl\' is not defined</code>. What do you do first?', opts: [['Look for a typing mistake in the name', 'Python does not know <code>totl</code>. You probably mean <code>total</code>.'], ['Convert a text to a number', 'That would repair a TypeError.'], ['Check the length of the list', 'That would repair an IndexError.']] },
    { q: 'A column from a file reads <code>["12", "7"]</code>. What does <code>"12" + "7"</code> give?', opts: [['<code>"127"</code>', 'Two texts are joined. Convert them with <code>int()</code> first.'], ['<code>19</code>', 'Only numbers are added. These are texts.'], ['An error', 'It works without complaint, and that is the danger.']] },
    { q: 'What is the difference between <code>return</code> and <code>print</code>?', opts: [['<code>return</code> gives a value to the program, <code>print</code> shows it to a person', 'Use <code>return</code> in functions, and print at the end.'], ['None, both show the result', 'Try <code>y = f(3)</code> with both versions and look at y.'], ['<code>print</code> is faster', 'Speed is not the point. Can other code use the result?']] },
    { q: 'Which line calculates $\\sum p_i x_i$ for two lists <code>p</code> and <code>x</code>?', opts: [['<code>sum(a * b for a, b in zip(p, x))</code>', '<code>zip</code> walks through both lists together. Each pair is multiplied first, then everything is added.'], ['<code>sum(p) * sum(x)</code>', 'This is the mistake from T1: the sum of products is not the product of sums.'], ['<code>sum(p * x)</code>', 'Python cannot multiply two lists. NumPy can, and you will meet it in T12.']] },
    { q: 'From lesson T2: orders grow 5% a month from 200. Which Python line gives the orders after 12 months?', opts: [['<code>200 * 1.05 ** 12</code>', 'The power is calculated before the product.'], ['<code>200 * 1.05 * 12</code>', 'This multiplies by 12. Twelve months mean twelve factors.'], ['<code>200 + 0.05 * 12</code>', 'This adds 0.6 orders.']] },
    { q: 'A program reads a cell with the text "n/a". What should a careful function give back?', opts: [['<code>None</code>, and the program counts these cells', 'It admits that it does not know, and somebody can look at it.'], ['<code>0</code>, so that the sum still works', 'A zero looks like a real number. It lowers every average, and nobody will ask.'], ['<code>"n/a"</code>, unchanged', 'Then the next calculation stops with a TypeError, far away from the real cause.']] },
    { q: 'Program A compares every order with every later order. It needs 4 seconds for 5,000 orders. How many seconds does it need for 50,000?', num: 400, tol: 1, hint: 'The work grows with $n^2$, and $n$ is 10 times as large.', why: '$4 \\times 10^2 = 400$ seconds.' },
    { q: 'You simulate 400 days, and the typical error of the average is 6. How many days do you need for a typical error of 2?', num: 3600, tol: 1, hint: 'The error should be a third. The number of days grows with the square.', why: '$400 \\times 3^2 = 3600$.' },
    { q: 'A function should give the number of whole days that a stock lasts. Which test finds most mistakes?', opts: [['A stock that does not divide evenly, and a stock of zero', 'Mistakes sit at the edges: a rest, zero, nothing.'], ['Ten normal cases, such as 20 and 4', 'They all test the same thing. One of them is enough.'], ['A very large stock', 'It is only another normal case.']] }],
  handoff: ['d2', 'You can work with one product in a list. A store has many products, many days and many columns. The next lesson moves from lists to tables.'],
  figs: {
    index(b) { figure(b, 'Positions and slices'); const x = W1; let a = 0, z = 7; const h = el('<div class="cells"></div>'), say = el('<p class="say"></p>'); const go = c => { h.innerHTML = x.map((v, i) => `<button type="button" data-i="${i}" class="${i >= a && i < z ? 'on' : ''}"><small>${i}</small><b>${v}</b><small>${i - 7}</small></button>`).join(''); say.innerHTML = c !== undefined ? `<code>x[${c}]</code> is ${x[c]}, and so is <code>x[${c - 7}]</code>.` : `<code>x[${a}:${z}]</code> gives <code>[${x.slice(a, z).join(', ')}]</code>, ${Math.max(0, z - a)} ${z - a === 1 ? 'value' : 'values'}. That is stop minus start.`; }; h.onclick = e => { const c = e.target.closest('button'); if (!c) return; go(+c.dataset.i); }; b.append(h); controls(b, range('Start', { min: 0, max: 7, value: a }, v => { a = v; go(); }), range('Stop', { min: 0, max: 7, value: z }, v => { z = v; go(); })); b.append(say); go(); },
    trace(b) { figure(b, 'Be the computer'); const L = [`week = [${W1.slice(0, 4).join(', ')}]`, 'total = 0', 'for x in week:', '    total = total + x', 'print(total)'], S = [[0, {}]]; const w = W1.slice(0, 4); S.push([1, { week: '…' }]); let t = 0; w.forEach((v, i) => { S.push([2, { week: '…', total: t, ...(i ? { x: w[i - 1] } : {}) }]); S.push([3, { week: '…', total: t, x: v }]); t += v; }); S.push([2, { week: '…', total: t, x: w[3] }], [4, { week: '…', total: t, x: w[3] }], [5, { week: '…', total: t, x: w[3] }]); let k = 0; const o = el('<div class="trace"><pre></pre><div><p class="names"></p><p class="say" role="status"></p></div></div>'), row = player(S.length - 1, v => { k = v; go(); }, 1500);
      const go = () => { const [l, v] = S[k], prev = k ? S[k - 1][1] : {}; $('pre', o).innerHTML = L.map((s, i) => `<span class="${i === l ? 'on' : ''}">${esc(s)}</span>`).join(''); $('.names', o).innerHTML = Object.keys(v).filter(n => n !== 'week').map(n => `<span class="${prev[n] !== v[n] ? 'new' : ''}">${n}<b>${v[n]}</b></span>`).join('') || '<small>No names yet, except the list.</small>'; $('.say', o).textContent = l === 5 ? `The program is finished. It printed ${t}.` : ['Python is about to create the list.', 'Next, total gets its start value.', v.x === w[3] && v.total === t ? 'The list is finished, so Python leaves the loop.' : 'Take the next value from the list and call it x.', `Calculate ${v.total} + ${v.x} and call the result total.`, 'This line is not moved to the right. It runs once, after the loop.'][l]; }; b.append(o, row); row.set(0); },
    growth(b) { figure(b, 'List or set?', 'Steps for a list of orders, one of which is there twice. A computer that makes 20 million steps a second.'); const N = [100, 1000, 10000, 60000, 720000], NAME = ['half an hour', 'half a day', 'one week', 'a month', 'a year'], o = el('<div></div>'), say = el('<p class="say"></p>'); let k = 1; const t = s => s < 1 ? 'less than a second' : s < 90 ? fmt(s) + ' seconds' : s < 5400 ? fmt(s / 60) + ' minutes' : s < 172800 ? fmt(s / 3600, 1) + ' hours' : fmt(s / 86400, 1) + ' days', go = () => { const n = N[k], a = pairs(n); flow(o, hbars([['Every pair', Math.log10(a) , 'hot'], ['With a set', Math.log10(n), '']], 12.2, 1)); $$('.hbar b', o).forEach((x, i) => { x.textContent = fmt(i ? n : a); }); say.innerHTML = `${fmt(n)} orders, about ${NAME[k]}. Every pair: <b>${t(a / 2e7)}</b>. With a set: <b>${t(n / 2e7)}</b>. The bars use a logarithmic scale. One more zero is one step to the right.`; }; b.append(o); controls(b, seg('Orders', N.map((n, i) => [String(i), fmt(n)]), '1', v => { k = +v; go(); })); b.append(say); go(); },
    profit(b) { figure(b, 'Average profit for each order', 'Bars: the exact average. Points: what the simulation says.'); let n = 20, seed = 1; const say = el('<p class="say"></p>'), sims = () => DEM.map(q => simMean(q, n, seed)), draw = plot(b, 280, w => { const c = w / 10, lo = -10, Y = v => 236 - (v - lo) / 120 * 220, S = sims(), bw = Math.min(56, c - 8); return `<path d="M0 ${Y(0)}H${w}" stroke="var(--line)" stroke-width="2"/>` + DEM.map((q, i) => { const v = expd(q), x = i * c + (c - bw) / 2; return `<rect data-k="b${q}" x="${x}" y="${Y(Math.max(0, v))}" width="${bw}" height="${Math.max(2, Math.abs(Y(v) - Y(0)))}" rx="5" fill="${q === 10 ? 'var(--navy)' : 'var(--teal)'}"/><circle data-k="s${q}" cx="${x + bw / 2}" cy="${Math.max(8, Math.min(250, Y(S[i])))}" r="7" fill="var(--hot)" stroke="var(--bg)" stroke-width="2"/><text x="${x + bw / 2}" y="270" text-anchor="middle">${q}</text>`; }).join(''); }, 'Exact and simulated profit for orders from 8 to 17'); b.append(legend([['Exact average', 'var(--teal)'], ['Best order', 'var(--navy)'], ['Simulation', 'var(--hot)']])); const go = () => { draw(); const S = sims(), i = S.indexOf(Math.max(...S)); say.innerHTML = `After ${fmt(n)} days the simulation says: <b>order ${DEM[i]}</b>${DEM[i] === 10 ? ', which is right.' : `. The exact answer is 10. This choice costs ${fmt(expd(10) - expd(DEM[i]), 1)} a day.`}`; }, again = el('<button type="button" class="go">New random days</button>'); again.onclick = () => { seed = seed * 31 % 9973 + 7; go(); }; const D = [5, 20, 100, 500, 2000, 20000]; controls(b, range('Simulated days', { min: 0, max: 5, value: 1, show: v => fmt(D[v]) }, v => { n = D[v]; go(); }), again); b.append(say); go(); } } }; }
