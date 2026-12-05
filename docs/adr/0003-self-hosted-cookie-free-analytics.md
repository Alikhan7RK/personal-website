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

## Update 2026-12-06 (final site)

Still accurate. The code review found that the same daily visitor hash was also stored in the `rate_limits`
table and cleaned only on about 1 % of visits, so it could stay longer than 2 days (finding F-04). Now every
tracked visit deletes `rate_limits` rows older than 1 day and `daily_visitors` rows older than 2 days, so the
2-day promise holds. Days are counted in Almaty time, and the admin panel shows times in Almaty time (F-01).
The only cookie a visitor gets is the hosting provider's bot-filter cookie `__test`, not one from our code.
