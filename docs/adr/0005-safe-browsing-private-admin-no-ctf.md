# ADR 0005: Private admin path and no capture-the-flag game after a Safe Browsing flag

- **Status:** Accepted
- **Date:** 2026-12-06

## Context

The first domain (alikhan-ryskulov.wuaze.com) was flagged by Google Safe Browsing as "deceptive pages". It was a
false positive, most likely caused by a public `/admin` login form on a brand-new free subdomain: scanners
treat a fresh site with a password form as possible phishing. A flagged site shows a red warning to every
visitor, which is the worst outcome for a portfolio. The plan also had a capture-the-flag game (AGENTS.md
interaction 15) with hidden content: an HTML comment, a base64 string, Caesar-shifted text and a `/vault/`
page disallowed in robots.txt.

## Decision

- Move to a new free subdomain, alikhan-ryskulov.freedev.app, and request a review for the old one.
- Move the admin panel to an unlinked path with random letters. It is not listed in robots.txt (listing it
  would advertise it), and it sends `noindex` (meta tag and `X-Robots-Tag` header). Its login page says plainly
  that it is the private panel of this site and imitates no brand. The path is not written in the documentation.
- Drop the capture-the-flag game (review finding F-03 rejected). Hidden or encoded content and a robots.txt
  trap look exactly like what scanners search for on phishing pages.

## Consequences

- **Pro:** No public password form and no hidden or encoded content, so nothing on the site resembles phishing.
- **Pro:** The admin login is protected by more than its obscure path: lockout after 5 wrong attempts, CSRF
  tokens, strict session cookie (ADR 0001, AGENTS.md back-end rules).
- **Con:** The path is security by obscurity only; anyone reading the public repository can find the folder.
  The real protection is still the login.
- **Con:** One planned playful feature is gone (AC-16 out of scope); the terminal and the 3D mini-me remain as
  the Playground.
- **Con:** Links to the old domain no longer work.
