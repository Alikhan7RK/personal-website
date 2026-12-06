# tests/

Automatic checks for [docs/test-plan.md](../docs/test-plan.md). Test IDs (T01…T25) are the IDs in the test plan.
Nothing here is deployed (CI uploads only `public/`), and the site does not use these packages.

| File | Tests | What it does |
|---|---|---|
| `e2e.mjs` | T01–T09, T11, T14–T19, T17b | Headless Chrome (`puppeteer-core`) on the local server: navigation, KZ/RU/EN, 360px, keyboard + modal, alt text, contact form, privacy, mini-me poses + 3D toggle, Playground usability (T17b), badge + skill tree, reduced motion, admin lockout + CSRF, stats |
| `link-check.mjs` | T12 | Every link in the 3 HTML pages, the sitemap and the sample projects |
| `live-check.mjs` | T13, T20 | Headless Chrome on the live site: HTTPS, headers, deployed asset versions, `build-info.json` |
| `hero-outline.mjs` | — | Outlined surname in the hero at 360px in KK/RU/EN (fill = hero background, 4px stroke, `paint-order: stroke fill`); screenshots in `tests/screenshots/` (`OLD=1` renders the old CSS for comparison) |
| `review-fixes.php` | T25 | Review fixes F-01, F-04, F-08, F-09, F-10 (local database + local server) |

## Setup (once)

- Google Chrome installed (another path: set `CHROME_PATH`).
- Node.js 18+, then in this folder: `npm install` (installs `puppeteer-core` into `tests/node_modules/`, git-ignored).
- For the local tests: XAMPP MySQL running, database made from `setup/schema.sql` + `setup/seed-projects.sql`,
  `public/api/config.php` created from `config.example.php`.

## Run (PowerShell, from the repository root)

```powershell
# 1. local server (keep it open in its own terminal)
C:\xampp\php\php.exe -S localhost:8000 -t public

# 2. static checks (T21)
npx --yes html-validate@8 "public/**/*.html"
npm run check:php

# 3. headless browser tests (T01–T19). The admin tests T14/T15 run only when ADMIN_PATH is set:
#    read it from ADMIN_PATH in public/api/_lib.php. T14 locks the local admin login for 15 minutes.
$env:ADMIN_PATH = (Select-String public\api\_lib.php -Pattern "const ADMIN_PATH = '([^']+)'").Matches[0].Groups[1].Value
node tests/e2e.mjs                 # or only some tests:  $env:ONLY = "T01,T18"; node tests/e2e.mjs

# 4. links (T12), live site (T13, T20) and review fixes (T25)
node tests/link-check.mjs
node tests/hero-outline.mjs
node tests/live-check.mjs
C:\xampp\php\php.exe tests/review-fixes.php
```

Each script prints one line (or a JSON block) per test and exits with code 1 if something fails;
`e2e.mjs` also writes `tests/results.json` (git-ignored). In Git Bash, set `MSYS_NO_PATHCONV=1` before
`ADMIN_PATH=...`, otherwise Git Bash turns the `/…` path into a Windows path.

## Side effects

- T09 saves one message "Test plan T09" (test@example.com) in the local database per run.
- T14 locks the local admin login for 15 minutes.
- T25 adds one unique visitor to today's local stats; its other test rows are deleted at the end.
- The scripts never print the admin path, passwords or anything from `config.php`.
