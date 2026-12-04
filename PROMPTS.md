# Claude Code prompts

**Build order (decided in step 0b, because of the 6 December deadline):**
**0 → 0b → 1 → 3 → 4 → 5 → 7 → 2 → 3b → 3c → 6 → 8**
(the site is deployed early; interactions, badge/skill tree, CTF and the 3D avatar come after it is live).
The sections below keep their numbers; run them in the order above.

How to use:
- Open this folder in VS Code, open Claude Code, paste ONE prompt at a time.
- After each step: check the result in the browser, then commit with the message given.
- Save every prompt + Claude Code's full answer in docs/ai-log/NN-name.md (Task 4 and Task 7 evidence).
  Prompt 1 is your "exact initial prompt"; keep its first output unchanged.

---------------------------------------------------------------------------------------------------
## 0 · Plan only (no edits)
```
Read AGENTS.md and content.md, look at docs/design/ (the ui-*.png mockups and prototype-scroll.html)
and at the existing code in public/ (assets/js/*.js, api/, admin/, i18n/, .htaccess).
Tell me in short bullet points:
1. which existing files you will reuse as they are, which you will change, which you will create;
2. the order you will build things in;
3. anything in AGENTS.md or content.md that is unclear or contradicts the existing code.
Do not edit any files yet.
```
Commit before starting: `git add . && git commit -m "chore: add requirements, design, kit and agent instructions"`

---------------------------------------------------------------------------------------------------
## 1 · Main page: structure, design, languages  (your EXACT INITIAL PROMPT for Task 4)
```
Build public/index.html, public/assets/css/site.css and the i18n texts, following AGENTS.md exactly.

- One scrolling page with sections #home, #projects, #about, #education, #life, #playground, #contact,
  laid out like docs/design/ui-desktop-*.png and ui-mobile.png, dark theme. Take every word from content.md.
- Header: logo "AR." (lime dot), 7 section links, KZ / RU / EN switch (data-lang buttons for the existing
  i18n.js), sound toggle button (logic comes later), mobile menu button with aria-expanded.
- #home: eyebrow, big two-line name (second line outlined), tagline, buttons "Explore my work" (lime) and
  "About me", img/avatar-hero.webp in a thin circle, floating tags, sparkles, scroll hint.
- #projects: heading + an empty card grid container and a modal container; projects.js fills it later.
- #about: bio, facts grid (Based in, Focus, Languages, Off-screen), skill chips, img/avatar-sitting.webp.
- #education: timeline (KBTU 2024-2028, Lyceum No. 8 Talgar 2013-2024), subject cards grouped as in
  content.md, "currently studying", experience.
- #life: three achievement cards, polaroid photos (marathon-finish, football-stadium, brooklyn-bridge with
  captions), hobby chips, future plans.
- #playground: terminal markup (title bar, output with aria-live, input form) and an empty box for the
  3D avatar that shows img/avatar-arms-crossed.webp for now.
- #contact: big "Let's connect", links (email, GitHub, LinkedIn, Telegram), the contact form that the
  existing contact.js expects (name, email, message, hidden honeypot "website", error slots, status line),
  the privacy statement from content.md.
- Footer: © 2026 Alikhan Ryskulov, link to how-built.html, the build-info span from build-info.js,
  back-to-top link.
- Put ALL visible text, alt texts, aria-labels, the title and meta description into public/i18n/en.json,
  ru.json and kk.json (same keys; keep only keys that the code uses). Write natural Russian and Kazakh.
  English stays in the HTML as the no-JS fallback.
- No inline scripts, no style="" attributes (strict CSP).
When done: list the files, tell me how to open it with Live Server (public/ folder), and list any
Kazakh or Russian phrases I should double-check.
```
Check: open public/index.html with Live Server; switch KZ/RU/EN; resize to phone width.
Commit: `feat: main page layout, dark theme and three languages`

---------------------------------------------------------------------------------------------------
## 2 · Interactions
```
Create public/assets/js/effects.js, terminal.js and sound.js and load them from main.js.
Implement interactions 1-7 and 9-12 from AGENTS.md (hero tilt, header/side dots/progress bar, reveal on
scroll, polaroid hover, terminal, sound toggle, live status pill, lime selection + copy note, terminal
themes + Konami code, December snow; project-card ink hover was already built in Prompt 3).
For 9-12 look at docs/design/canvas/ (Addons, Claps, Terminal, Main boards) for BEHAVIOUR only: read
docs/design/canvas/README.md first; do not copy their layout, fonts or text.
Terminal replies and help text come from the i18n files and switch language with onLangChange.
Everything must be disabled with prefers-reduced-motion and work with keyboard and touch.
Check AC-07, AC-10, AC-12 and tell me the results.
```
Commit: `feat: scroll effects, terminal, status pill, snow and sound toggle`

---------------------------------------------------------------------------------------------------
## 3 · Projects from the API + modal
```
Adapt public/assets/js/projects.js to the new design:
- remove the tag filter, the search box and the URL state (dropped feature);
- render the projects from /api/projects.php?lang=<current> as the dark cards from
  docs/design/ui-desktop-projects.png, with the ink hover effect;
- clicking or pressing Enter on a card opens an accessible modal (role="dialog", aria-modal, focus trap,
  Esc and backdrop close, focus returns to the card) with title, summary, "My role", tags and a
  "View on GitHub" link (target _blank, rel noopener noreferrer);
- if /api is not reachable (Live Server, no PHP), load /data/sample-projects.<lang>.json (en, ru, kk)
  instead and show a small note "Demo data";
- reload the projects when the language changes;
- build all DOM with createElement/textContent.
Check AC-05, AC-06, AC-10.
```
Commit: `feat: project cards and details modal`

---------------------------------------------------------------------------------------------------
## 3b · Lanyard badge + skill tree (in #about)
```
Implement AGENTS.md interactions 13 (lanyard badge) and 14 (skill tree) inside #about, in our dark design,
in a new public/assets/js/about.js loaded from main.js.
Read docs/design/canvas/README.md, then docs/design/canvas/Main.dc.html (badge) and SkillTree.dc.html
for behaviour only. Put img/avatar-sitting.webp somewhere sensible in #about or #life if the badge
replaces it. All text in the i18n files; skills only from content.md; skill-tree project nodes scroll to
and open the matching project card. Keyboard and touch must work; on phones the tree becomes a list.
Check AC-15 and AC-12.
```
Commit: `feat: lanyard badge and skill tree`

---------------------------------------------------------------------------------------------------
## 3c · Capture-the-flag mode
```
Implement AGENTS.md interaction 15 (capture the flag). Read docs/design/canvas/CTF.dc.html for the idea
only. Create public/assets/js/ctf.js, public/vault/index.html (noindex, same design, shows flag 4),
add "Disallow: /vault/" to robots.txt, put flag 1 as an HTML comment in index.html and flag 5 in the
footer. Store only SHA-256 hashes of the flags in ctf.js and check input with crypto.subtle.
Progress is saved in localStorage; a "reset" button clears it. Contacts and content are never hidden.
Write the flags and their hashes into docs/ctf-solutions.md (so I can explain them; this file is not
deployed). Check AC-16 and AC-10.
```
Commit: `feat: capture-the-flag mode`

---------------------------------------------------------------------------------------------------
## 4 · Back end locally (PHP + MySQL + admin + contact + stats)
```
Help me run the back end on my Windows laptop and test it:
1. tell me the easiest way to get PHP 8 + MySQL (XAMPP or Laragon) with exact steps;
2. create the database, run setup/schema.sql, then setup/seed-projects.sql;
3. create public/api/config.php from config.example.php with local values and debug = true
   (confirm it is git-ignored);
4. start: php -S localhost:8000 -t public
5. create my admin password hash with public/setup/hash.php.
Then check together with me: projects load from the API in all 3 languages, the contact form saves a
message that appears in /admin → Messages, /admin login works and locks after 5 wrong passwords,
a visit with ?track=1 appears in /admin → Stats, no cookie is set on the public page.
Fix anything that fails. Also add the "My role" fields (role_en/ru/kk) where they are still missing.
Fix the admin login lockout so only wrong passwords count, keyed by IP only (not User-Agent); make /admin
Stats use the same Almaty date as track.php instead of CURDATE().
```
Commit: `feat: working back end, admin panel and stats`  (make sure config.php is NOT committed)

---------------------------------------------------------------------------------------------------
## 5 · how-built page, 404, SEO files, security headers
```
1. Rewrite public/how-built.html in the same dark design and languages: describe the REAL architecture
   (one page + PHP API + MySQL + admin + cookie-free stats + GitHub Actions + strict CSP; describe only
   what is built so far: the three.js avatar comes later in Prompt 6, add it to this page then).
   Remove every mention of claps, PWA/offline, filters/search and service workers (dropped features).
2. Restyle public/404.html in the same design (translated).
3. Check sitemap.xml, robots.txt and the Open Graph tags on index.html (og-image.png, title, description).
4. Review public/.htaccess: CSP must allow only what the site really uses ('self'); confirm there are no
   inline scripts/styles left; HTTPS redirect; config.php blocked; 404 page.
Then load every page and confirm there are no "Refused to load" errors in the console.
```
Commit: `feat: how-built page, 404, SEO files and security headers`

---------------------------------------------------------------------------------------------------
## 6 · 3D mini-me
```
Add the 3D caricature (AGENTS.md interaction 8) in public/assets/js/avatar3d.js.
- Use three.js ES module files from public/assets/js/vendor/ (three.module.min.js + three.core.min.js).
  If they are missing, tell me exactly which files to download from
  https://cdn.jsdelivr.net/npm/three/build/ and stop.
- Build the character from simple geometry and flat/toon materials, matching
  docs/design/avatar-3d-turnaround.png, avatar-3d-poses.png and avatar-3d-face.png: big head, short
  messy hair in rounded clumps, light-grey hoodie with hood, drawstrings and "KBTU" on the chest
  (CanvasTexture), black wide trousers, white sneakers without logos, black smartwatch on the left wrist.
- Idle breathing and sway, blinking, head follows the pointer, click/tap = wave. Terminal commands
  wave, jump, dance, dombyra, football, reset (add them to help, translated).
- Start the renderer only when #playground is visible, pause when hidden, cap pixel ratio at 2.
- Fallback to img/avatar-arms-crossed.webp if WebGL is missing, reduced motion is on, or loading fails.
- Canvas role="img" with a translated aria-label; live region announces actions.
- Add three.js (version, MIT licence, file location) to README.md credits.
Finally explain in 6 simple sentences how the avatar is built and animated, for my defense.
```
Commit: `feat: 3D mini-me avatar`

---------------------------------------------------------------------------------------------------
## 7 · Automatic deploy (GitHub Actions)
```
Walk me through the first automatic deploy:
1. create the MySQL database on InfinityFree, run setup/schema.sql and setup/seed-projects.sql in phpMyAdmin;
2. upload public/api/config.php (real values, debug = false) once by FTP to htdocs/api/;
3. create the admin password on the server with setup/hash.php, then delete htdocs/setup/;
   Upload public/setup/hash.php by FTP yourself (CI skips it), use it, then delete it.
4. add GitHub secrets FTP_SERVER, FTP_USERNAME, FTP_PASSWORD (tell me exactly where to click);
5. delete InfinityFree's default htdocs/index2.html;
6. push to main and explain each step of the Actions run; fix anything the check job reports.
Done when the Actions tab is green and the live footer shows the version and commit.
```
Commit: whatever fixes were needed.

---------------------------------------------------------------------------------------------------
## 8 · Tests, review, docs (Tasks 6-7)
```
1. Create docs/test-plan.md with at least 12 tests covering navigation, KZ/RU/EN, responsive layout,
   keyboard access, alt text, forms and error messages, privacy, broken links and the deployed URL,
   admin login/CSRF, stats without cookies. Columns: ID, requirement/AC, steps, expected, actual, pass/fail.
2. Run the ones you can automatically (html-validate, php -l, link check, Lighthouse) and tell me which
   ones I must do by hand on my phone and with another person.
3. Do an agentic code review of the whole repo: list findings with file and line, and mark which you
   recommend accepting. Do NOT fix them yet; I will decide which to accept, correct or reject.
4. Update README.md (features, structure, run locally, deploy, credits/licences), docs/ARCHITECTURE.md and
   the ADRs so they describe the real final site (remove claps/PWA/filters), and add CHANGELOG entries.
```
Commit: `docs: test plan, review findings and final documentation`
