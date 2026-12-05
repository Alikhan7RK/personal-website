# 08b · Review fixes and final documentation (Prompt 8b)

- **Date and time:** 2026-12-06, 02:05 (Asia/Almaty, UTC+5)
- **Tool:** Claude Code (VS Code extension)
- **Model:** Claude Opus 5.5 (`claude-opus-5-5`)
- **Mode:** Auto
- **Commit:** `fix: review findings and final documentation`

## Prompt

```
Prompt 8b: apply my decisions on docs/review-findings.md. Do NOT open public/api/config.php and
never write the admin path in docs. PHP: C:\xampp\php\php.exe.
ACCEPT and fix: F-01 (SET time_zone '+05:00' in db()), F-04 (delete old visitor hashes on every
tracked visit, keep the 2-day promise), F-08 (no localhost origin on the live site), F-09 (admin
URL check rejects //other-site and absolute URLs), F-10 (admin favicon).
CORRECT F-02: badge flip 0.4s with a smooth ease-out, e.g. cubic-bezier(.2,.8,.2,1), NO overshoot
or bounce; still instant with reduced motion.
REJECT F-03: CTF dropped on purpose (after the Safe Browsing incident, hidden/encoded content could
look suspicious to scanners). Mark interaction 15 and AC-16 as out of scope in AGENTS.md and T22 as
removed in docs/test-plan.md.
DEFER F-05, F-06, F-07 as known issues.
In docs/review-findings.md add a "Decision" and "Reason" column for all 10 findings.
Docs: remove the admin path from docs/ARCHITECTURE.md; update README.md (features, structure, run
locally, deploy, credits/licences, Safe Browsing note), docs/ARCHITECTURE.md and the ADRs to the
real final site; add CHANGELOG entries. Add your test scripts to tests/ with a short README.
Run php -l, html-validate and the headless tests again; update actual results in the test plan.
AI log docs/ai-log/08b-review-fixes.md (title, date/time Asia/Almaty, tool and model, mode Auto,
prompt word for word, response, files). Commit "fix: review findings and final documentation" and push.
```

## Response

### Fixes (accepted)
| ID | Change |
|---|---|
| F-01 | `db()` in `public/api/_lib.php` runs `SET time_zone = '+05:00'` right after connecting. `TIMESTAMP` columns are stored in UTC, so old rows now also show Almaty time. |
| F-04 | `public/api/track.php` deletes `rate_limits` rows older than 1 day on **every** tracked visit (was 1 % of visits), next to the existing `daily_visitors` delete (older than 2 days). Every rate-limit window (track 10 min, contact 1 h, login 15 min) is shorter than 1 day, so nothing needed is lost. |
| F-08 | `require_same_origin()` adds `localhost` / `127.0.0.1` only when `debug` is on or the server's own host is localhost. |
| F-09 | New `is_safe_url()` in `_lib.php`, used by the admin project form: only `https://host…` or a path with a single leading slash. `//other-site`, `/` + backslash (browsers treat both as another site), `http://`, `javascript:` and similar are rejected. The GitHub field must also start with `https://github.com/`. All 4 seeded projects still pass. |
| F-10 | `<link rel="icon" href="/icons/icon-192.png" type="image/png">` in the admin layout (`_auth.php`) and the login page. |

### F-02 (corrected)
`.badge-inner` now uses `transition: transform .4s cubic-bezier(.2, .8, .2, 1)`: a smooth ease-out without
overshoot or bounce (the overshoot curve suggested in the review was not used). The global reduced-motion rule
(`transition: none !important`) still makes it instant. The small swing (`push()`) on a flip is unchanged.

### F-03 (rejected) and F-05–F-07 (deferred)
- AGENTS.md: interaction 15 is marked OUT OF SCOPE with the reason and a "do not build" note; AC-15 no longer
  mentions the CTF panel; AC-16 is OUT OF SCOPE. The repository layout now lists `tests/`.
- Test plan: T22 is marked REMOVED (ID kept so the other IDs stay the same).
- Review findings: Decision and Reason columns for all 10 findings; F-05, F-06, F-07 are "Deferred (known
  issue)" and also listed under "Known issues" in ARCHITECTURE.md and the CHANGELOG.

### Documentation
- **README.md:** rewritten for the final site: Safe Browsing note (also why CTF was dropped), features,
  structure (admin folder written as `<admin>/`), run locally, deploy, documentation links, credits and
  licences (three.js, PHPMailer, puppeteer-core for tests only, avatar images). The admin path was removed.
- **docs/ARCHITECTURE.md:** rewritten: the old version described features that are not on the site (claps,
  PWA, `me.json`) and named the admin path. Now: overview diagram, the ten front-end modules, the three
  endpoints, admin panel, database, request flows, deployment, tests, known issues. No admin path.
- **ADRs:** an "Update 2026-12-06 (final site)" section in 0001–0004, and the new
  **ADR 0005** "Private admin path and no capture-the-flag game after a Safe Browsing flag".
- **CHANGELOG.md:** new `[1.1.0] - 2026-12-06` entry (fixed / changed / added / known issues).
  The old `[1.0.0]` entry listed planned features that were never shipped (clap counter, PWA, tag filter and
  search); it now describes what was really released and lists those under "Removed before release".
- **package.json:** version 1.0.0 → 1.1.0 (shown in the footer after the deploy).

### Tests (`tests/`)
The scripts from Prompt 8a were moved from a temporary folder into `tests/`, cleaned up (relative paths,
`CHROME_PATH`, `BASE_URL` and `ADMIN_PATH` from environment variables, test IDs equal to the test plan IDs,
exit code 1 on failure) and documented in `tests/README.md`:
`e2e.mjs` (headless Chrome), `link-check.mjs`, `live-check.mjs`, and the new `review-fixes.php` (T25). Their
own `package.json` holds `puppeteer-core` as a dev dependency; `node_modules/` and `results.json` are git-ignored.
The link checker had a bug (it treated the theme-color value `#0f0f0f` as a missing anchor); fixed.

### Results of the re-run (local server, XAMPP PHP 8.3.37 + MySQL)
- `php -l`: 16 files (12 own + 3 PHPMailer + `tests/review-fixes.php`), no syntax errors. `config.php` was
  not opened or linted.
- `html-validate@8`: 3 pages, exit 0.
- `tests/e2e.mjs`: 16/16 PASS (T01–T09, T11, T14–T19). T18 now reads the flip transition
  `0.4s cubic-bezier(0.2, 0.8, 0.2, 1)` and fails on any other value.
- `tests/link-check.mjs`: 12/12 internal URLs 200, no missing anchors; LinkedIn 999 (manual, as before).
- `tests/review-fixes.php` (T25): F-01 session zone `+05:00`, NOW − UTC = 300 min; F-04 3 old hash rows → 0
  after one visit; F-08 live host + `Origin: http://localhost` → 403 (tested with a temporary copy of `_lib.php`
  and a production-like test config, because the local config has debug on and a local `site_host`), own
  origin → 200; F-09 7/7 URLs; F-10 2/2 admin layouts. All PASS.
- `tests/live-check.mjs` (before this commit was deployed): live is `b9c8ca7`, HTTPS + HSTS + CSP as before,
  `Referrer-Policy` still `no-referrer-when-downgrade` (F-07, deferred).
- Test plan summary: 21 PASS (automatic part), 8 manual items, T22 removed.
- Side effects: one more "Test plan T09" message in the local database; the local admin login was locked for
  15 minutes by T14; one extra unique visitor in today's local stats.

### Notes for the owner
- After the deploy, run `node tests/live-check.mjs` once more (T20 should show the new commit and footer v1.1.0)
  and open the admin panel to see the favicon and Almaty times.
- The admin folder name is still written in `AGENTS.md` (repository layout, needed by AI agents) and in the
  older AI log `03b-badge-skilltree.md`; history logs were left unchanged. The folder is also visible in the
  public GitHub repository itself, so the path is obscurity only (see ADR 0005); the login protections are
  what really protects it.

## Files

- `public/api/_lib.php` (F-01, F-08, `is_safe_url()` for F-09)
- `public/api/track.php` (F-04)
- `public/assets/css/site.css` (F-02)
- `public/<admin>/_auth.php`, `public/<admin>/login.php` (F-10), `public/<admin>/project.php` (F-09)
- `AGENTS.md`, `README.md`, `CHANGELOG.md`, `package.json`, `.gitignore`
- `docs/review-findings.md`, `docs/test-plan.md`, `docs/ARCHITECTURE.md`
- `docs/adr/0001-…`–`0004-…` (updated), `docs/adr/0005-safe-browsing-private-admin-no-ctf.md` (new), `docs/adr/README.md`
- `tests/README.md`, `tests/package.json`, `tests/package-lock.json`, `tests/e2e.mjs`, `tests/link-check.mjs`,
  `tests/live-check.mjs`, `tests/review-fixes.php` (new)
- `docs/ai-log/08b-review-fixes.md` (new, this file)
