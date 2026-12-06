# 11 · Updated future plans (Prompt 11)

- **Date and time:** 2026-12-06 (Asia/Almaty, UTC+5)
- **Tool:** Claude Code (VS Code extension)
- **Model:** Claude Opus 5.5 (`claude-opus-5-5`)
- **Mode:** Auto
- **Commit:** `content: update future plans`

## Prompt

```
Update my future plans (Life section, "future plans") to exactly these 4 items, in this order,
in content.md first and then everywhere the plans appear (index.html fallback text, the three
i18n files, and the terminal reply if it lists plans):
EN: 1) Retake IELTS and get a higher score  2) Study for a Master's degree abroad
    3) Become an AI engineer  4) Run a full marathon (42.2 km)
RU: 1) Пересдать IELTS на более высокий балл  2) Поступить в магистратуру за рубежом
    3) Стать AI-инженером  4) Пробежать полный марафон (42,2 км)
KK: 1) IELTS-ті қайта тапсырып, жоғары балл алу  2) Шетелде магистратурада оқу
    3) AI-инженер болу  4) Толық марафон жүгіру (42,2 км)
Replace the old plans (do not keep both). Keep the same design; make sure 4 items look good at
1366px and 360px. Keep the three i18n files with identical keys. html-validate, 0 console errors.
Do NOT open public/api/config.php. Add a short AI log docs/ai-log/11-future-plans.md,
commit "content: update future plans" and push.
```

## Response

- `content.md` → "Future plans": the 3 old items were replaced by the 4 new ones (the file stays UTF-16 LE with CRLF, as before).
- `public/i18n/en.json`, `ru.json`, `kk.json`: `life.plan_1`…`life.plan_3` rewritten and `life.plan_4` added.
  All three files still have the same 335 keys.
- `public/index.html`: the `.plan-list` fallback now has 4 `<li data-i18n="life.plan_N">`.
- Terminal: no command lists the plans (checked `terminal.js` and the `terminal.*` keys), so nothing to change.
- CSS unchanged: `.plan-list` is a one-column grid, so a 4th item just adds a row.
- Small layout fix: a non-breaking space between the number and the unit ("42.2 km", "42,2 км"), so at
  360px the unit does not wrap onto its own line. The visible text is the same.

## Checks

- `npx html-validate "public/**/*.html"`: no errors.
- Headless Chrome (local PHP server + MySQL), EN/RU/KK at 1366×768 and 360×740: the 4 items appear in
  order, no horizontal scroll, 0 console errors; screenshots checked by eye.
- `node tests/e2e.mjs` (T01–T19, without the admin tests): all PASS, page errors: none.
- `public/api/config.php` was not opened.
