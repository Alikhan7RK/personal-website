# 03b · Lanyard badge and skill tree (Prompt 3b)

- **Date and time:** 2026-12-06, 01:01 (Asia/Almaty, UTC+5)
- **Tool:** Claude Code (VS Code extension)
- **Model:** Claude Opus 5.5 (`claude-opus-5-5`)
- **Mode:** Auto
- **Code commit:** `feat: lanyard badge and skill tree`

## Prompt

```
Prompt 3b of PROMPTS.md: AGENTS.md interactions 13 (lanyard badge) and 14 (skill tree) in #about,
in our dark design. Read docs/design/canvas/README.md, then Main.dc.html (badge) and
SkillTree.dc.html for behaviour only. Badge: avatar, name, "Information Systems",
github.com/Alikhan7RK; swings, drag with mouse/touch, click/Enter/Space flips to the back with
alikhan-ryskulov.freedev.app; no KBTU logo, no ID number. Skill tree: 4 columns Basics, Tools,
Frameworks, Projects with SVG lines; hover/focus/click highlights the path and shows a short
description; project nodes scroll to and open the matching project card; plain list on phones.
Skills only from content.md. All text in the 3 i18n files. Off with reduced motion. No inline
scripts/styles. Do NOT open public/api/config.php. Check AC-15, AC-12, AC-01, html-validate,
0 console errors at 1366 and 360 px.
AI log docs/ai-log/03b-badge-skilltree.md (title, date/time Asia/Almaty, tool and model, mode Auto,
prompt word for word, response, files). Commit "feat: lanyard badge and skill tree" and push.
```

## Response

The badge and skill tree are built in #about. All 68 headless Chrome checks pass at 1366px and 360px, with
normal and reduced motion, and there are 0 console and CSP errors. html-validate passes. `public/api/config.php`
was not opened.

**Lanyard badge** (left column on desktop, above the tree on phones)
- Front: the avatar (`img/avatar-hero.webp`, already cached from the hero), the name (in the language's
  spelling), "Information Systems", "KBTU · 2024–2028", github.com/Alikhan7RK and a decorative barcode.
  There is no logo and no ID number. The top strip says "AR. · Portfolio pass".
- Back: alikhan-ryskulov.freedev.app, github.com/Alikhan7RK and the line "A personal badge, not an official
  KBTU document".
- It moves like a damped pendulum. It gives a small swing the first time it scrolls into view. You can drag
  it sideways with a mouse or a finger (`touch-action: pan-y`, so a vertical swipe still scrolls the page).
  ←/→ push it. A click, a tap, Enter or Space flips it with a 3D turn. A drag never counts as a click.
  The hidden side has `aria-hidden`, so screen readers read only the side you can see.
- Reduced motion: no swing, no drag rotation and no flip animation. The badge still flips, instantly.

**Skill tree** (4 columns: Basics, Tools, Frameworks, Projects)
- Every skill comes from content.md / AGENTS.md. A line is drawn only where content.md supports it,
  for example Python → PyTorch → NutriScan, or TypeScript + Git → Smart Campus. Java, Linux and Cisco
  networking have no lines because content.md links them to no project.
- The nodes are real `<button>`s in index.html, and about.js draws the SVG lines from their positions
  (they are redrawn on resize and on a language switch).
- Hover or focus lights up everything the node builds on and leads to, and dims the rest. The panel below
  (`aria-live`) shows the type, the name, a short description and "Builds on / Leads to". Clicking a skill
  keeps it highlighted (`aria-pressed`); clicking again or pressing Esc clears it.
- Project nodes (dashed, with →) scroll to their card and open the project modal; closing it puts the focus
  back on the card. `projects.js` got a small `openProject(slug)` export for this.
- Below 850px it becomes a plain grouped list of buttons with no lines.
- Reduced motion: no moving dashes on the lines and no node lift.

**A problem found and fixed while testing:** at 360px the swinging badge stuck out past the right edge
(scrollWidth 453). `#about` now has `overflow-x: clip`. Also, the Kazakh and Russian strip texts were too
long, so they were shortened to "Рұқсатнама" and "Пропуск".

**Checks (headless Chrome via the DevTools protocol, real mouse, touch and key events, local server with
the same CSP; it has no PHP, so the projects came from the demo JSON):**

| Check | 1366 | 360 | 1366 reduced | 360 reduced |
|---|---|---|---|---|
| Badge swings when it comes into view / does not with reduced motion (AC-12) | PASS | PASS | PASS | PASS |
| Mouse or touch drag swings the badge / no movement with reduced motion | PASS | PASS | PASS | PASS |
| A drag does not flip; a click or tap flips (aria-hidden swaps) | PASS | PASS | PASS | PASS |
| Enter and Space flip (AC-15 keyboard) | PASS | PASS | PASS | PASS |
| No flip transition and no line animation with reduced motion (AC-12) | – | – | PASS | PASS |
| Tree: SVG lines at 1366, plain list without lines at 360 | PASS | PASS | PASS | PASS |
| Focus on Python lights up DRF, PyTorch, YOLO, NutriScan, CineTrack, Wildlife | PASS | PASS | PASS | PASS |
| The panel shows the name and description; Enter keeps it selected; Esc clears it | PASS | PASS | PASS | PASS |
| Tab moves to the next node | PASS | PASS | PASS | PASS |
| Enter on NutriScan scrolls to its card and opens the modal; Esc closes it and focus goes back to the card | PASS | PASS | PASS | PASS |
| No horizontal scroll | PASS | PASS | PASS | PASS |

- AC-01: switching EN → RU → KK → EN changes the column titles, the badge name ("Алихан Рыскулов" /
  "Алихан Рысқұлов"), the hint, the panel, the node descriptions, "Cisco networking" and `html lang`. PASS.
- Console and CSP errors: 0. The only failed requests were `/api/projects.php` on the PHP-less test server,
  and the page fell back to the demo JSON, as designed.
- `npx html-validate "public/**/*.html"`: no errors.

**Please double-check these translations:** the RU/KK node descriptions (for example "Дообучил YOLO11n…",
"Нысандарды анықтау үшін…") and the RU/KK badge strip texts.

**How to check it yourself:** open the site, scroll to About. Drag the badge sideways, click it, then Tab
to it and press Enter or Space. Hover over Python in the tree, then press Enter on "NutriScan →". Turn on
"Emulate prefers-reduced-motion: reduce" in DevTools → Rendering: the badge no longer moves but still flips.
At 360px the tree is a list.

## Files changed

- `public/assets/js/about.js` (new): lanyard badge and skill tree
- `public/assets/js/projects.js`: `openProject(slug)` export (scroll to the card and open the modal)
- `public/assets/js/main.js`: loads about.js after the translations
- `public/assets/js/effects.js`: reveal-on-scroll for the badge and the tree
- `public/index.html`: badge and skill-tree markup in #about (replaces the empty slots)
- `public/assets/css/site.css`: badge, strap, flip, tree, lines, phone list, reduced motion, `#about` clip
- `public/i18n/en.json`, `ru.json`, `kk.json`: 41 new `about.*` keys in each
- `docs/ai-log/03b-badge-skilltree.md` (new): this log

---

# Part 2 · Cache busting for CSS and JS

- **Date and time:** 2026-12-06, 01:16 (Asia/Almaty, UTC+5)
- **Tool:** Claude Code (VS Code extension)
- **Model:** Claude Opus 5.5 (`claude-opus-5-5`)
- **Mode:** Auto
- **Code commit:** `fix: cache busting for css and js`

## Prompt

```
Live bug: after deploying 3b, the badge and skill tree show unstyled on
https://alikhan-ryskulov.freedev.app (grey boxes, bullet list, badge front+back text on one line),
because browsers keep the old cached site.css/JS (long cache in .htaccess) with the new HTML.
Fix cache busting properly: add a version query (?v=<short commit or version>) to every CSS and JS
URL in all HTML pages and ES module imports, and update it automatically in the deploy workflow
(e.g. replace a placeholder with the commit SHA during the build step), OR switch css/js to a short
cache with revalidation. Keep long cache only for images and the three.js vendor file.
Then confirm in headless Chrome with a warm cache that new styles load after a deploy.
If it is NOT a cache problem, find the real CSS bug for #about and fix it.
Do NOT open public/api/config.php. Add a note to docs/ai-log/03b-badge-skilltree.md as "Part 2",
commit "fix: cache busting for css and js" and push.
```

## Response

**Diagnosis: it really was a cache problem, not a CSS bug.**
- The live `site.css` is byte-for-byte the same as the new one in git (23 badge rules, last modified
  right after the push). The server was fine.
- HTML is sent with `no-cache`, but `.htaccess` gave CSS and JS a 7-day cache. A returning visitor got the
  new HTML together with last week's `site.css` (no badge or tree rules) and last week's `main.js` (which
  does not load `about.js`). The result was bullet lists, unstyled buttons and the badge's front and back
  text in one line.
- (curl could not read the live HTML or JS, because InfinityFree answers bots with its `aes.js` cookie
  check. That is the host's anti-bot page, not part of this bug.)

**Fix: both options together.**
1. **Version in every URL.** Every CSS/JS URL of our own now ends in `?v=dev`: the 3 HTML pages, the
   admin panel's `admin.css`/`admin.js`, and every ES module import (`from './i18n.js?v=dev'`, also the
   dynamic `import('./avatar3d.js?v=dev')`). All imports of a module use the same suffix, so no module is
   ever loaded twice. The deploy job has a new step, "Stamp asset versions", which replaces `?v=dev` with
   `?v=<7-character commit>` before the FTP upload. Every deploy is therefore a new URL that no browser
   has cached yet. This also fixes visitors who still hold the old 7-day copies of the unversioned URLs.
2. **No-cache with revalidation for CSS/JS.** `.htaccess` now sends `Cache-Control: no-cache` for
   `.css`/`.js`. The browser keeps its copy but asks first, and an unchanged file costs a 304.
   Images keep 30 days. The three.js files keep a 30-day cache through a new
   `public/assets/js/vendor/.htaccess` and are not versioned (three.js imports its own core file by name).
3. **Guard.** A CI step, "Check cache-busting placeholders", fails the build if any `href`/`src` ends in
   `.css"`/`.js"` or if a module import has no `?v=`. AGENTS.md has the rule as well.
   Locally (Live Server) `?v=dev` simply stays as it is.

**Warm-cache check in headless Chrome.** I used one browser profile (so the cache stayed warm) and a local
server that copies the old and the new Apache cache headers, ETag/304 included. I "deployed" four versions
one after another and opened the page normally each time (no hard reload):

| Deploy | What the server log shows | Result |
|---|---|---|
| 1. Site before 3b, old headers | `site.css`, `main.js` 200 | baseline, no badge markup yet |
| 2. 3b as deployed, old headers | **no request** for `site.css`/`main.js` (served from cache) | **bug reproduced:** `list-style: disc`, badge faces `position: static`, badge 1136px wide, tree panel empty |
| 3. This fix, stamped `v=aaaaaaa` | `site.css?v=aaaaaaa`, `main.js?v=…`, `about.js?v=…` 200 | PASS: lists unstyled, faces absolute, badge 220px, tree panel filled |
| 4. Next deploy `v=bbbbbbb` + a test CSS rule | all three 200 with the new version | PASS: the new rule is applied |
| 5. Same deploy opened again | all three **304** | PASS: cheap revalidation, no full download |

0 JS errors. I also re-ran the 68 badge/skill-tree checks from Part 1 on the versioned code: all pass,
with 0 console/CSP errors. html-validate passes, and the workflow YAML parses.

**After this deploy:** visitors whose browser still holds the old unversioned files are fixed at once,
because the new HTML points to `?v=<commit>` URLs. Nobody needs to clear their cache.

## Files changed (Part 2)

- `public/index.html`, `public/how-built.html`, `public/404.html`: `site.css?v=dev`, `main.js?v=dev`
- `public/assets/js/*.js` (all 10 own modules): `?v=dev` on every local import
- `public/manage-igmaolxq/login.php`, `_auth.php`, `public/setup/hash.php`: `admin.css?v=dev`, `admin.js?v=dev`
- `public/.htaccess`: CSS/JS `no-cache` (was 7 days), with a comment explaining why
- `public/assets/js/vendor/.htaccess` (new): 30-day cache for three.js only
- `.github/workflows/deploy.yml`: the "Check cache-busting placeholders" CI step and the "Stamp asset versions" deploy step
- `AGENTS.md`: cache-busting rule
- `docs/ai-log/03b-badge-skilltree.md`: this Part 2
