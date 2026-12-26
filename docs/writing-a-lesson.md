# How to write a lesson

## One path

A lesson is one path of parts. A part is an entry of `days`: name, sections, minutes, result. It fits one sitting of 45 to 75 minutes and goes from a real question to the idea, the proof, the point where it stops being true, and practice. Often it ends with a decision and a written answer.

Write like a professor who talks to students. Each section is one argument: the question that the last section left open, why it matters, a small case by hand, the formula, what it says in words, a test of the extreme cases, and the objection of a good student. Use a list only for steps or for things that one compares.

## The parts of a file

| Field | What it holds |
|---|---|
| `code`, `title`, `lead`, `cpim` | The head of the lesson |
| `days` | The parts, with their sections and minutes |
| `sections` | `id`, `lens` (math, sc, data, tech), `title`, `html` |
| `asks`, `quiz` | Questions inside the text, and the check at the end. The first option is the right one. The page mixes them |
| `drills` | Recipes that make a new problem from a seed |
| `runs` | Python and SQL exercises with a check |
| `essays` | Written answers with a strong answer to compare |
| `figs` | The figures |
| `handoff` | The next lesson, and why it follows |

Inside `html`:

| Write | To get |
|---|---|
| `$x^2$`, `$$x^2$$` | A formula in the line, or on its own line |
| `[[term::plain meaning]]` | A term with an explanation, also listed in the handbook |
| `{{key}}` | A source from `lessons/sources.js` |
| `data-ask="0"`, `data-run="0"`, `data-essay="0"`, `data-drills="0-4"`, `data-fig="name"` | A question, a program, a written answer, practice problems, a figure |

After every change run `node tools/build-index.cjs`.

## Language

Simple English, B1 to B2. Short sentences, no idioms. A new word gets its meaning at once.

## Sources

- Mathematics and Python come from textbooks and official documentation. Supply chain, data science and operations research come from peer-reviewed articles.
- `lessons/sources.js` says whether an article was read in full or only as an abstract.
- Company figures come from annual reports and are cited. Invented companies are called invented.
- CPIM 9.0 is an outline of topics. Never copy exam questions.

## Figures and motion

A figure must answer a question of the text. Ask the reader for a prediction before it.

A movement must explain a change, answer an action, or show where the reader is. Nothing moves for decoration. With `prefers-reduced-motion`, every picture jumps to its last state and loses no information.

This comes without extra code:

- Every `plot` is built up once, when the reader reaches it.
- When it is drawn again, `glide` pairs the old and the new shapes, and each one travels to its new place, size, color and number. After the movement the drawing is exactly what the lesson drew. Give a shape `data-k="name"` if it must keep its identity.
- `alive` does the same for figures made of HTML.
- Each slider has a play button. It is hidden when a figure has three or more sliders.

`data-go="seconds,color,count,size,share,mix"` on a path sends parcels along it. Use it only where something really flows.
