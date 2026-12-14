# AGENTS.md: x402 Providers

Provider pages for the x402 economy: every operator's endpoints, prices, venues and signals.

## Layout

| Path | What |
| --- | --- |
| `src/core/catalog.js` | Facilitator discovery client, normalizer (v1 + v2), USD normalization, snapshot format, filters, search. Zero dependencies. |
| `src/core/analysis.js` | Provider profiles, arbitrage (cross-provider + cross-venue), price context, cheapest-for. Pure functions. |
| `src/core/source.js` | Where a server gets its snapshot: memo → KV `CATALOG` → `CATALOG_URL` → bounded live sweep. Cron refresh. |
| `src/core/rest.js` | `/api/bazaar/*` + `/api/catalog.json`, wire-compatible with three.ws. |
| `src/tools.js` | Shared MCP/REST tool library (schemas, handlers, prompts, resources). |
| `src/server.js` | This repo's server definition: which tools it exposes. |
| `src/worker.js` | Cloudflare Worker: site + REST + MCP (/mcp) + tool API (/v1) + x402 + cron. |
| `src/node-server.js` | Same Worker on node:http, for VMs and containers. |
| `bin/cli.js` | npm bin: stdio MCP (default), tool CLI, `snapshot`, `serve`. |
| `public/` | The website (providers page), llms.txt, robots, sitemap, ai-plugin manifest. |
| `plugins/x402-providers/` | Claude Code / Cursor / Codex plugin + skill. |
| `test/` | node:test suites, offline against `test/fixtures/catalog.json` (real catalog slice). |

## Commands

```sh
npm install
npm test                      # all suites, offline
node bin/cli.js serve         # http://localhost:8787
node bin/cli.js tools         # tool schemas
node bin/cli.js list_providers 
node bin/cli.js snapshot --out catalog.json
```

## Conventions

- Every tool is read-only, idempotent and open-world; schemas are strict (`additionalProperties: false`, bounded).
- Numbers come from the catalog. Never invent uptime, latency or reputation.
- USD prices only from known stablecoins (`COMMON_ASSETS` in catalog.js); other assets stay in atomic units.
- `src/core/` and `src/tools.js` are shared verbatim across the three sibling repos: change all three.
- Facilitators come from config, never from a request (no SSRF surface).

## Family

- [x402 Bazaar](https://github.com/nirholas/x402-bazaar) (live: https://three.ws/bazaar)
- [x402 Providers](https://github.com/nirholas/x402-providers) (live: https://three.ws/providers) (this repo)
- [x402 Arbitrage](https://github.com/nirholas/x402-arbitrage) (live: https://three.ws/arbitrage)
