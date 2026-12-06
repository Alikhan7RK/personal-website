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
