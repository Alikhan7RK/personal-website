# Architecture

## Constraints

- **Hosting:** InfinityFree free plan → Apache + PHP 8 + MySQL. No Node/Python server, no SSH, no cron, FTP only.
- **Budget:** 0 ₸. Everything must be free.
- **Course goal:** show the full software engineering cycle: code → test → deploy → secure → document.

## Components

### Front end (`public/`)
Plain HTML pages that all load one entry script, `assets/js/main.js`. It starts each feature module only if that feature's HTML is on the page:

| Module | Job |
|---|---|
| `i18n.js` | Loads `/i18n/<lang>.json`, fills `[data-i18n]` elements, emits a `langchange` event |
| `projects.js` | Fetches projects (falls back to `/data/sample-projects.<lang>.json` with a "Demo data" note), renders the cards with the ink hover and the details `<dialog>` |
| `claps.js` | Clap widget: optimistic UI, batches fast clicks into one request |
| `contact.js` | Client-side validation (same rules as the server), sends JSON |
| `track.js` | One `sendBeacon` per page view; skipped for DNT/GPC and on localhost |
| `build-info.js` | Shows version + commit from `/build-info.json` |
| `pwa.js` | Registers the service worker, shows "Install app" |

### API (`public/api/`)
Small PHP endpoints that speak JSON. All share `_lib.php` (config, PDO, JSON responses, rate limiter, visitor hash, same-origin check).

| Endpoint | Methods | Notes |
|---|---|---|
| `projects.php?lang=` | GET | Published projects in one language (English fallback) + clap totals. Cached 60 s. |
| `claps.php` | GET, POST | Totals + "mine"; POST adds 1–10 claps, capped per visitor per day inside a transaction with `SELECT … FOR UPDATE` |
| `contact.php` | POST | Validation, honeypot, 3/hour limit, insert into `messages` |
| `track.php` | POST | Page view + unique visitor counting, bot filter |
| `me.json` | GET | Static profile data |

### Admin (`public/manage-igmaolxq/`, URL `/manage-igmaolxq/`)
Server-rendered PHP pages. `_auth.php` handles the session cookie (`HttpOnly`, `SameSite=Strict`, path = `ADMIN_PATH` from `api/_lib.php`), idle timeout, CSRF tokens and the page layout.
- `login.php`: rate-limited, `password_verify`, `session_regenerate_id`
- `index.php`: tabs for projects (publish/hide, delete), messages (read/unread, delete) and stats (30-day chart, top pages, referrers, claps)
- `project.php`: create/edit with server-side validation and unique slug check

### Database (`setup/schema.sql`)

```
projects ──< claps          (1 row per project: total)
projects ──< clap_log       (visitor_hash, project, day → count ≤ 10)
messages                    (contact form)
rate_limits                 (bucket, visitor_hash → window_start, hits)
pageviews                   (day, path, ref_host → views)
daily_visitors / daily_uniques
```

## Request flow examples

**Clap:** click → UI +1 instantly → after 600 ms of no clicks, `POST /api/claps.php {slug, count}` → same-origin check → rate limit → transaction: lock today's `clap_log` row, add `min(count, 10 - already)` → update `claps.total` → respond `{total, mine}` → UI corrects itself.

**Language switch:** click KZ → `setLang('kk')` → fetch `kk.json` (cached after the first time) → replace all `[data-i18n]` texts → `langchange` event → `projects.js` refetches `projects.php?lang=kk`.

**No API (Live Server):** `projects.php` fails or does not return JSON → `projects.js` loads `/data/sample-projects.<lang>.json` and shows the translated "Demo data" note.

## Deployment

See `.github/workflows/deploy.yml`. Two jobs: `check` (PHP lint, html-validate, JSON check, lychee link check, Lighthouse CI) → `deploy` (write `build-info.json`, stamp the service-worker cache name with the commit hash, FTP upload excluding `api/config.php` and `setup/`).
