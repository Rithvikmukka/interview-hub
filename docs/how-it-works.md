# How the study notes work

The site in `site/` is plain HTML, CSS and JavaScript with no build step and no dependencies. It runs from `file://` as well as from a server, so `site/index.html` can be opened directly.

## Files

| File | Purpose |
| --- | --- |
| `site/index.html` | Page shell: header and navigation, `#app` (where pages are drawn), footer, and the script tags. |
| `site/css/style.css` | All styles, with light and dark themes. |
| `site/js/app.js` | Router, page renderers, hover definitions, the practice drill and the progress store. |
| `site/js/data/foundations.js` | `window.FOUNDATIONS`: short explainers of basics (servers, networks, databases, machine learning) shared by every project. |
| `site/js/data/<project>.js` | `window.PROJECTS.<id>`: one file per project (`ev`, `gigcare`, `sdn`). See [content format](content-format.md). |
| `site/js/sims/<project>.js` | `window.SIMS.<id>`: the "Try it yourself" working model for that project. |
| `.github/workflows/pages.yml` | Publishes `site/` to GitHub Pages on every push to `main`. |
| `notes/`, `src/`, `PLAN.md`, `SPEC.md` | Working material used while writing the notes; not published. |

Scripts load in order: foundations, the project data files, the simulations, then `app.js`, which reads the globals the others define.

## Pages and links

The router reads the part of the address after `#`:

| Address | Page |
| --- | --- |
| `#home` (default) | Project list with progress for each project, plus buttons for the mixed drill and weak cards. |
| `#basics`, `#basics/<id>` | The foundations page, optionally scrolled to one explainer. |
| `#p/<id>` | A project page. |
| `#p/<id>/drill` | The drill for one project. |
| `#drill` | A mixed drill across all projects. |
| `#drill/weak` | Only the cards marked weak. |

Any other address goes to `#home`.

## A project page

Sections appear in this order, and only when the project's data has them:

1. Start here (`intro`): a plain story, an everyday comparison, why it matters, and links to the basics it relies on.
2. Words you need first (`basics`): a glossary. Every later use of these words on the page is underlined; hover over it or tap it to see the meaning.
3. The problem (`problem`).
4. The parts (`architecture`): a clickable diagram; selecting a part shows what it does and which files hold it.
5. Step by step (`flows`): walk through a process one step at a time.
6. Try it yourself (`sim`): the working model, with an optional "predict first" question.
7. Ideas explained (`concepts`): expandable explanations, each with follow-up questions.
8. Design choices (`decisions`): choice, why, trade-off and alternative.
9. Numbers to quote (`numbers`).
10. Say it in an interview (`pitch`): 30-second and 2-minute versions, with a practice timer.
11. Honest limits (`weaknesses`): what an interviewer may find, and how to answer.
12. Docs vs code (`corrections`): claims in the project docs that the code does not back.
13. My focus (`role`).
14. Practice questions (`questions`): the entry point to the drill.

A side rail lists the sections and highlights the one being read; on small screens it folds into a "Sections" button.

## The drill and progress

- Each practice question is a card with a level: `basic`, `deep` or `curveball`.
- A session takes up to 15 cards: cards due for review first, weakest first, then cards not seen yet. It can be limited to one level or to weak cards.
- After revealing the answer, the visitor grades it "Got it", "Shaky" or "Missed" (or presses 1, 2 or 3). Cards move between five boxes (the Leitner system). A card becomes due again after 0 minutes, 10 minutes, 1 day, 3 days or 7 days, depending on its box. "Got it" moves the card up one box, "Shaky" puts it in box 1, and "Missed" puts it in box 0.
- Progress is stored in the browser (`localStorage`, key `ihub.v1`). If storage is blocked, it lasts until the tab closes. The footer can export progress as text and import it again, for example to move to another device.
- The theme is stored under `ihub.theme`, the same key the portfolio uses.

## Publishing

Pushing to `main` runs `pages.yml`, which uploads `site/` and deploys it to https://rithvikmukka.github.io/interview-hub/. One-time setup: Settings → Pages → Source: **GitHub Actions**. A run can also be started by hand from the Actions tab.
