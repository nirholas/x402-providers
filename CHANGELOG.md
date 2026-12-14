# Changelog

## 1.0.0 (2026-12-14)

First standalone release, extracted from [three.ws](https://three.ws/providers).

- MCP server (stdio via npx, Streamable HTTP at /mcp), REST API, OpenAPI 3.1, CLI.
- Snapshot catalog layer: KV, snapshot URL, or bounded live sweep; parallel paging.
- USD normalization across USDC/USDT on 15+ chains, including 18-decimal stablecoins.
- Per-facilitator price quotes kept through deduplication, so cross-venue spreads are visible.
- Plugins for Claude Code, Cursor, Codex, Gemini CLI, VS Code; MCP Registry and Smithery manifests.
