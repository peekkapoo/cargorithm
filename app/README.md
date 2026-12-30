# App

The program around the lessons. It is plain JavaScript without a framework and without a build step. The files share one global scope, and `index.html` loads them in a fixed order.

| File | Purpose |
|---|---|
| `core.js` | Saving, text and formulas, loading on demand, charts and sliders, questions, written answers, the Python and SQL boxes |
| `motion.js` | How figures appear, change and play, the step-by-step player, keyboard answers |
| `model.js` | The mathematics behind the figures of the first stages. It draws nothing |
| `lesson.js` | The lesson page: one part at a time, contents list, progress, feedback, "Make it yours" |
| `live.js` | The twelve live models of the first page, drawn with three.js, which is loaded only there. Labels stand on a second canvas. Each model has its calculation, its objects and its explanation in one place |
| `live-kit.js` | What the models are made of: one shader that draws all surfaces (asphalt, brick, cardboard, steel and so on), the parts of buildings, vehicles that drive on paths, and the camera image with contact shadows and a glow around lamps. Everything that stands still is drawn once and kept; each new picture only adds the things that move and their shadows |
| `light/` | The light of the models: two photographs of real places, stored as small high dynamic range pictures. They come from [`@pmndrs/assets`](https://github.com/pmndrs/assets) (CC0) |
| `stills/` | One picture of each model, for browsers without WebGL |
| `landing.js` | The first page for a new reader, and the scroll example of the lamp shop |
| `home.js` | Today for a reader who has begun, Path, and the yard of containers |
| `pages.js` | Entry test, review, the notebook, the personal menu, and the router |
| `study.js` | The page Practice with the ten-minute mix, and My results |
| `exam.js` | The exam of each stage, and the portfolio with its export |
| `handbook.js` | Terms, formulas with examples, sources, and the search |
| `wave.js` | The live signal in lesson S1 |
| `style.css`, `logo.svg` | Design and logo |
| `icon-*.png`, `site.webmanifest`, `../favicon.ico` | The logo for browser tabs, bookmarks and the home screen of a phone |
| `share.jpg` | The picture that Messenger, Zalo and others show with a link to the site |
| `generated/catalog.js` | The names and parts of all lessons. Made by a tool |
| `generated/words.js` | The terms and the text for the search. Made by a tool |

## How a page is loaded

1. `index.html` loads the programs, the course plan and `generated/catalog.js`. The catalog holds a short description of each lesson, so Today and Path need no lesson file.
2. The address decides what to show. `#t1` opens the first part of T1 that is not done, `#t1-part2` a part, `#t1-sigma` a section, `#t1-check` the questions, and `#t1-all` the whole lesson on one page.
3. `need()` in `core.js` loads the data files that `FILES` in `lessons/course.js` names for this lesson, and then the lesson itself.
4. Python and SQL start in a worker (`py/run.js`, `sql/run.js`) when the first program runs. Large packages come only when a program imports them.

## Saving

Progress is kept in the browser (`localStorage`). When the site runs as a claude.ai artifact, it is also kept in the account, and section feedback goes to the artifact's database. Run from this repository, both stay in the browser.

The storage keys begin with `upstream`, the first name of the site. Changing them would lose saved progress.
