# Changelog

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
