# 08c · Clean outlined surname on iOS (Prompt 8c)

- **Date and time:** 2026-12-06, 02:40 (Asia/Almaty, UTC+5)
- **Tool:** Claude Code (VS Code extension)
- **Model:** Claude Opus 5.5 (`claude-opus-5-5`)
- **Mode:** Auto
- **Commit:** `fix: clean outlined surname on iOS`

## Prompt

```
Bug on iPhone (Safari/Chrome iOS): the outlined surname in the hero shows extra inner lines on
letters with overlapping glyph parts (Р, қ, ұ, k), because -webkit-text-stroke strokes every
contour. Fix it so the outline looks clean on iOS, Android and desktop in all 3 languages, e.g.
fill the text with the background colour and use paint-order: stroke fill (so the fill hides inner
overlaps), or another robust technique; keep the same look on desktop. Test at 360px with the
Kazakh, Russian and English names. Do NOT open public/api/config.php. Add a short AI log
docs/ai-log/08c-hero-outline-fix.md, commit "fix: clean outlined surname on iOS" and push.
```

## Response

**Cause.** The iOS system font (SF Pro) is a variable font whose letters are built from overlapping contours
(for example the stem and bowl of Р, or the tail of қ and the bar of ұ). `-webkit-text-stroke` outlines every
contour, and with `color: transparent` the outlines of the hidden overlapping parts show up as extra lines.

**Fix** (`public/assets/css/site.css`, `.name-line.outline`):
- Where the browser supports both `-webkit-text-stroke` and `paint-order`, the surname is filled with the hero
  background (`color: var(--bg)`, the hero section's solid `#0f0f0f`) and painted with
  `paint-order: stroke fill`. The stroke is drawn first and the fill on top covers the inner half of the stroke
  and every line inside the letter, so only the outer outline stays visible.
- The stroke width went from 2px to 4px. Only the outer half shows, so the visible line is still 2px (before it
  was 1px outside and 1px inside the letter), so the look on desktop stays the same.
- Older browsers without `paint-order` keep the previous transparent 2px outline; browsers without text-stroke
  keep the solid text colour.

**Test** (new script `tests/hero-outline.mjs`, headless Chrome, 360×740, device pixel ratio 2):
- KK "Рысқұлов", RU "Рыскулов", EN "Ryskulov", each with the site font stack and with Segoe UI Variable
  (a variable font, used as a stand-in for SF Pro): 6/6 PASS. Fill = hero background `rgb(15, 15, 15)`, stroke
  4px, `paint-order: stroke` (Chrome's short form of `stroke fill`), `scrollWidth` 360 (no sideways scroll).
- Before/after screenshots (`OLD=1` renders the old CSS) and 4× crops of "Рысқ": same visible outline width,
  clean letters.
- Limit: Chrome on Windows merges these glyph contours itself, so the inner lines did not appear here even with
  the old CSS. The real bug can only be confirmed on an iPhone. **Manual check after the deploy:** open the
  site on the iPhone in KK, RU and EN and look at Р, қ, ұ and k.
- MySQL was not running during this test; the hero does not need the API, so the script waits only for page load.

## Files

- `public/assets/css/site.css` (outlined surname)
- `tests/hero-outline.mjs` (new), `tests/README.md`, `.gitignore` (`tests/screenshots/`)
- `docs/ai-log/08c-hero-outline-fix.md` (new, this file)
