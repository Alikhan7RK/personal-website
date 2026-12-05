# ADR 0001: Plain HTML/JS front end + PHP API on InfinityFree

- **Status:** Accepted
- **Date:** 2026-12-04

## Context

The site needs dynamic parts (projects from a database, contact form, stats) but must be free. InfinityFree's free plan offers Apache, PHP 8 and MySQL, but no Node.js or Python process, no SSH and no cron. I know Angular and Django REST, but neither can run as a server there.

## Decision

Use static HTML pages with vanilla JavaScript ES modules for the front end, and small PHP endpoints under `/api` that return JSON. No front-end build step.

## Consequences

- **Pro:** Runs on free hosting with no extra services.
- **Pro:** No build step, so the pipeline stays simple and fast.
- **Pro:** The same JSON API could later be used by an Angular front end.
- **Con:** PHP is not my main language; I keep the endpoints small and well commented.
- **Con:** Without a framework I write some helpers myself (`_lib.php`).

## Update 2026-12-06 (final site)

Still accurate. The final site is one scrolling page plus `how-built.html` and `404.html`, ten ES modules loaded
by `main.js`, and three endpoints (`projects.php`, `contact.php`, `track.php`) plus a server-rendered PHP admin
panel. Two vendored libraries were added where writing them myself made no sense: three.js (MIT) for the 3D
mini-me and PHPMailer (LGPL-2.1) for email over Gmail SMTP, because InfinityFree blocks PHP `mail()`. Both are
plain files in the repository, so there is still no build step and no Composer or npm at runtime.
