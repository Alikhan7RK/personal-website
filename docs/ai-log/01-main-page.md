# 01 · Main page (Prompt 1)

- **Date and time:** 2026-12-04, 20:37 (Asia/Almaty, UTC+5)
- **Tool:** Claude Code in VS Code
- **Model:** Claude Opus 5.5 (`claude-opus-5-5`)
- **Mode:** Edit automatically

## Prompt

```
Prompt 1 of PROMPTS.md: build the main page. Follow AGENTS.md exactly and do Prompt 1 as written in
PROMPTS.md (one scrolling page public/index.html with #home #projects #about #education #life
#playground #contact, public/assets/css/site.css, and all texts in public/i18n/en.json, ru.json, kk.json).

Key points:
- Dark theme and layout from docs/design/ui-desktop-*.png and ui-mobile.png. Every word from content.md.
- Header: logo "AR." (lime dot), 7 section links, KZ / RU / EN buttons for the existing i18n.js, a sound
  toggle button and a ">_" button (logic comes later), mobile menu button with aria-expanded.
- #home: eyebrow, big name (second line outlined), tagline, "Explore my work" (lime) + "About me",
  img/avatar-hero.webp in a thin circle, floating tags, sparkles, scroll hint.
- #projects: heading, empty card grid and modal containers (projects.js fills them in Prompt 3).
- #about: bio, facts grid, skill chips, img/avatar-sitting.webp, and empty containers for the lanyard
  badge and skill tree (filled in Prompt 3b).
- #education: timeline (KBTU 2024-2028, Lyceum No. 8 Talgar 2013-2024), grouped subjects, currently
  studying, experience.
- #life: 3 achievement cards, 4 polaroids (marathon-finish, football-stadium, brooklyn-bridge,
  alikhan-lake "Summer 2025"), hobby chips, future plans.
- #playground: terminal markup (title bar, output with aria-live, input form) and a box showing
  img/avatar-arms-crossed.webp for now.
- #contact: "Let's connect", links (email, GitHub, LinkedIn, Telegram), the form contact.js expects
  (name, email, message, hidden honeypot "website", error slots, status line), the privacy statement.
- Footer: © 2026 Alikhan Ryskulov, link to how-built.html, build-info span, back-to-top.
- All visible text, alt texts, aria-labels, title and meta description in the 3 JSON files (same keys,
  only keys the code uses). Natural Russian and Kazakh. English stays in the HTML as no-JS fallback.
- No inline scripts, no style="" attributes, no onclick (strict CSP). No external fonts or CDNs.
- Translation fixes: in Russian texts use "с напарником" instead of "товарищем по команде" (also in
  setup/seed-projects.sql and public/data/sample-projects.ru.json).

When done: list the files, tell me how to open it with Live Server (root folder public/), and list any
Kazakh or Russian phrases I should double-check.

AI log (this is my "exact initial prompt" for the report): create docs/ai-log/01-main-page.md with
title "01 · Main page (Prompt 1)", date and time (Asia/Almaty, UTC+5), tool and exact model, mode
(Edit automatically), this prompt word for word in a code block, your full response, and the list of
files created or changed. Do not shorten or rewrite the prompt or the response.
```

## Response

The main page is built: one scrolling page with all 7 sections, the dark design from the mockups, and all text in KZ / RU / EN.

**What I checked**
- `npx html-validate public/index.html` passes with no errors.
- There are no `<script>` blocks, `style=""` attributes or `onclick` in the page.
- All three JSON files have exactly the same keys. Every `data-i18n` key in index.html, how-built.html and 404.html, and every `t()` key in the JS, exists in them.
- Headless Chrome screenshots:
  - 1366×768: the name, avatar, tagline, buttons and language switch all fit without scrolling (AC-03).
  - 360px: no horizontal scroll in KZ, RU or EN (`scrollWidth` 358). Kazakh letters display correctly.

**What's in the page**
- **Header:**
  - Sticky and blurred, with "AR." (lime dot), the 7 section links and KZ / RU / EN buttons for the existing i18n.js.
  - "Sound off" (`aria-pressed="false"`, no logic yet) and ">_".
  - Below 850px the links move into a full-screen menu opened by a button with `aria-expanded`.
- **#home:**
  - Eyebrow pill, the two-line name (the second line outlined, and in Cyrillic for RU and KZ) and the tagline.
  - A lime "Explore my work" button and an outlined "About me" button.
  - The avatar in a thin lime circle, the 4 floating tags, 3 sparkles and the "Scroll ↓" hint.
- **#projects:** eyebrow "01 / Selected work", heading, an empty `#project-grid` and an empty `<dialog id="project-modal">`.
- **#about:** bio from content.md and a facts grid (Based in, Focus, Languages, Off-screen). Skill chips: the 13 skills from AGENTS.md item 14. The sitting avatar in a card, and empty `#lanyard-badge` and `#skill-tree` containers.
- **#education:**
  - Lime timeline: KBTU 2024–2028 and Lyceum No. 8, Talgar 2013–2024.
  - 4 subject cards, grouped as in content.md, with one line each and no grades.
  - "Currently studying · Fall 2026" chips and Experience.
- **#life:**
  - 3 achievement cards with lime borders: half marathon, Decentrathon 6.0, IELTS.
  - 4 polaroids with handwritten-style captions: Almaty Marathon, Game day, Brooklyn Bridge, Summer 2025.
  - 7 hobby chips and the 3 future plans.
- **#playground:**
  - Terminal markup: title bar `visitor@alikhan:~`, an output area (`role="log"`, `aria-live="polite"`) and a form with a labelled input and a "Run" button.
  - A stage box showing avatar-arms-crossed.webp.
- **#contact:**
  - A big "Let's connect." heading, and 4 link rows for email, GitHub, LinkedIn and Telegram.
  - The form contact.js expects: name, email, message, the honeypot `website`, `[data-error-for]` slots linked with `aria-describedby`, and `.form-status` (`role="status"`).
  - The privacy statement from content.md, word for word.
- **Footer:** © 2026 Alikhan Ryskulov, a link to how-built.html, `<span data-build-info>` and "Back to top ↑".

**Decisions to know about**
1. **Mobile menu JS.** AC-07 needs a working menu, so I created a small `assets/js/effects.js` with only `initMenu()`. It opens and closes the menu, closes it on a link click, and closes it with Esc, which returns focus to the button. Prompt 2 will add the other effects to this file. main.js adds a `js` class to `<html>`, so without JavaScript the links simply stay visible.
2. **Projects container id.** I named it `#project-grid`, not `#projects-list`. The current projects.js returns early when `#projects-list` is missing. If it found that id, it would crash on the removed search box and stop the contact form and the footer from loading. Until Prompt 3, the projects section shows only its heading.
3. **">_" button.** It is a link to `#playground`, so it is useful right now. Prompt 2 will make it focus the terminal input.
4. **Polaroids.** The small rotation and a CSS-only hover straighten are already in place. Sparkles rotate slowly. Both are turned off with `prefers-reduced-motion`. Everything else from interactions 1–12 comes in Prompt 2.
5. **Captions.** Content.md gives only "Summer 2025", so I wrote short honest captions: "Almaty Marathon", "Game day", "Brooklyn Bridge".
6. **Contact subtitle.** "Open to internships, projects and good conversations." comes from the contact mockup, not content.md. It matches the internship plan. Change it if you prefer other words.
7. **Old i18n keys stay.** I kept `projects.all`, `showing`, `empty`, `loading`, `error`, `demo`, `code` and `offline_note`, and `footer.privacy` and `footer.install`. projects.js, how-built.html and 404.html still use them, and they go away in Prompts 3 and 5.
8. **how-built.html and 404.html.** They now load the new site.css, so they look half-styled until Prompt 5 rewrites them.
9. **Russian fix.** "с товарищем по команде" → "с напарником" in `setup/seed-projects.sql` and `public/data/sample-projects.ru.json`, the only two places it appeared.

**How to open it with Live Server**
1. In VS Code, open `public/index.html`.
2. Make Live Server serve `public/` as its root. Either add `"liveServer.settings.root": "/public"` to `.vscode/settings.json`, or open the `public` folder itself as the workspace.
   The page loads `/assets/...` and `/i18n/...` with absolute paths, so the root must be `public/`.
3. Right-click → "Open with Live Server" and go to `http://127.0.0.1:5500/`.
4. Try `?lang=kk`, `?lang=ru`, the KZ / RU / EN buttons, and a phone width (DevTools → 360px) with the menu button.

**Please double-check these phrases**

Kazakh:
- "Идеяларды шындыққа айналдыратын дүниелер жасаймын." (tagline)
- "Бағдарламалау / ЖИ / ҚБТУ" (eyebrow for SOFTWARE / AI / KBTU)
- "Ойын алаңы" (Playground) and "Экраннан тыс" (Off-screen)
- "Мен жасап жүрген дүниелер." and "Қызық нәрсені байқап көріңіз."
- "Ресепшн әкімшісі" (front desk clerk), "чип уақыты" (chip time), "Даяшы" (waiter)
- "БАҚ пен өзекті оқиғалар арқылы ағылшын тілі (жоғары деңгей)"
- "Тағылымдамаға, жобаларға және жақсы әңгімеге әрқашан ашықпын."
- The privacy text, especially "...тек мен оларды оқып, жауап беруім үшін сақталады"

Russian:
- "Я создаю то, что превращает идеи в реальность." (tagline)
- "Разработка / ИИ / КБТУ", "Песочница" (Playground), "Вне экрана" (Off-screen)
- "Что я создаю." and "Давайте общаться."
- "Администратор на ресепшене", "чистое время 2:25:48"
- "Продвинутый английский через медиа и актуальные события"
- "Звук выкл."

## Files created or changed

- `public/index.html` (new)
- `public/assets/css/site.css` (new)
- `public/assets/js/effects.js` (new, mobile menu only for now)
- `public/assets/js/main.js` (adds the `js` class and `initMenu`)
- `public/i18n/en.json`, `public/i18n/ru.json`, `public/i18n/kk.json`
- `public/data/sample-projects.ru.json` ("с напарником")
- `setup/seed-projects.sql` ("с напарником")
- `docs/ai-log/01-main-page.md` (new, this log)
