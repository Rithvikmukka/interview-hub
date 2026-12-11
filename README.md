# Interview Hub

Study notes that explain my projects from zero: a plain story, the words you need, the parts, step-by-step flows, a working model to try, design trade-offs, honest limits, and practice questions with a spaced-repetition drill.

Live: https://rithvikmukka.github.io/interview-hub/ · Portfolio: https://rithvikmukka.github.io/

Plain HTML, CSS and JavaScript. No build step, no dependencies.

## Run locally

Double-click `site/index.html`, or `cd site && python -m http.server 8000`.

## Publish

Pushing to `main` runs `.github/workflows/pages.yml`, which publishes `site/` to GitHub Pages.
One-time setup: Settings → Pages → Source: **GitHub Actions**.

## Add a project

Copy a file in `site/js/data/`, change its `id`, fill in the sections you have (any can be left out), and add a `<script>` line for it in `site/index.html`.
