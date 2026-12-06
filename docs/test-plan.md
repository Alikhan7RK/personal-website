# Test plan: alikhan-ryskulov.freedev.app

- **Scope:** the public site (`public/index.html`, `how-built.html`, `404.html`), the PHP API (`public/api/`), the
  private admin panel and the deploy pipeline.
- **Requirement IDs** come from [AGENTS.md](../AGENTS.md): `AC-xx` = acceptance criteria, `Int. n` = numbered
  interactions 1–14 (Int. 15 and AC-16, capture the flag, are out of scope), `BE` = "Back end rules",
  `TR` = "Tech rules", `HON` = "Source of truth and honesty", `F-xx` = [review findings](review-findings.md).
- **Run on:** first run 2026-12-06, 01:20–01:45 (Asia/Almaty, UTC+5), commit `390dae2`. **Re-run** after the
  review fixes: 2026-12-06, 01:45–02:00, working tree of commit "fix: review findings and final documentation"
  (on top of `b9c8ca7`). *Actual* shows the re-run; the live checks (T13, T20) show the version that was live
  before that commit was deployed (`b9c8ca7`).
- **Environments:**
  - *Local:* Windows 11, XAMPP PHP 8.3.37 + local MySQL, `C:\xampp\php\php.exe -S localhost:8000 -t public`,
    database from `setup/schema.sql` + `setup/seed-projects.sql`.
  - *Headless Chrome:* Google Chrome (stable) driven by `puppeteer-core` 23, one fresh browser profile per test.
    The machine's browser language is Russian, so pages start in RU unless a language is chosen.
  - *Live:* https://alikhan-ryskulov.freedev.app (InfinityFree). Plain `curl` is refused by the host's bot
    filter (empty reply), so live checks use headless Chrome.
- **How run:** `auto` = run by a script or tool in this session (output quoted in *Actual*); `manual` = the
  site owner must do it by hand (steps given). `auto + manual` = the automatic part is done, a manual part remains.
- **Result:** PASS / FAIL / BLOCKED (cannot be run yet). Manual results were added on 6 December 2026 (Asia/Almaty) as **Manual (6 Dec)**; anything not done is marked **NOT TESTED**.

## Summary

| Result | Count | Tests |
|---|---|---|
| PASS | 25 | T01–T21 (with T17b), T23–T25, including their manual parts |
| NOT TESTED (part) | 3 | T14 30-minute idle logout; T10 broken SMTP on the live site (covered by local fake-SMTP tests, Prompt 4b); T24 optional NVDA part |
| REMOVED | 1 | T22 (capture the flag dropped on purpose, finding F-03 rejected) |

## Traceability matrix

| Requirement | Tests |
|---|---|
| AC-01 language switch changes all text | T02 |
| AC-02 language remembered | T03 |
| AC-03 hero visible on 1366×768 | T05 |
| AC-04 education content, no grades | T11 |
| AC-05/06 project cards + modal with GitHub link | T06, T12 |
| AC-07 no horizontal scroll at 360px, mobile menu | T04, T18 |
| AC-08 translated contact errors | T02, T08 |
| AC-09 message saved and visible in admin | T09 |
| AC-10/11 keyboard navigation, focus, alt text | T01, T06, T07, T24 |
| AC-12 reduced motion | T17, T17b, T19 |
| AC-13 admin login, lockout, CSRF | T14, T15 |
| AC-14 stats without cookies from our code | T11, T16 |
| AC-15 badge, skill tree by keyboard + phone | T18 |
| AC-16 CTF flags | out of scope (T22 removed) |
| Int. 2 header, side dots, aria-current | T01 |
| Int. 4 card modal | T06 |
| Int. 6 terminal, Int. 8 mini-me poses + optional 3D | T17, T17b |
| Int. 13 lanyard badge, Int. 14 skill tree | T18 |
| Int. 15 capture the flag | out of scope (T22 removed) |
| Review fixes F-01, F-04, F-08, F-09, F-10 | T25 |
| Review fix F-02 (badge flip 0.4 s, no overshoot) | T18 |
| BE contact stored first, optional email | T09, T10 |
| BE admin rules (hash, session, CSRF, lockout, idle timeout) | T14, T15 |
| BE stats (no cookies, no IP, same origin) | T16 |
| HON no grades, IDs, birth date, phone, certificates | T11 |
| TR cache busting `?v=dev` → commit | T20 |
| TR HTML valid, PHP lints, no broken links | T12, T21 |
| TR HTTPS + security headers (.htaccess) | T13 |
| TR performance / Lighthouse | T23 |

## Tests

| ID | Requirement / AC | Steps | Expected | Actual | Pass/Fail | How run |
|---|---|---|---|---|---|---|
| T01 | Int. 2, AC-10 — navigation | Open `/` at 1366×768. Read the 7 header links and their targets. Click "Contact", wait for the scroll. Count side dots. | 7 links, every `#id` exists; after the click the Contact link has `aria-current`; 7 side dots visible on desktop. | 7 header links, 0 missing targets; after clicking Contact `aria-current` is on `#contact`; 7 side dots, visible at 1366px. | PASS | auto (headless Chrome) |
| T02 | AC-01, AC-08 — KZ/RU/EN switch | Click KZ, then RU, then EN. Each time compare `html lang`, `<title>`, nav text, the Projects heading, the first project card (against `/api/projects.php?lang=`), the terminal `help` reply and a contact error with the i18n files. | Every checked text is in the chosen language; project texts come from the API in that language. | kk: `lang=kk`, title "Алихан Рысқұлов · «Ақпараттық жүйелер» с…"; ru: `lang=ru`, title "Алихан Рыскулов · студент «Информационны…"; en: `lang=en`, title "Alikhan Ryskulov · Information Systems s…". Nav, heading, API card text and contact error matched the language file in all three; terminal replied. | PASS | auto (headless Chrome) |
| T03 | AC-02 — language remembered | Choose RU, reload the page, then open the site in a new tab of the same profile. | Still RU after reload and on the next visit. | After reload `lang=ru`; new tab `lang=ru` (saved in `localStorage["lang"]`). | PASS | auto (headless Chrome) |
| T04 | AC-07 — responsive 360px, mobile menu | Phone viewport 360×740 (touch). Load `/` in EN, RU, KK, `/how-built.html` and `/404.html`; compare `scrollWidth` with `clientWidth`. Tap the menu button, then press Esc. | No page is wider than 360px; menu `aria-expanded` false → true, links visible; Esc closes it. | `scrollWidth` ≤ 360 on 5/5 page/language checks; `aria-expanded` false → true, links visible; Esc → false. | PASS | auto (headless Chrome) |
| T05 | AC-03 — hero on a 1366×768 laptop | Load `/` at 1366×768 without scrolling; read the bounding boxes of name, avatar, tagline and language switch. | All four end above 768px. | Name bottom 486px, avatar 671px, tagline 547px, language switch 55px. | PASS | auto (headless Chrome) |
| T06 | AC-10, AC-05/06, Int. 4 — keyboard + modal | Press Tab once. Focus the first project card button, press Enter, press Tab 4 times, read the GitHub link, press Esc. | First Tab lands on the visible skip link; Enter opens the dialog with focus inside; Tab stays in the dialog; GitHub link present; Esc closes and focus returns to the card with a visible ring. | First Tab → `.skip-link` (solid outline). Enter → dialog open, focus on the close button; 4×Tab stayed inside; link `https://github.com/Alikhan7RK/BISproject`; Esc → focus back on the card button, card shows the lime outline (`:has(:focus-visible)`). | PASS | auto (headless Chrome) |
| T07 | AC-11 — alt text | On `/` (EN, RU, KK), `/how-built.html`, `/404.html` list every `<img>` and its `alt`. | Every image has a meaningful, translated `alt` (not empty, not a file name). | `/`: 8 images in each language, all with descriptive alt; how-built and 404 have no `<img>`. None missing. | PASS | auto (headless Chrome) |
| T08 | AC-08 — contact validation | In RU, enter name "A", email "not-an-email", message "short", submit. Also POST the same data straight to `/api/contact.php`. | Three translated errors, `aria-invalid="true"`, focus moves to the first wrong field; the server returns 422 with the same error codes. | "Введите имя (2–80 символов).", "Введите корректный email.", "Сообщение должно быть от 10 до 3000 символов."; all `aria-invalid=true`; focus on "name"; server 422 `{"name":"name_length","email":"email_invalid","message":"message_length"}`. | PASS | auto (headless Chrome + fetch) |
| T09 | AC-09, BE — message saved | **Auto:** send a valid message from the form on localhost. **Manual:** log in to the private admin panel → Messages and find it; repeat once on the live site. | 201 and the "sent" text; the message is listed in the admin panel with name, email and text. | Local: `POST /api/contact.php` → 201, status "Спасибо! Сообщение отправлено." (each run saves one message "Test plan T09", test@example.com, in the local DB: three so far, safe to delete). **Manual (6 Dec):** live messages sent from the contact form and found in admin → Messages. | PASS | auto + manual |
| T10 | BE — email notification | Manual: with `notify_enabled` true in the server's config, send a contact message on the live site; check the Gmail inbox. Then set a wrong SMTP password once and send again. | An email arrives within ~1 min with name, email, text and a link to the admin panel. With a broken SMTP setting the visitor still sees success and the PHP error log has one line without secrets. | **Manual (6 Dec):** a live message was emailed through Gmail SMTP and arrived in the inbox: PASS. The broken-SMTP-password part was **not run on the live site**; it is covered by the local fake-SMTP tests in Prompt 4b (refused host → 201 in 2.1 s, silent host → 201 in 10.07 s, message saved, one log line without secrets). | PASS (broken SMTP: local tests only) | manual |
| T11 | HON, AC-04, AC-14 — privacy | In EN, RU and KK search the rendered text and HTML for GPA/grades, student ID, birth dates, phone numbers, 12-digit IDs, PDF certificate links. Check the Education text. Read all cookies after the page loaded. | None found; Education shows KBTU, 2024–2028, Lyceum No. 8 Talgar; no cookies. | No forbidden pattern in any language (one hit, "оценка моделей" = "model evaluation", an ML subject name, reviewed and not a grade). Education check true. Cookies: 0, `document.cookie` empty. | PASS | auto (headless Chrome) |
| T12 | TR, AC-05/06 — broken links | Collect every `href`/`src`/`content` URL in the 3 HTML pages, the sitemap and the GitHub links in `data/sample-projects.*.json`. Internal → GET on localhost; external → GET with a browser user agent. Same-page `#anchors` must exist. | Every internal URL 200; external links reachable. | 12/12 internal URLs 200; all `#anchors` exist (re-run: the checker no longer mistakes the theme-color value `#0f0f0f` for an anchor). External: github.com/Alikhan7RK + 4 project repos + docs/adr link 200; t.me 200; LinkedIn 999 (LinkedIn blocks scripts). **Manual (6 Dec 02:30):** LinkedIn link opened in a normal browser: PASS. | PASS | auto + manual |
| T13 | TR — HTTPS on the live URL | Open `http://alikhan-ryskulov.freedev.app/` in headless Chrome; read the redirect chain and headers. **Manual:** in your own browser click the padlock → certificate. | Ends on `https://`, valid TLS, HSTS and the strict CSP from `.htaccess`. | Re-run 01:55 (live `b9c8ca7`), same result as the first run: 307 `http://` → 200 `https://` (Chrome upgrades by itself: every `.app` domain is on the HSTS preload list). TLS 1.3; `Strict-Transport-Security: max-age=31536000`; CSP `default-src 'self'; …; frame-ancestors 'none'`; `nosniff`. The issuer shown here was "RAV Endpoint Protection CA 3": the antivirus on this PC intercepts TLS, so the real certificate must be checked by hand. Note: live `Referrer-Policy` is `no-referrer-when-downgrade`, not the `.htaccess` value (review finding F-07, deferred as a known issue). **Manual (6 Dec):** certificate checked on the phone: issued by ZeroSSL ECC DV SSL CA 2. | PASS | auto + manual |
| T14 | AC-13, BE — admin login + lockout | **Auto (localhost):** open the admin page without a session; then 6 wrong logins in a row. **Manual:** correct login on the live site; stay idle 31 min and click a tab. | Without login → redirect to the login page. Attempts 1–4 "Wrong username or password.", attempt 5+ "Too many wrong attempts…" for 15 min. Correct login works; after 30 min idle you are logged out. | Admin page → 302 to login. Attempts 1–4: "Wrong username or password."; attempts 5 and 6: "Too many wrong attempts. Wait 15 minutes and try again." (the local login was then locked for 15 minutes). **Manual (6 Dec):** correct login on the live site works: PASS. 30-minute idle logout: **NOT TESTED** (no time before the deadline). | PASS (idle logout not tested) | auto + manual |
| T15 | AC-13 — CSRF rejection | POST to the login form without a token; with a session but a wrong token; POST an admin action (`message_delete`) without a session. | 400 "Invalid form token…" for both login posts; the admin action is never run (redirect to login). | No token → 400 "Invalid form token. Go back, reload the…"; wrong token → 400; admin action without session → 302 to login. | PASS | auto (fetch + headless Chrome) |
| T16 | AC-14, BE — stats without cookies | **Auto:** load `/` on localhost and watch for beacons; POST `/api/track.php` with our Origin, then with a foreign Origin. **Manual:** visit the live site in a private window (no DNT/GPC), then admin → Stats. | No beacon from localhost (by design); 204 without `Set-Cookie`; foreign origin 403. On live, Stats shows +1 view today. | 0 beacons on localhost; `track.php` → 204, `Set-Cookie`: none; foreign Origin → 403. Live: the only cookie is `__test` from the hosting provider's bot filter (disclosed in the privacy text), none from our code. **Manual (6 Dec):** live visits counted in admin → Stats (13 page views, 6 visitor-days). | PASS | auto + manual |
| T17 | Int. 8, AC-12 — mini-me poses + optional 3D | 1366px: scroll to #playground; run wave, jump, dance, dombyra, football, wait 2.7 s, jump + reset; Enter on the avatar; press 3D, run dance, press 3D again, run football; switch to KK. Reduced motion: run jump. WebGL disabled (`--disable-webgl --disable-3d-apis`): press 3D. Phone 360px: run dombyra, tap the avatar. | 2D idle pose by default, three.js not downloaded; all 6 poses preloaded once #playground is in view; each command swaps to its picture with its CSS animation and translated alt, back to idle after ~2.5 s; Enter/tap waves (announced in the live region); 3D button loads the canvas (`aria-pressed=true`, 2D hidden), commands go to the 3D model, pressing again returns the pictures. Reduced motion: pose swaps, animation `none`, no 3D button. No WebGL: 3D refused with a translated message, pictures stay. 360px: no sideways scroll. | All 21 sub-checks ok: idle `pose-breathe`, 0 three.js requests before the click, 6/6 poses preloaded; wave `pose-rock`, jump `pose-jump`, dance `pose-sway`, dombyra `pose-rock-soft` + notes `pose-note`, football `pose-kick`; idle again after 2.7 s; reset → idle; Enter → wave, live "Mini-me waves at you."; 3D on: canvas, `aria-pressed=true`; 3D off: canvas removed, pictures back; KK alt translated; reduced motion: `animation none`, 3D button hidden; no WebGL: live "The 3D model cannot run here…"; 360px: `scrollWidth`=360, tap → wave. No JS errors. | PASS | auto (headless Chrome) |
| T17b | Int. 6, Int. 8, AC-10, AC-12, AC-07 — Playground usability | 1366px: look at the empty terminal; click its empty area, type `about` + Enter; click the `help` button in the welcome line, then `skills` in the help list; press Enter on the Dombyra pose button; switch to RU; stay still 8 s with #playground in view. Reduced motion: stay still 9.5 s. Phone 360px (KK): tap Jump. | The "$" line sits right under the last output line and moves down with it; the screen scrolls and keeps it visible; a click on the terminal focuses the input (not while selecting text); translated placeholder and a blinking caret; welcome and help commands are buttons that run; only the newest command buttons are in the Tab order; pose buttons print `$ <command>` and change the pose, lime focus ring; idle 8 s → one random pose; none with reduced motion; at 360px the buttons wrap inside the screen. | All 16 sub-checks ok: gap form↔output 6px (the last line's margin) before and after output; placeholder "type help or click a command"; caret `term-blink`; click on empty area → input focused; `about` runs; 9 welcome buttons; help: 15 clickable commands, older buttons `tabindex=-1`; `skills` runs; screen scrolls with "$" visible; Dombyra button (Enter) → `visitor@alikhan:~$ dombyra`, pose dombyra, outline `rgb(202, 255, 56)`; RU "Помахать" + RU placeholder; idle → random pose; reduced motion → stays idle; 360px KK: buttons inside, `scrollWidth`=360, tap → jump. Drag-selecting the welcome text keeps focus on the page (checked separately). No JS errors. | PASS | auto (headless Chrome) |
| T18 | Int. 13–14, AC-15, AC-07 — badge + skill tree | Desktop: focus the badge, Enter, then Space. Focus the "PyTorch" node, then Enter on "NutriScan". Phone 360px: tap the badge; check width and tree layout. **Manual:** drag the badge with a finger on a real phone. | Enter/Space flip the badge and swap `aria-hidden` of the faces; the node shows its description and lights its lines; a project node opens its modal; on a phone the tap flips, the tree is a list, no sideways scroll. | Enter flips (back `aria-hidden=false`), Space flips back; PyTorch → "PyTorch: Обучил модель ResNet-18…", 2 lines lit; Enter on NutriScan → modal "NutriScan". Phone: tap flips, `scrollWidth`=360, SVG lines hidden (list mode). Flip transition `0.4s cubic-bezier(0.2, 0.8, 0.2, 1)` (F-02 fix: ease-out, no overshoot; first run had `0.6s cubic-bezier(0.2, 0.7, 0.2, 1)`); the test now fails on any other value. **Manual (6 Dec):** badge dragged and flipped with a finger on a real iPhone: PASS. | PASS | auto + manual |
| T19 | AC-12 — reduced motion | With `prefers-reduced-motion: reduce`: move the pointer over the hero, scroll through all sections, flip the badge; list running animations. | No running animation or transition; hero avatar does not tilt; badge does not swing; no snow. | 0 running animations/transitions; avatar transform unchanged by the pointer; lanyard rig `transform: none`; no snow canvas. | PASS | auto (headless Chrome) |
| T20 | TR — cache busting after deploy | **Local:** run the CI step "Check cache-busting placeholders". **Live:** read the `?v=` of every CSS/JS URL and of the imports inside `main.js`; compare with `/build-info.json` and the latest commit. | Locally every own CSS/JS URL ends in `?v=dev`; live URLs carry the short hash of the deployed commit; CSS/JS served `no-cache`. | Local: 0 unversioned URLs, 32 × `?v=dev`. Live (re-run 01:55): all CSS/JS `?v=b9c8ca7`, module imports `?v=b9c8ca7`; `build-info.json` commit `b9c8ca7…` = the HEAD at that time (`docs: test plan and review findings`), built 2026-12-05T20:45:06Z; footer "v1.0.0 · b9c8ca7"; CSS `Cache-Control: no-cache`. (First run: everything `390dae2`.) | PASS | auto (grep + headless Chrome) |
| T21 | TR — static checks | `npx html-validate@8 "public/**/*.html"`; `php -l` on every `.php` in `public/` and `tests/` (12 own + 3 PHPMailer + `tests/review-fixes.php`; the server-only `config.php` was skipped). | No validator errors, no PHP syntax errors. | Re-run with PHP 8.3.37: html-validate exit 0, no messages (3 pages); php -l "No syntax errors detected" for all 16 files. | PASS | auto |
| T22 | ~~Int. 15, AC-16 — CTF flags~~ | **Removed.** Capture-the-flag mode was dropped on purpose (finding F-03 rejected): after the Safe Browsing incident, hidden or encoded content could look suspicious to scanners. Int. 15 and AC-16 are out of scope in AGENTS.md. The ID is kept so the other IDs do not change. | — | — | REMOVED | — |
| T23 | TR — performance + best practices | Manual: Chrome DevTools → Lighthouse, mobile, on the live URL, in a private window. | Performance ≥ 90, Accessibility ≥ 95, Best Practices ≥ 95, SEO ≥ 95. | **Manual (6 Dec 02:35):** Lighthouse mobile on the live URL: Performance 91, Accessibility 100, Best Practices 100, SEO 100 (CI also runs Lighthouse via `lighthouserc.json`). | PASS | manual |
| T24 | AC-10 — admin by keyboard + screen reader | Manual: in the admin panel use only Tab/Shift+Tab/Enter: log in, open each tab, edit a project, mark a message read, log out. Optional: NVDA reads the contact errors on the public page. | Every control reachable with a visible focus ring; forms submit with Enter; NVDA announces the error texts. | **Manual (6 Dec 02:42):** keyboard-only pass of the admin panel in Edge with Tab / Shift+Tab / Enter: every control reachable with a visible focus ring. The optional NVDA part was **not run**. | PASS | manual |
| T25 | F-01, F-04, F-08, F-09, F-10, BE — review fixes | Run `tests/review-fixes.php` with the local server: read the MySQL session time zone; insert 3-day-old `rate_limits` rows and a 5-day-old `daily_visitors` row, then send one tracked visit; post to a probe with the live host name and production settings (debug off) from `Origin: http://localhost`; check `is_safe_url()` with 7 URLs; check the admin layouts for a favicon link. | Session zone `+05:00` (NOW − UTC = 300 min); all old hash rows gone after one visit; localhost origin → 403 on the live host name, own origin allowed; `//x`, `/\x`, `http://`, `javascript:` rejected, `https://…` and `/img/…` accepted; both admin layouts link `/icons/icon-192.png`. | F-01: `+05:00`, 300 min, newest message `created_at` 2026-12-06 01:39:01 (Almaty, matches the T09 run). F-04: 3 old rows inserted, 0 left after one visit (204). F-08: live host + `Origin: http://localhost` → 403, live host + own origin → 200, local host + localhost → 200. F-09: 7/7 URLs as expected. F-10: 2/2 layouts, icon file exists. | PASS | auto (PHP CLI + local server) |

## Manual results (6 December 2026, Asia/Almaty)

1. **T09** PASS: live messages found in admin → Messages.
2. **T10** PASS: live email notification arrived. Broken SMTP password: not run on the live site (local fake-SMTP tests in Prompt 4b only).
3. **T12** PASS (02:30): LinkedIn link opens in a normal browser.
4. **T13** PASS: certificate issued by ZeroSSL ECC DV SSL CA 2 (checked on the phone).
5. **T14** PASS: correct login on the live site. 30-minute idle logout: **NOT TESTED** (no time).
6. **T16** PASS: live visits counted in admin → Stats.
7. **T18** PASS: badge drag and flip with a finger on a real iPhone.
8. **T23** PASS (02:35): Lighthouse mobile 91 / 100 / 100 / 100. **T24** PASS (02:42): admin keyboard-only pass in Edge; the optional NVDA part was not run.
9. Browsers: Chrome and Edge on Windows 11, Chrome and Safari on iPhone (iOS). **Firefox was not tested.**

Still to do after deploying: run `node tests/live-check.mjs` again (T20 should show the new commit) and
open an admin page once to confirm the favicon and Almaty times on the live server.

## How the automatic tests were run

The scripts are in [`tests/`](../tests/README.md) (how to install and run them is explained there).
- `npx --yes html-validate@8 "public/**/*.html"` and `C:\xampp\php\php.exe -l <file>` for each PHP file (T21).
- Local server: `C:\xampp\php\php.exe -S localhost:8000 -t public` with local MySQL.
- `tests/e2e.mjs` (`puppeteer-core`, headless Chrome, fresh profile per test): T01–T09, T11, T14–T19 (with T17b).
- `tests/link-check.mjs`: T12. `tests/live-check.mjs` (headless Chrome on the live site): T13, T20.
- `tests/review-fixes.php` (PHP CLI): T25.
- Side effects: each run of T09 adds a test message to the local `messages` table; T14 locks the local admin
  login for 15 minutes; T25 adds one unique visitor to today's local stats (its test rows are deleted).
