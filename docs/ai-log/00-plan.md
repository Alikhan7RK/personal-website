# 00 · Plan (Prompt 0)

- **Date and time:** 2026-12-04, 19:55 (Asia/Almaty, UTC+5)
- **Tool:** Claude Code in VS Code
- **Model:** Claude Opus 5.5 (`claude-opus-5-5`)
- **Mode:** Ask before edits

## Prompt

```
This is step 0 of building my personal website for my Software Engineering TSIS #01. Plan only.

Read AGENTS.md, content.md, PROMPTS.md and docs/design/canvas/README.md. Look at the design
references in docs/design/ (the ui-*.png mockups, avatar-3d-*.png, prototype-scroll.html and the
canvas boards) and at the existing code in public/ (assets/js/*.js, api/, admin/, i18n/, .htaccess,
how-built.html, 404.html) and setup/.

Then answer in short bullet points:
1. Which existing files you will reuse as they are, which you will change, and which you will create.
2. The order you will build things in, following the prompts in PROMPTS.md.
3. Anything in AGENTS.md, content.md or PROMPTS.md that is unclear, missing, or contradicts the
   existing code (for example function names, JSON keys, file paths, database columns).
4. Any risk you see for hosting on InfinityFree (free plan) or for the 6 December deadline.

Do NOT change any project files in this step. The only file you may create is the AI log below.

AI log (required for my report): create docs/ai-log/00-plan.md containing
- Title: "00 · Plan (Prompt 0)"
- Date and time (today, Asia/Almaty time)
- Tool: Claude Code in VS Code, and the exact model name you are running as
- Mode: Ask before edits
- "Prompt": this whole prompt, copied exactly, word for word, in a code block
- "Response": your full answer from points 1-4 above, exactly as you give it to me
- "Files changed": none except this log
Ask me before creating the file, then show me its path.
```

## Response

### 1. Files: reuse, change, create

**Reuse as they are**
- `public/assets/js/i18n.js`, `contact.js`, `track.js`, `build-info.js`
- `public/api/_lib.php`, `contact.php`, `track.php`, `projects.php` (it already returns `role`), `config.example.php`
- `public/admin/_auth.php`, `login.php`, `logout.php`, `admin.js`, `admin.css`
- `public/setup/hash.php`, `public/img/*`, `public/icons/*`, `sitemap.xml`, `.gitignore`, `.htmlvalidate.json`, `lighthouserc.json`

**Change**
- `main.js`: import the new modules.
- `projects.js`: remove the filter, search, URL state and `X-From-Cache` code. Add cards, the modal, the ink hover and the `/data/sample-projects.json` fallback.
- `i18n/en.json`, `ru.json`, `kk.json`: add all the new keys. Remove the old ones (PortSwigger intro, search/filter, `install`, `title_projects`, `title_contact`).
- `how-built.html`, `404.html`: new design. Remove claps, PWA, the install button, the links to `projects.html` and `contact.html`, and the `[REPO-NAME]` and score placeholders.
- `.htaccess`: remove the `sw.js` rule and add WebP caching.
- `robots.txt`: add `Disallow: /vault/`.
- `setup/schema.sql`: remove the old `INSERT` and make the `role_*` columns longer.
- `setup/seed-projects.sql` and both `sample-projects.json` files: real roles, the full text from content.md, and ru/kk versions.
- `admin/project.php`: allow longer roles and remove the "filter buttons" label.
- `admin/index.php`: fix the stats date (see point 3).
- `docs/ARCHITECTURE.md`, `docs/adr/*`, `CHANGELOG.md`: remove claps, PWA and filters.

**Create**
- `public/index.html`, `assets/css/site.css`
- `effects.js`, `terminal.js`, `sound.js`, `ctf.js`, `avatar3d.js`
- `assets/js/vendor/three.module.min.js`, `three.core.min.js`, `three-LICENSE.txt` (you download these)
- `public/vault/index.html`
- `README.md`, `docs/ctf-solutions.md`, `docs/test-plan.md`, `docs/ai-log/NN-*.md`

### 2. Build order

- **Order from PROMPTS.md:** 0 plan → 1 page, CSS and i18n → 2 interactions → 3 projects and modal → 3b badge and skill tree → 3c CTF → 4 local back end → 5 how-built, 404, SEO and headers → 6 3D avatar → 7 deploy → 8 tests and docs.
- **My recommendation, because of the deadline:** 1 → 3 → 4 → 7 (put a working site online early) → 2 → 5 → 3b → 3c → 6 → 8.
- Fix the schema and seed problems (point 3) during Prompt 3 or 4, before you import anything into the server database.

### 3. Unclear, missing or contradicting

**Database and project data**
- **Wrong projects in the database:** `setup/schema.sql` itself inserts 4 old projects, including Stratify and PortSwigger, which content.md forbids, plus `[placeholders]`. Then `seed-projects.sql` adds 4 more with different slugs, so you would end up with 8 projects.
- **Roles are out of date:** the seed and both sample JSON files still have `TODO_ROLE` for Wildlife and Smart Campus, but content.md now has both roles.
- **Role too long:** the Smart Campus role is about 215 characters. The `role_*` columns are `VARCHAR(160)`, and `admin/project.php` also rejects anything over 160.
- **Summaries and tags differ from content.md:**
  - NutriScan is missing "Three languages", "with Nurasyl" and the Food-101 / Central Asian Food datasets.
  - The tags add JWT, CI, Computer Vision and Tests, and leave out Ultralytics YOLO, Google Colab and Tailwind.
- **Demo data is English only:** `sample-projects.json` has only English, so with Live Server the projects will not switch language (AC-01). Also, `projects.js` has no fallback to it yet.

**Front-end code**
- `projects.js` expects old IDs (`project-search`, `tag-chips`, `projects-list`), and its links use `rel="noopener"` where Prompt 3 asks for `noopener noreferrer`.
- **Old translation keys:** Prompt 1 says "keep the keys that already exist", but AGENTS.md says "no unused code". I suggest keeping only the keys the JS uses (`contact.*`, `footer.built`, `footer.dev_build`, `footer.commit_title`, `projects.loading`, `projects.error`, `projects.empty`, `notfound.*`).
- **Language button label:** AGENTS.md and the mockups say "KZ", the current HTML says "ҚАЗ". The code stays `kk`.
- **Live Server root:** `i18n.js` loads files from `/i18n/…`, so Live Server must use `public/` as its root folder.
- **Where the badge and skill tree code goes:** AGENTS.md lists no module for them. I suggest a new `about.js`.

**Content questions**
- `alikhan-lake.webp` is meant for the "Home hero" in content.md, but the hero uses `avatar-hero.webp`. Where should the lake photo go: Life, About, or nowhere?
- The LinkedIn URL has tracking parameters (`utm_*`). Should I remove them on the site?

**Missing files**
- `README.md` (Prompts 6 and 8 assume it exists), the three.js vendor files, `assets/css/site.css`, and the ADR 0005 that `how-built.html` lists.
- `404.html` points its canonical link at itself. It should be `noindex` instead.

**Admin and setup**
- **Login lockout is weak:**
  - It counts every login attempt, not only wrong passwords.
  - It is keyed by IP + User-Agent, so changing the browser's User-Agent gets around the 5-attempt lockout.
- **Stats dates disagree:** Stats filters with `CURDATE()` (the MySQL server's time zone), but `track.php` saves dates in Almaty time.
- **hash.php is never uploaded:** CI skips `setup/**`, so for Prompt 7 step 3 you must upload `hash.php` by FTP yourself, then delete it.
- `package.json` `check:php` uses `find`, which does not work in PowerShell. Use Git Bash.
- The prompt you gave me differs from Prompt 0 in PROMPTS.md. The log will use your version.

### 4. Risks

**Deadline**
- Today is 4 December, so about 2.5 days remain for 9 prompts. Treat 3b, 3c and 6 (badge and skill tree, CTF, 3D avatar) as optional.
- Deploy early (Prompt 7 right after 4), so hosting problems show up while there is still time.

**InfinityFree**
- **Cookie on first visit:** InfinityFree's anti-bot check sets a `__test` cookie on a visitor's first request. This conflicts with "no cookies" (AC-14 and the privacy statement), and it can block non-browser tools that test the live URL. Check this on the real site and word the privacy text honestly if needed.
- **HTTPS order:** turn on HTTPS in the control panel and check it before the forced-HTTPS redirect and HSTS go live. Otherwise the site becomes unreachable.
- **Headers:** check that the CSP and other headers are really sent (`mod_headers`).
- **Database:** MySQL runs on a separate host and can only be used through phpMyAdmin. Fix `schema.sql` before importing it.
- **FTP deploy:** FTP can be slow or time out on the first full upload. Check the hit and entry-process limits too.

**CI**
- The check job fails right now: there is no `index.html`, and the link checker will report `/projects.html` and `/contact.html`. That blocks the deploy.
- Lighthouse accessibility and SEO below 0.9 are set as "error", so a low score also blocks the deploy.

**Size**
- three.js is about 700 KB. Load it only when #playground comes into view.

## Files changed

None except this log (`docs/ai-log/00-plan.md`).
