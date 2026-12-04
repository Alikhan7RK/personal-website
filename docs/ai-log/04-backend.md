# 04 · Back end locally (Prompt 4)

- **Date and time:** 2026-12-04, 22:00 (Asia/Almaty, UTC+5)
- **Tool:** Claude Code (VS Code extension)
- **Model:** Claude Opus 5.5 (`claude-opus-5-5`)
- **Mode:** Auto
- **Code commit:** `feat: working back end, admin panel and stats`

## Prompt

```
Prompt 4 of PROMPTS.md: the back end locally. Follow AGENTS.md (Back end rules, AC-08, AC-09, AC-13, AC-14).

XAMPP is installed in C:\xampp and Apache + MySQL are running (MySQL user root, empty password, local
only). PHP is NOT on PATH: use C:\xampp\php\php.exe and C:\xampp\mysql\bin\mysql.exe with full paths.

1. Create the database "alikhan_site" (utf8mb4, utf8mb4_unicode_ci), run setup/schema.sql, then
   setup/seed-projects.sql. Confirm the 4 projects exist with role_en/ru/kk filled.
2. Create public/api/config.php from config.example.php with the local DB values and debug = true.
   Confirm with "git check-ignore -v public/api/config.php" that it is git-ignored. Leave the admin
   password hash EMPTY: I will create it myself. Never ask me for my password and never write it anywhere.
3. Start the server in the background: C:\xampp\php\php.exe -S localhost:8000 -t public
   Check that public/setup/hash.php exists and works, then tell me to open
   http://localhost:8000/setup/hash.php, type my password there and paste the resulting hash into
   config.php myself. Wait for me before testing the admin login.
4. Fix these known issues:
   - Login lockout: count only WRONG passwords, keyed by IP (hashed) in the rate_limits table; 5 wrong
     attempts in 15 minutes lock login for 15 minutes; a correct login clears the counter.
   - Stats: use the Asia/Almaty date computed in PHP instead of MySQL CURDATE() everywhere (daily salt,
     daily_visitors, pruning after 2 days), so the day changes at midnight in Almaty.
   - Add the "My role" fields (role_en/ru/kk) anywhere they are still missing (API output, admin form,
     admin list).
5. Test with curl and headless Chrome against http://localhost:8000 and give me a pass/fail table:
   - /api/projects.php?lang=en|ru|kk returns the 4 projects in the right language with roles; the page
     shows them from the API (not the demo fallback) and switching KZ/RU/EN changes them (AC-01, AC-05)
   - contact form: invalid input shows translated errors (AC-08); a valid message is saved (AC-09);
     honeypot filled = rejected; a POST from another Origin = rejected; rate limit works
   - /admin without login redirects to login; a form POST without a CSRF token is rejected (AC-13)
   - a visit to /?track=1 (or whatever track.js needs on localhost) is counted in pageviews and
     daily_visitors, and the public page sets NO cookie from our code (AC-14)
   - php -l on every .php file, no PHP warnings in the server log
   After I have set my hash, I will test myself: login works, 5 wrong passwords lock the login,
   my test message appears in /admin → Messages, the visit appears in /admin → Stats. Write these
   manual steps as a short checklist for me.

AI log: create docs/ai-log/04-backend.md with title "04 · Back end locally (Prompt 4)", date and time
(Asia/Almaty, UTC+5), tool and exact model, mode (Auto), this prompt word for word in a code block,
your full response and the files changed.
When everything passes, run "git status" and confirm config.php is NOT staged, then commit
"feat: working back end, admin panel and stats" and push.
```

## Response

### 1. Database
Created `alikhan_site` (utf8mb4 / utf8mb4_unicode_ci, MariaDB 10.11.19), ran `setup/schema.sql` and
`setup/seed-projects.sql`. Six tables exist. The 4 projects (nutriscan, movie-tracker, wildlife-detection,
smart-campus) all have `role_en`, `role_ru` and `role_kk` filled; Kazakh letters are stored correctly.

### 2. Local config
`public/api/config.php` was created with `127.0.0.1 / alikhan_site / root / ''`, a random 64-character
`secret` (made with `random_bytes(32)`), `site_host = localhost`, `debug = true`, `setup_enabled = true`
(needed for hash.php) and an **empty** `admin_password_hash`.
`git check-ignore -v` → `.gitignore:2:public/api/config.php`, so it is ignored.

### 3. Server and hash helper
`php -S localhost:8000 -t public` runs in the background. `/setup/hash.php` answers 200, rejects
passwords under 12 characters and returns a bcrypt hash (checked only with a throwaway value, never a
real password). The owner creates the real hash himself at http://localhost:8000/setup/hash.php and
pastes it into config.php, then sets `setup_enabled` to false.

### 4. Fixes
- **Login lockout** (`_lib.php`, `admin/login.php`): new helpers `ip_hash()`, `login_locked()`,
  `login_failed()`, `login_clear()`. Only a wrong password calls `login_failed()`. The key is
  `sha256(secret | "login" | IP)` in `rate_limits` (bucket `login`), never the IP. The 5th wrong attempt
  in 15 minutes locks login for 15 minutes from that moment; a correct login deletes the row. While
  locked, the password is not even checked. Before, every attempt (also the correct one) was counted
  and the key was the daily visitor hash that also depends on the browser.
- **Stats dates** (`_lib.php`, `api/track.php`, `admin/index.php`): `today(int $offsetDays = 0)` now
  gives any Almaty date computed in PHP. The daily salt and `daily_visitors` already used `today()`;
  pruning now deletes `daily_visitors` older than `today(-2)` on every tracked visit (before: only 1 in 100
  visits, via MySQL `DATE_SUB`), and the admin Stats queries use `today(-29)` as a bound parameter instead
  of `CURDATE()`. No `CURDATE()`, `NOW()` or `UTC_TIMESTAMP()` is left in the code.
- **My role**: the API already returned `role` and the admin form already had the three fields; the
  admin project list now has a "My role" column (English role, plus a "RU/KK role missing" hint). The
  empty-list row's `colspan="7"` now matches the 7 columns.

### 5. Test results

| # | Check | How | Result |
|---|---|---|---|
| 1 | `/api/projects.php?lang=en/ru/kk`: 4 projects, right language, roles, GitHub link | curl | PASS |
| 2 | Page shows projects from the API, demo note hidden | headless Chrome (`/api/projects.php` 200, `#projects-note` hidden) | PASS |
| 3 | KZ/RU/EN switch changes project titles/roles, `html lang` and `<title>` (AC-01, AC-05) | headless Chrome | PASS |
| 4 | Language remembered after reload (AC-02) | headless Chrome | PASS |
| 5 | Invalid contact input → translated errors in KK and RU (AC-08) | headless Chrome + curl (422 with codes) | PASS |
| 6 | Valid message saved in `messages`, incl. Kazakh/Cyrillic text (AC-09) | curl 201 + Chrome 201 + SELECT | PASS |
| 7 | Honeypot filled → fake `ok`, nothing saved | curl + SELECT | PASS |
| 8 | POST from another Origin / without Origin → 403 | curl | PASS |
| 9 | Rate limit: 4th message in an hour → 429 `too_many` | curl | PASS |
| 10 | GET on contact.php → 405 | curl | PASS |
| 11 | `/admin/`, tabs, `project.php` without login → 302 to login.php (AC-13) | curl | PASS |
| 12 | POST without / with wrong CSRF token → 400 (login, logout) (AC-13) | curl | PASS |
| 13 | Admin cookie: HttpOnly, SameSite=Strict, path `/admin` only | curl -I | PASS |
| 14 | Lockout logic: locked after 5 wrong, other IP not locked, unlocks after 15 min, cleared by success, stored key is a hash | PHP CLI with fake test IPs (login page itself not touched, waiting for the owner) | PASS |
| 15 | `/?track=1` → `track.php` 204, `pageviews` +1 per view, `daily_visitors` 1 row, `daily_uniques` 1 (AC-14) | headless Chrome + SELECT | PASS |
| 16 | Public page sets no cookie (0 cookies, 0 `Set-Cookie` responses) (AC-14) | headless Chrome DevTools protocol | PASS |
| 17 | No JS console errors | headless Chrome | PASS |
| 18 | `php -l` on all 12 .php files | php.exe -l | PASS |
| 19 | No PHP warnings/notices in the server log | grep of server log | PASS |

Notes: Git Bash on Windows mangles non-ASCII in curl arguments, so the Kazakh test body was sent from a
UTF-8 file. Headless Chrome was given a normal desktop user-agent, because `track.php` ignores
"HeadlessChrome" as a bot (on purpose). All test messages and stats rows were deleted afterwards.

### Manual checklist (after you paste your hash)
1. Put your hash into `admin_password_hash` in `public/api/config.php`, set `'setup_enabled' => false`,
   save. (Check: http://localhost:8000/setup/hash.php now says "Not found".)
2. http://localhost:8000/admin/ → you are sent to the login page. Log in as `alikhan` → Projects shows 4
   projects with the "My role" column.
3. Log out. Type a wrong password 5 times → the 5th shows "Too many wrong attempts". Now even the correct
   password is refused. (To unlock without waiting 15 minutes:
   `C:\xampp\mysql\bin\mysql.exe -u root alikhan_site -e "DELETE FROM rate_limits WHERE bucket='login'"`.)
4. After unlocking, log in correctly once, log out, type 1 wrong password, then the correct one → works
   (the counter was cleared).
5. Open http://localhost:8000/?track=1 in a normal window, send a message through the contact form.
6. /admin → Messages: your message is there (unread badge). /admin → Stats: today has ≥ 1 view and
   1 visitor-day.
7. In DevTools → Application → Cookies on http://localhost:8000/ (the public page): no cookie from our
   code. (`admin_sid` only appears under /admin.)

## Files changed
- `public/api/_lib.php`: `today($offsetDays)`, login lockout helpers (`ip_hash`, `login_row`,
  `login_locked`, `login_failed`, `login_clear`)
- `public/admin/login.php`: count only wrong passwords, clear on success
- `public/api/track.php`: prune `daily_visitors` with Almaty dates on every visit, PHP-computed cutoffs
- `public/admin/index.php`: Stats queries use `today(-29)` instead of `CURDATE()`; "My role" column
- `docs/ai-log/04-backend.md`: this log
- Not committed: `public/api/config.php` (local, git-ignored); local database `alikhan_site`
