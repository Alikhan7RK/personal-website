# ADR 0002: Automatic deploy with GitHub Actions over FTP

- **Status:** Accepted
- **Date:** 2026-12-04

## Context

Uploading files by hand with FileZilla is slow and error-prone, and there's no record of what is live. InfinityFree only offers FTP access.

## Decision

A GitHub Actions workflow runs on every push to `main`: a `check` job (PHP lint, HTML validation, link check, Lighthouse) and, only if it passes, a `deploy` job that uploads `public/` with `SamKirkland/FTP-Deploy-Action`. The deploy writes `build-info.json` (version, commit, time), shown in the site footer.

## Consequences

- **Pro:** Every deploy is reproducible and linked to a commit.
- **Pro:** Broken HTML or PHP never reaches the live site.
- **Pro:** The footer proves which version is live.
- **Con:** FTP credentials live in GitHub Secrets; they must never be printed in logs.
- **Con:** `api/config.php` is excluded from the upload and managed by hand once.

## Update 2026-12-06 (final site)

Still accurate, with two additions. The `check` job also validates the JSON files and fails when an own CSS/JS
URL has no `?v=dev`; the `deploy` job replaces every `?v=dev` with the short commit hash before the upload, so
browsers load new CSS/JS after each deploy (cache busting). The upload goes to
`/alikhan-ryskulov.freedev.app/htdocs/` (new domain, see ADR 0005) and excludes `api/config.php` and `setup/`.
