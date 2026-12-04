# 06 · 3D mini-me (Prompt 6)

- **Date and time:** 2026-12-04, 21:42 (Asia/Almaty, UTC+5)
- **Tool:** Claude Code (VS Code extension)
- **Model:** Claude Opus 5.5 (`claude-opus-5-5`)
- **Mode:** Auto
- **Code commit:** `504f51e feat: 3D mini-me avatar`

## Prompt

```
Prompt 6 of PROMPTS.md: the 3D mini-me. Follow AGENTS.md (interaction 8) and Prompt 6.

Privacy fix first: the status pill must not reveal where I am on a schedule. Replace the place-based
guesses ("at KBTU", "at the gym", "playing football", "out for a run") with activity-only guesses
without places, e.g. "probably asleep", "probably waking up", "probably studying", "probably coding",
"probably training", "probably resting" (translated). Keep the "probably" wording.

Then the 3D avatar in public/assets/js/avatar3d.js:
- three.js: download three.module.min.js and three.core.min.js (same version) from
  https://cdn.jsdelivr.net/npm/three/build/ into public/assets/js/vendor/, plus its LICENSE as
  three-LICENSE.txt. If you cannot download, tell me exactly which files to save and stop.
- Build a stylised low-poly caricature from simple geometry and flat/toon materials, matching
  docs/design/avatar-3d-turnaround.png, avatar-3d-poses.png and avatar-3d-face.png: big round head, short
  messy hair in rounded clumps (same hair colour as the turnaround), simple eyes and eyebrows, light-grey
  hoodie with hood and two drawstrings, "KBTU" on the chest (CanvasTexture), black wide trousers, white
  sneakers without logos, black smartwatch on the left wrist.
- Idle breathing and sway, blinking every 3-5 s, head and eyes follow the pointer (on touch: last tap),
  click/tap = wave. Terminal commands wave, jump, dance, dombyra, football (kicks a small ball), reset:
  add them to help, translated, and announce actions in a visually hidden live region.
- Show it in the #playground stage box. Create the renderer only when #playground is in view, pause when
  off-screen or the tab is hidden, cap devicePixelRatio at 2, transparent background, soft light and a
  round shadow.
- Fallback to img/avatar-arms-crossed.webp if WebGL is missing, reduced motion is on, or loading fails;
  the rest of the page must never break. Canvas role="img" with a translated aria-label.
- Keep the strict CSP (no inline scripts, no eval, no CDNs at runtime).
- Add three.js (version, MIT licence, file location) to a README.md "Credits" section (create README.md
  if it does not exist).
- Check AC-01, AC-10, AC-12 in headless Chrome at 1366px and 360px and report. Finally explain in 6
  simple sentences how the avatar is built and animated, for my defense.

AI log: create docs/ai-log/06-avatar3d.md with title "06 · 3D mini-me (Prompt 6)", date and time
(Asia/Almaty, UTC+5), tool and exact model, mode (Auto), this prompt word for word in a code block,
your full response and the files changed.
When everything passes, commit with a Conventional Commit message and push.
```

## Response

Prompt 6 is done. Everything passes, and the code is committed and pushed as `504f51e feat: 3D mini-me avatar`. This log is in a separate commit.

**Privacy fix.** The status pill now guesses only activities, never places. Before 07:00 it says "probably asleep". From 07:00 to 09:00 it says "waking up". From 19:00 on it says "coding". On weekdays it says "studying" until 17:00 and "training" after that. On weekends it says "training" until 13:00 and "resting" after that. The old keys `kbtu`, `gym`, `football` and `running` were removed from all three languages.

**three.js.** I downloaded r187 (0.187.0) into `public/assets/js/vendor/`, together with `three-LICENSE.txt` (MIT).
- Since r187 the npm package no longer ships `.min.js` files, so these are jsDelivr's minified copies of the same version.
- I made one change: `three.module.min.js` imported `./three.core.js`, and I pointed it at `./three.core.min.js`. An import map would need an inline script, and the CSP blocks inline scripts.
- three.js contains no `eval` or `new Function`. The README now has a "Credits" section with the version, licence, file locations and this change.

**The avatar** is in `avatar3d.js`.
- It is made only from spheres, capsules, cylinders and tori with `MeshToonMaterial` (a 3-step gradient, so the shading is flat cartoon bands).
- It has:
  - a big round head
  - dark-brown hair: a cap plus about 30 rounded clumps placed with a fixed random seed, so the look is the same on every visit
  - eyes with an iris and a highlight
  - eyebrows
  - a light-grey hoodie with a hood and two drawstrings
  - "KBTU" on the chest, drawn on a CanvasTexture
  - black wide trousers
  - white sneakers with no logos
  - a black watch on his left wrist
- The round shadow is a soft radial-gradient texture.

**Animation:**
- In idle he breathes and sways, and he blinks every 3–5 s.
- His head and eyes follow the mouse. On touch they look at the last tap.
- Click or tap = wave.
- New terminal commands: `wave`, `jump`, `dance`, `football` (he kicks a small ball that bounces and rolls) and `reset`. `dombyra` now also makes him play a dombyra.
- All the commands are in `help` and translated.
- Actions started by a click are announced in a hidden live region. Terminal actions are not announced there, because the terminal output is already read aloud and they would be heard twice.

**Loading and performance:**
- three.js (~800 KB) is loaded only when #playground scrolls into view.
- It renders nothing while #playground is off-screen or the tab is hidden.
- devicePixelRatio is capped at 2 and the background is transparent.
- The model is about 90 draw calls per frame.

**Fallback.** The picture `img/avatar-arms-crossed.webp` stays when:
- WebGL is missing
- reduced motion is on (three.js is then not even downloaded)
- the module fails to load
- the WebGL context is lost

In every case the rest of the page keeps working. The canvas has `role="img"` and a translated `aria-label`.

**Checks (headless Chrome, real CSP header):**

| Check | 1366px | 360px |
|---|---|---|
| AC-01 KZ/RU/EN switches the status, terminal help and replies, and the canvas aria-label | pass | pass |
| AC-10 keyboard: the terminal runs every avatar command, focus is visible, Tab order is unchanged | pass | pass |
| AC-12 reduced motion: no canvas, three.js not requested, picture shown | pass | pass |
| No CSP violations, no console errors | pass | pass |
| DPR capped at 2 (device DPR 3) | – | pass |
| 0 frames drawn off-screen and with the tab hidden | pass | pass |
| Fallback without WebGL / with three.js blocked | pass | pass |
| No horizontal scroll | pass | pass |

- The avatar test passes 30/30. The older suites still pass (Prompt 2: 57/57, Prompt 3: 26/26). `html-validate` is clean, and all three i18n files have the same 196 keys.
- Lighthouse CI runs without scrolling, so three.js does not load there.
- I can't see the GitHub Actions deploy run from here (no `gh` CLI), so please check the Actions tab.

**Please double-check these translations:**
- KK "3D аватар …" replies and "мультфильм стиліндегі"
- RU "Мини-я …"

The canvas is not a Tab stop. Everything you can do with a click is also available as a terminal command, so keyboard users get all of it.

**For the defense (6 sentences):**
1. The mini-me is built in three.js from simple shapes (spheres for the head and hair clumps, capsules for the arms, cylinders for the body and legs), each with a toon material that gives flat cartoon shading.
2. The parts are grouped like a skeleton: the head, arms and legs each hang on a pivot point, so turning one pivot moves the whole limb.
3. Every frame, an idle pose (breathing, sway, blinking every 3–5 seconds) is calculated, and the head and eyes are turned smoothly toward the pointer.
4. When an action starts, such as a wave, jump, dance, dombyra or football kick, its pose is blended over the idle pose with an ease-in/ease-out weight, so the movement starts and ends softly.
5. The terminal and a click send the same small browser event to the avatar, and a hidden live region tells screen-reader users what he is doing.
6. three.js is loaded only when the Playground is on screen and only if WebGL works and reduced motion is off; rendering pauses when the avatar is not visible, and if anything fails the normal picture simply stays.

## Files changed

- `public/assets/js/avatar3d.js` (new): the 3D avatar
- `public/assets/js/vendor/three.module.min.js`, `three.core.min.js`, `three-LICENSE.txt` (new): three.js r187
- `public/assets/js/main.js`: lazy loader with WebGL and reduced-motion checks
- `public/assets/js/terminal.js`: avatar commands and help
- `public/assets/js/effects.js`: activity-only status guesses
- `public/i18n/en.json`, `ru.json`, `kk.json`: status, terminal and avatar texts
- `public/index.html`: live region in the avatar stage
- `public/assets/css/site.css`: canvas and stage styles
- `README.md` (new): overview, local run, Credits
- `docs/ai-log/06-avatar3d.md` (new): this log
