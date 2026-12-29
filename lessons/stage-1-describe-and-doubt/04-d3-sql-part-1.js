/* D3: SQL, part 1. Real export orders of a British online shop (source `ret`), in SQLite inside the page (sql/run.js).
   The numbers in X were calculated with the same database. /tools has no copy of them: every solution below gives them again. */
{ const R = String.raw,
  small = (cols, rows) => `<div class="scroll mini-t"><table class="grid"><thead><tr>${cols.map((c, i) => `<th${typeof rows[0]?.[i] === 'number' ? ' class="n"' : ''}>${c}</th>`).join('')}</tr></thead><tbody>${rows.map(x => `<tr>${x.map(v => `<td${typeof v === 'number' ? ' class="n"' : ''}>${v === null ? '<i class="null">NULL</i>' : v}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,
  code = s => `<pre class="show">${s.trim().replace(/&/g, '&amp;').replace(/</g, '&lt;')}</pre>`,
  plain = (x, d = 0) => fmt(x, d).replace(/,/g, '').replace('−', '-'),
  X = { orders: 2406, lines: 46431, none: 73, credit: 464, total: 1559942, goods: 1523871, post: 73150, hand: -4199, back: -32881, wrong: 700, right: 207, lost: 18, never: 244, freight: 28523, fan: 555907, perLine: 33.6, perOrder: 648.35, dup: 195 },
  sum = a => a.reduce((x, y) => x + y, 0),
  LAND = ['Japan', 'Spain', 'Italy', 'France', 'Norway'],
  ABC = ['A', 'B', 'C', 'D', 'E'],
  P = (n, k) => { let h = 1, m = k; while (m < n) { m *= k; h++; } return h; },
  lg = n => Math.ceil(Math.log2(n)),
  t3 = v => v === null ? 'unknown' : v ? 'true' : 'false',
  /* small order tables for the exercises: [invoice, customer, value] */
  mini = (r, n, gaps = 0) => { const a = Array.from({ length: n }, (_, i) => [101 + i, r.pick(ABC.slice(0, 4)), r.int(2, 30) * 10]); for (let i = 0; i < gaps; i++) a[r.int(0, n - 1)][1] = null; return a; };
Lessons.d3 = { code: 'D3', title: 'SQL, part 1', cpim: null, lead: 'In a company, the orders do not come to you as a file. They live in a database, and SQL is the language to ask it questions. You will work with 46,431 real order lines, answer the questions of an export manager, and learn to see when a query runs without an error and is still wrong.', strands: [],
  days: [['Ask a table a question', ['why', 'four', 'select', 'where', 'sort', 'drill1'], 65, 'You will meet a real database of export orders, and get your first answers from it.'],
    ['Unknown is not zero', ['none', 'three', 'case', 'revenue', 'drill2'], 60, 'You will see why SQL has three answers to a yes-or-no question, and what "sales" really means in this file.'],
    ['One row per group', ['group', 'steps', 'having', 'counts', 'drill3'], 60, 'You will turn thousands of rows into one line per country, and learn in which order a query really works.'],
    ['Two tables in one query', ['join', 'onwhere', 'anti', 'notin', 'drill4'], 65, 'You will join tables, keep the rows without a partner, and find a query that returns nothing by mistake.'],
    ['A question inside a question', ['cte', 'fanout', 'share', 'again', 'drill5'], 70, 'You will build long questions from short steps, and repair a freight bill that is wrong by a factor of 19.'],
    ['Rules that the table keeps', ['once', 'keys', 'refuse', 'whole', 'drill6'], 55, 'You will design a table that does not accept wrong rows, instead of cleaning them later.'],
    ['Why is it slow?', ['scan', 'halves', 'index', 'useless', 'price', 'report', 'drill7'], 70, 'You will derive why an index makes a search a thousand times faster, when it does not help, and write a report for the manager.']],
  sections: [
  /* ================= Part 1: Ask a table a question ================= */
  { id: 'why', lens: 'sc', title: 'The export manager has a question', html: R`
<p>A company in England sells gifts through the internet, mostly to small shops. You work for its export manager. On Monday morning she asks: "How many orders came from Japan? Which countries send a lot of goods back? And do we earn enough to pay for the freight?"</p>
<p>In D2 somebody gave you a CSV file, and you worked with your own copy. This time nobody sends a file, and there is a good reason. The orders are in a [[database::A program that stores tables, answers questions about them, and lets many people read and write at the same time]], and hundreds of people read and write there at the same moment. If each of them had a copy, there would be hundreds of different truths by the evening. So the data stay where they are, and the question travels. You send one sentence, and only the answer comes back, even if the table has a billion rows.</p>
<p>This changes how you must think. In D1 you wrote loops: take the first row, do something, take the next one. Here you only describe <b>what</b> you want, and the database finds the way itself. The idea is from 1970. Edgar Codd, a mathematician at IBM, proposed to keep all data in simple tables and to protect the users from knowing how the machine stores them. {{cod}} The language that grew out of this idea is [[SQL::Structured Query Language, the standard language for asking questions to databases with tables]]. Almost every ERP, WMS and TMS has it inside.</p>
<p>There is a price for this comfort, and it will be the main thread of the lesson. A language that hides the way also hides what goes wrong on the way. A wrong comma is reported at once. A wrong thought gives you a clean table with a wrong number. So in each part you will learn one new piece of SQL, and with it the mistake that it does not report.</p>
<p>This lesson has a real database, SQLite, running inside the page. Nothing you do can break it: every time you press Run, you get a fresh copy.</p>
<div data-ask="0"></div>` },
  { id: 'four', lens: 'data', title: 'Four tables', html: R`
<p>Before you ask a question, you must know what the tables contain. The data are real. They are all orders from outside the United Kingdom that this shop received between December 2010 and December 2011. {{ret}} Two columns are invented for this lesson, because the original has nothing about transport: the <b>zone</b> of a country, and the <b>freight</b> for one order, in pounds. In the figure, point at the columns and find out which tables are connected, and by what.</p>
<div data-fig="schema"></div>
<p>In D2 you learned the first question for every table: what is one row? An order is one document with one customer and one day. A line is one product on one order. When you know what a row is, you also know what identifies it. A [[primary key::The column, or the columns together, that identify each row of a table. No value appears twice, and none is missing]] identifies each row: <code>invoice</code> in orders, <code>code</code> in products. A [[foreign key::A column whose values are keys of another table. It connects the two tables]] points to the key of another table. <code>lines.invoice</code> says to which order the line belongs. So the connections in the figure are not drawn by somebody for decoration. They are sentences about the business.</p>
<p>Why four tables and not one large sheet, which would be easier to read? Because then the name "Rabbit night light" would stand in 163 rows, and one day somebody would change it in half of them. A database is built for change, and a sheet is built for reading. Part 6 comes back to this.</p>
<div data-ask="1"></div>` },
  { id: 'select', lens: 'tech', title: 'SELECT and FROM', html: R`
<p>The shortest question has two parts: <code>FROM</code> says which table you want to look at, and <code>SELECT</code> says which of its columns you want to see.</p>
${code(`SELECT invoice, day, country
FROM orders
LIMIT 5;`)}
<p>Read it aloud: "from the orders, give me the invoice, the day and the country, but only five rows". SQL was made to be read like this, and a query that you cannot read aloud is usually a query that you do not understand yet.</p>
<p><code>SELECT *</code> gives all columns. That is good for a first look, and bad in a program: when somebody adds a column, your program gets something it does not expect. <code>LIMIT 5</code> stops after five rows. Use it whenever you meet a new table, because you do not know yet how large it is.</p>
<p>A column can also be calculated, row by row, and <code>AS</code> gives it a name. It is the same idea as a new column in pandas, but nothing is stored. The table stays as it is, and only your answer has one more column.</p>
<div data-run="0"></div>` },
  { id: 'where', lens: 'data', title: 'WHERE keeps the rows you need', html: R`
<p>Usually you do not want all rows. <code>WHERE</code> asks a question to every row and keeps the rows with the answer "yes". You know this from pandas as a filter, and only the spelling is new:</p>
<div class="scroll"><table><thead><tr><th>Condition</th><th>Meaning</th></tr></thead><tbody>
<tr><td><code>country = 'Japan'</code></td><td>Exactly this text. Text stands in <b>single</b> quotes</td></tr>
<tr><td><code>quantity &gt;= 100</code></td><td>Also <code>&lt;</code>, <code>&lt;=</code>, <code>&gt;</code>, and <code>&lt;&gt;</code> for "not equal"</td></tr>
<tr><td><code>day BETWEEN '2011-11-01' AND '2011-11-30'</code></td><td>Both ends are included</td></tr>
<tr><td><code>country IN ('Spain', 'Portugal')</code></td><td>One of a list</td></tr>
<tr><td><code>invoice LIKE 'C%'</code></td><td>Begins with C. The sign <code>%</code> stands for any text</td></tr></tbody></table></div>
<p>The days are stored as text in the form 2011-11-30, and this is no accident. Because the date is written from the largest unit to the smallest, the order of the alphabet is also the order of time, and the database can compare dates as if they were words. With 30/11/2011 it could not, and you had this trouble in D2.</p>
<p>Now put two conditions together, and the first silent mistake appears. AND binds more strongly than OR, as multiplication binds more strongly than addition. The manager wants the orders of Germany and France since 1 November. A colleague writes "Germany or France and since November", as he would say it. The database reads "Germany, or (France and since November)", and returns every German order of the year. In a conversation, people understand what you mean. A database does what you have written. So use brackets whenever AND and OR meet. Run the first version, look for the wrong rows, and then repair it.</p>
<div data-run="1"></div>
<div data-ask="2"></div>` },
  { id: 'sort', lens: 'data', title: 'A table has no order', html: R`
<p>Which row is the first one in a table? The question sounds easy, and it has no answer. A table is a <b>set</b> of rows, and a set has no order, as you know from T1. The manual of SQLite says it plainly: without <code>ORDER BY</code>, the order of the result is undefined. {{sqs}} Often the rows come in the order in which they were stored, and people get used to it. Then, after an update or on a larger computer, they suddenly do not. So if the order matters for you, say it:</p>
${code(`SELECT invoice, day, time
FROM orders
WHERE country = 'Japan'
ORDER BY day DESC, time DESC
LIMIT 3;`)}
<p><code>DESC</code> means from large to small. If two rows have the same day, the second column decides. This is more than cosmetics as soon as you cut the list. If you write "top 10" and rows 10 and 11 are equal, the database may give you either of them, today one and tomorrow the other. Add one more column, so that the order is unique.</p>
<div data-run="2"></div>
<p>Look at the result with the eyes of somebody who knows the business. Among the largest amounts there is a "product" with the code <code>M</code>, one piece for 4,161.06 pounds, and it is there twice. A gift shop does not sell such a thing. The query is right and the row is strange, so the question is about the data. Keep it in mind. You will find out in Part 2.</p>` },
  { id: 'drill1', lens: 'data', title: 'Practice: read a query', html: R`<p>Read the query, do its work by hand, and give the number. A person who can do this finds mistakes that the computer does not report.</p><div data-drills="0-4"></div>` },
  /* ================= Part 2: Unknown is not zero ================= */
  { id: 'none', lens: 'data', title: 'Seventy-three orders without a customer', html: R`
<p>The table has ${fmt(X.orders)} orders. You ask for the orders of customer 12583 and get 18. Then you ask for all orders of <b>other</b> customers, <code>customer &lt;&gt; '12583'</code>, and get 2,315. Every order belongs to this customer or to another one, so the two numbers must give the total. Add them and check.</p>
<div data-ask="3"></div>
<p>The missing ${X.none} orders have no customer code. Their cell contains [[NULL::The sign for "no value here". It is not zero and not an empty text. It means unknown or not given]], which is neither the number 0 nor an empty text. It means that we do not know. The difference to zero is important, because zero is knowledge. If the stock is 0, somebody has looked and found nothing. If it is NULL, nobody has looked.</p>
<p>Now find these orders. The natural idea is <code>WHERE customer = NULL</code>. Try it, look at how many rows you get, and then use the right form.</p>
<div data-run="3"></div>` },
  { id: 'three', lens: 'math', title: 'Three answers: true, false, unknown', html: R`
<p>Why does <code>= NULL</code> find nothing, although the 73 rows are there? You can learn the special form by heart, but then the next surprise will hit you again. It is better to follow the thought behind it once.</p>
<p>Is an unknown customer equal to 12583? Perhaps he is. Is he different from 12583? Perhaps he is that, too. So the honest answer to both questions is neither yes nor no, and SQL calls it <b>unknown</b>. Even <code>NULL = NULL</code> is unknown, because two unknown customers need not be the same person. {{pgn}}</p>
<p>From this one idea everything else follows. When unknown meets AND, OR or NOT, ask one question: <b>could the missing value still change the result?</b> Take "false AND unknown". Whatever the unknown part is, one part is already false, so the whole is <b>false</b>. Take "true AND unknown". Now it depends on the missing value, so the whole is <b>unknown</b>. For "true OR unknown", one part is enough, so it is <b>true</b>. And the opposite of "I do not know" is still "I do not know", so NOT unknown is <b>unknown</b>.</p>
<p>Try the conditions in the figure. For each one, say before you press it which of the six rows will stay.</p>
<div data-fig="logic"></div>
<div class="key"><p><b><code>WHERE</code> keeps a row only if the answer is true.</b> False and unknown are both thrown away, without a message.</p></div>
<p>Now the puzzle is solved. For the 73 orders, both questions had the answer "unknown", so the rows were in neither result. In normal logic, "A or not A" is always true. In SQL it is not. Computer scientists have argued about this third value for decades, and there is even a proof that SQL could do without it. {{gua}} But every database you will meet works like this, so you must know it. In practice it means that whenever you split a table into "these" and "the others", you should count both parts and compare the sum with the whole.</p>
<div data-ask="4"></div>` },
  { id: 'case', lens: 'tech', title: 'CASE: sort rows into boxes', html: R`
<p>Two small tools help with special values. <code>COALESCE(a, b)</code> gives the first value that is not NULL. <code>CASE</code> is the <code>if</code> of SQL: it checks the conditions from top to bottom and takes the first one that is true.</p>
${code(`SELECT invoice,
       COALESCE(customer, 'no code') AS customer,
       CASE WHEN invoice LIKE 'C%' THEN 'credit note'
            ELSE 'order' END AS kind
FROM orders;`)}
<p><code>COALESCE</code> is convenient, and just for this reason it is dangerous. If you replace an unknown quantity by 0, you say "nothing was sold". Perhaps somebody only forgot to type it. The word "no code" is honest, because everybody sees that something is missing. The number 0 is a claim, and after the replacement nobody can see any more that you made it up.</p>
<p><code>CASE</code> becomes powerful together with <code>sum</code>. You add up only the rows that you want, and you can do this for several boxes at once:</p>
${code(`SELECT sum(CASE WHEN country = 'Japan' THEN 1 ELSE 0 END) AS japan,
       sum(CASE WHEN country = 'Spain' THEN 1 ELSE 0 END) AS spain
FROM orders;`)}
<p>Why does a sum give a count here? Each row adds a 1 or a 0, so the sum counts the ones. This is the indicator idea from T1 and T4: a count is a sum of ones.</p>` },
  { id: 'revenue', lens: 'sc', title: 'What are "sales"?', html: R`
<p>With these tools you can answer a question that sounds like the easiest one of all. The manager wants the sales of the year, and it looks like one line: <code>sum(quantity * price)</code>. The result is ${fmt(X.total)} pounds. The query is correct, but this does not yet mean that the answer is.</p>
<p>Before you send a number, ask what is inside. The strange product with the code M has already warned you. In this company the table <code>lines</code> contains more than goods:</p>
<ul><li><code>POST</code> and <code>C2</code>: postage that the customer pays</li><li><code>M</code> and <code>D</code>: corrections and discounts, typed by hand</li><li>Invoices that begin with <code>C</code>: [[credit notes::A document that cancels an invoice or a part of it. The customer gets the money back]]. Their quantities are negative</li></ul>
<p>So the strange "product" for 4,161.06 pounds was a correction by hand. It was booked twice, and later a credit note took both away again. Separate the parts with <code>CASE</code>, and then compare your result with the figure, which shows how the goods become the total.</p>
<div data-run="4"></div>
<div data-fig="bridge"></div>
<p>The total is larger than the goods, and the reason is postage, not products. Which number is the right one? None of them is "wrong". Finance needs the total, because it is the money. The warehouse needs the goods. A comparison of countries should use goods minus credits. Trouble starts when two people use the same word for two different numbers, and both can prove that they are right. This is the same situation as with the four meanings of "demand" in S3. So write the definition beside the number, or better, into the query, where nobody can lose it.</p>
<div data-essay="0"></div>` },
  { id: 'drill2', lens: 'math', title: 'Practice: unknown values', html: R`<div data-drills="4-8"></div>` },
  /* ================= Part 3: One row per group ================= */
  { id: 'group', lens: 'data', title: 'GROUP BY: one row per country', html: R`
<p>The second question of the manager was about countries. You know the move from D2: split the rows into groups, calculate something for each group, put the results together. When the question contains the word "per", you need <code>GROUP BY</code>.</p>
${code(`SELECT country, count(*) AS orders, min(day) AS first_day
FROM orders
GROUP BY country
ORDER BY orders DESC;`)}
<p>As in pandas, the meaning of a row changes. Before, a row was an order. Now it is a country. From this one sentence you can derive the most important rule of <code>GROUP BY</code>. If a row is a country, every column after <code>SELECT</code> must have <b>one</b> value per country. Either it is in <code>GROUP BY</code>, or it stands inside a function such as <code>sum</code>, <code>count</code>, <code>avg</code>, <code>min</code> or <code>max</code>, which makes one value out of many.</p>
<p>What happens if you break the rule and write <code>SELECT country, day, count(*) … GROUP BY country</code>? Germany has 603 orders on many days. Which day should the database show? Most databases refuse with an error, and they are right, because the question has no answer. SQLite does not refuse. It takes the day of any row of the group, and says so in its manual. {{sqs}} This is more dangerous than an error, because the result looks completely normal.</p>
<div data-run="5"></div>` },
  { id: 'steps', lens: 'tech', title: 'The order in which a query works', html: R`
<p>A query is written in one order and works in another. If you know the second order, you can explain most error messages that beginners get, and you never have to learn them one by one. Go through the steps in the figure. At each step, look at two things: how many rows are left, and what one row is.</p>
<div data-fig="pipe"></div>
<p>Now two rules follow directly. The first one is that <b><code>WHERE</code> comes before the groups</b>. At this moment there are no counts yet, so <code>WHERE count(*) &gt; 50</code> asks for something that does not exist. The second one is that <b><code>SELECT</code> comes almost last</b>, although it is written first. So a name that you give there with <code>AS</code> is not yet known in <code>WHERE</code>. Some databases make an exception for <code>GROUP BY</code> and <code>HAVING</code>, others do not. <code>ORDER BY</code> comes later and always knows it.</p>
<p>You may object that the database promised to find its own way. It does. It may really work in another order, if it finds a faster one. But the result is always the same as if it had followed these steps. So the steps tell you what a query <b>means</b>, and not what the machine does. For understanding a result, the meaning is what you need. In Part 7 you will look at the machine.</p>
<div data-ask="5"></div>` },
  { id: 'having', lens: 'data', title: 'WHERE for rows, HAVING for groups', html: R`
<p>Which countries send a lot back? First count the credit notes per country, with the sum of ones from Part 2. Then divide by the number of orders, because a large country has more of everything. And there is a third step that beginners forget. Remove the small countries, because in T4 you saw what small numbers do. With 5 orders, one credit note makes 20%, and the country stands at the top of the list by luck.</p>
<p>"Only countries with at least 50 documents" is a condition on a <b>group</b>. From the steps you know that <code>WHERE</code> cannot do it, because the groups do not exist yet when it works. It belongs into [[HAVING::A condition on groups. It works after GROUP BY, while WHERE works on single rows before it]].</p>
<div data-run="6"></div>
<p>Some conditions could stand in both places, for example <code>country &lt;&gt; 'Unspecified'</code>. The result is the same. Put such a condition into <code>WHERE</code>, because there it removes the rows early, and the database has less to add up.</p>
<div data-ask="6"></div>` },
  { id: 'counts', lens: 'math', title: 'Three ways to count, two ways to divide', html: R`
<p>How many customers do we have abroad? Three expressions look alike and give three numbers:</p>
<div class="scroll"><table><thead><tr><th>Expression</th><th>Counts</th><th class="n">Here</th></tr></thead><tbody>
<tr><td><code>count(*)</code></td><td>rows</td><td class="n">2,406</td></tr><tr><td><code>count(customer)</code></td><td>rows in which the customer is not NULL</td><td class="n">2,333</td></tr><tr><td><code>count(DISTINCT customer)</code></td><td>different customers</td><td class="n">422</td></tr></tbody></table></div>
<p>All three are correct counts, and they count different things. The first asks for documents, the second for documents whose customer we know, and only the third for customers. The difference between the first two is the 73 orders from Part 2 again. In a report, all three could be printed under the title "customers", and no program would complain.</p>
<p>The same care is needed with averages. <code>avg(x)</code> skips NULL, so it divides by <code>count(x)</code> and not by <code>count(*)</code>. If an empty cell really means zero, the average is too high. There is also a trap in the division itself. In SQLite and PostgreSQL, <code>146 / 603</code> is 0. Both numbers are whole, so the result is cut to a whole number. Write <code>100.0 * 146 / 603</code>. The point makes it a decimal number.</p>
<p>Now a deeper question. What is the average value of an order? A colleague writes <code>SELECT avg(quantity * price) FROM lines</code> and gets ${X.perLine} pounds. Before you read on, say what one row of <code>lines</code> is. His number is the average value of a <b>line</b>, and an order has about 19 lines. An average always divides by the number of rows, so the rows must be the things that you want to average over. You must first bring the table to one row per order, and then take the average. In SQL this needs a question inside a question. You learn it in Part 5, and the answer there is about ${fmt(X.perOrder, 0)} pounds.</p>
<div data-ask="7"></div>` },
  { id: 'drill3', lens: 'data', title: 'Practice: groups', html: R`<div data-drills="8-12"></div>` },
  /* ================= Part 4: Two tables in one query ================= */
  { id: 'join', lens: 'data', title: 'JOIN … ON', html: R`
<p>The third question was about freight. The price is in the table <code>countries</code>, and the orders are in <code>orders</code>. This is the cost of storing every fact only once: before you can use two facts together, you must bring them together. A join does this. <code>ON</code> says which rows belong together, and the short names <code>o</code> and <code>c</code> save typing:</p>
${code(`SELECT o.invoice, o.country, c.zone, c.freight
FROM orders AS o
JOIN countries AS c ON c.country = o.country;`)}
<p>You know the danger from D2: an inner join drops rows without a partner, silently. So count before and after.</p>
<div class="scroll"><table><thead><tr><th>Query</th><th class="n">Rows</th></tr></thead><tbody><tr><td><code>orders</code></td><td class="n">2,406</td></tr><tr><td><code>orders JOIN countries</code></td><td class="n">2,388</td></tr><tr><td><code>orders LEFT JOIN countries</code></td><td class="n">2,406</td></tr></tbody></table></div>
${X.lost} orders are gone. Their country is "European Community" or "Unspecified", and these are not in the list of countries. With <code>LEFT JOIN</code> every order stays, and the columns of <code>countries</code> are NULL where there is no partner. Which join is the right one? For a correct sum of freight, neither of them, because the freight of these orders is simply unknown. But the left join shows you the hole, and the inner join hides it. Somebody has to find out where these parcels went, and he can only do it if he knows that they exist.
<div data-run="7"></div>` },
  { id: 'onwhere', lens: 'tech', title: 'A condition in the wrong place', html: R`
<p>A left join keeps everything on the left side, and you may think that the problem is solved. One line later you can lose it again. The manager wants a list of <b>all</b> countries with their number of orders in December 2011. Countries without orders should show 0. So you start from <code>countries</code>, use <code>LEFT JOIN</code>, and add a condition for the day. But where, in <code>ON</code> or in <code>WHERE</code>? In English both sound the same. Compare them in the figure, and watch Malta and Romania.</p>
<div data-fig="onwhere"></div>
<p>To understand the difference, follow the steps from Part 3. The join happens first. A country without a matching order gets NULL in all columns of the order. If the condition is in <code>WHERE</code>, it comes afterwards and asks: is NULL at least 2011-12-01? The answer is unknown, and the row is thrown away. The left join has become an inner join. If the condition is in <code>ON</code>, it only decides which orders are partners. The country stays.</p>
<p>You did not have to learn a new rule for this. It follows from two old ones, the order of the steps and the third answer. With the full tables, the version with <code>ON</code> gives 37 countries and the version with <code>WHERE</code> only 20. There is no error message.</p>
<div class="key"><p>In a left join, conditions on the <b>right</b> table belong into <code>ON</code>. Count <code>count(o.invoice)</code>, not <code>count(*)</code>: a country without orders still has one row.</p></div>
<div data-ask="8"></div>` },
  { id: 'anti', lens: 'data', title: 'Who is missing?', html: R`
<p>Some of the best questions are about things that are <b>not</b> there. Which products did nobody order? Which customers have not come back? A table contains only what happened, so how can it tell you what did not happen? You need a second table that says what could have happened, for example the list of all products, and then you compare the two. Keep everything on the left, and then keep only the rows that found no partner. This is called an [[anti-join::Rows of one table that have no partner in another table. Often written as a left join with IS NULL]].</p>
${code(`SELECT c.country
FROM countries AS c
LEFT JOIN orders AS o ON o.country = c.country
WHERE o.invoice IS NULL;`)}
<p>Here the condition stands in <code>WHERE</code>, and after the last section you should ask whether this is a mistake. This time it is right. We <b>want</b> to look at the rows after the join, and the NULL is exactly the sign that we are looking for. The result is New Zealand and Romania. We have a freight price for them, and no order in the whole year.</p>
<div data-ask="9"></div>` },
  { id: 'notin', lens: 'math', title: 'A query that returns nothing', html: R`
<p>There is a second way to ask who is missing, and it reads much more naturally. How many customers have never had a credit note? A query in brackets can serve as a list, so this looks right:</p>
${code(`SELECT DISTINCT customer
FROM orders
WHERE customer NOT IN (SELECT customer
                       FROM orders
                       WHERE invoice LIKE 'C%');`)}
<p>The result has <b>0 rows</b>. It would mean that every customer has sent something back. Do you believe it? Stop here and try to find the reason, because you already have everything that you need for it.</p>
<p>Suppose the list is 12431, 12662, NULL. Then "customer NOT IN list" means:</p>
$$x \neq 12431 \;\text{ AND }\; x \neq 12662 \;\text{ AND }\; x \neq \text{NULL}$$
<p>The last part is unknown for <b>every</b> customer $x$. And you know from Part 2: true AND unknown is unknown, false AND unknown is false. The result can never be true. So one single NULL in the list is enough to make the whole answer empty. In our table, 18 credit notes have no customer code.</p>
<div data-run="8"></div>
<p>This example shows the character of SQL better than any other. Toni Taipalus and his colleagues examined more than 33,000 queries written by students. They gave logical errors like this one a class of their own: the query runs, and it answers another question. {{tai}} A database reports every wrong comma. It never reports a wrong thought. Only an expectation of yours can do that. You must know, before you press Run, that the result cannot be zero.</p>` },
  { id: 'drill4', lens: 'data', title: 'Practice: joins', html: R`<div data-drills="12-16"></div>` },
  /* ================= Part 5: A question inside a question ================= */
  { id: 'cte', lens: 'tech', title: 'WITH: one step after the other', html: R`
<p>In Part 3 we could not calculate the average value of an order, because it needs two steps: first the value of each order, then the average. <code>WITH</code> gives a name to the result of the first step. The second step uses it like a table. This is called a [[CTE::Common table expression. A named intermediate result at the beginning of a query, written with WITH]].</p>
${code(`WITH value AS (
  SELECT invoice, sum(quantity * price) AS amount
  FROM lines
  GROUP BY invoice
)
SELECT count(*), avg(amount)
FROM value;`)}
<p>The result is ${fmt(X.perOrder, 2)} pounds, not ${X.perLine}. Read such a query like a recipe, from top to bottom, and say after each step what one row is. After the first step, a row is an invoice. So the average in the second step is an average over invoices, as it should be.</p>
<p>The form has a second advantage that you will learn to love when something is wrong. You can test the steps one at a time: put <code>SELECT * FROM value LIMIT 5</code> at the end and look. A long query is not difficult because it is long. It is difficult when you cannot look inside.</p>
<p>One thing is still not right: the credit notes are inside, and they pull the average down. The next task takes them out.</p>
<div data-run="9"></div>
<div data-ask="10"></div>` },
  { id: 'fanout', lens: 'math', title: 'A freight bill that is 19 times too high', html: R`
<p>Now we are ready for the manager's third question: how much freight do we pay, and how much goods value stands against it? You need three tables. A colleague joins them all and adds up:</p>
${code(`SELECT sum(c.freight) AS freight, sum(l.quantity * l.price) AS value
FROM orders AS o
JOIN countries AS c ON c.country = o.country
JOIN lines AS l ON l.invoice = o.invoice;`)}
<p>He gets ${fmt(X.fan)} pounds of freight, and the true sum is ${fmt(X.freight)}. This time no row was lost, so something else must have happened. Ask what one row of the joined table is. It is a <b>line</b>, but the freight belongs to the <b>order</b>. An order with $m$ lines appears in $m$ rows, and it carries its freight each time. If $f_i$ is the freight of order $i$ and $m_i$ the number of its lines, he has calculated</p>
$$\sum_i m_i f_i \quad\text{instead of}\quad \sum_i f_i .$$
<p>If the number of lines had nothing to do with the freight, the factor would be the average number of lines, ${fmt(X.lines / X.orders, 1)}. It is ${fmt(X.fan / X.freight, 1)}. The value of the goods is right, because it belongs to the line. This makes the mistake so hard to see: one column of the same result is correct, and the other is 19 times too high.</p>
<div class="key"><p><b>Before you add up a column, ask: what is one row of the joined table, and does this number belong to that row?</b> If not, bring the finer table to the coarser level first. Then join.</p></div>
<p>An error of a factor of 19 would perhaps be noticed. With two lines per order, the factor would be about 2, and the report would only say that freight has become expensive. So do not rely on being surprised. Check the sum of a column before and after every join.</p>
<div data-run="10"></div>` },
  { id: 'share', lens: 'data', title: 'Shares of a total', html: R`
<p>Managers rarely ask for a number alone. They want to know how large it is compared with the whole. A share needs two numbers from two levels, the country and the total. A query in brackets that returns <b>one single value</b> can stand wherever a number can stand:</p>
${code(`SELECT o.country,
       round(sum(l.quantity * l.price)) AS value,
       round(100.0 * sum(l.quantity * l.price)
             / (SELECT sum(quantity * price) FROM lines), 1) AS share
FROM orders AS o
JOIN lines AS l ON l.invoice = o.invoice
GROUP BY o.country
ORDER BY value DESC;`)}
<p>The Netherlands bring 18.2% of the money, with nine customers. EIRE, which is Ireland, brings 16.9%, and there are only <b>three</b> customers. If one of them leaves, a good part of the export business is gone. The table does not show this, because it was not asked. So make it a habit to add one more column to every table of money: how many customers stand behind the number? It is the same advice as in T4, where you asked how many cases stand behind a rank.</p>
<div data-ask="11"></div>` },
  { id: 'again', lens: 'sc', title: 'Do they come back?', html: R`
<p>Now combine the tools for a question about the future of the business. The first order of a customer costs money: advertising, a visit, a new account. The profit begins with the second one. So the manager wants to know how many customers ordered more than once. Credit notes do not count as orders, and orders without a customer code cannot be used.</p>
<p>Plan it in steps, before you write. In the first step you need one row per customer, with the number of orders. In the second step you count the rows, and you count those with at least 2.</p>
<div data-run="11"></div>
<p>The number is correct. Is it also fair? A customer who came for the first time in December 2011 had only a few days to come back. A customer from January had eleven months. So this share is too low, and it would look worse and worse for a company that wins many new customers. The better the sales department works, the worse its result.</p>
<p>A fair rule gives everybody the same time. Take only customers whose first order was at least 90 days before the end of the data, and ask: did they order again within 90 days? There are 335 such customers, and 168 of them came back. This is 50%. You know the problem behind it from T3. The late customers are censored, because we stopped looking before their story was over.</p>
<div data-ask="12"></div>` },
  { id: 'drill5', lens: 'math', title: 'Practice: levels', html: R`<div data-drills="16-19"></div>` },
  /* ================= Part 6: Rules that the table keeps ================= */
  { id: 'once', lens: 'data', title: 'Every fact in one place', html: R`
<p>So far you have asked questions, and others have built the tables. Now you build. Suppose somebody keeps all orders in one wide sheet, one row for each line. Then the country of the customer and the name of the product are repeated again and again. Is this really a problem? Try to correct one country in the figure, first in the wide sheet and then with a table of customers.</p>
<div data-fig="anomaly"></div>
<p>In the sheet you need five corrections for one fact, and the sheet does not tell you when you have found all of them. Repeated facts bring trouble in three situations. When something <b>changes</b>, you must find every copy, and if you miss one, the table contradicts itself. When you <b>delete</b> the last order of a product, you lose the name of the product with it. And when you want to <b>insert</b> a new product, you cannot, because nobody has ordered it yet. In all three, two different facts were tied together that should be free to change alone.</p>
<p>The cure is the principle behind the four tables: <b>every fact stands in exactly one place, in the table whose key it describes.</b> The name describes the product, so it belongs to <code>products</code>. The day describes the order. The quantity describes the line. Codd already showed that repeated facts lead to contradictions. {{cod}} The method of taking a table apart until this is true is called [[normalization::Splitting tables until each fact is stored once, with the key that it describes]].</p>
<p>Now test your understanding. Where does the country belong? You might say that it belongs to the customer, as in the figure. But look at the real data: eight of the 422 customers have orders in <b>two</b> countries. So the country does not describe the customer. It describes the order, because it is the place where this delivery went. The figure showed a simple world, and the real one is different. A design is a claim about the world, so test it with the data before you build.</p>
<div data-ask="13"></div>` },
  { id: 'keys', lens: 'tech', title: 'Is it really a key?', html: R`
<p>The same warning holds for keys. What identifies a line? The natural answer is the invoice together with the product code, because one order should have each product only once. If this is true, the pair can be the primary key. But "natural" is only a feeling, and a key is a promise, so it must be tested. A key never appears twice. So look for pairs with more than one row.</p>
<div data-run="12"></div>
${X.dup} pairs appear more than once. In some cases the same product was put into the basket twice. In others, a correction with the code M appears several times. So the pair is <b>not</b> a key. The usual answer is a line number: line 1, line 2, line 3 of this invoice. Then the key is invoice and line number, and the same product may appear twice.
<p>What would have happened without the test? Somebody would have joined another table with this pair, and the lines that appear twice would have been doubled, silently, as the freight was in Part 5. The test takes one minute. Do it whenever somebody tells you "this column is unique".</p>` },
  { id: 'refuse', lens: 'tech', title: 'Let the table say no', html: R`
<p>In D2 you spent two parts cleaning a file. It is cheaper if the wrong rows never come in, because at the moment of typing somebody still knows the right value. When you create a table, you can write rules into it, called [[constraints::Rules that are stored with a table. The database refuses every row that breaks them]].</p>
<div class="scroll"><table><thead><tr><th>Rule</th><th>What it refuses</th></tr></thead><tbody>
<tr><td><code>NOT NULL</code></td><td>an empty cell</td></tr><tr><td><code>PRIMARY KEY (…)</code></td><td>the same key twice</td></tr><tr><td><code>CHECK (quantity &gt; 0)</code></td><td>a row for which the condition is false</td></tr><tr><td><code>REFERENCES orders(invoice)</code></td><td>a value that does not exist in the other table</td></tr></tbody></table></div>
<p>Here eight rows want to go into a new table, and four of them are wrong. At the moment the table accepts everything, so your task is to add the rules. <code>INSERT OR IGNORE</code> skips the rows that are refused, so that you can see what remains.</p>
<div data-run="13"></div>
<p>There is one surprise, and it comes from the third answer again. <code>CHECK</code> refuses a row only if the condition is <b>false</b>. With an empty quantity, <code>NULL &gt; 0</code> is unknown, and the row comes in. In <code>WHERE</code>, unknown means "no". In <code>CHECK</code>, unknown means "yes". So you need <code>NOT NULL</code> as well.</p>
<p>After this it is tempting to make every table as strict as possible. Do not. If the truck stands at the gate and the system refuses the delivery because a field is missing, somebody will type "XXX" into this field. Then you have a value that looks good and is a lie, and this is worse than a gap. A rule in a table is a rule for people, and people find ways around rules that stop their work. Be strict where a wrong value costs money. Elsewhere accept the gap, and make it visible.</p>
<div data-ask="14"></div>` },
  { id: 'whole', lens: 'sc', title: 'All or nothing', html: R`
<p>Rules for single rows are not enough. A customer orders 24 lunch boxes. The program must write one row into <code>orders</code>, one into <code>lines</code>, and take 24 pieces from the stock. After the second step the power fails. Now there is an order, and the stock has not changed. Every single row is correct, and together they are wrong. The next customer buys boxes that are already sold.</p>
<p>A database prevents this with a [[transaction::A group of changes that are done completely or not at all]]. You put the steps between <code>BEGIN</code> and <code>COMMIT</code>:</p>
${code(`BEGIN;
INSERT INTO orders VALUES ('900001', '12583', '2011-12-10', '09:00', 'France');
INSERT INTO lines  VALUES ('900001', '22629', 24, 1.95);
UPDATE stock SET pieces = pieces - 24 WHERE code = '22629';
COMMIT;`)}
<p>Until <code>COMMIT</code>, nobody else sees anything. If something goes wrong in between, <code>ROLLBACK</code> takes everything back. A spreadsheet in a shared folder has nothing like this. When two people save the same file, the second one can overwrite the work of the first.</p>
<p>This is the deepest difference between a file and a database. SQL is only the language. The promise behind it is that the data are never half true.</p>
<div data-ask="15"></div>` },
  { id: 'drill6', lens: 'data', title: 'Practice: design', html: R`<div data-drills="19-21"></div>` },
  /* ================= Part 7: Why is it slow? ================= */
  { id: 'scan', lens: 'math', title: 'Reading everything', html: R`
<p>Until now we have cared only about right answers. In a large company the right answer must also come in time. Find all lines with the product 22423, the cake stand. The database has no idea where they are. It must look at all ${fmt(X.lines)} lines. This is called a [[full scan::The database reads every row of a table to answer a query]], and in this page it takes a few thousandths of a second. So who cares?</p>
<p>Do the calculation from D1. The time grows in proportion to the number of rows. A large retailer has a billion lines, about 20,000 times as many. Then 5 milliseconds become 100 seconds, for one question. And there are hundreds of people asking.</p>
<p>A faster computer would help a little. A better idea helps much more, and you have used it since your first schoolbook. In a book with a thousand pages, you do not read every page to find a word. You go to the index at the end. The words there are sorted, and beside each word stands the page. Two properties do the work: the order and the pointer. A database can have the same thing.</p>` },
  { id: 'halves', lens: 'math', title: 'How many steps does a search need?', html: R`
<p>Why does sorting help so much? Imagine the numbers 1 to $n$, sorted. Look at the middle one. If it is too large, throw away the upper half, otherwise the lower half. One look has answered the question for half of all numbers, and this is possible only because they are sorted. Each look removes half of the rest. After $k$ looks, $n / 2^k$ values are left. You are done when one is left:</p>
$$\frac{n}{2^k} \le 1 \quad\Longleftrightarrow\quad k \ge \log_2 n$$
<p>For ${fmt(X.lines)} rows this gives ${lg(X.lines)} looks. For a billion rows it gives 30. The table grew by a factor of 20,000, and the work not even by a factor of 2. In T2 you learned that a logarithm grows slowly. Here you see what this is worth.</p>
<p>Databases go one step further. Reading from a disk brings a whole [[page::A block of data that is read at once, often 4,000 to 16,000 bytes]] at once, with room for perhaps 100 keys. So it would be a waste to compare with only one of them. Each look splits the rest not into 2 parts but into about 100. This gives a flat tree, the [[B-tree::A sorted tree in which every page holds many keys. It is the usual form of an index in databases]]:</p>
$$\text{levels} = \log_{100} n = \frac{\log_2 n}{\log_2 100}$$
<p>Compare the three ways in the figure, and move the number of rows from a small table to a very large one.</p>
<div data-fig="search"></div>
<p>The first bar grows with the table, and the other two almost stand still. With 100 keys per page, five levels are enough for ten billion rows. That is why Douglas Comer could write in 1979 that B-trees had become the standard way to organize files, and it is still true today. {{com}}</p>
<div data-ask="16"></div>` },
  { id: 'index', lens: 'tech', title: 'Build an index and look at the plan', html: R`
<p>One line creates an [[index::A sorted copy of one or more columns, with a pointer to the row. It makes searches fast and every change a little slower]]:</p>
${code(`CREATE INDEX lines_code ON lines(code);`)}
<p>You do not have to change your query. This is Codd's idea at work: you say what you want, and the database decides itself whether to use the index. The result stays the same, only the way is different. To see the way, put <code>EXPLAIN QUERY PLAN</code> before the query. Look for one word. <b>SCAN</b> means that everything is read, and <b>SEARCH</b> means that an index is used.</p>
<div data-run="14"></div>
<p>A primary key has an index automatically, since the database must check for every new row whether the key exists already. So a join from lines to orders by <code>invoice</code> is already fast: for each line, a short search finds the order.</p>` },
  { id: 'useless', lens: 'tech', title: 'When the index does not help', html: R`
<p>You have built an index, and the query is still slow. This happens often, and the reason can be derived from what an index is. It is sorted by the column, exactly as it is stored. Everything that hides the column from the sorting makes the index useless. Suppose there is an index on <code>orders(day)</code>. Which of these conditions can use it? Decide before you read the second column.</p>
<div class="scroll"><table><thead><tr><th>Condition</th><th>Plan</th><th>Why</th></tr></thead><tbody>
<tr><td><code>day BETWEEN '2011-11-01' AND '2011-11-30'</code></td><td>SEARCH</td><td>One piece of the sorted list</td></tr>
<tr><td><code>substr(day, 1, 7) = '2011-11'</code></td><td>SCAN</td><td>The function must be calculated for every row first</td></tr>
<tr><td><code>day LIKE '%-24'</code></td><td>SCAN</td><td>The beginning is unknown. Try to find all words that <b>end</b> with "-ing" in a dictionary</td></tr></tbody></table></div>
<p>The first two ask the same question, and on a large table one of them is much slower. So write conditions with the bare column on one side.</p>
<p>There is also a case in which the index could be used and should not be. If a condition is true for most rows, a scan is <b>better</b>. For each hit the database must go from the index to the table, so $k$ hits cost about $k + 1$ searches. {{sqp}} If a third of all rows are hits, it is quicker to read the whole table once. You would not use the index of a book to find every page with the word "the". A good index is for rare things.</p>
<div data-ask="17"></div>` },
  { id: 'price', lens: 'sc', title: 'What an index costs', html: R`
<p>Why not simply index every column, to be safe? Because the index is a sorted copy, and copies must be kept up to date. In Part 6 you learned that every copy of a fact costs something when the fact changes. An index is a copy that we want, so we have to ask whether it is worth its price. Each new line must be put into its right place in <b>every</b> index. Let us write down the balance for one index and one day:</p>
$$\text{saved} = r\,(S - I) \qquad\qquad \text{paid} = w\,c$$
<p>Here $r$ is the number of searches a day, $S$ the time of a scan, $I$ the time with the index, $w$ the number of new or changed rows a day, and $c$ the extra time for each of them. The index pays off if</p>
$$r > \frac{w\,c}{S - I}$$
<p>Put numbers into it. A scan takes 2 seconds, a search with the index 0.002 seconds. Each new line costs 0.0001 seconds more. With 500,000 new lines a day, you pay 50 seconds of work. So 26 searches a day are enough. For a table that is written all day by scanners and read once a month, the balance is different.</p>
<p>You have seen this kind of formula several times now: a border that depends on two costs and on how often each occurs. It is also the thinking behind a warehouse. Sorted shelves make picking fast and putting away slow. Nobody sorts the goods that leave in one hour.</p>
<div data-ask="18"></div>` },
  { id: 'report', lens: 'sc', title: 'The report for the manager', html: R`
<p>Everything comes together in one query. The manager wants one table for November 2011: for each country the number of orders, the number of credit notes, the net value of the goods, and the freight. Only countries with at least 10 orders, the largest value first.</p>
<p>Plan first, and use the question that has accompanied you through the whole lesson: what is one row? The value belongs to the lines, the freight to the order. So the first step brings the lines to one row per invoice. Everything after that has one row per document, and the freight is counted once.</p>
<div data-run="15"></div>
<p>Before you send it, do three checks, because the database will not do them for you. Does the sum of all countries agree with a simple query without joins? Is any number surprising? And would another person understand each column from its name alone?</p>
<div data-essay="1"></div>
<h3>SQL, pandas or Excel?</h3>
<p>You now know three tools for the same kind of work, and students often ask which one is best. Use SQL where the data live: to filter, join and add up millions of rows, and to give everybody the same definition. Use pandas for what comes after: statistics, charts, models. Use Excel to show a small result to a person who wants to play with it. A good analyst lets the database do the heavy work and takes home a small table.</p>
<div data-essay="2"></div>` },
  { id: 'drill7', lens: 'math', title: 'Practice: steps and costs', html: R`<div data-drills="21-25"></div>` }],
  mine: [[R`Explain it`, R`Explain to a colleague who knows only Excel why "all customers except A" plus "customer A" can be fewer rows than the whole table. Use an example from daily life for the answer "unknown".`], [R`Use it`, R`Take a list that you know well (your courses, your expenses, the contacts in your phone). Split it into tables so that every fact stands once. Write down the key of each table and say what one row is.`], [R`Doubt it`, R`Which of the silent mistakes in this lesson (lost rows, doubled rows, the third answer) would you be most likely to make? Write down the check that would catch it, short enough to use every time.`]],
  asks: [
    { q: 'A planner downloads the table of all orders every Monday and works with this file all week. What is the main risk?', opts: [['On Thursday he decides with data from Monday', 'New orders, corrections and cancellations are missing. And his colleague has another file.'], ['Files are always slower than databases', 'For small tables a file can even be faster. The problem is another one.'], ['A CSV file cannot store text', 'It can store only text. That is a different weakness.']] },
    { q: 'You want to know how many <b>pieces</b> of the product 22629 went to Japan. Which tables do you need?', opts: [['orders and lines', 'The pieces and the product are in lines, the country is in orders. The code is already in lines, so you do not need products.'], ['products and countries', 'These two have no column in common, and neither knows a quantity.'], ['All four', 'It works, but products and countries bring nothing that you need.']] },
    { q: `The query without brackets finds ${X.wrong} orders instead of ${X.right}. Which orders are the extra ones?`, opts: [['All orders of Germany before November', 'AND binds first. So the query means: Germany at any time, or France since November.'], ['All orders of France before November', 'France has the condition for the day. Germany does not.'], ['Orders of other countries', 'Every row must still be from Germany or France.']] },
    { q: 'How many orders are in neither of the two results?', num: 73, tol: .1, hint: '2,406 minus both results.', why: '$2{,}406 - 18 - 2{,}315 = 73$. "Equal" and "not equal" together do not cover all rows.' },
    { q: 'A stock table has rows with <code>pieces</code> = 5, 0, NULL and 12. How many rows does <code>WHERE NOT (pieces &gt; 3)</code> return?', num: 1, tol: .1, hint: 'Answer the question for each row: true, false or unknown.', why: 'Only the row with 0. For NULL, "> 3" is unknown, and NOT unknown is still unknown.' },
    { q: 'You write <code>SELECT quantity * price AS value FROM lines WHERE value &gt; 100</code>. Many databases answer "no such column: value". Why?', opts: [['WHERE works before SELECT, so the name does not exist yet', 'Write the calculation again in WHERE, or put the first step into WITH. SQLite is more tolerant here, other databases are not.'], ['value is a forbidden word', 'In some databases this is true for certain words, but it is not the reason here.'], ['You cannot calculate in SELECT', 'You can. You did it in the first task.']] },
    { q: 'You want the countries that had more than 5 orders <b>on a Sunday</b>. Where do the conditions belong?', opts: [['Sunday into WHERE, more than 5 into HAVING', 'Sunday is a property of an order, a single row. The count is a property of the group.'], ['Both into HAVING', 'After the grouping there is no single day left, so you cannot ask for Sundays any more.'], ['Both into WHERE', 'In WHERE there are no groups yet, so there is nothing to count.']] },
    { q: 'A table has the delivery times 2, 4, NULL and 6 days. What does <code>avg(days)</code> return?', num: 4, tol: .01, hint: 'NULL is skipped, above and below the line.', why: '$(2 + 4 + 6)/3 = 4$. The open delivery is ignored. If it is open because it is late, the average looks better than the truth.' },
    { q: 'You write <code>countries LEFT JOIN orders ON …</code> and then <code>WHERE o.day &gt;= \'2011-12-01\'</code>. What happens to New Zealand, which has no orders at all?', opts: [['It disappears', 'Its row has NULL as the day. The comparison is unknown, and WHERE keeps only true.'], ['It stays with the count 0', 'This happens if the condition is in ON.'], ['The database reports an error', 'It does not. That is the problem.']] },
    { q: 'You want all orders for which no freight price is known. What do you write?', opts: [['<code>orders LEFT JOIN countries … WHERE c.country IS NULL</code>', 'Keep all orders, then take those without a partner. These are the 18 orders from before.'], ['<code>orders JOIN countries … WHERE c.country IS NULL</code>', 'The inner join has already thrown them away. The result is always empty.'], ['<code>countries LEFT JOIN orders … WHERE o.invoice IS NULL</code>', 'This finds countries without orders, the opposite question.']] },
    { q: 'Order A has lines worth 10, 10 and 10 pounds. Order B has one line of 50. What is the average value of an <b>order</b>?', num: 40, tol: .01, hint: 'First one number for each order.', why: '$(30 + 50)/2 = 40$. The average line is $80/4 = 20$. Two different questions, two different numbers.' },
    { q: 'A query for shares adds up to 104%. What is the most likely reason?', opts: [['A join copied some rows, but the total was calculated without the join', 'The parts are too large, the whole is right. Check the number of rows before and after the join.'], ['Rounding', 'Rounding can give 99.9 or 100.2, but not 104.'], ['Some countries are missing', 'Then the sum would be below 100%.']] },
    { q: 'A company wins twice as many new customers this year as last year. Nothing else changes. What happens to the simple share "customers with at least 2 orders"?', opts: [['It falls, although nobody behaves differently', 'Many customers are too new to have come back. The measure punishes growth.'], ['It rises', 'More customers also means more customers with one order.'], ['It stays the same', 'Only a measure with the same time for everybody stays the same.']] },
    { q: 'A sheet of deliveries has the columns delivery, day, driver, phone of the driver, address. Which column should move to another table?', opts: [['The phone of the driver', 'It describes the driver, not the delivery. In the sheet it is repeated for each tour, and one day it changes.'], ['The day', 'It describes this delivery. It stays.'], ['The address', 'It describes where this delivery goes. If customers often use the same address, a table of addresses can be useful, but the phone is the clear case.']] },
    { q: 'A table has <code>CHECK (weight &gt; 0)</code> but no <code>NOT NULL</code>. A row arrives without a weight. What happens?', opts: [['It is accepted', 'NULL > 0 is unknown, and CHECK refuses only what is false.'], ['It is refused', 'This would need NOT NULL.'], ['The weight becomes 0', 'A database does not invent values, and 0 would break the rule.']] },
    { q: 'Money moves from account A to account B: first minus 100 at A, then plus 100 at B. The computer stops between the two steps. What do you find after the restart, if both steps were in one transaction?', opts: [['Nothing has changed at A or at B', 'Without COMMIT, the first step is taken back. No money is lost.'], ['A has 100 less', 'This happens without a transaction.'], ['Both steps are done', 'The second step never ran, and the database does not guess.']] },
    { q: 'An index page holds 200 keys. How many levels are needed for 5 million rows?', num: 3, tol: .1, hint: '$200^2 = 40{,}000$ is too small.', why: '$200^3 = 8$ million, which is enough. Three pages are read instead of 5 million rows.' },
    { q: 'A list of 1 million parcels has an index on the status. 95% have the status "delivered". Which query does the index help?', opts: [['Find the 300 parcels with the status "lost"', 'Few hits: 300 short searches instead of a million rows.'], ['Count the parcels with the status "delivered"', 'Almost every row is a hit. Reading everything once is as good.'], ['Find all parcels heavier than 20 kg', 'The index is sorted by status. It knows nothing about weights.']] },
    { q: 'A scan takes 0.5 s, a search with the index 0.01 s. Each new row costs 0.0002 s more. There are 98,000 new rows a day. From how many searches a day on does the index pay off?', num: 40, tol: .6, hint: '$r = \\frac{w\\,c}{S - I}$', why: '$\\frac{98{,}000 \\times 0.0002}{0.49} = \\frac{19.6}{0.49} = 40$ searches a day.' }],
  essays: [
    { q: 'The finance manager says our export sales were 1.56 million pounds. The head of the warehouse says 1.49 million. Both shout. Explain in 70 to 130 words why both can be right, and propose what to do.', min: 45, answer: R`<p>Both numbers come from the same table, but they answer different questions. Finance adds up every line, and gets 1,560 thousand pounds. In this number there are 73 thousand pounds of postage that customers paid, and small corrections by hand. It is the money that moved.</p><p>The warehouse counts only goods. It takes 1,524 thousand pounds of goods and subtracts 33 thousand for goods that were credited. This gives 1,491 thousand. It is what really left the building and stayed with the customers.</p><p>I propose two names: "invoiced amount" for finance and "net goods value" for the warehouse. We write both definitions into one query that everybody uses, and we always print the name with the number.</p>`, points: ['I said what is inside each number', 'I used real numbers from the bridge', 'I did not say that one of them is wrong', 'I proposed two clear names or one shared query'] },
    { q: 'Send your report for November to the export manager. Write 80 to 140 words. Say what matters most, not everything that is in the table.', min: 50, answer: R`<p>In November, four countries brought most of our export: Ireland 29.5, France 28.3, the Netherlands 25.6 and Germany 23.3 thousand pounds. Please look at three points.</p><p>First, Germany had 68 orders and 20 credit notes. For the whole year, one document in four is a credit note there. I do not know yet whether the goods were damaged or the prices wrong. I need ten examples from customer service.</p><p>Second, the business in Ireland depends on three customers. We should visit them.</p><p>Third, freight is small, about 2% of the value of the goods. A minimum order would help only in a few cases. But the freight prices are assumptions, so please check this point with the forwarder.</p>`, points: ['The first sentences say what matters', 'I named at least one thing that I do not know', 'I said what should happen next, and who can do it', 'I told her that the freight is an assumption'] },
    { q: 'Your trainee proudly shows you a query with one result: "Customers who never had a credit note: 0." Explain in 60 to 110 words how you know that something is wrong, even before you read the query, and what you check.', min: 40, answer: R`<p>We have 422 customers and 464 credit notes in the year, and many of them belong to the same few customers. It is almost impossible that every single customer had at least one. So before I read the query, I already expect a number of perhaps two or three hundred.</p><p>Then I look for NOT IN. If the list in the brackets contains one empty value, the answer is always empty, because no customer can be compared with "unknown". So I count the empty customers in the list. There are 18. I exclude them, and the query returns 244.</p><p>Please write down your expectation before you press Run.</p>`, points: ['I gave an expectation with a reason', 'I explained the NULL in the list', 'I said how to check it', 'My tone would not hurt a beginner'] }],
  runs: [
    { sql: 1, want: 1, task: 'Show the lines of the order 536370 with four columns: <code>code</code>, <code>quantity</code>, <code>price</code>, and the calculated <code>value</code> = quantity × price.', start: `SELECT code, quantity, price
FROM lines
WHERE invoice = '536370';`, hint: '<code>quantity * price AS value</code>, after a comma.', answer: `SELECT code, quantity, price, quantity * price AS value
FROM lines
WHERE invoice = '536370';`, done: 'One row is one product on this order. Look for the row with the code POST: the postage is stored as if it were a product.' },
    { sql: 1, want: 1, task: `Count the orders that came from Germany or France since 1 November 2011. The query below gives ${X.wrong}. That is far too many.`, start: `SELECT count(*)
FROM orders
WHERE country = 'Germany' OR country = 'France'
  AND day >= '2011-11-01';`, hint: 'Put brackets around the two countries. Or use <code>IN (…)</code>.', answer: `SELECT count(*)
FROM orders
WHERE country IN ('Germany', 'France')
  AND day >= '2011-11-01';`, done: `${X.right} orders. With <code>IN</code> you need no brackets and cannot make this mistake.` },
    { sql: 1, want: 1, order: 3, task: 'Show the 10 lines with the highest value: <code>invoice</code>, <code>code</code> and quantity × price, the largest first.', start: `SELECT invoice, code, quantity * price AS value
FROM lines
`, hint: '<code>ORDER BY value DESC</code> and <code>LIMIT 10</code>', answer: `SELECT invoice, code, quantity * price AS value
FROM lines
ORDER BY value DESC
LIMIT 10;`, done: 'Always look at the largest and the smallest values of a new table. Change DESC to ASC and see what stands at the other end.' },
    { sql: 1, want: 1, task: 'List all orders without a customer code: <code>invoice</code>, <code>day</code> and <code>country</code>.', start: `SELECT invoice, day, country
FROM orders
WHERE customer = NULL;`, hint: 'The comparison with <code>=</code> is never true for NULL. There is a special form: <code>IS NULL</code>.', answer: `SELECT invoice, day, country
FROM orders
WHERE customer IS NULL;`, done: 'All 15 orders from Hong Kong are in this list, and 41 from EIRE. Missing values are rarely spread evenly. Ask who types these orders.' },
    { sql: 1, want: 1, task: 'Split the total into four numbers in one row: <code>goods</code> (positive quantities), <code>credits</code> (negative quantities), <code>postage</code> (POST, C2) and <code>by_hand</code> (M, D). The first two are ready.', start: `SELECT
  sum(CASE WHEN code NOT IN ('POST', 'C2', 'M', 'D') AND quantity > 0
           THEN quantity * price ELSE 0 END) AS goods,
  sum(CASE WHEN code NOT IN ('POST', 'C2', 'M', 'D') AND quantity < 0
           THEN quantity * price ELSE 0 END) AS credits
FROM lines;`, hint: 'Copy the pattern: <code>sum(CASE WHEN code IN (\'POST\', \'C2\') THEN quantity * price ELSE 0 END) AS postage</code>', answer: `SELECT
  sum(CASE WHEN code NOT IN ('POST', 'C2', 'M', 'D') AND quantity > 0
           THEN quantity * price ELSE 0 END) AS goods,
  sum(CASE WHEN code NOT IN ('POST', 'C2', 'M', 'D') AND quantity < 0
           THEN quantity * price ELSE 0 END) AS credits,
  sum(CASE WHEN code IN ('POST', 'C2') THEN quantity * price ELSE 0 END) AS postage,
  sum(CASE WHEN code IN ('M', 'D') THEN quantity * price ELSE 0 END) AS by_hand
FROM lines;`, done: 'The four numbers add up to the total. Every line is in exactly one box. Always make this check.' },
    { sql: 1, want: 1, order: 2, task: 'For each country: the number of rows in orders, and the number of <b>different</b> customers. Sort by the number of rows, the largest first, then by the name of the country.', start: `SELECT country, count(*) AS orders
FROM orders
GROUP BY country
ORDER BY orders DESC;`, hint: '<code>count(DISTINCT customer)</code>, and <code>ORDER BY orders DESC, country</code>', answer: `SELECT country, count(*) AS orders, count(DISTINCT customer) AS customers
FROM orders
GROUP BY country
ORDER BY orders DESC, country;`, done: 'EIRE has 360 documents and 3 customers. Hong Kong has 15 orders and 0 customers, because <code>count</code> does not see NULL.' },
    { sql: 1, want: 1, order: 4, task: 'For each country with at least 50 documents: the country, the number of documents, the number of credit notes, and the share of credit notes in percent with one decimal. The highest share first.', start: `SELECT country,
       count(*) AS documents,
       sum(CASE WHEN invoice LIKE 'C%' THEN 1 ELSE 0 END) AS credits
FROM orders
GROUP BY country;`, hint: '<code>round(100.0 * sum(…) / count(*), 1) AS share</code>. Then <code>HAVING count(*) &gt;= 50</code>, and the sorting.', answer: `SELECT country,
       count(*) AS documents,
       sum(CASE WHEN invoice LIKE 'C%' THEN 1 ELSE 0 END) AS credits,
       round(100.0 * sum(CASE WHEN invoice LIKE 'C%' THEN 1 ELSE 0 END) / count(*), 1) AS share
FROM orders
GROUP BY country
HAVING count(*) >= 50
ORDER BY share DESC;`, done: 'Italy 30.9%, the Netherlands 5.9%. A high share is a reason to ask, and not yet a proof of bad work.' },
    { sql: 1, want: 1, task: 'For each zone: the number of orders and the sum of the freight. Orders without a known zone must stay in the result.', start: `SELECT c.zone, count(*) AS orders, sum(c.freight) AS freight
FROM orders AS o
JOIN countries AS c ON c.country = o.country
GROUP BY c.zone;`, hint: 'One word is missing before <code>JOIN</code>.', answer: `SELECT c.zone, count(*) AS orders, sum(c.freight) AS freight
FROM orders AS o
LEFT JOIN countries AS c ON c.country = o.country
GROUP BY c.zone;`, done: 'The first row has no zone, 18 orders, and no freight. NULL + NULL is NULL, not 0. That is honest: we do not know what these parcels cost.' },
    { sql: 1, want: 1, task: 'Repair the query, so that it lists the customers who never had a credit note.', start: `SELECT DISTINCT customer
FROM orders
WHERE customer NOT IN (SELECT customer
                       FROM orders
                       WHERE invoice LIKE 'C%');`, hint: 'Keep NULL out of the list: one more condition inside the brackets.', answer: `SELECT DISTINCT customer
FROM orders
WHERE customer NOT IN (SELECT customer
                       FROM orders
                       WHERE invoice LIKE 'C%'
                         AND customer IS NOT NULL);`, done: `${X.never} customers. Many people avoid <code>NOT IN</code> completely and write an anti-join instead.` },
    { sql: 1, want: 1, order: 3, task: 'For each country: the number of orders and their average value, rounded to whole pounds. Leave out the credit notes. Sort by the average, the largest first, then by the country.', start: `WITH value AS (
  SELECT invoice, sum(quantity * price) AS amount
  FROM lines
  GROUP BY invoice
)
SELECT o.country, count(*) AS orders, round(avg(v.amount)) AS average
FROM orders AS o
JOIN value AS v ON v.invoice = o.invoice
GROUP BY o.country
ORDER BY average DESC, o.country;`, hint: '<code>WHERE o.invoice NOT LIKE \'C%\'</code>, before <code>GROUP BY</code>.', answer: `WITH value AS (
  SELECT invoice, sum(quantity * price) AS amount
  FROM lines
  GROUP BY invoice
)
SELECT o.country, count(*) AS orders, round(avg(v.amount)) AS average
FROM orders AS o
JOIN value AS v ON v.invoice = o.invoice
WHERE o.invoice NOT LIKE 'C%'
GROUP BY o.country
ORDER BY average DESC, o.country;`, done: 'An average order from the Netherlands is worth about 3,005 pounds, one from Germany about 501. Look at the countries with one or two orders before you believe their average.' },
    { sql: 1, want: 1, order: 1, task: 'Repair the freight bill. For each zone (without the unknown one): the number of documents, the freight, and the value of all lines, rounded to whole pounds. Sort by zone.', start: `SELECT c.zone, count(*) AS documents, sum(c.freight) AS freight,
       round(sum(l.quantity * l.price)) AS value
FROM orders AS o
JOIN countries AS c ON c.country = o.country
JOIN lines AS l ON l.invoice = o.invoice
GROUP BY c.zone
ORDER BY c.zone;`, hint: 'First step with <code>WITH</code>: one row per invoice with its amount. Then join this step instead of <code>lines</code>.', answer: `WITH value AS (
  SELECT invoice, sum(quantity * price) AS amount
  FROM lines
  GROUP BY invoice
)
SELECT c.zone, count(*) AS documents, sum(c.freight) AS freight,
       round(sum(v.amount)) AS value
FROM orders AS o
JOIN countries AS c ON c.country = o.country
JOIN value AS v ON v.invoice = o.invoice
GROUP BY c.zone
ORDER BY c.zone;`, done: 'Now one row of the joined table is one document, and the freight belongs to it. Freight is about 2% of the value.' },
    { sql: 1, want: 1, task: 'One row with two numbers: how many customers had at least one order, and how many had at least two? Leave out credit notes and orders without a customer.', start: `WITH per_customer AS (
  SELECT customer, count(*) AS orders
  FROM orders
  WHERE 
  GROUP BY customer
)
SELECT count(*) AS customers,
       
FROM per_customer;`, hint: '<code>WHERE customer IS NOT NULL AND invoice NOT LIKE \'C%\'</code>, and below <code>sum(CASE WHEN orders &gt;= 2 THEN 1 ELSE 0 END)</code>', answer: `WITH per_customer AS (
  SELECT customer, count(*) AS orders
  FROM orders
  WHERE customer IS NOT NULL AND invoice NOT LIKE 'C%'
  GROUP BY customer
)
SELECT count(*) AS customers,
       sum(CASE WHEN orders >= 2 THEN 1 ELSE 0 END) AS came_back
FROM per_customer;`, done: '275 of 418 customers, 66%. Four customers have only credit notes: their orders are older than our data.' },
    { sql: 1, want: 1, task: 'Find all pairs of invoice and code that appear more than once in <code>lines</code>: <code>invoice</code>, <code>code</code>, and how often.', start: `SELECT invoice, code, count(*) AS times
FROM lines
`, hint: 'Group by both columns: <code>GROUP BY invoice, code</code>. The condition on the count goes into <code>HAVING</code>.', answer: `SELECT invoice, code, count(*) AS times
FROM lines
GROUP BY invoice, code
HAVING count(*) > 1;`, done: 'Keep this query. It is the standard test for duplicates, for any table and any key.' },
    { sql: 1, task: 'Add rules, so that only the four correct rows remain. Rules: no empty cell in any column, the quantity is above 0, the price is not negative, and each pair of invoice and line number exists once.', start: `CREATE TABLE new_lines (
  invoice   TEXT,
  line_no   INTEGER,
  code      TEXT,
  quantity  INTEGER,
  price     REAL
);

INSERT OR IGNORE INTO new_lines VALUES
  ('900001', 1, '22629', 24, 1.95),
  ('900001', 2, '22423',  1, 12.75),
  ('900001', 2, '22423',  1, 12.75),
  ('900001', 3, '22629', 12, 1.95),
  ('900002', 1, '22326', NULL, 2.95),
  ('900002', 2, '22326', -6, 2.95),
  ('900002', 3, NULL,     6, 2.95),
  ('900003', 1, '21212',  5, 0.00);

SELECT * FROM new_lines;`, tests: [["SELECT count(*) FROM new_lines WHERE quantity IS NULL OR code IS NULL", 0, 'A row with an empty cell is still in the table. Write NOT NULL after the type of the column.'], ["SELECT count(*) FROM new_lines WHERE quantity < 0", 0, 'A row with a negative quantity is still there. Add CHECK (quantity > 0).'], ["SELECT count(*) FROM new_lines WHERE invoice = '900001' AND line_no = 2", 1, 'The pair 900001, line 2 is there twice. Add PRIMARY KEY (invoice, line_no) as the last line of the table.'], ["SELECT count(*) FROM new_lines WHERE price = 0", 1, 'The free sample with the price 0 is correct. Only negative prices are forbidden: CHECK (price >= 0).'], ["SELECT count(*) FROM new_lines", 4, 'Four rows should remain. Is one of your rules too strict?'], ["SELECT CASE WHEN sql LIKE '%price%check%price%' THEN 1 ELSE 0 END FROM sqlite_master WHERE name = 'new_lines'", 1, 'The rows are right. But a negative price could still come in tomorrow. Add a CHECK for the price.']], hint: 'After each column: <code>NOT NULL</code>. After quantity also <code>CHECK (quantity &gt; 0)</code>. At the end, after a comma: <code>PRIMARY KEY (invoice, line_no)</code>.', answer: `CREATE TABLE new_lines (
  invoice   TEXT    NOT NULL,
  line_no   INTEGER NOT NULL,
  code      TEXT    NOT NULL,
  quantity  INTEGER NOT NULL CHECK (quantity > 0),
  price     REAL    NOT NULL CHECK (price >= 0),
  PRIMARY KEY (invoice, line_no)
);

INSERT OR IGNORE INTO new_lines VALUES
  ('900001', 1, '22629', 24, 1.95),
  ('900001', 2, '22423',  1, 12.75),
  ('900001', 2, '22423',  1, 12.75),
  ('900001', 3, '22629', 12, 1.95),
  ('900002', 1, '22326', NULL, 2.95),
  ('900002', 2, '22326', -6, 2.95),
  ('900002', 3, NULL,     6, 2.95),
  ('900003', 1, '21212',  5, 0.00);

SELECT * FROM new_lines;`, done: 'Remove <code>OR IGNORE</code> and run it again. Then the database stops at the first wrong row and tells you which rule it broke. In real work you want this message.' },
    { sql: 1, task: 'Run it once and read the column <code>detail</code>. Then write a <code>CREATE INDEX</code> before the query, so that SCAN becomes SEARCH.', start: `EXPLAIN QUERY PLAN
SELECT sum(quantity)
FROM lines
WHERE code = '22423';`, tests: [["SELECT count(*) > 0 FROM sqlite_master WHERE type = 'index' AND tbl_name = 'lines' AND sql LIKE '%code%'", 1, 'There is no index on lines(code) yet. The database reads all rows.']], hint: '<code>CREATE INDEX lines_code ON lines(code);</code> as the first line. The semicolon separates two statements.', answer: `CREATE INDEX lines_code ON lines(code);

EXPLAIN QUERY PLAN
SELECT sum(quantity)
FROM lines
WHERE code = '22423';`, done: 'Now take away the words EXPLAIN QUERY PLAN and compare the time above the table, with and without the index.' },
    { sql: 1, want: 1, order: 4, task: 'The report for November 2011, five columns: <code>country</code>, number of orders, number of credit notes, net value of the goods (without POST, C2, M, D, with credits), rounded, and freight of the <b>orders</b> (credit notes need no transport). Only countries with at least 10 orders. The largest value first.', start: `WITH goods AS (
  SELECT invoice, sum(quantity * price) AS amount
  FROM lines
  WHERE code NOT IN ('POST', 'C2', 'M', 'D')
  GROUP BY invoice
)
SELECT o.country,
       sum(CASE WHEN o.invoice NOT LIKE 'C%' THEN 1 ELSE 0 END) AS orders

FROM orders AS o
LEFT JOIN goods AS g ON g.invoice = o.invoice
LEFT JOIN countries AS c ON c.country = o.country
WHERE 
GROUP BY o.country
`, hint: 'The value: <code>round(sum(g.amount))</code>. The freight: <code>sum(CASE WHEN o.invoice NOT LIKE \'C%\' THEN c.freight ELSE 0 END)</code>. The condition on the number of orders repeats the first <code>sum</code> in <code>HAVING</code>.', answer: `WITH goods AS (
  SELECT invoice, sum(quantity * price) AS amount
  FROM lines
  WHERE code NOT IN ('POST', 'C2', 'M', 'D')
  GROUP BY invoice
)
SELECT o.country,
       sum(CASE WHEN o.invoice NOT LIKE 'C%' THEN 1 ELSE 0 END) AS orders,
       sum(CASE WHEN o.invoice LIKE 'C%' THEN 1 ELSE 0 END) AS credits,
       round(sum(g.amount)) AS value,
       sum(CASE WHEN o.invoice NOT LIKE 'C%' THEN c.freight ELSE 0 END) AS freight
FROM orders AS o
LEFT JOIN goods AS g ON g.invoice = o.invoice
LEFT JOIN countries AS c ON c.country = o.country
WHERE o.day BETWEEN '2011-11-01' AND '2011-11-30'
GROUP BY o.country
HAVING sum(CASE WHEN o.invoice NOT LIKE 'C%' THEN 1 ELSE 0 END) >= 10
ORDER BY value DESC;`, done: 'One query, and next month you change two dates. Why a left join with goods? Some documents contain only postage or a correction, and an inner join would lose them.' }],
  drills: [
    { s: 'AND before OR', make: r => { const a = mini(r, 7), k = r.pick(['A', 'B']), l = r.pick(['C', 'D']), m = r.pick([100, 150, 200]), n = a.filter(x => x[1] === k || (x[1] === l && x[2] >= m)).length; return { q: `${small(['invoice', 'customer', 'value'], a)}How many rows does this query return?${code(`SELECT * FROM t\nWHERE customer = '${k}' OR customer = '${l}'\n  AND value >= ${m}`)}`, num: n, tol: .1, hint: 'AND binds first. The condition on the value belongs only to the second customer.', steps: [`All rows of ${k}: ${a.filter(x => x[1] === k).length}`, `Rows of ${l} with at least ${m}: ${a.filter(x => x[1] === l && x[2] >= m).length}`, `Together: ${n}`] }; } },
    { s: 'Limit after sorting', make: r => { const v = new Set(); while (v.size < 7) v.add(r.int(2, 60) * 5); const a = [...v].map((x, i) => [101 + i, x]), k = r.int(2, 4), s = [...v].sort((x, y) => y - x); return { q: `${small(['invoice', 'value'], a)}Which value stands in the <b>last</b> row of the result?${code(`SELECT value FROM t\nORDER BY value DESC\nLIMIT ${k}`)}`, num: s[k - 1], tol: .1, hint: 'Sort from large to small, then keep the first rows.', steps: [`Sorted: ${s.join(', ')}`, `The first ${k}: ${s.slice(0, k).join(', ')}`] }; } },
    { s: 'Both ends included', make: r => { const a = r.int(3, 12), b = a + r.int(5, 14), k = r.int(2, 6); return { q: `A table has exactly ${k} orders on each day of November, also on Sundays. How many rows does this return?${code(`WHERE day BETWEEN '2011-11-${String(a).padStart(2, '0')}'\n          AND '2011-11-${b < 10 ? '0' + b : b}'`)}`, num: (b - a + 1) * k, tol: .1, hint: 'BETWEEN includes the first and the last day.', steps: [`$${b} - ${a} + 1 = ${b - a + 1}$ days`, `$${b - a + 1} \\times ${k} = ${(b - a + 1) * k}$`] }; } },
    { s: 'A calculated column', make: r => { const a = Array.from({ length: 5 }, (_, i) => [101 + i, r.int(2, 20), r.int(2, 12)]), m = r.pick([40, 60, 80]), h = a.filter(x => x[1] * x[2] >= m); return { q: `${small(['invoice', 'quantity', 'price'], a)}How many rows does this return?${code(`WHERE quantity * price >= ${m}`)}`, num: h.length, tol: .1, hint: 'Calculate the value of every row first.', steps: [`Values: ${a.map(x => x[1] * x[2]).join(', ')}`, `${h.length} of them are at least ${m}`] }; } },
    { s: 'Not equal and unknown', make: r => { const a = mini(r, 7, 2), k = r.pick(['A', 'B', 'C']), n = a.filter(x => x[1] !== null && x[1] !== k).length, g = a.filter(x => x[1] === null).length; return { q: `${small(['invoice', 'customer', 'value'], a)}How many rows does this return?${code(`WHERE customer <> '${k}'`)}`, num: n, tol: .1, hint: 'What is the answer for a row with NULL? True, false or unknown?', steps: [`${g} row${g > 1 ? 's have' : ' has'} no customer. The answer is unknown, so ${g > 1 ? 'they are' : 'it is'} thrown away`, `Other rows that are not ${k}: ${n}`] }; } },
    { s: 'Average with gaps', make: r => { const v = Array.from({ length: 5 }, () => r.int(2, 14)); const a = v.map((x, i) => [201 + i, x]); a.splice(r.int(0, 5), 0, [206, null]); const s = sum(v); return { q: `${small(['delivery', 'days'], a)}What does <code>avg(days)</code> return? One decimal.`, num: s / 5, tol: .051, hint: 'NULL counts neither in the sum nor in the number.', steps: [`Sum: ${s}`, `Rows with a value: 5`, `$${s}/5 = ${plain(s / 5, 1)}$. With <code>COALESCE(days, 0)</code> it would be ${plain(s / 6, 1)}`] }; } },
    { s: 'True, false, unknown', make: r => { const st = [5, 8, 12, 20, null, null], a = Array.from({ length: 6 }, (_, i) => [301 + i, r.pick(st), r.pick(['yes', 'no', null])]), m = r.pick([7, 10]), or = r.int(0, 1), t = x => { const p = x[1] === null ? null : x[1] > m, q = x[2] === null ? null : x[2] === 'yes'; return or ? (p === true || q === true ? true : p === null || q === null ? null : false) : (p === false || q === false ? false : p === null || q === null ? null : true); }, n = a.filter(x => t(x) === true).length; return { q: `${small(['parcel', 'weight', 'insured'], a)}How many rows does this return?${code(`WHERE weight > ${m} ${or ? 'OR' : 'AND'} insured = 'yes'`)}`, num: n, tol: .1, hint: or ? 'One true part is enough, even if the other is unknown.' : 'Both parts must be true. Unknown is not enough.', steps: a.map(x => `${x[0]}: ${t3(x[1] === null ? null : x[1] > m)} ${or ? 'OR' : 'AND'} ${t3(x[2] === null ? null : x[2] === 'yes')} = ${t3(t(x))}`).concat(`${n} row${n === 1 ? '' : 's'} with "true"`) }; } },
    { s: 'Sum with CASE', make: r => { const K = ['goods', 'post', 'hand'], a = Array.from({ length: 6 }, () => [r.pick(K), r.int(1, 12) * (r.int(0, 3) ? 10 : -10)]), k = r.pick(K), v = sum(a.filter(x => x[0] === k && x[1] > 0).map(x => x[1])); return { q: `${small(['kind', 'value'], a)}What is the result?${code(`SELECT sum(CASE WHEN kind = '${k}' AND value > 0\n           THEN value ELSE 0 END) FROM t`)}`, num: v, tol: .1, hint: 'Each row adds its value or 0.', steps: [`Row by row: ${a.map(x => x[0] === k && x[1] > 0 ? x[1] : 0).join(' + ')}`, `Sum: ${v}`] }; } },
    { s: 'Rows after grouping by two columns', make: r => { const a = Array.from({ length: 8 }, () => [r.pick(LAND.slice(0, 3)), r.pick(['Oct', 'Nov', 'Dec'])]), u = new Set(a.map(x => x.join())); return { q: `${small(['country', 'month'], a)}How many rows does this return?${code(`SELECT country, month, count(*)\nFROM t GROUP BY country, month`)}`, num: u.size, tol: .1, hint: 'Count the different pairs that really appear.', steps: [`Pairs: ${[...u].map(x => x.replace(',', ' ')).join('; ')}`, `${u.size} different pairs. Pairs without a row do not appear`] }; } },
    { s: 'WHERE, then HAVING', make: r => { const a = mini(r, 9), m = r.pick([50, 80, 100]), h = 2, g = ABC.slice(0, 4).map(k => [k, a.filter(x => x[1] === k && x[2] >= m).length]), n = g.filter(x => x[1] >= h).length; return { q: `${small(['invoice', 'customer', 'value'], a)}How many rows does this return?${code(`SELECT customer, count(*) FROM t\nWHERE value >= ${m}\nGROUP BY customer\nHAVING count(*) >= ${h}`)}`, num: n, tol: .1, hint: 'First throw away the rows with small values. Then count per customer.', steps: [`After WHERE: ${g.map(x => `${x[0]} ${x[1]}`).join(', ')}`, `Groups with at least ${h}: ${n}`] }; } },
    { s: 'Three kinds of count', make: r => { const a = mini(r, 8, 2), n = a.filter(x => x[1] !== null), d = new Set(n.map(x => x[1])).size, w = r.int(0, 1); return { q: `${small(['invoice', 'customer', 'value'], a)}What does <code>count(${w ? 'DISTINCT ' : ''}customer)</code> return?`, num: w ? d : n.length, tol: .1, hint: w ? 'Different customers, without NULL.' : 'Rows in which the customer is not NULL.', steps: [`Rows with a customer: ${n.length}`, ...(w ? [`Different ones: ${[...new Set(n.map(x => x[1]))].join(', ')}, so ${d}`] : [])] }; } },
    { s: 'Whole number division', make: r => { const n = r.int(30, 90), k = r.int(5, n - 5), p = r.int(0, 1), v = p ? 100 * k / n : Math.floor(100 * k / n); return { q: `${k} of ${n} documents are credit notes. What does SQLite return for <code>${p ? '100.0' : '100'} * ${k} / ${n}</code>? ${p ? 'One decimal.' : ''}`, num: v, tol: p ? .051 : .001, hint: p ? 'With 100.0 it is a decimal division.' : 'All numbers are whole, so the result is cut to a whole number.', steps: [`$${100 * k} / ${n} = ${plain(100 * k / n, 3)}$`, p ? `Rounded: ${plain(v, 1)}` : `The part after the point is cut off: ${v}`] }; } },
    { s: 'Rows of a left join', make: r => { const c = LAND.slice(0, 4), o = Array.from({ length: r.int(4, 7) }, (_, i) => [101 + i, r.pick([...c.slice(0, 3), 'Malta'])]), n = c.map(k => o.filter(x => x[1] === k).length), v = sum(n.map(x => Math.max(1, x))); return { q: `<div class="mini-p">${small(['country'], c.map(x => [x]))}${small(['invoice', 'country'], o)}</div>How many rows does <code>countries LEFT JOIN orders ON the same country</code> have?`, num: v, tol: .1, hint: 'Each country gives as many rows as it has orders, but at least one.', steps: [`Orders per country: ${c.map((k, i) => `${k} ${n[i]}`).join(', ')}`, `With at least one row each: ${n.map(x => Math.max(1, x)).join(' + ')} = ${v}`] }; } },
    { s: 'Condition in ON or in WHERE', make: r => { const c = LAND.slice(0, 4), o = Array.from({ length: 6 }, (_, i) => [101 + i, r.pick(c.slice(0, 3)), r.int(1, 28)]), m = r.pick([10, 15, 20]), w = r.int(0, 1), h = c.map(k => o.filter(x => x[1] === k && x[2] >= m).length), v = w ? h.filter(x => x).length : 4; return { q: `<div class="mini-p">${small(['country'], c.map(x => [x]))}${small(['invoice', 'country', 'day'], o)}</div>How many <b>countries</b> are in the result?${code(w ? `FROM countries c LEFT JOIN orders o\n  ON o.country = c.country\nWHERE o.day >= ${m}\nGROUP BY c.country` : `FROM countries c LEFT JOIN orders o\n  ON o.country = c.country AND o.day >= ${m}\nGROUP BY c.country`)}`, num: v, tol: .1, hint: w ? 'WHERE throws away every row with NULL or a small day.' : 'A condition in ON never removes a row of the left table.', steps: w ? [`Orders with day ≥ ${m}: ${c.map((k, i) => `${k} ${h[i]}`).join(', ')}`, `Only countries with at least one: ${v}`] : ['Every country of the left table stays', 'So there are 4 countries. Some have the count 0'] }; } },
    { s: 'Who has no partner?', make: r => { const c = Array.from({ length: 6 }, (_, i) => 'P' + (i + 1)), o = Array.from({ length: r.int(4, 7) }, () => [r.pick(c), r.int(1, 9)]), n = c.filter(k => !o.some(x => x[0] === k)); return { q: `The table products has the codes ${c.join(', ')}. This is the table lines:${small(['code', 'quantity'], o)}How many rows does this return?${code(`FROM products p LEFT JOIN lines l ON l.code = p.code\nWHERE l.code IS NULL`)}`, num: n.length, tol: .1, hint: 'Products that never appear in lines.', steps: [`In lines: ${[...new Set(o.map(x => x[0]))].sort().join(', ')}`, `Missing: ${n.join(', ') || 'none'}`] }; } },
    { s: 'NOT IN with a gap', make: r => { const c = ABC, l = [...new Set([r.pick(c), r.pick(c)])], g = r.int(0, 1), n = g ? 0 : c.length - l.length; return { q: `The table customers has the rows ${c.join(', ')}. The query in brackets returns the list: ${[...l, ...(g ? ['NULL'] : [])].join(', ')}. How many rows does <code>WHERE customer NOT IN (…)</code> return?`, num: n, tol: .1, hint: 'Is there a NULL in the list?', steps: g ? ['One comparison with NULL is unknown for every customer', 'So the whole condition is never true: 0 rows'] : [`No NULL in the list, so it works as expected`, `$${c.length} - ${l.length} = ${n}$`] }; } },
    { s: 'A sum that was copied', make: r => { const a = Array.from({ length: 3 }, (_, i) => [101 + i, r.int(1, 5), r.int(1, 6) * 5]), v = sum(a.map(x => x[1] * x[2])), t = sum(a.map(x => x[2])); return { q: `Three orders with their number of lines and their freight:${small(['invoice', 'lines', 'freight'], a)}Somebody joins orders with lines and writes <code>sum(freight)</code>. Which number does he get?`, num: v, tol: .1, hint: 'Each order appears once for each of its lines.', steps: [`$${a.map(x => `${x[1]} \\cdot ${x[2]}`).join(' + ')} = ${v}$`, `The true sum is ${t}`] }; } },
    { s: 'Average per order', make: r => { const o = Array.from({ length: 3 }, (_, i) => Array.from({ length: r.int(1, 3) }, () => [101 + i, r.int(2, 20) * 5])), a = o.flat(), t = sum(a.map(x => x[1])); return { q: `${small(['invoice', 'value of the line'], a)}What is the average value of an <b>order</b>? One decimal.`, num: t / 3, tol: .051, hint: 'First the sum per invoice, then the average of these sums.', steps: [`Per order: ${o.map(x => sum(x.map(y => y[1]))).join(', ')}`, `$${t} / 3 = ${plain(t / 3, 1)}$. The average line would be ${plain(t / a.length, 1)}`] }; } },
    { s: 'Share of the total', make: r => { const a = LAND.slice(0, 4).map(k => [k, r.int(4, 40) * 10]), t = sum(a.map(x => x[1])), i = r.int(0, 3); return { q: `${small(['country', 'value'], a)}What does this give for ${a[i][0]}? One decimal.${code(`100.0 * value / (SELECT sum(value) FROM t)`)}`, num: 100 * a[i][1] / t, tol: .051, hint: 'The query in brackets is one number: the total.', steps: [`Total: ${t}`, `$100 \\times ${a[i][1]} / ${t} = ${plain(100 * a[i][1] / t, 1)}\\%$`] }; } },
    { s: 'Cells to change', make: r => { const o = r.int(20, 90) * 10, l = r.int(4, 18), c = r.int(4, 12); return { q: `One wide sheet has a row for each order line. A shop placed ${o} orders with ${l} lines each. The shop gets a new phone number, and the phone is a column of the sheet. How many cells must change? (In separate tables it would be one.)`, num: o * l, tol: .1, hint: 'The phone is repeated in every line.', steps: [`$${o} \\times ${l} = ${fmt(o * l)}$ cells`, 'Each forgotten cell creates a contradiction'] }; } },
    { s: 'What does the table accept?', make: r => { const seen = new Set(), a = Array.from({ length: 7 }, () => [r.int(1, 4), r.pick([5, 8, 12, -3, 0, null, 6]), r.pick([2, 4, 4, null])]); let n = 0; const s = a.map(x => { const why = x[1] === null || x[2] === null ? 'an empty cell' : x[1] <= 0 ? 'the quantity is not above 0' : seen.has(x[0]) ? 'the key exists already' : ''; if (!why) { seen.add(x[0]); n++; } return `${x[0]}, ${x[1] ?? 'NULL'}, ${x[2] ?? 'NULL'}: ${why ? 'refused, ' + why : 'accepted'}`; }); return { q: `Rules: <code>line_no</code> is the PRIMARY KEY, <code>quantity</code> is NOT NULL with CHECK (quantity &gt; 0), <code>price</code> is NOT NULL. These rows arrive from top to bottom, and wrong rows are skipped:${small(['line_no', 'quantity', 'price'], a)}How many are accepted?`, num: n, tol: .1, hint: 'A refused row does not use up its key.', steps: s }; } },
    { s: 'Halving', make: r => { const n = r.pick([500, 3000, 20000, 70000, 400000, 2000000, 9000000]) * r.int(1, 3), v = lg(n); return { q: `A sorted list has ${fmt(n)} entries. How many looks does a search by halving need at most, by the formula $k \\ge \\log_2 n$?`, num: v, tol: .1, hint: `$2^{10} = 1{,}024$, and $2^{20}$ is about a million.`, steps: [`$2^{${v - 1}} = ${fmt(2 ** (v - 1))}$ is too small`, `$2^{${v}} = ${fmt(2 ** v)}$ is enough, so $k = ${v}$`] }; } },
    { s: 'Levels of an index', make: r => { const k = r.pick([50, 100, 200, 250]), n = r.pick([30000, 200000, 900000, 4000000, 60000000]), h = P(n, k); return { q: `Each page of an index holds ${k} keys. How many levels are needed for ${fmt(n)} rows?`, num: h, tol: .1, hint: `Multiply ${k} by itself until the result is at least ${fmt(n)}.`, steps: Array.from({ length: h }, (_, i) => `${i + 1} level${i ? 's' : ''}: ${fmt(k ** (i + 1))} rows`) }; } },
    { s: 'Time when the table grows', make: r => { const t = r.int(2, 9), f = r.pick([100, 500, 1000, 5000]); return { q: `A full scan of 100,000 rows takes ${t} ms. How many <b>seconds</b> does it take for ${fmt(f * 1e5)} rows? One decimal.`, num: t * f / 1000, tol: .051, hint: 'The time grows in proportion to the rows. 1,000 ms = 1 s.', steps: [`${fmt(f)} times as many rows`, `$${t} \\times ${fmt(f)} = ${fmt(t * f)}$ ms $= ${plain(t * f / 1000, 1)}$ s`] }; } },
    { s: 'When does an index pay off?', make: r => { const S = r.pick([.4, .8, 1.5, 3]), I = .002, c = r.pick([.0001, .0002]), w = r.int(5, 60) * 10000, v = w * c / (S - I); return { q: `A scan takes ${S} s, a search with the index ${I} s. Each new row costs ${c} s more. There are ${fmt(w)} new rows a day. How many searches a day are needed, so that the index pays off? One decimal.`, num: v, tol: .06, hint: '$r = \\frac{w\\,c}{S - I}$', steps: [`Paid: $${fmt(w)} \\times ${c} = ${plain(w * c, 1)}$ s a day`, `Saved per search: $${S} - ${I} = ${plain(S - I, 3)}$ s`, `$${plain(w * c, 1)} / ${plain(S - I, 3)} = ${plain(v, 1)}$`] }; } }],
  quiz: [
    { q: 'What does <code>WHERE country = \'Spain\' OR country = \'Italy\' AND day &gt;= \'2011-06-01\'</code> return?', opts: [['All orders of Spain, and those of Italy since June', 'AND binds more strongly than OR.'], ['Orders of both countries since June', 'For this you need brackets or IN.'], ['An error', 'The query is correct. It only means something else.']] },
    { q: 'A query without <code>ORDER BY</code> has given sorted rows for a year. What can you conclude?', opts: [['Nothing. Tomorrow the order may be different', 'Without ORDER BY the order is undefined.'], ['The table is sorted by its key', 'It may be stored like this today. Nobody promises it.'], ['ORDER BY is not needed for this table', 'If the order matters, write it.']] },
    { q: 'A table of 100 parcels: 30 have the status "late", 50 have "on time", 20 have no status. How many rows does <code>WHERE status &lt;&gt; \'late\'</code> return?', num: 50, tol: .1, hint: 'What is the answer for a parcel without a status?', why: 'The 20 parcels without a status give "unknown" and are thrown away.' },
    { q: 'In which order does a query work?', opts: [['FROM, WHERE, GROUP BY, HAVING, SELECT, ORDER BY', 'First the rows, then the groups, then the columns, and the sorting at the end.'], ['SELECT, FROM, WHERE, GROUP BY, HAVING, ORDER BY', 'This is the order in which you write it.'], ['FROM, GROUP BY, WHERE, SELECT, HAVING, ORDER BY', 'WHERE looks at single rows, so it must come before the groups.']] },
    { q: 'You want the average number of days per carrier, but only for carriers with at least 20 deliveries. Where does "at least 20" belong?', opts: [['HAVING', 'It is a condition on the group.'], ['WHERE', 'There are no counts yet.'], ['ON', 'ON connects tables.']] },
    { q: '40 countries are on the left, 500 orders on the right. 30 countries have orders, and every order has a country from the list. How many rows does the left join have?', num: 510, tol: .1, hint: 'Every order gives a row. What about the countries without orders?', why: '500 rows with orders, and one row for each of the 10 countries without.' },
    { q: 'A left join should show all suppliers with their late deliveries of this year. Suppliers without late deliveries are missing in the result. What is the most likely mistake?', opts: [['The condition on the delivery stands in WHERE', 'There it removes the rows with NULL. It belongs into ON.'], ['The suppliers have no key', 'Then the join would find nothing or too much.'], ['GROUP BY is missing', 'Without it there would be more rows, not fewer suppliers.']] },
    { q: 'A query with <code>NOT IN (SELECT …)</code> returns no rows, although you expected some. What do you check first?', opts: [['Whether the list contains NULL', 'One NULL makes the condition unknown for every row.'], ['Whether the table has an index', 'An index changes the time, never the result.'], ['Whether the names have the right order', 'The order of a list does not matter.']] },
    { q: 'Order 1 has 3 lines and a delivery fee of 10. Order 2 has 1 line and a fee of 20. After a join of orders and lines you write <code>sum(fee)</code>. What do you get?', num: 50, tol: .1, hint: 'Each order appears once per line.', why: '$3 \\cdot 10 + 1 \\cdot 20 = 50$ instead of 30.' },
    { q: 'What is the best way to avoid the mistake of the last question?', opts: [['Bring the lines to one row per order first, then join', 'Then one row is one order, and the fee belongs to it.'], ['Write <code>sum(DISTINCT fee)</code>', 'It looks good here. But two orders with the same fee would be counted once.'], ['Divide the sum by the average number of lines', 'This is right only if all orders have the same number of lines.']] },
    { q: 'The address of a warehouse is stored in each of 80,000 deliveries. The warehouse moves. What is the real problem with this design?', opts: [['One fact is stored in many places, so the copies can contradict each other', 'The address describes the warehouse. It belongs into a table of warehouses, once.'], ['80,000 rows are too many for a database', 'That is a small table.'], ['Addresses should not be stored as text', 'Text is fine.']] },
    { q: 'A table grows from 1 million to 1 billion rows. A search with an index that halves the rest needs 20 looks for a million. How many for a billion?', num: 30, tol: .1, hint: 'A billion is a million times $2^{10}$, about.', why: '1,000 is about $2^{10}$, so ten more looks are enough.' },
    { q: 'Which query can use an index on <code>orders(day)</code>?', opts: [['<code>WHERE day &gt;= \'2011-11-01\'</code>', 'The column stands alone, so the sorted list can be used.'], ['<code>WHERE substr(day, 6, 2) = \'11\'</code>', 'The function hides the column. Every row must be read.'], ['<code>WHERE day LIKE \'%-01\'</code>', 'The beginning is unknown, so the sorting does not help.']] }],
  handoff: ['t5', 'You can now ask a real database a real question, and you know the places where a query lies without an error. In lesson D5 you will return to SQL: rows that look at their neighbors, and queries that run every night. The next lesson, T5, is about random variables. They put numbers on the uncertain things that you have counted here.'],
  figs: {
    schema(b) { figure(b, 'Four tables and their connections', 'Point at a key or tap it. The other tables with the same key light up.'); const T = [['countries', '37 rows', [['country', 1], ['zone'], ['freight']]], ['orders', '2,406 rows', [['invoice', 1], ['customer'], ['day'], ['time'], ['country', 2]]], ['lines', '46,431 rows', [['invoice', 2], ['code', 2], ['quantity'], ['price']]], ['products', '2,807 rows', [['code', 1], ['name']]]];
      const o = el(`<div class="schema">${T.map(([n, k, c]) => `<div><b>${n}</b><small>${k}</small><ul>${c.map(([x, t]) => `<li>${t ? `<button type="button" data-c="${x}">${x}<i>${t === 1 ? 'key' : 'points to a key'}</i></button>` : x}</li>`).join('')}</ul></div>`).join('')}</div>`), say = el('<p class="say" role="status"></p>'); b.append(o, say);
      const M = { country: 'orders.country points to countries.country. A country has many orders, an order has one country.', invoice: 'lines.invoice points to orders.invoice. An order has many lines, a line belongs to one order.', code: 'lines.code points to products.code. A product appears in many lines.' }, on = c => { $$('button', o).forEach(x => x.classList.toggle('on', x.dataset.c === c)); say.textContent = M[c]; }; o.onclick = o.onpointerover = e => { const x = e.target.closest('button'); if (x) on(x.dataset.c); }; on('invoice'); },
    logic(b) { figure(b, 'What does WHERE keep?', 'Six orders, one without a customer and one without a value. Choose a condition.'); const D = [[1, 'A', 120], [2, 'B', 40], [3, null, 90], [4, 'A', null], [5, null, 20], [6, 'C', 200]], n = (v, f) => v === null ? null : f(v), and = (p, q) => p === false || q === false ? false : p === null || q === null ? null : true, or = (p, q) => p === true || q === true ? true : p === null || q === null ? null : false, not = p => p === null ? null : !p, A = x => n(x[1], v => v === 'A'), V = x => n(x[2], v => v > 50);
      const C = { a: ["customer = 'A'", A], b: ["customer <> 'A'", x => not(A(x))], c: ["customer = 'A' OR customer <> 'A'", x => or(A(x), not(A(x)))], d: ["customer = 'A' AND value > 50", x => and(A(x), V(x))], e: ["customer = 'A' OR value > 50", x => or(A(x), V(x))], f: ['customer IS NULL', x => x[1] === null] }; let k = 'a'; const o = el('<div class="scroll"></div>'), say = el('<p class="say" role="status"></p>');
      const go = () => { const v = D.map(C[k][1]); o.innerHTML = `<table class="grid"><thead><tr><th class="n">order</th><th>customer</th><th class="n">value</th><th>answer</th></tr></thead><tbody>${D.map((x, i) => `<tr class="${v[i] === true ? 'keep' : 'drop'}"><td class="n">${x[0]}</td><td>${x[1] ?? '<i class="null">NULL</i>'}</td><td class="n">${x[2] ?? '<i class="null">NULL</i>'}</td><td><b>${t3(v[i])}</b></td></tr>`).join('')}</tbody></table>`; const q = v.filter(x => x === true).length, u = v.filter(x => x === null).length; say.innerHTML = `<b>${q} row${q === 1 ? '' : 's'} kept.</b> ${u ? `${u} time${u === 1 ? '' : 's'} the answer is unknown, and the row is lost.` : 'No answer is unknown.'}`; };
      b.append(seg('Condition', Object.entries(C).map(([i, x]) => [i, `<code>${x[0].replace(/</g, '&lt;')}</code>`]), k, v => { k = v; go(); }), o, say); go(); },
    bridge(b) { figure(b, 'From goods to the total', 'Thousand pounds, December 2010 to December 2011, all countries outside the United Kingdom.'); const S = [['Goods', X.goods, 0], ['Credit notes', X.back, 1], ['Postage', X.post, 1], ['By hand', X.hand, 1], ['Total', X.total, 0]]; plot(b, 250, w => { const n = S.length, k = (w - 8) / n, lo = 1440000, hi = 1590000, Y = v => 200 - (v - lo) / (hi - lo) * 170; let at = 0; return S.map(([t, v, d], i) => { const from = d ? at : lo, to = d ? at + v : v; at = to; const y = Math.min(Y(from), Y(to)), h = Math.max(3, Math.abs(Y(from) - Y(to))), x = 4 + i * k; return `<rect x="${x}" y="${y}" width="${k - 8}" height="${h}" rx="3" fill="var(--${d ? (v < 0 ? 'hot' : 'navy') : 'teal'})"/><text class="b" x="${x + (k - 8) / 2}" y="${y - 7}" text-anchor="middle">${d && v > 0 ? '+' : ''}${fmt(v / 1000)}</text><text x="${x + (k - 8) / 2}" y="222" text-anchor="middle"${w < 480 ? ' style="font-size:11px"' : ''}>${t}</text>`; }).join('') + `<path d="M0 200H${w}" stroke="var(--line)"/>`; }, 'Goods, credits, postage and corrections add up to the total'); b.append(el('<p class="say">The axis does not start at zero, so that you can see the small steps. The large bars must not be compared by their height.</p>')); },
    pipe(b) { figure(b, 'One query, step by step', 'Countries with at least 100 orders, without credit notes.'); const Q = [['FROM orders', 'FROM', '2,406 rows. One row is one document.', 2406], ["WHERE invoice NOT LIKE 'C%'", 'WHERE', '1,942 rows. The credit notes are gone.', 1942], ['GROUP BY country', 'GROUP BY', '37 groups. From now on, one row is a country.', 37], ['HAVING count(*) >= 100', 'HAVING', '3 groups are large enough.', 3], ['SELECT country, count(*) AS orders', 'SELECT', '3 rows with two columns. The name "orders" exists only now.', 3], ['ORDER BY orders DESC', 'ORDER BY', 'Germany 457, France 392, EIRE 288.', 3]], W = [4, 0, 1, 2, 3, 5]; let k = 0;
      const o = el('<div class="pipe"></div>'), say = el('<p class="say" role="status"></p>'), go = () => { o.innerHTML = `<pre class="show">${W.map(i => `<span class="${i === k ? 'on' : i < k ? 'was' : ''}">${Q[i][0].replace(/</g, '&lt;')}</span>`).join('')}</pre><ol>${Q.map((q, i) => `<li class="${i === k ? 'on' : i < k ? 'was' : ''}"><b>${q[1]}</b><span>${i <= k ? fmt(q[3]) : ''}</span></li>`).join('')}</ol>`; say.innerHTML = `<b>Step ${k + 1}, ${Q[k][1]}.</b> ${Q[k][2]}`; back.disabled = !k; next.disabled = k === Q.length - 1; }, back = el('<button type="button">Back</button>'), next = el('<button type="button" class="go">Next step</button>'); back.onclick = () => { k--; go(); }; next.onclick = () => { k++; go(); }; b.append(o, say); const r = el('<div class="row"></div>'); r.append(back, next); b.append(r); go(); },
    onwhere(b) { figure(b, 'ON or WHERE?', 'Four countries on the left, five orders on the right. We want the orders since 1 December.'); let k = 'on'; const C = ['Austria', 'Greece', 'Malta', 'Romania'], O = [['Austria', '11-20'], ['Austria', '12-05'], ['Greece', '12-01'], ['Malta', '11-02'], ['Malta', '11-28']], o = el('<div class="scroll"></div>'), q = el('<pre class="show"></pre>'), say = el('<p class="say" role="status"></p>');
      const go = () => { const J = C.flatMap(c => { const m = O.filter(x => x[0] === c && (k === 'where' || x[1] >= '12')); return m.length ? m.map(x => [c, x[1]]) : [[c, null]]; }), keep = x => k === 'on' || (x[1] !== null && x[1] >= '12'); q.textContent = `FROM countries AS c\nLEFT JOIN orders AS o\n  ON o.country = c.country${k === 'on' ? "\n AND o.day >= '12-01'" : "\nWHERE o.day >= '12-01'"}`; o.innerHTML = `<table class="grid"><thead><tr><th>country</th><th>day of the order</th><th>${k === 'on' ? 'result' : 'is day ≥ 12-01?'}</th></tr></thead><tbody>${J.map(x => `<tr class="${keep(x) ? 'keep' : 'drop'}"><td>${x[0]}</td><td>${x[1] ?? '<i class="null">NULL</i>'}</td><td><b>${k === 'on' ? 'stays' : t3(x[1] === null ? null : x[1] >= '12')}</b></td></tr>`).join('')}</tbody></table>`; const n = new Set(J.filter(keep).map(x => x[0])).size; say.innerHTML = k === 'on' ? '<b>All 4 countries stay.</b> Two of them have no order in December. Their count is 0.' : `<b>Only ${n} of 4 countries are left.</b> Malta has orders, but none in December. Romania has none at all. Both are gone.`; };
      b.append(seg('Place of the condition', [['on', 'In ON'], ['where', 'In WHERE']], k, v => { k = v; go(); }), q, o, say); go(); },
    anomaly(b) { figure(b, 'One fact, many places', 'The customer 12583 is really in Belgium. Correct it: tap the cells with the wrong country.'); let wide = true, done = new Set(); const L = [['536370', '12583', 'Alarm clock pink', 24], ['536370', '12583', 'Alarm clock red', 24], ['536852', '12686', 'Lunch box', 12], ['537065', '12583', 'Alarm clock red', 48], ['537065', '12583', 'Tea set', 6], ['537468', '12583', 'Lunch box', 12]], C = [['12583'], ['12686']], o = el('<div class="scroll"></div>'), say = el('<p class="say" role="status"></p>');
      const cell = (i, c) => c === '12583' ? `<button type="button" data-i="${i}" class="cellb${done.has(i) ? ' ok' : ''}">${done.has(i) ? 'Belgium' : 'France'}</button>` : 'France', go = () => { const need = (wide ? L.map((x, i) => [x[1], i]) : C.map((x, i) => [x[0], i])).filter(x => x[0] === '12583').length, n = done.size; o.innerHTML = wide ? `<table class="grid"><thead><tr><th>invoice</th><th>customer</th><th>country</th><th>product</th><th class="n">quantity</th></tr></thead><tbody>${L.map((x, i) => `<tr><td>${x[0]}</td><td>${x[1]}</td><td>${cell(i, x[1])}</td><td>${x[2]}</td><td class="n">${x[3]}</td></tr>`).join('')}</tbody></table>` : `<table class="grid"><thead><tr><th>customer</th><th>country</th></tr></thead><tbody>${C.map((x, i) => `<tr><td>${x[0]}</td><td>${cell(i, x[0])}</td></tr>`).join('')}</tbody></table>`; say.innerHTML = n === 0 ? `${need} cell${need > 1 ? 's' : ''} to correct.` : n < need ? `<b class="warn">The table contradicts itself.</b> ${n} of ${need} cells are corrected. Where is customer 12583 now?` : `<b>Correct.</b> You changed ${need} cell${need > 1 ? 's' : ''}.${wide ? ' With 1,000 lines you would need a search, and luck.' : ' There is only one place, so it cannot contradict itself.'}`; };
      o.onclick = e => { const x = e.target.closest('[data-i]'); if (x) { done.add(+x.dataset.i); go(); } }; b.append(seg('Design', [['w', 'One wide sheet'], ['s', 'A table of customers']], 'w', v => { wide = v === 'w'; done = new Set(); go(); }), o, say); go(); },
    search(b) { figure(b, 'Three ways to find one row', 'How many looks are needed? One look is one row, or one page of the index.'); let e = 5; const o = el('<div></div>'), say = el('<p class="say" role="status"></p>'), go = () => { const n = 10 ** e, a = n, h = lg(n), t = P(n, 100), f = v => Math.log10(v) + .35; flow(o, [['Read everything', a, 'hot'], ['Halve each time', h, 'navy'], ['Tree with 100 keys per page', t, 'teal']].map(([s, v, c]) => `<div class="hbar ${c}" data-m="${s}"><span>${s}</span><i data-w="${s}" style="width:${f(v) / (10 + .35) * 100}%"></i><b>${fmt(v)}</b></div>`).join('')); say.innerHTML = `${fmt(n)} rows. If one look takes a millionth of a second, reading everything takes <b>${n / 1e6 < 1 ? fmt(n / 1e3, n < 1e3 ? 1 : 0) + ' milliseconds' : n / 1e6 < 120 ? fmt(n / 1e6) + ' seconds' : n / 6e7 < 120 ? fmt(n / 6e7) + ' minutes' : fmt(n / 3.6e9, 1) + ' hours'}</b>. The tree needs ${t} looks.`; }; b.append(o); controls(b, range('Rows in the table', { min: 2, max: 10, value: e, show: v => fmt(10 ** v) }, v => { e = v; go(); })); b.append(say, el('<p class="soft">Each step to the right is ten times as long. On a normal scale you would not see the two short bars.</p>')); go(); } } }; }
