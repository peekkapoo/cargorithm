<img src="logo.svg" width="72" alt="">

# Cargorithm

Cargo + algorithm. The logo is a box drawn as a network, with one route picked out.

An interactive self-study course that leads from basic algebra to operations research and data science for supply chains. It is planned as 67 lessons in eight stages, each stage with a project.

## Status

| Stage | Content | State |
|---|---|---|
| 0. Warm-up | T1 algebra, T2 functions, S1 supply chain overview, D1 Python, D2 tables, S2 measuring a chain, project | Ready |
| 1. Describe and doubt | T3 statistics, T4 probability, S3 demand management, D3 SQL, T5 random variables, D4 cleaning and charts, S4 inventory, T6 distributions, R0 first optimization, and the project with 500 products | Ready |
| 2. First decisions | T7 derivatives, T8 finding the best point, S5 order quantities, S6 forecasting, T9 integrals, T10 confidence intervals, S17 queues, S7 safety stock, S8 newsvendor, T11 tests, S9 bullwhip, D7 dashboards, and the project with 50 products and a budget | Ready |
| 3. Plan the plant | T12 vectors and matrices, T13 linear equations, S10 S&OP, R1 building a model, R2 linear programming, S11 master scheduling, S12 MRP, S13 capacity and schedules, T14 many variables, K1 regression, K2 judging a model, D5 SQL part 2, D6 work that others can repeat, S14 quality and technology, and the project with a 12-week plan for a workshop | Ready |
| 4. The core of operations research | R3 duality and sensitivity, S15 suppliers, R4 whole numbers, S16 distribution and returns, S20 transport, S19 warehouses, R5 networks, R6 locations, R7 vehicle routing, T15 optimization with rules, S18 stock for many products and places, R13 large problems, and the project with a network of warehouses and trucks | Ready |
| 5. Machine learning for demand | K3 classification, K4 trees and boosting, K5 advanced forecasting, K6 thousands of items, T16 eigenvalues and SVD, K7 clustering and PCA, K8 causal inference, and the project with orders for 1,000 products | Ready |
| 6. Deciding under uncertainty | R8 queues, R9 simulation, T17 Markov chains, R10 dynamic programming, R11 optimization under uncertainty, R12 from forecast to decision, and the project with orders by ship and by plane | Ready |
| 7. Practice and research | K9 models in daily operation, and the final project: repeat a published paper (Jordan and Graves, 1995), change one assumption, write a report | Ready |

## Run it

There is no build step. The page loads files with `fetch` and a worker, so it needs a local server:

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000>.

## Files

| File | Purpose |
|---|---|
| `index.html`, `style.css`, `logo.svg` | Page shell, design and logo |
| `course.js` | The 67 lessons and what each one needs |
| `core.js` | Saving, formulas, charts, questions, drills, code editor |
| `motion.js` | How figures appear, change and play; travelling parcels (`data-go`); step-by-step players, the parcel, keyboard answers |
| `pages.js` | Home, sources, entry test, review, routing |
| `study.js` | Practice (2,021 kinds of problems, free Python and SQL) and progress |
| `exam.js` | The exam of each stage (new numbers each time) and the portfolio with its export |
| `handbook.js` | Terms taken from the lessons, 479 formulas with examples, and the search |
| `lesson.js` | The lesson page: one part at a time, contents list, progress, feedback. Also "Make it yours" at the end of a lesson, and the notebook that collects the answers |
| `lesson-*.js` | One lesson per file |
| `entry.js` | The 25 questions of the entry test |
| `store.js`, `store-d2.js`, `store-t3.js`, `store-s3.js`, `store-d4.js`, `store-t6.js`, `store-s8.js`, `store-d7.js`, `model.js` | Invented data from fixed seeds, real flights, real demand per day and week, customers and promotions, and the maths behind the figures |
| `store-p2.js` | The Python module `planner.py` of project 2, and the product names. Needs `store-s3.js` |
| `store-r1.js`, `store-r2.js`, `store-s10.js`, `store-t13.js`, `store-s14.js` | The modelling layer `model.py` over HiGHS, the diet data, monthly sales of a plastics maker, an input-output table, and measured piston rings |
| `store-git.js` | A small Git for the page, with real object IDs |
| `store-p3.js` | The Python module `workshop.py` of project 3, its data and the plans of the solver. Needs `store-s3.js` and `store-r1.js` |
| `store-k3.js`, `store-k4.js` | 24,000 real flights with the weather, and the helpers `late.py` and `trees.py` of K3 and K4 |
| `store-k5.js`, `store-k6.js` | 531 monthly series of the M3 competition, 1,000 products of the British shop over 104 weeks, trips inside Australia, and the helpers `series.py`, `many.py` and `sums.py` |
| `store-t16.js`, `store-k7.js`, `store-k8.js` | The helper `rhythm.py` for weekly rhythms, 4,220 customers of the same shop with `groups.py`, and a real e-mail experiment with 64,000 customers with `mails.py` |
| `store-r8.js`, `store-r9.js` | One real day at a snack bar (1,434 arrivals, 110 service times) with `queues.py`, and a warehouse that is played event by event, `dock.py` |
| `store-t17.js`, `store-r10.js` | 3,292 purchases of crackers by 136 households with `chains.py`, and the best ordering rule for one product, `policy.py` |
| `store-r11.js`, `store-r12.js` | Eight packing teams with `teams.py`, forecasts for six levels and 1,000 products (made with LightGBM only from the weeks before each Monday) with `decide.py`, and 250 invented mornings at a bridge |
| `store-p5.js` | Forecasts for eleven Mondays, large order lines, and the judge `buyer.py` |
| `store-p6.js` | Forecasts for the next ten weeks on ten Mondays, 40 invented ships, and the simulator `warehouse.py` |
| `store-k9.js` | Orders of models that were trained once and then left alone, 1,224 invented changes by people, and tools to break the sales table, `ops.py` |
| `store-p7.js` | Ten products, ten plants and the links between them, after Jordan and Graves (1995), `plants.py` |
| `sources.js` | Every source, with what was really read |
| `py/` | Python 3.12 in the browser. `run.js` is ours, the rest is Pyodide |
| `py/pkg/` | numpy 2.0 and pandas 2.2 for the browser, 36 MB. Loaded only when a program imports them |
| `sql/` | SQLite in the browser. `run.js` is ours, `sql-wasm.*` is sql.js 1.17, `export.json` holds 46,431 real order lines |
| `py/chart/` | matplotlib 3.8 for the browser, 14 MB. Loaded only when a program imports it |
| `py/opt/` | scipy.optimize with the solver HiGHS for the browser, 33 MB. Loaded only when a program imports it |
| `py/learn/` | scikit-learn 1.6, LightGBM 4.5 and the rest of scipy for the browser, 41 MB. Loaded only when a program imports them |
| `tools/pack-python.py` | Makes `py/pkg/`, `py/chart/`, `py/opt/` and `py/learn/` from the official Pyodide release |
| `catalog.js`, `words.js` | Names and parts of all lessons, and the text for handbook and search. Made by `tools/build-index.cjs`: run `node tools/build-index.cjs` after every change to a lesson |
| `tools/pack-shop.py` | Makes `shop.csv` in `store-k6.js` from the public data set Online Retail II |
| `tools/pack-buyers.py`, `tools/pack-orders.py` | Make `buyers.csv` (K7), `planned.csv` and `big.csv` (project 5) from the same data set |
| `tools/pack-crackers.py` | Makes the list of purchases in `store-t17.js` from the R package Ecdat |
| `tools/pack-mails.py` | Makes the files of the experiment in `store-k8.js` from the public Hillstrom data |
| `tools/pack-retail.py` | Makes `sql/export.json` and `store-s3.js` from the public data sets |
| `lib/` | KaTeX and its fonts |

## One path

Each lesson is one path of parts. A part is an entry of `days`: name, sections, minutes, result. It fits one sitting of 45 to 75 minutes and goes from a real question to the idea, the proof, the point where it stops being true, practice, and often a decision with a written answer. Main results are derived from stated assumptions. The check comes after the last part and asks about all of them. Written answers are entries of `essays` and appear at `data-essay`.

## Links inside a lesson

`#t1` opens the first part that is not done. `#t1-part2` opens a part, `#t1-sigma` a section, `#t1-check` the questions, and `#t1-all` the whole lesson on one page.

## Saving

Progress is kept in the browser (`localStorage`). When the site runs as a claude.ai artifact, it is also kept in the account, and section feedback goes to the artifact's database. Run from this repository, both stay in the browser only.

The storage keys still begin with `upstream`, the first name of the site. Changing them would lose saved progress.

## Rules for motion

A movement must explain a change, answer an action, or show where the reader is. Nothing moves for decoration. With `prefers-reduced-motion`, every picture jumps to its last state and loses no information.

Every `plot` gets this without extra code: it is built up once when the reader reaches it, and `glide` pairs the old and the new shapes, so that each one travels to its new place, size, color and number. After the movement the drawing is exactly what the lesson drew. `alive` does the same for figures made of HTML. Each slider has a play button (hidden when a figure has three or more sliders). `data-go="seconds,color,count,size,share,mix"` on a path sends parcels along it; use it only where something really flows.

## Rules for content

- Mathematics and Python come from textbooks and official documentation. Supply chain, data science and operations research come from peer-reviewed articles.
- `sources.js` says whether an article was read in full or only as an abstract.
- CPIM 9.0 is used as an outline of topics. Questions are written for this course and are not exam questions.
- The store and the warehouse are invented and say so. Company figures come from annual reports and are cited.

## Data

- Online Retail: Chen, D. (2015), UCI Machine Learning Repository, [10.24432/C5BW33](https://doi.org/10.24432/C5BW33), CC BY 4.0. Changed: selected rows, split into tables, cancelled orders removed in `store-s3.js`. `store-d4.js` holds one week, 17 to 23 January 2011, unchanged. `store-t6.js` holds the order times of 56 working days, made by `tools/pack-arrivals.py`. `store-s8.js` (284 days, `tools/pack-daily.py`) and `store-d7.js` (51 weeks, `tools/pack-weekly.cjs`) are totals of the same data. The freight in `store-d7.js` is invented. The zones and freight prices in `sql/run.js` are invented.
- Orange juice at Dominick's: Montgomery (1997), from the R package bayesm. Weekly totals of 58 stores.

## Third-party software

- [Pyodide](https://pyodide.org) 0.27.7, MPL 2.0
- [Python](https://www.python.org) 3.12 standard library, PSF License. `py/stdlib.json` holds its source files as text, without modules that the course does not need
- [NumPy](https://numpy.org) 2.0.2 and [pandas](https://pandas.pydata.org) 2.2.3, BSD licenses, with python-dateutil, pytz and six. See `py/pkg/LICENSES.txt`
- [Matplotlib](https://matplotlib.org) 3.8.4 with Pillow, contourpy, kiwisolver, cycler, pyparsing and packaging. See `py/chart/LICENSES.txt`
- [sql.js](https://github.com/sql-js/sql.js) 1.17.0 with SQLite, MIT License. See `sql/LICENSE.txt`
- [KaTeX](https://katex.org), MIT License
