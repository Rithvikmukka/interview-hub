# Content format

Each project is one file, `site/js/data/<id>.js`, which sets `window.PROJECTS.<id>`. Every section is optional: leave a field out and its section disappears. The quickest start is to copy `ev.js` and replace its content.

## Rules for content

- Write for someone who knows nothing about the project or the field. Explain each term in `basics` before using it.
- Every fact and number must be checked against the project's code. Put the date of the check in the comment at the top of the file.
- When the project's own docs claim something the code does not do, record it under `corrections`, and don't repeat the claim elsewhere.
- Be honest about limits (`weaknesses`), and give the answer to use in an interview.

## Fields

| Field | Type | Shown as |
| --- | --- | --- |
| `id` | string | Used in links: `#p/<id>`. Must match the key in `window.PROJECTS`. |
| `order` | number | Position in the home list (lower first). |
| `priority` | boolean | Shows a "priority" tag. |
| `title`, `short`, `tagline` | string | Page title, short name, and one-line summary. |
| `repo` | URL | Repository link in the page header. |
| `local` | string | Path of the local copy of the code, shown in the header. |
| `stack` | string[] | Technology chips. |
| `team` | string | One line about the team. |
| `foundations` | string[] | Ids from `foundations.js` to read first. |
| `intro` | `{ story: string[], analogy: { title, text }, why }` | Start here. |
| `basics` | `[{ t, d, ex }]` | Glossary: term, definition, optional example. Alternative names go in `t`, separated by `" / "`; those names are underlined across the page. |
| `problem` | string[] | Paragraphs. |
| `architecture` | `{ nodes: [{ id, label, kind, x, y, detail, files }], edges, caption }` | Clickable diagram of the parts. |
| `flows` | `[{ title, steps: [...] }]` | Step-by-step walkthroughs, one tab each. |
| `sim` | string | Id of a simulation in `window.SIMS`. |
| `concepts` | `[{ id, title, body, say, followups: string[] }]` | Expandable explanations; `say` is a model answer. |
| `decisions` | `[{ choice, why, tradeoff, alt }]` | Design-choice table. |
| `numbers` | `[{ v, l, s }]` | Value, label and source. |
| `pitch` | `{ short, long }` | 30-second and 2-minute pitches. |
| `weaknesses` | `[{ issue, where, answer }]` | Honest limits. |
| `corrections` | `[{ claim, reality }]` | Docs vs code. |
| `role` | `{ summary, items: string[], caution }` | My focus: what I concentrated on within the team. Team wording, no commit counts. |
| `questions` | `[{ lvl, q, a }]` | Drill cards; `lvl` is `"basic"`, `"deep"` or `"curveball"`. |

Look at an existing file for the exact shape of `flows` steps and architecture `edges`.

## Add a project

1. Copy `site/js/data/ev.js` to `site/js/data/<id>.js`; change the key and `id`, and fill in the sections you have.
2. Add `<script src="js/data/<id>.js"></script>` to `site/index.html`, after `foundations.js` and before `app.js`.
3. Optional: write a simulation in `site/js/sims/<id>.js` as `window.SIMS.<id> = function (root) { … }`. It receives an empty element to draw into, and can set `.predict = { q, a }` for the "predict first" question. Add its script tag before `app.js`, and set `sim: "<id>"` in the data file.
4. Open `site/index.html`, check the page and the drill, then push.

Drill progress is stored by card position (`<id>:<index>`). Adding questions at the end keeps existing progress; inserting or reordering them mixes up the progress of the cards after that point.

## Add a basics explainer

Add an object to `window.FOUNDATIONS` in `site/js/data/foundations.js` with an `id`, `title`, a plain explanation and an analogy, following the existing entries. Projects link to it by listing its `id` in `foundations`.
