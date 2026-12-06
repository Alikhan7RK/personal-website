# Alikhan Ryskulov · personal website

Portfolio of Alikhan Ryskulov, Information Systems student at KBTU (Almaty), in Kazakh, Russian and English.
Live: https://alikhan-ryskulov.freedev.app · Version 1.1.0 ([CHANGELOG](CHANGELOG.md))

> **Safe Browsing note.** The first domain (alikhan-ryskulov.wuaze.com) was flagged by Google Safe Browsing
> as "deceptive pages". This was a false positive, most likely caused by a public `/admin` login form on a new
> free subdomain; a review is pending. The site moved to this domain, and the admin panel now lives at an
> unlinked path that is not listed in robots.txt and sends `noindex`. For the same reason the planned
> capture-the-flag game (hidden and encoded flags) was dropped: such content could look suspicious to scanners.
> See [ADR 0005](docs/adr/0005-safe-browsing-private-admin-no-ctf.md).

## Features

- **One scrolling page** with seven sections: Home, Projects, About, Education, Life, Playground, Contact; plus
  a "How this site is built" page and a 404 page.
- **Three languages** (KZ/RU/EN) from JSON files; the choice is remembered; projects come from the API in the
  chosen language.
- **Interactions:** hero avatar that tilts toward the pointer, floating tags and sparkles; sticky header with the
  active section, side dots, a scroll-progress bar and a live Almaty status pill; reveal on scroll; project cards
  with an ink hover and an accessible modal; polaroid photos; lanyard ID badge you can drag and flip; skill tree;
  Playground terminal with commands, themes and history; mini-me made of real avatar poses that react to the terminal (optional 3D model with three.js, loaded only on request);
  sound toggle (off by default); copy toast; December snow. Everything works with the keyboard and on a phone,
  and all motion stops with `prefers-reduced-motion`.
- **Contact form** with client and server validation, honeypot and rate limit. Messages are stored in MySQL and
  read in the admin panel; optional email notification through Gmail SMTP.
- **Private admin panel:** login with lockout, projects create/edit/hide/delete, messages, stats.
- **Cookie-free statistics:** daily totals only, no IP addresses, visitor hashes deleted after 2 days, nothing
  sent with Do Not Track / Global Privacy Control.
- **Security:** HTTPS, HSTS, strict Content-Security-Policy (`'self'` only), prepared statements, CSRF tokens,
  same-origin checks, secrets only in a git-ignored `config.php`.
- **Build info** (version + commit) in the footer; automatic checks and deploy with GitHub Actions.

## Structure

```
public/            everything that is deployed (= htdocs)
  index.html, how-built.html, 404.html, .htaccess, robots.txt, sitemap.xml, icons/
  assets/css/site.css            all styles
  assets/js/                     main.js + one ES module per feature, vendor/ = three.js
  i18n/                          en.json, ru.json, kk.json
  data/                          demo projects for Live Server (same data as the seed)
  img/                           WebP photos and avatar pictures
  api/                           PHP JSON endpoints, _lib.php, config.example.php, lib/phpmailer/
  <admin>/                       private admin panel (path not published)
  setup/hash.php                 local password-hash helper (never deployed)
setup/             schema.sql + seed-projects.sql (MySQL)
tests/             automatic checks for the test plan (see tests/README.md)
docs/              ARCHITECTURE.md, adr/, test-plan.md, review-findings.md, ai-log/, design/
.github/workflows/deploy.yml     checks + FTP deploy
AGENTS.md          rules for AI coding agents · content.md: source of truth for every fact on the site
```

## Run locally

- **Front end only:** open the folder in VS Code and start Live Server (`.vscode/settings.json` makes `public/`
  the root). Without PHP, projects load from `public/data/sample-projects.<lang>.json`.
- **Full site:** in XAMPP start MySQL, create a database and run `setup/schema.sql`, then
  `setup/seed-projects.sql`. Copy `public/api/config.example.php` to `public/api/config.php` and fill it in
  (make the admin password hash with `public/setup/hash.php`). Then run
  `C:\xampp\php\php.exe -S localhost:8000 -t public` (or `npm run dev` with PHP on PATH) and open
  http://localhost:8000.
- **Checks:** `npm run check` (php -l + html-validate). Browser and API tests: see [tests/README.md](tests/README.md).
- **Email notifications on Windows XAMPP:** XAMPP's PHP has no current CA bundle, so Gmail SMTP fails with
  `certificate verify failed`. Download https://curl.se/ca/cacert.pem to `C:\xampp\php\extras\ssl\cacert.pem`
  and set `openssl.cafile` and `curl.cainfo` to that path in `C:\xampp\php\php.ini`. Never turn off
  certificate verification in the code. If it still fails, an antivirus that scans email or HTTPS (Avast
  Mail Shield did here) may be replacing Gmail's certificate: turn off its outbound SMTP scanning.

## Deploy

Push to `main` → GitHub Actions ([deploy.yml](.github/workflows/deploy.yml)):
1. **check:** PHP lint, HTML validation, JSON check, `?v=dev` cache-busting check, link check, Lighthouse.
2. **deploy:** writes `build-info.json`, stamps the commit into every `?v=dev`, uploads `public/` by FTP to
   InfinityFree (without `api/config.php` and `setup/`).

One-time setup: repository secrets `FTP_SERVER`, `FTP_USERNAME`, `FTP_PASSWORD`, and `api/config.php` uploaded
once by hand to the server.

## Documentation

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): components, database, request flows, deployment
- [docs/adr/](docs/adr/README.md): architecture decision records
- [docs/test-plan.md](docs/test-plan.md) and [tests/](tests/README.md): 25 tests with traceability and results
- [docs/review-findings.md](docs/review-findings.md): code review with the owner's decisions
- [docs/ai-log/](docs/ai-log/): every AI prompt and response used to build the site

## Credits and licences

- **three.js r187** (version 0.187.0), MIT licence, © 2010–2026 three.js authors. Used for the 3D mini-me in
  `public/assets/js/avatar3d.js`.
  - Files: `public/assets/js/vendor/three.module.min.js` and `public/assets/js/vendor/three.core.min.js`,
    licence text in `public/assets/js/vendor/three-LICENSE.txt`.
  - Source: https://cdn.jsdelivr.net/npm/three@0.187.0/build/. Since r187 the npm package has no `.min.js`
    files, so these are jsDelivr's minified copies of `three.module.js` and `three.core.js`.
  - One local change: in `three.module.min.js` the import `./three.core.js` was changed to
    `./three.core.min.js` so it loads the minified core next to it (the site's CSP does not allow an import map).
- **PHPMailer 6.12.0**, LGPL-2.1 licence, © the PHPMailer authors (Marcus Bointon, Jim Jagielski, Andy Prevost,
  Brent R. Matzelle). Sends the optional email notification for new contact messages through Gmail SMTP
  (`public/api/_notify.php`).
  - Files: `public/api/lib/phpmailer/src/PHPMailer.php`, `SMTP.php`, `Exception.php`, licence text in
    `public/api/lib/phpmailer/LICENSE`. Unmodified; loaded with `require_once` (no Composer).
  - Source: https://github.com/PHPMailer/PHPMailer/tree/v6.12.0. `/api/lib/` is blocked from the web in `.htaccess`.
- **puppeteer-core** (Apache-2.0), only for the tests in `tests/` (dev dependency, never deployed).
- **Dombyra sound** (`public/audio/dombra.mp3`, Playground `dombyra` command and pose button): a 2.5-second excerpt
  (1:37.6–1:40.1, mono, high-pass 70 Hz, loudness-normalized, 0.05 s fade in / 0.4 s fade out, MP3 96 kbps) of
  the video **"Moon and stars"** by **Rustem4397** (own work, Wiki Loves Folklore 2023, Kazakhstan),
  licence **CC BY-SA 4.0** (https://creativecommons.org/licenses/by-sa/4.0/).
  - Source: https://commons.wikimedia.org/wiki/File:Moon_and_stars.webm
    (file: https://upload.wikimedia.org/wikipedia/commons/2/29/Moon_and_stars.webm).
  - The excerpt is a derivative and is shared under the same licence, CC BY-SA 4.0. Credit is also shown on
    `how-built.html`.
- Avatar illustrations (`public/img/avatar-*.webp`): AI-generated likeness of Alikhan, made by him with ChatGPT.
- Built with the help of Claude Code (Anthropic); every prompt and answer is in `docs/ai-log/`.
