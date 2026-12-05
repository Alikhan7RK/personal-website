# Changelog

All notable changes to the site. Versions follow [Semantic Versioning](https://semver.org/) (`MAJOR.MINOR.PATCH`); the current version is in `package.json` and shown in the site footer.

## [1.1.0] - 2026-12-06

Review fixes and final documentation (decisions in `docs/review-findings.md`).

### Fixed
- Admin panel shows message and project times in Almaty time (MySQL session time zone `+05:00`) (F-01)
- Visitor hashes in the rate limiter are deleted on every tracked visit, so none is kept longer than 2 days (F-04)
- The live API no longer accepts requests from a `localhost` origin; localhost is trusted only in development (F-08)
- Admin project form rejects protocol-relative (`//other-site`) and `http://` links; the GitHub link must start with `https://github.com/` (F-09)
- Admin pages have a favicon, so there is no 404 on every page load (F-10)

### Changed
- Lanyard badge flips in 0.4 s with a smooth ease-out, no overshoot (was 0.6 s with a long tail) (F-02)
- Capture-the-flag mode is out of scope: dropped on purpose after the Safe Browsing incident (F-03)

### Added
- `tests/`: headless Chrome tests, link check, live-site check and review-fix checks with a README
- Test plan re-run with the fixes (`docs/test-plan.md`, new test T25)
- README, architecture notes and ADRs updated to the final site; ADR 0005 on the Safe Browsing incident

### Known issues
- F-05 fast language clicks can end in the wrong language; F-06 very long Cyrillic/emoji messages (over 10 KB of JSON) get misleading errors; F-07 the hosting layer serves its own Referrer-Policy

## [1.0.0] - 2026-12-06

First public version at https://alikhan-ryskulov.freedev.app.

### Added
- One scrolling page with seven sections in Kazakh, Russian and English (JSON translation files)
- Dark design with hero tilt, floating tags, sticky header with status pill, side dots, progress bar and reveal on scroll
- Project cards from MySQL with ink hover and an accessible details modal (demo JSON files without PHP)
- Lanyard badge and skill tree in About; polaroid photos in Life
- Playground terminal with themes and history, and a three.js 3D mini-me with a picture fallback
- Sound toggle (off by default), copy toast, December snow, Konami code
- Contact form with client and server validation, honeypot and rate limit; messages stored in MySQL, optional email via Gmail SMTP (PHPMailer)
- Private admin panel: login with lockout, projects CRUD, messages, stats
- Cookie-free visitor statistics
- "How this site is built" page, 404 page, robots.txt, sitemap, security headers and strict Content-Security-Policy
- GitHub Actions pipeline: PHP lint, HTML validation, JSON and cache-busting checks, link check, Lighthouse, FTP deploy
- Build info (version + commit) in the footer

### Changed
- Moved to the domain alikhan-ryskulov.freedev.app after a Google Safe Browsing false positive on the first domain; the admin panel moved to an unlinked path

### Removed before release
- Planned features dropped during the build: clap counter, offline mode / "Install app" (PWA), project tag filter and search
