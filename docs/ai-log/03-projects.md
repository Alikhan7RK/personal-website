# 03 · Fixes and projects (Prompt 3)

- **Date and time:** 2026-12-04, 21:06 (Asia/Almaty, UTC+5)
- **Tool:** Claude Code in VS Code
- **Model:** Claude Opus 5.5 (`claude-opus-5-5`)
- **Mode:** Edit automatically

## Message 1: fixes after the Prompt 1 review

```
First, small fixes from my review of Prompt 1:
- Russian: "Давайте общаться." -> "Давайте свяжемся."
- Course names: keep the official English course names in all three languages (they are names from my
  transcript); only the one-line descriptions are translated.
- Kazakh: "Экраннан тыс" -> "Бос уақытта".
- Hero floating tags: replace the emoji icons (globe, pin, note) with small inline SVG icons (football,
  map pin, music note) in the same style as the "</>" tag, aria-hidden.
- The "scroll" hint must line up with the hero text container, not the screen edge.
- The outlined surname must never overlap the avatar: scale the name down on screens 850-1280px wide.
```

## Response 1

I made all six fixes. The page passes html-validate, and I checked the hero in headless Chrome at 850–1920px in all three languages.

**Text**
- **Russian:** the contact heading is now "Давайте свяжемся."
- **Kazakh:** the label "Экраннан тыс" is now "Бос уақытта". Neither old phrase appears anywhere else.
- **Course names:** the 13 completed subjects now stay in their official English names in every language, and only the one-line descriptions are translated. I removed their translation keys from the 3 JSON files and marked the names `lang="en"` so screen readers pronounce them correctly.
  - I also kept the 6 "Currently studying · Fall 2026" chips in English, because they are also course names from your transcript. If you'd rather have them translated, I can put those 6 back.

**Hero**
- **Tag icons:** the emoji are replaced with small outline SVG icons (football, map pin, music note). They use the tag's text colour, are hidden from screen readers, and sit next to the text the same way "</>" does.
- **Scroll hint:** it now starts at the same left edge as the hero text at every screen width.
- **Surname vs avatar:** between 850 and 1280px the name is smaller. "Рысқұлов", the widest version, now stays at least 230px from the nearest tag and the avatar circle. From 1280px up the size is unchanged.

**Files changed:**
- [public/index.html](public/index.html)
- [public/assets/css/site.css](public/assets/css/site.css)
- [public/i18n/en.json](public/i18n/en.json)
- [public/i18n/ru.json](public/i18n/ru.json)
- [public/i18n/kk.json](public/i18n/kk.json)

None of this is committed yet.

**To check:** open the page with Live Server and set the browser window to about 900–1200px wide. Switch KZ, RU and EN to see the hero tags and name, then look at #education and the contact heading in Russian.

## Message 2: Prompt 3

```
Yes, keep the "Currently studying" course names in English too.

Now Prompt 3:
- Rewrite public/assets/js/projects.js for the new design: remove the tag filter, search box, URL state
  and X-From-Cache code; render the projects into #project-grid as the dark cards from
  docs/design/ui-desktop-projects.png (title, short summary, tech tags, arrow button) with the lime ink
  hover from the cursor point (--x/--y), disabled with prefers-reduced-motion.
- Data: /api/projects.php?lang=<current>; if the API is not reachable (Live Server, no PHP), load
  /data/sample-projects.<lang>.json and show a small translated "Demo data" note.
- Card click or Enter opens <dialog id="project-modal">: title, full summary, "My role", tags and a
  "View on GitHub" link (target _blank, rel="noopener noreferrer"); focus moves into the dialog, Esc and
  backdrop close it, focus returns to the card.
- Reload the projects when the language changes (onLangChange).
- Build all DOM with createElement/textContent. Remove i18n keys that are no longer used.
- Check AC-05, AC-06, AC-10 with headless Chrome at 1366px and 360px and tell me the results.

AI log: create docs/ai-log/03-projects.md with title "03 · Fixes and projects (Prompt 3)", date and time
(Asia/Almaty, UTC+5), tool and exact model, mode (Edit automatically). Include BOTH of my messages in
this conversation word for word (the fixes message and this one), each followed by your full response,
and the list of files changed.
```

## Response 2

Prompt 3 is done. The projects section now renders the dark cards and the details modal, and all the checks you asked for pass in headless Chrome at 1366px and 360px.

**Headless Chrome results** (real key presses, mouse clicks and a touch tap through the DevTools protocol; the test server has no PHP, so the demo JSON was used)

| Check | 1366px | 360px |
|---|---|---|
| AC-05: 4 cards, each with title, short summary, role and tech tags | ✅ | ✅ (one column) |
| AC-06: modal link "View on GitHub" → the right repo, `target="_blank"`, `rel="noopener noreferrer"` | ✅ | ✅ |
| AC-10: Tab reaches the card, with a visible lime outline | ✅ | – |
| AC-10: Enter (and Space) opens the modal, and focus moves to its close button | ✅ | – |
| AC-10: Tab and Shift+Tab stay inside the modal | ✅ | – |
| AC-10: Esc closes it, and focus returns to the same card | ✅ | – |
| A click anywhere on a card opens it; a backdrop click closes it and returns focus; a click inside the modal keeps it open | ✅ | tap opens, modal fits (322px wide) |
| AC-01: switching to RU with the modal open re-renders it in Russian; cards and the demo note reload in RU and KZ | ✅ | ✅ |
| AC-07: no horizontal scroll | ✅ | ✅ (`scrollWidth` 360) |
| AC-12: with reduced motion there is no lift, no ink and `--x`/`--y` is not set | ✅ | – |
| No console errors | ✅ | ✅ |

**What changed**
- **[projects.js](public/assets/js/projects.js), rewritten:**
  - The tag filter, search, URL state and `X-From-Cache` code are gone.
  - The page loads `/api/projects.php?lang=…`. If that fails or doesn't return JSON (Live Server serves the PHP file as plain text), it loads `/data/sample-projects.<lang>.json` and shows the translated "Demo data" note.
  - When you switch language quickly, older answers are ignored.
  - Everything is built with `createElement` and `textContent`.
- **Cards:**
  - Each card shows the title, the first sentence of the summary, the role, up to 3 tech tags (then "+N"), and the round arrow, which turns lime on hover or focus.
  - The title is a real `<button>` stretched over the whole card, so a click anywhere works and keyboard users get a native button.
  - The ink is a soft lime circle that grows from the cursor point (`--x`/`--y`, set with `style.setProperty`, which the CSP allows). The ink and the lift only run with `prefers-reduced-motion: no-preference`.
- **Modal:**
  - Native `<dialog>` with `showModal()`, labelled by its title. It has a close button (×), the full summary, "My role: …", all tags and a white "View on GitHub" button.
  - Clicking the backdrop or pressing Esc closes it, and focus returns to the card.
  - I added a small Tab trap, because native `<dialog>` lets Tab leave to the browser toolbar.
  - If you switch language while it's open, it re-renders in the new language.
- **i18n:**
  - Removed: `projects.all`, `showing`, `empty`, `demo`, `code` and `offline_note`.
  - Added: `projects.demo_note`, `role`, `github` and `close`.
  - All three files have the same 146 keys. Every key is used, and no used key is missing.
- **Course names:** the "Currently studying" chips stay in English, as you confirmed. That was already done in the fixes round.

**Decisions to know about**
1. **Role on the cards.** The mockup cards show no role, but AC-05 says the cards must show it. Each card has a small lime "My role: …" line with the role text up to the first dash or semicolon, e.g. "Sole developer", "Lead developer" or "Team member". The modal shows the full role.
2. **Short summary.** The data has only one summary, so the card shows its first sentence and the modal shows all of it. That keeps the database and the seed file the same and adds no new text.
3. **`url` (demo link).** All 4 projects have `url: null`, so the modal shows only the GitHub link. If you later set a demo URL in /admin, it won't appear yet. Tell me if you want a "Live demo" button.
4. **docs/ARCHITECTURE.md.** I updated only the projects.js row and the old "offline / X-From-Cache" line. Other parts of that file still describe the older plan (claps, PWA), so it needs a full refresh later.

**Files changed**
- `public/assets/js/projects.js` (rewritten)
- `public/index.html` (the `#projects-note` demo note)
- `public/assets/css/site.css` (cards, ink hover, modal)
- `public/assets/js/i18n.js` (comment examples only)
- `public/i18n/en.json`, `ru.json`, `kk.json` (projects keys)
- `docs/ARCHITECTURE.md`
- `docs/ai-log/03-projects.md` (new: both your messages word for word, each followed by my full response)

**To check:** open the page with Live Server and scroll to Projects. Move the mouse over a card, press Tab, Enter and Esc, click the dark backdrop, switch KZ/RU/EN with the modal open, and try DevTools at 360px. Nothing is committed yet; a suggested message is "feat: project cards with ink hover and accessible modal".

Please double-check these new phrases:
- RU: "Демо-данные: на живом сайте проекты загружаются из базы данных.", "Смотреть на GitHub"
- KZ: "Демо деректер: нақты сайтта жобалар дерекқордан жүктеледі.", "GitHub-та көру", "Менің рөлім"

## Files changed

Message 1 (fixes):
- `public/index.html` (SVG tag icons, course names in English with `lang="en"`)
- `public/assets/css/site.css` (tag icons, scroll-hint position, smaller name at 850–1280px)
- `public/i18n/en.json`, `public/i18n/ru.json`, `public/i18n/kk.json` (text fixes, course-name keys removed)

Message 2 (Prompt 3):
- `public/assets/js/projects.js` (rewritten)
- `public/index.html` (`#projects-note` demo note)
- `public/assets/css/site.css` (project cards, ink hover, modal)
- `public/assets/js/i18n.js` (header comment examples only)
- `public/i18n/en.json`, `public/i18n/ru.json`, `public/i18n/kk.json` (projects keys)
- `docs/ARCHITECTURE.md` (projects.js row and the no-API fallback line)
- `docs/ai-log/03-projects.md` (new, this log)
