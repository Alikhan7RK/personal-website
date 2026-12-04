# ADR 0004: Three languages with JSON translation files

- **Status:** Accepted
- **Date:** 2026-12-04

## Context

The audience is in Kazakhstan: Kazakh, Russian and English readers. Copying every page three times would triple the maintenance and the pages would drift apart.

## Decision

HTML elements carry keys (`data-i18n="home.title"`); the text lives in `/i18n/en.json`, `ru.json` and `kk.json`. `i18n.js` loads the chosen file and fills the page. Missing keys fall back to English. Projects come from the API already translated (`?lang=`), from separate columns in the `projects` table. The choice is saved in `localStorage` (a preference, not tracking).

## Consequences

- **Pro:** One page, three languages; adding a fourth is one more JSON file.
- **Pro:** Translators (or I) can edit JSON without touching HTML.
- **Con:** Text appears after the JSON loads; English is the HTML default so there is no empty flash for English visitors.
- **Con:** Search engines mainly see the English version. Separate URLs per language (`/ru/…`) would fix that later.
