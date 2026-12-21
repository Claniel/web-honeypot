# Changelog

## Unreleased

- A live trap runs at https://honeypot.claniel.me/ and the README describes its first 30 minutes.
- The first arrival per kind keeps the earliest request when two finish out of order.
- A network whose name differs between address blocks is shown by its number only.
- Dashboard: colors and bar widths now render under the strict Content Security Policy (they were set as style attributes, which the CSP blocks).
- Dashboard: a trap younger than 12 hours shows stored requests per 10 minutes instead of a single hourly bar.
- The trap's own hostname is replaced with `[host]` and `[domain]` in stored paths, queries and forms.
- Browser versions such as `Chrome/131.0.0.0` are no longer redacted as IP addresses.
- More probe patterns from live traffic: `*.env` canaries, Terraform state, private keys, secrets files, `config.xml`, `config.php`.

## 1.0.0

First release.

- Cloudflare Worker with D1 storage and a one command deploy.
- Self-hosted Docker version with SQLite.
- Classification rules as data: 13 kinds of visitors, 28 probe tags, 14 exploit payload tags.
- Googlebot, Bingbot, Applebot, DuckDuckBot, GPTBot, OAI-SearchBot, ChatGPT-User and PerplexityBot verified against their published IP ranges.
- Fake WordPress login, XML-RPC, phpMyAdmin, `.env`, `.git/config`, contact and comment forms. Static responses only.
- Privacy by default: no IP addresses stored, monthly salted hashes, passwords reduced to their length, redaction of emails, phone numbers, cards, keys and tokens.
- Live dashboard with timeline, heatmap, first arrivals, top paths, exploit payloads, user agents, countries, networks, good bot verification, form submissions and a live feed.
- Rate limits per bot and per day, raw event rotation, aggregates kept forever.
