# ADR 0003: Self-hosted, cookie-free visitor statistics

- **Status:** Accepted
- **Date:** 2026-12-04

## Context

I want to know which pages people open and where they come from. Google Analytics adds a third-party script, sets cookies and sends visitor data to another company, which conflicts with the privacy-first idea of a security-minded portfolio.

## Decision

Count page views in my own MySQL. The browser sends one `sendBeacon` with the path and referrer. The server stores only daily totals per page and referring domain. Unique visitors are counted with `sha256(secret + date + IP + user-agent)`, so the hash changes every day and cannot be reversed. Hash rows are deleted after 2 days. Nothing is sent when Do Not Track or Global Privacy Control is on.

## Consequences

- **Pro:** No cookies, so no cookie banner needed.
- **Pro:** No personal data stored.
- **Pro:** Data stays on my server.
- **Con:** Fewer insights than Google Analytics (no sessions, no long-term returning visitors).
- **Con:** "Unique visitors" are approximate (same network + same browser = one visitor).
