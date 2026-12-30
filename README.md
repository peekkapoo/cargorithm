<p align="center"><img src="app/logo.svg" width="84" alt=""></p>

<h1 align="center">Cargorithm</h1>

<p align="center"><b>Learn the math that moves cargo.</b><br>An interactive self-study course, from basic algebra to operations research and data science for supply chains.</p>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/home-dark.png">
  <img src="docs/images/home.png" alt="The first page: the slogan, and a small city in which the computer shortens the route of a delivery truck">
</picture>

<p align="center"><sub>The routes are calculated live, so they look different on every visit. The practice picture shows an example of progress.</sub></p>

The course has **67 lessons and 8 projects in eight stages**. Each lesson starts from a real question, derives the idea by hand, shows where it stops being true, and ends with practice. Python and SQL run inside the page, so nothing has to be installed.

## Contents

- [The course](#the-course)
- [The pages](#the-pages)
- [The design](#the-design)
- [Run it](#run-it)
- [How the repository is organized](#how-the-repository-is-organized)
- [Change something](#change-something)
- [Data and sources](#data-and-sources)
- [Third-party software](#third-party-software)

## The course

| Stage | What you learn | Project at the end |
|---|---|---|
| [0. Warm-up](lessons/stage-0-warm-up) | Algebra, functions, Python, tables, what a supply chain is and how to measure it | A decision for a small store |
| [1. Describe and doubt](lessons/stage-1-describe-and-doubt) | Statistics, probability, demand, SQL, cleaning data, inventory, first optimization | The demand of 500 products |
| [2. First decisions](lessons/stage-2-first-decisions) | Derivatives and integrals, order quantities, forecasting, safety stock, queues, tests, bullwhip, dashboards | An inventory policy for 50 products with a budget |
| [3. Plan the plant](lessons/stage-3-plan-the-plant) | Matrices, S&OP, linear programming, MRP, schedules, regression, judging a model, Git, quality | A 12-week plan for a workshop |
| [4. The core of operations research](lessons/stage-4-core-of-operations-research) | Duality, integer programming, networks, locations, vehicle routing, suppliers, transport, warehouses | A network of warehouses and trucks |
| [5. Machine learning for demand](lessons/stage-5-machine-learning-for-demand) | Classification, trees and boosting, thousands of forecasts, clustering, causal inference | Orders for 1,000 products |
| [6. Deciding under uncertainty](lessons/stage-6-deciding-under-uncertainty) | Queues, simulation, Markov chains, dynamic programming, stochastic and robust optimization | Orders by ship and by plane |
| [7. Practice and research](lessons/stage-7-practice-and-research) | Models in daily operation | Repeat a published paper and change one assumption |

The list of every lesson, with a link to its file: [lessons/README.md](lessons/README.md).

![A lesson: two trucks race on the shortest and on the fastest road from Hanoi to Ho Chi Minh City](docs/images/lesson.png)

## The pages

| Page | What it is for |
|---|---|
| **Today** | Before the first lesson: what the course is for, how a lesson works and where to begin. After it: the lesson to go on with, your last 28 days and what is due for review. At the top, twelve small worlds in 3D run real calculations, three for each kind of problem: predict (demand forecast, late deliveries, customer groups), stock (safety stock, bullwhip effect, bakery), operate (workshop schedule, order picking, trucks at the dock), and move (truck route, warehouse place, container load) |
| **Path** | All eight stages with their lessons, the exam of each stage and the entry test |
| **Practice** | 2,021 kinds of problems with new numbers each time, a ten-minute mix of eight problems, your mistakes, and free Python and SQL |
| **Handbook** | 614 terms, 479 formulas with examples and 391 sources, with one search |
| **Person button** | My results with the yard (one container for each lesson; point at one to see what it needs and what it makes possible), the portfolio of your projects, the notebook, and a copy of your progress as a file |

![The page Practice: the ten-minute mix and the lessons to choose from](docs/images/practice.png)

## The design

The base is black and white. Color carries meaning: each subject has one pastel, and a lesson, its buttons and its container take the color of their subject.

| Letter | Subject | Color |
|---|---|---|
| T | Mathematics | Violet `#cdb9ff` |
| S | Supply chain | Green `#a8efcb` |
| D | Data | Blue `#a9d9ff` |
| K | Data science | Pink `#ffbfda` |
| R | Operations research | Yellow `#ffe48f` |
| P | Project | Black and white |

The subject is always written as a letter too, so the color is never the only sign. Figures stand on black, with violet and blue chosen so that color-blind readers can tell them apart. The page follows the light or dark setting of the computer, or the button at the top right.

## Run it

The site is plain HTML, CSS and JavaScript. There is no build step. It loads files while you read, so it needs a local server:

```bash
git clone https://github.com/peekkapoo/cargorithm.git
cd cargorithm
python3 -m http.server 8000
```

Then open <http://localhost:8000>. The clone is large because Python with NumPy, pandas, scikit-learn and a solver lies in `py/`.

## How the repository is organized

```text
cargorithm/
├── index.html       the page: loads everything below
├── lessons/         WHAT is taught: one file per lesson, in learning order
│   ├── stage-0-warm-up/ … stage-7-practice-and-research/
│   ├── course.js        the plan: stages, and what each lesson needs
│   ├── sources.js       every source, with what was really read
│   └── entry-test.js    the 25 questions of the entry test
├── data/            the data sets and small Python modules that lessons use
├── app/             HOW it is shown: pages, figures, motion, exercises, design
│   └── generated/       index files made by a tool, never edited by hand
├── py/              Python in the browser (Pyodide and packages)
├── sql/             SQLite in the browser, with 46,431 real order lines
├── lib/             KaTeX for formulas, three.js for the 3D models, and the fonts
├── tools/           scripts that make the index and prepare the data
└── docs/            how a lesson is written, and the pictures of this page
```

Each folder explains itself:

| Folder | Read this |
|---|---|
| `lessons/` | [All lessons in order](lessons/README.md) |
| `data/` | [What each data set is, where it comes from, who uses it](data/README.md) |
| `app/` | [What each program file does, how a page is loaded, where progress is saved](app/README.md) |
| `tools/` | [What each script makes](tools/README.md) |
| `docs/` | [How to write a lesson: structure, figures, motion, rules](docs/writing-a-lesson.md) |
| `docs/models/` | [Every version of the live models on the first page, with pictures](docs/models/README.md) |

**How to read a file name.** `lessons/stage-3-plan-the-plant/04-r1-building-a-model.js` is the fourth lesson of stage 3, and its code is R1. The letter is the subject: **T** mathematics, **S** supply chain, **D** data, **K** data science, **R** operations research, **P** project. The same code opens the page: `#r1`.

## Change something

| You want to | Go to | Then |
|---|---|---|
| Correct or extend a lesson | its file in `lessons/` | `node tools/build-index.cjs` |
| Add a source | `lessons/sources.js` | `node tools/build-index.cjs` |
| Change colors, type or spacing | `app/style.css` | reload the page |
| Change how figures move | `app/motion.js` | reload the page |
| Add a formula to the handbook | `app/handbook.js` | reload the page |

`build-index.cjs` renews the search, the terms, the short description of each lesson and the list in `lessons/README.md`. It also stops if a source is unknown or used twice.

## Data and sources

Mathematics and Python follow textbooks and official documentation. Supply chain, data science and operations research follow peer-reviewed articles, and `lessons/sources.js` says for each one whether it was read in full or only as an abstract. Real data keep their licenses, see [data/README.md](data/README.md). Invented companies are called invented in the lesson.

CPIM 9.0 is used only as an outline of topics. The questions were written for this course and are not exam questions.

## Third-party software

| Software | Where | License |
|---|---|---|
| [Pyodide](https://pyodide.org) 0.27.7 | `py/` | MPL 2.0 |
| [Python](https://www.python.org) 3.12 standard library | `py/stdlib.json`, as text, without modules that the course does not need | PSF |
| [NumPy](https://numpy.org) 2.0.2, [pandas](https://pandas.pydata.org) 2.2.3 | `py/pkg/` | BSD, see `LICENSES.txt` there |
| [Matplotlib](https://matplotlib.org) 3.8.4 | `py/chart/` | see `LICENSES.txt` there |
| scipy.optimize with [HiGHS](https://highs.dev) | `py/opt/` | see `LICENSES.txt` there |
| [scikit-learn](https://scikit-learn.org) 1.6, [LightGBM](https://lightgbm.readthedocs.io) 4.5 | `py/learn/` | see `LICENSES.txt` there |
| [sql.js](https://github.com/sql-js/sql.js) 1.17.0 with SQLite | `sql/` | MIT, see `sql/LICENSE.txt` |
| [KaTeX](https://katex.org) | `lib/` | MIT |
| [three.js](https://threejs.org) r180 | `lib/three/` | MIT, see `LICENSE.txt` there |
| [Funnel Sans and Funnel Display](https://github.com/Dicotype/Funnel) | `lib/fonts/` | SIL Open Font License 1.1, see `OFL.txt` there |
