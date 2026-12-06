# Architecture

How the final site (version 1.1.0) is put together. Rules for changing it are in [AGENTS.md](../AGENTS.md); the
reasons behind the big choices are in the [ADRs](adr/README.md). The private admin panel is written as `<admin>/`:
its path is not published.

## Constraints

- **Hosting:** InfinityFree free plan → Apache + PHP 8 + MySQL. No Node/Python server, no SSH, no cron,
  no PHP `mail()`, FTP only.
- **Budget:** 0 ₸. Everything must be free.
- **Course goal:** show the full software engineering cycle: plan → code → test → review → deploy → document.

## Overview

```
Browser ──HTTPS──> Apache (.htaccess: HTTPS, CSP, cache rules, deny rules, 403/404 → 404.html)
  │  index.html, how-built.html, 404.html          static pages, one entry script: assets/js/main.js
  │  /i18n/<lang>.json                             all UI text (kk, ru, en)
  ├─ GET  /api/projects.php?lang=  ──> PHP ──PDO──> MySQL (projects)
  ├─ POST /api/contact.php         ──> PHP ──PDO──> MySQL (messages) ──> optional Gmail SMTP (PHPMailer)
  └─ POST /api/track.php (beacon)  ──> PHP ──PDO──> MySQL (pageviews, daily_visitors, daily_uniques)
Owner ──> /<admin>/  (PHP pages: login, projects CRUD, messages, stats)  ──PDO──> MySQL
GitHub push to main ──> Actions: checks ──> FTP upload of public/
```

## Front end (`public/`)

One scrolling page, `index.html`, with the sections `#home #projects #about #education #life #playground #contact`,
plus `how-built.html` and `404.html`. Plain HTML, one stylesheet (`assets/css/site.css`) and vanilla ES modules.
No build step, no CDN, no external fonts. Every page loads `assets/js/main.js`, which starts each feature only if its
HTML is on the page. Every own CSS/JS URL and module import ends in `?v=dev`; the deploy stamps the commit into it.

| Module | Job |
|---|---|
| `i18n.js` | Language from `?lang` → `localStorage` → browser → English; loads `/i18n/<lang>.json`, fills `[data-i18n]` and `[data-i18n-attr]`, sets `html lang` and the title, fires `langchange` |
| `effects.js` | Mobile menu, active section link (`aria-current`), side dots and progress bar, reveal on scroll, hero tilt, Almaty status pill, copy toast, December snow |
| `projects.js` | Fetches `/api/projects.php?lang=` (falls back to `/data/sample-projects.<lang>.json` with a "Demo data" note), renders the cards with the ink hover and the accessible details `<dialog>` |
| `about.js` | Lanyard badge (swing, drag, flip by click/Enter/Space) and the skill tree (HTML buttons + SVG lines, a list on phones) |
| `terminal.js` | Playground terminal: commands, 3 colour themes, history, `>_` header button and Konami code to focus it |
| `pose-avatar.js` | Playground mini-me: real pose pictures (`img/poses/`) swapped by the terminal commands with short CSS animations; click/Enter waves; the "3D" button imports `avatar3d.js` on demand |
| `avatar3d.js` | Optional 3D mini-me with three.js (vendored in `assets/js/vendor/`), loaded only from the "3D" button; the 2D poses come back when it is switched off or fails |
| `sound.js` | Sound toggle, Web Audio clicks, off by default |
| `contact.js` | Client-side validation (same rules as the server), honeypot, POST as JSON, translated errors |
| `track.js` | One `sendBeacon` per page view; skipped for DNT/GPC and on localhost |
| `build-info.js` | Version and commit from `/build-info.json` in the footer |

All motion is off with `prefers-reduced-motion`. Data from the API is shown with `textContent` / `createElement`
only; there are no inline scripts, styles or handlers, so the strict CSP (`'self'` only) holds.

## API (`public/api/`)

Small PHP endpoints that speak JSON. All share `_lib.php`: config, PDO (`utf8mb4`, real prepared statements,
session time zone `+05:00` = Almaty), JSON responses, same-origin check, fixed-window rate limiter, daily visitor
hash, login lockout helpers, `is_safe_url()` for the admin form. Files starting with `_`, `config*.php` and `lib/`
are blocked from the web.

| Endpoint | Method | Notes |
|---|---|---|
| `projects.php?lang=` | GET | Published projects in one language (English fallback), cached 60 s |
| `contact.php` | POST | Same-origin check, honeypot, validation (422 with error codes), 3 messages/hour per visitor, insert into `messages` **first**, then the optional email (`_notify.php`) |
| `track.php` | POST | Same-origin check, bot filter, page view + unique visitor counting; on every visit deletes visitor hashes older than allowed |

The same-origin check accepts the live host only; `localhost` is accepted only when `debug` is on or the server
itself runs on localhost. `_notify.php` sends the email through Gmail SMTP with PHPMailer (`lib/phpmailer/`)
only when `notify_enabled` is true in `config.php`; a failed send is written to the PHP error log without secrets.
`config.php` holds all secrets, is git-ignored, blocked by `.htaccess` and never uploaded by CI.

## Admin panel (`public/<admin>/`)

Server-rendered PHP pages at an unlinked path (not in robots.txt, `noindex` meta and `X-Robots-Tag` header).
`_auth.php` handles the session cookie (`HttpOnly`, `SameSite=Strict`, path = the admin path), the 30-minute idle
timeout, CSRF tokens and the page layout.

- `login.php`: CSRF token, `password_verify`, `session_regenerate_id`, 5 wrong attempts → locked for 15 minutes
  (counted per salted IP hash, never the IP).
- `index.php`: tabs Projects (publish/hide, delete), Messages (read/unread, delete) and Stats (views per day, top
  pages, referrers). Times are shown in Almaty time.
- `project.php`: create/edit with server-side validation, unique slug, `https://` or site-path URLs only, GitHub
  link must start with `https://github.com/`.
- `logout.php`. `public/setup/hash.php` (local only, never deployed) makes the password hash.

## Database (`setup/schema.sql`, data in `setup/seed-projects.sql`)

```
projects        title/summary/role in en, ru, kk; tags, url, repo_url, image_url, sort_order, is_published
messages        name, email, body, is_read, created_at
rate_limits     (bucket, visitor_hash) → window_start, hits     buckets: contact, track, login
pageviews       (day, path, ref_host) → views
daily_visitors  (day, visitor_hash)        kept for 2 days at most
daily_uniques   day → visitors
```

No cookies and no IP addresses are stored. The visitor hash is `sha256(secret + Almaty date + IP + user agent)`,
so it changes every day. `TIMESTAMP` columns are stored in UTC and shown in Almaty time through the session
time zone.

## Request flow examples

**Language switch:** click KZ → `setLang('kk')` → fetch `kk.json` (cached after the first time) → replace all
`[data-i18n]` texts → `langchange` → `projects.js` refetches `projects.php?lang=kk`, the terminal and the form use
the new texts.

**Contact message:** submit → `contact.js` validates → `POST /api/contact.php` (JSON) → same origin? honeypot
empty? valid? under 3/hour? → `INSERT INTO messages` → optional email → 201 → translated "sent" text. The owner
reads it in admin → Messages.

**Page view:** page load → `track.js` (not with DNT/GPC, not on localhost) → `sendBeacon('/api/track.php')` →
bot filter → `pageviews` +1, `daily_visitors` / `daily_uniques` for new visitors → old hash rows deleted → 204.

**No API (Live Server):** `projects.php` fails or returns no JSON → `projects.js` loads
`/data/sample-projects.<lang>.json` and shows the translated "Demo data" note.

## Deployment

`.github/workflows/deploy.yml`, on every push to `main`:

1. **check:** `php -l` on every PHP file, html-validate, JSON syntax check, `?v=dev` cache-busting check, lychee
   link check, Lighthouse CI.
2. **deploy** (only if check passes): write `build-info.json` (version, commit, time), replace `?v=dev` with the
   short commit hash in pages, admin and module imports, then FTP upload of `public/` to
   `/alikhan-ryskulov.freedev.app/htdocs/`, excluding `api/config.php` and `setup/`.

## Tests

[test-plan.md](test-plan.md) (25 tests, traceability to AGENTS.md) and the scripts in [`tests/`](../tests/README.md).
The code review and the owner's decisions are in [review-findings.md](review-findings.md).

## Known issues

Deferred review findings (see [review-findings.md](review-findings.md)): F-05 fast language clicks can end in the
wrong language; F-06 contact messages over 10 KB of JSON get misleading errors; F-07 the hosting layer serves
its own `Referrer-Policy`. Capture-the-flag mode (AGENTS.md interaction 15) was dropped on purpose.
