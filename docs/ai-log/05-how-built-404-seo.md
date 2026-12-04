# 05 · how-built page, 404, SEO files and security headers (Prompt 5)

- **Date:** 2026-12-05 (Asia/Almaty, UTC+5)
- **Tool:** Claude Code (VS Code extension)
- **Model:** Claude Opus 5.5 (`claude-opus-5-5`)
- **Mode:** Auto
- **Code commit:** not committed yet (proposed: `feat: how-built page, 404, SEO files and security headers`)

## Prompt

The prompt arrived cut off in step 3 ("…and on every page: title,"). Steps 1 and 2 were followed
as written. For the rest, the assistant used Prompt 5 in PROMPTS.md (check sitemap, robots, OG tags,
review .htaccess, no "Refused to load" errors).

## What changed

- `public/how-built.html`: rewritten in the dark design with the same header, footer and KZ/RU/EN switch.
  Sections: architecture diagram (HTML boxes, CSS lines, no images of text), deploy pipeline, security,
  privacy and stats, how AI was used, ADRs. Claps, PWA/offline, service worker, filters/search,
  the `[REPO-NAME]` link and the empty score placeholders are gone.
- `public/404.html`: same design, translated, links home and to projects; all URLs root-relative,
  so it works at deep paths like `/a/b/c`.
- `public/i18n/*.json`: new `how.*`, `notfound.*`, `meta.title_404`, `meta.description_how`,
  `footer.home`; removed unused `footer.privacy`, `footer.install`, `nav.how`. Same keys in all three files.
- `public/assets/css/site.css`: styles for sub-pages, the diagram, pipeline, info cards and the 404.
- `public/assets/js/effects.js`: reveal-on-scroll also for the new blocks.
- `public/.htaccess`: CSP tightened to what the site uses (no `data:`/`blob:` images, no worker-src,
  no `mailto:` form-action); service-worker cache rule and empty mod_mime block removed; UTF-8 charset,
  WebP type and caching added. HTTPS redirect, config.php block and `ErrorDocument 404 /404.html` kept.
- `public/index.html`, `how-built.html`: `og:image` width/height/alt, `og:site_name`, `twitter:card`.
- `docs/adr/README.md`, `docs/adr/0001-…md`: removed the dropped clap ADR link and mention.

## Checks

- html-validate: no errors. i18n key parity en/ru/kk: no differences.
- Every local href/src in index, how-built and 404 exists in public/ and is root-relative; one h1 per page.
- Local static server with the same CSP header: no console or CSP errors in headless Chrome;
  `/a/b/c` returned the 404 page with status 404. The real Apache .htaccess was not tested locally.
