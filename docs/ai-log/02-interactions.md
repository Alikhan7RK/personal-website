# 02 · Interactions (Prompt 2)

- **Date and time:** 2026-12-04, 21:21 (Asia/Almaty, UTC+5)
- **Tool:** Claude Code in VS Code
- **Model:** Claude Opus 5.5 (`claude-opus-5-5`)
- **Mode:** Auto

## Prompt

```
Prompt 2 of PROMPTS.md: interactions and motion. Follow AGENTS.md (interactions 1-7 and 9-12) and
read docs/design/canvas/README.md first; use the canvas boards (Main, Terminal, Addons, Claps) and
docs/design/prototype-scroll.html for BEHAVIOUR only, not their layout, fonts or text.
Small fix first: Kazakh "GitHub-та көру" -> "GitHub-та ашу".

Build in public/assets/js/effects.js (keep initMenu), terminal.js and sound.js, loaded from main.js:
1. Hero: avatar tilts toward the pointer (max ~10deg, smooth easing), floating tags bob gently,
   sparkles rotate slowly.
2. Header: sticky with blur; animated underline on links; the link of the section in view gets
   aria-current; side-dot navigation on desktop (≥850px) that does the same; thin lime scroll-progress
   bar at the top; smooth scrolling to sections.
3. Reveal on scroll: section headings, cards, timeline items and polaroids fade and slide in once
   (IntersectionObserver, small stagger), never hiding content if JS fails.
4. Polaroids: straighten and lift on hover/focus (already in CSS; keep it smooth).
5. Terminal (terminal.js): commands help, about, skills, projects, education, hobbies, contact,
   lang kk|ru|en, theme (3 colour themes), clear, dombyra, marathon; replies from the i18n files,
   switch language with onLangChange; Up/Down history; output via createElement/textContent;
   unknown command -> translated message. The ">_" header button and the Konami code
   (↑↑↓↓←→←→BA) scroll to the terminal and focus its input; never steal keys while typing in a field.
6. Sound (sound.js): toggle OFF by default, tiny Web Audio clicks on buttons and terminal Enter,
   remembered in localStorage, aria-pressed updated and translated label.
7. Live status pill in the header: Almaty time (Asia/Almaty), updated every minute, plus a playful
   status by hour and weekday, always worded as a guess ("probably at KBTU", "probably coding",
   "probably asleep"), translated. On phones it goes into the mobile menu.
8. Lime text selection (::selection) and a small toast "Copied from alikhan-ryskulov.wuaze.com" when
   the visitor copies text (do not change what is copied), translated, auto-hides.
9. December snow over the hero: light canvas layer, pointer-events none, only in December, pauses
   when the hero is off-screen or the tab is hidden.
Everything is disabled with prefers-reduced-motion, works with keyboard and touch, causes no
horizontal scroll, and stays smooth (use transform/opacity and requestAnimationFrame; no layout
thrashing). Check AC-01, AC-07, AC-10 and AC-12 in headless Chrome at 1366px and 360px and report.

AI log: create docs/ai-log/02-interactions.md with title "02 · Interactions (Prompt 2)", date and time
(Asia/Almaty, UTC+5), tool and exact model, mode (Auto), this prompt word for word in a code block,
your full response and the files changed.
When everything passes, commit with a Conventional Commit message and push.
```

## Response

Prompt 2 is done, committed and pushed. Every check passed in headless Chrome at 1366px and 360px, and one real bug in the mobile menu turned up and is fixed.

**Commit:** `b9940a4 feat: scroll effects, terminal, status pill, snow and sound toggle` → pushed to `origin/main` (`81f92eb..b9940a4`). This AI log goes in a separate commit, `docs: add prompt 2 AI log`, so it can include the hash above.
- The push starts `.github/workflows/deploy.yml`. I can't see the run from here (the `gh` CLI isn't installed), so please check the Actions tab on GitHub.
- Git Bash couldn't verify GitHub's SSL certificate, so I pushed with `git -c http.sslBackend=schannel` (Windows' own certificate store) for that one command. I didn't change your Git config. To make it permanent, run `git config --global http.sslBackend schannel`.

**Headless Chrome results** (57 checks for Prompt 2 plus the 26 Prompt 3 checks again, all passing; real key presses, mouse moves, touch taps and copy)

| Area | What was checked | Result |
|---|---|---|
| **AC-01** | `lang kk` in the terminal switches the site: `html lang`, title, status pill, sound label, side-dot labels and their `aria-label`. The whole terminal log (help, error lines, the reply) is redrawn in Kazakh. `projects` lists the Kazakh project titles. The RU button does the same in Russian. The copy toast is translated. | ✅ |
| **AC-07** | No horizontal scroll at 360px in EN, RU and KZ (`scrollWidth` 360, page scrolled to the bottom). The menu opens with Enter (`aria-expanded="true"`), fills the screen with its links on top, and shows the status pill. Esc closes it and returns focus. Tapping ">_" in the menu closes it and focuses the terminal. Terminal output and the toast fit at 360px. At 850–1440px the header stays on one row without overlaps in all 3 languages. | ✅ |
| **AC-10** | Tab order: skip link → logo → 7 links → sound → ">_" → KZ/RU/EN, with a visible lime outline. Enter on "Sound off" turns it on. Enter on ">_" scrolls to the terminal and focuses the input. The Konami code focuses the terminal from the page but is ignored while typing in the contact form. Up/Down history works. A polaroid straightens and lifts on keyboard focus. A side dot shows its label on focus, and Enter jumps to the section. | ✅ |
| **AC-12** | With `prefers-reduced-motion: reduce`: no tilt (`transform: none`), no tag bob, no sparkle spin, no status-dot pulse, no snow canvas, 0 of 47 reveal items hidden, `scroll-behavior: auto`, transitions 0s. ">_" still works (instant jump). | ✅ |
| Other | Tilt follows the pointer (max 10deg, eased). The snow moves while the hero is visible and stops when it is off-screen. Reveal: items are hidden below the fold and appear once in view. `aria-current` is on the header link and the side dot of the section in view; at the bottom Contact is current. The progress bar is `scaleX(1)` at the bottom. Copy shows the toast without `preventDefault`, so what is copied doesn't change, and the toast hides after 2.4s. The sound choice survives a reload. Typing `<img src=x onerror=…>` shows as text. No console errors. | ✅ |

**What was built**
1. **Hero** (effects.js + CSS):
   - The avatar circle tilts toward a mouse or pen pointer (not touch), up to 10°, with eased rAF. It reads the rect, then writes the transform, and stops when it settles.
   - The tags bob gently and the sparkles keep rotating.
2. **Header:**
   - Sticky with blur, and a lime underline that grows on hover, focus and for the current section.
   - `aria-current="true"` follows the section in view, on the header links and on the new side dots (≥850px, with labels on hover or focus).
   - A 3px lime progress bar at the top, and smooth scrolling.
3. **Reveal:**
   - Headings, cards, timeline items, polaroids and other blocks fade and slide in once, with a 70ms stagger. Project cards reveal on their first render only.
   - The `.reveal` class is added by JS, so if JS fails nothing is hidden.
   - It uses the CSS `translate` property, so it never fights the hover transforms.
4. **Polaroids:** they can get keyboard focus (`tabindex="0"`) and straighten and lift on focus as well as hover.
5. **Terminal** (terminal.js):
   - Commands: `help, about, skills, projects, education, hobbies, contact, lang kk|ru|en, theme lime|amber|cyan, clear, dombyra, marathon`.
   - Replies come from the i18n files, reusing the existing about, education and life keys where possible. Course names stay in English, and `projects` uses the loaded project data.
   - Every log entry is stored as a function, so a language switch redraws the log in the new language.
   - Also: Up/Down history, a translated "Command not found" message, the theme saved in localStorage, and output built only with `createElement`/`textContent`.
6. **Sound** (sound.js):
   - Off by default. The `AudioContext` is created only after the visitor turns sound on.
   - A tiny click on buttons, a two-note "enter" in the terminal, and a few plucked notes for `dombyra`.
   - The choice is saved in localStorage.
   - The button keeps one accessible name ("Sound" / "Звук" / "Дыбыс") with `aria-pressed`, and the visible text says on/off.
7. **Status pill:**
   - "Almaty 21:15 · probably coding", in Asia/Almaty time, updated on the minute.
   - Guesses by hour and weekday: asleep (before 7), waking up (7–9), at KBTU (weekdays 9–17), at the gym (weekdays 17–19), playing football (Saturday daytime), out for a run (Sunday daytime), coding (from 19). All are worded "probably", and the gym, football and running guesses come from the hobbies in content.md.
   - It sits in the header at ≥1280px and in the mobile menu on phones. It's hidden at 850–1279px, where the header has no room.
8. **Selection and copy:** lime `::selection`, and a `role="status"` toast "Copied from alikhan-ryskulov.wuaze.com", translated, which hides after 2.4s.
9. **Snow:**
   - A canvas behind the hero content, only in December (Almaty time).
   - `pointer-events: none`, about 1 flake per 14px of width (max 90), DPR capped at 2.
   - Pauses when the hero is off-screen (IntersectionObserver) or the tab is hidden, and is never created with reduced motion.

**Fixes**
- Kazakh "GitHub-та көру" → "GitHub-та ашу".
- **A Prompt 1 bug I found:** `backdrop-filter` on the header made it the containing block of the `position: fixed` mobile menu. The open menu was squeezed into the 64px header, and its links sat behind the hero. I moved the blur to `.site-header::before`, and the test now checks that the open menu fills the screen with its links on top. Earlier tests only checked `aria-expanded`, which is why this slipped through.

**Decisions to know about**
- **Canvas boards, behaviour only:** I left out their commute/Talgar/bus statuses, Stratify, `[YOUR EMAIL]` and the hidden `sudo` commands. I also skipped Tab-completion in the terminal, because Tab must keep moving keyboard focus.
- **Theme names:** `lime` (default, our accent), `amber` and `cyan`, instead of the board's green/amber/blue.
- **Side dots:** a second `<nav>` labelled "Sections", so screen-reader users can tell it apart from the main menu.

**Files changed**
- `public/assets/js/effects.js` (initMenu kept; nav state, progress, reveal, tilt, status, toast, snow)
- `public/assets/js/terminal.js` (new)
- `public/assets/js/sound.js` (new)
- `public/assets/js/main.js` (loads the new modules)
- `public/assets/js/projects.js` (`getProjects()` and a `projects:rendered` event)
- `public/index.html` (progress bar, status pill, side dots, toast, focusable polaroids, sound button without `data-i18n`)
- `public/assets/css/site.css` (all of the above, plus the header blur fix)
- `public/i18n/en.json`, `ru.json`, `kk.json` (status, toast, terminal, sound, side-dot keys; 184 keys, identical in all three)
- `docs/ai-log/02-interactions.md` (new, this log)

**Please double-check these phrases**
- KZ: "шамасы, код жазып отыр" and the other status guesses, "Домбыра — қазақтың ұлттық ішекті аспабы.", "Мәреге жеттім! Чип уақыты 2:25:48.", "чит-код қабылданды. Терминал сіздің қолыңызда.", "alikhan-ryskulov.wuaze.com сайтынан көшірілді".
- RU: "наверное, пишет код" and the other status guesses, "Финишировал! Чистое время 2:25:48.", "Скопировано с alikhan-ryskulov.wuaze.com".

**To check in the browser:** move the mouse over the hero and watch the avatar tilt and the snow fall. Scroll, and watch the underline, side dots and progress bar follow you. Press ">_", type `help` then `theme amber`, and use Up/Down. Type ↑↑↓↓←→←→BA on the page. Turn the sound on and type `dombyra`. Copy some text to see the toast. Open the menu at 360px.

## Files changed

- `public/assets/js/effects.js`
- `public/assets/js/terminal.js` (new)
- `public/assets/js/sound.js` (new)
- `public/assets/js/main.js`
- `public/assets/js/projects.js`
- `public/index.html`
- `public/assets/css/site.css`
- `public/i18n/en.json`, `public/i18n/ru.json`, `public/i18n/kk.json`
- `docs/ai-log/02-interactions.md` (new, this log)
