# web-honeypot: a web honeypot and bot trap for Cloudflare Workers

**See which bots find your new website, how fast they arrive, and what they try.** web-honeypot answers every request with a static fake page (a WordPress login, phpMyAdmin, a `.env` full of fake values, a 404), classifies the visitor, and shows everything on a live dashboard. It runs on Cloudflare Workers + D1, so bot traffic never reaches your own server. A small Docker version is included too.

[![CI](https://github.com/Claniel/web-honeypot/actions/workflows/ci.yml/badge.svg)](https://github.com/Claniel/web-honeypot/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/Claniel/web-honeypot)](https://github.com/Claniel/web-honeypot/releases)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/Claniel/web-honeypot)

**[Live dashboard](https://honeypot.claniel.me/)** of a real trap, online since 21 December 2026. Also: [demo with synthetic data](https://claniel.github.io/web-honeypot/demo/) and the [website with docs](https://claniel.github.io/web-honeypot/).

![The live web-honeypot dashboard half an hour after launch: stored requests per 10 minutes stacked by kind of visitor, totals and the first bot after 2 minutes 14 seconds](docs/dashboard.png)

## What bots did in the first 30 minutes

The live trap went online on 21 December 2026 at 22:14:30 UTC, on a fresh hostname that is linked from nowhere. Its numbers 30 minutes later (the [live dashboard](https://honeypot.claniel.me/) has the current ones):

- **The first bot arrived after 2 min 14 s**, right after the hostname's TLS certificate was issued and published in Certificate Transparency logs. Nobody had the address before that.
- **Less than a second later** a Go scanner on a Dutch hosting network fired more than 20 requests in a quarter of a second: `/.svn/wc.db`, `/docker-compose.yml`, `/terraform.tfstate`, `/secrets.json`, `/database.sql`, `/server.key`, `/backup.zip`, `/.env`, `/dump.sql` and more. The per bot limit kept the rest out of the database.
- **98 requests from 45 different bots** in 30 minutes. The median wait before a new bot showed up was 5 minutes.
- **Most asked for:** `/` (50), `/favicon.ico` (10) and `/wp-login.php` (8), then backups and secrets such as `/.env`, `/backup.tar.gz`, `/config.php` and `/.vscode/sftp.json`. The scanner also asked for "canary" files with random names (`/zzcanary-<random>.env`) to see whether the server answers every path with a page.
- **Who:** 61 requests from unnamed browser-like clients (mostly headless Chrome on Linux), 25 from vulnerability scanners, 9 from scripts and HTTP libraries, 2 from internet scanners and 1 from an AI crawler (ClaudeBot, after 5 minutes, asking for `/robots.txt`).
- **From where:** only hosting and cloud networks, mostly in the United States (40) and the Netherlands (23).
- No exploit payloads and no form submissions yet. Those usually come later; the live dashboard shows them as they arrive.

## What it records

- **How many bots came**, counted by a salted hash that changes every month.
- **When the first one arrived** after launch, and the median and average wait before each new bot shows up (the median is rounded down to the minute in the first hour, to 10 minutes in the first day, then to the hour).
- **Activity per hour**, as a timeline and a day by hour heatmap.
- **Every request**: method, path, query, headers and user agent, after redaction.
- **What they probe for**: `/.env`, `/wp-login.php`, `/.git/config`, phpMyAdmin, cloud credentials, backups, admin panels, VPN appliances, routers and more (28 probe tags).
- **Exploit payloads**: Log4Shell, path traversal, SQL injection, XSS, command injection, Shellshock, PHP code injection, template injection, SSRF, XXE and botnet droppers (14 payload tags), found in the path, query, headers or body.
- **What they type into fake forms**: login attempts on the fake WordPress, XML-RPC and phpMyAdmin, contact form and comment spam. Passwords are never stored, only their length.
- **Who they are**: user agents, countries and networks (ASN), and whether a "Googlebot" is really Google.

## How it classifies bots

Every request gets exactly one kind. The rules are plain data in [`rules/rules.json`](rules/rules.json), easy to read and extend.

| Kind | Examples |
| --- | --- |
| Search crawler | Googlebot, Bingbot, Applebot, YandexBot, DuckDuckBot |
| AI crawler | GPTBot, OAI-SearchBot, ChatGPT-User, ClaudeBot, PerplexityBot, CCBot, Bytespider, Amazonbot |
| SEO bot | AhrefsBot, SemrushBot, MJ12bot, DotBot, DataForSeoBot |
| Uptime monitor | UptimeRobot, Pingdom, StatusCake, Better Stack |
| Link preview | Slackbot, Discordbot, Twitterbot, facebookexternalhit |
| Feed reader | Feedly, Inoreader, Miniflux |
| Internet scanner | Censys, Palo Alto Expanse, LeakIX, zgrab, masscan |
| Vulnerability scanner | Requests for `.env`, `.git`, `wp-login.php`, backups; Nuclei, Nikto, sqlmap, WPScan |
| Exploit attempt | Any request carrying an attack payload |
| Credential stuffer | Login attempts on the fake WordPress, XML-RPC or phpMyAdmin |
| Spam bot | Comment and contact form submissions |
| Script or HTTP library | curl, python-requests, Go-http-client, headless browsers |
| Unknown | Browser-like requests that match nothing else |

**Good bot verification.** Anyone can send `User-Agent: Googlebot`. Googlebot, Bingbot, Applebot, DuckDuckBot, GPTBot, OAI-SearchBot, ChatGPT-User and PerplexityBot are checked against the IP ranges their operators publish ([`rules/verified-ranges.json`](rules/verified-ranges.json), refresh with `node scripts/update-ranges.mjs`). Google, Apple, Yandex and Baidu crawlers are also accepted by their network (ASN). Everyone else is shown as "claims to be".

## Deploy on Cloudflare Workers

You need a Cloudflare account (the free plan is enough) and Node.js 22 or newer.

```sh
git clone https://github.com/Claniel/web-honeypot
cd web-honeypot
npm install
npx wrangler deploy
```

Wrangler asks you to log in, creates the D1 database on the first deploy and prints your `workers.dev` address. The trap answers on every path, and the dashboard lives at `/_dashboard/`. Or click **Deploy to Cloudflare** above and Cloudflare does the same from its dashboard.

**Give it a fresh hostname.** A brand new hostname is what makes the experiment interesting. In the Cloudflare dashboard open the Worker, then *Settings, Domains and Routes, Add, Custom Domain*, and enter something like `k7q2m.example.com`. Cloudflare issues a certificate for exactly that hostname, which appears in public Certificate Transparency logs within minutes, and that is how many scanners discover new sites. Set `LAUNCH_TIME` to the moment you added it.

**Put the dashboard on its own hostname** (optional): add a second Custom Domain and list it in `DASHBOARD_HOSTS`. Visits to the dashboard host are never recorded.

### Settings

Set these as `vars` in `wrangler.jsonc` (or in the dashboard under *Settings, Variables*).

| Variable | Default | What it does |
| --- | --- | --- |
| `DASHBOARD_HOSTS` | empty | Hostnames that serve the dashboard instead of the trap, comma separated. |
| `DASHBOARD_PATH` | `/_dashboard` | Path of the dashboard on the trap host. Set it to empty when you use `DASHBOARD_HOSTS`. |
| `LAUNCH_TIME` | first request | ISO time of the launch, for example `2026-01-05T10:00:00Z`. |
| `RAW_RETENTION_DAYS` | `30` | Raw events older than this are deleted. Totals are kept. |
| `MAX_EVENTS` | `200000` | Hard cap on stored raw events. |
| `PER_BOT_PER_MINUTE` | `20` | Stored events per bot per minute. Extra requests are only counted. |
| `PER_BOT_PER_DAY` | `500` | Stored events per bot per day. |
| `DAILY_EVENT_BUDGET` | `5000` | Fully stored events per day, to stay inside the D1 free tier. |
| `PUBLIC_PREFIXES` | `false` | Show the /24 or /48 network prefix in the public live feed. |
| `SITE_NAME` | `Northwind Studio` | Name shown on the fake pages. |
| `STATS_CACHE_SECONDS` | `120` | How long the dashboard numbers are cached. |
| `DASHBOARD_TITLE` | `Live bot trap` | Title of the dashboard. |
| `IGNORE_TOKEN` | not set | Secret (`wrangler secret put IGNORE_TOKEN`). Requests with `X-Trap-Ignore: <token>` are not recorded, handy for your own checks. |

## Self-hosting with Docker

If you prefer your own VPS, the same code runs on Node.js with a SQLite file and no other dependencies:

```sh
docker compose up -d
```

The trap listens on port 80 and the dashboard is at `http://<host>/_dashboard/`.

> **Use a spare machine.** A honeypot attracts scanners to its IP address, and they keep coming back. Do not run it on a server whose address you want to keep private, or next to services you care about. Behind Cloudflare, set `TRUST_PROXY=cloudflare` so the real client address and country are used. Without Cloudflare the country and network columns stay empty.

Without Docker: `npm start` (Node.js 22.13 or newer).

## Privacy

Bots replay leaked credentials, and now and then a real person opens a trap, so the defaults are strict and covered by tests:

- **No IP addresses are stored.** A salted SHA-256 hash counts unique bots. The salt is random, changes every calendar month and old salts are deleted, so ids cannot be linked across months (a bot that comes back next month counts as a new bot). Next to it the trap keeps the /24 (IPv4) or /48 (IPv6) prefix, the country and the network (ASN and name). Prefixes are not shown publicly unless you turn on `PUBLIC_PREFIXES`.
- **Passwords are never stored.** Only their length and whether they are a common default such as `admin` or `123456`.
- **Usernames are shown only when they are a common default** (admin, root, test, user and similar). Anything else is stored as `[hidden, N chars]`.
- **Redaction before saving.** Emails, phone numbers, card numbers (Luhn checked), API keys and tokens (AWS, GitHub, Stripe, Slack, Google, JWTs, private keys), long random secrets and IP addresses inside requests are replaced with markers. `Cookie` and `Authorization` headers keep only their length. Headers that carry the client address are dropped.
- **The trap's own hostname is hidden.** Scanners often ask for backups named after the site (`/your-host.zip`). Stored paths, queries and forms show `[host]` and `[domain]` instead, so the public dashboard never advertises the trap and real people do not wander into it.
- **Bodies are cut** to 4 KB, raw events are deleted after 30 days, totals are kept.
- **The trap never executes anything** and never reflects input: every response is static. It makes no outbound requests.

## Dashboard and API

The dashboard is a static page that reads these JSON endpoints (CORS enabled):

| Endpoint | Returns |
| --- | --- |
| `GET /api/stats` | Totals, first arrivals, delays, hourly series, top paths, user agents, countries, networks, attack and probe counts, good bots, form summaries. |
| `GET /api/live?after=<id>` | The latest events, redacted, newest first. |
| `GET /api/rules` | Categories and tags with their labels. |

On a single host these live under `DASHBOARD_PATH`, for example `/_dashboard/api/stats`.

## Limits and costs

A fully stored request writes about 15 small rows (the event, its indexes and the running totals). The default `DAILY_EVENT_BUDGET` of 5,000 keeps a busy day under the D1 free tier of 100,000 rows written. Everything past a limit is still counted in the totals, but not stored in detail:

- A bot over `PER_BOT_PER_MINUTE` or `PER_BOT_PER_DAY` is muted in memory until its window ends. Its requests are counted in memory and written as a handful of rows about once a minute.
- Once the daily budget is used up, the same happens for everyone until midnight UTC.
- The dashboard reads running totals and a shared cached copy of the stats, rebuilt at most every two minutes (`STATS_CACHE_SECONDS`). One rebuild reads a few thousand rows at most, so even a dashboard that is open all day stays under the free tier of 5 million rows read. Browsers poll only while the tab is visible.

On the Workers paid plan you can raise the limits.

## FAQ

**How fast do bots find a new website?**
Usually within minutes. Certificate Transparency logs publish every new HTTPS certificate, and scanners watch them. A hostname with a fresh certificate is public the moment the certificate is issued, even with zero links pointing to it.

**What do bots look for first?**
Mostly secrets and admin pages: `/.env`, `/.git/config`, `/wp-login.php`, `/xmlrpc.php`, phpMyAdmin, backups and cloud credentials. The dashboard shows the exact list for the live trap.

**Is it safe to run a honeypot?**
This one is a low interaction honeypot: it returns fixed fake pages and never runs, stores or forwards what it receives beyond the redacted log. On Workers it is isolated from your other servers.

**Can I put it on my real website?**
You can route a few paths of a real site to it, but the cleanest results come from a separate fresh hostname. Trap pages send `noindex` so they do not end up in search results.

**Does it block bots?**
No. It watches and classifies. You can use what it learns (paths, user agents, networks) to write firewall rules elsewhere.

**Why does Googlebot show up as "claims"?**
Because the request did not come from Google's published crawler ranges. Fake Googlebots are common, the real one is verified.

**Why do I see fewer bots than I expected?**
Cloudflare runs the zone's own security features before the Worker. Browser Integrity Check, the zone Security Level, Bot Fight Mode and "Block AI bots" can challenge or block some scanners before the trap sees them, and "Always Use HTTPS" answers plain HTTP requests with a redirect that many scanners never follow. To see everything, add a Configuration Rule for the trap hostname that turns Browser Integrity Check off and sets the Security Level to "Essentially off", or use a zone without these features.

**How do I exclude my own visits?**
Visits to the dashboard are never recorded. For tests against the trap itself, set `IGNORE_TOKEN` and send the `X-Trap-Ignore` header.

## Development

```sh
npm test              # unit and integration tests, no dependencies
npx wrangler dev      # local Worker with a local D1 database
npm run demo          # builds the synthetic demo into demo/out
```

The demo dataset is fully synthetic: documentation IP ranges, made up networks, generated events.

## Contributing

New bots, probes and payload patterns are very welcome. See [CONTRIBUTING.md](CONTRIBUTING.md). Security issues: see [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE). The dashboard font is [Recursive](https://github.com/arrowtype/recursive), SIL Open Font License 1.1.
