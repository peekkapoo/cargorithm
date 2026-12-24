<img src="logo.svg" width="72" alt="">

# Cargorithm

Cargo + algorithm. The logo is a box drawn as a network, with one route picked out.

An interactive self-study course that leads from basic algebra to operations research and data science for supply chains. It is planned as 67 lessons in eight stages, each stage with a project.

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
| `course.js` | The 67 lessons and what each one needs |
| `core.js` | Saving, formulas, charts, questions, drills, code editor |
| `motion.js` | Sliding charts, step-by-step players, the parcel, keyboard answers |
| `pages.js` | Home, sources, entry test, review, routing |
| `study.js` | Practice (168 kinds of problems, free Python) and progress |
| `handbook.js` | Terms taken from the lessons, 67 formulas with examples, and the search |
| `lesson.js` | The lesson page: one part at a time, contents list, progress, feedback |
| `lesson-*.js` | One lesson per file |
| `entry.js` | The 25 questions of the entry test |
| `store.js`, `store-d2.js`, `store-t3.js`, `model.js` | Invented data from fixed seeds, two tables of real flights, and the maths behind the figures |
| `sources.js` | Every source, with what was really read |
| `py/` | Python 3.12 in the browser. `run.js` is ours, the rest is Pyodide |
| `py/pkg/` | numpy 2.0 and pandas 2.2 for the browser, 36 MB. Loaded only when a program imports them |
| `tools/pack-pandas.py` | Makes `py/pkg/` from the official Pyodide release |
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
