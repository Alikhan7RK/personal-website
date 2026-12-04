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

## Part 2 (Prompt 5b: cleanup, admin palette, deploy excludes)

- **Date:** 2026-12-05 (Asia/Almaty, UTC+5) · same tool, model and mode
- **Code commit:** `chore: cleanup, admin palette, deploy excludes`

### Prompt

Remove unused i18n keys; delete leftover test pages; exclude public/setup/ from the FTP upload;
.htaccess: block api/lib/, /setup/, dotfiles, *.sql, *.md and redirect to HTTPS except on localhost;
restyle admin.css to the site palette; find the source of the DevTools issue "CSP blocks the use of eval"
on /admin; run php -l, html-validate and test admin pages and /a/b/c on localhost:8000 (XAMPP PHP).
public/api/config.php was not opened.

### Result

1. **i18n:** a script compared every key in en.json with all HTML, JS and PHP (whole-key match, plus the
   keys the JS builds: `terminal.h_*`, `terminal.avatar_*`, `life.hobby_*`, `status.*`, `contact.errors.*`).
   No unused keys left (Part 1 already removed `footer.install`, `footer.privacy`, `nav.how`). en/ru/kk
   have identical keys.
2. **Leftover pages:** none found (no index2.html or other test pages in public/).
3. **deploy.yml:** `setup` and `setup/**` (paths relative to ./public/) are excluded from the FTP upload.
4. **.htaccess:** `api/lib/` and `setup/` blocked with one rewrite rule, `hash.php` also by FilesMatch
   (works without mod_rewrite); dotfiles and dot-folders blocked, except `/.well-known/` (SSL domain check);
   `*.sql`, `*.md`, `config.php`, `_*.php` still blocked; HTTPS redirect skips localhost, 127.0.0.1 and [::1].
5. **admin.css:** same palette as the site (#0f0f0f, #1c1c1c cards, #2a2a2a borders, #f5f4f0 text,
   #a3a3a3 muted, lime #caff38 with #0f0f0f text on lime), site font stacks, lime focus ring and selection.
   All class names and the CSP-safe bar-height classes are unchanged.
6. **"CSP blocks the use of eval" on /admin: not our code.** The admin pages load only /admin/admin.css
   and /admin/admin.js (a 4-line confirm() helper); no file of ours uses eval, `new Function` or string
   timers. On localhost:8000 the response has no CSP header at all (php -S ignores .htaccess), and
   login.php loads no script, so the issue comes from a browser extension that injects its own
   script or frame (for example a password manager or translator). To confirm, open /admin in a private
   window with extensions off: the issue should not appear (not tested by the assistant).
7. **Checks:**
   - `php -l` on all 16 .php files (C:\xampp\php\php.exe): no syntax errors. html-validate: no errors.
   - /admin/, index.php (all tabs) and project.php without login: 302 to /admin/login.php. admin.css and
     admin.js: 200. Screenshot of the login page checked.
   - **Bug found and fixed (AC-13):** `check_csrf()` in admin/_auth.php accepted a POST with no token when
     the session had no token yet (a fresh session, or right after login), because `hash_equals('', '')`
     is true. It now rejects an empty sent or stored token. Re-tested: no token → 400, wrong token → 400.
     The first test (before the fix) reached the password check, so it counted as one wrong login attempt
     for localhost; it expires after 15 minutes.
   - /a/b/c on localhost:8000 shows index.html, not 404.html, and /api/_lib.php and PHPMailer files
     return 200 with an empty body (nothing leaks). This is php -S behaviour: it ignores .htaccess.
     On Apache (InfinityFree, or XAMPP Apache) `ErrorDocument 404` and the deny rules apply.
