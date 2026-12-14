# x402-providers — agent ledger
Last run: 2026-12-14 · Status: done for now

## Project

x402 Providers: Provider pages for the x402 economy: every operator's endpoints, prices, venues and signals. A Node 22+ ES-module package with no runtime dependency
except [@nirholas/agent-api-kit](https://github.com/nirholas/agent-api-kit). It ships an MCP server
(stdio via `npx -y @nirholas/x402-providers`, Streamable HTTP at `/mcp`), a REST API wire-compatible with
three.ws (`/api/bazaar/*`), a tool API with OpenAPI, a CLI, and the static website ported from
three.ws/providers. Runs on Cloudflare Workers (`src/worker.js`), Node (`serve`) or Docker.
Build/test: `npm ci && npm run check` (lint, tests offline against a real-data fixture, pack).
Run: `node bin/cli.js serve`. Health: `node bin/cli.js doctor`.

This repo is one of three generated from a shared core (siblings: x402-bazaar, x402-arbitrage).
The generator lives outside the repos (owner's machine, `~/x402-market-gen`); see Backlog.

## Done

- 22a97da Initial standalone extraction (previous run).
- d00386e **Security**: ReDoS in the network wildcard filter (`*`→`.*` RegExp backtracked
  combinatorially; now a linear glob with exact/prefix fast paths).
- d00386e **Security**: `normalizeItem` keeps only absolute http(s) resources (no `javascript:`/`data:`),
  drops non-integer amounts, bounds every third-party string (method, toolName, network, asset, payTo,
  scheme, extensions, lastUpdated).
- d00386e **Security**: REST parameter length limits (400) and per-IP limit via `REST_LIMITER`/`FREE_LIMITER`
  (429 + Retry-After, fails open). Previously the REST routes bypassed the kit's limiter entirely.
- d00386e **Security**: Node server: 1 MB body cap (413), malformed %-escapes → 404 instead of a 500 that
  leaked the error, traversal guard checks the path separator (sibling `public-*` dirs), generic 500
  body, CSP + security headers, request/header timeouts. `public/_headers` carries the same on Cloudflare.
- d00386e **Security** (bazaar page): receipt explorer link matched networks by substring (Base Sepolia →
  mainnet Basescan; `'10'` matched any id containing 10) and inserted the third-party tx id into the
  href raw. Now `public/explorer.js` (exact table + tx-id format check), escaped. Arbitrage page: type
  pill escaped.
- d00386e **Security/CI**: actions pinned to commit SHAs (checkout v7.0.1, setup-node v7.2.0),
  `persist-credentials: false`, `permissions: contents: read`.
- d00386e **Correctness**: `.gitignore` pattern `catalog.json` matched `test/fixtures/catalog.json`, so the
  fixture was never committed and the suite failed on every fresh clone. Anchored to `/catalog.json`.
- d00386e **Correctness**: FAQ claimed every hosted deployment charges; 402s only happen when the operator
  sets `PAYTO_*`. Arbitrage pitch said "14x" for 1¢ vs 15¢ (it is 15x) and asserted price convergence;
  reworded to what is shown.
- d00386e **DX/CLI**: `doctor`, `<tool> --help`, `--input` JSON or `-` for stdin, `serve --host/--log` (JSON
  access log), graceful SIGINT/SIGTERM, atomic `snapshot --out`, exit codes documented (0/1/2).
- d00386e **DX**: dependency-free `npm run lint`, `npm run check`, lockfile + `npm ci` in CI and Docker,
  `.editorconfig`, `.nvmrc`, engines Node 22+ (Node 20 is end-of-life), loopback http facilitators allowed.
- b7a6b64 **Performance**: per-snapshot caches (search fields, URL tokens, capability keys, provider rows,
  arbitrage results), memoized facilitator hosts; `serve` warms snapshot and caches at startup.
- b7a6b64 **UI**: mobile header no longer wraps (secondary links hidden under 560px).
- b7a6b64 **Docs**: README quickstart (Cursor/VS Code buttons, agent paste prompt), mermaid diagram, examples,
  troubleshooting, comparison, deploy button, memory/scaling notes, community links; CHANGELOG, SECURITY.md.
- b7a6b64 **Examples**: `examples/` (search, arbitrage, providers, MCP over stdio without SDK, curl), each run
  offline by `test/examples.test.js`.
- b7a6b64 **Community**: CODE_OF_CONDUCT, SUPPORT, ROADMAP, PR template, feature form, bug form asks for
  `doctor` output, `/.well-known/security.txt`, opt-in pre-commit hook (`.githooks`).
- b7a6b64 **Distribution drafts**: `docs/listings.md` (MCP Registry, Smithery, Glama, PulseMCP, mcp.so,
  awesome lists), `docs/launch-kit.md` (Show HN, thread, Reddit, LinkedIn, PH, article outline),
  `docs/social-preview.png` (1280×640).
- (this commit) AGENT_LEDGER.md.

## Verified

- `npm run check` in this repo: lint ok, all tests pass (bazaar 50, providers/arbitrage 49 with 1 skip:
  the receipt-link test only applies to the bazaar page), `npm pack --dry-run` ok.
- Fresh clone from GitHub after d00386e: `npm ci` 7–18 s, `npm run check` 48–76 s, all green in all three repos.
- Regression tests for each fix: `test/security.test.js` (ReDoS timing, hostile listings, REST 400/429,
  traversal/malformed paths, 413, headers, CLI `--input`/stdin/help/exit codes, `doctor` against a fake
  facilitator, explorer links) and `test/scale.test.js` (cache equality, mutation isolation, 20k listings).
- Playwright (Chromium headless, live catalog, desktop 1280×900 + mobile 390×844) on all three pages:
  no CSP violations, no page errors; bazaar search (18 results for "weather") + details modal with price
  context; providers directory (288) → profile; arbitrage cards. Only console noise: publisher icons on
  hosts that do not resolve (page falls back to the initial, as designed).
- Benchmark, synthetic 70k-listing catalog (`bench.mjs` in the generator folder), quiet machine: before →
  after for a repeat request: providers 528 → 3 ms, arbitrage 871 → 13 ms, search 338 → 60 ms,
  priceContext 386 → 6 ms. First request after a refresh unchanged (~0.5–1.3 s). Heap ~150 MB with caches.
- Install links: Cursor install URL and badge 200, Cloudflare deploy button 200, VS Code redirect 302 to
  the `vscode:` scheme (expected).

## Failed

- First benchmark runs were noisy (ran next to Chromium + 3 servers) and one repeat loop was killed for
  memory (exit 137). Numbers above come from the quiet single runs only.
- `npm publish` was refused by the tool-permission check in the previous run; not retried (owner action).

## Skipped

- Smart contracts → none in this repo.
- AI/LLM features → the project calls no model.
- Wallet UX → payments run in the three.ws pay modal (`https://three.ws/x402.js`), not in this repo.
- App i18n and translated READMEs → upstream pages are English-only; translations across three generated
  repos would drift. Backlog.
- A2A agent card → not an A2A agent; the MCP server card and `/.well-known/x402` cover discovery.
- `did.json` / atproto → no decentralized identity.
- TypeScript strict → plain JS; `.d.ts` for the library is in the roadmap.
- Homebrew/Scoop/AUR/Nix/single binary → `npx` and Docker cover it for an npm CLI.
- Docs site → README + llms.txt + llms-full.txt are enough at this size.
- Telemetry → none without owner approval.
- Coverage badge, OpenSSF Scorecard, CodeQL workflow, GHCR image → GitHub Actions on this account is
  billing-locked, so workflows do not run. CI file is ready for when they do.
- Deno/Bun/browser CI → neither runtime installed here; README states they are untested.

## Awaiting owner

1. **npm publish** (needs npm login as nirholas, 2FA). Every manifest runs `npx -y @nirholas/x402-providers`, so installs
   fail until this is done:
   ```sh
   cd x402-providers && npm ci && npm run check && npm publish --access public
   ```
2. **Release tag** after publishing: `git tag v1.0.0 && git push origin v1.0.0 && gh release create v1.0.0 --title "v1.0.0" --notes-file CHANGELOG.md`
   (set the date in CHANGELOG first).
3. **MCP Registry** (after npm): `mcp-publisher login github && mcp-publisher publish` (needs GitHub auth).
4. **Deploy** (Cloudflare account; Workers Free caps an account at 100 scripts):
   ```sh
   npx wrangler kv namespace create CATALOG     # put the id in wrangler.jsonc kv_namespaces
   npx wrangler deploy
   npx @nirholas/x402-providers snapshot --kv                     # CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID, CATALOG_KV_ID
   ```
   Optional: uncomment the ratelimit bindings; set `PAYTO_BASE`/`PAYTO_SOLANA` only if x402 charging is
   wanted (wallets from `~/x402-wallets/genwallets.mjs`). Or self-host: `docker build -t x402-providers . && docker run -p 8787:8787 x402-providers`.
5. **Social preview**: GitHub → Settings → General → Social preview → upload `docs/social-preview.png` (no API).
6. **Discussions** (optional): `gh api -X PATCH repos/nirholas/x402-providers -F has_discussions=true`.
7. **Good first issues** (drafts; create if wanted):
   - "Add .d.ts types for the library entry points" (`src/core/*.js`)
   - "Human-readable table output for CLI tool calls (opt-in flag)" (`bin/cli.js`)
   - "Add more stablecoins to COMMON_ASSETS as facilitators list them" (`src/core/catalog.js`)
   - "Show price history once snapshots are kept over time" (ROADMAP)
   - "Translate the README (zh-CN, es, ja)"
8. **Directory submissions and launch posts**: `docs/listings.md`, `docs/launch-kit.md` (after 1 and 4).
9. **FUNDING.yml / Sponsors**: only if you want to accept support.
10. **GitHub Actions billing**: CI (`.github/workflows/ci.yml`) cannot run until it is fixed.

## Backlog

Ranked by impact/effort:
1. Put the generator in a public repo (or in this one under `tools/`) so contributors can regenerate the
   three repos; today shared-core changes must be copied by hand (medium/low).
2. Port the fixes back to three.ws: explorer link, USD pricing of non-stablecoins, brand-name clusters,
   ReDoS in network filter, REST limits (high/medium; separate repo).
3. Measured reliability signals (scheduled probes) separate from listing-quality signals (high/high).
4. Price history across snapshots (medium/medium).
5. `.d.ts` types (medium/low). 6. Human table output for the CLI (low/low).
7. Translated READMEs (low/medium). 8. Allow `http:` in CSP `connect-src` for local-only paid endpoints
   (low/low; https deployments block mixed content anyway).

## Ideas for other repos

- `scripts/lint.mjs`: dependency-free lint (JS syntax, JSON validity, relative Markdown links, debugger
  statements, merge markers) that any Node repo can copy.
- `src/security-headers.js` → generated `public/_headers`: one CSP source for Node and Cloudflare assets.
- `globMatch`: linear wildcard matching instead of building RegExps from user patterns.
- Identity-keyed WeakMap caches for analysis over immutable snapshots.
- The `doctor` command pattern and the gitignore trap (an unanchored pattern hiding a test fixture).
- `gen/social.mjs`: social preview PNGs from SVG with resvg, no browser needed.
