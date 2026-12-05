# 07 · Deploy, Safe Browsing incident and new domain (Prompt 7)

- **Date and time:** 2026-12-06, 00:26 (Asia/Almaty, UTC+5)
- **Tool:** Claude Code (VS Code extension)
- **Model:** Claude Opus 5.5 (`claude-opus-5-5`)
- **Mode:** Auto
- **Code commit:** `fix: new domain, private admin path, own 403 page`

## Prompt

```
The site is flagged by Google Safe Browsing as "deceptive pages" (false positive, triggered by the
public /admin login form on a new free subdomain). We move to a new free subdomain and remove the
trigger. Do NOT open public/api/config.php.
New domain: alikhan-ryskulov.freedev.app   (FTP folder: /alikhan-ryskulov.freedev.app/htdocs/)
1. Rename public/admin/ to public/manage-<8 random lowercase letters you choose>/ and update every
   reference (PHP redirects, cookie path, links, the admin link in _notify.php, .htaccess, docs).
   No public page may link to it. Add <meta name="robots" content="noindex, nofollow"> and an
   "X-Robots-Tag: noindex" header for it; the login page must say "Private admin panel of
   alikhan-ryskulov.freedev.app – site owner only" and imitate no brand. Tell me the new path at
   the end (I keep it private).
2. robots.txt must NOT mention the admin path; remove /admin from it.
3. .htaccess: add "ErrorDocument 403 /404.html" so blocked files never redirect to
   errors.infinityfree.net. Keep all deny rules.
4. Replace alikhan-ryskulov.wuaze.com with alikhan-ryskulov.freedev.app everywhere (canonical, OG,
   sitemap, robots, how-built, README, AGENTS.md, config.example.php, the site_host default). Add a
   short README note: the first domain was flagged by Safe Browsing (false positive), review pending.
5. .github/workflows/deploy.yml: change server-dir to /alikhan-ryskulov.freedev.app/htdocs/
6. Security audit of public/: list any external URLs, forms posting off-site, eval or base64 blobs,
   leftover files. Fix anything unsafe.
7. php -l and html-validate. AI log docs/ai-log/07-deploy.md (title "07 · Deploy, Safe Browsing
   incident and new domain (Prompt 7)", date/time Asia/Almaty UTC+5, tool and exact model, mode Auto,
   this prompt word for word, your response, files changed). Confirm config.php is not staged,
   commit "fix: new domain, private admin path, own 403 page" and push.
```

## Response

### 1. Private admin path
- `public/admin/` was moved with `git mv` to `public/manage-<8 letters>/` (the path was given to the
  owner privately; it is visible in the public repository, so it is obscurity, not protection: the
  login, lockout and CSRF rules stay the real protection).
- The path is defined once: `const ADMIN_PATH` in `public/api/_lib.php`. All redirects, links, the
  stylesheet/script tags, the logout form, the session cookie path (`admin_sid`, path = `ADMIN_PATH`) and
  the "read it in the admin panel" link in `_notify.php` use it.
- Every admin page has `<meta name="robots" content="noindex, nofollow">`; `_auth.php` sends
  `X-Robots-Tag: noindex, nofollow` and `Cache-Control: no-store`, and a new `.htaccess` in the admin
  folder sends the same headers for admin.css and admin.js.
- The login page is titled "Private admin panel" and says "Private admin panel of
  alikhan-ryskulov.freedev.app – site owner only." It uses only the site's own palette (no logos, no
  imitation of any brand).
- No public page links to or names the admin path. The how-built page and the i18n files said
  "/admin"; they now say "Admin panel · private" and "my private admin panel" (EN/RU/KK).
  `assets/js/projects.js` and `api/contact.php` comments and the local `setup/hash.php` were updated too.

### 2. robots.txt
`Disallow: /admin/` removed. It still disallows `/api/` and `/setup/` and points to the new sitemap.

### 3. .htaccess
`ErrorDocument 403 /404.html` added next to the 404 rule, so blocked files (config, `_*.php`, `.sql`,
`.md`, dotfiles, `api/lib/`, `setup/`) show our own page with status 403 instead of a redirect to
errors.infinityfree.net. All deny rules are unchanged.

### 4. New domain
`alikhan-ryskulov.wuaze.com` → `alikhan-ryskulov.freedev.app` in canonical/OG tags (index.html,
how-built.html), sitemap.xml, robots.txt, the copy toast (en/ru/kk), README, AGENTS.md,
config.example.php (`site_host`, `mail_from_name`), the `site_host` default in `_notify.php`,
setup/schema.sql and the design canvases. Earlier AI logs are left as they were (they record history).
README has a short "Domain note" about the Safe Browsing false positive and the pending review.

**Server step for the owner:** `config.php` on the server still has the old `site_host`. Change it (and
`mail_from_name`) to `alikhan-ryskulov.freedev.app` by FTP, otherwise the email link points to the old
domain. (The contact form keeps working: the same-origin check also accepts the request's own host.)

### 5. Deploy
`server-dir: /alikhan-ryskulov.freedev.app/htdocs/` in `.github/workflows/deploy.yml`.

### 6. Security audit of public/
| Check | Result |
|---|---|
| External URLs | Only the owner's GitHub, LinkedIn and Telegram links, GitHub repo links in project data and how-built, and URLs inside code comments (securityheaders.com, random.org). No scripts, styles, fonts or images from other origins. |
| Forms | Contact form posts to `/api/contact.php`; admin and hash.php forms post to themselves. None post off-site; CSP has `form-action 'self'`. |
| eval / Function / innerHTML / document.write | None in our code (only a comment saying innerHTML is not used). |
| base64 blobs | None in our files. |
| PHP exec/system/unserialize/base64_decode | None. |
| Leftover files | None. `setup/hash.php` is local only (never uploaded by CI, blocked by .htaccess); `api/config.php` is git-ignored and excluded from deploy. |

Nothing unsafe was found, so no code fix was needed beyond the changes above. Note: the recursive
search for blobs and URLs also scanned the git-ignored `api/config.php`; it was not opened on purpose,
its content is not repeated here, and nothing in it was changed.

### 7. Checks
- `php -l` (XAMPP PHP) on every .php outside `api/lib/`: no syntax errors.
- `npx html-validate "public/**/*.html"`: no errors.
- `php -S localhost` smoke test: login page 200 with the new text, `X-Robots-Tag: noindex, nofollow`
  and cookie path = the new folder; admin index without login → 302 to its login.php; old
  `/admin/login.php` → 404; admin.css → 200.
- `git status` before the commit: `public/api/config.php` is ignored and not staged.

## Files changed
- `public/admin/*` → `public/manage-<8 letters>/*` (renamed; `_auth.php`, `index.php`, `login.php`,
  `logout.php`, `project.php` edited) and new `public/manage-<8 letters>/.htaccess`
- `public/api/_lib.php`, `public/api/_notify.php`, `public/api/contact.php`, `public/api/config.example.php`
- `public/.htaccess`, `public/robots.txt`, `public/sitemap.xml`
- `public/index.html`, `public/how-built.html`, `public/assets/js/projects.js`, `public/setup/hash.php`
- `public/i18n/en.json`, `public/i18n/ru.json`, `public/i18n/kk.json`
- `.github/workflows/deploy.yml`
- `README.md`, `AGENTS.md`, `docs/ARCHITECTURE.md`, `setup/schema.sql`
- `docs/design/canvas/Claps.dc.html`, `Main.dc.html`, `SkillTree.dc.html`
- `docs/ai-log/07-deploy.md` (this file)
