# Alikhan Ryskulov · personal website

Portfolio of Alikhan Ryskulov, Information Systems student at KBTU (Almaty).
Live: https://alikhan-ryskulov.freedev.app

> Domain note: the first domain (alikhan-ryskulov.wuaze.com) was flagged by Google Safe Browsing as
> "deceptive pages". This is a false positive, most likely caused by a public `/admin` login form on a new
> free subdomain; a review is pending. The site moved to this domain, and the admin panel now lives at an
> unlinked path that is not listed in robots.txt and sends `noindex`.

- Front end: plain HTML, CSS and JavaScript modules in `public/` (no build step), in Kazakh, Russian and English.
- Back end: PHP 8 + MySQL on InfinityFree (`public/api/`, private admin panel in `public/manage-igmaolxq/`).
- Deploy: push to `main` → GitHub Actions uploads `public/` by FTP.

## Run locally

- Front end only: open the folder in VS Code and start Live Server (`.vscode/settings.json` makes `public/` the root).
  Without PHP, projects load from `public/data/sample-projects.<lang>.json`.
- Full site: create the database from `setup/schema.sql` and `setup/seed-projects.sql`, copy
  `public/api/config.example.php` to `public/api/config.php`, then run `php -S localhost:8000 -t public`.
- Email notifications on Windows XAMPP: XAMPP's PHP has no current CA bundle, so Gmail SMTP fails with
  `certificate verify failed`. Download https://curl.se/ca/cacert.pem to `C:\xampp\php\extras\ssl\cacert.pem`
  and set `openssl.cafile` and `curl.cainfo` to that path in `C:\xampp\php\php.ini`. Never turn off
  certificate verification in the code. If it still fails, an antivirus that scans email or HTTPS (Avast
  Mail Shield did here) may be replacing Gmail's certificate: turn off its outbound SMTP scanning.

More detail: `AGENTS.md` (rules), `docs/ARCHITECTURE.md`, `docs/ai-log/` (prompts and answers).

## Credits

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
- Avatar illustrations (`public/img/avatar-*.webp`): AI-generated likeness of Alikhan, made by him with ChatGPT.
