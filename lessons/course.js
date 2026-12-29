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
const TRACKS = { T: ['Mathematics', '#cdb9ff'], S: ['Supply chain', '#a8efcb'], D: ['Data', '#a9d9ff'], K: ['Data science', '#ffbfda'], R: ['Operations research', '#ffe48f'] };
/* CPIM 9.0 is used as an outline of topics. Module names are those published by ASCM. */
const CPIM = { 1: 'Align the supply chain to support the business strategy', 2: 'Conduct S&OP to support strategy', 3: 'Plan and manage demand', 4: 'Plan and manage internal supply sources', 5: 'Plan and manage external supply sources', 6: 'Plan and manage inventory', 7: 'Plan, manage, and execute detailed schedules', 8: 'Plan and manage distribution', 9: 'Manage quality, continuous improvement, and technology' };
/* Lessons that exist, by code. */
/* Projects by stage. */
const PROJECT = { 0: 'p0', 1: 'p1', 2: 'p2', 3: 'p3', 4: 'p4', 5: 'p5', 6: 'p6', 7: 'p7' };
const READY = { T1: 't1', T2: 't2', S1: 's1', D1: 'd1', D2: 'd2', S2: 's2', T3: 't3', T4: 't4', S3: 's3', D3: 'd3', T5: 't5', D4: 'd4', S4: 's4', T6: 't6', R0: 'r0', T7: 't7', T8: 't8', S5: 's5', S6: 's6', T9: 't9', T10: 't10', T11: 't11', S17: 's17', S7: 's7', S8: 's8', S9: 's9', D7: 'd7', T12: 't12', T13: 't13', S10: 's10', R1: 'r1', R2: 'r2', S11: 's11', S12: 's12', S13: 's13', T14: 't14', K1: 'k1', K2: 'k2', D5: 'd5', D6: 'd6', S14: 's14', R3: 'r3', S15: 's15', R4: 'r4', S16: 's16', S20: 's20', S19: 's19', R5: 'r5', R6: 'r6', R7: 'r7', T15: 't15', S18: 's18', R13: 'r13', K3: 'k3', K4: 'k4', K5: 'k5', K6: 'k6', T16: 't16', K7: 'k7', K8: 'k8', R8: 'r8', R9: 'r9', T17: 't17', R10: 'r10', R11: 'r11', R12: 'r12', K9: 'k9' },
  /* Lessons to study now, in this order. New lessons are added at the end. */
  OPEN = ['t1', 't2', 's1', 'd1', 'd2', 's2', 'p0', 't3', 't4', 's3', 'd3', 't5', 'd4', 's4', 't6', 'r0', 'p1', 't7', 't8', 's5', 's6', 't9', 't10', 's17', 's7', 's8', 't11', 's9', 'd7', 'p2', 't12', 't13', 's10', 'r1', 'r2', 's11', 's12', 's13', 't14', 'k1', 'k2', 'd5', 'd6', 's14', 'p3', 'r3', 's15', 'r4', 's16', 's20', 's19', 'r5', 'r6', 'r7', 't15', 's18', 'r13', 'p4', 'k3', 'k4', 'k5', 'k6', 't16', 'k7', 'k8', 'p5', 'r8', 'r9', 't17', 'r10', 'r11', 'r12', 'p6', 'k9', 'p7'];
/* Data files that a lesson loads before its own file, and the file that brings each data set for Python. */
const FILES = { p7: ['data/p7-flexibility.js'], k9: ['data/k6-shop-products.js', 'data/r12-forecasts.js', 'data/k9-model-decay.js'], p6: ['data/k6-shop-products.js', 'data/p6-ships.js'], r12: ['data/k6-shop-products.js', 'data/r12-forecasts.js'], r11: ['data/k6-shop-products.js', 'data/r1-model-layer.js', 'data/r11-packing-teams.js'], r10: ['data/k6-shop-products.js', 'data/r10-order-policy.js'], t17: ['data/t17-crackers.js'], r9: ['data/r8-snack-bar.js', 'data/r9-dock.js'], r8: ['data/r8-snack-bar.js'], p5: ['data/k6-shop-products.js', 'data/p5-buying.js'], k8: ['data/s3-demand.js', 'data/k8-email-experiment.js'], k7: ['data/k7-customers.js'], t16: ['data/k6-shop-products.js', 'data/t16-rhythm.js'], k6: ['data/k6-shop-products.js'], k5: ['data/s10-plastics-sales.js', 'data/s3-demand.js', 'data/k5-m3-series.js'], k4: ['data/k3-flights.js', 'data/k4-trees.js'], k3: ['data/k3-flights.js'], p4: ['data/r5-cities-and-roads.js', 'data/r6-provinces.js', 'data/r1-model-layer.js', 'data/p4-network.js'], r13: ['data/r5-cities-and-roads.js', 'data/r6-provinces.js', 'data/r7-tours.js', 'data/r1-model-layer.js'], s18: ['data/s3-demand.js'], r7: ['data/r7-tours.js', 'data/r1-model-layer.js'], r6: ['data/r5-cities-and-roads.js', 'data/r6-provinces.js', 'data/r1-model-layer.js'], r5: ['data/r5-cities-and-roads.js', 'data/r1-model-layer.js'], s19: ['data/s19-picking.js'], s20: ['data/s20-freight.js', 'data/r1-model-layer.js'], s16: ['data/s16-returns.js', 'data/r1-model-layer.js'], r4: ['data/r1-model-layer.js'], s15: ['data/s15-medicine-orders.js', 'data/r1-model-layer.js'], r3: ['data/r1-model-layer.js', 'data/r2-diet.js'], p3: ['data/s3-demand.js', 'data/r1-model-layer.js', 'data/p3-workshop.js'], t3: ['data/t3-flights.js'], t4: ['data/t3-flights.js'], s3: ['data/t3-flights.js', 'data/s3-demand.js'], d4: ['data/d4-raw-week.js'], t5: ['data/s3-demand.js'], s4: ['data/s3-demand.js'], t6: ['data/s3-demand.js', 'data/t6-arrivals.js'], p1: ['data/s3-demand.js'], s5: ['data/s3-demand.js'], s6: ['data/s3-demand.js'], t10: ['data/t3-flights.js'], s17: ['data/t3-flights.js'], s7: ['data/s3-demand.js'], s8: ['data/s8-daily-orders.js'], t11: ['data/t3-flights.js'], s9: ['data/s3-demand.js'], d7: ['data/d7-export-weeks.js'], p2: ['data/s3-demand.js', 'data/p2-budget.js'], t12: ['data/s3-demand.js'], t13: ['data/t13-input-output.js'], s10: ['data/s10-plastics-sales.js'], r1: ['data/t6-arrivals.js', 'data/r1-model-layer.js'], r2: ['data/r2-diet.js'], s11: ['data/s3-demand.js', 'data/r1-model-layer.js'], s12: ['data/s3-demand.js', 'data/r1-model-layer.js'], s13: ['data/r1-model-layer.js'], k1: ['data/s3-demand.js'], k2: ['data/s3-demand.js', 'data/t6-arrivals.js'], d6: ['data/d6-git.js'], s14: ['data/s14-piston-rings.js'] },
  DATA = { 'plants.py': 'data/p7-flexibility.js', 'ops.py': 'data/k6-shop-products.js data/r12-forecasts.js data/k9-model-decay.js', 'aged.csv': 'data/k9-model-decay.js', 'changes.csv': 'data/k9-model-decay.js', 'warehouse.py': 'data/k6-shop-products.js data/p6-ships.js', 'tenweeks.csv': 'data/p6-ships.js', 'ships.csv': 'data/p6-ships.js', 'decide.py': 'data/k6-shop-products.js data/r12-forecasts.js', 'quantiles.csv': 'data/r12-forecasts.js', 'bridge.csv': 'data/r12-forecasts.js', 'teams.py': 'data/k6-shop-products.js data/r1-model-layer.js data/r11-packing-teams.js', 'policy.py': 'data/k6-shop-products.js data/r10-order-policy.js', 'crackers.txt': 'data/t17-crackers.js', 'chains.py': 'data/t17-crackers.js', 'dock.py': 'data/r9-dock.js', 'grill.csv': 'data/r8-snack-bar.js', 'serving.csv': 'data/r8-snack-bar.js', 'queues.py': 'data/r8-snack-bar.js', 'planned.csv': 'data/k6-shop-products.js data/p5-buying.js', 'big.csv': 'data/p5-buying.js', 'buyer.py': 'data/k6-shop-products.js data/p5-buying.js', 'mails.txt': 'data/k8-email-experiment.js', 'orders2008.csv': 'data/k8-email-experiment.js', 'mails.py': 'data/k8-email-experiment.js', 'buyers.csv': 'data/k7-customers.js', 'groups.py': 'data/k7-customers.js', 'rhythm.py': 'data/k6-shop-products.js data/t16-rhythm.js', 'shop.csv': 'data/k6-shop-products.js', 'trips.csv': 'data/k6-shop-products.js', 'many.py': 'data/k6-shop-products.js', 'sums.py': 'data/k6-shop-products.js', 'shipments.csv': 'data/k5-m3-series.js', 'series.py': 'data/k5-m3-series.js', 'trees.py': 'data/k3-flights.js data/k4-trees.js', 'departures.csv': 'data/k3-flights.js', 'late.py': 'data/k3-flights.js', 'pallets.csv': 'data/r5-cities-and-roads.js data/r6-provinces.js data/p4-network.js', 'mynetwork.csv': 'data/p4-network.js', 'network.py': 'data/r5-cities-and-roads.js data/r6-provinces.js data/p4-network.js', 'berlin.csv': 'data/r7-tours.js', 'towns.csv': 'data/r7-tours.js', 'clock.csv': 'data/r7-tours.js', 'cities.csv': 'data/r5-cities-and-roads.js data/r6-provinces.js', 'far.csv': 'data/r5-cities-and-roads.js data/r6-provinces.js', 'provinces.csv': 'data/r5-cities-and-roads.js data/r6-provinces.js', 'roads.csv': 'data/r5-cities-and-roads.js', 'picks.csv': 'data/s19-picking.js', 'hall.py': 'data/s19-picking.js', 'freight.csv': 'data/s20-freight.js', 'returns.csv': 'data/s16-returns.js', 'sold.csv': 'data/s16-returns.js', 'tablets.csv': 'data/s15-medicine-orders.js', 'workshop.py': 'data/s3-demand.js data/r1-model-layer.js data/p3-workshop.js', 'bags.csv': 'data/p3-workshop.js', 'bagorders.csv': 'data/p3-workshop.js', 'materials.csv': 'data/p3-workshop.js', 'myplan.csv': 'data/p3-workshop.js', 'rings.csv': 'data/s14-piston-rings.js', 'programs.py': 'data/d6-git.js', 'chicago.csv': 'data/t3-flights.js', 'weekly.csv': 'data/s3-demand.js', 'shop_customers.csv': 'data/s3-demand.js', 'juice.csv': 'data/s3-demand.js', 'prices.csv': 'data/s3-demand.js', 'week.csv': 'data/d4-raw-week.js', 'shopdays.csv': 'data/s8-daily-orders.js', 'weeks.csv': 'data/d7-export-weeks.js', 'arrivals.csv': 'data/t6-arrivals.js', 'names.csv': 'data/p2-budget.js', 'economy.csv': 'data/t13-input-output.js', 'plastics.csv': 'data/s10-plastics-sales.js', 'model.py': 'data/r1-model-layer.js', 'foods.csv': 'data/r2-diet.js' };
