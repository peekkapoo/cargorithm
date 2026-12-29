/* D5: SQL, part 2. The same real export orders as D3 (source `ret`), in SQLite inside the page. The freight list with dates, the late rows and the times of the tasks are invented.
   The constants NLW, WEEKSON and MERGE were calculated with the same database. */
{ const R = String.raw, { sum, mean } = Stat,
  small = (cols, rows) => `<div class="scroll mini-t"><table class="grid"><thead><tr>${cols.map((c, i) => `<th${typeof rows[0]?.[i] === 'number' ? ' class="n"' : ''}>${c}</th>`).join('')}</tr></thead><tbody>${rows.map(x => `<tr>${x.map(v => `<td${typeof v === 'number' ? ' class="n"' : ''}>${v === null ? '<i class="null">NULL</i>' : v}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,
  code = s => `<pre class="show">${s.trim().replace(/&/g, '&amp;').replace(/</g, '&lt;')}</pre>`,
  tab = (h, rows) => `<div class="scroll"><table><thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,
  plain = (x, d = 0) => fmt(x, d).replace(/,/g, '').replace('−', '-'), day = n => new Date(Date.UTC(2011, 9, n)).toISOString().slice(0, 10), wk = i => new Date(Date.UTC(2010, 10, 29 + 7 * i)).toISOString().slice(0, 10),
  /* Sales of the Netherlands in 54 weeks (null: no order), and the weeks with orders of three countries */
  NLW = [193, null, null, 8592, null, null, 10389, 16088, null, 314, 1261, null, 21491, null, 445, 118, 1799, 20055, 2284, null, null, 692, null, 17303, 1027, 10373, 6326, 497, 5683, 792, 14028, null, null, 26, null, null, 32475, -206, 7853, -466, 2133, 8281, 16523, null, 1105, null, 29608, 9995, 4487, 9823, 539, 10888, 119, 11728],
  WEEKSON = { Netherlands: '100100110110101111100101111111100100111111101011111111', Spain: '111001111111011111011110011111011111011110111111111111', Belgium: '101101111111111110111111111111111011111110111111111111' },
  /* Shipments and freight if the orders of a customer are joined when at most d days lie between them */
  MERGE = [[1671, 19681], [1573, 18778], [1527, 18361], [1486, 17889], [1460, 17577], [1437, 17301], [1406, 17004], [1383, 16808], [1361, 16608], [1340, 16410], [1323, 16250], [1309, 16077], [1287, 15846], [1260, 15612], [1239, 15372]], FREIGHT0 = 21935, CUST = [5, 5, 19, 34, 47, 60, 76, 84, 84, 97],
  LATE = [.80, .12, .05, .02, .01],
  VALUE = `WITH v AS (
  SELECT o.invoice, o.day, o.time, o.country, o.customer,
         sum(l.quantity * l.price) AS value
  FROM orders AS o
  JOIN lines AS l ON l.invoice = o.invoice
  GROUP BY o.invoice
)`,
  LIST = `CREATE TABLE freight_list (zone INTEGER, valid_from TEXT, freight REAL);
INSERT INTO freight_list VALUES
  (1, '2010-01-01', 8), (1, '2011-04-01', 9), (1, '2011-10-01', 10),
  (2, '2010-01-01', 14), (2, '2011-06-01', 16),
  (3, '2010-01-01', 25), (3, '2011-07-01', 28),
  (4, '2010-01-01', 45), (4, '2011-07-01', 52);`,
  /* small tables for the exercises: [invoice, country, day, value] */
  mini = (r, n, c = ['Spain', 'Italy']) => { let d = 1; return Array.from({ length: n }, (_, i) => [101 + i, r.pick(c), (d += r.int(1, 2), day(d)), r.int(2, 30) * 10]); }, H = ['invoice', 'country', 'day', 'value'];
Lessons.d5 = { code: 'D5', title: 'SQL, part 2', cpim: null, lead: 'In D3 you asked a database questions. Now the questions become harder: How much of the total is this? What was the price on that day? Which customer has become quiet? And the answer must come every Monday, without you. In this lesson you learn to look at the rows around a row, to see rows that are missing, and to build a load that you can start twice without breaking anything.', strands: ['data'],
  days: [['Look around, keep your row', ['keep', 'part', 'late1', 'rank', 'drill1'], 65, 'You will put a detail and its total in one line, and find the best customers of every country in one query.'],
    ['Running totals', ['running', 'ties', 'frame', 'abc', 'drill2'], 65, 'You will add up over time, avoid the trap with equal days, and do an ABC analysis in SQL.'],
    ['The rows that are not there', ['holes', 'calendar', 'lag', 'drill3'], 65, 'You will build a calendar, see a mean fall from 7,491 to 5,272, and find customers who have become quiet.'],
    ['Islands', ['stairs', 'merge', 'drill4'], 60, 'You will find series of weeks with a trick from arithmetic, and calculate how much freight joined orders would save.'],
    ['What was true on that day?', ['asof', 'half', 'latest', 'drill5'], 60, 'You will join a price list with dates, so that old orders keep their old prices.'],
    ['A load that you can start twice', ['monday', 'twice', 'allor', 'late', 'drill6'], 70, 'You will build a small pipeline that gives the same result after one start and after ten.'],
    ['Trust, but check', ['chain', 'guard', 'debt', 'drill7'], 65, 'You will calculate when the report is ready, how often it fails, and write tests for data.']],
  sections: [
  /* ================= Part 1 ================= */
  { id: 'keep', lens: 'data', title: 'The problem with GROUP BY', html: R`
<p>In D3 you learned to ask a database one question at a time. In this lesson the questions become more like those of a real company: compare each row with its group, with yesterday, with the price of that day. At the end your query runs every Monday without you. The first step is small, and it changes how you think about a table.</p>
<p>The export manager asks: "Show me each country with its sales, and its <b>share</b> of all sales." The sales of a country are easy: <code>GROUP BY</code>. But the share needs two numbers from two levels in the same line: the country and the total. <code>GROUP BY</code> can give you one level at a time. After grouping, the single rows are gone.</p>
<p>In D3 you would have written a second query inside the first one. There is a better tool. A [[window function::A function that looks at a set of rows around the current row and gives one value for this row. The rows are not melted together]] looks at other rows, takes what it needs, and leaves your row as it is. You recognize it by the word <code>OVER</code>:</p>
${code(`SELECT invoice, country, value,
       sum(value) OVER ()                     AS total,
       sum(value) OVER (PARTITION BY country) AS total_country
FROM v;`)}
<p>The brackets say which rows the function may see. Empty brackets: all rows. <code>PARTITION BY country</code>: only the rows with the same country as mine. Click a row and look through its window. Before you click, say how many rows each of the two sums will use.</p>
<div data-fig="window"></div>
<p>Ten rows go in, ten rows come out. That is the whole difference:</p>
${tab(['', 'GROUP BY', 'Window'], [['Rows in the result', 'One for each group', 'As many as before'], ['Details like the invoice', 'Gone', 'Still there'], ['Good for', 'Reports', 'Comparing a row with its group, its neighbours, its past']])}
<div data-ask="0"></div>` },
  { id: 'part', lens: 'data', title: 'Share and difference', html: R`
<p>Now the question of the export manager. He wants one line per country, so we need <code>GROUP BY</code> <b>and</b> a window. Window functions work after grouping too. This looks strange at first: a <code>sum</code> of a <code>sum</code>. The inner one makes the sales of each country. The outer one, with <code>OVER ()</code>, adds the countries:</p>
${code(`SELECT country,
       sum(value)                                  AS sales,
       100.0 * sum(value) / sum(sum(value)) OVER () AS share
FROM v
GROUP BY country;`)}
<p>In our data, four of 37 countries bring 62% of the export sales: the Netherlands, EIRE (Ireland), Germany and France. {{ret}}</p>
<p>And a warning from K2: <code>value / avg(value) OVER (PARTITION BY code)</code> is a nice column for a report. As a column for a <b>forecast</b> it is a leak, because the mean contains the future.</p>
<div data-run="0"></div>` },
  { id: 'late1', lens: 'data', title: 'When is the window calculated?', html: R`
<p>A window can see other rows. But which rows exactly? To answer this, you must know the moment in which it looks.</p>
<p>You remember the order in which a query works. The windows come late:</p>
<p><code>FROM</code> and <code>JOIN</code> → <code>WHERE</code> → <code>GROUP BY</code> → <code>HAVING</code> → <b>windows</b> → <code>SELECT</code> → <code>ORDER BY</code> → <code>LIMIT</code></p>
<p>Two things follow, and both surprise people. {{sqw}}</p>
<ul><li>A window sees only the rows that <code>WHERE</code> has left. If you write <code>WHERE country = 'France'</code>, then <code>sum(value) OVER ()</code> is the total of France, not of the world.</li><li>You cannot filter by a window in <code>WHERE</code>. At that moment it does not exist yet. Put the query with the window into a <code>WITH</code>, and filter in the next step.</li></ul>
<div data-ask="1"></div>` },
  { id: 'rank', lens: 'data', title: 'The best two of each country', html: R`
<p>The second surprise is not only a nuisance. It is the key to a question that <code>LIMIT</code> cannot answer: "The two best customers of <b>each</b> country." With <code>ORDER BY … LIMIT 2</code> you get two rows in total. You need a number inside each country: first, second, third. If you add <code>ORDER BY</code> inside the brackets, the rows of the window get an order, and three functions can count:</p>
${small(['customer', 'value', 'row_number()', 'rank()', 'dense_rank()'], [['A', 900, 1, 1, 1], ['B', 700, 2, 2, 2], ['C', 700, 3, 2, 2], ['D', 500, 4, 4, 3]])}
<p>They are different only if two values are equal. <code>row_number</code> gives every row its own number, and with equal values it is chance who gets the 2. So add a second column to the order, for example the customer code. Then the result is the same every time. <code>rank</code> is the rule of sports: two second places, no third.</p>
<div data-ask="2"></div>
<div data-run="1"></div>` },
  { id: 'drill1', lens: 'data', title: 'Practice: windows', html: R`<div data-drills="0-4"></div>` },
  /* ================= Part 2 ================= */
  { id: 'running', lens: 'math', title: 'Add up as you go', html: R`
<p>So far the rows in a window had no order. Give them one, and the window learns about time.</p>
<p>If you add <code>ORDER BY</code> to a <code>sum</code> window, it changes its nature. The window no longer reaches to the end of the group. It reaches from the first row <b>to the current one</b>:</p>
${code(`sum(value) OVER (PARTITION BY country ORDER BY day)`)}
<p>This is the running total. In T9 you met it as an area that grows. In formulas, with the values $x_1, x_2, \dots$, it reads</p>
$$S_n = x_1 + x_2 + \dots + x_n \qquad\text{and back:}\qquad x_n = S_n - S_{n-1}$$
<p>Sum and difference undo each other, like the integral and the derivative. In SQL, the way back is <code>S - lag(S) OVER (ORDER BY day)</code>. So a table with stock levels and a table with stock movements contain the same information. You can always make one from the other.</p>
<p>The running total also gives any piece at once. The sum of the rows $a$ to $b$ is $S_b - S_{a-1}$: one subtraction, however long the piece is.</p>
<div data-ask="3"></div>` },
  { id: 'ties', lens: 'data', title: 'The trap with equal days', html: R`
<p>These are real orders from Japan. A C before the number means a credit note.</p>
${small(['day', 'invoice', 'value', 'default', 'with ROWS'], [['2011-03-04', '545645', 18, 13366, 13366], ['2011-03-07', 'C545739', -46, 13302, 13320], ['2011-03-07', '545845', 16, 13302, 13336], ['2011-03-07', 'C545891', -16, 13302, 13320], ['2011-03-07', 'C545892', -18, 13302, 13302], ['2011-04-04', 'C548731', -1591, 11711, 11711]])}
<p>Look at the third line before you read on. Four different orders have the same running total. Has the computer made a mistake?</p>
<p>It has not. It has answered exactly what was asked. Four orders came on 7 March, and in the column "default" all four have the same total. The reason is that without more words, the window goes to the current <b>value of the ORDER BY</b>, so it takes all rows with the same day. This is called <code>RANGE</code>. If you want to stop at the current <b>row</b>, you must say so:</p>
${code(`sum(value) OVER (ORDER BY day, time, invoice
                 ROWS UNBOUNDED PRECEDING)`)}
<p>Two habits protect you: always write the frame (<code>ROWS …</code>), and always order by something that is different for every row. With only <code>ORDER BY day</code>, the order inside one day is chance, and tomorrow the same query may show other numbers.</p>
<div data-ask="4"></div>
<div data-run="2"></div>` },
  { id: 'frame', lens: 'math', title: 'A window that moves along', html: R`
<p>The word <code>ROWS</code> has saved us from a trap, and it can do more. The frame can also have a fixed length, for example for the mean of this row and the three before it:</p>
${code(`avg(sales) OVER (ORDER BY week
                 ROWS BETWEEN 3 PRECEDING AND CURRENT ROW)`)}
<p>This is the moving average of S6. In the first three rows the frame is shorter, and SQL says nothing about it. If you do not want half-filled means, count too: <code>count(*) OVER (same window) = 4</code>.</p>
<p>Before windows existed, people joined the table with itself: for each row, all rows before it. With $n$ rows, this needs about $n^2/2$ comparisons. For our 46,431 lines that is more than 1,000 million. A window sorts once ($n \log_2 n$, about 720,000 comparisons), and then goes through the rows one time. For the moving mean it does not add up again. It adds the new row and takes the oldest one away. {{lei}}</p>
<div data-ask="5"></div>` },
  { id: 'abc', lens: 'sc', title: 'ABC in one query', html: R`
<p>In S2 you sorted products by value, because a few A products make most of the sales. The rule needs the running share, and now this is easy:</p>
${code(`sum(sales) OVER (ORDER BY sales DESC, code ROWS UNBOUNDED PRECEDING)
  / sum(sales) OVER ()`)}
<p>For the 2,791 products that were exported: <b>649 products, 23%, bring 80% of the sales</b>.</p>
<p>Be careful with the border. Is the product that goes over 80% still an A? If you ask for "running share ≤ 0.8", it is out. If you compare the share <b>before</b> the row, it is in. Nobody is right or wrong here. But the rule must be written down, or two reports will show two different numbers of A products.</p>
<div data-run="3"></div>` },
  { id: 'drill2', lens: 'math', title: 'Practice: running and moving', html: R`<div data-drills="5-9"></div>` },
  /* ================= Part 3 ================= */
  { id: 'holes', lens: 'sc', title: 'The mean of the weeks that exist', html: R`
<p>All tricks so far worked on rows that exist. The most expensive mistake with tables comes from rows that do not.</p>
<p>What does the Netherlands buy in a normal week? You group by week, take the mean and get £7,491. The planner multiplies by 54 weeks and gets £404,514. But the real total is £284,662. What went wrong?</p>
<p>The table has 38 rows, not 54. In 16 weeks nobody ordered, and <b>a week without orders has no row</b>. The mean of 38 weeks is the mean of the good weeks. With the zeros it is £5,272.</p>
<div data-fig="weeks"></div>
<p>The moving average has the same illness. <code>ROWS BETWEEN 3 PRECEDING</code> counts rows. If weeks are missing, the "last four weeks" can be seven weeks long. Nothing gives you an error. This is the difference between a database and a calendar: a table knows what happened. It does not know what did <b>not</b> happen.</p>
<div data-ask="6"></div>` },
  { id: 'calendar', lens: 'data', title: 'Bring your own calendar', html: R`
<p>The repair is always the same: make a table with all weeks, and hang the sales on it with a <code>LEFT JOIN</code>. Many companies have a finished calendar table, with holidays and seasons. If you have none, SQL can count by itself. A query that uses its own result is called <b>recursive</b>:</p>
${code(`WITH RECURSIVE cal(week) AS (
  SELECT '2010-11-29'                       -- start
  UNION ALL
  SELECT date(week, '+7 days') FROM cal     -- next step
  WHERE week < '2011-12-05'                 -- stop
)`)}
<p>Then <code>LEFT JOIN</code> keeps every week, and <code>coalesce(sales, 0)</code> turns the empty cells into zeros. Before you write the zero, ask if it is true. No order is a real zero. But if the scanner was broken for a week, it is "unknown" (D3), and a zero would be a lie.</p>
<p>For many products you need the full grid: every product with every week. <code>FROM products CROSS JOIN cal</code> makes it. The 500 products and 48 weeks of K2 give 24,000 rows, and 29% of them are zeros. A forecast that never saw them would order far too much.</p>
<div data-ask="7"></div>
<div data-run="4"></div>` },
  { id: 'lag', lens: 'sc', title: 'The customer who says nothing', html: R`
<p>With a calendar you can see the empty weeks of a country. Empty weeks of a <b>customer</b> can mean more. A customer who complains is easy to see. One who just stops buying is not. No row arrives. But you can compare the silence with his own habit. <code>lag</code> gives the value from the row before (and <code>lead</code> from the row after):</p>
${code(`julianday(day) - julianday(lag(day) OVER
    (PARTITION BY customer ORDER BY day)) AS gap`)}
<p>Customer 12685 ordered on six days, on average every 13 days. On 9 December, the last day of our data, he has been quiet for 28 days. Another customer orders every 60 days, and for him 28 days mean nothing. So divide <b>silence / his mean gap</b>. If the result is above 2, somebody should call.</p>
<p>Of course the factor 2 is a rule of thumb. If a customer buys at random moments (T6, exponential gaps), he is quiet for more than two mean gaps with a probability of $e^{-2} \approx 14\%$, without any reason. There is a whole field about the question "Is this customer still a customer?". It began in 1987 with a paper by Schmittlein, Morrison and Colombo. {{smc}}</p>
<div data-ask="8"></div>
<div data-run="5"></div>` },
  { id: 'drill3', lens: 'math', title: 'Practice: missing rows and gaps', html: R`<div data-drills="10-14"></div>` },
  /* ================= Part 4 ================= */
  { id: 'stairs', lens: 'math', title: 'A trick with two counters', html: R`
<p>We have looked at single gaps. Now look at what lies between them. "What is the longest series of weeks in which Spain ordered every week?" The rows know their week, but no row knows that it belongs to a series. SQL people call this problem <b>gaps and islands</b>. The solution is a small piece of arithmetic.</p>
<p>Give every week a number $w$ on the calendar. Then number the rows that exist, $r = 1, 2, 3, \dots$, and look at the difference $w - r$:</p>
${small(['week w', 'row r', 'w − r'], [[1, 1, 0], [2, 2, 0], [3, 3, 0], [6, 4, 2], [7, 5, 2], [10, 6, 4]])}
<p>Look at the last column. Why does this work? From one row to the next, $r$ always goes up by exactly 1. If the weeks follow each other, $w$ goes up by 1 too, so the difference <b>stays the same</b>. If $g$ weeks are missing, $w$ goes up by $g + 1$, so the difference <b>grows by $g$</b>.</p>
<p>The difference never falls, so two islands can never have the same number, while all rows of one island share it. Therefore you can group by it. In the picture, each island is a piece of a line with the slope 1:</p>
<div data-fig="stairs"></div>
<p>By the way, $w - r$ has a meaning: it is the number of missing weeks until this row.</p>
<div data-ask="9"></div>
<div data-run="6"></div>` },
  { id: 'merge', lens: 'sc', title: 'Two orders, one parcel', html: R`
<p>Customer 12720 in Germany ordered twice on 6 September. That is two parcels and two times the freight. How much would the shop save if it waited a few days and joined the orders?</p>
<p>These are islands again, but with a softer rule: orders belong together if at most $d$ days lie between one and the next. The method has two steps:</p>
<ol><li>Mark each row that begins something new: 1 if the gap to the order before is larger than $d$ (or if there is no order before), else 0.</li><li>Take the running total of the marks. It goes up by 1 at each new parcel. So it is the <b>number of the parcel</b>.</li></ol>
${code(`sum(new) OVER (PARTITION BY customer ORDER BY day, invoice
               ROWS UNBOUNDED PRECEDING) AS parcel`)}
<div data-fig="merge"></div>
<p>Joining only the orders of the same day saves £2,254 of £21,935, about 10%, and no customer waits for it. With $d = 2$ it is 16%. After that, each further day brings less and costs patience. (The freight prices are invented, as in D3, but the orders are real.)</p>
<p>The same two steps find visits on a website (a new visit after 30 minutes of silence), trips of a truck, and shifts in a factory.</p>
<div data-ask="10"></div>
<div data-run="7"></div>` },
  { id: 'drill4', lens: 'math', title: 'Practice: islands', html: R`<div data-drills="15-19"></div>` },
  /* ================= Part 5 ================= */
  { id: 'asof', lens: 'sc', title: 'The price changed in April', html: R`
<p>A calendar tells you what did not happen. The next question is about what <b>was</b> true, and is not true any more.</p>
<p>The freight company raises its prices. Somebody opens the table <code>countries</code> and overwrites 8 with 9. The next morning, the freight cost of the whole last year has changed. No order was touched, and every report about the past is wrong.</p>
<p>So a price is not only a number. It is a number <b>with a time</b>. Therefore you never overwrite it, but add a row:</p>
${small(['zone', 'valid_from', 'freight'], [[1, '2010-01-01', 8], [1, '2011-04-01', 9], [1, '2011-10-01', 10], [2, '2010-01-01', 14], [2, '2011-06-01', 16]])}
<p>Now each order must find the row that was valid on its day. If you join only by the zone, every order meets all prices of its zone, and 1,925 orders become 5,206 rows. With <code>o.day &gt;= valid_from</code> it is still 3,708, because an order in November is after all three dates. You also need the end. And you know how to get it: it is the beginning of the next row.</p>
${code(`lead(valid_from, 1, '9999-12-31')
  OVER (PARTITION BY zone ORDER BY valid_from) AS valid_to`)}
<p>The third argument is the value for the last row: a day that never comes. With the right prices, the freight of the year is £25,257. With today's prices for all orders it would be £27,320, 8% too much.</p>
<div data-ask="11"></div>
<div data-run="8"></div>` },
  { id: 'half', lens: 'math', title: 'Close the left door, open the right one', html: R`
<p>Look at the condition again: <code>day &gt;= valid_from AND day &lt; valid_to</code>. The first day belongs to the period, but the last one does not. Mathematicians write $[a, b)$ and call this [[half-open interval::A period that contains its beginning but not its end. Neighbouring periods then touch without a gap and without an overlap]]. It looks like a matter of taste, but it is not.</p>
<p>The next period begins exactly where this one ends. So every moment lies in <b>exactly one</b> period, also 23:59:59.7 on the last day. And the length is simply $b - a$. From 1 to 4 October: three nights.</p>
<p>With <code>BETWEEN</code>, both ends belong to the period. Then the border day is counted twice, or you write "30 September" and lose everything after midnight of that day.</p>
<p>When do two periods $[a_1, b_1)$ and $[a_2, b_2)$ overlap? Ask first when they do <b>not</b>: one ends before (or when) the other begins, so $b_1 \le a_2$ or $b_2 \le a_1$. Turn it around, and "or" becomes "and":</p>
$$\boxed{\;a_1 < b_2 \;\text{ and }\; a_2 < b_1\;}$$
<p>This one condition finds double bookings of trucks, docks, machines and hotel rooms. In 1983, James Allen listed all the ways in which two periods can lie to each other. There are exactly thirteen. {{aln}}</p>
<div data-ask="12"></div>` },
  { id: 'latest', lens: 'data', title: 'Only the newest version', html: R`
<p>For old orders we needed the old price. The other direction is just as common. A system sends a message whenever something changes: ordered, packed, sent. For the report you want one row per order, the newest one. <code>max(at)</code> gives you the time, but not the status that belongs to it. Number the rows backwards and take the first:</p>
${code(`WITH n AS (
  SELECT *, row_number() OVER
      (PARTITION BY invoice ORDER BY at DESC, id DESC) AS k
  FROM messages
)
SELECT * FROM n WHERE k = 1;`)}
<p>The same query removes copies: if a file was sent twice, both rows have the same key, and only one gets the number 1. But first ask <b>why</b> there are copies. If two equal lines on one invoice are two real boxes, you have just thrown one away.</p>
<div data-ask="13"></div>` },
  { id: 'drill5', lens: 'data', title: 'Practice: prices with dates', html: R`<div data-drills="20-24"></div>` },
  /* ================= Part 6 ================= */
  { id: 'monday', lens: 'tech', title: 'Every Monday at five', html: R`
<p>Your query is good. Now it must run every week, without you, and other people will build on the result. This is a [[data pipeline::A chain of steps that brings data from the source into tables for reports and models, again and again, without a person]], and most pipelines have three floors:</p>
${tab(['Floor', 'What is there', 'Rule'], [['Raw', 'The data exactly as they came, with the time of the arrival', 'Never change anything. If you make a mistake later, you can start again from here'], ['Clean', 'Correct types, no copies, one meaning per column', 'Every correction is written in SQL, not made by hand'], ['Ready', 'One table for one purpose, like sales per day and country', 'People read only here']])}
<p>The last floor is small and fast. The first load is easy, with <code>INSERT INTO sales_day SELECT …</code>. And then comes real life. The network breaks in the middle, or somebody is nervous and clicks "start" again. Try it:</p>
<div data-fig="load"></div>
<div data-ask="14"></div>` },
  { id: 'twice', lens: 'math', title: 'Once or ten times', html: R`
<p>You have seen what a nervous click can do. How can a load be built so that it does not matter? What you want has a name. A step $f$ is [[idempotent::Doing it twice gives the same result as doing it once: f(f(x)) = f(x)]] if</p>
$$f(f(x)) = f(x)$$
<p>The button "floor 5" in a lift is idempotent. You can press it ten times. The button "one floor up" is not. The absolute value is idempotent, "add 1" is not. "Set the stock to 40" is, "take 3 from the stock" is not.</p>
<p>Test it with the nervous colleague: he presses the button twice. So a load must say how the result should <b>be</b>, not what to add. Two ways:</p>
${tab(['Way', 'In SQL', 'Good if'], [['Delete and write', "<code>DELETE … WHERE day >= '2011-12-05'</code>, then <code>INSERT</code> for the same days", 'You always load whole days'], ['Upsert (update or insert)', '<code>INSERT … ON CONFLICT (day, country) DO UPDATE SET value = excluded.value</code>', 'Single rows change']])}
<p>For the second way, the table needs a <code>PRIMARY KEY (day, country)</code>. It is how the database sees that this row is already there. {{squ}} There is a small difference: if a country disappears from a day, because its only order was cancelled, the upsert leaves the old row where it is. "Delete and write" removes it.</p>
<div data-ask="15"></div>
<div data-run="9"></div>` },
  { id: 'allor', lens: 'tech', title: 'All or nothing', html: R`
<p>"Delete and write" has a dangerous moment. The old rows are gone, the new ones are not there yet, and now the power fails. Or the manager opens the report exactly in this second.</p>
<p>Put both steps between two words:</p>
${code(`BEGIN;
DELETE FROM sales_day WHERE day >= '2011-12-05';
INSERT INTO sales_day SELECT … ;
COMMIT;`)}
<p>This is a [[transaction::A group of steps that happens completely or not at all. Until COMMIT, other people see the old state]]. If something breaks before <code>COMMIT</code>, the database goes back to the state before <code>BEGIN</code>. So other users see the old table, and then at once the new one, but never something in between.</p>
<p>The idea is older than computers. Jim Gray, who made it exact in 1981, compared it with a contract: before the signature nothing is valid, after it everything is. {{gra}} It is the same in a warehouse. A move from shelf A to shelf B is two bookings, minus and plus. With only one of them, goods appear from nothing.</p>
<div data-ask="16"></div>` },
  { id: 'late', lens: 'sc', title: 'The order that comes too late', html: R`
<p>To save time, you load only what is new: "all days after the last day in my table". It works for weeks. Then you see that the total is too small. A truck driver was without network for two days, and his deliveries of Monday arrived in the system on Wednesday. For your load, Monday was finished.</p>
<p>Every row has <b>two</b> times, because it happened at one time and arrived at another. Measure the distance between them. Here is an invented but typical example:</p>
${tab(['Arrives after', 'the same day', '1 day', '2 days', '3 days', 'later'], [['Share of the rows', ...LATE.map(v => fmt(v * 100) + '%')], ['Complete if you load again the last …', '0 days: 80%', '1 day: 92%', '2 days: 97%', '3 days: 99%', '']])}
<p>So load the last three days <b>again</b>, each night. This is only possible because your load is idempotent. And once a month, load everything again to catch the last 1%.</p>
<p>And remember this when you compare: the newest days in every report are incomplete. "Sales fell yesterday" is often only a late truck.</p>
<div data-ask="17"></div>` },
  { id: 'drill6', lens: 'math', title: 'Practice: loads', html: R`<div data-drills="25-27"></div>` },
  /* ================= Part 7 ================= */
  { id: 'chain', lens: 'math', title: 'When is the report ready?', html: R`
<p>One load is safe now. A pipeline has many steps, and some must wait for others. Draw an arrow from each step to those that need it. The picture may not contain a circle, or nobody could begin. Such a picture is called a [[directed acyclic graph::Points with arrows and no way back to the start. DAG for short. It shows what must be finished before what]] (DAG). You have seen one in S12: a bill of materials. It has the same question: when must I start?</p>
<p>A step can begin when <b>all</b> its suppliers are ready. So:</p>
$$\text{finish}(v) = \text{duration}(v) + \max_{u \to v}\,\text{finish}(u)$$
<div data-fig="dag"></div>
<p>The last finish is the length of the <b>longest</b> way through the picture, the critical path. Make a step faster that is not on it, and you win nothing. If you make a step on it faster, you win only until another way is the longest one.</p>
<p>The second question: how often does it work? If each of 20 steps works with 99%, and they are independent, then all of them work with $0.99^{20} = 82\%$. The report fails about once in five and a half days. Now let the computer try each step a second time if it fails. A step then fails only with $0.01^2$, and all 20 work with $0.9999^{20} = 99.8\%$. But <b>starting again is only allowed if the step is idempotent</b>. This is why part 6 came first.</p>
<div data-ask="18"></div>` },
  { id: 'guard', lens: 'data', title: 'Tests for data', html: R`
<p>The worst failure is the one without an error. The pipeline runs, the report is green, and half of France is missing. Programs are tested once, before they are used. Data must be tested <b>every night</b>, because every night they are new.</p>
<p>A test is a query that looks for something bad. If it finds rows, the pipeline stops, and the old report stays:</p>
${tab(['Test', 'As a query'], [['The key is unique', '<code>GROUP BY day, country HAVING count(*) > 1</code>'], ['No empty cell where it is not allowed', '<code>WHERE country IS NULL</code>'], ['Every order has a known country', '<code>LEFT JOIN countries … WHERE c.country IS NULL</code>'], ['Nothing was lost on the way', 'The total of the ready table = the total of the raw table'], ['The data are fresh', '<code>SELECT max(day)</code> is not older than yesterday'], ['The number of rows is normal', 'Between half and double of the same weekday before']])}
<p>The fourth one is the strongest. A sum does not care how you group: add up the countries or add up the days, and the total must be the same. If a join loses rows, or doubles them (D3), this test finds it. Accountants have worked like this for 500 years.</p>
<div data-ask="19"></div>
<div data-run="10"></div>` },
  { id: 'debt', lens: 'tech', title: 'Nobody wants to do this work', html: R`
<p>All this is careful, quiet work, and you may ask if it is worth your time. In 2021, researchers at Google asked 53 people who build AI for hospitals, farms and wildlife about their data. 92% had lived through what they call a <b>data cascade</b>: a small problem in the data, seen by nobody at the beginning, that became large and expensive much later. The title of the paper is a sentence from an interview: everyone wants to do the model work, not the data work. {{sam}}</p>
<p>Sculley and his colleagues, also from Google, wrote that only a tiny part of a real machine learning system is the model. The rest is around it: collecting, checking, moving data. It works today and costs every year. They call this "hidden technical debt". {{scu}}</p>
<p>For you this is good news. Many people can start a model from a library, but few can say where each number in it comes from. A few rules help you to be one of them, and they cost nothing:</p>
<ul><li><b>One meaning, one place.</b> "Sales" is calculated in one view, and all reports use it.</li><li><b>Small steps with names.</b> Three <code>WITH</code> parts that you can look at alone, not one query of 90 lines.</li><li><b>Every table has an owner</b> and one sentence: "One row is …".</li><li><b>Ask before you change.</b> If you rename a column, somebody's report stops.</li></ul>
<div data-essay="0"></div>
<div data-essay="1"></div>
<div data-essay="2"></div>` },
  { id: 'drill7', lens: 'math', title: 'Practice: chains', html: R`<div data-drills="28-31"></div>` }],
  mine: [[R`Explain it`, R`Explain to a manager why the average of £7,491 a week and the total of the year do not fit together, although no number in the table is wrong. What is missing, and who should have written it down?`], [R`Use it`, R`Think of a list that you keep, such as spending or training. Which days have no entry, and does "no entry" mean zero or unknown? Say how the answer changes your weekly average.`], [R`Doubt it`, R`The pipeline has run for a year without a single error message. Is this good news? Name three tests that you would add, and say which one you trust most.`]],
  asks: [
    { q: 'A table has 2,406 orders from 37 countries. How many rows does <code>SELECT country, sum(value) OVER (PARTITION BY country) FROM v</code> return?', num: 2406, tol: .1, hint: 'Does a window melt rows together?', why: 'All 2,406 rows stay. The total of a country is written into each of its rows.' },
    { q: 'You want the share of each French order in the sales of <b>all</b> countries. You write <code>value / sum(value) OVER ()</code> and <code>WHERE country = \'France\'</code> in the same query. What do you get?', opts: [['The share in the French sales', 'WHERE works first. The window never sees the other countries.'], ['The share in the sales of all countries', 'For this, the window must be calculated in a step before the filter.'], ['An error', 'The query runs. This is the dangerous part.']] },
    { q: 'Two customers share the first place. You need exactly one winner per country, and the same one every day. What do you take?', opts: [['row_number() with ORDER BY value DESC, customer', 'One number per row, and the customer code decides if the values are equal.'], ['rank() with ORDER BY value DESC', 'Both get the 1. You would have two winners.'], ['row_number() with ORDER BY value DESC', 'One winner, but chance decides who, and it can change.']] },
    { q: 'The running total at the end of day 9 is 480, at the end of day 14 it is 730. How much was sold on the days 10 to 14?', num: 250, tol: .01, hint: '$S_{14} - S_9$', why: '730 − 480 = 250. You do not need the single days.' },
    { q: 'The running total shows the same number for all orders of one day. What is the reason?', opts: [['The window goes to the last row with the same ORDER BY value', 'This is the default (RANGE). Write ROWS, and order by something unique.'], ['Orders of one day have the same value', 'The values were −46, 16, −16 and −18.'], ['A mistake in the database', 'It works exactly as the standard says.']] },
    { q: 'You calculate a mean over 12 weeks with <code>ROWS BETWEEN 11 PRECEDING AND CURRENT ROW</code>. In the fifth row, over how many values does it go?', num: 5, tol: .01, hint: 'How many rows exist until there?', why: 'Only 5. SQL gives no warning. Add a count if this matters.' },
    { q: 'A product was sold in 10 of 50 weeks, always 30 pieces. What is the mean per week, over all weeks?', num: 6, tol: .01, hint: '300 pieces in 50 weeks.', why: '6 pieces. Without the zeros you would say 30, five times too much.' },
    { q: 'For which empty cell is <code>coalesce(sales, 0)</code> wrong?', opts: [['The cash desk sent no data for two days', 'The sales are unknown, not zero. Leave NULL, and find out.'], ['The shop was open, and nobody bought the product', 'This is a real zero.'], ['The product exists, but had no order in that week', 'A real zero too.']] },
    { q: 'A customer orders on average every 20 days. Today he has been quiet for 50 days. What is silence divided by his mean gap?', num: 2.5, tol: .001, hint: '50/20', why: 'Above 2. Somebody should call him, before a competitor does.' },
    { q: 'In a series of dates, $w - r$ is 4 in one row and 9 in the next one. How many days are missing between them?', num: 5, tol: .01, hint: 'The difference grows by the number of the missing days.', why: '9 − 4 = 5. The two rows are in different islands.' },
    { q: 'Four orders on the days 1, 3, 5, 7. The limit is $d = 2$ days between one order and the next. How many parcels?', opts: [['One', 'Each gap is 2, so the chain never breaks. The first order waits 6 days! In real life you also need a longest wait.'], ['Two', 'The rule looks at the gap to the order just before, not at the start of the parcel.'], ['Four', 'This would be so for d = 1.']] },
    { q: 'Why did 1,925 orders become 5,206 rows?', opts: [['Each order met all price rows of its zone', 'The key of the list is zone and date. Joined by the zone alone, one order has two or three partners.'], ['Some orders have several lines', 'The lines were not in this query.'], ['LEFT JOIN adds rows', 'It was an ordinary join. The condition was too weak.']] },
    { q: 'Dock 3 is booked from 9 to 11 and from 11 to 12. Do the two bookings overlap?', opts: [['No, with half-open periods', '$9 < 12$ is true, but $11 < 11$ is false. They only touch.'], ['Yes, both contain 11 o\'clock', 'This would be so with BETWEEN. Then no truck could ever follow another one.'], ['It depends on the truck', 'Not for the calculation.']] },
    { q: 'You want the newest message of each order. Why is <code>SELECT invoice, max(at), status … GROUP BY invoice</code> risky?', opts: [['The status could come from another row than the newest time', 'Most databases refuse it. SQLite has a special rule for max, but do not build on it.'], ['max does not work with times', 'It works well.'], ['It returns too many rows', 'One row per invoice is right.']] },
    { q: 'A load adds the new rows with INSERT. It is started three times by mistake. The true sales are 100. What does the report show?', num: 300, tol: .01, hint: 'Each start adds the same rows again.', why: '300, and no error message.' },
    { q: 'Which step is idempotent?', opts: [['Set the status of order 17 to "sent"', 'Ten times later, it is still "sent".'], ['Add 5 points to customer 17', 'Two times give 10 points.'], ['Send an email to customer 17', 'He gets two.']] },
    { q: 'A load deletes the rows of today, and then the computer stops. There was no BEGIN. What does the manager see?', opts: [['A report without today', 'The delete is already valid. With a transaction, it would have been taken back.'], ['The old report', 'Only with a transaction.'], ['An error message', 'The report does not know that something is missing.']] },
    { q: 'Rows arrive like in the table: 80%, 12%, 5%, 2%, 1%. You load again the last 2 days each night. How many percent of the rows do you never see?', num: 3, tol: .01, hint: 'What arrives after 3 days or later?', why: '2% + 1% = 3%. For these you need a full load from time to time.' },
    { q: 'You make a step 10 minutes faster. The report is not ready one minute earlier. Why?', opts: [['The step is not on the longest way', 'Others are later anyway, and the end waits for them.'], ['The computer is too slow', 'The step did become faster.'], ['The step was too short', 'Its length is not the point. Its place is.']] },
    { q: 'The total of the raw table is 1,559,942. The total of the ready table is 1,528,000. What do you do first?', opts: [['Stop the report and look for the lost rows', 'A sum must not change by grouping. Something was lost, for example by a join.'], ['Publish it, the difference is only 2%', 'Perhaps it is one whole country.'], ['Correct the total by hand', 'Then the next night begins with a lie.']] }],
  essays: [
    { q: 'The sales manager writes: "Your report says that we sell £5,272 a week to the Netherlands. My own Excel says £7,491. Which one is wrong?" Answer in 70 to 130 words. He does not know SQL.', min: 35, answer: R`<p>Both numbers are calculated correctly, but they answer different questions.</p><p>Your £7,491 is the mean of the weeks <b>in which there was an order</b>. There were 38 of them. In the other 16 weeks, the Netherlands bought nothing, and Excel does not see a week that is not in the list.</p><p>My £5,272 is the mean of all 54 weeks. You can check it: 54 × 5,272 is about £284,700, which is the total in our books. 54 × 7,491 would be over £400,000.</p><p>For the budget of next year, please use £5,272. For the question "How large is a normal week with orders?", yours is right. I will write both into the report, with clear names.</p>`, points: ['You did not say that he made a calculation mistake.', 'You explained the 16 missing weeks without technical words.', 'You gave a check with the yearly total.', 'You said which number is for which purpose.'] },
    { q: 'Your load of the table sales_day failed at 5:20, in the middle. The night shift asks: "Can we just start it again?" Describe in 80 to 140 words how a load must be built so that the answer is always yes.', min: 40, answer: R`<p>The answer is yes if two things are true.</p><p><b>First, a broken load leaves nothing behind.</b> The load deletes the rows of the last three days and writes them again, and both steps are in one transaction. If it stops in the middle, the database goes back to the old state. Nobody sees half a table.</p><p><b>Second, a second start gives the same result.</b> The load never adds to what is there. It says how the days should look. The key (day, country) makes sure that each row can exist only once.</p><p>After the load, three tests run: no double keys, the total is equal to the total of the raw data, and the newest day is yesterday. Only then the report changes. So the night shift can press the button as often as they like.</p>`, points: ['You used a transaction (all or nothing).', 'You explained why a second start does not double anything.', 'You named a key, or "delete and write".', 'You added at least one test at the end.'] },
    { q: 'You begin in a new company. There are 60 reports, and three of them show three different numbers for "sales in October". Describe in 90 to 150 words how you find out why, and what you change.', min: 45, answer: R`<p>I would not begin by asking who is right. First I write down the definition behind each number. I expect small differences: with or without credit notes, with or without postage, by order date or by delivery date, with or without orders that have no customer code. Then I calculate the differences one by one, until the three numbers fit together: "Report A minus credit notes = report B".</p><p>After this I sit down with the sales manager and the accountant. Together we decide on one definition and one name for it. If two are really needed, they get two names.</p><p>Then I build one view with this definition, and all reports read from it. A test compares its total with the books every night. The old queries are switched off one by one, with an announcement, so that nobody is surprised.</p>`, points: ['You compared definitions before you judged.', 'You explained the differences with numbers.', 'People from the business decided on the definition.', 'You made one place for the calculation and tested it.'] }],
  runs: [
    { sql: 1, want: 1, order: 2, task: 'For each country: <code>sales</code> (rounded to whole pounds) and <code>share</code> in percent of all sales (one decimal). The largest first. The query has the sales already.', start: VALUE + `
SELECT country, round(sum(value)) AS sales
FROM v
GROUP BY country
ORDER BY sales DESC;`, hint: '<code>round(100.0 * sum(value) / sum(sum(value)) OVER (), 1) AS share</code>', answer: VALUE + `
SELECT country, round(sum(value)) AS sales,
       round(100.0 * sum(value) / sum(sum(value)) OVER (), 1) AS share
FROM v
GROUP BY country
ORDER BY sales DESC;`, done: 'The Netherlands: 18.2% of the sales with 101 of 2,406 orders. Compare this with Germany: 603 orders and 14.2%.' },
    { sql: 1, want: 1, task: 'The two best customers of each country: <code>country</code>, <code>customer</code>, <code>sales</code> (rounded), <code>place</code>. Leave out orders without a customer. Equal sales: the smaller customer code wins.', start: VALUE + `,
c AS (
  SELECT country, customer, sum(value) AS sales
  FROM v
  WHERE customer IS NOT NULL
  GROUP BY country, customer
)
SELECT country, customer, round(sales) AS sales,
       row_number() OVER (ORDER BY sales DESC) AS place
FROM c;`, hint: 'The number must start again in each country: <code>PARTITION BY country</code>. Then put this query into a third WITH part, and filter with <code>WHERE place &lt;= 2</code>.', answer: VALUE + `,
c AS (
  SELECT country, customer, sum(value) AS sales
  FROM v
  WHERE customer IS NOT NULL
  GROUP BY country, customer
),
n AS (
  SELECT country, customer, round(sales) AS sales,
         row_number() OVER (PARTITION BY country
                            ORDER BY sales DESC, customer) AS place
  FROM c
)
SELECT country, customer, sales, place
FROM n
WHERE place <= 2;`, done: 'Look at EIRE: two customers with £132,573 and £113,384. They are 93% of the business with this country. A good and a dangerous situation.' },
    { sql: 1, want: 1, order: 4, task: 'The running total of Japan is wrong on days with several orders. Repair the window. Show <code>day</code>, <code>time</code>, <code>invoice</code>, <code>running</code> (rounded to 2 decimals), in the order of day, time and invoice.', start: VALUE + `
SELECT day, time, invoice,
       round(sum(value) OVER (ORDER BY day), 2) AS running
FROM v
WHERE country = 'Japan'
ORDER BY day, time, invoice;`, hint: 'Inside the brackets: <code>ORDER BY day, time, invoice ROWS UNBOUNDED PRECEDING</code>', answer: VALUE + `
SELECT day, time, invoice,
       round(sum(value) OVER (ORDER BY day, time, invoice
                              ROWS UNBOUNDED PRECEDING), 2) AS running
FROM v
WHERE country = 'Japan'
ORDER BY day, time, invoice;`, done: 'Look at 2 and 7 March and at 26 October. Now each order has its own total.' },
    { sql: 1, want: 1, task: 'The ABC analysis. How many products are A (running share up to 0.8), B (up to 0.95) and C (the rest)? Show <code>class</code> and <code>products</code>. Complete the running share.', start: `WITH t AS (
  SELECT code, sum(quantity * price) AS sales
  FROM lines
  WHERE quantity > 0 AND code NOT IN ('POST', 'C2', 'M', 'D')
  GROUP BY code
),
s AS (
  SELECT code, sales,
         0 AS share      -- the running share
  FROM t
)
SELECT CASE WHEN share <= 0.8 THEN 'A'
            WHEN share <= 0.95 THEN 'B'
            ELSE 'C' END AS class,
       count(*) AS products
FROM s
GROUP BY class;`, hint: 'The running sum, largest first, divided by the sum over all: <code>sum(sales) OVER (ORDER BY sales DESC, code ROWS UNBOUNDED PRECEDING) / sum(sales) OVER ()</code>', answer: `WITH t AS (
  SELECT code, sum(quantity * price) AS sales
  FROM lines
  WHERE quantity > 0 AND code NOT IN ('POST', 'C2', 'M', 'D')
  GROUP BY code
),
s AS (
  SELECT code, sales,
         sum(sales) OVER (ORDER BY sales DESC, code ROWS UNBOUNDED PRECEDING)
           / sum(sales) OVER () AS share
  FROM t
)
SELECT CASE WHEN share <= 0.8 THEN 'A'
            WHEN share <= 0.95 THEN 'B'
            ELSE 'C' END AS class,
       count(*) AS products
FROM s
GROUP BY class;`, done: '649 A products. More than half of all products are in class C and bring 5% together.' },
    { sql: 1, want: 1, order: 1, task: 'The Netherlands with all 54 weeks: <code>week</code>, <code>sales</code> (0 if there was no order) and <code>mean4</code>, the mean of this week and the three before it. Round both to whole pounds. Hang the sales on the calendar.', start: `WITH RECURSIVE cal(week) AS (
  SELECT '2010-11-29'
  UNION ALL
  SELECT date(week, '+7 days') FROM cal WHERE week < '2011-12-05'
),
w AS (
  SELECT date(o.day, 'weekday 0', '-6 days') AS week,      -- the Monday
         sum(l.quantity * l.price) AS sales
  FROM orders AS o
  JOIN lines AS l ON l.invoice = o.invoice
  WHERE o.country = 'Netherlands'
  GROUP BY week
)
SELECT week, round(sales) AS sales,
       round(avg(sales) OVER (ORDER BY week ROWS 3 PRECEDING)) AS mean4
FROM w
ORDER BY week;`, hint: 'Add a part <code>f AS (SELECT cal.week, coalesce(w.sales, 0) AS sales FROM cal LEFT JOIN w ON w.week = cal.week)</code>, and read from <code>f</code>.', answer: `WITH RECURSIVE cal(week) AS (
  SELECT '2010-11-29'
  UNION ALL
  SELECT date(week, '+7 days') FROM cal WHERE week < '2011-12-05'
),
w AS (
  SELECT date(o.day, 'weekday 0', '-6 days') AS week,      -- the Monday
         sum(l.quantity * l.price) AS sales
  FROM orders AS o
  JOIN lines AS l ON l.invoice = o.invoice
  WHERE o.country = 'Netherlands'
  GROUP BY week
),
f AS (
  SELECT cal.week, coalesce(w.sales, 0) AS sales
  FROM cal
  LEFT JOIN w ON w.week = cal.week
)
SELECT week, round(sales) AS sales,
       round(avg(sales) OVER (ORDER BY week ROWS 3 PRECEDING)) AS mean4
FROM f
ORDER BY week;`, done: '54 rows. Take the mean of the column now: <code>SELECT avg(sales) FROM f</code> gives £5,272.' },
    { sql: 1, want: 1, task: 'Which customers have become quiet? For customers with at least 5 days with orders: <code>customer</code>, <code>mean_gap</code> (days, one decimal) and <code>silent</code> (days from the last order to 2011-12-09). Show only those whose silence is more than twice the mean gap. Complete the gap.', start: `WITH d AS (
  SELECT DISTINCT customer, day
  FROM orders
  WHERE customer IS NOT NULL AND invoice NOT LIKE 'C%'
),
g AS (
  SELECT customer, day,
         0 AS gap        -- days since the order before
  FROM d
)
SELECT customer, round(avg(gap), 1) AS mean_gap,
       julianday('2011-12-09') - julianday(max(day)) AS silent
FROM g
GROUP BY customer
HAVING count(*) >= 5 AND silent > 2 * avg(gap);`, hint: '<code>julianday(day) - julianday(lag(day) OVER (PARTITION BY customer ORDER BY day)) AS gap</code>. In the first row the gap is NULL, and avg leaves it out.', answer: `WITH d AS (
  SELECT DISTINCT customer, day
  FROM orders
  WHERE customer IS NOT NULL AND invoice NOT LIKE 'C%'
),
g AS (
  SELECT customer, day,
         julianday(day) - julianday(lag(day) OVER (PARTITION BY customer
                                                   ORDER BY day)) AS gap
  FROM d
)
SELECT customer, round(avg(gap), 1) AS mean_gap,
       julianday('2011-12-09') - julianday(max(day)) AS silent
FROM g
GROUP BY customer
HAVING count(*) >= 5 AND silent > 2 * avg(gap);`, done: 'Five names. This is a list that a sales team can call in one hour. That is worth more than a dashboard with 422 customers.' },
    { sql: 1, want: 1, task: 'The longest series of weeks with orders, for each country: <code>country</code>, <code>weeks</code>. Each week has a number <code>w</code> already. Complete the number of the island.', start: `WITH a AS (
  SELECT DISTINCT country,
         CAST((julianday(date(day, 'weekday 0', '-6 days'))
               - julianday('2010-11-29')) / 7 AS INTEGER) AS w
  FROM orders
),
i AS (
  SELECT country, w,
         0 AS island
  FROM a
),
s AS (
  SELECT country, island, count(*) AS n
  FROM i
  GROUP BY country, island
)
SELECT country, max(n) AS weeks
FROM s
GROUP BY country;`, hint: 'The week minus the number of the row: <code>w - row_number() OVER (PARTITION BY country ORDER BY w) AS island</code>', answer: `WITH a AS (
  SELECT DISTINCT country,
         CAST((julianday(date(day, 'weekday 0', '-6 days'))
               - julianday('2010-11-29')) / 7 AS INTEGER) AS w
  FROM orders
),
i AS (
  SELECT country, w,
         w - row_number() OVER (PARTITION BY country ORDER BY w) AS island
  FROM a
),
s AS (
  SELECT country, island, count(*) AS n
  FROM i
  GROUP BY country, island
)
SELECT country, max(n) AS weeks
FROM s
GROUP BY country;`, done: 'Germany, France and EIRE ordered in 49 weeks without a break. The only hole is the week after Christmas, when the shop was closed.' },
    { sql: 1, want: 1, task: 'Join the orders of a customer if at most 2 days lie between one and the next. Give one row: <code>orders</code> and <code>parcels</code>. Complete the mark <code>new</code> and the number of the parcel.', start: `WITH o AS (
  SELECT customer, invoice, day, time,
         julianday(day) - julianday(lag(day) OVER
             (PARTITION BY customer ORDER BY day, time)) AS gap
  FROM orders
  WHERE customer IS NOT NULL AND invoice NOT LIKE 'C%'
),
m AS (
  SELECT *,
         1 AS new        -- 1 if a new parcel begins, else 0
  FROM o
),
p AS (
  SELECT *,
         1 AS parcel     -- the running total of new
  FROM m
)
SELECT count(*) AS orders,
       count(DISTINCT customer || '-' || parcel) AS parcels
FROM p;`, hint: '<code>CASE WHEN gap IS NULL OR gap &gt; 2 THEN 1 ELSE 0 END AS new</code>, then <code>sum(new) OVER (PARTITION BY customer ORDER BY day, time ROWS UNBOUNDED PRECEDING) AS parcel</code>', answer: `WITH o AS (
  SELECT customer, invoice, day, time,
         julianday(day) - julianday(lag(day) OVER
             (PARTITION BY customer ORDER BY day, time)) AS gap
  FROM orders
  WHERE customer IS NOT NULL AND invoice NOT LIKE 'C%'
),
m AS (
  SELECT *,
         CASE WHEN gap IS NULL OR gap > 2 THEN 1 ELSE 0 END AS new
  FROM o
),
p AS (
  SELECT *,
         sum(new) OVER (PARTITION BY customer ORDER BY day, time
                        ROWS UNBOUNDED PRECEDING) AS parcel
  FROM m
)
SELECT count(*) AS orders,
       count(DISTINCT customer || '-' || parcel) AS parcels
FROM p;`, done: '1,887 orders become 1,527 parcels. Change the 2 to 0: joining only the same day gives 1,671.' },
    { sql: 1, want: 1, task: 'The freight of the year with the price of the right day. Give one row: <code>orders</code> and <code>freight</code>. The query joins each order with all prices of its zone. Make a <code>valid_to</code>, and complete the join.', start: LIST + `

WITH p AS (
  SELECT zone, valid_from, freight
  FROM freight_list
)
SELECT count(*) AS orders, sum(p.freight) AS freight
FROM orders AS o
JOIN countries AS c ON c.country = o.country
JOIN p ON p.zone = c.zone
WHERE o.invoice NOT LIKE 'C%';`, hint: '<code>lead(valid_from, 1, \'9999-12-31\') OVER (PARTITION BY zone ORDER BY valid_from) AS valid_to</code>. In the join: <code>AND o.day &gt;= p.valid_from AND o.day &lt; p.valid_to</code>', answer: LIST + `

WITH p AS (
  SELECT zone, valid_from, freight,
         lead(valid_from, 1, '9999-12-31')
           OVER (PARTITION BY zone ORDER BY valid_from) AS valid_to
  FROM freight_list
)
SELECT count(*) AS orders, sum(p.freight) AS freight
FROM orders AS o
JOIN countries AS c ON c.country = o.country
JOIN p ON p.zone = c.zone
      AND o.day >= p.valid_from AND o.day < p.valid_to
WHERE o.invoice NOT LIKE 'C%';`, done: '1,925 orders, as before the join, and £25,257. Always count the rows before and after a join like this.' },
    { sql: 1, task: 'This script loads the last five days, and then somebody starts it a second time. The table now has 72 rows and doubled sales. Change the script so that the second start changes nothing. You may change the table and both loads.', start: `CREATE TABLE sales_day (
  day TEXT, country TEXT, orders INTEGER, value REAL
);

-- first start
INSERT INTO sales_day
SELECT o.day, o.country, count(DISTINCT o.invoice), sum(l.quantity * l.price)
FROM orders AS o JOIN lines AS l ON l.invoice = o.invoice
WHERE o.day >= '2011-12-05'
GROUP BY o.day, o.country;

-- second start
INSERT INTO sales_day
SELECT o.day, o.country, count(DISTINCT o.invoice), sum(l.quantity * l.price)
FROM orders AS o JOIN lines AS l ON l.invoice = o.invoice
WHERE o.day >= '2011-12-05'
GROUP BY o.day, o.country;

SELECT count(*) AS row_count, round(sum(value), 2) AS sales FROM sales_day;`, tests: [["SELECT count(*) FROM (SELECT day, country FROM sales_day GROUP BY day, country HAVING count(*) > 1)", 0, 'Some pairs of day and country are there twice. Delete these days before each load, or use a PRIMARY KEY with ON CONFLICT.'], ["SELECT count(*) FROM sales_day", 36, 'There should be 36 rows, one for each day and country.'], ["SELECT round(sum(value), 2) FROM sales_day", 34771.15, 'The sales must be £34,771.15, the same as in the raw tables.'], ["SELECT sum(orders) FROM sales_day", 61, 'The number of orders must be 61.']], hint: 'The short way: before each INSERT, <code>DELETE FROM sales_day WHERE day &gt;= \'2011-12-05\';</code>. The other way: <code>PRIMARY KEY (day, country)</code> in the table, and after GROUP BY <code>ON CONFLICT (day, country) DO UPDATE SET orders = excluded.orders, value = excluded.value</code>.', answer: `CREATE TABLE sales_day (
  day TEXT, country TEXT, orders INTEGER, value REAL,
  PRIMARY KEY (day, country)
);

-- first start
BEGIN;
DELETE FROM sales_day WHERE day >= '2011-12-05';
INSERT INTO sales_day
SELECT o.day, o.country, count(DISTINCT o.invoice), sum(l.quantity * l.price)
FROM orders AS o JOIN lines AS l ON l.invoice = o.invoice
WHERE o.day >= '2011-12-05'
GROUP BY o.day, o.country;
COMMIT;

-- second start
BEGIN;
DELETE FROM sales_day WHERE day >= '2011-12-05';
INSERT INTO sales_day
SELECT o.day, o.country, count(DISTINCT o.invoice), sum(l.quantity * l.price)
FROM orders AS o JOIN lines AS l ON l.invoice = o.invoice
WHERE o.day >= '2011-12-05'
GROUP BY o.day, o.country;
COMMIT;

SELECT count(*) AS row_count, round(sum(value), 2) AS sales FROM sales_day;`, done: '36 rows and £34,771.15, however often it runs. The solution has a belt and braces: the key would stop a double row even if somebody forgets the DELETE.' },
    { sql: 1, want: 1, order: 4, task: 'A colleague built the table <code>ready</code>. Find out what it lost. Show each country where the totals differ: <code>country</code>, <code>raw</code>, <code>ready</code>, <code>lost</code> (raw minus ready), all rounded to whole pounds. The largest loss first. A country can be missing completely.', start: `CREATE TABLE ready AS
SELECT o.country, sum(l.quantity * l.price) AS value
FROM orders AS o
JOIN lines AS l ON l.invoice = o.invoice
WHERE o.customer <> ''
GROUP BY o.country;

WITH r AS (
  SELECT o.country, sum(l.quantity * l.price) AS value
  FROM orders AS o
  JOIN lines AS l ON l.invoice = o.invoice
  GROUP BY o.country
)
SELECT r.country, round(r.value) AS raw
FROM r;`, hint: '<code>LEFT JOIN ready AS x ON x.country = r.country</code>, and <code>coalesce(x.value, 0)</code> for a missing country. Compare with a small tolerance: <code>WHERE abs(r.value - coalesce(x.value, 0)) &gt; 0.005</code>', answer: `CREATE TABLE ready AS
SELECT o.country, sum(l.quantity * l.price) AS value
FROM orders AS o
JOIN lines AS l ON l.invoice = o.invoice
WHERE o.customer <> ''
GROUP BY o.country;

WITH r AS (
  SELECT o.country, sum(l.quantity * l.price) AS value
  FROM orders AS o
  JOIN lines AS l ON l.invoice = o.invoice
  GROUP BY o.country
)
SELECT r.country, round(r.value) AS raw,
       round(coalesce(x.value, 0)) AS ready,
       round(r.value - coalesce(x.value, 0)) AS lost
FROM r
LEFT JOIN ready AS x ON x.country = r.country
WHERE abs(r.value - coalesce(x.value, 0)) > 0.005
ORDER BY lost DESC;`, done: 'The innocent line <code>WHERE customer &lt;&gt; \'\'</code> threw away every order without a customer (NULL, D3). Hong Kong disappeared completely.' }],
  drills: [
    /* Part 1: 0-4 */
    { s: 'Share in the group', make: r => { const t = mini(r, 6), k = r.int(0, 5), c = t[k][1], g = sum(t.filter(x => x[1] === c).map(x => x[3])); return { q: `${small(H, t)}What does <code>share</code> show for the invoice ${t[k][0]}? One decimal.${code(`100.0 * value / sum(value)
  OVER (PARTITION BY country) AS share`)}`, num: 100 * t[k][3] / g, tol: .06, hint: `Only the rows of ${c}.`, steps: [`Total of ${c}: ${g}`, `$100 \\cdot ${t[k][3]}/${g} = ${plain(100 * t[k][3] / g, 1)}$`] }; } },
    { s: 'Difference from the mean', make: r => { const t = mini(r, 5), k = r.int(0, 4), c = t[k][1], m = mean(t.filter(x => x[1] === c).map(x => x[3])); return { q: `${small(H, t)}What does this column show for the invoice ${t[k][0]}? One decimal.${code(`value - avg(value)
  OVER (PARTITION BY country)`)}`, num: t[k][3] - m, tol: .06, hint: 'Value minus the mean of the same country.', steps: [`Mean of ${c}: ${plain(m, 1)}`, `$${t[k][3]} - ${plain(m, 1)} = ${plain(t[k][3] - m, 1)}$`] }; } },
    { s: 'Which place?', make: r => { const v = Array.from({ length: 7 }, () => r.int(3, 8) * 100), t = v.map((x, i) => ['ABCDEFG'[i], x]), k = r.int(0, 6), d = r.pick([0, 1]), rk = d ? new Set(v.filter(x => x > v[k])).size + 1 : v.filter(x => x > v[k]).length + 1; return { q: `${small(['customer', 'sales'], t)}Which number does the customer ${t[k][0]} get from <code>${d ? 'dense_rank' : 'rank'}() OVER (ORDER BY sales DESC)</code>?`, num: rk, tol: .01, hint: d ? 'Count the <b>different</b> values above, plus 1.' : 'Count the <b>rows</b> with more sales, plus 1.', steps: [d ? `Different larger values: ${rk - 1}` : `Rows with more: ${rk - 1}`, `Place ${rk}`] }; } },
    { s: 'How many rows?', make: r => { const n = r.int(200, 3000), g = r.int(5, 40), w = r.pick([0, 1, 2]), k = r.int(2, 4); return { q: `A table has ${n} rows from ${g} countries, and each country has at least 10 rows. How many rows does the result have?${code([`SELECT country, sum(value)
FROM t GROUP BY country`, `SELECT country, sum(value)
  OVER (PARTITION BY country)
FROM t`, `WITH n AS (SELECT *, row_number() OVER
    (PARTITION BY country ORDER BY value) AS k
  FROM t)
SELECT * FROM n WHERE k <= ${k}`][w])}`, num: [g, n, g * k][w], tol: .01, hint: ['One row per group.', 'A window keeps all rows.', 'So many rows from each country.'][w], steps: [[`${g} groups`, `All ${n} rows stay`, `$${g} \\cdot ${k} = ${g * k}$`][w], `Result: ${[g, n, g * k][w]}`] }; } },
    { s: 'WHERE comes first', make: r => { const t = mini(r, 6, ['Spain', 'Italy', 'Norway']); t[0][1] = 'Spain'; t[3][1] = 'Italy'; const s = t.filter(x => x[1] !== 'Norway'), k = s[r.int(0, s.length - 1)]; return { q: `${small(H, t)}What does <code>rest</code> show for the invoice ${k[0]}?${code(`SELECT invoice,
  sum(value) OVER () - value AS rest
FROM t
WHERE country <> 'Norway'`)}`, num: sum(s.map(x => x[3])) - k[3], tol: .01, hint: 'The window never sees the rows from Norway.', steps: [`Total without Norway: ${sum(s.map(x => x[3]))}`, `$${sum(s.map(x => x[3]))} - ${k[3]} = ${sum(s.map(x => x[3])) - k[3]}$`] }; } },
    /* Part 2: 5-9 */
    { s: 'Running total', make: r => { const t = mini(r, 7), k = r.int(3, 6), c = t[k][1], a = t.slice(0, k + 1).filter(x => x[1] === c).map(x => x[3]); return { q: `${small(H, t)}What does this column show for the invoice ${t[k][0]}?${code(`sum(value) OVER (PARTITION BY country
  ORDER BY day ROWS UNBOUNDED PRECEDING)`)}`, num: sum(a), tol: .01, hint: `Only ${c}, from the first row to this one.`, steps: [`$${a.join(' + ')} = ${sum(a)}$`] }; } },
    { s: 'Equal days', make: r => { const D = [1, 1, 2, 2, 2, 3].map(x => x + r.int(0, 0)), t = D.map((d, i) => [201 + i, day(d), r.int(1, 20) * 10]), k = r.int(0, 4), rows = r.pick([0, 1]), a = rows ? t.slice(0, k + 1) : t.filter(x => x[1] <= t[k][1]); return { q: `${small(['invoice', 'day', 'value'], t)}What does this column show for the invoice ${t[k][0]}?${code(rows ? `sum(value) OVER (ORDER BY day, invoice
  ROWS UNBOUNDED PRECEDING)` : 'sum(value) OVER (ORDER BY day)')}`, num: sum(a.map(x => x[2])), tol: .01, hint: rows ? 'Up to this row, not further.' : 'Without ROWS, all rows of the same day are inside.', steps: [`$${a.map(x => x[2]).join(' + ')} = ${sum(a.map(x => x[2]))}$`] }; } },
    { s: 'Moving mean', make: r => { const v = Array.from({ length: 6 }, () => r.int(10, 90)), k = r.int(1, 5), n = r.pick([2, 3]), a = v.slice(Math.max(0, k - n), k + 1); return { q: `${small(['week', 'sales'], v.map((x, i) => [i + 1, x]))}What does this column show in week ${k + 1}? One decimal.${code(`avg(sales) OVER (ORDER BY week
  ROWS BETWEEN ${n} PRECEDING AND CURRENT ROW)`)}`, num: mean(a), tol: .06, hint: k < n ? 'At the beginning, the frame is shorter.' : `This row and the ${n} before it.`, steps: [`$(${a.join(' + ')})/${a.length} = ${plain(mean(a), 1)}$`] }; } },
    { s: 'A piece from two totals', make: r => { const v = Array.from({ length: 8 }, () => r.int(5, 60)); let s = 0; const S = v.map(x => s += x), a = r.int(2, 4), b = r.int(a + 1, 8); return { q: `Only the running totals are known:${small(['day', 'total'], S.map((x, i) => [i + 1, x]))}How much was sold on the days ${a} to ${b} together?`, num: S[b - 1] - S[a - 2], tol: .01, hint: `The total of day ${b} minus the total of day ${a - 1}.`, steps: [`$${S[b - 1]} - ${S[a - 2]} = ${S[b - 1] - S[a - 2]}$`] }; } },
    { s: 'How many A products?', make: r => { const v = Array.from({ length: 7 }, () => r.int(1, 40) * 10).sort((a, b) => b - a), T = sum(v); let s = 0, n = 0; for (const x of v) { s += x; if (s <= .8 * T + 1e-9) n++; } return { q: `Sales of seven products, sorted: ${v.join(', ')}. The total is ${T}. A products are those with a running share <b>up to</b> 0.8 (this row included). How many are there?`, num: n, tol: .01, hint: `80% of the total is ${plain(.8 * T, 0)}.`, steps: [`Running totals: ${v.map((_, i) => sum(v.slice(0, i + 1))).join(', ')}`, `${n} of them are not above ${plain(.8 * T, 0)}`] }; } },
    /* Part 3: 10-14 */
    { s: 'The mean with the zeros', make: r => { const W = r.pick([12, 20, 26, 52]), n = r.int(4, W - 3), m = r.int(20, 300); return { q: `A product was sold in ${n} of ${W} weeks. The mean of the ${n} rows in the table is ${m} pieces. What is the mean over all ${W} weeks? One decimal.`, num: n * m / W, tol: .06, hint: 'First the total.', steps: [`Total: $${n} \\cdot ${m} = ${n * m}$`, `$${n * m}/${W} = ${plain(n * m / W, 1)}$`] }; } },
    { s: 'How many rows are missing?', make: r => { const p = r.int(20, 400), w = r.pick([13, 26, 48, 52]), z = r.int(10, 60), have = Math.round(p * w * (100 - z) / 100); return { q: `You need one row for each of ${p} products and ${w} weeks. The table has ${plain(have)} rows, without doubles. How many zeros must you add?`, num: p * w - have, tol: .01, hint: 'The full grid minus what is there.', steps: [`$${p} \\cdot ${w} = ${p * w}$`, `$${p * w} - ${have} = ${p * w - have}$`] }; } },
    { s: 'Mean gap', make: r => { let d = r.int(1, 4); const a = [d]; for (let i = 0; i < 4; i++) a.push(d += r.int(1, 6)); return { q: `A customer ordered on these days: ${a.map(day).join(', ')}. What is the mean of the column <code>gap</code> (days since the order before)? Two decimals.`, num: (a[4] - a[0]) / 4, tol: .006, hint: 'Five orders have four gaps. Is there a shortcut?', steps: [`Gaps: ${a.slice(1).map((x, i) => x - a[i]).join(', ')}`, `Their sum is last minus first: $${a[4] - a[0]}$, and $${a[4] - a[0]}/4 = ${plain((a[4] - a[0]) / 4, 2)}$`] }; } },
    { s: 'How quiet is he?', make: r => { const n = r.int(4, 12), g = r.int(5, 40), f = n * g, s = r.int(10, 120); return { q: `A customer ordered on ${n + 1} days. Between the first and the last one lie ${f} days. The last one was ${s} days ago. What is his silence divided by his mean gap? Two decimals.`, num: s / g, tol: .006, hint: `${n + 1} days have ${n} gaps.`, steps: [`Mean gap: $${f}/${n} = ${g}$`, `$${s}/${g} = ${plain(s / g, 2)}$`] }; } },
    { s: 'The mean that jumps over holes', make: r => { const w = [1, 2, 4, 5, 7], v = w.map(() => r.int(2, 20) * 10), k = r.int(3, 4), true_ = w.map((x, i) => x > w[k] - 3 && x <= w[k] ? v[i] : 0), q = r.pick([0, 1]); return { q: `The table has no row for the weeks 3 and 6 (no sales):${small(['week', 'sales'], w.map((x, i) => [x, v[i]]))}${q ? `What is the <b>true</b> mean of the last three calendar weeks, at the end of week ${w[k]}? One decimal.` : `What does <code>avg(sales) OVER (ORDER BY week ROWS 2 PRECEDING)</code> show in week ${w[k]}? One decimal.`}`, num: q ? sum(true_) / 3 : mean(v.slice(k - 2, k + 1)), tol: .06, hint: q ? `Weeks ${w[k] - 2} to ${w[k]}, with zeros.` : 'ROWS counts rows, not weeks.', steps: q ? [`$${sum(true_)}/3 = ${plain(sum(true_) / 3, 1)}$`] : [`Rows of the weeks ${w.slice(k - 2, k + 1).join(', ')}`, `$(${v.slice(k - 2, k + 1).join(' + ')})/3 = ${plain(mean(v.slice(k - 2, k + 1)), 1)}$`] }; } },
    /* Part 4: 15-19 */
    { s: 'The number of the island', make: r => { let w = r.int(1, 3); const a = [w]; for (let i = 0; i < 6; i++) a.push(w += r.pick([1, 1, 2, 3])); const k = r.int(2, 6); return { q: `Orders came in the weeks ${a.join(', ')}. What is <code>week - row_number() OVER (ORDER BY week)</code> for week ${a[k]}?`, num: a[k] - k - 1, tol: .01, hint: 'Which row is it?', steps: [`Week ${a[k]} is row ${k + 1}`, `$${a[k]} - ${k + 1} = ${a[k] - k - 1}$`] }; } },
    { s: 'Count the islands', make: r => { let w = 1; const a = [w]; for (let i = 0; i < 8; i++) a.push(w += r.pick([1, 1, 1, 2, 4])); const n = new Set(a.map((x, i) => x - i)).size; return { q: `Orders came in the weeks ${a.join(', ')}. How many series of weeks without a break are there?`, num: n, tol: .01, hint: 'A new series begins after each jump larger than 1.', steps: [`Jumps larger than 1: ${n - 1}`, `Series: ${n}`] }; } },
    { s: 'The longest series', make: r => { let w = r.int(1, 5); const a = [w]; for (let i = 0; i < 10; i++) a.push(w += r.pick([1, 1, 1, 2, 3])); const m = {}; a.forEach((x, i) => m[x - i] = (m[x - i] || 0) + 1); const n = Math.max(...Object.values(m)); return { q: `Orders came in the weeks ${a.join(', ')}. How many weeks does the longest series have?`, num: n, tol: .01, hint: 'Cut the list after each jump.', steps: [`Lengths: ${Object.keys(m).sort((x, y) => x - y).map(k => m[k]).join(', ')}`, `The longest: ${n}`] }; } },
    { s: 'How many parcels?', make: r => { let w = 1; const a = [w]; for (let i = 0; i < 7; i++) a.push(w += r.int(0, 6)); const d = r.int(1, 4), n = 1 + a.slice(1).filter((x, i) => x - a[i] > d).length; return { q: `A customer orders on the days ${a.join(', ')}. Orders are joined if at most ${d} day${d > 1 ? 's' : ''} lie${d > 1 ? '' : 's'} between one and the next. How many parcels go out?`, num: n, tol: .01, hint: `A new parcel begins after each gap larger than ${d}.`, steps: [`Gaps: ${a.slice(1).map((x, i) => x - a[i]).join(', ')}`, `Larger than ${d}: ${n - 1}. Plus the first parcel: ${n}`] }; } },
    { s: 'Freight saved', make: r => { const o = r.int(50, 400) * 10, p = r.int(60, 95), k = Math.round(o * p / 100), f = r.int(6, 25); return { q: `${plain(o)} orders become ${plain(k)} parcels. Each parcel costs ${f} pounds. How many pounds are saved?`, num: (o - k) * f, tol: .01, hint: 'How many parcels fewer?', steps: [`$${o} - ${k} = ${o - k}$`, `$${o - k} \\cdot ${f} = ${(o - k) * f}$`] }; } },
    /* Part 5: 20-24 */
    { s: 'The price on that day', make: r => { const b = [1, r.int(5, 9), r.int(12, 18)], p = [r.int(5, 9), r.int(10, 14), r.int(15, 20)], d = r.pick([b[1] - 1, b[1], b[1] + 1, b[2] - 1, b[2], b[2] + 1]), i = b.filter(x => x <= d).length - 1; return { q: `${small(['valid_from', 'price'], b.map((x, j) => [day(x), p[j]]))}Which price belongs to an order of ${day(d)}?`, num: p[i], tol: .01, hint: 'The last beginning that is not after the order.', steps: [`Valid since ${day(b[i])}`, `Price ${p[i]}`] }; } },
    { s: 'Value with old prices', make: r => { const c = r.int(8, 20), a = r.int(4, 12), b = a + r.int(1, 5), O = [r.int(1, c - 1), c, r.int(c + 1, 28)], q = O.map(() => r.int(2, 20)), v = O.map((d, i) => q[i] * (d < c ? a : b)); return { q: `A product cost ${a} until 11:59 p.m. on ${day(c - 1)}, and ${b} from ${day(c)}. Orders: ${O.map((d, i) => `${q[i]} pieces on ${day(d)}`).join(', ')}. What is the total value?`, num: sum(v), tol: .01, hint: 'The new price is valid on its first day.', steps: [`$${v.join(' + ')} = ${sum(v)}$`] }; } },
    { s: 'Overlapping bookings', make: r => { const B = Array.from({ length: 4 }, () => { const s = r.int(6, 15); return [s, s + r.int(1, 5)]; }); let n = 0; for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) if (B[i][0] < B[j][1] && B[j][0] < B[i][1]) n++; return { q: `Four trucks want dock 3 (from, to), half-open: ${B.map(b => `[${b[0]}, ${b[1]})`).join(', ')}. How many <b>pairs</b> of bookings overlap?`, num: n, tol: .01, hint: 'There are six pairs. Test each one: $a_1 < b_2$ and $a_2 < b_1$.', steps: [`Pairs that overlap: ${n} of 6`] }; } },
    { s: 'Newest message', make: r => { const st = [10, 20, 30, 40], t = Array.from({ length: 7 }, (_, i) => [i + 1, r.pick([501, 502, 503]), `${String(8 + i).padStart(2, '0')}:${r.pick(['05', '20', '45'])}`, r.pick(st)]); t[0][1] = 501; t[1][1] = 502; t[2][1] = 503; const L = [501, 502, 503].map(k => t.filter(x => x[1] === k).at(-1)[3]), o = t.map(x => x); for (let i = 6; i > 0; i--) { const j = r.int(0, i); [o[i], o[j]] = [o[j], o[i]]; } return { q: `Messages about the packed pieces of three orders, not sorted:${small(['id', 'invoice', 'at', 'packed'], o)}Take only the newest message of each order. What is the sum of <code>packed</code>?`, num: sum(L), tol: .01, hint: 'For each invoice, the row with the latest time.', steps: [`501: ${L[0]}, 502: ${L[1]}, 503: ${L[2]}`, `Sum: ${sum(L)}`] }; } },
    { s: 'Rows after a weak join', make: r => { const z = [1, 2, 3], n = z.map(() => r.int(20, 300)), p = z.map(() => r.int(1, 4)); return { q: `Orders per zone: ${z.map((x, i) => `zone ${x}: ${n[i]}`).join(', ')}. The price list has ${p.map((x, i) => `${x} row${x > 1 ? 's' : ''} for zone ${i + 1}`).join(', ')}. You join only by the zone. How many rows do you get?`, num: sum(n.map((x, i) => x * p[i])), tol: .01, hint: 'Each order meets all price rows of its zone.', steps: [`$${n.map((x, i) => `${x} \\cdot ${p[i]}`).join(' + ')} = ${sum(n.map((x, i) => x * p[i]))}$`] }; } },
    /* Part 6: 25-27 */
    { s: 'Two starts', make: r => { const old = [[1, r.int(5, 60)], [2, r.int(5, 60)]], nw = [[2, r.int(5, 60)], [3, r.int(5, 60)]], up = r.pick([0, 1]), v = up ? old[0][1] + nw[0][1] + nw[1][1] : old[0][1] + old[1][1] + 2 * (nw[0][1] + nw[1][1]); return { q: `The table before:${small(['day', 'value'], old)}The new rows:${small(['day', 'value'], nw)}The load runs <b>twice</b>. It uses ${up ? '<code>INSERT … ON CONFLICT (day) DO UPDATE SET value = excluded.value</code>' : 'a simple <code>INSERT</code>, and the table has no key'}. What is the sum of <code>value</code> afterwards?`, num: v, tol: .01, hint: up ? 'Day 2 is replaced, day 3 is added. The second start changes nothing.' : 'Everything is added two times.', steps: [up ? `$${old[0][1]} + ${nw[0][1]} + ${nw[1][1]} = ${v}$` : `$${old[0][1]} + ${old[1][1]} + 2 \\cdot (${nw[0][1]} + ${nw[1][1]}) = ${v}$`] }; } },
    { s: 'Late rows', make: r => { const a = [r.int(60, 79), r.int(5, 12), r.int(2, 6), r.int(1, 2)], rest = 100 - sum(a), k = r.int(0, 3), n = r.int(10, 90) * 100, m = 100 - sum(a.slice(0, k + 1)); return { q: `Rows arrive on the same day (${a[0]}%), after 1 day (${a[1]}%), 2 days (${a[2]}%), 3 days (${a[3]}%) or later (${rest}%). Each night you load the last ${k} day${k === 1 ? '' : 's'} before today again, and today. The company has ${plain(n)} rows a month. How many do you miss?`, num: n * m / 100, tol: .01, hint: `Everything that arrives after more than ${k} day${k === 1 ? '' : 's'}.`, steps: [`Missed: ${m}%`, `$${n} \\cdot ${m / 100} = ${plain(n * m / 100)}$`] }; } },
    { s: 'Is it idempotent?', make: r => { const x = r.int(10, 60), a = r.int(2, 9), k = r.pick([0, 1, 2]), n = r.int(3, 6), c = r.int(20, 50), v = [Math.max(x, c), x + a * n, c][k]; return { q: `The stock is ${x}. This step runs ${n} times. What is the stock at the end?${code([`UPDATE s SET stock = max(stock, ${c})`, `UPDATE s SET stock = stock + ${a}`, `UPDATE s SET stock = ${c}`][k])}`, num: v, tol: .01, hint: ['After the first time, nothing changes any more.', 'Each time adds again.', 'It says how the stock should be.'][k], steps: [[`The larger of ${x} and ${c}: ${v}`, `$${x} + ${n} \\cdot ${a} = ${v}$`, `${c}, however often it runs`][k]] }; } },
    /* Part 7: 28-31 */
    { s: 'All steps must work', make: r => { const n = r.int(5, 40), p = r.pick([95, 98, 99, 99.5]); return { q: `A pipeline has ${n} independent steps. Each one works with ${p}%. How often does the whole pipeline work? In percent, one decimal.`, num: 100 * (p / 100) ** n, tol: .06, hint: 'Multiply (T4).', steps: [`$${plain(p / 100, 3)}^{${n}} = ${plain(100 * (p / 100) ** n, 1)}\\%$`] }; } },
    { s: 'With a second try', make: r => { const n = r.int(10, 40), f = r.pick([2, 3, 5]); return { q: `${n} independent steps. Each one fails with ${f}%. If it fails, it is started once more, and fails again with ${f}%. How often does the whole pipeline work? In percent, one decimal.`, num: 100 * (1 - (f / 100) ** 2) ** n, tol: .06, hint: 'First: with which probability does one step fail twice?', steps: [`Fails twice: $${f / 100}^2 = ${plain((f / 100) ** 2, 4)}$`, `$${plain(1 - (f / 100) ** 2, 4)}^{${n}} = ${plain(100 * (1 - (f / 100) ** 2) ** n, 1)}\\%$`] }; } },
    { s: 'The longest way', make: r => { const [a, b, c, d, e] = Array.from({ length: 5 }, () => r.int(3, 25)), f1 = a + c, f2 = b + d; return { q: `Minutes: A ${a}, B ${b}, C ${c}, D ${d}, E ${e}. C needs A. D needs B. E needs C and D. A and B start at 5:00, and steps can run at the same time. After how many minutes is E ready?`, num: Math.max(f1, f2) + e, tol: .01, hint: 'E waits for the later one of C and D.', steps: [`C is ready after ${f1}, D after ${f2}`, `$${Math.max(f1, f2)} + ${e} = ${Math.max(f1, f2) + e}$`] }; } },
    { s: 'What does a faster step bring?', make: r => { const [a, b, c, d] = Array.from({ length: 4 }, () => r.int(8, 30)), k = r.int(3, 7), L = x => Math.max(x + b, c) + d; return { q: `Way 1: A (${a} minutes), then B (${b}). Way 2: C (${c}). When both ways are finished, D (${d}) begins. You make A faster by ${k} minutes. How many minutes earlier is D ready?`, num: L(a) - L(a - k), tol: .01, hint: 'Calculate the end before and after.', steps: [`Before: $\\max(${a + b}, ${c}) + ${d} = ${L(a)}$`, `After: $\\max(${a - k + b}, ${c}) + ${d} = ${L(a - k)}$`, `Earlier by ${L(a) - L(a - k)}`] }; } }],
  quiz: [
    { q: 'You want each order together with the total of its country. What do you use?', opts: [['A window: sum(value) OVER (PARTITION BY country)', 'The order keeps its row, and the total stands beside it.'], ['GROUP BY country', 'Then the single orders are gone.'], ['ORDER BY country', 'This only sorts.']] },
    { q: 'Sales: 500, 400, 400, 300. What does <code>rank()</code> (largest first) give to the 300?', num: 4, tol: .01, hint: 'Three rows have more.', why: '1, 2, 2, 4. With dense_rank it would be 3.' },
    { q: 'Where can you filter by the result of a window function?', opts: [['In a query around it, for example after WITH', 'Windows are calculated after WHERE, GROUP BY and HAVING.'], ['In WHERE of the same query', 'At that moment, the window does not exist.'], ['Nowhere', 'One step later it is an ordinary column.']] },
    { q: 'The running total is 900 after row 12 and 640 after row 8. What is the sum of the rows 9 to 12?', num: 260, tol: .01, hint: 'One subtraction.', why: '900 − 640' },
    { q: 'What do you write to stop a running total exactly at the current row?', opts: [['ROWS UNBOUNDED PRECEDING, and an order without equal values', 'The default takes all rows with the same ORDER BY value.'], ['Nothing, it is the default', 'The default is RANGE, up to the current value.'], ['LIMIT 1', 'This cuts the result, not the window.']] },
    { q: 'In 40 of 60 weeks there were orders, on average 150 in such a week. What is the mean over all weeks?', num: 100, tol: .01, hint: '$40 \\cdot 150/60$', why: '6,000/60' },
    { q: 'Dates: week 3, 4, 5, 9, 10. What is week minus row number for week 10?', num: 5, tol: .01, hint: 'It is the fifth row.', why: '10 − 5 = 5. The first island has 2.' },
    { q: 'How do you change a price in a table?', opts: [['Add a row with a new valid_from', 'Old orders keep their old price.'], ['Overwrite the old price', 'Then you change the past of all reports.'], ['Make a new table for each year', 'Then every question over two years becomes difficult.']] },
    { q: 'Which condition finds two bookings $[a_1, b_1)$ and $[a_2, b_2)$ that overlap?', opts: [['$a_1 < b_2$ and $a_2 < b_1$', 'Each one begins before the other ends.'], ['$a_1 < a_2$ and $b_1 < b_2$', 'This is true for 1–2 and 5–6 too.'], ['$a_1 = a_2$', 'Only a special case.']] },
    { q: 'A load is idempotent. What does this mean?', opts: [['After two starts, the table looks as after one', '$f(f(x)) = f(x)$. So you can start it again without fear.'], ['It never fails', 'It can fail. But then you may simply start it again.'], ['It is very fast', 'Speed has nothing to do with it.']] },
    { q: 'What is the use of BEGIN and COMMIT around DELETE and INSERT?', opts: [['Both happen, or none', 'And nobody sees the moment between them.'], ['The load becomes faster', 'Sometimes it does, but this is not the reason.'], ['Double rows are removed', 'A key does this.']] },
    { q: '30 steps, each works with 98%. How often do all of them work? In percent, whole number.', num: 55, tol: .6, hint: '$0.98^{30}$', why: '54.5%. Good steps do not make a good chain by themselves.' },
    { q: 'Which test finds a join that loses or doubles rows?', opts: [['The total of the result = the total of the raw data', 'A sum does not depend on the grouping.'], ['The query runs without an error', 'It does so in both cases.'], ['The result has no NULL', 'Lost rows leave no NULL. They leave nothing.']] }],
  handoff: ['d6', 'Your pipeline can start itself, and it checks itself. But the script exists only on your laptop, in a folder with the names "final" and "final_2_new". Which version made the report of last Monday? D6 is about work that others can repeat: versions with Git, tests for your own code, and your first project on GitHub.'],
  figs: {
    window(b) { figure(b, 'Look through the window', 'Click a row. The coloured rows are those that its window can see.');
      const T = [[101, 'France', 3, 120], [102, 'Spain', 3, 80], [103, 'France', 4, 60], [104, 'France', 4, 100], [105, 'Spain', 5, 40], [106, 'France', 6, 90], [107, 'Spain', 6, 150], [108, 'France', 7, 30], [109, 'Spain', 7, 70], [110, 'Spain', 8, 20]], M = { all: ['OVER ()', () => true], part: ['OVER (PARTITION BY country)', (a, c) => a[1] === c[1]], run: ['OVER (PARTITION BY country ORDER BY day)', (a, c) => a[1] === c[1] && a[2] <= c[2]], rows: ['OVER (PARTITION BY country ORDER BY day, invoice ROWS 1 PRECEDING)', (a, c, i, k) => { const g = T.filter(x => x[1] === c[1]); return a[1] === c[1] && [0, 1].includes(g.indexOf(c) - g.indexOf(a)); }] };
      let m = 'part', k = 3; const host = el('<div class="scroll"></div>'), say = el('<p class="say" role="status"></p>'), val = i => sum(T.filter((a, j) => M[m][1](a, T[i], j, i)).map(a => a[3])),
        go = () => { host.innerHTML = `<table class="tight"><thead><tr><th>invoice</th><th>country</th><th>day</th><th>value</th><th>sum(value)</th></tr></thead><tbody>${T.map((a, i) => { const on = M[m][1](a, T[k], i, k); return `<tr data-i="${i}" style="cursor:pointer;${on ? 'background:color-mix(in srgb,var(--sky) 28%,transparent);' : ''}${i === k ? 'outline:2px solid var(--hot);outline-offset:-2px;' : ''}"><td>${a[0]}</td><td>${a[1]}</td><td>${a[2]} Oct</td><td>${on ? `<b>${a[3]}</b>` : a[3]}</td><td>${i === k ? `<b>${val(i)}</b>` : `<span style="color:var(--soft)">${val(i)}</span>`}</td></tr>`; }).join('')}</tbody></table>`; const s = T.filter((a, i) => M[m][1](a, T[k], i, k)).map(a => a[3]); say.innerHTML = `<code>sum(value) ${M[m][0]}</code><br>Invoice ${T[k][0]} sees ${s.length} row${s.length > 1 ? 's' : ''}: ${s.join(' + ')} = <b>${sum(s)}</b>.${m === 'run' && T[k][0] === 103 ? ' It also sees 104, because this has the same day.' : ''}`; };
      host.onclick = e => { const t = e.target.closest('tr[data-i]'); if (t) { k = +t.dataset.i; R.set(k + 1); go(); } }; const R = range('Row', { min: 1, max: 10, step: 1, value: k + 1 }, v => { k = v - 1; go(); }); b.append(host, say); controls(b, seg('Window', [['all', 'All rows'], ['part', 'Same country'], ['run', 'Up to this day'], ['rows', 'This row and one before']], m, v => { m = v; go(); }), R); go(); },
    weeks(b) { figure(b, 'The Netherlands, week by week', 'Bars: sales in thousand pounds. Line: mean of the last four.'); let k = 'rows'; const say = el('<p class="say" role="status"></p>'), d = plot(b, 300, w => { const full = k === 'cal', D = NLW.map((v, i) => [i, v]).filter(x => full || x[1] !== null).map(([i, v]) => [i, v || 0]), n = D.length, f = frame(w, 300, [-.7, n - .3, Array.from({ length: 6 }, (_, i) => Math.round(i * (n - 1) / 5)), full ? 'week that begins on' : 'row', i => full ? wk(D[i][0]).slice(2, 7) : i + 1], [-1, 34, [0, 10, 20, 30], '£ thousand'], 30), bw = Math.max(2, (f.X(1) - f.X(0)) * .7), M = D.map((_, i) => mean(D.slice(Math.max(0, i - 3), i + 1).map(x => x[1]))); return f.grid + D.map(([, v], i) => `<rect x="${f.X(i) - bw / 2}" y="${Math.min(f.Y(v / 1000), f.Y(0))}" width="${bw}" height="${Math.max(1, Math.abs(f.Y(v / 1000) - f.Y(0)))}" fill="var(--sky)"/>`).join('') + `<path d="${line(M.map((v, i) => [f.X(i), f.Y(v / 1000)]))}" fill="none" stroke="var(--hot)" stroke-width="2.5"/>`; }, 'Weekly sales to the Netherlands with a moving mean', true), go = () => { d(); const D = NLW.filter(v => v !== null); say.innerHTML = k === 'rows' ? `38 rows. Mean of the column: <b>£${fmt(sum(D) / 38)}</b>. The weeks stand close together, as if nothing was missing.` : `54 weeks, 16 of them with 0. Mean: <b>£${fmt(sum(D) / 54)}</b>. Now you see the summer hole in July.`; }; b.append(say); controls(b, seg('Table', [['rows', 'Only rows that exist'], ['cal', 'With a calendar']], k, v => { k = v; go(); })); go(); },
    stairs(b) { figure(b, 'Islands are pieces of a line', 'Each point is a week with orders. The number w − r is the same on the whole island.'); let c = 'Netherlands'; const say = el('<p class="say" role="status"></p>'), get = () => { const a = [...WEEKSON[c]].map((x, i) => x === '1' ? i + 1 : 0).filter(Boolean).map((w, i) => [w, i + 1]), g = {}; a.forEach(p => (g[p[0] - p[1]] ||= []).push(p)); return [a, Object.values(g)]; }, d = plot(b, 340, w => { const f = frame(w, 340, [0, 55, [1, 10, 20, 30, 40, 50], 'week w'], [0, 55, [0, 10, 20, 30, 40, 50], 'row r'], 30), [, G] = get(), L = Math.max(...G.map(g => g.length)); return f.grid + `<line x1="${f.X(0)}" y1="${f.Y(0)}" x2="${f.X(55)}" y2="${f.Y(55)}" stroke="var(--soft)" stroke-dasharray="4 5"/>` + G.map(g => { const c = g.length === L ? 'hot' : 'teal'; return `<line x1="${f.X(g[0][0])}" y1="${f.Y(g[0][1])}" x2="${f.X(g.at(-1)[0])}" y2="${f.Y(g.at(-1)[1])}" stroke="var(--${c})" stroke-width="2.5"/>` + g.map(p => `<circle cx="${f.X(p[0])}" cy="${f.Y(p[1])}" r="3.4" fill="var(--${c})"/>`).join(''); }).join(''); }, 'Row number against week number', true), go = () => { d(); const [a, G] = get(), L = G.reduce((x, g) => g.length > x.length ? g : x); say.innerHTML = `${c}: ${a.length} weeks with orders in ${G.length} islands. The longest has <b>${L.length}</b> weeks, with w − r = ${L[0][0] - L[0][1]}. In the last row, w − r = ${a.at(-1)[0] - a.at(-1)[1]}: so many weeks are missing until then.`; }; b.append(legend([['Longest island', 'var(--hot)'], ['Other islands', 'var(--teal)'], ['No week missing (dashed)', 'var(--soft)']]), say); controls(b, seg('Country', Object.keys(WEEKSON).map(x => [x, x]), c, v => { c = v; go(); })); go(); },
    merge(b) { figure(b, 'Wait a little, send less', 'Above: ten orders of customer 12720 since September. A frame is one parcel. Below: the freight of all orders.'); let d0 = 0; const say = el('<p class="say" role="status"></p>'), parts = d => { const P = []; CUST.forEach((x, i) => { if (i && x - CUST[i - 1] <= d) P.at(-1).push(x); else P.push([x]); }); return P; }, d = plot(b, 330, w => { const X = v => 20 + v / 100 * (w - 40), P = parts(d0), f = frame(w, 210, [-.4, 14.4, [0, 2, 4, 6, 8, 10, 12, 14], 'days d'], [0, 24, [0, 5, 10, 15, 20], '£ thousand'], 30), seen = {}; return `<line x1="20" x2="${w - 20}" y1="62" y2="62" stroke="var(--line)" stroke-width="2"/>` + P.map(p => `<rect x="${X(p[0]) - 10}" y="26" width="${X(p.at(-1)) - X(p[0]) + 20}" height="50" rx="8" fill="var(--hot)" fill-opacity=".14" stroke="var(--hot)"/>`).join('') + CUST.map(x => { const k = seen[x] = (seen[x] || 0) + 1; return `<circle cx="${X(x)}" cy="${62 - (k - 1) * 15}" r="6" fill="var(--navy)"/>`; }).join('') + [[0, '1 Sep'], [30, '1 Oct'], [61, '1 Nov'], [91, '1 Dec']].map(([x, t]) => `<text x="${X(x)}" y="96" font-size="12" text-anchor="${x ? 'middle' : 'start'}" style="fill:var(--soft)">${t}</text>`).join('') + `<g transform="translate(0 118)">${f.grid}${MERGE.map((m, i) => `<rect x="${f.X(i - .36)}" width="${f.X(.36) - f.X(-.36)}" y="${f.Y(m[1] / 1000)}" height="${f.Y(0) - f.Y(m[1] / 1000)}" fill="var(--${i === d0 ? 'hot' : 'sky'})"/>`).join('')}<line x1="${f.X(-.4)}" x2="${f.X(14.4)}" y1="${f.Y(FREIGHT0 / 1000)}" y2="${f.Y(FREIGHT0 / 1000)}" stroke="var(--ink)" stroke-dasharray="5 4"/></g>`; }, 'Orders of one customer joined into parcels, and the total freight', true), go = () => { d(); const [n, f] = MERGE[d0]; say.innerHTML = `d = ${d0}: 12720 gets <b>${parts(d0).length}</b> parcels for 10 orders. All customers: 1,887 orders in ${fmt(n)} parcels, freight £${fmt(f)}, <b>${fmt((1 - f / FREIGHT0) * 100)}%</b> less than one parcel per order (dashed).`; }; b.append(say); controls(b, range('Most days between two orders, d', { min: 0, max: 14, step: 1, value: d0 }, v => { d0 = v; go(); })); go(); },
    load(b) { figure(b, 'Start it again', 'Three days of sales. The load brings them into the table for the report.'); let m = 'add', raw, tab_, n; const D = ['Mon', 'Tue', 'Wed'], host = el('<div></div>'), say = el('<p class="say" role="status"></p>'), reset = () => { raw = [120, 90, 150]; tab_ = []; n = 0; }, up = v => { n++; if (m === 'half') { tab_ = [0, 1].map(i => [i, raw[i]]); } else if (m === 'add') tab_ = [...tab_, ...raw.map((x, i) => [i, x])]; else tab_ = raw.map((x, i) => [i, x]); go(); }, row = el('<div class="row"></div>'), go = () => { const R = sum(raw), T = sum(tab_.map(x => x[1])), cell = (t, c) => `<div style="padding:.45rem .7rem;border-radius:8px;background:color-mix(in srgb,var(--${c}) 24%,transparent)">${t}</div>`; host.innerHTML = `<div style="display:grid;grid-template-columns:1fr 1fr;gap:1rem;min-height:13.5rem;align-items:start"><div style="display:grid;gap:.4rem"><b>Raw: ${R}</b>${raw.map((x, i) => cell(`${D[i]}: ${x}`, 'sky')).join('')}</div><div style="display:grid;gap:.4rem;grid-template-columns:repeat(auto-fill,minmax(5.6rem,1fr))"><b style="grid-column:1/-1">Report: ${T}</b>${tab_.map(([i, x], j) => cell(`${D[i]}: ${x}`, tab_.findIndex(y => y[0] === i) !== j ? 'hot' : 'teal')).join('')}</div></div>`; say.innerHTML = !n ? 'The table for the report is still empty.' : T === R ? `${n} start${n > 1 ? 's' : ''}. The report is <b>right</b>.` : tab_.length > 3 ? `${n} starts. The report shows ${T} and not ${R}. <b>No error message.</b>` : `The report shows ${T}, but the raw data have ${R}. <b>Start the load again.</b>`; };
      reset(); for (const [t, f] of [['Start the load', () => up()], ['A late order arrives (Mon, 40)', () => { raw = [160, 90, 150]; go(); }], ['Empty the table', () => { reset(); go(); }]]) { const x = el(`<button type="button">${t}</button>`); x.onclick = f; row.append(x); } b.append(host, say); controls(b, seg('The load', [['add', 'INSERT'], ['set', 'Delete and write']], m, v => { m = v; reset(); go(); })); b.append(row); go(); },
    dag(b) { figure(b, 'From five o\'clock to the report', 'Change the minutes. The red steps are the longest way.'); const T = [['Orders', 10, []], ['Prices', 4, []], ['Stock', 12, []], ['Clean orders', 8, [0]], ['Join prices', 5, [1, 3]], ['Clean stock', 6, [2]], ['Forecast', 20, [4]], ['Order proposal', 4, [5, 6]]], say = el('<p class="say" role="status"></p>'), calc = () => { const F = []; T.forEach(([, d, p], i) => { const s = Math.max(0, ...p.map(j => F[j][1])); F[i] = [s, s + d]; }); const C = new Set(); let v = 7; while (v !== undefined) { C.add(v); v = T[v][2].find(j => F[j][1] === F[v][0]); } return [F, C]; }, d = plot(b, 300, w => { const [F, C] = calc(), L = w < 500 ? 104 : 124, end = Math.max(60, F[7][1]), X = v => L + v / end * (w - L - 14); return [0, 15, 30, 45, 60, 75].filter(v => v <= end).map(v => `<line x1="${X(v)}" x2="${X(v)}" y1="8" y2="268" stroke="var(--line)"/><text x="${X(v)}" y="288" text-anchor="middle" font-size="12" style="fill:var(--soft)">${5 + Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}</text>`).join('') + T.map(([n], i) => `<text x="${L - 8}" y="${29 + i * 32}" text-anchor="end" font-size="13">${n}</text><rect x="${X(F[i][0])}" y="${12 + i * 32}" width="${Math.max(2, X(F[i][1]) - X(F[i][0]))}" height="24" rx="5" fill="var(--${C.has(i) ? 'hot' : 'sky'})"/>`).join(''); }, 'Start and end of eight steps', true), go = () => { d(); const [F, C] = calc(), m = F[7][1]; say.innerHTML = `Ready at <b>${5 + Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}</b>. The longest way: ${[...C].reverse().map(i => T[i][0]).join(' → ')}, ${m} minutes.`; }; b.append(legend([['On the longest way', 'var(--hot)'], ['Has time', 'var(--sky)']]), say); controls(b, ...[['Forecast', 6, 40], ['Stock', 2, 45], ['Prices', 4, 30]].map(([n, i, max]) => { const j = n === 'Forecast' ? 6 : n === 'Stock' ? 2 : 1; return range(n + ', minutes', { min: 2, max, step: 1, value: T[j][1] }, v => { T[j][1] = v; go(); }); })); go(); }
  } };
}
