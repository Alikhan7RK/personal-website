# 00b · Fixes before building

- **Date and time:** 2026-12-04, 20:08 (Asia/Almaty, UTC+5)
- **Tool:** Claude Code in VS Code
- **Model:** Claude Opus 5.5 (`claude-opus-5-5`)
- **Mode:** Edit automatically

## Prompt

```
Step 0b: fix the problems you found in Prompt 0, before Prompt 1. My decisions:

1. setup/schema.sql: remove the whole INSERT INTO projects block at the end (Stratify, PortSwigger etc.).
   Make role_en/role_ru/role_kk VARCHAR(300). Projects are inserted only by setup/seed-projects.sql.
2. setup/seed-projects.sql: rewrite it from content.md so titles, summaries, roles and tags match content.md
   exactly (tags = the "Tech" line), with natural Russian and Kazakh versions. No TODO_ROLE left.
   public/admin/project.php: role limit 300 characters, and remove the "used for the filter buttons" text.
3. Demo data: replace public/data/sample-projects.json and setup/sample-projects.json with
   public/data/sample-projects.en.json, .ru.json and .kk.json (same format as the API response), so the
   projects switch language with Live Server too. Note this in AGENTS.md (Commands section).
4. Privacy: InfinityFree's anti-bot check may set a technical "__test" cookie. Update the privacy statement
   in content.md: "This website's own code sets no cookies; the free hosting provider may set one technical
   security cookie to block bots." Keep the rest of the statement. Change AC-14 in AGENTS.md to
   "A visit is counted in /admin → Stats without any cookie set by our own code."
5. lighthouserc.json: change accessibility and seo from "error" to "warn" (keep minScore 0.9), so a score
   problem never blocks the deploy; we fix scores in Prompt 8.
6. Language buttons show "KZ / RU / EN" (code stays kk). Keep only i18n keys that the code uses.
7. Badge and skill tree go into a new public/assets/js/about.js: add it to AGENTS.md.
8. Update PROMPTS.md: build order is 1 → 3 → 4 → 5 → 7 → 2 → 3b → 3c → 6 → 8 (say so at the top), and add
   to Prompt 4: "Fix the admin login lockout so only wrong passwords count, keyed by IP only (not
   User-Agent); make /admin Stats use the same Almaty date as track.php instead of CURDATE()".
   Add to Prompt 7: "Upload public/setup/hash.php by FTP yourself (CI skips it), use it, then delete it."
9. package.json check:php: make it work in PowerShell too, or note in AGENTS.md to run it in Git Bash.
10. public/404.html: replace the canonical link with <meta name="robots" content="noindex">.

Do not build index.html or any page design yet.

AI log: create docs/ai-log/00b-fixes.md with title "00b · Fixes before building", date and time
(Asia/Almaty, UTC+5), tool and exact model, mode (Edit automatically), this prompt word for word in a
code block, your full response, and the list of files changed.
At the end, list every file you changed.
```

## Response

All 10 fixes are done. I did not build index.html or any page design.

**1. Schema.** I removed the old `INSERT` block (Stratify, PortSwigger, CineTrack, object-detector) from `setup/schema.sql`. The `role_en`, `role_ru` and `role_kk` columns are now `VARCHAR(300)`. A comment says projects come only from `seed-projects.sql`.

**2. Seed and admin.**
- `setup/seed-projects.sql` is rewritten from content.md:
  - The English titles, summaries and roles are copied word for word.
  - The tags are exactly the "Tech" lines, for example `Python,Ultralytics YOLO,Google Colab` and `TypeScript,React,Vite,Tailwind,unit tests`.
  - No `TODO_ROLE` is left. The longest role is Smart Campus in Russian, at 239 characters, under the 300 limit.
- `admin/project.php` now has a 300-character limit, both in the server check and in `maxlength`. The tags label now reads just "Tags (comma-separated)".

**3. Demo data.**
- I generated `public/data/sample-projects.en.json`, `.ru.json` and `.kk.json` from the same data as the seed, so they cannot differ from it.
- They use the API format: `{ lang, projects: [{ slug, title, summary, role, tags, url, repo, image, updated }] }`.
- I deleted both old `sample-projects.json` files.
- AGENTS.md now explains this in the layout and in Commands, including that a changed project must be updated in all 4 files.
- Note: `projects.js` does not load these files yet. That is part of Prompt 3.

**4. Privacy.**
- The content.md statement now says: "This website's own code sets no cookies; the free hosting provider may set one technical security cookie to block bots. The website uses no third-party analytics." The rest is unchanged.
- AC-14 is updated in AGENTS.md.

**5. Lighthouse.** Accessibility and SEO are now `"warn"`, with minScore 0.9 kept.

**6. Languages.**
- The KZ buttons in `how-built.html` and `404.html` now say "KZ" instead of "ҚАЗ". The code stays `kk`. I changed the same label in how-built's text and in `docs/ARCHITECTURE.md`.
- I removed the i18n keys that no HTML, JS or PHP file uses, from all three files: `meta.title_projects`, `meta.title_contact`, all of `home.*` (including the PortSwigger intro), `projects.title`, `intro`, `search_label`, `search_placeholder` and `filter_label`, and `contact.title`, `intro`, `name`, `email`, `message` and `send`.
- Some keys stay because current code still uses them. `projects.all`, `projects.showing` and `projects.offline_note` are used by `projects.js`, and `footer.install` and `nav.*` by how-built.html and 404.html. They go away when Prompts 3 and 5 rewrite that code.

**7. about.js** is listed in the AGENTS.md layout, and Prompt 3b now names it.

**8. PROMPTS.md.**
- The new build order is at the top: 0 → 0b → 1 → 3 → 4 → 5 → 7 → 2 → 3b → 3c → 6 → 8.
- The lockout and Stats date fix is added to Prompt 4, and the hash.php FTP step to Prompt 7.
- I also fixed lines that the new order or your decisions made wrong:
  - Prompt 1 now says "keep only keys that the code uses".
  - Prompt 2 says the ink hover was already built in Prompt 3.
  - Prompt 3 points to `sample-projects.<lang>.json`.
  - Prompt 5 says to describe only what is built so far, because the avatar comes after it.

**9. check:php** is now a Node one-liner that finds every `.php` in `public/` and runs `php -l` on each. It works the same in PowerShell, cmd, Git Bash and CI. I ran it in PowerShell and Git Bash: both stop with "php not found: install PHP 8 and add it to PATH", because PHP isn't installed yet (Prompt 4). AGENTS.md has a note about it.

**10. 404.html** now has `<meta name="robots" content="noindex">` instead of the canonical link.

**Checks:** all 3 i18n files, the 3 demo files, `lighthouserc.json` and `package.json` parse as valid JSON. The PHP and HTML validators were not run: PHP isn't installed yet, and html-validate runs in CI.

**Please check these translations:**
- Kazakh: "буйвол" (or "су сиыры"?), "командаласпен код-ревью", "ЖИ көмекшілерімен".
- Russian: "товарищем по команде", "список «к просмотру»".

## Files changed

- `AGENTS.md`
- `PROMPTS.md`
- `content.md`
- `docs/ARCHITECTURE.md`
- `lighthouserc.json`
- `package.json`
- `public/404.html`
- `public/how-built.html`
- `public/admin/project.php`
- `public/i18n/en.json`, `public/i18n/ru.json`, `public/i18n/kk.json`
- `public/data/sample-projects.en.json`, `.ru.json`, `.kk.json` (new)
- `public/data/sample-projects.json` (deleted)
- `setup/sample-projects.json` (deleted)
- `setup/schema.sql`
- `setup/seed-projects.sql`
- `docs/ai-log/00b-fixes.md` (new, this log)
