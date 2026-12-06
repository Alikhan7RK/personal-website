# 09 · Real avatar poses in the Playground (Prompt 9)

- **Date and time:** 2026-12-06, 13:10 (Asia/Almaty, UTC+5)
- **Tool:** Claude Code (VS Code extension)
- **Model:** Claude Opus 5.5 (`claude-opus-5-5`)
- **Mode:** Auto
- **Commit:** `feat: real avatar poses in playground`

## Prompt

```
Use my real avatar poses in the Playground. Files: public/img/poses/pose-idle, -wave, -jump,
-dance, -dombyra, -football (.webp, transparent, cut from docs/design/avatar-3d-poses.png).
1. Make a 2D "pose avatar" the main avatar in #playground next to the terminal: it shows
   pose-idle with a gentle breathing bob; click/tap or Enter = wave.
2. Terminal commands wave, jump, dance, dombyra, football swap to that pose with a short CSS
   animation (wave: slight rocking; jump: bounce up with the shadow shrinking; dance: side sway;
   dombyra: gentle rocking + a few floating music notes; football: kick lean + small shake),
   then return to idle after about 2.5 s. reset = idle. Preload all poses after #playground is
   in view. Soft round shadow under the feet, transparent background.
3. Keep the three.js 3D model as an option: a small "3D" toggle button loads it only when
   clicked (three.js no longer loads by default). Same commands work in both modes.
4. Reduced motion: no animation, poses still swap. Translated alt/aria text and live region.
   No inline scripts/styles; asset URLs with ?v=; html-validate; 0 console errors at 360/1366.
Do NOT open public/api/config.php. AI log docs/ai-log/09-pose-avatar.md (title, date/time
Asia/Almaty, tool and model, mode Auto, prompt word for word, response, files).
Commit "feat: real avatar poses in playground" and push.

Add docs/report/ to .gitignore and never commit it (private report materials and screenshots).
```

## Response

**2D pose avatar (new `public/assets/js/pose-avatar.js`).** `#avatar-stage` now holds a `<button id="pose-avatar">`
with the pose picture, a soft round shadow and three music notes (decorative, `aria-hidden`). It is a real button,
so click, tap, Enter and Space all wave. The module:
- swaps `src`, `width`/`height` (each file's real size, all 520 px tall) and the translated `alt` of the picture,
  and sets `data-pose` on the button (removed and set again with a reflow between, so the same command twice
  restarts its animation);
- goes back to idle after 2.5 s; `reset` goes to idle at once;
- preloads all six poses once `#playground` scrolls into view (IntersectionObserver);
- announces clicks/taps in `#avatar-live`; terminal commands are already read out by the terminal's live log.

**Animations (CSS only, `site.css`, inside `prefers-reduced-motion: no-preference`).** Idle `pose-breathe`
(5 px bob, 3.6 s loop); wave `pose-rock` (±3°); jump `pose-jump` (squash, 46 px up, land) with
`pose-shadow-shrink` on the shadow; dance `pose-sway` (±10 px, ±3°); dombyra `pose-rock-soft` (±1.6°) + three lime
notes floating up (`pose-note`, staggered); football `pose-kick` (lean back, then a small shake). The sitting
dombyra picture is shown at 76 % height so the head stays the same size as in the standing poses. With reduced
motion the existing global rule stops every animation; the poses still swap (the notes stay still).

**Optional 3D.** A `3D` pill button (`aria-pressed`, translated `aria-label`) at the top right of the stage. Only
when it is pressed does `pose-avatar.js` check WebGL and `import('./avatar3d.js?v=dev')`, so three.js is no
longer downloaded by default (the old loader in `main.js` was removed). `initAvatar(stage, onFail)` now returns a
`destroy()` function: pressing `3D` again removes the canvas, every listener (one `AbortController`), both
observers and the renderer, and the pictures come back. If WebGL is missing, the import fails or 3D stops by
itself (context lost, reduced motion switched on), the 2D avatar returns with a translated message. The button is
hidden with reduced motion (AC-12: no 3D motion). Both modes listen to the same `avatar:action` event from the
terminal, so the same commands work; the 2D avatar ignores it while 3D runs.

**Terminal.** `wave, jump, dance, dombyra, football, reset` now always reach an avatar, so the "3D is off" reply
(`terminal.avatar_off`) was removed. Help lines say "mini-me" instead of "the 3D me"; the Kazakh replies no longer
say "3D аватар".

**Translations (EN/RU/KK, same keys).** New `playground.pose_idle|wave|jump|dance|dombyra|football` (alt text),
`playground.pose_hint` (hidden hint inside the button: "Press to make him wave."), `playground.toggle_3d`,
`playground.mode_3d_on|off|fail`. Removed the unused `playground.avatar_alt`. The "How this site is built" card
about the 3D mini-me now describes the poses and the on-demand 3D.

**Cache busting.** The pose URLs are `/img/poses/pose-*.webp?v=dev` in `index.html` and `pose-avatar.js`, so the
deploy job stamps the commit into them like the CSS/JS URLs.

**Removed.** `public/img/avatar-arms-crossed.webp`: it was only the old 3D fallback picture and is no longer used
anywhere (still in git history).

**Other.** `docs/report/` added to `.gitignore` (private report materials and screenshots; never committed).
`AGENTS.md` (layout + interaction 8), `README.md`, `docs/ARCHITECTURE.md`, `docs/test-plan.md` (T17) and
`tests/README.md` updated. `public/api/config.php` was not opened.

## Checks

- `npx html-validate@8 "public/**/*.html"`: no errors. The CI check for unversioned CSS/JS URLs passes.
- `node --check` on every module in `public/assets/js/`.
- `tests/e2e.mjs` (local PHP server + MySQL, headless Chrome): T01–T09, T11, T16–T19 PASS, **0 page errors**.
  The rewritten T17 checks 21 points: idle by default with `pose-breathe` and no three.js request; 6/6 poses
  preloaded; each command's picture, translated alt and animation; idle again after 2.7 s; reset; Enter → wave +
  live region; 3D on (canvas, `aria-pressed=true`, 2D hidden), a command in 3D mode, 3D off (pictures back);
  KK alt; reduced motion (swap, `animation: none`, no 3D button); WebGL disabled (3D refused with message);
  360px (`scrollWidth` 360, dombyra pose inside the screen, tap → wave).
- `tests/link-check.mjs`: 12/12 internal links OK.
- Screenshots at 1366×768 and 360×740 (idle and dombyra) checked by eye; not committed.
- The six pose files contain no EXIF/XMP chunks.

## Files

- `public/assets/js/pose-avatar.js` (new)
- `public/img/poses/pose-idle.webp`, `pose-wave.webp`, `pose-jump.webp`, `pose-dance.webp`, `pose-dombyra.webp`,
  `pose-football.webp` (new, supplied by Alikhan)
- `public/img/avatar-arms-crossed.webp` (deleted)
- `public/index.html`, `public/how-built.html`
- `public/assets/css/site.css`
- `public/assets/js/main.js`, `terminal.js`, `avatar3d.js`
- `public/i18n/en.json`, `ru.json`, `kk.json`
- `tests/e2e.mjs`, `tests/README.md`, `docs/test-plan.md`
- `AGENTS.md`, `README.md`, `docs/ARCHITECTURE.md`
- `.gitignore`
- `docs/ai-log/09-pose-avatar.md` (this file)

---

# Part 2 · Playground usability, pose buttons

- **Date and time:** 2026-12-06, 13:41 (Asia/Almaty, UTC+5)
- **Tool:** Claude Code (VS Code extension)
- **Model:** Claude Opus 5.5 (`claude-opus-5-5`)
- **Mode:** Auto
- **Commit:** `fix: playground usability, pose buttons`

## Prompt

```
Playground usability fixes (found by manual testing):
0. Make the input line behave like a real terminal: the "$" prompt line sits directly under the
   last output line (right after the welcome text at first) and moves down as output grows, instead
   of being pinned to the bottom of the empty window. Auto-scroll to keep it visible.
1. Clicking anywhere inside the terminal window focuses the input (except when the visitor is
   selecting text). Show a blinking caret and a translated placeholder in the input, e.g.
   "type help or click a command below". If typing in the input does not work at all, find and fix
   that bug (check the Konami/keyboard handlers in effects.js and terminal.js).
2. Under the pose avatar add a row of pill buttons: Wave, Jump, Dance, Dombyra, Football
   (translated KZ/RU/EN, dark design, lime focus ring). Each runs the same action as the command
   and prints it in the terminal ("$ dombyra"). Wraps nicely at 360px.
3. In the terminal welcome line and in "help", show the commands as clickable buttons that run them.
4. When the visitor stays in the Playground idle for 8 s, play one random pose once (not with
   reduced motion).
No inline scripts/styles, ?v= on assets, html-validate, 0 console errors at 360/1366, keyboard works.
Do NOT open public/api/config.php. Add "Part 2" to docs/ai-log/09-pose-avatar.md,
commit "fix: playground usability, pose buttons" and push.
```

## Response

**"Typing does not work": investigated, no handler bug.** In headless Chrome at 1366×768 and 360×740 (touch), a
click/tap on the input focuses it and typing `help` fills it; `elementFromPoint` at the input's centre is the
input itself (nothing covers it). The global key handlers do not block typing: `effects.js` only handles Escape
for the mobile menu, and the Konami handler in `terminal.js` never calls `preventDefault` and ignores keys while a
field has focus. The real problem was the target: the input was a thin unlabeled line pinned to the bottom of a
tall, empty window, and a click on that window did nothing. Points 0 and 1 fix exactly that.

**0. Prompt follows the output.** New `#terminal-screen` wraps the output and the form and is the only scroll
container (`max-height` 360px, 380px from 850px). The form now comes right after the last output line, and every
new entry scrolls the screen to the bottom, so the "$" line stays visible.

**1. Click to focus, caret, placeholder.** A click anywhere in `#terminal` focuses the input unless it hit a
button/link/input or text is selected inside the terminal (`getSelection()` not collapsed). Translated placeholder
`playground.placeholder` ("type help or click a command": the clickable commands are above the input, so not
"below"); it ends with an ellipsis if it does not fit at 360px. A lime block caret (`.terminal-caret`, follows the
terminal theme colour) blinks after "$" while the input is empty and not focused (`:has(:placeholder-shown)`);
when focused, the browser's own caret blinks. With reduced motion the block stays still.

**2. Pose buttons.** `.pose-actions` (`role="group"`, translated `aria-label`) under the avatar with five pill
buttons (translated labels, dark card style, global lime `:focus-visible` ring, lime on hover). Each has
`data-term-cmd`; one delegated click handler in `terminal.js` runs that command exactly as if it was typed, so the
log shows `visitor@alikhan:~$ dombyra` and the 2D or 3D avatar acts. They wrap with `flex-wrap` at 360px.

**3. Clickable commands in the log.** The welcome line ("Welcome! Type a command or click one:") is followed by
command chips (help, about, skills, projects, education, hobbies, contact, dombyra, marathon). In `help`, every
command name is a button, except `lang` and `theme`, which need an argument and stay text. Buttons are made with
`createElement`/`textContent`. So Tab does not walk through the whole log, only the newest set of command buttons
stays in the Tab order (older ones get `tabindex=-1` and remain clickable).

**4. Idle pose.** `pose-avatar.js` re-arms an 8 s timer on pointer move/down, key, wheel, scroll and touch
(at most 4 times a second) while at least 20% of `#playground` is in view. When it fires, it sends one random
`avatar:action` (`source: 'idle'`), so 2D and 3D both react; it repeats only after new activity. It never runs
with reduced motion or in a hidden tab. Idle poses are not announced: the live region now speaks only for a
click/tap on the avatar (2D and 3D).

**Translations (EN/RU/KK).** New `playground.placeholder`, `playground.actions_label`, `playground.btn_wave|jump|
dance|dombyra|football`; changed `playground.welcome` and `terminal.help_intro` ("Commands (click one to run it):").

**Fix in the docs.** Part 1 had replaced the wrong row in `docs/test-plan.md` (the traceability line for
interaction 8 instead of the T17 row). Both rows are correct now, and T17b was added.

## Checks

- `npx html-validate@8 "public/**/*.html"`: no errors; CI check for unversioned CSS/JS URLs passes; `node --check`
  on every module.
- `tests/e2e.mjs`: T01–T09, T11, T16–T19 and the new **T17b** PASS, **0 page errors** (1366 and 360).
  T17b: prompt 6px under the output (the last line's margin) before and after output; placeholder; blinking caret;
  click on the empty area focuses the input; typed and clicked commands run; 9 welcome buttons, 15 help buttons,
  older buttons out of the Tab order; the screen scrolls with "$" visible; Dombyra pose button by keyboard prints
  `$ dombyra` and changes the pose, lime focus ring; RU labels and placeholder; idle 8 s → random pose; reduced
  motion → none; 360px KK: buttons inside the screen, `scrollWidth` 360, tap Jump → jump.
- Separate probe: drag-selecting the welcome text does not move focus to the input.
- Screenshots at 1366×768 and 360×740 checked by eye (not committed).

## Files

- `public/index.html` (terminal screen wrapper, caret, placeholder, `.avatar-col`, pose buttons)
- `public/assets/js/terminal.js`, `pose-avatar.js`, `avatar3d.js`
- `public/assets/css/site.css`
- `public/i18n/en.json`, `ru.json`, `kk.json`
- `tests/e2e.mjs` (T17b), `tests/README.md`, `docs/test-plan.md`, `AGENTS.md`
- `docs/ai-log/09-pose-avatar.md` (this part)
