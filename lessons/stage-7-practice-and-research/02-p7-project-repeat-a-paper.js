/* Project 7, the final project: repeat the main result of Jordan and Graves (1995, source `jdg`; numbers from the working paper of 1991). All simulations are our own. Helper: data/p7-flexibility.js. */
{ const R = String.raw, { sum, mean } = Stat, IMP = 'import numpy as np\nimport pandas as pd\n', pc = (x, d = 0) => fmt(x * 100, d) + '%',
  tab = (h, rows) => `<div class="scroll"><table>${h.some(Boolean) ? `<thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead>` : ''}<tbody>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,
  code = s => `<pre class="ex"><code>${s}</code></pre>`,
  /* designs with ten products and ten plants */
  OWN = Array.from({ length: 10 }, (_, i) => [i, i]), RING = Array.from({ length: 10 }, (_, i) => [i, (i + 1) % 10]), PAIR = Array.from({ length: 10 }, (_, i) => [i, i ^ 1]),
  ALL = Array.from({ length: 100 }, (_, k) => [Math.floor(k / 10), k % 10]),
  DESIGN = { own: ['Own plant only', OWN], pairs: ['Five pairs', [...OWN, ...PAIR]], open: ['Ring without its last link', [...OWN, ...RING.slice(0, 9)]], ring: ['One ring', [...OWN, ...RING]], all: ['All 100 links', ALL] },
  /* largest flow for one future: first the own plant, then ways that take work away from a full plant */
  flow = (d, L) => { const x = {}, free = Array(10).fill(100), left = [...d], to = Array.from({ length: 10 }, () => []); L.forEach(([p, q]) => { to[p].push(q); x[p + '-' + q] = 0; }); for (let i = 0; i < 10; i++) { const f = Math.min(left[i], free[i]); x[i + '-' + i] = f; left[i] -= f; free[i] -= f; } for (let i = 0; i < 10; i++) while (left[i] > 1e-6) { const from = { ['P' + i]: null }, Q = [i]; let end = -1; while (Q.length && end < 0) { const p = Q.shift(); for (const q of to[p]) if (!('Q' + q in from)) { from['Q' + q] = p; if (free[q] > 1e-6) { end = q; break; } for (let r = 0; r < 10; r++) if (x[r + '-' + q] > 1e-6 && !('P' + r in from)) { from['P' + r] = q; Q.push(r); } } } if (end < 0) break; const way = []; let q = end, m = Math.min(left[i], free[end]); for (;;) { const p = from['Q' + q]; way.push([p, q, 1]); if (p === i) break; const b = from['P' + p]; way.push([p, b, -1]); m = Math.min(m, x[p + '-' + b]); q = b; } way.forEach(([p, b, s]) => { x[p + '-' + b] += s * m; }); left[i] -= m; free[end] -= m; } return { x, left, free, sold: sum(d) - sum(left) }; },
  /* demand of one future: normal, mean 100, standard deviation 40, drawn again outside of 20 to 180 */
  future = seed => { const u = Model.rng(seed * 7919), g = () => Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(2 * Math.PI * u()); return Array.from({ length: 10 }, () => { for (;;) { const v = 100 + 40 * g(); if (v >= 20 && v <= 180) return Math.round(v); } }); },
  /* average of 200,000 futures: paper, "draw again", "put on the edge" */
  T2 = [['Own plant only', 853, 855.5, 843.9], ['Five pairs', 896, 899.5, 890.7], ['Ring, last link missing', 929, 927.8, 920.9], ['One ring', 950, 951.9, 945.8], ['All 100 links', 954, 955.7, 951.7]],
  GAIN = [4.4, 6.3, 7.4, 8.1, 8.7, 9, 9.3, 9.5, 9.7, 24.1, 3.8],
  /* changed assumptions: value, own plants, ring, all links */
  WHAT = { rho: ['Correlation of the demands', [[0, 855, 952, 956], [.2, 858, 934, 936], [.4, 864, 922, 923], [.6, 870, 909, 909], [.8, 872, 890, 890]], v => fmt(v, 1)], cap: ['Capacity of each plant', [[70, 661, 699, 700], [80, 735, 796, 799], [90, 800, 885, 889], [100, 855, 952, 956], [110, 900, 987, 989], [120, 935, 998, 999], [130, 961, 1000, 1000]], v => v], sd: ['Standard deviation of each demand', [[10, 960, 988, 988], [20, 921, 976, 976], [30, 883, 963, 964], [40, 855, 952, 956], [50, 828, 939, 948], [60, 813, 931, 943]], v => v] };
Lessons.p7 = { code: 'P7', title: 'Final project: repeat a published paper', lead: 'You take a famous paper from 1995, build its model from nothing, and check if its numbers are true. You find a sentence that can be read in two ways, act as a detective about the number of simulations, change one assumption, and write a report of six to eight pages that others can check with one click. This is the work of a researcher.', strands: {},
  days: [
    ['Read like a researcher', ['brief', 'words', 'rounds', 'claims'], 80, 'You will know what you want to prove, before you write one line of code.'],
    ['Begin with nine futures', ['two', 'fair'], 60, 'You will repeat the first result of the paper exactly.'],
    ['Build the machine', ['flow', 'cut'], 90, 'You will calculate the best sales for ten products and ten plants, in two ways that must agree.'],
    ['The table of the paper', ['table', 'fog', 'noise'], 110, 'You will repeat the main table, explain each difference, and find out what the authors did not write.'],
    ['Why does it work?', ['steps', 'reason'], 70, 'You will find the most valuable link, and explain it in words.'],
    ['Change one assumption', ['ask', 'move', 'small', 'own'], 240, 'You will ask a question that the paper does not answer, write down a prediction, and test it.'],
    ['Write the report', ['shape', 'figure', 'write', 'referee'], 480, 'You will write six to eight pages, in several sessions, and defend them.'],
    ['One click for a stranger', ['folder', 'script', 'grade', 'end'], 120, 'You will put everything into a folder that anybody can check, and finish the course.']],
  sections: [
  { id: 'brief', lens: 'sc', title: 'The assignment', html: R`
<p>In all other projects, somebody asked you for a decision. This time, you ask yourself: <b>is it true?</b> For seven stages you have believed the papers that this course has quoted, and you have believed the course. That is normal, nobody can check everything. But a person who has never checked anything does not know how much he should believe. So once, with one famous paper, you will go down to the ground.</p>
<p>The paper is by William Jordan (General Motors) and Stephen Graves (MIT), "Principles on the benefits of manufacturing process flexibility", <i>Management Science</i>, 1995. {{jdg}} You met its idea in R11, with packing teams, and now you go to the source. A free version from 1991 is on the server of MIT. Open it in a second window, because you will need it.</p>
<p>The question of the paper: a car company has ten models and ten plants. The demand for each model is uncertain. If each plant can build only one model, some plants stand still while others cannot deliver. If each plant can build <b>every</b> model, this never happens, but it costs a fortune. <b>How much flexibility is enough?</b></p>
<p>Your result at the end:</p>
<ol><li>a program that repeats the main table,</li><li>one new question with your own answer,</li><li>a report of 6 to 8 pages, in English,</li><li>a public folder on GitHub that a stranger can check.</li></ol>
<p>The project needs about 20 hours, so take three or four weeks. You can stop after each part.</p>
<div data-ask="0"></div>` },
  { id: 'words', lens: 'tech', title: '1. Two words that sound the same', html: R`
<p>What does it mean to check a paper? Two people can mean two different things by it, so begin with the words. The National Academies of the United States suggest two of them: {{nas}}</p>
<ul><li>[[Reproducibility::Same data, same code, same steps: the same numbers come out again]]: you take the data and the program of the authors, press the button, and get their numbers.</li>
<li>[[Replicability::A new study asks the same question with its own data or its own program, and finds a consistent answer]]: you ask the same question with <b>your own</b> work, and your answer agrees.</li></ul>
<p>We have no program from 1991. So we write our own, only from the words of the paper. This is harder, and it tests more. If you press the button of the authors, a mistake in their program will be in your numbers, too. If you write your own, it will not. And you test one more thing: if the <b>description</b> is good enough. An attempt to repeat a study can fail exactly here: not because the authors were wrong, but because a detail is missing.</p>
<p>And why should anybody do this? Because one paper is one voice. In project 5, you saw how easily a difference is only luck. But a result that stands after an independent repetition is something that you can build a factory on.</p>
<div data-ask="1"></div>` },
  { id: 'rounds', lens: 'sc', title: '2. Read in three rounds', html: R`
<p>So everything depends on how you read. Do not read a paper like a novel, from the first line to the last. You would be tired before the important page. Read it three times, each time with another question:</p>
${tab(['Round', 'Time', 'What you read', 'What you write down'], [['1. From above', '10 minutes', 'Title, abstract, headings, figures, last page', 'One sentence: what do they claim?'], ['2. For the content', '1 hour', 'Everything except proofs. A pencil in your hand', 'The assumptions, the main table, words that you do not know'], ['3. To rebuild it', 'several hours', 'Only the method and the numbers, line by line', 'Each number that you need for a program. And each number that is <b>missing</b>']])}
<p>Do rounds 1 and 2 now, before you go on. (The working paper has about 30 pages, with a lot of space.) Then do round 3, and write your own list of what a program needs. Only then compare it with our notes:</p>
<ul><li>10 products, 10 plants, each plant with a capacity of 100.</li>
<li>Each demand: "truncated Normal", mean 100, standard deviation 40, between 20 and 180. Independent.</li>
<li>In each future: divide the demand among the plants so that the sales are as large as possible.</li>
<li>Repeat this "a sufficient number of times". <b>No number.</b></li>
<li>Costs are not part of the model. The authors say so themselves.</li></ul>
<p>Look at the fourth line. A good reader does not only collect what is there, but he also hears what is <b>not</b> said. This missing number will keep us busy in Part 4.</p>
<div data-ask="2"></div>` },
  { id: 'claims', lens: 'data', title: '3. A list of claims', html: R`
<p>Now the most important page of your notebook. "The paper is right" is not something that you can test. Translate it into sentences that can be <b>true or false</b>, with a number and a place:</p>
${tab(['', 'Claim', 'Where', 'How can I test it?'], [['1', 'Two products, two plants: 167 sales without flexibility, 178 with', 'First example', 'Exactly, with nine futures'], ['2', 'Own plants 853, five pairs 896, one chain 950, all links 954', 'Table 2', 'Simulation'], ['3', 'After the tenth link, more than 95% of the benefit is reached', 'Figure 5', 'Simulation, link by link'], ['4', 'The benefit stays about the same if the capacity is 25% larger or smaller', 'Two-plant example', 'Exactly, and then for ten plants'], ['5', 'The benefit becomes smaller if the demands are correlated', 'Appendix', 'Simulation with dependent demands']])}
<p>Decide <b>now</b> what counts as "confirmed". For claim 2, for example, each of the four numbers must differ by less than 1%. Why now? If you choose the limit after you have seen your numbers, you will always be satisfied. (It is the envelope of project 5, for science.)</p>
<div data-essay="0"></div>` },
  { id: 'two', lens: 'math', title: '4. Nine futures', html: R`
<p>You want to begin with the table, of course, but do not. Every simulation should begin with a case that you can calculate by hand, or you will never know if a difference is in the world or in your program. The authors give you one. There are two products, and two plants with a capacity of 100. Each demand is 50, 100 or 150 with the same chance, so there are nine futures.</p>
<div data-fig="two"></div>
<p>If each plant builds its own product: a demand of 150 meets a capacity of 100, and 50 are lost. The average sales of one product are $\frac{50 + 100 + 100}{3} = 83.3$, for both 166.7. With flexible plants, only the sum counts. It is 100, 150, 200, 250 or 300, with $\frac19, \frac29, \frac39, \frac29, \frac19$:</p>
$$\tfrac{1}{9} \cdot 100 + \tfrac{2}{9} \cdot 150 + \tfrac{3}{9} \cdot 200 + \tfrac{2}{9} \cdot 200 + \tfrac{1}{9} \cdot 200 = 177.8$$
<p>The paper says 167 and 178. Claim 1 is confirmed, without any simulation. It is a small moment, but notice what it tells you: you have understood the model in the same way as the authors.</p>
<div data-run="0"></div>
<div data-ask="3"></div>` },
  { id: 'fair', lens: 'sc', title: '5. What does 11 mean?', html: R`
<p>Before you go on, ask what the number means. Flexibility brings 11 more sales, or 6.7%. Is this much? A number alone cannot answer this. The authors compare it with another way to the same goal, which is to build larger plants. Without flexibility, each plant needs about <b>15 more</b> to reach nearly the same sales. That is 15% more capacity, which then stands still on most days, so the use falls from 83% to 77%. With flexibility, it rises to 89%.</p>
<p>This comparison makes the paper strong. It does not say "flexibility is good". It says: flexibility and capacity are two ways to buy the same safety, and one of them may be cheaper. (You know such a pair from S7: more stock, or shorter delivery times.)</p>
<p>Notice the style, too. A small example, with numbers that the reader can check, comes <b>before</b> the large simulation. You have just felt why, because now you trust them a little. Copy this in your report.</p>
<div data-ask="4"></div>` },
  { id: 'flow', lens: 'math', title: '6. The best plan for one future', html: R`
<p>Now take ten products and ten plants. Nine futures were enough for two demands. Here there are endlessly many, so we must draw them. But first, stay with one. In one future, all demands are known. Which plant builds what? With $x_{ij}$ for the pieces of product $i$ from plant $j$, only for the links that exist, the model is</p>
$$\max \sum_{(i,j)} x_{ij} \qquad \sum_j x_{ij} \le d_i, \qquad \sum_i x_{ij} \le 100, \qquad x_{ij} \ge 0$$
<p>It is a linear model (R2), and more exactly a <b>largest flow</b> (R5): from the products through the links into the plants.</p>
<div data-fig="design"></div>
<p>Play with it. In the ring, watch how the help travels. Take a product that is short, and whose second plant is full, too. Is it lost? This plant gives away a part of its own product to <b>its</b> neighbor, and has hands free. The help can go once around the whole ring. In the pairs, it stops after one step.</p>
<div data-run="1"></div>
<div data-ask="5"></div>` },
  { id: 'cut', lens: 'math', title: '7. Two ways, one number', html: R`
<p>We need 20,000 futures for five designs. 100,000 linear models would take too long in the browser. But R5 gave you a second way: the largest flow is equal to the <b>smallest cut</b>. In words: choose any group $M$ of products. The products outside of $M$ can sell at most their demand. The products inside can sell at most the capacity of all the plants that they can use, $P(M)$. So</p>
$$\text{sales} \;\le\; \sum_{i \notin M} d_i + 100 \cdot |P(M)| \qquad \text{for every group } M$$
<p>and for the best group, it is an equality. There are $2^{10} = 1{,}024$ groups, and a computer can do this for all futures at once.</p>
<p>Check it with the two ends. If $M$ is empty, the formula says: you cannot sell more than all demands together. If $M$ holds all ten products, it says: you cannot sell more than all plants can build, 1,000. These two limits are the same for every design. What makes one design better than another are the groups between them. Keep this sentence for the moment when you must explain the result.</p>
<p>And this is more than a trick for speed. You now have <b>two independent programs</b> for the same number. If they agree in many futures, both are probably right. In research, usually nobody checks your code, so check yourself, in a second way.</p>
<div data-run="2"></div>
<div data-ask="6"></div>` },
  { id: 'table', lens: 'data', title: '8. Table 2', html: R`
<p>Everything is ready, and only now you may press the button. Four designs, 20,000 futures, the numbers of the paper beside yours. Take out your limit from claim 2 first.</p>
<div data-run="3"></div>
${tab(['Design', 'Links', 'Paper', 'Ours'], [['Own plant only', '10', '853', '855.5'], ['Five pairs', '20', '896', '899.5'], ['One ring', '20', '<b>950</b>', '<b>951.9</b>'], ['Everything', '100', '954', '955.7']])}
<p>(Our numbers here are averages of 200,000 futures. Your run with 20,000 may differ by one.)</p>
<p>All four numbers differ by less than 0.5%. And the share of the benefit: $\frac{950 - 853}{954 - 853} = 96.0\%$ in the paper, 96.2% here. <b>Twenty links are as good as a hundred, if they form one ring. The same twenty links in five pairs bring less than half.</b> The central claim holds, 30 years later, in a program that was written only from the text.</p>
<p>Enjoy this moment, and then become suspicious, because our numbers are <b>all</b> a little higher. Luck would be sometimes above and sometimes below. So what is the reason?</p>
<div data-ask="7"></div>` },
  { id: 'fog', lens: 'data', title: '9. A sentence with two meanings', html: R`
<p>One candidate is the text itself. Read this sentence of the paper again: "A truncated Normal, with a minimum of 20 and a maximum of 180." What do you do if the random number is 195? You have probably done something without noticing that you made a choice. But there are two ways:</p>
<ul><li><b>Draw again</b>, until it lies inside. (This is what statisticians mean by "truncated".)</li>
<li><b>Put it on the edge</b>: 195 becomes 180. (This is called "censored" or "clipped". Many programmers do it, because it is one short command.)</li></ul>
<p>Both keep the mean at 100, but the spread is different, 35.1 for "again" and 38.4 for "edge". Neither is 40! More spread means more lost sales. So the two readings must give different tables, and we can look which one is nearer to the paper:</p>
<div data-fig="gap"></div>
<p>With "edge", all five numbers are too low, three of them by 5 to 9 pieces. With "again", none is further away than 4. So the authors probably drew again. We cannot prove it, but we can <b>write it down</b>: "The paper does not say how it was done. We tested both readings. The conclusions are the same in both." These three sentences are worth a lot in a report, because they show the reader that the doubt does not matter for the result.</p>
<div data-run="4"></div>
<div data-ask="8"></div>` },
  { id: 'noise', lens: 'math', title: '10. How many futures did they have?', html: R`
<p>There is still a difference of 2 or 3. Is it luck? Then it must have the size of luck. The sales of one future have a standard deviation of 64, so the average of $n$ futures has the standard error $\frac{64}{\sqrt n}$ (T10). And here comes the missing number of our notes. The paper is 2.5 below our long run:</p>
${tab(['If they had n futures', '100', '1,000', '2,500', '10,000'], [['Standard error', '6.4', '2.0', '1.3', '0.6'], ['Distance of the paper', '0.4', '1.2', '1.9', '<b>3.9</b> standard errors']])}
<p>With 1,000 futures, a difference of 2.5 is quite normal, but with 10,000 it would be strange. So "a sufficient number" was probably one or two thousand. In 1991, computers were slow, and this was not little. (Another reading is possible, too, namely that something else is slightly different in their program. We cannot know.)</p>
<p>But one thing does not fit yet. Luck should go up and down. Why are <b>four</b> of the five numbers too low together? Because the same futures were probably used for all designs. Then the luck is the same luck. This is no mistake. It is clever: the <b>difference</b> between two designs has a standard deviation of only 36, and not 90. For the same precision, you need six times fewer futures (R9).</p>
<div data-run="5"></div>
<div data-ask="9"></div>` },
  { id: 'steps', lens: 'data', title: '11. The tenth link', html: R`
<p>The table is explained. Now take claim 3, about the way to the ring. Add the links one after the other, product 1 to plant 2, product 2 to plant 3, and so on. What does each one bring? In this course, additional pieces have nearly always brought less and less. Expect the same here, and look:</p>
<div data-fig="steps"></div>
<div data-run="6"></div>
<p>After nine links, you have 72% of the benefit. The tenth one <b>closes the ring</b>, and you jump to 96%. It brings 24 pieces, while no other link brings even 10. And then the other 80 links together bring only 4.</p>
<p>This is dangerous in practice. A manager who builds step by step sees a slowly growing benefit: 4, 6, 7, 8, … After nine steps he says: "We know now what a link brings. We stop here." And he misses the best one. David Simchi-Levi and Yehua Wei proved in 2012 that this is no accident: along a long chain, the benefit of each new link grows, and the last one is the largest. {{swe}}</p>
<div data-ask="10"></div>` },
  { id: 'reason', lens: 'sc', title: '12. Explain it to your grandmother', html: R`
<p>You can now repeat every number. But do you understand them? A number is not yet an explanation. A good report says <b>why</b>, in two or three sentences without symbols. Imagine that you explain it to your grandmother. Try it for the ring, before you read on.</p>
<p>One possible answer: "Lost sales happen when a <b>group</b> of products wants more than all plants that can build them. A single product with two plants is rarely in trouble. But in the five pairs, a group of two products has only two plants, and it is easy for two products to be strong together. In the ring, a group of two neighbors has <b>three</b> plants, a group of three has four, and so on. There is always one plant more. For everybody together, there are ten plants, as many as with full flexibility."</p>
<p>Look at the formula of the cut again: it says exactly this. $|P(M)|$ is the number of plants for a group. In the ring, it is one more than the size of the group, for every group of neighbors, until the ring is closed. The formula that made your program fast has also explained the result.</p>
<p>And why is the last link so valuable? Without it, the group that begins at the open end has no additional plant. The chain has a weak end. Closing it helps <b>all</b> groups at the same time.</p>
<div data-ask="11"></div>` },
  { id: 'ask', lens: 'sc', title: '13. A question of your own', html: R`
<p>You have repeated a paper. Now add something. Where do you find a question? The safest way in research is to <b>keep everything, and change one assumption.</b> Then every difference has one cause. So your list of assumptions from round 3 is at the same time a list of questions. Here are six. Choose one, or invent your own.</p>
${tab(['Question', 'What changes', 'Difficulty'], [['What if the demands rise and fall together?', 'Correlation', '★ (example below)'], ['What if the plants are too small or too large?', 'Capacity', '★ (example below)'], ['What if one plant is closed for a year?', 'Capacity of one plant', '★ (template below)'], ['What if two products are much larger than the others? Should they get more links?', 'Different means, your own design', '★★'], ['If a link costs money, how many links are best?', 'A price per link and per lost sale', '★★'], ['Is there a design with 20 links that is better than the ring? And with 25?', 'A search over designs', '★★★']])}
<p>A good question has three properties. You can write down the answer that you <b>expect</b>. You can be <b>wrong</b>. And somebody would do something different, depending on the answer.</p>
<div data-essay="1"></div>
<div data-ask="12"></div>` },
  { id: 'move', lens: 'data', title: '14. Example: demands that move together', html: R`
<p>Here is a complete example, so that you see the form. In the paper, a bad year for one car is no bad year for the others. In reality, there are crises: all products fall together. So we give all demands a common part. (For ρ = 0.4, 40% of the variance is common. How this is made: T14 and R11.)</p>
<p>What do you expect? Write the prediction into the program <b>before</b> you press Run.</p>
<div data-run="7"></div>
<div data-fig="what"></div>
<p>The benefit of the ring falls from 96 pieces to 18. If everybody is strong at the same time, nobody has free hands. Claim 5 is confirmed.</p>
<p>And there is a second, less expected sentence: the <b>share</b> that the ring reaches rises to 100%. In a world of crises, flexibility is worth less. But the little that it is worth, you get completely from the ring. So the advice of the paper becomes even stronger: never buy full flexibility. Without the prediction, you might have read over this. It is easier to be surprised if you have written down what you expected.</p>
<div data-ask="13"></div>` },
  { id: 'small', lens: 'math', title: '15. Example: a sentence that does not travel', html: R`
<p>The second example shows another kind of result. Claim 4: the benefit of flexibility stays about the same, even if the capacity is 25% larger or smaller. The authors write this about their example with <b>two</b> plants. Is it true there? And is it true for ten plants?</p>
<div data-run="8"></div>
<p>For two plants, it is <b>exactly</b> true: always 11.1. But for ten plants, the benefit falls from 96 to about 50. So the sentence is right, and it is a sentence about a small example with three possible demands.</p>
<p>You have found something, and it is tempting to write: "The authors are wrong." They are not. They never said it about ten plants. Write: "This statement holds for the example for which it was made. In our simulation with ten plants, the benefit falls by about one half when the capacity changes by 25%." Exact, and fair. Write every sentence as if the authors will read it. Sometimes, they do.</p>
<div data-ask="14"></div>` },
  { id: 'own', lens: 'tech', title: '16. Your turn', html: R`
<p>Now you. Here is a template with a complete small study: one plant is closed for a year. Run it, understand it, and then change it for your question. Keep its four parts, because each of them protects you from a mistake that you know:</p>
<ol><li>the question and the <b>prediction</b>, in words,</li>
<li>several repetitions with different <b>seeds</b>,</li>
<li>a table with <b>intervals</b>,</li>
<li>one sentence for the result. Also if it is "I was wrong".</li></ol>
<div data-run="9"></div>
<p>Give yourself time for this part, perhaps four evenings. You will try things that do not work. This is not a sign that you are bad at it. It is what the work looks like from inside. Keep a <b>diary</b>: date, what you tried, what came out. In two weeks, you will not remember why you have thrown away version 3.</p>
<p>If you get lost, go back to the last version that agreed with the paper, and change <b>one</b> thing.</p>
<div data-ask="15"></div>` },
  { id: 'shape', lens: 'sc', title: '17. The shape of a paper', html: R`
<p>You have results. For others, they do not exist yet. A scientific report has a fixed form, so that the reader finds everything at once. In round 1 you have used it yourself, when you read only the title, the figures and the last page. Six to eight pages, about 2,000 to 2,500 words:</p>
${tab(['Part', 'Length', 'It answers'], [['Title and abstract', '150 words', 'What did you do, what came out, with the two most important numbers'], ['1. Introduction', '1 page', 'Why is the question important? What did the paper claim? What do you add?'], ['2. The model', '1 page', 'All assumptions, so exact that a stranger can program it'], ['3. Replication', '1.5 pages', 'Your table beside theirs. Every difference explained. The two readings of "truncated"'], ['4. Your question', '2 pages', 'Prediction, method, result, with intervals'], ['5. Discussion', '1 page', 'What does it mean for a company? What do you <b>not</b> know?'], ['References and code', 'half a page', 'The papers, and the address of your folder']])}
<p>Do not write in this order. Write the tables and figures first, then parts 3 and 4, then 2, then 5 and 1. The abstract is written last, when you know what you have found.</p>
<p>There are three rules for sentences. Put one idea in each. Say who does what ("We draw 20,000 futures", not "Simulations were performed"). And use the careful words correctly: "shows" for something that you have calculated, and "suggests" for something that you believe because of it.</p>
<div data-ask="16"></div>` },
  { id: 'figure', lens: 'data', title: '18. One figure that carries the paper', html: R`
<p>If tables and figures come first, which figure comes first? Many readers look at the title, the abstract and the figures, and then they decide. So your main figure must work alone. This one has everything that it needs: both studies, intervals, names on the axes, and a title that is a sentence.</p>
<div data-run="10"></div>
<p>Under a figure in a paper stands a caption. It says what the points are, how many futures were drawn, and what the bars mean. For example: "Average sales of 20,000 futures for the ring with 0 to 10 additional links. Bars: 95% intervals. Diamonds: values of Jordan and Graves."</p>
<div data-ask="17"></div>` },
  { id: 'write', lens: 'sc', title: '19. Write', html: R`
<p>Take five or six sessions. The first version will be bad, and it must exist before a better one can. Write here, or in your own text program. The text is saved in this browser while you type. (Make a copy from time to time under "Keep a copy" in the menu behind the person button.)</p>
<div data-fig="paper"></div>
<p>You can send it to Claude and ask for a strict referee: "Which sentence is not supported by a number? Which step could a stranger not repeat?" But let the sentences be your own. In a journal, and in an interview, you must be able to explain each one.</p>` },
  { id: 'referee', lens: 'sc', title: '20. The second referee', html: R`
<p>Before a journal prints a paper, two or three unknown colleagues usually read it. The second one is famous for being difficult. He is not your enemy. He asks what your future readers will only think. For each of his sentences, choose the answer that you would give.</p>
<div data-fig="talk"></div>
<div data-essay="2"></div>` },
  { id: 'folder', lens: 'tech', title: '21. The folder', html: R`
<p>The referee has believed your answers. But why should anybody believe your numbers? You have seen how much work it was to repeat a paper without its program, and how much a single missing sentence can cost. Do not do this to the next person. A result that nobody can check is a rumor. So put everything into a public folder (D6):</p>
${code(`flexibility-replication/
  README.md          what it is, the main result in two sentences, how to run it
  plants.py          the model (from this project, with the source)
  reproduce.py       one click: all numbers and figures of the report
  my_question.py     your own study
  report.pdf         6 to 8 pages
  requirements.txt   numpy and matplotlib, with versions
  diary.md           what you tried, also what did not work`)}
<p>In the README, a stranger with one minute must find: what is the question, what came out, which command to type, how long it takes. And one honest sentence about help: which parts come from this course, which are your own, and where you used an AI assistant.</p>
<p>Then ask a friend to download it on <b>his</b> computer and to press the button. Do not help him, but watch what goes wrong, because there is always something.</p>
<div data-ask="18"></div>` },
  { id: 'script', lens: 'tech', title: '22. One click', html: R`
<p>This is the button:</p>
<div data-run="11"></div>
<p>Look at its last lines. For each claim, it prints a verdict, and the limits were chosen in Part 1. If one of them were "NOT confirmed", you would not change the limit, but you would write about it. A failed replication is a result, too, and often a more important one.</p>
<div data-ask="19"></div>` },
  { id: 'grade', lens: 'sc', title: '23. Check yourself', html: R`
<p>Put the report away for three days. Today, you read what you wanted to write. In three days, you will read what is there. Read it as a stranger, and tick what is really there.</p>
<div data-fig="rubric"></div>` },
  { id: 'end', lens: 'sc', title: '24. The end, and what comes next', html: R`
<p>You began this course with letters in place of numbers. On the way, you have proved the EOQ, planned a factory, routed trucks, trained trees, simulated harbors, and ordered 1,000 products under uncertainty. And now you have taken the work of two famous people, built it again from nothing, and found out something that they did not write.</p>
<p>What can you do with it?</p>
<ol><li><b>Show it.</b> The seven projects and this report are a portfolio. Put the folder into your application, and be ready to explain one decision in each project.</li>
<li><b>Do it again.</b> Two more papers that work well, and that we have repeated ourselves as a test: the Theta method on 3,003 series of the M3 competition (Assimakopoulos and Nikolopoulos, 2000), and the shortest tour through 49 cities (Dantzig, Fulkerson and Johnson, 1954; they calculated with 42 of them, and so did we). {{dfj}}</li>
<li><b>Ask a real company.</b> The best question of all is the one that somebody in a warehouse asks you on a Tuesday.</li></ol>
<p>And keep the two questions that were in every lesson, in one form or another. <b>What decision will change?</b> And: <b>how do you know?</b></p>` }],
  mine: [[R`Explain it`, R`Explain the main result of the paper to somebody who has never seen a factory. Say why the last link is the most valuable one, without any number.`], [R`Use it`, R`Look back at all your projects. Which one would you show first in an interview? Say in two sentences which decision it changed, and in one sentence how you know that it is right.`], [R`Doubt it`, R`Choose the claim in your own report of which you are least sure. What would you have to see to give it up? Write this sentence into the discussion.`]],
  asks: [
    { q: 'What is the question of the paper?', opts: [['How much flexibility is enough, and in which form?', 'Not "if", but "how much".'], ['How can a plant build more cars?', 'The capacity stays the same.'], ['Which car will be sold most?', 'The demand is uncertain, and it stays so.']] },
    { q: 'You download the program of an author, run it, and get the same numbers. What have you done?', opts: [['Reproduced it: same data, same code', 'Useful, but a mistake in the code would be repeated, too.'], ['Replicated it', 'For this, you need your own data or your own program.'], ['Proved that the claim is true', 'You have proved that the program runs.']] },
    { q: 'You read the method line by line. Which note is the most valuable one?', opts: [['"The number of simulations is missing"', 'What is not written will cost you most of the time.'], ['"Interesting!"', 'In a week, you will not know what you meant.'], ['"There are 12 figures"', 'It does not help you to rebuild it.']] },
    { q: 'Why do you calculate nine futures by hand before a simulation with 20,000?', opts: [['Because the right answer is known exactly, and a mistake in the program can be seen', 'The simplest test of all.'], ['Because it is more exact than the paper', 'It is the example of the paper.'], ['To save computing time', 'It costs your time.']] },
    { q: 'Flexible plants reach 178, and larger plants without flexibility reach 177. When do you choose the larger plants?', opts: [['If 30 more units of capacity cost less than the flexibility', 'The model says how much. The prices must come from the company.'], ['Never, flexibility is always better', 'The paper does not say this. It has no costs.'], ['Always, large plants are simple', 'They stand still more often.']] },
    { q: 'Product 3 is short, and both its plants are full. Can the ring still help?', opts: [['Yes, if one of the two plants gives its other product to the next plant', 'The help travels.'], ['No, full is full', 'This is true for own plants and often for pairs.'], ['Only with 100 links', 'The ring reaches almost the same.']] },
    { q: 'Your two programs give 951.8 and 951.8 in most futures, but 940 and 955 in one. What do you do?', opts: [['Take this one future, make it small, and find the mistake', 'At least one program is wrong.'], ['Take the average of both', 'A wrong number stays wrong.'], ['Ignore it, it is only one', 'One example is enough to show that something is wrong.']] },
    { q: 'What is the best sentence for your report?', opts: [['"All four averages differ by less than 0.5% from Table 2. The chain reaches 96% of the benefit"', 'What, how much, compared with what.'], ['"We have proved that the paper is right"', 'You have confirmed some numbers under its assumptions.'], ['"The results are very similar"', 'How similar?']] },
    { q: 'Why did we also run the reading that does not fit?', opts: [['To show that the conclusion does not depend on it', 'The ring wins in both.'], ['To make the report longer', 'It needs three sentences.'], ['Because the authors made a mistake', 'They only left out a detail.']] },
    { q: 'Both designs are tested with the same 1,000 futures. Why is this better than 1,000 futures for each?', opts: [['The luck of the futures is the same for both, and disappears in the difference', '36 in place of 90.'], ['It is less work for the reader', 'He does not see it.'], ['It makes each average more exact', 'No, only the difference.']] },
    { q: 'A company has closed eight links of a ring of ten. The ninth brings 9.7. What do you tell them about the last one?', opts: [['It will bring more than twice as much. Do not stop now', 'It closes the ring.'], ['About 10, as always', 'This is the trap.'], ['Less, because of falling returns', 'Usually a good guess. Here it is wrong.']] },
    { q: 'In the ring, how many plants can a group of four neighboring products use?', opts: [['Five', 'Always one more than the size of the group, until the ring is closed.'], ['Four', 'This would be own plants.'], ['Eight', 'They share plants.']] },
    { q: 'Which question is the best one for a small study?', opts: [['"If one plant is closed, does the ring lose less than the pairs?"', 'You can predict, be wrong, and act.'], ['"Is flexibility good?"', 'Good for what, compared with what?'], ['"What happens if I change everything?"', 'Then no difference has a cause.']] },
    { q: 'With ρ = 0.8, the benefit falls, and the share rises. Which one is important for the company?', opts: [['Both: flexibility is worth less, and full flexibility nothing more than the ring', 'Two numbers, two different decisions.'], ['Only the share', 'Then you would praise a ring that brings almost nothing.'], ['Only the benefit', 'Then you would not know that 100 links are a waste.']] },
    { q: 'The sentence of the authors is true for two plants, but not for ten. How do you write it?', opts: [['What they claimed, for which case, and what you found for the other case', 'Exact and fair.'], ['"The paper is wrong"', 'It never spoke about ten plants there.'], ['You leave it out, to be polite', 'Then the next reader falls into the same trap.']] },
    { q: 'Your prediction was wrong. What happens to your study?', opts: [['It has become interesting. Explain why', 'You have learned something.'], ['You change the prediction', 'Then it was never one.'], ['You look for another question', 'And lose the best part.']] },
    { q: 'Which part do you write last?', opts: [['The abstract', 'Now you know what you have found.'], ['The tables', 'They come first.'], ['The model', 'It is early, too.']] },
    { q: 'A reader prints your report in black and white. What must still work?', opts: [['The two studies in the figure: circles and diamonds, not only two colors', 'Shape and color together.'], ['Nothing, everybody has a screen', 'Not everybody sees colors in the same way.'], ['The colors', 'They are gone.']] },
    { q: 'Your friend writes: "ModuleNotFoundError: plants". What do you do?', opts: [['Repair the folder or the README, so that the next stranger has no problem', 'The mistake is yours, and it is a gift.'], ['Explain it to him on the telephone', 'And to the next hundred people, too?'], ['Tell him to learn Python', 'Then you lose your only tester.']] },
    { q: 'One of your five claims is not confirmed. Your deadline is tomorrow. What do you write?', opts: [['"Claim 4 is not confirmed", with your number and your best explanation', 'This may be the most useful sentence of the report.'], ['You move the limit from 1% to 5%', 'You would know it. And your diary, too.'], ['Nothing, four of five are enough', 'A reader will find it.']] }],
  essays: [
    { q: 'Write your list of claims and your limits: what counts as "confirmed", what as "not confirmed"? Write also what you will do if a number does not fit.', min: 50, answer: 'I test five claims. Claim 1 is exact, so I expect 167 and 178 after rounding. For claim 2, I say "confirmed" if each of the four averages differs by less than 1% from the table, so by less than about 9 pieces, and if the order of the designs is the same. For claim 3, the share after ten links must be above 95%, minus my own uncertainty. Claim 4 is exact for two plants. For ten plants, there is no claim, so I will only report what I find. Claim 5 is confirmed if the benefit falls with each step of the correlation. If a number does not fit, I first look for a mistake in my program with the example of nine futures. Then I read the paper again and look for a second meaning. If it still does not fit, I write "not confirmed", with both numbers. I will not change the limits.', points: ['Each claim has a limit in numbers', 'The limits are chosen before the simulation', 'A plan for the case that something does not fit', 'First your own program is suspected, then the text, then the paper'] },
    { q: 'Write down your question, your prediction with a number, the reason for it, and what would show that you are wrong.', min: 50, answer: 'My question: two of the ten products have a mean demand of 180, and eight have 80. The total is still 1,000. Is it better to give these two products a third link than to give two small ones a third link? My prediction: yes, and the two links at the large products bring at least three times as much, about 10 pieces and not 3. The reason: the large products have a larger standard deviation, so they are short more often and by more, and in the ring each of them can use only two plants with 200 together. I am wrong if both choices bring about the same, or if the difference is smaller than its 95% interval. I will test it with 20,000 futures, five seeds, and the same futures for all designs. If I am right, the advice for a company would be: first close the ring, and then look at the largest products.', points: ['One assumption changes, everything else stays', 'A prediction with a number', 'A reason in words', 'What would prove you wrong', 'Same futures for all designs, several seeds'] },
    { q: 'Write the abstract of your report, at most 150 words: the question, what you did, two numbers, your own result, and one limit.', min: 60, answer: 'Jordan and Graves (1995) claim that a little flexibility, in the form of one long chain, brings almost all of the benefit of full flexibility. We rebuild their simulation with ten products and ten plants, only from the text of the paper. All averages of their main table are confirmed within 0.5%. The chain with 20 links reaches 96% of the benefit of 100 links. The paper leaves two details open: how the demand is truncated, and how many futures were drawn. We show that neither of them changes the conclusions. Then we change one assumption: the demands rise and fall together. With a correlation of 0.6, the benefit of flexibility falls by 60%, but the chain now reaches nearly all of it. So in industries with strong common shocks, flexibility is worth less, and full flexibility is never worth its price. Costs are not part of the model.', points: ['The claim of the original paper in one sentence', 'What was done, and from what', 'Two numbers: 0.5% and 96%', 'Your own question and result, with a number', 'A limit of the study', 'Not more than 150 words'] }],
  runs: [
    { task: 'The smallest example of the paper. Two products, two plants with a capacity of 100. Each demand is 50, 100 or 150, with the same chance. Go through all nine futures.', start: IMP + R`from itertools import product

def average_sales(capacity, flexible):
    total = 0
    for a, b in product([50, 100, 150], repeat=2):                 # nine futures, each with the chance 1/9
        if flexible:
            sold =                                    # both plants can build both products
        else:
            sold =                  
        total += sold / 9
    return total

for name, capacity, flexible in (("each plant one product", 100, False), ("both plants both products", 100, True), ("no flexibility, 15 more per plant", 115, False)):
    s = average_sales(capacity, flexible)
    print(f"{name:34s} sales {s:6.1f}, lost {200 - s:5.1f}, used {s / (2 * capacity):.0%}")`, check: R`
assert round(average_sales(100, False)) == 167 and round(average_sales(100, True)) == 178, "Flexible: both demands together against both capacities. Otherwise each demand against its own plant"`, hint: '<code>min(a + b, 2 * capacity)</code> and <code>min(a, capacity) + min(b, capacity)</code>', answer: IMP + R`from itertools import product

def average_sales(capacity, flexible):
    total = 0
    for a, b in product([50, 100, 150], repeat=2):                 # nine futures, each with the chance 1/9
        if flexible:
            sold = min(a + b, 2 * capacity)                       # both plants can build both products
        else:
            sold = min(a, capacity) + min(b, capacity)
        total += sold / 9
    return total

for name, capacity, flexible in (("each plant one product", 100, False), ("both plants both products", 100, True), ("no flexibility, 15 more per plant", 115, False)):
    s = average_sales(capacity, flexible)
    print(f"{name:34s} sales {s:6.1f}, lost {200 - s:5.1f}, used {s / (2 * capacity):.0%}")`, done: '167 and 178, exactly as in the paper. You have repeated the first result of a published work.' },
    { task: 'One future of the large example. Which plant builds how much of which product? Write it as a linear model, as in R2: sell as much as possible.', start: IMP + R`from scipy.optimize import linprog

def best_plan(demand, links, capacity=100):
    """largest possible sales for one future. links: list of (product, plant)"""
    n = len(links)
    A, b = [], []
    for i in range(len(demand)):                                   # nobody buys more than the demand
        A.append([1 if product == i else 0 for product, plant in links])
        b.append(      )
    for j in range(len(demand)):                                   # no plant builds more than its capacity
        A.append([            for product, plant in links])
        b.append(capacity)
    r = linprog(-np.ones(n), A_ub=A, b_ub=b, bounds=(0, None))      # linprog looks for the smallest value, so: minus
    return -r.fun, dict(zip(links, r.x.round(1)))

own = [(i, i) for i in range(10)]
ring = own + [(i, (i + 1) % 10) for i in range(10)]
demand = [140, 60, 95, 160, 30, 110, 85, 150, 70, 120]
print("demand together:", sum(demand))
print("own plant only:", best_plan(demand, own)[0])
value, plan = best_plan(demand, ring)
print("with the ring: ", value)
print("product 3 is built in", {plant: round(float(x), 1) for (product, plant), x in plan.items() if product == 3 and x > 0})`, check: R`
assert abs(best_plan(demand, own)[0] - 840) < 1e-6 and abs(value - 1000) < 1e-6, "The right side of the first rules is the demand of this product. A link belongs to plant j if its plant is j"`, hint: '<code>demand[i]</code> and <code>1 if plant == j else 0</code>', answer: IMP + R`from scipy.optimize import linprog

def best_plan(demand, links, capacity=100):
    """largest possible sales for one future. links: list of (product, plant)"""
    n = len(links)
    A, b = [], []
    for i in range(len(demand)):                                   # nobody buys more than the demand
        A.append([1 if product == i else 0 for product, plant in links])
        b.append(demand[i])
    for j in range(len(demand)):                                   # no plant builds more than its capacity
        A.append([1 if plant == j else 0 for product, plant in links])
        b.append(capacity)
    r = linprog(-np.ones(n), A_ub=A, b_ub=b, bounds=(0, None))      # linprog looks for the smallest value, so: minus
    return -r.fun, dict(zip(links, r.x.round(1)))

own = [(i, i) for i in range(10)]
ring = own + [(i, (i + 1) % 10) for i in range(10)]
demand = [140, 60, 95, 160, 30, 110, 85, 150, 70, 120]
print("demand together:", sum(demand))
print("own plant only:", best_plan(demand, own)[0])
value, plan = best_plan(demand, ring)
print("with the ring: ", value)
print("product 3 is built in", {plant: round(float(x), 1) for (product, plant), x in plan.items() if product == 3 and x > 0})`, done: 'Ten more links, and in this future not one car is lost to a plant without work.' },
    { files: 1, task: '20,000 futures with a linear model each would take many minutes. R5 knows a faster way: the largest flow equals the smallest cut. Write it for one future, and compare with the fast function of plants.py.', start: IMP + R`from plants import *

def by_cuts(d, links, capacity=100):
    """try all 1,024 groups of products"""
    best = 1e9
    for code in range(2 ** N):
        group = {i for i in range(N) if code >> i & 1}
        plants_of_group = {plant for product, plant in links if product in group}
        outside = sum(d[i] for i in range(N) if i not in group)
        best = min(best,                     )
    return best

rng = np.random.default_rng(0)
D = demand(5, rng)
for d in D:
    print(f"slow {by_cuts(d, CHAIN):7.2f}   fast {sales(d[None, :],       )[0]:7.2f}   demand {d.sum():7.2f}")`, check: R`
assert all(abs(by_cuts(d, CHAIN) - sales(d[None, :], CHAIN)[0]) < 1e-6 for d in D), "Products outside of the group: at most their demand. Products in the group: at most the capacity of all plants that they can use"`, hint: '<code>outside + capacity * len(plants_of_group)</code> and <code>CHAIN</code>', answer: IMP + R`from plants import *

def by_cuts(d, links, capacity=100):
    """try all 1,024 groups of products"""
    best = 1e9
    for code in range(2 ** N):
        group = {i for i in range(N) if code >> i & 1}
        plants_of_group = {plant for product, plant in links if product in group}
        outside = sum(d[i] for i in range(N) if i not in group)
        best = min(best, outside + capacity * len(plants_of_group))
    return best

rng = np.random.default_rng(0)
D = demand(5, rng)
for d in D:
    print(f"slow {by_cuts(d, CHAIN):7.2f}   fast {sales(d[None, :], CHAIN)[0]:7.2f}   demand {d.sum():7.2f}")`, done: 'Each group gives an upper limit for the sales. The smallest limit can really be reached. Now 20,000 futures take a moment.' },
    { files: 1, wait: 60, task: 'The main result: Table 2 of the paper. 20,000 futures for four designs.', start: IMP + R`from plants import *

paper = {"own plant only": 853, "20 links, 5 pairs": 896, "20 links, 1 chain": 950, "all 100 links": 954}
designs = {"own plant only": OWN, "20 links, 5 pairs":       , "20 links, 1 chain": CHAIN, "all 100 links": FULL}

D = demand(20_000, np.random.default_rng(1))
mine = {}
for name, links in designs.items():
    s = sales(D, links)
    mine[name] = s.mean()
    print(f"{name:19s} paper {paper[name]}, mine {s.mean():6.1f} ± {1.96 *             :.1f}, difference {mine[name] - paper[name]:+.1f}")

def share(t):
    """which part of the benefit of full flexibility does the chain bring?"""
    return                     
print(f"share of the benefit: paper {share(paper):.1%}, mine {share(mine):.1%}")`, check: R`
assert abs(share(mine) - .96) < .01 and all(abs(mine[k] - paper[k]) < 6 for k in paper), "The standard error is s / root n. The share: what the chain wins, divided by what full flexibility wins"`, hint: '<code>PAIRS</code>, <code>s.std() / np.sqrt(len(s))</code>, and the two differences to "own plant only"', answer: IMP + R`from plants import *

paper = {"own plant only": 853, "20 links, 5 pairs": 896, "20 links, 1 chain": 950, "all 100 links": 954}
designs = {"own plant only": OWN, "20 links, 5 pairs": PAIRS, "20 links, 1 chain": CHAIN, "all 100 links": FULL}

D = demand(20_000, np.random.default_rng(1))
mine = {}
for name, links in designs.items():
    s = sales(D, links)
    mine[name] = s.mean()
    print(f"{name:19s} paper {paper[name]}, mine {s.mean():6.1f} ± {1.96 * s.std() / np.sqrt(len(s)):.1f}, difference {mine[name] - paper[name]:+.1f}")

def share(t):
    """which part of the benefit of full flexibility does the chain bring?"""
    return (t["20 links, 1 chain"] - t["own plant only"]) / (t["all 100 links"] - t["own plant only"])
print(f"share of the benefit: paper {share(paper):.1%}, mine {share(mine):.1%}")`, done: '20 links in one chain bring 96% of the benefit of 100 links. The central claim of the paper holds.' },
    { files: 1, wait: 60, task: 'The paper says: "truncated Normal, between 20 and 180". This can be read in two ways. Test both, against all five numbers of the paper.', start: IMP + R`from plants import *

paper = {"own": 853, "pairs": 896, "chain, last link missing": 929, "chain": 950, "all": 954}
designs = {"own": OWN, "pairs": PAIRS, "chain, last link missing":       , "chain": CHAIN, "all": FULL}

far = {}
for how in ("again", "edge"):
    D = demand(20_000, np.random.default_rng(2), how=      )
    mine = {k: sales(D, v).mean() for k, v in designs.items()}
    far[how] = max(abs(mine[k] - paper[k]) for k in paper)
    print(f"{how:5s} standard deviation of the demand {D.std():.1f}:", {k: round(float(v), 1) for k, v in mine.items()}, f"largest difference {far[how]:.1f}")`, check: R`
assert far["again"] < 5 < far["edge"], "The open chain is the ring without its last link. The word for the reading goes into how"`, hint: '<code>CHAIN[:-1]</code> and <code>how</code>', answer: IMP + R`from plants import *

paper = {"own": 853, "pairs": 896, "chain, last link missing": 929, "chain": 950, "all": 954}
designs = {"own": OWN, "pairs": PAIRS, "chain, last link missing": CHAIN[:-1], "chain": CHAIN, "all": FULL}

far = {}
for how in ("again", "edge"):
    D = demand(20_000, np.random.default_rng(2), how=how)
    mine = {k: sales(D, v).mean() for k, v in designs.items()}
    far[how] = max(abs(mine[k] - paper[k]) for k in paper)
    print(f"{how:5s} standard deviation of the demand {D.std():.1f}:", {k: round(float(v), 1) for k, v in mine.items()}, f"largest difference {far[how]:.1f}")`, done: '"Draw again" fits, "put on the edge" does not. One sentence in the paper would have saved us this test. Write such sentences in yours.' },
    { files: 1, wait: 60, task: 'Why do our numbers differ by 2 or 3? How many futures did the authors use? They only write "a sufficient number". Be a detective: for which n is their number a normal piece of luck?', start: IMP + R`from plants import *

D = demand(40_000, np.random.default_rng(3))
own, chain = sales(D, OWN), sales(D, CHAIN)
s = own.std()
print(f"one future: {own.mean():.1f} on average, standard deviation {s:.1f}")
for n in (100, 1000, 2500, 10_000, 40_000):
    error =        
    print(f"n = {n:6,}: standard error {error:4.2f}, the paper is {(853 - own.mean()) / error:5.1f} standard errors away")

gap = chain - own                                                   # the same futures for both designs
apart = np.sqrt(own.var() + chain.var())
print(f"standard deviation of the difference: same futures {      :.1f}, different futures {apart:.1f}")
print(f"for the same precision you need {(apart / gap.std()) ** 2:.1f} times as many different futures")`, check: R`
assert abs(gap.std() - 36) < 1.5 and abs(s - 63.5) < 2, "Standard error: s / root n. The difference is calculated in each future, then its standard deviation"`, hint: '<code>s / np.sqrt(n)</code> and <code>gap.std()</code>', answer: IMP + R`from plants import *

D = demand(40_000, np.random.default_rng(3))
own, chain = sales(D, OWN), sales(D, CHAIN)
s = own.std()
print(f"one future: {own.mean():.1f} on average, standard deviation {s:.1f}")
for n in (100, 1000, 2500, 10_000, 40_000):
    error = s / np.sqrt(n)
    print(f"n = {n:6,}: standard error {error:4.2f}, the paper is {(853 - own.mean()) / error:5.1f} standard errors away")

gap = chain - own                                                   # the same futures for both designs
apart = np.sqrt(own.var() + chain.var())
print(f"standard deviation of the difference: same futures {gap.std():.1f}, different futures {apart:.1f}")
print(f"for the same precision you need {(apart / gap.std()) ** 2:.1f} times as many different futures")`, done: 'With about 1,000 futures, a difference of 2.5 is normal. With 10,000 it would be strange. In 1991, computers were slow. We do not know n, but this story fits.' },
    { files: 1, wait: 60, task: 'Build the ring link by link: product 0 to plant 1, product 1 to plant 2, … Which of the ten links is worth most?', start: IMP + R`from plants import *

D = demand(20_000, np.random.default_rng(4))
steps = [sales(D,        ).mean() for k in range(11)]       # with 0, 1, …, 10 additional links
gains = np.diff(steps)
for k, g in enumerate(gains, start=1):
    print(f"link {k:2d}: +{g:4.1f}  {'#' * int(g * 2)}")
full = sales(D, FULL).mean()
print(f"after 9 links: {(steps[9] - steps[0]) / (full - steps[0]):.0%} of the benefit, after 10: {                    :.0%}")
print(f"the other 80 links together: +{full - steps[10]:.1f}")`, check: R`
assert gains[9] > 2 * gains[8] and len(gains) == 10, "The first k additional links: the list up to 10 + k. The share as before"`, hint: '<code>CHAIN[:10 + k]</code>, and in the last blank the same share with <code>steps[10]</code>', answer: IMP + R`from plants import *

D = demand(20_000, np.random.default_rng(4))
steps = [sales(D, CHAIN[:10 + k]).mean() for k in range(11)]       # with 0, 1, …, 10 additional links
gains = np.diff(steps)
for k, g in enumerate(gains, start=1):
    print(f"link {k:2d}: +{g:4.1f}  {'#' * int(g * 2)}")
full = sales(D, FULL).mean()
print(f"after 9 links: {(steps[9] - steps[0]) / (full - steps[0]):.0%} of the benefit, after 10: {(steps[10] - steps[0]) / (full - steps[0]):.0%}")
print(f"the other 80 links together: +{full - steps[10]:.1f}")`, done: 'The last link closes the ring, and it is worth more than twice as much as every other one. Whoever stops at nine has missed the best one.' },
    { files: 1, wait: 60, task: 'First example of a changed assumption. In the paper, the ten demands are independent. What if they rise and fall together? Write your prediction first, then run.', start: IMP + R`from plants import *

prediction = "With more correlation, flexibility brings ..."        # finish the sentence before you press Run

table_ = {}
for rho in (0, 0.2, 0.4, 0.6, 0.8):
    D = demand(20_000, np.random.default_rng(5), rho=      )
    own, chain, full = (sales(D, l).mean() for l in (OWN, CHAIN, FULL))
    table_[rho] = own, chain, full
    print(f"correlation {rho:.1f}: own {own:.0f}, chain {chain:.0f}, all {full:.0f}, benefit of the chain {      :5.1f}, share {(chain - own) / (full - own):.0%}")
print(prediction)`, check: R`
assert table_[.8][1] - table_[.8][0] < 25 and table_[0][1] - table_[0][0] > 90, "Pass rho on to the function. The benefit of the chain is its sales minus the sales with own plants"`, hint: '<code>rho</code> and <code>chain - own</code>', answer: IMP + R`from plants import *

prediction = "With more correlation, flexibility brings ..."        # finish the sentence before you press Run

table_ = {}
for rho in (0, 0.2, 0.4, 0.6, 0.8):
    D = demand(20_000, np.random.default_rng(5), rho=rho)
    own, chain, full = (sales(D, l).mean() for l in (OWN, CHAIN, FULL))
    table_[rho] = own, chain, full
    print(f"correlation {rho:.1f}: own {own:.0f}, chain {chain:.0f}, all {full:.0f}, benefit of the chain {chain - own:5.1f}, share {(chain - own) / (full - own):.0%}")
print(prediction)`, done: 'The benefit falls from 96 to 18 pieces. But the chain catches an even larger share of what is still possible. Two sentences, and both belong into the report.' },
    { files: 1, wait: 60, task: 'Second example. For the two small plants, the paper says: the benefit stays about the same if the capacity is up to 25% larger or smaller. Is this also true for the ten plants?', start: IMP + R`from itertools import product
from plants import *

def small(capacity):
    """benefit of flexibility in the example with two plants"""
    own = np.mean([min(a, capacity) + min(b, capacity) for a, b in product([50, 100, 150], repeat=2)])
    both = np.mean([min(a + b, 2 * capacity) for a, b in product([50, 100, 150], repeat=2)])
    return       

D = demand(20_000, np.random.default_rng(6))
large = {}
for capacity in (75, 90, 100, 110, 125):
    large[capacity] = (                    ).mean()
    print(f"capacity {capacity}: two plants +{small(capacity):4.1f}, ten plants +{large[capacity]:5.1f}")`, check: R`
assert abs(small(75) - small(100)) < 1e-9 and large[125] < .6 * large[100], "Benefit: flexible minus own plants. For ten plants, give the capacity to both designs"`, hint: '<code>both - own</code> and <code>sales(D, CHAIN, capacity) - sales(D, OWN, capacity)</code>', answer: IMP + R`from itertools import product
from plants import *

def small(capacity):
    """benefit of flexibility in the example with two plants"""
    own = np.mean([min(a, capacity) + min(b, capacity) for a, b in product([50, 100, 150], repeat=2)])
    both = np.mean([min(a + b, 2 * capacity) for a, b in product([50, 100, 150], repeat=2)])
    return both - own

D = demand(20_000, np.random.default_rng(6))
large = {}
for capacity in (75, 90, 100, 110, 125):
    large[capacity] = (sales(D, CHAIN, capacity) - sales(D, OWN, capacity)).mean()
    print(f"capacity {capacity}: two plants +{small(capacity):4.1f}, ten plants +{large[capacity]:5.1f}")`, done: 'For two plants with three possible demands it is exactly true. For ten plants with a normal demand, half of the benefit is gone. A true sentence about a small example is not a law.' },
    { files: 1, wait: 60, task: 'Your own question. This is a template: one plant is closed for a year. Change the question, the designs or the assumption, but keep the four parts: prediction, runs with several seeds, table, one sentence.', start: IMP + R`from plants import *

question = "One plant is closed for a whole year. How much does each design lose?"
prediction = "The ring loses less than own plants, because ..."      # finish it before you press Run

designs = {"own": OWN, "pairs": PAIRS, "ring": CHAIN, "all": FULL}
closed = np.full(N, 100.0)
closed[0] = 0

result = {}
for name, links in designs.items():
    runs = []
    for seed in range(5):                                              # five independent repetitions
        D = demand(5000, np.random.default_rng(seed))
        runs.append((sales(D, links) -            ).mean())
    result[name] = np.mean(runs), np.std(runs, ddof=1) / np.sqrt(5)
    print(f"{name:6s} loses {result[name][0]:5.1f} ± {2.78 *        :.1f}")
print(question, "|", prediction)`, check: R`
assert len(result) >= 3 and all(np.isfinite(v[0]) for v in result.values()), "Compare the same design with and without the closed plant. The interval uses the standard error"`, hint: '<code>sales(D, links, closed)</code> and <code>result[name][1]</code>', answer: IMP + R`from plants import *

question = "One plant is closed for a whole year. How much does each design lose?"
prediction = "The ring loses less than own plants, because ..."      # finish it before you press Run

designs = {"own": OWN, "pairs": PAIRS, "ring": CHAIN, "all": FULL}
closed = np.full(N, 100.0)
closed[0] = 0

result = {}
for name, links in designs.items():
    runs = []
    for seed in range(5):                                              # five independent repetitions
        D = demand(5000, np.random.default_rng(seed))
        runs.append((sales(D, links) - sales(D, links, closed)).mean())
    result[name] = np.mean(runs), np.std(runs, ddof=1) / np.sqrt(5)
    print(f"{name:6s} loses {result[name][0]:5.1f} ± {2.78 * result[name][1]:.1f}")
print(question, "|", prediction)`, done: 'Own plants lose 85, the ring 76, all links 67. Now ask your own question, and save the program in your folder.' },
    { files: 1, wait: 60, task: 'The main figure of your report. Points with intervals, the numbers of the paper beside them, and a title that is a sentence.', start: IMP + R`import matplotlib.pyplot as plt
from plants import *

D = demand(20_000, np.random.default_rng(1))
steps = [sales(D, CHAIN[:10 + k]) for k in range(11)]
mean = np.array([s.mean() for s in steps])
error = np.array([1.96 * s.std() / np.sqrt(len(s)) for s in steps])
full = sales(D, FULL).mean()

fig, ax = plt.subplots(figsize=(6.5, 3.9))
ax.axhline(full, color="#5c5c5c", ls="--", lw=1)
ax.text(0, full + 2, "all 100 links", color="#5c5c5c")
ax.errorbar(range(11), mean, yerr=      , color="#0a7550", marker="o", capsize=3, label="Our 20,000 futures (95% interval)")
ax.plot([0, 9, 10], [853, 929, 950], "D", color="#b83a1c", label="Jordan and Graves")
ax.set_xlabel("Additional links, one after the other around the ring")
ax.set_ylabel("Average sales (demand 1,000)")
ax.set_title(                    , loc="left", fontsize=11)
ax.spines[["top", "right"]].set_visible(False)
ax.legend(frameon=False, loc="lower right")
plt.tight_layout()
plt.show()`, check: R`
assert len(ax.get_title(loc="left")) > 20 and len(ax.containers) == 1, "The error bars need the half width of the interval. And write a title that says what the reader should see"`, hint: '<code>error</code>, and a sentence in quotation marks', answer: IMP + R`import matplotlib.pyplot as plt
from plants import *

D = demand(20_000, np.random.default_rng(1))
steps = [sales(D, CHAIN[:10 + k]) for k in range(11)]
mean = np.array([s.mean() for s in steps])
error = np.array([1.96 * s.std() / np.sqrt(len(s)) for s in steps])
full = sales(D, FULL).mean()

fig, ax = plt.subplots(figsize=(6.5, 3.9))
ax.axhline(full, color="#5c5c5c", ls="--", lw=1)
ax.text(0, full + 2, "all 100 links", color="#5c5c5c")
ax.errorbar(range(11), mean, yerr=error, color="#0a7550", marker="o", capsize=3, label="Our 20,000 futures (95% interval)")
ax.plot([0, 9, 10], [853, 929, 950], "D", color="#b83a1c", label="Jordan and Graves")
ax.set_xlabel("Additional links, one after the other around the ring")
ax.set_ylabel("Average sales (demand 1,000)")
ax.set_title("The link that closes the ring is worth more than any other", loc="left", fontsize=11)
ax.spines[["top", "right"]].set_visible(False)
ax.legend(frameon=False, loc="lower right")
plt.tight_layout()
plt.show()`, done: 'The reader sees both studies in one picture, and how sure you are.' },
    { files: 1, wait: 90, task: 'The last program of the course: <code>reproduce.py</code>. One click, all numbers of your report, and an honest verdict for each claim.', start: IMP + R`from plants import *

FUTURES, SEED = 20_000, 1991
D = demand(FUTURES, np.random.default_rng(SEED))
own, pairs, open_, ring, full = (sales(D, l).mean() for l in (OWN, PAIRS, CHAIN[:-1], CHAIN, FULL))

claims = [
    ("own plants sell about 853", abs(own - 853) < 5),
    ("one chain sells about 950", abs(ring - 950) < 5),
    ("one chain brings over 95% of the benefit",                  ),
    ("one long chain is better than five short ones",       ),
    ("the benefit falls if demands move together", None),
]
D2 = demand(FUTURES, np.random.default_rng(SEED), rho=0.6)
claims[4] = (claims[4][0], sales(D2, CHAIN).mean() - sales(D2, OWN).mean() < ring - own)

print("numpy", np.__version__, "| seed", SEED, "|", FUTURES, "futures")
for text, holds in claims:
    print("confirmed    " if holds else "NOT confirmed", text)`, check: R`
assert len(claims) == 5 and all(h for _, h in claims), "The share of the benefit must be above 0.95. The ring is compared with the five pairs"`, hint: '<code>(ring - own) / (full - own) &gt; 0.95</code> and <code>ring &gt; pairs</code>', answer: IMP + R`from plants import *

FUTURES, SEED = 20_000, 1991
D = demand(FUTURES, np.random.default_rng(SEED))
own, pairs, open_, ring, full = (sales(D, l).mean() for l in (OWN, PAIRS, CHAIN[:-1], CHAIN, FULL))

claims = [
    ("own plants sell about 853", abs(own - 853) < 5),
    ("one chain sells about 950", abs(ring - 950) < 5),
    ("one chain brings over 95% of the benefit", (ring - own) / (full - own) > 0.95),
    ("one long chain is better than five short ones", ring > pairs),
    ("the benefit falls if demands move together", None),
]
D2 = demand(FUTURES, np.random.default_rng(SEED), rho=0.6)
claims[4] = (claims[4][0], sales(D2, CHAIN).mean() - sales(D2, OWN).mean() < ring - own)

print("numpy", np.__version__, "| seed", SEED, "|", FUTURES, "futures")
for text, holds in claims:
    print("confirmed    " if holds else "NOT confirmed", text)`, done: 'Anybody in the world can press this button and check you. This is the difference between an opinion and a result.' }],
  handoff: ['home', 'You have finished the course: 67 lessons and eight projects. Thank you for your patience, your pencil and your doubts. Go and find a question.'],
  figs: {
    two(b) { figure(b, 'Two products, two plants', 'Choose the demands. Each plant can build 100.'); let a = 150, c = 50, f = 0; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 230, w => { const L = [a, c], x1 = 8, x2 = w - 8, bw = w < 480 ? 92 : 130, own = L.map(d => Math.min(d, 100)), spare = own.map(v => 100 - v), miss = L.map((d, i) => d - own[i]), help = f ? [Math.min(miss[0], spare[1]), Math.min(miss[1], spare[0])] : [0, 0], Y = [48, 158]; const line = (i, j, v) => v ? `<path d="M${x1 + bw} ${Y[i]}L${x2 - bw} ${Y[j]}" stroke="var(--${i === j ? 'teal' : 'hot'})" stroke-width="${3 + v / 9}" opacity=".8"/><text x="${(i === j ? .5 : .28) * (x2 - x1 - 2 * bw) + x1 + bw}" y="${(i === j ? Y[i] : Y[i] + (Y[j] - Y[i]) * .28) - 12}" text-anchor="middle" font-weight="700">${v}</text>` : (i === j || f) ? `<path d="M${x1 + bw} ${Y[i]}L${x2 - bw} ${Y[j]}" stroke="var(--line)" stroke-width="2"/>` : ''; return [0, 1].map(i => [0, 1].map(j => line(i, j, i === j ? own[i] : help[i])).join('')).join('') + L.map((d, i) => `<rect x="${x1}" y="${Y[i] - 30}" width="${bw}" height="60" rx="8" fill="var(--navy)"/><text x="${x1 + bw / 2}" y="${Y[i] - 5}" text-anchor="middle" style="fill:var(--bg)" font-weight="650">Product ${i + 1}</text><text x="${x1 + bw / 2}" y="${Y[i] + 15}" text-anchor="middle" style="fill:var(--bg)">wants ${d}</text><rect x="${x2 - bw}" y="${Y[i] - 30}" width="${bw}" height="60" rx="8" fill="var(--ink)"/><text x="${x2 - bw / 2}" y="${Y[i] - 5}" text-anchor="middle" style="fill:var(--bg)" font-weight="650">Plant ${i + 1}</text><text x="${x2 - bw / 2}" y="${Y[i] + 15}" text-anchor="middle" style="fill:var(--bg)">builds ${own[i] + help[1 - i]}</text>`).join(''); }, 'Two products on the left, two plants on the right', true), go = () => { draw(); const s0 = Math.min(a, 100) + Math.min(c, 100), s1 = Math.min(a + c, 200), s = f ? s1 : s0; say.innerHTML = `Sales <b>${s}</b>, lost ${a + c - s}. ${s1 > s0 ? `${f ? 'Without' : 'With'} flexibility it would be ${f ? s0 : s1}.` : 'In this future, flexibility changes nothing.'} Average over all nine futures: ${f ? '177.8' : '166.7'}.`; }; b.append(legend([['Own product', 'var(--teal)'], ['Help for the other product', 'var(--hot)']]), say); const D = k => [[50, `Product ${k}: 50`], [100, '100'], [150, '150']]; controls(b, seg('Demand 1', D(1), 150, v => { a = +v; go(); }), seg('Demand 2', D(2), 50, v => { c = +v; go(); }), seg('Plants', [[0, 'One product each'], [1, 'Flexible']], 0, v => { f = +v; go(); })); go(); },
    design(b) { figure(b, 'Ten products, ten plants', 'One future. Line width: pieces. Red numbers: demand that nobody can build.'); let k = 'ring', s = 3; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 400, w => { const d = future(s), { x, left, free } = flow(d, DESIGN[k][1]), xl = w < 480 ? 62 : 92, xr = w - xl, Y = i => 22 + i * 38; return DESIGN[k][1].map(([p, q]) => { const v = x[p + '-' + q]; return `<path d="M${xl} ${Y(p)}L${xr} ${Y(q)}" stroke="var(--${v > .5 ? (p === q ? 'teal' : 'hot') : 'line'})" stroke-width="${v > .5 ? 1.5 + v / 14 : k === 'all' ? .5 : 1.2}" opacity="${v > .5 ? .8 : .7}"/>`; }).join('') + d.map((v, i) => `<circle cx="${xl}" cy="${Y(i)}" r="13" fill="var(--navy)"/><text x="${xl}" y="${Y(i) + 5}" text-anchor="middle" style="fill:var(--bg)" font-weight="700">${i + 1}</text><text x="${xl - 19}" y="${Y(i) + 5}" text-anchor="end">${v}${left[i] > .5 ? ` <tspan style="fill:var(--hot)" font-weight="700">−${fmt(left[i], 0)}</tspan>` : ''}</text><rect x="${xr - 13}" y="${Y(i) - 13}" width="26" height="26" rx="5" fill="var(--ink)"/><text x="${xr}" y="${Y(i) + 5}" text-anchor="middle" style="fill:var(--bg)" font-weight="700">${i + 1}</text><text x="${xr + 19}" y="${Y(i) + 5}">${fmt(100 - free[i], 0)}</text>`).join(''); }, 'Products and plants connected by lines', true), go = () => { draw(); const d = future(s), S = Object.values(DESIGN).map(([n, L]) => flow(d, L).sold), me = flow(d, DESIGN[k][1]).sold; say.innerHTML = `${DESIGN[k][0]}: sales <b>${fmt(me, 0)}</b> of a demand of ${fmt(sum(d), 0)}. In the same future: own ${fmt(S[0], 0)}, pairs ${fmt(S[1], 0)}, ring ${fmt(S[3], 0)}, all links ${fmt(S[4], 0)}.`; }, bt = el('<button type="button" class="go">Another future</button>'); bt.onclick = () => { s++; go(); }; b.append(legend([['Own plant', 'var(--teal)'], ['Other plant', 'var(--hot)']]), say); controls(b, seg('Design', Object.entries(DESIGN).map(([q, v]) => [q, { own: 'Own', pairs: 'Pairs', open: 'Open ring', ring: 'Ring', all: 'All' }[q]]), 'ring', v => { k = v; go(); }), bt); go(); },
    gap(b) { figure(b, 'Two readings of one sentence', 'Our average minus the number of the paper, in pieces. Averages of 200,000 futures.'); let k = 0; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 250, w => { const lx = w < 480 ? 116 : 170, X = v => lx + (v + 10) / 15 * (w - lx - 34); return `<path d="M${X(0)} 4V214" stroke="var(--ink)" stroke-width="1.5"/>` + [-10, -5, 0, 5].map(v => `<text x="${X(v)}" y="236" text-anchor="middle">${v > 0 ? '+' : ''}${fmt(v)}</text>`).join('') + T2.map(([n, p, a, e], i) => { const v = (k ? e : a) - p, y = 12 + i * 42; return `<text x="0" y="${y + 16}">${w < 480 ? n.replace('Ring, last link missing', 'Open ring') : n}</text><rect x="${Math.min(X(0), X(v))}" y="${y}" width="${Math.max(2, Math.abs(X(v) - X(0)))}" height="24" fill="var(--${Math.abs(v) > 5 ? 'hot' : 'teal'})"/><text x="${v < 0 ? X(v) - 5 : X(v) + 5}" y="${y + 17}" text-anchor="${v < 0 ? 'end' : 'start'}" font-weight="700">${v > 0 ? '+' : ''}${fmt(v, 1)}</text>`; }).join(''); }, 'Five bars to the left and right of zero', true), go = () => { draw(); say.innerHTML = k ? '195 becomes 180. All five numbers are too low, three of them by more than 5. <b>It does not fit.</b>' : '195 is thrown away, and a new number is drawn. All five numbers are less than 4 away. <b>This is probably what the authors did.</b>'; }; b.append(say); controls(b, seg('If a demand is outside of 20 to 180', [[0, 'Draw again'], [1, 'Put it on the edge']], 0, v => { k = +v; go(); })); go(); },
    steps(b) { figure(b, 'What does each link bring?', 'Additional average sales of each new link around the ring. The last bar: the other 80 links together.'); let k = 9; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 260, w => { const F = frame(w, 260, [0, 11, [], 'link'], [0, 28, [0, 5, 10, 15, 20, 25], 'pieces'], 32), g = F.X(1) - F.X(0); return F.grid + GAIN.map((v, i) => `<rect x="${F.X(i) + g * .14}" y="${F.Y(v)}" width="${g * .72}" height="${F.Y(0) - F.Y(v)}" fill="var(--${i === 10 ? 'soft' : i === 9 ? 'hot' : 'teal'})" opacity="${i <= k ? 1 : .28}"/><text x="${F.X(i + .5)}" y="${F.Y(0) + 17}" text-anchor="middle">${i === 10 ? '+80' : i + 1}</text>`).join(''); }, 'Eleven bars, the tenth is by far the highest', true), go = () => { draw(); const t = sum(GAIN), s = sum(GAIN.slice(0, k + 1)); say.innerHTML = k === 10 ? `All 100 links: 955.7. The last 80 links brought ${fmt(GAIN[10], 1)} together.` : `After ${k + 1} link${k ? 's' : ''}: sales ${fmt(855.5 + s, 0)}, <b>${pc(s / t)}</b> of the benefit. Link ${k + 1} brought ${fmt(GAIN[k], 1)}.${k === 8 ? ' Most managers would stop here.' : k === 9 ? ' <b>It closes the ring.</b>' : ''}`; }; b.append(say); controls(b, range('Links', { min: 0, max: 10, value: 9, show: v => v === 10 ? 'all' : v + 1 }, v => { k = v; go(); })); go(); },
    what(b) { figure(b, 'Change one assumption', 'Average sales of the three designs. Everything else stays as in the paper.'); let k = 'rho'; const say = el('<p class="say" role="status"></p>'), draw = plot(b, 290, w => { const [n, L, sh] = WHAT[k], lo = k === 'cap' ? 600 : 800, F = frame(w, 290, [-.3, L.length - .7, [], n.toLowerCase()], [lo, 1000, k === 'cap' ? [600, 700, 800, 900, 1000] : [800, 850, 900, 950, 1000], 'average sales'], 44), P = (j, c, u, d) => `<path d="M${L.map((r, i) => `${F.X(i)} ${F.Y(r[j])}`).join('L')}" fill="none" stroke="var(--${c})" stroke-width="${u}"${d ? ' stroke-dasharray="6 5"' : ''}/>` + (d ? '' : L.map((r, i) => `<circle cx="${F.X(i)}" cy="${F.Y(r[j])}" r="5" fill="var(--${c})"/>`).join('')); return F.grid + P(1, 'hot', 3) + P(2, 'teal', 3) + P(3, 'ink', 1.6, 1) + L.map((r, i) => `<text x="${F.X(i)}" y="${F.Y(lo) + 17}" text-anchor="middle">${sh(r[0])}</text>`).join(''); }, 'Three lines', true), go = () => { draw(); say.innerHTML = { rho: 'The more the demands move together, the nearer the lines: <b>from 96 to 18 pieces of benefit</b>.', cap: 'The benefit is largest if the capacity is equal to the mean demand. With much smaller or much larger plants, more than half of it is gone.', sd: 'Almost certain demands need no flexibility. With very uncertain ones, the ring loses a little against all links: 91% of the benefit at 60.' }[k]; }; b.append(legend([['Own plant only', 'var(--hot)'], ['One ring', 'var(--teal)'], ['All 100 links', 'var(--ink)']]), say); controls(b, seg('What changes?', [['rho', 'Correlation'], ['cap', 'Capacity'], ['sd', 'Spread']], 'rho', v => { k = v; go(); })); go(); },
    talk(b) { figure(b, 'Five sentences', 'The second referee writes. What do you answer?'); let i = 0; const host = el('<div class="talk"></div>'), T5 = [
      ['This paper is from 1995 and has been cited again and again. Why repeat it?', [['Because we found no public program, and because two details are missing in the text. We show that they do not change the result, and we publish a program that everybody can use.', 1, 'You say what is new: a check, two closed gaps, and a tool.'], ['To learn it.', 0, 'A good reason for you. The referee asks what the reader gets.'], ['Because famous papers are often wrong.', 0, 'This one is not, and now you sound like somebody who hoped for it.']]],
      ['Your numbers are not the same as those in the paper. So the replication has failed.', [['All averages differ by less than 0.5%. With 1,000 futures, a difference of this size is normal. We had fixed 1% as our limit before we began.', 1, 'Size, reason, and a limit that was there first.'], ['The authors probably made a mistake.', 0, 'You have no evidence for this.'], ['They are almost the same.', 0, '"Almost" is not a number.']]],
      ['Real plants are not equal, and real links cost money. The model is useless.', [['It is simple on purpose. We say in part 2 what is missing, and in part 5 for which decisions this matters. Unequal plants would be the next study.', 1, 'You accept the limit, and show that you know what follows from it.'], ['All models are wrong.', 0, 'A famous sentence, and no answer.'], ['Then we add costs, setups, holidays and strikes.', 0, 'Then nobody knows any more which assumption causes what.']]],
      ['Why 20,000 futures? Why not a million?', [['The standard error is 0.45 pieces, and the smallest difference that we discuss is 4. More futures would not change one sentence.', 1, 'Enough is a question of the smallest difference that you want to see.'], ['A million takes too long.', 0, 'It takes one minute more. This is not the reason.'], ['20,000 is a usual number.', 0, 'Says who?']]],
      ['I ran your program, and the last digit is different on my computer.', [['Thank you for testing it. The version of numpy is in requirements.txt now. All statements in the text are rounded so that they do not depend on this digit.', 1, 'You are glad that somebody checked, and you repair the cause.'], ['It works on my computer.', 0, 'The most famous last words in our profession.'], ['The last digit is not important.', 0, 'True. But he took the time to test it, and deserves a repair.']]]];
      const ORDER = [[1, 0, 2], [0, 2, 1], [2, 1, 0], [1, 2, 0], [0, 1, 2]];
      const show = () => { const [q, A] = T5[i], o = ORDER[i]; host.innerHTML = `<p class="soft">${i + 1} of 5</p><blockquote>“${q}”</blockquote><div class="opts">${o.map(k => `<button type="button" data-k="${k}">${A[k][0]}</button>`).join('')}</div><p class="say" role="status"></p>`; const say = $('.say', host); host.onclick = e => { const x = e.target.closest('[data-k]'); if (x) { const [, ok, why] = A[x.dataset.k]; $$('[data-k]', host).forEach(y => y.classList.toggle('hit', y === x && !!ok)); say.innerHTML = `${ok ? tick(true) + '<b>Good.</b>' : '<b class="warn">Hm.</b>'} ${why}`; if (ok && !$('.go', host)) host.append(el(`<div class="row"><button type="button" class="go">${i < 4 ? 'Next sentence' : 'Start again'}</button></div>`)); } else if (e.target.closest('.go')) { i = (i + 1) % 5; show(); $('.opts button', host).focus({ preventScroll: true }); } }; }; b.append(host); show(); },
    paper(b) { paperBox(b, 'p7', 2500, 'Title. Abstract. 1. Introduction …'); },
    rubric(b) { rubricBox(b, 'p7', ['The abstract has at most 150 words, two numbers of the replication and one of my own result.', 'A stranger could write the program from part 2 alone. Every number that is needed is there.', 'My table stands beside the table of the paper, with intervals, and each difference is explained.', 'Both readings of "truncated" are tested, and the text says that the conclusion is the same.', 'The limits for "confirmed" were written down before the simulation.', 'My own question changes one assumption, and the prediction is in the text, also if it was wrong.', 'Every number of my own study has an interval and comes from several seeds.', 'The discussion says what a company should do differently, and names at least three things that the model does not contain.', 'Each figure works alone: names on the axes, a caption, and it can be read without colors.', 'All sources are in the list, and I have read what I cite. It is clear which parts come from the course and where an AI assistant has helped.', 'The folder is public, and a friend has pressed the button on another computer.', 'I can explain every sentence without looking at the paper.']); } } }; }
