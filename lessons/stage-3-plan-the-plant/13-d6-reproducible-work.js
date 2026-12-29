/* D6: work that others can repeat. The small Git of data/d6-git.js runs in the page; its IDs and merges are the same as those of the real Git 2.43 (compared in 400 random merges). */
{ const R = String.raw, { sum, mean } = Stat,
  code = s => `<pre class="show">${s.trim().replace(/&/g, '&amp;').replace(/</g, '&lt;')}</pre>`,
  tab = (h, rows) => `<div class="scroll"><table><thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,
  plain = (x, d = 0) => fmt(x, d).replace(/,/g, '').replace('−', '-'), pc = (x, d = 0) => fmt(x * 100, d) + '%',
  fact = n => n < 2 ? 1 : n * fact(n - 1), choose = (n, k) => { let r = 1; for (let i = 0; i < k; i++) r *= (n - i) / (i + 1); return r; },
  clash = (L, k) => 2 * k > L ? 1 : 1 - Array.from({ length: k }, (_, i) => (L - k - i) / (L - i)).reduce((a, b) => a * b, 1),
  /* The project of the first terminal */
  REPORT = `import csv

SAFETY = 1.65
LEAD_WEEKS = 2

def order_up_to(mean, sd):
    return mean * LEAD_WEEKS + SAFETY * sd * LEAD_WEEKS ** 0.5

for row in csv.reader(open("sales.csv")):
    print(row[0], round(order_up_to(float(row[1]), float(row[2]))))
`, SALES = 'Pen,40,9\nLamp,12,5\nCup,75,20\n',
  has = (g, f, re, id) => re.test((id === undefined ? g.files : g.tree(id))[f] || ''),
  /* The second terminal begins with a history. The third commit breaks the calculation. */
  OLD = [REPORT.replace('SAFETY = 1.65', 'SAFETY = 1.28'), REPORT, REPORT.replace('* LEAD_WEEKS ** 0.5', '* LEAD_WEEKS'), REPORT.replace('* LEAD_WEEKS ** 0.5', '* LEAD_WEEKS').replace('print(row[0],', 'print(row[0].upper(),')],
  HISTORY = g => { g.run('git init'); ['Add the order report', 'Raise the safety factor to 95%', 'Clean up the formula', 'Print names in capitals'].forEach((m, i) => { g.files['report.py'] = OLD[i]; g.run('git add .'); g.run(`git commit -m "${m}"`); }); },
  START = g => { g.run('git init'); g.run('git add .'); g.run('git commit -m "Add the order report"'); },
  CELLS = ['sales = [40, 52, 38, 50]', 'sales = [x * 1.1 for x in sales]', 'total = sum(sales)', 'print(round(total))'];
Lessons.d6 = { code: 'D6', title: 'Work that others can repeat', cpim: null, lead: 'A result that nobody can repeat is a story, not a result. In this lesson you give your work a memory. You will use Git, the tool that almost every data team uses, in a small terminal on this page. You will see why a notebook can lie, how to test your own code, and what a good project on GitHub looks like. At the end, project 1 is ready to be shown.', strands: ['data'],
  days: [['Which version was it?', ['final', 'snap', 'finger', 'drill1'], 65, 'You will make your first commits, and calculate the fingerprint that Git uses.'],
    ['Go back without fear', ['diff', 'undo', 'bisect', 'drill2'], 65, 'You will find a broken commit in a history, take it back, and search 1,000 versions with ten tests.'],
    ['Two people, one file', ['branch', 'conflict', 'small', 'drill3'], 60, 'You will merge the work of two people, repair a conflict, and calculate why small steps are better.'],
    ['The notebook that lies', ['cells', 'fresh', 'dice', 'drill4'], 60, 'You will see one notebook give three different answers, and learn the one habit that prevents it.'],
    ['On my computer it works', ['versions', 'data', 'drill5'], 50, 'You will write down what your program needs, and notice when a data file has changed.'],
    ['Tests for your own code', ['tests', 'property', 'refactor', 'drill6'], 65, 'You will write tests that check 300 random cases, and refuse four broken programs.'],
    ['Show your project', ['folder', 'readme', 'push', 'drill7'], 60, 'You will put project 1 on GitHub, with a page that a stranger understands in one minute.']],
  sections: [
  /* ================= Part 1 ================= */
  { id: 'final', lens: 'sc', title: 'report_final_2_new.py', html: R`
<p>It is Monday, 9:10. The purchasing manager calls: "Last week your report said 105 pens. Today it says 96. The sales have not changed. Which one is right?" You open the folder:</p>
${code(`order_report.py
order_report_final.py
order_report_final_2.py
order_report_final_2_new.py
order_report_final_2_new_MAI.py`)}
<p>You cannot answer. Somebody changed something, but you do not know what, when, or why.</p>
<p>This happens in the best places. In 2010, two professors from Harvard published that countries with a public debt above 90% have an average growth of −0.1%. Politicians all over the world used this number. Three years later, a student wanted to repeat the calculation for a course and could not. The authors sent him their Excel file. He found a formula that had left out five countries, together with other choices that nobody had explained. With all data, the average was <b>+2.2%</b>. {{hap}}</p>
<p>Whether debt is good or bad is another question, and economists still discuss it. Our point is smaller: the mistake was simple, and it lived for three years because <b>nobody outside could see the calculation</b>.</p>
<p>[[reproducible::Another person can take your data and your code and get the same numbers]] means: same data, same code, same numbers. It does not mean that the numbers are right. But without it, nobody can find out. When three researchers asked for data and code of 204 papers in the journal <i>Science</i>, they could repeat the results of about 26%. {{stn}}</p>
<div data-ask="0"></div>` },
  { id: 'snap', lens: 'tech', title: 'Take a photo of the folder', html: R`
<p>The five files in the folder were an attempt to remember. The attempt failed, because a file name cannot say what was changed and why. You need a memory for your work that does not depend on file names and good intentions.</p>
<p>[[Git::A program that saves versions of a folder, with a message for each version, and can bring every version back]] solves this. You work in one folder, with one name for each file. When something is finished, you take a photo of the <b>whole folder</b>. Such a photo is called a [[commit::A saved state of all files, with an ID, a time, an author, a message, and a link to the state before]], and Git keeps all of them.</p>
<p>Between your folder and the album there is a table. You first put on the table what shall be in the next photo (<code>git add</code>), then you press the button (<code>git commit</code>). Why two steps? So that you can change five files and still make two clean photos: "Correct the lead time" and "New colours in the chart".</p>
<div data-fig="git1"></div>
<p>The part after <code>-m</code> is the message. In half a year, it is the only thing that you will read. Write what the commit <b>does</b>, like an order: "Add the safety stock", "Count returns as negative sales". Not "changes" or "new version". If you need the word "and", it should perhaps be two commits.</p>
<div data-ask="1"></div>` },
  { id: 'finger', lens: 'math', title: 'A fingerprint for every file', html: R`
<p>Your first commit got an ID like <code>29be47f</code>. Where does it come from? It is not a running number and not chance. It is calculated from the content, with a [[hash function::A rule that turns a text of any length into a short number of fixed length. The smallest change of the text gives a completely different number]]. Git takes the word <code>blob</code>, the length and the content of a file, and mixes all bits until 160 bits are left, written with 40 signs from 0 to f:</p>
${tab(['Content', 'ID'], [['<code>version 1</code>', '<code>' + gitId('blob', utf8('version 1\n')) + '</code>'], ['<code>version 2</code>', '<code>' + gitId('blob', utf8('version 2\n')) + '</code>']])}
<p>Change one letter in your mind: would you expect a similar ID? Look at the two lines again. Nothing of the first ID has survived in the second one, and this is the whole purpose.</p>
<p>From this one property, three useful things follow.</p>
<p>First, <b>the same content has the same ID.</b> If a file did not change between two photos, Git stores it only once. So 200 photos of a large folder need little space. {{pgt}} Second, <b>every change is visible.</b> One comma more, and the ID is different.</p>
<p>The third one is the most surprising: <b>you cannot rewrite history secretly.</b> The ID of a commit contains the IDs of all files, the message, <b>and the ID of the commit before</b>. If you change something old, all IDs after it change.</p>
<p>A good student will object here. The number of files is unlimited, and the number of IDs is not. Could two different files have the same ID by accident? With $N$ possible IDs and $n$ files there are about $n^2/2$ pairs, and each pair is equal with the probability $1/N$. (This is the birthday problem: among 23 people, two share a birthday with more than 50%.)</p>
$$P(\text{two equal}) \approx 1 - e^{-n^2/(2N)}$$
<p>With $N = 2^{160}$ and a thousand million files, this is about $3 \cdot 10^{-31}$, so you can forget it. But people use only the first 7 signs. Then $N = 16^7 = 268{,}435{,}456$, and with 10,000 commits the probability is already 17%. This is why Git shows longer IDs in large projects.</p>
<div data-ask="2"></div>
<div data-run="0"></div>` },
  { id: 'drill1', lens: 'math', title: 'Practice: photos and fingerprints', html: R`<div data-drills="0-3"></div>` },
  /* ================= Part 2 ================= */
  { id: 'diff', lens: 'math', title: 'What has changed?', html: R`
<p>A history is only useful if you can read it. The first question is always the same.</p>
<p><code>git diff</code> shows old lines with a minus and new lines with a plus. It looks simple, but how does a program find the changes? It only has two texts. It does not know what you did.</p>
<p>The idea: find the longest list of lines that stand in both texts <b>in the same order</b>. These lines stayed. Everything else was deleted or is new. Let $L(i, j)$ be the length of this list for the first $i$ lines of the old text and the first $j$ lines of the new one:</p>
$$L(i, j) = \begin{cases} L(i-1, j-1) + 1 & \text{if line } i = \text{line } j \\ \max\big(L(i-1, j),\ L(i, j-1)\big) & \text{else} \end{cases}$$
<p>In words: if the last lines are equal, keep them, and go on with the rest. If not, one of the two last lines is not in the list, so try both. You fill a table, line by line, and each cell needs only its neighbours. This way of thinking, a large problem made of its own smaller copies, is called <b>dynamic programming</b>. In S5 it found the cheapest weeks to order. Git uses a faster version of the same idea, by Eugene Myers. {{mye}}</p>
<div data-ask="3"></div>
<div data-run="1"></div>` },
  { id: 'undo', lens: 'tech', title: 'Three ways back', html: R`
<p>Now go back to the telephone call. The report has four commits, and one of them changed the numbers. Find it, and take it back.</p>
<div data-fig="git2"></div>
<p>Remember the three ways, from small to large:</p>
${tab(['You want to', 'Command', 'What happens'], [['Forget what you typed since the last add or commit', '<code>git restore FILE</code>', 'The file comes back. Your typing is lost for ever, because there was no photo of it'], ['Take a file off the table', '<code>git restore --staged FILE</code>', 'The file itself stays as it is'], ['Take back an old commit', '<code>git revert ID</code>', 'A <b>new</b> commit does the opposite. The old one stays in the history']])}
<p>The last line is important. A revert does not hide the mistake. In a year, you can still see: on this day the formula was wrong, and on that day we repaired it. An accountant works in the same way. He never rubs out a booking. He writes a second one that cancels it.</p>
<div data-ask="4"></div>` },
  { id: 'bisect', lens: 'math', title: 'Ten tests for a thousand versions', html: R`
<p>With four commits, you can read them all. But what if there are 1,000? Then do not read. <b>Test the one in the middle.</b> If it is good, the mistake came later. If it is bad, it came earlier, or it is this one. So each test cuts the rest in half:</p>
$$\text{number of tests} = \lceil \log_2 n \rceil \qquad\qquad \log_2 1000 \approx 10$$
<p>You know this from the index in D3: it finds one of a million rows in 20 steps. Here it finds the day on which a program broke. Git has a command for it, <code>git bisect</code>. Try it yourself: exactly one of these 64 commits broke the report, and all after it are broken too.</p>
<div data-fig="hunt"></div>
<p>There are two conditions. Every commit must run, so commit only what works. And you need a quick test that says "good" or "bad". Part 6 is about such tests.</p>
<div data-ask="5"></div>` },
  { id: 'drill2', lens: 'math', title: 'Practice: differences and searches', html: R`<div data-drills="4-8"></div>` },
  /* ================= Part 3 ================= */
  { id: 'branch', lens: 'tech', title: 'A second line of history', html: R`
<p>Up to now one person worked in one line of time. Real work is not so simple, not even if you work alone.</p>
<p>You want to try a new safety rule. It will take three days, and perhaps it is a bad idea. In these days, the report must still run every morning. So you need two versions at the same time.</p>
<p>A [[branch::A name that points to a commit and moves forward with each new commit on it]] is not a copy of the folder. It is only a <b>name</b> that points to a commit. With each new commit, the name moves on. The main line is usually called <code>main</code>. You make a second name, work there, and when it is good, you bring the two lines together: <code>git merge</code>.</p>
<div data-fig="git3"></div>
<div data-ask="6"></div>` },
  { id: 'conflict', lens: 'math', title: 'How a merge thinks', html: R`
<p>Two lines of history, one file. How can a program decide which version is right? It would be natural to put the two next to each other. But a merge does not compare two versions. It compares <b>three</b>: yours, theirs, and the last one that you had in common, the base. For each piece of the text:</p>
${tab(['Base', 'Mine', 'Theirs', 'Result'], [['1.65', '1.65', '2.05', '2.05 (only they changed it)'], ['1.65', '1.28', '1.65', '1.28 (only I changed it)'], ['1.65', '2.05', '2.05', '2.05 (both want the same)'], ['1.65', '1.28', '2.05', '<b>Conflict.</b> A person must decide']])}
<p>Try the last line without the first column. You see 1.28 and 2.05, and you cannot say who has changed something.</p>
<p>The first two lines would have the same problem: two different numbers, and no reason to prefer one. The base tells who moved. This is why a common history is worth so much.</p>
<p>In a conflict, Git writes both versions into the file, between the marks <code>&lt;&lt;&lt;&lt;&lt;&lt;&lt;</code> and <code>&gt;&gt;&gt;&gt;&gt;&gt;&gt;</code>. It is not an error, but a question to you. And be careful in the other case too. If two people change <b>different</b> lines, Git merges without a word. But the result can be nonsense, for example if one changes the unit from days to weeks and the other adds a line that still thinks in days. Git understands lines, not meaning.</p>
<div data-ask="7"></div>` },
  { id: 'small', lens: 'math', title: 'Why small steps are better', html: R`
<p>A conflict costs time, so we want few of them. What makes them likely? Two people work on a file with $L$ lines. Each one changes $k$ lines somewhere. How likely is it that they touch the same line at least once? The second person avoids the $k$ lines of the first one $k$ times in a row:</p>
$$P(\text{conflict}) \approx 1 - \left(1 - \frac{k}{L}\right)^k \approx 1 - e^{-k^2/L}$$
<p>Before you look at the figure, guess the risk for two people who each change 20 of 400 lines.</p>
<div data-fig="clash"></div>
<p>The $k$ stands there with a square. So if you wait twice as long before you merge, the risk (while it is small) is <b>four times</b> as high. With 400 lines and 5 changed lines each, it is 6%. With ten lines it is 23%, and with forty lines 99%.</p>
<p>Real people do not change random lines, they work in the same places, so it is worse. The habit that follows: small branches, merged after one or two days. In a team, a colleague reads the changes before the merge. On GitHub this is called a [[pull request::A request on GitHub to merge a branch. Others can read the changes, ask questions and approve them]]. It finds mistakes, and after it two people understand the code.</p>
<div data-ask="8"></div>` },
  { id: 'drill3', lens: 'math', title: 'Practice: merge', html: R`<div data-drills="9-13"></div>` },
  /* ================= Part 4 ================= */
  { id: 'cells', lens: 'tech', title: 'Click in any order', html: R`
<p>Git protects files. But there is a place where your numbers can go wrong although no file has changed.</p>
<p>Many analysts work in a [[notebook::A document of text, code cells and results. The cells can be run one by one, in any order]]. You write a few lines, run them, look at the chart, and write the next lines. It is wonderful for exploring, but it has a trap. You can run the cells <b>in any order</b>, and as often as you like. The variables remember everything, and the page does not show it.</p>
<div data-fig="cells"></div>
<p>The file looks the same after each of these runs. If you save it now, the reader sees four clean cells and a number that they do not produce.</p>
<p>How bad is this? With $n$ cells there are $n!$ orders, so for our four cells there are 24. We tried all of them, and 21 stop with an error. That is the harmless case. One gives the right number, 198. <b>Two give 180 and no error.</b> And this is without running a cell twice.</p>
<p>A team around João Pimentel collected 1.4 million notebooks from GitHub and tried to run about 860,000 of them again. Only 24% ran without an error, and <b>only 4%</b> gave the same results as the saved ones. {{pim}}</p>
<div data-ask="9"></div>
<div data-run="2"></div>` },
  { id: 'fresh', lens: 'tech', title: 'Restart, and run all', html: R`
<p>The cure is one habit: before you save, share or believe a notebook, choose <b>"Restart and run all"</b>. This deletes all variables and runs the cells once, from top to bottom. If the numbers are still there, they really come from this page.</p>
<p>And some rules that make it easy:</p>
<ul><li>Give a changed value a new name: <code>sales_plan</code>, not <code>sales</code> again. Then a second run does no harm. (You know the word from D5: the cell becomes idempotent.)</li><li>Put functions that you use twice into a <code>.py</code> file, and import them. A notebook tells the story, the file does the work.</li><li>Write paths from the project folder: <code>data/sales.csv</code>. The path <code>C:\Users\Mai\Desktop\new\sales.csv</code> exists on one computer in the world.</li><li>When the exploring is over and the work must run each week, make a script of it. Nobody should click cells on Monday at five.</li></ul>
<div data-ask="10"></div>` },
  { id: 'dice', lens: 'math', title: 'Dice that always fall the same way', html: R`
<p>You have restarted, and you have run all, but the number is still different from yesterday. This can happen in a perfectly clean notebook, if it throws dice. Your simulation says 94.8% service. You run it again, and it says 95.1%. A colleague gets 94.6%. All of them are right, but how can anybody check the program?</p>
<p>The random numbers of a computer are not random. They come from a rule that calculates the next number from the last one. A very simple rule of this kind:</p>
$$x_{n+1} = (a\,x_n + c) \bmod m$$
<p>With $a = 5$, $c = 3$, $m = 16$ and the start $x_0 = 7$ you get 6, 1, 8, 11, 10, … Everything follows from the start. This start is called the [[seed::The start value of a random number generator. The same seed gives the same "random" numbers]]. With <code>rng = np.random.default_rng(42)</code>, you and your colleague get exactly the same dice.</p>
<p>But the seed is a door for cheating, often without bad intention. If you try ten seeds and report the nicest one, you have found the luckiest monkey of K2. So: fix the seed before you look, and show that the <b>conclusion</b> does not depend on it. Run it with 20 seeds, and report the spread.</p>
<div data-ask="11"></div>` },
  { id: 'drill4', lens: 'math', title: 'Practice: orders and seeds', html: R`<div data-drills="14-18"></div>` },
  /* ================= Part 5 ================= */
  { id: 'versions', lens: 'tech', title: 'The same tools', html: R`
<p>You have the same code, the same order and the same dice. What else can be different? The computer can. Your script runs on your laptop, but on the computer of a colleague it stops with <code>AttributeError</code>, because he has another version of pandas. A program is never alone. It stands on Python, and on 5 to 50 packages, and each of them changes a few times a year.</p>
<p>Most packages use three numbers, for example <code>2.1.4</code>:</p>
${tab(['Part', 'Goes up if', 'Can your code break?'], [['2 (major)', 'Something old works differently or is gone', 'Yes'], ['1 (minor)', 'Something new was added', 'It should not'], ['4 (patch)', 'A mistake was repaired', 'It should not. But perhaps you had built on the mistake']])}
<p>So write down what you use. The file is called <code>requirements.txt</code>:</p>
${code(`numpy==2.0.2
pandas==2.2.3
matplotlib>=3.8,<4`)}
<p><code>==</code> means exactly this version. The third line means 3.8 or newer, but not 4. For a report that must give the same numbers in two years, use <code>==</code>. And give each project its own box, so that the packages of project A cannot disturb project B. This box is called a [[virtual environment::A separate folder with its own Python packages for one project]]:</p>
${code(`python -m venv .venv
.venv\\Scripts\\activate          (Windows)
source .venv/bin/activate       (Mac, Linux)
pip install -r requirements.txt`)}
<div data-ask="12"></div>
<div data-run="3"></div>` },
  { id: 'data', lens: 'data', title: 'The same data', html: R`
<p>Same code, same tools, and still another result? Then the data have changed. Somebody opened the CSV in Excel, looked at it, and clicked "Save". Excel quietly turned the product code <code>00412</code> into <code>412</code> and the code <code>3-10</code> into a date (D2).</p>
<p>You cannot forbid it. But you can <b>notice</b> it, with the fingerprint of part 1. Next to the data lies a small text file with one line for each data file: its name, its fingerprint, where it came from, and when. The program compares before it begins to calculate.</p>
<p>What belongs in Git, and what does not?</p>
${tab(['', 'In Git', 'Not in Git'], [['Code, text, small tables', 'Yes', ''], ['Large raw data (above some MB)', 'The fingerprint and the source', 'The file itself'], ['Results that the code makes again', '', 'Usually not'], ['Names, addresses, prices of customers', '', '<b>Never</b>'], ['Passwords and keys', '', '<b>Never.</b> See part 7']])}
<p>A file <code>.gitignore</code> lists the names that Git must not see, one per line: <code>.venv</code>, <code>*.xlsx</code>, <code>secrets.txt</code>.</p>
<div data-ask="13"></div>
<div data-run="4"></div>` },
  { id: 'drill5', lens: 'math', title: 'Practice: versions', html: R`<div data-drills="19-22"></div>` },
  /* ================= Part 6 ================= */
  { id: 'tests', lens: 'tech', title: 'Example, edge, old mistake', html: R`
<p>Everything so far makes sure that you get the <b>same</b> result again. A wrong result can also be the same every time. So we need something that asks if it is right.</p>
<p>In D1 you wrote your first <code>assert</code> and refused four broken programs. Now you use tests in a real project. They live in a file of their own, <code>test_report.py</code>, and one command runs all of them, <code>pytest</code>. Three kinds are enough to begin:</p>
${tab(['Kind', 'Example', 'Why'], [['An example that you can do by hand', '<code>assert order_up_to(40, 9) == 40 * 2 + 1.65 * 9 * 2 ** 0.5</code>', 'It shows how the function is meant'], ['The edges', 'No sales at all, one single product, a missing value', 'Most mistakes live here (D1)'], ['Every mistake that has ever happened', '"Orders with a credit note on the same day"', 'It must never come back']])}
<p>The third kind is worth the most. When you find a mistake, first write a test that fails because of it. Then repair the code until the test passes. Now you know two things: that you have understood the mistake, and that it is gone.</p>
<p>How good can random testing be? If a mistake appears in a part $p$ of all inputs, $n$ random inputs find it with the probability $1 - (1 - p)^n$. For a mistake in 1% of the cases, 300 inputs find it with 95%. Remember the "rule of three": if $n$ tests found nothing, the mistake rate is probably below $3/n$.</p>
<div data-ask="14"></div>` },
  { id: 'property', lens: 'math', title: 'Test what must always be true', html: R`
<p>There is a gap in the last argument. A random input finds a mistake only if you notice that the answer is wrong. And for 300 random inputs you do not know the right answers. If you did, you would not need the program. But you know something about <b>every</b> answer. Think of the ABC classes from S2 and D5. Whatever the sales are:</p>
<ul><li>every product has exactly one class,</li><li>an A product never sells less than a B product, and a B never less than a C,</li><li>the A products together have at most 80% of the sales,</li><li>the input is the same as before.</li></ul>
<p>Such a sentence is called a [[property::Something that must be true for every correct result, whatever the input is. It can be tested with random inputs]]. You let the computer throw random inputs at the program, and test the properties. Koen Claessen and John Hughes made this idea popular in 2000, with a tool called QuickCheck. {{qck}}</p>
<p>You have met many properties in this course, and each one is a test: the parts of a total add up to the total. The running total ends at the total. A forecast of a constant series is the constant. A cheaper freight price never makes the best plan more expensive.</p>
<div data-ask="15"></div>
<div data-run="5"></div>` },
  { id: 'refactor', lens: 'tech', title: 'Change the inside, keep the outside', html: R`
<p>Tests cost time today, but they pay it back on the day when you must change something. Code gets old. After a year, you want to make it shorter, faster or easier to read, and nobody should notice. This is called [[refactoring::Changing how a program is written without changing what it does]]. Without tests, it is a walk in the dark. With tests, you change ten lines, press one button, and know after two seconds.</p>
<p>For a large report, there is a simple trick. Save the complete output of the old version, all 500 rows. After each change, compare the new output with it. If only the rows changed that you expected, all is well. This is <code>git diff</code> again, now for results.</p>
<p>And compare decimal numbers with a tolerance. You know from D1 that <code>0.1 + 0.2 == 0.3</code> is False. Adding the same numbers in another order can change the last digit. Write <code>abs(a - b) &lt; 1e-9</code>, or <code>np.allclose(a, b)</code>.</p>
<p>How many tests do you need? You will never test everything, so test most where a mistake is expensive and where the code changes often. A wrong color in a chart is a pity, but a wrong unit in the order quantity is a truck.</p>
<div data-ask="16"></div>` },
  { id: 'drill6', lens: 'math', title: 'Practice: tests', html: R`<div data-drills="23-27"></div>` },
  /* ================= Part 7 ================= */
  { id: 'folder', lens: 'tech', title: 'A folder that explains itself', html: R`
<p>All six parts so far were for you and your team. The last one is for a stranger. Now you put project 1 on GitHub. [[GitHub::A website that keeps Git repositories, so that others can see them and work on them]] is a website for Git folders. For somebody who wants to work with data, it is more than a CV. It shows what you can do, and how you work.</p>
<p>A stranger should find everything without asking. This order has proved itself, and it follows the advice of Greg Wilson and his colleagues, who have taught thousands of scientists. {{gep}}</p>
${code(`abc-xyz-analysis/
  README.md             what, why, result, how to run it
  requirements.txt      the packages with their versions
  data/                 the raw data, never changed
    SOURCES.md          where they come from, when, which licence
  src/
    classes.py          the functions
    make_report.py      runs everything from the start to the end
  tests/
    test_classes.py
  results/
    report.pdf, matrix.png`)}
<p>Two rules carry all of this. <b>Raw data are never changed</b>, so every cleaning step is in the code. And <b>one command makes everything again</b>: <code>python src/make_report.py</code>. If this works on a new computer, your project is reproducible.</p>
<div data-ask="17"></div>` },
  { id: 'readme', lens: 'sc', title: 'One minute for a stranger', html: R`
<p>A recruiter opens your page, and closes it after one minute. In this minute he reads only the <code>README.md</code>. It should not begin with "This is my project for the course …". It should begin with the question and the answer:</p>
<div class="key"><p><b>Which products deserve a planner's time?</b><br>A British online shop sells 2,800 products abroad. 23% of them bring 80% of the sales. This project sorts them by value and by how regular the demand is, and shows where two planners should look first.</p></div>
<p>After this:</p>
<ol><li><b>One picture</b> with a title that says the result.</li><li><b>What I found:</b> three sentences with numbers.</li><li><b>How to run it:</b> three commands that you have really tried on another computer.</li><li><b>Data:</b> source, period, licence.</li><li><b>What it does not know:</b> two honest limits. This line shows more experience than any chart.</li></ol>
<p>Do not upload 14 small exercises. Two or three finished projects with a clear question are better. A clean history helps too: ten commits with good messages show how you think.</p>
<div data-essay="0"></div>
<div data-essay="1"></div>` },
  { id: 'push', lens: 'tech', title: 'Before you press the button', html: R`
<p>On your own computer, the steps are the same as in the little terminal, with one new word. <code>push</code> sends your commits to GitHub, <code>pull</code> brings the new ones from there:</p>
${code(`cd abc-xyz-analysis
git init
git add .
git status                       read this list slowly!
git commit -m "Add the ABC-XYZ analysis"
git remote add origin https://github.com/YOUR-NAME/abc-xyz-analysis.git
git push -u origin main`)}
<p>(Before the first commit, Git wants to know your name and your email: <code>git config --global user.name "…"</code>. GitHub shows you the address for the line with <code>remote</code> when you make a new, empty repository there. Begin with a <b>private</b> one.)</p>
<p>What must never be there:</p>
<ul><li><b>Passwords and keys.</b> Programs search GitHub for them all day, and find a new one within minutes. Deleting the file in the next commit does not help: the old photo still shows it. If it has happened, the key is burnt. Make a new one at once.</li><li><b>Data of your employer</b>, also with changed names. Ask first, in writing.</li><li><b>Personal data</b>: names, emails, phone numbers, also of colleagues.</li><li><b>Data without permission.</b> The shop data of this course may be used if you name the source. Others may not.</li></ul>
<p>Without a licence, others may look at your code but not use it. The MIT licence says in a few lines: use it as you like, without a guarantee.</p>
<div data-ask="18"></div>
<div data-run="6"></div>
<div data-essay="2"></div>
<div data-ask="19"></div>` },
  { id: 'drill7', lens: 'math', title: 'Practice: is it worth it?', html: R`<div data-drills="28-31"></div>` }],
  mine: [[R`Explain it`, R`Explain to a colleague who saves files as "final_2_new" what a commit is, and why taking back a mistake with a new commit is more honest than deleting it. Use the accountant.`], [R`Use it`, R`Take one report or homework of last year. Could a stranger make the same numbers again today? List what is missing: the data, the versions, the order of the steps, the reasons.`], [R`Doubt it`, R`"All our tests are green." Which mistakes can still be in the program? Name one that an example test cannot find and that a property test could find.`]],
  asks: [
    { q: 'Two teams get the same data and the same code, and both get 96 pens. What is certain?', opts: [['The result is reproducible', 'And now both can look for mistakes in the same calculation.'], ['The result is right', 'Both could repeat the same mistake. The professors\' file gave −0.1% every time.'], ['The data are correct', 'Nobody has tested them yet.']] },
    { q: 'You changed <code>report.py</code> and <code>notes.txt</code>. You only write <code>git add report.py</code>, and then <code>git commit -m "Correct the lead time"</code>. What is in the commit?', opts: [['The whole folder, with the new report.py and the old notes.txt', 'A commit is a photo of everything. Files that you did not add appear as they were before.'], ['Only report.py', 'The photo always shows all files. But only one is new.'], ['Both changes', 'The second one still lies in your folder and waits.']] },
    { q: 'A folder has 50 files. You make 20 commits, and each one changes exactly one file. How many different file contents does Git store?', num: 69, tol: .01, hint: '50 at the first commit. How many new ones with each later commit?', why: '50 + 19 = 69, and not 1,000. Same content has the same ID and is stored once.' },
    { q: 'Old: A B C D. New: A C D E. How long is the longest list of lines that stand in both, in the same order?', num: 3, tol: .01, hint: 'Which lines stayed?', why: 'A, C, D. So git diff shows −B and +E.' },
    { q: 'Yesterday you sent a wrong commit to GitHub, and three colleagues already have it. What do you do?', opts: [['git revert: a new commit that takes it back', 'The history stays the same for everybody, and the correction can be seen.'], ['Delete the commit from the history', 'Then your colleagues have another history than you. Their next merge will be painful.'], ['Nothing, nobody has noticed', 'The report uses it every morning.']] },
    { q: 'A report broke some time in the last 500 commits. How many tests do you need at most?', num: 9, tol: .01, hint: '$2^8 = 256$, $2^9 = 512$', why: '$\\lceil \\log_2 500 \\rceil = 9$' },
    { q: 'What happens to the files in your folder when you type <code>git switch main</code>?', opts: [['Git puts the files of main there', 'There is one folder. It always shows the branch on which you are.'], ['A second folder appears', 'A branch is only a name for a commit.'], ['Nothing, only the name changes', 'The content of the files changes too.']] },
    { q: 'Base: <code>LEAD = 2</code>. Mine: <code>LEAD = 2</code>. Theirs: <code>LEAD = 3</code>. What does the merge write?', opts: [['LEAD = 3, without a question', 'Only they changed the line.'], ['LEAD = 2, because it is mine', 'I did not change anything here, so I have no opinion.'], ['A conflict', 'This happens only if both sides changed the line, and differently.']] },
    { q: 'You double the number of lines that each person changes before a merge. What happens to a small risk of a conflict?', opts: [['It becomes about four times as high', '$k$ stands with a square in $k^2/L$.'], ['It doubles', 'You change twice as much, and the other one too.'], ['It stays the same', 'More changed lines hit each other more often.']] },
    { q: 'A notebook has 5 cells. In how many different orders can you run all of them once?', num: 120, tol: .01, hint: '$5!$', why: '5 · 4 · 3 · 2 · 1 = 120. The reader expects only one of them.' },
    { q: 'What does "Restart and run all" prove?', opts: [['That the page, read from top to bottom, produces these numbers', 'No hidden variables, no wrong order.'], ['That the numbers are right', 'A wrong formula gives the same wrong number again.'], ['That it will run on other computers', 'For this you need part 5: versions and data.']] },
    { q: '$x_{n+1} = (5x_n + 3) \\bmod 16$. The seed is 2. What is the second number, $x_2$?', num: 4, tol: .01, hint: '$x_1 = 13$. Then $5 \\cdot 13 + 3 = 68$.', why: '68 = 4 · 16 + 4. Everybody who starts with 2 gets 13 and then 4.' },
    { q: 'Which upgrade needs the most careful tests?', opts: [['From 1.9.4 to 2.0.0', 'The first number changed. Something old may be gone.'], ['From 1.9.4 to 1.10.0', 'New functions, the old ones should stay.'], ['From 1.9.4 to 1.9.5', 'Only repairs.']] },
    { q: 'Where do 2 GB of raw data go?', opts: [['Outside of Git, with the source and the fingerprint inside', 'Then others can get the file, and see if it is the same one.'], ['Into Git, so that everything is together', 'Git keeps every version for ever. The folder becomes slow.'], ['Nowhere. The results are enough', 'Then nobody can repeat your work.']] },
    { q: 'A mistake appears in 2% of all inputs. How likely do 50 random inputs find it? In percent, whole number.', num: 64, tol: .6, hint: '$1 - 0.98^{50}$', why: '63.6%. With 150 inputs, it is 95%.' },
    { q: 'Which sentence is a property that you can test with random inputs?', opts: [['The forecast of a constant series is this constant', 'It holds for every constant, so the computer can invent them.'], ['The forecast for week 12 is 340', 'This is one example. Useful, but only one.'], ['The forecast should be good', 'What does "good" mean? A computer cannot check it.']] },
    { q: 'You find a mistake in the report. What do you do first?', opts: [['Write a test that fails because of it', 'Then you see when it is repaired, and it can never come back unseen.'], ['Repair it quickly', 'Do it, but second.'], ['Write a comment into the code', 'A comment does not stop anybody.']] },
    { q: 'In the folder, <code>data/orders.csv</code> has a wrong date in line 812. What do you do?', opts: [['Correct it in the code that reads the file, with a comment', 'The raw data stay raw. Everybody can see the correction and ask about it.'], ['Correct it in the file', 'Then nobody knows that there was a correction.'], ['Delete the line', 'The same, but worse.']] },
    { q: 'You notice that you sent a password to GitHub ten minutes ago. What is the first step?', opts: [['Make the password invalid and create a new one', 'You must assume that somebody has it already.'], ['Delete the file and commit', 'The old commit still shows it.'], ['Make the repository private', 'Good, but too late for the last ten minutes.']] },
    { q: 'When is project 1 finished?', opts: [['When a friend can run it on another computer with your README', 'He sees everything that you know and forgot to write.'], ['When the code runs on your laptop', 'There, all the hidden things exist.'], ['When it has many stars', 'Nice, but nobody can plan that.']] }],
  essays: [
    { q: 'Write the README.md for your project 1 (the ABC-XYZ analysis). Begin with the question and the answer. 120 to 200 words. Use your own numbers.', min: 60, answer: R`<p><b># Which products deserve a planner's time?</b></p><p>A British online shop sells thousands of small products. A planner has time for about 60 of them each month. This project shows which 60.</p><p><b>What I found.</b> A small part of the products brings 80% of the sales. Among these, the products with a regular demand can be planned with a simple rule. The irregular ones need a person. The class of a product is not stable: after half a year, many products had changed it.</p><p><b>How to run it</b><br><code>pip install -r requirements.txt</code><br><code>python src/make_report.py</code><br>This makes <code>results/matrix.png</code> and <code>results/report.pdf</code> in about 20 seconds.</p><p><b>Data.</b> Online Retail, UCI Machine Learning Repository, weeks 1 to 48 of 2011, licence CC BY 4.0. See <code>data/SOURCES.md</code>.</p><p><b>What it does not know.</b> The data contain no stock levels. A week without sales can mean "no demand" or "sold out". And one year is too short to see a season twice.</p><p>Questions and corrections are welcome.</p>`, points: ['The first lines contain the question, not the name of a course.', 'There is a result with a number.', 'The commands to run it are there.', 'The source and the licence of the data are named.', 'You named at least one honest limit.'] },
    { q: 'These are five commit messages of a colleague: "changes", "fix", "final", "stuff for Tuan", "changes and new chart and lead time". Write to him in 70 to 120 words, friendly: why this costs him time, and how to do it better. Give two rewritten examples.', min: 35, answer: R`<p>Hi Duc,</p><p>I was looking for the day on which the lead time in the report changed, and I needed half an hour. The history says "changes", "fix" and "final", so I had to open every commit.</p><p>Can we try something small? Each message finishes the sentence "This commit will …". For example: "Set the lead time of supplier 4 to three weeks" or "Add a chart of late deliveries". If it needs an "and", it is better to make two commits. Then we can take back one without losing the other.</p><p>It takes ten seconds, and the person who will be happy about it in six months is probably you. If you like, we can look at my last commits together.</p>`, points: ['You explained a real cost (searching, taking back).', 'You gave a simple rule.', 'You gave two good examples.', 'The tone is friendly and does not make him small.'] },
    { q: 'Your manager says: "Git and tests are for programmers. We are analysts, we have no time for this. Just send me the Excel." Answer in 80 to 140 words. Take him seriously.', min: 40, answer: R`<p>You will still get the Excel every Monday. Nothing changes for you. What I would like to change is how it is made.</p><p>Last month we needed two days to find out why the numbers of two weeks did not fit. Nobody knew who had changed the formula. With Git, this takes five minutes: we see each change, with a name and a reason, and we can go back.</p><p>The tests are ten small checks that run in two seconds. They stop the report if, for example, the total does not fit to the books. In March, such a check would have stopped the wrong order for 4,000 cups.</p><p>Can I try it with one report for four weeks? It costs me about three hours. After that we compare how many hours we spent on searching. If it brings nothing, I will stop.</p>`, points: ['You said that he still gets what he needs.', 'You used an example of a real cost, not the word "best practice".', 'You offered a small trial with a limit.', 'You said how you will measure if it was worth it.'] }],
  runs: [
    { task: 'Calculate an ID as Git does it. The text that goes into SHA-1 is: the word blob, a space, the number of bytes, a zero byte, and then the content. Complete <code>header</code>.', start: R`import hashlib

def git_id(text):
    content = text.encode("utf-8")
    header =                                             # for 10 bytes: b"blob 10\0"
    return hashlib.sha1(header + content).hexdigest()

print(git_id("version 1\n"))
print(git_id("version 2\n"))

# How likely is it that two of n short IDs (7 signs) are equal?
import math
for n in [1_000, 10_000, 20_000, 100_000]:
    print(f"{n:7,} commits: {1 - math.exp(-n**2 / (2 * 16**7)):.1%}")`, check: R`
assert git_id("version 1\n") == "83baae61804e65cc73a7201a7252750c76066a30", "header = f'blob {len(content)}\\0'.encode()"
assert git_id("Đơn hàng\n") == hashlib.sha1(b"blob " + str(len("Đơn hàng\n".encode())).encode() + b"\0" + "Đơn hàng\n".encode()).hexdigest(), "count the bytes, not the letters: len(content)"`, hint: '<code>f"blob {len(content)}\\0".encode()</code>. Take the length of the bytes, not of the text: the word "Đơn" has 3 letters and 6 bytes.', answer: R`import hashlib

def git_id(text):
    content = text.encode("utf-8")
    header = f"blob {len(content)}\0".encode()           # for 10 bytes: b"blob 10\0"
    return hashlib.sha1(header + content).hexdigest()

print(git_id("version 1\n"))
print(git_id("version 2\n"))

# How likely is it that two of n short IDs (7 signs) are equal?
import math
for n in [1_000, 10_000, 20_000, 100_000]:
    print(f"{n:7,} commits: {1 - math.exp(-n**2 / (2 * 16**7)):.1%}")`, done: 'These are the IDs of the table above, and the ones that every Git in the world gives to these two texts.' },
    { task: 'Write the heart of <code>git diff</code>: the table L with the length of the longest common list. Complete the two cases.', start: R`old = ["SAFETY = 1.65", "LEAD = 2", "print(total)", "print(names)"]
new = ["SAFETY = 2.05", "LEAD = 2", "WEEKS = 4", "print(total)"]

def table(a, b):
    L = [[0] * (len(b) + 1) for _ in range(len(a) + 1)]
    for i in range(1, len(a) + 1):
        for j in range(1, len(b) + 1):
            if a[i - 1] == b[j - 1]:
                L[i][j] = 
            else:
                L[i][j] = 
    return L

def diff(a, b):
    L, i, j, out = table(a, b), len(a), len(b), []
    while i > 0 or j > 0:                                # walk back from the last cell
        if i > 0 and j > 0 and a[i - 1] == b[j - 1]:
            out.append("  " + a[i - 1]); i -= 1; j -= 1
        elif j > 0 and (i == 0 or L[i][j - 1] >= L[i - 1][j]):
            out.append("+ " + b[j - 1]); j -= 1
        else:
            out.append("- " + a[i - 1]); i -= 1
    return out[::-1]

print("lines that stay:", table(old, new)[-1][-1])
print("\n".join(diff(old, new)))`, check: R`
assert table("ABCD", "ACDE")[-1][-1] == 3, "equal: L[i-1][j-1] + 1, else: max(L[i-1][j], L[i][j-1])"
assert table("AGGTAB", "GXTXAYB")[-1][-1] == 4 and table("abc", "xyz")[-1][-1] == 0
assert [l for l in diff(old, new) if l[0] == " "] == ["  LEAD = 2", "  print(total)"]`, hint: '<code>L[i - 1][j - 1] + 1</code>, and <code>max(L[i - 1][j], L[i][j - 1])</code>', answer: R`old = ["SAFETY = 1.65", "LEAD = 2", "print(total)", "print(names)"]
new = ["SAFETY = 2.05", "LEAD = 2", "WEEKS = 4", "print(total)"]

def table(a, b):
    L = [[0] * (len(b) + 1) for _ in range(len(a) + 1)]
    for i in range(1, len(a) + 1):
        for j in range(1, len(b) + 1):
            if a[i - 1] == b[j - 1]:
                L[i][j] = L[i - 1][j - 1] + 1
            else:
                L[i][j] = max(L[i - 1][j], L[i][j - 1])
    return L

def diff(a, b):
    L, i, j, out = table(a, b), len(a), len(b), []
    while i > 0 or j > 0:                                # walk back from the last cell
        if i > 0 and j > 0 and a[i - 1] == b[j - 1]:
            out.append("  " + a[i - 1]); i -= 1; j -= 1
        elif j > 0 and (i == 0 or L[i][j - 1] >= L[i - 1][j]):
            out.append("+ " + b[j - 1]); j -= 1
        else:
            out.append("- " + a[i - 1]); i -= 1
    return out[::-1]

print("lines that stay:", table(old, new)[-1][-1])
print("\n".join(diff(old, new)))`, done: 'You have written a program that finds the difference between any two texts. Biologists compare genes in the same way.' },
    { task: 'Run the four cells of the notebook in all 24 orders. Count how often you get each result. Complete the loop: each order needs fresh, empty memory.', start: R`from itertools import permutations
from collections import Counter

cells = ["sales = [40, 52, 38, 50]",
         "sales = [x * 1.1 for x in sales]",
         "total = sum(sales)",
         "result = round(total)"]

count = Counter()
for order in permutations(range(4)):
    memory = {}
    try:
        for i in order:
            
        count[memory["result"]] += 1
    except NameError:
        count["error"] += 1
print(count)

# And now the second cell is clicked twice:
memory = {}
for i in [0, 1, 1, 2, 3]:
    exec(cells[i], memory)
print("cell 2 twice:", memory["result"])`, check: R`
assert dict(count) == {"error": 21, 180: 2, 198: 1}, "exec(cells[i], memory)"`, hint: '<code>exec(cells[i], memory)</code> runs a piece of text as a program. All its variables live in the dictionary <code>memory</code>.', answer: R`from itertools import permutations
from collections import Counter

cells = ["sales = [40, 52, 38, 50]",
         "sales = [x * 1.1 for x in sales]",
         "total = sum(sales)",
         "result = round(total)"]

count = Counter()
for order in permutations(range(4)):
    memory = {}
    try:
        for i in order:
            exec(cells[i], memory)
        count[memory["result"]] += 1
    except NameError:
        count["error"] += 1
print(count)

# And now the second cell is clicked twice:
memory = {}
for i in [0, 1, 1, 2, 3]:
    exec(cells[i], memory)
print("cell 2 twice:", memory["result"])`, done: 'Only one of 24 orders is right. And with a second click on cell 2, the plan grows by 21% and not by 10%.' },
    { task: 'Is a version new enough? The function compares texts, and this is wrong: it says that 1.10.0 is older than 1.9.4. Repair <code>key</code> so that the versions are compared as numbers.', start: R`def key(version):
    return version

def fits(have, at_least, below):
    return key(at_least) <= key(have) < key(below)

print("1.10.0 is newer than 1.9.4:", key("1.10.0") > key("1.9.4"))
for have in ["1.9.4", "1.10.0", "1.26.1", "2.0.0", "10.1.0"]:
    print(have, "fits >=1.9,<2:", fits(have, "1.9", "2"))`, check: R`
assert key("1.10.0") > key("1.9.4"), "split at the dots and make whole numbers"
assert [fits(v, "1.9", "2") for v in ["1.9.4", "1.10.0", "1.26.1", "2.0.0", "10.1.0", "1.8.9"]] == [True, True, True, False, False, False]`, hint: 'Split at the dots, turn each part into a whole number, and return a tuple. Python compares tuples from left to right: <code>tuple(int(x) for x in version.split("."))</code>', answer: R`def key(version):
    return tuple(int(x) for x in version.split("."))

def fits(have, at_least, below):
    return key(at_least) <= key(have) < key(below)

print("1.10.0 is newer than 1.9.4:", key("1.10.0") > key("1.9.4"))
for have in ["1.9.4", "1.10.0", "1.26.1", "2.0.0", "10.1.0"]:
    print(have, "fits >=1.9,<2:", fits(have, "1.9", "2"))`, done: 'As text, "1.1…" stands before "1.9". The same trap waits in sorted invoice numbers, week names and file names.' },
    { task: 'A guard for the data. Three copies of <code>weekly.csv</code> exist. The list of fingerprints says what the file must look like. Complete the check: which copies are still the original?', start: R`import hashlib

def fingerprint(data):
    return hashlib.sha256(data).hexdigest()

original = open("weekly.csv", "rb").read()
expected = fingerprint(original)                         # this line would stand in data/SOURCES.md

copies = {
    "from the server": original,
    "after a look in Excel": original.replace(b"\n", b"\r\n"),
    "from a colleague": original.replace(b"11001,2,1\n", b"11001,2,7\n"),
}

ok = []
for name, data in copies.items():
    same = 
    if same:
        ok.append(name)
    print(f"{name:24} {fingerprint(data)[:12]}  {'same' if same else 'DIFFERENT'}")

# Where is the difference?
a, b = original.decode().split("\n"), copies["from a colleague"].decode().split("\n")
print([(i + 1, x, y) for i, (x, y) in enumerate(zip(a, b)) if x != y])`, check: R`
assert ok == ["from the server"], "fingerprint(data) == expected"
assert copies["from a colleague"] != original`, hint: '<code>fingerprint(data) == expected</code>', answer: R`import hashlib

def fingerprint(data):
    return hashlib.sha256(data).hexdigest()

original = open("weekly.csv", "rb").read()
expected = fingerprint(original)                         # this line would stand in data/SOURCES.md

copies = {
    "from the server": original,
    "after a look in Excel": original.replace(b"\n", b"\r\n"),
    "from a colleague": original.replace(b"11001,2,1\n", b"11001,2,7\n"),
}

ok = []
for name, data in copies.items():
    same = fingerprint(data) == expected
    if same:
        ok.append(name)
    print(f"{name:24} {fingerprint(data)[:12]}  {'same' if same else 'DIFFERENT'}")

# Where is the difference?
a, b = original.decode().split("\n"), copies["from a colleague"].decode().split("\n")
print([(i + 1, x, y) for i, (x, y) in enumerate(zip(a, b)) if x != y])`, done: 'One changed number among 17,000 lines, and the fingerprint sees it. The Excel copy has the same numbers, but other line ends. The fingerprint does not know what is important. It says "look here", and you decide.' },
    { task: 'Test an ABC program with random inputs. <code>abc(sales)</code> takes a dictionary (product → sales) and returns a dictionary (product → class). Four programs are broken. Add the properties, so that your check accepts the good one and refuses the four others.', start: R`import random
from programs import good, broken

def check(abc):
    """True if abc has all properties for 300 random inputs."""
    rng = random.Random(1)
    for _ in range(300):
        n = rng.randint(1, 12)
        sales = {f"P{i}": rng.choice([0, 1, 5, 20, 100, 400]) + rng.randint(0, 3) for i in range(n)}
        if sum(sales.values()) == 0:
            continue
        before = dict(sales)
        result = abc(sales)

        if set(result) != set(before):                   # 1. every product has exactly one class
            return False
        # 2. an A never sells less than a B, a B never less than a C

        # 3. the A products together have at most 80% of the sales

        # 4. the input was not changed

    return True

print("good program accepted:", check(good))
for i, f in enumerate(broken):
    print(f"broken program {i + 1} refused:", not check(f))`, files: 1, check: R`
assert check(good), "Your check refuses the good program. Is a rule too strict? Equal sales may have different classes."
assert not check(broken[0]), "Program 1 is still accepted. Rule 1 finds it."
assert not check(broken[1]), "Program 2 is still accepted. It sorts by name: rule 2."
assert not check(broken[2]), "Program 3 is still accepted. Its A products are too many: rule 3."
assert not check(broken[3]), "Program 4 is still accepted. It changes the input: rule 4."`, hint: 'Rule 2: compare all pairs, <code>if result[p] &lt; result[q] and before[p] &lt; before[q]: return False</code> (the letters A, B, C can be compared). Rule 3: <code>sum(before[p] for p in result if result[p] == "A") &gt; 0.8 * sum(before.values()) + 1e-9</code>. Rule 4: <code>sales != before</code>.', answer: R`import random
from programs import good, broken

def check(abc):
    """True if abc has all properties for 300 random inputs."""
    rng = random.Random(1)
    for _ in range(300):
        n = rng.randint(1, 12)
        sales = {f"P{i}": rng.choice([0, 1, 5, 20, 100, 400]) + rng.randint(0, 3) for i in range(n)}
        if sum(sales.values()) == 0:
            continue
        before = dict(sales)
        result = abc(sales)

        if set(result) != set(before):                   # 1. every product has exactly one class
            return False
        # 2. an A never sells less than a B, a B never less than a C
        for p in result:
            for q in result:
                if result[p] < result[q] and before[p] < before[q]:
                    return False
        # 3. the A products together have at most 80% of the sales
        if sum(before[p] for p in result if result[p] == "A") > 0.8 * sum(before.values()) + 1e-9:
            return False
        # 4. the input was not changed
        if sales != before:
            return False
    return True

print("good program accepted:", check(good))
for i, f in enumerate(broken):
    print(f"broken program {i + 1} refused:", not check(f))`, done: 'You did not know a single right answer, and you still found four mistakes. Write the properties first, then the program.' },
    { task: 'The last look before the push. The function gets all files as a dictionary (name → content) and returns a list of problems. Complete the search for secrets.', start: R`import re

def problems(files):
    out = []
    for need in ["README.md", "requirements.txt", ".gitignore"]:
        if need not in files:
            out.append(f"{need} is missing")
    for name, text in files.items():
        if re.search(r"[A-Z]:\\|/Users/|/home/", text):
            out.append(f"{name}: a path that exists only on your computer")
        # a secret looks like:  password = "…"   api_key: '…'   TOKEN="…"   (at least 6 signs)

    return out

project = {
    "README.md": "# Which products deserve a planner's time?",
    "requirements.txt": "pandas==2.2.3",
    "src/load.py": 'df = pd.read_csv("C:\\Users\\Mai\\Desktop\\sales.csv")',
    "src/mail.py": 'PASSWORD = "sunflower-1984"\nsend(report)',
    "src/api.py": "api_key: 'k9f3-77a1-xx20'",
    "notes.md": "The password is in the safe. Ask Tuan for a token.",
}
for p in problems(project):
    print("-", p)`, check: R`
r = problems(project)
assert any("mail.py" in x and "secret" in x for x in r), "src/mail.py has a password in capital letters: use re.I"
assert any("api.py" in x and "secret" in x for x in r), "src/api.py has a key after a colon"
assert not any("notes.md" in x for x in r), "notes.md only speaks about a password. Look for a = or a : and a text in quotes"
assert any(".gitignore" in x for x in r) and len(r) == 4`, hint: R`<code>if re.search(r"(password|api_?key|token|secret)\s*[=:]\s*['\"][^'\"]{6,}['\"]", text, re.I): out.append(f"{name}: a secret")</code>`, answer: R`import re

def problems(files):
    out = []
    for need in ["README.md", "requirements.txt", ".gitignore"]:
        if need not in files:
            out.append(f"{need} is missing")
    for name, text in files.items():
        if re.search(r"[A-Z]:\\|/Users/|/home/", text):
            out.append(f"{name}: a path that exists only on your computer")
        # a secret looks like:  password = "…"   api_key: '…'   TOKEN="…"   (at least 6 signs)
        if re.search(r"(password|api_?key|token|secret)\s*[=:]\s*['\"][^'\"]{6,}['\"]", text, re.I):
            out.append(f"{name}: a secret")
    return out

project = {
    "README.md": "# Which products deserve a planner's time?",
    "requirements.txt": "pandas==2.2.3",
    "src/load.py": 'df = pd.read_csv("C:\\Users\\Mai\\Desktop\\sales.csv")',
    "src/mail.py": 'PASSWORD = "sunflower-1984"\nsend(report)',
    "src/api.py": "api_key: 'k9f3-77a1-xx20'",
    "notes.md": "The password is in the safe. Ask Tuan for a token.",
}
for p in problems(project):
    print("-", p)`, done: 'Four problems, and the harmless note was left alone. Programs like this one run before every commit in many companies. But no program knows which numbers belong to your employer. This is your job.' }],
  drills: [
    /* Part 1: 0-3 */
    { s: 'How many contents are stored?', make: r => { const f = r.int(10, 80), c = r.int(5, 30), k = r.int(1, 4); return { q: `A folder has ${f} files, all different. The first commit is followed by ${c} more commits. Each of them changes ${k} file${k > 1 ? 's' : ''} to a completely new content. How many file contents does Git store?`, num: f + c * k, tol: .01, hint: 'Same content, same ID, stored once.', steps: [`First commit: ${f}`, `$${f} + ${c} \\cdot ${k} = ${f + c * k}$`] }; } },
    { s: 'Short IDs', make: r => { const s = r.pick([5, 6, 7, 8]), n = r.pick(s < 7 ? [500, 1000, 2000] : [5000, 10000, 20000, 30000]), v = 100 * (1 - Math.exp(-n * n / (2 * 16 ** s))); return { q: `A project has ${plain(n)} commits. How likely do at least two of them have the same first ${s} signs? In percent, one decimal. Use $1 - e^{-n^2/(2N)}$.`, num: v, tol: .06, hint: `$N = 16^{${s}} = ${plain(16 ** s)}$`, steps: [`$n^2/(2N) = ${plain(n * n / (2 * 16 ** s), 5)}$`, `$1 - e^{-${plain(n * n / (2 * 16 ** s), 5)}} = ${plain(v, 1)}\\%$`] }; } },
    { s: 'What is in the photo?', make: r => { const a = r.int(2, 9), b = a + r.int(1, 5), c = b + r.int(1, 5), k = r.pick([0, 1, 2]), v = [b, c, a][k]; return { q: `The file contains only one number. You do this, step by step:<br>1. write ${a}, <code>git add</code>, <code>git commit</code><br>2. write ${b}, <code>git add</code><br>3. write ${c}<br>${['4. <code>git commit</code> (without a new add). Which number is in the second photo?', '4. <code>git add</code>, <code>git commit</code>. Which number is in the second photo?', 'Which number is in the last photo now?'][k]}`, num: v, tol: .01, hint: 'The photo shows what lies on the table, not what lies in the folder.', steps: [[`On the table lies ${b}. The ${c} is only in the folder.`, `The second add put ${c} on the table.`, `There was only one commit so far, with ${a}.`][k]] }; } },
    { s: 'One sign more', make: r => { const a = r.int(2, 6), b = a + r.int(1, 3); return { q: `An ID uses the 16 signs 0 to 9 and a to f. How many times more IDs are possible with ${b} signs than with ${a} signs?`, num: 16 ** (b - a), tol: .01, hint: 'Each further sign multiplies by 16.', steps: [`$16^{${b}}/16^{${a}} = 16^{${b - a}} = ${plain(16 ** (b - a))}$`] }; } },
    /* Part 2: 4-8 */
    { s: 'Lines that stay', make: r => { const O = Array.from({ length: 6 }, (_, i) => 'ABCDEF'[i]), N = O.filter(() => r.int(1, 10) > 3); for (let i = 0; i < 2; i++) N.splice(r.int(0, N.length), 0, 'XY'[i]); if (r.int(0, 1) && N.length > 3) { const i = r.int(0, N.length - 2);[N[i], N[i + 1]] = [N[i + 1], N[i]]; } const l = lcs(O, N).length; return { q: `Each letter is a line. Old: <b>${O.join(' ')}</b>. New: <b>${N.join(' ')}</b>. How many lines does the longest common list have (same order)?`, num: l, tol: .01, hint: 'The letters may have gaps between them, but the order must be the same.', steps: [`One longest list: ${lcs(O, N).map(p => O[p[0]]).join(' ') || 'empty'}`, `Length ${l}`] }; } },
    { s: 'Plus and minus', make: r => { const o = r.int(40, 300), l = r.int(20, o - 5), n = l + r.int(3, 60); return { q: `The old file has ${o} lines, the new one has ${n}. The longest common list has ${l} lines. How many lines with a plus <b>and</b> with a minus does <code>git diff</code> show together?`, num: o - l + n - l, tol: .01, hint: 'Old lines that did not stay get a minus. New lines that were not there get a plus.', steps: [`Minus: $${o} - ${l} = ${o - l}$, plus: $${n} - ${l} = ${n - l}$`, `Together ${o + n - 2 * l}`] }; } },
    { s: 'How many tests?', make: r => { const n = r.int(20, 5000); return { q: `One of ${plain(n)} commits broke the report. How many tests does the search by halves need at most?`, num: Math.ceil(Math.log2(n)), tol: .01, hint: 'Which power of 2 is just large enough?', steps: [`$2^{${Math.ceil(Math.log2(n)) - 1}} = ${2 ** (Math.ceil(Math.log2(n)) - 1)} < ${n} \\le ${2 ** Math.ceil(Math.log2(n))}$`, `${Math.ceil(Math.log2(n))} tests`] }; } },
    { s: 'Where are we now?', make: r => { const v = [r.int(10, 30), r.int(31, 50), r.int(51, 70)], k = r.pick([0, 1]); return { q: `Three commits set the number LIMIT to ${v[0]}, then to ${v[1]}, then to ${v[2]}. After that you write ${v[2] + 9} into the file, but you do not add it. ${k ? 'Then <code>git restore</code> for this file, and <code>git revert</code> of the <b>last</b> commit.' : 'Then <code>git restore</code> for this file.'} What is LIMIT now?`, num: k ? v[1] : v[2], tol: .01, hint: k ? 'First the typing disappears. Then the last commit is turned around.' : 'The file comes back as it was in the last add or commit.', steps: [`After the restore: ${v[2]}`, k ? `The revert brings back ${v[1]}, as a fourth commit` : 'No commit was changed'] }; } },
    { s: 'Hours saved', make: r => { const n = r.pick([64, 128, 256, 512, 1024]), m = r.int(2, 9); return { q: `One test takes ${m} minutes. ${n} commits could be guilty. How many minutes do you save if you search by halves and not one by one? (Count the worst case for both: all ${n} commits one by one.)`, num: (n - Math.log2(n)) * m, tol: .01, hint: `$\\log_2 ${n} = ${Math.log2(n)}$`, steps: [`$${n} \\cdot ${m} = ${n * m}$ against $${Math.log2(n)} \\cdot ${m} = ${Math.log2(n) * m}$`, `Saved: ${(n - Math.log2(n)) * m} minutes`] }; } },
    /* Part 3: 9-13 */
    { s: 'Merge by hand', make: r => { const L = 5, B = Array.from({ length: L }, () => r.int(1, 9)), A = B.map(v => r.int(1, 10) <= 4 ? v + 10 : v), C = B.map((v, i) => r.int(1, 10) <= 4 ? (r.int(0, 2) ? v + 20 : A[i] === v ? v + 20 : A[i]) : v), bad = B.filter((v, i) => A[i] !== v && C[i] !== v && A[i] !== C[i]).length; return { q: `Five settings. Base: ${B.join(', ')}. Mine: ${A.join(', ')}. Theirs: ${C.join(', ')}. The settings stand far from each other in the file. How many conflicts are there?`, num: bad, tol: .01, hint: 'A conflict needs three different values.', steps: [`Position by position: ${B.map((v, i) => A[i] === C[i] ? 'same' : A[i] === v ? 'theirs' : C[i] === v ? 'mine' : 'conflict').join(', ')}`, `${bad} conflict${bad === 1 ? '' : 's'}`] }; } },
    { s: 'The merged result', make: r => { const L = 4, B = Array.from({ length: L }, () => r.int(1, 9)), who = B.map(() => r.int(0, 2)), A = B.map((v, i) => who[i] === 1 ? v + r.int(10, 19) : v), C = B.map((v, i) => who[i] === 2 ? v + r.int(20, 29) : v), M = B.map((v, i) => A[i] !== v ? A[i] : C[i]); return { q: `Four numbers. Base: ${B.join(', ')}. Mine: ${A.join(', ')}. Theirs: ${C.join(', ')}. Merge them. What is the <b>sum</b> of the four numbers in the result?`, num: sum(M), tol: .01, hint: 'At each place, take the one that moved away from the base.', steps: [`Result: ${M.join(', ')}`, `Sum: ${sum(M)}`] }; } },
    { s: 'Risk of a conflict', make: r => { const L = r.pick([200, 300, 400, 500, 800]), k = r.int(3, 25), v = 100 * (1 - (1 - k / L) ** k); return { q: `A file has ${L} lines. Two people each change ${k} lines at random places. How likely do they touch the same line? Use $1 - (1 - k/L)^k$. In percent, one decimal.`, num: v, tol: .06, hint: `$1 - ${k}/${L} = ${plain(1 - k / L, 4)}$`, steps: [`$1 - ${plain(1 - k / L, 4)}^{${k}} = ${plain(v, 1)}\\%$`] }; } },
    { s: 'Pairs in a team', make: r => { const n = r.int(3, 15), a = n * (n - 1) / 2; return { q: `${n} people work on the same file, each on a branch of their own. How many pairs of people could have a conflict?`, num: a, tol: .01, hint: 'T4: each pair once.', steps: [`$${n} \\cdot ${n - 1}/2 = ${a}$`] }; } },
    { s: 'Half as long, how much safer?', make: r => { const L = r.pick([400, 500, 800, 1000]), k = r.pick([10, 12, 16, 20]), a = 1 - Math.exp(-k * k / L), b = 1 - Math.exp(-k * k / 4 / L); return { q: `With ${k} changed lines each in a file of ${L} lines, the risk is $1 - e^{-k^2/L}$. By which factor does it fall if both merge after half of the lines? One decimal.`, num: a / b, tol: .06, hint: `Calculate the risk for ${k} and for ${k / 2}.`, steps: [`${plain(100 * a, 2)}% and ${plain(100 * b, 2)}%`, `Factor ${plain(a / b, 1)}. For small risks it is near 4.`] }; } },
    /* Part 4: 14-18 */
    { s: 'All orders', make: r => { const n = r.int(3, 8); return { q: `A notebook has ${n} cells. In how many orders can you run each cell once?`, num: fact(n), tol: .01, hint: `$${n}!$`, steps: [`$${n}! = ${plain(fact(n))}$`] }; } },
    { s: 'What does the notebook say?', make: r => { const a = r.int(3, 20), b = r.int(2, 6), c = r.int(1, 9), O = [r.pick(['1 2 3', '1 3 2', '1 2 2 3', '1 2 3 2', '1 3 2 3', '1 2 1 3'])][0].split(' ').map(Number); let x = 0, y = 0; for (const i of O) { if (i === 1) x = a; if (i === 2) x = x * b; if (i === 3) y = x + c; } return { q: `Three cells:${code(`1:  x = ${a}\n2:  x = x * ${b}\n3:  y = x + ${c}`)}You run them in the order ${O.join(', ')}. What is <code>y</code> at the end?`, num: y, tol: .01, hint: 'Follow x step by step. y changes only in cell 3.', steps: (() => { let x = 0, y = 0; return [O.map(i => { if (i === 1) x = a; if (i === 2) x *= b; if (i === 3) y = x + c; return i === 3 ? `cell 3: y = ${y}` : `cell ${i}: x = ${x}`; }).join(', '), `y = ${y}`]; })() }; } },
    { s: 'Dice from a rule', make: r => { const m = r.pick([16, 32]), a = r.pick([5, 9, 13]), c = r.pick([3, 5, 7, 11]), s = r.int(0, m - 1), x1 = (a * s + c) % m, x2 = (a * x1 + c) % m; return { q: `$x_{n+1} = (${a}x_n + ${c}) \\bmod ${m}$, and the seed is $x_0 = ${s}$. What is $x_2$?`, num: x2, tol: .01, hint: 'mod means: the rest after the division.', steps: [`$x_1 = ${a * s + c} \\bmod ${m} = ${x1}$`, `$x_2 = ${a * x1 + c} \\bmod ${m} = ${x2}$`] }; } },
    { s: 'The spread of the seeds', make: r => { const v = Array.from({ length: 5 }, () => 90 + r.int(0, 60) / 10), m = mean(v); return { q: `A simulation gives with five seeds the service levels ${v.map(x => plain(x, 1)).join(', ')} percent. What is the difference between the best one and the mean? Two decimals.`, num: Math.max(...v) - m, tol: .006, hint: 'So much too good is a report that shows only the best seed.', steps: [`Mean: ${plain(m, 2)}`, `$${plain(Math.max(...v), 1)} - ${plain(m, 2)} = ${plain(Math.max(...v) - m, 2)}$`] }; } },
    { s: 'Repeatable notebooks', make: r => { const n = r.int(5, 90) * 1000, a = r.int(18, 35), b = r.int(3, 9); return { q: `Somebody tests ${plain(n)} notebooks. ${a}% run without an error, and ${b}% of <b>all</b> give the same results. How many run, but give other results?`, num: n * (a - b) / 100, tol: .01, hint: 'Those with the same results are a part of those that run.', steps: [`$${a}\\% - ${b}\\% = ${a - b}\\%$`, `$${n} \\cdot ${(a - b) / 100} = ${plain(n * (a - b) / 100)}$`] }; } },
    /* Part 5: 19-22 */
    { s: 'Which versions fit?', make: r => { const lo = [1, r.int(2, 9)], V = Array.from({ length: 7 }, () => [r.pick([0, 1, 1, 1, 2]), r.int(0, 14), r.int(0, 5)]), ok = v => (v[0] > lo[0] || v[0] === lo[0] && v[1] >= lo[1]) && v[0] < 2; return { q: `The file says <code>tool>=${lo.join('.')},&lt;2</code>. Which of these fit: ${V.map(v => v.join('.')).join(', ')}? Give the number of them.`, num: V.filter(ok).length, tol: .01, hint: 'Compare number by number: 1.10 is newer than 1.9.', steps: [`Fit: ${V.filter(ok).map(v => v.join('.')).join(', ') || 'none'}`, `Number: ${V.filter(ok).length}`] }; } },
    { s: 'A year without upgrades?', make: r => { const d = r.int(5, 40), p = r.pick([1, 2, 3, 5]), v = 100 * (1 - p / 100) ** d; return { q: `A program uses ${d} packages. In a year, each of them changes in a way that breaks your code with a probability of ${p}%, independently. How likely does the program still run after a year if you always install the newest versions? In percent, one decimal.`, num: v, tol: .06, hint: 'All of them must stay harmless.', steps: [`$${plain(1 - p / 100, 2)}^{${d}} = ${plain(v, 1)}\\%$`] }; } },
    { s: 'Dangerous upgrades', make: r => { const V = Array.from({ length: 6 }, () => { const a = r.int(0, 4), b = r.int(0, 12), c = r.int(0, 8), k = r.int(0, 2); return [[a, b, c], k === 0 ? [a + 1, 0, 0] : k === 1 ? [a, b + 1, 0] : [a, b, c + 1]]; }), n = V.filter(([x, y]) => x[0] !== y[0]).length; return { q: `Upgrades: ${V.map(([x, y]) => `${x.join('.')} → ${y.join('.')}`).join(', ')}. In how many of them must you expect that something old is gone?`, num: n, tol: .01, hint: 'Look at the first number.', steps: [`The first number changes ${n} time${n === 1 ? '' : 's'}`] }; } },
    { s: 'How large does the repository get?', make: r => { const s = r.int(5, 60), w = r.pick([26, 52, 104]), k = r.int(1, 5) * 10; return { q: `Somebody puts a data file of ${s} MB into Git. It is replaced by a new one every week for ${w} weeks (${w + 1} versions). Git makes each version ${k}% smaller, but keeps all of them. How many MB does this file need in the end? One decimal.`, num: s * (w + 1) * (1 - k / 100), tol: .06, hint: 'All versions stay for ever.', steps: [`$${w + 1} \\cdot ${s} = ${(w + 1) * s}$ MB`, `$${(w + 1) * s} \\cdot ${plain(1 - k / 100, 1)} = ${plain(s * (w + 1) * (1 - k / 100), 1)}$ MB`] }; } },
    /* Part 6: 23-27 */
    { s: 'Will random inputs find it?', make: r => { const p = r.pick([.5, 1, 2, 5]), n = r.pick([20, 50, 100, 200, 300]), v = 100 * (1 - (1 - p / 100) ** n); return { q: `A mistake appears in ${p}% of all inputs. How likely do ${n} random inputs find it? In percent, one decimal.`, num: v, tol: .06, hint: '1 minus the chance that all of them miss it.', steps: [`$1 - ${plain(1 - p / 100, 3)}^{${n}} = ${plain(v, 1)}\\%$`] }; } },
    { s: 'How many inputs?', make: r => { const p = r.pick([.5, 1, 2, 4, 5, 10]), c = r.pick([90, 95, 99]), n = Math.ceil(Math.log(1 - c / 100) / Math.log(1 - p / 100) - 1e-9); return { q: `A mistake appears in ${p}% of all inputs. How many random inputs do you need to find it with a probability of at least ${c}%?`, num: n, tol: .01, hint: `$(1 - p)^n \\le ${plain(1 - c / 100, 2)}$. Take the logarithm, and round up.`, steps: [`$n \\ge \\ln ${plain(1 - c / 100, 2)} / \\ln ${plain(1 - p / 100, 3)} = ${plain(Math.log(1 - c / 100) / Math.log(1 - p / 100), 2)}$`, `${n} inputs`] }; } },
    { s: 'Nothing found', make: r => { const n = r.pick([50, 100, 150, 200, 300, 500, 600, 1000]); return { q: `${n} random inputs, and no mistake was found. With the rule of three: below how many percent is the mistake rate probably? One decimal.`, num: 300 / n, tol: .06, hint: '$3/n$', steps: [`$3/${n} = ${plain(300 / n, 1)}\\%$`] }; } },
    { s: 'Edges and combinations', make: r => { const a = r.int(2, 5), b = r.int(2, 5), c = r.int(2, 4); return { q: `A function has three inputs. You want to test ${a} special values of the first, ${b} of the second and ${c} of the third, in all combinations. How many tests are these?`, num: a * b * c, tol: .01, hint: 'Multiply (T4).', steps: [`$${a} \\cdot ${b} \\cdot ${c} = ${a * b * c}$`] }; } },
    { s: 'How good are the tests?', make: r => { const n = r.int(15, 60), k = r.int(5, n - 2); return { q: `To check your tests, a program makes ${n} broken copies of your code (it changes a + into a −, a < into a <=, and so on). Your tests refuse ${k} of them. How many percent slip through? One decimal.`, num: 100 * (n - k) / n, tol: .06, hint: 'Those that were not refused.', steps: [`$(${n} - ${k})/${n} = ${plain(100 * (n - k) / n, 1)}\\%$`] }; } },
    /* Part 7: 28-31 */
    { s: 'When does a script pay?', make: r => { const h = r.int(4, 20), a = r.int(25, 60), b = r.int(1, 8); return { q: `Making the report by hand takes ${a} minutes each week. A script takes ${h} hours to write, and then ${b} minute${b > 1 ? 's' : ''} each week. After how many weeks has it paid? One decimal.`, num: h * 60 / (a - b), tol: .06, hint: 'Minutes to write, divided by the minutes saved per week.', steps: [`$${h} \\cdot 60 = ${h * 60}$ minutes`, `$${h * 60}/${a - b} = ${plain(h * 60 / (a - b), 1)}$ weeks`] }; } },
    { s: 'The key on the internet', make: r => { const n = r.int(4, 40) * 100, p = r.int(2, 9), m = r.int(5, 60), v = Math.floor(m * 60 / p); return { q: `A stolen key can send one paid request every ${p} seconds. Each one costs ${plain(n / 1e5, 3)} dollars. You notice it after ${m} minutes. What did it cost? Two decimals.`, num: v * n / 1e5, tol: .02, hint: 'How many requests fit into this time?', steps: [`$${m * 60}/${p}$, so ${v} requests`, `$${v} \\cdot ${plain(n / 1e5, 3)} = ${plain(v * n / 1e5, 2)}$`] }; } },
    { s: 'New on the team', make: r => { const n = r.int(3, 12), a = r.int(3, 10), b = r.int(1, 2), w = r.int(3, 9); return { q: `Without a README, a new colleague needs ${a} hours until your project runs. With it, ${b} hour${b > 1 ? 's' : ''}. Writing it took ${w} hours. ${n} people use the project in two years. How many hours are saved in total?`, num: n * (a - b) - w, tol: .01, hint: 'Saved hours of all, minus your own.', steps: [`$${n} \\cdot (${a} - ${b}) - ${w} = ${n * (a - b) - w}$`] }; } },
    { s: 'The chain of repeatability', make: r => { const p = [r.pick([90, 95, 80]), r.pick([85, 90, 95]), r.pick([70, 80, 90])], v = p.reduce((a, b) => a * b / 100); return { q: `A result can be repeated only if the data (${p[0]}%), the versions (${p[1]}%) and the code (${p[2]}%) are all still there after five years. With these independent probabilities, how likely is it? In percent, one decimal.`, num: v, tol: .06, hint: 'All three together.', steps: [`$${p.map(x => plain(x / 100, 2)).join(' \\cdot ')} = ${plain(v, 1)}\\%$`] }; } }],
  quiz: [
    { q: 'What does a commit contain?', opts: [['The state of all files, a message, and a link to the commit before', 'It is a photo of the whole folder, with its place in the history.'], ['Only the changed lines', 'Git shows you changes, but it stores states.'], ['A copy of your computer', 'Only the files that you added.']] },
    { q: 'You edited a file after <code>git add</code>, and now you commit. What is in the commit?', opts: [['The state at the moment of the add', 'The table is between the folder and the photo.'], ['The newest state', 'For this, you must add again.'], ['Nothing', 'The older state was on the table.']] },
    { q: 'Old: P Q R S T. New: P R T U. How many lines does the diff show with a minus?', num: 2, tol: .01, hint: 'P, R and T stay.', why: 'Q and S. And one plus for U.' },
    { q: 'A mistake is somewhere in 2,000 commits. How many tests at most?', num: 11, tol: .01, hint: '$2^{11} = 2048$', why: 'Each test halves the rest.' },
    { q: 'Why does a merge need the common base?', opts: [['To see which side changed something', 'With two versions alone, you see only that they are different.'], ['To save space', 'No, it is needed for the decision.'], ['To choose the newer file', 'The time plays no role.']] },
    { q: 'Mine and theirs changed <b>different</b> lines. Git merges without a question. What do you still do?', opts: [['Run the tests', 'Git understands lines, not meaning. The result can still be nonsense.'], ['Nothing', 'Most times it goes well. The other times are expensive.'], ['Merge a second time', 'It changes nothing.']] },
    { q: 'A notebook has 6 cells. How many orders are there?', num: 720, tol: .01, hint: '$6!$', why: 'And most readers believe in the one from top to bottom.' },
    { q: 'Your simulation uses a random generator without a seed. What is the problem?', opts: [['Nobody can get your numbers again, not even you', 'With a seed, the same dice fall again.'], ['The numbers are not random enough', 'They are as good as before.'], ['It is slower', 'The seed has nothing to do with the speed.']] },
    { q: 'Which line in requirements.txt gives the same version in two years?', opts: [['pandas==2.2.3', 'Exactly this one.'], ['pandas>=2.2', 'This will be a newer one.'], ['pandas', 'This will be the newest one, whatever it is.']] },
    { q: 'A mistake sits in 1% of the inputs. How likely do 100 random inputs find it? In percent, whole number.', num: 63, tol: .6, hint: '$1 - 0.99^{100}$', why: '63.4%. Three hundred would give 95%.' },
    { q: 'What is a property test?', opts: [['A rule that every correct answer must keep, tried on many random inputs', 'You do not need to know the answers.'], ['A test with one example that was calculated by hand', 'Also useful, but it covers one case.'], ['A test of the computer', 'It tests your program.']] },
    { q: 'You find an error in the raw data. Where do you correct it?', opts: [['In the code that reads the data', 'The raw file stays as it came, and the correction can be seen.'], ['In the raw file', 'Then the next download brings the error back, and nobody knows why.'], ['In the final report', 'Every week again?']] },
    { q: 'A key was in a commit, and you deleted the file in the next commit. Is it safe now?', opts: [['No. The old commit still contains it. Make a new key', 'A history that forgets nothing also remembers mistakes.'], ['Yes, the file is gone', 'Only from the newest photo.'], ['Yes, if the repository is small', 'The search programs find small ones too.']] }],
  handoff: ['s14', 'Your code has tests now. A factory has the same question for its products: a machine makes 2,000 desk legs a day. Is it still running well, or has something changed since this morning? S14 brings you to the machine, with limits that wake you up at the right moment, and with the software that plans and controls a factory.'],
  figs: {
    git1(b) { gitBox(b, { title: 'Your first photos', lead: 'A real Git in small. Follow the list, or play. Nothing can break.', files: { 'report.py': REPORT, 'sales.csv': SALES }, chips: ['git init', 'git status', 'git add .', 'git commit -m "…"', 'git diff', 'git log'], missions: [
      ['Make the folder a repository: <code>git init</code>', g => g.on],
      ['Look around: <code>git status</code>', g => g.last === 'git status'],
      ['Put both files on the table: <code>git add .</code>', g => g.index['report.py'] && g.index['sales.csv']],
      ['Take the photo: <code>git commit -m "Add the order report"</code>', g => !!g.tip],
      ['Below, change <code>SAFETY = 1.65</code> to <code>2.05</code>, and save the file', g => has(g, 'report.py', /SAFETY = 2\.05/)],
      ['See what is different: <code>git diff</code>', g => g.last === 'git diff' || g.commits.size > 1],
      ['Add it, and make a second commit with a good message', g => g.commits.size > 1 && has(g, 'report.py', /SAFETY = 2\.05/, g.tip)]] }); },
    git2(b) { gitBox(b, { title: 'Who changed the numbers?', lead: 'Last week the pens needed 101 pieces, today it is more. One of these commits changed the formula.', files: { 'sales.csv': SALES }, setup: [HISTORY], chips: ['git log', 'git show ID', 'git revert ID', 'git restore FILE', 'git status'], missions: [
      ['Read the history: <code>git log</code>', g => g.last === 'git log'],
      ['Look into the commits with <code>git show</code> and the ID. A square root has disappeared', g => g.last === 'git show'],
      ['Take back <b>only</b> this commit: <code>git revert</code> and its ID', g => has(g, 'report.py', /\*\* 0\.5/, g.tip) && has(g, 'report.py', /upper\(\)/, g.tip)],
      ['Now ruin the file on purpose: delete some lines below, and save', g => g.status().changed.length > 0],
      ['Bring it back: <code>git restore report.py</code>', g => g.last === 'git restore' && !g.status().changed.length]] }); },
    hunt(b) { figure(b, 'Find the bad commit', '64 commits, from old to new. Click one to test it. How many tests do you need?'); const n = 64, host = el('<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(2.1rem,1fr));gap:.3rem"></div>'), say = el('<p class="say" role="status"></p>'); let bad, T, auto; const lo = () => Math.max(0, ...Object.keys(T).map(Number).filter(i => i < bad)), hi = () => Math.min(n, ...Object.keys(T).map(Number).filter(i => i >= bad)), end = () => hi() - lo() === 1 && T[hi()], go = () => { const L = lo(), H = hi(), k = Object.keys(T).length; host.innerHTML = Array.from({ length: n }, (_, j) => { const i = j + 1, t = T[i], out = i <= L || i > H; return `<button type="button" data-i="${i}" aria-label="Commit ${i}${t ? i < bad ? ', good' : ', bad' : ''}" style="padding:.35rem 0;min-height:0;font-size:.8rem;border-radius:7px;${t ? `background:var(--${i < bad ? 'teal' : 'hot'});color:var(--bg)` : `opacity:${out ? .32 : 1}`}">${i}</button>`; }).join(''); say.innerHTML = end() ? `Found: commit <b>${bad}</b>, with ${k} tests. ${k <= 6 ? 'Six halvings are enough for 64.' : 'With halves, six or seven are enough.'}` : k ? `${k} test${k > 1 ? 's' : ''}. The guilty one is between ${L + 1} and ${H}: ${H - L} left.` : 'Commit 64 is bad, and before commit 1 all was good.'; }, test = i => { if (!T[i]) { T[i] = 1; go(); } }, reset = () => { bad = 1 + Math.floor(Math.random() * n); T = {}; go(); }; host.onclick = e => { const x = e.target.closest('button'); if (x && !end()) test(+x.dataset.i); }; const row = el('<div class="row"></div>'); for (const [t, f] of [['Test the middle', () => { if (!end()) test(Math.floor((lo() + hi()) / 2) || 1); }], ['New search', reset]]) { const x = el(`<button type="button">${t}</button>`); x.onclick = f; row.append(x); } b.append(host, say, row); reset(); },
    git3(b) { const mate = g => { if (g.head !== 'main') return 'Tuan works on main. Switch to main first.'; if (g.status().changed.length || g.merging) return 'Save your own work first.'; if (/SAFETY = 1\.28/.test(g.files['report.py'])) return 'Tuan has already done this.'; g.files['report.py'] = g.files['report.py'].replace(/SAFETY = [\d.]+/, 'SAFETY = 1.28'); g.index = { ...g.files }; g.save('Lower the safety factor, stock is too high', [g.tip], 'Tuan <tuan@example.com>'); return 'Tuan made a commit on main: SAFETY = 1.28.'; };
      gitBox(b, { title: 'Two people, one line', lead: 'You try a higher safety factor. In the meantime, Tuan lowers it.', files: { 'report.py': REPORT, 'sales.csv': SALES }, setup: [START], chips: ['git switch -c NAME', 'git commit -am "…"', 'git switch main', 'git merge NAME', 'git add .', 'git log'], extra: [['Tuan changes main', mate]], missions: [
        ['Begin a branch: <code>git switch -c more-safety</code>', g => g.head !== 'main'],
        ['Change <code>SAFETY</code> to <code>2.05</code> and commit it there. (<code>-am</code> adds all known files at once)', g => Object.keys(g.branches).some(k => k !== 'main' && has(g, 'report.py', /SAFETY = 2\.05/, g.branches[k]))],
        ['Go back: <code>git switch main</code>, and look at the file. The old value is there', g => g.head === 'main'],
        ['Click "Tuan changes main"', g => [...g.commits.values()].some(c => c.who === 'Tuan')],
        ['Bring your branch in: <code>git merge more-safety</code>. A conflict!', g => !!g.merging],
        ['Below: decide for one value, delete the three lines with the marks, and save', g => !!g.merging && !/^(<{7}|={7}|>{7})/m.test(g.files['report.py'])],
        ['<code>git add .</code> and <code>git commit -m "Merge the safety factors"</code>', g => [...g.commits.values()].some(c => c.parents.length === 2)]] }); },
    clash(b) { figure(b, 'How likely is a conflict?', 'Two people change k lines each, at random places of the same file.'); let k = 10, L = 400; const say = el('<p class="say" role="status"></p>'), d = plot(b, 280, w => { const f = frame(w, 280, [0, 60, [0, 10, 20, 30, 40, 50, 60], 'changed lines k of each person'], [0, 1, [0, .25, .5, .75, 1], 'risk', v => fmt(v * 100) + '%'], 46); return f.grid + `<path d="${line(Array.from({ length: 61 }, (_, i) => [f.X(i), f.Y(clash(L, i))]))}" fill="none" stroke="var(--teal)" stroke-width="3"/><path d="M${f.X(k)} ${f.Y(0)}V${f.Y(clash(L, k))}H${f.X(0)}" fill="none" stroke="var(--hot)" stroke-dasharray="5 4"/><circle cx="${f.X(k)}" cy="${f.Y(clash(L, k))}" r="7" fill="var(--hot)"/>`; }, 'Risk of a conflict against the number of changed lines', true), go = () => { d(); say.innerHTML = `${k} line${k > 1 ? 's' : ''} each in a file of ${L}: <b>${fmt(clash(L, k) * 100, clash(L, k) < .1 ? 1 : 0)}%</b>. With half of the lines it would be ${fmt(clash(L, Math.round(k / 2)) * 100, 1)}%.`; }; b.append(say); controls(b, range('Changed lines k', { min: 2, max: 60, step: 2, value: k }, v => { k = v; go(); }), range('Lines in the file', { min: 100, max: 1500, step: 50, value: L }, v => { L = v; go(); })); go(); },
    cells(b) { figure(b, 'A notebook with four cells', 'The plan for next year is 10% more than 180, so 198. Click the numbers in any order.'); let M, n, N, out; const host = el('<div></div>'), say = el('<p class="say" role="status"></p>'), show = () => { host.innerHTML = CELLS.map((c, i) => `<div style="display:grid;grid-template-columns:auto 3.4rem 1fr;gap:.6rem;align-items:center;margin:.4rem 0"><button type="button" class="gcell" data-i="${i}" aria-label="Run cell ${i + 1}">${i + 1} ▸</button><span style="color:var(--soft);font-family:'JetBrains Mono',monospace;font-size:.85rem">[${N[i] || ' '}]</span><pre style="margin:0;padding:.6rem .8rem;border-radius:9px;background:var(--mist);overflow-x:auto;font-size:.85rem">${esc(c)}${i === 3 && out !== null ? `\n<b style="color:var(--${out === '198' ? 'teal' : 'hot'})">${esc(out)}</b>` : ''}</pre></div>`).join('') + `<p style="font-size:.95rem">In the memory: ${Object.keys(M).length ? Object.entries(M).map(([k, v]) => `<code>${k} = ${Array.isArray(v) ? '[' + v.map(x => fmt(x, 1)).join(', ') + ']' : fmt(v, 1)}</code>`).join(' &nbsp; ') : 'nothing'}</p>`; }, go = i => { const E = v => { out = null; say.innerHTML = `<b>NameError:</b> name '${v}' is not defined. An error is the friendly case.`; }; n++; N[i] = n; say.textContent = `Cell ${i + 1} has run.`; if (i === 0) M.sales = [40, 52, 38, 50]; if (i === 1) M.sales ? M.sales = M.sales.map(x => x * 1.1) : E('sales'); if (i === 2) M.sales ? M.total = sum(M.sales) : E('sales'); if (i === 3) { if (!('total' in M)) E('total'); else { out = String(Math.round(M.total)); say.innerHTML = out === '198' ? 'The right number: <b>198</b>.' : `<b>${out}</b>, and no error. The four cells on the page do not produce this number.`; } } show(); }, reset = () => { M = {}; n = 0; N = []; out = null; say.textContent = 'The memory is empty.'; show(); }; host.onclick = e => { const x = e.target.closest('button'); if (x) go(+x.dataset.i); }; const row = el('<div class="row"></div>'); for (const [t, f] of [['Restart and run all', () => { reset();[0, 1, 2, 3].forEach(go); }], ['Click cell 2 twice', () => { reset();[0, 1, 1, 2, 3].forEach(go); }], ['Empty the memory', reset]]) { const x = el(`<button type="button">${t}</button>`); x.onclick = f; row.append(x); } b.append(host, say, row); reset(); }
  } };
}
