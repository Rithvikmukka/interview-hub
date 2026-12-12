# Interview Hub

Study notes that explain my projects from zero: a plain story, the words you need, the parts, step-by-step flows, a working model to try, design trade-offs, honest limits, and practice questions with a spaced-repetition drill.

Live: https://rithvikmukka.github.io/interview-hub/ · Portfolio: https://rithvikmukka.github.io/

Plain HTML, CSS and JavaScript. No build step, no dependencies.

## What's inside

- **Projects:** distributed EV charging slot booking (Go), GigCare (parametric insurance for delivery riders), and an emergency network built with software-defined networking. Each page has an interactive working model of the project.
- **Basics:** short explainers of servers, networks, databases and machine learning, for readers new to the field.
- **Drill:** practice questions at three levels, scheduled with spaced repetition. Progress stays in the browser and can be exported.

## Repository layout

```text
site/                       the published site
  index.html                page shell
  css/style.css             styles, light and dark
  js/app.js                 router, renderers, drill, progress store
  js/data/                  foundations.js and one content file per project
  js/sims/                  one working model per project
.github/workflows/pages.yml  publishes site/ to GitHub Pages
docs/                       documentation (below)
notes/, src/, PLAN.md, SPEC.md   working material, not published
```

## Documentation

| Guide | What it covers |
| --- | --- |
| [How the study notes work](docs/how-it-works.md) | Files, page addresses, the sections of a project page, the drill and progress, publishing. |
| [Content format](docs/content-format.md) | Rules for content, every field of a project file, and how to add a project, a simulation or a basics explainer. |

## Run locally

Double-click `site/index.html`, or `cd site && python -m http.server 8000`.

## Publish

Pushing to `main` runs `.github/workflows/pages.yml`, which publishes `site/` to GitHub Pages.
One-time setup: Settings → Pages → Source: **GitHub Actions**.

## Add a project

Copy a file in `site/js/data/`, change its `id`, fill in the sections you have (any can be left out), and add a `<script>` line for it in `site/index.html`. Details are in [content format](docs/content-format.md).
