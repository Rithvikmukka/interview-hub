# Portfolio and project study notes

- `public/index.html`: the portfolio.
- `public/hub/`: study notes that explain each project from zero (plain story, key words, parts, step-by-step flows, a working model, trade-offs, and practice questions).

Plain HTML, CSS and JavaScript. No build step, no dependencies.

## Run locally

Double-click `public/index.html`. Or:

```
cd public
python -m http.server 8000
```

## Publish

Pushing to `main` runs `.github/workflows/pages.yml`, which publishes the `public/` folder to GitHub Pages.
One-time setup: repository Settings → Pages → Source: **GitHub Actions**.

## Add a project to the study notes

Copy a file in `public/hub/js/data/`, change its `id`, fill in the sections you have (any can be left out), and add a `<script>` line for it in `public/hub/index.html`.
