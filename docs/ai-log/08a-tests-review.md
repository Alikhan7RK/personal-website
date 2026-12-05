# 08a · Test plan and code review (Prompt 8a, Tasks 6–7)

- **Date and time:** 2026-12-06, 01:45 (Asia/Almaty, UTC+5)
- **Tool:** Claude Code (VS Code extension)
- **Model:** Claude Opus 5.5 (`claude-opus-5-5`)
- **Mode:** Auto
- **Commit:** `docs: test plan and review findings`

## Prompt

```
Prompt 8a (Tasks 6-7). Live site: https://alikhan-ryskulov.freedev.app. PHP is in XAMPP:
C:\xampp\php\php.exe (local server: C:\xampp\php\php.exe -S localhost:8000 -t public).
Do NOT open public/api/config.php and never write the admin path in docs ("private admin path").
1. Create docs/test-plan.md with at least 14 tests: navigation, KZ/RU/EN, responsive 360/1366,
   keyboard access, alt text, contact validation errors, contact saved + email notification,
   privacy (no grades/IDs, no cookies from our code), broken links, HTTPS on the live URL, admin
   login + lockout, CSRF rejection, stats without cookies, 3D avatar fallback, badge/skill tree,
   cache busting after deploy. Columns: ID, requirement/AC, steps, expected, actual, pass/fail,
   how run (auto/manual). Link each test to FR/AC IDs from AGENTS.md (traceability).
2. Run the automatic ones now (html-validate, php -l on all PHP, link check, headless Chrome on
   localhost:8000) and fill in actual + pass/fail. Mark the ones I must do by hand.
3. Agentic code review of the whole repo: 8-10 findings (file, line, problem, severity,
   suggested fix). Include: admin timestamps show server time, not Asia/Almaty; the badge flip
   feels slow (about 1 s) - suggest about 0.4 s with a snappier easing. Do NOT fix yet.
Write findings to docs/review-findings.md. AI log docs/ai-log/08a-tests-review.md (title,
date/time Asia/Almaty, tool and model, mode Auto, prompt word for word, response, files).
Commit "docs: test plan and review findings" and push.
```

## Response

### 1. Test plan (`docs/test-plan.md`)
24 tests (T01–T24) with the requested columns, a traceability matrix (every test → `AC-xx`, `Int. n`,
back-end, tech or honesty rule from AGENTS.md) and a list of what the owner must do by hand.
AGENTS.md has no `FR-` IDs, so the acceptance criteria and numbered interactions are used as requirement IDs.

### 2. Automatic run (localhost:8000 with XAMPP PHP 8.3.37 + local MySQL, and the live site)
- **html-validate@8:** 3 pages, exit 0, no messages.
- **php -l:** 15 files (12 own + 3 PHPMailer), no syntax errors. `config.php` was not opened or linted.
- **Link check** (Node script): 12/12 internal URLs 200, all `#anchors` exist; GitHub (profile + 4 repos +
  docs/adr) and Telegram 200; LinkedIn 999 (blocks scripts) → manual.
- **Headless Chrome** (`puppeteer-core`, fresh profile per test): navigation, KZ/RU/EN with API projects,
  language memory, 360px + mobile menu, hero on 1366×768, keyboard + modal focus trap, alt text, contact
  errors (client + server 422), message saved (201), privacy patterns + cookies, admin lockout (5th attempt
  locked), CSRF (400 / redirect), stats endpoint without cookies, 3D avatar with WebGL / reduced motion /
  WebGL off, badge + skill tree by keyboard and tap, reduced motion (0 running animations). All PASS.
- **Live** (headless Chrome, because the host refuses `curl`): `http://` → `https://`, TLS 1.3, HSTS, strict
  CSP; deployed assets and module imports stamped `?v=390dae2` = HEAD, `build-info.json` matches. Only cookie:
  the host's `__test` bot cookie (already disclosed on the site).
- First-run failures were checked and were test-script issues, not site bugs: the browser language on this PC is
  Russian (expected text compared with EN), the card's focus ring is drawn on the card via `:has()`, the hero
  avatar has a static centring transform, Git Bash rewrote the admin path argument, and "оценка моделей"
  (model evaluation) matched the "grades" pattern. The scripts were fixed and re-run.
- **Result:** 20 tests PASS in their automatic part; T22 (CTF) BLOCKED because the feature is not built;
  manual items: admin view of the message, email notification, LinkedIn link, real certificate issuer (this
  PC's antivirus intercepts TLS), correct login + idle timeout, live Stats count, real-phone drag, Lighthouse,
  admin keyboard pass.
- Side effects: two test messages "Test plan T09" in the local database; the local admin login was locked for
  15 minutes by the lockout test.

### 3. Code review (`docs/review-findings.md`)
10 findings, not fixed:

| ID | Severity | Problem |
|---|---|---|
| F-01 | Medium | Admin timestamps in server time, not Asia/Almaty (fix: `SET time_zone = '+05:00'` in `db()`) |
| F-02 | Low (UX) | Badge flip `.6s cubic-bezier(.2,.7,.2,1)` feels ~1 s → about `.4s cubic-bezier(.34,1.3,.64,1)` |
| F-03 | High | Capture-the-flag mode (Int. 15, AC-16) not built |
| F-04 | Medium | Visitor hashes in `rate_limits` cleaned only with 1 % chance → can outlive the 2-day rule |
| F-05 | Low | `setLang` has no "latest wins" guard → fast clicks can end in the wrong language |
| F-06 | Low | `json_body()` 10 KB limit < a valid 3000-character message in Cyrillic/emoji → misleading errors |
| F-07 | Low | Live `Referrer-Policy` is `no-referrer-when-downgrade`, not the `.htaccess` value |
| F-08 | Low | Same-origin check trusts `localhost` in production |
| F-09 | Low | Admin URL check accepts `//other-site` and `http://` |
| F-10 | Nit | Admin pages have no favicon → 404 on every load |

Note for the owner: `docs/ARCHITECTURE.md` (written in an earlier prompt) still names the private admin
folder; it was left unchanged here.

## Files

- `docs/test-plan.md` (new)
- `docs/review-findings.md` (new)
- `docs/ai-log/08a-tests-review.md` (new, this file)
