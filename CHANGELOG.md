# Changelog

## 1.0.0 (unreleased)

First standalone release, extracted from [three.ws](https://three.ws/providers).

- MCP server (stdio via npx, Streamable HTTP at /mcp), REST API, OpenAPI 3.1, CLI.
- Snapshot catalog layer: KV, snapshot URL, or bounded live sweep; parallel paging.
- USD normalization across USDC/USDT on 15+ chains, including 18-decimal stablecoins.
- Per-facilitator price quotes kept through deduplication, so cross-venue spreads are visible.
- Plugins for Claude Code, Cursor, Codex, Gemini CLI, VS Code; MCP Registry and Smithery manifests.
- Hardened against hostile catalog data and requests: http(s)-only resources, bounded fields,
  linear-time network wildcards, REST parameter limits and per-IP limiting, body cap, CSP.
- CLI: `doctor`, `<tool> --help`, `--input` JSON or stdin, `serve --log`, graceful shutdown.
- Runnable examples, tested offline. Requires Node 22+.

Fixed compared with the three.ws pages it came from: receipts on Base Sepolia linked to
mainnet Basescan, and the receipt's transaction id went into the link unchecked.
