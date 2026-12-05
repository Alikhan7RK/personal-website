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
