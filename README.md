<img src="logo.svg" width="72" alt="">

# Cargorithm

Cargo + algorithm. The logo is a box drawn as a network, with one route picked out.

An interactive self-study course that leads from basic algebra to operations research and data science for supply chains. It is planned as 62 lessons in eight stages, each stage with a project.

## Status

| Stage | Content | State |
|---|---|---|
| 0. Warm-up | T1 algebra, T2 functions, S1 supply chain overview, D1 Python, D2 tables, S2 measuring a chain, project | Ready |
| 1 to 7 | 56 more lessons | Planned in `course.js` |

Three early samples also open: S6 forecasting, S8 newsvendor, S9 bullwhip. They will be rewritten in stage 2.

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
| `course.js` | The 62 lessons and what each one needs |
| `core.js` | Saving, formulas, charts, questions, drills, code editor |
| `motion.js` | Sliding charts, step-by-step players, the parcel, keyboard answers |
| `pages.js` | Home, sources, entry test, review, routing |
| `study.js` | Practice (119 kinds of problems, free Python) and progress |
| `handbook.js` | Terms taken from the lessons, 48 formulas with examples, and the search |
| `lesson.js` | The lesson page: one study day at a time, contents list, progress, feedback |
| `lesson-*.js` | One lesson per file |
| `entry.js` | The 25 questions of the entry test |
| `store.js`, `store-d2.js`, `model.js` | Invented data from fixed seeds, one small table of real flights, and the maths behind the figures |
| `sources.js` | Every source, with what was really read |
| `py/` | Python 3.12 in the browser. `run.js` is ours, the rest is Pyodide |
| `py/pkg/` | numpy 2.0 and pandas 2.2 for the browser, 36 MB. Loaded only when a program imports them |
| `tools/pack-pandas.py` | Makes `py/pkg/` from the official Pyodide release |
| `lib/` | KaTeX and its fonts |

## Two layers

T2 has `parts: true`: one path of parts, from the idea to the proof, the limits and the decision, and the check comes last. All lessons will move to this form. Until then, T1, S1, D1, D2 and S2 have a core and deep dives. A deep dive is an entry of `days` with `'deep'` as its fifth part. It comes after the core days and may be left for later. Each deep dive derives its main result from stated assumptions, shows what happens when one of them fails, uses real or faulty data, and ends with a decision and a written answer. Written answers are entries of `essays` and appear at `data-essay`. The other lessons will follow.

## Links inside a lesson

`#t1` opens the first day that is not done. `#t1-day2` opens a day, `#t1-sigma` a section, `#t1-check` the questions, and `#t1-all` the whole lesson on one page.

## Saving

Progress is kept in the browser (`localStorage`). When the site runs as a claude.ai artifact, it is also kept in the account, and section feedback goes to the artifact's database. Run from this repository, both stay in the browser only.

The storage keys still begin with `upstream`, the first name of the site. Changing them would lose saved progress.

## Rules for motion

A movement must explain a change, answer an action, or show where the reader is. Nothing moves for decoration. With `prefers-reduced-motion`, every picture jumps to its last state and loses no information.

## Rules for content

- Mathematics and Python come from textbooks and official documentation. Supply chain, data science and operations research come from peer-reviewed articles.
- `sources.js` says whether an article was read in full or only as an abstract.
- CPIM 9.0 is used as an outline of topics. Questions are written for this course and are not exam questions.
- The store and the warehouse are invented and say so. Company figures come from annual reports and are cited.

## Third-party software

- [Pyodide](https://pyodide.org) 0.27.7, MPL 2.0
- [Python](https://www.python.org) 3.12 standard library, PSF License. `py/stdlib.json` holds its source files as text, without modules that the course does not need
- [NumPy](https://numpy.org) 2.0.2 and [pandas](https://pandas.pydata.org) 2.2.3, BSD licenses, with python-dateutil, pytz and six. See `py/pkg/LICENSES.txt`
- [KaTeX](https://katex.org), MIT License
