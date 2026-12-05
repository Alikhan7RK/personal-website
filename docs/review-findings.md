# Code review findings (whole repository)

- **Date:** 2026-12-06 (Asia/Almaty), commit `390dae2`
- **Reviewer:** Claude Code (agentic review), see [ai-log/08a-tests-review.md](ai-log/08a-tests-review.md)
- **Scope:** `public/` (HTML, CSS, JS modules, PHP API, private admin panel, `.htaccess`), `setup/*.sql`,
  `.github/workflows/deploy.yml`. Vendored three.js and PHPMailer were not reviewed. `public/api/config.php` was
  not opened.
- **Status:** the site owner's decisions were applied on 2026-12-06 (Prompt 8b, see
  [ai-log/08b-review-fixes.md](ai-log/08b-review-fixes.md)): 5 accepted and fixed, 1 corrected and fixed,
  1 rejected, 3 deferred as known issues. The private admin folder is written as `<admin>/`.
- **Severity:** High = a required feature or acceptance criterion fails; Medium = wrong behaviour users or the
  owner will notice, or a rule in AGENTS.md is broken; Low = edge case, hardening or polish.

## Summary

| ID | Severity | File:line | Problem (short) | Decision | Reason |
|---|---|---|---|---|---|
| F-01 | Medium | `<admin>/index.php:64`, `<admin>/index.php:89`, `public/api/_lib.php:39` | Admin timestamps show server time, not Asia/Almaty | **Accepted, fixed** | `db()` now runs `SET time_zone = '+05:00'`, so `created_at` / `updated_at` show Almaty time. Kazakhstan is UTC+5 all year, and a fixed offset needs no MySQL time-zone tables. |
| F-02 | Low (UX) | `public/assets/css/site.css:705`, `public/assets/js/about.js:92` | Badge flip feels slow (~1 s) | **Corrected, fixed** | The suggested overshoot curve was not wanted. Now `transform .4s cubic-bezier(.2, .8, .2, 1)`: a smooth ease-out with no overshoot or bounce. Still instant with reduced motion (global rule). |
| F-03 | High | `public/index.html` (#playground), `public/robots.txt` | Capture-the-flag mode (Int. 15, AC-16) is not built | **Rejected** | Dropped on purpose. After the Safe Browsing incident, hidden or encoded content (base64, Caesar text, a `/vault/` page hidden by robots.txt) could look suspicious to scanners. Int. 15 and AC-16 are marked out of scope in AGENTS.md; T22 is removed from the test plan. |
| F-04 | Medium | `public/api/track.php:59-62`, `public/api/_lib.php:124` | Visitor hashes in `rate_limits` can outlive the 2-day rule | **Accepted, fixed** | Keeps the 2-day privacy promise: every tracked visit now deletes `rate_limits` rows older than 1 day (every rate-limit window is 1 hour or less) and `daily_visitors` rows older than 2 days. |
| F-05 | Low | `public/assets/js/i18n.js:75-91` | Fast language clicks can end in the wrong language | **Deferred (known issue)** | Needs two clicks during one slow request, and one more click fixes it. A "latest request wins" counter can be added later. |
| F-06 | Low | `public/api/contact.php:19`, `public/api/_lib.php:77` | Long messages over 10 KB get misleading errors | **Deferred (known issue)** | Only very long Cyrillic/emoji messages near the 3000-character limit are affected; normal messages are far below 10 KB. |
| F-07 | Low | `public/.htaccess:53` | Live Referrer-Policy is not the one set in `.htaccess` | **Deferred (known issue)** | The header is set by the hosting layer, not by our code, and the leak is small (a page URL with `?lang=`). A `<meta name="referrer">` can be added later. |
| F-08 | Low | `public/api/_lib.php:91` | Same-origin check always trusts `localhost` | **Accepted, fixed** | `localhost` / `127.0.0.1` are trusted only when `debug` is on or the server itself runs on localhost. With production settings `Origin: http://localhost` gets 403. |
| F-09 | Low | `<admin>/project.php:55` | URL check accepts protocol-relative `//other-site` links | **Accepted, fixed** | New `is_safe_url()` in `_lib.php` accepts only `https://…` or a single-slash path on this site. `//other-site`, a slash followed by a backslash, `http://` and other schemes are rejected; the GitHub field must start with `https://github.com/`. |
| F-10 | Nit | `<admin>/_auth.php:101`, `<admin>/login.php:50` | Admin pages have no favicon → a 404 on every page load | **Accepted, fixed** | Both admin layouts now link `/icons/icon-192.png`, like the public pages. |

The fixes are checked by `tests/review-fixes.php` (F-01, F-04, F-08, F-09, F-10) and by `tests/e2e.mjs` test T18
(F-02); results are in [test-plan.md](test-plan.md). Line numbers above refer to commit `390dae2`.

## Details

### F-01 · Medium · Admin timestamps show server time, not Asia/Almaty
- **Where:** `<admin>/index.php:89` (message `created_at`), `<admin>/index.php:64` (project `updated_at`);
  root cause `public/api/_lib.php:39` (`db()` never sets the MySQL session time zone).
- **Problem:** `created_at` / `updated_at` are `TIMESTAMP` columns filled by `CURRENT_TIMESTAMP`. MySQL shows
  them in the connection's time zone, which is the hosting server's zone (not UTC+5). A message sent at 21:00 in
  Almaty is listed with a different hour (and sometimes another date) in the admin panel. The stats already use
  Almaty days (`today()`), so the panel is inconsistent.
- **Suggested fix:** right after creating the PDO in `db()`, run `$pdo->exec("SET time_zone = '+05:00'")`
  (Kazakhstan has used a single UTC+5 zone since March 2024; named zones need MySQL time-zone tables, which
  shared hosts often lack). `TIMESTAMP` values are stored in UTC, so old rows display correctly too. Show the
  zone in the UI ("21:04 Almaty"). `rate_limits.window_start` is a `DATETIME` written by PHP in UTC and is not
  affected.

### F-02 · Low (UX) · Badge flip feels slow
- **Where:** `public/assets/css/site.css:705`
  `transition: transform .6s cubic-bezier(.2, .7, .2, 1);` and `public/assets/js/about.js:92` (`push(0.025)`).
- **Problem:** the curve is a long ease-out: most of the turn happens early, then the last degrees crawl, so
  the back face looks settled only after about 1 s. The small swing started at the same moment makes it feel
  even longer. Measured in T18: `0.6s cubic-bezier(0.2, 0.7, 0.2, 1)`.
- **Suggested fix:** about **0.4 s** with a snappier curve, e.g.
  `transition: transform .4s cubic-bezier(.34, 1.3, .64, 1);` (quick start, small overshoot, card-like) or,
  without overshoot, `.4s cubic-bezier(.4, 0, .2, 1)`. Keep it inside the existing reduced-motion rule (all
  transitions off). Optionally drop the `push()` on keyboard flips.

### F-03 · High · Capture-the-flag mode is not built
- **Where:** `public/index.html` (#playground has no "Play capture the flag" button or panel), `public/robots.txt`
  (no `Disallow: /vault/`), no `public/vault/index.html`, no CTF module in `public/assets/js/`, no CTF keys in
  `public/i18n/*.json`.
- **Problem:** AGENTS.md interaction 15 and acceptance criteria AC-15 (CTF part) and AC-16 cannot pass
  (test T22 is BLOCKED).
- **Suggested fix:** build it as specified: `assets/js/ctf.js` (panel, counter in `localStorage`, SHA-256 check
  with `crypto.subtle`, Caesar dial, base64 string), the five flag places, `public/vault/index.html` with
  `noindex`, translated texts in all three JSON files, `?v=dev` on the new module. Contacts stay visible.

### F-04 · Medium · Visitor hashes in `rate_limits` can outlive the 2-day rule
- **Where:** `public/api/_lib.php:124` stores `visitor_hash()` in `rate_limits` for the `track` and `contact`
  buckets; `public/api/track.php:59-62` deletes old rows only when `random_int(1, 100) === 1`.
- **Problem:** AGENTS.md says the daily visitor hash is deleted after 2 days. `daily_visitors` follows that, but
  the same hash also sits in `rate_limits`. On a small portfolio with a few visits a day, the 1 % cleanup can
  take weeks to run, so hashes stay much longer than promised. (They are salted per day, so the risk is small,
  but the privacy statement is not exactly true.)
- **Suggested fix:** delete expired rows every time, like `daily_visitors`:
  `DELETE FROM rate_limits WHERE bucket IN ('track','contact') AND window_start < ?` with "now − 1 day"
  (the table is tiny), or add an index on `window_start` and keep the 1 % only for the `login` bucket.

### F-05 · Low · Fast language clicks can end in the wrong language
- **Where:** `public/assets/js/i18n.js:75-91` (`setLang`).
- **Problem:** each click awaits `load(lang)`; there is no "latest request wins" guard (unlike `projects.js`,
  which has `request`). Click RU then quickly KK on a slow connection: if `kk.json` arrives before `ru.json`,
  the page ends in RU, `localStorage` saves RU and `projects.js` loads RU projects, although the visitor chose KK.
- **Suggested fix:** `let seq = 0;` and in `setLang`: `const id = ++seq;` … after the awaits
  `if (id !== seq) return;` before changing `current`, `localStorage` and firing `langchange`.

### F-06 · Low · Long messages over 10 KB get misleading errors
- **Where:** `public/api/_lib.php:77` (`json_body()` reads at most 10 240 bytes), used by
  `public/api/contact.php:19`.
- **Problem:** a message may have 3000 characters. Cyrillic/Kazakh letters are 2 bytes, emoji 4 bytes, and
  quotes/line breaks are escaped in JSON, so a valid message can exceed 10 KB. The body is cut, `json_decode`
  fails, `$b` becomes `[]`, and the visitor sees "name / email / message" errors for fields they filled in
  correctly.
- **Suggested fix:** read up to 32 KB, and if `json_decode` fails return `fail('bad_request', 400)` (with a
  translated "message too long" text in `contact.js`), not an empty array.

### F-07 · Low · Live Referrer-Policy differs from `.htaccess`
- **Where:** `public/.htaccess:53` sets `Referrer-Policy "strict-origin-when-cross-origin"`.
- **Problem:** the live site answers with `Referrer-Policy: no-referrer-when-downgrade` (seen in T13), so the
  hosting layer overrides it. Links to GitHub/LinkedIn/Telegram then receive the full page URL including
  `?lang=` instead of only the origin. Small leak, but the documented headers are not what is served.
- **Suggested fix:** add `<meta name="referrer" content="strict-origin-when-cross-origin">` to `index.html`,
  `how-built.html` and `404.html` (allowed by the CSP, wins in the browser), and re-check the live headers.

### F-08 · Low · Same-origin check always trusts `localhost`
- **Where:** `public/api/_lib.php:91`
  `$allowed = [$host, $_SERVER['HTTP_HOST'] ?? '', 'localhost', '127.0.0.1'];`
- **Problem:** in production a request with `Origin: http://localhost` passes the CSRF check of
  `contact.php` and `track.php`. A browser page on someone's own `localhost` can post to the live API with the
  visitor's browser. Rate limits keep the impact small, but development exceptions should not be live.
  The `Referer` fallback is also accepted when `Origin` is missing.
- **Suggested fix:** add `localhost` / `127.0.0.1` only when `config()['debug']` is true or when `HTTP_HOST`
  itself is local.

### F-09 · Low · Admin URL check accepts protocol-relative links
- **Where:** `<admin>/project.php:55` `preg_match('~^(https?://|/)~', …)`.
- **Problem:** `//other-site.example/x` starts with `/`, so it is accepted as "a file on this site" for the
  live demo, GitHub and image URLs, and later becomes an external link in the project modal. `http://` is also
  allowed, which the HTTPS-only site would show as an insecure link. Only the owner can enter these, so the risk
  is a typo, not an attack.
- **Suggested fix:** `~^(https://|/(?!/))~` and, for `repo_url`, require `https://github.com/`.

### F-10 · Nit · Admin pages have no favicon
- **Where:** `<admin>/_auth.php:101` (`admin_header()` `<head>`), `<admin>/login.php:50`.
- **Problem:** without `<link rel="icon">` the browser requests `/favicon.ico`, which does not exist → a 404 in
  the console on every admin page (seen during T14/T15) and a hit on the 404 page on the live host.
- **Suggested fix:** add `<link rel="icon" href="/icons/icon-192.png" type="image/png">` like the public pages.

## Checked and found fine

- PDO prepared statements everywhere, `ATTR_EMULATE_PREPARES = false`, `utf8mb4` in DSN and tables.
- All project data rendered with `textContent` / `createElement`; PHP output through `e()`; no `innerHTML` with
  data; no inline scripts, styles or handlers (CSP intact; `el.style.setProperty` is CSSOM and allowed).
- Admin: `password_verify`, `session_regenerate_id(true)`, HttpOnly + SameSite=Strict cookie scoped to the
  admin path, CSRF on every POST (empty token rejected), 30-minute idle timeout, 5-attempt lockout keyed by a
  salted IP hash (confirmed by T14/T15).
- Contact: honeypot, server-side validation, control characters rejected in email, name forced to one line,
  stored before the optional email.
- Stats: no cookies, no IP stored, bots skipped, DNT/GPC skipped in `track.js`, days computed in Almaty.
- Cache busting: every own CSS/JS URL and module import uses `?v=dev`; the deploy stamps the commit (T20).
