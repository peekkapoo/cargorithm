/* T12: vectors and matrices. The furniture factory is invented and can be checked by hand. The 500 products with 48 weeks are real (data/s3-demand.js, source `ret`). */
{ const R = String.raw, { sum, mean } = Stat, root = Math.sqrt,
  plain = (x, d = 0) => fmt(x, d).replace(/,/g, '').replace('−', '-'), pc = (x, d = 0) => fmt(x * 100, d) + '%',
  dot = (a, b) => sum(a.map((x, i) => x * b[i])), len = a => root(dot(a, a)), mul = (A, B) => A.map(r => B[0].map((_, j) => dot(r, B.map(q => q[j])))), T = A => A[0].map((_, j) => A.map(r => r[j])),
  mat = A => `\\begin{pmatrix} ${A.map(r => r.map(v => typeof v === 'number' ? plain(v, Number.isInteger(+v.toFixed(6)) ? 0 : 2) : v).join(' & ')).join(' \\\\ ')} \\end{pmatrix}`, col = a => mat(a.map(x => [x])), row = a => mat([a]),
  PARTS = ['Boards', 'Legs', 'Screws', 'Handles'], ITEMS = ['Desk', 'Shelf', 'Cabinet'], MANY = ['Desks', 'Shelves', 'Cabinets'], RAW = ['Wood, m²', 'Steel, kg', 'Paint, liters'],
  A = [[2, 4, 5], [4, 0, 4], [16, 24, 30], [1, 0, 2]], X = [30, 20, 10], NEED = A.map(r => dot(r, X)), PRICE = [60, 25, .5, 15], COST = T(A).map(c => dot(c, PRICE)),
  B = [[1.2, 0, 0, 0], [0, .8, .01, .1], [.1, .05, 0, 0]], BA = mul(B, A), WEEK = [[30, 40, 20, 35], [20, 10, 30, 25], [10, 15, 20, 10]], AW = mul(A, WEEK),
  /* Real products */
  P = Real.products, Y = P.map(p => p.weeks), TOT = Y.map(sum), LEN = Y.map(len), nice = i => P[i].name.replace(/\s+/g, ' ').trim(), find = n => P.findIndex(p => p.name.replace(/\s+/g, ' ').startsWith(n)),
  cos = (i, j) => dot(Y[i], Y[j]) / LEN[i] / LEN[j], far = (i, j) => len(Y[i].map((v, t) => v - Y[j][t])), near = (i, f, n = 6) => P.map((_, j) => j).filter(j => j !== i).map(j => [j, f(i, j)]).sort((a, b) => a[1] - b[1]).slice(0, n),
  HEART = find('Wooden Heart Christmas'), CHAIN = find('Paper Chain Kit 50'), PIZZA = find('Pizza Plate'), PUP = find('Doormat Welcome Puppies'), FLOCK = find('Doormat Black Flock'), PICNIC = find('Picnic Basket Wicker'), LUNCH = find('Lunch Bag Red'), HOT = find('Chocolate Hot Water'),
  noMax = (i, j) => { const k = Y[i].map((_, t) => t).filter(t => Y[i][t] < 300); return dot(k.map(t => Y[i][t]), k.map(t => Y[j][t])) / len(k.map(t => Y[i][t])) / len(k.map(t => Y[j][t])); },
  tab = (h, rows) => `<div class="scroll"><table><thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,
  NP = 'import numpy as np\n',
  FACT = R`A = np.array([[2, 4, 5],        # boards per desk, shelf, cabinet
              [4, 0, 4],        # legs
              [16, 24, 30],     # screws
              [1, 0, 2]])       # handles
`;
Lessons.t12 = { code: 'T12', title: 'Vectors and matrices', cpim: null, lead: 'A list of numbers can be an order, a price list or a year of sales. A table can be a recipe, a map or a plan. In this lesson lists and tables become things that you can add, measure and multiply. After it, the parts for a whole factory fit into one line, and every method of the next two years can be written down.', strands: [],
  days: [['A list with an order', ['list', 'combine', 'dot', 'drill1'], 60, 'You will write orders as vectors, and calculate a cost, a weight and an average with the same small operation.'],
    ['How far apart?', ['length', 'far', 'units', 'drill2'], 60, 'You will measure the distance between two products with 48 numbers each, and see how a unit can spoil it.'],
    ['The angle between two products', ['schwarz', 'angle', 'twins', 'drill3'], 65, 'You will prove the most useful inequality of the course, and find products that sell in the same rhythm.'],
    ['A table that does something', ['table', 'two', 'plane', 'drill4'], 65, 'You will calculate the parts for a whole order in one step, and see what a matrix does to a drawing.'],
    ['One machine after another', ['chain', 'order', 'back', 'drill5'], 70, 'You will derive the strange rule for multiplying two tables, and use it forwards and backwards.'],
    ['Whole tables in one line', ['numpy', 'groups', 'traps', 'drill6'], 65, 'You will write a year of a shop in one line of Python, and avoid the three mistakes that everybody makes.'],
    ['Four weeks on one page', ['weeks', 'sparse', 'report', 'drill7'], 60, 'You will turn a plan into parts, hours and money, find the week that does not work, and repair it.']],
  sections: [
  /* ================= Part 1 ================= */
  { id: 'list', lens: 'sc', title: 'Three numbers, one order', html: R`
<p>In stage 2 almost every problem had one product, or one rule for many products. From now on we plan whole factories: many products, many parts, many weeks at the same time. If you try this with the tools of T1, you drown in letters. You would need one name for the desks in week 1, another one for the desks in week 2, and so on, thousands of them. The mathematics behind it is not difficult. What we need is a new way of writing. This lesson gives you the language, and the rest of the stage uses it on every page.</p>
<p>A small factory in Da Nang makes office furniture: desks, shelves and cabinets. A customer orders 30 desks, 20 shelves and 10 cabinets. You can write this in a sentence, or you can write</p>
$$x = ${col(X)}$$
<p>This is a [[vector::A list of numbers in a fixed order. Every position has a meaning]]. It looks like nothing special, but the important word is <b>order</b>. The first place always means desks, the second shelves, the third cabinets. As long as everybody keeps to it, you do not have to write the names any more. In T1, one letter stood for one number. Now one letter stands for a whole order. In Python (D1), it is a list with a fixed order.</p>
<p>Is this only a shorter way to write? For three products it is. But a way of writing can also change what you are able to think. Nobody would like to divide with Roman numbers.</p>
<p>A single number of the vector is called an entry, and $x_2 = 20$ is the second one. A vector with 3 entries is called a 3-vector. The warehouse of project 1 had 500 products, so one week of sales was a 500-vector. And one product over a year was a 48-vector. {{vml}} You see that the same table gives you two kinds of vectors, depending on the direction in which you read it.</p>
<p>Nobody can draw an arrow with 500 directions. But you will see that you can calculate with it as if you could. That is the whole trick of this lesson: you think in two dimensions, where you can see everything, and the formulas do not notice how many there really are.</p>
<div data-ask="0"></div>` },
  { id: 'combine', lens: 'math', title: 'Add and stretch', html: R`
<p>A letter for a whole list is only useful if you can calculate with it. What can you do with such a list? Begin with the two simplest things that happen in a sales office.</p>
<p>On Tuesday a second customer orders 10 desks, 0 shelves and 5 cabinets. Together:</p>
$$${col(X)} + ${col([10, 0, 5])} = ${col([40, 20, 15])}$$
<p>Vectors are added place by place. That is allowed only if both have the same length <b>and</b> the same meaning at each place. A computer checks the first condition, but the second is your job. Nobody stops you from adding "desks, shelves, cabinets" to "shelves, cabinets, desks". The result looks fine, and the truck brings the wrong furniture. This is the price of the short writing: the names are gone from the paper, so they must stay in your head.</p>
<p>A number in front stretches the whole vector. The customer wants the same order every month, for a year:</p>
$$12 \cdot ${col(X)} = ${col(X.map(v => v * 12))}$$
<p>With these two operations you can build a [[linear combination::Some vectors, each multiplied by a number, and then added up]], such as $3a + 5b - 2c$. It sounds harmless, but half of applied mathematics is one single question: can I get this vector as a combination of those? How many small and large trucks give me the capacity that I need? Which mixture of three suppliers gives me the right grades? T13 is only about this question.</p>
<div data-ask="1"></div>` },
  { id: 'dot', lens: 'math', title: 'One operation for everything', html: R`
<p>Adding and stretching give you vectors again. But a manager usually asks for one number. So we need an operation that turns lists into a number.</p>
<p>What does the order cost? A desk sells for 2,400 thousand VND, a shelf for 1,500 and a cabinet for 3,000. Multiply place by place, and add:</p>
$$30 \cdot 2{,}400 + 20 \cdot 1{,}500 + 10 \cdot 3{,}000 = 132{,}000$$
<p>You have done this a hundred times: it is the "SUMPRODUCT" of Excel. In mathematics it is called the [[dot product::Multiply two vectors place by place and add everything up. The result is one number]], and it is written like this:</p>
$$\boxed{\;p^T x = p_1 x_1 + p_2 x_2 + \dots + p_n x_n\;}$$
<p>The small $T$ means "lying down": a row, not a column. A row times a column gives one number. Two vectors go in, one number comes out.</p>
<p>Why does such a simple thing get its own sign? Look at what else you know. Put two other lists in, and you get formulas that you have learned in five different lessons:</p>
${tab(['First vector', 'Second vector', 'Dot product'], [['Prices', 'Pieces', 'Value of the order'], ['Weight per piece', 'Pieces', 'Weight of the truck'], ['Probabilities', 'Values', 'Expected value (T5)'], ['Weights $\\alpha(1-\\alpha)^k$', 'Demand of old weeks', 'Smoothed forecast (S6)'], ['Only ones', 'Anything', 'The sum'], ['1 for "belongs to it", otherwise 0', 'Sales of all products', 'Sales of this group'], ['Itself', 'Itself', 'Sum of the squares']])}
<p>They were never five formulas. It was one operation, with other lists. The sixth line deserves a second look. A vector with 0 and 1 is a question in the form of numbers: "Are you a lunch box?" The dot product with the sales gives the answer for all lunch boxes. This is how a computer groups data.</p>
<p>So when you see a sum of products from now on, look for the two lists behind it. Most formulas of the stages 1 and 2 become one short line, and the computer has one very fast operation for all of them.</p>
<div data-ask="2"></div>
<div data-run="0"></div>` },
  { id: 'drill1', lens: 'math', title: 'Practice: lists', html: R`<div data-drills="0-4"></div>` },
  /* ================= Part 2 ================= */
  { id: 'length', lens: 'math', title: 'How long is a list?', html: R`
<p>The last line of the table, a vector times itself, looks useless. Who multiplies pieces with pieces? But it holds the key to a question that we could not answer in stage 1. There, in project 1, you compared products by one number, the value. Now each product is a list of 48 numbers. Can you say which two products are <b>similar</b>? For this you need a distance, and before that a length. For two entries you know it from school.</p>
<p>Two entries are a point on a map, for example 3 km to the east and 4 km to the north. How far is it from home in a straight line? By Pythagoras, it is $\sqrt{3^2 + 4^2} = 5$ km.</p>
<p>What about three entries, 3 east, 4 north, and 12 up? The way on the ground is 5. This way and the height form a new right angle, so the distance is $\sqrt{5^2 + 12^2} = 13$. Put one into the other, and the root in the middle disappears:</p>
$$\sqrt{\big(\sqrt{3^2 + 4^2}\big)^2 + 12^2} = \sqrt{3^2 + 4^2 + 12^2}$$
<p>You can repeat this step as often as you like. After three directions, you cannot draw the right angle any more, but the step stays the same. So for $n$ entries there is no new idea, only a longer sum. We take it as the <b>definition</b> of a length:</p>
$$\boxed{\;\lVert x \rVert = \sqrt{x_1^2 + x_2^2 + \dots + x_n^2} = \sqrt{x^T x}\;}$$
<p>This is the [[norm::The length of a vector: the root of the sum of its squares]]. You know it well, in disguise. Take the vector of all distances from the mean. Its squared length, divided by $n$, is the variance. So a standard deviation is a length, only divided by $\sqrt{n}$. And the RMSE of S6 is the length of the vector of errors, divided by $\sqrt{n}$. When people in data science say "make the error small", they mean: make this arrow short.</p>
<div data-ask="3"></div>` },
  { id: 'far', lens: 'data', title: 'A distance in 48 dimensions', html: R`
<p>If a list has a length, then two lists have a distance: the length of their difference.</p>
$$d(a, b) = \lVert a - b \rVert$$
<p>Take the real shop again. {{ret}} Each of the 500 products is a vector with 48 weeks. Now you can ask the computer: "Which product is nearest to the wooden Christmas heart?" It calculates 499 distances and takes the smallest. This is called the [[nearest neighbor::The vector with the smallest distance to a given one]], and it is one of the oldest methods of machine learning. Its use is easy to see. A new product has no history, so look for its neighbors by color, size and price, and take their demand as the first forecast.</p>
<p>The answer for the heart (${fmt(TOT[HEART])} pieces a year):</p>
${tab(['Nearest by distance', 'Pieces a year', 'Distance'], near(HEART, far, 5).map(([j, d]) => [nice(j), fmt(TOT[j]), fmt(d)]))}
<p>Look at the list as a buyer would, before you read on. Are you satisfied?</p>
<p>The paper chains are good. But snap cards and a harmonica have nothing to do with Christmas. And another article in the shop, a pizza plate in a gift box, sells mostly in the same weeks, but it is not in the list. Why? It sells only ${fmt(TOT[PIZZA])} pieces a year. In a list of large and small products, the distance mostly compares <b>size</b>, while our question was about <b>rhythm</b>. The computer has answered correctly, but another question.</p>
<div data-ask="4"></div>` },
  { id: 'units', lens: 'math', title: 'Grams, kilos and nonsense', html: R`
<p>Size was one reason for a silly answer. There is a second one, and it is even easier to overlook, because it hides in the words above the columns.</p>
<p>You look for the product that is most similar to a lamp of 1.2 kg for 400 thousand VND. Two candidates:</p>
${tab(['', 'Weight', 'Price', 'Distance, weight in kg', 'Distance, weight in g'], [['Lamp', '1.2 kg', '400', '', ''], ['Candidate 1', '1.3 kg', '460', fmt(root(.01 + 3600), 0), fmt(root(1e4 + 3600), 0)], ['Candidate 2', '9 kg', '410', fmt(root(7.8 ** 2 + 100), 0), fmt(root(7800 ** 2 + 100), 0)]])}
<p>In kilograms, candidate 2 wins, a lamp that weighs as much as a bicycle. In grams, candidate 1 wins. The world has not changed, only the unit has. So a distance between vectors with <b>different</b> kinds of entries has no meaning until you decide how much one kilogram counts against one thousand dong. And if you do not decide it, the unit decides for you.</p>
<p>The usual way out: measure each column in its own standard deviations, as in T3. Then an entry says "how unusual is it?", and the unit disappears. If you know that weight matters twice as much for the transport, multiply this column by 2. The distance now contains your opinion. That is not a mistake. It becomes a mistake only if you do not notice it.</p>
<p>For the 48 weeks this problem does not exist, because every entry is "pieces in a week". But the size problem remains, and the next part solves it.</p>
<div data-ask="5"></div>` },
  { id: 'drill2', lens: 'math', title: 'Practice: lengths and distances', html: R`<div data-drills="5-9"></div>` },
  /* ================= Part 3 ================= */
  { id: 'schwarz', lens: 'math', title: 'How large can a dot product be?', html: R`
<p>We want to compare rhythms and forget the size. Two products with the same rhythm are arrows with the same <b>direction</b>, one long and one short. So we must learn to ask about directions and not about lengths. The dot product seems to know something about directions. How much?</p>
<p>Take two vectors $a$ and $b$ with fixed lengths. You may turn them as you like. When is $a^T b$ largest? Try it with $a = (3, 4)$ and a $b$ of length 5: with $(5, 0)$ you get 15, with $(0, 5)$ 20, with $(3, 4)$ 25, with $(4, -3)$ 0. It seems that 25, the product of both lengths, is the limit, and that you reach it when both point in the same direction. With $(-3, -4)$ it is −25. Four trials are not a proof, but they tell us what to prove, for every dimension:</p>
$$\boxed{\;|a^T b| \;\le\; \lVert a \rVert \cdot \lVert b \rVert\;}$$
<p><b>Proof.</b> A square is never negative. So whatever the vectors are, the squared length of a difference is at least 0. Take first $a$ and $b$ of length 1, and multiply out:</p>
$$0 \le \lVert a - b \rVert^2 = a^T a - 2\,a^T b + b^T b = 2 - 2\,a^T b \quad\Rightarrow\quad a^T b \le 1$$
<p>With $a + b$ in place of $a - b$ you get $a^T b \ge -1$. For vectors of other lengths, divide each one by its length. Then they have length 1, and $\frac{a^T b}{\lVert a \rVert \lVert b \rVert}$ lies between −1 and 1. $\blacksquare$ (If one of them is zero, both sides are 0.)</p>
<p>This is the [[Cauchy-Schwarz inequality::The dot product of two vectors is never larger than the product of their lengths]]. {{vml}} Two lines, and it holds for 2 numbers and for 2 million. Nowhere did we ask how many entries there are. And when is it exactly 1? Only if $\lVert a - b \rVert = 0$, so if both point in exactly the same direction. This is what we wanted: a number that knows the direction and nothing else.</p>
<div data-ask="6"></div>` },
  { id: 'angle', lens: 'math', title: 'The rhythm without the size', html: R`
<p>So divide the dot product by both lengths, and you have a number between −1 and 1 that does not care about size. In two dimensions it is the cosine of the angle between both arrows. In 48 dimensions we simply take it as the definition of an angle:</p>
$$\cos\theta = \frac{a^T b}{\lVert a \rVert\,\lVert b \rVert}$$
<p>1 means the same direction: one is a multiple of the other, such as a large and a small product with the same rhythm. 0 means a right angle. For sales, which are never negative, it means: whenever one sells, the other does not. The word for a right angle in all dimensions is [[orthogonal::At a right angle. The dot product is 0]].</p>
<p>Turn the red arrow in the figure. Look for the position in which the cosine is 0, and for the one in which it is 1. Then change only the length, and watch what stays the same.</p>
<div data-fig="arrows"></div>
<p>Now we can pay an old debt from T5. There we said that a correlation always lies between −1 and 1, and you had to believe it. Take two columns of data, and subtract from each its own mean. Call the results $\tilde a$ and $\tilde b$. Then</p>
$$\rho = \frac{\sum (a_i - \bar a)(b_i - \bar b)}{\sqrt{\sum (a_i - \bar a)^2}\sqrt{\sum (b_i - \bar b)^2}} = \frac{\tilde a^T \tilde b}{\lVert \tilde a \rVert\,\lVert \tilde b \rVert}$$
<p>So a correlation <b>is</b> a cosine, of the two vectors without their means. By Cauchy-Schwarz it lies between −1 and 1, and the debt is paid. It also follows that "uncorrelated" means nothing else than "at a right angle". K1 will use this picture for regression.</p>
<div data-ask="7"></div>` },
  { id: 'twins', lens: 'data', title: 'Find the twins', html: R`
<p>Now we can repeat the search for the neighbors of the wooden heart, and this time ask for the rhythm. The harmonica should disappear, and the pizza plate should come. Choose a product, and switch between distance and angle.</p>
<div data-fig="twins"></div>
<p>Look at the wooden heart. With the angle, its neighbors are nearly all Christmas decoration, and the pizza plate with its ${fmt(TOT[PIZZA])} pieces is among them (${fmt(cos(HEART, PIZZA), 2)}). Its name does not say Christmas, but its customers do. The computer has found the season without reading a single name. The picnic basket finds a picnic hamper and a hammock.</p>
<p>This is the moment in which people begin to trust a method too much. So look at the doormats. "Black Flock" and "Welcome Puppies" have a cosine of ${fmt(cos(FLOCK, PUP), 2)}. Are they perfect twins? Look at the bars. Both have two enormous weeks, 23 and 27, with more than 500 pieces each. Probably one customer bought both, twice. Without these two weeks the cosine is ${fmt(noMax(FLOCK, PUP), 2)}. Squares make large entries very loud, as you know from the variance, so a few giant orders can decide the direction of the whole arrow.</p>
<p>So a number close to 1 is a question and not an answer. Look at the picture before you put two products into one forecast group.</p>
<div data-ask="8"></div>
<div data-run="1"></div>` },
  { id: 'drill3', lens: 'math', title: 'Practice: angles', html: R`<div data-drills="10-14"></div>` },
  /* ================= Part 4 ================= */
  { id: 'table', lens: 'sc', title: 'What do we need for 30, 20 and 10?', html: R`
<p>Up to here, vectors described things, and we compared them. In a factory something <b>happens</b> to them: products become parts, and parts become material. For this we need something new, a table that works like a machine. A list goes in, and another list comes out.</p>
<p>Go back to the factory. The order is 30 desks, 20 shelves and 10 cabinets. Which parts must be on the shelf on Monday? The construction office has a table:</p>
${tab(['Per piece', ...ITEMS], PARTS.map((p, i) => [p, ...A[i]]))}
<p>Begin with the boards. A desk needs 2, a shelf 4 and a cabinet 5, so the order needs $2 \cdot 30 + 4 \cdot 20 + 5 \cdot 10 = ${NEED[0]}$. You know this operation, because it is a dot product of the first <b>row</b> with the order. The legs, the screws and the handles work in the same way. So four questions need four dot products. Write all of them at once:</p>
$$${mat(A)} ${col(X)} = ${col(NEED)}$$
<p>The table without its names is a [[matrix::A table of numbers with rows and columns. A matrix with m rows and n columns is called an m by n matrix]], here with 4 rows and 3 columns. It is called a 4 × 3 matrix, rows first. The rule "each row times the vector" is the matrix-vector product, $b = Ax$.</p>
<p>In software this table has the name [[bill of materials::The list of parts, with amounts, that one piece of a product needs. Short: BOM]]. Vazsonyi wrote in 1954 how to plan the parts of a factory with such tables, so that people in the workshop could understand it. {{vz1}} MRP systems still do it today, and you will build one in S12.</p>
<p>Think also of the difference between 3 and 1,000 products. For a person with a pencil it is a disaster, but for $b = Ax$ nothing changes. It is still one line.</p>
<div data-ask="9"></div>` },
  { id: 'two', lens: 'math', title: 'Two ways to read the same line', html: R`
<p>You have calculated $Ax$ in one way. There is a second way to see the same numbers, and it answers other questions.</p>
<p>The first way was by <b>rows</b>: "How many boards? How many legs?" Each row asks one question about the whole order. Now read the table by <b>columns</b>. The first column is everything that one desk needs, so 30 desks need 30 times this column. Add the shelves and the cabinets in the same way:</p>
$$30 \cdot ${col(T(A)[0])} + 20 \cdot ${col(T(A)[1])} + 10 \cdot ${col(T(A)[2])} = ${col(NEED)}$$
<p>It is the same sum in another order. But the picture is a different one. $Ax$ is a <b>linear combination of the columns</b> of $A$, and $x$ says how much of each. The first way is good for the buyer, who wants to know the boards. The second one is good for a detective. Suppose that you find 190 boards and 1 leg on an invoice. Which order was it? None in the world. Only mixtures of the three columns can come out, and no mixture gives 190 boards with one leg. "What can come out at all?" is the question of T13, and only this picture can answer it.</p>
<p>Change the order in the figure, and switch between the two pictures. The results never change.</p>
<div data-fig="read"></div>
<p>The shapes tell you what is allowed. A 4 × 3 matrix eats a 3-vector and gives a 4-vector. The number of columns must be equal to the length of the vector. It is not a rule to learn by heart: there must be one amount for each product.</p>
<div data-ask="10"></div>
<div data-run="2"></div>` },
  { id: 'plane', lens: 'math', title: 'A matrix moves the plane', html: R`
<p>What does a matrix do to <b>all</b> vectors at once? You cannot see this for a 4 × 3 matrix. But you can see it for a small one, and then trust the formulas for the large ones. If a matrix has two rows and two columns, points go in and points come out. Take a small house, multiply every corner by the matrix, and draw the result.</p>
<div data-fig="house"></div>
<p>Move one slider at a time, and watch the two arrows. The first column is the place where the arrow $(1, 0)$ lands. The second column is where $(0, 1)$ lands. Everything else follows, because every point is a combination of these two. That is why the whole table can be so small: it only has to say where the basic directions go.</p>
<p>Some matrices have a name. For each one, imagine the house before you read the second column:</p>
${tab(['Matrix', 'What it does'], [[`$${mat([[1, 0], [0, 1]])}$`, 'Nothing. This is the [[identity matrix::Ones on the diagonal, zeros elsewhere. It leaves every vector as it is]], written $I$. It is the 1 of the matrices'], [`$${mat([[2, 0], [0, 1]])}$`, 'Makes everything twice as wide'], [`$${mat([[0, 1], [1, 0]])}$`, 'Swaps both coordinates'], [`$${mat([[1, 1], [0, 1]])}$`, 'Pushes the upper part to the right'], [`$${mat([[1, 2], [1, 2]])}$`, 'Presses the whole plane onto one line']])}
<p>The last one is special. After it, the house is a flat stroke. Different points have landed at the same place, and nobody can say any more where they came from. All others can be undone, because what was made wider can be made narrower. This one cannot, because some information is lost forever. Exactly this makes some systems of equations impossible to solve, and it is the heart of T13.</p>
<div data-ask="11"></div>` },
  { id: 'drill4', lens: 'math', title: 'Practice: matrix times vector', html: R`<div data-drills="15-19"></div>` },
  /* ================= Part 5 ================= */
  { id: 'chain', lens: 'math', title: 'Why the rule is so strange', html: R`
<p>A factory has more than one step. The first table turns products into parts. Behind it stands a second one, because the parts are made from raw material. This second table says how much:</p>
${tab(['Per part', ...PARTS], RAW.map((p, i) => [p, ...B[i].map(v => plain(v, v % 1 ? 2 : 0))]))}
<p>How much wood, steel and paint does the order need? In two steps, you know how: first $b = Ax$ gives the parts, then $Bb$ gives the material. But the buyer wants <b>one</b> table: material per desk, per shelf, per cabinet. Then he can use it for every order. Does such a table exist, and how do you find it?</p>
<p>Take one single cell: steel for one desk. A desk has 2 boards, 4 legs, 16 screws and 1 handle. Each part brings its own steel:</p>
$$0 \cdot 2 + 0.8 \cdot 4 + 0.01 \cdot 16 + 0.1 \cdot 1 = ${plain(BA[1][0], 2)} \text{ kg}$$
<p>This is the row "steel" of $B$ times the column "desk" of $A$. We go over all the ways from steel to the desk: through the boards, through the legs, through the screws, through the handles. Along each way we multiply, and over all ways we add. So:</p>
$$\boxed{\;(BA)_{ij} = \sum_k B_{ik}\,A_{kj}\;} \qquad ${mat(B)} ${mat(A)} = ${mat(BA)}$$
<p>In many books, this rule falls from the sky, and students think that somebody has invented it to make them unhappy. You have just seen that there was no choice. It is the only rule for which "first $A$, then $B$" is the same as one single table: $B(Ax) = (BA)x$. The proof is what you have just done, with letters: exchange the order of two sums.</p>
<p>Click some cells in the figure, and say aloud which ways you go before you read them.</p>
<div data-fig="cell"></div>
<div data-ask="12"></div>` },
  { id: 'order', lens: 'tech', title: 'First socks, then shoes', html: R`
<p>Now be careful with old habits. For numbers, $3 \cdot 5 = 5 \cdot 3$. For matrices this is almost always <b>wrong</b>. $BA$ means first products to parts, then parts to material. $AB$ would mean first parts to material, then products to parts. This makes no sense, and the shapes do not even fit. And even when they fit, the results differ, because first turning the house and then stretching it is not the same as first stretching and then turning. First socks, then shoes. Is there an exception? Two stretches along the axes can be exchanged, and so can two turns in the plane, but never expect it.</p>
<p>What you <b>may</b> do is to move the brackets: $(CB)A = C(BA)$. The three machines stand in the same order, and you only decide which two you put together first. For the result it does not matter. Does it matter for anything else? Count the work, for a real factory:</p>
${tab(['', 'Multiplications', 'With 10,000 products, 5,000 parts, 200 materials'], [['$(BA)x$: first the large table', '$200 \\cdot 5{,}000 \\cdot 10{,}000$ and then a little', '10 billion'], ['$B(Ax)$: from the right, vector by vector', '$5{,}000 \\cdot 10{,}000 + 200 \\cdot 5{,}000$', '51 million']])}
<p>Two hundred times faster, only because of two brackets. A rule for your programs: when a vector stands at the end, start there, and never multiply two large matrices without need. {{vml}} But if you need the table $BA$ a thousand times, for a thousand orders, calculate it once and keep it.</p>
<div data-ask="13"></div>` },
  { id: 'back', lens: 'sc', title: 'Prices run backwards', html: R`
<p>Amounts run forwards, from products to parts to material. Now follow the money. The parts cost $p = (60, 25, 0.5, 15)$ thousand VND. What does the material of one desk cost? Take its column of $A$ times the prices:</p>
$$2 \cdot 60 + 4 \cdot 25 + 16 \cdot 0.5 + 1 \cdot 15 = ${COST[0]}$$
<p>The amounts were calculated from the product to the part, while the cost comes back from the part to the product. It is the same table, used in the other direction. For all three products at once you want "each column times $p$", but our rule takes rows. So turn the table around, so that rows become columns. This is the [[transpose::The matrix with rows and columns exchanged. Written with a small T]] $A^T$:</p>
$$A^T p = ${mat(T(A))} ${col(PRICE)} = ${col(COST)}$$
<p>Now calculate the value of the material for the whole order. You can do it in two ways: price of the parts times number of the parts, or cost per product times number of products.</p>
$$p^T (A x) = ${fmt(dot(PRICE, NEED))} \qquad\qquad (A^T p)^T x = ${fmt(dot(COST, X))}$$
<p>Is it a coincidence that both are the same? It is not, because only the brackets have moved in $p^T A x$. This small equation is a check that every ERP system should make every night. The value of all parts taken from the shelf must be equal to the standard cost of all products made. If it is not, a bill of materials is wrong.</p>
<p>Remember this picture: amounts forward with $A$, prices backward with $A^T$. In R3 it will return under the name duality, and it will be one of the deepest ideas of the whole course.</p>
<div data-ask="14"></div>` },
  { id: 'drill5', lens: 'math', title: 'Practice: matrix times matrix', html: R`<div data-drills="20-24"></div>` },
  /* ================= Part 6 ================= */
  { id: 'numpy', lens: 'tech', title: 'One sign for all of it', html: R`
<p>On paper you have enough now. For 500 products and 48 weeks you need the computer, and it speaks almost the same language. In numpy, a vector and a matrix are both arrays. The sign <code>@</code> is the matrix product:</p>
<pre><code>A @ x          # matrix times vector
B @ A          # matrix times matrix
p @ x          # dot product
A.T            # transpose
np.linalg.norm(x)   # length</code></pre>
<p>You could also write loops for this, as in D1. Do not. A loop in Python touches each number one by one and asks each time what kind of object it is. <code>@</code> hands the whole table to a program that was written for nothing else. For large tables this is easily a hundred times faster. And it is shorter: what stands on the paper stands in the code.</p>
<p>The second important word is <code>axis</code>. Take <code>Y</code>, 500 products in the rows and 48 weeks in the columns:</p>
${tab(['Code', 'What disappears', 'Result'], [['<code>Y.sum(axis=1)</code>', 'the weeks', '500 numbers: the year of each product'], ['<code>Y.sum(axis=0)</code>', 'the products', '48 numbers: the whole shop per week'], ['<code>price @ Y</code>', 'the products', '48 numbers: money per week'], ['<code>Y / Y.sum(axis=1, keepdims=True)</code>', 'nothing', '500 × 48: the share of each week in the year']])}
<p>Many people learn "axis 1 means columns", and then they get it wrong half of the time. Read <code>axis=1</code> as "add up along direction 1, so direction 1 is gone". Ask what disappears, and you will not be wrong.</p>
<div data-ask="15"></div>
<div data-run="3"></div>` },
  { id: 'groups', lens: 'data', title: 'Groups are a matrix, too', html: R`
<p>You already know a better use of the 0 and 1 vector from the beginning. A report has families, regions and totals. Most people build them with many small formulas, one for each sum. But "sales of this group" was a dot product. So all groups together are a matrix.</p>
<p>A company has 6 products in 2 families and wants the sales per family. Write a matrix with one row for each family, and a 1 where a product belongs to it:</p>
$$G\,y = ${mat([[1, 1, 1, 0, 0, 0], [0, 0, 0, 1, 1, 1]])} y$$
<p>Put a third row with only ones on top, and you also have the total. Now $G$ contains the whole structure of the report: which product goes into which sum. Change one 1, and a product moves to another family, in every report at once.</p>
<p>Why is this more than a trick? Because you can calculate with it. The forecasts of all products are a vector $\hat y$. Then $G\hat y$ are the forecasts of all families and of the total, and they fit together automatically: the sum of the parts is the whole. If the sales department makes its own forecast for each family, it will not fit. How to bring both together is the subject of K6, and it is done with exactly this matrix.</p>
<p>And the errors? If the weekly errors of the products have the variances and covariances in a table $V$, then the variances of the families stand on the diagonal of $G V G^T$. Check it for one row $g$ of ones: $g V g^T$ adds up all variances and all covariances. This is the formula of T5 for the variance of a sum, for all groups at once.</p>
<div data-ask="16"></div>` },
  { id: 'traps', lens: 'tech', title: 'Three mistakes that give no error', html: R`
<p>With matrices you can calculate much in one line. You can also be wrong in one line. A program that stops with an error is annoying, and it helps you. The dangerous mistakes are those that produce a number. There are three of them, and you will make each one at least once.</p>
<p><b>The star.</b> <code>A * B</code> multiplies place by place, while <code>A @ B</code> is the matrix product. For two square tables both work, but they give different results. If you wanted the parts and wrote a star, the computer is silent.</p>
<p><b>The helpful stretch.</b> Numpy tries to make shapes fit by repeating, so a column of 500 minus a list of 500 gives a table of 500 × 500, and not 500 numbers. This is called [[broadcasting::Numpy repeats a smaller array so that it fits a larger one. Useful, and dangerous when you did not want it]]. {{npb}} Then you take the mean of 250,000 numbers and wonder. So print <code>.shape</code> after each important step, which costs one second.</p>
<p><b>The wrong order.</b> The columns of the bill of materials are "desk, shelf, cabinet". The order list from the shop is sorted by the alphabet, so it is "cabinet, desk, shelf". The shapes fit perfectly, but every number is wrong, because Numpy knows only positions and no names. In pandas, <code>A[x.index] @ x</code> brings the columns into the order of the list first. The best protection is a check that must be true, such as the one from Part 5, $p^T(Ax) = (A^T p)^T x$, with the standard cost from another system. (You will do this in every project from now on.)</p>
<p>Notice what the three have in common. The calculation is fine, but the meaning is lost. It is the wrong furniture on the truck from the beginning. A matrix has no labels, so you must know them.</p>
<div data-ask="17"></div>
<div data-essay="0"></div>` },
  { id: 'drill6', lens: 'math', title: 'Practice: shapes and sums', html: R`<div data-drills="25-28"></div>` },
  /* ================= Part 7 ================= */
  { id: 'weeks', lens: 'sc', title: 'A plan is a matrix', html: R`
<p>Now use everything together for one real question of a planner. The factory plans four weeks, and each column of the table is one week:</p>
${tab(['Plan', 'Week 1', 'Week 2', 'Week 3', 'Week 4'], ITEMS.map((p, i) => [p, ...WEEK[i]]))}
<p>An order was a vector. A plan is a vector for each week, so it is a matrix. Call this table $X$. Then $AX$ is the table of all parts in all weeks, in one line, and each column of the result is the need of one week.</p>
${tab(['Need', 'Week 1', 'Week 2', 'Week 3', 'Week 4'], PARTS.map((p, i) => [p, ...AW[i].map(v => fmt(v))]))}
<p>The supplier of boards can deliver at most 210 a week. Look at the first line. Weeks 3 and 4 do not work, because they need ${AW[0][2]} and ${AW[0][3]}, while all others are fine. In week 3 the shelves are the reason, because 30 shelves need 120 boards. What can be done?</p>
<p>Try it yourself first, and give yourself five minutes. Can you find a plan in which every week works and nothing is late?</p>
<div data-fig="plan"></div>
<p>You did not find one? Go through it slowly. Move 10 shelves from week 3 to week 2. Now week 3 needs ${AW[0][2] - 40}, but week 2 needs ${AW[0][1] + 40}, and that is too much for week 2. So add up the whole line. The plan needs ${sum(AW[0])} boards, and four deliveries bring 840. So <b>no</b> way of moving can work, and at least ${sum(AW[0]) - 840} boards' worth of furniture must wait until week 5. One sum has saved you an afternoon of trying.</p>
<p>But which pieces wait, and which ones move forward? You try, and each try changes several numbers. With 3 products and 4 weeks this is a game. With 200 products and 52 weeks nobody can play it. But look at what we have: unknown numbers in a table, a rule $AX \le$ capacity for each week, and a cost for each change. This is a <b>linear program</b>, and in R1 and R2 the computer will solve it. You have just written its largest part.</p>
<div data-ask="18"></div>
<div data-run="4"></div>` },
  { id: 'sparse', lens: 'tech', title: 'Mostly nothing', html: R`
<p>Our tables were small enough to print. Does this way of thinking survive in a real company? A car maker has 30,000 parts and 2,000 variants, so the table has 60 million places. It looks hopeless. But one variant uses perhaps 5,000 of the parts, and one part appears in a few variants only. In many real tables, more than 95% of the entries are 0. Such a matrix is called [[sparse::A matrix in which almost all entries are zero. Store only the others]].</p>
<p>So do not store the zeros. Store a list of three columns: row, column, value. "Part 17, product 4, 2 pieces." Does this look familiar? It is exactly the form in which a database keeps a bill of materials, and also the form of <code>weekly.csv</code>, where a week without sales had no row (S3). A sparse matrix and a database table are the same thing. And a matrix product is a JOIN with a SUM:</p>
<pre><code>SELECT b.part, SUM(b.qty * o.qty) AS need
FROM bom b JOIN orders o ON o.product = b.product
GROUP BY b.part;</code></pre>
<p>"Along each way multiply, over all ways add." The JOIN finds the ways, the SUM adds. If you understood D3, you already knew the matrix product.</p>
<p>The work also shrinks. A full product of a 30,000 × 2,000 matrix with a vector needs 60 million multiplications. With 5% of the entries, it needs 3 million. For the optimization problems of stage 4, which can have millions of rows, this difference decides whether there is an answer at all.</p>
<div data-ask="19"></div>` },
  { id: 'report', lens: 'sc', title: 'Say it without a matrix', html: R`
<p>In the meeting nobody wants to see $AX$. But your table can answer questions while the others are still looking for their calculators:</p>
${tab(['Question', 'Calculation', 'Answer'], [['What do we need in week 3?', 'Column 3 of $AX$', `${AW.map((r, i) => `${fmt(r[2])} ${PARTS[i].toLowerCase()}`).join(', ')}`], ['What does the material of a cabinet cost?', '$A^T p$', `${COST[2]} thousand VND`], ['Steel becomes 10% more expensive. Which product suffers most?', 'Row "steel" of $BA$', `The cabinet, with ${plain(BA[1][2], 2)} kg. The shelf hardly notices it, with ${plain(BA[1][1], 2)}`], ['A customer orders 5 desks more in week 3. Is it possible?', 'Column "desk" of $A$', '10 more boards. No, week 3 is already full']])}
<p>The last two answers need no new calculation at all, because they are already in the table. That is the real gain. A person who calculates each order from the beginning can answer one question a day. A person who has the matrix can answer "what if?" in the meeting.</p>
<p>And one warning for later. All this rests on the word <b>linear</b>: twice as many desks need twice as many parts. For boards this is true. For paint it is not quite true: cleaning the machine costs a liter each time, for 5 desks or for 50. For prices with a discount it is false. Every matrix in this course contains this assumption. Ask for it before you trust the result.</p>
<p>Look back at the beginning. Three numbers in a fixed order looked like nothing special. Now they carry a plan, a price list, a season and a report. T13 asks the question in the other direction: the parts are given, and which order can you make with them?</p>
<div data-essay="1"></div>
<div data-essay="2"></div>` },
  { id: 'drill7', lens: 'math', title: 'Practice: plans', html: R`<div data-drills="29-32"></div>` }],
  mine: [[R`Explain it`, R`Explain to a friend what a bill of materials does with an order, once by rows and once by columns. Use a recipe for pancakes and a table for breakfast, and no letters.`], [R`Use it`, R`Describe yourself or a product with five numbers, and then find the nearest of three friends or products. Which column decides the result, and which weight would you give to it?`], [R`Doubt it`, R`A program says that two products are "98% similar". Name three reasons why this number can be true and useless, and say which picture you would look at.`]],
  asks: [
    { q: 'A vector has the entries "kilometers, hours, euros" of one trip. What can go wrong if another office sends (3, 120, 85) for such a trip?', opts: [['It may have another order: hours, kilometers, euros', 'Three hours and 120 kilometers would make sense. Nothing in the vector says so.'], ['A vector must not contain different units', 'It may. Every place has its own meaning.'], ['The vector is too short', 'It has three entries, as agreed.']] },
    { q: 'A small truck carries 4 pallets and 1 ton, a large one 18 pallets and 12 tons. What is the second entry of $3 \\cdot \\text{small} + 2 \\cdot \\text{large}$?', num: 27, tol: .01, hint: 'The second entry is the tons.', why: '$3 \\cdot 1 + 2 \\cdot 12 = 27$ tons. The first entry is 48 pallets.' },
    { q: '$d = (1, 0, 1, 1, 0)$ marks the products that need cooling. $y$ is the vector with the pallets of all five products. What is $d^T y$?', opts: [['The number of pallets that need cooling', 'The zeros switch the other products off.'], ['The number of products that need cooling', 'This would be $d^T d = 3$.'], ['A new vector with the cooled products', 'A dot product is always one number.']] },
    { q: 'A forecast has the errors 2, −4, 4, 8 in four weeks. How long is the vector of errors?', num: 10, tol: .01, hint: '$\\sqrt{4 + 16 + 16 + 64}$', why: '$\\sqrt{100} = 10$. The RMSE is $10/\\sqrt{4} = 5$.' },
    { q: 'You look for products with the same rhythm. The distance finds only products of the same size. What is the simplest repair?', opts: [['Divide each product by its own length first', 'Then all arrows have length 1, and only the direction is left.'], ['Take fewer weeks', 'The size stays in each week.'], ['Take the largest distance in place of the smallest', 'Then you find the most different ones.']] },
    { q: 'A program compares suppliers by delivery time (days, 2 to 30) and yearly sales (dong, millions to billions). What decides the distance?', opts: [['Almost only the sales, because their numbers are huge', 'The days disappear completely. Standardize both columns.'], ['Both equally, because there are two columns', 'The number of columns does not count, only the size of the entries.'], ['Almost only the days, because they are more important', 'The computer does not know what is important.']] },
    { q: '$\\lVert a \\rVert = 6$ and $\\lVert b \\rVert = 7$. Which value can $a^T b$ <b>not</b> have?', opts: [['45', 'The largest possible value is 42.'], ['−42', 'This happens when both point in opposite directions.'], ['0', 'This is the right angle.']] },
    { q: 'Product A sells (10, 0, 20, 0), product B (0, 5, 0, 9). What is their cosine?', num: 0, tol: .001, hint: 'Multiply place by place.', why: 'Every product contains a 0. They are orthogonal: they never sell in the same week.' },
    { q: 'Two products have a cosine of 0.98. What do you do before you put them into one group?', opts: [['Look at both series, to see whether one or two giant weeks are the reason', 'Squares make large weeks very loud.'], ['Nothing, 0.98 is nearly perfect', 'So it was with the doormats.'], ['Calculate the distance as well', 'It would only compare the size again.']] },
    { q: 'How many handles does an order of 12 desks, 40 shelves and 9 cabinets need?', num: 30, tol: .01, hint: 'The last row of the table: 1, 0, 2.', why: '$12 \\cdot 1 + 40 \\cdot 0 + 9 \\cdot 2 = 30$.' },
    { q: 'A matrix has 200 rows (parts) and 35 columns (products). How long must the vector $x$ be, and how long is $Ax$?', opts: [['35, and the result has 200 entries', 'One amount for each product, one need for each part.'], ['200, and the result has 35 entries', 'This would be $A^T$ times a vector of parts.'], ['35, and the result has 35 entries', 'The result has as many entries as the matrix has rows.']] },
    { q: 'The matrix with the columns $(3, 0)$ and $(0, 3)$ is applied to the house. How many times as large is its <b>area</b>?', num: 9, tol: .01, hint: 'Three times as wide and three times as high.', why: '$3 \\cdot 3 = 9$. The area grows with the square.' },
    { q: 'How much wood does one cabinet need, by the table $BA$?', num: 6, tol: .01, hint: 'Row "wood" of $B$ times column "cabinet" of $A$.', why: '$1.2 \\cdot 5 = 6$ m². The other parts contain no wood.' },
    { q: '$A$ is a 40 × 10 matrix and $B$ a 5 × 40 matrix. Which product exists?', opts: [['$BA$, and it has 5 rows and 10 columns', 'The inner numbers fit: 5 × 40 times 40 × 10.'], ['$AB$, and it has 40 rows and 40 columns', 'Inside there would be 10 and 5.'], ['Both', 'Only when both inner pairs fit.']] },
    { q: 'All legs become 2 thousand VND more expensive. By how much does the material of a cabinet become more expensive?', num: 8, tol: .01, hint: 'A cabinet has 4 legs.', why: '$4 \\cdot 2 = 8$. You see it in the table, without calculating the whole cost again.' },
    { q: '<code>Y</code> has 500 rows (products) and 48 columns (weeks). What is <code>Y.max(axis=1)</code>?', opts: [['500 numbers: the best week of each product', 'Direction 1, the weeks, disappears.'], ['48 numbers: the best product of each week', 'This would be <code>axis=0</code>.'], ['One number: the largest value of the table', 'This is <code>Y.max()</code> without an axis.']] },
    { q: 'A product moves from family 1 to family 2. What must change?', opts: [['Two entries of $G$: a 1 becomes 0, and a 0 becomes 1', 'The sales do not change, only the question.'], ['The vector $y$', 'The product sells as before.'], ['All reports, one by one', 'This is what the matrix saves you from.']] },
    { q: 'A bill of materials and an order list have the same length, but another order of the products. What does numpy do?', opts: [['It calculates without any message, and the result is wrong', 'It knows only positions.'], ['It stops with an error', 'Only if the lengths are different.'], ['It sorts the names', 'A numpy array has no names. Pandas can do it if you ask.']] },
    { q: 'A desk is moved from week 4 to week 1. How do the needs of boards change?', opts: [['Week 1: plus 2, week 4: minus 2', 'One column of $A$, times plus and minus one.'], ['All weeks change a little', 'Only two columns of $X$ have changed.'], ['Nothing, the total is the same', 'The total yes. But the limit is per week.']] },
    { q: 'A table with 10,000 rows and 5,000 columns has 0.2% entries that are not 0. How many entries are these?', num: 100000, tol: 1, hint: '$0.002 \\cdot 50$ million', why: '100,000 in place of 50 million. As a list with three columns it fits into every spreadsheet.' }],
  essays: [
    { q: 'A colleague sends you a result: "need of parts, week 30". You suspect that the columns of his table were in another order than his list of orders. Write him a message of 60 to 110 words: why is this possible without any error, and how can both of you find out in five minutes?', min: 35, answer: R`<p>Hi Minh, thank you for the numbers. Before I order the parts, I would like to check one thing with you.</p><p>The program multiplies the first column of the parts list with the first line of the orders, whatever they are called. If one list is sorted by the product code and the other one by name, we get wrong numbers and no error message.</p><p>A quick test: please calculate the need for an order of only 1 desk and nothing else. The result must be exactly the parts of a desk: 2 boards, 4 legs, 16 screws and 1 handle. Then the same with 1 cabinet. If both are right, the order of the columns is right as well.</p>`, points: ['You explained that the program knows positions and no names.', 'You proposed a small test with a known answer.', 'You did not accuse him.', 'He can do it at once, without you.'] },
    { q: 'The board supplier can deliver only 210 boards a week. Write to the production manager, 80 to 140 words: which weeks do not work, what is the reason, and which change do you propose? Use the tool in this part to find a plan in which as few pieces as possible are late.', min: 40, answer: R`<p>Dear Mr. Tran,</p><p>The plan for the next four weeks needs more boards than our supplier can send. In week 3 we need ${AW[0][2]} boards and in week 4 ${AW[0][3]}. The limit is 210. Weeks 1 and 2 are fine.</p><p>All four weeks together need ${sum(AW[0])} boards, and we get 840. So ${sum(AW[0]) - 840} are missing, whatever we move. Some pieces must wait until week 5.</p><p>I propose this: we make 5 shelves of week 3 already in week 1, and 3 cabinets of week 3 in week 2. Then 3 other cabinets of week 3 and 5 desks of week 4 move to week 5. Every week is then at or below 210. We need space for 8 finished pieces for one or two weeks, and 8 pieces come late.</p><p>Could you tell me by Thursday which customers can wait for them? Then I send the final list to the supplier.</p>`, points: ['You named the weeks and the numbers.', 'You said that the total is too small as well, so that moving alone cannot help.', 'You made one clear proposal and said what it costs.', 'You ended with one question and a date.'] },
    { q: 'Where in your own studies or work have you seen a table that is used as a machine: something goes in, something else comes out? Describe it in 50 to 100 words. What are the rows and the columns, and where does "twice as much in, twice as much out" stop being true?', min: 30, answer: R`<p>In our import-export course we use a table with freight rates. The rows are types of cost: ocean freight, customs, port handling. The columns are types of containers. The vector that goes in is the number of containers of each type. The total of each kind of cost comes out.</p><p>It stops being linear in two places. From 20 containers on, the shipping line gives a discount. And the customs fee is paid once for each document, not for each container. So for a small shipment, the table says too little for customs, and for a large one it says too much for freight.</p>`, points: ['You named the rows, the columns and the vector that goes in.', 'You described what comes out.', 'You found at least one place where it is not linear.', 'You said in which direction the table is then wrong.'] }],
  runs: [
    { task: 'Three questions about one order, each answered by one dot product. Complete <code>value</code>, <code>weight</code> and <code>tall</code> (the number of pieces that are higher than one meter). Use <code>@</code>.', start: NP + R`
#                   desk  shelf  cabinet
x      = np.array([  30,    20,     10])      # pieces
price  = np.array([2400,  1500,   3000])      # thousand VND
kilos  = np.array([  28,    35,     52])
height = np.array([  75,   180,    140])      # cm

value  = 
weight = 
tall   = 

print("value of the order:", value)
print("weight of the truck:", weight, "kg")
print("pieces above 1 meter:", tall)`, check: R`
assert value == 132000, "price @ x"
assert weight == 2060, "kilos @ x"
assert tall == 30, "(height > 100) is a vector of True and False. In a dot product they count as 1 and 0."`, hint: '<code>(height > 100) @ x</code> for the last one.', answer: NP + R`
#                   desk  shelf  cabinet
x      = np.array([  30,    20,     10])      # pieces
price  = np.array([2400,  1500,   3000])      # thousand VND
kilos  = np.array([  28,    35,     52])
height = np.array([  75,   180,    140])      # cm

value  = price @ x
weight = kilos @ x
tall   = (height > 100) @ x

print("value of the order:", value)
print("weight of the truck:", weight, "kg")
print("pieces above 1 meter:", tall)`, done: 'Three questions, one operation. The third one is a filter: a question with True and False, written as a vector.' },
    { files: 1, task: 'Find the twins in the real data. <code>U</code> should be the table in which each row has the length 1. Then <code>U @ U.T</code> contains all 250,000 cosines at once. Complete <code>U</code> and <code>C</code>.', start: 'import numpy as np\nimport pandas as pd\n' + R`
weekly = pd.read_csv("weekly.csv")
Y = weekly.pivot_table(index="code", columns="week", values="units", fill_value=0)
codes = list(Y.index)
Y = Y.to_numpy(float)                               # 500 products, 48 weeks

length = np.linalg.norm(Y, axis=1, keepdims=True)   # 500 x 1
U = 
C =                                                 # 500 x 500

print("shape:", C.shape, " diagonal:", C[0, 0].round(3), C[7, 7].round(3))
i = codes.index("${P[HEART].code}")                           # the wooden heart
best = np.argsort(-C[i])[1:6]                       # position 0 is the heart itself
for j in best:
    print(codes[j], round(C[i, j], 2))`, check: R`
assert U.shape == (500, 48) and abs(np.linalg.norm(U[3]) - 1) < 1e-9, "Divide the table by the column with the lengths."
assert C.shape == (500, 500) and abs(C[i, best[0]] - ${plain(near(HEART, (i, j) => -cos(i, j), 1)[0][1] * -1, 6)}) < 1e-4, "All rows of U times all columns of U.T."`, hint: '<code>Y / length</code> and <code>U @ U.T</code>', answer: 'import numpy as np\nimport pandas as pd\n' + R`
weekly = pd.read_csv("weekly.csv")
Y = weekly.pivot_table(index="code", columns="week", values="units", fill_value=0)
codes = list(Y.index)
Y = Y.to_numpy(float)                               # 500 products, 48 weeks

length = np.linalg.norm(Y, axis=1, keepdims=True)   # 500 x 1
U = Y / length
C = U @ U.T                                         # 500 x 500

print("shape:", C.shape, " diagonal:", C[0, 0].round(3), C[7, 7].round(3))
i = codes.index("${P[HEART].code}")                           # the wooden heart
best = np.argsort(-C[i])[1:6]                       # position 0 is the heart itself
for j in best:
    print(codes[j], round(C[i, j], 2))`, done: '250,000 comparisons in one line. The diagonal is 1, because every product has the same direction as itself.' },
    { task: 'Write the matrix-vector product yourself, in both ways. <code>by_rows</code>: one dot product for each row. <code>by_columns</code>: start with zeros, and add each column times its amount.', start: NP + R`
def by_rows(A, x):
    return np.array([          for row in A])

def by_columns(A, x):
    total = np.zeros(A.shape[0])
    for j in range(A.shape[1]):
        total = total + 
    return total

` + FACT + R`x = np.array([30, 20, 10])
print(by_rows(A, x))
print(by_columns(A, x))
print(A @ x)`, check: R`
_A = np.array([[1., 2.], [3., 4.], [5., 6.]]); _x = np.array([10., -1.])
assert np.allclose(by_rows(_A, _x), [8, 26, 44]), "by_rows: each row @ x."
assert np.allclose(by_columns(_A, _x), [8, 26, 44]), "by_columns: x[j] times the column A[:, j]."`, hint: '<code>row @ x</code> and <code>x[j] * A[:, j]</code>', answer: NP + R`
def by_rows(A, x):
    return np.array([row @ x for row in A])

def by_columns(A, x):
    total = np.zeros(A.shape[0])
    for j in range(A.shape[1]):
        total = total + x[j] * A[:, j]
    return total

` + FACT + R`x = np.array([30, 20, 10])
print(by_rows(A, x))
print(by_columns(A, x))
print(A @ x)`, done: 'Three ways, the same result. When you read a formula with $Ax$ from now on, choose the picture that helps you: questions about an order, or a mixture of columns.' },
    { files: 1, task: 'One year of the shop in three lines. <code>money</code>: sales in pounds per week (48 numbers). <code>share</code>: for each product, the part of its yearly units in each week. <code>late</code>: the number of products that sold more than half of their year in weeks 37 to 48.', start: 'import numpy as np\nimport pandas as pd\n' + R`
weekly = pd.read_csv("weekly.csv")
prices = pd.read_csv("prices.csv").set_index("code")["price"]
table = weekly.pivot_table(index="code", columns="week", values="units", fill_value=0)
Y = table.to_numpy(float)
price = prices[table.index].to_numpy()          # the same order as the rows of Y!

money = 
share = 
late = 

print(money.shape, " best week:", money.argmax() + 1, " pounds:", round(money.max()))
print(share.shape, " each row adds up to", share[0].sum().round(6))
print("Christmas products:", late)`, check: R`
assert money.shape == (48,) and abs(money.sum() - ${plain(sum(P.map((p, i) => p.price * TOT[i])), 2)}) < 5, "A vector with 500 prices times a 500 x 48 table: price @ Y."
assert share.shape == (500, 48) and np.allclose(share.sum(axis=1), 1), "Divide each row by its own sum. keepdims=True keeps the shape 500 x 1."
assert late == ${Y.filter((y, i) => sum(y.slice(36)) / TOT[i] > .5).length}, "Weeks 37 to 48 are the columns 36 to 47: share[:, 36:]. Add them up for each product, compare with 0.5, count."`, hint: '<code>(share[:, 36:].sum(axis=1) > 0.5).sum()</code>', answer: 'import numpy as np\nimport pandas as pd\n' + R`
weekly = pd.read_csv("weekly.csv")
prices = pd.read_csv("prices.csv").set_index("code")["price"]
table = weekly.pivot_table(index="code", columns="week", values="units", fill_value=0)
Y = table.to_numpy(float)
price = prices[table.index].to_numpy()          # the same order as the rows of Y!

money = price @ Y
share = Y / Y.sum(axis=1, keepdims=True)
late = (share[:, 36:].sum(axis=1) > 0.5).sum()

print(money.shape, " best week:", money.argmax() + 1, " pounds:", round(money.max()))
print(share.shape, " each row adds up to", share[0].sum().round(6))
print("Christmas products:", late)`, done: 'No loop, and each line says what it means. The number of Christmas products is the same as in project 1.' },
    { task: 'Find the weeks in which a part is missing. <code>need</code> is the table of all parts in all weeks. <code>too_much</code> is the amount above the limit, never negative. <code>cost</code> is the value of the material of each week.', start: NP + R`
` + FACT + R`X = np.array([[30, 40, 20, 35],       # desks in weeks 1 to 4
              [20, 10, 30, 25],       # shelves
              [10, 15, 20, 10]])      # cabinets
limit = np.array([210, 240, 2000, 80])     # per week: boards, legs, screws, handles
price = np.array([60, 25, 0.5, 15])        # thousand VND

need = 
too_much = 
cost = 

print(need)
print(too_much)
print("material per week:", cost)`, check: R`
assert need.shape == (4, 4) and need[0, 2] == ${AW[0][2]}, "A @ X"
assert too_much.shape == (4, 4) and too_much[0].tolist() == ${JSON.stringify(AW[0].map(v => Math.max(0, v - 210)))} and too_much.min() == 0, "The limit must become a column: limit[:, None] has the shape 4 x 1. Then np.maximum(0, need - limit[:, None])."
assert cost.shape == (4,) and abs(cost[0] - ${dot(PRICE, T(AW)[0])}) < 1e-6, "price @ need"`, hint: '<code>np.maximum(0, need - limit[:, None])</code>. Without <code>[:, None]</code>, numpy would compare the limits with the weeks, silently.', answer: NP + R`
` + FACT + R`X = np.array([[30, 40, 20, 35],       # desks in weeks 1 to 4
              [20, 10, 30, 25],       # shelves
              [10, 15, 20, 10]])      # cabinets
limit = np.array([210, 240, 2000, 80])     # per week: boards, legs, screws, handles
price = np.array([60, 25, 0.5, 15])        # thousand VND

need = A @ X
too_much = np.maximum(0, need - limit[:, None])
cost = price @ need

print(need)
print(too_much)
print("material per week:", cost)`, done: 'Boards in weeks 3 and 4, and nothing else. Now remove <code>[:, None]</code> and run it again. There is no error message, because the table has 4 rows and 4 columns. This is mistake number 2.' }],
  drills: [
    /* Part 1: 0-4 */
    { s: 'Combine two vectors', make: r => { const a = [r.int(1, 9), r.int(1, 9), r.int(1, 9)], b = [r.int(1, 9), r.int(1, 9), r.int(1, 9)], m = r.int(2, 6), n = r.int(2, 6), k = r.int(0, 2); return { q: `$a = ${col(a)}$ and $b = ${col(b)}$. What is the ${['first', 'second', 'third'][k]} entry of $${m}a - ${n}b$?`, num: m * a[k] - n * b[k], tol: .01, hint: 'Only this one place counts.', steps: [`$${m} \\cdot ${a[k]} - ${n} \\cdot ${b[k]} = ${plain(m * a[k] - n * b[k])}$`] }; } },
    { s: 'Dot product', make: r => { const a = [r.int(1, 9), r.int(1, 9), r.int(1, 9)], b = [r.int(-5, 9), r.int(1, 9), r.int(-5, 9)]; return { q: `What is the dot product of $${row(a)}$ and $${row(b)}$?`, num: dot(a, b), tol: .01, hint: 'Multiply place by place, then add.', steps: [`$${a.map((x, i) => `${x} \\cdot ${b[i] < 0 ? `(${b[i]})` : b[i]}`).join(' + ')} = ${plain(dot(a, b))}$`] }; } },
    { s: 'Weight of a truck', make: r => { const w = [r.int(2, 9) * 10, r.int(10, 30) * 10, r.int(4, 12) * 50], x = [r.int(2, 9), r.int(1, 8), r.int(1, 6)], cap = r.int(6, 12) * 1000; return { q: `Three kinds of pallets weigh ${w.join(', ')} kg. A truck loads ${x.join(', ')} of them. It may carry ${fmt(cap)} kg. How many kg are still free?`, num: cap - dot(w, x), tol: .5, hint: 'Capacity minus a dot product.', steps: [`Load: $${w.map((v, i) => `${v} \\cdot ${x[i]}`).join(' + ')} = ${plain(dot(w, x))}$`, `$${plain(cap)} - ${plain(dot(w, x))} = ${plain(cap - dot(w, x))}$`] }; } },
    { s: 'A filter of 0 and 1', make: r => { const y = Array.from({ length: 5 }, () => r.int(3, 40)), d = y.map(() => r.int(0, 1)); if (!sum(d)) d[r.int(0, 4)] = 1; return { q: `$d = ${row(d)}$ marks the cooled products, $y = ${row(y)}$ are the pallets. How many cooled pallets are there?`, num: dot(d, y), tol: .01, hint: 'The zeros switch off.', steps: [`$${y.filter((_, i) => d[i]).join(' + ')} = ${dot(d, y)}$`] }; } },
    { s: 'Find the missing price', make: r => { const x = [r.int(2, 9), r.int(2, 9), r.int(2, 9)], p = [r.int(5, 40), r.int(5, 40), r.int(5, 40)], v = dot(x, p); return { q: `An order of ${x.join(', ')} pieces costs ${v} together. The first two prices are ${p[0]} and ${p[1]}. What is the third price?`, num: p[2], tol: .01, hint: 'Subtract what you know.', steps: [`$${v} - ${x[0] * p[0]} - ${x[1] * p[1]} = ${x[2] * p[2]}$`, `$${x[2] * p[2]} / ${x[2]} = ${p[2]}$`] }; } },
    /* Part 2: 5-9 */
    { s: 'Length of a vector', make: r => { const [a, b, c, d] = r.pick([[1, 2, 2, 3], [2, 3, 6, 7], [1, 4, 8, 9], [4, 4, 7, 9], [2, 6, 9, 11], [6, 6, 7, 11], [3, 4, 12, 13], [2, 5, 14, 15], [2, 10, 11, 15], [1, 12, 12, 17]]), k = r.int(1, 5), s = [r.pick([-1, 1]), r.pick([-1, 1]), 1], v = [a, b, c].map((x, i) => x * k * s[i]); return { q: `How long is the vector $${row(v)}$?`, num: d * k, tol: .01, hint: 'Root of the sum of the squares.', steps: [`$${v.map(x => x * x).join(' + ')} = ${d * d * k * k}$`, `$\\sqrt{${d * d * k * k}} = ${d * k}$`] }; } },
    { s: 'Distance of two products', make: r => { const [x, y, z] = r.pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [9, 12, 15], [7, 24, 25], [20, 21, 29]]), a = [r.int(30, 60), r.int(30, 60)], b = [a[0] + x * r.pick([-1, 1]), a[1] + y * r.pick([-1, 1])]; return { q: `Two products sold $${row(a)}$ and $${row(b)}$ pieces in two weeks. How large is their distance?`, num: z, tol: .01, hint: 'The length of the difference.', steps: [`Differences: ${x} and ${y}`, `$\\sqrt{${x * x} + ${y * y}} = ${z}$`] }; } },
    { s: 'From a length to an RMSE', make: r => { const n = r.pick([4, 9, 16, 25, 36, 100]), e = r.int(2, 30); return { q: `The vector of ${n} forecast errors has the length ${e * root(n)}. What is the RMSE?`, num: e, tol: .01, hint: `Divide by $\\sqrt{${n}}$.`, steps: [`$${e * root(n)} / ${root(n)} = ${e}$`] }; } },
    { s: 'Nearest neighbor', make: r => { const q = [r.int(10, 20), r.int(10, 20)], d = [[r.int(1, 3), r.int(1, 3)], [r.int(4, 6), r.int(0, 2)], [r.int(0, 2), r.int(5, 8)]], k = r.int(0, 2), t = [0, 1, 2].map(i => d[(i + k) % 3]), pts = t.map(([a, b]) => [q[0] + a * r.pick([-1, 1]), q[1] + b * r.pick([-1, 1])]), L = t.map(([a, b]) => a * a + b * b), m = L.indexOf(Math.min(...L)); return { q: `A new product is $${row(q)}$. Known products: 1 is $${row(pts[0])}$, 2 is $${row(pts[1])}$, 3 is $${row(pts[2])}$. Which one is the nearest neighbor? Write 1, 2 or 3.`, num: m + 1, tol: .01, hint: 'You may compare the squares of the distances.', steps: [`Squared distances: ${L.join(', ')}`, `The smallest one belongs to product ${m + 1}`] }; } },
    { s: 'In standard deviations', make: r => { const m = r.int(10, 50), s = r.int(2, 9), z = r.pick([-2, -1.5, -1, .5, 1, 1.5, 2, 2.5, 3]), M = r.int(5, 20) * 100, S = r.int(1, 5) * 50, u = r.pick([-2, -1, -.5, .5, 1, 2]); return { q: `Weight has the mean ${m} kg and the standard deviation ${s} kg. Price has the mean ${fmt(M)} and the standard deviation ${S}. An article has ${plain(m + z * s, 1)} kg and the price ${fmt(M + u * S)}. How far is it from the average article, in standard deviations? Two decimals.`, num: root(z * z + u * u), tol: .006, hint: 'Standardize both entries, then take the length.', steps: [`Weight: $${plain(z, 1)}$, price: $${plain(u, 1)}$`, `$\\sqrt{${plain(z * z, 2)} + ${plain(u * u, 2)}} = ${plain(root(z * z + u * u), 2)}$`] }; } },
    /* Part 3: 10-14 */
    { s: 'The largest dot product', make: r => { const a = r.int(2, 30), b = r.int(2, 30), k = r.int(0, 1); return { q: `Two vectors have the lengths ${a} and ${b}. What is the ${k ? 'smallest' : 'largest'} possible value of their dot product?`, num: k ? -a * b : a * b, tol: .01, hint: 'Cauchy-Schwarz.', steps: [`$|a^T b| \\le ${a} \\cdot ${b} = ${a * b}$`, `So the answer is ${plain(k ? -a * b : a * b)}`] }; } },
    { s: 'Cosine', make: r => { const L = [[3, 4, 5], [4, 3, 5], [5, 12, 13], [12, 5, 13], [8, 15, 17], [15, 8, 17]], a = r.pick(L), b = r.pick(L.filter(x => x !== a)), v = (a[0] * b[0] + a[1] * b[1]) / a[2] / b[2], k = r.int(1, 3); return { q: `What is the cosine of the angle between $${row([a[0] * k, a[1] * k])}$ and $${row([b[0], b[1]])}$? Two decimals.`, num: v, tol: .006, hint: 'Dot product divided by both lengths.', steps: [`Dot product: $${a[0] * k * b[0]} + ${a[1] * k * b[1]} = ${k * (a[0] * b[0] + a[1] * b[1])}$`, `Lengths: ${a[2] * k} and ${b[2]}`, `$${k * (a[0] * b[0] + a[1] * b[1])} / ${a[2] * k * b[2]} = ${plain(v, 2)}$`] }; } },
    { s: 'Make them orthogonal', make: r => { const a = r.int(1, 9), b = r.int(1, 9), c = r.int(1, 6) * b; return { q: `For which $t$ is $${row([a, b])}$ orthogonal to $${row([c, 't'])}$?`, num: -a * c / b, tol: .01, hint: 'The dot product must be 0.', steps: [`$${a} \\cdot ${c} + ${b}t = 0$`, `$t = -${a * c}/${b} = ${plain(-a * c / b)}$`] }; } },
    { s: 'Correlation as a cosine', make: r => { const u = r.pick([[-1, 0, 1], [-2, 1, 1], [1, -2, 1], [-1, -1, 2]]), v = r.pick([[-1, 0, 1], [-1, 1, 0], [0, -1, 1], [-2, 1, 1], [-1, -1, 2]]), k = r.int(1, 5), m = r.int(10, 40), n = r.int(10, 40), rho = dot(u, v) / len(u) / len(v); return { q: `Two products sold $${row(u.map(x => m + k * x))}$ and $${row(v.map(x => n + x))}$ in three weeks. What is their correlation? Two decimals.`, num: rho, tol: .006, hint: 'Subtract the means first. Then take the cosine.', steps: [`Without the means: $${row(u.map(x => x * k))}$ and $${row(v)}$`, `Dot product: ${k * dot(u, v)}. Lengths: ${plain(k * len(u), 3)} and ${plain(len(v), 3)}`, `${plain(rho, 2)}`] }; } },
    { s: 'Same direction?', make: r => { const a = [r.int(1, 5), r.int(1, 5), r.int(1, 5)], k = r.int(2, 9); return { q: `A small shop sells $${row(a)}$ in three months. A large shop has exactly the same rhythm (cosine 1) and sells ${a[0] * k} in the first month. How many does it sell in all three months?`, num: k * sum(a), tol: .01, hint: 'Cosine 1 means: one is a multiple of the other.', steps: [`Factor: $${a[0] * k}/${a[0]} = ${k}$`, `$${k} \\cdot ${sum(a)} = ${k * sum(a)}$`] }; } },
    /* Part 4: 15-19 */
    { s: 'Matrix times vector', make: r => { const M = [[r.int(0, 6), r.int(1, 6)], [r.int(1, 6), r.int(0, 6)]], x = [r.int(2, 12), r.int(2, 12)], k = r.int(0, 1); return { q: `What is the ${k ? 'second' : 'first'} entry of $${mat(M)} ${col(x)}$?`, num: dot(M[k], x), tol: .01, hint: `Row ${k + 1} times the vector.`, steps: [`$${M[k][0]} \\cdot ${x[0]} + ${M[k][1]} \\cdot ${x[1]} = ${dot(M[k], x)}$`] }; } },
    { s: 'Need of one part', make: r => { const a = [r.int(1, 8), r.int(0, 8), r.int(1, 8)], x = [r.int(2, 9) * 5, r.int(2, 9) * 5, r.int(1, 9) * 5], s = r.int(10, 60); return { q: `Products P, Q and R need ${a.join(', ')} screws each. You make ${x.join(', ')} pieces. ${s} screws are on the shelf. How many must you buy?`, num: Math.max(0, dot(a, x) - s), tol: .01, hint: 'A dot product minus the stock.', steps: [`Need: $${a.map((v, i) => `${v} \\cdot ${x[i]}`).join(' + ')} = ${dot(a, x)}$`, `$${dot(a, x)} - ${s} = ${dot(a, x) - s}$${dot(a, x) < s ? ', so 0' : ''}`] }; } },
    { s: 'Which shape comes out?', make: r => { const m = r.int(2, 40), n = r.int(2, 40), k = r.int(0, 1); return { q: `$A$ has ${m} rows and ${n} columns. How many entries has the vector ${k ? '$A^T y$' : '$Ax$'}?`, num: k ? n : m, tol: .01, hint: k ? 'The transpose has the rows of $A$ as columns.' : 'One entry for each row.', steps: [k ? `$A^T$ has ${n} rows. So ${n}` : `${m} rows. So ${m}`] }; } },
    { s: 'Where does the arrow land?', make: r => { const c1 = [r.int(-3, 5), r.int(-3, 5)], c2 = [r.int(-3, 5), r.int(-3, 5)], x = [r.int(1, 4), r.int(1, 4)], v = [0, 1].map(i => x[0] * c1[i] + x[1] * c2[i]), k = r.int(0, 1); return { q: `A matrix sends $(1, 0)$ to $(${c1.join(', ')})$ and $(0, 1)$ to $(${c2.join(', ')})$. Where does it send $(${x.join(', ')})$? Give the ${k ? 'second' : 'first'} coordinate.`, num: v[k], tol: .01, hint: `${x[0]} times the first landing place plus ${x[1]} times the second.`, steps: [`$${x[0]} \\cdot (${c1[k]}) + ${x[1]} \\cdot (${c2[k]}) = ${plain(v[k])}$`] }; } },
    { s: 'A mixture of columns', make: r => { const a = [r.int(1, 6), r.int(1, 6)], b = [r.int(1, 6), r.int(1, 6)], x = [r.int(1, 7), r.int(1, 7)], v = [0, 1].map(i => a[i] * x[0] + b[i] * x[1]); return { q: `Bundle A has ${a[0]} nuts and ${a[1]} bolts, bundle B ${b[0]} nuts and ${b[1]} bolts. You take ${x[0]} of A and ${x[1]} of B. How many pieces (nuts and bolts together) do you have?`, num: v[0] + v[1], tol: .01, hint: 'First the mixture, then the sum.', steps: [`Nuts: $${v[0]}$, bolts: $${v[1]}$`, `Together ${v[0] + v[1]}`] }; } },
    /* Part 5: 20-24 */
    { s: 'One cell of a product', make: r => { const M = [[r.int(0, 5), r.int(1, 5)], [r.int(1, 5), r.int(0, 5)]], N = [[r.int(1, 5), r.int(0, 5)], [r.int(0, 5), r.int(1, 5)]], i = r.int(0, 1), j = r.int(0, 1), v = mul(M, N)[i][j]; return { q: `$${mat(M)} ${mat(N)}$: which number stands in row ${i + 1}, column ${j + 1} of the result?`, num: v, tol: .01, hint: `Row ${i + 1} of the left matrix, column ${j + 1} of the right one.`, steps: [`$${M[i][0]} \\cdot ${N[0][j]} + ${M[i][1]} \\cdot ${N[1][j]} = ${v}$`] }; } },
    { s: 'Material for one product', make: r => { const p = [r.int(1, 6), r.int(1, 8), r.int(0, 4)], k = [r.int(1, 9) / 10, r.int(1, 9) / 10, r.int(1, 9) / 10], v = dot(p, k); return { q: `A trolley has ${p[0]} frames, ${p[1]} wheels and ${p[2]} handles. They contain ${k.map(x => x.toFixed(1)).join(', ')} kg of steel each. How much steel is in one trolley? One decimal.`, num: v, tol: .051, hint: 'Along each way multiply, over all ways add.', steps: [`$${p.map((x, i) => `${x} \\cdot ${k[i].toFixed(1)}`).join(' + ')} = ${plain(v, 1)}$`] }; } },
    { s: 'Which shapes fit?', make: r => { const a = r.int(2, 30), b = r.int(2, 30), c = r.int(2, 30), k = r.int(0, 1); return { q: `$B$ is a ${a} × ${b} matrix and $A$ a ${b} × ${c} matrix. How many ${k ? 'columns' : 'entries'} has $BA$?`, num: k ? c : a * c, tol: .01, hint: 'The inner numbers disappear.', steps: [`$BA$ is ${a} × ${c}`, k ? `So ${c} columns` : `$${a} \\cdot ${c} = ${a * c}$ entries`] }; } },
    { s: 'How many multiplications?', make: r => { const m = r.int(2, 9) * 10, k = r.int(2, 9) * 100, n = r.int(2, 9) * 100, w = r.int(0, 1), v = w ? k * n + m * k : m * k * n + m * n; return { q: `$B$ is ${m} × ${k}, $A$ is ${k} × ${n}, $x$ has ${n} entries. How many multiplications does ${w ? '$B(Ax)$' : '$(BA)x$'} need?`, num: v, tol: 1, hint: 'An $m \\times k$ matrix times a $k \\times n$ matrix needs $m \\cdot k \\cdot n$.', steps: w ? [`$Ax$: $${plain(k * n)}$`, `$B$ times the result: $${plain(m * k)}$`, `Together ${plain(v)}`] : [`$BA$: $${plain(m * k * n)}$`, `Times $x$: $${plain(m * n)}$`, `Together ${plain(v)}`] }; } },
    { s: 'Cost backwards', make: r => { const a = [r.int(1, 6), r.int(1, 9), r.int(1, 20)], p = [r.int(4, 30), r.int(2, 12), r.int(1, 4)], n = r.int(3, 20); return { q: `One lamp needs ${a[0]} ${a[0] > 1 ? 'bulbs' : 'bulb'}, ${a[1]} meters of cable and ${a[2]} screws. They cost ${p.join(', ')} each. What does the material of ${n} lamps cost?`, num: n * dot(a, p), tol: .01, hint: 'First the cost of one lamp.', steps: [`One lamp: $${a.map((v, i) => `${v} \\cdot ${p[i]}`).join(' + ')} = ${dot(a, p)}$`, `$${n} \\cdot ${dot(a, p)} = ${n * dot(a, p)}$`] }; } },
    /* Part 6: 25-28 */
    { s: 'Along which axis?', make: r => { const M = [[r.int(1, 20), r.int(1, 20), r.int(1, 20)], [r.int(1, 20), r.int(1, 20), r.int(1, 20)]], k = r.int(0, 1), i = r.int(0, k ? 1 : 2), v = k ? sum(M[i]) : M[0][i] + M[1][i]; return { q: `<code>Y</code> is $${mat(M)}$. What is <code>Y.sum(axis=${k})[${i}]</code>? (Python counts from 0.)`, num: v, tol: .01, hint: k ? 'Direction 1 disappears: add up along each row.' : 'Direction 0 disappears: add up down each column.', steps: [k ? `Row ${i + 1}: $${M[i].join(' + ')} = ${v}$` : `Column ${i + 1}: $${M[0][i]} + ${M[1][i]} = ${v}$`] }; } },
    { s: 'Star or at', make: r => { const M = [[r.int(1, 5), r.int(1, 5)], [r.int(1, 5), r.int(1, 5)]], N = [[r.int(1, 5), r.int(1, 5)], [r.int(1, 5), r.int(1, 5)]], k = r.int(0, 1), v = k ? mul(M, N)[0][0] : M[0][0] * N[0][0]; return { q: `<code>A</code> is $${mat(M)}$ and <code>B</code> is $${mat(N)}$. What is <code>(A ${k ? '@' : '*'} B)[0, 0]</code>?`, num: v, tol: .01, hint: k ? 'The matrix product: row times column.' : 'Place by place.', steps: [k ? `$${M[0][0]} \\cdot ${N[0][0]} + ${M[0][1]} \\cdot ${N[1][0]} = ${v}$` : `$${M[0][0]} \\cdot ${N[0][0]} = ${v}$`] }; } },
    { s: 'A report with groups', make: r => { const y = Array.from({ length: 5 }, () => r.int(5, 50)), c = r.int(1, 3), g = [y.slice(0, c + 1), y.slice(c + 1)], k = r.int(0, 1); return { q: `Five products sell $${row(y)}$. The first row of $G$ is $${row(y.map((_, i) => i <= c ? 1 : 0))}$, the second one marks all others. What is the ${k ? 'second' : 'first'} entry of $Gy$?`, num: sum(g[k]), tol: .01, hint: 'Add up the products of this group.', steps: [`$${g[k].join(' + ')} = ${sum(g[k])}$`] }; } },
    { s: 'What broadcasting does', make: r => { const m = r.int(3, 60), n = r.int(3, 60), k = r.int(0, 1); return { q: `<code>a</code> has the shape (${m}, 1) and <code>b</code> has the shape (${k ? `1, ${n}` : `${m},`}). How many entries has <code>a - b</code>?`, num: k ? m * n : m * m, tol: .01, hint: k ? 'Both are repeated until they fit.' : `A list of ${m} is treated as a row (1, ${m}).`, steps: [`The result has the shape (${m}, ${k ? n : m})`, `$${m} \\cdot ${k ? n : m} = ${k ? m * n : m * m}$`] }; } },
    /* Part 7: 29-32 */
    { s: 'Is the week possible?', make: r => { const a = [r.int(1, 5), r.int(1, 6)], x = [r.int(4, 20), r.int(4, 20)], need = dot(a, x), cap = need + r.int(-20, 20); return { q: `Product P needs ${a[0]} ${a[0] > 1 ? 'hours' : 'hour'} on a machine, Q needs ${a[1]}. The plan is ${x[0]} P and ${x[1]} Q. The machine has ${cap} hours. How many hours are missing? Write 0 if it works.`, num: Math.max(0, need - cap), tol: .01, hint: 'Need minus capacity, but never negative.', steps: [`Need: $${a[0]} \\cdot ${x[0]} + ${a[1]} \\cdot ${x[1]} = ${need}$`, `$\\max(0, ${need} - ${cap}) = ${Math.max(0, need - cap)}$`] }; } },
    { s: 'Move a piece', make: r => { const a = r.int(2, 9), n = r.int(1, 8), w = r.int(100, 200), v = r.int(100, 200), k = r.int(0, 1); return { q: `Week 1 needs ${w} boards, week 2 ${v}. You move ${n} ${n > 1 ? 'shelves' : 'shelf'} with ${a} boards each from week 2 to week 1. How many boards does week ${k + 1} need now?`, num: k ? v - a * n : w + a * n, tol: .01, hint: 'One column of the matrix, times the pieces.', steps: [`$${a} \\cdot ${n} = ${a * n}$`, `$${k ? `${v} - ${a * n} = ${v - a * n}` : `${w} + ${a * n} = ${w + a * n}`}$`] }; } },
    { s: 'How many entries are not zero?', make: r => { const m = r.int(2, 30) * 1000, n = r.int(2, 9) * 100, p = r.pick([.1, .2, .5, 1, 2]); return { q: `A parts table has ${fmt(m)} rows and ${n} columns. ${p}% of the entries are not 0. How many rows does it have as a list "part, product, amount"?`, num: m * n * p / 100, tol: 1, hint: 'Each entry that is not 0 becomes one row.', steps: [`$${plain(m * n)} \\cdot ${p / 100} = ${plain(m * n * p / 100)}$`] }; } },
    { s: 'What does one more piece need?', make: r => { const a = [r.int(1, 6), r.int(1, 6)], f = [r.int(5, 40), r.int(5, 40)], v = Math.min(...a.map((x, i) => Math.floor(f[i] / x))); return { q: `One more shelf needs ${a[0]} ${a[0] > 1 ? 'boards' : 'board'} and ${a[1]} ${a[1] > 1 ? 'clips' : 'clip'}. ${f[0]} boards and ${f[1]} clips are still free. How many more shelves are possible?`, num: v, tol: .01, hint: 'Check each part. The scarcest one decides.', steps: [`Boards: ${Math.floor(f[0] / a[0])}, clips: ${Math.floor(f[1] / a[1])}`, `The smaller one: ${v}`] }; } }],
  quiz: [
    { q: 'What makes a list of numbers a vector?', opts: [['Each position has a fixed meaning', 'So you can add and compare without names.'], ['It has at least three entries', 'One or two are enough.'], ['All entries have the same unit', 'Not necessary, but then be careful with distances.']] },
    { q: 'Prices are (4, 10, 2), pieces are (5, 3, 20). What is the value of the order?', num: 90, tol: .01, hint: 'A dot product.', why: '$20 + 30 + 40 = 90$.' },
    { q: 'How long is the vector $(2, -3, 6)$?', num: 7, tol: .01, hint: 'Squares: 4, 9, 36.', why: '$\\sqrt{49} = 7$.' },
    { q: 'Why did the distance not find the pizza plate as a neighbor of the wooden heart?', opts: [['It sells far fewer pieces, and the distance compares size as well', 'The angle ignores the size and finds it at once.'], ['It sells in other weeks', 'It sells in the same weeks.'], ['48 dimensions are too many for a distance', 'The formula works in every dimension.']] },
    { q: 'What does Cauchy-Schwarz say?', opts: [['A dot product is never larger than the product of the two lengths', 'So the cosine lies between −1 and 1.'], ['Two vectors with the same length are equal', 'They can point in different directions.'], ['The length of a sum is the sum of the lengths', 'Only if both point in the same direction.']] },
    { q: 'What is a correlation in the language of this lesson?', opts: [['The cosine between two vectors after their means were subtracted', 'And uncorrelated means: at a right angle.'], ['The distance between two vectors', 'This depends on size.'], ['The dot product of two vectors', 'It has no upper limit until you divide by the lengths.']] },
    { q: 'What is the first entry of $\\begin{pmatrix} 3 & 1 \\\\ 0 & 2 \\end{pmatrix} \\begin{pmatrix} 4 \\\\ 5 \\end{pmatrix}$?', num: 17, tol: .01, hint: 'First row times the vector.', why: '$3 \\cdot 4 + 1 \\cdot 5 = 17$.' },
    { q: '$Ax$ can be read as a mixture. A mixture of what?', opts: [['Of the columns of $A$, with the entries of $x$ as amounts', 'One column is everything that one product needs.'], ['Of the rows of $A$', 'The rows give dot products, not a mixture.'], ['Of the entries of $x$', 'They are only the amounts.']] },
    { q: 'Why does the product of two matrices use row times column?', opts: [['It is the only rule for which one table does the same as both tables one after the other', 'Along each way multiply, over all ways add.'], ['It is a tradition and could be different', 'Place by place is another operation, with another meaning.'], ['Because rows are more important than columns', 'Both are needed for each cell.']] },
    { q: 'You need $CBAx$ for three large matrices and one vector. Where do you start?', opts: [['At the right: $Ax$, then $B$, then $C$', 'Then there is never a product of two large matrices.'], ['At the left: $CB$, then $A$', 'Correct result, but far more work.'], ['It does not matter for the time', 'The result is the same, the time is not.']] },
    { q: 'Amounts of parts are $Ax$. How do you get the material cost of each product from the prices $p$ of the parts?', opts: [['$A^T p$', 'Costs run backwards through the same table.'], ['$Ap$', 'The shapes do not fit: there are as many prices as rows.'], ['$p^T x$', 'Prices of parts times pieces of products has no meaning.']] },
    { q: '<code>Y</code> is a table with 500 products and 48 weeks. Which code gives the 48 weekly totals of the shop?', opts: [['<code>Y.sum(axis=0)</code>', 'Direction 0, the products, disappears.'], ['<code>Y.sum(axis=1)</code>', 'This gives 500 yearly totals.'], ['<code>Y.sum()</code>', 'This gives one number.']] },
    { q: 'Which assumption is hidden in every calculation with $Ax$?', opts: [['Twice as many products need exactly twice as many parts', 'Setups, discounts and cleaning break it.'], ['All products are equally important', 'The matrix does not know importance.'], ['The demand is certain', 'You can also put a forecast into $x$.']] }],
  handoff: ['t13', 'You can now go from an order to the parts in one line. The next lesson goes the other way: you see the parts, the hours or the invoice, and you want to know what was behind it. This is the same table read backwards, and it does not always work.'],
  figs: {
    arrows(b) { figure(b, 'Turn the arrow', 'Two shops, two weeks: pieces in week 1 to the right, week 2 upwards. Turn and stretch the red arrow.'); let g = 65, l = 4; const a = [4, 3], say = el('<p class="say" role="status"></p>'), draw = plot(b, 280, w => { const s = Math.min((w - 20) / 14, 24), ox = w / 2, oy = 160, P2 = (x, y) => [ox + x * s, oy - y * s], v = [l * Math.cos(g * Math.PI / 180), l * Math.sin(g * Math.PI / 180)], pr = dot(a, v) / 25, q = [a[0] * pr, a[1] * pr], ar = (x, y, c, k) => { const [X1, Y1] = P2(x, y), t = Math.atan2(oy - Y1, X1 - ox), h = 9; return `<path data-k="${k}" d="M${ox} ${oy}L${X1.toFixed(1)} ${Y1.toFixed(1)}" stroke="var(--${c})" stroke-width="3"/><path data-k="${k}h" d="M${X1.toFixed(1)} ${Y1.toFixed(1)}L${(X1 - h * Math.cos(t - .45)).toFixed(1)} ${(Y1 + h * Math.sin(t - .45)).toFixed(1)}M${X1.toFixed(1)} ${Y1.toFixed(1)}L${(X1 - h * Math.cos(t + .45)).toFixed(1)} ${(Y1 + h * Math.sin(t + .45)).toFixed(1)}" stroke="var(--${c})" stroke-width="3" fill="none"/>`; }; let grid = ''; for (let i = -6; i <= 6; i++) grid += `<path d="M${ox + i * s} ${oy - 6 * s}V${oy + 4.6 * s}" stroke="var(--line)"${i ? '' : ' stroke-width="2"'}/>`; for (let i = -4; i <= 6; i++) grid += `<path d="M${ox - 6.5 * s} ${oy - i * s}H${ox + 6.5 * s}" stroke="var(--line)"${i ? '' : ' stroke-width="2"'}/>`; const [qx, qy] = P2(...q), [vx, vy] = P2(...v); return grid + `<path data-k="d" d="M${vx.toFixed(1)} ${vy.toFixed(1)}L${qx.toFixed(1)} ${qy.toFixed(1)}" stroke="var(--ink)" stroke-dasharray="4 4"/>` + ar(...a, 'teal', 'a') + ar(...v, 'hot', 'v'); }, 'Two arrows from the same point, with the angle between them'), go = () => { draw(); const v = [l * Math.cos(g * Math.PI / 180), l * Math.sin(g * Math.PI / 180)], d = dot(a, v), c = d / 5 / l; say.innerHTML = `Dot product <b>${fmt(d, 1)}</b>. Lengths 5 and ${fmt(l, 1)}, so at most ${fmt(5 * l, 1)}. Cosine <b>${fmt(c, 2)}</b>. ${c > .995 ? 'The same direction.' : Math.abs(c) < .03 ? 'A right angle.' : c < -.995 ? 'Opposite directions.' : c > 0 ? 'Both point roughly the same way.' : 'They point away from each other.'}`; }; b.append(say); controls(b, range('Direction', { min: 0, max: 360, step: 1, value: g, show: v => v + '°' }, v => { g = v; go(); }), range('Length', { min: 1, max: 6, step: .5, value: l, show: v => fmt(v, 1) }, v => { l = v; go(); })); go(); },
    twins(b) { figure(b, 'Who sells like me?', 'Bars: pieces per week, each product in its own scale. The number behind the name is the year.'); let i = HEART, how = 'cos'; const o = el('<div></div>'), PICK = [[HEART, 'Christmas heart'], [PICNIC, 'Picnic basket'], [LUNCH, 'Lunch bag'], [HOT, 'Hot water bottle'], [FLOCK, 'Doormat']], strip = (k, c) => { const m = Math.max(...Y[k]); return `<svg viewBox="0 0 240 34" preserveAspectRatio="none" style="width:100%;height:34px;display:block" aria-hidden="true">${Y[k].map((v, t) => `<rect x="${t * 5}" y="${34 - v / m * 34}" width="4" height="${v / m * 34}" fill="var(--${c})"/>`).join('')}</svg>`; }, go = () => { const L = near(i, how === 'cos' ? (a, c) => -cos(a, c) : far, 6); o.innerHTML = `<div class="scroll"><table><tbody>${[[i, null], ...L].map(([k, v], n) => `<tr><td style="width:42%">${n ? '' : '<b>'}${esc(nice(k))}${n ? '' : '</b>'}<br><span class="soft">${fmt(TOT[k])} a year</span></td><td>${strip(k, n ? 'teal' : 'hot')}</td><td class="n" style="width:4.5rem">${v === null ? '' : how === 'cos' ? fmt(-v, 2) : fmt(v)}</td></tr>`).join('')}</tbody></table></div>`; }; b.append(o); controls(b, seg('Product', PICK.map(([k, n]) => [String(k), n]), String(i), v => { i = +v; go(); }), seg('Measure', [['cos', 'Angle'], ['far', 'Distance']], how, v => { how = v; go(); })); go(); },
    read(b) { figure(b, 'The same sum, two pictures', 'Change the order, and switch between rows and columns.'); let x = [...X], how = 'row', k = 0; const o = el('<div class="scroll"></div>'), say = el('<p class="say" role="status"></p>'), C = ['teal', 'hot', 'navy'], go = () => { const y = A.map(r => dot(r, x)); o.innerHTML = how === 'row' ? `<table><thead><tr><th></th>${ITEMS.map((n, j) => `<th>${n}, ${x[j]}</th>`).join('')}<th class="n">Need</th></tr></thead><tbody>${A.map((r, i) => `<tr data-r="${i}" style="${i === k ? 'background:var(--nob)' : ''}"><th>${PARTS[i]}</th>${r.map((v, j) => `<td>${i === k ? `${v} · ${x[j]} = <b>${v * x[j]}</b>` : v}</td>`).join('')}<td class="n"><b>${fmt(y[i])}</b></td></tr>`).join('')}</tbody></table>` : `<table><thead><tr><th></th>${ITEMS.map((n, j) => `<th style="color:var(--${C[j]})">${x[j]} × ${n.toLowerCase()}</th>`).join('')}<th class="n">Need</th></tr></thead><tbody>${A.map((r, i) => `<tr><th>${PARTS[i]}</th>${r.map((v, j) => `<td><b style="color:var(--${C[j]})">${fmt(v * x[j])}</b></td>`).join('')}<td class="n"><b>${fmt(y[i])}</b></td></tr>`).join('')}</tbody></table>`; say.innerHTML = how === 'row' ? `Row "${PARTS[k].toLowerCase()}": one question about the whole order. ${A[k].map((v, j) => `${v} · ${x[j]}`).join(' + ')} = <b>${fmt(y[k])}</b>. Click another row.` : 'Each colored column is everything that one kind of product needs. Add the three columns.'; }; o.onclick = e => { const r = e.target.closest('[data-r]'); if (r) { k = +r.dataset.r; go(); } }; b.append(o, say); controls(b, seg('Read by', [['row', 'Rows'], ['col', 'Columns']], how, v => { how = v; go(); }), ...MANY.map((n, j) => range(n, { min: 0, max: 60, step: 5, value: x[j] }, v => { x[j] = v; go(); }))); go(); },
    house(b) { figure(b, 'Where does the house go?', 'Gray: before. Green: after. The two arrows are the columns of the matrix.'); let M = [[1, .5], [0, 1]]; const H = [[0, 0], [2, 0], [2, 1.4], [1, 2.3], [0, 1.4], [0, 0]], D = [[.7, 0], [.7, .8], [1.2, .8], [1.2, 0]], say = el('<p class="say" role="status"></p>'), f = ([x, y]) => [M[0][0] * x + M[0][1] * y, M[1][0] * x + M[1][1] * y], draw = plot(b, 330, w => { const s = Math.min(w / 11, 36), ox = w / 2 - s, oy = 215, q = ([x, y]) => `${(ox + x * s).toFixed(1)} ${(oy - y * s).toFixed(1)}`; let g = ''; for (let i = -4; i <= 6; i++) g += `<path d="M${q([i, -3])}L${q([i, 5.7])}" stroke="var(--line)"${i ? '' : ' stroke-width="2"'}/>`; for (let i = -3; i <= 5; i++) g += `<path d="M${q([-4.4, i])}L${q([6.4, i])}" stroke="var(--line)"${i ? '' : ' stroke-width="2"'}/>`; const sh = (T_, c, k, o) => `<path data-k="${k}" d="M${H.map(p => q(T_(p))).join('L')}Z" fill="var(--${c})" fill-opacity="${o}" stroke="var(--${c})" stroke-width="2"/><path data-k="${k}d" d="M${D.map(p => q(T_(p))).join('L')}" fill="none" stroke="var(--${c})" stroke-width="2"/>`, ar = (p, c, k) => `<path data-k="${k}" d="M${q([0, 0])}L${q(p)}" stroke="var(--${c})" stroke-width="4" stroke-linecap="round"/>`; return g + sh(p => p, 'soft', 'h0', .12) + sh(f, 'teal', 'h1', .25) + ar(f([1, 0]), 'hot', 'c1') + ar(f([0, 1]), 'navy', 'c2'); }, 'A small house before and after a matrix'), R4 = [], go = () => { draw(); const d = M[0][0] * M[1][1] - M[0][1] * M[1][0]; say.innerHTML = `First column (red): (${fmt(M[0][0], 1)}, ${fmt(M[1][0], 1)}). Second column: (${fmt(M[0][1], 1)}, ${fmt(M[1][1], 1)}). The area is multiplied by <b>${fmt(Math.abs(d), 2)}</b>.${Math.abs(d) < .005 ? ' The house is flat. Nobody can find the way back.' : d < 0 ? ' The house is also seen from behind, as in a mirror.' : ''}`; }, set = m => { M = m.map(r => [...r]); [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([i, j], k) => R4[k].set(M[i][j])); go(); }; b.append(say); [[0, 0, 'Column 1, right'], [1, 0, 'Column 1, up'], [0, 1, 'Column 2, right'], [1, 1, 'Column 2, up']].forEach(([i, j, n]) => R4.push(range(n, { min: -2, max: 2, step: .1, value: M[i][j], show: v => fmt(v, 1) }, v => { M[i][j] = v; go(); }))); const S = [['Nothing', [[1, 0], [0, 1]]], ['Wider', [[2, 0], [0, 1]]], ['Swap', [[0, 1], [1, 0]]], ['Push', [[1, 1], [0, 1]]], ['Turn', [[0, -1], [1, 0]]], ['Flat', [[1, 2], [.5, 1]]]]; const c = el('<div class="row"></div>'); S.forEach(([n, m]) => { const x = el(`<button type="button">${n}</button>`); x.onclick = () => set(m); c.append(x); }); b.append(c); controls(b, ...R4); go(); },
    cell(b) { figure(b, 'All the ways from the material to the product', 'Click a cell of the result.'); let i = 1, j = 0; const o = el('<div class="scroll"></div>'), say = el('<p class="say" role="status"></p>'), f = v => plain(v, v % 1 ? 2 : 0), go = () => { o.innerHTML = `<table class="heat pickt"><thead><tr><th>Per piece</th>${ITEMS.map(n => `<th>${n}</th>`).join('')}</tr></thead><tbody>${BA.map((r, a) => `<tr><th>${RAW[a]}</th>${r.map((v, c) => `<td><button type="button" data-a="${a}" data-c="${c}" aria-pressed="${a === i && c === j}">${f(v)}</button></td>`).join('')}</tr>`).join('')}</tbody></table>`; say.innerHTML = `<b>${RAW[i]}</b> in one <b>${ITEMS[j].toLowerCase()}</b>:<br>` + PARTS.map((p, k) => `through the ${p.toLowerCase()}: ${f(B[i][k])} · ${A[k][j]} = ${f(B[i][k] * A[k][j])}`).join('<br>') + `<br>Together <b>${f(BA[i][j])}</b>.`; }; o.onclick = e => { const x = e.target.closest('[data-a]'); if (!x) return; i = +x.dataset.a; j = +x.dataset.c; go(); }; b.append(o, say); go(); },
    plan(b) { figure(b, 'Repair the plan', 'Type other numbers. The supplier can send 210 boards a week.'); const S = WEEK.map(r => [...r]), o = el('<div class="scroll"></div>'), say = el('<p class="say" role="status"></p>'), build = () => { o.innerHTML = `<table><thead><tr><th></th>${[1, 2, 3, 4].map(w => `<th>Week ${w}</th>`).join('')}<th class="n">Late</th></tr></thead><tbody>${S.map((r, i) => `<tr><th>${MANY[i]}</th>${r.map((v, w) => `<td><input type="number" min="0" max="99" step="1" value="${v}" data-i="${i}" data-w="${w}" style="width:4.6em" aria-label="${MANY[i]} in week ${w + 1}"></td>`).join('')}<td class="n" data-t="${i}"></td></tr>`).join('')}<tr><th>Boards</th>${S[0].map((_, w) => `<td data-b="${w}"></td>`).join('')}<td></td></tr></tbody></table>`; }, go = () => { const nd = mul(A, S)[0], bad = nd.map((v, w) => v > 210 ? w + 1 : 0).filter(Boolean), late = ITEMS.map((_, i) => sum(WEEK[i]) - sum(S[i])), late0 = Math.max(...late.map(d => -d)); nd.forEach((v, w) => $(`[data-b="${w}"]`, o).innerHTML = `<b style="color:var(--${v > 210 ? 'hot' : 'teal'})">${v}</b>`); late.forEach((d, i) => $(`[data-t="${i}"]`, o).textContent = d); say.innerHTML = `${bad.length ? `Too many boards in week ${bad.join(' and ')}.` : 'All four weeks work.'} ${late0 > 0 ? 'You plan more than the customers have ordered.' : `${sum(late)} pieces are late.`} The plan uses ${sum(nd)} of 840 boards.`; }; o.oninput = e => { const x = e.target; S[x.dataset.i][x.dataset.w] = Math.max(0, Math.round(+x.value || 0)); go(); }; b.append(o, say); const z = el('<button type="button">Back to the first plan</button>'); z.onclick = () => { WEEK.forEach((r, i) => S[i] = [...r]); build(); go(); }; controls(b, z); build(); go(); } } }; }
