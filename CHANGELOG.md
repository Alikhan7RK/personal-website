# Changelog

All notable changes to the site. Versions follow [Semantic Versioning](https://semver.org/) (`MAJOR.MINOR.PATCH`); the current version is in `package.json` and shown in the site footer.

## [1.0.0] - 2026-12-04

### Added
- Projects page with tag filter and live search, loaded from MySQL
- Mini admin panel: login, create/edit/hide/delete projects, read contact messages, view stats
- Shared clap counter with server-side anti-cheat
- Contact form with server-side validation, honeypot and rate limit
- Three languages: Kazakh, Russian, English (JSON translation files)
- Offline support and "Install app" (PWA)
- Cookie-free visitor statistics
- "How this site is built" page, README, architecture notes and ADRs
- GitHub Actions pipeline: PHP lint, HTML validation, link check, Lighthouse, FTP deploy
- Build info (version + commit) in the footer
- Security headers and strict Content-Security-Policy
