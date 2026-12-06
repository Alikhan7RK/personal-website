# AGENTS.md: instructions for AI coding agents

## Project
Personal portfolio of Alikhan Ryskulov (KBTU Software Engineering, TSIS #01).
Live URL: https://alikhan-ryskulov.freedev.app (InfinityFree free plan: Apache + PHP 8 + MySQL, FTP only,
no Node/Python server, no SSH, no cron, no PHP mail()).
Deadline: 6 December 2026, 23:59. Prefer simple, working code over clever code.

## Repository layout
```
public/                 deploy root = htdocs on InfinityFree (only this folder is uploaded)
  index.html            ONE scrolling page: #home #projects #about #education #life #playground #contact
  how-built.html        "How this site is built" page
  404.html              not-found page
  .htaccess             HTTPS, security headers + strict CSP, caching, blocks api/config.php, 403+404 → 404.html
  robots.txt, sitemap.xml, icons/ (favicon, og-image.png)
  assets/css/site.css   all styles
  assets/js/            main.js (entry, loads modules below) + one module per feature
    i18n.js             EXISTS: data-i18n / data-i18n-attr, ?lang → localStorage → browser → en; t(), onLangChange()
    projects.js         EXISTS: fetches /api/projects.php?lang=; adapt rendering to the card + modal design;
                        REMOVE its tag filter, search box and URL state (dropped feature)
    contact.js          EXISTS: client validation + POST /api/contact.php (honeypot "website")
    track.js            EXISTS: one sendBeacon per page view, skipped for DNT/GPC and on localhost
    build-info.js       EXISTS: shows version + commit from /build-info.json in the footer
    effects.js          NEW: reveal on scroll, header/side-dots/progress bar, hero tilt, ink hover, polaroids
    about.js            NEW: #about lanyard badge (13) and skill tree (14)
    terminal.js         NEW: Playground terminal
    sound.js            NEW: sound toggle (Web Audio clicks, off by default)
    pose-avatar.js      Playground mini-me: real pose pictures (img/poses/), 3D button loads avatar3d.js
    avatar3d.js         optional 3D mini-me with three.js (only loaded from the 3D button)
    vendor/             three.module.min.js + three.core.min.js + three-LICENSE.txt (the only front-end library)
  i18n/en.json ru.json kk.json   all UI text (same keys in all three)
  data/                 sample-projects.en.json, .ru.json, .kk.json: demo projects for Live Server
                        (same format as /api/projects.php?lang=; same data as setup/seed-projects.sql)
  img/                  WebP photos and avatar cutouts (EXIF removed)
  audio/dombra.mp3      2.5 s dombyra clip for the Playground "dombyra" command (CC BY-SA 4.0, credit in README
                        and how-built.html); played by sound.js only after a click/Enter, never on the idle pose
  api/                  PHP JSON endpoints: _lib.php, _notify.php, projects.php, contact.php, track.php,
                        config.example.php; lib/phpmailer/ (PHPMailer 6.x + LICENSE, blocked from the web)
                        (config.php exists only on the server and locally; it is git-ignored)
  manage-igmaolxq/      private PHP admin panel (path = ADMIN_PATH in api/_lib.php): login, projects CRUD,
                        messages, stats. noindex; never link to it from public pages or robots.txt
  setup/hash.php        one-time password-hash helper (never deployed by CI)
setup/schema.sql, setup/seed-projects.sql   database tables + the 4 projects (seed is the only place projects are inserted)
docs/                   design mockups (docs/design), ADRs (docs/adr), architecture notes, AI log,
                        test plan (docs/test-plan.md), review findings (docs/review-findings.md)
tests/                  automatic checks for the test plan (headless Chrome, link check, PHP review-fix checks)
.github/workflows/deploy.yml   checks + FTP deploy on push to main
content.md              THE source of truth for every fact on the site
```

## Source of truth and honesty
- Every fact comes from content.md (projects come from the database, seeded from setup/seed-projects.sql).
  Never invent, exaggerate or add claims. He is an "Information Systems student", never "Software Engineer".
- If something is missing, leave a visible TODO and tell the user; do not make it up.
- Never publish grades, GPA, student ID, date of birth, phone, address or certificate files.
- His name in Kazakh is "Алихан Рысқұлов", in Russian "Алихан Рыскулов".

## Visual design (docs/design/)
- Dark theme everywhere. Palette: background #0f0f0f, sections #111111 / #161616, cards #1c1c1c with 1px
  border #2a2a2a, text #f5f4f0, muted #a3a3a3, accent lime #caff38 (dark text on lime fills). WCAG AA contrast.
- Type: system font stack; huge headings weight 800-900, tight letter-spacing; ui-monospace for small
  uppercase eyebrow labels ("01 / SELECTED WORK", number in lime).
- References: docs/design/ui-desktop-*.png, ui-mobile.png, ui-languages.png (high-fidelity, Gemini),
  prototype-scroll.html (interactions), mockup-*.webp, avatar-3d-*.png (3D concept).
  Mockups define LOOK AND LAYOUT ONLY: their text is partly wrong. If a mockup is light, keep its layout
  and use the dark colours.

## Interactions (all disabled with prefers-reduced-motion; all keyboard and touch friendly)
1. Hero: big name (second line outlined), img/avatar-hero.webp tilting toward the pointer, floating tags
   (</> CODE, FOOTBALL, ALMATY · KZ, DOMBYRA), slowly rotating sparkles.
2. Sticky blurred header with the 7 section links, KZ/RU/EN switch and sound toggle; active link follows the
   section in view (aria-current); side-dot navigation on desktop; thin lime scroll-progress bar.
3. Reveal on scroll (IntersectionObserver).
4. Project cards: hover lift + lime "ink" circle from the cursor point (--x/--y); click/Enter opens an
   accessible modal (role="dialog", focus trap, Esc/backdrop close, focus returns) with description,
   my role, tech tags and the GitHub link.
5. Life: polaroid photo cards, slightly rotated, straighten and lift on hover/focus, handwritten-style caption.
6. Playground terminal: help, about, skills, projects, education, hobbies, contact, lang kk|ru|en, clear,
   dombyra, marathon, wave, jump, dance, football, reset. Replies from i18n files,
   output via createElement/textContent, aria-live, Up/Down history. The "$" line follows the output; a click
   in the window focuses the input; welcome/help commands and the pose buttons under the avatar run commands
   ([data-term-cmd]); 8 s idle in #playground plays one random pose (not with reduced motion).
7. Sound toggle: OFF by default, tiny Web Audio clicks, never autoplay.
8. Mini-me next to the terminal: 2D pose avatar (img/poses/pose-idle|wave|jump|dance|dombyra|football.webp),
   breathing idle, click/Enter waves, terminal commands swap the pose with a short CSS animation (~2.5 s).
   The three.js 3D model is optional: a "3D" toggle loads it only when pressed; same commands in both modes.

Features extracted from docs/design/canvas/ (behaviour only; build them in our design, see its README):
9.  Live status pill in the header: Almaty time (Asia/Almaty, updates every minute) + a playful status by
    hour and weekday, always worded as a guess ("probably at KBTU", "probably coding", "probably asleep").
10. Lime text selection (::selection) and a small toast "Copied from alikhan-ryskulov.freedev.app" on copy
    (do not change what is copied).
11. Terminal extras: 3 colour themes (command "theme"), focus the terminal from a ">_" header button and with
    the Konami code (↑↑↓↓←→←→BA); never steal keys while the visitor types in a field.
12. December snow over the hero: a light canvas or CSS layer, pointer-events none, only in December,
    off with reduced motion, pauses when the hero is off-screen.
13. Lanyard badge in #about: a KBTU-style ID badge on a strap (avatar, name, "Information Systems",
    github.com/Alikhan7RK) that swings, can be dragged with mouse/touch and flips on click or Enter to a back
    side with the site URL. Keyboard: Enter/Space flips. Not an official KBTU document: no logo, no ID number.
14. Skill tree in #about: nodes in 4 columns (Basics → Tools → Frameworks → Projects) with lines between
    them; hover/focus/click a node highlights its path and shows a short description; each project node
    links to its card in #projects. Skills only from content.md (Python, Java, JavaScript, TypeScript, SQL,
    Git, Linux, Cisco networking, Angular, Django REST Framework, PostgreSQL, PyTorch, YOLO, the 4 projects).
    Built as accessible HTML buttons + an SVG for the lines; works as a plain list on phones.
15. OUT OF SCOPE (dropped on purpose, review finding F-03): capture-the-flag mode (a CTF panel with five
    hidden flags: HTML comment, base64 string, Caesar text, a /vault/ page disallowed in robots.txt, footer).
    After the Google Safe Browsing incident, hidden or encoded content could look suspicious to scanners.
    Do NOT build it: no hidden flags, no encoded strings, no /vault/ page, no robots.txt trap.

## Back end rules (PHP + MySQL)
- PDO prepared statements only (ATTR_EMULATE_PREPARES = false); utf8mb4 everywhere.
- Output: textContent in JS, htmlspecialchars (e()) in PHP. Never innerHTML with data.
- Public POST endpoints check same origin and use the rate limiter in _lib.php.
- Admin: password_hash/password_verify, session_regenerate_id on login, HttpOnly + SameSite=Strict cookie,
  CSRF token on every form, 30-minute idle timeout, 5 login attempts per 15 minutes.
- Stats: no cookies, no IP stored; daily-salted SHA-256 visitor hash deleted after 2 days; skip DNT/GPC.
- Contact messages are stored in MySQL FIRST and read in the admin panel. Optional email notification (PHP mail() is
  blocked on the free plan): Gmail SMTP via PHPMailer, only when notify_enabled is true in config.php; a failed
  send is only written to the PHP error log (no secrets) and the visitor still sees success.
- Secrets live only in public/api/config.php (git-ignored, blocked by .htaccess, never uploaded by CI).

## Tech rules
- Plain HTML5, CSS, vanilla JS ES modules, no build step, no npm runtime deps, no CDNs, no external fonts.
  The only libraries: three.js (front end), vendored in public/assets/js/vendor/ with its MIT licence, and
  PHPMailer 6.x (back end, contact-message email via Gmail SMTP), vendored in public/api/lib/phpmailer/
  with its LGPL-2.1 licence (no Composer; /api/lib/ is blocked from the web in .htaccess).
- Semantic HTML, one h1 per page, skip link, alt text on every image, visible :focus-visible.
- Mobile-first, breakpoints 580px and 850px, no horizontal scroll at 360px.
- CSP in .htaccess stays strict ('self' only): no inline scripts, no inline style="" attributes,
  no onclick= attributes. Put everything in files.
- Images: WebP with width/height, loading="lazy" below the fold.
- Cache busting: every own CSS/JS URL ends in `?v=dev` (HTML/PHP links AND module imports, e.g.
  `from './i18n.js?v=dev'`, always the same suffix so a module is never loaded twice). The deploy job
  stamps the commit into it; CI fails on an unversioned URL. CSS/JS are served no-cache (revalidate);
  only images and assets/js/vendor/ (three.js, unversioned) keep a long cache.
- UTF-8 everywhere; Kazakh letters (ә, ғ, қ, ң, ө, ұ, ү, һ, і) must display correctly.

## Commands
- Local (front end only): VS Code Live Server with public/ as the root folder. When /api is not reachable,
  projects load from public/data/sample-projects.<lang>.json (en, ru, kk), so they switch language too.
  If you change a project, update setup/seed-projects.sql AND all three sample files.
- Local (full): XAMPP/Laragon → create DB, run setup/schema.sql then setup/seed-projects.sql,
  copy public/api/config.example.php → config.php, then: php -S localhost:8000 -t public
- Checks: npx html-validate "public/**/*.html"; php -l on every .php; Lighthouse in Chrome DevTools.
  `npm run check:php` lints every .php in public/ and works in PowerShell, cmd and Git Bash (needs php on PATH).
- Deploy: push to main → GitHub Actions (check job, then FTP upload of public/ to /alikhan-ryskulov.freedev.app/htdocs/).

## Conventions
- Lowercase-with-dashes file names. JSON keys section.item (hero.title, terminal.help).
- Small commits, Conventional Commits style ("feat: add terminal", "fix: focus trap in modal").
- No unused code, no lorem ipsum, no placeholder links, no secrets in git.
- After finishing a task, list changed files and how to check them.

## Acceptance criteria (must stay true)
- AC-01 Switching KZ/RU/EN changes all text (terminal, modal, form errors, projects from the API), html lang, title.
- AC-02 The chosen language is remembered on reload and next visit.
- AC-03 The hero shows name, avatar, tagline and language switch without scrolling on a 1366x768 laptop.
- AC-04 Education shows KBTU, IS 2024-2028, Lyceum No. 8 Talgar, grouped subjects, no grades.
- AC-05/06 Project cards show title, description, role, tech; the modal has a working GitHub link.
- AC-07 No horizontal scroll at 360px; the mobile menu works (aria-expanded).
- AC-08/09 Invalid contact input shows translated errors; a valid message is saved and visible in the admin panel.
- AC-10/11 Full keyboard navigation with visible focus (modal, terminal, admin); meaningful alt text.
- AC-12 With prefers-reduced-motion, no animation, tilt, cursor or 3D motion runs.
- AC-13 The admin panel requires login; wrong password 5 times locks login for 15 minutes; forms reject missing CSRF tokens.
- AC-14 A visit is counted in admin → Stats without any cookie set by our own code.
- AC-15 The lanyard badge and skill tree work with keyboard only and on a phone (the CTF panel is out of scope).
- AC-16 OUT OF SCOPE (CTF mode dropped on purpose, see interaction 15 and docs/review-findings.md F-03).
