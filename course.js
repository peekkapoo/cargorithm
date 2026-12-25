/* The whole course: 67 lessons in learning order. code|title|what it covers|lessons needed first */
const STAGES = [
  ['Warm-up', 'What is a supply chain, and how do you measure one?', 'A decision for the store', 52, `
T1|Algebra and how to read notation|Rearranging, equations, inequalities, sums with Σ|
T2|Functions and their graphs|Lines, parabolas, growth, logarithms, cost curves|T1
S1|The supply chain in one view|Flows, strategy, push and pull, MTS to ETO|
D1|Python from zero|Variables, lists, loops, functions|T1
D2|Tables: from Excel to pandas|Filter, group, join, new columns|D1
S2|Measuring a supply chain|Service, turns, days of supply, Little's law|T1 S1`],
  ['Describe and doubt', 'What do the data say, and how sure can you be?', 'Demand profile of 500 products', 72, `
T3|Descriptive statistics|Mean, median, variance, quantiles|T1 D2
T4|Basic probability|Counting, conditional probability, Bayes|T1 D1
S3|Demand management|Hidden demand, segments, promotions, priorities|S1 S2 D2 T3 T4
D3|SQL, part 1|SELECT, NULL, GROUP BY, JOIN, table design, indexes|D2
T5|Random variables|Expected value, variance, sums, correlation|T3 T4
D4|Cleaning and charting|Missing values, outliers, choosing a chart|D2 T3
S4|Why inventory exists and what it costs|Types of stock, ABC, cycle counting, valuation|S2 D2
T6|The distributions you will use|Binomial, Poisson, exponential, normal|T5 T2
R0|First optimization|Two products, two limits, the best mix|T2 D1`],
  ['First decisions', 'How much to forecast, order, and when?', 'Inventory policy for 50 products', 94, `
T7|Derivatives|Limits, rates of change, rules|T2
T8|Finding the best point|Maxima, minima, convex functions|T7
S5|EOQ and lot sizes|The formula, its sensitivity, discounts|T8 S4
S6|Forecasting and forecast error|Baselines, smoothing, bias, MASE|T3 S3 D4
T9|Integrals|Area under a curve, continuous probability|T7 T6
T10|From a sample to a conclusion|Central limit theorem, confidence intervals|T6
S17|Variability and waiting|Utilization, irregular flows, buffers of time, stock and capacity|S2 T6
S7|Reorder point and safety stock|Service levels, uncertain lead times|T6 S5 S6
S8|One order for one period|Underage, overage, critical ratio|T9 T6 S6
T11|Hypothesis tests|p-values, two kinds of error, sample size|T10
S9|The bullwhip effect|Four causes, shared data, coordination|T5 S6 S7
D7|Dashboards and the story behind the numbers|Few numbers, clear charts, one message for a manager|D4 S2`],
  ['Plan the plant', 'What to make, when, and with which capacity?', 'A 12-week production plan', 115, `
T12|Vectors and matrices|Matrix product, dot product, NumPy|T1 D1
T13|Systems of linear equations|Elimination, rank, inverse|T12
S10|Sales and operations planning|Chase, level, matching finance|S2 S6
R1|Building an optimization model|Decisions, objective, constraints|R0 S10 T12
R2|Linear programming|Feasible region, simplex, solvers|R1 T13
S11|Master scheduling|MPS, ATP, rough-cut capacity|S10 S4
S12|MRP and the bill of materials|Net requirements, a BOM as a matrix|S11 S5 T13
S13|Capacity and shop-floor schedules|CRP, bottlenecks, pull and lean|S12
T14|Derivatives in many variables|Gradient, Hessian, Taylor|T8 T12
K1|Linear regression|Least squares seen two ways|T13 T14 T10
K2|Judging a model|Overfitting, time-based validation|K1 S6
D5|SQL, part 2, and pipelines|Window functions, daily data flows|D3 D4
D6|Reproducible work|Git, notebooks, environments|D1 D5
S14|Quality, improvement, technology|SPC, Lean, Six Sigma, ERP, APS|T10 T11`],
  ['The core of operations research', 'Which of a million plans is best?', 'Warehouse network and routes', 102, `
R3|Duality and sensitivity|Shadow prices, the value of one more hour|R2
S15|External supply|Supplier choice, total cost, risk|S4 S7
R4|Integer programming|Fixed costs, yes-or-no choices, branch and bound|R2 S11
S16|Distribution and returns|Network roles, DRP, returns|S12 S7
S20|The economics of transport|Rates, weight and volume, consolidation, choice of mode|S16 S5
S19|Warehousing and material handling|Layout, picking, space, automation|S16 S17 D4
R5|Network problems|Transport, shortest path, minimum-cost flow|R2 S16
R6|Where to put warehouses|Facility location, cost against service|R4 R5
R7|Vehicle routing|TSP, VRP, time windows, heuristics|R4 R5
T15|Constrained optimization|Convex sets, Lagrange, KKT conditions|T14 R3
S18|Stock for many products and places|One budget for many items, pooling, central and local stock|S7 S8 T15
R13|Solving large problems|Relaxation, column generation, decomposition, metaheuristics|R4 R7 T15`],
  ['Machine learning for demand', 'What will happen, for thousands of products?', 'A forecast of 1,000 products, tested against simple rules', 62, `
K3|Classification|Logistic regression, cost of errors, late deliveries|K2 T14
K4|Trees and boosting|Random forests, gradient boosting, explanations|K2
K5|Advanced forecasting|Holt-Winters, ARIMA, slow movers|S6 K2
K6|Forecasting thousands of items|Cross-learning, hierarchies, lessons from M5|K4 K5
T16|Eigenvalues and SVD|Main directions, matrix factors|T13
K7|Clustering and PCA|Grouping products and customers|T16 D4
K8|Causal inference|Did the promotion work?|T11 K1`],
  ['Deciding under uncertainty', 'How do you decide well when the future is unclear?', 'From forecast to decision, tested by simulation', 58, `
R8|Queues|Several servers, networks of queues, how much capacity|T6 S13 S17
R9|Simulation|Monte Carlo, discrete events, digital twins|D1 T10 R8
T17|Markov chains|States, transitions, steady state|T4 T12
R10|Dynamic programming|Many periods, Bellman's equation|T17 S7
R11|Optimization under uncertainty|Stochastic and robust models|R2 S8 T15
R12|From forecast to decision|Quantile regression, predict then optimize|K4 S8 R11`],
  ['Practice and research', 'How do you run a model, and prove it works?', 'Replicate the result of a published paper', 30, `
K9|Models in daily operation|Drift, people in the loop, AI agents|K6 D6 R12`]
].map(([name, q, project, hours, list], i) => ({ i, name, q, project, hours, list: list.trim().split('\n').map(l => { const [code, title, about, pre] = l.split('|'); return { code, title, about, pre: pre ? pre.split(' ') : [], stage: i }; }) }));
const COURSE = STAGES.flatMap(s => s.list), BY = Object.fromEntries(COURSE.map(c => [c.code, c]));
COURSE.forEach((c, i) => { c.pos = i; c.next = COURSE.filter(d => d.pre.includes(c.code)).map(d => d.code); });
const TRACKS = { T: ['Mathematics', '#8fe3e6'], S: ['Supply chain', '#9fd0f5'], D: ['Data', '#35c4d6'], K: ['Data science', '#a9b8ff'], R: ['Operations research', '#ffffff'] };
/* CPIM 9.0 is used as an outline of topics. Module names are those published by ASCM. */
const CPIM = { 1: 'Align the supply chain to support the business strategy', 2: 'Conduct S&OP to support strategy', 3: 'Plan and manage demand', 4: 'Plan and manage internal supply sources', 5: 'Plan and manage external supply sources', 6: 'Plan and manage inventory', 7: 'Plan, manage, and execute detailed schedules', 8: 'Plan and manage distribution', 9: 'Manage quality, continuous improvement, and technology' };
/* Lessons that exist, by code. */
/* Projects by stage. */
const PROJECT = { 0: 'p0', 1: 'p1', 2: 'p2', 3: 'p3', 4: 'p4', 5: 'p5', 6: 'p6', 7: 'p7' };
const READY = { T1: 't1', T2: 't2', S1: 's1', D1: 'd1', D2: 'd2', S2: 's2', T3: 't3', T4: 't4', S3: 's3', D3: 'd3', T5: 't5', D4: 'd4', S4: 's4', T6: 't6', R0: 'r0', T7: 't7', T8: 't8', S5: 's5', S6: 's6', T9: 't9', T10: 't10', T11: 't11', S17: 's17', S7: 's7', S8: 's8', S9: 's9', D7: 'd7', T12: 't12', T13: 't13', S10: 's10', R1: 'r1', R2: 'r2', S11: 's11', S12: 's12', S13: 's13', T14: 't14', K1: 'k1', K2: 'k2', D5: 'd5', D6: 'd6', S14: 's14', R3: 'r3', S15: 's15', R4: 'r4', S16: 's16', S20: 's20', S19: 's19', R5: 'r5', R6: 'r6', R7: 'r7', T15: 't15', S18: 's18', R13: 'r13', K3: 'k3', K4: 'k4', K5: 'k5', K6: 'k6', T16: 't16', K7: 'k7', K8: 'k8', R8: 'r8', R9: 'r9', T17: 't17', R10: 'r10', R11: 'r11', R12: 'r12', K9: 'k9' },
  /* Lessons to study now, in this order. New lessons are added at the end. */
  OPEN = ['t1', 't2', 's1', 'd1', 'd2', 's2', 'p0', 't3', 't4', 's3', 'd3', 't5', 'd4', 's4', 't6', 'r0', 'p1', 't7', 't8', 's5', 's6', 't9', 't10', 's17', 's7', 's8', 't11', 's9', 'd7', 'p2', 't12', 't13', 's10', 'r1', 'r2', 's11', 's12', 's13', 't14', 'k1', 'k2', 'd5', 'd6', 's14', 'p3', 'r3', 's15', 'r4', 's16', 's20', 's19', 'r5', 'r6', 'r7', 't15', 's18', 'r13', 'p4', 'k3', 'k4', 'k5', 'k6', 't16', 'k7', 'k8', 'p5', 'r8', 'r9', 't17', 'r10', 'r11', 'r12', 'p6', 'k9', 'p7'];
/* Data files that a lesson loads before its own file, and the file that brings each data set for Python. */
const FILES = { p7: ['store-p7.js'], k9: ['store-k6.js', 'store-r12.js', 'store-k9.js'], p6: ['store-k6.js', 'store-p6.js'], r12: ['store-k6.js', 'store-r12.js'], r11: ['store-k6.js', 'store-r1.js', 'store-r11.js'], r10: ['store-k6.js', 'store-r10.js'], t17: ['store-t17.js'], r9: ['store-r8.js', 'store-r9.js'], r8: ['store-r8.js'], p5: ['store-k6.js', 'store-p5.js'], k8: ['store-s3.js', 'store-k8.js'], k7: ['store-k7.js'], t16: ['store-k6.js', 'store-t16.js'], k6: ['store-k6.js'], k5: ['store-s10.js', 'store-s3.js', 'store-k5.js'], k4: ['store-k3.js', 'store-k4.js'], k3: ['store-k3.js'], p4: ['store-r5.js', 'store-r6.js', 'store-r1.js', 'store-p4.js'], r13: ['store-r5.js', 'store-r6.js', 'store-r7.js', 'store-r1.js'], s18: ['store-s3.js'], r7: ['store-r7.js', 'store-r1.js'], r6: ['store-r5.js', 'store-r6.js', 'store-r1.js'], r5: ['store-r5.js', 'store-r1.js'], s19: ['store-s19.js'], s20: ['store-s20.js', 'store-r1.js'], s16: ['store-s16.js', 'store-r1.js'], r4: ['store-r1.js'], s15: ['store-s15.js', 'store-r1.js'], r3: ['store-r1.js', 'store-r2.js'], p3: ['store-s3.js', 'store-r1.js', 'store-p3.js'], t3: ['store-t3.js'], t4: ['store-t3.js'], s3: ['store-t3.js', 'store-s3.js'], d4: ['store-d4.js'], t5: ['store-s3.js'], s4: ['store-s3.js'], t6: ['store-s3.js', 'store-t6.js'], p1: ['store-s3.js'], s5: ['store-s3.js'], s6: ['store-s3.js'], t10: ['store-t3.js'], s17: ['store-t3.js'], s7: ['store-s3.js'], s8: ['store-s8.js'], t11: ['store-t3.js'], s9: ['store-s3.js'], d7: ['store-d7.js'], p2: ['store-s3.js', 'store-p2.js'], t12: ['store-s3.js'], t13: ['store-t13.js'], s10: ['store-s10.js'], r1: ['store-t6.js', 'store-r1.js'], r2: ['store-r2.js'], s11: ['store-s3.js', 'store-r1.js'], s12: ['store-s3.js', 'store-r1.js'], s13: ['store-r1.js'], k1: ['store-s3.js'], k2: ['store-s3.js', 'store-t6.js'], d6: ['store-git.js'], s14: ['store-s14.js'] },
  DATA = { 'plants.py': 'store-p7.js', 'ops.py': 'store-k6.js store-r12.js store-k9.js', 'aged.csv': 'store-k9.js', 'changes.csv': 'store-k9.js', 'warehouse.py': 'store-k6.js store-p6.js', 'tenweeks.csv': 'store-p6.js', 'ships.csv': 'store-p6.js', 'decide.py': 'store-k6.js store-r12.js', 'quantiles.csv': 'store-r12.js', 'bridge.csv': 'store-r12.js', 'teams.py': 'store-k6.js store-r1.js store-r11.js', 'policy.py': 'store-k6.js store-r10.js', 'crackers.txt': 'store-t17.js', 'chains.py': 'store-t17.js', 'dock.py': 'store-r9.js', 'grill.csv': 'store-r8.js', 'serving.csv': 'store-r8.js', 'queues.py': 'store-r8.js', 'planned.csv': 'store-k6.js store-p5.js', 'big.csv': 'store-p5.js', 'buyer.py': 'store-k6.js store-p5.js', 'mails.txt': 'store-k8.js', 'orders2008.csv': 'store-k8.js', 'mails.py': 'store-k8.js', 'buyers.csv': 'store-k7.js', 'groups.py': 'store-k7.js', 'rhythm.py': 'store-k6.js store-t16.js', 'shop.csv': 'store-k6.js', 'trips.csv': 'store-k6.js', 'many.py': 'store-k6.js', 'sums.py': 'store-k6.js', 'shipments.csv': 'store-k5.js', 'series.py': 'store-k5.js', 'trees.py': 'store-k3.js store-k4.js', 'departures.csv': 'store-k3.js', 'late.py': 'store-k3.js', 'pallets.csv': 'store-r5.js store-r6.js store-p4.js', 'mynetwork.csv': 'store-p4.js', 'network.py': 'store-r5.js store-r6.js store-p4.js', 'berlin.csv': 'store-r7.js', 'towns.csv': 'store-r7.js', 'clock.csv': 'store-r7.js', 'cities.csv': 'store-r5.js store-r6.js', 'far.csv': 'store-r5.js store-r6.js', 'provinces.csv': 'store-r5.js store-r6.js', 'roads.csv': 'store-r5.js', 'picks.csv': 'store-s19.js', 'hall.py': 'store-s19.js', 'freight.csv': 'store-s20.js', 'returns.csv': 'store-s16.js', 'sold.csv': 'store-s16.js', 'tablets.csv': 'store-s15.js', 'workshop.py': 'store-s3.js store-r1.js store-p3.js', 'bags.csv': 'store-p3.js', 'bagorders.csv': 'store-p3.js', 'materials.csv': 'store-p3.js', 'myplan.csv': 'store-p3.js', 'rings.csv': 'store-s14.js', 'programs.py': 'store-git.js', 'chicago.csv': 'store-t3.js', 'weekly.csv': 'store-s3.js', 'shop_customers.csv': 'store-s3.js', 'juice.csv': 'store-s3.js', 'prices.csv': 'store-s3.js', 'week.csv': 'store-d4.js', 'shopdays.csv': 'store-s8.js', 'weeks.csv': 'store-d7.js', 'arrivals.csv': 'store-t6.js', 'names.csv': 'store-p2.js', 'economy.csv': 'store-t13.js', 'plastics.csv': 'store-s10.js', 'model.py': 'store-r1.js', 'foods.csv': 'store-r2.js' };
