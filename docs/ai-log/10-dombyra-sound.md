# 10 · Real dombra sound in the Playground (Prompt 10)

- **Date and time:** 2026-12-06, 14:50 (Asia/Almaty, UTC+5)
- **Tool:** Claude Code (VS Code extension)
- **Model:** Claude Opus 5.5 (`claude-opus-5-5`)
- **Mode:** Auto
- **Commit:** `feat: dombra sound`

## Prompt

```
Add a REAL dombra sound to the Playground dombyra action.
1. Find a real recording of a Kazakh dombra (dombyra) with a free licence that allows reuse on a
   website: public domain, CC0 or CC BY / CC BY-SA. Search Wikimedia Commons first (e.g.
   Category:Dombra, file "Домбра.ogg"), then other free sources that allow direct download without
   login. Open the file page and confirm licence + author. Never use YouTube rips or copyrighted audio.
2. Download it, then with ffmpeg (install if needed) make public/audio/dombra.mp3: mono, the best
   3-8 s (if shorter, loop or repeat it naturally to about 5 s), fade in/out, normalized, ~96 kbps.
   Write the exact source URL, author and licence in README "Credits" and on how-built.html.
3. Only if no properly licensed recording exists: synthesize a plucked dombra in Web Audio instead
   (Karplus-Strong, two strings tuned D3/G3, short strummed kuy rhythm) and say so.
4. Play it on the dombyra button/command (user gesture, may play even if the sound toggle is off;
   show a small translated hint), stop on reset/other pose, never on the idle random pose, never
   autoplay, volume ~0.6, load only on first use. CSP stays 'self' (add media-src 'self' if needed),
   ?v= on the asset, no inline scripts. Do NOT open public/api/config.php.
AI log docs/ai-log/10-dombyra-sound.md (include the licence check). Commit "feat: dombra sound", push.
```

## Response

### Licence check (Wikimedia Commons, through the public MediaWiki API and the file pages)

| File | Author | Licence | Verdict |
|---|---|---|---|
| [Домбра.ogg](https://commons.wikimedia.org/wiki/File:%D0%94%D0%BE%D0%BC%D0%B1%D1%80%D0%B0.ogg) (Category:Dombra) | Lvova (Anastasiya Lvova), own work, 2025-12-05 | CC0 | **Rejected:** its description is "Аудиофайл с произношением" (audio file with a pronunciation). It is 1.75 s long, and the spectrogram shows one spoken word (formant glides, no plucked-string onsets), not the instrument. |
| [Moon and stars.webm](https://commons.wikimedia.org/wiki/File:Moon_and_stars.webm) | Rustem4397, own work (`{{own}}`), 2023-02-14, Wiki Loves Folklore 2023, country Kazakhstan, Category "People playing dombras" | `{{self\|cc-by-sa-4.0}}`, **CC BY-SA 4.0** | **Used.** Video frames show a person playing a two-string dombra for the whole 3:20; the audio is continuous strumming. |
| [Master of Dombra.webm](https://commons.wikimedia.org/wiki/File:Master_of_Dombra.webm) | Ербол Акпанов | CC BY 3.0 (YouTube CC-BY, licence-reviewed 2020-02-12) | Valid backup; not needed. |
| Boz salkin - dombra, Paidang Sabardang (ojutan), Coffin Dance on Komus | various | CC BY 3.0 | Not used: Kyrgyz/Mongolian/Shor pieces or a different instrument. |
| Жамбылдың домбырасы.webm | Zhambyl museum | CC BY-SA 4.0 (VRT ticket) | Not used: a museum video of the instrument. |

"Moon and stars" is the uploader's own recording, released by them under CC BY-SA 4.0 on Commons. It is not a
YouTube rip. No other source (Freesound needs a login) was needed. Obligations of CC BY-SA 4.0, all met:
credit the author, link the licence, say that the clip was changed, and share the clip under the same licence.
The credit is in `README.md` ("Credits and licences") and on `how-built.html` (section "Decisions" → "Credits",
translated, with links to the file page and the licence).

### Making the clip (ffmpeg 9.1, installed with `winget install Gyan.FFmpeg`)

There is no numpy on this machine, so the "best 6 s" was chosen with ffmpeg: RMS every 0.25 s (`astats`). Each
6 s window got a score of mean loudness minus loudness spread minus quiet frames. The top windows (12.5 s,
97.5 s, 142 s) were checked as spectrograms (`showspectrumpic`). 97.5 s has steady strumming (harmonic stacks
with a sharp onset every ~0.27 s) and no dropout; the 12.5 s window has a short gap. Command:

```
ffmpeg -ss 97.5 -t 6 -i Moon_and_stars.webm -vn -ac 1 -ar 44100 \
  -af "highpass=f=70,loudnorm=I=-16:TP=-1.5:LRA=11,afade=t=in:d=0.12,afade=t=out:st=5.1:d=0.9" \
  -map_metadata -1 -c:a libmp3lame -b:a 96k -id3v2_version 0 public/audio/dombra.mp3
```

Result: `public/audio/dombra.mp3`, 6.0 s, mono, 44.1 kHz, 96 kbps, 72 KB, mean −16.6 dB, peak −1.0 dB.
No looping was needed. The Web Audio synth fallback (step 3) was **not** needed: a properly licensed
recording exists.

### Playback (`sound.js`, `terminal.js`, `pose-avatar.js`)

- `sound.js`: new `playDombra()` / `stopDombra()`. The `Audio('/audio/dombra.mp3?v=dev')` object is created on
  the first call, so the file is downloaded only on first use. Volume 0.6, starts from 0 each time, and a
  rejected `play()` is ignored (the pose still plays). The old synth notes (`playSound('dombyra')`) were removed.
  A listener on `avatar:action` stops the recording for any other pose or `reset`, except `source: 'idle'`.
- `terminal.js`: the `dombyra` command (typed, or a pose/command button: always a click or Enter, so a user
  gesture) calls `playDombra()` whether the sound toggle is on or off. It prints a new dim hint line
  `terminal.dombyra_sound` ("🔊 A real dombyra recording plays for about 6 s, even with the sound toggle off.
  reset or another pose stops it.").
- `pose-avatar.js`: a click on the avatar (wave) now goes through the same `avatar:action` event, so it also
  stops the recording. The idle random pose dispatches its own event with `source: 'idle'` and never calls
  `playDombra()`, so it never plays sound.
- The pose timing is unchanged (2.5 s in 2D, 3.6 s in 3D). The recording finishes its 6 s unless it is stopped.

### Text (EN/RU/KK, same keys, 352 each)

`terminal.dombyra_2` no longer says "with the sound on, you hear a few notes". New: `terminal.dombyra_sound`,
`how.credits_title`, `how.credit_dombra`, `how.credit_dombra_by`, `how.credit_dombra_sa`.

### Server (`public/.htaccess`)

The CSP stays `'self'` only. `media-src 'self'` is now written out explicitly (it already fell back to
`default-src 'self'`). Also new: `AddType audio/mpeg .mp3` and a 30-day cache for `audio/mpeg`. The URL carries
`?v=dev`, which the deploy job stamps with the commit like every other `?v=dev` in `.js` files.

## Checks

- `npx html-validate "public/**/*.html"`: no errors. The three i18n files have identical key sets.
- Headless Chrome probe (`--autoplay-policy=user-gesture-required`, sound toggle off): no `dombra.mp3` request
  before the click. Dombyra button → `play()` runs, not paused, volume 0.6, src `/audio/dombra.mp3?v=dev`,
  one request. Hint shown under "Mini-me plays the dombyra.". Wave button → paused. Typed `dombyra` → plays
  again (no second download). `reset` → paused at 0. Click on the avatar → paused. Fresh page, 9.5 s idle →
  random pose "dance", 0 `play()` calls, 0 mp3 requests. RU hint and KK credit on how-built render correctly.
- `tests/e2e.mjs` with `ONLY=T09,T17,T17b,T19`: all PASS, 0 page errors. (They first timed out because local
  MySQL was not running; the same timeout happened on the unchanged code, so it was the environment. They pass
  after starting XAMPP MySQL.)
- `public/api/config.php` was not opened.

## Files

- `public/audio/dombra.mp3` (new)
- `public/assets/js/sound.js`, `terminal.js`, `pose-avatar.js`
- `public/i18n/en.json`, `ru.json`, `kk.json`
- `public/how-built.html`, `public/assets/css/site.css` (`.how-subtitle`)
- `public/.htaccess`
- `README.md` (Credits and licences), `AGENTS.md` (layout)
- `docs/ai-log/10-dombyra-sound.md` (this file)

---

# Part 2 · Shorter clip, pose and sound end together

- **Date and time:** 2026-12-06, 15:10 (Asia/Almaty, UTC+5)
- **Tool / model / mode:** Claude Code (VS Code extension), Claude Opus 5.5 (`claude-opus-5-5`), Auto
- **Commit:** `fix: shorter dombra clip`

## Prompt

```
The dombra clip is too long. Re-cut public/audio/dombra.mp3 from the same source to about 2.5 s:
pick the best continuous strumming part, short fade-in, 0.4 s fade-out, same quality settings.
Make the dombyra pose last exactly as long as the clip, so the sound and the pose end together.
Keep the credits. Run the related tests. Add a note to docs/ai-log/10-dombyra-sound.md as
"Part 2", commit "fix: shorter dombra clip" and push.
```

## Response

**New clip (same source, same licence).** Still "Moon and stars" by Rustem4397, CC BY-SA 4.0. The licence check
in Part 1 still applies, and the credits stay (README and how-built.html, now saying "2.5-second excerpt").
Every 2.5 s window that starts on a strum onset (RMS every 50 ms, onset = +4 dB jump) was scored on loudness,
evenness, quiet frames and number of strums. The top two (97.6 s and 143.25 s) were compared as spectrograms.
**1:37.6–1:40.1** has continuous strumming from the first to the last frame and starts on a strum. Same settings
as before, only the cut and fades changed:

```
ffmpeg -ss 97.6 -t 2.5 -i Moon_and_stars.webm -vn -ac 1 -ar 44100 \
  -af "highpass=f=70,loudnorm=I=-16:TP=-1.5:LRA=11,afade=t=in:d=0.05,afade=t=out:st=2.1:d=0.4" \
  -map_metadata -1 -c:a libmp3lame -b:a 96k -id3v2_version 0 public/audio/dombra.mp3
```

Result: 2.495 s, mono, 96 kbps, 30 KB (was 72 KB), mean −16.4 dB, peak −1.5 dB.

**Pose = clip length.**
- `sound.js` exports `DOMBRA_MS = 2500`, the clip length in one place. The 2D pose (`pose-avatar.js`, dombyra hold)
  and the 3D model (`avatar3d.js`, dombyra action was 3.6 s) both use it.
- A first probe showed the sound starts ~0.3 s after the pose on **first** use (download), so it ended ~0.5 s
  later than the pose. Fix: the audio element sends `dombra:playing` (with the ms left) and `dombra:ended`.
  2D: when the sound really starts, the pose waits for `dombra:ended` and then goes to idle. A timer of
  "time left + 0.5 s" is a fallback in case `ended` never comes. 3D: on `dombra:playing` the action is shifted to
  end when the sound ends. Without sound (play blocked, or the idle random pose) the pose simply lasts `DOMBRA_MS`.
- Found while doing this: in 3D mode a click on the model waved without stopping the dombyra sound. It now
  sends the same `avatar:action` event as the 2D avatar, so `sound.js` stops the recording.
- Texts: the hint "about 6 s" → "about 2.5 s" (EN/RU/KK), credit "6-second" → "2.5-second", README, AGENTS.md.

## Checks

- Sync probe in headless Chrome (sound toggle off, autoplay needs a gesture): 1st play (download): sound starts
  +306 ms after the pose, the pose is held 2998 ms, **sound and pose end 0 ms apart**. 2nd play (cached): starts
  +8 ms, pose 2546 ms, **0 ms apart**.
- Part 1 probe again: no mp3 request before the click; plays at volume 0.6 with the toggle off; wave/reset/click
  on the avatar stop it; idle random pose: 0 plays, 0 requests; RU/KK texts OK; 0 console errors.
- `tests/e2e.mjs` `ONLY=T17,T17b,T19`: T17b and T19 PASS. T17 PASS in 13 of 15 runs. The 2 failures were both the
  same check, "no WebGL" (the live text after clicking the 3D toggle in a browser without WebGL). It is a timing
  flake in the test's click, not this change: the **unchanged code** (git stash) failed the same check in 1 of
  4 runs (live text empty). No other T17 check ever failed.
- `npx html-validate "public/**/*.html"`: no errors. `node --check` on the changed modules.

## Files

- `public/audio/dombra.mp3` (re-cut)
- `public/assets/js/sound.js`, `pose-avatar.js`, `avatar3d.js`
- `public/i18n/en.json`, `ru.json`, `kk.json`, `public/how-built.html`
- `README.md`, `AGENTS.md`, `docs/ai-log/10-dombyra-sound.md` (this part)
