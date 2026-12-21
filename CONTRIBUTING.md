# Contributing

Thanks for helping. The most useful contributions are usually small:

- **A new bot or scanner.** Add it to `rules/rules.json` under `userAgents`, with the right `category`. If the operator publishes IP ranges, add them to `scripts/update-ranges.mjs` and `rules/verified-ranges.json`.
- **A new probe or exploit pattern.** Add it under `probes` (paths) or `payloads` (anything in the path, query, headers or body), then add a case to `test/classify.test.mjs`.
- **A false positive.** Add the harmless request to the "ordinary query strings" test and tighten the pattern.

## Run the tests

```sh
npm test
```

Node.js 22.13 or newer is enough, there are no runtime dependencies. To try the Worker locally:

```sh
npm install
npx wrangler dev
```

Then send it some requests and open `http://127.0.0.1:8787/_dashboard/`.

## Ground rules

- The trap must never execute or reflect anything it receives. Responses stay static.
- Never store a full IP address, a password or an unredacted secret. Add a test when you touch `src/redact.js` or `src/forms.js`.
- Test data must be synthetic: use the documentation IP ranges (192.0.2.0/24, 198.51.100.0/24, 203.0.113.0/24, 2001:db8::/32) and made up names.
